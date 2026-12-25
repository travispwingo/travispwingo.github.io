// Screens on which a lot goes on at once: the small screen of a phone, four friends beside open windows, words
// over many heads, and the way into the world. Sections for _check_embervale.cjs, which hands over its tools.
const assert = require('node:assert/strict');
module.exports = (tools, now) => {
  const { begin, freshPage, key, click, closeAll, fits, says, title, shot, part } = tools;
  // The running game, for whatever would take too long to reach on foot.
  const watched = () =>
    now().page.evaluate(async (name) => {
      const { Realm } = await import(name),
        { tick } = Realm.prototype;
      Realm.prototype.tick = function (...args) {
        window.realm = this;
        return tick.apply(this, args);
      };
    }, part('simulation'));
  const start = async (hero, options) => {
    await begin(hero, options, watched);
    await now().page.waitForFunction(() => window.realm?.time > 0.3);
  };
  const phone = { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } };
  const party = () => now().page.evaluate(() => void window.realm.assemble());
  // Stand beside somebody, with nobody after the hero.
  const visit = async (role) => {
    await now().page.evaluate((role) => {
      const g = window.realm,
        e = g.entities.find((e) => e.role === role || (e.kind === 'portal' && e.to === role));
      g.clear();
      for (const m of g.entities)
        if (m.kind === 'enemy' && Math.hypot(m.x - e.x, m.z - e.z) < 40) m.until = 1e9;
      Object.assign(g.p, { x: e.x + 1.2, z: e.z + 1.6 });
    }, role);
    await now().page.waitForSelector('#interact:not([hidden])');
  };
  // Everything that is told or pressed on a phone. None of it may lie over anything else or outside the page.
  const faults = () =>
    now().page.evaluate(() => {
      const parts = [
        ...['#unit', '#target', '#targetOf', '.member', '#notice p', '.fanfare', '#region', '#clock'],
        ...['#mapButton', '#tracker', '.toast', '#chat', '#interact', '#guidance', '#casting', '#petbar'],
        ...['#stick', '#jump', '#more', '#actions button'],
      ];
      const boxes = parts.flatMap((sel) =>
        [...document.querySelectorAll(sel)]
          .filter((el) => el.checkVisibility({ visibilityProperty: true }) && el.offsetWidth)
          .map((el) => [sel, el.getBoundingClientRect(), el]),
      );
      const outside = boxes
        .filter(([, r]) => Math.min(r.left, r.top, innerWidth - r.right, innerHeight - r.bottom) < -1)
        .map(([sel]) => sel + ' leaves the page');
      const family = (a, b) => a.contains(b) || a.closest('#surroundings, #target')?.contains(b);
      const over = boxes.flatMap(([a, r, A], i) =>
        boxes
          .slice(i + 1)
          .filter(([, q, B]) => !family(A, B) && !family(B, A))
          .filter(([, q]) => Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1)
          .filter(([, q]) => Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1)
          .map(([b]) => a + ' and ' + b),
      );
      return [...outside, ...over];
    });
  // Words of the world and words of the page that lie over each other, by more than the thickness of a stroke.
  const crossed = () =>
    now().page.evaluate(() => {
      const world = ['.waymark b', '.waymark small', '.fanfare', '#notice p', '#tags > div:not(.damage, .waymark)'],
        page = ['#unit', '#target', '.member', '#surroundings', '.stud', '#tracker', '.toast', '#chat', '#stick'],
        pads = ['#interact', '#guidance', '#casting', '#petbar', '#jump', '#more', '#actions button'],
        seen = (sel) =>
          [...document.querySelectorAll(sel)]
            .filter((el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && el.offsetWidth)
            .map((el) => ({ sel, el, r: el.getBoundingClientRect() })),
        words = world.flatMap(seen),
        all = [...words, ...[...page, ...pads].flatMap(seen)];
      return words.flatMap(({ sel, el, r }, i) => [
        ...(Math.min(r.left, r.top + 40, innerWidth - r.right, innerHeight - r.bottom) < -1
          ? [sel + ' leaves the page'] : []),
        ...all
          .slice(i + 1)
          .filter((o) => !(el.closest('.waymark') && o.el.closest('.waymark')))
          .filter((o) => Math.min(r.right, o.r.right) - Math.max(r.left, o.r.left) > 5)
          .filter((o) => Math.min(r.bottom, o.r.bottom) - Math.max(r.top, o.r.top) > 5)
          .map((o) => sel + ' and ' + o.sel + ': ' + el.textContent + ' / ' + o.el.textContent.slice(0, 30)
            + ' at ' + [r, o.r].map((b) => [b.left, b.top, b.right, b.bottom].map(Math.round))),
      ]);
    });
  // Buttons that a thumb finds without scrolling: inside the page and not under anything.
  const reachable = async (...names) => {
    const { page } = now(),
      { width, height } = page.viewportSize();
    for (const name of names) {
      const seen = await page.evaluate((name) => {
        const all = [...document.querySelectorAll('#desk .window button')],
          b = all.find((b) => b.textContent.includes(name));
        if (!b) return 'missing';
        const r = b.getBoundingClientRect(),
          hit = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2);
        return r.top >= 0 && r.bottom <= innerHeight + 1 && b.contains(hit) ? 'seen' : 'out of reach';
      }, name);
      assert.equal(seen, 'seen', name + ' at ' + width + 'x' + height);
    }
  };
  // Look twenty times a second at everything that floats over the heads. What is printed over something else,
  // over the frames or outside the page is counted.
  const lookAtWords = () =>
    now().page.evaluate(() => {
      const seen = (window.words = { looks: 0, crossed: 0, hidden: 0, plate: 0 });
      setInterval(() => {
        const low = (s) => document.querySelector(s).getBoundingClientRect().bottom,
          roof = Math.max(low('#unit'), low('#target'));
        const list = [...document.querySelectorAll('#tags > div')]
          .filter((e) => !e.hidden && e.style.visibility !== 'hidden' && Number(e.style.opacity || 1) > 0.3)
          .map((e) => {
            const { left, right, top, bottom, height } = e.getBoundingClientRect();
            return { e, left, right, top: top + height * 0.11, bottom: bottom - height * 0.11 };
          });
        const share = (a, b) => {
          const w = Math.min(a.right, b.right) - Math.max(a.left, b.left),
            h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top),
            size = (r) => (r.right - r.left) * (r.bottom - r.top);
          return w > 0 && h > 0 ? (w * h) / Math.min(size(a), size(b)) : 0;
        };
        const flying = list.filter(({ e }) => e.classList.contains('damage'));
        seen.looks++;
        seen.crossed += flying.some((a, i) => flying.slice(i + 1).some((b) => share(a, b) > 0.12));
        seen.hidden += flying.some((a) => a.top < roof || a.left < 0 || a.right > innerWidth);
        const { focus } = window.realm;
        seen.plate += list.some(({ e, top }) => focus && top > 0 && e.textContent.includes(focus.name));
      }, 50);
    });

  return {
    async phone() {
      const quests = Object.fromEntries([0, 1, 2, 3].map((id) => [id, 0]));
      await start({ level: 8, job: 1, race: 1, pets: [1, 0, 0, 0, 0], pet: 0, coin: 3000 }, phone);
      const { page } = now();
      await party();
      await page.evaluate((quests) => Object.assign(window.realm.p.quests, quests), quests);
      const sizes = [
        [390, 844],
        [844, 390],
        [667, 375],
        [360, 640],
      ];
      // A fight with everything on the screen: friends, a pet, quests, an enemy, a refusal and things found.
      await page.evaluate(() => {
        const g = window.realm,
          foes = g.entities.filter((e) => e.kind === 'enemy' && e.zone === 0 && e.rank === 'normal'),
          room = (e) => Math.min(...foes.filter((o) => o !== e).map((o) => Math.hypot(o.x - e.x, o.z - e.z)));
        const foe = foes.sort((a, b) => room(b) - room(a))[0];
        Object.assign(g.p, { x: foe.x, z: foe.z + 14 });
        foe.max = foe.hp = 9000;
        g.focus = foe;
        g.engage(foe, g.p);
        g.auto = true;
        // Nobody falls while the screen is being measured.
        setInterval(() => (g.p.hp = Math.max(g.p.hp, 200)), 200);
      });
      await page.waitForSelector('.fighting#unit');
      assert.equal(await page.locator('.member').count(), 5, 'Four friends and a pet');
      for (const [width, height] of sizes) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(1200);
        await page.evaluate(() => {
          const g = window.realm;
          g.error('Another action is in progress.');
          for (const s of [0, 1]) g.events.item({ s, l: 8, q: 2, a: 1, j: 1 });
        });
        await page.waitForTimeout(400);
        assert.deepEqual(await faults(), [], 'A fight at ' + width + 'x' + height);
        if (width === 390 || width === 844) await shot('crowd-' + width);
      }
      await page.evaluate(() => {
        const g = window.realm;
        g.hurt(g.focus, 1e6);
        g.clear();
      });
      console.log('Friends, pet, quests, enemy and messages find room on four phones');

      // Whatever a window asks for can be pressed at once, however low the screen.
      for (const [width, height] of sizes.slice(0, 3)) {
        await page.setViewportSize({ width, height });
        await visit(6);
        await page.tap('#interact');
        await title('Dungeon');
        await reachable('Enter');
        await closeAll();
        await visit('Flight trainer');
        await page.tap('#interact');
        await page.waitForSelector('.flights');
        await reachable('Farewell');
        if (width === 844)
          await reachable(...(await page.locator('.flights button b').allTextContents()));
        await fits('Flights');
        if (width === 844) await shot('crowd-flights');
        await closeAll();
      }
      await start({ level: 1 }, { ...phone, viewport: { width: 844, height: 390 } });
      await visit('Warden');
      await now().page.tap('#interact');
      await now().page.waitForSelector('#desk .window');
      await reachable('Accept');
      // Nobody is offered a talk that is already going on.
      await now().page.waitForSelector('#interact', { state: 'hidden' });
      console.log('Accept, Enter, Farewell and all six flights lie under a thumb');
    },

    // The sign that leads the way, the names over the heads, praise, refusals and all that has a frame: whichever way
    // the hero looks, no writing lies over any other, and nothing is cut off by the edge of the page.
    async signs() {
      const sizes = { small: [[390, 844], [667, 375], [768, 1024]], wide: [[1280, 800]] },
        quests = Object.fromEntries([0, 1, 2, 3].map((id) => [id, 0]));
      let looks = 0;
      for (const [kind, list] of Object.entries(sizes)) {
        const hero = { level: 9, job: 1, race: 1, pets: [1, 0, 0, 0, 0], pet: 0, x: -2, z: 6 };
        await start(hero, kind === 'small' ? phone : undefined);
        const { page } = now();
        await page.evaluate((quests) => {
          Object.assign(window.realm.p.quests, quests);
          window.realm.p.follow.quest = 0;
        }, quests);
        // What a day in the village may tell, one thing after the other.
        const told = [
          (g) => g.error('Another action is in progress.'),
          (g) => g.events.done({ name: 'A brewer\'s favor for the old mill', xp: 420 }),
          (g) => g.events.level(10),
          (g) => g.log('You feel rested.'),
        ];
        for (const [width, height] of list) {
          await page.setViewportSize({ width, height });
          await page.waitForTimeout(1200);
          for (const tell of told) {
            await page.evaluate('(' + tell + ')(window.realm)');
            // Praise springs open wider than it is.
            await page.waitForTimeout(500);
            for (let n = 0; n < 12; n++) {
              await page.evaluate((yaw) => (window.realm.yaw = yaw), (n * Math.PI) / 6);
              // Names glide to their places: a third of a second, and at least six pictures.
              await page.evaluate(async () => {
                const from = performance.now();
                for (let i = 0; i < 6 || performance.now() - from < 350; i++) await new Promise(requestAnimationFrame);
              });
              assert.deepEqual(await crossed(), [], 'At ' + width + 'x' + height + ', view ' + n);
              looks++;
            }
          }
          await shot('signs-' + width);
        }
      }
      console.log('The sign, the names and the news keep clear of all writing in ' + looks + ' looks at four sizes');
    },

    async crowd() {
      await start({ level: 12, job: 1, race: 1, pets: [1, 0, 0, 0, 0], pet: 0 });
      const { page } = now();
      await party();
      await page.waitForFunction(() => document.querySelectorAll('.member').length === 5);
      const left = { c: 'Character', l: 'Quests', k: 'Spells', n: 'Talents', p: 'Pets' };
      for (const [k, name] of Object.entries(left)) {
        await key(k);
        await title(name);
        const covered = await page.evaluate(() => {
          const box = (sel) => [...document.querySelectorAll(sel)].map((el) => el.getBoundingClientRect());
          return box('.member').filter((m) =>
            box('#desk .window').some(
              (w) => m.left < w.right && m.right > w.left && m.top < w.bottom && m.bottom > w.top,
            ),
          ).length;
        });
        assert.equal(covered, 0, name + ' lies over ' + covered + ' friends');
        await closeAll();
      }
      console.log('Windows open beside the friends');

      // Every great name can be read, and the wings of its frame stay behind the name and the face.
      const cut = await page.evaluate(async (name) => {
        const { species } = await import(name),
          faults = [],
          e = window.realm.entities.find((e) => e.kind === 'enemy' && window.realm.live(e)),
          before = { ...e };
        for (const { name, rank } of Object.values(species)) {
          if (!rank || rank === 'normal') continue;
          Object.assign(e, { name, rank, level: 20 });
          window.realm.focus = e;
          const b = document.querySelector('#target b');
          while (b.textContent !== name) await new Promise((resolve) => setTimeout(resolve, 20));
          const face = document.querySelector('#targetFace').getBoundingClientRect(),
            wings = getComputedStyle(document.querySelector('#target .wings')).zIndex;
          if (b.scrollWidth > b.clientWidth || b.scrollHeight > b.clientHeight + 1)
            faults.push(name + ' is cut');
          if (b.getBoundingClientRect().right > face.left) faults.push(name + ' runs under the face');
          if (!(Number(wings) < 0)) faults.push('The wings lie over ' + name);
        }
        Object.assign(e, before);
        window.realm.focus = null;
        return faults;
      }, part('bestiary'));
      assert.deepEqual(cut, []);
      console.log('Every great name fits its frame');

      // News and praise at once: the sun over the praise needs about a hundred points of its own.
      await page.evaluate(() => {
        const g = window.realm;
        g.events.feat({ name: 'Deep Pockets', text: 'Carry 10 silver.' });
        window.telling = setInterval(() => g.say('Your Homeward Lantern is lit for Bellwick'), 300);
      });
      await page.waitForSelector('.fanfare.feat', { timeout: 20000 });
      await page.waitForTimeout(700);
      const between = await page.evaluate(() => {
        clearInterval(window.telling);
        const line = document.querySelector('#notice p').getBoundingClientRect(),
          praise = document.querySelector('.fanfare.feat').getBoundingClientRect();
        return praise.top - line.bottom;
      });
      assert(between >= 95, 'The sun of the praise lies over the news: ' + between);
      console.log('News and praise at once passed');
    },

    async words() {
      // Four enemies around the hero, and a blow four times a second.
      await start({ level: 8, job: 0 });
      const { page } = now();
      await page.evaluate(() => {
        const g = window.realm,
          { p } = g,
          away = (e) => Math.hypot(e.x - p.x, e.z - p.z),
          foes = g.entities.filter((e) => e.kind === 'enemy' && e.rank === 'normal' && e.zone === 0);
        const [first] = foes.sort((a, b) => away(b) - away(a));
        Object.assign(p, { x: first.x, z: first.z + 3 });
        const four = foes.sort((a, b) => away(a) - away(b)).slice(0, 4);
        four.forEach((e, i) => {
          Object.assign(e, { x: p.x + [2, -1.8, 1, -3][i], z: p.z - [1.6, 1.4, 2.4, 0.4][i] });
          e.max = e.hp = 3000;
          g.engage(e, p);
        });
        g.focus = first;
        let i = 0;
        setInterval(() => {
          p.hp = Math.max(p.hp, 200);
          const e = four[++i % 4],
            blow = { kind: 'hit', by: 'me', crit: i % 5 === 0 };
          g.effect(e, String(7 + ((i * 37) % 160)), 0xfff1a0, null, blow);
          if (i % 2) g.effect(e, ['Dodge', 'Parry', 'Immune'][i % 3], 0xffffff, null, { kind: 'text' });
          else g.effect(p, '-' + (9 + (i % 30)), 0xff5a48, null, { kind: 'wound', me: true });
        }, 260);
      });
      await page.waitForTimeout(1000);
      await lookAtWords();
      await page.waitForTimeout(9000);
      let seen = await page.evaluate(() => window.words);
      assert(seen.looks > 40, 'Too few looks: ' + seen.looks);
      assert(seen.crossed < seen.looks * 0.25, 'Words over words: ' + JSON.stringify(seen));
      assert(seen.hidden < seen.looks * 0.05, 'Words under the frames: ' + JSON.stringify(seen));
      await shot('words');
      console.log('Words over four heads can be read, ' + seen.crossed + ' of ' + seen.looks + ' looks crossed');

      // A boss of many metres, from close by. His head is above the screen. His name and the blows are not.
      await start({ level: 14, job: 0, race: 1 });
      await party();
      await now().page.evaluate(() => {
        const g = window.realm,
          { p } = g;
        Object.assign(p, { x: 0, z: 8 });
        g.enter(6);
      });
      await now().page.waitForFunction(
        () => window.realm.dungeon && document.querySelector('#crossing').hidden,
      );
      await now().page.evaluate(() => {
        const g = window.realm,
          { p } = g,
          here = g.entities.filter((e) => e.kind === 'enemy' && e.zone === g.zone.id),
          tall = here.filter((e) => e.rank === 'boss').sort((a, b) => b.level - a.level || a.z - b.z)[0];
        for (const e of here) if (e.rank !== 'boss') e.until = 1e9;
        Object.assign(p, { x: tall.x, z: tall.z + 4 });
        g.yaw = 0;
        g.focus = tall;
        let i = 0;
        setInterval(() => {
          p.hp = Math.max(p.hp, 200);
          Object.assign(tall, { hp: tall.max, x: p.x, z: p.z - 4 });
          g.yaw = 0;
          const blow = { kind: 'hit', by: 'me', crit: ++i % 6 === 0 };
          g.effect(tall, String(20 + (i % 70)), 0xfff1a0, null, blow);
        }, 300);
      });
      await now().page.waitForTimeout(1500);
      await lookAtWords();
      await now().page.waitForTimeout(6000);
      seen = await now().page.evaluate(() => window.words);
      assert(seen.plate > seen.looks * 0.85, 'The name of a tall boss is gone: ' + JSON.stringify(seen));
      assert(seen.hidden < seen.looks * 0.05, 'Blows under the frames: ' + JSON.stringify(seen));
      await shot('tall');
      console.log('The name of a tall boss and every blow stay in view');
    },

    async voices() {
      // Every hero cries out with his own voice, also where the paintings show the other sex.
      // The worker answers with one sound at a time. Its name is written on the record, and read when it is played.
      const overheard = () =>
        now().page.evaluate(() => {
          window.played = [];
          const names = new WeakMap(),
            { createBuffer } = BaseAudioContext.prototype,
            { start } = AudioBufferSourceNode.prototype;
          let answer;
          Object.defineProperty(Worker.prototype, 'onmessage', {
            set(hear) {
              this.addEventListener('message', (e) => {
                answer = e.data.sound;
                hear(e);
                answer = null;
              });
            },
          });
          BaseAudioContext.prototype.createBuffer = function (...size) {
            const buffer = createBuffer.apply(this, size);
            if (answer) names.set(buffer, answer);
            return buffer;
          };
          AudioBufferSourceNode.prototype.start = function (...when) {
            window.played.push(names.get(this.buffer) ?? '');
            return start.apply(this, when);
          };
        });
      for (const [race, woman] of [[0, true], [1, false], [0, false]]) {
        await begin({ level: 5, race, woman }, {}, async () => {
          await watched();
          await overheard();
        });
        await now().page.waitForFunction(() => window.realm?.time > 1);
        await now().page.evaluate(() => window.realm.die());
        const cry = await now().page.waitForFunction(() =>
          window.played.find((name) => /man\.death$/.test(name)),
        );
        assert.equal(await cry.jsonValue(), woman ? 'voice.woman.death' : 'voice.man.death');
      }
      console.log('Men and women have voices of their own');
    },

    async entry() {
      // While somebody looks at the menu, the land of his hero is already being built, and he finds it ready.
      const enter = async (wait) => {
        await freshPage();
        const { page } = now();
        await page.fill('#name', 'Eira');
        await wait(page);
        await page.click('#enter');
        // From here on the page has to breathe. How long the sound card takes at the first click is not ours.
        await page.waitForSelector('#crossing:not([hidden])');
        await page.evaluate(() => {
          window.longest = 0;
          let last = performance.now();
          requestAnimationFrame(function look(at) {
            window.longest = Math.max(window.longest, at - last);
            last = at;
            requestAnimationFrame(look);
          });
        });
        const from = Date.now();
        await page.waitForSelector('#play:not([hidden])');
        await page.waitForSelector('#crossing', { state: 'hidden' });
        return [Date.now() - from, await page.evaluate(() => window.longest)];
      };
      const [cold, block] = await enter(() => {});
      assert(block < 900, 'The page stood still for ' + Math.round(block) + ' ms');
      const [warm] = await enter((page) => page.waitForTimeout(15000));
      assert(warm < cold * 0.6, 'The time in the menu was wasted: ' + warm + ' of ' + cold + ' ms');
      console.log('Entering took ' + cold + ' ms at once and ' + warm + ' ms after a look at the menu');
    },
  };
};
