// Alpha Books HRM — Employee App Seasonal Theme Engine (Minimal-Invasive Red & White Christmas)
(function () {
  const STORAGE_PREFIX = 'alpha.hrm.season.v1.';
  const DEFAULT_WISH = 'Giáng sinh an lành - Cùng Alpha lan tỏa tri thức & yêu thương';
  const loadedPresets = new Set();

  const state = {
    boot: normalizeBoot(window.ALPHA_THEME_BOOT),
    accountId: 'anon',
    pref: { preference: 'inherit' },
    effective: { active: false, preset: 'default', snow: false, banner: '' },
    snowModule: null,
    lightsModule: null,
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
        banner: { enabled: true, message: DEFAULT_WISH }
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
    link.href = href + '?v=7';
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
    const snowOn = !!(b.effects && b.effects.snow);
    const banner = b.banner && b.banner.enabled && b.banner.message ? b.banner.message : DEFAULT_WISH;
    return {
      active: true,
      preset: b.preset,
      snow: snowOn,
      intensity: (b.effects && b.effects.intensity) || 'low',
      banner
    };
  }

  function applyDomAttributes(eff) {
    const root = document.documentElement;
    const metaCs = document.getElementById('meta-cs');
    const metaTc = document.querySelector('meta[name="theme-color"]');

    if (eff.active) {
      ensurePresetCss(eff.preset);
      root.setAttribute('data-season', eff.preset);
      root.setAttribute('data-theme', 'light');
      if (metaCs) metaCs.setAttribute('content', 'light only');
      if (metaTc) metaTc.setAttribute('content', '#8F1728');
      root.setAttribute('data-effects', eff.snow ? 'on' : 'off');
    } else {
      const wasSeason = root.hasAttribute('data-season');
      root.removeAttribute('data-season');
      root.removeAttribute('data-effects');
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

  async function syncGlobalSnow(eff) {
    const existing = document.querySelector('.ab-global-snow');
    if (!eff.active || !eff.snow) {
      if (state.snowModule) state.snowModule.stopSnow();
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
      if (!state.snowModule) {
        state.snowModule = await import('/modules/theme/effects/snow.js?v=3');
      }
      if (state.effective.active && state.effective.snow && !container.querySelector('.ab-season-snow-canvas')) {
        state.snowModule.startSnow(container, { intensity: eff.intensity });
      }
    } catch {}
  }

  const TREE_SVG =
    '<svg class="ab-wish-ico" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
      '<path d="M12 2.5L13.2 5.2L16 5.6L13.9 7.5L14.5 10.2L12 8.8L9.5 10.2L10.1 7.5L8 5.6L10.8 5.2L12 2.5Z" fill="#FFE8A8"/>' +
      '<path d="M12 7L6.5 14H9.4L5.5 19.2H18.5L14.6 14H17.5L12 7Z" fill="#3FA365" stroke="#FFE8A8" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<rect x="10.6" y="19.2" width="2.8" height="2.8" rx="0.6" fill="#D4A437"/>' +
    '</svg>';

  function syncDecorationsSync(eff) {
    const hero = document.querySelector('.nvx-hero');
    const subHeaders = Array.from(document.querySelectorAll('.nvx-hd'));

    if (!eff.active) {
      document.querySelectorAll('.ab-hero-decor,.ab-hero-wish,.ab-string-lights,.ab-season-banner,.ab-hd-sprig,.ab-santa-hat,.ab-band-snowman,.ab-hub-art').forEach(el => el.remove());
    } else {
      if (hero) {
        hero.querySelectorAll('.ab-hero-decor').forEach(el => el.remove());
        if (state.lightsModule && !hero.querySelector(':scope > .ab-string-lights')) {
          state.lightsModule.mountStringLights(hero, { spacing: 36 });
        }
        const heroInner = hero.querySelector('.in');
        if (heroInner) {
          let wish = heroInner.querySelector('.ab-hero-wish');
          if (!wish) {
            wish = document.createElement('div');
            wish.className = 'ab-hero-wish';
            wish.innerHTML =
              '<div class="ab-hero-wish-tx"><b>' + TREE_SVG + '<span>Giáng sinh an lành</span></b><p></p></div>' +
              '<img class="ab-hero-wish-art" src="/modules/theme/assets/xmas-books-tree.png" width="128" height="96" decoding="async" alt="" aria-hidden="true">';
            heroInner.appendChild(wish);
          }
          const parts = String(eff.banner || DEFAULT_WISH).split(/\s*[-–—]\s*/);
          const titleEl = wish.querySelector('b span');
          const subEl = wish.querySelector('p');
          if (parts.length > 1) {
            const t = parts[0].trim();
            const s = parts.slice(1).join(' - ').trim();
            if (titleEl && titleEl.textContent !== t) titleEl.textContent = t;
            if (subEl && subEl.textContent !== s) subEl.textContent = s;
          } else {
            if (titleEl && titleEl.textContent !== 'Giáng sinh an lành') titleEl.textContent = 'Giáng sinh an lành';
            if (subEl && subEl.textContent !== eff.banner) subEl.textContent = eff.banner;
          }
        }
      }

      if (state.lightsModule) {
        subHeaders.forEach(hd => {
          if (!hd.querySelector(':scope > .ab-string-lights')) {
            state.lightsModule.mountStringLights(hd, { spacing: 36 });
          }
        });
        document.querySelectorAll('#alpha-hub-inline .hub-head').forEach(hh => {
          if (!hh.querySelector(':scope > .ab-string-lights')) {
            state.lightsModule.mountStringLights(hh, { spacing: 36 });
          }
          if (!hh.querySelector(':scope > .ab-hub-art')) {
            const art = document.createElement('img');
            art.className = 'ab-hub-art';
            art.src = '/modules/theme/assets/snowman.svg';
            art.width = 58;
            art.height = 58;
            art.alt = '';
            art.setAttribute('aria-hidden', 'true');
            hh.appendChild(art);
          }
        });
      }

      // Profile card: Mount Santa hat on .nvx-avup (outer button) so .nvx-avi stays perfectly circular & overflow:hidden
      const meCard = document.querySelector('.nvx-me2');
      if (meCard) {
        meCard.querySelectorAll('.nvx-avi > .ab-santa-hat').forEach(el => el.remove());
        const avHost = meCard.querySelector('.nvx-avup') || meCard.querySelector('.row');
        if (avHost && !avHost.querySelector(':scope > .ab-santa-hat')) {
          const hat = document.createElement('img');
          hat.className = 'ab-santa-hat';
          hat.src = '/modules/theme/assets/santa-hat.svg';
          hat.width = 52;
          hat.height = 39;
          hat.alt = '';
          hat.setAttribute('aria-hidden', 'true');
          avHost.appendChild(hat);
        }
        const band = meCard.querySelector('.band');
        if (band && !band.querySelector('.ab-band-snowman')) {
          const sm = document.createElement('img');
          sm.className = 'ab-band-snowman';
          sm.src = '/modules/theme/assets/snowman.svg';
          sm.width = 44;
          sm.height = 44;
          sm.alt = '';
          sm.setAttribute('aria-hidden', 'true');
          band.appendChild(sm);
        }
      }
    }

    const label = document.querySelector('#theme-lbl');
    const message = eff.active
      ? 'Giáng sinh · Chế độ sáng đang áp dụng'
      : (typeof window.themeLbl === 'function' ? window.themeLbl() : 'Giao diện tiêu chuẩn');
    if (label && label.textContent !== message) label.textContent = message;
    const button = document.querySelector('#theme-btn');
    if (button) button.disabled = !!eff.active;
  }

  async function syncDecorations(eff) {
    syncGlobalSnow(eff);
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
        const hero = document.querySelector('.nvx-hero');
        const needsHero = hero && (!hero.querySelector('.ab-hero-wish') || (state.lightsModule && !hero.querySelector(':scope > .ab-string-lights')));
        const needsHd = Array.from(document.querySelectorAll('.nvx-hd')).some(hd => state.lightsModule && !hd.querySelector(':scope > .ab-string-lights'));
        const needsHub = Array.from(document.querySelectorAll('#alpha-hub-inline .hub-head')).some(hh => !hh.querySelector(':scope > .ab-hub-art'));
        const needsMe = document.querySelector('.nvx-me2') && !document.querySelector('.nvx-me2 .ab-santa-hat');
        if (needsHero || needsHd || needsHub || needsMe) {
          syncDecorations(state.effective);
        }
      });
    });
    if (document.body) {
      state.observer.observe(document.body, { childList: true, subtree: true });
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
