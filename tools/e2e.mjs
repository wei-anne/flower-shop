// End-to-end smoke test of the workbench. Requires the dev server on :5173.
// usage: node tools/e2e.mjs
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const URL = 'http://127.0.0.1:5173/';
const fail = (m) => { console.error('FAIL:', m); process.exitCode = 1; };
const ok = (m) => console.log('ok  ', m);

const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--window-size=1280,720'] });
try {
  // ---------------- desktop, mouse
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector('.card:not(.locked)', { timeout: 15000 });

  // Stage → client coordinates.
  const toClient = async (x, y) =>
    page.evaluate((x, y) => {
      const r = document.getElementById('game').getBoundingClientRect();
      return { x: r.left + (x / 1920) * r.width, y: r.top + (y / 1080) * r.height };
    }, x, y);
  const count = () => page.$eval('.count', (e) => parseInt(e.textContent));

  const dragCardTo = async (selector, sx, sy) => {
    const card = await page.$(selector);
    const b = await card.boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 3);
    await page.mouse.down();
    const p = await toClient(sx, sy);
    await page.mouse.move(p.x, p.y, { steps: 8 });
    await page.mouse.up();
  };

  await dragCardTo('.card:not(.locked)', 960, 420);
  (await count()) === 1 ? ok('drag a flower card onto the bouquet') : fail('stem not added');

  // Dropping outside the bouquet zone does nothing.
  await dragCardTo('.card:not(.locked)', 200, 500);
  (await count()) === 1 ? ok('drop over the palette is ignored') : fail('stem added from palette drop');

  // Add more flowers from each tab.
  for (const [tab, x, y] of [[1, 820, 480], [2, 1100, 360], [1, 1040, 520]]) {
    await page.click(`.tab:nth-child(${tab + 1})`);
    await dragCardTo('.card:not(.locked)', x, y);
  }
  (await count()) === 4 ? ok('added flowers from 配花 and 葉材 tabs') : fail(`expected 4 stems, got ${await count()}`);

  // Click the first flower to select it, then layer controls become available.
  let p = await toClient(960, 420);
  await page.mouse.click(p.x, p.y);
  const title = await page.$eval('.info-title', (e) => e.textContent);
  title === '非洲菊' ? ok('selecting a stem shows its flower language') : fail(`info title was ${title}`);
  const meaning = await page.$eval('.meaning', (e) => e.textContent);
  meaning.includes('有毅力') ? ok('flower language displayed') : fail('meaning missing');

  const buttons = async () => page.$$eval('.tools .btn', (bs) => Object.fromEntries(bs.map((b) => [b.textContent, b.disabled])));
  let bs = await buttons();
  !bs['前移一層'] && bs['後移一層'] ? ok('back-most stem: 前移 enabled, 後移 disabled') : fail(JSON.stringify(bs));
  await page.evaluate(() => [...document.querySelectorAll('.tools .btn')].find((b) => b.textContent === '前移一層').click());
  bs = await buttons();
  !bs['後移一層'] ? ok('layer moved forward') : fail('layer move failed');

  // Resize: buttons, then the corner handle.
  const btn = (t) => page.evaluate((t) => [...document.querySelectorAll('.tools .btn')].find((b) => b.textContent === t).click(), t);
  const boxSize = async () => page.evaluate(() => window.__selectionSize?.());
  await btn('放大');
  await btn('放大');
  await btn('縮小');
  ok('resize buttons clickable');
  const handle = await page.evaluate(() => window.__handle?.());
  if (handle) {
    const before = await boxSize();
    const h = await toClient(handle.x, handle.y);
    await page.mouse.move(h.x, h.y);
    await page.mouse.down();
    const h2 = await toClient(handle.x + 60, handle.y + 60);
    await page.mouse.move(h2.x, h2.y, { steps: 6 });
    await page.mouse.up();
    const after = await boxSize();
    after > before * 1.15 ? ok(`corner handle enlarges the flower (${Math.round(before)} → ${Math.round(after)})`) : fail(`handle resize ${before} → ${after}`);
  } else fail('no resize handle');

  // Change colour of the selected stem.
  await page.evaluate(() => document.querySelectorAll('.info .swatch')[1].click());
  const sub = await page.$eval('.info .meaning', (e) => e.textContent);
  ok(`colour switched (${sub})`);

  // Drag the stem around, then drag it back to the palette to remove it.
  p = await toClient(960, 420);
  await page.mouse.move(p.x, p.y);
  await page.mouse.down();
  const q = await toClient(900, 300);
  await page.mouse.move(q.x, q.y, { steps: 6 });
  await page.mouse.up();
  const moved = await toClient(900, 300);
  await page.mouse.click(moved.x, moved.y);
  (await page.$eval('.info-title', (e) => e.textContent)) === '非洲菊' ? ok('stem dragged to a new spot') : fail('drag move failed');
  await page.mouse.move(moved.x, moved.y);
  await page.mouse.down();
  const pal = await toClient(200, 500);
  await page.mouse.move(pal.x, pal.y, { steps: 8 });
  await page.mouse.up();
  (await count()) === 3 ? ok('dragging a stem onto the palette removes it') : fail(`count ${await count()}`);

  await page.evaluate(() => [...document.querySelectorAll('.tools .btn')].find((b) => b.textContent === '復原').click());
  (await count()) === 4 ? ok('undo restores the stem') : fail('undo failed');

  // Locked card shows a toast.
  await page.click('.tab:nth-child(1)');
  await page.click('.card.locked');
  (await page.$('.toast')) ? ok('locked flower shows unlock hint') : fail('no toast');

  // Wrap step.
  await page.evaluate(() => [...document.querySelectorAll('.top-actions .btn')].find((b) => b.textContent.includes('包裝')).click());
  await page.waitForSelector('.wrap-item');
  const lockedWraps = await page.$$eval('.wrap-item.locked', (x) => x.length);
  lockedWraps === 10 ? ok('wrap step: 2 unlocked, 10 locked items at Lv1') : fail(`locked wraps ${lockedWraps}`);
  await page.evaluate(() => [...document.querySelectorAll('.top-actions .btn')].find((b) => b.textContent === '完成花束').click());
  await page.waitForSelector('.name-input', { timeout: 8000 });
  const mats = await page.$$eval('.mats li', (x) => x.map((li) => li.textContent));
  mats.length >= 3 ? ok(`naming dialog lists materials: ${mats.join(' / ')}`) : fail('materials missing');
  await page.$eval('.name-input', (i) => (i.value = ''));
  await page.type('.name-input', '測試花束');
  await page.evaluate(() => [...document.querySelectorAll('.dialog .btn')].find((b) => b.textContent.includes('收進')).click());
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('annies-floral-shop/profile')));
  saved?.works?.[0]?.name === '測試花束' && saved.works[0].stems.length === 4
    ? ok('work saved to the collection with name and stems')
    : fail(`saved: ${JSON.stringify(saved)}`);
  (await count()) === 0 ? ok('workbench resets after saving') : fail('not reset');
  errors.length ? fail(`page errors: ${errors.join('\n')}`) : ok('no console errors');
  await page.close();

  // ---------------- phone landscape, touch
  const phone = await browser.newPage();
  await phone.emulate({
    viewport: { width: 844, height: 390, deviceScaleFactor: 3, isMobile: true, hasTouch: true, isLandscape: true },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  });
  await phone.goto(URL);
  await phone.waitForSelector('.card:not(.locked)', { timeout: 15000 });
  const card = await (await phone.$('.card:not(.locked)')).boundingBox();
  const target = await phone.evaluate(() => {
    const r = document.getElementById('game').getBoundingClientRect();
    return { x: r.left + 0.5 * r.width, y: r.top + 0.4 * r.height };
  });
  await phone.touchscreen.touchStart(card.x + card.width / 2, card.y + card.height / 3);
  for (let i = 1; i <= 8; i++) {
    await phone.touchscreen.touchMove(
      card.x + card.width / 2 + ((target.x - card.x - card.width / 2) * i) / 8,
      card.y + card.height / 3 + ((target.y - card.y - card.height / 3) * i) / 8,
    );
  }
  await phone.touchscreen.touchEnd();
  const n = await phone.$eval('.count', (e) => parseInt(e.textContent));
  n === 1 ? ok('phone landscape: touch drag adds a flower') : fail(`touch drag count ${n}`);
  await phone.screenshot({ path: '.shots/phone.png' });
  const rotateShown = await phone.$eval('#rotate', (e) => getComputedStyle(e).display);
  rotateShown === 'none' ? ok('no rotate prompt in landscape') : fail('rotate prompt shown in landscape');
  await phone.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const rotatePortrait = await phone.$eval('#rotate', (e) => getComputedStyle(e).display);
  rotatePortrait === 'flex' ? ok('rotate prompt in portrait') : fail('no rotate prompt in portrait');
} finally {
  await browser.close();
}
