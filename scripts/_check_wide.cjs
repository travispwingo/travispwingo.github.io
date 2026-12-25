// A day in the wide land, played from the outside: out of Bellwick through its west gate, along the road to the first
// village, an errand taken there, found on the map, done and paid, and home again. Once at a desk with keys and mouse,
// where he walks home, and once on a phone with taps, where he flies; each day in a world of its own. A section for
// _check_embervale.cjs, which hands over its tools.
//   WORLDS=7,8 node scripts/_check_embervale.cjs --wide     the same two days in other worlds
const assert = require('node:assert/strict');
const [desk, phone = desk] = (process.env.WORLDS ?? '904117,31877').split(',').map(Number);

module.exports = (tools, now) => {
  const { begin, key, title, says, saved, opened, closeAll, fits, shot, part } = tools;
  const ask = (...a) => now().page.evaluate(...a);
  const wait = (ms) => now().page.waitForTimeout(ms);
  // The game and the writing on its map are only looked at. It is played by keys, clicks and taps, except for the few
  // steps to whoever asks for help.
  const watched = () =>
    ask(async (name) => {
      const { Realm } = await import(name),
        { tick } = Realm.prototype,
        pen = CanvasRenderingContext2D.prototype,
        { fillText } = pen;
      Realm.prototype.tick = function (...a) {
        window.realm = this;
        return tick.apply(this, a);
      };
      window.written = {};
      pen.fillText = function (words, x, y) {
        if (this.canvas.id === 'atlas') {
          const at = this.getTransform().transformPoint({ x, y });
          window.written[words] = [at.x / this.canvas.width, at.y / this.canvas.height];
        }
        return fillText.call(this, words, x, y);
      };
    }, part('simulation'));
  const state = () =>
    ask(() => {
      const g = window.realm,
        { p, focus } = g,
        [job] = g.errands,
        near = g.nearby();
      return { x: p.x, z: p.z, busy: !!g.casting, fallen: !!p.corpse,
        foe: g.fighting && focus?.kind === 'enemy' && g.live(focus),
        worth: !!near && !!(near.drops || near.engaged || g.wants(near)),
        done: !!job && g.progress(job) >= job.need };
    });
  // On the road time passes quickly, and nothing that lives beside it may stop him. All else takes as long as it takes.
  const travel = async () => {
    for (let n = 0; n < 300; n++) {
      const left = await ask(() => {
        const g = window.realm;
        for (let k = 0; k < 20 && (g.destination || g.flight); k++) {
          Object.assign(g.p, { hp: g.maxOf(g.p), corpse: null });
          g.tick(0.06, { forward: 0, side: 0 });
        }
        return !!(g.destination || g.flight);
      });
      if (!left) return wait(900);
      await wait(15);
    }
    assert.fail('He never arrives');
  };
  // Along the road with W, and A and D to turn, until `there`.
  const walk = async (points, there) => {
    const { keyboard } = now().page,
      began = Date.now();
    let i = 0,
      turned = null;
    await keyboard.down('w');
    while (!(await ask(there))) {
      assert(Date.now() - began < 60000 && i < points.length, 'He does not find through the gate');
      const [far, off] = await ask(([x, z]) => {
          const { p, playerYaw } = window.realm,
            turn = Math.atan2(x - p.x, z - p.z) - playerYaw;
          return [Math.hypot(x - p.x, z - p.z), turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI))];
        }, points[i]),
        k = off > 0.07 ? 'a' : off < -0.07 ? 'd' : null;
      if (far < 5) i++;
      if (k !== turned) {
        if (turned) await keyboard.up(turned);
        if (k) await keyboard.down(k);
        turned = k;
      }
      await wait(30);
    }
    if (turned) await keyboard.up(turned);
    await keyboard.up('w');
  };

  async function day(world, tap) {
    const tag = tap ? '-phone' : '',
      viewport = tap ? { width: 390, height: 844 } : { width: 1280, height: 800 };
    await begin({ seed: world, level: 8, hour: 9 }, { viewport, ...(tap && { isMobile: true, hasTouch: true }) },
      watched);
    const { page } = now(),
      hit = (el) => (tap ? el.tap() : el.click()),
      named = (words) => page.getByRole('button', { name: words, exact: true }).first(),
      act = () => (tap ? page.tap('#interact', { timeout: 2000 }).catch(() => {}) : key('f')),
      strike = (n) => (tap ? page.locator('#actions button').nth(n).tap() : key(String(n + 1))),
      openMap = async () => {
        // A press too many talks to whoever stands beside it.
        if (await opened()) await closeAll();
        await (tap ? page.tap('#mini') : key('m'));
        await title('World map');
      };
    await page.waitForFunction(() => window.realm?.world.open, null, { timeout: 60000 });
    const before = await saved(),
      { name: land, town, square, points } = await ask(async (book) => {
        const { finderOf } = await import(book),
          g = window.realm,
          v = g.world.village('g:0');
        return { name: g.world.card('g:0').name, town: v.name, square: [v.square.x, v.square.z],
          points: finderOf(g.world.made).find(g.p, v.square).points };
      }, part('roadbook'));

    // The name of the first village on the map of its land is a way there. At a desk he goes through the gate himself.
    if (!tap) {
      await walk(points, () => window.realm.p.x < -96);
      await shot('wide-gate');
    }
    await openMap();
    await hit(page.locator('[data-step=land]'));
    await page.waitForFunction((words) => window.written[words], land.toUpperCase());
    await wait(1600);
    await shot('wide-name' + tag);
    const box = await page.locator('#atlas').boundingBox(),
      [u, v] = await ask((words) => window.written[words], land.toUpperCase());
    await (tap ? page.touchscreen : page.mouse)[tap ? 'tap' : 'click'](box.x + u * box.width, box.y + v * box.height);
    await page.waitForFunction(() => window.realm.destination);
    await closeAll();
    await travel();
    const { x, z } = await state();
    assert(Math.hypot(x - square[0], z - square[1]) < 40, `${town} is not reached`);
    await says('#region', land);
    await shot('wide-village' + tag);

    // Somebody there has a gold mark, and work to be done out in the land.
    const asked = await ask(([x, z]) => {
      const g = window.realm,
        work = (e) => ['spot', 'kill', 'drop'].indexOf(g.business(e)[0].q.kind),
        [who] = g.around.filter((e) => e.kind === 'npc' && Math.hypot(e.x - x, e.z - z) < 60 &&
          g.questMark(e) === '!' && work(e) >= 0).sort((a, b) => work(a) - work(b));
      if (!who) return null;
      const { q } = g.business(who)[0];
      g.route(who, true);
      return { id: q.id, name: who.name, errand: q.name, kind: q.kind, need: q.need, here: q.receiver.kind === 'spot' };
    }, square);
    assert(asked, 'Nobody in ' + town + ' has work');
    // Whoever is walked up to begins to talk.
    await travel();
    await page.waitForSelector('#desk .window');
    await says('#desk .content', asked.errand);
    await shot('wide-errand' + tag);
    if (!(await named('Accept Quest').count())) await hit(page.locator('.option').filter({ hasText: asked.errand }));
    await hit(named('Accept Quest'));
    await says('#tracker', asked.errand);
    await closeAll();

    // Its number stands on the map, and a button leads the way.
    await openMap();
    await fits('World map');
    const entry = page.locator('.entry').filter({ hasText: asked.errand });
    assert.match(await entry.locator('.far b').textContent(), /^[NSEW]{1,2} · /);
    await shot('wide-map' + tag);
    await hit(entry.getByRole('button', { name: 'Run there' }));
    await closeAll();
    const began = Date.now();
    let falls = 0;
    for (let n = 0; !(await state()).done; n++) {
      assert(Date.now() - began < 150000, asked.errand + ' is not done: ' + (await page.textContent('#tracker')));
      // A press too many talks to whoever stands beside it.
      if (await opened()) await closeAll();
      const s = await state();
      if (s.fallen) {
        // The way back to the body, as for everybody.
        falls++;
        await act();
        await travel();
        await act();
      } else if (s.foe) await strike(n % 3);
      else if (s.worth) await act();
      else if (!s.busy) {
        await openMap();
        await hit(entry.getByRole('button', { name: 'Run there' }));
        await closeAll();
        await travel();
      }
      const loot = named('Take all');
      if (await loot.count()) await hit(loot);
      await wait(350);
    }
    await shot('wide-deed' + tag);

    // Paid by whoever asked for it. Some errands end where the work was, and what is found is read there at once.
    if (asked.here) await page.waitForSelector('#desk .parchment');
    else {
      await openMap();
      await hit(entry.getByRole('button', { name: 'Run there' }));
      await closeAll();
      await travel();
      await page.waitForSelector('#desk .window');
    }
    await says('#desk .content', asked.errand);
    if (!(await named('Complete Quest').count()))
      await hit(page.locator('.option').filter({ hasText: asked.errand }).first());
    await hit(named('Complete Quest'));
    await wait(800);
    await closeAll();
    const paid = await saved();
    // The next step of a longer tale may have begun with it.
    assert(!(asked.id in paid.story.open), 'The errand is still open');
    assert(paid.xp > before.xp || paid.level > before.level, 'Nobody has thanked the hero');
    assert(paid.coin > before.coin, 'Nobody has paid the hero');

    // Home: along the way that the map shows, or on the wings of the nearest trainer.
    await openMap();
    if (tap) {
      await hit(named('Find nearest flight trainer'));
      await travel();
      await page.waitForSelector('.flights');
      assert.match(await page.textContent('#region'), new RegExp('^' + land), 'The trainer of the village is not the nearest');
      if (await named('The six regions').count()) await hit(named('The six regions'));
      await fits(await page.locator('#desk .window').getAttribute('data-name'));
      await shot('wide-flight' + tag);
      await hit(page.locator('.flights button').filter({ hasText: 'Bellwick' }));
      await says('#guidance', 'Flying');
      await wait(2500);
      await shot('wide-wing' + tag);
    } else {
      await hit(named('Lead me home'));
      await hit(page.locator('.entry.home .run'));
      await closeAll();
    }
    await travel();
    await says('#region', 'Hearthvale');
    const left = await ask(() => {
      const { p, homeInn } = window.realm;
      return Math.hypot(p.x - homeInn.x, p.z - homeInn.z);
    });
    assert(left < (tap ? 40 : 15), 'The inn is still ' + left.toFixed() + ' m away');
    assert.equal(await opened(), 0);
    await shot('wide-home' + tag);
    console.log(`World ${world}: to ${town} in ${land}, ${JSON.stringify(asked.errand)} for ${asked.name}`,
      `(${asked.need} ${asked.kind}, ${falls} falls, ${paid.coin - before.coin} coins), and home`);
  }
  return {
    async wide() {
      await day(desk, false);
      await day(phone, true);
    },
  };
};
