// The promises of the land, without a browser: roads that can be walked from end to end, dry bridges, wet
// water, and nothing to gather in a place nobody can reach. Run: node scripts/_check_land.mjs
import assert from 'node:assert/strict';
import * as T from '../embervale/lib/three.module.min.js';
import { createWorld, zones, solids, inside, levels } from '../embervale/realm.js';
import { waterDepth, groundAt, tooSteep, bridges, ponds } from '../embervale/realm.js';
import { ends, falls, icehole } from '../embervale/relief.js';
import { graveyards, arrivals, towns } from '../embervale/plots.js';
import { built } from '../embervale/layout.js';
import { sites } from '../embervale/realm.js';
import { Yard, snowy } from '../embervale/masonry.js';
import { inn } from '../embervale/inns.js';
import { room } from '../embervale/taproom.js';
import { facade } from '../embervale/facades.js';
import { ripples } from '../embervale/waters.js';
import { closings } from '../embervale/closings.js';
import { atOnce } from '../embervale/steps.js';
import { GATES } from '../embervale/world.js';

const { height, entities } = createWorld(333);
const slope = (x, z) =>
  Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2;
const say = (x, z) => ' at ' + x.toFixed(1) + ', ' + z.toFixed(1);

// Every number is a number, also far outside the map where a flight may look.
for (let x = -180; x <= 540; x += 7)
  for (let z = -360; z <= 138; z += 7) assert(Number.isFinite(height(x, z)), 'no ground' + say(x, z));

// From every town out to the four edges of its land the road is dry, and no single step on it is a climb.
const step = 0.5;
let walked = 0;
for (const { x, z, id } of zones)
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    // The road winds. Follow the lowest cost: straight on, or up to three metres to the side.
    let side = 0;
    for (let far = 24; far < 87; far += step) {
      const at = (s) => [x + dx * far + dz * s, z + dz * far + dx * s];
      const road = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((k) => side + k * 0.5)
        .filter((s) => Math.abs(s) < 14 && ['road', 'wood', 'stone', 'dirt'].includes(groundAt(...at(s))))
        .sort((a, b) => Math.abs(a - side) - Math.abs(b - side));
      assert(road.length, 'the road of land ' + id + ' ends' + say(...at(side)));
      const was = side;
      side = road[0];
      const here = at(side),
        back = [here[0] - dx * step - dz * (side - was), here[1] - dz * step - dx * (side - was)];
      assert.equal(waterDepth(...here), 0, 'the road is under water' + say(...here));
      assert(!tooSteep(height, ...back, ...here), 'the road is too steep' + say(...here));
      walked += step;
    }
  }
console.log('Roads passed: ' + Math.round(walked) + ' m walked');

for (const b of bridges) {
  assert.equal(waterDepth(b.x, b.z), 0, 'a wet bridge' + say(b.x, b.z));
  assert(['wood', 'stone'].includes(groundAt(b.x, b.z)), 'no planks under the feet' + say(b.x, b.z));
}
// In Frostcrown the ice carries everybody, except over the fishing hole. The other ponds are wet, though one
// has an island.
for (const p of ponds) {
  const wet = Math.max(...[0, 0.6].map((k) => waterDepth(p.x + p.a * k, p.z)));
  if (p.z < -100 && p.x < 90) assert(wet === 0 && groundAt(p.x, p.z) === 'stone', 'thin ice' + say(p.x, p.z));
  else assert(wet > 0.3 || waterDepth(p.x + p.a * 0.8, p.z) > 0.3, 'a dry pond' + say(p.x, p.z));
}
assert(waterDepth(icehole.x, icehole.z) > 0.3, 'the fishing hole is frozen over');
for (const f of falls) assert(f.top > f.foot + 0.3, 'a fall that does not fall' + say(f.x, f.z));
console.log(`Water passed: ${bridges.length} bridges, ${ponds.length} ponds, ${falls.length} falls`);

for (const e of entities) {
  const { x, z } = e;
  if (x > 700) continue;
  if (e.kind === 'ore' || e.kind === 'herb') {
    assert.equal(waterDepth(x, z), 0, e.kind + ' in the water' + say(x, z));
    assert(slope(x, z) < 0.7, e.kind + ' on a cliff' + say(x, z));
    const blocked = solids.some((s) => Math.hypot(s.x - x, s.z - z) <= s.r + 0.7);
    assert(!blocked, e.kind + ' inside something' + say(x, z));
    assert(inside(e), e.kind + ' beyond the edge' + say(x, z));
  }
  if (e.role) assert.equal(waterDepth(x, z), 0, e.name + ' stands in the water' + say(x, z));
}
console.log('Ore, herbs and people passed');

// Each outer road is closed, just outside the last step a hero can take.
assert.equal(ends.length, 10);
for (const { x, z, zone, kind } of ends) {
  assert(kind, 'an open road' + say(x, z));
  assert(!inside({ x, z }), kind + ' stands inside the map');
}
for (const { x, z, id } of zones)
  assert(Math.abs(height(x, z + 14) - levels[id]) < 1.2, 'town ' + id + ' is not on its level');
console.log('Closed roads and towns passed');

// The fallen wake inside the graveyard of the town, on level ground, and find both ways out of it open.
// Nobody lives among the graves, and no tree stands on them.
const clear = (x, z, room = 0.4) => solids.every((s) => Math.hypot(s.x - x, s.z - z) > s.r + room);
for (const [id, { x, z, half, shrine }] of graveyards.entries()) {
  const at = (a, b) => [zones[id].x + x + a, zones[id].z + z + b];
  assert.deepEqual(arrivals[id].spirit, [x, z + shrine]);
  const angel = entities.find((e) => e.kind === 'shrine' && e.zone === id);
  assert.deepEqual(
    [angel.x, angel.z], at(0, shrine), 'the shrine of town ' + id + ' is not in its graveyard'
  );
  for (let b = shrine + 1.6; b < half + 2; b += 0.25) assert(
    clear(...at(0, b)), 'the gate is shut' + say(...at(0, b))
  );
  for (let k = 0; k <= 1; k += 0.05) {
    const [a, b] = [-1.7 - 0.9 * k, shrine - (half + 2 + shrine) * k];
    assert(clear(...at(a, b)), 'the gap in the wall is shut' + say(...at(a, b)));
  }
  for (let a = -half; a <= half; a += 1)
    for (let b = -half; b <= half; b += 1) {
      assert.equal(waterDepth(...at(a, b)), 0, 'a drowned grave' + say(...at(a, b)));
      assert(slope(...at(a, b)) < 0.35, 'a graveyard on a slope' + say(...at(a, b)));
      assert(built(...at(a, b), 1), 'a tree could grow on the graves' + say(...at(a, b)));
    }
  const [X, Z] = at(0, 0);
  for (const e of entities)
    if (e.kind === 'enemy') assert(
      Math.hypot(e.x - X, e.z - Z) > 12, e.name + ' lives among the graves of town ' + id
    );
}
console.log('Graveyards passed');

// The rooms of the inns are dry: no drift of snow comes through a wall, and everything in them is marked, so
// that the paint lets no snow and no moss settle there.
for (const { id } of zones) {
  const plot = towns[id].inn,
    outside = new Yard(id),
    inside = new Yard(id);
  inn(outside, id, plot);
  room(inside, id, plot);
  const marks = inside.mesh(new T.MeshStandardMaterial()).geometry.getAttribute('paintUV').array;
  for (let i = 2; i < marks.length; i += 3)
    assert(Math.abs(((((marks[i] * 8) % 1) + 1) % 1) - 0.5) < 1e-6, 'a piece of the room is not sheltered');
  for (let i = 0; i < outside.count; i++) {
    const [x, h, z] = outside.points.subarray(i * 3, i * 3 + 3);
    if (Math.floor(outside.coords[i * 3 + 2] + 0.5) !== snowy) continue;
    const within = Math.abs(x) < plot.w / 2 && Math.abs(z) < plot.d / 2;
    assert(!within || h > 3, 'snow on the floor of the inn of land ' + id);
  }
}
console.log('Rooms passed');

// The gate of every dungeon stands on the hill it was built on: under both of its piers the masonry reaches
// into the ground, and does not hang above it.
for (const s of sites.filter((s) => s.kind === 'portal')) {
  const y = new Yard(5),
    ground = (x, z) => height(s.x + x, s.z + z) - levels[s.zone];
  facade(y, s.zone, ground);
  for (const side of [-1, 1]) {
    const [px, pz] = [side * 3.9, -2.6];
    let low = Infinity;
    for (let i = 0; i < y.count * 3; i += 3)
      if (Math.hypot(y.points[i] - px, y.points[i + 2] - pz) < 1.6) low = Math.min(low, y.points[i + 1]);
    const gap = low - ground(px, pz);
    assert(
      gap < 0.1 && gap > -4, `a gate that stands ${gap.toFixed(1)} m off the ground` + say(s.x + px, s.z + pz)
    );
  }
}
// The slopes of the ripples are kept in bytes. One that rolls over turns a flank around and draws a seam of
// dashes.
const { data, width } = ripples().image;
for (let i = 0; i < data.length; i += 4)
  for (const next of [i + 4, i + width * 4])
    for (const k of [0, 1]) if ((i / 4 + 1) % width && next < data.length)
      assert(Math.abs(data[i + k] - data[next + k]) < 190, 'the ripples of the water are torn');
// The lamps of the closed roads are lamps like all others: the lamplighter tends them, and they hang in the
// air at the end of a road, not at the middle of the map.
const footing = () => height.land,
  drawn = (leadsOn) => {
    const lamps = [];
    return { lamps, ...atOnce(
      closings(footing, new T.MeshStandardMaterial(), () => {}, { value: 0 }, lamps, leadsOn)) };
  },
  { lamps } = drawn();
assert(lamps.length >= 12, 'the closed roads are dark by night');
// With the land around the heart only the three roads to the sea stay closed (decision 29). Every one of the ten
// has a light, and those that lead on can be walked, three metres to either side of the middle.
const leadsOn = (end) => GATES.some((g) => Math.hypot(g.x - end.x, g.z - end.z) < 2),
  open = drawn(leadsOn);
assert.equal(ends.filter((e) => !leadsOn(e)).map((e) => e.kind).join(), 'harbour,fallen bridge,causeway');
for (const end of ends) {
  const lit = open.lamps.some(([x, , z]) => Math.hypot(end.x - x, end.z - z) < 45) ||
    open.fires.some((f) => Math.hypot(end.x - f.x, end.z - f.z) < 45);
  assert(lit, 'the end of a road without a light' + say(end.x, end.z));
  if (!leadsOn(end)) continue;
  const near = open.solids.filter((s) => Math.hypot(end.x - s.x, end.z - s.z) < 45);
  assert(near.length, 'one walks through the threshold' + say(end.x, end.z));
  for (const s of near) {
    const across = (s.x - end.x) * Math.cos(end.yaw) - (s.z - end.z) * Math.sin(end.yaw);
    assert(Math.abs(across) - s.r > 3, 'something stands on the road out' + say(s.x, s.z));
  }
}
for (const [x, y, z] of lamps) {
  const away = Math.min(...ends.map((e) => Math.hypot(e.x - x, e.z - z)));
  assert(away < 45, 'a lamp far from any road' + say(x, z));
  assert(y > height.land(x, z) + 0.6, 'a lamp in the ground' + say(x, z));
}
console.log('Gates, ripples and lamps passed');
