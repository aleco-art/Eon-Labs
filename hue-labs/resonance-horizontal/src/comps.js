// Visual building blocks: the human network, the AI lattice, wave ribbons,
// answer cards and section titles.

// ---------- Human: organic purple network ----------
function makeHuman(seed = 7, R = 200, n = 150) {
  const r = rng(seed); const nodes = [];
  for (let i = 0; i < n; i++) {
    const a = r() * TAU, u = Math.sqrt(r());
    const rad = R * (1 + 0.11 * Math.sin(3 * a + 1.3) + 0.07 * Math.sin(5 * a + 0.4));
    nodes.push({
      x: Math.cos(a) * rad * u * 0.92, y: Math.sin(a) * rad * u * 1.1,
      r: 1.8 + Math.pow(r(), 2.2) * 5, ph: r() * TAU, sp: 0.35 + r() * 0.7,
      ring: r() < 0.09, delay: r(), a: 0.5 + r() * 0.5, dx: r() - 0.5, dy: r() - 0.5,
    });
  }
  const edges = [];
  nodes.forEach((p, i) => {
    const near = nodes.map((q, j) => [j, Math.hypot(p.x - q.x, p.y - q.y)]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]);
    near.slice(0, 3).forEach(([j, d]) => { if (d < R * 0.5 && !edges.some(e => (e[0] === j && e[1] === i))) edges.push([i, j]); });
  });
  for (let k = 0; k < n * 0.25; k++) { const i = Math.floor(r() * n), j = Math.floor(r() * n); if (i !== j) edges.push([i, j]); }
  return { nodes, edges, R };
}
function humanPos(net, i, t, o) {
  const p = net.nodes[i], sc = o.scale || 1, s = o.scatter || 0;
  return [
    o.cx + (p.x + Math.sin(t * p.sp + p.ph) * 3.2 + p.dx * s * net.R * 1.6) * sc,
    o.cy + (p.y + Math.cos(t * p.sp * 0.8 + p.ph) * 3.2 + p.dy * s * net.R * 1.6) * sc,
  ];
}
function drawHuman(ctx, net, t, o) {
  const A = o.alpha ?? 1, ap = o.appear ?? 1, s = o.scatter || 0, gl = o.glow || 0;
  if (A <= 0 || ap <= 0) return;
  const vis = i => clamp((ap * 1.35 - net.nodes[i].delay * 0.35 - 0.0) / 0.35) * A;
  const pos = net.nodes.map((_, i) => humanPos(net, i, t, o));
  if (gl > 0) glow(ctx, o.cx, o.cy, net.R * 1.5 * (o.scale || 1), COL.purple, 0.12 * gl * A);
  ctx.lineWidth = 0.9;
  for (const [i, j] of net.edges) {
    const a = Math.min(vis(i), vis(j)) * 0.32 * (1 - s * 0.85);
    if (a <= 0.005) continue;
    ctx.strokeStyle = rgba(COL.purple, a);
    ctx.beginPath(); ctx.moveTo(...pos[i]); ctx.lineTo(...pos[j]); ctx.stroke();
  }
  net.nodes.forEach((p, i) => {
    const a = vis(i); if (a <= 0) return;
    const [x, y] = pos[i]; const rr = p.r * (o.scale || 1);
    const lit = gl > 0 ? 0.5 + 0.5 * Math.sin(t * 2.2 + p.ph * 3) : 0;
    if (p.ring) { dot(ctx, x, y, rr * 3.2, COL.purple, 0.07 * a); ring(ctx, x, y, rr * 3.2, COL.purple, 0.28 * a, 1); dot(ctx, x, y, rr * 1.1, '#ffffff', a); ring(ctx, x, y, rr * 1.1, COL.purple, a, 1.6); return; }
    if (gl > 0 && lit > 0.85) glow(ctx, x, y, rr * 5, COL.purple, 0.25 * gl * a);
    dot(ctx, x, y, rr, mixHex('#8B5CF6', COL.purple, p.a), p.a * a);
  });
}

// ---------- AI: blue 3D lattice ----------
function makeLattice(nx = 5, ny = 8, nz = 3, seed = 3) {
  const r = rng(seed); const pts = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
    pts.push({ i, j, k, ring: r() < 0.06, delay: r(), big: r() < 0.25 });
  return { nx, ny, nz, pts };
}
function drawLattice(ctx, L, t, o) {
  const A = o.alpha ?? 1, ap = o.appear ?? 1, sc = o.scale || 1, gl = o.glow || 0;
  if (A <= 0 || ap <= 0) return;
  const sx = 46 * sc, sy = 47 * sc, rot = 0.25 + 0.12 * Math.sin(t * 0.35 + (o.phase || 0));
  const dzx = 58 * sc * Math.cos(rot) * 0.75, dzy = -34 * sc;
  const P3 = (i, j, k) => [
    o.cx + (i - (L.nx - 1) / 2) * sx + (k - (L.nz - 1) / 2) * dzx - Math.sin(rot) * (i - (L.nx - 1) / 2) * 8 * sc,
    o.cy + (j - (L.ny - 1) / 2) * sy + (k - (L.nz - 1) / 2) * dzy + (i - (L.nx - 1) / 2) * 3 * sc,
  ];
  const vis = p => clamp((ap * 1.35 - p.delay * 0.35) / 0.35) * A;
  if (gl > 0) glow(ctx, o.cx, o.cy, 260 * sc, COL.blue, 0.1 * gl * A);
  for (let k = L.nz - 1; k >= 0; k--) {
    const depthA = 0.45 + 0.55 * (1 - k / (L.nz - 1 || 1));
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(COL.blue, 0.42 * depthA * A * clamp(ap * 1.5));
    ctx.beginPath();
    for (let j = 0; j < L.ny; j++) { ctx.moveTo(...P3(0, j, k)); ctx.lineTo(...P3(L.nx - 1, j, k)); }
    for (let i = 0; i < L.nx; i++) { ctx.moveTo(...P3(i, 0, k)); ctx.lineTo(...P3(i, L.ny - 1, k)); }
    if (k > 0) for (let j = 0; j < L.ny; j += 1) for (let i = 0; i < L.nx; i += L.nx - 1) { ctx.moveTo(...P3(i, j, k)); ctx.lineTo(...P3(i, j, k - 1)); }
    ctx.stroke();
  }
  for (const p of L.pts.slice().sort((a, b) => b.k - a.k)) {
    const a = vis(p); if (a <= 0) continue;
    const [x, y] = P3(p.i, p.j, p.k);
    const depthA = 0.5 + 0.5 * (1 - p.k / (L.nz - 1 || 1));
    const rr = (p.big ? 5.2 : 3.4) * sc * (0.8 + 0.3 * depthA);
    const pulse = gl > 0 ? Math.max(0, Math.sin(t * 3 + p.i * 0.9 + p.j * 0.7)) : 0;
    if (p.ring) { dot(ctx, x, y, rr * 3, COL.blue, 0.06 * a); ring(ctx, x, y, rr * 3, COL.blue, 0.25 * a, 1); ring(ctx, x, y, rr, COL.blue, a, 1.6); continue; }
    if (pulse > 0.9) glow(ctx, x, y, rr * 5, COL.blue, 0.3 * gl * a);
    dot(ctx, x, y, rr, COL.blue, depthA * a);
  }
}

// ---------- wave ribbons ----------
// y offset for a ribbon at normalized position u in [0,1]
function waveY(u, t, o, k = 0) {
  const env = Math.pow(Math.sin(Math.PI * clamp(u)), o.envPow ?? 0.7);
  const ph = (o.phase || 0) + k * (o.spreadPh ?? 0.25);
  let y = (o.amp || 30) * Math.sin(TAU * (o.freq || 1.5) * u + ph + t * (o.speed ?? 1.2));
  const d = o.dis || 0;
  if (d > 0) y += d * (o.amp || 30) * (0.7 * Math.sin(41 * u + 3.1 * t + k) + 0.45 * Math.sin(67 * u - 4.3 * t + 2 * k) + 0.3 * Math.sin(113 * u + 2.2 * t));
  return y * env + k * (o.spread || 0) * env;
}
function ribbon(ctx, o, t) {
  // o: x0,x1,y,amp,freq,phase,speed,n,spread,c0,c1,alpha,width,dis,draw
  const A = o.alpha ?? 1; if (A <= 0) return;
  const n = o.n ?? 10, x0 = o.x0, x1 = o.x1, dr = o.draw ?? 1;
  const xe = lerp(x0, x1, dr);
  const yAt = (x, k) => (typeof o.y === 'function' ? o.y((x - x0) / (x1 - x0)) : o.y) + waveY((x - x0) / (x1 - x0), t, o, k);
  for (let k = 0; k < n; k++) {
    const kk = k - (n - 1) / 2;
    ctx.strokeStyle = hgrad(ctx, x0, x1, o.c0 || COL.purple, o.c1 || COL.blue, A * (o.strandA ?? 0.16));
    ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.moveTo(x0, yAt(x0, kk));
    for (let x = x0; x <= xe; x += 4) ctx.lineTo(x, yAt(x, kk));
    ctx.stroke();
  }
  ctx.strokeStyle = hgrad(ctx, x0, x1, o.c0 || COL.purple, o.c1 || COL.blue, A);
  ctx.lineWidth = o.width ?? 2.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, yAt(x0, 0));
  for (let x = x0; x <= xe; x += 3) ctx.lineTo(x, yAt(x, 0));
  ctx.stroke();
  return yAt;
}

// ---------- layout pieces ----------
function sectionTitle(ctx, num, title, t, at, o = {}) {
  const p1 = P(t, at, 0.7, E.o), p2 = P(t, at + 0.12, 0.8, E.o);
  const x = o.x ?? 120;
  rise(ctx, `${num} / 05`, x, 190, { size: 20, fam: 'mono', color: COL.blue, ls: 2 }, p1, 10);
  rise(ctx, title, x, 252, { size: 56, weight: 600, fam: 'disp', color: COL.ink, ls: -0.5 }, p2, 18);
}
function question(ctx, s, t, at, o = {}) {
  rise(ctx, s, o.x ?? 120, o.y ?? 306, { size: 28, weight: 400, color: COL.soft, ...o }, P(t, at, 0.6, E.o), 10);
}
function panelLabel(ctx, s, x, y, color, a) {
  if (a <= 0) return;
  dot(ctx, x + 5, y - 6, 5, color, a);
  txt(ctx, s, x + 20, y, { size: 16, fam: 'mono', color: COL.gray, ls: 2, alpha: a });
}
// "typical AI answer" card: formula lines (mono) + dense prose, typed in over [t0, t1]
function answerCard(ctx, x, y, w, h, t, t0, t1, content, o = {}) {
  const ap = P(t, t0 - 0.35, 0.5, E.o), A = (o.alpha ?? 1) * ap;
  if (A <= 0) return;
  ctx.save(); ctx.globalAlpha *= A;
  ctx.translate(0, (1 - ap) * 14);
  rrect(ctx, x, y, w, h, 18); ctx.fillStyle = COL.card; ctx.fill(); ctx.strokeStyle = COL.cardB; ctx.lineWidth = 1.5; ctx.stroke();
  panelLabel(ctx, 'TYPICAL AI ANSWER', x + 32, y + 48, '#B9B9C6', 1);
  const total = content.formula.join('').length + content.prose.length;
  let chars = P(t, t0, t1 - t0, E.lin) * total;
  let cy = y + 108;
  for (const f of content.formula) {
    const part = f.slice(0, Math.max(0, Math.floor(chars)));
    txt(ctx, part, x + 32, cy, { size: o.fsize || 23, fam: 'mono', color: COL.ink });
    chars -= f.length; cy += (o.flh || 38);
  }
  cy += 18;
  para(ctx, content.prose, x + 32, cy, w - 64, o.lh || 31, { size: o.psize || 19.5, color: COL.soft }, chars);
  ctx.restore();
}
function pill(ctx, s, cx, cy, o = {}) {
  const a = o.alpha ?? 1; if (a <= 0) return;
  const size = o.size || 22, padX = o.padX || 22, h = o.h || size * 2;
  const w = measure(ctx, s, { size, weight: o.weight || 600, fam: o.fam || 'sans', ls: o.ls || 0 }) + padX * 2 + (o.icon ? h * 0.7 : 0);
  ctx.save(); ctx.globalAlpha *= a;
  rrect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
  if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
  if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = o.lw || 1.6; ctx.stroke(); }
  const tx = cx - w / 2 + padX + (o.icon ? h * 0.7 : 0);
  if (o.icon === 'check') check(ctx, cx - w / 2 + padX + h * 0.25, cy, h * 0.36, o.iconColor || o.color || COL.blue, 1, 2.6);
  if (o.icon === 'q') txt(ctx, '?', cx - w / 2 + padX + h * 0.22, cy + size * 0.36, { size: size * 1.05, weight: 700, color: o.iconColor || o.color, align: 'center' });
  if (o.icon === 'x') { const s2 = h * 0.16, ix = cx - w / 2 + padX + h * 0.24; line(ctx, ix - s2, cy - s2, ix + s2, cy + s2, o.iconColor || o.color, 1, 2.6); line(ctx, ix - s2, cy + s2, ix + s2, cy - s2, o.iconColor || o.color, 1, 2.6); }
  txt(ctx, s, tx, cy + size * 0.36, { size, weight: o.weight || 600, fam: o.fam || 'sans', color: o.color || COL.ink, ls: o.ls || 0 });
  ctx.restore();
  return w;
}
