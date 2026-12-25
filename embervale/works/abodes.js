// Houses of the made lands that no town of the heart has: cottages under thatch, tea houses with lifted
// eaves, turf houses of the moor, boats turned over on the shore. Each faces +z, stands on y = 0, reaches no
// further than ROOM.house in tables/villages.js, and has its doorstep at 4.7. `n` is the number of the house
// in its village, so that neighbours differ. Colours are those of the land the yard knows (`b.land`), and
// `b.look` has the roof, plaster and cloth of this one house (homesteads.js).
import { chimney, footings } from '../joinery.js';
import { casement, door, ivy } from '../fittings.js';
import { arch, bar, knob, max, mix, pane, plain, glow, sin, cos, abs, PI, sqrt, surface, tau } from './kit.js';
import { thatching } from './straw.js';
import { block, blossom, cask, dye, jug, lantern, plank, pole } from './things.js';

const wood = { tile: surface.wood };
export const lit = (b, step = 2) => dye(b, 'lamp', step);
// A stair of `count` broad steps that ends at z = 4.7 in front of a door at `from`.
export function steps(b, from, high, wide, family = 'stone') {
  const count = Math.max(1, Math.round(high / 0.2)),
    deep = (4.6 - from) / count;
  // Feet keep them bare.
  b.sheltered(() => {
    for (let k = 0; k < count; k++)
      block(b, dye(b, family, 2 + 0.2 * (k % 2), k + 3), 0, -0.3, from + deep * (k + 0.5) - 0.06,
        wide + 0.16 * k, 0.3 + high * (1 - k / count) - 0.02 * k, deep + 0.14, { tile: surface.wall });
  });
}
// A roof with four slopes that hang between corners which lift like wings. `a` and `r` are half its run and
// its reach at the eaves, `a1` and `r1` at the top.
export function hipped(b, { a, r, a1, r1, eave, top, color, trim, lift = 0.55, cols = 10, rows = 6, tile,
  gilt }) {
  for (let k = 0; k < 4; k++) {
    const [run, out, run1, out1] = k % 2 ? [r, a, r1, a1] : [a, r, a1, r1],
      at = (drop) => (u, v) => {
        const l = 2 * u - 1;
        return [l * mix(run, run1, v), eave + (top - eave) * (0.55 * v + 0.45 * v * v)
          + lift * abs(l) ** 3 * (1 - v) ** 2 - drop, mix(out, out1, v)];
      };
    b.at(0, 0, 0, (k * PI) / 2, () => {
      b.shingles(at(0), color, { cols: Math.max(4, Math.round((cols * run) / a)), rows, thick: 0.11, tile,
        ragged: 0.15, mossy: 0.06 });
      b.sheet(at(0.13), trim, surface.wood, { across: 3, rise: 1, sub: [3, 2], flip: true,
        tone: () => 0.62 });
      b.sweep(Array.from({ length: 9 }, (_, i) => {
        const p = at(0.02)(i / 8, 0);
        return [p[0], p[1], p[2] + 0.03, 0.075];
      }), trim, { ...wood, hint: [0, 1, 0] });
      // The ridge over each corner ends in a curl.
      const curl = Array.from({ length: 6 }, (_, i) => {
        const p = at(-0.13)(1, i / 5);
        return [p[0], p[1], p[2], 0.1];
      });
      const [x, y, z] = curl[0];
      curl.unshift([x + 0.3, y + 0.34, z + 0.3, 0.02], [x + 0.2, y + 0.1, z + 0.2, 0.06]);
      b.sweep(curl, color, { tile: tile ?? surface.roof, sides: 5 });
      if (gilt) knob(b, gilt, x + 0.3, y + 0.36, z + 0.3, 0.13);
    });
  }
}
// Squares of paper between dark bars, lit from behind.
export function lattice(b, w, h, { frame, light, cols = 4, rows = 3 }) {
  b.sheet((u, v) => [(u - 0.5) * w, v * h, 0.03], light, glow,
    { sub: [3, 3], tone: (u, v) => 0.42 + 0.3 * sin(PI * v) * sin(PI * (0.1 + 0.8 * u)) });
  for (let i = 0; i <= cols; i++) {
    const x = (i / cols - 0.5) * w;
    bar(b, [x, 0, 0.06], [x, h, 0.06], i % cols ? 0.045 : 0.12, frame);
  }
  for (let j = 0; j <= rows; j++)
    bar(b, [-w / 2 - 0.05, (j / rows) * h, 0.065], [w / 2 + 0.05, (j / rows) * h, 0.065],
      j % rows ? 0.045 : 0.12, frame);
}
// A round lantern of paper on its string, with a tassel.
export function paperLantern(b, x, y, z, size = 1, family = 'accent') {
  bar(b, [x, y, z], [x, y - 0.16, z], 0.025, dye(b, 'iron', 1), plain);
  // On a phone it is folded of four strips, like those on the lines of the square.
  if (b.lean < 1) {
    const s = max(size, 0.9),
      top = y - 0.12;
    b.drum(dye(b, 'lamp', 2), x, z, [[top - 0.6 * s, 0.01], [top - 0.3 * s, 0.36 * s], [top, 0.01]],
      { sides: 4, across: 1, tile: glow, list: b.fittings, tone: (u, v) => 0.56 + 0.36 * sin(v * PI) });
    b.light(x, y - 0.42 * s, z, lit(b));
    return;
  }
  b.drum(dye(b, 'lamp', 2), x, z, [[y - 0.72 * size, 0.1 * size], [y - 0.62 * size, 0.24 * size],
    [y - 0.42 * size, 0.31 * size], [y - 0.22 * size, 0.22 * size], [y - 0.14 * size, 0.1 * size]],
    { sides: 8, across: 8, tile: glow, tone: (u, v) => 0.52 + 0.4 * sin(v * PI) });
  // Two hoops of cane hold the paper, so that it is a lantern by day as well and no lump of light.
  for (const [h, r] of [[0.32, 0.275], [0.53, 0.29]]) b.sweep(Array.from({ length: 9 }, (_, k) =>
    [x + r * size * sin((k * PI) / 4), y - h * size, z + r * size * cos((k * PI) / 4), 0.014]),
    dye(b, family, 1.4), { tile: plain, sides: 3 });
  for (const h of [0.14, 0.74]) b.drum(dye(b, family, 1.6), x, z,
    [[y - h * size - 0.03, 0.11 * size], [y - h * size + 0.03, 0.11 * size], [y - h * size + 0.035, 0]],
    { sides: 6, across: 3, tile: plain });
  b.sweep([[x, y - 0.76 * size, z, 0.035], [x, y - 1.06 * size, z, 0.012]], dye(b, family, 2),
    { tile: plain });
  b.light(x, y - 0.44 * size, z, lit(b));
}
// Boughs in blossom along a line of places.
export const garland = (b, at, count, families, size = 0.26) =>
  b.leaves((u, v) => {
    const p = at(u);
    return [p[0], p[1] + (v - 0.5) * 0.34, p[2] + (v - 0.5) * 0.3];
  }, count, { size, tints: families.flatMap((f) => [dye(b, f, 1.7), dye(b, f, 2.5)]), spread: 1.7 });

// ——— Green hills: a cottage whose thatch comes down over its ears ———
export function cot(b, n) {
  const c = b.look,
    w = 5.4, d = 4.3, h = 2.15,
    beam = dye(b, 'wood', 1.2),
    thatch = dye(b, 'thatch', 2, n + 1);
  b.box(c.stone, 0, -0.5, 0, w + 0.4, 0.95, d + 0.4, { tile: surface.wall, top: [w + 0.2, d + 0.2],
    cell: 1.2 });
  footings(b, w + 0.7, d + 0.6, 12);
  b.box(c.plaster, 0, 0.4, 0, w, h - 0.3, d, { tile: surface.plaster, cell: 2, bulge: 0.05, lid: false });
  for (const s of [-1, 1]) {
    for (const x of [-w / 2, -w * 0.17, w * 0.17, w / 2])
      bar(b, [x, 0.35, s * (d / 2 + 0.05)], [x, h + 0.2, s * (d / 2 + 0.05)], 0.18, beam);
    bar(b, [s * (w / 2 + 0.05), 1.3, -d / 2], [s * (w / 2 + 0.05), 1.3, d / 2], 0.16, beam);
  }
  bar(b, [-w / 2 - 0.1, h + 0.1, d / 2 + 0.07], [w / 2 + 0.1, h + 0.1, d / 2 + 0.07], 0.22, beam);
  // One thick blanket, combed downwards, that lifts over the door like an eyebrow.
  const brow = (x) => 0.62 * Math.max(0, 1 - (x / 1.35) ** 2) ** 1.3,
    skin = (s, out = 0) => (u, v) => {
      const l = 2 * u - 1,
        q = v ** 0.92,
        half = (w / 2 + 0.75) * (1 - 0.3 * v) * (1 - 0.06 * l * l),
        z = (d / 2 + 0.85) * (1 - q),
        x = l * half;
      return [x, h - 0.28 + 2.95 * (0.72 * v + 0.28 * sin((v * PI) / 2)) + (s > 0 ? brow(x) * (1
        - v) ** 1.5 : 0)
        - 0.14 * (1 - l * l) * v + out, s * z];
    };
  for (const s of [-1, 1]) {
    thatching(b, skin(s), thatch, { cols: 22, rows: 4, thick: 0.26, flip: s < 0 });
    // Both ends of the roof are hipped.
    const end = (u, v) => {
      const p = skin(1)(s > 0 ? 1 : 0, v),
        q = skin(-1)(s > 0 ? 1 : 0, v),
        t = s > 0 ? 1 - u : u,
        round = 0.35 * sin(PI * t) * (1 - v);
      return [mix(q[0], p[0], t) + s * round, mix(q[1], p[1], t), mix(q[2], p[2], t)];
    };
    thatching(b, end, thatch, { cols: 12, rows: 4, thick: 0.26 });
  }
  const crest = Array.from({ length: 9 }, (_, i) => [...skin(1, 0.16)(i / 8, 1), 0.2]);
  b.sweep(crest, dye(b, 'thatch', 1.3), { tile: surface.hair, sides: 6 });
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) {
    const [p, q] = [skin(s, 0.3)((k + 0.5) / 7, 0.82), skin(s, 0.3)((k + (k % 2 ? 0 : 1)) / 7, 0.97)];
    bar(b, p, q, 0.05, dye(b, 'wood', 2));
  }
  const face = d / 2 + 0.06;
  door(b, 0, 0.16, face + 0.04, 1.2, 1.72,
    { color: [dye(b, 'roof', 1.9), dye(b, 'accent', 1.3), dye(b, 'moss', 1.1)][n % 3], frame: beam });
  for (const s of [-1, 1]) casement(b, s * w * 0.32, 0.98, face, 0.86, 0.86, { frame: beam,
    box: [dye(b, 'accent', 1.8), dye(b, 'gold', 2.4), dye(b, 'petal', 2.4)], shutters: c.roof });
  for (const s of [-1, 1]) b.at(0, 0, 0, (s * PI) / 2, () =>
    casement(b, 0.5, 1.02, w / 2 + 0.05, 0.75, 0.8, { frame: beam }));
  steps(b, face + 0.15, 0.24, 1.7);
  chimney(b, (n % 2 ? -1 : 1) * w * 0.31, -0.35, 2.6, 5.9, c.stone, n % 2 ? 0.05 : -0.04);
  // Roses have climbed as far as they were let.
  const s = n % 2 ? 1 : -1;
  ivy(b, s * w * 0.46, 0, face + 0.02, 1.3, 2.1);
  garland(b, (u) => [s * (w * 0.46 - 1.1 * u * u), 0.7 + 1.7 * u, face + 0.16], 26, ['accent', 'petal'], 0.2);
  b.at(-s * w * 0.44, 0, d / 2 + 0.65, 0, () => cask(b, { size: 0.9, open: true }));
  hung(b, s * 0.92, 2.05, face + 0.34);
}
// A lamp on a hook beside a door.
export function hung(b, x, y, z, size = 0.62) {
  b.at(x, y, z, 0, () => {
    pole(b, [[0, 0.02, -0.36, 0.04], [0, 0.14, -0.1, 0.03], [0, 0.02, 0, 0.022]], dye(b, 'iron', 1.5),
      { tile: plain, sides: 4 });
    lantern(b, { size });
  });
}

// ——— Blossom vale: a tea house whose roofs lift at the corners ———
export function teahouse(b, n) {
  const c = b.look,
    dark = dye(b, 'wood', 0.7),
    gold = dye(b, 'gold', 2.1),
    paper = lit(b, 2.1),
    w = 4.7, d = 4;
  b.box(c.stone, 0, -0.5, 0.1, 6.5, 0.92, 5.7, { tile: surface.wall, top: [6.2, 5.5], cell: 1.2 });
  // A veranda goes round, on short dark posts.
  for (let k = 0; k < 12; k++) plank(b, [-3 + k * 0.5 + 0.24, 0.52, -2.75], [-3 + k * 0.5 + 0.24, 0.52,
    2.85], 0.47,
    0.1, dye(b, 'pale', 1.4 + 0.25 * (k % 3), k + 1), k);
  b.box(c.plaster, 0, 0.5, 0, w, 2.2, d, { tile: surface.plaster, cell: 2.2, lid: false });
  for (const x of [-1, -0.36, 0.36, 1]) for (const z of [-1, 1])
    bar(b, [x * w / 2, 0.4, z * d / 2], [x * w / 2, 2.8, z * d / 2], 0.2, dark);
  for (const s of [-1, 1]) {
    bar(b, [-w / 2 - 0.2, 2.62, s * (d / 2 + 0.03)], [w / 2 + 0.2, 2.62, s * (d / 2 + 0.03)], 0.22, dark);
    bar(b, [s * (w / 2 + 0.03), 1.5, -d / 2], [s * (w / 2 + 0.03), 1.5, d / 2], 0.12, dark);
    // The posts of the veranda carry the first roof.
    for (const z of [-1, 1]) {
      pole(b, [[s * 2.95, 0.4, z * 2.6, 0.12], [s * 2.95, 2.75, z * 2.6, 0.1]], dye(b, 'accent', 1.1));
      knob(b, gold, s * 2.95, 2.5, z * 2.6, 0.26);
    }
  }
  b.at(0, 0.55, d / 2 + 0.04, 0, () => lattice(b, 1.55, 1.95, { frame: dark, light: paper, cols: 4,
    rows: 4 }));
  for (const s of [-1, 1]) {
    b.at(s * 1.6, 1, d / 2 + 0.04, 0, () => lattice(b, 1, 1.2, { frame: dark, light: paper, cols: 3 }));
    b.at(s * (w / 2 + 0.04), 1.1, 0, (s * PI) / 2, () => lattice(b, 1.5, 1.1, { frame: dark, light: paper }));
  }
  hipped(b, { a: w / 2 + 1.25, r: d / 2 + 1.3, a1: 1.7, r1: 1.4, eave: 2.72, top: 4.15, color: c.roof,
    trim: dark,
    lift: 0.62, cols: 13, rows: 5, gilt: gold });
  b.box(c.plaster, 0, 3.6, 0, 3.1, 1.75, 2.5, { tile: surface.plaster, cell: 1.8, lid: false });
  for (const x of [-1, 1]) for (const z of [-1, 1])
    bar(b, [x * 1.55, 3.7, z * 1.25], [x * 1.55, 5.4, z * 1.25], 0.17, dark);
  for (const s of [-1, 1]) for (const h of [4.05, 5.25])
    bar(b, [-1.65, h, s * 1.28], [1.65, h, s * 1.28], 0.13, dark);
  // The moon looks out of the upper room, with a bough across her face.
  b.at(0, 4.66, 1.29, 0, () => {
    b.sheet((u, v) => [0.5 * v * sin(-u * tau), 0.5 * v * cos(u * tau), 0.03], paper, glow,
      { sub: [14, 1], flip: true, tone: () => 0.66 });
    b.sweep(Array.from({ length: 15 }, (_, k) => [0.54 * sin((k * tau) / 14), 0.54 * cos((k * tau) / 14),
      0.06,
      0.075]), dark, wood);
    b.sweep([[-0.5, -0.24, 0.1, 0.035], [-0.05, 0, 0.12, 0.028], [0.3, 0.32, 0.1, 0.012]], dark, wood);
    for (const [x, y] of [[-0.14, 0.02], [0.12, 0.2], [0.28, 0.36]])
      blossom(b, x, y, 0.14, 0.1, dye(b, 'petal', 2), dye(b, 'gold', 2.4), [0, 0, 1]);
  });
  hipped(b, { a: 2.55, r: 2.2, a1: 0.95, r1: 0.06, eave: 5.35, top: 7.05, color: c.roof, trim: dark,
    lift: 0.6,
    cols: 10, rows: 5, gilt: gold });
  b.sweep([[-1.35, 7.42, 0, 0.03], [-1.05, 7.2, 0, 0.1], [0, 7.1, 0, 0.13], [1.05, 7.2, 0, 0.1],
    [1.35, 7.42, 0, 0.03]], c.roof, { tile: surface.roof, sides: 6 });
  b.drum(gold, 0, 0, [[7.1, 0.16], [7.3, 0.2], [7.45, 0.07], [7.6, 0.13], [7.95, 0]],
    { sides: 8, tile: surface.gold });
  steps(b, 2.95, 0.5, 1.9);
  for (const s of [-1, 1]) paperLantern(b, s * 2.5, 2.78, d / 2 + 0.95, 0.95);
  const s = n % 2 ? 1 : -1;
  garland(b, (u) => [s * (3.3 - 2.6 * u), 2.95 + 0.4 * sin(u * 5), d / 2 + 1.35 - 0.2 * u], 34, ['petal',
    'leaf'],
    0.28);
  b.at(-s * 2.5, 0.5, d / 2 + 0.45, 0, () => jug(b, { size: 1.2, family: 'roof' }));
}

// ——— Lark moor: long, low and round, with the moor itself for a roof ———
export function turfhouse(b, n) {
  const c = b.look,
    [W, D, h] = [3.15, 2.15, 1.7],
    // The walls are rounded, so that the wind finds no corner.
    way = (a, k) => {
      const [s, q] = [sin(a), cos(a)];
      return [k * W * Math.sign(s) * abs(s) ** 0.62, k * D * Math.sign(q) * abs(q) ** 0.62];
    };
  b.sheet((u, v) => {
    const [x, z] = way(u * tau, 1.12 - 0.12 * v);
    return [x, -0.5 + (h + 0.5) * v, z];
  }, c.stone, surface.wall, { across: 12, rise: 2, sub: [3, 1], tone: (u, v) => 0.8 + 0.25 * v });
  for (let k = 0; k < 11; k++) {
    const [x, z] = way((k + 0.35) * (tau / 11), 1.16);
    if (z < 1.4 || abs(x) > 1.3) b.rock(x, 0.04, z, 0.7, 0.5, 0.55, k, dye(b, 'rock', 2, k + 1), true);
  }
  const ground = dye(b, 'ground', 1.1, n + 1),
    roof = (lift = 0) => (u, v) => {
      const [x, z] = way(u * tau, 1.2 * (1 - v) + 0.02),
        t = 1 - v;
      return [x * (1 - 0.32 * v) + Math.sign(x) * 1.15 * v * Math.min(1, abs(x)), h - 0.12
        + 2.5 * sin((v * PI) / 2) ** 0.85 + 0.07 * sin(u * 31) * t + lift, z];
    };
  b.sheet(roof(0.12), c.roof, surface.grass, { across: 7, rise: 2, sub: [5, 3], tone: (u, v) => 0.86
    + 0.3 * v });
  b.sheet((u, v) => {
    const p = roof(0.12)(u, 0);
    return [p[0] * (1 - 0.03 * v), p[1] - 0.26 * v * (0.75 + 0.25 * sin(u * 90)), p[2] * (1 - 0.03 * v)];
  }, dye(b, 'dirt', 1.4), surface.dirt, { across: 14, sub: [3, 1], flip: true });
  b.sheet((u, v) => {
    const [x, z] = way(u * tau, 1.2 - 0.25 * v);
    return [x, h - 0.12, z];
  }, dye(b, 'wood', 1.2), surface.wood, { across: 10, both: true, tone: () => 0.5 });
  // A shaggy hem of grass hangs over the eaves.
  b.shingles((u, v) => roof(0.02)(u, 0.2 * v), c.roof, { cols: 44, rows: 2, thick: 0.17, wrap: true,
    ragged: 1,
    tile: surface.hair, moss: ground, mossy: 0.3 });
  // Grass and flowers of the moor, and the ropes that hold it all down in a storm.
  b.leaves((u, v) => roof(0.16)(u, 0.15 + 0.8 * v), 90,
    { size: 0.3, tints: [dye(b, 'leaf', 1.7), dye(b, 'roof', 2.4), dye(b, 'leaf', 2.3)], spread: 2 });
  for (let k = 0; k < 18; k++) {
    const p = roof(0.34)((k * 0.618) % 1, 0.25 + 0.6 * ((k * 0.37) % 1));
    blossom(b, ...p, 0.17, dye(b, ['accent', 'accent', 'ground', 'petal'][k % 4], 2.1, k + 1), dye(b,
      'gold', 2.3));
  }
  for (let k = 0; k < 8; k++) {
    const u = (k + 0.5) / 8,
      line = [0.03, 0.3, 0.6, 0.94].map((v) => [...roof(0.27)(u, v), 0.035]),
      [x, y, z] = line[0];
    b.sweep([[x * 1.02, y - 0.45, z * 1.02, 0.03], ...line], dye(b, 'rope', 2), { tile: surface.hair,
      sides: 5 });
    b.rock(x * 1.03, y - 0.6, z * 1.03, 0.36, 0.42, 0.34, k, dye(b, 'rock', 2.4, k + 2), true);
  }
  b.at(0, 0, D * 1.02, 0, () => {
    arch(b, dye(b, 'rock', 2.4), 0.66, 1.05, { thick: 0.34, deep: 0.8, count: 7, tile: surface.rock,
      key: dye(b, 'accent', 1.5) });
    door(b, 0, 0.1, 0.1, 1.14, 1.2, { color: [dye(b, 'accent', 1.4), c.cloth, dye(b, 'roof', 1.2)][n % 3],
      frame: dye(b, 'wood', 1.1) });
    // Its own small gable of turf.
    for (const s of [-1, 1]) b.shingles((u, v) => [s * 1.35 * (1 - v), 1.62 + 0.95 * v ** 1.2, 0.72
      - u * 1.9],
      c.roof, { cols: 5, rows: 3, thick: 0.2, ragged: 0.7, tile: surface.hair, flip: s < 0, moss: ground,
        mossy: 0.4 });
    b.sheet((u, v) => [(2 * u - 1) * 1.15 * (1 - v), 1.6 + 0.85 * v ** 1.2, 0.42], c.plaster, surface.wall);
    knob(b, dye(b, 'gold', 2), 0, 1.98, 0.5, 0.26);
  });
  for (const s of [-1, 1]) {
    const [x, z] = way(s * 0.86, 1.03);
    b.at(x, 0.72, z, s * 0.42, () => pane(b, 0.52, 0.62, { light: lit(b, 1.9), frame: dye(b, 'rock', 2.6),
      thick: 0.2, tile: surface.rock }));
  }
  steps(b, D + 0.5, 0.12, 1.5, 'rock');
  chimney(b, (n % 2 ? -1 : 1) * 1.55, -0.2, 3, 5.05, c.stone, 0.03);
  // Peat, cut in spring and stacked for the winter.
  const s = n % 2 ? 1 : -1;
  for (let j = 0; j < 4; j++) for (let k = 0; k < 4 - (j % 2); k++)
    block(b, dye(b, 'bark', 0.6 + 0.5 * ((k + j) % 2), k + j + 1), s * (1.75 + 0.34 * k + 0.17 * (j % 2)),
      0.18 * j - 0.05, D + 0.72, 0.31, 0.17, 0.5, { tile: surface.dirt });
  hung(b, -s * 1.12, 1.75, D + 0.85, 0.56);
}

// ——— Gull coast: a boat that has done with the sea keeps the rain out ———
export function hullhouse(b, n) {
  const c = b.look,
    [w, d, h] = [5, 4.1, 2.25],
    tar = c.plaster,
    white = dye(b, 'linen', 2.5),
    brass = dye(b, 'brass', 2),
    s = n % 2 ? 1 : -1;
  b.box(dye(b, 'linen', 2.2), 0, -0.5, 0, w + 0.5, 1.15, d + 0.4, { tile: surface.wall, top: [w + 0.2, d
    + 0.15],
    cell: 1.1 });
  b.box(tar, 0, 0.6, 0, w, h - 0.3, d, { tile: surface.wood, cell: 1.5, lid: false });
  for (let k = 0; k <= 8; k++) for (const q of [-1, 1]) {
    const t = k / 4 - 1;
    bar(b, [t * w / 2, 0.6, q * (d / 2 + 0.03)], [t * w / 2, h + 0.3, q * (d / 2 + 0.03)], 0.075,
      dye(b, 'wood', 0.9));
    bar(b, [q * (w / 2 + 0.03), 0.6, t * d / 2], [q * (w / 2 + 0.03), h + 0.3, t * d / 2], 0.075,
      dye(b, 'wood', 0.9));
  }
  // The hull lies keel up along the street, with its bow to the side `s`. `t` runs from stern to bow.
  const wide = (t) => (d / 2 + 0.78) * (t < 0.42 ? 0.86 + 0.14 * sin((t / 0.42) * (PI / 2))
      : 1 - ((t - 0.42) / 0.58) ** 2.4),
    rail = (t) => h + 0.34 - 0.62 * Math.max(0, t - 0.5) ** 2 * 4 - 0.1 * (1 - t) ** 4,
    keel = (t) => h + 2.75 + 0.12 * cos(t * PI) - (t > 0.72 ? 2.95 * (1 - sqrt(1 - ((t
      - 0.72) / 0.28) ** 2)) : 0),
    skin = (q, t, v, out = 0) => {
      const a = (v * PI) / 2;
      return [s * mix(-3.25, 3.85, t), mix(rail(t), Math.max(keel(t), rail(t)), sin(a) ** 0.85) + out * v,
        q * (wide(t) * cos(a) ** 0.72 + out * (1 - v))];
    },
    rows = 8;
  for (const q of [-1, 1]) for (let k = 0; k < rows; k++) {
    const color = k === 1 ? c.cloth : k === 2 ? white : [c.roof, dye(b, 'roof', 1.7, k + 1)][k % 2],
      from = (t, out) => skin(q, t, Math.max(0, k - 0.12) / rows, out);
    b.sheet((u, v) => skin(q, u, mix(Math.max(0, k - 0.12), k + 1, v) / rows, 0.12 - 0.07 * v), color,
      surface.wood,
      { across: 1, sub: [16, 1], flip: q * s < 0, crop: [0.02, 0.03 + 0.11 * k, 0.98, 0.13 + 0.11 * k],
        tone: (u, v) => 0.86 + 0.2 * v + 0.05 * sin(k * 5) });
    b.sheet((u, v) => from(u, 0.02 + 0.1 * v), color, plain, { sub: [16, 1], flip: q * s < 0,
      list: b.trimmings,
      tone: () => 0.45 });
  }
  const inside = (u, v) => skin(2 * v - 1, u, 0.02, -0.02);
  b.sheet(inside, dye(b, 'wood', 1), surface.wood, { across: 3, sub: [4, 2], both: true, tone: () => 0.5 });
  for (const q of [-1, 1]) b.sweep(Array.from({ length: 15 }, (_, k) => [...skin(q, k / 14, 0, 0.1), 0.09]),
    white,
    { ...wood, hint: [0, 1, 0] });
  // Stern, rudder, and the keel with its copper.
  b.sheet((u, v) => {
    const p = skin(1, 0, v, 0.03);
    return [p[0], p[1], (1 - 2 * u) * p[2]];
  }, dye(b, 'wood', 1.7), surface.wood, { across: 1, rise: 1, sub: [2, 6], flip: s < 0 });
  const spine = Array.from({ length: 19 }, (_, k) => {
    const t = k / 18;
    return [s * (mix(-3.4, 3.9, t) + 0.06), keel(t) + 0.13, 0, 0.12];
  });
  b.sweep(spine, dye(b, 'patina', 1.8), { tile: surface.wood, sides: 5 });
  b.sheet((u, v) => [-s * (3.38 + 0.62 * u * (0.5 + 0.5 * v)), h + 0.9 + 1.7 * v, 0.05], dye(b, 'wood',
    1.2), surface.wood,
    { both: true });
  // A round window looks out of the planks, in brass.
  b.at(-s * 1.55, h + 1.42, wide(0.2) * 0.83 + 0.08, 0, () => {
    b.sheet((u, v) => [0.4 * v * sin(-u * tau), 0.4 * v * cos(u * tau), 0.1], lit(b, 2.1), glow,
      { sub: [12, 1], flip: true, tone: () => 0.62 });
    b.sweep(Array.from({ length: 13 }, (_, k) => [0.42 * sin((k * tau) / 12), 0.42 * cos((k * tau) / 12),
      0.06, 0.12]),
      brass, { tile: surface.gold });
    for (const [x, y] of [[1, 0], [0, 1]]) bar(b, [-0.4 * x, -0.4 * y, 0.13], [0.4 * x, 0.4 * y, 0.13],
      0.05, brass,
      plain);
  }, 1, -0.55);
  const face = d / 2 + 0.05;
  door(b, 0, 0.2, face, 1.2, 1.66, { color: [c.cloth, dye(b, 'patina', 1.4), dye(b, 'rust', 1.8)][n % 3],
    frame: white });
  for (const q of [-1, 1]) casement(b, q * 1.62, 1.05, face, 0.8, 0.84, { frame: white, shutters: c.cloth });
  for (const q of [-1, 1]) b.at(0, 0, 0, (q * PI) / 2, () =>
    casement(b, 0, 1.05, w / 2 + 0.05, 0.85, 0.84, { frame: white }));
  steps(b, d / 2 + 0.25, 0.3, 1.8, 'rock');
  hung(b, s * 0.98, 2.05, face + 0.36, 0.66);
  // A net hung out to dry, floats, oars and a cask of herring.
  b.at(-s * 2.45, 0, face + 0.7, s * 0.12, () => {
    for (const q of [-1, 1]) pole(b, [[q * 0.95, -0.3, 0, 0.06], [q * 0.92, 2, 0, 0.045]], dye(b, 'pale', 2));
    for (let k = 0; k <= 6; k++) {
      const x = -0.92 + (k / 6) * 1.84,
        dip = 0.24 * sin((k / 6) * PI);
      bar(b, [x, 1.9 - dip, 0], [x * 0.86, 0.55, 0.05], 0.022, dye(b, 'rope', 1.8), plain);
      bar(b, [-0.92 + 0.02 * k, 1.8 - 0.2 * k, 0.02], [0.92 - 0.02 * k, 1.8 - 0.2 * k, 0.02], 0.018, dye(b,
        'rope', 2),
        plain);
      knob(b, dye(b, k % 2 ? 'rust' : 'patina', 2.2), x, 1.88 - dip, 0.03, 0.22, plain);
    }
  });
  for (const q of [0, 0.16]) pole(b, [[s * (2.62 + q), 0, face + 0.1, 0.035], [s * (2.3 + q), 2.7, face
    - 0.02, 0.03]],
    dye(b, 'pale', 2.2));
  b.at(s * 2.1, 0, face + 0.65, 0.4, () => cask(b));
  chimney(b, s * 0.9, -0.7, 3.4, 6.2, dye(b, 'rock', 2.2), 0.04);
}
