// Lightweight Canvas 2D Snowfall — visible on BOTH crimson headers and light white cards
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
  if (!ctx) {
    canvas.remove();
    return null;
  }

  const intensity = options.intensity === 'medium' ? 1.4 : 1;
  const isMobile = window.innerWidth < 640;
  const count = Math.round((isMobile ? 20 : 32) * intensity);
  const maxDpr = isMobile ? 1.5 : 2;
  const frameInterval = 1000 / (isMobile ? 24 : 30);

  let w = 0;
  let h = 0;
  let rafId = 0;
  let lastDraw = 0;
  let paused = document.hidden;
  let destroyed = false;

  const flakes = [];
  function resetFlake(f, randomY) {
    f.x = Math.random() * (w || 390);
    f.y = randomY ? Math.random() * (h || 800) : -10;
    f.r = 1.8 + Math.random() * 2.8;
    f.vy = 0.45 + Math.random() * 0.75;
    f.vx = -0.25 + Math.random() * 0.5;
    f.alpha = 0.55 + Math.random() * 0.35;
    f.phase = Math.random() * Math.PI * 2;
    f.crystal = Math.random() > 0.65;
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
  for (let i = 0; i < count; i++) {
    const f = {};
    resetFlake(f, true);
    flakes.push(f);
  }

  function drawCrystal(x, y, r, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(200, 30, 43, ' + (alpha * 0.32).toFixed(2) + ')';
    ctx.lineWidth = 1.1;
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(-r * 1.4, 0);
      ctx.lineTo(r * 1.4, 0);
      ctx.stroke();
      ctx.rotate(Math.PI / 3);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, ' + alpha.toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function tick(ts) {
    if (destroyed) return;
    if (!paused && ts - lastDraw >= frameInterval) {
      lastDraw = ts;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += 0.022;
        f.y += f.vy;
        f.x += f.vx + Math.sin(f.phase) * 0.3;
        if (f.y > h + 10) resetFlake(f, false);
        if (f.x > w + 10) f.x = -10;
        if (f.x < -10) f.x = w + 10;
        if (f.crystal) {
          drawCrystal(f.x, f.y, f.r, f.alpha);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 252, 250, ' + f.alpha.toFixed(2) + ')';
          ctx.fill();
          ctx.strokeStyle = 'rgba(180, 35, 50, ' + (f.alpha * 0.22).toFixed(2) + ')';
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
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
      flakes.length = 0;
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
