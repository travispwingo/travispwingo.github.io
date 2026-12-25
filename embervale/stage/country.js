// The open country, all of it behind one door: it has the land made, keeps the squares around the eye on the
// card, and answers how high the ground lies. Whoever draws the world calls `update` once a frame before the
// picture.
import * as T from '../lib/three.module.min.js';
import { makeQuilt, rangeOf } from './tiles.js';
import { makeLoader } from './loader.js';
import { makeGround } from './ground.js';
import { makeWater } from './water.js';
import { makeFar } from './far.js';
import { makeCells } from './cells.js';
import { makeFlora } from './flora.js';
import { sparing } from './scenes.js';
import { makeSpots } from './spots.js';
import { makeLeavings } from './leavings.js';
import { makeGiants, within } from './giants.js';
import { makeBridges } from './bridges.js';
import { makeComers } from './comers.js';
import { makeVillages } from './villages.js';
import { makeCamps } from './camps.js';
import { solidMaterial } from './solid.js';
import { lesserPaint, lesserSky } from './lesser.js';
import { MEANS } from './means.js';
import { inSteps } from '../steps.js';
import { SOILS } from '../tables/soils.js';
import { GATES, KINDS, ORIGIN, SEA, cellKey, outside, survey } from '../world.js';

// Squares of ground nearer than so many widths of their own are there before the curtain rises.
const NEAR = 0.8,
  // Under his feet, though, the land has its finest shape by then: a paved square lies only a hand's breadth
  // above it.
  UNDERFOOT = 24,
  // These are a hundred, more or less.
  AT_ONCE = 100;
// And so many metres off the lands tell what lies outside their villages.
const OUTSKIRTS = 2400;
// A village reaches so far from its middle, and a giant nearer than that would not go unnoticed when it
// appears.
const STREETS = 90,
  LOOMING = 400;
// The dyes of the six lands of the heart.
const HOMES = ['hearthvale', 'amberwood', 'mistfen', 'ash', 'violet', 'frost'];

// `bed` is what seedbed.js has begun, `air` what atmosphere() has hung up in the scene, and `works` are the
// makers of plants, scenes, giants and bridges. A generator for inSteps(): it may hand back a promise to
// wait for. `hearths` are the lamps, fires and smoke of all that is raised, for whoever tends them. `at` is
// where the hero will stand. The world of the rules (world.js) comes to know the land by meet(). `later` says
// that there is no game yet, for all this may be raised in the menu. Villages wait for it.
export function* openCountry(scene, renderer, { bed, air, atlas, works, at, later, means = MEANS.laptop,
  hearths = { lights: [], fires: [], smokes: [], sparks: [] } }) {
  const { hand, queue } = bed,
    far = makeFar(scene, renderer,
      { shadowReach: means.shadows, thick: means.thick, reach: rangeOf(means.levels - 1), air }),
    // Everything out here hangs together, so that it can be put away while the hero is in a hall under the
    // earth. The lens asks the group for its walls, and the smoke of the giants for the colour of the mist.
    root = new T.Group();
  root.name = 'country';
  root.fog = scene.fog;
  root.userData.walls = root.children;
  scene.add(root);
  if (means.lesser) {
    lesserSky(scene);
    atlas = yield* lesserPaint(atlas);
  }
  // How far the lens is from the hero: crowns in between open a gap (leafpaint.js).
  const sight = { value: 0 },
    flora = works &&
      makeFlora(root, { works, renderer, clock: far.uniforms.clock, sight, light: far.uniforms, atlas });
  if (flora) yield* flora.all();
  const made = yield* bed.until(bed.made),
    stops = yield* bed.until(bed.stops);
  far.open(made, ORIGIN, means.shade);
  const { pack } = yield* bed.until(bed.baked);

  let world = null;
  // What stops a walker in the squares that stand, for a world that comes later.
  const roots = new Map(),
    lore = []; // and what the worker has laid out of a land
  function meet(rules) {
    world = rules;
    world.join(pack, { gen: bed.gen, stops });
    world.learn(null, null, (land) => ask('outside')(towns[land]));
    for (const [land, told] of lore) world.learn(land, told);
    for (const [key, all] of roots) world.rooted(key, ...all);
  }
  const quilt = makeQuilt(means.levels),
    ground = makeGround(root, { renderer, quilt, atlas, ...means, light: far.uniforms }),
    water = makeWater(root, { ground, squares: means.squares, light: far.uniforms }),
    loader = makeLoader({
      quilt,
      slots: ground.depth,
      ask(t) {
        hand.ask({ what: 'square', rank: t.rank, level: t.level, x: t.x, z: t.z, squares: means.squares })
          .then(
          (tile) => {
            loader.receive(t, tile);
            if (!ages) loader.step(8);
          },
          (error) => {
            console.error(error);
            loader.receive(t, null);
          },
        );
      },
      put: ground.put,
      // Until the first picture the worker gets all it needs at once. The page builds for a tenth of a second
      // at a time then, and he would stand idle for as long.
      hands: () => (ages ? 4 : AT_ONCE),
    }),
    built = { material: solidMaterial(atlas, sight), chill: solidMaterial(atlas, sight, true), hearths },
    spots = works?.scenes && makeSpots(root, { works, flora, queue, ...built,
      places: stops.list, kindOf: (id) => made.towns[id].kind }),
    cells = flora && makeCells({ hand, queue, flora, spots,
      rooted(i, j, solids, places) {
        roots.set(cellKey(i, j), [solids, places]);
        world?.rooted(cellKey(i, j), solids, places);
      },
      uprooted(i, j) {
        roots.delete(cellKey(i, j));
        world?.uprooted(cellKey(i, j));
      } }),
    // Every land has its giant. It looks towards the road.
    landmarks = made.giants.map((g) => ({ ...g, yaw: Math.atan2(g.dx, g.dz) })),
    giants = works?.giants && makeGiants(root, { ...built, material: solidMaterial(atlas, sight),
      chill: solidMaterial(atlas, sight, true), shapes: works.giants, thrift: means.plain ? 0.02 : 0 }),
    bridges = works?.bridge && makeBridges(root, { ...built, list: made.bridges, build: works.bridge, queue,
      cold: (b) => b.cold }),
    // Villages stand on the finest ground, however coarse the squares on the card still are.
    comers = works && makeComers({ queue }),
    height = (x, z) => (world ?? ground).land(x, z),
    // What stories leave about, in the dyes of the land it stands in.
    leavings = works?.looks && makeLeavings(root, { ...built, looks: works.looks, drawn: works.drawn, queue, height, cold,
      kindOf: (id) => HOMES[id] ?? made.towns[Number(String(id).slice(2))]?.kind ?? 'hearthvale' }),
    anchor = new T.Vector2(1e9, 1e9),
    last = new T.Vector3(1e9, 0, 0),
    way = new T.Vector2(),
    spot = new T.Vector3(),
    toLight = new T.Vector3();
  bead(built.material);
  bead(built.chill);
  const villages = works && makeVillages(root, { ...built, flora, means, height, cold }),
    camps = works && makeCamps(root, { ...built, height, cold, kindOf: (land) => made.towns[land].kind }),
    // Posts at the forks, and farms, mills and hamlets. Those of a land are asked for when somebody comes
    // near it.
    posts = [],
    farms = [],
    scouts = {
      *raise({ signs, hamlets }) {
        posts.push(...signs);
        farms.push(...hamlets);
      },
      drop() {},
      update() {},
    },
    more = { ...villages, update() {} },
    towns = made.towns.map((t, land) => ({ ...t, land })),
    squares = towns.map((t) => ({ ...t, id: 'g:' + t.land + ':0' })),
    // The rules wait for the land the hero stands in, so what is near is asked for first. Nothing is asked
    // twice.
    asking = new Map(),
    ask = (what, from = last) => ({ land, x, z }) => {
      const key = what + land;
      if (!asking.has(key)) asking.set(key, hand.ask({ what, land,
        rank: what === 'village' ? 2 : 2 + Math.min(1, Math.hypot(x - from.x, z - from.z) / OUTSKIRTS) })
        .then((told) => {
          lore.push([land, told]);
          world?.learn(land, told);
          return told;
        }));
      return asking.get(key);
    };
  if (works) {
    // On a phone they stand there as one simple body until the hero is near enough to see houses soon.
    const { raise, sketch, houses } = villages,
      come = means.plain ? sketch : raise;
    comers.add(squares, { near: 420, far: 520, make: { ...villages, raise: come },
      plan: (t) => ask('village')(t).then((told) => told.plan) });
    comers.add(towns.map((t) => ({ ...t, id: 'outside ' + t.land })),
      { near: OUTSKIRTS, far: 1e9, make: scouts, plan: ask('outside') });
    comers.add(posts, { near: 170, far: 230, make: more });
    comers.add(farms, { near: 330, far: 410, make: { ...more, raise: come } });
    if (means.plain) {
      comers.add(squares, { near: 210, far: 260, make: houses, tag: 'houses ' });
      comers.add(farms, { near: 180, far: 230, make: houses, tag: 'houses ' });
    }
    // Outposts, camps and strongholds, and the beds of rare beasts.
    comers.add(stops.camps, { near: camps.near, far: camps.far, make: camps });
  }
  // Until the first picture the ground sees to itself, while the page builds other things.
  let ages = 0,
    bared = null;
  if (at) {
    loader.aim(at.x, at.z);
    loader.first(quilt.lacking(at.x, at.z, UNDERFOOT));
    loader.step(8);
    cells?.aim(at.x, at.z);
    cells?.step(at.reach);
    // Whoever enters next finds told what lies outside the villages near him, and has no need to work it out.
    // No picture waits for that, so it comes after the ground.
    if (works) for (const t of towns) if (Math.hypot(t.x - at.x, t.z - at.z) < OUTSKIRTS) ask('outside', at)(t);
  }

  // One bead of each material, so that its shader is there from the start (see wake below).
  function bead(paint) {
    const g = new T.BoxGeometry(0.01, 0.01, 0.01),
      n = g.attributes.position.count,
      m = new T.Mesh(g, paint);
    for (const name of ['color', 'paintUV'])
      g.setAttribute(name, new T.BufferAttribute(new Float32Array(n * 3), 3));
    m.visible = false;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
  }
  // The square of the continent in which a place lies.
  function cellAt(x, z) {
    const n = made.n,
      i = Math.min(n - 1, Math.max(0, Math.floor((x - ORIGIN[0]) / made.cell))),
      j = Math.min(n - 1, Math.max(0, Math.floor((z - ORIGIN[1]) / made.cell)));
    return j * n + i;
  }
  // Whether snow lies at a place outside the heart: high up, and wherever that of Frostcrown runs out into the
  // land.
  function cold(x, z) {
    return (world?.made && survey(world.made).runout(x, z).snow > 0.5)
      || height(x, z) - SEA > SOILS[KINDS[made.kinds[cellAt(x, z)]].key].snow;
  }
  // Which hand-made land stands in for the light at a place, or null within the heart. A border has to be
  // crossed by a good step before the light turns.
  let like = null,
    northern = 0,
    kind = 0,
    crowned = 0,
    asked = 0;
  function likeAt(x, z) {
    if (outside(x, z) <= 0) return (like = null);
    if (like === null || asked++ % 40 === 0) {
      const i = cellAt(x, z);
      like = made.likes[i] & 7;
      northern = made.likes[i] >> 3;
      kind = made.kinds[i];
    }
    return like;
  }
  // `eye` the camera, `hero` the place it follows, `yaw` where it looks, `dt` seconds since the last frame.
  // With `hush` nothing more is built meanwhile.
  function update({ camera, hero, yaw, game, dt, hush }) {
    const { x, z } = camera.position,
      spent = performance.now(),
      leapt = Math.hypot(x - last.x, z - last.z) > 60;
    // The halls lie under the earth. Up here everything stays as it was when the hero went down.
    root.visible = !game.dungeon;
    if (game.dungeon) {
      far.update(game, camera.position, hero, yaw, null, 0, dt);
      queue.run(1);
      return;
    }
    if (leapt) {
      way.set(0, 0);
      far.leap();
    } else if (dt > 0) {
      const part = Math.min(1, dt * 2);
      way.x += ((x - last.x) / dt - way.x) * part;
      way.y += ((z - last.z) / dt - way.y) * part;
    }
    last.set(x, 0, z);
    // The card counts from a point near by, or places far from the middle of the world would tremble.
    if (Math.abs(x - anchor.x) > 420 || Math.abs(z - anchor.y) > 420)
      anchor.set(Math.round(x / 480) * 480, Math.round(z / 480) * 480);
    loader.aim(x, z, way.x, way.y);
    loader.step(1);
    if (ages++ % 300 === 299) quilt.tidy();
    camera.updateMatrixWorld();
    if (cells && ages % 15 === 1) crowned = cells.roof(x, z);
    far.update(game, camera.position, hero, yaw, likeAt(hero.x, hero.z), northern, dt, crowned, kind);
    ground.update(camera, { x: anchor.x, z: anchor.y }, game.time);
    water.update(camera, { x: anchor.x, z: anchor.y }, game.time);
    if (cells) {
      if (game.clearings && game.clearings !== bared) cells.clear((bared = game.clearings));
      cells.aim(x, z);
      if (loader.missing(1.2) < 3) cells.step();
      sight.value = camera.position.distanceTo(hero);
      flora.update(camera, toLight.subVectors(far.sun.position, far.sun.target.position).normalize());
      spots?.update(camera);
    }
    if (giants) {
      if (ages % 40 === 1) giants.follow(landmarks, camera.position, queue);
      giants.update(camera, hero, game.time, far.uniforms.night.value, 1.5);
    }
    bridges?.update(camera);
    sparing(camera, spots?.standing, bridges?.standing);
    leavings?.update(camera, game.scenery, far.uniforms.night.value, game.time);
    if (comers) {
      if (ages % 20 === 7) comers.follow(hero);
      comers.update(camera, hero, game.time);
    }
    if (!hush) queue.run(Math.max(0.5, means.budget - (performance.now() - spent)));
  }
  // Works until everything around a place is there. With `reach`, only what a hero sees who has just come:
  // the ground, fine near by and coarse far off, and what stands within so many metres. The rest grows in the
  // distance while he already walks.
  function* settling(x, z, reach = Infinity) {
    const rank = reach < Infinity ? NEAR : reach,
      towns = world || !later ? comers : null,
      enough = () => (reach < Infinity ?
        (cells?.stands(x, z, reach) ?? true) && (towns?.stands({ x, z }, reach + STREETS) ?? true) &&
          !landmarks.some((g) => Math.hypot(g.x - x, g.z - z) < LOOMING && queue.has('giant ' + g.id)) :
        !cells?.missing && !queue.length);
    way.set(0, 0);
    loader.again();
    cells?.again();
    for (;;) {
      loader.aim(x, z);
      const lacking = quilt.lacking(x, z, UNDERFOOT);
      loader.first(lacking);
      loader.step(8);
      cells?.aim(x, z);
      if (!lacking.length && !loader.missing(rank)) {
        const at = { position: spot.set(x, ground.land(x, z) + 2, z) };
        giants?.follow(landmarks, at.position, queue);
        giants?.update(at, at.position, 0, 1, 1e4);
        bridges?.update(at, true);
        towns?.follow(at.position);
        if (enough()) return;
        cells?.step(reach < Infinity ? reach : 0);
      }
      queue.run(24);
      yield queue.length ? undefined : hand.news();
    }
  }
  // Everything that may ever be seen is drawn once before the first picture, or a new shader and a heavy body
  // would hold up the frame in which they first appear. `draw` draws one picture the way the game does, and
  // the sun stands before the camera in it, because its shafts have a shader of their own.
  function wake(draw, camera) {
    const asleep = [],
      rays = scene.userData.sunlight,
      { strength } = rays,
      way = rays.direction.clone();
    camera.getWorldDirection(rays.direction);
    rays.strength = 1;
    // Not only the plants: water, smoke and houses, too, may be out of sight at the start, or behind the
    // camera.
    scene.traverse((m) => {
      if (!m.isLight && !m.userData.shade && (!m.visible || m.frustumCulled || (m.isInstancedMesh && !m.count)))
        asleep.push([m, m.visible, m.count, m.frustumCulled]);
    });
    for (const [m] of asleep) {
      Object.assign(m, { visible: true, frustumCulled: false });
      if (m.isInstancedMesh) m.count = 1;
    }
    draw();
    rays.direction.copy(way);
    rays.strength = strength;
    for (const [m, visible, count, frustumCulled] of asleep) {
      Object.assign(m, { visible, frustumCulled });
      if (m.isInstancedMesh) m.count = count;
    }
  }
  // A promise of a function that tells how high the finest ground lies around a place, whether or not it is
  // on the card.
  async function footing(x, z, wide) {
    const step = 1.5,
      side = 2 * Math.ceil(wide / step) + 1,
      left = (Math.floor(x / step) - (side - 1) / 2) * step,
      top = (Math.floor(z / step) - (side - 1) / 2) * step,
      { high } = await hand.ask({ what: 'footing', rank: 1, left, top, side, step }),
      patch = { left, top, side, step, high };
    return (a, b) => within(patch, a, b);
  }
  return {
    root, made, meet, footing, until: bed.until, queue, hand, quilt, loader, ground, water, far, flora, cells, spots, giants, bridges, hearths,
    update, settling, wake,
    // The same for whoever is no generator.
    settle: (x, z, reach) => inSteps(settling(x, z, reach)),
    // The answer to an order, while no pictures are drawn (land/answer.js).
    inquire: (order) => inSteps(bed.until(hand.ask(order))),
    // Whether one of the outer roads of the heart goes on out here.
    leadsOn: (end) => GATES.some((g) => Math.hypot(g.x - end.x, g.z - end.z) < 2),
    // How high a foot stands on a bridge at a place, or null where there is none.
    deck: (x, z) => bridges?.deck(x, z) ?? null,
    land: ground.land,
    surface: ground.surface,
    dispose() {
      bed.stop();
      ground.dispose();
      water.dispose();
      far.dispose();
    },
  };
}
