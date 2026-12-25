// Water: rivers as smooth curves through the cells that carry much rain, lakes set into slow valleys, and the
// meadows beside them. Along a river the level only ever falls.
import { SALT } from './salts.js';
import { ORIGIN, REACH, SEA, outside } from './stamp.js';
import { N, ALL, CELL, middle } from './grid.js';
import { BIG } from './regions.js';
import {
  floor, sqrt, abs, min, max, clamp, mix, smooth, chance, saltOf, noise, layers, cosTurn, around, paces,
  sorted,
  SQUARE, WIDE,
} from './numbers.js';

const STEP = around(N);
// numbers of one piece of river: x, z, level, half width, and the same at its other end
export const PIECE = 8;
export const MARGIN = 26; // metres beside a river that its banks may shape

const broadness = (area) => clamp(0.165 * sqrt(area), 1.7, 16);

// Beside the heart the ground is led over into its edge, and nobody knows here how high that lies. So a river
// flows low there and cuts into the ground, for it must never stand above it. What comes after flows lower
// still.
export function lowered({ sea, h, to, area, heart, order, many }) {
  for (let q = many - 1; q >= 0; q--) {
    const i = order[q];
    if (sea[i] || heart[i] || area[i] < BIG) continue;
    const d = outside(...middle(i));
    if (d < REACH) h[i] = min(h[i], mix(0.9, h[i], smooth(40, REACH, d)));
    if (!sea[to[i]]) h[to[i]] = min(h[to[i]], max(0.3, h[i] - 0.012));
  }
}

/* Lakes */

// How far a place lies outside a lake, in metres and below zero within it. An oval with a wandering shore.
export function lakeGap(l, x, z) {
  const dx = x - l.x,
    dz = z - l.z,
    u = (dx * l.c + dz * l.s) / l.a,
    v = (dz * l.c - dx * l.s) / l.b,
    q = sqrt(u * u + v * v);
  if (q > 3) return 1e9;
  return (q * (1 + 0.42 * layers(x / l.a + l.id * 7.3, z / l.a, l.salt, 3)) - 1) * l.b;
}
// Slow stretches of river in wet country widen into lakes. The level is that of the outlet, so nothing runs
// uphill.
export function putLakes(map, air, root, most = 12) {
  const { sea, h, to, area, order, many } = map,
    salt = saltOf(root, SALT.lake),
    lake = (map.lake = new Uint8Array(ALL)),
    list = [],
    slow = [];
  for (let q = 0; q < many; q++) {
    const i = order[q];
    if (sea[i] || area[i] < BIG * 1.5 || area[i] > 9000 || h[i] < 2) continue;
    const [x, z] = middle(i);
    if (outside(x, z) < 420) continue;
    let j = i;
    for (let k = 0; k < 7 && !sea[j]; k++) j = to[j];
    if (sea[j]) continue;
    const drop = h[i] - h[j];
    if (drop > 2.6) continue;
    slow.push([air.wet[i] / 255 - drop * 0.25 + 0.7 * chance(i, 0, salt), i]);
  }
  slow.sort((p, q) => q[0] - p[0] || p[1] - q[1]);
  for (const [, i] of slow) {
    if (list.length >= most) break;
    const [x, z] = middle(i);
    if (list.some((l) => (l.x - x) * (l.x - x) + (l.z - z) * (l.z - z) < 1500 * 1500)) continue;
    const id = list.length + 1,
      j = to[to[to[i]]],
      [tx, tz] = middle(j),
      long = sqrt((tx - x) * (tx - x) + (tz - z) * (tz - z)) + 1e-6,
      b = 62 + 80 * chance(i, 1, salt),
      l = { id, x, z, c: (tx - x) / long, s: (tz - z) / long, b, a: b * (1.25 + 0.6 * chance(i, 2, salt)),
        salt };
    if (floodable(map, l, i)) list.push(l);
  }
  return list;
}
function floodable(map, l, from) {
  const { sea, h, to, area, lake } = map,
    reach = floor((l.a * 2.2) / CELL) + 2,
    inside = [],
    shore = [];
  for (let b = -reach; b <= reach; b++)
    for (let a = -reach; a <= reach; a++) {
      const i = from + b * N + a,
        gap = lakeGap(l, ...middle(i));
      if (sea[i] || lake[i]) {
        if (gap < 90) return false;
      } else if (gap < 6) inside.push(i);
      else if (gap < 76) shore.push(i);
    }
  // The outlet is the first cell outside on the way down from the middle.
  const within = new Set(inside);
  let out = from;
  while (within.has(out)) out = to[out];
  l.level = h[out] + 0.02;
  // Too deep a cut into a hill, or water that would drown another valley: no lake here.
  for (const i of inside) if (h[i] > l.level + 11) return false;
  for (const i of shore) {
    if (h[i] >= l.level + 0.6 || i === out) continue;
    let down = out;
    for (let k = 0; k < 8 && down !== i; k++) down = to[down];
    if (down !== i && (area[i] >= BIG || h[i] < l.level - 5)) return false;
  }
  for (const i of inside) {
    lake[i] = l.id;
    h[i] = l.level;
  }
  let down = new Set();
  for (let k = 0, i = out; k < 9; k++, i = to[i]) down.add(i);
  for (const i of shore) if (!down.has(i) && h[i] < l.level + 0.7) h[i] = l.level + 0.7;
  l.deep = 2.5 + l.b * 0.035;
  return true;
}

// Rivers leave broad meadows beside them where the country is gentle. `vale` keeps how many cells away the
// nearest water of a valley is, so that hills and terraces know where to end.
export function widen(map) {
  const { sea, h, to, area, lake, heart, order, many } = map,
    vale = (map.vale = new Uint8Array(ALL).fill(12)),
    from = new Int32Array(ALL).fill(-1),
    queue = new Int32Array(ALL);
  let tail = 0;
  for (let q = 0; q < many; q++) {
    const i = order[q];
    if (sea[i] || !(area[i] >= BIG || lake[i])) continue;
    vale[i] = 0;
    from[i] = i;
    queue[tail++] = i;
  }
  for (let q = 0; q < tail; q++) {
    const i = queue[q];
    if (vale[i] >= 7) continue;
    for (const e of [1, -1, N, -N]) {
      const j = i + e;
      if (sea[j] || from[j] >= 0) continue;
      vale[j] = vale[i] + 1;
      from[j] = from[i];
      queue[tail++] = j;
    }
  }
  for (let q = 0; q < tail; q++) {
    const i = queue[q],
      r = from[i];
    if (i === r || heart[i]) continue;
    const dx = (i % N) - (r % N),
      dz = floor(i / N) - floor(r / N),
      d = sqrt(dx * dx + dz * dz),
      up = h[i] - h[r],
      wide = 1 + broadness(area[r]) * 0.16;
    if (up <= 0.3) continue;
    // A steep valley keeps its walls, a gentle one gets a floor.
    const steep = smooth(0.12, 0.42, up / (d * CELL)),
      f = mix(smooth(wide * 0.6, wide * 2.4, d), 1, steep);
    h[i] = h[r] + mix(0.35 + 0.25 * d, up, f);
  }
  // Water still finds its way down everywhere.
  for (let q = 0; q < many; q++) {
    const i = order[q];
    if (to[i] === i || heart[i]) continue;
    const low = sea[to[i]] ? 0.4 : h[to[i]] + (lake[i] ? 0 : 0.012);
    if (h[i] < low) h[i] = low;
  }
}

/* Rivers */

// One bend for each river cell, from half way to the cell above to half way to the cell below. All bends that
// meet end in the same point, so arms join smoothly.
export function rivers(map, lakes, root) {
  const { sea, h, to, area, lake, order, many } = map,
    salt = saltOf(root, SALT.river),
    curl = saltOf(root, SALT.meander),
    cells = [],
    main = new Map(), // the strongest arm above a cell
    above = new Map();
  for (let i = 0; i < ALL; i++) {
    if (sea[i] || area[i] < BIG || to[i] === i) continue;
    cells.push(i);
    const j = to[i],
      m = main.get(j);
    if (m === undefined || area[i] > area[m]) main.set(j, i);
    if (above.has(j)) above.get(j).push(i);
    else above.set(j, [i]);
  }
  // The course wanders in its meadow, more where it is slow, and loses the corners of the grid.
  const at = new Map();
  const start = (i) => {
    const [x, z] = middle(i),
      slow = sea[i] ? 0 : 1 - smooth(0.4, 3, h[i] - (sea[to[i]] ? 0 : h[to[i]])),
      far = 7 + 11 * slow;
    return [
      x + far * noise(x / 118, z / 118, curl) + (chance(i, 1, salt) - 0.5) * 8,
      z + far * noise(x / 118, z / 118, curl + 1) + (chance(i, 2, salt) - 0.5) * 8,
    ];
  };
  for (const i of cells) {
    at.set(i, start(i));
    if (!at.has(to[i])) at.set(to[i], start(to[i]));
  }
  for (let round = 0; round < 3; round++) {
    const next = new Map();
    for (const i of cells) {
      const p = at.get(i),
        d = at.get(to[i]),
        u = main.has(i) ? at.get(main.get(i)) : p;
      next.set(i, [p[0] / 2 + (d[0] + u[0]) / 4, p[1] / 2 + (d[1] + u[1]) / 4]);
    }
    for (const [i, p] of next) at.set(i, p);
  }
  // Where the water is slow it swings from side to side, the wider the river the wider its loops.
  const along = new Float64Array(ALL),
    swung = new Map();
  for (let q = 0; q < many; q++) {
    const i = order[q];
    if (sea[i] || to[i] === i) continue;
    along[i] = along[to[i]] + 1;
    if (area[i] < BIG || lake[i] || lake[to[i]] || sea[to[i]]) continue;
    const [x, z] = at.get(i),
      d = at.get(to[i]),
      u = main.has(i) ? at.get(main.get(i)) : [x, z],
      dx = d[0] - u[0],
      dz = d[1] - u[1],
      wide = broadness(area[i]),
      slow = 1 - smooth(0.3, 2.2, h[i] - h[to[i]]),
      by =
        slow * min(26, 6 + 2.3 * wide) * smooth(70, 200, outside(x, z)) *
        cosTurn(along[i] / (5.5 + 0.3 * wide) + 0.35 * noise(x / 600, z / 600, curl + 2)) /
        (sqrt(dx * dx + dz * dz) + 1e-6);
    swung.set(i, [x - dz * by, z + dx * by]);
  }
  for (const [i, p] of swung) at.set(i, p);
  // From the springs down: a river that comes to a lake is as low as the lake from the last bend before it,
  // and nothing after it is higher.
  const level = Float64Array.from(h);
  for (let q = many - 1; q >= 0; q--) {
    const i = order[q];
    if (sea[i] || area[i] < BIG || to[i] === i) continue;
    const [x, z] = at.get(i),
      [X, Z] = at.get(to[i]);
    for (const l of lakes)
      if (level[i] > l.level && min(lakeGap(l, x, z), lakeGap(l, (x + X) / 2, (z + Z) / 2)) < 16)
        level[i] = l.level;
    level[to[i]] = min(level[to[i]], level[i]);
  }
  const node = (i) => {
    const [x, z] = at.get(i);
    return [x, z, (sea[i] ? 0 : floor(level[i] * 100 + 0.5) / 100) + SEA, sea[i] ? 15 : broadness(area[i])];
  };
  const half = (a, b) => a.map((v, k) => (v + b[k]) / 2),
    beyond = [],
    list = [];
  const bend = (a, b, c) => {
    let last = a;
    for (let k = 1; k <= 4; k++) {
      const t = k / 4,
        u = 1 - t,
        p = a.map((v, e) => u * u * v + 2 * u * t * b[e] + t * t * c[e]);
      list.push(...last, ...p);
      last = p;
    }
  };
  for (const i of cells) {
    if (lake[i] && lake[to[i]] && !(above.get(i) ?? []).some((j) => !lake[j])) continue;
    const here = node(i),
      end = sea[to[i]] ? node(to[i]) : half(here, node(to[i])), // a mouth stands open to the sea
      from = above.get(i);
    if (from) for (const j of from) bend(half(node(j), here), here, end);
    else bend(here, half(here, end), end);
    if (sea[to[i]]) beyond.push(...end, 2 * end[0] - here[0], 2 * end[1] - here[1], end[2], end[3]);
  }
  // `far` is for those who lay roads: there every river runs on for a while in the sea, or a road along the
  // shore would go round its end.
  const made = (all) => {
    const parts = Float32Array.from(all);
    return { parts, bins: bins(parts, PIECE, MARGIN, 3) };
  };
  return { ...made(list), far: made([...list, ...beyond]) };
}
// Pieces of a line sorted into squares. `w` is where the half width of an end stands in the piece.
export function bins(parts, size, margin, w) {
  return sorted(parts.length / size, (i) => {
    const o = i * size,
      e = o + size / 2,
      m = margin + (w ? max(parts[o + w], parts[e + w]) : 0),
      x = parts[o] - ORIGIN[0],
      z = parts[o + 1] - ORIGIN[1],
      X = parts[e] - ORIGIN[0],
      Z = parts[e + 1] - ORIGIN[1];
    return [min(x, X) - m, min(z, Z) - m, max(x, X) + m, max(z, Z) + m];
  });
}
export const squareAt = (x, z) =>
  clamp(floor((z - ORIGIN[1]) / SQUARE), 0, WIDE - 1) * WIDE
    + clamp(floor((x - ORIGIN[0]) / SQUARE), 0, WIDE - 1);

// The piece of a line nearest to a place, measured from its edge. `near` holds the answer: metres to the edge
// (below zero within), level, half width, the nearest point of the middle line, the number of the piece and
// how far along it. Within a bend two pieces are equally near and may lie at different heights, so the level
// goes over from one to the other within SOFT metres. Without that a climbing road would have a step across
// every bend.
export const near = { gap: 0, level: 0, wide: 0, x: 0, z: 0, id: 0, t: 0 };
const SOFT = 3,
  away = new Float64Array(256),
  tops = new Float64Array(256);
export function nearest(line, x, z) {
  const { parts, bins } = line,
    k = squareAt(x, z),
    { first, list } = bins,
    end = first[k + 1];
  let best = 1e9,
    bt = 0,
    bi = -1,
    n = 0;
  for (let q = first[k]; q < end; q++) {
    const o = list[q] * PIECE,
      px = parts[o],
      pz = parts[o + 1],
      ex = parts[o + 4] - px,
      ez = parts[o + 5] - pz,
      ax = x - px,
      az = z - pz;
    let t = (ax * ex + az * ez) / (ex * ex + ez * ez + 1e-9);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = ax - ex * t,
      qz = az - ez * t,
      w = parts[o + 3] + (parts[o + 7] - parts[o + 3]) * t,
      dd = qx * qx + qz * qz,
      reach = best + SOFT + w;
    if (reach <= 0 || dd >= reach * reach) continue;
    const d = sqrt(dd) - w;
    away[n & 255] = d;
    tops[n++ & 255] = parts[o + 2] + (parts[o + 6] - parts[o + 2]) * t;
    if (d < best) {
      best = d;
      bt = t;
      bi = o;
    }
  }
  if (bi < 0) return false;
  let sum = 0,
    all = 0;
  for (let q = min(n, 256) - 1; q >= 0; q--) {
    const s = 1 - (away[q] - best) / SOFT;
    if (s <= 0) continue;
    sum += s * s * tops[q];
    all += s * s;
  }
  near.gap = best;
  near.t = bt;
  near.id = bi / PIECE;
  near.x = parts[bi] + (parts[bi + 4] - parts[bi]) * bt;
  near.z = parts[bi + 1] + (parts[bi + 5] - parts[bi + 1]) * bt;
  near.level = sum / all;
  near.wide = parts[bi + 3] + (parts[bi + 7] - parts[bi + 3]) * bt;
  return true;
}

export function lakeBins(list) {
  return sorted(list.length, (i) => {
    const { x, z, a } = list[i],
      r = a * 2 + MARGIN,
      X = x - ORIGIN[0],
      Z = z - ORIGIN[1];
    return [X - r, Z - r, X + r, Z + r];
  });
}

// Where hills, pillars and terraces may stand: not in the floor of a valley, not in the way of a road. One
// byte a cell.
export function roomOf(map, road) {
  const { sea, vale } = map,
    out = new Uint8Array(ALL),
    away = new Uint8Array(ALL).fill(9),
    queue = new Int32Array(ALL);
  let tail = 0;
  for (let i = 0; i < ALL; i++) {
    if (!road[i]) continue;
    away[i] = 0;
    queue[tail++] = i;
  }
  for (let q = 0; q < tail; q++) {
    const i = queue[q];
    if (away[i] >= 3) continue;
    for (const e of [1, -1, N, -N])
      if (away[i + e] > away[i] + 1) {
        away[i + e] = away[i] + 1;
        queue[tail++] = i + e;
      }
  }
  for (let i = 0; i < ALL; i++)
    if (!sea[i]) out[i] = 255 * smooth(0.6, 3.4, vale[i]) * mix(0.12, 1, smooth(0, 2.4, away[i]));
  return out;
}
