/* Company documents (vb_file/vb_part) and internal announcements (tb/tb_doc) helpers and sync API. */
import { isoVN, randHex, setCfg, later, b64ToBytes, tbLuuThang, dbDungLuong } from './helpers.js';
import { hsLite } from './hr.js';
import { pushTo } from './push.js';
import { hasR2, putMedia, getMediaResponse, deleteMedia, deleteMediaList, parseDataUrl } from '../modules/r2-media.js';

/* ===== 16/11/2026 12:21 – KHO THÔNG TIN CHUNG + THÔNG BÁO =====
   Phần mềm quản lý nhân sự toàn diện đẩy lên: danh mục tài liệu theo công ty (vb.du_lieu = { nhom: [...], ds: [...] }), file chia mảnh ≤ 700.000 ký tự base64 (tối đa 10 MB),
   thông báo (tb: tiêu đề, nội dung, ảnh JPEG base64 ≤ 600 KB, popup, đối tượng den = { all } | { pb: [] } | { ma: [] }). Nhân viên: tb_doc = đã đọc / đã xóa (ẩn với riêng mình). */
export const VB_PART = 700000, VB_MAX = 10 * 1024 * 1024;
export function tbDen(r) { try { return JSON.parse(r.den || '{}') || {}; } catch (e) { return {}; } }
export function tbHop(r, me, H) { const d = tbDen(r); if (r.cty && H.cty && r.cty !== H.cty) return false; return d.all ? true : Array.isArray(d.ma) && d.ma.length ? d.ma.includes(me) : Array.isArray(d.pb) && d.pb.length ? d.pb.includes(H.pb || '') : false; }
export async function tbNguoiNhan(db, demo, r) { const BY = await hsLite(db, demo); return Object.keys(BY).filter(ma => tbHop(r, ma, BY[ma])); }
// dùng chung cho /api/sync/* (bản công ty) và /api/demo/* (bản thử, chỉ công ty mẫu)
export async function vbTbApi(r, env, db, cfg, body, url, req, now, demo, jc, ctyOk) {
  if (r === 'vb' && req.method === 'POST') {
    const cty = String(body.cty || '').slice(0, 160); if (!ctyOk(cty)) return jc({ ok: false, loi: 'Công ty không hợp lệ' }, 400);
    const js = JSON.stringify({ nhom: (Array.isArray(body.nhom) ? body.nhom : []).slice(0, 60).map(x => String(x).slice(0, 80)), ds: (Array.isArray(body.ds) ? body.ds : []).slice(0, 500) });
    if (js.length > 400000) return jc({ ok: false, loi: 'Danh mục quá lớn' }, 413);
    await db.prepare('INSERT INTO vb (cty, du_lieu, at) VALUES (?, ?, ?) ON CONFLICT(cty) DO UPDATE SET du_lieu = excluded.du_lieu, at = excluded.at').bind(cty, js, now).run(); return jc({ ok: true });
  }
  if (r === 'vb-ids') { const cty = String(url.searchParams.get('cty') || ''); return jc({ ok: true, ids: (await db.prepare('SELECT id FROM vb_file WHERE cty = ? AND (r2_key IS NOT NULL OR n = (SELECT COUNT(*) FROM vb_part p WHERE p.id = vb_file.id))').bind(cty).all()).results.map(x => x.id) }); }
  if (r === 'vb-file' && req.method === 'POST') { // từng mảnh: i = 0..n-1
    const id = String(body.id || '').slice(0, 80), cty = String(body.cty || '').slice(0, 160), i = +body.i, n = +body.n, data = String(body.data || ''), size = +body.size || 0;
    if (!/^[\w.-]{4,80}$/.test(id) || !ctyOk(cty) || !(n >= 1 && n <= 20) || !(i >= 0 && i < n) || !data || data.length > VB_PART + 8) return jc({ ok: false, loi: 'Mảnh file không hợp lệ' }, 400);
    if (size > (demo ? 3 * 1024 * 1024 : VB_MAX)) return jc({ ok: false, loi: 'File quá lớn (tối đa ' + (demo ? '3 MB ở bản thử' : '10 MB') + ')' }, 413);
    const ten = String(body.ten || 'tai-lieu').slice(0, 200), loai = String(body.loai || 'application/octet-stream').slice(0, 120);
    const oldF = i === 0 ? await db.prepare('SELECT r2_key FROM vb_file WHERE id = ?').bind(id).first() : null;
    if (hasR2(env) && n === 1) {
      let bytes; try { bytes = b64ToBytes(data); } catch (e) { return jc({ ok: false, loi: 'Mảnh file không hợp lệ' }, 400); }
      const saved = await putMedia(env, 'vb/' + id + '/' + crypto.randomUUID(), bytes, loai);
      try {
        await db.batch([
          db.prepare('DELETE FROM vb_part WHERE id = ?').bind(id),
          db.prepare('INSERT INTO vb_file (id, cty, ten, loai, size, n, at, r2_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET cty = excluded.cty, ten = excluded.ten, loai = excluded.loai, size = excluded.size, n = excluded.n, at = excluded.at, r2_key = excluded.r2_key').bind(id, cty, ten, loai, size, n, now, saved.key)
        ]);
      } catch (e) { await deleteMedia(env, saved.key); throw e; }
      if (oldF && oldF.r2_key && oldF.r2_key !== saved.key) await deleteMedia(env, oldF.r2_key);
      return jc({ ok: true });
    }
    const st = [db.prepare('INSERT INTO vb_part (id, i, v) VALUES (?, ?, ?) ON CONFLICT(id, i) DO UPDATE SET v = excluded.v').bind(id, i, data)];
    if (i === 0) st.unshift(db.prepare('DELETE FROM vb_part WHERE id = ? AND i >= ?').bind(id, n), db.prepare('INSERT INTO vb_file (id, cty, ten, loai, size, n, at, r2_key) VALUES (?, ?, ?, ?, ?, ?, ?, NULL) ON CONFLICT(id) DO UPDATE SET cty = excluded.cty, ten = excluded.ten, loai = excluded.loai, size = excluded.size, n = excluded.n, at = excluded.at, r2_key = NULL').bind(id, cty, ten, loai, size, n, now));
    await db.batch(st);
    if (oldF && oldF.r2_key) await deleteMedia(env, oldF.r2_key);
    if (hasR2(env) && n > 1) {
      const meta = await db.prepare('SELECT loai, n, r2_key FROM vb_file WHERE id = ?').bind(id).first();
      if (meta && !meta.r2_key) {
        const cnt = await db.prepare('SELECT COUNT(*) AS c FROM vb_part WHERE id = ?').bind(id).first();
        if (cnt && Number(cnt.c) === Number(meta.n)) {
          const ps = (await db.prepare('SELECT i, v FROM vb_part WHERE id = ? ORDER BY i').bind(id).all()).results;
          if (ps.length === Number(meta.n)) {
            let bytes; try { bytes = b64ToBytes(ps.map(x => x.v).join('')); } catch (e) { return jc({ ok: false, loi: 'Mảnh file không hợp lệ' }, 400); }
            const saved = await putMedia(env, 'vb/' + id + '/' + crypto.randomUUID(), bytes, meta.loai || 'application/octet-stream');
            let upd;
            try { upd = await db.prepare('UPDATE vb_file SET r2_key = ? WHERE id = ? AND r2_key IS NULL').bind(saved.key, id).run(); }
            catch (e) { await deleteMedia(env, saved.key); throw e; }
            if (upd.meta && upd.meta.changes) await db.prepare('DELETE FROM vb_part WHERE id = ?').bind(id).run();
            else await deleteMedia(env, saved.key);
          }
        }
      }
    }
    return jc({ ok: true });
  }
  if (r === 'vb-xoa' && req.method === 'POST') {
    const ids = (Array.isArray(body.ids) ? body.ids : []).slice(0, 200).map(String), delKeys = [];
    for (const id of ids) {
      const f = await db.prepare('SELECT cty, r2_key FROM vb_file WHERE id = ?').bind(id).first();
      if (f && ctyOk(f.cty)) {
        await db.batch([db.prepare('DELETE FROM vb_part WHERE id = ?').bind(id), db.prepare('DELETE FROM vb_file WHERE id = ?').bind(id)]);
        if (f.r2_key) delKeys.push(f.r2_key);
      }
    }
    await deleteMediaList(env, delKeys);
    return jc({ ok: true });
  }
  if (r === 'tb' && req.method === 'POST') {
    const cty = String(body.cty || '').slice(0, 160); if (!ctyOk(cty)) return jc({ ok: false, loi: 'Công ty không hợp lệ' }, 400);
    const td = String(body.tieu_de || '').trim().slice(0, 200), nd = String(body.noi_dung || '').trim().slice(0, 6000);
    let anh = String(body.anh || ''), r2_key = null;
    if (!td) return jc({ ok: false, loi: 'Thiếu tiêu đề' }, 400);
    if (anh && (!/^data:image\/(jpeg|png|webp);base64,/.test(anh) || anh.length > 820000)) return jc({ ok: false, loi: 'Ảnh không hợp lệ hoặc quá lớn' }, 413);
    const d = body.den || {}, den = JSON.stringify(d.all ? { all: 1 } : Array.isArray(d.ma) && d.ma.length ? { ma: d.ma.slice(0, 2000).map(String) } : { pb: (Array.isArray(d.pb) ? d.pb : []).slice(0, 200).map(String) });
    const id = /^tb[\w-]{4,40}$/.test(String(body.id || '')) ? String(body.id) : 'tb' + now.toString(36) + randHex(3), row = { id, cty, den };
    const ds = await tbNguoiNhan(db, demo, row);
    if (anh && hasR2(env)) {
      const parsed = parseDataUrl(anh, { allowedTypes: ['image/jpeg', 'image/png', 'image/webp'], maxLength: 820000 });
      if (!parsed) return jc({ ok: false, loi: 'Ảnh không hợp lệ hoặc quá lớn' }, 413);
      const exists = await db.prepare('SELECT 1 FROM tb WHERE id = ?').bind(id).first();
      if (!exists) {
        const saved = await putMedia(env, 'feed/' + id + '.' + parsed.ext, parsed.bytes, parsed.mime);
        if (saved.storage === 'r2') { r2_key = saved.key; anh = ''; }
      }
    }
    let res;
    try {
      res = await db.prepare('INSERT INTO tb (id, cty, tieu_de, noi_dung, anh, popup, den, loai, ref, nguoi, n, at, r2_key) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING').bind(id, cty, td, nd, anh || null, body.popup ? 1 : 0, den, String(body.loai || 'tb').slice(0, 10), String(body.ref || '').slice(0, 80), String(body.nguoi || '').slice(0, 80), ds.length, now, r2_key).run();
    } catch (e) { if (r2_key) await deleteMedia(env, r2_key); throw e; }
    if (r2_key && !(res && res.meta && res.meta.changes)) await deleteMedia(env, r2_key);
    if (ds.length) later(req, pushTo(db, cfg, url.origin, ds, { t: td, b: nd.replace(/\s+/g, ' ').slice(0, 140), u: '/?tb=' + id, tag: id }));
    return jc({ ok: true, id, n: ds.length });
  }
  if (r === 'tb-luu') { // 17/11: thời gian lưu thông báo + dung lượng dữ liệu (cảnh báo khi gần hạn mức gói miễn phí D1 500 MB)
    if (req.method === 'POST' && !demo) { const m = parseInt(body.thang, 10); if (![0, 6, 12, 24].includes(m)) return jc({ ok: false, loi: 'Thời gian lưu chưa đúng' }, 400); await setCfg(db, { tb_luu_thang: m }); cfg.tb_luu_thang = String(m); }
    return jc(Object.assign({ ok: true, demo: !!demo, thang: tbLuuThang(cfg) }, await dbDungLuong(db)));
  }
  if (r === 'tb-list') { const cty = String(url.searchParams.get('cty') || ''); return jc({ ok: true, list: (await db.prepare("SELECT t.id, t.n, t.at, (SELECT COUNT(*) FROM tb_doc d WHERE d.id = t.id AND d.doc_at IS NOT NULL) AS doc FROM tb t WHERE t.cty = ? ORDER BY t.at DESC LIMIT 300").bind(cty).all()).results }); }
  if (r === 'tb-xoa' && req.method === 'POST') {
    const id = String(body.id || ''), t = await db.prepare('SELECT cty, loai, ref, r2_key FROM tb WHERE id = ?').bind(id).first(), delKeys = [];
    if (t && ctyOk(t.cty)) {
      if (t.r2_key) delKeys.push(t.r2_key);
      const st = [db.prepare('DELETE FROM tb WHERE id = ?').bind(id), db.prepare('DELETE FROM tb_doc WHERE id = ?').bind(id)];
      if (t.loai === 'tbf' && t.ref && t.ref.startsWith('tbf-')) {
        const other = await db.prepare('SELECT 1 FROM tb WHERE ref = ? AND id != ? LIMIT 1').bind(t.ref, id).first();
        if (!other) {
          const vf = await db.prepare('SELECT r2_key FROM vb_file WHERE id = ?').bind(t.ref).first();
          if (vf && vf.r2_key) delKeys.push(vf.r2_key);
          st.push(db.prepare('DELETE FROM vb_part WHERE id = ?').bind(t.ref), db.prepare('DELETE FROM vb_file WHERE id = ?').bind(t.ref));
        }
      }
      await db.batch(st);
      await deleteMediaList(env, delKeys);
    }
    return jc({ ok: true });
  }
  return null;
}
export async function tbDon(db, cfg, now, env = null) {
  const today = isoVN(now); if (cfg.tb_don_day === today) return; const m = tbLuuThang(cfg), st = [], delKeys = [];
  if (m) {
    const cut = now - m * 30.44 * 864e5;
    if (hasR2(env)) {
      ((await db.prepare('SELECT r2_key FROM tb WHERE at < ? AND r2_key IS NOT NULL').bind(cut).all()).results || []).forEach(x => { if (x.r2_key) delKeys.push(x.r2_key); });
    }
    st.push(db.prepare("UPDATE tb SET anh = NULL WHERE at < ? AND anh IS NOT NULL").bind(cut), db.prepare('DELETE FROM tb WHERE at < ?').bind(cut), db.prepare('DELETE FROM tb_doc WHERE id NOT IN (SELECT id FROM tb)'));
  }
  {
    const cut2 = now - 180 * 864e5;
    if (hasR2(env)) {
      ((await db.prepare('SELECT r2_key FROM td_ho_so WHERE tao < ? AND r2_key IS NOT NULL').bind(cut2).all()).results || []).forEach(x => { if (x.r2_key) delKeys.push(x.r2_key); });
    }
    st.push(db.prepare('DELETE FROM td_cv_part WHERE ma IN (SELECT ma FROM td_ho_so WHERE tao < ?)').bind(cut2), db.prepare('DELETE FROM td_ho_so WHERE tao < ?').bind(cut2)); // hồ sơ ứng viên chưa ai lấy về phần mềm sau 180 ngày
  }
  st.push(db.prepare("INSERT INTO cfg (k, v) VALUES ('tb_don_day', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(today));
  await db.batch(st);
  await deleteMediaList(env, delKeys);
}
export async function vbFileResp(env, db, id, tai) {
  const f = await db.prepare('SELECT id, ten, loai, size, n, r2_key FROM vb_file WHERE id = ?').bind(id).first(); if (!f) return null;
  const safe = /^(application\/pdf|image\/(png|jpeg|webp|gif)|text\/plain)$/.test(f.loai); // chỉ mở trực tiếp loại an toàn, còn lại tải về
  const contentType = safe ? f.loai : 'application/octet-stream';
  const contentDisposition = (tai || !safe ? 'attachment' : 'inline') + "; filename*=UTF-8''" + encodeURIComponent(f.ten);
  const csp = "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox";
  if (f.r2_key) {
    const resp = await getMediaResponse(env, f.r2_key, { contentType, contentDisposition, cacheControl: 'private, max-age=300', csp });
    if (resp) return resp;
  }
  const ps = (await db.prepare('SELECT i, v FROM vb_part WHERE id = ? ORDER BY i').bind(id).all()).results; if (ps.length !== f.n) return null;
  const bytes = b64ToBytes(ps.map(x => x.v).join(''));
  return new Response(bytes, { headers: { 'content-type': contentType, 'content-disposition': contentDisposition, 'cache-control': 'private, max-age=300', 'x-content-type-options': 'nosniff', 'content-security-policy': csp } });
}
