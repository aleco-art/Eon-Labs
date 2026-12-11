// Real-browser smoke test of the participant flow (run by tests/test_browser_smoke.py).
// Catches problems the in-process test client cannot: browser-sent Origin/Fetch-Metadata headers,
// CSP blocking, broken forms.  usage: node smoke.js <base-url> <join-path>
const { chromium } = require('playwright');
const [base, joinPath] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });   // CSP violations show up here
  const must = async (cond, msg) => { if (!cond) { console.error('FAIL: ' + msg + ' @ ' + page.url()); await browser.close(); process.exit(1); } };

  await page.goto(base + joinPath);
  await must((await page.innerText('main')).includes('We are testing the explanations, not you'), 'explainer visible');
  await page.check('input[name=consent]');
  await page.click('button:has-text("Start the study")');
  await must(page.url().includes('/p/p-'), 'joined (not blocked by the origin check)');
  await page.click('button:has-text("Begin")');
  await must(page.url().endsWith('/read'), 'reading page');
  await must((await page.innerText('main')).includes('No notes and no looking things up'), 'read instructions');
  await page.click('button:has-text("finished reading")');
  await must(page.url().endsWith('/quiz'), 'quiz page');
  for (const name of ['naturalness', 'clarity']) await page.check(`input[name=${name}][value="4"]`);
  await page.fill('#confidence', '60');
  await page.click('button:has-text("Submit my answers")');
  await must(page.url().endsWith('/done'), 'submitted');
  await page.click('a:has-text("Continue")');
  await must((await page.innerText('main')).includes('of 2'), 'progress shown');
  const csp = (await page.request.get(base + '/about')).headers()['content-security-policy'];
  await must(csp && csp.includes("default-src 'none'"), 'CSP header present');
  await must(errors.length === 0, 'no console errors / CSP violations: ' + errors.join(' | '));
  await browser.close();
  console.log('browser smoke OK');
})().catch(e => { console.error(e); process.exit(1); });
