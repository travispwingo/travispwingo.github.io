// Run with Playwright and Chrome. BASE_URL points at a Jekyll development server.
//   node scripts/_check_embervale.cjs                      every section, one after another
//   node scripts/_check_embervale.cjs --quests --saves     only these, so several can run side by side
//   node scripts/_check_embervale.cjs --list               the names of the sections
//   node scripts/_check_embervale.cjs --offline            the packed single file
const { chromium } = require('playwright');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { readFileSync } = require('node:fs');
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
    // Watch the two independent audio buses, and the echo they share, without changing what is heard.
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
const title = (s) =>
  page.waitForFunction((s) => document.querySelector('#panel[open] h2')?.textContent === s, s);
const close = () => click('Close');
const says = (sel, words, timeout = 25000) =>
  page.waitForFunction(
    ([sel, words]) => document.querySelector(sel).textContent.includes(words),
    [sel, words],
    { timeout },
  );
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
const importHero = async (hero) => {
  await page.setInputFiles('#file', file(hero));
  await title('Import save');
  await click('Continue as ' + hero.name);
};
// Start a journey from a prepared hero, through the same import that players use.
const begin = async (state = {}, options) => {
  await freshPage(options);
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
const saved = () =>
  page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pagehide'));
    return JSON.parse(localStorage.getItem('embervale.heroes.1'))[0];
  });
const exported = async () => {
  const saving = page.waitForEvent('download');
  await click('Export Save File');
  const text = readFileSync(await (await saving).path(), 'utf8');
  return JSON.parse(text);
};
const mark = (name) => page.locator('#tags .npc').filter({ hasText: name }).locator('strong');
const beside = (test, world, gap = 1.5) => {
  const e = world.entities.find(test);
  return { x: e.x, z: e.z + gap };
};
// Every open window has to stay on the screen, without sideways scrolling.
const fits = async (name) => {
  const faults = await page.evaluate(() => {
    const r = document.querySelector('#panel').getBoundingClientRect(),
      c = document.querySelector('#content');
    return [
      r.left < 0 && 'left',
      r.top < 0 && 'top',
      r.right > innerWidth + 1 && 'right',
      r.bottom > innerHeight + 1 && 'bottom',
      c.scrollWidth > c.clientWidth + 1 && 'scrolls sideways',
    ].filter(Boolean);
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
          { landscape, zones } = await import('./realm.js'),
          { Realm } = await import('./simulation.js'),
          { newHero } = await import('./save.js'),
          T = await import('./lib/three.module.min.js');
        await openGallery();
        function plant(seed) {
          const scene = new T.Scene(),
            update = scenery(scene, seed, landscape(seed)),
            rows = [];
          scene.traverse((o) => o.isInstancedMesh && rows.push(o.instanceMatrix.array.slice()));
          return { scene, update, rows };
        }
        const cold = plant(1234).rows,
          { rows: warm, scene, update } = plant(1234);
        const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
        const game = new Realm(newHero('Light', 0, 0, 1234), {});
        const camera = new T.PerspectiveCamera(56, 1, 0.12, 310);
        // Settle the same camera, clock and sky that the renderer uses, then read the light.
        function sample({ x, z }, hour, start) {
          camera.position.set(x, 3, z + 8);
          camera.updateMatrixWorld();
          Object.assign(game.p, { x, z, hour });
          game.time = start;
          for (let i = 0; i < 40; i++) {
            game.time += 0.5;
            update(camera, new T.Vector3(x, 0, z), 0, game);
          }
          return scene.userData.terrain.sky.material.uniforms.night.value;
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
    await page.waitForFunction(() => meters.length === 2 && meters.every((m) => m.peak > 0.001));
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
    if (await page.locator('#panel').isVisible()) await close();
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
    assert.equal(after.version, 2);
    assert.equal(after.bag.length, hero.bag.length + 1);
    assert(after.coin > hero.coin);
    if (await page.locator('#panel').isVisible()) await close();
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
      await key(k === 'Escape' ? 'Escape' : k);
      await page.waitForSelector('#panel', { state: 'hidden' });
    }
    await key('c');
    await title('Character');
    await page.locator('#content').getByText('Bag', { exact: true }).click();
    await title('Bag');
    await page.locator('#content .grid .slot').first().click();
    assert.equal((await saved()).worn[0].s, 0, 'Clicking a helmet should wear it');
    await key('n');
    await title('Talents');
    await page.locator('.talent.open').first().click();
    assert.equal(Object.values((await saved()).talents)[0], 1);
    await page.getByRole('button', { name: /Forget all talents/ }).click();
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
    await close();
    console.log('Window keys, equipment, talents and crafting passed');

    await key('Escape');
    await click('Night');
    assert.equal(await page.evaluate(() => localStorage.getItem('embervale.time')), 'night');
    await click('Resume');
    await page.waitForSelector('#clock.night', { state: 'attached' });
    await page.waitForTimeout(2500);
    await shot('moonrise');
    await key('Escape');
    await click('Day');
    for (const name of ['Music', 'Effects']) {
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
    await page.getByRole('tab', { name: 'Sell' }).click();
    await page.locator('#content .grid .slot').first().click();
    assert.equal((await saved()).bag.length, made.bag.length - 1);
    await page.locator('.supplies .slot').first().click();
    assert((await saved()).coin > now.coin);
    await close();
    console.log('Buying and selling passed');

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
    await key('f');
    await click('Accept Quest');
    if (await page.locator('#panel').isVisible()) await close();
    await key('Escape');
    for (const link of ['#creator nav a', '#content a'])
      assert.equal(await page.locator(link).evaluate((a) => a.href), projects);
    const data = await exported();
    assert.equal(data.name, 'Myra');
    assert.equal(data.version, 2);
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

    await page.click('#pause');
    await page.evaluate(() => {
      window.originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = () => {
        throw new DOMException('Storage full', 'QuotaExceededError');
      };
    });
    await click('Return to Main Menu');
    await title('Game menu');
    assert(await page.locator('#play').isVisible());
    assert.match(await page.textContent('#content'), /Storage unavailable/);
    // Make a real in-memory change with writes disabled, then try an import.
    await close();
    await key('h');
    await page.waitForTimeout(3200);
    await send('where');
    assert.match(await page.textContent('#stream'), /Hearthvale · 0, 2/);
    const incoming = newHero('Linden', 0, 0, 758);
    await key('Escape');
    await importHero(incoming);
    await title('Game menu');
    assert.match(await page.textContent('#content'), /Export your save/);
    const rescued = await exported();
    assert.equal(rescued.name, 'Myra');
    assert.equal(rescued.z, 2);
    assert.notEqual(rescued.z, data.z);
    await page.evaluate(() => {
      Storage.prototype.setItem = window.originalSetItem;
    });
    await importHero(incoming);
    await says('#info b', 'Linden');
    const readHeroes = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('embervale.heroes.1')));
    assert.equal((await readHeroes(page)).find((h) => h.name === 'Myra').z, rescued.z);
    console.log('A blocked import kept exportable progress, and a good one switched heroes');

    // Two real tabs share storage. Keep the first paused at its old revision.
    await page.click('#pause');
    const newer = await page.context().newPage();
    watch(newer);
    await newer.goto(url);
    await newer.click('#enter');
    await newer.waitForSelector('#play:not([hidden])');
    await newer.keyboard.press('r');
    await newer.waitForFunction(() => JSON.parse(localStorage.getItem('embervale.heroes.1'))[0].riding);
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));
    await click('Return to Main Menu');
    await title('Game menu');
    assert.match(await page.textContent('#content'), /another tab/);
    assert((await readHeroes(newer))[0].riding);
    await page.close();
    assert((await readHeroes(newer))[0].riding);
    page = newer;
    console.log('Stale saves preserved the other tab’s progress');

    await freshPage();
    await page.setInputFiles('#file', file('{}', 'bad.json'));
    await title('Import failed');
    await close();
    assert.equal(await page.evaluate(() => localStorage.length), 0);
    // A hero from the first release: four gear slots, eighteen quests, items as plain numbers.
    const old = newHero('Elder', 1, 1, 5);
    for (const k of ['talents', 'mats', 'goods', 'skill', 'tally', 'feats', 'rested', 'seen', 'hour'])
      delete old[k];
    Object.assign(old, { version: 1, level: 5, worn: [0, 5, null, null], bag: [2, 7] });
    old.quests = [-2, 1, ...Array(16).fill(-1)];
    await importHero(old);
    await page.waitForSelector('#play:not([hidden])');
    const elder = await saved();
    assert.equal(elder.version, 2);
    assert.equal(elder.worn.length, 10);
    assert.equal(elder.worn[4].l, 5);
    assert.equal(elder.quests[0], -2);
    assert.deepEqual(elder.bag[0], { s: 2, l: 1, q: 1, a: 0 });
    console.log('Broken files are refused and first release heroes are carried forward');
  },

  async travel() {
    const world = realm.createWorld(SEED);
    await begin({ coin: 40 });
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
    console.log('Riding, map, flight and hearthstone passed');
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
    console.log('Fishing lessons and two timed catches passed');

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
    await page.locator('#content .row').last().getByText('Train', { exact: true }).click();
    await shot('pets');
    const trained = await saved();
    assert.equal(trained.pets[spirit.pet], 2);
    assert.equal(trained.pet, spirit.pet);
    await page.locator('#content .row.chosen').getByText('Dismiss', { exact: true }).click();
    assert.equal((await saved()).pet, -1);
    await close();
    await page.waitForFunction(() => !document.querySelector('.member'));
    console.log('Spirit bond, training and dismissing a companion passed');

    const giant = world.entities.find((e) => e.zone === 5 && e.kind === 'enemy');
    await begin({ x: giant.x, z: giant.z, hp: 1 });
    await page.waitForSelector('#play.ghost', { timeout: 20000 });
    await says('#tracker', 'Find your body');
    await page.click('#interact');
    await says('#interact', 'Revive', 25000);
    await page.click('#interact');
    await page.waitForSelector('#play:not(.ghost)');
    assert.equal((await saved()).corpse, null);
    console.log('Death and recovery passed');
  },

  async dungeon() {
    const world = realm.createWorld(SEED),
      { name, id } = realm.dungeons[0];
    const door = beside((e) => e.kind === 'portal' && e.to === id, world, 2);
    await begin({ level: 9, ...door });
    await key('f');
    await title('Dungeon');
    assert.match(await page.textContent('#content'), /You are alone/);
    await shot('dungeon-door');
    await click('Assemble party');
    await says('#content', 'party of five');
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
    await page.tap('#content .primary');
    if (await page.locator('#panel').isVisible()) await page.tap('#close');
    await page.tap('#mapButton');
    await page.waitForSelector('#atlas');
    await page.tap('#close');
    await page.tap('#more');
    await page.tap('#tools [aria-label=Bag]');
    await title('Bag');
    await page.tap('#close');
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
    await page.tap('[aria-label=Mount]');
    await says('#guidance', 'Riding');
    await page.setViewportSize({ width: 844, height: 390 });
    await shot('landscape');
    await page.tap('#pause');
    await title('Game menu');
    const moved = await exported();
    assert(moved.x > 1 && moved.riding && moved.job === 1 && moved.quests[0] === 0);
    assert.equal(moved.potions, 3);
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
