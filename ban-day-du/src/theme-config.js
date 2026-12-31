// Alpha Books HRM — Seasonal Theme Configuration & Multi-Schedule Resolver (UTC+7)
const VN_OFFSET_MS = 7 * 3600 * 1000;

export const THEME_PRESET_META = [
  {
    id: 'default',
    label: 'Mặc định Alpha Books',
    description: 'Giao diện tiêu chuẩn quanh năm',
    defaultMessage: '',
    defaultSchedule: { startDate: '2026-12-20', endDate: '2026-12-26' },
    effectLabel: 'Hiệu ứng lễ hội nhẹ'
  },
  {
    id: 'xmas-2026',
    label: 'Giáng sinh 2026 · Đỏ & Trắng',
    description: 'Giao diện sáng, đỏ Giáng sinh, tuyết rơi và sách quà tặng Alpha Books',
    defaultMessage: 'Giáng sinh an lành - Cùng Alpha lan tỏa tri thức & yêu thương',
    defaultSchedule: { startDate: '2026-12-18', endDate: '2026-12-27' },
    effectLabel: 'Tuyết rơi nhẹ & đèn Giáng sinh'
  },
  {
    id: 'newyear-2027',
    label: 'Tết Dương lịch 2027',
    description: 'Gradient cam Alpha rực rỡ, pháo hoa vàng champagne, đường chân trời thành phố & lịch 2027',
    defaultMessage: 'Chào năm mới 2027 - Cùng Alpha bước vào năm mới với những mục tiêu lớn hơn!',
    defaultSchedule: { startDate: '2026-12-30', endDate: '2027-01-05' },
    effectLabel: 'Pháo hoa vàng champagne nhẹ'
  },
  {
    id: 'alpha-birthday-2027',
    label: 'Sinh nhật Alpha Books · 22 năm (21/01/2027)',
    description: 'Gradient cam Alpha rực rỡ, số 22 vàng kim & chồng sách tri thức kỷ niệm 22 năm Alpha Books',
    defaultMessage: 'Mừng sinh nhật Alpha Books - 22 năm cùng tri thức',
    defaultSchedule: { startDate: '2027-01-19', endDate: '2027-01-24' },
    effectLabel: 'Pháo bông sinh nhật, nến & ánh kim'
  },
  {
    id: 'tet-2027',
    label: 'Tết Âm lịch · Xuân 2027',
    description: 'Đỏ son hoàng gia, mai đào khoe sắc, bánh chưng & lì xì khai xuân',
    defaultMessage: 'Chúc mừng năm mới - Khai xuân tri thức, đón năm an vui.',
    defaultSchedule: { startDate: '2027-01-25', endDate: '2027-02-14' },
    effectLabel: 'Cánh hoa mai vàng & hoa đào rơi'
  }
];

export const THEME_PRESETS = THEME_PRESET_META.map(p => p.id);

export const DEFAULT_THEME_CONFIG = {
  schemaVersion: 2,
  revision: 1,
  preset: 'xmas-2026',
  mode: 'off', // 'off' | 'manual' | 'scheduled'
  schedule: {
    startDate: '2026-12-20',
    endDate: '2026-12-26',
    timezone: 'Asia/Ho_Chi_Minh'
  },
  schedules: {},
  history: [],
  allowEmployeeOverride: true,
  effects: {
    snow: true,
    intensity: 'low', // 'low' | 'medium'
    dock: true // 23/12/2026: menu bar app nhân viên kiểu Stocking Dock (chỉ preset xmas-2026)
  },
  banner: {
    enabled: true,
    message: 'Giáng sinh an lành - Cùng Alpha lan tỏa tri thức & yêu thương'
  }
};

function cloneDefault() {
  return JSON.parse(JSON.stringify(DEFAULT_THEME_CONFIG));
}

function isValidIsoDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function vnDateStartUtcMs(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y, m - 1, d, 0, 0, 0, 0) - VN_OFFSET_MS;
}

function getPresetMeta(presetId) {
  return THEME_PRESET_META.find(p => p.id === presetId) || THEME_PRESET_META[0];
}

function normalizeScheduleEntry(presetId, rawEntry, fallback) {
  if (!rawEntry || typeof rawEntry !== 'object') return null;
  if (!THEME_PRESETS.includes(presetId) || presetId === 'default') return null;
  if (!isValidIsoDate(rawEntry.startDate) || !isValidIsoDate(rawEntry.endDate)) return null;
  if (rawEntry.endDate < rawEntry.startDate) return null;
  const meta = getPresetMeta(presetId);
  return {
    enabled: rawEntry.enabled !== false,
    startDate: rawEntry.startDate,
    endDate: rawEntry.endDate,
    bannerEnabled: rawEntry.bannerEnabled !== false,
    message: String(rawEntry.message ?? (fallback && fallback.message) ?? meta.defaultMessage ?? '').trim().slice(0, 160),
    snow: typeof rawEntry.snow === 'boolean' ? rawEntry.snow : !!(fallback && fallback.snow),
    intensity: rawEntry.intensity === 'medium' ? 'medium' : 'low',
    dock: rawEntry.dock !== false,
    updatedAt: Number.isFinite(rawEntry.updatedAt) ? rawEntry.updatedAt : 0,
    updatedBy: typeof rawEntry.updatedBy === 'string' ? rawEntry.updatedBy.slice(0, 60) : ''
  };
}

export function parseThemeConfig(raw) {
  const base = cloneDefault();
  if (!raw) return base;
  let obj = raw;
  if (typeof raw === 'string') {
    try { obj = JSON.parse(raw); } catch { return base; }
  }
  if (!obj || typeof obj !== 'object') return base;

  if (THEME_PRESETS.includes(obj.preset)) base.preset = obj.preset;
  if (['off', 'manual', 'scheduled'].includes(obj.mode)) base.mode = obj.mode;
  if (Number.isInteger(obj.revision) && obj.revision > 0) base.revision = obj.revision;

  if (obj.schedule && typeof obj.schedule === 'object') {
    if (isValidIsoDate(obj.schedule.startDate)) base.schedule.startDate = obj.schedule.startDate;
    if (isValidIsoDate(obj.schedule.endDate)) base.schedule.endDate = obj.schedule.endDate;
  }
  if (typeof obj.allowEmployeeOverride === 'boolean') {
    base.allowEmployeeOverride = obj.allowEmployeeOverride;
  }
  if (obj.effects && typeof obj.effects === 'object') {
    if (typeof obj.effects.snow === 'boolean') base.effects.snow = obj.effects.snow;
    if (['low', 'medium'].includes(obj.effects.intensity)) base.effects.intensity = obj.effects.intensity;
    if (typeof obj.effects.dock === 'boolean') base.effects.dock = obj.effects.dock;
  }
  if (obj.banner && typeof obj.banner === 'object') {
    if (typeof obj.banner.enabled === 'boolean') base.banner.enabled = obj.banner.enabled;
    if (typeof obj.banner.message === 'string') {
      base.banner.message = obj.banner.message.trim().slice(0, 160);
    }
  }

  if (obj.schedules && typeof obj.schedules === 'object' && !Array.isArray(obj.schedules)) {
    for (const [pid, entry] of Object.entries(obj.schedules)) {
      const norm = normalizeScheduleEntry(pid, entry, {
        message: base.banner.message,
        snow: base.effects.snow
      });
      if (norm) base.schedules[pid] = norm;
    }
  } else if (base.mode === 'scheduled' && base.preset !== 'default') {
    // Migrate v1 single-slot scheduled config seamlessly
    const norm = normalizeScheduleEntry(base.preset, {
      enabled: true,
      startDate: base.schedule.startDate,
      endDate: base.schedule.endDate,
      bannerEnabled: base.banner.enabled,
      message: base.banner.message,
      snow: base.effects.snow,
      intensity: base.effects.intensity,
      dock: base.effects.dock
    });
    if (norm) base.schedules[base.preset] = norm;
  }

  if (Array.isArray(obj.history)) {
    base.history = obj.history
      .filter(h => h && typeof h === 'object' && Number.isFinite(h.at))
      .slice(0, 10)
      .map(h => ({
        at: h.at,
        by: String(h.by || '').slice(0, 60),
        action: String(h.action || '').slice(0, 40),
        preset: THEME_PRESETS.includes(h.preset) ? h.preset : 'default',
        detail: String(h.detail || '').slice(0, 120)
      }));
  }

  return base;
}

function fmtIsoShort(iso) {
  if (!isValidIsoDate(iso)) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function validateThemeInput(input, currentConfig, actorName = '') {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Dữ liệu cấu hình theme không hợp lệ.' };
  }
  const prev = currentConfig ? parseThemeConfig(currentConfig) : cloneDefault();
  const next = cloneDefault();
  next.revision = (prev.revision || 1) + 1;

  if (!THEME_PRESETS.includes(input.preset)) {
    return { ok: false, error: 'Preset giao diện không nằm trong danh sách hỗ trợ.' };
  }
  next.preset = input.preset;

  if (!['off', 'manual', 'scheduled'].includes(input.mode)) {
    return { ok: false, error: 'Chế độ kích hoạt không hợp lệ (off / manual / scheduled).' };
  }
  next.mode = input.mode;

  const sch = input.schedule && typeof input.schedule === 'object' ? input.schedule : prev.schedule;
  if (!isValidIsoDate(sch.startDate) || !isValidIsoDate(sch.endDate)) {
    return { ok: false, error: 'Ngày bắt đầu hoặc ngày kết thúc không đúng định dạng YYYY-MM-DD.' };
  }
  if (sch.endDate < sch.startDate) {
    return { ok: false, error: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.' };
  }
  next.schedule.startDate = sch.startDate;
  next.schedule.endDate = sch.endDate;

  next.allowEmployeeOverride = input.allowEmployeeOverride !== false;

  const eff = input.effects && typeof input.effects === 'object' ? input.effects : {};
  next.effects.snow = eff.snow === true;
  next.effects.intensity = eff.intensity === 'medium' ? 'medium' : 'low';
  next.effects.dock = eff.dock !== false;

  const ban = input.banner && typeof input.banner === 'object' ? input.banner : {};
  next.banner.enabled = ban.enabled !== false;
  next.banner.message = String(ban.message ?? DEFAULT_THEME_CONFIG.banner.message).trim().slice(0, 160);

  // Preserve & validate multi-schedule map
  const nowMs = Date.now();
  const rawSchedules = input.schedules && typeof input.schedules === 'object' && !Array.isArray(input.schedules)
    ? input.schedules
    : { ...prev.schedules };

  for (const [pid, rawEntry] of Object.entries(rawSchedules)) {
    if (!THEME_PRESETS.includes(pid) || pid === 'default') continue;
    if (!rawEntry || typeof rawEntry !== 'object') continue;
    if (!isValidIsoDate(rawEntry.startDate) || !isValidIsoDate(rawEntry.endDate)) {
      return { ok: false, error: `Lịch của "${getPresetMeta(pid).label}" có ngày không hợp lệ.` };
    }
    if (rawEntry.endDate < rawEntry.startDate) {
      return { ok: false, error: `Lịch của "${getPresetMeta(pid).label}": ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.` };
    }
    const norm = normalizeScheduleEntry(pid, rawEntry);
    if (norm) next.schedules[pid] = norm;
  }

  // Sync currently edited preset into schedules when saving in scheduled mode
  if (next.mode === 'scheduled' && next.preset !== 'default') {
    next.schedules[next.preset] = {
      enabled: true,
      startDate: next.schedule.startDate,
      endDate: next.schedule.endDate,
      bannerEnabled: next.banner.enabled,
      message: next.banner.message,
      snow: next.effects.snow,
      intensity: next.effects.intensity,
      dock: next.effects.dock,
      updatedAt: nowMs,
      updatedBy: String(actorName || '').slice(0, 60)
    };
  }

  // Reject overlapping enabled schedules between two presets
  const enabledList = Object.entries(next.schedules)
    .filter(([, e]) => e && e.enabled !== false)
    .map(([pid, e]) => ({ pid, ...e }))
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  for (let i = 1; i < enabledList.length; i++) {
    const a = enabledList[i - 1];
    const b = enabledList[i];
    if (b.startDate <= a.endDate) {
      return {
        ok: false,
        error: `Lịch "${getPresetMeta(a.pid).label}" (${fmtIsoShort(a.startDate)}–${fmtIsoShort(a.endDate)}) bị trùng ngày với "${getPresetMeta(b.pid).label}" (${fmtIsoShort(b.startDate)}–${fmtIsoShort(b.endDate)}).`
      };
    }
  }

  const actionLabel = next.mode === 'off' ? 'Tắt giao diện' : next.mode === 'manual' ? 'Bật ngay' : 'Lưu lịch hẹn';
  const detailText = next.mode === 'scheduled'
    ? (next.preset !== 'default'
      ? `${fmtIsoShort(next.schedule.startDate)} – ${fmtIsoShort(next.schedule.endDate)} (Tổng ${enabledList.length} lịch)`
      : `Theo lịch (${enabledList.length} lịch)`)
    : (next.mode === 'manual' ? getPresetMeta(next.preset).label : 'Về mặc định');

  next.history = [
    {
      at: nowMs,
      by: String(actorName || 'Quản trị viên').slice(0, 60),
      action: actionLabel,
      preset: next.preset,
      detail: detailText.slice(0, 120)
    },
    ...(Array.isArray(prev.history) ? prev.history : [])
  ].slice(0, 10);

  return { ok: true, config: next };
}

export function resolveThemeState(config, nowMs = Date.now()) {
  const c = parseThemeConfig(config);
  if (c.mode === 'off') {
    return { active: false, preset: 'default', status: 'off', nextTransitionAt: null };
  }
  if (c.mode === 'manual') {
    if (c.preset === 'default') {
      return { active: false, preset: 'default', status: 'off', nextTransitionAt: null };
    }
    return { active: true, preset: c.preset, status: 'active', nextTransitionAt: null };
  }

  // mode === 'scheduled'
  const entries = Object.entries(c.schedules || {})
    .filter(([, e]) => e && e.enabled !== false)
    .map(([pid, e]) => ({
      preset: pid,
      ...e,
      startMs: vnDateStartUtcMs(e.startDate),
      endExclusiveMs: vnDateStartUtcMs(e.endDate) + 864e5
    }))
    .sort((a, b) => a.startMs - b.startMs);

  if (!entries.length && c.preset !== 'default') {
    entries.push({
      preset: c.preset,
      enabled: true,
      startDate: c.schedule.startDate,
      endDate: c.schedule.endDate,
      bannerEnabled: c.banner.enabled,
      message: c.banner.message,
      snow: c.effects.snow,
      intensity: c.effects.intensity,
      dock: c.effects.dock,
      startMs: vnDateStartUtcMs(c.schedule.startDate),
      endExclusiveMs: vnDateStartUtcMs(c.schedule.endDate) + 864e5
    });
  }

  const activeEntry = entries.find(e => nowMs >= e.startMs && nowMs < e.endExclusiveMs);
  if (activeEntry) {
    return {
      active: true,
      preset: activeEntry.preset,
      status: 'active',
      nextTransitionAt: activeEntry.endExclusiveMs,
      matchedEntry: activeEntry
    };
  }

  const nextEntry = entries.find(e => nowMs < e.startMs);
  if (nextEntry) {
    return {
      active: false,
      preset: 'default',
      status: 'scheduled',
      nextTransitionAt: nextEntry.startMs,
      nextEntry
    };
  }

  return { active: false, preset: 'default', status: 'ended', nextTransitionAt: null };
}

export function getPublicThemeConfig(cfg, nowMs = Date.now()) {
  const c = parseThemeConfig(cfg && cfg.theme_config);
  const eff = resolveThemeState(c, nowMs);
  const entry = eff.matchedEntry || eff.nextEntry || null;
  const activePreset = eff.active ? eff.preset : 'default';
  const configuredPreset = entry ? entry.preset : c.preset;
  const startAt = entry ? entry.startMs : vnDateStartUtcMs(c.schedule.startDate);
  const endAt = entry ? entry.endExclusiveMs : vnDateStartUtcMs(c.schedule.endDate) + 864e5;
  const banEnabled = entry ? entry.bannerEnabled !== false : c.banner.enabled;
  const banMsg = entry ? entry.message : c.banner.message;
  const snowOn = entry ? !!entry.snow : c.effects.snow;
  const intensity = entry ? (entry.intensity || 'low') : c.effects.intensity;
  const dockOn = entry ? entry.dock !== false : c.effects.dock;

  return {
    preset: activePreset,
    configuredPreset,
    scheduleStartAt: startAt,
    scheduleEndAt: endAt,
    active: eff.active,
    mode: c.mode,
    revision: c.revision,
    allowEmployeeOverride: c.allowEmployeeOverride,
    effects: {
      snow: snowOn,
      intensity,
      dock: dockOn
    },
    banner: {
      enabled: banEnabled && !!banMsg,
      message: banEnabled ? banMsg : ''
    },
    nextTransitionAt: eff.nextTransitionAt,
    serverNow: nowMs
  };
}

export function getThemeAdminConfig(cfg, nowMs = Date.now()) {
  const config = parseThemeConfig(cfg && cfg.theme_config);
  const effective = resolveThemeState(config, nowMs);
  return {
    config,
    effective,
    presets: THEME_PRESET_META,
    serverNow: nowMs
  };
}
