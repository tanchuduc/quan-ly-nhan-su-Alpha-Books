// Zalo Bot (bot.zapps.me) – gửi thông báo vào nhiều nhóm Zalo.
// Token KHÔNG lưu trong DB/mã nguồn: đặt bằng `wrangler secret put ZALO_BOT_TOKEN`.
// Cấu hình (nhóm nhận, giờ gửi, phòng ban...) lưu trong bảng cấu hình, khóa `zalo_cfg` – không cần migration.

export const AI_TOOLS = [['di_muon', 'Đi muộn'], ['chua_cham', 'Chưa chấm công / vắng'], ['cham_cong', 'Tổng hợp chấm công'], ['don_cho', 'Đơn chờ duyệt'], ['don_da_duyet', 'Đơn đã duyệt'], ['nghi_phep', 'Ai nghỉ phép'], ['sinh_nhat', 'Sinh nhật']];
export const AI_TOOL_IDS = AI_TOOLS.map(x => x[0]);
export const ZALO_DEF = {
  ai_bat: false, ai_quyen: AI_TOOL_IDS.slice(),
  bat: false, gio: '09:00', tol: 0, pbs: [], mien: [], groups: [],
  hien_co_phep: true, hien_chua_cham: true, hien_nghi: true, gui_khi_du: true, hien_chuoi: true,
  tieu_de: '📋 Bản tin chấm công {ngay}',
  cau_chao: 'Chào buổi sáng cả nhà! Cùng điểm danh đầu ngày nhé.',
  cau_muon: '• {ten} – muộn {phut} phút ({gio})',
  cau_du: '🎉 Hôm nay 100% có mặt đúng giờ. Tuyệt vời, giữ phong độ nhé cả nhà!',
  cau_cuoi: '💌 Anh chị chú ý kỷ luật giờ giấc nhé!'
};
const API = 'https://bot-api.zaloplatforms.com/bot';
const MAX = 1900; // giới hạn Zalo 2000 ký tự/tin

// Một "nhóm" = chat_id + toàn bộ cài đặt riêng (giờ, phòng ban, nhân sự loại trừ, nội dung...).
const GKEYS = ['gio', 'tol', 'hien_co_phep', 'hien_chua_cham', 'hien_nghi', 'gui_khi_du', 'hien_chuoi', 'tieu_de', 'cau_chao', 'cau_muon', 'cau_du', 'cau_cuoi'];
export function zaloCleanGroup(g, legacy) {
  g = g || {}; legacy = legacy || {};
  const pick = k => (g[k] !== undefined ? g[k] : (legacy[k] !== undefined ? legacy[k] : ZALO_DEF[k]));
  const arr = (a, n, up) => (Array.isArray(a) ? a : []).map(x => { x = String(x || '').trim(); return up ? x.toUpperCase() : x; }).filter(Boolean).slice(0, n);
  const t = pick('tieu_de');
  return {
    id: String(g.id || '').trim().slice(0, 120),
    ten: String(g.ten || '').trim().slice(0, 80),
    bat: g.bat !== false,
    ai_bat: g.ai_bat === true,
    ai_quyen: (Array.isArray(g.ai_quyen) ? g.ai_quyen : AI_TOOL_IDS).filter(x => AI_TOOL_IDS.includes(x)),
    gio: /^\d{2}:\d{2}$/.test(String(pick('gio'))) ? String(pick('gio')) : '09:00',
    tol: Math.min(120, Math.max(0, Number(pick('tol')) || 0)),
    pbs: arr(g.pbs !== undefined ? g.pbs : legacy.pbs, 50, false),
    mien: arr(g.mien !== undefined ? g.mien : legacy.mien, 500, true),
    hien_co_phep: pick('hien_co_phep') !== false,
    hien_chua_cham: pick('hien_chua_cham') !== false,
    hien_nghi: pick('hien_nghi') !== false,
    gui_khi_du: pick('gui_khi_du') !== false,
    hien_chuoi: pick('hien_chuoi') !== false,
    tieu_de: String(t || ZALO_DEF.tieu_de).slice(0, 200),
    cau_chao: String(pick('cau_chao') == null ? '' : pick('cau_chao')).slice(0, 2000),
    cau_muon: String(pick('cau_muon') || ZALO_DEF.cau_muon).slice(0, 3000),
    cau_du: String(pick('cau_du') == null ? '' : pick('cau_du')).slice(0, 2000),
    cau_cuoi: String(pick('cau_cuoi') == null ? '' : pick('cau_cuoi')).slice(0, 500)
  };
}
export function zaloGetCfg(cfg) {
  let raw = {};
  try { raw = cfg && cfg.zalo_cfg ? JSON.parse(cfg.zalo_cfg) : {}; } catch (e) { raw = {}; }
  const seen = new Set(), groups = [];
  for (const g of (Array.isArray(raw.groups) ? raw.groups : [])) {
    const c = zaloCleanGroup(g, raw); // raw = cấu hình chung kiểu cũ → tự chuyển sang từng nhóm
    if (c.id && !seen.has(c.id)) { seen.add(c.id); groups.push(c); }
  }
  return { groups: groups.slice(0, 30) };
}
export function zaloPubCfg(cfg, env) {
  return { ...zaloGetCfg(cfg), has_token: !!(env && env.ZALO_BOT_TOKEN), def: ZALO_DEF, tools: AI_TOOLS };
}

function chunk(text) {
  const out = []; let cur = '';
  for (const line of String(text).split('\n')) {
    if (cur && (cur.length + line.length + 1) > MAX) { out.push(cur); cur = ''; }
    let l = line; while (l.length > MAX) { out.push(l.slice(0, MAX)); l = l.slice(MAX); }
    cur = cur ? cur + '\n' + l : l;
  }
  if (cur) out.push(cur);
  return out;
}
async function call(token, method, body) {
  let res, j = {};
  try {
    res = await fetch(API + token + '/' + method, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
    j = await res.json().catch(() => ({}));
  } catch (e) { return { ok: false, loi: 'Không kết nối được tới Zalo Bot API.' }; }
  if (!res.ok || j.ok === false) return { ok: false, loi: 'Zalo từ chối: ' + String(j.description || j.message || ('HTTP ' + res.status)).slice(0, 200), j };
  return { ok: true, j };
}
export async function zaloSendText(token, chatId, text) {
  if (!token) return { ok: false, loi: 'Chưa đặt secret ZALO_BOT_TOKEN cho Worker.' };
  for (const part of chunk(text)) {
    const r = await call(token, 'sendMessage', { chat_id: String(chatId), text: part });
    if (!r.ok) return r;
  }
  return { ok: true };
}
// Gửi cùng một nội dung tới nhiều nhóm; trả về kết quả theo từng nhóm.
export async function zaloBroadcast(token, groups, text) {
  const res = [];
  for (const g of groups) { const r = await zaloSendText(token, g.id, text); res.push({ id: g.id, ten: g.ten, ok: r.ok, loi: r.loi }); }
  return res;
}
// Liệt kê các cuộc trò chuyện/nhóm bot vừa nhận được sự kiện (sau khi @mention bot trong nhóm).
export async function zaloListChats(token) {
  if (!token) return { ok: false, loi: 'Chưa đặt secret ZALO_BOT_TOKEN cho Worker.' };
  const r = await call(token, 'getUpdates', { timeout: 5 });
  if (!r.ok) return r;
  const arr = [].concat(r.j.result || []);
  const seen = new Map();
  for (const u of arr) {
    const m = (u && (u.message || u)) || {}; const c = m.chat || {};
    if (c.id && !seen.has(String(c.id))) seen.set(String(c.id), { id: String(c.id), loai: c.chat_type || '', ten: c.title || c.display_name || '' });
  }
  return { ok: true, chats: [...seen.values()] };
}

export async function zaloSetWebhook(token, url, secret) {
  if (!token) return { ok: false, loi: 'Chưa đặt secret ZALO_BOT_TOKEN cho Worker.' };
  return call(token, 'setWebhook', { url, secret_token: secret });
}
// Ghi nhận cuộc trò chuyện từ sự kiện webhook (khi ai đó @mention bot trong nhóm) → danh sách "nhóm đã thấy".
export function zaloExtractChat(body) {
  const cands = [body && body.result && body.result.message, body && body.message, body && body.result, body];
  for (const m of cands) {
    const c = m && m.chat;
    if (c && c.id) {
      const f = m.from || {};
      return { id: String(c.id), loai: String(c.chat_type || c.type || ''), ten: String(c.title || c.name || '').slice(0, 80), nguoi: String(f.display_name || f.name || '').slice(0, 60), t: Date.now() };
    }
  }
  return null;
}

export async function zaloGetMe(token) {
  const r = await call(token, 'getMe', {});
  return r.ok ? String((r.j.result || {}).display_name || (r.j.result || {}).account_name || '') : '';
}
// Tin nhắn văn bản trong sự kiện webhook
export function zaloExtractMessage(body) {
  const cands = [body && body.result && body.result.message, body && body.message, body && body.result, body];
  for (const m of cands) {
    if (m && m.chat && m.chat.id) {
      const f = m.from || {};
      return { chatId: String(m.chat.id), chatType: String(m.chat.chat_type || m.chat.type || '').toUpperCase(), text: typeof m.text === 'string' ? m.text.trim() : '', mid: String(m.message_id || m.msg_id || ''), fromId: String(f.id || ''), fromName: String(f.display_name || f.name || ''), isBot: !!f.is_bot };
    }
  }
  return null;
}
