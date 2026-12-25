// The tall works that stand in the middle of a village square and are seen from every road into it: a well house, a
// ship's mast, a bell tower, a ring of stones. They stand on a dais within a ring of benches (works/pavings.js), so
// below two and a half metres they reach no further than two metres from their axis, and higher up they hang over
// the heads of those who sit there. All face +z, towards the road that comes from Bellwick.
import { FRUIT } from '../tables/villages.js';
import { skull } from '../furniture.js';
import { totem as totemPole } from './wayside.js';
import { frozen } from '../masonry.js';
import { arch, bar, cos, glow, hypot, knob, lump, max, mix, PI, plain, sin, surface, tau } from './kit.js';
import { block, blossom, dye, hoop, jug, lantern, pole } from './things.js';
import { garland, hipped, lattice } from './abodes.js';

export const turn = (k, n, fn, b, off = 0) => b.at(0, 0, 0, ((k + off) * tau) / n, fn);
export const circle = (r, h, w, n = 24) => Array.from({ length: n + 1 }, (_, k) => [r * sin((k * tau) / n), h,
  r * cos((k * tau) / n), w]);
// A roof of `n` slopes over a ring of posts. It hangs like a bell, and its corners lift.
export function tent(b, { n, r, r1 = 0.1, eave, top, lift = 0.35, color, trim, gilt, tile, cols = 6, rows = 6, off = 0 }) {
  const half = PI / n;
  for (let k = 0; k < n; k++) turn(k, n, () => {
    const at = (drop) => (u, v) => {
      const l = 2 * u - 1,
        out = mix(r, r1, v);
      return [l * out * sin(half), eave + (top - eave) * (0.42 * v + 0.58 * v ** 2.2)
        + lift * Math.abs(l) ** 3 * (1 - v) ** 2 - drop, out * cos(half)];
    };
    b.shingles(at(0), color, { cols, rows, thick: 0.1, tile, ragged: 0.12, mossy: 0.05 });
    b.sheet(at(0.12), trim, surface.wood, { sub: [4, 3], flip: true, tone: () => 0.62 });
    b.sweep(Array.from({ length: 7 }, (_, i) => {
      const p = at(0.03)(i / 6, 0);
      return [p[0], p[1], p[2] + 0.02, 0.07];
    }), trim, { tile: surface.wood, hint: [0, 1, 0] });
    const ridge = Array.from({ length: 7 }, (_, i) => {
        const p = at(-0.09)(1, i / 6);
        return [p[0], p[1], p[2], 0.075];
      }),
      [x, y, z] = ridge[0],
      far = hypot(x, z);
    ridge.unshift([x + (0.34 * x) / far, y + 0.3, z + (0.34 * z) / far, 0.02], [x + (0.2 * x) / far, y + 0.07,
      z + (0.2 * z) / far, 0.055]);
    b.sweep(ridge, gilt ?? trim, { tile: gilt ? surface.gold : surface.wood, sides: 5 });
    if (gilt) knob(b, gilt, x + (0.36 * x) / far, y + 0.36, z + (0.36 * z) / far, 0.14);
  }, b, off);
}
// Roses up a post, or whatever climbs in this land.
export function climber(b, x, z, high, seed, families = ['accent', 'petal']) {
  garland(b, (u) => [x + 0.13 * sin(u * 14 + seed), 0.1 + high * u, z + 0.13 * cos(u * 14 + seed)], Math.round(high * 15),
    ['moss', 'leaf', 'moss'], 0.24);
  for (let k = 0; k < high * 3.4; k++) {
    const a = k * 2.4 + seed;
    blossom(b, x + 0.2 * sin(a), 0.35 + k * 0.29, z + 0.2 * cos(a), 0.15, dye(b, families[k % 2], 2.1, k), dye(b, 'gold', 2.4),
      [sin(a), 0.3, cos(a)]);
  }
}
// A basket of flowers on three cords.
export function hangingBasket(b, x, y, z, seed = 0) {
  for (let k = 0; k < 3; k++) {
    const a = (k * tau) / 3;
    bar(b, [x, y, z], [x + 0.24 * sin(a), y - 0.55, z + 0.24 * cos(a)], 0.022, dye(b, 'rope', 1.8), plain);
  }
  b.drum(dye(b, 'straw', 1.5), x, z, [[y - 0.86, 0.1], [y - 0.72, 0.24], [y - 0.55, 0.28]], { sides: 8, across: 2,
    tile: surface.hair });
  lump(b, dye(b, 'moss', 1.8), x, y - 0.5, z, 0.62, 0.3, 0.62, { tile: surface.leaves, sides: 8, rows: 4 });
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4 + seed;
    blossom(b, x + 0.27 * sin(a), y - 0.44 - 0.05 * (k % 3), z + 0.27 * cos(a), 0.13, dye(b, ['accent', 'petal', 'gold'][(k
      + seed) % 3], 2.2, k), dye(b, 'gold', 2.4), [sin(a), 0.5, cos(a)]);
  }
}
export const chain = (b, p, q, color, links) => {
  for (let k = 0; k < links; k++) {
    const t = (k + 0.5) / links;
    b.at(mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t), k % 2 ? 0 : PI / 2, () =>
      b.sweep(Array.from({ length: 7 }, (_, j) => [0.075 * sin((j * tau) / 6), 0.14 * cos((j * tau) / 6), 0, 0.026]),
        color, { tile: plain, sides: 4 }));
  }
};
const pond = (b, r, h, color) => b.sheet((u, v) => [r * v * sin(u * tau), h, r * v * cos(u * tau)], color, frozen,
  { sub: [18, 2], tone: (u, v) => 1.2 - 0.45 * v });

export const middles = {
  // ——— Green hills ——— A well under a house of its own, with a lamp in its attic and a cock that knows the wind.
  wellHouse(b) {
    const n = 8,
      wood = dye(b, 'wood', 1.8),
      pale = dye(b, 'pale', 1.9),
      gold = dye(b, 'gold', 2.2),
      roof = b.look.roof;
    b.drum(dye(b, 'stone', 1.9), 0, 0, [[-0.05, 1.12], [0.12, 1.04], [0.74, 0.96]], { sides: 16, across: 6, tile: surface.wall });
    hoop(b, dye(b, 'stone', 2.6), 0.8, 0.68, 1.1, 0.18, { tile: surface.wall, sides: 16 });
    pond(b, 0.72, 0.5, dye(b, 'water', 2.2));
    pole(b, [[-1.72, 1.75, 0, 0.09], [1.72, 1.75, 0, 0.09]], pale);
    bar(b, [0.12, 1.72, 0.06], [0.12, 1.25, 0.06], 0.05, dye(b, 'rope', 2), plain);
    b.drum(dye(b, 'pale', 2.1), 0.12, 0.06, [[0.92, 0.17], [1.26, 0.23]], { tile: surface.wood, sides: 9 });
    for (let k = 0; k < n; k++) turn(k, n, () => {
      const [x, z] = [0, 1.82];
      b.drum(dye(b, 'stone', 2.3), x, z, [[-0.05, 0.26], [0.34, 0.21], [0.4, 0.24], [0.44, 0.15]], { sides: 8, across: 3,
        tile: surface.wall });
      pole(b, [[x, 0.4, z, 0.13], [x, 1.7, z, 0.105], [x, 3.2, z, 0.12]], wood, { sides: 8 });
      for (const h of [0.55, 2.55]) b.drum(gold, x, z, [[h, 0.145], [h + 0.09, 0.145]], { sides: 8, across: 2, tile: surface.gold });
      if (k % 2) climber(b, x, z, 2.7, k * 2);
      // Carved brackets make an arch from post to post.
      const far = 1.82 * sin(PI / n);
      b.at(0, 0, 0, PI / n, () => {
        const w = 1.82 * cos(PI / n);
        b.sweep(Array.from({ length: 9 }, (_, i) => {
          const t = (i / 8) * 2 - 1;
          return [far * t, 3.02 - 0.5 * Math.abs(t) ** 2.4, w, 0.055 + 0.03 * Math.abs(t)];
        }), pale, { tile: surface.wood, hint: [0, 0, 1] });
        bar(b, [-far - 0.05, 3.2, w], [far + 0.05, 3.2, w], 0.2, wood);
        knob(b, gold, 0, 2.93, w + 0.03, 0.17);
        if (k % 2) b.at(0, 2.95, w + 0.55, 0, () => lantern(b, { size: 0.95 }));
        else hangingBasket(b, 0, 2.95, w + 0.5, k);
      });
    }, b, 0.5);
    tent(b, { n, r: 2.85, r1: 0.8, eave: 3.22, top: 5, lift: 0.3, color: roof, trim: dye(b, 'wood', 1.3), gilt: gold, cols: 6,
      rows: 7 });
    // The attic: eight little panes, lit from within.
    b.drum(b.look.plaster, 0, 0, [[4.8, 0.86], [5.75, 0.82]], { sides: 8, across: 8, tile: surface.plaster });
    for (let k = 0; k < n; k++) turn(k, n, () => {
      b.at(0, 5, 0.79, 0, () => lattice(b, 0.42, 0.58, { frame: wood, light: dye(b, 'lamp', 2), cols: 2, rows: 2 }));
      bar(b, [0.33, 4.85, 0.8], [0.32, 5.8, 0.76], 0.1, wood);
    }, b);
    b.light(0, 5.3, 1.1, dye(b, 'lamp', 1.8));
    tent(b, { n, r: 1.42, eave: 5.72, top: 7.35, lift: 0.2, color: roof, trim: dye(b, 'wood', 1.3), gilt: gold, cols: 4, rows: 5 });
    b.drum(gold, 0, 0, [[7.1, 0.16], [7.3, 0.26], [7.5, 0.1], [7.7, 0.15], [7.8, 0.05], [8.35, 0.035]], { sides: 9, across: 3,
      tile: surface.gold });
    // The weathercock.
    b.at(0, 8.3, 0, 0.7, () => {
      bar(b, [-0.75, 0, 0], [0.75, 0, 0], 0.06, gold, surface.gold);
      b.sweep([[0.42, 0.62, 0, 0.05], [0.34, 0.5, 0, 0.12], [0.1, 0.3, 0, 0.2], [-0.16, 0.3, 0, 0.15], [-0.4, 0.55, 0, 0.09],
        [-0.42, 0.85, 0, 0.02]], gold, { tile: surface.gold, sides: 7, squash: 0.5 });
      for (let k = 0; k < 4; k++) b.sweep([[-0.2, 0.35, 0, 0.05], [-0.5 - 0.06 * k, 0.55 + 0.1 * k, 0, 0.05], [-0.72 + 0.1 * k,
        0.42 + 0.22 * k, 0, 0.012]], dye(b, k % 2 ? 'gold' : 'brass', 2.1), { tile: surface.gold, sides: 4 });
      b.sweep([[0.3, 0.68, 0, 0.03], [0.4, 0.8, 0, 0.06], [0.5, 0.72, 0, 0.02]], dye(b, 'fruit', 1.7), { tile: plain });
      b.sweep([[0.45, 0.6, 0, 0.045], [0.6, 0.56, 0, 0.008]], dye(b, 'brass', 1.8), { tile: plain });
    });
  },
  // ——— Lark moor ——— Three gates of stone that were here before anybody, and a fire between them.
  henge(b) {
    [[0, 5.9, 0], [1, 4.4, 0.06], [2, 4.6, -0.05]].forEach(([k, h, lean]) => b.at(0, 0, 0, PI + (k * tau) / 3, () =>
      b.at(0, 0, 1.5, 0, () => {
        const stone = dye(b, 'rock', 2, k + 1),
          upright = (x, w, seed) => {
            b.sheet((u, v) => {
              const a = u * tau,
                t = 1 - 0.2 * v,
                q = 1 / max(Math.abs(sin(a)), Math.abs(cos(a))) ** 0.7;
              return [x + w * t * q * sin(a) * (1 + 0.06 * sin(v * 7 + seed)), -0.1 + (h + 0.1) * v,
                0.36 * t * q * cos(a) * (1 + 0.08 * sin(v * 9 + seed * 2)) + lean * h * v];
            }, dye(b, 'rock', 2 + 0.15 * (seed % 3), seed), surface.rock, { across: 2, rise: 2, sub: [6, 3],
              tone: (u, v) => 0.8 + 0.25 * v });
            // Spirals cut long ago, and still full of light.
            b.sweep(Array.from({ length: 24 }, (_, j) => {
              const a = j * 0.6 * (seed % 2 ? 1 : -1),
                r = 0.03 + 0.0135 * j;
              return [x + r * sin(a), h * 0.55 + r * cos(a), 0.39 + lean * h * 0.55, 0.026];
            }), dye(b, 'magic', 2), { tile: glow, sides: 4 });
          };
        upright(-0.86, 0.38, k * 2 + 1);
        upright(0.86, 0.36, k * 2 + 2);
        b.at(0, h - 0.12, lean * h, 0, () => b.rock(0, 0.36, 0, 2.95, 0.86, 0.95, 0.02, stone, false, surface.rock), 1, 0,
          0.03 * (k - 1));
        // Moss and heather lie on the lintel, and ribbons of those who were married under it hang down.
        lump(b, dye(b, 'moss', 1.8), 0.3, h + 0.62, lean * h, 1.7, 0.3, 0.7, { tile: surface.moss, sides: 9, rows: 4 });
        garland(b, (u) => [mix(-1.35, 1.35, u), h + 0.02 - 0.45 * sin(PI * u), 0.5 + lean * h], 34, ['accent', 'leaf', 'petal'],
          0.24);
        for (let j = 0; j < 7; j++) b.sheet((u, v) => [mix(-0.42, 0.42, j / 6) + (u - 0.5) * 0.11 + 0.05 * sin(v * 4 + j),
          h - 0.25 - (0.9 + 0.35 * (j % 3)) * v, 0.1 + 0.12 * v * sin(j)],
          [b.look.cloth, dye(b, 'gold', 2.3), dye(b, 'linen', 2.6), dye(b, 'cloth', 2)][j % 4], surface.fabric,
          { sub: [1, 4], both: true });
      })));
    b.sheltered(() => {
      b.drum(dye(b, 'rock', 1.7), 0, 0, [[-0.05, 0.86], [0.3, 0.8], [0.34, 0.6], [0.16, 0.55]], { sides: 10, across: 5,
        tile: surface.wall });
      for (let k = 0; k < 6; k++) b.sweep([[0.5 * sin(k * 1.05), 0.2, 0.5 * cos(k * 1.05), 0.09], [0, 0.95, 0, 0.07]],
        dye(b, 'bark', 0.8), { tile: surface.bark, sides: 5 });
      b.fire(0, 0.24, 0, 1.25);
      b.light(0, 1.3, 0, dye(b, 'lamp', 1.5));
    });
  },
  // ——— Mist fen ——— A heron of bent willow, three times as tall as a man, holds the lamp for those who are late.
  heron(b) {
    b.drum(dye(b, 'wood', 1.5), 0, 0, [[-0.1, 1.95], [0.42, 1.9], [0.54, 1.96], [0.55, 1.62], [0.2, 1.56]],
      { sides: 16, across: 9, tile: surface.wood });
    b.sweep(circle(1.8, 0.58, 0.1, 18), dye(b, 'straw', 1.9), { tile: surface.hair, hint: [0, 1, 0], sides: 6 });
    pond(b, 1.62, 0.36, dye(b, 'water', 2.2));
    for (const [x, z, r] of [[0.95, 0.75, 0.36], [-0.95, 0.7, 0.42], [-0.7, -1, 0.36], [1.05, -0.65, 0.3]]) {
      b.sheet((u, v) => [x + r * v * sin(0.4 + u * 5.6), 0.39, z + r * v * cos(0.4 + u * 5.6)], dye(b, 'leaf', 2), plain,
        { sub: [10, 1], tone: (u, v) => 0.8 + 0.3 * v });
      blossom(b, x + 0.05, 0.45, z, 0.19, dye(b, 'petal', 2.4), dye(b, 'gold', 2.4), [0, 1, 0.1], 7);
    }
    for (const [x, z, s] of [[0.2, 1.05, 1], [-1.2, -0.2, 0.8], [0.6, -1.15, 0.85]]) b.at(x, 0.38, z, x, () => {
      b.drum(dye(b, 'leaf', 1.7), 0, 0, [[0, 0.3], [0.08, 0.4], [0.09, 0.05]], { sides: 8, across: 2, tile: plain });
      b.drum(dye(b, 'lamp', 2.3), 0, 0, [[0.06, 0.16], [0.24, 0.2], [0.44, 0.11], [0.5, 0.02]], { sides: 8, across: 8,
        tile: glow, tone: (u, v) => 0.95 - 0.35 * v });
      b.light(0, 0.35, 0);
    }, s);
    const reed = dye(b, 'pale', 2),
      dark = dye(b, 'bark', 1.8);
    b.at(0, 0, -0.35, 0, () => {
      for (const s of [-1, 1]) pole(b, [[s * 0.2, 0.1, 0.05, 0.07], [s * 0.23, 1.1, -0.1, 0.055], [s * 0.21, 1.25, -0.12, 0.075],
        [s * 0.14, 2.2, 0, 0.075]], dark, { tile: surface.bark });
      b.sweep([[0, 1.85, -1.45, 0.03], [0, 2.1, -0.85, 0.22], [0, 2.4, -0.15, 0.46], [0, 2.7, 0.42, 0.33], [0, 3.2, 0.7, 0.17],
        [0, 3.85, 0.42, 0.12], [0, 4.4, 0.5, 0.14], [0, 4.58, 0.8, 0.18], [0, 4.5, 1.1, 0.08], [0, 4.34, 1.8, 0.015]], reed,
      { tile: surface.hair, sides: 10 });
      // Hoops of willow show how it is made.
      for (const [y, z, r] of [[2.12, -0.8, 0.27], [2.28, -0.42, 0.42], [2.45, -0.05, 0.5], [2.62, 0.3, 0.42], [3.05, 0.65, 0.22],
        [3.6, 0.52, 0.15], [4.1, 0.44, 0.14]]) b.at(0, y, z, 0, () => b.sweep(circle(r, 0, 0.022, 10), dye(b, 'bark', 2.2),
        { tile: plain, sides: 3 }), 1, 0.9);
      for (const s of [-1, 1]) for (let k = 0; k < 6; k++) b.sheet((u, v) => [s * (0.4 + 0.13 * sin(PI * v) + 0.035 * k),
        2.78 - 0.13 * k - 0.55 * v - 0.26 * u, 0.4 - (1.55 + 0.08 * k) * v + 0.05 * k], dye(b, ['straw', 'patina', 'pale'][k % 3],
        1.9), surface.hair, { sub: [1, 4], both: true, flip: s < 0 });
      for (const s of [-1, 0, 1]) b.sweep([[0.03 * s, 4.7, 0.72, 0.05], [0.05 * s, 4.9 + 0.06 * s, 0.25, 0.04], [0.1 * s,
        4.62 + 0.14 * s, -0.35, 0.01]], dye(b, 'accent', 2), { tile: plain });
      for (const s of [-1, 1]) knob(b, dye(b, 'gold', 2.4), s * 0.16, 4.62, 0.88, 0.1);
      for (const y of [3.35, 3.5]) b.sweep(Array.from({ length: 9 }, (_, k) => [0.2 * sin((k * tau) / 8), y + 0.03 * sin(k),
        0.6 + 0.2 * cos((k * tau) / 8), 0.035]), b.look.cloth, { tile: surface.fabric, sides: 4 });
      bar(b, [0, 4.38, 1.55], [0, 4.05, 1.55], 0.03, dye(b, 'iron', 1.5), plain);
      b.at(0, 4.07, 1.55, 0, () => lantern(b, { size: 1.15 }));
    }, 1.72);
    // Smaller lamps hang from its back like fireflies.
    for (let k = 0; k < 5; k++) {
      const [x, z] = [0.75 * (k % 2 ? 1 : -1), -1.9 + 0.55 * k];
      bar(b, [x * 0.7, 4.3, z], [x, 3.45 - 0.2 * (k % 3), z], 0.02, dye(b, 'rope', 1.7), plain);
      b.at(x, 3.45 - 0.2 * (k % 3), z, k, () => lantern(b, { size: 0.62 }));
    }
  },
  // ——— Gull coast ——— The ship that brought them stands here to her deck in sand, and her mast still flies the flag.
  ship(b) {
    const white = dye(b, 'linen', 2.5),
      blue = b.look.cloth,
      wood = dye(b, 'wood', 1.7),
      gold = dye(b, 'gold', 2.2),
      rope = dye(b, 'rope', 2.1),
      L = 2.05;
    // Her bow looks to the road.
    const hull = (h) => (u, v) => {
      const t = 2 * u - 1,
        z = L * t,
        w = 1.12 * (1 - Math.abs(t) ** 2.6) ** 0.7 * mix(0.72, 1, v);
      return [w, mix(h[0], h[1], v) + 0.75 * max(0, t) ** 3 * v + 0.3 * max(0, -t) ** 3 * v, z * mix(0.92, 1.04, v)];
    };
    for (const s of [-1, 1]) for (const [h, color, tone] of [[[-0.1, 0.36], wood, 0.9], [[0.36, 0.62], blue, 1],
      [[0.62, 1.02], white, 1]]) b.sheet((u, v) => {
      const [x, y, z] = hull(h)(u, v);
      return [s * x, y, z];
    }, color, surface.wood, { across: 3, sub: [4, 1], flip: s > 0, tone: () => tone });
    for (const s of [-1, 1]) b.sweep(Array.from({ length: 13 }, (_, k) => {
      const [x, y, z] = hull([0.62, 1.05])(k / 12, 1);
      return [s * x, y, z, 0.07];
    }), wood, { tile: surface.wood });
    // Sand, thrift and shells fill her.
    b.sheet((u, v) => {
      const t = 2 * v - 1,
        w = 1.05 * (1 - Math.abs(t) ** 2.6) ** 0.7;
      return [(2 * u - 1) * w, 0.86 + 0.18 * (1 - (2 * u - 1) ** 2) + 0.05 * sin(t * 9), L * t * 0.98];
    }, dye(b, 'dirt', 2.6), surface.dirt, { sub: [4, 8], flip: true });
    for (let k = 0; k < 12; k++) {
      const z = -1.6 + 0.29 * k,
        x = 0.55 * sin(k * 2.1);
      if (Math.abs(x) + Math.abs(z) < 0.5) continue;
      lump(b, dye(b, 'moss', 1.7), x, 1.03, z, 0.4, 0.24, 0.4, { tile: surface.leaves, sides: 7, rows: 3 });
      for (let j = 0; j < 4; j++) blossom(b, x + 0.13 * sin(j * 1.6 + k), 1.2, z + 0.13 * cos(j * 1.6 + k), 0.11, dye(b,
        ['accent', 'petal', 'linen'][k % 3], 2.3, j), dye(b, 'gold', 2.3), [0.4 * sin(j * 1.6), 1, 0.4 * cos(j * 1.6)]);
    }
    // The figurehead: a gilded gull with its wings laid back.
    b.at(0, 1.55, 2.12, 0, () => {
      b.sweep([[0, -0.75, -0.12, 0.14], [0, -0.3, 0.1, 0.17], [0, 0.15, 0.2, 0.19], [0, 0.42, 0.3, 0.14], [0, 0.44, 0.52, 0.03]],
        gold, { tile: surface.gold, sides: 8 });
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.sweep([[s * 0.1, 0.12 - 0.12 * k, 0.12, 0.08], [s * 0.42, 0.2 - 0.2 * k,
        -0.35, 0.08], [s * 0.6, 0.35 - 0.28 * k, -0.95 + 0.1 * k, 0.012]], dye(b, k ? 'brass' : 'gold', 2.1), { tile: surface.gold,
        sides: 5, squash: 0.45 });
    });
    // The mast, its yards, and a sail that is still good.
    pole(b, [[0, 0.4, 0, 0.2], [0, 6, 0, 0.16], [0, 11.2, 0, 0.07]], dye(b, 'pale', 1.9), { sides: 8 });
    for (const h of [1.4, 3, 4.6, 6.2]) b.drum(rope, 0, 0, [[h, 0.215], [h + 0.22, 0.21]], { sides: 8, across: 2, tile: surface.hair });
    pole(b, [[-2.7, 6.05, 0.2, 0.05], [0, 6.1, 0.22, 0.11], [2.7, 6.05, 0.2, 0.05]], wood);
    b.sweep(Array.from({ length: 15 }, (_, k) => {
      const t = k / 7 - 1;
      return [2.35 * t, 5.88 - 0.08 * Math.abs(sin(k * 1.57)), 0.22, 0.09 + 0.09 * Math.abs(cos(k * 0.785)) + 0.05 * (1 - t * t)];
    }), white, { tile: surface.fabric, sides: 7 });
    for (let k = 0; k < 7; k++) b.sweep(Array.from({ length: 6 }, (_, j) => [-1.95 + 0.65 * k, 5.92 + 0.2 * cos((j * tau) / 5), 0.22
      + 0.2 * sin((j * tau) / 5), 0.025]), blue, { tile: plain, sides: 3 });
    pole(b, [[-1.6, 9.35, 0.15, 0.04], [0, 9.4, 0.16, 0.08], [1.6, 9.35, 0.15, 0.04]], wood);
    b.linen((x, y) => max(0, (9.3 - y) / 2.6) * 0.5, (y) => {
      const n = 6;
      for (let k = 0; k < n; k++) y.sheet((u, v) => {
        const t = (k + u) / n;
        return [(t - 0.5) * mix(2.9, 3.9, v), 9.3 - 2.55 * v + 0.16 * sin(PI * t) * v, 0.24 + 0.75 * sin(PI * t) * sin(PI * (0.15
          + 0.75 * v))];
      }, k % 2 ? blue : white, surface.fabric, { sub: [2, 6], both: true, tone: (u, v) => 1.08 - 0.12 * v });
    });
    // The crow's nest and the ladders of rope that lead up to it.
    b.drum(wood, 0, 0, [[7.0, 0.24], [7.25, 0.56], [7.75, 0.62], [7.8, 0.66], [7.86, 0.56], [7.3, 0.5]], { sides: 10, across: 5,
      tile: surface.wood });
    for (let k = 0; k < 4; k++) turn(k, 4, () => {
      const foot = [[-0.32, 1, 1.02], [0.32, 1, 1.02]],
        top = [0, 7.1, 0.3];
      for (const p of foot) bar(b, p, top, 0.035, rope, plain);
      for (let j = 1; j < 13; j++) {
        const t = j / 14.5,
          at = (p) => p.map((v, i) => mix(v, top[i], t));
        bar(b, at(foot[0]), at(foot[1]), 0.025, rope, plain);
      }
    }, b, 0.5);
    b.drum(gold, 0, 0, [[11.1, 0.1], [11.25, 0.18], [11.42, 0.03]], { sides: 8, across: 2, tile: surface.gold });
    b.linen((x) => max(0, x) * 0.4, (y) => {
      for (const [h, long, color] of [[10.75, 2.7, blue], [10.35, 1.9, b.look.stripes[1]]]) y.sheet((u, v) => [0.06 + long * u,
        h + (v - 0.5) * 0.5 * (1 - 0.75 * u) - 0.16 * u, 0.12 * sin(u * 6)], color, surface.fabric, { sub: [8, 1], both: true });
    });
    // Her lamps, and the anchor she lay on.
    for (const s of [-1, 1]) {
      pole(b, [[0, 3.3, 0, 0.05], [0, 3.5, s * 0.6, 0.05], [0, 3.42, s * 0.95, 0.03]], dye(b, 'iron', 1.7), { tile: plain });
      b.at(0, 3.4, s * 0.9, 0, () => lantern(b, { size: 1.3 }));
    }
    const iron = dye(b, 'iron', 1.8),
      o = { tile: surface.armor, sides: 7 };
    b.at(1.45, 0.05, 0.75, 1.15, () => {
      b.sweep([[0, 0.1, 0, 0.13], [0, 2.05, 0, 0.09]], iron, o);
      b.sweep(Array.from({ length: 9 }, (_, k) => {
        const a = (k / 8 - 0.5) * 2.5;
        return [0.85 * sin(a), 0.85 - 0.8 * cos(a), 0, 0.06 + 0.06 * cos(a * 0.8)];
      }), iron, o);
      b.sweep([[-0.5, 1.75, 0, 0.05], [0.5, 1.75, 0, 0.05]], wood, { ...o, tile: surface.wood });
      b.sweep(Array.from({ length: 9 }, (_, k) => [0.16 * sin((k * tau) / 8), 2.2 + 0.16 * cos((k * tau) / 8), 0, 0.035]), iron,
        { tile: plain });
    }, 1, -0.22);
  },
  // ——— Tawny reach ——— Two great cloths on one pole, and in their shade everything that matters is talked over.
  shade(b) {
    const c = b.look,
      dyes = [c.cloth, dye(b, 'linen', 2.4), dye(b, 'accent', 1.7), dye(b, 'linen', 2.4)],
      wood = dye(b, 'bark', 2.2),
      gold = dye(b, 'gold', 2.2),
      n = 8;
    b.drum(dye(b, 'bread', 1.6), 0, 0, [[-0.05, 1.7], [0.22, 1.62], [0.26, 1.1], [0.26, 0]], { sides: 16, across: 8,
      tile: surface.plaster });
    pole(b, [[0, 0, 0, 0.24], [0.04, 3, 0, 0.18], [-0.02, 6.4, 0, 0.14], [0, 9.2, 0, 0.07]], wood, { tile: surface.bark, sides: 8 });
    for (let k = 0; k < 9; k++) b.drum(dyes[k % 3], 0, 0, [[1.15 + k * 0.2, 0.235 - 0.005 * k], [1.28 + k * 0.2, 0.235 - 0.005 * k]],
      { sides: 8, across: 2, tile: surface.fabric });
    const cloth = (R, high, drop, from) => {
      const at = (a, v) => {
        const r = R * v,
          peak = cos((a * n) / 2) ** 2;
        return [r * sin(a), high - drop * v ** 0.62 + peak * 0.8 * v ** 3 * (R / 3.7), r * cos(a)];
      };
      for (let k = 0; k < n * 2; k++) {
        const [p, q] = [k, k + 1].map((i) => (i / (n * 2)) * tau);
        b.sheet((u, v) => at(mix(p, q, u), 0.05 + 0.95 * v), dyes[((k >> 1) + from) % 4], surface.fabric, { sub: [2, 5], both: true,
          list: b.loose, tone: (u, v) => 1.1 - 0.2 * v });
      }
      for (let k = 0; k < n; k++) {
        const a = (k / n) * tau,
          [x, y, z] = at(a, 1);
        // A bent rib holds every corner, as in the umbrella of a giant.
        b.sweep([[0, high - drop - 0.6, 0, 0.06], [x * 0.5, high - drop - 0.05, z * 0.5, 0.055], [x * 1.06, y + 0.1, z * 1.06, 0.03]],
          wood, { tile: surface.wood });
        knob(b, gold, x * 1.07, y + 0.12, z * 1.07, 0.15);
        for (let j = 0; j < 3; j++) b.sweep([[x, y - 0.02, z, 0.025], [x + 0.05 * sin(j * 2), y - 0.34, z, 0.06], [x, y - 0.6,
          z + 0.04 * j, 0.01]], dyes[(k + j) % 3], { tile: surface.fabric, sides: 4 });
        if (R > 3 && k % 2) b.at(x * 0.84, y - 0.02, z * 0.84, 0, () => lantern(b, { size: 0.9 }));
      }
    };
    cloth(3.5, 5.15, 1.75, 0);
    cloth(2.05, 7.7, 1.25, 2);
    // Horns, feathers and a sun of brass at the very top.
    b.drum(gold, 0, 0, [[7.6, 0.24], [7.8, 0.32], [7.95, 0.14], [8.6, 0.1], [8.75, 0.2], [8.9, 0.08]], { sides: 9, across: 3,
      tile: surface.gold });
    for (const s of [-1, 1]) b.sweep([[s * 0.08, 8.7, 0, 0.1], [s * 0.5, 8.95, 0, 0.09], [s * 0.72, 9.5, 0, 0.06], [s * 0.5, 10.1,
      0, 0.012]], dye(b, 'bone', 2.3), { tile: surface.wood, sides: 7 });
    b.drum(gold, 0, 0, [[9.1, 0.03], [9.3, 0.3], [9.5, 0.36], [9.7, 0.3], [9.9, 0.03]], { sides: 12, across: 3, tile: surface.gold });
    for (let k = 0; k < 7; k++) b.sweep([[0.14 * sin(k), 8.1, 0.14 * cos(k), 0.03], [0.5 * sin(k * 0.9), 7.9, 0.5 * cos(k * 0.9), 0.05],
      [0.75 * sin(k * 0.9), 7.35, 0.75 * cos(k * 0.9), 0.01]], dye(b, k % 2 ? 'linen' : 'accent', 2.2), { tile: surface.fabric, sides: 4 });
    // The council drum and what is served there.
    for (let k = 0; k < 4; k++) turn(k, 4, () => b.at(0, 0.26, 1.18, 0, () => {
      b.drum(dye(b, k % 2 ? 'accent' : 'cloth', 1.6), 0, 0, [[0, 0.3], [0.24, 0.36], [0.52, 0.3]], { sides: 10, across: 5,
        tile: surface.fabric });
      b.drum(dye(b, 'linen', 2.3), 0, 0, [[0.5, 0.32], [0.55, 0.3], [0.57, 0]], { sides: 10, across: 3, tile: surface.leather });
      for (let j = 0; j < 8; j++) knob(b, gold, 0.33 * sin(j * 0.785), 0.44, 0.33 * cos(j * 0.785), 0.06);
    }), b, 0.5);
    for (const [a, size, family] of [[0, 1.2, 'accent'], [PI, 1.3, 'roof'], [PI / 2, 0.95, 'gold'], [-PI / 2, 1.05, 'accent']])
      b.at(1.32 * sin(a), 0.26, 1.32 * cos(a), a, () => jug(b, { size, family }));
  },
  // ——— Painted canyons ——— Water, under a dome the colour of the sky it so seldom falls from.
  kiosk(b) {
    const clay = b.look.plaster,
      tile = dye(b, 'patina', 1.9),
      white = dye(b, 'linen', 2.5),
      gold = dye(b, 'gold', 2.2),
      n = 6,
      R = 1.72;
    b.drum(clay, 0, 0, [[-0.05, 1.02], [0.5, 0.96], [0.62, 1.04], [0.64, 0.82], [0.4, 0.78]], { sides: 14, across: 7, tile: surface.plaster });
    for (let k = 0; k < 18; k++) turn(k, 18, () => b.sheet((u, v) => [(u - 0.5) * 0.33, 0.1 + 0.3 * v, 1.02 - 0.04 * v],
      [tile, white, gold][k % 3], plain, { tone: (u, v) => 0.9 + 0.1 * v }), b);
    pond(b, 0.82, 0.52, dye(b, 'water', 2.5));
    b.drum(clay, 0, 0, [[0.3, 0.3], [1.1, 0.2], [1.3, 0.44], [1.38, 0.46], [1.4, 0.2]], { sides: 12, across: 5, tile: surface.plaster });
    b.at(0, 1.34, 0, 0, () => jug(b, { size: 1.7, family: 'accent' }));
    for (let k = 0; k < 4; k++) turn(k, 4, () => b.liquid((u, v) => [(u - 0.5) * (0.12 + 0.1 * v), 1.36 - 0.82 * v * v, 0.44
      + 0.22 * v ** 0.5], 'fall', { color: FRUIT.spring, wide: 0.2, long: 0.9, sub: [1, 5], seed: k * 3 }), b);
    for (let k = 0; k < n; k++) turn(k, n, () => {
      b.drum(clay, 0, R, [[-0.05, 0.34], [0.3, 0.3], [0.36, 0.23], [2.1, 0.2], [2.2, 0.3], [2.4, 0.33]], { sides: 10, across: 4,
        tile: surface.plaster });
      for (const [h, color] of [[0.42, tile], [0.6, white], [1.86, white], [1.98, tile]]) b.drum(color, 0, R, [[h, 0.235],
        [h + 0.11, 0.232]], { sides: 10, across: 2, tile: plain });
      b.at(0, 0, 0, PI / n, () => {
        const w = R * cos(PI / n);
        // A horseshoe of clay and blue between every two pillars, and a lamp in it.
        b.at(0, 2.4, w, 0, () => arch(b, clay, 0.56, 0, { thick: 0.34, deep: 0.5, count: 9, tile: surface.plaster, legs: false,
          key: tile }));
        b.at(0, 3.25, w, 0, () => lantern(b, { size: 0.85 }));
        for (const s of [-1, 1]) b.sheet((u, v) => [s * mix(0.5, 0.95, u) * (1 - 0.35 * (1 - v) * (1 - u)), mix(2.55, 3.42, v), w],
          clay, surface.plaster, { flip: s < 0, both: true });
      });
    }, b, 0.5);
    b.drum(clay, 0, 0, [[3.3, 1.98], [3.42, 2.12], [3.95, 2.06], [4.02, 2.22], [4.16, 2.2], [4.2, 1.8]], { sides: 24, across: 9,
      tile: surface.plaster });
    // A frieze of arrowheads runs round under the dome.
    for (let k = 0; k < 24; k++) turn(k, 24, () => {
      b.sheet((u, v) => [(u - 0.5) * 0.52 * (1 - v), 3.5 + 0.38 * v, 2.15 - 0.03 * v], k % 2 ? tile : dye(b, 'fruit', 1.7), plain, {});
      b.sheet((u, v) => [(u - 0.5) * 0.52 * v + 0.27, 3.5 + 0.38 * v, 2.145 - 0.03 * v], white, plain, {});
    }, b);
    b.drum(tile, 0, 0, [[4.15, 1.72], [4.5, 1.95], [5, 2.02], [5.5, 1.86], [6, 1.45], [6.45, 0.92], [6.8, 0.45], [7.1, 0.16]],
      { sides: 24, across: 12, tile: surface.roof, tone: (u, v) => 0.94 + 0.12 * Math.abs(sin(u * 12 * PI)) });
    // Gilded ribs part it like a gourd.
    for (let k = 0; k < 12; k++) turn(k, 12, () => b.sweep([[0, 4.2, 1.75, 0.045], [0, 4.6, 1.98, 0.045], [0, 5.05, 2.04, 0.045],
      [0, 5.55, 1.86, 0.04], [0, 6.05, 1.43, 0.035], [0, 6.5, 0.88, 0.03], [0, 7.05, 0.2, 0.025]], gold, { tile: surface.gold,
      sides: 4 }), b);
    b.drum(gold, 0, 0, [[7, 0.22], [7.15, 0.32], [7.3, 0.12], [7.5, 0.24], [7.68, 0.1], [7.85, 0.15], [8.6, 0.01]], { sides: 9,
      across: 3, tile: surface.gold });
  },
  // ——— Wild pines ——— What their fathers were, one above the other, and four fires at their feet.
  totem(b) {
    b.drum(dye(b, 'rock', 2), 0, 0, [[-0.05, 1.5], [0.34, 1.4], [0.42, 1.1], [0.44, 0]], { sides: 11, across: 7, tile: surface.wall });
    b.at(0, 0.3, 0, 0, () => totemPole(b, { high: 8 }), 1.16);
    for (let k = 0; k < 4; k++) turn(k, 4, () => b.at(0, 0, 1.68, 0, () => {
      const wood = dye(b, 'bark', 1.9, k),
        iron = dye(b, 'iron', 1.6);
      for (let j = 0; j < 3; j++) {
        const a = (j * tau) / 3 + 0.5;
        pole(b, [[0.36 * sin(a), -0.05, 0.36 * cos(a), 0.055], [-0.1 * sin(a), 1.15, -0.1 * cos(a), 0.045]], wood,
          { tile: surface.bark });
      }
      b.sheltered(() => {
        b.drum(iron, 0, 0, [[0.92, 0.12], [1.02, 0.3], [1.2, 0.4], [1.24, 0.34], [1.1, 0.24]], { sides: 9, across: 3,
          tile: surface.armor });
        b.drum(dye(b, 'lamp', 1.3), 0, 0, [[1.16, 0.34], [1.24, 0]], { sides: 9, across: 3, tile: glow, tone: () => 0.7 });
        b.fire(0, 1.15, 0, 0.8);
        b.light(0, 1.7, 0, dye(b, 'lamp', 1.4));
      });
    }), b, 0.5);
    // Long cloths in the colours of the clan hang from a hoop of antlers.
    b.sweep(circle(1.75, 5.15, 0.07, 18), dye(b, 'bark', 1.8), { tile: surface.bark, hint: [0, 1, 0], sides: 6 });
    for (let k = 0; k < 8; k++) turn(k, 8, () => {
      bar(b, [0, 6.3, 0.4], [0, 5.2, 1.72], 0.045, dye(b, 'rope', 2), plain);
      for (const s of [-1, 1]) b.sweep([[s * 0.06, 5.2, 1.8, 0.05], [s * 0.3, 5.35, 2.15, 0.04], [s * 0.34, 5.75, 2.3, 0.01]],
        dye(b, 'bone', 2.2), { tile: plain });
      b.sheet((u, v) => [(u - 0.5) * 0.56 * (v > 0.82 ? 1 - Math.abs(2 * u - 1) * (v - 0.82) * 2.4 : 1), 5.1 - 1.75 * v,
        1.78 + 0.05 * sin(v * 5 + k)], k % 2 ? b.look.cloth : dye(b, 'linen', 1.9), surface.crest, { sub: [2, 4], both: true });
    }, b);
  },
  // ——— Cloud steps ——— Three roofs over one bell. The wind rings it, and nobody else may.
  bellTower(b) {
    const red = dye(b, 'cloth', 1.6),
      dark = dye(b, 'wood', 1.2),
      gold = dye(b, 'gold', 2.1),
      brass = dye(b, 'brass', 1.9),
      roof = b.look.roof,
      sides = [0, 1, 2, 3].map((k) => (k * PI) / 2);
    b.box(dye(b, 'stone', 2.5), 0, -0.05, 0, 3.7, 0.3, 3.7, { tile: surface.wall, cell: 1.3, top: [3.5, 3.5] });
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      b.drum(dye(b, 'stone', 2.7), x * 1.35, z * 1.35, [[0.2, 0.28], [0.42, 0.24], [0.48, 0.17]], { sides: 8, across: 3,
        tile: surface.wall });
      pole(b, [[x * 1.35, 0.4, z * 1.35, 0.165], [x * 1.28, 3.7, z * 1.28, 0.14]], red, { sides: 8 });
      for (const h of [0.6, 3.05]) b.drum(gold, x * 1.34, z * 1.34, [[h, 0.18], [h + 0.12, 0.18]], { sides: 8, across: 2,
        tile: surface.gold });
    }
    for (const yaw of sides) b.at(0, 0, 0, yaw, () => {
      bar(b, [-1.75, 3.3, 1.3], [1.75, 3.3, 1.3], 0.2, dark);
      bar(b, [-1.5, 2.95, 1.31], [1.5, 2.95, 1.31], 0.13, red);
      for (const x of [-0.8, 0, 0.8]) block(b, gold, x, 3, 1.31, 0.12, 0.24, 0.16, { tile: surface.gold });
      // Brackets carry the eaves.
      for (const x of [-1.2, -0.4, 0.4, 1.2]) b.sweep([[x, 3.4, 1.3, 0.07], [x, 3.62, 1.75, 0.065], [x, 3.9, 2, 0.05]], dye(b, 'accent',
        1.7), { tile: surface.wood });
      b.sheet((u, v) => [(u - 0.5) * 2.3, 2.92 - (0.36 + 0.12 * Math.abs(sin(u * 9.4))) * v, 1.36], b.look.cloth, surface.fabric,
        { sub: [6, 1], both: true });
    });
    hipped(b, { a: 2.75, r: 2.75, a1: 1.05, r1: 1.05, eave: 3.75, top: 4.95, color: roof, trim: dark, lift: 0.62, cols: 10, rows: 5,
      gilt: gold });
    // The bell, as tall as the boy who polishes it.
    b.drum(brass, 0, 0, [[1.1, 0.9], [1.18, 0.95], [1.38, 0.82], [2.3, 0.68], [2.7, 0.48], [2.85, 0.1]], { sides: 16, across: 8,
      tile: surface.gold });
    b.drum(dye(b, 'soot', 1), 0, 0, [[1.16, 0], [1.12, 0.88]], { sides: 16, across: 4, tile: plain });
    for (const h of [1.52, 2.16]) b.drum(dye(b, 'brass', 1.2), 0, 0, [[h, h > 2 ? 0.72 : 0.81], [h + 0.1, h > 2 ? 0.7 : 0.8]],
      { sides: 16, across: 4, tile: plain });
    for (let k = 0; k < 10; k++) knob(b, gold, 0.79 * sin(k * 0.628), 1.86, 0.79 * cos(k * 0.628), 0.1);
    bar(b, [0, 2.8, 0], [0, 3.5, 0], 0.14, dye(b, 'iron', 1.6), plain);
    b.sweep([[0, 1.1, 0, 0.05], [0.05, 0.75, 0, 0.1], [0, 0.5, 0, 0.02]], dye(b, 'cloth', 2), { tile: surface.fabric });
    // Two rooms of paper and lamplight above it.
    for (const [w, y0, y1, a, eave, top, a1] of [[1.9, 4.6, 5.9, 2.1, 6, 6.95, 0.72], [1.24, 6.7, 7.75, 1.5, 7.8, 9.1, 0.12]]) {
      b.box(dark, 0, y0, 0, w + 0.5, 0.2, w + 0.5, { tile: surface.wood, cell: 2 });
      b.box(b.look.plaster, 0, y0 + 0.1, 0, w, y1 - y0, w, { tile: surface.plaster, cell: 2, lid: false });
      for (const yaw of sides) b.at(0, 0, 0, yaw, () => {
        b.at(0, y0 + 0.36, w / 2, 0, () => lattice(b, w * 0.72, (y1 - y0) * 0.6, { frame: dark, light: dye(b, 'lamp', 2), cols: 4,
          rows: 3 }));
        for (const s of [-1, 1]) bar(b, [s * w * 0.5, y0 + 0.1, w / 2], [s * w * 0.5, y1 + 0.1, w / 2], 0.14, red);
        // A little rail runs round every storey.
        bar(b, [-w / 2 - 0.22, y0 + 0.5, w / 2 + 0.22], [w / 2 + 0.22, y0 + 0.5, w / 2 + 0.22], 0.07, red);
        for (let j = 0; j < 5; j++) bar(b, [(j / 4 - 0.5) * (w + 0.4), y0 + 0.2, w / 2 + 0.22], [(j / 4 - 0.5) * (w + 0.4), y0 + 0.5,
          w / 2 + 0.22], 0.05, red);
      });
      b.light(0, y0 + 0.8, w / 2 + 0.3, dye(b, 'lamp', 1.8));
      hipped(b, { a, r: a, a1, r1: a1, eave, top, color: roof, trim: dark, lift: 0.5, cols: 8, rows: 4, gilt: gold });
    }
    // Small bells under the corners of the lowest roof.
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      bar(b, [x * 2.62, 4.2, z * 2.62], [x * 2.62, 3.85, z * 2.62], 0.025, dye(b, 'iron', 1.6), plain);
      b.drum(brass, x * 2.62, z * 2.62, [[3.52, 0.17], [3.6, 0.14], [3.82, 0.1], [3.87, 0]], { sides: 8, across: 2, tile: surface.gold });
    }
    b.drum(gold, 0, 0, [[8.9, 0.28], [9.1, 0.38], [9.25, 0.16], [9.45, 0.28], [9.6, 0.12], [9.78, 0.2], [9.9, 0.08], [10.9, 0]],
      { sides: 9, across: 3, tile: surface.gold });
  },
  // ——— Frost ——— Fire hung between the tusks of something that nobody has seen alive.
  tusks(b) {
    const bone = dye(b, 'bone', 2.3),
      iron = dye(b, 'iron', 1.7),
      gold = dye(b, 'brass', 1.9),
      n = 6;
    b.drum(dye(b, 'rock', 2.1), 0, 0, [[-0.05, 2.1], [0.3, 1.98], [0.36, 1.5], [0.38, 0]], { sides: 12, across: 8, tile: surface.wall });
    for (let k = 0; k < n; k++) turn(k, n, () => {
      const tall = k % 2 ? 6 : 6.9;
      b.sweep([[0, 0, 1.5, 0.24], [0, 1.2, 1.84, 0.25], [0, 2.7, 1.86, 0.22], [0, 4.2, 1.42, 0.17], [0, 5.3, 0.86, 0.12],
        [0, tall, 0.62, 0.06], [0, tall + 0.55, 0.78, 0.012]], bone, { tile: surface.wood, sides: 9 });
      for (const [y, z, r] of [[0.62, 1.7, 0.29], [2.05, 1.89, 0.27], [4.05, 1.48, 0.22]]) b.at(0, y, z, 0, () => b.drum(y > 1 && y < 3
        ? gold : iron, 0, 0, [[-0.13, r], [0.13, r - 0.01]], { sides: 9, across: 2, tile: surface.armor }), 1, y > 3 ? -0.35 : 0.05);
      // Runes on every other tusk, lit from below.
      if (k % 2) for (let j = 0; j < 3; j++) b.sweep([[-0.1, 2.5 + 0.42 * j, 2.08 - 0.05 * j, 0.022], [0.09, 2.68 + 0.42 * j,
        2.07 - 0.06 * j, 0.022], [-0.05, 2.8 + 0.42 * j, 2.05 - 0.07 * j, 0.022]], dye(b, 'magic', 2.1), { tile: glow, sides: 4 });
    }, b, 0.5);
    b.sweep(circle(0.92, 5.2, 0.09, 18), iron, { tile: surface.armor, hint: [0, 1, 0], sides: 6 });
    b.sheltered(() => {
      b.drum(iron, 0, 0, [[1.55, 0.1], [1.65, 0.5], [1.95, 0.98], [2.2, 1.12], [2.28, 1.16], [2.3, 0.98], [2.05, 0.85]],
        { sides: 14, across: 7, tile: surface.armor });
      b.drum(dye(b, 'lamp', 1.3), 0, 0, [[2.12, 0.92], [2.3, 0.5], [2.36, 0]], { sides: 10, across: 5, tile: glow, tone: () => 0.7 });
      for (let k = 0; k < 6; k++) b.sweep([[0.7 * sin(k), 2.2, 0.7 * cos(k), 0.1], [-0.2 * sin(k), 2.8 + 0.1 * (k % 2),
        -0.2 * cos(k), 0.07]], dye(b, 'bark', 0.9), { tile: surface.bark, sides: 5 });
      b.fire(0, 2.2, 0, 1.9);
      b.light(0, 3, 0, dye(b, 'lamp', 1.4));
    });
    for (let k = 0; k < 3; k++) turn(k, 3, () => chain(b, [0, 5.15, 0.92], [0, 2.28, 1.12], iron, 11), b);
    // The beast itself looks to the road.
    b.at(0, 0, 0, 0, () => skull(b, 0, 0.75, 1.55, 1.5, 0, true));
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + 0.3,
        r = 1.05 + 0.2 * (k % 2);
      b.at(r * sin(a), 0.3, r * cos(a), a, () => b.drum(dye(b, 'ice', 2), 0, 0, [[0, 0.16], [0.4 + 0.2 * (k % 3), 0.18],
        [0.75 + 0.3 * (k % 3), 0.01]], { sides: 5, across: 5, tile: frozen }), 1, 0.2, 0.12);
    }
    for (let k = 0; k < n; k++) turn(k, n, () => b.sheet((u, v) => [(u - 0.5) * 0.62 * (v > 0.8 ? 1 - Math.abs(2 * u - 1) * (v - 0.8)
      * 2.6 : 1), 4.75 - 1.7 * v, 1.12 + 0.4 * v + 0.05 * sin(v * 5 + k)], k % 2 ? b.look.cloth : dye(b, 'linen', 2.2), surface.crest,
      { sub: [2, 4], both: true }), b);
  },
};
