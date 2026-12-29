// Alpha Books HRM — Admin Theme Studio (Visual Preset Picker + Live Mobile Preview)
(function () {
  let currentRevision = null;
  let serverConfig = null;
  let draft = null;
  let isDirty = false;
  let lastEffective = null;

  const VISUAL_META = {
    'default': {
      badge: 'Tiêu chuẩn',
      swatch: 'linear-gradient(135deg, #8F360A 0%, #D95F18 55%, #F47830 100%)',
      btnColor: '#D95F18',
      cardBg: '#FAF6F1',
      title: 'Alpha Books',
      art: '',
      artFramed: false,
      emoji: '☀️',
      defaultMessage: '',
      defaultSchedule: { startDate: '2026-12-18', endDate: '2026-12-27' },
      effectLabel: 'Hiệu ứng lễ hội'
    },
    'xmas-2026': {
      layout: 'classic',
      badge: 'Noel 2026',
      swatch: 'linear-gradient(135deg, #8F1728 0%, #C81E2B 100%)',
      btnColor: '#C81E2B',
      cardBg: '#FAF6F6',
      title: 'Giáng sinh an lành',
      art: '/modules/theme/assets/xmas-books-tree.png',
      artFramed: false,
      emoji: '🎄',
      defaultMessage: 'Giáng sinh an lành - Cùng Alpha lan tỏa tri thức & yêu thương',
      defaultSchedule: { startDate: '2026-12-18', endDate: '2026-12-27' },
      effectLabel: 'Tuyết rơi tinh thể & dây đèn'
    },
    'newyear-2027': {
      layout: 'classic',
      badge: 'Dương lịch 2027',
      swatch: 'linear-gradient(160deg, #ad3200 0%, #c23c00 42%, #d94c05 71%, #ff9b35 100%)',
      btnColor: '#D7101B',
      cardBg: '#FAF6F6',
      title: 'Chào năm mới 2027',
      art: '/modules/theme/assets/new-year-calendar.webp',
      artFramed: false,
      emoji: '🎆',
      defaultMessage: 'Chào năm mới 2027 - Cùng Alpha bước vào năm mới với những mục tiêu lớn hơn!',
      defaultSchedule: { startDate: '2026-12-30', endDate: '2027-01-05' },
      effectLabel: 'Pháo hoa vàng champagne nhẹ'
    },
    'alpha-birthday-2027': {
      layout: 'classic',
      badge: '22 năm Alpha Books',
      swatch: 'linear-gradient(155deg, #973500 0%, #AD4109 50%, #F47B2B 100%)',
      btnColor: '#D7101B',
      cardBg: '#FAF6F6',
      heroBg: 'linear-gradient(155deg, #973500 0%, #AD4109 50%, #DC600E 82%, #F47B2B 100%)',
      title: 'Mừng sinh nhật Alpha Books',
      art: '/modules/theme/assets/birthday-22-books.webp',
      artFramed: false,
      emoji: '🎂',
      defaultMessage: 'Mừng sinh nhật Alpha Books - 22 năm cùng tri thức',
      defaultSchedule: { startDate: '2027-01-19', endDate: '2027-01-24' },
      effectLabel: 'Ánh kim lấp lánh & pháo giấy ngày 21/01'
    },
    'tet-2027': {
      layout: 'classic',
      badge: 'Xuân Đinh Mùi',
      swatch: 'linear-gradient(155deg, #963400 0%, #a43b05 44%, #d85406 78%, #f47b2b 100%)',
      btnColor: '#D7101B',
      cardBg: '#FAF6F6',
      title: 'Chúc mừng năm mới',
      art: '/modules/theme/assets/goat-books-lixi.webp',
      artFramed: false,
      emoji: '🧧',
      defaultMessage: 'Chúc mừng năm mới - Xuân Đinh Mùi 2027 - An khang – Thịnh vượng',
      defaultSchedule: { startDate: '2027-01-29', endDate: '2027-02-14' },
      effectLabel: 'Ánh sáng lấp lánh & cánh mai rơi'
    }
  };

  let presetsMeta = [
    { id: 'default', label: 'Mặc định Alpha Books', description: 'Giao diện tiêu chuẩn quanh năm' },
    { id: 'xmas-2026', label: 'Giáng sinh 2026 · Đỏ & Trắng', description: 'Đỏ Giáng sinh, tuyết rơi & sách quà tặng' },
    { id: 'newyear-2027', label: 'Tết Dương lịch 2027', description: 'Gradient cam Alpha rực rỡ, pháo hoa vàng champagne, đường chân trời thành phố & lịch 2027' },
    { id: 'alpha-birthday-2027', label: 'Sinh nhật Alpha Books · Tháng 1/2027', description: 'Cam Alpha rực rỡ, bánh sinh nhật tri thức, bóng bay & pháo giấy' },
    { id: 'tet-2027', label: 'Tết Âm lịch · Xuân Đinh Mùi 2027', description: 'Gradient cam Alpha, dê vàng Đinh Mùi, hoa mai rực rỡ & bao lì xì khai xuân' }
  ];

  function injectStyles() {
    if (document.getElementById('ab-theme-admin-css')) return;
    const style = document.createElement('style');
    style.id = 'ab-theme-admin-css';
    style.textContent = `
      .ab-ts-card { padding: 20px 22px; }
      .ab-ts-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; padding-bottom: 14px; border-bottom: 1px solid var(--line, #E6E0D8); }
      .ab-ts-head h3 { margin: 0 0 4px; font-size: 16px; font-weight: 700; color: var(--ink, #1E1C1A); }
      .ab-ts-head p { margin: 0; font-size: 13px; color: var(--muted, #6B6560); }
      .ab-ts-pill { display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 999px; font-size: 12px; font-weight: 700; white-space: nowrap; }
      .ab-ts-pill.on { background: rgba(22, 163, 74, 0.12); color: #15803D; }
      .ab-ts-pill.sch { background: rgba(217, 119, 6, 0.14); color: #B45309; }
      .ab-ts-pill.off { background: var(--surface-2, #F3F0EC); color: var(--muted, #6B6560); }

      .ab-ts-grid { display: grid; grid-template-columns: minmax(0, 1.45fr) 276px; gap: 22px; margin-top: 16px; align-items: start; }
      @media (max-width: 900px) { .ab-ts-grid { grid-template-columns: 1fr; } }

      .ab-ts-sec { margin-bottom: 16px; }
      .ab-ts-sec:last-child { margin-bottom: 0; }
      .ab-ts-lbl { display: flex; align-items: center; justify-content: space-between; font-size: 12.5px; font-weight: 700; color: var(--ink, #1E1C1A); margin-bottom: 8px; letter-spacing: 0.01em; }
      .ab-ts-lbl small { font-weight: 500; color: var(--muted, #6B6560); }

      /* Visual Preset Cards */
      .ab-ts-presets { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
      @media (max-width: 560px) { .ab-ts-presets { grid-template-columns: 1fr; } }
      .ab-ts-pcard { position: relative; text-align: left; padding: 0; border-radius: 14px; border: 1.5px solid var(--line, #E6E0D8); background: var(--surface, #FFFFFF); overflow: hidden; cursor: pointer; transition: border-color .16s, box-shadow .16s, transform .12s; display: flex; flex-direction: column; font-family: inherit; color: var(--ink, #1E1C1A); }
      .ab-ts-pcard:hover { border-color: var(--pri, #D95F18); transform: translateY(-1px); }
      .ab-ts-pcard.sel { border-color: var(--pri, #D95F18); box-shadow: 0 0 0 3px rgba(217, 95, 24, 0.16); }
      .ab-ts-pswatch { height: 42px; padding: 0 12px; display: flex; align-items: center; justify-content: space-between; color: #FFFFFF; }
      .ab-ts-pbadge { font-size: 10.5px; font-weight: 700; padding: 2px 8px; border-radius: 999px; background: rgba(0, 0, 0, 0.24); backdrop-filter: blur(4px); }
      .ab-ts-pcheck { width: 20px; height: 20px; border-radius: 999px; background: #FFFFFF; color: #15803D; display: grid; place-items: center; font-size: 12px; font-weight: 800; box-shadow: 0 2px 6px rgba(0,0,0,0.2); opacity: 0; transform: scale(0.8); transition: all .15s; }
      .ab-ts-pcard.sel .ab-ts-pcheck { opacity: 1; transform: scale(1); }
      .ab-ts-pbody { padding: 10px 12px 11px; display: flex; flex-direction: column; gap: 3px; }
      .ab-ts-pbody b { font-size: 13px; line-height: 1.3; }
      .ab-ts-pbody span { font-size: 11.5px; color: var(--muted, #6B6560); line-height: 1.35; }

      /* Segmented Control */
      .ab-ts-seg { display: inline-grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 4px; border-radius: 12px; background: var(--surface-2, #F3F0EC); border: 1px solid var(--line, #E6E0D8); width: 100%; box-sizing: border-box; }
      .ab-ts-seg button { border: 0; background: transparent; color: var(--muted, #6B6560); font-size: 12.5px; font-weight: 600; padding: 8px 10px; border-radius: 9px; cursor: pointer; transition: all .15s; font-family: inherit; }
      .ab-ts-seg button.on { background: var(--surface, #FFFFFF); color: var(--ink, #1E1C1A); box-shadow: 0 1px 4px rgba(0,0,0,0.08); font-weight: 700; }

      /* Schedule Panel */
      .ab-ts-sch { margin-top: 10px; padding: 12px 14px; border-radius: 12px; background: var(--surface-2, #F7F4F0); border: 1px solid var(--line, #E6E0D8); display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      .ab-ts-sch label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 600; color: var(--muted, #6B6560); }
      .ab-ts-sch-note { grid-column: 1 / -1; font-size: 11.5px; color: var(--muted, #6B6560); }

      /* Options Box */
      .ab-ts-opts { display: flex; flex-direction: column; gap: 10px; padding: 12px 14px; border-radius: 12px; background: var(--surface-2, #F7F4F0); border: 1px solid var(--line, #E6E0D8); }
      .ab-ts-optrow { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; font-size: 13px; color: var(--ink, #1E1C1A); }
      .ab-ts-optrow label { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; }
      .ab-ts-mini-seg { display: inline-flex; gap: 2px; padding: 2px; border-radius: 8px; background: var(--surface, #FFFFFF); border: 1px solid var(--line, #E6E0D8); }
      .ab-ts-mini-seg button { border: 0; background: transparent; padding: 4px 10px; border-radius: 6px; font-size: 11.5px; font-weight: 600; color: var(--muted, #6B6560); cursor: pointer; font-family: inherit; }
      .ab-ts-mini-seg button.on { background: var(--pri, #D95F18); color: #FFFFFF; }
      .ab-ts-schlist { margin-top: 10px; display: flex; flex-direction: column; gap: 6px; }
      .ab-ts-schlist-hd { font-size: 11.5px; font-weight: 700; color: var(--muted, #6B6560); text-transform: uppercase; letter-spacing: .03em; }
      .ab-ts-schitem { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 10px; border-radius: 10px; border: 1px solid var(--line, #E5DDD3); background: #FFFFFF; font-size: 12px; }
      .ab-ts-schitem.cur { border-color: var(--pri, #D95F18); background: #FFF9F4; }
      .ab-ts-schmeta { min-width: 0; display: flex; flex-direction: column; gap: 2px; }
      .ab-ts-schmeta b { font-size: 12.5px; color: var(--text, #1F1C18); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .ab-ts-schmeta span { font-size: 11.5px; color: var(--muted, #6B6560); }
      .ab-ts-schacts { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
      .ab-ts-tag { font-size: 10.5px; font-weight: 700; padding: 2px 7px; border-radius: 999px; }
      .ab-ts-tag.run { background: #E7F5EC; color: #166534; }
      .ab-ts-tag.wait { background: #FEF3C7; color: #92400E; }
      .ab-ts-tag.done { background: #F3EFE9; color: #6B6560; }
      .ab-ts-mini { border: 1px solid var(--line, #E5DDD3); background: #FFFFFF; color: var(--text, #1F1C18); border-radius: 7px; padding: 3px 8px; font-size: 11px; font-weight: 600; cursor: pointer; }
      .ab-ts-mini.del { color: #B91C1C; border-color: #FECACA; }
      .ab-ts-hist { margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--line, #E5DDD3); }
      .ab-ts-hist-hd { font-size: 12px; font-weight: 700; color: var(--text, #1F1C18); margin-bottom: 6px; }
      .ab-ts-hlist { display: flex; flex-direction: column; gap: 4px; max-height: 150px; overflow-y: auto; }
      .ab-ts-hitem { display: flex; justify-content: space-between; gap: 10px; font-size: 11.5px; color: var(--muted, #6B6560); padding: 4px 8px; background: var(--soft, #FAF6F1); border-radius: 7px; }
      .ab-ts-hitem b { color: var(--text, #1F1C18); font-weight: 600; }

      /* Greeting Input */
      .ab-ts-msgwrap { display: flex; flex-direction: column; gap: 6px; }
      .ab-ts-msghead { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
      .ab-ts-reset-lnk { border: 0; background: none; padding: 0; font-size: 12px; font-weight: 600; color: var(--pri, #D95F18); cursor: pointer; text-decoration: underline; font-family: inherit; }

      /* Live Mini Mobile Preview */
      .ab-ts-pvcol { display: flex; flex-direction: column; align-items: center; gap: 8px; }
      .ab-ts-pvcap { font-size: 11.5px; font-weight: 600; color: var(--muted, #6B6560); text-align: center; }
      .ab-ts-phone { width: 268px; border-radius: 28px; border: 6px solid #1E1C1A; background: #FAF6F6; overflow: hidden; box-shadow: 0 14px 32px -12px rgba(0, 0, 0, 0.25); user-select: none; }
      .ab-ts-ph-hero { position: relative; padding: 14px 14px 34px; color: #FFFFFF; }
      .ab-ts-ph-lights { display: flex; justify-content: space-between; padding: 0 4px 8px; opacity: 0.92; }
      .ab-ts-ph-lights i { width: 6px; height: 8px; border-radius: 999px; display: block; box-shadow: 0 0 6px currentColor; }
      .ab-ts-ph-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 10px; opacity: 0.9; }
      .ab-ts-ph-hi { font-size: 13px; font-weight: 800; margin-top: 2px; }
      .ab-ts-ph-clk { font-size: 26px; font-weight: 800; letter-spacing: -0.03em; margin: 6px 0 8px; line-height: 1; }
      .ab-ts-ph-wish { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 6px 8px; border-radius: 10px; background: rgba(0, 0, 0, 0.18); border: 1px solid rgba(255, 232, 168, 0.4); }
      .ab-ts-ph-wish-tx { flex: 1; min-width: 0; }
      .ab-ts-ph-wish-tx b { display: block; font-size: 10.5px; color: #FFE8A8; line-height: 1.25; }
      .ab-ts-ph-wish-tx span { display: block; font-size: 9.5px; color: rgba(255,255,255,0.95); line-height: 1.3; margin-top: 2px; }
      .ab-ts-ph-wish img { width: 50px; height: 38px; object-fit: contain; flex: none; border-radius: 6px; }
      .ab-ts-ph-wish img.framed { background: #FFFFFF; padding: 2px; }
      .ab-ts-ph-body { padding: 0 12px 14px; margin-top: -22px; position: relative; z-index: 2; }
      .ab-ts-ph-card { background: #FFFFFF; border-radius: 14px; padding: 12px; border: 1px solid #EAE2E4; box-shadow: 0 4px 12px rgba(0,0,0,0.06); }
      .ab-ts-ph-clbl { font-size: 9px; font-weight: 700; color: #6B6560; letter-spacing: 0.04em; text-transform: uppercase; }
      .ab-ts-ph-btn { margin-top: 10px; width: 100%; padding: 9px 10px; border-radius: 10px; color: #FFFFFF; font-size: 11.5px; font-weight: 700; text-align: center; }

      /* Modern Editorial Preview Styles */
      .ab-ts-ed-hd { padding: 12px 12px 8px; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
      .ab-ts-ed-hd-tx small { display: block; font-size: 9px; color: #6B6560; font-weight: 600; }
      .ab-ts-ed-hd-tx b { display: block; font-size: 12.5px; color: #1E1C1A; font-weight: 800; line-height: 1.25; }
      .ab-ts-ed-av { width: 24px; height: 24px; border-radius: 999px; background: #FFF0E5; color: #C84E14; font-size: 9.5px; font-weight: 800; display: grid; place-items: center; flex: none; }
      .ab-ts-ed-banner { margin: 0 10px 10px; border-radius: 14px; position: relative; overflow: hidden; min-height: 86px; display: flex; align-items: center; box-shadow: 0 6px 14px -6px rgba(0,0,0,0.22); }
      .ab-ts-ed-banner img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: right center; }
      .ab-ts-ed-scrim { position: absolute; inset: 0; }
      .ab-ts-ed-btx { position: relative; z-index: 2; padding: 10px 11px; max-width: 60%; }
      .ab-ts-ed-btx b { display: block; font-size: 11.5px; font-weight: 800; line-height: 1.15; }
      .ab-ts-ed-btx em { display: block; font-style: normal; font-weight: 800; font-size: 10px; margin-top: 1px; }
      .ab-ts-ed-btx em.big { font-size: 17px; line-height: 1.05; }
      .ab-ts-ed-btx span { display: block; font-size: 8.5px; line-height: 1.3; margin-top: 3px; }
      .ab-ts-ed-body { padding: 0 10px 12px; }
      .ab-ts-ed-clk { font-size: 22px; font-weight: 800; letter-spacing: -0.03em; color: #1E1C1A; line-height: 1.05; margin: 6px 0 2px; }
      .ab-ts-ed-sub { font-size: 9px; color: #6B6560; }

      /* Footer Action Bar */
      .ab-ts-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--line, #E6E0D8); }
      .ab-ts-fb { font-size: 12.5px; color: var(--muted, #6B6560); }
      .ab-ts-fb.dirty { color: #B45309; font-weight: 600; }
      .ab-ts-fb.ok { color: #15803D; font-weight: 600; }
      .ab-ts-fb.err { color: #B91C1C; font-weight: 600; }
      .ab-ts-acts { display: flex; align-items: center; gap: 8px; }
    `;
    document.head.appendChild(style);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  }

  function fmtDateVi(iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
    const [y, m, d] = iso.split('-');
    return d + '/' + m + '/' + y;
  }

  function fmtTimeVi(ts) {
    if (!ts) return '';
    try {
      return new Intl.DateTimeFormat('vi-VN', {
        timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
      }).format(new Date(ts));
    } catch { return ''; }
  }

  function vnTodayIso() {
    try {
      const p = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(new Date());
      const g = t => (p.find(x => x.type === t) || {}).value || '';
      return g('year') + '-' + g('month') + '-' + g('day');
    } catch { return new Date().toISOString().slice(0, 10); }
  }

  function syncDraftToSchedules(d) {
    if (!d || d.mode !== 'scheduled' || !d.preset || d.preset === 'default') return;
    if (!d.schedules || typeof d.schedules !== 'object') d.schedules = {};
    d.schedules[d.preset] = {
      enabled: true,
      startDate: d.schedule.startDate,
      endDate: d.schedule.endDate,
      bannerEnabled: d.banner.enabled,
      message: d.banner.message,
      snow: d.effects.snow,
      intensity: d.effects.intensity,
      dock: d.effects.dock
    };
  }

  function getMeta(id) {
    const serverP = presetsMeta.find(p => p.id === id) || {};
    const vis = VISUAL_META[id] || VISUAL_META['default'];
    return { ...vis, ...serverP };
  }

  function statusPillHtml(eff) {
    if (!eff) return '<span class="ab-ts-pill off">Đang tải...</span>';
    if (eff.status === 'active') return '<span class="ab-ts-pill on">● Đang bật trên App Nhân viên</span>';
    if (eff.status === 'scheduled') return '<span class="ab-ts-pill sch">● Đã lên lịch tự động</span>';
    if (eff.status === 'ended') return '<span class="ab-ts-pill off">● Đã hết lịch</span>';
    return '<span class="ab-ts-pill off">● Đang tắt</span>';
  }

  function buildPreviewHtml(d) {
    const isEffectiveOff = d.mode === 'off' || d.preset === 'default';
    const meta = getMeta(isEffectiveOff ? 'default' : d.preset);
    const parts = String(d.banner.message || meta.defaultMessage || '').split(/\s*[-–—]\s*/);
    const wishTitle = parts.length > 1 ? parts[0].trim() : meta.title;
    const wishSub = parts.length > 1 ? parts.slice(1).join(' - ').trim() : (d.banner.message || '');

    if (!isEffectiveOff && meta.layout === 'editorial') {
      const bannerHtml = d.banner.enabled
        ? '<div class="ab-ts-ed-banner" style="background:' + esc(meta.ebBg) + '">' +
            '<img src="' + esc(meta.art) + '" alt="">' +
            '<div class="ab-ts-ed-scrim" style="background:' + esc(meta.ebScrim) + '"></div>' +
            '<div class="ab-ts-ed-btx">' +
              '<b style="color:' + esc(meta.ebTitle) + '">' + esc(meta.title) + '</b>' +
              (meta.accentText ? '<em class="' + (meta.accentBig ? 'big' : '') + '" style="color:' + esc(meta.ebAccent) + '">' + esc(meta.accentText) + '</em>' : '') +
              '<span style="color:' + esc(meta.ebSub) + '">' + esc(wishSub) + '</span>' +
            '</div>' +
          '</div>'
        : '';

      return (
        '<div class="ab-ts-phone" style="background:' + esc(meta.cardBg) + '">' +
          '<div class="ab-ts-ed-hd">' +
            '<div class="ab-ts-ed-hd-tx"><small>' + esc(meta.heroTag || 'Thứ sáu, 18 tháng 12') + '</small><b>Chào buổi sáng, Minh Anh</b></div>' +
            '<div class="ab-ts-ed-av">MA</div>' +
          '</div>' +
          bannerHtml +
          '<div class="ab-ts-ed-body">' +
            '<div class="ab-ts-ph-card">' +
              '<div style="display:flex;align-items:center;justify-content:space-between;gap:4px">' +
                '<div class="ab-ts-ph-clbl">Chấm công hôm nay</div>' +
                '<div style="padding:2px 6px;border-radius:999px;background:#EAF7EE;color:#15803D;font-size:8.5px;font-weight:700">● Văn phòng</div>' +
              '</div>' +
              '<div class="ab-ts-ed-clk">08:25</div>' +
              '<div class="ab-ts-ed-sub">Sẵn sàng bắt đầu ngày mới</div>' +
              '<div class="ab-ts-ph-btn" style="background:' + esc(meta.btnColor) + '">Chấm vào ca</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="ab-ts-pvcap">Xem trước App Nhân viên (Chế độ sáng)</div>'
      );
    }

    const lightsHtml = !isEffectiveOff && d.effects.snow
      ? '<div class="ab-ts-ph-lights">' +
          '<i style="background:#FF9980;color:#FF9980"></i>' +
          '<i style="background:#FFE5A2;color:#FFE5A2"></i>' +
          '<i style="background:#A3ECB5;color:#A3ECB5"></i>' +
          '<i style="background:#BCEAFF;color:#BCEAFF"></i>' +
          '<i style="background:#FFE5A2;color:#FFE5A2"></i>' +
          '<i style="background:#FF9980;color:#FF9980"></i>' +
          '<i style="background:#FFE5A2;color:#FFE5A2"></i>' +
        '</div>'
      : '';

    const wishHtml = !isEffectiveOff && d.banner.enabled
      ? '<div class="ab-ts-ph-wish">' +
          '<div class="ab-ts-ph-wish-tx"><b>' + esc(meta.emoji + ' ' + wishTitle) + '</b><span>' + esc(wishSub) + '</span></div>' +
          (meta.art ? '<img class="' + (meta.artFramed ? 'framed' : '') + '" src="' + esc(meta.art) + '" alt="">' : '') +
        '</div>'
      : '';

    return (
      '<div class="ab-ts-phone" style="background:' + esc(meta.cardBg) + '">' +
        '<div class="ab-ts-ph-hero" style="background:' + esc(meta.swatch) + '">' +
          lightsHtml +
          '<div class="ab-ts-ph-top"><span>Thứ sáu, 18 tháng 12</span><span>Alpha Books</span></div>' +
          '<div class="ab-ts-ph-hi">Chào buổi sáng, Minh Anh</div>' +
          '<div class="ab-ts-ph-clk">08:25</div>' +
          wishHtml +
        '</div>' +
        '<div class="ab-ts-ph-body">' +
          '<div class="ab-ts-ph-card">' +
            '<div class="ab-ts-ph-clbl">CHẤM CÔNG HÔM NAY</div>' +
            '<div style="margin-top:6px;display:inline-block;padding:2px 8px;border-radius:999px;background:#EAF7EE;color:#15803D;font-size:10px;font-weight:700">● Trong mạng văn phòng</div>' +
            '<div class="ab-ts-ph-btn" style="background:' + esc(meta.btnColor) + '">Chấm vào ca</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="ab-ts-pvcap">' + (isEffectiveOff ? 'Xem trước: Giao diện tiêu chuẩn' : 'Xem trước App Nhân viên (Chế độ sáng)') + '</div>'
    );
  }

  function updatePreviewAndDirty(host) {
    const pv = host.querySelector('#abTsPreview');
    if (pv && draft) pv.innerHTML = buildPreviewHtml(draft);
    const fb = host.querySelector('#abThFeedback');
    if (fb && isDirty) {
      fb.className = 'ab-ts-fb dirty';
      fb.textContent = 'Có thay đổi chưa lưu — bấm "Lưu & Áp dụng" để cập nhật.';
    }
    const cnt = host.querySelector('#abTsCharCnt');
    if (cnt && draft) cnt.textContent = (draft.banner.message || '').length + '/160';
  }

  function renderCard(host, data, errMsg, feedbackOverride) {
    if (!host) return;
    injectStyles();

    if (typeof window.QTT_SV === 'undefined' || !window.QTT_SV) {
      host.innerHTML =
        '<div class="card ab-ts-card"><div class="ab-ts-head"><div><h3>Giao diện App Nhân viên theo mùa</h3><p>Chế độ xem trước trên trình duyệt chưa kết nối máy chủ. Tính năng này hoạt động trên bản đầy đủ có máy chủ.</p></div></div></div>';
      return;
    }
    if (errMsg) {
      host.innerHTML =
        '<div class="card ab-ts-card"><div class="ab-ts-head"><div><h3>Giao diện App Nhân viên theo mùa</h3><p class="st-red">' + esc(errMsg) + '</p></div></div></div>';
      return;
    }
    if (!data || !data.config) {
      host.innerHTML = '<div class="card ab-ts-card"><div class="ab-ts-head"><div><h3>Giao diện App Nhân viên theo mùa</h3><p>Đang tải cấu hình...</p></div></div></div>';
      return;
    }

    serverConfig = JSON.parse(JSON.stringify(data.config));
    draft = JSON.parse(JSON.stringify(data.config));
    currentRevision = data.config.revision;
    lastEffective = data.effective;
    isDirty = false;
    if (Array.isArray(data.presets) && data.presets.length) presetsMeta = data.presets;

    renderDraft(host, feedbackOverride);
  }

  function renderDraft(host, feedbackOverride) {
    const d = draft;
    const curMeta = getMeta(d.preset);
    const isSeasonal = d.preset !== 'default';

    const presetCardsHtml = presetsMeta.map(p => {
      const m = getMeta(p.id);
      const sel = d.preset === p.id;
      return (
        '<button type="button" class="ab-ts-pcard' + (sel ? ' sel' : '') + '" data-ab-preset="' + esc(p.id) + '">' +
          '<div class="ab-ts-pswatch" style="background:' + esc(m.swatch) + (m.swatchDarkText ? ';color:#1E1C1A' : '') + '">' +
            '<span class="ab-ts-pbadge"' + (m.swatchDarkText ? ' style="background:rgba(255,255,255,0.65);color:#1E1C1A"' : '') + '>' + esc(m.emoji + ' ' + m.badge) + '</span>' +
            '<span class="ab-ts-pcheck" aria-hidden="true">✓</span>' +
          '</div>' +
          '<div class="ab-ts-pbody">' +
            '<b>' + esc(p.label) + '</b>' +
            '<span>' + esc(p.description || '') + '</span>' +
          '</div>' +
        '</button>'
      );
    }).join('');

    const todayIso = vnTodayIso();
    const schEntries = Object.entries(d.schedules || {})
      .filter(([, e]) => e && e.enabled !== false && e.startDate && e.endDate)
      .sort((a, b) => a[1].startDate.localeCompare(b[1].startDate));

    const schListHtml = schEntries.length
      ? '<div class="ab-ts-schlist">' +
          '<div class="ab-ts-schlist-hd">Các lịch đã hẹn (' + schEntries.length + ' dịp · giờ Việt Nam)</div>' +
          schEntries.map(([pid, e]) => {
            const pm = getMeta(pid);
            const stCls = todayIso < e.startDate ? 'wait' : todayIso <= e.endDate ? 'run' : 'done';
            const stTxt = stCls === 'wait' ? 'Chờ tới lịch' : stCls === 'run' ? 'Đang chạy' : 'Đã qua';
            return (
              '<div class="ab-ts-schitem' + (pid === d.preset ? ' cur' : '') + '">' +
                '<div class="ab-ts-schmeta">' +
                  '<b>' + esc(pm.emoji + ' ' + pm.label) + '</b>' +
                  '<span>' + esc(fmtDateVi(e.startDate)) + ' → ' + esc(fmtDateVi(e.endDate)) + '</span>' +
                '</div>' +
                '<div class="ab-ts-schacts">' +
                  '<span class="ab-ts-tag ' + stCls + '">' + stTxt + '</span>' +
                  (pid !== d.preset ? '<button type="button" class="ab-ts-mini" data-ab-sch-edit="' + esc(pid) + '">Sửa</button>' : '') +
                  '<button type="button" class="ab-ts-mini del" data-ab-sch-del="' + esc(pid) + '">Xóa</button>' +
                '</div>' +
              '</div>'
            );
          }).join('') +
        '</div>'
      : '';

    const schHtml = d.mode === 'scheduled'
      ? '<div class="ab-ts-sch">' +
          '<label>Từ ngày<input id="abThStart" type="date" class="inp" value="' + esc(d.schedule.startDate) + '"></label>' +
          '<label>Đến hết ngày<input id="abThEnd" type="date" class="inp" value="' + esc(d.schedule.endDate) + '"></label>' +
          '<div class="ab-ts-sch-note">Tự động bật từ 00:00 ngày <b>' + esc(fmtDateVi(d.schedule.startDate)) + '</b> đến hết <b>' + esc(fmtDateVi(d.schedule.endDate)) + '</b> (giờ Việt Nam).</div>' +
        '</div>' + schListHtml
      : schListHtml;

    const histList = Array.isArray(d.history) ? d.history : [];
    const histHtml = histList.length
      ? '<div class="ab-ts-hist">' +
          '<div class="ab-ts-hist-hd">Lịch sử lưu cấu hình gần đây</div>' +
          '<div class="ab-ts-hlist">' +
            histList.map(h => {
              const hm = getMeta(h.preset);
              return '<div class="ab-ts-hitem"><span><b>' + esc(h.action) + '</b> · ' + esc(hm.label) + (h.detail ? ' (' + esc(h.detail) + ')' : '') + '</span><span>' + esc((h.by ? h.by + ' · ' : '') + fmtTimeVi(h.at)) + '</span></div>';
            }).join('') +
          '</div>' +
        '</div>'
      : '';

    const fbClass = feedbackOverride ? feedbackOverride.cls : (isDirty ? 'dirty' : '');
    const fbText = feedbackOverride ? feedbackOverride.text : (isDirty ? 'Có thay đổi chưa lưu — bấm "Lưu & Áp dụng" để cập nhật.' : '');

    host.innerHTML =
      '<div class="card ab-ts-card" id="abSeasonCard">' +
        '<div class="ab-ts-head">' +
          '<div>' +
            '<h3>Giao diện App Nhân viên theo mùa</h3>' +
            '<p>Chỉ áp dụng cho <b>App Nhân viên</b>; trang Quản trị giữ nguyên giao diện tiêu chuẩn. Hết mùa tự khôi phục Sáng/Tối cũ.</p>' +
          '</div>' +
          '<div id="abSeasonStatus">' + statusPillHtml(lastEffective) + '</div>' +
        '</div>' +

        '<div class="ab-ts-grid">' +
          '<div>' +
            '<div class="ab-ts-sec">' +
              '<div class="ab-ts-lbl"><span>1. Chọn giao diện (Preset)</span><small>Chọn dịp để tự gợi ý lịch & câu chúc</small></div>' +
              '<div class="ab-ts-presets">' + presetCardsHtml + '</div>' +
            '</div>' +

            '<div class="ab-ts-sec">' +
              '<div class="ab-ts-lbl"><span>2. Chế độ kích hoạt</span></div>' +
              '<div class="ab-ts-seg" role="radiogroup" aria-label="Chế độ kích hoạt">' +
                '<button type="button" data-ab-mode="off" class="' + (d.mode === 'off' ? 'on' : '') + '">Tắt</button>' +
                '<button type="button" data-ab-mode="manual" class="' + (d.mode === 'manual' ? 'on' : '') + '">Bật ngay</button>' +
                '<button type="button" data-ab-mode="scheduled" class="' + (d.mode === 'scheduled' ? 'on' : '') + '">Theo lịch</button>' +
              '</div>' +
              schHtml +
            '</div>' +

            (isSeasonal ? (
              '<div class="ab-ts-sec">' +
                '<div class="ab-ts-msgwrap">' +
                  '<div class="ab-ts-msghead">' +
                    '<label style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;cursor:pointer">' +
                      '<input type="checkbox" id="abThBanOn"' + (d.banner.enabled ? ' checked' : '') + '> 3. Lời chúc lễ hội trên Hero' +
                    '</label>' +
                    '<div style="display:flex;align-items:center;gap:10px">' +
                      '<button type="button" class="ab-ts-reset-lnk" id="abTsResetMsg">Dùng câu chúc mẫu</button>' +
                      '<small id="abTsCharCnt" style="font-size:11.5px;color:var(--muted,#6B6560)">' + (d.banner.message || '').length + '/160</small>' +
                    '</div>' +
                  '</div>' +
                  '<input id="abThMsg" type="text" maxlength="160" class="inp" style="width:100%" value="' + esc(d.banner.message) + '" placeholder="Tiêu đề - Câu chúc ngắn gọn..."' + (!d.banner.enabled ? ' disabled' : '') + '>' +
                '</div>' +
              '</div>' +

              '<div class="ab-ts-sec">' +
                '<div class="ab-ts-lbl"><span>4. Hiệu ứng & Quyền nhân viên</span></div>' +
                '<div class="ab-ts-opts">' +
                  '<div class="ab-ts-optrow">' +
                    '<label><input type="checkbox" id="abThSnow"' + (d.effects.snow ? ' checked' : '') + '> <span>' + esc(curMeta.effectLabel) + '</span></label>' +
                    '<div class="ab-ts-mini-seg">' +
                      '<button type="button" data-ab-int="low" class="' + (d.effects.intensity === 'low' ? 'on' : '') + '">Nhẹ</button>' +
                      '<button type="button" data-ab-int="medium" class="' + (d.effects.intensity === 'medium' ? 'on' : '') + '">Vừa</button>' +
                    '</div>' +
                  '</div>' +
                  '<div class="ab-ts-optrow">' +
                    '<label><input type="checkbox" id="abThOverride"' + (d.allowEmployeeOverride ? ' checked' : '') + '> Cho phép nhân viên tự chuyển về giao diện tiêu chuẩn</label>' +
                  '</div>' +
                  (d.preset === 'xmas-2026'
                    ? '<div class="ab-ts-optrow">' +
                        '<label title="Thanh menu dưới đáy app nhân viên thành dock đỏ có nắp tuyết, dải kẹo gậy và tất đung đưa. Tắt để dùng thanh menu trắng đơn giản."><input type="checkbox" id="abThDock"' + (d.effects.dock !== false ? ' checked' : '') + '> Menu bar Giáng sinh (tất đung đưa) trên app nhân viên</label>' +
                      '</div>'
                    : '') +
                '</div>' +
              '</div>'
            ) : '') +
          '</div>' +

          '<div class="ab-ts-pvcol" id="abTsPreview">' + buildPreviewHtml(d) + '</div>' +
        '</div>' +

        histHtml +

        '<div class="ab-ts-foot">' +
          '<span id="abThFeedback" class="ab-ts-fb ' + esc(fbClass) + '">' + esc(fbText) + '</span>' +
          '<div class="ab-ts-acts">' +
            (lastEffective && lastEffective.status !== 'off'
              ? '<button type="button" class="btn" id="abThQuickOff">Tắt nhanh</button>'
              : '') +
            '<button type="button" class="btn btn-pri" id="abThSave">Lưu & Áp dụng</button>' +
          '</div>' +
        '</div>' +
      '</div>';

    bindEvents(host);
  }

  function bindEvents(host) {
    // Preset cards
    host.querySelectorAll('[data-ab-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextId = btn.getAttribute('data-ab-preset');
        if (nextId === draft.preset) return;
        const nextMeta = getMeta(nextId);
        const savedSch = draft.schedules && draft.schedules[nextId];
        const knownDefaults = presetsMeta.map(p => (getMeta(p.id).defaultMessage || '').trim());
        const curMsg = (draft.banner.message || '').trim();

        draft.preset = nextId;
        if (nextId !== 'default') {
          if (draft.mode === 'off') draft.mode = 'manual';
          if (savedSch) {
            draft.schedule.startDate = savedSch.startDate;
            draft.schedule.endDate = savedSch.endDate;
            draft.banner.enabled = savedSch.bannerEnabled !== false;
            draft.banner.message = savedSch.message || nextMeta.defaultMessage || '';
            draft.effects.snow = !!savedSch.snow;
            draft.effects.intensity = savedSch.intensity === 'medium' ? 'medium' : 'low';
            draft.effects.dock = savedSch.dock !== false;
          } else {
            if (nextMeta.defaultSchedule) {
              draft.schedule.startDate = nextMeta.defaultSchedule.startDate;
              draft.schedule.endDate = nextMeta.defaultSchedule.endDate;
            }
            if (nextMeta.defaultMessage && (!curMsg || knownDefaults.includes(curMsg))) {
              draft.banner.message = nextMeta.defaultMessage;
            }
          }
          syncDraftToSchedules(draft);
        }
        isDirty = true;
        renderDraft(host);
      });
    });

    // Activation mode segmented buttons
    host.querySelectorAll('[data-ab-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nextMode = btn.getAttribute('data-ab-mode');
        if (nextMode === draft.mode) return;
        draft.mode = nextMode;
        syncDraftToSchedules(draft);
        isDirty = true;
        renderDraft(host);
      });
    });

    // Scheduled list actions (Edit / Delete)
    host.querySelectorAll('[data-ab-sch-edit]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-ab-sch-edit');
        const pBtn = host.querySelector('[data-ab-preset="' + pid + '"]');
        if (pBtn) pBtn.click();
      });
    });
    host.querySelectorAll('[data-ab-sch-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const pid = btn.getAttribute('data-ab-sch-del');
        if (draft.schedules && draft.schedules[pid]) {
          delete draft.schedules[pid];
          isDirty = true;
          renderDraft(host);
        }
      });
    });

    // Intensity mini-segment
    host.querySelectorAll('[data-ab-int]').forEach(btn => {
      btn.addEventListener('click', () => {
        draft.effects.intensity = btn.getAttribute('data-ab-int');
        syncDraftToSchedules(draft);
        isDirty = true;
        renderDraft(host);
      });
    });

    // Date pickers
    const sInp = host.querySelector('#abThStart');
    const eInp = host.querySelector('#abThEnd');
    if (sInp) sInp.addEventListener('change', () => { draft.schedule.startDate = sInp.value; syncDraftToSchedules(draft); isDirty = true; renderDraft(host); });
    if (eInp) eInp.addEventListener('change', () => { draft.schedule.endDate = eInp.value; syncDraftToSchedules(draft); isDirty = true; renderDraft(host); });

    // Banner toggle, reset, and live input
    const banOn = host.querySelector('#abThBanOn');
    const msgInp = host.querySelector('#abThMsg');
    const resetMsg = host.querySelector('#abTsResetMsg');
    if (banOn) banOn.addEventListener('change', () => { draft.banner.enabled = banOn.checked; isDirty = true; renderDraft(host); });
    if (msgInp) msgInp.addEventListener('input', () => { draft.banner.message = msgInp.value; isDirty = true; updatePreviewAndDirty(host); });
    if (resetMsg) resetMsg.addEventListener('click', () => {
      const m = getMeta(draft.preset);
      if (m.defaultMessage) { draft.banner.message = m.defaultMessage; isDirty = true; renderDraft(host); }
    });

    // Effects & Override checkboxes
    const snowCb = host.querySelector('#abThSnow');
    const ovCb = host.querySelector('#abThOverride');
    if (snowCb) snowCb.addEventListener('change', () => { draft.effects.snow = snowCb.checked; isDirty = true; updatePreviewAndDirty(host); });
    if (ovCb) ovCb.addEventListener('change', () => { draft.allowEmployeeOverride = ovCb.checked; isDirty = true; updatePreviewAndDirty(host); });
    const dockCb = host.querySelector('#abThDock');
    if (dockCb) dockCb.addEventListener('change', () => { draft.effects.dock = dockCb.checked; isDirty = true; updatePreviewAndDirty(host); });

    // Quick Off
    const quickOff = host.querySelector('#abThQuickOff');
    if (quickOff) {
      quickOff.addEventListener('click', () => {
        draft.mode = 'off';
        saveToServer(host, 'Đã tắt giao diện lễ hội! App Nhân viên sẽ trở về giao diện tiêu chuẩn.');
      });
    }

    // Save button
    const saveBtn = host.querySelector('#abThSave');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        syncDraftToSchedules(draft);
        saveToServer(host, 'Đã lưu! Nhân viên mở lại ứng dụng sẽ nhận giao diện mới.');
      });
    }
  }

  async function saveToServer(host, successText) {
    const saveBtn = host.querySelector('#abThSave');
    const quickBtn = host.querySelector('#abThQuickOff');
    const fb = host.querySelector('#abThFeedback');
    if (saveBtn) saveBtn.disabled = true;
    if (quickBtn) quickBtn.disabled = true;
    if (fb) { fb.className = 'ab-ts-fb'; fb.textContent = 'Đang lưu lên máy chủ...'; }

    try {
      const res = await fetch('/api/qt/theme', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ expectedRevision: currentRevision, config: draft })
      });
      const j = await res.json();
      if (!res.ok || !j.ok) {
        if (j.config) {
          renderCard(host, j, null, { cls: 'err', text: j.loi || 'Không lưu được cấu hình.' });
        } else if (fb) {
          fb.className = 'ab-ts-fb err';
          fb.textContent = j.loi || 'Không lưu được cấu hình.';
        }
      } else {
        renderCard(host, j, null, { cls: 'ok', text: successText });
      }
    } catch {
      if (fb) { fb.className = 'ab-ts-fb err'; fb.textContent = 'Lỗi kết nối máy chủ.'; }
    } finally {
      const b1 = host.querySelector('#abThSave');
      const b2 = host.querySelector('#abThQuickOff');
      if (b1) b1.disabled = false;
      if (b2) b2.disabled = false;
    }
  }

  async function mount(selector) {
    const host = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!host) return;
    injectStyles();
    if (typeof window.QTT_SV === 'undefined' || !window.QTT_SV) {
      renderCard(host, null);
      return;
    }
    renderCard(host, null);
    try {
      const res = await fetch('/api/qt/theme');
      const j = await res.json();
      if (!res.ok || !j.ok) {
        renderCard(host, null, j.loi || 'Bạn chưa có quyền Quản trị hệ thống để chỉnh giao diện theo mùa.');
        return;
      }
      renderCard(host, j);
    } catch {
      renderCard(host, null, 'Không tải được cấu hình giao diện theo mùa.');
    }
  }

  window.AlphaThemeAdmin = { mount };
})();
