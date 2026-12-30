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
  await page.goto(URL + '?screen=practice');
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


  // ---------------- game loop: tutorial → hub → order → result → level up
  const g = await browser.newPage();
  await g.setViewport({ width: 1280, height: 720 });
  const gErrors = [];
  g.on('pageerror', (e) => gErrors.push(e.message));
  g.on('console', (m) => m.type() === 'error' && gErrors.push(m.text()));
  await g.goto(URL);
  await g.evaluate(() => localStorage.clear());
  await g.reload();
  const gClient = (x, y) => g.evaluate((x, y) => {
    const r = document.getElementById('game').getBoundingClientRect();
    return { x: r.left + (x / 1920) * r.width, y: r.top + (y / 1080) * r.height };
  }, x, y);
  const clickBtn = (text, scope = '') => g.evaluate((text, scope) => {
    const b = [...document.querySelectorAll(`${scope} .btn`)].find((x) => x.textContent.includes(text) && !x.disabled);
    if (!b) throw new Error(`no button ${text}`);
    b.click();
  }, text, scope);
  const tab = (i) => g.click(`.tab:nth-child(${i + 1})`);
  const dragFlower = async (name, sx, sy) => {
    const cards = await g.$$('.card:not(.locked)');
    let card;
    for (const c of cards) if ((await c.$eval('.card-name', (e) => e.textContent)) === name) card = c;
    if (!card) throw new Error(`no card ${name}`);
    const b = await card.boundingBox();
    await g.mouse.move(b.x + b.width / 2, b.y + b.height / 3);
    await g.mouse.down();
    const p = await gClient(sx, sy);
    await g.mouse.move(p.x, p.y, { steps: 6 });
    await g.mouse.up();
  };
  const profile = () => g.evaluate(() => JSON.parse(localStorage.getItem('annies-floral-shop/profile') || 'null'));
  const coachStep = () => g.$eval('.coach', (e) => e.dataset.step).catch(() => null);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const enterShop = async () => {
    await g.waitForSelector('.opening.in', { timeout: 15000 });
    await sleep(300);
    await g.click('.opening');
    await g.waitForSelector('.opening', { hidden: true, timeout: 8000 });
  };
  await enterShop();
  ok('opening street scene: tap pushes the door open');
  await g.waitForSelector('.owner-dialog', { timeout: 15000 });
  ok('first launch opens the tutorial with the shop owner');
  await clickBtn('繼續');
  (await g.$$('.recipe-item')).length === 7 ? ok('tutorial shows the 鏈鋸人 recipe') : fail('recipe missing');
  await g.screenshot({ path: '.shots/g-tutorial-recipe.png' });
  await clickBtn('看看示範');
  await g.waitForSelector('.coach');
  const stemCount = () => g.$eval('.tools .count', (e) => parseInt(e.textContent, 10));
  (await stemCount()) === 25 ? ok('tutorial preloads the owner\'s 25-stem demo bouquet') : fail(`preset count ${await stemCount()}`);
  (await coachStep()) === '0' ? ok('coach explains the demo bouquet') : fail(`coach step ${await coachStep()}`);
  (await g.$('.owner-example')) ? fail('example image should be gone') : ok('no separate example image');
  await clickBtn('清空', '.tools');
  (await stemCount()) === 0 ? ok('demo bouquet can be cleared') : fail(`after clear ${await stemCount()}`);
  await clickBtn('恢復示範', '.tools');
  (await stemCount()) === 25 ? ok('恢復示範 brings the demo back') : fail(`after restore ${await stemCount()}`);
  await g.screenshot({ path: '.shots/g-tutorial-arrange.png' });
  (await g.evaluate(() => [...document.querySelectorAll('.top-actions .btn')].some((b) => b.textContent === '回到店裡')))
    ? ok('tutorial offers going back to the shop') : fail('tutorial has no leave button');
  await clickBtn('下一步', '.top-actions');
  await g.waitForSelector('.wrap-item');
  (await coachStep()) === '1' ? ok('wrap step coach') : fail(`coach step ${await coachStep()}`);
  await clickBtn('完成花束', '.top-actions');
  await g.waitForSelector('.name-input', { timeout: 8000 });
  const tName = await g.$eval('.name-input', (i) => i.value);
  tName === '鏈鋸人花束' ? ok('tutorial work defaults to 鏈鋸人花束') : fail(`default name ${tName}`);
  (await g.evaluate(() => [...document.querySelectorAll('.dialog .btn')].some((b) => b.textContent === '不收藏')))
    ? fail('tutorial work must be saved') : ok('tutorial work cannot be skipped');
  await clickBtn('收進', '.dialog');
  await g.waitForSelector('.owner-dialog');
  await clickBtn('開始營業');
  await g.waitForSelector('.hub-obj');
  let pr = await profile();
  pr.tutorialDone && pr.works.length === 1 && pr.works[0].name === '鏈鋸人花束' && pr.maturity === 0
    ? ok('tutorial done: work saved, no maturity, back in the shop') : fail(JSON.stringify(pr).slice(0, 200));
  await sleep(700);
  await g.screenshot({ path: '.shots/g-hub.png' });

  // Order from scratch.
  await g.click('.hub-obj[data-id=order]');
  await g.waitForSelector('.desk .order-card');
  const orderName = await g.$eval('.desk .order-name', (e) => e.textContent);
  ok(`order desk shows an order from ${orderName}`);
  await sleep(400);
  await g.screenshot({ path: '.shots/g-order.png' });
  await clickBtn('從空白開始', '.desk');
  await g.waitForSelector('.wb.mode-order .info .order-card');
  ok('order workbench shows the order in the info panel');
  for (const [x, y] of [[960, 380], [860, 470], [1060, 470]]) await dragFlower('非洲菊', x, y);
  await tab(1);
  await dragFlower('六出花', 780, 560);
  await dragFlower('六出花', 1140, 560);
  await tab(2);
  await dragFlower('南天竹', 700, 420);
  await dragFlower('南天竹', 1220, 420);
  await clickBtn('下一步', '.top-actions');
  await g.waitForSelector('.wrap-item');
  await clickBtn('完成花束', '.top-actions');
  await g.waitForSelector('.result', { timeout: 8000 });
  await sleep(3800);
  await g.screenshot({ path: '.shots/g-result.png' });
  const total = await g.$eval('.total-num', (e) => Number(e.textContent));
  pr = await profile();
  total > 0 && pr.maturity === total ? ok(`order scored ${total}, maturity is now ${pr.maturity}`) : fail(`total ${total}, maturity ${pr.maturity}`);
  (await g.$eval('.owner-say p', (e) => e.textContent)).length > 4 ? ok('shop owner gives advice') : fail('no advice');
  await clickBtn('不收藏', '.result');
  await g.waitForSelector('.hub-obj');
  ok('result → back to the shop');

  // Order from a past work, pushed over a level threshold.
  await g.evaluate(() => {
    const p = JSON.parse(localStorage.getItem('annies-floral-shop/profile'));
    p.maturity = 140;
    localStorage.setItem('annies-floral-shop/profile', JSON.stringify(p));
  });
  await g.reload();
  await enterShop();
  await g.waitForSelector('.hub-obj');
  await g.click('.hub-obj[data-id=order]');
  await g.waitForSelector('.desk');
  await clickBtn('從作品開始', '.desk');
  await g.waitForSelector('.work-item');
  await g.waitForFunction(() => document.querySelector('.work-pic')?.src.startsWith('data:image/png'), { timeout: 8000 });
  ok('past-work picker shows the bouquet picture');
  await g.screenshot({ path: '.shots/g-from-work.png' });
  await g.click('.work-item');
  await g.waitForSelector('.wb.mode-order');
  (await g.$eval('.count', (e) => parseInt(e.textContent))) === 25 ? ok('starting from a past work loads its 25 stems') : fail('work not loaded');
  await clickBtn('下一步', '.top-actions');
  await g.waitForSelector('.wrap-item');
  await clickBtn('完成花束', '.top-actions');
  await g.waitForSelector('.result', { timeout: 8000 });
  await sleep(3800);
  await clickBtn('收進', '.result');
  await g.waitForSelector('.name-input');
  await clickBtn('收進', '.dialog');
  await g.waitForSelector('.levelup', { timeout: 4000 });
  await sleep(900);
  await g.screenshot({ path: '.shots/g-levelup.png' });
  const unlocked = await g.$$eval('.levelup .unlock span', (x) => x.map((e) => e.textContent));
  unlocked.includes('鬱金香') ? ok('level up to Lv2 shows 鬱金香 unlocked') : fail(`unlocks ${unlocked}`);
  await clickBtn('太好了');
  await g.waitForSelector('.hub-obj');
  pr = await profile();
  pr.works.length === 2 ? ok('modified work saved as a new work') : fail(`works ${pr.works.length}`);
  (await g.$eval('.hub-level .lv', (e) => e.textContent)) === 'Lv.2' ? ok('hub shows Lv.2') : fail('level not shown');
  await g.click('.hub-obj[data-id=maturity]');
  await g.waitForSelector('.maturity');
  await sleep(400);
  await g.screenshot({ path: '.shots/g-maturity.png' });
  (await g.$$('.lv-row.got')).length === 2 ? ok('maturity screen marks Lv1–2 reached') : fail('maturity rows');
  await clickBtn('關閉', '.maturity');

  // 作品圖鑑: open, picture rendered, flip by button and by drag, rename.
  await g.click('.hub-obj[data-id=works]');
  await g.waitForSelector('.book-wrap.ready', { timeout: 5000 });
  ok('works book opens with the cover animation');
  await g.waitForFunction(() => document.querySelector('.work-photo')?.src.startsWith('data:image/png'), { timeout: 8000 });
  ok('work page shows a rendered picture of the bouquet');
  await g.screenshot({ path: '.shots/g-works.png' });
  const indicator = () => g.$eval('.book-indicator', (e) => e.textContent);
  await g.click('.book-arrow.next');
  await sleep(1000);
  (await indicator()) === '3–4 / 4' ? ok('arrow turns the page') : fail(`indicator ${await indicator()}`);
  const left = await (await g.$('.slot.left')).boundingBox();
  await g.mouse.move(left.x + left.width * 0.3, left.y + left.height * 0.5);
  await g.mouse.down();
  for (let i = 1; i <= 10; i++) await g.mouse.move(left.x + left.width * (0.3 + i * 0.07), left.y + left.height * 0.5);
  await g.mouse.up();
  await sleep(900);
  (await indicator()) === '1–2 / 4' ? ok('dragging the left page turns back') : fail(`indicator after drag ${await indicator()}`);
  await clickBtn('重新命名', '.slot.right');
  await g.waitForSelector('.book-dialog .name-input');
  await g.$eval('.book-dialog .name-input', (i) => (i.value = '第一束花'));
  await clickBtn('儲存', '.book-dialog');
  pr = await profile();
  pr.works[0].name === '第一束花' && (await g.$eval('.slot.right .work-title', (e) => e.textContent)) === '第一束花'
    ? ok('rename updates the page and the save') : fail(`rename ${pr.works[0].name}`);
  await clickBtn('闔上', '.book-ui');
  await g.waitForSelector('.book-wrap', { hidden: true });

  // 花語圖鑑: locked flowers darkened, with the unlock level.
  await g.click('.hub-obj[data-id=herbarium]');
  await g.waitForSelector('.book-wrap.ready', { timeout: 5000 });
  const lockedToc = (await g.$$('.toc-item.locked')).length;
  lockedToc === 9 ? ok('herbarium lists 9 flowers still locked at Lv2') : fail(`locked ${lockedToc}`);
  await g.evaluate(() => document.querySelector('.toc-item.locked').click());
  await sleep(1000);
  (await g.$('.pg-flower.locked .lock-note')) ? ok('locked flower page shows a silhouette and its unlock level') : fail('no locked page');
  await g.screenshot({ path: '.shots/g-herbarium.png' });
  await g.keyboard.press('Escape');
  await g.waitForSelector('.book-wrap', { hidden: true });

  // Settings: volume is saved with the profile.
  await g.click('.hub-settings');
  await g.waitForSelector('.settings input.vol');
  await g.$eval('.settings input.vol', (i) => { i.value = '30'; i.dispatchEvent(new Event('input')); });
  pr = await profile();
  pr.audio.music === 0.3 ? ok('music volume saved in settings') : fail(`audio ${JSON.stringify(pr.audio)}`);
  await clickBtn('關閉', '.settings');
  gErrors.length ? fail(`page errors: ${gErrors.join('\n')}`) : ok('no console errors in the game loop');
  await g.close();

  // ---------------- phone landscape, touch
  const phone = await browser.newPage();
  await phone.emulate({
    viewport: { width: 844, height: 390, deviceScaleFactor: 3, isMobile: true, hasTouch: true, isLandscape: true },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  });
  await phone.goto(URL + '?screen=practice');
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
  await new Promise((r) => setTimeout(r, 300));
  const portrait = await phone.evaluate(() => ({
    prompt: getComputedStyle(document.getElementById('rotate')).display,
    turned: document.documentElement.classList.contains('rotated'),
  }));
  portrait.prompt === 'none' && portrait.turned ? ok('portrait phone: game turned sideways, no prompt') : fail(`portrait ${JSON.stringify(portrait)}`);
} finally {
  await browser.close();
}
