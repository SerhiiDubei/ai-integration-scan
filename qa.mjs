// QA: node qa.mjs [url]   (PW=шлях до playwright-core, якщо не встановлений поруч)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright-core');

const url = process.argv[2] || pathToFileURL('index.html').href;
fs.mkdirSync('qa', { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
let failed = 0;
for (const w of [320, 390, 430, 1280]) {
  const page = await browser.newPage({ viewport: { width: w, height: w > 500 ? 900 : 844 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `qa/${w}-top.png` });
  // інтерактив: додати задачу, покласти в «заміщення», приклад, ризик, перемикачі
  await page.fill('#task', 'дуже-довга-задача-без-пробілів-для-перевірки-переносу-рядка');
  await page.click('#form button');
  await page.click('[data-cell="0-0"] .put');
  const placed = await page.locator('[data-cell="0-0"] .chip').count();
  await page.click('#demo');
  await page.click('#zseg button:nth-child(4)');
  await page.click('[data-way="tool"]');
  const risk0 = await page.textContent('#risk');
  for (const b of await page.locator('#checks button').all()) await b.click();
  const risk4 = await page.textContent('#risk');
  await page.locator('details > summary').evaluateAll((s) => s.forEach((x) => (x.parentElement.open = true)));
  const r = await page.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const out = [...document.querySelectorAll('main *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > W + 0.5 || b.left < -0.5); }).length;
    const small = [...document.querySelectorAll('button,input,summary,nav a')].filter((e) => e.getBoundingClientRect().height < 43.5).length;
    const clipped = [...document.querySelectorAll('button,.st,.cell,nav a,.price')].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth).length;
    return { scroll: document.documentElement.scrollWidth - W, out, small, clipped, col: document.querySelector('main').getBoundingClientRect().width };
  });
  await page.screenshot({ path: `qa/${w}-full.png`, fullPage: true });
  for (const id of ['packs', 'e2', 'e4']) await page.locator('#' + id).screenshot({ path: `qa/${w}-${id}.png` });
  const ok = !r.scroll && !r.out && !r.small && !r.clipped && r.col <= 440 && placed === 1 && /не запускати/.test(risk0) && /можна пілот/.test(risk4) && !errors.length;
  failed += !ok;
  console.log(w, ok ? 'OK' : 'FAIL', JSON.stringify({ ...r, placed, errors }));
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
