// The way on foot round what stands between the hero and a place: a long wall, a crag, a steep bank, the
// railing of a bridge. Neither the roads (wayfinding.js) nor the paths of a village (footpaths.js) know of
// these. Only a hero who gets no nearer by himself asks for it: squares of a metre around him, the best ones
// first.
import { Heap } from './world.js';

const { hypot, max, min } = Math;
const CELL = 0.8,
  HALF = 44, // squares to each side of him
  SIDE = HALF * 2 + 1,
  MOST = 2600, // squares looked at before he takes the best so far
  climb = 1.12, // metres up on one, what a walker can still do
  drop = 1; // metres down at one step: neither over a railing nor over a cliff
const steps = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
// Made when somebody is stuck for the first time, and kept.
let cost = null,
  from = null,
  ground = null, // as his feet meet it: NaN before anybody has asked, 1e9 where he cannot stand
  open = null;

// The next places to walk to, or null when nothing brings him nearer. He keeps half a metre from whatever he
// passes, but he slips through narrower gaps than that: whoever has got into one is led out just as slim.
export const byway = (game, to) => search(game, to, 0.5) ?? search(game, to, 0.3);

function search({ p, world, solids, height, swimming }, to, body) {
  const far = hypot(to.x - p.x, to.z - p.z),
    k = min(1, ((HALF - 3) * CELL) / far),
    [tx, tz] = [(to.x - p.x) * k, (to.z - p.z) * k];
  cost ??= new Float32Array(SIDE * SIDE);
  from ??= new Int16Array(SIDE * SIDE);
  ground ??= new Float32Array(SIDE * SIDE);
  open ??= new Heap(MOST * 8 + 8);
  cost.fill(Infinity);
  ground.fill(NaN);
  open.n = 0;
  const deep = (x, z) => world.water(x, z)?.level - 0.6;
  function feet(i, j) {
    const n = j * SIDE + i;
    if (ground[n] === ground[n]) return ground[n];
    const x = p.x + (i - HALF) * CELL,
      z = p.z + (j - HALF) * CELL,
      bed = height(x, z),
      level = deep(x, z),
      y = level > bed ? level : bed;
    // Whoever is wedged between two things may still walk away from both.
    const room = (s) => min(s.r + body, hypot(s.x - p.x, s.z - p.z)),
      stops = (s) => s.y === undefined || (s.y < y + 1.9 && s.y + s.h > y + 0.4),
      shut =
        !world.inside(x, z) || solids.near(x, z).some((s) => stops(s) && hypot(s.x - x, s.z - z) < room(s));
    return (ground[n] = shut ? 1e9 : y);
  }
  const left = (i, j) => hypot((i - HALF) * CELL - tx, (j - HALF) * CELL - tz);
  const start = HALF * SIDE + HALF;
  ground[start] = max(height(p.x, p.z), swimming ? deep(p.x, p.z) : -Infinity);
  cost[start] = 0;
  let best = start,
    least = left(HALF, HALF);
  open.push(least, start);
  for (let n = 0; n < MOST && open.n && least > CELL; n++) {
    const here = open.pop(),
      i = here % SIDE,
      j = (here - i) / SIDE,
      y = ground[here];
    if (left(i, j) < least) [best, least] = [here, left(i, j)];
    for (let s = 0; s < 8; s++) {
      const [a, b] = [i + steps[s][0], j + steps[s][1]];
      if (a < 0 || b < 0 || a >= SIDE || b >= SIDE) continue;
      const long = s < 4 ? CELL : CELL * Math.SQRT2,
        next = b * SIDE + a,
        rise = feet(a, b) - y;
      if (rise > climb * long || rise < -drop || cost[here] + long >= cost[next] - 1e-4) continue;
      // Not across the corner of something solid.
      if (s > 3 && (feet(a, j) === 1e9 || feet(i, b) === 1e9)) continue;
      cost[next] = cost[here] + long;
      from[next] = here;
      open.push(cost[next] + left(a, b), next);
    }
  }
  if (least > far * k - 2) return null;
  const way = [];
  for (let n = best; n !== start; n = from[n])
    way.unshift({ x: p.x + ((n % SIDE) - HALF) * CELL, z: p.z + (Math.floor(n / SIDE) - HALF) * CELL });
  return way;
}
