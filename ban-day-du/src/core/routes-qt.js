/* Admin portal API (/api/qt/*). */
import {
  VER, MA_RE, json, bad, sha256, randHex, cookies, setCookie, setCfg, later,
  logReject, qtKvText, gunzipB64, gzipB64,
} from './helpers.js';
import {
  COOKIE, checkIpRateLimit, reserveQlFail, lockQlIfMax, reserveFail, lockIfMax,
  checkPw, hashPw, pwBad, newSession, session, qtOf, qtUser, qtScope, qtLog,
  qtDeptClone, qtSanitizeUnit, pqCore,
} from './auth.js';
import { xcLoad, xcPbSet, xcSave } from './hr.js';
import { pushTo } from './push.js';
import { handleMailAdmin } from './mail.js';
import { handleTopcvAdmin } from './recruitment.js';
import { getThemeAdminConfig, parseThemeConfig, validateThemeInput } from '../theme-config.js';

export async function handleQtApi({ req, env, url, p, db, cfg, body, now, ip, demo, isSetup }) {
  const r = p.slice(8);
    if (demo && r !== 'toi') return bad('Bản thử không lưu dữ liệu phần mềm quản trị trên máy chủ chung. Phần mềm bản thử chạy với dữ liệu mẫu trên trình duyệt của anh/chị.', 403);
    if (r === 'dang-nhap' && req.method === 'POST') {
      if (await checkIpRateLimit(db, ip, now, 15, 600e3, 'Đăng nhập sai%')) return bad('Địa chỉ IP này đã nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.', 429);
      const ma = String(body.ma || '').trim().toUpperCase(), mk = String(body.mk || '');
      if (ma === 'QUANTRI') {
        if (!isSetup) return bad('Máy chủ chưa cài đặt lần đầu. Mở trang /quan-ly để cài đặt.', 409);
        const lock = Number(((await db.prepare("SELECT v FROM cfg WHERE k = 'ql_lock'").first()) || {}).v || 0); if (lock > now) return bad('Nhập sai nhiều lần. Thử lại sau ' + Math.ceil((lock - now) / 60e3) + ' phút.', 429);
        if (await reserveQlFail(db) > 5) return bad('Nhập sai nhiều lần. Thử lại sau 15 phút.', 429);
        if (!await checkPw(mk, cfg.ql_salt, cfg.ql_pin)) {
          await logReject(db, 'QUANTRI', ip, 'Đăng nhập sai: sai mật khẩu quản trị', req);
          await lockQlIfMax(db, now);
          return bad('Tên đăng nhập hoặc mật khẩu chưa đúng.', 401);
        }
        await setCfg(db, { ql_fail: 0, ql_lock: 0 });
        return json({ ok: true }, 200, { 'set-cookie': await newSession(db, 'qt', null, req) });
      }
      const nv = await db.prepare('SELECT * FROM nv WHERE ma = ?').bind(ma).first();
      if (!nv || !nv.active || !nv.mk || !qtOf(nv)) {
        await logReject(db, ma, ip, 'Đăng nhập sai: không có quyền quản trị', req);
        return bad('Tên đăng nhập hoặc mật khẩu chưa đúng, hoặc tài khoản chưa được cấp quyền vào trang quản trị.', 401);
      }
      if (nv.lock_until > now) return bad('Nhập sai nhiều lần. Thử lại sau ' + Math.ceil((nv.lock_until - now) / 60e3) + ' phút hoặc nhờ quản trị viên mở khóa.', 429);
      if (await reserveFail(db, ma) > 5) return bad('Nhập sai nhiều lần. Thử lại sau 15 phút hoặc nhờ quản trị viên mở khóa.', 429);
      if (!await checkPw(mk, nv.mk_salt, nv.mk)) {
        await logReject(db, ma, ip, 'Đăng nhập sai: sai mật khẩu', req);
        await lockIfMax(db, ma, now);
        return bad('Tên đăng nhập hoặc mật khẩu chưa đúng, hoặc tài khoản chưa được cấp quyền vào trang quản trị.', 401);
      }
      await db.prepare('UPDATE nv SET fail = 0, lock_until = 0, login_at = ? WHERE ma = ?').bind(now, ma).run();
      return json({ ok: true }, 200, { 'set-cookie': await newSession(db, 'qt', ma, req) });
    }
    if (r === 'mo' && req.method === 'POST') { // bấm "Quản trị" trên app: dùng phiên app hiện tại, không phải gõ lại mật khẩu
      const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
      if (!qtOf(s.nv) || !s.nv.co_mk) return bad('Tài khoản này chưa được cấp quyền vào trang quản trị.', 403);
      if (s.nv.mk_doi) return bad('Đổi mật khẩu được cấp trước khi vào trang quản trị (mục Bạn → Đổi mật khẩu).', 403);
      return json({ ok: true, url: '/quan-tri' }, 200, { 'set-cookie': await newSession(db, 'qt', s.nv.ma, req) });
    }
    const U = await qtUser(db, req);
    if (r === 'toi') return U ? json({ ok: true, me: U, ten_cty: cfg.ten_cty, ver: VER, now }) : bad('Chưa đăng nhập.', 401);
    if (r === 'dang-xuat' && req.method === 'POST') { const tok = cookies(req)[COOKIE.qt]; if (tok) await db.prepare('DELETE FROM phien WHERE tok = ?').bind(await sha256(tok)).run(); return json({ ok: true }, 200, { 'set-cookie': setCookie(COOKIE.qt, '', 0) }); }
    if (!U) return bad('Phiên đăng nhập trang quản trị đã hết. Đăng nhập lại.', 401);
    // Góp ý & Báo lỗi nội bộ (dành cho quản trị viên xem & xử lý)
    if (r === 'gop-y' && req.method === 'GET') {
      const list = (await db.prepare("SELECT * FROM gop_y ORDER BY tao DESC LIMIT 300").all()).results;
      return json({ ok: true, list });
    }
    if (r === 'gop-y-cap-nhat' && req.method === 'POST') {
      const id = Number(body.id);
      const tt = body.trang_thai ? String(body.trang_thai).slice(0, 30) : null;
      const gc = body.ghi_chu !== undefined ? String(body.ghi_chu).slice(0, 500) : null;
      const tl = body.tra_loi !== undefined ? String(body.tra_loi).trim().slice(0, 2000) : null; // câu trả lời gửi nhân viên
      const who = (U.ten || 'Admin') + (U.ma ? ' (' + U.ma + ')' : '');

      const cur = await db.prepare("SELECT * FROM gop_y WHERE id = ?").bind(id).first();
      if (!cur) return bad('Không tìm thấy bản ghi góp ý này.', 404);

      let logList = [];
      try { logList = JSON.parse(cur.nhat_ky || '[]'); } catch (e) { logList = []; }

      let tiepNhan = cur.tiep_nhan_luc;
      let xuLy = cur.xu_ly_luc;
      let newTt = cur.trang_thai;
      let newGc = cur.ghi_chu;

      let newTl = cur.tra_loi, tlLuc = cur.tra_loi_luc, tlMoi = false;
      if (tl && tl !== cur.tra_loi) {
        newTl = tl; tlLuc = now; tlMoi = true;
        logList.push({ at: now, who: who, act: 'Trả lời nhân viên: "' + tl.slice(0, 300) + (tl.length > 300 ? '…' : '') + '"' });
        if (!tt || tt === 'moi' || tt === 'dang_xu_ly') { body.trang_thai = 'da_xu_ly'; }
      }
      const tt2 = tlMoi ? (body.trang_thai ? String(body.trang_thai).slice(0, 30) : tt) : tt;

      if (tt2 && tt2 !== cur.trang_thai) {
        newTt = tt2;
        if (!tiepNhan && tt2 !== 'moi') tiepNhan = now;
        if (tt2 === 'dang_xu_ly') {
          logList.push({ at: now, who: who, act: 'Tiếp nhận xử lý' });
        } else if (tt2 === 'da_xu_ly') {
          xuLy = now;
          logList.push({ at: now, who: who, act: 'Xử lý hoàn tất' });
        } else if (tt2 === 'tu_choi') {
          xuLy = now;
          logList.push({ at: now, who: who, act: 'Từ chối yêu cầu' });
        } else if (tt2 === 'moi') {
          logList.push({ at: now, who: who, act: 'Mở lại yêu cầu' });
        }
      }

      if (gc !== null && gc !== cur.ghi_chu) {
        newGc = gc;
        logList.push({ at: now, who: who, act: 'Ghi chú nội bộ: ' + (gc ? '"' + gc + '"' : '(xóa ghi chú)') });
      }

      await db.prepare("UPDATE gop_y SET trang_thai = ?, ghi_chu = ?, tra_loi = ?, tra_loi_luc = ?, cap_nhat = ?, tiep_nhan_luc = ?, xu_ly_luc = ?, nguoi_xu_ly = ?, nhat_ky = ? WHERE id = ?")
        .bind(newTt, newGc, newTl || null, tlLuc || null, now, tiepNhan, xuLy, who, JSON.stringify(logList), id).run();

      if (cur.ma && (tlMoi || (tt2 && tt2 !== cur.trang_thai && (tt2 === 'dang_xu_ly' || tt2 === 'da_xu_ly' || tt2 === 'tu_choi')))) {
        later(req, pushTo(db, cfg, url.origin, [cur.ma], {
          t: tlMoi ? 'Quản trị viên đã trả lời góp ý của bạn' : tt2 === 'dang_xu_ly' ? 'Góp ý của bạn đang được xử lý' : tt2 === 'tu_choi' ? 'Góp ý của bạn đã bị từ chối' : 'Góp ý của bạn đã được xử lý xong',
          b: tlMoi ? newTl.slice(0, 160) : (cur.loai ? cur.loai + ' · ' : '') + String(cur.noi_dung || '').slice(0, 80),
          u: '/',
          tag: 'gy-' + id
        }));
      }

      return json({ ok: true });
    }
    const QS = /^(du-lieu|kv|kv-xoa|nhat-ky|theme|email-log|email-sync|email-pull)$/.test(r) ? await qtScope(db, U) : null; // 20/11/2026 1.0.3
    if (QS && QS.none) return bad('Tài khoản chưa được gán vai trò trong Phân quyền tài khoản – nhờ Quản trị hệ thống gán vai trò.', 403);
    if (r === 'theme') {
      if (!QS || !QS.sys) return bad('Chỉ Quản trị hệ thống mới có quyền cấu hình giao diện theo mùa.', 403);
      if (req.method === 'GET') return json({ ok: true, ...getThemeAdminConfig(cfg, now) });
      if (req.method === 'POST') {
        const curCfg = parseThemeConfig(cfg.theme_config);
        const expRev = body && body.expectedRevision;
        if (expRev !== undefined && expRev !== null && Number(expRev) !== curCfg.revision) {
          return json({ ok: false, loi: 'Cấu hình giao diện vừa được quản trị viên khác cập nhật. Vui lòng tải lại.', ...getThemeAdminConfig(cfg, now) }, 409);
        }
        const v = validateThemeInput(body && body.config ? body.config : body, curCfg, U && U.ten ? U.ten : 'Quản trị hệ thống');
        if (!v.ok) return bad(v.error);
        await setCfg(db, { theme_config: JSON.stringify(v.config) });
        await qtLog(db, U, 'Cấu hình theme App Nhân viên', v.config.preset + ' (' + v.config.mode + ')', 'ok');
        const updatedCfg = { ...cfg, theme_config: JSON.stringify(v.config) };
        return json({ ok: true, ...getThemeAdminConfig(updatedCfg, now) });
      }
    }
    if (r === 'doi-mk' && req.method === 'POST') {
      const cu = String(body.cu || ''), moi = String(body.moi || ''), e = pwBad(moi); if (e) return bad(e);
      if (!U.ma) { if (!await checkPw(cu, cfg.ql_salt, cfg.ql_pin)) return bad('Mật khẩu hiện tại chưa đúng.'); const salt = randHex(16); await setCfg(db, { ql_pin: await hashPw(moi, salt), ql_salt: salt }); return json({ ok: true }); }
      const nv = await db.prepare('SELECT mk, mk_salt FROM nv WHERE ma = ?').bind(U.ma).first(); if (!nv || !await checkPw(cu, nv.mk_salt, nv.mk)) return bad('Mật khẩu hiện tại chưa đúng.');
      if (await checkPw(moi, nv.mk_salt, nv.mk)) return bad('Mật khẩu mới cần khác mật khẩu đang dùng.');
      const salt = randHex(16); await db.prepare('UPDATE nv SET mk = ?, mk_salt = ?, mk_doi = NULL WHERE ma = ?').bind(await hashPw(moi, salt), salt, U.ma).run(); return json({ ok: true });
    }
    // 17/11/2026 21:09 anh duyệt: TẢI FILE TỪ ĐƯỜNG LINK GOOGLE DRIVE / GOOGLE SHEETS (file phải bật "Bất kỳ ai có đường liên kết") – máy chủ tải hộ vì trình duyệt bị chặn tải trực tiếp
    if (r === 'tai-link' && req.method === 'POST') {
      let u0; try { u0 = new URL(String(body.url || '').trim()); } catch (e) { return bad('Đường link chưa đúng.'); }
      const host = u0.hostname.toLowerCase(); if (u0.protocol !== 'https:' || !/^(drive|docs)\.google\.com$/.test(host)) return bad('Chỉ nhận link Google Drive hoặc Google Sheets (drive.google.com, docs.google.com).');
      const id = (u0.pathname.match(/\/d\/([A-Za-z0-9_-]{10,})/) || [])[1] || u0.searchParams.get('id') || ''; if (!/^[A-Za-z0-9_-]{10,}$/.test(id)) return bad('Không tìm thấy mã file trong link – mở file trên Google Drive, bấm Chia sẻ → Sao chép đường liên kết rồi dán lại.');
      if (/\/drive\/folders\//.test(u0.pathname)) return bad('Đây là link thư mục. Phần mềm tải từng file – dán link của file; cả thư mục thì dùng Google Drive cho máy tính.');
      const sheet = host === 'docs.google.com' && /\/spreadsheets\//.test(u0.pathname);
      if (host === 'docs.google.com' && !sheet) return bad('Link Google Docs / Slides không phải bảng tính – chỉ nhận Google Sheets hoặc file Excel, CSV, PDF trên Drive.');
      const src = sheet ? 'https://docs.google.com/spreadsheets/d/' + id + '/export?format=xlsx' : 'https://drive.usercontent.google.com/download?id=' + id + '&export=download&confirm=t';
      let rs; try { rs = await fetch(src, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 (phan-mem-nhan-su)' } }); } catch (e) { return bad('Không kết nối được Google Drive. Thử lại sau ít phút.', 502); }
      const ct = rs.headers.get('content-type') || '';
      if (!rs.ok || /text\/html/i.test(ct)) return bad('Google không cho tải file này. Kiểm tra: file đã bật chia sẻ "Bất kỳ ai có đường liên kết" chưa; file còn tồn tại; file không quá lớn.', 400);
      const len = +(rs.headers.get('content-length') || 0); if (len > 15 * 1048576) return bad('File lớn hơn 15 MB – tải về máy rồi chọn file.');
      const buf = await rs.arrayBuffer(); if (buf.byteLength > 15 * 1048576) return bad('File lớn hơn 15 MB – tải về máy rồi chọn file.');
      const cdp = rs.headers.get('content-disposition') || ''; let name = '';
      const m1 = /filename\*=UTF-8''([^;]+)/i.exec(cdp), m2 = /filename="([^"]+)"/i.exec(cdp);
      try { name = m1 ? decodeURIComponent(m1[1]) : m2 ? m2[1] : ''; } catch (e) { name = m2 ? m2[1] : ''; }
      if (!name) name = (sheet ? 'Google-Sheets-' : 'Google-Drive-') + id.slice(0, 8) + (sheet ? '.xlsx' : '');
      return new Response(buf, { status: 200, headers: { 'content-type': 'application/octet-stream', 'x-ten-file': encodeURIComponent(name.replace(/[\r\n"]/g, '').slice(0, 180)), 'cache-control': 'no-store' } });
    }
  { const mr = await handleMailAdmin({ r, req, url, db, cfg, body, now, U, QS }); if (mr) return mr; }
  { const tr = await handleTopcvAdmin({ r, req, url, db, cfg, body, env }); if (tr) return tr; }
    const kskOk = QS && (QS.sys || QS.q.ksk === 'x' || QS.q.ksk === 's'), kskFile = x => { if (x.k.indexOf('kho:') !== 0 || !x.meta) return false; try { return (typeof x.meta === 'string' ? JSON.parse(x.meta) : x.meta).kho === 'ksk'; } catch (e) { return false; } }; // 10/12/2026 1.0.11: file giấy khám sức khỏe – chỉ tài khoản có quyền Khám sức khỏe định kỳ
    if (r === 'du-lieu') return json({ ok: true, now, list: (await db.prepare('SELECT k, ver, at, nguoi, z, meta, size FROM qt_kv ORDER BY k').all()).results.filter(x => !(x.k.indexOf('unit:') === 0 && !QS.unitOk(x.k.slice(5))) && !(kskFile(x) && !kskOk)).map(x => ({ ...x, ver: QS.pb.length && x.k.indexOf('unit:') === 0 ? x.ver + '~' + QS.pb.slice().sort().join('|') : x.ver, meta: x.meta ? JSON.parse(x.meta) : null })) }); // giới hạn phòng ban: số phiên bản kèm phòng ban – đổi phòng ban thì phần mềm tự tải lại
    if (r === 'nhat-ky') { if (!QS.sys) return bad('Chỉ Quản trị hệ thống xem được nhật ký thao tác.', 403); return json({ ok: true, list: (await db.prepare('SELECT at, ma, ten, hd, k, kq FROM qt_log ORDER BY id DESC LIMIT 1000').all()).results }); }
    if (r === 'kv' && req.method === 'GET') {
      const k = String(url.searchParams.get('k') || ''); const row = await db.prepare('SELECT k, ver, at, nguoi, n, z, meta FROM qt_kv WHERE k = ?').bind(k).first(); if (!row) return bad('Chưa có dữ liệu này trên máy chủ.', 404);
      if (kskFile(row) && !kskOk) { await qtLog(db, U, 'từ chối đọc', k, 'file khám sức khỏe – không có quyền'); return bad('Tài khoản không có quyền xem file khám sức khỏe.', 403); }
      if (k.indexOf('unit:') === 0 && !QS.unitOk(k.slice(5))) { await qtLog(db, U, 'từ chối đọc', k, 'công ty không được giao'); return bad('Tài khoản không được giao công ty này.', 403); }
      if (k.indexOf('unit:') === 0) { // giới hạn phòng ban & lọc dữ liệu nhạy cảm (bảng lương, CCCD, hợp đồng)
        let raw = await qtKvText(db, k);
        try {
          raw = row.z ? await gunzipB64(raw) : raw;
          let unitObj = JSON.parse(raw);
          if (QS.pb && QS.pb.length) {
            unitObj = qtDeptClone(unitObj, QS.pb);
          }
          if (!QS.sys) {
            unitObj = qtSanitizeUnit(unitObj, QS);
          }
          const verSuffix = (QS.pb && QS.pb.length ? '~' + QS.pb.slice().sort().join('|') : '') + (!QS.sys ? '~sanitized' : '');
          return json({ ok: true, k, ver: row.ver + verSuffix, at: row.at, nguoi: row.nguoi, z: 0, v: JSON.stringify(unitObj) });
        } catch (e) {
          return bad('Không đọc được dữ liệu công ty trên máy chủ.', 500);
        }
      }
      const parts = (await db.prepare('SELECT v FROM qt_part WHERE k = ? ORDER BY i').bind(k).all()).results.map(x => x.v);
      return json({ ok: true, k, ver: row.ver, at: row.at, nguoi: row.nguoi, z: row.z, v: parts.join('') });
    }
    /* 10/12/2026 (1.0.11 – góp ý HR khách sạn): TRƯỞNG BỘ PHẬN XẾP CA PHÒNG MÌNH.
       Tài khoản giới hạn phòng ban + quyền xc gửi đúng các ô lịch vừa đổi { k: 'unit:<id>', items: [{ id: Mã NV, iso, nw: mã ca | '', nd: chi nhánh | null }], log: [...] }.
       Máy chủ: chỉ nhận người thuộc phòng ban được xem (gồm phòng con), bỏ ô thuộc kỳ đã khóa, gộp từng ô vào lich của công ty rồi lưu phiên bản mới (máy khác tự gộp khi lưu). */
    if (r === 'xep-ca' && req.method === 'POST') {
      const QX = await qtScope(db, U); if (QX.none) return bad('Tài khoản chưa được gán vai trò.', 403);
      const k = String(body.k || ''); if (!/^unit:[A-Za-z0-9._-]{1,80}$/.test(k)) return bad('Thiếu công ty.');
      if (!QX.unitOk(k.slice(5))) { await qtLog(db, U, 'từ chối xếp ca', k, 'công ty không được giao'); return bad('Tài khoản không được giao công ty này.', 403); }
      if (!QX.sys && !QX.xc && !QX.can(['tlsx'])) { await qtLog(db, U, 'từ chối xếp ca', k, 'không có quyền xếp ca'); return bad('Tài khoản chưa có quyền xếp ca – nhờ quản trị viên tích "Xếp ca làm" trong Phân quyền tài khoản.', 403); }
      const L0 = await xcLoad(db, k); if (L0.loi) return bad(L0.loi, L0.st);
      if (!QX.sys && !QX.can(['tlsx']) && L0.u.lich && L0.u.lich.cfg && +L0.u.lich.cfg.tbpApp === 0) return bad('Công ty đang tắt trưởng bộ phận xếp ca.', 403);
      const ok = QX.pb.length ? xcPbSet(L0.u, QX.pb) : null;
      const R = await xcSave(db, k, L0, U, ok, body.items, body.log, !QX.sys && !QX.can(['tlsx']), body.what, now);
      return R.loi ? bad(R.loi, R.st || 400) : json(R);
    }
    if (r === 'kv' && req.method === 'POST') {
      const k = String(body.k || ''); if (!/^(settings|units|done|ndhist|(kho|unit):[A-Za-z0-9._-]{1,80})$/.test(k)) return bad('Khóa dữ liệu không hợp lệ.');
      if (!QS.w) { await qtLog(db, U, 'từ chối ghi', k, QS.pb.length ? 'giới hạn phòng ban (chỉ xem)' : 'vai trò chỉ xem'); return bad('Tài khoản chỉ có quyền xem – máy chủ không nhận thay đổi.', 403); }
      if (k.indexOf('unit:') === 0 && !QS.unitOk(k.slice(5))) { await qtLog(db, U, 'từ chối ghi', k, 'công ty không được giao'); return bad('Tài khoản không được giao công ty này.', 403); }
      let v = String(body.v == null ? '' : body.v), z = body.z ? 1 : 0;
      if (k === 'units' && !QS.sys) { // chỉ Quản trị hệ thống bớt công ty; công ty ngoài phạm vi của tài khoản luôn được giữ lại
        try {
          const oldTxt = await qtKvText(db, 'units'), oz = (await db.prepare("SELECT z FROM qt_kv WHERE k = 'units'").first() || {}).z;
          const oldIds = oldTxt ? JSON.parse(oz ? await gunzipB64(oldTxt) : oldTxt) : [], newIds = JSON.parse(z ? await gunzipB64(v) : v);
          const miss = (Array.isArray(oldIds) ? oldIds : []).filter(id => !newIds.includes(id));
          if (miss.some(id => QS.unitOk(id))) { await qtLog(db, U, 'từ chối ghi', k, 'bớt công ty'); return bad('Chỉ Quản trị hệ thống mới xóa được công ty.', 403); }
          if (miss.length) { const all = newIds.concat(miss); v = z ? await gzipB64(JSON.stringify(all)) : JSON.stringify(all); }
        } catch (e) { return bad('Không đọc được danh sách công ty.', 400); }
      }
      if (v.length > 60e6) return bad('Dữ liệu quá lớn (tối đa khoảng 60 MB một phần).', 413);
      const old = await db.prepare('SELECT ver, at, nguoi FROM qt_kv WHERE k = ?').bind(k).first(), base = body.base == null ? 0 : +body.base;
      if (old && !body.force && old.ver !== base) return json({ ok: false, xung_dot: true, ver: old.ver, at: old.at, nguoi: old.nguoi, loi: 'Dữ liệu trên máy chủ vừa được ' + (old.nguoi || 'người khác') + ' cập nhật.' }, 409);
      if (!old && !body.force && base > 0) return json({ ok: false, xung_dot: true, ver: 0, loi: 'Dữ liệu này vừa bị xóa trên máy chủ.' }, 409);
      if (k === 'settings' && !U.sys && !z) { // chỉ quản trị viên được đổi phân quyền
        let a = null, b = null; try { b = JSON.parse(v).pq || null; } catch (e) { return bad('Dữ liệu cài đặt không đọc được.'); }
        if (old) { const op = (await db.prepare('SELECT v FROM qt_part WHERE k = ? ORDER BY i').bind(k).all()).results.map(x => x.v).join(''); try { a = JSON.parse(op).pq || null; } catch (e) { } }
        if (JSON.stringify(pqCore(a)) !== JSON.stringify(pqCore(b))) return bad('Chỉ quản trị viên mới sửa được phân quyền tài khoản.', 403);
      } else if (k === 'settings' && !U.sys && z) return bad('Dữ liệu cài đặt phải gửi dạng chưa nén.');
      const ver = (old ? old.ver : 0) + 1, CH = 400000, st = [db.prepare('DELETE FROM qt_part WHERE k = ?').bind(k)]; let n = 0;
      for (let i = 0; i < v.length || i === 0; i += CH) { st.push(db.prepare('INSERT INTO qt_part (k, i, v) VALUES (?, ?, ?)').bind(k, n++, v.slice(i, i + CH))); if (!v.length) break; }
      const meta = body.meta ? JSON.stringify(body.meta).slice(0, 4000) : null;
      st.push(db.prepare('INSERT INTO qt_kv (k, ver, at, nguoi, n, z, meta, size) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(k) DO UPDATE SET ver = excluded.ver, at = excluded.at, nguoi = excluded.nguoi, n = excluded.n, z = excluded.z, meta = excluded.meta, size = excluded.size').bind(k, ver, now, U.ten, n, z, meta, v.length));
      for (let i = 0; i < st.length; i += 4) await db.batch(st.slice(i, i + 4));
      if (k === 'settings' && !z) { try { const ah = JSON.parse(v).appHide || {}; await setCfg(db, { app_an: ['lich', 'cong', 'don', 'luong', 'hoc'].filter(x => ah[x]).join(',') }); } catch (e) { } } // 1.0.8 (03/12/2026): ẩn mục trên app nhân viên
      if (k === 'settings' && !z) { try { const br = JSON.parse(v).brand || {}, lg = String(br.logo || ''); await setCfg(db, { br_ten: String(br.name || '').slice(0, 40), br_logo: /^data:image\/(png|webp|jpeg|svg\+xml);base64,/.test(lg) && lg.length < 250000 ? lg : '' }); } catch (e) { } } // 16/11/2026: thương hiệu riêng → app nhân viên, trang đăng nhập
      if (k === 'settings' && !z && U.sys) {
        try {
          const pq = JSON.parse(v).pq;
          if (pq && Array.isArray(pq.users)) {
            const activeAdmins = new Set(pq.users.filter(u => u && !u.off && u.nv).map(u => String(u.nv).trim().toUpperCase()));
            const dbAdmins = (await db.prepare('SELECT ma FROM nv WHERE qt IS NOT NULL OR mk IS NOT NULL').all()).results || [];
            const orphanSt = [];
            for (const row of dbAdmins) {
              if (!activeAdmins.has(String(row.ma || '').trim().toUpperCase())) {
                orphanSt.push(db.prepare('UPDATE nv SET qt = NULL, mk = NULL, mk_salt = NULL, mk_doi = NULL WHERE ma = ?').bind(row.ma));
                orphanSt.push(db.prepare("DELETE FROM phien WHERE vai = 'qt' AND ma = ?").bind(row.ma));
              }
            }
            if (orphanSt.length) await db.batch(orphanSt);
          }
        } catch (e) { }
      }
      if (k === 'units' && !z) { try { const units = JSON.parse(v) || []; const brands = {}; for (const u of units) { if (u && (u.name || u.id)) { const ub = u.brand || {}; brands[u.name] = { id: u.id, name: ub.name || u.name, sub: ub.sub || '', logo: ub.logo || '', color: ub.color || '' }; if (u.id) brands[u.id] = brands[u.name]; } } await setCfg(db, { cty_brands: JSON.stringify(brands) }); } catch (e) { } }
      await qtLog(db, U, 'lưu dữ liệu', k + ' (bản ' + ver + ')', 'ok');
      return json({ ok: true, ver, at: now, nguoi: U.ten });
    }
    if (r === 'kv-xoa' && req.method === 'POST') { const k = String(body.k || ''); if (!/^(kho|unit):[A-Za-z0-9._-]{1,80}$/.test(k)) return bad('Chỉ xóa được file kho hoặc dữ liệu một công ty.');
      if (k.indexOf('unit:') === 0 ? !QS.sys : !QS.w) { await qtLog(db, U, 'từ chối xóa', k, 'thiếu quyền'); return bad(k.indexOf('unit:') === 0 ? 'Chỉ Quản trị hệ thống mới xóa được dữ liệu một công ty.' : 'Tài khoản chỉ có quyền xem – không xóa được file.', 403); }
      await qtLog(db, U, 'xóa', k, 'ok'); await db.batch([db.prepare('DELETE FROM qt_part WHERE k = ?').bind(k), db.prepare('DELETE FROM qt_kv WHERE k = ?').bind(k)]); return json({ ok: true }); }
    // ----- tài khoản: chỉ quản trị viên -----
    if (r === 'tai-khoan' && req.method === 'GET') return json({ ok: true, now, list: (await db.prepare('SELECT ma, ten, active, qt, mk IS NOT NULL AS co_mk, mk_doi, login_at, lock_until FROM nv WHERE qt IS NOT NULL').all()).results.map(x => ({ ...x, qt: qtOf(x) })) });
    if (r === 'tai-khoan' && req.method === 'POST') {
      if (!U.sys) return bad('Chỉ quản trị viên mới cấp được quyền và mật khẩu.', 403);
      const ma = String(body.ma || '').trim().toUpperCase(); if (!MA_RE.test(ma)) return bad('Mã nhân viên không hợp lệ.');
      if (U.ma === ma && body.qt && !body.qt.sys) return bad('Không tự bỏ quyền quản trị viên của tài khoản đang dùng.');
      let nv = await db.prepare('SELECT ma FROM nv WHERE ma = ?').bind(ma).first();
      if (!nv) { const ten = String(body.ten || '').trim().slice(0, 120); if (!ten) return bad('Nhân viên này chưa có trên máy chủ. Bấm Đồng bộ ở Chấm công Wi‑Fi trước.'); await db.prepare("INSERT INTO nv (ma, ten, active, created, pb, nguon) VALUES (?, ?, 1, ?, ?, 'phan-mem')").bind(ma, ten, now, String(body.pb || '').slice(0, 120)).run(); }
      const q = body.qt ? JSON.stringify({ r: String(body.qt.r || '').slice(0, 30), t: String(body.qt.t || '').slice(0, 60), sys: body.qt.sys ? 1 : 0 }) : null;
      const st = [db.prepare('UPDATE nv SET qt = ? WHERE ma = ?').bind(q, ma)];
      if (body.mk) { const e = pwBad(body.mk); if (e) return bad(e); const salt = randHex(16); st.push(db.prepare('UPDATE nv SET mk = ?, mk_salt = ?, mk_doi = ?, fail = 0, lock_until = 0 WHERE ma = ?').bind(await hashPw(body.mk, salt), salt, U.ma === ma ? null : 1, ma)); }
      if (!q) st.push(db.prepare('UPDATE nv SET mk = NULL, mk_salt = NULL, mk_doi = NULL WHERE ma = ?').bind(ma)); // bỏ quyền quản trị → về đăng nhập bằng mã PIN
      if (body.off !== undefined) st.push(db.prepare('UPDATE nv SET active = ? WHERE ma = ?').bind(body.off ? 0 : 1, ma));
      if (body.mk || !q || body.off) st.push(db.prepare("DELETE FROM phien WHERE ma = ? AND vai IN ('nv','qt')").bind(ma));
      await db.batch(st);
      return json({ ok: true });
    }
    return bad('Không có API này', 404);
}
