// What only the stories need and no other scene has: a bed of dry beans, a ledger, an open grave, a shutter that
// whistles. Drawn like the things of works/: round their own foot, with few faces, in big soft shapes and in the dyes
// of the land they stand in. story/looks.js puts them together with the things of the other scenes.
import {
  abs, bar, cos, floor, frozen, glow, ground, hypot, knob, lump, max, mix, PI, plain, sin, surface, tau,
} from './works/kit.js';
import { block, candles, crowns, dye, hoop, lantern, patch, plank, pole, stones, turf, wheel } from './works/things.js';

export * from './candletor.js';

const leaf = (b, x, y, z, a, { long, wide, rise = 0.5, droop = 0.5, color, tone = 1 }) =>
  b.sheet((u, v) => {
    const w = wide * sin(PI * (0.1 + 0.9 * v)) * (2 * u - 1),
      out = long * v;
    return [x + sin(a) * out + cos(a) * w, y + long * (rise * v - droop * v * v) + 0.12 * wide * abs(2 * u - 1),
      z + cos(a) * out - sin(a) * w];
  }, color, plain, { sub: [2, 4], both: true, tone: (u, v) => tone * (0.62 + 0.5 * v) });

/* What grows */

// The foot of a tree that was old before anybody lived here: one can count its years, and lay a table on it.
export function oldStump(b, { r = 1.12, high = 0.68 } = {}) {
  const lap = (a) => 1 + 0.06 * sin(3 * a + 1) + 0.045 * sin(7 * a),
    rim = (a) => high + 0.05 * sin(2 * a + 0.5);
  // The bark runs out into roots that hold on to the ground.
  b.sheet((u, v) => {
    const a = u * tau,
      root = (1 - v) ** 2.6 * (0.16 + 0.62 * max(0, sin(5 * a + 0.6)) ** 2),
      k = r * lap(a) + root,
      [x, z] = [k * sin(a), k * cos(a)];
    return [x, mix(ground(b, x, z) - 0.2, rim(a), v), z];
  }, dye(b, 'bark', 2), surface.bark, { across: 6, sub: [30, 5], tone: (u, v) => 0.58 + 0.5 * v });
  b.sheet((u, v) => {
    const a = u * tau,
      k = r * lap(a) * (1 - v);
    return [k * sin(a), mix(rim(a), high + 0.02, v), k * cos(a)];
  }, dye(b, 'pale', 2.3), plain, { sub: [30, 11], tone: (u, v) => 0.74 + 0.3 * (Math.round(v * 11) % 2) });
  turf(b, -r * 0.7, high + 0.02, r * 0.45, 0.62, 0.13, 0.5);
}

// A healing herb, as high as a knee, whose buds have a light of their own: that is how one finds it in the grass.
export function herb(b, { family = 'accent', high = 0.62, seed = 1 } = {}) {
  const y = ground(b, 0, 0) - 0.03;
  for (let k = 0; k < 9; k++) leaf(b, 0, y, 0, k * 2.4 + seed, { long: 0.42 + 0.1 * (k % 3), wide: 0.1, rise: 1.1,
    droop: 0.75, color: dye(b, 'moss', 1.5 + 0.35 * (k % 3), k + seed) });
  for (let k = 0; k < 5; k++) {
    const a = k * 1.3 + seed,
      tall = high * (1.25 - 0.14 * k),
      [s, c] = [0.2 * sin(a), 0.2 * cos(a)];
    b.sweep([[s * 0.2, y, c * 0.2, 0.02], [s * 0.7, y + tall * 0.6, c * 0.7, 0.017], [s, y + tall, c, 0.013]],
      dye(b, 'moss', 1.7, k), { tile: plain });
    b.drum(dye(b, family, 2.3, k), s, c, [[y + tall - 0.02, 0.02], [y + tall + 0.07, 0.085], [y + tall + 0.2, 0.05],
      [y + tall + 0.24, 0.001]], { tile: plain, sides: 6, across: 1, tone: (u) => 0.9 + 0.2 * sin(u * tau) });
    b.drum(dye(b, 'magic', 2.6), s, c, [[y + tall + 0.19, 0.036], [y + tall + 0.28, 0.001]], { tile: glow, sides: 5,
      across: 1 });
  }
}
// Nettles, taller than the child who should have cut them.
export function nettle(b, { seed = 1 } = {}) {
  for (let n = 0; n < 6; n++) {
    const a = n * 2.4 + seed,
      [x, z] = [0.3 * sin(a) * (n % 2 ? 1 : 0.5), 0.3 * cos(a) * (n % 2 ? 1 : 0.5)],
      y = ground(b, x, z) - 0.04,
      high = 0.95 + 0.22 * sin(n * 1.7 + seed),
      lean = [0.12 * sin(a), 0.12 * cos(a)];
    b.sweep([[x, y, z, 0.022], [x + lean[0], y + high, z + lean[1], 0.012]], dye(b, 'moss', 1.2, n), { tile: plain });
    for (let k = 0; k < 6; k++) for (const s of [0, PI]) {
      const t = 0.24 + 0.14 * k;
      leaf(b, x + lean[0] * t, y + high * t, z + lean[1] * t, a + k * 1.57 + s, { long: 0.3 * (1.2 - 0.8 * t),
        wide: 0.075 * (1.3 - 0.7 * t), rise: 0.45, droop: 0.8, color: dye(b, 'leaf', 1.5 + 0.5 * t, n + k) });
    }
    lump(b, dye(b, 'straw', 2), x + lean[0], y + high + 0.03, z + lean[1], 0.07, 0.13, 0.07, { sides: 5, rows: 3 });
  }
}
// A tuft of long grass, deep enough to lose a ring in.
export function tuft(b, { seed = 1, r = 0.42, high = 0.62 } = {}) {
  for (let k = 0; k < 26; k++) {
    const a = k * 2.4 + seed,
      out = r * 0.55 * Math.sqrt(k / 26),
      [x, z] = [out * sin(a), out * cos(a)],
      long = high * (0.75 + 0.35 * abs(sin(k * 1.9 + seed)));
    leaf(b, x, ground(b, x, z) - 0.03, z, a, { long, wide: 0.026, rise: 1.5, droop: 0.72,
      color: dye(b, k % 5 ? 'leaf' : 'straw', 1.4 + 0.3 * (k % 4), k) });
  }
}
// Beans on poles, or what is left of them when nobody has carried water for a month.
export function beans(b, { dry = false } = {}) {
  patch(b, { r: 0.72, long: 1.25, high: 0.16, family: 'dirt', step: dry ? 2.3 : 1.3 });
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const z = -0.84 + k * 0.56,
      foot = [s * 0.42, ground(b, s * 0.42, z) + 0.02, z],
      tip = [s * -0.07, 1.62, z + 0.05];
    pole(b, [[...foot, 0.026], [...tip, 0.02]], dye(b, 'pale', 1.8, k + s), { sides: 4 });
    for (let n = 0; n < (dry ? 3 : 7); n++) {
      const t = 0.14 + n * (dry ? 0.17 : 0.125),
        [x, y, w] = [0, 1, 2].map((i) => mix(foot[i], tip[i], t));
      leaf(b, x, y, w, n * 2.2 + k + s, { long: dry ? 0.17 : 0.25, wide: dry ? 0.04 : 0.1, rise: dry ? 0.1 : 0.5,
        droop: dry ? 1.4 : 0.7, color: dye(b, dry ? 'straw' : 'leaf', dry ? 1.3 : 1.7 + 0.2 * (n % 3), n + k) });
      if (!dry && n % 3 === 1) knob(b, dye(b, n % 2 ? 'fruit' : 'petal', 2.3), x + 0.05 * s, y + 0.05, w, 0.085, plain);
    }
  }
  bar(b, [0, 1.6, -0.95], [0, 1.6, 1], 0.05, dye(b, 'pale', 2.1));
}
// The stump of a pine that was cut for its resin: drops of amber as large as a fist run down to a little cup.
export function resin(b) {
  b.drum(dye(b, 'bark', 1.8), 0, 0, [[-0.2, 0.44], [0.1, 0.33], [0.9, 0.29], [1.5, 0.26]],
    { tile: surface.bark, sides: 10, across: 3 });
  b.sheet((u, v) => [0.27 * v * sin(u * tau), 1.5 + 0.05 * sin(u * 9), 0.27 * v * cos(u * tau)], dye(b, 'pale', 2.4),
    surface.wood, { sub: [10, 1] });
  b.sheet((u, v) => {
    const a = (u - 0.5) * 1.5 * sin(PI * mix(0.12, 0.9, v));
    return [0.315 * sin(a), mix(0.5, 1.32, v), 0.315 * cos(a)];
  }, dye(b, 'pale', 2.6), surface.wood, { sub: [4, 3], tone: () => 0.98 });
  [[-0.09, 1.1, 0.13], [0.07, 0.95, 0.17], [-0.02, 0.76, 0.2], [0.1, 0.66, 0.12]].forEach(([x, y, s], k) => {
    lump(b, dye(b, 'lamp', 2 + 0.2 * k), x, y, 0.32, s * 0.8, s * 1.5, s * 0.7, { sides: 6, rows: 4, tile: k % 2 ? glow
      : plain, tone: (u, v) => 0.8 - 0.25 * v });
  });
  b.drum(dye(b, 'wood', 1.8), 0.02, 0.4, [[0.38, 0.09], [0.5, 0.13], [0.5, 0.11], [0.44, 0.001]], { sides: 8 });
  bar(b, [0.02, 0.44, 0.28], [0.02, 0.44, 0.34], 0.05, dye(b, 'iron', 1.6), plain);
  turf(b, 0.1, 1.5, -0.1, 0.36, 0.14);
}
// A lock of wool that a fence has kept.
export const wool = (b, { size = 1 } = {}) => {
  for (let k = 0; k < 5; k++) lump(b, dye(b, 'linen', 2.2 + 0.15 * (k % 3), k), 0.09 * sin(k * 2.2) * size,
    (0.06 + 0.05 * (k % 3)) * size, 0.09 * cos(k * 1.7) * size, 0.19 * size, 0.15 * size, 0.17 * size,
      { sides: 6, rows: 3 });
};

/* What is written */

// Paper with lines of ink: [x, y, z, turn, how steep]. A corner curls.
export function pages(b, { list = [[0, 0.02, 0, 0, 0]], w = 0.34, h = 0.46 } = {}) {
  list.forEach(([x, y, z, turn, steep = 0], n) => b.at(x, y, z, turn, () => {
    const at = (u, v, lift = 0) => [(u - 0.5) * w, lift + 0.05 * max(0, u + v - 1.35) + 0.008, (0.5 - v) * h];
    b.sheet(at, dye(b, 'linen', 2.5, n), plain, { sub: [3, 3], both: true, tone: (u, v) => 0.94 + 0.12 * v });
    for (let k = 0; k < 6; k++) b.sheet((u, v) => at(0.12 + u * (k === 5 ? 0.4 : 0.74), 0.84 - k * 0.13 - 0.03 * v,
      0.006),
      dye(b, 'soot', 1), plain, { sub: [2, 1], flip: true });
    b.sheet((u, v) => at(0.7 + 0.18 * u, 0.13 - 0.1 * v, 0.008), dye(b, 'cloth', 1.7), plain, { flip: true });
  }, 1, steep));
}
// A heavy book, open at the page that matters, its clasp hanging down.
export function ledger(b) {
  const cover = dye(b, 'cloth', 1.6);
  block(b, cover, 0, 0, 0, 0.94, 0.04, 0.64, { tile: surface.leather });
  for (const s of [-1, 1]) {
    b.sheet((u, v) => {
      const out = s > 0 ? u : 1 - u;
      return [s * out * 0.44, 0.05 + 0.1 * sin(PI * (0.12 + out * 0.72)) + 0.02, (0.5 - v) * 0.58];
    }, dye(b, 'linen', 2.5), plain, { sub: [5, 1], tone: (u) => 0.9 + 0.16 * (s > 0 ? u : 1 - u) });
    for (let k = 0; k < 7; k++) b.sheet((u, v) => {
      const out = 0.16 + (s > 0 ? u : 1 - u) * (k % 3 === 2 ? 0.45 : 0.7);
      return [s * out * 0.44, 0.079 + 0.1 * sin(PI * (0.12 + out * 0.72)), 0.2 - k * 0.063 - 0.02 * v];
    }, dye(b, 'soot', 1), plain, { sub: [3, 1] });
    for (const z of [-0.3, 0.3]) knob(b, dye(b, 'gold', 2.2), s * 0.44, 0.05, z, 0.09);
  }
  b.sheet((u, v) => [0.03 + 0.06 * u, 0.13 - 0.04 * v + 0.06 * sin(v * 3), 0.1 + 0.34 * v], dye(b, 'accent', 1.9), plain,
    { sub: [1, 4], both: true });
}
// Marks on the ground, one step after the other along +z.
export function prints(b, { paws = false, count = 7, stride = 0.62 } = {}) {
  const dark = dye(b, 'dirt', 0.5);
  const dent = (x, z, w, h, turn = 0) => b.sheet((u, v) => {
    const a = u * tau,
      [p, q] = [w * v * sin(a), h * v * cos(a)],
      [m, n] = [x + p * cos(turn) + q * sin(turn), z + q * cos(turn) - p * sin(turn)];
    return [m, ground(b, m, n) + 0.035, n];
  }, dark, plain, { sub: [9, 1], flip: true, tone: (u, v) => 0.7 + 0.5 * v });
  for (let k = 0; k < count; k++) {
    const s = k % 2 ? 1 : -1,
      z = (k - (count - 1) / 2) * stride,
      x = s * (paws ? 0.16 : 0.15) + 0.2 * sin(k * 0.6);
    if (paws) {
      dent(x, z, 0.12, 0.1);
      for (let n = 0; n < 4; n++) dent(x + (n - 1.5) * 0.08, z + 0.16 + (n % 3 ? 0.035 : 0), 0.036, 0.055);
    } else {
      dent(x, z + 0.09, 0.085, 0.15, 0.1 * s);
      dent(x - 0.01 * s, z - 0.15, 0.066, 0.075, 0.1 * s);
    }
  }
}
// The sign of a shop: a boot of gilded wood in a frame. `down` lies where the wind has thrown it.
export function shopSign(b, { down = false } = {}) {
  const wood = dye(b, 'wood', 1.8),
    gold = dye(b, 'gold', 2.3);
  const panel = () => {
    b.box(dye(b, down ? 'weathered' : 'cloth', down ? 2 : 2.1), 0, -0.5, 0, 1.02, 0.74, 0.09,
      { tile: surface.wood, cell: 3 });
    for (const y of [-0.52, 0.26]) bar(b, [-0.58, y, 0], [0.58, y, 0], 0.13, wood);
    for (const s of [-1, 1]) bar(b, [s * 0.54, -0.52, 0], [s * 0.54, 0.26, 0], 0.13, wood);
    for (const s of [-1, 1]) {
      b.sheet((u, v) => [mix(-0.2, 0.04, u), mix(-0.3, 0.12, v), s * 0.07], gold, plain, { flip: s < 0 });
      b.sheet((u, v) => [mix(0.04, 0.32 - 0.1 * v, u), mix(-0.3, -0.12, v), s * 0.07], gold, plain, { flip: s < 0 });
      b.sheet((u, v) => [mix(-0.24, 0.35, u), mix(-0.38, -0.32, v), s * 0.07], gold, plain, { flip: s < 0 });
    }
    knob(b, gold, 0, 0.36, 0, 0.13);
  };
  if (down) return b.at(0, 0.14, 0, 0.3, panel, 1.05, -PI / 2 + 0.12, 0.05);
  pole(b, [[0, -0.3, 0, 0.12], [0.02, 1.6, 0, 0.1], [0, 3, 0, 0.09]], wood, { sides: 7 });
  b.sweep([[0, 2.75, 0, 0.05], [0.6, 2.84, 0, 0.05], [1.24, 2.76, 0, 0.045], [1.34, 2.88, 0, 0.03]], dye(b, 'iron', 1.8),
    { tile: plain });
  b.sweep([[0, 2.2, 0, 0.035], [0.4, 2.36, 0, 0.035], [0.62, 2.8, 0, 0.03]], dye(b, 'iron', 1.8), { tile: plain });
  for (const x of [0.36, 1.08]) bar(b, [x, 2.76, 0], [x, 2.5, 0], 0.03, dye(b, 'iron', 2), plain);
  b.at(0.72, 2.22, 0, 0, panel, 0.92);
  knob(b, gold, 0, 3.1, 0, 0.2);
}

/* What was built, and what fell */

// A dry wall from [x, z] to [x, z], stone on stone. `down` is the stretch whose stones lie in the grass.
export function drywall(b, { from = [-1.3, 0], to = [1.3, 0], high = 1, down = false } = {}) {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]],
    long = hypot(dx, dz),
    turn = -Math.atan2(dz, dx),
    each = 0.5,
    many = max(2, floor(long / each));
  for (let row = 0; row < 4; row++) for (let k = 0; k < many + (row % 2 ? 0 : 1); k++) {
    const t = (k + (row % 2 ? 0.5 : 0)) / many,
      hole = down && row > 1.6 * abs(2 * t - 1) + 0.3;
    if (hole) continue;
    const [x, z] = [from[0] + dx * t, from[1] + dz * t],
      wide = long / many * (0.94 + 0.1 * sin(k * 3 + row)),
      size = row === 3 ? 0.4 : 0.46;
    b.at(x, ground(b, x, z) - 0.08 + (row * high) / 4, z, turn + 0.07 * sin(k * 5 + row), () =>
      b.box(dye(b, 'stone', 1.6 + 0.35 * ((k + row) % 3), k + row * 7), 0, 0, 0, wide, high / 4 + 0.03, size,
        { tile: surface.rock, cell: 4, top: [wide * 0.965, size * 0.94] }));
  }
  if (!down) {
    for (let k = 0; k < many; k++) {
      const t = (k + 0.5) / many,
        [x, z] = [from[0] + dx * t, from[1] + dz * t];
      b.at(x, ground(b, x, z) + high - 0.02, z, turn, () => b.box(dye(b, 'stone', 2.3, k + 3), 0, 0, 0,
        long / many - 0.03,
        0.14, 0.58, { tile: surface.rock, cell: 4, top: [long / many - 0.09, 0.5] }));
    }
    turf(b, from[0] + dx * 0.3, ground(b, ...from) + high + 0.12, from[1] + dz * 0.3, 0.6, 0.2, 0.44);
    return;
  }
  stones(b, { list: [[0.2, 0.75, 0.5], [-0.42, 0.92, 0.42], [0.72, 0.62, 0.4], [-0.1, -0.7, 0.46], [0.5, -0.86, 0.36],
    [-0.75, 0.6, 0.34], [0.12, 1.2, 0.34]], moss: false });
}
// A shutter between two posts, as it hangs in a frame. The broken one holds on by a single hinge and lets the wind in.
export function shutter(b, { whole = false } = {}) {
  const wood = dye(b, 'wood', 1.7);
  for (const s of [-1, 1]) pole(b, [[s * 0.62, -0.25, 0, 0.085], [s * 0.6, 1.98, 0, 0.075]], wood, { sides: 5 });
  bar(b, [-0.8, 1.95, 0], [0.8, 1.95, 0], 0.15, wood);
  bar(b, [-0.72, 0.62, 0], [0.72, 0.62, 0], 0.13, wood);
  const wing = (s) => {
    for (let k = 0; k < 3; k++) {
      if (!whole && s > 0 && k === 1) continue;
      b.box(dye(b, 'roof', 2 + 0.15 * k, k + 2), s * (0.09 + 0.17 * k), 0, 0, 0.16, 1.16, 0.06,
        { tile: surface.wood, cell: 4 });
    }
    for (const y of [0.22, 0.92]) bar(b, [s * 0.02, y, 0.05], [s * 0.52, y, 0.05], 0.075, dye(b, 'pale', 2.1));
    if (whole) knob(b, dye(b, 'gold', 2.3), s * 0.1, 0.6, 0.06, 0.09);
  };
  b.at(-0.02, 0.7, 0.03, 0, () => wing(-1));
  if (whole) b.at(0.02, 0.7, 0.03, 0, () => wing(1));
  else b.at(0.3, 0.42, 0.22, -0.7, () => wing(1), 1, 0.1, -0.42);
}
// A bench for two. The broken one has lost a leg, and somebody has pushed a stone under it.
export function bench(b, { broken = false } = {}) {
  const wood = dye(b, 'pale', 1.9);
  b.at(0, 0, 0, 0, () => {
    plank(b, [-0.86, 0.5, 0.05], [0.86, 0.5, 0.05], 0.2, 0.07, wood, 1);
    plank(b, [-0.86, 0.5, -0.17], [0.86, 0.5, -0.17], 0.2, 0.07, dye(b, 'pale', 2.2), 2);
    for (const y of [0.74, 0.96]) b.box(dye(b, 'pale', 2, floor(y * 9)), 0, y - 0.08, -0.33, 1.72, 0.15, 0.05,
      { tile: surface.wood, cell: 4 });
    for (const [x, z] of [[-0.7, -0.3], [-0.7, 0.14], [0.7, -0.3], [0.7, 0.14]]) {
      if (broken && x > 0 && z > 0) continue;
      bar(b, [x, -0.12, z * 1.1], [x, z < 0 ? 1.06 : 0.46, z * (z < 0 ? 1.15 : 1)], 0.095, dye(b, 'wood', 1.7));
    }
  }, 1, broken ? 0.1 : 0, broken ? -0.17 : 0);
  if (!broken) return;
  stones(b, { list: [[0.75, 0.28, 0.32]], moss: false });
  bar(b, [0.5, 0.06, 0.78], [0.98, 0.07, 0.66], 0.095, dye(b, 'wood', 2));
}
// A little gate between two posts, with a latch that a wolf can learn. `open` it stands ajar.
export function gate(b, { open = 0, family = 'pale' } = {}) {
  for (const s of [-1, 1]) {
    pole(b, [[s * 0.66, -0.25, 0, 0.1], [s * 0.66, 1.26, 0, 0.09]], dye(b, 'wood', 1.7), { sides: 7 });
    knob(b, dye(b, 'stone', 2.4), s * 0.66, 1.33, 0, 0.24, surface.rock);
  }
  b.at(-0.56, 0, 0, -open, () => {
    for (let k = 0; k < 5; k++) b.box(dye(b, family, 1.9 + 0.2 * (k % 3), k + 1), 0.12 + k * 0.22, 0.12, 0, 0.15,
      0.86 + 0.14 * sin((k / 4) * PI), 0.05, { tile: surface.wood, cell: 4, top: [0.05, 0.05] });
    for (const y of [0.3, 0.76]) bar(b, [0, y, 0.05], [1.12, y, 0.05], 0.085, dye(b, family, 1.6));
    bar(b, [0.04, 0.32, 0.055], [1.06, 0.74, 0.055], 0.07, dye(b, family, 1.7));
    bar(b, [0.86, 0.9, 0.1], [1.24, 0.9, 0.1], 0.055, dye(b, 'iron', 1.9), plain);
    knob(b, dye(b, 'gold', 2.2), 1.02, 0.98, 0.1, 0.09);
  });
}
// Stakes and a wagon's pole tied crosswise, points towards whoever comes along +z.
export function barrier(b, { long = 3 } = {}) {
  const many = floor(long / 0.62);
  for (let k = 0; k < many; k++) {
    const x = (k - (many - 1) / 2) * 0.62,
      y = ground(b, x, 0);
    for (const s of [-1, 1]) b.sweep([[x + 0.12 * s, y - 0.25, -0.62 * s, 0.075], [x, y + 0.72, 0.02 * s, 0.07],
      [x - 0.07 * s, y + 1.32, 0.42 * s, 0.05], [x - 0.09 * s, y + 1.52, 0.54 * s, 0.004]],
      dye(b, k % 2 ? 'wood' : 'bark', 1.7 + 0.2 * (k % 3), k + s), { tile: surface.wood, sides: 5 });
    lump(b, dye(b, 'rope', 2), x, y + 0.74, 0, 0.24, 0.2, 0.24, { sides: 6, rows: 3 });
  }
  pole(b, [[-long / 2 - 0.25, 0.72, 0, 0.1], [0, 0.8, 0, 0.11], [long / 2 + 0.25, 0.7, 0, 0.09]], dye(b, 'wood', 1.9));
}
// Two boards on one post that no longer agree: one is painted over, the other one nailed on top of it.
export function notices(b, { family = 'cloth', torn = false } = {}) {
  for (const s of [-1, 1]) pole(b, [[s * 0.72, -0.3, 0, 0.09], [s * 0.7, 2.02, 0, 0.08]], dye(b, 'wood', 1.6),
    { sides: 6 });
  b.box(dye(b, 'pale', 1.7), 0, 0.8, 0, 1.5, 0.96, 0.08, { tile: surface.wood, cell: 3 });
  b.sheet((u, v) => [mix(-0.92, 0.92, u), 1.94 + 0.2 * sin(PI * u) * v, 0.2 - 0.02 * v], dye(b, 'roof', 2), surface.wood,
    { sub: [4, 1], both: true });
  b.sheet((u, v) => [mix(-0.95, 0.95, u), mix(1.92, 2.16, v) + 0.1 * sin(PI * u), mix(0.26, -0.02, v)],
    dye(b, 'roof', 2.2),
    surface.wood, { sub: [4, 1], both: true });
  pages(b, { list: [[-0.4, 1.34, 0.06, 0, PI / 2], [0.28, 1.28, 0.06, 0.02, PI / 2]] });
  b.sheet((u, v) => [mix(0.02, 0.62, u), mix(torn ? 1.2 : 0.9, 1.7, v) + (torn ? 0.1 * abs(sin(u * 9)) * (1 - v) : 0),
    0.075 + 0.05 * sin(u * 3)], dye(b, family, 2), surface.fabric, { sub: [6, 2], both: true });
}

/* What burns, and what burned */

// An iron pot on three feet, as they stand between fruit trees in a night of frost.
export function firePot(b, { lit = true } = {}) {
  const iron = dye(b, 'iron', 1.8);
  for (let k = 0; k < 3; k++) b.sweep([[0.42 * sin(k * 2.09), -0.05, 0.42 * cos(k * 2.09), 0.035],
    [0.24 * sin(k * 2.09), 0.42, 0.24 * cos(k * 2.09), 0.045]], iron, { tile: plain });
  b.drum(iron, 0, 0, [[0.34, 0.12], [0.4, 0.28], [0.66, 0.38], [0.74, 0.36], [0.76, 0.42], [0.82, 0.42], [0.82, 0.34],
    [0.62, 0.3], [0.6, 0.001]], { tile: plain, sides: 12, across: 4, tone: (u) => 0.86 + 0.3 * sin(u * tau) ** 2 });
  for (let k = 0; k < 5; k++) lump(b, dye(b, lit && k % 2 ? 'flame' : 'soot', lit && k % 2 ? 1.8 : 1.4, k),
    0.17 * sin(k * 2.4),
    0.68, 0.17 * cos(k * 2.4), 0.2, 0.15, 0.2, { sides: 6, rows: 3, tile: lit && k % 2 ? glow : plain });
  if (!lit) return;
  b.fire(0, 0.7, 0, 0.62);
  b.light(0, 1.1, 0);
}
// What a fire has left of a corner of a house or of a hayrick: beams like ribs, and a black ring round them.
export function charred(b, { r = 1.5, beams = 5, smoke = true } = {}) {
  stain(b, { r, long: r * 0.9 });
  for (let k = 0; k < beams; k++) {
    const a = k * 2.4 + 0.5,
      [x, z] = [r * 0.62 * sin(a), r * 0.62 * cos(a)],
      tall = 0.7 + 0.8 * abs(sin(k * 1.9));
    b.sweep([[x, ground(b, x, z) - 0.2, z, 0.11], [x * 0.72, tall * 0.7, z * 0.72, 0.09],
      [x * 0.5, tall, z * 0.55, 0.015]],
      dye(b, 'soot', 0.7 + 0.25 * (k % 3), k), { tile: plain, sides: 6 });
  }
  for (const [x, z, a] of [[0.2, 0.3, 0.4], [-0.35, -0.2, 1.9]]) b.sweep([[x - 0.7 * cos(a), 0.1, z - 0.7 * sin(a), 0.1],
    [x + 0.7 * cos(a), 0.2, z + 0.7 * sin(a), 0.08]], dye(b, 'soot', 0.8), { tile: plain, sides: 6 });
  for (let k = 0; k < 7; k++) lump(b, dye(b, k % 3 ? 'soot' : 'stone', k % 3 ? 1.7 : 2.4, k),
    r * 0.7 * sin(k * 2.4) * (k / 7),
    0.09, r * 0.7 * cos(k * 2.4) * (k / 7), 0.28, 0.16, 0.24, { sides: 6, rows: 3 });
  if (smoke) b.smoke(0, 0.9, 0);
}
// The earth has opened a hand wide, and something down there is awake.
export function crack(b, { long = 2.8, smoke = true, hot = true } = {}) {
  const bend = (t) => 0.32 * sin(t * 7) + 0.16 * sin(t * 17),
    wide = (t) => 0.27 * sin(PI * t) ** 0.7,
    at = (t, s, k) => {
      const x = bend(t) + s * wide(t) * k,
        z = (t - 0.5) * long;
      return [x, ground(b, x, z), z];
    };
  const lay = (k, lift, color, tile, tone) => b.sheet((u, v) => {
    const p = at(v, 2 * u - 1, k);
    return [p[0], p[1] + lift, p[2]];
  }, color, tile, { sub: [2, 14], flip: true, tone });
  lay(1.9, 0.045, dye(b, 'dirt', 1), plain, (u) => 0.75 + 0.35 * abs(2 * u - 1));
  lay(1.05, 0.06, dye(b, 'soot', 0.5), plain, () => 0.8);
  if (hot) {
    lay(0.52, 0.066, dye(b, 'flame', 0.9), glow, (u, v) => 0.62 + 0.14 * sin(v * 31));
    lay(0.2, 0.074, dye(b, 'flame', 2.2), glow, (u, v) => 0.8 + 0.18 * sin(v * 23));
  }
  for (let k = 0; k < 9; k++) {
    const t = 0.1 + k * 0.1,
      s = k % 2 ? 1 : -1,
      p = at(t, s, 1.7);
    b.rock(p[0] + 0.1 * s, p[1] + 0.05, p[2], 0.3 + 0.12 * (k % 3), 0.24, 0.28, k * 2, dye(b, 'rock', 1.3, k), true);
  }
  if (hot) b.light(0, 0.4, 0, dye(b, 'flame', 1.6));
  if (smoke) b.smoke(bend(0.5), 0.4, 0);
}
// A chair on its side: the best ones went first.
export function chair(b, { family = 'pale' } = {}) {
  const wood = dye(b, family, 1.9);
  block(b, dye(b, family, 2.2), 0, 0.44, 0, 0.46, 0.06, 0.44);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bar(b, [x * 0.2, 0, z * 0.19], [x * 0.2, z < 0 ? 1.06 : 0.44,
    z * 0.19 - (z < 0 ? 0.05 : 0)], 0.06, wood);
  for (const y of [0.7, 0.86, 1]) bar(b, [-0.2, y, -0.22], [0.2, y, -0.22], 0.07, wood);
}
// Ash, soot or spilt flour: a flat stain that thins out towards a ragged edge.
export function stain(b, { r = 0.6, long = r, family = 'soot', step = 1.1, rim = 'dirt' } = {}) {
  const lay = (from, to, lift, color, tone) => b.sheet((u, v) => {
    const a = u * tau,
      k = mix(from, to, v) * (1 + 0.1 * sin(a * 3 + r * 9) + 0.08 * sin(a * 8 + 1)),
      [x, z] = [r * k * sin(a), long * k * cos(a)];
    return [x, ground(b, x, z) + lift * (1 - v ** 3) + 0.014, z];
  }, color, plain, { across: 3, sub: [9, 3], flip: true, tone });
  lay(0.7, 1.12, 0.02, dye(b, rim, 0.9), (u, v) => 0.62 + 0.3 * v);
  lay(0, 0.9, 0.05, dye(b, family, step), (u, v) => 0.7 + 0.26 * v + 0.1 * sin(u * 40) * v);
}
// A crate that somebody has opened in a hurry: straw inside, and the lid beside it.
export function crate(b, { w = 0.86, h = 0.56, d = 0.66 } = {}) {
  const wood = dye(b, 'pale', 1.8);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 2; k++) {
      b.box(dye(b, 'pale', 1.8 + 0.2 * k, k + s), 0, (k * h) / 2, (s * d) / 2, w, h / 2 - 0.02, 0.05,
        { tile: surface.wood, cell: 4 });
      b.box(dye(b, 'pale', 1.7 + 0.2 * k, k + s + 5), (s * w) / 2, (k * h) / 2, 0, 0.05, h / 2 - 0.02, d,
        { tile: surface.wood, cell: 4 });
    }
    for (const z of [-1, 1]) bar(b, [(s * w) / 2, -0.02, (z * d) / 2], [(s * w) / 2, h + 0.03, (z * d) / 2], 0.09,
      dye(b, 'wood', 1.6));
  }
  lump(b, dye(b, 'straw', 2), 0, h * 0.55, 0, w * 0.96, h * 0.5, d * 0.96, { tile: surface.thatch, sides: 9, rows: 4 });
  b.at(w * 0.72, 0.36, 0.1, 0, () => {
    for (let k = 0; k < 3; k++) plank(b, [-0.36, 0, (k - 1) * 0.21], [0.4, 0, (k - 1) * 0.21], 0.2, 0.05, wood, k + 1);
  }, 1, 0, 1.05);
}
// A torch that somebody trod out, with its rag of tar.
export function torch(b) {
  pole(b, [[-0.42, 0.06, 0, 0.045], [0.24, 0.09, 0.03, 0.05]], dye(b, 'bark', 2), { tile: surface.bark, sides: 6 });
  lump(b, dye(b, 'soot', 1.2), 0.36, 0.11, 0.04, 0.32, 0.18, 0.2, { sides: 7, rows: 4 });
  for (let k = 0; k < 3; k++) lump(b, dye(b, 'cloth', 1.1, k), 0.23 + 0.03 * k, 0.09, 0.03 + 0.1 * (k - 1), 0.12,
    0.07, 0.16,
    { sides: 5, rows: 3 });
}

/* What was dug */

// An open grave. From a step away one sees no floor. The earth lies beside it, and the spade stands in it.
export function pit(b, { long = 2.1, wide = 0.95, heap = true } = {}) {
  const rim = (u, k, lift) => {
    const a = u * tau,
      e = 0.24,
      [s, c] = [sin(a), cos(a)],
      x = (wide / 2) * k * Math.sign(s) * abs(s) ** e,
      z = (long / 2) * k * Math.sign(c) * abs(c) ** e;
    return [x, ground(b, x, z) + lift, z];
  };
  b.sheet((u, v) => rim(u, mix(1.45, 1.02, v), mix(-0.03, 0.1, v)), dye(b, 'dirt', 1.5), surface.dirt,
    { across: 4, sub: [5, 2],
    tone: (u, v) => 0.75 + 0.35 * v });
  b.sheet((u, v) => rim(u, mix(1.02, 0.8, v), mix(0.1, 0.04, v)), dye(b, 'dirt', 0.8), plain, { across: 4, sub: [5, 1],
    tone: (u, v) => 0.7 - 0.45 * v });
  b.sheet((u, v) => rim(u, 0.8 * (1 - v), 0.04), dye(b, 'soot', 0.3), plain,
    { across: 4, sub: [5, 1], tone: () => 0.45 });
  if (!heap) return;
  b.at(wide + 0.55, ground(b, wide + 0.55, 0), 0, 0, () => {
    lump(b, dye(b, 'dirt', 1.2), 0, 0.12, 0, 1.25, 0.95, 2.2, { tile: surface.dirt, sides: 12, rows: 6,
      tone: (u, v) => 0.5 + 0.55 * v });
    for (let k = 0; k < 6; k++) lump(b, dye(b, 'dirt', 1.1 + 0.2 * (k % 3), k), 0.5 * sin(k * 2.4), 0.12 + 0.1 * (k % 2),
      0.85 * cos(k * 2.4), 0.24, 0.18, 0.22, { sides: 6, rows: 3 });
  });
  b.at(wide + 0.5, 0.35, 0.3, 0.5, () => spade(b), 1, 0.2, 0.1);
}
export function spade(b) {
  pole(b, [[0, 0.2, 0, 0.032], [0, 1.18, 0, 0.03]], dye(b, 'pale', 2));
  bar(b, [-0.12, 1.2, 0], [0.12, 1.2, 0], 0.055, dye(b, 'pale', 1.7));
  b.sheet((u, v) => [(u - 0.5) * 0.28 * (0.75 + 0.35 * v), mix(-0.14, 0.26, v) - 0.05 * sin(PI * u) * (1 - v),
    0.03 * sin(PI * u)],
    dye(b, 'iron', 2.8), plain, { sub: [4, 2], both: true });
}
// Turf cut in a row for a ditch that keeps fire away, or marked with pegs and a cord where it is still to be cut.
export function ditch(b, { dug = true, long = 2.6 } = {}) {
  if (!dug) {
    for (const z of [-1, 1]) for (const x of [-1, 1]) {
      const [p, q] = [x * 0.46, (z * long) / 2],
        y = ground(b, p, q);
      pole(b, [[p, y - 0.1, q, 0.04], [p, y + 0.46, q, 0.035]], dye(b, 'pale', 2.2));
      lump(b, dye(b, 'cloth', 2), p, y + 0.45, q, 0.13, 0.1, 0.13, { sides: 6, rows: 3 });
      if (z > 0) bar(b, [p, y + 0.4, q], [p, ground(b, p, -q) + 0.4, -q], 0.03, dye(b, 'rope', 2.3), plain);
    }
    return b.at(0.1, ground(b, 0.1, 0) + 0.12, 0, 0.4, () => spade(b));
  }
  for (const s of [-1, 1]) b.sheet((u, v) => {
    const z = (u - 0.5) * long * s,
      x = s * mix(0.32, 1.06, v);
    return [x, ground(b, x, z) - 0.04 + 0.34 * sin(PI * v) ** 0.8 * (0.85 + 0.2 * sin(z * 5 + s)), z];
  }, dye(b, 'dirt', 1.6), surface.dirt, { across: 3, sub: [3, 5], tone: (u, v) => 0.62 + 0.5 * v });
  b.sheet((u, v) => {
    const [x, z] = [mix(-0.42, 0.42, u), (0.5 - v) * long];
    return [x, ground(b, x, z) + 0.035, z];
  }, dye(b, 'dirt', 0.6), plain, { sub: [6, 5], tone: (u) => 0.34 + 0.5 * abs(2 * u - 1) ** 2 });
  for (let k = 0; k < 5; k++) b.at(1.32, ground(b, 1.32, (k - 2) * 0.5) - 0.02, (k - 2) * 0.5, 0.1 * sin(k * 3), () =>
    b.box(dye(b, 'dirt', 1.2), 0, 0, 0, 0.4, 0.16, 0.38, { tile: surface.dirt, cell: 4, lid: false }));
  for (let k = 0; k < 5; k++) turf(b, 1.32, ground(b, 1.32, (k - 2) * 0.5) + 0.17, (k - 2) * 0.5, 0.46, 0.14, 0.44);
}
// Water where there was none, as black as a pupil. It has no waves, whatever the wind does.
export function pool(b, { r = 1.5 } = {}) {
  const edge = (a) => r * (1 + 0.16 * sin(a * 2 + 1) + 0.09 * sin(a * 5)),
    at = (u, k, lift) => {
      const a = u * tau,
        [x, z] = [edge(a) * k * sin(a), edge(a) * k * cos(a)];
      return [x, ground(b, x, z) + lift, z];
    };
  b.sheet((u, v) => at(u, mix(1.22, 1, v), mix(-0.02, 0.06, v)), dye(b, 'dirt', 0.9), surface.dirt,
    { across: 5, sub: [4, 2],
    tone: (u, v) => 0.8 - 0.3 * v });
  b.sheet((u, v) => at(u, 1 - v, 0.05), dye(b, 'soot', 0.35), plain,
    { across: 5, sub: [4, 2], tone: (u, v) => 0.75 - 0.4 * v });
  for (const [k, a] of [[0.8, 0.6], [0.5, 2.6], [0.74, 4.1]]) b.sheet((u, v) => at((a + u * 0.9) / tau,
    k + 0.035 * sin(PI * u) *
    (2 * v - 1), 0.066), dye(b, 'magic', 1.9), glow, { sub: [6, 1], flip: true, tone: () => 0.62 });
  for (let k = 0; k < 4; k++) leaf(b, ...at(k * 0.27 + 0.05, 1.12, -0.02), k * 1.7,
    { long: 0.5, wide: 0.05, rise: 1, droop: 1.3,
    color: dye(b, 'soot', 1.9, k) });
}

// Fresh snow, wet washing, the water in a hole: a soft heap in a dye that has no grain.
export const heap = (b, told) => patch(b, { sides: 15, tile: plain, ...told });

/* What people use */

// A bed carried out into the air, with a blanket of two dyes and a cup within reach.
export function cot(b, { family = 'cloth', tossed = false } = {}) {
  const wood = dye(b, 'pale', 1.8);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bar(b, [x * 0.42, -0.05, z * 0.92],
    [x * 0.42, z < 0 ? 0.98 : 0.62,
    z * 0.92], 0.1, wood);
  for (const x of [-0.42, 0.42]) bar(b, [x, 0.32, -0.92], [x, 0.32, 0.92], 0.12, wood);
  for (const y of [0.6, 0.86]) bar(b, [-0.42, y, -0.92], [0.42, y, -0.92], 0.1, wood);
  lump(b, dye(b, 'linen', 2), 0, 0.42, 0, 0.84, 0.3, 1.84, { sides: 10, rows: 4 });
  lump(b, dye(b, 'linen', 2.7), 0.02, 0.6, -0.62, 0.62, 0.22, 0.4, { sides: 8, rows: 4 });
  b.sheet((u, v) => {
    const x = mix(-0.5, 0.5, u),
      z = mix(0.9, -0.3, v),
      fold = 0.04 * sin(x * 9 + z * 4) + (tossed ? 0.12 * sin(z * 5) : 0);
    return [x * (tossed && v > 0.6 ? 0.8 : 1), 0.6 + fold - 0.3 * max(0, abs(2 * u - 1) - 0.72) * 3.4 * 0.35, z];
  }, dye(b, family, 2.1), surface.fabric, { sub: [8, 6], both: true, tone: (u, v) => 0.86 + 0.2 * v });
  b.sheet((u, v) => [mix(-0.41, 0.41, u), 0.63 + 0.03 * sin(PI * u), mix(-0.26, -0.42, v)], dye(b, 'linen', 2.5),
    plain, { sub: [4, 1], both: true });
}
// A table laid for many, or for nobody. `seats` is how many plates wait.
export function table(b, { long = 2.6, seats = 3, cloth = 'linen', food = false } = {}) {
  const wood = dye(b, 'pale', 1.8);
  for (const x of [-1, 1]) for (const z of [-1, 1]) bar(b, [x * long * 0.42, -0.1, z * 0.42],
    [x * long * 0.4, 0.78, z * 0.2], 0.1, wood);
  for (let k = 0; k < 3; k++) plank(b, [-long / 2, 0.84, (k - 1) * 0.32], [long / 2, 0.84, (k - 1) * 0.32], 0.31, 0.07,
    dye(b, 'pale', 1.9 + 0.2 * k), k + 1);
  if (cloth) b.sheet((u, v) => {
    const z = mix(0.62, -0.62, v),
      drop = max(0, abs(z) - 0.46);
    return [mix(-0.4, 0.4, u) * long, 0.862 - drop * 2 + 0.012 * sin(u * 20),
      Math.sign(z) * Math.min(abs(z), 0.49 + drop * 0.16)];
  }, dye(b, cloth, 2.5), surface.fabric, { sub: [8, 8], both: true, tone: (u, v) => 0.9 + 0.14 * sin(PI * v) });
  for (let k = 0; k < seats; k++) for (const s of [-1, 1]) {
    const x = ((k + 0.5) / seats - 0.5) * long * 0.78;
    b.drum(dye(b, 'roof', 2.4), x, s * 0.3, [[0.875, 0.1], [0.895, 0.15], [0.89, 0.12], [0.884, 0.001]],
      { tile: plain, sides: 9 });
    if (food && (k + s) % 2) lump(b, dye(b, 'bread', 2.2), x, 0.92, s * 0.3, 0.2, 0.12, 0.15, { sides: 7, rows: 3 });
  }
  candles(b, { list: [[0, 0.88, 0, 0.26], [0.16, 0.88, 0.05, 0.16]], lit: true });
}
// A wheel of cheese with a piece out of it, golden as a harvest moon.
export function cheese(b, { r = 0.34, high = 0.24 } = {}) {
  const [from, to] = [0.5, tau - 0.35],
    at = (u, k, h) => [r * k * sin(mix(from, to, u)), h, r * k * cos(mix(from, to, u))];
  b.sheet((u, v) => at(u, 1 + 0.05 * sin(PI * v), high * v), dye(b, 'gold', 1.9), plain,
    { sub: [14, 3], tone: () => 0.92 });
  b.sheet((u, v) => at(u, 1 - v, high), dye(b, 'gold', 2.2), plain, { sub: [14, 1] });
  for (const [u, s] of [[0, 1], [1, -1]]) b.sheet((p, v) => at(u, s > 0 ? p : 1 - p, high * v), dye(b, 'lamp', 2.7),
    plain, { flip: s < 0 });
}
// A coil of rope: the old one frays, the new one is still pale and has a bucket's hook at its end.
export function coil(b, { old = false } = {}) {
  const color = dye(b, old ? 'weathered' : 'rope', old ? 1.4 : 2.5);
  for (let k = 0; k < 4; k++) hoop(b, color, 0.05 + 0.085 * k, 0.2 + 0.02 * (k % 2), 0.36 - 0.015 * k, 0.085,
    { tile: surface.hair, sides: 12 });
  b.sweep([[0.3, 0.32, 0, 0.04], [0.5, 0.16, 0.2, 0.04], [0.66, 0.05, 0.5, 0.036],
    [0.54, 0.05, 0.82, old ? 0.006 : 0.036]], color, { tile: surface.hair });
  if (old) for (let k = 0; k < 4; k++) b.sweep([[0.56, 0.05, 0.76, 0.014],
    [0.5 + 0.07 * k - 0.1, 0.05 + 0.04 * (k % 2), 0.96, 0.004]], color, { tile: plain });
  else hoop(b, dye(b, 'iron', 2), 0.06, 0.07, 0.11, 0.05, { tile: plain, sides: 8 });
}
// A coat somebody has hung over the stump of a branch, with one button that shines.
export function coat(b, { family = 'cloth' } = {}) {
  pole(b, [[0, -0.3, 0, 0.13], [0.05, 1, 0.02, 0.11], [-0.03, 2.05, 0, 0.07], [0.12, 2.5, 0.05, 0.02]],
    dye(b, 'bark', 1.9), { tile: surface.bark, sides: 7 });
  pole(b, [[0, 1.62, 0, 0.06], [0.42, 1.9, 0.1, 0.04], [0.55, 2.12, 0.1, 0.012]], dye(b, 'bark', 2.1),
    { tile: surface.bark, sides: 5 });
  b.sheet((u, v) => {
    const a = mix(-2.5, 2.5, u),
      w = mix(0.4, 0.2, v ** 1.6);
    return [0.02 + w * 1.05 * sin(a), mix(0.42, 1.72, v) + 0.03 * sin(u * 25) * (1 - v), 0.13 + w * 0.42 * cos(a)];
  }, dye(b, family, 1.9), surface.fabric, { sub: [14, 5], both: true,
    tone: (u, v) => 0.72 + 0.36 * v + 0.08 * sin(u * 30) });
  for (const s of [-1, 1]) b.sweep([[0.16 * s, 1.6, 0.13, 0.09], [0.36 * s, 1.3, 0.17, 0.1],
    [0.4 * s, 0.86, 0.22, 0.09]], dye(b, family, 2.1), { tile: surface.fabric, sides: 7 });
  b.sweep([[-0.2, 1.7, 0.16, 0.06], [0, 1.74, 0.26, 0.07], [0.2, 1.7, 0.16, 0.06]], dye(b, 'linen', 2.2),
    { tile: surface.fabric, sides: 6 });
  for (let k = 0; k < 4; k++) knob(b, dye(b, 'gold', 2.5), 0.02, 0.72 + 0.24 * k, 0.32 - 0.03 * k, 0.06);
}
// A small bell under a roof of two boards, for a road on which one walks by ear.
export function bellPost(b, { bell = true } = {}) {
  const wood = dye(b, 'wood', 1.8);
  pole(b, [[0, -0.3, 0, 0.12], [0.02, 1.2, 0, 0.1], [0, 2.3, 0, 0.09]], wood, { sides: 7 });
  bar(b, [0, 2.18, 0], [0.62, 2.18, 0], 0.11, wood);
  bar(b, [0.03, 1.76, 0], [0.38, 2.14, 0], 0.08, wood);
  stones(b, { list: [[0.24, 0.12, 0.34], [-0.2, 0.18, 0.3], [0.02, -0.26, 0.32]] });
  if (!bell) return;
  b.drum(dye(b, 'gold', 2.3), 0.48, 0, [[1.66, 0.21], [1.7, 0.22], [1.78, 0.17], [1.96, 0.12], [2.04, 0.03]],
    { tile: surface.gold, sides: 10, across: 5 });
  knob(b, dye(b, 'iron', 2), 0.48, 1.62, 0, 0.09, plain);
  b.sweep([[0.48, 1.6, 0, 0.018], [0.5, 1.1, 0.05, 0.018]], dye(b, 'rope', 2.3), { tile: plain });
  for (const s of [-1, 1]) b.sheet((u, v) => [mix(-0.12, 0.78, s > 0 ? u : 1 - u), 2.26 + 0.2 * v,
    s * 0.34 * (1 - v)], dye(b, 'roof', 2.1), surface.wood, { sub: [2, 1], both: true });
}
// What a family can carry: bundles on a barrow, the clock wrapped in a blanket, a birdcage on top.
export function barrow(b) {
  const wood = dye(b, 'pale', 1.8);
  for (const s of [-1, 1]) {
    bar(b, [s * 0.34, 0.5, -0.8], [s * 0.42, 0.72, 1.2], 0.09, wood);
    bar(b, [s * 0.36, 0, 0.42], [s * 0.36, 0.58, 0.3], 0.08, wood);
  }
  for (let k = 0; k < 4; k++) plank(b, [-0.4, 0.62 + 0.03 * k, -0.5 + k * 0.3],
    [0.4, 0.62 + 0.03 * k, -0.5 + k * 0.3], 0.27, 0.06, dye(b, 'pale', 2, k), k + 1);
  b.at(-0.06, 0.34, -0.78, PI / 2, () => {
    for (const r of [0.34]) b.sweep(Array.from({ length: 13 }, (_, k) => [r * sin((k / 12) * tau),
      r * cos((k / 12) * tau), 0, 0.045]), dye(b, 'wood', 1.6), { tile: surface.wood });
    for (let k = 0; k < 3; k++) bar(b, [-0.32 * sin(k * 1.05), -0.32 * cos(k * 1.05), 0],
      [0.32 * sin(k * 1.05), 0.32 * cos(k * 1.05), 0], 0.05, wood);
  });
  [[-0.14, 0.86, -0.2, 0.62, 0.5, 'cloth'], [0.2, 0.9, 0.34, 0.52, 0.56, 'roof'],
    [-0.16, 0.84, 0.5, 0.46, 0.4, 'linen'], [0.02, 1.24, 0.12, 0.5, 0.4, 'hide']]
    .forEach(([x, y, z, w, h, family], k) => {
      lump(b, dye(b, family, 2.1, k), x, y, z, w, h, w * 0.95, { tile: surface.fabric, sides: 9, rows: 5, yaw: k });
      for (const s of [-0.09, 0.09]) lump(b, dye(b, family, 2.5, k), x + s, y + h * 0.56, z, 0.13, 0.2, 0.08,
        { sides: 5, rows: 3 });
    });
  b.sweep([[-0.4, 0.75, 0.15, 0.022], [-0.2, 1.38, 0.15, 0.022], [0.24, 1.36, 0.12, 0.022], [0.44, 0.75, 0.1, 0.022]],
    dye(b, 'rope', 2.3), { tile: plain });
}
// Three logs where there should be forty.
export function lastLogs(b) {
  for (const s of [-1, 1]) pole(b, [[s * 0.95, -0.2, 0, 0.07], [s * 0.98, 1.5, 0, 0.06]], dye(b, 'wood', 1.7));
  [[-0.42, 0.17, 0.02], [0.05, 0.17, -0.05], [-0.2, 0.46, 0.06]].forEach(([x, y, z], k) => {
    b.sweep([[x, y, z - 0.55, 0.17], [x, y, z + 0.55, 0.16]], dye(b, 'bark', 1.8, k), { tile: surface.bark, sides: 8 });
    for (const s of [-1, 1]) b.sheet((u, v) => [x + 0.165 * v * sin(u * tau), y + 0.165 * v * cos(u * tau),
      z + s * 0.553], dye(b, 'pale', 2.4), surface.wood, { sub: [8, 1], flip: s > 0 });
  });
  // On the posts one still sees how high the wood stood.
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) bar(b, [s * 0.9, 0.42 + 0.26 * k, 0.07],
    [s * 1.04, 0.42 + 0.26 * k, 0.07], 0.03, dye(b, 'linen', 2.4), plain);
}
// A window that burns through the night: a pane in a frame on a sill, with the lamp behind it.
export function sill(b, { lit = true } = {}) {
  const wood = dye(b, 'wood', 1.8);
  for (const s of [-1, 1]) pole(b, [[s * 0.44, -0.2, 0, 0.07], [s * 0.44, 1.76, 0, 0.065]], wood, { sides: 5 });
  bar(b, [-0.62, 0.84, 0.02], [0.62, 0.84, 0.02], 0.15, dye(b, 'pale', 1.9));
  bar(b, [-0.56, 1.78, 0], [0.56, 1.78, 0], 0.14, wood);
  for (const s of [-1, 1]) b.sheet((u, v) => [mix(-0.66, 0.66, s > 0 ? u : 1 - u), 1.84 + 0.24 * v,
    s * 0.4 * (1 - v)], dye(b, 'roof', 2.1), surface.wood, { sub: [3, 1], both: true });
  b.at(0, 1.7, 0, 0, () => lantern(b, { size: 0.72, lit }));
  if (lit) knob(b, dye(b, 'gold', 2.3), 0, 2.16, 0, 0.13);
}
// Leaves and flowers bound to a cord, hanging or, with `rise`, as a bow over whoever walks through.
export const garland = (b, { from = [-1, 0], to = [1, 0], high = 1.5, rise = -0.2 } = {}) => {
  const at = (t) => [mix(from[0], to[0], t), high + 4 * rise * t * (1 - t), mix(from[1], to[1], t)];
  b.sweep(Array.from({ length: 9 }, (_, k) => [...at(k / 8), 0.06]), dye(b, 'bark', 1.8), { tile: surface.bark });
  crowns(b, { list: Array.from({ length: 9 }, (_, k) => [...at((k + 0.5) / 9), 0.24 + 0.05 * (k % 2)]), family: 'leaf' });
  for (let k = 0; k < 8; k++) {
    const [x, y, z] = at((k + 1) / 9);
    knob(b, dye(b, k % 2 ? 'petal' : 'accent', 2.4, k), x, y - 0.02, z + 0.12, 0.14, plain);
  }
};
// A beam from post to post, with hooks for the pails.
export const yoke = (b) => {
  bar(b, [-1, 1.45, 0], [1, 1.45, 0], 0.11, dye(b, 'wood', 1.9));
  for (const x of [-0.5, 0, 0.5]) bar(b, [x, 1.45, 0.1], [x, 1.28, 0.12], 0.04, dye(b, 'iron', 2), plain);
};
// A stall on a day without bread: bare boards, the awning in rags, one apple nobody wanted.
export function emptyStall(b) {
  const wood = dye(b, 'weathered', 1.8);
  for (const x of [-1.5, 1.5]) {
    pole(b, [[x, -0.3, -0.7, 0.08], [x, 2.75, -0.7, 0.07]], wood);
    pole(b, [[x, -0.3, 0.8, 0.08], [x * 1.02, x > 0 ? 1.7 : 2.25, 0.85, 0.07]], wood);
  }
  for (let k = 0; k < 3; k++) plank(b, [-1.65, 0.92 - 0.02 * k, -0.15 + k * 0.38],
    [1.65, 0.92 - (k === 2 ? 0.16 : 0), -0.15 + k * 0.38], 0.36, 0.08, dye(b, 'weathered', 1.7 + 0.2 * k), k + 1);
  bar(b, [-1.7, 2.72, -0.7], [1.7, 2.72, -0.7], 0.1, wood);
  for (let k = 0; k < 7; k++) {
    if (k === 2 || k === 5) continue;
    const short = [1, 0.7, 0, 0.92, 0.55, 0, 0.8][k];
    b.sheet((u, v) => {
      const x = mix(-1.75, 1.75, (k + u) / 7),
        t = v * short;
      return [x, mix(2.78, 2.18, t) - 0.2 * sin(PI * v) - (v > 0.9 ? 0.12 * abs(sin(u * 8 + k)) : 0),
        mix(-0.75, 1.05, t)];
    }, dye(b, k % 2 ? 'linen' : 'cloth', 1.9, k), surface.fabric,
      { sub: [3, 5], both: true, tone: (u, v) => 1.02 - 0.2 * v });
  }
  lump(b, dye(b, 'fruit', 1.7), -0.9, 1.02, 0.1, 0.18, 0.17, 0.18, { sides: 7, rows: 4 });
  b.sheet((u, v) => [mix(0.5, 1.1, u), mix(0.5, 0.86, v), 0.82 + 0.02 * sin(u * 4)], dye(b, 'linen', 2.4), plain,
    { sub: [3, 1], both: true });
  bar(b, [0.62, 0.6, 0.85], [0.98, 0.78, 0.85], 0.035, dye(b, 'soot', 1.2), plain);
  bar(b, [0.62, 0.78, 0.85], [0.98, 0.6, 0.85], 0.035, dye(b, 'soot', 1.2), plain);
}
// Hay as it is thrown from a fork: a soft heap with stalks that stick out of it.
function hay(b, x, z, w, h, d) {
  lump(b, dye(b, 'straw', 1.8, floor(x * 7 + 20)), x, h * 0.32, z, w, h, d, { tile: surface.hair, sides: 11, rows: 6,
    tone: (u, v) => 0.62 + 0.5 * v });
  for (let k = 0; k < 16; k++) {
    const a = k * 2.4 + x,
      up = 0.15 + 0.62 * ((k * 7) % 16) / 16,
      out = Math.sqrt(1 - up * up) * 0.46;
    leaf(b, x + w * out * sin(a), h * (0.3 + up * 0.5), z + d * out * cos(a), a, { long: 0.36, wide: 0.05, rise: 0.5,
      droop: 0.9, color: dye(b, 'straw', 2 + 0.3 * (k % 3), k) });
  }
}
// Grain in rows, heavy in the ear.
export function grain(b, { rows = 4, long = 4.4 } = {}) {
  for (let i = 0; i < rows; i++) {
    const x = (i - (rows - 1) / 2) * 0.72;
    b.at(x, 0, 0, 0, () => patch(b, { r: 0.34, long: long / 2, high: 0.12, family: 'dirt', step: 1.3 }));
    for (let k = 0; k < long / 0.42; k++) {
      const z = (k + 0.5) * 0.42 - long / 2,
        y = ground(b, x, z) + 0.06;
      for (let n = 0; n < 4; n++) {
        const a = n * 1.6 + k + i,
          [s, c] = [0.13 * sin(a), 0.13 * cos(a)],
          tall = 0.92 + 0.14 * sin(k * 3 + n);
        b.sweep([[x + s * 0.4, y, z + c * 0.4, 0.014], [x + s, y + tall * 0.8, z + c, 0.011]],
          dye(b, 'straw', 1.5, n), { tile: plain });
        b.drum(dye(b, 'straw', 2.3, k + n), x + s * 1.15, z + c * 1.15,
          [[y + tall * 0.76, 0.012], [y + tall * 0.88, 0.036], [y + tall * 1.12, 0.004]],
          { tile: plain, sides: 5, across: 1 });
      }
      leaf(b, x, y, z, k * 2.4 + i, { long: 0.4, wide: 0.04, rise: 1.4, droop: 1.1, color: dye(b, 'moss', 2, k) });
    }
  }
}
// A barn for hay, open to the road, with a roof one can see the sky through until somebody mends it.
export function barn(b, { whole = false } = {}) {
  const wood = dye(b, 'wood', 1.7),
    old = dye(b, 'weathered', 1.8);
  for (const x of [-2.3, 0, 2.3]) for (const z of [-1.6, 1.5]) {
    if (!x && z > 0) continue;
    const y = ground(b, x, z);
    b.sweep([[x, y - 0.4, z, 0.17], [x, 2.7, z, 0.15]], wood, { tile: surface.wood });
    b.rock(x, y - 0.02, z, 0.62, 0.42, 0.6, x + z, dye(b, 'stone', 1.9), true);
  }
  for (const z of [-1.6, 1.5]) b.sweep([[-2.8, 2.72, z, 0.15], [2.8, 2.72, z, 0.15]], wood, { tile: surface.wood });
  for (const x of [-2.3, 0, 2.3]) for (const s of [-1, 1]) bar(b, [x, 2.7, s > 0 ? 1.8 : -1.9], [x, 4.3, -0.05], 0.17,
    wood);
  for (const x of [-2.3, 2.3]) bar(b, [x, 1.8, 1.5], [x * 0.7, 2.66, 1.5], 0.13, wood);
  // The wall behind and the sides: boards, and gaps where some are gone.
  for (let k = 0; k < 15; k++) if (whole || ![4, 5, 11].includes(k)) b.box(dye(b, 'weathered', 1.6 + 0.3 * (k % 3),
    k), -2.24 + k * 0.32, -0.3, -1.66, 0.3, 2.95, 0.07, { tile: surface.wood, cell: 5 });
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) if (whole || s * k !== 3) b.box(dye(b, 'weathered',
    1.7 + 0.25 * (k % 3), k + 4), s * 2.36, -0.3, -1.4 + k * 0.3, 0.07, whole ? 2.95 : 2.95 - 0.5 * (k % 2),
    0.28, { tile: surface.wood, cell: 5 });
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) {
    if (!whole && s > 0 && k === 2) continue;
    b.shingles((u, v) => [mix(-2.9 + k * 1.45, -1.45 + k * 1.45, s > 0 ? u : 1 - u),
      2.62 + 1.75 * v + 0.16 * (1 - v) ** 3, s * 2.15 * (1 - v) - 0.05], dye(b, 'thatch', 1.8, k),
      { cols: 4, rows: 6, thick: 0.13,
      tile: surface.thatch, moss: dye(b, 'moss', 1.8), mossy: 0.15 });
  }
  b.sweep([[-3.15, 4.62, -0.05, 0.08], [-2.6, 4.42, -0.05, 0.15], [2.6, 4.42, -0.05, 0.15],
    [3.15, 4.62, -0.05, 0.08]], old, { tile: surface.wood });
  // Hay, more of it on one side, where somebody has slept.
  for (const [x, z, w, h, d] of [[-1.5, -0.8, 1.5, 1.7, 1.4], [-0.5, -1, 1.4, 1.2, 1.1], [1.5, -0.9, 1.3, 0.9, 1.2],
    [-1.4, 0.2, 1.1, 0.7, 0.9]])
    hay(b, x, z, w, h, d);
  b.at(1.95, 0, 0.7, 0.4, () => {
    pole(b, [[0, 0, 0, 0.03], [0.12, 1.7, -0.2, 0.03]], dye(b, 'pale', 2));
    for (const x of [-0.12, 0, 0.12]) bar(b, [0.12 + x, 1.7, -0.2], [0.14 + x * 1.2, 2.1, -0.26], 0.03,
      dye(b, 'iron', 2.4), plain);
  });
}
// A bar across the road, striped so that nobody can say he has not seen it. `open` it points to the sky.
export function tollBar(b, { open = false } = {}) {
  for (const x of [-1.8, 1.8]) {
    const y = ground(b, x, 0);
    b.sweep([[x, y - 0.4, 0, 0.17], [x, y + 1.3, 0, 0.15]], dye(b, 'wood', 1.7), { tile: surface.wood });
    knob(b, dye(b, 'gold', 2.2), x, y + 1.42, 0, 0.26);
    b.rock(x + 0.2, y + 0.06, 0.24, 0.5, 0.4, 0.5, x, dye(b, 'stone', 2), true);
  }
  b.at(-1.8, ground(b, -1.8, 0) + 1.02, 0.22, 0, () => {
    for (let k = 0; k < 9; k++) b.sweep([[-0.6 + k * 0.5, 0, 0, 0.085], [-0.1 + k * 0.5, 0, 0, 0.085]],
      dye(b, k % 2 ? 'linen' : 'cloth', 2.1, k), { tile: surface.wood, sides: 6 });
    b.rock(-0.7, -0.04, 0, 0.46, 0.44, 0.42, 1, dye(b, 'stone', 1.6), true);
    b.at(3, -0.04, 0, 0, () => lantern(b, { size: 0.7, lit: open }));
  }, 1, 0, open ? 1.18 : 0);
}
// A calf made of smoke. Lamps go out when it breathes on them; with a lamp of its own it stays, and is warm.
export function calf(b, { lamp = false } = {}) {
  const skin = dye(b, lamp ? 'ghost' : 'soot', lamp ? 2.2 : 2),
    soft = { tile: plain, sides: 10, rows: 6, tone: (u, v) => 0.7 + 0.45 * v };
  lump(b, skin, 0, 0.78, 0, 0.6, 0.62, 1.15, soft);
  lump(b, skin, 0, 0.9, 0.42, 0.52, 0.56, 0.56, soft);
  b.sweep([[0, 0.98, 0.5, 0.19], [0, 1.2, 0.72, 0.16], [0, 1.2, 0.92, 0.16], [0, 1.06, 1.14, 0.09]], skin,
    { tile: plain, sides: 8 });
  for (const s of [-1, 1]) {
    leaf(b, s * 0.12, 1.32, 0.78, s * 1.5, { long: 0.26, wide: 0.08, rise: 0.4, droop: 0.7, color: skin });
    knob(b, dye(b, 'lamp', 2.7), s * 0.13, 1.23, 0.97, 0.06, glow);
    for (const z of [-0.34, 0.4]) b.sweep([[s * 0.17, 0.7, z, 0.12], [s * 0.18, 0.36, z + 0.03, 0.08],
      [s * 0.18, 0.02, z, 0.065]], skin, { tile: plain, sides: 6 });
  }
  // Where its back should end it goes on for a while as smoke.
  for (let k = 0; k < 6; k++) lump(b, dye(b, lamp ? 'ghost' : 'soot', 2.2 + 0.12 * k), 0.05 * sin(k * 1.4),
    0.94 + 0.1 * k + 0.012 * k * k, -0.4 - 0.12 * k,
    0.44 - 0.06 * k, 0.32 - 0.04 * k, 0.44 - 0.055 * k, soft);
  if (lamp) b.at(0, 1.02, 0.78, 0, () => lantern(b, { size: 0.5 }));
}
// A gate in the wall of a dam: a basin of old masonry, a leaf of oak boards between two iron rails, and a wheel that
// lifts it. `open` the leaf hangs high, and what was behind it comes out below.
export function sluice(b, { open = false } = {}) {
  const wall = { tile: surface.wall, cell: 3 },
    iron = dye(b, 'iron', 1.9),
    level = open ? 0.62 : 1,
    y = ground(b, 0, 0);
  for (const s of [-1, 1]) {
    b.box(dye(b, 'stone', 1.9, s + 2), s * 1.02, y - 0.4, 0, 0.66, 1.86, 0.92, { ...wall, top: [0.6, 0.84] });
    b.box(dye(b, 'stone', 1.7, s + 4), s * 1.08, y - 0.4, -1.2, 0.44, 1.62, 1.6, { ...wall, top: [0.4, 1.56] });
    b.box(dye(b, 'stone', 1.6, s + 6), s * 1.9, y - 0.4, 0, 1.2, 1.2, 0.6, { ...wall, top: [1.02, 0.5] });
    turf(b, s * 1.02, y + 1.45, 0.1, 0.36, 0.1, 0.4);
    // The rails in which the leaf runs, and the posts of the wheel.
    b.box(dye(b, 'wood', 1.7, s + 1), s * 0.74, y + 1.3, 0.1, 0.17, 1.25, 0.2, { tile: surface.wood, cell: 6 });
    bar(b, [s * 0.68, y - 0.1, 0.2], [s * 0.68, y + 1.5, 0.2], 0.07, iron, plain);
  }
  b.box(dye(b, 'stone', 1.7, 9), 0, y - 0.4, -1.98, 2.5, 1.62, 0.44, { ...wall, top: [2.44, 0.4] });
  block(b, dye(b, 'wood', 2), 0, y + 2.46, 0.1, 1.96, 0.2, 0.28);
  // The leaf: five boards and two bands, wet up to where the water stood.
  b.at(0, y + (open ? 0.72 : -0.06), 0.13, 0, () => {
    for (let k = 0; k < 5; k++) b.box(dye(b, 'weathered', 1.7 + 0.25 * (k % 3), k), -0.52 + k * 0.26, 0, 0, 0.25, 1.24,
      0.1, { tile: surface.wood, cell: 5, tone: (u, v) => 0.62 + 0.5 * v });
    for (const h of [0.28, 0.92]) b.box(iron, 0, h, 0.02, 1.34, 0.1, 0.13, { tile: plain });
    bar(b, [0, 1.1, 0], [0, 2.1, 0], 0.09, iron, plain);
  });
  b.at(0, y + 2.16, 0.42, 0, () => wheel(b, { r: 0.42, wide: 0.1, spokes: 6, family: 'bark' }), 1, PI / 2);
  const water = dye(b, 'water', 2.4);
  b.sheet((u, v) => [mix(-0.9, 0.9, u), y + level, mix(0, -1.8, v)], water, frozen, { sub: [6, 6] });
  if (!open) {
    // It has never closed quite tight.
    b.sheet((u, v) => [0.5 + 0.05 * (2 * u - 1), y + 0.3 * (1 - v) + 0.02, 0.24 + 0.1 * v], water, frozen,
      { sub: [1, 2], both: true });
    patch(b, { r: 0.5, long: 0.4, high: 0.03, family: 'water', step: 2.2, tile: frozen, seed: 3 });
    return;
  }
  // Out below the leaf in one bent sheet that breaks up where it strikes the ground, and away over the grass.
  const streaks = (u, v) => 0.86 + 0.16 * sin(23 * u + 2 * v) + 0.1 * sin(41 * u - v);
  b.sheet((u, v) => {
    const wide = 0.6 + 0.16 * v * v;
    return [(2 * u - 1) * wide, y + 0.03 + 0.64 * (1 - v ** 2.4) + 0.03 * sin(19 * u) * v, 0.12 + 1.08 * v ** 0.8];
  }, dye(b, 'water', 2.8), frozen, { sub: [14, 8], both: true, tone: (u, v) => streaks(u, v) * (0.95 + 0.5 * v) });
  b.sheet((u, v) => {
    const x = (1 - 2 * u) * (0.7 + 0.62 * v ** 0.7);
    return [x, ground(b, x, 1 + 1.9 * v) + 0.06 * (1 - v) + 0.05 - 0.09 * abs(2 * u - 1) ** 3,
      0.95 + 1.9 * v + 0.16 * sin(9 * u) * v];
  }, dye(b, 'water', 2.4), frozen, { sub: [14, 8], tone: (u, v) => streaks(u, v) * (1.35 - 0.55 * v) });
  for (let k = 0; k < 17; k++) {
    const x = ((k % 9) - 4) * 0.19 + 0.05 * sin(k * 5),
      far = k > 8 ? 0.2 : 0;
    lump(b, dye(b, 'linen', 2.75, k), x, y + 0.03, 1.17 + far + 0.07 * sin(k * 2.3), 0.3 - far * 0.5,
      (0.24 - far * 0.6) * (0.7 + 0.3 * sin(k * 1.9)), 0.2, { sides: 7, rows: 3, tone: (u, v) => 0.8 + 0.4 * v });
  }
}
// A sheaf of corn as reapers leave it: wide at the foot, tied in the middle, and the ears hang over at the top.
export function sheaf(b, { high = 1.5, r = 0.4, tied = true } = {}) {
  const girth = (v) => r * ((tied ? 0.4 : 0.66) + 1.35 * abs(v - 0.5) ** 1.3),
    straw = [2.2, 2.7, 3.1].map((tone, k) => dye(b, 'straw', tone, k)),
    ears = [1.9, 2.3].map((tone, k) => dye(b, 'gold', tone, k));
  b.sheet((u, v) => {
    const w = girth(v * 0.8) * (0.92 + 0.06 * sin(17 * u * tau));
    return [w * sin(u * tau), high * 0.8 * v, w * cos(u * tau)];
  }, straw[0], plain, { sub: [34, 3], tone: (u, v) => (0.42 + 0.5 * v) * (1 + 0.3 * sin(17 * u * tau)) });
  for (let k = 0; k < 46; k++) {
    const a = k * 2.4,
      far = 0.3 + 0.7 * ((k % 5) / 4),
      top = high * (1.02 - 0.2 * far + 0.05 * sin(k * 5.1)),
      out = girth(0.95) * far,
      nod = 0.1 + 0.06 * far,
      at = (w, y, size) => [w * sin(a), y, w * cos(a), size];
    if (far > 0.6) b.sweep([at(girth(0) * 1.04, -0.02, 0.02), at(girth(0.5) * 1.02, high * 0.5, 0.016), at(out, top, 0.012)],
      straw[k % 3], { tile: plain, sides: 3 });
    b.sweep([at(out, top - 0.03, 0.01), at(out + nod * 0.25, top + 0.07, 0.042), at(out + nod * 0.75, top + 0.12, 0.036),
      at(out + nod * 1.5, top + 0.08, 0.004)], ears[k % 2], { tile: plain, sides: 5, tone: (u, v) => 0.8 + 0.4 * v });
  }
  if (tied) hoop(b, dye(b, 'cloth', 2.1), high * 0.5, r * 0.2, r * 0.5, 0.09, { sides: 12, tile: plain });
}
// Flagstones that were laid over something. Between them it is a little lighter than it should be.
export function warmFlags(b) {
  const y = ground(b, 0, 0);
  b.sheet((u, v) => [mix(-0.8, 0.8, u), y + 0.08, mix(0.8, -0.8, v)], dye(b, 'lamp', 1.8), glow, { sub: [2, 2] });
  [[-0.46, -0.44, 0.78, 0.74, 0], [0.45, -0.46, 0.74, 0.7, 0.1], [-0.44, 0.45, 0.74, 0.74, -0.06],
    [0.47, 0.44, 0.78, 0.76, 0.04]].forEach(([x, z, w, d, turn], k) => b.at(x, y - 0.1, z, turn, () =>
    b.box(dye(b, 'stone', 1.8 + 0.2 * (k % 2), k), 0, 0, 0, w, 0.24 + 0.03 * (k % 3), d,
      { tile: surface.rock, cell: 4, top: [w * 0.93, d * 0.93] }), 1, k === 3 ? -0.05 : 0, k === 1 ? 0.04 : 0));
  // Dust that has just jumped, and has not come down yet.
  for (let k = 0; k < 7; k++) knob(b, dye(b, 'lamp', 2.3), 0.55 * sin(k * 2.4), y + 0.3 + 0.11 * k, 0.5 * cos(k * 2.4),
    0.022 + 0.006 * (k % 3), glow);
}
