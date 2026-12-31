/* Shared env.ASSETS loader & response helpers (P1-1 bundle optimization). */
const assetTextCache = new Map();
const assetJsonCache = new Map();

export async function loadAssetText(env, assetPath) {
  if (assetTextCache.has(assetPath)) return assetTextCache.get(assetPath);
  if (!env || !env.ASSETS) throw new Error('Thiếu binding ASSETS cho ' + assetPath);
  const r = await env.ASSETS.fetch(new Request('https://assets.local' + assetPath));
  if (!r.ok) throw new Error('Không tải được asset ' + assetPath + ' (' + r.status + ')');
  const txt = await r.text();
  assetTextCache.set(assetPath, txt);
  return txt;
}

export async function loadAssetJson(env, assetPath) {
  if (assetJsonCache.has(assetPath)) return assetJsonCache.get(assetPath);
  const data = JSON.parse(await loadAssetText(env, assetPath));
  assetJsonCache.set(assetPath, data);
  return data;
}

export async function serveAsset(env, req, pathOverride, extraHeaders) {
  if (!env || !env.ASSETS) return new Response('Assets binding missing', { status: 500 });
  const target = pathOverride
    ? new Request(new URL(pathOverride, req.url), { method: req.method === 'HEAD' ? 'HEAD' : 'GET', headers: req.headers })
    : req;
  const r = await env.ASSETS.fetch(target);
  if (!extraHeaders || r.status === 404) return r;
  const h = new Headers(r.headers);
  for (const [k, v] of Object.entries(extraHeaders)) h.set(k, v);
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}
