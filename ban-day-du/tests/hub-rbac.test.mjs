import test from 'node:test';
import assert from 'node:assert/strict';

const routerUrl = new URL('../src/modules/hub-router.js', import.meta.url);
const { handleHubApi, requireHubAdmin } = await import(routerUrl.href);

const NOW = Date.parse('2026-12-20T03:00:00Z');

const ADMIN_SYS = { ma: 'QT01', ten: 'Admin Hệ Thống', r: 'qt', sys: 1 };
const ADMIN_READONLY = { ma: 'QT02', ten: 'Admin Chỉ Xem', r: 'viewer', sys: 0 };
const ADMIN_DEPT = { ma: 'QT03', ten: 'Admin Phòng Ban', r: 'tbp', sys: 0 };
const ADMIN_NONE = { ma: 'QT04', ten: 'Admin Chưa Vai Trò', r: 'none', sys: 0 };
const ADMIN_WRITER = { ma: 'QT05', ten: 'Admin Ghi Toàn Cty', r: 'hr', sys: 0 };

const SCOPE_SYS = { sys: 1, w: 1, dv: 'all', pb: [], q: {}, can: () => true, unitOk: () => true };
const SCOPE_READONLY = { sys: 0, w: false, dv: 'all', pb: [], q: { ns: 'x' }, can: () => false, unitOk: () => true };
const SCOPE_DEPT = { sys: 0, w: true, dv: 'all', pb: ['PB1'], q: { ns: 's' }, can: () => false, unitOk: () => true };
const SCOPE_NONE = { none: 1, sys: 0, w: 0, dv: [], pb: [], q: {}, can: () => false, unitOk: () => false };
const SCOPE_WRITER = { sys: 0, w: true, dv: 'all', pb: [], q: { ns: 's' }, can: () => true, unitOk: () => true };

const EMP_NORMAL = { vai: 'nv', nv: { ma: 'NV01', ten: 'Nhân viên 1', pb: 'PB1', cty: 'Alpha' } };
const EMP_LEADER = { vai: 'nv', nv: { ma: 'LD01', ten: 'Chủ nhiệm CLB A', pb: 'PB1', cty: 'Alpha' } };

function makeDb() {
  const writes = [];
  const data = {
    clubs: [
      { id: 'clubA', ten: 'CLB Đọc sách', leader_ma: 'LD01', active: 1 },
      { id: 'clubB', ten: 'CLB Chạy bộ', leader_ma: 'LD02', active: 1 }
    ],
    events: [
      { id: 'evA', club_id: 'clubA', tieu_de: 'Sự kiện A', mo_ta: '', loai: 'event', start_at: NOW + 3600000, end_at: NOW + 7200000, dia_diem: 'HN', capacity: 50, bonus_coins: 0, checkin_code: 'ABC123', status: 'open', created_at: NOW },
      { id: 'evB', club_id: 'clubB', tieu_de: 'Sự kiện B', mo_ta: '', loai: 'event', start_at: NOW + 3600000, end_at: NOW + 7200000, dia_diem: 'HCM', capacity: 50, bonus_coins: 0, checkin_code: 'XYZ789', status: 'open', created_at: NOW }
    ],
    comments: [
      { id: 10, tb_id: 'tb1', ma: 'NV02', ten: 'NV 2', nd: 'Bình luận người khác', an: 0, at: NOW },
      { id: 11, tb_id: 'tb1', ma: 'NV01', ten: 'NV 1', nd: 'Bình luận của mình', an: 0, at: NOW }
    ],
    kudos: [
      { id: 'k1', from_ma: 'NV02', from_ten: 'NV 2', to_ma: 'NV03', to_ten: 'NV 3', to_pb: 'PB1', coins: 10, value_tag: 'tri_thuc', message: 'Cảm ơn nhiều nhé!', an: 0, at: NOW },
      { id: 'k2', from_ma: 'NV02', from_ten: 'NV 2', to_ma: 'NV03', to_ten: 'NV 3', to_pb: 'PB1', coins: 10, value_tag: 'tri_thuc', message: 'Bài kudos đã bị ẩn', an: 1, at: NOW - 1000 }
    ],
    surveys: [
      { id: 'sv1', cty: 'Alpha', tieu_de: 'Khảo sát Q4', mo_ta: '', an_danh: 1, den: JSON.stringify({ all: 1 }), cau_hoi: JSON.stringify(['Bạn thấy sao?']), trang_thai: 'mo', tu: null, den_ngay: null, nguoi: 'Admin', at: NOW }
    ],
    posts: [
      { id: 'tb1', cty: 'Alpha', tieu_de: 'Tin 1', noi_dung: 'Nội dung', popup: 0, loai: 'tb', nguoi: 'Admin', n: 1, at: NOW, den: JSON.stringify({ all: 1 }), r2_key: null, co_anh: 0 }
    ],
    rewards: [
      { id: 'rw1', ten: 'Sổ tay', mo_ta: '', loai: 'gift', cost: 50, stock: 10, max_per_user: 0, active: 1, sort_order: 0, start_at: null, end_at: null, created_at: NOW }
    ],
    orders: [
      { id: 'RW-202612-AA11', item_id: 'rw1', item_ten: 'Sổ tay', ma: 'NV01', ten: 'NV 1', cn: 'HN', cost: 50, qty: 1, status: 'pending', created_at: NOW, updated_at: NOW }
    ],
    badges: [
      { id: 'bg1', ten: 'Huy hiệu', mo_ta: '', icon: '🏅', rule_type: 'manual', threshold: 0, bonus_coins: 0, active: 1 }
    ]
  };

  function queryFirst(sql, args) {
    const s = sql.replace(/\s+/g, ' ').trim();
    if (/FROM club WHERE id = \? AND leader_ma = \? AND active = 1/i.test(s)) {
      return data.clubs.find(c => c.id === args[0] && c.leader_ma === args[1] && c.active === 1) || null;
    }
    if (/FROM club WHERE leader_ma = \? AND active = 1/i.test(s)) {
      return data.clubs.find(c => c.leader_ma === args[0] && c.active === 1) || null;
    }
    if (/FROM club WHERE id = \?/i.test(s)) {
      return data.clubs.find(c => c.id === args[0]) || null;
    }
    if (/FROM event WHERE id = \?/i.test(s)) {
      return data.events.find(e => e.id === args[0]) || null;
    }
    if (/FROM tb WHERE id = \?/i.test(s)) {
      return data.posts.find(t => t.id === args[0]) || null;
    }
    if (/FROM tb_cmt WHERE id = \?/i.test(s)) {
      return data.comments.find(c => c.id === Number(args[0])) || null;
    }
    if (/SELECT COUNT\(\*\) AS n FROM tb_cmt/i.test(s)) {
      return { n: data.comments.filter(c => c.tb_id === args[0] && c.an === 0).length };
    }
    if (/FROM survey WHERE id = \?/i.test(s)) {
      return data.surveys.find(sv => sv.id === args[0]) || null;
    }
    if (/FROM reward_order WHERE id = \?/i.test(s)) {
      return data.orders.find(o => o.id === args[0]) || null;
    }
    if (/FROM reward_item WHERE id = \?/i.test(s)) {
      return data.rewards.find(r => r.id === args[0]) || null;
    }
    if (/SELECT COUNT\(\*\) AS c FROM badge_def/i.test(s)) {
      return { c: data.badges.length };
    }
    if (/FROM badge_def WHERE id = \?/i.test(s)) {
      return data.badges.find(b => b.id === args[0]) || null;
    }
    if (/SELECT ma FROM nv WHERE ma = \? AND active = 1/i.test(s)) {
      return args[0] ? { ma: args[0] } : null;
    }
    if (/FROM nv n LEFT JOIN ho_so h ON h\.ma = n\.ma WHERE n\.ma = \?/i.test(s)) {
      return { pb: 'PB1', cty: 'Alpha', du_lieu: '{}' };
    }
    if (/FROM coin_wallet WHERE ma = \?/i.test(s)) {
      return { ma: args[0], give_balance: 100, spend_balance: 100, total_received: 0, total_given: 0, reset_ym: '2026-12', updated_at: NOW };
    }
    if (/SELECT COUNT\(\*\) AS total_kudos/i.test(s)) {
      return { total_kudos: 1, total_coins: 10, unique_senders: 1, unique_receivers: 1 };
    }
    if (/SELECT COUNT\(\*\) AS adj_count/i.test(s)) {
      return { adj_count: 0, adj_plus: 0, adj_minus: 0 };
    }
    return null;
  }

  function queryAll(sql, args) {
    const s = sql.replace(/\s+/g, ' ').trim();
    if (/FROM event e LEFT JOIN club c/i.test(s)) {
      if (/c\.leader_ma = \? AND c\.active = 1/i.test(s)) {
        const leaderMa = args[2];
        const leaderClubIds = new Set(data.clubs.filter(c => c.leader_ma === leaderMa && c.active === 1).map(c => c.id));
        return { results: data.events.filter(e => leaderClubIds.has(e.club_id)).map(e => ({ ...e, club_ten: 'CLB Đọc sách', going_count: 0, waitlist_count: 0, checked_in_count: 0 })) };
      }
      return { results: data.events.map(e => ({ ...e, club_ten: 'CLB', going_count: 0, waitlist_count: 0, checked_in_count: 0 })) };
    }
    if (/FROM club c/i.test(s)) return { results: data.clubs };
    if (/FROM event_rsvp/i.test(s)) return { results: [] };
    if (/FROM kudos k WHERE/i.test(s)) {
      const includeHidden = /WHERE 1 = 1/i.test(s);
      return { results: data.kudos.filter(k => includeHidden || k.an === 0).map(k => ({ ...k, clap: 0, heart: 0, fire: 0, my_react: '' })) };
    }
    if (/FROM tb_cmt WHERE tb_id = \?/i.test(s)) {
      const onlyVisible = /AND an = 0/i.test(s);
      return { results: data.comments.filter(c => c.tb_id === args[0] && (!onlyVisible || c.an === 0)) };
    }
    if (/FROM survey s/i.test(s)) return { results: data.surveys.map(sv => ({ ...sv, done_count: 0, da_lam: 0 })) };
    if (/FROM reward_item/i.test(s)) return { results: data.rewards };
    if (/FROM reward_order/i.test(s)) return { results: data.orders };
    if (/FROM badge_def/i.test(s)) return { results: data.badges };
    if (/FROM coin_wallet WHERE ma = \?/i.test(s)) {
      return { results: [{ ma: args[0], give_balance: 100, spend_balance: 100, total_received: 0, total_given: 0, reset_ym: '2026-12', updated_at: NOW }] };
    }
    if (/SELECT balance_after FROM coin_tx WHERE id = \?/i.test(s)) {
      return { results: [{ balance_after: 110 }] };
    }
    return { results: [] };
  }

  function makeStmt(sql, args = []) {
    return {
      sql,
      args,
      bind(...next) { return makeStmt(sql, next); },
      async first() { return queryFirst(sql, args); },
      async all() { return queryAll(sql, args); },
      async run() {
        writes.push({ sql, args });
        if (/UPDATE survey SET trang_thai/i.test(sql)) return { meta: { changes: 1 } };
        if (/UPDATE kudos SET an/i.test(sql)) return { meta: { changes: 1 } };
        if (/UPDATE tb_cmt SET an/i.test(sql)) return { meta: { changes: 1 } };
        if (/UPDATE reward_order SET status/i.test(sql)) return { meta: { changes: 1 } };
        if (/DELETE FROM tb_cmt/i.test(sql)) {
          data.comments = data.comments.filter(c => c.id !== Number(args[0]));
          return { meta: { changes: 1 } };
        }
        return { meta: { changes: 1, last_row_id: 99 } };
      }
    };
  }

  return {
    writes,
    data,
    prepare(sql) { return makeStmt(sql); },
    async batch(statements) {
      const out = [];
      for (const st of statements) {
        if (/^\s*SELECT/i.test(st.sql)) out.push(await st.all());
        else out.push(await st.run());
      }
      return out;
    }
  };
}

function makeCtx({ path, method = 'GET', body = {}, nv = null, qt = null, scope = null, omitQtScope = false, db = makeDb() }) {
  const url = new URL('https://hrm.example.test' + path);
  const req = new Request(url.href, {
    method,
    headers: { 'content-type': 'application/json' },
    body: ['GET', 'HEAD'].includes(method) ? undefined : JSON.stringify(body)
  });
  const logs = [];
  const cfgWrites = [];
  const ctx = {
    req,
    env: {},
    url,
    p: url.pathname,
    db,
    now: NOW,
    body,
    cfg: { dir_show_sdt: '0', ten_cty: 'Alpha Books' },
    sess: async vai => (vai === 'nv' ? nv : null),
    qtUser: async () => qt,
    qtLog: async (d, u, hd, k, kq) => { logs.push({ d, u, hd, k, kq }); },
    getCfg: async () => ({}),
    setCfg: async (_db, patch) => { cfgWrites.push(patch); },
    ensureSchema: async () => {},
    isoVN: t => new Date(t + 7 * 3600000).toISOString().slice(0, 10),
    upMa: v => String(v || '').trim().toUpperCase(),
    json: (data, status = 200, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...headers } }),
    hsLite: async () => ({ NV01: { cty: 'Alpha', pb: 'PB1' } }),
    tbHop: () => true,
    tbNguoiNhan: async () => [],
    pushTo: async () => {},
    later: () => {},
    randHex: n => 'a'.repeat(n * 2),
    demo: false,
    b64ToBytes: b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0)),
    adjustCoin: async () => ({ ok: true, balance: 120, tx_id: 'tx1' })
  };
  if (!omitQtScope) ctx.qtScope = async () => scope;
  return { ctx, logs, cfgWrites, db };
}

async function callHub(opts) {
  const harness = makeCtx(opts);
  const res = await handleHubApi(harness.ctx);
  assert.ok(res instanceof Response, `Expected Response for ${opts.method || 'GET'} ${opts.path}`);
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('application/json') ? await res.json() : await res.text();
  return { status: res.status, data, logs: harness.logs, cfgWrites: harness.cfgWrites, dbWrites: harness.db.writes };
}

const ADMIN_GET_ROUTES = [
  '/api/qt/hub/directory/config',
  '/api/qt/hub/events',
  '/api/qt/hub/events/qr?id=evA',
  '/api/qt/hub/events/attendees?id=evA',
  '/api/qt/hub/clubs',
  '/api/qt/hub/feed/stats',
  '/api/qt/hub/kudos/config',
  '/api/qt/hub/kudos/export?ym=2026-12',
  '/api/qt/hub/kudos/report?ym=2026-12',
  '/api/qt/hub/kudos/logs?ym=2026-12',
  '/api/qt/hub/kudos/adjustments?ym=2026-12',
  '/api/qt/hub/milestones/config',
  '/api/qt/hub/milestones/overview',
  '/api/qt/hub/rewards/items',
  '/api/qt/hub/rewards/orders',
  '/api/qt/hub/badges',
  '/api/qt/hub/surveys',
  '/api/qt/hub/surveys/report?id=sv1'
];

const ADMIN_WRITE_ROUTES = [
  { path: '/api/qt/hub/directory/config', method: 'POST', body: { show_sdt: true } },
  { path: '/api/qt/hub/events', method: 'POST', body: { tieu_de: 'Họp quý', loai: 'event', start_at: NOW + 1000, end_at: NOW + 7200000 } },
  { path: '/api/qt/hub/clubs', method: 'POST', body: { ten: 'CLB Cờ vua' } },
  { path: '/api/qt/hub/feed/post', method: 'POST', body: { tieu_de: 'Thông báo', noi_dung: 'Nội dung test', den: { all: 1 } } },
  { path: '/api/qt/hub/feed/poll', method: 'POST', body: { tb_id: 'tb1', cau_hoi: 'Chọn?', options: ['A', 'B'] } },
  { path: '/api/qt/hub/feed/comment-hide', method: 'POST', body: { id: 10, an: 1 } },
  { path: '/api/qt/hub/kudos/config', method: 'POST', body: { monthly_give: 120 } },
  { path: '/api/qt/hub/kudos/grant', method: 'POST', body: { ma: 'NV01', delta: 10, note: 'Thưởng thử nghiệm' } },
  { path: '/api/qt/hub/kudos/hide', method: 'POST', body: { id: 'k1', an: 1 } },
  { path: '/api/qt/hub/milestones/config', method: 'POST', body: { sinh_nhat: true, ky_niem: true, nhan_su_moi: true, gio: 8, phut: 30, an_sn: [] } },
  { path: '/api/qt/hub/milestones/run-now', method: 'POST', body: {} },
  { path: '/api/qt/hub/rewards/items', method: 'POST', body: { ten: 'Áo thun', loai: 'gift', cost: 100, stock: 5 } },
  { path: '/api/qt/hub/rewards/orders/status', method: 'POST', body: { id: 'RW-202612-AA11', status: 'approved' } },
  { path: '/api/qt/hub/badges', method: 'POST', body: { id: 'bg_new', ten: 'Huy hiệu mới', icon: '⭐', rule_type: 'manual', threshold: 0, bonus_coins: 0, active: 1 } },
  { path: '/api/qt/hub/badges', method: 'POST', body: { action: 'grant', ma: 'NV01', badge_id: 'bg1', note: 'Thưởng quý' } },
  { path: '/api/qt/hub/surveys', method: 'POST', body: { id: 'sv1', trang_thai: 'dong' } }
];

test('1. Chưa đăng nhập gọi toàn bộ /api/qt/hub/* → 401 (không ghi qtLog)', async () => {
  for (const path of ADMIN_GET_ROUTES) {
    const r = await callHub({ path, method: 'GET' });
    assert.equal(r.status, 401, `GET ${path} phải trả 401`);
    assert.equal(r.logs.length, 0);
  }
  for (const spec of ADMIN_WRITE_ROUTES) {
    const r = await callHub(spec);
    assert.equal(r.status, 401, `${spec.method} ${spec.path} phải trả 401`);
    assert.equal(r.logs.length, 0);
  }
});

test('2. Tài khoản chưa có vai trò (QS.none === 1) gọi toàn bộ GET/POST /api/qt/hub/* → 403 + qtLog', async () => {
  for (const path of ADMIN_GET_ROUTES) {
    const r = await callHub({ path, method: 'GET', qt: ADMIN_NONE, scope: SCOPE_NONE });
    assert.equal(r.status, 403, `GET ${path} phải trả 403`);
    assert.match(r.data.loi, /Tài khoản chưa được gán vai trò/);
    assert.equal(r.logs.length, 1, `GET ${path} phải ghi qtLog`);
    assert.equal(r.logs[0].u.ma, ADMIN_NONE.ma);
    assert.equal(r.logs[0].kq, 'chưa có vai trò');
  }
  for (const spec of ADMIN_WRITE_ROUTES) {
    const r = await callHub({ ...spec, qt: ADMIN_NONE, scope: SCOPE_NONE });
    assert.equal(r.status, 403, `${spec.method} ${spec.path} phải trả 403`);
    assert.match(r.data.loi, /Tài khoản chưa được gán vai trò/);
    assert.equal(r.logs.length, 1, `${spec.method} ${spec.path} phải ghi qtLog`);
    assert.equal(r.cfgWrites.length, 0);
    assert.equal(r.dbWrites.length, 0);
  }
});

test('3. Tài khoản chỉ-xem (QS.sys=0, QS.pb=[], QS.w=false): GET được phép (200), POST/PUT/DELETE → 403 + qtLog', async () => {
  for (const path of ADMIN_GET_ROUTES) {
    const r = await callHub({ path, method: 'GET', qt: ADMIN_READONLY, scope: SCOPE_READONLY });
    assert.equal(r.status, 200, `GET ${path} phải trả 200 cho chỉ-xem toàn công ty`);
    assert.equal(r.logs.length, 0);
  }
  for (const spec of ADMIN_WRITE_ROUTES) {
    const r = await callHub({ ...spec, qt: ADMIN_READONLY, scope: SCOPE_READONLY });
    assert.equal(r.status, 403, `${spec.method} ${spec.path} phải trả 403`);
    assert.equal(r.logs.length, 1, `${spec.method} ${spec.path} phải ghi qtLog`);
    assert.equal(r.logs[0].kq, 'thiếu quyền ghi');
    assert.equal(r.cfgWrites.length, 0);
    assert.equal(r.dbWrites.length, 0);
  }
  for (const method of ['PUT', 'DELETE']) {
    for (const path of ['/api/qt/hub/directory/config', '/api/qt/hub/events', '/api/qt/hub/feed/post', '/api/qt/hub/kudos/config', '/api/qt/hub/milestones/config', '/api/qt/hub/rewards/items', '/api/qt/hub/surveys']) {
      const r = await callHub({ path, method, qt: ADMIN_READONLY, scope: SCOPE_READONLY });
      assert.equal(r.status, 403, `${method} ${path} phải trả 403`);
      assert.equal(r.logs.length, 1, `${method} ${path} phải ghi qtLog`);
    }
  }
});

test('4. Tài khoản giới hạn phòng ban (QS.pb=["PB1"], QS.w=true) gọi GET & POST/PUT/DELETE /api/qt/hub/* → 403 + qtLog', async () => {
  for (const path of ADMIN_GET_ROUTES) {
    const r = await callHub({ path, method: 'GET', qt: ADMIN_DEPT, scope: SCOPE_DEPT });
    assert.equal(r.status, 403, `GET ${path} phải trả 403`);
    assert.equal(r.logs.length, 1, `GET ${path} phải ghi qtLog`);
    assert.equal(r.logs[0].kq, 'giới hạn phòng ban');
  }
  for (const spec of ADMIN_WRITE_ROUTES) {
    const r = await callHub({ ...spec, qt: ADMIN_DEPT, scope: SCOPE_DEPT });
    assert.equal(r.status, 403, `${spec.method} ${spec.path} phải trả 403`);
    assert.equal(r.logs.length, 1, `${spec.method} ${spec.path} phải ghi qtLog`);
    assert.equal(r.logs[0].kq, 'giới hạn phòng ban');
    assert.equal(r.cfgWrites.length, 0);
    assert.equal(r.dbWrites.length, 0);
  }
});

test('5. Quản trị hệ thống (QS.sys=1) và Admin ghi toàn công ty (QS.pb=[], QS.w=true) được phép gọi GET/POST trên cả 7 module', async () => {
  for (const [label, user, scope] of [['sys', ADMIN_SYS, SCOPE_SYS], ['writer', ADMIN_WRITER, SCOPE_WRITER]]) {
    for (const path of ADMIN_GET_ROUTES) {
      const r = await callHub({ path, method: 'GET', qt: user, scope });
      assert.equal(r.status, 200, `${label} GET ${path} phải trả 200`);
      assert.equal(r.logs.length, 0);
    }
    for (const spec of ADMIN_WRITE_ROUTES) {
      const r = await callHub({ ...spec, qt: user, scope });
      assert.equal(r.status, 200, `${label} ${spec.method} ${spec.path} phải trả 200`);
      assert.equal(r.logs.length, 0);
    }
  }
});

test('6. Nhánh admin trong /api/hub/* (kudos ?all=1 và feed comments delete) chặn đúng quyền, giữ nguyên cho NV', async () => {
  // kudos /api/hub/kudos/feed?all=1
  const empAll = await callHub({ path: '/api/hub/kudos/feed?all=1', nv: EMP_NORMAL });
  assert.equal(empAll.status, 200);
  assert.equal(empAll.data.list.every(k => k.an === 0), true, 'NV thường chỉ thấy kudos an=0');

  const deptAll = await callHub({ path: '/api/hub/kudos/feed?all=1', nv: EMP_NORMAL, qt: ADMIN_DEPT, scope: SCOPE_DEPT });
  assert.equal(deptAll.status, 403);
  assert.equal(deptAll.logs.length, 1);

  const noneAll = await callHub({ path: '/api/hub/kudos/feed?all=1', nv: EMP_NORMAL, qt: ADMIN_NONE, scope: SCOPE_NONE });
  assert.equal(noneAll.status, 403);
  assert.equal(noneAll.logs.length, 1);

  const viewerAll = await callHub({ path: '/api/hub/kudos/feed?all=1', nv: EMP_NORMAL, qt: ADMIN_READONLY, scope: SCOPE_READONLY });
  assert.equal(viewerAll.status, 200);
  assert.equal(viewerAll.data.list.some(k => k.an === 1), true, 'Chỉ-xem toàn cty xem được kudos ẩn');

  const sysAll = await callHub({ path: '/api/hub/kudos/feed?all=1', nv: EMP_NORMAL, qt: ADMIN_SYS, scope: SCOPE_SYS });
  assert.equal(sysAll.status, 200);
  assert.equal(sysAll.data.list.some(k => k.an === 1), true);

  // feed comments DELETE / POST delete
  const ownDel = await callHub({ path: '/api/hub/feed/comments?id=11', method: 'DELETE', nv: EMP_NORMAL });
  assert.equal(ownDel.status, 200, 'NV tự xóa bình luận của chính mình được phép');

  const otherDelByNv = await callHub({ path: '/api/hub/feed/comments?id=10', method: 'DELETE', nv: EMP_NORMAL });
  assert.equal(otherDelByNv.status, 403, 'NV xóa bình luận người khác bị chặn');

  const otherDelReadOnly = await callHub({ path: '/api/hub/feed/comments?id=10', method: 'DELETE', qt: ADMIN_READONLY, scope: SCOPE_READONLY });
  assert.equal(otherDelReadOnly.status, 403);
  assert.equal(otherDelReadOnly.logs.length, 1);

  const otherDelPostReadOnly = await callHub({ path: '/api/hub/feed/comments/delete', method: 'POST', body: { id: 10 }, qt: ADMIN_READONLY, scope: SCOPE_READONLY });
  assert.equal(otherDelPostReadOnly.status, 403);
  assert.equal(otherDelPostReadOnly.logs.length, 1);

  const otherDelDept = await callHub({ path: '/api/hub/feed/comments?id=10', method: 'DELETE', qt: ADMIN_DEPT, scope: SCOPE_DEPT });
  assert.equal(otherDelDept.status, 403);
  assert.equal(otherDelDept.logs.length, 1);

  const otherDelSys = await callHub({ path: '/api/hub/feed/comments?id=10', method: 'DELETE', qt: ADMIN_SYS, scope: SCOPE_SYS });
  assert.equal(otherDelSys.status, 200);

  // feed GET comments via qt-only dept-restricted must be blocked (would otherwise expose an=1)
  const hiddenCmtDept = await callHub({ path: '/api/hub/feed/comments?tb_id=tb1', qt: ADMIN_DEPT, scope: SCOPE_DEPT });
  assert.equal(hiddenCmtDept.status, 403);
  assert.equal(hiddenCmtDept.logs.length, 1);

  // Normal employee public /api/hub/* routes continue working
  assert.equal((await callHub({ path: '/api/hub/directory', nv: EMP_NORMAL })).status, 200);
  assert.equal((await callHub({ path: '/api/hub/kudos/wallet', nv: EMP_NORMAL })).status, 200);
  assert.equal((await callHub({ path: '/api/hub/rewards/orders', nv: EMP_NORMAL })).status, 200);
  assert.equal((await callHub({ path: '/api/hub/surveys', nv: EMP_NORMAL })).status, 200);
  assert.equal((await callHub({ path: '/api/hub/events', nv: EMP_NORMAL })).status, 200);
  assert.equal((await callHub({ path: '/api/hub/milestones', nv: EMP_NORMAL })).status, 200);
});

test('7. Events: giữ nguyên quyền Chủ nhiệm CLB, chặn Admin giới hạn phòng ban trên CLB khác và /api/qt/hub/clubs', async () => {
  const leaderEvents = await callHub({ path: '/api/qt/hub/events', nv: EMP_LEADER });
  assert.equal(leaderEvents.status, 200);
  assert.deepEqual(leaderEvents.data.list.map(e => e.id), ['evA']);

  const leaderQrOwn = await callHub({ path: '/api/qt/hub/events/qr?id=evA', nv: EMP_LEADER });
  assert.equal(leaderQrOwn.status, 200);

  const leaderQrOther = await callHub({ path: '/api/qt/hub/events/qr?id=evB', nv: EMP_LEADER });
  assert.equal(leaderQrOther.status, 403);

  const leaderClubs = await callHub({ path: '/api/qt/hub/clubs', nv: EMP_LEADER });
  assert.equal(leaderClubs.status, 403);

  const dualLeaderList = await callHub({ path: '/api/qt/hub/events', nv: EMP_LEADER, qt: ADMIN_DEPT, scope: SCOPE_DEPT });
  assert.equal(dualLeaderList.status, 200);
  assert.deepEqual(dualLeaderList.data.list.map(e => e.id), ['evA'], 'Leader có cookie qt giới hạn phòng ban chỉ thấy CLB mình quản lý');
  assert.equal(dualLeaderList.logs.length, 0, 'Không ghi log từ chối giả cho leader xem CLB mình');

  const dualLeaderOther = await callHub({ path: '/api/qt/hub/events/qr?id=evB', nv: EMP_LEADER, qt: ADMIN_DEPT, scope: SCOPE_DEPT });
  assert.equal(dualLeaderOther.status, 403);
  assert.equal(dualLeaderOther.logs.length, 1);

  const deptEventsNoSession = await callHub({ path: '/api/qt/hub/events', qt: ADMIN_DEPT, scope: SCOPE_DEPT });
  assert.equal(deptEventsNoSession.status, 403);
  assert.equal(deptEventsNoSession.logs.length, 1);
});

test('8. requireHubAdmin fail-closed khi thiếu qtScope và hỗ trợ QS.pb dạng chuỗi', async () => {
  const missingScope = makeCtx({ path: '/api/qt/hub/directory/config', method: 'GET', qt: ADMIN_SYS, omitQtScope: true });
  const r1 = await requireHubAdmin(missingScope.ctx, { write: false });
  assert.equal(r1.ok, false);
  assert.equal(r1.response.status, 403);
  assert.equal(missingScope.logs.length, 1);
  assert.equal(missingScope.logs[0].kq, 'thiếu qtScope');

  const strPb = makeCtx({ path: '/api/qt/hub/directory/config', method: 'GET', qt: ADMIN_DEPT, scope: { sys: 0, w: true, pb: 'PB1' } });
  const r2 = await requireHubAdmin(strPb.ctx);
  assert.equal(r2.ok, false);
  assert.equal(r2.response.status, 403);
  assert.equal(strPb.logs.length, 1);
  assert.equal(strPb.logs[0].kq, 'giới hạn phòng ban');

  const defaultWrite = makeCtx({ path: '/api/qt/hub/directory/config', method: 'DELETE', qt: ADMIN_READONLY, scope: SCOPE_READONLY });
  const r3 = await requireHubAdmin(defaultWrite.ctx);
  assert.equal(r3.ok, false);
  assert.equal(r3.response.status, 403);
  assert.equal(defaultWrite.logs[0].kq, 'thiếu quyền ghi');
});
