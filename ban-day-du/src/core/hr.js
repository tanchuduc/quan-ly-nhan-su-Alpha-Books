/* HR domain helpers: ZKTeco matching, shifts, profiles, onboarding, training, requests, approvals. */
import {
  VN, ISO_RE, MA_RE, CROSS_DUP_MS, hm2min, dayT, isoVN,
  isoDowW, addDaysIso, isoMonW, dmVN, upMa, jc, later,
  b64ToBytes, bad, chamDoi, getCfg, qtKvText, gunzipB64, gzipB64,
} from './helpers.js';
import { qtOf, qtScope, qtLog } from './auth.js';
import { pushTo } from './push.js';
import { DEMO, loadDemoHn, loadDemoDt, demoFind } from './demo.js';
import { hasR2, putMedia, getMediaResponse, getMediaBase64, deleteMedia } from '../modules/r2-media.js';

export function buildNvMatchMaps(nvs) {
  const byMa = {}, byMaNz = {}, byMcc = {}, offByMa = {}, offByMaNz = {}, offByMcc = {};
  for (const n of (nvs || [])) {
    const maU = String(n.ma || '').trim().toUpperCase();
    const mc = String(n.mcc || '').trim().toUpperCase();
    if (n.active) {
      if (maU) {
        byMa[maU] = n.ma;
        const nz = maU.replace(/^0+/, '');
        if (nz) byMaNz[nz] = Object.prototype.hasOwnProperty.call(byMaNz, nz) ? null : n.ma;
      }
      if (mc) { byMcc[mc] = n.ma; const nz = mc.replace(/^0+/, ''); if (nz && !byMcc[nz]) byMcc[nz] = n.ma; }
    } else {
      if (maU) {
        offByMa[maU] = n;
        const nz = maU.replace(/^0+/, '');
        if (nz && !offByMaNz[nz]) offByMaNz[nz] = n;
      }
      if (mc) { offByMcc[mc] = n; const nz = mc.replace(/^0+/, ''); if (nz && !offByMcc[nz]) offByMcc[nz] = n; }
    }
  }
  return { byMa, byMaNz, byMcc, offByMa, offByMaNz, offByMcc };
}

export function resolveNvMatch(maps, mccRaw, maRaw) {
  const mccU = String(mccRaw || '').trim().toUpperCase(), mccNz = mccU.replace(/^0+/, '');
  const maU = String(maRaw || '').trim().toUpperCase(), maNz = maU.replace(/^0+/, '');
  const ma = (mccU && maps.byMcc[mccU]) || (mccNz && maps.byMcc[mccNz]) || (maU && maps.byMa[maU]) || (mccU && maps.byMa[mccU]) || (maNz && maps.byMaNz[maNz]) || (mccNz && maps.byMaNz[mccNz]) || null;
  if (ma) return { ma, lyDo: '' };
  const ambig = (maNz && maps.byMaNz[maNz] === null) || (mccNz && maps.byMaNz[mccNz] === null);
  const off = (mccU && maps.offByMcc[mccU]) || (mccNz && maps.offByMcc[mccNz]) || (maU && maps.offByMa[maU]) || (mccU && maps.offByMa[mccU]) || (maNz && maps.offByMaNz[maNz]) || (mccNz && maps.offByMaNz[mccNz]) || null;
  const lyDo = ambig
    ? 'Máy chấm công: trùng nhiều mã khi bỏ số 0 đầu (mã máy ' + mccRaw + ') – điền cột Mã chấm công để phân biệt'
    : off
      ? 'Máy chấm công: nhân viên đã nghỉ / ngừng kích hoạt (' + off.ma + (off.ten ? ' – ' + off.ten : '') + ', mã máy ' + mccRaw + ')'
      : 'Máy chấm công: chưa khớp Mã NV / Mã chấm công (mã máy ' + mccRaw + ')';
  return { ma: null, lyDo };
}

export async function insertMatchedPunches(db, items, now, ipDefault) {
  if (!items || !items.length) return { them: 0, trung: 0, vaoToday: new Map() };
  items.sort((a, b) => a.t - b.t);
  let minT = Infinity, maxT = -Infinity;
  for (const it of items) { if (it.t < minT) minT = it.t; if (it.t > maxT) maxT = it.t; }
  const ex = (await db.prepare('SELECT id, ma, t, loai, cach, huy FROM cham WHERE t >= ? AND t <= ? ORDER BY t').bind(minT - 864e5, maxT + 864e5).all()).results || [];
  const byDay = {}, byMaTs = {}, cancelledMayTs = {};
  for (const e of ex) {
    if (e.huy) {
      if (e.cach === 'may') (cancelledMayTs[e.ma] = cancelledMayTs[e.ma] || []).push(e.t);
      continue;
    }
    const dk = e.ma + '|' + isoVN(e.t);
    (byDay[dk] = byDay[dk] || []).push(e);
    (byMaTs[e.ma] = byMaTs[e.ma] || []).push(e.t);
  }
  const st = [], todayIso = isoVN(now), vaoToday = new Map();
  let them = 0, trung = 0;
  for (const it of items) {
    const ts = byMaTs[it.ma] || (byMaTs[it.ma] = []);
    const cMay = cancelledMayTs[it.ma] || [];
    if (ts.some(et => Math.abs(et - it.t) < CROSS_DUP_MS) || cMay.some(et => Math.abs(et - it.t) < 60000)) { trung++; continue; }
    const dk = it.ma + '|' + isoVN(it.t), dl = byDay[dk] || (byDay[dk] = []);
    const minDayT = dl.reduce((m, x) => x.t < m ? x.t : m, Infinity);
    const finalLoai = it.loai === 'auto' ? (dl.length === 0 || it.t < minDayT ? 'vao' : 'ra') : it.loai;
    if (finalLoai === 'vao' && dl.length > 0 && it.t < minDayT) {
      for (const e of dl) {
        if (e.id && e.loai === 'vao' && e.cach === 'may' && e.t > it.t) {
          st.push(db.prepare("UPDATE cham SET loai = 'ra' WHERE id = ?").bind(e.id));
          e.loai = 'ra';
        }
      }
    }
    const rowIp = it.ip !== undefined ? it.ip : ipDefault;
    st.push(db.prepare("INSERT INTO cham (ma, t, loai, cach, ip, wifi, tb, ghi, nguoi) VALUES (?, ?, ?, 'may', ?, 0, ?, ?, 'Máy chấm công')").bind(it.ma, it.t, finalLoai, rowIp, it.tb, 'Đồng bộ ' + it.tb));
    ts.push(it.t); dl.push({ ma: it.ma, t: it.t, loai: finalLoai, cach: 'may' }); them++;
    if (finalLoai === 'vao' && isoVN(it.t) === todayIso) {
      const prevT = vaoToday.get(it.ma);
      if (!prevT || it.t < prevT) vaoToday.set(it.ma, it.t);
    }
  }
  for (let i = 0; i < st.length; i += 80) await db.batch(st.slice(i, i + 80));
  return { them, trung, vaoToday };
}

export async function rematchRejectedMay(db, now, ids) {
  let sql = "SELECT id, t, ma, ip, tb, ly_do FROM tu_choi WHERE ly_do LIKE 'Máy chấm công:%'";
  const binds = [];
  if (Array.isArray(ids) && ids.length) {
    const clean = [...new Set(ids.map(Number).filter(n => Number.isInteger(n) && n > 0))].slice(0, 500);
    if (!clean.length) return { khop: 0, them: 0, trung: 0, con_lai: 0 };
    sql += ' AND id IN (' + clean.map(() => '?').join(',') + ')';
    binds.push(...clean);
  }
  sql += ' ORDER BY t ASC LIMIT 2000';
  const rows = (await db.prepare(sql).bind(...binds).all()).results || [];
  if (!rows.length) return { khop: 0, them: 0, trung: 0, con_lai: 0 };
  const nvs = (await db.prepare('SELECT ma, ten, active, mcc FROM nv').all()).results || [];
  const maps = buildNvMatchMaps(nvs);
  const matched = [], matchedIds = [], updLyDo = [];
  let conLai = 0;
  for (const r of rows) {
    const mccRaw = String(r.ma || '').trim();
    const res = mccRaw ? resolveNvMatch(maps, mccRaw, '') : { ma: null, lyDo: '' };
    if (res.ma) {
      matched.push({ ma: res.ma, t: Number(r.t), loai: 'auto', tb: String(r.tb || 'ZKTeco').slice(0, 80), ip: String(r.ip || '') });
      matchedIds.push(r.id);
    } else {
      conLai++;
      if (res.lyDo && res.lyDo !== r.ly_do) updLyDo.push(db.prepare('UPDATE tu_choi SET ly_do = ? WHERE id = ?').bind(res.lyDo, r.id));
    }
  }
  let them = 0, trung = 0;
  if (matched.length) {
    const ins = await insertMatchedPunches(db, matched, now, '');
    them = ins.them; trung = ins.trung;
    for (let i = 0; i < matchedIds.length; i += 80) {
      const ch = matchedIds.slice(i, i + 80);
      await db.prepare('DELETE FROM tu_choi WHERE id IN (' + ch.map(() => '?').join(',') + ')').bind(...ch).run();
    }
  }
  for (let i = 0; i < updLyDo.length; i += 80) await db.batch(updLyDo.slice(i, i + 80));
  return { khop: matched.length, them, trung, con_lai: conLai };
}

export function lichCfg(cfg) { try { return JSON.parse(cfg.lich_cfg || 'null'); } catch (e) { return null; } }
export function lichClean(c) { // chỉ giữ trường cần cho trang nhân viên
  const s = (v, n) => String(v == null ? '' : v).slice(0, n), col = v => /^#[0-9a-fA-F]{3,8}$/.test(String(v || '')) ? v : '#64748b';
  const ca = (Array.isArray(c.ca) ? c.ca : []).slice(0, 30).map(x => ({ id: s(x.id, 10), ten: s(x.ten, 60), vao: s(x.vao, 5), ra: s(x.ra, 5), gio: +x.gio || 0, mau: col(x.mau), som: Math.max(0, Math.min(120, Math.round(+x.som || 0))), som_ngay: (Array.isArray(x.som_ngay) ? x.som_ngay : []).map(Number).filter(d => d >= 0 && d <= 6).slice(0, 7), cn: (Array.isArray(x.cn) ? x.cn : []).map(v => s(v, 20)).filter(Boolean).slice(0, 50), dow: Array.isArray(x.dow) ? x.dow.map(Number).filter(d => d >= 0 && d <= 6).slice(0, 7) : null })).filter(x => x.id && !x.id.includes('+')); // 02/12/2026 1.0.7: ca theo chi nhánh, theo thứ
  const kh = (Array.isArray(c.kh) ? c.kh : []).slice(0, 30).map(x => ({ k: s(x.k, 6), t: s(x.t, 80), mau: col(x.mau), chinh: x.chinh ? 1 : 0 })).filter(x => x.k);
  const mo = (Array.isArray(c.mo) ? c.mo : []).slice(0, 12).filter(x => ISO_RE.test(x.a) && ISO_RE.test(x.b) && ISO_RE.test(x.han)).map(x => ({ key: s(x.key, 20), ten: s(x.ten, 60), a: x.a, b: x.b, han: x.han }));
  const sx = (Array.isArray(c.sx) ? c.sx : []).slice(0, 2000).map(x => String(x).toUpperCase()).filter(x => MA_RE.test(x));
  const cn = (Array.isArray(c.cn) ? c.cn : []).slice(0, 50).map(x => ({ id: s(x.id, 20), ten: s(x.ten, 80), dc: s(x.dc, 160) })).filter(x => x.id && x.ten); // 02/12/2026 1.0.7: chi nhánh, địa điểm làm việc
  const can = {}; if (c.can && typeof c.can === 'object' && cn.length) { let k = 0; for (const iso of Object.keys(c.can).slice(0, 62)) { if (!ISO_RE.test(iso) || !mo.some(K => iso >= K.a && iso <= K.b)) continue; const D = c.can[iso] || {}; for (const id of Object.keys(D).slice(0, 20)) { if (!ca.some(x => x.id === id)) continue; for (const b of Object.keys(D[id] || {}).slice(0, 50)) { const v = D[id][b]; if (!cn.some(x => x.id === b) || !Array.isArray(v)) continue; ((can[iso] = can[iso] || {})[id] = can[iso][id] || {})[b] = [Math.max(0, Math.min(99, +v[0] || 0)), Math.max(0, Math.min(999, +v[1] || 0))]; if (++k > 3000) break; } } } } // 02/12/2026 1.0.7: số người cần / đã đăng ký theo chi nhánh (chỉ số đếm)
  return { ky: s(c.ky, 10), mode: c.mode === 'nv' ? 'nv' : 'ql', ca, kh, mo, sx, cn, can, at: Date.now() };
}
export function lichConf(LC, code) { const seg = String(code || '').split('+').map(id => LC.ca.find(x => x.id === id)).filter(Boolean).map(x => { const a = hm2min(x.vao), b0 = hm2min(x.ra); if (a == null || b0 == null) return null; return [a, b0 <= a ? b0 + 1440 : b0, x.id]; }).filter(Boolean).sort((p, q) => p[0] - q[0]);
  for (let i = 1; i < seg.length; i++) if (seg[i][0] < seg[i - 1][1]) return seg[i - 1][2] + ' và ' + seg[i][2] + ' trùng giờ'; return ''; }
export function lichCodeOk(LC, code) { if (!code) return true; if (LC.kh.some(x => x.k === code)) return true; const ids = String(code).split('+'); return ids.length <= 4 && ids.every(id => LC.ca.some(x => x.id === id)); }
export function cnClean(LC, code, c, iso, one) { // 1.0.7: {mã ca: [chi nhánh]} (đăng ký) hoặc {mã ca: chi nhánh} (đã chỉ định) – chỉ giữ ca có trong code, chi nhánh hợp lệ
  if (!c || typeof c !== 'object' || !LC || !(LC.cn || []).length) return null; const ids = String(code || '').split('+'), o = {}; let n = 0;
  for (const id of ids) { const ca = LC.ca.find(x => x.id === id); if (!ca) continue; const ok = v => LC.cn.some(b => b.id === v) && (!(ca.cn || []).length || ca.cn.includes(v));
    if (one) { const v = String(c[id] || ''); if (ok(v)) { o[id] = v; n++; } } else { const L = (Array.isArray(c[id]) ? c[id] : []).map(String).filter(ok); if (L.length) { o[id] = [...new Set(L)].slice(0, 50); n++; } } }
  return n ? JSON.stringify(o) : null;
}
export function caDowOk(LC, code, iso) { const dw = new Date(iso + 'T00:00:00Z').getUTCDay(); for (const id of String(code || '').split('+')) { const ca = LC.ca.find(x => x.id === id); if (ca && Array.isArray(ca.dow) && ca.dow.length && !ca.dow.includes(dw)) return id; } return ''; }
export async function lichPush(db, body, allow) { // body: { cfg, ky: [{key, a, b}], list: [{ma, d: {iso: mã}}] }
  const st = [], LC = body.cfg ? lichClean(body.cfg) : null; let n = 0; lichCfgCache = LC || lichCfg(Object.fromEntries(((await db.prepare("SELECT k, v FROM cfg WHERE k = 'lich_cfg'").all()).results || []).map(r => [r.k, r.v])));
  if (LC) st.push(db.prepare("INSERT INTO cfg (k, v) VALUES ('lich_cfg', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(JSON.stringify(LC)));
  const ky = (Array.isArray(body.ky) ? body.ky : []).slice(0, 20).filter(k => ISO_RE.test(k.a) && ISO_RE.test(k.b) && k.a <= k.b);
  const list = (Array.isArray(body.list) ? body.list : []).slice(0, 2000);
  for (const x of list) {
    const ma = String(x.ma || '').toUpperCase(); if (!MA_RE.test(ma) || (allow && !allow(ma))) continue; const d = x.d || {};
    for (const k of ky) {
      st.push(db.prepare('DELETE FROM lich WHERE ma = ? AND ngay BETWEEN ? AND ?').bind(ma, k.a, k.b), db.prepare('DELETE FROM dk_ca WHERE ma = ? AND ngay BETWEEN ? AND ?').bind(ma, k.a, k.b));
      const LCx = LC || lichCfgCache; Object.keys(d).forEach(iso => { if (!ISO_RE.test(iso) || iso < k.a || iso > k.b) return; const c = String(d[iso] || '').slice(0, 40); if (!c) return; const cn = cnClean(LCx, c, (x.c || {})[iso], iso, true); st.push(db.prepare('INSERT INTO lich (ma, ngay, ca, ky, cn) VALUES (?, ?, ?, ?, ?) ON CONFLICT(ma, ngay) DO UPDATE SET ca = excluded.ca, ky = excluded.ky, cn = excluded.cn').bind(ma, iso, c, String(k.key || '').slice(0, 20), cn)); n++; });
    }
  }
  for (let i = 0; i < st.length; i += 400) await db.batch(st.slice(i, i + 400));
  return n;
}
export async function hoSoPush(db, body, allow) {
  hsLiteBust();
  const st = []; let n = 0;
  for (const x of (Array.isArray(body.list) ? body.list : []).slice(0, 2000)) { const ma = String(x.ma || '').toUpperCase(); if (!MA_RE.test(ma) || (allow && !allow(ma))) continue; const js = JSON.stringify(x.d || {}); if (js.length > 900000) continue; st.push(db.prepare('INSERT INTO ho_so (ma, du_lieu, at) VALUES (?, ?, ?) ON CONFLICT(ma) DO UPDATE SET du_lieu = excluded.du_lieu, at = excluded.at').bind(ma, js, Date.now())); n++; }
  for (let i = 0; i < st.length; i += 100) await db.batch(st.slice(i, i + 100)); hsLiteBust(); return n;
}
export async function hoSoOf(db, ma) { const r = await db.prepare('SELECT du_lieu, at FROM ho_so WHERE ma = ?').bind(ma).first(); if (!r) return null; try { const d = JSON.parse(r.du_lieu); d.at = r.at; return hsUp(d); } catch (e) { return null; } }
export function hsUp(d) { if (!d || typeof d !== 'object') return d; if (d.ql) d.ql = upMa(d.ql); if (Array.isArray(d.duyet)) d.duyet = d.duyet.map(x => x && typeof x === 'object' ? { ...x, ma: upMa(x.ma) } : upMa(x)); if (Array.isArray(d.xem)) d.xem = d.xem.map(upMa); return d; }
export let lichCfgCache = null;
export async function dkList(db, tu, allow) { return (await db.prepare('SELECT ma, ngay, ca, ky, t, cn FROM dk_ca WHERE ngay >= ? ORDER BY ma, ngay').bind(tu).all()).results.filter(x => !allow || allow(x.ma)); }
// 12/11 (0.6.1 bản thử): hành trình hội nhập đi kèm hồ sơ (d.hn do phần mềm gửi); bản thử chưa có hồ sơ gửi lên thì dùng mẫu DEMO_HN
export async function hnOfMa(db, ma, demo, env) { const HS = await hoSoOf(db, ma); if (HS && 'hn' in HS) return HS.hn || null; return demo ? ((await loadDemoHn(env))[ma] || null) : null; }
// 12/11 16:30 (0.6.1): khóa đào tạo nội bộ của 1 người – phần mềm gửi kèm hồ sơ (HS.dt); bản thử chưa có thì ghép từ mẫu DEMO_DT
export async function dtLearningPaths(db, demo, pb, env) {
  let list = [];
  if (demo) {
    const dtDemo = await loadDemoDt(env);
    const ids = Object.keys(dtDemo.kh || {});
    if (ids.length) list = [{ id: 'LT_DEF', ten: 'Lộ trình Hội nhập & Kỹ năng số', mo_ta: 'Hoàn thành theo thứ tự để nắm vững quy trình và công cụ làm việc tại Alpha Books.', pb: [], kh: ids }];
  } else {
    try {
      const row = await db.prepare("SELECT z FROM qt_kv WHERE k = 'settings'").first();
      if (row) {
        const txt = await qtKvText(db, 'settings');
        const s = JSON.parse(row.z ? await gunzipB64(txt) : txt);
        list = (s && Array.isArray(s.dtLt)) ? s.dtLt : ((s && s.dt && Array.isArray(s.dt.lt)) ? s.dt.lt : []);
      }
    } catch (e) { list = []; }
  }
  return list.filter(p => p && p.ten && Array.isArray(p.kh) && p.kh.length && (!p.pb || !p.pb.length || (pb && p.pb.includes(pb))));
}
export async function dtAllCatalog(db, demo, env) {
  if (demo) return Object.values((await loadDemoDt(env)).kh || {});
  try {
    const row = await db.prepare("SELECT z FROM qt_kv WHERE k = 'settings'").first();
    if (!row) return [];
    const txt = await qtKvText(db, 'settings');
    const s = JSON.parse(row.z ? await gunzipB64(txt) : txt);
    return (s && Array.isArray(s.dtKh)) ? s.dtKh : ((s && s.dt && s.dt.kh) || []);
  } catch (e) { return []; }
}
export async function dtOpenCatalog(db, demo, env) {
  const all = await dtAllCatalog(db, demo, env);
  if (demo) return all.filter(k => k && k.cd && k.cd.on).map(k => ({ ...k, cd: { ...k.cd, mo: 1 } }));
  return all.filter(k => k && k.cd && k.cd.on && k.cd.mo);
}
export async function dtOfMa(db, ma, demo, env) {
  const HS = await hoSoOf(db, ma);
  let dt = null;
  if (HS && 'dt' in HS) dt = HS.dt ? { ...HS.dt, kh: (HS.dt.kh || []).slice() } : null;
  else if (demo) {
    const dtDemo = await loadDemoDt(env);
    if (dtDemo.nv[ma]) {
      const n = dtDemo.nv[ma];
      dt = { v: 1, f: n.f, kh: n.giao.map(g => dtDemo.kh[g.id] ? { ...dtDemo.kh[g.id], due: g.due, kq: null } : null).filter(Boolean) };
    }
  }
  const allKh = await dtAllCatalog(db, demo, env);
  const byId = new Map(allKh.filter(Boolean).map(k => [k.id, k]));
  if (dt && Array.isArray(dt.kh)) {
    dt.kh = dt.kh.map(k => {
      const latest = k && byId.get(k.id);
      if (!latest) return k;
      return { ...latest, due: k.due || '', kq: k.kq || null, ...(k.enrolled ? { enrolled: 1 } : {}) };
    });
  }
  const enrolls = (await db.prepare('SELECT kh, at FROM dt_enroll WHERE ma = ?').bind(ma).all()).results || [];
  if (enrolls.length) {
    const cat = demo ? allKh.filter(k => k && k.cd && k.cd.on).map(k => ({ ...k, cd: { ...k.cd, mo: 1 } })) : allKh.filter(k => k && k.cd && k.cd.on && k.cd.mo);
    dt = dt || { v: 1, f: {}, kh: [] };
    const seen = new Set((dt.kh || []).map(k => k.id));
    for (const en of enrolls) {
      if (seen.has(en.kh)) continue;
      const found = cat.find(k => k.id === en.kh);
      if (found) { dt.kh.push({ ...found, due: '', kq: null, enrolled: 1 }); seen.add(found.id); }
    }
  }
  return dt;
}
// gửi cho app: bỏ đáp án đúng và gợi ý chấm (máy chủ tự chấm trắc nghiệm)
export function dtForApp(dt) { if (!dt) return null; return { ...dt, kh: (dt.kh || []).map(k => ({ ...k, tests: (k.tests || []).map(t => ({ ...t, cau: (t.cau || []).map(q => { const { dung, goi_y, ...r } = q; return r; }) })) })) }; }
export function dtIsDone(k, d) {
  const cd = k.cd || {}, th = cd.thang || 10, bai = d.bai || [], tests = d.tests || {};
  const need = lv => ((lv === 'khoa' ? (cd.hk || {}).kt : (cd.hb || {}).kt) || 0) / th * 100;
  const pass = (t, lv) => { const x = tests[t.id]; return x && !x.wait && x.pct >= need(lv); };
  let items = 0, ok = 0;
  (k.ch || []).forEach(c => {
    (c.bai || []).forEach(b => { items++; if (bai.includes(b.id) && (k.tests || []).filter(t => t.gan && t.gan.l === 'bai' && t.gan.id === b.id).every(t => pass(t, 'bai'))) ok++; });
    (k.tests || []).filter(t => t.gan && t.gan.l === 'chuong' && t.gan.id === c.id).forEach(t => { items++; if (pass(t, 'chuong')) ok++; });
  });
  const prog = items ? Math.round(ok / items * 100) : 0;
  const fin = (k.tests || []).filter(t => t.gan && t.gan.l === 'khoa');
  const fOk = !fin.length || fin.every(t => pass(t, 'khoa'));
  const xnOk = !(cd.hk && cd.hk.xn && cd.hk.xn.on) || !!d.xn;
  return prog >= ((cd.hk || {}).pct || 0) && fOk && xnOk;
}
export function dtPtsOf(d) {
  const baiN = (d.bai || []).length;
  const t80N = Object.values(d.tests || {}).filter(t => t && !t.wait && t.pct >= 80).length;
  return baiN * 10 + t80N * 20 + (d.done ? 50 : 0);
}
export function dtScore(t, ans) {
  let got = 0, tot = 0, wait = false;
  for (const q of t.cau || []) { const d = +q.diem || 1; tot += d; const a = ans ? ans[q.id] : null;
    if (q.loai === 'tl') { wait = true; continue; }
    const ok = (q.dung || []).slice().sort().join(','), my = (Array.isArray(a) ? a : []).map(Number).sort().join(','); if (ok && my === ok) got += d; }
  return { got: Math.round(got * 100) / 100, tot, pct: tot ? Math.round(got / tot * 1000) / 10 : 100, wait };
}
/* 13/11/2026 14:55 – nhiều người duyệt đơn + màn "Bộ phận của tôi" trên app.
   Người được duyệt đơn của một nhân viên: danh sách hs.duyet do phần mềm quản trị gửi (Phân quyền → Người duyệt đơn);
   chưa thiết lập thì mặc định = quản lý trực tiếp + trưởng bộ phận + Giám đốc (người không có quản lý trực tiếp trong cùng công ty). */
// 23/12/2026: cache 30 giây trong isolate – hsLite quét toàn bộ ho_so và được gọi ở rất nhiều request của app nhân viên. hoSoPush xóa cache.
export const HS_LITE_TTL = 30e3, hsLiteCache = {};
export function hsLiteBust() { for (const k of Object.keys(hsLiteCache)) delete hsLiteCache[k]; }
export async function hsLite(db, demo) {
  const ck = demo ? 'd' : 'c', hit = hsLiteCache[ck];
  if (hit && Date.now() - hit.at < HS_LITE_TTL) return hit.by;
  const by = await hsLite0(db, demo);
  hsLiteCache[ck] = { at: Date.now(), by };
  return by;
}
export async function hsLite0(db, demo) {
  const by = {};
  try {
    for (const r of (await db.prepare("SELECT ma, json_extract(du_lieu,'$.ten') ten, json_extract(du_lieu,'$.cty') cty, json_extract(du_lieu,'$.pb') pb, json_extract(du_lieu,'$.cd') cd, json_extract(du_lieu,'$.ql') ql, json_extract(du_lieu,'$.truong') truong, json_extract(du_lieu,'$.duyet') duyet, json_extract(du_lieu,'$.xem') xem, json_extract(du_lieu,'$.tt') tt, json_extract(du_lieu,'$.vao') vao FROM ho_so WHERE json_valid(du_lieu)").all()).results) {
      let dz = null; try { dz = r.duyet ? JSON.parse(r.duyet) : null; } catch (e) { }
      let xz = []; try { xz = r.xem ? JSON.parse(r.xem) : []; } catch (e) { } // 1.0.9: trưởng phòng cấp trên (phòng ban nhiều cấp)
      by[r.ma] = { ten: r.ten || '', cty: r.cty || '', pb: r.pb || '', cd: r.cd || '', ql: upMa(r.ql), truong: r.truong ? 1 : 0, tt: r.tt || '', vao: r.vao || '', duyet: Array.isArray(dz) && dz.length ? dz.map(x => x && typeof x === 'object' ? { ...x, ma: upMa(x.ma) } : upMa(x)) : null, xem: Array.isArray(xz) ? xz.map(upMa) : [] }; // 05/12/2026: IN HOA
    }
  } catch (e) { }
  if (demo) for (const c of DEMO.cty) for (const e of c.ds) if (!by[e.ma] && e.hs) by[e.ma] = { ten: e.hs.ten || e.ten, cty: e.hs.cty || c.ten, pb: e.hs.pb || e.pb || '', cd: e.hs.cd || e.cd || '', ql: e.hs.ql || '', truong: e.hs.truong ? 1 : 0, tt: e.hs.tt || '', vao: e.hs.vao || '', duyet: Array.isArray(e.hs.duyet) && e.hs.duyet.length ? e.hs.duyet : null };
  return by;
}
export function nguoiDuyet(by, ma) {
  const h = by[ma]; if (!h) return [];
  let l = [];
  if (h.duyet) l = h.duyet.map(x => String((x && x.ma) || x || ''));
  else {
    if (h.ql) l.push(h.ql);
    const ks = Object.keys(by).filter(k => by[k].cty === h.cty), head = ks.find(k => by[k].truong && by[k].pb === h.pb && k !== ma), gd = ks.find(k => !by[k].ql);
    if (head) l.push(head);
    // 13/11/2026 17:45 anh chốt: Giám đốc chỉ là người duyệt DỰ PHÒNG – chỉ nhận đơn khi nhân sự không có quản lý trực tiếp và cũng không có trưởng bộ phận
    if (!l.filter(x => x && x !== ma && by[x]).length && gd) l.push(gd);
  }
  return [...new Set(l)].filter(x => x && x !== ma && by[x]);
}
// 07/12/2026 1.0.10: đơn người này đã xóa (ẩn) → lọc khỏi mọi danh sách đơn trả về cho người đó
export async function anSet(db, ma) { try { return new Set((await db.prepare('SELECT so FROM an_don WHERE ma = ?').bind(ma).all()).results.map(r => r.so)); } catch (e) { return new Set(); } }
export function anLoc(set, o, keys) { if (!set.size) return; keys.forEach(k => { if (Array.isArray(o[k])) o[k] = o[k].filter(x => !(x && set.has(x.so))); }); }
export function duocDuyet(by, me, d) { return d.ma !== me && (upMa(d.duyet_ma) === me || nguoiDuyet(by, d.ma).includes(me)); } // 05/12/2026: đơn cũ lưu duyet_ma chữ thường
export async function donChoDuyet(db, by, me) {
  const pend = (await db.prepare("SELECT d.so, d.ma, n.ten, n.pb, d.loai, d.tu, d.den, d.so_ngay, d.buoi, d.ly_do, d.ke_hoach, d.ban_giao, d.tao, d.duyet_ma FROM don d LEFT JOIN nv n ON n.ma = d.ma WHERE d.trang_thai = 'Chờ duyệt' AND d.ma != ? ORDER BY d.tu LIMIT 400").bind(me).all()).results;
  return pend.filter(d => duocDuyet(by, me, d)).slice(0, 40).map(d => { const cung = nguoiDuyet(by, d.ma).filter(x => x !== me).map(x => by[x].ten); const { duyet_ma, ...o } = d; return { ...o, cung }; });
}
/* 10/12/2026 (1.0.11 – góp ý "Kế toán", Bảng ghim 08/12): đơn chờ duyệt kèm quỹ phép năm (qp: con, cho, da, tong, nam) của người gửi,
   số ngày đã nghỉ năm nay theo loại (ls) và 3 đơn đã duyệt gần nhất (gan) – để người duyệt trên app cân nhắc. */
export async function donThem(db, list, demo) {
  const mas = [...new Set(list.map(d => d.ma))].slice(0, 40); if (!mas.length) return list;
  const ph = mas.map(() => '?').join(','), y0 = new Date(Date.now() + VN).getUTCFullYear() + '-01-01', qp = {}, ls = {}, gan = {};
  const tuan = {}; // ngày làm trong tuần của người đó – để ước số ngày của đơn cũ chưa ghi so_ngay (đơn cả ngày gửi từ app)
  try { (await db.prepare(`SELECT ma, json_extract(du_lieu,'$.qp') qp, json_extract(du_lieu,'$.lich.tuan') tuan, json_extract(du_lieu,'$.lich.sx') sx FROM ho_so WHERE ma IN (${ph}) AND json_valid(du_lieu)`).bind(...mas).all()).results.forEach(r => { try { if (r.qp) qp[r.ma] = JSON.parse(r.qp); } catch (e) { } try { tuan[r.ma] = r.sx ? [0, 1, 2, 3, 4, 5, 6] : r.tuan ? JSON.parse(r.tuan) : null; } catch (e) { } }); } catch (e) { }
  const uoc = (ma, r) => { if (+r.so_ngay) return +r.so_ngay; if (r.buoi) return 0.5; const T = Array.isArray(tuan[ma]) && tuan[ma].length ? tuan[ma] : [1, 2, 3, 4, 5]; let n = 0, d = r.tu; for (let i = 0; i < 400 && d <= r.den; i++, d = addDaysIso(d, 1)) if (T.includes(isoDowW(d))) n++; return n; };
  if (demo) mas.forEach(ma => { if (!qp[ma]) { const e = demoFind(ma); if (e && e.qp) qp[ma] = e.qp; } });
  try { (await db.prepare(`SELECT so, ma, loai, tu, den, so_ngay, buoi FROM don WHERE trang_thai = 'Đã duyệt' AND den >= ? AND ma IN (${ph}) ORDER BY tu DESC`).bind(y0, ...mas).all()).results.forEach(r => { const n = uoc(r.ma, r); const L = ls[r.ma] = ls[r.ma] || {}; L[r.loai] = Math.round(((L[r.loai] || 0) + n) * 100) / 100; const g = gan[r.ma] = gan[r.ma] || []; if (g.length < 3) g.push({ loai: r.loai, tu: r.tu, den: r.den, so_ngay: n, buoi: r.buoi || '' }); }); } catch (e) { }
  if (demo) mas.forEach(ma => { const e = demoFind(ma); if (!e) return; (e.don || []).filter(x => x.trang_thai === 'Đã duyệt' && String(x.den || '') >= y0).sort((a, b) => a.tu < b.tu ? 1 : -1).forEach(r => { const n = uoc(ma, r), L = ls[ma] = ls[ma] || {}; L[r.loai] = Math.round(((L[r.loai] || 0) + n) * 100) / 100; const g = gan[ma] = gan[ma] || []; if (g.length < 3) g.push({ loai: r.loai, tu: r.tu, den: r.den, so_ngay: n, buoi: r.buoi || '' }); }); });
  return list.map(d => ({ ...d, qp: qp[d.ma] || null, ls: ls[d.ma] || {}, gan: gan[d.ma] || [], so_uoc: uoc(d.ma, d) }));
}
/* ===== 16/11/2026 – ĐƠN XIN ĐI MUỘN / VỀ SỚM (góp ý người dùng, anh Tuấn chốt: đơn vị tự bật/tắt và tự đặt quy tắc) =====
   Cấu hình của đơn vị đi kèm hồ sơ mỗi người (ho_so.du_lieu.xm), do Phần mềm quản lý nhân sự toàn diện gửi lên:
     { on: 1, han: 'truoc' | 'ngay' | 'n', n: số ngày được gửi bù sau khi phát sinh, max: số đơn tối đa/tháng (0 = không giới hạn), tinh: 'dung' | 'ghi' }
     tinh 'dung' = đơn được duyệt → tính như chấm vào/ra đúng giờ (không trừ giờ, không tính lượt vi phạm); 'ghi' = vẫn trừ giờ thực tế, chỉ không tính vi phạm.
   Bản thử: mặc định BẬT để người dùng thử. Người duyệt = người duyệt đơn nghỉ (nguoiDuyet). */
export const XM_MAC_DINH = { on: 1, han: 'ngay', n: 0, max: 0, tp: 0, tinh: 'dung' }; // tp: hạn 'truoc' – phải xin trước tối thiểu bao nhiêu phút (16/11 11:02 anh)
export function xmCfgOf(HS, demo) {
  const x = HS && HS.xm; if (x && typeof x === 'object') return { on: x.on ? 1 : 0, han: ['truoc', 'ngay', 'n'].includes(x.han) ? x.han : 'ngay', n: Math.max(0, Math.min(31, Math.round(+x.n || 0))), max: Math.max(0, Math.min(60, Math.round(+x.max || 0))), tp: Math.max(0, Math.min(10080, Math.round(+x.tp || 0))), tinh: x.tinh === 'ghi' ? 'ghi' : 'dung' };
  return demo ? { ...XM_MAC_DINH } : { on: 0 };
}
export async function caNgay(db, cfg, HS, ma, ngay) {
  const LC = lichCfg(cfg);
  if (LC && (LC.sx || []).includes(ma)) {
    const r = await db.prepare('SELECT ca FROM lich WHERE ma = ? AND ngay = ?').bind(ma, ngay).first(); if (!r || !r.ca || r.ca === 'N') return null;
    const ps = String(r.ca).split('+').map(k => (LC.ca || []).find(c => c.id === k)).filter(Boolean); if (!ps.length || !ps[0].vao) return null;
    return { vao: ps[0].vao, ra: ps[ps.length - 1].ra, som: +ps[0].som || 0, chieu_vao: ps.length > 1 ? ps[ps.length - 1].vao : '' };
  }
  const L = HS && HS.lich, ca = L && L.ca; if (!ca || !ca.vao) return null;
  const dw = isoDowW(ngay); if (Array.isArray(L.tuan) && L.tuan.length && !L.tuan.includes(dw)) return null;
  if (Array.isArray(L.ct) && L.ct.includes(dw) && L.moc) { const w = Math.round((isoMonW(ngay) - isoMonW(L.moc)) / 604800000); if (((w % 2) + 2) % 2 !== 0) return null; }
  const ng = ca.ngay && ca.ngay[dw], som = +ca.som && (!Array.isArray(ca.som_ngay) || !ca.som_ngay.length || ca.som_ngay.includes(dw)) ? +ca.som : 0;
  return { vao: ng ? ng.vao : ca.vao, ra: ng ? ng.ra : ca.ra, som, nghi_den: (ng && ng.nghi_den) || ca.nghi_den || '' };
}
export async function xmChoDuyet(db, by, me) {
  const pend = (await db.prepare("SELECT x.so, x.ma, n.ten, n.pb, x.ngay, x.kieu, x.gio, x.phut, x.ly_do, x.tao, x.duyet_ma FROM xin_muon x LEFT JOIN nv n ON n.ma = x.ma WHERE x.trang_thai = 'Chờ duyệt' AND x.ma != ? ORDER BY x.ngay LIMIT 400").bind(me).all()).results;
  return pend.filter(d => duocDuyet(by, me, d)).slice(0, 40).map(d => { const cung = nguoiDuyet(by, d.ma).filter(x => x !== me).map(x => by[x].ten); const { duyet_ma, ...o } = d; return { ...o, xm: 1, loai: d.kieu === 'som' ? 'Xin về sớm' : 'Xin đi muộn', tu: d.ngay, den: d.ngay, cung }; });
}

/* ===== 25/11/2026 (1.0.5) – GIẢI TRÌNH QUÊN CHẤM CÔNG (góp ý người dùng, anh Tuấn duyệt) =====
   Nhân viên quên chấm vào / ra: gửi giải trình trên app – giờ thực tế phần bị thiếu, lý do, tối đa 3 ảnh minh chứng (app nén ≤ ~400 KB/ảnh).
   Người duyệt = người duyệt đơn nghỉ (duyệt trên app) hoặc nhân sự, kế toán duyệt trong phần mềm. Duyệt: máy chủ thêm lượt chấm cach = 'gt', ghi = 'GT:<số>'
   đúng giờ đã giải trình → bảng công tự cập nhật ở lần đồng bộ tới. Đổi sang Từ chối / Đã hủy: lượt chấm đó tự hủy.
   Cấu hình kèm hồ sơ mỗi người (ho_so.du_lieu.gt = { on, anh: 1 = bắt buộc ảnh }); chưa có cấu hình: BẬT, ảnh không bắt buộc. Dùng chung giới hạn
   "tự báo sai, bổ sung công tối đa … ngày/tháng" (HS.bs.max). */
export function gtCfgOf(HS) { const g = HS && HS.gt; return g && typeof g === 'object' ? { on: g.on ? 1 : 0, anh: g.anh ? 1 : 0 } : { on: 1, anh: 0 }; }
export const GT_COLS = 'so, ma, ngay, vao, ra, ly_do, anh, tao, trang_thai, nguoi_duyet, ngay_duyet, ly_do_tc, cap_nhat';
export async function gtChoDuyet(db, by, me) {
  const pend = (await db.prepare("SELECT g.so, g.ma, n.ten, n.pb, g.ngay, g.vao, g.ra, g.ly_do, g.anh, g.tao, g.duyet_ma FROM giai_trinh g LEFT JOIN nv n ON n.ma = g.ma WHERE g.trang_thai = 'Chờ duyệt' AND g.ma != ? ORDER BY g.ngay LIMIT 400").bind(me).all()).results;
  return pend.filter(d => duocDuyet(by, me, d)).slice(0, 40).map(d => { const cung = nguoiDuyet(by, d.ma).filter(x => x !== me).map(x => by[x].ten); const { duyet_ma, ...o } = d; return { ...o, gt: 1, loai: 'Giải trình quên chấm', tu: d.ngay, den: d.ngay, cung }; });
}
// đổi trạng thái 1 giải trình; trả về bản ghi cũ (null = không có). Duyệt → thêm lượt chấm; khác → hủy lượt chấm đã thêm
export async function gtSet(db, so, tt, nguoi, ngayDuyet, lyTc, now, chiKhiCho) {
  const o = await db.prepare('SELECT so, ma, ngay, vao, ra, trang_thai FROM giai_trinh WHERE so = ?').bind(so).first(); if (!o) return null;
  const r = await db.prepare('UPDATE giai_trinh SET trang_thai = ?, nguoi_duyet = ?, ngay_duyet = ?, ly_do_tc = ?, cap_nhat = ? WHERE so = ?' + (chiKhiCho ? " AND trang_thai = 'Chờ duyệt'" : '')).bind(tt, String(nguoi || '').slice(0, 80), ngayDuyet || null, tt === 'Từ chối' ? String(lyTc || '').slice(0, 300) : null, now, so).run();
  if (!r.meta.changes) return { ...o, chua: 1 };
  const st = [db.prepare("UPDATE cham SET huy = 1 WHERE cach = 'gt' AND ghi = ?").bind('GT:' + so), chamDoi(db)];
  if (tt === 'Đã duyệt') { const tv = o.vao ? dayT(o.ngay, hm2min(o.vao)) : null; let tr = o.ra ? dayT(o.ngay, hm2min(o.ra)) : null; if (tv != null && tr != null && tr <= tv) tr += 864e5; // ca qua nửa đêm
    if (tv != null) { st.push(db.prepare("UPDATE cham SET loai = 'ra' WHERE cach = 'may' AND loai = 'vao' AND ma = ? AND t > ? AND t < ?").bind(o.ma, tv, dayT(o.ngay, 0) + 864e5)); st.push(db.prepare("INSERT INTO cham (ma, t, loai, cach, ip, wifi, tb, ghi, nguoi) VALUES (?, ?, 'vao', 'gt', '', 0, '', ?, ?)").bind(o.ma, tv, 'GT:' + so, String(nguoi || '').slice(0, 80))); }
    if (tr != null) st.push(db.prepare("INSERT INTO cham (ma, t, loai, cach, ip, wifi, tb, ghi, nguoi) VALUES (?, ?, 'ra', 'gt', '', 0, '', ?, ?)").bind(o.ma, tr, 'GT:' + so, String(nguoi || '').slice(0, 80))); }
  await db.batch(st); return o;
}
export async function anhPut(env, db, ma, b64, now) {
  const old = await db.prepare('SELECT r2_key FROM anh WHERE ma = ?').bind(ma).first();
  if (hasR2(env)) {
    const safeMa = String(ma).replace(/[^A-Za-z0-9._-]/g, '_');
    const saved = await putMedia(env, 'anh/' + safeMa + '/' + crypto.randomUUID() + '.jpg', b64ToBytes(b64), 'image/jpeg');
    try {
      await db.prepare('INSERT INTO anh (ma, data, r2_key, at) VALUES (?, NULL, ?, ?) ON CONFLICT(ma) DO UPDATE SET data = NULL, r2_key = excluded.r2_key, at = excluded.at').bind(ma, saved.key, now).run();
    } catch (e) { await deleteMedia(env, saved.key); throw e; }
    if (old && old.r2_key && old.r2_key !== saved.key) await deleteMedia(env, old.r2_key);
    return;
  }
  await db.prepare('INSERT INTO anh (ma, data, r2_key, at) VALUES (?, ?, NULL, ?) ON CONFLICT(ma) DO UPDATE SET data = excluded.data, r2_key = NULL, at = excluded.at').bind(ma, b64, now).run();
}
export async function anhDel(env, db, ma) {
  const old = await db.prepare('SELECT r2_key FROM anh WHERE ma = ?').bind(ma).first();
  await db.prepare('DELETE FROM anh WHERE ma = ?').bind(ma).run();
  if (old && old.r2_key) await deleteMedia(env, old.r2_key);
}
export async function anhGetResp(env, db, ma) {
  const r = await db.prepare('SELECT data, r2_key FROM anh WHERE ma = ?').bind(ma).first();
  if (!r) return new Response('', { status: 404 });
  if (r.r2_key) {
    const resp = await getMediaResponse(env, r.r2_key, { contentType: 'image/jpeg', cacheControl: 'private, max-age=86400' });
    if (resp) return resp;
  }
  if (!r.data) return new Response('', { status: 404 });
  return new Response(b64ToBytes(r.data), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } });
}
export async function anhGetJson(env, db, ma) {
  const a = await db.prepare('SELECT data, r2_key, at FROM anh WHERE ma = ?').bind(ma).first();
  if (!a) return { ok: false, loi: 'Không có ảnh' };
  if (a.r2_key) {
    const got = await getMediaBase64(env, a.r2_key);
    if (got) return { ok: true, data: got.base64, at: a.at };
  }
  return a.data ? { ok: true, data: a.data, at: a.at } : { ok: false, loi: 'Không có ảnh' };
}
export async function gtAnhDelKeys(db, so) {
  return ((await db.prepare('SELECT r2_key FROM gt_anh WHERE so = ? AND r2_key IS NOT NULL').bind(so).all()).results || []).map(x => x.r2_key);
}
export async function gtAnhDataUrl(env, db, so, i) {
  const a = await db.prepare('SELECT loai, v, r2_key FROM gt_anh WHERE so = ? AND i = ?').bind(so, i).first();
  if (!a) return null;
  if (a.r2_key) {
    const got = await getMediaBase64(env, a.r2_key);
    if (got) return 'data:' + (a.loai || got.contentType) + ';base64,' + got.base64;
  }
  return a.v ? 'data:' + a.loai + ';base64,' + a.v : null;
}
export async function gtAnhResp(env, db, so, i) {
  const a = await db.prepare('SELECT loai, v, r2_key FROM gt_anh WHERE so = ? AND i = ?').bind(so, i).first(); if (!a) return bad('Không có ảnh', 404);
  const safeMime = /^image\/(png|jpeg|webp)$/.test(a.loai || '') ? a.loai : 'application/octet-stream';
  if (a.r2_key) {
    const resp = await getMediaResponse(env, a.r2_key, { contentType: safeMime, cacheControl: 'private, max-age=86400', csp: "default-src 'none'; sandbox" });
    if (resp) return resp;
  }
  if (!a.v) return bad('Không có ảnh', 404);
  return new Response(b64ToBytes(a.v), { headers: { 'content-type': safeMime, 'content-security-policy': "default-src 'none'; sandbox", 'cache-control': 'private, max-age=86400', 'x-content-type-options': 'nosniff' } });
}
export async function gtSyncUpd(db, cfg, url, req, body, now, okMa) { // phần mềm duyệt / từ chối / mở lại giải trình (đồng bộ)
  const list = Array.isArray(body.list) ? body.list.slice(0, 500) : [], bao = []; let n = 0;
  for (const x of list) {
    if (!['Đã duyệt', 'Từ chối', 'Chờ duyệt'].includes(x.trang_thai)) continue;
    const o0 = await db.prepare('SELECT ma, trang_thai FROM giai_trinh WHERE so = ?').bind(String(x.so)).first(); if (!o0 || (okMa && !okMa(o0.ma)) || o0.trang_thai === 'Đã hủy' || o0.trang_thai === x.trang_thai) continue;
    const o = await gtSet(db, String(x.so), x.trang_thai, x.nguoi_duyet, String(x.ngay_duyet || '') || null, x.ly_do_tc, now, false); if (!o) continue; n++;
    if (x.trang_thai !== 'Chờ duyệt') bao.push({ ma: o.ma, m: { t: 'Giải trình quên chấm ' + (x.trang_thai === 'Đã duyệt' ? 'đã được duyệt' : 'bị từ chối'), b: o.ngay.slice(8) + '/' + o.ngay.slice(5, 7) + ' · ' + String(x.nguoi_duyet || '') + (x.ly_do_tc ? ': ' + x.ly_do_tc : ''), u: '/?tab=don', tag: String(x.so) } });
  }
  if (bao.length) later(req, Promise.all(bao.map(b => pushTo(db, cfg, url.origin, [b.ma], b.m))));
  return jc({ ok: true, n });
}
export async function bsChoDuyet(db, by, me) {
  const pend = (await db.prepare("SELECT b.ma, n.ten, n.pb, b.ngay, b.noi_dung, b.tao, COALESCE(b.trang_thai, 'Chờ duyệt') AS trang_thai, b.duyet_ma FROM bao_sai b LEFT JOIN nv n ON n.ma = b.ma WHERE (b.trang_thai IS NULL OR b.trang_thai = 'Chờ duyệt') AND b.ma != ? ORDER BY b.ngay DESC, b.tao DESC LIMIT 400").bind(me).all()).results;
  return pend.filter(d => duocDuyet(by, me, d)).slice(0, 40).map(d => { const cung = nguoiDuyet(by, d.ma).filter(x => x !== me).map(x => by[x].ten); const { duyet_ma, ...o } = d; return { ...o, so: 'BS-' + d.ma + '-' + d.ngay, bs: 1, loai: 'Báo sai công', tu: d.ngay, den: d.ngay, ly_do: d.noi_dung, cung }; });
}
/* ===== 25/11/2026 (1.0.5, anh 20:19) – ĐƠN LÀM THÊM GIỜ (LT-) và ĐƠN ĐỔI CA (DC-) – bảng don_khac, kieu 'lt' | 'dc' =====
   LT: ngay, tu, den (giờ làm thêm dự kiến), gio. DC: ngay, ca_cu → ca_moi; ma_doi = đồng nghiệp đổi cùng (đồng nghiệp bấm đồng ý trước: trạng thái 'Chờ đồng ý' → 'Chờ duyệt').
   Người duyệt = người duyệt đơn nghỉ. Phần mềm kéo về (đổi ca được duyệt → phần mềm cập nhật lịch xếp ca; làm thêm được duyệt → căn cứ tính giờ tăng ca).
   Cấu hình kèm hồ sơ: HS.lt = { on }, HS.dc = { on } (chưa đặt: bật). */
export function dkCfgOf(HS, k) { const g = HS && HS[k]; if (k === 'tu' || k === 'ms') return g && typeof g === 'object' ? { on: g.on ? 1 : 0, max: +g.max > 0 ? Math.round(+g.max) : 0 } : { on: 0, max: 0 }; /* 1.0.12: đề xuất tạm ứng (tu), mua sắm (ms) – chưa gửi cấu hình: tắt */ return g && typeof g === 'object' ? { on: g.on ? 1 : 0 } : { on: 1 }; }
export const DK_COLS = 'so, kieu, ma, ngay, tu, den, gio, ca_cu, ca_moi, ma_doi, doi_ok, ly_do, tao, trang_thai, nguoi_duyet, ngay_duyet, ly_do_tc, cap_nhat';
export function dkTen(k) { return k === 'dc' ? 'Đơn đổi ca' : k === 'tu' ? 'Đề xuất tạm ứng' : k === 'ms' ? 'Đề xuất mua sắm' : 'Đơn làm thêm giờ'; }
export function dkMoney(v) { return Math.round(+v || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ'; }
export async function dkChoDuyet(db, by, me) {
  const pend = (await db.prepare("SELECT x.so, x.kieu, x.ma, n.ten, n.pb, x.ngay, x.tu, x.den, x.gio, x.ca_cu, x.ca_moi, x.ma_doi, x.ly_do, x.tao, x.duyet_ma FROM don_khac x LEFT JOIN nv n ON n.ma = x.ma WHERE x.trang_thai = 'Chờ duyệt' AND x.ma != ? ORDER BY x.ngay LIMIT 400").bind(me).all()).results;
  return pend.filter(d => duocDuyet(by, me, d)).slice(0, 40).map(d => { const cung = nguoiDuyet(by, d.ma).filter(x => x !== me).map(x => by[x].ten); const { duyet_ma, ...o } = d; return { ...o, dk: 1, loai: dkTen(d.kieu), tu_ngay: d.ngay, ten_doi: d.ma_doi && by[d.ma_doi] ? by[d.ma_doi].ten : '', cung }; });
}
export async function dkSet(db, so, tt, nguoi, ngayDuyet, lyTc, now, chiKhiCho) {
  const o = await db.prepare('SELECT so, kieu, ma, ngay, ma_doi, trang_thai FROM don_khac WHERE so = ?').bind(so).first(); if (!o) return null;
  const r = await db.prepare('UPDATE don_khac SET trang_thai = ?, nguoi_duyet = ?, ngay_duyet = ?, ly_do_tc = ?, cap_nhat = ? WHERE so = ?' + (chiKhiCho ? " AND trang_thai = 'Chờ duyệt'" : '')).bind(tt, String(nguoi || '').slice(0, 80), ngayDuyet || null, tt === 'Từ chối' ? String(lyTc || '').slice(0, 300) : null, now, so).run();
  return r.meta.changes ? o : { ...o, chua: 1 };
}
export async function dkSyncUpd(db, cfg, url, req, body, now, okMa) { // phần mềm duyệt / từ chối đơn làm thêm, đổi ca
  const list = Array.isArray(body.list) ? body.list.slice(0, 500) : [], bao = []; let n = 0;
  for (const x of list) {
    if (!['Đã duyệt', 'Từ chối', 'Chờ duyệt'].includes(x.trang_thai)) continue;
    const o0 = await db.prepare('SELECT ma, trang_thai FROM don_khac WHERE so = ?').bind(String(x.so)).first(); if (!o0 || (okMa && !okMa(o0.ma)) || o0.trang_thai === 'Đã hủy' || o0.trang_thai === 'Chờ đồng ý' || o0.trang_thai === x.trang_thai) continue;
    const o = await dkSet(db, String(x.so), x.trang_thai, x.nguoi_duyet, String(x.ngay_duyet || '') || null, x.ly_do_tc, now, false); if (!o) continue; n++;
    if (x.trang_thai !== 'Chờ duyệt') bao.push({ ma: [o.ma].concat(o.ma_doi ? [o.ma_doi] : []), m: { t: dkTen(o.kieu) + ' ' + (x.trang_thai === 'Đã duyệt' ? 'đã được duyệt' : 'bị từ chối'), b: o.ngay.slice(8) + '/' + o.ngay.slice(5, 7) + ' · ' + String(x.nguoi_duyet || '') + (x.ly_do_tc ? ': ' + x.ly_do_tc : ''), u: '/?tab=don', tag: String(x.so) } });
  }
  if (bao.length) later(req, Promise.all(bao.map(b => pushTo(db, cfg, url.origin, b.ma, b.m))));
  return jc({ ok: true, n });
}

/* ===== 23/12/2026 (1.0.15) – ĐƠN ĐÃ XỬ LÝ + BÁO NGƯỜI BÀN GIAO ===== */
export const donBang = so => so.startsWith('XM-') ? 'xin_muon' : so.startsWith('GT-') ? 'giai_trinh' : /^(LT|DC|TU|MS)-/.test(so) ? 'don_khac' : 'don';
export function donGon(t, r) {
  let loai = '', nd = '';
  if (t === 'don') { loai = r.loai || 'Nghỉ'; nd = dmVN(r.tu) + (r.den && r.den !== r.tu ? ' – ' + dmVN(r.den) : '') + (r.buoi ? ' · buổi ' + (r.buoi === 'S' ? 'sáng' : 'chiều') : +r.so_ngay ? ' · ' + String(r.so_ngay).replace('.', ',') + ' ngày' : ''); }
  else if (t === 'xin_muon') { loai = r.kieu === 'som' ? 'Xin về sớm' : 'Xin đi muộn'; nd = dmVN(r.ngay) + ' · ' + (r.kieu === 'som' ? 'về ' : 'đến ') + (r.gio || '') + (r.phut ? ' (' + r.phut + ' phút)' : ''); }
  else if (t === 'giai_trinh') { loai = 'Giải trình quên chấm'; nd = dmVN(r.ngay) + ' · ' + [r.vao ? 'vào ' + r.vao : '', r.ra ? 'ra ' + r.ra : ''].filter(Boolean).join(', '); }
  else { loai = dkTen(r.kieu); nd = dmVN(r.ngay) + ' · ' + (r.kieu === 'lt' ? r.tu + '–' + r.den + ' (' + String(r.gio || 0).replace('.', ',') + ' giờ)' : r.kieu === 'tu' ? dkMoney(r.gio) : r.kieu === 'ms' ? (r.ca_moi || '') + (r.den ? ' × ' + r.den : '') + (+r.gio ? ' · ' + dkMoney(r.gio) : '') : (r.ca_cu || '–') + ' → ' + (r.ca_moi === 'N' ? 'Nghỉ' : r.ca_moi || '')); }
  return { so: r.so, ma: r.ma, k: t === 'don' ? 'nghi' : t === 'xin_muon' ? 'xm' : t === 'giai_trinh' ? 'gt' : r.kieu, loai, nd, ngay: r.tu && t === 'don' ? r.tu : r.ngay, ly_do: r.ly_do || '', tao: r.tao, trang_thai: r.trang_thai, nguoi_duyet: r.nguoi_duyet || '', ngay_duyet: r.ngay_duyet || '', ly_do_tc: r.ly_do_tc || '' };
}
export async function baoBanGiao(db, cfg, origin, so) {
  try {
    const r = await db.prepare("SELECT d.so, d.ma, d.loai, d.tu, d.den, d.buoi, d.so_ngay, d.ban_giao, d.trang_thai, n.ten AS ten_nv FROM don d LEFT JOIN nv n ON n.ma = d.ma WHERE d.so = ?").bind(so).first();
    if (!r || r.trang_thai !== 'Đã duyệt' || !r.ban_giao) return;
    const bgMa = upMa(String(r.ban_giao).split('|')[0]);
    if (!bgMa || bgMa === r.ma) return;
    const g = donGon('don', r), ten = r.ten_nv || r.ma;
    await pushTo(db, cfg, origin, [bgMa], { t: 'Bạn phụ trách thay ' + ten, b: g.nd, u: '/?tab=don', tag: 'bg-' + so });
  } catch (e) { console.error('baoBanGiao', so, e); }
}
export async function donXuLy(db, by, me, ym) {
  const tv = new Set(Object.keys(by).filter(k => nguoiDuyet(by, k).includes(me) || (by[k].xem || []).includes(me))), out = [];
  for (const t of ['don', 'xin_muon', 'giai_trinh', 'don_khac']) (await db.prepare('SELECT * FROM ' + t + " WHERE ngay_duyet >= ? AND ngay_duyet <= ? AND trang_thai IN ('Đã duyệt','Từ chối')").bind(ym + '-01', ym + '-31').all()).results.forEach(r => { if (r.ma !== me && (tv.has(r.ma) || r.duyet_boi === me)) out.push({ ...donGon(t, r), ten: (by[r.ma] || {}).ten || r.ma, cn: r.cap_nhat || 0 }); });
  return out.sort((a, b) => a.ngay_duyet < b.ngay_duyet ? 1 : a.ngay_duyet > b.ngay_duyet ? -1 : b.cn - a.cn);
}

export async function hsOf(db, ma, demo) { const HS = await hoSoOf(db, ma); if (HS || !demo) return HS; const e = demoFind(ma); return e && e.hs ? { ...e.hs } : null; }
// 11/11 16:12: bản thử – bản scan MẪU (ảnh SVG tự vẽ, ghi rõ dữ liệu hư cấu) cho giấy tờ đã nộp và hợp đồng, để thử nút Xem / Tải; máy chủ thử không lưu file thật
/* 10/12/2026 (1.0.11): XẾP CA THEO TỪNG Ô vào dữ liệu công ty trên máy chủ (unit:<id>) – dùng chung cho trưởng bộ phận ở phần mềm (/api/qt/xep-ca)
   và trên ứng dụng nhân viên (/api/xep-ca). ok = { Mã NV: 1 } người được xếp (null = không giới hạn). khoaChan: true = không sửa ô thuộc kỳ đã khóa. */
export async function xcLoad(db, k) {
  const row = await db.prepare('SELECT ver, z FROM qt_kv WHERE k = ?').bind(k).first(); if (!row) return { loi: 'Chưa có dữ liệu công ty trên máy chủ.', st: 404 };
  try { const raw = await qtKvText(db, k); return { row, u: JSON.parse(row.z ? await gunzipB64(raw) : raw) }; } catch (e) { return { loi: 'Không đọc được dữ liệu công ty trên máy chủ.', st: 500 }; }
}
export function xcPbSet(u, pbs) { // người thuộc các phòng ban (gồm phòng cấp dưới theo cột Thuộc phòng ban)
  const PB = (u.data && u.data.PB) || [], byCode = {}, kids = {}; PB.forEach(p => { if (p && p['Mã phòng ban'] != null && p['Tên phòng ban']) byCode[String(p['Mã phòng ban']).trim().toUpperCase()] = p['Tên phòng ban']; });
  PB.forEach(p => { const n = p && p['Tên phòng ban'], c = String((p && p['Thuộc phòng ban']) == null ? '' : p['Thuộc phòng ban']).trim().toUpperCase(), pn = c ? byCode[c] : ''; if (n && pn && pn !== n) (kids[pn] = kids[pn] || []).push(n); });
  const set = {}, q = pbs.slice(); for (let i = 0; i < q.length && i < 500; i++) { const n = String(q[i]).trim(); if (set[n.toLowerCase()]) continue; set[n.toLowerCase()] = 1; (kids[n] || []).forEach(x => q.push(x)); }
  const ok = {}; ((u.data && u.data.NV) || []).forEach(e => { if (set[String(e['Phòng ban'] == null ? '' : e['Phòng ban']).trim().toLowerCase()]) ok[String(e['Mã NV'])] = 1; }); return ok;
}
export function xcLich(u) { const L = u.lich = u.lich && typeof u.lich === 'object' ? u.lich : { v: 0 }; ['d', 'pub', 'reg', 'duyet', 'ntf', 'cfg'].forEach(x => { if (!L[x] || typeof L[x] !== 'object') L[x] = {}; }); if (!Array.isArray(L.log)) L.log = []; return L; }
export function xcLocked(L, iso) { const P = L.pub || {}, d = new Date(iso + 'T00:00:00Z'), w = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - w); const m = d.toISOString().slice(0, 10), t = iso.slice(0, 7) + '-01'; return !!((P[iso] && ((P[iso].ky || 'tuan') === 'ngay' || !P[iso].ky)) || (P[m] && (P[m].ky || 'tuan') === 'tuan') || (P[t] && P[t].ky === 'thang')); }
export async function xcSave(db, k, L0, U, ok, items0, log0, khoaChan, what, now) {
  const u = L0.u, items = (Array.isArray(items0) ? items0 : []).slice(0, 3000); if (!items.length) return { ok: true, n: 0 };
  const L = xcLich(u); let n = 0, bo = 0, ngoai = 0, khoa = 0; const done = {};
  for (const x of items) {
    const id = String((x && x.id) || ''), iso = String((x && x.iso) || ''), nw = String((x && x.nw) == null ? '' : x.nw).slice(0, 24);
    if (!id || !/^\d{4}-\d{2}-\d{2}$/.test(iso) || /[<>"]/.test(nw)) { bo++; continue; }
    if (ok && !ok[id]) { bo++; ngoai++; continue; }
    if (khoaChan && xcLocked(L, iso)) { bo++; khoa++; continue; }
    const M = L.d[id] = L.d[id] && typeof L.d[id] === 'object' ? L.d[id] : {}, old = M[iso] || ''; if (nw) M[iso] = nw; else delete M[iso];
    const nd = x.nd && typeof x.nd === 'object' && !Array.isArray(x.nd) ? x.nd : null;
    if (nd || (L.dcn && L.dcn[id] && L.dcn[id][iso])) { L.dcn = L.dcn && typeof L.dcn === 'object' ? L.dcn : {}; if (nd) { const o = {}; Object.keys(nd).slice(0, 6).forEach(c => { o[String(c).slice(0, 24)] = String(nd[c]).slice(0, 60); }); (L.dcn[id] = L.dcn[id] || {})[iso] = o; } else if (L.dcn[id]) { delete L.dcn[id][iso]; if (!Object.keys(L.dcn[id]).length) delete L.dcn[id]; } }
    n++; done[id + '|' + iso] = old;
  }
  if (ngoai) await qtLog(db, U, 'từ chối xếp ca', k, ngoai + ' ô của người ngoài phạm vi');
  if (!n) return { ok: true, n: 0, bo, ly: khoa ? 'Kỳ đã khóa – nhờ nhân sự sửa.' : 'Người ngoài phòng ban bạn phụ trách.' };
  const lg = Array.isArray(log0) ? log0 : null, by = U.ten || U.ma || '', at = new Date(now + VN).toISOString().slice(0, 19).replace('T', ' ').replace(/^(\d{4})-(\d{2})-(\d{2})/, '$3/$2/$1');
  if (lg) lg.slice(0, 400).forEach(g => { if (!g || !(String(g.id) + '|' + String(g.iso) in done)) return; L.log.push({ at: String(g.at || at).slice(0, 20), by, id: String(g.id).slice(0, 40), iso: String(g.iso).slice(0, 10), old: String(g.old || '').slice(0, 24), nw: String(g.nw || '').slice(0, 24), why: String(g.why || '').slice(0, 160), what2: String(g.what2 || '').slice(0, 40), cn: g.cn ? String(g.cn).slice(0, 120) : undefined }); });
  else Object.keys(done).forEach(key => { const [id, iso] = key.split('|'); L.log.push({ at, by, id, iso, old: done[key], nw: (L.d[id] || {})[iso] || '', why: '', what2: 'app' }); });
  if (L.log.length > 800) L.log.splice(0, L.log.length - 800);
  L.v = (+L.v || 0) + 1; u.ver = (+u.ver || 0) + 1;
  let v = JSON.stringify(u); if (L0.row.z) v = await gzipB64(v);
  const ver = L0.row.ver + 1, CH = 400000, st = [db.prepare('DELETE FROM qt_part WHERE k = ?').bind(k)]; let np = 0;
  for (let i = 0; i < v.length || i === 0; i += CH) { st.push(db.prepare('INSERT INTO qt_part (k, i, v) VALUES (?, ?, ?)').bind(k, np++, v.slice(i, i + CH))); if (!v.length) break; }
  st.push(db.prepare('UPDATE qt_kv SET ver = ?, at = ?, nguoi = ?, n = ?, size = ? WHERE k = ?').bind(ver, now, by, np, v.length, k));
  // cùng cách ghi với /api/qt/kv: phần dữ liệu trước, số phiên bản sau – máy quản trị đang mở thấy phiên bản mới và tự gộp theo từng ô (maychu.js svMg)
  for (let i = 0; i < st.length; i += 4) await db.batch(st.slice(i, i + 4));
  await qtLog(db, U, 'xếp ca', k, n + ' ô' + (what ? ' – ' + String(what).slice(0, 80) : ''));
  return { ok: true, n, bo, ver, ly: bo ? (khoa ? 'Có ô thuộc kỳ đã khóa – nhờ nhân sự sửa.' : 'Có ô của người ngoài phòng ban bạn phụ trách.') : '' };
}
// công ty (unit:<id>) chứa Mã NV – ho_so.uid (phần mềm gửi từ 1.0.11) hoặc dò các khối dữ liệu công ty
export async function xcUnitOf(db, ma, uid, also) {
  if (uid && /^[A-Za-z0-9._-]{1,80}$/.test(uid)) { const r = await db.prepare('SELECT k FROM qt_kv WHERE k = ?').bind('unit:' + uid).first(); if (r) return 'unit:' + uid; }
  for (const r of (await db.prepare("SELECT k FROM qt_kv WHERE k LIKE 'unit:%'").all()).results) { const L0 = await xcLoad(db, r.k); const want = new Set([ma].concat(also || [])); if (!L0.loi && ((L0.u.data && L0.u.data.NV) || []).some(e => want.has(String(e['Mã NV'] || '').toUpperCase()))) return r.k; }
  return '';
}
// 1.0.11: trưởng bộ phận được xếp ca trên app không – { ok, ly, ppl: [Mã NV IN HOA thuộc khối sản xuất], LC }
export async function xcAllow(db, BY, me, tv, demo) {
  const cfg = await getCfg(db), LC = lichCfg(cfg); if (!LC || !(LC.ca || []).length) return { ok: false, ly: 'Nhân sự chưa gửi danh mục ca lên máy chủ (Xếp ca làm → Thông báo lịch tới app một lần).' };
  const sx = {}; (LC.sx || []).forEach(m => { sx[String(m).toUpperCase()] = 1; }); const ppl = tv.filter(m => sx[m]); if (!ppl.length) return { ok: false, ly: 'Không có người làm theo ca trong bộ phận của bạn.' };
  if (demo) return { ok: false, ly: 'Bản dùng thử.' };
  const nv = await db.prepare('SELECT ma, ten, qt FROM nv WHERE ma = ?').bind(me).first(), q = qtOf(nv); let QX = null;
  if (q) { QX = await qtScope(db, { ma: me, ten: nv.ten, r: q.r || '', sys: q.sys ? 1 : 0 }); if (QX.sys || QX.xc || QX.can(['tlsx'])) return { ok: true, ppl, LC }; if (!QX.none && QX.a && QX.a.xc === 0) return { ok: false, ly: 'Vai trò của bạn chưa có quyền xếp ca.' }; }
  if (BY[me] && BY[me].truong) return { ok: true, ppl, LC };
  return { ok: false, ly: 'Chỉ trưởng bộ phận xếp ca cho bộ phận mình.' };
}
