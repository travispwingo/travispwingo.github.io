// Small things for small scenes: what somebody carried here, set down and left. All are drawn round their own
// foot and with few faces, but in big soft shapes, a hand wider than life, so that they still read from the
// road. A scene hands them a Yard that knows its land (`b.land`), and every colour is one of that land.
import { shade } from '../palette.js';
import {
  abs, bar, cos, crag, floor, glow, ground, hypot, knob, lump, max, min, mix, PI, plain, round, sin, smooth, sqrt,
  surface, tau,
} from './kit.js';

export const dye = (b, family, step = 1.8, seed = 0) => shade(b.land, family, step, seed);
const steady = { crop: [0.12, 0.13, 0.88, 0.87] };

// A pole that bends: a list of [x, y, z, radius].
export const pole = (b, path, color, o = {}) => b.sweep(path, color, { tile: surface.wood, sides: 6, ...o });
// A squared piece of wood or stone with worn corners is a box whose lid is a little smaller.
export const block = (b, color, x, y, z, w, h, d, o = {}) =>
  b.box(color, x, y, z, w, h, d, { tile: surface.wood, cell: 9, top: [w * 0.94, d * 0.94], ...o });
// A board from p to q lying flat, `wide` and `thick`.
export function plank(b, p, q, wide, thick, color, seed = 1) {
  const [dx, dy, dz] = [0, 1, 2].map((k) => q[k] - p[k]),
    l = hypot(dx, dz) || 1,
    [sx, sz] = [(-dz / l) * (wide / 2), (dx / l) * (wide / 2)],
    cut = (seed % 4) * 0.25,
    grain = { crop: [cut + 0.01, 0.02, cut + 0.24, 0.98] },
    spot = (v, side, down) => [p[0] + dx * v + sx * side, p[1] + dy * v - down * thick,
      p[2] + dz * v + sz * side];
  b.sheet((u, v) => spot(v, 2 * u - 1, 0), color, surface.wood, { ...grain, flip: false, tone: () => 1.06 });
  for (const s of [-1, 1]) b.sheet((u, v) => spot(v, s, u), color, surface.wood,
    { ...grain, flip: s < 0, tone: () => 0.66 });
  for (const s of [0, 1]) b.sheet((u, v) => spot(s, 2 * u - 1, 1 - v), color, surface.wood,
    { ...grain, flip: s === 1, tone: () => 0.8 });
}
// A slab with a rounded edge that stands on y = 0. `half(v)` is half its width at the height v, from 0 to 1.
export function tablet(b, half, high, deep, color,
    { tile = surface.rock, rows = 8, edge = 0.05, tone } = {}) {
  const z = deep / 2,
    way = [[-edge, z], [0, z - edge], [0, edge - z], [-edge, -z]];
  for (const s of [1, -1])
    b.sheet((u, v) => [(2 * u - 1) * s * max(0, half(v) - edge), high * v, z * s], color, tile,
      { sub: [1, rows], ...steady, tone });
  for (const s of [1, -1])
    b.sheet((u, v) => {
      const k = min(2, floor(u * 3)),
        t = u * 3 - k,
        w = max(0, half(v) + mix(way[k][0], way[k + 1][0], t));
      return [s * w, high * v, mix(way[k][1], way[k + 1][1], t)];
    }, color, tile, { sub: [3, rows], flip: s < 0, ...steady,
      tone: (u, v) => (u < 0.34 ? 1.2 : 0.82) * (tone ? tone(u, v) : 1) });
}
// A ring with a square section round the y axis: tyres, hoops, the rim of a well.
export function hoop(b, color, y, inner, outer, high,
    { tile = surface.wood, sides = 14, inside = true } = {}) {
  const paint = { across: max(2, round(sides / 5)), sub: [ceilOf(sides / max(2, round(sides / 5))), 1] },
    at = (u, r, h) => [r * sin(u * tau), y + h, r * cos(u * tau)];
  b.sheet((u, v) => at(u, outer, mix(-high / 2, high / 2, v)), color, tile, { ...paint, tone: () => 0.86 });
  b.sheet((u, v) => at(u, mix(outer, inner, v), high / 2), color, tile, { ...paint, tone: () => 1.12 });
  b.sheet((u, v) => at(u, mix(inner, outer, v), -high / 2), color, tile, { ...paint, tone: () => 0.8 });
  if (inside) b.sheet((u, v) => at(u, inner, mix(high / 2, -high / 2, v)), color, tile,
    { ...paint, tone: () => 0.6 });
}
const ceilOf = (v) => max(1, floor(v + 0.99));

// ——— On the ground ———
// Trodden earth, a bed of moss, a heap of sand: a low cushion whose rim dips below the turf in an uneven
// line.
export function patch(b, { r = 1, long = r, high = 0.1, family = 'dirt', step = 1.7, tile = surface.dirt,
    seed = 1, sides = 12 }) {
  const lap = (a) => 1 + 0.16 * sin(3 * a + seed) + 0.1 * sin(5 * a + seed * 2.3);
  b.sheet((u, v) => {
    const a = u * tau,
      k = (1 - v) * lap(a),
      [x, z] = [r * k * sin(a), long * k * cos(a)];
    return [x, ground(b, x, z) + high * smooth(v, 0, 0.5) - 0.07 * (1 - smooth(v, 0, 0.3)), z];
  }, dye(b, family, step, seed), tile, { across: 3, sub: [round(sides / 3), 2],
    tone: (u, v) => 0.86 + 0.2 * v });
}
// One blossom that looks along the direction [nx, ny, nz].
export function blossom(b, x, y, z, r, color, heart, [nx, ny, nz] = [0, 1, 0.25], petals = 5) {
  const l = hypot(nx, ny, nz),
    n = [nx / l, ny / l, nz / l],
    e = abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
    s = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]],
    q = hypot(...s),
    i = s.map((v) => v / q),
    j = [n[1] * i[2] - n[2] * i[1], n[2] * i[0] - n[0] * i[2], n[0] * i[1] - n[1] * i[0]],
    from = [x, y, z],
    at = (a, d, up) => [0, 1, 2].map((k) => from[k] + (i[k] * cos(a) + j[k] * sin(a)) * d + n[k] * up);
  for (let p = 0; p < petals; p++) {
    const a = (p / petals) * tau,
      half = (0.9 * PI) / petals;
    b.sheet((u, v) => {
      const t = (u + v) / 2;
      return at(a + (u - v) * half, r * sin(min(1, t * 1.06) * PI * 0.56), r * 0.5 * t * t);
    }, color, plain, { both: true, list: b.trimmings, tone: (u, v) => 0.72 + 0.3 * (u + v) });
  }
  b.part('gem', heart, ...at(0, 0, r * 0.12), r * 0.42, r * 0.34, r * 0.42, 0, 0, 0, plain);
}
// Flowers in clumps, as they grow: [x, z, height, family]. Broad leaves hide the foot, three to five blossoms
// stand at three heights, and all of a clump are of one kind.
export function flowers(b, { list, size = 0.13 }) {
  list.forEach(([x, z, h, family = 'accent'], n) => {
    const y = ground(b, x, z) - 0.04,
      many = 3 + (n % 3);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.26 + n * 1.9,
        [s, c] = [sin(a), cos(a)],
        long = h * (0.55 + 0.2 * (k % 2));
      b.sheet((u, v) => {
        const w = h * 0.17 * sin(PI * (0.12 + 0.88 * v)) * (2 * u - 1),
          out = 0.03 + long * v;
        return [x + s * out + c * w, y + long * 0.95 * sin(v * 2.2) * (1 - 0.18 * abs(2 * u - 1)),
          z + c * out - s * w];
      }, dye(b, 'moss', 1.3 + 0.4 * (k % 3), n + k), plain,
        { sub: [1, 3], both: true, list: b.trimmings, tone: (u, v) => 0.62 + 0.5 * v });
    }
    for (let k = 0; k < many; k++) {
      const a = k * 2.4 + n,
        lean = h * (0.1 + 0.32 * (k / many)),
        [s, c, tall] = [lean * sin(a), lean * cos(a), h * (1.12 - 0.32 * (k / many))];
      bar(b, [x + s * 0.2, y, z + c * 0.2], [x + s, y + tall, z + c], 0.024, dye(b, 'moss', 1.4, n), plain);
      blossom(b, x + s, y + tall, z + c, size * (1.1 - 0.4 * (k / many)), dye(b, family, 2.2, n + k),
        dye(b, 'gold', 2.4), [s * 4, 1, c * 4 + 0.5]);
    }
  });
}
// A bunch laid down or stood in a jar, tied with a ribbon. Dry ones lie beside fresh ones.
export function bouquet(b, { dry = false, count = 7, families = ['accent', 'petal', 'petal'],
    long = 0.62 } = {}) {
  const tie = 0.2;
  for (let k = 0; k < count; k++) {
    const a = (k / count) * tau * 2.6,
      out = 0.16 * sqrt((k + 0.6) / count),
      [s, c] = [out * sin(a), out * cos(a)],
      top = [s * 1.7, 0.13 + c * 0.9, long * (0.86 + 0.1 * cos(a * 2))];
    bar(b, [-s * 0.5, 0.05 - c * 0.2, -tie], [s * 1.7, 0.12 + c * 0.9, top[2]], 0.02,
      dye(b, dry ? 'straw' : 'moss', dry ? 0.6 : 1.5, k), plain);
    const family = dry ? 'bark' : families[k % families.length];
    blossom(b, ...top, dry ? 0.075 : 0.125, dye(b, family, dry ? 1.4 : 2.2 + 0.3 * (k % 2), k),
      dye(b, dry ? 'soot' : 'gold', 2.2), [s * 3, 0.8 + c * 2, 1]);
  }
  lump(b, dye(b, dry ? 'straw' : 'accent', 1.6), 0, 0.07, 0.02, 0.15, 0.13, 0.12, { sides: 6, rows: 3 });
}
// Toadstools in a ring or a row: [x, z, height].
export function toadstools(b, { list, family = 'fruit' }) {
  list.forEach(([x, z, h], n) => {
    const y = ground(b, x, z) - 0.04;
    b.at(x, y, z, n, () => {
      b.drum(dye(b, 'linen', 2.4), 0, 0, [[0, h * 0.2], [h * 0.66, h * 0.13]],
        { tile: plain, sides: 6, across: 2 });
      b.drum(dye(b, family, 1.7, n), 0, 0, [[h * 0.56, h * 0.5], [h * 0.8, h * 0.42], [h, h * 0.2],
          [h * 1.06, 0.001]], {
        tile: plain, sides: 9, across: 3, tone: (u, v) => 0.86 + 0.3 * v,
      });
      b.drum(dye(b, 'linen', 1.2), 0, 0, [[h * 0.6, h * 0.12], [h * 0.56, h * 0.5]],
        { tile: plain, sides: 9, across: 3 });
      for (let k = 0; k < 5; k++) {
        const a = k * 1.3 + n;
        lump(b, dye(b, 'linen', 2.6), h * 0.33 * sin(a), h * 0.84, h * 0.33 * cos(a), h * 0.14, h * 0.07,
          h * 0.14, { sides: 5, rows: 2 });
      }
    }, 1, 0.14 * sin(n * 3), 0.14 * cos(n * 2));
  });
}
// Rough stones: [x, z, size, height?]. They sit in the earth, never on it.
export function stones(b, { list, family = 'stone', step = 2, tile = surface.rock, moss = true }) {
  list.forEach(([x, z, w, h = w * 0.62], n) => {
    const y = ground(b, x, z);
    const [color, d] = [dye(b, family, step, n + 1), w * (0.8 + 0.12 * (n % 3))];
    if (w < 0.9) crag(b, color, x, y + h * 0.26, z, w * 1.1, h * 1.14, d * 1.1, { yaw: n * 1.9, seed: n * 2.7 + w * 9,
      tile, fine: w > 0.45 });
    else b.rock(x, y + h * 0.26, z, w, h, d, n * 1.9, color, false, tile);
    if (moss && w > 0.5) turf(b, x + w * 0.06, y + h * 0.62, z, w * 0.56, h * 0.36);
  });
}
// The cap of moss, or of snow where it snows, on everything that has stood here for long.
export const turf = (b, x, y, z, w, h, d = w) =>
  lump(b, dye(b, b.cold ? 'snow' : 'moss', 1.9), x, y, z, w, h, d, {
    tile: b.cold ? plain : surface.moss, sides: 8, rows: 4, tone: (u, v) => 0.7 + 0.5 * v,
  });
// Flat stones laid as a way: [x, z, radius]. `lift` raises them out of water.
export function flags(b, { list, lift = 0.05, deep = 0.3, family = 'stone', step = 2.2, level }) {
  list.forEach(([x, z, r], n) => {
    const y = (level ? 0 : ground(b, x, z)) + lift,
      wide = (a) => r * (1 + 0.1 * sin(3 * a + n * 2) + 0.07 * sin(5 * a + n));
    b.at(x, y, z, n * 1.3, () => {
      const at = (u, h, k) => [wide(u * tau) * k * sin(u * tau), h, wide(u * tau) * k * cos(u * tau)],
        o = { across: 3, sub: [3, 1] };
      b.sheet((u, v) => at(u, -0.05 + 0.05 * v, 1 - 0.1 * v), dye(b, family, step, n + 1), surface.rock,
        { ...o, tone: () => 1.15 });
      b.sheet((u, v) => at(u, 0, 0.9 * (1 - v)), dye(b, family, step, n + 1), surface.rock,
        { ...o, tone: () => 1.05 });
      b.sheet((u, v) => at(u, mix(-deep, -0.05, v), 1.06 - 0.06 * v), dye(b, family, step - 0.4, n + 1),
        surface.rock, { ...o, tone: () => 0.62 });
    }, 1, 0.05 * sin(n * 2), 0.05 * cos(n * 3));
  });
}

// ——— What burns and shines ———
// A lantern that hangs from its ring at y = 0. Lit, it is a lamp of the world.
export function lantern(b, { size = 1, lit = true } = {}) {
  b.at(0, 0, 0, 0.4, () => {
    const [iron, gold] = [dye(b, 'iron', 1.6), dye(b, 'gold', 2)],
      six = { sides: 6, across: 2, tile: plain };
    b.sweep([[0, 0, 0, 0.02], [0.07, -0.06, 0, 0.02], [0, -0.13, 0, 0.02], [-0.07, -0.06, 0, 0.02],
      [0, 0, 0, 0.02]], iron, { tile: plain });
    b.drum(iron, 0, 0, [[-0.4, 0.27], [-0.34, 0.27], [-0.2, 0.1], [-0.12, 0.001]],
      { ...six, tone: (u, v) => 1 + 0.3 * v });
    b.drum(gold, 0, 0, [[-0.44, 0.21], [-0.38, 0.29]], { ...six, tile: surface.gold });
    b.drum(dye(b, 'lamp', lit ? 2.6 : 0.6), 0, 0, [[-0.84, 0.13], [-0.4, 0.2]], {
      ...six, sub: [1, 2], tile: lit ? glow : plain, tone: (u, v) => 0.62 + 0.4 * sin(PI * v),
    });
    for (let k = 0; k < 6; k++) {
      const [s, c] = [sin((k * tau) / 6), cos((k * tau) / 6)];
      bar(b, [0.215 * s, -0.4, 0.215 * c], [0.145 * s, -0.84, 0.145 * c], 0.032, iron, plain);
    }
    b.drum(iron, 0, 0, [[-1, 0.001], [-0.9, 0.16], [-0.83, 0.18]], six);
    knob(b, gold, 0, -1.03, 0, 0.1);
    if (lit) b.light(0, -0.62, 0, dye(b, 'lamp', 1.6));
  }, size);
}
// Candles that have run down on a stone: [x, y, z, height].
export function candles(b, { list, lit = true }) {
  list.forEach(([x, y, z, h], n) => {
    b.drum(dye(b, 'linen', 2.4, n), x, z, [[y - 0.02, 0.1], [y + 0.03, 0.062], [y + h, 0.05],
      [y + h + 0.01, 0.001]], { tile: plain, sides: 6, across: 2 });
    if (lit) b.drum(dye(b, 'flame', 2.6), x, z,
      [[y + h + 0.02, 0.012], [y + h + 0.075, 0.036], [y + h + 0.2, 0.001]],
      { tile: glow, sides: 5, across: 1 });
  });
  if (lit) b.light(list[0][0], list[0][1] + list[0][3] + 0.3, list[0][2], dye(b, 'flame', 1.4));
}

// ——— What travellers carry ———
export function wheel(b, { r = 0.72, wide = 0.16, spokes = 8, family = 'wood', painted } = {}) {
  hoop(b, dye(b, family, 2), 0, r * 0.8, r * 0.98, wide);
  hoop(b, dye(b, 'iron', 1.6), 0, r * 0.98, r * 1.03, wide * 0.8, { tile: plain, inside: false });
  for (let k = 0; k < spokes; k++) {
    const a = (k / spokes) * tau;
    bar(b, [r * 0.12 * sin(a), 0, r * 0.12 * cos(a)], [r * 0.84 * sin(a), 0, r * 0.84 * cos(a)], r * 0.13,
      dye(b, painted ?? family, 2.2, k + 1));
  }
  b.drum(dye(b, family, 1.6), 0, 0, [[-wide, r * 0.13], [-wide * 0.5, r * 0.2], [wide * 0.5, r * 0.2],
    [wide, r * 0.13], [wide + 0.01, 0.001]], { tile: surface.wood, sides: 8, across: 2 });
  hoop(b, dye(b, 'gold', 2), wide * 0.72, r * 0.1, r * 0.19, wide * 0.3,
    { tile: surface.gold, sides: 8, inside: false });
}
export function cask(b, { size = 1, lying = false, open = false } = {}) {
  b.at(0, lying ? 0.38 * size : 0, 0, 0, () => {
    const h = lying ? -0.48 : 0,
      belly = (v) => 0.3 + 0.1 * sin(PI * v);
    b.drum(dye(b, 'wood', 2), 0, 0, [[h, 0.3], [h + 0.48, 0.4], [h + 0.96, 0.3]],
      { sides: 10, across: 5, tile: surface.wood });
    for (const v of [0.08, 0.34, 0.66, 0.92]) b.drum(dye(b, 'iron', 2), 0, 0,
      [[h + 0.96 * v - 0.045, belly(v) + 0.012], [h + 0.96 * v + 0.045, belly(v) + 0.012]],
      { sides: 10, across: 2, tile: plain });
    b.drum(open ? dye(b, 'soot', 0.4) : dye(b, 'pale', 1.6), 0, 0, [[h + 0.93, 0.285], [h + 0.931, 0.001]],
      { sides: 10, across: 1, tile: surface.wood });
    if (lying) b.drum(dye(b, 'pale', 1.4), 0, 0, [[h + 0.03, 0.001], [h + 0.031, 0.285]],
      { sides: 10, across: 1, tile: surface.wood });
  }, size, lying ? PI / 2 : 0);
}
export function chest(b, { w = 0.8, h = 0.66, d = 0.7, family = 'pale' } = {}) {
  block(b, dye(b, family, 1.8), 0, 0, 0, w, h, d);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bar(b, [x * w * 0.49, -0.02, z * d * 0.49],
    [x * w * 0.48, h + 0.02, z * d * 0.48], 0.1, dye(b, 'wood', 1.4));
  for (const y of [0.05, h - 0.03]) for (const z of [-1, 1]) bar(b, [-w * 0.52, y, z * d * 0.5],
    [w * 0.52, y, z * d * 0.5], 0.09, dye(b, 'wood', 1.6));
}
export function sack(b, { size = 0.6, family = 'hide', seed = 1 } = {}) {
  lump(b, dye(b, family, 2.2, seed), 0, size * 0.42, 0, size, size * 0.94, size * 0.84,
    { tile: surface.leather, sides: 9, rows: 5 });
  b.drum(dye(b, 'rope', 1.6), 0, 0, [[size * 0.8, size * 0.12], [size * 0.9, size * 0.12]],
    { tile: plain, sides: 6, across: 2 });
  b.drum(dye(b, family, 2.4, seed), 0, 0, [[size * 0.88, size * 0.1], [size * 1.12, size * 0.24]],
    { tile: surface.fabric, sides: 7, across: 2 });
  b.drum(dye(b, family, 0.8, seed), 0, 0, [[size * 1.12, size * 0.24], [size * 0.98, size * 0.02]],
    { tile: plain, sides: 7, across: 2 });
}
export function basket(b, { size = 1, family = 'straw' } = {}) {
  b.at(0, 0, 0, 0, () => {
    const weave = { tile: surface.hair, sides: 10, across: 5 };
    b.drum(dye(b, family, 1.5), 0, 0, [[0, 0.24], [0.16, 0.33], [0.3, 0.34]], weave);
    b.drum(dye(b, family, 0.7), 0, 0, [[0.3, 0.31], [0.12, 0.27], [0.11, 0.001]], { ...weave, tile: plain });
    hoop(b, dye(b, family, 2.2), 0.31, 0.3, 0.38, 0.07, { tile: surface.hair, sides: 10, inside: false });
    b.sweep([0, 1, 2, 3, 4, 5, 6].map((k) => [-0.34 * cos((k * PI) / 6), 0.3 + 0.36 * sin((k * PI) / 6), 0,
      0.028]), dye(b, family, 1.8), { tile: surface.hair });
  }, size);
}
export function jug(b, { size = 1, family = 'roof' } = {}) {
  b.at(0, 0, 0, 0, () => {
    b.drum(dye(b, family, 2.2), 0, 0, [[0, 0.12], [0.16, 0.2], [0.34, 0.12], [0.42, 0.085], [0.5, 0.11]],
      { tile: plain, sides: 8, across: 2, tone: (u) => 0.85 + 0.3 * sin(u * PI) });
    b.drum(dye(b, 'gold', 2), 0, 0, [[0.15, 0.206], [0.2, 0.196]],
      { tile: surface.gold, sides: 8, across: 2 });
    b.sweep([[0.1, 0.44, 0, 0.022], [0.26, 0.4, 0, 0.024], [0.27, 0.24, 0, 0.022], [0.17, 0.16, 0, 0.02]],
      dye(b, family, 1.6), { tile: plain });
  }, size);
}
export const cup = (b, { family = 'plaster' } = {}) =>
  b.drum(dye(b, family, 2.4), 0, 0, [[0, 0.06], [0.14, 0.085], [0.141, 0.07], [0.03, 0.05], [0.031, 0.001]],
    { tile: plain, sides: 7, across: 2 });
export function loaf(b, { size = 1 } = {}) {
  lump(b, dye(b, 'bread', 1.7), 0, 0.12 * size, 0, 0.66 * size, 0.3 * size, 0.34 * size,
    { sides: 9, rows: 5 });
  for (const x of [-0.16, 0, 0.16]) b.at(x * size, 0.255 * size, 0, 0.5,
    () => lump(b, dye(b, 'bread', 2.9), 0, 0, 0, 0.05 * size, 0.05 * size, 0.24 * size,
    { sides: 5, rows: 2 }));
}
// Round fruit in a heap: pumpkins, cabbages, apples. [x, z, size].
export function fruit(b, { list, family = 'gourd', kind = 'pumpkin' }) {
  list.forEach(([x, z, d, y = ground(b, x, z)], n) => {
    const ribs = kind === 'pumpkin' ? 0.09 : 0.02,
      flat = kind === 'pumpkin' ? 0.74 : 0.92;
    b.at(x, y + d * flat * 0.44, z, n * 1.7, () => {
      b.sheet((u, v) => {
        const a = u * tau,
          e = (v - 0.5) * PI,
          k = 0.5 * d * (1 - ribs * (0.5 + 0.5 * cos(7 * a))) * cos(e);
        return [k * sin(a), 0.5 * d * flat * sin(e) - d * 0.07 * smooth(v, 0.75, 1), k * cos(a)];
      }, dye(b, family, 2 + 0.4 * sin(n * 3), n + 1), plain,
        { sub: [kind === 'pumpkin' ? 14 : 8, 5], tone: (u, v) => (0.6 + 0.5 * v) *
        (kind === 'pumpkin' ? 1 - 0.24 * (0.5 + 0.5 * cos(7 * tau * u)) : 1) });
      if (kind === 'pumpkin') b.sweep([[0, d * 0.26, 0, d * 0.05], [0.02, d * 0.42, 0.03, d * 0.035],
        [0.09, d * 0.5, 0.06, d * 0.03]], dye(b, 'leaf', 1.2), { tile: plain });
    }, 1, 0.25 * sin(n * 2.2), 0.25 * cos(n * 1.4));
  });
}
export function hat(b, { family = 'straw', band = 'accent', size = 1 } = {}) {
  b.at(0, 0, 0, 0, () => {
    const o = { tile: surface.hair, sides: 11, across: 4 };
    b.drum(dye(b, family, 1.9), 0, 0, [[0.03, 0.42], [0.06, 0.2], [0.2, 0.17], [0.27, 0.1], [0.28, 0.001]],
      o);
    b.drum(dye(b, family, 1), 0, 0, [[0.055, 0.001], [0.02, 0.42]], o);
    b.drum(dye(b, band, 1.8), 0, 0, [[0.065, 0.202], [0.13, 0.186]], { ...o, tile: plain });
  }, size);
}
export function boots(b, { pair = 2, family = 'leather' } = {}) {
  for (let k = 0; k < pair; k++)
    b.at(k * 0.26 - 0.13 * (pair - 1), 0, k * 0.05, k * 0.25 - 0.1, () => {
      b.drum(dye(b, family, 1.9), 0, -0.05, [[0.06, 0.105], [0.2, 0.095], [0.44, 0.115]],
        { tile: surface.leather, sides: 8, across: 2 });
      b.drum(dye(b, family, 2.6), 0, -0.05, [[0.4, 0.13], [0.5, 0.135]],
        { tile: surface.leather, sides: 8, across: 2 });
      b.drum(dye(b, 'soot', 0.4), 0, -0.05, [[0.5, 0.125], [0.34, 0.001]],
        { tile: plain, sides: 8, across: 2 });
      lump(b, dye(b, family, 1.9), 0, 0.12, 0.12, 0.23, 0.23, 0.56,
        { tile: surface.leather, sides: 8, rows: 5 });
      block(b, dye(b, 'soot', 1.2), 0, 0, 0.11, 0.2, 0.055, 0.56, { tile: plain });
      block(b, dye(b, 'soot', 1.2), 0, 0, -0.08, 0.19, 0.09, 0.18, { tile: plain });
    });
}
export function ladder(b, { long = 2.6, wide = 0.5, rungs = 7, missing = -1 } = {}) {
  for (const s of [-1, 1]) bar(b, [(s * wide) / 2, 0, 0], [s * wide * 0.42, long, 0], 0.085,
    dye(b, 'pale', 1.7, s + 2));
  for (let k = 0; k < rungs; k++) if (k !== missing) bar(b,
    [-wide * 0.52, 0.3 + (k * (long - 0.5)) / (rungs - 1), 0],
    [wide * 0.52, 0.3 + (k * (long - 0.5)) / (rungs - 1), 0], 0.065, dye(b, 'pale', 2.3, k + 1));
}
// Cloth laid over the ground, with chequers sewn from two dyes.
export function blanket(b, { w = 2.6, d = 2.1, families = ['cloth', 'linen'], cells = 6 } = {}) {
  const lie = (x, z) => ground(b, x, z) + 0.05 + 0.035 * sin(x * 3.1 + 1) * sin(z * 3.7) +
    0.03 * sin(x * 7 + z * 3);
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells - 1; j++) {
    const at = (u, v) => {
      const [x, z] = [((i + u) / cells - 0.5) * w, (0.5 - (j + v) / (cells - 1)) * d];
      return [x + 0.05 * sin(z * 4), lie(x, z), z + 0.05 * sin(x * 3)];
    };
    b.sheet(at, dye(b, families[(i + j) % 2], (i + j) % 2 ? 2.4 : 1.9, i + j + 1), plain,
      { tone: () => 0.94 + 0.1 * ((i * 3 + j) % 2) });
  }
  for (const s of [-1, 1]) for (let k = 0; k < 12; k++) {
    const x = (s * w) / 2,
      z = (0.5 - (k + 0.5) / 12) * d;
    b.sheet((u, v) => [x + s * 0.12 * v + 0.05 * sin(z * 4), lie(x, z) - 0.03 * v, z + (0.5 - u) * 0.1 * s],
      dye(b, families[1], 2.2), plain, { list: b.trimmings, tone: () => 0.9 });
  }
}

// ——— Beasts that keep still ———
// A crow a hand larger than life. pose: 'stand', 'peck', 'call' or 'fly'.
export function crow(b, { pose = 'stand', size = 1.05, seed = 1, prize } = {}) {
  const coat = dye(b, 'feather', 1.6, seed),
    sheen = dye(b, 'feather', 2.8, seed),
    flies = pose === 'fly',
    dip = { stand: 0, peck: -0.62, call: 0.34, fly: -0.18 }[pose];
  b.at(0, flies ? 0 : 0.2 * size, 0, 0, () => {
    b.at(0, 0.12, 0, 0, () => {
      const nod = pose === 'peck' ? -0.17 : pose === 'call' ? 0.05 : 0;
      b.sweep([[0, 0.02, -0.42, 0.03], [0, 0.01, -0.24, 0.085], [0, 0, -0.04, 0.145], [0, 0.07, 0.12, 0.115],
        [0, 0.17 + nod, 0.2, 0.095], [0, 0.2 + nod * 1.2, 0.27, 0.075], [0, 0.18 + nod * 1.4, 0.33, 0.03]],
        coat, { tile: plain, sides: 7 });
      b.sweep([[0, 0.185 + nod * 1.4, 0.31, 0.038], [0, 0.17 + nod * 1.6, 0.4, 0.024],
        [0, 0.14 + nod * 1.8, 0.47, 0.005]], dye(b, 'soot', 2.4), { tile: plain });
      for (const s of [-1, 1]) b.part('gem', dye(b, 'lamp', 2.4), s * 0.062, 0.215 + nod * 1.2, 0.29, 0.035,
        0.035, 0.035, 0, 0, 0, plain);
      // The tail is a fan of three feathers.
      for (const s of [-1, 0, 1]) b.sheet((u, v) => [(u - 0.5) * 0.09 + s * 0.075 * v,
        0.03 - 0.02 * v - 0.012 * abs(s), -0.3 - 0.3 * v], s ? coat : sheen, plain, { both: true });
      for (const s of [-1, 1])
        if (flies)
          for (let k = 0; k < 5; k++)
            // Five long feathers to each spread wing.
            b.sheet((u, v) => {
              const a = 0.5 - k * 0.3,
                root = 0.1 + 0.075 * k,
                far = 0.5 + 0.09 * k - 0.03 * k * k;
              return [s * (root + far * v * cos(a * 0.4)) * 0.8,
                0.07 + 0.95 * (root + far * v) - 0.5 * (root + far * v) ** 2,
                0.14 - 0.05 * k - (0.1 + 0.13 * k) * v - (u - 0.5) * 0.17 * (1 - 0.6 * v)];
            }, k % 2 ? sheen : coat, plain, { both: true, sub: [1, 2], flip: s < 0,
              tone: (u, v) => 0.8 + 0.5 * v });
        else
          b.sheet((u, v) => {
            const w = 0.15 * sin(PI * min(1, 0.16 + 0.84 * (1 - v) ** 0.8));
            return [s * (0.105 + 0.055 * sin(PI * u)), 0.09 - (u - 0.3) * w * 1.5, 0.13 - 0.58 * v];
          }, sheen, plain, { sub: [2, 6], flip: s > 0, both: true,
            tone: (u, v) => 0.66 + 0.24 * (1 - u) + 0.3 * ((v * 3) % 1) });
      if (prize) b.sweep([[-0.14, 0.13, 0.42, 0.045], [0, 0.1, 0.45, 0.05], [0.14, 0.13, 0.42, 0.045]],
        dye(b, prize, 1.8), { tile: plain, sides: 6 });
    }, 1, -dip * 0.5);
    if (!flies) for (const s of [-1, 1]) bar(b, [s * 0.05, 0.05, 0], [s * 0.055, -0.2, 0.02], 0.024,
      dye(b, 'soot', 1.6), plain);
  }, size);
}
// A cat asleep, full to the brim.
export function cat(b, { family = 'bread' } = {}) {
  const coat = dye(b, family, 1.7),
    light = dye(b, 'linen', 2.4);
  b.sweep(Array.from({ length: 8 }, (_, k) => {
    const a = 0.6 + k * 0.62;
    return [0.24 * sin(a), 0.13 + 0.03 * sin(k), 0.2 * cos(a),
      [0.1, 0.15, 0.175, 0.175, 0.16, 0.14, 0.125, 0.1][k]];
  }), coat, { tile: surface.fur, sides: 7 });
  lump(b, coat, 0.2, 0.19, 0.2, 0.26, 0.22, 0.24, { tile: surface.fur, sides: 8, rows: 4 });
  lump(b, light, 0.25, 0.155, 0.29, 0.13, 0.09, 0.1, { sides: 6, rows: 3 });
  for (const [x, z] of [[0.12, 0.23], [0.27, 0.15]]) b.at(x, 0.27, z, 0.6,
    () => b.drum(coat, 0, 0, [[0, 0.055], [0.12, 0.001]], { tile: plain, sides: 4, across: 1 }));
  b.sweep([[-0.2, 0.08, 0.05, 0.05], [-0.16, 0.07, 0.3, 0.05], [0.06, 0.06, 0.42, 0.045],
    [0.24, 0.07, 0.4, 0.035]], coat, { tile: surface.fur, sides: 5 });
}
// A sheep: a cloud on four short legs. pose: 'graze', 'rest' or 'look'.
export function sheep(b, { pose = 'graze', seed = 1 } = {}) {
  const wool = dye(b, 'linen', 2.5, seed),
    face = dye(b, 'soot', 1.8, seed),
    low = pose === 'rest' ? -0.3 : 0,
    [hx, hy, hz] = pose === 'graze' ? [0.03, 0.26, 0.72] : [0.12, 0.86 + low * 0.8, 0.62];
  b.sheet((u, v) => {
    const a = u * tau,
      e = (v - 0.5) * PI,
      curl = 1 + 0.09 * sin(a * 5 + 9 * v) * cos(e) + 0.06 * sin(a * 3 - 14 * v);
    return [0.36 * curl * cos(e) * sin(a), 0.62 + low + 0.32 * curl * sin(e), 0.54 * curl * cos(e) * cos(a)];
  }, wool, surface.fur, { across: 3, sub: [4, 7], tone: (u, v) => 0.62 + 0.5 * v });
  b.sweep([[0, 0.7 + low, 0.36, 0.15], [hx * 0.6, (hy + 0.72 + low) / 2, 0.52, 0.13], [hx, hy, hz, 0.12],
    [hx, hy - 0.1, hz + 0.16, 0.08]], face, { tile: plain, sides: 7 });
  lump(b, wool, hx, hy + 0.1, hz - 0.03, 0.27, 0.2, 0.24, { tile: surface.fur, sides: 7, rows: 3 });
  for (const s of [-1, 1]) lump(b, face, hx + s * 0.17, hy + 0.03, hz - 0.02, 0.2, 0.06, 0.1,
    { sides: 5, rows: 2 });
  if (!low) for (const x of [-0.18, 0.18]) for (const z of [-0.3, 0.3]) bar(b, [x, 0, z], [x, 0.42, z], 0.085,
    face, plain);
}

// ——— By the water ———
// A rod left leaning, its line taut: x is where the float dances, out along +z.
export function rod(b, { long = 3, far = 2.6, drop = 1 } = {}) {
  const tip = [0.25, long * 0.52, long * 0.84];
  b.sweep([[0, 0, 0, 0.035], [0.05, long * 0.3, long * 0.3, 0.026], [0.14, long * 0.47, long * 0.6, 0.017],
    [...tip, 0.008]], dye(b, 'pale', 1.7), { tile: surface.wood });
  bar(b, tip, [0.5, -drop, tip[2] + far * 0.4], 0.012, dye(b, 'linen', 2.8), plain);
  lump(b, dye(b, 'cloth', 2.2), 0.5, -drop + 0.03, tip[2] + far * 0.4, 0.17, 0.19, 0.17,
    { sides: 7, rows: 3 });
  b.drum(dye(b, 'gold', 2), 0.03, 0.17, [[0.1, 0.07], [0.28, 0.07]],
    { tile: surface.gold, sides: 6, across: 2 });
}
export function pail(b, { family = 'weathered', fish = 0, water = true } = {}) {
  b.drum(dye(b, family, 1.9), 0, 0, [[0, 0.2], [0.42, 0.27]], { tile: surface.wood, sides: 10, across: 5 });
  for (const h of [0.08, 0.34]) b.drum(dye(b, 'iron', 2), 0, 0,
    [[h - 0.03, 0.212 + h * 0.16], [h + 0.03, 0.222 + h * 0.16]], { tile: plain, sides: 10, across: 2 });
  b.drum(dye(b, water ? 'water' : 'soot', water ? 2 : 0.6), 0, 0,
    [[0.42, 0.25], [0.33, 0.23], [0.331, 0.001]], { tile: plain, sides: 10, across: 2 });
  b.sweep([0, 1, 2, 3, 4, 5].map((k) => [-0.27 * cos((k * PI) / 5), 0.4 + 0.13 * sin((k * PI) / 5),
    0.2 * sin((k * PI) / 5), 0.016]), dye(b, 'iron', 1.8), { tile: plain });
  for (let k = 0; k < fish; k++) b.at(0.09 * cos(k * 2.4), 0.36, 0.09 * sin(k * 2.4), k * 2.1, () => {
    b.sheet((u, v) => [(u - 0.5) * 0.11 * (1 - 0.65 * v), 0.2 * v, 0.03 * sin(v * 2)], dye(b, 'water', 2.6),
      plain, { both: true });
    b.sheet((u, v) => [(u - 0.5) * (0.05 + 0.26 * v), 0.19 + 0.13 * v - 0.07 * (1 - abs(2 * u - 1)) * v,
      0.04], dye(b, 'water', 2.9), plain, { both: true, sub: [2, 1] });
  }, 1, 0.3);
}
// What a cat leaves of a trout.
export function fishbone(b) {
  const bone = dye(b, 'bone', 2.6);
  bar(b, [-0.22, 0.03, 0], [0.2, 0.03, 0], 0.024, bone, plain);
  for (let k = 0; k < 5; k++) bar(b, [-0.13 + 0.07 * k, 0.03, -0.085 + 0.01 * k],
    [-0.13 + 0.07 * k, 0.03, 0.085 - 0.01 * k], 0.018, bone, plain);
  lump(b, bone, -0.27, 0.05, 0, 0.16, 0.09, 0.13, { sides: 6, rows: 3 });
  b.sheet((u, v) => [0.18 + 0.12 * v, 0.03, (0.5 - u) * 0.2 * (0.2 + v)], bone, plain, { both: true });
}

// ——— Playthings and tools ———
export function lute(b) {
  b.sheet((u, v) => {
    const a = u * tau,
      e = (v - 0.5) * PI;
    return [0.21 * cos(e) * sin(a), 0.3 + 0.29 * sin(e), 0.17 * min(0.16, cos(e) * cos(a)) - 0.04];
  }, dye(b, 'pale', 1.8), surface.wood, { across: 2, sub: [6, 6], tone: (u, v) => 0.8 + 0.3 * v });
  lump(b, dye(b, 'soot', 0.4), 0, 0.36, -0.012, 0.12, 0.12, 0.02, { sides: 8, rows: 2 });
  bar(b, [0, 0.52, -0.03], [0, 1.02, -0.03], 0.055, dye(b, 'wood', 1.2));
  bar(b, [0, 1, -0.02], [0, 1.16, -0.16], 0.075, dye(b, 'wood', 1.6));
  for (const s of [-1, 1]) bar(b, [s * 0.018, 0.2, 0], [s * 0.014, 1.02, 0.004], 0.008, dye(b, 'gold', 2.8),
    plain);
}
export const ball = (b, { size = 0.34, families = ['cloth', 'linen', 'roof'] } = {}) => {
  for (let k = 0; k < 6; k++) b.sheet((u, v) => {
    const a = ((k + u) / 6) * tau,
      e = (v - 0.5) * PI;
    return [(size / 2) * cos(e) * sin(a), size / 2 + (size / 2) * sin(e), (size / 2) * cos(e) * cos(a)];
  }, dye(b, families[k % families.length], 2.2), plain, { sub: [2, 6], tone: (u, v) => 0.7 + 0.4 * v });
};
// A crook, a staff or a spade that leans on something.
export function crook(b, { long = 1.75 } = {}) {
  b.sweep([[0, 0, 0, 0.03], [0.02, long * 0.5, 0, 0.028], [0, long * 0.86, 0, 0.026],
    [0.03, long * 0.97, 0, 0.026], [0.16, long * 1.03, 0, 0.026], [0.26, long * 0.96, 0, 0.026],
    [0.24, long * 0.86, 0, 0.026], [0.17, long * 0.84, 0, 0.02]], dye(b, 'pale', 1.8),
    { tile: surface.wood, sides: 5 });
}
// A box for letters on a post, its flag still up.
export function letterBox(b) {
  pole(b, [[0, -0.2, 0, 0.05], [0.03, 0.75, 0, 0.045]], dye(b, 'bark', 2), { tile: surface.bark });
  b.at(0.03, 0.72, 0, 0, () => {
    b.sheet((u, v) => { const a = (u - 0.5) * PI;
      return [0.17 * sin(a), 0.08 + 0.17 * cos(a), (0.5 - v) * 0.42]; }, dye(b, 'cloth', 2), surface.wood,
      { sub: [6, 1] });
    b.box(dye(b, 'cloth', 1.8), 0, 0, 0, 0.34, 0.1, 0.42, { tile: surface.wood, cell: 2 });
    for (const s of [-1, 1]) b.sheet((u, v) => { const a = (u - 0.5) * PI * s;
      return [0.165 * sin(a), 0.08 + 0.165 * cos(a) * v, s * 0.205]; }, dye(b, 'soot', 0.6), plain,
      { sub: [6, 1] });
    b.sheet((u, v) => [(u - 0.5) * 0.24, 0.07 + 0.13 * v, 0.23 + 0.02 * v], dye(b, 'linen', 2.8), plain);
    bar(b, [0.19, 0.08, -0.05], [0.19, 0.38, -0.05], 0.022, dye(b, 'gold', 2), plain);
    b.sheet((u, v) => [0.19, 0.27 + 0.11 * v, -0.05 + 0.15 * u], dye(b, 'gold', 2.4), plain, { both: true });
  });
}
// A net hung up to dry between two spots, with cork floats along its upper hem.
export function net(b, { from, to, high = 1.6, sag = 0.3 }) {
  const at = (t, d) => {
    const [x, z] = [mix(from[0], to[0], t), mix(from[1], to[1], t)];
    return [x, ground(b, x, z) + high - sag * 4 * t * (1 - t) - d * (1.05 + 0.2 * sin(t * 7)),
      z + 0.16 * d * sin(t * 9)];
  };
  for (let k = 0; k < 11; k++) for (const s of [0, 1]) {
    const run = (j) => at(min(1, max(0, (k + (s ? 1 - j : j) * 3 - 1) / 10)), j);
    for (let j = 0; j < 2; j++) bar(b, run(j / 2), run((j + 1) / 2), 0.018, dye(b, 'rope', 2.2), plain);
  }
  for (const d of [0, 1]) b.sweep([0, 1, 2, 3, 4, 5, 6].map((k) => [...at(k / 6, d), 0.024]),
    dye(b, 'rope', 2.4), { tile: plain });
  for (let k = 0; k < 6; k++) b.at(...at((k + 0.5) / 6, 0), 0,
    () => lump(b, dye(b, k % 2 ? 'cloth' : 'pale', 2.1), 0, 0.02, 0, 0.17, 0.15, 0.17,
    { sides: 7, rows: 3 }));
}
// Leaves as a painter masses them: a few round cushions, lit from above. `list` holds [x, y, z, size].
export function crowns(b, { list, family = 'leaf', step = 2.5 }) {
  list.forEach(([x, y, z, d], n) => {
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + n * 1.3;
      lump(b, dye(b, family, step + 0.3 * (k - 1), n + k + 1), x + d * 0.24 * sin(a), y + d * 0.12 * (k - 1),
          z + d * 0.24 * cos(a), d * 0.8, d * 0.62, d * 0.8, {
        tile: surface.leaves, sides: 8, rows: 5, yaw: a, tone: (u, v) => 0.5 + 0.7 * v,
      });
    }
  });
}
export { bar, block as beam, knob, lump, steady };
