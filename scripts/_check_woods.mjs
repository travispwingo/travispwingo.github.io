// Node-only checks of the woods, the hours of the day and the weather. No browser needed.
import assert from 'node:assert/strict';
import { Vector3 } from '../embervale/lib/three.module.min.js';
import { zones, createWorld, roadDistance, waterAt } from '../embervale/realm.js';
import {
  air,
  blend,
  breathe,
  emptyMood,
  overcast,
  phases,
  weatherAt,
  weatherClock,
} from '../embervale/climate.js';
import { surface } from '../embervale/paint.js';
import { forest, reach } from '../embervale/woodland.js';

// The day: the shares of dawn, day, evening and night always make one whole, and nothing jumps.
let before = phases(0);
for (let h = 0; h < 24; h += 0.05) {
  const now = phases(h),
    sum = Object.values(now).reduce((a, b) => a + b, 0);
  assert(Math.abs(sum - 1) < 1e-9, 'the phases of ' + h.toFixed(2) + ' add up to ' + sum);
  for (const key in now) assert(Math.abs(now[key] - before[key]) < 0.06, key + ' jumps at ' + h.toFixed(2));
  before = now;
}
assert.equal(phases(12.5).day, 1);
assert.equal(phases(17.5).gold, 1);
assert.equal(phases(23).night, 1);

// The weather: the same for the same second, never sudden, mostly fair, and of a kind that suits the land.
const suits = [
  ['rain', 'fog'],
  ['rain', 'fog'],
  ['rain', 'fog'],
  ['ash'],
  ['petals', 'fog', 'rain'],
  ['snow', 'fog'],
];
for (const zone of zones) {
  let last = weatherAt(zone.id, 0).amount,
    fair = 0;
  const seen = new Set(),
    span = 90000;
  assert.equal(last, 0, 'a new hero wakes in bad weather');
  for (let t = 1; t < span; t++) {
    const { kind, amount } = weatherAt(zone.id, t);
    assert(amount >= 0 && amount <= 1.001);
    assert(Math.abs(amount - last) < 0.05, 'the weather of ' + zone.name + ' jumps');
    last = amount;
    if (kind === 'clear') fair++;
    else seen.add(kind);
  }
  assert.deepEqual(weatherAt(zone.id, 5000), weatherAt(zone.id, 5000));
  assert(
    fair / span > 0.45 && fair / span < 0.8,
    zone.name + ' is fair ' + Math.round((100 * fair) / span) + '%',
  );
  assert(seen.size, zone.name + ' has no weather');
  for (const kind of seen) assert(suits[zone.id].includes(kind), kind + ' in ' + zone.name);
}
assert.equal(weatherAt(6, 5000).amount, 0, 'it rains in a dungeon');

// What the hero sees of it: a storm darkens the mood, wets the ground, and stops at the door of a dungeon.
const stormy = (id) => {
  for (let t = 0; t < 90000; t += 5) {
    const { kind, amount } = weatherAt(id, t);
    if (kind === 'rain' && amount > 0.6) return t;
  }
};
const game = { time: 0, p: { xp: 0, level: 1, hour: 12 } };
game.time = stormy(0) - weatherClock(game);
const inside = zones.map(() => 0),
  outside = zones.map((z) => +(z.id === 0));
for (let i = 0; i < 1200; i++) breathe(game, outside, 0.05);
assert(air.rain.value > 0.55 && air.wet.value > 0.9 && air.veil.value > 0.25, 'no rain where it should rain');
const fair = emptyMood(),
  foul = emptyMood();
blend(fair, outside, 12);
blend(foul, outside, 12);
overcast(foul, 0);
assert(foul.sunPower < fair.sunPower * 0.8 && foul.density > fair.density * 1.3 && foul.cover > 0.4);
for (let i = 0; i < 200; i++) breathe(game, inside, 0.05);
assert(air.rain.value < 0.01 && air.veil.value < 0.01, 'the rain follows the hero indoors');

// The trees: every land has several kinds of its own and a few giants, all with a light version of the same
// outline.
const { height } = createWorld(333),
  up = new Vector3(0, 1, 0);
const triangles = (mesh) => (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3;
const extent = (mesh) => {
  mesh.geometry.computeBoundingBox();
  const { min, max } = mesh.geometry.boundingBox;
  return [max.x - min.x, max.y, max.z - min.z];
};
for (const zone of zones) {
  const placed = [];
  const clear = (x, z, r) => roadDistance(x, z, zone) > r + 3 && !waterAt(x, z, r + 1.5);
  const place = (mesh, x, z, scale, yaw, y, options) => placed.push({ mesh, x, z, scale, yaw, ...options });
  const woods = forest(zone, { place, height, foliage: 'leaves', clear });
  assert(woods.elders.length >= 3, zone.name + ' has only ' + woods.elders.length + ' giants');
  for (const e of woods.elders) {
    assert(clear(e.x, e.z, 3) && !woods.room(e.x, e.z), 'a giant stands in the way');
    assert(Math.hypot(e.x - zone.x, e.z - zone.z) > 34, 'a giant stands in ' + zone.town);
  }
  // The giants are planted first, each as wood, leaves and the light outline.
  const giants = placed.slice(0, 3).map((p) => p.mesh);
  // Whoever walks round a giant is kept out of its roots: at the height of his hip all bark lies within the
  // circles, or a hand's breadth outside them.
  const spot = new Vector3();
  for (let i = 0; i < woods.elders.length; i++) {
    const { mesh, x, z, scale, yaw } = placed[i * 3],
      { position, paintUV } = mesh.geometry.attributes,
      circles = [woods.elders[i], ...woods.feet];
    let bark = 0,
      loose = 0;
    for (let k = 0; k < position.count; k++) {
      spot.fromBufferAttribute(position, k).multiplyScalar(scale);
      // Crystals and toadstools grow round the foot. Only the wood itself counts.
      if (spot.y < 0.8 || spot.y > 1.9 || paintUV.getZ(k) !== surface.bark) continue;
      spot.applyAxisAngle(up, yaw);
      bark++;
      if (circles.every((c) => Math.hypot(x + spot.x - c.x, z + spot.z - c.z) > c.r + 0.3)) loose++;
    }
    assert(bark > 20 && loose / bark < 0.06, `${loose} of ${bark} points of a giant free in ${zone.name}`);
  }
  const kinds = new Map(),
    grown = new Map();
  for (let i = 0; i < 260; i++) {
    const x = zone.x + ((i * 37) % 170) - 85,
      z = zone.z + ((i * 61) % 170) - 85,
      from = placed.length;
    const tree = woods.plant(x, z, 1, 0, 0);
    // Beside a road a fir is planted small, so its trunk is measured against its own size.
    assert(tree.r > 0.2 * placed[from].scale && tree.crown > tree.r, 'a trunk of ' + tree.r + ' m');
    const [timber, near, far] = placed.slice(from).map((p) => p.mesh);
    // No bough hangs lower than a hero's head over a road, or between him and the lens that follows him.
    if (near && roadDistance(x, z, zone) > 5.4) {
      const { position } = near.geometry.attributes,
        { scale } = placed[from];
      let reach = 0;
      for (let k = 0; k < position.count; k++)
        if (position.getY(k) * scale < 2.4)
          reach = Math.max(reach, Math.hypot(position.getX(k), position.getZ(k)) * scale);
      const free = roadDistance(x, z, zone) - reach;
      assert(free > 2.4, `low boughs ${free.toFixed(1)} m from the middle of a road of ${zone.name}`);
    }
    grown.set(timber.geometry, extent(far ?? near)[1]);
    // A stump has only wood near by.
    if (far) kinds.set(timber.geometry, { timber, near, far });
  }
  assert(grown.size >= 4, zone.name + ' grows only ' + grown.size + ' kinds of tree');
  const sizes = [...grown.values()];
  assert(Math.max(...sizes) > 1.3 * Math.min(...sizes), 'the trees of ' + zone.name + ' are all of one size');
  // The giants stand well above all of them, or, in the burnt march, above most.
  sizes.sort((p, q) => p - q);
  const usual = sizes[sizes.length >> 1],
    [, , outline] = giants;
  assert(extent(outline)[1] > 1.3 * usual, 'the giants of ' + zone.name + ' are no taller than the rest');
  for (const { timber, near, far } of kinds.values()) {
    assert(triangles(timber) + triangles(near) < 7200, 'a tree of ' + zone.name + ' is too heavy');
    assert(triangles(far) < 1500, 'a far tree of ' + zone.name + ' has ' + triangles(far) + ' triangles');
    const a = extent(near),
      b = extent(far);
    const sizes = [a, b].map((size) => size.map((v) => v.toFixed(1)).join(' x ')).join(' and ');
    for (let k = 0; k < 3; k++)
      assert(Math.abs(a[k] / b[k] - 1) < 0.34, 'near and far trees differ in ' + zone.name + ': ' + sizes);
  }
  // The two versions overlap while they change places.
  assert(placed.every((p) => (p.min ?? 0) < reach.near) && reach.soft + 5 < reach.near);
}
console.log('Hours, weather, trees and giants passed');
