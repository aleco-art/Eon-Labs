// One draw function per scene. Each receives (ctx, t, S) where t is seconds since
// the scene started and S gives narration cue times (S.c, S.e, S.ph).

const HUMAN = makeHuman(7, 190, 150);
const LAT = makeLattice(5, 8, 3, 3);

const LANES = ['Human voice', 'Visible math', 'Living code', 'Deconstruction', 'Mind-fit'];

const TEXT = {
  wall: "Neural networks learn by minimizing a loss function L(θ) that quantifies the discrepancy between predicted outputs ŷ and ground-truth labels y across a training distribution. During the forward pass, inputs are propagated through successive affine transformations and nonlinear activation functions, producing intermediate representations at each layer. The loss is then differentiated with respect to every parameter using backpropagation, a recursive application of the chain rule that computes partial derivatives ∂L/∂w layer by layer, from the output back toward the input. These gradients are aggregated over mini-batches sampled stochastically from the dataset, yielding an unbiased but high-variance estimate of the true gradient. An optimizer such as stochastic gradient descent, or an adaptive variant like Adam, then updates each parameter in the direction of steepest descent, scaled by a learning rate η that governs step size and, consequently, convergence stability. Regularization techniques including weight decay, dropout, and batch or layer normalization constrain the hypothesis space and mitigate overfitting, while learning-rate schedules such as cosine annealing with warm-up modulate optimization dynamics over time. Because the loss landscape of deep networks is high-dimensional and non-convex, the procedure does not guarantee a global minimum; empirically, however, overparameterized models tend to settle in wide, flat basins associated with better generalization. Initialization schemes such as Xavier or He initialization preserve activation variance across depth, preventing vanishing or exploding gradients, and residual connections further stabilize gradient flow in very deep architectures. Over many epochs, the parameters converge toward a configuration in which the network's internal representations encode statistically useful features of the data, enabling it to generalize to unseen examples drawn from a similar distribution. Evaluation on held-out validation sets, early stopping, and hyperparameter search over batch size, learning rate and architecture complete the training pipeline.",
};

// ---------- particles ----------
// Deterministic particle i, spawned every dt from t0; returns progress u in [0,1) or -1.
function particles(t, t0, dt, life, fn, t1 = Infinity) {
  if (t < t0) return;
  const iMax = Math.floor((Math.min(t, t1) - t0) / dt), iMin = Math.max(0, Math.ceil((t - life - t0) / dt));
  for (let i = iMin; i <= iMax; i++) {
    const s = t0 + i * dt, u = (t - s) / life;
    if (u >= 0 && u < 1) fn(i, u, s);
  }
}

const SCENES = {
  // ------------------------------------------------------------------ intro
  intro(ctx, t, S) {
    const i1 = S.c('i1'), i2 = S.c('i2');
    rise(ctx, 'HUMAN × AI', 960, 252, { size: 76, weight: 800, fam: 'disp', align: 'center', ls: -0.5 }, P(t, 0.0, 0.8, E.o));
    const hx = 600, ax = 1320, cy = 525;
    drawHuman(ctx, HUMAN, t, { cx: hx, cy, appear: P(t, 0.0, 1.3, E.lin) });
    drawLattice(ctx, LAT, t, { cx: ax, cy, appear: P(t, 0.15, 1.3, E.lin) });
    const rA = P(t, 0.6, 1.2);
    ribbon(ctx, { x0: hx + 110, x1: ax - 70, y: cy - 34, amp: 20, freq: 1.1, phase: 0, n: 9, spread: 2.6, alpha: 0.85 * rA, c0: COL.purple, c1: '#8B5CF6', width: 2 }, t);
    ribbon(ctx, { x0: hx + 110, x1: ax - 70, y: cy + 30, amp: 16, freq: 1.4, phase: 2, n: 9, spread: 2.6, alpha: 0.85 * rA, c0: '#3B82F6', c1: COL.blue, width: 2 }, t);
    // a flood of answers from the AI; only a few are absorbed by the human
    const xa = ax - 120, xh = hx + 150;
    particles(t, i1, 0.014, 1.7, (i, u) => {
      const keep = hash(i, 2) < 0.12, y0 = (hash(i, 1) - 0.5) * 220;
      const x = lerp(xa, keep ? hx + 30 : xh - 40, u);
      const spreadOut = keep ? 0 : Math.max(0, u - 0.62) * 2.6;
      const y = cy + y0 * (0.55 + 0.45 * Math.cos(Math.PI * u)) + Math.sin(u * 9 + i) * 8 + (hash(i, 3) - 0.5) * 260 * spreadOut;
      let a = Math.min(1, u * 8) * (keep ? (u > 0.85 ? (1 - u) / 0.15 : 1) : Math.max(0, 1 - Math.max(0, u - 0.6) / 0.3));
      const c = keep && u > 0.7 ? mixc(COL.blue, COL.purple, (u - 0.7) / 0.3, 0.9 * a) : rgba(COL.blue, 0.7 * a);
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, keep ? 3 : 2.2, 0, TAU); ctx.fill();
    });
    rise(ctx, 'Human', hx, 795, { size: 28, weight: 600, color: COL.purple, align: 'center' }, P(t, 0.6, 0.7, E.o));
    rise(ctx, 'AI', ax, 795, { size: 28, weight: 600, color: COL.blue, align: 'center' }, P(t, 0.7, 0.7, E.o));
    const p2 = P(t, i2 + 0.15, 0.7, E.o), p3 = P(t, i2 + 1.05, 0.7, E.o);
    if (p2 > 0) {
      ctx.save(); ctx.globalAlpha *= p2; ctx.translate(0, (1 - p2) * 12);
      rich(ctx, [
        { t: 'Answer', size: 46, weight: 600, fam: 'disp', color: COL.blue },
        { t: '   ≠   ', size: 46, weight: 400, fam: 'disp', color: COL.mute, alpha: p3 },
        { t: 'Understanding', size: 46, weight: 600, fam: 'disp', color: COL.purple, alpha: p3 },
      ], 960, 905, 'center');
      ctx.restore();
    }
  },

  // ------------------------------------------------------------------ wall of text
  wall(ctx, t, S) {
    const w1 = S.c('w1'), w2 = S.c('w2'), ph = S.ph('w2');
    const X = 160, Y = 160, Wd = 1100, Hd = 800;
    const ap = P(t, 0, 0.6, E.o);
    ctx.save(); ctx.globalAlpha *= ap; ctx.translate(0, (1 - ap) * 16);
    rrect(ctx, X, Y, Wd, Hd, 22); ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(20,20,60,0.08)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 10; ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.strokeStyle = COL.cardB; ctx.lineWidth = 1.5; ctx.stroke();
    [0, 1, 2].forEach(k => dot(ctx, X + 32 + k * 20, Y + 30, 6, '#DCDCE4'));
    txt(ctx, 'AI ASSISTANT', X + Wd / 2, Y + 36, { size: 15, fam: 'mono', color: COL.mute, ls: 2, align: 'center' });
    line(ctx, X, Y + 62, X + Wd, Y + 62, COL.cardB, 1, 1.5);
    // user question
    const q = 'How does a neural network actually learn?';
    const qa = P(t, 0.25, 0.5, E.o);
    if (qa > 0) {
      const qw = measure(ctx, q, { size: 24 }) + 48;
      ctx.save(); ctx.globalAlpha *= qa;
      rrect(ctx, X + Wd - 40 - qw, Y + 92, qw, 58, 20); ctx.fillStyle = COL.lav; ctx.fill();
      txt(ctx, q, X + Wd - 40 - qw + 24, Y + 129, { size: 24, color: COL.ink });
      ctx.restore();
    }
    // streamed answer
    const top = Y + 186, bottom = Y + Hd - 34, lh = 33, maxW = Wd - 90;
    const o = { size: 21, color: '#3C3C48' };
    const lines = wrap(ctx, TEXT.wall, maxW, o);
    const totalChars = TEXT.wall.length;
    const shown = P(t, 1.15, 5.9, E.lin) * totalChars;
    // fractional line position for smooth scrolling
    let acc = 0, lineF = 0;
    for (let i = 0; i < lines.length; i++) { const L = lines[i].length + 1; if (shown < acc + L) { lineF = i + (shown - acc) / L; break; } acc += L; lineF = i + 1; }
    const areaH = bottom - top, scroll = Math.max(0, (lineF + 1) * lh - areaH);
    const blurP = P(t, w2 + 0.35, 1.2, E.io);
    ctx.save(); ctx.beginPath(); ctx.rect(X + 20, top - 12, Wd - 40, areaH + 12); ctx.clip();
    if (blurP > 0) ctx.filter = `blur(${(blurP * 2.6).toFixed(2)}px)`;
    ctx.globalAlpha *= 1 - 0.45 * blurP;
    if (t > 0.85 && t < 1.3) [0, 1, 2].forEach(k => dot(ctx, X + 50 + k * 16, top, 4.5, COL.mute, 0.4 + 0.6 * Math.abs(Math.sin(t * 6 + k))));
    let left = shown;
    lines.forEach((ln, i) => {
      if (left <= 0) return;
      const y = top + 10 + i * lh - scroll;
      if (y > top - 40 && y < bottom + 40) txt(ctx, ln.slice(0, Math.floor(left)), X + 45, y, o);
      left -= ln.length + 1;
    });
    ctx.filter = 'none';
    ctx.restore();
    // fade at the top/bottom edges of the scroll area
    const gT = ctx.createLinearGradient(0, top - 12, 0, top + 46); gT.addColorStop(0, 'rgba(255,255,255,1)'); gT.addColorStop(1, 'rgba(255,255,255,0)');
    if (scroll > 0) { ctx.fillStyle = gT; ctx.fillRect(X + 20, top - 12, Wd - 40, 58); }
    ctx.restore();
    // stats column
    const words = TEXT.wall.slice(0, Math.floor(shown)).split(/\s+/).filter(Boolean).length;
    const stats = [['WORDS', words.toLocaleString('en-US'), COL.ink], ['DIAGRAMS', '0', COL.purple], ['EXAMPLES FOR YOU', '0', COL.purple], ['CHECKS FOR UNDERSTANDING', '0', COL.purple]];
    stats.forEach(([k, v, c], i) => {
      const p = P(t, 1.3 + i * 0.35, 0.6, E.o);
      const y = 270 + i * 170;
      rise(ctx, k, 1370, y, { size: 16, fam: 'mono', color: COL.gray, ls: 2 }, p, 10);
      rise(ctx, v, 1370, y + 74, { size: 72, weight: 700, fam: 'disp', color: c }, p, 10);
      if (i < 3) line(ctx, 1370, y + 112, 1790, y + 112, COL.rule, p, 1.5);
    });
    // verdict pills
    const p1 = P(t, ph[1] ?? w2 + 1.1, 0.45, E.back), pc = P(t, (ph[1] ?? w2 + 1.1) + 0.55, 0.45, E.back), pu = P(t, ph[2] ?? w2 + 2.4, 0.5, E.back);
    const cy = 600;
    pill(ctx, 'Correct', 470, cy, { size: 26, h: 64, fill: '#fff', stroke: COL.blue, color: COL.blue, icon: 'check', alpha: clamp(p1), lw: 2 });
    pill(ctx, 'Complete', 710, cy, { size: 26, h: 64, fill: '#fff', stroke: COL.blue, color: COL.blue, icon: 'check', alpha: clamp(pc), lw: 2 });
    const pulse = 0.5 + 0.5 * Math.sin(t * 5);
    pill(ctx, 'Understood', 975, cy, { size: 26, h: 64, fill: COL.lav, stroke: rgba(COL.purple, 0.5 + 0.5 * pulse), color: COL.purple, icon: 'q', alpha: clamp(pu), lw: 2 });
  },

  // ------------------------------------------------------------------ bottleneck + hypothesis
  channel(ctx, t, S) {
    const c1 = S.c('c1'), c2 = S.c('c2'), h1 = S.c('h1'), h2 = S.c('h2'), h3 = S.c('h3');
    const ph3 = S.ph('h3'), tNext = ph3[2] ?? h3 + 4.7;
    const hx = 420, ax = 1500, cy = 560, px0 = 700, px1 = 1240;
    const wide = P(t, h1 + 0.4, 1.8, E.io);
    // titles
    const tOut = 1 - P(t, h1 - 0.45, 0.4);
    rise(ctx, "The bottleneck isn't intelligence.", 960, 236, { size: 54, weight: 600, fam: 'disp', align: 'center', alpha: tOut }, P(t, c1, 0.7, E.o));
    rise(ctx, "It's the channel.", 960, 306, { size: 54, weight: 700, fam: 'disp', align: 'center', color: COL.blue, alpha: tOut }, P(t, c2 + 0.9, 0.7, E.o));
    rise(ctx, 'OUR HYPOTHESIS', 960, 190, { size: 18, fam: 'mono', color: COL.blue, align: 'center', ls: 3 }, P(t, h1, 0.6, E.o), 8);
    rise(ctx, 'Adapt how AI explains — not just what it says.', 960, 262, { size: 54, weight: 600, fam: 'disp', align: 'center' }, P(t, h1 + 0.15, 0.8, E.o));

    drawHuman(ctx, HUMAN, t, { cx: hx, cy, scale: 0.82, appear: P(t, 0, 1.2, E.lin), glow: P(t, h1 + 1.6, 2.0) });
    drawLattice(ctx, LAT, t, { cx: ax, cy, scale: 0.92, appear: P(t, 0.1, 1.2, E.lin), glow: 0.6 });
    rise(ctx, 'Human', hx, 790, { size: 28, weight: 600, color: COL.purple, align: 'center' }, P(t, 0.4, 0.6, E.o));
    rise(ctx, 'AI', ax, 790, { size: 28, weight: 600, color: COL.blue, align: 'center' }, P(t, 0.5, 0.6, E.o));

    // the narrow pipe ("text")
    const pipeA = P(t, 0.3, 0.8) * (1 - wide);
    const hh = lerp(13, 150, wide);
    if (pipeA > 0) {
      ctx.save(); ctx.globalAlpha *= pipeA; ctx.strokeStyle = '#B8B8C6'; ctx.lineWidth = 2;
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(px0 - 30, cy + sgn * (hh + 40));
        ctx.bezierCurveTo(px0 + 10, cy + sgn * (hh + 4), px0 + 10, cy + sgn * hh, px0 + 60, cy + sgn * hh);
        ctx.lineTo(px1 - 60, cy + sgn * hh);
        ctx.bezierCurveTo(px1 - 10, cy + sgn * hh, px1 - 10, cy + sgn * (hh + 4), px1 + 30, cy + sgn * (hh + 70));
        ctx.stroke();
      }
      ctx.restore();
      txt(ctx, 'TEXT  ·  ONE WORD AT A TIME', (px0 + px1) / 2, cy - hh - 22, { size: 16, fam: 'mono', color: COL.gray, ls: 2, align: 'center', alpha: pipeA * P(t, c2, 0.6) });
    }
    // lanes (the wide channel)
    const laneY = (k, u) => cy + (k - 2) * 62 * wide + (k - 2) * 8 * (1 - wide);
    const laneOpts = k => ({ amp: 10 * wide, freq: 1.2 + k * 0.15, phase: k * 1.3, speed: 1.3, n: 5, spread: 2, strandA: 0.14 });
    if (wide > 0) {
      for (let k = 0; k < 5; k++) {
        const pulse = window01(t, tNext + k * 0.2, tNext + k * 0.2 + 0.8, 0.25);
        ribbon(ctx, { x0: px0 - 70, x1: px1 + 70, y: laneY(k), ...laneOpts(k), alpha: wide * (0.75 + 0.25 * pulse), width: 2 + pulse * 2 }, t);
      }
    }
    // particles
    particles(t, 0.4, 0.011, 2.6, (i, u, s) => {
      const wideAtSpawn = s > h1 + 0.9;
      const y0 = cy + (hash(i, 1) - 0.5) * 300;
      let x, y, a = 1, col = COL.blue;
      if (!wideAtSpawn) {
        const pass = hash(i, 4) < 0.09;
        if (u < 0.3) { const q = u / 0.3; x = lerp(ax - 160, px1 + 20, q); y = lerp(y0, pass ? cy + (hash(i, 5) - 0.5) * 14 : lerp(y0, cy, 0.55), E.io(q)); }
        else if (pass) {
          if (u < 0.8) { const q = (u - 0.3) / 0.5; x = lerp(px1 + 20, px0 - 10, q); y = cy + (hash(i, 5) - 0.5) * 14; }
          else { const q = (u - 0.8) / 0.2; x = lerp(px0 - 10, hx + 40, q); y = cy + (hash(i, 6) - 0.5) * 200 * q; a = 1 - q * 0.6; }
          col = x < px0 + 40 ? COL.purple : COL.blue;
        } else {
          const q = (u - 0.3) / 0.7; x = px1 + 24 + hash(i, 7) * 70 + Math.sin(t * 3 + i) * 4; y = lerp(lerp(y0, cy, 0.55), cy + (hash(i, 8) - 0.5) * 230, E.o(q)); a = 1 - q;
        }
      } else {
        const k = i % 5;
        const q = u;
        x = lerp(ax - 160, hx + 40, q);
        const uu = clamp((x - (px0 - 70)) / ((px1 + 70) - (px0 - 70)));
        const ly = laneY(k) + waveY(uu, t, laneOpts(k), 0);
        const jit = (hash(i, 9) - 0.5) * 16 + Math.sin(t * 2.3 + i) * 2.5;
        y = x > px1 + 70 ? lerp(y0, ly + jit, clamp((ax - 160 - x) / (ax - 160 - px1 - 70))) : x < px0 - 70 ? ly + jit + (ly - cy) * 0.6 * clamp((px0 - 70 - x) / 200) : ly + jit;
        a = q > 0.85 ? (1 - q) / 0.15 : 1;
        col = x < px0 ? COL.purple : COL.blue;
      }
      a *= Math.min(1, u * 10) * (1 - pipeA * 0) ;
      dot(ctx, x, y, 1.8 + hash(i, 11) * 1.4, col, 0.75 * a);
    });
    // lane labels
    if (wide > 0) {
      for (let k = 0; k < 5; k++) {
        const p = P(t, h1 + 1.3 + k * 0.28, 0.5, E.o);
        if (p <= 0) continue;
        const pulse = window01(t, tNext + k * 0.2, tNext + k * 0.2 + 0.8, 0.25);
        const cx = (px0 + px1) / 2, y = laneY(k) + waveY(0.5, t, laneOpts(k), 0);
        pill(ctx, LANES[k], cx, y, { size: 19, h: 36, padX: 16, fill: '#fff', stroke: mixc(COL.purple, COL.blue, k / 4, 0.35 + 0.65 * pulse), color: mixc(COL.purple, COL.blue, k / 4), alpha: p, lw: 1.5 });
      }
    }
    // 50x target
    const p50 = P(t, h2 + 0.05, 0.7, E.o), pTag = P(t, h2 + 1.0, 0.6, E.o);
    if (p50 > 0) {
      ctx.save(); ctx.globalAlpha *= p50; ctx.translate(0, (1 - p50) * 14);
      rich(ctx, [
        { t: 'up to  ', size: 36, weight: 400, color: COL.soft },
        { t: '50×', size: 88, weight: 800, fam: 'disp', color: COL.blue },
        { t: '  faster understanding', size: 36, weight: 600, color: COL.ink },
      ], 960, 912, 'center');
      ctx.restore();
    }
    // today vs. next
    const pT = P(t, h3 + 0.1, 0.6, E.o) * (1 - P(t, tNext - 0.2, 0.4)), pN = P(t, tNext - 0.1, 0.6, E.o);
    if (pT > 0) rich(ctx, [{ t: 'TODAY   ', size: 17, fam: 'mono', color: COL.mute, ls: 2 }, { t: 'analogies  ·  the occasional diagram', size: 24, color: COL.soft }], 960, 360, 'center', pT);
    if (pN > 0) rich(ctx, [{ t: 'NEXT   ', size: 17, fam: 'mono', color: COL.blue, ls: 2 }, { t: 'five directions beyond today’s assistants', size: 24, weight: 600, color: COL.ink }], 960, 360, 'center', pN);
    txt(ctx, 'RESEARCH TARGET  ·  TO BE TESTED', 960, 952, { size: 15, fam: 'mono', color: COL.mute, ls: 2.5, align: 'center', alpha: pTag });
  },

  // ------------------------------------------------------------------ resonance
  resonance(ctx, t, S) {
    const r1 = S.c('r1'), r2 = S.c('r2'), ph2 = S.ph('r2');
    const ph1 = S.ph('r1'), words = [0, 1, 2, 3, 4].map(k => ph1[k] ?? r1 + 0.02 + k * 1.2);
    const tRes = (ph2[1] ?? r2 + 0.7) + 0.9;
    rise(ctx, 'AI × Human', 960, 196, { size: 44, weight: 400, align: 'center' }, P(t, 0.1, 0.7, E.o));
    const sw = P(t, tRes, 0.7);
    rise(ctx, 'Dissonance', 960, 288, { size: 84, weight: 800, fam: 'disp', align: 'center', color: COL.purple, alpha: 1 - sw }, P(t, 0.2, 0.7, E.o));
    if (sw > 0) txt(ctx, 'Resonance', 960, 288, { size: 84, weight: 800, fam: 'disp', align: 'center', color: COL.blue, alpha: sw });

    const hx = 470, ax = 1450, cy = 560, lx0 = 640, lx1 = 1300;
    const resolved = k => P(t, words[k] + 0.1, 0.9, E.io);
    const allR = [0, 1, 2, 3, 4].reduce((a, k) => a + resolved(k), 0) / 5;
    drawHuman(ctx, HUMAN, t, { cx: hx, cy, scale: 0.84, scatter: 0.22 * (1 - allR), glow: sw });
    drawLattice(ctx, LAT, t, { cx: ax, cy, scale: 0.9, glow: sw });
    txt(ctx, 'Human', hx, 785, { size: 28, weight: 600, color: COL.purple, align: 'center' });
    txt(ctx, 'AI', ax, 785, { size: 28, weight: 600, color: COL.blue, align: 'center' });
    for (let k = 0; k < 5; k++) {
      const rk = resolved(k), y = cy + (k - 2) * 52;
      ribbon(ctx, { x0: lx0, x1: lx1, y, amp: 9 + 5 * (1 - rk), freq: 1.2 + 0.2 * k, phase: k, n: 4, spread: 2, dis: 1 - rk, alpha: 0.35 + 0.6 * rk, width: 1.6 + rk * 0.8, strandA: 0.12 }, t);
      if (rk > 0) pill(ctx, LANES[k], (lx0 + lx1) / 2, y + waveY(0.5, t, { amp: 9, freq: 1.2 + 0.2 * k, phase: k }, 0), { size: 19, h: 34, padX: 15, fill: '#fff', stroke: mixc(COL.purple, COL.blue, k / 4, 0.4), color: mixc(COL.purple, COL.blue, k / 4), alpha: clamp(P(t, words[k], 0.4, E.back)), lw: 1.5 });
    }
    // bottom wave: dissonance -> resonance
    const d = 1 - P(t, r2 + 0.3, 2.2, E.io);
    const wy = 892;
    ribbon(ctx, { x0: 520, x1: 1400, y: wy, amp: 36, freq: 2.1, phase: 0, speed: 1.1, n: 12, spread: 2.4, dis: 0.55 * d, c0: COL.purple, c1: '#8B5CF6', width: 2.4 }, t);
    ribbon(ctx, { x0: 520, x1: 1400, y: wy, amp: 36, freq: lerp(3.1, 2.1, 1 - d), phase: lerp(2.2, 0.15, 1 - d), speed: lerp(1.9, 1.1, 1 - d), n: 12, spread: 2.4, dis: 0.55 * d, c0: '#3B82F6', c1: COL.blue, width: 2.4 }, t);
  },

  // ------------------------------------------------------------------ impact
  impact(ctx, t, S) {
    const cues = ['m1', 'm2', 'm3', 'm4'].map(id => S.c(id));
    const end = S.e('m4');
    rise(ctx, 'Potential impact', 960, 232, { size: 64, weight: 700, fam: 'disp', align: 'center' }, P(t, 0.05, 0.7, E.o));
    const cols = [
      { lab: 'MEDICINE', text: 'A patient who truly understands their diagnosis.' },
      { lab: 'EDUCATION', text: 'A student who sees calculus instead of memorizing it.' },
      { lab: 'ENGINEERING', text: 'An engineer who grasps a million-line codebase in an afternoon.' },
      { lab: 'DECISIONS', text: 'A team that sees the risk before it decides.' },
    ];
    cols.forEach((c, k) => {
      const at = cues[k] - 0.1, p = P(t, at, 0.7, E.o);
      if (p <= 0) return;
      const cx = 315 + k * 430, vy = 450;
      const active = (t < (cues[k + 1] ?? Infinity) - 0.1) || t > end + 0.2;
      const focus = active ? 1 : 0.5;
      ctx.save(); ctx.globalAlpha *= p * (0.55 + 0.45 * focus); ctx.translate(0, (1 - p) * 16);
      impactVisual(ctx, k, cx, vy, t - at);
      txt(ctx, c.lab, cx, 650, { size: 16, fam: 'mono', color: active ? COL.blue : COL.gray, ls: 3, align: 'center' });
      const ls = wrap(ctx, c.text, 350, { size: 27, weight: 500 });
      ls.forEach((ln, i) => txt(ctx, ln, cx, 702 + i * 37, { size: 27, weight: 500, color: COL.ink, align: 'center' }));
      ctx.restore();
    });
  },

  // ------------------------------------------------------------------ close
  close(ctx, t, S) {
    const x1 = S.c('x1'), x2 = S.c('x2'), p2 = S.ph('x2');
    const tU = (p2[1] ?? x2 + 1.3);
    const qOut = 1 - P(t, x2 - 0.2, 0.45);
    rise(ctx, 'How can AI communicate', 960, 250, { size: 56, weight: 400, fam: 'disp', align: 'center', alpha: qOut }, P(t, x1, 0.7, E.o));
    rise(ctx, 'in ways people truly understand?', 960, 322, { size: 56, weight: 700, fam: 'disp', align: 'center', color: COL.blue, alpha: qOut }, P(t, x1 + 0.35, 0.7, E.o));
    rise(ctx, 'Not just correct.', 960, 262, { size: 58, weight: 500, fam: 'disp', align: 'center', color: COL.mute }, P(t, x2 + 0.15, 0.6, E.o));
    rise(ctx, 'Understood.', 960, 360, { size: 92, weight: 800, fam: 'disp', align: 'center', color: COL.blue }, P(t, tU + 0.2, 0.7, E.o));
    // loop shape: a triangle that relaxes into a circle
    const m = 1 - P(t, tU, 1.6, E.io), R = 140, cx = 960, cy = 660, rot = t * 0.35;
    const pd = P(t, 0.1, 1.6, E.io);
    ctx.save();
    for (let k = 0; k < 9; k++) {
      ctx.beginPath();
      for (let i = 0; i <= 240 * pd; i++) {
        const a = (i / 240) * TAU + rot + k * 0.012;
        const rr = R * (1 + m * 0.2 * Math.cos(3 * (a - rot)) + k * 0.012 * (1 - m * 0.5));
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = hgrad(ctx, cx - R, cx + R, COL.purple, COL.blue, k === 4 ? 1 : 0.18); ctx.lineWidth = k === 4 ? 3 : 1; ctx.stroke();
    }
    ctx.restore();
    glow(ctx, cx, cy, 200, COL.blue, 0.12 * (1 - m));
    logo(ctx, cx - 42, cy - 38, 84, P(t, tU + 0.6, 0.8));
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

// ---------- small line icons for the analogy cards ----------
function impactVisual(ctx, k, cx, cy, t) {
  if (k === 0) { // natural-frequency grid
    for (let i = 0; i < 100; i++) {
      const c = i % 10, r = Math.floor(i / 10), x = cx - 90 + c * 20, y = cy - 90 + r * 20;
      const a = P(t, c * 0.04 + r * 0.03, 0.3);
      const sick = i === 34, pos = [7, 22, 41, 58, 63, 76, 85, 91, 98].includes(i);
      const q = P(t, 0.9, 0.5);
      dot(ctx, x, y, 5, sick ? (q > 0 ? COL.purple : COL.dot) : pos ? (q > 0 ? COL.blue : COL.dot) : COL.dot, a * (sick || pos ? 1 : 0.9));
      if (sick && q > 0) { ring(ctx, x, y, 10, COL.blue, q, 1.6); glow(ctx, x, y, 26, COL.purple, 0.3 * q); }
    }
  } else if (k === 1) { // derivative: tangent sliding on a curve
    const x0 = cx - 150, x1 = cx + 150, f = x => cy + 95 - Math.pow((x - x0) / 300, 2) * 190;
    line(ctx, x0, cy + 105, x1, cy + 105, COL.rule, 1, 1.5); line(ctx, x0, cy + 105, x0, cy - 110, COL.rule, 1, 1.5);
    ctx.strokeStyle = hgrad(ctx, x0, x1); ctx.lineWidth = 3; plot(ctx, f, x0, x1, 3, P(t, 0, 0.9, E.io)); ctx.stroke();
    const px = lerp(x0 + 50, x1 - 30, 0.5 + 0.5 * Math.sin(t * 1.3 - 1.2)), py = f(px), d = (f(px + 1) - f(px - 1)) / 2, L = 80;
    const a = P(t, 0.8, 0.5);
    line(ctx, px - L, py - d * L, px + L, py + d * L, COL.purple, a, 2.2);
    dot(ctx, px, py, 7, COL.purple, a); ring(ctx, px, py, 13, COL.purple, 0.3 * a, 1.5);
    txt(ctx, `slope ${(-d).toFixed(2)}`, px + 16, py + 34, { size: 14, fam: 'mono', color: COL.purple, alpha: a });
  } else if (k === 2) { // codebase map: tree with a traced path
    const lv = [[cx, cy - 100]], l1 = [-110, 0, 110].map(dx => [cx + dx, cy - 25]), l2 = [];
    l1.forEach(([x]) => [-38, 0, 38].forEach(dx => l2.push([x + dx, cy + 50])));
    const path = Math.floor(t / 1.4) % 3, leaf = path * 3 + ((Math.floor(t / 1.4) + 1) % 3);
    const a0 = P(t, 0, 0.6);
    l1.forEach(([x, y], i) => line(ctx, cx, cy - 100, x, y, i === path ? COL.purple : COL.blue, a0 * (i === path ? 0.9 : 0.3), i === path ? 2.4 : 1.2));
    l2.forEach(([x, y], i) => { const par = l1[Math.floor(i / 3)]; const on = i === leaf; line(ctx, par[0], par[1], x, y, on ? COL.purple : COL.blue, a0 * (on ? 0.9 : 0.25), on ? 2.4 : 1); });
    for (let i = 0; i < 27; i++) { const x = cx - 150 + i * (300 / 26), y = cy + 112; const par = l2[Math.floor(i / 3)]; line(ctx, par[0], par[1], x, y, COL.blue, a0 * 0.12, 1); dot(ctx, x, y, 2.5, COL.blue, a0 * 0.45); }
    dot(ctx, cx, cy - 100, 9, COL.blue, a0); l1.forEach(([x, y], i) => dot(ctx, x, y, 7, i === path ? COL.purple : COL.blue, a0));
    l2.forEach(([x, y], i) => dot(ctx, x, y, 5, i === leaf ? COL.purple : COL.blue, a0 * (i === leaf ? 1 : 0.6)));
  } else { // risk: distribution with a shaded tail
    const x0 = cx - 165, x1 = cx + 165, base = cy + 100, g = x => base - 175 * Math.exp(-Math.pow((x - cx + 20) / 70, 2) / 2);
    const thr = cx + 60 + 25 * Math.sin(t * 1.1);
    const a = P(t, 0, 0.8);
    ctx.save(); ctx.beginPath(); ctx.moveTo(thr, base); for (let x = thr; x <= x1; x += 2) ctx.lineTo(x, g(x)); ctx.lineTo(x1, base); ctx.closePath();
    ctx.fillStyle = rgba(COL.purple, 0.22 * a); ctx.fill(); ctx.restore();
    line(ctx, x0, base, x1, base, COL.rule, a, 1.5);
    ctx.strokeStyle = hgrad(ctx, x0, x1, COL.blue, COL.purple, a); ctx.lineWidth = 3; plot(ctx, g, x0, x1, 3, P(t, 0, 0.9, E.io)); ctx.stroke();
    line(ctx, thr, base + 6, thr, cy - 95, COL.purple, a * 0.8, 1.6, [4, 5]);
    txt(ctx, 'RISK', x1, cy - 20, { size: 14, fam: 'mono', color: COL.purple, ls: 2, align: 'right', alpha: a });
  }
}
