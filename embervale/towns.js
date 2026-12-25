// Raises towns and wilderness sites one at a time, nearest first, so entering the world stays quick.
import * as T from './lib/three.module.min.js';
import { zones, sites, levels } from './realm.js';
import { towns, graveyards } from './plots.js';
import { Yard } from './masonry.js';
import { finished } from './handover.js';
import { lull } from './steps.js';
import { palettes } from './joinery.js';
import { houses, towers } from './buildings.js';
import { leafMaterial } from './woodland.js';
import { square, pier } from './squares.js';
import { inn } from './inns.js';
import { room } from './taproom.js';
import { post } from './fittings.js';
import { camp } from './camps.js';
import { den } from './dens.js';
import { lair } from './lairs.js';
import { facade } from './facades.js';
import { wayside } from './waysides.js';
import { story } from './stories.js';
import { stories } from './haunts.js';
import { graveyard } from './graveyards.js';
import { pour, liquidMaterial } from './liquids.js';
import { hang, linenMaterial } from './linen.js';
import { barnyard } from './barnyard.js';
import { boards, lagoon } from './layout.js';
import { plaza } from './plaza.js';

// One quarter of a town, so that whatever stands behind the camera costs nothing.
const quarterOf = (x, z) => (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0);
function buildings(y, id, ground, quarter) {
  const { houses: plots, towers: keeps } = towns[id];
  plots.forEach(([x, z, yaw, kind], i) => {
    // The houses of Reedwatch stand on piles over the lagoon.
    const h = id === lagoon.zone ? boards : ground(x, z);
    if (quarterOf(x, z) === quarter) y.at(x, h, z, yaw, () => houses[id](y, i, { kind }));
  });
  keeps.forEach(([x, z, scale], i) => {
    if (quarterOf(x, z) === quarter) y.at(x, ground(x, z) - 0.05, z, 0, () => towers[id](y, i), scale);
  });
}
const lamp = (c) => ({ tint: c.glass, light: c.light, wood: c.wood });
// The post that guides travellers to the Pathfinder.
function lookoutPost(y, id, ground) {
  y.at(-38, ground(-38, -24), -24, 0, () => post(y, 0, 0, lamp(palettes[id])));
}

export function settle(scene, seed, height, material) {
  const hearths = { lights: [], fires: [], smokes: [], sparks: [] };
  const works = [];
  // Every plan is measured from a town square, which may lie high above the next one.
  const plan = (id, x, z, reach, draw, fine = 24) => works.push({ id, x, z, reach, draw, fine });
  for (const zone of zones) {
    const id = zone.id,
      ground = (x, z) => height(zone.x + x, zone.z + z) - levels[id],
      { inn: plot } = towns[id];
    // Draw something that stands at (x, z) of a town in the frame of the town.
    const here = (x, z, reach, draw, fine) =>
      plan(id, zone.x + x, zone.z + z, reach, (y) => y.at(-x, 0, -z, 0, () => draw(y)), fine);
    for (let q = 0; q < 4; q++) here(
      q % 2 ? 12 : -12, q > 1 ? 12 : -12, 150, (y) => buildings(y, id, ground, q)
    );
    here(0, 0, 130, (y) => square(y, id, ground));
    here(plot.x, plot.z, 150, (y) => y.at(plot.x, 0, plot.z, plot.yaw, () => inn(y, id, plot)));
    // Its room is a plan of its own: seen through the door, bottles and all only from close by.
    here(plot.x, plot.z, 42, (y) => y.at(plot.x, 0, plot.z, plot.yaw, () => room(y, id, plot)), 9);
    here(21, 10, 80, (y) => pier(y, id));
    here(-38, -24, 60, (y) => lookoutPost(y, id, ground));
    const yard = graveyards[id];
    here(yard.x, yard.z, 90, (y) =>
      y.at(yard.x, 0, yard.z, 0, () => graveyard(y, id, yard, (x, z) => ground(yard.x + x, yard.z + z))));
    const c = palettes[id];
    for (let dir = 0; dir < 4; dir++) {
      const x = [0, 54, 0, -54][dir],
        z = [-54, 0, 54, 0][dir];
      here(x, z, 118, (y) => wayside(y, zone, dir, ground, { tint: c.glass, light: c.light }));
    }
  }
  for (const s of stories)
    plan(s.zone, zones[s.zone].x + s.x, zones[s.zone].z + s.z, 110, (y) =>
      story(y, s, (x, z) => height(zones[s.zone].x + s.x + x, zones[s.zone].z + s.z + z) - levels[s.zone]),
    );
  const kinds = { camp, den, lair, portal: facade };
  // Every site opens towards the middle of its own zone.
  const facing = (s) => Math.atan2(zones[s.zone].x - s.x, zones[s.zone].z - s.z);
  for (const s of sites)
    plan(
      s.zone, s.x, s.z, 125,
      (y) => kinds[s.kind](y, s.zone, (x, z) => height(s.x + x, s.z + z) - levels[s.zone], facing(s))
    );
  const clock = { value: 0 },
    sight = { value: 8 };
  const foliage = leafMaterial(clock, sight),
    liquid = liquidMaterial(clock),
    linen = linenMaterial(material, clock);
  // One corner of each, never to be seen: whoever sets out far from any town finds their shaders ready all the same.
  const corner = new T.BufferGeometry().setFromPoints([1, 2, 3].map(() => new T.Vector3()));
  for (const stuff of [foliage, liquid, linen]) {
    const sample = new T.Mesh(corner, stuff);
    Object.assign(sample, { visible: false, castShadow: stuff === foliage });
    scene.add(sample);
  }
  const moving = [];
  function raise(work) {
    const y = new Yard(seed + work.x * 3 + work.z * 7 + work.reach);
    y.at(work.x, levels[work.id], work.z, 0, () => work.draw(y));
    work.mesh = finished(y, material);
    // The roof of the inn throws the shadow for all that stands below it.
    work.casts = work.fine >= 24;
    work.mesh.geometry.computeBoundingBox();
    if (y.canopy) work.mesh.add(y.canopy.mesh(foliage));
    if (y.liquids.length) work.mesh.add(pour(y.liquids, liquid));
    if (y.cloth) work.mesh.add(hang(y.cloth, linen));
    for (const { yard, frame, act } of y.movers) {
      const mount = new T.Group(),
        part = finished(yard, material, true);
      frame.decompose(mount.position, mount.quaternion, mount.scale);
      mount.add(part);
      work.mesh.add(mount);
      moving.push({ part, act, mount, home: work.mesh });
    }
    scene.add(work.mesh);
    for (const key of ['lights', 'fires', 'smokes', 'sparks']) hearths[key].push(...y[key]);
  }
  const floors = plaza(scene, height),
    pets = barnyard(scene, height, material);
  let wait = 0;
  const range = (w, at) => Math.hypot(w.x - at.x, w.z - at.z),
    inSight = (at) => works.filter((w) => !w.mesh && range(w, at) < 75);
  return {
    hearths,
    // Whatever is in sight from here, one plan at a time, before anybody looks.
    *around(at) {
      for (const work of inSight(at)) {
        raise(work);
        yield;
      }
    },
    update(camera, player, time, beam) {
      clock.value = time;
      sight.value = camera.position.distanceTo(player);
      // Build whatever is in sight at once, and between frames what will be soon. Whoever wanders through the open
      // land needs none of it.
      inSight(player).forEach(raise);
      const next = works.filter((w) => !w.mesh && range(w, player) < w.reach + 90)
        .sort((a, b) => range(a, player) - range(b, player))[0];
      if (next && ++wait > 12) {
        wait = -Infinity;
        lull().then(() => {
          wait = 0;
          if (!next.mesh) raise(next);
        });
      }
      for (const w of works)
        if (w.mesh) {
          w.mesh.visible = Math.hypot(w.x - camera.position.x, w.z - camera.position.z) < w.reach;
          w.mesh.userData.simplify(camera.position, w.fine);
          w.mesh.castShadow = w.casts && (!beam || beam.meets(w.mesh.geometry.boundingBox));
        }
      pets(player, time);
      // Only what is near enough to be seen moving is moved.
      for (const { part, act, mount, home } of moving)
        if (home.visible && mount.position.distanceToSquared(player) < 70 * 70) act(part, time);
      for (const f of floors)
        f.visible = Math.hypot(f.position.x - camera.position.x, f.position.z - camera.position.z) < 90;
    },
  };
}
