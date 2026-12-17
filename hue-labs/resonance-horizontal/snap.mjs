// Render still frames for review: node snap.mjs out_dir t1 t2 ...
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync } from 'fs';
import path from 'path';
const here = path.dirname(new URL(import.meta.url).pathname);
const [out, ...times] = process.argv.slice(2);
const tl = JSON.parse(readFileSync(path.join(here, 'timeline.json'), 'utf8'));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('file://' + path.join(here, 'index.html'));
await page.evaluate(tl => window.HUE.setTimeline(tl), tl);
for (const t of times) {
  await page.evaluate(t => window.HUE.renderAt(t), parseFloat(t));
  await page.locator('#c').screenshot({ path: path.join(out, `t_${String(t).padStart(6, '0')}.png`) });
}
if (errors.length) console.log('ERRORS:\n' + errors.join('\n'));
await browser.close();
