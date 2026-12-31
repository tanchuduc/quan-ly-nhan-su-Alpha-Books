/* Periodic reports, Lark/Zalo morning digests, late warnings, Zalo webhook, and scheduled() dispatcher. */
import { ensureSchema } from './schema.js';
import {
  VN, hm2min, isoVN, vnParts, isoDowW, addDaysIso, isoMonW,
  randHex, getCfg, setCfg, json, later, punchesBetween, upMa,
} from './helpers.js';
import { hsLite, hsOf, lichCfg, caNgay } from './hr.js';
import { tbDon } from './notify.js';
import { loadDemoData } from './demo.js';
import { pushTo } from './push.js';
import { zaloAiReply } from '../modules/zalo-ai.js';
import {
  zaloGetCfg, zaloBroadcast, zaloExtractChat, zaloExtractMessage, zaloSendText, zaloGetMe,
} from '../modules/zalo.js';
import { milestoneCron } from '../modules/milestones.js';
import { kudosCron } from '../modules/kudos.js';
import { eventsCron } from '../modules/events.js';

/* ===== 16/11/2026 13:21 (góp ý người dùng + anh chốt 13:29): GỬI BÁO CÁO ĐỊNH KỲ =====
   Phần mềm quản trị (Cài đặt hệ thống → Gửi báo cáo định kỳ) đẩy lên: danh sách báo cáo của từng công ty (chỉ tiêu, kỳ số liệu, tần suất, giờ gửi, người nhận đã quy ra mã NV + phạm vi phòng ban)
   + ảnh chụp số liệu từ phần mềm (Việc cần xử lý, danh sách nhân sự có ngày vào/nghỉ, mức cho phép đến muộn/về sớm, người miễn chấm công).
   Máy chủ tự hẹn giờ (cron 15 phút/lần): đến giờ thì tính số liệu chấm công trực tiếp từ lượt chấm + ca + đơn, ghép số liệu ảnh chụp, gửi vào chuông thông báo app (tb, loai 'bc') + thông báo đẩy.
   Người nhận giới hạn phòng ban (Trưởng bộ phận…) nhận bản chỉ có số liệu phòng mình. */
export const BC_KY = { hom_nay: 'Hôm nay', hom_qua: 'Hôm qua', '7_ngay': '7 ngày gần nhất', tuan_nay: 'Tuần này', tuan_truoc: 'Tuần trước', thang_nay: 'Tháng này', thang_truoc: 'Tháng trước' };
export function bcVn(iso) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : ''; }
export function bcKy(ky, today) {
  const dw = isoDowW(today), mon = addDaysIso(today, -((dw + 6) % 7)), m1 = today.slice(0, 8) + '01';
  const r = ky === 'hom_qua' ? [addDaysIso(today, -1), addDaysIso(today, -1)] : ky === '7_ngay' ? [addDaysIso(today, -6), today] : ky === 'tuan_nay' ? [mon, today] : ky === 'tuan_truoc' ? [addDaysIso(mon, -7), addDaysIso(mon, -1)]
    : ky === 'thang_nay' ? [m1, today] : ky === 'thang_truoc' ? [addDaysIso(m1, -1).slice(0, 8) + '01', addDaysIso(m1, -1)] : [today, today];
  return { tu: r[0], den: r[1], ten: (BC_KY[ky] || 'Hôm nay') + (r[0] === r[1] ? ' ' + bcVn(r[0]) : ' (' + bcVn(r[0]) + ' – ' + bcVn(r[1]) + ')'), mot: r[0] === r[1] };
}
export async function bcStaff(db, demo, cty, ctyAlt) {
  const BY = await hsLite(db, demo), out = [], act = {}, hsMap = {};
  try { (await db.prepare('SELECT ma, active FROM nv').all()).results.forEach(r => { act[upMa(r.ma)] = r.active; }); } catch (e) { }
  if (!demo) {
    try { (await db.prepare('SELECT ma, du_lieu FROM ho_so WHERE json_valid(du_lieu)').all()).results.forEach(r => { try { hsMap[upMa(r.ma)] = JSON.parse(r.du_lieu); } catch (e) { } }); } catch (e) { }
  }
  const ctySet = new Set([cty, ...(Array.isArray(ctyAlt) ? ctyAlt : [])].map(x => String(x || '').replace(/\s*\(dữ liệu mẫu\)\s*$/, '').trim()).filter(Boolean));
  for (const ma of Object.keys(BY)) {
    const h = BY[ma], key = upMa(ma), hCty = String(h.cty || '').replace(/\s*\(dữ liệu mẫu\)\s*$/, '').trim();
    if (ctySet.size && hCty && !ctySet.has(hCty)) continue;
    if (!demo && act[key] === 0) continue;
    const HS = hsMap[key] || (demo ? await hsOf(db, ma, demo) : null);
    if (HS && /nghỉ việc|thai sản/i.test(String(HS.tt || ''))) continue;
    out.push({ ma, maU: key, ten: h.ten || ma, pb: h.pb || '', HS });
  }
  return out.sort((a, b) => (a.pb || '').localeCompare(b.pb || '', 'vi') || a.ten.localeCompare(b.ten, 'vi'));
}
export function bcCaNgaySync(LC, lichMap, HS, maU, ngay) {
  if (LC && (LC.sx || []).some(x => upMa(x) === maU)) {
    const caStr = lichMap[maU + '|' + ngay]; if (!caStr || caStr === 'N') return null;
    const ps = String(caStr).split('+').map(k => (LC.ca || []).find(c => c.id === k)).filter(Boolean); if (!ps.length || !ps[0].vao) return null;
    return { vao: ps[0].vao, ra: ps[ps.length - 1].ra, som: +ps[0].som || 0, chieu_vao: ps.length > 1 ? ps[ps.length - 1].vao : '' };
  }
  const L = HS && HS.lich, ca = L && L.ca; if (!ca || !ca.vao) return null;
  const dw = isoDowW(ngay); if (Array.isArray(L.tuan) && L.tuan.length && !L.tuan.includes(dw)) return null;
  if (Array.isArray(L.ct) && L.ct.includes(dw) && L.moc) { const w = Math.round((isoMonW(ngay) - isoMonW(L.moc)) / 604800000); if (((w % 2) + 2) % 2 !== 0) return null; }
  const ng = ca.ngay && ca.ngay[dw], som = +ca.som && (!Array.isArray(ca.som_ngay) || !ca.som_ngay.length || ca.som_ngay.includes(dw)) ? +ca.som : 0;
  return { vao: ng ? ng.vao : ca.vao, ra: ng ? ng.ra : ca.ra, som, nghi_den: (ng && ng.nghi_den) || ca.nghi_den || '' };
}
// số liệu chấm công theo lượt chấm trên máy chủ (không thay Tổng hợp công – số chính thức vẫn ở phần mềm)
export async function bcCham(db, cfg, staff, snap, tu, den, now) {
  const today = isoVN(now), nowMi = (() => { const q = vnParts(now); return +q.h * 60 + +q.mi; })(), tol = Math.max(0, +snap.tol || 0), tolS = Math.max(0, +snap.tols || 0);
  const mien = new Set([...(snap.mien || []), ...(snap.ctv || [])].map(upMa));
  const lgMap = {}, egMap = {};
  Object.keys(snap.lg || {}).forEach(k => { lgMap[upMa(k)] = +snap.lg[k]; });
  Object.keys(snap.eg || {}).forEach(k => { egMap[upMa(k)] = +snap.eg[k]; });
  const lgPb = snap.lgPb || {}, egPb = snap.egPb || {};
  const from = Date.UTC(+tu.slice(0, 4), +tu.slice(5, 7) - 1, +tu.slice(8, 10)) - VN, to = Date.UTC(+den.slice(0, 4), +den.slice(5, 7) - 1, +den.slice(8, 10)) - VN + 864e5;
  const P = {}; (await punchesBetween(db, from, to)).filter(x => !x.huy).forEach(x => { const k = upMa(x.ma) + '|' + isoVN(x.t); (P[k] = P[k] || []).push(x.t); });
  const mas = staff.map(s => s.ma), donBy = {}, xmBy = {}, lichMap = {}, LC = lichCfg(cfg);
  if (mas.length) {
    (await db.prepare("SELECT ma, loai, tu, den, buoi, trang_thai FROM don WHERE den >= ? AND tu <= ? AND trang_thai = 'Đã duyệt'").bind(tu, den).all()).results.forEach(x => { const k = upMa(x.ma); (donBy[k] = donBy[k] || []).push(x); });
    (await db.prepare('SELECT ma, ngay, kieu, trang_thai, phut FROM xin_muon WHERE ngay >= ? AND ngay <= ?').bind(tu, den).all()).results.forEach(x => { const k = upMa(x.ma); (xmBy[k] = xmBy[k] || []).push(x); });
    if (LC && (LC.sx || []).length) {
      (await db.prepare('SELECT ma, ngay, ca FROM lich WHERE ngay >= ? AND ngay <= ?').bind(tu, den).all()).results.forEach(x => { lichMap[upMa(x.ma) + '|' + x.ngay] = x.ca; });
    }
  }
  const R = { phai: 0, co: 0, nghi: 0, vang: 0, muon: [], som: [], chua: [], nghiL: [], pb: {} };
  const r1 = v => Math.round(v * 10) / 10;
  for (const s of staff) {
    if (mien.has(s.maU)) continue;
    if (s.HS && /nghỉ việc|thai sản/i.test(String(s.HS.tt || ''))) continue;
    const empTol = lgMap[s.maU] != null ? lgMap[s.maU] : (lgPb[s.pb] != null ? +lgPb[s.pb] : tol);
    const empTolS = egMap[s.maU] != null ? egMap[s.maU] : (egPb[s.pb] != null ? +egPb[s.pb] : tolS);
    const le = new Set(((s.HS && s.HS.le) || []).map(x => x.d)), vao = s.HS && s.HS.vao ? String(s.HS.vao) : '', nghi = s.HS && s.HS.nghi ? String(s.HS.nghi) : '';
    const dList = donBy[s.maU] || [], xList = xmBy[s.maU] || [];
    for (let d = tu; d <= den && d <= today; d = addDaysIso(d, 1)) {
      if (le.has(d) || (vao && d < vao) || (nghi && d >= nghi)) continue;
      const ca = bcCaNgaySync(LC, lichMap, s.HS, s.maU, d); if (!ca || !ca.vao) continue;
      const g = R.pb[s.pb || '(Chưa có phòng ban)'] = R.pb[s.pb || '(Chưa có phòng ban)'] || { phai: 0, co: 0, nghi: 0, vang: 0, muon: 0, som: 0 };
      const dn = dList.find(x => x.tu <= d && d <= x.den); R.phai++; g.phai++;
      const ps = (P[s.maU + '|' + d] || []).sort((a, b) => a - b);
      const buoi = dn && (dn.buoi === 'S' || dn.buoi === 'C') ? dn.buoi : '';
      if (dn && !buoi && !ps.length) { R.nghi++; g.nghi++; R.nghiL.push({ ma: s.ma, ten: s.ten, pb: s.pb, ngay: d, loai: dn.loai || 'Nghỉ', tu: dn.tu, den: dn.den }); continue; }
      if (dn && buoi) {
        const lbl = (dn.loai || 'Nghỉ') + (buoi === 'S' ? ' (Nửa ngày sáng)' : ' (Nửa ngày chiều)');
        R.nghi += 0.5; g.nghi += 0.5;
        R.nghiL.push({ ma: s.ma, ten: s.ten, pb: s.pb, ngay: d, loai: lbl, tu: dn.tu, den: dn.den });
        if (!ps.length) {
          const vCheck = buoi === 'S' ? hm2min(ca.chieu_vao || ca.nghi_den || '13:30') : hm2min(ca.vao);
          if (d === today && vCheck !== null && nowMi < vCheck + empTol) { R.phai -= 0.5; g.phai -= 0.5; continue; }
          R.vang += 0.5; g.vang += 0.5; R.chua.push({ ma: s.ma, ten: s.ten, pb: s.pb, ngay: d, vao: (buoi === 'S' ? (ca.chieu_vao || ca.nghi_den || '13:30') : ca.vao) + ' (nửa ngày)' }); continue;
        }
        R.co += 0.5; g.co += 0.5;
      } else if (!ps.length) {
        const vi = hm2min(ca.vao); if (d === today && vi !== null && nowMi < vi + empTol) { R.phai--; g.phai--; continue; }
        R.vang++; g.vang++; R.chua.push({ ma: s.ma, ten: s.ten, pb: s.pb, ngay: d, vao: ca.vao }); continue;
      } else {
        R.co++; g.co++;
      }
      const st = kieu => { const x = xList.find(z => z.ngay === d && z.kieu === kieu); return !x ? 'khong' : x.trang_thai === 'Đã duyệt' ? 'duyet' : x.trang_thai === 'Từ chối' ? 'tuchoi' : 'cho'; };
      const q0 = vnParts(ps[0]), first = +q0.h * 60 + +q0.mi;
      if (buoi !== 'S') {
        const vi = hm2min(ca.vao), late = vi === null ? 0 : first - vi;
        if (late > empTol) { R.muon.push({ ma: s.ma, ten: s.ten, pb: s.pb, ngay: d, gio: q0.h + ':' + q0.mi, phut: late, st: st('muon') }); g.muon++; }
      } else if (ca.chieu_vao || ca.nghi_den) {
        const vc = hm2min(ca.chieu_vao || ca.nghi_den), lateC = vc === null ? 0 : first - vc;
        if (lateC > empTol) { R.muon.push({ ma: s.ma, ten: s.ten, pb: s.pb, ngay: d, gio: q0.h + ':' + q0.mi, phut: lateC, st: st('muon') }); g.muon++; }
      }
      const ri = hm2min(ca.ra), hasOut = ps.length > 1 && (ps[ps.length - 1] - ps[0] >= 15 * 60e3);
      if (buoi !== 'C' && hasOut && ri !== null && (d < today || nowMi >= ri)) {
        const q1 = vnParts(ps[ps.length - 1]), last = +q1.h * 60 + +q1.mi;
        if (ri - last > empTolS) { R.som.push({ ma: s.ma, ten: s.ten, pb: s.pb, ngay: d, gio: q1.h + ':' + q1.mi, phut: ri - last, st: st('som') }); g.som++; }
      }
    }
  }
  R.phai = r1(R.phai); R.co = r1(R.co); R.nghi = r1(R.nghi); R.vang = r1(R.vang);
  Object.keys(R.pb).forEach(k => { const g = R.pb[k]; g.phai = r1(g.phai); g.co = r1(g.co); g.nghi = r1(g.nghi); g.vang = r1(g.vang); });
  return R;
}
export const BC_ST = { duyet: 'Được duyệt', tuchoi: 'Không duyệt', khong: 'Không xin phép', cho: 'Chờ duyệt' };
export function bcPer(list) { const by = {}; list.forEach(x => { const o = by[x.ma] = by[x.ma] || { ten: x.ten, pb: x.pb, n: 0, p: 0, d: [] }; o.n++; o.p += x.phut; o.d.push(x); }); return Object.values(by).sort((a, b) => b.n - a.n || b.p - a.p); }
export async function bcBuild(db, cfg, demo, B, def, pbs, now) {
  const today = isoVN(now), K = bcKy(def.ky, today), snap = B.snap || {}, ct = new Set(def.ct || []);
  let staff = await bcStaff(db, demo, B.cty, snap.ctyAlt); if (pbs) staff = staff.filter(s => pbs.includes(s.pb));
  const inS = new Set(staff.map(s => s.maU)), muc = [], tt = [];
  const needCham = ['cc_dilam', 'cc_chua', 'cc_muon', 'cc_som', 'cc_nghi', 'cc_xm'].some(k => ct.has(k)), C = needCham ? await bcCham(db, cfg, staff, snap, K.tu, K.den, now) : null;
  if (ct.has('cc_dilam')) {
    muc.push({ id: 'cc_dilam', t: 'Tình hình đi làm', kpi: K.mot ? [['Phải đi làm', C.phai], ['Đã chấm công', C.co, 'ok'], [K.den === today ? 'Chưa chấm công' : 'Vắng không có đơn', C.vang, C.vang ? 'bad' : ''], ['Nghỉ có đơn', C.nghi]] : [['Lượt phải đi làm', C.phai], ['Có chấm công', C.co, 'ok'], ['Vắng không có đơn', C.vang, C.vang ? 'bad' : ''], ['Nghỉ có đơn', C.nghi]],
      bang: { cot: ['Phòng ban', K.mot ? 'Phải đi làm' : 'Lượt phải làm', 'Có chấm', 'Nghỉ có đơn', K.den === today && K.mot ? 'Chưa chấm' : 'Vắng', 'Đi muộn', 'Về sớm'], dong: Object.keys(C.pb).map(k => { const g = C.pb[k]; return [k, g.phai, g.co, g.nghi, g.vang, g.muon, g.som]; }) } });
    tt.push(K.mot ? C.co + '/' + C.phai + ' đã chấm công' + (C.vang ? ', ' + C.vang + (K.den === today ? ' chưa chấm' : ' vắng') : '') : C.co + '/' + C.phai + ' lượt có chấm công');
  }
  if (ct.has('cc_chua')) { muc.push({ id: 'cc_chua', t: K.den === today && K.mot ? 'Chưa chấm công' : 'Vắng không có đơn', kpi: [['Lượt', C.chua.length, C.chua.length ? 'bad' : 'ok']], bang: { cot: ['Họ và tên', 'Phòng ban', 'Ngày', 'Giờ vào ca'], dong: C.chua.map(x => [x.ten, x.pb, bcVn(x.ngay), x.vao]) }, trong: 'Không có ai.' }); }
  for (const [id, L, ten] of [['cc_muon', C && C.muon, 'Đi muộn'], ['cc_som', C && C.som, 'Về sớm']]) {
    if (!ct.has(id)) continue; const per = bcPer(L);
    muc.push({ id, t: ten, kpi: [['Lượt', L.length, L.length ? 'warn' : 'ok'], ['Tổng phút', L.reduce((a, x) => a + x.phut, 0)], ['Số người', per.length]],
      bang: K.mot ? { cot: ['Họ và tên', 'Phòng ban', 'Giờ chấm', 'Số phút', 'Đơn'], dong: L.map(x => [x.ten, x.pb, x.gio, x.phut, BC_ST[x.st]]) } : { cot: ['Họ và tên', 'Phòng ban', 'Số lượt', 'Tổng phút', 'Không xin phép'], dong: per.map(o => [o.ten, o.pb, o.n, o.p, o.d.filter(x => x.st === 'khong').length]) }, trong: 'Không có lượt nào.' });
    if (L.length) tt.push(L.length + ' lượt ' + ten.toLowerCase());
  }
  if (ct.has('cc_nghi')) { muc.push({ id: 'cc_nghi', t: 'Nghỉ có đơn', kpi: [['Lượt nghỉ', C.nghiL.length]], bang: { cot: ['Họ và tên', 'Phòng ban', 'Loại nghỉ', K.mot ? 'Đơn từ – đến' : 'Ngày'], dong: C.nghiL.map(x => [x.ten, x.pb, x.loai, K.mot ? bcVn(x.tu) + (x.den !== x.tu ? ' – ' + bcVn(x.den) : '') : bcVn(x.ngay)]) }, trong: 'Không ai nghỉ.' }); if (C.nghiL.length) tt.push(C.nghiL.length + ' nghỉ có đơn'); }
  if (ct.has('cc_xm')) { const all = C.muon.concat(C.som), n = all.length || 1, c = k => all.filter(x => x.st === k).length, pc = k => Math.round(c(k) * 1000 / n) / 10 + '%';
    muc.push({ id: 'cc_xm', t: 'Đi muộn, về sớm theo đơn', kpi: [['Được duyệt', pc('duyet'), 'ok'], ['Không duyệt', pc('tuchoi'), 'bad'], ['Không xin phép', pc('khong'), 'warn'], ['Chờ duyệt', pc('cho')]], bang: { cot: ['Phòng ban', 'Tổng lượt', 'Được duyệt', 'Không duyệt', 'Không xin phép', 'Chờ duyệt'], dong: Object.keys(C.pb).map(k => { const z = all.filter(x => (x.pb || '(Chưa có phòng ban)') === k), f = s => z.filter(x => x.st === s).length; return [k, z.length, f('duyet'), f('tuchoi'), f('khong'), f('cho')]; }).filter(r => r[1]) }, trong: 'Không có lượt đi muộn, về sớm.' }); }
  if (ct.has('don_cho')) {
    const d1 = (await db.prepare("SELECT d.ma, d.loai, d.tu, d.den, d.tao FROM don d WHERE d.trang_thai = 'Chờ duyệt' ORDER BY d.tao").all()).results.filter(x => inS.has(upMa(x.ma)));
    const d2 = (await db.prepare("SELECT ma, kieu, ngay, tao FROM xin_muon WHERE trang_thai = 'Chờ duyệt' ORDER BY tao").all()).results.filter(x => inS.has(upMa(x.ma))), nm = {}; staff.forEach(s => { nm[s.maU] = s; });
    const gN = m => nm[upMa(m)] || { ten: m, pb: '' };
    const L = d1.map(x => [gN(x.ma).ten, gN(x.ma).pb, x.loai || 'Nghỉ', bcVn(x.tu) + (x.den && x.den !== x.tu ? ' – ' + bcVn(x.den) : ''), x.tao]).concat(d2.map(x => [gN(x.ma).ten, gN(x.ma).pb, x.kieu === 'som' ? 'Xin về sớm' : 'Xin đi muộn', bcVn(x.ngay), x.tao])).sort((a, b) => a[4] - b[4]);
    muc.push({ id: 'don_cho', t: 'Đơn chờ duyệt', kpi: [['Đơn nghỉ', d1.length, d1.length ? 'warn' : 'ok'], ['Đơn đi muộn, về sớm', d2.length, d2.length ? 'warn' : 'ok']], bang: { cot: ['Họ và tên', 'Phòng ban', 'Loại đơn', 'Ngày', 'Gửi lúc'], dong: L.map(r => [r[0], r[1], r[2], r[3], (() => { const q = vnParts(r[4]); return q.d + '/' + q.m + ' ' + q.h + ':' + q.mi; })()]) }, trong: 'Không có đơn chờ duyệt.' });
    if (L.length) tt.push(L.length + ' đơn chờ duyệt');
  }
  if (ct.has('ns_bd')) {
    const nv = (snap.nv || []).filter(x => !pbs || pbs.includes(x.pb)), dang = nv.filter(x => (!x.vao || x.vao <= K.den) && (!x.nghi || x.nghi > K.den)), vao = nv.filter(x => x.vao && x.vao >= K.tu && x.vao <= K.den), nghi = nv.filter(x => x.nghi && x.nghi >= K.tu && x.nghi <= K.den);
    muc.push({ id: 'ns_bd', t: 'Biến động nhân sự', kpi: [['Đang làm việc', dang.length], ['Vào làm mới', vao.length, vao.length ? 'ok' : ''], ['Nghỉ việc', nghi.length, nghi.length ? 'warn' : '']], bang: { cot: ['Họ và tên', 'Phòng ban', 'Biến động', 'Ngày'], dong: vao.map(x => [x.ten, x.pb, 'Vào làm', bcVn(x.vao)]).concat(nghi.map(x => [x.ten, x.pb, 'Nghỉ việc', bcVn(x.nghi)])) }, trong: 'Không có người vào làm hay nghỉ việc trong kỳ.' });
  }
  // 16/11 13:55: chỉ tiêu theo góc nhìn quản trị
  if (ct.has('don_ky')) {
    const L = (await db.prepare('SELECT ma, loai, tu, den, so_ngay, trang_thai FROM don WHERE den >= ? AND tu <= ? ORDER BY tu').bind(K.tu, K.den).all()).results.filter(x => inS.has(upMa(x.ma))), nm = {}; staff.forEach(s => { nm[s.maU] = s; });
    const gN = m => nm[upMa(m)] || { ten: m, pb: '' };
    const c = t => L.filter(x => x.trang_thai === t).length, ng = L.filter(x => x.trang_thai === 'Đã duyệt').reduce((a, x) => a + (+x.so_ngay || 0), 0), byL = {}; L.forEach(x => { byL[x.loai || 'Nghỉ'] = (byL[x.loai || 'Nghỉ'] || 0) + 1; });
    muc.push({ id: 'don_ky', t: 'Đơn nghỉ trong kỳ', kpi: [['Số đơn', L.length], ['Ngày nghỉ đã duyệt', Math.round(ng * 10) / 10], ['Đã duyệt', c('Đã duyệt'), 'ok'], ['Từ chối', c('Từ chối')], ['Chờ duyệt', c('Chờ duyệt'), c('Chờ duyệt') ? 'warn' : '']].concat(Object.keys(byL).slice(0, 4).map(k => [k, byL[k]])), bang: { cot: ['Họ và tên', 'Phòng ban', 'Loại', 'Từ – đến', 'Số ngày', 'Trạng thái'], dong: L.map(x => [gN(x.ma).ten, gN(x.ma).pb, x.loai || '', bcVn(x.tu) + (x.den !== x.tu ? ' – ' + bcVn(x.den) : ''), x.so_ngay == null ? '' : x.so_ngay, x.trang_thai]) }, trong: 'Không có đơn nghỉ trong kỳ.' });
  }
  const SEC = snap.sec || {}, snapGhi = snap.at ? 'Số liệu tại lần đồng bộ phần mềm gần nhất (' + snap.at + ').' : '';
  for (const id of ['ns_cc', 'lg_quy', 'bh_t', 'td_tq', 'hn_td', 'dt_td', 'ts_tq']) {
    if (!ct.has(id)) continue; const S = SEC[id];
    if (!S) { muc.push({ id, t: id, kpi: [], trong: 'Chưa có số liệu – mở phần mềm quản trị để đồng bộ.' }); continue; }
    if (pbs && S.nhay) continue; // lương, BHXH: chỉ người nhận toàn công ty
    const parts = pbs ? pbs.map(p => S.pb && S.pb[p] ? { ...S.pb[p], t: S.pb[p].t + (pbs.length > 1 ? ' – ' + p : '') } : null).filter(Boolean) : [S['*']];
    parts.forEach(x => muc.push({ id, ...x, ghi: [x.ghi, snapGhi].filter(Boolean).join(' ') }));
  }
  const inPb = x => !pbs || pbs.includes(x.pb);
  if (ct.has('td_uv')) { const L = (snap.uv || []).filter(x => x.at >= K.tu && x.at <= K.den && inPb(x)), bySrc = {}; L.forEach(x => { bySrc[x.src || 'Khác'] = (bySrc[x.src || 'Khác'] || 0) + 1; });
    muc.push({ id: 'td_uv', t: 'Ứng viên mới trong kỳ', kpi: [['Hồ sơ mới', L.length, L.length ? 'ok' : '']].concat(Object.keys(bySrc).sort((a, b) => bySrc[b] - bySrc[a]).slice(0, 4).map(k => [k, bySrc[k]])), bang: { cot: ['Ngày nhận', 'Ứng viên', 'Vị trí', 'Phòng ban', 'Nguồn', 'Trạng thái'], dong: L.map(x => [bcVn(x.at), x.ten, x.vt, x.pb, x.src, x.st]) }, trong: 'Không có hồ sơ mới trong kỳ.', ghi: snapGhi }); if (L.length) tt.push(L.length + ' hồ sơ ứng viên mới'); }
  if (ct.has('td_pv')) { const den7 = addDaysIso(today, 7), L = (snap.pv || []).filter(x => x.ngay >= today && x.ngay <= den7 && inPb(x)).sort((a, b) => (a.ngay + a.gio).localeCompare(b.ngay + b.gio));
    muc.push({ id: 'td_pv', t: 'Lịch phỏng vấn 7 ngày tới', kpi: [['Buổi phỏng vấn', L.length]], bang: { cot: ['Ngày', 'Giờ', 'Ứng viên', 'Vị trí', 'Hình thức', 'Người phỏng vấn'], dong: L.map(x => [bcVn(x.ngay), x.gio, x.ten, x.vt, x.hthuc, x.nguoi]) }, trong: 'Không có lịch phỏng vấn.', ghi: snapGhi }); }
  if (ct.has('ts_pg')) { const L = (snap.pg || []).filter(x => x.ngay >= K.tu && x.ngay <= K.den && inPb(x));
    muc.push({ id: 'ts_pg', t: 'Bàn giao, thu hồi tài sản trong kỳ', kpi: [['Phiếu bàn giao', L.filter(x => x.loai === 'giao').length], ['Phiếu thu hồi', L.filter(x => x.loai === 'thu').length], ['Số tài sản', L.reduce((a, x) => a + (+x.n || 0), 0)]], bang: { cot: ['Ngày', 'Loại phiếu', 'Số phiếu', 'Người nhận / trả', 'Phòng ban', 'Số tài sản'], dong: L.map(x => [bcVn(x.ngay), x.loai === 'giao' ? 'Bàn giao' : 'Thu hồi', x.so, x.ten, x.pb, x.n]) }, trong: 'Không có phiếu trong kỳ.', ghi: snapGhi }); }
  if (ct.has('tb_doc') && !pbs) {
    const from = Date.UTC(+K.tu.slice(0, 4), +K.tu.slice(5, 7) - 1, +K.tu.slice(8, 10)) - VN, to = Date.UTC(+K.den.slice(0, 4), +K.den.slice(5, 7) - 1, +K.den.slice(8, 10)) - VN + 864e5;
    const L = (await db.prepare("SELECT t.id, t.tieu_de, t.loai, t.popup, t.n, t.at, (SELECT COUNT(*) FROM tb_doc d WHERE d.id = t.id AND d.doc_at IS NOT NULL) AS doc FROM tb t WHERE t.cty = ? AND t.loai != 'bc' AND t.at >= ? AND t.at < ? ORDER BY t.at DESC LIMIT 100").bind(B.cty, from, to).all()).results;
    const n = L.reduce((a, x) => a + (x.n || 0), 0), d = L.reduce((a, x) => a + (x.doc || 0), 0);
    muc.push({ id: 'tb_doc', t: 'Thông báo đã gửi trong kỳ', kpi: [['Thông báo', L.length], ['Lượt nhận', n], ['Tỷ lệ đã đọc', n ? Math.round(d * 100 / n) + '%' : '–', n && d / n < 0.7 ? 'warn' : 'ok']], bang: { cot: ['Gửi lúc', 'Tiêu đề', 'Loại', 'Người nhận', 'Đã đọc'], dong: L.map(x => { const q = vnParts(x.at); return [q.d + '/' + q.m + ' ' + q.h + ':' + q.mi, x.tieu_de, x.loai === 'vb' || x.loai === 'tbf' ? 'Tài liệu' : 'Thông báo', x.n || 0, (x.doc || 0) + (x.n ? ' (' + Math.round((x.doc || 0) * 100 / x.n) + '%)' : '')]; }) }, trong: 'Chưa gửi thông báo nào trong kỳ.' });
  }
  const vk = [...ct].filter(k => k.startsWith('vc:')).map(k => k.slice(3));
  if (vk.length) {
    const L = (snap.viec || []).filter(a => vk.includes(a.kind) && (!pbs || !a.dept || pbs.includes(a.dept))), cnt = {}; L.forEach(a => { cnt[a.kind] = (cnt[a.kind] || 0) + 1; });
    muc.push({ id: 'viec', t: 'Nhân sự, tài sản đến hạn', kpi: vk.map(k => [(snap.kinds || {})[k] || k, cnt[k] || 0, cnt[k] ? 'warn' : 'ok']), bang: { cot: ['Loại việc', 'Họ và tên', 'Phòng ban', 'Nội dung'], dong: L.map(a => [(snap.kinds || {})[a.kind] || a.kind, a.name || '', a.dept || '', a.title + (a.detail ? ' – ' + a.detail : '')]) }, trong: 'Không có việc nào đến hạn.', ghi: snap.at ? 'Theo Việc cần xử lý của phần mềm, cập nhật lúc ' + snap.at + '.' : '' });
    if (L.length) tt.push(L.length + ' việc đến hạn');
  }
  return { ten: def.ten, cty: B.cty, ky: K, at: now, pv: pbs ? 'Phòng ban: ' + pbs.join(', ') : 'Toàn công ty', muc, tom: tt.join(', ') || 'Không có gì cần lưu ý.', ghi: C ? 'Số liệu chấm công tính theo lượt chấm trên máy chủ lúc ' + (() => { const q = vnParts(now); return q.h + ':' + q.mi + ' ' + q.d + '/' + q.m; })() + '; số chính thức xem ở Tổng hợp công.' : '' };
}
export async function bcSend(db, cfg, demo, origin, B, def, now, ky) {
  const groups = {}; (def.nhan || []).forEach(r => { if (!r || !r.ma) return; const k = r.pbs && r.pbs.length ? r.pbs.slice().sort().join('|') : '*'; (groups[k] = groups[k] || []).push(r.ma); });
  let n = 0; const st = [], pushes = [];
  for (const k of Object.keys(groups)) {
    const mas = [...new Set(groups[k])], R = await bcBuild(db, cfg, demo, B, def, k === '*' ? null : k.split('|'), now), rid = 'bc' + now.toString(36) + randHex(3), tid = 'tb' + now.toString(36) + randHex(4);
    const td = def.ten + ' – ' + R.ky.ten;
    st.push(db.prepare('INSERT INTO bc_nd (id, cty, du_lieu, at) VALUES (?, ?, ?, ?)').bind(rid, B.cty, JSON.stringify(R), now));
    st.push(db.prepare("INSERT INTO tb (id, cty, tieu_de, noi_dung, anh, popup, den, loai, ref, nguoi, n, at) VALUES (?, ?, ?, ?, NULL, 0, ?, 'bc', ?, 'Báo cáo tự động', ?, ?)").bind(tid, B.cty, td, R.tom + (R.pv !== 'Toàn công ty' ? ' (' + R.pv + ')' : ''), JSON.stringify({ ma: mas }), rid, mas.length, now));
    pushes.push(() => pushTo(db, cfg, origin, mas, { t: td, b: R.tom.slice(0, 140), u: '/?tb=' + tid, tag: tid })); n += mas.length;
  }
  st.push(db.prepare('INSERT INTO bc_gui (id, ky, cty, at, n) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id, ky) DO UPDATE SET at = excluded.at, n = excluded.n').bind(def.id, ky, B.cty, now, n));
  for (let i = 0; i < st.length; i += 40) await db.batch(st.slice(i, i + 40));
  for (const f of pushes) await f();
  return n;
}
export function bcDue(def, now) {
  if (!def || !def.bat || !def.gio || !(def.nhan || []).length) return null;
  const q = vnParts(now), today = q.y + '-' + q.m + '-' + q.d, dw = isoDowW(today), mi = +q.h * 60 + +q.mi, gi = hm2min(def.gio); if (gi === null || mi < gi || mi - gi > 180) return null;
  if (def.ts === 'tuan') return dw === +def.thu1 ? today : null;
  if (def.ts === 'thang') { const last = addDaysIso(today, 1).slice(8, 10) === '01'; return (+def.ngay === 0 ? last : +q.d === +def.ngay) ? today : null; }
  return (Array.isArray(def.thu) && def.thu.length ? def.thu.includes(dw) : true) ? today : null;
}
export async function bcCron(env) {
  const db = env.DB; await ensureSchema(db); const cfg = await getCfg(db), demo = env.DEMO === '1' || cfg.demo_host === '1', now = Date.now(), origin = cfg.origin || '';
  if (demo) await loadDemoData(env);
  if (!demo) await tbDon(db, cfg, now, env).catch(e => console.error('tbDon', e));
  for (const r of (await db.prepare('SELECT cty, du_lieu FROM bc').all()).results) {
    let B; try { B = JSON.parse(r.du_lieu); } catch (e) { continue; } B.cty = r.cty;
    for (const def of B.ds || []) { const ky = bcDue(def, now); if (!ky) continue; if (await db.prepare('SELECT 1 FROM bc_gui WHERE id = ? AND ky = ?').bind(def.id, ky).first()) continue;
      try { await bcSend(db, cfg, demo, origin, B, def, now, ky); } catch (e) { console.error('bc', def.id, e); } }
  }
  await larkCron(db, cfg, demo, origin, now).catch(e => console.error('larkCron', e));
  await zaloCron(env, db, cfg, demo, now).catch(e => console.error('zaloCron', e));
  await db.prepare('DELETE FROM bc_nd WHERE at < ?').bind(now - (demo ? 14 : 180) * 864e5).run();
  const tcDays = Number(cfg.tu_choi_giu_ngay);
  const tcKeep = Number.isFinite(tcDays) && tcDays >= 0 ? tcDays : 60;
  if (tcKeep > 0) await db.prepare('DELETE FROM tu_choi WHERE t < ?').bind(now - (demo ? 14 : tcKeep) * 864e5).run();
}
export const LARK_DEF = {
  bat: false,
  gio: '09:00',
  pbs: ['Khổi Marketing - Alpha', 'TMĐT Alpha'],
  mien: [],
  tol: 0,
  hien_co_phep: true,
  hien_chua_cham: true,
  hien_nghi: true,
  gui_khi_du: true,
  hien_chuoi: true,
  tieu_de: '☀️ Bản tin 9h ngày {ngay} – TMĐT & MKT',
  cau_chao: [
    'Chào buổi sáng anh em! Cà phê đã pha, điểm danh nhẹ đầu ngày nhé.',
    'Good morning team! Ngày mới năng lượng, xem ai mở bát sáng nay nào.',
    'Bản tin sáng 9h xin phép lên sóng!'
  ].join('\n'),
  cau_muon: '• **{ten}** – muộn **{phut}p** ({gio})',
  cau_du: [
    '🎉 Chấn động! 100% chiến binh hôm nay có mặt đúng giờ. Trời sắp mưa hay mọi người vừa trúng số vậy?',
    '🏆 Tuyệt đối điện ảnh! Cả team hôm nay không một bóng dáng đi muộn. Duy trì phong độ nhé cả nhà!'
  ].join('\n'),
  cau_cuoi: '💌 *Anh chị chú ý kỷ luật giờ giấc nhé, mãi yêu!*'
};
export const LARK_OLD_CHAO = [
  'Chào buổi sáng các chiến binh! Cà phê đã pha, KPI đang đợi, cùng điểm danh nhẹ đầu ngày nhé.',
  'Good morning team! Một ngày mới tràn đầy năng lượng, xem ai là người mở bát sáng nay nào.',
  'Bản tin sáng 9h xin phép lên sóng! Chúc cả nhà hôm nay chạy số mượt như sunsilk.'
].join('\n');
export function larkGetCfg(cfg) {
  let raw = {};
  try { raw = cfg && cfg.lark_cfg ? JSON.parse(cfg.lark_cfg) : {}; } catch (e) { raw = {}; }
  if (raw.cau_chao === LARK_OLD_CHAO) delete raw.cau_chao;
  return {
    ...LARK_DEF,
    ...raw,
    pbs: Array.isArray(raw.pbs) ? raw.pbs : LARK_DEF.pbs,
    mien: Array.isArray(raw.mien) ? raw.mien : []
  };
}
export function larkPubCfg(cfg) {
  const L = larkGetCfg(cfg);
  const w = String(L.webhook || ''), s = String(L.secret || '');
  return {
    bat: !!L.bat,
    has_webhook: !!w,
    webhook_mask: w ? (w.length > 36 ? w.slice(0, 32) + '…' + w.slice(-6) : '••••' + w.slice(-4)) : '',
    has_secret: !!s,
    gio: L.gio || '09:00',
    pbs: L.pbs,
    mien: L.mien,
    tol: Number(L.tol) || 0,
    hien_co_phep: L.hien_co_phep !== false,
    hien_chua_cham: L.hien_chua_cham !== false,
    hien_nghi: L.hien_nghi !== false,
    gui_khi_du: L.gui_khi_du !== false,
    hien_chuoi: L.hien_chuoi !== false,
    tieu_de: L.tieu_de || LARK_DEF.tieu_de,
    cau_chao: L.cau_chao || LARK_DEF.cau_chao,
    cau_muon: L.cau_muon || LARK_DEF.cau_muon,
    cau_du: L.cau_du || LARK_DEF.cau_du,
    cau_cuoi: L.cau_cuoi !== undefined ? L.cau_cuoi : LARK_DEF.cau_cuoi
  };
}
export async function larkSign(secret, tsSec) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(tsSec + '\n' + secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new Uint8Array(0));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}
export function larkPick(text, seed, vars) {
  const lines = String(text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  let tpl = lines.length ? lines[Math.abs(seed) % lines.length] : '';
  if (vars) {
    Object.keys(vars).forEach(k => { tpl = tpl.split('{' + k + '}').join(String(vars[k] == null ? '' : vars[k])); });
  }
  return tpl;
}
export async function larkLateStreaks(db, cfg, lateStaff, tol, today) {
  const streaks = {};
  if (!lateStaff.length) return streaks;
  const fromIso = addDaysIso(today, -14), toIso = addDaysIso(today, -1);
  const from = Date.UTC(+fromIso.slice(0, 4), +fromIso.slice(5, 7) - 1, +fromIso.slice(8, 10)) - VN;
  const to = Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10)) - VN;
  const P = {}; (await punchesBetween(db, from, to)).filter(x => !x.huy).forEach(x => { const k = x.ma + '|' + isoVN(x.t); (P[k] = P[k] || []).push(x.t); });
  const don = (await db.prepare("SELECT ma, tu, den, buoi FROM don WHERE den >= ? AND tu <= ? AND trang_thai = 'Đã duyệt'").bind(fromIso, toIso).all()).results;
  const xm = (await db.prepare("SELECT ma, ngay, trang_thai FROM xin_muon WHERE ngay >= ? AND ngay <= ? AND kieu = 'muon'").bind(fromIso, toIso).all()).results;
  for (const s of lateStaff) {
    let streak = 1;
    const le = new Set(((s.HS && s.HS.le) || []).map(x => x.d));
    for (let d = toIso; d >= fromIso; d = addDaysIso(d, -1)) {
      if (le.has(d)) continue;
      const ca = await caNgay(db, cfg, s.HS, s.ma, d);
      if (!ca || !ca.vao) continue;
      const ps = (P[s.ma + '|' + d] || []).sort((a, b) => a - b);
      const dn = don.find(x => x.ma === s.ma && x.tu <= d && d <= x.den);
      if (dn && (dn.buoi === 'S' || !ps.length)) continue;
      if (!ps.length) break;
      const q0 = vnParts(ps[0]), first = +q0.h * 60 + +q0.mi, vi = hm2min(ca.vao), late = vi === null ? 0 : first - vi;
      if (late <= tol || late > 180) break;
      const x = xm.find(z => z.ma === s.ma && z.ngay === d);
      if (x && x.trang_thai === 'Đã duyệt') break;
      streak++;
    }
    streaks[s.ma] = streak;
  }
  return streaks;
}
// Cảnh báo đi muộn cho nhân sự ngay sau khi chấm vào ca: > 3 buổi/tháng (mềm) và cảnh báo ĐỎ từ mốc 5 buổi, mỗi 2 buổi (5, 7, 9...)
export async function checkLateWarning(db, cfg, ma, punchT, now, demo) {
  try {
    const today = isoVN(now), punchDay = isoVN(punchT);
    if (punchDay !== today) return null;
    const L = larkGetCfg(cfg);
    if (Array.isArray(L.mien) && L.mien.includes(ma)) return null;
    const tol = Math.max(0, Number(L.tol) || 0);
    const HS = await hsOf(db, ma, demo);
    const le = new Set(((HS && HS.le) || []).map(x => x.d));
    if (le.has(today)) return null;
    const caToday = await caNgay(db, cfg, HS, ma, today);
    const viToday = caToday && caToday.vao ? hm2min(caToday.vao) : null;
    if (viToday === null) return null;

    const ym = today.slice(0, 7), monthStartIso = ym + '-01';
    const from = Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1) - VN;
    const to = Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1, +today.slice(8, 10)) - VN + 864e5;
    const punches = (await punchesBetween(db, from, to, ma)).filter(x => !x.huy);
    const byDay = {};
    for (const p of punches) {
      const d = isoVN(p.t);
      if (!byDay[d] || p.t < byDay[d]) byDay[d] = p.t;
    }
    const todayFirst = byDay[today];
    if (!todayFirst || Math.abs(todayFirst - punchT) > 1000) return null;

    const qToday = vnParts(todayFirst), lateToday = (+qToday.h * 60 + +qToday.mi) - viToday;
    if (lateToday <= tol) return null;

    const xmRows = (await db.prepare("SELECT ngay, trang_thai FROM xin_muon WHERE ma = ? AND kieu = 'muon' AND ngay >= ? AND ngay <= ? AND trang_thai IN ('Đã duyệt','Chờ duyệt')").bind(ma, monthStartIso, today).all()).results || [];
    const xmDays = new Set(xmRows.map(x => x.ngay));
    if (xmDays.has(today)) return null;

    const donRows = (await db.prepare("SELECT tu, den, buoi FROM don WHERE ma = ? AND trang_thai = 'Đã duyệt' AND den >= ? AND tu <= ?").bind(ma, monthStartIso, today).all()).results || [];
    const hasMorningLeave = d => donRows.some(x => x.tu <= d && d <= x.den && (!x.buoi || x.buoi === 'S'));
    if (hasMorningLeave(today)) return null;

    let count = 0, totalPhut = 0;
    for (const d of Object.keys(byDay).sort()) {
      if (d > today || le.has(d) || xmDays.has(d) || hasMorningLeave(d)) continue;
      const caD = d === today ? caToday : await caNgay(db, cfg, HS, ma, d);
      const viD = caD && caD.vao ? hm2min(caD.vao) : null;
      if (viD === null) continue;
      const qD = vnParts(byDay[d]), lateD = (+qD.h * 60 + +qD.mi) - viD;
      if (lateD > tol) { count++; totalPhut += lateD; }
    }
    if (count <= 3) return null;

    const gio = qToday.h + ':' + qToday.mi;
    const isRed = count >= 5 && (count - 5) % 2 === 0;
    return {
      level: isRed ? 'red' : 'warn',
      count,
      late: lateToday,
      total_phut: totalPhut,
      gio,
      title: isRed ? 'Cảnh báo đi muộn' : 'Lưu ý giờ vào ca',
      message: isRed
        ? 'Thật không thể tin được, bạn đã đi muộn ' + count + ' lần trong tháng. Chú ý nhé.'
        : 'Hôm nay bạn vào ca muộn ' + lateToday + ' phút (' + gio + '). Tháng ' + today.slice(5, 7) + ' bạn đã đi muộn ' + count + ' buổi (vượt mức 3 buổi/tháng) – chú ý sắp xếp thời gian nhé.'
    };
  } catch (e) { return null; }
}
export function larkBuildCard(L, C, today, origin, isTest, streaks) {
  const ngayVn = bcVn(today);
  const daySeed = Number(today.replace(/-/g, '')) || 1;
  const title = larkPick(L.tieu_de || LARK_DEF.tieu_de, 0, { ngay: ngayVn }) + (isTest ? ' [Gửi thử]' : '');
  const chao = larkPick(L.cau_chao || LARK_DEF.cau_chao, daySeed, { ngay: ngayVn });
  const muonKhongPhep = C.muon.filter(x => x.st !== 'duyet');
  const muonCoPhep = C.muon.filter(x => x.st === 'duyet');
  const dungGio = Math.max(0, C.co - C.muon.length);
  const headerColor = muonKhongPhep.length >= 3 ? 'red' : (muonKhongPhep.length > 0 || C.chua.length > 0) ? 'orange' : 'green';
  const elements = [];
  if (chao) elements.push({ tag: 'div', text: { tag: 'lark_md', content: chao } });
  elements.push({
    tag: 'div',
    text: {
      tag: 'lark_md',
      content: `📊 **Tình hình điểm danh:** Có ca **${C.phai}** · Đúng giờ **${dungGio}** · Đi muộn **${C.muon.length}** · Nghỉ có đơn **${C.nghi}** · Chưa chấm **${C.chua.length}**`
    }
  });
  if (C.phai === 0 && C.nghi === 0 && isTest) {
    elements.push({ tag: 'div', text: { tag: 'lark_md', content: 'ℹ️ *Lưu ý khi gửi thử: Hôm nay chưa có ca làm việc nào được ghi nhận cho nhóm phòng ban đã chọn (hoặc là ngày nghỉ theo lịch công ty).*'} });
  } else if (muonKhongPhep.length) {
    const lines = muonKhongPhep.map((x, idx) => {
      let line = larkPick(L.cau_muon || LARK_DEF.cau_muon, daySeed + idx, { ten: x.ten, pb: x.pb, phut: x.phut, gio: x.gio });
      const st = L.hien_chuoi !== false && streaks ? (streaks[x.ma] || 1) : 1;
      if (st === 2) line += ' · 🔥 **Cú đúp đi muộn (2 ngày)**';
      else if (st === 3) line += ' · 🚨 **Hattrick đi muộn (3 ngày)**';
      else if (st > 3) line += ` · 🚨 **Chuỗi ${st} ngày đi muộn liên tiếp**`;
      return line;
    });
    elements.push({ tag: 'hr' });
    elements.push({ tag: 'div', text: { tag: 'lark_md', content: `🚨 **BẢNG VÀNG "ĐÓNG HỌ" ĐI MUỘN:**\n` + lines.join('\n') } });
  } else if (C.phai > 0) {
    elements.push({ tag: 'hr' });
    elements.push({ tag: 'div', text: { tag: 'lark_md', content: larkPick(L.cau_du || LARK_DEF.cau_du, daySeed, { ngay: ngayVn }) } });
  }
  if (L.hien_co_phep && muonCoPhep.length) {
    elements.push({ tag: 'div', text: { tag: 'lark_md', content: `📝 **Đi muộn có phép (${muonCoPhep.length}):** ` + muonCoPhep.map(x => `**${x.ten}** (${x.phut}p)`).join(', ') } });
  }
  if (L.hien_chua_cham && C.chua.length) {
    elements.push({ tag: 'div', text: { tag: 'lark_md', content: `👀 **Chưa chấm công (${C.chua.length}):** ` + C.chua.map(x => x.ten).join(', ') } });
  }
  if (L.hien_nghi && C.nghiL.length) {
    elements.push({ tag: 'div', text: { tag: 'lark_md', content: `🏖️ **Nghỉ có đơn (${C.nghiL.length}):** ` + C.nghiL.map(x => `${x.ten} (${x.loai})`).join(', ') } });
  }
  const cuoi = String(L.cau_cuoi !== undefined ? L.cau_cuoi : LARK_DEF.cau_cuoi).trim();
  if (cuoi) {
    elements.push({ tag: 'div', text: { tag: 'lark_md', content: cuoi } });
  }
  if (origin) {
    elements.push({
      tag: 'action',
      actions: [{ tag: 'button', text: { tag: 'plain_text', content: '📱 Mở app Chấm công / Giải trình' }, type: 'primary', url: origin }]
    });
  }
  return { config: { wide_screen_mode: true }, header: { template: headerColor, title: { tag: 'plain_text', content: title } }, elements };
}
export async function larkSendMorning(db, cfg, demo, origin, now, opts) {
  const L = larkGetCfg(cfg);
  if (!L.webhook) return { ok: false, loi: 'Chưa nhập Webhook URL của Lark Bot.' };
  const today = isoVN(now);
  const pbs = (L.pbs || []).map(x => String(x || '').trim()).filter(Boolean);
  let staff = await bcStaff(db, demo, '');
  if (pbs.length) {
    const pbSet = new Set(pbs.map(x => x.toLowerCase()));
    staff = staff.filter(s => pbSet.has(String(s.pb || '').trim().toLowerCase()));
  }
  const mienSet = new Set((L.mien || []).map(x => String(x || '').trim().toUpperCase()).filter(Boolean));
  if (mienSet.size) staff = staff.filter(s => !mienSet.has(String(s.ma || '').trim().toUpperCase()));
  if (!staff.length && !opts?.isTest) return { ok: true, skip: 'no_staff' };
  const C = await bcCham(db, cfg, staff, { tol: Number(L.tol) || 0 }, today, today, now);
  if (C.phai === 0 && C.nghi === 0 && !opts?.isTest) return { ok: true, skip: 'off_day' };
  const muonKhongPhep = C.muon.filter(x => x.st !== 'duyet');
  if (!L.gui_khi_du && muonKhongPhep.length === 0 && C.chua.length === 0 && !opts?.isTest) return { ok: true, skip: 'all_on_time' };
  let streaks = {};
  if (L.hien_chuoi !== false && muonKhongPhep.length) {
    const lateMas = new Set(muonKhongPhep.map(x => x.ma));
    streaks = await larkLateStreaks(db, cfg, staff.filter(s => lateMas.has(s.ma)), Number(L.tol) || 0, today);
  }
  const payload = { msg_type: 'interactive', card: larkBuildCard(L, C, today, origin, !!opts?.isTest, streaks) };
  if (L.secret) {
    const ts = String(Math.floor(now / 1000));
    payload.timestamp = ts;
    payload.sign = await larkSign(L.secret, ts);
  }
  let res, j = {};
  try {
    res = await fetch(L.webhook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) });
    j = await res.json().catch(() => ({}));
  } catch (e) {
    return { ok: false, loi: 'Không kết nối được tới Lark Webhook.' };
  }
  if (!res.ok || (j.code !== undefined && j.code !== 0) || (j.StatusCode !== undefined && j.StatusCode !== 0)) {
    return { ok: false, loi: 'Lark từ chối: ' + String(j.msg || j.StatusMessage || ('HTTP ' + res.status)).slice(0, 200) };
  }
  return { ok: true, phai: C.phai, muon: C.muon.length, chua: C.chua.length, nghi: C.nghi };
}
// ===== Zalo Bot: bản tin chấm công gửi vào nhiều nhóm Zalo (nội dung riêng, tùy biến sau) =====
export function zaloBuildText(Z, C, today, isTest, streaks) {
  const ngayVn = bcVn(today), daySeed = Number(today.replace(/-/g, '')) || 1;
  const muonKP = C.muon.filter(x => x.st !== 'duyet'), muonCP = C.muon.filter(x => x.st === 'duyet');
  const dungGio = Math.max(0, C.co - C.muon.length);
  const out = [larkPick(Z.tieu_de, 0, { ngay: ngayVn }) + (isTest ? ' [Gửi thử]' : '')];
  const chao = larkPick(Z.cau_chao, daySeed, { ngay: ngayVn }); if (chao) out.push('', chao);
  out.push('', '📊 Có ca: ' + C.phai + ' · Đúng giờ: ' + dungGio + ' · Đi muộn: ' + C.muon.length + ' · Nghỉ có đơn: ' + C.nghi + ' · Chưa chấm: ' + C.chua.length);
  if (C.phai === 0 && C.nghi === 0 && isTest) out.push('', 'ℹ️ Gửi thử: hôm nay chưa có ca làm việc nào cho nhóm phòng ban đã chọn (hoặc là ngày nghỉ theo lịch).');
  else if (muonKP.length) {
    out.push('', '🚨 DANH SÁCH ĐI MUỘN:');
    muonKP.forEach((x, i) => {
      let line = larkPick(Z.cau_muon, daySeed + i, { ten: x.ten, pb: x.pb, phut: x.phut, gio: x.gio });
      const st = Z.hien_chuoi !== false && streaks ? (streaks[x.ma] || 1) : 1;
      if (st === 2) line += ' · 🔥 Cú đúp đi muộn (2 ngày)';
      else if (st === 3) line += ' · 🚨 Hattrick đi muộn (3 ngày)';
      else if (st > 3) line += ' · 🚨 Chuỗi ' + st + ' ngày đi muộn liên tiếp';
      out.push(line);
    });
  } else if (C.phai > 0) out.push('', larkPick(Z.cau_du, daySeed, { ngay: ngayVn }));
  if (Z.hien_co_phep && muonCP.length) out.push('', '📝 Đi muộn có phép (' + muonCP.length + '): ' + muonCP.map(x => x.ten + ' (' + x.phut + 'p)').join(', '));
  if (Z.hien_chua_cham && C.chua.length) out.push('', '👀 Chưa chấm công (' + C.chua.length + '): ' + C.chua.map(x => x.ten).join(', '));
  if (Z.hien_nghi && C.nghiL.length) out.push('', '🏖️ Nghỉ có đơn (' + C.nghiL.length + '): ' + C.nghiL.map(x => x.ten + ' (' + x.loai + ')').join(', '));
  const cuoi = String(Z.cau_cuoi || '').trim(); if (cuoi) out.push('', cuoi);
  return out.join('\n');
}
// Gửi bản tin cho ĐÚNG MỘT nhóm theo cấu hình riêng của nhóm đó (G).
export async function zaloSendMorning(env, db, cfg, demo, now, G, opts) {
  if (!env.ZALO_BOT_TOKEN) return { ok: false, loi: 'Chưa đặt secret ZALO_BOT_TOKEN cho Worker.' };
  if (!G || !G.id) return { ok: false, loi: 'Nhóm chưa có chat_id.' };
  const today = isoVN(now);
  const pbSet = new Set(G.pbs.map(x => String(x || '').trim().toLowerCase()).filter(Boolean));
  const mienSet = new Set(G.mien.map(x => String(x || '').trim().toUpperCase()).filter(Boolean));
  let staff = await bcStaff(db, demo, '');
  if (pbSet.size) staff = staff.filter(s => pbSet.has(String(s.pb || '').trim().toLowerCase()));
  if (mienSet.size) staff = staff.filter(s => !mienSet.has(String(s.ma || '').trim().toUpperCase()));
  if (!staff.length && !opts?.isTest) return { ok: true, skip: 'no_staff' };
  const C = await bcCham(db, cfg, staff, { tol: Number(G.tol) || 0 }, today, today, now);
  if (C.phai === 0 && C.nghi === 0 && !opts?.isTest) return { ok: true, skip: 'off_day' };
  const muonKP = C.muon.filter(x => x.st !== 'duyet');
  if (!G.gui_khi_du && muonKP.length === 0 && C.chua.length === 0 && !opts?.isTest) return { ok: true, skip: 'all_on_time' };
  let streaks = {};
  if (G.hien_chuoi !== false && muonKP.length) {
    const lateMas = new Set(muonKP.map(x => x.ma));
    streaks = await larkLateStreaks(db, cfg, staff.filter(s => lateMas.has(s.ma)), Number(G.tol) || 0, today);
  }
  const rs = await zaloBroadcast(env.ZALO_BOT_TOKEN, [G], zaloBuildText(G, C, today, !!opts?.isTest, streaks));
  if (!rs[0].ok) return { ok: false, loi: rs[0].loi || 'Gửi thất bại.' };
  return { ok: true, phai: C.phai, muon: C.muon.length, chua: C.chua.length, nghi: C.nghi };
}
export async function zaloCron(env, db, cfg, demo, now) {
  if (!env.ZALO_BOT_TOKEN) return;
  await db.prepare("DELETE FROM bc_gui WHERE id LIKE 'zq:%' AND at < ?").bind(now - 2 * 864e5).run().catch(() => { });
  const q = vnParts(now), today = q.y + '-' + q.m + '-' + q.d, mi = +q.h * 60 + +q.mi;
  for (const G of zaloGetCfg(cfg).groups) {
    try {
      if (!G.bat) continue;
      const gi = hm2min(G.gio || '09:00');
      if (gi === null || mi < gi || mi - gi > 180) continue;
      const key = 'zalo:' + G.id;
      if (await db.prepare('SELECT 1 FROM bc_gui WHERE id = ? AND ky = ?').bind(key, today).first()) continue;
      const rs = await zaloSendMorning(env, db, cfg, demo, now, G, { isTest: false });
      if (rs.ok && !rs.skip) await db.prepare('INSERT INTO bc_gui (id, ky, cty, at, n) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id, ky) DO UPDATE SET at = excluded.at, n = excluded.n').bind(key, today, cfg.ten_cty || 'Alpha Books', now, rs.phai || 0).run();
    } catch (e) { console.error('zaloCron', G.id, e); }
  }
}
export async function larkCron(db, cfg, demo, origin, now) {
  const L = larkGetCfg(cfg);
  if (!L.bat || !L.webhook) return;
  const q = vnParts(now), today = q.y + '-' + q.m + '-' + q.d, mi = +q.h * 60 + +q.mi, gi = hm2min(L.gio || '09:00');
  if (gi === null || mi < gi || mi - gi > 180) return;
  if (await db.prepare('SELECT 1 FROM bc_gui WHERE id = ? AND ky = ?').bind('lark_9h', today).first()) return;
  const rs = await larkSendMorning(db, cfg, demo, origin, now, { isTest: false });
  if (rs.ok && !rs.skip) {
    await db.prepare('INSERT INTO bc_gui (id, ky, cty, at, n) VALUES (?, ?, ?, ?, ?) ON CONFLICT(id, ky) DO UPDATE SET at = excluded.at, n = excluded.n').bind('lark_9h', today, cfg.ten_cty || 'Alpha Books', now, rs.phai || 0).run();
  }
}
export async function bcApi(r, db, cfg, body, url, req, now, demo, jc, ctyOk) {
  if (r === 'bc' && req.method === 'POST') {
    const cty = String(body.cty || '').slice(0, 160); if (!ctyOk(cty)) return jc({ ok: false, loi: 'Công ty không hợp lệ' }, 400);
    const js = JSON.stringify({ ds: (Array.isArray(body.ds) ? body.ds : []).slice(0, 30), snap: body.snap || {} }); if (js.length > 900000) return jc({ ok: false, loi: 'Dữ liệu báo cáo quá lớn' }, 413);
    await db.prepare('INSERT INTO bc (cty, du_lieu, at) VALUES (?, ?, ?) ON CONFLICT(cty) DO UPDATE SET du_lieu = excluded.du_lieu, at = excluded.at').bind(cty, js, now).run();
    if (cfg.origin !== url.origin) await setCfg(db, { origin: url.origin }); // cron không có địa chỉ trang – lưu lại để gửi thông báo đẩy mở đúng app
    return jc({ ok: true });
  }
  if (r === 'bc-xem' && req.method === 'POST') { const cty = String(body.cty || ''); if (!ctyOk(cty)) return jc({ ok: false, loi: 'Công ty không hợp lệ' }, 400); const row = await db.prepare('SELECT du_lieu FROM bc WHERE cty = ?').bind(cty).first(); let B = {}; try { B = JSON.parse(row ? row.du_lieu : '{}'); } catch (e) { } B.cty = cty; if (body.snap) B.snap = body.snap;
    return jc({ ok: true, bc: await bcBuild(db, cfg, demo, B, body.def || {}, Array.isArray(body.pbs) && body.pbs.length ? body.pbs : null, now) }); }
  if (r === 'bc-gui' && req.method === 'POST') { const cty = String(body.cty || ''); if (!ctyOk(cty)) return jc({ ok: false, loi: 'Công ty không hợp lệ' }, 400); const row = await db.prepare('SELECT du_lieu FROM bc WHERE cty = ?').bind(cty).first(); if (!row) return jc({ ok: false, loi: 'Chưa có báo cáo trên máy chủ – lưu lại rồi thử.' }, 404);
    const B = JSON.parse(row.du_lieu); B.cty = cty; const def = (B.ds || []).find(x => x.id === body.id); if (!def) return jc({ ok: false, loi: 'Không tìm thấy báo cáo' }, 404); if (!(def.nhan || []).length) return jc({ ok: false, loi: 'Báo cáo chưa có người nhận' }, 400);
    if (cfg.origin !== url.origin) await setCfg(db, { origin: url.origin });
    return jc({ ok: true, n: await bcSend(db, cfg, demo, url.origin, B, def, now, 'tay-' + now) }); }
  if (r === 'bc-log') { const cty = String(url.searchParams.get('cty') || ''); return jc({ ok: true, list: (await db.prepare('SELECT id, ky, at, n FROM bc_gui WHERE cty = ? ORDER BY at DESC LIMIT 200').bind(cty).all()).results }); }
  return null;
}
export const zaloHits = new Map();
// Trả lời câu hỏi @mention trong nhóm Zalo (chỉ nhóm đã bật "Trợ lý hỏi đáp")
export async function zaloAnswer(env, db, m) {
  const now = Date.now(), cfg = await getCfg(db);
  const G = zaloGetCfg(cfg).groups.find(g => g.id === m.chatId);
  if (!G || !G.ai_bat || !env.ZALO_BOT_TOKEN) return;
  if (m.mid) { // Zalo có thể gọi lại webhook → chỉ xử lý mỗi tin một lần
    const r = await db.prepare("INSERT INTO bc_gui (id, ky, cty, at, n) VALUES (?, 'q', '', ?, 0) ON CONFLICT(id, ky) DO NOTHING").bind('zq:' + m.mid, now).run();
    if (!Number((r.meta && r.meta.changes) || 0)) return;
  }
  const arr = (zaloHits.get(m.chatId) || []).filter(t => now - t < 600000);
  if (arr.length >= 30) { zaloHits.set(m.chatId, arr); return zaloSendText(env.ZALO_BOT_TOKEN, G.id, '⏳ Hỏi hơi nhiều trong thời gian ngắn, anh/chị thử lại sau vài phút nhé.'); }
  arr.push(now); zaloHits.set(m.chatId, arr);
  let bot = cfg.zalo_botname || '';
  if (!bot) { bot = await zaloGetMe(env.ZALO_BOT_TOKEN).catch(() => ''); if (bot) await setCfg(db, { zalo_botname: bot }); }
  let q = m.text; if (bot) q = q.split(new RegExp('@' + bot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig')).join(' ');
  q = q.replace(/\s+/g, ' ').trim();
  const demo = env.DEMO === '1' || cfg.demo_host === '1';
  if (demo) await loadDemoData(env);
  const H = { db, cfg, now, demo, today: isoVN(now), bcStaff, bcCham, bcVn, addDaysIso, vnParts };
  let out; try { out = await zaloAiReply(H, env, G, q); } catch (e) { console.error('zaloAi', e); out = '⚠️ Em gặp lỗi khi lấy dữ liệu, anh/chị thử lại sau nhé.'; }
  await zaloSendText(env.ZALO_BOT_TOKEN, G.id, out);
  let log = []; try { log = JSON.parse(cfg.zalo_qlog || '[]'); } catch (e) { }
  log = [{ t: now, g: G.ten || G.id, u: m.fromName, q: q.slice(0, 200) }].concat(log).slice(0, 30);
  await setCfg(db, { zalo_qlog: JSON.stringify(log) });
}
export async function zaloWebhook(db, env, req) {
  const cfg = await getCfg(db), sec = cfg.zalo_hook || '';
  if (!sec || req.headers.get('x-bot-api-secret-token') !== sec) return json({ ok: false }, 403);
  let body = {}; try { body = await req.json(); } catch (e) { return json({ ok: true }); }
  const c = zaloExtractChat(body);
  if (c) {
    let seen = []; try { seen = JSON.parse(cfg.zalo_seen || '[]'); } catch (e) { }
    seen = [c].concat(seen.filter(x => x.id !== c.id)).slice(0, 30);
    await setCfg(db, { zalo_seen: JSON.stringify(seen) });
  }
  const m = zaloExtractMessage(body);
  if (m && m.text && !m.isBot && m.chatType !== 'PRIVATE') {
    const run = zaloAnswer(env, db, m).catch(e => console.error('zaloAnswer', e));
    const wait = later(req, run); if (wait) await wait;
  }
  return json({ ok: true });
}

export async function scheduled(ev, env, ctx) {
    ctx.waitUntil(bcCron(env).catch(e => console.error('bcCron', e)));
    ctx.waitUntil(milestoneCron(env, { ensureSchema, getCfg, setCfg, isoVN, pushTo, upMa }).catch(e => console.error('milestoneCron', e)));
    ctx.waitUntil(kudosCron(env, { ensureSchema, getCfg, setCfg }).catch(e => console.error('kudosCron', e)));
    ctx.waitUntil(eventsCron(env, { ensureSchema, getCfg, pushTo }).catch(e => console.error('eventsCron', e)));
}
