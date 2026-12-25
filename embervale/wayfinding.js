// Finds the way over kilometres: along the roads of a made continent and those of the heart, and where there is
// none, over dry and gentle ground to the nearest one. Knows neither the page nor the rules.
import { ORIGIN, HEART, GATES } from './world.js';

const { floor, min, max, abs, hypot, sqrt } = Math;
// A metre beside a road counts for more than one on it, and a river is waded only where a bridge is far.
const WILD = 1.7,
  FORD = 190,
  STEEP = 0.5, // nobody climbs more than half a metre with each step
  FAR = 5200; // squares of the grid that one search may look at

// The roads of the heart, as realm.js bends them, from edge to edge.
const inside = (x, z) => x > HEART.left && x < HEART.right && z > HEART.top && z < HEART.bottom;
function* homeRoads() {
  const { left, right, top, bottom } = HEART,
    towns = [0, 180, 360].flatMap((x) => [-180, 0].map((z) => [x, z]));
  const line = (from, to, bend) => {
    const out = [];
    for (let t = from; t < to; t += 7.5) out.push(bend(t));
    out.push(bend(to));
    return out;
  };
  for (const x of [0, 180, 360]) {
    const bend = (z) => [x + 2.1 * Math.sin(z * 0.07), z];
    yield line(top, -180, bend);
    yield line(-180, 0, bend);
    yield line(0, bottom - 6, bend);
  }
  for (const z of [-180, 0]) {
    const bend = (x) => [x, z + 2.25 * Math.sin(x * 0.1)];
    yield line(left, 0, bend);
    yield line(0, 180, bend);
    yield line(180, 360, bend);
    yield line(360, right, bend);
  }
  // Where two of them cross, both ends are one place.
  yield towns;
}

export function wayfinder(made) {
  const { n: N, cell: CELL, high, sea } = made,
    all = N * N,
    cellAt = (x, z) =>
      min(N - 1, max(0, floor((z - ORIGIN[1]) / CELL))) * N + min(N - 1, max(0, floor((x - ORIGIN[0]) / CELL))),
    middle = (i) => [((i % N) + 0.5) * CELL + ORIGIN[0], (floor(i / N) + 0.5) * CELL + ORIGIN[1]];

  // ——— The net: lines from knot to knot, each with its points and how far along they lie ———
  const lines = [],
    knots = [],
    ends = new Map();
  const towns = [];
  const knot = ([x, z]) => {
    // A crossing of the heart is as wide as its square.
    const town = inside(x, z) && towns.find((t) => hypot(t[0] - x, t[1] - z) < 6),
      gate = GATES.find((g) => hypot(g.x - x, g.z - z) < 8),
      [a, b] = town || (gate ? [gate.x, gate.z] : [x, z]),
      key = Math.round(a * 4) + ':' + Math.round(b * 4);
    if (!ends.has(key)) {
      ends.set(key, knots.length);
      knots.push({ x: a, z: b, lines: [] });
    }
    return ends.get(key);
  };
  function add(points) {
    if (points.length < 2) return;
    const along = new Float32Array(points.length);
    for (let k = 1; k < points.length; k++)
      along[k] = along[k - 1] + hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]);
    const line = { id: lines.length, points, along, long: along.at(-1), a: knot(points[0]), b: knot(points.at(-1)) };
    lines.push(line);
    knots[line.a].lines.push(line);
    knots[line.b].lines.push(line);
  }
  const home = [...homeRoads()];
  towns.push(...home.pop());
  home.forEach(add);
  // The pieces of a road follow one another in the list. A line ends where that stops, and at every fork.
  const p = made.roads.parts,
    meet = new Map(),
    spot = (o) => p[o] + ':' + p[o + 1];
  for (let o = 0; o < p.length; o += 4) meet.set(spot(o), (meet.get(spot(o)) ?? 0) + 1);
  let run = [];
  for (let o = 0; o < p.length; o += 8) {
    if (run.length && (run.at(-1)[0] !== p[o] || run.at(-1)[1] !== p[o + 1] || meet.get(spot(o)) !== 2)) {
      add(run);
      run = [];
    }
    if (!run.length) run.push([p[o], p[o + 1]]);
    run.push([p[o + 4], p[o + 5]]);
  }
  add(run);

  // ——— The ground beside the roads, in squares of 32 m ———
  const shut = Uint8Array.from(sea),
    ford = new Uint8Array(all),
    road = new Int32Array(all).fill(-1); // one point of a road in this square: its line, times 4096, and its number
  for (const l of made.lakes)
    for (let i = cellAt(l.x - l.a, l.z - l.a), to = cellAt(l.x + l.a, l.z + l.a); i <= to; i++) {
      const [x, z] = middle(i),
        u = (x - l.x) * l.c + (z - l.z) * l.s,
        v = (z - l.z) * l.c - (x - l.x) * l.s;
      if ((u / (l.a + 10)) ** 2 + (v / (l.b + 10)) ** 2 < 1) shut[i] = 1;
    }
  const r = made.rivers.parts;
  for (let o = 0; o < r.length; o += 8) if (r[o + 3] + r[o + 7] > 6) ford[cellAt(r[o], r[o + 1])] = 1;
  for (const l of lines)
    l.points.forEach(([x, z], k) => {
      const i = cellAt(x, z);
      road[i] = l.id * 4096 + k;
      ford[i] = 0;
    });

  const cost = new Float32Array(all),
    from = new Int32Array(all),
    seen = new Uint32Array(all),
    done = new Uint32Array(all),
    heap = [],
    around = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  let turn = 0;
  const push = (c, i) => {
      let k = heap.length;
      heap.push([c, i]);
      while (k) {
        const up = (k - 1) >> 1;
        if (heap[up][0] <= c) break;
        heap[k] = heap[up];
        k = up;
      }
      heap[k] = [c, i];
    },
    pop = () => {
      const first = heap[0],
        last = heap.pop();
      if (!heap.length) return first;
      let k = 0;
      for (;;) {
        let e = 2 * k + 1;
        if (e >= heap.length) break;
        if (e + 1 < heap.length && heap[e + 1][0] < heap[e][0]) e++;
        if (heap[e][0] >= last[0]) break;
        heap[k] = heap[e];
        k = e;
      }
      heap[k] = last;
      return first;
    };
  // Walks outward from a place. Answers where it met roads, nearest first, and whether it came upon `goal`.
  function spread(x, z, goal = -1) {
    turn++;
    heap.length = 0;
    const start = cellAt(x, z),
      met = [];
    let least = Infinity,
      looked = 0,
      reached = false;
    cost[start] = 0;
    from[start] = -1;
    seen[start] = turn;
    push(0, start);
    while (heap.length && looked++ < FAR) {
      const [so, i] = pop();
      if (done[i] === turn) continue;
      done[i] = turn;
      if (so > least + 420) break;
      if (i === goal) {
        reached = true;
        if (least > so) least = so;
      }
      if (road[i] >= 0) {
        met.push([i, so]);
        least = min(least, so);
      }
      const h = high[i] / 50;
      for (const [a, b] of around) {
        const j = i + b * N + a;
        // Whoever stands in the water already may come out of it.
        if (done[j] === turn || (shut[j] && !shut[i]) || (a && b && (shut[i + a] || shut[i + b * N]) && !shut[i]))
          continue;
        const long = a && b ? 45.25 : 32,
          e = abs(high[j] / 50 - h) / long,
          c = so + long * WILD * (1 + 5 * e + (e > STEEP ? 30 * (e - STEEP) : 0)) + (ford[j] && !ford[i] ? FORD : 0);
        if (seen[j] === turn && cost[j] <= c) continue;
        seen[j] = turn;
        cost[j] = c;
        from[j] = i;
        push(c, j);
      }
    }
    return { met, reached };
  }
  // The squares walked from the start of the last search to one of them, as places.
  function trail(i) {
    const out = [];
    for (; i >= 0; i = from[i]) out.push(middle(i));
    return out.reverse();
  }
  // Whether one can go straight from one place to another: dry, gentle, and through no river.
  function free(ax, az, bx, bz) {
    const long = hypot(bx - ax, bz - az),
      steps = max(1, Math.ceil(long / 14));
    let h = high[cellAt(ax, az)];
    for (let k = 1; k <= steps; k++) {
      const i = cellAt(ax + ((bx - ax) * k) / steps, az + ((bz - az) * k) / steps);
      if (shut[i] || ford[i] || abs(high[i] - h) / 50 > 0.42 * 32) return false;
      h = high[i];
    }
    return true;
  }
  // A walk from square to square, drawn tight like a string, and its corners rounded.
  function tight(points) {
    const out = [points[0]];
    for (let k = 0; k < points.length - 1; ) {
      let to = k + 1;
      while (to + 1 < points.length && to - k < 24 && free(...points[k], ...points[to + 1])) to++;
      out.push(points[to]);
      k = to;
    }
    return round(round(out));
  }
  const round = (line) =>
    line.length < 3
      ? line
      : line.flatMap((q, k) => {
          const a = line[k - 1],
            b = line[k + 1],
            by = (o) => [q[0] * 0.75 + o[0] * 0.25, q[1] * 0.75 + o[1] * 0.25];
          return a && b ? [by(a), by(b)] : [q];
        });

  // ——— From one place to another ———
  // Every way onto the net from a place: { line, k, cost, walk }. `walk` is what leads there.
  function doors(x, z, goal) {
    const { met, reached } = spread(x, z, goal),
      best = new Map();
    for (const [i, so] of met) {
      const line = lines[floor(road[i] / 4096)],
        at = road[i] % 4096;
      // The point of this road that lies nearest to where one comes from.
      const [px, pz] = from[i] >= 0 && so > 60 ? middle(from[i]) : [x, z];
      let k = at,
        d = Infinity;
      for (let e = max(0, at - 9); e <= min(line.points.length - 1, at + 9); e++) {
        const f = hypot(line.points[e][0] - px, line.points[e][1] - pz);
        if (f < d) [d, k] = [f, e];
      }
      const all = (so > 60 ? cost[from[i]] : 0) + d * WILD,
        old = best.get(line);
      if (!old || all < old[0].cost) best.set(line, [{ line, k, cost: all, i: so > 60 ? from[i] : -1 }, ...(old ?? [])]);
      else if (abs(line.along[k] - line.along[old[0].k]) > 90) old.push({ line, k, cost: all, i: so > 60 ? from[i] : -1 });
    }
    const list = [...best.values()].flat().sort((a, b) => a.cost - b.cost).slice(0, 14);
    for (const d of list) d.walk = d.i >= 0 ? trail(d.i) : [];
    return { list, straight: reached ? { cost: cost[goal], walk: trail(goal) } : null };
  }
  const reachOf = new Float64Array(knots.length),
    over = new Array(knots.length),
    shutKnot = new Uint8Array(knots.length);
  // { points, long }: every bend of the way, and its metres. Never null: where nothing leads, it is the straight line.
  function find(a, b) {
    const direct = { points: [[a.x, a.z], [b.x, b.z]], long: hypot(a.x - b.x, a.z - b.z) };
    if (direct.long < 24) return direct;
    const out = doors(a.x, a.z, cellAt(b.x, b.z)),
      home = doors(b.x, b.z, -1);
    let best = { cost: Infinity };
    if (out.straight) best = { cost: out.straight.cost, walk: out.straight.walk };
    // Both on the same road.
    for (const d of out.list)
      for (const e of home.list)
        if (d.line === e.line) {
          const c = d.cost + e.cost + abs(d.line.along[d.k] - d.line.along[e.k]);
          if (c < best.cost) best = { cost: c, d, e, over: [] };
        }
    reachOf.fill(Infinity);
    shutKnot.fill(0);
    const touch = (k, c, by) => {
      if (c >= reachOf[k]) return;
      reachOf[k] = c;
      over[k] = by;
    };
    for (const d of out.list) {
      touch(d.line.a, d.cost + d.line.along[d.k], { d });
      touch(d.line.b, d.cost + d.line.long - d.line.along[d.k], { d });
    }
    for (;;) {
      let k = -1;
      for (let i = 0; i < knots.length; i++) if (!shutKnot[i] && (k < 0 || reachOf[i] < reachOf[k])) k = i;
      if (k < 0 || reachOf[k] >= best.cost) break;
      shutKnot[k] = 1;
      for (const line of knots[k].lines) {
        const to = line.a === k ? line.b : line.a;
        touch(to, reachOf[k] + line.long, { line, k });
        for (const e of home.list)
          if (e.line === line) {
            const c = reachOf[k] + e.cost + (line.a === k ? line.along[e.k] : line.long - line.along[e.k]);
            if (c < best.cost) best = { cost: c, e, k };
          }
      }
    }
    if (best.cost === Infinity) return direct;
    return finished(a, b, best);
  }
  const part = (line, i, j) =>
    i <= j ? line.points.slice(i, j + 1) : line.points.slice(j, i + 1).reverse();
  function finished(a, b, best) {
    let points;
    if (best.walk) points = tight([[a.x, a.z], ...best.walk.slice(1, -1), [b.x, b.z]]);
    else {
      const { e } = best,
        onRoad = [];
      let { d } = best;
      if (d) onRoad.push(part(d.line, d.k, e.k));
      else {
        // Back from the last knot to the first.
        let k = best.k;
        onRoad.push(part(e.line, e.line.a === k ? 0 : e.line.points.length - 1, e.k));
        for (; over[k].line; k = over[k].k) {
          const { line, k: before } = over[k];
          onRoad.unshift(line.a === before ? line.points : [...line.points].reverse());
        }
        d = over[k].d;
        onRoad.unshift(part(d.line, d.k, d.line.a === k ? 0 : d.line.points.length - 1));
      }
      const road = onRoad.flat(),
        first = tight([[a.x, a.z], ...d.walk.slice(1), road[0]]),
        last = tight([[b.x, b.z], ...e.walk.slice(1), road.at(-1)]).reverse();
      points = [...first.slice(0, -1), ...road, ...last.slice(1)];
    }
    // No two points on the same spot.
    points = points.filter((q, k) => !k || k === points.length - 1 || hypot(q[0] - points[k - 1][0], q[1] - points[k - 1][1]) > 1);
    let long = 0;
    for (let k = 1; k < points.length; k++)
      long += hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]);
    return { points, long };
  }
  return { find, lines, knots, shut: (x, z) => !!shut[cellAt(x, z)] };
}
