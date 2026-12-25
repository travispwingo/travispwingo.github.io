// What people have put round the square of their village: troughs full of flowers, urns on the steps of its middle,
// masts with banners, and lines from mast to mast with flags, lamps, leaves or whatever keeps bad luck away. What
// belongs to which land stands in tables/dressings.js. A trough is lower than a knee, for it stands before
// everybody.
import { DRESSINGS } from '../tables/dressings.js';
import { banner } from '../fittings.js';
import { crystal } from '../shards.js';
import { bar, cos, glow, knob, lump, max, mix, PI, plain, round, sin, surface, tau } from './kit.js';
import { blossom, dye, pole, stones } from './things.js';
import { garland } from './abodes.js';

const roll = (n) => {
  const s = sin(n * 91.7) * 4375.85;
  return s - Math.floor(s);
};
// What grows `half` a metre to either side of x, `deep` from front to back, over a brim at `y`; nothing stands
// higher than `high`. Its colours are seen from the far side of a square, so they are no trimmings.
function growth(b, row, n, how) {
  const { trimmings } = b;
  b.trimmings = b.fittings;
  plants(b, row, n, how);
  b.trimmings = trimmings;
}
function plants(b, row, n, { x = 0, z = 0, half, deep, y, high }) {
  const { grows, blooms, green } = row,
    tall = high - y,
    spot = (k, of) => [x + (2 * ((k + 0.5) / of) - 1) * half * 0.86,
      z + deep * 0.7 * (roll(k + n * 9) - 0.5)],
    many = max(4, round(half * 9)),
    color = (k) => dye(b, blooms[(k + n) % blooms.length], 1.9 + 0.5 * roll(k + n), k);
  if (grows === 'ember') {
    for (let k = 0; k < many; k++) {
      const [a, c] = spot(k, many);
      b.part('gem', dye(b, 'soot', 1.2, k), a, y + 0.03, c, 0.32, 0.2, 0.28, 0, k, 0, surface.rock);
    }
    lump(b, dye(b, 'flame', 1.8), x, y - 0.02, z, half * 1.7, 0.16, deep * 0.8, { sides: 10, rows: 4,
      tile: glow });
    b.light(x, y + 0.3, z, dye(b, 'flame', 1.8));
    return;
  }
  if (grows === 'thorn') {
    for (let k = 0; k < many; k++) {
      const [a, c] = spot(k, many),
        size = mix(0.6, 1, roll(k * 3 + n));
      if (k % 3 === 0) {
        lump(b, dye(b, 'moss', 2, k), a, y + tall * 0.24, c, 0.26 * size, tall * 0.7 * size, 0.26 * size,
          { sides: 8, rows: 5,
          tone: (u) => 0.7 + 0.5 * Math.abs(sin(u * tau * 4)) });
        blossom(b, a, y + tall * 0.62 * size, c, 0.11, color(k), dye(b, 'gold', 2.4), [0, 1, 0.1], 6);
      } else for (let j = 0; j < 7; j++) {
        const q = j * 0.9 + k,
          far = 0.2 * size;
        b.sweep([[a, y - 0.02, c, 0.04], [a + far * 0.7 * sin(q), y + tall * 0.42 * size,
          c + far * 0.7 * cos(q), 0.045],
          [a + far * 1.3 * sin(q), y + tall * 0.7 * size, c + far * 1.3 * cos(q), 0.004]], dye(b, k % 2
            ? 'patina' : 'moss', 1.9, j),
          { tile: plain, sides: 4, squash: 0.4 });
      }
    }
    return;
  }
  // A cushion of leaves, and what is in flower stands over it.
  lump(b, dye(b, green, 1.5, n), x, y + 0.02, z, half * 2.02, tall * 0.5, deep, { tile: surface.leaves,
    sides: 10, rows: 4 });
  b.leaves((u, v) => {
    const a = u * tau;
    return [x + half * 1.02 * sin(a) * (0.45 + 0.55 * v), y + tall * 0.42 * (1.1 - v),
      z + deep * 0.52 * cos(a) * (0.45 + 0.55 * v)];
  }, round(half * 17), { size: 0.2, tints: [1.4, 1.9, 2.3].map((step, k) => dye(b, green, step, k)),
    spread: 1.5 });
  const full = round(many * (grows === 'berry' ? 2 : 1.7));
  for (let k = 0; k < full; k++) {
    const [a, c] = spot((k * 0.618 * full) % full - 0.5 * (k % 2), full),
      h = y + tall * mix(0.5, 0.9, roll(k + n * 5));
    if (grows === 'berry') {
      for (let j = 0; j < 3; j++) b.part('gem', color(0), a + 0.05 * sin(j * 2.1), h - 0.1 + 0.03 * j,
        c + 0.05 * cos(j * 2.1), 0.085, 0.085, 0.085,
        0, 0, 0, plain);
    } else if (grows === 'cap' && k % 3) {
      const r = 0.1 + 0.07 * roll(k + 3);
      bar(b, [a, y, c], [a + 0.02, h - 0.05, c], 0.05, dye(b, 'linen', 2.2), plain);
      b.drum(color(k), a + 0.02, c, [[h - 0.08, r], [h - 0.02, r * 0.86], [h + 0.05, r * 0.45], [h + 0.07,
        0]], { sides: 8, across: 2,
        tile: blooms[(k + n) % blooms.length] === 'magic' || blooms[(k + n) % blooms.length] === 'lamp'
          ? glow : plain });
    } else blossom(b, a, h, c, 0.12 + 0.05 * roll(k), color(k), dye(b, 'gold', 2.4), [0.5 * sin(k * 2.4), 1,
      0.5 + 0.4 * cos(k)], 5 + (k % 2));
  }
}
// An urn as it stands on the steps of a middle, or beside a door.
export function urn(b, n, high = 0.95) {
  const row = DRESSINGS[b.land],
    [family, step, tile] = row.pot,
    color = dye(b, family, step, n),
    h = high * 0.52;
  b.drum(color, 0, 0, [[-0.02, 0.17], [0.06, 0.19], [0.1, 0.11], [h * 0.5, 0.25], [h * 0.86, 0.3], [h, 0.26],
    [h + 0.04, 0.31], [h + 0.06,
    0.24]], { sides: 10, across: 3, tile: surface[tile] });
  b.drum(dye(b, 'brass', 1.9), 0, 0, [[h * 0.6, 0.272], [h * 0.6 + 0.05, 0.28]], { sides: 10, across: 2,
    tile: surface.gold });
  growth(b, row, n, { half: 0.3, deep: 0.56, y: h + 0.02, high });
}
// The line of the string from a to b, `sag` metres deep in the middle, and what hangs on it.
const lines = {
  flags(b, at, long, n, [dx, dz]) {
    const colors = [b.look.cloth, b.look.stripes[1], dye(b, 'accent', 2), dye(b, 'gold', 2.1)],
      count = round(long / 0.62);
    for (let k = 0; k < count; k++) {
      const [p, q] = [at((k + 0.16) / count), at((k + 0.84) / count)],
        blow = 0.1 * sin(k * 1.7 + n);
      b.sheet((u, v) => {
        const half = 0.5 + (u - 0.5) * (1 - v * 0.96);
        return [mix(p[0], q[0], half) + blow * v * dz, mix(p[1], q[1], half) - 0.52 * v, mix(p[2], q[2],
          half) - blow * v * dx];
      }, colors[(k + n) % colors.length], surface.fabric, { sub: [2, 2], both: true, tone: (u,
        v) => 1.1 - 0.2 * v });
    }
  },
  wishes(b, at, long, n, [dx, dz]) {
    const colors = [dye(b, 'cloth', 1.9), dye(b, 'linen', 2.6), dye(b, 'fruit', 1.8), dye(b, 'moss', 2.2),
      dye(b, 'gold', 2.4)],
      count = round(long / 0.56);
    for (let k = 0; k < count; k++) {
      const [x, y, z] = at((k + 0.5) / count),
        blow = 0.12 * sin(k * 2.3 + n);
      b.sheet((u, v) => [x + dx * (u - 0.5) * 0.4 + dz * blow * v, y - 0.02 - 0.46 * v,
        z + dz * (u - 0.5) * 0.4 - dx * blow * v],
        colors[(k + n) % 5], surface.fabric, { sub: [1, 2], both: true, tone: (u, v) => 1.1 - 0.2 * v });
    }
  },
  lamps(b, at, long, n) {
    const count = round(long / 1.7),
      [glass, ...paper] = [dye(b, 'lamp', 2.1), dye(b, 'accent', 1.7), dye(b, 'cloth', 1.8)];
    for (let k = 0; k < count; k++) {
      const [x, y, z] = at((k + 0.5) / count),
        size = 0.8 + 0.25 * ((k + n) % 2),
        cap = paper[(k + n) % 2];
      if (k % 2) b.light(x, y - 0.3, z, dye(b, 'lamp', 1.8));
      // A phone keeps only large faces of what is slender: its lanterns are folded of four strips of paper.
      if (b.lean < 1) {
        b.drum(glass, x, z, [[y - 0.52, 0.01], [y - 0.27, 0.34], [y - 0.02, 0.01]], { sides: 4, across: 1,
          tile: glow, list: b.fittings, tone: (u, v) => 0.6 + 0.36 * sin(v * PI) });
        continue;
      }
      b.drum(glass, x, z, [[y - 0.5 * size, 0.08 * size], [y - 0.42 * size, 0.2 * size], [y - 0.27 * size,
        0.25 * size], [y - 0.12 * size,
        0.18 * size], [y - 0.06 * size, 0.08 * size]], { sides: 8, across: 8, tile: glow, tone: (u,
          v) => 0.56 + 0.4 * sin(v * PI) });
      for (const h of [0.08, 0.46]) b.drum(cap, x, z, [[y - (h + 0.04) * size, 0.12 * size],
        [y - (h - 0.04) * size, 0.12 * size],
        [y - (h - 0.05) * size, 0]], { sides: 7, across: 3, tile: plain });
    }
  },
  leaves(b, at, long, n) {
    const { blooms, green } = DRESSINGS[b.land];
    garland(b, (u) => {
      const [x, y, z] = at(u);
      return [x, y - 0.06, z];
    }, round(long * 6), [green, 'leaf'], 0.26);
    for (let k = 0; k < long / 0.6; k++) {
      const [x, y, z] = at((k + 0.5) / (long / 0.6)),
        side = k % 2 ? 1 : -1;
      blossom(b, x + 0.08 * side, y - 0.1 - 0.05 * sin(k), z + 0.1 * side, 0.15, dye(b,
        blooms[(k + n) % blooms.length], 2.1, k),
        dye(b, 'gold', 2.4), [side * 0.5, -0.4, side]);
    }
  },
  charms(b, at, long, n, [dx, dz]) {
    const count = round(long / 1.05),
      colors = [b.look.cloth, dye(b, 'fruit', 1.7), dye(b, 'gold', 2.1)];
    for (let k = 0; k < count; k++) {
      const [x, y, z] = at((k + 0.5) / count),
        sort = (k + n) % 3;
      if (sort === 0) {
        // Three feathers on a thong.
        for (const s of [-1, 0, 1]) b.sheet((u, v) => {
          const w = 0.1 * sin(PI * (0.15 + 0.8 * v)) * (2 * u - 1) + s * 0.1 * v;
          return [x + dx * w, y - 0.1 - 0.44 * v + 0.06 * Math.abs(s) * v, z + dz * w];
        }, dye(b, s ? 'bone' : 'fruit', 2.2), plain, { sub: [2, 3], both: true, tone: (u,
          v) => 0.7 + 0.45 * v });
        knob(b, colors[k % 3], x, y - 0.08, z, 0.09, plain);
      } else if (sort === 1) {
        b.sweep(Array.from({ length: 10 }, (_, j) => [x + dx * 0.16 * sin((j * tau) / 9),
          y - 0.22 + 0.16 * cos((j * tau) / 9), z + dz * 0.16
          * sin((j * tau) / 9), 0.024]), dye(b, 'brass', 2), { tile: surface.gold, sides: 4 });
        knob(b, colors[(k + 1) % 3], x, y - 0.22, z, 0.13, plain);
      } else b.sheet((u, v) => {
        const w = (u - 0.5) * 0.44 * (1 - 0.7 * v * v);
        return [x + dx * w, y - 0.03 - 0.5 * v, z + dz * w];
      }, colors[k % 3], surface.fabric, { sub: [2, 2], both: true, tone: (u, v) => 1.1 - 0.2 * v });
    }
  },
};
const tops = {
  ball: (b, gold) => b.drum(gold, 0, 0, [[5.56, 0.09], [5.62, 0.19], [5.76, 0.24], [5.92, 0.16], [6, 0.05],
    [6.28, 0.01]], { sides: 9, across: 3,
    tile: surface.gold }),
  sun(b, gold) {
    b.sheet((u, v) => [0.26 * v * sin(u * tau), 5.86 + 0.26 * v * cos(u * tau), 0.06 * (1 - v * v)], gold,
      surface.gold, { sub: [12, 2], both: true });
    for (let k = 0; k < 8; k++) {
      const a = (k * tau) / 8;
      b.sweep([[0.27 * sin(a), 5.86 + 0.27 * cos(a), 0, 0.07], [0.5 * sin(a), 5.86 + 0.5 * cos(a), 0, 0.01]],
        gold, { tile: surface.gold, sides: 4 });
    }
  },
  gull(b, gold) {
    b.sweep([[0, 5.7, -0.26, 0.02], [0, 5.74, -0.05, 0.1], [0, 5.84, 0.14, 0.09], [0, 5.98, 0.24, 0.06], [0,
      5.96, 0.38, 0.01]], gold, { tile: surface.gold,
      sides: 7 });
    for (const s of [-1, 1]) b.sweep([[s * 0.06, 5.78, 0.02, 0.06], [s * 0.38, 6, 0, 0.07], [s * 0.72, 5.94,
      -0.14, 0.01]], gold, { tile: surface.gold, sides: 5,
      squash: 0.4 });
  },
  horns(b) {
    knob(b, dye(b, 'brass', 1.9), 0, 5.64, 0, 0.24);
    for (const s of [-1, 1]) b.sweep([[s * 0.06, 5.64, 0, 0.08], [s * 0.34, 5.72, 0, 0.075], [s * 0.5, 5.98,
      0, 0.05], [s * 0.4, 6.28, 0, 0.008]],
      dye(b, 'bone', 2.2), { tile: surface.wood, sides: 6 });
  },
  shard(b) {
    knob(b, dye(b, 'brass', 2), 0, 5.6, 0, 0.24);
    crystal(b, 0, 5.62, 0, 0.75, dye(b, 'magic', 2.2), 0, 0, 0.22);
  },
};
export const festoons = {
  // A trough by the edge of the floor.
  planter(b, n) {
    const row = DRESSINGS[b.land],
      [family, step, tile] = row.pot,
      color = dye(b, family, step, n),
      dark = dye(b, family, step - 0.45, n);
    for (const s of [-1, 1]) b.box(dark, s * 0.62, -0.03, 0, 0.2, 0.1, 0.5, { tile: surface[tile] });
    b.box(color, 0, 0.05, 0, 1.7, 0.25, 0.5, { tile: surface[tile], cell: 0.9, top: [1.84, 0.58] });
    b.box(dark, 0, 0.29, 0, 1.94, 0.06, 0.66, { tile: surface[tile], cell: 0.9 });
    for (const s of [-1, 0, 1]) b.at(s * 0.58, 0.17, 0.27, 0, () => b.sheet((u, v) => {
      const r = 0.075 * v;
      return [r * sin(u * tau), r * cos(u * tau), 0.03 - 0.02 * v];
    }, dye(b, 'brass', 2), surface.gold, { sub: [8, 1], flip: true }));
    growth(b, row, n, { half: 0.86, deep: 0.56, y: 0.34, high: 0.5 });
  },
  // A bed before a wall, held by a row of stones, with whatever grows here as high as it likes.
  bed(b, n) {
    b.sheet((u, v) => {
      const a = u * tau,
        r = 1 - v;
      return [1.16 * r * sin(a), -0.05 + 0.18 * Math.sqrt(1 - r * r * 0.98), 0.48 * r * cos(a)];
    }, dye(b, 'dirt', 1.3), surface.dirt, { sub: [10, 2] });
    stones(b, { list: Array.from({ length: 9 }, (_, k) => {
      const a = (k / 8 - 0.5) * PI * 1.1;
      return [1.2 * sin(a), 0.52 * cos(a), 0.24 + 0.05 * sin(k * 2 + n)];
    }) });
    growth(b, DRESSINGS[b.land], n, { half: 1, deep: 0.75, y: 0.1, high: 0.95 });
  },
  // A mast for the lines, with the colours of the crown on it.
  mast(b, n) {
    const row = DRESSINGS[b.land],
      wood = dye(b, 'bark', 2),
      gold = dye(b, 'gold', 2.2);
    pole(b, [[0, -0.3, 0, 0.15], [0.02, 2.4, 0, 0.115], [0, 5.62, 0, 0.09]], wood, { sides: 7 });
    b.sweep(Array.from({ length: 34 }, (_, k) => [0.135 * sin(k * 0.9), 0.5 + k * 0.145,
      0.135 * cos(k * 0.9), 0.028]),
      n % 2 ? b.look.cloth : dye(b, 'accent', 2), { tile: plain, sides: 4 });
    for (const h of [0.42, 5.3]) b.drum(gold, 0, 0, [[h, 0.16], [h + 0.1, 0.16]], { sides: 8, across: 2,
      tile: surface.gold });
    tops[row.top](b, gold);
    bar(b, [-0.52, 5.02, 0.02], [0.52, 5.02, 0.02], 0.08, wood);
    for (const s of [-1, 1]) knob(b, gold, s * 0.56, 5.02, 0.02, 0.13);
    b.at(0, 0, 0.12, 0, () => banner(b, 0, 4.94, 0, 0.82, 2, b.look.cloth));
    stones(b, { list: [[0.22, 0.1, 0.4], [-0.2, 0.16, 0.36], [0, -0.26, 0.4]] });
  },
  // Lines from mast to mast, each [from x, y, z, to x, y, z].
  bunting(b, list) {
    const { string } = DRESSINGS[b.land];
    list.forEach(([ax, ay, az, bx, by, bz], n) => {
      const long = Math.hypot(bx - ax, bz - az),
        sag = 0.035 * long,
        at = (t) => [mix(ax, bx, t), mix(ay, by, t) - sag * 4 * t * (1 - t), mix(az, bz, t)];
      b.sweep(Array.from({ length: 11 }, (_, k) => [...at(k / 10), 0.02]), dye(b, 'rope', 2), { tile: plain,
        sides: 4 });
      lines[string](b, at, long, n, [(bx - ax) / long, (bz - az) / long]);
    });
  },
};
