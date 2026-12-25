// What stands in the middle of each town, and gives it its name: the bell fountain, the harvest pole and its
// mill, the Wakelight, the great furnace, the ring of crystals and the tusk gate of the old king.
import { surface } from './paint.js';
import { ink, plain, glow, snowy } from './masonry.js';
import { palettes, spire, hoop, tusk } from './joinery.js';
import { lantern } from './fittings.js';
import { barrel, brazier } from './furniture.js';
import { pit, dais, paving } from './layout.js';
import { crystal } from './shards.js';

const tau = Math.PI * 2;
const { sin, cos, sqrt, PI } = Math;
const { iron, brass } = ink;
const dressed = 0xb7aca4; // a paler stone for lips and steps
export const straw = 0xe0b354;

// A round sheet of liquid, painted from above.
const round = (r, h) => (u, v) => [r * v * sin(u * tau), h, r * v * cos(u * tau)];
const pool = (y, r, h, color, kind = 'pool') =>
  y.liquid(round(r, h), kind, { color, flat: true, sub: [24, 2] });

// ——— Bellwick ———
function fountain(y) {
  const c = y.look ?? palettes[0];
  y.drum(
    dressed, 0, 0, [[-0.3, 2.95], [0.17, 2.9], [0.18, 2.3]], { sides: 16, across: 16, tile: surface.rock }
  );
  y.drum(c.stone, 0, 0, [[0.1, 2.3], [0.64, 2.2]], { sides: 16, across: 8, tile: surface.wall });
  y.drum(dressed, 0, 0, [
    [0.62, 2.2], [0.66, 2.48], [0.86, 2.5], [0.92, 2.4], [0.92, 2.08], [0.84, 1.98], [0.3, 1.94],
  ], {
    sides: 16,
    across: 16,
    tile: surface.rock,
  });
  for (let k = 0; k < 8; k++) {
    const a = ((k + 0.5) * tau) / 8;
    y.at(2.32 * sin(a), 0, 2.32 * cos(a), a, () => {
      y.box(dressed, 0, 0.12, 0, 0.5, 0.92, 0.42, { tile: surface.rock, top: [0.38, 0.34] });
      y.part('ball', brass, 0, 1.12, 0, 0.26, 0.26, 0.26, 0, 0, 0, surface.gold);
    });
    const b = (k * tau) / 8;
    y.at(2.28 * sin(b), 0, 2.28 * cos(b), b, () => {
      // Blue shields with a golden bell between the posts.
      y.sheet(
        (u, v) => [(u - 0.5) * 0.56 * (0.35 + 0.65 * sqrt(v)), 0.2 + v * 0.46, 0.06], c.cloth, surface.fabric,
        {}
      );
      y.part('gem', brass, 0, 0.48, 0.09, 0.16, 0.2, 0.06, 0, 0, 0, surface.gold);
    });
  }
  pool(y, 1.98, 0.74, 0x4fb7e8);
  // The stem carries an upper bowl that never stops running over.
  y.drum(c.stone, 0, 0, [[0.2, 0.86], [0.9, 0.62], [1.35, 0.44], [1.7, 0.42], [1.95, 0.62]], {
    sides: 12,
    across: 6,
    tile: surface.rock,
  });
  y.drum(dressed, 0, 0, [
    [1.9, 0.5], [2.02, 1.1], [2.24, 1.36], [2.34, 1.36], [2.34, 1.22], [2.2, 1.14], [2.1, 0.3],
  ], {
    sides: 16,
    across: 8,
    tile: surface.rock,
  });
  pool(y, 1.2, 2.29, 0x6fcdf0);
  for (let k = 0; k < 8; k++)
    y.at(0, 0, 0, (k * tau) / 8, () => {
      y.box(brass, 0, 2.28, 1.34, 0.3, 0.1, 0.22, { tile: surface.gold, top: [0.24, 0.3] });
      y.liquid(
        (u, v) => [(u - 0.5) * (0.3 + 0.24 * v), 2.33 - 1.6 * v * v, 1.42 + 0.3 * sqrt(v)],
        'fall',
        { color: 0x8fdcf5, wide: 0.5, long: 1.7, sub: [2, 7], seed: k * 3.7 },
      );
    });
  // The bell that called the valley together hangs above it under a little slate hat.
  for (let k = 0; k < 4; k++) {
    const a = ((k + 0.5) * tau) / 4;
    y.at(0.72 * sin(a), 0, 0.72 * cos(a), 0, () =>
      y.drum(dressed, 0, 0, [[2.1, 0.17], [2.5, 0.15], [2.55, 0.1], [3.95, 0.085], [4, 0.15], [4.12, 0.17]], {
        sides: 8,
        across: 2,
        tile: surface.rock,
      }),
    );
  }
  y.drum(
    dressed, 0, 0, [[4.08, 0.7], [4.1, 1.04], [4.3, 1.06], [4.31, 0.6]],
    { sides: 12, across: 6, tile: surface.rock }
  );
  y.moving(
    0,
    4,
    0,
    0.3,
    (b) => {
      b.drum(brass, 0, 0, [
        [-1.24, 0.5], [-1.2, 0.56], [-1.05, 0.46], [-0.7, 0.36], [-0.4, 0.3], [-0.24, 0.16], [-0.2, 0],
      ], {
        sides: 14,
        across: 4,
        tile: surface.gold,
      });
      b.drum(iron, 0, 0, [[-1.23, 0], [-1.2, 0.48]], { sides: 14, tile: plain, tone: () => 0.5 });
      b.part('ball', iron, 0, -1.28, 0, 0.24, 0.24, 0.24, 0, 0, 0, plain);
      b.strut([0, -0.3, 0], [0, 0.1, 0], 0.1, 0.1, iron, plain);
    },
    (o, t) => (o.rotation.x = 0.07 * sin(t * 1.3)),
  );
  y.at(
    0, 0, 0, PI / 8,
    () => spire(y, { from: 4.25, to: 6, r: 1.24, color: c.roof, sides: 12, rows: 6, thick: 0.09 })
  );
  for (let k = 0; k < 5; k++) {
    const a = k * 1.3 + 0.4;
    y.leaves((u, v) => [
      (2.75 + 0.22 * v) * sin(a + u * 0.5), 0.2 + v * 0.14, (2.75 + 0.22 * v) * cos(a + u * 0.5),
    ], 16, {
      size: 0.16,
      tints: [0x4f7a2c, 0xe83f4f, 0xffc93f, 0x6d9a38],
      spread: 1.5,
    });
  }
}

// ——— Ochre Mill ———
// Ears of wheat bound at the waist.
export function sheaf(y, x, h, z, size = 1) {
  y.at(
    x,
    h,
    z,
    y.rand() * tau,
    () => {
      y.drum(straw, 0, 0, [[0, 0.3], [0.42, 0.13], [0.5, 0.13], [0.86, 0.3], [1.12, 0.36], [1.2, 0.02]], {
        sides: 9,
        across: 3,
        tile: surface.hair,
      });
      y.drum(0x9c3a1c, 0, 0, [[0.4, 0.15], [0.52, 0.15]], { sides: 9, across: 3, tile: surface.fabric });
      for (let k = 0; k < 9; k++) {
        const a = k * 2.4,
          r = 0.12 + 0.1 * (k % 3);
        y.sweep(
          [
            [r * sin(a), 0.9, r * cos(a), 0.05],
            [r * 1.7 * sin(a), 1.32, r * 1.7 * cos(a), 0.06],
            [r * 2.3 * sin(a), 1.5, r * 2.3 * cos(a), 0.01],
          ],
          k % 2 ? 0xf3cf74 : 0xd9a441,
          { tile: surface.hair },
        );
      }
    },
    size,
  );
}
export function pumpkin(y, x, h, z, size = 0.4, color = 0xe0701c) {
  for (let k = 0; k < 6; k++) {
    const a = (k * tau) / 6;
    y.part(
      'ball', k % 2 ? color : 0xd05f14, x + 0.2 * size * sin(a), h + 0.4 * size, z + 0.2 * size * cos(a),
      size * 0.62, size * 0.8, size * 0.62, 0, a, 0, plain
    );
  }
  y.sweep(
    [[x, h + 0.7 * size, z, 0.07 * size], [x + 0.08 * size, h + size, z, 0.05 * size]], 0x5f7d34,
    { tile: plain }
  );
}
// A cord hung with little flags between two points.
function bunting(y, p, q, colors, sag = 0.5) {
  const at = (t) => [0, 1, 2].map((i) => p[i] + (q[i] - p[i]) * t - (i === 1 ? sag * sin(t * PI) : 0));
  y.sweep(
    [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => [...at(t), 0.016]),
    0xd9c79a,
    { tile: plain, hint: [0, 1, 0] },
  );
  const n = Math.max(3, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.62));
  for (let k = 0; k < n; k++) {
    const a = at((k + 0.18) / n),
      b = at((k + 0.82) / n),
      lean = (y.rand() - 0.5) * 0.16;
    y.sheet(
      (u, v) => {
        const w = 0.5 + (u - 0.5) * v;
        return [
          a[0] + (b[0] - a[0]) * w + lean * (1 - v), a[1] + (b[1] - a[1]) * w - 0.42 * (1 - v),
          a[2] + (b[2] - a[2]) * w + lean * (1 - v),
        ];
      },
      colors[k % colors.length],
      surface.fabric,
      { both: true, list: y.fittings },
    );
  }
}
function harvestpole(y) {
  const c = y.look ?? palettes[1];
  y.drum(c.stone, 0, 0, [[-0.2, 1.1], [0.22, 1], [0.24, 0.3]], { sides: 12, across: 6, tile: surface.rock });
  y.sweep(
    [[0, 0, 0, 0.19], [0.03, 3.6, 0, 0.15], [0, 7.4, 0, 0.1]], 0x8a5a34, { sides: 8, tile: surface.bark }
  );
  const ribbon = [];
  for (let k = 0; k <= 40; k++) ribbon.push([0.2 * sin(k * 0.62), 0.3 + k * 0.15, 0.2 * cos(k * 0.62), 0.05]);
  y.sweep(ribbon, c.cloth, { tile: surface.fabric, squash: 0.4, hint: [0, 1, 0] });
  // Two wreaths of ears and berries, and the first sheaf of the year on top.
  for (const [h, r] of [[6.3, 0.95], [5.1, 0.62]]) {
    hoop(y, h, r, 0.12, straw, surface.hair);
    y.leaves((u, v) => [r * sin(u * tau), h - 0.16 + 0.32 * v, r * cos(u * tau)], 60, {
      size: 0.17,
      tints: [0xc9561f, 0xe08a2a, 0xf0c04a, 0x9c3a1c],
    });
    for (let k = 0; k < 4; k++) y.strut(
      [0, h + 0.5, 0], [r * sin((k * tau) / 4), h, r * cos((k * tau) / 4)], 0.04, 0.04, 0xd9c79a, plain
    );
  }
  sheaf(y, 0, 7.1, 0, 1.15);
  // Cords run to the lamp posts and houses around the yard.
  for (
    const [x, h, z] of [[-6.4, 3.4, 8.6], [5, 3.4, 16.4], [-10, 3.4, 2.1], [-7.6, 3.6, -4], [8.4, 5.4, -3.2]]
  )
    bunting(y, [0.7 * Math.sign(x), 6.2, 0.4 * Math.sign(z)], [x, h, z], [...c.stripes, 0xe0a13a], 0.9);
  for (
    const [x, z, s] of [
      [0.8, 0.5, 0.62], [0.35, 0.95, 0.46], [-0.85, 0.35, 0.54], [-0.3, -0.9, 0.5], [0.7, -0.65, 0.4],
    ]
  )
    pumpkin(y, x, 0.1, z, s, z < 0 ? 0xe8a13a : 0xe0701c);
}

// ——— Reedwatch ———
function wakelight(y) {
  const c = y.look ?? palettes[2];
  // Three crooked trunks lashed together lean out over the landing.
  const mast = [
    [-0.2, 3.4, -0.5, 0.26], [0, 5.6, -0.42, 0.23], [0, 7.6, 0.2, 0.2], [0, 8.5, 1.3, 0.15],
    [0, 8.3, 2.2, 0.1], [0, 7.7, 2.45, 0.05],
  ];
  y.sweep(mast, c.wood, { sides: 7, tile: surface.bark });
  for (const [x, z] of [[-1.25, -0.9], [1.25, -0.8], [0.1, 1.05]])
    y.sweep([
      [x, -0.4, z, 0.24], [x * 0.55, 1.9, z * 0.62 - 0.15, 0.21], [x * 0.1, 4.3, -0.5 + z * 0.06, 0.16],
    ], c.wood, {
      sides: 7,
      tile: surface.bark,
    });
  for (const [h, r] of [[3.5, 0.44], [3.72, 0.42], [3.94, 0.4], [6.2, 0.3], [6.34, 0.3]])
    y.at(0, h, -0.45, 0, () => hoop(y, 0, r, 0.075, 0xc0a878, surface.hair));
  y.sweep(
    [[0, 6.4, -0.3, 0.1], [0, 7.3, 1.1, 0.08], [0, 8.42, 1.5, 0.07]], c.wood, { sides: 6, tile: surface.bark }
  );
  // The lamp itself: as tall as a troll, with a shawl of pond weed and glass floats.
  y.moving(
    0,
    7.62,
    2.45,
    0,
    (b) => {
      lantern(b, 0, 0, 0, 2.9, 0xe9f58a, 0x7dffb0);
      for (let k = 0; k < 10; k++) {
        const a = (k * tau) / 10,
          l = 0.7 + 0.5 * b.rand();
        b.sweep(
          [
            [0.74 * sin(a), -1.02, 0.74 * cos(a), 0.035],
            [0.84 * sin(a + 0.1), -1.2 - l * 0.5, 0.84 * cos(a + 0.1), 0.03],
            [0.76 * sin(a), -1.2 - l, 0.76 * cos(a), 0.008],
          ],
          k % 2 ? 0x4d6b35 : 0x6c7f3c,
          { tile: surface.hair },
        );
        if (k % 2) b.part(
          'ball', [0x3fc0b0, 0xe0a24a][(k >> 1) % 2], 0.86 * sin(a), -1.24 - l * 0.4, 0.86 * cos(a), 0.2, 0.2,
          0.2, 0, 0, 0, plain
        );
      }
    },
    (o, t) => {
      o.rotation.z = 0.05 * sin(t * 0.8);
      o.rotation.x = 0.035 * sin(t * 0.63 + 1);
    },
  );
  y.light(0, 5.6, 2.45, 0xd8ff8a);
  // The windlass that lowers it once a year for oil.
  y.at(0.05, 0, 1.35, 0, () => {
    for (const s of [-1, 1]) y.strut([s * 0.5, 0, 0], [s * 0.42, 1.05, 0], 0.13, 0.2, c.wood);
    y.at(
      0, 0.82, 0, 0,
      () => y.drum(0xc0a878, 0, 0, [[-0.34, 0.16], [0, 0.2], [0.34, 0.16]], { sides: 8, tile: surface.hair }),
      1, 0, PI / 2
    );
    y.strut([0.42, 0.82, 0], [0.8, 0.82, 0], 0.07, 0.07, iron, plain);
    y.strut([0.8, 0.82, 0], [0.8, 1.2, 0], 0.07, 0.07, iron, plain);
  });
  y.sweep([[0, 0.95, 1.4, 0.03], [0, 4, 0.8, 0.03], [0, 8.4, 1.4, 0.03]], 0xc0a878, { tile: plain });
  barrel(y, -1.2, 0, 0.35, 0.8);
}

// ——— Kilnkeep ———
const basalt = 0x6d6067;
// The rim, the steps and the floor of the pit. Heights are those of deck() in layout.js.
export function forgePit(y) {
  const { rings, drop, rim } = pit,
    profile = [[-0.5, rim + 0.15], [paving - 0.05, rim], [paving, rim - 0.12]];
  let h = paving;
  for (const r of rings) {
    profile.push([h, r]);
    h -= drop;
    profile.push([h, r - 0.03]);
  }
  profile.push([h, 3.4], [h, 1.6]);
  y.drum(
    basalt, 0, 0, profile,
    { sides: 48, across: 24, tile: surface.rock, tone: (u) => 0.86 + 0.2 * sin(u * 75) }
  );
  rings.forEach((r, i) => hoop(y, paving - i * drop - 0.02, r - 0.01, 0.07, 0x4a3f47, surface.armor));
  // Runnels carry the iron out of the furnace into a ring that feeds the moulds.
  const bed = h + 0.03;
  for (let k = 0; k < 4; k++)
    y.at(0, 0, 0, ((k + 0.5) * tau) / 4, () => {
      y.liquid(
        (u, v) => [(0.5 - u) * 0.44, bed + 0.12 * (1 - v), 1.4 + v * 2], 'lava',
        { wide: 0.44, long: 2, seed: k * 5, sub: [1, 3] }
      );
      for (const s of [-1, 1]) y.strut(
        [s * 0.29, bed + 0.02, 1.5], [s * 0.29, bed + 0.02, 3.35], 0.13, 0.12, 0x4a3f47, surface.armor
      );
    });
  y.liquid(
    (u, v) => [(3.36 + 0.42 * v) * sin(u * tau), bed, (3.36 + 0.42 * v) * cos(u * tau)], 'lava',
    { wide: 22, long: 0.44, sub: [48, 1] }
  );
  for (const r of [3.3, 3.84]) hoop(y, bed + 0.02, r, 0.07, 0x4a3f47, surface.armor);
  // Iron plates bridge the ring where people walk.
  for (let k = 0; k < 4; k++)
    y.at(0, 0, 0, (k * tau) / 4, () => {
      y.box(0x5a525c, 0, bed + 0.02, 3.57, 1.7, 0.07, 0.86, { tile: surface.armor, cell: 1 });
      for (const s of [-1, 1]) for (const e of [-1, 1]) y.part(
        'ball', brass, s * 0.74, bed + 0.1, 3.57 + e * 0.34, 0.09, 0.05, 0.09, 0, 0, 0, plain
      );
    });
  y.light(0, h + 1.2, 3.6, 0xff6a22);
}
function furnace(y) {
  y.drum(basalt, 0, 0, [[-0.1, 1.86], [0.42, 1.8], [0.46, 1.64], [1.7, 1.46], [2.5, 1.12], [2.9, 0.86]], {
    sides: 16,
    across: 8,
    tile: surface.wall,
  });
  for (
    const [h, r] of [[0.44, 1.82], [1.72, 1.52], [2.52, 1.18]]
  ) hoop(y, h, r, 0.09, 0x4a3f47, surface.armor);
  // The stack is riveted plate and tapers to a crown that breathes fire.
  y.drum(
    0x6b5f69, 0, 0, [[2.8, 0.88], [4.4, 0.72], [6.2, 0.6]], { sides: 12, across: 6, tile: surface.armor }
  );
  y.drum(
    0x4a3f47, 0, 0, [[6.1, 0.62], [6.2, 0.86], [6.62, 1], [6.74, 0.94], [6.7, 0.7], [6.3, 0.5]],
    { sides: 12, across: 6, tile: surface.armor }
  );
  for (const h of [3.4, 4.4, 5.4]) hoop(y, h, 0.84 - (h - 3.4) * 0.11, 0.07, brass, surface.gold);
  for (let k = 0; k < 6; k++) {
    const a = (k * tau) / 6;
    tusk(y, 0.86 * sin(a), 6.5, 0.86 * cos(a), 0.45 * sin(a), 0.45 * cos(a), 1.2);
  }
  for (let k = 0; k < 4; k++)
    y.at(0, 0, 0, ((k + 0.5) * tau) / 4, () => {
      // Each mouth is a snarling arch with bars for teeth.
      y.sheet((u, v) => [
        (u - 0.5) * 0.92 * sqrt(Math.max(0, 1 - (v * 0.98) ** 3)), 0.32 + v * 0.95, 1.72 - v * 0.1,
      ], 0xff7a1e, glow, {
        sub: [4, 6],
        tone: (u, v) => 1.25 - v * 0.85,
      });
      const arch = [];
      for (let i = 0; i <= 10; i++) {
        const a = (i / 10 - 0.5) * PI;
        arch.push([0.56 * sin(a), 0.62 + 0.66 * cos(a), 1.74 - 0.05 * cos(a), 0.11]);
      }
      y.sweep(
        [[-0.56, 0.1, 1.86, 0.12], ...arch, [0.56, 0.1, 1.86, 0.12]], 0x4a3f47, { tile: surface.armor }
      );
      for (const s of [-0.28, 0, 0.28]) y.sweep(
        [[s, 1.3 - Math.abs(s) * 0.5, 1.72, 0.05], [s, 0.9, 1.84, 0.045], [s, 0.62, 1.86, 0.008]], iron,
        { tile: plain }
      );
      tusk(y, 0.95, 1.4, 1.25, 0.9, 0.7, 2.2, 0x4a3f47);
      tusk(y, -0.95, 1.4, 1.25, -0.9, 0.7, 2.2, 0x4a3f47);
    });
  y.fire(0, 6.55, 0, 1.7);
  y.smoke(0, 7.6, 0);
  y.light(0, 2.2, 2, 0xff6a22);
}

// ——— Moonspire ———
const silver = 0xc9cfe6;
export function moonDais(y) {
  const { rings, rise } = dais,
    profile = [[-0.4, rings[0] + 0.02]];
  let h = paving;
  for (const r of rings) {
    profile.push([h + rise - 0.03, r + 0.02], [h + rise, r - 0.03]);
    h += rise;
    if (r !== rings.at(-1)) profile.push([h, rings[rings.indexOf(r) + 1] + 0.02]);
  }
  profile.push([h, 4.9]);
  y.drum(0xb9aecb, 0, 0, profile, { sides: 48, across: 24, tile: surface.rock });
  rings.forEach((r, i) => hoop(y, paving + (i + 1) * rise - 0.02, r, 0.03, silver, surface.armor));
}
// Hangs in the air above everybody's head: two rings of silver, eight crystals and the shard they circle.
export function crystalRing(y) {
  y.moving(
    0,
    4.3,
    0,
    0,
    (b) => {
      b.at(0, -1.7, 0, 0, () => crystal(b, 0, 0, 0, 3.4, 0xd28cff, 0, 0, 0.2));
      b.at(0, -1.55, 0, 0, () => crystal(b, 0, 0, 0, 1.4, 0xd28cff, PI, 0, 0.3));
    },
    (o, t) => {
      o.position.y = 0.16 * sin(t * 0.7);
      o.rotation.y = -t * 0.12;
    },
  );
  y.moving(
    0,
    4.2,
    0,
    0,
    (b) => {
      hoop(b, 0, 3.1, 0.1, silver, surface.armor);
      hoop(b, 0.02, 2.86, 0.035, 0xe59cff, glow);
      for (let k = 0; k < 8; k++) {
        const a = (k * tau) / 8;
        b.at(3.1 * sin(a), 0, 3.1 * cos(a), a, () => {
          crystal(b, 0, -0.1, 0, k % 2 ? 0.75 : 1.25, k % 2 ? 0x9fb4ff : 0xd28cff, 0, 0, 0.2);
          crystal(b, 0, 0.1, 0, k % 2 ? 0.45 : 0.75, k % 2 ? 0x9fb4ff : 0xd28cff, PI, 0, 0.3);
          b.drum(
            silver, 0, 0, [[-0.16, 0.22], [0, 0.3], [0.16, 0.22]],
            { sides: 6, across: 3, tile: surface.armor }
          );
        });
      }
    },
    (o, t) => {
      o.rotation.set(0.09 * sin(t * 0.4), t * 0.2, 0.09 * cos(t * 0.4));
      o.position.y = 0.1 * sin(t * 0.7 + 1);
    },
  );
  y.moving(
    0,
    4.2,
    0,
    0,
    (b) => {
      hoop(b, 0, 2.05, 0.07, brass, surface.gold);
      for (let k = 0; k < 12; k++) {
        const a = (k * tau) / 12;
        b.part(
          'gem', k % 3 ? 0xe59cff : 0xfff0b0, 2.05 * sin(a), 0, 2.05 * cos(a), 0.16, k % 3 ? 0.24 : 0.42,
          0.16, 0, a, 0, glow
        );
      }
    },
    (o, t) => o.rotation.set(1.15 + 0.1 * sin(t * 0.3), 0, -t * 0.34, 'ZXY'),
  );
  y.light(0, 4.2, 0, 0xd08cff);
}

// ——— Highrest ———
// The tusks of the beast that the first king slew, set over his stone.
function statue(y) {
  const bone = 0xe9dfc6,
    granite = 0x8f9bab;
  y.box(granite, 0, -0.3, 0, 4.4, 0.52, 3.4, { tile: surface.rock, top: [4.2, 3.2], cell: 1.2 });
  y.box(granite, 0, 0.2, 0, 3.4, 0.24, 2.4, { tile: surface.rock, top: [3.2, 2.2], cell: 1.2 });
  y.at(0, 0.36, 0, 0, () => {
    y.box(
      0x76859a, 0, 0, 0, 1.75, 4.5, 0.72,
      { tile: surface.rock, cell: 4, top: [1.3, 0.5], bulge: 0.05, slant: [0.4, 0.1] }
    );
    for (const e of [0, PI])
      y.at(0, 0, 0, e, () => {
        // Runes run up the edge like a serpent, and one great sign stands in the middle.
        const vine = [];
        for (let k = 0; k <= 26; k++) vine.push(
          [0.5 * sin(k * 0.72) * (1 - k * 0.008), 0.5 + k * 0.13, 0.42 - k * 0.0045, 0.035]
        );
        y.sweep(vine, 0x7fd8ff, { tile: glow });
        y.sweep(vine.map(([a, b, d]) => [-a, b, d + 0.004, 0.028]), 0x9fb6d0, { tile: surface.rock });
      });
  });
  for (const s of [-1, 1]) {
    y.sweep(
      [
        [s * 1.55, 0.2, 0, 0.34], [s * 2.25, 1.5, 0.12, 0.33], [s * 2.4, 3, 0.1, 0.29], [s * 2, 4.6, 0, 0.23],
        [s * 1.1, 5.9, -0.05, 0.15], [s * 0.2, 6.5, 0, 0.03],
      ],
      bone,
      { sides: 9, tile: surface.rock },
    );
    for (const [x, h, r] of [[1.9, 0.85, 0.42], [2.32, 1.95, 0.4], [2.06, 4.45, 0.3]])
      y.at(
        s * x, h, 0.08, 0, () => hoop(y, 0, r, 0.09, brass, surface.gold), 1, 0,
        -s * [0.5, 0.1, -0.5][[0.85, 1.95, 4.45].indexOf(h)]
      );
    y.part('drift', 0xffffff, s * 2.2, 3.62, 0.1, 0.5, 0.2, 0.46, 0, 0, s * 0.5, snowy);
    brazier(y, s * 1.75, 0.22, 1.35, 0.75);
  }
  y.part('drift', 0xffffff, 0, 4.98, 0, 1.24, 0.34, 0.56, 0, 0, 0.3, snowy);
  y.part('drift', 0xffffff, 0, 0.44, -0.9, 2.6, 0.24, 1, 0, 0, 0, snowy);
}
export const centrepieces = { fountain, harvestpole, wakelight, furnace, statue };
