// The beacon on Candle Tor. For a thousand years the wardens burnt tallow here, and what ran over has set on
// the rock, so that the tor has become a candle: in a dish of iron, with a ring as if a giant might come and
// carry it. When the tale begins it is cold. The hero lights it. 71 m to the wick, 95 m with its flame; the
// stair begins at +z, on the side of the road.
import { shade } from '../palette.js';
import {
  abs, bar, cos, floor, glow, ground, hypot, knob, lump, max, min, mix, PI, plain, radiusAt, ring, sin,
  skirt, smooth, sqrt, stairway, stepUnder, storeys, surface, tau, tower,
} from './kit.js';

const land = 'larkmoor';
const dish = 22,
  brim = 65;
const axis = (y) => [1.6 * sin(y * 0.06) - 2.6 * smooth(y, 20, 62), 1.2 * sin(y * 0.05 + 1)];
const spot = tower(axis);
// The rock: four great blocks, none of them level: [height, radius, tilt, towards].
const blocks = [[-9, 18.2, 0, 0], [6.5, 15.6, 1.1, 0.6], [12, 13.6, 1.5, 3.4], [17.8, 12.2, 0.9, 1.9],
  [dish + 0.6, 11.4, 0, 0]];
const joint = (k, a) => blocks[k][0] + blocks[k][2] * cos(a - blocks[k][3]);
const corners = (k, a) => 1 + 0.075 * cos(3 * a + k * 2.4) + 0.06 * cos(5 * a - k * 1.7) +
  0.022 * cos(11 * a + k);
const foot = (y) => radiusAt(blocks.map(([h, r]) => [h, r]), y) * 1.02;
const column = [[dish - 3, 10.4], [30, 9.4], [44, 8.5], [58, 8], [62.5, 8.5], [brim, 9]];
// Tallow runs: [angle, how far down it came, half width].
const runs = [[0.35, 28, 0.3], [0.95, 42, 0.22], [1.5, 26, 0.34], [2.15, 48, 0.25], [2.75, 31, 0.3],
  [3.35, 51, 0.24], [3.9, 27, 0.32], [4.5, 39, 0.24], [5.05, 25, 0.33], [5.65, 45, 0.26]];
const gap = (a, b) => abs(((a - b + 3 * PI + tau) % tau) - PI);
function tallow(y, a) {
  // How thick the wax lies here, and 0 where it never came.
  let thick = 0.35 + 0.2 * sin(a * 5 + y * 0.1);
  for (const [q, end, w] of runs) {
    const d = gap(a + 0.035 * sin(y * 0.3 + q * 5), q) / (w * mix(0.82, 1.12, smooth(y, end + 9, end)));
    if (d >= 1) continue;
    const below = smooth(y, end - 2.6, end + 0.8),
      drop = 1 + 0.75 * smooth(abs(y - end - 1.8), 3.4, 0);
    thick = max(thick, 1.7 * sqrt(1 - d * d) * drop * below);
  }
  return thick;
}
export const stairs = [
  { spot, axis, wall: (y) => foot(y) * 0.98, from: [0.2, 0], to: [0.2 + 4.9, dish + 0.6], wide: 2.6 },
  { spot, axis, wall: (y) => radiusAt(column, y) + 1.1, from: [0.5, dish + 0.6], to: [0.5 + 8.4, brim - 1.4],
    wide: 1.9 },
];

export function* candle(b, fine = true) {
  const rock = [1.4, 2.1, 1.7, 2.3].map((s) => shade(land, 'rock', s)),
    wax = shade('made', 'bone', 2.8),
    iron = shade('made', 'iron', 2.2),
    gold = shade('made', 'gold', 2.1);
  const tor = (scale, seed, from, to) => {
    for (let k = from; k < to; k++) {
      // Every block has a waist where it meets the next, so that the joint lies in shadow and never gapes.
      const rows = fine ? [[0, 0.8], [0.03, 0.97], [0.3, 1.04], [0.72, 1.01], [0.95, 0.9], [1.02, 0.6]]
        : [[0, 0.9], [0.4, 1.04], [1, 0.88], [1.02, 0.6]];
      for (let j = 0; j + 1 < rows.length; j++)
        b.sheet((u, v) => {
          const a = u * tau,
            t = mix(rows[j][0], rows[j + 1][0], v);
          return spot(scale[1] * mix(joint(k, a + seed), joint(k + 1, a + seed), t), a,
            scale[0] * blocks[k][1] * corners(k, a + seed) * mix(rows[j][1], rows[j + 1][1], v));
        }, rock[(k + seed) % 4 | 0], surface.rock, {
          across: fine ? 9 : 6, sub: [fine ? 3 : 2, 1],
            crop: [0.03, rows[j][0] * 0.9 + 0.02, 0.97, rows[j + 1][0] * 0.9 + 0.06],
          tone: (u, v) => (j === 0 ? mix(0.36, 0.7, v) : j === rows.length - 2 ? 1.12
            : 0.98 + 0.08 * sin(u * 40)) * mix(0.8, 1.05, k / 3),
        });
    }
  };
  tor([1, 1], 0, 0, 4);
  yield;
  // Two lesser tors lean on the great one, both low enough for the stair to pass above them.
  for (const [a, out, s, h, n] of [[1.75, 17.6, 0.42, 0.22, 2], [4.7, 16.6, 0.5, 0.86, 1]])
    b.at(out * sin(a), 0, out * cos(a), a, () => tor([s, h], n, 0, fine ? 4 : 3), 1, 0.05);

  yield;
  // The candle. Where wax is thin one feels the rock behind it; the runs shine.
  // Nothing here takes longer to draw, so it grows in bands from the dish to the brim.
  const bands = fine ? 4 : 1;
  for (let k = 0; k < bands; k++) {
    const up = (v) => (k + v) / bands;
    b.sheet((u, v) => {
      const a = u * tau,
        y = mix(dish - 1, brim + 0.5 * sin(a * 3) + 0.35 * sin(a * 7 + 1), up(v));
      return spot(y, a, radiusAt(column, min(y, brim)) + tallow(y, a));
    }, wax, plain, {
      sub: fine ? [48, 6] : [14, 7],
      tone: (u, v) => mix(0.5, 1.02, smooth(tallow(mix(dish - 1, brim, up(v)), u * tau), 0.1, 1.9)) *
        mix(0.72, 1.06, smooth(up(v), 0, 0.8)),
    });
    yield;
  }
  // The hollow at the top holds a pool that has set as clear as honey.
  b.sheet((u, v) => {
    const a = u * tau;
    return spot(mix(brim + 0.5 * sin(a * 3) + 0.35 * sin(a * 7 + 1), brim - 2, v), a, mix(9.5, 6.6, v));
  }, wax, plain, { sub: [fine ? 24 : 10, 1], tone: (u, v) => 1.1 - 0.3 * v });
  ring(b, spot, shade('made', 'straw', 2.2), brim - 2, 0, 6.7,
    { tile: plain, sides: fine ? 20 : 8, cell: 40 });
  // The wick: a ship's mast wound with rope, burnt black, bent as wicks are.
  const [wx, wz] = axis(brim);
  b.sweep([[wx, brim - 3, wz, 1], [wx + 0.3, brim + 3, wz, 0.95], [wx + 1.4, brim + 7, wz + 0.3, 0.85],
    [wx + 3.2, brim + 9.6, wz + 0.6, 0.6], [wx + 4.3, brim + 10.4, wz + 0.8, 0.2]],
    shade('made', 'soot', 1.6), { tile: surface.bark, sides: fine ? 7 : 4 });

  yield;
  holder(b, fine, iron, gold);
  if (!fine) {
    const [way] = stairs;
    b.sheet((u, v) => {
      const y = mix(way.from[1], way.to[1], v);
      return spot(mix(y - 2.8, y + 0.9, u), mix(way.from[0], way.to[0], v), foot(y) + 2.9);
    }, rock[1], surface.rock, { rise: 9, both: true, tone: () => 1.1 });
    return;
  }
  yield;
  yield* climb(b, rock);
  yield;
  warden(b, rock, wax, iron, gold);
  // Blocks that the frost has broken off lie about the foot in a half circle, large beside small.
  for (const [a, r, s] of [[0.95, 24, 4.6], [1.3, 27.5, 2.2], [2.7, 23, 3.4], [3.2, 26.5, 5], [3.6, 29, 2.4],
    [5.4, 24, 2.6], [5.75, 28, 1.7]])
    b.rock(r * sin(a), s * 0.12 + ground(b, r * sin(a), r * cos(a)), r * cos(a), s * 1.35, s, s * 1.1, a * 3,
      rock[floor(a) % 4], true);
  yield;
  skirt(b, spot, shade(land, 'moss', 1.8), 18.6,
    { tile: surface.grass, seed: 2, high: 1.3, wide: 4.5, from: 0.5, to: tau - 0.1 });
}
// A dish of iron between rock and wax, with a gilded lip, eight straps and the ring to lift it by.
function holder(b, fine, iron, gold) {
  const [cx, cz] = axis(dish),
    sides = fine ? 28 : 12,
    metal = fine ? surface.armor : plain,
    gilt = fine ? surface.gold : plain;
  b.drum(iron, cx, cz, [[dish - 2.4, 11], [dish - 0.4, 14.4], [dish + 1.1, 16.4]],
    { tile: metal, sides, across: fine ? 14 : 6, tone: (u, v) => 0.75 + 0.45 * v });
  b.drum(gold, cx, cz, [[dish + 0.7, 16.5], [dish + 1.9, 17], [dish + 2.2, 16.6], [dish + 1.4, 15.9]],
    { tile: gilt, sides, across: fine ? 14 : 6, tone: fine ? undefined : () => 0.85 });
  b.sheet((u, v) => [cx + mix(16, 8, v) * sin(u * tau), mix(dish + 1.5, dish + 0.6, v),
    cz + mix(16, 8, v) * cos(u * tau)], iron, metal, { across: fine ? 14 : 6, sub: [2, 1], tone: () => 0.8 });
  // The ring stands out on one side, as tall as a gate.
  const a = 1.95,
    n = fine ? 16 : 9,
    loop = Array.from({ length: n + 1 }, (_, i) => {
      const q = -PI / 2 + (i / n) * tau * 0.98;
      return [cx + (22.4 + 6.2 * sin(q)) * sin(a), dish - 1 + 6.2 * cos(q),
        cz + (22.4 + 6.2 * sin(q)) * cos(a), 1.15];
    });
  b.sweep(loop, gold, { tile: gilt, sides: fine ? 6 : 4, hint: [cos(a), 0, -sin(a)] });
  if (!fine) return;
  for (let i = 0; i < 9; i++) {
    const q = (i / 9) * tau + 0.3,
      p = (r, y, w) => [cx + r * sin(q), y, cz + r * cos(q), w];
    b.sweep([p(14.6, dish - 9, 0.12), p(14.8, dish - 6.5, 0.6), p(14.7, dish - 2, 0.62),
      p(16.9, dish + 1.2, 0.5)], gold, { tile: surface.gold, hint: [cos(q), 0, -sin(q)] });
    knob(b, gold, ...p(17, dish + 2.2).slice(0, 3), 1.9);
  }
  // A band with the suns of the wardens holds the wax together below the brim.
  const [bx, bz] = axis(brim - 7);
  b.drum(iron, bx, bz, [[brim - 8, 10.1], [brim - 7.8, 10.5], [brim - 5.6, 10.5], [brim - 5.4, 10.1]],
    { tile: surface.armor, sides: 28, across: 14 });
  for (let i = 0; i < 8; i++) {
    const q = (i / 8) * tau;
    b.at(bx + 10.4 * sin(q), brim - 6.7, bz + 10.4 * cos(q), q,
      () => b.drum(gold, 0, 0, [[0, 1.5], [0.4, 1.2], [0.75, 0.02]], { tile: surface.gold, sides: 9 }), 1,
      PI / 2);
  }
}
function* climb(b, rock) {
  const oak = shade('made', 'wood', 1.6),
    lamp = (x, y, z) => {
      b.box(shade('made', 'lamp', 2.2), x, y, z, 0.42, 0.64, 0.42, { tile: glow });
      b.light(x, y + 0.3, z, shade('made', 'lamp', 1.4));
    };
  const rail = (s, posts, every) => (at) => {
    for (let i = 0; i <= posts; i++) {
      const [x, y, z] = at(i / posts, s.wide, 0);
      bar(b, [x, y - 0.4, z], [x, y + 1.25, z], 0.36, oak);
      if (i % every === 2) lamp(x, y + 1.3, z);
      if (i === posts) continue;
      const q = at((i + 1) / posts, s.wide, 0),
        m = at((i + 0.5) / posts, s.wide, 0);
      b.sweep([[x, y + 1.1, z, 0.08], [m[0], m[1] + 0.8, m[2], 0.08], [q[0], q[1] + 1.1, q[2], 0.08]],
        shade('made', 'rope', 1.9), { tile: surface.leather, sides: 3 });
    }
  };
  const [low, high] = stairs;
  stairway(b, low, { stone: rock[1], step: rock[3], tile: surface.rock, band: [0.1, 1.9, 4.6], parts: 22,
    rise: 0.36, crop: [0.05, 0.3, 0.95, 0.9], rail: rail(low, 18, 6) });
  yield;
  stairway(b, high, { stone: oak, step: shade('made', 'pale', 1.7), tile: surface.wood,
    band: [0.12, 0.6, 2.4], parts: 26, rise: 0.4, rail: rail(high, 24, 8) });
}
// The gate at the first step: two posts under caps of wax, a chain nobody has unlocked for years, the wood.
function warden(b, rock, wax, iron, gold) {
  for (const s of [-1, 1]) {
    const x = 1.6 + s * 3.4;
    b.box(rock[3], x, -1.6, 24.4, 2.1, 6.4, 2.1, { tile: surface.rock, top: [1.4, 1.4], cell: 3 });
    b.box(gold, x, 4.7, 24.4, 1.7, 0.5, 1.7, { tile: surface.gold, cell: 4 });
    lump(b, wax, x, 5.7, 24.4, 1.3, 1.6, 1.3);
    b.box(shade('made', 'soot', 1), x, 6.3, 24.4, 0.16, 0.6, 0.16, { tile: plain });
  }
  b.sweep([[-1, 3.8, 24.5, 0.14], [1.6, 2.2, 24.7, 0.14], [4.2, 3.8, 24.5, 0.14]], iron,
    { tile: surface.armor });
  // Split trunks, stacked by the last warden and grown over since.
  for (let i = 0; i < 6; i++) {
    const [r, k] = i < 3 ? [0, i] : i < 5 ? [1, i - 2.5] : [2, 1];
    b.sweep([[-9.5, 0.3 + r * 1.05, 21 + k * 1.3 - 1, 0.62],
      [-4.6, 0.3 + r * 1.05, 22.4 + k * 1.3 - 1, 0.58]], shade('made', 'bark', 1.6 + 0.3 * (i % 2)),
      { tile: surface.bark, sides: 7 });
  }
}
// Where the flame stands in the frame of the tor, and how tall it is.
const [fx, fz] = axis(brim);
export const candleShape = {
  name: 'The beacon on Candle Tor', kind: 'candle', high: 95, r: 30,
  flame: [fx + 1.6, brim + 4.2, fz + 0.3, 30],
  solids: [
    ...storeys(axis, (y) => foot(y) * 0.98, 0, dish - 1, 4),
    ...storeys(axis, (y) => radiusAt(column, y) + 1.1, dish + 0.6, brim - 3, 6),
    [17.3, -3.2, 6.6, 0, 3.6], [-16.6, 0, 8, 0, 15],
    [-1.8, 24.4, 1.4, 0, 6], [5, 24.4, 1.4, 0, 6], [-7, 22, 1.8, 0, 2],
  ],
  worn: [[1.6, 26, 5], [2, 33, 3.4]],
  look: [0, 44, 0],
};
export function footing(x, y, z) {
  const step = stepUnder(stairs, x, y, z);
  if (step !== null) return step;
  const [cx, cz] = axis(dish),
    out = hypot(x - cx, z - cz);
  if (abs(y - dish - 1) < 1.3 && out > 10.8 && out < 16) return dish + 0.9;
  return abs(y - brim + 2) < 1.6 && out < 6.6 ? brim - 2 : null;
}
