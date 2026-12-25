// The wide land on the maps: looked at from far and near with the mouse, the wheel, taps and two fingers, a
// quest in a village kilometres away followed there and back, and no word on any map over another. A section
// for _check_embervale.cjs, which hands over its tools.
const assert = require('node:assert/strict');
module.exports = (tools, now) => {
  const { begin, key, click, closeAll, fits, shot, part, title } = tools;
  // The running game, and everything that is written on the large map in one drawing: [words, corners].
  const watched = () =>
    now().page.evaluate(async (name) => {
      const { Realm } = await import(name),
        { tick } = Realm.prototype,
        pen = CanvasRenderingContext2D.prototype,
        { fillText, fillRect, rotate } = pen;
      Realm.prototype.tick = function (...args) {
        window.realm = this;
        return tick.apply(this, args);
      };
      window.written = [];
      pen.fillText = function (words, x, y) {
        if (this.canvas.id === 'atlas') {
          const m = this.measureText(words),
            t = this.getTransform(),
            points = [[x - m.actualBoundingBoxLeft, y - m.actualBoundingBoxAscent],
              [x + m.actualBoundingBoxRight, y + m.actualBoundingBoxDescent],
              [x - m.actualBoundingBoxLeft, y + m.actualBoundingBoxDescent],
              [x + m.actualBoundingBoxRight,
                y - m.actualBoundingBoxAscent]].map(([a, b]) => t.transformPoint({ x: a, y: b })),
            xs = points.map((q) => q.x),
            ys = points.map((q) => q.y);
          if (this.globalAlpha > 0.1)
            window.written.push([String(words), Math.min(...xs), Math.min(...ys), Math.max(...xs),
              Math.max(...ys)]);
        }
        return fillText.call(this, words, x, y);
      };
      // The last thing that is turned is the arrow of the hero.
      pen.rotate = function (angle) {
        const { e, f } = this.getTransform();
        if (this.canvas.id === 'atlas') window.arrow = [e, f];
        return rotate.call(this, angle);
      };
      // Every drawing of the large map begins with its whole ground.
      pen.fillRect = function (x, y, w, h) {
        if (this.canvas.id === 'atlas' && !x && !y && w === this.canvas.width && this.fillStyle === '#24351f')
          window.written = [];
        return fillRect.call(this, x, y, w, h);
      };
    }, part('simulation'));
  const start = async (hero, options) => {
    await begin(hero, options, watched);
    await now().page.waitForFunction(() => window.realm?.time > 0.3 && window.realm.world.open, null,
      { timeout: 60000 });
  };
  const map = () =>
    now().page.evaluate(() => {
      const pressed = document.querySelector('.mapbar [aria-pressed=true]');
      return { step: pressed?.dataset.step, name: pressed?.textContent };
    });
  const settled = async (step) => {
    const { page } = now();
    await page.waitForFunction(
      (s) => document.querySelector('.mapbar [aria-pressed=true]')?.dataset.step === s,
      step,
    );
    await page.waitForTimeout(1600);
  };
  // Words over words, in points of the canvas. Letters that follow a river touch each other on purpose.
  const crossed = () =>
    now().page.evaluate(() => {
      // The number of a quest fills a disc that is half as large again as its digit.
      const words = window.written.map((e) => {
          if (!/^[\d!?]$/.test(e[0])) return e;
          const [x, y, r] = [(e[1] + e[3]) / 2, (e[2] + e[4]) / 2, (e[4] - e[2]) * 0.8];
          return [e[0], x - r, y - r, x + r, y + r];
        }).filter(([w]) => w.length > 1 || /[\d!?]/.test(w)),
        k = document.querySelector('#atlas').width / document.querySelector('#atlas').clientWidth;
      const [x, y] = window.arrow;
      words.push(['the arrow of the hero', x - 7 * k, y - 8 * k, x + 7 * k, y + 8 * k]);
      return words.flatMap(([a, l, t, r, b], i) =>
        words.slice(i + 1)
          .filter(([w, x, y, X, Y]) => Math.min(r, X) - Math.max(l, x) > 1.5 * k
            && Math.min(b, Y) - Math.max(t, y) > 1.5 * k && w !== a)
          .map(([w]) => a + ' and ' + w));
    });
  // The smallest writing on the map, in points of the page.
  const smallest = () =>
    now().page.evaluate(() => {
      const c = document.querySelector('#atlas');
      return Math.min(...window.written.filter(([w]) => w.length > 2).map(([, , t, ,
        b]) => ((b - t) * c.clientWidth) / c.width));
    });
  // A hero who has walked through eight lands, and a letter for somebody in a village three kilometres away
  // or more.
  const travelled = () =>
    now().page.evaluate(async ([discovery, roads]) => {
      const { behold } = await import(discovery),
        { finderOf } = await import(roads),
        g = window.realm,
        { made } = g.world,
        finder = finderOf(made),
        towns = made.lands.map((l) => ({ x: l.town[0], z: l.town[1], id: l.id })),
        ways = towns.map((t) => [t, finder.find(g.p, t)]).sort((a, b) => a[1].long - b[1].long);
      for (const [, way] of ways.slice(0, 8))
        for (const [x, z] of way.points) if (x < -90 || x > 450 || z < -270 || z > 90) behold(g.p,
          x, z, g.world);
      const [{ id }] = ways.find(([, way]) => way.long > 3200),
        { x, z, name } = g.world.village(id).folk[0],
        who = { id: 'letter', name, x, z, zone: 'g:' + id, land: 'g:' + id },
        q = { ...g.jobs[0], id: g.jobs.length, name: 'Letters from Home', task: 'Bring the letters.',
          short: 'Letters', brief: '',
          kind: 'visit', need: 1, zone: who.zone, land: who.zone, after: null, giver: who, receiver: who,
            trophy: null };
      g.jobs.push(q);
      g.p.quests[q.id] = 0;
      g.p.level = 40;
      g.p.mount = 2;
      return { quest: q.id, land: g.world.card(who.land).name, name };
    }, [part('discovery'), part('roadbook')]);
  // Time passes quickly while he runs. Nothing that lives beside the road may stop him.
  const run = async () => {
    const { page } = now();
    for (let n = 0; n < 240; n++) {
      const left = await page.evaluate(() => {
        const g = window.realm;
        for (let k = 0; k < 40 && g.destination; k++) {
          Object.assign(g.p, { hp: 5000, riding: true, corpse: null });
          g.tick(0.06, { forward: 0, side: 0 });
        }
        return !!g.destination;
      });
      if (!left) return;
      await page.waitForTimeout(15);
    }
    assert.fail('He never arrives');
  };
  const sign = () => now().page.locator('.waymark').textContent();

  // Out to the one who waits for the letter and home to the inn, by nothing but keys and mouse, or by taps.
  // The map is open, with the quest in its list.
  const journey = async ({ quest, land, name }, tap, tag) => {
    const { page } = now(),
      hit = (el) => (tap ? el.tap() : el.click()),
      named = (words) => page.getByRole('button', { name: words, exact: true }).first();
    // The number of the quest makes it the one that leads the way.
    if (await page.evaluate((id) => window.realm.followed?.id !== id, quest))
      await hit(page.locator(`.entries [data-at="pin:${quest}"]`));
    if (!(await page.locator('.entries .far b').count()))
      await hit(page.locator(`.entries [data-at="name:${quest}"]`));
    assert.match(await page.locator('.entries .far b').textContent(), /^[NSEW]{1,2} · \d\.\d km$/);
    await hit(named('Run there'));
    await page.waitForFunction(() => window.realm.destination);
    await page.waitForTimeout(400);
    assert.match(await sign(), /^\d\.\d km$/);
    await shot('roads-out' + tag);
    await run();
    const there = await page.evaluate((id) => {
      const g = window.realm,
        { receiver } = g.jobs[id];
      return Math.hypot(g.p.x - receiver.x, g.p.z - receiver.z);
    }, quest);
    assert(there < 6, name + ' is ' + there.toFixed(1) + ' m away');
    await page.waitForTimeout(500);
    assert.match(await page.textContent('#region'), new RegExp('^' + land));
    await shot('roads-there' + tag);
    // Home again: a button in the map, a line, a sign with a house, and it ends at the door of the inn.
    if (tap) await page.tap('#mini');
    else await key('m');
    await title('World map');
    assert.deepEqual(await map(), { step: 'land', name: land }, 'Out in the land the map opens at that land');
    await hit(named('Lead me home'));
    assert.equal(await page.locator('.foot.ways [aria-pressed=true]').textContent(), 'Stop leading me home');
    assert.match(await page.locator('.entry.home .far b').textContent(), /^[NSEW]{1,2} · \d\.\d km$/);
    await page.waitForTimeout(900);
    await fits('World map');
    await shot('roads-home' + tag);
    await hit(page.locator('.entry.home .run'));
    await page.waitForFunction(() => window.realm.destination);
    await page.waitForTimeout(500);
    assert.match(await sign(), /^⌂\d\.\d km$/);
    await run();
    await page.waitForFunction(() => !window.realm.homeward);
    const left = await page.evaluate(() => {
      const { p, homeInn } = window.realm;
      return Math.hypot(p.x - homeInn.x, p.z - homeInn.z);
    });
    assert(left < 15, 'The inn is still ' + left.toFixed() + ' m away');
  };

  return {
    async roads() {
      // At a desk: keys, mouse and wheel.
      await start({});
      let { page } = now();
      const letter = await travelled(),
        { quest, land } = letter;
      await key('m');
      await title('World map');
      assert.deepEqual(await map(), { step: 'heart', name: 'Embervale' });
      // The pin of the quest leads the way, and the way is counted in kilometres of road.
      await page.locator(`.entries [data-at="name:${quest}"]`).click();
      await page.locator(`.entries [data-at="pin:${quest}"]`).click();
      if (!(await page.locator('.entries .far b').count()))
        await page.locator(`.entries [data-at="name:${quest}"]`).click();
      assert.match(await page.locator('.entries .far b').textContent(), /^[NSEW]{1,2} · \d\.\d km$/);
      // Three steps: by the buttons, by a press on a land, by the wheel.
      const box = async () => page.locator('#atlas').boundingBox();
      await page.click('[data-step=world]');
      await settled('world');
      assert.deepEqual(await crossed(), [], 'Words over words on the map of the world');
      assert((await smallest()) > 5.5, 'The smallest writing has ' + (await smallest()));
      await shot('roads-world');
      const [chosen, ...spot] = await page.evaluate(() => {
        const c = document.querySelector('#atlas'),
          r = c.getBoundingClientRect(),
          names = window.realm.world.made.lands.map((l) => l.name),
          [words, x, y, X, Y] = window.written.find(([w]) => names.some((n) => n.toUpperCase() === w));
        return [
          names.find((n) => n.toUpperCase() === words),
          r.left + (((x + X) / 2) * r.width) / c.width,
          r.top + (((y + Y) / 2) * r.height) / c.height,
        ];
      });
      await page.mouse.click(...spot);
      await settled('land');
      const near = await map();
      assert.equal(near.name, chosen, 'A press on a land shows it');
      assert.deepEqual(await crossed(), [], 'Words over words on the map of ' + near.name);
      await shot('roads-land');
      let r = await box();
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
      for (let n = 0; n < 24; n++) await page.mouse.wheel(0, 140);
      await settled('world');
      // Pushed about with the mouse, which is no press.
      const before = await page.evaluate(() => JSON.stringify(window.written.slice(0, 40)));
      await page.click('[aria-label="Look closer"]');
      await page.mouse.move(r.x + r.width / 2, r.y + r.height / 2);
      await page.mouse.down();
      await page.mouse.move(r.x + r.width / 2 - 120, r.y + r.height / 2 + 60, { steps: 6 });
      await page.mouse.up();
      await page.waitForTimeout(300);
      assert.notEqual(await page.evaluate(() => JSON.stringify(window.written.slice(0, 40))), before);
      assert.equal(await page.evaluate(() => window.realm.destination), null, 'A push sends nobody anywhere');
      await page.click('[data-step=heart]');
      await settled('heart');
      await journey(letter, false, '');
      // How long the window takes to open once everything has been painted.
      await page.waitForTimeout(2500);
      const spans = await page.evaluate(async () => {
        const list = [],
          tasks = [],
          watch = new PerformanceObserver((l) => l.getEntries().forEach((e) => tasks.push(e.duration)));
        watch.observe({ type: 'longtask' });
        const open = document.querySelector('#mapOpen');
        for (let n = 0; n < 5; n++) {
          const t = performance.now();
          open.click();
          await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
          list.push(performance.now() - t);
          await new Promise((r) => setTimeout(r, 250));
          document.querySelector('#desk .window .shut').click();
          await new Promise((r) => setTimeout(r, 150));
        }
        watch.disconnect();
        list.sort((a, b) => a - b);
        return { middle: list[2], slowest: list[4], task: Math.max(0, ...tasks) };
      });
      assert(spans.middle < 100, 'The map takes ' + spans.middle.toFixed() + ' ms to open');
      console.log('A quest', land, 'there and home; the map opens in', spans.middle.toFixed(),
        'ms, at most', spans.slowest.toFixed() + ', longest task', spans.task.toFixed());

      // In the six regions he comes to wherever he is sent, round the trees and rocks that the picture puts
      // there, over the bridges and not into their railings.
      await start({}, { viewport: { width: 1280, height: 800 } });
      ({ page } = now());
      const lost = await page.evaluate(async () => {
        const g = window.realm,
          { p } = g,
          still = { forward: 0, side: 0 },
          out = [];
        let n = 11;
        const dice = (list) => list[(n = (n * 16807) % 2147483647) % list.length];
        for (let zone = 0; zone < 6; zone++) {
          const all = ['npc', 'enemy', 'herb', 'ore'].flatMap((kind) => g.residents(kind, zone));
          for (let k = 0; k < 18; k++) {
            // The place, and not the beast, which walks on meanwhile.
            const [from, { name, x, z }] = [dice(all), dice(all)],
              to = { x, z },
              far = Math.hypot(from.x - to.x, from.z - to.z);
            g.clear();
            g.arriveAt(from.x + 1, from.z + 1);
            g.tick(0.05, still);
            g.route(to);
            for (let t = 0; t < far / 2 + 25 && g.destination; t += 0.06) {
              g.protection = g.time + 9;
              g.tick(0.06, still);
            }
            const left = Math.hypot(p.x - to.x, p.z - to.z);
            if (left > 5) out.push(`from ${from.name} to ${name} at ${x | 0}, ${z | 0}: ${left | 0} m are left`);
          }
          await new Promise((next) => setTimeout(next, 20));
        }
        return out;
      });
      assert.deepEqual(lost, [], 'Sent through the six regions, he does not arrive');

      // On phones: taps and two fingers.
      const phone = { isMobile: true, hasTouch: true };
      for (const [width, height] of [[390, 844], [667, 375], [768, 1024]]) {
        await start({}, { ...phone, viewport: { width, height } });
        ({ page } = now());
        const letter = await travelled();
        await page.tap('#mini');
        await title('World map');
        await page.waitForTimeout(500);
        for (const step of ['world', 'land', 'heart']) {
          await page.tap(`[data-step=${step}]`);
          await settled(step);
          if (step !== 'heart') assert.deepEqual(await crossed(), [],
            `Words over words, ${step} at ${width}x${height}`);
          await fits('World map');
          if (step !== 'heart') await shot('roads-' + step + '-' + width);
        }
        // Two fingers that come together see more of the land.
        const touch = await page.context().newCDPSession(page);
        await page.tap('[data-step=land]');
        await settled('land');
        r = await page.locator('.spread').boundingBox();
        const [cx, cy] = [r.x + r.width / 2, r.y + r.height / 2],
          fingers = (gap) => [{ x: cx - gap, y: cy, id: 1 }, { x: cx + gap, y: cy, id: 2 }];
        await touch.send('Input.dispatchTouchEvent',
          { type: 'touchStart', touchPoints: fingers(r.width * 0.4) });
        for (let gap = 0.38; gap > 0.05; gap -= 0.03)
          await touch.send('Input.dispatchTouchEvent',
            { type: 'touchMove', touchPoints: fingers(r.width * gap) });
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await settled('world');
        assert.equal(await page.evaluate(() => window.realm.destination), null, 'Two fingers are no press');
        await touch.detach();
        if (width === 390) await journey(letter, true, '-390');
      }
      console.log('The map of the world, of a land and of the six regions on four screens passed');
    },
  };
};
