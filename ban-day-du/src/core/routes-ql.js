/* Legacy/attendance manager console API (/api/ql/*). */
import {
  VN, MA_RE, DEMO_NO, json, bad, sha256, randHex, shortUA, isoVN, vnDayStart, vnParts,
  fmtShort, ipKind, officeIPs, matchOffice, setCfg, punchesBetween, chamDoi,
  sharedDevices, mccMetaCfg, mccHiddenCfg, hm2min, isoDowW, isoMonW,
} from './helpers.js';
import { hashPin, hashPw, pwBad } from './auth.js';
import { lichCfg, hsLite, rematchRejectedMay } from './hr.js';
import { LARK_DEF, larkGetCfg, larkPubCfg, larkSendMorning, zaloSendMorning } from './cron.js';
import { zaloCleanGroup, zaloPubCfg, zaloSetWebhook } from '../modules/zalo.js';

export async function handleQlApi({ req, env, url, p, db, cfg, body, now, ip, demo, sess }) {
    if (!await sess('ql')) return bad('Cần đăng nhập quản lý.', 401);
    const r = p.slice(8);
    if (demo && (r === 'cfg' || r === 'xoa-du-lieu' || r === 'tu-choi-xoa' || r === 'mcc-khop-lai' || r === 'mcc-ten' || r === 'mcc-xoa' || (r === 'nv' && !(body.go_thiet_bi || body.mo_khoa) && req.method === 'POST'))) return bad(DEMO_NO, 403);
    if (r === 'tong-quan') {
      const ngay = String(url.searchParams.get('ngay') || '');
      const tu = String(url.searchParams.get('tu') || ''), den = String(url.searchParams.get('den') || '');
      let d0 = vnDayStart(now), d1 = d0;
      const parseD = s => { const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1]) - VN : null; };
      const pTu = parseD(tu), pDen = parseD(den), pNgay = parseD(ngay);
      if (pTu !== null && pDen !== null) {
        d0 = Math.min(pTu, pDen);
        d1 = Math.min(Math.max(pTu, pDen), d0 + 61 * 864e5);
      } else if (pNgay !== null) {
        d0 = d1 = pNgay;
      }
      const td0 = vnDayStart(now);
      const [nv, cham, tc, ph, mayCham, mayLoi] = await Promise.all([
        db.prepare('SELECT ma, ten, active, lock_until, pb, ncc, nguon, cty, mcc, (pin IS NOT NULL) AS co_pin FROM nv ORDER BY cty, ma').all(),
        punchesBetween(db, d0, d1 + 864e5),
        db.prepare('SELECT * FROM tu_choi ORDER BY t DESC LIMIT 500').all(),
        db.prepare("SELECT ma, tb, last FROM phien WHERE vai = 'nv'").all(),
        db.prepare("SELECT COALESCE(NULLIF(TRIM(tb), ''), 'Máy chấm công') AS ten, MAX(t) AS last_t, COUNT(*) AS tong, SUM(CASE WHEN t >= ? AND t < ? THEN 1 ELSE 0 END) AS hom_nay FROM cham WHERE cach = 'may' AND huy = 0 GROUP BY COALESCE(NULLIF(TRIM(tb), ''), 'Máy chấm công')").bind(td0, td0 + 864e5).all(),
        db.prepare("SELECT COALESCE(NULLIF(TRIM(tb), ''), 'Máy chấm công') AS ten, MAX(t) AS loi_last_t, COUNT(*) AS loi_tong, SUM(CASE WHEN t >= ? AND t < ? THEN 1 ELSE 0 END) AS loi_hom_nay FROM tu_choi WHERE ly_do LIKE 'Máy chấm công:%' GROUP BY COALESCE(NULLIF(TRIM(tb), ''), 'Máy chấm công')").bind(td0, td0 + 864e5).all()
      ]);
      const mayMap = {};
      (mayCham.results || []).forEach(m => { mayMap[m.ten] = { ten: m.ten, last_t: m.last_t || 0, tong: m.tong || 0, hom_nay: m.hom_nay || 0, loi_tong: 0, loi_hom_nay: 0, loi_last_t: 0 }; });
      (mayLoi.results || []).forEach(m => {
        const cur = mayMap[m.ten] || (mayMap[m.ten] = { ten: m.ten, last_t: 0, tong: 0, hom_nay: 0, loi_tong: 0, loi_hom_nay: 0, loi_last_t: 0 });
        cur.loi_tong = m.loi_tong || 0; cur.loi_hom_nay = m.loi_hom_nay || 0; cur.loi_last_t = m.loi_last_t || 0;
      });
      const mccAn = mccHiddenCfg(cfg);
      const mayMerged = Object.values(mayMap).filter(m => {
        const anAt = Number(mccAn[m.ten] || 0);
        return !anAt || Math.max(m.last_t || 0, m.loi_last_t || 0) > anAt;
      }).sort((a, b) => Math.max(b.last_t || 0, b.loi_last_t || 0) - Math.max(a.last_t || 0, a.loi_last_t || 0));
      const tb = {}; ph.results.forEach(x => { (tb[x.ma] = tb[x.ma] || []).push(x.tb + ' (' + fmtShort(x.last) + ')'); });
      const ips = await officeIPs(db, cfg, now);
      const may_chung = await sharedDevices(db);
      const { ql_pin, ql_salt, qr_secret, ql_fail, ql_lock, schema_v, sync_key, vapid_jwk, mail_key, mail_senders, mail_flows, topcv_key, lark_cfg, zalo_cfg, zalo_hook, zalo_seen, zalo_qlog, zalo_botname, theme_config, mcc_an, ...pub } = cfg; pub.ket_noi = !!sync_key; pub.lark = larkPubCfg(cfg); pub.zalo = zaloPubCfg(cfg, env); pub.mcc_meta = mccMetaCfg(cfg);
      const hsMap = await hsLite(db, demo);
      const pbSet = new Set();
      nv.results.forEach(x => { if (x.pb && String(x.pb).trim()) pbSet.add(String(x.pb).trim()); });
      Object.values(hsMap).forEach(h => { if (h && h.pb && String(h.pb).trim()) pbSet.add(String(h.pb).trim()); });
      const pbs = [...pbSet].sort((a, b) => a.localeCompare(b, 'vi'));
      let st_map = null;
      if (d0 === d1) {
        const iso0 = isoVN(d0), todayIso = isoVN(now), nowQ = vnParts(now), nowMi = +nowQ.h * 60 + +nowQ.mi;
        let tol = 0; try { tol = Math.max(0, Number(JSON.parse(cfg.lark_cfg || '{}').tol) || 0); } catch {}
        const [donR, xmR, lichR, hsRows] = await Promise.all([
          db.prepare("SELECT ma, loai, tu, den, buoi FROM don WHERE trang_thai = 'Đã duyệt' AND tu <= ? AND den >= ?").bind(iso0, iso0).all(),
          db.prepare("SELECT ma, kieu, trang_thai, phut FROM xin_muon WHERE ngay = ?").bind(iso0).all(),
          db.prepare("SELECT ma, ca FROM lich WHERE ngay = ?").bind(iso0).all(),
          db.prepare("SELECT ma, du_lieu FROM ho_so").all()
        ]);
        const donBy = {}, xmBy = {}, lichBy = {}, hsFull = {};
        donR.results.forEach(x => { if (!donBy[x.ma]) donBy[x.ma] = x; });
        xmR.results.forEach(x => { if (x.kieu === 'muon' && !xmBy[x.ma]) xmBy[x.ma] = x; });
        lichR.results.forEach(x => { lichBy[x.ma] = x.ca; });
        hsRows.results.forEach(x => { try { hsFull[x.ma] = JSON.parse(x.du_lieu || '{}'); } catch {} });
        const LC = lichCfg(cfg), sxSet = new Set((LC && LC.sx) || []), dw = isoDowW(iso0);
        const firstPunch = {};
        cham.forEach(x => { if (x.huy) return; if (!firstPunch[x.ma] || x.t < firstPunch[x.ma]) firstPunch[x.ma] = x.t; });
        st_map = {};
        nv.results.forEach(s => {
          if (!s.active) return;
          const HS = hsFull[s.ma] || null;
          const le = new Set(((HS && HS.le) || []).map(x => x.d));
          if (le.has(iso0)) return;
          let vao = null;
          if (sxSet.has(s.ma)) {
            const c = lichBy[s.ma];
            if (c && c !== 'N') { const ps = String(c).split('+').map(k => (LC.ca || []).find(z => z.id === k)).filter(Boolean); if (ps.length && ps[0].vao) vao = ps[0].vao; }
          } else {
            const L = HS && HS.lich, ca = L && L.ca;
            if (ca && ca.vao) {
              let okDay = !(Array.isArray(L.tuan) && L.tuan.length && !L.tuan.includes(dw));
              if (okDay && Array.isArray(L.ct) && L.ct.includes(dw) && L.moc) { const w = Math.round((isoMonW(iso0) - isoMonW(L.moc)) / 604800000); if (((w % 2) + 2) % 2 !== 0) okDay = false; }
              if (okDay) { const ng = ca.ngay && ca.ngay[dw]; vao = ng ? ng.vao : ca.vao; }
            }
          }
          const dn = donBy[s.ma], pt = firstPunch[s.ma];
          if (dn && !pt) { st_map[s.ma] = { st: 'nghi', loai: dn.loai || 'Nghỉ', buoi: dn.buoi || '' }; return; }
          if (!vao) { if (pt) st_map[s.ma] = { st: 'dung' }; return; }
          const vi = hm2min(vao);
          if (!pt) {
            if (iso0 === todayIso && vi !== null && nowMi < vi + tol) st_map[s.ma] = { st: 'cho', vao };
            else if (iso0 <= todayIso) st_map[s.ma] = { st: 'chua', vao };
            return;
          }
          const q0 = vnParts(pt), firstMi = +q0.h * 60 + +q0.mi, late = vi === null ? 0 : firstMi - vi;
          if (late > tol) {
            const xm = xmBy[s.ma];
            st_map[s.ma] = { st: 'muon', phut: late, vao, xm: xm ? (xm.trang_thai === 'Đã duyệt' ? 'duyet' : xm.trang_thai === 'Từ chối' ? 'tuchoi' : 'cho') : 'khong' };
          } else {
            st_map[s.ma] = { st: 'dung', vao };
          }
        });
      }
      return json({ ok: true, demo, ngay0: d0, ngay1: d1, now, ip, ip_loai: ipKind(ip), wifi: matchOffice(ip, ips), cfg: pub, pbs, st_map, nv: nv.results.map(x => ({ ...x, pb: x.pb || ((hsMap[x.ma] || {}).pb) || '', thiet_bi: tb[x.ma] || [], khoa: x.lock_until > now })), cham, tu_choi: tc.results, ip_vp: ips, may_chung, may_cham: mayMerged, may_toi: req.may });
    }
    if (r === 'nv' && req.method === 'POST') {
      const ma = String(body.ma || '').trim().toUpperCase(), ten = String(body.ten || '').trim().slice(0, 120), cty = String(body.cty || '').trim().slice(0, 100);
      if (!MA_RE.test(ma)) return bad('Mã nhân viên tối đa 20 ký tự, không dùng các ký tự < > " \' ` \\');
      const old = await db.prepare('SELECT ma FROM nv WHERE ma = ?').bind(ma).first();
      if (body.pin !== undefined && body.pin !== '' && !/^\d{4,8}$/.test(String(body.pin))) return bad('Mã PIN nhân viên cần 4–8 chữ số.');
      if (!old) {
        if (!ten) return bad('Nhập họ tên.');
        if (!body.pin) return bad('Đặt mã PIN ban đầu cho nhân viên.');
        const salt = randHex(16);
        await db.prepare('INSERT INTO nv (ma, ten, pin, salt, active, created, cty) VALUES (?, ?, ?, ?, 1, ?, ?)').bind(ma, ten, await hashPin(String(body.pin), salt), salt, now, cty || null).run();
      } else {
        if (ten) await db.prepare('UPDATE nv SET ten = ? WHERE ma = ?').bind(ten, ma).run();
        if (cty) await db.prepare('UPDATE nv SET cty = ? WHERE ma = ?').bind(cty, ma).run();
        if (body.pin) { const salt = randHex(16); await db.prepare('UPDATE nv SET pin = ?, salt = ?, fail = 0, lock_until = 0 WHERE ma = ?').bind(await hashPin(String(body.pin), salt), salt, ma).run(); }
        if (body.active !== undefined) await db.prepare('UPDATE nv SET active = ? WHERE ma = ?').bind(body.active ? 1 : 0, ma).run();
        if (body.mo_khoa) await db.prepare('UPDATE nv SET fail = 0, lock_until = 0 WHERE ma = ?').bind(ma).run();
      }
      if (body.go_thiet_bi || body.pin || body.active === false) await db.prepare("DELETE FROM phien WHERE vai = 'nv' AND ma = ?").bind(ma).run();
      return json({ ok: true });
    }
    if (r === 'ip' && req.method === 'POST') {
      if (body.xoa) { await db.prepare('DELETE FROM ip_vp WHERE ip = ?').bind(String(body.xoa)).run(); return json({ ok: true }); }
      const dd = String(body.dd || '').replace(/\s+/g, ' ').trim().slice(0, 60); // 22/11/2026: tên chi nhánh / địa điểm
      if (body.sua) { await db.prepare('UPDATE ip_vp SET dd = ? WHERE ip = ?').bind(dd || null, String(body.sua)).run(); return json({ ok: true }); }
      if (body.doi_ten) { await db.prepare('UPDATE ip_vp SET dd = ? WHERE dd = ?').bind(dd || null, String(body.doi_ten)).run(); return json({ ok: true }); }
      const v = String(body.ip || ip).trim();
      if (!/^[0-9a-fA-F:.]{2,45}$/.test(v)) return bad('IP không hợp lệ.');
      await db.prepare("INSERT INTO ip_vp (ip, nguon, first, last, dd) VALUES (?, 'tay', ?, ?, ?) ON CONFLICT(ip) DO UPDATE SET nguon = 'tay', last = excluded.last, dd = COALESCE(excluded.dd, ip_vp.dd)").bind(v, now, now, dd || null).run();
      return json({ ok: true });
    }
    if (r === 'cfg' && req.method === 'POST') {
      const o = {};
      if (['wifi_hoac_qr', 'chi_wifi', 'chi_qr', 'chi_may'].includes(body.che_do)) o.che_do = body.che_do;
      if (body.ip_gio !== undefined) o.ip_gio = Math.min(24 * 30, Math.max(1, Number(body.ip_gio) || 72));
      if (body.hien_ip !== undefined) o.hien_ip = body.hien_ip ? '1' : '0';
      if (body.ten_cty) o.ten_cty = String(body.ten_cty).trim().slice(0, 120);
      if (body.tu_choi_giu_ngay !== undefined) {
        const d = Number(body.tu_choi_giu_ngay);
        if ([0, 30, 45, 60, 90].includes(d)) o.tu_choi_giu_ngay = String(d);
      }
      if (body.pin_moi) { // 13/11: mật khẩu tài khoản quản trị hệ thống dự phòng (tên đăng nhập quantri) – dùng cho trang này và trang quản trị
        const e = pwBad(body.pin_moi); if (e) return bad(e);
        const salt = randHex(16); o.ql_pin = await hashPw(String(body.pin_moi), salt); o.ql_salt = salt;
      }
      if (body.doi_qr) o.qr_secret = randHex(32);
      let maKetNoi = null; if (body.tao_ma_ket_noi) { maKetNoi = 'QTT-' + randHex(12).toUpperCase(); o.sync_key = await sha256(maKetNoi); o.sync_at = String(now); }
      if (Object.keys(o).length) await setCfg(db, o);
      if (body.pin_moi) await db.prepare("DELETE FROM phien WHERE vai = 'ql'").run();
      return json({ ok: true, dang_xuat: !!body.pin_moi, ma_ket_noi: maKetNoi });
    }
    if (r === 'lark-cfg' && req.method === 'POST') {
      const cur = larkGetCfg(cfg);
      const wh = String(body.webhook || '').trim();
      if (wh && !/^https:\/\/open\.(larksuite\.com|feishu\.cn)\/open-apis\/bot\/v2\/hook\/[A-Za-z0-9_-]{8,}$/i.test(wh)) {
        return bad('Webhook URL Lark chưa đúng định dạng (https://open.larksuite.com/open-apis/bot/v2/hook/...).');
      }
      const next = {
        bat: !!body.bat,
        webhook: wh || cur.webhook || '',
        secret: body.xoa_secret ? '' : (String(body.secret || '').trim() || cur.secret || ''),
        gio: /^\d{2}:\d{2}$/.test(String(body.gio || '')) ? String(body.gio) : '09:00',
        pbs: Array.isArray(body.pbs) ? body.pbs.map(x => String(x || '').trim()).filter(Boolean).slice(0, 50) : cur.pbs,
        mien: Array.isArray(body.mien) ? body.mien.map(x => String(x || '').trim().toUpperCase()).filter(Boolean).slice(0, 500) : cur.mien,
        tol: Math.min(120, Math.max(0, Number(body.tol) || 0)),
        hien_co_phep: body.hien_co_phep !== false,
        hien_chua_cham: body.hien_chua_cham !== false,
        hien_nghi: body.hien_nghi !== false,
        gui_khi_du: body.gui_khi_du !== false,
        hien_chuoi: body.hien_chuoi !== false,
        tieu_de: String(body.tieu_de || LARK_DEF.tieu_de).slice(0, 200),
        cau_chao: String(body.cau_chao || '').slice(0, 2000),
        cau_muon: String(body.cau_muon || '').slice(0, 3000),
        cau_du: String(body.cau_du || '').slice(0, 2000),
        cau_cuoi: String(body.cau_cuoi != null ? body.cau_cuoi : LARK_DEF.cau_cuoi).slice(0, 500)
      };
      const origin = cfg.origin || new URL(req.url).origin;
      await setCfg(db, { lark_cfg: JSON.stringify(next), ...(cfg.origin ? {} : { origin }) });
      return json({ ok: true, lark: larkPubCfg({ lark_cfg: JSON.stringify(next) }) });
    }
    if (r === 'zalo-cfg' && req.method === 'POST') {
      const seen = new Set();
      const groups = (Array.isArray(body.groups) ? body.groups : []).map(g => zaloCleanGroup(g)).filter(g => g.id && !seen.has(g.id) && seen.add(g.id)).slice(0, 30);
      await setCfg(db, { zalo_cfg: JSON.stringify({ groups }) });
      return json({ ok: true, zalo: zaloPubCfg({ zalo_cfg: JSON.stringify({ groups }) }, env) });
    }
    if (r === 'zalo-test' && req.method === 'POST') {
      // Gửi thử cho MỘT nhóm, dùng ngay cấu hình đang nhập trên màn hình (chưa cần bấm Lưu)
      const G = zaloCleanGroup(body.group);
      if (!G.id) return bad('Nhóm chưa có chat_id.');
      const rs = await zaloSendMorning(env, db, cfg, demo, now, G, { isTest: true });
      if (!rs.ok) return bad(rs.loi || 'Gửi thử thất bại.', 502);
      return json({ ok: true, ...rs });
    }
    if (r === 'zalo-chats' && req.method === 'POST') {
      if (!env.ZALO_BOT_TOKEN) return bad('Chưa đặt secret ZALO_BOT_TOKEN cho Worker.', 502);
      let moi = false;
      if (!cfg.zalo_hook) { // lần đầu: bật nhận sự kiện qua webhook để bot ghi nhận các nhóm
        const sec = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '');
        const origin = cfg.origin || new URL(req.url).origin;
        const r1 = await zaloSetWebhook(env.ZALO_BOT_TOKEN, origin + '/api/zalo/webhook', sec);
        if (!r1.ok) return bad(r1.loi || 'Không bật được webhook Zalo.', 502);
        await setCfg(db, { zalo_hook: sec }); moi = true;
      }
      let seen = []; try { seen = JSON.parse((moi ? '' : cfg.zalo_seen) || '[]'); } catch (e) { }
      return json({ ok: true, chats: seen, moi_ket_noi: moi });
    }
    if (r === 'lark-test' && req.method === 'POST') {
      const origin = cfg.origin || new URL(req.url).origin;
      const rs = await larkSendMorning(db, cfg, demo, origin, now, { isTest: true });
      if (!rs.ok) return bad(rs.loi || 'Gửi thử thất bại.', 502);
      return json({ ok: true, ...rs });
    }
    if (r === 'cham' && req.method === 'POST') {
      if (body.huy) {
        const kp = !!body.khoi_phuc;
        const lyDo = String(body.ly_do || '').trim().slice(0, 200);
        if (!kp && !lyDo) return bad('Nhập lý do hủy lượt chấm.');
        const note = kp ? ' [Khôi phục ' + fmtShort(now) + ']' : ' [Hủy ' + fmtShort(now) + ': ' + lyDo + ']';
        await db.batch([db.prepare('UPDATE cham SET huy = ?, ghi = COALESCE(ghi, \'\') || ? WHERE id = ?').bind(kp ? 0 : 1, note, Number(body.huy)), chamDoi(db)]);
        return json({ ok: true });
      }
      const ma = String(body.ma || '').toUpperCase(), m1 = String(body.ngay || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/), m2 = String(body.gio || '').match(/^(\d{1,2}):(\d{2})$/);
      if (!m1 || !m2) return bad('Ngày dạng dd/mm/yyyy, giờ dạng HH:MM.');
      if (!String(body.ghi || '').trim()) return bad('Ghi lý do chấm bổ sung (vd: quên chấm, có xác nhận của quản lý).');
      if (!await db.prepare('SELECT ma FROM nv WHERE ma = ?').bind(ma).first()) return bad('Không có nhân viên này.');
      const t = Date.UTC(+m1[3], +m1[2] - 1, +m1[1], +m2[1], +m2[2]) - VN;
      await db.prepare("INSERT INTO cham (ma, t, loai, cach, ip, wifi, tb, ghi, nguoi) VALUES (?, ?, ?, 'tay', ?, 0, ?, ?, 'Quản lý')").bind(ma, t, body.loai === 'ra' ? 'ra' : 'vao', ip, shortUA(req.headers.get('user-agent')), String(body.ghi).trim().slice(0, 200)).run();
      return json({ ok: true });
    }
    if (r === 'xuat') {
      const th = String(url.searchParams.get('thang') || '').match(/^(\d{2})\/(\d{4})$/);
      if (!th) return bad('Tháng dạng mm/yyyy.');
      const from = Date.UTC(+th[2], +th[1] - 1, 1) - VN, to = Date.UTC(+th[2], +th[1], 1) - VN;
      const rows = await punchesBetween(db, from, to);
      const esc = v => { v = v === null || v === undefined ? '' : String(v); return /[",\n;]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      const CACH = { wifi: 'Wi-Fi', qr: 'QR', tay: 'Nhập tay', may: 'Máy chấm công' };
      const shared = {}; (await sharedDevices(db)).forEach(d => { if (!d.bo_qua) shared[d.may] = d.nv; });
      const lines = [['Mã NV', 'Họ tên', 'Ngày', 'Giờ', 'Loại', 'Cách chấm', 'IP', 'Thiết bị', 'Mã máy', 'Cảnh báo', 'Ghi chú', 'Trạng thái'].join(',')];
      rows.forEach(x => {
        const q = vnParts(x.t), sh = x.may && shared[x.may] ? shared[x.may].filter(o => o.ma !== x.ma) : [];
        lines.push([x.ma, x.ten || '', q.d + '/' + q.m + '/' + q.y, q.h + ':' + q.mi + ':' + q.s, x.loai === 'ra' ? 'Ra' : 'Vào', CACH[x.cach] || x.cach, x.ip, x.tb, x.may ? x.may.slice(0, 6) : '', sh.length ? 'Máy dùng chung với ' + sh.map(o => o.ma).join(', ') : '', x.ghi, x.huy ? 'Đã hủy' : 'Hợp lệ'].map(esc).join(','));
      });
      return new Response('﻿' + lines.join('\r\n'), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="Cham_cong_' + th[2] + '_' + th[1] + '.csv"', 'cache-control': 'no-store' } });
    }
    if (r === 'may' && req.method === 'POST') {
      const may = String(body.may || '');
      if (!/^[0-9a-f]{12,32}$/.test(may)) return bad('Mã máy không hợp lệ.');
      if (body.bat_lai) await db.prepare('DELETE FROM may_bo_qua WHERE may = ?').bind(may).run();
      else await db.prepare('INSERT INTO may_bo_qua (may, ghi, t) VALUES (?, ?, ?) ON CONFLICT(may) DO UPDATE SET ghi = excluded.ghi, t = excluded.t').bind(may, String(body.ghi || '').trim().slice(0, 200) || 'Đã kiểm tra', now).run();
      return json({ ok: true });
    }
    if (r === 'mcc-khop-lai' && req.method === 'POST') {
      const rs = await rematchRejectedMay(db, now, Array.isArray(body.ids) ? body.ids : null);
      return json({ ok: true, ...rs });
    }
    if (r === 'mcc-ten' && req.method === 'POST') {
      const goc = String(body.goc || '').trim().slice(0, 80);
      if (!goc) return bad('Thiếu tên máy gốc.');
      const ten = String(body.ten || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      const kv = String(body.kv || '').replace(/\s+/g, ' ').trim().slice(0, 60);
      const next = { ...mccMetaCfg(cfg) };
      if (!ten && !kv) delete next[goc];
      else next[goc] = { ten: ten || goc, kv };
      await setCfg(db, { mcc_meta: JSON.stringify(next) });
      return json({ ok: true, mcc_meta: next });
    }
    if (r === 'mcc-xoa' && req.method === 'POST') {
      const goc = String(body.goc || '').trim().slice(0, 80);
      if (!goc) return bad('Thiếu tên máy gốc.');
      const nextMeta = { ...mccMetaCfg(cfg) };
      delete nextMeta[goc];
      const nextAn = { ...mccHiddenCfg(cfg), [goc]: now };
      await setCfg(db, { mcc_meta: JSON.stringify(nextMeta), mcc_an: JSON.stringify(nextAn) });
      await db.prepare("DELETE FROM tu_choi WHERE ly_do LIKE 'Máy chấm công:%' AND COALESCE(NULLIF(TRIM(tb), ''), 'Máy chấm công') = ?").bind(goc).run();
      return json({ ok: true, mcc_meta: nextMeta });
    }
    if (r === 'tu-choi-xoa' && req.method === 'POST') {
      if (Array.isArray(body.ids)) {
        const ids = [...new Set(body.ids.map(Number).filter(n => Number.isInteger(n) && n > 0))].slice(0, 500);
        if (!ids.length) return bad('Chưa chọn dòng nhật ký nào để xóa.');
        let daXoa = 0;
        for (let i = 0; i < ids.length; i += 80) {
          const ch = ids.slice(i, i + 80);
          const res = await db.prepare('DELETE FROM tu_choi WHERE id IN (' + ch.map(() => '?').join(',') + ')').bind(...ch).run();
          daXoa += (res.meta && res.meta.changes) || 0;
        }
        return json({ ok: true, da_xoa: daXoa });
      }
      const loai = String(body.loai || '');
      const condLoai = loai === 'may'
        ? "ly_do LIKE 'Máy chấm công:%'"
        : loai === 'dn'
          ? "(ly_do LIKE '%Đăng nhập sai%' OR ly_do LIKE '%PIN%')"
          : loai === 'wifi'
            ? "(ly_do NOT LIKE 'Máy chấm công:%' AND ly_do NOT LIKE '%Đăng nhập sai%' AND ly_do NOT LIKE '%PIN%')"
            : '1=1';
      let sql = 'DELETE FROM tu_choi WHERE ' + condLoai;
      const binds = [];
      const parseDay = s => {
        s = String(s || '').trim();
        let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3]) - VN;
        m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
        if (m) return Date.UTC(+m[3], +m[2] - 1, +m[1]) - VN;
        return null;
      };
      if (body.cu_hon_ngay !== undefined) {
        const days = Math.max(1, Math.min(365, Number(body.cu_hon_ngay) || 30));
        sql += ' AND t < ?';
        binds.push(now - days * 864e5);
      } else {
        const t1 = parseDay(body.tu), t2 = parseDay(body.den);
        if (t1 === null && t2 === null) return bad('Chọn Từ ngày hoặc Đến ngày.');
        if (t1 !== null) { sql += ' AND t >= ?'; binds.push(t1); }
        if (t2 !== null) { sql += ' AND t < ?'; binds.push(t2 + 864e5); }
      }
      const res = await db.prepare(sql).bind(...binds).run();
      return json({ ok: true, da_xoa: (res.meta && res.meta.changes) || 0 });
    }
    if (r === 'xoa-du-lieu' && req.method === 'POST') {
      if (body.xac_nhan !== 'XOA') return bad('Gõ XOA để xác nhận.');
      await db.batch([db.prepare('DELETE FROM cham'), db.prepare('DELETE FROM tu_choi'), chamDoi(db)]);
      return json({ ok: true });
    }
  return null;
}
