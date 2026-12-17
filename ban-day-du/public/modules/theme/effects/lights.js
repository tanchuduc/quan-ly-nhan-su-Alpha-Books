// Twinkling Christmas String Lights (adapted from Christmas.2006 frame-lights, glowing 4-color bulbs)
let lightSeq = 0;

const BULB_PALETTES = [
  { id: 'r', light: '#ff9980', mid: '#e04240', dark: '#853c36' }, // Festive Red
  { id: 'g', light: '#ffe5a2', mid: '#e5b84b', dark: '#8f7138' }, // Warm Gold
  { id: 'p', light: '#a3ecb5', mid: '#3fa365', dark: '#27593b' }, // Pine Green
  { id: 'b', light: '#bceaff', mid: '#6fb6d6', dark: '#365f73' }  // Winter Ice
];

export function mountStringLights(target, options = {}) {
  if (!target) return null;
  const existing = target.querySelector(':scope > .ab-string-lights');
  if (existing) existing.remove();

  const rect = target.getBoundingClientRect();
  const width = Math.max(240, Math.round(rect.width || target.clientWidth || 360));
  const height = options.height || 34;
  const spacing = options.spacing || 34;
  const count = Math.max(7, Math.floor(width / spacing));
  const prefix = 'ab-l-' + (++lightSeq);

  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'ab-string-lights');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('data-twinkling', 'true');

  const defs = document.createElementNS(ns, 'defs');
  BULB_PALETTES.forEach((p, idx) => {
    const lg = document.createElementNS(ns, 'linearGradient');
    lg.id = `${prefix}-b${idx}`;
    lg.setAttribute('x1', '0'); lg.setAttribute('y1', '0');
    lg.setAttribute('x2', '1'); lg.setAttribute('y2', '0.8');
    lg.innerHTML = `<stop stop-color="${p.light}"/><stop offset="0.45" stop-color="${p.mid}"/><stop offset="1" stop-color="${p.dark}"/>`;
    defs.appendChild(lg);

    const rg = document.createElementNS(ns, 'radialGradient');
    rg.id = `${prefix}-g${idx}`;
    rg.innerHTML = `<stop stop-color="${p.light}" stop-opacity="0.78"/><stop offset="0.32" stop-color="${p.light}" stop-opacity="0.28"/><stop offset="1" stop-color="${p.light}" stop-opacity="0"/>`;
    defs.appendChild(rg);
  });
  svg.appendChild(defs);

  // Scalloped wire path across the top
  const step = width / count;
  let wireD = `M 0 3`;
  for (let i = 0; i < count; i++) {
    const x1 = i * step;
    const xm = x1 + step / 2;
    const x2 = (i + 1) * step;
    wireD += ` Q ${xm.toFixed(1)} 10 ${x2.toFixed(1)} 3`;
  }
  const wire = document.createElementNS(ns, 'path');
  wire.setAttribute('d', wireD);
  wire.setAttribute('fill', 'none');
  wire.setAttribute('stroke', 'rgba(34, 62, 46, 0.78)');
  wire.setAttribute('stroke-width', '1.6');
  svg.appendChild(wire);

  const phases = [0, 1, 2].map(pIdx => {
    const g = document.createElementNS(ns, 'g');
    g.setAttribute('class', 'ab-light-phase');
    g.style.animationDelay = `-${(pIdx * 0.6).toFixed(1)}s`;
    svg.appendChild(g);
    return g;
  });

  for (let i = 0; i < count; i++) {
    const cx = (i + 0.5) * step;
    const cy = 7.5;
    const cIdx = i % BULB_PALETTES.length;
    const p = BULB_PALETTES[cIdx];

    const bulbG = document.createElementNS(ns, 'g');
    bulbG.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy}) scale(0.88)`);
    bulbG.innerHTML =
      `<rect x="-3" y="-3" width="6" height="4" rx="1" fill="#2f4a39"/>` +
      `<path d="M-2.8 1C-5.5 4-4.5 9-1.8 11.8Q0 14.2 1.8 11.8C4.5 9 5.5 4 2.8 1Z" fill="url(#${prefix}-b${cIdx})" stroke="${p.dark}" stroke-width="0.5"/>` +
      `<path d="M-2 3.8Q-3 6-1.2 8.4" fill="none" stroke="#fff9df" stroke-opacity="0.7" stroke-width="0.9" stroke-linecap="round"/>`;
    svg.appendChild(bulbG);

    const glowG = document.createElementNS(ns, 'g');
    glowG.setAttribute('transform', `translate(${cx.toFixed(1)} ${cy + 6})`);
    glowG.innerHTML = `<circle cx="0" cy="0" r="15" fill="url(#${prefix}-g${cIdx})"/>`;
    phases[i % 3].appendChild(glowG);
  }

  target.appendChild(svg);
  return svg;
}
