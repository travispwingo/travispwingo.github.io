// Run with Playwright and Chrome. BASE_URL points at a Jekyll development server.
const { chromium } = require('playwright');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const assert = require('node:assert/strict');
const offline = process.argv.includes('--offline');
const url = offline
  ? require('node:url').pathToFileURL(join(tmpdir(), 'Embervale.html')).href
  : (process.env.BASE_URL || 'http://127.0.0.1:4012') + '/embervale/';
async function run(browser) {
  const errors = [];
  let page;
  async function freshPage() {
    // Autosaves on pagehide/visibilitychange belong to the old, isolated storage context.
    if (page) await page.context().close();
    const context = await browser.newContext({ offline, viewport: { width: 1280, height: 800 } });
    page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.setDefaultTimeout(12000);
    await page.addInitScript(() => {
      // Monitor the two independent audio buses without changing the audible output.
      window.meters = [];
      const connect = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (node, ...args) {
        if (this instanceof GainNode && node instanceof DynamicsCompressorNode) {
          const meter = this.context.createAnalyser();
          connect.call(this, meter);
          const samples = new Float32Array(meter.fftSize);
          window.meters.push({ bus: this, peak: 0 });
          const record = window.meters.at(-1);
          setInterval(() => {
            meter.getFloatTimeDomainData(samples);
            record.peak = Math.max(record.peak, ...samples);
          }, 25);
        }
        return connect.call(this, node, ...args);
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
  await freshPage();
  if (!offline) {
    const consistent = await page.evaluate(async () => {
      const { scenery } = await import('./terrain.js');
      const { landscape, zones } = await import('./realm.js');
      const { Scene, Texture, PerspectiveCamera, Vector3 } = await import('./lib/three.module.min.js');
      window.releasedAtlases = new Set();
      window.releasedSurfaces = new Set();
      const dispose = Texture.prototype.dispose;
      Texture.prototype.dispose = function () {
        if (this.image?.id === 'materials') window.releasedAtlases.add(this.uuid);
        if (this.name === 'Embervale portraits' || this.name === 'Embervale relief')
          window.releasedSurfaces.add(this.uuid);
        return dispose.call(this);
      };
      function placements(seed) {
        const scene = new Scene();
        const update = scenery(scene, seed, landscape(seed));
        const matrices = scene.children.filter((o) => o.isInstancedMesh).map((o) => o.instanceMatrix.array);
        return { scene, update, matrices };
      }
      const { matrices: cold } = placements(1234);
      const { matrices: warm, scene, update } = placements(1234);
      const identical =
        cold.length > 0 &&
        cold.length === warm.length &&
        cold.every((a, i) => a.length === warm[i].length && a.every((v, j) => v === warm[i][j]));
      // Exercise the same camera, game clock and sky update used by the renderer.
      const camera = new PerspectiveCamera(56, 1, 0.12, 310);
      const sun = scene.children.find((o) => o.isDirectionalLight && o.castShadow);
      const fill = scene.children.find((o) => o.isDirectionalLight && !o.castShadow);
      function sample({ x, z }, time, night, yaw = 0) {
        camera.position.set(x, 3, z + 8);
        camera.updateMatrixWorld();
        update(camera, new Vector3(x, 0, z), yaw, { time, night });
        return scene.userData.terrain.sky.material.uniforms.night.value;
      }
      const colors = zones.map((zone, i) => {
        sample(zone, i, false);
        if (!Number.isFinite(scene.fog.density) || scene.fog.density <= 0)
          throw Error('Invalid fog in ' + zone.name);
        return scene.fog.color.getHex();
      });
      sample(zones[0], 6, false);
      const day = sun.color.getHex(),
        start = fill.position.x;
      const dusk = sample(zones[0], 6.05, true, Math.PI / 2);
      const night = sample(zones[0], 7, true, Math.PI / 2);
      return {
        identical,
        regions: new Set(colors).size,
        day,
        dusk,
        night,
        turned: fill.position.x !== start,
      };
    });
    assert(consistent.identical, 'Prop caching changed seeded instance positions');
    assert.equal(consistent.regions, 6);
    assert.equal(consistent.day, 0xffcf87);
    assert(consistent.dusk > 0 && consistent.dusk < 1);
    assert.equal(consistent.night, 1);
    assert(consistent.turned);
    console.log('Seeded scenery, regional fog, dusk transition and camera fill passed');
  }
  await shot('creator');
  await page.getByText('Wood Elf', { exact: true }).click();
  await page.getByText('Hunter', { exact: true }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('portrait');
  await page.setViewportSize({ width: 1280, height: 800 });
  assert.deepEqual(errors, []);
  if (process.argv.includes('--creator')) return;
  await page.fill('#name', 'Myra');
  await page.click('#enter');
  await page.waitForSelector('#play');
  await page.waitForTimeout(500);
  await shot('world');
  assert.equal(
    await page.locator('#tags .npc').filter({ hasText: 'Mara' }).locator('strong').textContent(),
    '?',
  );
  await page.waitForFunction(() => meters.length === 2 && meters.every((m) => m.peak > 0.001));
  assert.deepEqual(errors, []);
  if (process.argv.includes('--preview')) return;
  const key = (k) => page.keyboard.press(k);
  const click = (name) => page.getByRole('button', { name, exact: true }).first().click();
  const title = async (s) =>
    page.waitForFunction((s) => document.querySelector('#panel[open] h2')?.textContent === s, s);
  const close = () => click('Close');
  const send = async (line) => {
    await key('/');
    assert.equal(await page.inputValue('#speech'), '/');
    await page.keyboard.type(line);
    await key('Enter');
  };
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
  await page.waitForFunction(() => document.querySelector('#stream .traveler'));
  await shot('chat');
  console.log('Slash commands, local speech, whispers, simulated travelers and input isolation passed');
  if (process.argv.includes('--chat')) return;
  await key('Escape');
  await click('Switch to Night');
  await page.waitForTimeout(550);
  await shot('moonrise');
  assert.deepEqual(errors, []);
  if (process.argv.includes('--night')) return;
  await key('Escape');
  await click('Switch to Day');
  await page.click('#interact');
  await click('Accept Quest');
  await key('l');
  await title('Quests');
  await click('Go');
  await page.waitForFunction(() => document.querySelector('#tracker').textContent.includes('1/3'), null, {
    timeout: 18000,
  });
  await key('b');
  await title('Bag');
  await click('Equip');
  await close();
  await key('p');
  await title('Pets');
  await shot('pets');
  await close();
  await key('m');
  await title('World map');
  await shot('map');
  await close();
  await key('Escape');
  await title('Game menu');
  for (const key of ['Music', 'Effects']) {
    const slider = page.getByRole('slider', { name: key });
    await slider.press('Home');
    assert.equal(await page.evaluate((key) => localStorage.getItem('embervale.volume.' + key), key), '0');
  }
  await page.waitForFunction(() => meters.every((m) => m.bus.gain.value < 0.001));
  console.log('Music, effects and independent volume controls passed');
  const projects = offline ? 'https://traviswingo.com/projects/' : new URL('../projects/', url).href;
  for (const link of ['#creator nav a', '#content a']) {
    assert.equal(await page.locator(link).evaluate((a) => a.href), projects);
  }
  const downloaded = page.waitForEvent('download');
  await click('Export Save File');
  const path = await (await downloaded).path();
  const buffer = require('node:fs').readFileSync(path);
  const data = JSON.parse(buffer.toString('utf8'));
  assert.equal(data.name, 'Myra');
  assert.equal(data.worn[0], 0);
  assert.equal(data.quests[0], 1);
  await click('Return to Main Menu');
  await page.waitForSelector('#heroes');
  assert(await page.locator('#play').isHidden());
  if (!offline) {
    assert.equal(await page.evaluate(() => releasedAtlases.size), 2, 'terrain and model textures');
    assert.equal(
      await page.evaluate(() => releasedSurfaces.size),
      3,
      'portrait and both bump/roughness maps',
    );
  }
  await page.click('#create');
  await page.getByText('Dwarf', { exact: true }).click();
  await page.getByText('Cleric', { exact: true }).click();
  await page.fill('#name', 'Torin');
  await page.click('#enter');
  await page.waitForSelector('#play');
  await page.waitForFunction(
    () =>
      document.querySelector('#info b').textContent === 'Torin' &&
      document.querySelector('#tracker').textContent === 'Quest log',
  );
  await key('Escape');
  await click('Return to Main Menu');
  await page.waitForSelector('#heroes');
  if (!offline) {
    assert.equal(
      await page.evaluate(() => releasedAtlases.size),
      4,
      'fresh textures released on second switch',
    );
    assert.equal(
      await page.evaluate(() => releasedSurfaces.size),
      6,
      'fresh portrait and relief maps released',
    );
  }
  await page.reload();
  await page.waitForSelector('#heroes');
  assert.equal(await page.locator('#heroes > div button').count(), 2);
  await page.locator('#heroes button').filter({ hasText: 'Myra' }).click();
  await shot('roster');
  await page.setViewportSize({ width: 390, height: 844 });
  await shot('roster-phone');
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.click('#enter');
  await page.waitForSelector('#play');
  await page.waitForFunction(
    () =>
      document.querySelector('#info b').textContent === 'Myra' &&
      document.querySelector('#tracker').textContent.includes('1/3'),
  );
  assert.equal(await page.locator('#actions button').count(), 7);
  console.log('Independent character saves survived switching and reload');
  if (process.argv.includes('--roster')) return;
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
  console.log('Projects links and both hero-switch storage outcomes passed');
  const { newHero } = await import('../embervale/save.js');
  const incoming = newHero('Linden', 0, 0, 758);
  const importHero = async (hero) => {
    await page.setInputFiles('#file', {
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(hero)),
    });
    await title('Import save');
    await click('Continue as ' + hero.name);
  };
  // Make a real in-memory change with writes disabled, then try an import.
  await close();
  await key('h');
  await send('where');
  assert.match(await page.textContent('#stream'), /Hearthvale · 0, 2/);
  await key('Escape');
  await importHero(incoming);
  await title('Game menu');
  assert.match(await page.textContent('#content'), /Export your save/);
  const rescue = page.waitForEvent('download');
  await click('Export Save File');
  const rescued = JSON.parse(require('node:fs').readFileSync(await (await rescue).path(), 'utf8'));
  assert.equal(rescued.name, 'Myra');
  assert.equal(rescued.quests[0], 1);
  assert.equal(rescued.z, 2);
  assert.notEqual(rescued.z, data.z);
  await page.evaluate(() => {
    Storage.prototype.setItem = window.originalSetItem;
  });
  await importHero(incoming);
  await page.waitForFunction(() => document.querySelector('#info b').textContent === 'Linden');
  await page.click('#pause');
  const readHeroes = (tab) => tab.evaluate(() => JSON.parse(localStorage.getItem('embervale.heroes.1')));
  assert.equal((await readHeroes(page)).find((h) => h.name === 'Myra').z, rescued.z);
  await importHero({ ...incoming, coin: 71 });
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('embervale.heroes.1'))[0].coin === 71);
  await page.click('#pause');
  console.log('Blocked import retained exportable progress, successful imports saved and switched heroes');
  // Two real tabs share storage. Keep the first paused at its old revision.
  const newer = await page.context().newPage();
  newer.on('pageerror', (e) => errors.push(e.message));
  await newer.goto(url);
  await newer.click('#enter');
  await newer.waitForSelector('#play');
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
  console.log('Stale manual and unload saves preserved the other tab’s progress');
  await freshPage();
  await page.setInputFiles('#file', {
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{}'),
  });
  await title('Import failed');
  await close();
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  await page.setInputFiles('#file', { name: 'Myra.json', mimeType: 'application/json', buffer });
  await click('Continue as Myra');
  await page.waitForSelector('#play');
  await page.waitForFunction(() => document.querySelector('#tracker').textContent.includes('1/3'));
  await page.reload();
  await page.waitForSelector('#heroes');
  await page.click('#enter');
  await page.waitForSelector('#play');
  await page.waitForTimeout(600);
  await key('h');
  await key('r');
  await page.waitForFunction(() => document.querySelector('#guidance').textContent === 'Riding');
  await key('r');
  await key('m');
  await click('Find nearest flight trainer');
  await title('Brin');
  await shot('flights');
  await click('Fly · 5');
  await page.waitForFunction(() => document.querySelector('#guidance').textContent.startsWith('Flying'));
  await page.waitForTimeout(3500);
  await shot('ride');
  await page.waitForFunction(
    () =>
      document.querySelector('#region').textContent.includes('Amberwood') &&
      !document.querySelector('#guidance').textContent.includes('Flying'),
    null,
    { timeout: 32000 },
  );
  await shot('amber');
  console.log('Export/import after storage reset, quest combat, equipment, mount, map and flight passed');
  const { createWorld } = await import('../embervale/realm.js');
  const hunter = newHero('Syl', 1, 1, 333);
  const world = createWorld(hunter.seed);
  const spirit = world.entities.find((e) => e.pet >= 2);
  const loadFixture = async (state) => {
    await freshPage();
    await page.setInputFiles('#file', {
      name: 'journey.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(state)),
    });
    await click('Continue as Syl');
    await page.waitForSelector('#play');
    await page.waitForTimeout(350);
  };
  const snapshot = async () => {
    await key('Escape');
    await title('Game menu');
    const saving = page.waitForEvent('download');
    await click('Export Save File');
    const json = JSON.parse(require('node:fs').readFileSync(await (await saving).path(), 'utf8'));
    await close();
    return json;
  };
  const complete = structuredClone(hunter);
  complete.quests[0] = world.jobs[0].need;
  await loadFixture(complete);
  await page.waitForFunction(() => document.querySelector('#tags .npc strong') !== null);
  const returnMarks = page.locator('#tags .npc').filter({ has: page.locator('strong', { hasText: '!' }) });
  assert.equal(await returnMarks.count(), 1);
  assert.match(await returnMarks.textContent(), /Mara/);
  await page.waitForTimeout(3200);
  await shot('return');
  await loadFixture(hunter);
  await key('c');
  await click('Trainer');
  await title('Reed');
  await click('Learn Fishing · 2 coins');
  for (let i = 0; i < 2; i++) {
    if (i === 0) await click('Fish');
    else {
      await key('h');
      await key('c');
      await click('Trainer');
      await title('Reed');
      await click('Cast a line');
    }
    await page.waitForFunction(() => document.querySelector('#interact').textContent.includes('Waiting'));
    await page.waitForFunction(() => document.querySelector('#interact').textContent.includes('Splash!'));
    await page.click('#interact');
  }
  const fisherman = await snapshot();
  assert.equal(fisherman.fish, 2);
  await loadFixture({ ...fisherman, x: spirit.x, z: spirit.z, level: 20, hp: 485 });
  await key('f');
  await key('p');
  await title('Pets');
  await page.locator('#content .row').last().getByText('Train', { exact: true }).click();
  await close();
  const trained = await snapshot();
  assert.equal(trained.pets[spirit.pet], 2);
  assert.equal(trained.pet, spirit.pet);
  const giant = world.entities.find((e) => e.zone === 5 && e.kind === 'enemy');
  await loadFixture({ ...hunter, x: giant.x, z: giant.z, hp: 1 });
  await page.waitForSelector('#play.ghost');
  await page.click('#interact');
  await page.waitForFunction(() => document.querySelector('#interact').textContent.includes('Revive'), null, {
    timeout: 20000,
  });
  await page.click('#interact');
  await page.waitForSelector('#play:not(.ghost)');
  assert.equal((await snapshot()).corpse, null);
  console.log('Fishing trainer, timed catches, rare pet bond, rank training and death recovery passed');
  const touch = await browser.newPage({
    offline,
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  touch.on('pageerror', (e) => errors.push(e.message));
  await touch.goto(url);
  await touch.tap('#classes button:nth-child(2)');
  await touch.fill('#name', 'Eira');
  await touch.tap('#enter');
  await touch.waitForSelector('#interact');
  await touch.waitForTimeout(3200);
  await touch.screenshot({ path: join(tmpdir(), 'ember-touch.png') });
  await touch.tap('#speech');
  await touch.fill('#speech', '/who');
  await touch.keyboard.press('Enter');
  assert.match(await touch.textContent('#stream'), /Nearby/);
  await touch.tap('#interact');
  await touch.tap('#content .primary');
  await touch.tap('#mapButton');
  await touch.waitForSelector('#atlas');
  await touch.tap('#close');
  const session = await touch.context().newCDPSession(touch);
  const point = (type, x, y) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints: x ? [{ x, y }] : [] });
  const r = await touch.locator('#stick').boundingBox();
  await point('touchStart', r.x + r.width / 2, r.y + r.height / 2);
  await point('touchMove', r.x + r.width, r.y + r.height / 2);
  await touch.waitForTimeout(1500);
  await point('touchEnd');
  await touch.tap('[aria-label="Mount"]');
  await touch.waitForFunction(() => document.querySelector('#guidance').textContent === 'Riding');
  await touch.setViewportSize({ width: 844, height: 390 });
  await touch.waitForTimeout(350);
  await touch.screenshot({ path: join(tmpdir(), 'ember-landscape.png') });
  await touch.tap('#pause');
  await touch.waitForSelector('#panel[open]');
  const d = touch.waitForEvent('download');
  await touch.getByText('Export Save File', { exact: true }).tap();
  const moved = JSON.parse(require('node:fs').readFileSync(await (await d).path(), 'utf8'));
  assert(moved.x > 1 && moved.riding && moved.job === 1 && moved.quests[0] === 0);
  console.log('Touch creation, quest, map, thumbstick, riding, pause and export passed');
  assert.deepEqual(errors, []);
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
