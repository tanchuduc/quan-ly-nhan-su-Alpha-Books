// Alpha Books HRM — Employee App Seasonal Theme Engine (Multi-Preset: Christmas, Birthday, Tet)
(function () {
  const STORAGE_PREFIX = 'alpha.hrm.season.v1.';
  const loadedPresets = new Set();

  const TREE_SVG =
    '<svg class="ab-wish-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M12 2.5L13.2 5.2L16 5.6L13.9 7.5L14.5 10.2L12 8.8L9.5 10.2L10.1 7.5L8 5.6L10.8 5.2L12 2.5Z" fill="#FFE8A8"/>' +
      '<path d="M12 7L6.5 14H9.4L5.5 19.2H18.5L14.6 14H17.5L12 7Z" fill="#3FA365" stroke="#FFE8A8" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<rect x="10.6" y="19.2" width="2.8" height="2.8" rx="0.6" fill="#D4A437"/>' +
    '</svg>';

  const CAKE_SVG =
    '<svg class="ab-wish-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<rect x="4" y="12" width="16" height="8" rx="2" fill="#FFE8A8" stroke="#FFFFFF" stroke-width="1.2"/>' +
      '<path d="M4 15C6 16.8 8 16.8 10 15C12 16.8 14 16.8 16 15C18 16.8 19 16.8 20 15" stroke="#D95F18" stroke-width="1.4" stroke-linecap="round"/>' +
      '<rect x="11" y="7" width="2" height="5" rx="0.8" fill="#FFFFFF"/>' +
      '<path d="M12 3C13.3 4.8 13.5 6 12 7C10.5 6 10.7 4.8 12 3Z" fill="#F2C94C"/>' +
    '</svg>';

  const BLOSSOM_SVG =
    '<svg class="ab-wish-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<circle cx="12" cy="6.5" r="3.2" fill="#FFE5A2"/>' +
      '<circle cx="17.2" cy="10.2" r="3.2" fill="#FFE5A2"/>' +
      '<circle cx="15.2" cy="16.2" r="3.2" fill="#FFE5A2"/>' +
      '<circle cx="8.8" cy="16.2" r="3.2" fill="#FFE5A2"/>' +
      '<circle cx="6.8" cy="10.2" r="3.2" fill="#FFE5A2"/>' +
      '<circle cx="12" cy="11.8" r="2.6" fill="#C81E25"/>' +
    '</svg>';

  const PRESET_MANIFEST = {
    'xmas-2026': {
      layout: 'classic',
      themeColor: '#8F1728',
      statusLabel: 'Giáng sinh · Chế độ sáng đang áp dụng',
      defaultTitle: 'Giáng sinh an lành',
      defaultWish: 'Giáng sinh an lành - Cùng Alpha lan tỏa tri thức & yêu thương',
      wishIcon: TREE_SVG,
      heroArt: '/modules/theme/assets/xmas-books-tree.png',
      heroArtFramed: false,
      effectUrl: '/modules/theme/effects/snow.js?v=3',
      avatarHat: '/modules/theme/assets/santa-hat.svg',
      bandAccent: '/modules/theme/assets/snowman.svg',
      hubArt: '/modules/theme/assets/snowman.svg'
    },
    'newyear-2027': {
      layout: 'classic',
      themeColor: '#AD3200',
      statusLabel: 'Tết Dương lịch 2027 · Chế độ sáng đang áp dụng',
      defaultTitle: 'Chào năm mới',
      accentText: '2027',
      defaultWish: 'Chào năm mới 2027 - Cùng Alpha bước vào năm mới với những mục tiêu lớn hơn!',
      wishIcon: '',
      useStringLights: false,
      heroArt: '/modules/theme/assets/new-year-calendar.webp',
      heroArtFramed: false,
      effectUrl: '/modules/theme/effects/fireworks.js?v=2',
      avatarHat: '',
      bandAccent: '',
      hubArt: ''
    },
    'alpha-birthday-2027': {
      layout: 'classic',
      themeColor: '#973500',
      statusLabel: 'Sinh nhật Alpha Books · Chế độ sáng đang áp dụng',
      defaultTitle: 'Mừng sinh nhật Alpha Books',
      defaultWish: 'Mừng sinh nhật Alpha Books - 22 năm cùng tri thức',
      defaultSlogan: '22 năm cùng tri thức',
      dateRange: '21.01.2005 – 21.01.2027',
      wishIcon: '',
      useStringLights: false,
      oneShotConfetti: true,
      heroArt: '/modules/theme/assets/birthday-22-books.webp',
      heroArtFramed: false,
      effectUrl: '/modules/theme/effects/fireworks.js?v=2',
      avatarHat: '',
      bandAccent: '',
      hubArt: ''
    },
    'tet-2027': {
      layout: 'classic',
      themeColor: '#963400',
      statusLabel: 'Tết Nguyên đán Đinh Mùi 2027 · Chế độ sáng đang áp dụng',
      defaultTitle: 'Chúc mừng năm mới',
      accentText: 'Xuân Đinh Mùi 2027',
      defaultSlogan: 'An khang – Thịnh vượng',
      defaultWish: 'Chúc mừng năm mới - Xuân Đinh Mùi 2027 - An khang – Thịnh vượng',
      wishIcon: '',
      useStringLights: false,
      heroArt: '/modules/theme/assets/goat-books-lixi.webp',
      heroArtFramed: false,
      effectUrl: '/modules/theme/effects/petals.js?v=5',
      avatarHat: '',
      bandAccent: '',
      hubArt: ''
    }
  };

  function getManifest(preset) {
    return PRESET_MANIFEST[preset] || PRESET_MANIFEST['xmas-2026'];
  }

  const state = {
    boot: normalizeBoot(window.ALPHA_THEME_BOOT),
    accountId: 'anon',
    pref: { preference: 'inherit' },
    effective: { active: false, preset: 'default', snow: false, banner: '' },
    effectModule: null,
    effectUrlLoaded: '',
    lightsModule: null,
    bday22Dispose: null,
    observer: null,
    transitionTimer: null
  };

  function normalizeBoot(b) {
    if (!b || typeof b !== 'object') {
      return {
        preset: 'default',
        configuredPreset: 'default',
        active: false,
        mode: 'off',
        allowEmployeeOverride: true,
        effects: { snow: true, intensity: 'low' },
        banner: { enabled: true, message: '' }
      };
    }
    return b;
  }

  function storageKey(accId) {
    return STORAGE_PREFIX + (accId || 'anon');
  }

  function readPref(accId) {
    try {
      const raw = localStorage.getItem(storageKey(accId));
      if (!raw) return { preference: 'inherit' };
      const p = JSON.parse(raw);
      return {
        preference: ['inherit', 'default'].includes(p.preference) ? p.preference : 'inherit'
      };
    } catch {
      return { preference: 'inherit' };
    }
  }

  function writePref(accId, pref) {
    try {
      localStorage.setItem(storageKey(accId), JSON.stringify({
        preference: pref.preference,
        updatedAt: Date.now()
      }));
    } catch {}
  }

  function ensurePresetCss(preset) {
    if (!preset || preset === 'default' || loadedPresets.has(preset)) return;
    const href = '/modules/theme/presets/' + encodeURIComponent(preset) + '.css';
    const existing = Array.from(document.querySelectorAll('link[rel="stylesheet"]'))
      .some(l => (l.getAttribute('href') || '').includes('/modules/theme/presets/' + preset + '.css'));
    loadedPresets.add(preset);
    if (existing) return;
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href + '?v=10';
    document.head.appendChild(link);
  }

  function resolveEffective() {
    const b = state.boot;
    const activeByAdmin = !!(b && b.active && b.preset && b.preset !== 'default');
    if (!activeByAdmin) {
      return { active: false, preset: 'default', snow: false, banner: '' };
    }
    if (b.allowEmployeeOverride && state.pref.preference === 'default') {
      return { active: false, preset: 'default', snow: false, banner: '' };
    }
    const manifest = getManifest(b.preset);
    const snowOn = !!(b.effects && b.effects.snow);
    const banner = b.banner && b.banner.enabled && b.banner.message ? b.banner.message : manifest.defaultWish;
    return {
      active: true,
      preset: b.preset,
      snow: snowOn,
      intensity: (b.effects && b.effects.intensity) || 'low',
      dock: !(b.effects && b.effects.dock === false),
      banner
    };
  }

  function applyDomAttributes(eff) {
    const root = document.documentElement;
    const metaCs = document.getElementById('meta-cs');
    const metaTc = document.querySelector('meta[name="theme-color"]');

    if (eff.active) {
      const manifest = getManifest(eff.preset);
      ensurePresetCss(eff.preset);
      root.setAttribute('data-season', eff.preset);
      root.setAttribute('data-theme', 'light');
      if (metaCs) metaCs.setAttribute('content', 'light only');
      if (metaTc) metaTc.setAttribute('content', manifest.themeColor);
      root.setAttribute('data-effects', eff.snow ? 'on' : 'off');
      root.setAttribute('data-season-dock', eff.dock ? 'on' : 'off');
    } else {
      const wasSeason = root.hasAttribute('data-season');
      root.removeAttribute('data-season');
      root.removeAttribute('data-effects');
      root.removeAttribute('data-season-dock');
      if (wasSeason) {
        let saved = '';
        try { saved = localStorage.getItem('qtt-theme') || ''; } catch {}
        if (saved === 'light' || saved === 'dark') {
          root.setAttribute('data-theme', saved);
        } else {
          root.removeAttribute('data-theme');
        }
        const sysDark = !!(window.matchMedia && window.matchMedia('(prefers-color-scheme:dark)').matches);
        if (metaCs) metaCs.setAttribute('content', saved === 'light' ? 'light only' : (saved === 'dark' || sysDark) ? 'dark' : 'light dark');
        if (metaTc) metaTc.setAttribute('content', '#F47830');
      }
    }
  }

  async function syncGlobalEffect(eff) {
    const existing = document.querySelector('.ab-global-snow');
    const manifest = eff.active ? getManifest(eff.preset) : null;
    if (!eff.active || !eff.snow || !manifest || !manifest.effectUrl) {
      if (state.effectModule) state.effectModule.stopSnow();
      if (existing) existing.remove();
      return;
    }
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveData = navigator.connection && navigator.connection.saveData;
    if (reduced || saveData) return;

    let container = existing;
    if (!container) {
      container = document.createElement('div');
      container.className = 'ab-global-snow';
      container.setAttribute('aria-hidden', 'true');
      document.body.appendChild(container);
    }
    try {
      if (!state.effectModule || state.effectUrlLoaded !== manifest.effectUrl) {
        if (state.effectModule) state.effectModule.stopSnow();
        state.effectModule = await import(manifest.effectUrl);
        state.effectUrlLoaded = manifest.effectUrl;
      }
      if (state.effective.active && state.effective.snow && !container.querySelector('.ab-season-snow-canvas')) {
        state.effectModule.startSnow(container, { intensity: eff.intensity });
      }
    } catch {}
  }

  function getVietnamIsoDate() {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(new Date());
      const get = t => { const item = parts.find(p => p.type === t); return item ? item.value : ''; };
      return [get('year'), get('month'), get('day')].join('-');
    } catch { return ''; }
  }

  function playBirthday22Confetti(hero, eff) {
    if (!hero || !eff.active || eff.preset !== 'alpha-birthday-2027' || !eff.snow) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (navigator.connection && navigator.connection.saveData) return;
    if (hero.querySelector('.ab22-confetti-layer')) return;
    if (getVietnamIsoDate() !== '2027-01-21') return;
    const storageKey = 'alpha-hr-birthday-22-confetti-2027-01-21';
    try {
      if (localStorage.getItem(storageKey)) return;
      localStorage.setItem(storageKey, '1');
    } catch { return; }

    const layer = document.createElement('div');
    layer.className = 'ab22-confetti-layer';
    layer.setAttribute('aria-hidden', 'true');
    const colors = ['#ffe2a1', '#ffc75c', '#fff3d1', '#f47b2b'];
    for (let i = 0; i < 18; i++) {
      const p = document.createElement('i');
      p.className = 'ab22-confetti';
      p.style.left = (4 + Math.random() * 92) + '%';
      p.style.setProperty('--piece-color', colors[i % colors.length]);
      p.style.setProperty('--fall-delay', Math.round(Math.random() * 300) + 'ms');
      p.style.setProperty('--fall-duration', (1.35 + Math.random() * 0.55) + 's');
      p.style.setProperty('--piece-drift', (Math.random() * 70 - 35) + 'px');
      layer.appendChild(p);
    }
    hero.appendChild(layer);
    const timer = setTimeout(() => { layer.remove(); if (state.bday22Dispose) state.bday22Dispose = null; }, 2400);
    state.bday22Dispose = () => { clearTimeout(timer); layer.remove(); };
  }

  function cleanupBirthday22() {
    if (state.bday22Dispose) {
      state.bday22Dispose();
      state.bday22Dispose = null;
    }
    document.querySelectorAll('.ab22-waves,.ab22-banner,.ab22-confetti-layer').forEach(el => el.remove());
  }

  function cleanupTet27() {
    if (state.tet27Dispose) {
      state.tet27Dispose();
      state.tet27Dispose = null;
    }
    document.querySelectorAll('.tet-waves,.tet-clouds,.tet-sparkles,.tet-branch,.tet-banner,.tet-petal-layer').forEach(el => el.remove());
  }

  function playTet27Effect(hero, eff) {
    if (!hero || !eff.active || eff.preset !== 'tet-2027') return;
    if (hero.dataset.tetEffectActive === '1') return;
    const day = getVietnamIsoDate();
    const preview = !!window.ALPHA_TET_PREVIEW;
    const startMs = (state.boot && state.boot.scheduleStartAt) || Date.UTC(2027, 0, 28, 17, 0, 0);
    const endMs = (state.boot && state.boot.scheduleEndAt) || Date.UTC(2027, 1, 14, 17, 0, 0);
    const nowMs = Date.now();
    const inWindow = preview || (state.boot && state.boot.mode === 'manual') || (nowMs >= startMs && nowMs < endMs);
    if (!inWindow) return;

    const wish = hero.querySelector('.tet-wish');
    const isMung1 = day === '2027-02-06';
    let doGreet = false;
    if (wish && (preview || isMung1)) {
      try {
        const gKey = 'alpha-hr-tet-2027-first-greeting-2027-02-06';
        if (preview || !localStorage.getItem(gKey)) {
          if (!preview) localStorage.setItem(gKey, '1');
          doGreet = true;
        }
      } catch { doGreet = false; }
    }

    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveData = navigator.connection && navigator.connection.saveData;
    let doPetals = false;
    if (eff.snow && !reduce && !saveData) {
      try {
        const pKey = 'alpha-hr-tet-2027-petals-' + (day || 'local');
        if (preview || !localStorage.getItem(pKey)) {
          if (!preview) localStorage.setItem(pKey, '1');
          doPetals = true;
        }
      } catch { doPetals = false; }
    }

    if (!doGreet && !doPetals) return;
    hero.dataset.tetEffectActive = '1';
    const originalWish = wish ? wish.textContent : '';
    let layer = null;
    if (doGreet && wish) {
      wish.dataset.tetFirstGreeting = '1';
      wish.textContent = 'Kính chúc năm mới bình an, vạn sự như ý!';
    }
    if (doPetals) {
      layer = document.createElement('div');
      layer.className = 'tet-petal-layer';
      layer.setAttribute('aria-hidden', 'true');
      for (let i = 0; i < 12; i++) {
        const el = document.createElement('img');
        el.src = '/modules/theme/assets/mai-petal.svg';
        el.alt = '';
        el.className = 'tet-petal';
        el.style.left = (5 + Math.random() * 90) + '%';
        el.style.setProperty('--size', (8 + Math.random() * 7) + 'px');
        el.style.setProperty('--duration', (2.3 + Math.random() * 0.6) + 's');
        el.style.setProperty('--delay', Math.round(Math.random() * 300) + 'ms');
        el.style.setProperty('--drift', (Math.random() * 60 - 30) + 'px');
        layer.appendChild(el);
      }
      hero.appendChild(layer);
    }
    let disposed = false;
    const dispose = () => {
      if (disposed) return;
      disposed = true;
      clearTimeout(timer);
      if (layer) layer.remove();
      if (doGreet && wish) {
        delete wish.dataset.tetFirstGreeting;
        wish.textContent = originalWish;
      }
      delete hero.dataset.tetEffectActive;
      if (state.tet27Dispose === dispose) state.tet27Dispose = null;
    };
    const timer = setTimeout(dispose, 4200);
    state.tet27Dispose = dispose;
  }

  function syncDecorationsSync(eff) {
    const hero = document.querySelector('.nvx-hero');
    const subHeaders = Array.from(document.querySelectorAll('.nvx-hd'));

    if (!eff.active) {
      cleanupBirthday22();
      cleanupTet27();
      document.querySelectorAll('.ab-hero-decor,.ab-hero-wish,.ab-event-banner,.ab-punch-clk-wrap,.ab-string-lights,.ab-season-banner,.ab-hd-sprig,.ab-santa-hat,.ab-band-snowman,.ab-hub-art,.ny-fireworks,.ny-skyline').forEach(el => el.remove());
    } else {
      const manifest = getManifest(eff.preset);
      const isEditorial = manifest.layout === 'editorial';
      const useLights = manifest.useStringLights !== false;
      if (eff.preset !== 'alpha-birthday-2027') cleanupBirthday22();

      if (isEditorial) {
        document.querySelectorAll('.ab-string-lights,.ab-hero-wish').forEach(el => el.remove());
        if (hero) {
          hero.querySelectorAll('.ab-hero-decor').forEach(el => el.remove());
          const heroInner = hero.querySelector('.in');
          if (heroInner) {
            if (manifest.heroTag) {
              const dateEl = heroInner.querySelector('.r1 .d');
              if (dateEl && dateEl.textContent !== manifest.heroTag) {
                dateEl.textContent = manifest.heroTag;
              }
            }
            let eb = heroInner.querySelector('.ab-event-banner');
            if (eb && eb.getAttribute('data-preset') !== eff.preset) {
              eb.remove();
              eb = null;
            }
            if (!eb) {
              eb = document.createElement('div');
              eb.className = 'ab-event-banner';
              eb.setAttribute('data-preset', eff.preset);
              eb.innerHTML =
                '<img class="ab-eb-art" src="' + manifest.heroArt + '" decoding="async" alt="" aria-hidden="true">' +
                '<div class="ab-eb-scrim" aria-hidden="true"></div>' +
                '<div class="ab-eb-tx">' +
                  '<h2 class="ab-eb-title"></h2>' +
                  (manifest.accentText ? '<div class="ab-eb-accent' + (manifest.accentBig ? ' big-year' : '') + '">' + manifest.accentText + '</div>' : '') +
                  '<p class="ab-eb-sub"></p>' +
                '</div>';
              heroInner.appendChild(eb);
            }
            const parts = String(eff.banner || manifest.defaultWish).split(/\s*[-–—]\s*/);
            const titleEl = eb.querySelector('.ab-eb-title');
            const subEl = eb.querySelector('.ab-eb-sub');
            let nextTitle = parts.length > 1 ? parts[0].trim() : manifest.defaultTitle;
            if (manifest.accentText && nextTitle.endsWith(manifest.accentText)) {
              nextTitle = nextTitle.slice(0, -manifest.accentText.length).trim();
            }
            const nextSub = parts.length > 1 ? parts.slice(1).join(' - ').trim() : (eff.banner || manifest.defaultSub);
            if (titleEl && titleEl.textContent !== nextTitle) titleEl.textContent = nextTitle;
            if (subEl && subEl.textContent !== nextSub) subEl.textContent = nextSub;
          }
        }

        // Move/mirror clock into Check-in card (.nvx-punch)
        const punchCard = document.querySelector('.nvx-punch');
        const heroClk = document.getElementById('clk');
        if (punchCard) {
          let clkWrap = punchCard.querySelector('.ab-punch-clk-wrap');
          const hasPunched = !!punchCard.querySelector('.nvx-today .vao, .nvx-today .ra');
          if (!clkWrap) {
            clkWrap = document.createElement('div');
            clkWrap.className = 'ab-punch-clk-wrap';
            clkWrap.innerHTML = '<b class="ab-punch-clk"></b>' + (hasPunched ? '' : '<div class="ab-punch-sub">Sẵn sàng bắt đầu ngày mới</div>');
            const row = punchCard.querySelector('.nvx-row');
            if (row && row.nextSibling) {
              punchCard.insertBefore(clkWrap, row.nextSibling);
            } else if (row) {
              punchCard.appendChild(clkWrap);
            } else {
              punchCard.prepend(clkWrap);
            }
          }
          const punchClk = clkWrap.querySelector('.ab-punch-clk');
          const clkText = heroClk ? heroClk.textContent : '';
          if (punchClk && clkText && punchClk.textContent !== clkText) {
            punchClk.textContent = clkText;
          }
        }
      } else {
        document.querySelectorAll('.ab-event-banner,.ab-punch-clk-wrap').forEach(el => el.remove());
        if (hero) {
          hero.querySelectorAll('.ab-hero-decor').forEach(el => el.remove());
          if (useLights && state.lightsModule && !hero.querySelector(':scope > .ab-string-lights')) {
            state.lightsModule.mountStringLights(hero, { spacing: 36 });
          } else if (!useLights) {
            hero.querySelectorAll(':scope > .ab-string-lights').forEach(el => el.remove());
          }
          if (eff.preset === 'alpha-birthday-2027') {
            hero.querySelectorAll(':scope > .ny-fireworks, :scope > .ny-skyline').forEach(el => el.remove());
            if (!hero.querySelector(':scope > .ab22-waves')) {
              const waves = document.createElement('img');
              waves.className = 'ab22-waves';
              waves.src = '/modules/theme/assets/gold-ribbon-waves.svg';
              waves.alt = '';
              waves.setAttribute('aria-hidden', 'true');
              hero.insertBefore(waves, hero.firstChild);
            }
            const heroInner = hero.querySelector('.in');
            if (heroInner) {
              heroInner.querySelectorAll('.ab-hero-wish').forEach(el => el.remove());
              let b22 = heroInner.querySelector('.ab22-banner');
              if (!b22) {
                b22 = document.createElement('div');
                b22.className = 'ab22-banner';
                b22.setAttribute('data-preset', 'alpha-birthday-2027');
                b22.innerHTML =
                  '<div class="ab22-copy">' +
                    '<h2 class="ab22-title"></h2>' +
                    '<p class="ab22-slogan"><span class="ab22-slogan-tx"></span><svg class="ab22-candle" viewBox="0 0 24 32" fill="none" aria-hidden="true"><rect x="9" y="13" width="6" height="15" rx="2" fill="#FFE8A8" stroke="#D95F18" stroke-width="1.2"/><path d="M9 18L15 16M9 23L15 21" stroke="#F47B2B" stroke-width="1.2" stroke-linecap="round"/><path class="ab22-flame" d="M12 2.5C14.8 6.4 15.5 9.2 12 12C8.5 9.2 9.2 6.4 12 2.5Z" fill="#FFD166" stroke="#FFF8E1" stroke-width="0.8"/></svg></p>' +
                    '<span class="ab22-date"></span>' +
                  '</div>' +
                  '<div class="ab22-art" aria-hidden="true">' +
                    '<img class="ab22-sparkles" src="/modules/theme/assets/sparkles-gold.svg" alt="">' +
                    '<img class="ab22-open-book" src="/modules/theme/assets/open-book-gold.svg" alt="">' +
                    '<img class="ab22-centerpiece" src="' + manifest.heroArt + '" width="800" height="731" decoding="async" alt="">' +
                  '</div>';
                heroInner.appendChild(b22);
              }
              const parts = String(eff.banner || manifest.defaultWish).split(/\s*[-–—]\s*/);
              const titleEl = b22.querySelector('.ab22-title');
              const sloganEl = b22.querySelector('.ab22-slogan-tx');
              const dateEl = b22.querySelector('.ab22-date');
              const nextTitle = parts.length > 1 ? parts[0].trim() : manifest.defaultTitle;
              const nextSlogan = parts.length > 1 ? parts.slice(1).join(' - ').trim() : manifest.defaultSlogan;
              if (titleEl && titleEl.dataset.raw !== nextTitle) {
                titleEl.dataset.raw = nextTitle;
                if (nextTitle === 'Mừng sinh nhật Alpha Books') {
                  titleEl.innerHTML = '<span>Mừng sinh nhật</span><span>Alpha Books</span>';
                } else {
                  titleEl.textContent = nextTitle;
                }
              }
              if (sloganEl && sloganEl.textContent !== nextSlogan) sloganEl.textContent = nextSlogan;
              if (dateEl && dateEl.textContent !== manifest.dateRange) dateEl.textContent = manifest.dateRange;
            }
            playBirthday22Confetti(hero, eff);
          } else if (eff.preset === 'tet-2027') {
            cleanupBirthday22();
            hero.querySelectorAll(':scope > .ny-fireworks, :scope > .ny-skyline').forEach(el => el.remove());
            const tetDecors = [
              ['tet-waves', '/modules/theme/assets/gold-ribbon-waves.svg'],
              ['tet-clouds', '/modules/theme/assets/clouds-gold.svg'],
              ['tet-sparkles', '/modules/theme/assets/sparkles-gold.svg'],
              ['tet-branch', '/modules/theme/assets/hoa-mai.webp']
            ];
            tetDecors.forEach(([cls, src]) => {
              if (!hero.querySelector(':scope > .' + cls)) {
                const img = document.createElement('img');
                img.className = cls;
                img.src = src;
                img.alt = '';
                img.setAttribute('aria-hidden', 'true');
                hero.insertBefore(img, hero.firstChild);
              }
            });
            const heroInner = hero.querySelector('.in');
            if (heroInner) {
              heroInner.querySelectorAll('.ab-hero-wish').forEach(el => el.remove());
              let tb = heroInner.querySelector('.tet-banner');
              if (!tb) {
                tb = document.createElement('div');
                tb.className = 'tet-banner';
                tb.setAttribute('data-preset', 'tet-2027');
                tb.innerHTML =
                  '<div class="tet-copy">' +
                    '<h2 class="tet-title">Chúc mừng <br>năm mới</h2>' +
                    '<div class="tet-subtitle">Xuân Đinh Mùi 2027</div>' +
                    '<p class="tet-wish">An khang – Thịnh vượng</p>' +
                  '</div>' +
                  '<div class="tet-art" aria-hidden="true">' +
                    '<img class="tet-goat" src="' + manifest.heroArt + '" width="260" height="174" decoding="async" alt="">' +
                  '</div>';
                heroInner.appendChild(tb);
              }
              const parts = String(eff.banner || manifest.defaultWish).split(/\s*[-–—]\s*/);
              const tTitle = tb.querySelector('.tet-title');
              const tSub = tb.querySelector('.tet-subtitle');
              const tWish = tb.querySelector('.tet-wish');
              const isCustom = eff.banner && eff.banner !== manifest.defaultWish;
              if (!isCustom) {
                if (tTitle && tTitle.innerHTML !== 'Chúc mừng <br>năm mới') tTitle.innerHTML = 'Chúc mừng <br>năm mới';
                if (tSub && tSub.textContent !== manifest.accentText) tSub.textContent = manifest.accentText;
                if (tWish && !tWish.dataset.tetFirstGreeting && tWish.textContent !== manifest.defaultSlogan) {
                  tWish.textContent = manifest.defaultSlogan;
                }
              } else {
                const t0 = parts[0] ? parts[0].trim() : manifest.defaultTitle;
                const s0 = parts.length >= 3 ? parts[1].trim() : manifest.accentText;
                const w0 = parts.length >= 3 ? parts.slice(2).join(' – ').trim() : (parts[1] ? parts[1].trim() : eff.banner);
                if (tTitle && tTitle.textContent !== t0) tTitle.textContent = t0;
                if (tSub && tSub.textContent !== s0) tSub.textContent = s0;
                if (tWish && !tWish.dataset.tetFirstGreeting && tWish.textContent !== w0) tWish.textContent = w0;
              }
            }
            playTet27Effect(hero, eff);
          } else {
            cleanupBirthday22();
            cleanupTet27();
            if (eff.preset === 'newyear-2027') {
              if (!hero.querySelector(':scope > .ny-fireworks')) {
                const fw = document.createElement('img');
                fw.className = 'ny-fireworks';
                fw.src = '/modules/theme/assets/fireworks-gold.svg';
                fw.alt = '';
                fw.setAttribute('aria-hidden', 'true');
                hero.insertBefore(fw, hero.firstChild);
              }
              if (!hero.querySelector(':scope > .ny-skyline')) {
                const sky = document.createElement('img');
                sky.className = 'ny-skyline';
                sky.src = '/modules/theme/assets/city-skyline.svg';
                sky.alt = '';
                sky.setAttribute('aria-hidden', 'true');
                hero.insertBefore(sky, hero.firstChild);
              }
            } else {
              hero.querySelectorAll(':scope > .ny-fireworks, :scope > .ny-skyline').forEach(el => el.remove());
            }
            const heroInner = hero.querySelector('.in');
            if (heroInner) {
              let wish = heroInner.querySelector('.ab-hero-wish');
              if (wish && wish.getAttribute('data-preset') !== eff.preset) {
                wish.remove();
                wish = null;
              }
              if (!wish) {
                wish = document.createElement('div');
                wish.className = 'ab-hero-wish' + (eff.preset === 'newyear-2027' ? ' ab-ny-wish' : '');
                wish.setAttribute('data-preset', eff.preset);
                const artCls = eff.preset === 'newyear-2027'
                  ? 'ab-hero-wish-art ab-ny-calendar'
                  : (manifest.heroArtFramed ? 'ab-hero-wish-art framed' : 'ab-hero-wish-art');
                const titleHtml = eff.preset === 'newyear-2027'
                  ? '<span class="ny-title-main">' + manifest.defaultTitle + '</span> <span class="ny-title-year">2027<svg class="ny-year-swash" viewBox="0 0 110 14" fill="none" aria-hidden="true"><path d="M4 10 C32 3, 76 2, 106 7" stroke="#FFE394" stroke-width="3.2" stroke-linecap="round"/></svg></span>'
                  : (manifest.wishIcon + '<span>' + manifest.defaultTitle + '</span>');
                wish.innerHTML =
                  '<div class="ab-hero-wish-tx"><b>' + titleHtml + '</b><p></p></div>' +
                  '<img class="' + artCls + '" src="' + manifest.heroArt + '" width="144" height="96" decoding="async" alt="" aria-hidden="true">';
                heroInner.appendChild(wish);
              }
              const parts = String(eff.banner || manifest.defaultWish).split(/\s*[-–—]\s*/);
              const subEl = wish.querySelector('p');
              if (eff.preset === 'newyear-2027') {
                const titleMain = wish.querySelector('.ny-title-main');
                const titleYear = wish.querySelector('.ny-title-year');
                let rawTitle = parts.length > 1 ? parts[0].trim() : manifest.defaultTitle;
                const has2027 = /\b2027\b/.test(rawTitle);
                const cleanMain = has2027 ? rawTitle.replace(/\s*\b2027\b\s*/, ' ').trim() : rawTitle;
                if (titleMain && titleMain.textContent !== cleanMain) titleMain.textContent = cleanMain;
                if (titleYear) titleYear.style.display = (has2027 || parts.length === 1) ? '' : 'none';
                const nextSub = parts.length > 1 ? parts.slice(1).join(' - ').trim() : (eff.banner || manifest.defaultWish);
                if (subEl && subEl.textContent !== nextSub) subEl.textContent = nextSub;
              } else {
                const titleEl = wish.querySelector('b span');
                if (parts.length > 1) {
                  const t = parts[0].trim();
                  const s = parts.slice(1).join(' - ').trim();
                  if (titleEl && titleEl.textContent !== t) titleEl.textContent = t;
                  if (subEl && subEl.textContent !== s) subEl.textContent = s;
                } else {
                  if (titleEl && titleEl.textContent !== manifest.defaultTitle) titleEl.textContent = manifest.defaultTitle;
                  if (subEl && subEl.textContent !== eff.banner) subEl.textContent = eff.banner;
                }
              }
            }
          }
        }
      }

      if (!isEditorial && useLights && state.lightsModule) {
        subHeaders.forEach(hd => {
          if (!hd.querySelector(':scope > .ab-string-lights')) {
            state.lightsModule.mountStringLights(hd, { spacing: 36 });
          }
        });
        document.querySelectorAll('#alpha-hub-inline .hub-head').forEach(hh => {
          if (!hh.querySelector(':scope > .ab-string-lights')) {
            state.lightsModule.mountStringLights(hh, { spacing: 36 });
          }
          if (manifest.hubArt) {
            const curArt = hh.querySelector(':scope > .ab-hub-art');
            if (curArt && curArt.getAttribute('data-preset') !== eff.preset) curArt.remove();
            if (!hh.querySelector(':scope > .ab-hub-art')) {
              const art = document.createElement('img');
              art.className = 'ab-hub-art';
              art.setAttribute('data-preset', eff.preset);
              art.src = manifest.hubArt;
              art.width = 58;
              art.height = 58;
              art.alt = '';
              art.setAttribute('aria-hidden', 'true');
              hh.appendChild(art);
            }
          }
        });
      }

      // Profile card: Mount seasonal hat on .nvx-avup & festive icon on band
      const meCard = document.querySelector('.nvx-me2');
      if (meCard) {
        meCard.querySelectorAll('.nvx-avi > .ab-santa-hat').forEach(el => el.remove());
        const avHost = meCard.querySelector('.nvx-avup') || meCard.querySelector('.row');
        if (avHost) {
          const curHat = avHost.querySelector(':scope > .ab-santa-hat');
          if (!manifest.avatarHat) {
            if (curHat) curHat.remove();
          } else {
            if (curHat && curHat.getAttribute('data-preset') !== eff.preset) curHat.remove();
            if (!avHost.querySelector(':scope > .ab-santa-hat')) {
              const hat = document.createElement('img');
              hat.className = 'ab-santa-hat';
              hat.setAttribute('data-preset', eff.preset);
              hat.src = manifest.avatarHat;
              hat.width = 52;
              hat.height = 39;
              hat.alt = '';
              hat.setAttribute('aria-hidden', 'true');
              avHost.appendChild(hat);
            }
          }
        }
        const band = meCard.querySelector('.band');
        if (band) {
          const curBand = band.querySelector('.ab-band-snowman');
          if (!manifest.bandAccent) {
            if (curBand) curBand.remove();
          } else {
            if (curBand && curBand.getAttribute('data-preset') !== eff.preset) curBand.remove();
            if (!band.querySelector('.ab-band-snowman')) {
              const sm = document.createElement('img');
              sm.className = 'ab-band-snowman';
              sm.setAttribute('data-preset', eff.preset);
              sm.src = manifest.bandAccent;
              sm.width = 44;
              sm.height = 44;
              sm.alt = '';
              sm.setAttribute('aria-hidden', 'true');
              band.appendChild(sm);
            }
          }
        }
      }
    }

    const label = document.querySelector('#theme-lbl');
    const message = eff.active
      ? getManifest(eff.preset).statusLabel
      : (typeof window.themeLbl === 'function' ? window.themeLbl() : 'Giao diện tiêu chuẩn');
    if (label && label.textContent !== message) label.textContent = message;
    const button = document.querySelector('#theme-btn');
    if (button) button.disabled = !!eff.active;
  }

  async function syncDecorations(eff) {
    syncGlobalEffect(eff);
    syncDecorationsSync(eff);

    if (eff.active && !state.lightsModule) {
      try {
        state.lightsModule = await import('/modules/theme/effects/lights.js?v=1');
        if (state.effective.active) syncDecorationsSync(state.effective);
      } catch {}
    }
  }

  function syncNow() {
    if (!state.effective.active) return;
    syncDecorationsSync(state.effective);
  }

  function apply() {
    state.effective = resolveEffective();
    applyDomAttributes(state.effective);
    syncDecorations(state.effective);
    window.dispatchEvent(new CustomEvent('alpha:themechange', {
      detail: { ...state.effective, pref: { ...state.pref }, boot: state.boot }
    }));
  }

  function setAccount(accId) {
    const nextId = accId ? String(accId) : 'anon';
    if (state.accountId === nextId) return;
    state.accountId = nextId;
    state.pref = readPref(nextId);
    apply();
  }

  function updateFromServer(serverTheme, accId) {
    if (accId) {
      state.accountId = String(accId);
      state.pref = readPref(state.accountId);
    }
    if (serverTheme && typeof serverTheme === 'object') {
      state.boot = normalizeBoot(serverTheme);
      scheduleNextTransition();
    }
    apply();
  }

  function scheduleNextTransition() {
    if (state.transitionTimer) {
      clearTimeout(state.transitionTimer);
      state.transitionTimer = null;
    }
    const b = state.boot;
    if (!b || b.mode !== 'scheduled') return;
    const nextAt = b.nextTransitionAt;
    if (!nextAt || typeof nextAt !== 'number') return;
    const delay = nextAt - Date.now();
    if (delay > 0 && delay < 864e5) {
      state.transitionTimer = setTimeout(() => {
        if (!b.active && b.configuredPreset && b.configuredPreset !== 'default') {
          b.active = true;
          b.preset = b.configuredPreset;
          b.nextTransitionAt = b.scheduleEndAt || null;
        } else {
          b.active = false;
          b.preset = 'default';
          b.nextTransitionAt = null;
        }
        apply();
        scheduleNextTransition();
      }, delay + 500);
    }
  }

  function setPreference(prefValue) {
    if (!['inherit', 'default'].includes(prefValue)) return;
    state.pref.preference = prefValue;
    writePref(state.accountId, state.pref);
    apply();
  }

  function watchDomForNavigation() {
    if (state.observer) return;
    let rafId = 0;
    state.observer = new MutationObserver((mutations) => {
      if (!state.effective.active) return;
      const manifest = getManifest(state.effective.preset);
      if (manifest.layout === 'editorial') {
        const heroClk = document.getElementById('clk');
        const punchClk = document.querySelector('.ab-punch-clk');
        if (heroClk && punchClk && punchClk.textContent !== heroClk.textContent) {
          punchClk.textContent = heroClk.textContent;
        }
      }
      let hasElementAdd = false;
      for (let i = 0; i < mutations.length; i++) {
        const added = mutations[i].addedNodes;
        for (let j = 0; j < added.length; j++) {
          if (added[j].nodeType === 1) { hasElementAdd = true; break; }
        }
        if (hasElementAdd) break;
      }
      if (!hasElementAdd || rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const manifest = getManifest(state.effective.preset);
        const isEditorial = manifest.layout === 'editorial';
        const hero = document.querySelector('.nvx-hero');
        const punch = document.querySelector('.nvx-punch');
        const useLights = manifest.useStringLights !== false;
        const needsHero = hero && (isEditorial
          ? (!hero.querySelector('.ab-event-banner') || (punch && !punch.querySelector('.ab-punch-clk-wrap')))
          : (state.effective.preset === 'alpha-birthday-2027'
            ? (!hero.querySelector('.ab22-banner') || !hero.querySelector(':scope > .ab22-waves'))
            : state.effective.preset === 'tet-2027'
              ? (!hero.querySelector('.tet-banner') || !hero.querySelector(':scope > .tet-waves'))
              : (!hero.querySelector('.ab-hero-wish') || (useLights && state.lightsModule && !hero.querySelector(':scope > .ab-string-lights')))));
        const needsHd = !isEditorial && useLights && Array.from(document.querySelectorAll('.nvx-hd')).some(hd => state.lightsModule && !hd.querySelector(':scope > .ab-string-lights'));
        const needsHub = !isEditorial && manifest.hubArt && Array.from(document.querySelectorAll('#alpha-hub-inline .hub-head')).some(hh => !hh.querySelector(':scope > .ab-hub-art'));
        const needsMe = manifest.avatarHat && document.querySelector('.nvx-me2') && !document.querySelector('.nvx-me2 .ab-santa-hat');
        if (needsHero || needsHd || needsHub || needsMe) {
          syncDecorations(state.effective);
        } else if (isEditorial && punch) {
          const heroClk = document.getElementById('clk');
          const punchClk = punch.querySelector('.ab-punch-clk');
          if (heroClk && punchClk && punchClk.textContent !== heroClk.textContent) {
            punchClk.textContent = heroClk.textContent;
          }
        }
      });
    });
    if (document.body) {
      state.observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }

  function init() {
    state.pref = readPref(state.accountId);
    apply();
    scheduleNextTransition();
    watchDomForNavigation();
    window.addEventListener('storage', ev => {
      if (ev.key === storageKey(state.accountId)) {
        state.pref = readPref(state.accountId);
        apply();
      }
    });
  }

  window.AlphaTheme = {
    init,
    apply,
    syncNow,
    setAccount,
    updateFromServer,
    setPreference,
    getState: () => ({
      boot: state.boot,
      pref: { ...state.pref },
      effective: { ...state.effective },
      accountId: state.accountId
    })
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
