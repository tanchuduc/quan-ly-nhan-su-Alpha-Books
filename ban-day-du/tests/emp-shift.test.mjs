import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const htmlPath = fileURLToPath(new URL('../public/_internal/phan-mem.html', import.meta.url));
const mainJsPath = fileURLToPath(new URL('../public/pm/pm-main.js', import.meta.url));
const pubDir = fileURLToPath(new URL('../public/', import.meta.url));
const html = fs.readFileSync(htmlPath, 'utf8');
const mainJs = fs.readFileSync(mainJsPath, 'utf8');

function extractAllScripts(doc) {
  const out = [];
  for (const m of doc.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const srcMatch = /\bsrc\s*=\s*["']([^"']+)["']/i.exec(m[1] || '');
    if (srcMatch) {
      const cleanPath = srcMatch[1].split('?')[0].replace(/^\/+/, '');
      const fullPath = new URL(cleanPath, 'file:///' + pubDir.replace(/\\/g, '/'));
      out.push(fs.readFileSync(fullPath, 'utf8'));
    } else if (m[2].trim().length > 0) {
      out.push(m[2]);
    }
  }
  return out;
}

function loadShiftRuntime() {
  const start = mainJs.indexOf('var CC_DOW =');
  const end = mainJs.indexOf('/* ---------- Lịch nghỉ lễ, tết theo năm');
  assert.ok(start > 0 && end > start, 'Không tìm thấy block logic chấm công trong pm-main.js');
  const snippet = mainJs.slice(start, end);

  const ctx = {
    CC_NIGHT_RATE: 30,
    CC_OT_MIN: { otRateN: 150, otRateR: 200, otRateH: 300, nightRate: 30 },
    p2: (n) => String(n).padStart(2, '0'),
    cfg: () => ({}),
    refDate: () => '2026-12-18',
    ccDeptCfg: () => ({}),
    pbAncG: () => [],
    ldOf: () => 'Toàn thời gian',
    ccMultiInfo: () => null,
    ccShiftOnDow: (sh) => sh,
  };
  vm.createContext(ctx);
  vm.runInContext(snippet, ctx);
  return ctx;
}

test('Cú pháp JavaScript toàn bộ <script> (inline và external) trong phan-mem.html hợp lệ', () => {
  const scripts = extractAllScripts(html);
  assert.ok(scripts.length > 0, 'Phải có ít nhất 1 thẻ script');
  for (let i = 0; i < scripts.length; i++) {
    assert.doesNotThrow(() => new vm.Script(scripts[i], { filename: `phan-mem-script-${i}.js` }));
  }
});

test('Ca đề xuất hệ thống: tạo không trùng và kế thừa lịch tuần từ ca mặc định', () => {
  const rt = loadShiftRuntime();
  const s = {
    def: 'HC',
    deptShift: {},
    shifts: [
      { id: 'HC', k: 'vp', name: 'Ca hành chính', inT: '08:00', outT: '17:00', bFrom: '12:00', bTo: '13:00', days: { 1: 'f', 2: 'f', 3: 'f', 4: 'f', 5: 'f', 6: 'h', 0: 'o' } }
    ],
    exc: { dept: {}, emp: {} }
  };
  const id1 = rt.ccEnsurePresetShift(s, 'CA-830');
  const id2 = rt.ccEnsurePresetShift(s, 'CA-830');
  assert.equal(id1, 'CA-830');
  assert.equal(id2, 'CA-830');
  assert.equal(s.shifts.filter((x) => x.id === 'CA-830').length, 1);
  const created = s.shifts.find((x) => x.id === 'CA-830');
  assert.equal(created.inT, '08:30');
  assert.equal(created.outT, '17:30');
  assert.equal(created.days[6], 'h');
});

test('Ca riêng sau sinh 7h có ngày hết hạn (shTo): đúng 1 công khi làm 7h và tự về ca phòng ban khi hết hạn', () => {
  const rt = loadShiftRuntime();
  const s = {
    def: 'HC',
    deptShift: { 'Biên tập': 'HC' },
    shifts: [
      { id: 'HC', k: 'vp', name: 'Ca hành chính', inT: '08:00', outT: '17:00', bFrom: '12:00', bTo: '13:00', days: { 1: 'f', 2: 'f', 3: 'f', 4: 'f', 5: 'f', 6: 'o', 0: 'o' } }
    ],
    rule: { lateGrace: 0, earlyGrace: 0, halfBy: 'hours', fullH: 8, halfH: 4, otAfter: 60, otBlock: 30, otRateN: 150, otRateR: 200, otRateH: 300, nightRate: 30, otMode: 'auto' },
    exc: { dept: {}, emp: { NV01: { nc: 0, no: 0, sh: 'SS-MUON1H', shTo: '2026-12-15', note: 'Sau sinh 6 tháng' } } }
  };
  rt.ccEnsurePresetShift(s, 'SS-MUON1H');

  // Trong thời hạn (2026-12-15): áp dụng SS-MUON1H (09:00-17:00, 7h)
  const shActive = rt.ccShiftOf(s, 'Biên tập', 'NV01', '2026-12-15');
  assert.equal(shActive.id, 'SS-MUON1H');
  const resActive = rt.ccCalcDay(s, shActive, '09:00', '17:00', 'work', 'f', {}, s.rule);
  assert.equal(resActive.late, 0);
  assert.equal(resActive.early, 0);
  assert.equal(resActive.worked, 7);
  assert.equal(resActive.cong, 1);
  assert.equal(resActive.code, 'X');

  // Hết hạn (2026-12-16): tự động quay về HC (08:00-17:00)
  const shExpired = rt.ccShiftOf(s, 'Biên tập', 'NV01', '2026-12-16');
  assert.equal(shExpired.id, 'HC');
  const resExpired = rt.ccCalcDay(s, shExpired, '09:00', '17:00', 'work', 'f', {}, s.rule);
  assert.equal(resExpired.late, 60);
});

test('Ca riêng nhà xa (08:30-17:30) và fallback phòng ban cho nhân sự khác', () => {
  const rt = loadShiftRuntime();
  const s = {
    def: 'HC',
    deptShift: { 'Kinh doanh': 'KD' },
    shifts: [
      { id: 'HC', k: 'vp', name: 'Ca hành chính', inT: '08:00', outT: '17:00', bFrom: '12:00', bTo: '13:00', days: { 1: 'f', 2: 'f', 3: 'f', 4: 'f', 5: 'f', 6: 'o', 0: 'o' } },
      { id: 'KD', k: 'vp', name: 'Ca Kinh doanh', inT: '08:00', outT: '17:30', bFrom: '12:00', bTo: '13:30', days: { 1: 'f', 2: 'f', 3: 'f', 4: 'f', 5: 'f', 6: 'o', 0: 'o' } }
    ],
    rule: { lateGrace: 0, earlyGrace: 0, halfBy: 'late', halfLate: 120, halfEarly: 120, otAfter: 60, otBlock: 30, otRateN: 150, otRateR: 200, otRateH: 300, nightRate: 30, otMode: 'auto' },
    exc: { dept: {}, emp: { NV02: { nc: 0, no: 0, sh: 'CA-830', note: 'Nhà xa' } } }
  };
  rt.ccEnsurePresetShift(s, 'CA-830');

  const sh2 = rt.ccShiftOf(s, 'Kinh doanh', 'NV02', '2026-12-18');
  assert.equal(sh2.id, 'CA-830');
  const rOk = rt.ccCalcDay(s, sh2, '08:30', '17:30', 'work', 'f', {}, s.rule);
  assert.equal(rOk.late, 0);
  assert.equal(rOk.cong, 1);

  const rLate = rt.ccCalcDay(s, sh2, '08:45', '17:30', 'work', 'f', {}, s.rule);
  assert.equal(rLate.late, 15);

  // NV03 cùng phòng Kinh doanh nhưng không có ca riêng -> dùng KD
  const sh3 = rt.ccShiftOf(s, 'Kinh doanh', 'NV03', '2026-12-18');
  assert.equal(sh3.id, 'KD');
});
