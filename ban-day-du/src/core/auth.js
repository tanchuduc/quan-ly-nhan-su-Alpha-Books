/* Authentication, password/PIN hashing, sessions, RBAC scoping, and audit logging. */
import {
  enc, hex, randHex, sha256, cookies, setCookie, shortUA,
  cfgBust, qtKvText, gunzipB64, gzipB64, safeEq, clientIP,
} from './helpers.js';
export { safeEq, clientIP, qtKvText, gunzipB64, gzipB64 };

export async function hashPin(pin, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 1000 }, key, 256);
  return hex(bits);
}
/* 13/11/2026: mật khẩu (tài khoản có quyền quản trị, tài khoản quản trị hệ thống dự phòng) băm PBKDF2-SHA256 40.000 vòng, lưu dạng 'p2$40000$<hex>'.
   Chọn 40.000 vòng để mỗi lần đăng nhập dưới ~6 ms xử lý (gói Workers miễn phí giới hạn 10 ms/lượt). Mã PIN 6 số giữ cách băm cũ (1.000 vòng):
   PIN chỉ có 1 triệu khả năng nên tăng vòng băm không làm an toàn hơn đáng kể – bảo vệ chính là khóa 15 phút sau 5 lần nhập sai. */
export const PW_ITER = 40000;
export async function hashPw(pw, salt, it = PW_ITER) {
  const key = await crypto.subtle.importKey('raw', enc.encode(String(pw)), 'PBKDF2', false, ['deriveBits']);
  return 'p2$' + it + '$' + hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: it }, key, 256));
}
export async function checkPw(pw, salt, stored) {
  if (!stored || !salt) return false;
  const m = /^p2\$(\d+)\$/.exec(stored);
  const h = m ? await hashPw(pw, salt, Math.min(100000, +m[1])) : await hashPin(pw, salt);
  return h.length === stored.length && h === stored;
}
export function pwBad(pw) { pw = String(pw || ''); if (pw.length < 8) return 'Mật khẩu cần ít nhất 8 ký tự.'; if (pw.length > 72) return 'Mật khẩu tối đa 72 ký tự.'; if (!/[A-Za-zÀ-ỹ]/.test(pw) || !/\d/.test(pw)) return 'Mật khẩu cần có cả chữ và số.'; return ''; }
export const COOKIE = { nv: 'qtt_nv', ql: 'qtt_ql', tram: 'qtt_tram', qt: 'qtt_qt' }; // 13/11: qt = phiên trang quản trị (Phần mềm quản lý nhân sự toàn diện trên máy chủ)
export const AGE = { nv: 180 * 864e2, ql: 12 * 3600, tram: 365 * 864e2, qt: 12 * 3600 };
/* vá bảo mật: đếm nhập sai NGUYÊN TỬ (chống gửi song song để lách giới hạn 5 lần) */
export async function reserveFail(db, ma) { const r = await db.prepare('UPDATE nv SET fail = fail + 1 WHERE ma = ? RETURNING fail').bind(ma).first(); return r ? Number(r.fail) : 0; }
export async function lockIfMax(db, ma, now) { await db.prepare('UPDATE nv SET fail = 0, lock_until = ? WHERE ma = ? AND fail >= 5').bind(now + 15 * 60e3, ma).run(); }
export async function reserveQlFail(db) {
  cfgBust();
  const rs = await db.batch([db.prepare("INSERT OR IGNORE INTO cfg (k, v) VALUES ('ql_fail', '0')"), db.prepare("UPDATE cfg SET v = CAST(CAST(v AS INTEGER) + 1 AS TEXT) WHERE k = 'ql_fail' RETURNING v")]);
  const row = rs[1] && rs[1].results && rs[1].results[0]; return row ? Number(row.v) : 0;
}
export async function lockQlIfMax(db, now) {
  cfgBust();
  await db.batch([db.prepare("INSERT OR IGNORE INTO cfg (k, v) VALUES ('ql_lock', '0')"), db.prepare("UPDATE cfg SET v = ? WHERE k = 'ql_lock' AND CAST((SELECT v FROM cfg WHERE k = 'ql_fail') AS INTEGER) >= 5").bind(String(now + 15 * 60e3)), db.prepare("UPDATE cfg SET v = '0' WHERE k = 'ql_fail' AND CAST(v AS INTEGER) >= 5")]);
}
export async function newSession(db, vai, ma, req) {
  const tok = randHex(32), now = Date.now();
  await db.prepare('INSERT INTO phien (tok, vai, ma, created, last, tb, may) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(await sha256(tok), vai, ma || null, now, now, shortUA(req.headers.get('user-agent')), req.may || null).run();
  return setCookie(COOKIE[vai], tok, AGE[vai]);
}
export async function session(db, req, vai, allowTemp) {
  const tok = cookies(req)[COOKIE[vai]];
  if (!tok) return null;
  const row = await db.prepare('SELECT * FROM phien WHERE tok = ? AND vai = ?').bind(await sha256(tok), vai).first();
  if (!row) return null;
  if ((vai === 'ql' || vai === 'qt') && row.created < Date.now() - AGE[vai] * 1000) return null;
  if (row.last < Date.now() - 3600e3) await db.prepare('UPDATE phien SET last = ? WHERE tok = ?').bind(Date.now(), row.tok).run();
  if (vai === 'nv') {
    const nv = await db.prepare('SELECT ma, ten, active, ncc, qt, mk IS NOT NULL AS co_mk, mk_doi, pin_doi, pin_cap_at, cty, pb FROM nv WHERE ma = ?').bind(row.ma).first();
    if (!nv || !nv.active) return null;
    // vá bảo mật: tài khoản còn PIN tạm (chưa tự đổi) -> hết hạn 48h là mất phiên; chưa đổi PIN thì chỉ được gọi API cho phép (allowTemp)
    if (!nv.co_mk && !nv.pin_doi && nv.pin_cap_at) {
      if (Date.now() - nv.pin_cap_at > 48 * 3600e3) { await db.prepare('DELETE FROM phien WHERE tok = ?').bind(row.tok).run(); return null; }
      if (!allowTemp) return null;
    }
    row.nv = nv;
  }
  return row;
}

/* 13/11/2026: tài khoản có quyền quản trị */
export function qtOf(nv) { if (!nv || !nv.qt) return null; try { const o = JSON.parse(nv.qt); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
export async function qtUser(db, req) {
  const row = await session(db, req, 'qt'); if (!row) return null;
  if (!row.ma) return { ma: '', ten: 'Quản trị hệ thống', t: 'Quản trị hệ thống (dự phòng)', r: 'qt', sys: 1, du_phong: 1 };
  const nv = await db.prepare('SELECT ma, ten, active, qt, mk, mk_doi FROM nv WHERE ma = ?').bind(row.ma).first(), q = qtOf(nv);
  if (!nv || !nv.active || !nv.mk || !q) return null;
  return { ma: nv.ma, ten: nv.ten, t: q.t || '', r: q.r || '', sys: q.sys ? 1 : 0, doi_mk: nv.mk_doi ? 1 : 0 };
}
/* ===== 20/11/2026 bản 1.0.3 – CHẶN QUYỀN Ở MÁY CHỦ (rà soát bảo mật sau góp ý người dùng; anh duyệt hướng A + B) =====
   Trước: máy chủ chỉ phân biệt "có quyền vào trang quản trị" và "Quản trị hệ thống"; quyền chi tiết chỉ chặn ở giao diện.
   Nay máy chủ tự đọc phân quyền (settings.pq) của người đăng nhập:
   - Công ty được giao: chỉ đọc, ghi dữ liệu các công ty đó; dữ liệu công ty khác không gửi xuống.
   - Giới hạn phòng ban: máy chủ chỉ gửi phần dữ liệu của phòng ban được xem, không nhận thay đổi.
   - Vai trò không có quyền sửa tính năng nào: chỉ đọc. Không xác định được vai trò: không cho đọc.
   - Xóa dữ liệu một công ty, bớt công ty khỏi danh sách: chỉ Quản trị hệ thống.
   - Đồng bộ app nhân viên (/api/sync/* bằng phiên đăng nhập): cần quyền sửa tính năng tương ứng.
   - Nhật ký thao tác: bảng qt_log, Quản trị hệ thống xem qua /api/qt/nhat-ky.
   CÒN LẠI (đã báo anh): quyền xem từng tính năng trong CÙNG một công ty (ví dụ lương) vẫn chặn ở giao diện, vì dữ liệu một công ty lưu chung một khối. */
export const QT_NONE = { none: 1, sys: 0, w: 0, dv: [], pb: [], q: {}, can: () => false, unitOk: () => false };
export async function qtScope(db, U) {
  const FULL = { sys: 1, w: 1, dv: 'all', pb: [], q: {}, can: () => true, unitOk: () => true };
  if (!U) return QT_NONE;
  if (U.sys) return FULL;
  let pq = null;
  try {
    const row = await db.prepare("SELECT z FROM qt_kv WHERE k = 'settings'").first();
    if (row && !row.z) { const v = (await db.prepare("SELECT v FROM qt_part WHERE k = 'settings' ORDER BY i").all()).results.map(x => x.v).join(''); pq = (JSON.parse(v) || {}).pq || null; }
  } catch (e) { pq = null; }
  const roles = pq && Array.isArray(pq.roles) ? pq.roles : [], users = pq && Array.isArray(pq.users) ? pq.users : [];
  const su = users.find(x => x && x.nv && String(x.nv).toUpperCase() === U.ma && !x.off) || null;
  const role = roles.find(r => r && r.id === (su ? su.role : U.r)) || null;
  if (!role) return QT_NONE;
  if (role.sys) return FULL;
  const dv = su && Array.isArray(su.dv) ? su.dv.map(d => String((d && d.id) || '')).filter(Boolean) : 'all';
  const pb = su && Array.isArray(su.pb) ? su.pb.map(v => String(v)).filter(Boolean) : [];
  const q = Object.assign({}, role.q && typeof role.q === 'object' ? role.q : {}, su && su.qx && typeof su.qx === 'object' ? su.qx : {}); // 25/11/2026 1.0.5: phân quyền chi tiết từng tài khoản (su.qx) ghi đè quyền vai trò
  const a = Object.assign({}, role.a && typeof role.a === 'object' ? role.a : {}, su && su.ax && typeof su.ax === 'object' ? su.ax : {}); // 1.0.11: quyền duyệt (xc = xếp ca)
  const xc = !!pb.length && (a.xc === undefined ? role.id === 'tbp' : !!a.xc); // Trưởng bộ phận: mặc định có quyền xếp ca khi chưa đặt (giống phanquyen.js pqAv)
  return { sys: 0, role: role.id, w: !pb.length && Object.keys(q).some(k => q[k] === 's'), dv, pb, q, a, xc,
    can: mods => !pb.length && mods.some(m => q[m] === 's'),
    unitOk: id => dv === 'all' || dv.includes(String(id)) };
}
export async function qtLog(db, U, hd, k, kq) {
  try {
    await db.prepare('INSERT INTO qt_log (at, ma, ten, hd, k, kq) VALUES (?, ?, ?, ?, ?, ?)').bind(Date.now(), (U && U.ma) || 'quantri', (U && U.ten) || '', String(hd).slice(0, 60), String(k || '').slice(0, 120), String(kq || 'ok').slice(0, 200)).run();
    if (Math.random() < 0.01) await db.prepare('DELETE FROM qt_log WHERE at < ?').bind(Date.now() - 400 * 864e5).run(); // giữ khoảng 13 tháng
  } catch (e) { }
}
// Bản sao dữ liệu một công ty chỉ gồm các phòng ban được xem – chép đúng pqDeptClone của phần mềm (phanquyen.js) để máy chủ và giao diện cắt giống nhau
export const QT_EKEY = { NV: 'Mã NV', PB: 'Mã phòng ban', HD: 'Số hợp đồng', GT: 'Mã NV', QT: 'Mã dòng', DON: 'Số đơn' };
export function qtDeptClone(u, pbs) {
  const all = {}; ((u && u.data && u.data.NV) || []).forEach(e => { all[String(e['Mã NV'])] = 1; }); // 10/12/2026 1.0.11: lấy danh sách đủ TRƯỚC khi cắt (trước đây cắt xong mới lấy → lịch xếp ca, dữ liệu theo Mã NV của phòng khác vẫn lọt xuống)
  const c = {}; Object.keys(u || {}).forEach(k => { if (k.charAt(0) !== '_') c[k] = u[k]; });
  { // 1.0.11: phạm vi gồm cả phòng cấp dưới (giống pqDeptClone + pbDescG của phần mềm từ 1.0.9) – theo cột "Thuộc phòng ban" của danh mục phòng ban
    const PB = (u && u.data && u.data.PB) || [], byCode = {}, kids = {}; PB.forEach(p => { if (p && p['Mã phòng ban'] != null && p['Tên phòng ban']) byCode[String(p['Mã phòng ban']).trim().toUpperCase()] = p['Tên phòng ban']; });
    PB.forEach(p => { const n = p && p['Tên phòng ban'], cc = String((p && p['Thuộc phòng ban']) == null ? '' : p['Thuộc phòng ban']).trim().toUpperCase(), pn = cc ? byCode[cc] : ''; if (n && pn && pn !== n) (kids[pn] = kids[pn] || []).push(n); });
    const q = pbs.map(x => String(x).trim()), seen = {}; for (let i = 0; i < q.length && i < 500; i++) { if (seen[q[i]]) continue; seen[q[i]] = 1; (kids[q[i]] || []).forEach(x => q.push(x)); } pbs = Object.keys(seen);
  }
  const set = {}; pbs.forEach(p => { set[String(p).trim().toLowerCase()] = 1; });
  const inPb = v => !!set[String(v == null ? '' : v).trim().toLowerCase()];
  const codes = {}; ((c.data && c.data.NV) || []).forEach(e => { if (inPb(e['Phòng ban'])) codes[String(e['Mã NV'])] = 1; });
  const keep = k => r => { if (!r || typeof r !== 'object') return true; if (r['Mã NV'] != null && r['Mã NV'] !== '') return !!codes[String(r['Mã NV'])]; if (k === 'PB') return inPb(r['Tên phòng ban']) || inPb(r['Phòng ban']); return true; };
  const cut = d => { if (!d) return; Object.keys(d).forEach(k => { const v = d[k]; if (Array.isArray(v)) d[k] = v.filter(keep(k)); else if (v && typeof v === 'object') Object.keys(v).forEach(ym => { if (Array.isArray(v[ym])) v[ym] = v[ym].filter(keep(k)); }); }); };
  cut(c.data); cut(c.base);
  Object.keys(c.ovr || {}).forEach(t => { const o2 = c.ovr[t] || {}; Object.keys(o2).forEach(k => { const row = o2[k] && o2[k].row, code = QT_EKEY[t] === 'Mã NV' ? k : row && row['Mã NV']; if (code != null && code !== '' && !codes[String(code)]) delete o2[k]; }); });
  const out = code => { code = String(code == null ? '' : code); return !!all[code] && !codes[code]; };
  const prune = (o, depth) => {
    if (!o || typeof o !== 'object' || depth < 0) return o;
    if (Array.isArray(o)) { for (let i = o.length - 1; i >= 0; i--) { const r = o[i]; if (r && typeof r === 'object' && !Array.isArray(r) && (out(r.nv) || out(r['Mã NV']) || out(r.id) || out(r.ma) || (r.pb != null && r.pb !== '' && !r.nv && typeof r.pb === 'string' && !inPb(r.pb) && ('start' in r || 'gid' in r)))) o.splice(i, 1); else prune(r, depth - 1); } return o; }
    Object.keys(o).forEach(k => { if (out(k) || (k.indexOf('|') > 0 && out(k.split('|')[0]))) delete o[k]; /* 1.0.11: khóa dạng 'Mã NV|ngày' */ else prune(o[k], depth - 1); });
    return o;
  };
  if (c.td) { const keepRq = {}; c.td.rq = (c.td.rq || []).filter(r => { const k = inPb(r.pb); if (k) keepRq[r.id] = 1; return k; }); c.td.cd = (c.td.cd || []).filter(x => !!keepRq[x.rq]); }
  Object.keys(c).forEach(k => { if (['base', 'data', 'ovr', 'report', 'handle', 'lgset'].indexOf(k) < 0) prune(c[k], 5); });
  return c;
}

// 26/11/2026: Kiểm tra giới hạn tần suất thao tác theo địa chỉ IP (chống dò quét mã PIN, brute force, spam)
export async function checkIpRateLimit(db, ip, now, limit = 15, windowMs = 600e3, reasonPattern = 'Đăng nhập sai%') {
  if (!ip) return false;
  try {
    const row = await db.prepare("SELECT COUNT(*) AS c FROM tu_choi WHERE ip = ? AND t > ? AND ly_do LIKE ?").bind(ip, now - windowMs, reasonPattern).first();
    return !!(row && row.c >= limit);
  } catch (e) {
    return false;
  }
}

// 26/11/2026: Lọc dữ liệu nhạy cảm phía máy chủ cho tài khoản không có quyền xem lương / hợp đồng / hồ sơ cá nhân
export function qtSanitizeUnit(u, QS) {
  if (!u || typeof u !== 'object' || QS.sys) return u;
  const c = JSON.parse(JSON.stringify(u));
  const canSalary = QS.can ? (QS.can(['bl', 'chiluong', 'phieuluong']) || (QS.q && (QS.q.bl === 's' || QS.q.bl === 'x' || QS.q.chiluong === 's' || QS.q.chiluong === 'x'))) : false;
  const canContract = QS.can ? (QS.can(['hd']) || (QS.q && (QS.q.hd === 's' || QS.q.hd === 'x'))) : false;
  const canDossier = QS.can ? (QS.can(['hoso', 'nv']) || (QS.q && (QS.q.hoso === 's' || QS.q.hoso === 'x' || QS.q.nv === 's' || QS.q.nv === 'x'))) : false;

  // Lọc bảng lương & chi lương
  if (!canSalary) {
    delete c.bl;
    delete c.chiluong;
    delete c.congthuc;
    delete c.cocau;
    if (c.data) {
      delete c.data.BL;
      delete c.data.CHILUONG;
      delete c.data.CONGTHUC;
    }
    if (c.base) {
      delete c.base.BL;
      delete c.base.CHILUONG;
      delete c.base.CONGTHUC;
    }
  }

  // Lọc hợp đồng
  if (!canContract) {
    delete c.hd;
    if (c.data) delete c.data.HD;
    if (c.base) delete c.base.HD;
  }

  // Làm sạch các trường nhạy cảm trong danh sách nhân viên nếu không có quyền lương hoặc hồ sơ
  const cleanNvList = list => {
    if (!Array.isArray(list)) return;
    list.forEach(row => {
      if (!row || typeof row !== 'object') return;
      if (!canSalary) {
        delete row['Lương cơ bản'];
        delete row['Mức lương'];
        delete row['Lương đóng BH'];
        delete row['Hệ số lương'];
        delete row['Số tài khoản'];
        delete row['Ngân hàng'];
        delete row['Chi nhánh NH'];
        delete row['Tài khoản ngân hàng'];
      }
      if (!canDossier && !canSalary) {
        if (row['Số CCCD']) row['Số CCCD'] = '***';
        if (row['CCCD']) row['CCCD'] = '***';
        if (row['CMND']) row['CMND'] = '***';
      }
    });
  };

  if (c.data && c.data.NV) cleanNvList(c.data.NV);
  if (c.base && c.base.NV) cleanNvList(c.base.NV);

  return c;
}
// /api/sync/* gọi bằng phiên đăng nhập trang quản trị: thao tác ghi cần quyền SỬA một trong các tính năng sau (ccwifi = Chấm công Wi‑Fi, nơi chạy tự động đồng bộ)
export const QT_SYNC_MODS = {
  'nhan-vien': ['ccwifi', 'appnv', 'nv'], pin: ['ccwifi', 'appnv', 'nv'], 'doi-ma': ['ccwifi', 'appnv', 'nv'], 'mo-khoa': ['ccwifi', 'appnv', 'nv'],
  cong: ['ccwifi', 'cc'], 'don-cap-nhat': ['ccwifi', 'np', 'cc'], 'xm-cap-nhat': ['ccwifi', 'cc', 'np'], 'gt-cap-nhat': ['ccwifi', 'cc', 'np'], 'dk-cap-nhat': ['ccwifi', 'cc', 'np', 'tlsx'], lich: ['ccwifi', 'cc', 'tlsx'], 'ip-dd': ['ccwifi', 'tlsx'],
  phieu: ['ccwifi', 'phieuluong', 'bl', 'chiluong'], 'phieu-tra-loi': ['ccwifi', 'phieuluong', 'bl', 'chiluong'],
  'ho-so': ['ccwifi', 'nv', 'hoso', 'hd', 'appnv'], 'kho-file': ['ccwifi', 'nv', 'hoso', 'hd'], 'kho-xoa': ['ccwifi', 'nv', 'hoso', 'hd'], 'anh-dat': ['ccwifi', 'nv', 'hoso', 'appnv']
};
// phần phân quyền dùng để so: chỉ quản trị viên được đổi (bỏ các trường thay đổi khi dùng bình thường, như lần đăng nhập gần nhất)
export function pqCore(pq) { if (!pq) return null; return { on: !!pq.on, roles: pq.roles || [], users: (pq.users || []).map(u => ({ id: u.id, nv: u.nv || '', user: u.user, role: u.role, dv: u.dv, pb: u.pb, off: !!u.off, qx: u.qx || null, ax: u.ax || null })) }; }
