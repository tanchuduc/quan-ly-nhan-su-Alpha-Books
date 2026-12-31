/* Shared constants, date/crypto/HTTP/IP/QR/config/punch helpers for Alpha Books HRM Worker. */

import qrcode from '../qrcode.mjs';

import { ALPHA_LOGO_URI } from '../icon.js';



export const VER = '1.0.12';  // 13/11/2026 18:30 (bản 0.8.1 phần mềm): một tài khoản chung – tài khoản có quyền quản trị dùng mật khẩu, trang /quan-tri, dữ liệu phần mềm quản trị lưu trên máy chủ, mã cài đặt lần đầu. Trước: '0.4.6';  // 13/11/2026 14:55: nhiều người có quyền duyệt đơn (ai duyệt trước thì đơn chuyển trạng thái, ghi tên người duyệt) + màn Bộ phận của tôi. Trước: '0.4.5';  // 12/11/2026 22:54: ca có yêu cầu có mặt sớm (som, som_ngay) hiện trên app. Trước: '0.4.4';  // 12/11/2026: hành trình hội nhập trên app nhân viên (đi cùng phần mềm 0.6.1)

// trước: VER '0.4.1'  // 07/11/2026: nối Phần mềm quản lý nhân sự toàn diện (đồng bộ nhân viên, lượt chấm, đơn nghỉ, xác nhận công)
/* 07/11/2026 17:42 – CHẾ ĐỘ BẢN THỬ (để mọi người trải nghiệm, góp ý): bật khi chạy ở tên miền chamcong-thu.* hoặc biến môi trường DEMO=1.
   Không cần mật khẩu trang Quản lý và trang Mã QR chấm công; có sẵn tài khoản nhân viên mẫu (PIN chung DEMO_PIN); khóa các thao tác làm hỏng dữ liệu dùng chung;
   API công khai /api/demo/* để Phần mềm quản lý nhân sự toàn diện (bản thử) kéo lượt chấm, đơn nghỉ về dữ liệu mẫu. Mỗi ngày tự dọn dữ liệu cũ. */

export const DEMO_SEED = '2026-11-11d'; // 16:12: đơn mẫu chờ duyệt, người bàn giao hợp lý ← // 11/11 15:32: hồ sơ, phiếu lương 3 tháng, quản lý trực tiếp, công Xưởng Đóng gói ← // 11/11: thêm Xưởng Đóng gói SG008–SG013 (khối sản xuất, xếp ca) → // 09/11: thêm DS010 bán thời gian, DS011 cộng tác viên → máy chủ thử nạp lại dữ liệu mẫu
export const MAU = 'Dữ liệu mẫu';

// giờ vào/ra tự sinh cho ngày sau ngày chốt dữ liệu mẫu – CÙNG công thức với Phần mềm quản lý nhân sự toàn diện (bcSynRow) để hai bên khớp nhau

export function hm2min(t) { const m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : null; }
export function vnHM(t) { const d = new Date(t + 7 * 3600e3); return String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); }
export function dayT(iso, min) { return Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - VN + min * 6e4; }
export function addIso(iso, k) { const d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + k * 864e5); return d.toISOString().slice(0, 10); }

export function isDemo(env, url) { return env.DEMO === '1' || /^chamcong-thu\./i.test(url.hostname); }
/* ----- 0.4.2: lịch xếp ca ----- */
export const ISO_RE = /^\d{4}-\d{2}-\d{2}$/, MA_RE = /^[^\x00-\x1f<>"'`\\]{1,20}$/; // 18/11/2026 1.0.2: Mã NV linh hoạt (khớp phần mềm), chỉ chặn ký tự đặc biệt nguy hiểm
export function mccMetaCfg(cfg) { try { const o = JSON.parse((cfg && cfg.mcc_meta) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
export function mccHiddenCfg(cfg) { try { const o = JSON.parse((cfg && cfg.mcc_an) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }



// 05/12/2026 (vá 1.0.9): mã người duyệt trong hồ sơ (ql, duyet, xem) đổi IN HOA như Mã NV trên máy chủ – phần mềm đặt Mã NV có chữ thường vẫn duyệt được
export const upMa = x => String(x == null ? '' : x).trim().toUpperCase();

export function jsonOr(v) { if (!v) return null; try { return JSON.parse(v); } catch (e) { return null; } }

export function isoDowW(iso) { return new Date(iso + 'T00:00:00Z').getUTCDay(); }
export function addDaysIso(iso, n) { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
// giờ vào – ra của ca ngày đó: lịch xếp ca (khối sản xuất) → ca theo thứ → ca phòng ban
export function isoMonW(iso) { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.getTime(); }

export const dmVN = iso => String(iso || '').slice(8, 10) + '/' + String(iso || '').slice(5, 7);

export function b64u(buf) { const a = buf instanceof Uint8Array ? buf : new Uint8Array(buf); let s = ''; for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
export function unb64u(t) { t = String(t || '').replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; return b64ToBytes(t); }
export function catBytes(...a) { const n = a.reduce((t, x) => t + x.length, 0), o = new Uint8Array(n); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; }
export const TE = new TextEncoder();

export function later(req, p) { if (req.ctx && req.ctx.waitUntil) req.ctx.waitUntil(p); else return p; }

export function tbLuuThang(cfg) { const m = parseInt(cfg.tb_luu_thang, 10); return [0, 6, 12, 24].includes(m) ? m : 12; }
export const D1_FREE = 500 * 1024 * 1024; // Cloudflare D1 gói miễn phí: 500 MB / database (developers.cloudflare.com/d1/platform/limits)
export async function dbDungLuong(db) {
  let size = 0; try { const m = (await db.prepare('SELECT 1').run()).meta || {}; size = Number(m.size_after) || 0; } catch (e) { }
  const t = await db.prepare("SELECT COUNT(*) AS n, COALESCE(SUM(LENGTH(anh)), 0) + COALESCE(SUM(LENGTH(noi_dung)), 0) AS b FROM tb").first().catch(() => ({ n: 0, b: 0 }));
  return { size, han: D1_FREE, tb_n: t ? t.n : 0, tb_b: t ? t.b : 0, canh_bao: size >= D1_FREE * 0.8 };
}
// 17/11: dọn thông báo quá thời gian lưu (mặc định 12 tháng; 0 = không giới hạn) – chạy 1 lần/ngày trong cron

export function svgEsc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

export const DEMO_TEN = 'Công ty TNHH Mẫu'; // tên công ty dùng ở chế độ chạy thử
export const DEMO_NO = 'Bản thử dùng chung cho mọi người nên không đổi được mục này. Khi triển khai riêng cho công ty, anh/chị đổi được bình thường.';
export const VN = 7 * 3600e3;
export const QR_STEP = 30e3;          // QR đổi mỗi 30 giây
export const QR_GRACE = 5e3;          // mã vừa đổi trong 5 giây vẫn nhận mã ngay trước đó (đang quét đúng lúc đổi)
export const PASS_MS = 120e3;         // quét đúng mã → được 2 phút để đăng nhập/bấm chấm (thẻ qua cửa ký số)
export const DUP_MS = 120e3;          // bấm trùng cùng loại trong 2 phút → không ghi thêm
export const CROSS_DUP_MS = 300e3;    // bấm đảo chiều (vào ↔ ra) dưới 5 phút mà chưa xác nhận → yêu cầu xác nhận
export const DEF = { che_do: 'wifi_hoac_qr', ip_gio: '72', hien_ip: '1', ten_cty: 'Alpha Books', br_ten: 'Alpha Books', br_logo: ALPHA_LOGO_URI };


/* ---------- tiện ích ---------- */

export const enc = new TextEncoder();
export function hex(buf) { return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join(''); }
export function randHex(n) { const a = new Uint8Array(n); crypto.getRandomValues(a); return hex(a); }
export async function sha256(s) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(s))); }

export async function hmac(secret, msg) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(msg)));
}
export function b32(bytes) { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < bytes.length; i++) s += A[bytes[i] & 31]; return s; }
export function json(o, status = 200, headers = {}) {
  return new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
}
export function bad(msg, status = 400) { return json({ ok: false, loi: msg }, status); }
/* 0.3.1: API đồng bộ cho Phần mềm quản lý nhân sự toàn diện (chạy trên trình duyệt của kế toán, khác tên miền) – xác thực bằng Mã kết nối, không dùng cookie */
export const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'authorization, content-type', 'access-control-max-age': '86400' };
export function jc(o, status = 200) { return json(o, status, CORS); }
export function isoVN(t) { const q = vnParts(t); return q.y + '-' + q.m + '-' + q.d; }
export function cookies(req) { const o = {}; (req.headers.get('cookie') || '').split(/;\s*/).forEach(p => { const i = p.indexOf('='); if (i > 0) o[p.slice(0, i)] = decodeURIComponent(p.slice(i + 1)); }); return o; }
export function setCookie(name, val, maxAge) { return name + '=' + encodeURIComponent(val) + '; Path=/; Max-Age=' + maxAge + '; HttpOnly; Secure; SameSite=Lax'; }
export function vnDayStart(t) { return Math.floor((t + VN) / 864e5) * 864e5 - VN; }
export function pad(n) { return String(n).padStart(2, '0'); }
export function vnParts(t) { const d = new Date(t + VN); return { d: pad(d.getUTCDate()), m: pad(d.getUTCMonth() + 1), y: d.getUTCFullYear(), h: pad(d.getUTCHours()), mi: pad(d.getUTCMinutes()), s: pad(d.getUTCSeconds()) }; }
export function shortUA(ua) {
  ua = ua || '';
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : 'Khác';
  const br = /EdgA?\//.test(ua) ? 'Edge' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Zalo/i.test(ua) ? 'Zalo' : /Safari\//.test(ua) ? 'Safari' : 'Trình duyệt khác';
  return os + ' · ' + br;
}


/* ---------- IP ---------- */

export function safeEq(a, b) {
  const ea = enc.encode(String(a || ''));
  const eb = enc.encode(String(b || ''));
  const len = Math.max(ea.length, eb.length);
  let diff = ea.length ^ eb.length;
  for (let i = 0; i < len; i++) diff |= (ea[i] || 0) ^ (eb[i] || 0);
  return ea.length > 0 && diff === 0;
}
export function clientIP(req, env) {
  if (env.DEV === '1' && req.headers.get('x-test-ip')) return req.headers.get('x-test-ip');
  // Tạm thời: khi chạy qua Vercel rewrite, cf-connecting-ip là IP node AWS của Vercel.
  // Ưu tiên IP gốc từ header Vercel chuyển tiếp. Khi gắn thẳng domain vào Cloudflare thì bỏ đoạn này.
  const vff = (req.headers.get('x-vercel-forwarded-for') || '').split(',')[0].trim();
  if (vff) return vff;
  if (req.headers.get('x-vercel-id')) {
    const xr = (req.headers.get('x-real-ip') || '').trim();
    if (xr) return xr;
    const xff = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
    if (xff) return xff;
  }
  const cf = (req.headers.get('cf-connecting-ip') || '').trim();
  if (cf) return cf;
  return (req.headers.get('x-real-ip') || '').trim();
}
export function expandV6(ip) {
  ip = ip.split('%')[0].toLowerCase();
  if (ip.includes('.')) return null; // IPv4 nhúng – bỏ qua
  const [h, t] = ip.split('::');
  const hp = h ? h.split(':') : [], tp = t !== undefined ? (t ? t.split(':') : []) : null;
  let parts = tp === null ? hp : hp.concat(Array(8 - hp.length - tp.length).fill('0'), tp);
  if (parts.length !== 8) return null;
  return parts.map(p => p.padStart(4, '0'));
}
export function ipKind(ip) { return ip.includes(':') ? 'IPv6' : 'IPv4'; }
export function sameNet(a, b) {
  if (!a || !b) return false;
  if (ipKind(a) !== ipKind(b)) return false;
  if (ipKind(a) === 'IPv4') return a === b;
  const x = expandV6(a), y = expandV6(b);
  if (!x || !y) return a === b;
  return x.slice(0, 4).join(':') === y.slice(0, 4).join(':'); // cùng dải /64
}
export async function officeIPs(db, cfg, now) {
  const { results } = await db.prepare('SELECT ip, nguon, first, last, dd FROM ip_vp ORDER BY last DESC').all();
  return results.map(r => ({ ...r, hieu_luc: r.nguon === 'tay' }));
}
export function matchOffice(ip, list) { return list.some(r => r.hieu_luc && sameNet(ip, r.ip)); }


/* ---------- cấu hình, phiên ---------- */
// 23/12/2026: cache cfg 15 giây trong isolate (chỉ dùng cho request thường + trang HTML) – getCfg được gọi ở MỌI request, đọc lại cả bảng cfg tốn rows_read.
// Cron, webhook Zalo… vẫn đọc mới (useCache = false). setCfg / đếm sai mật khẩu xóa cache ngay.

export let cfgCache = null, cfgCacheAt = 0;
export const CFG_TTL = 15e3;
export function cfgBust() { cfgCache = null; cfgCacheAt = 0; }
export async function getCfg(db, useCache) {
  if (useCache && cfgCache && Date.now() - cfgCacheAt < CFG_TTL) return { ...cfgCache };
  const { results } = await db.prepare('SELECT k, v FROM cfg').all();
  const o = { ...DEF }; results.forEach(r => { o[r.k] = r.v; });
  cfgCache = o; cfgCacheAt = Date.now();
  return { ...o };
}
// Tên miền đăng ký được từ hostname (bỏ www/sub, giữ đuôi 2 cấp kiểu .com.vn). workers.dev, pages.dev, localhost, IP → '' (không tự nhận được)
export function regDomain(h) {
  h = String(h || '').toLowerCase();
  if (!h || h === 'localhost' || /^[\d.:]+$/.test(h) || /(^|\.)(workers|pages)\.dev$/.test(h) || !h.includes('.')) return '';
  const p = h.split('.'), two = /^(com|net|org|edu|gov|ac|co|info|biz|name|pro|health|int)$/;
  return p.length >= 3 && two.test(p[p.length - 2]) && p[p.length - 1].length === 2 ? p.slice(-3).join('.') : p.slice(-2).join('.');
}
export async function setCfg(db, obj) {
  cfgBust();
  await db.batch(Object.entries(obj).map(([k, v]) => db.prepare('INSERT INTO cfg (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v').bind(k, String(v))));
}

/* ---------- QR động ---------- */

export async function qrToken(secret, w) { return b32((await hmac(secret, 'qr:' + w)).slice(0, 12)); }
export async function verifyQR(secret, t, now) {
  if (!t || !secret) return false;
  const w = Math.floor(now / QR_STEP);
  if (t === await qrToken(secret, w)) return true;
  return now - w * QR_STEP < QR_GRACE && t === await qrToken(secret, w - 1);
}
/* Quét QR hợp lệ (kiểm tra NGAY lúc mở link) → nhận "thẻ qua cửa" ký số, dùng để bấm chấm trong 2 phút. */
export async function makePass(secret, now) { return now + '.' + b32(await hmac(secret, 'pass:' + now)); }
export async function verifyPass(secret, p, now) {
  const m = /^(\d{13})\.([A-Z2-9]+)$/.exec(String(p || ''));
  if (!m || !secret) return false;
  const t0 = Number(m[1]);
  if (t0 > now + 5e3 || now - t0 > PASS_MS) return false;
  return m[2] === b32(await hmac(secret, 'pass:' + t0));
}
export function qrSvg(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); }


/* ---------- dữ liệu chấm ---------- */

export async function punchesBetween(db, from, to, ma) {
  const sql = 'SELECT c.id, c.ma, n.ten, c.t, c.loai, c.cach, c.ip, c.wifi, c.tb, c.may, c.ghi, c.huy, c.nguoi FROM cham c LEFT JOIN nv n ON n.ma = c.ma WHERE c.t >= ? AND c.t < ?' + (ma ? ' AND c.ma = ?' : '') + ' ORDER BY c.t';
  const st = ma ? db.prepare(sql).bind(from, to, ma) : db.prepare(sql).bind(from, to);
  return (await st.all()).results;
}
export const chamDoi = db => db.prepare("INSERT INTO cfg (k, v) VALUES ('cham_v', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(String(Date.now()));
export async function logReject(db, ma, ip, lyDo, req) {
  await db.prepare('INSERT INTO tu_choi (t, ma, ip, ly_do, tb, may) VALUES (?, ?, ?, ?, ?, ?)').bind(Date.now(), ma || null, ip, lyDo, shortUA(req.headers.get('user-agent')), req.may || null).run();
}
export async function noteDevice(db, req, ma, kind) {
  if (!req.may || !ma) return;
  const now = Date.now(), dn = kind === 'dn' ? 1 : 0, ch = kind === 'cham' ? 1 : 0;
  await db.prepare('INSERT INTO may_nv (may, ma, nhan, first, last, so_dn, so_cham) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(may, ma) DO UPDATE SET last = excluded.last, nhan = excluded.nhan, so_dn = so_dn + excluded.so_dn, so_cham = so_cham + excluded.so_cham')
    .bind(req.may, ma, shortUA(req.headers.get('user-agent')), now, now, dn, ch).run();
}
/* Máy dùng chung: một mã máy gắn với ≥ 2 nhân viên, trừ máy quản lý đã đánh dấu "đã kiểm tra" */
export async function sharedDevices(db) {
  const { results } = await db.prepare('SELECT m.may, m.ma, n.ten, m.nhan, m.first, m.last, m.so_dn, m.so_cham, b.ghi AS bo_qua_ghi, b.t AS bo_qua_t FROM may_nv m LEFT JOIN nv n ON n.ma = m.ma LEFT JOIN may_bo_qua b ON b.may = m.may WHERE m.may IN (SELECT may FROM may_nv GROUP BY may HAVING COUNT(*) > 1) ORDER BY m.may, m.first').all();
  const by = {};
  results.forEach(r => { const o = by[r.may] || (by[r.may] = { may: r.may, nhan: r.nhan, last: 0, bo_qua: r.bo_qua_t ? { ghi: r.bo_qua_ghi, t: r.bo_qua_t } : null, nv: [] }); o.nv.push({ ma: r.ma, ten: r.ten || r.ma, first: r.first, last: r.last, so_dn: r.so_dn, so_cham: r.so_cham }); if (r.last > o.last) { o.last = r.last; o.nhan = r.nhan; } });
  return Object.values(by).sort((a, b) => b.last - a.last);
}


export async function qtKvText(db, k) { return (await db.prepare('SELECT v FROM qt_part WHERE k = ? ORDER BY i').bind(k).all()).results.map(x => x.v).join(''); }
export async function gunzipB64(b64) { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
export async function gzipB64(txt) { const u8 = new Uint8Array(await new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); let o = ''; for (let i = 0; i < u8.length; i += 0x8000) o += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(o); }

export function fmtShort(t) { const q = vnParts(t); return q.h + ':' + q.mi + ' ' + q.d + '/' + q.m; }

export function htmlEsc(s) { return String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch])); }

export function b64ToBytes(b64) { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
