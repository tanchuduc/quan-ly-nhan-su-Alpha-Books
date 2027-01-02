/* Alpha Books HRM – Cloudflare Worker entrypoint.
   Core logic is modularized under ./core/*; static assets are served via env.ASSETS.
   This file handles page rendering, top-level /api/* dispatching, and fetch/scheduled exports. */
import { handleHubApi } from './modules/hub-router.js';
import { adjustCoin } from './modules/kudos.js';
import { troLy } from './tro-ly.js';
import { getPublicThemeConfig } from './theme-config.js';
import { ensureSchema } from './core/schema.js';
import { loadAssetText, serveAsset } from './core/assets.js';
import {
  VER, isDemo, clientIP, safeEq, json, bad, cookies, randHex,
  getCfg, setCfg, isoVN, upMa, later, htmlEsc, b64ToBytes, qrSvg,
} from './core/helpers.js';
import {
  hashPin, hashPw, checkPw, session, newSession, qtUser, qtScope, qtLog, checkIpRateLimit,
} from './core/auth.js';
import { demoPrep, loadDemoData } from './core/demo.js';
import { hsLite } from './core/hr.js';
import { tbHop, tbNguoiNhan } from './core/notify.js';
import { pushTo } from './core/push.js';
import { parseMailSenders, resolveMailSender } from './core/mail.js';
import { tdTrang, tdNop, tdCongApi, topcvWebhook } from './core/recruitment.js';
import { bcCron, zaloWebhook, scheduled } from './core/cron.js';
import { handleDemoApi } from './core/routes-demo.js';
import { handleSyncApi } from './core/routes-sync.js';
import { handleQtApi } from './core/routes-qt.js';
import { handleQlApi } from './core/routes-ql.js';
import { handleAppApi } from './core/routes-app.js';

export {
  ensureSchema, clientIP, safeEq,
  hashPin, hashPw, checkPw, session, newSession, qtUser, qtScope, qtLog, checkIpRateLimit,
  parseMailSenders, resolveMailSender, topcvWebhook, bcCron,
};

async function api(req, env, url) {
  const db = env.DB; await ensureSchema(db);
  const p = url.pathname, now = Date.now(), ip = clientIP(req, env);
  if (p === '/api/topcv/webhook') return topcvWebhook(db, req, url, env);
  if (p === '/api/zalo/webhook' && req.method === 'POST') return zaloWebhook(db, env, req);
  /* ----- 17/11: CỔNG TUYỂN DỤNG CỦA CÔNG TY – ứng viên nộp (công khai), phần mềm đưa trang lên / lấy hồ sơ (cần đăng nhập Phần mềm quản lý nhân sự toàn diện trên máy chủ này) ----- */
  if (p === '/api/ung-tuyen' || p === '/api/cong' || p.startsWith('/api/cong/')) { // đọc thân yêu cầu riêng (multipart / JSON) nên đặt trước phần đọc body chung
    if (isDemo(env, url)) return json({ ok: false, msg: 'Chức năng cổng tuyển dụng chỉ dùng trên máy chủ riêng của công ty.' }, 404);
    if (p === '/api/ung-tuyen' && req.method === 'POST') return tdNop(db, req, env);
    if (p === '/api/cong' || p.startsWith('/api/cong/')) { const U = await qtUser(db, req); if (!U) return json({ ok: false, msg: 'Phiên đăng nhập đã hết – đăng nhập lại Phần mềm quản lý nhân sự toàn diện.', loi: 'Phiên đăng nhập đã hết.' }, 401); return tdCongApi(db, req, url, p, env); }
  }
  const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  let cfg = await getCfg(db, true);
  const demo = isDemo(env, url);
  if (demo) await loadDemoData(env);
  if (demo && await demoPrep(db, cfg, now, env)) cfg = await getCfg(db);
  if (demo && cfg.demo_host !== '1') { await setCfg(db, { demo_host: '1' }); cfg = await getCfg(db); } // 16/11: hẹn giờ gửi báo cáo cần biết đây là máy chủ thử
  const isSetup = !!cfg.ql_pin;
  const sess = vai => demo && (vai === 'ql' || vai === 'tram') ? Promise.resolve({ vai, demo: true }) : session(db, req, vai); // bản thử: không cần mật khẩu quản lý / kích hoạt màn hình chung

  if (p.startsWith('/api/hub/') || p.startsWith('/api/qt/hub/')) {
    const response = await handleHubApi({ req, env, url, p, db, now, body, cfg, sess, qtUser, qtScope, qtLog, getCfg, setCfg, ensureSchema, isoVN, upMa, json, hsLite, tbHop, tbNguoiNhan, pushTo, later, randHex, demo, b64ToBytes, adjustCoin });
    if (response !== null) return response;
  }

  /* ----- 22/12/2026: Trợ lý Alpha HR – chỉ tài khoản quản trị; không truy vấn D1, chỉ gửi câu hỏi + tài liệu hướng dẫn cho AI ----- */
  if (p === '/api/tro-ly') {
    if (req.method !== 'POST') return bad('Chỉ hỗ trợ POST.', 405);
    if (demo) return bad('Bản thử không có Trợ lý.', 404);
    const U = await qtUser(db, req);
    if (!U) return json({ ok: false, loi: 'Phiên đăng nhập đã hết – đăng nhập lại Cổng Quản trị.' }, 401);
    const r = await troLy({ env, U, body, docs: { hr: await loadAssetText(env, '/_internal/huong-dan-hr.html'), nv: await loadAssetText(env, '/_internal/huong-dan.html') }, now });
    return json(r.body, r.status);
  }

  /* ----- BẢN THỬ: API công khai cho Phần mềm quản lý nhân sự toàn diện (bản thử, chạy file trên máy người dùng) ----- */
  if (p.startsWith('/api/demo/')) return handleDemoApi({ req, env, url, p, db, cfg, body, now, ip });
  if (p.startsWith('/api/sync/')) return handleSyncApi({ req, env, url, p, db, cfg, body, now, ip, demo });
  if (p.startsWith('/api/qt/')) return handleQtApi({ req, env, url, p, db, cfg, body, now, ip, demo, isSetup });
  const appRes = await handleAppApi({ req, env, url, p, db, cfg, body, now, ip, demo, isSetup, sess });
  if (appRes) return appRes;
  if (p.startsWith('/api/ql/')) {
    const qlRes = await handleQlApi({ req, env, url, p, db, cfg, body, now, ip, demo, sess });
    if (qlRes) return qlRes;
  }
  return bad('Không có địa chỉ này.', 404);
}

/* ---------- trang ---------- */
// 16/11/2026: service worker CHỈ để nhận thông báo đẩy – không lưu đệm trang (tránh app cũ)
const SW_JS = `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { t: 'Alpha Books HR', b: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.t || 'Alpha Books HR', { body: d.b || '', icon: '/icon.png', badge: '/icon.png', tag: d.tag || undefined, data: { u: d.u || '/' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const u = new URL((e.notification.data && e.notification.data.u) || '/', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => { for (const w of ws) { if (w.url.startsWith(self.location.origin)) return w.focus().then(c => c && c.navigate ? c.navigate(u) : c).catch(() => self.clients.openWindow(u)); } return self.clients.openWindow(u); }));
});`;
async function brCfg(env) { try { await ensureSchema(env.DB); return await getCfg(env.DB, true); } catch (e) { return {}; } } // 16/11/2026: thương hiệu riêng (br_ten, br_logo) lưu từ Cài đặt → Thương hiệu
function brJs(c) { return JSON.stringify({ name: c.br_ten || '', logo: c.br_logo ? '/logo.' + ((/^data:image\/(png|webp|jpeg|svg\+xml)/.exec(c.br_logo) || [])[1] || 'png').replace('jpeg', 'jpg').replace('svg+xml', 'svg') : '', cty: c.ten_cty || '' }).replace(/</g, '\\u003c'); }
const MANIFEST = JSON.stringify({ name: 'Alpha Books HR · Cổng thông tin nhân sự', short_name: 'Alpha Books HR', start_url: '/', scope: '/', display: 'standalone', background_color: '#FBF7F2', theme_color: '#F47830', icons: [{ src: '/icon.png', sizes: '512x512', type: 'image/png' }, { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }] });
const SEC = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'x-frame-options': 'DENY', 'permissions-policy': 'camera=(), microphone=(), geolocation=()' };

export default {
  scheduled,
  async fetch(req, env, ctx) {
    const url = new URL(req.url); req.ctx = ctx;
    const xfh = (req.headers.get('x-forwarded-host') || '').split(',')[0].trim();
    if (/^[a-z0-9.-]+\.alphabooks\.vn$/i.test(xfh)) { url.host = xfh; url.protocol = 'https:'; }
    let may = cookies(req).qtt_may, newMay = false;
    if (!/^[0-9a-f]{16}$/.test(may || '')) { may = randHex(8); newMay = true; }
    req.may = may;
    const withMay = res => { if (newMay) res.headers.append('set-cookie', 'qtt_may=' + may + '; Path=/; Max-Age=' + (2 * 365 * 864e2) + '; HttpOnly; Secure; SameSite=Lax'); return res; };
    try {
      if (url.pathname.startsWith('/api/')) return withMay(await api(req, env, url));
      if (url.pathname === '/sw.js') return new Response(SW_JS, { headers: { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-cache', 'service-worker-allowed': '/' } }); // 16/11: thông báo đẩy
      if (url.pathname === '/manifest.webmanifest') { const m = JSON.parse(MANIFEST), c = isDemo(env, url) ? {} : await brCfg(env); const nm = (c.br_ten || c.ten_cty || '').slice(0, 40); if (nm) { const hr = /HR/i.test(nm) ? nm : nm + ' HR'; m.name = hr + ' · Cổng thông tin nhân sự'; m.short_name = hr.slice(0, 24); } const lg = /^data:image\/(png|webp|jpeg);base64,/.exec(c.br_logo || ''); if (lg) m.icons.unshift({ src: '/logo.' + (lg[1] === 'jpeg' ? 'jpg' : lg[1]), sizes: 'any', type: 'image/' + lg[1] }); return new Response(JSON.stringify(m), { headers: { 'content-type': 'application/manifest+json', 'cache-control': 'private, max-age=600', 'vercel-cdn-cache-control': 'no-store', 'vary': 'Accept-Encoding' } }); }
      if (/^\/logo\.(png|webp|jpg|svg)$/.test(url.pathname)) { const c = await brCfg(env), lg = /^data:(image\/[a-z+]+);base64,(.*)$/.exec(c.br_logo || ''); if (!lg) return new Response('', { status: 404 }); return new Response(b64ToBytes(lg[2]), { headers: { 'content-type': lg[1], 'cache-control': 'private, max-age=600', 'vercel-cdn-cache-control': 'no-store', 'vary': 'Accept-Encoding' } }); }
      if (url.pathname === '/icon.png') return serveAsset(env, req, '/icon.png', { 'content-type': 'image/png', 'cache-control': 'private, max-age=86400', 'vercel-cdn-cache-control': 'no-store' });
      if (url.pathname === '/font/tay-latin.woff2' || url.pathname === '/font/tay-vi.woff2') return serveAsset(env, req, url.pathname, { 'content-type': 'font/woff2', 'cache-control': 'private, max-age=2592000, immutable', 'vercel-cdn-cache-control': 'no-store' });
      if (url.pathname === '/qr-app.svg') return new Response(qrSvg(url.origin + '/'), { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'private, max-age=3600', 'vercel-cdn-cache-control': 'no-store', 'vary': 'Accept-Encoding', 'access-control-allow-origin': '*' } }); // 12/11: mã QR mở app nhân viên (phần mềm hiện ở trang Ứng dụng nhân viên)
      if (url.pathname === '/icon.svg') return serveAsset(env, req, '/icon.svg', { 'content-type': 'image/svg+xml', 'cache-control': 'private, max-age=86400', 'vercel-cdn-cache-control': 'no-store', 'vary': 'Accept-Encoding' });
      if (url.pathname === '/alpha-theme.css') return serveAsset(env, req, '/alpha-theme.css', { 'content-type': 'text/css; charset=utf-8', 'cache-control': 'no-cache' });
      if (url.pathname === '/alpha-ux.js') return serveAsset(env, req, '/alpha-ux.js', { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'no-cache' });
      if (/^\/huong-dan\/?$/.test(url.pathname)) return serveAsset(env, req, '/_internal/huong-dan.html', { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' });
      // 22/12/2026: /huong-dan = hướng dẫn DUY NHẤT cho nhân viên (đã gửi toàn công ty); /huong-dan-hr = cẩm nang bàn giao & vận hành cho HCNS/Admin; /huong-dan-nhan-vien đã bỏ -> chuyển về /huong-dan
      // TẠM THỜI: vercel.json (gốc repo) đang rewrite /huong-dan → worker /huong-dan-nhan-vien; chuyển hướng ở đây sẽ gây vòng lặp. Sau khi vercel.json bỏ 2 rewrite đó, đổi lại thành Response.redirect(url.origin + '/huong-dan', 301).
      if (/^\/huong-dan-nhan-vien\/?$/.test(url.pathname)) return serveAsset(env, req, '/_internal/huong-dan.html', { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' });
      if (/^\/huong-dan-hr\/?$/.test(url.pathname)) return serveAsset(env, req, '/_internal/huong-dan-hr.html', { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' });
      if ((url.pathname.startsWith('/pm/') || url.pathname.startsWith('/app/')) && env.ASSETS) {
        // Dùng private + Vercel-CDN-Cache-Control: no-store + Vary: Accept-Encoding để tránh Vercel proxy
        // cache bản nén zstd (từ Chrome) rồi trả nhầm cho Safari iOS (không hỗ trợ zstd).
        const hdrs = {
          'cache-control': url.searchParams.has('v') ? 'private, max-age=31536000, immutable' : 'private, max-age=86400',
          'vercel-cdn-cache-control': 'no-store',
          'vary': 'Accept-Encoding',
        };
        if (url.pathname.endsWith('.js')) hdrs['content-type'] = 'application/javascript; charset=utf-8';
        else if (url.pathname.endsWith('.css')) hdrs['content-type'] = 'text/css; charset=utf-8';
        return serveAsset(env, req, null, hdrs);
      }
      if ((url.pathname.startsWith('/modules/') || url.pathname.startsWith('/hd-img/') || url.pathname === '/chung-nhan-bg.jpg') && env.ASSETS) {
        return serveAsset(env, req, null, { 'vercel-cdn-cache-control': 'no-store', 'vary': 'Accept-Encoding' });
      }
      if (/^\/phan-mem\/?$/.test(url.pathname) && isDemo(env, url)) return serveAsset(env, req, '/_internal/phan-mem.html', { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin' });
      // 13/11/2026: trang quản trị của đơn vị = Phần mềm quản lý nhân sự toàn diện chạy ngay trên máy chủ này, dữ liệu lưu trên máy chủ (bản thử: chuyển sang /phan-mem dùng dữ liệu mẫu)
      if (/^\/quan-tri\/?$/.test(url.pathname)) {
        if (isDemo(env, url)) return Response.redirect(url.origin + '/phan-mem' + url.search, 302);
        const sv = '<script>window.QTT_SV=' + JSON.stringify({ v: VER, api: '/api/qt/' }) + ';window.QTT_BR=' + brJs(await brCfg(env)) + ';</script>';
        const qtHtml = (await loadAssetText(env, '/_internal/phan-mem.html'))
          .replace(/<head([^>]*)>/i, m => m + sv)
          .replace('</head>', '<link rel="stylesheet" href="/modules/hub.css?v=' + VER + '-4">\n</head>')
          .replace(/<\/body>\s*<\/html>\s*$/i, '<script src="/alpha-ux.js?v=' + VER + '-6"></script>\n<script defer src="/modules/hub-loader.js?v=' + VER + '-4"></script>\n</body>\n</html>');
        return withMay(new Response(qtHtml, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...SEC } }));
      }
      if (/^\/og-(ql|nv)\.jpg$/.test(url.pathname) && isDemo(env, url)) return serveAsset(env, req, url.pathname, { 'content-type': 'image/jpeg', 'cache-control': 'max-age=86400' });
      if (/^\/tuyen-dung(\/|$)/.test(url.pathname) && !isDemo(env, url)) { await ensureSchema(env.DB); const r = await tdTrang(env.DB, url, env); if (r) return r; } // 17/11: cổng tuyển dụng của công ty
      const ROUTES = { '/': 'nv', '/q': 'q', '/tram': 'tram', '/quan-ly': 'ql' };
      const route = ROUTES[url.pathname.replace(/\/+$/, '') || '/'];
      if (!route) return new Response('Không có trang này', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      let html = (await loadAssetText(env, '/_internal/app.html')).replace('{{ROUTE}}', route).replace(/{{VER}}/g, VER);
      html = html.replace('</head>', '<link rel="stylesheet" href="/alpha-theme.css?v=' + VER + '-6">\n<script src="/alpha-ux.js?v=' + VER + '-6"></script>\n</head>');
      if (route === 'nv') {
        const tc = isDemo(env, url) ? {} : await brCfg(env);
        const pubTheme = getPublicThemeConfig(tc, Date.now());
        const bootJs = JSON.stringify(pubTheme).replace(/</g, '\\u003c');
        // Employee bootstrap must precede the saved color-mode script to avoid a dark first paint.
        html = html.replace(/<head([^>]*)>/i, m => m + '<script>window.ALPHA_THEME_BOOT=' + bootJs + ';</script>');
        const seasonAttr = pubTheme.active && pubTheme.preset !== 'default' ? ' data-season="' + htmlEsc(pubTheme.preset) + '"' + (pubTheme.effects && pubTheme.effects.dock === false ? ' data-season-dock="off"' : '') : '';
        if (seasonAttr) html = html.replace(/<html([^>]*)>/i, '<html$1' + seasonAttr + '>');
        const presetCss = pubTheme.active && pubTheme.preset !== 'default'
          ? '<link rel="stylesheet" href="/modules/theme/presets/' + htmlEsc(pubTheme.preset) + '.css?v=' + VER + '-12">\n'
          : '';
        html = html.replace('</head>', '<link rel="stylesheet" href="/modules/hub.css?v=' + VER + '-9">\n<link rel="stylesheet" href="/modules/theme/theme-base.css?v=' + VER + '-12">\n' + presetCss + '<script defer src="/modules/theme/theme-engine.js?v=' + VER + '-13"></script>\n<script defer src="/modules/hub-loader.js?v=' + VER + '-7"></script>\n</head>');
      }
      if (!isDemo(env, url)) {
        const c = await brCfg(env), nm = (c.br_ten || c.ten_cty || '').slice(0, 40), lg = /^data:image\/(png|webp|jpeg|svg\+xml);base64,/.exec(c.br_logo || '');
        const brand = nm || 'Alpha Books';
        const hrBrand = /HR/i.test(brand) ? brand : brand + ' HR';
        const pageTitle = route === 'ql' ? 'Quản lý · ' + hrBrand : hrBrand + ' · Cổng thông tin nhân sự';
        const pageDesc = 'Cổng thông tin nhân sự nội bộ ' + brand + ' — Chấm công, đơn từ, bảng công, đào tạo và kết nối nội bộ.';
        const ogImg = (lg && lg[1] !== 'svg+xml') ? (url.origin + '/logo.' + (lg[1] === 'jpeg' ? 'jpg' : lg[1])) : (url.origin + '/icon.png');
        const metaTags = '<title>' + htmlEsc(pageTitle) + '</title>\n'
          + '<meta name="description" content="' + htmlEsc(pageDesc) + '">\n'
          + '<meta property="og:type" content="website">\n'
          + '<meta property="og:site_name" content="' + htmlEsc(hrBrand) + '">\n'
          + '<meta property="og:title" content="' + htmlEsc(pageTitle) + '">\n'
          + '<meta property="og:description" content="' + htmlEsc(pageDesc) + '">\n'
          + '<meta property="og:url" content="' + htmlEsc(url.origin + url.pathname) + '">\n'
          + '<meta property="og:image" content="' + htmlEsc(ogImg) + '">\n'
          + '<meta property="og:locale" content="vi_VN">\n'
          + '<meta name="twitter:card" content="summary">\n'
          + '<meta name="twitter:title" content="' + htmlEsc(pageTitle) + '">\n'
          + '<meta name="twitter:description" content="' + htmlEsc(pageDesc) + '">';
        html = html.replace('<title>Alpha Books HR · Cổng thông tin nhân sự</title>', metaTags);
        if (nm) html = html.replace('content="Alpha Books HR">', 'content="' + htmlEsc(hrBrand.slice(0, 24)) + '">');
        if (lg) { const ext = lg[1] === 'jpeg' ? 'jpg' : lg[1] === 'svg+xml' ? 'svg' : lg[1]; html = html.replace('<link rel="icon" href="/icon.svg" type="image/svg+xml">', '<link rel="icon" href="/logo.' + ext + '">'); }
        html = html.replace('</head>', '<script>window.QTT_BR=' + brJs(c) + ';</script>\n</head>');
      } // 16/11/2026: thương hiệu riêng + Open Graph khi chia sẻ link
      // 08/11: thẻ chia sẻ (tiêu đề + ảnh) khi dán link bản chạy thử lên Facebook/Zalo – chỉ ở bản thử, máy chủ của công ty không có
      if (isDemo(env, url) && (route === 'ql' || route === 'nv')) {
        const og = route === 'ql'
          ? { t: 'Trang quản lý chấm công – bản chạy thử', d: 'Thiết lập mạng Wi‑Fi văn phòng, xem lượt chấm của nhân viên. Dữ liệu mẫu – Alpha Books HR.', i: '/og-ql.jpg', u: '/quan-ly' }
          : { t: 'App cho nhân viên – bản chạy thử', d: 'Chấm công, xem công từng ngày, gửi đơn nghỉ cho quản lý duyệt, xem lương cả năm, hồ sơ của mình – ngay trên điện thoại. Dữ liệu mẫu – Alpha Books HR.', i: '/og-nv.jpg?v=0511', u: '/' };
        const o = url.origin;
        html = html.replace('<title>Alpha Books HR · Cổng thông tin nhân sự</title>', '<title>' + og.t + '</title>\n<meta name="description" content="' + og.d + '">\n<meta property="og:type" content="website">\n<meta property="og:site_name" content="Alpha Books HR">\n<meta property="og:title" content="' + og.t + '">\n<meta property="og:description" content="' + og.d + '">\n<meta property="og:url" content="' + o + og.u + '">\n<meta property="og:image" content="' + o + og.i + '?v=0811">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:locale" content="vi_VN">\n<meta name="twitter:card" content="summary_large_image">');
      }
      return withMay(new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...SEC } }));
    } catch (e) {
      return json({ ok: false, loi: 'Lỗi máy chủ: ' + (e && e.message || e) }, 500);
    }
  }
};
