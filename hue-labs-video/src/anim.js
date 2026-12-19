'use strict';
/* HUE LABS — The Human Understanding Gap
   Deterministic 1920×1080 (16:9) canvas animation.
   draw(t) paints the frame at t seconds. Every element is a pure function of t
   (no per-frame state), so frames can be rendered in any order and in parallel.
   Narration cues come from timeline.js (word-aligned voiceover). */

const W = 1920, H = 1080, DUR = 60, TAU = Math.PI * 2;
const C = {
  blue: '#1F45FF', violet: '#7B2FF7', ink: '#0B0B14', grey: '#6E7282',
  mid: '#AEB2BF', hair: '#E1E3EA', faint: '#F3F4F8', ghost: '#A79FC4',
};
const FD = '"HL Display", sans-serif', FS = '"HL Sans", sans-serif', FM = '"HL Mono", monospace';

const cv = document.getElementById('c');
const X = cv.getContext('2d');
let LA = 1; // layer alpha

/* ------------------------------------------------------------------ math */
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const eio = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eo = x => 1 - Math.pow(1 - x, 3);
const eo5 = x => 1 - Math.pow(1 - x, 5);
const hash = (i, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7 + 0.123) * 43758.5453; return v - Math.floor(v); };
function rng(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const inout = (t, a, b, fi = .5, fo = .5) => Math.min(eio(ramp(t, a, a + fi)), 1 - eio(ramp(t, b - fo, b)));
function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mix(a, b, t) { const A = hex(a), B = hex(b); t = clamp(t); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; }
function kf(t, keys) {
  if (t <= keys[0][0]) return { ...keys[0][1] };
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, a] = keys[i - 1], [t1, b] = keys[i], e = eio((t - t0) / (t1 - t0)), o = {};
      for (const k in b) o[k] = lerp(a[k], b[k], e);
      return o;
    }
  }
  return { ...keys[keys.length - 1][1] };
}
function cue(line, word, nth = 1) {
  let k = 0;
  for (const w of VO[line].words) if (w.w === word && ++k === nth) return w.s;
  throw new Error(`no cue ${line}/${word}/${nth}`);
}

/* ------------------------------------------------------------ primitives */
function layer(a, fn) { if (a <= 0.003) return; const p = LA; LA *= a; fn(); LA = p; }
function ga(a = 1) { X.globalAlpha = clamp(LA * a); }
function setFont(size, weight = 400, fam = FS) { X.font = `${weight} ${size}px ${fam}`; }
function tw(s, size, weight = 400, fam = FS, ls = 0) {
  setFont(size, weight, fam); X.letterSpacing = ls + 'px';
  const w = X.measureText(s).width - (ls && s.length ? ls : 0); X.letterSpacing = '0px'; return w;
}
function txt(s, x, y, o = {}) {
  const a = o.a ?? 1; if (a <= 0.003) return;
  setFont(o.size || 28, o.weight || 400, o.fam || FS);
  X.letterSpacing = (o.ls || 0) + 'px';
  X.textAlign = o.align || 'left'; X.textBaseline = 'alphabetic';
  X.fillStyle = o.col || C.ink; ga(a);
  const dx = o.ls ? (o.align === 'center' ? o.ls / 2 : o.align === 'right' ? o.ls : 0) : 0;
  X.fillText(s, x + dx, y);
  X.letterSpacing = '0px';
}
function dot(x, y, r, col, a = 1) { if (r <= 0.05 || a <= 0.003) return; ga(a); X.fillStyle = col; X.beginPath(); X.arc(x, y, r, 0, TAU); X.fill(); }
function ring(x, y, r, col, lw = 2, a = 1, dash) {
  if (r <= 0.05 || a <= 0.003) return; ga(a); X.strokeStyle = col; X.lineWidth = lw; X.setLineDash(dash || []);
  X.beginPath(); X.arc(x, y, r, 0, TAU); X.stroke(); X.setLineDash([]);
}
function arcS(x, y, r, a0, a1, col, lw = 2, a = 1, dash) {
  if (a <= 0.003 || a1 <= a0) return; ga(a); X.strokeStyle = col; X.lineWidth = lw; X.lineCap = 'round'; X.setLineDash(dash || []);
  X.beginPath(); X.arc(x, y, r, a0, a1); X.stroke(); X.setLineDash([]);
}
function seg(x1, y1, x2, y2, col, lw = 2, a = 1, p = 1, dash) {
  if (p <= 0 || a <= 0.003) return; ga(a); X.strokeStyle = col; X.lineWidth = lw; X.lineCap = 'round'; X.setLineDash(dash || []);
  X.beginPath(); X.moveTo(x1, y1); X.lineTo(lerp(x1, x2, p), lerp(y1, y2, p)); X.stroke(); X.setLineDash([]);
}
function poly(pts, col, lw = 2, a = 1, dash) {
  if (a <= 0.003 || pts.length < 2) return; ga(a); X.strokeStyle = col; X.lineWidth = lw; X.lineCap = 'round'; X.lineJoin = 'round';
  X.setLineDash(dash || []); X.beginPath(); X.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) X.lineTo(pts[i][0], pts[i][1]);
  X.stroke(); X.setLineDash([]);
}
function rbox(x, y, w, h, r, o = {}) {
  X.beginPath(); X.roundRect(x, y, w, h, r);
  if (o.fill) { ga(o.fa ?? o.a ?? 1); X.fillStyle = o.fill; X.fill(); }
  if (o.stroke) { ga(o.a ?? 1); X.strokeStyle = o.stroke; X.lineWidth = o.lw || 2; X.setLineDash(o.dash || []); X.stroke(); X.setLineDash([]); }
}
function arrowHead(x, y, ang, size, col, a = 1) {
  ga(a); X.fillStyle = col; X.beginPath();
  X.moveTo(x + Math.cos(ang) * size, y + Math.sin(ang) * size);
  X.lineTo(x + Math.cos(ang + 2.5) * size * .8, y + Math.sin(ang + 2.5) * size * .8);
  X.lineTo(x + Math.cos(ang - 2.5) * size * .8, y + Math.sin(ang - 2.5) * size * .8);
  X.closePath(); X.fill();
}
function pill(label, x, y, o = {}) {
  const size = o.size || 22, w = tw(label, size, 500, FM, 2) + 30, h = size + 20;
  const x0 = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
  rbox(x0, y - h / 2, w, h, h / 2, { stroke: o.col, lw: 2, a: o.a ?? 1, fill: o.fill, fa: o.fa });
  txt(label, x0 + 15, y + size * .36, { fam: FM, size, weight: 500, col: o.tcol || o.col, ls: 2, a: o.a ?? 1 });
  return w;
}
function check(x, y, s, col, lw, a = 1, p = 1) { // tick mark
  const pts = [[x - s, y], [x - s * .35, y + s * .65], [x + s, y - s * .75]];
  const P = mkPath(pts); poly(pSub(P, 0, p, 8), col, lw, a);
}

/* ------------------------------------------------------------------ paths */
function mkPath(pts) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, L, len: L[L.length - 1] };
}
function pAt(P, u) {
  const d = clamp(u) * P.len; let i = 1;
  while (i < P.L.length - 1 && P.L[i] < d) i++;
  const s = (d - P.L[i - 1]) / ((P.L[i] - P.L[i - 1]) || 1);
  return [lerp(P.pts[i - 1][0], P.pts[i][0], s), lerp(P.pts[i - 1][1], P.pts[i][1], s)];
}
function pSub(P, u0, u1, n = 40) { const o = []; for (let i = 0; i <= n; i++) o.push(pAt(P, lerp(u0, u1, i / n))); return o; }
function curve(x1, y1, x2, y2, bend, n = 24) { // quadratic, bend = perpendicular offset fraction
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1;
  const qx = mx - dy * bend, qy = my + dx * bend, o = [];
  for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; o.push([v * v * x1 + 2 * v * u * qx + u * u * x2, v * v * y1 + 2 * v * u * qy + u * u * y2]); }
  return o;
}
/* particles travelling along a path; spawned at `rate`/s between t0 and t1, each taking `dur` s */
function stream(P, t, o) {
  const { t0, t1, rate, dur, col, r = 3.2, seed = 0, jit = 0, a = 1 } = o;
  const iMin = Math.max(0, Math.floor((t - dur - t0) * rate) - 1), iMax = Math.floor((Math.min(t, t1) - t0) * rate);
  for (let i = iMin; i <= iMax; i++) {
    const ts = t0 + (i + hash(i, seed) * .5) / rate; if (ts > t1) continue;
    const u = (t - ts) / dur; if (u < 0 || u > 1) continue;
    const [x, y] = pAt(P, o.ease ? o.ease(u) : u);
    const j = (hash(i, seed + 9) - .5) * 2 * jit;
    const c = typeof col === 'function' ? col(u, i) : col;
    dot(x + j, y, r * (.75 + .35 * hash(i, seed + 3)), c, a * Math.pow(Math.sin(u * Math.PI), .5));
  }
}
/* ======================================================= the two structures */
/* AI: a regular, crystalline lattice (precise, computational) */
const AI = (() => {
  const n = [{ x: 0, y: 0, d: 0, r: 10 }];
  for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * Math.PI / 3; n.push({ x: 62 * Math.cos(a), y: 62 * Math.sin(a), d: 1, r: 6.5 }); }
  for (let k = 0; k < 12; k++) { const a = -Math.PI / 2 + k * Math.PI / 6; n.push({ x: 124 * Math.cos(a), y: 124 * Math.sin(a), d: 2, r: 5 }); }
  const e = [];
  for (let k = 0; k < 6; k++) e.push([0, 1 + k]);
  for (let k = 0; k < 6; k++) e.push([1 + k, 1 + (k + 1) % 6]);
  for (let k = 0; k < 6; k++) for (const o of [-1, 0, 1]) e.push([1 + k, 7 + (2 * k + o + 12) % 12]);
  for (let j = 0; j < 12; j++) e.push([7 + j, 7 + (j + 1) % 12]);
  return { n, e };
})();

function drawAI(cx, cy, s, t, o = {}) {
  const a = o.a ?? 1, build = o.build ?? 1, act = o.act ?? 1;
  if (a <= .003 || s <= .01) return;
  layer(a, () => {
    const R = ((t * .7) % 1) * 200;
    const glow = d => act * Math.exp(-Math.pow((d - R) / 28, 2));
    const lw = Math.max(1, 1.9 * Math.sqrt(s));
    const nr = r => r * (s < .5 ? lerp(.5, .85, s / .5) : s);
    for (const [i, j] of AI.e) {
      const A = AI.n[i], B = AI.n[j], dd = (Math.hypot(A.x, A.y) + Math.hypot(B.x, B.y)) / 2;
      const p = eo(ramp(build, .1 + .45 * dd / 124, .45 + .45 * dd / 124));
      seg(cx + A.x * s, cy + A.y * s, cx + B.x * s, cy + B.y * s, C.blue, lw, .26 + .5 * glow(dd), p);
    }
    for (const N of AI.n) {
      const d = Math.hypot(N.x, N.y), p = eo5(ramp(build, d / 124 * .55, d / 124 * .55 + .3)), g = glow(d);
      const x = cx + N.x * s, y = cy + N.y * s;
      dot(x, y, nr(N.r) * p * (1 + .2 * g), C.blue, 1);
      if (s > .3 && g > .04) ring(x, y, (N.r + 8 * g) * s, C.blue, 1.2, .35 * g);
    }
    if (s > .3) ring(cx, cy, 20 * s * eo(ramp(build, .15, .5)), C.blue, 1.4, .45);
  });
}

/* Human cognition: an organic, irregular concept network */
const HU = (() => {
  const R = rng(11), n = []; let g = 0;
  while (n.length < 17 && g++ < 50000) {
    const a = R() * TAU, u = Math.sqrt(R()), x = Math.cos(a) * 178 * u, y = Math.sin(a) * 110 * u;
    if (n.every(m => Math.hypot(m.x - x, m.y - y) > 56)) n.push({ x, y, r: 5 + R() * 3.5, ph: R() * TAU });
  }
  const d = (i, j) => Math.hypot(n[i].x - n[j].x, n[i].y - n[j].y);
  let c0 = 0; n.forEach((m, i) => { if (Math.hypot(m.x, m.y) < Math.hypot(n[c0].x, n[c0].y)) c0 = i; });
  const inT = new Set([c0]), e = [], has = new Set();
  const key = (i, j) => i < j ? i + '-' + j : j + '-' + i;
  while (inT.size < n.length) {
    let best = null;
    for (const i of inT) for (let j = 0; j < n.length; j++) if (!inT.has(j) && (!best || d(i, j) < best[2])) best = [i, j, d(i, j)];
    e.push({ i: best[0], j: best[1] }); has.add(key(best[0], best[1])); inT.add(best[1]);
  }
  n.forEach((m, i) => {
    const near = n.map((_, j) => j).filter(j => j !== i).sort((p, q) => d(i, p) - d(i, q)).slice(0, 2);
    for (const j of near) if (!has.has(key(i, j)) && d(i, j) < 105) { e.push({ i, j }); has.add(key(i, j)); }
  });
  e.forEach((E, k) => { E.k = k; E.bend = (R() - .5) * .45; E.ph = R() * TAU; });
  // label anchors: the top-most and bottom-most node of each half, so a label set above/below never covers a node
  const pick = (half, f) => n.map((m, i) => i).filter(i => (half < 0 ? n[i].x < -30 : n[i].x > 30)).reduce((b, i) => (f(n[i]) > f(n[b]) ? i : b));
  const anchors = [pick(-1, m => -m.y), pick(1, m => -m.y), pick(-1, m => m.y), pick(1, m => m.y)];
  return { n, e, anchors };
})();

function huEdge(E, cx, cy, s) { const A = HU.n[E.i], B = HU.n[E.j]; return mkPath(curve(cx + A.x * s, cy + A.y * s, cx + B.x * s, cy + B.y * s, E.bend, 16)); }
function huNode(i, h) { const N = HU.n[i]; return [h.x + N.x * h.s, h.y + N.y * h.s]; }

function drawHuman(cx, cy, s, t, o = {}) {
  const a = o.a ?? 1, build = o.build ?? 1, coh = o.coh ?? 0, act = o.act ?? 0;
  if (a <= .003 || s <= .01) return;
  layer(a, () => {
    const lw = Math.max(1.2, 2.3 * Math.sqrt(s)), ne = HU.e.length;
    const ec = HU.e.map(E => clamp((coh * 1.15 - E.k / ne) / .15));
    HU.e.forEach((E, k) => {
      const c = ec[k], bp = eo(ramp(build, .1 + .5 * k / ne, .45 + .5 * k / ne)); if (bp <= 0) return;
      const P = huEdge(E, cx, cy, s);
      if (c > .995) { poly(pSub(P, 0, bp, 16), C.violet, lw, .7); return; }
      const stub = lerp(.3 + .06 * Math.sin(t * 2.6 + E.ph), .5, eio(c)) * bp;
      const al = lerp(.62, .7, c), dash = c < .6 ? [7 * Math.max(s, .5), 5 * Math.max(s, .5)] : null;
      poly(pSub(P, 0, stub, 8), C.violet, lw, al, dash);
      poly(pSub(P, 1 - stub, 1, 8), C.violet, lw, al, dash);
    });
    if (act > 0) HU.e.forEach((E, k) => {
      if (ec[k] < .99 || k % 2) return;
      const u = (t * .55 + E.ph / TAU) % 1, [x, y] = pAt(huEdge(E, cx, cy, s), u);
      dot(x, y, 2.6 * Math.max(s, .6), C.violet, act * Math.sin(u * Math.PI));
    });
    const nc = HU.n.map(() => [0, 0]);
    HU.e.forEach((E, k) => { nc[E.i][0] += ec[k]; nc[E.i][1]++; nc[E.j][0] += ec[k]; nc[E.j][1]++; });
    HU.n.forEach((N, i) => {
      const c = nc[i][1] ? nc[i][0] / nc[i][1] : coh, q = hash(i, 4) * .45;
      const p = eo5(ramp(build, q, q + .4)); if (p <= 0) return;
      const fl = 1 - (1 - c) * (.3 + .3 * Math.sin(t * 5.7 + N.ph));
      let h = 0;
      if (o.hits) for (const Hh of o.hits) if (Hh.i === i) { const dd = t - Hh.t; if (dd >= 0 && dd < .7) h = Math.max(h, 1 - dd / .7); }
      const x = cx + N.x * s, y = cy + N.y * s, r = N.r * 1.15 * (s < .5 ? lerp(.45, .8, s / .5) : s) * p;
      dot(x, y, r, C.violet, clamp(c * fl + h * .7));
      ring(x, y, r, C.violet, Math.max(1.3, 2.2 * s), (1 - c) * .95 * fl);
      if (h > 0 && s > .3) ring(x, y, r + (4 + 14 * (1 - h)) * s, C.violet, 1.3, h * .55);
    });
  });
}

/* small shared pieces */
function nameTag(x, y, s, col, a, align = 'left') { txt(s, x, y, { fam: FM, size: 24, weight: 500, col, ls: 3, a, align }); }
function typeOn(s, p) { const n = Math.floor([...s].length * clamp(p)); return [...s].slice(0, n).join(''); }
function cross(x, y, s, col, lw, a = 1) { seg(x - s, y - s, x + s, y + s, col, lw, a); seg(x + s, y - s, x - s, y + s, col, lw, a); }
/* horizontal qualitative bar (no numbers) */
function bar(x, y, w, h, val, col, a) {
  if (a <= .003) return;
  rbox(x, y - h / 2, w, h, h / 2, { fill: C.faint, stroke: C.hair, lw: 1.5, a });
  if (val > .002) rbox(x, y - h / 2, Math.max(h, w * val), h, h / 2, { fill: col, a });
}

/* ============================================================ actors */
// x, y, scale, alpha of the two structures across the film
const AI_K = [
  [0, { x: 480, y: 392, s: .62, a: 1 }], [9.4, { x: 480, y: 392, s: .62, a: 1 }], [10.15, { x: 480, y: 392, s: .5, a: 0 }],
  [21.6, { x: 230, y: 544, s: .5, a: 0 }], [22.5, { x: 230, y: 544, s: .62, a: 1 }], [35.5, { x: 230, y: 544, s: .62, a: 1 }],
  [36.45, { x: 230, y: 450, s: .2, a: 1 }], [42.6, { x: 230, y: 450, s: .2, a: 1 }], [44.0, { x: 960, y: 382, s: .3, a: 1 }],
  [49.7, { x: 960, y: 382, s: .3, a: 1 }], [50.6, { x: 960, y: 450, s: 0, a: 0 }],
];
const HU_K = [
  [0, { x: 1440, y: 392, s: .68, a: 1 }], [9.4, { x: 1440, y: 392, s: .68, a: 1 }], [10.15, { x: 1440, y: 392, s: .55, a: 0 }],
  [21.6, { x: 1690, y: 544, s: .55, a: 0 }], [22.5, { x: 1690, y: 544, s: .64, a: 1 }], [35.5, { x: 1690, y: 544, s: .64, a: 1 }],
  [36.45, { x: 230, y: 590, s: .22, a: 1 }], [42.6, { x: 230, y: 590, s: .22, a: 1 }], [44.0, { x: 960, y: 642, s: .3, a: 1 }],
  [49.7, { x: 960, y: 642, s: .3, a: 1 }], [50.6, { x: 960, y: 590, s: 0, a: 0 }],
];
const aiAt = t => kf(t, AI_K), huAt = t => kf(t, HU_K);

/* ===================================================== scene timings */
const T = {};
let TOK = [], HITS1 = [], HITS3 = [], QWORDS = [], TYPE = [];
const REP0 = 28.5, REPD = 1.2; // adaptive representations: start, duration each

/* scene 1: one explanation, shown as SENT (left) and RECEIVED (right) */
const CARD1 = { x: 120, y: 505, w: 720, h: 268 }, DX1 = 960;
const EXPL = ['Entropy: S = k·ln W, where W is', 'the number of microstates', 'consistent with the macrostate.'];
const TOKS = [ // [line, token, jargon?]  jargon = what a non-specialist cannot decode
  [0, 'Entropy:', 1], [0, 'S = k·ln W,', 1], [0, 'where', 0], [0, 'W', 1], [0, 'is', 0],
  [1, 'the', 0], [1, 'number', 0], [1, 'of', 0], [1, 'microstates', 1],
  [2, 'consistent', 0], [2, 'with', 0], [2, 'the', 0], [2, 'macrostate.', 1],
];
const FS1 = 29, LH1 = 50; // explanation font size, line height
const exX = () => CARD1.x + 44, exY = li => CARD1.y + 122 + li * LH1;
const METER1 = { lx: 772, x: 792, w: 540, y0: 858, y1: 910 };

/* scene 2: three people, one pattern */
const COLS = [
  { dom: 'EDUCATION', role: 'STUDENT', ai: ['Area grows with the', 'square of the side.'], und: ['“Double the side,', 'double the area.”'], out: 'WRONG ANSWER' },
  { dom: 'HEALTHCARE', role: 'PATIENT', ai: ['Take 1 tablet', 'every 8 hours.'], und: ['“Take 3 tablets', 'during the day.”'], out: 'DOSES TOO CLOSE' },
  { dom: 'DECISION-MAKING', role: 'PROFESSIONAL', ai: ['No clear difference', 'between A and B.'], und: ['“B is better.', 'Switch to B.”'], out: 'UNSUPPORTED DECISION' },
];
const CW2 = 552, CY2 = 292, CH2 = 612, colX = i => 96 + i * (CW2 + 36);
const S2 = { in: [10.2, 10.35, 10.5], ai: [10.45, 10.75, 11.05], und: [], spot: [] };

function init() {
  Object.assign(T, {
    type: cue('L1', 'system') + .15, accurate: cue('L1', 'accurate'), send: cue('L1', 'while') - .2,
    understands: cue('L1', 'understands'), nothing: cue('L1', 'nothing'),
    mis: cue('L2a', 'misunderstood'), accuracy: cue('L2a', 'accuracy'), mistakes: cue('L2a', 'mistakes'),
    edu: cue('L2b', 'education'), health: cue('L2b', 'healthcare'), dec: cue('L2b', 'decision'), conseq: cue('L2b', 'consequences'),
    identify: cue('L3', 'identify'), adapt: cue('L3', 'adapt'),
    greater: cue('L4', 'greater'), cognition: cue('L4', 'cognition'), understand: cue('L4', 'understand'),
    learn: cue('L4', 'learn'), make: cue('L4', 'make'), decisions: cue('L4', 'decisions'),
  });
  // Scene 1: typed character by character, then each word is sent across as a unit
  setFont(FS1, 400, FM); const cw = X.measureText('M').width; let idx = 0;
  EXPL.forEach((line, li) => [...line].forEach((ch, ci) => { TYPE.push({ li, ci, ch, t: T.type + idx++ * .019 }); }));
  T.typed = TYPE[TYPE.length - 1].t;
  const cursor = [0, 0, 0];
  TOKS.forEach(([li, s, j], k) => {
    const ci = EXPL[li].indexOf(s, cursor[li]); cursor[li] = ci + s.length;
    const tf = T.send + k * .14;
    TOK.push({ li, s, j: !!j, ci, x: exX() + ci * cw, y: exY(li), w: s.length * cw, tf, dur: .5, seed: k * 7.3 });
  });
  HITS1 = TOK.filter(o => !o.j).map((o, k) => ({ i: Math.floor(hash(k, 31) * HU.n.length), t: o.tf + o.dur }));
  // Scene 2
  S2.und = [0, 1, 2].map(i => T.mis - .05 + i * .35);
  S2.spot = [T.edu, T.health, T.dec];
  // Scene 3: each representation delivers a burst of signals to the person's network
  for (let r = 0; r < 5; r++) for (let j = 0; j < 7; j++) {
    const ts = REP0 + r * REPD + .25 + j * .09;
    HITS3.push({ i: Math.floor(hash(r * 7 + j, 77) * HU.n.length), t: ts + .55, ts, r, j });
  }
  // Scene 5: the question, word by word
  const Q = [[['How', 0], ['much', 0], ['human', 2], ['potential', 2], ['could', 0]], [['better', 0], ['AI', 1], ['communication', 1], ['unlock?', 0]]];
  let wi = 0;
  Q.forEach((ln, li) => {
    const sp = tw('a b', 76, 600, FD, -1) - tw('ab', 76, 600, FD, -1), ws = ln.map(([w]) => tw(w, 76, 600, FD, -1));
    let x = 960 - (ws.reduce((a, b) => a + b, 0) + sp * (ln.length - 1)) / 2;
    ln.forEach(([w, c], k) => { QWORDS.push({ w, c, x, y: 640 + li * 96, t: 51.05 + wi++ * .14 }); x += ws[k] + sp; });
  });
}

/* ================================================================ header */
const SC = [
  { k: 'PROBLEM', title: 'The Human Understanding Gap', size: 72, t0: .35, t1: 9.75 },
  { k: 'IMPACT', title: 'Accuracy is not enough', size: 64, t0: 10.15, t1: 21.55 },
  { k: 'WHAT IF', title: 'Adaptive communication', size: 64, t0: 22.1, t1: 35.6 },
  { k: 'HYPOTHESIS', title: 'Human–AI resonance', size: 64, t0: 36.15, t1: 49.75 },
  { k: 'OPEN QUESTION', title: '', size: 64, t0: 50.3, t1: 55.35 },
];
function header(t) {
  const a = inout(t, .05, 55.9, .6, .7);
  layer(a, () => {
    txt('HUE LABS', 96, 76, { fam: FM, size: 22, weight: 500, ls: 6, col: C.ink });
    const idx = t < 9.9 ? 0 : t < 21.9 ? 1 : t < 35.9 ? 2 : t < 49.9 ? 3 : 4;
    const bounds = [0, 9.9, 21.9, 35.9, 49.9, 99];
    const fa = Math.min(ramp(t, bounds[idx], bounds[idx] + .35), 1 - ramp(t, bounds[idx + 1] - .3, bounds[idx + 1]));
    txt(`0${idx + 1} / 05`, 1824, 76, { fam: FM, size: 22, col: C.grey, ls: 2, align: 'right', a: idx === 0 ? Math.min(1, 1 - ramp(t, 9.6, 9.9)) : fa });
    seg(96, 100, 1824, 100, C.hair, 2, 1, eo(ramp(t, .05, .9)));
    seg(96, 100, 1824, 100, C.blue, 2.5, 1, clamp(t / DUR));
  });
}
function titles(t) {
  SC.forEach(S => {
    const ain = eo(ramp(t, S.t0, S.t0 + .7)), aout = 1 - eio(ramp(t, S.t1 - .45, S.t1));
    const a = Math.min(ain, aout); if (a <= .003) return;
    const dy = (1 - ain) * 16 - (1 - aout) * 10;
    layer(a, () => {
      dot(102, 152 + dy, 6, C.blue);
      txt(S.k, 120, 161 + dy, { fam: FM, size: 24, weight: 500, col: C.blue, ls: 4 });
      const e = eo(ramp(t, S.t0 + .08, S.t0 + .85));
      if (S.title) txt(S.title, 94, 240 + dy + (1 - e) * 20, { fam: FD, size: S.size, weight: 600, col: C.ink, a: e, ls: -1 });
    });
  });
  // "Gap" underline, drawn as the voice says "nothing"
  const ug = eo(ramp(t, T.nothing - .1, T.nothing + .45)) * (1 - eio(ramp(t, 9.3, 9.75)));
  if (ug > 0) {
    const x0 = 94 + tw('The Human Understanding ', 72, 600, FD, -1), w = tw('Gap', 72, 600, FD, -1);
    seg(x0, 262, x0 + w, 262, C.violet, 6, 1, ug);
  }
  // S2 conclusion, S4 caveat
  const s = eo(ramp(t, T.conseq - .1, T.conseq + .5)) * (1 - eio(ramp(t, 21.35, 21.9)));
  txt('ACCURATE  ≠  UNDERSTOOD', 1824, 236 + (1 - s) * 10, { fam: FM, size: 30, weight: 500, ls: 4, align: 'right', col: C.ink, a: s });
  const cv4 = inout(t, 36.7, 49.75, .7, .45);
  txt('A hypothesis to test — not an established finding.', 96, 294, { size: 28, col: C.grey, a: cv4 });
}

/* ================================================================ scene 1 */
function card1(x, label, col, a) {
  rbox(x, CARD1.y, CARD1.w, CARD1.h, 18, { stroke: C.hair, lw: 2, fill: '#fff', a });
  txt(label, x + 44, CARD1.y + 56, { fam: FM, size: 20, weight: 500, col, ls: 4, a });
}
function scene1(t) {
  if (t > 10.6) return;
  const out = 1 - eio(ramp(t, 9.35, 10.05)), ai = aiAt(t), hu = huAt(t);
  layer(out, () => {
    // names
    const la = eo(ramp(t, .9, 1.7));
    nameTag(ai.x + 112, ai.y + 9, 'AI SYSTEM', C.blue, la);
    nameTag(hu.x - 150, hu.y + 9, 'PERSON', C.violet, la, 'right');
    // the two cards
    const ca = eo(ramp(t, 1.3, 2.0)), cb = eo(ramp(t, 1.6, 2.3));
    card1(CARD1.x, 'SENT', C.blue, ca);
    card1(CARD1.x + DX1, 'RECEIVED', C.violet, cb);
    // channel between them
    const chA = eo(ramp(t, 1.8, 2.5)), my = CARD1.y + CARD1.h / 2;
    seg(CARD1.x + CARD1.w + 18, my, CARD1.x + DX1 - 26, my, C.mid, 2, chA, 1, [5, 7]);
    arrowHead(CARD1.x + DX1 - 18, my, 0, 11, C.mid, chA);
    // SENT: typed precisely
    setFont(FS1, 400, FM); X.textAlign = 'left'; X.textBaseline = 'alphabetic';
    const cw = X.measureText('M').width;
    let last = null;
    EXPL.forEach((line, li) => {
      const n = TYPE.filter(c => c.li === li && c.t <= t).length; if (!n) return;
      txt(line.slice(0, n), exX(), exY(li), { fam: FM, size: FS1, col: C.blue });
      last = [li, n];
    });
    if (last && t < T.typed + .5 && Math.floor(t * 3.2) % 2 === 0) {
      const [li, n] = last; rbox(exX() + n * cw + 3, exY(li) - 24, 3, 30, 1, { fill: C.blue });
    }
    // verification mark on the SENT card once the explanation is complete
    const ok = eo(ramp(t, Math.max(T.accurate, T.typed), Math.max(T.accurate, T.typed) + .5));
    if (ok > 0) {
      const cx = CARD1.x + CARD1.w - 50, cy = CARD1.y + 48;
      ring(cx, cy, 20, C.blue, 2, ok); check(cx, cy, 9, C.blue, 3, ok, ok);
      txt('accurate', cx - 34, cy + 8, { fam: FM, size: 20, col: C.blue, align: 'right', a: ok });
    }
    // RECEIVED: each word crosses the channel as a signal packet, then decodes in place.
    // Everyday words resolve; the key terms arrive scrambled, fall apart and leave a gap.
    const cx0 = CARD1.x + CARD1.w + 26, cx1 = CARD1.x + DX1 - 30, GL = '·:/_-<>~';
    for (const o of TOK) {
      const p = ramp(t, o.tf, o.tf + o.dur); if (p <= 0) continue;
      const hl = Math.sin(Math.PI * ramp(t, o.tf - .05, o.tf + .45));
      if (hl > 0) rbox(o.x - 5, o.y - 27, o.w + 10, 37, 6, { fill: C.blue, fa: .12 * hl });
      if (p < 1) { // packet in transit
        const u = eio(p), px = lerp(cx0, cx1, u), len = 10 + o.w * .18;
        const jy = o.j ? Math.sin(t * 60 + o.seed) * 7 * ramp(p, .3, 1) : 0;
        const col = o.j ? mix(C.blue, C.ghost, ramp(p, .3, .9)) : mix(C.blue, C.violet, p);
        rbox(px - len / 2, my - 5 + jy, len, 10, 5, { fill: col, a: Math.min(1, p * 8) });
        continue;
      }
      const ta = t - o.tf - o.dur, dx0 = o.x + DX1, tick = Math.floor(t * 16);
      if (!o.j) { // decode left → right
        const r = clamp(ta / .3) * (o.s.length + 1);
        [...o.s].forEach((ch, k) => {
          const g = k < r - 1 ? ch : GL[Math.floor(hash(tick + k, o.seed) * GL.length)];
          txt(g, dx0 + k * cw, o.y, { fam: FM, size: FS1, col: k < r - 1 ? C.violet : C.ghost, a: Math.min(1, ta * 10) });
        });
        continue;
      }
      // key term: scrambled, then breaks apart; a dashed gap with a question mark remains
      const q = ramp(ta, .2, .75), fade = 1 - ramp(ta, .3, .75);
      if (fade > 0) [...o.s].forEach((ch, k) => {
        if (ch === ' ') return;
        const g = hash(tick + k, o.seed) < .55 ? GL[Math.floor(hash(tick + 3 + k, o.seed) * GL.length)] : ch;
        const dx = (hash(k, o.seed + 1) - .5) * 40 * q, dy = (hash(k, o.seed + 2) * .8 + .2) * 70 * q * q;
        X.save(); X.translate(dx0 + (k + .5) * cw + dx, o.y + dy); X.rotate((hash(k, o.seed + 3) - .5) * 2.2 * q);
        setFont(FS1, 400, FM); X.textAlign = 'center'; X.fillStyle = C.ghost; ga(fade * Math.min(1, ta * 10));
        X.fillText(g, 0, 0); X.restore();
      });
      const e = eo(ramp(ta, .35, .7));
      const bw = Math.max(o.w + 6, 26);
      rbox(dx0 - 3, o.y - 27, bw, 37, 7, { fill: '#F5F0FF', fa: e, stroke: C.violet, lw: 2, dash: [5, 4], a: e * .9 });
      txt('?', dx0 - 3 + bw / 2, o.y - 1, { fam: FM, size: 22, weight: 500, col: C.violet, align: 'center', a: e });
    }
    // RECEIVED verdict
    const nq = eo(ramp(t, T.nothing - .1, T.nothing + .4));
    if (nq > 0) {
      const cx = CARD1.x + DX1 + CARD1.w - 50, cy = CARD1.y + 48;
      ring(cx, cy, 20, C.violet, 2, nq, [4, 4]);
      txt('?', cx, cy + 8, { size: 24, weight: 600, col: C.violet, align: 'center', a: nq });
      txt('unclear', cx - 34, cy + 8, { fam: FM, size: 20, col: C.violet, align: 'right', a: nq });
    }
    // accuracy vs understanding: the gap
    const M = METER1, ma = eo(ramp(t, 2.0, 2.7));
    txt('ACCURACY', M.lx, M.y0 + 8, { fam: FM, size: 22, col: C.grey, ls: 2, align: 'right', a: ma });
    txt('UNDERSTANDING', M.lx, M.y1 + 8, { fam: FM, size: 22, col: C.grey, ls: 2, align: 'right', a: ma });
    bar(M.x, M.y0, M.w, 20, eio(ramp(t, T.accurate - .1, T.accurate + .8)), C.blue, ma);
    const und = .12 * eo(ramp(t, T.understands, T.understands + .9));
    bar(M.x, M.y1, M.w, 20, und, C.violet, ma);
    const gp = eo(ramp(t, T.nothing - .1, T.nothing + .5));
    if (gp > 0) {
      const gx0 = M.x + M.w * .12 + 8, gx1 = M.x + M.w;
      rbox(gx0, M.y1 - 14, (gx1 - gx0) * gp, 28, 8, { stroke: C.violet, lw: 2.5, dash: [6, 5], a: gp });
      seg(gx0, M.y0 + 16, gx0, M.y1 - 18, C.violet, 2, gp * .6, 1, [3, 4]);
      txt('THE GAP', gx1 + 22, M.y1 + 8, { fam: FM, size: 24, weight: 500, col: C.violet, ls: 3, a: gp });
    }
  });
}

/* ================================================================ scene 2 */
function scene2(t) {
  if (t < 9.9 || t > 22.3) return;
  const A = 1 - eio(ramp(t, 21.35, 22.05));
  const gl = inout(t, T.edu - .2, T.conseq - .05, .3, .45); // spotlight phase
  layer(A, () => COLS.forEach((cd, i) => {
    const e = eo(ramp(t, S2.in[i], S2.in[i] + .6)); if (e <= 0) return;
    const end = i < 2 ? S2.spot[i + 1] - .1 : T.conseq - .05;
    const act = inout(t, S2.spot[i] - .15, end, .3, .3), dim = gl * (1 - act);
    const x = colX(i), y = CY2 + (1 - e) * 26;
    layer(e * (1 - .55 * dim), () => {
      rbox(x, y, CW2, CH2, 18, { stroke: mix(C.hair, C.violet, act * gl), lw: act * gl > .5 ? 2.5 : 2, fill: '#fff' });
      txt(`0${i + 1}`, x + 32, y + 50, { fam: FM, size: 22, weight: 500, col: C.blue });
      txt(cd.dom, x + 76, y + 50, { fam: FM, size: 22, weight: 500, col: C.ink, ls: 2 });
      txt(cd.role, x + CW2 - 32, y + 50, { fam: FM, size: 20, col: C.grey, ls: 2, align: 'right' });
      const ta = t - S2.ai[i], tu = t - S2.und[i];
      DIAG[i](t, x, y, ta, tu);
      seg(x + 32, y + 276, x + CW2 - 32, y + 276, C.hair, 1.5);
      // what the AI said
      const ra = eo(ramp(ta, 0, .25));
      dot(x + 40, y + 312, 7, C.blue, ra);
      txt('AI EXPLAINS', x + 58, y + 320, { fam: FM, size: 19, col: C.grey, ls: 2, a: ra });
      const tot = cd.ai.join('').length; let used = 0;
      cd.ai.forEach((ln, k) => { txt(typeOn(ln, ramp(ta, .1, .75) * tot / ln.length - used / ln.length), x + 32, y + 364 + k * 40, { size: 31, weight: 500, col: C.ink }); used += ln.length; });
      const ok = eo(ramp(t, T.accuracy + i * .12, T.accuracy + .4 + i * .12));
      if (ok > 0) {
        const cx = x + 58 + tw('AI EXPLAINS', 19, 400, FM, 2) + 26;
        check(cx, y + 313, 8, C.blue, 3, ok, ok);
        txt('accurate', cx + 18, y + 320, { fam: FM, size: 19, col: C.blue, a: ok });
      }
      // how it was understood
      const ru = eo(ramp(tu, 0, .25));
      dot(x + 40, y + 436, 7, C.violet, ru);
      txt('UNDERSTOOD AS', x + 58, y + 444, { fam: FM, size: 19, col: C.grey, ls: 2, a: ru });
      const tot2 = cd.und.join('').length; used = 0;
      cd.und.forEach((ln, k) => { txt(typeOn(ln, ramp(tu, .1, .75) * tot2 / ln.length - used / ln.length), x + 32, y + 488 + k * 40, { size: 31, weight: 500, col: C.violet }); used += ln.length; });
      const ms = eo(ramp(t, T.mistakes + i * .12, T.mistakes + .4 + i * .12));
      if (ms > 0) {
        const cx = x + 58 + tw('UNDERSTOOD AS', 19, 400, FM, 2) + 26;
        cross(cx, y + 437, 7 * ms, C.violet, 3, ms);
        txt('misread', cx + 18, y + 444, { fam: FM, size: 19, col: C.violet, a: ms });
      }
      // consequence
      const po = eo(ramp(t, S2.spot[i] - .05, S2.spot[i] + .35));
      if (po > 0) layer(po, () => {
        const pulse = 1 + .05 * Math.sin(clamp((t - T.conseq + .1) / .5) * Math.PI);
        X.save(); X.translate(x + 32, y + 568); X.scale((.92 + .08 * po) * pulse, (.92 + .08 * po) * pulse);
        txt('→', 0, 9, { size: 28, weight: 600, col: C.violet });
        pill(cd.out, 40, 0, { col: C.violet, fill: '#F4EEFF', fa: 1, size: 20 });
        X.restore();
      });
    });
  }));
}
const DIAG = [
  function squares(t, x, y, ta, tu) { // the area of a square grows with the square of its side
    const s = 54, cy = y + 168, x1 = x + 64, bx = x + 236;
    const e1 = eo(ramp(ta, .0, .4)), e2 = eo(ramp(ta, .25, .6)), e3 = eio(ramp(ta, .35, .9)), e4 = eo(ramp(ta, .8, 1.2));
    rbox(x1, cy - s / 2, s, s, 3, { fill: C.blue, fa: .14 * e1, stroke: C.blue, lw: 2.5, a: e1 });
    txt('a', x1 + s / 2, cy + s / 2 + 30, { fam: FM, size: 20, col: C.grey, align: 'center', a: e1 });
    seg(x1 + s + 18, cy, bx - 26, cy, C.mid, 2, e2, e2); if (e2 > .95) arrowHead(bx - 20, cy, 0, 9, C.mid);
    const S = 2 * s * e3;
    if (S > 1) rbox(bx, cy - S / 2, S, S, 3, { fill: C.blue, fa: .14, stroke: C.blue, lw: 2.5 });
    seg(bx + s, cy - s, bx + s, cy + s, C.blue, 1.6, e4); seg(bx, cy, bx + 2 * s, cy, C.blue, 1.6, e4);
    txt('2a', bx + s, cy + s + 30, { fam: FM, size: 20, col: C.grey, align: 'center', a: e3 });
    txt('×4 area', bx + 2 * s + 30, cy - 12, { fam: FM, size: 22, weight: 500, col: C.blue, a: e4 });
    const u = eo(ramp(tu, .25, .7));
    if (u > 0) {
      rbox(bx + 3, cy - s + 3, s - 6, 2 * s - 6, 3, { fill: C.violet, fa: .16 * u, stroke: C.violet, lw: 3, dash: [6, 5], a: u });
      txt('×2 ?', bx + 2 * s + 30, cy + 28, { fam: FM, size: 22, weight: 500, col: C.violet, a: u });
    }
  },
  function doses(t, x, y, ta, tu) { // every 8 hours vs three times during the day
    const ay = y + 172, hx = h => x + 82 + h / 24 * 388, ax = eo(ramp(ta, 0, .4));
    seg(hx(0), ay, hx(0) + (hx(24) - hx(0)) * ax, ay, C.mid, 2);
    for (let h = 0; h <= 24; h += 6) seg(hx(h), ay - 6, hx(h), ay + 6, C.mid, 2, ax);
    txt('0h', hx(0) - 14, ay + 7, { fam: FM, size: 18, col: C.grey, align: 'right', a: ax });
    txt('24h', hx(24) + 14, ay + 7, { fam: FM, size: 18, col: C.grey, a: ax });
    const B = [6, 14, 22], V = [9, 13, 17];
    B.forEach((h, k) => {
      const p = eo5(ramp(ta, .3 + k * .15, .6 + k * .15));
      seg(hx(h), ay, hx(h), ay - 40 * p, C.blue, 1.6, .5);
      dot(hx(h), ay - 40, 9 * p, C.blue);
      if (k) { const q = eo(ramp(ta, .8 + k * .1, 1.1 + k * .1)); txt('8 h', (hx(h) + hx(B[k - 1])) / 2, ay - 54, { fam: FM, size: 18, col: C.blue, align: 'center', a: q }); }
    });
    V.forEach((h, k) => {
      const p = eo5(ramp(tu, .25 + k * .15, .55 + k * .15));
      seg(hx(h), ay, hx(h), ay + 40 * p, C.violet, 1.6, .5);
      dot(hx(h), ay + 40, 9 * p, C.violet);
      if (k) { const q = eo(ramp(tu, .7 + k * .1, 1.0 + k * .1)); txt('4 h', (hx(h) + hx(V[k - 1])) / 2, ay + 70, { fam: FM, size: 18, col: C.violet, align: 'center', a: q }); }
    });
  },
  function bars(t, x, y, ta, tu) { // overlapping intervals: no clear winner
    const base = y + 236, sc = 1, bw = 64, eb = 28;
    const B = [{ x: x + 196, h: 70, l: 'A' }, { x: x + 316, h: 84, l: 'B' }];
    seg(x + 136, base, x + 376, base, C.mid, 2, eo(ramp(ta, 0, .4)));
    const ov = eo(ramp(ta, .75, 1.1));
    if (ov > 0) {
      rbox(x + 140, base - 98, 232, 42, 4, { fill: C.ink, fa: .06 * ov, stroke: C.grey, lw: 1.4, dash: [4, 4], a: .8 * ov });
      txt('overlap', x + 386, base - 70, { fam: FM, size: 18, col: C.grey, a: ov });
    }
    B.forEach((b, i) => {
      const g = eio(ramp(ta, .15 + i * .12, .6 + i * .12)), hh = b.h * g * sc;
      rbox(b.x - bw / 2, base - hh, bw, hh, 4, { fill: C.blue, fa: .14, stroke: C.blue, lw: 2 });
      txt(b.l, b.x, base + 28, { size: 22, weight: 600, col: C.grey, align: 'center', a: eo(ramp(ta, .15, .4)) });
      const e = eo(ramp(ta, .55 + i * .08, .8 + i * .08)), top = base - b.h;
      seg(b.x, top - eb * e, b.x, top + eb * e, C.ink, 2, e);
      seg(b.x - 9, top - eb, b.x + 9, top - eb, C.ink, 2, e); seg(b.x - 9, top + eb, b.x + 9, top + eb, C.ink, 2, e);
    });
    const d = eo(ramp(tu, .25, .6));
    if (d > 0) {
      rbox(x + 316 - bw / 2 - 7, base - 84 - 7, bw + 14, 91, 7, { stroke: C.violet, lw: 3, a: d });
      ring(x + 316, base - 84 - eb - 30, 15, C.violet, 2, d); check(x + 316, base - 84 - eb - 30, 7, C.violet, 2.6, d, d);
    }
  },
];

/* ================================================================ scene 3 */
const BOX = { x: 400, y: 318, w: 1120, h: 452 };
const MODES = ['Visual explanation', 'Concrete example', 'Interactive simulation', 'Progressive abstraction', 'Builds on prior knowledge'];
function coh3(t) {
  if (t < REP0) return 0;
  const i = Math.floor((t - REP0) / REPD), lt = (t - REP0) - i * REPD;
  if (i >= 5) return 1;
  return (i + eio(ramp(lt, .55, 1.05))) / 5;
}
const FB = [[1690, 758], [1690, 866], [230, 866], [230, 758]]; // feedback lane: person → AI
function scene3(t) {
  if (t < 21.6 || t > 36.6) return;
  const A = Math.min(eo(ramp(t, 22.0, 22.8)), 1 - eio(ramp(t, 35.45, 36.2)));
  const ai = aiAt(t), hu = huAt(t), coh = coh3(t);
  layer(A, () => {
    nameTag(ai.x, ai.y + 118, 'AI SYSTEM', C.blue, 1, 'center');
    nameTag(hu.x, hu.y + 118, 'PERSON', C.violet, 1, 'center');
    txt('ACCURACY', ai.x - 90, ai.y + 168, { fam: FM, size: 18, col: C.grey, ls: 2 });
    bar(ai.x - 90, ai.y + 186, 180, 12, 1, C.blue, 1);
    txt('UNDERSTANDING', hu.x - 90, hu.y + 168, { fam: FM, size: 18, col: C.grey, ls: 2 });
    bar(hu.x - 90, hu.y + 186, 180, 12, .12 + .78 * coh, C.violet, 1);
    // adaptive layer frame
    const bp = eio(ramp(t, 23.4, 24.6));
    if (bp > 0) {
      const { x, y, w, h } = BOX, mx = x + w / 2;
      const P = mkPath([[mx, y], [x + 20, y], [x, y + 20], [x, y + h - 20], [x + 20, y + h], [x + w - 20, y + h], [x + w, y + h - 20], [x + w, y + 20], [x + w - 20, y], [mx, y]]);
      if (bp < 1) poly(pSub(P, 0, bp, 160), C.blue, 2, .8);
      else rbox(x, y, w, h, 20, { stroke: C.blue, lw: 2, a: .8 });
      txt('ADAPTIVE LAYER', x, y - 16, { fam: FM, size: 20, weight: 500, col: C.blue, ls: 3, a: eo(ramp(t, 23.8, 24.5)) });
      seg(800, y + 26, 800, y + h - 26, C.hair, 2, bp >= 1 ? 1 : 0);
    }
    // AI → layer → person
    stream(mkPath([[ai.x + 86, ai.y], [BOX.x, ai.y]]), t, { t0: 23.9, t1: 34.6, rate: 5, dur: .45, col: C.blue, r: 3.5, seed: 31 });
    // listening: what the person already knows flows back to the AI
    const fbA = eo(ramp(t, 24.4, 25.2));
    poly(FB, C.violet, 1.6, .45 * fbA, [5, 7]); arrowHead(230, 752, -Math.PI / 2, 10, C.violet, .7 * fbA);
    stream(mkPath(FB), t, { t0: 24.8, t1: 34.6, rate: 4, dur: 1.4, col: C.violet, r: 3.6, seed: 41 });
    txt('FEEDBACK  ·  how this person understands', 960, 852, { fam: FM, size: 20, col: C.violet, ls: 2, align: 'center', a: fbA });
    // inside the layer
    const prof = inout(t, 24.7, REP0 + .1, .5, .4), list = eo(ramp(t, REP0 - .2, REP0 + .3));
    layer(prof, () => profile(t));
    layer(list, () => modes(t));
    // representations → the person
    for (const h of HITS3) {
      const u = ramp(t, h.ts, h.t); if (u <= 0 || u >= 1) continue;
      const [dx, dy] = huNode(h.i, hu), sy = BOX.y + BOX.h / 2 + (h.j - 3) * 16;
      const P = mkPath(curve(BOX.x + BOX.w, sy, dx, dy, (hash(h.j, h.r) - .5) * .5, 16));
      const [x, y] = pAt(P, eio(u));
      dot(x, y, 4, mix(C.blue, C.violet, u), Math.sin(u * Math.PI) ** .4);
    }
    // a soft confirmation halo when the network has become coherent
    const done = eo(ramp(t, REP0 + 5 * REPD - .1, REP0 + 5 * REPD + .5));
    if (done > 0) {
      const g = ramp(t, REP0 + 5 * REPD, REP0 + 5 * REPD + 1.3);
      ga(.35 * (1 - g) * done); X.strokeStyle = C.violet; X.lineWidth = 2;
      X.beginPath(); X.ellipse(hu.x, hu.y, (190 + 60 * g) * hu.s, (125 + 40 * g) * hu.s, 0, 0, TAU); X.stroke();
    }
  });
}
function markShape(kind, x, y, col, a) {
  if (kind === 0) check(x, y, 8, col, 3, a);
  else if (kind === 1) ring(x, y, 7, col, 2.2, a);
  else { ga(a); X.strokeStyle = col; X.lineWidth = 2.2; X.beginPath(); X.moveTo(x, y - 9); X.lineTo(x + 9, y); X.lineTo(x, y + 9); X.lineTo(x - 9, y); X.closePath(); X.stroke(); }
}
function profile(t) {
  txt('READING THE RECEIVER', 432, BOX.y + 64, { fam: FM, size: 20, col: C.grey, ls: 2 });
  const rows = [['knows:', 'probability'], ['new to:', 'microstates'], ['learns best:', 'visually']];
  rows.forEach(([a, b], i) => {
    const e = eo(ramp(t, T.identify - .45 + i * .55, T.identify + .05 + i * .55)), y = BOX.y + 150 + i * 72;
    markShape(i, 446, y - 9, C.violet, e);
    txt(a, 472, y, { size: 26, col: C.grey, a: e });
    txt(b, 472 + tw(a + ' ', 26), y, { size: 26, weight: 600, col: C.ink, a: e });
  });
  // a scan of the person's current understanding
  const cx = 1160, cy = BOX.y + BOX.h / 2 + 6, s = 1.2;
  const sc = ramp(t, 25.0, 27.6);
  drawHuman(cx, cy, s, t, { coh: 0, build: 1 });
  [12, 2, 9].forEach((i, k) => { const N = HU.n[i]; const e = eo(ramp(sc, .3 + k * .2, .5 + k * .2)); dot(cx + N.x * s, cy + N.y * s, 10, C.violet, e); ring(cx + N.x * s, cy + N.y * s, 20, C.violet, 1.8, .5 * e); });
  if (sc > 0 && sc < 1) { const x = cx - 230 + 460 * sc; seg(x, cy - 150, x, cy + 150, C.blue, 2.5, .6 * Math.sin(sc * Math.PI)); }
  txt('current understanding', cx, BOX.y + BOX.h - 26, { fam: FM, size: 20, col: C.grey, align: 'center' });
}
function modes(t) {
  const act = Math.floor((t - REP0) / REPD);
  MODES.forEach((m, i) => {
    const y = BOX.y + 84 + i * 76, on = i === act, done = i < act || act >= 5;
    const e = eo(ramp(t, REP0 - .2 + i * .06, REP0 + .3 + i * .06));
    if (on) rbox(404, y - 30, 6, 40, 3, { fill: C.blue, a: e });
    txt(`0${i + 1}`, 428, y, { fam: FM, size: 22, weight: 500, col: on ? C.blue : done ? C.violet : C.mid, a: e });
    txt(m, 472, y, { size: 25, weight: on ? 600 : 500, col: on ? C.blue : done ? C.ink : C.grey, a: e });
  });
  for (let i = 0; i < 5; i++) {
    const t0 = REP0 + i * REPD, a = inout(t, t0, t0 + REPD + (i === 4 ? 1.6 : .02), .22, .2);
    if (a > 0) layer(a, () => { X.save(); X.translate(828, 372); X.scale(1.44, 1.44); REPS[i](t - t0); X.restore(); });
  }
}
// representation panels are drawn in a local 460 × 232 frame (scaled into the right half of the layer)
const RX = 0, RY = 0, RW = 460, RH = 232, RCX = RX + RW / 2;
function cap(s, a = 1) { txt(s, RCX, RY + RH - 6, { fam: FM, size: 17, col: C.grey, align: 'center', a }); }
const REPS = [
  function visual(tau) { // number of arrangements W for each macrostate (10 particles, k on the left)
    const base = RY + RH - 40, n = 11, bw = 26, gap = 8, x0 = RCX - (n * bw + (n - 1) * gap) / 2, binom = [1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1];
    seg(x0 - 10, base, x0 + n * (bw + gap), base, C.mid, 1.5);
    binom.forEach((b, k) => {
      const g = eo(ramp(tau, .05 + k * .04, .45 + k * .04)), h = Math.max(2, b / 252 * 150) * g;
      rbox(x0 + k * (bw + gap), base - h, bw, h, 3, { fill: C.blue, fa: k === 5 ? .9 : .35 });
    });
    cap('arrangements W for each macrostate');
  },
  function example(tau) { // a deck: one ordered arrangement among 52! possible orders
    const labels = ['A', '2', '3', '4', '5', '6'], perm = [3, 0, 5, 1, 4, 2], cw = 50, ch = 70, gap = 14;
    const x0 = RCX - (6 * cw + 5 * gap) / 2, y0 = RY + 56, sh = eio(ramp(tau, .35, .95));
    labels.forEach((l, i) => {
      const xa = x0 + i * (cw + gap), xb = x0 + perm.indexOf(i) * (cw + gap), x = lerp(xa, xb, sh), y = y0 - Math.sin(sh * Math.PI) * (i % 2 ? 18 : -18);
      rbox(x, y, cw, ch, 6, { stroke: C.blue, lw: 2, fill: '#fff' });
      txt(l, x + cw / 2, y + 45, { size: 28, weight: 600, col: C.blue, align: 'center' });
    });
    cap('a deck has 52! ≈ 8 × 10⁶⁷ possible orders');
  },
  function simulation(tau) { // gas expanding after a partition is removed; a slider drives time
    const bx = RX + 20, by = RY + 22, bw = 260, bh = 150, lift = .25;
    rbox(bx, by, bw, bh, 6, { stroke: C.ink, lw: 2, a: .8 });
    const pa = 1 - eo(ramp(tau, lift, lift + .2));
    seg(bx + bw / 2, by + 4 - 30 * (1 - pa), bx + bw / 2, by + bh - 4 - 30 * (1 - pa), C.ink, 2.5, pa);
    const tri = (v, L) => { const m = ((v % (2 * L)) + 2 * L) % (2 * L); return m < L ? m : 2 * L - m; };
    for (let i = 0; i < 26; i++) {
      const vx = (hash(i, 1) - .5) * 520, vy = (hash(i, 2) - .5) * 300, x0 = hash(i, 3) * (bw / 2 - 16), y0 = hash(i, 4) * (bh - 16);
      let x;
      if (tau < lift) x = tri(x0 + vx * tau, bw / 2 - 16);
      else x = tri(tri(x0 + vx * lift, bw / 2 - 16) + vx * (tau - lift), bw - 16);
      dot(bx + 8 + x, by + 8 + tri(y0 + vy * tau, bh - 16), 4.5, C.blue, .9);
    }
    const sx0 = bx + bw + 30, sx1 = RX + RW - 24, sy = by + bh / 2, k = eio(ramp(tau, .1, 1.0));
    seg(sx0, sy, sx1, sy, C.mid, 3);
    seg(sx0, sy, lerp(sx0, sx1, k), sy, C.blue, 3);
    dot(lerp(sx0, sx1, k), sy, 11, '#fff'); ring(lerp(sx0, sx1, k), sy, 11, C.blue, 3);
    txt('time', sx0, sy + 40, { fam: FM, size: 17, col: C.grey });
    cap('remove the wall, drag time: the gas spreads out');
  },
  function abstraction(tau) { // concrete → abstract, step by step
    const steps = ['particles', 'arrangements W', 'probability', 'S = k·ln W'];
    steps.forEach((s, i) => {
      const e = eo(ramp(tau, .05 + i * .18, .35 + i * .18)), x = RX + 70 + i * 50, y = RY + 36 + i * 44;
      if (i > 0) poly([[x - 40, y - 32], [x - 40, y - 8], [x - 14, y - 8]], C.mid, 1.6, e);
      txt(s, x, y, { fam: FM, size: 24, weight: i === 3 ? 500 : 400, col: i === 3 ? C.blue : C.ink, a: e });
    });
    cap('concrete  →  abstract, one step at a time');
  },
  function prior(tau) { // connect the new idea to what this person already knows
    const kx = RX + 120, ky = RY + 92, nx = RX + RW - 110, ny = RY + 92;
    [[-50, -38], [-62, 26], [34, 34]].forEach(([dx, dy]) => { seg(kx, ky, kx + dx, ky + dy, C.violet, 1.6, .4); dot(kx + dx, ky + dy, 5, C.violet, .5); });
    dot(kx, ky, 12, C.violet);
    txt('probability', kx, ky + 78, { fam: FM, size: 19, col: C.violet, align: 'center' });
    txt('known', kx, ky - 30, { fam: FM, size: 17, col: C.grey, align: 'center' });
    const b = eio(ramp(tau, .2, .8));
    poly(curve(kx + 14, ky, lerp(kx + 14, nx - 14, b), lerp(ky, ny, b), -.15 * b, 20), C.blue, 2.5, 1);
    const ne = eo5(ramp(tau, .7, 1.0));
    dot(nx, ny, 12 * ne, C.blue);
    txt('entropy', nx, ny + 78, { fam: FM, size: 19, col: C.blue, align: 'center', a: ne });
    txt('new', nx, ny - 30, { fam: FM, size: 17, col: C.grey, align: 'center', a: ne });
    cap('start from what this person already knows');
  },
];

/* ================================================================ scene 4 */
const WX0 = 290, WX1 = 1440, WBY = 450, WVY = 590, WA = 46, WL = 300, WOM = TAU * .5;
const LP = { x: 960, y: 512, rx: 330, ry: 130 };
const sync = t => eio(ramp(t, T.greater, T.cognition + .35));
function wavePts(t, which, n = 120) {
  const s = sync(t), reveal = eo(ramp(t, 36.35, 37.5)), flat = 1 - eio(ramp(t, 42.3, 43.2)), pts = [];
  const psi = (1 - s) * (2.4 + 1.3 * Math.sin(1.3 * t)), r = 1 + .42 * (1 - s);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), x = lerp(WX0, lerp(WX0, WX1, reveal), u), xx = x - WX0;
    const env = clamp(xx / 70) * flat;
    if (which === 0) pts.push([x, WBY + WA * env * Math.sin(TAU * xx / WL - WOM * t)]);
    else {
      const am = WA * (1 - (1 - s) * .3 * (1 + Math.sin(TAU * xx / 410 + 2.1 * t)) / 2);
      const jit = (1 - s) * 7 * Math.sin(xx * .09 + 5 * t);
      pts.push([x, WVY + env * (am * Math.sin(r * TAU * xx / WL - WOM * t + psi) + jit)]);
    }
  }
  return pts;
}
function loopPts(which, n = 120) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), th = which === 0 ? -Math.PI / 2 - Math.PI * u : Math.PI / 2 - Math.PI * u;
    pts.push([LP.x + LP.rx * Math.cos(th), LP.y + LP.ry * Math.sin(th)]);
  }
  return pts;
}
const LOGO = { x: 960, y: 470 };
function ribbonPts(t, which, g, n = 140) { // g: 0 = full-width signals, 1 = logo crossbar
  const X0 = lerp(-30, LOGO.x - 58, g), X1 = lerp(1950, LOGO.x + 58, g), cyc = lerp(1980 / 300, 1, g), A = lerp(26, 10, g);
  const grow = eo(ramp(t, 50.1, 51.5)), x0 = lerp(960, X0, grow), x1 = lerp(960, X1, grow);
  const y0 = which === 0 ? lerp(410, LOGO.y - 9, g) : lerp(462, LOGO.y + 9, g), pts = [];
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, i / (n - 1)), u = (x - X0) / (X1 - X0);
    pts.push([x, y0 + A * Math.sin(TAU * cyc * u - TAU * .32 * t)]);
  }
  return pts;
}
const M4 = t => eio(ramp(t, 42.75, 44.0));   // waves → feedback loop
const G5 = t => eio(ramp(t, 55.5, 57.0));   // signals → logo
function signalPts(t, which) {
  const n = 120, m = M4(t);
  if (m <= 0) return wavePts(t, which, n);
  const a = wavePts(t, which, n), b = loopPts(which, n);
  return a.map((p, i) => [lerp(p[0], b[i][0], m), lerp(p[1], b[i][1], m)]);
}
const TILE = i => ({ x: 96 + i * 441, y: 744, w: 405, h: 166 });
function scene4(t) {
  if (t < 35.8 || t > 51.5) return;
  const A = Math.min(eo(ramp(t, 36.0, 36.6)), 1 - eio(ramp(t, 49.6, 50.4)));
  const s = sync(t), m = M4(t);
  layer(A, () => {
    // rungs: the coupling between the two signals
    const ra = (1 - m) * eo(ramp(t, 37.0, 37.8));
    if (ra > 0) {
      const b = wavePts(t, 0, 48), v = wavePts(t, 1, 48);
      for (let i = 2; i < 48; i += 2) seg(b[i][0], b[i][1], v[i][0], v[i][1], s > .5 ? '#C9CEDC' : C.hair, 1.5, ra * (.45 + .55 * s));
    }
    const la = (1 - m) * eo(ramp(t, 36.6, 37.3));
    txt('AI', 96, WBY + 8, { fam: FM, size: 22, weight: 500, col: C.blue, ls: 2, a: la });
    txt('HUMAN', 96, WVY + 8, { fam: FM, size: 22, weight: 500, col: C.violet, ls: 2, a: la });
    const st = eo(ramp(s, .82, 1));
    txt('out of sync', (WX0 + WX1) / 2, WVY + 96, { fam: FM, size: 24, weight: 500, col: C.ink, align: 'center', a: la * (1 - st) * eo(ramp(t, 37.2, 37.8)) });
    txt('in phase', (WX0 + WX1) / 2, WVY + 96, { fam: FM, size: 24, weight: 500, col: C.blue, align: 'center', a: la * st });
    // phase portrait (Lissajous): a tangle when out of sync, a single line when in phase
    const pa = inout(t, 36.9, 43.4, .6, .6);
    layer(pa, () => {
      const cx = 1680, cy = 506, R = 100, r = 1 + .5 * (1 - s), psi = (1 - s) * (1.9 + Math.sin(.8 * t));
      rbox(cx - R - 18, cy - R - 18, 2 * R + 36, 2 * R + 36, 10, { stroke: C.hair, lw: 2 });
      seg(cx - R - 18, cy, cx + R + 18, cy, C.hair, 1.5); seg(cx, cy - R - 18, cx, cy + R + 18, C.hair, 1.5);
      const pts = [];
      for (let i = 0; i <= 420; i++) { const th = i / 420 * TAU * 3 + t * .6; pts.push([cx + R * Math.sin(th), cy - R * Math.sin(r * th + psi)]); }
      poly(pts, C.ink, 2, .75);
      txt('PHASE PORTRAIT', cx, cy + R + 56, { fam: FM, size: 20, col: C.grey, ls: 3, align: 'center' });
    });
    // feedback loop
    const fl = eo(ramp(t, 43.4, 44.2));
    if (fl > 0) layer(fl, () => {
      const PB = mkPath(loopPts(0, 60)), PV = mkPath(loopPts(1, 60));
      stream(PB, t, { t0: 43.0, t1: 50.4, rate: 5, dur: 1.5, col: C.blue, r: 4.5, seed: 51 });
      stream(PV, t, { t0: 43.2, t1: 50.4, rate: 5, dur: 1.5, col: C.violet, r: 4.5, seed: 61 });
      const [ax, ay] = pAt(PB, .5), [vx, vy] = pAt(PV, .5);
      arrowHead(ax, ay, Math.PI / 2, 12, C.blue); arrowHead(vx, vy, -Math.PI / 2, 12, C.violet);
      txt('CONTINUOUS', LP.x, LP.y - 4, { fam: FM, size: 20, col: C.grey, ls: 3, align: 'center' });
      txt('FEEDBACK', LP.x, LP.y + 26, { fam: FM, size: 20, col: C.grey, ls: 3, align: 'center' });
      txt('AI SYSTEM', LP.x, LP.y - LP.ry - 54, { fam: FM, size: 22, weight: 500, col: C.blue, ls: 2, align: 'center' });
      txt('HUMAN', LP.x, LP.y + LP.ry + 64, { fam: FM, size: 22, weight: 500, col: C.violet, ls: 2, align: 'center' });
    });
    // research dimensions
    const ha = eo(ramp(t, T.understand - .6, T.understand));
    txt('POTENTIAL RESEARCH DIMENSIONS', 96, 726, { fam: FM, size: 20, col: C.grey, ls: 3, a: ha });
    const starts = [T.understand - .15, T.learn - .2, T.make - .3, T.decisions + .05];
    DIMS.forEach((d, i) => {
      const R = TILE(i), e = eo(ramp(t, starts[i], starts[i] + .6));
      if (e <= 0) return;
      layer(e, () => {
        const yy = R.y + (1 - e) * 18;
        rbox(R.x, yy, R.w, R.h, 16, { stroke: C.hair, lw: 2, fill: '#fff' });
        txt(`0${i + 1}`, R.x + 24, yy + 42, { fam: FM, size: 22, weight: 500, col: C.blue });
        txt(d.name, R.x + 66, yy + 42, { fam: FM, size: 22, weight: 500, col: C.ink, ls: 2 });
        d.draw(t - starts[i], R.x + 28, yy + 62, R.w - 56, 84);
      });
    });
  });
}
const DIMS = [
  { name: 'COMPREHENSION', draw(tau, x, y, w, h) {
    const N = [[.02, .5], [.2, .12], [.24, .88], [.48, .5], [.7, .14], [.74, .86], [.98, .5]].map(([u, v]) => [x + u * w, y + v * h]);
    const E = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 6], [5, 6], [1, 4]];
    E.forEach(([i, j], k) => { const p = eio(ramp(tau, .2 + k * .12, .5 + k * .12)); seg(N[i][0], N[i][1], N[j][0], N[j][1], C.violet, 2, .7, p); });
    N.forEach((p, k) => { const c = ramp(tau, .3 + k * .15, .6 + k * .15); dot(p[0], p[1], 7, C.violet, .35 + .65 * c); });
  } },
  { name: 'KNOWLEDGE RETENTION', draw(tau, x, y, w, h) {
    const ax = eo(ramp(tau, 0, .3));
    seg(x, y + h, x + w, y + h, C.mid, 1.6, ax); seg(x, y + h, x, y, C.mid, 1.6, ax);
    txt('time', x + w, y + h - 8, { fam: FM, size: 18, col: C.grey, align: 'right', a: ax });
    txt('recall', x + 12, y + 12, { fam: FM, size: 18, col: C.grey, a: ax });
    const cw = w - 84, cy = u => y + h - (h - 30) * (.16 + .84 * Math.exp(-u / .3));
    const cp = eio(ramp(tau, .2, 1.2)), pts = [];
    for (let i = 0; i <= 50; i++) { const u = i / 50 * cp; pts.push([x + 6 + u * cw, cy(u)]); }
    poly(pts, C.violet, 2.5, .9);
    [.12, .38, .64, .9].forEach((u, k) => {
      const e = eo(ramp(tau, 1.0 + k * .25, 1.3 + k * .25)), px = x + 6 + u * cw, py = cy(u);
      seg(px, y + h, px, py, C.blue, 1.4, .6 * e, 1, [3, 4]); dot(px, py, 5.5, C.blue, e);
    });
  } },
  { name: 'REASONING', draw(tau, x, y, w, h) {
    const bx = [[x, y + 2, 'P₁'], [x, y + h - 36, 'P₂'], [x + 150, y + h / 2 - 17, 'C₁'], [x + w - 70, y + h / 2 - 17, 'C₂']];
    const lit = k => eo(ramp(tau, .2 + k * .3, .45 + k * .3));
    const ar = (x1, y1, x2, y2, p) => { seg(x1, y1, x2, y2, C.ink, 2, .55 * (p > 0), p); if (p > .95) arrowHead(x2, y2, Math.atan2(y2 - y1, x2 - x1), 8, C.ink, .7); };
    ar(x + 72, y + 19, x + 146, y + h / 2 - 4, lit(1.6)); ar(x + 72, y + h - 19, x + 146, y + h / 2 + 4, lit(1.6));
    ar(x + 222, y + h / 2, x + w - 76, y + h / 2, lit(2.6));
    bx.forEach(([bx0, by0, l], k) => {
      const e = lit(k === 3 ? 3 : k === 2 ? 2 : k * .5), fin = k >= 2;
      rbox(bx0, by0, 70, 34, 8, { stroke: fin ? C.blue : C.ink, lw: 2, a: .35 + .65 * e, fill: fin ? C.blue : null, fa: fin ? .9 * e : 0 });
      txt(l, bx0 + 35, by0 + 25, { size: 22, weight: 600, col: fin && e > .5 ? '#fff' : C.ink, align: 'center', a: .35 + .65 * e });
    });
  } },
  { name: 'DECISION-MAKING', draw(tau, x, y, w, h) {
    const rx = x + 8, ry = y + h / 2, opts = [[y + 8, 'A', .45], [y + h / 2, 'B', .85], [y + h - 8, 'C', .3]];
    const choose = eo(ramp(tau, 1.5, 1.9));
    dot(rx, ry, 7, C.ink);
    opts.forEach(([oy, l, v], k) => {
      const p = eio(ramp(tau, .1 + k * .1, .5 + k * .1)), best = k === 1;
      const col = best ? mix(C.ink, C.blue, choose) : C.ink, al = best ? 1 : 1 - .55 * choose;
      poly(curve(rx, ry, lerp(rx, x + 120, p), lerp(ry, oy, p), 0, 10), col, best ? lerp(2, 3.5, choose) : 2, .75 * al);
      txt(l, x + 140, oy + 8, { size: 22, weight: 600, col, align: 'center', a: p * al });
      const bp = eo(ramp(tau, .6 + k * .15, 1.1 + k * .15));
      rbox(x + 170, oy - 7, (w - 180) * v * bp, 14, 4, { fill: best ? col : C.mid, a: al * (best ? 1 : .9) });
    });
  } },
];

/* the two signals: waves (S4) → feedback loop → two interconnected signals (S5) → logo crossbar */
function signals(t) {
  if (t < 36.3) return;
  if (t < 50.7) { // waves → loop, then the loop contracts and fades
    const k = eio(ramp(t, 49.6, 50.35)), sc = 1 - .55 * k, tr = p => [LP.x + (p[0] - LP.x) * sc, LP.y + (p[1] - LP.y) * sc];
    poly(signalPts(t, 1).map(tr), C.violet, 3, .95 * (1 - k)); poly(signalPts(t, 0).map(tr), C.blue, 3, .95 * (1 - k));
  }
  if (t >= 50.0) {
    const g = G5(t), lw = lerp(3, 5, g);
    poly(ribbonPts(t, 1, g), C.violet, lw, .95); poly(ribbonPts(t, 0, g), C.blue, lw, .95);
  }
}

/* ================================================================ scene 5 */
function scene5(t) {
  if (t < 49.6) return;
  if (t >= 50.4) { // two interconnected signals, exchanging along their rungs
    const g = G5(t), b = ribbonPts(t, 0, g), v = ribbonPts(t, 1, g), n = b.length;
    const ra = (1 - eo(ramp(g, 0, .55))) * eo(ramp(t, 50.9, 51.6));
    if (ra > 0) {
      for (let i = 0; i < n; i += 3) seg(b[i][0], b[i][1], v[i][0], v[i][1], '#C9CEDC', 1.4, ra * .8);
      for (let i = 0; i < 26; i++) {
        const ts = 50.8 + i * .17, u = ramp(t, ts, ts + .7); if (u <= 0 || u >= 1 || ts > 55.2) continue;
        const k = 3 * Math.floor(hash(i, 8) * (n / 3 - 2)) + 3, up = i % 2, uu = up ? 1 - u : u;
        dot(lerp(b[k][0], v[k][0], uu), lerp(b[k][1], v[k][1], uu), 3.5, up ? C.violet : C.blue, Math.sin(u * Math.PI) * ra);
      }
    }
  }
  // the question
  const qo = 1 - eio(ramp(t, 55.3, 55.9));
  for (const q of QWORDS) {
    const e = eo(ramp(t, q.t, q.t + .55)); if (e <= 0) continue;
    txt(q.w, q.x, q.y + (1 - e) * 20 - (1 - qo) * 14, { fam: FD, size: 76, weight: 600, ls: -1, col: [C.ink, C.blue, C.violet][q.c], a: e * qo });
  }
  // the logo
  const pl = eo(ramp(t, 56.5, 57.3));
  if (pl > 0) {
    const ph = 150 * pl;
    rbox(LOGO.x - 85, LOGO.y - ph / 2, 18, ph, 9, { fill: C.blue });
    rbox(LOGO.x + 67, LOGO.y - ph / 2, 18, ph, 9, { fill: C.violet });
  }
  const wm = eo(ramp(t, 57.1, 57.9)), tg = eo(ramp(t, 57.7, 58.5));
  txt('HUE LABS', 960, 690 + (1 - wm) * 16, { fam: FD, size: 88, weight: 600, ls: lerp(30, 18, wm), align: 'center', col: C.ink, a: wm });
  txt('Exploring Human–AI Resonance.', 960, 760 + (1 - tg) * 12, { size: 38, col: '#3A3D4A', align: 'center', a: tg });
}

/* ============================================================== subtitles */
function subtitles(t) {
  for (const s of SUBS) {
    if (t < s.s - .01 || t > s.e + .01) continue;
    const a = Math.min(eo(ramp(t, s.s, s.s + .14)), 1 - ramp(t, s.e - .12, s.e));
    txt(s.text, 960, 1014, { size: 34, weight: 500, col: C.ink, align: 'center', a: a * .86 });
  }
}

/* ================================================================== frame */
function actors(t) {
  const ai = aiAt(t), hu = huAt(t);
  drawAI(ai.x, ai.y, ai.s, t, { a: ai.a, build: ramp(t, .25, 1.6), act: t < 10 ? 1 : .8 });
  const coh = t < 21 ? 0 : t < 36 ? coh3(t) : 1;
  drawHuman(hu.x, hu.y, hu.s, t, { a: hu.a, build: ramp(t, .5, 2.0), coh, act: t > 34 ? clamp((t - 34) / .8) : 0, hits: t < 12 ? HITS1 : HITS3 });
}
function draw(t) {
  X.setTransform(1, 0, 0, 1, 0, 0); LA = 1; X.globalAlpha = 1;
  X.fillStyle = '#FFFFFF'; X.fillRect(0, 0, W, H);
  header(t); titles(t);
  scene3(t);        // the adaptive layer sits behind the moving structures
  actors(t);
  scene1(t); scene2(t); scene4(t); signals(t); scene5(t);
  subtitles(t);
}

window.ready = (async () => {
  await Promise.all(['600 80px "HL Display"', '500 80px "HL Display"', '400 30px "HL Sans"', '500 30px "HL Sans"',
    '600 30px "HL Sans"', '400 24px "HL Mono"', '500 24px "HL Mono"'].map(f => document.fonts.load(f)));
  init();
  return true;
})();
window.draw = draw;
/* event times for the sound design (tools/audio.py), so every sound lands on its visual event */
window.cues = () => ({
  T, REP0, REPD, s2: S2,
  typing: TYPE.filter(c => c.ch !== ' ').map(c => c.t),
  words: TOK.map(o => ({ tf: o.tf, dur: o.dur, lost: o.j, x: o.x })),
  hits3: HITS3.map(h => ({ t: h.t, r: h.r })),
  tiles: [T.understand - .15, T.learn - .2, T.make - .3, T.decisions + .05],
  question: QWORDS.map(q => q.t),
});
window.DUR = DUR;
