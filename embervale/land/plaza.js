// The square of a village: a level paved terrace with steps down to the grass, a dais in its middle for
// whatever is
// the pride of the place, and the road that runs over its edge. This file finds the ground for it, says
// where one
// comes onto it, and keeps those places open: a lens hangs up to twelve metres behind whoever arrives, and
// what it
// would hang in is not built there.
import { DRESSINGS } from '../tables/dressings.js';
import { DAIS } from '../tables/pavings.js';
import { bulk } from '../tables/rooms.js';
import { TURNS, span, ways, yawOf } from './plot.js';
import { abs, floor, max, min, sqrt } from './numbers.js';

export const APRON = 5.2; // metres round the steps that are paved as well, up to the doors
const STEPS = 0.85, // metres from the edge of the floor to the edge of its steps
  FALL = 0.45, // how steeply they go down, and where the ground lies deep, steeper
  ROAD = 5.5, // so near to the middle a road may come
  NET = 1.4, // metres from one place to the next where the ground is measured for it
  LINE = 5.55; // how high the lines hang from their masts: over everybody's view

// Where the square finds room, best near the middle of the levelled ground: beside the road, so that the
// road runs
// over its floor and past the dais.
export function findSquare(site) {
  const { dice, pad } = site,
    // The ground is asked a hundred thousand times here, so a net of it is enough.
    known = new Map(),
    ground = (x, z) => {
      const [a, b] = [floor(x / NET + 0.5), floor(z / NET + 0.5)],
        key = a * 65536 + b;
      if (!known.has(key)) known.set(key, site.height(a * NET, b * NET));
      return known.get(key);
    };
  // The last row is for a land with no level place at all: its floor stands high over the slope on one side.
  for (const [R, shore, steep] of [[12.6, 9, 1.6], [12.6, 5, 1.6], [11.2, 5, 1.6], [9.8, 4, 1.6],
    [9.8, 2, 4]]) {
    let best = null;
    for (let k = 0; k < TURNS; k++) {
      const [s, c] = ways[k];
      for (let far = 6; far < 27; far += 0.8) {
        const x = pad.x + s * far,
          z = pad.z + c * far,
          gap = site.road(x, z);
        if (gap < ROAD) continue;
          // Behind it there has to be room for the inn, dry and off the road.
        const behind = min(site.road(x + s * 21, z + c * 21), 7),
          likes = -abs(gap - ROAD - 0.6) * 0.3 - max(0, gap - R + 3) - max(0, far - 14) * 0.2 + behind * 0.14
            + dice(2, k) * 0.3;
        if (best && likes <= best.score) continue;
        let low = 1e9,
          high = -1e9;
        for (const r of [0, R * 0.35, R * 0.7, R]) for (let q = 0; q < TURNS; q += r ? 4 : TURNS) {
          const h = ground(x + ways[q][0] * r, z + ways[q][1] * r);
          [low, high] = [min(low, h), max(high, h)];
        }
        const rise = high - low,
          flat = likes - rise * 0.9 - max(0, rise - 1.1) * 6;
        if ((best && flat <= best.score) || !site.dry(x, z, R + shore)) continue;
        const score = flat - (site.dry(x + s * 21, z + c * 21, 6) ? 0 : 0.98);
        if (!best || score > best.score) best = { x, z, s, c, r: R + STEPS, deck: R, score, rise };
      }
    }
    if (best && best.rise < steep) return level(site, best);
  }
  return null;
}
// Its floor lies just above the highest ground under it.
function level(site, { score, rise, ...q }) {
  let high = -1e9;
  for (let r = 0; r <= q.deck + 0.1; r += q.deck / 9) for (const [s, c] of ways)
    high = max(high, site.height(q.x + s * r, q.z + c * r));
  // The way back to the road, from which everything on it is counted.
  const to = site.onRoad(q.x, q.z),
    far = sqrt((to.x - q.x) * (to.x - q.x) + (to.z - q.z) * (to.z - q.z));
  const y = high + 0.06,
    // How deep the ground lies under its edge, in thirty-two directions from the south round by the east.
    falls = ways.filter((_, k) => k % 2 === 0).map(([s, c]) => y - min(...[0.3, 1.4, 2.8].map((far) =>
      site.height(q.x + s * (q.deck + far), q.z + c * (q.deck + far)))));
  return { ...q, y, s: (q.x - to.x) / far, c: (q.z - to.z) / far, falls, slope: max(FALL,
    (max(...falls) + 0.1) / 2.7) };
}

// How high the floor of a square lies at a place, or null beside it.
export function terrace({ x, z, y, deck, slope }, a, b) {
  const r = sqrt((a - x) * (a - x) + (b - z) * (b - z));
  if (r > deck + 3) return null;
  if (r > deck) return y - (r - deck) * slope;
  for (const [edge, high] of DAIS) if (r < edge) return y + high;
  return y;
}

// Where roads come over the edge of a square, `{ x, z, s, c, yaw }`, looking at its middle. First comes the
// one that
// leads home to Bellwick.
export function waysInto(site, q) {
  const far = q.r + 0.4,
    on = ways.map(([s, c]) => site.road(q.x + s * far, q.z + c * far) < -0.4),
    list = [],
    first = on.indexOf(false);
  if (first < 0) return [];
  for (let k = first, from = -1; k < first + TURNS + 1; k++) {
    const here = on[k % TURNS];
    if (here && from < 0) from = k;
    if (here || from < 0) continue;
    // A road that runs along the edge comes in at both ends of its stretch.
    const to = k - 1;
    for (const t of to - from > 12 ? [from + 3, to - 3] : [(from + to) / 2]) list.push(t);
    from = -1;
  }
  // A square beside the road without touching it is entered straight from it.
  const at = (s, c) => ({ x: q.x + s * far, z: q.z + c * far, s: -s, c: -c, yaw: yawOf(-s, -c),
    what: 'road' });
  if (!list.length) return [at(-q.s, -q.c)];
  return list.map((t) => {
    const [a, b] = [ways[floor(t) % TURNS], ways[floor(t + 0.5) % TURNS]],
      s = a[0] + b[0],
      c = a[1] + b[1],
      long = sqrt(s * s + c * c);
    return at(s / long, c / long);
  }).sort((p, o) => p.x * p.x + p.z * p.z - o.x * o.x - o.z * o.z);
}

// Every way onto a square is laid with stone for its last steps: rows across the way, `[x, z, s, c, left,
// middle,
// right]` counted from the middle of the floor, where s and c lead outwards and the three are heights at its
// edges
// and between them. It follows the road, and ends where that gets steep or wet or another one begins.
export const LANE = 2; // metres from its middle to its edge
export function lanes(site, q, doors) {
  const all = [];
  for (const w of doors) {
    const rows = [],
      LONG = 0.92;
    let [x, z, s, c] = [q.x - w.s * (q.deck - 0.1), q.z - w.c * (q.deck - 0.1), -w.s, -w.c];
    const beside = site.road(x, z) > 0;
    for (let k = 0; k < 14; k++) {
      const high = [-1, 0, 1].map((t) => site.height(x + c * LANE * t, z - s * LANE * t) - q.y),
        last = rows[rows.length - 1];
      if (last && (abs(high[1] - last[5]) > 0.45 || abs(high[0] - high[2]) > 1.6)) break;
      rows.push([x - q.x, z - q.z, s, c, ...high]);
      let [a, b] = [x + s * LONG, z + c * LONG];
      const road = site.onRoad(a, b),
        gap = road ? span(a, b, road.x, road.z) : 99;
      if (beside && gap < 1.6) break;
      if (!beside && gap < 3) [a, b] = [a + (road.x - a) * 0.18, b + (road.z - b) * 0.18];
      if (!site.dry(a, b, LANE) || all.some((o) => o.some((p) => span(p[0], p[1], a - q.x,
        b - q.z) < 4.2))) break;
      const far = span(a, b, x, z);
      [s, c, x, z] = [(a - x) / far, (b - z) / far, a, b];
    }
    if (rows.length > 3) all.push(rows);
  }
  return all;
}

// What makes a square festive: tall masts round its edge, lines from mast to mast and from every mast to the
// middle, high over everybody's head.
export function strung(site, plan, q, { on, within, thing }) {
  const row = DRESSINGS[plan.kind],
    masts = [];
  for (let k = 0; k < 8; k++) {
    // As evenly as what stands there leaves room.
    const p = [0, 1, -1, 2, -2, 3, -3].map((t) => within((k + t * 0.13) / 8, q.deck - 0.35, -1)).find((m) =>
      masts.every((o) => span(o.x, o.z, m.x, m.z) > 5) && site.free(m, bulk.post, 0.15, 0.4, on));
    if (!p) continue;
    site.take(p, bulk.post, 'mast');
    masts.push(p);
    thing('mast', p, k);
  }
  const list = [],
    [high, reach] = row.rig,
    [[, dais]] = DAIS;
  masts.forEach((p, k) => {
    const o = masts[(k + 1) % masts.length],
      [x, z] = [p.x - q.x, p.z - q.z],
      far = sqrt(x * x + z * z);
    if (masts.length > 2 && span(p.x, p.z, o.x, o.z) < 12.5)
      list.push([x, LINE, z, o.x - q.x, LINE, o.z - q.z]);
    list.push([x, LINE, z, (x / far) * reach, dais + high, (z / far) * reach]);
  });
  if (list.length) thing('bunting', { x: q.x, z: q.z, s: 0, c: 1 }, list, q.y);
}
// Where something stands within so many metres of its middle, a way ends before it. `solids` are rows of
// five, as in a plan.
const KEPT = 1.7;
export const freed = (q, solids) => q.lanes.map((rows) => {
  const end = rows.findIndex(([x, z]) => {
    for (let i = 0; i < solids.length; i += 5)
      if (span(solids[i], solids[i + 1], q.x + x, q.z + z) < KEPT + solids[i + 2]) return true;
    return false;
  });
  return end < 0 ? rows : rows.slice(0, end);
}).filter((rows) => rows.length > 3);
// Troughs of flowers stand along the edge of the floor, and left and right of whoever comes. They are so low
// that they may stand in anybody's view, but not in his way, nor on the stones that lead there.
export function troughs(site, q, doors, laneRows, { on, within, set }) {
  const gate = (x, z) => min(...doors.map((w) => span(w.x, w.z, x, z))),
    laid = (x, z) => laneRows.some((p) => span(q.x + p[0], q.z + p[1], x, z) < LANE + 0.9),
    places = (far, face, value) => {
      const all = [];
      for (let k = 0; k < TURNS; k++) {
        const p = within(k / TURNS, far, face);
        all.push({ ...p, score: laid(p.x, p.z) ? -9 : value(gate(p.x, p.z), p) });
      }
      return all.filter((p) => p.score > -5);
    },
    how = { on, gap: 0.3, verge: 0.3, steep: 1.2, eaves: null };
  // Two rows of them, like a lane that opens to whoever comes.
  for (const [out, wide] of [[1.1, 3.6], [4.2, 5.4]]) for (let k = 0; k < 2 * doors.length; k++)
    set('planter', places(q.r + out, 1, (d) => (d < 3 ? -9 : -abs(d - wide))), how, k);
  for (let k = 0; k < 9; k++) set('planter', places(q.deck - 0.75, -1, (d, p) => (d < 3 ? -9
    : -abs(d - 5) * 0.05)
    + 0.3 * site.dice(330, k * 64 + floor(p.x * 7 + p.z * 5) % 64)), { ...how, gap: 0.4 }, k + 8);
}
