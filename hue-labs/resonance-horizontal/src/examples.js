// The five worked examples: directions that go beyond what today's assistants
// already do (analogies, bullet points, the occasional diagram).
//   01 Human voice    : strip the AI-isms
//   02 Visible math   : time dilation derived from a light clock
//   03 Living code    : run the code, link every step back to the source
//   04 Deconstruction : why the sky is blue (and sunsets red), cause by cause
//   05 Mind-fit       : one idea shaped for different minds

const tri = x => { const m = ((x % 2) + 2) % 2; return m < 1 ? m : 2 - m; };
const isEmoji = w => /\p{Extended_Pictographic}/u.test(w);
const countWords = s => s.split(/\s+/).filter(w => w && !isEmoji(w)).length;

function box(ctx, x, y, w, h, o = {}) {
  rrect(ctx, x, y, w, h, o.r ?? 18);
  if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
  if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw || 1.5; ctx.stroke(); }
}
function dashed(ctx, pts, color, a, lw = 1.5, dash = [4, 6]) {
  if (a <= 0) return;
  ctx.save(); ctx.setLineDash(dash); ctx.strokeStyle = rgba(color, a); ctx.lineWidth = lw;
  ctx.beginPath(); ctx.moveTo(...pts[0]);
  if (pts.length === 4) ctx.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); else pts.slice(1).forEach(p => ctx.lineTo(...p));
  ctx.stroke(); ctx.restore();
}

const EX = {
  voice: {
    ai: [
      { segs: [{ t: 'Great question! 🌟', tag: 1 }, { t: 'Understanding the difference between weather and climate' }, { t: 'is crucial in today’s world.', tag: 2 }, { t: 'Let’s dive in!', tag: 3 }] },
      { bullet: true, segs: [{ t: 'Weather', b: true, tag: 4 }, { t: 'refers to short-term conditions such as temperature, rain and wind.' }] },
      { bullet: true, segs: [{ t: 'Climate,', b: true, tag: 4 }, { t: 'on the other hand, refers to long-term patterns over decades.' }] },
      { segs: [{ t: 'It’s important to note that', tag: 5 }, { t: 'while these concepts are closely related, they are distinct.' }, { t: 'In essence,', tag: 6 }, { t: 'weather is what you get, and climate is what you expect.' }] },
      { segs: [{ t: 'I hope this helps! Let me know if you have any other questions. 😊', tag: 7 }] },
    ],
    tags: { 1: 'FLATTERY', 2: 'FILLER', 3: 'CLICHÉ', 4: 'LIST REFLEX', 5: 'HEDGE', 6: 'CLICHÉ', 7: 'SIGN-OFF' },
    human: 'Weather is what’s happening outside today. Climate is the 30-year average of it. That’s why one cold week says nothing about global warming.',
  },
  physics: {
    formula: ['Δt = γ · Δt₀', 'γ = 1 / √(1 − v²/c²)'],
    prose: 'According to special relativity, a clock moving with velocity v relative to an inertial observer is measured to tick more slowly by the Lorentz factor γ. Time dilation follows from the invariance of the speed of light c in all inertial frames, and has been confirmed experimentally, for example by muon lifetimes and by atomic clocks flown on aircraft…',
  },
  code: {
    rows: ['f = lambda xs: xs if len(xs) < 2 else f([x for', 'x in xs[1:] if x < xs[0]]) + [xs[0]] + f([x for', 'x in xs[1:] if x >= xs[0]])'],
    prose: 'This is a recursive lambda that implements a sorting algorithm. For lists of length < 2 it returns the input unchanged (base case). Otherwise it selects xs[0] as the pivot, uses two list comprehensions to partition xs[1:] into elements less than and greater than or equal to the pivot, recursively sorts each partition and concatenates the results around the pivot. Average complexity is O(n log n)…',
  },
  sky: {
    formula: ['I ∝ 1 / λ⁴'],
    prose: 'The sky appears blue because of Rayleigh scattering: for particles much smaller than the wavelength of light, the scattered intensity is inversely proportional to the fourth power of the wavelength. Shorter wavelengths are therefore scattered more strongly by atmospheric N₂ and O₂ molecules. At sunset, the increased optical path length through the atmosphere depletes shorter wavelengths from the direct beam…',
  },
  minds: {
    formula: ['S = k_B ln Ω', 'ΔS ≥ 0   (isolated system)'],
    prose: 'Entropy is a thermodynamic state function that quantifies the number of microscopic configurations Ω consistent with a system’s macroscopic state. By the second law of thermodynamics the entropy of an isolated system never decreases, so spontaneous processes evolve toward macrostates of greater multiplicity…',
  },
};

// word-flow layout for rich paragraphs (used by the AI-isms example)
function flowLayout(ctx, paras, x, y, maxW, lh, size, gap = 14) {
  const words = []; let cy = y;
  font(ctx, size, 400); const sp = ctx.measureText(' ').width;
  paras.forEach((para, pi) => {
    const ind = para.bullet ? 28 : 0; let cx = x + ind;
    if (para.bullet) words.push({ w: '•', x: x + 6, y: cy, wd: 10, tag: 4, b: true, bullet: true });
    para.segs.forEach(sg => sg.t.split(' ').filter(Boolean).forEach(w => {
      font(ctx, size, sg.b ? 700 : 400); const wd = ctx.measureText(w).width;
      if (cx + wd > x + maxW && cx > x + ind) { cx = x + ind; cy += lh; }
      words.push({ w, x: cx, y: cy, wd, tag: sg.tag, b: sg.b, para: pi });
      cx += wd + sp;
    }));
    cy += lh + gap;
  });
  return words;
}

Object.assign(SCENES, {
  // ------------------------------------------------------------------ 01 Human voice
  voice(ctx, t, S) {
    const v1 = S.c('v1'), v3 = S.c('v3'), ph2 = S.ph('v2'), ph4 = S.ph('v4');
    sectionTitle(ctx, '01', 'Make the AI-isms disappear', t, v1);
    question(ctx, 'What’s the difference between weather and climate?', t, v1 + 0.8);
    const D = EX.voice;
    const tagAt = { 1: ph2[0], 3: ph2[1] ?? ph2[0] + 1, 5: ph2[2] ?? ph2[0] + 2.1, 2: v3 + 0.25, 6: v3 + 0.75, 4: v3 + 1.25, 7: v3 + 1.75 };
    const order = [1, 2, 3, 4, 5, 6, 7];
    const tStrip = ph4[0] + 0.1, tHuman = (ph4[1] ?? ph4[0] + 1.2) - 0.15, tStats = (ph4[2] ?? ph4[0] + 3) - 0.1;
    const strip = k => P(t, tStrip + order.indexOf(k) * 0.12, 0.6);
    // left card
    const LX = 120, LY = 350, LW = 900, LH = 610;
    const ap = P(t, v1 + 1.0, 0.5, E.o);
    if (ap > 0) {
      ctx.save(); ctx.globalAlpha *= ap; ctx.translate(0, (1 - ap) * 14);
      box(ctx, LX, LY, LW, LH, { fill: COL.card, stroke: COL.cardB });
      panelLabel(ctx, 'TYPICAL AI ANSWER', LX + 32, LY + 48, '#B9B9C6', 1);
      const found = order.filter(k => t >= tagAt[k]).length;
      if (found) txt(ctx, `AI-ISMS FOUND  ${found}`, LX + LW - 32, LY + 48, { size: 15, fam: 'mono', color: COL.purple, ls: 2, align: 'right' });
      const words = flowLayout(ctx, D.ai, LX + 34, LY + 124, LW - 70, 58, 21.5, 18);
      const shown = P(t, v1 + 1.15, 1.5, E.lin) * words.length;
      // highlights (behind the text)
      for (let i = 0; i < words.length && i < shown; i++) {
        const w = words[i]; if (!w.tag) continue;
        let j = i; while (j + 1 < shown && words[j + 1].tag === w.tag && words[j + 1].y === w.y) j++;
        const h = P(t, tagAt[w.tag], 0.35);
        if (h > 0) box(ctx, w.x - 5, w.y - 23, words[j].x + words[j].wd - w.x + 10, 32, { r: 6, fill: rgba(COL.purple, (0.12 - 0.05 * strip(w.tag)) * h) });
        i = j;
      }
      words.forEach((w, i) => {
        if (i >= shown) return;
        const s = w.tag ? strip(w.tag) : 0;
        txt(ctx, w.w, w.x, w.y, { size: w.bullet ? 24 : 21.5, weight: w.b ? 700 : 400, color: w.tag && t >= tagAt[w.tag] ? '#3B2A6B' : '#3C3C48', alpha: 1 - 0.8 * s });
        if (s > 0) line(ctx, w.x - 2, w.y - 7, w.x - 2 + (w.wd + 4) * clamp(s * 1.4), w.y - 7, COL.purple, 0.75, 2);
      });
      // tag labels above the first word of each tagged span
      // anchor each label on the widest run of its span (avoids orphaned words at line ends)
      const anchor = {};
      for (let i = 0; i < words.length; i++) {
        const w = words[i]; if (!w.tag) continue;
        let j = i; while (j + 1 < words.length && words[j + 1].tag === w.tag && words[j + 1].y === w.y) j++;
        const wd = words[j].x + words[j].wd - w.x;
        if (!anchor[w.tag] || wd > anchor[w.tag].wd) anchor[w.tag] = { i, wd };
        i = j;
      }
      for (const k of order) {
        const first = anchor[k] ? anchor[k].i : -1;
        const h = P(t, tagAt[k], 0.45, E.back);
        if (first < 0 || first >= shown || h <= 0) continue;
        const w = words[first], lab = D.tags[k];
        const tw = measure(ctx, lab, { size: 12, fam: 'mono', ls: 1.5 }) + 16;
        ctx.save(); ctx.globalAlpha *= clamp(h) * (1 - 0.5 * strip(k));
        box(ctx, w.x - 4, w.y - 44, tw, 19, { r: 9.5, fill: COL.purple });
        txt(ctx, lab, w.x + 4, w.y - 30, { size: 12, fam: 'mono', ls: 1.5, color: '#fff', weight: 600 });
        ctx.restore();
      }
      ctx.restore();
    }
    // right card: the human answer
    const RX = 1080, RW = 720;
    const rp = P(t, tHuman, 0.5, E.o);
    if (rp > 0) {
      ctx.save(); ctx.globalAlpha *= rp; ctx.translate(0, (1 - rp) * 14);
      box(ctx, RX, LY, RW, 292, { fill: '#fff', stroke: rgba(COL.blue, 0.45), lw: 2 });
      panelLabel(ctx, 'HUMAN VOICE', RX + 32, LY + 48, COL.blue, 1);
      para(ctx, D.human, RX + 34, LY + 112, RW - 68, 46, { size: 30, weight: 500, color: COL.ink }, P(t, tHuman + 0.2, 1.8, E.lin) * D.human.length);
      ctx.restore();
    }
    const aiWords = countWords(D.ai.map(p => p.segs.map(s => s.t).join(' ')).join(' '));
    const huWords = countWords(D.human);
    [['WORDS', `${aiWords} → ${huWords}`], ['AI-ISMS', '7 → 0'], ['SUBSTANCE', 'kept']].forEach(([k, v], i) => {
      const p = P(t, tStats + i * 0.25, 0.6, E.o);
      const x = RX + 6 + i * 250;
      rise(ctx, k, x, 742, { size: 15, fam: 'mono', color: COL.gray, ls: 2 }, p, 8);
      rise(ctx, v, x, 812, { size: 54, weight: 800, fam: 'disp', color: i === 2 ? COL.purple : COL.blue }, p, 10);
    });
  },

  // ------------------------------------------------------------------ 02 Visible math (light clock)
  physics(ctx, t, S) {
    const p1 = S.c('p1'), p2 = S.c('p2'), p3 = S.c('p3'), p4 = S.c('p4'), p5 = S.c('p5'), p6 = S.c('p6');
    const ph2 = S.ph('p2'), ph5 = S.ph('p5');
    sectionTitle(ctx, '02', 'Make the math visible', t, p1);
    question(ctx, 'Why does time slow down when you move fast?', t, p2 + 0.1);
    const tCard = (ph2[1] ?? p2 + 2.6) - 0.2;
    answerCard(ctx, 120, 350, 640, 600, t, tCard, p3 + 0.8, EX.physics, { alpha: 1 - 0.55 * P(t, p3 + 0.6, 0.8), fsize: 25, flh: 42 });
    panelLabel(ctx, 'ADAPTIVE EXPLANATION', 860, 372, COL.blue, P(t, p3, 0.6));

    // 10 rest ticks fit exactly between "the clock moves" and the freeze, so the counters land on 10 : 8
    const tMove = p4 + 0.15, tFreeze = p6 - 0.05, tc = Math.min(t, tFreeze);
    const L = 100, T0 = (tFreeze - tMove) / 10, TB = T0 / 0.8, vpx = 0.6 * L / T0, half = 34;
    const A = { x: 900, top: 432, bot: 532 }, B = { top: 650, bot: 750 };
    const xB = tau => 900 + vpx * Math.max(0, tau - tMove);
    const ticks = (tt, per) => Math.floor(Math.max(0, tt - tMove) / per + 1e-6);
    const mirror = (x, y, a) => { ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = rgba('#6E6E80', a); ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(x - half, y); ctx.lineTo(x + half, y); ctx.stroke(); ctx.restore(); };
    const photon = (x, y, a) => { glow(ctx, x, y, 22, COL.blue, 0.45 * a); dot(ctx, x, y, 6, COL.blue, a); dot(ctx, x, y, 2.5, '#ffffff', a); };
    // clock at rest
    const aA = P(t, p3, 0.6);
    if (aA > 0) {
      txt(ctx, 'AT REST', 866, A.top - 24, { size: 14, fam: 'mono', color: COL.gray, ls: 2, alpha: aA });
      line(ctx, A.x, A.top, A.x, A.bot, COL.blue, 0.18 * aA, 2);
      mirror(A.x, A.top, aA); mirror(A.x, A.bot, aA);
      photon(A.x, A.bot - L * tri((tc - tMove) / T0), aA);
    }
    // moving clock and the zig-zag its light draws
    const aB = P(t, p4, 0.5);
    if (aB > 0) {
      const xb = xB(tc);
      const nT = ticks(tc, TB);
      for (let k = 0; k <= nT; k++) { const gx = xB(tMove + k * TB); mirror(gx, B.top, 0.13 * aB); mirror(gx, B.bot, 0.13 * aB); }
      if (tc > tMove) {
        ctx.save(); ctx.strokeStyle = hgrad(ctx, 940, 1650, COL.purple, COL.blue, 0.8 * aB); ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let tau = tMove; tau <= tc + 1e-6; tau += 1 / 60) { const x = xB(tau), y = B.bot - L * tri((tau - tMove) / TB); tau === tMove ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
        ctx.lineTo(xb, B.bot - L * tri((tc - tMove) / TB)); ctx.stroke(); ctx.restore();
      }
      txt(ctx, 'MOVING AT 60% OF LIGHT SPEED  →', 866, B.top - 24, { size: 14, fam: 'mono', color: COL.gray, ls: 2, alpha: aB });
      mirror(xb, B.top, aB); mirror(xb, B.bot, aB);
      photon(xb, B.bot - L * tri((tc - tMove) / TB), aB);
    }
    // tick counters
    const cA = P(t, tMove, 0.5);
    if (cA > 0) {
      const ta = ticks(tc, T0), tb = ticks(tc, TB);
      txt(ctx, 'TICKS', 1790, A.top + 10, { size: 14, fam: 'mono', color: COL.gray, ls: 2, align: 'right', alpha: cA });
      txt(ctx, String(ta), 1790, A.top + 76, { size: 60, weight: 800, fam: 'disp', color: COL.ink, align: 'right', alpha: cA });
      txt(ctx, 'TICKS', 1790, B.top + 10, { size: 14, fam: 'mono', color: COL.gray, ls: 2, align: 'right', alpha: cA });
      txt(ctx, String(tb), 1790, B.top + 76, { size: 60, weight: 800, fam: 'disp', color: COL.purple, align: 'right', alpha: cA });
      const pl = P(t, (ph5[1] ?? p5 + 1.6) - 0.1, 0.5, E.back);
      pill(ctx, 'each tick takes 1.25× longer', 1660, B.bot + 48, { size: 18, h: 36, padX: 14, fill: COL.lav, color: COL.purple, weight: 600, alpha: clamp(pl) });
    }
    // the triangle hidden in one tick
    const k = 4, tau0 = tMove + k * TB, tau1 = tau0 + TB;
    const P0 = [xB(tau0), B.bot], P1 = [xB(tau1), B.top], Q = [P0[0], B.top];
    const tr = P(t, p6, 0.6);
    if (tr > 0) {
      ctx.save(); ctx.globalAlpha *= tr;
      ctx.beginPath(); ctx.moveTo(...P0); ctx.lineTo(...Q); ctx.lineTo(...P1); ctx.closePath(); ctx.fillStyle = rgba(COL.purple, 0.12); ctx.fill();
      ctx.restore();
      dashed(ctx, [P0, Q], COL.gray, 0.9 * tr, 2, [5, 5]);
      line(ctx, Q[0], Q[1], P1[0], P1[1], COL.blue, tr, 3);
      line(ctx, P0[0], P0[1], P1[0], P1[1], COL.purple, tr, 3.5);
      const lw0 = measure(ctx, 'c·t₀', { size: 24, weight: 600 });
      box(ctx, Q[0] - 14 - lw0 - 6, (P0[1] + Q[1]) / 2 - 16, lw0 + 12, 32, { r: 8, fill: rgba('#FFFFFF', 0.94 * tr) });
      txt(ctx, 'c·t₀', Q[0] - 14, (P0[1] + Q[1]) / 2 + 8, { size: 24, weight: 600, color: COL.gray, align: 'right', alpha: tr });
      txt(ctx, 'v·t', (Q[0] + P1[0]) / 2, Q[1] - 14, { size: 24, weight: 600, color: COL.blue, align: 'center', alpha: tr });
      txt(ctx, 'c·t', (P0[0] + P1[0]) / 2 + 16, (P0[1] + P1[1]) / 2 + 22, { size: 24, weight: 600, color: COL.purple, alpha: tr });
    }
    const e1 = P(t, p6 + 0.7, 0.6, E.o), e2 = P(t, p6 + 1.5, 0.7, E.o);
    if (e1 > 0) {
      ctx.save(); ctx.globalAlpha *= e1; ctx.translate(0, (1 - e1) * 10);
      txt(ctx, 'PYTHAGORAS', 860, 862, { size: 14, fam: 'mono', color: COL.gray, ls: 2 });
      rich(ctx, [
        { t: '(c·t)²', size: 34, weight: 600, color: COL.purple }, { t: '  =  ', size: 34, color: COL.ink },
        { t: '(c·t₀)²', size: 34, weight: 600, color: COL.gray }, { t: '  +  ', size: 34, color: COL.ink },
        { t: '(v·t)²', size: 34, weight: 600, color: COL.blue },
      ], 1020, 866, 'left');
      ctx.restore();
    }
    if (e2 > 0) {
      ctx.save(); ctx.globalAlpha *= e2; ctx.translate(0, (1 - e2) * 10);
      txt(ctx, 'SO', 860, 942, { size: 14, fam: 'mono', color: COL.gray, ls: 2 });
      const w = rich(ctx, [{ t: 't  =  t₀ / √(1 − v²/c²)', size: 42, weight: 700, fam: 'disp', color: COL.blue }], 1020, 948, 'left');
      txt(ctx, '← the same formula', 1040 + w, 942, { size: 20, color: COL.soft });
      ctx.restore();
    }
  },

  // ------------------------------------------------------------------ 03 Living code (quicksort)
  code(ctx, t, S) {
    const k1 = S.c('k1'), k2 = S.c('k2'), k3 = S.c('k3'), k4 = S.c('k4'), k5 = S.c('k5');
    const ph2 = S.ph('k2'), ph3 = S.ph('k3'), ph4 = S.ph('k4'), ph5 = S.ph('k5');
    sectionTitle(ctx, '03', 'Explain code by running it', t, k1);
    const D = EX.code;
    const tWatch = ph2[2] ?? k2 + 3, tPivot = ph3[0], tLeft = ph3[1] ?? k3 + 1.2, tRight = ph3[2] ?? k3 + 2.8;
    const tRep = ph4[0], tBase = (ph4[1] ?? k4 + 1.4), tFinal = tBase + 0.35, tLink = (ph5[1] ?? k5 + 1) - 0.05;
    // code card
    const CX = 120, CY = 350, CW = 640, CH = 600;
    const cp = P(t, k1 + 0.7, 0.5, E.o);
    const spanOf = (sub, occ = 0, rowHint) => {
      for (let r = 0; r < D.rows.length; r++) { if (rowHint !== undefined && r !== rowHint) continue; let i = -1, n = -1; do { i = D.rows[r].indexOf(sub, i + 1); if (i >= 0) n++; } while (i >= 0 && n < occ); if (i >= 0) return [r, i, i + sub.length]; }
      return null;
    };
    const spans = {
      base: [spanOf('xs if len(xs) < 2')], rec: [spanOf('f([', 0, 0), spanOf('f([', 0, 1)],
      left: [spanOf('x < xs[0]')], pivot: [spanOf('[xs[0]]')], right: [spanOf('x >= xs[0]')],
    };
    const hlCol = { base: '#8C8C9A', rec: COL.purple, left: COL.purple, pivot: COL.ink, right: COL.blue };
    const hlOn = {
      pivot: Math.max(window01(t, tPivot, tLeft, 0.2), P(t, tLink, 0.4)), left: Math.max(window01(t, tLeft, tRight, 0.2), P(t, tLink + 0.2, 0.4)),
      right: Math.max(window01(t, tRight, tRep, 0.2), P(t, tLink + 0.4, 0.4)), rec: window01(t, tRep, tBase, 0.2), base: window01(t, tBase, tFinal + 1.2, 0.2),
    };
    const codeX = CX + 70, rowY = r => CY + 108 + r * 36;
    let cw = 0;
    if (cp > 0) {
      ctx.save(); ctx.globalAlpha *= cp; ctx.translate(0, (1 - cp) * 14);
      box(ctx, CX, CY, CW, CH, { fill: COL.card, stroke: COL.cardB });
      panelLabel(ctx, 'THE CODE  ·  ONE LINE', CX + 32, CY + 48, COL.ink, 1);
      font(ctx, 19.5, 400, 'mono'); cw = ctx.measureText('M').width;
      for (const [k, list] of Object.entries(spans)) for (const sp of list) {
        const a = hlOn[k]; if (!sp || a <= 0) continue;
        const [r, i0, i1] = sp;
        box(ctx, codeX + i0 * cw - 2.5, rowY(r) - 22, (i1 - i0) * cw + 3.5, 31, { r: 6, fill: rgba(hlCol[k], 0.14 * a), stroke: rgba(hlCol[k], 0.7 * a), lw: 1.5 });
      }
      const typed = P(t, k1 + 0.9, 1.3, E.lin) * D.rows.join('').length;
      let left = typed;
      D.rows.forEach((row, r) => { txt(ctx, row.slice(0, Math.max(0, Math.floor(left))), codeX, rowY(r), { size: 19.5, fam: 'mono', color: COL.ink }); left -= row.length; });
      txt(ctx, '1', CX + 36, rowY(0), { size: 19.5, fam: 'mono', color: '#B9B9C6' });
      [1, 2].forEach(r => txt(ctx, '↪', CX + 36, rowY(r), { size: 17, fam: 'mono', color: '#C9C9D4' }));
      line(ctx, CX + 32, CY + 238, CX + CW - 32, CY + 238, COL.cardB, 1, 1.5);
      const dim = 1 - 0.5 * P(t, tWatch, 0.8);
      ctx.globalAlpha *= dim;
      panelLabel(ctx, 'TYPICAL AI ANSWER', CX + 32, CY + 288, '#B9B9C6', 1);
      para(ctx, D.prose, CX + 34, CY + 336, CW - 68, 31, { size: 19.5, color: COL.soft }, P(t, k2 + 0.2, tWatch - k2 - 0.4, E.lin) * D.prose.length);
      ctx.restore();
    }
    panelLabel(ctx, 'ADAPTIVE EXPLANATION', 860, 372, COL.blue, P(t, tWatch - 0.3, 0.6));

    // execution trace
    const vals = [5, 2, 8, 1, 9, 3, 7], sz = 56, step = 66;
    const row0 = i => [1320 + (i - 3) * step, 440], fin = i => [1320 + (i - 3) * step, 862];
    const K = {
      5: [row0(0), [1320, 572], [1320, 572], fin(3)], 2: [row0(1), [1014, 572], [1080, 708], fin(1)], 8: [row0(2), [1494, 572], [1560, 708], fin(5)],
      1: [row0(3), [1080, 572], [990, 708], fin(0)], 9: [row0(4), [1560, 572], [1650, 708], fin(6)], 3: [row0(5), [1146, 572], [1170, 708], fin(2)],
      7: [row0(6), [1626, 572], [1470, 708], fin(4)],
    };
    const sortedIdx = { 1: 0, 2: 1, 3: 2, 5: 3, 7: 4, 8: 5, 9: 6 };
    const t01 = v => (v === 5 ? tLeft - 0.1 : [2, 1, 3].includes(v) ? tLeft + 0.1 + [2, 1, 3].indexOf(v) * 0.12 : tRight + 0.1 + [8, 9, 7].indexOf(v) * 0.12);
    const t12 = v => (v === 5 ? Infinity : tRep + 0.2 + ([2, 8].includes(v) ? 0 : 0.6));
    const t23 = v => tFinal + sortedIdx[v] * 0.09;
    const ap0 = P(t, tWatch, 0.5, E.o);
    if (ap0 > 0) {
      txt(ctx, 'INPUT', 1320 - 3.5 * step - 22, 446, { size: 14, fam: 'mono', color: COL.gray, ls: 2, align: 'right', alpha: ap0 });
      // tree edges
      const e1 = Math.min(P(t, tLeft, 0.5), 1 - 0.5 * P(t, tFinal, 0.6)), e2 = Math.min(P(t, tRep + 0.2, 0.5), 1 - 0.5 * P(t, tFinal, 0.6));
      [[1080, COL.purple, P(t, tLeft, 0.5)], [1320, COL.ink, P(t, tLeft - 0.1, 0.5)], [1560, COL.blue, P(t, tRight, 0.5)]].forEach(([x, c, a]) => line(ctx, 1320, 470, x, 542, c, 0.4 * Math.min(a, e1 > 0 ? 1 : 0) * (1 - 0.5 * P(t, tFinal, 0.6)), 1.5));
      [[1080, [990, 1080, 1170]], [1560, [1470, 1560, 1650]]].forEach(([px, kids]) => kids.forEach((x, j) => line(ctx, px, 602, x, 678, j === 1 ? COL.ink : j === 0 ? COL.purple : COL.blue, 0.4 * e2, 1.5)));
      const cell = (x, y, v, st, a) => {
        if (a <= 0) return;
        const fill = st.final ? COL.blue : st.side === 'L' ? COL.lav : st.side === 'R' ? COL.sky : '#fff';
        const stroke = st.final ? COL.blue : st.pivot ? COL.ink : st.side === 'L' ? rgba(COL.purple, 0.6) : st.side === 'R' ? rgba(COL.blue, 0.6) : '#D0D0DA';
        ctx.save(); ctx.globalAlpha *= a;
        if (st.pivot && !st.final) glow(ctx, x, y, 48, COL.purple, 0.25 * st.pivot);
        box(ctx, x - sz / 2, y - sz / 2, sz, sz, { r: 12, fill, stroke, lw: st.pivot ? 2.5 : 1.5 });
        txt(ctx, String(v), x, y + 9, { size: 25, weight: 700, color: st.final ? '#fff' : COL.ink, align: 'center' });
        ctx.restore();
      };
      // ghosts of the earlier levels (the trace stays visible)
      vals.forEach(v => {
        const k = K[v];
        if (t > t01(v)) cell(...k[0], v, {}, 0.22 * P(t, t01(v), 0.3));
        if (t > t12(v)) cell(...k[1], v, { side: [2, 1, 3].includes(v) ? 'L' : 'R' }, 0.25 * P(t, t12(v), 0.3));
        if (t > t23(v)) cell(...k[v === 5 ? 1 : 2], v, { pivot: [5, 2, 8].includes(v) ? 1 : 0, side: ({ 1: 'L', 3: 'R', 7: 'L', 9: 'R' })[v] }, 0.3 * P(t, t23(v), 0.3));
      });
      vals.forEach(v => {
        const k = K[v];
        let p = k[0];
        // drop first, then slide: cells never pass over their neighbours
        const m1 = P(t, t01(v), 0.7, E.lin), m2 = P(t, t12(v), 0.7, E.lin), m3 = P(t, t23(v), 0.8, E.lin);
        const mv = (a, b, m) => [lerp(a[0], b[0], E.io(m)), lerp(a[1], b[1], E.o5(m))];
        const slide = (a, b, m) => [lerp(a[0], b[0], E.o5(m)), lerp(a[1], b[1], E.io(m))];
        p = mv(p, k[1], m1);
        if (t12(v) < Infinity) p = ([2, 8].includes(v) ? mv : slide)(p, k[2], m2);
        p = mv(p, k[3], m3);
        const piv = v === 5 ? P(t, tPivot, 0.3) : [2, 8].includes(v) ? P(t, tRep, 0.3) : 0;
        let side = null;
        if ([2, 1, 3].includes(v) && t > tLeft) side = 'L';
        if ([8, 9, 7].includes(v) && t > tRight) side = 'R';
        if (t > tRep + 0.5) side = ({ 1: 'L', 3: 'R', 7: 'L', 9: 'R' })[v] || side;
        if ([2, 8].includes(v) && t > tRep) side = null;
        cell(p[0], p[1], v, { pivot: piv, side, final: m3 > 0.6 }, ap0);
      });
      // captions for each step
      const caps = [[tWatch, 'Run it on real numbers'], [tPivot, 'Take the first number: the pivot'], [tLeft, 'Smaller ones go left'], [tRight, 'Bigger ones go right'], [tRep, 'Repeat on each side'], [tFinal, 'Every piece in order']];
      let ci = 0; caps.forEach((c, i) => { if (t >= c[0]) ci = i; });
      const ca = P(t, caps[ci][0], 0.35) * (t < k5 ? 1 : 1 - P(t, k5, 0.3));
      txt(ctx, caps[ci][1], 1320, 945, { size: 25, weight: 500, color: COL.soft, align: 'center', alpha: ca });
      const qs = P(t, k5, 0.5, E.back);
      if (qs > 0) rich(ctx, [{ t: 'That’s ', size: 26, color: COL.soft }, { t: 'quicksort', size: 26, weight: 700, color: COL.blue }, { t: ' · every step linked to its code', size: 26, color: COL.soft }], 1320, 945, 'center', clamp(qs));
      // the code that does each step, written on the trace itself
      const tags = [
        ['x < xs[0]', 1180, 506, COL.purple, tLeft], ['[xs[0]]', 1320, 506, COL.ink, tPivot + 0.2], ['x >= xs[0]', 1462, 506, COL.blue, tRight],
        ['f( … )', 1080, 640, COL.purple, tRep + 0.1], ['f( … )', 1560, 640, COL.purple, tRep + 0.3],
      ];
      tags.forEach(([s0, x, y, c, at], i) => {
        const a = clamp(P(t, at, 0.45, E.back)) * Math.max(1 - 0.55 * P(t, tFinal, 0.5), i < 3 ? P(t, tLink + i * 0.2, 0.4) : 0);
        pill(ctx, s0, x, y, { size: 15, h: 28, padX: 10, fam: 'mono', weight: 500, fill: '#fff', stroke: rgba(c, 0.75), color: c, alpha: a, lw: 1.5 });
      });
    }
  },

  // ------------------------------------------------------------------ 04 Deconstruction (sky)
  sky(ctx, t, S) {
    const s1 = S.c('s1'), s2 = S.c('s2'), s3 = S.c('s3'), s4 = S.c('s4'), s5 = S.c('s5'), s6 = S.c('s6');
    const ph4 = S.ph('s4'), ph5 = S.ph('s5'), ph6 = S.ph('s6');
    sectionTitle(ctx, '04', 'Deconstruct the phenomenon', t, s1);
    question(ctx, 'Why is the sky blue? And why are sunsets red?', t, s2);
    answerCard(ctx, 120, 350, 640, 600, t, s2 + 0.3, s3 + 0.6, EX.sky, { alpha: 1 - 0.55 * P(t, s3 + 0.5, 0.8), fsize: 26, flh: 42 });
    // causal chain
    const steps = [['Sunlight = every color', s3], ['Air scatters blue ≈ 5× more', s4], ['Blue fills the whole sky', s5], ['Sunset: long path, blue lost', s6]];
    const cur = steps.reduce((a, s, i) => (t >= s[1] ? i : a), -1);
    steps.forEach(([lab, at], i) => {
      const p = P(t, at - 0.1, 0.5, E.o); if (p <= 0) return;
      const x = 862 + i * 238, y = 398, on = i === cur;
      ctx.save(); ctx.globalAlpha *= p;
      dot(ctx, x + 13, y - 7, 13, on ? COL.blue : '#FFFFFF'); ring(ctx, x + 13, y - 7, 13, on ? COL.blue : COL.ink, 1, 1.6);
      txt(ctx, String(i + 1), x + 13, y - 1, { size: 15, weight: 700, color: on ? '#fff' : COL.ink, align: 'center' });
      const ls = wrap(ctx, lab, 180, { size: 17, weight: 600 });
      ls.forEach((l, j) => txt(ctx, l, x + 34, y - 2 + j * 21 - (ls.length - 1) * 8, { size: 17, weight: on ? 700 : 500, color: on ? COL.ink : COL.soft }));
      if (i < 3) arrowHead(ctx, x + 228, y - 7, 0, 8, COL.mute, 0.8);
      ctx.restore();
    });
    // scene geometry
    const E0 = [1330, 1760], R = 860, RA = 1030, O = [1330, 897];
    const clipR = [845, 440, 955, 520];
    const ap = P(t, s2 + 0.3, 0.8);
    if (ap <= 0) return;
    ctx.save(); ctx.globalAlpha *= ap; ctx.beginPath(); ctx.rect(...clipR); ctx.clip();
    // atmosphere band and its tint
    const sunsetP = P(t, s6 + 0.05, 1.3, E.io);
    const tint = P(t, s5 + 0.1, 1.6) * 0.34;
    ctx.beginPath(); ctx.arc(E0[0], E0[1], RA, 0, TAU); ctx.arc(E0[0], E0[1], R, 0, TAU, true);
    ctx.fillStyle = '#F4F6FB'; ctx.fill();
    if (tint > 0) {
      const g = ctx.createLinearGradient(845, 0, 1800, 0);
      g.addColorStop(0, sunsetP > 0 ? mixc('#3B82F6', '#F97316', sunsetP, tint * (1 + 0.6 * sunsetP)) : rgba('#3B82F6', tint));
      g.addColorStop(0.5, mixc('#3B82F6', '#FB923C', sunsetP * 0.7, tint));
      g.addColorStop(1, mixc('#3B82F6', '#6366F1', sunsetP * 0.5, tint * (1 - 0.35 * sunsetP)));
      ctx.fillStyle = g; ctx.fill();
    }
    ctx.strokeStyle = rgba('#B8C2DA', 0.8); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(E0[0], E0[1], RA, 0, TAU); ctx.stroke();
    // ground
    ctx.beginPath(); ctx.arc(E0[0], E0[1], R, 0, TAU); ctx.fillStyle = '#EDEDF2'; ctx.fill();
    ctx.strokeStyle = '#C9C9D4'; ctx.lineWidth = 1.5; ctx.stroke();
    // molecules
    const r = rng(77), mols = [];
    for (let i = 0; i < 120; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 1.5, rr = R + 12 + r() * (RA - R - 24); mols.push([E0[0] + Math.cos(a) * rr, E0[1] + Math.sin(a) * rr]); }
    const ma = P(t, s4, 0.6);
    mols.forEach(m => dot(ctx, m[0], m[1], 2.1, '#9AA1B8', 0.8 * ma));
    if (ma > 0) txt(ctx, 'air molecules', 1790, 744, { size: 15, fam: 'mono', color: COL.mute, align: 'right', alpha: ma * (1 - P(t, s5, 0.5)) });
    // sun position: noon -> sunset
    const noon = [1185, 520], dusk = [878, 830];
    const sun = [lerp(noon[0], dusk[0], sunsetP), lerp(noon[1], dusk[1], sunsetP) - Math.sin(Math.PI * sunsetP) * 60];
    const sunCol = mixc('#FFD45C', '#FF8A3D', sunsetP);
    glow(ctx, sun[0], sun[1], 90, '#FFC94A', 0.35 * P(t, s2 + 0.4, 0.6));
    ctx.fillStyle = sunCol; ctx.beginPath(); ctx.arc(sun[0], sun[1], 30, 0, TAU); ctx.fill();
    // the beam: six colors from the sun to you
    const SPEC = ['#DC2626', '#F97316', '#EAB308', '#16A34A', '#2563EB', '#7C3AED'];
    const beam = (from, a, reach, drawP) => {
      const dx = O[0] - from[0], dy = O[1] - from[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
      SPEC.forEach((c, i) => {
        const off = (i - 2.5) * 3.2, f = reach[i] * drawP;
        if (f <= 0) return;
        const g = ctx.createLinearGradient(from[0], from[1], from[0] + dx * f, from[1] + dy * f);
        g.addColorStop(0, rgba(c, a)); g.addColorStop(Math.max(0, 1 - 0.15 / Math.max(f, 0.15)), rgba(c, a)); g.addColorStop(1, rgba(c, reach[i] < 1 ? 0 : a));
        ctx.strokeStyle = g; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(from[0] + nx * off, from[1] + ny * off); ctx.lineTo(from[0] + dx * f + nx * off * (1 - f * 0.6), from[1] + dy * f + ny * off * (1 - f * 0.6)); ctx.stroke();
      });
      return [dx / len, dy / len, len];
    };
    const noonA = 1 - P(t, s6, 0.5);
    const bp = P(t, s3, 1.0, E.io);
    if (bp > 0 && noonA > 0) beam(noon, noonA, [1, 1, 1, 1, 1, 1], bp);
    // scattering: blue sprays off molecules in every direction
    const spray = (x, y, seed, a, cols = ['#2563EB', '#7C3AED', '#3B82F6']) => {
      for (let k = 0; k < 3; k++) {
        const ph = (t * 0.9 + hash(seed, k)) % 1, ang = hash(seed, k + 7) * TAU, Ls = 10 + 34 * ph;
        const c = cols[Math.floor(hash(seed, k + 3) * cols.length)];
        line(ctx, x, y, x + Math.cos(ang) * Ls, y + Math.sin(ang) * Ls, c, a * (1 - ph) * 0.9, 1.6);
      }
    };
    const sc1 = P(t, s4 + 0.3, 0.6) * noonA;
    if (sc1 > 0) {
      const [ux, uy, len] = [O[0] - noon[0], O[1] - noon[1], Math.hypot(O[0] - noon[0], O[1] - noon[1])];
      for (let j = 0; j < 7; j++) { const f = 0.55 + j * 0.06; spray(noon[0] + ux * f, noon[1] + uy * f, j + 300, sc1); }
    }
    const sc2 = P(t, s5, 0.8) * (1 - 0.6 * sunsetP);
    if (sc2 > 0) mols.forEach((m, i) => { if (i % 2 === 0) spray(m[0], m[1], i, sc2 * 0.7); });
    // from every direction
    const conv = P(t, (ph5[1] ?? s5 + 2.5) - 0.1, 0.8) * (1 - P(t, s6, 0.5));
    if (conv > 0) for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (i - 4) * 0.12, pR = RA - 30, px = E0[0] + Math.cos(a) * pR, py = E0[1] + Math.sin(a) * pR;
      const q = P(t, (ph5[1] ?? s5 + 2.5) + i * 0.06, 0.5);
      const ex = lerp(px, O[0], 0.88 * q), ey = lerp(py, O[1] - 8, 0.88 * q);
      line(ctx, px, py, ex, ey, '#2563EB', 0.6 * conv, 1.6);
      if (q > 0.2) arrowHead(ctx, ex, ey, Math.atan2(O[1] - py, O[0] - px), 8, '#2563EB', 0.7 * conv);
    }
    // sunset: long path, blue scattered away, red left
    const dp = P(t, (ph6[1] ?? s6 + 0.8) - 0.1, 0.9, E.io);
    if (dp > 0) {
      const lose = P(t, (ph6[2] ?? s6 + 2.7) - 0.1, 1.2, E.io);
      const reach = [1, 1, lerp(1, 0.72, lose), lerp(1, 0.5, lose), lerp(1, 0.34, lose), lerp(1, 0.22, lose)];
      beam(dusk, 1, reach, dp);
      if (lose > 0) { const ux = O[0] - dusk[0], uy = O[1] - dusk[1]; for (let j = 0; j < 6; j++) { const f = 0.08 + j * 0.06; spray(dusk[0] + ux * f, dusk[1] + uy * f, j + 500, lose); } }
      pill(ctx, '≈ 38× more air than at noon', 1120, 792, { size: 17, h: 32, padX: 14, fill: 'rgba(255,255,255,0.92)', color: COL.ink, weight: 600, alpha: P(t, (ph6[1] ?? s6 + 0.8) + 0.5, 0.5) });
      const red = P(t, (ph6[3] ?? s6 + 4.1) - 0.1, 0.6);
      if (red > 0) { glow(ctx, O[0] - 4, O[1] - 18, 40, '#F97316', 0.45 * red); txt(ctx, 'red is what’s left', O[0] + 26, O[1] - 40, { size: 20, weight: 600, color: '#E05A1A', alpha: red }); }
    }
    // you
    ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.arc(O[0], O[1] - 20, 6, 0, TAU); ctx.fill();
    line(ctx, O[0], O[1] - 14, O[0], O[1] - 2, COL.ink, 1, 3);
    txt(ctx, 'YOU', O[0], O[1] + 26, { size: 14, fam: 'mono', color: COL.gray, ls: 2, align: 'center' });
    ctx.restore();
    // inset: how much more blue scatters
    const ib = P(t, (ph4[1] ?? s4 + 2) - 0.1, 0.6, E.o) * (1 - P(t, s5 + 1.5, 0.6));
    if (ib > 0) {
      ctx.save(); ctx.globalAlpha *= ib;
      box(ctx, 1590, 452, 200, 178, { fill: 'rgba(255,255,255,0.92)', stroke: COL.cardB, r: 14 });
      txt(ctx, 'SCATTERING', 1610, 480, { size: 13, fam: 'mono', color: COL.gray, ls: 2 });
      const bars = [['red', '#DC2626', 1, '1×'], ['blue', '#2563EB', 4.8, '≈ 5×']];
      bars.forEach(([lab, c, v, tx], i) => {
        const x = 1630 + i * 80, h = 17 * v * ib;
        box(ctx, x - 16, 600 - h, 32, h, { r: 5, fill: c });
        txt(ctx, tx, x, 594 - h, { size: 16, weight: 700, color: c, align: 'center' });
        txt(ctx, lab, x, 620, { size: 13, fam: 'mono', color: COL.gray, align: 'center' });
      });
      ctx.restore();
    }
  },

  // ------------------------------------------------------------------ 05 Mind-fit (entropy)
  minds(ctx, t, S) {
    const n1 = S.c('n1'), n2 = S.c('n2'), n3 = S.c('n3'), n4 = S.c('n4'), n5 = S.c('n5'), n6 = S.c('n6');
    const ph5 = S.ph('n5'), ph6 = S.ph('n6');
    sectionTitle(ctx, '05', 'Fit the mind, not the average', t, n1);
    question(ctx, 'What is entropy?', t, n2);
    answerCard(ctx, 120, 350, 640, 600, t, n2 + 0.3, n3 + 0.5, EX.minds, { alpha: 1 - 0.55 * P(t, n3 + 0.3, 0.8), fsize: 24, flh: 40 });
    txt(ctx, 'ONE ANSWER FOR EVERYONE', 152, 920, { size: 14, fam: 'mono', color: COL.mute, ls: 2, alpha: P(t, n3, 0.6) });
    // shared idea: particles spreading out
    const bx = 1190, by = 392, bw = 260, bh = 104;
    const pb = P(t, n2 + 0.1, 0.6);
    if (pb > 0) {
      ctx.save(); ctx.globalAlpha *= pb;
      box(ctx, bx, by, bw, bh, { r: 10, fill: '#fff', stroke: '#C9C9D4' });
      line(ctx, bx + bw * 0.3, by + 6, bx + bw * 0.3, by + bh - 6, COL.gray, 1 - P(t, n2 + 0.6, 0.4), 2);
      const spread = P(t, n2 + 0.8, 4.0, E.o), r = rng(9);
      for (let i = 0; i < 46; i++) {
        const sx = bx + 10 + r() * (bw * 0.3 - 20), sy = by + 10 + r() * (bh - 20), ex = bx + 10 + r() * (bw - 20), ey = by + 10 + r() * (bh - 20), ph = r() * TAU;
        dot(ctx, lerp(sx, ex, spread) + Math.sin(t * 2 + ph) * 2.5, lerp(sy, ey, spread) + Math.cos(t * 1.7 + ph) * 2.5, 3.6, i % 3 ? COL.purple : COL.blue, 0.85);
      }
      txt(ctx, 'ONE IDEA', bx - 18, by + 30, { size: 14, fam: 'mono', color: COL.gray, ls: 2, align: 'right' });
      txt(ctx, 'entropy', bx - 18, by + 62, { size: 26, weight: 700, color: COL.ink, align: 'right' });
      ctx.restore();
    }
    const cards = [
      { lab: 'FOR A 10-YEAR-OLD', at: n3, x: 850, y: 548 },
      { lab: 'FOR A PHYSICIST', at: n4, x: 1330, y: 548 },
      { lab: 'FOR ADHD · ONE STEP AT A TIME', at: n5, x: 850, y: 772 },
      { lab: 'DYSLEXIA-FRIENDLY', at: n6, x: 1330, y: 772 },
    ];
    const allOn = P(t, (ph6[1] ?? n6 + 1) - 0.1, 0.5);
    cards.forEach((c, k) => {
      const p = P(t, c.at - 0.05, 0.6, E.o); if (p <= 0) return;
      const nextAt = cards[k + 1] ? cards[k + 1].at : Infinity;
      const act = Math.max(window01(t, c.at, nextAt, 0.25), allOn);
      const w = 460, h = 205, y = c.y + (1 - p) * 14;
      if (k < 2) dashed(ctx, [[bx + bw / 2, by + bh + 2], [bx + bw / 2, by + bh + 24], [c.x + w / 2, by + bh + 24], [c.x + w / 2, c.y - 4]], COL.purple, (0.25 + 0.5 * Math.max(act, allOn)) * p, 1.5);
      ctx.save(); ctx.globalAlpha *= p;
      const cream = k === 3;
      box(ctx, c.x, y, w, h, { fill: cream ? '#FFF8EA' : act > 0.5 ? '#FBF9FF' : '#fff', stroke: act > 0.3 ? rgba(COL.purple, 0.25 + 0.45 * act) : COL.cardB, lw: act > 0.3 ? 2 : 1.5 });
      txt(ctx, c.lab, c.x + 26, y + 38, { size: 14, fam: 'mono', color: COL.purple, ls: 2 });
      if (k === 0) {
        para(ctx, 'Your room gets messy on its own, but never tidies itself. Messy just has far more ways to happen.', c.x + 26, y + 82, 300, 31, { size: 22, color: COL.ink });
        // tidy vs messy blocks
        [0, 1, 2].forEach(i => box(ctx, c.x + 352 + i * 22, y + 70, 16, 16, { r: 3, fill: COL.purple }));
        const rr = rng(4); [0, 1, 2, 3, 4].forEach(i => { ctx.save(); ctx.translate(c.x + 345 + rr() * 80, y + 120 + rr() * 60); ctx.rotate(rr() * 2); box(ctx, -8, -8, 16, 16, { r: 3, fill: i % 2 ? COL.blue : COL.purple }); ctx.restore(); });
      } else if (k === 1) {
        rich(ctx, [{ t: 'S = k', size: 46, weight: 700, fam: 'disp', color: COL.ink }, { t: 'B', size: 24, weight: 700, color: COL.ink, dy: 10 }, { t: ' ln Ω', size: 46, weight: 700, fam: 'disp', color: COL.ink }], c.x + 26, y + 104, 'left');
        para(ctx, 'Entropy counts the microstates Ω that produce the same macrostate.', c.x + 26, y + 148, 410, 28, { size: 20, color: COL.soft });
      } else if (k === 2) {
        const stepT = [ph5[0] + 0.2, (ph5[1] ?? n5 + 1.6) + 0.1, (ph5[2] ?? n5 + 3.1) + 0.1];
        const lines3 = ['Things spread out.', 'Spread-out has far more arrangements.', 'So it almost never un-spreads.'];
        let cur = 0; stepT.forEach((s, i) => { if (t >= s) cur = i; });
        [0, 1, 2].forEach(i => { const on = i <= cur; dot(ctx, c.x + 32 + i * 22, y + 70, 6, on ? COL.blue : '#D6D6DE'); });
        txt(ctx, `${cur + 1} / 3`, c.x + 104, y + 76, { size: 15, fam: 'mono', color: COL.gray });
        const sp = P(t, stepT[cur], 0.4, E.o);
        para(ctx, lines3[cur], c.x + 26, y + 128 + (1 - sp) * 8, 410, 36, { size: 29, weight: 600, color: COL.ink, alpha: sp });
      } else {
        para(ctx, 'Messy has more ways to happen than tidy. So mess wins.', c.x + 26, y + 86, 330, 42, { size: 26, weight: 500, color: '#2A2A36', ls: 1.6 });
        const sx = c.x + 400, sy = y + 104;
        ctx.save(); ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.moveTo(sx - 12, sy - 7); ctx.lineTo(sx - 4, sy - 7); ctx.lineTo(sx + 6, sy - 15); ctx.lineTo(sx + 6, sy + 15); ctx.lineTo(sx - 4, sy + 7); ctx.lineTo(sx - 12, sy + 7); ctx.closePath(); ctx.fill(); ctx.restore();
        [12, 20].forEach((rad, i) => { ctx.save(); ctx.strokeStyle = rgba(COL.ink, 0.4 + 0.6 * Math.max(0, Math.sin(t * 4 - i))); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx + 6, sy, rad, -0.7, 0.7); ctx.stroke(); ctx.restore(); });
        txt(ctx, 'read aloud', sx, sy + 40, { size: 13, fam: 'mono', color: COL.gray, align: 'center' });
      }
      ctx.restore();
    });
  },
});
