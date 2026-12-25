// Where the giants of a continent stand, and what the page has to know of them and of the bridges. The place
// itself is chosen in sights.js; here it gets its plan, its level ground and the way it looks.
import { SOILS } from '../tables/soils.js';
import { GIANT_OF, STANDS } from '../tables/landmarks.js';
import { KINDS } from './kinds.js';
import { SEA } from './stamp.js';
import { N, middle, cellAt } from './grid.js';
import { survey, finished } from './tile.js';
import { sqrt, abs, min, max, clamp, mix, noise, smooth, dirs } from './numbers.js';

// Open water for a giant that stands in it: a lake of the land that is wide enough, or else the shallow sea
// off its coast. Answers [x, z, level] or null.
function water(c, l, wide) {
  const [tx, tz] = l.town,
    p = c.roads.parts,
    // Near a road, so that a causeway can lead to it, and not far from the town.
    from = (x, z) => {
      let d = 1e18;
      for (let o = 0; o < p.length; o += 48) d = min(d, (p[o] - x) * (p[o] - x) + (p[o + 1] - z) * (p[o + 1] - z));
      return sqrt(d) + 0.4 * sqrt((x - tx) * (x - tx) + (z - tz) * (z - tz));
    };
  let best = null,
    least = 2600;
  for (const q of c.lakes)
    if (q.b > wide + 18 && q.deep > 3 && c.own[cellAt(q.x, q.z)] === l.id && from(q.x, q.z) < least) {
      least = from(q.x, q.z);
      best = [q.x, q.z, q.level + SEA];
    }
  // A lake is better than the sea, unless it lies much farther off.
  if (best) least -= 300;
  const reach = 3;
  for (let i = N * 8; i < N * N - N * 8; i++) {
    // The sea is 2 to 6 m deep there.
    if (!c.sea[i] || c.high[i] > -100 || c.high[i] < -300) continue;
    const [x, z] = middle(i),
      near = 0.4 * sqrt((x - tx) * (x - tx) + (z - tz) * (z - tz));
    if (near >= least) continue;
    let open = true,
      home = false;
    for (let b = -reach; b <= reach && open; b++)
      for (let a = -reach; a <= reach; a++) {
        const j = i + b * N + a;
        if (!c.sea[j] && a * a + b * b <= 5) open = false;
      }
    for (const [a, b] of [[8, 0], [-8, 0], [0, 8], [0, -8], [5, 5], [-5, 5], [5, -5], [-5, -5]])
      if (c.own[i + b * N + a] === l.id && !c.sea[i + b * N + a]) home = true;
    const d = open && home ? from(x, z) : least;
    if (d >= least) continue;
    least = d;
    best = [x, z, SEA];
  }
  return best;
}
// Gives every land its giant: { plan, x, z, y, r, far, dx, dz }, where dx, dz is the way to the road, which
// it faces. Those with a `far` level the ground, so tile.js has to know them all.
export function stands(c) {
  const p = c.roads.parts,
    { bare } = survey(c);
  return c.lands.map((l) => {
    let [x, z] = l.giant,
      y = null,
      plan = null;
    for (const name of GIANT_OF[KINDS[l.kind].key]) {
      const at = STANDS[name].wet && water(c, l, STANDS[name].wet);
      if (STANDS[name].wet && !at) continue;
      plan = name;
      if (at) [x, z, y] = at;
      break;
    }
    const { r, far = 0 } = STANDS[plan];
    let least = 1e18,
      dx = 0,
      dz = 1;
    for (let o = 0; o < p.length; o += 8) {
      const a = p[o] - x,
        b = p[o + 1] - z,
        d = a * a + b * b;
      if (d < least) {
        least = d;
        dx = a / (sqrt(d) + 1e-9);
        dz = b / (sqrt(d) + 1e-9);
      }
    }
    if (y === null) {
      // The middle height of the ground it covers, and no river bed.
      y = bare(x, z) * 2;
      for (let k = 0; k < 16; k += 2) y += bare(x + dirs[k * 2] * r * 0.8, z + dirs[k * 2 + 1] * r * 0.8);
      y = max(y / 10, SEA + 1.6);
    }
    l.giant = [x, z];
    return { id: l.id, plan, x, z, y, r, far, dx, dz, ...home(c, x, z, y) };
  });
}

// Whether the water that waterAt() has found at a place is frozen and carries whoever steps on it. Lakes and the
// sea freeze where snow lies, as far out as they are not too deep; what flows stays open. stage/water.js draws
// the ice by the same sums, from the snow that land/answer.js has laid on the ground below.
export function frozen(c, water, x, z, ground = survey(c).height(x, z)) {
  if (!water || water.gap > 0 || water.kind === 'river') return false;
  const { count, land, share } = survey(c).open(x, z),
    ragged = 26 * noise(x / 75, z / 75, c.root + 46);
  let snow = 0,
    all = 0;
  for (let k = 0; k < count; k++) {
    const line = SOILS[KINDS[c.lands[land[k]].kind].key].snow;
    snow += share[k] * smooth(line - 22, line + 26, ground - SEA + ragged);
    all += share[k];
  }
  return (snow / (all || 1)) * 1.25 - 0.9 * smooth(2.5, 9, water.depth) > 0.58;
}

// What the page builds a bridge from: the plan of roads.js, both ends at their finished height, and the
// ground below in three rows, along both railings and the middle, from a tenth before one end to a tenth
// behind the other.
export const ROWS = 3,
  ALONG = 25;
export function spans(c) {
  const { height } = survey(c);
  return c.roads.bridges.map((b, id) => {
    const { x, z, c: ex, s: ez, long, wide, water } = b,
      end = (t, y) => finished(c, x + ex * long * t, z + ez * long * t, y),
      bed = new Float32Array(ROWS * ALONG);
    for (let k = 0; k < ROWS; k++)
      for (let i = 0; i < ALONG; i++) {
        const u = ((i / (ALONG - 1)) * 1.2 - 0.6) * long,
          v = (k - 1) * (wide + 0.6);
        bed[k * ALONG + i] = height(x + ex * u - ez * v, z + ez * u + ex * v);
      }
    return { id, x, z, c: ex, s: ez, long, wide, water, from: end(-0.5, b.from), to: end(0.5, b.to), bed,
      ...home(c, x, z, b.to) };
  });
}
// Whose land it is, and whether snow lies there.
const home = (c, x, z, y) => {
  const { count, land, share } = survey(c).open(x, z);
  let most = 0;
  for (let k = 1; k < count; k++) if (share[k] > share[most]) most = k;
  const { key } = KINDS[c.lands[land[most]].kind];
  return { land: key, cold: y - SEA > SOILS[key].snow };
};
// Marks the pieces of road that a bridge carries, for nothing of them is painted on the ground.
export function carried(c) {
  const p = c.roads.parts,
    over = new Uint8Array(p.length / 8);
  for (const { x, z, c: ex, s: ez, long } of c.roads.bridges)
    for (let o = 0; o < p.length; o += 8)
      if (abs(p[o] + (ex * long) / 2 - x) + abs(p[o + 1] + (ez * long) / 2 - z) < 1
        && abs(p[o + 4] - (ex * long) / 2 - x) + abs(p[o + 5] - (ez * long) / 2 - z) < 1) over[o / 8] = 1;
  return over;
}
// How high the way over a bridge lies: `t` runs from 0 at one end to 1 at the other. It rises a little in the
// middle and meets the road on both sides without an edge. Whoever draws a bridge and whoever walks on it
// asks here.
export function deckOf({ from, to, long }, t) {
  const k = clamp(t, 0, 1),
    q = 4 * k * (1 - k);
  return mix(from, to, k) + min(1.9, long * 0.065) * q * q;
}
// The height of the deck under a foot at (x, z), or null beside the bridge.
export function deckUnder(b, x, z) {
  const a = x - b.x,
    e = z - b.z,
    along = a * b.c + e * b.s,
    aside = e * b.c - a * b.s;
  if (abs(along) > b.long / 2 + 0.6 || abs(aside) > b.wide + 0.35) return null;
  return deckOf(b, along / b.long + 0.5);
}
// The ground about the foot of a giant, on a lattice of its own: the page raises the giants long before it
// has seen the land they stand on.
const FINE = 25;
export function patchOf(c, { x, z, r }) {
  const { height } = survey(c),
    half = max(66, r * 1.4),
    step = (half * 2) / (FINE - 1),
    high = new Float32Array(FINE * FINE);
  for (let j = 0; j < FINE; j++)
    for (let i = 0; i < FINE; i++) high[j * FINE + i] = height(x - half + i * step, z - half + j * step);
  return { left: x - half, top: z - half, side: FINE, step, high };
}
