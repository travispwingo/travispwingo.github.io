// From the click on Enter to the first clear view, beside another copy of the game:
//
//   BASE_URL=<this one> AGAINST_URL=<the published one> node scripts/_start_embervale.cjs
//     --runs=5 --phone --alone (without a worker) --wait=0 (seconds at the menu first)
//
// Both are loaded in turn, on the same machine in the same minutes, so whatever else it has to do weighs on
// both. The middle of this one may not lie above that of the other, or it fails. A twentieth is let pass,
// for so much two rows of the same game differ.
const { chromium } = require('playwright');
const { loadavg } = require('node:os');
const given = (name, otherwise) => {
  const found = process.argv.find((a) => a === '--' + name || a.startsWith('--' + name + '='));
  return !found ? otherwise : found.includes('=') ? Number(found.split('=')[1]) : true;
};
const mine = process.env.BASE_URL || 'http://127.0.0.1:4012',
  other = process.env.AGAINST_URL,
  runs = given('runs', 5),
  wait = given('wait', 0),
  LEEWAY = 1.05,
  size = given('phone', false)
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    : { viewport: { width: 1280, height: 800 } };

// Runs in the page before anything else: the same world for both, and a note of each moment that counts.
function watch([seed, alone]) {
  const roll = Crypto.prototype.getRandomValues;
  Crypto.prototype.getRandomValues = function (list) {
    const out = roll.call(this, list);
    if (list instanceof Uint32Array && list.length === 1) list[0] = seed;
    return out;
  };
  if (alone) delete window.Worker;
  const seen = (window.moments = {});
  addEventListener('click', (e) => {
    if (e.target.closest?.('#enter')) seen.click ??= performance.now();
  }, true);
  new MutationObserver(() => {
    const curtain = document.querySelector('#crossing');
    if (!seen.click || !curtain) return;
    if (curtain.classList.contains('lifting')) seen.lifting ??= performance.now();
    if (seen.lifting && curtain.hidden) seen.clear ??= performance.now();
  }).observe(document, { subtree: true, attributes: true, attributeFilter: ['hidden', 'class'] });
}
async function start(browser, base, seed) {
  const context = await browser.newContext(size),
    page = await context.newPage();
  try {
    let wrong = null;
    page.on('pageerror', (error) => (wrong = error));
    await page.addInitScript(watch, [seed, given('alone', false)]);
    await page.goto(base + '/embervale/');
    await page.waitForSelector('#races button');
    await page.fill('#name', 'Aster');
    if (wait) await page.waitForTimeout(wait * 1000);
    await page.click('#enter');
    await page.waitForFunction(() => window.moments.clear, null, { polling: 50, timeout: 60000 });
    if (wrong) throw wrong;
    return Math.round(await page.evaluate(() => window.moments.clear - window.moments.click));
  } finally {
    await context.close();
  }
}
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
const tell = (name, list) =>
  console.log(`${name}: ${middle(list)} ms in the middle, ${Math.min(...list)} to ${Math.max(...list)}`);
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] }),
    times = { mine: [], other: [] };
  try {
    for (let n = 0; n < runs; n++) {
      if (other) times.other.push(await start(browser, other, 333 + n));
      times.mine.push(await start(browser, mine, 333 + n));
    }
  } finally {
    await browser.close();
  }
  tell('This one', times.mine);
  console.log('Load', loadavg().map((n) => n.toFixed(1)).join(' '));
  if (!other) return;
  tell('The other', times.other);
  const share = middle(times.mine) / middle(times.other);
  console.log(`This one takes ${Math.round(share * 100)} % of the time of the other.`);
  if (share > LEEWAY) throw new Error('The start has become slower than that of the other game.');
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
