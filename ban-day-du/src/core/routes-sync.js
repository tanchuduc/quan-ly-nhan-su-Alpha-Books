/* Desktop HRM sync API (/api/sync/*). */
import {
  VER, VN, MA_RE, CORS, jc, bad, sha256, randHex, isoVN,
  officeIPs, setCfg, qtKvText, later, b64ToBytes,
} from './helpers.js';
import { hashPin, qtUser, qtScope, qtLog, QT_SYNC_MODS, qtOf } from './auth.js';
import {
  GT_COLS, DK_COLS, anhPut, anhDel, anhGetJson, gtAnhDelKeys, gtAnhDataUrl, gtSyncUpd, dkSyncUpd, lichPush, hoSoPush, dkList,
  buildNvMatchMaps, resolveNvMatch, insertMatchedPunches, rematchRejectedMay, baoBanGiao,
} from './hr.js';
import { tbDen, vbTbApi } from './notify.js';
import { bcApi, checkLateWarning } from './cron.js';
import { pushTo } from './push.js';
import { hasR2, putMedia, deleteMedia, deleteMediaList } from '../modules/r2-media.js';

export async function handleSyncApi({ req, env, url, p, db, cfg, body, now, ip, demo }) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const key = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    // 13/11/2026: phần mềm mở từ chính máy chủ này (/quan-tri) dùng phiên đăng nhập của người có quyền quản trị thay cho Mã kết nối
    const viaQt = key === 'phien' && !demo && !!(await qtUser(db, req));
    if (!viaQt && (!cfg.sync_key || !key || await sha256(key) !== cfg.sync_key)) return jc({ ok: false, loi: 'Mã kết nối không đúng hoặc chưa tạo. Vào trang Quản lý → Cài đặt → Kết nối Phần mềm quản lý nhân sự toàn diện.' }, 401);
    const r = p.slice(10);
    if (viaQt) { // 20/11/2026 1.0.3: kiểm quyền theo vai trò khi phần mềm trên máy chủ gọi đồng bộ bằng phiên đăng nhập
      const QU = await qtUser(db, req), QS = await qtScope(db, QU), ghi = req.method === 'POST';
      if (!QS.sys) {
        const ok = !QS.none && !QS.pb.length && (!ghi || (QT_SYNC_MODS[r] ? QS.can(QT_SYNC_MODS[r]) : QS.w));
        if (!ok) { await qtLog(db, QU, 'từ chối đồng bộ', r, QS.none ? 'chưa có vai trò' : QS.pb.length ? 'giới hạn phòng ban' : 'thiếu quyền sửa'); return jc({ ok: false, loi: QS.none ? 'Tài khoản chưa được gán vai trò.' : 'Tài khoản không có quyền ' + (ghi ? 'cập nhật' : 'xem') + ' dữ liệu này trên máy chủ.' }, 403); }
      }
      if (ghi && /^(pin|doi-ma|mo-khoa|kho-xoa|phieu)$/.test(r)) await qtLog(db, QU, 'đồng bộ ' + r, r === 'pin' || r === 'mo-khoa' ? String(body.ma || '') : r === 'doi-ma' ? String(body.cu || '') + ' → ' + String(body.moi || '') : String(body.ym || ''), 'ok');
    }
    if (r === 'ping') {
      const n = await db.prepare('SELECT COUNT(*) AS n, SUM(CASE WHEN pin IS NOT NULL THEN 1 ELSE 0 END) AS c FROM nv WHERE active = 1').first();
      return jc({ ok: true, ver: VER, ten_cty: cfg.ten_cty, che_do: cfg.che_do, so_nv: n.n || 0, co_pin: n.c || 0, now });
    }
    if (r === 'nhan-vien' && req.method === 'POST') {
      if (body.cty && body.brand) {
        try {
          const cur = JSON.parse(cfg.cty_brands || '{}');
          cur[body.cty] = { name: (body.brand && body.brand.name) || body.cty, sub: (body.brand && body.brand.sub) || '', logo: (body.brand && body.brand.logo) || '', color: (body.brand && body.brand.color) || '' };
          await setCfg(db, { cty_brands: JSON.stringify(cur) });
        } catch (e) { }
      }
      const list = Array.isArray(body.list) ? body.list.slice(0, 2000) : [], out = { them: 0, sua: 0, khoa: 0, chua_pin: [] }, st = [], maSet = new Set();
      // 23/12/2026: đọc 1 lần cả bảng nv thay vì từng người; chỉ UPDATE người thực sự thay đổi (trước đây mỗi lần tự đồng bộ ghi đè toàn bộ nhân viên)
      const oldBy = {}; for (const o of ((await db.prepare('SELECT ma, pin, ten, active, pb, ncc, nguon, cty, mcc FROM nv').all()).results || [])) oldBy[String(o.ma)] = o;
      let mccDoi = false;
      for (const x of list) {
        const ma = String(x.ma || '').trim().toUpperCase(), ten = String(x.ten || '').trim().slice(0, 120);
        if (!MA_RE.test(ma) || !ten) continue;
        maSet.add(ma);
        const old = oldBy[ma] || null;
        const cty = String(x.cty || '').slice(0, 120), mcc = String(x.mcc || '').trim().slice(0, 40), pb = String(x.pb || '').slice(0, 120), act = x.active ? 1 : 0, ncc = x.ncc ? 1 : 0;
        if (!old) { st.push(db.prepare("INSERT INTO nv (ma, ten, active, created, pb, ncc, nguon, cty, mcc) VALUES (?, ?, ?, ?, ?, ?, 'phan-mem', ?, ?) ON CONFLICT(ma) DO UPDATE SET ten = excluded.ten, active = excluded.active, pb = excluded.pb, ncc = excluded.ncc, nguon = 'phan-mem', cty = excluded.cty, mcc = excluded.mcc").bind(ma, ten, act, now, pb, ncc, cty, mcc)); out.them++; out.chua_pin.push(ma); if (mcc) mccDoi = true; }
        else {
          const doi = old.ten !== ten || Number(old.active || 0) !== act || String(old.pb || '') !== pb || Number(old.ncc || 0) !== ncc || old.nguon !== 'phan-mem' || String(old.cty || '') !== cty || String(old.mcc || '') !== mcc;
          if (doi) { st.push(db.prepare("UPDATE nv SET ten = ?, active = ?, pb = ?, ncc = ?, nguon = 'phan-mem', cty = ?, mcc = ? WHERE ma = ?").bind(ten, act, pb, ncc, cty, mcc, ma)); out.sua++; if (String(old.mcc || '') !== mcc || (act && !Number(old.active || 0))) mccDoi = true; }
          if (!old.pin) out.chua_pin.push(ma);
        }
        if (!act && (!old || Number(old.active || 0))) st.push(db.prepare("DELETE FROM phien WHERE vai = 'nv' AND ma = ?").bind(ma));
      }
      const syncCty = String(body.cty || '').slice(0, 120);
      if (syncCty && maSet.size > 0) { // Khóa các mã cũ của công ty này không còn trong danh sách đồng bộ để tránh trùng 2 dòng trên Trang quản lý
        const curRows = (await db.prepare("SELECT ma FROM nv WHERE nguon = 'phan-mem' AND cty = ? AND active = 1").bind(syncCty).all()).results || [];
        for (const r0 of curRows) {
          if (!maSet.has(String(r0.ma || '').toUpperCase())) {
            st.push(db.prepare('UPDATE nv SET active = 0 WHERE ma = ?').bind(r0.ma));
            st.push(db.prepare("DELETE FROM phien WHERE vai = 'nv' AND ma = ?").bind(r0.ma));
            out.khoa++;
          }
        }
      }
      if (st.length) await db.batch(st);
      if (mccDoi) { try { const rm = await rematchRejectedMay(db, now); if (rm.them) out.khop_lai = rm.them; } catch (e) { } } // 23/12/2026: chỉ khớp lại lượt chấm bị từ chối khi có người mới / đổi Mã chấm công / mở lại tài khoản
      return jc({ ok: true, ...out });
    }
    // 17/11/2026 (thử nghiệm hadu.vn, góp ý mục 4): ĐỔI MÃ NV – chuyển mọi dữ liệu trên máy chủ từ mã cũ sang mã mới.
    // Mã mới không được trùng mã đang có / đã từng có trên máy chủ. PIN giữ nguyên; phiên đăng nhập cũ bị hủy → nhân viên đăng nhập lại bằng mã mới.
    if (r === 'doi-ma' && req.method === 'POST') {
      const cu = String(body.cu || '').trim().toUpperCase(), moi = String(body.moi || '').trim().toUpperCase(), RX = MA_RE;
      if (!RX.test(cu) || !RX.test(moi) || cu === moi) return jc({ ok: false, loi: 'Mã NV không hợp lệ (chữ, số, dấu . _ -, tối đa 20 ký tự).' }, 400);
      const T = ['nv', 'phien', 'cham', 'tu_choi', 'may_nv', 'don', 'cong', 'phieu', 'lich', 'dk_ca', 'ho_so', 'kho_file', 'anh', 'bao_sai', 'hn_xong', 'dt_kq', 'xin_muon', 'giai_trinh', 'don_khac', 'push_sub', 'tb_doc'];
      for (const t of T) { try { const x = await db.prepare('SELECT 1 AS c FROM ' + t + ' WHERE ma = ? LIMIT 1').bind(moi).first(); if (x && t !== 'phien') return jc({ ok: false, loi: 'Mã ' + moi + ' đã có hoặc đã từng có dữ liệu trên máy chủ – chọn mã khác.' }, 409); } catch (e) { } }
      const st = [db.prepare("DELETE FROM phien WHERE vai = 'nv' AND ma = ?").bind(cu)];
      for (const t of T) if (t !== 'phien') st.push(db.prepare('UPDATE ' + t + ' SET ma = ? WHERE ma = ?').bind(moi, cu));
      for (const t of ['don', 'xin_muon', 'giai_trinh', 'don_khac']) st.push(db.prepare('UPDATE don_khac SET ma_doi = ? WHERE ma_doi = ?').bind(moi, cu)), st.push(db.prepare('UPDATE ' + t + ' SET duyet_ma = ? WHERE duyet_ma = ?').bind(moi, cu)), st.push(db.prepare('UPDATE ' + t + ' SET duyet_boi = ? WHERE duyet_boi = ?').bind(moi, cu));
      st.push(db.prepare('UPDATE phien SET ma = ? WHERE ma = ? AND vai <> ?').bind(moi, cu, 'nv'));
      const sv = []; for (const q of st) sv.push(q); let n = 0;
      for (const q of sv) { try { const x = await q.run(); n += (x.meta && x.meta.changes) || 0; } catch (e) { /* bảng chưa có ở máy chủ cũ thì bỏ qua */ } }
      try { // người nhận thông báo theo danh sách mã
        const L = (await db.prepare("SELECT id, den FROM tb WHERE den LIKE ?").bind('%"' + cu + '"%').all()).results;
        for (const x of L) { const d = tbDen(x); if (Array.isArray(d.ma)) { d.ma = d.ma.map(v => String(v).toUpperCase() === cu ? moi : v); await db.prepare('UPDATE tb SET den = ? WHERE id = ?').bind(JSON.stringify(d), x.id).run(); } }
      } catch (e) { }
      try { // đồng bộ luôn mã nhân viên trong phân quyền (settings.pq.users) trên máy chủ
        const sRow = await db.prepare("SELECT ver, z, meta FROM qt_kv WHERE k = 'settings'").first();
        if (sRow && !sRow.z) {
          const sTxt = await qtKvText(db, 'settings');
          const sObj = JSON.parse(sTxt || '{}');
          const users = sObj && sObj.pq && Array.isArray(sObj.pq.users) ? sObj.pq.users : [];
          let pqChanged = false;
          for (const u0 of users) {
            if (u0 && u0.nv && String(u0.nv).toUpperCase() === cu) {
              u0.nv = moi; u0.user = moi.toLowerCase(); pqChanged = true;
            }
          }
          if (pqChanged) {
            const vNew = JSON.stringify(sObj), ver = (sRow.ver || 0) + 1, CH = 400000;
            const pqSt = [db.prepare("DELETE FROM qt_part WHERE k = 'settings'")];
            let pn = 0;
            for (let i = 0; i < vNew.length || i === 0; i += CH) { pqSt.push(db.prepare("INSERT INTO qt_part (k, i, v) VALUES ('settings', ?, ?)").bind(pn++, vNew.slice(i, i + CH))); if (!vNew.length) break; }
            pqSt.push(db.prepare("UPDATE qt_kv SET ver = ?, at = ?, n = ?, size = ? WHERE k = 'settings'").bind(ver, now, pn, vNew.length));
            for (let i = 0; i < pqSt.length; i += 4) await db.batch(pqSt.slice(i, i + 4));
          }
        }
      } catch (e) { }
      return jc({ ok: true, n });
    }
    if (r === 'pin' && req.method === 'POST') {
      const ma = String(body.ma || '').trim().toUpperCase(), pin = String(body.pin || '');
      if (!/^\d{4,8}$/.test(pin)) return jc({ ok: false, loi: 'Mã PIN 4–8 chữ số.' }, 400);
      const old = await db.prepare('SELECT ma, qt, mk FROM nv WHERE ma = ?').bind(ma).first(), salt = randHex(16), h = await hashPin(pin, salt);
      let clearQt = false;
      if (old && (old.mk || old.qt)) {
        let isActiveAdmin = false;
        try {
          const sTxt = await qtKvText(db, 'settings');
          const pqUsers = sTxt ? ((JSON.parse(sTxt).pq || {}).users || []) : [];
          isActiveAdmin = pqUsers.some(u => u && !u.off && String(u.nv || '').trim().toUpperCase() === ma);
        } catch (e) { isActiveAdmin = !!(old.mk && qtOf(old)); }
        if (isActiveAdmin) return jc({ ok: false, loi: 'Tài khoản này đang có quyền quản trị – hãy đổi mật khẩu ở mục Phân quyền tài khoản.' }, 400);
        clearQt = true;
      }
      let upStmt;
      if (old) upStmt = db.prepare('UPDATE nv SET pin = ?, salt = ?, fail = 0, lock_until = 0, active = 1, pin_doi = NULL, pin_cap_at = ?' + (clearQt ? ', qt = NULL, mk = NULL, mk_salt = NULL, mk_doi = NULL' : '') + (body.cty ? ', cty = ?' : '') + ' WHERE ma = ?').bind(...(body.cty ? [h, salt, now, String(body.cty).slice(0, 120), ma] : [h, salt, now, ma]));
      else { const ten = String(body.ten || '').trim().slice(0, 120); if (!ten) return jc({ ok: false, loi: 'Thiếu họ tên.' }, 400); upStmt = db.prepare("INSERT INTO nv (ma, ten, pin, salt, active, created, pb, nguon, cty, pin_cap_at) VALUES (?, ?, ?, ?, 1, ?, ?, 'phan-mem', ?, ?) ON CONFLICT(ma) DO UPDATE SET pin = excluded.pin, salt = excluded.salt, fail = 0, lock_until = 0, active = 1, pin_doi = NULL, pin_cap_at = excluded.pin_cap_at").bind(ma, ten, h, salt, now, String(body.pb || '').slice(0, 120), String(body.cty || '').slice(0, 120), now); } // 17/11: chạy song song với "nhan-vien" (cấp hàng loạt) không còn mất PIN
      await db.batch([upStmt, db.prepare(clearQt ? "DELETE FROM phien WHERE ma = ? AND vai IN ('nv','qt')" : "DELETE FROM phien WHERE vai = 'nv' AND ma = ?").bind(ma)]); // vá: đổi PIN + hủy phiên trong 1 transaction
      return jc({ ok: true });
    }

    // 12/11/2026: trang Ứng dụng nhân viên của phần mềm – trạng thái tài khoản (đăng nhập lần cuối, đang khóa tạm do nhập sai PIN), mở khóa
    if (r === 'tai-khoan') return jc({ ok: true, now, list: (await db.prepare('SELECT ma, active, pin IS NOT NULL AS co_pin, fail, lock_until, login_at, pin_doi FROM nv').all()).results });
    if (r === 'mo-khoa' && req.method === 'POST') { const ma = String(body.ma || '').trim().toUpperCase(); await db.prepare('UPDATE nv SET fail = 0, lock_until = 0 WHERE ma = ?').bind(ma).run(); return jc({ ok: true }); }
    if (r === 'cham') {
      const tu = String(url.searchParams.get('tu') || ''), den = String(url.searchParams.get('den') || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(tu) || !/^\d{4}-\d{2}-\d{2}$/.test(den)) return jc({ ok: false, loi: 'tu, den dạng YYYY-MM-DD' }, 400);
      const from = Date.UTC(+tu.slice(0, 4), +tu.slice(5, 7) - 1, +tu.slice(8, 10)) - VN, to = Date.UTC(+den.slice(0, 4), +den.slice(5, 7) - 1, +den.slice(8, 10)) - VN + 864e5;
      // 23/12/2026: bỏ JOIN nv + hỗ trợ đồng bộ tăng dần (1.0.14) theo cham_v & sau
      const v = String(cfg.cham_v || '0'), sau = Number(url.searchParams.get('sau') || 0), tang = sau > 0 && String(url.searchParams.get('v') || '') === v;
      const raw = tang
        ? ((await db.prepare('SELECT id, ma, t, loai, cach, ghi, huy FROM cham WHERE id > ? AND +t >= ? AND +t < ? ORDER BY id').bind(sau, from, to).all()).results || [])
        : ((await db.prepare('SELECT id, ma, t, loai, cach, ghi, huy FROM cham WHERE t >= ? AND t < ? ORDER BY t').bind(from, to).all()).results || []);
      const max = raw.reduce((m, x) => Math.max(m, x.id), tang ? sau : 0);
      const rows = raw.filter(x => !x.huy).map(x => ({ id: x.id, ma: x.ma, t: x.t, loai: x.loai, cach: x.cach, ghi: x.ghi || '' }));
      return jc({ ok: true, list: rows, v, max, tang: tang ? 1 : 0 });
    }
    if (r === 'cham-may' && req.method === 'POST') {
      const list = Array.isArray(body.list) ? body.list.slice(0, 2000) : [];
      if (!list.length) return jc({ ok: true, them: 0, trung: 0, khong_khop: [] });
      const mayTen = String(body.may || 'ZKTeco').trim().slice(0, 80);
      const nvs = (await db.prepare('SELECT ma, ten, active, mcc FROM nv').all()).results || [];
      const maps = buildNvMatchMaps(nvs);
      const items = [], unkItems = [], unkSet = new Set();
      let minUnkT = Infinity, maxUnkT = -Infinity;
      for (const x of list) {
        const t = Number(x && x.t);
        if (!Number.isFinite(t) || t < 1577836800000 || t > now + 864e5) continue;
        const mccRaw = String((x && (x.mcc != null ? x.mcc : x.ma)) || '').trim();
        const maRaw = String((x && x.ma) || '').trim().toUpperCase();
        const res = resolveNvMatch(maps, mccRaw, maRaw);
        const tbName = String((x && x.may) || mayTen).slice(0, 80);
        if (!res.ma) {
          if (mccRaw) {
            if (unkSet.size < 50) unkSet.add(mccRaw);
            unkItems.push({ ma: mccRaw.slice(0, 30), t, tb: tbName, lyDo: res.lyDo });
            if (t < minUnkT) minUnkT = t; if (t > maxUnkT) maxUnkT = t;
          }
          continue;
        }
        const loai = x.loai === 'vao' || x.loai === 'ra' ? x.loai : 'auto';
        items.push({ ma: res.ma, t, loai, tb: tbName });
      }
      if (unkItems.length) {
        const exTc = (await db.prepare("SELECT ma, t FROM tu_choi WHERE t >= ? AND t <= ? AND ly_do LIKE 'Máy chấm công:%'").bind(minUnkT - 120000, maxUnkT + 120000).all()).results || [];
        const tcTs = {};
        for (const e of exTc) (tcTs[e.ma] = tcTs[e.ma] || []).push(e.t);
        const tcSt = [];
        for (const u of unkItems) {
          const ts = tcTs[u.ma] || (tcTs[u.ma] = []);
          if (ts.some(et => Math.abs(et - u.t) < 120000)) continue;
          tcSt.push(db.prepare('INSERT INTO tu_choi (t, ma, ip, ly_do, tb, may) VALUES (?, ?, ?, ?, ?, ?)').bind(u.t, u.ma, ip, u.lyDo, u.tb, null));
          ts.push(u.t);
        }
        for (let i = 0; i < tcSt.length; i += 80) await db.batch(tcSt.slice(i, i + 80));
      }
      const { them, trung, vaoToday } = await insertMatchedPunches(db, items, now, ip);
      if (vaoToday.size) {
        const origin = cfg.origin || url.origin, todayIso = isoVN(now);
        later(req, (async () => {
          for (const [ma, tVao] of vaoToday.entries()) {
            const w = await checkLateWarning(db, cfg, ma, tVao, now, demo);
            if (w) await pushTo(db, cfg, origin, [ma], { t: (w.level === 'red' ? '🔴 ' : '⏱️ ') + w.title, b: w.message, u: '/?tab=cong', tag: 'late-' + todayIso });
          }
        })());
      }
      return jc({ ok: true, them, trung, khong_khop: [...unkSet] });
    }
    if (r === 'xoa-don' && req.method === 'POST') { // 07/12/2026 1.0.10 (góp ý người dùng): Quản trị xóa hẳn đơn – mất ở app mọi người, lưu vết ở nhật ký thao tác (qt_log)
      const so = String(body.so || '').trim().slice(0, 60); if (!so) return jc({ ok: false, loi: 'Thiếu số đơn.' }, 400);
      const LU = viaQt ? await qtUser(db, req) : { ma: 'phan-mem', ten: String(body.nguoi || '').slice(0, 60) };
      if (viaQt && !(await qtScope(db, LU)).sys) { await qtLog(db, LU, 'từ chối xóa đơn', so, 'không phải Quản trị hệ thống'); return jc({ ok: false, loi: 'Chỉ Quản trị hệ thống mới xóa hẳn được đơn.' }, 403); }
      let n = 0, tom = '';
      for (const t of ['don', 'xin_muon', 'giai_trinh', 'don_khac']) {
        const x = await db.prepare('SELECT * FROM ' + t + ' WHERE so = ?').bind(so).first(); if (!x) continue;
        tom = [t, x.ma, x.loai || x.kieu || '', x.tu || x.ngay || '', x.den || '', x.trang_thai || '', x.ly_do || ''].join(' · ');
        await db.prepare('DELETE FROM ' + t + ' WHERE so = ?').bind(so).run(); n++;
      }
      const gtKeys = await gtAnhDelKeys(db, so);
      await db.batch([db.prepare('DELETE FROM gt_anh WHERE so = ?').bind(so), db.prepare('DELETE FROM an_don WHERE so = ?').bind(so)]);
      await deleteMediaList(env, gtKeys);
      await qtLog(db, LU, 'xóa hẳn đơn', so, n ? tom : 'không có trên máy chủ');
      return jc({ ok: true, n });
    }
    if (r === 'don') {
      const tu = String(url.searchParams.get('tu') || '2000-01-01');
      return jc({ ok: true, list: (await db.prepare('SELECT * FROM don WHERE den >= ? ORDER BY tao').bind(tu).all()).results });
    }
    { const vt = await vbTbApi(r, env, db, cfg, body, url, req, now, false, jc, c => !!c); if (vt) return vt; } // 16/11: kho thông tin chung + thông báo
    { const vt = await bcApi(r, db, cfg, body, url, req, now, false, jc, c => !!c); if (vt) return vt; } // 16/11 13:29: gửi báo cáo định kỳ
    if (r === 'xin-muon') return jc({ ok: true, list: (await db.prepare('SELECT * FROM xin_muon WHERE ngay >= ? ORDER BY tao').bind(String(url.searchParams.get('tu') || '2000-01-01')).all()).results }); // 16/11
    if (r === 'giai-trinh') return jc({ ok: true, list: (await db.prepare('SELECT ' + GT_COLS + ' FROM giai_trinh WHERE ngay >= ? ORDER BY tao').bind(String(url.searchParams.get('tu') || '2000-01-01')).all()).results }); // 25/11/2026 1.0.5
    if (r === 'gt-anh') { const v = await gtAnhDataUrl(env, db, String(url.searchParams.get('so') || ''), +url.searchParams.get('i') || 0); return v ? jc({ ok: true, v }) : jc({ ok: false, loi: 'Không có ảnh' }, 404); }
    if (r === 'gt-cap-nhat' && req.method === 'POST') return gtSyncUpd(db, cfg, url, req, body, now, null);
    if (r === 'don-khac') return jc({ ok: true, list: (await db.prepare('SELECT ' + DK_COLS + ' FROM don_khac WHERE ngay >= ? ORDER BY tao').bind(String(url.searchParams.get('tu') || '2000-01-01')).all()).results }); // 25/11/2026 1.0.5
    if (r === 'dk-cap-nhat' && req.method === 'POST') return dkSyncUpd(db, cfg, url, req, body, now, null);
    if (r === 'xm-cap-nhat' && req.method === 'POST') {
      const list = Array.isArray(body.list) ? body.list.slice(0, 1000) : [], st = [], bao = [];
      for (const x of list) {
        if (!['Đã duyệt', 'Từ chối', 'Chờ duyệt'].includes(x.trang_thai)) continue;
        const o = await db.prepare('SELECT ma, ngay, kieu, trang_thai FROM xin_muon WHERE so = ?').bind(String(x.so)).first(); if (!o) continue;
        st.push(db.prepare('UPDATE xin_muon SET trang_thai = ?, nguoi_duyet = ?, ngay_duyet = ?, ly_do_tc = ?, cap_nhat = ? WHERE so = ?').bind(x.trang_thai, String(x.nguoi_duyet || '').slice(0, 80), String(x.ngay_duyet || ''), String(x.ly_do_tc || '').slice(0, 300), now, String(x.so)));
        if (o.trang_thai !== x.trang_thai && x.trang_thai !== 'Chờ duyệt') bao.push({ ma: o.ma, m: { t: 'Đơn xin ' + (o.kieu === 'muon' ? 'đi muộn' : 'về sớm') + ' ' + (x.trang_thai === 'Đã duyệt' ? 'đã được duyệt' : 'bị từ chối'), b: o.ngay.slice(8) + '/' + o.ngay.slice(5, 7) + ' · ' + String(x.nguoi_duyet || '') + (x.ly_do_tc ? ': ' + x.ly_do_tc : ''), u: '/?tab=don', tag: String(x.so) } });
      }
      if (st.length) await db.batch(st);
      if (bao.length) later(req, Promise.all(bao.map(b => pushTo(db, cfg, url.origin, [b.ma], b.m))));
      return jc({ ok: true, n: st.length });
    }
    if (r === 'don-cap-nhat' && req.method === 'POST') {
      const list = Array.isArray(body.list) ? body.list.slice(0, 1000) : [], st = [], bao = [];
      for (const x of list) {
        if (!['Đã duyệt', 'Từ chối', 'Chờ duyệt'].includes(x.trang_thai)) continue;
        const o = await db.prepare('SELECT ma, loai, tu, den, trang_thai FROM don WHERE so = ?').bind(String(x.so)).first(); if (!o) continue;
        st.push(db.prepare('UPDATE don SET trang_thai = ?, nguoi_duyet = ?, ngay_duyet = ?, ly_do_tc = ?, so_ngay = COALESCE(?, so_ngay), cap_nhat = ? WHERE so = ?').bind(x.trang_thai, String(x.nguoi_duyet || '').slice(0, 80), String(x.ngay_duyet || ''), String(x.ly_do_tc || '').slice(0, 300), x.so_ngay == null ? null : Number(x.so_ngay), now, String(x.so)));
        if (o.trang_thai !== x.trang_thai && x.trang_thai !== 'Chờ duyệt') {
          const ttl = 'Đơn ' + String(o.loai || 'nghỉ').replace(/^đơn\s+/i, '').toLowerCase() + ' ' + (x.trang_thai === 'Đã duyệt' ? 'đã được duyệt' : 'bị từ chối');
          const msgBody = String(o.tu || '').slice(8) + '/' + String(o.tu || '').slice(5, 7) + ' · ' + String(x.nguoi_duyet || '') + (x.ly_do_tc ? ': ' + x.ly_do_tc : '');
          bao.push({ ma: o.ma, m: { t: ttl, b: msgBody, u: '/?tab=don', tag: String(x.so) } });
          const ccRows = (await db.prepare('SELECT ma FROM don_cc WHERE so = ?').bind(String(x.so)).all()).results || [];
          if (ccRows.length) {
            const nvRow = await db.prepare('SELECT ten FROM nv WHERE ma = ?').bind(o.ma).first();
            const tenGui = (nvRow && nvRow.ten) || o.ma;
            const ccMas = ccRows.map(c => c.ma).filter(m => m && m !== o.ma);
            if (ccMas.length) bao.push({ ma: ccMas, m: { t: ttl + ' (' + tenGui + ')', b: msgBody, u: '/?tab=don', tag: String(x.so) + '-cc' } });
          }
          if (x.trang_thai === 'Đã duyệt') later(req, baoBanGiao(db, cfg, url.origin, String(x.so)));
        }
      }
      if (st.length) await db.batch(st);
      if (bao.length) later(req, Promise.all(bao.map(b => pushTo(db, cfg, url.origin, Array.isArray(b.ma) ? b.ma : [b.ma], b.m))));
      return jc({ ok: true, n: st.length });
    }
    if (r === 'cong' && req.method === 'POST') {
      const ym = String(body.ym || ''); if (!/^\d{4}-\d{2}$/.test(ym)) return jc({ ok: false, loi: 'ym dạng YYYY-MM' }, 400);
      const list = Array.isArray(body.list) ? body.list.slice(0, 2000) : [], st = [];
      const C0 = {}; ((await db.prepare('SELECT ma, du_lieu FROM cong WHERE ym = ?').bind(ym).all()).results || []).forEach(r => { C0[r.ma] = r.du_lieu; });
      for (const x of list) {
        const ma = String(x.ma || '').toUpperCase(), dl = JSON.stringify(x.du_lieu || {}).slice(0, 20000);
        if (C0[ma] != null && C0[ma] === dl) continue; // không đổi → giữ xác nhận cũ
        st.push(db.prepare('INSERT INTO cong (ym, ma, du_lieu, chot, nguoi, xn, xn_at, phan_hoi) VALUES (?, ?, ?, ?, ?, 0, NULL, NULL) ON CONFLICT(ym, ma) DO UPDATE SET du_lieu = excluded.du_lieu, chot = excluded.chot, nguoi = excluded.nguoi, xn = 0, xn_at = NULL, phan_hoi = NULL').bind(ym, ma, dl, now, String(body.nguoi || '').slice(0, 80)));
      }
      for (let i = 0; i < st.length; i += 100) await db.batch(st.slice(i, i + 100));
      // 26/11/2026: Gửi Push Notification khi chốt công chính thức (chot: true hoặc có bản ghi không tạm)
      const isOfficialLock = !!(body.chot || (body.tam === false && list.some(x => x.du_lieu && !x.du_lieu.tam)));
      if (isOfficialLock) {
        const mas = [...new Set(list.map(x => String(x.ma || '').toUpperCase()).filter(Boolean))];
        if (mas.length) {
          const hanTxt = body.han_xn ? ' (hạn xác nhận: ' + body.han_xn + ')' : '';
          later(req, pushTo(db, cfg, url.origin, mas, {
            t: 'Đã có bảng công tháng ' + (+ym.slice(5)) + '/' + ym.slice(0, 4),
            b: 'HCNS đã chốt bảng chấm công tháng ' + (+ym.slice(5)) + '/' + ym.slice(0, 4) + hanTxt + '. Bấm để kiểm tra và xác nhận.',
            u: '/?tab=cong',
            tag: 'cong-' + ym
          }));
        }
      }
      return jc({ ok: true, n: st.length });
    }
    if (r === 'phieu' && req.method === 'POST') {
      const ym = String(body.ym || ''); if (!/^\d{4}-\d{2}$/.test(ym)) return jc({ ok: false, loi: 'ym dạng YYYY-MM' }, 400);
      const list = Array.isArray(body.list) ? body.list.slice(0, 2000) : [], st = [];
      for (const x of list) {
        const ma = String(x.ma || '').trim().toUpperCase(); if (!MA_RE.test(ma)) continue;
        st.push(db.prepare("INSERT INTO phieu (ym, ma, du_lieu, chot, nguoi, gui, xem_at, hoi) VALUES (?, ?, ?, ?, ?, ?, NULL, '[]') ON CONFLICT(ym, ma) DO UPDATE SET du_lieu = excluded.du_lieu, chot = excluded.chot, nguoi = excluded.nguoi, gui = excluded.gui, xem_at = CASE WHEN phieu.du_lieu = excluded.du_lieu THEN phieu.xem_at ELSE NULL END").bind(ym, ma, JSON.stringify(x.du_lieu || {}).slice(0, 30000), String(body.chot || '').slice(0, 40), String(body.nguoi || '').slice(0, 80), now));
      }
      if (st.length) await db.batch(st);
      return jc({ ok: true, n: st.length });
    }
    if (r === 'phieu-hoi') {
      const ym = String(url.searchParams.get('ym') || '');
      return jc({ ok: true, list: (await db.prepare('SELECT ma, xem_at, hoi FROM phieu WHERE ym = ?').bind(ym).all()).results.map(x => ({ ma: x.ma, xem_at: x.xem_at, hoi: JSON.parse(x.hoi || '[]') })) });
    }
    if (r === 'phieu-tra-loi' && req.method === 'POST') {
      const ym = String(body.ym || ''), ma = String(body.ma || '').toUpperCase(), i = +body.idx, tl = String(body.tra_loi || '').trim().slice(0, 500);
      const row = await db.prepare('SELECT hoi FROM phieu WHERE ym = ? AND ma = ?').bind(ym, ma).first(); if (!row || !tl) return jc({ ok: false, loi: 'Không có câu hỏi này.' }, 404);
      const a = JSON.parse(row.hoi || '[]'); if (!a[i]) return jc({ ok: false, loi: 'Không có câu hỏi này.' }, 404);
      a[i].tl = tl; a[i].tl_at = now; a[i].tl_by = String(body.nguoi || '').slice(0, 80);
      await db.prepare('UPDATE phieu SET hoi = ? WHERE ym = ? AND ma = ?').bind(JSON.stringify(a), ym, ma).run();
      return jc({ ok: true });
    }
    if (r === 'lich' && req.method === 'POST') return jc({ ok: true, n: await lichPush(db, body, null) });
    if (r === 'ip-dd') { // 02/12/2026 1.0.7: IP Wi-Fi theo chi nhánh – phần mềm xem trạng thái, thiết lập nhanh (ghi như IP thêm tay ở trang Quản lý)
      if (req.method === 'POST') {
        const dd = String(body.dd || '').replace(/\s+/g, ' ').trim().slice(0, 60); if (!dd) return bad('Thiếu tên chi nhánh.');
        if (body.doi_ten) { await db.prepare('UPDATE ip_vp SET dd = ? WHERE dd = ?').bind(dd, String(body.doi_ten).slice(0, 60)).run(); return jc({ ok: true }); }
        const ips = [...new Set((Array.isArray(body.ips) ? body.ips : []).map(x => String(x).trim()).filter(x => /^[0-9a-fA-F:.]{2,45}$/.test(x)))].slice(0, 30), st = [];
        const cur = (await db.prepare("SELECT ip FROM ip_vp WHERE dd = ? AND nguon = 'tay'").bind(dd).all()).results.map(x => x.ip);
        cur.filter(x => !ips.includes(x)).forEach(x => st.push(db.prepare('DELETE FROM ip_vp WHERE ip = ?').bind(x)));
        ips.forEach(x => st.push(db.prepare("INSERT INTO ip_vp (ip, nguon, first, last, dd) VALUES (?, 'tay', ?, ?, ?) ON CONFLICT(ip) DO UPDATE SET nguon = 'tay', last = excluded.last, dd = excluded.dd").bind(x, now, now, dd)));
        if (st.length) await db.batch(st); return jc({ ok: true, n: ips.length });
      }
      const L = await officeIPs(db, cfg, now); return jc({ ok: true, list: L.map(x => ({ ip: x.ip, dd: x.dd || '', nguon: x.nguon, hieu_luc: x.hieu_luc ? 1 : 0 })), ip_may: ip });
    }
    if (r === 'ho-so' && req.method === 'POST') return jc({ ok: true, n: await hoSoPush(db, body, null) });
    if (r === 'hn-xong') return jc({ ok: true, list: (await db.prepare('SELECT ma, sid, x, at FROM hn_xong').all()).results }); // 12/11: việc hội nhập người mới xác nhận trên app
    if (r === 'dt-kq') return jc({ ok: true, list: (await db.prepare('SELECT ma, kh, du_lieu, at FROM dt_kq').all()).results }); // 12/11 16:30: kết quả học trên app
    if (r === 'kho-ids') return jc({ ok: true, ids: (await db.prepare('SELECT id FROM kho_file').all()).results.map(x => x.id) });
    // 08/12/2026 1.0.10 (góp ý người dùng): ảnh đại diện đồng bộ 2 chiều với Phần mềm nhân sự – dùng chung bảng anh với app nhân viên (/api/anh-dai-dien)
    if (r === 'anh-ds') return jc({ ok: true, list: (await db.prepare('SELECT ma, at FROM anh').all()).results });
    if (r === 'anh-lay') return jc(await anhGetJson(env, db, String(url.searchParams.get('ma') || '').toUpperCase()));
    if (r === 'anh-dat' && req.method === 'POST') {
      const ma = String(body.ma || '').toUpperCase(); if (!MA_RE.test(ma)) return jc({ ok: false, loi: 'Mã NV không hợp lệ' }, 400);
      if (body.xoa) { await anhDel(env, db, ma); return jc({ ok: true, at: 0 }); }
      const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || '')); if (!m || m[1].length > 160000) return jc({ ok: false, loi: 'Ảnh không hợp lệ hoặc quá lớn' }, 400);
      await anhPut(env, db, ma, m[1], now); return jc({ ok: true, at: now });
    }
    if (r === 'kho-xoa' && req.method === 'POST') {
      const ids = (Array.isArray(body.ids) ? body.ids : []).slice(0, 500).map(String), delKeys = [];
      for (let i = 0; i < ids.length; i += 50) {
        const chunk = ids.slice(i, i + 50);
        if (hasR2(env)) {
          ((await db.prepare('SELECT r2_key FROM kho_file WHERE r2_key IS NOT NULL AND id IN (' + chunk.map(() => '?').join(',') + ')').bind(...chunk).all()).results || []).forEach(x => { if (x.r2_key) delKeys.push(x.r2_key); });
        }
        await db.batch(chunk.map(id => db.prepare('DELETE FROM kho_file WHERE id = ?').bind(id)));
      }
      await deleteMediaList(env, delKeys);
      return jc({ ok: true, n: ids.length });
    }
    if (r === 'kho-file' && req.method === 'POST') {
      const id = String(body.id || '').slice(0, 80), ma = String(body.ma || '').toUpperCase(), data = String(body.data || ''); if (!id || !MA_RE.test(ma) || !data) return jc({ ok: false, loi: 'Thiếu dữ liệu file' }, 400);
      if (data.length > 1700000) return jc({ ok: false, loi: 'File quá lớn (tối đa 1,2 MB)' }, 413);
      const ten = String(body.ten || 'file').slice(0, 160), loai = String(body.loai || '').slice(0, 80), kho = String(body.kho || '').slice(0, 10), ref = String(body.ref || '').slice(0, 120);
      const oldK = await db.prepare('SELECT r2_key FROM kho_file WHERE id = ?').bind(id).first();
      if (hasR2(env)) {
        let bytes; try { bytes = b64ToBytes(data); } catch (e) { return jc({ ok: false, loi: 'Dữ liệu file không hợp lệ' }, 400); }
        const safeId = id.replace(/[^A-Za-z0-9._-]/g, '_');
        const saved = await putMedia(env, 'kho/' + safeId + '/' + crypto.randomUUID(), bytes, loai || 'application/octet-stream');
        try {
          await db.prepare('INSERT INTO kho_file (id, ma, kho, ref, ten, loai, size, at, data, r2_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?) ON CONFLICT(id) DO UPDATE SET data = NULL, r2_key = excluded.r2_key, ten = excluded.ten, ref = excluded.ref, loai = excluded.loai, size = excluded.size, at = excluded.at').bind(id, ma, kho, ref, ten, loai, bytes.length, Date.now(), saved.key).run();
        } catch (e) { await deleteMedia(env, saved.key); throw e; }
        if (oldK && oldK.r2_key && oldK.r2_key !== saved.key) await deleteMedia(env, oldK.r2_key);
      } else {
        await db.prepare('INSERT INTO kho_file (id, ma, kho, ref, ten, loai, size, at, data, r2_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NULL) ON CONFLICT(id) DO UPDATE SET data = excluded.data, r2_key = NULL, ten = excluded.ten, ref = excluded.ref, loai = excluded.loai, size = excluded.size, at = excluded.at').bind(id, ma, kho, ref, ten, loai, Math.round(data.length * 3 / 4), Date.now(), data).run();
      }
      return jc({ ok: true });
    }
    if (r === 'dk-ca') return jc({ ok: true, list: await dkList(db, String(url.searchParams.get('tu') || isoVN(now - 7 * 864e5)), null) });
    if (r === 'bao-sai') return jc({ ok: true, list: (await db.prepare("SELECT ma, ngay, noi_dung, tao, COALESCE(trang_thai, 'Chờ duyệt') AS trang_thai, nguoi_duyet, ngay_duyet, ly_do_tc, cap_nhat FROM bao_sai WHERE ngay >= ? ORDER BY tao DESC LIMIT 2000").bind(isoVN(now - 100 * 864e5)).all()).results });
    if (r === 'bao-sai-cap-nhat' && req.method === 'POST') {
      const ma = String(body.ma || '').toUpperCase(), ngay = String(body.ngay || ''), tt = ['Đã duyệt', 'Từ chối', 'Chuyển HCNS', 'Chờ duyệt'].includes(body.trang_thai) ? body.trang_thai : 'Đã duyệt';
      const nguoi = String(body.nguoi_duyet || 'HCNS').slice(0, 80), ly = body.ly_do_tc ? String(body.ly_do_tc).slice(0, 300) : null;
      if (!MA_RE.test(ma) || !/^\d{4}-\d{2}-\d{2}$/.test(ngay)) return jc({ ok: false, loi: 'Thiếu mã NV hoặc ngày' }, 400);
      const b0 = await db.prepare("SELECT ma, ngay, COALESCE(trang_thai, 'Chờ duyệt') AS trang_thai FROM bao_sai WHERE ma = ? AND ngay = ?").bind(ma, ngay).first();
      if (!b0) return jc({ ok: true, n: 0 });
      await db.prepare("UPDATE bao_sai SET trang_thai = ?, nguoi_duyet = ?, ngay_duyet = ?, ly_do_tc = ?, cap_nhat = ? WHERE ma = ? AND ngay = ?").bind(tt, nguoi, isoVN(now), ly, now, ma, ngay).run();
      if (b0.trang_thai !== tt && (tt === 'Đã duyệt' || tt === 'Từ chối')) {
        later(req, pushTo(db, cfg, url.origin, [ma], { t: 'Báo sai công ' + ngay.slice(8) + '/' + ngay.slice(5, 7) + ' ' + (tt === 'Đã duyệt' ? 'đã được xử lý' : 'bị từ chối'), b: nguoi + (ly ? ': ' + ly : ''), u: '/?tab=cong', tag: 'BS-' + ma + '-' + ngay }));
      }
      return jc({ ok: true, n: 1 });
    }
    if (r === 'cong-xac-nhan') {
      const ym = String(url.searchParams.get('ym') || '');
      return jc({ ok: true, list: (await db.prepare('SELECT ma, xn, xn_at, phan_hoi, chot FROM cong WHERE ym = ?').bind(ym).all()).results });
    }
    return jc({ ok: false, loi: 'Không có API này' }, 404);
}
