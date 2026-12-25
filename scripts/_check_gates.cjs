// Out of each of the seven gates that lead into the open land, and home again, with the key W on a horse. Nothing
// stands in the way, the land is there before the hero is, and the heart is drawn no longer once he is far from it.
// The three southern gates look out over the sea and stay shut. And a browser that has no workers raises the same
// land by itself. Sections for _check_embervale.cjs.
const assert = require('node:assert/strict');

module.exports = ({ begin, part, key, says, shot }, now) => ({
  async gates() {
    await begin({ level: 20, stable: [0], x: -60, z: 0, hour: 12 });
    const { page } = now();
    // The rules and the scene as they run.
    await page.evaluate(async ([simulation, three]) => {
      const { Realm } = await import(simulation),
        { Object3D } = await import(three),
        { tick } = Realm.prototype,
        { updateMatrixWorld } = Object3D.prototype;
      Realm.prototype.tick = function (...args) {
        window.rules = this;
        this.invulnerable = true;
        return tick.apply(this, args);
      };
      Object3D.prototype.updateMatrixWorld = function (...args) {
        if (this.isScene && this.getObjectByName('heart')) window.stage = this;
        return updateMatrixWorld.apply(this, args);
      };
    }, [part('simulation'), part('lib/three.module.min')]);
    await page.waitForFunction(() => window.stage && window.rules?.world.open && !window.rules.waiting.length, null,
      { timeout: 60000 });
    // To a place, looking a way, as if he had ridden there.
    const put = async (x, z, dx, dz) => {
      await page.evaluate(([x, z, dx, dz]) => {
        const { p } = window.rules;
        Object.assign(p, { x, z });
        window.rules.yaw = Math.atan2(dx, -dz);
        window.rules.playerYaw = Math.PI - window.rules.yaw;
      }, [x, z, dx, dz]);
      await page.waitForFunction(() => window.rules.world.ready(window.rules.p.x, window.rules.p.z), null,
        { timeout: 30000 });
      await page.waitForTimeout(500);
    };
    const state = () => page.evaluate(() => {
      const { p, zone, world } = window.rules;
      return { x: p.x, z: p.z, zone: zone.id, ready: world.ready(p.x, p.z),
        heart: window.stage.getObjectByName('heart').visible };
    });
    // W, while the head is turned along the road as a hand on the mouse would.
    const ride = async (dx, dz, far) => {
      const from = await state();
      await page.evaluate(([dx, dz]) => {
        window.guide = setInterval(() => {
          const { p, world } = window.rules,
            road = world.road(p.x + dx * 9, p.z + dz * 9),
            [x, z] = Number.isFinite(road?.x) && road.d < 9 ? [road.x, road.z] : [p.x + dx * 9, p.z + dz * 9];
          window.rules.yaw = Math.atan2(x - p.x, p.z - z);
          window.rules.playerYaw = Math.PI - window.rules.yaw;
        }, 30);
      }, [dx, dz]);
      await page.keyboard.down('w');
      const since = Date.now();
      let at = from,
        moved = since;
      // Until he is far enough, or something has held him for two seconds.
      while (Date.now() - since < 14000 && Date.now() - moved < 2000 &&
        (at.x - from.x) * dx + (at.z - from.z) * dz < far) {
        await page.waitForTimeout(100);
        const next = await state();
        if (Math.hypot(next.x - at.x, next.z - at.z) > 0.1) moved = Date.now();
        at = next;
      }
      await page.keyboard.up('w');
      await page.evaluate(() => clearInterval(window.guide));
      return { ...at, gone: (at.x - from.x) * dx + (at.z - from.z) * dz };
    };
    const { GATES: gates } = await import('../embervale/land/stamp.js');
    await key('r');
    await says('#guidance', 'Riding');
    for (const { id, x, z, way: [dx, dz] } of gates) {
      await put(x - dx * 26, z - dz * 26, dx, dz);
      assert.equal(typeof (await state()).zone, 'number', id + ': he does not begin at home');
      const out = await ride(dx, dz, 62);
      assert(out.gone >= 60, id + ': he comes no farther than ' + [out.x, out.z].map(Math.round));
      assert.match(String(out.zone), /^g:/, id + ': the road does not lead out');
      assert(out.ready && out.heart, id + ': the land or the heart is missing at the gate, ' + JSON.stringify(out));
      await shot('gate-' + id.replace(' ', '-'));
      const home = await ride(-dx, -dz, 58);
      assert.equal(typeof home.zone, 'number', id + ': he does not come home but to ' + [home.x, home.z].map(Math.round));
    }
    // South there is water.
    for (const x of [0, 180, 360]) {
      await put(x, 62, 0, 1);
      const { z, zone } = await ride(0, 1, 60);
      assert(z < 96 && typeof zone === 'number', 'he rides into the sea at ' + x);
    }
    const [west] = gates;
    await put(west.x - 1500, west.z, -1, 0);
    await page.waitForFunction(() => !window.stage.getObjectByName('heart').visible, null, { timeout: 8000 });
    await put(west.x + 30, west.z, -1, 0);
    await page.waitForFunction(() => window.stage.getObjectByName('heart').visible, null, { timeout: 8000 });
    console.log('Seven gates out and home, three that stay shut, and a heart that rests when nobody sees it passed');
  },
  async handless() {
    await begin({ level: 20, x: 0, z: -262, hour: 12 }, {}, () => now().page.evaluate(() => {
      window.Worker = undefined;
    }));
    const { page } = now(),
      home = await page.textContent('#region');
    await page.keyboard.down('w');
    // The land has a name of its own, and he stands in it.
    await page.waitForFunction((home) => document.querySelector('#region').textContent !== home, home);
    await page.waitForTimeout(2000);
    await page.keyboard.up('w');
    await shot('handless');
    console.log('A browser without workers raises the land passed');
  },
});
