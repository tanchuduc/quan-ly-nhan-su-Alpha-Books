import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
const source = await readFile(new URL('../src/theme-config.js', import.meta.url), 'utf8');
const { getPublicThemeConfig, resolveThemeState, validateThemeInput } = await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));
const config = { preset: 'xmas-2026', mode: 'scheduled', schedule: { startDate: '2026-12-20', endDate: '2026-12-26' }, banner: { enabled: true, message: 'Giáng sinh an lành' } };
test('schedule uses inclusive Vietnamese dates and exclusive end instant', () => {
  const start = Date.parse('2026-12-19T17:00:00Z');
  const end = Date.parse('2026-12-26T17:00:00Z');
  assert.equal(resolveThemeState(config, start - 1).active, false);
  assert.equal(resolveThemeState(config, start).active, true);
  assert.equal(resolveThemeState(config, end - 1).active, true);
  assert.equal(resolveThemeState(config, end).active, false);
});
test('pre-start payload retains assets and both boundaries for automatic activation and expiry', () => {
  const boot = getPublicThemeConfig({ theme_config: config }, Date.parse('2026-12-01T00:00:00Z'));
  assert.equal(boot.active, false);
  assert.equal(boot.configuredPreset, 'xmas-2026');
  assert.equal(boot.banner.message, config.banner.message);
  assert.equal(boot.scheduleStartAt, Date.parse('2026-12-19T17:00:00Z'));
  assert.equal(boot.scheduleEndAt, Date.parse('2026-12-26T17:00:00Z'));
  assert.equal(boot.nextTransitionAt, boot.scheduleStartAt);
});
test('manual and disabled modes do not depend on schedule date', () => {
  assert.equal(resolveThemeState({ ...config, mode: 'manual' }, 0).active, true);
  assert.equal(resolveThemeState({ ...config, mode: 'off' }, Date.parse('2026-12-22')).active, false);
});
test('invalid date/order rejected, omitted current config safe', () => {
  assert.equal(validateThemeInput({ ...config, schedule: { startDate: '2026-02-30', endDate: '2026-12-26' } }).ok, false);
  assert.equal(validateThemeInput({ ...config, schedule: { startDate: '2026-12-27', endDate: '2026-12-26' } }).ok, false);
  assert.equal(validateThemeInput({ preset: 'xmas-2026', mode: 'manual' }).ok, true);
  assert.equal(validateThemeInput({ preset: 'newyear-2027', mode: 'scheduled', schedule: { startDate: '2026-12-28', endDate: '2027-01-03' } }).ok, true);
  assert.equal(validateThemeInput({ preset: 'alpha-birthday-2027', mode: 'scheduled', schedule: { startDate: '2027-01-04', endDate: '2027-01-22' } }).ok, true);
  assert.equal(validateThemeInput({ preset: 'tet-2027', mode: 'scheduled', schedule: { startDate: '2027-01-25', endDate: '2027-02-14' } }).ok, true);
});
test('stocking dock menu bar defaults on and can be switched off', () => {
  assert.equal(getPublicThemeConfig({ theme_config: config }, 0).effects.dock, true);
  const off = validateThemeInput({ ...config, effects: { snow: true, dock: false } }, null);
  assert.equal(off.ok, true);
  assert.equal(off.config.effects.dock, false);
  assert.equal(getPublicThemeConfig({ theme_config: JSON.stringify(off.config) }, 0).effects.dock, false);
  assert.equal(validateThemeInput({ ...config, effects: { snow: true } }, null).config.effects.dock, true);
});
