// The way up to every giant: a path that leaves the nearest road, winds up the slope as a walker would, and ends
// before the giant's door. It is no road: a cart could not climb it. So the paths are a list of their own, and
// what the judge asks of roads stays as it is. The ground is cut for them (tile.js), and stops.js counts them
// among the trodden ways, so that they are painted and nothing grows on them. A giant in the water is reached over
// a causeway.
import { STANDS } from '../tables/landmarks.js';
import { SEA, outside } from './stamp.js';
import { carried } from './marks.js';
import { N, ALL, cellAt, middle } from './grid.js';
import { survey, waterAt } from './tile.js';
import { SHOULDER } from './roads.js';
import { PIECE, bins, near, nearest } from './rivers.js';
import { floor, sqrt, abs, min, max, clamp, mix, Heap } from './numbers.js';

export const GRADE = 0.3; // the climb of such a path, where the land allows it
const WIDE = 1.15, // half its width
  SEEN = 40, // metres over his foot that a walker on the last stretch should see
  STEP = 10; // metres between two places that the search looks at

// What `l` metres of path are worth that rise by `rise`. Climbing straight is dearer than a bend, from about
// three metres in ten on.
export function toil(l, rise) {
  const g = abs(rise) / l;
  return l * (1 + 13 * g * g + (g > 0.42 ? 24 * (g - 0.42) : 0));
}
// How far every cell of the map is from a road for one who walks, in metres of level ground. `shut` cells are
// never crossed; what cannot be reached stays at Infinity.
export function walks(high, road, shut) {
  const far = new Float64Array(ALL).fill(Infinity),
    heap = new Heap(ALL * 4);
  for (let i = N * 6; i < ALL - N * 6; i++)
    if (road[i] && !shut(i)) {
      far[i] = 0;
      heap.push(0, i);
    }
  const steps = [1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N];
  while (heap.n) {
    const key = heap.key[0],
      i = heap.pop();
    if (key > far[i] || i < N * 4 || i >= ALL - N * 4) continue;
    for (let k = 0; k < 8; k++) {
      const j = i + steps[k];
      // Nobody slips through between two cells of a river that meet at a corner.
      if (shut(j) || (k > 3 && (shut(i + (j - i > 0 ? N : -N)) || shut(j - (j - i > 0 ? N : -N))))) continue;
      const to = key + toil(k < 4 ? 32 : 45.25, high[j] - high[i]);
      if (to < far[j]) {
        far[j] = to;
        heap.push(to, j);
      }
    }
  }
  return far;
}

// The paths of a continent; none, as long as nobody has laid them.
const nobody = { parts: new Float32Array(0), bins: null, of: [] };
export const climbsOf = (c) => c.climbs ?? nobody;
export const climbTo = (c, id) => climbsOf(c).of[id] ?? { id, first: 0, count: 0, long: 0, foot: [0, 0] };

const ways = [];
for (let b = -2; b <= 2; b++)
  for (let a = -2; a <= 2; a++)
    if ((a || b) && !(a % 2 === 0 && b % 2 === 0)) ways.push([a, b, sqrt(a * a + b * b)]);

// Lays the paths of all giants of a continent. `far` is the answer of walks(). Answers { parts, bins, of }: the
// pieces in the shape of those of a road, and in `of` which of them lead to whom: { id, first, count, long,
// foot: [x, z] }, one for each land.
export function climbs(c, far) {
  const parts = [],
    over = carried(c),
    { height } = survey(c);
  const of = c.feet.map((f) => {
    // Where water lies all round there is a causeway through the shallows, and a ford in the river: one that
    // reaches to the knee, if there is one, or else to the belt.
    let line = null;
    for (const ford of [0, 0.8, 1.4, 9]) if ((line = search(c, f, far, over, height, ford))) break;
    const first = parts.length / PIECE;
    if (!line) return { id: f.id, first, count: 0, long: 0, foot: [f.x, f.z] };
    let long = 0;
    for (let k = 1; k < line.length; k++) {
      const [p, q] = [line[k - 1], line[k]];
      parts.push(p[0], p[1], p[2], WIDE, q[0], q[1], q[2], WIDE);
      long += sqrt((q[0] - p[0]) * (q[0] - p[0]) + (q[1] - p[1]) * (q[1] - p[1]));
    }
    // It looks at whoever comes.
    const top = line.find(([x, z]) => (x - f.x) * (x - f.x) + (z - f.z) * (z - f.z) < (f.r + 4) * (f.r + 4)) ?? line[line.length - 1],
      d = sqrt((top[0] - f.x) * (top[0] - f.x) + (top[1] - f.z) * (top[1] - f.z)) + 1e-9;
    f.dx = (top[0] - f.x) / d;
    f.dz = (top[1] - f.z) / d;
    return { id: f.id, first, count: line.length - 1, long, foot: [line[0][0], line[0][1]] };
  });
  const list = Float32Array.from(parts);
  return { parts: list, bins: bins(list, PIECE, SHOULDER, 3), of };
}

// The points of one path from the road to the giant, [x, z, height], or null.
function search(c, f, far, over, height, ford) {
  const { r, wet, door = r * 0.6 } = STANDS[f.plan],
    // As far as the road is, and room for bends.
    reach = clamp(roadFrom(c, f) + 220, 400, 1300),
    side = floor(reach / STEP) * 2 + 1,
    left = f.x - (side - 1) / 2 * STEP,
    top = f.z - (side - 1) / 2 * STEP,
    all = side * side,
    cost = new Float64Array(all).fill(Infinity),
    from = new Int32Array(all).fill(-1),
    by = new Int8Array(all).fill(-1),
    done = new Uint8Array(all),
    high = new Float32Array(all).fill(NaN),
    heap = new Heap(all * 8),
    at = (i) => [left + (i % side) * STEP, top + floor(i / side) * STEP],
    ground = (i) => {
      if (high[i] !== high[i]) high[i] = height(...at(i));
      return high[i];
    },
    // What is still to go, at least.
    ahead = (x, z) => {
      const v = far[cellAt(x, z)];
      return v < 1e8 ? v * 0.7 : 0;
    };
  // How dear a place is to build on, or Infinity.
  const soil = (x, z, y) => {
    if (outside(x, z) < 40 || abs(x) > 5850 || abs(z) > 6050) return Infinity;
    const river = nearest(c.rivers, x, z) && near.gap < 4,
      w = waterAt(c, x, z, river ? 0 : 3, y);
    if (river) return !ford || w?.depth > ford ? Infinity : 4 + (w?.depth ?? 0) * 6;
    if (w) return wet || ford ? 3 + 0.35 * w.depth : Infinity;
    if (y < SEA + 0.8) return wet || ford ? 3 : Infinity;
    // Not along a road that lies higher or lower: there the ground between them would break off.
    let more = 0;
    if (nearest(c.roads, x, z) && near.gap < 20) {
      const off = abs(near.level - y);
      if (off > 4 && near.gap < 12) return Infinity;
      more = 1 + min(6, 0.6 * off);
    }
    for (const p of c.pads) if ((p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) < 56 * 56) more = 5;
    return more;
  };
  // Whether a step leads over a river.
  const river = (x, z, X, Z) => {
    for (const t of [0.25, 0.5, 0.75]) {
      const a = mix(x, X, t),
        b = mix(z, Z, t);
      if (!nearest(c.rivers, a, b) || near.gap > 3.5) continue;
      if (!ford || waterAt(c, a, b, 0, height(a, b))?.depth > ford) return true;
    }
    return false;
  };
  // Whether one sees the middle of the giant from here, over the land between.
  const sight = new Int8Array(all);
  const blind = (i, x, z, y) => {
    if (sight[i]) return sight[i] < 0;
    const l = sqrt((f.x - x) * (f.x - x) + (f.z - z) * (f.z - z));
    sight[i] = 1;
    for (let s = STEP; s < l - r * 0.5; s += STEP) {
      const t = s / l,
        a = floor((mix(x, f.x, t) - left) / STEP + 0.5),
        b = floor((mix(z, f.z, t) - top) / STEP + 0.5);
      if (ground(b * side + a) > y + 2 + (f.y + SEEN - y - 2) * t) sight[i] = -1;
    }
    return sight[i] < 0;
  };
  const start = [];
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      const x = left + i * STEP - f.x,
        z = top + j * STEP - f.z,
        d = sqrt(x * x + z * z);
      // In the water it ends where the landing is; on land wherever it comes up most gently.
      if (wet ? abs(x - f.dx * door) + abs(z - f.dz * door) < STEP : d > r - 3 && d < r + 9) start.push(j * side + i);
    }
  for (const i of start) {
    cost[i] = 0;
    heap.push(ahead(...at(i)), i);
  }
  let end = -1;
  while (heap.n) {
    const i = heap.pop();
    if (done[i]) continue;
    done[i] = 1;
    const [x, z] = at(i);
    if (nearest(c.roads, x, z) && near.gap < STEP * 0.6 && !over[near.id] && !inTown(c, x, z)
      && !(nearest(c.rivers, x, z) && near.gap < 9)) {
      end = i;
      break;
    }
    const a = i % side,
      b = floor(i / side),
      y = ground(i),
      came = ways[by[i]];
    if (a < 2 || b < 2 || a > side - 3 || b > side - 3) continue;
    for (let k = 0; k < ways.length; k++) {
      const [u, v, l] = ways[k],
        j = i + v * side + u;
      if (done[j]) continue;
      const qx = x + u * STEP,
        qz = z + v * STEP,
        gone = (qx - f.x) * (qx - f.x) + (qz - f.z) * (qz - f.z);
      if (gone < (wet ? door - STEP : r - 3) * (wet ? door - STEP : r - 3)) continue;
      const h = ground(j),
        s = soil(qx, qz, h);
      if (s === Infinity || river(x, z, qx, qz)) continue;
      const turn = came ? (came[0] * u + came[1] * v) / (came[2] * l) : 1,
        to = cost[i] + toil(l * STEP, (wet || ford) && s >= 3 && s < 4 ? 0 : h - y) + s * l * STEP
          + (gone < (r + 120) * (r + 120) && blind(j, qx, qz, h) ? l * STEP * 3 : 0)
          + (turn < -0.2 ? 60 : turn < 0.6 ? 22 : turn < 0.85 ? 5 : 0);
      if (to >= cost[j]) continue;
      cost[j] = to;
      from[j] = i;
      by[j] = k;
      heap.push(to + ahead(qx, qz), j);
    }
  }
  if (end < 0) return null;
  // From the road up, the corners of the grid drawn out of the line, and the last metres straight to the door.
  let line = [];
  for (let i = end; i >= 0; i = from[i]) line.push(at(i));
  nearest(c.roads, ...line[0]);
  line.unshift([near.x, near.z]);
  const last = line[line.length - 1],
    d = sqrt((last[0] - f.x) * (last[0] - f.x) + (last[1] - f.z) * (last[1] - f.z));
  if (d > door + 6) line.push([f.x + ((last[0] - f.x) * door) / d, f.z + ((last[1] - f.z) * door) / d]);
  line = even(line, 7);
  for (let round = 0; round < 5; round++)
    line = line.map((p, k) => (!k || k === line.length - 1 ? p
      : [(p[0] * 2 + line[k - 1][0] + line[k + 1][0]) / 4, (p[1] * 2 + line[k - 1][1] + line[k + 1][1]) / 4]));
  return lay(c, f, even(line, 7), height, wet);
}
const inTown = (c, x, z) => c.pads.some((p) => (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z) < 60 * 60);
function roadFrom(c, f) {
  const p = c.roads.parts;
  let least = 1e18;
  for (let o = 0; o < p.length; o += PIECE)
    least = min(least, (p[o] - f.x) * (p[o] - f.x) + (p[o + 1] - f.z) * (p[o + 1] - f.z));
  return sqrt(least);
}
// The same line with a point every `gap` metres.
function even(line, gap) {
  const out = [line[0]];
  let need = gap;
  for (let k = 1; k < line.length; k++) {
    let [x, z] = line[k - 1];
    const [X, Z] = line[k];
    for (;;) {
      const l = sqrt((X - x) * (X - x) + (Z - z) * (Z - z));
      if (l < need) {
        need -= l;
        break;
      }
      x += ((X - x) * need) / l;
      z += ((Z - z) * need) / l;
      out.push([x, z]);
      need = gap;
    }
  }
  if (need < gap * 0.6) out.push(line[line.length - 1]);
  else out[out.length - 1] = line[line.length - 1];
  return out;
}
// Gives the points their height: as the land goes, but nowhere steeper than need be, and dry.
function lay(c, f, line, height, wet) {
  const n = line.length,
    s = new Float64Array(n),
    want = new Float64Array(n),
    fords = [];
  for (let k = 0; k < n; k++) {
    const [x, z] = line[k];
    if (k) s[k] = s[k - 1] + sqrt((x - line[k - 1][0]) * (x - line[k - 1][0]) + (z - line[k - 1][1]) * (z - line[k - 1][1]));
    want[k] = height(x, z);
    const w = waterAt(c, x, z, 2, want[k]);
    if (w || want[k] < SEA + 1) want[k] = max(want[k], (w ? w.level : SEA) + 0.85);
  }
  // Every metre, for many a brook is narrower than the way between two points.
  for (let k = 1; k < n; k++) {
    const l = s[k] - s[k - 1];
    for (let d = 0; d < l; d++) {
      const x = mix(line[k - 1][0], line[k][0], d / l),
        z = mix(line[k - 1][1], line[k][1], d / l);
      if (nearest(c.rivers, x, z) && near.gap < 1.4) fords.push([s[k - 1] + d, near.level + 0.1]);
    }
  }
  nearest(c.roads, line[0][0], line[0][1]);
  const a = near.level,
    b = wet ? want[n - 1] : f.y,
    all = s[n - 1];
  want[0] = a;
  want[n - 1] = b;
  const g = max(GRADE, (abs(a - b) / all) * 1.08),
    up = want.slice(),
    low = want.slice();
  for (let k = 1; k < n; k++) {
    const d = g * (s[k] - s[k - 1]);
    up[k] = max(up[k], up[k - 1] - d);
    low[k] = min(low[k], low[k - 1] + d);
  }
  for (let k = n - 2; k >= 0; k--) {
    const d = g * (s[k + 1] - s[k]);
    up[k] = max(up[k], up[k + 1] - d);
    low[k] = min(low[k], low[k + 1] + d);
  }
  const y = up.map((v, k) => (v + low[k]) / 2);
  for (let round = 0; round < 5; round++)
    for (let k = 1; k < n - 1; k++) y[k] = (y[k] * 2 + y[k - 1] + y[k + 1]) / 4;
  // Down to a ford it is cut through the bank, and may be a little steeper on the way out of it.
  const out = fords.length ? max(g, 0.4) : g;
  for (const [at, level] of fords) for (let k = 0; k < n; k++) y[k] = min(y[k], level + out * abs(s[k] - at));
  for (let k = 0; k < n; k++)
    y[k] = clamp(y[k], max(a - out * s[k], b - out * (all - s[k])), min(a + g * s[k], b + g * (all - s[k])));
  return line.map(([x, z], k) => [x, z, y[k]]);
}
