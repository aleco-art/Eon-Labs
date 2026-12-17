// One draw function per scene. Each receives (ctx, t, S) where t is seconds since
// the scene started and S gives narration cue times (S.c, S.e, S.ph).

const HUMAN = makeHuman(7, 190, 150);
const LAT = makeLattice(5, 8, 3, 3);
const HUMAN_S = makeHuman(11, 190, 130);

const LANES = ['Structure', 'Representation', 'Analogy', 'Interaction', 'Feedback'];

const TEXT = {
  wall: "Neural networks learn by minimizing a loss function L(θ) that quantifies the discrepancy between predicted outputs ŷ and ground-truth labels y across a training distribution. During the forward pass, inputs are propagated through successive affine transformations and nonlinear activation functions, producing intermediate representations at each layer. The loss is then differentiated with respect to every parameter using backpropagation, a recursive application of the chain rule that computes partial derivatives ∂L/∂w layer by layer, from the output back toward the input. These gradients are aggregated over mini-batches sampled stochastically from the dataset, yielding an unbiased but high-variance estimate of the true gradient. An optimizer such as stochastic gradient descent, or an adaptive variant like Adam, then updates each parameter in the direction of steepest descent, scaled by a learning rate η that governs step size and, consequently, convergence stability. Regularization techniques including weight decay, dropout, and batch or layer normalization constrain the hypothesis space and mitigate overfitting, while learning-rate schedules such as cosine annealing with warm-up modulate optimization dynamics over time. Because the loss landscape of deep networks is high-dimensional and non-convex, the procedure does not guarantee a global minimum; empirically, however, overparameterized models tend to settle in wide, flat basins associated with better generalization. Initialization schemes such as Xavier or He initialization preserve activation variance across depth, preventing vanishing or exploding gradients, and residual connections further stabilize gradient flow in very deep architectures. Over many epochs, the parameters converge toward a configuration in which the network's internal representations encode statistically useful features of the data, enabling it to generalize to unseen examples drawn from a similar distribution. Evaluation on held-out validation sets, early stopping, and hyperparameter search over batch size, learning rate and architecture complete the training pipeline.",
  fourier: {
    formula: ['F(ω) = ∫ f(t) · e^(−iωt) dt'],
    prose: "The Fourier transform maps a time-domain function f(t) to a frequency-domain representation F(ω) by integrating f(t) against the complex exponential kernel e^(−iωt) over all t. By Euler's formula this kernel decomposes into cos(ωt) − i·sin(ωt), so each value F(ω) is a complex coefficient whose magnitude and argument encode the amplitude and phase of the sinusoidal component at angular frequency ω. The inverse transform reconstructs f(t) as a superposition of these components, and Parseval's theorem guarantees that energy is preserved between the two domains…",
  },
  bayes: {
    formula: ['P(D|+) = P(+|D)·P(D) / P(+)', '  = 0.90·0.01 / (0.90·0.01 + 0.09·0.99)', '  ≈ 0.092'],
    prose: "Applying Bayes' theorem with a prevalence of 1%, a sensitivity of 90% and a false-positive rate of 9%, the posterior probability of disease given a positive result is approximately 9.2%. Note that the positive predictive value depends strongly on the pre-test probability, so a positive result should always be interpreted in the context of the base rate of the condition in the tested population…",
  },
  analogy: {
    formula: ['θ ← θ − η · ∇L(θ)'],
    prose: "Training minimizes a loss function L(θ) via gradient descent. At each iteration the gradient ∇L(θ) is computed by backpropagation and the parameters θ are updated in the direction of steepest descent, scaled by the learning rate η. Repeated over many mini-batches, the procedure converges toward a (typically local) minimum of the high-dimensional, non-convex loss surface, with convergence behaviour governed by curvature, learning-rate schedule and gradient noise…",
  },
  explore: {
    formula: ['x(n) = x₀ · rⁿ'],
    prose: "In a multiplicative process the quantity after n steps is x₀·rⁿ. For r < 1 the sequence decays geometrically toward zero; for r > 1 it diverges. Because the long-run behaviour changes qualitatively at the critical value r = 1, small perturbations of r near this threshold produce very large differences in outcomes over many steps. For example, 0.9⁵⁰ ≈ 0.005 whereas 1.1⁵⁰ ≈ 117…",
  },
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
        const pulse = h3 ? window01(t, h3 + k * 0.2, h3 + k * 0.2 + 0.7, 0.25) : 0;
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
        const pulse = h3 ? window01(t, h3 + k * 0.2, h3 + k * 0.2 + 0.7, 0.25) : 0;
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
    txt(ctx, 'RESEARCH TARGET  ·  TO BE TESTED', 960, 952, { size: 15, fam: 'mono', color: COL.mute, ls: 2.5, align: 'center', alpha: pTag });
  },

  // ------------------------------------------------------------------ 01 Fourier
  fourier(ctx, t, S) {
    const f1 = S.c('f1'), f2 = S.c('f2'), f3 = S.c('f3'), ph = S.ph('f3');
    sectionTitle(ctx, '01', 'Show the mechanism', t, f1);
    const dim = 1 - 0.55 * P(t, f3 + 0.2, 0.8);
    answerCard(ctx, 120, 340, 640, 610, t, f2 + 0.1, f3 + 0.2, TEXT.fourier, { alpha: dim });
    panelLabel(ctx, 'ADAPTIVE EXPLANATION', 840, 372, COL.blue, P(t, f3, 0.6));

    const x0 = 935, x1 = 1480, ySig = 505, amps = [1, 0.6, 0.35], freqs = [1, 3, 5], rows = [652, 752, 846], A0 = 48;
    const comp = (k, x) => amps[k] * Math.sin(freqs[k] * TAU * 1.5 * (x - x0) / (x1 - x0));
    const sig = x => comp(0, x) + comp(1, x) + comp(2, x);
    const pDraw = P(t, f3 + 0.1, 1.3, E.io);
    const tSplit = ph[2] ?? f3 + 1.9, tAdd = ph[3] ?? f3 + 4.7;
    const pSplit = k => P(t, tSplit + 0.15 + k * 0.35, 1.3, E.io);
    // signal
    if (pDraw > 0) {
      txt(ctx, 'SIGNAL', x0 - 18, ySig + 6, { size: 15, fam: 'mono', color: COL.gray, ls: 1, align: 'right', alpha: pDraw });
      const pulse = window01(t, tAdd + 0.1, tAdd + 1.6, 0.4);
      if (pulse > 0) { ctx.save(); ctx.shadowColor = rgba(COL.purple, 0.5 * pulse); ctx.shadowBlur = 18; }
      for (let k = -3; k <= 3; k++) {
        if (k === 0) continue;
        ctx.strokeStyle = hgrad(ctx, x0, x1, COL.purple, COL.blue, 0.1); ctx.lineWidth = 1;
        plot(ctx, x => ySig - (sig(x) * A0 * (1 + k * 0.03)) + k * 1.5, x0, x1, 3, pDraw); ctx.stroke();
      }
      ctx.strokeStyle = hgrad(ctx, x0, x1); ctx.lineWidth = 3; ctx.lineCap = 'round';
      plot(ctx, x => ySig - sig(x) * A0, x0, x1, 2, pDraw); ctx.stroke();
      if (pulse > 0) ctx.restore();
    }
    // components peel off the signal
    for (let k = 0; k < 3; k++) {
      const p = pSplit(k); if (p <= 0) continue;
      const c = mixc(COL.purple, COL.blue, k / 2);
      const yy = x => lerp(ySig - sig(x) * A0, rows[k] - comp(k, x) * A0, p);
      const fl = window01(t, tAdd + 0.1, tAdd + 1.6, 0.4);
      ctx.strokeStyle = c; ctx.lineWidth = 2.4 + fl; ctx.globalAlpha = 0.35 + 0.65 * p;
      plot(ctx, yy, x0, x1, 2, 1); ctx.stroke(); ctx.globalAlpha = 1;
      txt(ctx, ['f', '3f', '5f'][k], x0 - 18, rows[k] + 6, { size: 18, fam: 'mono', color: c, align: 'right', alpha: p });
      if (k > 0) txt(ctx, '+', x0 - 58, (rows[k] + rows[k - 1]) / 2 + 10, { size: 30, weight: 300, color: COL.mute, align: 'center', alpha: p });
    }
    // spectrum = the transform
    const sx0 = 1580, sx1 = 1790, base = 846, pAxis = P(t, tAdd - 0.2, 0.6);
    if (pAxis > 0) {
      txt(ctx, 'FREQUENCY', (sx0 + sx1) / 2, base + 36, { size: 14, fam: 'mono', color: COL.gray, ls: 2, align: 'center', alpha: pAxis });
      txt(ctx, 'THE TRANSFORM', (sx0 + sx1) / 2, 600, { size: 15, fam: 'mono', color: COL.blue, ls: 2, align: 'center', alpha: P(t, tAdd + 0.8, 0.6) });
      line(ctx, sx0, base, sx1, base, COL.gray, pAxis, 1.5);
      for (let k = 0; k < 3; k++) {
        const p = P(t, tAdd + 0.1 + k * 0.18, 0.8, E.o);
        const bx = lerp(sx0 + 30, sx1 - 30, k / 2), bh = 200 * amps[k] * p;
        const c = mixc(COL.purple, COL.blue, k / 2);
        rrect(ctx, bx - 16, base - bh, 32, bh, [6, 6, 0, 0]); ctx.fillStyle = c; ctx.globalAlpha = 0.9 * pAxis; ctx.fill(); ctx.globalAlpha = 1;
        txt(ctx, ['f', '3f', '5f'][k], bx, base + 62, { size: 16, fam: 'mono', color: c, align: 'center', alpha: pAxis });
        // connector from the component row to its bar
        const pc = P(t, tAdd + 0.3 + k * 0.18, 0.7);
        if (pc > 0) {
          ctx.save(); ctx.setLineDash([4, 6]); ctx.strokeStyle = rgba(c, 0.45 * pc); ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.moveTo(x1 + 14, rows[k]); ctx.bezierCurveTo(x1 + 60, rows[k], bx - 50, base - bh - 30, bx, base - bh - 12); ctx.stroke(); ctx.restore();
        }
      }
    }
    // caption
    const pcap = P(t, tAdd + 1.3, 0.7, E.o);
    if (pcap > 0) {
      ctx.save(); ctx.globalAlpha *= pcap; ctx.translate(0, (1 - pcap) * 10);
      rich(ctx, [
        { t: 'The transform is just the ', size: 27, color: COL.ink },
        { t: 'recipe', size: 27, weight: 700, color: COL.blue },
        { t: ': how much of each pure wave.', size: 27, color: COL.ink },
      ], 840, 958, 'left');
      ctx.restore();
    }
  },

  // ------------------------------------------------------------------ 02 Bayes
  bayes(ctx, t, S) {
    const b1 = S.c('b1'), b2 = S.c('b2'), b3 = S.c('b3'), b4 = S.c('b4'), b5 = S.c('b5'), b6 = S.c('b6');
    const p3 = S.ph('b3'), p5 = S.ph('b5'), p6 = S.ph('b6');
    sectionTitle(ctx, '02', 'Change the representation', t, b1);
    question(ctx, 'A test is about 90% accurate. You test positive. Are you probably sick?', t, b2 + 0.1);
    const cardOut = 1 - P(t, b6 - 0.3, 0.5);
    const dim = 1 - 0.5 * P(t, b3, 0.8);
    answerCard(ctx, 120, 350, 640, 600, t, b2 + 0.5, b3, TEXT.bayes, { alpha: dim * cardOut, fsize: 19.5, flh: 34 });
    panelLabel(ctx, 'ADAPTIVE EXPLANATION', 860, 372, COL.blue, P(t, b3, 0.6));

    // 1,000-person grid
    const cols = 40, rowsN = 25, sp = 21.5, gx = 905, gy = 412;
    const r = rng(42);
    const idx = [...Array(1000).keys()];
    for (let i = 999; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    const sick = idx.slice(0, 10), healthyPos = idx.slice(10, 99);
    const isSick = new Set(sick), sickPos = new Set(sick.slice(0, 9)), hPos = new Map(healthyPos.map((v, k) => [v, k]));
    const tSick = p3[1] ?? b3 + 1.8, tSickPos = p3[2] ?? b3 + 2.7;
    const tGather = (p5[0] ?? b5) + 0.1, gather = P(t, tGather, 1.3, E.io);
    const negFade = P(t, tGather, 0.8);
    // cluster layout for the 98 positives
    const cc = 14, csp = 30, cx0 = 1330 - (cc - 1) * csp / 2, cy0 = 470;
    const sickSlots = [4, 17, 25, 38, 46, 58, 66, 79, 91];
    const positives = [...sick.slice(0, 9), ...healthyPos];
    const slotOf = new Map(); let hs = 0;
    positives.forEach((v, k) => { if (k < 9) slotOf.set(v, sickSlots[k]); else { while (sickSlots.includes(hs)) hs++; slotOf.set(v, hs++); } });
    for (let i = 0; i < 1000; i++) {
      const c = i % cols, rr = Math.floor(i / cols);
      let x = gx + c * sp, y = gy + rr * sp;
      const appear = P(t, b3 + 0.05 + (c / cols) * 0.8 + hash(i, 9) * 0.15, 0.35);
      if (appear <= 0) continue;
      const sk = isSick.has(i), sp1 = sickPos.has(i), hp = hPos.has(i);
      const pos = sp1 || hp;
      let a = appear, col = COL.dot, rad = 5, ringA = 0;
      if (sk) { const q = P(t, tSick + sick.indexOf(i) * 0.06, 0.4); col = mixHex(COL.dot, COL.purple, q); rad = 5 + q * 1.5; }
      if (sp1) ringA = P(t, tSickPos + sick.indexOf(i) * 0.08, 0.4);
      if (hp) { const q = P(t, b4 + 0.2 + hPos.get(i) * 0.02, 0.35); col = mixHex(COL.dot, COL.blue, q); rad = 5 + q * 0.5; }
      if (pos && gather > 0) {
        const s = slotOf.get(i), tx = cx0 + (s % cc) * csp, ty = cy0 + Math.floor(s / cc) * csp;
        const g = P(t, tGather + hash(i, 3) * 0.35, 1.0, E.io);
        x = lerp(x, tx, g); y = lerp(y, ty, g); rad *= 1 + 0.35 * g;
      }
      if (!pos) a *= 1 - 0.93 * negFade;
      if (sk && !sp1) a = appear * (1 - 0.9 * negFade);
      dot(ctx, x, y, rad, col, a);
      if (ringA > 0) ring(ctx, x, y, rad + 4.5, COL.blue, ringA * a, 2);
    }
    // legend
    const lgA = P(t, tSick, 0.5) * (1 - negFade);
    if (lgA > 0) {
      const ly = 968;
      dot(ctx, 912, ly - 7, 6.5, COL.purple, lgA); txt(ctx, 'sick (10)', 928, ly, { size: 20, color: COL.soft, alpha: lgA });
      const l2 = P(t, tSickPos, 0.5) * lgA;
      dot(ctx, 1070, ly - 7, 6.5, COL.purple, l2); ring(ctx, 1070, ly - 7, 11, COL.blue, l2, 2); txt(ctx, 'sick, tests positive (9)', 1090, ly, { size: 20, color: COL.soft, alpha: l2 });
      const l3 = P(t, b4, 0.5) * lgA;
      dot(ctx, 1365, ly - 7, 6.5, COL.blue, l3); txt(ctx, 'healthy, tests positive (89)', 1381, ly, { size: 20, color: COL.soft, alpha: l3 });
    }
    txt(ctx, '1,000 PEOPLE', 1758, 372, { size: 15, fam: 'mono', color: COL.gray, ls: 2, align: 'right', alpha: P(t, b3 + 0.3, 0.6) * (1 - negFade) });
    // result
    const tRes = (p5[1] ?? b5 + 1.2) - 0.05;
    const pr = P(t, tRes, 0.7, E.o);
    txt(ctx, 'ALL 98 POSITIVE TESTS', 1330, cy0 - 40, { size: 15, fam: 'mono', color: COL.gray, ls: 2, align: 'center', alpha: P(t, tGather + 0.8, 0.6) });
    if (pr > 0) {
      ctx.save(); ctx.globalAlpha *= pr; ctx.translate(0, (1 - pr) * 14);
      rich(ctx, [{ t: '≈ 1 in 10', size: 84, weight: 800, fam: 'disp', color: COL.blue }], 1330, 790, 'center');
      rich(ctx, [{ t: 'Only ', size: 26, color: COL.soft }, { t: '9', size: 26, weight: 700, color: COL.purple }, { t: ' of the 98 positives are actually sick.', size: 26, color: COL.soft }], 1330, 842, 'center');
      ctx.restore();
    }
    // the evidence: doctors before / after natural frequencies
    const pe = P(t, b6 + 0.1, 0.7, E.o);
    if (pe > 0) {
      const tb = (p6[1] ?? b6 + 2.2);
      rise(ctx, 'DOCTORS WHO ANSWERED CORRECTLY', 120, 420, { size: 16, fam: 'mono', color: COL.gray, ls: 2 }, pe, 10);
      const bars = [['Before · thinking in percentages', 0.21, '#B4B4C2', tb - 0.1], ['After · thinking in natural frequencies', 0.87, COL.blue, tb + 0.8]];
      bars.forEach(([lab, v, c, at], k) => {
        const y = 500 + k * 170, pp = P(t, b6 + 0.3 + k * 0.25, 0.6, E.o), pv = P(t, at, 1.2, E.o);
        rise(ctx, lab, 120, y, { size: 24, color: COL.ink }, pp, 10);
        rrect(ctx, 120, y + 22, 560, 30, 15); ctx.fillStyle = rgba('#EDEDF2', pp); ctx.fill();
        if (pv > 0) { rrect(ctx, 120, y + 22, Math.max(30, 560 * v * pv), 30, 15); ctx.fillStyle = rgba(c, pp); ctx.fill(); }
        txt(ctx, `${Math.round(v * 100 * pv)}%`, 700, y + 50, { size: 52, weight: 800, fam: 'disp', color: k ? COL.blue : COL.gray, alpha: pp * clamp(pv * 3) });
      });
      txt(ctx, 'Gigerenzer et al. (2007), Psychological Science in the Public Interest:', 120, 820, { size: 14.5, fam: 'mono', color: COL.mute, alpha: P(t, tb + 1.4, 0.6) });
      txt(ctx, '160 gynecologists, before vs. after a short training session.', 120, 844, { size: 14.5, fam: 'mono', color: COL.mute, alpha: P(t, tb + 1.4, 0.6) });
    }
  },

  // ------------------------------------------------------------------ 03 Analogy
  analogy(ctx, t, S) {
    const a1 = S.c('a1'), a2 = S.c('a2'), a3 = S.c('a3'), a4 = S.c('a4'), a5 = S.c('a5');
    sectionTitle(ctx, '03', 'Build the bridge from what they know', t, a1);
    question(ctx, 'How does a neural network learn?', t, a2);
    const dim = 1 - 0.55 * P(t, a3, 0.8);
    answerCard(ctx, 120, 350, 640, 600, t, a2 + 0.35, a3 + 0.2, TEXT.analogy, { alpha: dim });
    panelLabel(ctx, 'ADAPTIVE EXPLANATION', 860, 372, COL.blue, P(t, a2 + 0.6, 0.6));

    // loss curve
    const X0 = 880, X1 = 1780, Ytop = 436, Hc = 182;
    const h = u => Math.pow((u - 0.72) / 0.72, 2) * 0.88 + 0.07 * Math.sin(u * 13) * Math.pow(1 - u, 1.5) + 0.05;
    const cyU = u => Ytop + (1 - h(u)) * Hc;
    const pc = P(t, a2 + 0.5, 1.2, E.io);
    if (pc > 0) {
      for (let k = 1; k <= 5; k++) {
        ctx.strokeStyle = hgrad(ctx, X0, X1, COL.purple, COL.blue, 0.13); ctx.lineWidth = 1;
        plot(ctx, x => cyU((x - X0) / (X1 - X0)) + k * 7, X0, X1, 4, pc); ctx.stroke();
      }
      ctx.strokeStyle = hgrad(ctx, X0, X1); ctx.lineWidth = 3; ctx.lineCap = 'round';
      plot(ctx, x => cyU((x - X0) / (X1 - X0)), X0, X1, 3, pc); ctx.stroke();
      txt(ctx, 'ERROR', X0, Ytop - 18, { size: 14, fam: 'mono', color: COL.gray, ls: 2, alpha: pc });
      const mx = X0 + 0.72 * (X1 - X0);
      line(ctx, mx, cyU(0.72) + 12, mx, cyU(0.72) + 32, COL.gray, pc * 0.6, 1.2, [3, 4]);
      txt(ctx, 'BEST', mx + 10, cyU(0.72) + 34, { size: 14, fam: 'mono', color: COL.gray, ls: 2, alpha: pc });
    }
    // the learner (ball) stepping downhill
    const us = [0.035, 0.11, 0.185, 0.255, 0.33, 0.405, 0.475, 0.54, 0.6, 0.65, 0.685, 0.705, 0.715, 0.72];
    const steps = [];
    for (let k = 0; k < 7; k++) steps.push(a3 + 0.45 + k * 0.56);
    for (let k = 0; k < 4; k++) steps.push(a4 + 0.15 + k * 0.52);
    steps.push(a5 + 0.1, a5 + 0.6);
    let u = us[0], hop = 0, k0 = 0;
    for (let k = 0; k < steps.length; k++) {
      const p = P(t, steps[k], 0.34, E.io);
      if (p > 0) { u = lerp(us[k], us[k + 1], p); hop = Math.sin(Math.PI * p); k0 = k; }
    }
    const ballA = P(t, a2 + 1.2, 0.5);
    const bx = X0 + u * (X1 - X0), by = cyU(u) - 11 - hop * 16;
    for (let k = 0; k <= k0; k++) if (t > steps[k] + 0.34) { const fx = X0 + us[k] * (X1 - X0); dot(ctx, fx, cyU(us[k]) - 2, 3, COL.purple, 0.35 * ballA); }
    // fog for the hiker
    const fog = window01(t, a3 + 0.1, a4 + 0.1, 0.5);
    if (fog > 0) {
      const g = ctx.createRadialGradient(bx, by, 40, bx, by, 250);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,255,255,${0.93 * fog})`);
      ctx.fillStyle = g; ctx.fillRect(860, 392, 940, 262);
      txt(ctx, 'you only feel the slope under your feet', bx + 30, by - 34, { size: 16, fam: 'mono', color: COL.purple, alpha: fog * P(t, a3 + 0.8, 0.5) });
    }
    if (ballA > 0) {
      const done = P(t, a5 + 0.9, 0.6);
      glow(ctx, bx, by, 34 + 16 * done, COL.purple, 0.35 * ballA);
      dot(ctx, bx, by, 10, COL.purple, ballA);
      ring(ctx, bx, by, 15, COL.purple, 0.35 * ballA, 1.5);
      // slope arrow
      const du = 0.01, slope = (cyU(u + du) - cyU(u - du)) / (2 * du * (X1 - X0)), ang = Math.atan(slope);
      const arA = ballA * (1 - done) * 0.8 * (t > a3 ? 1 : 0);
      if (arA > 0) { const L = 46; const ex = bx + Math.cos(ang) * L, ey = by + Math.sin(ang) * L; line(ctx, bx + Math.cos(ang) * 16, by + Math.sin(ang) * 16, ex, ey, COL.blue, arA, 2); arrowHead(ctx, ex, ey, ang, 10, COL.blue, arA); }
    }
    // persona cards
    const cards = [
      { lab: 'FOR A HIKER', text: 'Walking downhill in fog — one careful step at a time.', at: a3, icon: 'hike' },
      { lab: 'FOR A CHEF', text: 'Taste, adjust, taste again — until it’s right.', at: a4, icon: 'chef' },
      { lab: 'FOR A MUSICIAN', text: 'Tune by ear until the note rings true.', at: a5 - 0.05, icon: 'music' },
    ];
    const cw = 282, cg = 27, cyTop = 670, ch = 270;
    cards.forEach((c, k) => {
      const p = P(t, c.at, 0.6, E.o); if (p <= 0) return;
      const x = 880 + k * (cw + cg), y = cyTop + (1 - p) * 16;
      const active = (t >= c.at && (k === 2 || t < cards[k + 1].at)) || t > a5 + 0.5;
      const act = active ? 1 : 0.0;
      ctx.save(); ctx.globalAlpha *= p;
      rrect(ctx, x, y, cw, ch, 18); ctx.fillStyle = act ? '#FBF9FF' : '#fff'; ctx.fill();
      ctx.strokeStyle = act ? rgba(COL.purple, 0.55) : COL.cardB; ctx.lineWidth = act ? 2 : 1.5; ctx.stroke();
      drawIcon(ctx, c.icon, x + 30, y + 30, t);
      txt(ctx, c.lab, x + 30, y + 122, { size: 15, fam: 'mono', color: COL.purple, ls: 2 });
      para(ctx, c.text, x + 30, y + 160, cw - 56, 31, { size: 22, color: COL.ink });
      ctx.restore();
      // the door: connector from card to the learner
      const ca = p * (active ? 0.55 : 0.12) * ballA;
      if (ca > 0) { ctx.save(); ctx.setLineDash([3, 6]); ctx.strokeStyle = rgba(COL.purple, ca); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + cw / 2, y - 6); ctx.bezierCurveTo(x + cw / 2, y - 50, bx, by + 70, bx, by + 22); ctx.stroke(); ctx.restore(); }
    });
  },

  // ------------------------------------------------------------------ 04 Explorable
  explore(ctx, t, S) {
    const e1 = S.c('e1'), e2 = S.c('e2'), e3 = S.c('e3');
    sectionTitle(ctx, '04', 'Let them touch it', t, e1);
    question(ctx, 'Why does a growth rate of 1.1 matter so much more than 0.9?', t, e2 + 0.1);
    const dim = 1 - 0.55 * P(t, e3, 0.8);
    answerCard(ctx, 120, 350, 640, 600, t, e2 + 0.5, e3 + 0.2, TEXT.explore, { alpha: dim });
    panelLabel(ctx, 'ADAPTIVE EXPLANATION', 860, 372, COL.blue, P(t, e2 + 0.6, 0.6));

    // drag schedule for r
    const tGrab = e3 + 1.0, tDrag = tGrab + 0.35;
    let rr = 0.9;
    rr = lerp(rr, 1.1, P(t, tDrag, 1.7, E.io));
    rr = lerp(rr, 0.98, P(t, tDrag + 2.3, 0.8, E.io));
    rr = lerp(rr, 1.1, P(t, tDrag + 3.3, 0.8, E.io));
    const cA = P(t, e2 + 0.7, 0.8, E.o);
    const CX0 = 930, CX1 = 1760, CY0 = 420, CY1 = 760, YMAX = 120;
    const mx = n => lerp(CX0, CX1, n / 50), my = v => lerp(CY1, CY0, Math.min(v, YMAX * 1.05) / YMAX);
    if (cA > 0) {
      ctx.save(); ctx.globalAlpha *= cA;
      [0, 30, 60, 90, 120].forEach(v => { line(ctx, CX0, my(v), CX1, my(v), COL.rule, 1, 1); txt(ctx, String(v), CX0 - 14, my(v) + 5, { size: 14, fam: 'mono', color: COL.mute, align: 'right' }); });
      [0, 10, 20, 30, 40, 50].forEach(n => txt(ctx, String(n), mx(n), CY1 + 26, { size: 14, fam: 'mono', color: COL.mute, align: 'center' }));
      txt(ctx, 'STEPS', CX1, CY1 + 52, { size: 14, fam: 'mono', color: COL.gray, ls: 2, align: 'right' });
      txt(ctx, 'VALUE  (START = 1)', CX0, CY0 - 22, { size: 14, fam: 'mono', color: COL.gray, ls: 2 });
      ctx.beginPath(); ctx.rect(CX0 - 4, CY0 - 30, CX1 - CX0 + 8, CY1 - CY0 + 34); ctx.clip();
      // ghost trail of curves already explored
      const lo = 0.9, hi = Math.max(0.9, Math.min(1.1, rr));
      for (let g = lo; g < hi - 0.005; g += 0.02) {
        ctx.strokeStyle = rgba(g < 1 ? COL.purple : COL.blue, 0.12); ctx.lineWidth = 1.2;
        ctx.beginPath(); for (let n = 0; n <= 50; n += 0.5) { const x = mx(n), y = my(Math.pow(g, n)); n ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      }
      ctx.strokeStyle = hgrad(ctx, CX0, CX1, rr < 1 ? COL.purple : '#3B5BFF', COL.blue); ctx.lineWidth = 3.5; ctx.lineCap = 'round';
      ctx.beginPath(); for (let n = 0; n <= 50; n += 0.25) { const x = mx(n), y = my(Math.pow(rr, n)); n ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
      ctx.restore();
      const v50 = Math.pow(rr, 50);
      const fmt = v50 < 0.1 ? v50.toFixed(3) : v50 < 10 ? v50.toFixed(2) : String(Math.round(v50));
      txt(ctx, 'AFTER 50 STEPS', CX0 + 30, CY0 + 30, { size: 14, fam: 'mono', color: COL.gray, ls: 2, alpha: cA });
      txt(ctx, `${fmt}×`, CX0 + 30, CY0 + 92, { size: 60, weight: 800, fam: 'disp', color: v50 < 1 ? COL.purple : COL.blue, alpha: cA });
    }
    // slider
    const SX0 = 990, SX1 = 1700, SY = 878;
    const sx = r => lerp(SX0, SX1, (r - 0.8) / 0.4);
    const sA = P(t, e2 + 1.0, 0.7, E.o);
    if (sA > 0) {
      ctx.save(); ctx.globalAlpha *= sA;
      txt(ctx, 'GROWTH PER STEP', CX0, SY - 52, { size: 14, fam: 'mono', color: COL.gray, ls: 2 });
      rrect(ctx, SX0, SY - 4, SX1 - SX0, 8, 4); ctx.fillStyle = '#E4E4EA'; ctx.fill();
      rrect(ctx, SX0, SY - 4, sx(rr) - SX0, 8, 4); ctx.fillStyle = hgrad(ctx, SX0, SX1); ctx.fill();
      line(ctx, sx(1), SY - 16, sx(1), SY + 16, COL.gray, 0.7, 1.5);
      txt(ctx, '0.8', SX0, SY + 42, { size: 15, fam: 'mono', color: COL.mute, align: 'center' });
      txt(ctx, '1.2', SX1, SY + 42, { size: 15, fam: 'mono', color: COL.mute, align: 'center' });
      txt(ctx, '1.0 · the cliff', sx(1), SY + 42, { size: 15, fam: 'mono', color: COL.purple, align: 'center' });
      const hx = sx(rr);
      ctx.shadowColor = 'rgba(0,40,160,0.25)'; ctx.shadowBlur = 12; dot(ctx, hx, SY, 17, '#ffffff'); ctx.shadowColor = 'transparent';
      ring(ctx, hx, SY, 17, COL.blue, 1, 3);
      pill(ctx, `r = ${rr.toFixed(2)}`, hx, SY - 46, { size: 19, h: 36, padX: 14, fill: COL.ink, color: '#fff', weight: 600 });
      ctx.restore();
    }
    // the hand that drags it
    const curA = window01(t, tGrab - 0.7, tDrag + 4.4, 0.35);
    if (curA > 0) {
      const approach = P(t, tGrab - 0.7, 0.65, E.io);
      const cx = lerp(1640, sx(rr), approach), cy = lerp(1000, SY + 4, approach);
      const pressed = window01(t, tGrab, tDrag + 4.2, 0.12);
      cursor(ctx, cx + 4, cy + 2, curA, pressed * 0.6);
    }
  },

  // ------------------------------------------------------------------ 05 Feedback loop
  loop(ctx, t, S) {
    const l1 = S.c('l1'), l2 = S.c('l2'), l3 = S.c('l3'), ph = S.ph('l3');
    sectionTitle(ctx, '05', 'Close the loop', t, l1);
    const tAsk = l2 + 0.15, tClick = l2 + 2.55, tSpot = (ph[2] ?? l3 + 2.2) + 0.05, tAdapt = (ph[3] ?? l3 + 3.6) + 0.05, tOk = l3 + 5.6;
    // loop diagram
    const LX = 440, LY = 640, LR = 175;
    const nodes = [['Explain', -Math.PI / 2], ['Check', 0], ['Diagnose', Math.PI / 2], ['Adapt', Math.PI]];
    const stage = t < tAsk ? 0 : t < tSpot ? 1 : t < tAdapt ? 2 : t < tOk ? 3 : 1;
    const pL = P(t, l1 + 0.2, 1.2, E.io);
    if (pL > 0) {
      ctx.save(); ctx.strokeStyle = rgba('#CFCFDA', 1); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(LX, LY, LR, -Math.PI / 2, -Math.PI / 2 + TAU * pL); ctx.stroke(); ctx.restore();
      // travelling highlight
      const angs = [-Math.PI / 2, 0, Math.PI / 2, Math.PI, 1.5 * Math.PI];
      const marks = [l1 + 1.0, tAsk, tSpot, tAdapt, tOk];
      let ang = angs[0];
      for (let k = 1; k < marks.length; k++) ang = lerp(ang, angs[k], P(t, marks[k] - 0.5, 0.6, E.io));
      ctx.save(); ctx.strokeStyle = hgrad(ctx, LX - LR, LX + LR); ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(LX, LY, LR, ang - 0.5, ang); ctx.globalAlpha = pL; ctx.stroke(); ctx.restore();
      arrowHead(ctx, LX + Math.cos(ang) * LR, LY + Math.sin(ang) * LR, ang + Math.PI / 2, 11, COL.blue, pL);
      nodes.forEach(([lab, a], k) => {
        const na = P(t, l1 + 0.3 + k * 0.25, 0.5, E.o);
        const x = LX + Math.cos(a) * LR, y = LY + Math.sin(a) * LR;
        const on = k === stage && t > l1 + 1.0;
        if (on) glow(ctx, x, y, 40, COL.blue, 0.35 * na);
        dot(ctx, x, y, on ? 13 : 10, on ? COL.blue : '#ffffff', na); ring(ctx, x, y, on ? 13 : 10, on ? COL.blue : '#B8B8C6', na, 2);
        const off = [[0, -30, 'center'], [30, 8, 'left'], [0, 46, 'center'], [-30, 8, 'right']][k];
        txt(ctx, lab, x + off[0], y + off[1], { size: 24, weight: on ? 700 : 500, color: on ? COL.ink : COL.mute, align: off[2], alpha: na });
      });
      const okA = P(t, tOk + 0.3, 0.6, E.back);
      txt(ctx, 'TEACHING LOOP', LX, LY + 6, { size: 15, fam: 'mono', color: COL.gray, ls: 2, align: 'center', alpha: pL * (1 - clamp(okA)) });
      if (okA > 0) { check(ctx, LX - 70, LY, 26, COL.blue, clamp(okA), 4); txt(ctx, 'Understood', LX - 45, LY + 10, { size: 28, weight: 700, color: COL.blue, alpha: clamp(okA) }); }
    }
    // chat
    const BX = 860, BW = 900;
    const pb = P(t, tAsk, 0.5, E.o);
    if (pb > 0) {
      ctx.save(); ctx.globalAlpha *= pb; ctx.translate(0, (1 - pb) * 12);
      rrect(ctx, BX, 340, BW, 120, 20); ctx.fillStyle = '#F3F3F7'; ctx.fill();
      txt(ctx, 'QUICK CHECK', BX + 28, 378, { size: 14, fam: 'mono', color: COL.blue, ls: 2 });
      para(ctx, 'If the disease were rarer, would a positive test make it more or less likely that you’re sick?', BX + 28, 414, BW - 56, 33, { size: 24, color: COL.ink });
      ctx.restore();
    }
    const pch = P(t, tAsk + 0.7, 0.5, E.o);
    const wrongSel = P(t, tClick, 0.2), okSel = P(t, tOk, 0.35);
    pill(ctx, 'More likely', BX + 110, 512, { size: 22, h: 52, fill: wrongSel > 0 ? mixc('#FFFFFF', COL.lav, wrongSel) : '#fff', stroke: wrongSel > 0 ? mixc('#C9C9D4', COL.purple, wrongSel) : '#C9C9D4', color: COL.ink, weight: 500, alpha: pch * (1 - 0.55 * okSel), lw: 2 });
    pill(ctx, 'Less likely', BX + 330, 512, { size: 22, h: 52, fill: okSel > 0 ? mixc('#FFFFFF', COL.blue, okSel) : '#fff', stroke: okSel > 0 ? COL.blue : '#C9C9D4', color: okSel > 0.5 ? '#fff' : COL.ink, weight: okSel > 0.5 ? 700 : 500, icon: okSel > 0.5 ? 'check' : undefined, iconColor: '#fff', alpha: pch, lw: 2 });
    const curA = window01(t, tClick - 0.8, tClick + 0.6, 0.25);
    if (curA > 0) { const ap = P(t, tClick - 0.8, 0.7, E.io); cursor(ctx, lerp(BX + 520, BX + 120, ap), lerp(700, 518, ap), curA, window01(t, tClick - 0.05, tClick + 0.25, 0.08)); }
    // diagnosis
    const pt = P(t, tSpot, 0.45, E.back);
    pill(ctx, 'MISCONCEPTION SPOTTED · BASE-RATE NEGLECT', BX + 250, 580, { size: 16, h: 40, padX: 18, fam: 'mono', fill: COL.lav, color: COL.purple, weight: 600, ls: 1, icon: 'x', iconColor: COL.purple, alpha: clamp(pt) });
    // re-explanation with a new angle
    const pa = P(t, tAdapt, 0.5, E.o);
    if (pa > 0) {
      ctx.save(); ctx.globalAlpha *= pa; ctx.translate(0, (1 - pa) * 12);
      rrect(ctx, BX, 620, BW, 340, 20); ctx.fillStyle = '#F3F3F7'; ctx.fill();
      txt(ctx, 'LET’S LOOK AGAIN', BX + 28, 658, { size: 14, fam: 'mono', color: COL.blue, ls: 2 });
      txt(ctx, 'Picture 1,000 people — now only 1 is sick:', BX + 28, 694, { size: 24, color: COL.ink });
      const r = rng(5); const pos = new Set(); while (pos.size < 90) pos.add(Math.floor(r() * 1000));
      const sickI = 537; pos.delete(sickI);
      for (let i = 0; i < 1000; i++) {
        const c = i % 50, row = Math.floor(i / 50);
        const x = BX + 36 + c * 11.6, y = 726 + row * 10.8;
        const ap = P(t, tAdapt + 0.2 + c / 50 * 0.5, 0.3);
        if (ap <= 0) continue;
        if (i === sickI) { const q = P(t, tAdapt + 0.9, 0.4); dot(ctx, x, y, 3.2 + 1.5 * q, q > 0 ? COL.purple : COL.dot, ap); if (q > 0) { ring(ctx, x, y, 8, COL.blue, q, 1.6); glow(ctx, x, y, 22, COL.purple, 0.4 * q); } continue; }
        const q = pos.has(i) ? P(t, tAdapt + 1.1 + hash(i, 1) * 0.7, 0.3) : 0;
        dot(ctx, x, y, 3.2, q > 0 ? COL.blue : COL.dot, ap * (q > 0 ? 0.35 + 0.65 * q : 1));
      }
      const pr = P(t, tAdapt + 1.9, 0.6, E.o);
      txt(ctx, '≈ 1 in 100', BX + 640, 790, { size: 46, weight: 800, fam: 'disp', color: COL.blue, alpha: pr });
      para(ctx, 'Rarer disease → a positive test means less.', BX + 640, 832, 230, 29, { size: 21, color: COL.soft, alpha: pr });
      ctx.restore();
    }
  },

  // ------------------------------------------------------------------ resonance
  resonance(ctx, t, S) {
    const r1 = S.c('r1'), r2 = S.c('r2'), ph2 = S.ph('r2');
    const words = [0.02, 0.86, 1.88, 2.66, 3.46].map(x => r1 + x);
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
function drawIcon(ctx, kind, x, y, t) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = COL.purple; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'hike') {
    ctx.beginPath(); ctx.moveTo(0, 62); ctx.lineTo(26, 18); ctx.lineTo(40, 36); ctx.lineTo(56, 8); ctx.lineTo(86, 62); ctx.stroke();
    ctx.setLineDash([2, 5]); ctx.strokeStyle = COL.blue; ctx.beginPath(); ctx.moveTo(56, 12); ctx.quadraticCurveTo(66, 40, 84, 58); ctx.stroke();
  } else if (kind === 'chef') {
    ctx.beginPath(); ctx.roundRect(8, 30, 62, 32, [0, 0, 12, 12]); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 32); ctx.lineTo(78, 32); ctx.stroke();
    ctx.strokeStyle = COL.blue;
    for (let k = 0; k < 3; k++) { ctx.beginPath(); const sx = 22 + k * 17; ctx.moveTo(sx, 22); ctx.bezierCurveTo(sx - 6, 14, sx + 6, 8, sx, 0 + Math.sin(t * 3 + k) * 2); ctx.stroke(); }
  } else {
    ctx.beginPath();
    for (let i = 0; i <= 90; i++) { const xx = i, amp = 22 * Math.exp(-i / 30) * Math.sin(i * 0.5 + t * 4); i ? ctx.lineTo(xx, 34 + amp) : ctx.moveTo(xx, 34 + amp); }
    ctx.stroke(); ctx.strokeStyle = COL.blue; ctx.beginPath(); ctx.moveTo(60, 34); ctx.lineTo(90, 34); ctx.stroke();
  }
  ctx.restore();
}

// ---------- small animated visuals for the impact columns ----------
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
