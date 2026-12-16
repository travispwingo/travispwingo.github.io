import { combat, impactProgress } from './effects.js';
import { finishingPass } from './grade.js';
import { campsite } from './camp.js';
import * as T from './lib/three.module.min.js';
import { animal } from './creatures.js';
import { person, animate, gaitSpeed, pickup, blob, disposeModelTexture } from './models.js';
import { scenery } from './terrain.js';
import { petKinds, mounts, dist, clamp, inside } from './realm.js';
import { $ } from './ui.js';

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
  const finish = finishingPass(renderer);
  const camp = campsite(scene, game, finish.emit);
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
  scene.add(me);
  const shadow = blob(1.7);
  scene.add(shadow);
  const effects = combat(scene, game, finish.emit);
  const petShadow = blob(1.45);
  scene.add(petShadow);
  const raycaster = new T.Raycaster(),
    v = new T.Vector3();
  const marker = new T.Vector3();
  const dust = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ blending: T.AdditiveBlending, transparent: true, depthWrite: false }),
    520,
  );
  const mote = new T.Object3D(),
    tint = new T.Color();
  scene.add(dust);
  dust.frustumCulled = false;
  function particle(x, y, z, r, c) {
    if (dust.count >= 520) return;
    mote.position.set(x, y, z);
    mote.scale.setScalar(r);
    mote.updateMatrix();
    dust.setMatrixAt(dust.count, mote.matrix);
    dust.setColorAt(dust.count++, tint.setHex(c));
  }
  function particles(t) {
    dust.count = 0;
    camp(t, particle);
    for (const f of game.effects) {
      const a = impactProgress(f, t, p.job);
      if (a < 0) continue;
      const y = game.height(f.x, f.z);
      for (let i = 0; i < 23; i++) {
        const angle = i * 2.4,
          r = a * (0.36 + i * 0.06);
        particle(
          f.x + Math.cos(angle) * r,
          y + 0.87 + a * (i % 7) - 3 * a * a,
          f.z + Math.sin(angle) * r,
          (1 - a) * 0.12,
          f.color,
        );
      }
    }
    if (game.fishing) {
      const pond = game.nearest('lake', 10);
      if (pond)
        for (let i = 0; i < 22; i++) {
          const r = (t % 1.6) * 1.3,
            a = (i * Math.PI) / 11;
          particle(pond.x + r * Math.cos(a), -0.11, pond.z + r * Math.sin(a), 0.056, 0xb6ffff);
        }
    }
    const snowy = game.zone.id === 5;
    for (let i = 0; i < (snowy ? 320 : 105); i++) {
      const x = ((Math.sin(i * 9.2) * 24 - p.x + 610) % 40) - 20 + p.x;
      const z = ((Math.cos(i * 8.9) * 24 - p.z + 610) % 40) - 20 + p.z;
      const y = snowy ? 10 - ((i * 2.36 + t * 1.2) % 10) : 1.45 + 0.95 * Math.sin(i + t * 0.75);
      particle(
        x + Math.cos(t * 0.5 + i),
        game.height(x, z) + y,
        z,
        snowy ? 0.051 : 0.033 * (0.63 + 0.37 * Math.sin(t + i)),
        snowy ? 0xffffff : 0xf6cd68,
      );
    }
    dust.instanceMatrix.needsUpdate = true;
    dust.instanceColor.needsUpdate = true;
  }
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
  function render() {
    tuneResolution();
    const t = game.time,
      h = game.height(p.x, p.z),
      used = new Set(),
      visible = new Set();
    const pose = effects.update(t);
    nameplates.length = 0;
    const mount = game.flight ? 'Skywing' : p.riding ? mounts[p.mount] : null;
    if (heroKey !== String(p.worn) + !!p.corpse) {
      heroKey = String(p.worn) + !!p.corpse;
      if (hero) retire(hero);
      hero = person(p.race, p.job, p.worn, !!p.corpse);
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
      companion.visible = !game.flight && !p.corpse;
      const c = game.pet;
      companion.position.set(c.x, game.height(c.x, c.z), c.z);
      petShadow.visible = companion.visible;
      petShadow.position.copy(companion.position);
      petShadow.position.y += 0.049;
      companion.rotation.y = c.yaw ?? 0;
      animate(companion, pose, c.moving);
    }
    if (rider) animate(rider, pose, game.moving);
    animate(hero, pose, game.moving && !rider, !!rider, pose - (game.swing ?? -1));
    const jump = Math.sin((Math.PI * game.jump) / 0.68) * 1.15;
    const cruising = (game.altitude || 0) / 36;
    // Seat the pelvis at the saddle for each race, behind the flight feathers.
    const gait = gaitSpeed((rider || hero).userData);
    hero.position.y =
      (rider ? 1.754 - hero.userData.hipHeight * hero.scale.y : 0) +
      (game.moving ? 0.051 * Math.abs(Math.sin(t * gait)) : 0.01 * Math.sin(t * 3));
    hero.position.z = rider ? (game.flight ? -0.362 : -0.147) : 0;
    me.rotation.z = cruising * 0.108 * Math.sin(t * 1.24);
    const beat = cruising * 0.121 * Math.cos(t * 4.7);
    me.position.set(p.x, h + (game.altitude || 0) + jump + beat, p.z);
    shadow.position.set(p.x, h + 0.045, p.z);
    me.rotation.y = game.playerYaw;
    const yaw = game.yaw + cruising * 1.304,
      angle = game.flight ? 0.64 - 0.341 * cruising : tilt;
    const distance = game.flight ? 13 - 2.6 * cruising : zoom;
    const back = distance * Math.cos(angle);
    const up = distance * Math.sin(angle);
    camera.position.set(
      p.x - back * Math.sin(yaw),
      me.position.y + 1.5 + up - jump * 0.8,
      p.z + back * Math.cos(yaw),
    );
    camera.position.y = Math.max(camera.position.y, game.height(camera.position.x, camera.position.z) + 1);
    marker.set(p.x, me.position.y + 1.66 - jump * 0.8 + (mount ? 0.66 : 0), p.z);
    camera.lookAt(marker);
    effects.shake(camera, t);
    camera.updateMatrixWorld();
    light(camera, me.position, yaw, game);

    particles(t);
    const drift = game.flight ? 32 : 62;
    for (const e of game.entities) {
      const d = dist(p, e);
      if (e.kind === 'lake' || d > drift || !game.live(e)) continue;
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
      const y = game.height(e.x, e.z);
      let mesh = models.get(e);
      if (!mesh) {
        mesh = ['player', 'npc'].includes(e.kind)
          ? person(e.race, e.job)
          : ['wild', 'enemy'].includes(e.kind)
            ? animal(e.name)
            : pickup(e);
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
      mesh.position.set(e.x, y + (e.moving ? 0.042 * Math.abs(Math.sin(t * 10)) : 0), e.z);
      shadows.get(e).position.set(e.x, y + 0.052, e.z);
      mesh.rotation.y = e.kind === 'npc' ? Math.atan2(p.x - e.x, p.z - e.z) : e.yaw || 0;
      animate(mesh, pose + e.id, !!e.moving);
      if (game.flight || d > 32 || p.corpse) continue;
      let name = e.name,
        kind = e.kind,
        top = [2.51, 2.58, 2.94, 2.1][e.race] ?? 2.5;
      if (e.kind === 'npc') {
        const mark = game.questMark(e) || (e.role === 'Flight trainer' ? '✦' : '');
        name = (mark ? '<strong>' + mark + '</strong>' : '') + e.name + '<small>' + e.role + '</small>';
        if (e.speaking > t && d < 14 && !mark) name = '<b>' + e.speech + '</b>' + name;
        if (d > 17 && !mark) continue;
      } else if (e.kind === 'player') {
        if (d > 15 || d < 1.8 || game.entities.some((n) => n.kind === 'npc' && dist(e, n) < 2.8)) continue;
        name = (e.speaking > t ? '<b>' + e.speech + '</b>' : '') + name;
      } else if (e.kind === 'enemy') {
        if (d > 14 && e !== game.focus) continue;
        top = [1.99, 1.9, 1.93, 2.38, 2.94, 3.72][e.zone];
        name = e.level + ' · ' + name;
      } else if (e.kind === 'wild') {
        name = e.name + ' ✦';
        top = e.name === 'Spirit stag' ? 3.44 : 2.3;
      } else {
        if (d > 12 && e.kind !== 'beacon') continue;
        top = e.kind === 'herb' || e.kind === 'chest' ? 1.15 : 3.4;
      }
      if (e === game.focus) kind += ' focused';
      label(e, e.x, y + top, e.z, name, kind, used);
    }
    for (const [e, m] of models) if (!visible.has(e)) m.visible = shadows.get(e).visible = false;
    if (p.corpse) {
      if (!corpse) {
        corpse = person(p.race, p.job, p.worn);
        corpse.rotation.z = Math.PI / 2;
        scene.add(corpse);
      }
      const { x, z } = p.corpse,
        y = game.height(x, z);
      corpse.position.set(x + 1, y + 0.4, z);
      label('corpse', x, y + 1.66, z, '✦ Your body', 'wild', used);
    } else if (corpse) {
      retire(corpse);
      corpse = null;
    }
    for (const f of game.effects) {
      const age = impactProgress(f, t, p.job);
      if (age < 0) continue;
      const drift = (f.from?.x ?? f.x) - f.x;
      const x = f.x + Math.sign(drift) * 0.51 * age;
      label(f, x, game.height(f.x, f.z) + 2.19 + age * 1.81, f.z, f.text, 'damage', used);
      const tag = labels.get(f);
      if (!tag) continue;
      tag.style.color = '#' + f.color.toString(16).padStart(6, '0');
      tag.style.opacity = Math.min(1, (1 - age) * 3.45);
      tag.style.transform += ' scale(' + (1 + 0.3 * Math.sin(Math.min(1, age * 4) * Math.PI)) + ')';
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
