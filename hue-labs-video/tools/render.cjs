// Render frames of src/index.html with headless Chromium.
//   node tools/render.cjs stills <outdir> t1 t2 ...          → PNG stills at given seconds
//   node tools/render.cjs frames <outdir> <fps> <from> <to>  → frame_%05d.png for frame indices [from, to)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [mode, out, ...rest] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({ args: ['--font-render-hinting=none', '--disable-lcd-text', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('PAGE ERROR', e); process.exit(1); });
  page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.goto('file://' + path.resolve(__dirname, '../src/index.html'));
  await page.evaluate(() => window.ready);
  const grab = async (t) => {
    const url = await page.evaluate(t => { window.draw(t); return document.getElementById('c').toDataURL('image/png'); }, t);
    return Buffer.from(url.split(',')[1], 'base64');
  };
  if (mode === 'cues') {
    fs.writeFileSync(path.join(out, 'cues.json'), JSON.stringify(await page.evaluate(() => window.cues()), null, 1));
  } else if (mode === 'stills') {
    for (const t of rest.map(Number)) fs.writeFileSync(path.join(out, `t${t.toFixed(2).padStart(5, '0')}.png`), await grab(t));
  } else {
    const [fps, from, to] = rest.map(Number);
    for (let f = from; f < to; f++) {
      fs.writeFileSync(path.join(out, `frame_${String(f).padStart(5, '0')}.png`), await grab(f / fps));
      if (f % 150 === 0) console.log('frame', f);
    }
  }
  await browser.close();
})();
