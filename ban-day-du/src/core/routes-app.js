/* Employee portal, public feedback, push registration, approvals, shift registration, and kiosk (/api/tram) routes. */
import {
  VER, VN, QR_STEP, PASS_MS, DUP_MS, ISO_RE, CORS, DEMO_NO,
  json, bad, jc, sha256, randHex, cookies, setCookie, shortUA, htmlEsc,
  isoVN, vnDayStart, vnParts, vnHM, hm2min, dayT, isoDowW, addDaysIso, isoMonW,
  ipKind, officeIPs, matchOffice, setCfg, punchesBetween, logReject, noteDevice,
  qrToken, verifyQR, makePass, verifyPass, qrSvg, jsonOr, later, b64ToBytes, tbLuuThang,
} from './helpers.js';
import {
  COOKIE, hashPin, hashPw, checkPw, pwBad, checkIpRateLimit,
  reserveFail, lockIfMax, reserveQlFail, lockQlIfMax, newSession, session,
  qtOf, qtUser, qtScope,
} from './auth.js';
import { DEMO, DEMO_PIN, demoFind, demoQtOf, demoScans, demoScanSvg, demoSynDay } from './demo.js';
import {
  GT_COLS, DK_COLS, lichCfg, lichCodeOk, lichConf, caDowOk, cnClean,
  hsLite, hsOf, hnOfMa, dtOfMa, dtForApp, dtOpenCatalog, dtLearningPaths, dtScore, dtIsDone, dtPtsOf,
  anSet, anLoc, nguoiDuyet, duocDuyet, donChoDuyet, donThem, donBang, donXuLy, baoBanGiao,
  xmCfgOf, caNgay, xmChoDuyet, gtCfgOf, gtChoDuyet, gtSet, gtAnhDelKeys, gtAnhResp, anhPut, anhDel, anhGetResp, bsChoDuyet,
  dkCfgOf, dkTen, dkMoney, dkChoDuyet, dkSet,
  xcAllow, xcUnitOf, xcLoad, xcLich, xcSave, xcLocked,
} from './hr.js';
import { tbHop, vbFileResp } from './notify.js';
import { vapidKeys, pushTo } from './push.js';
import { checkLateWarning, larkGetCfg } from './cron.js';
import { tdCvType } from './recruitment.js';
import { getPublicThemeConfig } from '../theme-config.js';
import { hasR2, putMedia, getMediaResponse, deleteMediaList, extFromMime } from '../modules/r2-media.js';

export async function handleAppApi({ req, env, url, p, db, cfg, body, now, ip, demo, isSetup, sess }) {
  /* ----- GÓP Ý & BÁO LỖI NỘI BỘ (nhân viên & quản trị) ----- */
  if (p === '/api/feedback' || p === '/api/gop-y') {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (req.method === 'POST') {
      if (body.website || body.hp) return jc({ ok: true }); // honeypot chống bot
      const fbCount = (await db.prepare("SELECT COUNT(*) AS c FROM gop_y WHERE ip = ? AND tao > ?").bind(ip, now - 600e3).first())?.c || 0;
      if (fbCount >= 5) return jc({ ok: false, loi: 'Bạn đã gửi nhiều phản hồi gần đây. Vui lòng thử lại sau 10 phút.' }, 429);
      const s_nv = await session(db, req, 'nv');
      const s_qt = await session(db, req, 'qt');
      const an_danh = !!body.an_danh;
      let ma = an_danh ? 'ẨN DANH' : ((s_nv && s_nv.nv && s_nv.nv.ma) || (s_qt && (s_qt.ma || 'QUANTRI')) || String(body.ma || '')).slice(0, 50);
      let ten = an_danh ? 'Ẩn danh' : String(body.name || body.ten || (s_nv && s_nv.nv && s_nv.nv.ten) || (s_qt && (s_qt.ma || 'Quản trị viên')) || 'Khách').slice(0, 100);
      const phone = String(body.phone || body.sdt || '').trim().slice(0, 20);
      const email = String(body.email || '').trim().slice(0, 160);
      const loai = String(body.type || body.loai || 'Đánh giá chung').trim().slice(0, 50);
      let noi_dung = String(body.content || body.noi_dung || '').trim().slice(0, 4000);
      if (!noi_dung || noi_dung.length < 3) return jc({ ok: false, loi: 'Nội dung góp ý quá ngắn (tối thiểu 3 ký tự).' }, 400);
      const trang = String(body.page || body.trang || '').slice(0, 200);
      const thiet_bi = String(body.device || body.thiet_bi || shortUA(req.headers.get('user-agent'))).slice(0, 200);

      const initLog = JSON.stringify([{
        at: now,
        who: ten + (ma ? ' (' + ma + ')' : ''),
        act: 'Gửi phản hồi (' + loai + ')'
      }]);

      const res = await db.prepare(
        "INSERT INTO gop_y (ma, ten, phone, email, loai, noi_dung, trang, thiet_bi, ip, trang_thai, tao, nhat_ky) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'moi', ?, ?)"
      ).bind(ma, ten, phone, email, loai, noi_dung, trang, thiet_bi, ip, now, initLog).run();

      // Thông báo Telegram nếu có cấu hình
      const teleToken = (env && env.TELEGRAM_BOT_TOKEN) || cfg.tele_bot_token || '';
      const teleChat = (env && env.TELEGRAM_CHAT_ID) || cfg.tele_chat_id || '';
      if (teleToken && teleChat) {
        const teleTxt = `📌 <b>[GÓP Ý / BÁO LỖI NỘI BỘ]</b>\n👤 <b>Người gửi:</b> ${htmlEsc(ten)} (${htmlEsc(ma)})\n🏷 <b>Phân loại:</b> ${htmlEsc(loai)}\n📄 <b>Trang:</b> ${htmlEsc(trang || 'Chung')}\n💬 <b>Nội dung:</b>\n${htmlEsc(noi_dung)}\n${phone ? '📞 SĐT: ' + htmlEsc(phone) + '\n' : ''}${email ? '✉️ Email: ' + htmlEsc(email) + '\n' : ''}⏱ <i>${vnParts(now).d}/${vnParts(now).m}/${vnParts(now).y} ${vnParts(now).h}:${vnParts(now).mi}</i>`;
        later(req, fetch(`https://api.telegram.org/bot${teleToken}/sendMessage`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ chat_id: teleChat, text: teleTxt, parse_mode: 'HTML' })
        }).catch(() => {}));
      }

      return jc({ ok: true, id: res.meta && res.meta.last_row_id });
    }
  }

  /* ----- 16/11/2026: thông báo đẩy ----- */
  if (p === '/api/push/khoa') return json({ ok: true, key: (await vapidKeys(db, cfg)).pub });
  if (p === '/api/push/dang-ky' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const sb = body.sub || {}, ep = String(sb.endpoint || ''), k = sb.keys || {};
    if (!/^https:\/\/[^\s]{10,900}$/.test(ep) || !/^[A-Za-z0-9_-]{80,100}$/.test(String(k.p256dh || '')) || !/^[A-Za-z0-9_-]{16,30}$/.test(String(k.auth || ''))) return bad('Thông tin đăng ký thông báo không hợp lệ.');
    await db.prepare('INSERT INTO push_sub (ep, ma, p256dh, auth, at, may) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(ep) DO UPDATE SET ma = excluded.ma, p256dh = excluded.p256dh, auth = excluded.auth, at = excluded.at, may = excluded.may').bind(ep, s.nv.ma, k.p256dh, k.auth, now, req.may || null).run();
    if (body.thu) { const n = await pushTo(db, cfg, url.origin, [s.nv.ma], { t: 'Đã bật thông báo', b: 'Bạn sẽ nhận thông báo khi có đơn cần duyệt hoặc đơn của bạn có kết quả.', u: '/?tab=don', tag: 'thu' }); return json({ ok: true, gui: n }); }
    return json({ ok: true });
  }
  if (p === '/api/push/huy' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    await db.prepare('DELETE FROM push_sub WHERE ep = ? AND ma = ?').bind(String(body.endpoint || ''), s.nv.ma).run(); return json({ ok: true });
  }
  /* ----- 25/11/2026 (1.0.5): giải trình quên chấm công kèm ảnh ----- */
  if (p === '/api/giai-trinh' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    if (body.huy) { const r = await db.prepare("UPDATE giai_trinh SET trang_thai = 'Đã hủy', cap_nhat = ? WHERE so = ? AND ma = ? AND trang_thai = 'Chờ duyệt'").bind(now, String(body.huy), s.nv.ma).run(); if (!r.meta.changes) return bad('Chỉ hủy được giải trình đang chờ duyệt.'); const gtKeys = await gtAnhDelKeys(db, String(body.huy)); await db.prepare('DELETE FROM gt_anh WHERE so = ?').bind(String(body.huy)).run(); await deleteMediaList(env, gtKeys); return json({ ok: true }); }
    const HS = await hsOf(db, s.nv.ma, demo), G = gtCfgOf(HS); if (!G.on) return bad('Công ty chưa dùng giải trình quên chấm trên app. Báo quản lý hoặc nhân sự để sửa công.');
    const ngay = String(body.ngay || ''), today = isoVN(now), okT = t => /^\d{2}:\d{2}$/.test(t) && hm2min(t) < 1440;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) return bad('Chọn ngày quên chấm.');
    if (ngay > today) return bad('Chỉ giải trình cho hôm nay hoặc ngày đã qua.');
    { let y = +today.slice(0, 4), m = +today.slice(5, 7) - 1; if (m < 1) { m = 12; y--; } if (ngay < y + '-' + String(m).padStart(2, '0') + '-01') return bad('Chỉ giải trình cho ngày trong tháng này và tháng trước (phần mềm đồng bộ công 2 tháng gần nhất). Ngày cũ hơn: báo nhân sự sửa trực tiếp.'); }
    const vao = String(body.vao || '').trim(), ra = String(body.ra || '').trim(), ly = String(body.ly_do || '').trim().slice(0, 300);
    if (!vao && !ra) return bad('Nhập giờ vào hoặc giờ ra bị thiếu.');
    if ((vao && !okT(vao)) || (ra && !okT(ra))) return bad('Giờ nhập theo dạng 08:00.');
    if (vao && ngay === today && hm2min(vao) > hm2min(vnHM(now))) return bad('Giờ vào chưa tới.');
    if (!ly) return bad('Ghi lý do quên chấm để người duyệt nắm.');
    { const d0 = dayT(ngay, 0), ps = (await punchesBetween(db, d0, d0 + 864e5, s.nv.ma)).filter(r => !r.huy).sort((a, b) => a.t - b.t), first = ps[0], last = (ps.length > 1 && ps[ps.length - 1].t - ps[0].t >= 15 * 60e3) ? ps[ps.length - 1] : null;
      if (first && last) {
        const ca = await caNgay(db, cfg, HS, s.nv.ma, ngay);
        let midT = null;
        if (ca && ca.vao && ca.ra) { const v0 = hm2min(ca.vao); let r0 = hm2min(ca.ra); if (v0 != null && r0 != null) { if (r0 <= v0) r0 += 1440; midT = dayT(ngay, Math.round((v0 + r0) / 2)); } }
        const allAppV = ps.every(r => r.cach !== 'may' && r.loai === 'vao'), allAppR = ps.every(r => r.cach !== 'may' && r.loai === 'ra');
        const shortSpan = (last.t - first.t) < 2 * 3600e3;
        const samePre = midT != null && ps.every(r => r.t < midT), samePost = midT != null && ps.every(r => r.t >= midT);
        if (allAppV || samePre) {
          if (vao) return bad('Ngày này đã có lượt chấm vào lúc ' + vnHM(first.t) + ' – chỉ giải trình giờ ra bị thiếu.');
          if (ra && dayT(ngay, hm2min(ra)) - first.t < 15 * 60e3) return bad('Giờ ra giải trình phải sau lượt chấm hiện có (' + vnHM(first.t) + ') ít nhất 15 phút.');
        } else if (allAppR || samePost) {
          if (ra) return bad('Ngày này đã có lượt chấm ra lúc ' + vnHM(last.t) + ' – chỉ giải trình giờ vào bị thiếu.');
          if (vao && last.t - dayT(ngay, hm2min(vao)) < 15 * 60e3) return bad('Giờ vào giải trình phải trước lượt chấm hiện có (' + vnHM(last.t) + ') ít nhất 15 phút.');
        } else if (shortSpan) {
          if (vao && ra) return bad('Ngày này đã có lượt chấm – chỉ nhập giờ vào hoặc giờ ra bị thiếu.');
        } else {
          if (vao) return bad('Ngày này đã có lượt chấm vào lúc ' + vnHM(first.t) + ' – chỉ giải trình phần bị thiếu. Giờ chấm sai: dùng "Báo sai ngày này".');
          if (ra) return bad('Ngày này đã có lượt chấm ra lúc ' + vnHM(last.t) + ' – chỉ giải trình phần bị thiếu. Giờ chấm sai: dùng "Báo sai ngày này".');
        }
      } else if (first) {
        if (vao && ra) return bad('Ngày này đã có 1 lượt chấm lúc ' + vnHM(first.t) + ' – chỉ nhập giờ vào hoặc giờ ra bị thiếu.');
        if (vao && first.t - dayT(ngay, hm2min(vao)) < 15 * 60e3) return bad('Giờ vào giải trình phải trước lượt chấm hiện có (' + vnHM(first.t) + ') ít nhất 15 phút. Giờ chấm sai: dùng "Báo sai ngày này".');
        if (ra && dayT(ngay, hm2min(ra)) - first.t < 15 * 60e3) return bad('Giờ ra giải trình phải sau lượt chấm hiện có (' + vnHM(first.t) + ') ít nhất 15 phút. Giờ chấm sai: dùng "Báo sai ngày này".');
      } }
    const trung = await db.prepare("SELECT so FROM giai_trinh WHERE ma = ? AND ngay = ? AND trang_thai IN ('Chờ duyệt','Đã duyệt')").bind(s.nv.ma, ngay).first();
    if (trung) return bad('Đã có giải trình ' + trung.so + ' cho ngày này.');
    { const mx = HS && HS.bs ? Math.max(0, Math.round(+HS.bs.max || 0)) : 0; // dùng chung giới hạn tự báo sai, bổ sung công mỗi tháng
      if (mx > 0) { const ym = ngay.slice(0, 7), ds = {}; (await db.prepare('SELECT ngay FROM bao_sai WHERE ma = ? AND substr(ngay, 1, 7) = ?').bind(s.nv.ma, ym).all()).results.forEach(x => { ds[x.ngay] = 1; }); (await db.prepare("SELECT ngay FROM giai_trinh WHERE ma = ? AND substr(ngay, 1, 7) = ? AND trang_thai IN ('Chờ duyệt','Đã duyệt')").bind(s.nv.ma, ym).all()).results.forEach(x => { ds[x.ngay] = 1; }); delete ds[ngay];
        if (Object.keys(ds).length >= mx) return bad('Công ty cho báo sai, bổ sung công tối đa ' + mx + ' ngày mỗi tháng – tháng ' + ym.slice(5) + '/' + ym.slice(0, 4) + ' bạn đã dùng hết. Trường hợp đặc biệt báo quản lý hoặc nhân sự để sửa trực tiếp.'); } }
    const A = Array.isArray(body.anh) ? body.anh.slice(0, 4) : [], anh = [];
    if (A.length > 3) return bad('Tối đa 3 ảnh.');
    for (const a of A) { const m = /^data:image\/[\w+.-]+;base64,([A-Za-z0-9+/=]+)$/.exec(String(a || '')); if (!m) return bad('Ảnh không đọc được – chọn lại ảnh.'); const b = b64ToBytes(m[1]); if (b.length > 900 * 1024) return bad('Ảnh quá lớn (tối đa 900 KB sau khi nén) – chọn ảnh khác.'); const t = tdCvType(b); if (!/^image\/(jpeg|png|webp)$/.test(t || '')) return bad('Chỉ nhận ảnh JPG, PNG, WebP.'); anh.push({ t, b, v: m[1] }); }
    if (G.anh && !anh.length) return bad('Công ty yêu cầu kèm ít nhất 1 ảnh minh chứng (ảnh camera, tin nhắn báo quản lý…).');
    const so = 'GT-' + today.replace(/-/g, '').slice(2) + '-' + randHex(2).toUpperCase(), BYd = await hsLite(db, demo), NDD = nguoiDuyet(BYd, s.nv.ma);
    const st = [db.prepare("INSERT INTO giai_trinh (so, ma, ngay, vao, ra, ly_do, anh, tao, trang_thai, nguoi_duyet, duyet_ma, cap_nhat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Chờ duyệt', ?, ?, ?)").bind(so, s.nv.ma, ngay, vao || null, ra || null, ly, anh.length, now, NDD.map(x => BYd[x].ten).join(', ') || (HS && HS.ql_ten) || '', NDD[0] || (HS && HS.ql) || null, now)];
    const freshGtKeys = [];
    try {
      for (let i = 0; i < anh.length; i++) {
        const a = anh[i];
        if (hasR2(env)) {
          const saved = await putMedia(env, 'gt/' + so + '/' + i + '/' + crypto.randomUUID() + '.' + extFromMime(a.t), a.b, a.t);
          freshGtKeys.push(saved.key);
          st.push(db.prepare('INSERT INTO gt_anh (so, i, loai, v, r2_key) VALUES (?, ?, ?, NULL, ?)').bind(so, i, a.t, saved.key));
        } else {
          st.push(db.prepare('INSERT INTO gt_anh (so, i, loai, v, r2_key) VALUES (?, ?, ?, ?, NULL)').bind(so, i, a.t, a.v));
        }
      }
      await db.batch(st);
    } catch (e) { await deleteMediaList(env, freshGtKeys); throw e; }
    later(req, pushTo(db, cfg, url.origin, NDD.length ? NDD : [HS && HS.ql], { t: s.nv.ten + ' giải trình quên chấm', b: ngay.slice(8) + '/' + ngay.slice(5, 7) + ' · ' + [vao ? 'vào ' + vao : '', ra ? 'ra ' + ra : ''].filter(Boolean).join(', ') + (anh.length ? ' · ' + anh.length + ' ảnh' : '') + ' · ' + ly, u: '/?tab=don', tag: so }));
    return json({ ok: true, so });
  }
  /* ----- 25/11/2026 (1.0.5): đơn làm thêm giờ, đơn đổi ca ----- */
  if (p === '/api/don-khac' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    if (body.huy) { const r = await db.prepare("UPDATE don_khac SET trang_thai = 'Đã hủy', cap_nhat = ? WHERE so = ? AND ma = ? AND trang_thai IN ('Chờ duyệt','Chờ đồng ý')").bind(now, String(body.huy), s.nv.ma).run(); if (!r.meta.changes) return bad('Chỉ hủy được đơn đang chờ.'); return json({ ok: true }); }
    if (body.dong_y_so) { // đồng nghiệp đồng ý / không đồng ý đổi ca
      const so = String(body.dong_y_so), o = await db.prepare('SELECT so, ma, ngay, ma_doi, trang_thai FROM don_khac WHERE so = ?').bind(so).first();
      if (!o || o.ma_doi !== s.nv.ma) return bad('Không tìm thấy đơn đổi ca này.'); if (o.trang_thai !== 'Chờ đồng ý') return bad('Đơn này đã được xử lý.');
      const ok = !!body.dong_y; await db.prepare('UPDATE don_khac SET doi_ok = ?, trang_thai = ?, ly_do_tc = ?, cap_nhat = ? WHERE so = ?').bind(ok ? 1 : 0, ok ? 'Chờ duyệt' : 'Từ chối', ok ? null : (s.nv.ten + ' không đồng ý đổi ca' + (body.ly_do ? ': ' + String(body.ly_do).slice(0, 200) : '')), now, so).run();
      if (ok) { const BYd = await hsLite(db, demo), NDD = nguoiDuyet(BYd, o.ma); later(req, pushTo(db, cfg, url.origin, NDD, { t: 'Đơn đổi ca cần duyệt', b: o.ngay.slice(8) + '/' + o.ngay.slice(5, 7) + ' · ' + ((BYd[o.ma] || {}).ten || o.ma) + ' ↔ ' + s.nv.ten, u: '/?tab=don', tag: so })); }
      later(req, pushTo(db, cfg, url.origin, [o.ma], { t: s.nv.ten + (ok ? ' đồng ý đổi ca' : ' không đồng ý đổi ca'), b: o.ngay.slice(8) + '/' + o.ngay.slice(5, 7) + (ok ? ' · chờ quản lý duyệt' : ''), u: '/?tab=don', tag: so }));
      return json({ ok: true });
    }
    const HS = await hsOf(db, s.nv.ma, demo), kieu = ['dc', 'tu', 'ms'].includes(body.kieu) ? body.kieu : 'lt', C = dkCfgOf(HS, kieu);
    if (!C.on) return bad('Công ty chưa dùng ' + dkTen(kieu).toLowerCase() + ' trên app.');
    const ngay = String(body.ngay || ''), today = isoVN(now), okT = t => /^\d{2}:\d{2}$/.test(t) && hm2min(t) < 1440, ly = String(body.ly_do || '').trim().slice(0, 300);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) return bad('Chọn ngày.');
    if (ngay < addDaysIso(today, -31) || ngay > addDaysIso(today, 92)) return bad('Ngày phải trong khoảng 1 tháng trước đến 3 tháng tới.');
    const trung = kieu === 'tu' || kieu === 'ms' ? null : await db.prepare("SELECT so FROM don_khac WHERE ma = ? AND ngay = ? AND kieu = ? AND trang_thai IN ('Chờ duyệt','Chờ đồng ý','Đã duyệt')").bind(s.nv.ma, ngay, kieu).first();
    if (trung) return bad('Đã có ' + dkTen(kieu).toLowerCase() + ' ' + trung.so + ' cho ngày này. Hủy đơn cũ nếu muốn gửi lại.');
    let tu = null, den = null, gio = null, caCu = null, caMoi = null, maDoi = null, tt = 'Chờ duyệt';
    if (kieu === 'tu') { // 1.0.12: tu = tháng trừ lương YYYY-MM, gio = số tiền
      gio = Math.round(+String(body.so_tien || '').replace(/[^\d]/g, '') || 0); if (!(gio >= 10000)) return bad('Nhập số tiền tạm ứng.'); if (C.max && gio > C.max) return bad('Vượt mức tạm ứng tối đa ' + dkMoney(C.max) + ' của công ty.'); if (gio > 1e10) return bad('Số tiền chưa đúng.');
      tu = /^\d{4}-\d{2}$/.test(String(body.ky || '')) ? String(body.ky) : ngay.slice(0, 7); if (tu < today.slice(0, 7)) return bad('Tháng trừ lương phải từ tháng này trở đi.'); if (!ly) return bad('Ghi lý do tạm ứng.');
    } else if (kieu === 'ms') { // 1.0.12: ca_moi = hàng hóa, den = số lượng, gio = chi phí dự kiến
      caMoi = String(body.ten || '').trim().slice(0, 120); den = String(body.sl || '').trim().slice(0, 20); gio = Math.round(+String(body.so_tien || '').replace(/[^\d]/g, '') || 0); if (!caMoi) return bad('Ghi hàng hóa, dịch vụ cần mua.'); if (!ly) return bad('Ghi mục đích sử dụng.');
    } else if (kieu === 'lt') {
      tu = String(body.tu || ''); den = String(body.den || ''); if (!okT(tu) || !okT(den)) return bad('Nhập giờ bắt đầu, giờ kết thúc dạng 18:00.');
      let m = hm2min(den) - hm2min(tu); if (m <= 0) m += 1440; if (m < 15 || m > 16 * 60) return bad('Thời gian làm thêm từ 15 phút đến 16 giờ.');
      gio = Math.round(m / 60 * 100) / 100; if (!ly) return bad('Ghi nội dung công việc làm thêm.');
    } else {
      caCu = String(body.ca_cu || '').slice(0, 20); caMoi = String(body.ca_moi || '').slice(0, 20);
      if (!caMoi) return bad('Chọn ca muốn đổi sang.'); if (caMoi === caCu) return bad('Ca mới trùng ca đang xếp.');
      if (body.ma_doi) { maDoi = String(body.ma_doi).trim().toUpperCase(); if (maDoi === s.nv.ma) return bad('Không đổi ca với chính mình.'); const d2 = await db.prepare('SELECT ma, active FROM nv WHERE ma = ?').bind(maDoi).first(); if (!d2 || !d2.active) return bad('Không tìm thấy đồng nghiệp ' + maDoi + '.'); tt = 'Chờ đồng ý'; }
      if (!ly) return bad('Ghi lý do đổi ca.');
    }
    const so = ({ lt: 'LT-', dc: 'DC-', tu: 'TU-', ms: 'MS-' }[kieu]) + today.replace(/-/g, '').slice(2) + '-' + randHex(2).toUpperCase(), BYd = await hsLite(db, demo), NDD = nguoiDuyet(BYd, s.nv.ma);
    await db.prepare('INSERT INTO don_khac (so, kieu, ma, ngay, tu, den, gio, ca_cu, ca_moi, ma_doi, ly_do, tao, trang_thai, nguoi_duyet, duyet_ma, cap_nhat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').bind(so, kieu, s.nv.ma, ngay, tu, den, gio, caCu, caMoi, maDoi, ly, now, tt, NDD.map(x => BYd[x].ten).join(', ') || (HS && HS.ql_ten) || '', NDD[0] || (HS && HS.ql) || null, now).run();
    const dd = ngay.slice(8) + '/' + ngay.slice(5, 7);
    if (maDoi) later(req, pushTo(db, cfg, url.origin, [maDoi], { t: s.nv.ten + ' muốn đổi ca với bạn', b: dd + ' · ' + (caCu || '–') + ' ↔ ' + caMoi + ' · bấm để đồng ý', u: '/?tab=don', tag: so }));
    else later(req, pushTo(db, cfg, url.origin, NDD.length ? NDD : [HS && HS.ql], { t: s.nv.ten + ' gửi ' + dkTen(kieu).toLowerCase(), b: dd + ' · ' + (kieu === 'lt' ? tu + '–' + den + ' (' + gio + ' giờ)' : kieu === 'tu' ? dkMoney(gio) : kieu === 'ms' ? caMoi + (den ? ' × ' + den : '') + (gio ? ' · ' + dkMoney(gio) : '') : (caCu || '–') + ' → ' + caMoi) + ' · ' + ly, u: '/?tab=don', tag: so }));
    return json({ ok: true, so, cho_dong_y: !!maDoi });
  }
  if (p === '/api/gt-anh') { // ảnh giải trình: chính người gửi, người có quyền duyệt, hoặc tài khoản quản trị
    const so = String(url.searchParams.get('so') || ''), i = +url.searchParams.get('i') || 0, g = await db.prepare('SELECT ma, duyet_ma FROM giai_trinh WHERE so = ?').bind(so).first(); if (!g) return bad('Không có ảnh', 404);
    const s = await session(db, req, 'nv'); let ok = !!(s && (s.nv.ma === g.ma || duocDuyet(await hsLite(db, demo), s.nv.ma, g)));
    if (!ok && !demo) { const U = await qtUser(db, req); if (U) { const QS = await qtScope(db, U); ok = !QS.none; } }
    if (!ok) return bad('Không có quyền xem ảnh này.', 403);
    return gtAnhResp(env, db, so, i);
  }
  /* ----- 16/11/2026: đơn xin đi muộn / về sớm ----- */
  if (p === '/api/xin-muon' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    if (body.huy) { const r = await db.prepare("UPDATE xin_muon SET trang_thai = 'Đã hủy', cap_nhat = ? WHERE so = ? AND ma = ? AND trang_thai = 'Chờ duyệt'").bind(now, String(body.huy), s.nv.ma).run(); return r.meta.changes ? json({ ok: true }) : bad('Chỉ hủy được đơn đang chờ duyệt.'); }
    const HS = await hsOf(db, s.nv.ma, demo), X = xmCfgOf(HS, demo); if (!X.on) return bad('Công ty chưa dùng đơn xin đi muộn, về sớm.');
    const kieu = body.kieu === 'som' ? 'som' : body.kieu === 'muon' ? 'muon' : null, ngay = String(body.ngay || ''), gio = String(body.gio || ''), ly = String(body.ly_do || '').trim().slice(0, 300);
    if (!kieu) return bad('Chọn đi muộn hay về sớm.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay)) return bad('Chọn ngày.');
    if (!/^\d{2}:\d{2}$/.test(gio) || hm2min(gio) === null || hm2min(gio) >= 1440) return bad(kieu === 'muon' ? 'Nhập giờ dự kiến đến (dạng 08:45).' : 'Nhập giờ dự kiến về (dạng 16:30).');
    if (!ly) return bad('Ghi lý do để người duyệt nắm.');
    const today = isoVN(now), nowM = hm2min(vnHM(now));
    if (ngay > addDaysIso(today, 60)) return bad('Chỉ gửi trước tối đa 60 ngày.');
    const ca = await caNgay(db, cfg, HS, s.nv.ma, ngay);
    if (!ca && HS && HS.lich) return bad('Ngày ' + ngay.slice(8) + '/' + ngay.slice(5, 7) + ' không có ca làm của bạn.');
    let phut = null;
    if (ca) { const vao = hm2min(ca.vao) - (ca.som || 0), ra = hm2min(ca.ra), g = hm2min(gio), ra2 = ra <= hm2min(ca.vao) ? ra + 1440 : ra;
      if (kieu === 'muon') { if (g <= vao) return bad('Giờ dự kiến đến phải sau ' + (ca.som ? 'giờ phải có mặt ' : 'giờ vào ca ') + String(Math.floor(vao / 60)).padStart(2, '0') + ':' + String(vao % 60).padStart(2, '0') + '.'); phut = g - vao; }
      else { const g2 = g < hm2min(ca.vao) && ra2 > 1440 ? g + 1440 : g; if (g2 >= ra2) return bad('Giờ dự kiến về phải trước giờ ra ca ' + ca.ra + '.'); phut = ra2 - g2; } }
    // hạn gửi theo quy định của đơn vị
    const moc = kieu === 'muon' ? (ca ? hm2min(ca.vao) - (ca.som || 0) : hm2min(gio)) : hm2min(gio);
    if (X.han === 'truoc') { // 16/11 11:02 anh: xin trước tối thiểu X.tp phút (so với giờ vào ca / giờ xin về)
      const mocT = Date.UTC(+ngay.slice(0, 4), +ngay.slice(5, 7) - 1, +ngay.slice(8, 10)) - VN + moc * 60e3, tp = X.tp || 0;
      if (now > mocT - tp * 60e3) { const t = tp ? (tp % 60 ? (tp >= 60 ? Math.floor(tp / 60) + ' giờ ' : '') + (tp % 60) + ' phút' : (tp / 60) + ' giờ') : ''; return bad('Công ty quy định gửi đơn trước khi ' + (kieu === 'muon' ? 'vào ca' : 'về') + (tp ? ' tối thiểu ' + t : '') + '. Đã quá hạn để xin cho ngày này.'); } }
    if (X.han === 'ngay' && ngay < today) return bad('Công ty quy định gửi đơn chậm nhất trong ngày phát sinh.');
    if (X.han === 'n' && ngay < addDaysIso(today, -X.n)) return bad('Công ty cho gửi bù chậm nhất ' + X.n + ' ngày sau ngày phát sinh.');
    const trung = await db.prepare("SELECT so FROM xin_muon WHERE ma = ? AND ngay = ? AND kieu = ? AND trang_thai IN ('Chờ duyệt','Đã duyệt')").bind(s.nv.ma, ngay, kieu).first();
    if (trung) return bad('Đã có đơn ' + trung.so + ' cho ngày này.');
    if (X.max) { const c = await db.prepare("SELECT COUNT(*) AS n FROM xin_muon WHERE ma = ? AND substr(ngay, 1, 7) = ? AND trang_thai IN ('Chờ duyệt','Đã duyệt')").bind(s.nv.ma, ngay.slice(0, 7)).first(); if ((c.n || 0) >= X.max) return bad('Công ty cho gửi tối đa ' + X.max + ' đơn đi muộn, về sớm mỗi tháng. Tháng ' + (+ngay.slice(5, 7)) + ' bạn đã gửi đủ.'); }
    const so = 'XM-' + today.replace(/-/g, '').slice(2) + '-' + randHex(2).toUpperCase(), BYd = await hsLite(db, demo), NDD = nguoiDuyet(BYd, s.nv.ma);
    await db.prepare("INSERT INTO xin_muon (so, ma, ngay, kieu, gio, phut, ly_do, tao, trang_thai, nguoi_duyet, duyet_ma, cap_nhat) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Chờ duyệt', ?, ?, ?)").bind(so, s.nv.ma, ngay, kieu, gio, phut, ly, now, NDD.map(x => BYd[x].ten).join(', ') || (HS && HS.ql_ten) || '', NDD[0] || (HS && HS.ql) || null, now).run();
    later(req, pushTo(db, cfg, url.origin, NDD.length ? NDD : [HS && HS.ql], { t: s.nv.ten + ' xin ' + (kieu === 'muon' ? 'đi muộn' : 'về sớm'), b: ngay.slice(8) + '/' + ngay.slice(5, 7) + ' · ' + (kieu === 'muon' ? 'đến ' : 'về ') + gio + (phut ? ' (' + phut + ' phút)' : '') + ' · ' + ly, u: '/?tab=don', tag: so }));
    return json({ ok: true, so, phut });
  }
  /* ----- 16/11/2026: thông tin chung + thông báo cho nhân viên ----- */
  if (p === '/api/vb-file') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const id = String(url.searchParams.get('id') || ''), f = await db.prepare('SELECT cty FROM vb_file WHERE id = ?').bind(id).first(), HS = await hsOf(db, s.nv.ma, demo), cty = (HS && HS.cty) || cfg.ten_cty;
    if (!f || (f.cty && cty && f.cty !== cty && !demo)) return bad('Không tìm thấy tài liệu.', 404);
    if (id.startsWith('tbf-')) {
      const tbs = (await db.prepare("SELECT cty, den FROM tb WHERE loai = 'tbf' AND ref = ?").bind(id).all()).results;
      const H = { cty, pb: (HS && HS.pb) || s.nv.pb || '' };
      if (!tbs.some(t => tbHop(t, s.nv.ma, H))) return bad('Không tìm thấy tài liệu.', 404);
    }
    return (await vbFileResp(env, db, id, url.searchParams.get('tai') === '1')) || bad('Tài liệu đang được tải lên, thử lại sau.', 404);
  }
  if (p === '/api/tb-anh') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết.', 401);
    const t = await db.prepare('SELECT anh, r2_key FROM tb WHERE id = ?').bind(String(url.searchParams.get('id') || '')).first(); if (!t) return bad('Không có ảnh', 404);
    if (t.r2_key) {
      const resp = await getMediaResponse(env, t.r2_key, { cacheControl: 'private, max-age=86400', csp: "default-src 'none'; sandbox" });
      if (resp) return resp;
    }
    if (!t.anh) return bad('Không có ảnh', 404);
    const m = /^data:(image\/[\w+.-]+);base64,(.*)$/.exec(t.anh); if (!m) return bad('Không có ảnh', 404); return new Response(b64ToBytes(m[2]), { headers: { 'content-type': /^image\/(png|jpeg|webp|gif)$/.test(m[1]) ? m[1] : 'application/octet-stream', 'content-security-policy': "default-src 'none'; sandbox", 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } });
  }
  if (p === '/api/bc') { // 16/11: nội dung báo cáo định kỳ – chỉ người nhận
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const id = String(url.searchParams.get('id') || ''), t = await db.prepare("SELECT den FROM tb WHERE ref = ? AND loai = 'bc'").bind(id).first();
    let ok = false; try { ok = !!t && (JSON.parse(t.den || '{}').ma || []).includes(s.nv.ma); } catch (e) { }
    const r = ok ? await db.prepare('SELECT du_lieu FROM bc_nd WHERE id = ?').bind(id).first() : null; if (!r) return bad('Không tìm thấy báo cáo (có thể đã quá hạn lưu).', 404);
    return json({ ok: true, bc: JSON.parse(r.du_lieu) });
  }
  if (p === '/api/tb-luu') { // 17/11: Lưu trữ thông báo nội bộ – mọi thông báo gửi từ "Gửi thông báo nội bộ" tới người này, kể cả đã xóa khỏi danh sách; tìm theo từ khóa
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const ma = s.nv.ma, BY = await hsLite(db, demo), H = BY[ma] || { cty: '', pb: s.nv.pb || '' };
    const fold = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase();
    const q = fold(url.searchParams.get('q')).trim(), w = q ? q.split(/\s+/) : [], trang = Math.max(0, parseInt(url.searchParams.get('trang'), 10) || 0), N = 30;
    const doc = {}; (await db.prepare('SELECT id, doc_at FROM tb_doc WHERE ma = ?').bind(ma).all()).results.forEach(r => { doc[r.id] = r.doc_at; });
    const L = (await db.prepare("SELECT id, cty, tieu_de, noi_dung, (anh IS NOT NULL OR r2_key IS NOT NULL) AS co_anh, den, nguoi, at FROM tb WHERE loai = 'tb' ORDER BY at DESC LIMIT 3000").all()).results
      .filter(r => tbHop(r, ma, H) && (!w.length || (x => w.every(k => x.includes(k)))(fold(r.tieu_de + ' ' + r.noi_dung + ' ' + (r.nguoi || '')))));
    return json({ ok: true, n: L.length, trang, het: (trang + 1) * N >= L.length, thang: tbLuuThang(cfg), list: L.slice(trang * N, trang * N + N).map(r => ({ id: r.id, tieu_de: r.tieu_de, noi_dung: r.noi_dung, co_anh: r.co_anh ? 1 : 0, nguoi: r.nguoi, at: r.at, doc_at: doc[r.id] || null })) });
  }
  if (p === '/api/tb' && req.method === 'POST') { // đánh dấu đã đọc / xóa (ẩn với riêng mình)
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const ma = s.nv.ma, BY = await hsLite(db, demo), ctyFb = (s.nv && s.nv.cty) || cfg.ten_cty || '';
    const H = BY[ma] || { cty: ctyFb, pb: s.nv.pb || '' };
    if (!H.cty && ctyFb) H.cty = ctyFb;
    const rows = (await db.prepare('SELECT id, cty, den FROM tb ORDER BY at DESC LIMIT 400').all()).results;
    const mine = rows.filter(r => tbHop(r, ma, H)).map(r => r.id);
    const isNvNotiId = v => /^(don|xm|dk|dk-ask|gt|gy|phieu|cong|duyet)-/.test(v);
    let ids = [], nvIds = [];
    if (body.tat_ca) {
      ids = mine;
      if (Array.isArray(body.nv_ids)) nvIds = body.nv_ids.map(x => String(x || '').trim()).filter(isNvNotiId).slice(0, 100);
    } else {
      const reqId = String(body.id || '').trim();
      if (!reqId) ids = [];
      else if (isNvNotiId(reqId)) nvIds = [reqId];
      else if (mine.includes(reqId)) ids = [reqId];
      else {
        const hit = rows.find(r => r.id === reqId) || await db.prepare('SELECT id, cty, den FROM tb WHERE id = ?').bind(reqId).first();
        ids = (hit && (!hit.cty || !H.cty || hit.cty === H.cty)) ? [reqId] : [];
      }
      if (Array.isArray(body.nv_ids)) nvIds = nvIds.concat(body.nv_ids.map(x => String(x || '').trim()).filter(isNvNotiId)).slice(0, 100);
    }
    const st = [];
    for (const id of ids.concat(nvIds)) {
      if (body.xoa) st.push(db.prepare('INSERT INTO tb_doc (ma, id, doc_at, xoa) VALUES (?, ?, ?, 1) ON CONFLICT(ma, id) DO UPDATE SET xoa = 1, doc_at = COALESCE(tb_doc.doc_at, excluded.doc_at)').bind(ma, id, now));
      else st.push(db.prepare('INSERT INTO tb_doc (ma, id, doc_at, xoa) VALUES (?, ?, ?, 0) ON CONFLICT(ma, id) DO UPDATE SET doc_at = COALESCE(tb_doc.doc_at, excluded.doc_at)').bind(ma, id, now));
    }
    if (body.xoa_da_doc) st.push(db.prepare('UPDATE tb_doc SET xoa = 1 WHERE ma = ? AND doc_at IS NOT NULL').bind(ma));
    for (let i = 0; i < st.length; i += 50) await db.batch(st.slice(i, i + 50)); return json({ ok: true, n: ids.length + nvIds.length });
  }
  if (p === '/api/an-don' && req.method === 'POST') { // 07/12/2026 1.0.10: xóa đơn khỏi danh sách của mình – người gửi xóa đơn đang chờ thì hủy luôn
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const so = String(body.so || '').trim().slice(0, 60); if (!so) return bad('Thiếu số đơn.');
    let huy = 0;
    for (const [t, cho] of [['don', ['Chờ duyệt']], ['xin_muon', ['Chờ duyệt']], ['giai_trinh', ['Chờ duyệt']], ['don_khac', ['Chờ duyệt', 'Chờ đồng ý']]]) {
      const r = await db.prepare('SELECT ma, trang_thai FROM ' + t + ' WHERE so = ?').bind(so).first(); if (!r) continue;
      if (r.ma === s.nv.ma && cho.includes(r.trang_thai)) { await db.prepare("UPDATE " + t + " SET trang_thai = 'Đã hủy', cap_nhat = ? WHERE so = ?").bind(now, so).run(); huy = 1; }
      break;
    }
    await db.prepare('INSERT INTO an_don (ma, so, at) VALUES (?, ?, ?) ON CONFLICT(ma, so) DO UPDATE SET at = excluded.at').bind(s.nv.ma, so, now).run();
    return json({ ok: true, huy });
  }
  if (p === '/api/trang-thai') {
    const s = await session(db, req, 'nv', true);
    const offices = await officeIPs(db, cfg, now);
    const o = { ok: true, ver: VER, demo, setup: isSetup, ten_cty: cfg.ten_cty, app_an: String(cfg.app_an || '').split(',').filter(Boolean), che_do: cfg.che_do, ip: cfg.hien_ip === '1' ? ip : null, ip_loai: ipKind(ip), wifi: matchOffice(ip, offices), co_ip_vp: offices.some(r => r.hieu_luc), theme: getPublicThemeConfig(cfg, now), now };
    if (s) {
      o.me = { ma: s.nv.ma, ten: s.nv.ten };
      { const q = demo ? demoQtOf(s.nv.ma) : (s.nv.co_mk ? qtOf(s.nv) : null); if (q) o.me.qt = { r: q.r, t: q.t }; if (s.nv.co_mk) o.me.mk = 1; if (s.nv.mk_doi) o.me.doi_mk = 1; if (!demo && !s.nv.co_mk && !s.nv.pin_doi) o.me.doi_pin = 1; } // 13/11: một tài khoản – quyền quản trị, mật khẩu; 11/12: ép đổi PIN tạm lần đầu
      const d0 = vnDayStart(now), m = vnParts(now);
      const mStart = Date.UTC(m.y, Number(m.m) - 1, 1) - VN;
      o.thang = (await punchesBetween(db, mStart, d0 + 864e5, s.nv.ma)).filter(r => !r.huy).map(r => ({ t: r.t, loai: r.loai, cach: r.cach }));
      o.me.ncc = !!s.nv.ncc; o.ket_noi = !!cfg.sync_key;
      o.don = (await db.prepare('SELECT so, loai, tu, den, so_ngay, buoi, ly_do, ke_hoach, trang_thai, ly_do_tc, nguoi_duyet, ngay_duyet, ban_giao, tao, cap_nhat FROM don WHERE ma = ? ORDER BY tu DESC LIMIT 15').bind(s.nv.ma).all()).results;
      {
        const ymNow = isoVN(now).slice(0, 7);
        const onlRows = (await db.prepare("SELECT so_ngay, buoi, tu, den FROM don WHERE ma = ? AND loai = 'Làm việc Online' AND trang_thai IN ('Chờ duyệt','Đã duyệt') AND substr(tu, 1, 7) = ?").bind(s.nv.ma, ymNow).all()).results || [];
        o.online_used = Math.round(onlRows.reduce((sum, r) => sum + (+r.so_ngay || (r.buoi ? 0.5 : 1)), 0) * 100) / 100;
        const ccRows = (await db.prepare("SELECT d.so, d.ma, n.ten, n.pb, d.loai, d.tu, d.den, d.so_ngay, d.buoi, d.ly_do, d.ke_hoach, d.trang_thai, d.ly_do_tc, d.nguoi_duyet, d.ngay_duyet, d.ban_giao, d.tao FROM don_cc c JOIN don d ON d.so = c.so LEFT JOIN nv n ON n.ma = d.ma WHERE c.ma = ? AND d.ma != ? AND d.trang_thai != 'Đã hủy' ORDER BY d.tu DESC, d.tao DESC LIMIT 40").bind(s.nv.ma, s.nv.ma).all()).results || [];
        o.don_cc = ccRows;
      }
      o.bao_sai = (await db.prepare("SELECT ngay, noi_dung, tao, COALESCE(trang_thai, 'Chờ duyệt') AS trang_thai, nguoi_duyet, ngay_duyet, ly_do_tc, cap_nhat FROM bao_sai WHERE ma = ? AND ngay >= ?").bind(s.nv.ma, isoVN(now - 100 * 864e5)).all()).results;
      { const BY = await hsLite(db, demo); o.duyet = (await donThem(db, await donChoDuyet(db, BY, s.nv.ma), demo)).concat(await xmChoDuyet(db, BY, s.nv.ma), await gtChoDuyet(db, BY, s.nv.ma), await dkChoDuyet(db, BY, s.nv.ma), await bsChoDuyet(db, BY, s.nv.ma)); // 25/11/2026: + giải trình quên chấm // 13/11: mọi người có quyền duyệt đều thấy đơn · 16/11: kèm đơn xin đi muộn / về sớm · + báo sai công
        o.nguoi_duyet = nguoiDuyet(BY, s.nv.ma).map(x => BY[x].ten);
        const tv = Object.keys(BY).filter(k => nguoiDuyet(BY, k).includes(s.nv.ma)); if (tv.length) o.bp = { n: tv.length }; }
      const av = await db.prepare('SELECT at FROM anh WHERE ma = ?').bind(s.nv.ma).first(); o.me.anh = av ? av.at : 0;
      o.cong = (await db.prepare('SELECT ym, du_lieu, chot, xn, xn_at, phan_hoi FROM cong WHERE ma = ? ORDER BY ym DESC LIMIT ' + (demo ? 6 : 3)).bind(s.nv.ma).all()).results.map(r => ({ ...r, du_lieu: JSON.parse(r.du_lieu || '{}') }));
      // 26/11/2026: Quá hạn xác nhận công -> tự động chuyển xn = 1 (tự động đồng ý do hết hạn)
      for (const c of o.cong) {
        if (!c.du_lieu.tam && c.xn === 0 && c.du_lieu.han_xn_ts && now > c.du_lieu.han_xn_ts) {
          c.xn = 1;
          await db.prepare("UPDATE cong SET xn = 1, xn_at = ?, phan_hoi = 'Tự động xác nhận (hết hạn phản hồi)' WHERE ym = ? AND ma = ? AND xn = 0").bind(c.du_lieu.han_xn_ts, c.ym, s.nv.ma).run();
        }
      }
      const HS = await hsOf(db, s.nv.ma, demo); o.xm_cfg = xmCfgOf(HS, demo); // 16/11: đơn xin đi muộn / về sớm
      if (o.xm_cfg.on) o.xm = (await db.prepare('SELECT so, ngay, kieu, gio, phut, ly_do, tao, trang_thai, nguoi_duyet, ngay_duyet, ly_do_tc, cap_nhat FROM xin_muon WHERE ma = ? AND ngay >= ? ORDER BY ngay DESC, tao DESC LIMIT 30').bind(s.nv.ma, isoVN(now - 92 * 864e5)).all()).results;
      o.lt_cfg = dkCfgOf(HS, 'lt'); o.dc_cfg = dkCfgOf(HS, 'dc'); o.tu_cfg = dkCfgOf(HS, 'tu'); o.ms_cfg = dkCfgOf(HS, 'ms'); /* 1.0.12 */ { const BY2 = await hsLite(db, demo), nm = m => (BY2[m] || {}).ten || m; // 25/11/2026 1.0.5: đơn làm thêm, đổi ca của tôi + đơn đổi ca chờ tôi đồng ý
        o.dk = (await db.prepare('SELECT ' + DK_COLS + ' FROM don_khac WHERE (ma = ? OR ma_doi = ?) AND ngay >= ? AND trang_thai != ? ORDER BY ngay DESC, tao DESC LIMIT 40').bind(s.nv.ma, s.nv.ma, isoVN(now - 92 * 864e5), 'Đã hủy').all()).results.map(x => ({ ...x, ten: nm(x.ma), ten_doi: x.ma_doi ? nm(x.ma_doi) : '' })); }
      o.gt_cfg = gtCfgOf(HS); o.gt = (await db.prepare('SELECT ' + GT_COLS + ' FROM giai_trinh WHERE ma = ? AND ngay >= ? AND trang_thai != ? ORDER BY ngay DESC, tao DESC LIMIT 40').bind(s.nv.ma, isoVN(now - 92 * 864e5), 'Đã hủy').all()).results; // 25/11/2026 1.0.5
      o.gop_y = (await db.prepare("SELECT id, loai, noi_dung, trang_thai, tra_loi, tra_loi_luc, nguoi_xu_ly, tao, tiep_nhan_luc, xu_ly_luc, cap_nhat FROM gop_y WHERE ma = ? AND trang_thai IN ('dang_xu_ly', 'da_xu_ly', 'tu_choi') ORDER BY COALESCE(cap_nhat, tao) DESC LIMIT 20").bind(s.nv.ma).all()).results;
      if (HS) { HS.hop_dong = (HS.hop_dong || []).map(h => ({ ...h, html: h.html ? 1 : 0 })); o.hs = HS; o.kho = (await db.prepare('SELECT id, kho, ref, ten, loai, size, at FROM kho_file WHERE ma = ? ORDER BY at DESC LIMIT 200').bind(s.nv.ma).all()).results;
        if (demo && !o.kho.length) o.kho = demoScans(s.nv.ma, HS).map(x => ({ id: x.id, kho: x.kho, ref: x.ref, ten: x.ten, loai: 'image/svg+xml', size: 2400, at: now, mau: 1 })); }
      {
        const dt = await dtOfMa(db, s.nv.ma, demo, env); if (o.hs) delete o.hs.dt;
        const cat = await dtOpenCatalog(db, demo, env), mineIds = new Set(((dt && dt.kh) || []).map(k => k.id));
        const openList = cat.filter(k => !mineIds.has(k.id));
        if (openList.length) o.dt_open = dtForApp({ kh: openList }).kh;
        const pb = (HS && HS.pb) || (s.nv && s.nv.pb) || '';
        const lts = await dtLearningPaths(db, demo, pb, env);
        if (lts.length) o.dt_lt = lts;
        if (dt && (dt.kh || []).length) { o.dt = dtForApp(dt); o.dt_kq = {}; (await db.prepare('SELECT kh, du_lieu, at FROM dt_kq WHERE ma = ?').bind(s.nv.ma).all()).results.forEach(r => { try { o.dt_kq[r.kh] = JSON.parse(r.du_lieu); } catch (e) { } }); }
        else if (openList.length) { o.dt = { v: 1, f: {}, kh: [] }; o.dt_kq = {}; }
      }
      { const hn = await hnOfMa(db, s.nv.ma, demo, env); if (o.hs) delete o.hs.hn; if (hn) { o.hn = hn; o.hn_xong = (await db.prepare('SELECT sid, x, at FROM hn_xong WHERE ma = ?').bind(s.nv.ma).all()).results; } }
      const LC = lichCfg(cfg);
      if (LC && (LC.sx || []).includes(s.nv.ma)) { const t0 = isoVN(now), a = isoVN(now - 62 * 864e5).slice(0, 8) + '01', b = isoVN(now + 75 * 864e5); // 12/11 17:55: đủ cho lịch tháng (tháng trước → 2 tháng tới)
        o.lich = { ky: LC.ky, mode: LC.mode, ca: LC.ca, kh: LC.kh, cn: LC.cn || [], can: LC.can || {}, mo: LC.mode === 'nv' ? LC.mo.filter(k => k.han >= t0) : [], hom_nay: t0,
          d: (await db.prepare('SELECT ngay, ca, cn FROM lich WHERE ma = ? AND ngay BETWEEN ? AND ? ORDER BY ngay').bind(s.nv.ma, a, b).all()).results.map(r => ({ ngay: r.ngay, ca: r.ca, cn: jsonOr(r.cn) })),
          dk: (await db.prepare('SELECT ngay, ca, t, cn FROM dk_ca WHERE ma = ? AND ngay >= ? ORDER BY ngay').bind(s.nv.ma, t0).all()).results.map(r => ({ ngay: r.ngay, ca: r.ca, t: r.t, cn: jsonOr(r.cn) })) }; }
      o.phieu = (await db.prepare('SELECT ym, du_lieu, gui, xem_at, hoi FROM phieu WHERE ma = ? ORDER BY ym DESC LIMIT 60').bind(s.nv.ma).all()).results.map(r => ({ ym: r.ym, gui_at: r.gui || null, xem_at: r.xem_at, du_lieu: JSON.parse(r.du_lieu || '{}'), hoi: JSON.parse(r.hoi || '[]') }));
      { const BY2 = await hsLite(db, demo), H2 = BY2[s.nv.ma] || { cty: (HS && HS.cty) || '', pb: (HS && HS.pb) || s.nv.pb || '' }, ctyV = H2.cty || (HS && HS.cty) || cfg.ten_cty; // 16/11: thông báo + kho thông tin chung
        const doc = {}, nvSeen = [], nvDel = [];
        (await db.prepare('SELECT id, doc_at, xoa FROM tb_doc WHERE ma = ?').bind(s.nv.ma).all()).results.forEach(r => {
          doc[r.id] = r;
          if (/^(don|xm|dk|dk-ask|gt|gy|phieu|cong|duyet)-/.test(r.id)) {
            if (r.doc_at) nvSeen.push(r.id);
            if (r.xoa) nvDel.push(r.id);
          }
        });
        o.tb_nv = { seen: nvSeen, del: nvDel };
        o.tb = (await db.prepare('SELECT id, cty, tieu_de, noi_dung, (anh IS NOT NULL OR r2_key IS NOT NULL) AS co_anh, popup, den, loai, ref, nguoi, at FROM tb ORDER BY at DESC LIMIT 300').all()).results.filter(r => tbHop(r, s.nv.ma, H2) && !(doc[r.id] && doc[r.id].xoa)).slice(0, 100).map(r => ({ id: r.id, tieu_de: r.tieu_de, noi_dung: r.noi_dung, co_anh: r.co_anh ? 1 : 0, popup: r.popup, loai: r.loai, ref: r.ref, nguoi: r.nguoi, at: r.at, doc_at: doc[r.id] ? doc[r.id].doc_at : null }));
        const vr = await db.prepare('SELECT du_lieu FROM vb WHERE cty = ?').bind(ctyV).first(); if (vr) { try { const V = JSON.parse(vr.du_lieu); V.ds = (V.ds || []).filter(x => x && x.tt !== 'Dự thảo'); o.vb = V; } catch (e) { } } }
      o.cty = (o.hs && o.hs.cty) || (s.nv && s.nv.cty) || cfg.ten_cty; // 11/11 15:32: tên công ty của chính người đăng nhập (bản thử có 2 công ty mẫu)
      if (cfg.cty_brands) { try { o.cty_brands = JSON.parse(cfg.cty_brands); } catch (e) { } }
      if (demo) { const e = demoFind(s.nv.ma); if (e) { o.cty = e.cty; o.ho_so = { cty: e.cty, pb: e.pb, cd: e.cd, vao: e.vao, tt: e.tt, email: e.email, hd: e.hd, qp: e.qp, bl: e.bl }; o.don = o.don.concat(e.don.map(d => ({ ...d, mau: 1 }))).slice(0, 20);
        // công tạm tính tháng đang mở = ký hiệu trong dữ liệu mẫu + các ngày sau đó tính từ lượt chấm
        const ymNow = isoVN(now).slice(0, 7), tc = o.cong.find(c => c.ym === ymNow && c.du_lieu.tam);
        if (tc) { const dl = tc.du_lieu, ng = dl.ngay = dl.ngay || {}, by = {}, today = isoVN(now);
          o.thang.forEach(r => { const k = isoVN(r.t), x = by[k] = by[k] || {}; x[r.loai] = 1; if (r.loai === 'vao' && !x.tv) x.tv = r.t; if (r.loai === 'ra') x.tr = r.t; });
          Object.keys(by).forEach(k => { if (k <= DEMO.ref) return; const dd = k.slice(8, 10), b = by[k]; if (b.vao && b.ra) { if (ng[dd] !== 'X') { ng[dd] = 'X'; dl.cong = Math.round((dl.cong + 1) * 100) / 100; dl.huong = Math.round((dl.huong + 1) * 100) / 100; } const ct = dl.ct = dl.ct || {}; if (!ct[dd]) { const ti = vnHM(b.tv), to = vnHM(b.tr), h = Math.max(0, Math.min(8, (b.tr - b.tv) / 3600e3 - 1)); ct[dd] = [ti, to, Math.max(0, hm2min(ti) - 480), Math.max(0, 1020 - hm2min(to)), Math.round(h * 100) / 100, 0]; } } else if (k === today) ng[dd] = '…'; else ng[dd] = '?'; });
          tc.chot = now; } } }
    }
    if (s) anLoc(await anSet(db, s.nv.ma), o, ['don', 'duyet', 'xm', 'dk', 'gt']); // 07/12/2026 1.0.10: đơn đã xóa của chính người này
    return json(o);
  }

  if (p === '/api/cai-dat-lan-dau' && req.method === 'POST') {
    if (isSetup) return bad('Đã cài đặt rồi.', 409);
    // 13/11/2026 (rà soát mục 4): phải có MÃ CÀI ĐẶT do người triển khai đặt (biến bí mật MA_CAI_DAT trên Cloudflare) – người lạ mở trang trước cũng không chiếm được quyền quản trị
    const mcd = String(env.MA_CAI_DAT || '');
    if (!mcd) return bad('Máy chủ chưa có mã cài đặt. Vào Cloudflare → Workers & Pages → chọn Worker này → Settings → Variables and Secrets → Add: loại Secret, tên MA_CAI_DAT, giá trị là một mã tự đặt từ 8 ký tự → Deploy (hoặc chạy lệnh: npx wrangler secret put MA_CAI_DAT), rồi mở lại trang này.', 409);
    const gm = String(body.ma_cai_dat || ''); if (gm.length !== mcd.length || await sha256(gm) !== await sha256(mcd)) { await logReject(db, null, ip, 'Cài đặt lần đầu: sai mã cài đặt', req); return bad('Mã cài đặt chưa đúng.', 403); }
    const pin = String(body.pin || ''), ten = String(body.ten_cty || '').trim().slice(0, 120);
    { const e = pwBad(pin); if (e) return bad(e); }
    if (!ten) return bad('Nhập tên đơn vị.');
    const salt = randHex(16);
    await setCfg(db, { ql_pin: await hashPw(pin, salt), ql_salt: salt, qr_secret: randHex(32), ten_cty: ten });
    return json({ ok: true }, 200, { 'set-cookie': await newSession(db, 'ql', null, req) });
  }

  if (p === '/api/dang-nhap' && req.method === 'POST') {
    if (await checkIpRateLimit(db, ip, now, 15, 600e3, 'Đăng nhập sai%')) return bad('Địa chỉ IP này đã nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.', 429);
    let ma = String(body.ma || '').trim().toUpperCase(), pin = String(body.pin || '');
    let nv = await db.prepare('SELECT * FROM nv WHERE ma = ?').bind(ma).first();
    if (!nv && /^\d+$/.test(ma)) {
      const alt = ma.startsWith('0') ? ma.replace(/^0+/, '') : ma.padStart(4, '0');
      const nvAlt = await db.prepare('SELECT * FROM nv WHERE ma = ?').bind(alt).first();
      if (nvAlt) { nv = nvAlt; ma = nv.ma; }
    }
    if (!nv || !nv.active || !(nv.pin || nv.mk)) {
      await logReject(db, ma, ip, 'Đăng nhập sai: không tồn tại hoặc chưa kích hoạt', req);
      return bad('Sai mã nhân viên hoặc mã PIN, mật khẩu.', 401);
    }
    if (nv.lock_until > now) return bad('Nhập sai nhiều lần. Thử lại sau ' + Math.ceil((nv.lock_until - now) / 60e3) + ' phút hoặc nhờ kế toán mở khóa.', 429);
    const useMk = !!(nv.mk && qtOf(nv));
    if (!demo && !useMk && !nv.pin_doi && nv.pin_cap_at && now - nv.pin_cap_at > 48 * 3600e3) {
      await logReject(db, ma, ip, 'Mã PIN tạm đã hết hạn (quá 48 giờ)', req);
      return bad('Mã PIN tạm đã hết hạn sau 48 giờ. Vui lòng liên hệ HR để được cấp lại mã PIN mới.', 401);
    }
    // 13/11: tài khoản có quyền quản trị đăng nhập bằng mật khẩu (không dùng mã PIN nữa)
    const pinVal = useMk ? pin : pin.replace(/\s+/g, '');
    if (!demo && await reserveFail(db, ma) > 5) return bad('Nhập sai nhiều lần. Thử lại sau 15 phút hoặc nhờ kế toán mở khóa.', 429);
    if (useMk ? !await checkPw(pinVal, nv.mk_salt, nv.mk) : await hashPin(pinVal, nv.salt) !== nv.pin) {
      await logReject(db, ma, ip, 'Đăng nhập sai: ' + (useMk ? 'sai mật khẩu' : 'sai PIN'), req);
      if (demo) return bad('Sai mã PIN. Bản thử: mã PIN của mọi tài khoản mẫu là ' + DEMO_PIN + '.', 401);
      await lockIfMax(db, ma, now);
      return bad(useMk ? 'Sai mã nhân viên hoặc mật khẩu. Tài khoản có quyền quản trị đăng nhập bằng mật khẩu, không dùng mã PIN.' : 'Sai mã nhân viên hoặc mã PIN.', 401);
    }
    await db.prepare('UPDATE nv SET fail = 0, lock_until = 0, login_at = ? WHERE ma = ?').bind(now, ma).run();
    await noteDevice(db, req, ma, 'dn');
    return json({ ok: true }, 200, { 'set-cookie': await newSession(db, 'nv', ma, req) });
  }

  if (p === '/api/dang-nhap-ql' && req.method === 'POST') {
    if (demo) return json({ ok: true });
    if (!isSetup) return bad('Chưa cài đặt.', 409);
    if (await checkIpRateLimit(db, ip, now, 15, 600e3, 'Đăng nhập sai%')) return bad('Địa chỉ IP này đã nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.', 429);
    const lock = Number(((await db.prepare("SELECT v FROM cfg WHERE k = 'ql_lock'").first()) || {}).v || 0);
    if (lock > now) return bad('Nhập sai nhiều lần. Thử lại sau ' + Math.ceil((lock - now) / 60e3) + ' phút.', 429);
    if (await reserveQlFail(db) > 5) return bad('Nhập sai nhiều lần. Thử lại sau 15 phút.', 429);
    if (!await checkPw(String(body.pin || ''), cfg.ql_salt, cfg.ql_pin)) {
      await logReject(db, 'quantri', ip, 'Đăng nhập sai: sai mật khẩu quản trị cũ', req);
      await lockQlIfMax(db, now);
      return bad('Mật khẩu quản trị hệ thống chưa đúng.', 401);
    }
    await setCfg(db, { ql_fail: 0, ql_lock: 0 });
    return json({ ok: true }, 200, { 'set-cookie': await newSession(db, 'ql', null, req) });
  }

  if (p === '/api/dang-xuat' && req.method === 'POST') {
    const vai = ['nv', 'ql', 'tram'].includes(body.vai) ? body.vai : 'nv';
    const tok = cookies(req)[COOKIE[vai]];
    if (tok) await db.prepare('DELETE FROM phien WHERE tok = ?').bind(await sha256(tok)).run();
    return json({ ok: true }, 200, { 'set-cookie': setCookie(COOKIE[vai], '', 0) });
  }

  if (p === '/api/qr' && req.method === 'POST') {
    if (await verifyQR(cfg.qr_secret, String(body.t || ''), now)) return json({ ok: true, pass: await makePass(cfg.qr_secret, now), het: now + PASS_MS });
    const s = await session(db, req, 'nv');
    await logReject(db, s ? s.nv.ma : null, ip, 'Quét mã QR đã đổi (quá 30 giây)', req);
    return json({ ok: false, loi: 'Mã QR này đã đổi. Hãy quét mã đang hiện ở trang Mã QR chấm công (mã đổi mỗi 30 giây).' }, 403);
  }

  if (p === '/api/cham' && req.method === 'POST') {
    const s = await session(db, req, 'nv');
    if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const loai = body.loai === 'ra' ? 'ra' : 'vao';
    const offices = await officeIPs(db, cfg, now);
    const wifi = matchOffice(ip, offices);
    const hasQR = !!(body.pass || body.t), qrOk = hasQR && (body.pass ? await verifyPass(cfg.qr_secret, body.pass, now) : await verifyQR(cfg.qr_secret, String(body.t), now));
    let ok, lyDo = '';
    if (cfg.che_do === 'chi_may') ok = false;
    else if (cfg.che_do === 'chi_wifi') ok = wifi;
    else if (cfg.che_do === 'chi_qr') ok = qrOk;
    else ok = wifi || qrOk;
    if (!ok) {
      let logLyDo = '';
      if (cfg.che_do === 'chi_may') {
        lyDo = 'Đơn vị đang dùng chế độ chỉ chấm qua Máy chấm công (vân tay / khuôn mặt).';
        logLyDo = 'Chấm qua App bị chặn: đơn vị chỉ cho chấm qua Máy chấm công';
      } else if (hasQR && !qrOk) {
        lyDo = 'Lượt quét QR không còn hiệu lực (quá 2 phút hoặc mã không đúng). Hãy quét lại mã đang hiện ở trang Mã QR chấm công.';
        logLyDo = 'Mã QR không hợp lệ hoặc đã hết hạn (quá 2 phút)';
      } else if (cfg.che_do === 'chi_qr') {
        lyDo = 'Đơn vị đang dùng chế độ chỉ chấm bằng QR. Hãy quét mã ở trang Mã QR chấm công.';
        logLyDo = 'Chấm Wi-Fi bị chặn: đơn vị đang bật chế độ chỉ quét QR';
      } else if (!offices.some(r => r.hieu_luc)) {
        lyDo = 'Chưa có IP văn phòng. Hãy nhờ quản lý/kế toán thêm IP văn phòng rồi thử lại.';
        logLyDo = 'Chưa khai báo IP Wi-Fi văn phòng hiệu lực (' + ipKind(ip) + ')';
      } else {
        lyDo = 'Không nhận ra mạng Wi-Fi văn phòng (' + ipKind(ip) + '). Hãy bắt Wi-Fi văn phòng' + (cfg.che_do === 'chi_wifi' ? '' : ' hoặc quét Mã QR chấm công đặt ở văn phòng') + '.';
        logLyDo = 'IP Wi-Fi không khớp danh sách văn phòng (' + ipKind(ip) + ')';
      }
      await logReject(db, s.nv.ma, ip, logLyDo, req);
      return json({ ok: false, loi: lyDo, ip: cfg.hien_ip === '1' ? ip : null }, 403);
    }
    const last = await db.prepare('SELECT t, loai FROM cham WHERE ma = ? AND huy = 0 AND t <= ? ORDER BY t DESC LIMIT 1').bind(s.nv.ma, now).first();
    if (last && now - last.t < DUP_MS) return json({ ok: true, trung: true, t: last.t, loai: last.loai, cach: qrOk ? 'qr' : 'wifi' });
    const cach = wifi ? 'wifi' : 'qr';
    await db.prepare('INSERT INTO cham (ma, t, loai, cach, ip, wifi, tb, may) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(s.nv.ma, now, loai, cach, ip, wifi ? 1 : 0, shortUA(req.headers.get('user-agent')), req.may || null).run();
    await noteDevice(db, req, s.nv.ma, 'cham');
    const canh_bao_muon = loai === 'vao' ? await checkLateWarning(db, cfg, s.nv.ma, now, now, demo) : null;
    return json({ ok: true, t: now, loai, cach, canh_bao_muon });
  }

  /* ----- 0.3.1: nhân viên gửi / hủy đơn nghỉ, xác nhận công tháng ----- */
  if (p === '/api/don' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    if (body.huy) { const r = await db.prepare("UPDATE don SET trang_thai = 'Đã hủy', cap_nhat = ? WHERE so = ? AND ma = ? AND trang_thai = 'Chờ duyệt'").bind(now, String(body.huy), s.nv.ma).run(); return r.meta.changes ? json({ ok: true }) : bad('Chỉ hủy được đơn đang chờ duyệt.'); }
    const HS0 = await hsOf(db, s.nv.ma, demo), DHX = (HS0 && HS0.dh) || {}; // 25/11/2026 (1.0.5): thêm loại đơn công ty tự tạo (dh[tên].c = 1)
    const LOAI = ['Nghỉ phép năm', 'Nghỉ việc riêng có lương', 'Nghỉ ốm', 'Nghỉ thai sản', 'Nghỉ không lương', 'Làm việc Online'].concat(Object.keys(DHX).filter(k => DHX[k] && DHX[k].c));
    const loai = LOAI.includes(body.loai) ? body.loai : null, tu = String(body.tu || ''), den = String(body.den || body.tu || ''), ly = String(body.ly_do || '').trim().slice(0, 300), keHoach = String(body.ke_hoach || '').trim().slice(0, 1000);
    if (!loai) return bad('Chọn loại đơn.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tu) || !/^\d{4}-\d{2}-\d{2}$/.test(den) || den < tu) return bad('Chọn ngày nghỉ (đến ngày không trước từ ngày).');
    const buoi = body.buoi === 'S' || body.buoi === 'C' ? body.buoi : ''; if (buoi && den !== tu) return bad('Nghỉ nửa ngày chỉ chọn được khi Từ ngày = Đến ngày.'); // 01/12/2026 1.0.6
    if (den > isoVN(now + 366 * 864e5) || tu < isoVN(now - 62 * 864e5)) return bad('Ngày nghỉ chỉ trong khoảng 2 tháng trước đến 1 năm tới.');
    const trung = (await db.prepare("SELECT so, buoi FROM don WHERE ma = ? AND trang_thai IN ('Chờ duyệt','Đã duyệt') AND tu <= ? AND den >= ?").bind(s.nv.ma, den, tu).all()).results.find(x => !(buoi && x.buoi && x.buoi !== buoi)); // 2 đơn nửa ngày khác buổi cùng ngày: được
    if (trung) return bad('Đã có đơn ' + trung.so + ' trùng ngày.');
    const so = 'DT-' + isoVN(now).replace(/-/g, '').slice(2) + '-' + randHex(2).toUpperCase(), HS = HS0;
    if (HS && HS.dh && HS.dh[loai] && HS.dh[loai].off) return bad('Công ty không áp dụng loại ' + (HS.dh[loai].c ? 'đơn' : 'nghỉ') + ' "' + loai + '". Báo quản lý trực tiếp nếu cần.'); // 20/11/2026: loại nghỉ đã tắt
    let soNgayOnline = null;
    if (loai === 'Làm việc Online') {
      if (!keHoach) return bad('Vui lòng nhập Kế hoạch công việc khi làm Online.');
      if (tu.slice(0, 7) !== den.slice(0, 7)) return bad('Đơn Làm việc Online chỉ xin trong phạm vi 1 tháng.');
      if (tu === den) soNgayOnline = buoi ? 0.5 : 1;
      else {
        const L = HS && HS.lich, T = L && Array.isArray(L.tuan) && L.tuan.length ? L.tuan : [1, 2, 3, 4, 5];
        let cnt = 0; for (let d = tu; d <= den; d = addDaysIso(d, 1)) if ((L && L.sx) || T.includes(isoDowW(d))) cnt++;
        soNgayOnline = cnt || 1;
      }
      if (soNgayOnline > 1) return bad('Mỗi nhân sự chỉ được làm việc Online tối đa 1 ngày trong tháng (tối đa 2 buổi/tháng).');
      const ymOnl = tu.slice(0, 7);
      const daOnl = (await db.prepare("SELECT so_ngay, buoi FROM don WHERE ma = ? AND loai = 'Làm việc Online' AND trang_thai IN ('Chờ duyệt','Đã duyệt') AND substr(tu, 1, 7) = ?").bind(s.nv.ma, ymOnl).all()).results || [];
      const usedOnl = Math.round(daOnl.reduce((sum, r) => sum + (+r.so_ngay || (r.buoi ? 0.5 : 1)), 0) * 100) / 100;
      if (usedOnl + soNgayOnline > 1) return bad('Tháng ' + ymOnl.slice(5) + '/' + ymOnl.slice(0, 4) + ' bạn đã dùng ' + usedOnl + '/1 ngày làm việc Online (tối đa 2 buổi/tháng).');
    }
    { const DH = HS && HS.dh && HS.dh[loai]; // 16/11 11:04 anh: thời hạn gửi đơn nghỉ theo từng loại (Thiết lập chấm công → Đơn xin)
      if (DH && (DH.k === 'truoc' || DH.k === 'bu')) { const ca = await caNgay(db, cfg, HS, s.nv.ma, tu);
        let startMin = ca ? hm2min(ca.vao) : 480;
        if (buoi === 'C') {
          if (ca && ca.nghi_den && hm2min(ca.nghi_den) !== null) {
            startMin = hm2min(ca.nghi_den);
            if (hm2min(ca.vao) !== null && startMin <= hm2min(ca.vao)) startMin += 1440;
          } else if (ca && ca.chieu_vao && hm2min(ca.chieu_vao) !== null) {
            startMin = hm2min(ca.chieu_vao);
            if (hm2min(ca.vao) !== null && startMin <= hm2min(ca.vao)) startMin += 1440;
          } else if (ca && hm2min(ca.vao) !== null && hm2min(ca.ra) !== null) {
            const v0 = hm2min(ca.vao), r0 = hm2min(ca.ra);
            startMin = Math.round((v0 + (r0 <= v0 ? r0 + 1440 : r0)) / 2);
          } else {
            startMin = 780;
          }
        }
        const st0 = Date.UTC(+tu.slice(0, 4), +tu.slice(5, 7) - 1, +tu.slice(8, 10)) - VN + startMin * 60e3, m = Math.max(0, +DH.m || 0), tt = m % 1440 ? (m >= 1440 ? Math.floor(m / 1440) + ' ngày ' : '') + (m % 1440 % 60 ? Math.round(m % 1440 / 6) / 10 + ' giờ' : (m % 1440) / 60 + ' giờ') : m / 1440 + ' ngày';
        if (DH.k === 'truoc' && now > st0 - m * 60e3) return bad('Công ty quy định đơn ' + loai.toLowerCase() + ' phải gửi trước tối thiểu ' + tt + ' (tính đến giờ vào ca' + (buoi === 'C' ? ' chiều' : '') + ' ngày bắt đầu nghỉ). Nghỉ đột xuất: báo quản lý trực tiếp để kế toán nhập đơn.');
        if (DH.k === 'bu' && now > st0 + m * 60e3) return bad('Công ty cho gửi bù đơn ' + loai.toLowerCase() + ' muộn nhất ' + tt + ' sau khi bắt đầu nghỉ' + (buoi === 'C' ? ' (tính từ giờ vào ca chiều)' : '') + '. Đơn này đã quá hạn – báo quản lý trực tiếp để kế toán nhập đơn.'); } }
    const rawCc = Array.isArray(body.cc) ? body.cc : String(body.ban_giao || '').split(/[,;]/);
    const ccMas = [...new Set(rawCc.map(x => String(x || '').trim().toUpperCase()).filter(x => x && x !== s.nv.ma))].slice(0, 20);
    const ccRows = [];
    if (ccMas.length) {
      const phCc = ccMas.map(() => '?').join(',');
      const foundCc = (await db.prepare(`SELECT ma, ten FROM nv WHERE ma IN (${phCc}) AND active = 1`).bind(...ccMas).all()).results || [];
      const byCc = Object.fromEntries(foundCc.map(r => [r.ma, r]));
      for (const m of ccMas) { if (!byCc[m]) return bad('Không tìm thấy người tiếp nhận thông tin: ' + m); ccRows.push(byCc[m]); }
    }
    const bg = ccRows.map(x => x.ma + '|' + x.ten).join(', ');
    const BYd = await hsLite(db, demo), NDD = nguoiDuyet(BYd, s.nv.ma); // 13/11: ghi tên những người được duyệt lúc đơn còn chờ; duyệt xong ghi đè bằng tên người đã duyệt
    await db.prepare("INSERT INTO don (so, ma, loai, tu, den, ly_do, ke_hoach, tao, trang_thai, nguoi_duyet, duyet_ma, ban_giao, nguon, cap_nhat, buoi, so_ngay) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Chờ duyệt', ?, ?, ?, 'Điện thoại', ?, ?, ?)").bind(so, s.nv.ma, loai, tu, den, ly, keHoach || null, now, NDD.length ? NDD.map(x => BYd[x].ten).join(', ') : (HS && HS.ql_ten) || '', NDD[0] || (HS && HS.ql) || null, bg, now, buoi || null, soNgayOnline != null ? soNgayOnline : (buoi ? 0.5 : null)).run();
    if (ccRows.length) await db.batch(ccRows.map(x => db.prepare('INSERT OR IGNORE INTO don_cc (so, ma) VALUES (?, ?)').bind(so, x.ma)));
    const pushDesc = tu.slice(8) + '/' + tu.slice(5, 7) + (den !== tu ? ' – ' + den.slice(8) + '/' + den.slice(5, 7) : '') + (buoi ? ' (buổi ' + (buoi === 'S' ? 'sáng' : 'chiều') + ')' : '') + (keHoach ? ' · KH: ' + keHoach.slice(0, 80) : ly ? ' · ' + ly : '');
    const nddMas = NDD.length ? NDD : (HS && HS.ql ? [HS.ql] : []);
    later(req, pushTo(db, cfg, url.origin, nddMas, { t: s.nv.ten + ' gửi đơn ' + loai.replace(/^đơn\s+/i, '').toLowerCase(), b: pushDesc, u: '/?tab=don', tag: so })); // 16/11: thông báo đẩy
    const ccNotify = ccRows.map(x => x.ma).filter(m => !nddMas.includes(m));
    if (ccNotify.length) later(req, pushTo(db, cfg, url.origin, ccNotify, { t: s.nv.ten + ' gửi đơn ' + loai.replace(/^đơn\s+/i, '').toLowerCase() + ' (cần bạn nắm thông tin)', b: pushDesc, u: '/?tab=don', tag: so + '-cc' }));
    return json({ ok: true, so });
  }
  /* ----- 11/11 15:32: quản lý trực tiếp duyệt đơn trên app · sơ đồ tổ chức · ảnh đại diện · đổi mã PIN ----- */
  if (p === '/api/bao-sai-ngay' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const ngay = String(body.ngay || ''), nd = String(body.noi_dung || '').trim().slice(0, 300);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ngay) || ngay > isoVN(now) || ngay < isoVN(now - 100 * 864e5)) return bad('Ngày không hợp lệ.'); if (!nd) return bad('Ghi rõ sai thế nào để HCNS & Quản lý kiểm tra.');
    if (body.xoa) { await db.prepare('DELETE FROM bao_sai WHERE ma = ? AND ngay = ?').bind(s.nv.ma, ngay).run(); return json({ ok: true }); }
    const HSb = await hsOf(db, s.nv.ma, demo);
    { // 20/11/2026 (anh): giới hạn số ngày nhân viên báo sai / bổ sung công mỗi tháng (Thiết lập chấm công → Quy định tính công); sửa nội dung ngày đã báo không tính thêm lượt
      const mx = HSb && HSb.bs ? +HSb.bs.max || 0 : 0;
      if (mx > 0) { const da = await db.prepare('SELECT COUNT(*) AS n FROM bao_sai WHERE ma = ? AND substr(ngay, 1, 7) = ? AND ngay <> ?').bind(s.nv.ma, ngay.slice(0, 7), ngay).first(); if ((da && +da.n || 0) >= mx) return bad('Công ty cho báo sai, bổ sung công tối đa ' + mx + ' ngày mỗi tháng – tháng ' + ngay.slice(5, 7) + '/' + ngay.slice(0, 4) + ' bạn đã dùng hết. Chấm công đủ hằng ngày; trường hợp đặc biệt báo quản lý hoặc nhân sự để sửa trực tiếp.'); } }
    const BYd = await hsLite(db, demo), NDD = nguoiDuyet(BYd, s.nv.ma);
    const ndNames = NDD.map(x => BYd[x].ten).join(', ') || (HSb && HSb.ql_ten) || '', ndMa = NDD[0] || (HSb && HSb.ql) || null;
    await db.prepare("INSERT INTO bao_sai (ma, ngay, noi_dung, tao, trang_thai, nguoi_duyet, duyet_ma, ngay_duyet, ly_do_tc, cap_nhat) VALUES (?, ?, ?, ?, 'Chờ duyệt', ?, ?, NULL, NULL, ?) ON CONFLICT(ma, ngay) DO UPDATE SET noi_dung = excluded.noi_dung, tao = excluded.tao, trang_thai = 'Chờ duyệt', nguoi_duyet = excluded.nguoi_duyet, duyet_ma = excluded.duyet_ma, ngay_duyet = NULL, ly_do_tc = NULL, cap_nhat = excluded.cap_nhat").bind(s.nv.ma, ngay, nd, now, ndNames, ndMa, now).run();
    const ndPush = NDD.length ? NDD : (HSb && HSb.ql ? [HSb.ql] : []);
    if (ndPush.length) later(req, pushTo(db, cfg, url.origin, ndPush, { t: s.nv.ten + ' báo sai công', b: ngay.slice(8) + '/' + ngay.slice(5, 7) + ' · ' + nd, u: '/?tab=bp', tag: 'BS-' + s.nv.ma + '-' + ngay }));
    return json({ ok: true });
  }
  // 12/11: người mới tự xác nhận "đã làm xong" việc của chính mình trong hành trình hội nhập (bước có người phụ trách = Người mới)
  if (p === '/api/hoi-nhap' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const hn = await hnOfMa(db, s.nv.ma, demo, env), sid = String(body.sid || '').slice(0, 20), step = hn && (hn.steps || []).find(x => x.id === sid && x.moi === 'own');
    if (!step) return bad('Việc này không phải việc bạn tự xác nhận trong hành trình hội nhập.'); if (hn.xong) return bad('Hành trình hội nhập của bạn đã hoàn tất.');
    await db.prepare('INSERT INTO hn_xong (ma, sid, x, at) VALUES (?, ?, ?, ?) ON CONFLICT(ma, sid) DO UPDATE SET x = excluded.x, at = excluded.at').bind(s.nv.ma, sid, body.xong ? 1 : 0, now).run();
    return json({ ok: true, list: (await db.prepare('SELECT sid, x, at FROM hn_xong WHERE ma = ?').bind(s.nv.ma).all()).results });
  }
  // 12/11 16:30: nhân viên học trên app – đánh dấu xong bài, nộp bài kiểm tra (máy chủ chấm trắc nghiệm), xác nhận cuối khóa
  if (p === '/api/hoc' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const dt = await dtOfMa(db, s.nv.ma, demo, env), k = dt && (dt.kh || []).find(x => x.id === String(body.kh || ''));
    if (!k) return bad('Khóa học này không có trong danh sách của bạn.');
    const row = await db.prepare('SELECT du_lieu FROM dt_kq WHERE ma = ? AND kh = ?').bind(s.nv.ma, k.id).first();
    let d = {}; try { d = row ? JSON.parse(row.du_lieu) : {}; } catch (e) { d = {}; }
    d.bai = d.bai || []; d.tests = d.tests || {}; if (!d.bd) d.bd = isoVN(now);
    const loai = String(body.loai || ''), id = String(body.id || '').slice(0, 40); let res = null, dap = null;
    if (loai === 'bai') { const ok = (k.ch || []).some(c => (c.bai || []).some(b => b.id === id)); if (!ok) return bad('Không tìm thấy bài học.'); if (!d.bai.includes(id)) d.bai.push(id); }
    else if (loai === 'kt') {
      const t = (k.tests || []).find(x => x.id === id); if (!t) return bad('Không tìm thấy bài kiểm tra.');
      const cd = k.cd || {}, old = d.tests[id], lanMax = +cd.lan || 0;
      if (old && lanMax && old.lan >= lanMax) return bad('Bạn đã làm đủ ' + lanMax + ' lần cho bài kiểm tra này.');
      const ans = {}; for (const q of t.cau || []) { const a = (body.ans || {})[q.id]; ans[q.id] = q.loai === 'tl' ? String(a || '').slice(0, 3000) : (Array.isArray(a) ? a.map(Number).filter(x => x >= 0 && x < (q.pa || []).length) : []); }
      res = dtScore(t, ans);
      const keep = old && cd.lay !== 'cuoi' && !res.wait && !old.wait && old.pct > res.pct;
      d.tests[id] = keep ? { ...old, lan: old.lan + 1 } : { ans, pct: res.pct, wait: res.wait ? 1 : 0, lan: (old ? old.lan : 0) + 1, at: isoVN(now) };
      if (cd.dapan !== false) { dap = {}; for (const q of t.cau || []) if (q.loai !== 'tl') dap[q.id] = q.dung || []; }
    } else if (loai === 'xn') { d.xn = body.bo ? '' : isoVN(now); }
    else return bad('Thao tác không hợp lệ.');
    if (dtIsDone(k, d)) { d.done = 1; if (!d.xong) d.xong = isoVN(now); }
    await db.prepare('INSERT INTO dt_kq (ma, kh, du_lieu, at) VALUES (?, ?, ?, ?) ON CONFLICT(ma, kh) DO UPDATE SET du_lieu = excluded.du_lieu, at = excluded.at').bind(s.nv.ma, k.id, JSON.stringify(d), now).run();
    return json({ ok: true, kq: d, res, dap });
  }
  if (p === '/api/hoc-dang-ky' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const khId = String(body.kh || '').slice(0, 40);
    const cat = await dtOpenCatalog(db, demo, env), found = cat.find(k => k.id === khId);
    if (!found) return bad('Khóa học này chưa mở tự đăng ký.');
    await db.prepare('INSERT INTO dt_enroll (ma, kh, at) VALUES (?, ?, ?) ON CONFLICT(ma, kh) DO NOTHING').bind(s.nv.ma, khId, now).run();
    return json({ ok: true, kh: dtForApp({ kh: [{ ...found, due: '', kq: null, enrolled: 1 }] }).kh[0] });
  }
  if (p === '/api/hoc-vinh-danh' && req.method === 'GET') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const rows = (await db.prepare('SELECT ma, kh, du_lieu FROM dt_kq').all()).results || [];
    const byMa = {}, lite = await hsLite(db, demo);
    for (const r of rows) {
      let d = null; try { d = JSON.parse(r.du_lieu || '{}'); } catch (e) { continue; }
      const x = byMa[r.ma] = byMa[r.ma] || { ma: r.ma, pts: 0, courses: 0, lessons: 0 };
      x.pts += dtPtsOf(d); x.lessons += (d.bai || []).length; if (d.done) x.courses++;
    }
    const list = Object.values(byMa).filter(x => x.pts > 0).map(x => {
      const info = lite[x.ma] || {};
      return { ...x, ten: info.ten || (demo && demoFind(x.ma) ? demoFind(x.ma).ten : x.ma), pb: info.pb || (demo && demoFind(x.ma) ? demoFind(x.ma).pb : '') };
    }).sort((a, b) => b.pts - a.pts || b.courses - a.courses || b.lessons - a.lessons);
    const idx = list.findIndex(x => x.ma === s.nv.ma);
    const me = idx >= 0 ? { ...list[idx], rank: idx + 1 } : { ma: s.nv.ma, ten: s.nv.ten, pb: (lite[s.nv.ma] || {}).pb || '', pts: 0, courses: 0, lessons: 0, rank: 0 };
    return json({ ok: true, top: list.slice(0, 10), me, total: list.length });
  }
  if (p === '/api/hoc-qa' && req.method === 'GET') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const kh = String(url.searchParams.get('kh') || '').slice(0, 40), bai = String(url.searchParams.get('bai') || '').slice(0, 40);
    if (!kh || !bai) return bad('Thiếu thông tin bài học.');
    const list = (await db.prepare('SELECT id, kh, bai, parent, ma, ten, qt, nd, at FROM dt_qa WHERE kh = ? AND bai = ? ORDER BY at ASC LIMIT 100').bind(kh, bai).all()).results || [];
    return json({ ok: true, list });
  }
  if (p === '/api/hoc-qa' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const kh = String(body.kh || '').slice(0, 40), bai = String(body.bai || '').slice(0, 40);
    const parent = Math.max(0, +body.parent || 0), nd = String(body.nd || '').trim().slice(0, 1000);
    if (!kh || !bai || !nd) return bad('Vui lòng nhập nội dung câu hỏi hoặc bình luận.');
    const isQt = (demo ? !!demoQtOf(s.nv.ma) : !!(s.nv.co_mk && qtOf(s.nv))) ? 1 : 0;
    const r = await db.prepare('INSERT INTO dt_qa (kh, bai, parent, ma, ten, qt, nd, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(kh, bai, parent, s.nv.ma, s.nv.ten, isQt, nd, now).run();
    const id = r && r.meta && r.meta.last_row_id ? r.meta.last_row_id : Date.now();
    return json({ ok: true, item: { id, kh, bai, parent, ma: s.nv.ma, ten: s.nv.ten, qt: isQt, nd, at: now } });
  }
  async function duyetOne(BY, s, so, ok, ly, chuyenHcns) {
    if (so.startsWith('BS-')) {
      const m = /^BS-(.+)-(\d{4}-\d{2}-\d{2})$/.exec(so);
      if (!m) return { ok: false, loi: 'Mã báo sai không hợp lệ.' };
      const b0 = await db.prepare("SELECT ma, ngay, COALESCE(trang_thai, 'Chờ duyệt') AS trang_thai, nguoi_duyet, duyet_ma FROM bao_sai WHERE ma = ? AND ngay = ?").bind(m[1], m[2]).first();
      if (!b0) return { ok: false, loi: 'Không tìm thấy báo sai công này.' };
      if (b0.trang_thai !== 'Chờ duyệt') return { ok: false, loi: 'Báo sai này đã được ' + (b0.nguoi_duyet || 'người khác') + ' xử lý: ' + String(b0.trang_thai).toLowerCase() + '.' };
      if (!duocDuyet(BY, s.nv.ma, b0)) return { ok: false, loi: 'Báo sai này không thuộc quyền duyệt của anh/chị.' };
      const tt = chuyenHcns ? 'Chuyển HCNS' : (ok ? 'Đã duyệt' : 'Từ chối');
      const r = await db.prepare("UPDATE bao_sai SET trang_thai = ?, nguoi_duyet = ?, ngay_duyet = ?, ly_do_tc = ?, cap_nhat = ? WHERE ma = ? AND ngay = ? AND (trang_thai IS NULL OR trang_thai = 'Chờ duyệt')").bind(tt, s.nv.ten, isoVN(now), ly || null, now, b0.ma, b0.ngay).run();
      if (!r.meta.changes) return { ok: false, loi: 'Báo sai này vừa được người khác xử lý.' };
      const msgT = chuyenHcns ? 'đã chuyển HCNS rà soát' : (ok ? 'đã được duyệt' : 'bị từ chối');
      later(req, pushTo(db, cfg, url.origin, [b0.ma], { t: 'Báo sai công ' + b0.ngay.slice(8) + '/' + b0.ngay.slice(5, 7) + ' ' + msgT, b: s.nv.ten + (ly ? ': ' + ly : ''), u: '/?tab=cong', tag: so }));
      return { ok: true };
    }
    if (/^(LT|DC|TU|MS)-/.test(so)) {
      const g0 = await db.prepare('SELECT so, kieu, ma, ngay, ma_doi, duyet_ma, trang_thai, nguoi_duyet FROM don_khac WHERE so = ?').bind(so).first();
      if (!g0) return { ok: false, loi: 'Không tìm thấy đơn này.' };
      if (g0.trang_thai !== 'Chờ duyệt') return { ok: false, loi: 'Đơn này đã được ' + (g0.nguoi_duyet || 'người khác') + ' xử lý: ' + String(g0.trang_thai).toLowerCase() + '.' };
      if (!duocDuyet(BY, s.nv.ma, g0)) return { ok: false, loi: 'Đơn này không thuộc quyền duyệt của anh/chị.' };
      const o = await dkSet(db, so, ok ? 'Đã duyệt' : 'Từ chối', s.nv.ten, isoVN(now), ly, now, true);
      if (!o || o.chua) return { ok: false, loi: 'Đơn này vừa được người khác xử lý.' };
      later(req, pushTo(db, cfg, url.origin, [g0.ma].concat(g0.ma_doi ? [g0.ma_doi] : []), { t: dkTen(g0.kieu) + ' ' + (ok ? 'đã được duyệt' : 'bị từ chối'), b: g0.ngay.slice(8) + '/' + g0.ngay.slice(5, 7) + ' · ' + s.nv.ten + (ok ? '' : ': ' + ly), u: '/?tab=don', tag: so }));
      await db.prepare('UPDATE ' + donBang(so) + ' SET duyet_boi = ? WHERE so = ?').bind(s.nv.ma, so).run();
      return { ok: true };
    }
    if (so.startsWith('GT-')) {
      const g0 = await db.prepare('SELECT so, ma, ngay, duyet_ma, trang_thai, nguoi_duyet FROM giai_trinh WHERE so = ?').bind(so).first();
      if (!g0) return { ok: false, loi: 'Không tìm thấy giải trình này.' };
      if (g0.trang_thai !== 'Chờ duyệt') return { ok: false, loi: 'Giải trình này đã được ' + (g0.nguoi_duyet || 'người khác') + ' xử lý: ' + String(g0.trang_thai).toLowerCase() + '.' };
      if (!duocDuyet(BY, s.nv.ma, g0)) return { ok: false, loi: 'Giải trình này không thuộc quyền duyệt của anh/chị.' };
      const o = await gtSet(db, so, ok ? 'Đã duyệt' : 'Từ chối', s.nv.ten, isoVN(now), ly, now, true);
      if (!o || o.chua) return { ok: false, loi: 'Giải trình này vừa được người khác xử lý.' };
      later(req, pushTo(db, cfg, url.origin, [g0.ma], { t: 'Giải trình quên chấm ' + (ok ? 'đã được duyệt' : 'bị từ chối'), b: g0.ngay.slice(8) + '/' + g0.ngay.slice(5, 7) + ' · ' + s.nv.ten + (ok ? ' · giờ đã vào bảng công' : ': ' + ly), u: '/?tab=don', tag: so }));
      await db.prepare('UPDATE ' + donBang(so) + ' SET duyet_boi = ? WHERE so = ?').bind(s.nv.ma, so).run();
      return { ok: true };
    }
    if (so.startsWith('XM-')) {
      const x0 = await db.prepare('SELECT so, ma, ngay, kieu, duyet_ma, trang_thai, nguoi_duyet FROM xin_muon WHERE so = ?').bind(so).first();
      if (!x0) return { ok: false, loi: 'Không tìm thấy đơn này.' };
      if (x0.trang_thai !== 'Chờ duyệt') return { ok: false, loi: 'Đơn này đã được ' + (x0.nguoi_duyet || 'người khác') + ' xử lý: ' + String(x0.trang_thai).toLowerCase() + '.' };
      if (!duocDuyet(BY, s.nv.ma, x0)) return { ok: false, loi: 'Đơn này không thuộc quyền duyệt của anh/chị.' };
      const r = await db.prepare("UPDATE xin_muon SET trang_thai = ?, nguoi_duyet = ?, ngay_duyet = ?, ly_do_tc = ?, cap_nhat = ? WHERE so = ? AND trang_thai = 'Chờ duyệt'").bind(ok ? 'Đã duyệt' : 'Từ chối', s.nv.ten, isoVN(now), ok ? null : ly, now, so).run();
      if (!r.meta.changes) return { ok: false, loi: 'Đơn này vừa được người khác xử lý.' };
      later(req, pushTo(db, cfg, url.origin, [x0.ma], { t: 'Đơn xin ' + (x0.kieu === 'muon' ? 'đi muộn' : 'về sớm') + ' ' + (ok ? 'đã được duyệt' : 'bị từ chối'), b: x0.ngay.slice(8) + '/' + x0.ngay.slice(5, 7) + ' · ' + s.nv.ten + (ok ? '' : ': ' + ly), u: '/?tab=don', tag: so }));
      await db.prepare('UPDATE ' + donBang(so) + ' SET duyet_boi = ? WHERE so = ?').bind(s.nv.ma, so).run();
      return { ok: true };
    }
    const d0 = await db.prepare('SELECT d.so, d.ma, d.duyet_ma, d.trang_thai, d.nguoi_duyet, d.loai, d.tu, d.den, d.buoi, n.ten AS gui_ten FROM don d LEFT JOIN nv n ON n.ma = d.ma WHERE d.so = ?').bind(so).first();
    if (!d0) return { ok: false, loi: 'Không tìm thấy đơn này.' };
    if (d0.trang_thai !== 'Chờ duyệt') return { ok: false, loi: 'Đơn này đã được ' + (d0.nguoi_duyet || 'người khác') + ' xử lý: ' + String(d0.trang_thai).toLowerCase() + '.' };
    if (!duocDuyet(BY, s.nv.ma, d0)) return { ok: false, loi: 'Đơn này không thuộc quyền duyệt của anh/chị.' };
    const r = await db.prepare("UPDATE don SET trang_thai = ?, nguoi_duyet = ?, ngay_duyet = ?, ly_do_tc = ?, cap_nhat = ? WHERE so = ? AND trang_thai = 'Chờ duyệt'").bind(ok ? 'Đã duyệt' : 'Từ chối', s.nv.ten, isoVN(now), ok ? null : ly, now, so).run();
    if (!r.meta.changes) return { ok: false, loi: 'Đơn này vừa được người khác xử lý.' };
    await db.prepare('UPDATE don SET duyet_boi = ? WHERE so = ?').bind(s.nv.ma, so).run();
    const ttlD = 'Đơn ' + String(d0.loai || 'nghỉ').replace(/^đơn\s+/i, '').toLowerCase() + ' ' + (ok ? 'đã được duyệt' : 'bị từ chối');
    const bodyD = String(d0.tu || '').slice(8) + '/' + String(d0.tu || '').slice(5, 7) + (d0.den && d0.den !== d0.tu ? ' – ' + String(d0.den).slice(8) + '/' + String(d0.den).slice(5, 7) : '') + (d0.buoi ? ' (buổi ' + (d0.buoi === 'S' ? 'sáng' : 'chiều') + ')' : '') + ' · ' + s.nv.ten + (ok ? '' : ': ' + ly);
    later(req, pushTo(db, cfg, url.origin, [d0.ma], { t: ttlD, b: bodyD, u: '/?tab=don', tag: so }));
    const ccList = ((await db.prepare('SELECT ma FROM don_cc WHERE so = ?').bind(so).all()).results || []).map(x => x.ma).filter(m => m && m !== d0.ma && m !== s.nv.ma);
    if (ccList.length) later(req, pushTo(db, cfg, url.origin, ccList, { t: ttlD + ' (' + (d0.gui_ten || d0.ma) + ')', b: bodyD, u: '/?tab=don', tag: so + '-cc' }));
    if (ok) later(req, baoBanGiao(db, cfg, url.origin, so));
    return { ok: true };
  }
  if (p === '/api/don-xu-ly') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const ym = String(url.searchParams.get('ym') || isoVN(now).slice(0, 7)); if (!/^\d{4}-\d{2}$/.test(ym)) return bad('Tháng không hợp lệ.');
    const AN = await anSet(db, s.nv.ma), L = (await donXuLy(db, await hsLite(db, demo), s.nv.ma, ym)).filter(x => !AN.has(x.so));
    return json({ ok: true, ym, n: L.length, list: L.slice(0, 500).map(({ cn, ...x }) => x) });
  }
  if (p === '/api/duyet-don' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const so = String(body.so || ''), chuyenHcns = !!body.chuyen_hcns, ok = chuyenHcns ? true : !!body.dong_y, ly = String(body.ly_do || '').trim().slice(0, 300);
    if (!ok && !chuyenHcns && !ly) return bad('Ghi lý do từ chối để nhân viên biết.');
    const BY = await hsLite(db, demo);
    const rs = await duyetOne(BY, s, so, ok, ly, chuyenHcns);
    return rs.ok ? json({ ok: true, nguoi: s.nv.ten }) : bad(rs.loi);
  }
  if (p === '/api/duyet-hang-loat' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const sos = Array.isArray(body.sos) ? [...new Set(body.sos.map(x => String(x || '').trim()).filter(Boolean))].slice(0, 200) : [];
    const ok = !!body.dong_y, ly = String(body.ly_do || '').trim().slice(0, 300);
    if (!sos.length) return bad('Chưa chọn đơn nào.');
    if (!ok && !ly) return bad('Ghi lý do từ chối để nhân viên biết.');
    const BY = await hsLite(db, demo);
    let done = 0, skip = 0; const errs = [];
    for (const so of sos) {
      const rs = await duyetOne(BY, s, so, ok, ly);
      if (rs.ok) done++; else { skip++; if (errs.length < 3) errs.push(so + ': ' + rs.loi); }
    }
    if (!done) return bad(errs[0] || 'Không duyệt được đơn nào.');
    return json({ ok: true, done, skip, errs, nguoi: s.nv.ten });
  }
  /* 10/12/2026 (1.0.11 – anh Tuấn): TRƯỞNG BỘ PHẬN XẾP CA TRÊN ỨNG DỤNG NHÂN VIÊN.
     Ai được: trưởng bộ phận (hồ sơ truong) hoặc tài khoản có quyền "Xếp ca làm" (xc) – trừ khi vai trò bị bỏ tích xc hoặc công ty tắt ở Xếp ca làm → Thiết lập cách thức xếp ca.
     Người được xếp: những người trong "Bộ phận của tôi" (mình duyệt đơn / xem) thuộc khối sản xuất, vận hành. Ghi vào lịch xếp ca (dữ liệu công ty trên máy chủ) như trưởng bộ phận xếp ở phần mềm;
     kỳ đã khóa không sửa; nhân sự khóa lịch và thông báo tới app như cũ. */
  if (p === '/api/xep-ca') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    if (demo) return json({ ok: true, xc: 0, ly: 'Bản dùng thử chưa lưu dữ liệu phần mềm quản trị trên máy chủ – xếp ca trên app dùng được ở bản đầy đủ.' });
    const me = s.nv.ma, BY = await hsLite(db, demo), act = {}; (await db.prepare('SELECT ma FROM nv WHERE active = 1').all()).results.forEach(x => { act[x.ma] = 1; });
    const tv = Object.keys(BY).filter(k => act[k] && !/thai sản|nghỉ việc/i.test(String(BY[k].tt || '')) && (nguoiDuyet(BY, k).includes(me) || (BY[k].xem || []).includes(me)));
    const A = await xcAllow(db, BY, me, tv, demo); if (!A.ok) return json({ ok: true, xc: 0, ly: A.ly });
    const uid = ((await db.prepare("SELECT json_extract(du_lieu,'$.uid') uid FROM ho_so WHERE ma = ?").bind(me).first()) || {}).uid;
    const k = await xcUnitOf(db, me, uid, A.ppl); if (!k) return json({ ok: true, xc: 0, ly: 'Chưa có dữ liệu phần mềm quản trị trên máy chủ – nhờ nhân sự mở phần mềm một lần.' });
    const L0 = await xcLoad(db, k); if (L0.loi) return bad(L0.loi, L0.st); const L = xcLich(L0.u);
    if (L.cfg && +L.cfg.tbpApp === 0) return json({ ok: true, xc: 0, ly: 'Công ty chưa bật trưởng bộ phận xếp ca trên app.' });
    const orig = {}; ((L0.u.data && L0.u.data.NV) || []).forEach(e => { orig[String(e['Mã NV'] || '').toUpperCase()] = String(e['Mã NV']); });
    const mas = A.ppl.filter(m => orig[m]), ok = {}; mas.forEach(m => { ok[orig[m]] = 1; });
    const U = { ma: me, ten: s.nv.ten || me };
    if (req.method === 'POST') {
      const items = (Array.isArray(body.items) ? body.items : []).slice(0, 400).map(x => ({ id: orig[String((x && x.id) || '').toUpperCase()] || '', iso: x && x.iso, nw: x && x.nw }));
      const LC = A.LC; for (const x of items) { if (x.nw && !lichCodeOk(LC, x.nw)) return bad('Ca hoặc ký hiệu "' + x.nw + '" không có trong danh mục.'); }
      const R = await xcSave(db, k, L0, U, ok, items, null, true, 'trưởng bộ phận xếp ca trên app', now); return R.loi ? bad(R.loi, R.st || 400) : json(R);
    }
    const tu = ISO_RE.test(String(url.searchParams.get('tu') || '')) ? String(url.searchParams.get('tu')) : isoVN(now), a = addDaysIso(tu, -7), b = addDaysIso(tu, 13), d = {}, khoa = [];
    mas.forEach(m => { const M = L.d[orig[m]] || {}, o = {}; Object.keys(M).forEach(iso => { if (iso >= a && iso <= b) o[iso] = M[iso]; }); d[m] = o; });
    for (let x = a; x <= b; x = addDaysIso(x, 1)) if (xcLocked(L, x)) khoa.push(x);
    return json({ ok: true, xc: 1, ca: A.LC.ca, kh: A.LC.kh, ds: mas.map(m => ({ ma: m, ten: BY[m].ten, pb: BY[m].pb, cd: BY[m].cd })).sort((x, y) => (x.pb || '').localeCompare(y.pb || '', 'vi') || x.ten.localeCompare(y.ten, 'vi')), d, khoa, hom_nay: isoVN(now) });
  }
  if (p === '/api/bo-phan') { // 13/11: Bộ phận của tôi – những người mình có quyền duyệt đơn: hôm nay ai đi làm / nghỉ / chưa chấm, đơn, bảng công tháng (chỉ xem)
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const BY = await hsLite(db, demo), me = s.nv.ma, act = {}; (await db.prepare('SELECT ma FROM nv WHERE active = 1').all()).results.forEach(x => { act[x.ma] = 1; });
    const today = isoVN(now), don_ym = String(url.searchParams.get('don_ym') || '30d');
    const isTsHs = k => /thai sản|nghỉ việc/i.test(String((BY[k] && BY[k].tt) || ''));
    const isFutHs = k => /sắp vào làm/i.test(String((BY[k] && BY[k].tt) || '')) || !!(BY[k] && BY[k].vao && BY[k].vao > today);
    const tv = Object.keys(BY).filter(k => act[k] && (nguoiDuyet(BY, k).includes(me) || (BY[k].xem || []).includes(me))).sort((a, b) => ((isTsHs(a) || isFutHs(a) ? 1 : 0) - (isTsHs(b) || isFutHs(b) ? 1 : 0)) || (BY[a].pb || '').localeCompare(BY[b].pb || '', 'vi') || (BY[b].truong - BY[a].truong) || BY[a].ten.localeCompare(BY[b].ten, 'vi')).slice(0, 80); // 1.0.9: trưởng phòng cấp trên xem cả phòng con · 05/12/2026 1.0.10: sửa chú thích chèn giữa dòng làm mất sắp xếp + giới hạn 80 người (ưu tiên người đang làm việc trước)
    const curYm = today.slice(0, 7), don_yms = [];
    { let cy = +curYm.slice(0, 4), cm = +curYm.slice(5, 7); for (let i = 0; i < 6; i++) { don_yms.push(cy + '-' + String(cm).padStart(2, '0')); cm--; if (cm < 1) { cm = 12; cy--; } } }
    const isYm = /^\d{4}-\d{2}$/.test(don_ym), ccYm = isYm ? don_ym : curYm;
    if (!tv.length) return json({ ok: true, ds: [], don_cho: [], don_xong: [], cong: null, don_ym, don_yms, cc_ym: ccYm, chuyen_can: [] });
    const ph = tv.map(() => '?').join(','), d0 = vnDayStart(now), pun = {}, nghi = {}, nghiCho = {}, av = {};
    (await db.prepare(`SELECT ma, t, loai FROM cham WHERE (huy IS NULL OR huy = 0) AND t >= ? AND t < ? AND ma IN (${ph}) ORDER BY t`).bind(d0, d0 + 864e5, ...tv).all()).results.forEach(r => { const x = pun[r.ma] = pun[r.ma] || {}; if (!x._firstT) { x._firstT = r.t; x.vao = vnHM(r.t); } else if (r.t - x._firstT >= 15 * 60e3) { x.ra = vnHM(r.t); } });
    (await db.prepare(`SELECT ma, loai, trang_thai FROM don WHERE trang_thai IN ('Đã duyệt','Chờ duyệt') AND tu <= ? AND den >= ? AND ma IN (${ph})`).bind(today, today, ...tv).all()).results.forEach(r => { if (r.trang_thai === 'Đã duyệt') nghi[r.ma] = r.loai; else if (!nghiCho[r.ma]) nghiCho[r.ma] = r.loai; });
    if (demo) tv.forEach(ma => { const e = demoFind(ma); if (e && !pun[ma] && !nghi[ma]) { const sy = demoSynDay(e, today), hm = v => String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); if (sy && now >= dayT(today, sy.vao)) pun[ma] = { vao: hm(sy.vao), ra: now >= dayT(today, sy.ra) ? hm(sy.ra) : '' }; } }); // bản thử: giờ vào/ra mẫu của hôm nay theo đúng công thức dữ liệu mẫu
    if (demo) tv.forEach(ma => { const e = demoFind(ma); if (e && !nghi[ma]) { const d = (e.don || []).find(x => x.trang_thai === 'Đã duyệt' && x.tu <= today && today <= x.den); if (d) nghi[ma] = d.loai; } });
    (await db.prepare(`SELECT ma, at FROM anh WHERE ma IN (${ph})`).bind(...tv).all()).results.forEach(x => { av[x.ma] = x.at; });
    const cho = (await donThem(db, await donChoDuyet(db, BY, me), demo)).concat(await xmChoDuyet(db, BY, me), await gtChoDuyet(db, BY, me), await dkChoDuyet(db, BY, me), await bsChoDuyet(db, BY, me)), choMa = {}; cho.forEach(d => { choMa[d.ma] = 1; });
    const duyetVal = isYm ? don_ym : isoVN(now - 30 * 864e5);
    const duyetCond = a => isYm ? `substr(${a}.ngay_duyet, 1, 7) = ?` : `${a}.ngay_duyet >= ?`;
    const ccStart = ccYm + '-01', ccEnd = ccYm + '-31';
    const ccFrom = Date.UTC(+ccYm.slice(0, 4), +ccYm.slice(5, 7) - 1, 1) - VN;
    const ccTo = Date.UTC(+ccYm.slice(0, 4), +ccYm.slice(5, 7), 1) - VN;
    const [rDon, rXm, rGt, rDk, rBs, cDon, cXm, cGt, cDk, cCong, cCham, cHs, cLich] = await Promise.all([
      db.prepare(`SELECT d.so, d.ma, n.ten, d.loai, d.tu, d.den, d.buoi, d.so_ngay, d.ly_do, d.ke_hoach, d.ban_giao, d.tao, d.trang_thai, d.nguoi_duyet, d.ngay_duyet, d.ly_do_tc, d.cap_nhat FROM don d LEFT JOIN nv n ON n.ma = d.ma WHERE d.trang_thai IN ('Đã duyệt','Từ chối') AND ${duyetCond('d')} AND d.ma IN (${ph}) ORDER BY d.cap_nhat DESC LIMIT 200`).bind(duyetVal, ...tv).all(),
      db.prepare(`SELECT x.so, x.ma, n.ten, x.ngay, x.kieu, x.gio, x.phut, x.ly_do, x.tao, x.trang_thai, x.nguoi_duyet, x.ngay_duyet, x.ly_do_tc, x.cap_nhat FROM xin_muon x LEFT JOIN nv n ON n.ma = x.ma WHERE x.trang_thai IN ('Đã duyệt','Từ chối') AND ${duyetCond('x')} AND x.ma IN (${ph}) ORDER BY x.cap_nhat DESC LIMIT 200`).bind(duyetVal, ...tv).all(),
      db.prepare(`SELECT g.so, g.ma, n.ten, g.ngay, g.vao, g.ra, g.ly_do, g.anh, g.tao, g.trang_thai, g.nguoi_duyet, g.ngay_duyet, g.ly_do_tc, g.cap_nhat FROM giai_trinh g LEFT JOIN nv n ON n.ma = g.ma WHERE g.trang_thai IN ('Đã duyệt','Từ chối') AND ${duyetCond('g')} AND g.ma IN (${ph}) ORDER BY g.cap_nhat DESC LIMIT 200`).bind(duyetVal, ...tv).all(),
      db.prepare(`SELECT k.so, k.ma, n.ten, k.kieu, k.ngay, k.tu, k.den, k.gio, k.ca_cu, k.ca_moi, k.ma_doi, k.ly_do, k.tao, k.trang_thai, k.nguoi_duyet, k.ngay_duyet, k.ly_do_tc, k.cap_nhat FROM don_khac k LEFT JOIN nv n ON n.ma = k.ma WHERE k.trang_thai IN ('Đã duyệt','Từ chối') AND ${duyetCond('k')} AND k.ma IN (${ph}) ORDER BY k.cap_nhat DESC LIMIT 200`).bind(duyetVal, ...tv).all(),
      db.prepare(`SELECT b.ma, n.ten, b.ngay, b.noi_dung, b.tao, b.trang_thai, b.nguoi_duyet, b.ngay_duyet, b.ly_do_tc, b.cap_nhat FROM bao_sai b LEFT JOIN nv n ON n.ma = b.ma WHERE b.trang_thai IN ('Đã duyệt','Từ chối','Chuyển HCNS') AND ${duyetCond('b')} AND b.ma IN (${ph}) ORDER BY b.cap_nhat DESC LIMIT 200`).bind(duyetVal, ...tv).all(),
      db.prepare(`SELECT ma, tu, den, buoi, so_ngay, trang_thai FROM don WHERE trang_thai IN ('Đã duyệt','Từ chối') AND tu <= ? AND den >= ? AND ma IN (${ph})`).bind(ccEnd, ccStart, ...tv).all(),
      db.prepare(`SELECT ma, trang_thai FROM xin_muon WHERE trang_thai IN ('Đã duyệt','Từ chối') AND substr(ngay, 1, 7) = ? AND ma IN (${ph})`).bind(ccYm, ...tv).all(),
      db.prepare(`SELECT ma, trang_thai FROM giai_trinh WHERE trang_thai IN ('Đã duyệt','Từ chối') AND substr(ngay, 1, 7) = ? AND ma IN (${ph})`).bind(ccYm, ...tv).all(),
      db.prepare(`SELECT ma, trang_thai FROM don_khac WHERE trang_thai IN ('Đã duyệt','Từ chối') AND substr(ngay, 1, 7) = ? AND ma IN (${ph})`).bind(ccYm, ...tv).all(),
      db.prepare(`SELECT ma, du_lieu FROM cong WHERE ym = ? AND ma IN (${ph})`).bind(ccYm, ...tv).all(),
      db.prepare(`SELECT ma, t FROM cham WHERE (huy IS NULL OR huy = 0) AND t >= ? AND t < ? AND ma IN (${ph}) ORDER BY t`).bind(ccFrom, ccTo, ...tv).all(),
      db.prepare(`SELECT ma, du_lieu FROM ho_so WHERE ma IN (${ph})`).bind(...tv).all(),
      db.prepare(`SELECT ma, ngay, ca FROM lich WHERE ngay >= ? AND ngay <= ? AND ma IN (${ph})`).bind(ccStart, ccEnd, ...tv).all()
    ]);
    const xongAll = [
      ...rDon.results.map(d => ({ kind: 'nghi', so: d.so, ma: d.ma, ten: d.ten || (BY[d.ma] || {}).ten || '', pb: (BY[d.ma] || {}).pb || '', loai: d.loai || '', tu: d.tu || '', den: d.den || '', ngay: d.tu || '', buoi: d.buoi || '', so_ngay: d.so_ngay != null ? d.so_ngay : null, kieu: '', gio: null, phut: null, vao: '', ra: '', ca_cu: '', ca_moi: '', ma_doi: '', ten_doi: '', anh: 0, ly_do: d.ly_do || '', ke_hoach: d.ke_hoach || '', ban_giao: d.ban_giao || '', tao: d.tao || 0, trang_thai: d.trang_thai, nguoi_duyet: d.nguoi_duyet || '', ngay_duyet: d.ngay_duyet || '', ly_do_tc: d.ly_do_tc || '', cap_nhat: d.cap_nhat || 0 })),
      ...rXm.results.map(x => ({ kind: 'xm', so: x.so, ma: x.ma, ten: x.ten || (BY[x.ma] || {}).ten || '', pb: (BY[x.ma] || {}).pb || '', loai: x.kieu === 'som' ? 'Xin về sớm' : 'Xin đi muộn', tu: x.ngay || '', den: x.ngay || '', ngay: x.ngay || '', buoi: '', so_ngay: null, kieu: x.kieu || '', gio: x.gio || null, phut: x.phut != null ? x.phut : null, vao: '', ra: '', ca_cu: '', ca_moi: '', ma_doi: '', ten_doi: '', anh: 0, ly_do: x.ly_do || '', ke_hoach: '', ban_giao: '', tao: x.tao || 0, trang_thai: x.trang_thai, nguoi_duyet: x.nguoi_duyet || '', ngay_duyet: x.ngay_duyet || '', ly_do_tc: x.ly_do_tc || '', cap_nhat: x.cap_nhat || 0 })),
      ...rGt.results.map(g => ({ kind: 'gt', so: g.so, ma: g.ma, ten: g.ten || (BY[g.ma] || {}).ten || '', pb: (BY[g.ma] || {}).pb || '', loai: 'Giải trình quên chấm', tu: g.ngay || '', den: g.ngay || '', ngay: g.ngay || '', buoi: '', so_ngay: null, kieu: '', gio: null, phut: null, vao: g.vao || '', ra: g.ra || '', ca_cu: '', ca_moi: '', ma_doi: '', ten_doi: '', anh: g.anh || 0, ly_do: g.ly_do || '', ke_hoach: '', ban_giao: '', tao: g.tao || 0, trang_thai: g.trang_thai, nguoi_duyet: g.nguoi_duyet || '', ngay_duyet: g.ngay_duyet || '', ly_do_tc: g.ly_do_tc || '', cap_nhat: g.cap_nhat || 0 })),
      ...rDk.results.map(k => ({ kind: 'dk', so: k.so, ma: k.ma, ten: k.ten || (BY[k.ma] || {}).ten || '', pb: (BY[k.ma] || {}).pb || '', loai: dkTen(k.kieu), tu: k.tu || k.ngay || '', den: k.den || k.ngay || '', ngay: k.ngay || '', buoi: '', so_ngay: null, kieu: k.kieu || '', gio: k.gio != null ? k.gio : null, phut: null, vao: '', ra: '', ca_cu: k.ca_cu || '', ca_moi: k.ca_moi || '', ma_doi: k.ma_doi || '', ten_doi: k.ma_doi ? ((BY[k.ma_doi] || {}).ten || k.ma_doi) : '', anh: 0, ly_do: k.ly_do || '', ke_hoach: '', ban_giao: '', tao: k.tao || 0, trang_thai: k.trang_thai, nguoi_duyet: k.nguoi_duyet || '', ngay_duyet: k.ngay_duyet || '', ly_do_tc: k.ly_do_tc || '', cap_nhat: k.cap_nhat || 0 })),
      ...rBs.results.map(b => ({ kind: 'bs', bs: 1, so: 'BS-' + b.ma + '-' + b.ngay, ma: b.ma, ten: b.ten || (BY[b.ma] || {}).ten || '', pb: (BY[b.ma] || {}).pb || '', loai: 'Báo sai công', tu: b.ngay || '', den: b.ngay || '', ngay: b.ngay || '', buoi: '', so_ngay: null, kieu: '', gio: null, phut: null, vao: '', ra: '', ca_cu: '', ca_moi: '', ma_doi: '', ten_doi: '', anh: 0, ly_do: b.noi_dung || '', ke_hoach: '', ban_giao: '', tao: b.tao || 0, trang_thai: b.trang_thai, nguoi_duyet: b.nguoi_duyet || '', ngay_duyet: b.ngay_duyet || '', ly_do_tc: b.ly_do_tc || '', cap_nhat: b.cap_nhat || 0 }))
    ].sort((a, b) => (b.cap_nhat || 0) - (a.cap_nhat || 0));
    const ccMap = {}; tv.forEach(ma => { ccMap[ma] = { ma, ten: BY[ma].ten, pb: BY[ma].pb || '', nghi_ngay: 0, nghi_don: 0, xm_duyet: 0, gt_duyet: 0, dk_duyet: 0, tu_choi: 0, di_muon: 0, di_muon_phut: 0 }; });
    cDon.results.forEach(r => { const c = ccMap[r.ma]; if (!c) return; if (r.trang_thai === 'Từ chối') { c.tu_choi++; return; } c.nghi_don++; const sn = +r.so_ngay > 0 ? +r.so_ngay : (r.buoi ? 0.5 : Math.max(1, Math.round((dayT(r.den || r.tu, 0) - dayT(r.tu, 0)) / 864e5) + 1)); c.nghi_ngay = Math.round((c.nghi_ngay + sn) * 100) / 100; });
    cXm.results.forEach(r => { const c = ccMap[r.ma]; if (!c) return; if (r.trang_thai === 'Từ chối') c.tu_choi++; else c.xm_duyet++; });
    cGt.results.forEach(r => { const c = ccMap[r.ma]; if (!c) return; if (r.trang_thai === 'Từ chối') c.tu_choi++; else c.gt_duyet++; });
    cDk.results.forEach(r => { const c = ccMap[r.ma]; if (!c) return; if (r.trang_thai === 'Từ chối') c.tu_choi++; else c.dk_duyet++; });
    // Thống kê số lần đi muộn & phút muộn thực tế trong tháng ccYm (ưu tiên bảng công ct; nếu chưa đồng bộ bảng công thì tính từ dữ liệu chấm công)
    const congCtByMa = {};
    cCong.results.forEach(r => { try { const d = JSON.parse(r.du_lieu || '{}'); if (d && d.ct && Object.keys(d.ct).length) congCtByMa[r.ma] = d.ct; } catch (e) {} });
    const hsByMa = {}; cHs.results.forEach(r => { try { hsByMa[r.ma] = JSON.parse(r.du_lieu || '{}'); } catch (e) {} });
    const lichByMa = {}; cLich.results.forEach(r => { (lichByMa[r.ma] = lichByMa[r.ma] || {})[r.ngay] = r.ca; });
    const firstByMaDay = {};
    cCham.results.forEach(r => { const d = isoVN(r.t); const m = firstByMaDay[r.ma] = firstByMaDay[r.ma] || {}; if (!m[d] || r.t < m[d]) m[d] = r.t; });
    const LC0 = lichCfg(cfg), tol0 = Math.max(0, Number(larkGetCfg(cfg).tol) || 0);
    const donLeaveByMa = {};
    cDon.results.forEach(r => { if (r.trang_thai === 'Đã duyệt' && (!r.buoi || r.buoi === 'S')) (donLeaveByMa[r.ma] = donLeaveByMa[r.ma] || []).push(r); });
    tv.forEach(ma => {
      const c = ccMap[ma], ct = congCtByMa[ma];
      if (ct) {
        Object.keys(ct).forEach(dd => { const v = ct[dd]; if (v && +v[2] > 0) { c.di_muon++; c.di_muon_phut += Math.round(+v[2] || 0); } });
        return;
      }
      const punD = firstByMaDay[ma]; if (!punD) return;
      const HS = hsByMa[ma], le = new Set(((HS && HS.le) || []).map(x => x.d)), lvs = donLeaveByMa[ma] || [];
      const isSx = LC0 && (LC0.sx || []).includes(ma), lMap = lichByMa[ma] || {};
      Object.keys(punD).forEach(d => {
        if (d > today || le.has(d) || lvs.some(x => x.tu <= d && d <= x.den)) return;
        let vaoStr = null;
        if (isSx) {
          const caId = lMap[d]; if (!caId || caId === 'N') return;
          const ps = String(caId).split('+').map(k => (LC0.ca || []).find(x => x.id === k)).filter(Boolean);
          if (ps.length && ps[0].vao) vaoStr = ps[0].vao;
        } else {
          const L = HS && HS.lich, ca = L && L.ca;
          if (ca && ca.vao) {
            const dw = isoDowW(d);
            if ((!Array.isArray(L.tuan) || !L.tuan.length || L.tuan.includes(dw)) && (!Array.isArray(L.ct) || !L.ct.includes(dw) || !L.moc || (((Math.round((isoMonW(d) - isoMonW(L.moc)) / 604800000) % 2) + 2) % 2 === 0))) {
              vaoStr = (ca.ngay && ca.ngay[dw]) ? ca.ngay[dw].vao : ca.vao;
            }
          }
        }
        const vi = vaoStr ? hm2min(vaoStr) : null;
        if (vi === null) return;
        const q = vnParts(punD[d]), late = (+q.h * 60 + +q.mi) - vi;
        if (late > tol0) { c.di_muon++; c.di_muon_phut += late; }
      });
    });
    const chuyen_can = tv.map(ma => ccMap[ma]);
    const yms = (await db.prepare(`SELECT DISTINCT ym FROM cong WHERE ma IN (${ph}) ORDER BY ym DESC LIMIT 6`).bind(...tv).all()).results.map(x => x.ym), ymq = String(url.searchParams.get('ym') || ''), ym = yms.includes(ymq) ? ymq : yms[0] || '';
    let cong = null;
    if (ym) { const rows = {}; (await db.prepare(`SELECT ma, du_lieu, chot, xn FROM cong WHERE ym = ? AND ma IN (${ph})`).bind(ym, ...tv).all()).results.forEach(r => { let d = {}; try { d = JSON.parse(r.du_lieu || '{}'); } catch (e) { } rows[r.ma] = { cong: d.cong, huong: d.huong, tam: d.tam ? 1 : 0, ngay: d.ngay || {}, ct: d.ct || {}, xn: r.xn, theo_gio: d.theo_gio ? 1 : 0, gio: d.gio != null ? d.gio : null, chot: r.chot }; }); // 13/11 16:14: ct = chi tiết từng ngày [vào, ra, muộn, sớm, giờ công, tăng ca] để bấm vào ô ngày
      cong = { ym, thang: yms, ds: tv.filter(ma => rows[ma]).map(ma => ({ ma, ten: BY[ma].ten, ...rows[ma] })) }; }
    const AN = await anSet(db, me); // 07/12/2026 1.0.10: đơn đã xóa của người xem
    const xc = await xcAllow(db, BY, me, tv, demo); // 1.0.11: trưởng bộ phận xếp ca trên app
    const lichToday = ccYm === curYm ? lichByMa : (() => { const m = {}; return m; })();
    if (ccYm !== curYm) { (await db.prepare(`SELECT ma, ca FROM lich WHERE ngay = ? AND ma IN (${ph})`).bind(today, ...tv).all()).results.forEach(r => { lichToday[r.ma] = { [today]: r.ca }; }); }
    const hasWorkToday = ma => {
      const HS = hsByMa[ma], le = new Set(((HS && HS.le) || []).map(x => x.d));
      if (le.has(today)) return false;
      if (LC0 && (LC0.sx || []).includes(ma)) { const caId = (lichToday[ma] || {})[today]; return !!(caId && caId !== 'N'); }
      const L = HS && HS.lich, ca = L && L.ca;
      if (!ca || !ca.vao) return false;
      const dw = isoDowW(today);
      if (Array.isArray(L.tuan) && L.tuan.length && !L.tuan.includes(dw)) return false;
      if (Array.isArray(L.ct) && L.ct.includes(dw) && L.moc && (((Math.round((isoMonW(today) - isoMonW(L.moc)) / 604800000) % 2) + 2) % 2 !== 0)) return false;
      return true;
    };
    return json({ ok: true, xc: xc.ok ? 1 : 0, hom_nay: today, ds: tv.map(ma => { const ts = (isTsHs(ma) || /thai sản/i.test(nghi[ma] || '')) ? 1 : 0; const fut = !ts && isFutHs(ma) ? 1 : 0; const off = !ts && !fut && !pun[ma] && !nghi[ma] && !hasWorkToday(ma) ? 1 : 0; return { ma, ten: BY[ma].ten, pb: BY[ma].pb, cd: BY[ma].cd, truong: BY[ma].truong, anh: av[ma] || 0, vao: (pun[ma] || {}).vao || '', ra: (pun[ma] || {}).ra || '', nghi: nghi[ma] || '', nghi_cho: !nghi[ma] && !pun[ma] ? (nghiCho[ma] || '') : '', ts, fut, off, cho: choMa[ma] ? 1 : 0 }; }), don_cho: cho.filter(x => !AN.has(x.so)), don_xong: xongAll.filter(x => !AN.has(x.so)).slice(0, 200), don_ym, don_yms, cc_ym: ccYm, chuyen_can, cong });
  }
  if (p === '/api/to-chuc') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const me = await hsOf(db, s.nv.ma, demo), cty = me && me.cty, by = {};
    for (const r of (await db.prepare('SELECT ma, du_lieu FROM ho_so').all()).results) { try { const d = JSON.parse(r.du_lieu); by[r.ma] = d; } catch (e) { } }
    if (demo) for (const c of DEMO.cty) for (const e of c.ds) if (!by[e.ma] && e.hs) by[e.ma] = e.hs;
    const act = {}; (await db.prepare('SELECT ma FROM nv WHERE active = 1').all()).results.forEach(x => { act[x.ma] = 1; });
    const av = {}; (await db.prepare('SELECT ma, at FROM anh').all()).results.forEach(x => { av[x.ma] = x.at; });
    const list = Object.keys(by).filter(ma => act[ma] && (!cty || by[ma].cty === cty)).map(ma => { const d = by[ma]; return { ma, ten: d.ten, pb: d.pb, cd: d.cd, cv: d.cv || '', ql: d.ql || '', truong: d.truong ? 1 : 0, anh: av[ma] || 0 }; });
    return json({ ok: true, cty: cty || cfg.ten_cty, list });
  }
  if (p === '/api/anh') {
    const s = await session(db, req, 'nv'); if (!s) return new Response('Phiên đăng nhập đã hết', { status: 401 });
    return anhGetResp(env, db, String(url.searchParams.get('ma') || '').toUpperCase());
  }
  if (p === '/api/anh-dai-dien' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    if (demo) return bad(DEMO_NO);
    if (body.xoa) { await anhDel(env, db, s.nv.ma); return json({ ok: true }); }
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || '')); if (!m || m[1].length > 160000) return bad('Ảnh không hợp lệ hoặc quá lớn.');
    await anhPut(env, db, s.nv.ma, m[1], now); return json({ ok: true, at: now });
  }
  if (p === '/api/doi-pin' && req.method === 'POST') {
    const s = await session(db, req, 'nv', true); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    if (demo) return bad('Bản thử dùng chung mã PIN 123456 cho mọi người nên không đổi được. Khi triển khai riêng cho công ty, nhân viên tự đổi mã PIN ở đây.');
    if (s.nv.co_mk) { // 13/11: tài khoản có quyền quản trị – đổi mật khẩu (dùng chung cho app và trang quản trị)
      const cu = String(body.cu || ''), moi = String(body.moi || ''), e = pwBad(moi); if (e) return bad(e);
      const x = await db.prepare('SELECT mk, mk_salt FROM nv WHERE ma = ?').bind(s.nv.ma).first(); if (!x || !await checkPw(cu, x.mk_salt, x.mk)) return bad('Mật khẩu hiện tại chưa đúng.');
      if (await checkPw(moi, x.mk_salt, x.mk)) return bad('Mật khẩu mới cần khác mật khẩu đang dùng.');
      const salt = randHex(16); const rb = await db.batch([db.prepare('UPDATE nv SET mk = ?, mk_salt = ?, mk_doi = NULL WHERE ma = ? AND mk = ?').bind(await hashPw(moi, salt), salt, s.nv.ma, x.mk), db.prepare("DELETE FROM phien WHERE ma = ? AND vai IN ('nv','qt') AND tok <> ? AND EXISTS (SELECT 1 FROM nv WHERE ma = ? AND mk_salt = ?)").bind(s.nv.ma, s.tok, s.nv.ma, salt)]); if (!rb[0].meta || !rb[0].meta.changes) return bad('Có thao tác đổi mật khẩu khác đang chạy cùng lúc. Vui lòng thử lại.', 409); return json({ ok: true }); // vá bảo mật: đổi PIN/mật khẩu thì hủy mọi phiên khác
    }
    const cu = String(body.cu || ''), moi = String(body.moi || ''); if (!/^\d{4,8}$/.test(moi)) return bad('Mã PIN mới 4–8 chữ số.');
    if (moi === cu) return bad('Mã PIN mới cần khác mã PIN tạm đang dùng.');
    const nv = await db.prepare('SELECT pin, salt FROM nv WHERE ma = ?').bind(s.nv.ma).first(); if (!nv || await hashPin(cu, nv.salt) !== nv.pin) return bad('Mã PIN hiện tại chưa đúng.');
    const salt = randHex(16); const rb = await db.batch([db.prepare('UPDATE nv SET pin = ?, salt = ?, pin_doi = ?, pin_cap_at = NULL WHERE ma = ? AND pin = ?').bind(await hashPin(moi, salt), salt, now, s.nv.ma, nv.pin), db.prepare("DELETE FROM phien WHERE ma = ? AND vai IN ('nv','qt') AND tok <> ? AND EXISTS (SELECT 1 FROM nv WHERE ma = ? AND salt = ?)").bind(s.nv.ma, s.tok, s.nv.ma, salt)]); if (!rb[0].meta || !rb[0].meta.changes) return bad('Có thao tác đổi PIN khác đang chạy cùng lúc. Vui lòng thử lại.', 409); return json({ ok: true }); // vá bảo mật: đổi PIN/mật khẩu thì hủy mọi phiên khác
  }
  /* ----- 0.4.2: nhân viên xem hợp đồng, file kho của chính mình ----- */
  if (p === '/api/hop-dong') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const HS = await hsOf(db, s.nv.ma, demo), i = +url.searchParams.get('i'), h = HS && (HS.hop_dong || [])[i]; if (!h || !h.html) return bad('Chưa có nội dung hợp đồng này trên máy chủ.');
    return json({ ok: true, so: h.so, loai: h.loai, html: h.html });
  }
  if (p === '/api/kho-file') {
    const s = await session(db, req, 'nv'); if (!s) return new Response('Phiên đăng nhập đã hết', { status: 401 });
    const fid = String(url.searchParams.get('id') || ''), dl = url.searchParams.get('dl') === '1';
    if (demo && fid.startsWith('mau-' + s.nv.ma + '-')) { const e = demoFind(s.nv.ma), HS = await hsOf(db, s.nv.ma, demo), x = HS && demoScans(s.nv.ma, HS).find(z => z.id === fid); if (!x) return new Response('Không tìm thấy file', { status: 404 });
      return new Response(demoScanSvg(x, HS.ten || s.nv.ten, e ? e.cty : ''), { headers: { 'content-type': 'image/svg+xml; charset=utf-8', 'content-disposition': (dl ? 'attachment' : 'inline') + "; filename*=UTF-8''" + encodeURIComponent(x.ten), 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" } }); }
    const f = await db.prepare('SELECT ten, loai, data, r2_key FROM kho_file WHERE id = ? AND ma = ?').bind(fid, s.nv.ma).first(); if (!f) return new Response('Không tìm thấy file', { status: 404 });
    const safe = /^(application\/pdf|image\/(png|jpeg|webp|gif))$/.test(f.loai || '') ? f.loai : 'application/octet-stream';
    const contentDisposition = (safe === 'application/octet-stream' || dl ? 'attachment' : 'inline') + "; filename*=UTF-8''" + encodeURIComponent(f.ten || 'file');
    const csp = "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox";
    if (f.r2_key) {
      const resp = await getMediaResponse(env, f.r2_key, { contentType: safe, contentDisposition, cacheControl: 'private, no-store', csp });
      if (resp) return resp;
    }
    if (!f.data) return new Response('Không tìm thấy file', { status: 404 });
    const bin = Uint8Array.from(atob(f.data), c => c.charCodeAt(0));
    return new Response(bin, { headers: { 'content-type': safe, 'content-disposition': contentDisposition, 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': csp } });
  }
  /* ----- 0.4.2: nhân viên khối sản xuất đăng ký ca trong kỳ đang mở (trước hạn đăng ký) ----- */
  if (p === '/api/dang-ky-ca' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const LC = lichCfg(cfg), t0 = isoVN(now); if (!LC || LC.mode !== 'nv' || !(LC.sx || []).includes(s.nv.ma)) return bad('Đơn vị chưa mở đăng ký lịch làm cho anh/chị.');
    const d = body.d || {}, st = []; let n = 0;
    for (const iso of Object.keys(d).slice(0, 62)) {
      if (!ISO_RE.test(iso)) continue; const k = LC.mo.find(x => x.a <= iso && iso <= x.b && x.han >= t0); if (!k) return bad('Ngày ' + iso.slice(8) + '/' + iso.slice(5, 7) + ' không thuộc kỳ đang mở đăng ký hoặc đã quá hạn.');
      const code = String(d[iso] || '').slice(0, 40); if (!lichCodeOk(LC, code)) return bad('Ca "' + code + '" không có trong thiết lập của đơn vị.'); const cf = lichConf(LC, code); if (cf) return bad('Ngày ' + iso.slice(8) + '/' + iso.slice(5, 7) + ': ' + cf + ' – bỏ bớt 1 ca.');
      const dw0 = code ? caDowOk(LC, code, iso) : ''; if (dw0) return bad('Ngày ' + iso.slice(8) + '/' + iso.slice(5, 7) + ': ca ' + dw0 + ' không có vào thứ này.');
      const cn = code ? cnClean(LC, code, (body.c || {})[iso], iso, false) : null; if (code && (LC.cn || []).length && !LC.kh.some(x => x.k === code) && !cn) return bad('Ngày ' + iso.slice(8) + '/' + iso.slice(5, 7) + ': chọn ít nhất 1 chi nhánh có thể làm.');
      st.push(code ? db.prepare('INSERT INTO dk_ca (ma, ngay, ca, ky, t, cn) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(ma, ngay) DO UPDATE SET ca = excluded.ca, ky = excluded.ky, t = excluded.t, cn = excluded.cn').bind(s.nv.ma, iso, code, k.key, now, cn) : db.prepare('DELETE FROM dk_ca WHERE ma = ? AND ngay = ?').bind(s.nv.ma, iso)); n++;
    }
    if (st.length) await db.batch(st); return json({ ok: true, n });
  }
  if (p === '/api/phieu-xem' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    await db.prepare('UPDATE phieu SET xem_at = ? WHERE ym = ? AND ma = ? AND xem_at IS NULL').bind(now, String(body.ym || ''), s.nv.ma).run();
    return json({ ok: true });
  }
  if (p === '/api/phieu-hoi' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const ym = String(body.ym || ''), dong = String(body.dong || '').trim().slice(0, 120), nd = String(body.noi_dung || '').trim().slice(0, 300);
    if (!nd) return bad('Ghi rõ thắc mắc để kế toán kiểm tra.');
    const row = await db.prepare('SELECT hoi FROM phieu WHERE ym = ? AND ma = ?').bind(ym, s.nv.ma).first(); if (!row) return bad('Không có phiếu lương tháng này.');
    const a = JSON.parse(row.hoi || '[]'); if (a.length >= 20) return bad('Đã gửi nhiều câu hỏi – liên hệ trực tiếp kế toán.');
    a.push({ t: now, dong, nd });
    await db.prepare('UPDATE phieu SET hoi = ? WHERE ym = ? AND ma = ?').bind(JSON.stringify(a), ym, s.nv.ma).run();
    return json({ ok: true });
  }
  if (p === '/api/xac-nhan-cong' && req.method === 'POST') {
    const s = await session(db, req, 'nv'); if (!s) return bad('Phiên đăng nhập đã hết. Đăng nhập lại.', 401);
    const ym = String(body.ym || ''), dong_y = !!body.dong_y, ph = String(body.phan_hoi || '').trim().slice(0, 500);
    const cur = await db.prepare('SELECT du_lieu, xn FROM cong WHERE ym = ? AND ma = ?').bind(ym, s.nv.ma).first();
    if (!cur) return bad('Không có công tháng này.');
    let dl = {}; try { dl = JSON.parse(cur.du_lieu || '{}'); } catch (e) {}
    if (dl.han_xn_ts && now > dl.han_xn_ts && !dong_y) {
      return bad('Đã hết hạn gửi báo sai bảng công tháng này' + (dl.han_xn ? ' (hạn chốt: ' + dl.han_xn + ')' : '') + '. Bảng công đã được tự động chốt.');
    }
    if (!dong_y && !ph) return bad('Ghi rõ ngày nào sai, sai thế nào để HCNS & Quản lý kiểm tra.');
    const r = await db.prepare('UPDATE cong SET xn = ?, xn_at = ?, phan_hoi = ? WHERE ym = ? AND ma = ?').bind(dong_y ? 1 : 2, now, ph, ym, s.nv.ma).run();
    return r.meta.changes ? json({ ok: true }) : bad('Không có công tháng này.');
  }

  /* ----- màn hình chung ----- */
  if (p === '/api/tram/kich-hoat' && req.method === 'POST') {
    if (!await sess('ql')) return bad('Cần đăng nhập quản lý.', 401);
    if (demo) return json({ ok: true });
    return json({ ok: true }, 200, { 'set-cookie': await newSession(db, 'tram', null, req) });
  }
  if (p === '/api/tram') {
    const s = await sess('tram');
    if (!s) return bad('Trang Mã QR chấm công chưa kích hoạt trên thiết bị này.', 401);
    if (ip && now - Number(cfg.tram_last || 0) > 60e3) await setCfg(db, { tram_last: now, tram_ip: ip });
    const w = Math.floor(now / QR_STEP);
    const link = url.origin + '/q?t=' + await qrToken(cfg.qr_secret, w);
    const d0 = vnDayStart(now);
    const list = (await punchesBetween(db, d0, d0 + 864e5)).filter(r => !r.huy);
    const byNv = {};
    list.forEach(r => { const o = byNv[r.ma] || (byNv[r.ma] = { ma: r.ma, ten: r.ten || r.ma, luot: [] }); o.luot.push({ t: r.t, loai: r.loai, cach: r.cach }); });
    const vuaCham = list.filter(r => now - r.t < 90e3 && r.t <= now).slice(-3).reverse().map(r => ({ ten: r.ten || r.ma, t: r.t, loai: r.loai, cach: r.cach }));
    const nvCount = (await db.prepare('SELECT COUNT(*) AS n FROM nv WHERE active = 1').first()).n;
    const ddL = (await db.prepare("SELECT DISTINCT dd FROM ip_vp WHERE dd IS NOT NULL AND dd != '' ORDER BY dd").all()).results.map(x => x.dd), myDd = ip ? (((await db.prepare('SELECT dd FROM ip_vp WHERE ip = ?').bind(ip).first()) || {}).dd || '') : ''; // 22/11: tên địa điểm
    return json({ ok: true, demo, dd: myDd, dds: ddL, ten_cty: cfg.ten_cty, che_do: cfg.che_do, ip, ip_loai: ipKind(ip), now, het_han: (w + 1) * QR_STEP, qr: cfg.che_do === 'chi_wifi' ? null : qrSvg(link), hom_nay: Object.values(byNv).sort((a, b) => b.luot[b.luot.length - 1].t - a.luot[a.luot.length - 1].t), vua_cham: vuaCham, so_nv: nvCount, ...(env.DEV === '1' ? { _link: link } : {}) });
  }

  return null;
}
