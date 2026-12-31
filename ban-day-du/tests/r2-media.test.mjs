import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const r2Module = await import(new URL('../src/modules/r2-media.js', import.meta.url).href);
const { handleFeedApi } = await import(new URL('../src/modules/feed.js', import.meta.url).href);
const { handleRewardsApi } = await import(new URL('../src/modules/rewards.js', import.meta.url).href);
const { handleEventsApi } = await import(new URL('../src/modules/events.js', import.meta.url).href);
const { handleDirectoryApi } = await import(new URL('../src/modules/directory.js', import.meta.url).href);

const schemaSrc = fs.readFileSync(new URL('../src/core/schema.js', import.meta.url), 'utf8');
const helpersSrc = fs.readFileSync(new URL('../src/core/helpers.js', import.meta.url), 'utf8');
const hrSrc = fs.readFileSync(new URL('../src/core/hr.js', import.meta.url), 'utf8');
const notifySrc = fs.readFileSync(new URL('../src/core/notify.js', import.meta.url), 'utf8');
const recruitmentSrc = fs.readFileSync(new URL('../src/core/recruitment.js', import.meta.url), 'utf8');
const NOW = Date.parse('2026-12-25T03:00:00Z');

// Tiny real valid PNG/JPEG/PDF payloads
const PNG_BYTES = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52]);
const PNG_B64 = Buffer.from(PNG_BYTES).toString('base64');
const PNG_DATA_URL = `data:image/png;base64,${PNG_B64}`;

const JPEG_BYTES = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9]);
const JPEG_B64 = Buffer.from(JPEG_BYTES).toString('base64');
const JPEG_DATA_URL = `data:image/jpeg;base64,${JPEG_B64}`;

const JPEG_BYTES_2 = Uint8Array.from([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x12, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00, 0xff, 0xd9]);
const JPEG_DATA_URL_2 = `data:image/jpeg;base64,${Buffer.from(JPEG_BYTES_2).toString('base64')}`;

const PDF_BYTES = Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0x45, 0x4f, 0x46]);

function createMockR2() {
  const store = new Map();
  const ops = [];
  const binding = {
    async put(key, data, options) {
      ops.push({ op: 'put', key, contentType: options?.httpMetadata?.contentType || null });
      const bytes = data instanceof Uint8Array
        ? new Uint8Array(data)
        : data instanceof ArrayBuffer
          ? new Uint8Array(data.slice(0))
          : new Uint8Array(Buffer.from(data));
      store.set(key, {
        bytes,
        httpMetadata: { ...(options?.httpMetadata || {}) },
        httpEtag: `"etag-${key.length}-${bytes.length}"`
      });
    },
    async get(key) {
      ops.push({ op: 'get', key });
      const entry = store.get(key);
      if (!entry) return null;
      return {
        body: new Uint8Array(entry.bytes),
        httpMetadata: { ...entry.httpMetadata },
        httpEtag: entry.httpEtag,
        writeHttpMetadata(headers) {
          if (entry.httpMetadata.contentType) headers.set('content-type', entry.httpMetadata.contentType);
        },
        async arrayBuffer() {
          return entry.bytes.buffer.slice(entry.bytes.byteOffset, entry.bytes.byteOffset + entry.bytes.byteLength);
        }
      };
    },
    async delete(key) {
      ops.push({ op: 'delete', key });
      store.delete(key);
    }
  };
  return { binding, store, ops };
}

function makeJson(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...extraHeaders }
  });
}

function extractSlice(src, startMarker, endMarker) {
  const start = src.indexOf(startMarker);
  const end = endMarker ? src.indexOf(endMarker, start) : src.length;
  assert.ok(start >= 0 && end > start, `Cannot find slice: ${startMarker} -> ${endMarker}`);
  return src.slice(start, end).replace(/^export /gm, '');
}

// ============================================================
// 1. Unit tests for r2-media.js helpers
// ============================================================
test('r2-media helpers: key validation, base64 roundtrip (>32KB), parseDataUrl, fallback & error resilience', async () => {
  assert.equal(r2Module.hasR2({}), false);
  assert.equal(r2Module.hasR2(null), false);
  assert.equal(r2Module.isSafeMediaKey('anh/NV01/abc.jpg'), true);
  assert.equal(r2Module.isSafeMediaKey('../secret'), false);
  assert.equal(r2Module.isSafeMediaKey('/leading/slash'), false);
  assert.equal(r2Module.isSafeMediaKey('bad\\slash'), false);
  assert.equal(r2Module.isSafeMediaKey('bad\x00key'), false);
  assert.equal(r2Module.isSafeMediaKey(''), false);
  assert.equal(r2Module.extFromMime('image/jpeg'), 'jpg');
  assert.equal(r2Module.extFromMime('application/pdf'), 'pdf');
  assert.equal(r2Module.extFromMime('application/octet-stream'), 'bin');

  // Roundtrip > 32KB to verify chunked bytesToBase64 never overflows call stack
  const large = new Uint8Array(70000);
  for (let i = 0; i < large.length; i++) large[i] = i % 251;
  const b64 = r2Module.bytesToBase64(large);
  const decoded = r2Module.base64ToBytes(b64);
  assert.deepEqual(decoded, large);

  const parsed = r2Module.parseDataUrl(PNG_DATA_URL, { allowedTypes: ['image/png'], maxBytes: 1024 });
  assert.equal(parsed.mime, 'image/png');
  assert.equal(parsed.ext, 'png');
  assert.deepEqual(parsed.bytes, PNG_BYTES);
  assert.equal(r2Module.parseDataUrl(PNG_DATA_URL, { allowedTypes: ['image/jpeg'] }), null);
  assert.equal(r2Module.parseDataUrl(PNG_DATA_URL, { maxBytes: 4 }), null);

  // Without R2 binding
  assert.deepEqual(await r2Module.putMedia({}, 'a/b.png', PNG_BYTES, 'image/png'), { storage: 'fallback', key: null });
  assert.equal(await r2Module.getMediaResponse({}, 'a/b.png'), null);
  assert.equal(await r2Module.getMediaBase64({}, 'a/b.png'), null);
  await r2Module.deleteMedia({}, 'a/b.png'); // safe no-op

  // With R2 binding
  const r2 = createMockR2();
  const env = { R2_MEDIA: r2.binding };
  await assert.rejects(() => r2Module.putMedia(env, '../evil', PNG_BYTES, 'image/png'), /Invalid R2 media key/);

  const saved = await r2Module.putMedia(env, 'test/large.bin', large, 'application/octet-stream');
  assert.deepEqual(saved, { storage: 'r2', key: 'test/large.bin' });

  const resp = await r2Module.getMediaResponse(env, 'test/large.bin', {
    contentType: 'image/png',
    cacheControl: 'private, max-age=120',
    csp: "default-src 'none'; sandbox",
    contentDisposition: "inline; filename*=UTF-8''a.png"
  });
  assert.equal(resp.headers.get('content-type'), 'image/png');
  assert.equal(resp.headers.get('cache-control'), 'private, max-age=120');
  assert.equal(resp.headers.get('content-security-policy'), "default-src 'none'; sandbox");
  assert.equal(resp.headers.get('x-content-type-options'), 'nosniff');
  assert.ok(resp.headers.get('etag'));
  assert.deepEqual(new Uint8Array(await resp.arrayBuffer()), large);

  const gotB64 = await r2Module.getMediaBase64(env, 'test/large.bin');
  assert.equal(gotB64.base64, b64);
  assert.equal(gotB64.contentType, 'application/octet-stream');

  // deleteMediaList deduplicates & swallows transient delete errors
  await r2Module.deleteMediaList(env, ['test/large.bin', 'test/large.bin', '../bad', null]);
  assert.equal(r2.store.has('test/large.bin'), false);

  const origWarn = console.warn;
  console.warn = () => {};
  try {
    await r2Module.deleteMedia({
      R2_MEDIA: { async delete() { throw new Error('R2 temporary failure'); } }
    }, 'test/err.bin');
  } finally {
    console.warn = origWarn;
  }
});

// ============================================================
// 2. Feed module: R2 write, rollback on DB error, D1 fallback, legacy read
// ============================================================
test('feed.js: writes to R2 (no D1 blob), rolls back on DB failure, falls back to D1 & reads legacy', async () => {
  const posts = new Map();
  let failBatch = false;

  const db = {
    prepare(sql) {
      const s = sql.replace(/\s+/g, ' ').trim();
      let args = [];
      const stmt = {
        bind(...a) { args = a; return stmt; },
        async first() {
          if (/SELECT \* FROM tb WHERE id = \?/i.test(s)) return posts.get(args[0]) || null;
          return null;
        },
        async all() { return { results: [] }; },
        async run() { return { meta: { changes: 1 } }; },
        _sql: s,
        _args: () => args
      };
      return stmt;
    },
    async batch(stmts) {
      if (failBatch) throw new Error('D1 batch error');
      for (const st of stmts) {
        if (/INSERT INTO tb /i.test(st._sql)) {
          const [id, cty, tieu_de, noi_dung, anh, popup, den, nguoi, n, at, r2_key] = st._args();
          posts.set(id, { id, cty, tieu_de, noi_dung, anh, popup, den, loai: 'tb', ref: '', nguoi, n, at, r2_key });
        }
      }
      return stmts.map(() => ({ meta: { changes: 1 } }));
    }
  };

  const baseCtx = (env, p, method, body = null, search = '') => ({
    p,
    env,
    db,
    now: NOW,
    cfg: { ten_cty: 'Alpha' },
    url: new URL(`https://hr.alphabooks.vn${p}${search}`),
    req: new Request(`https://hr.alphabooks.vn${p}${search}`, { method }),
    body,
    sess: async () => null,
    qtUser: async () => ({ ma: 'QT01', ten: 'Admin', r: 'qt', sys: 1 }),
    qtScope: async () => ({ sys: 1, w: 1, dv: 'all', pb: [], q: {}, can: () => true, unitOk: () => true }),
    qtLog: async () => {},
    hsLite: async () => ({}),
    tbHop: () => true,
    tbNguoiNhan: async () => ['NV01'],
    pushTo: async () => 0,
    later: () => {},
    randHex: (n) => 'a'.repeat(n * 2),
    demo: false,
    b64ToBytes: r2Module.base64ToBytes,
    json: makeJson
  });

  // 2a. With R2 enabled
  const r2 = createMockR2();
  const envR2 = { R2_MEDIA: r2.binding };
  const postRes = await handleFeedApi(baseCtx(envR2, '/api/qt/hub/feed/post', 'POST', {
    tieu_de: 'Tin R2', noi_dung: 'Có ảnh R2', anh: PNG_DATA_URL, den: { all: 1 }
  }));
  const postJson = await postRes.json();
  assert.equal(postRes.status, 200);
  const rowR2 = posts.get(postJson.id);
  assert.equal(rowR2.anh, null);
  assert.ok(rowR2.r2_key && r2.store.has(rowR2.r2_key));

  const imgRes = await handleFeedApi(baseCtx(envR2, '/api/hub/feed/image', 'GET', null, `?id=${postJson.id}`));
  assert.equal(imgRes.status, 200);
  assert.equal(imgRes.headers.get('content-type'), 'image/png');
  assert.equal(imgRes.headers.get('content-security-policy'), "default-src 'none'; sandbox");
  assert.deepEqual(new Uint8Array(await imgRes.arrayBuffer()), PNG_BYTES);

  // 2b. Rollback R2 object when D1 batch fails
  failBatch = true;
  const r2Before = r2.store.size;
  await assert.rejects(() => handleFeedApi({
    ...baseCtx(envR2, '/api/qt/hub/feed/post', 'POST', { tieu_de: 'Lỗi DB', noi_dung: 'Test', anh: JPEG_DATA_URL, den: { all: 1 } }),
    randHex: (n) => 'b'.repeat(n * 2)
  }), /D1 batch error/);
  assert.equal(r2.store.size, r2Before, 'Phải xóa object R2 nếu D1 batch lỗi');
  failBatch = false;

  // 2c. Without R2 (fallback D1)
  const postFbRes = await handleFeedApi({
    ...baseCtx({}, '/api/qt/hub/feed/post', 'POST', { tieu_de: 'Tin D1', noi_dung: 'Fallback', anh: PNG_DATA_URL, den: { all: 1 } }),
    randHex: (n) => 'c'.repeat(n * 2)
  });
  const postFb = await postFbRes.json();
  const rowD1 = posts.get(postFb.id);
  assert.equal(rowD1.r2_key, null);
  assert.equal(rowD1.anh, PNG_DATA_URL);

  // 2d. Legacy read when R2 IS enabled but row only has D1 data
  const legacyImgRes = await handleFeedApi(baseCtx(envR2, '/api/hub/feed/image', 'GET', null, `?id=${postFb.id}`));
  assert.equal(legacyImgRes.status, 200);
  assert.deepEqual(new Uint8Array(await legacyImgRes.arrayBuffer()), PNG_BYTES);
});

// ============================================================
// 3. Rewards & Events modules: R2 write/overwrite/clear & legacy fallback
// ============================================================
test('rewards.js & events.js: R2 upload, overwrite deletes old key, clear deletes key, legacy D1 fallback', async () => {
  const rewards = new Map();
  const clubs = new Map();

  const makeModuleDb = () => ({
    prepare(sql) {
      const s = sql.replace(/\s+/g, ' ').trim();
      let args = [];
      const stmt = {
        _sql: s,
        _args: () => args,
        bind(...a) { args = a; return stmt; },
        async first() {
          if (/SELECT \* FROM reward_item WHERE id = \?/i.test(s)) return rewards.get(args[0]) || null;
          if (/SELECT r2_key, anh_b64 FROM reward_item WHERE id = \?/i.test(s)) return rewards.get(args[0]) || null;
          if (/SELECT \* FROM club WHERE id = \?/i.test(s)) return clubs.get(args[0]) || null;
          if (/SELECT r2_key, anh_b64 FROM club WHERE id = \?/i.test(s)) return clubs.get(args[0]) || null;
          return null;
        },
        async all() { return { results: [] }; },
        async run() {
          if (/^INSERT INTO reward_item/i.test(s)) {
            const cols = /\(([^)]+)\)\s*VALUES/i.exec(s)[1].split(',').map(x => x.trim());
            const obj = {};
            cols.forEach((c, i) => { obj[c] = args[i]; });
            rewards.set(obj.id, obj);
          } else if (/^UPDATE reward_item SET/i.test(s)) {
            const id = args[args.length - 1];
            const setPart = /SET (.+) WHERE id = \?/i.exec(s)[1];
            const cols = setPart.split(',').map(x => x.split('=')[0].trim());
            const cur = { ...(rewards.get(id) || { id }) };
            cols.forEach((c, i) => { cur[c] = args[i]; });
            rewards.set(id, cur);
          }
          return { meta: { changes: 1 } };
        }
      };
      return stmt;
    },
    async batch(stmts) {
      for (const st of stmts) {
        if (/^INSERT INTO club /i.test(st._sql)) {
          const cols = /\(([^)]+)\)\s*VALUES/i.exec(st._sql)[1].split(',').map(x => x.trim());
          const obj = {};
          cols.forEach((c, i) => { obj[c] = st._args()[i]; });
          clubs.set(obj.id, obj);
        } else if (/^UPDATE club SET/i.test(st._sql)) {
          const a = st._args();
          const id = a[a.length - 1];
          const cols = /SET (.+) WHERE id = \?/i.exec(st._sql)[1].split(',').map(x => x.split('=')[0].trim());
          const cur = { ...(clubs.get(id) || { id }) };
          cols.forEach((c, i) => { cur[c] = a[i]; });
          clubs.set(id, cur);
        }
      }
      return stmts.map(() => ({ meta: { changes: 1 } }));
    }
  });

  const db = makeModuleDb();
  const r2 = createMockR2();
  const envR2 = { R2_MEDIA: r2.binding };
  const adminCtx = (env, p, method, body = null, search = '') => ({
    p, env, db, now: NOW, cfg: {},
    url: new URL(`https://hr.alphabooks.vn${p}${search}`),
    req: new Request(`https://hr.alphabooks.vn${p}${search}`, { method }),
    body,
    sess: async () => null,
    qtUser: async () => ({ ma: 'QT01', ten: 'Admin', r: 'qt', sys: 1 }),
    qtScope: async () => ({ sys: 1, w: 1, dv: 'all', pb: [], q: {}, can: () => true, unitOk: () => true }),
    qtLog: async () => {},
    json: makeJson
  });

  // Rewards create -> overwrite -> clear
  const rwCreate = await (await handleRewardsApi(adminCtx(envR2, '/api/qt/hub/rewards/items', 'POST', {
    ten: 'Sách hay', cost: 10, anh_b64: JPEG_DATA_URL
  }))).json();
  const key1 = rewards.get(rwCreate.item.id).r2_key;
  assert.equal(rewards.get(rwCreate.item.id).anh_b64, null);
  assert.ok(key1 && r2.store.has(key1));

  const rwImg = await handleRewardsApi(adminCtx(envR2, '/api/hub/rewards/img', 'GET', null, `?id=${rwCreate.item.id}`));
  assert.equal(rwImg.status, 200);
  assert.deepEqual(new Uint8Array(await rwImg.arrayBuffer()), JPEG_BYTES);

  await handleRewardsApi(adminCtx(envR2, '/api/qt/hub/rewards/items', 'POST', {
    id: rwCreate.item.id, anh_b64: JPEG_DATA_URL_2
  }));
  const key2 = rewards.get(rwCreate.item.id).r2_key;
  assert.notEqual(key2, key1);
  assert.equal(r2.store.has(key1), false, 'Overwrite phải xóa key R2 cũ');
  assert.equal(r2.store.has(key2), true);

  await handleRewardsApi(adminCtx(envR2, '/api/qt/hub/rewards/items', 'POST', {
    id: rwCreate.item.id, anh_b64: null
  }));
  assert.equal(rewards.get(rwCreate.item.id).r2_key, null);
  assert.equal(r2.store.has(key2), false, 'Clear ảnh phải xóa object R2');

  // Rewards legacy D1 fallback
  rewards.set('rw_legacy', { id: 'rw_legacy', r2_key: null, anh_b64: PNG_DATA_URL });
  const rwLegacyRes = await handleRewardsApi(adminCtx(envR2, '/api/hub/rewards/img', 'GET', null, '?id=rw_legacy'));
  assert.equal(rwLegacyRes.status, 200);
  assert.deepEqual(new Uint8Array(await rwLegacyRes.arrayBuffer()), PNG_BYTES);

  // Events club image R2 + fallback
  const clubCreate = await (await handleEventsApi(adminCtx(envR2, '/api/qt/hub/clubs', 'POST', {
    ten: 'CLB Đọc', anh_b64: PNG_DATA_URL
  }))).json();
  const cKey = clubs.get(clubCreate.id).r2_key;
  assert.ok(cKey && r2.store.has(cKey));
  assert.equal(clubs.get(clubCreate.id).anh_b64, null);
  const cImg = await handleEventsApi(adminCtx(envR2, '/api/hub/events/img', 'GET', null, `?type=club&id=${clubCreate.id}`));
  assert.deepEqual(new Uint8Array(await cImg.arrayBuffer()), PNG_BYTES);
});

// ============================================================
// 4. Directory avatar: R2 preferred, legacy data URL & raw base64 fallback
// ============================================================
test('directory.js avatar: serves R2 first, falls back to legacy raw base64 and data URL', async () => {
  const anhMap = new Map([
    ['NV_R2', { r2_key: 'anh/NV_R2/x.jpg', data: null }],
    ['NV_RAW', { r2_key: null, data: JPEG_B64 }],
    ['NV_URL', { r2_key: null, data: PNG_DATA_URL }]
  ]);
  const r2 = createMockR2();
  await r2Module.putMedia({ R2_MEDIA: r2.binding }, 'anh/NV_R2/x.jpg', JPEG_BYTES_2, 'image/jpeg');

  const db = {
    prepare(sql) {
      let args = [];
      const stmt = {
        bind(...a) { args = a; return stmt; },
        async first() {
          if (/FROM anh WHERE ma = \?/i.test(sql)) return anhMap.get(args[0]) || null;
          return null;
        }
      };
      return stmt;
    }
  };
  const makeCtx = (ma) => ({
    p: '/api/hub/directory/avatar',
    env: { R2_MEDIA: r2.binding },
    db,
    url: new URL(`https://hr.alphabooks.vn/api/hub/directory/avatar?ma=${ma}`),
    req: new Request(`https://hr.alphabooks.vn/api/hub/directory/avatar?ma=${ma}`, { method: 'GET' }),
    sess: async () => ({ vai: 'nv', nv: { ma: 'NV01' } }),
    qtUser: async () => null,
    upMa: (v) => String(v || '').trim().toUpperCase(),
    json: makeJson
  });

  const rR2 = await handleDirectoryApi(makeCtx('NV_R2'));
  assert.equal(rR2.status, 200);
  assert.deepEqual(new Uint8Array(await rR2.arrayBuffer()), JPEG_BYTES_2);

  const rRaw = await handleDirectoryApi(makeCtx('NV_RAW'));
  assert.equal(rRaw.status, 200);
  assert.equal(rRaw.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(new Uint8Array(await rRaw.arrayBuffer()), JPEG_BYTES);

  const rUrl = await handleDirectoryApi(makeCtx('NV_URL'));
  assert.equal(rUrl.status, 200);
  assert.equal(rUrl.headers.get('content-type'), 'image/png');
  assert.deepEqual(new Uint8Array(await rUrl.arrayBuffer()), PNG_BYTES);
});

// ============================================================
// 5. Worker.js media flows & MIGRATE_V28 via vm runtime
// ============================================================
function createWorkerMediaDb() {
  const tables = {
    anh: new Map(),
    gt_anh: new Map(),      // key: `${so}|${i}`
    vb_file: new Map(),
    vb_part: new Map(),     // key: `${id}|${i}`
    tb: new Map(),
    tb_doc: new Map(),
    td_cong: new Map(),
    td_anh: new Map(),
    td_ho_so: new Map(),
    td_cv_part: new Map(),  // key: `${ma}|${i}`
    kho_file: new Map(),
    cfg: new Map()
  };

  function runSingle(sql, args) {
    const s = sql.replace(/\s+/g, ' ').trim();
    // anh
    if (/^INSERT INTO anh \(ma, data, r2_key, at\)/i.test(s)) {
      if (/VALUES \(\?, NULL, \?, \?\)/i.test(s)) {
        const [ma, r2_key, at] = args;
        tables.anh.set(ma, { ma, data: null, r2_key, at });
      } else {
        const [ma, data, at] = args;
        tables.anh.set(ma, { ma, data, r2_key: null, at });
      }
      return { meta: { changes: 1 } };
    }
    if (/^DELETE FROM anh WHERE ma = \?/i.test(s)) {
      return { meta: { changes: tables.anh.delete(args[0]) ? 1 : 0 } };
    }
    // gt_anh
    if (/^INSERT INTO gt_anh/i.test(s)) {
      if (/VALUES \(\?, \?, \?, NULL, \?\)/i.test(s)) {
        const [so, i, loai, r2_key] = args;
        tables.gt_anh.set(`${so}|${i}`, { so, i, loai, v: null, r2_key });
      } else {
        const [so, i, loai, v] = args;
        tables.gt_anh.set(`${so}|${i}`, { so, i, loai, v, r2_key: null });
      }
      return { meta: { changes: 1 } };
    }
    if (/^DELETE FROM gt_anh WHERE so = \?/i.test(s)) {
      let c = 0;
      for (const [k, v] of tables.gt_anh.entries()) if (v.so === args[0]) { tables.gt_anh.delete(k); c++; }
      return { meta: { changes: c } };
    }
    // vb_file / vb_part
    if (/^INSERT INTO vb_file/i.test(s)) {
      if (/VALUES \(\?, \?, \?, \?, \?, \?, \?, NULL\)/i.test(s)) {
        const [id, cty, ten, loai, size, n, at] = args;
        tables.vb_file.set(id, { id, cty, ten, loai, size, n, at, r2_key: null });
      } else {
        const [id, cty, ten, loai, size, n, at, r2_key] = args;
        tables.vb_file.set(id, { id, cty, ten, loai, size, n, at, r2_key });
      }
      return { meta: { changes: 1 } };
    }
    if (/^UPDATE vb_file SET r2_key = \? WHERE id = \? AND r2_key IS NULL/i.test(s)) {
      const f = tables.vb_file.get(args[1]);
      if (f && !f.r2_key) { f.r2_key = args[0]; return { meta: { changes: 1 } }; }
      return { meta: { changes: 0 } };
    }
    if (/^INSERT INTO vb_part/i.test(s)) {
      const [id, i, v] = args;
      tables.vb_part.set(`${id}|${i}`, { id, i, v });
      return { meta: { changes: 1 } };
    }
    if (/^DELETE FROM vb_part WHERE id = \? AND i >= \?/i.test(s)) {
      let c = 0;
      for (const [k, row] of tables.vb_part.entries()) if (row.id === args[0] && row.i >= args[1]) { tables.vb_part.delete(k); c++; }
      return { meta: { changes: c } };
    }
    if (/^DELETE FROM vb_part WHERE id = \?/i.test(s)) {
      let c = 0;
      for (const [k, row] of tables.vb_part.entries()) if (row.id === args[0]) { tables.vb_part.delete(k); c++; }
      return { meta: { changes: c } };
    }
    if (/^DELETE FROM vb_file WHERE id = \?/i.test(s)) {
      return { meta: { changes: tables.vb_file.delete(args[0]) ? 1 : 0 } };
    }
    // tb / tb_doc
    if (/^INSERT INTO tb /i.test(s)) {
      const [id, cty, tieu_de, noi_dung, anh, popup, den, loai, ref, nguoi, n, at, r2_key] = args;
      if (tables.tb.has(id)) return { meta: { changes: 0 } };
      tables.tb.set(id, { id, cty, tieu_de, noi_dung, anh, popup, den, loai, ref, nguoi, n, at, r2_key });
      return { meta: { changes: 1 } };
    }
    if (/^UPDATE tb SET anh = NULL WHERE at < \?/i.test(s)) {
      let c = 0;
      for (const row of tables.tb.values()) if (row.at < args[0] && row.anh !== null) { row.anh = null; c++; }
      return { meta: { changes: c } };
    }
    if (/^DELETE FROM tb WHERE at < \?/i.test(s)) {
      let c = 0;
      for (const [k, row] of tables.tb.entries()) if (row.at < args[0]) { tables.tb.delete(k); c++; }
      return { meta: { changes: c } };
    }
    if (/^DELETE FROM tb WHERE id = \?/i.test(s)) {
      return { meta: { changes: tables.tb.delete(args[0]) ? 1 : 0 } };
    }
    if (/^DELETE FROM tb_doc/i.test(s)) return { meta: { changes: 0 } };
    // td_ho_so / td_cv_part / td_anh / td_cong
    if (/^INSERT INTO td_ho_so/i.test(s)) {
      const [ma, tok, job, du_lieu, cv_ten, cv_loai, cv_size, cv_parts, ip, tao, r2_key] = args;
      tables.td_ho_so.set(ma, { ma, tok, job, du_lieu, cv_ten, cv_loai, cv_size, cv_parts, ip, tao, r2_key: r2_key ?? null });
      return { meta: { changes: 1 } };
    }
    if (/^INSERT INTO td_cv_part/i.test(s)) {
      const [ma, i, data] = args;
      tables.td_cv_part.set(`${ma}|${i}`, { ma, i, data });
      return { meta: { changes: 1 } };
    }
    if (/^DELETE FROM td_cv_part WHERE ma IN/i.test(s)) {
      const set = new Set(args);
      let c = 0;
      for (const [k, row] of tables.td_cv_part.entries()) if (set.has(row.ma)) { tables.td_cv_part.delete(k); c++; }
      return { meta: { changes: c } };
    }
    if (/^DELETE FROM td_cv_part WHERE ma IN \(SELECT ma FROM td_ho_so WHERE tao < \?\)/i.test(s)) {
      const expired = new Set([...tables.td_ho_so.values()].filter(h => h.tao < args[0]).map(h => h.ma));
      let c = 0;
      for (const [k, row] of tables.td_cv_part.entries()) if (expired.has(row.ma)) { tables.td_cv_part.delete(k); c++; }
      return { meta: { changes: c } };
    }
    if (/^DELETE FROM td_ho_so WHERE ma IN/i.test(s)) {
      let c = 0;
      for (const m of args) if (tables.td_ho_so.delete(m)) c++;
      return { meta: { changes: c } };
    }
    if (/^DELETE FROM td_ho_so WHERE tao < \?/i.test(s)) {
      let c = 0;
      for (const [k, row] of tables.td_ho_so.entries()) if (row.tao < args[0]) { tables.td_ho_so.delete(k); c++; }
      return { meta: { changes: c } };
    }
    if (/^INSERT INTO td_cong/i.test(s)) {
      const [tok, key_hash, slug, ten, html, jobs, tao, cap_nhat] = args;
      tables.td_cong.set(tok, { tok, key_hash, slug, ten, html, jobs, tao, cap_nhat });
      return { meta: { changes: 1 } };
    }
    if (/^UPDATE td_cong SET/i.test(s)) {
      const [slug, ten, html, jobs, cap_nhat, tok] = args;
      const cur = tables.td_cong.get(tok);
      if (cur) Object.assign(cur, { slug, ten, html, jobs, cap_nhat });
      return { meta: { changes: cur ? 1 : 0 } };
    }
    if (/^DELETE FROM td_cong WHERE tok = \?/i.test(s)) {
      return { meta: { changes: tables.td_cong.delete(args[0]) ? 1 : 0 } };
    }
    if (/^INSERT INTO td_anh/i.test(s)) {
      if (/VALUES \(\?, NULL, \?, \?\)/i.test(s)) {
        const [tok, r2_key, at] = args;
        tables.td_anh.set(tok, { tok, v: null, r2_key, at });
      } else {
        const [tok, v, at] = args;
        tables.td_anh.set(tok, { tok, v, r2_key: null, at });
      }
      return { meta: { changes: 1 } };
    }
    if (/^DELETE FROM td_anh WHERE tok = \?/i.test(s)) {
      return { meta: { changes: tables.td_anh.delete(args[0]) ? 1 : 0 } };
    }
    if (/^INSERT INTO cfg/i.test(s)) {
      tables.cfg.set('tb_don_day', args[0]);
      return { meta: { changes: 1 } };
    }
    return { meta: { changes: 1 } };
  }

  let failNextRun = false;
  const db = {
    tables,
    setFailNext(v) { failNextRun = v; },
    prepare(sql) {
      const s = sql.replace(/\s+/g, ' ').trim();
      let args = [];
      const stmt = {
        _sql: s,
        _args: () => args,
        bind(...a) { args = a; return stmt; },
        async run() {
          if (failNextRun) { failNextRun = false; throw new Error('Simulated D1 write error'); }
          return runSingle(s, args);
        },
        async first() {
          if (/FROM anh WHERE ma = \?/i.test(s)) return tables.anh.get(args[0]) || null;
          if (/FROM gt_anh WHERE so = \? AND i = \?/i.test(s)) return tables.gt_anh.get(`${args[0]}|${args[1]}`) || null;
          if (/FROM vb_file WHERE id = \?/i.test(s)) return tables.vb_file.get(args[0]) || null;
          if (/SELECT COUNT\(\*\) AS c FROM vb_part WHERE id = \?/i.test(s)) {
            const c = [...tables.vb_part.values()].filter(x => x.id === args[0]).length;
            return { c };
          }
          if (/SELECT 1 FROM tb WHERE id = \?/i.test(s)) return tables.tb.has(args[0]) ? { 1: 1 } : null;
          if (/SELECT 1 FROM tb WHERE ref = \? AND id != \?/i.test(s)) {
            return [...tables.tb.values()].some(x => x.ref === args[0] && x.id !== args[1]) ? { 1: 1 } : null;
          }
          if (/FROM tb WHERE id = \?/i.test(s)) return tables.tb.get(args[0]) || null;
          if (/FROM td_cong WHERE tok = \?/i.test(s)) return tables.td_cong.get(args[0]) || null;
          if (/SELECT tok FROM td_cong WHERE slug = \? AND tok != \?/i.test(s)) {
            return [...tables.td_cong.values()].find(x => x.slug === args[0] && x.tok !== args[1]) || null;
          }
          if (/FROM td_ho_so WHERE ma = \? AND tok = \?/i.test(s)) {
            const h = tables.td_ho_so.get(args[0]);
            return h && h.tok === args[1] ? h : null;
          }
          if (/SELECT COUNT\(\*\) AS n FROM td_ho_so WHERE tok = \?/i.test(s)) {
            const n = [...tables.td_ho_so.values()].filter(x => x.tok === args[0] && x.tao > args[1]).length;
            return { n };
          }
          if (/FROM td_anh a JOIN td_cong c ON c\.tok = a\.tok WHERE c\.slug = \?/i.test(s)) {
            const c = [...tables.td_cong.values()].find(x => x.slug === args[0]);
            return c ? (tables.td_anh.get(c.tok) || null) : null;
          }
          if (/FROM td_anh WHERE tok = \?/i.test(s)) return tables.td_anh.get(args[0]) || null;
          return null;
        },
        async all() {
          if (/SELECT r2_key FROM gt_anh WHERE so = \?/i.test(s)) {
            return { results: [...tables.gt_anh.values()].filter(x => x.so === args[0] && x.r2_key).map(x => ({ r2_key: x.r2_key })) };
          }
          if (/SELECT id FROM vb_file WHERE cty = \?/i.test(s)) {
            const ids = [...tables.vb_file.values()].filter(f => {
              if (f.cty !== args[0]) return false;
              if (f.r2_key) return true;
              const cnt = [...tables.vb_part.values()].filter(p => p.id === f.id).length;
              return cnt === f.n;
            }).map(f => ({ id: f.id }));
            return { results: ids };
          }
          if (/SELECT i, v FROM vb_part WHERE id = \?/i.test(s)) {
            return { results: [...tables.vb_part.values()].filter(p => p.id === args[0]).sort((a, b) => a.i - b.i) };
          }
          if (/SELECT r2_key FROM td_ho_so WHERE r2_key IS NOT NULL AND ma IN/i.test(s)) {
            const set = new Set(args);
            return { results: [...tables.td_ho_so.values()].filter(h => set.has(h.ma) && h.r2_key).map(h => ({ r2_key: h.r2_key })) };
          }
          if (/SELECT ma FROM td_ho_so WHERE tok = \? AND ma IN/i.test(s)) {
            const [tok, ...mas] = args;
            const set = new Set(mas);
            return { results: [...tables.td_ho_so.values()].filter(h => h.tok === tok && set.has(h.ma)).map(h => ({ ma: h.ma })) };
          }
          if (/SELECT ma FROM td_ho_so WHERE tok = \?/i.test(s)) {
            return { results: [...tables.td_ho_so.values()].filter(h => h.tok === args[0]).map(h => ({ ma: h.ma })) };
          }
          if (/SELECT data FROM td_cv_part WHERE ma = \?/i.test(s)) {
            return { results: [...tables.td_cv_part.values()].filter(p => p.ma === args[0]).sort((a, b) => a.i - b.i) };
          }
          if (/SELECT r2_key FROM tb WHERE at < \? AND r2_key IS NOT NULL/i.test(s)) {
            return { results: [...tables.tb.values()].filter(x => x.at < args[0] && x.r2_key).map(x => ({ r2_key: x.r2_key })) };
          }
          if (/SELECT r2_key FROM td_ho_so WHERE tao < \? AND r2_key IS NOT NULL/i.test(s)) {
            return { results: [...tables.td_ho_so.values()].filter(x => x.tao < args[0] && x.r2_key).map(x => ({ r2_key: x.r2_key })) };
          }
          return { results: [] };
        }
      };
      return stmt;
    },
    async batch(stmts) {
      if (failNextRun) { failNextRun = false; throw new Error('Simulated D1 batch error'); }
      return stmts.map(st => runSingle(st._sql, st._args()));
    }
  };
  return db;
}

function loadWorkerMediaRuntime() {
  const mediaHelpers = extractSlice(hrSrc, 'export async function anhPut(', 'export async function gtSyncUpd(');
  const vbTbSlice = extractSlice(notifySrc, 'export const VB_PART = ', null);
  const tdSlice = extractSlice(recruitmentSrc, 'export const TD_CV_MAX = ', 'export function isAllowedTopcvUrl(');
  const migrate28 = extractSlice(schemaSrc, 'export const MIGRATE_V28 = [', 'export let schemaOk = false;');

  const ctx = {
    ...r2Module,
    URL, Headers, Request, Response, Uint8Array, ArrayBuffer, Date, Math, JSON, Map, Set, Number, String, Array, RegExp, Object, Promise, Error,
    crypto: globalThis.crypto,
    atob: globalThis.atob,
    btoa: globalThis.btoa,
    TextEncoder,
    b64ToBytes: r2Module.base64ToBytes,
    randHex: (n) => 'f'.repeat(n * 2),
    htmlEsc: (s) => String(s),
    isoVN: (ts) => new Date(ts + 7 * 3600e3).toISOString().slice(0, 10),
    bad: (loi, st = 400) => makeJson({ ok: false, loi }, st),
    hsLite: async () => ({ NV01: { cty: 'Alpha', pb: 'KT' } }),
    later: () => {},
    pushTo: async () => 0,
    setCfg: async () => {},
    tbLuuThang: (cfg) => { const m = parseInt(cfg.tb_luu_thang, 10); return [0, 6, 12, 24].includes(m) ? m : 12; },
    console: { warn: () => {}, error: () => {}, log: () => {} }
  };
  vm.createContext(ctx);
  vm.runInContext(`${migrate28}\n${mediaHelpers}\n${vbTbSlice}\n${tdSlice}`, ctx, { filename: 'worker-r2-slice.js' });
  return ctx;
}

test('worker.js MIGRATE_V28: adds r2_key to all 6 remaining media tables after V27', () => {
  const ctx = loadWorkerMediaRuntime();
  const sqls = vm.runInContext('MIGRATE_V28', ctx);
  assert.deepEqual([...sqls], [
    'ALTER TABLE anh ADD COLUMN r2_key TEXT',
    'ALTER TABLE gt_anh ADD COLUMN r2_key TEXT',
    'ALTER TABLE td_ho_so ADD COLUMN r2_key TEXT',
    'ALTER TABLE vb_file ADD COLUMN r2_key TEXT',
    'ALTER TABLE kho_file ADD COLUMN r2_key TEXT',
    'ALTER TABLE td_anh ADD COLUMN r2_key TEXT'
  ]);
  assert.match(schemaSrc, /if \(sv < 28\) \{[\s\S]*MIGRATE_V28[\s\S]*schema_v', '28'/);
});

test('worker.js anh (avatar) & gt_anh: R2 write/read/overwrite/delete + rollback + D1 fallback + legacy read', async () => {
  const ctx = loadWorkerMediaRuntime();
  const db = createWorkerMediaDb();
  const r2 = createMockR2();
  const envR2 = { R2_MEDIA: r2.binding };

  // anh with R2
  await ctx.anhPut(envR2, db, 'NV01', JPEG_B64, NOW);
  const row1 = db.tables.anh.get('NV01');
  assert.equal(row1.data, null);
  assert.ok(row1.r2_key && r2.store.has(row1.r2_key));

  const resp1 = await ctx.anhGetResp(envR2, db, 'NV01');
  assert.equal(resp1.status, 200);
  assert.equal(resp1.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(new Uint8Array(await resp1.arrayBuffer()), JPEG_BYTES);

  const json1 = await ctx.anhGetJson(envR2, db, 'NV01');
  assert.deepEqual({ ...json1 }, { ok: true, data: JPEG_B64, at: NOW });

  // Overwrite deletes old R2 key
  await ctx.anhPut(envR2, db, 'NV01', Buffer.from(JPEG_BYTES_2).toString('base64'), NOW + 100);
  const row2 = db.tables.anh.get('NV01');
  assert.notEqual(row2.r2_key, row1.r2_key);
  assert.equal(r2.store.has(row1.r2_key), false);
  assert.equal(r2.store.has(row2.r2_key), true);

  // DB error rolls back newly uploaded R2 object
  db.setFailNext(true);
  await assert.rejects(() => ctx.anhPut(envR2, db, 'NV01', JPEG_B64, NOW + 200), /Simulated D1 write error/);
  assert.equal(r2.store.size, 1);
  assert.equal(r2.store.has(row2.r2_key), true);

  // Delete removes D1 row + R2 object
  await ctx.anhDel(envR2, db, 'NV01');
  assert.equal(db.tables.anh.has('NV01'), false);
  assert.equal(r2.store.size, 0);

  // Fallback without R2
  await ctx.anhPut({}, db, 'NV02', JPEG_B64, NOW);
  assert.equal(db.tables.anh.get('NV02').r2_key, null);
  assert.equal(db.tables.anh.get('NV02').data, JPEG_B64);

  // Legacy read with R2 enabled
  const legacyResp = await ctx.anhGetResp(envR2, db, 'NV02');
  assert.equal(legacyResp.status, 200);
  assert.deepEqual(new Uint8Array(await legacyResp.arrayBuffer()), JPEG_BYTES);
  assert.deepEqual({ ...(await ctx.anhGetJson(envR2, db, 'NV02')) }, { ok: true, data: JPEG_B64, at: NOW });

  // gt_anh R2 + legacy fallback
  await r2Module.putMedia(envR2, 'gt/GT-1/0/abc.png', PNG_BYTES, 'image/png');
  db.tables.gt_anh.set('GT-1|0', { so: 'GT-1', i: 0, loai: 'image/png', v: null, r2_key: 'gt/GT-1/0/abc.png' });
  db.tables.gt_anh.set('GT-2|0', { so: 'GT-2', i: 0, loai: 'image/jpeg', v: JPEG_B64, r2_key: null });

  const gtR2 = await ctx.gtAnhResp(envR2, db, 'GT-1', 0);
  assert.equal(gtR2.status, 200);
  assert.equal(gtR2.headers.get('content-type'), 'image/png');
  assert.deepEqual(new Uint8Array(await gtR2.arrayBuffer()), PNG_BYTES);
  assert.equal(await ctx.gtAnhDataUrl(envR2, db, 'GT-1', 0), PNG_DATA_URL);
  assert.deepEqual([...await ctx.gtAnhDelKeys(db, 'GT-1')], ['gt/GT-1/0/abc.png']);

  const gtLeg = await ctx.gtAnhResp(envR2, db, 'GT-2', 0);
  assert.equal(gtLeg.status, 200);
  assert.deepEqual(new Uint8Array(await gtLeg.arrayBuffer()), JPEG_BYTES);
  assert.equal(await ctx.gtAnhDataUrl(envR2, db, 'GT-2', 0), JPEG_DATA_URL);
});

test('worker.js vb_file (single & out-of-order multi-chunk) & tb: R2 lifecycle + D1 fallback + legacy read', async () => {
  const ctx = loadWorkerMediaRuntime();
  const db = createWorkerMediaDb();
  const r2 = createMockR2();
  const envR2 = { R2_MEDIA: r2.binding };
  const jc = makeJson;
  const ctyOk = () => true;
  const reqPost = new Request('https://hr.alphabooks.vn/api/sync/vb-file', { method: 'POST' });

  // Single-chunk PDF straight to R2 (0 rows in vb_part)
  const pdfB64 = Buffer.from(PDF_BYTES).toString('base64');
  await ctx.vbTbApi('vb-file', envR2, db, {}, { id: 'doc01', cty: 'Alpha', i: 0, n: 1, data: pdfB64, size: PDF_BYTES.length, ten: 'quy-che.pdf', loai: 'application/pdf' }, new URL('https://hr.alphabooks.vn/api/sync/vb-file'), reqPost, NOW, false, jc, ctyOk);
  assert.equal(db.tables.vb_part.size, 0);
  const f1 = db.tables.vb_file.get('doc01');
  assert.ok(f1.r2_key && r2.store.has(f1.r2_key));
  const ids1 = await (await ctx.vbTbApi('vb-ids', envR2, db, {}, {}, new URL('https://hr.alphabooks.vn/api/sync/vb-ids?cty=Alpha'), reqPost, NOW, false, jc, ctyOk)).json();
  assert.deepEqual(ids1.ids, ['doc01']);
  const dl1 = await ctx.vbFileResp(envR2, db, 'doc01', false);
  assert.equal(dl1.headers.get('content-type'), 'application/pdf');
  assert.match(dl1.headers.get('content-disposition'), /^inline; filename\*=UTF-8''quy-che\.pdf$/);
  assert.deepEqual(new Uint8Array(await dl1.arrayBuffer()), PDF_BYTES);

  // Overwrite deletes old R2 key
  await ctx.vbTbApi('vb-file', envR2, db, {}, { id: 'doc01', cty: 'Alpha', i: 0, n: 1, data: PNG_B64, size: PNG_BYTES.length, ten: 'moi.png', loai: 'image/png' }, new URL('https://hr.alphabooks.vn/api/sync/vb-file'), reqPost, NOW + 10, false, jc, ctyOk);
  assert.equal(r2.store.has(f1.r2_key), false);
  const f1New = db.tables.vb_file.get('doc01');
  assert.ok(r2.store.has(f1New.r2_key));

  // Multi-chunk out-of-order upload (i=1 then i=0) -> assembles to 1 R2 object & purges vb_part
  const fullData = new Uint8Array(2048);
  for (let i = 0; i < fullData.length; i++) fullData[i] = (i * 7) % 256;
  const fullB64 = Buffer.from(fullData).toString('base64');
  const mid = 513; // intentionally not multiple of 4 to verify join-before-decode
  await ctx.vbTbApi('vb-file', envR2, db, {}, { id: 'doc02', cty: 'Alpha', i: 1, n: 2, data: fullB64.slice(mid), size: fullData.length, ten: 'noi-quy.bin', loai: 'application/octet-stream' }, new URL('https://hr.alphabooks.vn/api/sync/vb-file'), reqPost, NOW, false, jc, ctyOk);
  assert.equal(db.tables.vb_part.size, 1);
  await ctx.vbTbApi('vb-file', envR2, db, {}, { id: 'doc02', cty: 'Alpha', i: 0, n: 2, data: fullB64.slice(0, mid), size: fullData.length, ten: 'noi-quy.bin', loai: 'application/octet-stream' }, new URL('https://hr.alphabooks.vn/api/sync/vb-file'), reqPost, NOW, false, jc, ctyOk);
  assert.equal(db.tables.vb_part.size, 0, 'Sau khi ghép lên R2 phải xóa mảnh tạm vb_part');
  const f2 = db.tables.vb_file.get('doc02');
  assert.ok(f2.r2_key && r2.store.has(f2.r2_key));
  const dl2 = await ctx.vbFileResp(envR2, db, 'doc02', false);
  assert.deepEqual(new Uint8Array(await dl2.arrayBuffer()), fullData);

  // vb-xoa deletes R2 object + D1 row
  await ctx.vbTbApi('vb-xoa', envR2, db, {}, { ids: ['doc01', 'doc02'] }, new URL('https://hr.alphabooks.vn/api/sync/vb-xoa'), reqPost, NOW, false, jc, ctyOk);
  assert.equal(db.tables.vb_file.size, 0);
  assert.equal(r2.store.size, 0);

  // Fallback without R2 + legacy read when R2 enabled
  await ctx.vbTbApi('vb-file', {}, db, {}, { id: 'doc_leg', cty: 'Alpha', i: 0, n: 1, data: pdfB64, size: PDF_BYTES.length, ten: 'cu.pdf', loai: 'application/pdf' }, new URL('https://hr.alphabooks.vn/api/sync/vb-file'), reqPost, NOW, false, jc, ctyOk);
  assert.equal(db.tables.vb_file.get('doc_leg').r2_key, null);
  assert.equal(db.tables.vb_part.size, 1);
  const legIds = await (await ctx.vbTbApi('vb-ids', envR2, db, {}, {}, new URL('https://hr.alphabooks.vn/api/sync/vb-ids?cty=Alpha'), reqPost, NOW, false, jc, ctyOk)).json();
  assert.deepEqual(legIds.ids, ['doc_leg']);
  const legResp = await ctx.vbFileResp(envR2, db, 'doc_leg', false);
  assert.deepEqual(new Uint8Array(await legResp.arrayBuffer()), PDF_BYTES);

  // tb POST with image -> R2, duplicate id does NOT leak R2, tb-xoa deletes tb + orphaned tbf- vb_file from R2
  await ctx.vbTbApi('vb-file', envR2, db, {}, { id: 'tbf-abc1', cty: 'Alpha', i: 0, n: 1, data: pdfB64, size: PDF_BYTES.length, ten: 'dinh-kem.pdf', loai: 'application/pdf' }, new URL('https://hr.alphabooks.vn/api/sync/vb-file'), reqPost, NOW, false, jc, ctyOk);
  const tbKeyBefore = r2.store.size;
  await ctx.vbTbApi('tb', envR2, db, {}, { id: 'tb_r2_1', cty: 'Alpha', tieu_de: 'TB ảnh', noi_dung: 'Hi', anh: PNG_DATA_URL, loai: 'tbf', ref: 'tbf-abc1', den: { all: 1 } }, new URL('https://hr.alphabooks.vn/api/sync/tb'), reqPost, NOW, false, jc, ctyOk);
  assert.equal(db.tables.tb.get('tb_r2_1').anh, null);
  assert.ok(db.tables.tb.get('tb_r2_1').r2_key);
  assert.equal(r2.store.size, tbKeyBefore + 1);

  // Duplicate id should not add another object to R2
  await ctx.vbTbApi('tb', envR2, db, {}, { id: 'tb_r2_1', cty: 'Alpha', tieu_de: 'TB dup', noi_dung: 'Dup', anh: JPEG_DATA_URL, den: { all: 1 } }, new URL('https://hr.alphabooks.vn/api/sync/tb'), reqPost, NOW, false, jc, ctyOk);
  assert.equal(r2.store.size, tbKeyBefore + 1);

  await ctx.vbTbApi('tb-xoa', envR2, db, {}, { id: 'tb_r2_1' }, new URL('https://hr.alphabooks.vn/api/sync/tb-xoa'), reqPost, NOW, false, jc, ctyOk);
  assert.equal(r2.store.size, 0, 'Xóa tb phải xóa cả ảnh tb và file đính kèm tbf- trên R2');
});

test('worker.js recruitment CV (tdNop/tdCvResp/tdDelHs), portal OG (td_anh), and tbDon cleanup', async () => {
  const ctx = loadWorkerMediaRuntime();
  const db = createWorkerMediaDb();
  const r2 = createMockR2();
  const envR2 = { R2_MEDIA: r2.binding };

  const tok = 'abcdefgh';
  const key = 'secret-portal-key-123456';
  const keyHash = await ctx.tdSha(key);

  // Upload portal + OG JPEG to R2
  const reqCong = new Request('https://hr.alphabooks.vn/api/cong', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tok, key, slug: 'alpha-careers', ten: 'Alpha', html: '<h1>Join</h1>', jobs: ['dev'], og: JPEG_DATA_URL })
  });
  const resCong = await ctx.tdCongApi(db, reqCong, new URL(reqCong.url), '/api/cong', envR2);
  assert.equal(resCong.status, 200);
  const og1 = db.tables.td_anh.get(tok);
  assert.equal(og1.v, null);
  assert.ok(og1.r2_key && r2.store.has(og1.r2_key));

  const ogResp = await ctx.tdTrang(db, new URL('https://hr.alphabooks.vn/tuyen-dung/alpha-careers/anh-chia-se.jpg'), envR2);
  assert.equal(ogResp.status, 200);
  assert.equal(ogResp.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(new Uint8Array(await ogResp.arrayBuffer()), JPEG_BYTES);

  // Submit CV with R2 (0 rows in td_cv_part)
  const fd = new FormData();
  fd.set('tok', tok);
  fd.set('job', 'dev');
  fd.set('name', 'Nguyễn Văn A');
  fd.set('phone', '0901234567');
  fd.set('email', 'a@example.com');
  fd.set('consent', 'true');
  fd.set('cv', new File([PDF_BYTES], 'cv.pdf', { type: 'application/pdf' }));
  const reqNop = new Request('https://hr.alphabooks.vn/api/ung-tuyen', { method: 'POST', body: fd });
  const resNop = await (await ctx.tdNop(db, reqNop, envR2)).json();
  assert.equal(resNop.ok, true);
  assert.equal(db.tables.td_cv_part.size, 0);
  const hs = db.tables.td_ho_so.get(resNop.code);
  assert.equal(hs.cv_parts, 0);
  assert.ok(hs.r2_key && r2.store.has(hs.r2_key));

  // Download CV via /api/cong/cv
  const reqCv = new Request(`https://hr.alphabooks.vn/api/cong/cv?tok=${tok}&key=${key}&ma=${resNop.code}`, { method: 'GET' });
  const resCv = await ctx.tdCongApi(db, reqCv, new URL(reqCv.url), '/api/cong/cv', envR2);
  assert.equal(resCv.status, 200);
  assert.equal(resCv.headers.get('content-type'), 'application/pdf');
  assert.equal(resCv.headers.get('cache-control'), 'no-store');
  assert.deepEqual(new Uint8Array(await resCv.arrayBuffer()), PDF_BYTES);

  // Legacy CV fallback (r2_key = null, chunk in td_cv_part)
  db.tables.td_ho_so.set('HS_LEG', { ma: 'HS_LEG', tok, job: 'dev', cv_loai: 'application/pdf', cv_parts: 1, r2_key: null, tao: NOW });
  db.tables.td_cv_part.set('HS_LEG|0', { ma: 'HS_LEG', i: 0, data: PDF_BYTES.buffer.slice(0) });
  const legCv = await ctx.tdCvResp(envR2, db, db.tables.td_ho_so.get('HS_LEG'), 'HS_LEG');
  assert.equal(legCv.status, 200);
  assert.deepEqual(new Uint8Array(await legCv.arrayBuffer()), PDF_BYTES);

  // Portal shutdown deletes CVs (R2 + D1) and OG image (R2 + D1)
  const reqTat = new Request('https://hr.alphabooks.vn/api/cong/tat', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ tok, key })
  });
  await ctx.tdCongApi(db, reqTat, new URL(reqTat.url), '/api/cong/tat', envR2);
  assert.equal(db.tables.td_ho_so.size, 0);
  assert.equal(db.tables.td_cv_part.size, 0);
  assert.equal(db.tables.td_anh.size, 0);
  assert.equal(r2.store.size, 0);

  // Verify tbDon purges expired tb & td_ho_so R2 objects
  const oldTs = NOW - 400 * 864e5;
  await r2Module.putMedia(envR2, 'feed/old.png', PNG_BYTES, 'image/png');
  await r2Module.putMedia(envR2, 'cv/OLD/cv.pdf', PDF_BYTES, 'application/pdf');
  await r2Module.putMedia(envR2, 'feed/new.png', PNG_BYTES, 'image/png');
  db.tables.tb.set('old', { id: 'old', at: oldTs, anh: null, r2_key: 'feed/old.png' });
  db.tables.tb.set('new', { id: 'new', at: NOW, anh: null, r2_key: 'feed/new.png' });
  db.tables.td_ho_so.set('OLD', { ma: 'OLD', tao: oldTs, r2_key: 'cv/OLD/cv.pdf' });

  await ctx.tbDon(db, { tb_luu_thang: '12', tb_don_day: '' }, NOW, envR2);
  assert.equal(r2.store.has('feed/old.png'), false);
  assert.equal(r2.store.has('cv/OLD/cv.pdf'), false);
  assert.equal(r2.store.has('feed/new.png'), true);
});

test('worker.js topcvWebhook: stores CV in R2 when R2_MEDIA bound (0 td_cv_part rows) and falls back to D1 otherwise', async () => {
  const ipSnippet = extractSlice(helpersSrc, 'export function safeEq(a, b)', 'export function expandV6(ip)');
  const topcvSnippet = extractSlice(recruitmentSrc, 'export function isAllowedTopcvUrl(rawUrl)', '/* ---------- TopCV admin API ---------- */');
  const cvTypeSnippet = extractSlice(recruitmentSrc, 'export function tdCvType(b)', 'export const TD_CV_SAFE');
  const tdJSnippet = extractSlice(recruitmentSrc, 'export const tdJ = ', 'export function tdPage(');

  const r2 = createMockR2();
  const db = createWorkerMediaDb();
  const envR2 = { R2_MEDIA: r2.binding };

  const ctx = {
    ...r2Module,
    enc: new TextEncoder(),
    URL, Headers, Request, Response, Uint8Array, ArrayBuffer, Date, Math, JSON,
    crypto: globalThis.crypto,
    console: { warn: () => {}, error: () => {}, log: () => {} },
    fetch: async () => ({
      ok: true,
      status: 200,
      headers: new Headers(),
      arrayBuffer: async () => PDF_BYTES.buffer.slice(0),
      json: async () => ({ id: 'mail-1' })
    }),
    TD_CV_MAX: 5 * 1024 * 1024,
    TD_PART: 1500000,
    getCfg: async () => ({ topcv_key: 'tcv_secret_123' }),
    b64ToBytes: r2Module.base64ToBytes,
    resolveMailSender: () => null,
    randHex: () => 'abc123',
    htmlEsc: (s) => String(s)
  };
  vm.createContext(ctx);
  vm.runInContext(`${tdJSnippet}\n${cvTypeSnippet}\n${ipSnippet}\n${topcvSnippet}`, ctx, { filename: 'worker-topcv-r2.js' });

  const makeReq = (candId) => new Request('https://hr.alphabooks.vn/api/topcv/webhook', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': 'tcv_secret_123' },
    body: JSON.stringify({
      candidate_id: candId,
      candidate_name: 'Trần Thị B',
      email: 'b@example.com',
      phone: '0909876543',
      cv_base64: Buffer.from(PDF_BYTES).toString('base64')
    })
  });

  // With R2 enabled
  const resR2 = await (await ctx.topcvWebhook(db, makeReq('C1'), new URL('https://hr.alphabooks.vn/api/topcv/webhook'), envR2)).json();
  assert.equal(resR2.ok, true);
  const hsR2 = db.tables.td_ho_so.get(resR2.ma);
  assert.equal(hsR2.cv_parts, 0);
  assert.ok(hsR2.r2_key && r2.store.has(hsR2.r2_key));
  assert.equal(db.tables.td_cv_part.size, 0);

  // Without R2 (D1 fallback)
  const resFb = await (await ctx.topcvWebhook(db, makeReq('C2'), new URL('https://hr.alphabooks.vn/api/topcv/webhook'), {})).json();
  assert.equal(resFb.ok, true);
  const hsFb = db.tables.td_ho_so.get(resFb.ma);
  assert.equal(hsFb.r2_key, null);
  assert.equal(hsFb.cv_parts, 1);
  assert.equal(db.tables.td_cv_part.size, 1);
});
