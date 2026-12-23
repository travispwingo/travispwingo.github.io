import { combat } from './effects.js';
import { finishingPass } from './grade.js';
import { prewarm, compiled, coats, skins } from './prewarm.js';
import { campsite } from './camp.js';
import { halls } from './halls.js';
import { weather } from './weather.js';
import * as T from './lib/three.module.min.js';
import { animal } from './creatures.js';
import { fiends } from './fiends.js';
import { fauna, faunaOf } from './fauna.js';
import { person, animate, pickup, disposeModelTexture } from './models.js';
import { contacts } from './contacts.js';
import { actors } from './acting.js';
import { bladeTrails } from './trails.js';
import { fallTime } from './motion.js';
import * as terrain from './terrain.js';
import { createWorld, petKinds, mounts, dist, clamp, inside, waterDepth, groundAt, zoneAt } from './realm.js';
import { footstep } from './audio.js';
import { species } from './bestiary.js';
import { chase } from './lens.js';
import { plates } from './plates.js';
import { waymark } from './waymark.js';
import { dressed, veil, unveil } from './veil.js';
import { jumpTime, jumpHeight } from './steering.js';
import { options } from './settings.js';
import { once } from './steps.js';
import { $ } from './ui.js';

// How long the clothes of the fallen take to come to rest, in seconds.
const settling = 1.4;
const deep = 1.15; // metres of water in which people swim, as the hero does (travel.js)
// Choose a body for anyone or anything in the world.
function figure(e) {
  // A villager's trade doubles as a costume.
  if (e.kind === 'player' || e.kind === 'npc')
    return person(e.race, e.job, e.worn, false, e.companion ? '' : e.role, e.woman);
  if (e.kind === 'wild') return animal(e.name);
  if (e.kind !== 'enemy') return pickup(e);
  const s = species[e.species];
  const mesh =
    s.model === 'person'
      ? person(s.race, s.job, [1, 1, null, null], false, s.look, s.woman)
      : animal(s.model, s.tint);
  mesh.scale.multiplyScalar(s.scale || 1);
  return mesh;
}

// Everybody in this world who looks different from the others, the nearest to `p` first, and how to build each.
export function crowd(p, entities) {
  const looks = new Map([['hero', () => person(p.race, p.job, p.worn, !!p.corpse, '', p.woman)]]);
  for (const e of [...entities].sort((a, b) => dist(p, a) - dist(p, b))) {
    if (!['enemy', 'wild', 'npc', 'player'].includes(e.kind)) continue;
    const look = e.species ?? [e.kind, e.name, e.race, e.job, e.role, e.woman, e.worn].join();
    if (!looks.has(look)) looks.set(look, () => figure(e));
  }
  return [...looks.values()];
}
// The land around a hero. Nothing in it asks for the graphics card, so it can be made while the menu is open.
const homeland = ({ seed, x, z }, height, entities) =>
  once(function* () {
    const scene = new T.Scene(),
      land = yield* terrain.growing(scene, seed, height, entities);
    yield* land.around({ x, z });
    return { scene, light: land.update };
  });
let ahead = null;
// Begin with the land of whoever will probably be chosen (prewarm.js). viewport() goes on from there.
export function foresee(p) {
  if (ahead?.seed !== p.seed) {
    const { height, entities } = createWorld(p.seed);
    ahead = { seed: p.seed, land: homeland(p, height, entities) };
  }
  return ahead.land.steps();
}
// How many steps of this hero's land have been taken already.
export const foreseen = (p) => (ahead?.seed === p.seed ? ahead.land.taken : 0);
// Built in short steps, so that the curtain in front of it can show how far it has come (steps.js).
export function* viewport(game, signal) {
  const p = game.p,
    canvas = $('#view');
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const camera = new T.PerspectiveCamera(56, 1, 0.12, 310);
  yield;
  const land = ahead?.seed === p.seed ? ahead.land : homeland(p, game.height, game.entities);
  ahead = null;
  const { scene, light } = yield* land.steps();
  game.solids.add(scene.userData.terrain.trunks);
  const life = fauna(scene, game);
  const finish = finishingPass(renderer);
  const camp = campsite(scene, game, finish.emit);
  const interior = halls(scene, game, finish.emit);
  yield;
  const models = new Map();
  const me = new T.Group();
  // Equipment, pets and mounts can change many times within a session.
  // Remember their shared buffers even after the last instance leaves the scene.
  const geometries = new Set(),
    materials = new Set(),
    skeletons = new Set();
  function remember(obj) {
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) materials.add(obj.material);
    if (obj.skeleton) skeletons.add(obj.skeleton);
  }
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
    crowded = false;
  scene.add(me);
  const soles = contacts(scene, game.height);
  const cast = actors(game),
    blades = bladeTrails(scene);
  const effects = combat(scene, game, finish.emit);
  const sky = weather(scene, game);
  const raycaster = new T.Raycaster(),
    v = new T.Vector3(),
    feet = new T.Vector3();
  const lens = chase(game, camera, scene),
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
  function render() {
    tuneResolution();
    const t = game.time,
      now = performance.now(),
      dt = clamp((now - drawn) / 1000, 0, 0.1),
      here = whereabouts(t),
      dying = here === p.corpse,
      visible = new Set();
    drawn = now;
    // Only so many milliseconds of a frame go into new bodies. Whoever is left waits for the next.
    let rest = 14;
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
    // With a wall at the hero's back the lens comes so close that it looks past him.
    const solid = clamp((lens.distance - 0.95) / 0.9, 0, 1);
    veil(hero, solid, dt);
    if (rider) veil(rider, solid, dt);
    hero.visible = hero.userData.solid !== 0;
    if (options.shake) effects.shake(camera, t);
    camera.updateMatrixWorld();
    light(camera, me.position, yaw, game);

    camp(t, effects.mote);
    interior(t, effects.mote);
    sky(t, camera);
    walkPet(t, pose, dt);
    life(t, dt);
    const drift = game.flight ? 32 : 62;
    for (const e of game.entities) {
      const d = dist(here, e);
      if (e.kind === 'lake' || d > drift) continue;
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
        embody(e);
        rest -= performance.now() - began;
      }
      const mesh = place(e, d, t, pose, dt, alive, lying);
      visible.add(e);
      if (lying < 0 && !game.flight && d <= 32 && !p.corpse) words.name(e, mesh, mesh.position.y, d);
    }
    effects.finish(t);
    for (const [e, m] of models)
      if (!visible.has(e)) {
        m.visible = false;
        if (m.userData.veil) unveil(m);
      }
    blades.draw(pose);
    layToRest(t);
    words.finish(models);
    way.draw(dt);
    soles.finish();
    finish.draw(scene, camera);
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
    const c = game.pet;
    companion.position.set(c.x, game.height(c.x, c.z), c.z);
    if (companion.visible) soles.under(c.x, c.z, 1.45);
    companion.rotation.y = c.yaw ?? 0;
    animate(companion, pose, c.moving, false, t - (c.strike ?? -9));
    veil(companion, lens.solidity(c, companion.position.y, companion.userData.height ?? 1.2, 0.8, 0.35), dt);
  }
  function embody(e) {
    const mesh = figure(e);
    models.set(e, mesh);
    scene.add(mesh);
  }
  // Show anybody or anything of the world for this moment, and return its body.
  function place(e, d, t, pose, dt, alive, lying) {
    const y = game.height(e.x, e.z),
      mesh = models.get(e);
    // Further away only the patch under the feet is left of the shadow.
    const near = d < 20;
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
    // Creatures of stone, bone and fire freeze when stunned, and all of them when slain. The others reel and fall.
    const still = !mesh.userData.rig && ((part.held && !mesh.userData.pose) || lying > 0 || e.down);
    const laid = mesh.userData.fall === 1 ? (mesh.userData.laid ?? pose) : undefined;
    mesh.userData.laid = laid;
    if (laid === undefined || pose - laid < settling)
      animate(mesh, still ? e.id : pose + e.id, part.moving, false, part.since, part.casting);
    if (mesh.userData.rig) blades.follow(mesh, pose);
    const [tall, long, broad] = bulk(e, mesh);
    veil(mesh, lying > 0 ? 1 : lens.solidity({ x: e.x, z: e.z, yaw: mesh.rotation.y }, y, tall, long, broad), dt);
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
  for (const build of others.splice(0, 12)) {
    near.add(build());
    yield;
  }
  near.add(...near.children.slice(0, 1).map(dressed));
  yield* coats();
  finish.prepare(camera);
  yield compiled(near, { renderer, camera, scene, signal });
  near.traverse(remember);
  // The great paintings go to the graphics card one by one, and not all with the first picture.
  const surfaces = new Set(materials),
    paintings = new Set();
  scene.traverse(({ material }) => material && surfaces.add(material));
  for (const m of surfaces)
    for (const { value } of [{ value: m.map }, ...Object.values(renderer.properties.get(m).uniforms ?? {})])
      if (value?.isTexture && !value.isRenderTargetTexture && value.image) paintings.add(value);
  for (const map of paintings) {
    renderer.initTexture(map);
    yield;
  }
  // The rest follow between frames, and so does every mount that may be called for.
  const steeds = p.stable.map((n) => () => animal(mounts[n]));
  prewarm([...steeds, ...others, ...faunaOf(zoneAt(p.x, p.z).id)], { renderer, camera, scene, signal, remember });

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
      scene.traverse((obj) => {
        if (obj.isInstancedMesh) obj.dispose();
        remember(obj);
      });
      scene.traverse((o) => o.shadow?.dispose());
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
      scene.userData.terrain.atlas.dispose();
      for (const map of scene.userData.skyTextures) map.dispose();
      disposeModelTexture(renderer);
      finish.dispose();
      renderer.dispose();
    },
  };
}
