// Callers must authorize access before reading or writing media.
const MIME_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
  'text/plain': 'txt'
};

export function hasR2(env) {
  return Boolean(env && env.R2_MEDIA);
}

export function isSafeMediaKey(key) {
  if (typeof key !== 'string' || !key || key.length > 512) return false;
  if (key.startsWith('/') || key.includes('\\') || key.includes('..')) return false;
  return !/[\x00-\x1f\x7f]/.test(key);
}

export function extFromMime(mime) {
  const norm = String(mime || '').trim().toLowerCase();
  return MIME_EXT[norm] || 'bin';
}

export function bytesToBase64(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const chunk = 0x8000;
  let binary = '';
  for (let i = 0; i < u8.length; i += chunk) {
    binary += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(b64) {
  const s = atob(String(b64 || '').replace(/\s+/g, ''));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

export function parseDataUrl(value, opts = {}) {
  if (typeof value !== 'string') return null;
  if (opts.maxLength && value.length > opts.maxLength) return null;
  const match = /^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(value);
  if (!match) return null;
  const mime = match[1].toLowerCase();
  if (Array.isArray(opts.allowedTypes) && !opts.allowedTypes.includes(mime)) return null;
  const base64 = match[2].replace(/\s+/g, '');
  if (!base64) return null;
  let bytes;
  try { bytes = base64ToBytes(base64); } catch { return null; }
  if (!bytes.length || (opts.maxBytes && bytes.length > opts.maxBytes)) return null;
  return { mime, ext: extFromMime(mime), base64, bytes };
}

export async function putMedia(env, key, data, contentType) {
  if (!hasR2(env)) return { storage: 'fallback', key: null };
  if (!isSafeMediaKey(key)) throw new Error('Invalid R2 media key');
  await env.R2_MEDIA.put(key, data, {
    httpMetadata: { contentType: contentType || 'application/octet-stream' }
  });
  return { storage: 'r2', key };
}

export async function getMediaResponse(env, key, opts = {}) {
  if (!hasR2(env) || !isSafeMediaKey(key)) return null;
  const object = await env.R2_MEDIA.get(key);
  if (!object) return null;
  const headers = new Headers();
  if (typeof object.writeHttpMetadata === 'function') object.writeHttpMetadata(headers);
  else if (object.httpMetadata && object.httpMetadata.contentType) headers.set('content-type', object.httpMetadata.contentType);
  if (opts.contentType) headers.set('content-type', opts.contentType);
  else if (!headers.has('content-type')) headers.set('content-type', 'application/octet-stream');
  if (opts.contentDisposition) headers.set('content-disposition', opts.contentDisposition);
  if (opts.csp) headers.set('content-security-policy', opts.csp);
  headers.set('cache-control', opts.cacheControl || 'private, max-age=3600');
  headers.set('x-content-type-options', 'nosniff');
  if (object.httpEtag) headers.set('etag', object.httpEtag);
  return new Response(object.body, { headers });
}

export async function getMediaBytes(env, key) {
  if (!hasR2(env) || !isSafeMediaKey(key)) return null;
  const object = await env.R2_MEDIA.get(key);
  if (!object) return null;
  let bytes;
  if (typeof object.arrayBuffer === 'function') {
    bytes = new Uint8Array(await object.arrayBuffer());
  } else if (object.body instanceof Uint8Array) {
    bytes = object.body;
  } else if (object.body instanceof ArrayBuffer) {
    bytes = new Uint8Array(object.body);
  } else if (object.body != null) {
    bytes = new Uint8Array(await new Response(object.body).arrayBuffer());
  } else {
    return null;
  }
  const contentType = (object.httpMetadata && object.httpMetadata.contentType) || 'application/octet-stream';
  return { bytes, contentType };
}

export async function getMediaBase64(env, key) {
  const got = await getMediaBytes(env, key);
  if (!got) return null;
  return { base64: bytesToBase64(got.bytes), contentType: got.contentType };
}

export async function deleteMedia(env, key) {
  if (!hasR2(env) || !isSafeMediaKey(key)) return;
  try {
    await env.R2_MEDIA.delete(key);
  } catch (e) {
    console.warn('[r2-media] delete failed:', key, e && e.message || e);
  }
}

export async function deleteMediaList(env, keys) {
  if (!hasR2(env) || !Array.isArray(keys) || !keys.length) return;
  const unique = [...new Set(keys.filter(isSafeMediaKey))];
  if (!unique.length) return;
  await Promise.all(unique.map(k => deleteMedia(env, k)));
}
