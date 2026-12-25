// A continent, made whole from one number. Only land that is planned as a whole has rivers that reach the
// sea, borders that lie on ridges and roads that join its towns. Everything finer than its cells of 32 m is
// worked out at the place itself, in tile.js.
import { SALT } from './salts.js';
import { SEA } from './stamp.js';
import { N, CELL, middle, cellAt } from './grid.js';
import { terrain, ranges } from './erosion.js';
import { levels, depths } from './levels.js';
import { kingdoms, wayLength } from './kingdoms.js';
import { giants, looks, overlooks, courses } from './sights.js';
import { stands } from './marks.js';
import { climbs } from './climbs.js';
import { judge } from './judge.js';
import { climate, blurred, regions, towns, character, deal } from './regions.js';
import { lowered, putLakes, widen, roomOf, rivers, lakeBins, bins } from './rivers.js';
import { findRoads, buildRoads } from './roads.js';
import { surveyor, roadAt } from './tile.js';
import { floor, sqrt, min, max, clamp, hash } from './numbers.js';

// Makes a whole continent. It is a generator, so that a page without a worker can make it a little at a time;
// every step answers how far it has come, and the last one the continent. `told` hears why an attempt was
// thrown away.
export function* bake(seed, gen = 0, told = () => {}) {
  for (let attempt = 0; ; attempt++) {
    const made = yield* attemptAt(seed, gen, attempt);
    if (made.fault) told(made.fault);
    if (!made.fault || attempt === 7) return made;
  }
}
export function bakeNow(seed, gen = 0, told) {
  const work = bake(seed, gen, told);
  for (;;) {
    const { done, value } = work.next();
    if (done) return value;
  }
}
// The longest stretch of a list without a gap.
function longest(list, fits) {
  let best = [],
    now = [];
  for (const p of list) {
    now = fits(p) ? [...now, p] : [];
    if (now.length > best.length) best = now;
  }
  return best;
}
function* attemptAt(seed, gen, attempt) {
  const root = hash(seed, gen * 16 + attempt, SALT.world),
    map = terrain(root);
  yield 0.4;
  const air = climate(map, root);
  lowered(map);
  const lakes = putLakes(map, air, root);
  widen(map);
  yield 0.45;
  const parted = regions(map, root),
    lands = parted.list;
  towns(map, parted, root);
  character(map, parted, air);
  deal(lands, root);
  yield 0.6;
  // Heights above the sea in steps of 2 cm.
  const high = new Int16Array(N * N);
  // Under the heart the map goes on as it lies beside it, so that the smooth curve through the cells is not
  // disturbed.
  for (let i = 0; i < N * N; i++) {
    let j = i;
    if (map.heart[i]) {
      const [x, z] = middle(i),
        ways = [x + 90 + 60, 450 + 60 - x, z + 270 + 60, 90 + 60 - z],
        best = ways.indexOf(min(...ways)),
        step = [-1, 1, -N, N][best];
      while (map.heart[j]) j += step;
    }
    high[i] = floor(clamp(map.h[j], -20, 650) * 50 + 0.5);
  }
  const { far, ...water } = rivers(map, lakes, root),
    c = {
      seed, gen, attempt, root, n: N, cell: CELL,
      high, own: parted.own, room: roomOf(map, new Uint8Array(N * N)), ...air,
      flow: Uint8Array.from(map.area, (v) => min(255, sqrt(v))),
      sea: map.sea,
      rivers: water, lakes, lakeBins: lakeBins(lakes),
      lands, pads: [], feet: [], roads: { parts: new Float32Array(0), bins: bins([], 8, 0, 3) },
    };
  // Towns stand on ground that lies nearly level.
  const sketch = surveyor(c);
  for (const l of lands) {
    const [x, z] = middle(l.cell);
    l.town = [x, z];
    c.pads.push({ x, z, y: max(SEA + 1.6, sketch.bare(x, z)), r: 46, far: 105 });
  }
  yield 0.65;
  const found = findRoads(map, parted);
  yield 0.85;
  c.room = roomOf(map, found.road);
  c.roads = buildRoads(map, found, { ...far, lakes }, surveyor(c).banks);
  // A town lies along its road.
  for (const p of c.pads) {
    const by = roadAt(c, p.x, p.z);
    p.dx = by ? by.dx : 1;
    p.dz = by ? by.dz : 0;
    // Its road has found its own height there, and the ground of the town follows it.
    if (by) p.y = max(SEA + 1.6, by.level);
  }
  c.ways = found.ways.map(({ a, b, cells }) => ({ a, b, long: wayLength(cells, N),
    cells: Int32Array.from(cells) }));
  yield 0.92;
  levels(lands, c.ways);
  c.depth = depths(map, parted.own, lands, c.ways);
  const { realms, names } = kingdoms(lands, c.ways, root);
  c.realms = realms;
  const seen = giants(map, parted, found.road, blurred(map.h, 9), root);
  c.feet = stands(c);
  c.climbs = climbs(c, parted.far);
  looks(map, parted, found.road, seen);
  overlooks(map, parted, found.road, seen, surveyor(c).height);
  // Names for the map: the great ranges, the long rivers, the lakes and the seas around.
  c.ranges = ranges(root)
    .map(({ line }) => longest(line, ([x, z]) => !map.sea[cellAt(x, z)]))
    .filter((line) => line.length > 3)
    .map((line) => ({ name: names.height(), line }));
  c.courses = courses(map).map((cells) => ({ name: names.river(), cells: Int32Array.from(cells) }));
  for (const l of lakes) l.name = names.lake();
  c.seas = [names.sea(), names.sea(), names.sea()];
  c.fault = judge(c);
  yield 1;
  return c;
}
