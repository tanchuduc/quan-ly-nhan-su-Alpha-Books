// Trợ lý hỏi đáp Zalo: hiểu câu hỏi (luật từ khóa → dự phòng AI) rồi chạy các "công cụ" CỐ ĐỊNH, CHỈ ĐỌC dữ liệu.
// AI chỉ dùng để phân loại câu hỏi/ngày tháng; nội dung trả lời do mã nguồn dựng từ dữ liệu thật nên không bịa số liệu.
import { AI_TOOL_IDS } from './zalo.js';

export function normVN(s) { return String(s || '').toLowerCase().replace(/đ/g, 'd').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim(); }

const HELP = [
  '🤖 Em là trợ lý chấm công. Anh/chị @mention em và hỏi, ví dụ:',
  '• Tuần qua ai đi muộn?',
  '• Hôm nay ai chưa chấm công?',
  '• Tổng hợp chấm công hôm qua',
  '• Đơn chờ duyệt / Đơn đã duyệt tuần này',
  '• Ai nghỉ phép tuần này?',
  '• Sinh nhật tháng này / tuần sau',
  '• Thêm tên nhân sự để hỏi riêng: "Nguyễn Văn A đi muộn mấy lần tháng này?"'
].join('\n');

export function ruleTool(qn) {
  if (/\b(huong dan|giup|help|lenh|lam duoc gi|biet lam gi)\b/.test(qn)) return 'ho_tro';
  if (/sinh nhat|\bsn\b/.test(qn)) return 'sinh_nhat';
  if (/cho duyet|chua duyet|chua (duoc )?phe duyet|dang cho/.test(qn)) return 'don_cho';
  if (/da duyet|duoc duyet|da phe duyet/.test(qn)) return 'don_da_duyet';
  if (/di muon|muon gio|tre gio|vao muon|den muon/.test(qn)) return 'di_muon';
  if (/chua cham|quen cham|khong cham|vang mat|\bvang\b/.test(qn)) return 'chua_cham';
  if (/nghi phep|nghi viec rieng|ai nghi|nghi om|nghi (co )?don|\bnghi\b/.test(qn)) return 'nghi_phep';
  if (/cham cong|diem danh|di lam|tong hop|tinh hinh|bao cao/.test(qn)) return 'cham_cong';
  if (/\bdon\b|don tu/.test(qn)) return 'don_cho';
  return '';
}

function dow(iso) { return (new Date(iso + 'T00:00:00Z').getUTCDay() + 6) % 7; }
function lastDayOfMonth(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
const p2 = n => String(n).padStart(2, '0');
// trả về { tu, den } hoặc null nếu câu hỏi không nêu thời gian
export function ruleRange(qn, today, addDays) {
  const monOf = iso => addDays(iso, -dow(iso));
  const ds = [...qn.matchAll(/(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?/g)].map(m => (m[3] || today.slice(0, 4)) + '-' + p2(m[2]) + '-' + p2(m[1]));
  if (ds.length >= 2) return ds[0] <= ds[1] ? { tu: ds[0], den: ds[1] } : { tu: ds[1], den: ds[0] };
  if (ds.length === 1) return { tu: ds[0], den: ds[0] };
  if (/hom qua/.test(qn)) { const d = addDays(today, -1); return { tu: d, den: d }; }
  if (/hom kia/.test(qn)) { const d = addDays(today, -2); return { tu: d, den: d }; }
  if (/hom nay|ngay hom nay|bay gio|luc nay/.test(qn)) return { tu: today, den: today };
  if (/ngay mai/.test(qn)) { const d = addDays(today, 1); return { tu: d, den: d }; }
  const n = /(\d{1,3}) ngay (qua|gan day|truoc)/.exec(qn);
  if (n) return { tu: addDays(today, -(+n[1] - 1)), den: today };
  if (/tuan (qua|truoc)/.test(qn)) { const s = addDays(monOf(today), -7); return { tu: s, den: addDays(s, 6) }; }
  if (/tuan nay/.test(qn)) { const s = monOf(today); return { tu: s, den: addDays(s, 6) }; }
  if (/tuan (sau|toi)/.test(qn)) { const s = addDays(monOf(today), 7); return { tu: s, den: addDays(s, 6) }; }
  const y = +today.slice(0, 4), mo = +today.slice(5, 7), mk = (yy, mm) => { while (mm < 1) { mm += 12; yy--; } while (mm > 12) { mm -= 12; yy++; } return { tu: yy + '-' + p2(mm) + '-01', den: yy + '-' + p2(mm) + '-' + p2(lastDayOfMonth(yy, mm)) }; };
  if (/thang (qua|truoc)/.test(qn)) return mk(y, mo - 1);
  if (/thang nay/.test(qn)) return mk(y, mo);
  if (/thang (sau|toi)/.test(qn)) return mk(y, mo + 1);
  const tm = /thang (\d{1,2})\b/.exec(qn); if (tm && +tm[1] >= 1 && +tm[1] <= 12) return mk(y, +tm[1]);
  return null;
}
function defaultRange(tool, today, addDays) {
  const s = addDays(today, -dow(today));
  if (tool === 'sinh_nhat') { const y = +today.slice(0, 4), m = +today.slice(5, 7); return { tu: y + '-' + p2(m) + '-01', den: y + '-' + p2(m) + '-' + p2(lastDayOfMonth(y, m)) }; }
  if (tool === 'don_da_duyet') return { tu: s, den: addDays(s, 6) };
  return { tu: today, den: today };
}

async function llmIntent(env, q, today) {
  if (!env.GEMINI_API_KEY && !env.AI) return null;
  const sys = 'Bạn phân loại câu hỏi của nhân viên cho bot chấm công. Hôm nay là ' + today + ' (YYYY-MM-DD; tuần bắt đầu thứ Hai). ' +
    'Chỉ trả về MỘT đối tượng JSON dạng {"tool":"...","tu":"YYYY-MM-DD hoặc null","den":"YYYY-MM-DD hoặc null"}. ' +
    'tool là một trong: di_muon (ai đi muộn), chua_cham (chưa chấm công/vắng), cham_cong (tổng hợp chấm công), don_cho (đơn chờ duyệt), don_da_duyet (đơn đã duyệt), nghi_phep (ai nghỉ phép), sinh_nhat (sinh nhật), hoặc "khac" nếu không thuộc các loại trên. Không giải thích.';
  let txt = '';
  try {
    if (env.GEMINI_API_KEY) {
      const base = env.GEMINI_PROXY_URL ? String(env.GEMINI_PROXY_URL).replace(/\/+$/, '') : 'https://generativelanguage.googleapis.com';
      const hd = { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY }; if (env.GEMINI_PROXY_URL) hd['x-proxy-token'] = env.GEMINI_PROXY_TOKEN || '';
      const r = await fetch(base + '/v1beta/models/' + (env.GEMINI_MODEL || 'gemini-3.5-flash-lite') + ':generateContent', { method: 'POST', headers: hd, body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: [{ role: 'user', parts: [{ text: q }] }], generationConfig: { maxOutputTokens: 200, responseMimeType: 'application/json' } }) });
      if (r.ok) { const j = await r.json(); txt = (((((j.candidates || [])[0] || {}).content || {}).parts) || []).map(p => p.text || '').join(''); }
    }
    if (!txt && env.AI) {
      const o = await env.AI.run(env.AI_MODEL || '@cf/meta/llama-3.3-70b-instruct-fp8-fast', { messages: [{ role: 'system', content: sys }, { role: 'user', content: q }], max_tokens: 200, temperature: 0 });
      txt = String((o && (o.response || o.result)) || '');
    }
    const m = /\{[\s\S]*\}/.exec(txt); if (!m) return null;
    const j = JSON.parse(m[0]), iso = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
    if (!AI_TOOL_IDS.includes(j.tool)) return { tool: 'khac' };
    return { tool: j.tool, tu: iso(j.tu), den: iso(j.den) };
  } catch (e) { return null; }
}

function staffByName(staff, qn) {
  const hit = staff.filter(s => {
    const n = normVN(s.ten); if (!n) return false;
    if (qn.includes(n)) return true;
    const w = n.split(' '); return w.length >= 3 && qn.includes(w.slice(-2).join(' '));
  });
  return hit.length ? hit : null;
}
const lbl = (H, tu, den) => (tu === den ? H.bcVn(tu) : H.bcVn(tu) + ' – ' + H.bcVn(den));
const top = (arr, n, fn) => arr.slice(0, n).map(fn).join('\n') + (arr.length > n ? '\n… và ' + (arr.length - n) + ' mục nữa (xem đầy đủ trong app).' : '');
const pbOf = s => (s.pb ? ' (' + s.pb + ')' : '');

async function toolDiMuon(H, staff, G, tu, den, who) {
  const C = await H.bcCham(H.db, H.cfg, staff, { tol: Number(G.tol) || 0 }, tu, den, H.now);
  const kp = C.muon.filter(x => x.st !== 'duyet'), cp = C.muon.filter(x => x.st === 'duyet');
  const head = '🚨 Đi muộn ' + lbl(H, tu, den) + (who ? ' – ' + who : '');
  if (!C.muon.length) return '✅ ' + head.slice(3) + ': không có lượt nào.';
  let out = head + ': ' + kp.length + ' lượt không phép' + (cp.length ? ', ' + cp.length + ' lượt có phép' : '') + '.';
  if (tu === den) out += '\n' + top(kp, 30, x => '• ' + x.ten + pbOf(x) + ' – muộn ' + x.phut + ' phút (vào ' + x.gio + ')');
  else {
    const by = {}; kp.forEach(x => { const o = by[x.ma] = by[x.ma] || { ten: x.ten, pb: x.pb, n: 0, p: 0 }; o.n++; o.p += x.phut; });
    const list = Object.values(by).sort((a, b) => b.n - a.n || b.p - a.p);
    if (list.length) out += '\n' + top(list, 25, o => '• ' + o.ten + pbOf(o) + ' – ' + o.n + ' lần, tổng ' + o.p + ' phút');
  }
  if (cp.length && tu === den) out += '\n📝 Có phép: ' + cp.map(x => x.ten + ' (' + x.phut + 'p)').join(', ');
  return out;
}
async function toolChuaCham(H, staff, G, tu, den, who) {
  const C = await H.bcCham(H.db, H.cfg, staff, { tol: Number(G.tol) || 0 }, tu, den, H.now);
  const head = '👀 Chưa chấm công / vắng không đơn ' + lbl(H, tu, den) + (who ? ' – ' + who : '');
  if (!C.chua.length) return '✅ ' + head.slice(3) + ': không có ai.';
  return head + ': ' + C.chua.length + ' lượt.\n' + top(C.chua, 30, x => '• ' + x.ten + pbOf(x) + (tu === den ? '' : ' – ' + H.bcVn(x.ngay)) + ' (ca vào ' + x.vao + ')');
}
async function toolChamCong(H, staff, G, tu, den) {
  const C = await H.bcCham(H.db, H.cfg, staff, { tol: Number(G.tol) || 0 }, tu, den, H.now);
  const kp = C.muon.filter(x => x.st !== 'duyet').length;
  let out = '📊 Chấm công ' + lbl(H, tu, den) + ':\n• Phải đi làm: ' + C.phai + ' · Đã chấm: ' + C.co + '\n• Đi muộn: ' + C.muon.length + ' (không phép ' + kp + ') · Về sớm: ' + C.som.length + '\n• Chưa chấm/vắng: ' + C.vang + ' · Nghỉ có đơn: ' + C.nghi;
  const pbs = Object.keys(C.pb); if (pbs.length > 1) out += '\n\nTheo phòng ban:\n' + top(pbs, 12, k => '• ' + k + ': ' + C.pb[k].co + '/' + C.pb[k].phai + ' đã chấm, muộn ' + C.pb[k].muon + ', vắng ' + C.pb[k].vang);
  return out;
}
async function toolDonCho(H, staff) {
  const nm = {}; staff.forEach(s => { nm[s.ma] = s; });
  const d1 = (await H.db.prepare("SELECT ma, loai, tu, den, tao FROM don WHERE trang_thai = 'Chờ duyệt' ORDER BY tao").all()).results.filter(x => nm[x.ma]);
  const d2 = (await H.db.prepare("SELECT ma, kieu, ngay, tao FROM xin_muon WHERE trang_thai = 'Chờ duyệt' ORDER BY tao").all()).results.filter(x => nm[x.ma]);
  if (!d1.length && !d2.length) return '✅ Không có đơn nào đang chờ duyệt.';
  const g = t => { const q = H.vnParts(t); return q.d + '/' + q.m; };
  const L = d1.map(x => ({ t: x.tao, s: '• ' + nm[x.ma].ten + pbOf(nm[x.ma]) + ' – ' + (x.loai || 'Nghỉ') + ' ' + lbl(H, x.tu, x.den || x.tu) + ' (gửi ' + g(x.tao) + ')' }))
    .concat(d2.map(x => ({ t: x.tao, s: '• ' + nm[x.ma].ten + pbOf(nm[x.ma]) + ' – ' + (x.kieu === 'som' ? 'Xin về sớm' : 'Xin đi muộn') + ' ' + H.bcVn(x.ngay) + ' (gửi ' + g(x.tao) + ')' }))).sort((a, b) => a.t - b.t);
  return '📨 Đơn chờ duyệt: ' + L.length + ' (nghỉ ' + d1.length + ', đi muộn/về sớm ' + d2.length + ')\n' + top(L, 30, x => x.s);
}
async function toolDonDaDuyet(H, staff, tu, den, withXm) {
  const nm = {}; staff.forEach(s => { nm[s.ma] = s; });
  const d1 = (await H.db.prepare("SELECT ma, loai, tu, den, so_ngay, nguoi_duyet FROM don WHERE trang_thai = 'Đã duyệt' AND den >= ? AND tu <= ? ORDER BY tu").bind(tu, den).all()).results.filter(x => nm[x.ma]);
  const d2 = withXm ? (await H.db.prepare("SELECT ma, kieu, ngay, phut, nguoi_duyet FROM xin_muon WHERE trang_thai = 'Đã duyệt' AND ngay >= ? AND ngay <= ? ORDER BY ngay").bind(tu, den).all()).results.filter(x => nm[x.ma]) : [];
  if (!d1.length && !d2.length) return '📭 Không có đơn nào được duyệt trong ' + lbl(H, tu, den) + '.';
  const L = d1.map(x => '• ' + nm[x.ma].ten + pbOf(nm[x.ma]) + ' – ' + (x.loai || 'Nghỉ') + ' ' + lbl(H, x.tu, x.den || x.tu) + (x.so_ngay ? ' (' + x.so_ngay + ' ngày)' : '') + (x.nguoi_duyet ? ' · duyệt: ' + x.nguoi_duyet : ''))
    .concat(d2.map(x => '• ' + nm[x.ma].ten + pbOf(nm[x.ma]) + ' – ' + (x.kieu === 'som' ? 'Về sớm' : 'Đi muộn') + ' ' + H.bcVn(x.ngay) + (x.phut ? ' (' + x.phut + 'p)' : '')));
  return '✅ Đơn đã duyệt ' + lbl(H, tu, den) + ': ' + L.length + ' đơn\n' + top(L, 30, x => x);
}
async function toolNghiPhep(H, staff, tu, den) {
  const nm = {}; staff.forEach(s => { nm[s.ma] = s; });
  const d1 = (await H.db.prepare("SELECT ma, loai, tu, den, buoi FROM don WHERE trang_thai = 'Đã duyệt' AND den >= ? AND tu <= ? ORDER BY tu").bind(tu, den).all()).results.filter(x => nm[x.ma]);
  if (!d1.length) return '🏖️ Không có ai nghỉ có đơn trong ' + lbl(H, tu, den) + '.';
  return '🏖️ Nghỉ có đơn ' + lbl(H, tu, den) + ': ' + d1.length + ' đơn\n' + top(d1, 30, x => '• ' + nm[x.ma].ten + pbOf(nm[x.ma]) + ' – ' + (x.loai || 'Nghỉ') + ' ' + lbl(H, x.tu, x.den || x.tu) + (x.buoi === 'S' ? ' (sáng)' : x.buoi === 'C' ? ' (chiều)' : ''));
}
function parseBirth(hs) {
  const pair = hs && Array.isArray(hs.info) ? hs.info.find(x => Array.isArray(x) && /ngày sinh/i.test(x[0])) : null; const v = String((pair && pair[1]) || '').trim();
  let m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(v); if (m) return { m: p2(m[2]), d: p2(m[1]) };
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v); return m ? { m: m[2], d: m[3] } : null;
}
async function toolSinhNhat(H, staff, tu, den) {
  const set = new Set(staff.map(s => s.ma)), nm = {}; staff.forEach(s => { nm[s.ma] = s; });
  const rows = (await H.db.prepare('SELECT ma, du_lieu FROM ho_so').all()).results.filter(r => set.has(r.ma));
  const byDay = {};
  for (const r of rows) { let hs = null; try { hs = JSON.parse(r.du_lieu); } catch (e) { } const b = parseBirth(hs); if (b) (byDay[b.m + '-' + b.d] = byDay[b.m + '-' + b.d] || []).push(nm[r.ma]); }
  const L = []; let d = tu, guard = 0;
  while (d <= den && guard++ < 70) { (byDay[d.slice(5)] || []).forEach(s => L.push('• ' + d.slice(8, 10) + '/' + d.slice(5, 7) + ' – ' + s.ten + pbOf(s))); d = H.addDaysIso(d, 1); }
  if (!L.length) return '🎂 Không có sinh nhật nào trong ' + lbl(H, tu, den) + '.';
  return '🎂 Sinh nhật ' + lbl(H, tu, den) + ': ' + L.length + ' người\n' + top(L, 40, x => x);
}

// Trả về văn bản trả lời. H = { db, cfg, now, today, demo, bcStaff, bcCham, bcVn, addDaysIso, vnParts } ; G = cấu hình nhóm
export async function zaloAiReply(H, env, G, rawText) {
  const qn = normVN(rawText), today = H.today;
  if (!qn) return HELP;
  let tool = ruleTool(qn), rg = ruleRange(qn, today, H.addDaysIso);
  if (!tool) {
    const it = await llmIntent(env, rawText, today);
    if (it && it.tool && it.tool !== 'khac') { tool = it.tool; if (!rg && it.tu) rg = { tu: it.tu, den: it.den || it.tu }; }
  }
  if (!tool) return '🤔 Em chưa hiểu câu hỏi này. Em trả lời được về đi muộn, chấm công, đơn từ, nghỉ phép, sinh nhật.\n\n' + HELP;
  if (tool === 'ho_tro') return HELP;
  if (!(G.ai_quyen || []).includes(tool)) return '🔒 Nhóm này chưa được phép hỏi mục này. Quản trị viên có thể bật trong Cài đặt.';
  rg = rg || defaultRange(tool, today, H.addDaysIso);
  let { tu, den } = rg; if (tu > den) [tu, den] = [den, tu];
  if (H.addDaysIso(tu, 62) < den) den = H.addDaysIso(tu, 62);
  const attend = ['di_muon', 'chua_cham', 'cham_cong'].includes(tool);
  if (attend && tu > today) return '⏳ Khoảng thời gian ' + lbl(H, tu, den) + ' chưa diễn ra nên chưa có dữ liệu chấm công.';
  if (attend) { den = den > today ? today : den; if (H.addDaysIso(tu, 31) < den) { tu = H.addDaysIso(den, -31); } }
  let staff = await H.bcStaff(H.db, H.demo, '');
  const pb = new Set((G.pbs || []).map(x => String(x || '').trim().toLowerCase()).filter(Boolean)), ex = new Set((G.mien || []).map(x => String(x || '').trim().toUpperCase()));
  if (pb.size) staff = staff.filter(s => pb.has(String(s.pb || '').trim().toLowerCase()));
  if (ex.size) staff = staff.filter(s => !ex.has(String(s.ma || '').trim().toUpperCase()));
  let who = '';
  const named = staffByName(staff, qn); if (named) { staff = named; who = named.map(s => s.ten).slice(0, 3).join(', '); }
  if (!staff.length) return 'Không có nhân sự nào trong phạm vi của nhóm này.';
  switch (tool) {
    case 'di_muon': return toolDiMuon(H, staff, G, tu, den, who);
    case 'chua_cham': return toolChuaCham(H, staff, G, tu, den, who);
    case 'cham_cong': return toolChamCong(H, staff, G, tu, den);
    case 'don_cho': return toolDonCho(H, staff);
    case 'don_da_duyet': return toolDonDaDuyet(H, staff, tu, den, true);
    case 'nghi_phep': return toolNghiPhep(H, staff, tu, den);
    case 'sinh_nhat': return toolSinhNhat(H, staff, tu, den);
  }
  return HELP;
}
