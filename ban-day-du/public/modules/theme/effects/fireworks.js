// Lightweight Canvas 2D Champagne Gold Fireworks (New Year 2027) — scoped to Hero sky, respects reduced-motion & saveData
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

  const goldColors = ['#FFF8D6', '#FFE69E', '#FFD17A', '#FFEBA8'];
  const intensity = options.intensity === 'medium' ? 1.35 : 1;
  const isMobile = window.innerWidth < 640;
  const maxBursts = isMobile ? 2 : 3;
  const maxDpr = isMobile ? 1.5 : 2;
  const frameInterval = 1000 / (isMobile ? 26 : 30);

  let w = 0, h = 0, rafId = 0, lastDraw = 0, paused = document.hidden, destroyed = false;
  let nextBurstAt = 0;
  const bursts = [];

  function getHeroBounds() {
    const hero = document.querySelector('.nvx-hero');
    if (!hero) return null;
    const r = hero.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0 || r.bottom <= 0 || r.top >= window.innerHeight) return null;
    return r;
  }

  function spawnBurst() {
    const hr = getHeroBounds();
    if (!hr || bursts.length >= maxBursts) return;
    // Focus bursts in the upper-right sky of the Hero, matching the mockup
    const cx = hr.left + hr.width * (0.50 + Math.random() * 0.42);
    const cy = hr.top + hr.height * (0.20 + Math.random() * 0.34);
    const rays = isMobile ? 22 : 26;
    const color = goldColors[Math.floor(Math.random() * goldColors.length)];
    const particles = [];
    for (let i = 0; i < rays; i++) {
      const ang = (Math.PI * 2 * i) / rays + (Math.random() - 0.5) * 0.12;
      const spd = (isMobile ? 1.15 : 1.45) + Math.random() * 1.15;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        len: 3 + Math.random() * 2.5,
        life: 0,
        maxLife: 34 + Math.random() * 16
      });
    }
    bursts.push({ cx, cy, particles, color, age: 0 });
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
  spawnBurst();

  function tick(ts) {
    if (destroyed) return;
    if (!paused && ts - lastDraw >= frameInterval) {
      lastDraw = ts;
      ctx.clearRect(0, 0, w, h);

      const hr = getHeroBounds();
      if (hr) {
        if (ts > nextBurstAt) {
          spawnBurst();
          nextBurstAt = ts + (isMobile ? 1700 : 1300) / intensity;
        }

        ctx.save();
        ctx.beginPath();
        ctx.rect(hr.left, Math.max(0, hr.top), hr.width, hr.height - 16);
        ctx.clip();

        for (let b = bursts.length - 1; b >= 0; b--) {
          const burst = bursts[b];
          burst.age += 1;
          let alive = false;

          // Subtle flash glow at burst center during early frames
          if (burst.age < 16) {
            const flashAlpha = (1 - burst.age / 16) * 0.45;
            const grd = ctx.createRadialGradient(burst.cx, burst.cy, 0, burst.cx, burst.cy, 22);
            grd.addColorStop(0, 'rgba(255, 250, 224, ' + flashAlpha + ')');
            grd.addColorStop(1, 'rgba(255, 227, 160, 0)');
            ctx.fillStyle = grd;
            ctx.beginPath();
            ctx.arc(burst.cx, burst.cy, 22, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.strokeStyle = burst.color;
          ctx.fillStyle = '#FFFDF0';
          ctx.lineWidth = 1.45;
          ctx.lineCap = 'round';

          for (let i = 0; i < burst.particles.length; i++) {
            const p = burst.particles[i];
            p.life += 1;
            if (p.life >= p.maxLife) continue;
            alive = true;
            const tailX = p.x - p.vx * p.len;
            const tailY = p.y - p.vy * p.len;
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.965;
            p.vy = p.vy * 0.965 + 0.022;

            const alpha = Math.max(0, 1 - p.life / p.maxLife) * 0.85;
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();

            if (p.life < p.maxLife * 0.7) {
              ctx.beginPath();
              ctx.arc(p.x, p.y, 1.0, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          if (!alive) bursts.splice(b, 1);
        }
        ctx.restore();
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  function onVisibility() { paused = document.hidden; }
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  rafId = requestAnimationFrame(tick);

  activeController = () => {
    destroyed = true;
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', onVisibility);
    canvas.remove();
  };
  return activeController;
}

export function stopSnow() {
  if (activeController) {
    activeController();
    activeController = null;
  }
}
