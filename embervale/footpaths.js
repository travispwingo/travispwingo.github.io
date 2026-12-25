// The way on foot through a town, a camp or a ruin. A walker who cannot go straight is led around houses and
// tents, through doors and gates.
import { origins, barriers, townAt } from './plots.js';
import { haunts, railings } from './realm.js';

const cell = 0.5, // metres
  body = 0.5, // room that a walker needs on each side
  price = [1, 4, 60]; // of a free square, a tight one, and one within something solid
// A place as `side` by `side` squares that are free (0), tight (1) or solid (2), with every circle that stops
// a walker. A gap between a table and a wall may be tight in all its squares and still let a walker through.
function gridOf(x, z, side, circles) {
  const half = (cell * side) / 2,
    taken = new Uint8Array(side * side);
  for (const [cx, cz, r] of circles) {
    const reach = r + body;
    const [i0, i1, j0, j1] = [cx - reach, cx + reach, cz - reach, cz + reach].map((v) =>
      Math.min(side - 1, Math.max(0, Math.floor((v + half) / cell))),
    );
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const gap = Math.hypot((i + 0.5) * cell - half - cx, (j + 0.5) * cell - half - cz) - r,
          k = j * side + i;
        if (gap < body) taken[k] = Math.max(taken[k], gap < 0.2 ? 2 : 1);
      }
  }
  const index = (v) => Math.min(side - 2, Math.max(1, Math.floor((v + half) / cell)));
  const middle = (i) => (i + 0.5) * cell - half;
  return { x, z, side, half, index, middle, taken, circles, fields: new Map() };
}
const towns = [];
// All of a town lies within it, the fence of its churchyard as well: what stands on the rim hides the way
// out.
// Its bridge has a railing, and one steps on to it at its ends.
const town = (id) => (towns[id] ??= gridOf(...origins[id], 200, [...barriers(id), ...rails(id)]));
const rails = (id, [X, Z] = origins[id]) =>
  railings.map((s) => [s.x - X, s.z - Z, s.r, s.h]).filter(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) < 50);
// Camps, dens, lairs and the places with a story, each in a square of its own.
let wilds = null;
const wild = (at) => {
  wilds ??= haunts.map(({ x, z, walls }) => gridOf(x, z, 86, walls.map((s) => [s.x - x, s.z - z, s.r, s.h])));
  return wilds.find(
    (g) => g.circles.length && Math.max(Math.abs(at.x - g.x), Math.abs(at.z - g.z)) < g.half - cell
  );
};
// Is the straight way free? Someone who already touches a thing may still walk away from it.
function open(circles, ax, az, bx, bz) {
  const dx = bx - ax,
    dz = bz - az,
    l2 = dx * dx + dz * dz || 1;
  for (const [x, z, r] of circles) {
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2));
    const px = ax + dx * t - x,
      pz = az + dz * t - z,
      reach = r + body - 0.04;
    if (px * px + pz * pz >= reach * reach) continue;
    if (t === 0 || Math.hypot(ax - x, az - z) < reach) {
      if ((x - ax) * dx + (z - az) * dz <= 0) continue;
    }
    return false;
  }
  return true;
}
// How far every square lies from a goal, walked outward from it. The country around the town counts as open.
function fieldTo(grid, x, z) {
  const { side, half, index, middle } = grid;
  const rim = half - cell,
    outside = Math.max(Math.abs(x), Math.abs(z)) > rim;
  const key = outside ? Math.round(x / 4) + ':' + Math.round(z / 4) : index(x) + ',' + index(z);
  let field = grid.fields.get(key);
  if (field) return field;
  field = new Uint16Array(side * side).fill(65535);
  const queue = [];
  const reach = (k, d) => {
    if (d >= field[k]) return;
    field[k] = d;
    (queue[d] ??= []).push(k);
  };
  const steps = [
    [1, 0, 10], [-1, 0, 10], [0, 1, 10], [0, -1, 10], [1, 1, 14], [-1, 1, 14], [1, -1, 14], [-1, -1, 14],
  ];
  // One leaves on the side where the goal lies, and by no square that something solid stands on. On the other
  // sides the line to the goal would lead back in.
  if (!outside) reach(index(z) * side + index(x), 0);
  else
    for (let n = 1; n < side - 1; n++)
      for (const [i, j, sees] of [[n, 1, z < -rim], [n, side - 2, z > rim], [1, n, x < -rim],
        [side - 2, n, x > rim]]) {
        const far = Math.hypot(middle(i) - x, middle(j) - z);
        if (sees && grid.taken[j * side + i] < 2)
          reach(j * side + i, Math.min(60000, Math.round((far / cell) * 10)));
      }
  for (let d = 0; d < queue.length; d++)
    for (const k of queue[d] || []) {
      if (field[k] < d) continue;
      const i = k % side,
        j = (k - i) / side;
      for (const [di, dj, cost] of steps) {
        const u = i + di,
          v = j + dj;
        if (u < 1 || v < 1 || u > side - 2 || v > side - 2) continue;
        // No cutting across the corner of something solid.
        const corner = di && dj ? Math.max(grid.taken[j * side + u], grid.taken[v * side + i]) : 0;
        reach(v * side + u, d + cost * price[Math.max(corner, grid.taken[v * side + u])]);
      }
    }
  if (grid.fields.size > 24) grid.fields.clear();
  grid.fields.set(key, field);
  return field;
}
// The next point to walk to on the way from one place to another. Answers `to` itself as soon as the straight
// way is free, or when only a counter or a table keeps two people apart.
export function detour(from, to) {
  const id = townAt(from.x, from.z);
  if (id < 0) return to;
  const next = led(town(id), from, to),
    grid = wild(from);
  return grid ? led(grid, from, next) : next;
}
// The same for a village or a camp of the open land: { x, z, r, circles } with circles of [x, z, radius, height], all
// in metres of the world. Whoever comes from outside is led to its gate.
const places = new WeakMap();
export function through(place, from, to) {
  const { x, z, r, circles } = place;
  if (!places.has(place))
    places.set(place, gridOf(x, z, Math.ceil((r + 8) / cell) * 2, circles.map(([a, b, ...rest]) => [a - x, b - z, ...rest])));
  return led(places.get(place), from, to);
}
function led(grid, from, to) {
  const { x: X, z: Z, side, half, index, middle, taken } = grid,
    ax = from.x - X,
    az = from.z - Z,
    bx = to.x - X,
    bz = to.z - Z;
  // Beasts are not stopped by walls and may fall in a fountain. Whatever holds the goal itself is no
  // obstacle.
  const circles = grid.circles.filter(([x, z, r]) => Math.hypot(bx - x, bz - z) > r + body - 0.1);
  if (open(circles, ax, az, bx, bz)) return to;
  const near = Math.hypot(bx - ax, bz - az);
  if (near < 3.6 && open(circles.filter(([, , , h]) => h > 1.2), ax, az, bx, bz)) return to;
  const field = fieldTo(grid, bx, bz);
  let i,
    j,
    best = null;
  if (Math.max(Math.abs(ax), Math.abs(az)) > half - cell) {
    // From the open country, make for the edge of town that gives the shortest way.
    let least = Infinity;
    for (let n = 1; n < side - 1; n++)
      for (const [u, v] of [[n, 1], [n, side - 2], [1, n], [side - 2, n]]) {
        const way = field[v * side + u] + (Math.hypot(middle(u) - ax, middle(v) - az) / cell) * 10;
        if (way < least) [least, i, j] = [way, u, v];
      }
    if (Math.hypot(middle(i) - ax, middle(j) - az) > cell) return { x: X + middle(i), z: Z + middle(j) };
  } else {
    [i, j] = [index(ax), index(az)];
    // Whoever leans on a wall stands on a square that counts as solid, with free ones on either side. The way
    // begins on his own side, at the best square in sight.
    if (taken[j * side + i] > 1) {
      const [a, b] = [i, j];
      let least = Infinity;
      for (let v = Math.max(1, b - 3); v <= Math.min(side - 2, b + 3); v++)
        for (let u = Math.max(1, a - 3); u <= Math.min(side - 2, a + 3); u++) {
          const way = field[v * side + u] + (Math.hypot(middle(u) - ax, middle(v) - az) / cell) * 10;
          if (
            taken[v * side + u] > 1 || way >= least || !open(circles, ax, az, middle(u), middle(v))
          ) continue;
          [least, i, j] = [way, u, v];
          best = { x: X + middle(u), z: Z + middle(v) };
        }
    }
  }
  // Follow the field downhill, as far as can be seen from here.
  for (let n = 0; n < 96; n++) {
    let u = i,
      v = j,
      low = field[j * side + i];
    for (let dj = -1; dj <= 1; dj++)
      for (let di = -1; di <= 1; di++) {
        const k = (j + dj) * side + i + di;
        if (field[k] < low) [low, u, v] = [field[k], i + di, j + dj];
      }
    if (u === i && v === j) break;
    [i, j] = [u, v];
    if (i < 1 || j < 1 || i > side - 2 || j > side - 2) break;
    const seen = open(circles, ax, az, middle(i), middle(j));
    if (!seen && best) break;
    if (seen || !best) best = { x: X + middle(i), z: Z + middle(j) };
  }
  return best && Math.hypot(best.x - from.x, best.z - from.z) > 0.05 ? best : to;
}
