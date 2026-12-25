// Roads: which towns are joined, which way a road takes, where it bridges a river, and how it climbs. A road
// looks for the gentle way, joins roads that are already there, and crosses water squarely.
import { SALT } from './salts.js';
import { GATES, ORIGIN, SEA, FIRST, outside } from './stamp.js';
import { N, ALL, middle, cellAt } from './grid.js';
import { BIG } from './regions.js';
import { bins, lakeGap, near, nearest, PIECE } from './rivers.js';
import { floor, sqrt, abs, min, max, clamp, mix, smooth, Heap } from './numbers.js';

export const SHOULDER = 28; // metres beside a road that it may shape
export const STEEP = 0.14; // the climb of a road, where the land allows it

// Sixteen ways to step: straight, slanting, and the knight's moves between them. The one at 15 - k leads
// back.
const steps = [];
for (let b = -2; b <= 2; b++)
  for (let a = -2; a <= 2; a++)
    if ((a || b) && (a * b || abs(a + b) === 1) && !(a % 2 === 0 && b % 2 === 0))
      steps.push([a, b, sqrt(a * a + b * b)]);

// Which towns are joined: every pair of neighbours, shortest first, that joins two parts of the net or has no
// third town in between. The Long Shoulder parts the land of the west gate from those of the north.
function links(list) {
  const apart = (p, q) => {
    const x = (p.cell % N) - (q.cell % N),
      y = floor(p.cell / N) - floor(q.cell / N);
    return sqrt(x * x + y * y);
  };
  const out = [];
  for (const p of list)
    for (const [t] of p.touch) {
      const q = list[t];
      if (q.id <= p.id || p.cell < 0 || q.cell < 0 || (p.id === 0 && (q.id === 1 || q.id === 2))) continue;
      out.push([apart(p, q), p, q]);
    }
  out.sort((p, q) => p[0] - q[0] || p[1].id - q[1].id || p[2].id - q[2].id);
  const group = list.map((_, i) => i),
    root = (i) => {
      while (group[i] !== i) i = group[i];
      return i;
    };
  return out.filter(([e, p, q]) => {
    const joins = root(p.id) !== root(q.id);
    group[root(p.id)] = root(q.id);
    return joins || !list.some((k) => k !== p && k !== q && k.cell >= 0 && apart(p, k) < e * 0.92
      && apart(q, k) < e * 0.92);
  });
}

// Finds the way for every link and marks it in `road`. Answers a list of { a, b, cells }; a gate counts as -1
// - its number.
export function findRoads(map, lands) {
  const { h, sea, area, lake, heart } = map,
    road = new Uint8Array(ALL),
    laidOut = new Uint16Array(ALL), // which steps from a cell are road already, one bit each
    cost = new Float64Array(ALL),
    from = new Int32Array(ALL),
    by = new Uint8Array(ALL),
    seen = new Uint16Array(ALL),
    done = new Uint16Array(ALL),
    heap = new Heap(ALL * 4),
    // Ground beside water is soft, and dear to build on.
    soft = new Float32Array(ALL);
  let run = 0;
  for (let i = N * 2; i < ALL - N * 2; i++) {
    let wet = 0;
    for (const e of [1, -1, N, -N]) if (sea[i + e] || lake[i + e]) wet = 1;
    soft[i] = wet * 1.2 + (area[i] > BIG ? 7 + sqrt(area[i]) * 0.06 : 0);
  }
  // The sea lies all round, so that no step can leave the map.
  const off = Int32Array.from(steps, ([a, b]) => b * N + a),
    far = Float64Array.from(steps, ([, , l]) => l);
  const go = (start, end) => {
    const X = end % N,
      Y = floor(end / N);
    run++;
    heap.n = 0;
    cost[start] = 0;
    from[start] = -1;
    seen[start] = run;
    heap.push(0, start);
    let found = false;
    while (heap.n) {
      const c = heap.pop();
      found = c === end;
      if (found) break;
      if (done[c] === run) continue;
      done[c] = run;
      const net = laidOut[c],
        here = h[c],
        so = cost[c];
      for (let s = 0; s < 16; s++) {
        const j = c + off[s];
        if (sea[j] || lake[j] || heart[j] || done[j] === run) continue;
        // A gentle climb costs little. What a cart could not climb is taken only where there is no other way.
        const l = far[s],
          e = abs(h[j] - here) / (l * 32),
          hard = e > 0.24 ? 40 + 900 * (e - 0.24) : 0,
          w = so + l * (1 + 190 * e * e + hard) * ((net >> s) & 1 ? 0.4 : 1) + soft[j];
        if (seen[j] === run && w >= cost[j]) continue;
        seen[j] = run;
        cost[j] = w;
        from[j] = c;
        by[j] = s;
        const x = (j % N) - X,
          y = floor(j / N) - Y;
        heap.push(w + 0.75 * sqrt(x * x + y * y), j);
      }
    }
    if (!found) return null;
    const cells = [];
    for (let c = end; c >= 0; c = from[c]) {
      cells.push(c);
      road[c] = 1;
      if (c === start) continue;
      laidOut[from[c]] |= 1 << by[c];
      laidOut[c] |= 1 << (15 - by[c]);
    }
    return cells.reverse();
  };
  const ways = [];
  GATES.forEach((g, k) => {
    const l = lands.list[g.land];
    if (l.cell < 0) return;
    const cells = go(cellAt(g.x + g.way[0] * 58, g.z + g.way[1] * 58), l.cell);
    if (cells) ways.push({ a: -1 - k, b: l.id, cells });
  });
  for (const [, p, q] of links(lands.list)) {
    const cells = go(p.cell, q.cell);
    if (cells) ways.push({ a: p.id, b: q.id, cells });
  }
  return { road, ways };
}

// Turns the cells into curves. Where several ways share a stretch it is built once. `ground` answers the
// height of the land without its roads.
export function buildRoads(map, found, waters, ground) {
  const next = new Map(),
    join = (a, b, wide) => {
      for (const [p, q] of [[a, b], [b, a]]) {
        if (!next.has(p)) next.set(p, new Map());
        next.get(p).set(q, max(next.get(p).get(q) ?? 0, wide));
      }
    },
    fixed = new Map(),
    posts = new Set();
  for (const w of found.ways) {
    const wide = w.a < 0 && !GATES[-1 - w.a].main ? 1.7 : 2.6;
    for (let k = 1; k < w.cells.length; k++) join(w.cells[k - 1], w.cells[k], wide);
    if (w.a >= 0) fixed.set(w.cells[0], middle(w.cells[0]));
    else {
      const g = GATES[-1 - w.a];
      join(ALL + -1 - w.a, w.cells[0], wide);
      fixed.set(ALL + -1 - w.a, [g.x, g.z]);
      const post = [g.x + g.way[0] * 44, g.z + g.way[1] * 44];
      for (let round = 0; round < 5; round++) aside(waters, post, 9);
      fixed.set(w.cells[0], post);
      posts.add(w.cells[0]);
    }
    fixed.set(w.cells[w.cells.length - 1], middle(w.cells[w.cells.length - 1]));
  }
  // The corners of the grid are drawn out of the line.
  let at = new Map();
  for (const c of next.keys()) at.set(c, fixed.get(c) ?? middle(c));
  for (let round = 0; round < 4; round++) {
    const to = new Map();
    for (const [c, p] of at) {
      const list = [...next.get(c).keys()];
      let x = 0,
        z = 0;
      for (const q of list) {
        x += at.get(q)[0];
        z += at.get(q)[1];
      }
      to.set(c, fixed.has(c) ? p : [mix(p[0], x / list.length, 0.55), mix(p[1], z / list.length, 0.55)]);
    }
    at = to;
  }
  for (const [c, p] of at) if (!fixed.has(c)) for (let round = 0; round < 5; round++) aside(waters, p, 7);
  // A road ends or forks at a knot. At the post before a gate it only bends.
  const knot = (c) => (fixed.has(c) && !posts.has(c)) || next.get(c).size !== 2,
    used = new Set(),
    lines = [];
  for (const c of next.keys()) {
    if (!knot(c)) continue;
    for (const [second, wide] of next.get(c)) {
      if (used.has(c * 1e6 + second)) continue;
      const cells = [c];
      let a = c,
        b = second;
      for (;;) {
        used.add(a * 1e6 + b);
        used.add(b * 1e6 + a);
        cells.push(b);
        if (knot(b)) break;
        const on = [...next.get(b).keys()].find((q) => q !== a);
        a = b;
        b = on;
      }
      lines.push({ cells, wide, points: curve(cells.map((q) => at.get(q)), waters) });
    }
  }
  return laid(crossroads(lines, at), at, waters, ground);
}

const span = (a, b) => sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]));
// Where the way from p to q meets the middle line of a river, or null.
function meeting(waters, p, q) {
  const { parts, bins: b } = waters,
    long = span(p, q);
  if (!long) return null;
  let best = null;
  for (let s = 0; s <= 1; s += 0.5) {
    const x = mix(p[0], q[0], s),
      z = mix(p[1], q[1], s),
      k = clamp(floor((z - ORIGIN[1]) / 60), 0, 204) * 205 + clamp(floor((x - ORIGIN[0]) / 60), 0, 204);
    for (let e = b.first[k]; e < b.first[k + 1]; e++) {
      const o = b.list[e] * PIECE,
        rx = parts[o + 4] - parts[o],
        rz = parts[o + 5] - parts[o + 1],
        ex = q[0] - p[0],
        ez = q[1] - p[1],
        det = ex * rz - ez * rx;
      if (abs(det) < 1e-9) continue;
      const ax = parts[o] - p[0],
        az = parts[o + 1] - p[1],
        t = (ax * rz - az * rx) / det,
        u = (ax * ez - az * ex) / det;
      if (t < 0 || t > 1 || u < 0 || u > 1 || (best && t >= best.t)) continue;
      const len = sqrt(rx * rx + rz * rz) + 1e-9,
        turn = det > 0 ? 1 : -1;
      best = {
        t,
        0: p[0] + ex * t,
        1: p[1] + ez * t,
        c: (rz / len) * turn, // straight over the river, in the way the road goes
        s: (-rx / len) * turn,
        wide: mix(parts[o + 3], parts[o + 7], u),
        level: mix(parts[o + 2], parts[o + 6], u),
      };
    }
  }
  return best;
}
// The fine points of one stretch: [x, z, bridge or null].
function curve(knots, waters) {
  // First the bridges: two fixed points straight across from one another, with nothing else close by.
  const line = [[...knots[0], null]];
  for (let k = 1; k < knots.length; k++) {
    let p = knots[k - 1];
    const q = knots[k];
    for (let tries = 0; tries < 3; tries++) {
      const m = meeting(waters, p, q);
      if (!m) break;
      const [on, off] = over(waters, m);
      while (line.length > 1 && !line[line.length - 1][2] && span(line[line.length - 1], on) < 16) line.pop();
      line.push(on, off);
      p = off;
    }
    const last = line[line.length - 1];
    if (last[2] && span(last, q) < 16 && k < knots.length - 1) continue;
    line.push([...q, null]);
  }
  // Then a bend through each point, straight over the bridges.
  const out = [line[0]],
    half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  for (let k = 1; k < line.length - 1; k++) {
    const [a, b, c] = [line[k - 1], line[k], line[k + 1]];
    if (b[2]) {
      out.push(b);
      continue;
    }
    const s = a[2] || k === 1 ? a : half(a, b),
      e = c[2] || k === line.length - 2 ? c : half(b, c),
      parts = max(3, floor((span(s, b) + span(b, e)) / 9));
    for (let i = s === a ? 1 : 0; i < parts + (e === c ? 0 : 1); i++) {
      const t = i / parts,
        u = 1 - t;
      out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0],
        u * u * s[1] + 2 * u * t * b[1] + t * t * e[1], null]);
    }
  }
  out.push(line[line.length - 1]);
  // A road beside a river keeps a dry foot.
  for (let round = 0; round < 3; round++)
    for (let k = 1; k < out.length - 1; k++) if (!out[k][2]) aside(waters, out[k], 6);
  // Where a bend has slipped over the water after all, one more bridge.
  const last = [out[0]];
  for (let k = 1; k < out.length; k++) {
    const p = last[last.length - 1],
      q = out[k],
      m = p[2] && p[2] === q[2] ? null : meeting(waters, p, q);
    if (!m) {
      last.push(q);
      continue;
    }
    const [on, off] = over(waters, m);
    while (last.length > 1 && !last[last.length - 1][2] && span(last[last.length - 1], m) < span(on, m) + 6)
      last.pop();
    last.push(on, off);
    while (k < out.length - 1 && !out[k][2] && span(out[k], m) < span(off, m) + 6) k++;
    last.push(out[k]);
  }
  // And where the straight between two points still cuts a bank, a point more.
  for (let k = 1; k < last.length; k++) {
    const p = last[k - 1],
      q = last[k];
    if ((p[2] && p[2] === q[2]) || span(p, q) < 5) continue;
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, null];
    if (!nearest(waters, mid[0], mid[1]) || near.gap > 4) continue;
    for (let round = 0; round < 3; round++) aside(waters, mid, 5);
    last.splice(k++, 0, mid);
  }
  // Points that fell upon one another would make steps.
  const clean = [last[0]];
  for (let k = 1; k < last.length - 1; k++)
    if (last[k][2] || (span(last[k], clean[clean.length - 1]) > 2.5 && span(last[k], last[k + 1]) > 2.5))
      clean.push(last[k]);
  clean.push(last[last.length - 1]);
  return carried(clean, waters);
}
// Whether the way from p to q gets wet. Far from any water it takes long strides.
function wet(waters, p, q) {
  const long = span(p, q);
  for (let d = 0, last = false; !last; ) {
    last = d >= long;
    const t = last ? 1 : d / long,
      x = mix(p[0], q[0], t),
      z = mix(p[1], q[1], t);
    let gap = nearest(waters, x, z) ? near.gap : 24;
    for (const l of waters.lakes) gap = min(gap, lakeGap(l, x, z));
    if (gap < 0.6) return true;
    d += clamp(gap * 0.7, 2, 16);
  }
  return false;
}
// What still lies in the water goes over it: a stretch with wet feet becomes a bridge, together with the
// bridges it touches, and two bridges with no room between them become one.
function carried(line, waters) {
  const one = (p, q) => p[2] && p[2] === q[2],
    bad = (p, q) => (p[2] && q[2] && span(p, q) < 5) || wet(waters, p, q);
  for (let k = 1; k < line.length; k++) {
    if (one(line[k - 1], line[k]) || !bad(line[k - 1], line[k])) continue;
    let from = k - 1,
      to = k;
    const joined = (i) => i > 0 && i < line.length
      && (one(line[i - 1], line[i]) || bad(line[i - 1], line[i]));
    while (joined(from)) from--;
    while (joined(to + 1)) to++;
    const [p, q] = [line[from], line[to]],
      long = span(p, q);
    if (long < 3) continue;
    if (long > 78) {
      // No bridge is that long, but often only one end of a long stretch lies in the water. The longest piece
      // is cut in two and looked at again.
      let at = 0,
        most = 12;
      for (let i = from + 1; i <= to; i++) {
        const piece = one(line[i - 1], line[i]) ? 0 : span(line[i - 1], line[i]);
        if (piece > most) [at, most] = [i, piece];
      }
      if (!at) continue;
      const [a, b] = [line[at - 1], line[at]];
      line.splice(at, 0, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, null]);
      k = from;
      continue;
    }
    let level = SEA;
    for (let i = from; i <= to; i++)
      level = max(level, line[i][2] ? line[i][2].level : nearest(waters, line[i][0], line[i][1]) ? near.level
        : SEA);
    const b = wet(waters, p, q)
      ? { x: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, c: (q[0] - p[0]) / long, s: (q[1] - p[1]) / long, long,
        level }
      : null;
    if (b) brim(waters, b);
    line.splice(from, to - from + 1, [p[0], p[1], b], [q[0], q[1], b]);
    k = from + 1;
  }
  return line;
}
// A brook that falls steeply can lie a metre higher under one end of a bridge than where the way meets it. No
// bridge has less air below it than a duck needs.
function brim(waters, b) {
  for (let d = -b.long / 2; d <= b.long / 2; d += 1.5)
    if (nearest(waters, b.x + b.c * d, b.z + b.s * d) && near.gap < 0.3)
      b.level = max(b.level, near.level - 0.9);
}
// The two ends of a bridge that crosses a river squarely where a way meets it. Each end goes on until it
// stands on dry ground, for a river may bend there or take in another.
function over(waters, m) {
  const end = (way) => {
      let best = m.wide + 5,
        dry = -1e9;
      for (let k = 0, d = best; k < 10; k++, d += 2.5) {
        if (!nearest(waters, m[0] + m.c * d * way, m[1] + m.s * d * way) || near.gap >= 3.5) return d;
        if (near.gap <= dry + 0.5) continue;
        dry = near.gap;
        best = d;
      }
      return best;
    },
    back = end(-1),
    on = end(1),
    mid = (on - back) / 2,
    b = { x: m[0] + m.c * mid, z: m[1] + m.s * mid, c: m.c, s: m.s, long: on + back, level: m.level };
  brim(waters, b);
  return [[m[0] - m.c * back, m[1] - m.s * back, b], [m[0] + m.c * on, m[1] + m.s * on, b]];
}
// Moves a point away from a river or a lake that is nearer than `least` metres.
function aside(waters, p, least) {
  if (nearest(waters, p[0], p[1]) && near.gap < least) {
    const dx = p[0] - near.x,
      dz = p[1] - near.z,
      d = sqrt(dx * dx + dz * dz) + 1e-6,
      by = (least - near.gap) * 0.8;
    p[0] += (dx / d) * by;
    p[1] += (dz / d) * by;
  }
  for (const l of waters.lakes) {
    const gap = lakeGap(l, p[0], p[1]);
    if (gap >= least) continue;
    const dx = lakeGap(l, p[0] + 2, p[1]) - lakeGap(l, p[0] - 2, p[1]),
      dz = lakeGap(l, p[0], p[1] + 2) - lakeGap(l, p[0], p[1] - 2),
      d = sqrt(dx * dx + dz * dz) + 1e-6,
      by = (least - gap) * 0.8;
    p[0] += (dx / d) * by;
    p[1] += (dz / d) * by;
  }
}

// Two roads that run over one another without a common corner of the grid get one, or they would cross at two
// heights. So does a road that runs over itself. Answers the lines, cut in two where they cross. `at` learns
// where the new knots lie.
const MADE = ALL * 2; // from here on the numbers of such knots
function crossroads(lines, at) {
  const squares = new Map(),
    cuts = lines.map(() => []),
    tip = (points, k, t) => (k === 1 && t < 0.001) || (k === points.length - 1 && t > 0.999);
  let made = 0;
  lines.forEach(({ points }, i) => {
    for (let k = 1; k < points.length; k++) {
      const p = points[k - 1],
        q = points[k],
        key = floor((p[0] + q[0]) / 120) * 4096 + floor((p[1] + q[1]) / 120);
      if (p[2] && p[2] === q[2]) continue;
      for (let e = 0; e < 9; e++)
        for (const [j, m] of squares.get(key + ((e % 3) - 1) * 4096 + floor(e / 3) - 1) ?? []) {
          if (j === i && m >= k - 1) continue; // a hairpin may cross itself, but not at its next step
          const u = lines[j].points[m - 1],
            v = lines[j].points[m],
            det = (q[0] - p[0]) * (v[1] - u[1]) - (q[1] - p[1]) * (v[0] - u[0]);
          if (abs(det) < 1e-9) continue;
          const t = ((u[0] - p[0]) * (v[1] - u[1]) - (u[1] - p[1]) * (v[0] - u[0])) / det,
            w = ((u[0] - p[0]) * (q[1] - p[1]) - (u[1] - p[1]) * (q[0] - p[0])) / det;
          if (t < 0 || t >= 1 || w < 0 || w >= 1) continue;
          // Where a line begins or ends it has its knot already.
          if (tip(points, k, t) || tip(lines[j].points, m, w)) continue;
          const c = MADE + made++;
          at.set(c, [mix(p[0], q[0], t), mix(p[1], q[1], t)]);
          cuts[i].push([k - 1 + t, c]);
          cuts[j].push([m - 1 + w, c]);
        }
      if (!squares.has(key)) squares.set(key, []);
      squares.get(key).push([i, k]);
    }
  });
  if (!made) return lines;
  return lines.flatMap((l, i) => {
    const out = [];
    let first = l.cells[0],
      from = 0,
      start = [];
    for (const [where, c] of [...cuts[i],
      [l.points.length, l.cells[l.cells.length - 1]]].sort((a, b) => a[0] - b[0])) {
      const end = where < l.points.length ? [[...at.get(c), null]] : [],
        till = min(l.points.length, floor(where) + 1),
        own = [l.points[0], l.points[l.points.length - 1]],
        clear = (p) => ![...start, ...end].some((q) => span(p, q) < 2.5),
        points = l.points.slice(from, till).filter((p) => p[2] || own.includes(p) || clear(p));
      out.push({ cells: [first, c], wide: l.wide, points: [...start, ...points, ...end] });
      first = c;
      from = till;
      start = end;
    }
    return out;
  });
}

// Roads that run side by side share one bed, and the ground goes over from one to the other within a few
// metres. So they may lie only a little apart in height, or whoever travels on one of them stumbles over the
// other. Every pair that is too far apart moves together, and the road before and behind it follows as gently
// as roads climb elsewhere.
const BESIDE = 10; // metres between the middles of two roads that still feel one another
function abreast(lines, free) {
  // One list of all heights. Lines that meet in a knot share its number there.
  const knot = new Map(),
    y = [],
    least = [],
    still = [],
    squares = new Map();
  for (const l of lines) {
    const n = l.points.length;
    l.id = l.points.map((_, k) => {
      const c = k === 0 ? l.cells[0] : k === n - 1 ? l.cells[l.cells.length - 1] : -1,
        id = knot.get(c) ?? y.length;
      if (c >= 0) knot.set(c, id);
      if (id === y.length) {
        y.push(l.y[k]);
        least.push(l.least[k]);
        still.push(c >= 0 && !free(c));
      } else least[id] = max(least[id], l.least[k]);
      return id;
    });
    for (let k = 1; k < n; k++) {
      const [p, q] = [l.points[k - 1], l.points[k]];
      for (let a = floor((min(p[0], q[0]) - BESIDE) / 60); a <= floor((max(p[0], q[0]) + BESIDE) / 60); a++)
        for (let b = floor((min(p[1], q[1]) - BESIDE) / 60); b <= floor((max(p[1], q[1]) + BESIDE) / 60); b++) {
          const key = a * 4096 + b;
          if (!squares.has(key)) squares.set(key, []);
          squares.get(key).push([l, k]);
        }
    }
  }
  // Which point lies beside which stretch: its number, both ends of the stretch, how far along, and how much
  // higher or lower it may be.
  const pairs = [];
  for (const l of lines)
    l.points.forEach(([x, z], k) => {
      for (const [m, e] of squares.get(floor(x / 60) * 4096 + floor(z / 60)) ?? []) {
        const [i, a, b] = [l.id[k], m.id[e - 1], m.id[e]];
        if (i === a || i === b) continue;
        if (l === m && min(abs(l.along[e] - l.along[k]), abs(l.along[e - 1] - l.along[k])) < 20) continue;
        const p = m.points[e - 1],
          dx = m.points[e][0] - p[0],
          dz = m.points[e][1] - p[1],
          t = clamp(((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz + 1e-9), 0, 1),
          apart = span([x, z], [p[0] + dx * t, p[1] + dz * t]);
        if (apart < BESIDE) pairs.push([i, a, b, t, 0.1 + 0.3 * apart]);
      }
    });
  for (let round = 0, worst = 1; round < 400 && worst > 0.02; round++) {
    worst = 0;
    for (const [i, a, b, t, most] of pairs) {
      const gap = y[i] - mix(y[a], y[b], t),
        off = abs(gap) - most;
      if (off <= 0) continue;
      worst = max(worst, off);
      const by = (off / (1 + t * t + (1 - t) * (1 - t))) * (gap > 0 ? 1 : -1);
      if (!still[i]) y[i] -= by;
      if (!still[a]) y[a] += by * (1 - t);
      if (!still[b]) y[b] += by * t;
    }
    if (!worst) break;
    // Along the road and back again, so that a long climb gives way as a whole.
    for (const l of lines)
      for (let n = l.id.length - 1, e = 1; e <= n * 2; e++) {
        const k = e <= n ? e : n * 2 + 1 - e,
          [a, b] = [l.id[k - 1], l.id[k]],
          gap = y[a] - y[b],
          off = abs(gap) - max(l.g * 1.02, 0.165) * (l.along[k] - l.along[k - 1]);
        if (off <= 0) continue;
        const by = (off / 2) * (gap > 0 ? 1 : -1);
        if (!still[a]) y[a] -= by;
        if (!still[b]) y[b] += by;
      }
    for (let i = 0; i < y.length; i++) if (!still[i]) y[i] = max(y[i], least[i]);
  }
  for (const l of lines) l.id.forEach((id, k) => (l.y[k] = y[id]));
}

// Gives every point its height: as the land goes, but nowhere steeper than need be, and high enough over
// water.
function laid(lines, at, waters, ground) {
  const knots = new Map(),
    level = (p) => {
      let sum = 0;
      for (const [a, b] of [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14]]) sum += ground(p[0] + a, p[1] + b);
      return max(nearest(waters, p[0], p[1]) && near.gap < 4 ? near.level + 1.5 : SEA + 1.5, sum / 5);
    };
  const ends = (l) => [l.cells[0], l.cells[l.cells.length - 1]];
  for (const l of lines) {
    for (const c of ends(l)) if (!knots.has(c)) knots.set(c, level(at.get(c)));
    // How far along each point is, and how high it has to lie at least.
    const n = l.points.length;
    l.along = new Float64Array(n);
    l.least = new Float64Array(n);
    l.points.forEach((p, k) => {
      if (k) l.along[k] = l.along[k - 1] + span(l.points[k - 1], p);
      const wet = nearest(waters, p[0], p[1]) && (p[2] || near.gap < 2);
      l.least[k] = wet ? near.level + (p[2] ? 1.7 : 1.5) : SEA + 1.4;
      if (p[2]) l.least[k] = max(l.least[k], p[2].level + 1.7);
    });
  }
  // Two forks close to one another lie at about the same height, and a fork before a bridge high enough to
  // reach it.
  const free = (c) => c < ALL || c >= MADE; // the gates of the heart lie where they lie
  const lift = (l) => {
    const [p, q] = ends(l),
      { along, least } = l,
      n = along.length;
    for (let k = 0; k < n; k++) {
      if (free(p)) knots.set(p, max(knots.get(p), least[k] - STEEP * along[k]));
      if (free(q)) knots.set(q, max(knots.get(q), least[k] - STEEP * (along[n - 1] - along[k])));
    }
  };
  for (let round = 0; round < 24; round++)
    for (const l of lines) {
      const [p, q] = ends(l),
        off = knots.get(p) - knots.get(q),
        most = l.along[l.along.length - 1] * STEEP * 0.9;
      if (abs(off) > most) {
        const by = ((abs(off) - most) / 2) * (off > 0 ? 1 : -1);
        if (free(p)) knots.set(p, knots.get(p) - by);
        if (free(q)) knots.set(q, knots.get(q) + by);
      }
      if (round % 6 === 5) lift(l);
    }
  for (const line of lines) {
    const p = line.points,
      n = p.length,
      { along: s, least } = line,
      want = Float64Array.from(p, (q, k) => max(ground(q[0], q[1]), least[k])),
      a = knots.get(line.cells[0]),
      b = knots.get(line.cells[line.cells.length - 1]),
      all = s[n - 1] + 1e-6;
    let g = max(STEEP, (abs(a - b) / all) * 1.15);
    for (let k = 1; k < n - 1; k++)
      g = max(g, (least[k] - a) / (s[k] + 1e-6), (least[k] - b) / (all - s[k] + 1e-6));
    const up = want.slice(),
      low = want.slice(),
      y = new Float64Array(n);
    up[0] = low[0] = least[0] = a;
    up[n - 1] = low[n - 1] = least[n - 1] = b;
    for (let k = 1; k < n; k++) {
      const d = g * (s[k] - s[k - 1]);
      up[k] = max(up[k], up[k - 1] - d);
      low[k] = min(low[k], low[k - 1] + d);
      least[k] = max(least[k], least[k - 1] - d);
    }
    for (let k = n - 2; k >= 0; k--) {
      const d = g * (s[k + 1] - s[k]);
      up[k] = max(up[k], up[k + 1] - d);
      low[k] = min(low[k], low[k + 1] + d);
      least[k] = max(least[k], least[k + 1] - d);
    }
    for (let k = 0; k < n; k++) y[k] = (up[k] + low[k]) / 2;
    for (let round = 0; round < 6; round++)
      for (let k = 1; k < n - 1; k++) {
        // Half way to the straight line between its neighbours, which are not equally far from it.
        const t = (s[k] - s[k - 1]) / (s[k + 1] - s[k - 1] + 1e-9);
        y[k] = (y[k] + mix(y[k - 1], y[k + 1], t)) / 2;
      }
    for (let k = 0; k < n; k++) {
      y[k] = clamp(y[k], max(a - g * s[k], b - g * (all - s[k])), min(a + g * s[k], b + g * (all - s[k])));
      y[k] = max(y[k], least[k]);
    }
    line.y = y;
    line.g = g;
  }
  abreast(lines, free);
  const parts = [],
    bridges = [];
  for (const line of lines) {
    const { points: p, y } = line,
      n = p.length;
    for (let k = 1; k < n; k++)
      parts.push(p[k - 1][0], p[k - 1][1], y[k - 1], line.wide, p[k][0], p[k][1], y[k], line.wide);
    for (let k = 1; k < n; k++) {
      const bridge = p[k][2];
      if (!bridge || bridge !== p[k - 1][2]) continue;
      bridges.push({
        x: bridge.x, z: bridge.z, c: bridge.c, s: bridge.s, long: bridge.long, wide: line.wide,
        from: y[k - 1], to: y[k], water: bridge.level,
      });
    }
  }
  const list = Float32Array.from(parts);
  return { parts: list, bins: bins(list, PIECE, SHOULDER, 3), bridges };
}
