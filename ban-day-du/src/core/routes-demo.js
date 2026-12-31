/* Public demo sync API (/api/demo/*). */
import { VN, CORS, jc, isoVN, punchesBetween, qrSvg, later } from './helpers.js';
import { DEMO, DEMO_PIN, demoFind } from './demo.js';
import { GT_COLS, DK_COLS, gtSyncUpd, dkSyncUpd, lichPush, hoSoPush, dkList } from './hr.js';
import { vbTbApi } from './notify.js';
import { bcApi } from './cron.js';
import { pushTo } from './push.js';

export async function handleDemoApi({ req, url, p, db, cfg, body, now, ip }) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  const r = p.slice(10);
    if (r === 'nv') return jc({ ok: true, pin: DEMO_PIN, cty: DEMO.cty.map(c => ({ ten: c.ten, ds: c.ds.map(e => ({ ma: e.ma, ten: e.ten, pb: e.pb, cd: e.cd })) })) });
    if (r === 'cham') {
      const tu = String(url.searchParams.get('tu') || isoVN(now - 13 * 864e5)), den = String(url.searchParams.get('den') || isoVN(now));
      if (!/^\d{4}-\d{2}-\d{2}$/.test(tu) || !/^\d{4}-\d{2}-\d{2}$/.test(den)) return jc({ ok: false, loi: 'tu, den dạng YYYY-MM-DD' }, 400);
      const from = Date.UTC(+tu.slice(0, 4), +tu.slice(5, 7) - 1, +tu.slice(8, 10)) - VN, to = Date.UTC(+den.slice(0, 4), +den.slice(5, 7) - 1, +den.slice(8, 10)) - VN + 864e5;
      return jc({ ok: true, now, list: (await punchesBetween(db, from, to)).filter(x => !x.huy).map(x => ({ id: x.id, ma: x.ma, t: x.t, loai: x.loai, cach: x.cach, ghi: x.ghi || '' })) });
    }
    if (r === 'don') return jc({ ok: true, now, list: (await db.prepare("SELECT * FROM don WHERE nguon = 'Điện thoại' AND trang_thai != 'Đã hủy' ORDER BY tao DESC LIMIT 200").all()).results });
    if (r === 'don-cap-nhat' && req.method === 'POST') {
      const list = Array.isArray(body.list) ? body.list.slice(0, 200) : [], st = [], bao = [];
      for (const x of list) {
        if (!['Đã duyệt', 'Từ chối', 'Chờ duyệt'].includes(x.trang_thai)) continue;
        const o = await db.prepare('SELECT ma, loai, tu, den, trang_thai FROM don WHERE so = ?').bind(String(x.so)).first(); if (!o) continue;
        st.push(db.prepare("UPDATE don SET trang_thai = ?, nguoi_duyet = ?, ngay_duyet = ?, ly_do_tc = ?, so_ngay = COALESCE(?, so_ngay), cap_nhat = ? WHERE so = ? AND nguon = 'Điện thoại'").bind(x.trang_thai, String(x.nguoi_duyet || '').slice(0, 80), String(x.ngay_duyet || ''), String(x.ly_do_tc || '').slice(0, 300), x.so_ngay == null ? null : Number(x.so_ngay) || null, now, String(x.so)));
        if (o.trang_thai !== x.trang_thai && x.trang_thai !== 'Chờ duyệt') {
          const ttl = 'Đơn ' + String(o.loai || 'nghỉ').replace(/^đơn\s+/i, '').toLowerCase() + ' ' + (x.trang_thai === 'Đã duyệt' ? 'đã được duyệt' : 'bị từ chối');
          const msgBody = String(o.tu || '').slice(8) + '/' + String(o.tu || '').slice(5, 7) + ' · ' + String(x.nguoi_duyet || '') + (x.ly_do_tc ? ': ' + x.ly_do_tc : '');
          bao.push({ ma: o.ma, m: { t: ttl, b: msgBody, u: '/?tab=don', tag: String(x.so) } });
          const ccRows = (await db.prepare('SELECT ma FROM don_cc WHERE so = ?').bind(String(x.so)).all()).results || [];
          if (ccRows.length) {
            const nvRow = await db.prepare('SELECT ten FROM nv WHERE ma = ?').bind(o.ma).first();
            const tenGui = (nvRow && nvRow.ten) || o.ma;
            const ccMas = ccRows.map(c => c.ma).filter(m => m && m !== o.ma);
            if (ccMas.length) bao.push({ ma: ccMas, m: { t: ttl + ' (' + tenGui + ')', b: msgBody, u: '/?tab=don', tag: String(x.so) + '-cc' } });
          }
        }
      }
      if (st.length) await db.batch(st);
      if (bao.length) later(req, Promise.all(bao.map(b => pushTo(db, cfg, url.origin, Array.isArray(b.ma) ? b.ma : [b.ma], b.m))));
      return jc({ ok: true, n: st.length });
    }
    if (r === 'xin-muon') return jc({ ok: true, list: (await db.prepare('SELECT * FROM xin_muon WHERE trang_thai != \'Đã hủy\' ORDER BY tao DESC LIMIT 300').all()).results.filter(x => demoFind(x.ma)) }); // 16/11
    if (r === 'giai-trinh') return jc({ ok: true, list: (await db.prepare('SELECT ' + GT_COLS + ' FROM giai_trinh ORDER BY tao DESC LIMIT 300').all()).results.filter(x => demoFind(x.ma)) }); // 25/11/2026 1.0.5
    if (r === 'gt-anh') { const so = String(url.searchParams.get('so') || ''), o = await db.prepare('SELECT ma FROM giai_trinh WHERE so = ?').bind(so).first(); if (!o || !demoFind(o.ma)) return jc({ ok: false, loi: 'Không có ảnh' }, 404); const a = await db.prepare('SELECT loai, v FROM gt_anh WHERE so = ? AND i = ?').bind(so, +url.searchParams.get('i') || 0).first(); return a ? jc({ ok: true, v: 'data:' + a.loai + ';base64,' + a.v }) : jc({ ok: false, loi: 'Không có ảnh' }, 404); }
    if (r === 'gt-cap-nhat' && req.method === 'POST') return gtSyncUpd(db, cfg, url, req, body, now, ma => !!demoFind(ma));
    if (r === 'don-khac') return jc({ ok: true, list: (await db.prepare('SELECT ' + DK_COLS + ' FROM don_khac ORDER BY tao DESC LIMIT 300').all()).results.filter(x => demoFind(x.ma)) }); // 25/11/2026 1.0.5
    if (r === 'dk-cap-nhat' && req.method === 'POST') return dkSyncUpd(db, cfg, url, req, body, now, ma => !!demoFind(ma));
    if (r === 'xm-cap-nhat' && req.method === 'POST') {
      const list = Array.isArray(body.list) ? body.list.slice(0, 1000) : [], st = [], bao = [];
      for (const x of list) {
        if (!['Đã duyệt', 'Từ chối', 'Chờ duyệt'].includes(x.trang_thai)) continue;
        const o = await db.prepare('SELECT ma, ngay, kieu, trang_thai FROM xin_muon WHERE so = ?').bind(String(x.so)).first(); if (!o || !demoFind(o.ma)) continue;
        st.push(db.prepare('UPDATE xin_muon SET trang_thai = ?, nguoi_duyet = ?, ngay_duyet = ?, ly_do_tc = ?, cap_nhat = ? WHERE so = ?').bind(x.trang_thai, String(x.nguoi_duyet || '').slice(0, 80), String(x.ngay_duyet || ''), String(x.ly_do_tc || '').slice(0, 300), now, String(x.so)));
        if (o.trang_thai !== x.trang_thai && x.trang_thai !== 'Chờ duyệt') bao.push({ ma: o.ma, m: { t: 'Đơn xin ' + (o.kieu === 'muon' ? 'đi muộn' : 'về sớm') + ' ' + (x.trang_thai === 'Đã duyệt' ? 'đã được duyệt' : 'bị từ chối'), b: o.ngay.slice(8) + '/' + o.ngay.slice(5, 7) + ' · ' + String(x.nguoi_duyet || '') + (x.ly_do_tc ? ': ' + x.ly_do_tc : ''), u: '/?tab=don', tag: String(x.so) } });
      }
      if (st.length) await db.batch(st);
      if (bao.length) later(req, Promise.all(bao.map(b => pushTo(db, cfg, url.origin, [b.ma], b.m))));
      return jc({ ok: true, n: st.length });
    }
    { const vt = await vbTbApi(r, db, cfg, body, url, req, now, true, jc, c => DEMO.cty.some(x => x.ten === c)); if (vt) return vt; } // 16/11: bản thử – chỉ công ty mẫu
    { const vt = await bcApi(r, db, cfg, body, url, req, now, true, jc, c => DEMO.cty.some(x => x.ten === c)); if (vt) return vt; }
    // 10/11/2026 16:01: bản thử – phần mềm nhân sự (dữ liệu mẫu) gửi phiếu lương lên điện thoại, chỉ nhận mã NV có trong dữ liệu mẫu
    if (r === 'phieu' && req.method === 'POST') {
      const ym = String(body.ym || ''); if (!/^\d{4}-\d{2}$/.test(ym)) return jc({ ok: false, loi: 'ym dạng YYYY-MM' }, 400);
      const list = Array.isArray(body.list) ? body.list.slice(0, 100) : [], st = [];
      for (const x of list) {
        const ma = String(x.ma || '').toUpperCase(); if (!demoFind(ma)) continue; const dl = JSON.stringify(x.du_lieu || {}); if (dl.length > 20000) continue;
        st.push(db.prepare("INSERT INTO phieu (ym, ma, du_lieu, chot, nguoi, gui, xem_at, hoi) VALUES (?, ?, ?, ?, ?, ?, NULL, '[]') ON CONFLICT(ym, ma) DO UPDATE SET du_lieu = excluded.du_lieu, chot = excluded.chot, nguoi = excluded.nguoi, gui = excluded.gui, xem_at = CASE WHEN phieu.du_lieu = excluded.du_lieu THEN phieu.xem_at ELSE NULL END").bind(ym, ma, dl, String(body.chot || '').slice(0, 40), String(body.nguoi || '').slice(0, 80), now));
      }
      if (st.length) await db.batch(st); return jc({ ok: true, n: st.length });
    }
    if (r === 'phieu-hoi') {
      const ym = String(url.searchParams.get('ym') || '');
      return jc({ ok: true, list: (await db.prepare('SELECT ma, xem_at, hoi FROM phieu WHERE ym = ?').bind(ym).all()).results.filter(x => demoFind(x.ma)).map(x => ({ ma: x.ma, xem_at: x.xem_at, hoi: JSON.parse(x.hoi || '[]') })) });
    }
    if (r === 'phieu-tra-loi' && req.method === 'POST') {
      const ym = String(body.ym || ''), ma = String(body.ma || '').toUpperCase(), i = +body.idx, tl = String(body.tra_loi || '').trim().slice(0, 500);
      if (!demoFind(ma)) return jc({ ok: false, loi: 'Không có câu hỏi này.' }, 404);
      const row = await db.prepare('SELECT hoi FROM phieu WHERE ym = ? AND ma = ?').bind(ym, ma).first(); if (!row || !tl) return jc({ ok: false, loi: 'Không có câu hỏi này.' }, 404);
      const a = JSON.parse(row.hoi || '[]'); if (!a[i]) return jc({ ok: false, loi: 'Không có câu hỏi này.' }, 404);
      a[i].tl = tl; a[i].tl_at = now; a[i].tl_by = String(body.nguoi || '').slice(0, 80);
      await db.prepare('UPDATE phieu SET hoi = ? WHERE ym = ? AND ma = ?').bind(JSON.stringify(a), ym, ma).run(); return jc({ ok: true });
    }
    // 11/11: lịch xếp ca – phần mềm nhân sự (dữ liệu mẫu) gửi lịch đã thông báo, kéo lịch nhân viên đăng ký
    if (r === 'lich' && req.method === 'POST') return jc({ ok: true, n: await lichPush(db, body, ma => !!demoFind(ma)) });
    if (r === 'ip-dd') return jc(req.method === 'POST' ? { ok: true, demo: 1, n: 0 } : { ok: true, demo: 1, list: [], ip_may: ip }); // 02/12/2026 1.0.7: bản thử dùng chung – IP chi nhánh chỉ lưu trong phần mềm
    if (r === 'ho-so' && req.method === 'POST') return jc({ ok: true, n: await hoSoPush(db, body, ma => !!demoFind(ma)) });
    if (r === 'dk-ca') return jc({ ok: true, list: await dkList(db, String(url.searchParams.get('tu') || isoVN(now - 7 * 864e5)), ma => !!demoFind(ma)) });
    if (r === 'hn-xong') return jc({ ok: true, list: (await db.prepare('SELECT ma, sid, x, at FROM hn_xong').all()).results.filter(x => demoFind(x.ma)) });
    if (r === 'dt-kq') return jc({ ok: true, list: (await db.prepare('SELECT ma, kh, du_lieu, at FROM dt_kq').all()).results.filter(x => demoFind(x.ma)) }); // 12/11 16:30: kết quả học trên app
    if (r === 'tai-khoan') return jc({ ok: true, now, list: (await db.prepare('SELECT ma, active, pin IS NOT NULL AS co_pin, fail, lock_until, login_at, pin_doi FROM nv').all()).results.filter(x => demoFind(x.ma)) }); // 12/11: trang Ứng dụng nhân viên
    if (r === 'mo-khoa' && req.method === 'POST') { const ma = String(body.ma || '').trim().toUpperCase(); if (demoFind(ma)) await db.prepare('UPDATE nv SET fail = 0, lock_until = 0 WHERE ma = ?').bind(ma).run(); return jc({ ok: true }); } // 12/11: việc hội nhập người mới xác nhận trên app
    if (r === 'bao-sai') return jc({ ok: true, list: (await db.prepare('SELECT ma, ngay, noi_dung, tao FROM bao_sai WHERE ngay >= ? ORDER BY tao DESC LIMIT 500').bind(isoVN(now - 100 * 864e5)).all()).results });
    if (r === 'qr') { const to = { nv: '/', tram: '/tram', ql: '/quan-ly' }[url.searchParams.get('u') || 'nv'] || '/'; return new Response(qrSvg(url.origin + to), { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'max-age=3600', ...CORS } }); }
    return jc({ ok: false, loi: 'Không có API này' }, 404);
}
