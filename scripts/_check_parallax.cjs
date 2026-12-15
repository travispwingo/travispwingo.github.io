// Run with Playwright, Chrome and a local Jekyll server. Set BASE_URL to change ports.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');

async function check(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.location().url.endsWith('/favicon.ico'))
      errors.push(msg.location().url + ' ' + msg.text());
  });
  const shot = async (name) => {
    await page.screenshot({ path: path.join(os.tmpdir(), 'parallax-' + name + '.png') });
    console.log('Captured', name);
  };
  await page.goto((process.env.BASE_URL || 'http://127.0.0.1:4012') + '/projects/');
  // The parent site has no default favicon. Only audit errors on the flight page.
  errors.length = 0;
  await page.getByRole('link', { name: 'Parallax' }).click();
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 15000 });
  await page.waitForTimeout(550);
  await shot('desktop');
  if (errors.length) throw Error(errors.join('\n'));
  if (process.argv.includes('--preview')) return;
  const press = (key) => page.keyboard.press(key);
  const wait = (fn) => page.waitForFunction(fn, null, { timeout: 18000 });
  await press('Space');
  await wait(() => document.querySelector('#state').textContent === 'Stopped');
  await page.keyboard.down('Shift');
  await wait(() => document.querySelector('#state').textContent === 'Boost');
  await page.keyboard.up('Shift');
  await page.mouse.move(210, 260);
  await page.mouse.down();
  await page.mouse.move(750, 270, { steps: 5 });
  await page.mouse.up();
  await page.waitForSelector('#home');
  await press('r');
  await page.waitForSelector('#home', { state: 'hidden' });
  await press('h');
  assert(await page.locator('#hud').isHidden());
  await press('h');
  await page.click('#sound');
  assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'true');
  await page.click('#sound');
  await press('v');
  await page.click('#help');
  assert.match(await page.textContent('#camera'), /Pilot/);
  await page.click('#camera');
  await press('Escape');
  for (let i = 0; i < 4; i++) {
    if (i) {
      await page.click('#drive');
      if (i === 1) await shot('map');
      await page.locator('#destinations button').nth(i).click();
      await page.waitForFunction((i) => Number(document.querySelector('#sector').textContent) === i + 1, i);
      await wait(() => document.querySelector('#state').textContent !== 'Jumping');
      await shot('sector' + (i + 1));
    }
    await page.click('#survey');
    await page.waitForSelector('#log');
    console.log(await page.textContent('h1'), await page.textContent('#log h2'));
    if (i === 3) {
      assert.match(await page.textContent('#log p'), /Link restored/);
      await page.click('#log .rescue');
      await page.waitForSelector('#mission');
      await wait(() => document.querySelector('#state').textContent !== 'Jumping');
      await shot('gate');
      await press('r');
      await page.keyboard.down('Shift');
      await page.waitForFunction(
        () => document.querySelector('#note').textContent.includes('recovered'),
        null,
        { timeout: 45000 },
      );
      await page.keyboard.up('Shift');
      await wait(() => document.querySelector('#state').textContent !== 'Jumping');
      await shot('rescue');
      break;
    }
    await page.click('#log .close');
  }
  await page.reload();
  await page.waitForSelector('#loading', { state: 'hidden' });
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
    [768, 1024],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(350);
    await shot(width);
    const overlap = await page.evaluate(() => {
      const rects = [...document.querySelectorAll('header>a, nav, #actions, #speed, #location, #boost')]
        .filter((el) => el.offsetWidth)
        .map((el) => el.getBoundingClientRect());
      return rects.some(
        (a, i) =>
          a.left < 0 ||
          a.right > innerWidth ||
          a.bottom > innerHeight ||
          rects
            .slice(i + 1)
            .some((b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top),
      );
    });
    assert(!overlap, 'Overlapping controls at ' + width);
  }
  await page.click('.exit');
  await page.waitForURL('**/projects/');
  await page.locator('.terminal-toggle').click();
  await page.waitForSelector('.xterm-rows');
  await page.waitForFunction(() => document.querySelector('.xterm-rows').textContent.includes('about.txt'));
  await page.keyboard.type('open /parallax');
  await press('Enter');
  await page.waitForURL('**/parallax/');
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  mobile.on('pageerror', (error) => errors.push(error.message));
  await mobile.goto(page.url());
  await mobile.waitForSelector('#loading', { state: 'hidden' });
  await mobile.waitForFunction(() => document.querySelector('#state').textContent === 'Stopped');
  const session = await mobile.context().newCDPSession(mobile);
  const touch = (type, x, y) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] });
  await touch('touchStart', 68, 310);
  await touch('touchMove', 300, 300);
  await touch('touchEnd');
  await mobile.tap('#home');
  const bounds = await mobile.locator('#boost').boundingBox();
  await touch('touchStart', bounds.x + 18, bounds.y + 20);
  await mobile.waitForFunction(() => document.querySelector('#state').textContent === 'Boost');
  await touch('touchEnd');
  await mobile.waitForFunction(() => document.querySelector('#state').textContent !== 'Boost');
  await mobile.tap('#drive');
  await mobile.locator('#destinations button').nth(1).tap();
  await mobile.waitForFunction(() => document.querySelector('h1').textContent === 'Nereid');
  console.log('Terminal launch, touch steering, boost and reduced-motion jump passed.');
  assert.deepEqual(errors, []);
  console.log('Flight controls, scans, jumps, responsive HUD and return link passed.');
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    await check(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
