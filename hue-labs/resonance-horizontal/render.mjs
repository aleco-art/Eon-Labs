// Render every frame of index.html with headless Chromium and encode with ffmpeg.
// Frames are split across parallel workers; each pipes PNGs into its own encoder,
// then the chunks are joined losslessly.
// Usage: node render.mjs <out_dir> [workers] [fromSec] [toSec]
import { createRequire } from 'module';
import { spawn } from 'child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'fs';
import path from 'path';
const { chromium } = createRequire(import.meta.url)('playwright');

const here = path.dirname(new URL(import.meta.url).pathname);
const [out, wArg, fromArg, toArg] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const tl = JSON.parse(readFileSync(path.join(here, 'timeline.json'), 'utf8'));
const fps = tl.fps || 30;
const first = Math.round((parseFloat(fromArg) || 0) * fps);
const last = Math.round((toArg ? parseFloat(toArg) : tl.duration) * fps);
const workers = parseInt(wArg) || 4;
const per = Math.ceil((last - first) / workers);

function encoder(file) {
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-tune', 'animation',
    '-x264-params', 'keyint=60:min-keyint=60', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  return ff;
}
async function work(k) {
  const a = first + k * per, b = Math.min(last, a + per);
  if (a >= b) return null;
  const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error('pageerror', e.message));
  await page.goto('file://' + path.join(here, 'index.html'));
  await page.evaluate(tl => window.HUE.setTimeline(tl), tl);
  const cdp = await page.context().newCDPSession(page);
  const file = path.join(out, `chunk_${String(k).padStart(2, '0')}.mp4`);
  const ff = encoder(file);
  const done = new Promise(r => ff.on('close', r));
  const t0 = Date.now();
  for (let f = a; f < b; f++) {
    await page.evaluate(t => window.HUE.renderAt(t), f / fps);
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true, clip: { x: 0, y: 0, width: 1920, height: 1080, scale: 1 } });
    if (!ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if ((f - a) % 300 === 0) console.log(`worker ${k}: frame ${f - a}/${b - a} (${((f - a) / ((Date.now() - t0) / 1000 + 1e-3)).toFixed(1)} fps)`);
  }
  ff.stdin.end(); await done; await browser.close();
  return file;
}
const files = (await Promise.all([...Array(workers).keys()].map(work))).filter(Boolean);
writeFileSync(path.join(out, 'chunks.txt'), files.map(f => `file '${f}'`).join('\n'));
await new Promise(r => spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(out, 'chunks.txt'), '-c', 'copy', path.join(out, 'video.mp4')], { stdio: 'inherit' }).on('close', r));
console.log('video ->', path.join(out, 'video.mp4'));
