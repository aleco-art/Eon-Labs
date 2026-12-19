'use strict';
/* Hue Labs — The Illusion of Understanding · 60 s, 1080×1920.
   draw(t) is a pure function of time; tools/render.cjs renders it frame by frame. */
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

/* ------------------------------------------------------------ text helpers */
function typeOn(s, p) { const n = Math.floor([...s].length * clamp(p)); return [...s].slice(0, n).join(''); }
function wrap(s, size, weight, fam, maxW) {
  setFont(size, weight, fam); X.letterSpacing = '0px';
  const lines = []; let cur = '';
  for (const w of s.split(' ')) { const tr = cur ? cur + ' ' + w : w; if (X.measureText(tr).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tr; }
  if (cur) lines.push(cur); return lines;
}
/* words of a paragraph fading in one after another; p in [0,1] across all words, k0 = index of the first word */
function streamLines(lines, x, y, lh, o, p, total, k0) {
  setFont(o.size, o.weight || 400, o.fam || FS); X.letterSpacing = '0px';
  const sp = X.measureText(' ').width; let k = k0;
  lines.forEach((ln, li) => {
    let xx = x;
    for (const w of ln.split(' ')) {
      const a = clamp((p * total - k) * 2.5); k++;
      if (a > 0) txt(w, xx, y + li * lh, { ...o, a: a * (o.a ?? 1) });
      setFont(o.size, o.weight || 400, o.fam || FS); xx += X.measureText(w).width + sp;
    }
  });
  return k;
}
const nWords = lines => lines.reduce((n, l) => n + l.split(' ').length, 0);
function cross(x, y, s, col, lw, a = 1) { seg(x - s, y - s, x + s, y + s, col, lw, a); seg(x + s, y - s, x - s, y + s, col, lw, a); }

/* =================================================== the concept network
   "Your understanding" — a conceptual visualization (not neural activity).
   Layout A is how the idea sits after reading the explanation; layout B after re-learning. */
const CN_NODES = [
  { k: 'GRAVITY', A: [-275, -92], B: [-270, -78], lab: 'up' },
  { k: 'MASS', A: [-252, 92], B: [-270, 78], lab: 'down' },
  { k: 'FORCE', A: [-58, -40], B: [-20, -78], lab: 'up' },
  { k: 'INERTIA', A: [-8, 100], B: [-20, 78], lab: 'down' },
  { k: 'ACCELERATION', A: [222, 20], B: [230, 0], lab: 'right' },
  { k: 'VACUUM', A: [205, -98], B: [230, -102], lab: 'up' },
  { k: 'NEW CASE: MOON', A: [230, 104], B: [230, 104], lab: 'down' },
];
const CN_EDGES = [ // kind: real = the person's own link; miss = only looked present; new = transfer to a new case
  { a: 0, b: 2, kind: 'real', bend: .12 }, { a: 1, b: 2, kind: 'real', bend: -.1 }, { a: 2, b: 4, kind: 'real', bend: .1 },
  { a: 5, b: 4, kind: 'real', bend: .15 }, { a: 1, b: 3, kind: 'miss', bend: .12 }, { a: 3, b: 4, kind: 'miss', bend: -.12 },
  { a: 4, b: 6, kind: 'new', bend: 0 },
];
const CNP = { x: 560, y: 1292, s: 1 };
function cnState(t) {
  const st = {};
  st.a = Math.max(inout(t, 2.85, 21.75, .5, .5), inout(t, 34.45, 48.95, .6, .5));
  st.build = CN_NODES.map((n, i) => i === 6 ? 0 : eo(ramp(t, 3.0 + i * .16, 3.45 + i * .16)));
  st.lit = CN_EDGES.map((e, k) => e.kind === 'new' ? 0 : eio(ramp(t, T.lit0 + k * .3, T.lit0 + .5 + k * .3)));
  st.reveal = eio(ramp(t, T.reveal, T.reveal + 1.1));
  st.form = [eio(ramp(t, T.form0, T.form0 + .7)), eio(ramp(t, T.form0 + .5, T.form0 + 1.2))];
  st.org = eio(ramp(t, T.form0 - .2, T.form0 + 1.4));
  st.diag = inout(t, T.diag, T.explain, .4, .4);
  st.mis = Math.max(inout(t, T.reveal + 1.2, 21.7, .5, .4), inout(t, T.diag + .4, T.explain, .4, .4));
  st.newN = eo(ramp(t, T.case0 + .2, T.case0 + .8));
  st.newE = eio(ramp(t, T.land4 + .2, T.land4 + .9));
  st.act = ramp(t, T.land4 + .8, T.land4 + 1.6);
  return st;
}
function cnPos(i, st, cx = CNP.x, cy = CNP.y, s = CNP.s) {
  const n = CN_NODES[i]; return [cx + lerp(n.A[0], n.B[0], st.org) * s, cy + lerp(n.A[1], n.B[1], st.org) * s];
}
function cnEdgePath(e, st) {
  const [x1, y1] = cnPos(e.a, st), [x2, y2] = cnPos(e.b, st);
  return mkPath(curve(x1, y1, x2, y2, e.bend * (1 - .75 * st.org), 22));
}
function drawCN(t, st) {
  if (st.a <= .003) return;
  layer(st.a, () => {
    const miss = [];
    CN_EDGES.forEach((e, k) => {
      const P = cnEdgePath(e, st), lit = st.lit[k], ill = lit * (1 - st.reveal); // ill: lit by the explanation (the illusion)
      if (e.kind === 'new') {
        if (st.newN > 0) {
          poly(pSub(P, 0, 1, 12), C.blue, 2, .5 * st.newN * (1 - st.newE), [4, 6]);
          if (st.newE > 0) poly(pSub(P, 0, st.newE, 12), C.violet, 3.5, .9);
        }
        return;
      }
      if (ill > 0) poly(pSub(P, 0, 1, 22), C.blue, 12, .1 * ill); // halo
      if (e.kind === 'real') {
        if (lit > 0) poly(pSub(P, 0, lit, 22), mix(C.violet, C.blue, ill), 3.5, .9);
        const hi = st.mis * ((k === 1 || k === 2) ? 1 : 0);
        if (hi > 0) { // the path the misconception runs along
          poly(pSub(P, 0, 1, 22), C.violet, 9, .14 * hi);
          const u = (t * .8 + k * .5) % 1, [px, py] = pAt(P, u); dot(px, py, 5, C.violet, hi * Math.sin(u * Math.PI));
        }
        return;
      }
      // a link that only looked present
      const f = st.form[k - 4];
      if (ill > 0) poly(pSub(P, 0, lit, 22), C.blue, 3.5, .9 * ill);
      const gone = st.reveal * (1 - f);
      if (gone > 0) {
        poly(pSub(P, 0, .3, 8), C.violet, 3, .75 * gone, [7, 6]); poly(pSub(P, .7, 1, 8), C.violet, 3, .75 * gone, [7, 6]);
        miss.push({ P, a: gone });
      }
      if (f > 0) poly(pSub(P, 0, f, 22), C.violet, 3.5, .9);
    });
    // flow once everything is connected
    if (st.act > 0) CN_EDGES.forEach((e, k) => {
      if (e.kind === 'new' && st.newE < 1) return;
      const P = cnEdgePath(e, st);
      for (let j = 0; j < 2; j++) { const u = (t * .5 + j * .5 + k * .17) % 1, [x, y] = pAt(P, u); dot(x, y, 3.6, C.violet, st.act * Math.sin(u * Math.PI)); }
    });
    // nodes and labels
    CN_NODES.forEach((n, i) => {
      const b = i === 6 ? st.newN : st.build[i]; if (b <= 0) return;
      const [x, y] = cnPos(i, st), ill = (st.lit[0] > 0 ? 1 : 0) * (1 - st.reveal) * (i === 6 ? 0 : 1);
      if (i === 6 && st.newE < 1) { ring(x, y, 11 * b, C.blue, 2.5, b, [4, 4]); }
      else {
        dot(x, y, 10 * eo5(b), mix(C.violet, C.blue, ill));
        if (ill > 0) ring(x, y, 18, C.blue, 1.5, .35 * ill * b);
      }
      const lx = n.lab === 'right' ? x + 24 : x, ly = n.lab === 'up' ? y - 24 : n.lab === 'down' ? y + 42 : y + 8;
      txt(n.k, lx, ly, { fam: FM, size: 23, weight: 500, col: i === 6 ? C.blue : C.ink, ls: 1, align: n.lab === 'right' ? 'left' : 'center', a: b });
    });
    // gap markers on the missing links
    for (const m of miss) {
      const [x, y] = pAt(m.P, .5), pulse = 1 + .25 * st.diag * Math.sin(t * 7);
      dot(x, y, 16 * pulse, '#fff', m.a); ring(x, y, 16 * pulse, C.violet, 2.2, m.a, [4, 3]);
      txt('?', x, y + 8, { size: 22, weight: 600, col: C.violet, align: 'center', a: m.a });
      if (st.diag > 0) ring(x, y, 16 + 14 * ((t * 1.5) % 1), C.violet, 1.5, st.diag * m.a * (1 - (t * 1.5) % 1));
    }
  });
}
/* the network's caption row: what it is, and its current state */
function cnStatus(t) {
  const a = Math.max(inout(t, 2.9, 21.7, .5, .5), inout(t, 34.45, 48.95, .6, .5)); if (a <= .003) return;
  const y = 1126;
  txt('YOUR UNDERSTANDING', 80, y, { fam: FM, size: 22, weight: 500, col: C.violet, ls: 2, a });
  const S = [
    [T.complete, T.reveal, 'feels complete ✓', C.blue],
    [T.reveal + .2, T.reveal + 1.3, 'missing connections', C.violet],
    [T.reveal + 1.3, 21.8, 'assumes: heavier → more force → faster', C.violet],
    [34.5, T.diag + .4, 'missing connections', C.violet],
    [T.diag + .4, T.explain, 'assumes: heavier → more force → faster', C.violet],
    [T.explain + .1, T.land4 + .7, 'reorganizing connections…', C.grey],
    [T.land4 + .7, 49.2, 'connected — applied to a new case ✓', C.blue],
  ];
  for (const [t0, t1, s, col] of S) {
    const e = inout(t, t0, t1, .3, .3); if (e <= 0) continue;
    txt(s, 1000, y, { fam: FM, size: 22, col, align: 'right', a: a * e });
  }
}

/* ============================================================ timing */
const T = {};
let QWORDS = [];
const Q1 = 'Why do heavier objects fall at the same rate as lighter objects in a vacuum?';
const A1 = 'Gravity pulls harder on a heavier object, but a heavier object also has more inertia. The two effects cancel exactly:';
const A1F = 'a = F/m = mg/m = g';
const A2 = 'So in a vacuum, every object falls with the same acceleration.';
const G_EARTH = 9.81, G_MOON = 1.62;
let QL = [], AL1 = [], AL2 = [];

function init() {
  const c = (l, w, n) => cue(l, w, n);
  Object.assign(T, {
    q0: .95, ans0: c('L1', 'generated') - .1, ans1: c('L1', 'felt') + .2, lit0: c('L1', 'explanation') + .55, complete: c('L1', 'completely'),
    erase: 9.4, sim2: c('L2', 'encounter') - .1, ask2: c('L2', 'situation'), tap2: c('L2', 'applying'), rel2: c('L2', 'incomplete') - Math.sqrt(2 * 2.0 / G_EARTH) * 3,
    reveal: c('L2', 'incomplete') + .35,
    col: [c('L3a', 'recognizing'), c('L3a', 'understanding'), c('L3a', 'applying')], marks: c('L3a', 'different'), veil: c('L3b', 'fluent'), notice: c('L3b', 'notice'),
    s4: 34.45, tap4a: 35.15, rel4a: 35.4, diag: c('L4', 'gaps') + .2, explain: c('L4', 'help') - .1, form0: c('L4', 'develop'),
    case0: c('L4', 'use') + .3, tap4b: 45.0, rel4b: 45.4,
    explore: c('L5', 'explore'), verify: c('L5', 'verify'), q5: c('L5', 'understanding') - .05,
  });
  T.land2 = T.rel2 + 3 * Math.sqrt(2 * 2.0 / G_EARTH);
  T.land4a = T.rel4a + 2 * Math.sqrt(2 * 2.0 / G_EARTH);
  T.land4 = T.rel4b + Math.sqrt(2 * 1.6 / G_MOON);
  QL = wrap(Q1, 31, 500, FS, 780);
  AL1 = wrap(A1, 28, 400, FS, 880); AL2 = wrap(A2, 28, 400, FS, 880);
  // closing question, word by word
  const Q = [['How', 'do', 'we', 'know', 'when'], ['we', 'truly', 'understand?']];
  let wi = 0;
  Q.forEach((ln, li) => {
    const sp = tw('a b', 70, 600, FD, -1) - tw('ab', 70, 600, FD, -1), ws = ln.map(w => tw(w, 70, 600, FD, -1));
    let x = 540 - (ws.reduce((a, b) => a + b, 0) + sp * (ln.length - 1)) / 2;
    ln.forEach((w, k) => { QWORDS.push({ w, x, y: 624 + li * 86, t: T.q5 + wi++ * .12, hi: w === 'truly' || w === 'understand?' }); x += ws[k] + sp; });
  });
}

/* ================================================================ header */
const SC = [
  { k: 'PERCEPTION', title: 'The feeling of understanding', note: 'A hypothetical example · networks are conceptual, not neural.', t0: .3, t1: 9.7 },
  { k: 'THE UNEXPECTED TEST', title: 'A new situation', note: 'Simulated vacuum: no air resistance.', t0: 10.0, t1: 21.6 },
  { k: 'THE COGNITIVE GAP', title: 'Recognition → Comprehension → Application', note: 'Conceptual visualization · not neural activity.', t0: 21.95, t1: 34.3 },
  { k: 'RETHINKING AI COMMUNICATION', title: 'Predict, test, then explain', note: 'A potential approach — it needs empirical evaluation.', t0: 34.45, t1: 48.85 },
  { k: 'THE RESEARCH QUESTION', title: 'Same outline, different inside', note: '', t0: 49.1, t1: 99, tt1: 55.1 },
];
function header(t) {
  layer(eo(ramp(t, .05, .6)), () => {
    txt('HUE LABS', 80, 226, { fam: FM, size: 24, weight: 500, ls: 6, col: C.ink });
    const b = [0, 9.85, 21.8, 34.4, 49.0, 99], idx = b.findIndex((x, i) => t >= x && t < b[i + 1]);
    const fa = Math.min(ramp(t, b[idx] + .05, b[idx] + .4), 1 - ramp(t, b[idx + 1] - .3, b[idx + 1]));
    txt(`0${idx + 1} / 05`, 1000, 226, { fam: FM, size: 24, col: C.grey, ls: 2, align: 'right', a: idx === 0 ? 1 - ramp(t, 9.55, 9.85) : fa });
    seg(80, 254, 1000, 254, C.hair, 2, 1, eo(ramp(t, .05, .9)));
    seg(80, 254, 1000, 254, C.blue, 2.5, 1, clamp(t / DUR));
  });
}
function titles(t) {
  SC.forEach(S => {
    const ain = eo(ramp(t, S.t0, S.t0 + .7)), aout = 1 - eio(ramp(t, S.t1 - .45, S.t1));
    const a = Math.min(ain, aout); if (a <= .003) return;
    const dy = (1 - ain) * 16 - (1 - aout) * 10;
    layer(a, () => {
      dot(86, 341 + dy, 6, C.blue);
      txt(S.k, 104, 350 + dy, { fam: FM, size: 26, weight: 500, col: C.blue, ls: 4 });
      if (S.title && t < (S.tt1 || 99)) {
        const ta = S.tt1 ? 1 - eio(ramp(t, S.tt1 - .45, S.tt1)) : 1;
        const size = Math.min(62, 62 * 920 / tw(S.title, 62, 600, FD, -1)), e = eo(ramp(t, S.t0 + .08, S.t0 + .85));
        txt(S.title, 78, 436 + dy + (1 - e) * 18, { fam: FD, size, weight: 600, col: C.ink, a: e * ta, ls: -1 });
      }
      if (S.note) txt(S.note, 80, 490 + dy, { size: 26, col: C.grey, a: eo(ramp(t, S.t0 + .3, S.t0 + 1)) });
    });
  });
}

/* ======================================================= the AI interface */
function frameY(t) { return t < 30 ? 520 : 610; }
function iface(t) {
  const a = Math.max(inout(t, .55, 21.75, .55, .5), inout(t, 34.45, 48.95, .55, .5)); if (a <= .003) return;
  const y0 = frameY(t);
  layer(a, () => {
    rbox(60, y0, 960, 1100 - y0, 22, { stroke: C.hair, lw: 2, fill: '#fff' });
    drawAI(96, y0 + 36, .13, t, { build: 1, act: .6 });
    txt('AI ASSISTANT', 124, y0 + 44, { fam: FM, size: 21, weight: 500, col: C.blue, ls: 2 });
    txt('hypothetical example', 996, y0 + 44, { fam: FM, size: 20, col: C.grey, align: 'right' });
    seg(60, y0 + 68, 1020, y0 + 68, C.hair, 1.5);
  });
}

/* ================================================================ scene 1 */
function scene1(t) {
  if (t > 10.6) return;
  const out = 1 - eio(ramp(t, T.erase, T.erase + .7));
  // the question (typed by the person)
  const qa = eo(ramp(t, T.q0 - .2, T.q0 + .2));
  const bw = Math.max(...QL.map(l => tw(l, 31, 500))) + 48, bx = 996 - bw, by = 606, bh = 64 + QL.length * 42 + 10;
  layer(qa * Math.min(1, out + .0), () => {
    rbox(bx, by, bw, bh, 20, { fill: '#F6F2FF', stroke: '#D9C8FB', lw: 2 });
    txt('YOU', bx + 24, by + 36, { fam: FM, size: 18, weight: 500, col: C.violet, ls: 2 });
    const tot = Q1.length; let used = 0;
    QL.forEach((ln, i) => { txt(typeOn(ln, ((t - T.q0) / (tot * .018) * tot - used) / ln.length), bx + 24, by + 80 + i * 42, { size: 31, weight: 500, col: C.ink }); used += ln.length + 1; });
  });
  // the AI's explanation: fluent, complete, correct
  const ay = by + bh + 18, p = ramp(t, T.ans0, T.ans1), n1 = nWords(AL1), n2 = nWords(AL2), N = n1 + 1 + n2;
  if (t >= T.ans0 - .3) layer(out, () => {
    dot(96, ay + 16, 7, C.blue, eo(ramp(t, T.ans0 - .3, T.ans0)));
    txt('AI', 112, ay + 23, { fam: FM, size: 18, weight: 500, col: C.blue, ls: 2, a: eo(ramp(t, T.ans0 - .3, T.ans0)) });
    let k = streamLines(AL1, 88, ay + 62, 38, { size: 28, col: C.ink }, p, N, 0);
    const fy = ay + 62 + AL1.length * 38 + 14, fa = clamp((p * N - k) * 2.5); k++;
    if (fa > 0) txt(A1F, 88, fy, { fam: FM, size: 32, weight: 500, col: C.blue, a: fa });
    streamLines(AL2, 88, fy + 50, 38, { size: 28, col: C.ink }, p, N, k);
  });
  // information flowing from the AI into the person's concept network
  const ai = { x: 150, y: CNP.y }, aa = inout(t, 2.7, 10.3, .5, .6);
  if (aa > 0) {
    drawAI(ai.x, ai.y, .4, t, { a: aa, build: ramp(t, 2.7, 3.6), act: 1 });
    txt('AI', ai.x, ai.y + 86, { fam: FM, size: 20, weight: 500, col: C.blue, ls: 2, align: 'center', a: aa });
    const st = cnState(t);
    CN_NODES.forEach((n, i) => {
      if (i === 6) return;
      const [x, y] = cnPos(i, st);
      stream(mkPath(curve(ai.x + 52, ai.y, x - 12, y, (i % 2 ? .18 : -.18), 18)), t,
        { t0: T.lit0 - .6, t1: T.complete + .6, rate: 2.2, dur: .9, col: C.blue, r: 3.4, seed: i * 13, a: aa });
    });
  }
}

/* ================================================================ physics */
/* exact free fall from rest: distance d(τ) = ½·g·τ² until the floor; τ is physical time, screen time = τ × slow */
function fallTime(Hm, g) { return Math.sqrt(2 * Hm / g); }
function drawObj(kind, x, yb, a = 1) { // yb = lowest point of the object
  if (a <= .003) return;
  if (kind === 's1' || kind === 's5') {
    const r = 34, heavy = kind === 's5';
    dot(x, yb - r, r, heavy ? C.ink : '#E9EDFF', a); ring(x, yb - r, r, heavy ? C.ink : C.blue, 2.5, a);
    txt(heavy ? '5 kg' : '1 kg', x, yb - r + 8, { size: 21, weight: 600, col: heavy ? '#fff' : C.blue, align: 'center', a });
  } else if (kind === 'hammer') {
    rbox(x - 4, yb - 64, 8, 46, 3, { fill: '#6B4F2A', a });           // handle
    rbox(x - 24, yb - 20, 48, 20, 4, { fill: C.ink, a });              // head (falls head-down)
  } else if (kind === 'feather') {
    ga(a); X.fillStyle = '#B9A2F2'; X.strokeStyle = C.violet; X.lineWidth = 2;
    X.beginPath(); X.moveTo(x, yb); X.quadraticCurveTo(x + 22, yb - 34, x, yb - 70); X.quadraticCurveTo(x - 22, yb - 34, x, yb); X.fill(); X.stroke();
    seg(x, yb + 2, x, yb - 70, C.violet, 1.6, a);
  }
}
/* o: { x, y, w, h, floor, H (m), g, slow, rel, objs: [[dx, kind]], label } */
function chamber(t, o) {
  const { x, y, w, h, floor } = o, drop = o.drop, y0b = floor - drop, ppm = drop / o.H;
  const Tf = fallTime(o.H, o.g), tau = clamp((t - o.rel) / o.slow, 0, Tf), d = .5 * o.g * tau * tau;
  rbox(x, y, w, h, 16, { fill: '#F7F8FC', stroke: C.hair, lw: 2 });
  txt(o.label, x + 20, y + h - 13, { fam: FM, size: 20, col: C.grey, ls: .5 });
  seg(x + 16, floor, x + w - 16, floor, C.ink, 3);
  // release: each object rests on a small shelf that swings away
  const pl = eio(ramp(t, o.rel - .12, o.rel + .1));
  for (const [ox] of o.objs) seg(x + ox - 34 + 46 * pl, y0b + 3, x + ox + 34 + 46 * pl, y0b + 3, C.mid, 4, 1 - pl);
  if (o.timer) txt(`t = ${tau.toFixed(2)} s`, x + 20, y + 36, { fam: FM, size: 20, weight: 500, col: C.ink, a: eo(ramp(t, o.rel - .3, o.rel)) });
  // height
  const dx = x + 34;
  seg(dx, y0b, dx, floor, C.mid, 1.5); seg(dx - 7, y0b, dx + 7, y0b, C.mid, 1.5); seg(dx - 7, floor, dx + 7, floor, C.mid, 1.5);
  txt(`${o.H.toFixed(1)} m`, dx + 10, (y0b + floor) / 2 + 7, { fam: FM, size: 21, col: C.grey });
  // stroboscopic trail: equal time steps → growing spacing (constant acceleration)
  if (t > o.rel) for (let k = 1; k < 8; k++) {
    const tk = Tf * k / 8; if (tk > tau) break;
    for (const [ox, kind] of o.objs) {
      const gy = y0b + .5 * o.g * tk * tk * ppm;
      if (kind[0] === 's') ring(x + ox, gy - 34, 34, kind === 's5' ? C.ink : C.blue, 1.6, .28);
      else drawObj(kind, x + ox, gy, .14);
    }
  }
  for (const [ox, kind] of o.objs) drawObj(kind, x + ox, y0b + d * ppm, 1);
  return { tau, Tf, landed: t >= o.rel + Tf * o.slow };
}
/* stacked answer buttons with a tap and a verdict */
function options(t, x, y, w, labels, o) {
  const bh = o.bh || 58, gap = o.gap ?? 14;
  labels.forEach((lb, i) => {
    const yy = y + i * (bh + gap), e = eo(ramp(t, o.t0 + i * .1, o.t0 + .4 + i * .1)); if (e <= 0) return;
    const sel = i === o.sel ? eo(ramp(t, o.tap, o.tap + .2)) : 0;
    const res = eo(ramp(t, o.res, o.res + .3)), right = i === o.correct;
    const stroke = right && res > 0 ? mix(sel > 0 ? C.violet : C.hair, C.blue, res) : sel > 0 ? C.violet : C.hair;
    rbox(x, yy, w, bh, 14, { fill: sel > 0 ? '#F4EEFF' : '#fff', stroke, lw: 2 + sel, a: e });
    txt(lb, x + 22, yy + bh / 2 + 10, { size: 27, weight: 500, col: sel > 0 ? C.violet : C.ink, a: e });
    if (res > 0 && right) { ring(x + w - 30, yy + bh / 2, 15, C.blue, 2.2, res); check(x + w - 30, yy + bh / 2, 7, C.blue, 2.6, res, res); }
    if (res > 0 && sel > 0 && !right) cross(x + w - 30, yy + bh / 2, 9 * res, C.violet, 3, res);
    if (i === o.sel) { // the person's tap
      const tp = ramp(t, o.tap - .3, o.tap + .5);
      if (tp > 0 && tp < 1) { dot(x + w * .72, yy + bh / 2, 15, C.violet, .25 * Math.sin(tp * Math.PI)); ring(x + w * .72, yy + bh / 2, 15 + 30 * ramp(tp, .35, 1), C.violet, 2, (1 - ramp(tp, .35, 1)) * (tp > .35 ? 1 : 0)); }
    }
  });
}

/* ================================================================ scene 2 */
function scene2(t) {
  if (t < 9.8 || t > 22.3) return;
  const A = Math.min(eo(ramp(t, T.sim2 - .2, T.sim2 + .5)), 1 - eio(ramp(t, 21.2, 21.8)));
  const dim = 1 - .55 * eio(ramp(t, T.reveal, T.reveal + .6));
  layer(A * dim, () => {
    const r = chamber(t, { x: 84, y: 612, w: 490, h: 470, floor: 1040, drop: 318, H: 2.0, g: G_EARTH, slow: 3, rel: T.rel2,
      objs: [[175, 's1'], [345, 's5']], label: 'VACUUM CHAMBER · NO AIR' });
    const qa = eo(ramp(t, T.ask2, T.ask2 + .4));
    txt('Which sphere reaches', 604, 664, { size: 31, weight: 600, col: C.ink, a: qa });
    txt('the ground first?', 604, 704, { size: 31, weight: 600, col: C.ink, a: qa });
    options(t, 604, 744, 392, ['1 kg sphere', '5 kg sphere', 'Same time'], { t0: T.ask2 + .2, sel: 1, tap: T.tap2, res: T.land2 + .05, correct: 2 });
    const ra = eo(ramp(t, T.land2 + .1, T.land2 + .5));
    txt('Both land together.', 604, 996, { size: 28, weight: 600, col: C.blue, a: ra });
    const fa = eo(ramp(t, T.rel2 - .3, T.rel2));
    txt(`t = ${r.tau.toFixed(2)} s`, 604, 1046, { fam: FM, size: 22, weight: 500, col: C.ink, a: fa });
    txt('slow motion ×3', 996, 1046, { fam: FM, size: 20, col: C.grey, align: 'right', a: fa * (1 - ra * .0) });
  });
}

/* ================================================================ scene 3 */
const COLS3 = [
  { name: 'RECOGNITION', desc: ['Identifying', 'familiar', 'information'], q: ['Seen it', 'before?'], mark: 'ok' },
  { name: 'COMPREHENSION', desc: ['Understanding', 'the underlying', 'relationships'], q: ['Can explain', 'why?'], mark: 'q' },
  { name: 'APPLICATION', desc: ['Transferring', 'knowledge to a', 'new situation'], q: ['Can predict', 'a new case?'], mark: 'no' },
];
const MN = [[-88, -70], [-92, 58], [0, -92], [4, 30], [92, -34], [78, 82]];      // mini network nodes
const ME = [[0, 2], [1, 3], [2, 3], [2, 4], [3, 4], [3, 5], [4, 5], [0, 1]];       // relational links
const MX = [52, 148];                                                              // a new situation (application)
function miniNet(t, i, cx, cy, tau, veil) {
  const under = 1 - .75 * veil;
  layer(under, () => {
    // nodes: familiar items light up
    MN.forEach(([x, y], k) => {
      const e = eo5(ramp(tau, .1 + k * .1, .4 + k * .1));
      dot(cx + x, cy + y, 9 * e, C.violet);
      if (i === 0) { const pu = ramp(tau, .2 + k * .15, .9 + k * .15); if (pu > 0 && pu < 1) ring(cx + x, cy + y, 9 + 18 * pu, C.violet, 1.5, 1 - pu); ring(cx + x, cy + y, 16, C.violet, 1.5, .3 * e); }
    });
    if (i === 0) return; // familiar items, but no links between them
    ME.forEach(([a, b], k) => { const p = eio(ramp(tau, .5 + k * .12, .9 + k * .12)); const [x1, y1] = MN[a], [x2, y2] = MN[b]; seg(cx + x1, cy + y1, cx + x2, cy + y2, C.violet, 3, .85, p); });
    const chain = mkPath([MN[0], MN[2], MN[3], MN[4], MN[5]].map(([x, y]) => [cx + x, cy + y]));
    if (tau > 1.6) for (let j = 0; j < 3; j++) { const u = ((tau - 1.6) * .45 + j / 3) % 1, [x, y] = pAt(chain, u); dot(x, y, 4.5, C.blue, Math.sin(u * Math.PI)); }
    if (i === 2) { // reaching a new situation
      const ne = eo(ramp(tau, 1.4, 1.8)), le = eio(ramp(tau, 1.8, 2.4)), [nx, ny] = [cx + MX[0], cy + MX[1]];
      ring(nx, ny, 14, C.blue, 2.5, ne, le < 1 ? [4, 4] : null);
      seg(cx + MN[5][0], cy + MN[5][1], lerp(cx + MN[5][0], nx, le), lerp(cy + MN[5][1], ny, le), C.blue, 3, .9);
      if (le >= 1) { dot(nx, ny, 9, C.blue); const u = ((tau - 2.4) * .8) % 1; dot(lerp(cx + MN[5][0], nx, u), lerp(cy + MN[5][1], ny, u), 4.5, C.blue, Math.sin(u * Math.PI)); }
      txt('new case', nx - 24, ny + 7, { fam: FM, size: 20, col: C.blue, align: 'right', a: ne });
    }
  });
  // a fluent explanation lays the same complete-looking pattern over all three
  if (veil > 0) layer(veil, () => {
    ME.forEach(([a, b]) => { const [x1, y1] = MN[a], [x2, y2] = MN[b]; seg(cx + x1, cy + y1, cx + x2, cy + y2, C.blue, 12, .09); seg(cx + x1, cy + y1, cx + x2, cy + y2, C.blue, 3, .8); });
    MN.forEach(([x, y]) => { dot(cx + x, cy + y, 10, C.blue); ring(cx + x, cy + y, 18, C.blue, 1.5, .35); });
  });
}
function scene3(t) {
  if (t < 21.6 || t > 34.9) return;
  const A = Math.min(eo(ramp(t, 21.9, 22.5)), 1 - eio(ramp(t, 34.15, 34.75)));
  const veil = eio(ramp(t, T.veil, T.veil + 1.3)) * (1 - .35 * eio(ramp(t, T.notice, T.notice + .5)));
  layer(A, () => {
    COLS3.forEach((cd, i) => {
      const x0 = 80 + i * 315, cx = x0 + 145, t0 = T.col[i], e = eo(ramp(t, t0 - .15, t0 + .45)); if (e <= 0) return;
      layer(e, () => {
        const y = 560 + (1 - e) * 20;
        rbox(x0, y, 290, 760, 18, { stroke: C.hair, lw: 2, fill: '#fff' });
        txt(`0${i + 1}`, x0 + 20, y + 46, { fam: FM, size: 21, weight: 500, col: C.blue });
        txt(cd.name, x0 + 56, y + 46, { fam: FM, size: 21, weight: 500, col: C.ink, ls: 1 });
        if (i < 2) txt('→', x0 + 290 + 12, y + 46, { size: 24, weight: 600, col: C.blue, align: 'center' });
        miniNet(t, i, cx, y + 240, t - t0, veil);
        cd.desc.forEach((ln, k) => txt(ln, cx, y + 440 + k * 36, { size: 27, weight: 500, col: C.ink, align: 'center' }));
        seg(x0 + 24, y + 556, x0 + 266, y + 556, C.hair, 1.5);
        const me = eo(ramp(t, T.marks + i * .3, T.marks + .4 + i * .3));
        txt('IN OUR EXAMPLE', cx, y + 596, { fam: FM, size: 18, col: C.grey, ls: 2, align: 'center', a: me });
        cd.q.forEach((ln, k) => txt(ln, cx, y + 636 + k * 32, { size: 25, col: C.ink, align: 'center', a: me }));
        const my = y + 712;
        if (cd.mark === 'ok') { ring(cx, my, 22, C.blue, 2.5, me); check(cx, my, 10, C.blue, 3, me, me); }
        else if (cd.mark === 'q') { ring(cx, my, 22, C.violet, 2.5, me, [5, 4]); txt('?', cx, my + 9, { size: 26, weight: 600, col: C.violet, align: 'center', a: me }); }
        else { ring(cx, my, 22, C.violet, 2.5, me); cross(cx, my, 8, C.violet, 3, me); }
      });
    });
    // the fluent explanation, spanning all three
    if (veil > 0) layer(veil, () => {
      seg(110, 650, 970, 650, C.blue, 2, .5);
      const w = tw('FLUENT EXPLANATION', 18, 500, FM, 3) + 28;
      rbox(540 - w / 2, 636, w, 28, 14, { fill: '#fff' });
      txt('FLUENT EXPLANATION', 540, 657, { fam: FM, size: 18, weight: 500, col: C.blue, ls: 3, align: 'center' });
    });
  });
}

/* ================================================================ scene 4 */
const STEPS = ['PREDICT', 'SIMULATE', 'DIAGNOSE', 'EXPLAIN', 'NEW CASE'];
function stepAt(t) { const b = [T.s4, T.rel4a - .1, T.diag, T.explain, T.case0]; let k = -1; b.forEach((x, i) => { if (t >= x) k = i; }); return { k, b }; }
function aiBubble(x, y, w, lines, a, o = {}) {
  if (a <= .003) return;
  const lh = 40, h = 30 + lines.length * lh;
  rbox(x, y, w, h, 18, { fill: o.fill || '#F2F5FF', stroke: o.stroke || '#C9D3FF', lw: 2, a });
  lines.forEach((ln, i) => txt(ln, x + 22, y + 46 + i * lh, { size: 28, weight: o.weight || 500, col: o.col || C.ink, a }));
  return h;
}
function scene4(t) {
  if (t < 34.2 || t > 49.3) return;
  const A = Math.min(eo(ramp(t, 34.4, 35.0)), 1 - eio(ramp(t, 48.5, 49.0)));
  const { k: step, b } = stepAt(t);
  layer(A, () => {
    // step tracker
    const xs = STEPS.map((_, i) => 140 + i * 200);
    seg(xs[0], 548, xs[4], 548, C.hair, 3);
    if (step >= 0) seg(xs[0], 548, lerp(xs[0], xs[4], clamp((step + eio(ramp(t, b[step], b[step] + .5)) - 1) / 4)), 548, C.blue, 3);
    STEPS.forEach((s, i) => {
      const on = i === step, done = i < step;
      dot(xs[i], 548, on ? 11 : 8, on || done ? C.blue : '#fff'); ring(xs[i], 548, on ? 11 : 8, on || done ? C.blue : C.mid, 2);
      txt(s, xs[i], 590, { fam: FM, size: 21, weight: on ? 500 : 400, col: on ? C.blue : done ? C.ink : C.grey, ls: 1, align: 'center' });
    });
    // left half: the chamber, then the principle, then the Moon
    const ch1 = 1 - eio(ramp(t, T.explain - .1, T.explain + .3)), pr = inout(t, T.explain + .1, T.case0 - .05, .4, .35), ch2 = eo(ramp(t, T.case0 + .1, T.case0 + .6));
    if (ch1 > 0) layer(ch1, () => chamber(t, { x: 84, y: 690, w: 400, h: 400, floor: 1052, drop: 286, H: 2.0, g: G_EARTH, slow: 2, rel: T.rel4a,
      objs: [[150, 's1'], [300, 's5']], label: 'VACUUM · SLOW MOTION ×2' }));
    if (pr > 0) layer(pr, () => principle(t, t - T.explain));
    if (ch2 > 0) layer(ch2, () => {
      chamber(t, { x: 84, y: 690, w: 400, h: 400, floor: 1052, drop: 250, H: 1.6, g: G_MOON, slow: 1, rel: T.rel4b, timer: 1,
        objs: [[210, 'hammer'], [320, 'feather']], label: 'MOON · NO AIR · g = 1.62 m/s²' });
    });
    // right half: the conversation
    const X0 = 508, BW = 488;
    const p1 = inout(t, T.s4 + .2, T.diag, .4, .35);
    if (p1 > 0) layer(p1, () => {
      aiBubble(X0, 694, BW, ['Before I explain anything:', 'which sphere lands first?'], eo(ramp(t, T.s4 + .2, T.s4 + .6)));
      options(t, X0, 830, BW, ['1 kg sphere', '5 kg sphere', 'Same time'], { t0: T.s4 + .5, sel: 1, tap: T.tap4a, res: T.land4a + .05, correct: 2 });
      txt('Both land together.', X0, 1060, { size: 27, weight: 600, col: C.blue, a: eo(ramp(t, T.land4a + .1, T.land4a + .5)) });
    });
    const p3 = inout(t, T.diag + .1, T.explain, .4, .35);
    if (p3 > 0) layer(p3, () => {
      pill('MISCONCEPTION', X0, 716, { col: C.violet, fill: '#F4EEFF', fa: 1, size: 19 });
      aiBubble(X0, 756, BW, ['You expected the heavier', 'sphere to land first.'], 1);
      aiBubble(X0, 886, BW, ['That assumes more force', 'always means faster', 'falling. What resists it?'], eo(ramp(t, T.diag + .9, T.diag + 1.3)));
    });
    const p4 = inout(t, T.explain + .2, T.case0 - .05, .4, .35);
    if (p4 > 0) layer(p4, () => {
      const rows = [['5× the mass', '→ 5× the pull of gravity', C.violet], ['but also', '5× the inertia', C.ink], ['so a = F/m = g', 'for both spheres', C.blue]];
      rows.forEach(([a1, a2, col], i) => {
        const e = eo(ramp(t, T.explain + .3 + i * .55, T.explain + .7 + i * .55)), y = 724 + i * 118;
        rbox(X0, y, BW, 100, 16, { stroke: C.hair, lw: 2, fill: '#fff', a: e });
        txt(a1, X0 + 24, y + 42, { size: 28, weight: 600, col, a: e });
        txt(a2, X0 + 24, y + 80, { size: 27, col: C.ink, a: e });
      });
    });
    const p5 = eo(ramp(t, T.case0 + .1, T.case0 + .5));
    if (p5 > 0) layer(p5, () => {
      aiBubble(X0, 694, BW, ['New situation: a hammer and', 'a feather, dropped on the', 'Moon. Which lands first?'], 1);
      options(t, X0, 864, BW, ['The hammer', 'The feather', 'Same time'], { t0: T.case0 + .5, sel: 2, tap: T.tap4b, res: T.land4 + .05, correct: 2, bh: 54, gap: 10 });
      const ok = eo(ramp(t, T.land4 + .1, T.land4 + .5));
      txt('Correct — without any hint.', X0, 1082, { size: 27, weight: 600, col: C.blue, a: ok });
    });
  });
}
/* the principle: gravity's pull grows with mass, and so does inertia */
function principle(t, tau) {
  const x = 84, y = 690, w = 400, h = 400;
  rbox(x, y, w, h, 16, { fill: '#F7F8FC', stroke: C.hair, lw: 2 });
  txt('WHY THEY FALL TOGETHER', x + 20, y + 36, { fam: FM, size: 20, col: C.grey, ls: .5 });
  const S = [[x + 120, 's1', 1], [x + 290, 's5', 5]], sy = y + 150;
  S.forEach(([sx, kind, m], i) => {
    drawObj(kind, sx, sy + 34, 1);
    const f = eio(ramp(tau, .3 + i * .15, .8 + i * .15)), L = 26 * m * f;       // force ∝ mass
    if (L > 2) { seg(sx, sy + 40, sx, sy + 40 + L, C.violet, 4); if (f > .9) arrowHead(sx, sy + 44 + L, Math.PI / 2, 11, C.violet); }
    txt(`F = ${(m * G_EARTH).toFixed(m === 1 ? 1 : 0)} N`, sx + 14, sy + 40 + Math.max(L, 20) * .55 + 8, { fam: FM, size: 21, weight: 500, col: C.violet, a: f });
    const ia = eo(ramp(tau, .9, 1.3));
    txt(`m = ${m} kg`, sx, sy - 52, { fam: FM, size: 21, col: C.ink, align: 'center', a: ia });
    const ac = eo(ramp(tau, 1.4, 1.8));
    seg(sx - 52, sy - 20, sx - 52, sy + 40, C.blue, 4, ac); if (ac > .9) arrowHead(sx - 52, sy + 44, Math.PI / 2, 10, C.blue);
    txt('a', sx - 66, sy + 16, { fam: FM, size: 22, weight: 500, col: C.blue, align: 'right', a: ac });
  });
  const ac = eo(ramp(tau, 1.4, 1.8));
  txt('a = g ≈ 9.8 m/s² for both', x + w / 2, y + h - 22, { fam: FM, size: 22, weight: 500, col: C.blue, align: 'center', a: ac });
}

/* ================================================================ scene 5 */
/* two abstract networks: one only looks complete, one is connected inside */
const NET5 = (() => {
  const ring = [], inner = [];
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * TAU / 10; ring.push([150 * Math.cos(a), 118 * Math.sin(a)]); }
  [[-62, -38], [-74, 30], [-22, 4], [36, -44], [62, 20], [20, 54]].forEach(p => inner.push(p));
  const N = ring.concat(inner);
  const hull = ring.map((_, k) => [k, (k + 1) % 10]);
  const clusters = [[10, 11], [11, 12], [10, 12], [13, 14], [14, 15], [13, 15]];          // two separate inner clusters
  const spokes = [[0, 13], [2, 14], [4, 15], [6, 11], [8, 10], [3, 15], [7, 11]];          // links between the rim and the inside
  const bridges = [[12, 13], [12, 15], [12, 14]];                                           // links between the clusters
  return { N, hull, clusters, spokes, bridges };
})();
function net5(t, cx, cy, s, coherent, a, scan) {
  if (a <= .003) return;
  layer(a, () => {
    const P = i => [cx + NET5.N[i][0] * s, cy + NET5.N[i][1] * s];
    const line = (i, j, col, lw, al, dash) => { const [x1, y1] = P(i), [x2, y2] = P(j); seg(x1, y1, x2, y2, col, lw, al, 1, dash); };
    for (const [i, j] of NET5.hull) { line(i, j, coherent ? C.violet : C.blue, 3, .9); if (!coherent) line(i, j, C.blue, 11, .08); }
    for (const [i, j] of NET5.clusters) line(i, j, C.violet, 2.5, .85);
    for (const [i, j] of NET5.spokes.concat(NET5.bridges)) {
      if (coherent) { line(i, j, C.violet, 2.5, .85); continue; }
      const [x1, y1] = P(i), [x2, y2] = P(j);           // looks connected until checked
      seg(x1, y1, x2, y2, C.blue, 2.5, .6 * (1 - scan));
      seg(x1, y1, lerp(x1, x2, .3), lerp(y1, y2, .3), C.violet, 2.5, .8 * scan, 1, [6, 5]);
      seg(x2, y2, lerp(x2, x1, .3), lerp(y2, y1, .3), C.violet, 2.5, .8 * scan, 1, [6, 5]);
    }
    if (coherent) { // signals travel across the inside
      const paths = [[0, 13, 12, 11, 6], [4, 15, 12, 10, 8], [2, 14, 13, 12, 11, 7]];
      paths.forEach((pp, k) => { const M = mkPath(pp.map(P)); for (let j = 0; j < 2; j++) { const u = (t * .32 + j * .5 + k * .21) % 1, [x, y] = pAt(M, u); dot(x, y, 4, C.blue, Math.sin(u * Math.PI)); } });
    }
    NET5.N.forEach((_, i) => { const [x, y] = P(i); dot(x, y, i < 10 ? 7 : 8, coherent ? C.violet : i < 10 ? C.blue : C.violet); });
  });
}
function scene5(t) {
  if (t < 48.8) return;
  const scan = eio(ramp(t, T.verify - .1, T.verify + .9));
  const conv = eio(ramp(t, 56.9, 58.0));                 // networks gather into the mark
  const L = { x: lerp(300, 465, conv), y: lerp(930, 1150, conv) }, R = { x: lerp(780, 616, conv), y: lerp(930, 1150, conv) };
  const s = lerp(1.2, .12, conv), na = 1 - ramp(conv, .7, 1);
  net5(t, L.x, L.y, s, false, eo(ramp(t, 49.2, 50.0)) * na, scan);
  net5(t, R.x, R.y, s, true, eo(ramp(t, 49.6, 50.4)) * na, 0);
  // checking reveals what fluency hid
  if (scan > 0 && scan < 1) { const x = 300 - 200 + 400 * scan; seg(x, 770, x, 1090, C.blue, 2.5, .7 * Math.sin(scan * Math.PI)); }
  const la = eo(ramp(t, T.explore - .2, T.explore + .4)) * (1 - eio(ramp(t, 56.6, 57.2)));
  txt('LOOKS COMPLETE', 300, 1140, { fam: FM, size: 24, weight: 500, col: C.ink, ls: 2, align: 'center', a: la });
  txt('CONNECTED', 780, 1140, { fam: FM, size: 24, weight: 500, col: C.ink, ls: 2, align: 'center', a: la });
  txt('gaps inside', 300, 1182, { size: 26, col: C.violet, align: 'center', a: la * scan });
  txt('coherent pathways', 780, 1182, { size: 26, col: C.grey, align: 'center', a: la });
  // the closing question
  for (const q of QWORDS) {
    const e = eo(ramp(t, q.t, q.t + .5)); if (e <= 0) continue;
    txt(q.w, q.x, q.y + (1 - e) * 18, { fam: FD, size: 70, weight: 600, ls: -1, col: q.hi ? C.violet : C.ink, a: e });
  }
  // the mark: two pillars joined by two signals
  const pl = eo(ramp(t, 57.6, 58.3));
  if (pl > 0) {
    const ph = 150 * pl, cy = 1150;
    rbox(455, cy - ph / 2, 18, ph, 9, { fill: C.blue });
    rbox(607, cy - ph / 2, 18, ph, 9, { fill: C.violet });
    const g = eo(ramp(t, 57.8, 58.5));
    [[-9, C.blue], [9, C.violet]].forEach(([dy, col]) => {
      const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([lerp(482, 598, u), cy + dy + 10 * Math.sin(TAU * u - TAU * .32 * t)]); }
      poly(pts.slice(0, 1 + Math.round(40 * g)), col, 5, .95);
    });
  }
  const wm = eo(ramp(t, 58.0, 58.7)), tg = eo(ramp(t, 58.4, 59.1));
  txt('HUE LABS', 540, 1366 + (1 - wm) * 14, { fam: FD, size: 84, weight: 600, ls: lerp(30, 18, wm), align: 'center', col: C.ink, a: wm });
  txt('Exploring Human–AI Resonance.', 540, 1432 + (1 - tg) * 10, { size: 36, col: '#3A3D4A', align: 'center', a: tg });
}

/* ============================================================== subtitles */
function subtitles(t) {
  for (const s of SUBS) {
    if (t < s.s - .01 || t > s.e + .01) continue;
    const a = Math.min(eo(ramp(t, s.s, s.s + .14)), 1 - ramp(t, s.e - .12, s.e));
    txt(s.text, 540, 1500, { size: 34, weight: 500, col: C.ink, align: 'center', a: a * .86 });
  }
}

/* ================================================================== frame */
function draw(t) {
  X.setTransform(1, 0, 0, 1, 0, 0); LA = 1; X.globalAlpha = 1;
  X.fillStyle = '#FFFFFF'; X.fillRect(0, 0, W, H);
  header(t); titles(t); iface(t);
  scene1(t); scene2(t); scene3(t); scene4(t); scene5(t);
  drawCN(t, cnState(t)); cnStatus(t);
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
  typing: [...Q1].map((c, i) => c === ' ' ? null : T.q0 + i * .018).filter(x => x !== null),
  answerWords: (() => { const N = nWords(AL1) + 1 + nWords(AL2); return Array.from({ length: N }, (_, k) => T.ans0 + (T.ans1 - T.ans0) * (k + .2) / N); })(),
  lit: CN_EDGES.map((e, k) => T.lit0 + k * .3).slice(0, 6),
  question: QWORDS.map(q => q.t),
});
window.DUR = DUR;
