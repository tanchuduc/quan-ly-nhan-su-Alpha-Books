/* Gemini Proxy (Alpha Books) – chỉ chuyển tiếp lời gọi Gemini API.
   Lý do tồn tại: Gemini API từ chối một số vị trí (vd. Hong Kong: "User location is not supported").
   Worker này được ghim chạy ở Mỹ (placement) nên Google chấp nhận.
   KHÔNG lưu khóa/dữ liệu. Chỉ nhận yêu cầu có đúng x-proxy-token. Chỉ cho phép đường dẫn /v1beta/models/*:generateContent. */
export default {
  async fetch(req, env) {
    if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });
    const tok = req.headers.get('x-proxy-token') || '';
    if (!env.PROXY_TOKEN || tok !== env.PROXY_TOKEN) return new Response('Forbidden', { status: 403 });
    const url = new URL(req.url);
    if (!/^\/v1beta\/models\/[\w.\-]+:generateContent$/.test(url.pathname)) return new Response('Not Found', { status: 404 });
    const key = req.headers.get('x-goog-api-key') || '';
    const r = await fetch('https://generativelanguage.googleapis.com' + url.pathname, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: req.body
    });
    return new Response(r.body, { status: r.status, headers: { 'content-type': 'application/json' } });
  }
};
