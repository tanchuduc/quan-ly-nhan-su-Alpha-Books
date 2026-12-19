// Festive Birthday Confetti & Ribbon Streamers (Alpha Orange, Gold, Coral) — respects reduced-motion & saveData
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

  const colors = ['#F47830', '#F2C94C', '#D95F18', '#FFD88A', '#F27D65'];
  const intensity = options.intensity === 'medium' ? 1.4 : 1;
  const isMobile = window.innerWidth < 640;
  const count = Math.round((isMobile ? 22 : 34) * intensity);
  const maxDpr = isMobile ? 1.5 : 2;
  const frameInterval = 1000 / (isMobile ? 24 : 30);

  let w = 0, h = 0, rafId = 0, lastDraw = 0, paused = document.hidden, destroyed = false;
  const pieces = [];

  function resetPiece(p, initialBurst) {
    if (initialBurst) {
      p.x = (w || 390) * (0.15 + Math.random() * 0.7);
      p.y = (h || 800) * (0.05 + Math.random() * 0.35);
      p.vx = -2.2 + Math.random() * 4.4;
      p.vy = -1.6 + Math.random() * 2.4;
    } else {
      p.x = Math.random() * (w || 390);
      p.y = -14;
      p.vx = -0.45 + Math.random() * 0.9;
      p.vy = 0.65 + Math.random() * 1.05;
    }
    p.kind = Math.random() < 0.25 ? 'star' : Math.random() < 0.5 ? 'ribbon' : 'rect';
    p.w = 5 + Math.random() * 5;
    p.h = 2.6 + Math.random() * 2.8;
    p.rot = Math.random() * Math.PI * 2;
    p.vrot = -0.06 + Math.random() * 0.12;
    p.tilt = Math.random() * Math.PI * 2;
    p.alpha = 0.65 + Math.random() * 0.3;
    p.color = colors[Math.floor(Math.random() * colors.length)];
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
  for (let i = 0; i < count; i++) { const p = {}; resetPiece(p, i < count * 0.55); pieces.push(p); }

  function drawStar(r) {
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      const a2 = a1 + Math.PI / 5;
      ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
      ctx.lineTo(Math.cos(a2) * (r * 0.45), Math.sin(a2) * (r * 0.45));
    }
    ctx.closePath();
    ctx.fill();
  }

  function tick(ts) {
    if (destroyed) return;
    if (!paused && ts - lastDraw >= frameInterval) {
      lastDraw = ts;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        p.vx *= 0.985;
        p.vy = Math.min(1.85, p.vy + 0.035);
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.tilt) * 0.38;
        p.rot += p.vrot;
        p.tilt += 0.06;
        if (p.y > h + 16) resetPiece(p, false);
        if (p.x > w + 16) p.x = -16;
        if (p.x < -16) p.x = w + 16;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.max(0.35, Math.abs(Math.cos(p.tilt))));
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        if (p.kind === 'star') {
          drawStar(p.w * 0.55);
        } else if (p.kind === 'ribbon') {
          ctx.fillRect(-p.w * 0.75, -1.4, p.w * 1.5, 2.8);
        } else {
          ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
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
      pieces.length = 0;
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
