// Shared drawing helpers. Every function is a pure function of its inputs so any
// frame can be rendered independently (parallel workers, scrubbing).
const W = 1920, H = 1080;
const COL = {
  purple: '#6622F2', blue: '#004EFF', ink: '#0B0B12', gray: '#454453', mute: '#8C8C9A',
  soft: '#5B5B6B', rule: '#E1E1E1', card: '#F7F7FA', cardB: '#E6E6EE', dot: '#D7D7DF',
  lav: '#F1EBFF', sky: '#EAF0FF', track: '#D6D6D9',
};
const FONT = {
  disp: '"Inter Display", Inter, sans-serif',
  sans: 'Inter, sans-serif',
  mono: '"JetBrains Mono", "DejaVu Sans Mono", monospace',
};
const TAU = Math.PI * 2;

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const E = {
  lin: t => t,
  io: t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  o: t => 1 - Math.pow(1 - t, 3),
  o5: t => 1 - Math.pow(1 - t, 5),
  i: t => t * t * t,
  sine: t => 0.5 - 0.5 * Math.cos(Math.PI * t),
  back: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
// progress of t through [a, a+d] with easing
const P = (t, a, d, e = E.io) => e(clamp((t - a) / d));
// 1 inside [a,b], fading in/out over f seconds at each edge
const window01 = (t, a, b, f = 0.4) => Math.min(P(t, a, f), 1 - P(t, b - f, f));

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (i, s = 0) => { const r = rng(i * 9973 + s * 7919 + 17); r(); return r(); };

function hex2rgb(h) { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); }
function rgba(h, a = 1) { const [r, g, b] = hex2rgb(h); return `rgba(${r},${g},${b},${a})`; }
function mixc(h1, h2, t, a = 1) {
  const x = hex2rgb(h1), y = hex2rgb(h2);
  return `rgba(${Math.round(lerp(x[0], y[0], t))},${Math.round(lerp(x[1], y[1], t))},${Math.round(lerp(x[2], y[2], t))},${a})`;
}
function mixHex(h1, h2, t) {
  const x = hex2rgb(h1), y = hex2rgb(h2);
  return '#' + [0, 1, 2].map(i => Math.round(lerp(x[i], y[i], clamp(t))).toString(16).padStart(2, '0')).join('');
}
function hgrad(ctx, x0, x1, c0 = COL.purple, c1 = COL.blue, a = 1) {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, rgba(c0, a)); g.addColorStop(1, rgba(c1, a));
  return g;
}

// ---------- text ----------
function font(ctx, size, weight = 400, fam = 'sans') { ctx.font = `${weight} ${size}px ${FONT[fam]}`; }
function txt(ctx, s, x, y, o = {}) {
  const a = o.alpha ?? 1;
  if (a <= 0.001) return 0;
  ctx.save();
  font(ctx, o.size || 24, o.weight || 400, o.fam || 'sans');
  ctx.letterSpacing = (o.ls || 0) + 'px';
  ctx.fillStyle = o.color || COL.ink;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.base || 'alphabetic';
  ctx.globalAlpha *= a;
  ctx.fillText(s, x, y);
  const w = ctx.measureText(s).width;
  ctx.restore();
  return w;
}
// text that fades in while rising a few pixels
function rise(ctx, s, x, y, o, p, dy = 16) {
  if (p <= 0) return;
  txt(ctx, s, x, y + (1 - p) * dy, { ...o, alpha: (o.alpha ?? 1) * p });
}
function measure(ctx, s, o = {}) {
  ctx.save(); font(ctx, o.size || 24, o.weight || 400, o.fam || 'sans');
  ctx.letterSpacing = (o.ls || 0) + 'px';
  const w = ctx.measureText(s).width; ctx.restore(); return w;
}
function wrap(ctx, s, maxW, o = {}) {
  const words = s.split(' '); const lines = []; let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (measure(ctx, test, o) > maxW && cur) { lines.push(cur); cur = w; } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}
// paragraph with typewriter reveal: shows the first `chars` characters
function para(ctx, s, x, y, maxW, lh, o = {}, chars = Infinity) {
  const lines = wrap(ctx, s, maxW, o);
  let left = chars;
  lines.forEach((ln, i) => {
    if (left <= 0) return;
    const part = ln.slice(0, Math.max(0, Math.floor(left)));
    txt(ctx, part, x, y + i * lh, o);
    left -= ln.length + 1;
  });
  return { lines, h: lines.length * lh };
}
// a line made of styled segments; align: left|center|right
function rich(ctx, segs, x, y, align = 'left', alpha = 1) {
  const ws = segs.map(s => measure(ctx, s.t, s));
  const total = ws.reduce((a, b) => a + b, 0);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  segs.forEach((s, i) => { txt(ctx, s.t, cx, y + (s.dy || 0), { ...s, alpha: (s.alpha ?? 1) * alpha }); cx += ws[i]; });
  return total;
}

// ---------- shapes ----------
function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}
function dot(ctx, x, y, r, color, a = 1) {
  if (a <= 0) return;
  ctx.fillStyle = rgba(color, a); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
function ring(ctx, x, y, r, color, a = 1, lw = 1.5) {
  if (a <= 0) return;
  ctx.strokeStyle = rgba(color, a); ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
}
function glow(ctx, x, y, r, color, a = 0.35) {
  if (a <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
}
function line(ctx, x0, y0, x1, y1, color, a = 1, lw = 1, dash) {
  if (a <= 0) return;
  ctx.save(); ctx.strokeStyle = rgba(color, a); ctx.lineWidth = lw;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore();
}
function arrowHead(ctx, x, y, ang, size, color, a = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.fillStyle = rgba(color, a);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-size, -size * 0.55); ctx.lineTo(-size, size * 0.55); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// polyline from a function y(x) over [x0,x1]; p = draw-on progress
function plot(ctx, f, x0, x1, step = 3, p = 1) {
  const xe = lerp(x0, x1, clamp(p));
  ctx.beginPath(); ctx.moveTo(x0, f(x0));
  for (let x = x0 + step; x <= xe; x += step) ctx.lineTo(x, f(x));
  ctx.lineTo(xe, f(xe));
}
function cursor(ctx, x, y, a = 1, pressed = 0) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); const s = 1 - 0.12 * pressed; ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(0, 30); ctx.lineTo(8, 23); ctx.lineTo(13.5, 35); ctx.lineTo(18.5, 33); ctx.lineTo(13, 21.5); ctx.lineTo(23, 21.5); ctx.closePath();
  ctx.fillStyle = COL.ink; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fill();
  if (pressed > 0) ring(ctx, 0, 0, 14 + 10 * pressed, COL.blue, 0.5 * (1 - pressed) + 0.2, 2);
  ctx.restore();
}
function check(ctx, x, y, s, color, a = 1, lw = 3) {
  ctx.save(); ctx.strokeStyle = rgba(color, a); ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x - s * 0.5, y); ctx.lineTo(x - s * 0.12, y + s * 0.38); ctx.lineTo(x + s * 0.55, y - s * 0.4); ctx.stroke(); ctx.restore();
}

// ---------- Hue Labs mark: two blobs joined by a smooth, pinched bridge ----------
function logoPaths(c1, r1, c2, r2, A = 0.95, hk = 0.42) {
  // returns separate pieces (filled one by one so path windings never cancel)
  const ang = Math.atan2(c2[1] - c1[1], c2[0] - c1[0]);
  const V = (c, a, r) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
  const pieces = [];
  for (const sg of [1, -1]) {
    const a1 = ang + sg * A, a2 = ang + Math.PI - sg * A;
    const P1 = V(c1, a1, r1), P2 = V(c2, a2, r2);
    const L = hk * Math.hypot(P2[0] - P1[0], P2[1] - P1[1]);
    const H1 = V(P1, a1 - sg * Math.PI / 2, L), H2 = V(P2, a2 + sg * Math.PI / 2, L);
    const p = new Path2D();
    p.moveTo(c1[0], c1[1]); p.lineTo(...P1); p.bezierCurveTo(...H1, ...H2, ...P2); p.lineTo(c2[0], c2[1]); p.closePath();
    pieces.push(p);
  }
  for (const [c, r] of [[c1, r1], [c2, r2]]) { const p = new Path2D(); p.arc(c[0], c[1], r, 0, TAU); pieces.push(p); }
  return pieces;
}
function logo(ctx, x, y, s, a = 1) {
  // s = overall width of the mark; drawn from its top-left corner
  if (a <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= a;
  const k = s / 100;
  const pieces = logoPaths([29 * k, 63 * k], 27 * k, [73 * k, 26 * k], 24 * k);
  const g = ctx.createLinearGradient(5 * k, 90 * k, 95 * k, 5 * k);
  g.addColorStop(0, '#C7A9F2'); g.addColorStop(0.5, '#A083E4'); g.addColorStop(1, '#88A6E6');
  ctx.fillStyle = g; for (const p of pieces) ctx.fill(p);
  ctx.strokeStyle = g; ctx.lineWidth = 6 * k; ctx.beginPath(); ctx.moveTo(29 * k, 63 * k); ctx.lineTo(73 * k, 26 * k); ctx.stroke();
  ctx.restore();
}
