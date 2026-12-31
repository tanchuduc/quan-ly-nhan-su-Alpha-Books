/* Recruitment portal (/tuyen-dung/*, /api/ung-tuyen, /api/cong/*) and TopCV webhook/admin API. */
import { getCfg, setCfg, b64ToBytes, randHex, htmlEsc, safeEq, json, bad } from './helpers.js';
import { resolveMailSender } from './mail.js';
import { hasR2, putMedia, getMediaResponse, deleteMedia, deleteMediaList, extFromMime } from '../modules/r2-media.js';

// ===== CỔNG TUYỂN DỤNG CỦA CÔNG TY (17/11/2026) – cùng cách làm với máy chủ thử tuyen-dung-thu, khác: link /tuyen-dung/<slug>, không hết hạn, API phần mềm cần đăng nhập =====
export const TD_CV_MAX = 5 * 1024 * 1024, TD_PART = 1500000, TD_HITS = new Map();
export const tdOkTok = t => /^[a-z0-9]{8,16}$/.test(t || '');
export async function tdSha(x) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(x)); return [...new Uint8Array(b)].map(v => v.toString(16).padStart(2, '0')).join(''); }
export async function tdAuth(db, tok, key) { if (!tdOkTok(tok) || !key || key.length < 20) return null; const r = await db.prepare('SELECT * FROM td_cong WHERE tok = ?').bind(tok).first(); if (!r) return null; return r.key_hash === await tdSha(key) ? r : false; }
export async function tdDelHs(db, mas, env = null) {
  if (!mas.length) return;
  const q = mas.map(() => '?').join(',');
  const r2Keys = hasR2(env) ? ((await db.prepare('SELECT r2_key FROM td_ho_so WHERE r2_key IS NOT NULL AND ma IN (' + q + ')').bind(...mas).all()).results || []).map(x => x.r2_key) : [];
  await db.batch([db.prepare('DELETE FROM td_cv_part WHERE ma IN (' + q + ')').bind(...mas), db.prepare('DELETE FROM td_ho_so WHERE ma IN (' + q + ')').bind(...mas)]);
  await deleteMediaList(env, r2Keys);
}
export async function tdCvResp(env, db, h, ma) {
  const safe = TD_CV_SAFE.test(h.cv_loai || '') ? h.cv_loai : 'application/octet-stream';
  const csp = "default-src 'none'; img-src 'self' data: blob:; style-src 'unsafe-inline'; sandbox";
  if (h.r2_key) {
    const resp = await getMediaResponse(env, h.r2_key, { contentType: safe, cacheControl: 'no-store', csp });
    if (resp) return resp;
  }
  const ps = await db.prepare('SELECT data FROM td_cv_part WHERE ma = ? ORDER BY i').bind(ma).all();
  const bufs = (ps.results || []).map(r => new Uint8Array(r.data)), out = new Uint8Array(bufs.reduce((s, x) => s + x.length, 0)); let o = 0; bufs.forEach(x => { out.set(x, o); o += x.length; });
  return new Response(out, { headers: { 'content-type': safe, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': csp } });
}
export function tdTooMany(ip) { const now = Date.now(), a = (TD_HITS.get(ip) || []).filter(t => now - t < 600000); a.push(now); TD_HITS.set(ip, a); if (TD_HITS.size > 5000) TD_HITS.clear(); return a.length > 12; }
export const tdJ = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
export function tdPage(title, body, st = 200) {
  return new Response('<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + htmlEsc(title) + '</title><style>body{margin:0;font-family:"Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif;background:#F4EFE5;color:#231E19;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:20px}.b{max-width:560px;background:#fff;border:1px solid #E3D9C6;border-radius:18px;padding:28px;line-height:1.6}h1{font-size:21px;margin:0 0 10px}a{color:#2F7D4F}li{margin:6px 0}</style></head><body><div class="b">' + body + '</div></body></html>', { status: st, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
}
export async function tdTrang(db, url, env = null) { // GET /tuyen-dung[/<slug>[/<vị trí>|/ve-chung-toi]]
  const ma = /^\/tuyen-dung\/([a-z0-9-]{1,80})\/anh-chia-se\.jpg$/.exec(url.pathname); // 20/11/2026: ảnh khi chia sẻ link (og:image)
  if (ma) {
    const a = await db.prepare('SELECT a.v, a.r2_key FROM td_anh a JOIN td_cong c ON c.tok = a.tok WHERE c.slug = ?').bind(ma[1]).first();
    if (!a) return new Response('Không có ảnh', { status: 404 });
    if (a.r2_key) {
      const resp = await getMediaResponse(env, a.r2_key, { contentType: 'image/jpeg', cacheControl: 'public, max-age=600' });
      if (resp) return resp;
    }
    if (!a.v) return new Response('Không có ảnh', { status: 404 });
    const bin = Uint8Array.from(atob(a.v), ch => ch.charCodeAt(0));
    return new Response(bin, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=600', 'x-content-type-options': 'nosniff' } });
  }
  const m = /^\/tuyen-dung(?:\/([a-z0-9-]{1,80}))?(?:\/([a-z0-9-]{1,120}))?\/?$/.exec(url.pathname); if (!m) return null;
  if (!m[1]) { const L = (await db.prepare("SELECT slug, ten FROM td_cong WHERE html IS NOT NULL AND html != '' ORDER BY ten").all()).results;
    if (L.length === 1) return Response.redirect(url.origin + '/tuyen-dung/' + L[0].slug, 302);
    return tdPage('Tuyển dụng', L.length ? '<h1>Cơ hội việc làm</h1><ul>' + L.map(r => '<li><a href="/tuyen-dung/' + htmlEsc(r.slug) + '">' + htmlEsc(r.ten || r.slug) + '</a></li>').join('') + '</ul>' : '<h1>Chưa mở cổng tuyển dụng</h1><p>Hiện chưa có vị trí nào đang tuyển. Vui lòng quay lại sau.</p>', L.length ? 200 : 404); }
  const r = await db.prepare('SELECT html, jobs FROM td_cong WHERE slug = ?').bind(m[1]).first();
  if (!r || !r.html) return tdPage('Không tìm thấy', '<h1>Không tìm thấy trang tuyển dụng</h1><p>Link không đúng hoặc công ty đã tạm đóng cổng tuyển dụng.</p><p><a href="/tuyen-dung">Xem các trang tuyển dụng →</a></p>', 404);
  if (m[2] && m[2] !== 've-chung-toi' && JSON.parse(r.jobs || '[]').indexOf(m[2]) < 0) return tdPage('Vị trí đã đóng', '<h1>Vị trí này không còn nhận hồ sơ</h1><p><a href="/tuyen-dung/' + htmlEsc(m[1]) + '">Xem các vị trí đang tuyển →</a></p>', 404);
  return new Response(r.html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' } });
}
export function tdCvType(b) { const h = (i, v) => v.every((x, j) => b[i + j] === x); if (b.length > 4 && h(0, [0x25, 0x50, 0x44, 0x46])) return 'application/pdf'; if (b.length > 3 && h(0, [0xFF, 0xD8, 0xFF])) return 'image/jpeg'; if (b.length > 8 && h(0, [0x89, 0x50, 0x4E, 0x47])) return 'image/png'; if (b.length > 12 && h(0, [0x52, 0x49, 0x46, 0x46]) && h(8, [0x57, 0x45, 0x42, 0x50])) return 'image/webp'; return ''; }
export const TD_CV_SAFE = /^(application\/pdf|image\/(jpeg|png|webp))$/;
export async function tdNop(db, req, env = null) { // ứng viên nộp hồ sơ (multipart, CV ≤ 5 MB chia phần ≤ 1,5 MB khi không có R2)
  const ip = (req.headers.get('x-vercel-forwarded-for') || '').split(',')[0].trim() || req.headers.get('CF-Connecting-IP') || '';
  if (tdTooMany(ip)) return tdJ({ ok: false, msg: 'Bạn gửi quá nhiều lần, vui lòng thử lại sau ít phút.' }, 429);
  let f; try { f = await req.formData(); } catch (e) { return tdJ({ ok: false, msg: 'Dữ liệu gửi lên chưa đúng.' }, 400); }
  const tok = String(f.get('tok') || ''), job = String(f.get('job') || '').slice(0, 120);
  if (!tdOkTok(tok)) return tdJ({ ok: false, msg: 'Link cổng không đúng.' }, 400);
  const c = await db.prepare('SELECT jobs FROM td_cong WHERE tok = ?').bind(tok).first(); if (!c) return tdJ({ ok: false, msg: 'Cổng tuyển dụng đã đóng.' }, 410);
  if (job && JSON.parse(c.jobs || '[]').indexOf(job.toLowerCase().replace(/[^a-z0-9-]/g, '')) < 0) return tdJ({ ok: false, msg: 'Vị trí này đã ngừng nhận hồ sơ. Tải lại trang để xem các vị trí đang tuyển.' }, 410);
  const name = String(f.get('name') || '').trim().replace(/\s+/g, ' ').slice(0, 80), phone = String(f.get('phone') || '').replace(/[^\d]/g, ''), email = String(f.get('email') || '').trim().slice(0, 120);
  if (name.split(' ').length < 2 || !/^0\d{9}$/.test(phone) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return tdJ({ ok: false, msg: 'Thông tin chưa đúng – kiểm tra họ tên, số điện thoại, email.' }, 400);
  if (String(f.get('consent')) !== 'true') return tdJ({ ok: false, msg: 'Cần đồng ý xử lý dữ liệu cá nhân để gửi hồ sơ.' }, 400);
  const n = ((await db.prepare('SELECT COUNT(*) AS n FROM td_ho_so WHERE tok = ? AND tao > ?').bind(tok, Date.now() - 864e5).first()) || {}).n || 0; if (n >= 300) return tdJ({ ok: false, msg: 'Cổng đang nhận quá nhiều hồ sơ trong ngày, vui lòng thử lại vào ngày mai.' }, 429);
  const cv = f.get('cv'); if (!cv || typeof cv === 'string' || !cv.size) return tdJ({ ok: false, msg: 'Vui lòng đính kèm CV.' }, 400);
  if (cv.size > TD_CV_MAX || !(/^image\/|application\/pdf/.test(cv.type) || /\.(pdf|jpe?g|png|webp)$/i.test(cv.name))) return tdJ({ ok: false, msg: 'CV cần là PDF hoặc ảnh, tối đa 5 MB.' }, 400);
  const ma = 'HS' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase(), buf = new Uint8Array(await cv.arrayBuffer()), parts = Math.ceil(buf.length / TD_PART) || 1;
  const cvT = tdCvType(buf); if (!cvT) return tdJ({ ok: false, msg: 'CV cần là file PDF hoặc ảnh JPG, PNG, WebP.' }, 400); // 22/11/2026 1.0.4: kiểm tra nội dung file, không tin kiểu file do trình duyệt gửi
  const d = { job, name, phone, email, exp: String(f.get('exp') || '').slice(0, 1000), src: String(f.get('src') || 'Cổng tuyển dụng').slice(0, 60), consentText: String(f.get('consentText') || '').slice(0, 1200), consentAt: new Date().toISOString() };
  let r2Key = null;
  if (hasR2(env)) {
    const saved = await putMedia(env, 'cv/' + ma + '/' + crypto.randomUUID() + '.' + extFromMime(cvT), buf, cvT);
    if (saved.storage === 'r2') r2Key = saved.key;
  }
  const dbParts = r2Key ? 0 : parts;
  const st = [db.prepare('INSERT INTO td_ho_so (ma, tok, job, du_lieu, cv_ten, cv_loai, cv_size, cv_parts, ip, tao, r2_key) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(ma, tok, job, JSON.stringify(d), String(cv.name).slice(0, 120), cvT, buf.length, dbParts, ip, Date.now(), r2Key)];
  for (let i = 0; i < dbParts; i++) st.push(db.prepare('INSERT INTO td_cv_part (ma, i, data) VALUES (?,?,?)').bind(ma, i, buf.slice(i * TD_PART, (i + 1) * TD_PART).buffer));
  try { await db.batch(st); } catch (e) { if (r2Key) await deleteMedia(env, r2Key); throw e; }
  return tdJ({ ok: true, code: ma });
}
export async function tdCongApi(db, req, url, p, env = null) { // phần mềm: đưa trang lên, lấy hồ sơ, tải CV, xóa hồ sơ đã lấy, tắt cổng
  if (req.method === 'POST' && p === '/api/cong') {
    const b = await req.json().catch(() => ({})), tok = String(b.tok || ''), key = String(b.key || '');
    if (!tdOkTok(tok) || key.length < 20) return tdJ({ ok: false, msg: 'Mã cổng không đúng' }, 400);
    const html = String(b.html || ''); if (!html || html.length > 1700000 || new TextEncoder().encode(html).length > 1900000) return tdJ({ ok: false, msg: 'Trang cổng trống hoặc quá lớn (D1 giới hạn 2 MB mỗi dòng) – bớt ảnh ở Giao diện cổng' }, 400); // 20/11/2026: trang có ảnh bìa, hình ảnh công ty
    const slug = String(b.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80) || 'cong-ty', jobs = (Array.isArray(b.jobs) ? b.jobs : []).concat(Array.isArray(b.ids) ? b.ids : []).map(x => String(x).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 120)).filter(Boolean).slice(0, 160); // slug (link trang) + mã phiếu (ô job khi nộp)
    const cur = await tdAuth(db, tok, key); if (cur === false) return tdJ({ ok: false, msg: 'Mã cổng đã được dùng ở máy khác' }, 403);
    const dup = await db.prepare('SELECT tok FROM td_cong WHERE slug = ? AND tok != ?').bind(slug, tok).first(); if (dup) return tdJ({ ok: false, msg: 'Tên rút gọn trên link (' + slug + ') đang được đơn vị khác dùng trên máy chủ này – đổi ở Cổng tuyển dụng → Sửa thông tin.' }, 409);
    const now = Date.now();
    if (cur) await db.prepare('UPDATE td_cong SET slug=?, ten=?, html=?, jobs=?, cap_nhat=? WHERE tok=?').bind(slug, String(b.ten || '').slice(0, 120), html, JSON.stringify(jobs), now, tok).run();
    else await db.prepare('INSERT INTO td_cong (tok, key_hash, slug, ten, html, jobs, tao, cap_nhat) VALUES (?,?,?,?,?,?,?,?)').bind(tok, await tdSha(key), slug, String(b.ten || '').slice(0, 120), html, JSON.stringify(jobs), now, now).run();
    const og = typeof b.og === 'string' ? b.og : null; // 20/11/2026: ảnh khi chia sẻ link
    if (og && og.length < 500000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(og)) {
      const oldOg = await db.prepare('SELECT r2_key FROM td_anh WHERE tok = ?').bind(tok).first();
      if (hasR2(env)) {
        const saved = await putMedia(env, 'td-anh/' + tok + '/' + crypto.randomUUID() + '.jpg', b64ToBytes(og.slice(23)), 'image/jpeg');
        try { await db.prepare('INSERT INTO td_anh (tok, v, r2_key, at) VALUES (?, NULL, ?, ?) ON CONFLICT(tok) DO UPDATE SET v = NULL, r2_key = excluded.r2_key, at = excluded.at').bind(tok, saved.key, now).run(); }
        catch (e) { await deleteMedia(env, saved.key); throw e; }
        if (oldOg && oldOg.r2_key && oldOg.r2_key !== saved.key) await deleteMedia(env, oldOg.r2_key);
      } else {
        await db.prepare('INSERT INTO td_anh (tok, v, r2_key, at) VALUES (?, ?, NULL, ?) ON CONFLICT(tok) DO UPDATE SET v = excluded.v, r2_key = NULL, at = excluded.at').bind(tok, og.slice(23), now).run();
      }
    } else if (og === '') {
      const oldOg = await db.prepare('SELECT r2_key FROM td_anh WHERE tok = ?').bind(tok).first();
      await db.prepare('DELETE FROM td_anh WHERE tok = ?').bind(tok).run();
      if (oldOg && oldOg.r2_key) await deleteMedia(env, oldOg.r2_key);
    }
    return tdJ({ ok: true, base: url.origin + '/tuyen-dung/' + slug, het_han: 0 });
  }
  if (req.method === 'GET' && p === '/api/cong/ho-so') {
    const c = await tdAuth(db, url.searchParams.get('tok'), url.searchParams.get('key')); if (!c) return tdJ({ ok: false, msg: 'Chưa có cổng hoặc sai khóa' }, c === null ? 404 : 403);
    const rs = await db.prepare('SELECT ma, job, du_lieu, cv_ten, cv_loai, cv_size, tao FROM td_ho_so WHERE tok = ? ORDER BY tao LIMIT 30').bind(c.tok).all();
    return tdJ({ ok: true, ds: (rs.results || []).map(r => ({ ma: r.ma, job: r.job, d: JSON.parse(r.du_lieu || '{}'), cv: { name: r.cv_ten, type: r.cv_loai, size: r.cv_size }, tao: r.tao })), het_han: 0 });
  }
  if (req.method === 'GET' && p === '/api/cong/cv') {
    const c = await tdAuth(db, url.searchParams.get('tok'), url.searchParams.get('key')); if (!c) return tdJ({ ok: false }, 403);
    const ma = url.searchParams.get('ma');
    const h = await db.prepare('SELECT cv_loai, r2_key FROM td_ho_so WHERE ma = ? AND tok = ?').bind(ma, c.tok).first(); if (!h) return tdJ({ ok: false, msg: 'Không còn CV' }, 404);
    return tdCvResp(env, db, h, ma);
  }
  if (req.method === 'POST' && (p === '/api/cong/da-lay' || p === '/api/cong/tat')) {
    const b = await req.json().catch(() => ({})), c = await tdAuth(db, b.tok, b.key); if (!c) return tdJ({ ok: false }, 403);
    if (p === '/api/cong/da-lay') { const mas = (Array.isArray(b.ma) ? b.ma : []).map(String).slice(0, 50); const own = mas.length ? (await db.prepare('SELECT ma FROM td_ho_so WHERE tok = ? AND ma IN (' + mas.map(() => '?').join(',') + ')').bind(c.tok, ...mas).all()).results.map(r => r.ma) : []; await tdDelHs(db, own, env); return tdJ({ ok: true, xoa: own.length }); }
    const all = (await db.prepare('SELECT ma FROM td_ho_so WHERE tok = ?').bind(c.tok).all()).results.map(r => r.ma); await tdDelHs(db, all, env);
    const oldOg = await db.prepare('SELECT r2_key FROM td_anh WHERE tok = ?').bind(c.tok).first();
    await db.prepare('DELETE FROM td_cong WHERE tok = ?').bind(c.tok).run(); await db.prepare('DELETE FROM td_anh WHERE tok = ?').bind(c.tok).run();
    if (oldOg && oldOg.r2_key) await deleteMedia(env, oldOg.r2_key);
    return tdJ({ ok: true });
  }
  return tdJ({ ok: false, msg: 'Không có API này' }, 404);
}
export function isAllowedTopcvUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || '').trim());
    if (u.protocol !== 'https:') return false;
    if (u.username || u.password) return false;
    if (u.port && u.port !== '443') return false;
    const host = u.hostname.trim().toLowerCase().replace(/\.$/, '');
    if (!host || host.startsWith('.') || host.includes('..')) return false;
    return host === 'topcv.vn' || host.endsWith('.topcv.vn') || host.endsWith('.topcvcdn.com');
  } catch (e) {
    return false;
  }
}
export async function fetchTopcvCv(cvUrl) {
  let cur = String(cvUrl || '').trim();
  for (let hops = 0; hops < 4; hops++) {
    if (!isAllowedTopcvUrl(cur)) {
      console.warn('[topcvWebhook] Blocked disallowed cvUrl:', cur.slice(0, 200));
      return { ok: false, blocked: true, err: 'Bỏ qua tải CV: URL ngoài danh sách cho phép của TopCV' };
    }
    const rs = await fetch(cur, { headers: { 'user-agent': 'AlphaBooks-HRM/1.0' }, redirect: 'manual' });
    if (rs && rs.status >= 300 && rs.status < 400) {
      const loc = rs.headers && typeof rs.headers.get === 'function' ? rs.headers.get('location') : '';
      if (!loc) return { ok: false, err: 'Tải CV từ TopCV lỗi redirect HTTP ' + rs.status };
      try { cur = new URL(loc, cur).toString(); } catch (e) { return { ok: false, blocked: true, err: 'Bỏ qua tải CV: URL redirect không hợp lệ' }; }
      continue;
    }
    return { ok: true, rs };
  }
  return { ok: false, err: 'Tải CV từ TopCV lỗi: quá nhiều chuyển hướng' };
}
export async function topcvWebhook(db, req, url, env = null) {
  if (req.method !== 'POST') return tdJ({ ok: false, msg: 'Method not allowed' }, 405);
  const cfg = await getCfg(db), now = Date.now();
  const expectedKey = String(cfg.topcv_key || '').trim();
  if (!expectedKey) {
    return tdJ({ ok: false, msg: 'Webhook chưa cấu hình khóa bảo mật' }, 503);
  }
  const rawTxt = await req.text().catch(() => '');
  let raw = {};
  try { raw = rawTxt ? JSON.parse(rawTxt) : {}; } catch (e) { raw = {}; }
  const auth = req.headers.get('authorization') || '';
  const bm = /^Bearer\s+(.+)$/i.exec(auth);
  const candidates = [
    req.headers.get('x-api-key'),
    req.headers.get('x-topcv-secret'),
    bm ? bm[1] : '',
    raw && typeof raw.secret_key === 'string' ? raw.secret_key : ''
  ].map(x => String(x || '').trim()).filter(Boolean);
  let keyOk = false;
  for (const c of candidates) {
    if (safeEq(c, expectedKey)) keyOk = true;
  }
  if (!keyOk) {
    const hdrList = [];
    req.headers.forEach((v, k) => { if (/key|secret|auth|sig|tok|topcv/i.test(k)) hdrList.push(k + '=' + String(v).slice(0, 12) + '…'); });
    await db.prepare('INSERT INTO topcv_log (tao, event, status, cand_id, name, email, phone, job_id, job_title, ma, err, raw) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(now, 'auth_err', 'err', '', '', '', '', '', '', '', 'Sai/thiếu Secret key. Headers: ' + (hdrList.join(', ') || 'none'), rawTxt.slice(0, 8000)).run().catch(() => { });
    return tdJ({ ok: false, msg: 'Invalid API Key' }, 401);
  }
  const d = (raw && raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)) ? raw.data : (raw || {});
  const pickStr = (arr, max) => { for (const v of arr) { if (v != null && String(v).trim()) return String(v).trim().slice(0, max || 200); } return ''; };
  const event = pickStr([raw.event, raw.type, d.event], 80) || 'webhook';
  const candId = pickStr([d.candidate_id, d.id, raw.candidate_id, d.apply_id], 80);
  const name = pickStr([d.candidate_name, d.fullname, d.full_name, d.name], 100).replace(/\s+/g, ' ');
  const email = pickStr([d.candidate_email, d.email], 120);
  const phone = pickStr([d.candidate_phone, d.phone, d.phone_number, d.mobile, d.sdt], 30).replace(/[^\d+]/g, '');
  const jobObj = (d.job && typeof d.job === 'object') ? d.job : {};
  const appObj = (d.application && typeof d.application === 'object') ? d.application : {};
  const jobId = pickStr([jobObj.job_id, jobObj.id, d.job_id, d.campaign_id, raw.job_id], 80);
  const jobTitle = pickStr([jobObj.job_title, jobObj.title, jobObj.name, d.job_title, d.position, raw.job_title], 150);
  const cvUrl = pickStr([d.download_url, appObj.download_url, appObj.cv_url, d.cv_url, d.cv_file, d.file_cv, d.cv_pdf, typeof d.cv === 'string' ? d.cv : ''], 500);
  const cvOnlineUrl = pickStr([appObj.cv_online_url, d.cv_online_url, d.profile_url], 500);
  const cover = pickStr([appObj.cover_letter, d.cover_letter, d.note, d.description], 1000);
  const isTest = /test/i.test(event) || (!name && !email && !phone);
  let ma = '', status = isTest ? 'test' : 'ok', errTxt = '';

  if (!isTest) {
    if (candId && jobId) {
      const dup = await db.prepare("SELECT ma FROM topcv_log WHERE cand_id = ? AND job_id = ? AND status = 'ok' AND tao > ? LIMIT 1").bind(candId, jobId, now - 7 * 864e5).first();
      if (dup && dup.ma) {
        status = 'dup';
        await db.prepare('INSERT INTO topcv_log (tao, event, status, cand_id, name, email, phone, job_id, job_title, ma, err, raw) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
          .bind(now, event, status, candId, name, email, phone, jobId, jobTitle, dup.ma, 'Trùng hồ sơ trong 7 ngày', rawTxt.slice(0, 8000)).run();
        return tdJ({ ok: true, status: 'dup', ma: dup.ma });
      }
    }
    let cvBuf = null, cvType = '', cvName = '';
    const b64Raw = String(d.cv_base64 || appObj.cv_base64 || '').replace(/^data:[^;]+;base64,/, '').trim();
    if (b64Raw && /^[A-Za-z0-9+/=]+$/.test(b64Raw) && b64Raw.length <= 7000000) {
      try {
        const u8 = b64ToBytes(b64Raw);
        if (u8.length > 0 && u8.length <= TD_CV_MAX) {
          const det = tdCvType(u8);
          if (det) {
            cvBuf = u8; cvType = det;
            const ext = det === 'application/pdf' ? '.pdf' : det === 'image/png' ? '.png' : det === 'image/webp' ? '.webp' : '.jpg';
            cvName = String(d.cv_name || '').replace(/[\\/:*?"<>|\r\n]+/g, '_').slice(0, 80) || (('CV_TopCV_' + (name || candId || 'ung_vien').replace(/[^a-zA-Z0-9_-]+/g, '_')).slice(0, 80) + ext);
          }
        }
      } catch (e) { }
    }
    if (!cvBuf && cvUrl) {
      try {
        const got = await fetchTopcvCv(cvUrl);
        if (!got.ok) {
          errTxt = got.err;
        } else if (got.rs.ok) {
          const ab = await got.rs.arrayBuffer();
          if (ab.byteLength > 0 && ab.byteLength <= TD_CV_MAX) {
            const u8 = new Uint8Array(ab);
            const det = tdCvType(u8);
            if (det) {
              cvBuf = u8; cvType = det;
              const ext = det === 'application/pdf' ? '.pdf' : det === 'image/png' ? '.png' : det === 'image/webp' ? '.webp' : '.jpg';
              cvName = ('CV_TopCV_' + (name || candId || 'ung_vien').replace(/[^a-zA-Z0-9_-]+/g, '_')).slice(0, 80) + ext;
            }
          }
        } else errTxt = 'Tải CV từ TopCV lỗi HTTP ' + got.rs.status;
      } catch (e) { errTxt = 'Không tải được file CV từ TopCV'; }
    }
    ma = 'TCV' + now.toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase();
    let cvR2Key = null;
    if (cvBuf && env && env.R2_MEDIA) {
      const ext = cvType === 'application/pdf' ? 'pdf' : cvType === 'image/png' ? 'png' : cvType === 'image/webp' ? 'webp' : 'jpg';
      const saved = await putMedia(env, 'cv/' + ma + '/' + crypto.randomUUID() + '.' + ext, cvBuf, cvType);
      if (saved && saved.storage === 'r2') cvR2Key = saved.key;
    }
    const parts = cvBuf && !cvR2Key ? (Math.ceil(cvBuf.length / TD_PART) || 1) : 0;
    const expParts = [jobTitle ? ('Vị trí TopCV: ' + jobTitle + (jobId ? ' (ID: ' + jobId + ')' : '')) : '', cover, cvOnlineUrl ? ('CV Online TopCV: ' + cvOnlineUrl) : ''].filter(Boolean);
    const duLieu = {
      job: jobId || jobTitle,
      topcv_job_id: jobId,
      topcv_job_title: jobTitle,
      topcv_cand_id: candId,
      cv_online_url: cvOnlineUrl,
      name: name || email || phone || 'Ứng viên TopCV',
      phone,
      email,
      exp: expParts.join('\n').slice(0, 1000),
      src: 'TopCV',
      consentAt: new Date(now).toISOString(),
      consentText: 'Ứng viên đồng ý chia sẻ hồ sơ ứng tuyển qua TopCV'
    };
    const st = [db.prepare('INSERT INTO td_ho_so (ma, tok, job, du_lieu, cv_ten, cv_loai, cv_size, cv_parts, ip, tao, r2_key) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .bind(ma, 'TOPCV', jobId.slice(0, 120), JSON.stringify(duLieu), cvName, cvType, cvBuf ? cvBuf.length : 0, parts, 'topcv-webhook', now, cvR2Key)];
    for (let i = 0; i < parts; i++) st.push(db.prepare('INSERT INTO td_cv_part (ma, i, data) VALUES (?,?,?)').bind(ma, i, cvBuf.slice(i * TD_PART, (i + 1) * TD_PART).buffer));
    try { await db.batch(st); } catch (e) { if (cvR2Key) await deleteMedia(env, cvR2Key); throw e; }

    if (cfg.topcv_auto_mail === '1' && /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(email) && cfg.mail_key) {
      const sender = resolveMailSender(cfg, 'tuyendung', '');
      if (sender && sender.from) {
        const rep = s => String(s || '').replace(/\{\{ten\}\}/g, name || 'bạn').replace(/\{\{vi_tri\}\}/g, jobTitle || 'vị trí ứng tuyển').replace(/\{\{cong_ty\}\}/g, 'Alpha Books');
        const subj = rep(cfg.topcv_mail_subj || 'Xác nhận đã nhận hồ sơ ứng tuyển {{vi_tri}} – {{cong_ty}}').replace(/[\r\n]+/g, ' ').slice(0, 250);
        const text = rep(cfg.topcv_mail_body || 'Chào {{ten}},\n\nCảm ơn bạn đã ứng tuyển vị trí {{vi_tri}} qua TopCV tại {{cong_ty}}.\nBộ phận Tuyển dụng đã tiếp nhận hồ sơ của bạn và sẽ liên hệ lại trong thời gian sớm nhất nếu hồ sơ phù hợp.\n\nTrân trọng,\nBộ phận Tuyển dụng').slice(0, 10000);
        const h = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const msg = { from: sender.name ? sender.name + ' <' + sender.from + '>' : sender.from, to: [email], subject: subj, text, html: '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#1f2a1c;white-space:pre-wrap">' + h(text) + '</div>' };
        if (sender.reply) msg.reply_to = sender.reply;
        try {
          const rMail = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + cfg.mail_key, 'content-type': 'application/json' }, body: JSON.stringify(msg) });
          const jMail = await rMail.json().catch(() => ({}));
          const batchId = 'tcv_' + now + '_' + randHex(3);
          const mSt = rMail.ok ? 'ok' : 'err';
          await db.prepare('INSERT INTO mail_batch (id, tao, nguoi_ma, nguoi_ten, loai, tieu_de, cty, tong, ok_n, err_n, skip_n) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?, 0)')
            .bind(batchId, now, 'topcv', 'Tự động (TopCV)', 'tuyendung', 'Xác nhận nhận CV TopCV: ' + (name || email), '', rMail.ok ? 1 : 0, rMail.ok ? 0 : 1).run();
          await db.prepare('INSERT INTO mail_log (batch_id, tao, nguoi_ma, nguoi_ten, loai, cty, emp_id, emp_name, to_email, subject, has_attach, status, error_msg, resend_id, from_email) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)')
            .bind(batchId, now, 'topcv', 'Tự động (TopCV)', 'tuyendung', '', ma, name || '', email, subj, mSt, rMail.ok ? '' : String(jMail.message || rMail.status).slice(0, 300), String(jMail.id || ''), sender.from).run();
        } catch (e) { }
      }
    }
    if (cfg.tele_tok && cfg.tele_chat) {
      const tMsg = `📥 <b>[CV MỚI TỪ TOPCV]</b>\n👤 <b>Ứng viên:</b> ${htmlEsc(name || '—')}\n💼 <b>Vị trí:</b> ${htmlEsc(jobTitle || jobId || '—')}\n📞 ${htmlEsc(phone || '—')} · ✉️ ${htmlEsc(email || '—')}`;
      fetch(`https://api.telegram.org/bot${cfg.tele_tok}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: cfg.tele_chat, text: tMsg, parse_mode: 'HTML' }) }).catch(() => { });
    }
  }
  await db.prepare('INSERT INTO topcv_log (tao, event, status, cand_id, name, email, phone, job_id, job_title, ma, err, raw) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)')
    .bind(now, event, status, candId, name, email, phone, jobId, jobTitle, ma, errTxt, rawTxt.slice(0, 8000)).run();
  await db.prepare('DELETE FROM topcv_log WHERE id NOT IN (SELECT id FROM topcv_log ORDER BY id DESC LIMIT 100)').run().catch(() => { });
  return tdJ({ ok: true, status, ma, msg: isTest ? 'TopCV webhook test received' : 'Received' });
}

/* ---------- TopCV admin API ---------- */
export async function handleTopcvAdmin({ r, req, url, db, cfg, body, env = null }) {
    if (r === 'topcv-cfg') {
      if (req.method === 'POST') {
        if (body.regen) {
          const nk = 'tcv_' + randHex(16);
          await setCfg(db, { topcv_key: nk });
          return json({ ok: true, key: nk });
        }
        const o = {};
        if (typeof body.key === 'string') o.topcv_key = body.key.trim().slice(0, 120);
        if (body.autoMail !== undefined) o.topcv_auto_mail = body.autoMail ? '1' : '0';
        if (typeof body.mailSubj === 'string') o.topcv_mail_subj = body.mailSubj.slice(0, 250);
        if (typeof body.mailBody === 'string') o.topcv_mail_body = body.mailBody.slice(0, 10000);
        await setCfg(db, o);
        return json({ ok: true });
      }
      if (!cfg.topcv_key) { const nk = 'tcv_' + randHex(16); await setCfg(db, { topcv_key: nk }); cfg.topcv_key = nk; }
      const logs = (await db.prepare('SELECT id, tao, event, status, cand_id, name, email, phone, job_id, job_title, ma, err, raw FROM topcv_log ORDER BY id DESC LIMIT 20').all()).results || [];
      const pend = await db.prepare("SELECT COUNT(*) AS n FROM td_ho_so WHERE tok = 'TOPCV'").first();
      return json({
        ok: true,
        key: cfg.topcv_key || '',
        webhookUrl: url.origin + '/api/topcv/webhook',
        autoMail: cfg.topcv_auto_mail === '1',
        mailSubj: cfg.topcv_mail_subj || 'Xác nhận đã nhận hồ sơ ứng tuyển {{vi_tri}} – {{cong_ty}}',
        mailBody: cfg.topcv_mail_body || 'Chào {{ten}},\n\nCảm ơn bạn đã ứng tuyển vị trí {{vi_tri}} qua TopCV tại {{cong_ty}}.\nBộ phận Tuyển dụng đã tiếp nhận hồ sơ của bạn và sẽ liên hệ lại trong thời gian sớm nhất nếu hồ sơ phù hợp.\n\nTrân trọng,\nBộ phận Tuyển dụng',
        pending: Number(pend && pend.n || 0),
        logs
      });
    }
    if (r === 'topcv-pull' && req.method === 'GET') {
      const rs = await db.prepare("SELECT ma, job, du_lieu, cv_ten, cv_loai, cv_size, tao FROM td_ho_so WHERE tok = 'TOPCV' ORDER BY tao LIMIT 30").all();
      return json({ ok: true, ds: (rs.results || []).map(x => ({ ma: x.ma, job: x.job, d: JSON.parse(x.du_lieu || '{}'), cv: { name: x.cv_ten, type: x.cv_loai, size: x.cv_size }, tao: x.tao })) });
    }
    if (r === 'topcv-cv' && req.method === 'GET') {
      const ma = String(url.searchParams.get('ma') || '');
      const h = await db.prepare("SELECT cv_loai, r2_key FROM td_ho_so WHERE ma = ? AND tok = 'TOPCV'").bind(ma).first();
      if (!h) return bad('Không còn CV', 404);
      return tdCvResp(env, db, h, ma);
    }
    if (r === 'topcv-da-lay' && req.method === 'POST') {
      const mas = (Array.isArray(body.ma) ? body.ma : []).map(String).slice(0, 50);
      const own = mas.length ? (await db.prepare("SELECT ma FROM td_ho_so WHERE tok = 'TOPCV' AND ma IN (" + mas.map(() => '?').join(',') + ')').bind(...mas).all()).results.map(x => x.ma) : [];
      await tdDelHs(db, own, env);
      return json({ ok: true, xoa: own.length });
    }
  return null;
}
