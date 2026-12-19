'use strict';
/* Hue Labs — The Illusion of Understanding · 60 s, 1920×1080.
   draw(t) is a pure function of time; tools/render.cjs renders it frame by frame. */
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

/* ======================================================================== grid
   Three columns on a 1920×1080 frame; every scene shares the same title block,
   panel headers (y = 340) and subtitle line. */
const COL1 = [120, 600], COL2 = [680, 1120], COL3 = [1180, 1800];
const YH = 340;
const G_EARTH = 9.81, G_MOON = 1.62;
const T = {};

/* ------------------------------------------------------------- drawing kit */
function rgba(h, a) { const [r, g, b] = hex(h); return `rgba(${r},${g},${b},${a})`; }
function ell(cx, cy, rx, ry, a0, a1, col, lw, a = 1, dash, rot = 0) {
  if (a <= .003 || rx <= 0) return; ga(a); X.strokeStyle = col; X.lineWidth = lw; X.setLineDash(dash || []);
  X.beginPath(); X.ellipse(cx, cy, rx, ry, rot, a0, a1); X.stroke(); X.setLineDash([]);
}
function ellFill(cx, cy, rx, ry, fill, a = 1) { if (a <= .003 || rx <= 0) return; ga(a); X.fillStyle = fill; X.beginPath(); X.ellipse(cx, cy, rx, ry, 0, 0, TAU); X.fill(); }
function halo(x, y, r, col, a) {
  if (a <= .003 || r <= .5) return; ga(a);
  const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, rgba(col, .32)); g.addColorStop(.4, rgba(col, .1)); g.addColorStop(1, rgba(col, 0));
  X.fillStyle = g; X.beginPath(); X.arc(x, y, r, 0, TAU); X.fill();
}
function gpoly(pts, c1, c2, lw, a, dash) {
  if (pts.length < 2 || a <= .003) return; const A = pts[0], B = pts[pts.length - 1];
  const g = X.createLinearGradient(A[0], A[1], B[0] + .01, B[1] + .01); g.addColorStop(0, c1); g.addColorStop(1, c2); poly(pts, g, lw, a, dash);
}
function comet(P, u, col, r, a, tail = .07, n = 7) {
  for (let j = n - 1; j >= 0; j--) { const uu = u - tail * j / n; if (uu < 0 || uu > 1) continue; const [x, y] = pAt(P, uu); dot(x, y, r * (1 - .7 * j / n), col, a * (1 - j / n)); }
}
function flow(P, t, o) { // comets spawned at `rate`/s between t0 and t1, each crossing in `dur` s
  const { t0, t1, rate, dur, col, r = 3.2, seed = 0, a = 1 } = o;
  const iMin = Math.max(0, Math.floor((t - dur - t0) * rate) - 1), iMax = Math.floor((Math.min(t, t1) - t0) * rate);
  for (let i = iMin; i <= iMax; i++) {
    const ts = t0 + (i + hash(i, seed) * .6) / rate; if (ts > t1) continue;
    const u = (t - ts) / dur; if (u < 0 || u > 1) continue;
    comet(P, eio(u), col, r, a * Math.pow(Math.sin(Math.PI * u), .4), .09, 6);
  }
}
function typeOn(s, n) { return [...s].slice(0, Math.max(0, Math.floor(n))).join(''); }
function cross(x, y, s, col, lw, a = 1) { seg(x - s, y - s, x + s, y + s, col, lw, a); seg(x + s, y - s, x - s, y + s, col, lw, a); }
function wrap(s, size, weight, fam, maxW) {
  setFont(size, weight, fam); X.letterSpacing = '0px'; const lines = []; let cur = '';
  for (const w of s.split(' ')) { const tr = cur ? cur + ' ' + w : w; if (X.measureText(tr).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tr; }
  if (cur) lines.push(cur); return lines;
}
function layoutWords(lines, x, y, lh, size, weight = 400, fam = FS) {
  setFont(size, weight, fam); X.letterSpacing = '0px'; const sp = X.measureText(' ').width, out = [];
  lines.forEach((ln, i) => { let xx = x; for (const w of ln.split(' ')) { out.push({ w, x: xx, y: y + i * lh }); xx += X.measureText(w).width + sp; } });
  return out;
}
function panelHead(label, x0, x1, a, right) {
  if (a <= .003) return;
  txt(label, x0, YH, { fam: FM, size: 19, weight: 500, col: C.grey, ls: 2.5, a });
  seg(x0, YH + 18, x1, YH + 18, C.hair, 1.5, a, eo(clamp(a)));
  if (right && (right.a ?? 1) > 0) txt(right.s, x1, YH, { fam: FM, size: 19, weight: 500, col: right.col || C.grey, align: 'right', a: a * (right.a ?? 1) });
}

/* ------------------------------------------------------------------- 3D kit */
function rot3(p, ay, ax) {
  const cy = Math.cos(ay), sy = Math.sin(ay), cx = Math.cos(ax), sx = Math.sin(ax);
  const x1 = p[0] * cy + p[2] * sy, z1 = -p[0] * sy + p[2] * cy;
  return [x1, p[1] * cx - z1 * sx, p[1] * sx + z1 * cx];
}
function prj(p, cx, cy, s) { const k = 3.6 / (3.6 + p[2]); return [cx + p[0] * s * k, cy + p[1] * s * k, k, p[2]]; } // p in unit space
/* geodesic sphere (icosahedron subdivided once): 42 vertices, 120 edges */
const GEO = (() => {
  const t = (1 + Math.sqrt(5)) / 2, nrm = v => { const l = Math.hypot(v[0], v[1], v[2]); return v.map(c => c / l); };
  const V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(nrm);
  const F0 = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  const cache = new Map(), mid = (a, b) => { const k = Math.min(a, b) * 100 + Math.max(a, b); if (!cache.has(k)) { V.push(nrm(V[a].map((c, i) => (c + V[b][i]) / 2))); cache.set(k, V.length - 1); } return cache.get(k); };
  const F = []; for (const [a, b, c] of F0) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); F.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); }
  const edges = faces => { const E = new Set(); for (const [a, b, c] of faces) for (const [i, j] of [[a, b], [b, c], [c, a]]) E.add(Math.min(i, j) * 1000 + Math.max(i, j)); return [...E].map(k => [Math.floor(k / 1000), k % 1000]); };
  return { V, E: edges(F), E0: edges(F0) };
})();
function mkCluster(seed, n, R) { // jittered Fibonacci sphere
  const r = rng(seed), P = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + .5) / n, rr = Math.sqrt(1 - y * y), th = i * 2.39996 + r() * .5, s = R * (.6 + .4 * r());
    P.push([Math.cos(th) * rr * s, y * s * .92, Math.sin(th) * rr * s]);
  }
  return P;
}
function knn(P, k) {
  const E = new Set();
  P.forEach((p, i) => {
    P.map((q, j) => [j, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1])
      .slice(0, k).forEach(([j]) => E.add(Math.min(i, j) * 1000 + Math.max(i, j)));
  });
  return [...E].map(v => [Math.floor(v / 1000), v % 1000]);
}

/* ============================================================ the AI model
   a crystalline geodesic lattice: precise, computational (not a robot) */
function drawLattice(cx, cy, R, t, o = {}) {
  const a = o.a ?? 1, build = o.build ?? 1, act = o.act ?? 1, sc = o.sc ?? 1;
  if (a <= .003 || sc <= .01) return;
  const ay = t * .3, ax = .36, Rs = R * sc;
  layer(a, () => {
    ell(cx, cy, Rs * 1.32, Rs * .34, 0, TAU, C.blue, 1.2, .25 * build, [2, 7], -.32);
    ell(cx, cy, Rs * 1.22, Rs * .3, 0, TAU, C.violet, 1, .18 * build, [1, 9], .5);
    const RV = GEO.V.map(v => rot3(v, ay, ax)), P = RV.map(v => prj(v, cx, cy, Rs));
    const w = ((t * .75) % 1) * 3 - 1.5, wave = y => act * Math.exp(-Math.pow((y - w) / .24, 2));
    GEO.E.forEach(([i, j], k) => {
      const A = P[i], B = P[j], fr = .5 - (A[3] + B[3]) / 4, g = wave((RV[i][1] + RV[j][1]) / 2);
      const p = eo(ramp(build, .08 + .55 * hash(k, 3), .38 + .55 * hash(k, 3)));
      seg(A[0], A[1], B[0], B[1], C.blue, .8 + 1.1 * fr, .08 + .4 * fr + .45 * g, p);
    });
    P.forEach((q, i) => {
      const fr = .5 - q[3] / 2, g = wave(RV[i][1]), p = eo5(ramp(build, .2 + .5 * hash(i, 5), .45 + .5 * hash(i, 5)));
      dot(q[0], q[1], (1.2 + 2.4 * fr + 1.5 * g) * Rs / 150 * p, C.blue, .35 + .65 * fr);
    });
    // inner core: a counter-rotating icosahedron
    const IV = GEO.V.slice(0, 12).map(v => prj(rot3(v, -t * .55, .9), cx, cy, Rs * .42));
    GEO.E0.forEach(([i, j]) => seg(IV[i][0], IV[i][1], IV[j][0], IV[j][1], C.violet, 1.2, (.18 + .3 * (.5 - (IV[i][3] + IV[j][3]) / 4)) * build));
    halo(cx, cy, 46 * sc, C.blue, .9 * act * build);
    dot(cx, cy, 6 * sc * build, C.blue);
  });
}

/* ============================================ the concept network ("your understanding")
   Conceptual, not neural. Blue = lit by the AI's explanation; violet = the person's own links.
   Layout A: how the idea sits after reading. Layout B: after re-learning. */
const NET_N = [
  { k: 'GRAVITY', A: [-235, -110], B: [-240, -112], lab: 'up' },
  { k: 'MASS', A: [-250, 118], B: [-240, 112], lab: 'down' },
  { k: 'FORCE', A: [-25, -62], B: [-5, -112], lab: 'up' },
  { k: 'INERTIA', A: [5, 150], B: [-5, 112], lab: 'down' },
  { k: 'ACCELERATION', A: [205, 22], B: [215, 0], lab: 'right' },
  { k: 'VACUUM', A: [195, -170], B: [215, -175], lab: 'up' },
  { k: 'NEW CASE · MOON', A: [215, 185], B: [215, 185], lab: 'down' },
];
const NET_E = [
  { a: 0, b: 2, kind: 'real', bend: .12 }, { a: 1, b: 2, kind: 'real', bend: -.1 }, { a: 2, b: 4, kind: 'real', bend: .08 },
  { a: 5, b: 4, kind: 'real', bend: .12 }, { a: 1, b: 3, kind: 'miss', bend: .1 }, { a: 3, b: 4, kind: 'miss', bend: -.1 },
  { a: 4, b: 6, kind: 'new', bend: 0 },
];
const SATS = NET_N.map((n, i) => { const r = rng(40 + i * 7); return Array.from({ length: 9 }, () => ({ R: 24 + 22 * r(), ph: r() * TAU, el: (r() - .5) * .55, sp: (.18 + .3 * r()) * (r() < .5 ? -1 : 1) })); });

function netCam(t) {
  const S = { x: 1420, y: 650, s: .85 }, RV = { x: 1150, y: 650, s: 1.08 };
  if (t < 16) return { ...S, x: S.x + 70 * eio(ramp(t, 9.45, 10.25)), a: Math.min(eo(ramp(t, .9, 1.7)), 1 - eio(ramp(t, 9.45, 10.25))) };
  if (t < 23) {
    const e = eio(ramp(t, T.reveal + .25, T.reveal + 1.25));
    return { x: lerp(S.x + 90, RV.x, e), y: RV.y, s: lerp(.95, RV.s, e), a: Math.min(eo(ramp(t, T.reveal + .4, T.reveal + 1.0)), 1 - eio(ramp(t, 21.15, 21.75))) };
  }
  return { ...S, a: Math.min(eo(ramp(t, 34.5, 35.2)), 1 - eio(ramp(t, 48.4, 48.95))) };
}
function netState(t) {
  const st = {};
  st.build = NET_N.map((n, i) => i === 6 ? 0 : eo(ramp(t, 1.0 + i * .12, 1.5 + i * .12)));
  st.fill = NET_N.map((n, i) => i === 6 ? 0 : eio(ramp(t, T.lit0 - .45 + i * .26, T.lit0 + .15 + i * .26)));
  st.lit = NET_E.map((e, k) => e.kind === 'new' ? 0 : eio(ramp(t, T.lit0 + k * .3, T.lit0 + .55 + k * .3)));
  st.form = [eio(ramp(t, T.form0, T.form0 + .7)), eio(ramp(t, T.form0 + .45, T.form0 + 1.15))];
  st.org = eio(ramp(t, T.form0 - .2, T.form0 + 1.4));
  st.diag = inout(t, T.diag, T.explain + .1, .4, .4);
  st.mis = Math.max(inout(t, T.scan0 + 1.3, 21.8, .5, .4), st.diag);
  st.newN = eo(ramp(t, T.case0 + .2, T.case0 + .8));
  st.newE = eio(ramp(t, T.land4 + .15, T.land4 + .85));
  st.act = ramp(t, T.land4 + .7, T.land4 + 1.5);
  return st;
}
/* scan reveal: sweeps left→right across the network once (scene 2); revealed afterwards */
function scanX(t, cam) { return lerp(cam.x - 330 * cam.s, cam.x + 420 * cam.s, eio(ramp(t, T.scan0, T.scan0 + 1.2))); }
function revAt(t, x, cam) { if (t < T.scan0) return 0; if (t > T.scan0 + 1.4) return 1; return clamp((scanX(t, cam) - x) / 70 + .5); }

function drawNet(t) {
  const cam = netCam(t); if (cam.a <= .003) return;
  const st = netState(t);
  const pos = i => { const n = NET_N[i]; return [cam.x + lerp(n.A[0], n.B[0], st.org) * cam.s, cam.y + lerp(n.A[1], n.B[1], st.org) * cam.s]; };
  const path = e => { const [x1, y1] = pos(e.a), [x2, y2] = pos(e.b); return mkPath(curve(x1, y1, x2, y2, e.bend * (1 - .7 * st.org), 24)); };
  const nodeCol = i => { const [x] = pos(i); return mix(C.violet, C.blue, 1 - revAt(t, x, cam)); };
  layer(cam.a, () => {
    // orbiting satellites: the texture of related, unnamed ideas
    NET_N.forEach((n, i) => {
      const b = i === 6 ? st.newE : st.build[i]; if (b <= 0) return;
      const [x, y] = pos(i), col = st.fill[i] > 0 || i === 6 ? nodeCol(i) : C.mid, f = i === 6 ? 1 : .35 + .65 * st.fill[i];
      for (const s of SATS[i]) {
        const ang = s.ph + t * s.sp, px = Math.cos(ang) * s.R, pz = Math.sin(ang) * s.R, py = s.el * s.R;
        const k = 260 / (260 + pz), sx = x + px * k * cam.s, sy = y + py * k * cam.s, fr = .5 - pz / (2 * s.R);
        seg(x, y, sx, sy, col, .8, .1 * b * f * (.4 + fr));
        dot(sx, sy, (1.2 + 1.5 * fr) * cam.s, col, (.2 + .45 * fr) * b * f);
      }
    });
    // links
    const gaps = [];
    NET_E.forEach((e, k) => {
      const P = path(e), [mx] = pAt(P, .5), rv = revAt(t, mx, cam), lit = st.lit[k], ill = lit * (1 - rv);
      if (e.kind === 'new') {
        if (st.newN > 0) poly(pSub(P, 0, 1, 14), C.blue, 2, .55 * st.newN * (1 - st.newE), [4, 6]);
        if (st.newE > 0) { poly(pSub(P, 0, st.newE, 14), C.violet, 9, .1); poly(pSub(P, 0, st.newE, 14), C.violet, 3, .95); }
        return;
      }
      if (ill > 0) poly(pSub(P, 0, lit, 24), C.blue, 11, .09 * ill);
      if (e.kind === 'real') {
        if (lit > 0) gpoly(pSub(P, 0, lit, 24), mix(C.violet, C.blue, ill), mix(C.violet, C.blue, ill), 3, .92);
        const hi = st.mis * (k === 1 || k === 2 ? 1 : 0);
        if (hi > 0) poly(pSub(P, 0, 1, 24), C.violet, 12, .13 * hi);
      } else {
        const f = st.form[k - 4], gone = rv * (1 - f);
        if (ill > 0) poly(pSub(P, 0, lit, 24), C.blue, 3, .92 * ill);
        if (gone > 0) {
          poly(pSub(P, 0, .32, 10), C.violet, 2.4, .7 * gone, [6, 6]); poly(pSub(P, .68, 1, 10), C.violet, 2.4, .7 * gone, [6, 6]);
          gaps.push({ P, a: gone });
        }
        if (f > 0) { poly(pSub(P, 0, f, 24), C.violet, 9, .1); poly(pSub(P, 0, f, 24), C.violet, 3, .95); }
      }
    });
    // signals: borrowed (blue) while lit by the explanation; the misconception's path; then the person's own
    NET_E.forEach((e, k) => {
      if (e.kind === 'new') return; const P = path(e), [mx] = pAt(P, .5), ill = st.lit[k] * (1 - revAt(t, mx, cam));
      if (ill > .5 && t < 12) comet(P, (t * .55 + k * .37) % 1, C.blue, 3.2 * cam.s, ill * .9);
    });
    if (st.mis > 0) { // MASS → FORCE → ACCELERATION
      const M = mkPath(path(NET_E[1]).pts.concat(path(NET_E[2]).pts));
      for (let j = 0; j < 3; j++) comet(M, ((t * .42) + j / 3) % 1, C.violet, 4.2 * cam.s, st.mis, .05, 7);
    }
    if (st.act > 0) NET_E.forEach((e, k) => { const P = path(e); for (let j = 0; j < 2; j++) comet(P, (t * .5 + j * .5 + k * .19) % 1, C.violet, 3.4 * cam.s, st.act * .9); });
    // nodes and labels
    NET_N.forEach((n, i) => {
      const b = i === 6 ? st.newN : st.build[i]; if (b <= 0) return;
      const [x, y] = pos(i), f = st.fill[i], col = nodeCol(i);
      if (i === 6 && st.newE < 1) ring(x, y, 11 * b * cam.s, C.blue, 2, b, [4, 4]);
      else if (i !== 6 && f <= 0) ring(x, y, 9 * cam.s, C.mid, 1.6, b);
      else {
        const ff = i === 6 ? 1 : f;
        halo(x, y, 34 * cam.s, col, .9 * ff);
        dot(x, y, 8.5 * cam.s * eo5(ff), col); ring(x, y, 15 * cam.s, col, 1.4, .4 * ff);
      }
      const lx = n.lab === 'right' ? x + 22 : x, ly = n.lab === 'up' ? y - 26 : n.lab === 'down' ? y + 40 : y + 7;
      txt(n.k, lx, ly, { fam: FM, size: 19, weight: 500, col: i === 6 ? C.blue : C.ink, ls: 1.5, align: n.lab === 'right' ? 'left' : 'center', a: b * (i === 6 ? 1 : .55 + .45 * Math.max(f, .0)) });
    });
    // where a link only seemed to exist
    for (const g of gaps) {
      const [x, y] = pAt(g.P, .5), pu = 1 + .18 * st.diag * Math.sin(t * 7);
      dot(x, y, 14 * pu, '#fff', g.a); ring(x, y, 14 * pu, C.violet, 2, g.a, [3, 3]);
      txt('?', x, y + 7, { size: 19, weight: 600, col: C.violet, align: 'center', a: g.a });
      if (st.diag > 0) { const q = (t * 1.4) % 1; ring(x, y, 14 + 16 * q, C.violet, 1.4, st.diag * g.a * (1 - q)); }
    }
    // the scan that tests what is really there
    if (t > T.scan0 - .1 && t < T.scan0 + 1.5) {
      const sx = scanX(t, cam), sa = Math.sin(Math.PI * ramp(t, T.scan0 - .1, T.scan0 + 1.5)), y0 = cam.y - 240 * cam.s, y1 = cam.y + 250 * cam.s;
      ga(.5 * sa); const gr = X.createLinearGradient(sx - 90, 0, sx, 0); gr.addColorStop(0, rgba(C.blue, 0)); gr.addColorStop(1, rgba(C.blue, .14));
      X.fillStyle = gr; X.fillRect(sx - 90, y0, 90, y1 - y0);
      seg(sx, y0, sx, y1, C.blue, 1.6, .85 * sa);
      for (let k = 0; k <= 10; k++) seg(sx - 5, lerp(y0, y1, k / 10), sx + 5, lerp(y0, y1, k / 10), C.blue, 1.2, .6 * sa);
    }
  });
}
function netNodePos(t, i) { const cam = netCam(t), st = netState(t), n = NET_N[i]; return [cam.x + lerp(n.A[0], n.B[0], st.org) * cam.s, cam.y + lerp(n.A[1], n.B[1], st.org) * cam.s]; }

/* ================================================================ copy */
const Q1 = 'Why do heavier objects fall at the same rate as lighter objects in a vacuum?';
const A1 = 'Gravity pulls harder on a heavier object, but a heavier object also has more inertia. The two effects cancel exactly:';
const A2 = 'So in a vacuum, every object falls with the same acceleration.';
const L1 = {};
let QWORDS = [];

function init() {
  const c = (l, w, n) => cue(l, w, n);
  Object.assign(T, {
    q0: .35, ans0: c('L1', 'generated') - .1, ans1: c('L1', 'felt') + .25, lit0: c('L1', 'explanation') + .55, complete: c('L1', 'completely'),
    erase: 9.35, sim2: c('L2', 'encounter') - .1, ask2: c('L2', 'situation'), tap2: c('L2', 'applying'), rel2: c('L2', 'incomplete') - Math.sqrt(2 * 2.0 / G_EARTH) * 3,
    reveal: c('L2', 'incomplete') + .35,
    col: [c('L3a', 'recognizing'), c('L3a', 'understanding'), c('L3a', 'applying')], marks: c('L3a', 'different'), veil: c('L3b', 'fluent'), notice: c('L3b', 'notice'),
    s4: 34.45, tap4a: 35.15, rel4a: 35.4, diag: c('L4', 'gaps') + .2, explain: c('L4', 'help') - .1, form0: c('L4', 'develop'),
    case0: c('L4', 'use') + .3, tap4b: 45.0, rel4b: 45.4,
    explore: c('L5', 'explore'), verify: c('L5', 'verify'), q5: c('L5', 'understanding') - .05,
  });
  T.qEnd = T.q0 + [...Q1].length * .015;
  T.cancel = T.ans1 + .25;
  T.scan0 = T.reveal + 1.3;
  T.land2 = T.rel2 + 3 * Math.sqrt(2 * 2.0 / G_EARTH);
  T.land4a = T.rel4a + 2 * Math.sqrt(2 * 2.0 / G_EARTH);
  T.land4 = T.rel4b + Math.sqrt(2 * 1.6 / G_MOON);
  // scene 1 typesetting
  L1.q = wrap(Q1, 28, 500, FS, 475);
  L1.qy = 428;
  L1.ay = L1.qy + (L1.q.length - 1) * 38 + 66;        // "AI" label
  const a1 = wrap(A1, 24, 400, FS, 475);
  L1.w1 = layoutWords(a1, 120, L1.ay + 40, 33, 24);
  L1.fy = L1.ay + 40 + (a1.length - 1) * 33 + 66;     // formula axis
  L1.w2 = layoutWords(wrap(A2, 24, 400, FS, 475), 120, L1.fy + 80, 33, 24);
  L1.N = L1.w1.length + 1 + L1.w2.length;
  // closing question, word by word
  const Q = ['How', 'do', 'we', 'know', 'when', 'we', 'truly', 'understand?'];
  const sp = tw('a b', 64, 600, FD, -1) - tw('ab', 64, 600, FD, -1), ws = Q.map(w => tw(w, 64, 600, FD, -1));
  let x = 960 - (ws.reduce((a, b) => a + b, 0) + sp * (Q.length - 1)) / 2;
  Q.forEach((w, k) => { QWORDS.push({ w, x, y: 318, t: T.q5 + k * .12, hi: w === 'truly' || w === 'understand?' }); x += ws[k] + sp; });
}

/* ============================================================= header */
const SC = [
  { k: '01 · PERCEPTION', title: 'The feeling of understanding', note: 'Hypothetical example · conceptual network, not neural', t0: .2, t1: 9.75 },
  { k: '02 · THE UNEXPECTED TEST', title: 'A new situation', note: 'Simulated vacuum: no air resistance', t0: 10.0, t1: 21.7 },
  { k: '03 · THE COGNITIVE GAP', title: 'Recognition → Comprehension → Application', note: 'Conceptual visualization, not neural activity', t0: 21.95, t1: 34.3 },
  { k: '04 · RETHINKING AI COMMUNICATION', title: 'A different interaction', note: 'Hypothetical example · a potential approach that requires empirical evaluation', t0: 34.45, t1: 48.85 },
  { k: '05 · THE RESEARCH QUESTION', title: 'Same outline, different inside', note: '', t0: 49.1, t1: 99, tt1: 55.1 },
];
function header(t) {
  layer(eo(ramp(t, .05, .6)), () => {
    txt('HUE LABS', 120, 78, { fam: FM, size: 20, weight: 500, ls: 6, col: C.ink });
    const b = [0, 9.85, 21.8, 34.4, 49.0, 99], idx = b.findIndex((x, i) => t >= x && t < b[i + 1]);
    const fa = idx === 0 ? 1 - ramp(t, 9.55, 9.85) : Math.min(ramp(t, b[idx] + .05, b[idx] + .4), 1 - ramp(t, b[idx + 1] - .3, b[idx + 1]));
    txt(`0${idx + 1} / 05`, 1800, 78, { fam: FM, size: 20, col: C.grey, ls: 2, align: 'right', a: fa });
    seg(120, 102, 1800, 102, C.hair, 1.5, 1, eo(ramp(t, .05, .9)));
    seg(120, 102, 1800, 102, C.blue, 2, 1, clamp(t / DUR));
  });
}
function titles(t) {
  SC.forEach(S => {
    const ain = eo(ramp(t, S.t0, S.t0 + .7)), aout = 1 - eio(ramp(t, S.t1 - .45, S.t1)), a = Math.min(ain, aout);
    if (a <= .003) return;
    const dy = (1 - ain) * 14 - (1 - aout) * 8;
    layer(a, () => {
      dot(126, 163 + dy, 5, C.blue);
      txt(S.k, 142, 170 + dy, { fam: FM, size: 21, weight: 500, col: C.blue, ls: 3.5 });
      if (S.note) txt(S.note, 1800, 170 + dy, { size: 21, col: C.grey, align: 'right', a: eo(ramp(t, S.t0 + .3, S.t0 + 1)) });
      if (S.title && t < (S.tt1 || 99)) {
        const e = eo(ramp(t, S.t0 + .08, S.t0 + .85)), ta = S.tt1 ? 1 - eio(ramp(t, S.tt1 - .45, S.tt1)) : 1;
        txt(S.title, 118, 240 + dy + (1 - e) * 16, { fam: FD, size: 54, weight: 600, col: C.ink, a: e * ta, ls: -.8 });
      }
    });
  });
}

/* ====================================================== scene 1: perception */
function drawFormula(x, yA, pa, pc, a) {
  // a = F/m = mg/m = g    (the m's cancel)
  if (a <= .003) return;
  const S = 30, parts = [['t', 'a'], ['t', '='], ['f', 'F', 'm'], ['t', '='], ['f', 'mg', 'm'], ['t', '='], ['t', 'g']];
  let xx = x;
  parts.forEach((p, i) => {
    const e = eo(clamp((pa * parts.length - i) * 1.6)), al = a * e, dy = (1 - e) * 6;
    if (p[0] === 't') {
      const last = i === parts.length - 1;
      txt(p[1], xx, yA + 11 + dy, { size: 32, weight: last ? 600 : 500, col: last ? mix(C.ink, C.blue, pc) : C.ink, a: al });
      xx += tw(p[1], 32, 500) + 18;
    } else {
      const wn = tw(p[1], S, 500), wd = tw(p[2], S, 500), w = Math.max(wn, wd) + 14, cx = xx + w / 2;
      txt(p[1], cx, yA - 11 + dy, { size: S, weight: 500, col: C.ink, align: 'center', a: al });
      seg(xx, yA, xx + w, yA, C.ink, 2, al);
      txt(p[2], cx, yA + 34 + dy, { size: S, weight: 500, col: C.ink, align: 'center', a: al });
      if (p[1] === 'mg' && pc > 0) {
        const wm = tw('m', S, 500), nx = cx - wn / 2, dx = cx - wd / 2;
        seg(nx - 3, yA - 9, nx + wm + 3, yA - 33, C.violet, 2.6, a, pc);
        seg(dx - 3, yA + 36, dx + wm + 3, yA + 12, C.violet, 2.6, a, pc);
      }
      xx += w + 18;
    }
  });
}
function scene1(t) {
  if (t > 10.6) return;
  const fin = 1 - eio(ramp(t, 9.45, 10.2));
  panelHead('CONVERSATION', ...COL1, eo(ramp(t, .25, .85)) * fin);
  panelHead('AI MODEL', ...COL2, eo(ramp(t, .45, 1.05)) * fin);
  panelHead('YOUR UNDERSTANDING', ...COL3, eo(ramp(t, .65, 1.25)) * fin, { s: 'feels complete ✓', col: C.blue, a: eo(ramp(t, T.complete, T.complete + .4)) });
  // the conversation; when the explanation is removed it is wiped away from the bottom up
  const wipe = eio(ramp(t, T.erase, T.erase + .85)), wy = lerp(960, 368, wipe);
  X.save(); X.beginPath(); X.rect(0, 360, 660, wy - 360); X.clip();
  const qa = eo(ramp(t, T.q0 - .25, T.q0 + .1));
  txt('YOU', 120, L1.qy - 40, { fam: FM, size: 18, weight: 500, col: C.violet, ls: 2.5, a: qa });
  let used = 0; const nch = (t - T.q0) / .015;
  L1.q.forEach((ln, i) => {
    const s = typeOn(ln, nch - used); used += [...ln].length + 1;
    txt(s, 120, L1.qy + i * 38, { size: 28, weight: 500, col: C.ink, a: qa });
    if (t < T.qEnd + .5 && s.length > 0 && s.length < ln.length) { const cx = 120 + tw(s, 28, 500); seg(cx + 3, L1.qy + i * 38 - 22, cx + 3, L1.qy + i * 38 + 5, C.violet, 2, .8); }
  });
  const aa = eo(ramp(t, T.ans0 - .3, T.ans0));
  if (aa > 0) {
    dot(125, L1.ay - 6, 5, C.blue, aa);
    txt('AI', 138, L1.ay, { fam: FM, size: 18, weight: 500, col: C.blue, ls: 2.5, a: aa });
    const p = ramp(t, T.ans0, T.ans1) * L1.N;
    L1.w1.forEach((w, k) => { const e = clamp((p - k) * 1.8); if (e > 0) txt(w.w, w.x, w.y + (1 - eo(e)) * 7, { size: 24, col: C.ink, a: e }); });
    const kf_ = L1.w1.length, pf = clamp((p - kf_) * 1.2);
    drawFormula(120, L1.fy, pf, eio(ramp(t, T.cancel, T.cancel + .6)), 1);
    L1.w2.forEach((w, k) => { const e = clamp((p - kf_ - 1 - k) * 1.8); if (e > 0) txt(w.w, w.x, w.y + (1 - eo(e)) * 7, { size: 24, col: C.ink, a: e }); });
  }
  X.restore();
  if (wipe > 0 && wipe < 1) seg(120, wy, 600, wy, C.blue, 1.5, .7 * Math.sin(Math.PI * wipe));
  // the AI model and the flow of information into the person's network
  const la = Math.min(eo(ramp(t, .6, 1.4)), 1 - eio(ramp(t, 9.45, 10.2)));
  const act = .35 + .65 * inout(t, T.ans0 - .2, T.complete + .8, .3, .9);
  drawLattice(900, 650, 150, t, { a: la, build: ramp(t, .6, 2.2), act, sc: 1 - .25 * eio(ramp(t, 9.45, 10.2)) });
  if (t > T.ans0 - .2 && t < T.complete + 1.6) for (let i = 0; i < 6; i++) {
    const [nx, ny] = netNodePos(t, i);
    const P = mkPath(curve(900 + 172, 650 + (i - 2.5) * 9, nx - 14, ny, (i % 2 ? .16 : -.16), 26));
    flow(P, t, { t0: T.ans0 - .1, t1: T.complete + .3, rate: 2.0, dur: 1.05, col: C.blue, r: 3.1, seed: i * 11 + 3, a: la });
  }
}

/* ================================================================ physics
   Exact free fall from rest: d(τ) = ½·g·τ² until the floor; τ = physical time; screen time = τ × slow */
const fallT = (H, g) => Math.sqrt(2 * H / g);
function sphere(x, yc, r, heavy, a = 1) {
  if (a <= .003) return; ga(a);
  const g = X.createRadialGradient(x - r * .38, yc - r * .42, r * .08, x, yc, r);
  if (heavy) { g.addColorStop(0, '#9AA0B8'); g.addColorStop(.45, '#3A3F55'); g.addColorStop(1, '#0B0B14'); }
  else { g.addColorStop(0, '#FFFFFF'); g.addColorStop(.5, '#DCE2FF'); g.addColorStop(1, '#8F9CE0'); }
  X.fillStyle = g; X.beginPath(); X.arc(x, yc, r, 0, TAU); X.fill();
  ring(x, yc, r, heavy ? C.ink : C.blue, 1.4, a * .8);
  txt(heavy ? '5 kg' : '1 kg', x, yc + 7, { size: 19, weight: 600, col: heavy ? '#fff' : C.blue, align: 'center', a });
}
function hammer(x, yb, a = 1) {
  if (a <= .003) return; ga(a);
  const gh = X.createLinearGradient(x - 4, 0, x + 4, 0); gh.addColorStop(0, '#C9A57C'); gh.addColorStop(1, '#8A6440');
  X.fillStyle = gh; X.beginPath(); X.roundRect(x - 4, yb - 74, 8, 56, 3); X.fill();
  const gs = X.createLinearGradient(0, yb - 22, 0, yb); gs.addColorStop(0, '#A9AFC4'); gs.addColorStop(1, '#3A3F55');
  X.fillStyle = gs; X.beginPath(); X.roundRect(x - 25, yb - 22, 50, 22, 4); X.fill();
}
function feather(x, yb, a = 1) {
  if (a <= .003) return;
  const L = 82, top = yb - L;
  for (let i = 0; i <= 22; i++) {
    const u = i / 22, y = yb - 10 - u * (L - 14), w = 20 * Math.sin(Math.PI * Math.pow(u, .8)) * (1 - .25 * u);
    seg(x, y, x - w, y - 9, C.violet, 1.1, .55 * a); seg(x, y, x + w, y - 9, C.violet, 1.1, .55 * a);
  }
  seg(x, yb + 2, x, top, C.violet, 1.8, a);
}
/* a vacuum chamber (glass cylinder) drawn in perspective, with a height ruler */
function chamber(t, o) {
  const { cx, top, floor, rx, ppm } = o, ry = rx * .16, b = o.build ?? 1, y0b = floor - o.H * ppm;
  const Tf = fallT(o.H, o.g), tau = clamp((t - o.rel) / o.slow, 0, Tf), d = .5 * o.g * tau * tau;
  if (o.glass !== false) {
    ga(b); const gr = X.createLinearGradient(cx - rx, 0, cx + rx, 0);
    gr.addColorStop(0, rgba(C.blue, .07)); gr.addColorStop(.22, rgba(C.blue, .015)); gr.addColorStop(.78, rgba(C.blue, .015)); gr.addColorStop(1, rgba(C.blue, .07));
    X.fillStyle = gr; X.fillRect(cx - rx, top, 2 * rx, floor - top);
    ellFill(cx, floor, rx, ry, '#EEF0F6', b);
    ell(cx, floor, rx, ry, Math.PI, TAU, C.ink, 1.2, .25 * b);
    ell(cx, floor, rx, ry, 0, Math.PI, C.ink, 1.6, .6 * b);
    seg(cx - rx, top, cx - rx, floor, C.ink, 1.5, .5, b); seg(cx + rx, top, cx + rx, floor, C.ink, 1.5, .5, b);
    ell(cx, top, rx, ry, 0, TAU, C.ink, 1.5, .5 * b);
    seg(cx - rx + 16, top + 26, cx - rx + 16, floor - 30, C.blue, 5, .07 * b);
    seg(cx + rx - 26, top + 40, cx + rx - 26, top + 140, C.blue, 3, .06 * b);
  } else { // open ground (the Moon)
    ellFill(cx, floor, rx, ry, '#F1F2F6', b); ell(cx, floor, rx, ry, 0, TAU, C.ink, 1.4, .45 * b);
    const r = rng(5); for (let i = 0; i < 40; i++) { const u = r() * TAU, s = Math.sqrt(r()); dot(cx + Math.cos(u) * rx * .95 * s, floor + Math.sin(u) * ry * .9 * s, .9 + r(), C.mid, .7 * b); }
  }
  // ruler: ticks every 0.1 m, labels every 0.5 m
  const rx0 = cx - rx - 32;
  seg(rx0, y0b, rx0, floor, C.ink, 1.4, .6, b);
  const n = Math.round(o.H * 10);
  for (let i = 0; i <= n; i++) {
    const y = floor - i * .1 * ppm, major = i % 5 === 0, e = eo(ramp(b, i / n * .7, i / n * .7 + .3));
    seg(rx0 - (major ? 12 : 6), y, rx0, y, C.ink, 1.2, .55 * e);
    if (major && (n - i >= 2 || i === n)) txt((i / 10).toFixed(1) + (i === n ? ' m' : ''), rx0 - 18, y + 6, { fam: FM, size: 17, col: C.grey, align: 'right', a: e });
  }
  if (n % 5) txt(o.H.toFixed(1) + ' m', rx0 - 18, y0b + 6, { fam: FM, size: 17, col: C.grey, align: 'right', a: b });
  // holders release at t = rel
  const rel = eio(ramp(t, o.rel - .1, o.rel + .12));
  for (const [ox, kind] of o.objs) {
    const h = kind[0] === 's' ? 2 * o.r : kind === 'hammer' ? 74 : 82, hy = y0b - h;
    if (o.glass !== false) seg(cx + ox, top, cx + ox, hy - 12, C.mid, 1.5, b);
    rbox(cx + ox - 16, hy - 12, 32, 10, 3, { fill: mix(C.violet, C.mid, rel), a: b });
    const sp = ramp(t, o.rel - .02, o.rel + .4); if (sp > 0 && sp < 1) ring(cx + ox, hy - 7, 8 + 26 * sp, C.violet, 1.5, 1 - sp);
  }
  // stroboscopic trail: equal time steps → growing spacing (constant acceleration)
  if (t > o.rel) for (let k = 1; k < 8; k++) {
    const tk = Tf * k / 8; if (tk > tau) break; const gy = y0b + .5 * o.g * tk * tk * ppm;
    for (const [ox, kind] of o.objs) {
      if (kind[0] === 's') ring(cx + ox, gy - o.r, o.r, kind === 's5' ? C.ink : C.blue, 1.2, .22 * b);
      else if (kind === 'hammer') rbox(cx + ox - 25, gy - 22, 50, 22, 4, { stroke: C.ink, lw: 1.2, a: .2 * b });
      else seg(cx + ox, gy, cx + ox, gy - 82, C.violet, 1.4, .25 * b);
    }
  }
  for (const [ox, kind] of o.objs) {
    const yb = y0b + d * ppm;
    if (kind[0] === 's') sphere(cx + ox, yb - o.r, o.r, kind === 's5', b); else if (kind === 'hammer') hammer(cx + ox, yb, b); else feather(cx + ox, yb, b);
  }
  // impact
  const land = o.rel + Tf * o.slow, im = ramp(t, land, land + .7);
  if (im > 0 && im < 1) for (const [ox] of o.objs) { ell(cx + ox, floor, 10 + 60 * eo(im), (10 + 60 * eo(im)) * .2, 0, TAU, C.blue, 1.6, 1 - im); }
  if (o.label) txt(o.label, cx, floor + ry + 36, { fam: FM, size: 17, col: C.grey, ls: 1.5, align: 'center', a: b });
  return { tau, Tf, y0b, d, landed: t >= land };
}
/* height–time chart, linked to the chamber (same metres-per-pixel and floor line) */
function hChart(t, o) {
  const { x0, y0, ppm, pps, H, g } = o, b = o.build ?? 1, Tf = fallT(H, g), tau = clamp((t - o.rel) / o.slow, 0, Tf);
  const X1 = x0 + .7 * pps, Y1 = y0 - H * ppm - 26;
  seg(x0, y0, X1, y0, C.ink, 1.5, .7, b); seg(x0, y0, x0, Y1, C.ink, 1.5, .7, b);
  arrowHead(X1 + 4, y0, 0, 8, C.ink, .7 * ramp(b, .9, 1)); arrowHead(x0, Y1 - 4, -Math.PI / 2, 8, C.ink, .7 * ramp(b, .9, 1));
  for (let i = 0; i <= 7; i++) { const x = x0 + i * .1 * pps, e = ramp(b, .3 + i * .07, .5 + i * .07); seg(x, y0, x, y0 + 7, C.ink, 1.2, .5 * e); if (i % 2 === 0) txt((i / 10).toFixed(1), x, y0 + 32, { fam: FM, size: 16, col: C.grey, align: 'center', a: e }); }
  for (let i = 1; i <= 4; i++) { const y = y0 - i * .5 * ppm, e = ramp(b, .3 + i * .1, .5 + i * .1); seg(x0 - 7, y, x0, y, C.ink, 1.2, .5 * e); seg(x0 + 1, y, X1, y, C.hair, 1, .8 * e); txt((i * .5).toFixed(1), x0 - 14, y + 6, { fam: FM, size: 16, col: C.grey, align: 'right', a: e }); }
  txt('time (s)', X1, y0 + 58, { fam: FM, size: 16, col: C.grey, align: 'right', a: b });
  txt('height (m)', x0, Y1 - 16, { fam: FM, size: 16, col: C.grey, a: b });
  if (t > o.rel) {
    const pts = []; for (let i = 0; i <= 60; i++) { const tt = tau * i / 60; pts.push([x0 + tt * pps, y0 - (H - .5 * g * tt * tt) * ppm]); }
    poly(pts, C.blue, 3.2, .95); poly(pts, C.ink, 1.8, .9, [9, 8]);
    const [ex, ey] = pts[pts.length - 1]; dot(ex, ey, 6, C.blue); ring(ex, ey, 11, C.ink, 1.4, .8);
    if (o.link) { seg(o.link, ey, x0 - 50, ey, C.blue, 1.2, .35, 1, [3, 5]); seg(x0 + 4, ey, ex - 14, ey, C.blue, 1.2, .35, 1, [3, 5]); }
  }
  const land = o.rel + Tf * o.slow, la = eo(ramp(t, land, land + .5));
  if (la > 0) { const x = x0 + Tf * pps; seg(x, y0 - H * ppm, x, y0, C.blue, 1.3, .6 * la, 1, [4, 5]); txt(`${Tf.toFixed(2)} s — both`, x - 12, y0 - H * ppm + 10, { fam: FM, size: 18, weight: 500, col: C.blue, align: 'right', a: la }); }
  return { tau, v: g * tau };
}
/* stacked answer options with radio marks */
function options(t, x, y, labels, o) {
  const lh = o.lh || 66;
  labels.forEach((lb, i) => {
    const yy = y + i * lh, e = eo(ramp(t, o.t0 + i * .1, o.t0 + .45 + i * .1)); if (e <= 0) return;
    const sel = i === o.sel ? eo(ramp(t, o.tap, o.tap + .2)) : 0, res = eo(ramp(t, o.res, o.res + .3)), right = i === o.correct;
    layer(e, () => {
      seg(x, yy + 26, x + (o.w || 480), yy + 26, C.hair, 1.2, 1, e);
      const rx = x + 14, ry = yy - 9;
      if (res > 0 && right) { dot(rx, ry, 13, C.blue, res); check(rx, ry, 6.5, '#fff', 2.4, res, res); }
      else if (res > 0 && sel > 0) { ring(rx, ry, 13, C.violet, 2, 1); cross(rx, ry, 5.5 * res, C.violet, 2.4, res); }
      else { ring(rx, ry, 13, sel > 0 ? C.violet : C.mid, 2, 1); dot(rx, ry, 6.5 * sel, C.violet); }
      const col = res > 0 && right ? mix(C.ink, C.blue, res) : sel > 0 ? C.violet : C.ink;
      txt(lb, x + 44, yy, { size: o.size || 27, weight: 500, col });
      if (sel > 0) txt('your prediction', x + (o.w || 480), yy, { fam: FM, size: 15, col: C.violet, align: 'right', ls: 1, a: sel });
      if (i === o.sel) { const tp = ramp(t, o.tap - .25, o.tap + .5); if (tp > 0 && tp < 1) ring(rx, ry, 13 + 26 * tp, C.violet, 1.6, 1 - tp); }
    });
  });
}

/* ==================================================== scene 2: the test */
function scene2(t) {
  if (t < 9.9 || t > 22.2) return;
  const A = Math.min(eo(ramp(t, T.sim2 - .3, T.sim2 + .4)), 1 - eio(ramp(t, T.reveal, T.reveal + .45)));
  const b = eio(ramp(t, T.sim2 - .2, T.sim2 + 1.1));
  if (A > .003) layer(A, () => {
    panelHead('PREDICTION', ...COL1, 1);
    panelHead('SIMULATION', ...COL2, 1);
    panelHead('HEIGHT OVER TIME', ...COL3, 1, { s: 'slow motion ×3', a: eo(ramp(t, T.rel2 - .4, T.rel2)) });
    const qa = eo(ramp(t, T.ask2 - .1, T.ask2 + .4));
    txt('Which sphere reaches', 120, 412, { size: 34, weight: 600, col: C.ink, a: qa });
    txt('the ground first?', 120, 456, { size: 34, weight: 600, col: C.ink, a: qa });
    txt('Same size. Different mass. No air.', 120, 502, { size: 24, col: C.grey, a: eo(ramp(t, T.ask2 + .2, T.ask2 + .6)) });
    options(t, 120, 580, ['The 1 kg sphere', 'The 5 kg sphere', 'Both at the same time'], { t0: T.ask2 + .35, sel: 1, tap: T.tap2, res: T.land2 + .05, correct: 2 });
    const ra = eo(ramp(t, T.land2 + .1, T.land2 + .5));
    txt('Both land together.', 120, 820, { size: 30, weight: 600, col: C.blue, a: ra });
    txt('In a vacuum, mass doesn’t change how fast things fall.', 120, 858, { size: 22, col: C.grey, a: ra });
    const r = chamber(t, { cx: 900, top: 392, floor: 880, rx: 132, ppm: 190, H: 2.0, g: G_EARTH, slow: 3, rel: T.rel2, r: 30, build: b,
      objs: [[-56, 's1'], [56, 's5']], label: 'VACUUM CHAMBER · NO AIR' });
    const c = hChart(t, { x0: 1250, y0: 880, ppm: 190, pps: 740, H: 2.0, g: G_EARTH, slow: 3, rel: T.rel2, build: eio(ramp(t, T.sim2 + .1, T.sim2 + 1.3)), link: 900 + 56 + 36 });
    const ro = eo(ramp(t, T.rel2 - .4, T.rel2));
    txt(`t = ${c.tau.toFixed(2)} s`, 1250, 412, { fam: FM, size: 26, weight: 500, col: C.ink, a: ro });
    txt(`v = ${c.v.toFixed(2)} m/s`, 1500, 412, { fam: FM, size: 26, weight: 500, col: C.ink, a: ro });
    txt('identical for both', 1500, 440, { fam: FM, size: 16, col: C.grey, a: ro });
    seg(1610, 480, 1650, 480, C.blue, 3.2, ro); txt('1 kg', 1660, 486, { fam: FM, size: 17, col: C.ink, a: ro });
    seg(1712, 480, 1752, 480, C.ink, 1.8, ro, 1, [9, 8]); txt('5 kg', 1762, 486, { fam: FM, size: 17, col: C.ink, a: ro });
  });
  // back to the network: what was actually there
  const R = Math.min(eo(ramp(t, T.reveal + .5, T.reveal + 1.1)), 1 - eio(ramp(t, 21.15, 21.75)));
  if (R > .003) layer(R, () => {
    panelHead('BENEATH THE SURFACE', ...COL1, 1);
    panelHead('YOUR UNDERSTANDING', COL2[0], COL3[1], 1, { s: 'missing connections', col: C.violet, a: eo(ramp(t, T.scan0 + .8, T.scan0 + 1.3)) });
    txt('It felt complete.', 120, 412, { size: 34, weight: 600, col: C.ink });
    const e2 = eo(ramp(t, T.scan0 + .6, T.scan0 + 1.1));
    txt('Two links were never formed.', 120, 456, { size: 34, weight: 600, col: C.violet, a: e2 });
    const lg = eo(ramp(t, T.scan0 + .9, T.scan0 + 1.4));
    seg(122, 540, 182, 540, C.violet, 3, lg); dot(122, 540, 6, C.violet, lg); dot(182, 540, 6, C.violet, lg);
    txt('a link you can actually use', 206, 547, { size: 24, col: C.ink, a: lg });
    seg(122, 600, 140, 600, C.violet, 2.4, .7 * lg, 1, [6, 6]); seg(164, 600, 182, 600, C.violet, 2.4, .7 * lg, 1, [6, 6]);
    ring(152, 600, 11, C.violet, 1.8, lg, [3, 3]); txt('?', 152, 606, { size: 16, weight: 600, col: C.violet, align: 'center', a: lg });
    txt('a link that only seemed present', 206, 607, { size: 24, col: C.ink, a: lg });
    const ma = eo(ramp(t, T.scan0 + 1.3, T.scan0 + 1.8));
    txt('WORKING ASSUMPTION', 120, 710, { fam: FM, size: 17, weight: 500, col: C.grey, ls: 2.5, a: ma });
    txt('heavier → more force → falls faster', 120, 752, { size: 28, weight: 500, col: C.violet, a: ma });
  });
}

/* ========================================== scene 3: the cognitive gap */
const S3 = (() => {
  const P = mkCluster(7, 22, 1), E = knn(P, 2);
  [[0, 11], [3, 15], [5, 18], [2, 13], [8, 20]].forEach(([a, b]) => { if (!E.some(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a))) E.push([a, b]); });
  const N = mkCluster(31, 6, .3);                                              // a new situation (application)
  let near = 0; P.forEach((p, i) => { if (p[0] + .6 * p[1] > P[near][0] + .6 * P[near][1]) near = i; });
  return { P, E, N, NE: knn(N, 2), near };
})();
const COLS3 = [
  { name: 'RECOGNITION', desc: 'Identifying familiar information', test: 'Recognizes the explanation', ok: true },
  { name: 'COMPREHENSION', desc: 'Understanding underlying relationships', test: 'Can’t yet reconstruct the reasoning', ok: false },
  { name: 'APPLICATION', desc: 'Transferring knowledge to a new situation', test: 'Can’t yet apply it to a new case', ok: false },
];
function structure(t, i, cx, cy, R, tau, veil) {
  const ay = t * .2 + .6, ax = .32, rv = v => rot3(v, ay, ax);
  const P = S3.P.map(v => prj(rv(v), cx, cy, R)), fr = q => .5 - q[3] / 2;
  layer(1 - .78 * veil, () => {
    if (i > 0) S3.E.forEach(([a, b], k) => {
      const p = eio(ramp(tau, .3 + k * .045, .75 + k * .045)), A = P[a], B = P[b], f = (fr(A) + fr(B)) / 2;
      seg(A[0], A[1], B[0], B[1], C.violet, 1 + 1.6 * f, .3 + .6 * f, p);
    });
    if (i > 0 && tau > 1.4) { // signals travel through the relationships
      const chain = [0, 9, 3, 12, 5, 14, 2, 10].filter(k => k < P.length);
      for (let j = 0; j < 4; j++) { const a = S3.E[(j * 5 + Math.floor(t * 1.3)) % S3.E.length], u = (t * 1.3) % 1; const A = P[a[0]], B = P[a[1]]; dot(lerp(A[0], B[0], u), lerp(A[1], B[1], u), 3.5, C.blue, Math.sin(Math.PI * u) * ramp(tau, 1.4, 1.9)); }
    }
    P.forEach((q, k) => {
      const e = eo5(ramp(tau, .05 + k * .04, .35 + k * .04)), f = fr(q);
      if (i === 0) { const ph = ((t * .7 + hash(k, 2)) % 1); ring(q[0], q[1], (8 + 16 * ph) * q[2], C.violet, 1.2, (1 - ph) * .5 * e * (.4 + .6 * f)); }
      halo(q[0], q[1], 18 * q[2], C.violet, .5 * e * f);
      dot(q[0], q[1], (3.2 + 3.6 * f) * e, C.violet, .45 + .55 * f);
    });
    if (i === 2) layer(1 - veil, () => { // the structure reaches a new situation
      const ne = eo(ramp(tau, 1.5, 2.0)), br = eio(ramp(tau, 1.9, 2.6));
      const ncx = cx + 182, ncy = cy + 96, NP = S3.N.map(v => prj(rot3(v, t * .5, .3), ncx, ncy, R)), A = P[S3.near], B = NP[0];
      S3.NE.forEach(([a, b]) => seg(NP[a][0], NP[a][1], NP[b][0], NP[b][1], C.blue, 1.6, .7 * ne));
      NP.forEach(q => { halo(q[0], q[1], 16, C.blue, .6 * ne); dot(q[0], q[1], 4.5 * ne, C.blue); });
      if (br > 0) { const Pb = mkPath(curve(A[0], A[1], B[0], B[1], .2, 20)); poly(pSub(Pb, 0, br, 20), C.blue, 2.2, .9, [5, 5]); if (br >= 1) flow(Pb, t, { t0: T.col[2] + 2.6, t1: 40, rate: 2.2, dur: .8, col: C.blue, r: 3.2, seed: 4 }); }
      txt('new situation', ncx, ncy + 70, { fam: FM, size: 16, col: C.blue, align: 'center', a: ne });
    });
  });
  if (veil > 0) layer(veil, () => { // a fluent explanation: the same smooth, complete-looking surface over each
    const GV = GEO.V.map(v => prj(rot3(v, t * .2 + .6, .32), cx, cy, R * 1.12));
    halo(cx, cy, R * 1.35, C.blue, .55);
    GEO.E.forEach(([a, b]) => { const A = GV[a], B = GV[b], f = .5 - (A[3] + B[3]) / 4; seg(A[0], A[1], B[0], B[1], C.blue, .8 + 1.2 * f, .12 + .5 * f); });
    GV.forEach(q => dot(q[0], q[1], 1.2 + 2.2 * (.5 - q[3] / 2), C.blue, .4 + .5 * (.5 - q[3] / 2)));
  });
}
function scene3(t) {
  if (t < 21.6 || t > 34.9) return;
  const A = Math.min(eo(ramp(t, 21.9, 22.5)), 1 - eio(ramp(t, 34.15, 34.75)));
  const veil = eio(ramp(t, T.veil, T.veil + 1.4)) * (1 - .45 * eio(ramp(t, T.notice, T.notice + .5)));
  const xs = [400, 960, 1520], cy = 578;
  layer(A, () => {
    COLS3.forEach((cd, i) => {
      const t0 = T.col[i], e = eo(ramp(t, t0 - .2, t0 + .5)); if (e <= 0) return;
      structure(t, i, xs[i], cy + (1 - e) * 16, 150, t - t0 + .2, veil);
      layer(e, () => {
        txt(`0${i + 1}  ${cd.name}`, xs[i], 806, { fam: FM, size: 22, weight: 500, col: C.blue, ls: 3, align: 'center' });
        txt(cd.desc, xs[i], 848, { size: 26, col: C.ink, align: 'center' });
      });
      if (i < 2) { const ae = eio(ramp(t, T.col[i + 1] - .3, T.col[i + 1] + .3)); seg(xs[i] + 200, cy, xs[i] + 360, cy, C.ink, 1.4, .45, ae); if (ae > .95) arrowHead(xs[i] + 366, cy, 0, 9, C.ink, .45); }
    });
    const me = eo(ramp(t, T.marks - .2, T.marks + .3));
    txt('IN OUR EXAMPLE, AFTER READING THE EXPLANATION', 960, 900, { fam: FM, size: 16, col: C.grey, ls: 2.5, align: 'center', a: me });
    COLS3.forEach((cd, i) => {
      const e = eo(ramp(t, T.marks + i * .28, T.marks + .4 + i * .28)); if (e <= 0) return;
      const w = tw(cd.test, 23, 500), x0 = xs[i] - (w + 36) / 2, y = 940;
      if (cd.ok) { dot(x0 + 11, y - 8, 12, C.blue, e); check(x0 + 11, y - 8, 6, '#fff', 2.2, e, e); }
      else { ring(x0 + 11, y - 8, 12, C.violet, 1.8, e); cross(x0 + 11, y - 8, 5, C.violet, 2.2, e); }
      txt(cd.test, x0 + 36, y, { size: 23, weight: 500, col: cd.ok ? C.blue : C.violet, a: e });
    });
    if (veil > 0) layer(veil, () => {
      seg(220, 360, 1700, 360, C.blue, 1.4, .7); seg(220, 360, 220, 376, C.blue, 1.4, .7); seg(1700, 360, 1700, 376, C.blue, 1.4, .7);
      const w = tw('FLUENT EXPLANATION', 18, 500, FM, 3) + 36;
      rbox(960 - w / 2, 346, w, 28, 14, { fill: '#fff' });
      txt('FLUENT EXPLANATION', 960, 367, { fam: FM, size: 18, weight: 500, col: C.blue, ls: 3, align: 'center' });
    });
  });
}

/* ============================================= scene 4: a different interaction */
const STEPS = [
  { k: 'PREDICT', ai: 'What do you predict will happen?', you: '“The 5 kg sphere lands first.”' },
  { k: 'SIMULATE', ai: 'Let’s test it in a vacuum.', res: 'Both land together.' },
  { k: 'DIAGNOSE', ai: 'You assumed: more force → faster fall.', tag: 'Misconception identified' },
  { k: 'EXPLAIN', ai: '5× the mass: 5× the pull, 5× the inertia.', res: 'a = F / m = g, for both' },
  { k: 'NEW CASE', ai: 'A hammer and a feather on the Moon?', you: '“They land together.”' },
];
function stepTimes() { return [[T.s4, T.s4 + .15, T.tap4a], [T.rel4a - .1, T.rel4a, T.land4a + .05], [T.diag, T.diag + .1, T.diag + .8], [T.explain, T.explain + .1, T.explain + 1.6], [T.case0, T.case0 + .15, T.tap4b]]; }
function scene4(t) {
  if (t < 34.2 || t > 49.3) return;
  const A = Math.min(eo(ramp(t, 34.4, 35.0)), 1 - eio(ramp(t, 48.45, 48.95)));
  const ST = stepTimes(); let cur = -1; ST.forEach((s, i) => { if (t >= s[0]) cur = i; });
  layer(A, () => {
    panelHead('INTERACTION', ...COL1, 1);
    const simStatus = t < T.explain ? 'slow motion ×2' : t < T.case0 ? 'free-body diagram' : 'real time';
    panelHead('SIMULATION', ...COL2, 1, { s: simStatus });
    const net = t < T.explain ? 'missing connections' : t < T.land4 + .7 ? 'reorganizing…' : 'applied to a new case ✓';
    panelHead('YOUR UNDERSTANDING', ...COL3, 1, { s: net, col: t < T.explain ? C.violet : t < T.land4 + .7 ? C.grey : C.blue });
    // the stepper
    const y0 = 400, lh = 108;
    seg(127, y0 - 7, 127, y0 - 7 + 4 * lh, C.hair, 2);
    if (cur >= 0) seg(127, y0 - 7, 127, y0 - 7 + lh * (cur + (cur < 4 ? 0 : 0)), C.blue, 2, 1, 1);
    STEPS.forEach((s, i) => {
      const [ta, tb, tc] = ST[i], on = i === cur, done = i < cur, act = eo(ramp(t, ta, ta + .3)), y = y0 + i * lh;
      dot(127, y - 7, on ? 8 : 6, on || done ? C.blue : '#fff'); ring(127, y - 7, on ? 8 : 6, on || done ? C.blue : C.mid, 2);
      if (on) ring(127, y - 7, 14, C.blue, 1.2, .35);
      txt(`0${i + 1}  ${s.k}`, 156, y, { fam: FM, size: 19, weight: 500, ls: 2, col: on ? C.blue : done ? C.ink : C.grey });
      const ea = eo(ramp(t, tb, tb + .35));
      if (ea > 0) txt(s.ai, 156, y + 36, { size: 23, col: on ? C.ink : C.grey, a: ea });
      const e2 = eo(ramp(t, tc, tc + .3));
      if (e2 > 0) {
        if (s.you) txt(s.you, 156, y + 68, { size: 23, weight: 500, col: C.violet, a: e2 });
        if (s.res) txt(s.res, 156, y + 68, { size: 23, weight: 600, col: C.blue, a: e2 });
        if (s.tag) pill(s.tag.toUpperCase(), 156, y + 62, { col: C.violet, fill: '#F4EEFF', fa: 1, size: 14, a: e2 });
      }
      if (i === 0) { const r1 = eo(ramp(t, T.land4a, T.land4a + .3)); if (r1 > 0) cross(560, y + 61, 6, C.violet, 2.2, r1); }
      if (i === 4) { const ok = eo(ramp(t, T.land4 + .05, T.land4 + .4)); if (ok > 0) { dot(566, y + 60, 12, C.blue, ok); check(566, y + 60, 6, '#fff', 2.2, ok, ok); txt('correct, without hints', 540, y + 96, { fam: FM, size: 15, col: C.blue, align: 'right', a: ok }); } }
    });
    // the simulation column
    const ch1 = 1 - eio(ramp(t, T.explain - .15, T.explain + .3)), pr = inout(t, T.explain + .1, T.case0 + .05, .45, .4), ch2 = eo(ramp(t, T.case0 + .1, T.case0 + .6));
    if (ch1 > .003) layer(ch1, () => chamber(t, { cx: 900, top: 392, floor: 880, rx: 118, ppm: 180, H: 2.0, g: G_EARTH, slow: 2, rel: T.rel4a, r: 27,
      build: eio(ramp(t, 34.5, 35.4)), objs: [[-50, 's1'], [50, 's5']], label: 'VACUUM · NO AIR' }));
    if (pr > .003) layer(pr, () => fbd(t, t - T.explain));
    if (ch2 > .003) layer(ch2, () => {
      const r = chamber(t, { cx: 900, top: 392, floor: 880, rx: 170, ppm: 240, H: 1.6, g: G_MOON, slow: 1, rel: T.rel4b, glass: false,
        build: eio(ramp(t, T.case0 + .1, T.case0 + .9)), objs: [[-80, 'hammer'], [40, 'feather']], label: 'MOON · NO ATMOSPHERE · g = 1.62 m/s²' });
      txt(`t = ${r.tau.toFixed(2)} s`, 1120, 412, { fam: FM, size: 24, weight: 500, col: C.ink, align: 'right', a: eo(ramp(t, T.rel4b - .3, T.rel4b)) });
    });
  });
}
/* free-body diagram: gravity's pull grows with mass, and so does inertia → equal acceleration */
function fbd(t, tau) {
  const S = [[800, 1, 's1'], [1000, 5, 's5']], cy = 470, r = 34;
  S.forEach(([x, m, kind], i) => {
    sphere(x, cy, r, kind === 's5', 1);
    const f = eio(ramp(tau, .3 + i * .15, .9 + i * .15)), L = 34 * m * f;
    if (L > 2) { seg(x, cy + r + 6, x, cy + r + 6 + L, C.violet, 4); if (f > .9) arrowHead(x, cy + r + 10 + L, Math.PI / 2, 11, C.violet); }
    txt(`F = ${(m * G_EARTH).toFixed(m === 1 ? 1 : 0)} N`, x - 14, cy + r + 6 + Math.max(L, 24) * .6 + 7, { fam: FM, size: 19, weight: 500, col: C.violet, align: 'right', a: f });
    const ac = eio(ramp(tau, 1.0, 1.5)), ax_ = x + r + 24;
    seg(ax_, cy - 30, ax_, cy - 30 + 74 * ac, C.blue, 4, ac > 0 ? 1 : 0); if (ac > .9) arrowHead(ax_, cy + 48, Math.PI / 2, 10, C.blue);
    txt('a', ax_ + 14, cy + 12, { fam: FM, size: 21, weight: 500, col: C.blue, a: ac });
  });
  const e1 = eo(ramp(tau, 1.3, 1.7)), e2 = eo(ramp(tau, 1.7, 2.1));
  txt('a = F ÷ m', 900, 790, { size: 30, weight: 600, col: C.ink, align: 'center', a: e1 });
  txt('9.8 ÷ 1  =  49 ÷ 5  =  9.8 m/s²', 900, 834, { fam: FM, size: 22, weight: 500, col: C.blue, align: 'center', a: e2 });
  seg(744, 902, 774, 902, C.violet, 4, e1); txt('gravity', 782, 908, { fam: FM, size: 15, col: C.grey, a: e1 });
  seg(900, 902, 930, 902, C.blue, 4, e1); txt('acceleration', 938, 908, { fam: FM, size: 15, col: C.grey, a: e1 });
}

/* ========================================= scene 5: the research question */
const S5 = (() => {
  const inner = mkCluster(21, 14, .52), IE = knn(inner, 2);
  const groupA = inner.map(p => p[0] < 0);
  const IEa = IE.filter(([a, b]) => groupA[a] === groupA[b]);                       // the "looks complete" one: two isolated groups
  const spokes = inner.map((p, i) => { let best = 0, bd = 9; GEO.V.forEach((v, j) => { const d = Math.hypot(p[0] - v[0], p[1] - v[1], p[2] - v[2]); if (d < bd) { bd = d; best = j; } }); return [i, best]; }).filter((_, i) => i % 2 === 0);
  return { inner, IE, IEa, spokes };
})();
function net5(t, cx, cy, R, coherent, a, scan) {
  if (a <= .003 || R < 2) return;
  const ay = t * .18 + .3, ax = .3, rv = v => rot3(v, ay, ax);
  const SH = GEO.V.map(v => prj(rv(v), cx, cy, R)), IN = S5.inner.map(v => prj(rv(v), cx, cy, R)), fr = q => .5 - q[3] / 2;
  layer(a, () => {
    if (!coherent) halo(cx, cy, R * 1.25, C.blue, .45 * (1 - .6 * scan));
    GEO.E.forEach(([i, j]) => { const A = SH[i], B = SH[j], f = (fr(A) + fr(B)) / 2; seg(A[0], A[1], B[0], B[1], coherent ? C.violet : C.blue, .8 + 1.3 * f, .12 + .5 * f); });
    SH.forEach(q => dot(q[0], q[1], (1.2 + 2.4 * fr(q)) * R / 200, coherent ? C.violet : C.blue, .4 + .6 * fr(q)));
    const ia = coherent ? 1 : .22 + .78 * scan;     // the inside of the "complete" one is hidden until checked
    layer(ia, () => {
      (coherent ? S5.IE : S5.IEa).forEach(([i, j]) => { const A = IN[i], B = IN[j]; seg(A[0], A[1], B[0], B[1], C.violet, 2, .85); });
      S5.spokes.forEach(([i, j]) => {
        const A = IN[i], B = SH[j];
        if (coherent) seg(A[0], A[1], B[0], B[1], C.violet, 1.6, .6);
        else { seg(A[0], A[1], lerp(A[0], B[0], .3), lerp(A[1], B[1], .3), C.violet, 1.6, .7, 1, [4, 4]); seg(B[0], B[1], lerp(B[0], A[0], .3), lerp(B[1], A[1], .3), C.violet, 1.6, .7, 1, [4, 4]); }
      });
      IN.forEach(q => { halo(q[0], q[1], 16 * R / 200, C.violet, .5); dot(q[0], q[1], 4.6 * R / 200, C.violet); });
    });
    if (coherent) S5.spokes.forEach(([i, j], k) => { const A = IN[i], B = SH[j], u = (t * .55 + k * .23) % 1; dot(lerp(B[0], A[0], u), lerp(B[1], A[1], u), 3.4 * R / 200, C.blue, Math.sin(Math.PI * u)); });
    if (coherent) S5.IE.forEach(([i, j], k) => { if (k % 3) return; const A = IN[i], B = IN[j], u = (t * .8 + k * .31) % 1; dot(lerp(A[0], B[0], u), lerp(A[1], B[1], u), 3 * R / 200, C.blue, Math.sin(Math.PI * u)); });
    if (!coherent && scan > .5) S5.spokes.slice(0, 3).forEach(([i, j]) => { const A = IN[i], B = SH[j], x = lerp(A[0], B[0], .5), y = lerp(A[1], B[1], .5); dot(x, y, 10, '#fff', ramp(scan, .5, 1)); ring(x, y, 10, C.violet, 1.6, ramp(scan, .5, 1), [3, 3]); txt('?', x, y + 6, { size: 14, weight: 600, col: C.violet, align: 'center', a: ramp(scan, .5, 1) }); });
  });
}
function scene5(t) {
  if (t < 48.8) return;
  const scan = eio(ramp(t, T.verify - .1, T.verify + 1.0));
  const conv = eio(ramp(t, 56.9, 58.0)), na = 1 - ramp(conv, .65, 1);
  const L = { x: lerp(640, 884, conv), y: lerp(640, 600, conv) }, Rr = { x: lerp(1280, 1036, conv), y: lerp(640, 600, conv) }, R = lerp(200, 18, conv);
  net5(t, L.x, L.y, R, false, eo(ramp(t, 49.2, 50.1)) * na, scan);
  net5(t, Rr.x, Rr.y, R, true, eo(ramp(t, 49.6, 50.5)) * na, 0);
  if (scan > 0 && scan < 1) { const x = 640 - 240 + 480 * scan; seg(x, 410, x, 870, C.blue, 1.6, .8 * Math.sin(scan * Math.PI)); ga(.4 * Math.sin(scan * Math.PI)); const g = X.createLinearGradient(x - 80, 0, x, 0); g.addColorStop(0, rgba(C.blue, 0)); g.addColorStop(1, rgba(C.blue, .12)); X.fillStyle = g; X.fillRect(x - 80, 410, 80, 460); }
  const la = eo(ramp(t, T.explore - .3, T.explore + .3)) * (1 - eio(ramp(t, 56.5, 57.1)));
  txt('LOOKS COMPLETE', 640, 900, { fam: FM, size: 22, weight: 500, col: C.ink, ls: 3, align: 'center', a: la });
  txt('COHERENT', 1280, 900, { fam: FM, size: 22, weight: 500, col: C.ink, ls: 3, align: 'center', a: la });
  txt('gaps inside', 640, 940, { size: 25, col: C.violet, align: 'center', a: la * scan });
  txt('connected pathways', 1280, 940, { size: 25, col: C.grey, align: 'center', a: la });
  for (const q of QWORDS) { const e = eo(ramp(t, q.t, q.t + .5)); if (e > 0) txt(q.w, q.x, q.y + (1 - e) * 16, { fam: FD, size: 64, weight: 600, ls: -1, col: q.hi ? C.violet : C.ink, a: e }); }
  // the mark: two pillars joined by two signals
  const pl = eo(ramp(t, 57.55, 58.3));
  if (pl > 0) {
    const ph = 170 * pl, cy = 600;
    rbox(875, cy - ph / 2, 18, ph, 9, { fill: C.blue }); rbox(1027, cy - ph / 2, 18, ph, 9, { fill: C.violet });
    const g = eo(ramp(t, 57.8, 58.5));
    [[-10, C.blue], [10, C.violet]].forEach(([dy, col]) => { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([lerp(902, 1018, u), cy + dy + 11 * Math.sin(TAU * u - TAU * .32 * t)]); } poly(pts.slice(0, 1 + Math.round(40 * g)), col, 5, .95); });
  }
  const wm = eo(ramp(t, 58.0, 58.7)), tg = eo(ramp(t, 58.4, 59.1));
  txt('HUE LABS', 960, 800 + (1 - wm) * 12, { fam: FD, size: 84, weight: 600, ls: lerp(30, 18, wm), align: 'center', col: C.ink, a: wm });
  txt('Exploring Human–AI Resonance.', 960, 860 + (1 - tg) * 8, { size: 32, col: '#3A3D4A', align: 'center', a: tg });
}

/* ============================================================== subtitles */
function subtitles(t) {
  for (const s of SUBS) {
    if (t < s.s - .01 || t > s.e + .01) continue;
    const a = Math.min(eo(ramp(t, s.s, s.s + .14)), 1 - ramp(t, s.e - .12, s.e));
    txt(s.text, 960, 1018, { size: 32, weight: 500, col: C.ink, align: 'center', a: a * .85 });
  }
}

/* ================================================================== frame */
function draw(t) {
  X.setTransform(1, 0, 0, 1, 0, 0); LA = 1; X.globalAlpha = 1;
  X.fillStyle = '#FFFFFF'; X.fillRect(0, 0, W, H);
  header(t); titles(t);
  scene1(t); scene2(t); scene3(t); scene4(t); scene5(t);
  drawNet(t);
  subtitles(t);
}

window.ready = (async () => {
  await Promise.all(['600 80px "HL Display"', '500 80px "HL Display"', '400 30px "HL Sans"', '500 30px "HL Sans"',
    '600 30px "HL Sans"', '400 24px "HL Mono"', '500 24px "HL Mono"'].map(f => document.fonts.load(f)));
  init();
  return true;
})();
window.draw = draw;
/* event times for the sound design (tools/audio.py) */
window.cues = () => ({
  T,
  typing: [...Q1].map((c, i) => c === ' ' ? null : T.q0 + i * .015).filter(x => x !== null),
  answerWords: Array.from({ length: L1.N }, (_, k) => T.ans0 + (T.ans1 - T.ans0) * (k + .3) / L1.N),
  lit: NET_E.slice(0, 6).map((e, k) => T.lit0 + k * .3),
  question: QWORDS.map(q => q.t),
});
window.DUR = DUR;
