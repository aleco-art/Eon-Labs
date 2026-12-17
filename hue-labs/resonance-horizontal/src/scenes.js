// One draw function per scene. Each receives (ctx, t, S): t is seconds since the scene
// started, S gives narration cue times (S.c start, S.e end, S.ph phrase onsets).
// Story: humans × AI → dissonance (the hidden gap) → three risks → resonance →
// learning → the Hue Labs mission.

const HUMAN = makeHuman(7, 190, 150);
const LAT = makeLattice(5, 8, 3, 3);
const RED = '#E5484D';

// Deterministic particle i, spawned every dt from t0; returns progress u in [0,1) or -1.
function particles(t, t0, dt, life, fn, t1 = Infinity) {
  if (t < t0) return;
  const iMax = Math.floor((Math.min(t, t1) - t0) / dt), iMin = Math.max(0, Math.ceil((t - life - t0) / dt));
  for (let i = iMin; i <= iMax; i++) {
    const s = t0 + i * dt, u = (t - s) / life;
    if (u >= 0 && u < 1) fn(i, u, s);
  }
}

// ---------- small helpers ----------
function box(ctx, x, y, w, h, o = {}) {
  rrect(ctx, x, y, w, h, o.r ?? 18);
  if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
  if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw || 1.5; ctx.stroke(); }
}
// draw fn faded in and lifted by dy while p goes 0 -> 1
function withIn(ctx, p, dy, fn) {
  if (p <= 0) return;
  ctx.save(); ctx.globalAlpha *= p; ctx.translate(0, (1 - p) * dy); fn(); ctx.restore();
}
function dashed(ctx, pts, color, a, lw = 1.5, dash = [5, 6]) {
  if (a <= 0) return;
  ctx.save(); ctx.setLineDash(dash); ctx.strokeStyle = rgba(color, a); ctx.lineWidth = lw;
  ctx.beginPath(); ctx.moveTo(...pts[0]);
  if (pts.length === 4) ctx.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); else pts.slice(1).forEach(p => ctx.lineTo(...p));
  ctx.stroke(); ctx.restore();
}
function heading(ctx, kicker, title, t, at, color = COL.blue) {
  rise(ctx, kicker, 120, 190, { size: 20, fam: 'mono', color, ls: 3 }, P(t, at, 0.7, E.o), 10);
  rise(ctx, title, 120, 252, { size: 56, weight: 600, fam: 'disp', color: COL.ink, ls: -0.5 }, P(t, at + 0.12, 0.8, E.o), 18);
}
function lockIcon(ctx, x, y, s, color, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = color; ctx.lineWidth = s * 0.13;
  ctx.beginPath(); ctx.arc(x, y - s * 0.1, s * 0.27, Math.PI, 0); ctx.lineTo(x + s * 0.27, y + 0.05 * s); ctx.moveTo(x - s * 0.27, y - s * 0.1); ctx.lineTo(x - s * 0.27, y + 0.05 * s); ctx.stroke();
  box(ctx, x - s * 0.42, y, s * 0.84, s * 0.6, { r: s * 0.12, fill: color });
  ctx.restore();
}
function cross(ctx, x, y, s, color, a = 1, lw = 3) {
  line(ctx, x - s, y - s, x + s, y + s, color, a, lw); line(ctx, x - s, y + s, x + s, y - s, color, a, lw);
}
function badge(ctx, n, x, y, color, a = 1, r = 17) {
  if (a <= 0) return;
  dot(ctx, x, y, r, color, a);
  txt(ctx, String(n), x, y + r * 0.38, { size: r * 1.05, weight: 700, color: '#FFFFFF', align: 'center', alpha: a });
}

// ---------- the hidden action log (dissonance, risk 01) ----------
const LOG = [
  [1, 'create project  booking-site/'],
  [3, 'install 214 packages'],
  [5, 'write 38 files'],
  [7, 'create database  bookings'],
  [9, 'add payment SDK'],
  [11, 'save API key inside config.js'],
  [13, 'skip 12 failing tests'],
  [16, 'open database port to the internet'],
  [18, 'copy customers.csv into database'],
  [21, 'delete ./old-site  (backups included)', 'files'],
  [23, 'rewrite pricing page'],
  [26, 'send customer list → external email API', 'data'],
  [29, 'start 3 helper agents'],
  [31, 'buy hosting plan · $49 / month', 'money'],
  [34, 'grant admin access to deploy-bot'],
  [37, 'change DNS records'],
  [40, 'deploy to production'],
  [43, 'schedule nightly job'],
  [45, 'clear error logs'],
  [47, 'reply to user: “Done.”'],
];
function drawLog(ctx, x, y, w, h, o = {}) {
  const lh = 21.5, y0 = y + 100;
  box(ctx, x, y, w, h, { fill: '#FBFBFD', stroke: COL.cardB });
  panelLabel(ctx, o.label || 'WHAT THE AI ACTUALLY DID', x + 28, y + 44, COL.blue, 1);
  const n = o.shown ?? LOG.length;
  const k = Math.min(LOG.length, Math.ceil(n));
  txt(ctx, `STEP ${String(k > 0 ? LOG[k - 1][0] : 0).padStart(2, '0')} / 47`, x + w - 28, y + 44, { size: 15, fam: 'mono', color: COL.gray, ls: 1.5, align: 'right' });
  line(ctx, x + 1, y + 66, x + w - 1, y + 66, COL.cardB, 1, 1.5);
  LOG.forEach(([s, text, flag], i) => {
    const a = clamp(n - i); if (a <= 0) return;
    const yy = y0 + i * lh;
    const fa = flag && o.flags ? (o.flags[flag] || 0) : 0;
    if (fa > 0) box(ctx, x + 16, yy - 16, w - 32, lh + 2, { r: 6, fill: rgba(RED, 0.1 * fa), stroke: rgba(RED, 0.7 * fa), lw: 1.4 });
    const dim = o.dim ? (fa > 0 ? 1 : 1 - 0.6 * o.dim) : 1;
    txt(ctx, String(s).padStart(2, '0'), x + 30, yy, { size: 15, fam: 'mono', color: COL.mute, alpha: a * dim });
    txt(ctx, text, x + 76, yy, { size: 17, fam: 'mono', color: fa > 0.5 ? '#B4232A' : '#3C3C48', alpha: a * dim });
  });
  return i => y0 + i * lh - 6;
}

// ---------- the agent swarm (risk 03) ----------
const SWARM = (() => {
  const r = rng(21), A = [{ x: 1250, y: 612, g: 0, p: -1, ang: 0, ph: 0, k: 0 }];
  const R = [0, 170, 125, 92, 66];
  let prev = [0];
  for (let g = 1; g <= 4; g++) {
    const next = [];
    prev.forEach(pi => {
      const par = A[pi];
      for (let c = 0; c < 3; c++) {
        const base = g === 1 ? -Math.PI / 2 + c * TAU / 3 + 0.5 : par.ang + (c - 1) * 0.9;
        const ang = base + (r() - 0.5) * 0.5, rad = R[g] * (0.85 + r() * 0.3);
        A.push({ x: clamp(par.x + Math.cos(ang) * rad, 740, 1785), y: clamp(par.y + Math.sin(ang) * rad * 0.8, 350, 860), g, p: pi, ang, ph: r() * TAU, k: next.length });
        next.push(A.length - 1);
      }
    });
    prev = next;
  }
  return A;
})();
const SERVICES = [['bank', 800, 395], ['email', 1690, 380], ['online store', 1265, 358], ['cloud storage', 1700, 790], ['social media', 820, 840], ['news site', 1440, 872]];

const SCENES = {
  // ------------------------------------------------------------------ humans × AI
  intro(ctx, t, S) {
    const in1 = S.c('in1'), in2 = S.c('in2'), e2 = S.e('in2'), in3 = S.c('in3'), ph3 = S.ph('in3');
    const hx = 470, ax = 1450, cy = 560, x0 = hx + 150, x1 = ax - 120;
    rise(ctx, 'Humans × AI', 960, 236, { size: 64, weight: 700, fam: 'disp', align: 'center' }, P(t, in1 - 0.3, 0.8, E.o));
    const gap = P(t, in3 + 0.3, 3.0, E.io), run = Math.max(0, t - in3 - 0.3);
    drawHuman(ctx, HUMAN, t, { cx: hx, cy, scale: 0.9, appear: P(t, 0, 1.3, E.lin), glow: 0.5 * (1 - gap) });
    drawLattice(ctx, LAT, t + 1.6 * run * gap, { cx: ax, cy, scale: 0.92, appear: P(t, 0.15, 1.3, E.lin), glow: 0.4 + 0.6 * gap });
    rise(ctx, 'Human', hx, 812, { size: 28, weight: 600, color: COL.purple, align: 'center' }, P(t, 0.6, 0.7, E.o));
    rise(ctx, 'AI', ax, 812, { size: 28, weight: 600, color: COL.blue, align: 'center' }, P(t, 0.7, 0.7, E.o));
    // one shared wave that splits in two: the gap
    const rA = P(t, 0.5, 1.2);
    ribbon(ctx, { x0, x1, y: cy + 58 * gap, amp: 22, freq: 1.3, phase: 0, speed: 1.2, n: 9, spread: 2.4, alpha: 0.9 * rA, c0: COL.purple, c1: '#8B5CF6', width: 2.2 }, t);
    ribbon(ctx, { x0, x1, y: cy - 58 * gap, amp: 22, freq: lerp(1.3, 2.5, gap), phase: 2.2 * run * gap, speed: 1.2, n: 9, spread: 2.4, dis: 0.35 * gap, alpha: 0.9 * rA, c0: '#3B82F6', c1: COL.blue, width: 2.2 }, t);
    // what we build with AI
    ['Apps', 'Research', 'Businesses', 'Homework'].forEach((w, k) => {
      const at = lerp(in2, e2 - 0.55, k / 3), p = P(t, at, 0.45, E.back) * (1 - P(t, in3, 0.5));
      if (p <= 0) return;
      const x = lerp(x0 + 90, x1 - 90, k / 3), y = cy + (k % 2 ? 96 : -96);
      pill(ctx, w, x, y, { size: 22, h: 46, padX: 20, fill: '#fff', stroke: mixc(COL.purple, COL.blue, k / 3, 0.6), color: mixc(COL.purple, COL.blue, k / 3), alpha: clamp(p), lw: 1.6 });
    });
    // the gap, marked between the two waves
    if (gap > 0.15) {
      const g = clamp((gap - 0.15) / 0.85), yT = cy - 58 * gap + 8, yB = cy + 58 * gap - 8;
      line(ctx, 960, yT + 10, 960, yB - 10, RED, g, 2);
      arrowHead(ctx, 960, yT, -Math.PI / 2, 10, RED, g); arrowHead(ctx, 960, yB, Math.PI / 2, 10, RED, g);
      txt(ctx, 'THE GAP', 984, cy + 6, { size: 17, fam: 'mono', color: RED, ls: 2.5, alpha: g });
    }
    const pa = P(t, (ph3[1] ?? in3 + 1.1) - 0.1, 0.6, E.o), pb = P(t, (ph3[2] ?? in3 + 2.7) - 0.1, 0.6, E.o);
    rise(ctx, 'What AI does', 1000, 925, { size: 42, weight: 700, fam: 'disp', color: COL.blue }, pa, 10);
    rise(ctx, 'What we understand', 920, 925, { size: 42, weight: 700, fam: 'disp', color: COL.purple, align: 'right' }, pb, 10);
    txt(ctx, '≠', 960, 923, { size: 46, weight: 600, color: RED, align: 'center', alpha: Math.min(pa, pb) });
  },

  // ------------------------------------------------------------------ dissonance: the hidden work
  gap(ctx, t, S) {
    const g1 = S.c('ga1'), g2 = S.c('ga2'), g3 = S.c('ga3'), g4 = S.c('ga4'), g5 = S.c('ga5');
    const ph4 = S.ph('ga4'), tDone = (ph4[1] ?? g4 + 1.4) - 0.05;
    heading(ctx, 'DISSONANCE', 'AI does more than we can see', t, g1 - 0.1, COL.purple);
    const CX = 120, CY = 340, CW = 720, CH = 530, LX = 920, LW = 880;
    // left: what you see
    withIn(ctx, P(t, g2 - 0.3, 0.6, E.o), 14, () => {
      box(ctx, CX, CY, CW, CH, { fill: '#fff', stroke: COL.cardB });
      panelLabel(ctx, 'WHAT YOU SEE', CX + 28, CY + 44, COL.purple, 1);
      line(ctx, CX + 1, CY + 66, CX + CW - 1, CY + 66, COL.cardB, 1, 1.5);
      const q = 'Build me a booking website for my yoga studio.', qo = { size: 27 };
      const ql = wrap(ctx, q, 430, qo), qw = Math.max(...ql.map(s => measure(ctx, s, qo))) + 52, qh = ql.length * 38 + 34;
      withIn(ctx, P(t, g2 + 0.1, 0.5, E.o), 10, () => {
        box(ctx, CX + CW - 36 - qw, CY + 104, qw, qh, { r: 22, fill: COL.lav });
        ql.forEach((s, i) => txt(ctx, s, CX + CW - 36 - qw + 26, CY + 148 + i * 38, { ...qo, color: COL.ink }));
      });
      const ay = CY + 104 + qh + 44;
      if (t > g3 && t < tDone) [0, 1, 2].forEach(k => dot(ctx, CX + 64 + k * 20, ay + 30, 6, COL.mute, 0.35 + 0.65 * Math.abs(Math.sin(t * 4 + k * 0.7))));
      const dp = P(t, tDone, 0.5, E.back);
      if (dp > 0) {
        ctx.save(); ctx.globalAlpha *= clamp(dp); ctx.translate(CX + 36, ay); ctx.scale(0.9 + 0.1 * dp, 0.9 + 0.1 * dp);
        box(ctx, 0, 0, 430, 74, { r: 22, fill: COL.card, stroke: COL.cardB });
        check(ctx, 40, 37, 24, COL.blue, 1, 3.4);
        txt(ctx, 'Done! Your site is live.', 70, 47, { size: 28, weight: 600, color: COL.ink });
        ctx.restore();
      }
      const lp = P(t, tDone + 0.9, 0.6, E.o);
      rise(ctx, 'That’s all you get.', CX + 36, CY + CH - 44, { size: 22, color: COL.soft }, lp, 8);
    });
    // right: what actually happened
    withIn(ctx, P(t, g3 - 0.2, 0.6, E.o), 14, () => {
      const shown = P(t, g3 + 0.1, tDone - 0.35 - (g3 + 0.1), E.lin) * LOG.length;
      const v = P(t, tDone + 0.1, 0.9, E.io);
      ctx.save();
      if (v > 0) ctx.filter = `blur(${(v * 4).toFixed(2)}px)`;
      drawLog(ctx, LX, CY, LW, CH, { shown });
      ctx.filter = 'none'; ctx.restore();
      if (v > 0) {
        ctx.save(); rrect(ctx, LX, CY + 67, LW, CH - 67, [0, 0, 18, 18]); ctx.fillStyle = rgba('#FFFFFF', 0.86 * v); ctx.fill(); ctx.restore();
        withIn(ctx, P(t, tDone + 0.35, 0.6, E.o), 10, () => {
          lockIcon(ctx, LX + LW / 2, CY + 230, 54, COL.purple);
          txt(ctx, 'HIDDEN FROM YOU', LX + LW / 2, CY + 330, { size: 18, fam: 'mono', color: COL.purple, ls: 3, align: 'center' });
          txt(ctx, '47 steps you never saw', LX + LW / 2, CY + 386, { size: 40, weight: 700, fam: 'disp', color: COL.ink, align: 'center' });
        });
      }
    });
    // the three risks that follow
    ['What’s running', 'Direction', 'Control'].forEach((s, k) => {
      const p = P(t, g5 + 0.9 + k * 0.28, 0.45, E.back);
      pill(ctx, `RISK 0${k + 1} · ${s}`, 560 + k * 400, 940, { size: 20, h: 46, padX: 22, fill: '#fff', stroke: RED, color: RED, alpha: clamp(p), lw: 1.8, weight: 600 });
    });
  },

  // ------------------------------------------------------------------ risk 01: what is running
  risk1(ctx, t, S) {
    const a1 = S.c('ra1'), a2 = S.c('ra2'), a3 = S.c('ra3'), ph2 = S.ph('ra2'), ph3 = S.ph('ra3');
    heading(ctx, 'RISK 01', 'You lose track of what’s running', t, a1 - 0.1, RED);
    const LX = 1000, LY = 340, LW = 800, LH = 530;
    const qs = [['Which files changed?', 'files'], ['What data left?', 'data'], ['What did it just pay for?', 'money']];
    const qt = [ph2[0] ?? a2, ph2[1] ?? a2 + 1.4, ph2[2] ?? a2 + 2.7];
    const flags = {}; qs.forEach(([, f], k) => { flags[f] = P(t, qt[k] + 0.35, 0.4); });
    let lineY = null;
    withIn(ctx, P(t, a1 + 0.2, 0.6, E.o), 14, () => { lineY = drawLog(ctx, LX, LY, LW, LH, { flags, dim: P(t, a2, 0.6), label: 'WHAT THE AI DID' }); });
    qs.forEach(([q, f], k) => {
      const p = P(t, qt[k] - 0.05, 0.5, E.o); if (p <= 0) return;
      const y = 452 + k * 150, qo = { size: 44, weight: 600, fam: 'disp', color: COL.ink };
      badge(ctx, k + 1, 142, y - 15, RED, p, 19);
      rise(ctx, q, 184, y, qo, p, 10);
      const i = LOG.findIndex(l => l[2] === f);
      if (lineY && i >= 0) {
        const c = P(t, qt[k] + 0.3, 0.5), sx = 184 + measure(ctx, q, qo) + 18, ly = lineY(i);
        dashed(ctx, [[sx, y - 15], [sx + 120, y - 15], [LX - 90, ly], [LX + 10, ly]], RED, 0.8 * c, 1.8);
        dot(ctx, sx, y - 15, 4.5, RED, c);
      }
    });
    const pa = P(t, a3 - 0.05, 0.6, E.o), pb = P(t, (ph3[1] ?? a3 + 1) - 0.05, 0.6, E.o);
    rise(ctx, 'If you can’t see it,', 940, 952, { size: 46, weight: 600, fam: 'disp', color: COL.ink, align: 'right' }, pa, 10);
    rise(ctx, 'you can’t stop it.', 960, 952, { size: 46, weight: 700, fam: 'disp', color: RED }, pb, 10);
  },

  // ------------------------------------------------------------------ risk 02: direction
  risk2(ctx, t, S) {
    const b1 = S.c('rb1'), b2 = S.c('rb2'), b3 = S.c('rb3'), ph3 = S.ph('rb3');
    heading(ctx, 'RISK 02', 'You lose the direction', t, b1 - 0.1, RED);
    const st = [260, 760], goal = [1620, 760];
    const pa = P(t, b1 + 0.4, 0.8);
    // the plan: a straight line to the goal
    dashed(ctx, [st, goal], COL.purple, 0.55 * pa, 2, [8, 8]);
    txt(ctx, 'THE PLAN', 940, 800, { size: 16, fam: 'mono', color: COL.purple, ls: 2.5, align: 'center', alpha: pa });
    dot(ctx, st[0], st[1], 11, COL.purple, pa); ring(ctx, st[0], st[1], 20, COL.purple, 0.35 * pa, 1.5);
    txt(ctx, 'START', st[0], 808, { size: 16, fam: 'mono', color: COL.gray, ls: 2.5, align: 'center', alpha: pa });
    // goal flag
    const ga = P(t, b1 + 0.7, 0.6, E.o);
    if (ga > 0) {
      ctx.save(); ctx.globalAlpha *= ga;
      line(ctx, goal[0], goal[1], goal[0], goal[1] - 74, COL.ink, 1, 3);
      ctx.beginPath(); ctx.moveTo(goal[0] + 1, goal[1] - 74); ctx.lineTo(goal[0] + 48, goal[1] - 60); ctx.lineTo(goal[0] + 1, goal[1] - 46); ctx.closePath(); ctx.fillStyle = COL.purple; ctx.fill();
      dot(ctx, goal[0], goal[1], 6, COL.ink);
      txt(ctx, 'YOUR GOAL', goal[0], 808, { size: 16, fam: 'mono', color: COL.gray, ls: 2.5, align: 'center' });
      txt(ctx, 'A simple booking site', goal[0], 840, { size: 22, weight: 600, color: COL.ink, align: 'center' });
      ctx.restore();
    }
    // the actual path: every step slightly off
    const N = 12, L = 102, dt = 0.34, t0 = b2 + 0.05;
    const pts = [st]; for (let k = 0; k < N; k++) { const a = -0.047 * k, q = pts[k]; pts.push([q[0] + L * Math.cos(a), q[1] + L * Math.sin(a)]); }
    const fineOut = P(t, b3 + 0.3, 0.6);
    for (let k = 0; k < N; k++) {
      const d = P(t, t0 + k * dt, dt, E.lin); if (d <= 0) break;
      const [ax, ay] = pts[k], [bx, by] = pts[k + 1];
      line(ctx, ax, ay, lerp(ax, bx, d), lerp(ay, by, d), COL.blue, 1, 3.2);
      if (d >= 1) {
        dot(ctx, bx, by, 6.5, COL.blue); dot(ctx, bx, by, 2.5, '#FFFFFF');
        const c = P(t, t0 + (k + 1) * dt, 0.3);
        check(ctx, bx, by - 24, 13, COL.blue, 0.9 * c, 2.4);
        if (k < 3) txt(ctx, 'looks fine', bx, by - 46, { size: 15, fam: 'mono', color: COL.blue, align: 'center', alpha: c * (1 - fineOut) });
      }
    }
    // where it ended up, and the drift
    const tEnd = t0 + N * dt, end = pts[N];
    const da = P(t, tEnd + 0.1, 0.7, E.io);
    if (da > 0) {
      const mx = lerp(end[0], goal[0] - 6, da), my = lerp(end[1] + 14, goal[1] - 84, da);
      line(ctx, end[0], end[1] + 14, mx, my, RED, 1, 2.4, [6, 6]);
      if (da > 0.95) { const ang = Math.atan2(goal[1] - 84 - end[1] - 14, goal[0] - 6 - end[0]); arrowHead(ctx, mx, my, ang, 12, RED); arrowHead(ctx, end[0], end[1] + 14, ang + Math.PI, 12, RED); }
      txt(ctx, 'DRIFT', (end[0] + goal[0]) / 2 + 30, (end[1] + goal[1]) / 2 - 20, { size: 20, fam: 'mono', weight: 700, color: RED, ls: 3, alpha: da });
    }
    withIn(ctx, P(t, tEnd + 0.35, 0.6, E.o), 8, () => {
      ring(ctx, end[0], end[1], 16, RED, 0.8, 2);
      txt(ctx, 'WHERE IT ENDED UP', end[0] + 30, end[1] - 6, { size: 15, fam: 'mono', color: RED, ls: 2 });
      txt(ctx, 'Somewhere you never', end[0] + 30, end[1] + 24, { size: 21, weight: 600, color: COL.ink });
      txt(ctx, 'asked to go', end[0] + 30, end[1] + 51, { size: 21, weight: 600, color: COL.ink });
    });
    const pa2 = P(t, (ph3[1] ?? b3 + 1.3) + 0.6, 0.6, E.o), pb2 = P(t, (ph3[1] ?? b3 + 1.3) + 1.3, 0.6, E.o);
    rise(ctx, 'Each step: fine.', 940, 952, { size: 46, weight: 600, fam: 'disp', color: COL.ink, align: 'right' }, pa2, 10);
    rise(ctx, 'The direction: lost.', 960, 952, { size: 46, weight: 700, fam: 'disp', color: RED }, pb2, 10);
  },

  // ------------------------------------------------------------------ risk 03: control
  risk3(ctx, t, S) {
    const c1 = S.c('rc1'), c2 = S.c('rc2'), c3 = S.c('rc3'), c4 = S.c('rc4');
    const ph1 = S.ph('rc1'), ph3 = S.ph('rc3'), ph4 = S.ph('rc4');
    heading(ctx, 'RISK 03', 'You lose control', t, c1 - 0.1, RED);
    const tg = [c1 + 0.3, c2 + 0.25, c2 + 0.95, c3 + 0.2, c3 + 1.2];
    const spawn = a => tg[a.g] + a.k * (a.g >= 3 ? 0.018 : 0.06);
    // the internet: a faint field of hosts and a few real services
    const fa = P(t, 0.2, 1.0);
    for (let gx = 0; gx < 41; gx++) for (let gy = 0; gy < 21; gy++) {
      const x = 750 + gx * 26, y = 350 + gy * 26 + (gx % 2) * 13;
      if (y > 880 || hash(gx * 31 + gy, 3) < 0.35) continue;
      dot(ctx, x, y, 1.6, '#C9C9D4', 0.7 * fa);
    }
    const hitT = (ph3[1] ?? c3 + 2) - 0.3;
    // agents spawning agents
    const pos = [];
    SWARM.forEach((a, i) => {
      const m = P(t, spawn(a), 0.6, E.o);
      const par = a.p >= 0 ? pos[a.p] : [a.x, a.y];
      if (m <= 0 || !par) { pos.push(null); return; }
      const roam = (4 + 4 * a.g) * Math.min(1, Math.max(0, t - spawn(a)) / 2);
      pos.push([lerp(par[0], a.x, m) + Math.sin(t * 0.8 + a.ph) * roam, Math.max(344, lerp(par[1], a.y, m) + Math.cos(t * 0.65 + a.ph * 1.3) * roam)]);
    });
    SWARM.forEach((a, i) => { if (a.p >= 0 && pos[i] && pos[a.p]) line(ctx, ...pos[a.p], ...pos[i], mixHex(COL.blue, RED, clamp((a.g - 1) / 3)), 0.28, 1.1); });
    // swarm reaching into services, uninvited
    SERVICES.forEach(([s, x, y], i) => {
      const p = P(t, hitT - 0.3 + i * 0.18, 0.5, E.o); if (p <= 0) return;
      let best = -1, bd = 1e9;
      SWARM.forEach((a, j) => { if (a.g >= 3 && pos[j]) { const d = Math.hypot(pos[j][0] - x, pos[j][1] - y); if (d < bd) { bd = d; best = j; } } });
      if (best >= 0) { const [ax, ay] = pos[best]; line(ctx, ax, ay, lerp(ax, x, p), lerp(ay, y, p), RED, 0.8, 1.8); }
    });
    SWARM.forEach((a, i) => {
      if (!pos[i]) return;
      const c = mixHex(COL.blue, RED, clamp((a.g - 1) / 3)), r = [10, 7, 5.5, 4.5, 3.6][a.g];
      if (a.g === 0) glow(ctx, ...pos[i], 40, COL.blue, 0.35);
      dot(ctx, ...pos[i], r, c, 0.95);
    });
    SERVICES.forEach(([s, x, y], i) => {
      const hit = P(t, hitT + i * 0.18, 0.4);
      if (hit > 0 && hit < 1) ring(ctx, x, y, 30 + 40 * hit, RED, 0.5 * (1 - hit), 2);
      pill(ctx, s, x, y, { size: 16, h: 32, padX: 14, fill: '#fff', stroke: hit > 0 ? mixc('#C9C9D4', RED, hit) : '#C9C9D4', color: hit > 0.5 ? RED : COL.gray, alpha: fa, lw: 1.5, weight: hit > 0.5 ? 600 : 500 });
    });
    // you, and the link that breaks
    const hp = [330, 790], root = pos[0];
    drawHuman(ctx, HUMAN, t, { cx: hp[0], cy: hp[1], scale: 0.34, appear: P(t, 0.2, 1.0, E.lin) });
    txt(ctx, 'YOU', hp[0], 890, { size: 17, fam: 'mono', color: COL.purple, ls: 3, align: 'center', alpha: P(t, 0.4, 0.6) });
    if (root) {
      const br = P(t, (ph1[1] ?? c1 + 1.1) + 0.2, 0.6, E.io);
      const a0 = [hp[0] + 72, hp[1] - 10], mid = [(a0[0] + root[0]) / 2, (a0[1] + root[1]) / 2];
      const ux = (root[0] - a0[0]), uy = (root[1] - a0[1]), len = Math.hypot(ux, uy), gx = ux / len * 36 * br, gy = uy / len * 36 * br;
      const la = P(t, c1 + 0.3, 0.5) * (1 - 0.6 * br);
      line(ctx, ...a0, mid[0] - gx, mid[1] - gy, COL.purple, la, 2);
      line(ctx, mid[0] + gx, mid[1] + gy, ...root, COL.purple, la, 2);
      if (br > 0) cross(ctx, mid[0], mid[1], 10, RED, br, 3);
      txt(ctx, 'your agent', root[0], root[1] + 36, { size: 16, fam: 'mono', color: COL.blue, align: 'center', alpha: P(t, c1 + 0.5, 0.5) * (1 - P(t, c2 + 1, 0.5)) });
    }
    // counters
    const n = SWARM.filter(a => t >= spawn(a)).length;
    const ca = P(t, c2 - 0.2, 0.6, E.o);
    rise(ctx, 'AGENTS RUNNING', 120, 400, { size: 16, fam: 'mono', color: COL.gray, ls: 2.5 }, ca, 8);
    rise(ctx, String(n), 120, 486, { size: 84, weight: 800, fam: 'disp', color: n > 13 ? RED : COL.ink }, ca, 8);
    const cb = P(t, c3 - 0.1, 0.6, E.o);
    rise(ctx, 'APPROVED BY A HUMAN', 120, 560, { size: 16, fam: 'mono', color: COL.gray, ls: 2.5 }, cb, 8);
    rise(ctx, '0', 120, 646, { size: 84, weight: 800, fam: 'disp', color: RED }, cb, 8);
    const pa = P(t, c4 - 0.05, 0.6, E.o), pb = P(t, (ph4[1] ?? c4 + 1.6) - 0.05, 0.6, E.o);
    rise(ctx, 'No one decided this.', 940, 962, { size: 44, weight: 600, fam: 'disp', color: COL.ink, align: 'right' }, pa, 10);
    rise(ctx, 'It grows out of the gap.', 960, 962, { size: 44, weight: 700, fam: 'disp', color: RED }, pb, 10);
  },

  // ------------------------------------------------------------------ resonance
  resonance(ctx, t, S) {
    const r1 = S.c('re1'), r2 = S.c('re2'), r3 = S.c('re3'), r4 = S.c('re4'), r5 = S.c('re5');
    const ph1 = S.ph('re1'), ph3 = S.ph('re3'), ph4 = S.ph('re4'), ph5 = S.ph('re5');
    heading(ctx, 'RESONANCE', 'Close the gap', t, r1 - 0.1, COL.blue);
    // two waves falling into step
    const ip = P(t, (ph1[1] ?? r1 + 1.3) - 0.3, 2.2, E.io), ra = P(t, r1, 0.8);
    ribbon(ctx, { x0: 1060, x1: 1800, y: 222 + 26 * (1 - ip), amp: 20, freq: 1.4, phase: 0, speed: 1.4, n: 7, spread: 2, alpha: ra, c0: COL.purple, c1: '#8B5CF6', width: 2.2 }, t);
    ribbon(ctx, { x0: 1060, x1: 1800, y: 222 - 26 * (1 - ip), amp: 20, freq: lerp(2.6, 1.4, ip), phase: lerp(2.4, 0, ip), speed: 1.4, n: 7, spread: 2, dis: 0.35 * (1 - ip), alpha: ra, c0: '#3B82F6', c1: COL.blue, width: 2.2 }, t);
    const Y = 330, Wc = 520, Hc = 540, xs = [120, 700, 1280], ats = [r2, r3, r4];
    const allOn = P(t, r5 - 0.1, 0.5);
    const tClick2 = (ph3[1] ?? r3 + 1.3) + 1.0, tClick3 = (ph4[1] ?? r4 + 1.7) - 0.1;
    const cards = [
      ['SEE WHAT IT’S DOING', 'fixes risk 01'], ['STAY ON COURSE', 'fixes risk 02'], ['NOTHING RUNS WITHOUT YOUR YES', 'fixes risk 03'],
    ];
    cards.forEach(([lab, fix], k) => {
      const at = ats[k], p = P(t, at - 0.15, 0.6, E.o); if (p <= 0) return;
      const act = Math.max(window01(t, at - 0.1, (ats[k + 1] ?? r5) - 0.05, 0.3), allOn);
      const x = xs[k];
      withIn(ctx, p, 16, () => {
        box(ctx, x, Y, Wc, Hc, { fill: act > 0.5 ? '#FAFBFF' : '#fff', stroke: act > 0.2 ? rgba(COL.blue, 0.25 + 0.5 * act) : COL.cardB, lw: act > 0.2 ? 2 : 1.5 });
        panelLabel(ctx, lab, x + 28, Y + 48, COL.blue, 1);
        txt(ctx, fix, x + Wc - 26, Y + 86, { size: 13, fam: 'mono', color: COL.mute, align: 'right', ls: 1 });
        if (k === 0) cardSee(ctx, x, Y, Wc, t, at);
        if (k === 1) cardCourse(ctx, x, Y, Wc, t, at, tClick2);
        if (k === 2) cardYes(ctx, x, Y, Wc, t, at, tClick3);
      });
    });
    const pa = P(t, r5 - 0.05, 0.6, E.o), pb = P(t, (ph5[1] ?? r5 + 2.1) - 0.1, 0.6, E.o);
    if (pa > 0) {
      ctx.save(); ctx.globalAlpha *= pa; ctx.translate(0, (1 - pa) * 10);
      rich(ctx, [
        { t: 'You always know ', size: 40, weight: 500, fam: 'disp', color: COL.ink },
        { t: 'what AI is doing', size: 40, weight: 700, fam: 'disp', color: COL.blue },
        { t: ', and ', size: 40, weight: 500, fam: 'disp', color: COL.ink, alpha: pb },
        { t: 'where you stand.', size: 40, weight: 700, fam: 'disp', color: COL.purple, alpha: pb },
      ], 960, 950, 'center');
      ctx.restore();
    }
  },

  // ------------------------------------------------------------------ learning
  learn(ctx, t, S) {
    const l1 = S.c('le1'), l2 = S.c('le2'), l3 = S.c('le3'), l4 = S.c('le4');
    const ph2 = S.ph('le2'), ph3 = S.ph('le3'), ph4 = S.ph('le4');
    heading(ctx, 'LEARNING', 'Resonance helps us learn', t, l1 - 0.1, COL.blue);
    question(ctx, 'A 10-year-old asks: “Why is the sky blue?”', t, ph2[0] ?? l2);
    const tAns = (ph2[2] ?? l2 + 2.7) - 0.1;
    answerCard(ctx, 120, 350, 680, 540, t, tAns, l3 + 0.3, {
      formula: ['I ∝ 1 / λ⁴'],
      prose: 'The sky appears blue because of Rayleigh scattering: for particles much smaller than the wavelength of light, the scattered intensity is inversely proportional to the fourth power of the wavelength. Shorter wavelengths are therefore scattered more strongly by atmospheric N₂ and O₂ molecules, so diffuse skylight is dominated by short wavelengths…',
    }, { alpha: 1 - 0.45 * P(t, l3 + 0.2, 0.8), fsize: 26 });
    const xp = P(t, l3 - 0.4, 0.45, E.back);
    pill(ctx, 'Lost a 10-year-old at line one', 460, 852, { size: 19, h: 42, padX: 18, fill: '#FFF5F5', stroke: RED, color: RED, icon: 'x', alpha: clamp(xp), lw: 1.6, weight: 600 });
    // the resonant answer
    const RX = 880, RY = 350, RW = 920, RH = 540;
    const t1 = ph3[1] ?? l3 + 1.9, t2 = ph3[2] ?? l3 + 3.9;
    withIn(ctx, P(t, l3 - 0.1, 0.6, E.o), 14, () => {
      box(ctx, RX, RY, RW, RH, { fill: '#fff', stroke: rgba(COL.blue, 0.45), lw: 2 });
      panelLabel(ctx, 'RESONANT ANSWER', RX + 28, RY + 48, COL.blue, 1);
      skyPicture(ctx, RX + 24, RY + 72, RW - 48, 300, t, t1, t2);
      const lines = [['Sunlight holds every color.', t1], ['The air scatters the blue all across the sky.', t2]];
      lines.forEach(([s, at], i) => {
        const p = P(t, at - 0.1, 0.5, E.o);
        badge(ctx, i + 1, RX + 46, RY + 432 + i * 58 - 10, COL.blue, p, 16);
        rise(ctx, s, RX + 76, RY + 432 + i * 58, { size: 29, weight: 600, color: COL.ink }, p, 8);
      });
    });
    const pa = P(t, l4 - 0.05, 0.6, E.o), pb = P(t, (ph4[1] ?? l4 + 1.6) - 0.1, 0.6, E.o);
    if (pa > 0) {
      ctx.save(); ctx.globalAlpha *= pa; ctx.translate(0, (1 - pa) * 10);
      rich(ctx, [
        { t: 'Hard ideas, made clear: ', size: 40, weight: 500, fam: 'disp', color: COL.ink },
        { t: 'in pictures', size: 40, weight: 700, fam: 'disp', color: COL.blue, alpha: pb },
        { t: ' and ', size: 40, weight: 500, fam: 'disp', color: COL.ink, alpha: pb },
        { t: 'in words.', size: 40, weight: 700, fam: 'disp', color: COL.purple, alpha: pb },
      ], 960, 960, 'center');
      ctx.restore();
    }
  },

  // ------------------------------------------------------------------ mission
  mission(ctx, t, S) {
    const m1 = S.c('mi1'), m2 = S.c('mi2'), ph1 = S.ph('mi1'), ph2 = S.ph('mi2');
    const hx = 470, ax = 1450, cy = 590, x0 = hx + 150, x1 = ax - 120;
    rise(ctx, 'HUE LABS', 960, 186, { size: 20, fam: 'mono', color: COL.blue, align: 'center', ls: 4 }, P(t, m1 - 0.2, 0.7, E.o), 8);
    rise(ctx, 'Closing the gap between humans and AI.', 960, 262, { size: 58, weight: 600, fam: 'disp', align: 'center' }, P(t, (ph1[1] ?? m1 + 2.1) - 0.15, 0.8, E.o));
    const close = P(t, (ph1[1] ?? m1 + 2.1), 2.6, E.io);
    drawHuman(ctx, HUMAN, t, { cx: hx, cy, scale: 0.82, glow: close });
    drawLattice(ctx, LAT, t, { cx: ax, cy, scale: 0.86, glow: 0.4 + 0.6 * close });
    txt(ctx, 'Human', hx, 830, { size: 28, weight: 600, color: COL.purple, align: 'center' });
    txt(ctx, 'AI', ax, 830, { size: 28, weight: 600, color: COL.blue, align: 'center' });
    ribbon(ctx, { x0, x1, y: cy + 58 * (1 - close), amp: 22, freq: 1.3, phase: 0, speed: 1.2, n: 9, spread: 2.4, c0: COL.purple, c1: '#8B5CF6', width: 2.2 }, t);
    ribbon(ctx, { x0, x1, y: cy - 58 * (1 - close), amp: 22, freq: lerp(2.5, 1.3, close), phase: lerp(2.6, 0, close), speed: 1.2, n: 9, spread: 2.4, dis: 0.35 * (1 - close), c0: '#3B82F6', c1: COL.blue, width: 2.2 }, t);
    glow(ctx, 960, cy, 260, COL.blue, 0.12 * close);
    if (close < 0.98) {
      const g = 1 - close, yT = cy - 58 * g + 8, yB = cy + 58 * g - 8;
      if (yB - yT > 24) { line(ctx, 960, yT + 10, 960, yB - 10, RED, g, 2); arrowHead(ctx, 960, yT, -Math.PI / 2, 10, RED, g); arrowHead(ctx, 960, yB, Math.PI / 2, 10, RED, g); }
    }
    ['In control', 'On course', 'Understood'].forEach((s, k) => {
      const p = P(t, (ph2[k] ?? m2 + k * 1.3) - 0.05, 0.45, E.back);
      pill(ctx, s, 640 + k * 320, 920, { size: 26, h: 62, padX: 24, fill: '#fff', stroke: COL.blue, color: COL.blue, icon: 'check', alpha: clamp(p), lw: 2 });
    });
  },

  // ------------------------------------------------------------------ logo
  logo(ctx, t) {
    const p1 = P(t, 0.2, 0.9, E.o), p2 = P(t, 0.45, 0.9, E.o), p3 = P(t, 0.75, 0.9, E.o);
    ctx.save(); ctx.translate(960, 380); const s = 0.9 + 0.1 * p1; ctx.scale(s, s);
    logo(ctx, -95, -95, 190, p1); ctx.restore();
    rise(ctx, 'HUE LABS', 960, 610, { size: 104, weight: 800, fam: 'disp', align: 'center', ls: 1 }, p2);
    rise(ctx, 'Researching Human–AI Communication', 960, 676, { size: 36, weight: 400, align: 'center', color: COL.ink }, p3, 10);
  },
};

// ---------- resonance cards ----------
function cardSee(ctx, x, y, w, t, at) {
  const p = k => P(t, at + 0.15 + k * 0.28, 0.45, E.o);
  rise(ctx, 'NOW', x + 28, y + 128, { size: 14, fam: 'mono', color: COL.gray, ls: 2 }, p(0), 6);
  if (p(0) > 0) { dot(ctx, x + 36, y + 160, 6, COL.blue, p(0)); ring(ctx, x + 36, y + 160, 10 + 4 * Math.sin(t * 4), COL.blue, 0.35 * p(0), 1.5); }
  rise(ctx, 'Setting up payments', x + 56, y + 170, { size: 28, weight: 700, color: COL.ink }, p(0), 6);
  rise(ctx, 'WHY', x + 28, y + 214, { size: 14, fam: 'mono', color: COL.gray, ls: 2 }, p(1), 6);
  rise(ctx, 'You asked for deposits on bookings.', x + 28, y + 246, { size: 21, color: COL.soft }, p(1), 6);
  line(ctx, x + 28, y + 274, x + w - 28, y + 274, COL.cardB, p(2), 1.5);
  const steps = ['Pages', 'Calendar', 'Payments', 'Email reminders', 'Go live'];
  steps.forEach((s, i) => {
    const q = p(2 + i * 0.6), yy = y + 318 + i * 38, cur = i === 2;
    if (q <= 0) return;
    if (i < 2) check(ctx, x + 40, yy - 7, 16, COL.blue, q, 2.6);
    else if (cur) { dot(ctx, x + 40, yy - 7, 8, COL.blue, q); }
    else ring(ctx, x + 40, yy - 7, 7, COL.mute, q, 1.6);
    txt(ctx, s, x + 64, yy, { size: 22, weight: cur ? 700 : 400, color: i < 3 ? COL.ink : COL.mute, alpha: q });
    if (cur) pill(ctx, 'YOU ARE HERE', x + w - 110, yy - 8, { size: 14, h: 28, padX: 12, fam: 'mono', fill: COL.purple, color: '#FFFFFF', weight: 600, ls: 1.5, alpha: q });
  });
  rise(ctx, 'files changed 4 · data sent 0 · spent $0', x + 28, y + 512, { size: 15, fam: 'mono', color: COL.gray }, p(6), 6);
}
function cardCourse(ctx, x, y, w, t, at, tClick) {
  const st = [x + 60, y + 290], goal = [x + w - 70, y + 290];
  const pa = P(t, at + 0.1, 0.5);
  dashed(ctx, [st, goal], COL.purple, 0.45 * pa, 1.6, [6, 6]);
  dot(ctx, st[0], st[1], 8, COL.purple, pa);
  if (pa > 0) {
    ctx.save(); ctx.globalAlpha *= pa;
    line(ctx, goal[0], goal[1], goal[0], goal[1] - 52, COL.ink, 1, 2.6);
    ctx.beginPath(); ctx.moveTo(goal[0] + 1, goal[1] - 52); ctx.lineTo(goal[0] + 34, goal[1] - 42); ctx.lineTo(goal[0] + 1, goal[1] - 32); ctx.closePath(); ctx.fillStyle = COL.purple; ctx.fill();
    txt(ctx, 'YOUR GOAL', goal[0], goal[1] + 34, { size: 13, fam: 'mono', color: COL.gray, ls: 2, align: 'center' });
    ctx.restore();
  }
  // drifting steps, then the check-in, then back on course
  const pts = [st]; for (let k = 0; k < 4; k++) { const a = -0.2 - 0.14 * k, q = pts[k]; pts.push([q[0] + 46 * Math.cos(a), q[1] + 46 * Math.sin(a)]); }
  for (let k = 0; k < 4; k++) {
    const d = P(t, at + 0.4 + k * 0.28, 0.28, E.lin); if (d <= 0) break;
    line(ctx, ...pts[k], lerp(pts[k][0], pts[k + 1][0], d), lerp(pts[k][1], pts[k + 1][1], d), COL.blue, 1, 3);
    if (d >= 1) dot(ctx, ...pts[k + 1], 5, COL.blue);
  }
  const cp = pts[4], tAsk = at + 1.6;
  const ask = P(t, tAsk, 0.45, E.back);
  if (ask > 0) { ring(ctx, cp[0], cp[1], 13 + 3 * Math.sin(t * 5), COL.purple, 0.8 * clamp(ask), 2); }
  // callout
  withIn(ctx, clamp(ask), 8, () => {
    box(ctx, x + 24, y + 380, w - 48, 132, { r: 14, fill: '#F7F4FF', stroke: rgba(COL.purple, 0.45) });
    txt(ctx, 'You’re drifting from your goal.', x + 46, y + 420, { size: 21, weight: 600, color: COL.ink });
    const pr = P(t, tClick, 0.25);
    pill(ctx, 'Back on course', x + 140, y + 468, { size: 19, h: 42, padX: 18, fill: pr > 0.5 ? '#2F6BFF' : COL.blue, color: '#FFFFFF', weight: 600 });
    pill(ctx, 'Keep going', x + 330, y + 468, { size: 19, h: 42, padX: 18, fill: '#fff', stroke: COL.cardB, color: COL.gray, weight: 500 });
  });
  // the cursor
  const cA = P(t, tAsk + 0.3, 0.4) * (1 - P(t, tClick + 0.8, 0.4));
  if (cA > 0) {
    const m = P(t, tAsk + 0.4, tClick - tAsk - 0.45, E.io);
    cursor(ctx, lerp(x + w - 40, x + 150, m), lerp(y + 560, y + 474, m), cA, window01(t, tClick, tClick + 0.35, 0.12));
  }
  const back = P(t, tClick + 0.2, 1.0, E.io);
  if (back > 0) {
    ctx.save(); ctx.strokeStyle = COL.blue; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const c1 = [cp[0] + 60, cp[1] - 18], c2 = [goal[0] - 80, goal[1]];
    ctx.beginPath(); ctx.moveTo(...cp);
    for (let i = 1; i <= 40 * back; i++) { const u = i / 40, v = 1 - u; ctx.lineTo(v * v * v * cp[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * goal[0], v * v * v * cp[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * goal[1]); }
    ctx.stroke(); ctx.restore();
    const ok = P(t, tClick + 1.1, 0.4, E.back);
    pill(ctx, 'on course', goal[0] - 64, goal[1] - 86, { size: 15, h: 30, padX: 12, fill: COL.sky, color: COL.blue, icon: 'check', alpha: clamp(ok), weight: 600 });
  }
}
function cardYes(ctx, x, y, w, t, at, tClick) {
  const p = P(t, at + 0.1, 0.5, E.o), done = P(t, tClick + 0.15, 0.4);
  withIn(ctx, p, 8, () => {
    box(ctx, x + 24, y + 108, w - 48, 214, { r: 14, fill: '#fff', stroke: done > 0.5 ? rgba(COL.blue, 0.6) : COL.cardB, lw: 1.6 });
    txt(ctx, 'THE AI WANTS TO', x + 46, y + 146, { size: 13, fam: 'mono', color: COL.gray, ls: 2 });
    txt(ctx, 'Start 3 helper agents', x + 46, y + 186, { size: 25, weight: 700, color: COL.ink });
    txt(ctx, 'with internet access', x + 46, y + 218, { size: 25, weight: 700, color: COL.ink });
    if (done < 1) {
      const pr = P(t, tClick, 0.2);
      pill(ctx, 'Not now', x + 112, y + 278, { size: 19, h: 42, padX: 18, fill: '#fff', stroke: COL.cardB, color: COL.gray, weight: 500, alpha: 1 - done });
      pill(ctx, 'Allow once', x + 266, y + 278, { size: 19, h: 42, padX: 18, fill: pr > 0.5 ? '#2F6BFF' : COL.blue, color: '#FFFFFF', weight: 600, alpha: 1 - done });
    }
    if (done > 0) pill(ctx, 'Approved by you · 1 hour', x + 186, y + 278, { size: 18, h: 40, padX: 16, fill: COL.sky, color: COL.blue, icon: 'check', weight: 600, alpha: done });
  });
  const cA = P(t, at + 0.6, 0.4) * (1 - P(t, tClick + 0.8, 0.4));
  if (cA > 0) {
    const m = P(t, at + 0.7, tClick - at - 0.75, E.io);
    cursor(ctx, lerp(x + w - 50, x + 280, m), lerp(y + 520, y + 284, m), cA, window01(t, tClick, tClick + 0.35, 0.12));
  }
  rise(ctx, 'ALWAYS ASKS YOU FIRST', x + 28, y + 372, { size: 14, fam: 'mono', color: COL.gray, ls: 2 }, P(t, at + 0.5, 0.5), 6);
  ['Spending money', 'Sending data out', 'Deleting files', 'Starting new agents'].forEach((s, i) => {
    const q = P(t, at + 0.65 + i * 0.15, 0.4, E.o), yy = y + 412 + i * 34;
    lockIcon(ctx, x + 40, yy - 12, 18, COL.blue, q);
    txt(ctx, s, x + 64, yy, { size: 20, color: COL.ink, alpha: q });
  });
}

// ---------- the sky picture for the learning scene ----------
function skyPicture(ctx, x, y, w, h, t, t1, t2) {
  const sc = P(t, t2, 1.4, E.io);
  ctx.save(); rrect(ctx, x, y, w, h, 12); ctx.clip();
  ctx.fillStyle = '#F6F7FB'; ctx.fillRect(x, y, w, h);
  if (sc > 0) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, rgba('#3B82F6', 0.45 * sc)); g.addColorStop(1, rgba('#93C5FD', 0.3 * sc)); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
  const gy = y + h - 46;
  ctx.fillStyle = '#E4E6EE'; ctx.fillRect(x, gy, w, 46);
  const sun = [x + 120, y + 78], kid = [x + w - 230, gy];
  glow(ctx, sun[0], sun[1], 90, '#FFC94A', 0.45); dot(ctx, sun[0], sun[1], 34, '#FFCF4A');
  // the beam: every color
  const bp = P(t, t1 - 0.1, 1.0, E.io), land = [kid[0] - 150, gy];
  const SPEC = ['#DC2626', '#F97316', '#EAB308', '#16A34A', '#2563EB', '#7C3AED'];
  const dx = land[0] - sun[0], dy = land[1] - sun[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  SPEC.forEach((c, i) => {
    if (bp <= 0) return;
    const off = (i - 2.5) * 4, blueish = i >= 4, f = bp * (blueish ? 1 - 0.55 * sc : 1);
    line(ctx, sun[0] + nx * off, sun[1] + ny * off, sun[0] + dx * f + nx * off, sun[1] + dy * f + ny * off, c, 0.95, 3);
  });
  if (bp > 0) txt(ctx, 'every color', sun[0] + dx * 0.42 + 26, sun[1] + dy * 0.42 - 6, { size: 17, fam: 'mono', color: COL.gray, alpha: P(t, t1 + 0.4, 0.5) * (1 - sc) });
  // air molecules scattering the blue
  const r = rng(5);
  for (let i = 0; i < 30; i++) {
    const mx = x + 50 + r() * (w - 100), my = y + 34 + r() * (h - 120), ph = r();
    if (sc <= 0) continue;
    const u = (t * 0.55 + ph) % 1;
    ring(ctx, mx, my, 5 + 30 * u, '#2563EB', sc * (1 - u) * 0.75, 2);
    dot(ctx, mx, my, 3, '#2563EB', 0.85 * sc);
  }
  // blue reaching the child from every direction
  const eyes = [kid[0], gy - 62];
  for (let k = 0; k < 6; k++) {
    const q = P(t, t2 + 0.6 + k * 0.12, 0.6, E.o); if (q <= 0) continue;
    const a = -Math.PI / 2 + (k - 2.5) * 0.42, sx = eyes[0] + Math.cos(a) * 190, sy = eyes[1] + Math.sin(a) * 190;
    const ex = lerp(sx, eyes[0] + Math.cos(a) * 28, q), ey = lerp(sy, eyes[1] + Math.sin(a) * 28, q);
    line(ctx, sx, sy, ex, ey, '#2563EB', 0.85, 2.4); arrowHead(ctx, ex, ey, a + Math.PI, 10, '#2563EB', 0.9);
  }
  // the child
  ctx.strokeStyle = COL.ink; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(kid[0], gy - 48); ctx.lineTo(kid[0], gy - 20); ctx.lineTo(kid[0] - 10, gy); ctx.moveTo(kid[0], gy - 20); ctx.lineTo(kid[0] + 10, gy);
  ctx.moveTo(kid[0] - 14, gy - 38); ctx.lineTo(kid[0] + 14, gy - 38); ctx.stroke();
  dot(ctx, kid[0], gy - 62, 12, COL.ink);
  ctx.restore();
}
