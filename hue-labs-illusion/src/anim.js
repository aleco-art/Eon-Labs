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
/* ======================================================================
   Visual system
   - One recurring diagram: a five-concept map. Its two paths from MASS to
     ACCELERATION (through FORCE and through INERTIA) are the physics; the
     missing lower path is the misconception.
   - Blue = lent by the explanation. Violet = the person's own understanding.
     Grey/ink = neutral.
   - One focal point at a time; things move only when their meaning changes.
   ====================================================================== */
const G_EARTH = 9.81, G_MOON = 1.62;
const T = {};
const ML = 160, MR = 1760;
const fallT = (Hm, g) => Math.sqrt(2 * Hm / g);
const fin = (t, t0, d = .45) => eo(ramp(t, t0, t0 + d));
const fout = (t, t1, d = .4) => 1 - eio(ramp(t, t1, t1 + d));
const win = (t, t0, t1, di = .45, dout = .4) => Math.min(fin(t, t0, di), fout(t, t1, dout));

function wrap(s, size, weight, fam, maxW) {
  setFont(size, weight, fam); X.letterSpacing = '0px'; const lines = []; let cur = '';
  for (const w of s.split(' ')) { const tr = cur ? cur + ' ' + w : w; if (X.measureText(tr).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tr; }
  if (cur) lines.push(cur); return lines;
}
function layoutWords(lines, x, y, lh, size, weight = 400, fam = FS) {
  setFont(size, weight, fam); X.letterSpacing = '0px'; const sp = X.measureText(' ').width, out = [];
  lines.forEach((ln, i) => { let xx = x; for (const w of ln.split(' ')) { const ww = X.measureText(w).width; out.push({ w, x: xx, y: y + i * lh, ww }); xx += ww + sp; } });
  return out;
}
function cross(x, y, s, col, lw, a = 1) { seg(x - s, y - s, x + s, y + s, col, lw, a); seg(x + s, y - s, x - s, y + s, col, lw, a); }
function label(s, x, y, a, o = {}) { txt(s, x, y, { fam: FM, size: o.size || 14, weight: 500, ls: o.ls ?? 3, col: o.col || C.grey, align: o.align || 'left', a }); }
function para(lines, x, y, lh, o, a) { lines.forEach((ln, i) => txt(ln, x, y + i * lh, { ...o, a })); }

/* ============================================================ concept map */
const MAP_N = [
  { label: 'GRAVITY', p: [0, -230], lp: 'above' },
  { label: 'FORCE', p: [0, -100], lp: 'ne' },
  { label: 'MASS', p: [-260, 0], lp: 'w' },
  { label: 'INERTIA', p: [0, 100], lp: 'below' },
  { label: 'ACCELERATION', p: [260, 0], lp: 'e' },
];
const MAP_E = [[0, 1], [2, 1], [1, 4], [2, 3], [3, 4]];   // G–F, M–F, F–A | M–I, I–A
const OWN = [0, 1, 2], GAP = [3, 4];
const CASE_P = [340, 110];
const GAPC = '#B9A6DE';                                    // a link that is not there                                 // "new case" node (scene 3)

function mapSt(o = {}) {
  return {
    a: 1, labels: 1, r: 9, hull: 0,
    n: MAP_N.map(() => ({ a: 1, fill: 1, v: 1, dim: 1, hi: 0, sc: 1 })),
    e: MAP_E.map(() => ({ own: 0, lent: 0, gap: 0, p: 1, dim: 1 })), ...o,
  };
}
function mapPts(cx, cy, s) { return MAP_N.map(n => [cx + n.p[0] * s, cy + n.p[1] * s]); }
function link(x1, y1, x2, y2, sh, E, a, lw = 3) {
  const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
  const ax = x1 + ux * sh, ay = y1 + uy * sh, bx = x2 - ux * sh, by = y2 - uy * sh, d = E.dim ?? 1;
  if (E.gap > 0) seg(ax, ay, bx, by, GAPC, 2, a * E.gap * d, 1, [5, 8]);
  if (E.lent > 0) seg(ax, ay, bx, by, C.blue, E.lw || lw, a * E.lent * d, E.p ?? 1);
  if (E.own > 0) seg(ax, ay, bx, by, C.violet, E.lw || lw, a * E.own * d, E.p ?? 1);
}
function node(x, y, r, N, a) {
  const na = a * (N.a ?? 1) * (N.dim ?? 1); if (na <= .003) return;
  const rr = r * (N.sc ?? 1), col = mix(C.blue, C.violet, N.v ?? 0), f = N.fill ?? 1;
  dot(x, y, rr + 1, '#FFFFFF', na);
  ring(x, y, rr, f < 1 ? mix(GAPC, col, f) : col, 2, na);
  dot(x, y, rr, col, na * f);
  if (N.hi > 0) ring(x, y, rr + 9, C.violet, 1.6, na * N.hi, [3, 4]);
}
function drawMap(cx, cy, s, st) {
  const a = st.a; if (a <= .003) return;
  const P = mapPts(cx, cy, s), r = st.r;
  if (st.hull > 0) hull(cx, cy, s, a * st.hull);
  MAP_E.forEach(([i, j], k) => link(P[i][0], P[i][1], P[j][0], P[j][1], r + 6, st.e[k], a, st.lw || 3));
  MAP_N.forEach((n, i) => {
    const N = st.n[i]; node(P[i][0], P[i][1], r, N, a);
    const la = a * st.labels * (N.a ?? 1) * (N.dim ?? 1); if (la <= .003) return;
    const [x, y] = P[i], o = { size: 15, col: C.ink, ls: 2 };
    if (n.lp === 'above') label(n.label, x, y - r - 16, la * .75, { ...o, align: 'center' });
    else if (n.lp === 'ne') label(n.label, x + r + 10, y - r - 4, la * .75, o);
    else if (n.lp === 'w') label(n.label, x - r - 12, y + 5, la * .75, { ...o, align: 'right' });
    else if (n.lp === 'e') label(n.label, x + r + 12, y + 5, la * .75, o);
    else label(n.label, x, y + r + 28, la * .75, { ...o, align: 'center' });
  });
}
function hull(cx, cy, s, a) {   // the map's silhouette
  const pts = [0, 4, 3, 2].map(i => [cx + MAP_N[i].p[0] * s, cy + MAP_N[i].p[1] * s]);
  ga(a); X.fillStyle = '#F3F4F8'; X.strokeStyle = '#F3F4F8'; X.lineWidth = 110 * s; X.lineJoin = 'round';
  X.beginPath(); pts.forEach((p, i) => i ? X.lineTo(p[0], p[1]) : X.moveTo(p[0], p[1])); X.closePath(); X.stroke(); X.fill();
}

/* ================================================================ physics
   Exact free fall from rest: d(τ) = ½·g·τ²; τ = physical time; screen time = τ × slow. */
function sphere(x, y, r, heavy, a = 1) {
  if (a <= .003) return;
  dot(x, y, r, heavy ? C.ink : '#FFFFFF', a);
  ring(x, y, r, C.ink, 2, a);
  txt(heavy ? '5 kg' : '1 kg', x, y + 6, { size: Math.round(r * .5), weight: 600, col: heavy ? '#FFFFFF' : C.ink, align: 'center', a });
}
function hammer(x, yb, a = 1) {
  if (a <= .003) return;
  rbox(x - 3.5, yb - 62, 7, 46, 3, { fill: '#8C91A3', fa: a });
  rbox(x - 24, yb - 20, 48, 20, 4, { fill: C.ink, fa: a });
}
function feather(x, yb, a = 1) {
  if (a <= .003) return;
  const L = 76, w = 15; ga(a);
  X.beginPath(); X.moveTo(x, yb - 6);
  X.bezierCurveTo(x - w * 1.25, yb - L * .35, x - w * .9, yb - L * .85, x, yb - L);
  X.bezierCurveTo(x + w * .9, yb - L * .85, x + w * 1.25, yb - L * .35, x, yb - 6);
  X.fillStyle = '#FFFFFF'; X.fill(); X.strokeStyle = C.ink; X.lineWidth = 1.6; X.stroke();
  seg(x, yb, x, yb - L + 6, C.ink, 1.4, a);
  for (let k = 1; k <= 5; k++) { const y = yb - 10 - k * 11; seg(x, y, x - w * .55, y - 7, C.mid, 1, a); seg(x, y, x + w * .55, y - 7, C.mid, 1, a); }
}
/* o: cx, floor, w, H (m), g, slow, rel, ppm, sep, kind ('spheres' | 'moon'), r, label, a */
function dropRig(t, o) {
  const a = o.a; if (a <= .003) return;
  const Tf = fallT(o.H, o.g), tau = clamp((t - o.rel) / o.slow, 0, Tf), d = .5 * o.g * tau * tau;
  const drop = o.H * o.ppm, xs = [o.cx - o.sep, o.cx + o.sep];
  const off = o.kind === 'spheres' ? o.r : 0;                    // reference point: sphere centre / object base
  const yEnd = o.floor - off, y0 = yEnd - drop, y = y0 + d * o.ppm;
  if (o.kind === 'spheres') {
    const top = y0 - o.r - 40;
    rbox(o.cx - o.w / 2, top, o.w, o.floor - top, 16, { fill: '#F6F7FA', fa: a, stroke: C.hair, lw: 1.5, a });
  } else {
    ga(a); X.fillStyle = '#F3F4F8'; X.fillRect(o.cx - o.w / 2, o.floor, o.w, 26);
  }
  seg(o.cx - o.w / 2, o.floor, o.cx + o.w / 2, o.floor, C.mid, 2, a);
  // height dimension
  const dx = o.cx - o.w / 2 - 34, yt = y0 - (o.kind === 'spheres' ? 0 : 0);
  seg(dx, yt, dx, yEnd, C.mid, 1.3, a); seg(dx - 6, yt, dx + 6, yt, C.mid, 1.3, a); seg(dx - 6, yEnd, dx + 6, yEnd, C.mid, 1.3, a);
  label(`${o.H.toFixed(1)} m`, dx - 12, (yt + yEnd) / 2 + 5, a, { size: 15, ls: 1, align: 'right' });
  // holders release
  const hold = 1 - ramp(t, o.rel - .02, o.rel + .14), hy = o.kind === 'spheres' ? y0 - o.r - 9 : y0 - 84;
  xs.forEach(x => seg(x - 13, hy, x + 13, hy, C.grey, 3, a * hold));
  // the two objects stay level the whole way down
  const lv = ramp(t, o.rel - .25, o.rel + .05);
  seg(o.cx - o.w / 2 + 14, y - (o.kind === 'spheres' ? 0 : 0), o.cx + o.w / 2 - 14, y, C.mid, 1.2, a * lv * .9, 1, [4, 6]);
  if (o.kind === 'spheres') { sphere(xs[0], y, o.r, false, a); sphere(xs[1], y, o.r, true, a); }
  else { hammer(xs[0], y, a); feather(xs[1], y, a); }
  txt(`t = ${tau.toFixed(2)} s`, o.cx, o.floor + (o.kind === 'spheres' ? 46 : 64), { fam: FM, size: 20, weight: 500, col: C.ink, align: 'center', a });
  label(o.label, o.cx, o.floor + (o.kind === 'spheres' ? 76 : 94), a, { align: 'center' });
}

/* ================================================================ copy */
const Q1 = 'Why do heavier objects fall at the same rate as lighter objects in a vacuum?';
const A1 = 'Gravity exerts more force on a greater mass, but a greater mass also has more inertia. The two effects cancel, so every object falls with the same acceleration.';
const TERMS = { 'Gravity': 0, 'force': 1, 'mass,': 2, 'inertia.': 3, 'acceleration.': 4 };
const L1 = {};
const QWORDS = [];
const S1MAP = { x: 1330, y: 500, s: 1 };

function init() {
  const c = (l, w, n) => cue(l, w, n);
  Object.assign(T, {
    q0: .35, ans0: c('L1', 'generated') - .1, ans1: c('L1', 'felt') + .2,
    erase: 9.25,
    sim2: 10.1, ask2: c('L2', 'situation') - .3, tap2: c('L2', 'applying'),
    rel2: c('L2', 'incomplete') - 3 * fallT(2, G_EARTH),
    reveal: c('L2', 'incomplete') + .97, gapW: c('L2b', 'gap'),
    col: [c('L3a', 'recognizing'), c('L3a', 'understanding'), c('L3a', 'applying')], marks: c('L3a', 'different'),
    veil: c('L3b', 'fluent'), notice: c('L3b', 'notice'),
    s4: 34.45, tap4a: 35.1, rel4a: 35.6, diag: c('L4', 'gaps'), chal: c('L4', 'challenge'), explain: c('L4', 'help'), form0: c('L4', 'develop'),
    case0: c('L4', 'use') + .2, tap4b: 45.0, rel4b: 45.4,
    close: c('L5', 'close'), l6: c('L6', 'not'), but: c('L6', 'but'),
  });
  T.qEnd = T.q0 + [...Q1].length * .015;
  T.land2 = T.rel2 + 3 * fallT(2, G_EARTH);
  T.scan0 = T.reveal + .6;
  T.pillars = T.close + 1.0; T.logo = c('L6', 'smarter') + .55;
  T.land4a = T.rel4a + 2 * fallT(2, G_EARTH);
  T.land4 = T.rel4b + fallT(1.6, G_MOON);
  // scene 1 typesetting
  L1.q = wrap(Q1, 36, 600, FS, 660); L1.qy = 382;
  L1.ay = L1.qy + (L1.q.length - 1) * 46 + 72;
  L1.w = layoutWords(wrap(A1, 27, 400, FS, 660), ML, L1.ay + 46, 40, 27);
  const n = L1.w.length;
  L1.w.forEach((w, k) => { w.t = T.ans0 + (T.ans1 - .35 - T.ans0) * k / n; w.term = TERMS[w.w]; });
  // each key term travels from the explanation into the map
  let seen = new Set(), k = 0; L1.fly = [];
  for (const w of L1.w) if (w.term !== undefined && !seen.has(w.term)) {
    seen.add(w.term); const t0 = T.ans1 + k++ * .14;
    L1.fly.push({ i: w.term, x: w.x + w.ww / 2, y: w.y - 9, t0, t1: t0 + .7 });
  }
  L1.arr = []; L1.fly.forEach(f => L1.arr[f.i] = f.t1);
  L1.lit = MAP_E.map(([i, j], e) => Math.max(L1.arr[i], L1.arr[j]) + .05 + e * .04);
  T.lit0 = Math.min(...L1.lit);
  T.complete = Math.max(...L1.lit) + .5;
  // the mission, word by word as it is spoken
  const vw = VO.L6.words; let wi = 0;
  [['Not AI that thinks for us,', 42, 500, 280, C.grey], ['but AI that makes us smarter.', 62, 600, 362, C.ink]].forEach(([line, size, wt, y, col]) => {
    const ws = line.split(' '), sp = tw('a b', size, wt, FD, -1) - tw('ab', size, wt, FD, -1), wd = ws.map(w => tw(w, size, wt, FD, -1));
    let x = 960 - (wd.reduce((a, b) => a + b, 0) + sp * (ws.length - 1)) / 2;
    ws.forEach((w, k) => { QWORDS.push({ w, x, y, size, wt, t: vw[wi++].s - .04, col: w === 'smarter.' ? C.violet : col }); x += wd[k] + sp; });
  });
}

/* ============================================================== header */
const SC = [   // kicker per scene; notes may change within a scene. Times may depend on T.
  { k: '01 · THE FEELING OF UNDERSTANDING', t0: .15, t1: 9.7, notes: [['Hypothetical example · conceptual map, not a neural model', .15, 9.7]] },
  { k: '02 · THE GAP', t0: 10.0, t1: 21.7, notes: [['Simulated vacuum: no air resistance', 10.0, T => T.reveal + .1], ['Hypothetical example · conceptual maps, not neural models', T => T.reveal + .3, 21.7]] },
  { k: '03 · WHY THE GAP STAYS HIDDEN', t0: 21.95, t1: 34.25, notes: [['Conceptual diagrams, not neural activity', 21.95, 34.25]] },
  { k: '04 · CLOSING THE GAP', t0: 34.45, t1: 48.85, notes: [['Hypothetical interaction · a potential approach that requires empirical evaluation', 34.45, 48.85]] },
  { k: '05 · OUR MISSION', t0: 49.1, t1: T => T.logo - .3, notes: [] },
];
const tv = v => typeof v === 'function' ? v(T) : v;
function header(t) {
  const hA = fin(t, .05, .5) * fout(t, T.logo - .3, .5);
  label('HUE LABS', ML, 86, hA, { size: 16, ls: 5, col: C.ink });
  for (const s of SC) {
    const a = win(t, tv(s.t0), tv(s.t1), .4, .35) * hA; if (a <= .003) continue;
    label(s.k, 318, 86, a, { size: 16, ls: 3, col: C.blue });
    for (const [n, n0, n1] of s.notes) txt(n, MR, 86, { size: 17, col: C.grey, align: 'right', a: win(t, tv(n0), tv(n1), .4, .3) * hA });
  }
}

/* ============================================ scene 1 · the feeling of understanding */
function scene1(t) {
  if (t > T.erase + .6) return;
  const A = fout(t, T.erase, .5);
  layer(A, () => {
    // the question, typed
    label('YOU', ML, 330, fin(t, .2, .3), { col: C.violet });
    let done = Math.max(0, (t - T.q0) / .015), shown = 0;
    L1.q.forEach((ln, i) => {
      const n = clamp(done - shown, 0, ln.length); shown += ln.length + 1;
      const s = [...ln].slice(0, Math.floor(n)).join('');
      txt(s, ML, L1.qy + i * 46, { size: 36, weight: 600, col: C.ink });
      if (t < T.qEnd + .1 && n > 0 && n < ln.length + 1 && Math.floor(n) <= ln.length) {
        const cx = ML + tw(s, 36, 600) + 3; seg(cx, L1.qy + i * 46 - 30, cx, L1.qy + i * 46 + 6, C.violet, 2, .9);
      }
    });
    // the answer, fluent and correct
    label('AI', ML, L1.ay, fin(t, T.ans0 - .25, .3), { col: C.blue });
    for (const w of L1.w) {
      const a = eo(ramp(t, w.t, w.t + .3)); if (a <= 0) continue;
      txt(w.w, w.x, w.y + (1 - a) * 6, { size: 27, col: w.term !== undefined ? C.blue : '#3A3D4A', weight: w.term !== undefined ? 500 : 400, a });
    }
    // right: your understanding
    const M = S1MAP, P = mapPts(M.x, M.y, M.s);
    label('YOUR UNDERSTANDING', M.x, 196, fin(t, .6, .5), { align: 'center' });
    for (const f of L1.fly) {
      const u = ramp(t, f.t0, f.t1); if (u <= 0 || u >= 1) continue;
      const [nx, ny] = P[f.i], mx = (f.x + nx) / 2, my = Math.min(f.y, ny) - 40;
      for (let j = 5; j >= 0; j--) {
        const e = eio(clamp(u - j * .035)); if (u - j * .035 < 0) continue;
        const x = (1 - e) * (1 - e) * f.x + 2 * (1 - e) * e * mx + e * e * nx, y = (1 - e) * (1 - e) * f.y + 2 * (1 - e) * e * my + e * e * ny;
        dot(x, y, 5 - j * .6, C.blue, Math.min(1, u * 6) * (1 - j / 6));
      }
    }
    const st = mapSt();
    MAP_N.forEach((n, i) => { const p = eo5(ramp(t, L1.arr[i] - .02, L1.arr[i] + .35)); Object.assign(st.n[i], { a: p, sc: lerp(.3, 1, p), v: 0 }); });
    MAP_E.forEach((e, k) => Object.assign(st.e[k], { lent: 1, p: eio(ramp(t, L1.lit[k], L1.lit[k] + .45)) }));
    drawMap(M.x, M.y, M.s, st);
    const ca = fin(t, T.complete, .5);
    check(M.x - 92, 712, 9, C.blue, 2.6, ca, eo(ramp(t, T.complete, T.complete + .35)));
    txt('feels complete', M.x - 72, 720, { size: 24, col: C.grey, a: ca });
  });
}

/* ================================================ scene 2 · the unexpected test */
function scene2(t) {
  if (t < 9.9 || t > 22) return;
  // the test
  const At = win(t, T.sim2, T.reveal, .5, .4);
  layer(At, () => {
    txt('Which lands first?', ML, 400, { fam: FD, size: 46, weight: 600, col: C.ink, a: fin(t, T.ask2) });
    txt('Same size. Different mass. No air.', ML, 450, { size: 27, col: C.grey, a: fin(t, T.ask2 + .35) });
    const pa = fin(t, T.tap2 - .1, .35), wrong = eo(ramp(t, T.land2 + .1, T.land2 + .4));
    label('YOUR PREDICTION', ML, 545, pa, { col: C.violet });
    const pc = mix(C.violet, C.mid, wrong);
    txt('The 5 kg sphere', ML, 592, { size: 34, weight: 500, col: pc, a: pa });
    if (wrong > 0) { const w = tw('The 5 kg sphere', 34, 500); seg(ML - 4, 580, ML - 4 + (w + 8) * wrong, 580, C.mid, 2.4, pa); }
    txt('Both land together.', ML, 662, { size: 34, weight: 600, col: C.ink, a: fin(t, T.land2 + .3, .4) });
    dropRig(t, { cx: 1250, floor: 800, w: 380, H: 2, g: G_EARTH, slow: 3, rel: T.rel2, ppm: 233, sep: 85, r: 34, kind: 'spheres', label: 'VACUUM · SLOW MOTION ×3', a: fin(t, T.sim2, .5) });
  });
  // the gap: what the AI explained next to what you understood
  const Ar = win(t, T.reveal + .3, 21.55, .5, .4);
  layer(Ar, () => {
    const XA = 560, XH = 1360, Y = 540, S = .8, u = k => eio(ramp(t, T.scan0 + k * .12, T.scan0 + k * .12 + .8));
    const em = win(t, T.gapW - .1, 21.3, .35, .4);                   // the two links only the AI side has
    label('AI EXPLANATION', XA, 290, 1, { align: 'center', col: C.blue });
    const sa = mapSt();
    MAP_N.forEach((n, i) => Object.assign(sa.n[i], { v: 0 }));
    MAP_E.forEach((e, k) => Object.assign(sa.e[k], { lent: 1, lw: GAP.includes(k) ? 3 + 2.5 * em : 3 }));
    drawMap(XA, Y, S, sa);
    label('YOUR UNDERSTANDING', XH, 290, 1, { align: 'center', col: C.violet });
    const st = mapSt();
    MAP_E.forEach((e, k) => {
      const v = u(k);
      if (GAP.includes(k)) Object.assign(st.e[k], { lent: 1 - v, gap: v });
      else Object.assign(st.e[k], { lent: 1 - v, own: v });
    });
    MAP_N.forEach((n, i) => Object.assign(st.n[i], { v: u(2), fill: i === 3 ? 1 - u(3) : 1 }));
    drawMap(XH, Y, S, st);
    const ga_ = fin(t, T.gapW - .05, .4);
    label('THE GAP', XH, 744, ga_, { size: 17, col: C.violet, align: 'center' });
    txt('two connections you never built', XH, 784, { size: 24, col: C.grey, align: 'center', a: fin(t, T.gapW + .35, .4) });
  });
}

/* ================================================== scene 3 · the cognitive gap */
const S3X = [400, 960, 1500], S3Y = 430, S3S = .62;
const S3L = [['Recognition', 'Identifying familiar information'], ['Comprehension', 'Understanding underlying relationships'], ['Application', 'Transferring knowledge to a new situation']];
function caseNode(cx, cy, s, o, a) {   // o: {own, lent, p, na}
  const P = mapPts(cx, cy, s), x = cx + CASE_P[0] * s, y = cy + CASE_P[1] * s, col = o.lent > o.own ? C.blue : C.violet;
  link(P[4][0], P[4][1], x, y, 12, { own: o.own, lent: o.lent, p: o.p }, a, 2.6);
  const na = a * o.na; if (na <= .003) return;
  rbox(x - 9, y - 9, 18, 18, 4, { fill: '#FFFFFF', fa: na, stroke: o.p >= 1 ? col : C.mid, lw: 2, a: na });
  if (o.p >= 1) rbox(x - 5.5, y - 5.5, 11, 11, 2, { fill: col, fa: na * clamp((o.own + o.lent)) });
  label('new case', x, y + 34, na * .9, { size: 14, ls: 1, align: 'center' });
}
function scene3(t) {
  if (t < 21.8 || t > 34.7) return;
  layer(win(t, 21.95, 34.25, .4, .35), () => {
    for (let i = 0; i < 3; i++) {
      const t0 = T.col[i], cx = S3X[i];
      const st = mapSt({ labels: 0, r: 7, lw: 2.6 });
      MAP_N.forEach((n, j) => { const p = eo5(ramp(t, t0 + j * .07, t0 + j * .07 + .35)); Object.assign(st.n[j], { a: p, sc: lerp(.3, 1, p), v: 1 }); });
      if (i > 0) MAP_E.forEach((e, k) => Object.assign(st.e[k], { own: 1, p: eio(ramp(t, t0 + .35 + k * .1, t0 + .8 + k * .1)) }));
      drawMap(cx, S3Y, S3S, st);
      if (i === 2) caseNode(cx, S3Y, S3S, { own: 1, lent: 0, p: eio(ramp(t, t0 + 1.0, t0 + 1.5)), na: fin(t, t0 + .8, .3) }, 1);
      const la = fin(t, t0 - .05, .4);
      txt(S3L[i][0], cx, 640 + (1 - la) * 8, { fam: FD, size: 38, weight: 600, col: C.ink, align: 'center', a: la });
      txt(S3L[i][1], cx, 684, { size: 22, col: C.grey, align: 'center', a: fin(t, t0 + .3, .4) });
      if (i > 0) txt('→', (S3X[i - 1] + cx) / 2, 638, { fam: FD, size: 36, col: C.mid, align: 'center', a: fin(t, t0 - .15, .3) });
    }
    // a fluent explanation fills in what is missing, so all three look alike
    const e = eio(ramp(t, T.veil - .05, T.veil + .9));
    if (e > 0) {
      const x0 = ML, y0 = 262, w = MR - ML, h = 316;
      X.save(); X.beginPath(); X.rect(x0 - 2, y0 - 2, w * e + 4, h + 4); X.clip();
      rbox(x0, y0, w, h, 22, { fill: '#FFFFFF', fa: .78 });
      rbox(x0, y0, w, h, 22, { fill: C.blue, fa: .03, stroke: C.blue, lw: 1.5, a: .35 });
      for (let i = 0; i < 3; i++) {
        const st = mapSt({ labels: 0, r: 7, lw: 2.6 });
        MAP_N.forEach((n, j) => Object.assign(st.n[j], { v: 0 }));
        MAP_E.forEach((ed, k) => Object.assign(st.e[k], { lent: 1 }));
        drawMap(S3X[i], S3Y, S3S, st);
        caseNode(S3X[i], S3Y, S3S, { own: 0, lent: 1, p: 1, na: 1 }, 1);
      }
      X.restore();
      label('FLUENT EXPLANATION', 960, 246, fin(t, T.veil + .3, .4), { col: C.blue, align: 'center' });
    }
  });
}

/* ========================================= scene 4 · rethinking AI communication */
const STEPS = ['PREDICT', 'TEST', 'DIAGNOSE', 'EXPLAIN', 'NEW CASE'], RAILX = [240, 600, 960, 1320, 1680];
function stepT() { return [T.s4 + .05, T.rel4a - .1, T.diag, T.explain - .05, T.case0]; }
function rail(t, a) {
  const st = stepT(), y = 196;
  let prog = 0; st.forEach((s, k) => { if (k > 0) prog += eio(ramp(t, s - .3, s)); });
  seg(RAILX[0], y, RAILX[4], y, C.hair, 2, a);
  seg(RAILX[0], y, lerp(RAILX[0], RAILX[4], prog / 4), y, C.blue, 2, a);
  STEPS.forEach((s, k) => {
    const on = t >= st[k] - .05, cur = on && (k === 4 || t < st[k + 1] - .05), x = RAILX[k];
    dot(x, y, 8, '#FFFFFF', a);
    if (on) dot(x, y, cur ? 7 : 5, C.blue, a); else ring(x, y, 6, C.mid, 2, a);
    if (cur) ring(x, y, 13, C.blue, 1.5, a * .5);
    label(s, x, y + 38, a, { align: 'center', col: cur ? C.ink : on ? C.grey : C.mid });
  });
}
function msg(who, s, x, y, a) {
  if (a <= .003) return;
  label(who === 'AI' ? 'AI' : 'YOU', x, y, a, { col: who === 'AI' ? C.blue : C.violet });
  const L = wrap(s, 30, who === 'AI' ? 400 : 500, FS, 700);
  L.forEach((ln, i) => txt(ln, x, y + 44 + i * 42, { size: 30, weight: who === 'AI' ? 400 : 500, col: who === 'AI' ? C.ink : C.violet, a }));
  return L;
}
function scene4(t) {
  if (t < 34.3 || t > 49.1) return;
  layer(win(t, T.s4, 48.6, .4, .4), () => {
    rail(t, fin(t, T.s4, .4));
    // conversation: one exchange at a time
    const pages = [
      [T.s4 + .05, T.diag + .25, [['AI', 'Before I explain: which sphere lands first?', T.s4 + .1], ['YOU', 'The 5 kg sphere.', T.tap4a]]],
      [T.diag + .25, T.explain - .05, [['AI', 'You assumed that more force means a faster fall.', T.diag + .35], ['AI', 'But what else changes when mass increases?', T.chal]]],
      [T.explain - .05, T.case0, [['AI', 'Its inertia. 5× the force, but also 5× the inertia: the effects cancel.', T.explain]]],
      [T.case0, 99, [['AI', 'New case: a hammer and a feather on the Moon. Which lands first?', T.case0 + .1], ['YOU', 'They land at the same time.', T.tap4b]]],
    ];
    for (const [p0, p1, ms] of pages) {
      const pa = fout(t, p1 - .3, .3); if (t < p0 - .1 || pa <= 0) continue;
      let y = 370;
      ms.forEach(([who, s, t0], k) => {
        const a = fin(t, t0, .35) * pa, L = wrap(s, 30, who === 'AI' ? 400 : 500, FS, 700);
        msg(who, s, ML, y + (1 - fin(t, t0, .35)) * 8, a);
        if (who === 'YOU' && k === 1 && p0 === T.s4 + .05) {           // ✗ after the test
          const m = fin(t, T.land4a + .05, .3);
          if (m > 0) cross(ML + tw(s, 30, 500) + 26, y + 33, 8, C.violet, 2.4, a * m);
        }
        if (who === 'YOU' && p0 === T.case0) {                          // ✓ after the Moon test
          const m = eo(ramp(t, T.land4 + .1, T.land4 + .45));
          check(ML + tw(s, 30, 500) + 28, y + 32, 9, C.violet, 2.6, a * (m > 0 ? 1 : 0), m);
          txt('Correct, without help.', ML, y + 44 + 52, { size: 24, col: C.grey, a: a * fin(t, T.land4 + .4, .4) });
        }
        y += 44 + L.length * 42 + 34;
      });
    }
    // right: one visual at a time
    const RX = 1380;
    const aT = win(t, T.s4 + .05, T.diag + .15, .45, .35), aM = win(t, T.diag + .55, T.case0 - .15, .45, .3), aN = win(t, T.case0 + .2, 48.6, .45, .4);
    label('SIMULATION · SLOW MOTION ×2', RX, 300, aT, { align: 'center' });
    dropRig(t, { cx: RX, floor: 760, w: 300, H: 2, g: G_EARTH, slow: 2, rel: T.rel4a, ppm: 170, sep: 66, r: 28, kind: 'spheres', label: 'VACUUM', a: aT });
    label('YOUR UNDERSTANDING', RX, 300, aM, { align: 'center' });
    if (aM > 0) {
      const st = mapSt({ a: aM });
      const gp = fin(t, T.diag + .85, .5);                              // the gaps, identified
      const chal = win(t, T.chal, T.explain + .5, .4, .4);
      const f = [eio(ramp(t, T.explain + .15, T.explain + .7)), eio(ramp(t, T.explain + .55, T.explain + 1.1))];
      MAP_E.forEach((e, k) => {
        if (OWN.includes(k)) Object.assign(st.e[k], { own: 1 });
        else { const g = GAP.indexOf(k); Object.assign(st.e[k], { gap: gp * (1 - f[g]), own: f[g] > 0 ? 1 : 0, p: f[g] }); }
      });
      MAP_N.forEach((n, i) => Object.assign(st.n[i], { v: 1, fill: i === 3 ? eo(ramp(t, T.explain + .5, T.explain + .8)) : 1, hi: i === 3 ? chal : 0 }));
      drawMap(RX, 560, .85, st);
      // the explanation, on the map itself: five times the mass on both paths
      const x5 = aM * fin(t, T.explain + .9, .4), P = mapPts(RX, 560, .85);
      label('×5', (P[2][0] + P[1][0]) / 2 - 26, (P[2][1] + P[1][1]) / 2 - 12, x5, { size: 17, ls: 1, col: C.violet, align: 'right' });
      label('×5', (P[2][0] + P[3][0]) / 2 - 26, (P[2][1] + P[3][1]) / 2 + 26, x5, { size: 17, ls: 1, col: C.violet, align: 'right' });
      label('same for both', P[4][0] + 21, P[4][1] + 32, x5, { size: 14, ls: 1, col: C.violet });
      // sequenced, never overlapping: the gap label leaves, then the closed label arrives
      const gone = fin(t, T.explain + .95, .3), closed = fin(t, T.explain + 1.3, .35);
      label('THE GAP · 2 MISSING LINKS', RX, 752, aM * gp * (1 - gone), { size: 16, col: C.violet, align: 'center' });
      const cw = tw('GAP CLOSED', 16, 500, FM, 3);
      check(RX - cw / 2 - 18, 746, 8, C.violet, 2.4, aM * closed, eo(ramp(t, T.explain + 1.3, T.explain + 1.7)));
      label('GAP CLOSED', RX + 6, 752, aM * closed, { size: 16, col: C.violet, align: 'center' });
    }
    label('NEW CASE · MOON · REAL TIME', RX, 300, aN, { align: 'center' });
    dropRig(t, { cx: RX, floor: 740, w: 420, H: 1.6, g: G_MOON, slow: 1, rel: T.rel4b, ppm: 215, sep: 80, kind: 'moon', label: 'NO ATMOSPHERE · g = 1.62 m/s²', a: aN });
  });
}

/* ===================================================== scene 5 · our mission */
function scene5(t) {
  if (t < 48.9) return;
  // AI and human, a gap between them; closing it turns the two maps into the Hue Labs mark
  const S = .7, Y = 560, fillE = [eio(ramp(t, T.close + .05, T.close + .5)), eio(ramp(t, T.close + .3, T.close + .75))];
  const m = eio(ramp(t, T.close + .55, T.pillars + .35));             // maps travel into the pillars
  const sides = [{ x0: 560, x1: 884, col: 0, lbl: 'AI', lc: C.blue }, { x0: 1360, x1: 1036, col: 1, lbl: 'HUMAN', lc: C.violet }];
  sides.forEach((sd, j) => {
    const a = fin(t, 49.15 + j * .2, .5) * (1 - eio(ramp(m, .3, .75))); if (a <= .003) return;
    const x = lerp(sd.x0, sd.x1, m), sc = lerp(S, .1, m), y = lerp(Y, 600, m);
    const st = mapSt({ a, labels: 0, r: lerp(8, 4, m) });
    MAP_N.forEach((n, i) => Object.assign(st.n[i], { v: sd.col, fill: j === 1 && i === 3 ? fillE[1] : 1 }));
    MAP_E.forEach((e, k) => {
      if (j === 0) Object.assign(st.e[k], { lent: 1 });
      else if (GAP.includes(k)) { const f = fillE[GAP.indexOf(k)]; Object.assign(st.e[k], { gap: 1 - f, own: f > 0 ? 1 : 0, p: f }); }
      else Object.assign(st.e[k], { own: 1 });
    });
    drawMap(x, y, sc, st);
    label(sd.lbl, x, 730, a * (1 - m), { size: 17, col: sd.lc, align: 'center' });
  });
  // the gap between them
  const gx0 = lerp(780, 905, m), gx1 = lerp(1140, 1015, m), gA = fin(t, 49.6, .5) * (1 - ramp(m, 0, .6));
  if (gA > 0) {
    seg(gx0, Y, gx1, Y, C.violet, 1.6, gA * .8, 1, [5, 7]);
    seg(gx0, Y - 10, gx0, Y + 10, C.violet, 1.6, gA * .8); seg(gx1, Y - 10, gx1, Y + 10, C.violet, 1.6, gA * .8);
    label('THE GAP', (gx0 + gx1) / 2, Y - 22, gA, { size: 16, col: C.violet, align: 'center' });
  }
  // the mark: two pillars joined by two signals
  const pl = eo(ramp(t, T.pillars - .2, T.pillars + .5));
  if (pl > 0) {
    const ph = 150 * pl, cy = 600;
    rbox(876, cy - ph / 2, 16, ph, 8, { fill: C.blue }); rbox(1028, cy - ph / 2, 16, ph, 8, { fill: C.violet });
    const g = eo(ramp(t, T.pillars + .2, T.pillars + 1.0));
    [[-9, C.blue], [9, C.violet]].forEach(([dy, col]) => { const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([lerp(902, 1018, u), cy + dy + 10 * Math.sin(TAU * u - TAU * .25 * t)]); } poly(pts.slice(0, 1 + Math.round(40 * g)), col, 4.5, .95); });
  }
  for (const q of QWORDS) { const e = eo(ramp(t, q.t, q.t + .4)); if (e > 0) txt(q.w, q.x, q.y + (1 - e) * 12, { fam: FD, size: q.size, weight: q.wt, ls: -1, col: q.col, a: e }); }
  const wm = eo(ramp(t, T.logo, T.logo + .7)), tg = eo(ramp(t, T.logo + .4, T.logo + 1.1));
  txt('HUE LABS', 960, 800 + (1 - wm) * 12, { fam: FD, size: 80, weight: 600, ls: lerp(28, 18, wm), align: 'center', col: C.ink, a: wm });
  txt('Exploring Human–AI Resonance.', 960, 856 + (1 - tg) * 8, { size: 30, col: '#3A3D4A', align: 'center', a: tg });
}

/* ============================================================== subtitles */
function subtitles(t) {
  for (const s of SUBS) {
    if (t < s.s - .01 || t > s.e + .01 || s.s > T.l6 - .2) continue;
    const a = Math.min(eo(ramp(t, s.s, s.s + .14)), 1 - ramp(t, s.e - .12, s.e));
    txt(s.text, 960, 1002, { size: 30, weight: 500, col: C.ink, align: 'center', a: a * .82 });
  }
}

/* ================================================================== frame */
function draw(t) {
  X.setTransform(1, 0, 0, 1, 0, 0); LA = 1; X.globalAlpha = 1;
  X.fillStyle = '#FFFFFF'; X.fillRect(0, 0, W, H);
  header(t);
  scene1(t); scene2(t); scene3(t); scene4(t); scene5(t);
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
  answerWords: L1.w.map(w => w.t),
  lit: L1.lit.slice().sort((a, b) => a - b),
  question: [T.l6, T.but],
});
window.DUR = DUR;
