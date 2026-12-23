// Run against a local preview. No session, hero, or browser state is shared with the player.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const base = process.env.BASE_URL || 'http://127.0.0.1:4012';
const shot = process.argv.includes('--preview');
async function run(browser) {
  const { newHero } = await import('../embervale/save.js');
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (err) => {
    errors.push(err.message);
    console.error(err.message.slice(0, 450));
  });
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text());
      console.error(m.text().slice(0, 1700));
    }
  });
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const tally = { calls: 0, tris: 0 };
    for (const key of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const fn = gl[key];
      gl[key] = function (...args) {
        if (args[0] === this.TRIANGLES) {
          tally.calls++;
          tally.tris +=
            ((key.includes('Elements') ? args[1] : args[2]) * (key.endsWith('Instanced') ? args.at(-1) : 1)) /
            3;
        }
        return fn.apply(this, args);
      };
    }
    window.measure = async (duration) => {
      const ctx = document.querySelector('#view').getContext('webgl2');
      const debug = ctx.getExtension('WEBGL_debug_renderer_info');
      const times = [],
        triangles = [],
        calls = [];
      let start, last;
      await new Promise((resolve) =>
        requestAnimationFrame(function sample(t) {
          if (last && tally.calls) {
            times.push(t - last);
            triangles.push(tally.tris);
            calls.push(tally.calls);
          }
          start ??= t;
          last = t;
          tally.calls = tally.tris = 0;
          if (t - start < duration) requestAnimationFrame(sample);
          else resolve();
        }),
      );
      const at = (a, q) => a.sort((a, b) => a - b)[Math.floor(a.length * q)];
      return {
        gpu: debug && ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL),
        resolution: [ctx.drawingBufferWidth, ctx.drawingBufferHeight],
        frames: times.length,
        fps: Math.round((10000 * times.length) / (last - start)) / 10,
        medianMs: at(times, 0.5),
        p95Ms: at(times, 0.95),
        triangles: at(triangles, 0.5),
        calls: at(calls, 0.5),
      };
    };
  });
  await page.goto(base + '/embervale/');
  async function sample(name, duration) {
    const result = await page.evaluate((d) => window.measure(d), duration);
    console.log(name, result);
    assert(result.frames > 0 && result.triangles > 0, 'No rendered frames');
    assert.deepEqual(errors, []);
  }
  async function capture(name) {
    await page.waitForTimeout(350);
    await page.screenshot({ path: join(tmpdir(), 'ember-' + name + '.png') });
    await sample(name, shot ? 950 : 4500);
  }
  const hero = newHero('Aster', 1, 1, 333);
  async function load(state) {
    if (await page.locator('#creator').isVisible()) await page.click('.import');
    else {
      await page.click('#pause');
      await page.getByText('Heroes & Save File', { exact: true }).click();
    }
    const [choice] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByText('Upload a file', { exact: true }).click(),
    ]);
    await choice.setFiles({
      name: 'test.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(state)),
    });
    // The hero of the scene before has come further than this one, and is not replaced unasked.
    const replace = page.getByRole('button', { name: 'Replace', exact: true });
    await page.waitForFunction(() => document.querySelector('#panel h2')?.textContent === 'A Look Inside');
    if (await replace.count()) await replace.click();
    await page.locator('#panel .primary').filter({ hasText: 'Bring in' }).click();
    await page.getByText('Play as Aster', { exact: true }).click();
    await page.waitForSelector('#play');
    await page.waitForFunction(
      () =>
        document.querySelector('#info b').textContent === 'Aster' && !document.querySelector('#panel').open,
      null,
      { timeout: 12000 },
    );
    await page.waitForTimeout(3980);
  }
  if (process.argv.includes('--zones')) {
    const { zones } = await import('../embervale/realm.js');
    for (const { id, x, z, level } of zones) {
      const mount = [0, 0, 1, 0, 2, 1][id];
      await load({
        ...newHero('Aster', id % 4, (id + 1) % 4, 333),
        level,
        x,
        z: z + 4,
        stable: [0, 1, 2],
        mount,
        riding: true,
      });
      await page.keyboard.down('ArrowRight');
      await page.waitForTimeout(610);
      await page.keyboard.up('ArrowRight');
      await capture('zone-' + id);
      await page.keyboard.press('Escape');
      await page.getByText('Return to Main Menu', { exact: true }).click();
      await page.waitForSelector('#heroes');
    }
    return;
  }
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  await load(hero);
  await capture('village');
  if (shot) return;
  // Three windows over the running world.
  for (const key of ['c', 'b', 'l']) await page.keyboard.press(key);
  await capture('windows');
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
  const hour = async (name) => {
    await page.keyboard.press('Escape');
    await click('Settings');
    await page.getByRole('tab', { name: 'Screen', exact: true }).click();
    await click(name);
    await page.keyboard.press('Escape');
  };
  await hour('Night');
  await capture('evening');
  await hour('Day');
  await page.keyboard.press('m');
  await click('Find nearest flight trainer');
  await page.locator('.flights button').filter({ hasText: 'Ochre Mill' }).click();
  await page.waitForFunction(() => document.querySelector('#guidance').textContent.startsWith('Flying'));
  await sample('flight', 3900);
  await page.screenshot({ path: join(tmpdir(), 'ember-flight.png') });
  await page.waitForFunction(() => !document.querySelector('#guidance').textContent.startsWith('Flying'));
  await page.keyboard.press('Escape');
  await page.getByText('Return to Main Menu', { exact: true }).click();
  await page.waitForSelector('#heroes');
  await load({ ...newHero('Aster', 0, 0, 333), level: 6, x: 180, z: -42 });
  await capture('grove');
  // With a wolf at his heels the first Escape only lets go of the target.
  while (!(await page.locator('#panel').isVisible())) await page.keyboard.press('Escape');
  await page.getByText('Return to Main Menu', { exact: true }).click();
  await page.waitForSelector('#heroes');
  // Within reach of the enemy nearest to the grove.
  const { createWorld, dist } = await import('../embervale/realm.js');
  const [foe] = createWorld(333)
    .entities.filter((e) => e.kind === 'enemy' && e.rank === 'normal')
    .sort((a, b) => dist(a, { x: 180, z: -42 }) - dist(b, { x: 180, z: -42 }));
  await load({ ...newHero('Aster', 0, 0, 333), level: 6, x: foe.x, z: foe.z + 2 });
  await page.keyboard.press('Tab');
  await page.keyboard.press('1');
  await page.waitForFunction(
    () =>
      Array.from(document.querySelectorAll('#tags .damage.hit')).some((tag) =>
        tag.textContent.startsWith('−'),
      ),
    null,
    { timeout: 12000 },
  );
  await page.screenshot({ path: join(tmpdir(), 'ember-combat.png') });
  await sample('combat', 3000);
  await page.keyboard.down('ArrowRight');
  await sample('camera orbit', 3000);
  await page.keyboard.up('ArrowRight');
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
