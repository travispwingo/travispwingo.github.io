// How the land got its shape: where the sea is, where the ground rises, and how water has cut it.
import { SALT } from './salts.js';
import { ORIGIN, outside, stampLand, calm, shoulder } from './stamp.js';
import { N, SIZE, middle } from './grid.js';
import {
  abs, floor, sqrt, min, max, clamp, mix, smooth, chance, saltOf, noise, layers, crests, cosTurn, Heap,
  around, paces,
} from './numbers.js';

// The great ranges: lines of peaks and passes laid round the heart, some along it like a wall, some running
// outward to the coast and parting one country from the next. The highest stands in the north.
export function ranges(root) {
  const salt = saltOf(root, SALT.range),
    draw = (k, n) => chance(k, n, salt),
    list = [];
  for (let k = 0; k < 7; k++) {
    const turn = (k + 0.5 * draw(k, 0)) / 7,
      way = [cosTurn(turn - 0.25), cosTurn(turn - 0.5)], // the first one lies due north
      south = max(0, way[1]),
      far = k ? 2300 + 2000 * draw(k, 1) + 700 * south : 2100 + 700 * draw(k, 1),
      wall = draw(k, 2) < 0.62,
      long = 2600 + 2600 * draw(k, 3),
      curl = (draw(k, 4) - 0.5) * 0.09,
      wide = 620 + 480 * draw(k, 5),
      high = k ? 0.8 + 0.7 * draw(k, 6) : 1.9;
    let head = turn + (wall || !k ? 0.25 : 0) + (draw(k, 7) - 0.5) * (wall ? 0.2 : 0.14);
    const line = [];
    let x = 180 + way[0] * far,
      z = -90 + way[1] * far;
    // Seven peaks, reckoned from the middle one outwards.
    for (let j = 0; j < 7; j++) line.push([0, 0, 0]);
    for (const step of [1, -1]) {
      let px = x,
        pz = z,
        h = head;
      for (let j = 3; j >= 0 && j < 7; j += step) {
        const top = [0.35, 0.75, 0.95, 1, 0.95, 0.75, 0.35][j] * (0.72 + 0.28 * draw(k, 20 + j));
        line[j] = [px, pz, top * high];
        px += cosTurn(h - 0.25) * (long / 6) * step;
        pz += cosTurn(h - 0.5) * (long / 6) * step;
        h += curl * step + (draw(k, 30 + j) - 0.5) * 0.05;
      }
    }
    // The box around it, so that most places need not look at its line at all.
    const [xs, zs] = [0, 1].map((k) => line.map((p) => p[k]));
    list.push({ line, wide, box: [min(...xs) - wide, min(...zs) - wide, max(...xs) + wide,
      max(...zs) + wide] });
  }
  return list;
}
// How strongly the ranges lift a place.
function lifted(list, x, z) {
  let most = 0;
  for (const { line, wide, box } of list) {
    if (x < box[0] || z < box[1] || x > box[2] || z > box[3]) continue;
    for (let j = 0; j < 6; j++) {
      const [ax, az, ah] = line[j],
        [bx, bz, bh] = line[j + 1],
        ex = bx - ax,
        ez = bz - az,
        t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1),
        px = x - ax - ex * t,
        pz = z - az - ez * t,
        d = sqrt(px * px + pz * pz) / wide;
      if (d >= 1) continue;
      // Between two peaks the crest sinks to a pass.
      const v = (1 - d) * (1 - d) * (1 + 0.9 * d) * mix(ah, bh, t) * (1 - 1.5 * t * (1 - t));
      if (v > most) most = v;
    }
  }
  return most;
}

// Where the sea is, how fast the ground rises, and a first height above the sea.
function shape(n, root, broad) {
  const all = n * n,
    sea = new Uint8Array(all),
    heart = new Uint8Array(all),
    rise = new Float32Array(all),
    dry = new Float32Array(all),
    h = new Float64Array(all),
    salt = (name) => saltOf(root, SALT[name]),
    [bx, bz, sh, ri, so, fl, hi] = ['bendX', 'bendZ', 'shape', 'ridge', 'sound', 'floor', 'hills'].map(salt),
    great = broad ? null : ranges(root);
  for (let i = 0; i < all; i++) {
    const [x, z] = middle(i, n);
    let land, up;
    if (broad) {
      // The finer map follows the broad one and only adds bays and points to its coast.
      const u = clamp((i % n) / 2 - 0.25, 0, n / 2 - 1.001),
        v = clamp(floor(i / n) / 2 - 0.25, 0, n / 2 - 1.001),
        a = floor(u),
        j = (floor(v) * n) / 2 + a,
        two = (g) => mix(mix(g[j], g[j + 1], u - a), mix(g[j + n / 2], g[j + n / 2 + 1], u - a),
          v - floor(v));
      land = two(broad.dry);
      if (land < 0.12 && land > -0.12 && outside(x, z) > 200)
        land += 0.045 * layers(x / 190, z / 190, sh + 200, 2);
      up = two(broad.rise);
    } else {
      const wx = x / 3072 + 0.7 * layers(x / 2560, z / 2560, bx, 2),
        wz = z / 3072 + 0.7 * layers(x / 2560, z / 2560, bz, 2),
        a = ((x - ORIGIN[0]) / SIZE) * 2 - 1,
        b = ((z - ORIGIN[1]) / SIZE) * 2 - 1,
        edge = sqrt(sqrt(a * a * a * a * a * a * a * a + b * b * b * b * b * b * b * b)),
        bend = 420 * noise(x / 1500, z / 1500, bx + 300),
        bend2 = 420 * noise(x / 1500, z / 1500, bz + 300);
      land = stampLand(x, z, 0.55 + layers(wx, wz, sh, 4) - 1.15 * edge * sqrt(sqrt(edge)), so);
      // The last few hundred metres of the map are always sea.
      const shore = (SIZE / 2) * (1 - max(abs(a), abs(b)));
      if (shore < 620) land = min(land, mix(-0.3, land, smooth(220, 620, shore)));
      const downs = 0.5 + 0.5 * layers(x / 1500, z / 1500, hi, 2),
        crag = crests(wx * 2.2, wz * 2.2, ri, 3),
        range = lifted(great, x + bend, z + bend2);
      up = (0.07 + 1.5 * downs * downs * (0.2 + crag) + range * (1 + 1.3 * crag)) * smooth(0, 0.16, land);
      up = shoulder(x, z) + calm(x, z) * up;
    }
    if (outside(x, z) < 40) heart[i] = 1;
    dry[i] = land;
    sea[i] = land < 0 ? 1 : 0;
    rise[i] = up;
    h[i] = sea[i] ? -20 * smooth(0, 0.4, -land) - 1 : max(0, land) * 8 + chance(i % n, floor(i / n), fl) * 2;
  }
  // The ways that water takes on even ground, a little uneven, so that they do not all run along the grid.
  const whim = new Float32Array(all * 8);
  for (let i = 0; i < all * 8; i++) whim[i] = 0.8 + 0.4 * chance(i, 3, fl);
  return { n, sea, heart, rise, dry, h, whim, to: new Int32Array(all), area: new Float64Array(all) };
}

// The land rises and water cuts it. Each round finds every cell a way down to the sea, gathers the rain along
// these ways, and lowers each cell towards the next one by how much water it carries.
export function erode(map, steps, cut, lift) {
  const { n, sea, heart, rise, h, to, area, whim } = map,
    all = n * n,
    grain = N / n,
    d = Int32Array.from(around(n)),
    pace = Float64Array.from(paces),
    far = new Float64Array(all),
    order = new Int32Array(all),
    heap = new Heap(all + 8),
    seen = new Uint8Array(all),
    // What does not change from round to round: the sea and the rim of the map, and which of its cells touch
    // land.
    still = new Uint8Array(all),
    coast = [];
  for (let i = 0; i < all; i++) {
    const x = i % n,
      rim = !x || x === n - 1 || i < n || i >= all - n;
    if (!sea[i] && !rim) continue;
    still[i] = 1;
    to[i] = i;
    if (rim) continue;
    for (let e = 0; e < 8; e++)
      if (!sea[i + d[e]]) {
        coast.push(i);
        break;
      }
  }
  // The sea counts as height 0 here, whatever its depth.
  const deep = Float64Array.from(h);
  for (let i = 0; i < all; i++) if (sea[i]) h[i] = 0;
  let m = 0;
  for (let step = 0; step < steps; step++) {
    heap.n = 0;
    m = 0;
    seen.set(still);
    for (const i of coast) heap.push(0, i);
    // From the coast upwards: hollows fill, and every cell gets a way to the sea.
    while (heap.n) {
      const c = heap.pop(),
        level = h[c];
      order[m++] = c;
      for (let e = 0; e < 8; e++) {
        const j = c + d[e];
        if (seen[j]) continue;
        seen[j] = 1;
        to[j] = c;
        far[j] = pace[e];
        if (h[j] <= level) h[j] = level + 1e-4;
        heap.push(h[j], j);
      }
    }
    // Then it takes the steepest way down.
    for (let q = 0; q < m; q++) {
      const i = order[q],
        here = h[i];
      area[i] = 1;
      if (to[i] === i) continue;
      let best = (here - h[to[i]]) / far[i],
        way = -1;
      for (let e = 0; e < 8; e++) {
        const fall = here - h[i + d[e]];
        if (fall <= 0) continue;
        const s = (fall / pace[e]) * whim[i * 8 + e];
        if (s > best) {
          best = s;
          way = e;
        }
      }
      if (way < 0) continue;
      to[i] = i + d[way];
      far[i] = pace[way];
    }
    for (let q = m - 1; q >= 0; q--) {
      const i = order[q];
      if (to[i] !== i) area[to[i]] += area[i];
    }
    // Solved from the mouth upwards, so that a step of any size is stable.
    if (cut)
      for (let q = 0; q < m; q++) {
        const i = order[q];
        if (to[i] === i) continue;
        const f = (cut * sqrt(area[i])) / far[i],
          foot = h[to[i]];
        // Rock stands no steeper than this; what is steeper falls.
        h[i] = heart[i] ? 400 : min((h[i] + rise[i] * lift + f * foot) / (1 + f), foot + 36 * grain * far[i]);
      }
  }
  for (let i = 0; i < all; i++) if (sea[i]) h[i] = deep[i];
  map.order = order;
  map.many = m;
  return map;
}

export function terrain(root) {
  const rough = erode(shape(N / 2, root), 20, 0.055, 7),
    map = shape(N, root, rough),
    q = N / 2,
    g = rough.h,
    salt = saltOf(root, SALT.floor);
  // The heart was held high so that no river runs through it. That must not leak into the finer cells beside
  // it.
  for (let i = 0; i < q * q; i++) if (rough.heart[i]) g[i] = 8;
  for (let i = 0; i < N * N; i++) {
    if (map.sea[i]) continue;
    const u = clamp((i % N) / 2 - 0.25, 0, q - 1.001),
      v = clamp(floor(i / N) / 2 - 0.25, 0, q - 1.001),
      a = floor(u),
      b = floor(v),
      j = b * q + a;
    const old = mix(mix(g[j], g[j + 1], u - a), mix(g[j + q], g[j + q + 1], u - a), v - b);
    map.h[i] = map.heart[i] ? 400 : max(old, 0.5) + chance(i % N, floor(i / N), salt + 1) * 0.5;
  }
  erode(map, 5, 0.055, 3.5);
  erode(map, 1, 0, 0);
  return map;
}
