// Lightweight Canvas 2D Tet Blossom Petals (5-petal Hoa Mai Gold & Hoa Đào Pink) — respects reduced-motion & saveData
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

  const palettes = [
    { fill: '#FFD95A', center: '#D97706', whole: true },  // Hoa mai vàng 5 cánh
    { fill: '#FFCAD4', center: '#C81E25', whole: true },  // Hoa đào hồng phớt
    { fill: '#FFE27A', center: '#B45309', whole: false }, // Cánh mai rời
    { fill: '#F9A8B8', center: '#BE185D', whole: false }  // Cánh đào rời
  ];
  const intensity = options.intensity === 'medium' ? 1.4 : 1;
  const isMobile = window.innerWidth < 640;
  const count = Math.round((isMobile ? 18 : 28) * intensity);
  const maxDpr = isMobile ? 1.5 : 2;
  const frameInterval = 1000 / (isMobile ? 24 : 30);

  let w = 0, h = 0, rafId = 0, lastDraw = 0, paused = document.hidden, destroyed = false;
  const petals = [];

  function resetPetal(p, randomY) {
    p.x = Math.random() * (w || 390);
    p.y = randomY ? Math.random() * (h || 800) : -14;
    p.size = 4.2 + Math.random() * 3.4;
    p.vy = 0.45 + Math.random() * 0.72;
    p.vx = -0.32 + Math.random() * 0.64;
    p.rot = Math.random() * Math.PI * 2;
    p.vrot = -0.025 + Math.random() * 0.05;
    p.sway = Math.random() * Math.PI * 2;
    p.alpha = 0.65 + Math.random() * 0.28;
    p.pal = palettes[Math.floor(Math.random() * palettes.length)];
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
  for (let i = 0; i < count; i++) { const p = {}; resetPetal(p, true); petals.push(p); }

  function drawBlossom(size, pal) {
    ctx.fillStyle = pal.fill;
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI * 2) / 5);
      ctx.beginPath();
      ctx.ellipse(0, -size * 0.68, size * 0.36, size * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = pal.center;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSinglePetal(size, pal) {
    ctx.fillStyle = pal.fill;
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.bezierCurveTo(size * 0.75, -size * 0.35, size * 0.65, size * 0.65, 0, size * 0.85);
    ctx.bezierCurveTo(-size * 0.65, size * 0.65, -size * 0.75, -size * 0.35, 0, -size);
    ctx.fill();
  }

  function tick(ts) {
    if (destroyed) return;
    if (!paused && ts - lastDraw >= frameInterval) {
      lastDraw = ts;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.y += p.vy;
        p.sway += 0.04;
        p.x += p.vx + Math.sin(p.sway) * 0.42;
        p.rot += p.vrot;
        if (p.y > h + 16) resetPetal(p, false);
        if (p.x > w + 16) p.x = -16;
        if (p.x < -16) p.x = w + 16;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(p.sway)));
        ctx.globalAlpha = p.alpha;
        if (p.pal.whole) {
          drawBlossom(p.size, p.pal);
        } else {
          drawSinglePetal(p.size, p.pal);
        }
        ctx.restore();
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
      petals.length = 0;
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
