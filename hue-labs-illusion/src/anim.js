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
   - One recurring diagram: an abstract five-idea concept map. No topic:
     the film is about understanding itself, not about a subject.
   - Blue = lent by the AI explanation. Violet = the person's own understanding.
     A dashed grey-violet line = a connection that is not there: the gap.
   - One focal point at a time; things move only when their meaning changes.
   ====================================================================== */
const T = {};
const ML = 160, MR = 1760;
const fin = (t, t0, d = .45) => eo(ramp(t, t0, t0 + d));
const fout = (t, t1, d = .4) => 1 - eio(ramp(t, t1, t1 + d));
const win = (t, t0, t1, di = .45, dout = .4) => Math.min(fin(t, t0, di), fout(t, t1, dout));

function wrap(s, size, weight, fam, maxW) {
  setFont(size, weight, fam); X.letterSpacing = '0px'; const lines = []; let cur = '';
  for (const w of s.split(' ')) { const tr = cur ? cur + ' ' + w : w; if (X.measureText(tr).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tr; }
  if (cur) lines.push(cur); return lines;
}
function cross(x, y, s, col, lw, a = 1) { seg(x - s, y - s, x + s, y + s, col, lw, a); seg(x + s, y - s, x - s, y + s, col, lw, a); }
function label(s, x, y, a, o = {}) { txt(s, x, y, { fam: FM, size: o.size || 14, weight: 500, ls: o.ls ?? 3, col: o.col || C.grey, align: o.align || 'left', a }); }
function para(lines, x, y, lh, o, a) { lines.forEach((ln, i) => txt(ln, x, y + i * lh, { ...o, a })); }

/* ============================================================ concept map */
const MAP_N = [[0, -230], [0, -100], [-260, 0], [0, 100], [260, 0]];   // top, centre, left, bottom, right
const MAP_E = [[0, 1], [2, 1], [1, 4], [2, 3], [3, 4]];
const OWN = [0, 1, 2], GAP = [3, 4];                                     // GAP: the two links the person never built
const CASE_P = [340, 110];                                               // scene 3: a new situation off the right idea
const SIT_P = [340, 110];                                                // scenes 2, 4: a new situation that needs the missing idea
const GAPC = '#B9A6DE';                                                  // a link that is not there

function mapSt(o = {}) {
  return {
    a: 1, r: 9,
    n: MAP_N.map(() => ({ a: 1, fill: 1, v: 1, dim: 1, hi: 0, sc: 1 })),
    e: MAP_E.map(() => ({ own: 0, lent: 0, gap: 0, p: 1, dim: 1 })), ...o,
  };
}
function mapPts(cx, cy, s) { return MAP_N.map(p => [cx + p[0] * s, cy + p[1] * s]); }
function link(x1, y1, x2, y2, sh, E, a, lw = 3) {
  const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
  const ax = x1 + ux * sh, ay = y1 + uy * sh, bx = x2 - ux * sh, by = y2 - uy * sh, d = E.dim ?? 1;
  if (E.gap > 0) seg(ax, ay, bx, by, E.gc || GAPC, 2, a * E.gap * d, 1, [5, 8]);
  if (E.lent > 0) seg(ax, ay, bx, by, C.blue, E.lw || lw, a * E.lent * d, E.p ?? 1);
  if (E.own > 0) seg(ax, ay, bx, by, C.violet, E.lw || lw, a * E.own * d, E.p ?? 1);
}
function node(x, y, r, N, a) {
  const na = a * (N.a ?? 1) * (N.dim ?? 1); if (na <= .003) return;
  const rr = r * (N.sc ?? 1), col = mix(C.blue, C.violet, N.v ?? 0), f = N.fill ?? 1;
  dot(x, y, rr + 1, '#FFFFFF', na);
  ring(x, y, rr, f < 1 ? mix(GAPC, col, f) : col, 2, na);
  dot(x, y, rr, col, na * f);
  if (N.hi > 0) ring(x, y, rr + 9, N.hc || C.violet, 1.6, na * N.hi, [3, 4]);
}
function drawMap(cx, cy, s, st) {
  const a = st.a; if (a <= .003) return;
  const P = mapPts(cx, cy, s), r = st.r;
  MAP_E.forEach(([i, j], k) => link(P[i][0], P[i][1], P[j][0], P[j][1], r + 6, st.e[k], a, st.lw || 3));
  MAP_N.forEach((n, i) => node(P[i][0], P[i][1], r, st.n[i], a));
}
/* a new situation the understanding has to reach. o: lent, own, gap, p (link progress), fill, x (✕), ok (✓) */
function situation(px, py, x, y, o, a) {
  if (a <= .003) return;
  const L = Math.hypot(x - px, y - py), ux = (x - px) / L, uy = (y - py) / L;
  const ax = px + ux * 15, ay = py + uy * 15, bx = x - ux * 20, by = y - uy * 20;
  if (o.gap > 0) seg(ax, ay, bx, by, GAPC, 2, a * o.gap, 1, [5, 8]);
  if (o.lent > 0) seg(ax, ay, bx, by, C.blue, 2.6, a * o.lent, o.p ?? 1);
  if (o.own > 0) seg(ax, ay, bx, by, C.violet, 2.6, a * o.own, o.p ?? 1);
  const f = o.fill || 0;
  rbox(x - 13, y - 13, 26, 26, 6, { fill: '#FFFFFF', fa: a, stroke: f > 0 ? mix(C.mid, C.violet, f) : C.mid, lw: 2, a });
  if (f > 0) rbox(x - 7.5, y - 7.5, 15, 15, 3, { fill: C.violet, fa: a * f });
  label('NEW SITUATION', x, y + 48, a, { size: 15, ls: 2, align: 'center' });
  if (o.x > 0) cross(x + 42, y, 8, C.violet, 2.6, a * o.x);
  if (o.ok > 0) check(x + 44, y, 9, C.violet, 2.6, a, o.ok);
}

/* ======================================================== layout + timing */
const BARS = [.94, .8, .97, .62, .9, .48];                                      // the explanation, as lines of text
const KEYS = [[0, .06, .26], [1, .52, .74], [2, .6, .84], [4, .18, .4], [5, .08, .38]];   // key idea k → idea k on the map: [line, from, to]
const CARD = { x: ML, y: 280, w: 640, h: 340, px: 40, top: 344, lh: 40, bh: 12 };
const BW = CARD.w - 2 * CARD.px;
const S1MAP = { x: 1330, y: 520, s: 1 };
const M4 = { x: 1060, y: 580, s: 1 };
const L1 = {};
const QQ = [], QWORDS = [];

function wordsOnLine(out, line, size, wt, y, words, colOf) {   // a centred line, each word timed to its spoken word
  const ws = line.split(' '), sp = tw('a b', size, wt, FD, -1) - tw('ab', size, wt, FD, -1), wd = ws.map(w => tw(w, size, wt, FD, -1));
  let x = 960 - (wd.reduce((a, b) => a + b, 0) + sp * (ws.length - 1)) / 2;
  ws.forEach((w, k) => { out.push({ w, x, y, size, wt, t: words.shift().s - .04, col: colOf(w) }); x += wd[k] + sp; });
}

function init() {
  const c = (l, w, n) => cue(l, w, n);
  Object.assign(T, {
    ans0: c('L1', 'ai') - .1, ans1: c('L1', 'felt') + .2, erase: 9.25,
    sit: c('L2', 'situation') - .3, apply: c('L2', 'applying'), drain: c('L2', 'discover'), fail: c('L2', 'incomplete'),
    cmp: VO.L2b.start - .45, gapW: c('L2b', 'gap'),
    col: [c('L3a', 'recognizing'), c('L3a', 'understanding'), c('L3a', 'applying')], marks: c('L3a', 'different'),
    veil: c('L3b', 'fluent'), notice: c('L3b', 'notice'),
    s4: 34.45, idf: c('L4', 'identify'), chal: c('L4', 'challenge'), dev: c('L4', 'develop'), use: c('L4', 'use'),
    q: VO.LQ.start, qOut: VO.LQ.end + .35, s5m: VO.L5.start - .35,
    close: c('L5', 'close'), l6: c('L6', 'not'), but: c('L6', 'but'),
  });
  T.pillars = T.close + 1.0; T.logo = c('L6', 'smarter') + .55;
  // scene 1: the explanation streams in, line by line; its key ideas travel into the map
  L1.line = BARS.map((b, k) => T.ans0 + k * .3);
  L1.fly = KEYS.map(([ln, f, to], i) => ({ i, x: CARD.x + CARD.px + BW * (f + to) / 2, y: CARD.top + ln * CARD.lh + CARD.bh / 2, t0: T.ans1 + i * .14, t1: T.ans1 + i * .14 + .7 }));
  L1.arr = L1.fly.map(f => f.t1);
  L1.lit = MAP_E.map(([i, j], e) => Math.max(L1.arr[i], L1.arr[j]) + .05 + e * .04);
  T.complete = Math.max(...L1.lit) + .5;
  // the question and the mission, word by word as they are spoken
  wordsOnLine(QQ, 'How do we know when we truly understand?', 64, 600, 560, VO.LQ.words.slice(), w => w === 'understand?' ? C.violet : C.ink);
  const vw = VO.L6.words.slice();
  wordsOnLine(QWORDS, 'Not AI that thinks for us,', 42, 500, 280, vw, () => C.grey);
  wordsOnLine(QWORDS, 'but AI that makes us smarter.', 62, 600, 362, vw, w => w === 'smarter.' ? C.violet : C.ink);
}

/* ============================================================== header */
const SC = [   // kicker per scene; notes may change within a scene. Times may depend on T.
  { k: '01 · THE FEELING OF UNDERSTANDING', t0: .15, t1: 9.7, notes: [['Illustration · conceptual map, not a neural model', .15, 9.7]] },
  { k: '02 · THE GAP', t0: 10.0, t1: 21.7, notes: [['Illustration · conceptual maps, not neural models', 10.0, 21.7]] },
  { k: '03 · WHY THE GAP STAYS HIDDEN', t0: 21.95, t1: 34.25, notes: [['Conceptual diagrams, not neural activity', 21.95, 34.25]] },
  { k: '04 · CLOSING THE GAP', t0: 34.45, t1: 44.6, notes: [['Hypothetical interaction · a potential approach that requires empirical evaluation', 34.45, 44.6]] },
  { k: '05 · OUR MISSION', t0: 44.85, t1: T => T.logo - .3, notes: [] },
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
  layer(fout(t, T.erase, .5), () => {
    // an AI explanation: fluent, complete-looking text
    const ca = fin(t, .4, .5), bx = CARD.x + CARD.px;
    label('AI EXPLANATION', CARD.x, 250, ca, { col: C.blue });
    rbox(CARD.x, CARD.y, CARD.w, CARD.h, 20, { fill: '#F7F8FB', fa: ca, stroke: C.hair, lw: 1.5, a: ca });
    BARS.forEach((b, k) => {
      const w = BW * b * eio(ramp(t, L1.line[k], L1.line[k] + .42)); if (w < 1) return;
      const y = CARD.top + k * CARD.lh;
      rbox(bx, y, w, CARD.bh, 6, { fill: '#DDE0E8' });
      for (const [ln, f, to] of KEYS) if (ln === k) { const a0 = BW * f, a1 = Math.min(BW * to, w); if (a1 > a0 + 1) rbox(bx + a0, y, a1 - a0, CARD.bh, 6, { fill: C.blue }); }
    });
    // each key idea travels into "your understanding"
    const P = mapPts(S1MAP.x, S1MAP.y, S1MAP.s);
    for (const f of L1.fly) {
      const u = ramp(t, f.t0, f.t1); if (u <= 0 || u >= 1) continue;
      const [nx, ny] = P[f.i], mx = (f.x + nx) / 2, my = Math.min(f.y, ny) - 40;
      for (let j = 5; j >= 0; j--) {
        const e = eio(clamp(u - j * .035)); if (u - j * .035 < 0) continue;
        const x = (1 - e) * (1 - e) * f.x + 2 * (1 - e) * e * mx + e * e * nx, y = (1 - e) * (1 - e) * f.y + 2 * (1 - e) * e * my + e * e * ny;
        dot(x, y, 5 - j * .6, C.blue, Math.min(1, u * 6) * (1 - j / 6));
      }
    }
    const fa = fin(t, T.complete, .5);
    check(S1MAP.x - 92, 712, 9, C.blue, 2.6, fa, eo(ramp(t, T.complete, T.complete + .35)));
    txt('feels complete', S1MAP.x - 72, 720, { size: 24, col: C.grey, a: fa });
  });
}

/* the person's map through scenes 1 and 2: lit by the explanation, then on its own */
function yourMap(t) {
  if (t > 22) return;
  const m1 = eio(ramp(t, 9.35, 10.3)), m2 = eio(ramp(t, T.cmp, T.cmp + .8));
  const x = lerp(lerp(S1MAP.x, 960, m1), 1360, m2), y = lerp(lerp(S1MAP.y, 500, m1), 540, m2), s = lerp(1, .8, m2);
  const u = k => eio(ramp(t, T.drain + k * .12, T.drain + k * .12 + .8));   // without the explanation, the lent blue drains
  const st = mapSt();
  MAP_N.forEach((n, i) => { const p = eo5(ramp(t, L1.arr[i] - .02, L1.arr[i] + .35)); Object.assign(st.n[i], { a: p, sc: lerp(.3, 1, p), v: u(2), fill: i === 3 ? 1 - u(3) : 1 }); });
  MAP_E.forEach((e, k) => {
    const p = eio(ramp(t, L1.lit[k], L1.lit[k] + .45)), v = u(k);
    Object.assign(st.e[k], GAP.includes(k) ? { lent: 1 - v, gap: v, p } : { lent: 1 - v, own: v, p });
  });
  layer(fout(t, 21.5, .4), () => {
    label('YOUR UNDERSTANDING', x, y - 230 * s - 40, fin(t, .6, .5), { align: 'center', col: mix(C.grey, C.violet, Math.max(u(2), m2)) });
    drawMap(x, y, s, st);
    // a new situation: reached with borrowed links, which then fall away
    const sa = win(t, T.sit, T.cmp - .3, .45, .35);
    if (sa > 0) {
      const P = mapPts(x, y, s), rp = eio(ramp(t, T.apply, T.apply + .6)), dr = u(4);
      situation(P[3][0], P[3][1], x + SIT_P[0] * s, y + SIT_P[1] * s, { lent: rp > 0 ? 1 - dr : 0, gap: dr, p: rp, x: fin(t, T.fail, .3) }, sa);
    }
  });
}

/* ================================================================ scene 2 · the gap */
function scene2(t) {
  if (t < T.cmp || t > 22) return;
  // what the AI explained, next to what you understood
  layer(win(t, T.cmp + .25, 21.5, .5, .4), () => {
    const XA = 560, Y = 540, S = .8, em = win(t, T.gapW - .1, 21.3, .35, .4);   // the two links only the AI side has
    label('AI EXPLANATION', XA, Y - 230 * S - 40, 1, { align: 'center', col: C.blue });
    const sa = mapSt();
    MAP_N.forEach((n, i) => Object.assign(sa.n[i], { v: 0 }));
    MAP_E.forEach((e, k) => Object.assign(sa.e[k], { lent: 1, lw: GAP.includes(k) ? 3 + 2.5 * em : 3 }));
    drawMap(XA, Y, S, sa);
  });
  const A = fout(t, 21.5, .4);
  label('THE GAP', 1360, 744, fin(t, T.gapW - .05, .4) * A, { size: 17, col: C.violet, align: 'center' });
  txt('two connections you never built', 1360, 784, { size: 24, col: C.grey, align: 'center', a: fin(t, T.gapW + .35, .4) * A });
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
  label('new situation', x - 18, y + 34, na * .9, { size: 14, ls: 1, align: 'center' });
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


/* ================================================= scene 4 · closing the gap */
const STEPS = ['IDENTIFY', 'CHALLENGE', 'DEVELOP', 'APPLY'], RAILX = [390, 770, 1150, 1530];
function rail(t, a) {
  const st = [T.idf, T.chal, T.dev, T.use], y = 196;
  let prog = 0; st.forEach((s, k) => { if (k > 0) prog += eio(ramp(t, s - .3, s)); });
  seg(RAILX[0], y, RAILX[3], y, C.hair, 2, a);
  seg(RAILX[0], y, lerp(RAILX[0], RAILX[3], prog / 3), y, C.blue, 2, a);
  STEPS.forEach((s, k) => {
    const on = t >= st[k] - .05, cur = on && (k === 3 || t < st[k + 1] - .05), x = RAILX[k];
    dot(x, y, 8, '#FFFFFF', a);
    if (on) dot(x, y, cur ? 7 : 5, C.blue, a); else ring(x, y, 6, C.mid, 2, a);
    if (cur) ring(x, y, 13, C.blue, 1.5, a * .5);
    label(s, x, y + 38, a, { align: 'center', col: cur ? C.ink : on ? C.grey : C.mid });
  });
}
function scene4(t) {
  if (t < 34.3 || t > 45.1) return;
  layer(win(t, T.s4, 44.6, .4, .4), () => {
    rail(t, fin(t, T.s4, .4));
    const M = M4, P = mapPts(M.x, M.y, M.s), ma = fin(t, T.s4 + .1, .5);
    label('YOUR UNDERSTANDING', M.x, M.y - 230 * M.s - 40, ma, { align: 'center', col: C.violet });
    // identify: the AI marks the gap · develop: the person builds the missing links
    const hi = fin(t, T.idf, .45) * fout(t, T.dev + .8, .4);
    const dv = [eio(ramp(t, T.dev + .15, T.dev + .7)), eio(ramp(t, T.dev + .55, T.dev + 1.1))];
    const st = mapSt({ a: ma });
    MAP_E.forEach((e, k) => {
      if (OWN.includes(k)) Object.assign(st.e[k], { own: 1 });
      else { const g = dv[GAP.indexOf(k)]; Object.assign(st.e[k], { gap: 1 - g, gc: mix(GAPC, C.blue, hi), own: g > 0 ? 1 : 0, p: g }); }
    });
    MAP_N.forEach((n, i) => Object.assign(st.n[i], { v: 1, fill: i === 3 ? eo(ramp(t, T.dev + .5, T.dev + .8)) : 1, hi: i === 3 ? hi : 0, hc: C.blue }));
    drawMap(M.x, M.y, M.s, st);
    // status: the gap, then closed (sequenced, never overlapping)
    const gone = fin(t, T.dev + .95, .3), closed = fin(t, T.dev + 1.3, .35), s2 = 'GAP CLOSED · BUILT BY YOU', cw = tw(s2, 16, 500, FM, 3);
    label('THE GAP · 2 MISSING LINKS', M.x, 800, fin(t, T.idf + .35, .4) * (1 - gone), { size: 16, col: C.violet, align: 'center' });
    check(M.x - cw / 2 - 12, 794, 8, C.violet, 2.4, closed, eo(ramp(t, T.dev + 1.3, T.dev + 1.7)));
    label(s2, M.x + 12, 800, closed, { size: 16, col: C.violet, align: 'center' });
    // challenge: the AI asks instead of telling
    const qa = win(t, T.chal - .1, T.dev + .1, .4, .35);
    if (qa > 0) {
      label('AI', ML, 476, qa, { col: C.blue });
      para(wrap('Before I explain: what do you think is missing here?', 36, 500, FS, 520), ML, 532, 48, { size: 36, weight: 500, col: C.ink }, qa);
    }
    // apply: the new situation, reached with your own understanding
    const na = fin(t, T.use - .15, .4);
    if (na > 0) {
      const rp = eio(ramp(t, T.use + .2, T.use + .7));
      situation(P[3][0], P[3][1], M.x + SIT_P[0] * M.s, M.y + SIT_P[1] * M.s,
        { own: rp > 0 ? 1 : 0, p: rp, fill: eo(ramp(t, T.use + .65, T.use + .9)), ok: eo(ramp(t, T.use + .8, T.use + 1.15)) }, na);
    }
  });
}

/* ===================================================== scene 5 · our mission */
function scene5(t) {
  if (t < 44.8) return;
  // the question, word by word as it is spoken
  const qa = fout(t, T.qOut, .4);
  if (qa > 0) for (const q of QQ) { const e = eo(ramp(t, q.t, q.t + .4)); if (e > 0) txt(q.w, q.x, q.y + (1 - e) * 12, { fam: FD, size: q.size, weight: q.wt, ls: -1, col: q.col, a: e * qa }); }
  if (t < T.s5m - .05) return;
  // AI and human, a gap between them; closing it turns the two maps into the Hue Labs mark
  const S = .7, Y = 560, fillE = [eio(ramp(t, T.close + .05, T.close + .5)), eio(ramp(t, T.close + .3, T.close + .75))];
  const m = eio(ramp(t, T.close + .55, T.pillars + .35));             // maps travel into the pillars
  const sides = [{ x0: 560, x1: 884, col: 0, lbl: 'AI', lc: C.blue }, { x0: 1360, x1: 1036, col: 1, lbl: 'HUMAN', lc: C.violet }];
  sides.forEach((sd, j) => {
    const a = fin(t, T.s5m + j * .2, .5) * (1 - eio(ramp(m, .3, .75))); if (a <= .003) return;
    const x = lerp(sd.x0, sd.x1, m), sc = lerp(S, .1, m), y = lerp(Y, 600, m);
    const st = mapSt({ a, r: lerp(8, 4, m) });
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
  const gx0 = lerp(780, 905, m), gx1 = lerp(1140, 1015, m), gA = fin(t, T.s5m + .45, .5) * (1 - ramp(m, 0, .6));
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
    if (t < s.s - .01 || t > s.e + .01) continue;
    const onScreen = (s.s > VO.LQ.start - .3 && s.s < VO.LQ.end) || s.s > T.l6 - .2;   // the question and the mission are set on screen
    if (onScreen) continue;
    const a = Math.min(eo(ramp(t, s.s, s.s + .14)), 1 - ramp(t, s.e - .12, s.e));
    txt(s.text, 960, 1002, { size: 30, weight: 500, col: C.ink, align: 'center', a: a * .82 });
  }
}

/* ================================================================== frame */
function draw(t) {
  X.setTransform(1, 0, 0, 1, 0, 0); LA = 1; X.globalAlpha = 1;
  X.fillStyle = '#FFFFFF'; X.fillRect(0, 0, W, H);
  header(t);
  scene1(t); yourMap(t); scene2(t); scene3(t); scene4(t); scene5(t);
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
  typing: L1.line.flatMap(t0 => [0, .1, .2, .3].map(d => t0 + d)),   // the explanation streaming in
  lit: L1.lit.slice().sort((a, b) => a - b),
  question: [T.q, T.l6, T.but],
});
window.DUR = DUR;
