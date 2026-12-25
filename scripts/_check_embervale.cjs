// Run with Playwright and Chrome. BASE_URL points at a Jekyll development server.
//   node scripts/_check_embervale.cjs                      every section, one after another
//   node scripts/_check_embervale.cjs --quests --saves     only these, so several can run side by side
//   node scripts/_check_embervale.cjs --list               the names of the sections
//   node scripts/_check_embervale.cjs --offline            the packed single file
const { chromium } = require('playwright');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { readFileSync } = require('node:fs');
const { gunzipSync } = require('node:zlib');
const assert = require('node:assert/strict');
const offline = process.argv.includes('--offline');
const url = offline
  ? require('node:url').pathToFileURL(join(tmpdir(), 'Embervale.html')).href
  : (process.env.BASE_URL || 'http://127.0.0.1:4012') + '/embervale/';
const SEED = 333;
const windows = [
  'Character',
  'Bag',
  'Spells',
  'Talents',
  'Quests',
  'Crafting',
  'Party',
  'World map',
  'Game menu',
  'Controls',
];
const keys = { Character: 'c', Bag: 'b', Spells: 'k', Talents: 'n', Quests: 'l', Crafting: 'j', Party: 'o' };
Object.assign(keys, { 'World map': 'm', 'Game menu': 'Escape', Controls: '?' });
const errors = [];
let browser, page, realm, newHero, abilities;
const watch = (p) => {
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  p.setDefaultTimeout(25000);
};
async function freshPage(options = {}) {
  // Autosaves on pagehide/visibilitychange belong to the old, isolated storage context.
  if (page) await page.context().close();
  const context = await browser.newContext({
    offline,
    viewport: { width: 1280, height: 800 },
    ...options,
  });
  page = await context.newPage();
  watch(page);
  await page.addInitScript(() => {
    // Watch the three independent audio buses, and the echoes of two of them, without changing what is heard.
    window.meters = [];
    window.echoes = [];
    const rings = new WeakSet();
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (node, ...args) {
      if (this instanceof ConvolverNode) rings.add(node);
      if (this instanceof GainNode && node instanceof DynamicsCompressorNode) {
        const meter = this.context.createAnalyser();
        connect.call(this, meter);
        const samples = new Float32Array(meter.fftSize),
          record = { bus: this, peak: 0, now: 0 };
        (rings.has(this) ? window.echoes : window.meters).push(record);
        setInterval(() => {
          meter.getFloatTimeDomainData(samples);
          record.now = Math.max(...samples);
          record.peak = Math.max(record.peak, record.now);
        }, 25);
      }
      return connect.call(this, node, ...args);
    };
    // Count graphics memory that has been claimed and not given back.
    window.held = new Map();
    window.textures = () => [...held.values()].filter((gl) => !gl.isContextLost()).length;
    const gl = WebGL2RenderingContext.prototype,
      { createTexture, deleteTexture } = gl;
    gl.createTexture = function () {
      const t = createTexture.call(this);
      window.held.set(t, this);
      return t;
    };
    gl.deleteTexture = function (t) {
      window.held.delete(t);
      return deleteTexture.call(this, t);
    };
  });
  await page.goto(url);
  await page.waitForSelector('#races button');
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  assert(await page.locator('#roster').isHidden());
  assert(await page.locator('#panel').isHidden());
}
const shot = async (id) => {
  await page.waitForTimeout(350);
  await page.screenshot({ path: join(tmpdir(), 'ember-' + id + '.png') });
  console.log('Captured', id);
};
const key = (k) => page.keyboard.press(k);
const button = (name) => page.getByRole('button', { name, exact: true }).first();
const click = (name) => button(name).click();
const option = (words) => page.locator('.option').filter({ hasText: words }).click();
const tab = (name) => page.getByRole('tab', { name, exact: true }).click();
// Windows lie docked over the world and several can be open. A page over the paused game is the dialog #panel.
const win = (name) => page.locator('.window[data-name="' + name + '"]');
const title = (s) =>
  page.waitForFunction(
    (s) =>
      document.querySelector('#panel[open] h2')?.textContent === s ||
      [...document.querySelectorAll('#desk .window')].some(
        (w) => w.dataset.name === s || w.querySelector('h2').textContent === s,
      ),
    s,
  );
const opened = () =>
  page.evaluate(
    () => document.querySelectorAll('#desk .window').length + document.querySelector('#panel').open,
  );
const close = async () => {
  const before = await opened(),
    dialog = await page.locator('#panel[open]').count();
  await page
    .locator(dialog ? '#panel .shut' : '#desk .window .shut')
    .last()
    .click();
  assert.equal(await opened(), before - 1);
};
const closeAll = async () => {
  while (await opened()) await close();
};
const says = (sel, words, timeout = 25000) =>
  page.waitForFunction(
    ([sel, words]) => document.querySelector(sel).textContent.includes(words),
    [sel, words],
    { timeout },
  );
// What a part of the game is called, on the server and in the packed file.
const part = (name) => (offline ? 'embervale/' : './') + name + '.js';
const send = async (line) => {
  await key('/');
  assert.equal(await page.inputValue('#speech'), '/');
  await page.keyboard.type(line);
  await key('Enter');
};
const file = (data, name = 'journey.json') => ({
  name,
  mimeType: 'application/json',
  buffer: Buffer.from(typeof data === 'string' ? data : JSON.stringify(data)),
});
// Give the page a file the way a player does: through the window of the heroes, from the menu or in play.
const upload = async (data) => {
  if (await page.locator('#creator').isVisible()) await page.click('.import');
  else {
    if ((await page.locator('#panel h2').textContent()) !== 'Game menu' || !(await opened())) await key('Escape');
    await click('Heroes & Save File');
  }
  await title('Your Heroes');
  const [choice] = await Promise.all([page.waitForEvent('filechooser'), click('Upload a file')]);
  await choice.setFiles(data);
};
const importHero = async (hero) => {
  await upload(file(hero));
  await title('A Look Inside');
  await page.locator('#panel .primary').click();
  await title('Welcome Back');
  await click('Play as ' + hero.name);
};
// Start a journey from a prepared hero, through the same import that players use.
const begin = async (state = {}, options, before = () => {}) => {
  await freshPage(options);
  await before();
  const hero = { ...newHero('Syl', state.race ?? 0, state.job ?? 0, SEED), ...state };
  const s = realm.stats(hero);
  hero.hp = state.hp ?? s.health;
  hero.mana = state.mana ?? (hero.job === 0 ? 0 : s.mana);
  await importHero(hero);
  await page.waitForSelector('#play:not([hidden])');
  await page.waitForTimeout(400);
  return hero;
};
// The hero as saved on this device. Hiding the page always saves first.
const heroesOf = (tab) =>
  tab.evaluate(async () => {
    const packed = document.querySelector('script[type=importmap]');
    return (await import(packed ? 'embervale/heroes.js' : './heroes.js')).roster();
  });
const saved = async () => {
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
  return (await heroesOf(page))[0];
};
// The heroes in the file that the player gets, as the file has them.
const exported = async () => {
  await click('Heroes & Save File');
  await title('Your Heroes');
  const saving = page.waitForEvent('download');
  await click('Download all in one file');
  const { gz, plain } = JSON.parse(readFileSync(await (await saving).path(), 'utf8'));
  return (plain ?? JSON.parse(gunzipSync(Buffer.from(gz, 'base64')))).heroes;
};
const mark = (name) => page.locator('#tags .npc').filter({ hasText: name }).locator('strong');
const beside = (test, world, gap = 1.5) => {
  const e = world.entities.find(test);
  return { x: e.x, z: e.z + gap };
};
// Every open window has to stay on the screen, without sideways scrolling.
const fits = async (name) => {
  const faults = await page.evaluate(() => {
    return [...document.querySelectorAll('#desk .window, #panel[open]')].flatMap((w) => {
      const r = w.getBoundingClientRect(),
        c = w.querySelector('.content');
      return [
        r.left < 0 && 'left',
        r.top < 0 && 'top',
        r.right > innerWidth + 1 && 'right',
        r.bottom > innerHeight + 1 && 'bottom',
        c.scrollWidth > c.clientWidth + 1 && 'scrolls sideways',
      ].filter(Boolean);
    });
  });
  const { width, height } = page.viewportSize();
  assert.deepEqual(faults, [], name + ' at ' + width + 'x' + height);
};

const sections = {
  async creator() {
    await freshPage();
    if (!offline) {
      const scene = await page.evaluate(async () => {
        const { openGallery } = await import('./gallery.js'),
          { scenery } = await import('./terrain.js'),
          { atmosphere } = await import('./atmosphere.js'),
          { landscape, zones } = await import('./realm.js'),
          { Realm } = await import('./simulation.js'),
          { newHero } = await import('./save.js'),
          T = await import('./lib/three.module.min.js');
        await openGallery();
        function plant(seed) {
          const scene = new T.Scene(),
            air = atmosphere(scene),
            rows = [];
          scenery(scene, seed, landscape(seed));
          scene.traverse((o) => o.isInstancedMesh && rows.push(o.instanceMatrix.array.slice()));
          return { scene, air, rows };
        }
        const cold = plant(1234).rows,
          { rows: warm, scene, air } = plant(1234);
        const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
        const game = new Realm(newHero('Light', 0, 0, 1234), {});
        // Settle the same clock and sky that the game uses (view.js), then read the light.
        function sample({ x, z }, hour, start) {
          Object.assign(game.p, { x, z, hour });
          game.time = start;
          for (let i = 0; i < 40; i++) {
            game.time += 0.5;
            air.lighting(new T.Vector3(x, 0, z), 0, game);
          }
          return air.sky.material.uniforms.night.value;
        }
        const fog = zones.map((z, i) => {
          sample(z, 9, i * 30);
          return scene.fog.color.getHex();
        });
        return {
          rows: cold.length,
          identical: cold.length === warm.length && cold.every((a, i) => same(a, warm[i])),
          regions: new Set(fog).size,
          day: sample(zones[0], 12, 200),
          night: sample(zones[0], 23, 300),
        };
      });
      assert(scene.rows > 0 && scene.identical, 'Prop caching changed seeded instance positions');
      assert.equal(scene.regions, 6);
      assert(scene.day < 0.05 && scene.night > 0.95, 'Day and night: ' + scene.day + ', ' + scene.night);
      console.log('Seeded scenery, six regional fogs, day and night passed');
    }
    await shot('creator');
    await page.getByText('Wood Elf', { exact: true }).click();
    await page.getByText('Hunter', { exact: true }).click();
    await page.setViewportSize({ width: 390, height: 844 });
    await shot('portrait');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.fill('#name', '1');
    await page.evaluate(() => document.querySelector('#start').dispatchEvent(new Event('submit')));
    await says('#notice', '2–16 letters');
    await page.click('#random');
    assert.match(await page.inputValue('#name'), /^\p{L}{2,16}$/u);
    console.log('Character creation passed');

    // Man or woman. Each race was painted as one of the two, and the other is drawn from the model.
    await freshPage();
    const chosen = () => page.locator('#sexes button[aria-pressed=true]').textContent();
    const drawn = (sel) => page.waitForSelector(sel + '[style*="data:image"]');
    assert.equal(await chosen(), 'Man');
    await page.getByText('Wood Elf', { exact: true }).click();
    assert.equal(await chosen(), 'Woman', 'A race begins as the person in its painting');
    await page.getByText('Human', { exact: true }).click();
    assert.equal(await chosen(), 'Man');
    assert.equal(await page.locator('#figure.drawn, .portrait.drawn').count(), 0);
    await page.locator('#classes button').last().focus();
    await key('Tab');
    await key('Tab');
    await key('Enter');
    assert.equal(await chosen(), 'Woman', 'The choice is not next for the keyboard');
    await page.waitForSelector('#figure.drawn');
    for (const n of [1, 3, 4]) await drawn('#races button:nth-child(' + n + ') .portrait');
    assert.equal(await page.locator('#races .portrait.drawn').count(), 3, 'The elf is painted as a woman');
    await page.waitForTimeout(300);
    const solid = await page.evaluate(() => {
      const c = document.querySelector('#figure canvas');
      const { data } = c.getContext('2d').getImageData(0, 0, c.width, c.height);
      return data.filter((x, i) => i % 4 === 3 && x > 200).length / (c.width * c.height);
    });
    assert(solid > 0.08 && solid < 0.6, 'Nobody stands on the stage: ' + solid);
    await shot('woman');
    // The choice stays from race to race, and is remembered in the world, in the save and in the list.
    await page.getByText('Orc', { exact: true }).click();
    assert.equal(await chosen(), 'Woman');
    await page.getByText('Human', { exact: true }).click();
    await page.fill('#name', 'Maren');
    await page.click('#enter');
    await page.waitForSelector('#play:not([hidden])');
    await drawn('#portrait');
    assert.equal((await saved()).woman, true);
    await key('Escape');
    await click('Return to Main Menu');
    await drawn('#heroes .portrait');
    await page.waitForSelector('#figure.drawn');
    for (const size of [
      { width: 390, height: 844 },
      { width: 844, height: 390 },
    ]) {
      await page.setViewportSize(size);
      await page.click('#create');
      for (const b of await page.locator('#sexes button').all()) {
        const r = await b.boundingBox();
        assert(r.x >= 0 && r.x + r.width <= size.width && r.y + r.height <= size.height && r.height >= 30);
        await b.click();
      }
      await page.click('#roster');
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    console.log('Man or woman, on the stage, in the world and in the list, passed');
  },

  async chat() {
    await freshPage();
    await page.getByText('Wood Elf', { exact: true }).click();
    await page.getByText('Hunter', { exact: true }).click();
    await page.fill('#name', 'Myra');
    await page.click('#enter');
    await page.waitForSelector('#play:not([hidden])');
    await page.waitForTimeout(1200);
    // The pointer still rests where the button was, which now lies over the action bar.
    assert.equal(await page.locator('.tip').count(), 0, 'A tooltip opened without a pointer move');
    await page.hover('[data-id=potion]');
    await says('.tip', 'Health Potion');
    await page.mouse.move(640, 300);
    assert.equal(await page.locator('.tip').count(), 0);
    // Where nobody walks or calls nearby there may be no effect to hear for a long while, so the hero makes one.
    await key(' ');
    await page
      .waitForFunction(() => meters.length === 3 && meters.every((m) => m.peak > 0.001))
      .catch(async (e) => {
        // Say which of music, effects and surroundings was silent, and whether the sound card was awake at all.
        const heard = await page.evaluate(() => meters.map((m) => [m.peak, m.bus.context.state, m.bus.context.currentTime]));
        throw new Error('Silent: ' + JSON.stringify(heard) + ' ' + e.message);
      });
    await send('help');
    assert.match(await page.textContent('#stream'), /roll/);
    await send('w Mara hello');
    assert.match(await page.textContent('#stream'), /From Mara/);
    await key('Enter');
    await page.keyboard.type('hello <b>world</b>');
    await key('Enter');
    assert.equal(await page.locator('#stream b').count(), 0);
    assert.match(await page.textContent('#stream'), /Well met, Myra/);
    await send('map');
    await title('World map');
    await close();
    await send('clear');
    await send('wave');
    await send('roll 20');
    await page.waitForFunction(() => document.querySelector('#stream .traveler'), null, { timeout: 20000 });
    await shot('chat');
    console.log('Tooltips, music, slash commands, speech, whispers and simulated travelers passed');
  },

  async quests() {
    const hero = await begin();
    assert.equal(await mark('Mara').textContent(), '!');
    await says('#tracker', 'has work for you');
    await key('f');
    await click('Accept Quest');
    await closeAll();
    await says('#tracker', '0/3');
    await key('l');
    await title('Quests');
    await click('Go');
    await says('#tracker', '1/3', 30000);
    // Nothing is looted until the fight is over.
    await says('#interact', 'Loot', 30000);
    const purse = (await saved()).coin;
    await key('f');
    await page.waitForSelector('#loot:not([hidden])');
    await shot('loot');
    await key('f');
    assert(await page.locator('#loot').isHidden());
    assert((await saved()).coin > purse, 'Loot was not collected');
    console.log('Quest offer, tracker, combat and the loot window passed');

    const world = realm.createWorld(SEED),
      done = structuredClone(hero);
    done.quests[0] = world.jobs[0].need;
    await begin(done);
    assert.equal(await mark('Mara').textContent(), '?');
    await says('#tracker', 'Return to Mara');
    await key('f');
    if (await page.locator('.option.ready').count()) await page.click('.option.ready');
    const second = page.locator('button.prize').nth(1),
      gift = await second.textContent();
    await second.click();
    assert.equal(await page.locator('button.prize').nth(1).getAttribute('aria-pressed'), 'true');
    await shot('reward');
    await click('Complete Quest');
    const after = await saved();
    assert.equal(after.quests[0], -2);
    assert.equal(after.version, 3);
    assert.equal(after.bag.length, hero.bag.length + 1);
    assert(after.coin > hero.coin);
    await closeAll();
    // What was earned stands in the chat by its name, and a click opens its card.
    const link = page.locator('#stream .link').last();
    assert.equal(await link.textContent(), '[' + gift + ']');
    await link.click();
    assert((await page.textContent('.tip')).includes(gift));
    await key('Escape');
    await closeAll();
    await page.waitForSelector('.fanfare.quest');
    await key('b');
    await title('Bag');
    assert.equal(await page.getByRole('button', { name: gift, exact: true }).count(), 1);
    console.log('Ready marks, reward choice and the celebration passed');
  },

  async windows() {
    const world = realm.createWorld(SEED);
    const town = (role) => beside((e) => e.role === role && e.zone === 0, world);
    const rich = newHero('Syl', 0, 0, SEED);
    for (const k in rich.mats) rich.mats[k] = 20;
    Object.assign(rich, { level: 9, coin: 900, ...town('Blacksmith') });
    await begin(rich);
    // Short of rage, the pictures on the bar must still be readable.
    const dim = await page
      .locator('#actions .dry .art')
      .first()
      .evaluate((el) => getComputedStyle(el).filter);
    assert(Number(dim.match(/brightness\(([\d.]+)\)/)?.[1] ?? 1) > 0.7, 'Ability art is too dark: ' + dim);
    for (const [name, k] of Object.entries(keys)) {
      await key(k);
      await title(name);
      assert.equal(await opened(), 1, name);
      await key(k);
      assert.equal(await opened(), 0, 'The key of ' + name + ' closes it again');
    }
    await key('c');
    await title('Character');
    await key('b');
    await title('Bag');
    assert.equal(await opened(), 2, 'The bag and the character lie side by side');
    await win('Bag').locator('.grid .slot').first().click();
    assert.equal((await saved()).worn[0].s, 0, 'Clicking a helmet should wear it');
    // The open doll wears it as well, within a second.
    await win('Character').locator('.slot:not(.bare)').nth(1).waitFor({ timeout: 1000 });
    await closeAll();
    await key('n');
    await title('Talents');
    await page.locator('.talent.open').first().click();
    assert.equal(Object.values((await saved()).talents)[0], 1);
    await page.getByRole('button', { name: /Forget all/ }).click();
    assert.deepEqual((await saved()).talents, {});
    await key('j');
    await title('Crafting');
    await page.getByRole('tab', { name: 'Smithing' }).click();
    const bag = (await saved()).bag.length;
    await page.locator('.recipe button:enabled').first().click();
    await says('#notice', 'is finished');
    const made = await saved();
    assert.equal(made.bag.length, bag + 1);
    assert.equal(made.tally.crafted, 1);
    assert.equal(made.skill.smithing, 1);
    await closeAll();
    console.log('Window keys, equipment, talents and crafting passed');

    const settings = async (page) => {
      await key('Escape');
      await click('Settings');
      await title('Settings');
      await tab(page);
    };
    await settings('Screen');
    await click('Night');
    assert.equal(await page.evaluate(() => localStorage.getItem('embervale.time')), 'night');
    await close();
    await page.waitForSelector('#clock.night', { state: 'attached' });
    await page.waitForTimeout(2500);
    await shot('moonrise');
    await settings('Screen');
    await click('Day');
    await tab('Sound');
    for (const name of ['Music', 'Effects', 'Ambience']) {
      await page.getByRole('slider', { name }).press('Home');
      assert.equal(await page.evaluate((k) => localStorage.getItem('embervale.volume.' + k), name), '0');
    }
    await page.waitForFunction(() => meters.every((m) => m.bus.gain.value < 0.001));
    await page.waitForFunction(() => [...meters, ...echoes].every((m) => m.now < 0.001));
    console.log('Time of day and independent volume controls passed');

    await begin({ ...made, ...town('Quartermaster') });
    await key('f');
    await option('Browse your goods');
    await page.locator('.ware').first().click();
    let now = await saved();
    assert.equal(now.potions, made.potions + 1);
    assert.equal(now.coin, made.coin - 5);
    // The bag opened beside the shop, and a click in it sells.
    await title('Bag');
    const first = win('Bag').locator('.grid .slot').first(),
      piece = await first.getAttribute('aria-label');
    await first.click();
    assert.equal((await saved()).bag.length, made.bag.length - 1);
    const purse = (await saved()).coin;
    assert(purse > now.coin);
    await tab('Buy back');
    await page.locator('.ware').first().click();
    now = await saved();
    assert.equal(now.bag.length, made.bag.length);
    assert(now.coin < purse);
    // The same thing comes back, within a second.
    await win('Bag').getByRole('button', { name: piece, exact: true }).first().waitFor({ timeout: 1000 });
    await closeAll();
    console.log('Buying, selling and buying back passed');

    for (const [width, height] of [
      [1280, 800],
      [1440, 900],
      [390, 844],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      for (const name of windows) {
        await key(keys[name]);
        await title(name);
        await fits(name);
        await close();
      }
    }
    console.log('Every window fits four screen sizes');
  },

  async guide() {
    // The map leads to a quest and back to whoever waits for it, on a large screen and on a phone.
    const { jobs } = realm.createWorld(SEED),
      quests = jobs.map(() => -1),
      done = jobs[1],
      hunt = jobs[0];
    Object.assign(quests, { [hunt.id]: 0, [done.id]: done.need, [jobs[3].id]: 0 });
    const state = { level: 6, x: 60, z: 30, quests, follow: { quest: hunt.id, hidden: [] } };
    for (const options of [{}, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]) {
      await begin(state, options);
      const sign = page.locator('.waymark'),
        entry = (q) => page.locator('.entry').filter({ has: page.locator('.name', { hasText: q.name }) }),
        ask = (name) => page.locator('.entry .deeds').getByRole('button', { name, exact: true }).click(),
        following = async () => (await saved()).follow;
      await sign.waitFor();
      assert.match(await sign.textContent(), /^\d+ m$/);
      const open = () => (options.hasTouch ? page.locator('#mapButton').tap() : key('m'));
      await open();
      await title('World map');
      assert.equal(await page.locator('.entries .entry').count(), 3);
      assert.equal(await entry(hunt).locator('.pin').getAttribute('aria-pressed'), 'true');
      // A press on a number in the map follows that quest: here the one that is done.
      // 540 by 360 metres of land from its corner at -90, -270; the sign of a finished quest hangs a little higher.
      const box = await page.locator('#atlas').boundingBox(),
        x = box.x + ((done.receiver.x + 90) / 540) * box.width,
        y = box.y + ((done.receiver.z + 270) / 360 - 30 / 1080) * box.height;
      await (options.hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y));
      assert.equal((await following()).quest, done.id);
      const [far] = /\d+(?= m)/.exec(await page.locator('.entry .far b').textContent());
      assert(Math.abs(far - realm.dist(state, done.receiver)) < 12, 'The list says how far it is');
      await shot(options.hasTouch ? 'guide-map-phone' : 'guide-map');
      const outside = () =>
        page.evaluate(() => {
          const { left, right } = document.querySelector('.ledger').getBoundingClientRect(),
            out = (r) => r.width && (r.left < left - 1 || r.right > right + 1);
          return [...document.querySelectorAll('.ledger *')]
            .filter((el) => out(el.getBoundingClientRect()))
            .map((el) => el.className || el.tagName);
        });
      assert.deepEqual(await outside(), [], 'Something sticks out of the list');
      // Off the screen, but not given up.
      await ask('Untrack');
      assert.deepEqual(await following(), { quest: -1, hidden: [done.id] });
      // On a phone the world, and with it the list on the screen, waits behind the map.
      if (!options.hasTouch)
        await page.waitForFunction(
          (name) => !document.querySelector('#tracker').textContent.includes(name),
          done.name,
          { timeout: 3000 },
        );
      await ask('Follow');
      assert.deepEqual(await following(), { quest: done.id, hidden: [] });
      // Giving up is asked about first.
      await entry(jobs[3]).locator('.name').click();
      await ask('Abandon');
      await ask('Keep it');
      assert.equal((await saved()).quests[jobs[3].id], 0);
      if (!options.hasTouch) {
        // By keyboard the same place asks and lets go again, and a closed window takes its question along.
        const held = () => page.evaluate(() => document.activeElement.textContent);
        await page.locator('.entry .deeds').getByRole('button', { name: 'Abandon', exact: true }).focus();
        await key('Enter');
        assert.equal(await held(), 'Keep it');
        await key('Enter');
        assert.equal(await held(), 'Abandon');
        await key('Enter');
        await closeAll();
        await open();
        assert(!(await page.locator('.entries').textContent()).includes('Give up'));
        // What is open can be closed, and stays closed.
        const row = entry(done).locator('.name');
        assert.equal(await row.getAttribute('aria-expanded'), 'true');
        await row.click();
        assert.equal(await page.locator('.entry .deeds').count(), 0);
        await entry(jobs[3]).locator('.name').click();
      }
      await ask('Abandon');
      await ask('Give it up');
      assert.equal((await saved()).quests[jobs[3].id], -1);
      assert.equal(await page.locator('.entries .entry').count(), 2);
      // The switch hides the sign and nothing else.
      await page.locator('.switch input').click();
      // The switch does not hold on to the keys.
      if (options.hasTouch) await closeAll();
      else await key('m');
      assert.equal(await opened(), 0);
      await page.waitForTimeout(300);
      assert(await sign.isHidden());
      await says('#tracker', done.name);
      await open();
      await page.locator('.switch input').click();
      await closeAll();
      await sign.waitFor();
      assert.match(await sign.textContent(), /^\?\d+ m$/);
      await shot(options.hasTouch ? 'guide-phone' : 'guide');
      // Whichever way the hero looks, the sign stays on the page and off everything that is written there.
      if (!options.hasTouch) await page.locator('#view').click({ position: { x: 640, y: 300 }, button: 'right' });
      await page.keyboard.down('a');
      for (let n = 0; n < 18; n++) {
        await page.waitForTimeout(220);
        const lost = await page.evaluate(() => {
          const el = document.querySelector('.waymark');
          if (el.hidden) return 'nothing: it is gone';
          const r = el.getBoundingClientRect(),
            over = ['#tracker', '#mapButton', '#mapTrack', '#mapIn', '#unit', '#chat', '#stick', '#interact', '#jump'].filter((sel) => {
              const b = document.querySelector(sel).getBoundingClientRect();
              return r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top;
            });
          const { right, bottom } = document.querySelector('.waymark small').getBoundingClientRect();
          if (right > innerWidth || bottom > innerHeight) return 'the page';
          return r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight ? 'the page' : over.join();
        });
        assert.equal(lost, '', 'The sign lies over ' + lost);
      }
      await page.keyboard.up('a');
      if (options.hasTouch) {
        // Held sideways, and on an upright tablet, the map keeps its shape and its numbers can be pressed.
        for (const [width, height, least] of [[667, 375, 330], [768, 1024, 480]]) {
          await page.setViewportSize({ width, height });
          await page.evaluate(() => (document.activeElement?.blur(), window.scrollTo(0, 0)));
          await open();
          await entry(hunt).locator('.pin').tap();
          const box = await page.locator('#atlas').boundingBox();
          assert(Math.abs(box.width / box.height - 1.5) < 0.03, 'The map is squashed at ' + width);
          assert(box.width >= least, 'The map is ' + Math.round(box.width) + ' wide at ' + width);
          assert.deepEqual(await outside(), [], 'Something sticks out of the list at ' + width);
          await page.locator('#atlas').scrollIntoViewIfNeeded();
          const at = await page.locator('#atlas').boundingBox();
          await page.touchscreen.tap(
            at.x + ((done.receiver.x + 90) / 540) * at.width,
            at.y + ((done.receiver.z + 270) / 360 - 30 / 1080) * at.height,
          );
          assert.equal((await following()).quest, done.id, 'A press on a number missed at ' + width);
          await shot('guide-map-' + width);
          await closeAll();
        }
        continue;
      }
      await key('y');
      await sign.waitFor({ state: 'hidden' });
      await key('y');
      await sign.waitFor();
      // Home, and paid: the way goes on to the next quest.
      await page.locator('#tracker .goal.led .name').click();
      // He speaks to them as soon as he is there.
      await page.waitForSelector('#desk .window[data-name=npc]', { timeout: 40000 });
      if (await page.locator('.option.ready').count()) await page.click('.option.ready');
      await click('Complete Quest');
      assert.equal((await following()).quest, hunt.id);
    }
    console.log('Following a quest on the map, untracking, giving up, the switch and the way home passed');
  },

  async saves() {
    await freshPage();
    const projects = offline ? 'https://traviswingo.com/projects/' : new URL('../projects/', url).href;
    const enter = async (name) => {
      await page.fill('#name', name);
      await page.click('#enter');
      await page.waitForSelector('#play:not([hidden])');
      await says('#info b', name);
      await page.waitForTimeout(600);
    };
    const leave = async () => {
      await key('Escape');
      await click('Return to Main Menu');
      await page.waitForSelector('#heroes:not([hidden])');
      assert(await page.locator('#play').isHidden());
      return page.evaluate(() => textures());
    };
    await enter('Myra');
    // The world of a new hero is his own. A flower may grow nearer to him than Mara stands.
    for (let i = 0; i < 6 && !(await button('Accept Quest').isVisible()); i++) {
      await key('f');
      await page.waitForTimeout(900);
    }
    await click('Accept Quest');
    await closeAll();
    await key('Escape');
    for (const link of ['#creator nav a', '#panel a'])
      assert.equal(await page.locator(link).evaluate((a) => a.href), projects);
    const [data] = await exported();
    assert.equal(data.name, 'Myra');
    assert.equal(data.version, 3);
    assert.equal(data.quests[0], 0);
    await close();
    const first = await leave();
    await page.click('#create');
    await page.getByText('Dwarf', { exact: true }).click();
    await page.getByText('Cleric', { exact: true }).click();
    await enter('Torin');
    assert(!(await page.textContent('#tracker')).includes('0/3'), 'Quests leaked between heroes');
    const second = await leave();
    assert(first < 5 && second < 5, 'Textures held after leaving: ' + first + ', then ' + second);
    await page.reload();
    await page.waitForSelector('#heroes:not([hidden])');
    assert.equal(await page.locator('#heroes > div button').count(), 2);
    await page.locator('#heroes button').filter({ hasText: 'Myra' }).click();
    await shot('roster');
    await page.setViewportSize({ width: 390, height: 844 });
    await shot('roster-phone');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.click('#enter');
    await says('#info b', 'Myra');
    await says('#tracker', '0/3');
    assert.equal(await page.locator('#actions button').count(), abilities.spellbook[0].length + 5);
    console.log('Independent heroes survived switching and reload, and their textures were released');

    // Neither store takes anything any more. It is said, and he can still be put into a file.
    await page.evaluate(() => {
      window.writers = [Storage.prototype.setItem, IDBObjectStore.prototype.put, IDBObjectStore.prototype.add];
      const full = () => {
        throw new DOMException('Storage full', 'QuotaExceededError');
      };
      Storage.prototype.setItem = IDBObjectStore.prototype.put = IDBObjectStore.prototype.add = full;
    });
    // Make a real change that lives only in this window.
    await key('h');
    await page.waitForTimeout(3200);
    await title('This browser is full');
    await click('Play on');
    await send('where');
    assert.match(await page.textContent('#stream'), /Hearthvale · 0, 2/);
    await page.click('#pause');
    await click('Return to Main Menu');
    await title('Game menu');
    assert(await page.locator('#play').isVisible());
    assert.match(await page.textContent('#panel .content'), /could not be saved/);
    const rescued = (await exported()).find((h) => h.name === 'Myra');
    assert.equal(rescued.z, 2);
    assert.notEqual(rescued.z, data.z);
    await close();
    // A file cannot come in either, and then nothing changes.
    const incoming = Object.assign(newHero('Linden', 0, 0, 758), { stable: [0] });
    await upload(file(incoming));
    await title('A Look Inside');
    await page.locator('#panel .primary').click();
    await title('No room for them');
    await click('Close');
    assert(await page.locator('#play').isVisible());
    await page.evaluate(() => {
      [Storage.prototype.setItem, IDBObjectStore.prototype.put, IDBObjectStore.prototype.add] = window.writers;
    });
    await importHero(incoming);
    await says('#info b', 'Linden');
    assert.equal((await heroesOf(page)).find((h) => h.name === 'Myra').z, rescued.z);
    console.log('A blocked import kept exportable progress, and a good one switched heroes');

    // Two real tabs share storage. A hero is played in one of them.
    const newer = await page.context().newPage();
    watch(newer);
    await newer.goto(url);
    await newer.click('#enter');
    await newer.locator('#panel[open] h2').filter({ hasText: 'Already playing' }).waitFor();
    await newer.getByRole('button', { name: 'Play here instead' }).click();
    await newer.waitForSelector('#play:not([hidden])');
    await title('Now played elsewhere');
    assert(await page.locator('#play').isHidden());
    await newer.keyboard.press('r');
    await newer.waitForFunction(() => document.querySelector('#guidance').textContent.includes('Riding'));
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
    await newer.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
    assert((await heroesOf(newer))[0].riding);
    await page.close();
    assert((await heroesOf(newer))[0].riding);
    page = newer;
    console.log('One hero, one window: the first saved and stopped, the second went on');

    await freshPage();
    const kept = () =>
      page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('embervale.hero')).length);
    for (const [data, name] of [
      ['{}', 'bad.json'],
      [{ ...newHero('Elder', 0, 0, 5), race: 'troll' }, 'troll.json'],
    ]) {
      await upload(file(data, name));
      if (name === 'bad.json') await title('Not one of ours');
      else {
        await title('A Look Inside');
        assert(await page.locator('#panel .primary').isDisabled());
      }
      await close();
      assert.equal(await kept(), 0);
    }
    // A hero from the first release: four gear slots, eighteen quests, items as plain numbers.
    const old = newHero('Elder', 1, 1, 5);
    for (const k of [
      'talents',
      'mats',
      'goods',
      'skill',
      'tally',
      'feats',
      'rested',
      'seen',
      'hour',
      'woman',
    ])
      delete old[k];
    Object.assign(old, { version: 1, level: 5, worn: [0, 5, null, null], bag: [2, 7] });
    old.quests = [-2, 1, ...Array(16).fill(-1)];
    await importHero(old);
    await page.waitForSelector('#play:not([hidden])');
    const elder = await saved();
    assert.equal(elder.woman, true, 'An elf from before the choice was a woman, and stays one');
    assert.equal(elder.worn.length, 10);
    assert.equal(elder.worn[4].l, 5);
    assert.equal(elder.quests[0], -2);
    assert.deepEqual(elder.bag[0], { s: 2, l: 1, q: 1, a: 0 });
    console.log('Broken files are refused and first release heroes are carried forward');
  },

  async travel() {
    const world = realm.createWorld(SEED);
    await begin({ coin: 40, stable: [0] });
    await key('r');
    await says('#guidance', 'Riding');
    await key('r');
    await key('m');
    await title('World map');
    await shot('map');
    await click('Find nearest flight trainer');
    const pilot = world.entities.find((e) => e.role === 'Flight trainer' && e.zone === 0);
    await title(pilot.name);
    await shot('flights');
    await page.locator('.flights button').filter({ hasText: 'Ochre Mill' }).click();
    await says('#guidance', 'Flying');
    await page.waitForTimeout(3500);
    await shot('flight');
    await page.waitForFunction(
      () =>
        document.querySelector('#region').textContent.includes('Amberwood') &&
        !document.querySelector('#guidance').textContent.includes('Flying'),
      null,
      { timeout: 32000 },
    );
    assert.equal((await saved()).coin, 35);
    await shot('amber');
    await key('h');
    await page.waitForSelector('#casting:not([hidden])');
    await says('#region', 'Hearthvale');
    console.log('Riding, map, flight and the way home passed');
  },

  async wilds() {
    const world = realm.createWorld(SEED);
    const pond = beside((e) => e.role === 'Fishing trainer' && e.zone === 0, world);
    await begin({ race: 1, job: 1, ...pond });
    await key('g');
    await says('#notice', 'Learn fishing');
    await key('f');
    await option('Teach me to fish');
    for (const reel of ['g', 'f']) {
      await key('g');
      await says('#interact', 'Waiting');
      await says('#interact', 'Splash!');
      await key(reel);
      await says('#notice', 'Caught a silverfin');
    }
    const fisherman = await saved();
    assert.equal(fisherman.fish, 2);
    await key('f');
    await says('#desk .content', 'This pond can take you to 25.');
    await says('#desk .content', 'Sell 2 silverfin · 2c');
    console.log('Fishing lessons and two timed catches passed');
    // From the middle of the town the one key for everything picks no fight beyond the walls.
    await begin({ job: 1, level: 3, x: -4, z: -8 });
    assert.doesNotMatch(await page.textContent('#interact'), /Attack/);
    await key('f');
    await says('#notice', 'There is nothing here to use.');
    assert.equal(await page.locator('#target:visible').count(), 0);

    // Look for a realm where the spirit has no neighbours to interrupt the meeting.
    let seed = SEED,
      spirit;
    for (; ; seed++) {
      const { entities } = realm.createWorld(seed);
      spirit = entities.find((e) => e.kind === 'wild' && e.pet >= 2);
      const room = (e) => (e.kind === 'enemy' ? 15 : 6);
      if (!entities.some((e) => e !== spirit && realm.dist(e, spirit) < room(e))) break;
      assert(seed < SEED + 400, 'Every spirit has company');
    }
    await begin({ ...fisherman, seed, x: spirit.x, z: spirit.z, level: 20, hp: undefined, mana: undefined });
    await says('#interact', 'Tame');
    await key('f');
    await says('#notice', 'joins you');
    await key('p');
    await title('Pets');
    await win('Pets').locator('.row').last().getByText('Train', { exact: true }).click();
    await shot('pets');
    const trained = await saved();
    assert.equal(trained.pets[spirit.pet], 2);
    assert.equal(trained.pet, spirit.pet);
    await win('Pets').locator('.row.chosen').getByText('Dismiss', { exact: true }).click();
    assert.equal((await saved()).pet, -1);
    await close();
    await page.waitForFunction(() => !document.querySelector('.member'));
    console.log('Spirit bond, training and dismissing a companion passed');

    const giant = world.entities.find((e) => e.zone === 5 && e.kind === 'enemy');
    await begin({ x: giant.x, z: giant.z, hp: 1 });
    await page.waitForSelector('#play.ghost', { timeout: 20000 });
    await says('#tracker', 'Find your body');
    await page.click('#interact');
    // The way leads past the shrine of the angel. Only close to the body does the button bring it back to life.
    await page.waitForFunction(
      () =>
        parseInt(document.querySelector('#guidance').textContent.split('·')[1]) <= 20 &&
        document.querySelector('#interact').textContent.startsWith('Revive'),
      null,
      { timeout: 30000 },
    );
    await page.click('#interact');
    await page.waitForSelector('#play:not(.ghost)');
    assert.equal((await saved()).corpse, null);
    // The other way: a bargain with the angel, who names her price before anybody agrees.
    const shrine = world.entities.find((e) => e.kind === 'shrine' && e.zone === 0);
    await begin({ level: 8, x: shrine.x, z: shrine.z + 2, corpse: { x: shrine.x, z: shrine.z - 60 } });
    await says('#interact', 'Speak with the angel');
    await key('f');
    await says('#desk .content', 'Return to life here?');
    assert.match(await page.textContent('#desk .content'), /15%[^]*ten minutes/);
    await option('Look for my body');
    assert.equal(await opened(), 0);
    assert.notEqual((await saved()).corpse, null, 'Nobody agreed to anything yet');
    await key('f');
    await option('Return to life');
    await page.waitForSelector('#play:not(.ghost)');
    assert.equal(await page.locator('#debuffs [aria-label=Weariness]').count(), 1);
    const back = await saved();
    assert(back.weary > 590 && back.worn[4].d === 15, 'The price was not paid');
    console.log('Death, the walk to the body and the bargain with the angel passed');
  },

  async dungeon() {
    const world = realm.createWorld(SEED),
      { name, id } = realm.dungeons[0];
    const door = beside((e) => e.kind === 'portal' && e.to === id, world, 2);
    await begin({ level: 9, ...door });
    await key('f');
    await title('Dungeon');
    assert.match(await page.textContent('#desk .content'), /You are alone/);
    await shot('dungeon-door');
    await click('Assemble party');
    await says('#desk .content', 'party of five');
    await click('Enter');
    await says('#region', name);
    assert.equal(await page.locator('.member').count(), 4);
    await page.waitForTimeout(3000);
    await shot('dungeon');
    await key('o');
    await title('Party');
    await click('Dismiss');
    assert.equal(await page.getByText('Dismiss', { exact: true }).count(), 3);
    await key('m');
    await title('World map');
    await click('Leave ' + name);
    await says('#region', 'Amberwood');
    assert.equal(await page.locator('.member').count(), 3);
    await send('leave');
    await page.waitForFunction(() => !document.querySelector('.member'));
    console.log('Party, dungeon entry, dungeon exit and parting ways passed');
  },

  async touch() {
    await freshPage({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });
    await page.tap('#classes button:nth-child(2)');
    await page.fill('#name', 'Eira');
    await page.tap('#enter');
    await page.waitForSelector('#interact:not([hidden])');
    await page.waitForTimeout(3200);
    await shot('touch');
    await page.tap('#speech');
    await page.fill('#speech', '/who');
    await key('Enter');
    assert.match(await page.textContent('#stream'), /Nearby/);
    await page.tap('#interact');
    await page.tap('#desk .primary');
    while (await opened()) await page.locator('#desk .window .shut').tap();
    await page.tap('#mapButton');
    await page.waitForSelector('#atlas');
    await page.tap('#desk .shut');
    await page.tap('#more');
    await page.tap('#tools [aria-label=Bag]');
    await title('Bag');
    await page.tap('#desk .shut');
    const session = await page.context().newCDPSession(page);
    const point = (type, x, y) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] });
    // Hold a button to read about it, without pressing it.
    const b = await page.locator('[data-id=potion]').boundingBox();
    await point('touchStart', b.x + 20, b.y + 20);
    await page.waitForSelector('.tip');
    await point('touchEnd');
    const r = await page.locator('#stick').boundingBox();
    await point('touchStart', r.x + r.width / 2, r.y + r.height / 2);
    await point('touchMove', r.x + r.width, r.y + r.height / 2);
    await page.waitForTimeout(1500);
    await point('touchEnd');
    // Nobody is born with a horse. The button says who lends one.
    await page.tap('[aria-label=Mount]');
    await page.getByText('A stable master lends you a pony.').first().waitFor();
    await page.setViewportSize({ width: 844, height: 390 });
    await shot('landscape');
    // The small screen has no button of its own for the menu. It lies in the drawer with the other doors.
    assert(await page.locator('#pause').isHidden());
    await page.tap('#more');
    await page.tap('#tools [aria-label="Game menu"]');
    await title('Game menu');
    const [moved] = await exported();
    assert(moved.x > 1 && !moved.riding && moved.job === 1 && moved.quests[0] === 0);
    assert.equal(moved.potions, 3);
    // Whoever is grown and has bought one rides.
    await begin({ level: 8, stable: [0] }, { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } });
    await page.tap('[aria-label=Mount]');
    await says('#guidance', 'Riding');
    assert((await saved()).riding);
    console.log('Touch creation, quest, map, drawer, long press, thumbstick and riding passed');
  },

  async motion() {
    await begin({ level: 3, xp: 0 }, { reducedMotion: 'reduce' });
    assert(await page.locator('#glints').isHidden());
    // Give the banner something to celebrate: a full set of clothes earns a feat.
    const dressed = newHero('Syl', 0, 0, SEED);
    dressed.worn = dressed.worn.map((_, s) => ({ s, l: 1, q: 1, a: 0, ...(s === 4 ? { w: 0 } : { j: 0 }) }));
    await begin(dressed, { reducedMotion: 'reduce' });
    await page.waitForSelector('.fanfare', { timeout: 15000 });
    assert.equal(await page.evaluate(() => document.querySelector('.fanfare').getAnimations().length), 0);
    await shot('calm');
    await page.waitForFunction(() => !document.querySelector('.fanfare'));
    await key('c');
    await title('Character');
    console.log('Reduced motion passed');
  },
};

(async () => {
  const tools = {
    begin,
    freshPage,
    part,
    key,
    click,
    tab,
    win,
    title,
    opened,
    close,
    closeAll,
    fits,
    says,
    send,
    saved,
    exported,
    importHero,
    beside,
    shot,
    SEED,
  };
  Object.assign(
    sections,
    require('./_check_screen.cjs')(tools, () => ({ page, realm, newHero })),
    require('./_check_crowd.cjs')(tools, () => ({ page })),
    require('./_check_roads.cjs')(tools, () => ({ page })),
    require('./_check_stories.cjs')(tools, () => ({ page })),
    require('./_check_away.cjs')(tools, () => ({ page })),
    require('./_check_gates.cjs')(tools, () => ({ page })),
    require('./_check_wide.cjs')(tools, () => ({ page })),
  );
  if (process.argv.includes('--list')) return console.log(Object.keys(sections).join('\n'));
  const wanted = Object.keys(sections).filter((name) => process.argv.includes('--' + name));
  const asked = process.argv.slice(2).filter((x) => x !== '--offline');
  assert.equal(asked.length, wanted.length, 'Unknown section. Try --list.');
  realm = await import('../embervale/realm.js');
  abilities = await import('../embervale/abilities.js');
  ({ newHero } = await import('../embervale/save.js'));
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const name of wanted.length ? wanted : Object.keys(sections)) {
      const start = Date.now();
      await sections[name]();
      assert.deepEqual(errors, []);
      console.log('— ' + name + ' passed in ' + Math.round((Date.now() - start) / 1000) + ' s');
    }
  } catch (e) {
    if (page && !page.isClosed()) await page.screenshot({ path: join(tmpdir(), 'ember-failure.png') });
    throw e;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  console.error(errors);
  process.exitCode = 1;
});
