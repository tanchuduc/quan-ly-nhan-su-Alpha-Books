// Lightweight Canvas 2D Champagne Gold Fireworks & Shimmer (New Year 2027) — respects reduced-motion & saveData
let activeController = null;

export function startSnow(container, options = {}) {
  stopSnow();
  if (!container) return null;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null;
  if (navigator.connection && navigator.connection.saveData) return null;

  const canvas = document.createElement('canvas');
  canvas.className = 'ab-season-snow-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) { canvas.remove(); return null; }

  const goldColors = ['#D4A437', '#F2C94C', '#E6B655', '#C88D28', '#FFE8A8'];
  const intensity = options.intensity === 'medium' ? 1.35 : 1;
  const isMobile = window.innerWidth < 640;
  const shimmerCount = Math.round((isMobile ? 16 : 26) * intensity);
  const maxBursts = isMobile ? 2 : 3;
  const maxDpr = isMobile ? 1.5 : 2;
  const frameInterval = 1000 / (isMobile ? 24 : 30);

  let w = 0, h = 0, rafId = 0, lastDraw = 0, paused = document.hidden, destroyed = false;
  let nextBurstAt = 0;
  const shimmers = [];
  const bursts = [];

  function resetShimmer(s, randomY) {
    s.x = Math.random() * (w || 390);
    s.y = randomY ? Math.random() * (h || 800) : (h || 800) + 10;
    s.r = 1.2 + Math.random() * 2.2;
    s.vy = -(0.28 + Math.random() * 0.45);
    s.vx = -0.18 + Math.random() * 0.36;
    s.phase = Math.random() * Math.PI * 2;
    s.color = goldColors[Math.floor(Math.random() * goldColors.length)];
  }

  function spawnBurst() {
    if (!w || !h || bursts.length >= maxBursts) return;
    const cx = w * (0.18 + Math.random() * 0.64);
    const cy = h * (0.12 + Math.random() * 0.28);
    const rays = 14 + Math.floor(Math.random() * 6);
    const color = goldColors[Math.floor(Math.random() * goldColors.length)];
    const particles = [];
    for (let i = 0; i < rays; i++) {
      const ang = (Math.PI * 2 * i) / rays + (Math.random() - 0.5) * 0.14;
      const spd = 1.2 + Math.random() * 1.4;
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 32 + Math.random() * 18
      });
    }
    bursts.push({ particles, color });
  }

  function resize() {
    if (destroyed) return;
    const rect = container.getBoundingClientRect();
    w = Math.max(1, Math.floor(rect.width));
    h = Math.max(1, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  for (let i = 0; i < shimmerCount; i++) { const s = {}; resetShimmer(s, true); shimmers.push(s); }
  spawnBurst();

  function tick(ts) {
    if (destroyed) return;
    if (!paused && ts - lastDraw >= frameInterval) {
      lastDraw = ts;
      ctx.clearRect(0, 0, w, h);

      if (ts > nextBurstAt) {
        spawnBurst();
        nextBurstAt = ts + (isMobile ? 2200 : 1600) / intensity;
      }

      // Draw gentle floating gold sparkles
      for (let i = 0; i < shimmers.length; i++) {
        const s = shimmers[i];
        s.y += s.vy;
        s.x += s.vx;
        s.phase += 0.08;
        if (s.y < -10) resetShimmer(s, false);
        const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(s.phase));
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw delicate fine-line firework bursts
      for (let b = bursts.length - 1; b >= 0; b--) {
        const burst = bursts[b];
        let alive = false;
        ctx.save();
        ctx.strokeStyle = burst.color;
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        for (let i = 0; i < burst.particles.length; i++) {
          const p = burst.particles[i];
          p.life += 1;
          if (p.life >= p.maxLife) continue;
          alive = true;
          const prevX = p.x;
          const prevY = p.y;
          p.x += p.vx;
          p.y += p.vy;
          p.vx *= 0.96;
          p.vy = p.vy * 0.96 + 0.03;
          const alpha = Math.max(0, 1 - p.life / p.maxLife) * 0.85;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
        ctx.restore();
        if (!alive) bursts.splice(b, 1);
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  const onVis = () => { paused = document.hidden; };
  const onResize = () => resize();
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('resize', onResize, { passive: true });
  rafId = requestAnimationFrame(tick);

  activeController = {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('resize', onResize);
      shimmers.length = 0;
      bursts.length = 0;
      canvas.remove();
      if (activeController === this) activeController = null;
    }
  };
  return activeController;
}

export function stopSnow() {
  if (activeController) {
    activeController.destroy();
    activeController = null;
  }
}
