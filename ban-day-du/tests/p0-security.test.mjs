import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const workerUrl = new URL('../src/worker.js', import.meta.url);
const src = fs.readFileSync(workerUrl, 'utf8');

function extractSlice(startMarker, endMarker) {
  const start = src.indexOf(startMarker);
  const end = src.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, `Không tìm thấy đoạn mã: ${startMarker} -> ${endMarker}`);
  return src.slice(start, end);
}

function loadSecurityRuntime({ cfg = {}, fetchImpl } = {}) {
  const ipSnippet = extractSlice('function safeEq(a, b)', 'function expandV6(ip)');
  const topcvSnippet = extractSlice('function isAllowedTopcvUrl(rawUrl)', '/* ---------- API ---------- */');
  const cvTypeSnippet = extractSlice('function tdCvType(b)', 'const TD_CV_SAFE');
  const tdJSnippet = extractSlice('const tdJ = ', 'function tdPage(');

  const queries = [];
  const batches = [];
  const fetchCalls = [];
  const warns = [];

  const mockFetch = async (target, init) => {
    fetchCalls.push({ url: String(target), init });
    if (fetchImpl) return fetchImpl(target, init);
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    return {
      ok: true,
      status: 200,
      headers: new Headers(),
      arrayBuffer: async () => pdfBytes.buffer.slice(0),
      json: async () => ({ id: 'mail-1' }),
    };
  };

  const makeStmt = (sql) => {
    const stmt = {
      sql,
      args: [],
      bind(...args) {
        stmt.args = args;
        return stmt;
      },
      async first() {
        queries.push({ op: 'first', sql, args: stmt.args });
        return null;
      },
      async run() {
        queries.push({ op: 'run', sql, args: stmt.args });
        return { meta: { changes: 1 } };
      },
      async all() {
        queries.push({ op: 'all', sql, args: stmt.args });
        return { results: [] };
      },
    };
    return stmt;
  };

  const db = {
    prepare: (sql) => makeStmt(sql),
    async batch(stmts) {
      batches.push(stmts.map((s) => ({ sql: s.sql, args: s.args })));
      return stmts.map(() => ({ meta: { changes: 1 } }));
    },
  };

  const ctx = {
    enc: new TextEncoder(),
    URL,
    Headers,
    Request,
    Response,
    Uint8Array,
    Date,
    Math,
    JSON,
    console: {
      warn: (...args) => warns.push(args.join(' ')),
      error: () => {},
      log: () => {},
    },
    fetch: mockFetch,
    TD_CV_MAX: 5 * 1024 * 1024,
    TD_PART: 1500000,
    getCfg: async () => ({ ...cfg }),
    b64ToBytes: (s) => Uint8Array.from(Buffer.from(s, 'base64')),
    resolveMailSender: (c) => (c.mail_from ? { from: c.mail_from, name: 'Alpha Books' } : null),
    randHex: () => 'abc123',
    htmlEsc: (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
  };

  vm.createContext(ctx);
  vm.runInContext(`${tdJSnippet}\n${cvTypeSnippet}\n${ipSnippet}\n${topcvSnippet}`, ctx, { filename: 'worker-p0-slice.js' });

  return { ctx, db, queries, batches, fetchCalls, warns };
}

function makeTopcvReq({ url = 'https://hr.alphabooks.vn/api/topcv/webhook', headers = {}, body = {}, method = 'POST' } = {}) {
  return new Request(url, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
}

test('clientIP: bỏ qua mọi header giả mạo khi không có PROXY_SECRET', () => {
  const { ctx } = loadSecurityRuntime();
  const req = new Request('https://hr.alphabooks.vn/api/cham', {
    headers: {
      'x-vercel-forwarded-for': '10.0.0.1',
      'x-vercel-id': 'hkg1::abc',
      'x-real-ip': '10.0.0.2',
      'x-forwarded-for': '10.0.0.3',
      'x-test-ip': '10.0.0.4',
      'cf-connecting-ip': '203.0.113.9',
    },
  });
  assert.equal(ctx.clientIP(req, {}), '203.0.113.9');
});

test('clientIP: không trả x-real-ip khi thiếu cf-connecting-ip và không có PROXY_SECRET', () => {
  const { ctx } = loadSecurityRuntime();
  const req = new Request('https://hr.alphabooks.vn/api/cham', {
    headers: {
      'x-vercel-forwarded-for': '10.0.0.1',
      'x-real-ip': '10.0.0.2',
      'x-forwarded-for': '10.0.0.3',
    },
  });
  assert.equal(ctx.clientIP(req, {}), '');
});

test('clientIP: chỉ đọc x-vercel-forwarded-for khi x-proxy-secret khớp env.PROXY_SECRET', () => {
  const { ctx } = loadSecurityRuntime();
  const env = { PROXY_SECRET: 's3cr3t-proxy-token' };

  const okReq = new Request('https://hr.alphabooks.vn/api/cham', {
    headers: {
      'x-proxy-secret': 's3cr3t-proxy-token',
      'x-vercel-forwarded-for': '198.51.100.7, 198.51.100.8',
      'cf-connecting-ip': '1.2.3.4',
    },
  });
  assert.equal(ctx.clientIP(okReq, env), '198.51.100.7');

  const wrongReq = new Request('https://hr.alphabooks.vn/api/cham', {
    headers: {
      'x-proxy-secret': 'wrong-secret',
      'x-vercel-forwarded-for': '198.51.100.7',
      'cf-connecting-ip': '1.2.3.4',
    },
  });
  assert.equal(ctx.clientIP(wrongReq, env), '1.2.3.4');

  const missingReq = new Request('https://hr.alphabooks.vn/api/cham', {
    headers: {
      'x-vercel-forwarded-for': '198.51.100.7',
      'cf-connecting-ip': '1.2.3.4',
    },
  });
  assert.equal(ctx.clientIP(missingReq, env), '1.2.3.4');

  const emptySecretReq = new Request('https://hr.alphabooks.vn/api/cham', {
    headers: {
      'x-proxy-secret': '',
      'x-vercel-forwarded-for': '198.51.100.7',
      'cf-connecting-ip': '1.2.3.4',
    },
  });
  assert.equal(ctx.clientIP(emptySecretReq, { PROXY_SECRET: '' }), '1.2.3.4');
});

test('clientIP: chỉ chấp nhận x-test-ip khi env.DEV === "1"', () => {
  const { ctx } = loadSecurityRuntime();
  const req = new Request('https://hr.alphabooks.vn/api/cham', {
    headers: {
      'x-test-ip': '127.0.0.9',
      'cf-connecting-ip': '203.0.113.5',
    },
  });
  assert.equal(ctx.clientIP(req, { DEV: '1' }), '127.0.0.9');
  assert.equal(ctx.clientIP(req, { DEV: '0' }), '203.0.113.5');
  assert.equal(ctx.clientIP(req, {}), '203.0.113.5');
});

test('topcvWebhook: fail-closed 503 khi chưa cấu hình topcv_key, không ghi DB không gửi mail', async () => {
  const { ctx, db, queries, batches, fetchCalls } = loadSecurityRuntime({
    cfg: { topcv_key: '   ', topcv_auto_mail: '1', mail_key: 're_123', mail_from: 'hr@alphabooks.vn' },
  });
  const req = makeTopcvReq({
    body: { candidate_name: 'Nguyễn Văn A', email: 'a@example.com', phone: '0901234567' },
  });
  const res = await ctx.topcvWebhook(db, req, new URL(req.url));
  assert.equal(res.status, 503);
  const data = await res.json();
  assert.equal(data.ok, false);
  assert.equal(data.msg, 'Webhook chưa cấu hình khóa bảo mật');
  assert.equal(queries.length, 0);
  assert.equal(batches.length, 0);
  assert.equal(fetchCalls.length, 0);
});

test('topcvWebhook: từ chối secret qua query param, raw Authorization không Bearer và các field body phụ', async () => {
  const key = 'tcv_super_secret_key';
  const badCases = [
    { url: `https://hr.alphabooks.vn/api/topcv/webhook?key=${key}`, headers: {}, body: { candidate_name: 'A' } },
    { url: `https://hr.alphabooks.vn/api/topcv/webhook?api_key=${key}`, headers: {}, body: { candidate_name: 'A' } },
    { url: `https://hr.alphabooks.vn/api/topcv/webhook?secret=${key}`, headers: {}, body: { candidate_name: 'A' } },
    { url: `https://hr.alphabooks.vn/api/topcv/webhook?secret_key=${key}`, headers: {}, body: { candidate_name: 'A' } },
    { headers: { authorization: key }, body: { candidate_name: 'A' } },
    { headers: { 'x-secret-key': key }, body: { candidate_name: 'A' } },
    { headers: {}, body: { api_key: key, candidate_name: 'A' } },
  ];

  for (const c of badCases) {
    const { ctx, db, batches } = loadSecurityRuntime({ cfg: { topcv_key: key } });
    const req = makeTopcvReq(c);
    const res = await ctx.topcvWebhook(db, req, new URL(req.url));
    assert.equal(res.status, 401, `Phải từ chối case ${JSON.stringify(c)}`);
    assert.equal(batches.length, 0);
  }
});

test('topcvWebhook: chấp nhận secret đúng qua x-api-key, x-topcv-secret, Authorization Bearer và body.secret_key', async () => {
  const key = 'tcv_valid_secret_key';
  const okCases = [
    { headers: { 'x-api-key': key }, body: { event: 'test' } },
    { headers: { 'x-topcv-secret': key }, body: { event: 'test' } },
    { headers: { authorization: `Bearer ${key}` }, body: { event: 'test' } },
    { headers: {}, body: { secret_key: key, event: 'test' } },
  ];

  for (const c of okCases) {
    const { ctx, db } = loadSecurityRuntime({ cfg: { topcv_key: key } });
    const req = makeTopcvReq(c);
    const res = await ctx.topcvWebhook(db, req, new URL(req.url));
    assert.equal(res.status, 200, `Phải chấp nhận case ${JSON.stringify(c)}`);
    const data = await res.json();
    assert.equal(data.ok, true);
  }
});

test('topcvWebhook: chặn SSRF cho cvUrl ngoài whitelist và không gọi fetch', async () => {
  const key = 'tcv_ssrf_test_key';
  const blockedUrls = [
    'http://topcv.vn/cv.pdf',
    'http://static.topcv.vn/cv.pdf',
    'https://evil-topcv.vn/cv.pdf',
    'https://topcv.vn.evil.com/cv.pdf',
    'https://evil-topcvcdn.com/cv.pdf',
    'https://topcvcdn.com.evil.com/cv.pdf',
    'http://127.0.0.1/latest/meta-data',
    'https://127.0.0.1/cv.pdf',
    'https://169.254.169.254/latest/meta-data',
    'https://topcv.vn@127.0.0.1/cv.pdf',
    'https://topcv.vn:8443/cv.pdf',
    'file:///etc/passwd',
    'not-a-valid-url',
  ];

  for (const cvUrl of blockedUrls) {
    const { ctx, db, fetchCalls, warns, batches } = loadSecurityRuntime({ cfg: { topcv_key: key } });
    const req = makeTopcvReq({
      headers: { 'x-api-key': key },
      body: {
        candidate_name: 'Nguyễn Văn B',
        email: 'b@example.com',
        phone: '0912345678',
        cv_url: cvUrl,
      },
    });
    const res = await ctx.topcvWebhook(db, req, new URL(req.url));
    assert.equal(res.status, 200);
    assert.equal(fetchCalls.length, 0, `Không được fetch URL bị chặn: ${cvUrl}`);
    assert.ok(warns.length >= 1, `Phải ghi cảnh báo cho URL bị chặn: ${cvUrl}`);
    assert.equal(batches.length, 1);
  }
});

test('topcvWebhook: cho phép fetch cvUrl thuộc whitelist topcv.vn, *.topcv.vn, *.topcvcdn.com và chặn redirect ra ngoài', async () => {
  const key = 'tcv_allow_test_key';
  const allowedUrls = [
    'https://topcv.vn/download/cv1.pdf',
    'https://static.topcv.vn/files/cv2.pdf',
    'https://cdn.topcvcdn.com/upload/cv3.pdf',
  ];

  for (const cvUrl of allowedUrls) {
    const { ctx, db, fetchCalls, batches } = loadSecurityRuntime({ cfg: { topcv_key: key } });
    const req = makeTopcvReq({
      headers: { 'x-api-key': key },
      body: {
        candidate_name: 'Nguyễn Văn C',
        email: 'c@example.com',
        phone: '0987654321',
        cv_url: cvUrl,
      },
    });
    const res = await ctx.topcvWebhook(db, req, new URL(req.url));
    assert.equal(res.status, 200);
    assert.equal(fetchCalls.length, 1, `Phải fetch URL hợp lệ: ${cvUrl}`);
    assert.equal(fetchCalls[0].url, cvUrl);
    assert.equal(fetchCalls[0].init.redirect, 'manual');
    assert.equal(batches.length, 1);
    assert.ok(batches[0].length >= 2, 'Phải lưu phần CV tải về');
  }

  // Redirect sang domain ngoài whitelist -> dừng ngay, không fetch hop thứ 2
  const { ctx, db, fetchCalls, warns } = loadSecurityRuntime({
    cfg: { topcv_key: key },
    fetchImpl: async () => ({
      ok: false,
      status: 302,
      headers: new Headers({ location: 'https://evil.example/steal.pdf' }),
      arrayBuffer: async () => new ArrayBuffer(0),
    }),
  });
  const redirReq = makeTopcvReq({
    headers: { 'x-api-key': key },
    body: {
      candidate_name: 'Nguyễn Văn D',
      email: 'd@example.com',
      phone: '0987654322',
      cv_url: 'https://static.topcv.vn/files/redirect.pdf',
    },
  });
  const redirRes = await ctx.topcvWebhook(db, redirReq, new URL(redirReq.url));
  assert.equal(redirRes.status, 200);
  assert.equal(fetchCalls.length, 1);
  assert.ok(warns.some((w) => w.includes('evil.example')));
});
