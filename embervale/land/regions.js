// The lands of a continent: how it is parted, what the weather of each part is, what kind of country it
// becomes, and where its town stands. Borders come to lie on ridges and big rivers, because climbing and
// crossing cost more.
import { SALT } from './salts.js';
import { FIRST, GATES, firstLand } from './stamp.js';
import { BESIDE, KINDS, FIRST_KINDS, kindOf } from './kinds.js';
import { N, ALL, CELL, SIZE, middle } from './grid.js';
import { floor, sqrt, abs, min, max, clamp, mix, smooth, hash, chance, saltOf, layers, Heap, around,
  paces } from './numbers.js';

const STEP = around(N);
export const BIG = 170; // cells of rain that make a river
export const height = (map, i) => (map.sea[i] ? 0 : map.h[i]);

// Warm in the south, cold in the north and on the heights. The wind carries rain in from one side of the
// world and loses it where the land climbs. The third field is only strange.
export function climate(map, root) {
  const warm = new Uint8Array(ALL),
    wet = new Uint8Array(ALL),
    odd = new Uint8Array(ALL),
    rain = new Float32Array(ALL),
    [w, m, o] = [SALT.warm, SALT.wet, SALT.odd].map((s) => saltOf(root, s)),
    tilt = chance(0, 0, w) - 0.5,
    fromWest = chance(1, 0, saltOf(root, SALT.wind)) < 0.6;
  for (let y = 0; y < N; y++) {
    let air = 1,
      last = 0;
    for (let q = 0; q < N; q++) {
      const i = y * N + (fromWest ? q : N - 1 - q),
        h = height(map, i);
      if (map.sea[i]) air = min(1, air + 0.03);
      else {
        const fall = air * (0.0035 + 0.011 * max(0, h - last));
        rain[i] = fall;
        air = max(0.12, air - fall * 0.8 + 0.0022);
        rain[i] = 0.55 * air + 9 * fall;
      }
      last = h;
    }
  }
  const soft = blurred(rain, 5);
  for (let i = 0; i < ALL; i++) {
    const [x, z] = middle(i),
      u = (x - 180) / SIZE,
      v = (z + 90) / SIZE,
      h = height(map, i);
    warm[i] = 255 * clamp(0.5 + 0.95 * v + 0.5 * tilt * u + 0.2 * layers(x / 3300, z / 3300, w + 1, 2)
      - h * 0.0011, 0, 1);
    wet[i] = 255 * clamp(0.18 + soft[i] * 0.75 + 0.3 * layers(x / 2700, z / 2700, m, 2) - h * 0.0006, 0, 1);
    odd[i] = 255 * clamp(0.42 + 0.75 * layers(x / 2300, z / 2300, o, 2), 0, 1);
  }
  return { warm, wet, odd };
}
// Each cell becomes the mean of the square around it, `r` cells to every side.
export function blurred(from, r) {
  const mid = new Float32Array(ALL),
    out = new Float32Array(ALL);
  for (let y = 0; y < N; y++) {
    let sum = 0;
    for (let x = -r; x < N; x++) {
      sum += from[y * N + min(N - 1, x + r)] - (x - r - 1 >= -r ? from[y * N + max(0, x - r - 1)] : 0);
      if (x >= 0) mid[y * N + x] = sum / (2 * r + 1);
    }
  }
  for (let x = 0; x < N; x++) {
    let sum = 0;
    for (let y = -r; y < N; y++) {
      sum += mid[min(N - 1, y + r) * N + x] - (y - r - 1 >= -r ? mid[max(0, y - r - 1) * N + x] : 0);
      if (y >= 0) out[y * N + x] = sum / (2 * r + 1);
    }
  }
  return out;
}

export function regions(map, root) {
  const { sea, area, heart } = map,
    land = new Int32Array(ALL).fill(-1),
    queue = new Int32Array(ALL);
  // Only the largest piece of dry land is parted. What lies off its shore belongs to the nearest land.
  let main = -1,
    most = 0,
    pieces = 0;
  for (let i = 0; i < ALL; i++) {
    if (sea[i] || land[i] >= 0) continue;
    let tail = 0;
    queue[tail++] = i;
    land[i] = pieces;
    for (let q = 0; q < tail; q++)
      for (const e of [1, -1, N, -N]) {
        const j = queue[q] + e;
        if (sea[j] || land[j] >= 0) continue;
        land[j] = pieces;
        queue[tail++] = j;
      }
    if (tail > most) {
      most = tail;
      main = pieces;
    }
    pieces++;
  }
  const own = new Uint8Array(ALL).fill(255),
    cost = new Float64Array(ALL).fill(1e18),
    done = new Uint8Array(ALL),
    heap = new Heap(ALL * 9),
    grid = 8,
    first = saltOf(root, SALT.first),
    [rx, rz] = [saltOf(root, SALT.region), saltOf(root, SALT.regionZ)];
  let count = FIRST;
  for (let i = 0; i < ALL; i++) {
    if (land[i] !== main) continue;
    const [x, z] = middle(i),
      k = abs(x - 180) < 2600 && abs(z + 90) < 2600 ? firstLand(x, z, first) : -1;
    if (k < 0) continue;
    own[i] = k;
    cost[i] = 0;
    heap.push(0, i);
  }
  for (let b = 0; b < grid; b++)
    for (let a = 0; a < grid; a++) {
      const i =
        floor(((b + 0.2 + 0.6 * chance(a, b, rz)) * N) / grid) * N +
        floor(((a + 0.2 + 0.6 * chance(a, b, rx)) * N) / grid);
      if (land[i] !== main || own[i] !== 255) continue;
      cost[i] = 0;
      own[i] = count++;
      heap.push(0, i);
    }
  // Some ground is slow to spread over, so that no border runs straight.
  const whim = new Float32Array(ALL),
    odd = saltOf(root, SALT.edge);
  for (let i = 0; i < ALL; i++)
    if (!sea[i]) whim[i] = 1.25 + 1.5 * layers((i % N) / 19, floor(i / N) / 19, odd, 2);
  for (let i = 0; i < ALL; i++) whim[i] = max(0.3, whim[i]);
  while (heap.n) {
    const c = heap.pop();
    if (done[c]) continue;
    done[c] = 1;
    for (let e = 0; e < 8; e++) {
      const j = c + STEP[e];
      if (sea[j] || done[j] || land[j] !== main) continue;
      const q =
        cost[c] + paces[e] * (whim[j] + 0.3 * abs(map.h[j] - map.h[c]))
          + (area[j] > 900 && area[c] <= 900 ? 12 : 0);
      if (q < cost[j]) {
        cost[j] = q;
        own[j] = own[c];
        heap.push(q, j);
      }
    }
  }
  // A part too small to have a face of its own joins the neighbour it touches most.
  let now = measure(own, sea, count);
  for (;;) {
    let small = -1;
    for (let r = FIRST; r < count; r++)
      if (now.size[r] && now.touch[r].size && now.size[r] * CELL * CELL < 1e6
        && (small < 0 || now.size[r] < now.size[small]))
        small = r;
    if (small < 0) break;
    const [to] = [...now.touch[small]].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0];
    for (let i = 0; i < ALL; i++) if (own[i] === small) own[i] = to;
    now = measure(own, sea, count);
  }
  // Lands are numbered without gaps, the first four staying 0 to 3.
  const name = new Uint8Array(256).fill(255);
  let lands = 0;
  for (let r = 0; r < count; r++) if (now.size[r] || r < FIRST) name[r] = lands++;
  for (let i = 0; i < ALL; i++) own[i] = name[own[i]];
  now = measure(own, sea, lands);
  // Islands and the sea itself answer with the land that is nearest.
  let tail = 0;
  for (let i = 0; i < ALL; i++) if (own[i] !== 255) queue[tail++] = i;
  for (let q = 0; q < tail; q++)
    for (const e of [1, -1, N, -N]) {
      const j = queue[q] + e;
      if (j < 0 || j >= ALL || own[j] !== 255) continue;
      own[j] = own[queue[q]];
      queue[tail++] = j;
    }
  return {
    own,
    main: Uint8Array.from(land, (v) => (v === main ? 1 : 0)),
    list: now.size.map((size, id) => ({
      id,
      km2: (size * CELL * CELL) / 1e6,
      touch: [...now.touch[id]].sort((p, q) => p[0] - q[0]),
    })),
  };
}
// The size of each land and the length of each border, in cells.
function measure(own, sea, count) {
  const size = new Array(count).fill(0),
    touch = Array.from({ length: count }, () => new Map());
  for (let i = 0; i < ALL - N; i++) {
    const o = own[i];
    if (o === 255 || sea[i]) continue;
    size[o]++;
    for (const j of [i + 1, i + N]) {
      const p = own[j];
      if (p === 255 || p === o || sea[j]) continue;
      touch[o].set(p, (touch[o].get(p) ?? 0) + 1);
      touch[p].set(o, (touch[p].get(o) ?? 0) + 1);
    }
  }
  return { size, touch };
}

// The town of each land: flat ground beside water, not in it, not on a border. The hubs of the first lands
// lie within an easy walk of their gate.
export function towns(map, lands, root) {
  const { sea, area, heart, lake } = map,
    { own, main, list } = lands,
    salt = saltOf(root, SALT.town),
    score = list.map(() => -1),
    wetCell = (j) => sea[j] || area[j] > BIG || lake[j];
  for (const l of list) l.cell = -1;
  for (let y = 4; y < N - 4; y++)
    for (let x = 4; x < N - 4; x++) {
      const i = y * N + x,
        r = own[i];
      if (!main[i] || heart[i] || wetCell(i)) continue;
      if (r < FIRST) {
        const [px, pz] = middle(i),
          a = px - GATES[r].x,
          b = pz - GATES[r].z,
          d = a * a + b * b;
        if (d < 260 * 260 || d > 620 * 620) continue;
      }
      let low = 1e9,
        high = -1e9,
        wet = 0,
        edge = false;
      if (wetCell(i - 1) || wetCell(i + 1) || wetCell(i - N) || wetCell(i + N)) continue;
      if (wetCell(i - N - 1) || wetCell(i - N + 1) || wetCell(i + N - 1) || wetCell(i + N + 1)) continue;
      for (let b = -2; b <= 2; b++)
        for (let a = -2; a <= 2; a++) {
          const j = i + b * N + a,
            h = height(map, j);
          if (h < low) low = h;
          if (h > high) high = h;
          if (wetCell(j)) wet++;
          if (own[j] !== r) edge = true;
        }
      if (edge && r >= FIRST) continue;
      const s =
        (edge ? 0 : 0.3) +
        clamp(1 - (high - low) / 14, 0, 1) * 2 +
        (wet && wet < 9 ? 1 : 0) +
        0.5 * chance(x, y, salt) -
        (map.h[i] < 1.5 ? 0.6 : 0);
      if (s > score[r]) {
        score[r] = s;
        list[r].cell = i;
      }
    }
}

// What each land is like as a whole: its weather, how high it lies and how much coast it has.
export function character(map, lands, air) {
  const { own, main, list } = lands,
    sum = list.map(() => [0, 0, 0, 0, 0, 0]);
  for (let i = N; i < ALL - N; i++) {
    if (!main[i]) continue;
    const s = sum[own[i]];
    s[0] += air.warm[i];
    s[1] += air.wet[i];
    s[2] += map.h[i];
    s[3] += air.odd[i];
    if (map.sea[i + 1] || map.sea[i - 1] || map.sea[i + N] || map.sea[i - N]) s[4]++;
    s[5]++;
  }
  const raw = sum.map((s) => [s[0] / s[5] / 255, s[1] / s[5] / 255, s[2] / s[5], s[3] / s[5] / 255]),
    // Half of what counts is the rank among the lands of this world, so that every world has its warmest and
    // its wettest.
    rank = (k) => {
      const order = raw.map((_, i) => i).sort((p, q) => raw[p][k] - raw[q][k] || p - q),
        out = [];
      order.forEach((id, at) => (out[id] = at / (order.length - 1)));
      return out;
    },
    ranks = [0, 1, 2, 3].map(rank);
  list.forEach((l, i) => {
    l.air = [mix(raw[i][0], ranks[0][i], 0.5), mix(raw[i][1], ranks[1][i], 0.5), ranks[2][i], ranks[3][i]];
    l.high = raw[i][2];
    l.coast = (sum[i][4] * CELL) / 1000;
  });
}

// Kinds are dealt, not drawn blindly: what suits the weather, never the kind of a neighbour, none too often
// and none forgotten.
export function deal(list, root) {
  const salt = saltOf(root, SALT.deal),
    used = KINDS.map(() => 0),
    most = list.length / KINDS.length,
    coast = kindOf('gullmark');
  const give = (l, k) => {
    l.kind = k;
    used[k]++;
  };
  for (const l of list) l.kind = -1;
  FIRST_KINDS.forEach((k, i) => give(list[i], k));
  // Snow does not lie beside a desert, nor a fen beside dry rock, if it can be helped.
  const clash = (l, id) => {
    let most = 0;
    for (const [t] of l.touch) {
      const k = list[t].kind;
      if (k < 0) continue;
      const [a, b] = [KINDS[k].at, KINDS[id].at];
      most = max(most, abs(a[0] - b[0]) - 0.3, abs(a[1] - b[1]) - 0.42);
    }
    return most;
  };
  const order = list.slice(FIRST).sort((p, q) => hash(p.id, 0, salt) - hash(q.id, 0, salt) || p.id - q.id);
  for (const l of order) {
    const near = new Set(l.touch.map(([t]) => list[t].kind));
    let best = -1e9,
      take = 0;
    for (const { id, at } of KINDS) {
      const [t, m, e, s] = at.map((v, k) => (v - l.air[k]) * (v - l.air[k])),
        s1 =
          -6.5 * (1.5 * t + m + 0.8 * e + 0.6 * s) -
          (used[id] / most) * 0.6 -
          (used[id] ? 0 : -0.35) -
          (near.has(id) ? 90 : 0) -
          2.2 * clash(l, id) -
          (id === coast ? 1.4 * (1 - smooth(0.8, 3.2, l.coast)) - 0.5 : 0) +
          0.2 * chance(l.id, id, salt + 1);
      if (s1 > best) {
        best = s1;
        take = id;
      }
    }
    give(l, take);
  }
  // One landform for each land, and not the one a neighbour already shows, if there is a choice.
  const shape = (l) => {
    const { forms } = KINDS[l.kind],
      near = new Set(l.touch.map(([t]) => list[t].form));
    let best = -1;
    for (const [k, f] of forms.entries()) {
      const s = 1 - 0.25 * k - (near.has(f) ? 0.6 : 0) + 0.7 * chance(l.id, k, salt + 2);
      if (s > best) {
        best = s;
        l.form = f;
      }
    }
  };
  list.forEach(shape);
  // Behind the gates the kind may still be exchanged. That comes last: `dealt` stays what everything farther off
  // was chosen by, so that no other land becomes a different one.
  BESIDE.forEach((kinds, i) => {
    const l = list[i],
      near = new Set(l.touch.map(([t]) => list[t].kind)),
      free = kinds.filter((k) => !near.has(k) && clash(l, k) <= max(0.2, clash(l, l.kind))),
      pick = hash(i, 9, salt) % (free.length + 1);
    l.dealt = l.kind;
    if (!pick) return;
    l.kind = free[pick - 1];
    shape(l);
  });
}
