import { combat } from './effects.js';
import { finishingPass } from './grade.js';
import { prewarm, compiled, begin, coats, shades, skins } from './prewarm.js';
import { campsite } from './camp.js';
import { halls } from './halls.js';
import { weather } from './weather.js';
import * as T from './lib/three.module.min.js';
import { animal, moulding } from './creatures.js';
import { fiends } from './fiends.js';
import { fauna, faunaOf } from './fauna.js';
import { throng } from './throng.js';
import { beasts } from './tables/beasts.js';
import { wardrobeWork } from './wardrobe.js';
import { person, fitting, animate, pickup, disposeModelTexture } from './models.js';
import { contacts } from './contacts.js';
import { actors } from './acting.js';
import { bladeTrails } from './trails.js';
import { fallTime } from './motion.js';
import * as terrain from './terrain.js';
import { atmosphere } from './atmosphere.js';
import * as alone from './alone.js';
import { makers } from './raising.js';
import { wilds } from './works/wilds.js';
import * as small from './works/scenes.js';
import { deal, garnish } from './works/deal.js';
import { giants } from './works/giants.js';
import { bridge } from './works/bridges.js';
import * as oddments from './oddments.js';
import { looks as left } from './story/looks.js';
import { createWorld, petKinds, mounts, dist, clamp, inside, waterDepth, groundAt, zoneAt } from './realm.js';
import { footstep } from './audio.js';
import { species } from './bestiary.js';
import { chase } from './lens.js';
import { sunbeam } from './sunbeam.js';
import { plates } from './plates.js';
import { waymark } from './waymark.js';
import { dressed, veil, unveil } from './veil.js';
import { jumpTime, jumpHeight } from './steering.js';
import { options } from './settings.js';
import { arrival, atLeisure, lull, once } from './steps.js';
import { $ } from './ui.js';

// Bodies are built this many metres before anybody sees them, and given back so many seconds after.
const foresight = 45;
const patience = 30;
// How long the clothes of the fallen take to come to rest, in seconds.
const settling = 1.4;
const deep = 1.15; // metres of water in which people swim, as the hero does (travel.js)
// What person() and fitting() ask about anybody on two legs in clothes. Nothing for all others.
function wearer(e) {
  // A villager's trade doubles as a costume.
  if (e.kind === 'player' || e.kind === 'npc')
    return [e.race, e.job, e.worn, !!e.ghost, e.companion ? '' : (e.garb ?? e.role), e.woman];
  const s = e.kind === 'enemy' && species[e.species];
  return s?.model === 'person' ? [s.race, s.job, [1, 1, null, null], false, s.look, s.woman] : null;
}
// Choose a body for anyone or anything in the world.
function figure(e) {
  if (e.kind === 'player' || e.kind === 'npc') {
    const who = person(...wearer(e));
    if (e.small) who.scale.multiplyScalar(0.74);
    return who;
  }
  if (e.kind === 'wild') return animal(e.name);
  if (e.kind !== 'enemy') return pickup(e);
  const s = species[e.species];
  const mesh =
    s.model === 'person'
      ? person(...wearer(e))
      : animal(s.model, s.tint);
  mesh.scale.multiplyScalar(s.scale || 1);
  return mesh;
}
// What takes longest about it, made beforehand piece by piece: the clothes of a person or the shape of an
// animal.
function* makings(e) {
  const worn = wearer(e),
    kind = e.kind === 'calm' ? beasts[e.beast].body : e.kind === 'wild' ? e.name : species[e.species]?.model;
  if (worn) return yield* fitting(...worn);
  if (fiends[kind]) yield* skins();
  if (kind) yield* moulding(kind);
}

// Everybody within a few minutes' walk who looks different from the others, the nearest to `p` first, and how
// to build each. Whoever lives farther away would only push the clothes of the near ones out of the wardrobe
// (models.js).
const walk = 240;
// So many metres around him everything stands before the curtain rises. The rest grows behind it.
const round = 70;
// After so many pictures with everybody in them the curtain is up (game.js).
const still = 8;
export function crowd(p, entities) {
  const looks = new Map([['hero', () => person(p.race, p.job, p.worn, !!p.corpse, '', p.woman)]]);
  for (const e of [...entities].sort((a, b) => dist(p, a) - dist(p, b))) {
    if (dist(p, e) > walk) break;
    if (!['enemy', 'wild', 'npc', 'player'].includes(e.kind)) continue;
    const look = e.species ?? [e.kind, e.name, e.race, e.job, e.garb ?? e.role, e.woman, e.worn].join();
    if (!looks.has(look))
      looks.set(look, Object.assign(() => figure(e), { steps: () => makings(e), beast: !wearer(e) }));
  }
  return [...looks.values()];
}
// Those he meets later: his own ghost, his mounts and the pony that anybody may borrow, the rest of the crowd, and the
// animals of the land he stands in.
const further = (p, others, like) =>
  [() => person(p.race, p.job, p.worn, true, '', p.woman), ...[...new Set([p.mount ?? 0, ...(p.stable ?? [])])].map((n) =>
    Object.assign(() => animal(mounts[n]), { steps: () => moulding(mounts[n]) })), ...others, ...faunaOf(like)];
// Whatever bodies bring into a scene. It has to be given back at the end, also when the body left long ago.
function belongings() {
  const geometries = new Set(),
    materials = new Set(),
    skeletons = new Set();
  return {
    geometries, materials, skeletons,
    remember({ geometry, material, skeleton }) {
      if (geometry) geometries.add(geometry);
      if (material) materials.add(material);
      if (skeleton) skeletons.add(skeleton);
    },
  };
}
// Whatever may be built in the open country.
const works = { ...wilds, ...small, drawn: { ...small.drawn, ...oddments }, looks: left, deal, garnish, giants, bridge };
// The land around a hero. Nothing in it asks for the graphics card, so it can be made while the menu is open.
// Whoever raises the wide land brings his own makers (raising.js); without him the heart stands alone. His
// part is begun at once, because he has it done beside the page.
function homeland({ seed, x, z }, height, entities) {
  let bed = null,
    dropped = false;
  const begun = makers().then((given) => {
    const by = given ?? alone;
    if (!dropped) bed = by.seedbed({ seed, land: height.land });
    return by;
  });
  // Whoever takes the first step hears what went wrong.
  begun.catch(() => {});
  const made = {},
    seen = belongings(),
    menu = new AbortController(),
    // The shaders hang on the number of lamps. The game brings eight more, and these stand in for them: three
    // at the fires (camp.js), one for the spells (effects.js) and four in the halls (halls.js).
    lamps = Array.from({ length: 8 }, () => new T.PointLight());
  const work = once(function* () {
    const by = yield* arrival(begun),
      scene = (made.scene = new T.Scene()),
      air = atmosphere(scene);
    yield;
    const heart = yield* terrain.growing(scene, seed, height, entities, by.earth);
    scene.userData.terrain.sky = air.sky;
    yield* bed.read(heart.shade);
    yield* heart.around({ x, z });
    const renderer = (made.renderer = new T.WebGLRenderer(
      { canvas: $('#view'), antialias: false, powerPreference: 'high-performance' }));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    yield;
    const { atlas, hearths } = scene.userData.terrain,
      country = (made.country = yield* by.openCountry(scene, renderer,
        { bed, air, atlas, hearths, works, height, at: { x, z, reach: round }, later: true }));
    // The card makes its shaders while the page goes on.
    scene.add(...lamps);
    begin(renderer, scene, new T.PerspectiveCamera());
    yield;
    // Its first step only asks how the ground lies at the gates. The answers come while the bodies are made.
    const closed = heart.close(country);
    closed.next();
    yield;
    return { scene, air, heart, renderer, country, closed };
  });
  // What can wait until the bodies are made, when somebody enters at once: the ground around him, the gates
  // and the great paintings. Those go to the graphics card one by one, and not all with the first picture.
  const rest = once(function* () {
    const { closed, country, renderer, scene } = work.now();
    yield* country.settling(x, z, round);
    const walls = yield* closed;
    yield* hang(renderer, paintsOf(scene));
    return walls;
  });
  return {
    seed, work, rest, seen,
    // The bodies around a hero, and then the shaders of all, while the menu is still open.
    *company(p) {
      const { renderer, scene } = work.now(),
        all = crowd(p, entities);
      for (const build of all.slice(0, 24)) {
        build();
        yield;
      }
      yield prewarm(further(p, all, zoneAt(p.x, p.z).like),
        { renderer, scene, camera: new T.PerspectiveCamera(), signal: menu.signal, remember: seen.remember });
    },
    // The game takes over.
    leave() {
      menu.abort();
      for (const lamp of lamps) lamp.removeFromParent();
    },
    stop() {
      dropped = true;
      menu.abort();
      bed?.stop();
      if (made.renderer) raze(made, seen);
    },
  };
}
const paintsOf = (scene, list = new Set()) => {
  scene.traverse(({ material }) => material && list.add(material));
  return list;
};
function* hang(renderer, materials) {
  const paintings = new Set();
  for (const m of materials)
    for (const { value } of [{ value: m.map }, ...Object.values(renderer.properties.get(m).uniforms ?? {})])
      if (value?.isTexture && !value.isRenderTargetTexture && value.image) paintings.add(value);
  for (const map of paintings) {
    renderer.initTexture(map);
    yield;
  }
}
// Take a land down again, with everything that the graphics card holds of it. `gone` are the parts of bodies
// that have been in it and left.
function raze({ scene, renderer, country }, { geometries, skeletons, materials }) {
  scene.traverse((obj) => {
    if (obj.isInstancedMesh) obj.dispose();
    if (obj.geometry) geometries.add(obj.geometry);
    obj.shadow?.dispose();
  });
  paintsOf(scene, materials);
  geometries.forEach((g) => g.dispose());
  skeletons.forEach((s) => s.dispose());
  // Paint that outlives this journey would hold on to everything the renderer knows, so it has to let go of
  // every texture, also of those that only a shader has heard of.
  for (const m of materials) {
    for (const { value } of Object.values(renderer.properties.get(m).uniforms ?? {}))
      if (value?.isTexture) value.dispose();
    m.map?.dispose();
    m.dispose();
  }
  country?.dispose();
  scene.userData.terrain.atlas.dispose();
  for (const map of scene.userData.skyTextures) map.dispose();
  disposeModelTexture(renderer);
  renderer.dispose();
}
let ahead = null;
// The ground of the world for a hero who may wake in a hall, where every floor lies at nought.
const outdoors = ({ world, height }) =>
  Object.assign((x, z) => world.height(x, z), { land: (x, z) => world.land(x, z), decks: height.decks });
// Begin with the land of whoever will probably be chosen (main.js, prewarm.js). viewport() goes on from
// there. The first word goes to the worker, so the paintings need not be here yet.
export function foresee(p) {
  if (ahead?.seed !== p.seed) {
    ahead?.stop();
    const { height, entities } = createWorld(p.seed);
    ahead = homeland(p, height, entities);
  }
  return whole(ahead);
}
// Then the bodies for it.
export function* company(p) {
  if (ahead?.seed === p.seed) yield* ahead.company(p);
}
function* whole(land) {
  try {
    yield* land.work.steps();
    yield* land.rest.steps();
  } catch (error) {
    // Half a land is of no use to anybody. Whoever enters begins again.
    if (ahead === land) ahead = null;
    land.stop();
    throw error;
  }
}
// How many steps of this hero's land have been taken already.
export const foreseen = (p) => (ahead?.seed === p.seed ? ahead.work.taken + ahead.rest.taken : 0);
// Built in short steps, so that the curtain in front of it can show how far it has come (steps.js).
export function* viewport(game, signal) {
  const p = game.p,
    canvas = $('#view');
  const land = ahead?.seed === p.seed ? ahead : homeland(p, outdoors(game), game.entities);
  ahead = null;
  const { scene, air, heart, renderer, country } = yield* land.work.steps();
  land.leave();
  const camera = new T.PerspectiveCamera(56, 1, country.SIGHT.near, country.SIGHT.far),
    { trunks } = scene.userData.terrain;
  country.meet(game.world);
  game.solids.add(trunks);
  const life = fauna(scene, game),
    scatter = throng(scene);
  const finish = finishingPass(renderer);
  const camp = campsite(scene, game, finish.emit);
  const interior = halls(scene, game, finish.emit);
  yield;
  const models = new Map(),
    carved = new Set(); // kinds of animals whose shape is there
  let nursing = false;
  const me = new T.Group();
  // Equipment, pets and mounts can change many times within a session.
  // Remember their shared buffers even after the last instance leaves the scene.
  const { remember, materials } = land.seen;
  function retire(obj) {
    if (obj.userData.veil) unveil(obj);
    obj.traverse(remember);
    obj.removeFromParent();
  }
  let hero, rider, companion, corpse, heroKey, mountKey, petKey;
  // The hero's body falls where it stood, so stay with it for a moment before following the spirit.
  let fallen = p.corpse ? -9 : null;
  const last = { facing: 0, look: 0 };
  // Springing backward carries the body, and the camera, through the air instead of moving it at once.
  const glide = { x: p.x, z: p.z, dx: 0, dz: 0, at: -9 };
  const ground = { x: 1e4, z: 0, y: 0, fall: 0 };
  let drawn = performance.now(),
    trodden = 0,
    ridden = 0,
    airborne = false,
    crowded = false,
    needle = null, // whose clothes are being sewn while he is in sight already
    calm = 0; // how many pictures nobody was missing from. Behind the curtain nothing else is built.
  scene.add(me);
  const soles = contacts(scene, game.height);
  const cast = actors(game),
    blades = bladeTrails(scene);
  const effects = combat(scene, game, finish.emit);
  const sky = weather(scene, game);
  const raycaster = new T.Raycaster(),
    v = new T.Vector3(),
    feet = new T.Vector3(),
    body = new T.Sphere(),
    beam = sunbeam();
  const lens = chase(game, camera, scene, country),
    words = plates(game, camera),
    way = waymark(game, camera);
  let quality = 1,
    previous = 0,
    elapsed = 0,
    frames = 0,
    stable = 0;
  // Keep the HUD at native resolution. Only resize the world after a sustained
  // frame-time change, ignoring menu pauses, startup and single slow frames.
  function tuneResolution() {
    const now = performance.now(),
      dt = now - previous;
    previous = now;
    if (dt > 100 || game.time < 2) return;
    elapsed += dt;
    frames++;
    if (elapsed < 1350) return;
    const average = elapsed / frames;
    frames = elapsed = 0;
    stable = average < 17.3 ? stable + 1 : 0;
    const next = clamp(quality + (average > 19.5 ? -0.125 : stable >= 6 ? 0.0625 : 0), 0.625, 1);
    if (next !== quality) {
      quality = next;
      stable = 0;
      resize();
    }
  }
  function resize() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect < 0.8 ? 68 : 56;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(
      quality * Math.min(1.65, devicePixelRatio, Math.sqrt(2100000 / (innerWidth * innerHeight))),
    );
    renderer.setSize(innerWidth, innerHeight, false);
    finish.resize();
  }
  resize();
  window.addEventListener('resize', resize, { signal });
  // Simple bodies fall onto their sides. Everyone with a skeleton folds up in their own way.
  function topple(mesh, amount) {
    mesh.userData.fall = amount;
    if (mesh.userData.pose || mesh.userData.rig) return;
    mesh.rotation.z = -amount * amount * 1.5;
  }
  // Where the hero is shown.
  function whereabouts(t) {
    if (!p.corpse) fallen = null;
    else fallen ??= t;
    if (p.corpse && t - fallen < fallTime + 0.6) return p.corpse;
    const dx = glide.x - p.x,
      dz = glide.z - p.z;
    if (game.jump > 0.6 && Math.hypot(dx, dz) > 3) Object.assign(glide, { dx, dz, at: t });
    glide.x = p.x;
    glide.z = p.z;
    const left = (1 - clamp((t - glide.at) / 0.55, 0, 1)) ** 2;
    return { x: p.x + glide.dx * left, z: p.z + glide.dz * left };
  }
  // The hero in whatever clothes, saddle and company the moment asks for.
  function dress() {
    const mount = game.flight ? 'Skywing' : p.riding ? mounts[p.mount] : null;
    // Wear and tear does not show.
    const looks = JSON.stringify(p.worn.map((item) => item && { ...item, d: 0 })) + !!p.corpse;
    if (heroKey !== looks) {
      heroKey = looks;
      if (hero) retire(hero);
      hero = person(p.race, p.job, p.worn, !!p.corpse, '', p.woman);
      me.add(hero);
    }
    if (mountKey !== mount) {
      if (rider) retire(rider);
      rider = mount ? animal(mount) : null;
      mountKey = mount;
      if (rider) {
        rider.userData.mountKind = p.mount;
        me.add(rider);
      }
    }
    if (petKey !== p.pet) {
      if (companion) retire(companion);
      petKey = p.pet;
      companion = petKey === -1 ? null : animal(petKinds[p.pet]);
      if (companion) scene.add(companion);
    }
  }
  // Feet cling to a slope, climb a step at once, and drop off an edge as anything does.
  function tread(here, h, dt) {
    const far = Math.hypot(here.x - ground.x, here.z - ground.z),
      jumped = far > 4;
    Object.assign(ground, { x: here.x, z: here.z });
    if (jumped || Math.abs(h - ground.y) > 6) ground.y = h;
    else if (h >= ground.y) ground.y += (h - ground.y) * (1 - Math.exp(-dt * 24));
    else {
      ground.fall = ground.y - h > far * 1.2 + 0.03 ? ground.fall + 19 * dt : 0;
      ground.y = Math.max(h, ground.y - Math.max(far * 1.2 + 0.03, ground.fall * dt));
    }
    return ground.y;
  }
  // `paint` draws the picture. The first one is drawn in another way (see below).
  function render(paint = () => finish.draw(scene, camera)) {
    tuneResolution();
    const t = game.time,
      now = performance.now(),
      dt = clamp((now - drawn) / 1000, 0, 0.1),
      here = whereabouts(t),
      dying = here === p.corpse,
      visible = new Set(),
      // Glass takes its time to clear, but not after magic has moved him: the lens is already there
      // (lens.js), and one would see the hem of a cloak and guess at the rest.
      fade = Math.hypot(here.x - ground.x, here.z - ground.z) > 6 ? Infinity : dt;
    drawn = now;
    // Only so many milliseconds of a frame go into new bodies. Whoever is left waits for the next. Behind the
    // curtain nobody counts the frames.
    let rest = calm < still ? 60 : 10;
    crowded = false;
    const pose = effects.update(t);
    cast.begin(pose);
    words.begin(t);
    soles.begin();
    dress();
    // A swimmer hangs in the water with the shoulders just above it.
    const afloat = game.swimming && !dying,
      bed = game.height(here.x, here.z);
    const h = tread(here, bed + bathe(hero, waterDepth(here.x, here.z), afloat), dt);
    if (rider) {
      animate(rider, pose, game.moving);
      hero.userData.wade = 0;
    }
    const play = cast.hero(hero, !!rider);
    // Every mount says where its saddle is, so the rider takes each rise and dip of the canter.
    const seat = rider?.userData.seat;
    hero.userData.saddle = seat && { rise: seat.y - seat.rest, tip: seat.pitch };
    animate(hero, pose, play.moving, !!rider, play.since, play.casting);
    tramp(here, play.way.speed, dt);
    const flown = game.jump / jumpTime,
      jump = 4 * jumpHeight * flown * (1 - flown);
    const cruising = (game.altitude || 0) / 36;
    // Seat the pelvis on the saddle for each race. On foot, motion.js sets the pace.
    hero.position.y = seat ? seat.y - hero.userData.hipHeight * hero.scale.y : 0;
    hero.position.z = seat ? seat.z : 0;
    me.rotation.z = cruising * 0.108 * Math.sin(t * 1.24);
    const beat = cruising * 0.121 * Math.cos(t * 4.7);
    me.position.set(here.x, h + (game.altitude || 0) + jump + beat, here.z);
    me.visible = !dying;
    if (!afloat && !dying) soles.under(here.x, here.z, 1.7, h);
    me.rotation.y = play.way.yaw;
    if (!p.corpse) Object.assign(last, { facing: play.way.yaw, look: game.yaw });
    if (me.visible) blades.follow(hero, pose);
    const yaw = (dying ? last.look : game.yaw) + cruising * 1.304;
    // The view takes only a little of a leap, so the ground stays calm.
    feet.set(here.x, me.position.y - jump * 0.8, here.z);
    lens.follow(feet, (rider ? 0.66 : 0) - (dying ? 0.6 : 0) + (afloat ? 0.45 : 0), yaw, game.flight ? cruising : null, rival());
    // With a wall at the hero's back the lens may come so close that it looks past him.
    const solid = clamp((lens.distance - 0.5) / 0.45, 0, 1);
    veil(hero, solid, fade);
    if (rider) veil(rider, solid, fade);
    hero.visible = hero.userData.solid !== 0;
    if (options.shake) effects.shake(camera, t);
    camera.updateMatrixWorld();
    country.update({ camera, hero: me.position, yaw, game, dt, hush: calm < still });
    beam.aim(air.sun, camera);
    heart.update(camera, me.position, !game.dungeon, beam);

    camp(t, effects.mote);
    interior(t, effects.mote);
    sky(t, camera);
    walkPet(t, pose, dt);
    life(t, dt);
    // Under the open sky a herd is seen on the next slope.
    const drift = game.flight ? 32 : game.afield ? 95 : 62;
    for (const e of game.around) {
      const d = dist(here, e);
      // Fish and the animals nobody fights are drawn elsewhere (fauna.js).
      if (['lake', 'calm', 'spot', 'sign'].includes(e.kind) || d > drift) continue;
      // The fallen lie where they dropped, and sink away once there is nothing left to take.
      const alive = game.live(e),
        lying = !alive && e.kind === 'enemy' && !e.gone && e.fell !== undefined ? t - e.fell : -1;
      if (!alive && (lying < 0 || lying > (game.lootable(e) ? 75 : 7))) continue;
      if (!models.has(e)) {
        if (rest < 0) {
          crowded = true;
          continue;
        }
        const began = performance.now();
        if (calm < still || sewn(e, began + rest)) embody(e);
        else crowded = true;
        rest -= performance.now() - began;
        if (crowded) continue;
      }
      const mesh = place(e, d, t, pose, fade, alive, lying);
      visible.add(e);
      if (lying < 0 && !game.flight && d <= 32 && !p.corpse) words.name(e, mesh, mesh.position.y, d);
    }
    effects.finish(t);
    for (const [e, m] of models)
      if (visible.has(e)) m.userData.seen = now;
      else {
        m.visible = false;
        if (m.userData.veil) unveil(m);
        const long = now - (m.userData.seen ??= now) > patience * 1000;
        if (long && dist(here, e) > drift + foresight * 1.5) forget(e, m);
      }
    if (!crowded && ++calm === still) follow();
    if (calm > still && !nursing && !game.dungeon) nurse(here, drift);
    blades.draw(pose);
    layToRest(t);
    words.finish(models);
    way.draw(dt);
    soles.finish();
    paint();
  }
  // Whom the hero fights hand to hand, for the lens to look over his shoulder at.
  function rival() {
    const e = game.focus,
      mesh = models.get(e);
    if (!mesh || !e.engaged || !game.live(e) || dist(p, e) > 9) return null;
    return { x: e.x, y: mesh.position.y, z: e.z, tall: bulk(e, mesh)[0] };
  }
  // Tell a body about the water around it. Returns how far above the bottom it hangs.
  function bathe(mesh, depth, afloat) {
    mesh.userData.swim = afloat;
    mesh.userData.wade = clamp(depth / 0.8, 0, 1);
    return afloat ? depth - mesh.userData.hipHeight * mesh.scale.y * 1.24 : 0;
  }
  // The sound of each step, when the foot comes down. Hooves fall by the metre.
  function tramp(here, pace, dt) {
    const { steps = 0 } = hero.userData;
    ridden = rider && !game.flight ? ridden + Math.min(pace, 20) * dt : 0;
    const landed = airborne && !game.jump;
    airborne = game.jump > 0;
    if (steps === trodden && ridden < 2.9 && !landed) return;
    trodden = steps;
    if (ridden > 2.9) ridden -= 2.9;
    if (!game.flight && !game.swimming && !p.corpse && !airborne)
      footstep(groundAt(here.x, here.z), landed ? 1.35 : 0.9);
  }
  function walkPet(t, pose, dt) {
    if (!companion) return;
    companion.visible = !game.flight && !p.corpse && !game.pet.down;
    const c = game.pet,
      tall = companion.userData.height ?? 1.2,
      afloat = Math.max(0, waterDepth(c.x, c.z) - tall * 0.62);
    companion.position.set(c.x, game.height(c.x, c.z) + afloat, c.z);
    if (companion.visible && !afloat) soles.under(c.x, c.z, 1.45);
    companion.rotation.y = c.yaw ?? 0;
    animate(companion, pose, c.moving, false, t - (c.strike ?? -9));
    veil(companion, lens.solidity(c, companion.position.y, tall, 0.8, 0.35), dt);
  }
  function embody(e) {
    const mesh = figure(e);
    mesh.visible = false;
    models.set(e, mesh);
    scene.add(mesh);
    return mesh;
  }
  // Goes on with the clothes or the shape of somebody who is in sight already, as long as this frame has time
  // for it. Says whether all is ready. One after the other: whoever is begun is finished first.
  function sewn(e, until) {
    needle ??= { e, work: makings(e) };
    if (needle.e !== e && game.live(needle.e) && dist(p, needle.e) < 90) return false;
    if (needle.e !== e) needle = { e, work: makings(e) };
    do {
      const { done, value } = needle.work.next();
      if (done) return !(needle = null);
      // The painters are not ready yet.
      if (value) return false;
    } while (performance.now() < until);
    return false;
  }
  // Whoever comes near gets his body while he is still out of sight, in a frame with little else to do. Of
  // the animals nobody fights only the kind has to be known (fauna.js).
  function nurse(here, drift) {
    let who = null,
      best = drift + foresight;
    for (const e of game.around) {
      const d = dist(here, e);
      if (d >= best || (e.kind === 'calm' ? carved.has(beasts[e.beast].body) :
        ['lake', 'spot', 'sign'].includes(e.kind) || models.has(e) || !game.live(e))) continue;
      best = d;
      who = e;
    }
    if (!who) return;
    nursing = true;
    atLeisure(makings(who), () => !signal.aborted).then(lull).then(() => {
      nursing = false;
      if (signal.aborted) return;
      if (who.kind === 'calm') {
        const { body } = beasts[who.beast];
        carved.add(body);
        animal(body).traverse(remember);
      } else if (!models.has(who)) embody(who);
    });
  }
  // Nobody of the open land comes back as the same being, so his body would lie here for good. The shape it
  // shares with others goes from the card with the last who wears it.
  function forget(e, mesh) {
    models.delete(e);
    const worn = new Set();
    for (const other of models.values()) other.traverse(({ geometry }) => geometry && worn.add(geometry));
    mesh.traverse(({ geometry, material, skeleton }) => {
      remember({ material });
      skeleton?.dispose();
      if (geometry && !worn.has(geometry)) geometry.dispose();
    });
    mesh.removeFromParent();
  }
  // Show anybody or anything of the world for this moment, and return its body.
  function place(e, d, t, pose, fade, alive, lying) {
    const y = game.height(e.x, e.z),
      mesh = models.get(e),
      // Whoever comes into sight is at once as clear as he should be.
      clears = mesh.visible ? fade : Infinity;
    // Further away only the patch under the feet is left of the shadow. Whoever stands behind the lens throws
    // none into the picture. In a herd drawn as one the nearest always do.
    body.center.set(e.x, y + 1.3, e.z);
    body.radius = 2.6 * Math.max(1, mesh.scale.y);
    const near = d < 20 && (mesh.userData.single?.visible === false || beam.reaches(body));
    if (mesh.userData.near !== near) {
      mesh.userData.near = near;
      mesh.traverse((child) => {
        if (child.isMesh) child.castShadow = near;
      });
    }
    mesh.visible = true;
    const depth = mesh.userData.rig ? waterDepth(e.x, e.z) : 0,
      afloat = depth > deep && alive,
      lift = mesh.userData.rig ? bathe(mesh, depth, afloat) : 0;
    if (!afloat) soles.under(e.x, e.z, 1.55, y);
    const sinking = game.lootable(e) ? 0 : Math.max(0, lying - 5) * 0.6;
    const bob = e.moving && !mesh.userData.rig && !mesh.userData.pose ? 0.042 * Math.abs(Math.sin(t * 10)) : 0;
    mesh.position.set(e.x, y - sinking + bob + lift, e.z);
    const part = cast.other(mesh, e, alive);
    mesh.rotation.y = mesh.userData.way.yaw;
    topple(mesh, cast.falling(mesh, e, lying));
    // Creatures of stone, bone and fire freeze when stunned, and all of them when slain. The others reel and
    // fall.
    const still = !mesh.userData.rig && ((part.held && !mesh.userData.pose) || lying > 0 || e.down);
    const laid = mesh.userData.fall === 1 ? (mesh.userData.laid ?? pose) : undefined;
    mesh.userData.laid = laid;
    if (laid === undefined || pose - laid < settling)
      // Everybody breathes a little out of step. In the open land an id is a word, so a number of his own
      // does it.
      animate(mesh, still ? e.nr ?? e.id : pose + (e.nr ?? e.id), part.moving, false, part.since, part.casting);
    if (mesh.userData.rig) blades.follow(mesh, pose);
    const [tall, long, broad] = bulk(e, mesh);
    veil(mesh, lying > 0 ? 1 : lens.solidity({ x: e.x, z: e.z, yaw: mesh.rotation.y }, y, tall, long, broad), clears);
    if (lying >= 0 && game.lootable(e))
      for (let i = 0; i < 6; i++) {
        const u = (t * 0.5 + i / 6) % 1,
          x = e.x + Math.sin(i * 2.4 + t) * 0.6,
          z = e.z + Math.cos(i * 2.4 + t) * 0.6;
        effects.mote(x, y + 0.3 + u * 1.3, z, 0.05 * Math.sin(u * Math.PI), 0xffd86b);
      }
    return mesh;
  }
  // The hero's own body, from the moment of death until the spirit finds it again.
  function layToRest(t) {
    if (!p.corpse) {
      if (corpse) retire(corpse);
      corpse = null;
      return;
    }
    if (!corpse) {
      corpse = person(p.race, p.job, p.worn, false, '', p.woman);
      corpse.userData.alert = true;
      animate(corpse, t - 0.02, false);
      corpse.rotation.y = last.facing;
      scene.add(corpse);
    }
    if (corpse.userData.fall !== 1 || t - fallen < fallTime + settling) {
      corpse.userData.fall = clamp((t - fallen) / fallTime, 0, 1);
      animate(corpse, t, false);
    }
    const { x, z } = p.corpse,
      y = game.height(x, z);
    corpse.position.set(x, y, z);
    words.label('corpse', x, y + 1.66, z, '✦ Your body', 'wild');
  }
  // How tall a body is, how far it reaches forward and to its sides, in metres.
  const sizes = { herb: [1, 0.4, 0.4], chest: [1, 0.6, 0.6], ore: [1.4, 0.7, 0.7], portal: [5.4, 0.8, 2.4], shrine: [3.6, 1.2, 1.2], beacon: [3.6, 1, 1] }; // prettier-ignore
  function bulk(e, mesh) {
    if (sizes[e.kind]) return sizes[e.kind];
    const s = species[e.species],
      tall = (mesh.userData.height ?? 1.6) * (s?.scale || 1);
    if (!s) return [tall, e.kind === 'wild' ? 0.9 : 0.4, 0.4];
    const long = s.long ?? 0.6;
    return [tall, long, clamp(long * 0.42, 0.4, 3)];
  }
  // Whoever stands under this point of the page: the nearest body there, then the nearest name.
  function under(x, y) {
    let best = null,
      least = Infinity;
    for (const [e, mesh] of models) {
      if (!mesh.visible || p.corpse || (e.kind === 'enemy' && !game.live(e) && !game.lootable(e))) continue;
      const [tall, long, broad] = bulk(e, mesh),
        fallen = e.kind === 'enemy' && !game.live(e);
      v.set(e.x, mesh.position.y + (fallen ? 0.3 : tall / 2), e.z);
      const away = v.distanceTo(camera.position),
        scale = innerHeight / (2 * Math.tan((camera.fov * Math.PI) / 360) * away);
      v.project(camera);
      if (v.z > 1) continue;
      const wide = Math.max(13, ((long + broad) / 2) * scale),
        high = Math.max(13, (fallen ? 0.5 : tall / 2) * scale),
        aside = Math.abs((1 + v.x) * innerWidth * 0.5 - x) / wide,
        above = Math.abs((1 - v.y) * innerHeight * 0.5 - y) / high;
      if (aside > 1 || above > 1.05) continue;
      // The living come before the dead, and whoever stands closer before whoever stands behind.
      const rank = away + aside * aside * 3 + (fallen ? 40 : 0);
      if (rank < least && lens.sees(e.x, mesh.position.y + tall * 0.7, e.z)) [best, least] = [e, rank];
    }
    return best ?? (p.corpse ? null : words.under(x, y));
  }
  // The place on the ground under this point of the page.
  function spot(x, y) {
    raycaster.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera);
    for (let step = 0.2; step < 120; step += 0.28) {
      const point = raycaster.ray.at(step, v);
      if (point.y <= game.height(point.x, point.z)) return inside(point) ? { x: point.x, z: point.z } : null;
    }
    return null;
  }
  // Whoever stands nearby is there from the first moment on, and so are all their shaders.
  const near = new T.Group(),
    others = crowd(p, game.entities);
  camera.position.set(p.x, game.height(p.x, p.z) + 4, p.z + 8);
  // With no monster in sight their skins can wait until the hero has arrived.
  if (game.entities.some((e) => fiends[species[e.species]?.model] && dist(e, p) < 60)) yield* skins();
  const first = others.splice(0, 12);
  // Whoever comes before the lens turns to glass, and beasts have a glass of their own. So one of them is
  // among the first, also in a town.
  const nearest = others.findIndex((one) => one.beast);
  if (nearest >= 0 && !first.some((one) => one.beast)) first.push(...others.splice(nearest, 1));
  for (const build of first) {
    near.add(build());
    yield;
  }
  near.add(...[0, first.findIndex((one) => one.beast)].map((i) => near.children[i]).filter(Boolean).map(dressed));
  // The card makes their shaders while the painters finish what they wear.
  finish.prepare(camera);
  const shaders = compiled(near, { renderer, camera, scene, signal });
  yield* coats();
  yield* wardrobeWork();
  yield shaders;
  near.traverse(remember);
  yield* hang(renderer, paintsOf(scene, new Set(materials)));
  game.solids.add(yield* land.rest.steps());
  // Perhaps the land was begun for another hero, who stands elsewhere.
  yield* country.settling(p.x, p.z, round);
  // Two of a kind are drawn as one, and their common shadow has a shader of its own (throng.js). The hero
  // stands in for the first two that anybody will meet, and one chest and one portal for all that lies about.
  render(() => {
    const { single } = hero.userData,
      things = ['chest', 'portal'].map((kind) => game.entities.find((e) => e.kind === kind)),
      kin = [...things.filter(Boolean).map(pickup), shades(camera.localToWorld(new T.Vector3(0, 0, 3)))];
    kin.forEach((one) => one.traverse(remember));
    if (single) kin.push(...[0, 1].map(() => Object.assign(new T.Object3D(), { userData: { single } })));
    scene.add(...kin);
    country.wake(() => finish.draw(scene, camera), camera);
    scene.remove(...kin);
    if (single) single.visible = true;
  });
  // The rest follow between frames, and so does every mount that may be called for.
  function follow() {
    prewarm(further(p, others, game.zone.like), { renderer, camera, scene, signal, remember });
  }

  return {
    render,
    // Is somebody in sight who has no body yet?
    get crowded() {
      return crowded;
    },
    under,
    spot,
    tilt: lens.tilt,
    zoom: lens.zoom,
    dispose() {
      words.dispose();
      finish.dispose();
      scatter();
      scene.traverse(remember);
      raze({ scene, renderer, country }, land.seen);
    },
  };
}
