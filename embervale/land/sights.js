// What the eye is led to: the place of the one giant landmark of every land, the overlooks beside the roads,
// and the lines along which the names of rivers and mountains run.
import { SALT } from './salts.js';
import { FIRST } from './stamp.js';
import { N, ALL, middle, cellAt } from './grid.js';
import { BIG, height } from './regions.js';
import { GIANT_OF, STANDS } from '../tables/landmarks.js';
import { KINDS } from './kinds.js';
import { walks } from './climbs.js';
import { floor, sqrt, abs, max, min, chance, saltOf } from './numbers.js';

const TALL = 85; // metres a giant stands above its ground

// Whether the top of a giant at cell `to` is in sight from `from`, over the land between.
function sees(high, from, to) {
  const ax = from % N,
    ay = floor(from / N),
    bx = to % N,
    by = floor(to / N),
    n = max(1, max(abs(bx - ax), abs(by - ay))),
    eye = high[from] + 3,
    top = high[to] + TALL;
  for (let k = 1; k < n; k++) {
    const t = k / n,
      i = floor(ay + (by - ay) * t + 0.5) * N + floor(ax + (bx - ax) * t + 0.5);
    if (high[i] > eye + (top - eye) * t) return false;
  }
  return true;
}
// Whether no road comes nearer than `d` metres to a cell.
function clear(road, i, d) {
  const n = floor(d / 32);
  for (let b = -n; b <= n; b++)
    for (let a = -n; a <= n; a++) if (road[i + b * N + a] && (a * a + b * b) * 1024 < d * d) return false;
  return true;
}
// One giant for each land, on the ground that stands highest over what lies around it, seen from the town and
// from most of the road, and where a walker gets up to it from there. If the best place hides it, the next best is
// tried. Answers the heights of the map, and leaves in `lands.far` how far each cell is from a road for one who
// walks (see climbs.js).
export function giants(map, lands, road, soft, root) {
  const { own, main, list } = lands,
    salt = saltOf(root, SALT.giant),
    high = map.h.map((_, i) => height(map, i)),
    best = list.map(() => []),
    roads = list.map(() => []),
    brook = map.area.map((v, i) => (v > BIG && !map.sea[i] ? 1 : 0)),
    far = walks(high, road, (i) => map.sea[i] || map.lake[i] || map.heart[i] || (map.area[i] > BIG && !road[i]));
  for (let i = N * 6; i < ALL - N * 6; i++) {
    if (!main[i] || map.heart[i]) continue;
    const o = own[i];
    if (road[i]) roads[o].push(i);
    if (i % 2 || floor(i / N) % 2 || road[i] || map.lake[i] || map.area[i] > BIG) continue;
    if (own[i - 5] !== o || own[i + 5] !== o || own[i - 5 * N] !== o || own[i + 5 * N] !== o) continue;
    const steep = max(abs(high[i + 1] - high[i - 1]), abs(high[i + N] - high[i - N])) / 64,
      // How the land falls just beyond the giant: a peak with nothing but walls round it is no place to stand,
      // and the wider his foot, the higher the wall that is left where it was levelled.
      { r } = STANDS[GIANT_OF[KINDS[list[o].kind].key][0]],
      e = r > 100 ? 5 : 3,
      broad = max(1, r / 40),
      falls = (abs(high[i] - high[i + e]) + abs(high[i] - high[i - e]) + abs(high[i] - high[i + e * N])
        + abs(high[i] - high[i - e * N])) / (e * 128),
      s = high[i] - soft[i] - 60 * max(0, steep - 0.35 / broad) - 90 * broad * max(0, falls - 0.3 / broad) - 0.12 * max(0, high[i] - 170)
        - (clear(brook, i, r + 30) ? 0 : 60) - (far[i] < 1e8 ? 0.06 * max(0, far[i] - 450) : 500) + 6 * chance(i, 0, salt);
    best[o].push([s, i]);
  }
  for (const l of list) {
    const spots = best[l.id].sort((p, q) => q[0] - p[0] || p[1] - q[1]),
      from = roads[l.id].filter((_, k, all) => k % max(1, floor(all.length / 40)) === 0),
      tried = [];
    let pick = -1,
      share = -1;
    // Its foot and some ground before it stay clear of every road, where the land is wide enough for that.
    const { r } = STANDS[GIANT_OF[KINDS[l.kind].key][0]],
      room = [r + 90, r + 55, 0].find((d) => spots.some(([, i]) => clear(road, i, d)));
    for (const [, i] of spots) {
      if (tried.length >= 14) break;
      if (!clear(road, i, room)) continue;
      if (tried.some((j) => abs((i % N) - (j % N)) + abs(floor(i / N) - floor(j / N)) < 7)) continue;
      tried.push(i);
      const seen = from.filter((j) => sees(high, j, i)).length / max(1, from.length),
        home = l.cell >= 0 && sees(high, l.cell, i) ? 0.35 : 0;
      if (seen + home > share + 0.04) {
        share = seen + home;
        pick = i;
        l.seen = seen;
      }
      if (home && seen >= 0.6) break;
    }
    l.giant = middle(pick < 0 ? l.cell : pick);
  }
  lands.far = far;
  return high;
}
// From where one is meant to see the giant: the middle of the town, and a few bends of the road that lie half
// a mile and more apart. The wood opens there towards it: [x, z, the way to it, how far it is open].
export function looks(map, lands, road, high) {
  const { own, main, list } = lands,
    roads = list.map(() => []);
  for (let i = N * 6; i < ALL - N * 6; i++) if (road[i] && main[i] && !map.heart[i]) roads[own[i]].push(i);
  for (const l of list) {
    const [gx, gz] = l.giant,
      goal = cellAt(gx, gz);
    l.looks = [];
    const add = (x, z, long) => {
      const dx = gx - x,
        dz = gz - z,
        d = sqrt(dx * dx + dz * dz);
      if (d > 160) l.looks.push([x, z, dx / d, dz / d, min(long, d - 60)]);
    };
    if (l.cell >= 0) add(...middle(l.cell), 190);
    // The nearer ones first: from there it is a sight, and from two kilometres a promise.
    const from = roads[l.id].map((i) => {
      const [x, z] = middle(i);
      return [abs(sqrt((gx - x) * (gx - x) + (gz - z) * (gz - z)) - 620), i, x, z];
    }).sort((p, q) => p[0] - q[0] || p[1] - q[1]);
    for (const [, i, x, z] of from) {
      if (l.looks.length > 4) break;
      if (l.looks.some((v) => abs(v[0] - x) + abs(v[1] - z) < 480) || !sees(high, i, goal)) continue;
      add(x, z, 120);
    }
  }
}
// Where in a cell one stands best to look along (a, b): on level ground, with nothing in the way. Or null.
function stand(ground, x, z, a, b) {
  let best = null;
  for (let v = -1; v <= 1; v++)
    for (let u = -1; u <= 1; u++) {
      const px = x + u * 13,
        pz = z + v * 13,
        h = ground(px, pz),
        slope = abs(ground(px + 3, pz) - h) + abs(ground(px, pz + 3) - h);
      if (slope < 1.3 && (!best || h - slope * 3 > best[2])) best = [px, pz, h - slope * 3, h];
    }
  if (!best) return null;
  const [px, pz, , h] = best;
  for (const side of [0, -0.45, 0.45])
    for (const d of [14, 34, 70, 130, 230])
      if (ground(px + (a - b * side) * d, pz + (b + a * side) * d) > h + 1 + (side ? d * 0.12 : 0))
        return null;
  return best;
}
// Places near a road where the ground falls away in front: [x, z, the way one looks]. At most four in a land.
// `ground` answers the finished height of a place.
export function overlooks(map, lands, road, high, ground) {
  const { own, main, list } = lands,
    found = list.map(() => []),
    ring = [[9, 0], [6, 6], [0, 9], [-6, 6], [-9, 0], [-6, -6], [0, -9], [6, -6]];
  for (let i = N * 14; i < ALL - N * 14; i++) {
    if (!main[i] || i % 3 || floor(i / N) % 3 || map.heart[i] || map.area[i] > BIG) continue;
    let near = false;
    for (let e = -5; e <= 5 && !near; e++) near = !!(road[i + e] || road[i + e * N]);
    if (!near) continue;
    let most = 0,
      way = 0;
    for (let k = 0; k < 8; k++) {
      const [a, b] = ring[k],
        fall = high[i] - high[i + b * N + a] + 0.6 * (high[i] - high[i + 2 * b * N + 2 * a]);
      if (fall > most) {
        most = fall;
        way = k;
      }
    }
    const flat = abs(high[i + 1] - high[i - 1]) + abs(high[i + N] - high[i - N]);
    if (most > 30) found[own[i]].push([most - flat * 1.4, i, way]);
  }
  for (const l of list) {
    l.views = [];
    let tries = 0;
    for (const [, i, way] of found[l.id].sort((p, q) => q[0] - p[0] || p[1] - q[1])) {
      const [x, z] = middle(i),
        [a, b] = ring[way],
        d = sqrt(a * a + b * b);
      if (l.views.some((v) => abs(v[0] - x) + abs(v[1] - z) < 420)) continue;
      const spot = stand(ground, x, z, a / d, b / d);
      if (spot) l.views.push([spot[0], spot[1], a / d, b / d]);
      if (l.views.length === 4 || ++tries === 16) break;
    }
  }
}
// The long rivers from their mouth to their source, each cell once. The names of the map run along them.
export function courses(map, most = 14) {
  const { sea, to, area, order, many } = map,
    long = new Int32Array(ALL),
    on = new Int32Array(ALL).fill(-1),
    out = [];
  for (let q = many - 1; q >= 0; q--) {
    const i = order[q];
    if (sea[i] || area[i] < BIG || to[i] === i) continue;
    const l = long[i] + 1;
    if (l > long[to[i]]) {
      long[to[i]] = l;
      on[to[i]] = i;
    }
  }
  const heads = [];
  for (let q = 0; q < many; q++) {
    const i = order[q];
    // A course begins at the sea, or where it joins a longer one.
    if (!sea[i] && area[i] >= BIG && (sea[to[i]] || on[to[i]] !== i)) heads.push([long[i], i]);
  }
  heads.sort((p, q) => q[0] - p[0] || p[1] - q[1]);
  for (const [l, i] of heads.slice(0, most)) {
    if (l < 22) break;
    const cells = [];
    for (let c = i; c >= 0; c = on[c]) cells.push(c);
    out.push(cells);
  }
  return out;
}
