// The hero walks out: with the keys of a player from the square of Bellwick through the west gate to the first
// village of the open land, on a desk and on a phone. Nothing throws him, drops him or lets him sink. There he takes
// an errand with the key F, is saved into the one file, and comes back in a browser that knows nothing: the same
// place, the same errand.
const assert = require('node:assert/strict');

module.exports = ({ begin, freshPage, part, key, says, shot, saved, closeAll, exported, importHero }, now) => {
  // The rules as they run, and a note of every step that is none.
  const listen = () =>
    now().page.evaluate(async (simulation) => {
      const { Realm } = await import(simulation),
        { tick } = Realm.prototype;
      const log = (window.strides = { bad: [], frames: 0 });
      let was = null;
      Realm.prototype.tick = function (dt, input) {
        window.rules = this;
        tick.call(this, dt, input);
        const { p } = this,
          at = { x: p.x, z: p.z, y: this.height(p.x, p.z) };
        if (was) {
          if (Math.hypot(at.x - was.x, at.z - was.z) > 27 * dt + 0.3) log.bad.push('thrown at ' + [p.x, p.z]);
          if (Math.abs(at.y - was.y) > 1.7) log.bad.push('dropped at ' + [p.x, p.z]);
        }
        if (at.y < this.height.land(p.x, p.z) - 0.05) log.bad.push('in the ground at ' + [p.x, p.z]);
        if (this.swimming) log.bad.push('swims at ' + [p.x, p.z]);
        was = at;
        log.frames++;
      };
    }, part('simulation'));
  const wide = async () => {
    await listen();
    await now().page.waitForFunction(() => window.rules?.world.open && !window.rules.waiting.length, null, {
      timeout: 60000,
    });
  };
  const state = () =>
    now().page.evaluate(() => {
      const g = window.rules;
      return { x: g.p.x, z: g.p.z, yaw: g.yaw, zone: g.zone.id, errands: g.errands.map((q) => [q.id, g.progress(q)]) };
    });
  // Along a way as a hand does it: W, and the arrows to turn.
  async function walk(way, near = 4) {
    const { page } = now(),
      down = new Set();
    const hold = async (k, on) => {
      if (on === down.has(k)) return;
      down[on ? 'add' : 'delete'](k);
      await page.keyboard[on ? 'down' : 'up'](k);
    };
    const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    let best = Infinity,
      since = Date.now();
    for (let n = 0; n < way.length; ) {
      const s = await state(),
        here = [s.x, s.z],
        next = way[n + 1];
      if (far(here, way[n]) < near || (next && far(here, next) < far(way[n], next))) {
        n++;
        best = Infinity;
        since = Date.now();
        continue;
      }
      const left = far(here, way[n]);
      if (left < best - 0.3) [best, since] = [left, Date.now()];
      assert(Date.now() - since < 12000, 'the hero is stuck at ' + here + ' on his way to ' + way[n]);
      let turn = Math.atan2(way[n][0] - s.x, s.z - way[n][1]) - s.yaw;
      turn -= 2 * Math.PI * Math.round(turn / (2 * Math.PI));
      await hold('ArrowRight', turn > 0.09);
      await hold('ArrowLeft', turn < -0.09);
      await hold('w', Math.abs(turn) < 1.1);
      await page.waitForTimeout(30);
    }
    for (const k of [...down]) await hold(k, false);
  }
  const road = (from, to) =>
    now().page.evaluate(
      async ([finding, from, to]) => {
        const { wayfinder } = await import(finding),
          { world } = window.rules;
        return wayfinder(world.made).find(from, world.place(to)).points;
      },
      [part('wayfinding'), from, to],
    );

  return {
    async away() {
      for (const phone of [false, true]) {
        const small = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
        await begin({ level: 8, stable: [0], x: 0, z: 1, hour: 11 }, phone ? small : {});
        const { page } = now();
        await wide();
        // The phone only goes out of the gate and home again; the desk goes the whole way.
        const way = await road({ x: 0, z: 1 }, 'g:0:0');
        await key('r');
        await says('#guidance', 'Riding');
        const out = phone ? way.filter(([x]) => x > -170) : way;
        await walk(out);
        const there = await state();
        assert.equal(there.zone, 'g:0', 'he has not come out of the gate');
        await shot(phone ? 'away-phone' : 'away');
        if (phone) {
          await walk(out.toReversed());
          assert.equal((await state()).zone, 0, 'he has not come home');
        }
        assert.deepEqual(await page.evaluate(() => window.strides.bad), []);
        if (phone) continue;

        // Somebody has a gold mark. He walks up to him, and takes what is asked with the key.
        const giver = await page.waitForFunction(() => {
          const g = window.rules,
            far = (e) => Math.hypot(e.x - g.p.x, e.z - g.p.z);
          return g.around
            .filter((e) => typeof e.id === 'string' && e.kind === 'npc' && g.questMark(e) === '!')
            .sort((a, b) => far(a) - far(b))
            .map((e) => [e.id, e.x, e.z])[0];
        });
        const [id, x, z] = await giver.jsonValue();
        await walk([[x, z]], 2.6);
        const spoken = await page.evaluate(() => window.rules.nearby()?.id);
        assert.equal(spoken, id, 'the key F would speak to somebody else');
        await key('f');
        await page.waitForSelector('#desk .window[data-name=npc]');
        const accept = page.getByRole('button', { name: 'Accept Quest' });
        if (!(await accept.count())) await page.locator('.option.offer').first().click();
        await accept.click();
        await page.waitForFunction(() => window.rules.errands.length === 1);
        const before = await state(),
          kept = await saved();
        assert.deepEqual([kept.x, kept.z].map(Math.round), [before.x, before.z].map(Math.round));
        await closeAll();
        await key('Escape');
        const [hero] = await exported();
        await freshPage();
        await importHero(hero);
        await now().page.waitForSelector('#play:not([hidden])');
        await wide();
        const after = await state();
        assert.deepEqual(after.errands, before.errands);
        assert.equal(after.zone, before.zone);
        assert(Math.hypot(after.x - before.x, after.z - before.z) < 0.6, 'he comes back in another place');
      }
      console.log('Out of the west gate and home, an errand taken there, and the same place in an empty browser passed');
    },
  };
};
