// Where the roads of a continent part, and what a signpost there has to say: into which village every arm
// leads and how far that is, which of them is the way home to Bellwick, and where it grows dangerous.
//
//   signs(c, land)   those of one land: { id, x, z, y, r, yaw, land, kind, town, home, arms, from }, always
//                    the same
//
// (x, z) is where the post stands, a step beside the road, and `town` the number of the village in whose
// middle the roads meet, or null. An arm is { dx, dz, land, name, metres, low, risk }: the way it points, the
// village at its end, the road to it in metres, the level of that land, and from 0 to 2 how much worse it is
// there than here. `home` is { dx, dz, metres }. Everything is read off the roads themselves.
import { GATES, outside } from './stamp.js';
import { KINDS } from './kinds.js';
import { near, nearest } from './rivers.js';
import { fan, inFan, yawOf } from './plot.js';
import { settlement } from './settlement.js';
import { stops } from './stops.js';
import { landAt, survey, waterAt } from './tile.js';
import { Heap, abs, cosTurn, floor, max, min, sqrt } from './numbers.js';

const known = new WeakMap();
export function signs(c, land) {
  if (!known.has(c)) known.set(c, { find: finder(c), lists: new Map() });
  const { find, lists } = known.get(c);
  if (!lists.has(land)) lists.set(land, find(land));
  return lists.get(land);
}

// The net of the roads: places x, z, and for each its neighbours as [place, metres].
export function netOf(c) {
  const p = c.roads.parts,
    number = new Map(),
    x = [],
    z = [],
    next = [];
  const place = (a, b) => {
    const key = floor(a * 8 + 0.5) + ',' + floor(b * 8 + 0.5);
    if (!number.has(key)) {
      number.set(key, x.length);
      x.push(a);
      z.push(b);
      next.push([]);
    }
    return number.get(key);
  };
  for (let o = 0; o < p.length; o += 8) {
    const a = place(p[o], p[o + 1]),
      b = place(p[o + 4], p[o + 5]);
    if (a === b || next[a].some(([n]) => n === b)) continue;
    const long = sqrt((x[a] - x[b]) * (x[a] - x[b]) + (z[a] - z[b]) * (z[a] - z[b]));
    next[a].push([b, long]);
    next[b].push([a, long]);
  }
  const closest = (a, b) => {
    let best = 1e18,
      to = 0;
    for (let k = 0; k < x.length; k++) {
      const d = (x[k] - a) * (x[k] - a) + (z[k] - b) * (z[k] - b);
      if (d < best) [best, to] = [d, k];
    }
    return to;
  };
  return { x, z, next, closest };
}

function finder(c) {
  const net = netOf(c),
    { x, z, next } = net,
    count = x.length,
    { height } = survey(c),
    town = new Int32Array(count).fill(-1),
    home = new Float64Array(count).fill(1e18),
    heap = new Heap(count * 8 + 16);
  c.pads.forEach((p, id) => (town[net.closest(p.x, p.z)] = id));
  // How far it is home from everywhere: to a gate, and from there straight to the fountain of Bellwick.
  for (const g of GATES) if (g.main) {
    const k = net.closest(g.x, g.z);
    home[k] = sqrt(g.x * g.x + g.z * g.z) * 1.12;
    heap.push(home[k], k);
  }
  while (heap.n) {
    const d = heap.key[0],
      k = heap.pop();
    if (d > home[k]) continue;
    for (const [n, long] of next[k]) if (d + long < home[n]) {
      home[n] = d + long;
      heap.push(home[n], n);
    }
  }
  // The first village one comes to who leaves `from` by way of `by` and does not turn back.
  const reach = new Float64Array(count).fill(1e18);
  function follow(from, by, long) {
    const seen = [from, by];
    reach[from] = -1;
    reach[by] = long;
    heap.n = 0;
    heap.push(long, by);
    let answer = null;
    while (heap.n && !answer) {
      const d = heap.key[0],
        k = heap.pop();
      if (d > reach[k]) continue;
      if (town[k] >= 0) answer = { land: town[k], metres: d };
      else for (const [n, more] of next[k]) if (d + more < reach[n]) {
        if (reach[n] > 1e17) seen.push(n);
        reach[n] = d + more;
        heap.push(reach[n], n);
      }
    }
    for (const k of seen) reach[k] = 1e18;
    return answer;
  }
  // Which way an arm runs, seen from the fork: towards where it has got to after ten metres.
  function heading(from, by) {
    let [last, k, gone] = [from, by, next[from].find(([q]) => q === by)[1]];
    while (next[k].length === 2 && gone < 10) {
      const [n, long] = next[k].find(([q]) => q !== last);
      [last, k, gone] = [k, n, gone + long];
    }
    const [dx, dz] = [x[k] - x[from], z[k] - z[from]],
      d = sqrt(dx * dx + dz * dz) + 1e-9;
    return { dx: dx / d, dz: dz / d };
  }

  // The places where roads part or meet in a village, by the land they lie in.
  const forks = new Map();
  for (let k = 0; k < count; k++) {
    if ((next[k].length < 3 && town[k] < 0) || outside(x[k], z[k]) < 6) continue;
    const { id } = landAt(c, x[k], z[k]);
    if (!forks.has(id)) forks.set(id, []);
    forks.get(id).push(k);
  }
  return (land) => (forks.get(land) ?? []).map(at).filter(Boolean);

  function at(k) {
    const here = c.lands[landAt(c, x[k], z[k]).id],
      arms = [];
    let back = null;
    for (const [n, long] of next[k]) {
      const way = heading(k, n),
        to = follow(k, n, long);
      // Whoever leaves by this arm is home after so many metres.
      if (home[n] < home[k] && (!back || home[n] + long < back.metres))
        back = { ...way, metres: home[n] + long };
      if (!to || arms.some((a) => a.land === to.land && a.metres <= to.metres)) continue;
      const there = c.lands[to.land],
        worse = there.low - here.low;
      arms.push({ ...way, land: to.land, name: there.hub, metres: to.metres, low: floor(there.low),
        risk: worse > 6 ? 2 : worse > 2.5 ? 1 : 0 });
    }
    const spot = (arms.length || back) && stand(k, arms, back, stops(c).list);
    return spot && { id: 'f:' + k, ...spot, r: 2, land: here.id, kind: KINDS[here.kind].key,
      town: town[k] < 0 ? null : town[k], home: back, arms, from: [x[k], z[k]] };
  }

  // A step beside the road, where it is dry and nothing else stands.
  function stand(k, arms, back, places) {
    const inTown = c.pads.findIndex((p) => (p.x - x[k]) * (p.x - x[k]) + (p.z - z[k]) * (p.z
      - z[k]) < 60 * 60),
      plan = inTown < 0 ? null : settlement(c, inTown),
      ways = back ? [...arms, back] : arms;
    let best = null;
    for (let far = 3; far < 13; far += 0.7) for (let turn = 0; turn < 32; turn++) {
      const s = cosTurn(turn / 32 - 0.25),
        n = cosTurn(turn / 32),
        X = x[k] + s * far,
        Z = z[k] + n * far,
        gap = nearest(c.roads, X, Z) ? near.gap : 9;
      if (gap < 0.8 || gap > (plan ? 7 : 3)) continue;
      if (waterAt(c, X, Z, 1.2) || (plan && !clear(plan, X, Z))) continue;
      if (places.some((p) => (p.x - X) * (p.x - X) + (p.z - Z) * (p.z - Z) < 36)) continue;
      const y = height(X, Z),
        lean = max(abs(height(X + 0.8, Z) - y), abs(height(X, Z + 0.8) - y));
      if (lean > 0.5) continue;
      // Best between two arms, where it can be read from both.
      const beside = max(...ways.map((w) => w.dx * s + w.dz * n)),
        score = -far * 0.16 - lean * 2 - max(0, beside) * 1.2 - abs(gap - 1.2) * 0.3
          // Near the lens a post is as large as a house: rather a few steps away from every way onto a square.
          - (plan ? max(0, 10 - min(...plan.ways.map((w) => sqrt((w.x - X) * (w.x - X) + (w.z - Z) * (w.z - Z))))) : 0);
      if (!best || score > best.score) best = { score, x: X, z: Z, y, yaw: yawOf(-s, -n) };
    }
    if (!best) return null;
    const { score, ...at } = best;
    return at;
  }
}
// Whoever comes onto the square or reads the board has open ground behind him and before him.
const aside = ({ ways = [] }, x, z, margin) => !ways.some((w) => inFan(fan(w), x, z, margin)
  || (w.what === 'road' && inFan(fan(w, -1), x, z, margin)));
// Is there room for a post in a village: a step from every wall, trunk, path and person?
function clear({ solids, paths, square, folk, ways }, x, z) {
  if (sqrt((x - square.x) * (x - square.x) + (z - square.z) * (z - square.z)) < square.r + 0.4) return false;
  for (let i = 0; i < solids.length; i += 5) {
    const r = solids[i + 2] + 0.9;
    if ((x - solids[i]) * (x - solids[i]) + (z - solids[i + 1]) * (z - solids[i + 1]) < r * r) return false;
  }
  if (!aside({ ways }, x, z, 3.1)) return false;
  for (const f of folk) if ((x - f.x) * (x - f.x) + (z - f.z) * (z - f.z) < 2) return false;
  for (const [ax, az, , half, bx, bz] of paths) {
    const ex = bx - ax,
      ez = bz - az,
      t = min(1, max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez + 1e-9))),
      r = half + 0.5;
    if ((x - ax - ex * t) * (x - ax - ex * t) + (z - az - ez * t) * (z - az - ez * t) < r * r) return false;
  }
  return true;
}
