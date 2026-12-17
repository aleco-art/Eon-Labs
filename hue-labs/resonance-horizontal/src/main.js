// Timeline driver: picks the scene for time T, cross-fades scenes through white,
// and draws the persistent header/footer. Exposes window.HUE for the renderer.
(function () {
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  const off = document.createElement('canvas'); off.width = W; off.height = H;
  const octx = off.getContext('2d');
  let TL = null, chapterSpan = {}, nChapters = 8;
  const FADE = 0.45;

  function setTimeline(tl) {
    TL = tl; chapterSpan = {}; nChapters = 1 + Math.max(...TL.scenes.map(s => s.chapter));
    for (const s of TL.scenes) {
      if (s.id === 'logo') continue;
      const c = chapterSpan[s.chapter] || (chapterSpan[s.chapter] = [s.start, s.end]);
      c[0] = Math.min(c[0], s.start); c[1] = Math.max(c[1], s.end);
    }
  }
  function mkS(s) {
    return {
      dur: s.end - s.start,
      c: id => (s.cues[id] ? s.cues[id].start : 0),
      e: id => (s.cues[id] ? s.cues[id].end : 0),
      ph: id => (s.cues[id] ? s.cues[id].ph : []),
    };
  }
  function chrome(T, si, lt) {
    const s = TL.scenes[si], last = s.id === 'logo';
    const A = last ? 1 - P(lt, 0, 0.5) : P(T, 0, 0.4);
    if (A <= 0) return;
    ctx.save(); ctx.globalAlpha = A;
    logo(ctx, 120, 62, 42);
    txt(ctx, 'Hue Labs', 176, 92, { size: 30, weight: 700 });
    txt(ctx, 'RESEARCH HYPOTHESIS', 1800, 90, { size: 19, fam: 'mono', color: COL.gray, ls: 2, align: 'right' });
    line(ctx, 120, 124, 1800, 124, COL.rule, 1, 1.5);
    // segmented progress
    const n = nChapters, sw = 46, gap = 10, y = 1012;
    const cur = last ? n - 1 : s.chapter;
    for (let k = 0; k < n; k++) {
      const x = 120 + k * (sw + gap);
      rrect(ctx, x, y, sw, 5, 2.5); ctx.fillStyle = COL.track; ctx.fill();
      let f = k < cur ? 1 : 0;
      if (k === cur) { const [a, b] = chapterSpan[k]; f = last ? 1 : clamp((T - a) / (b - a)); }
      if (f > 0) { rrect(ctx, x, y, Math.max(5, sw * f), 5, 2.5); ctx.fillStyle = COL.blue; ctx.fill(); }
    }
    // section label, cross-faded only when it changes
    const prev = TL.scenes[si - 1], next = TL.scenes[si + 1], dur = s.end - s.start;
    let la = 1;
    if (!prev || prev.label !== s.label) la = Math.min(la, P(lt, 0.1, 0.5));
    if (next && next.label !== s.label) la = Math.min(la, 1 - P(lt, dur - FADE, FADE));
    txt(ctx, s.label, 1800, 1021, { size: 18, fam: 'mono', color: COL.gray, ls: 2, align: 'right', alpha: la });
    ctx.restore();
  }
  function renderAt(T) {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none';
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    let si = TL.scenes.findIndex(s => T >= s.start && T < s.end);
    if (si < 0) si = TL.scenes.length - 1;
    const s = TL.scenes[si], lt = T - s.start, dur = s.end - s.start;
    const isLast = si === TL.scenes.length - 1;
    const a = E.io(Math.min(si === 0 ? clamp(lt / 0.3) : clamp(lt / FADE), isLast ? 1 : clamp((dur - lt) / FADE)));
    octx.setTransform(1, 0, 0, 1, 0, 0); octx.globalAlpha = 1; octx.filter = 'none';
    octx.clearRect(0, 0, W, H);
    SCENES[s.id](octx, lt, mkS(s));
    ctx.globalAlpha = a; ctx.drawImage(off, 0, 0); ctx.globalAlpha = 1;
    chrome(T, si, lt);
  }
  window.HUE = { setTimeline, renderAt, get duration() { return TL.duration; } };

  // Preview mode: open index.html?t=12.5 for a still, or ?play to run in real time.
  const q = new URLSearchParams(location.search);
  if (q.has('t') || q.has('play')) {
    fetch('timeline.json').then(r => r.json()).then(tl => {
      setTimeline(tl);
      if (q.has('play')) { const t0 = performance.now() - (parseFloat(q.get('t')) || 0) * 1000; const loop = () => { renderAt(((performance.now() - t0) / 1000) % tl.duration); requestAnimationFrame(loop); }; loop(); }
      else renderAt(parseFloat(q.get('t')));
    });
  }
})();
