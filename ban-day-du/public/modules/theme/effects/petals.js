// Lightweight Canvas 2D Golden Bokeh & 4-Point Spring Sparkles (Tet Dinh Mui 2027) — scoped to Hero, respects reduced-motion & saveData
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

  const isMobile = window.innerWidth < 640;
  const intensity = options.intensity === 'medium' ? 1.35 : 1;
  const bokehCount = Math.round((isMobile ? 14 : 22) * intensity);
  const starCount = Math.round((isMobile ? 6 : 10) * intensity);
  const maxDpr = isMobile ? 1.5 : 2;
  const frameInterval = 1000 / (isMobile ? 24 : 30);

  let w = 0, h = 0, rafId = 0, lastDraw = 0, paused = document.hidden, destroyed = false;
  const bokehs = [];
  const stars = [];

  function getHeroBounds() {
    const hero = document.querySelector('.nvx-hero');
    if (!hero) return null;
    const r = hero.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0 || r.bottom <= 0 || r.top >= window.innerHeight) return null;
    return r;
  }

  function resetBokeh(b, randomY) {
    const hr = getHeroBounds();
    const left = hr ? hr.left : 0;
    const width = hr ? hr.width : (w || 390);
    const top = hr ? Math.max(0, hr.top) : 0;
    const height = hr ? hr.height : 340;

    b.x = left + Math.random() * width;
    b.y = randomY ? top + Math.random() * height : top + height - 12;
    b.r = 3 + Math.random() * 6.5;
    b.vy = -(0.14 + Math.random() * 0.24);
    b.vx = -0.10 + Math.random() * 0.20;
    b.phase = Math.random() * Math.PI * 2;
    b.speed = 0.025 + Math.random() * 0.03;
    b.warm = Math.random() > 0.35;
  }

  function resetStar(s) {
    const hr = getHeroBounds();
    const left = hr ? hr.left : 0;
    const width = hr ? hr.width : (w || 390);
    const top = hr ? Math.max(0, hr.top) : 0;
    const height = hr ? hr.height : 340;

    s.x = left + width * (0.08 + Math.random() * 0.84);
    s.y = top + height * (0.10 + Math.random() * 0.72);
    s.size = 4.5 + Math.random() * 5.5;
    s.phase = Math.random() * Math.PI * 2;
    s.speed = 0.035 + Math.random() * 0.035;
    s.rot = (Math.random() - 0.5) * 0.25;
  }

  function drawFourPointStar(x, y, r, rot, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.globalAlpha = alpha;

    // Soft halo behind star
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.9);
    glow.addColorStop(0, 'rgba(255, 248, 214, 0.55)');
    glow.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Crisp 4-point sparkle
    const inner = r * 0.22;
    ctx.fillStyle = '#FFF9DE';
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(inner, -inner, r, 0);
    ctx.quadraticCurveTo(inner, inner, 0, r);
    ctx.quadraticCurveTo(-inner, inner, -r, 0);
    ctx.quadraticCurveTo(-inner, -inner, 0, -r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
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
  for (let i = 0; i < bokehCount; i++) {
    const b = {};
    resetBokeh(b, true);
    bokehs.push(b);
  }
  for (let i = 0; i < starCount; i++) {
    const s = {};
    resetStar(s);
    stars.push(s);
  }

  function tick(ts) {
    if (destroyed) return;
    if (!paused && ts - lastDraw >= frameInterval) {
      lastDraw = ts;
      ctx.clearRect(0, 0, w, h);

      const hr = getHeroBounds();
      if (hr) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(hr.left, Math.max(0, hr.top), hr.width, hr.height - 14);
        ctx.clip();

        // 1. Soft drifting golden bokeh orbs
        for (let i = 0; i < bokehs.length; i++) {
          const b = bokehs[i];
          b.y += b.vy;
          b.x += b.vx;
          b.phase += b.speed;
          if (b.y < hr.top - b.r || b.x < hr.left - 16 || b.x > hr.right + 16) {
            resetBokeh(b, false);
          }
          const alpha = 0.16 + 0.34 * (0.5 + 0.5 * Math.sin(b.phase));
          const grd = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
          if (b.warm) {
            grd.addColorStop(0, 'rgba(255, 250, 224, ' + (alpha * 1.15) + ')');
            grd.addColorStop(0.45, 'rgba(255, 224, 130, ' + (alpha * 0.75) + ')');
            grd.addColorStop(1, 'rgba(255, 190, 80, 0)');
          } else {
            grd.addColorStop(0, 'rgba(255, 245, 230, ' + alpha + ')');
            grd.addColorStop(0.5, 'rgba(255, 210, 150, ' + (alpha * 0.55) + ')');
            grd.addColorStop(1, 'rgba(255, 180, 90, 0)');
          }
          ctx.fillStyle = grd;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // 2. Twinkling 4-point spring sparkles
        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          s.phase += s.speed;
          const wave = 0.5 + 0.5 * Math.sin(s.phase);
          if (wave < 0.04 && Math.random() < 0.15) {
            resetStar(s);
          }
          const alpha = 0.12 + 0.78 * (wave * wave);
          const curSize = s.size * (0.65 + 0.45 * wave);
          drawFourPointStar(s.x, s.y, curSize, s.rot + wave * 0.15, alpha);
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
