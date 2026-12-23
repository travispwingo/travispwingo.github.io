// The camera, the controls, the body of the hero, and coming and going, played with real keys and a real mouse.
//   BASE_URL=http://127.0.0.1:4012 node scripts/_check_lens.cjs              everything
//   node scripts/_check_lens.cjs --keys --walls                              only these sections
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const url = (process.env.BASE_URL || 'http://127.0.0.1:4012') + '/embervale/';
const errors = [];
let browser, page;

// Start a journey, and keep hold of the realm and the camera of the running game.
async function begin(hero = {}, options = {}) {
  if (page) await page.context().close();
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...options });
  page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (e) => errors.push(e.stack));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto(url);
  await page.evaluate(async (hero) => {
    const { newHero } = await import('./save.js'),
      { stats } = await import('./realm.js');
    const p = { ...newHero('Syl', hero.race ?? 0, hero.job ?? 0, 333), level: 10, ...hero };
    p.hp = stats(p).health;
    p.mana = p.job ? stats(p).mana : 0;
    localStorage.setItem('embervale.heroes.1', JSON.stringify([p]));
  }, hero);
  await page.reload();
  await page.waitForSelector('#heroes button');
  await page.evaluate(async () => {
    const { Realm } = await import('./simulation.js'),
      T = await import('./lib/three.module.min.js');
    const { tick } = Realm.prototype,
      { lookAt, add } = T.Object3D.prototype;
    window.scenes = new Set();
    T.Object3D.prototype.add = function (...a) {
      if (this.isScene) window.scenes.add(this);
      return add.apply(this, a);
    };
    Realm.prototype.tick = function (dt, input) {
      window.realm = this;
      this.protection = this.time + 99;
      // While the test looks at somebody, nobody moves.
      window.watch?.();
      window.trail?.push([this.time, this.p.x, this.p.z, this.playerYaw, dt]);
      if (window.freeze) this.time += dt;
      else tick.call(this, dt, input);
    };
    T.Object3D.prototype.lookAt = function (...at) {
      if (this.isPerspectiveCamera && this.fov > 40) window.lens = this;
      return lookAt.apply(this, at);
    };
  });
  await page.click('#enter');
  await page.waitForFunction(() => window.realm && document.querySelector('#crossing').hidden);
  await wait(700);
}
const wait = (ms) => page.waitForTimeout(ms);
// Seconds of the game's own clock, which runs slower than ours on a busy computer.
const pass = async (s) => {
  const until = (await page.evaluate(() => window.realm.time)) + s;
  await page.waitForFunction((until) => window.realm.time >= until, until);
};
// Hold a key for a while. Answers how fast it moved the hero, in metres and in turns to the right a second, by the
// game's clock and only while he moved: a busy computer is slow to hear that the key is up again.
const hold = async (key, ms) => {
  await page.evaluate(() => (window.trail = []));
  await page.keyboard.down(key);
  await pass(ms / 1000);
  await page.keyboard.up(key);
  return page.evaluate(() => {
    // The body has already turned for the coming moment `dt`, while it still stands where the last one left it. The
    // middle of all steps counts: he gathers speed and comes to rest softly, and a key goes down in mid frame.
    const paces = [],
      turns = [],
      middle = (all) => (all.length ? all.sort((a, b) => a - b)[all.length >> 1] : 0);
    window.trail.forEach(([t, x, z, yaw, dt], i, all) => {
      if (!i) return;
      const [T, X, Z, Yaw] = all[i - 1],
        way = Math.hypot(x - X, z - Z),
        by = Yaw - yaw;
      if (way > 1e-4) paces.push(way / (t - T));
      if (Math.abs(by) > 1e-4) turns.push((by - 2 * Math.PI * Math.round(by / (2 * Math.PI))) / dt);
    });
    window.trail = null;
    return { pace: middle(paces), turn: middle(turns) };
  });
};
// Where the hero stands, which way his body faces (as a compass turn, north 0, growing to the right) and the view.
const read = () =>
  page.evaluate(() => {
    const g = window.realm,
      c = window.lens.position,
      turn = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
    return {
      x: g.p.x,
      z: g.p.z,
      body: turn(Math.PI - g.playerYaw),
      view: turn(g.yaw),
      far: Math.hypot(c.x - g.p.x, c.y - g.height(g.p.x, g.p.z) - 1.66, c.z - g.p.z),
      lens: [c.x, c.y, c.z],
      jump: g.jump,
      focus: g.focus?.name ?? null,
      auto: !!g.auto,
    };
  });
const put = async (x, z, yaw = 0) => {
  await wait(250);
  await page.evaluate(
    ([x, z, yaw]) => {
      const g = window.realm;
      g.clear();
      Object.assign(g.p, { x, z });
      g.yaw = yaw;
      g.playerYaw = Math.PI - yaw;
    },
    [x, z, yaw],
  );
  await wait(700);
};
const near = (a, b, by, what) => assert(Math.abs(a - b) <= by, what + ': ' + a.toFixed(3) + ', not ' + b.toFixed(3));
const open = [0, -40]; // a stretch of level road

const sections = {
  async keys() {
    await begin({ x: open[0], z: open[1] });
    await put(...open);
    // Forward and back along the same line. Backing up is slower, and nobody turns round for it.
    let a = await read();
    const run = await hold('KeyW', 1000);
    let b = await read();
    near(run.pace, 6, 0.3, 'a run, in metres a second');
    assert(a.z - b.z > 4 && Math.abs(b.x - a.x) < 0.2, 'W runs the way the body faces');
    const back = await hold('KeyS', 1000);
    a = await read();
    assert(a.z - b.z > 2, 'S steps back');
    near(back.pace, 3.8, 0.3, 'and slower than he runs');
    near(a.body, 0, 0.02, 'the body still faces north');
    near(a.view, 0, 0.02, 'and so does the view');
    // Q and E sidestep.
    const side = await hold('KeyE', 700);
    b = await read();
    assert(b.x - a.x > 2.5 && Math.abs(b.z - a.z) < 0.3, 'E steps to the right');
    assert(side.pace > 4 && side.pace < 6.3, 'at a good pace: ' + side.pace);
    near(b.body, 0, 0.02, 'facing north all the while');
    near((await hold('KeyQ', 700)).pace, side.pace, 0.3, 'Q does the same');
    assert(b.x - (await read()).x > 2.5, 'to the left');
    // A and D turn body and view together, on the spot.
    a = await read();
    const right = await hold('KeyD', 500);
    b = await read();
    near(right.turn, 3, 0.4, 'D turns to the right, half a turn a second');
    near(b.body, b.view, 0.05, 'the view turns with the body');
    near(b.x, a.x, 0.05, 'on the spot');
    near((await hold('KeyA', 500)).turn, -right.turn, 0.2, 'A turns back');
    // With the right button down the turning keys sidestep.
    await put(...open);
    a = await read();
    await page.mouse.move(640, 260);
    await page.mouse.down({ button: 'right' });
    await hold('KeyD', 600);
    await page.mouse.up({ button: 'right' });
    b = await read();
    assert(b.x - a.x > 2 && Math.abs(b.body) < 0.05, 'D sidesteps under the right button');
    // The hero runs on by himself until W or S is pressed.
    await put(...open);
    await key('NumLock');
    await pass(0.9);
    b = await read();
    assert(open[1] - b.z > 4, 'Num Lock runs on');
    await hold('KeyS', 120);
    a = await read();
    await wait(400);
    near((await read()).z, a.z, 0.05, 'S ends it');
    await page.mouse.click(640, 260, { button: 'middle' });
    await pass(0.5);
    assert(a.z - (await read()).z > 1.5, 'the middle button does the same');
    await page.mouse.click(640, 260, { button: 'middle' });
    // A jump rises and lands within a second, and carries the hero forward even when he lets go of W.
    await put(...open);
    await page.keyboard.down('KeyW');
    await pass(0.3);
    await page.keyboard.press('Space');
    await page.keyboard.up('KeyW');
    a = await read();
    assert(a.jump > 0.5, 'in the air');
    await pass(0.45);
    b = await read();
    assert(a.z - b.z > 2, 'a running jump goes on by itself');
    await pass(0.5);
    assert.equal((await read()).jump, 0, 'and lands');
  },
  async mouse() {
    await begin({ x: open[0], z: open[1] });
    await put(...open);
    // The left button turns only the view, and it stays where the player left it.
    await drag('left', 640, 260, 180, 0);
    let a = await read();
    assert(a.view > 0.5, 'the view follows the left button');
    near(a.body, 0, 0.01, 'the body does not');
    await wait(900);
    near((await read()).view, a.view, 0.01, 'the view never moves by itself');
    // The right button takes the body along.
    await drag('right', 640, 260, 120, 0);
    a = await read();
    near(a.body, a.view, 0.03, 'the right button turns both');
    await put(...open);
    await page.mouse.move(640, 260);
    await page.mouse.down();
    await page.mouse.down({ button: 'right' });
    await pass(0.8);
    await page.mouse.up();
    await page.mouse.up({ button: 'right' });
    assert(open[1] - (await read()).z > 3, 'both buttons run');
    // Left chooses, right attacks, and an empty click on the ground walks nowhere.
    await put(...open);
    const at = await page.evaluate(() => {
      const g = window.realm,
        e = g.entities.find((e) => e.kind === 'enemy' && g.live(e));
      Object.assign(e, { x: g.p.x + 1.4, z: g.p.z - 3, patrol: null });
      window.freeze = true;
      window.foe = e;
      return e.name;
    });
    await wait(500);
    const spot = await page.evaluate(() => {
      const g = window.realm,
        e = window.foe,
        c = window.lens,
        v = c.position.clone().set(e.x, g.height(e.x, e.z) + 0.6, e.z).project(c);
      return [((1 + v.x) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2];
    });
    await page.mouse.move(...spot);
    await wait(300);
    const sword = await cursor();
    await page.mouse.click(...spot);
    a = await read();
    assert.equal(a.focus, at, 'the left button chooses');
    assert.equal(a.auto, false, 'but does not attack');
    await page.mouse.click(...spot, { button: 'right' });
    assert.equal((await read()).auto, true, 'the right button attacks');
    await page.evaluate(() => {
      window.realm.clear();
      window.foe.x += 60;
      window.freeze = false;
    });
    await page.mouse.move(330, 300);
    await wait(400);
    assert((await cursor()) !== sword, 'the pointer changes over an enemy');
    a = await read();
    await page.mouse.click(420, 420);
    await wait(500);
    near((await read()).z, a.z, 0.05, 'the ground is not a place to click');
  },
  async walls() {
    // Wherever the hero goes, nothing solid stands between his head and the lens for longer than a blink.
    for (const [place, x, z, yaw] of [
      ['town', 0, 9, 0],
      ['crypt', 1000, 4, 0],
    ]) {
      await begin({ x, z });
      await put(x, z, yaw);
      await page.evaluate(() => {
        window.path = [];
        window.watch = () => {
          const { p } = window.realm,
            c = window.lens.position;
          window.path.push([p.x, window.realm.height(p.x, p.z) + 1.66, p.z, c.x, c.y, c.z, performance.now()]);
        };
      });
      await page.mouse.move(640, 300);
      await page.mouse.down({ button: 'right' });
      await page.keyboard.down('KeyW');
      for (let k = 0, at = 640; k < 200; k++) {
        at = Math.min(1100, Math.max(180, at + Math.sin(k / 9) * 26));
        await page.mouse.move(at, 300);
        await wait(25);
      }
      await page.keyboard.up('KeyW');
      await page.mouse.up({ button: 'right' });
      const seen = await page.evaluate(async () => {
        window.watch = null;
        const T = await import('./lib/three.module.min.js'),
          ray = new T.Raycaster(),
          walls = [];
        const world = [...window.scenes].find((s) => s.userData.terrain);
        world.traverse((m) => m.isMesh && !m.isInstancedMesh && m.material.userData?.blocks && walls.push(m));
        // Studs, ropes and slim posts are not solid: the part that throws a shadow is.
        for (const m of walls) m.onBeforeShadow();
        let row = 0,
          longest = 0,
          haste = 0;
        const flats = [];
        for (const [x, y, z, X, Y, Z, now] of window.path) {
          const from = new T.Vector3(x, y, z),
            way = new T.Vector3(X, Y, Z).sub(from);
          const far = way.length();
          // Measured over the ground: a hero who drops off a bridge takes a moment to be drawn down there.
          const flat = Math.hypot(X - x, Z - z);
          flats.push([flat, now]);
          // Over a tenth of a second, because frames do not come evenly on a busy computer.
          const before = flats.findLast((f) => now - f[1] >= 100);
          if (before) haste = Math.max(haste, ((flat - before[0]) / (now - before[1])) * 1000);
          ray.set(from, way.normalize());
          ray.far = far;
          row = ray.intersectObjects(walls, false).length ? row + 1 : 0;
          longest = Math.max(longest, row);
        }
        for (const m of walls) m.onAfterShadow();
        return { frames: window.path.length, walls: walls.length, longest, haste };
      });
      assert(seen.walls > 0 && seen.frames > 150, place + ' was seen');
      assert(seen.longest <= 8, place + ': behind a wall for ' + seen.longest + ' frames');
      assert(seen.haste < 24, place + ': the lens drifts out gently, not at ' + seen.haste + ' m/s');
      console.log(place, seen);
    }
    // A wall at his back brings the lens close at once, and it comes away from there without haste.
    await put(993, 0, Math.PI / 2);
    let a = await read();
    assert(a.far < 3.2, 'the lens stays in the crypt: ' + a.far);
    await page.evaluate(() => (window.realm.p.x += 5));
    await wait(200);
    assert((await read()).far < 5, 'no jump outwards');
    await wait(3000);
    a = await read();
    assert(a.far > 6.5, 'the lens finds its place again: ' + a.far);
  },
  async bodies() {
    // The feet are heard and seen, water carries people, and whoever eats sits down.
    await begin({ x: open[0], z: open[1], goods: { potion: 3, mana: 0, bread: 3 } });
    await put(...open);
    await page.evaluate(() => {
      window.bodyOf = () => {
        const { p } = window.realm;
        let found;
        for (const scene of window.scenes)
          if (scene.userData.terrain)
            scene.traverse((o) => {
              const at = o.userData.hipHeight && o.parent?.parent === scene && o.parent.position;
              if (at && Math.hypot(at.x - p.x, at.z - p.z) < 0.01) found = o;
            });
        return found;
      };
    });
    const steps = () => page.evaluate(() => window.bodyOf().userData.steps ?? 0);
    let before = await steps();
    await hold('KeyW', 2000);
    let made = (await steps()) - before;
    assert(made >= 4 && made <= 12, 'a run of two seconds is some seven steps, not ' + made);
    before = await steps();
    await pass(1);
    assert((await steps()) - before <= 1, 'whoever stands does not step');
    await page.evaluate(() => {
      window.realm.p.hp = 40;
      window.realm.consume('bread');
    });
    await pass(0.8);
    assert.equal(await page.evaluate(() => window.bodyOf().userData.task), 'sit', 'he sits down to eat');
    await hold('KeyW', 300);
    await pass(0.3);
    const task = () => page.evaluate(() => window.bodyOf().userData.task ?? '');
    assert.equal(await task(), '', 'and gets up to walk');
    await key('KeyX');
    await pass(0.3);
    assert.equal(await task(), 'sit', 'X sits down as well');
    await hold('KeyW', 200);
    await pass(0.2);
    assert.equal(await task(), '', 'until he walks');
    // Out in the pond he swims.
    const pond = await page.evaluate(async () => {
      const { waterDepth } = await import('./realm.js');
      for (let x = 10; x < 70; x++) for (let z = -20; z < 40; z++) if (waterDepth(x, z) > 1.7) return [x, z];
    });
    await put(...pond);
    await pass(1);
    const swim = await page.evaluate(async () => {
      const { waterDepth } = await import('./realm.js'),
        g = window.realm,
        body = window.bodyOf();
      const { x, z } = g.p;
      return {
        swimming: g.swimming,
        told: body.userData.swim,
        above: body.parent.position.y - g.height(x, z),
        deep: waterDepth(x, z),
      };
    });
    assert(swim.swimming && swim.told, 'he swims');
    assert(swim.above > 0.2 && swim.above < swim.deep, 'he hangs in the water, off the bottom: ' + swim.above);
  },
  async touch() {
    // One finger on the stick runs while another turns the view. Two on the world pinch, and a tap walks there.
    await begin(
      { x: open[0], z: open[1] },
      { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
    );
    await put(...open);
    const session = await page.context().newCDPSession(page);
    const fingers = (type, ...points) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
    const box = await page.locator('#stick').boundingBox(),
      [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    let a = await read();
    await fingers('touchStart', [x, y]);
    for (let i = 1; i <= 6; i++) await fingers('touchMove', [x, y - i * 7]);
    await pass(0.8);
    let b = await read();
    assert(a.z - b.z > 3, 'the stick runs');
    await fingers('touchStart', [x, y - 42], [300, 300]);
    for (let i = 1; i <= 10; i++) await fingers('touchMove', [x, y - 42], [300 - i * 10, 300]);
    await pass(0.4);
    a = await read();
    assert(a.view < -0.25, 'a second finger turns the view: ' + a.view);
    near(a.body, a.view, 0.15, 'and the hero runs that way');
    await fingers('touchEnd');
    await pass(0.5);
    a = await read();
    await pass(0.5);
    near((await read()).z, a.z, 0.05, 'nobody holds the stick any more');
    await fingers('touchStart', [150, 350], [240, 350]);
    for (let i = 1; i <= 10; i++) await fingers('touchMove', [150 - i * 6, 350], [240 + i * 6, 350]);
    await fingers('touchEnd');
    await pass(1);
    b = await read();
    assert(b.far < a.far - 2, 'fingers that part bring the lens closer');
    await put(...open);
    await page.touchscreen.tap(195, 330);
    await pass(1);
    assert(Math.hypot((await read()).x - open[0], (await read()).z - open[1]) > 1.5, 'a tap on the ground walks there');
  },
  async curtain() {
    // The bar on the curtain only ever grows, in many steps, and is full when the curtain rises.
    await page.evaluate(() => {
      window.shares = [];
      const fill = document.querySelector('#crossing .fill');
      window.asking = setInterval(() => {
        if (!document.querySelector('#crossing').hidden)
          window.shares.push(new DOMMatrix(getComputedStyle(fill).transform).a);
      }, 30);
    });
    await leave();
    await enter();
    const shares = await page.evaluate(() => {
      clearInterval(window.asking);
      return window.shares;
    });
    assert(shares.every((n, i) => !i || n >= shares[i - 1] - 0.002), 'the bar never goes back');
    assert(new Set(shares.map((n) => n.toFixed(2))).size >= 8, 'it shows more than a jump');
    assert(shares.at(-1) > 0.98, 'it ends full: ' + shares.at(-1));
  },
  async memory() {
    // Coming and going leaves nothing behind.
    const session = await page.context().newCDPSession(page);
    const live = async (name) => {
      const { result } = await session.send('Runtime.evaluate', { expression: name + '.prototype' });
      const { objects } = await session.send('Runtime.queryObjects', { prototypeObjectId: result.objectId });
      const { result: count } = await session.send('Runtime.callFunctionOn', {
        objectId: objects.objectId,
        functionDeclaration: 'function () { return this.length; }',
        returnByValue: true,
      });
      await session.send('Runtime.releaseObject', { objectId: objects.objectId });
      return count.value;
    };
    await session.send('Performance.enable');
    const measure = async () => {
      await wait(3000);
      for (let i = 0; i < 3; i++) await session.send('HeapProfiler.collectGarbage');
      const { metrics } = await session.send('Performance.getMetrics');
      return {
        heap: metrics.find((m) => m.name === 'JSHeapUsedSize').value / 1e6,
        cards: await live('WebGL2RenderingContext'),
        canvases: await live('HTMLCanvasElement'),
      };
    };
    const seen = [];
    for (let i = 0; i < 6; i++) {
      await leave();
      await enter();
      if (i > 0) seen.push(await measure());
    }
    for (const s of seen) console.log(Math.round(s.heap) + ' MB', s.cards + ' contexts', s.canvases + ' canvases');
    assert(seen.at(-1).cards <= seen[0].cards && seen.at(-1).canvases <= seen[0].canvases + 3, 'old worlds are let go');
    assert(seen.at(-1).heap < seen[0].heap + 22, 'memory stays level');
  },
  async trouble() {
    // One mistake in one frame is only that.
    await page.evaluate(() => {
      const g = window.realm;
      g.tick = () => {
        delete g.tick;
        throw new Error('only once');
      };
    });
    await pass(0.5);
    assert.equal(errors.splice(0).filter((e) => !/only once/.test(e)).length, 0);
    // The graphics card goes away for a moment. The hero waits behind the curtain, saved, and the world comes back.
    await page.evaluate(() => {
      window.realm.p.gold = 4321;
      window.before = window.realm;
      window.card = document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context');
      window.card.loseContext();
    });
    await page.waitForSelector('#crossing:not([hidden])');
    const time = await page.evaluate(() => window.before.time);
    await wait(500);
    assert.equal(await page.evaluate(() => window.before.time), time, 'time stands still meanwhile');
    const kept = () => page.evaluate(async () => (await import('./heroes.js')).roster()[0].gold);
    assert.equal(await kept(), 4321);
    assert.match(await page.textContent('#crossing p'), /safe/);
    await page.evaluate(() => window.card.restoreContext());
    await page.waitForFunction(() => window.realm !== window.before && document.querySelector('#crossing').hidden);
    await wait(500);
    assert.equal(await page.evaluate(() => window.realm.p.gold), 4321, 'the same hero goes on');
    // If it stays away, a click loads the page again.
    await page.evaluate(() =>
      document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(),
    );
    await page.waitForFunction(() => /load the page again/.test(document.querySelector('#crossing p').textContent));
    await Promise.all([page.waitForNavigation(), page.click('#crossing')]);
    await page.waitForSelector('#heroes button');
  },
};
const key = (k) => page.keyboard.press(k);
const enter = async () => {
  await page.click('#enter');
  await page.waitForFunction(() => !document.querySelector('#play').hidden && document.querySelector('#crossing').hidden);
};
// Back to the menu with the hero, as a player would go.
const leave = async () => {
  await wait(300);
  // This test itself must not hold on to the world either.
  await page.evaluate(() => {
    window.scenes.clear();
    window.realm = window.lens = window.before = window.card = null;
  });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Return to Main/ }).click();
  await page.waitForSelector('#heroes button');
  await wait(300);
};
const cursor = () => page.evaluate(() => document.querySelector('#view').style.cursor);
const drag = async (button, x, y, dx, dy) => {
  await page.mouse.move(x, y);
  await page.mouse.down({ button });
  await page.mouse.move(x + dx, y + dy, { steps: 8 });
  await page.mouse.up({ button });
  await wait(250);
};

(async () => {
  browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--use-angle=metal'] });
  const chosen = process.argv.slice(2).map((a) => a.replace(/^--/, ''));
  try {
    for (const [name, run] of Object.entries(sections)) {
      if (chosen.length && !chosen.includes(name)) continue;
      if (!page || name === 'curtain') await begin({ x: open[0], z: open[1] });
      await run();
      assert.deepEqual(errors, []);
      console.log('Passed', name);
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
