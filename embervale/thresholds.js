// Seven of the ten outer roads lead on into the land. Whatever barred them once stands open: the gates of
// Bellwick and Highrest, the sawn giant of the marsh, two cleared slides, the seal of the mages and the fires
// on the edge of the ash. Drawn like closings.js: x along the edge of the heart, z out into the land, the
// road in the middle. Each answers what stops a walker, [x, z, radius, height], and perhaps a light of its
// own.
import { ink, glow, plain, snowy } from './masonry.js';
import { surface } from './paint.js';
import { gatehouse } from './buildings.js';
import { ivy } from './fittings.js';
import { brazier } from './furniture.js';
import { crystal } from './shards.js';
import { barrel, crate, heap, lampPost, lantern, wheel, wreck } from './wayside.js';
import { dyes } from './tables/thresholds.js';

const { sin, cos, min, max, PI } = Math;
const { oak, pale, iron, brass } = ink;
// Both faces of something, the one towards the heart and the one towards the land.
const facing = (y, draw) => [0, PI].forEach((turn) => y.at(0, 0, 0, turn, draw));

// One leaf of a great door, from its hinge along +X, with iron bands on both sides.
function leaf(y, wide, tall) {
  const n = 6;
  for (let k = 0; k < n; k++) {
    const u = (k + 0.5) / n;
    y.box(dyes.leaf[k % 2], u * wide, -0.1, 0, wide / n - 0.015, tall * (0.74 + 0.26 * sin(u * PI * 0.5)),
      0.2, { tile: surface.wood });
  }
  for (const h of [0.16, 0.42, 0.68]) {
    for (const e of [-1, 1]) {
      y.part('beam', iron, wide * 0.48, h * tall, e * 0.13, wide * 0.94, 0.22, 0.06, 0, 0, 0, plain);
      for (let k = 0; k < 5; k++)
        y.part('ball', dyes.stud, wide * (0.1 + k * 0.19), h * tall, e * 0.17, 0.15, 0.15, 0.1, 0, 0, 0,
          plain);
    }
  }
}

// The great gate of the realm, wide open. Its walls run out into the meadows and end where masons have long
// carried the stones away.
function gate(y, g, c, end) {
  const white = end.zone === 5,
    trim = white ? dyes.chill : dyes.trim,
    z = 6,
    big = 1.22,
    base = min(g(-5, z), g(5, z), g(0, z)) - 0.1,
    solids = [];
  y.at(0, base, z, 0, () => gatehouse(y, end.zone), big);
  for (const s of [-1, 1]) {
    solids.push([s * 5, z, 1.7, 9]);
    const tops = white ? [5.4, 5.4, 5.4, 5.3, 4.6, 3.1, 1.7] : [5.2, 5.2, 5.2, 4.4, 4.7, 2.8, 1.2];
    // Where the hill rises beside the road it is wall enough.
    const steep = tops.findIndex((_, k) => g(s * (7.3 + k * 2.1), z) - base > 2.6),
      long = steep < 0 ? tops.length : steep + 1;
    tops.slice(0, long).forEach((top, k) => {
      const x = s * (7.3 + k * 2.1),
        foot = min(g(x - 1, z), g(x + 1, z), g(x, z + 0.8), g(x, z - 0.8)) - 0.9,
        head = max(base, foot + 0.9) + top;
      y.box(c.stone, x, foot, z, 2.14, head - foot, 1.5, { tile: surface.wall, cell: 1.6 });
      solids.push([x - 0.5, z, 0.95, top], [x + 0.5, z, 0.95, top]);
      if (k > 3) return;
      y.box(trim, x, head, z, 2.16, 0.2, 1.72, { tile: surface.rock });
      for (const e of [-0.52, 0.52]) {
        y.box(trim, x + e, head + 0.2, z + 0.5, 0.62, 0.66, 0.46, { tile: surface.rock, top: [0.52, 0.38] });
        if (white) y.part('eaves', dyes.snow, x + e, head + 0.94, z + 0.5, 0.74, 0.22, 0.6, 0, 0, 0, snowy);
      }
      if (white) y.part('drift', dyes.snow, x, head + 0.18, z - 0.3, 2.2, 0.4, 0.9, 0, 0, 0, snowy);
    });
    // Fallen stones at the broken end.
    for (let k = 0; k < 9 && steep < 0; k++) {
      const x = s * (19.4 + 4.6 * y.rand()),
        d = z + (y.rand() - 0.5) * 4,
        r = 0.45 + 0.6 * y.rand();
      y.rock(x, g(x, d) + r * 0.2, d, r * 1.5, r, r * 1.2, y.rand() * 6, c.stone);
    }
    if (!white && steep < 0) {
      ivy(y, s * 11.5, g(s * 11.5, z - 0.8) - 0.2, z - 0.78, 3.2, 4.4, PI);
      ivy(y, s * 15.4, g(s * 15.4, z + 0.8) - 0.2, z + 0.78, 3, 3.8, 0);
    }
    // The leaves stand open to the land, and grass has grown before them.
    const x = s * 3.95,
      yaw = -PI / 2 + s * 0.3;
    y.at(x, base + 0.1, z + 0.9, yaw, () => leaf(y, 3.6, 4.9));
    for (let k = 1; k < 5; k++)
      solids.push([x + sin(s * 0.3) * k * 0.8, z + 0.9 + cos(0.3) * k * 0.8, 0.4, 4]);
    // Fire baskets light the way in from the land.
    y.at(s * 6.2, g(s * 6.2, z + 5.4), z + 5.4, 0, () => brazier(y, 0, 0, 0, 1.1));
    solids.push([s * 6.2, z + 5.4, 0.7, 1.6]);
  }
  // The guard keeps a table and some stores.
  crate(y, -7.4, g(-7.4, 3.6), 3.6, 0.9, 0.3);
  crate(y, -8.5, g(-8.5, 3.9), 3.9, 0.74, -0.2);
  barrel(y, 7.2, g(7.2, 3.7), 3.7);
  barrel(y, 8.1, g(8.1, 4), 4, 0.9);
  solids.push([-7.9, 3.7, 1, 1], [7.6, 3.8, 0.8, 1]);
  return { solids };
}

// A giant of the marsh fell over the road, and it took the sawyers of the Fen a summer to cut a way through.
function tree(y, g, c) {
  const solids = [],
    gap = 4.7,
    // It has lain here for so long that a third of it has sunk into the ground.
    deep = (x) => 5 + 0.35 * sin(x * 0.4),
    thick = (x) => 1.95 - 0.028 * (x + 13),
    low = (x) => [-2, 0, 2].reduce((sum, d) => sum + g(x + d, deep(x + d)) / 3, 0) + thick(x) * 0.62,
    at = (x) => [x, low(x), deep(x), thick(x)];
  for (const s of [-1, 1]) {
    const from = s * gap,
      to = s < 0 ? -14 : 15,
      path = Array.from({ length: 7 }, (_, k) => at(from + ((to - from) * k) / 6));
    y.sweep(path, dyes.bark, { tile: surface.bark, sides: 16, hint: [0, 1, 0] });
    for (const [k, [x, , z, r]] of path.entries()) solids.push([k ? x : x + s * r, z, r, r * 2]);
    // The cut, with the rings of eight hundred years.
    const [x, h, z, r] = path[0];
    y.at(x - s * 0.02, h, z, s * -PI / 2, () => {
      const disc = (u, v) => [r * 1.03 * v * sin(-u * 2 * PI), r * 1.03 * v * cos(u * 2 * PI), 0];
      y.sheet(disc, dyes.heartwood, surface.wood, { across: 4, rise: 1, sub: [5, 3], both: true,
        tone: (u, v) => 0.86 + 0.2 * cos(v * 44) - 0.24 * v ** 6 });
      for (const q of [0.26, 0.52, 0.8]) {
        const ring = [];
        for (let k = 0; k <= 22; k++)
          ring.push([r * q * sin((k * PI) / 11), r * q * cos((k * PI) / 11) * 0.97, 0.02, 0.028]);
        y.sweep(ring, dyes.ring, { tile: surface.wood });
      }
    });
    // Moss along the back.
    y.sheet((u, v) => {
      const p = at(from + (to - from) * (0.04 + u * 0.92)),
        a = (v - 0.5) * (1.8 + 0.5 * sin(u * 23));
      return [p[0], p[1] + (p[3] + 0.07) * cos(a), p[2] + (p[3] + 0.07) * sin(a) * s];
    }, dyes.moss, surface.moss, { across: 5, rise: 2, sub: [4, 2] });
    // Shelves of mushrooms, some of which glow at night.
    for (let k = 0; k < 9; k++) {
      const [px, ph, pz, pr] = at(from + (to - from) * (0.06 + 0.8 * y.rand())),
        side = k % 2 ? 1 : -1,
        a = 0.5 + y.rand() * 0.9,
        size = 0.34 + 0.5 * y.rand(),
        lit = k % 3 === 0;
      y.at(px, ph + pr * cos(a), pz + side * pr * sin(a), 0, () => {
        y.drum(dyes.gill, 0, 0, [[-0.1, size * 0.3], [0.02, size]], { tile: surface.plaster, sides: 10 });
        y.drum(dyes.cap[lit ? 0 : 1], 0, 0, [[0.02, size], [0.1, size * 0.8], [0.18, 0.02]],
          { tile: lit ? glow : surface.leather, sides: 10 });
      });
    }
    // A lantern hangs from an iron arm in the cut.
    y.strut([x, h + r * 0.62, z - 0.2], [x - s * 1.05, h + r * 0.86, z - 0.2], 0.09, 0.09, iron, plain);
    lantern(y, x - s * 0.95, h + r * 0.86 - 0.62, z - 0.2, c.glass);
  }
  // The torn-up root plate.
  const [bx, by, bz] = at(-14);
  y.at(bx - 0.2, by, bz, 0, () => y.rock(0, 0, 0, 1.7, 4.8, 4.6, 0.2, dyes.earth, false, surface.dirt));
  for (let k = 0; k < 13; k++) {
    const a = (k / 13) * 2 * PI + 0.2,
      l = 2.7 + 1.7 * y.rand();
    y.sweep([
      [bx + 1, by + cos(a) * 0.9, bz + sin(a) * 0.9, 0.62],
      [bx - 0.4, by + cos(a) * 1.9, bz + sin(a) * 1.9, 0.4],
      [bx - 0.7 - y.rand(), by + cos(a) * l + 0.3, bz + sin(a) * l, 0.2],
      [bx - 0.2, by + cos(a) * (l + 0.9), bz + sin(a) * (l + 0.7), 0.03],
    ], dyes.bark, { tile: surface.bark, sides: 7 });
  }
  solids.push([bx - 0.6, bz, 2.6, 5]);
  // Dead limbs still reach up from the crown.
  for (const [x, s, l] of [[7.4, -1, 2.6], [9.2, 1, 3.4], [11.6, -1, 3], [13.6, 1, 2.2], [-7.6, 1, 2.2]]) {
    const [px, h, z, r] = at(x);
    y.sweep([
      [px, h + r * 0.4, z, 0.55],
      [px + 0.8, h + r * 0.6 + l * 0.6, z + s * 1.1, 0.34],
      [px + 1.9, h + r * 0.8 + l, z + s * 1.4, 0.16],
      [px + 2.4, h + r + 0.7 + l, z + s * 1.1, 0.02],
    ], dyes.bark, { tile: surface.bark, sides: 8, hint: [1, 0, 0] });
  }
  // The rounds that came out of the gap are stacked beside the road, with the sawyers' block and axe.
  const rounds = [[-6.6, 9.6, 1.15, 0], [-8.6, 10.2, 1.05, 0], [-7.5, 9.8, 0.9, 1], [7.2, 0.6, 0.85, 0]];
  for (const [x, z, r, up] of rounds) {
    const foot = g(x, z) + (up ? 1 : 0);
    y.drum(dyes.bark, x, z, [[foot - 0.3, r], [foot + 0.92, r * 0.97]], { tile: surface.bark, sides: 12 });
    y.drum(dyes.heartwood, x, z, [[foot + 0.92, r * 0.97], [foot + 0.95, r * 0.6], [foot + 0.93, 0.02]],
      { tile: surface.wood, sides: 12 });
    solids.push([x, z, r, 1]);
  }
  y.at(7.2, g(7.2, 0.6) + 0.9, 0.6, 0.6, () => {
    y.strut([0.05, 0, 0], [0.6, 0.86, 0.1], 0.08, 0.08, pale);
    y.part('beam', dyes.steel, 0.02, 0.06, 0, 0.4, 0.3, 0.08, 0, 0, 0.5, surface.armor);
  });
  return { solids };
}

// Half a mountainside had come down. Now the stones lie to both sides, held back by timber.
function slide(y, g, c, end) {
  const white = end.zone === 5,
    tints = white ? dyes.scree : dyes.slide,
    solids = [];
  for (const s of [-1, 1]) {
    const mid = s * 10;
    y.at(mid, 0, 0, 0, () => heap(y, (x, z) => g(x + mid, z), {
      from: 1.6, to: 16, half: 4.4, tall: (white ? 5 : 4.4) + s * 0.5, count: 34, white, tints,
    }));
    for (let k = 0; k < 4; k++) solids.push([s * 9.4, 3.4 + k * 3.1, 3.4, 5]);
    // Posts and planks along the road.
    for (let k = 0; k < 6; k++) {
      const z = 2.4 + k * 2.2,
        foot = g(s * 5, z);
      y.sweep([[s * 5, foot - 0.7, z, 0.19], [s * 5.12, foot + 2.5 - 0.1 * (k % 3), z, 0.16]], dyes.log,
        { tile: surface.bark, sides: 7 });
      y.strut([s * 5.1, foot + 1.6, z], [s * 6.4, foot + 0.3, z + 0.3], 0.16, 0.16, oak);
      if (k < 5) for (let q = 0; q < 4; q++) {
        const next = g(s * 5, z + 2.2);
        y.strut([s * 5.24, foot + 0.2 + q * 0.5, z - 0.2], [s * 5.24, next + 0.24 + q * 0.5, z + 2.4],
          0.1, 0.44, dyes.leaf[(k + q) % 2], surface.wood);
      }
      solids.push([s * 5.1, z, 0.6, 2.4], [s * 5.1, z + 1.1, 0.6, 2.4]);
    }
    lampPost(y, s * 4.6, 1.2, g(s * 4.6, 1.2), c.glass, -0.05 * s);
    lampPost(y, s * 4.6, 15.4, g(s * 4.6, 15.4), c.glass, 0.04 * s);
    solids.push([s * 4.6, 1.2, 0.25, 3], [s * 4.6, 15.4, 0.25, 3]);
  }
  // What the diggers left behind.
  wreck(y, -7.4, -2.2, g(-7.4, -2.2), 1.2, 0, true);
  wheel(y, 6.6, g(6.6, -0.6) + 0.5, -0.6, 0.4, PI / 2 - 1.2);
  crate(y, 7.6, g(7.6, -1.6), -1.6, 0.9, 0.5);
  barrel(y, 8.6, g(8.6, -0.9), -0.9);
  for (const [x, z, a] of [[6.1, 0.2, 0.5], [6.4, 0.3, 0.62]]) {
    y.strut([x, g(x, z), z], [x + 0.35, g(x, z) + 1.5, z + a], 0.07, 0.07, pale);
    y.part('beam', dyes.steel, x + 0.36, g(x, z) + 1.56, z + a, 0.62, 0.1, 0.1, 0, a, 0.1, surface.armor);
  }
  solids.push([-7.4, -2.2, 1.4, 1.4], [8, -1.3, 1, 1]);
  return { solids };
}

// The mages have opened their seal. Its ring still turns over the road.
function runes(y, g, c) {
  const z = 5,
    base = g(0, z),
    solids = [];
  for (const s of [-1, 1]) {
    const x = s * 5.7,
      foot = g(x, z);
    y.at(x, foot, z, -s * 0.12, () => {
      y.drum(c.stone, 0, 0, [[-1.2, 1.9], [0.5, 1.75], [0.55, 1.4], [1.2, 1.35], [1.22, 0.05]],
        { tile: surface.wall, sides: 8, flat: true });
      // An obelisk with runes cut into its faces.
      y.box(dyes.obelisk, 0, 1.1, 0, 1.7, 7.4, 1.7, { tile: surface.rock, top: [1, 1] });
      for (const [h, w] of [[1.15, 1.9], [4.4, 1.52], [8.4, 1.2]])
        y.box(brass, 0, h, 0, w, 0.24, w, { tile: surface.gold });
      y.drum(dyes.obelisk, 0, 0, [[8.6, 0.78], [9.9, 0.02]], { tile: surface.rock, sides: 4, flat: true });
      y.part('gem', dyes.rune, 0, 10.6, 0, 0.62, 1.05, 0.62, 0, 0.4, 0, glow);
      facing(y, () => [2, 3.2, 5, 6.2, 7.2].forEach((h, k) => {
        const d = 0.9 - (h - 1.1) * 0.048;
        y.strut([-0.2, h, d], [0.22, h + 0.64, d - 0.03], 0.11, 0.08, dyes.rune, glow);
        y.strut([k % 2 ? 0.22 : -0.2, h + 0.62, d - 0.03], [k % 2 ? 0.02 : 0.14, h + 0.12, d], 0.11, 0.08,
          dyes.rune, glow);
      }));
      y.light(0, 6, 0, dyes.rune);
    });
    solids.push([x, z, 1.8, 9]);
    // Crystals have grown in along the slopes.
    for (let k = 0; k < 11; k++) {
      const cx = s * (8 + k * 1.25 + y.rand()),
        d = z + (y.rand() - 0.5) * 5,
        t = 1.4 + 3 * y.rand() * (1 - k / 14),
        lean = (y.rand() - 0.5) * 0.7;
      crystal(y, cx, g(cx, d) - 0.5, d, t + 0.35, dyes.crystal[k % 3], lean, k, 0.13);
      crystal(y, cx + 0.4, g(cx, d) - 0.5, d + 0.1, t * 0.62, dyes.crystal[1], lean - 0.35, k + 1, 0.16);
      solids.push([cx, d, 0.5, 2]);
    }
  }
  // Golden rings in the road, under the one of light.
  for (const r of [1.9, 2.8]) {
    const ring = [];
    for (let k = 0; k <= 32; k++) {
      const x = r * cos((k * PI) / 16),
        d = z + r * sin((k * PI) / 16);
      ring.push([x, g(x, d) + 0.05, d, 0.06]);
    }
    y.sweep(ring, brass, { tile: surface.gold, hint: [0, 1, 0] });
  }
  return { solids, light: { body: ring, z, h: base + 4.7, wide: 11, tall: 11 } };
}

// Where the ash ends two pillars of basalt carry fires that never go out.
function fires(y, g) {
  const z = 5,
    solids = [];
  for (const s of [-1, 1]) {
    const x = s * 5.8,
      foot = g(x, z);
    y.at(x, foot, z, 0, () => {
      y.box(dyes.basalt[0], 0, -1, 0, 3.2, 2.4, 3.2, { tile: surface.rock, top: [2.6, 2.6], cell: 1.6 });
      y.box(dyes.basalt[1], 0, 1.4, 0, 2.3, 6.4, 2.3, { tile: surface.rock, top: [1.5, 1.5], cell: 1.5 });
      for (const [h, w] of [[1.5, 2.44], [4.4, 2.08], [7.4, 1.72]])
        y.box(iron, 0, h, 0, w, 0.3, w, { tile: surface.armor });
      // Embers glow in the cracks.
      facing(y, () => {
        const crack = [[-0.5, 1.9], [0.1, 3.2], [-0.3, 4.3], [0.3, 5.2], [-0.1, 6.2], [0.2, 7.2]],
          out = ([a, h]) => [a, h, 1.17 - (h - 1.4) * 0.062];
        for (const [k, from] of crack.slice(0, -1).entries())
          if (k !== 2) y.strut(out(from), out(crack[k + 1]), 0.09, 0.06, dyes.ember, glow);
      });
      // Four horns of iron hold the bowl.
      for (let k = 0; k < 4; k++) {
        const a = (k + 0.5) * PI * 0.5;
        y.sweep([
          [0.7 * sin(a), 7.6, 0.7 * cos(a), 0.2],
          [1.5 * sin(a), 8.5, 1.5 * cos(a), 0.15],
          [1.25 * sin(a), 9.7, 1.25 * cos(a), 0.02],
        ], iron, { sides: 6, tile: plain });
      }
      brazier(y, 0, 7.8, 0, 1.5);
    });
    solids.push([x, z, 1.8, 9]);
    // Columns of basalt like the pipes of an organ, lower and lower.
    for (let k = 0; k < 16; k++) {
      const cx = s * (8.4 + (k % 8) * 1.25 + 0.3 * y.rand()),
        d = z - 0.9 + (k > 7 ? 1.7 : 0) + 0.4 * y.rand(),
        tall = max(0.5, (4.6 - (k % 8) * 0.52) * (0.75 + 0.5 * y.rand())),
        low = g(cx, d);
      y.drum(dyes.basalt[k % 3], cx, d, [[low - 1, 0.78], [low + tall, 0.74], [low + tall + 0.05, 0.02]],
        { tile: surface.rock, sides: 6, flat: true });
      solids.push([cx, d, 0.8, tall]);
    }
  }
  // A chain hangs from pillar to pillar, with a shield of the Reach in the middle.
  const links = [];
  for (let k = 0; k <= 20; k++) {
    const x = -5 + k * 0.5,
      foot = (g(-5.8, z) * (5 - x) + g(5.8, z) * (5 + x)) / 10;
    links.push([x, foot + 6.6 - 1.1 * (1 - (x / 5) ** 2), z, 0.09]);
  }
  y.sweep(links, iron, { tile: surface.armor, sides: 6, hint: [0, 1, 0] });
  const [, low] = links[10];
  y.at(0, low, z, 0, () => facing(y, () => {
    y.part('gem', brass, 0, -0.75, 0.06, 1.1, 1.4, 0.16, 0, 0, 0, surface.gold);
    y.part('gem', dyes.ember, 0, -0.75, 0.16, 0.5, 0.7, 0.12, 0, 0, 0, glow);
  }));
  return { solids };
}

// A ring of runes that turns, and the last of the seal that clings to its rim.
const ring = `
  vec2 q=(at-.5)*11.; float r=length(q),a=atan(q.y,q.x);
  float veil=texture2D(ripples,q*.11+vec2(clock*.02,-clock*.05)).a;
  float line=smoothstep(.15,.03,abs(r-4.66))+smoothstep(.08,.02,abs(r-4.));
  float turn=a*7.6394+clock*.42,cell=fract(turn),row=(r-4.02)/.6;
  float n=floor(mod(turn,48.));
  float stem=smoothstep(.13,.05,abs(cell-.3))+smoothstep(.13,.05,abs(cell-.3-.5*abs(row-fract(n*.37))));
  float marks=clamp(stem,0.,1.)*step(.12,row)*step(row,.88)*step(cell,.82);
  float film=smoothstep(2.1,4.,r)*smoothstep(4.3,4.,r)*(.12+.5*veil);
  float halo=exp(-abs(r-4.32)*2.1)*.5*smoothstep(5.5,4.9,r);
  vec3 rgb=mix(vec3(.34,.12,.9),vec3(1.05,.62,1.5),clamp(line+marks,0.,1.));
  gl_FragColor=vec4(rgb,clamp(line+marks*.95+film+halo,0.,.95));`;

export const thresholds = { gate, tree, slide, runes, 'fallen bridge': fires };
