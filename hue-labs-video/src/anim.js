'use strict';
/* HUE LABS — The Human Understanding Gap
   Deterministic 1080×1920 canvas animation.
   draw(t) paints the frame at t seconds. Every element is a pure function of t
   (no per-frame state), so frames can be rendered in any order and in parallel.
   Narration cues come from timeline.js (word-aligned voiceover). */

const W = 1080, H = 1920, DUR = 60, TAU = Math.PI * 2;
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
const CONCEPTS = ['microstates', 'probability', 'macrostate', 'S = k·ln W'];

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
    if ((o.labels ?? 0) > .003) HU.anchors.forEach((ai, li) => {
      const N = HU.n[ai], top = N.y < 0, y = cy + N.y * s + (top ? -22 : 40);
      const lc = clamp((coh - li * .1) / .45), flick = Math.floor(t * 3);
      const chars = [...CONCEPTS[li]], size = 24;
      setFont(size, 500, FM); const cw = X.measureText('M').width;
      const ax = cx + N.x * s, wl = chars.length * cw; // left labels end left of centre, right labels start right of it
      const x0 = li % 2 === 0 ? Math.min(ax + 25 * s, cx - 14) - wl : Math.max(ax - 25 * s, cx + 14);
      chars.forEach((ch, k) => {
        if (ch === ' ') return;
        const vis = hash(k + flick * .31 * (lc < 1), li + 20) < .2 + .8 * lc;
        if (vis) txt(ch, x0 + (k + .5) * cw, y, { fam: FM, size, weight: 500, col: mix(C.ghost, C.violet, lc), align: 'center', a: o.labels });
        else rbox(x0 + (k + .5) * cw - cw * .26, y - 3, cw * .52, 3, 1.5, { fill: C.ghost, a: o.labels * .75 });
      });
    });
  });
}

/* qualitative five-step meter (no numbers) */
function meter(x, y, label, val, col, a, note) {
  if (a <= .003) return;
  txt(label, x, y, { fam: FM, size: 23, col: C.grey, ls: 2, a });
  for (let k = 0; k < 5; k++) {
    const f = clamp(val * 5 - k);
    rbox(x + k * 30, y + 14, 22, 22, 5, { stroke: col, lw: 1.6, a: a * .55 });
    if (f > 0) rbox(x + k * 30, y + 14, 22 * f, 22, 5, { fill: col, a });
  }
  if (note) txt(note.s, x, y + 68, { fam: FM, size: 22, col: note.col || col, ls: 2, a: a * (note.a ?? 1) });
}
function nameTag(x, y, s, col, a) { txt(s, x, y, { fam: FM, size: 26, weight: 500, col, ls: 3, a }); }

/* ============================================================ actors */
const AI_K = [
  [0, { x: 540, y: 765, s: 1 }], [9.45, { x: 540, y: 765, s: 1 }], [10.45, { x: 100, y: 600, s: .17 }],
  [21.35, { x: 100, y: 600, s: .17 }], [22.5, { x: 540, y: 705, s: .74 }], [35.5, { x: 540, y: 705, s: .74 }],
  [36.45, { x: 120, y: 720, s: .2 }], [42.6, { x: 120, y: 720, s: .2 }], [44.0, { x: 540, y: 668, s: .34 }],
  [49.7, { x: 540, y: 668, s: .34 }], [50.6, { x: 540, y: 740, s: 0 }],
];
const HU_K = [
  [0, { x: 540, y: 1222, s: 1.1, a: 1 }], [9.4, { x: 540, y: 1222, s: 1.1, a: 1 }], [10.2, { x: 540, y: 1250, s: 1, a: 0 }],
  [21.6, { x: 540, y: 1290, s: .8, a: 0 }], [22.5, { x: 540, y: 1262, s: .86, a: 1 }], [35.5, { x: 540, y: 1262, s: .86, a: 1 }],
  [36.45, { x: 120, y: 880, s: .22, a: 1 }], [42.6, { x: 120, y: 880, s: .22, a: 1 }], [44.0, { x: 540, y: 912, s: .36, a: 1 }],
  [49.7, { x: 540, y: 912, s: .36, a: 1 }], [50.6, { x: 540, y: 860, s: 0, a: 0 }],
];
const aiAt = t => kf(t, AI_K), huAt = t => kf(t, HU_K);

/* ===================================================== scene timings */
const T = {};
let FR = [], HITS1 = [], HITS3 = [], QWORDS = [];
const EXPL = ['Entropy: S = k·ln W, where W is the number of', 'microstates consistent with the macrostate.'];
const REP0 = 28.2, REPD = 1.2; // adaptive representations: start, duration each

function init() {
  Object.assign(T, {
    type: cue('L1', 'can') - .25, accurate: cue('L1', 'accurate'), fall: cue('L1', 'while') - .15,
    understands: cue('L1', 'understands'), nothing: cue('L1', 'nothing'),
    edu: cue('L2b', 'education'), health: cue('L2b', 'healthcare'), dec: cue('L2b', 'decision'), conseq: cue('L2b', 'consequences'),
    identify: cue('L3', 'identify'), adapt: cue('L3', 'adapt'),
    greater: cue('L4', 'greater'), cognition: cue('L4', 'cognition'), understand: cue('L4', 'understand'),
    learn: cue('L4', 'learn'), make: cue('L4', 'make'), decisions: cue('L4', 'decisions'),
  });
  // Scene 1: the explanation, as characters that will travel and fragment
  setFont(30, 400, FM); const cw = X.measureText('M').width, R = rng(5); let idx = 0;
  EXPL.forEach((line, li) => {
    const x0 = 540 - line.length * cw / 2, y0 = 968 + li * 46;
    [...line].forEach((ch, ci) => {
      const f = { ch, x: x0 + (ci + .5) * cw, y: y0, tt: T.type + idx++ * .023 };
      if (ch === ' ') return;
      f.tf = T.fall + (f.x - 130) / 820 * .75 + R() * .45 + li * .12;
      f.dur = 1.1 + R() * .5; f.dest = Math.floor(R() * HU.n.length);
      f.lost = R() < .42; f.stay = !f.lost && R() < .38;
      f.drift = (R() - .5) * 170; f.rot = (R() - .5) * 2.6; f.seed = R() * 100;
      f.sx = (R() - .5) * 34; f.sy = (R() - .5) * 26;
      FR.push(f);
    });
  });
  HITS1 = FR.filter(f => !f.lost).map(f => ({ i: f.dest, t: f.tf + f.dur }));
  // Scene 3: each representation delivers a burst of signals to the person's network
  for (let r = 0; r < 5; r++) for (let j = 0; j < 7; j++) {
    const ts = REP0 + r * REPD + .25 + j * .09;
    HITS3.push({ i: Math.floor(hash(r * 7 + j, 77) * HU.n.length), t: ts + .55, ts, r, j });
  }
  // Scene 5: the question, word by word
  const Q = [[['How', 0], ['much', 0], ['human', 2], ['potential', 2]], [['could', 0], ['better', 0], ['AI', 1]], [['communication', 1], ['unlock?', 0]]];
  let wi = 0;
  Q.forEach((ln, li) => {
    const sp = tw('a b', 66, 600, FD, -1) - tw('ab', 66, 600, FD, -1), ws = ln.map(([w]) => tw(w, 66, 600, FD, -1));
    let x = 540 - (ws.reduce((a, b) => a + b, 0) + sp * (ln.length - 1)) / 2;
    ln.forEach(([w, c], k) => { QWORDS.push({ w, c, x, y: 1062 + li * 84, t: 51.05 + wi++ * .13 }); x += ws[k] + sp; });
  });
}

/* ================================================================ header */
const SC = [
  { k: 'PROBLEM', title: ['The Human', 'Understanding Gap'], size: 84, t0: .35, t1: 9.75 },
  { k: 'IMPACT', title: ['The consequences'], size: 68, t0: 10.15, t1: 21.55 },
  { k: 'WHAT IF', title: ['Adaptive communication'], size: 68, t0: 22.1, t1: 35.6 },
  { k: 'HYPOTHESIS', title: ['Human–AI resonance'], size: 68, t0: 36.15, t1: 49.75 },
  { k: 'OPEN QUESTION', title: [], size: 68, t0: 50.3, t1: 55.35 },
];
function header(t) {
  const a = inout(t, .05, 55.9, .6, .7);
  layer(a, () => {
    txt('HUE LABS', 80, 226, { fam: FM, size: 24, weight: 500, ls: 6, col: C.ink });
    const idx = t < 9.9 ? 0 : t < 21.9 ? 1 : t < 35.9 ? 2 : t < 49.9 ? 3 : 4;
    const bounds = [0, 9.9, 21.9, 35.9, 49.9, 99];
    const fa = Math.min(ramp(t, bounds[idx], bounds[idx] + .35), 1 - ramp(t, bounds[idx + 1] - .3, bounds[idx + 1]));
    txt(`0${idx + 1} / 05`, 1000, 226, { fam: FM, size: 24, col: C.grey, ls: 2, align: 'right', a: idx === 0 ? Math.min(1, 1 - ramp(t, 9.6, 9.9)) : fa });
    seg(80, 254, 1000, 254, C.hair, 2, 1, eo(ramp(t, .05, .9)));
    seg(80, 254, 1000, 254, C.blue, 2.5, 1, clamp(t / DUR));
  });
}
function titles(t) {
  SC.forEach((S, i) => {
    const ain = eo(ramp(t, S.t0, S.t0 + .7)), aout = 1 - eio(ramp(t, S.t1 - .45, S.t1));
    const a = Math.min(ain, aout); if (a <= .003) return;
    const dy = (1 - ain) * 18 - (1 - aout) * 12;
    layer(a, () => {
      dot(86, 341 + dy, 6, C.blue);
      txt(S.k, 104, 350 + dy, { fam: FM, size: 26, weight: 500, col: C.blue, ls: 4 });
      S.title.forEach((ln, j) => {
        const e = eo(ramp(t, S.t0 + .08 + j * .1, S.t0 + .85 + j * .1));
        txt(ln, 78, 440 + j * 92 + dy + (1 - e) * 22, { fam: FD, size: S.size, weight: 600, col: C.ink, a: e, ls: -1 });
      });
    });
  });
  // "Gap" underline, drawn as the voice says "nothing"
  const ug = eo(ramp(t, T.nothing - .1, T.nothing + .45)) * (1 - eio(ramp(t, 9.3, 9.75)));
  if (ug > 0) {
    const x0 = 78 + tw('Understanding ', 84, 600, FD), w = tw('Gap', 84, 600, FD);
    seg(x0, 552, x0 + w, 552, C.violet, 6, 1, ug);
  }
  // S2 legend, S4 caveat
  const lg = inout(t, 10.6, 21.55, .6, .45);
  layer(lg, () => {
    dot(88, 497, 8, C.blue); txt('AI explanation', 106, 505, { size: 28, col: C.grey });
    const x2 = 106 + tw('AI explanation', 28) + 44;
    dot(x2, 497, 8, C.violet); txt("person's understanding", x2 + 18, 505, { size: 28, col: C.grey });
  });
  const cv4 = inout(t, 36.7, 49.75, .7, .45);
  txt('A hypothesis to test — not an established finding.', 80, 507, { size: 28, col: C.grey, a: cv4 });
}

/* ================================================================ scene 1 */
function scene1(t) {
  if (t > 10.6) return;
  const out = 1 - eio(ramp(t, 9.35, 10.05)), ai = aiAt(t), hu = huAt(t);
  layer(out, () => {
    // names and meters
    const la = eo(ramp(t, .9, 1.7));
    nameTag(80, ai.y + 9, 'AI SYSTEM', C.blue, la);
    nameTag(80, hu.y - 6, 'HUMAN', C.violet, la);
    nameTag(80, hu.y + 28, 'COGNITION', C.violet, la);
    meter(770, ai.y - 10, 'ACCURACY', eio(ramp(t, T.accurate - .1, T.accurate + .7)), C.blue, eo(ramp(t, 1.2, 1.9)));
    const und = .2 * eo(ramp(t, T.understands, T.understands + .9));
    meter(770, hu.y - 10, 'UNDERSTANDING', und, C.violet, eo(ramp(t, 1.4, 2.1)));
    // channel between the structures: intact at first, then broken
    const brk = eio(ramp(t, T.fall + .2, T.fall + 1.6));
    const ca = .9 * eo(ramp(t, 1.2, 2));
    seg(540, ai.y + 136, 540, 932, C.blue, 2, ca, 1, [4, 6]);
    seg(540, 1032, 540, lerp(1086, 1046, brk), C.violet, 2, ca * (1 - .5 * brk), 1, [4, 6]);
    // the explanation: typed precisely, then travelling, fragmenting
    X.textAlign = 'center'; X.textBaseline = 'alphabetic';
    for (const f of FR) {
      if (t < f.tt) continue;
      let x = f.x, y = f.y, rot = 0, al = eo(ramp(t, f.tt, f.tt + .1)), col = C.blue, ch = f.ch;
      const p = ramp(t, f.tf, f.tf + f.dur);
      if (p > 0) {
        const [dx, dy] = huNode(f.dest, hu), e = eio(p);
        x = lerp(f.x, dx, e) + f.drift * Math.sin(p * Math.PI) * (f.lost ? 1.5 : 1);
        y = lerp(f.y, dy, e) + (f.lost ? 26 * Math.sin(p * Math.PI * 1.4) : 0);
        rot = f.rot * p;
        col = mix(C.blue, C.ghost, ramp(p, 0, .55));
        if (f.lost) al *= (1 - ramp(p, .25, .7)) * (.55 + .45 * Math.sin(t * 37 + f.seed));
        else if (p >= 1) {
          if (!f.stay) continue;
          const q = ramp(t, f.tf + f.dur, f.tf + f.dur + .5);
          x = dx + f.sx * q; y = dy + f.sy * q - 6; al = .55; col = C.ghost; rot = f.rot * (1 + .2 * q);
        } else al *= 1 - .35 * p;
        const tick = Math.floor(t * 13);
        if (p > .18 && p < .97 && hash(tick, f.seed) < .4) ch = '·:/_-·'[Math.floor(hash(tick + 3, f.seed) * 6)];
      }
      if (al <= .01) continue;
      X.save(); X.translate(x, y); X.rotate(rot);
      setFont(30, 400, FM); X.fillStyle = col; ga(al); X.fillText(ch, 0, 0); X.restore();
    }
    // verification mark beside the AI once the explanation is complete
    const ok = eo(ramp(t, T.accurate, T.accurate + .5));
    if (ok > 0) {
      ring(ai.x + 160, ai.y - 108, 20, C.blue, 2, ok);
      check(ai.x + 160, ai.y - 108, 9, C.blue, 3, ok, ok);
    }
  });
}

/* ================================================================ scene 2 */
const CARDS = [
  { y: 600, cat: 'EDUCATION · STUDENT', out: 'UNCERTAINTY', t: 10.45 },
  { y: 845, cat: 'HEALTHCARE · PATIENT', out: 'INCORRECT CONCLUSION', t: 11.85 },
  { y: 1090, cat: 'DECISION-MAKING · PROFESSIONAL', out: 'POOR DECISION', t: 13.25 },
];
function typeOn(s, p) { const n = Math.floor([...s].length * clamp(p)); return [...s].slice(0, n).join(''); }

function scene2(t) {
  if (t < 9.9 || t > 22.3) return;
  const A = 1 - eio(ramp(t, 21.35, 22.05));
  const outT = [T.edu, T.health, T.dec];
  layer(A, () => {
    const bus = eo(ramp(t, 10.2, 11.3)), yEnd = CARDS[2].y + 107;
    seg(100, 626, 100, lerp(626, yEnd, bus), C.mid, 2, 1, 1);
    CARDS.forEach((cd, k) => {
      const e = eo(ramp(t, cd.t, cd.t + .65)); if (e <= 0) return;
      const y = cd.y + (1 - e) * 26, my = cd.y + 107, tau = t - cd.t - .35;
      seg(100, my, 140, my, C.mid, 2, e, eo(ramp(t, cd.t, cd.t + .3)));
      stream(mkPath([[100, 626], [100, my], [140, my]]), t, { t0: cd.t - .4, t1: cd.t + 2.0, rate: 4, dur: .75, col: C.blue, r: 4, seed: k * 5 });
      layer(e, () => {
        const po = eo(ramp(t, outT[k] - .05, outT[k] + .35));
        rbox(140, y, 800, 215, 18, { stroke: mix(C.hair, '#C7B0FA', po), lw: 2, fill: '#fff' });
        txt(cd.cat, 172, y + 50, { fam: FM, size: 22, col: C.grey, ls: 2 });
        if (po > 0) layer(po, () => {
          const pulse = 1 + .06 * Math.sin(clamp((t - T.conseq + .1) / .5) * Math.PI);
          X.save(); X.translate(908, y + 43); X.scale((.9 + .1 * po) * pulse, (.9 + .1 * po) * pulse);
          pill(cd.out, 0, 0, { col: C.violet, align: 'right', fill: '#F4EEFF', fa: 1 });
          X.restore();
        });
        const tx = 440;
        if (k === 0) card1(t, tau, y, tx); else if (k === 1) card2(t, tau, y, tx); else card3(t, tau, y, tx);
      });
    });
    const s = eo(ramp(t, T.conseq - .1, T.conseq + .5));
    txt('ACCURATE  ≠  UNDERSTOOD', 540, 1372 + (1 - s) * 10, { fam: FM, size: 26, weight: 500, ls: 4, align: 'center', col: C.ink, a: s });
  });
}
function rowDot(tx, y, col, a) { dot(tx, y - 10, 7, col, a); }

function card1(t, tau, y, tx) { // student: formula explained, cannot apply it
  const px = 172, py = y + 70, pw = 236, ph = 122;
  const U = u => px + (u - .3) / 4.4 * pw, F = f => py + ph - (f + .8) / 4.4 * ph, f = u => u * u - 5 * u + 6;
  const ax = eo(ramp(tau, 0, .4));
  seg(px, F(0), px + pw, F(0), C.mid, 1.6, ax, ax);
  for (let u = 1; u <= 4; u++) seg(U(u), F(0) - 5, U(u), F(0) + 5, C.mid, 1.6, ax);
  const cp = eio(ramp(tau, .2, 1.1)), pts = [];
  for (let i = 0; i <= 60; i++) { const u = lerp(.55, 4.45, i / 60 * cp); pts.push([U(u), F(f(u))]); }
  if (cp > 0) poly(pts, C.blue, 3, 1);
  const q = eo(ramp(tau, 2.0, 2.4));
  for (const r of [2, 3]) {
    ring(U(r), F(0), 12, C.violet, 2, q, [4, 4]);
    txt('?', U(r), F(0) - 22, { size: 22, weight: 600, col: C.violet, align: 'center', a: q });
  }
  const r1 = ramp(tau, .25, 1.0), r2a = eo(ramp(tau, 1.0, 1.3));
  rowDot(tx, y + 118, C.blue, eo(ramp(tau, .2, .4)));
  txt(typeOn('x = (−b ± √(b² − 4ac)) / 2a', r1), tx + 22, y + 118, { size: 30, col: C.ink });
  rowDot(tx, y + 174, C.violet, r2a);
  const s2 = 'x² − 5x + 6 = 0  →  x =';
  txt(typeOn(s2, ramp(tau, 1.05, 1.55)), tx + 22, y + 174, { size: 30, col: C.ink, a: r2a });
  const bx = tx + 22 + tw(s2, 30) + 14, ba = eo(ramp(tau, 1.5, 1.7));
  const fail = eo(ramp(tau, 2.0, 2.3));
  rbox(bx, y + 144, 56, 42, 8, { stroke: mix(C.mid, C.violet, fail), lw: 2, a: ba, dash: fail > .5 ? [5, 4] : null });
  if (fail < .5 && Math.floor((t * 2.4)) % 2 === 0) seg(bx + 16, y + 153, bx + 16, y + 177, C.ink, 2.5, ba);
  txt('?', bx + 28, y + 176, { size: 30, weight: 600, col: C.violet, align: 'center', a: fail });
}
function card2(t, tau, y, tx) { // patient: "every 8 hours" understood as "3 during the day"
  const cx = 290, cy = y + 132, R = 52, r = 34, ang = h => -Math.PI / 2 + h / 24 * TAU;
  const d = eo(ramp(tau, 0, .5));
  for (let h = 0; h < 24; h++) {
    const L = h % 6 === 0 ? 9 : 4, a = ang(h);
    seg(cx + Math.cos(a) * (R + 6), cy + Math.sin(a) * (R + 6), cx + Math.cos(a) * (R + 6 + L), cy + Math.sin(a) * (R + 6 + L), C.mid, 1.5, d);
  }
  ring(cx, cy, R, C.blue, 1.5, .25 * d); ring(cx, cy, r, C.violet, 1.5, .2 * d);
  txt('24 h', cx, cy + 8, { fam: FM, size: 20, col: C.grey, align: 'center', a: d });
  [0, 8, 16].forEach((h, i) => {
    const p = eo5(ramp(tau, .3 + i * .15, .6 + i * .15));
    dot(cx + Math.cos(ang(h)) * R, cy + Math.sin(ang(h)) * R, 7 * p, C.blue);
  });
  const ap = eio(ramp(tau, .7, 1.2));
  arcS(cx, cy, R, ang(0), ang(0) + TAU * ap * .999, C.blue, 2.5, .55);
  [8, 13, 18].forEach((h, i) => {
    const p = eo5(ramp(tau, 1.2 + i * .15, 1.5 + i * .15));
    dot(cx + Math.cos(ang(h)) * r, cy + Math.sin(ang(h)) * r, 7 * p, C.violet);
  });
  const g = eio(ramp(tau, 1.8, 2.3));
  arcS(cx, cy, r, ang(18), ang(18) + (ang(32) - ang(18)) * g, C.violet, 3.5, .9, [6, 5]);
  rowDot(tx, y + 118, C.blue, eo(ramp(tau, .2, .4)));
  txt(typeOn('1 tablet every 8 hours', ramp(tau, .25, .9)), tx + 22, y + 118, { size: 30 });
  rowDot(tx, y + 174, C.violet, eo(ramp(tau, 1.1, 1.3)));
  txt(typeOn('3 tablets during the day', ramp(tau, 1.15, 1.8)), tx + 22, y + 174, { size: 30 });
}
function card3(t, tau, y, tx) { // professional: no clear difference, read as a clear winner
  const base = y + 178, bars = [{ x: 205, h: 60, l: 'A' }, { x: 300, h: 72, l: 'B' }], eb = 26, bw = 52;
  seg(176, base, 400, base, C.mid, 1.6, eo(ramp(tau, 0, .4)));
  bars.forEach((b, i) => {
    const g = eio(ramp(tau, .2 + i * .15, .8 + i * .15)), hh = b.h * g;
    rbox(b.x - bw / 2, base - hh, bw, hh, 4, { fill: C.blue, fa: .14, stroke: C.blue, lw: 2 });
    txt(b.l, b.x, base + 27, { size: 22, weight: 500, col: C.grey, align: 'center', a: eo(ramp(tau, .2, .5)) });
    const e = eo(ramp(tau, .9 + i * .1, 1.2 + i * .1)), top = base - b.h;
    seg(b.x, top - eb * e, b.x, top + eb * e, C.ink, 2, e);
    seg(b.x - 9, top - eb, b.x + 9, top - eb, C.ink, 2, e); seg(b.x - 9, top + eb, b.x + 9, top + eb, C.ink, 2, e);
  });
  const dsel = eo(ramp(tau, 1.6, 1.9));
  rbox(300 - bw / 2 - 5, base - 72 - 5, bw + 10, 77, 6, { stroke: C.violet, lw: 2.5, a: dsel });
  check(338, y + 82, 8, C.violet, 3, dsel, dsel);
  const ov = eo(ramp(tau, 2.1, 2.5)), y0 = base - 72 + eb, y1 = base - 60 - eb; // overlap of the two intervals
  rbox(176, y1, 224, y0 - y1, 3, { fill: C.ink, fa: .07 * ov, stroke: C.grey, lw: 1.4, dash: [4, 4], a: .8 * ov });
  rowDot(tx, y + 118, C.blue, eo(ramp(tau, .9, 1.1)));
  txt(typeOn('No clear difference: A ≈ B', ramp(tau, .95, 1.5)), tx + 22, y + 118, { size: 30 });
  rowDot(tx, y + 174, C.violet, eo(ramp(tau, 1.5, 1.7)));
  txt(typeOn('“B is better. Switch to B.”', ramp(tau, 1.55, 2.1)), tx + 22, y + 174, { size: 30 });
}

/* ================================================================ scene 3 */
const BOX = { x: 110, y: 852, w: 860, h: 262 };
const MODES = ['VISUAL', 'EXAMPLE', 'SIMULATION', 'ABSTRACTION', 'PRIOR KNOWLEDGE'];
function coh3(t) {
  if (t < REP0) return 0;
  const i = Math.floor((t - REP0) / REPD), lt = (t - REP0) - i * REPD;
  if (i >= 5) return 1;
  return (i + eio(ramp(lt, .55, 1.05))) / 5;
}
function scene3(t) {
  if (t < 21.6 || t > 36.6) return;
  const A = Math.min(eo(ramp(t, 22.0, 22.8)), 1 - eio(ramp(t, 35.45, 36.2)));
  const ai = aiAt(t), hu = huAt(t), coh = coh3(t);
  layer(A, () => {
    nameTag(80, ai.y + 8, 'AI SYSTEM', C.blue, 1);
    meter(770, ai.y - 8, 'ACCURACY', 1, C.blue, 1);
    nameTag(80, hu.y + 8, 'HUMAN', C.violet, 1);
    txt('COGNITION', 80, hu.y + 40, { fam: FM, size: 24, weight: 500, col: C.violet, ls: 3 });
    const done = eo(ramp(t, REP0 + 5 * REPD - .1, REP0 + 5 * REPD + .5));
    meter(770, hu.y - 8, 'UNDERSTANDING', .2 + .8 * clamp((coh - .2) / .8), C.violet, 1, { s: 'COHERENT', a: done });
    // adaptive layer frame
    const bp = eio(ramp(t, 23.4, 24.6));
    if (bp > 0) {
      const P = mkPath([[540, BOX.y], [BOX.x + 20, BOX.y], [BOX.x, BOX.y + 20], [BOX.x, BOX.y + BOX.h - 20], [BOX.x + 20, BOX.y + BOX.h],
        [BOX.x + BOX.w - 20, BOX.y + BOX.h], [BOX.x + BOX.w, BOX.y + BOX.h - 20], [BOX.x + BOX.w, BOX.y + 20], [BOX.x + BOX.w - 20, BOX.y], [540, BOX.y]]);
      if (bp < 1) poly(pSub(P, 0, bp, 120), C.blue, 2, .8);
      else rbox(BOX.x, BOX.y, BOX.w, BOX.h, 20, { stroke: C.blue, lw: 2, a: .8 });
      txt('ADAPTIVE LAYER', BOX.x, BOX.y - 16, { fam: FM, size: 22, weight: 500, col: C.blue, ls: 3, a: eo(ramp(t, 23.8, 24.5)) });
    }
    // AI → layer
    stream(mkPath([[540, ai.y + 95], [540, BOX.y]]), t, { t0: 23.9, t1: 34.6, rate: 5, dur: .5, col: C.blue, r: 3.5, seed: 31 });
    // listening: feedback from the person to the layer
    stream(mkPath([[586, hu.y - 100], [586, BOX.y + BOX.h]]), t, { t0: 24.8, t1: 28.3, rate: 7, dur: .6, col: C.violet, r: 3.5, seed: 41 });
    const fbA = inout(t, 24.8, 28.6, .4, .4);
    txt('feedback ↑', 600, BOX.y + BOX.h - 16, { fam: FM, size: 20, col: C.violet, a: fbA * .9 });
    // inside the layer
    const prof = inout(t, 24.7, REP0 + .1, .5, .4), list = eo(ramp(t, REP0 - .2, REP0 + .3));
    seg(470, BOX.y + 22, 470, BOX.y + BOX.h - 22, C.hair, 2, bp >= 1 ? 1 : 0);
    layer(prof, () => profile(t, hu));
    layer(list, () => modes(t));
    // representations → the person
    for (const h of HITS3) {
      const u = ramp(t, h.ts, h.t); if (u <= 0 || u >= 1) continue;
      const [dx, dy] = huNode(h.i, hu), sx = 500 + h.j * 13;
      const P = mkPath(curve(sx, BOX.y + BOX.h, dx, dy, (hash(h.j, h.r) - .5) * .5, 16));
      const [x, y] = pAt(P, eio(u));
      dot(x, y, 4, mix(C.blue, C.violet, u), Math.sin(u * Math.PI) ** .4);
    }
    // human labels resolve as coherence grows (drawn by actor); a soft confirmation halo when complete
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
function profile(t, hu) {
  txt('READING THE RECEIVER', 142, BOX.y + 54, { fam: FM, size: 22, col: C.grey, ls: 2 });
  const rows = [['knows', 'probability'], ['new:', 'microstates'], ['likes:', 'visuals']];
  rows.forEach(([a, b], i) => {
    const e = eo(ramp(t, T.identify - .45 + i * .5, T.identify + .05 + i * .5)), y = BOX.y + 116 + i * 50;
    markShape(i, 154, y - 8, C.violet, e);
    txt(a, 178, y, { fam: FM, size: 24, col: C.grey, a: e });
    txt(b, 178 + tw(a + ' ', 24, 400, FM), y, { fam: FM, size: 24, weight: 500, col: C.ink, a: e });
  });
  // a scan of the person's current network
  const cx = 722, cy = BOX.y + BOX.h / 2 + 4, s = .68;
  const sc = ramp(t, 25.0, 27.4);
  drawHuman(cx, cy, s, t, { coh: 0, labels: 0, build: 1 });
  const known = [HU.anchors[1], 2, 9];
  known.forEach((i, k) => { const N = HU.n[i]; const e = eo(ramp(sc, .3 + k * .2, .5 + k * .2)); dot(cx + N.x * s, cy + N.y * s, 7, C.violet, e); ring(cx + N.x * s, cy + N.y * s, 14, C.violet, 1.5, .5 * e); });
  if (sc > 0 && sc < 1) { const x = cx - 130 + 260 * sc; seg(x, cy - 92, x, cy + 92, C.blue, 2, .6 * Math.sin(sc * Math.PI)); }
}
function modes(t) {
  const act = Math.floor((t - REP0) / REPD);
  MODES.forEach((m, i) => {
    const y = BOX.y + 56 + i * 45, on = i === act, done = i < act || act >= 5;
    const e = eo(ramp(t, REP0 - .2 + i * .06, REP0 + .3 + i * .06));
    if (on) rbox(130, y - 26, 6, 34, 3, { fill: C.blue, a: e });
    txt(`0${i + 1}`, 148, y, { fam: FM, size: 24, col: on ? C.blue : C.mid, a: e });
    txt(m, 194, y, { fam: FM, size: 24, weight: on ? 500 : 400, col: on ? C.blue : done ? C.ink : C.grey, a: e });
    if (done) dot(450, y - 8, 4.5, C.violet, e);
  });
  for (let i = 0; i < 5; i++) {
    const t0 = REP0 + i * REPD, a = inout(t, t0, t0 + REPD + (i === 4 ? 1.6 : .02), .22, .2);
    if (a > 0) layer(a, () => REPS[i](t - t0));
  }
}
const RX = 492, RY = BOX.y + 16, RW = 460, RH = BOX.h - 30, RCX = RX + RW / 2;
function cap(s, a = 1) { txt(s, RCX, RY + RH - 6, { fam: FM, size: 22, col: C.grey, align: 'center', a }); }
const REPS = [
  function visual(tau) { // number of arrangements W for each macrostate (10 particles, k on the left)
    const base = RY + RH - 44, n = 11, bw = 26, gap = 8, x0 = RCX - (n * bw + (n - 1) * gap) / 2, binom = [1, 10, 45, 120, 210, 252, 210, 120, 45, 10, 1];
    seg(x0 - 10, base, x0 + n * (bw + gap), base, C.mid, 1.5);
    binom.forEach((b, k) => {
      const g = eo(ramp(tau, .05 + k * .04, .45 + k * .04)), h = Math.max(2, b / 252 * 140) * g;
      rbox(x0 + k * (bw + gap), base - h, bw, h, 3, { fill: C.blue, fa: k === 5 ? .9 : .35 });
    });
    cap('W for each macrostate');
  },
  function example(tau) { // a deck: one ordered arrangement among 52! possible orders
    const labels = ['A', '2', '3', '4', '5', '6'], perm = [3, 0, 5, 1, 4, 2], cw = 50, ch = 70, gap = 14;
    const x0 = RCX - (6 * cw + 5 * gap) / 2, y0 = RY + 50, sh = eio(ramp(tau, .35, .95));
    labels.forEach((l, i) => {
      const xa = x0 + i * (cw + gap), xb = x0 + perm.indexOf(i) * (cw + gap), x = lerp(xa, xb, sh), y = y0 - Math.sin(sh * Math.PI) * (i % 2 ? 18 : -18);
      rbox(x, y, cw, ch, 6, { stroke: C.blue, lw: 2, fill: '#fff' });
      txt(l, x + cw / 2, y + 45, { size: 28, weight: 600, col: C.blue, align: 'center' });
    });
    cap('52! ≈ 8 × 10⁶⁷ possible orders');
  },
  function simulation(tau) { // gas expanding after a partition is removed; a slider drives time
    const bx = RX + 20, by = RY + 26, bw = 260, bh = 150, lift = .25;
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
    txt('time', sx0, sy + 42, { fam: FM, size: 22, col: C.grey });
    cap('interactive simulation');
  },
  function abstraction(tau) { // concrete → abstract, step by step
    const steps = ['particles', 'arrangements W', 'probability', 'S = k·ln W'];
    steps.forEach((s, i) => {
      const e = eo(ramp(tau, .05 + i * .18, .35 + i * .18)), x = RX + 40 + i * 50, y = RY + 38 + i * 46;
      if (i > 0) { poly([[x - 40, y - 34], [x - 40, y - 8], [x - 14, y - 8]], C.mid, 1.6, e); }
      txt(`L${i + 1}`, x - 4 - 30, y, { fam: FM, size: 18, col: C.mid, a: e * (i === 0 ? 1 : 0) });
      txt(s, x, y, { fam: FM, size: 26, weight: i === 3 ? 500 : 400, col: i === 3 ? C.blue : C.ink, a: e });
    });
    cap('concrete  →  abstract');
  },
  function prior(tau) { // connect the new idea to what this person already knows
    const kx = RX + 120, ky = RY + 92, nx = RX + RW - 110, ny = RY + 92;
    [[-50, -38], [-62, 30], [40, 46]].forEach(([dx, dy], i) => { seg(kx, ky, kx + dx, ky + dy, C.violet, 1.6, .4); dot(kx + dx, ky + dy, 5, C.violet, .5); });
    dot(kx, ky, 12, C.violet);
    txt('probability', kx, ky + 58, { fam: FM, size: 22, col: C.violet, align: 'center' });
    txt('known', kx, ky - 30, { fam: FM, size: 20, col: C.grey, align: 'center' });
    const b = eio(ramp(tau, .2, .8));
    poly(curve(kx + 14, ky, lerp(kx + 14, nx - 14, b), lerp(ky, ny, b), -.15 * b, 20), C.blue, 2.5, 1);
    const ne = eo5(ramp(tau, .7, 1.0));
    dot(nx, ny, 12 * ne, C.blue);
    txt('entropy', nx, ny + 58, { fam: FM, size: 22, col: C.blue, align: 'center', a: ne });
    txt('new', nx, ny - 30, { fam: FM, size: 20, col: C.grey, align: 'center', a: ne });
    cap('builds on what you know');
  },
];

/* ================================================================ scene 4 */
const WX0 = 190, WX1 = 960, WBY = 720, WVY = 880, WA = 46, WL = 250, WOM = TAU * .5;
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
    pts.push([540 + 230 * Math.cos(th), 790 + 122 * Math.sin(th)]);
  }
  return pts;
}
function ribbonPts(t, which, g, n = 120) { // g: 0 = full-width signals, 1 = logo crossbar
  const X0 = lerp(-30, 482, g), X1 = lerp(1110, 598, g), cyc = lerp(1140 / 300, 1, g), A = lerp(26, 10, g);
  const grow = eo(ramp(t, 50.1, 51.5)), x0 = lerp(540, X0, grow), x1 = lerp(540, X1, grow);
  const y0 = which === 0 ? lerp(800, 871, g) : lerp(852, 889, g), pts = [];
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
function scene4(t) {
  if (t < 35.8 || t > 51.5) return;
  const A = Math.min(eo(ramp(t, 36.0, 36.6)), 1 - eio(ramp(t, 49.6, 50.4)));
  const s = sync(t), m = M4(t);
  layer(A, () => {
    // rungs: the coupling between the two signals
    const ra = (1 - m) * eo(ramp(t, 37.0, 37.8));
    if (ra > 0) {
      const b = wavePts(t, 0, 40), v = wavePts(t, 1, 40);
      for (let i = 2; i < 40; i += 2) seg(b[i][0], b[i][1], v[i][0], v[i][1], s > .5 ? '#C9CEDC' : C.hair, 1.5, ra * (.45 + .55 * s));
    }
    const la = (1 - m) * eo(ramp(t, 36.6, 37.3));
    txt('AI', 92, WBY - 50, { fam: FM, size: 22, weight: 500, col: C.blue, ls: 2, a: la });
    txt('HUMAN', 92, WVY + 70, { fam: FM, size: 22, weight: 500, col: C.violet, ls: 2, a: la });
    // phase portrait (Lissajous): a tangle when out of sync, a single line when in phase
    const pa = inout(t, 36.9, 43.4, .6, .6);
    layer(pa, () => {
      const cx = 540, cy = 1150, R = 104, r = 1 + .5 * (1 - s), psi = (1 - s) * (1.9 + Math.sin(.8 * t));
      rbox(cx - R - 18, cy - R - 18, 2 * R + 36, 2 * R + 36, 10, { stroke: C.hair, lw: 2 });
      seg(cx - R - 18, cy, cx + R + 18, cy, C.hair, 1.5); seg(cx, cy - R - 18, cx, cy + R + 18, C.hair, 1.5);
      const pts = [];
      for (let i = 0; i <= 420; i++) { const th = i / 420 * TAU * 3 + t * .6; pts.push([cx + R * Math.sin(th), cy - R * Math.sin(r * th + psi)]); }
      poly(pts, C.ink, 2, .75);
      txt('AI', cx + R + 30, cy + 8, { fam: FM, size: 20, col: C.blue });
      txt('HUMAN', cx, cy - R - 32, { fam: FM, size: 20, col: C.violet, align: 'center' });
      txt('PHASE PORTRAIT', cx, cy + R + 62, { fam: FM, size: 22, col: C.grey, ls: 3, align: 'center' });
      const inp = eo(ramp(s, .82, 1));
      txt('out of sync', cx, cy + R + 100, { fam: FM, size: 24, weight: 500, col: C.ink, align: 'center', a: 1 - inp });
      txt('in phase', cx, cy + R + 100, { fam: FM, size: 24, weight: 500, col: C.blue, align: 'center', a: inp });
    });
    // feedback loop
    const fl = eo(ramp(t, 43.4, 44.2));
    if (fl > 0) layer(fl, () => {
      const PB = mkPath(loopPts(0, 60)), PV = mkPath(loopPts(1, 60));
      stream(PB, t, { t0: 43.0, t1: 50.4, rate: 5, dur: 1.5, col: C.blue, r: 4.5, seed: 51 });
      stream(PV, t, { t0: 43.2, t1: 50.4, rate: 5, dur: 1.5, col: C.violet, r: 4.5, seed: 61 });
      const [ax, ay] = pAt(PB, .5), [vx, vy] = pAt(PV, .5);
      arrowHead(ax, ay, Math.PI / 2, 12, C.blue); arrowHead(vx, vy, -Math.PI / 2, 12, C.violet);
      txt('CONTINUOUS', 540, 786, { fam: FM, size: 20, col: C.grey, ls: 3, align: 'center' });
      txt('FEEDBACK', 540, 814, { fam: FM, size: 20, col: C.grey, ls: 3, align: 'center' });
      txt('AI SYSTEM', 800, 676, { fam: FM, size: 22, weight: 500, col: C.blue, ls: 2 });
      txt('HUMAN', 800, 920, { fam: FM, size: 22, weight: 500, col: C.violet, ls: 2 });
    });
    // research dimensions
    const ha = eo(ramp(t, T.understand - .6, T.understand));
    txt('POTENTIAL RESEARCH DIMENSIONS', 110, 1000, { fam: FM, size: 22, col: C.grey, ls: 3, a: ha });
    const starts = [T.understand - .15, T.learn - .2, T.make - .3, T.decisions + .05];
    DIMS.forEach((d, i) => {
      const x0 = i % 2 ? 550 : 110, y0 = i < 2 ? 1024 : 1204, e = eo(ramp(t, starts[i], starts[i] + .6));
      if (e <= 0) return;
      layer(e, () => {
        const yy = y0 + (1 - e) * 18;
        rbox(x0, yy, 420, 160, 16, { stroke: C.hair, lw: 2, fill: '#fff' });
        txt(`0${i + 1}`, x0 + 24, yy + 42, { fam: FM, size: 22, weight: 500, col: C.blue });
        txt(d.name, x0 + 66, yy + 42, { fam: FM, size: 22, weight: 500, col: C.ink, ls: 2 });
        d.draw(t - starts[i], x0 + 28, yy + 62, 364, 84);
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
    txt('time', x + w, y + h - 8, { fam: FM, size: 20, col: C.grey, align: 'right', a: ax });
    txt('recall', x + 12, y + 12, { fam: FM, size: 20, col: C.grey, a: ax });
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
    const order = [0, 1, 2, 3];
    const lit = k => eo(ramp(tau, .2 + k * .3, .45 + k * .3));
    const ar = (x1, y1, x2, y2, p) => { seg(x1, y1, x2, y2, C.ink, 2, .55 * (p > 0), p); if (p > .95) arrowHead(x2, y2, Math.atan2(y2 - y1, x2 - x1), 8, C.ink, .7); };
    ar(x + 72, y + 19, x + 146, y + h / 2 - 4, lit(1.6)); ar(x + 72, y + h - 19, x + 146, y + h / 2 + 4, lit(1.6));
    ar(x + 222, y + h / 2, x + w - 76, y + h / 2, lit(2.6));
    bx.forEach(([bx0, by0, l], k) => {
      const e = lit(order[k] === 3 ? 3 : order[k] === 2 ? 2 : order[k] * .5), fin = k >= 2;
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
    const k = eio(ramp(t, 49.6, 50.35)), sc = 1 - .55 * k, tr = p => [540 + (p[0] - 540) * sc, 790 + (p[1] - 790) * sc];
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
  // two interconnected signals (drawn from 51.2; before that scene4 draws the morph)
  if (t >= 50.4) {
    const g = G5(t), b = ribbonPts(t, 0, g), v = ribbonPts(t, 1, g);
    const ra = (1 - eo(ramp(g, 0, .55))) * eo(ramp(t, 50.9, 51.6));
    if (ra > 0) {
      for (let i = 0; i < 120; i += 3) seg(b[i][0], b[i][1], v[i][0], v[i][1], '#C9CEDC', 1.4, ra * .8);
      for (let i = 0; i < 22; i++) { // exchange along the rungs
        const ts = 50.8 + i * .2, u = ramp(t, ts, ts + .7); if (u <= 0 || u >= 1 || ts > 55.2) continue;
        const k = 3 * Math.floor(hash(i, 8) * 39) + 3, up = i % 2, uu = up ? 1 - u : u;
        dot(lerp(b[k][0], v[k][0], uu), lerp(b[k][1], v[k][1], uu), 3.5, up ? C.violet : C.blue, Math.sin(u * Math.PI) * ra);
      }
    }
  }
  // the question
  const qo = 1 - eio(ramp(t, 55.3, 55.9));
  for (const q of QWORDS) {
    const e = eo(ramp(t, q.t, q.t + .55)); if (e <= 0) continue;
    txt(q.w, q.x, q.y + (1 - e) * 20 - (1 - qo) * 14, { fam: FD, size: 66, weight: 600, ls: -1, col: [C.ink, C.blue, C.violet][q.c], a: e * qo });
  }
  // the logo
  const pl = eo(ramp(t, 56.5, 57.3));
  if (pl > 0) {
    const ph = 150 * pl;
    rbox(455, 880 - ph / 2, 18, ph, 9, { fill: C.blue });
    rbox(607, 880 - ph / 2, 18, ph, 9, { fill: C.violet });
  }
  const wm = eo(ramp(t, 57.1, 57.9)), tg = eo(ramp(t, 57.7, 58.5));
  txt('HUE LABS', 540, 1096 + (1 - wm) * 16, { fam: FD, size: 84, weight: 600, ls: lerp(30, 18, wm), align: 'center', col: C.ink, a: wm });
  txt('Exploring Human–AI Resonance.', 540, 1164 + (1 - tg) * 12, { size: 36, col: '#3A3D4A', align: 'center', a: tg });
}

/* ============================================================== subtitles */
function subtitles(t) {
  for (const s of SUBS) {
    if (t < s.s - .01 || t > s.e + .01) continue;
    const a = Math.min(eo(ramp(t, s.s, s.s + .14)), 1 - ramp(t, s.e - .12, s.e));
    const size = 34, w = tw(s.text, size, 500);
    if (w <= 900) txt(s.text, 540, 1474, { size, weight: 500, col: C.ink, align: 'center', a: a * .86 });
    else {
      const words = s.text.split(' '); let cut = Math.ceil(words.length / 2);
      txt(words.slice(0, cut).join(' '), 540, 1452, { size, weight: 500, col: C.ink, align: 'center', a: a * .86 });
      txt(words.slice(cut).join(' '), 540, 1496, { size, weight: 500, col: C.ink, align: 'center', a: a * .86 });
    }
  }
}

/* ================================================================== frame */
function actors(t) {
  const ai = aiAt(t), hu = huAt(t);
  const aiA = t > 49.7 ? 1 - ramp(t, 49.7, 50.5) : 1;
  drawAI(ai.x, ai.y, ai.s, t, { a: aiA, build: ramp(t, .25, 1.6), act: t < 10 ? 1 : .8 });
  const coh = t < 21 ? 0 : t < 36 ? coh3(t) : 1;
  const labels = t < 10.5 ? inout(t, 1.0, 9.5, .7, .4) : inout(t, 22.2, 35.55, .6, .4);
  drawHuman(hu.x, hu.y, hu.s, t, { a: hu.a, build: ramp(t, .5, 2.0), coh, labels, act: t > 34 ? clamp((t - 34) / .8) : 0, hits: t < 12 ? HITS1 : HITS3 });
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
  T, REP0, REPD, cards: CARDS.map(c => c.t),
  typing: FR.map(f => f.tt).concat(EXPL.join(' ').split('').map((c, i) => c === ' ' ? null : T.type + i * .023).filter(x => x === null)),
  frags: FR.map(f => ({ tf: f.tf, dur: f.dur, lost: f.lost, x: f.x })),
  hits3: HITS3.map(h => ({ t: h.t, r: h.r })),
  tiles: [T.understand - .15, T.learn - .2, T.make - .3, T.decisions + .05],
  words: QWORDS.map(q => q.t),
});
window.DUR = DUR;
