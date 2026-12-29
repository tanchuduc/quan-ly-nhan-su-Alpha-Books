// Alpha Books HRM — Seasonal Theme Configuration & Schedule Resolver (UTC+7)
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
    label: 'Sinh nhật Alpha Books · Tháng 1/2027',
    description: 'Cam Alpha rực rỡ, bánh sinh nhật tri thức, bóng bay & pháo giấy',
    defaultMessage: 'Mừng sinh nhật Alpha Books - Cùng nhau viết tiếp hành trình tri thức.',
    defaultSchedule: { startDate: '2027-01-04', endDate: '2027-01-22' },
    effectLabel: 'Pháo giấy rực rỡ & ánh kim lấp lánh'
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
  schemaVersion: 1,
  revision: 1,
  preset: 'xmas-2026',
  mode: 'off', // 'off' | 'manual' | 'scheduled'
  schedule: {
    startDate: '2026-12-20',
    endDate: '2026-12-26',
    timezone: 'Asia/Ho_Chi_Minh'
  },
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
  return base;
}

export function validateThemeInput(input, currentConfig) {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Dữ liệu cấu hình theme không hợp lệ.' };
  }
  const next = cloneDefault();
  next.revision = (currentConfig && currentConfig.revision ? currentConfig.revision : 1) + 1;

  if (!THEME_PRESETS.includes(input.preset)) {
    return { ok: false, error: 'Preset giao diện không nằm trong danh sách hỗ trợ.' };
  }
  next.preset = input.preset;

  if (!['off', 'manual', 'scheduled'].includes(input.mode)) {
    return { ok: false, error: 'Chế độ kích hoạt không hợp lệ (off / manual / scheduled).' };
  }
  next.mode = input.mode;

  const sch = input.schedule && typeof input.schedule === 'object' ? input.schedule : (currentConfig || DEFAULT_THEME_CONFIG).schedule;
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

  return { ok: true, config: next };
}

export function resolveThemeState(config, nowMs = Date.now()) {
  const c = parseThemeConfig(config);
  if (c.mode === 'off' || c.preset === 'default') {
    return { active: false, preset: 'default', status: 'off', nextTransitionAt: null };
  }
  if (c.mode === 'manual') {
    return { active: true, preset: c.preset, status: 'active', nextTransitionAt: null };
  }
  // mode === 'scheduled'
  const startMs = vnDateStartUtcMs(c.schedule.startDate);
  const endExclusiveMs = vnDateStartUtcMs(c.schedule.endDate) + 864e5;
  if (nowMs < startMs) {
    return { active: false, preset: 'default', status: 'scheduled', nextTransitionAt: startMs };
  }
  if (nowMs < endExclusiveMs) {
    return { active: true, preset: c.preset, status: 'active', nextTransitionAt: endExclusiveMs };
  }
  return { active: false, preset: 'default', status: 'ended', nextTransitionAt: null };
}

export function getPublicThemeConfig(cfg, nowMs = Date.now()) {
  const c = parseThemeConfig(cfg && cfg.theme_config);
  const eff = resolveThemeState(c, nowMs);
  return {
    preset: eff.active ? eff.preset : 'default',
    configuredPreset: c.preset,
    scheduleStartAt: vnDateStartUtcMs(c.schedule.startDate),
    scheduleEndAt: vnDateStartUtcMs(c.schedule.endDate) + 864e5,
    active: eff.active,
    mode: c.mode,
    revision: c.revision,
    allowEmployeeOverride: c.allowEmployeeOverride,
    effects: {
      snow: c.effects.snow,
      intensity: c.effects.intensity,
      dock: c.effects.dock
    },
    banner: {
      enabled: c.banner.enabled && !!c.banner.message,
      message: c.banner.enabled ? c.banner.message : ''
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
