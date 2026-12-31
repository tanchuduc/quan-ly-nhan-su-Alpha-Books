/* Web Push (VAPID / RFC 8030, 8291, 8292) helpers. */
import { b64u, unb64u, catBytes, TE } from './helpers.js';

/* ===== 16/11/2026 – THÔNG BÁO ĐẨY (Web Push, chuẩn RFC 8030 / 8291 / 8292) =====
   Khóa VAPID tự tạo lần đầu, lưu trong cfg (vapid_jwk bí mật – không trả ra ngoài). Nội dung mã hóa aes128gcm theo khóa của từng trình duyệt.
   iPhone: chỉ nhận khi đã "Thêm vào MH chính" và iOS 16.4 trở lên. */
export async function vapidKeys(db, cfg) {
  if (cfg.vapid_jwk && cfg.vapid_pub) return { jwk: JSON.parse(cfg.vapid_jwk), pub: cfg.vapid_pub };
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey), pub = b64u(await crypto.subtle.exportKey('raw', kp.publicKey));
  await db.batch([db.prepare("INSERT INTO cfg (k, v) VALUES ('vapid_jwk', ?) ON CONFLICT(k) DO NOTHING").bind(JSON.stringify(jwk)), db.prepare("INSERT INTO cfg (k, v) VALUES ('vapid_pub', ?) ON CONFLICT(k) DO NOTHING").bind(pub)]);
  const r = await db.prepare("SELECT k, v FROM cfg WHERE k IN ('vapid_jwk','vapid_pub')").all(); const m = {}; r.results.forEach(x => { m[x.k] = x.v; }); // hai yêu cầu cùng lúc: lấy bản đã lưu trước
  cfg.vapid_jwk = m.vapid_jwk; cfg.vapid_pub = m.vapid_pub; return { jwk: JSON.parse(m.vapid_jwk), pub: m.vapid_pub };
}
export async function hkdf(salt, ikm, info, bits) { const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, bits)); }
export async function pushEncrypt(p256dh, auth, text) {
  const ua = unb64u(p256dh), sec = unb64u(auth), uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const eph = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), as = new Uint8Array(await crypto.subtle.exportKey('raw', eph.publicKey));
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, eph.privateKey, 256));
  const ikm = await hkdf(sec, ecdh, catBytes(TE.encode('WebPush: info\0'), ua, as), 256), salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await hkdf(salt, ikm, TE.encode('Content-Encoding: aes128gcm\0'), 128), nonce = await hkdf(salt, ikm, TE.encode('Content-Encoding: nonce\0'), 96);
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, catBytes(TE.encode(text), new Uint8Array([2]))));
  const rs = new Uint8Array([0, 0, 16, 0]); // record size 4096
  return catBytes(salt, rs, new Uint8Array([as.length]), as, ct);
}
export async function vapidAuth(V, endpoint, sub) {
  const aud = new URL(endpoint).origin, head = b64u(TE.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), body = b64u(TE.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub })));
  const key = await crypto.subtle.importKey('jwk', V.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, TE.encode(head + '.' + body));
  return 'vapid t=' + head + '.' + body + '.' + b64u(sig) + ', k=' + V.pub;
}
// gửi tới mọi máy đã bật thông báo của các mã NV; máy hết hạn đăng ký (404/410) tự xóa. Lỗi không làm hỏng thao tác chính.
export async function pushTo(db, cfg, origin, mas, msg) {
  try {
    mas = [...new Set((mas || []).filter(Boolean))]; if (!mas.length) return 0;
    const subs = (await db.prepare('SELECT ep, ma, p256dh, auth FROM push_sub WHERE ma IN (' + mas.map(() => '?').join(',') + ')').bind(...mas).all()).results; if (!subs.length) return 0;
    const V = await vapidKeys(db, cfg), text = JSON.stringify(msg); let n = 0;
    await Promise.all(subs.map(async x => {
      try {
        const r = await fetch(x.ep, { method: 'POST', headers: { authorization: await vapidAuth(V, x.ep, origin), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '86400', urgency: 'high' }, body: await pushEncrypt(x.p256dh, x.auth, text) });
        if (r.status === 404 || r.status === 410) await db.prepare('DELETE FROM push_sub WHERE ep = ?').bind(x.ep).run(); else if (r.ok) n++;
      } catch (e) { }
    }));
    return n;
  } catch (e) { return 0; }
}
