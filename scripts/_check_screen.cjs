// The screen of a hero: docked windows, the news of a fight, frames, bags, maps and settings.
// Sections for _check_embervale.cjs, which hands over its tools. Everything here is done with real keys, mouse and
// touch and read from the page, so it holds for the packed game too.
const assert = require('node:assert/strict');
module.exports = (tools, now) => {
  const {
    begin,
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
    beside,
    shot,
    SEED,
  } = tools;
  const text = (sel) => now().page.textContent(sel);
  const names = () =>
    now().page.evaluate(() => [...document.querySelectorAll('#desk .window')].map((w) => w.dataset.name));
  const press = (sel, options) => now().page.locator(sel).first().click(options);
  const option = (name, on) => now().page.getByRole('checkbox', { name }).setChecked(on);
  // Which of these boxes lie over each other. Nothing that is told on the screen may cover anything else.
  const overlaps = (list) =>
    now().page.evaluate((list) => {
      const boxes = list.flatMap((sel) =>
        [...document.querySelectorAll(sel)]
          .filter(
            (el) => el.checkVisibility({ visibilityProperty: true }) && el.getBoundingClientRect().width,
          )
          .map((el) => [sel, el.getBoundingClientRect()]),
      );
      return boxes.flatMap(([a, r], i) =>
        boxes
          .slice(i + 1)
          .filter(
            ([, q]) =>
              r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1,
          )
          .map(([b]) => a + ' and ' + b),
      );
    }, list);
  const settings = async (page) => {
    await key('Escape');
    await click('Settings');
    await tab(page);
  };
  const item = (s, l, q, a, job, more) => ({ s, l, q, a, ...(s === 4 ? { w: job } : { j: job }), ...more });
  const dressed = (job, l = 8) => Array.from({ length: 10 }, (_, s) => item(s, l, 1, 0, job));
  // A lonely enemy: one that stands well away from all others, so that a fight is a fight between two.
  const loner = (zone) => {
    const { realm } = now(),
      foes = realm.createWorld(SEED).entities.filter((e) => e.kind === 'enemy');
    const gap = (e) => Math.min(...foes.filter((x) => x !== e).map((x) => realm.dist(x, e)));
    return foes.filter((e) => e.zone === zone && e.rank === 'normal').sort((a, b) => gap(b) - gap(a))[0];
  };
  // A place some steps from it, on the side where the others are furthest away and nothing is in between.
  const facing = (foe, away) => {
    const { realm } = now(),
      others = realm.createWorld(SEED).entities.filter((e) => e.kind === 'enemy' && realm.dist(e, foe) > 0);
    const room = (at) => Math.min(...others.map((x) => realm.dist(x, at)));
    return Array.from({ length: 16 }, (_, i) => ({
      x: foe.x + away * Math.cos((i * Math.PI) / 8),
      z: foe.z + away * Math.sin((i * Math.PI) / 8),
    }))
      .filter((at) => realm.inside(at) && !realm.waterDepth(at.x, at.z))
      .sort((a, b) => room(b) - room(a))[0];
  };

  return {
    async desk() {
      const { page } = await start();
      async function start() {
        await begin({ level: 8, job: 1, race: 1, coin: 1000 });
        return now();
      }
      // Praise finds a place between two windows and lies over nothing.
      for (const k of ['c', 'b']) await key(k);
      await page.waitForSelector('.fanfare.feat', { timeout: 15000 });
      await page.waitForTimeout(700);
      const parts = ['#desk .window', '.fanfare', '#tracker', '#surroundings', '#unit'];
      assert.deepEqual(await overlaps(parts), []);
      await shot('praise');
      await closeAll();
      // Several at once: side by side, inside the screen, none over another.
      for (const k of ['c', 'l', 'b']) await key(k);
      assert.deepEqual((await names()).sort(), ['Bag', 'Character', 'Quests']);
      assert.deepEqual(await overlaps(['#desk .window']), []);
      await fits('three windows');
      const look = await page.evaluate(() => {
        const s = getComputedStyle(document.querySelector('#desk .window'));
        return {
          frame: s.borderImageSource,
          blur: s.backdropFilter,
          behind: getComputedStyle(document.querySelector('#view')).filter,
        };
      });
      assert.match(look.frame, /^url/, 'Windows wear the painted frame');
      assert.equal(look.blur + look.behind, 'nonenone', 'Nothing is blurred');
      await shot('desk');
      // The world runs on: the hero walks, jumps to an ability and the clock of a cooldown moves.
      const before = await saved();
      await page.keyboard.down('w');
      await page.waitForTimeout(900);
      await page.keyboard.up('w');
      const after = await saved();
      assert(
        Math.hypot(after.x - before.x, after.z - before.z) > 2,
        'The hero stood still behind his windows',
      );
      assert.equal((await names()).length, 3, 'Walking closed a window');
      await key('3');
      await page.waitForSelector('[data-id=mend].cool, [data-id=mend] em:not(:empty)', { timeout: 3000 });
      // Escape closes the last one first, and opens the game menu when nothing is left.
      for (const left of [['Character', 'Quests'], ['Character'], []]) {
        await key('Escape');
        assert.deepEqual((await names()).sort(), left);
      }
      assert(await page.locator('#panel').isHidden());
      await key('Escape');
      await title('Game menu');
      // The game menu does pause.
      const hour = await text('#clock');
      const still = await saved();
      await page.keyboard.down('w');
      await page.waitForTimeout(500);
      await page.keyboard.up('w');
      assert.equal((await saved()).z, still.z);
      assert.equal(await text('#clock'), hour);
      await close();
      console.log('Docked windows, a running world and the order of Escape passed');

      // Everything can be reached and used without a mouse.
      const inside = () =>
        page.evaluate(() => document.activeElement.closest('.window')?.dataset.name ?? null);
      await key('b');
      assert.equal(await inside(), null, 'A window must not take Tab and the other keys from the hero');
      await key('F6');
      assert.equal(await inside(), 'Bag');
      const stops = new Set();
      for (let i = 0; i < 40; i++) {
        await key('Tab');
        stops.add(
          await page.evaluate(() => document.activeElement.textContent || document.activeElement.ariaLabel),
        );
      }
      assert(stops.has('Sort'), 'Tab does not reach the buttons of a window');
      await key('Escape');
      assert.equal((await names()).length, 0);
      const nameless = await page.evaluate(() =>
        [...document.querySelectorAll('#play button')]
          .filter((b) => b.checkVisibility() && !b.textContent.trim() && !b.ariaLabel)
          .map((b) => b.outerHTML.slice(0, 80)),
      );
      assert.deepEqual(nameless, [], 'Buttons without a name');
      console.log('Windows by keyboard passed');

      // On a small screen one window at a time, and the world waits.
      await page.setViewportSize({ width: 390, height: 844 });
      await key('c');
      await key('b');
      assert.deepEqual(await names(), ['Bag']);
      await fits('Bag');
      const here = await saved();
      await page.keyboard.down('w');
      await page.waitForTimeout(600);
      await page.keyboard.up('w');
      assert.equal((await saved()).z, here.z, 'A full window has to pause the world');
      await close();
      await page.keyboard.down('w');
      await page.waitForTimeout(600);
      await page.keyboard.up('w');
      assert.notEqual((await saved()).z, here.z);
      console.log('One window at a time on a phone passed');
    },

    async fight() {
      const foe = loner(1);
      // A full set of clothes earns a feat at once, and a new land has its name to tell. Both must wait.
      // He is strong enough to win whatever the dice say.
      const hero = { level: 9, job: 1, race: 1, ...facing(foe, 19), worn: dressed(1, 8) };
      await begin({ ...hero, pets: [1, 0, 0, 0, 0], pet: 0 });
      const { page } = now();
      await key('Tab');
      await page.waitForSelector('#target:not([hidden])');
      assert.equal(await text('#target b'), foe.name);
      assert.equal(await text('#targetLevel'), String(foe.level));
      // An archer needs some distance, so the lasting wound comes first.
      for (let i = 0; i < 20 && !(await page.locator('#targetAuras .aura').count()); i++) {
        await key('2');
        await page.waitForTimeout(200);
      }
      assert.match(await text('#targetAuras .aura em'), /\d/, 'A debuff shows how long it lasts');
      // The hunter's pet has a bar of its own, with keys.
      assert.equal(await page.locator('#petbar button').count(), 4);
      await key('Shift+T');
      await page.waitForSelector('#petbar [aria-label="Pet: attack"][aria-pressed=true]');
      await key('1');
      await page.waitForSelector('.fighting#unit');
      let banners = 0;
      // Whom the enemy is after stands beside it.
      await page.waitForSelector('#targetOf:not([hidden])');
      // Refusals are red, stand in the middle, and never pile up.
      for (let i = 0; i < 8; i++) {
        await key('5');
        await key('4');
        await page.waitForTimeout(90);
        assert((await page.locator('#notice .refusal').count()) <= 1);
        banners += await page.locator('.fanfare:not(.boss):visible').count();
        assert.deepEqual(
          await overlaps([
            '#notice',
            '.fanfare',
            '#unit',
            '#target',
            '#targetOf',
            '#surroundings',
            '.window',
            '#party',
            '#tracker',
            '#chat',
            '#dock',
          ]),
          [],
        );
      }
      await page.waitForSelector('#notice .refusal');
      const [r, g, b] = await page.evaluate(() =>
        getComputedStyle(document.querySelector('#notice .refusal')).color.match(/\d+/g).map(Number),
      );
      assert(r > 200 && g < 130 && b < 130, 'A refusal is red');
      const refused = await text('#notice .refusal');
      assert(!(await text('#stream')).includes(refused), 'Refusals do not belong in the chat');
      await shot('fight');
      while (await page.locator('.fighting#unit').count()) {
        // One enemy is enough. Whoever goes on pressing keys finds the next one and never gets his praise.
        if (!(await text('#battle')).includes(foe.name + ' dies')) {
          if (!(await page.locator('#target:not([hidden])').count())) await key('Tab');
          await key('1');
        }
        banners += await page.locator('.fanfare:not(.boss):visible').count();
        await page.waitForTimeout(150);
      }
      assert.equal(banners, 0, 'Praise in the middle of a fight');
      await page.waitForSelector('.fanfare');
      // The log tells what happened, on a page of its own.
      assert(await page.locator('#battle').isHidden());
      await tab('Combat');
      const log = await text('#battle');
      assert.match(log, new RegExp('(You|Your .+) hits? ' + foe.name + ' for \\d+'));
      assert.match(log, new RegExp(foe.name + ' dies'));
      assert(!/Welcome/.test(log));
      await tab('General');
      assert(!(await text('#stream')).includes(' hits '));
      assert(!/true|undefined|\. \(|NaN/.test(log), 'The log reads badly: ' + log);
      console.log('Red refusals, waiting banners, frames and the combat log passed');

      // Whoever lies under the pointer is described in the corner, and only as long as he lies there.
      const mara = now()
        .realm.createWorld(SEED)
        .entities.find((e) => e.kind === 'npc' && e.zone === 0);
      await begin({ level: 3, x: mara.x, z: mara.z + 5 });
      const mouse = now().page.mouse,
        note = now().page.locator('#hovered'),
        plate = await now()
          .page.locator('#tags', { hasText: mara.name })
          .getByText(mara.name)
          .first()
          .boundingBox();
      let told = '';
      for (let y = plate.y + 30; y < plate.y + 260 && !told.includes(mara.name); y += 12) {
        await mouse.move(plate.x + plate.width / 2, y);
        await now().page.waitForTimeout(120);
        told = (await note.isVisible()) ? await note.textContent() : '';
      }
      await shot('pointer');
      assert.equal(told, mara.name + mara.role, 'Nobody under the pointer was described');
      await mouse.move(640, 745);
      await note.waitFor({ state: 'hidden' });
      console.log('Description under the pointer passed');

      // Alone against one enemy, its anger is for the hero, and the frame says so in red.
      const orc = loner(0);
      await begin({ level: 3, x: orc.x + 2, z: orc.z });
      await now().page.keyboard.press('Tab');
      await now().page.keyboard.press('t');
      await now().page.waitForSelector('#targetOf.me:not([hidden])', { timeout: 12000 });
      console.log('Target of target passed');
    },

    async gear() {
      const bag = [item(0, 6, 1, 0, 0), item(1, 8, 2, 1, 0), item(4, 7, 3, 1, 0), item(4, 7, 2, 1, 2)];
      const hero = await begin({ level: 8, worn: dressed(0, 5), bag, potions: 27 });
      const { page } = now(),
        { realm } = now();
      await key('b');
      const labels = (list) =>
        page.evaluate(
          (list) =>
            [...document.querySelectorAll('[data-list=' + list + ']')].map(
              (b) => b.ariaLabel && b.ariaLabel + (b.querySelector('em')?.textContent ?? ''),
            ),
          list,
        );
      const named = bag.map((x) => realm.gear(x).name);
      assert.equal((await labels('gear')).length, 40, 'Forty places');
      assert.deepEqual((await labels('gear')).filter(Boolean), named);
      // Drag the first thing to an empty place at the end.
      const drag = async (a, b) => {
        const [p, q] = [await a.boundingBox(), await b.boundingBox()];
        await page.mouse.move(p.x + 15, p.y + 15);
        await page.mouse.down();
        await page.mouse.move(p.x + 40, p.y + 40, { steps: 3 });
        await page.mouse.move(q.x + 15, q.y + 15, { steps: 4 });
        await page.mouse.up();
        await page.waitForTimeout(80);
      };
      const place = (n, list = 'gear') => page.locator('[data-list=' + list + ']').nth(n);
      await drag(place(0), place(39));
      assert.equal((await labels('gear'))[39], named[0]);
      assert.equal((await labels('gear'))[0], null);
      assert.equal((await saved()).worn[0].l, 5, 'Dragging is not wearing');
      // Potions lie in stacks of twenty. Divide one, and join them again.
      assert.deepEqual((await labels('goods')).slice(0, 2), ['Health Potion20', 'Health Potion7']);
      await place(0, 'goods').click({ modifiers: ['Shift'] });
      await page.locator('.splitter input').fill('5');
      await page.locator('.splitter').getByText('Split', { exact: true }).click();
      assert.equal(
        (await labels('goods')).filter((x) => x?.startsWith('Health Potion')).join(),
        'Health Potion15,Health Potion7,Health Potion5',
      );
      assert.equal((await saved()).potions, 27);
      // The order is kept over closing, and Sort puts the best first.
      await close();
      await key('b');
      assert.equal((await labels('gear'))[39], named[0]);
      await click('Sort');
      const sorted = (await labels('gear')).slice(0, 4);
      assert.equal(sorted[0], named[2]);
      assert.equal(sorted[3], named[0]);
      assert.deepEqual((await labels('goods')).slice(0, 2), ['Health Potion20', 'Health Potion7']);
      console.log('Places, dragging, stacks, splitting and sorting passed');

      // What a card has to say.
      await page.hover('[data-list=gear] >> nth=0');
      const card = await text('.tip'),
        blade = realm.gear(bag[2]);
      for (const words of [
        blade.name,
        blade.damage.join('–') + ' Damage',
        'Speed ' + blade.speed.toFixed(2),
        'damage per second',
        blade.kind,
        'Requires level ' + blade.needs,
        'Sells for',
        'Compared with',
        'Currently worn',
      ])
        assert(card.includes(words), 'The card lacks "' + words + '": ' + card);
      const alien = (await labels('gear')).indexOf(named[3]);
      assert(
        await place(alien).evaluate((b) => b.classList.contains('wrong')),
        'A staff in the hands of a warrior is marked',
      );
      await place(alien).hover();
      assert.match(await text('.tip'), /Drag to move/);
      assert.doesNotMatch(await text('.tip'), /Click to wear/, 'A warrior is told to wear a staff');
      await place(0).hover();
      assert.match(await text('.tip'), /Click to wear/);
      await place(alien).click();
      await page.waitForSelector('#notice .refusal');
      assert.deepEqual((await saved()).worn[4], hero.worn[4]);
      // Shift-click speaks of a thing. In the chat its name has its colour, and a click opens the card.
      await place(0).click({ modifiers: ['Shift'] });
      await key('Enter');
      const link = page.locator('#stream .link').last();
      assert.equal(await link.textContent(), '[' + blade.name + ']');
      const colours = await page.evaluate(() => [
        getComputedStyle([...document.querySelectorAll('#stream .link')].at(-1)).color,
        getComputedStyle(document.querySelector('#stream .self')).color,
      ]);
      assert.notEqual(...colours);
      await page.mouse.move(640, 60);
      await link.click();
      await page.mouse.move(640, 60);
      assert((await text('.tip')).includes(blade.name), 'A clicked link keeps its card open');
      console.log('Cards, comparison and links passed');

      await closeAll();
      await key('c');
      const doll = win('Character');
      for (const name of ['Strength', 'Agility', 'Intellect', 'Stamina', 'Spirit', 'Armor', 'Damage'])
        assert.equal(await doll.locator('dt').getByText(name, { exact: true }).count(), 1, name);
      const s = realm.stats(await saved());
      const shown = (name) =>
        doll
          .locator('dl > div')
          .filter({ has: page.locator('dt', { hasText: name }) })
          .locator('dd')
          .textContent();
      assert.equal(await shown('Stamina'), String(s.stamina));
      await doll.locator('dt').getByText('Stamina', { exact: true }).hover();
      assert.match(await text('.tip'), /health/i);
      // The hero on his stage breathes, and turns under the mouse.
      const look = () => page.evaluate(() => document.querySelector('.stage canvas').toDataURL());
      const front = await look();
      const stage = await page.locator('.stage canvas').boundingBox();
      await page.mouse.move(stage.x + 60, stage.y + 100);
      await page.mouse.down();
      await page.mouse.move(stage.x + 180, stage.y + 100, { steps: 5 });
      await page.mouse.up();
      await page.waitForTimeout(120);
      const drawn = await page.evaluate(() => {
        const c = document.querySelector('.stage canvas');
        return c
          .getContext('2d')
          .getImageData(0, 0, c.width, c.height)
          .data.some((x, i) => i % 4 === 3 && x > 200);
      });
      assert(drawn && (await look()) !== front, 'The hero does not turn');
      console.log('Attributes and the turning hero passed');
    },

    async chart() {
      const { realm } = now();
      await begin({ level: 1 });
      const { page } = now();
      const image = (sel) => page.evaluate((sel) => document.querySelector(sel).toDataURL(), sel);
      const near = await image('#mini');
      await click('Wider map');
      await page.waitForTimeout(200);
      assert.notEqual(await image('#mini'), near);
      for (let i = 0; i < 5; i++) await key('.');
      assert(await page.locator('#mapIn').isDisabled(), 'The closest view is the end');
      await key(',');
      assert(await page.locator('#mapIn').isEnabled());
      await click('Tracking');
      const herbs = page.locator('#tracks button', { hasText: 'Herbs' });
      assert.equal(await herbs.getAttribute('aria-pressed'), 'true');
      await herbs.click();
      assert.equal(await herbs.getAttribute('aria-pressed'), 'false');
      assert(!(await page.evaluate(() => localStorage.getItem('embervale.options'))).includes('"herb"'));
      await key('Escape');
      assert(await page.locator('#tracks').isHidden());
      // A new hero knows the valley around him and nothing else. Parchment is much paler than painted country.
      const pale = async (x, z) => {
        const [r, g, b] = await page.evaluate(
          ([x, z]) => {
            const c = document.querySelector('#atlas');
            const d = c
              .getContext('2d')
              .getImageData(((x + 90) / 540) * c.width - 8, ((z + 270) / 360) * c.height - 8, 16, 16).data;
            return [0, 1, 2].map((k) => d.reduce((n, v, i) => n + (i % 4 === k ? v : 0), 0) / 256);
          },
          [x, z],
        );
        return r > 150 && r > b * 1.3 && g > 120;
      };
      await key('m');
      // Each sign of the legend stands beside its own words, apart from the others.
      const signs = await page.evaluate(() =>
        [...document.querySelectorAll('.legend li')]
          .map((li) => li.getBoundingClientRect())
          .map((r) => [r.x, r.right, r.y]),
      );
      assert(signs.length >= 4, 'The map has no legend');
      signs.forEach(([x, , y], i) => {
        if (i && signs[i - 1][2] === y) assert(x - signs[i - 1][1] >= 8, 'The legend runs together');
      });
      const far = realm.zones[4];
      assert(await pale(far.x + 40, far.z + 30), 'Unseen land is on the map');
      assert(!(await pale(12, 12)), 'The land around the hero is missing');
      await shot('chart');
      await closeAll();
      // A hero from before the map had blanks keeps the lands he was strong enough for.
      await begin({ level: 12 });
      await now().page.keyboard.press('m');
      const land = realm.zones[1];
      assert(!(await now().page.evaluate(() => document.querySelector('#atlas').hidden)));
      const known = await now().page.evaluate(
        ([x, z]) => {
          const c = document.querySelector('#atlas'),
            d = c
              .getContext('2d')
              .getImageData(((x + 90) / 540) * c.width, ((z + 270) / 360) * c.height, 1, 1).data;
          return [...d];
        },
        [land.x + 40, land.z - 30],
      );
      assert(
        !(known[0] > 150 && known[0] > known[2] * 1.3 && known[1] > 120 && known[2] > 80),
        'An old hero forgot a land',
      );
      console.log('Zoom, tracking and the map that uncovers itself passed');

      // A place with a story says its name once, tells its tale in the chat, and is known after a reload.
      const { stories } = await import('../embervale/haunts.js');
      const tale = stories[0],
        home = realm.zones[tale.zone];
      await begin({ level: 1, x: home.x + tale.x, z: home.z + tale.z + tale.r + 1 });
      await now().page.waitForSelector('.fanfare.place');
      assert.equal(await now().page.locator('.fanfare.place strong').textContent(), tale.name);
      assert((await text('#stream')).includes(tale.tale));
      await shot('story');
      const chart = (await saved()).chart;
      assert.equal(chart.length, 152);
      await now().page.reload();
      await now().page.click('#enter');
      await now().page.waitForSelector('#play:not([hidden])');
      await now().page.waitForSelector('.fanfare.zone');
      await now().page.waitForTimeout(3600);
      assert.equal(await now().page.locator('.fanfare.place').count(), 0, 'Found twice');
      assert(!(await text('#stream')).includes(tale.tale));
      assert.equal((await saved()).chart, chart, 'The map was forgotten');
      console.log('Places with a story and the remembered map passed');
    },

    async settings() {
      await begin({ level: 5 });
      const { page } = now();
      const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('embervale.options') || '{}'));
      // Give the bag another key. The old one stops working, and the button on the bar shows the new one.
      await key('Escape');
      await click('Keys');
      await page.getByRole('button', { name: 'Bag, first key' }).click();
      await key('y');
      await says('[aria-label="Bag, first key"]', 'Y');
      await close();
      await key('b');
      assert.equal(await opened(), 0);
      await key('y');
      await title('Bag');
      await key('y');
      // A key that was taken from something else is missing there, and the game says so.
      await key('Escape');
      await click('Keys');
      await page.getByRole('button', { name: 'Character, first key' }).click();
      await key('y');
      await says('#notice', 'Bag has lost this key');
      await click('Standard keys');
      await says('[aria-label="Bag, first key"]', 'B');
      await close();
      console.log('Key bindings passed');

      await settings('Screen');
      const slider = page.getByRole('slider', { name: 'Size of the interface' });
      const wide = () => page.evaluate(() => document.querySelector('#unit').getBoundingClientRect().width);
      const usual = await wide();
      await slider.press('End');
      assert((await wide()) > usual * 1.2, 'The interface did not grow');
      await fits('Settings at full size');
      await close();
      for (const k of ['c', 'b']) await key(k);
      await fits('Windows at full size');
      assert.deepEqual(await overlaps(['#desk .window']), []);
      await closeAll();
      await settings('Screen');
      await slider.press('Home');
      assert((await wide()) < usual * 0.9);
      for (let i = 0; i < 4; i++) await slider.press('ArrowRight');
      await tab('Camera');
      // With the mouse a click on the ground chooses nothing and walks nowhere, until the player wants it.
      await option('Click to walk', true);
      assert.equal((await kept()).clickMove, true);
      await close();
      await page.mouse.click(760, 560);
      await page.waitForFunction(() => document.querySelector('#guidance').textContent.includes(' m'));
      await settings('Camera');
      await option('Click to walk', false);
      await close();
      // Settings outlive the session.
      await settings('Screen');
      await slider.press('End');
      await close();
      await page.reload();
      await page.click('#enter');
      await page.waitForSelector('#play:not([hidden])');
      assert((await wide()) > usual * 1.2, 'The size was forgotten');
      console.log('Interface size, click to walk and remembered settings passed');
    },
  };
};
