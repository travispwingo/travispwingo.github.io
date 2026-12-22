import { combat, impactProgress } from './effects.js';
import { finishingPass } from './grade.js';
import { prewarm } from './prewarm.js';
import { campsite } from './camp.js';
import { halls } from './halls.js';
import { weather } from './weather.js';
import * as T from './lib/three.module.min.js';
import { animal } from './creatures.js';
import { person, animate, pickup, blob, disposeModelTexture } from './models.js';
import { actors } from './acting.js';
import { bladeTrails } from './trails.js';
import { fallTime } from './motion.js';
import { scenery } from './terrain.js';
import { petKinds, mounts, dist, clamp, inside } from './realm.js';
import { species } from './bestiary.js';
import { $ } from './ui.js';

// How long the clothes of the fallen take to come to rest, in seconds.
const settling = 1.4;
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

export function viewport(game, signal) {
  const p = game.p,
    canvas = $('#view'),
    tags = $('#tags');
  const renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.12, 310);
  const light = scenery(scene, p.seed, game.height);
  game.solids.add(scene.userData.terrain.trunks);
  const finish = finishingPass(renderer);
  const camp = campsite(scene, game, finish.emit);
  const interior = halls(scene, game, finish.emit);
  const shadows = new Map(),
    models = new Map(),
    labels = new Map();
  const me = new T.Group();
  // Equipment, pets and mounts can change many times within a session.
  // Remember their shared buffers even after the last instance leaves the scene.
  const geometries = new Set(),
    materials = new Set();
  function remember(obj) {
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) materials.add(obj.material);
  }
  function retire(obj) {
    obj.traverse(remember);
    obj.removeFromParent();
  }
  let hero, rider, companion, corpse, heroKey, mountKey, petKey;
  // The hero's body falls where it stood, so stay with it for a moment before following the spirit.
  let fallen = p.corpse ? -9 : null;
  const last = { facing: 0, look: 0 };
  // Springing backward carries the body, and the camera, through the air instead of moving it at once.
  const glide = { x: p.x, z: p.z, dx: 0, dz: 0, at: -9 };
  scene.add(me);
  const shadow = blob(1.7);
  scene.add(shadow);
  const cast = actors(game),
    blades = bladeTrails(scene);
  const effects = combat(scene, game, finish.emit);
  const sky = weather(scene, game);
  const petShadow = blob(1.45);
  scene.add(petShadow);
  const raycaster = new T.Raycaster(),
    v = new T.Vector3();
  const marker = new T.Vector3();
  let zoom = 8.6,
    tilt = 0.199;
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
  const nameplates = [];
  function label(id, x, y, z, words, style, used) {
    v.set(x, y, z).project(camera);
    if (v.z > 1 || v.z < -1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.12) return;
    used.add(id);
    let l = labels.get(id);
    if (!l) {
      l = document.createElement('div');
      tags.append(l);
      labels.set(id, l);
    }
    if (l.innerHTML !== words) l.innerHTML = words;
    if (l.className !== style) l.className = style;
    const left = Math.round((1 + v.x) * innerWidth * 0.5);
    const bottom = Math.round((1 - v.y) * innerHeight * 0.5);
    l.style.transform = 'translate(' + left + 'px,' + bottom + 'px) translate(-50%,-100%)';
    if (id.kind === 'npc' || id.kind === 'player') {
      const speech = words.includes('<b>');
      const width = speech ? 148 : Math.max(id.name.length, id.role?.length || 0) * 4 + 7;
      const height =
        (id.kind === 'npc' ? 36 : 18) + (words.includes('<strong>') ? 45 : 0) + (speech ? 36 : 0);
      nameplates.push({ l, left, bottom, width, height, npc: id.kind === 'npc' });
    }
  }
  function separateNames() {
    // Keep quest markers and NPC names clear even when a traveler passes behind them.
    const visible = nameplates.filter((n) => n.npc);
    for (const n of nameplates) {
      if (n.npc) continue;
      n.l.hidden = visible.some(
        (o) =>
          Math.abs(o.left - n.left) < o.width + n.width &&
          n.bottom > o.bottom - o.height &&
          n.bottom - n.height < o.bottom,
      );
      if (!n.l.hidden) visible.push(n);
    }
  }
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
  function render() {
    tuneResolution();
    const t = game.time,
      here = whereabouts(t),
      dying = here === p.corpse,
      h = game.height(here.x, here.z),
      used = new Set(),
      visible = new Set();
    const pose = effects.update(t);
    cast.begin(pose);
    nameplates.length = 0;
    const mount = game.flight ? 'Skywing' : p.riding ? mounts[p.mount] : null;
    if (heroKey !== JSON.stringify(p.worn) + !!p.corpse) {
      heroKey = JSON.stringify(p.worn) + !!p.corpse;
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
    petShadow.visible = false;
    if (companion) {
      companion.visible = !game.flight && !p.corpse && !game.pet.down;
      const c = game.pet;
      companion.position.set(c.x, game.height(c.x, c.z), c.z);
      petShadow.visible = companion.visible;
      petShadow.position.copy(companion.position);
      petShadow.position.y += 0.049;
      companion.rotation.y = c.yaw ?? 0;
      animate(companion, pose, c.moving, false, t - (c.strike ?? -9));
    }
    if (rider) animate(rider, pose, game.moving);
    const play = cast.hero(hero, !!rider);
    // Every mount says where its saddle is, so the rider takes each rise and dip of the canter.
    const seat = rider?.userData.seat;
    hero.userData.saddle = seat && { rise: seat.y - seat.rest, tip: seat.pitch };
    animate(hero, pose, play.moving, !!rider, play.since, play.casting);
    const jump = Math.sin((Math.PI * game.jump) / 0.68) * 1.15;
    const cruising = (game.altitude || 0) / 36;
    // Seat the pelvis on the saddle for each race. On foot, motion.js sets the pace.
    hero.position.y = seat ? seat.y - hero.userData.hipHeight * hero.scale.y : 0;
    hero.position.z = seat ? seat.z : 0;
    me.rotation.z = cruising * 0.108 * Math.sin(t * 1.24);
    const beat = cruising * 0.121 * Math.cos(t * 4.7);
    me.position.set(here.x, h + (game.altitude || 0) + jump + beat, here.z);
    me.visible = !dying;
    shadow.position.set(here.x, h + 0.045, here.z);
    me.rotation.y = play.way.yaw;
    if (!p.corpse) Object.assign(last, { facing: play.way.yaw, look: game.yaw });
    if (me.visible) blades.follow(hero, pose);
    const yaw = (dying ? last.look : game.yaw) + cruising * 1.304,
      angle = game.flight ? 0.64 - 0.341 * cruising : tilt;
    const distance = game.flight ? 13 - 2.6 * cruising : zoom;
    const back = distance * Math.cos(angle);
    const up = distance * Math.sin(angle);
    camera.position.set(
      here.x - back * Math.sin(yaw),
      me.position.y + 1.5 + up - jump * 0.8,
      here.z + back * Math.cos(yaw),
    );
    camera.position.y = Math.max(camera.position.y, game.height(camera.position.x, camera.position.z) + 1);
    marker.set(here.x, me.position.y + 1.66 - jump * 0.8 + (mount ? 0.66 : 0) - (dying ? 0.6 : 0), here.z);
    camera.lookAt(marker);
    effects.shake(camera, t);
    camera.updateMatrixWorld();
    light(camera, me.position, yaw, game);

    camp(t, effects.mote);
    interior(t, effects.mote);
    sky(t, camera);
    const drift = game.flight ? 32 : 62;
    for (const e of game.entities) {
      const d = dist(here, e);
      if (e.kind === 'lake' || d > drift) continue;
      // The fallen lie where they dropped, and sink away once there is nothing left to take.
      const alive = game.live(e),
        lying = !alive && e.kind === 'enemy' && !e.gone && e.fell !== undefined ? t - e.fell : -1;
      if (!alive && (lying < 0 || lying > (game.lootable(e) ? 75 : 7))) continue;
      if (e.kind === 'player' && game.focus !== e) {
        // Cull passers-by directly between the avatar and the orbit camera.
        v.set(e.x, game.height(e.x, e.z) + 1.18, e.z).project(camera);
        if (
          d < 1.2 ||
          (Math.abs(v.x) < 0.2 &&
            Math.abs(v.y) < 0.38 &&
            (camera.position.x - e.x) ** 2 + (camera.position.z - e.z) ** 2 < back * back)
        )
          continue;
      }
      // Nothing may stand between the lens and the hero.
      const lens = Math.hypot(camera.position.x - e.x, camera.position.z - e.z);
      if (lens < (['shrine', 'beacon'].includes(e.kind) ? 4.2 : 1.6) && d > 1.5) continue;
      const y = game.height(e.x, e.z);
      let mesh = models.get(e);
      if (!mesh) {
        mesh = figure(e);
        models.set(e, mesh);
        shadows.set(e, blob(1.55));
        scene.add(mesh, shadows.get(e));
      }
      visible.add(e);
      // The contact decal remains visible beyond the dynamic shadow range.
      const near = d < 20;
      if (mesh.userData.near !== near) {
        mesh.userData.near = near;
        mesh.traverse((child) => {
          if (child.isMesh) child.castShadow = near;
        });
      }
      mesh.visible = shadows.get(e).visible = true;
      const sinking = game.lootable(e) ? 0 : Math.max(0, lying - 5) * 0.6;
      const bob = e.moving && !mesh.userData.rig && !mesh.userData.pose ? 0.042 * Math.abs(Math.sin(t * 10)) : 0;
      mesh.position.set(e.x, y - sinking + bob, e.z);
      shadows.get(e).position.set(e.x, y + 0.052, e.z);
      const part = cast.other(mesh, e, alive);
      mesh.rotation.y = mesh.userData.way.yaw;
      topple(mesh, cast.falling(mesh, e, lying));
      // Creatures freeze when stunned or slain. People reel and fall, then rest once they lie still.
      const still = !mesh.userData.rig && (part.held || lying > 0 || e.down);
      const laid = mesh.userData.fall === 1 ? (mesh.userData.laid ?? pose) : undefined;
      mesh.userData.laid = laid;
      if (laid === undefined || pose - laid < settling)
        animate(mesh, still ? e.id : pose + e.id, part.moving, false, part.since, part.casting);
      if (mesh.userData.rig) blades.follow(mesh, pose);
      if (lying >= 0) {
        if (game.lootable(e))
          for (let i = 0; i < 6; i++) {
            const u = (t * 0.5 + i / 6) % 1;
            effects.mote(e.x + Math.sin(i * 2.4 + t) * 0.6, y + 0.3 + u * 1.3, e.z + Math.cos(i * 2.4 + t) * 0.6, 0.05 * Math.sin(u * Math.PI), 0xffd86b);
          }
        continue;
      }
      if (game.flight || d > 32 || p.corpse) continue;
      let name = e.name,
        kind = e.kind,
        top = mesh.userData.height ?? 2.5;
      if (e.kind === 'npc') {
        const mark = game.questMark(e) || (e.role === 'Flight trainer' ? '✦' : '');
        name = (mark ? '<strong>' + mark + '</strong>' : '') + e.name + '<small>' + e.role + '</small>';
        if (e.speaking > t && d < 14 && !mark) name = '<b>' + e.speech + '</b>' + name;
        if (d > 17 && !mark) continue;
      } else if (e.kind === 'player') {
        if (e.companion) kind += ' companion';
        else if (d > 15 || d < 1.8 || game.entities.some((n) => n.kind === 'npc' && dist(e, n) < 2.8)) continue;
        name = (e.speaking > t ? '<b>' + e.speech + '</b>' : '') + name;
      } else if (e.kind === 'enemy') {
        if (d > (e.engaged ? 32 : 14) && e !== game.focus) continue;
        top = (mesh.userData.height ?? 2.2) * (species[e.species].scale || 1);
        // Colour by difficulty, as every adventurer learns to read at a glance.
        const gap = e.level - p.level;
        kind += gap > 4 ? ' deadly' : gap > 2 ? ' hard' : gap > -3 ? ' even' : gap > -7 ? ' easy' : ' trivial';
        if (e.rank !== 'normal') kind += ' ' + e.rank;
        name = '<span>' + e.level + ' · ' + name + '</span>';
        if (e.engaged || e.hp < e.max) name += '<span class="plate"><i></i></span>';
        if (e.casting) name += '<span class="cast"><i></i><em>' + e.casting.name + '</em></span>';
      } else if (e.kind === 'wild') {
        name = e.name + ' ✦';
        top = e.name === 'Spirit stag' ? 3.44 : 2.3;
      } else {
        if (d > (e.kind === 'portal' ? 32 : 12) && e.kind !== 'beacon') continue;
        top = { herb: 1.15, chest: 1.15, ore: 1.6, portal: 5.6 }[e.kind] || 3.4;
      }
      if (e === game.focus) kind += ' focused';
      label(e, e.x, y + top, e.z, name, kind, used);
      const tag = e.kind === 'enemy' && labels.get(e);
      if (tag) {
        // Move the bars without rebuilding their markup.
        tag.querySelector('.plate i')?.style.setProperty('width', (100 * e.hp) / e.max + '%');
        const c = e.casting;
        if (c) tag.querySelector('.cast i')?.style.setProperty('width', (100 * (t - c.start)) / (c.end - c.start) + '%');
      }
    }
    effects.finish(t);
    for (const [e, m] of models)
      if (!visible.has(e)) m.visible = shadows.get(e).visible = false;
    blades.draw(pose);
    if (p.corpse) {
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
      label('corpse', x, y + 1.66, z, '✦ Your body', 'wild', used);
    } else if (corpse) {
      retire(corpse);
      corpse = null;
    }
    for (const f of game.effects) {
      const age = impactProgress(f, t, p.job);
      if (age < 0 || age > 1 || !f.text) continue;
      const drift = (f.from?.x ?? f.x) - f.x;
      const x = f.x + Math.sign(drift) * 0.51 * age;
      label(f, x, game.height(f.x, f.z) + 2.19 + age * 1.81, f.z, f.text, 'damage ' + (f.kind || '') + (f.crit ? ' crit' : '') + (f.tick ? ' tick' : ''), used);
      const tag = labels.get(f);
      if (!tag) continue;
      tag.style.color = '#' + f.color.toString(16).padStart(6, '0');
      tag.style.opacity = Math.min(1, (1 - age) * 3.45);
      tag.style.transform += ' scale(' + (f.crit ? 1.35 : 1) * (1 + 0.3 * Math.sin(Math.min(1, age * 4) * Math.PI)) + ')';
    }
    for (const [id, el] of labels)
      if (!used.has(id)) {
        el.remove();
        labels.delete(id);
      }
    separateNames();
    finish.draw(scene, camera);
  }
  function pick(x, y) {
    raycaster.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, camera);
    const objects = [];
    for (const [e, m] of models)
      if (m.visible) {
        if (e.kind === 'enemy' && !game.live(e) && !game.lootable(e)) continue;
        m.userData.entity = e;
        objects.push(m);
      }
    const hit = raycaster.intersectObjects(objects, true)[0];
    if (hit && !p.corpse) {
      let obj = hit.object;
      while (obj && !obj.userData.entity) obj = obj.parent;
      const e = obj.userData.entity;
      game.focus = e;
      if (dist(p, e) < game.reach(e)) game.interact(e);
      else game.route(e, true);
      return;
    }
    for (const [e, el] of labels)
      if (typeof e === 'object' && e.kind) {
        const r = el.getBoundingClientRect();
        if (x > r.left - 6 && x < r.right + 6 && y > r.top - 5 && y < r.bottom + 6)
          return game.route(e, true);
      }
    for (let step = 0.2; step < 120; step += 0.28) {
      const point = raycaster.ray.at(step, v);
      if (point.y <= game.height(point.x, point.z)) {
        if (inside(point)) game.route(point);
        return;
      }
    }
  }
  // Everyone in the realm, nearest first, is carved and painted between frames.
  const crowd = new Map();
  for (const e of [...game.entities].sort((a, b) => dist(p, a) - dist(p, b))) {
    if (!['enemy', 'wild', 'npc', 'player'].includes(e.kind)) continue;
    const look = e.species ?? [e.kind, e.name, e.race, e.job, e.role, e.woman, e.worn].join();
    if (!crowd.has(look)) crowd.set(look, () => figure(e));
  }
  prewarm([...crowd.values()], { renderer, camera, scene, signal });

  return {
    render,
    pick,
    look: (dx, dy) => {
      game.yaw += dx;
      tilt = clamp(tilt + dy, 0.075, 1.2);
    },
    zoom: (n) => (zoom = clamp(zoom + n, 3.5, 18)),
    dispose() {
      tags.replaceChildren();
      scene.traverse((obj) => {
        if (obj.isInstancedMesh) obj.dispose();
        remember(obj);
      });
      scene.traverse((o) => o.shadow?.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
      scene.userData.terrain.atlas.dispose();
      for (const map of scene.userData.skyTextures) map.dispose();
      disposeModelTexture(renderer);
      finish.dispose();
      renderer.dispose();
    },
  };
}
