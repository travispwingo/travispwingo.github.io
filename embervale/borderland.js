// What lies beyond the edge of the map: wooded hills, ice, black crags and the southern sea, and on every
// road that leads out a reason why nobody passes today.
import * as T from './lib/three.module.min.js';
import { random, zones, dist, clamp } from './realm.js';
import { ends, noise, outerRoad } from './relief.js';
import { ground } from './groundwork.js';
import { crag, dyeOf, makings, seat } from './crags.js';
import { closings } from './closings.js';

const frame = [
  // x, z, width and depth of the sheets that close the map: north, south, west and east.
  { x: 180, z: -315, wide: 720, deep: 90 },
  { x: 180, z: 114, wide: 720, deep: 48 },
  { x: -135, z: -90, wide: 90, deep: 360 },
  { x: 495, z: -90, wide: 90, deep: 360 },
];
// [to the side, outward, size, 0 for the tall kind and 1 for the broad]
const shoulders = [
  [-10, 27, 1.5, 1], [-13, 36, 2.2, 0], [-9, 45, 1.7, 1], [-17, 48, 2.7, 0], [-14, 58, 2.4, 1],
  [-24, 42, 2.3, 0],
  [9, 25, 1.6, 0], [11, 33, 2.1, 1], [8, 42, 1.5, 0], [14, 46, 2.8, 0], [11, 56, 2, 1], [21, 38, 2.5, 0],
];
const outside = (x, z) => Math.hypot(Math.max(0, -90 - x, x - 450), Math.max(0, -270 - z, z - 90));
const nearest = (x, z) => zones.reduce((a, b) => (dist(a, { x, z }) <= dist(b, { x, z }) ? a : b));

export function* borderland(seed, world) {
  const { height, soil, addLand, addPiece, place, plant, material, clock, lamps } = world;
  const rand = random(seed + 4242);
  for (const sheet of frame) {
    const mesh = yield* ground(height, soil, { ...sheet, step: 3, rand });
    // See-through at the far end, so it has to wait for the sky and the landmarks behind it.
    mesh.renderOrder = -5;
    addLand(mesh, { reach: 250, patches: sheet.wide > 200 ? 18 : 3 });
  }
  const { land } = height,
    slope = (x, z) => Math.hypot(land(x + 2, z) - land(x - 2, z), land(x, z + 2) - land(x, z - 2)) / 4;
  // Nothing stands on a road, nor in the notch through which a pass looks out at the horizon.
  const kept = (x, z) => {
    const { road, sight, out } = outerRoad(x, z);
    return road < 7.5 || (out > 14 && sight < 8 + out * 0.06);
  };
  const stand = (zone, kind, x, z, scale, yaw) => {
    const [y, lie] = seat(kind, x, z, scale, land);
    place(crag(kind).mesh, x, z, scale, yaw, y, { max: 190, tint: dyeOf(zone), lie });
  };
  // Great crags break the line of the hills on both shoulders of a pass.
  for (const end of ends) {
    if (Math.cos(end.yaw) > 0.5) continue;
    const [s, c] = [Math.sin(end.yaw), Math.cos(end.yaw)],
      [tall, broad] = makings[end.zone];
    for (const [across, out, big, kind] of shoulders) {
      const a = across + rand() * 2 - 1,
        o = out + rand() * 4 - 2,
        x = end.x + c * a + s * o,
        z = end.z - s * a + c * o;
      if (outerRoad(x, z).road < 4 + big * 1.8) continue;
      stand(zones[end.zone], kind ? broad : tall, x, z, big, rand() * 6.283);
    }
  }
  // Woods climb the hills in drifts, thick at the foot and thin towards the ridges, and leave the faces bare.
  for (let j = 0; j < 5200; j++) {
    if (j % 700 === 0) yield;
    const x = rand() * 700 - 170,
      z = rand() * 480 - 350,
      e = outside(x, z),
      roll = rand(),
      size = 0.8 + rand() * 1.05,
      yaw = rand() * 6.283;
    if (e < 3 || e > 78 || kept(x, z)) continue;
    const y = land(x, z),
      s = slope(x, z);
    if (y < 0.4) continue;
    const zone = nearest(x, z);
    if (roll < 0.05 + 0.1 * clamp(s - 0.6, 0, 1)) {
      const list = makings[zone.id],
        kind = list[Math.floor(rand() * 3)],
        scale = size * (1.1 + 0.5 * clamp(s, 0, 1));
      stand(zone, kind, x, z, scale, yaw);
      continue;
    }
    const drift = noise(x * 0.05 + 9, z * 0.05) + 0.25 * (1 - e / 60);
    if (s > 1.15 || drift < 0.34 || roll > 0.92 - e * 0.004) continue;
    plant(zone, x, z, size, yaw, y);
  }
  yield;
  closings(height, material, addPiece, clock, lamps);
}
