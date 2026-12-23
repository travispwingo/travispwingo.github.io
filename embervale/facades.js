// The gates of the dungeons, facing +X towards the town road.
import { surface } from './paint.js';
import { gnarledTree } from './framing.js';
import { ink, plain, glow, snowy } from './masonry.js';
import { spire, tusk, icicles } from './joinery.js';
import { ivy } from './fittings.js';
import { brazier, menhir, skull } from './furniture.js';
import { mossy } from './setpieces.js';
import { iceSpike } from './shards.js';

const { brass } = ink;

// A hooded giant leaning on a sword, or a smith resting on a hammer.
function colossus(y, color, tool, trim = brass) {
  y.box(color, 0, -0.3, 0, 2.5, 1.2, 2.3, { tile: surface.wall, top: [2.2, 2], cell: 1.3 });
  y.box(color, 0, 0.9, 0, 2.4, 0.24, 2.2, { tile: surface.rock });
  y.drum(
    color,
    0,
    0,
    [
      [1.1, 0.98],
      [2.4, 0.78],
      [3.7, 0.72],
      [4.6, 0.92],
      [5.1, 0.55],
      [5.25, 0.3],
    ],
    { sides: 10, across: 4, tile: surface.rock },
  );
  y.drum(
    trim,
    0,
    0,
    [
      [3.25, 0.76],
      [3.5, 0.75],
    ],
    { sides: 10, tile: surface.gold },
  );
  y.drum(
    color,
    0,
    0.1,
    [
      [5.05, 0.34],
      [5.45, 0.5],
      [5.9, 0.42],
      [6.3, 0.05],
    ],
    { sides: 8, across: 4, tile: surface.rock },
  );
  y.part('ball', 0x1a1218, 0, 5.52, 0.42, 0.56, 0.62, 0.42, 0, 0, 0, plain);
  for (const s of [-1, 1]) {
    y.sweep(
      [
        [s * 0.78, 4.75, 0, 0.4],
        [s * 1.08, 3.9, 0.35, 0.27],
        [s * 0.5, 3.35, 0.95, 0.22],
        [s * 0.1, 3.3, 1.12, 0.2],
      ],
      color,
      { sides: 7, tile: surface.rock, hint: [0, 0, 1] },
    );
    y.part('ball', color, s * 0.92, 4.75, 0, 0.95, 0.75, 1, 0, 0, 0, surface.rock);
  }
  if (tool === 'hammer') {
    y.strut([0, 1.2, 1.12], [0, 3.5, 1.12], 0.2, 0.2, color, surface.rock);
    y.box(trim, 0, 1.1, 1.12, 1.3, 0.75, 0.75, { tile: surface.gold });
  } else {
    y.box(color, 0, 1.1, 1.12, 0.34, 2.1, 0.14, { tile: surface.rock, top: [0.46, 0.16] });
    y.strut([-0.55, 3.2, 1.12], [0.55, 3.2, 1.12], 0.17, 0.2, trim, surface.gold);
    y.strut([0, 3.2, 1.12], [0, 3.8, 1.12], 0.16, 0.16, trim, surface.gold);
  }
}
export function facade(y, id, ground) {
  // The road passes to the south, so the gate looks straight down its own avenue at whoever comes along it.
  // Everything is measured from its own threshold, which may lie well above or below the town.
  const sill = ground(0, 0);
  y.at(0, sill, 0, 0, () => {
    const g = (x, z) => ground(x, z) - sill;
    const look = {
      1: { wall: 0x8d8a80, trim: brass, light: 0x7dffb0, rock: 0x7f7c70, leaf: mossy, tool: 'sword' },
      3: {
        wall: 0x6a565e,
        trim: 0xb5743a,
        light: 0xff6a22,
        rock: 0x54464e,
        leaf: [0x6b3a2c],
        tool: 'hammer',
      },
      5: {
        wall: 0x9fb0c4,
        trim: 0xb9d5f0,
        light: 0x6fd8ff,
        rock: 0x92a3b8,
        leaf: [0xdcecff, 0xb9d5f0],
        tool: 'sword',
      },
    }[id];
    const { wall, trim, light, rock, leaf } = look;
    const back = -2.6;
    // Piers, lintel and three receding orders frame a mouth 4.4 m wide.
    for (const s of [-1, 1]) {
      y.box(wall, s * 3.9, -0.4, back, 3.1, 7.2, 3, { tile: surface.wall, top: [2.7, 2.6], cell: 1.7 });
      y.box(wall, s * 7, -0.4, back - 0.5, 3.4, 5.2, 2.6, { tile: surface.wall, top: [3, 2.2], cell: 1.7 });
      y.box(wall, s * 7, 4.8, back - 0.5, 3.5, 0.45, 2.7, { tile: surface.rock });
      y.box(wall, s * 3.9, 6.8, back, 3.2, 0.5, 3.1, { tile: surface.rock });
      y.box(wall, s * 2.75, -0.3, back + 1.65, 1.1, 0.9, 1.1, { tile: surface.rock });
      y.drum(
        wall,
        s * 2.75,
        back + 1.65,
        [
          [0.5, 0.46],
          [4.2, 0.4],
        ],
        { sides: 10, across: 4, tile: surface.wall },
      );
      for (const h of [0.6, 2.3, 4])
        y.drum(
          trim,
          s * 2.75,
          back + 1.65,
          [
            [h, 0.48],
            [h + 0.18, 0.48],
          ],
          { sides: 10, tile: surface.gold },
        );
      y.box(wall, s * 2.75, 4.15, back + 1.65, 1.15, 0.5, 1.15, { tile: surface.rock, top: [1.4, 1.35] });
      y.at(s * 7, 0, back + 1.95, 0, () => colossus(y, wall, look.tool, trim));
      y.at(s * 5.2, g(s * 5.2, 3.6), 3.6, 0, () => brazier(y, 0, 0, 0, 1.5, id === 3 ? undefined : light));
      for (let k = 0; k < 3; k++)
        y.at(s * 3.9, 1.6 + k * 1.7, back + 1.5, 0, () => {
          const line = (a, b, c, d) =>
            y.sweep(
              [
                [a, b, 0.03, 0.045],
                [c, d, 0.03, 0.045],
              ],
              light,
              { tile: glow },
            );
          line(-0.3, 0, 0, 0.6);
          line(0, 0.6, 0.3, 0);
          line(k % 2 ? -0.3 : 0.3, 1, 0, 0.6);
        });
    }
    y.sheet((u, v) => [(u - 0.5) * 5, v * 6, back - 0.4], 0x0d0a12, plain, {});
    const n = 13;
    for (const [r, z, w] of [
      [2.55, back + 1.65, 1.2],
      [3.25, back + 0.95, 1.4],
    ])
      for (let k = 0; k < n; k++) {
        const a = ((k + 0.5) / n - 0.5) * Math.PI;
        const key = k === 6;
        y.at(
          r * Math.sin(a),
          4.5 + r * Math.cos(a) * 0.82,
          z,
          0,
          () =>
            y.box(key ? trim : wall, 0, -0.4, 0, (r * 3.05) / n, key ? 1.1 : 0.95, w, {
              tile: key ? surface.gold : surface.rock,
              cell: 2,
              top: [(r * 4) / n, w],
            }),
          1,
          0,
          -a,
        );
      }
    // The attic storey and its crown.
    y.box(wall, 0, 7.1, back - 0.2, 8.6, 1.6, 2.4, { tile: surface.wall, cell: 1.7, top: [7.8, 2.1] });
    y.box(wall, 0, 8.6, back - 0.2, 8.6, 0.4, 2.7, { tile: surface.rock });
    for (let k = 0; k < 15; k++)
      y.part('gem', trim, (k / 14 - 0.5) * 7.6, 7.75, back + 1.02, 0.42, 0.62, 0.18, 0, 0, 0, surface.gold);
    if (id === 1) {
      y.at(0, 8.85, back + 0.2, 0, () => skull(y, 0, 0, 0, 5.4, 0, true));
      for (const s of [-1, 1])
        y.at(s * 3.3, 9, back, 0, () =>
          spire(y, {
            from: 0,
            to: 2.9,
            r: 0.95,
            color: wall,
            sides: 8,
            rows: 5,
            thick: 0.08,
            tile: surface.rock,
          }),
        );
    } else if (id === 3) {
      for (const s of [-1, 1]) {
        y.at(s * 2.9, 9, back - 0.3, 0, () => {
          y.drum(
            wall,
            0,
            0,
            [
              [0, 0.95],
              [2.6, 0.7],
              [2.7, 0.9],
              [3, 0.9],
              [3.01, 0.5],
            ],
            { sides: 10, across: 5, tile: surface.wall },
          );
          y.fire(0, 2.7, 0, 1);
          y.smoke(0, 3.2, 0);
        });
        for (const q of [0, 1, 2])
          tusk(y, s * (5.6 + q * 1.35), 5.2, back - 0.3, s * 0.7, 0.4, 2.6 - q * 0.4);
        // A crack in the ground on either side, with the fire of the halls below in it.
        y.sheet(
          (u, v) => {
            const z = back + 1.1 + 9.4 * v,
              x = s * (5.1 + 0.34 * Math.sin(z * 1.15) + 0.12 * Math.sin(z * 3.7)),
              wide = 0.13 + 0.34 * (1 - v) + 0.07 * Math.sin(z * 5.3),
              X = x + (u - 0.5) * wide * Math.min(1, 9 * (1 - v));
            return [X, g(X, z) + 0.035, z];
          },
          0xff5a14,
          glow,
          { sub: [4, 34], flip: true, tone: (u) => 1.15 - 1.9 * Math.abs(u - 0.5) },
        );
      }
      // The first anvil, still hot, crowns the gate.
      y.at(0, 8.95, back - 0.1, 0, () => {
        y.box(trim, 0, 0, 0, 2.6, 0.5, 1.7, { tile: surface.rock, top: [2, 1.3] });
        y.box(trim, 0, 0.5, 0, 1.3, 0.9, 1, { tile: surface.rock });
        y.box(trim, 0, 1.4, 0, 3, 0.85, 1.4, { tile: surface.gold, cell: 3, top: [3.4, 1.5] });
        y.sweep(
          [
            [1.5, 1.95, 0, 0.42],
            [2.4, 2.05, 0, 0.27],
            [3.2, 2.2, 0, 0.02],
          ],
          trim,
          { sides: 8, tile: surface.gold },
        );
        y.box(0xff6a22, 0, 2.2, 0, 3.1, 0.1, 1.2, { tile: glow, tone: () => 0.5 });
      });
    } else {
      for (const [x, h] of [
        [0, 6.4],
        [-1.7, 4.4],
        [1.7, 4.6],
        [-3.2, 3],
        [3.2, 3.1],
        [-6.4, 3.4],
        [6.6, 3.7],
        [-8, 2.2],
        [8.1, 2.4],
      ])
        y.at(x, Math.abs(x) > 5 ? 5.1 : 8.9, back - 0.2, x, () => iceSpike(y, h, 3));
      icicles(y, (t) => [(t - 0.5) * 8.2, 8.6, back + 1.15], 17, 1.5);
      for (const s of [-1, 1]) icicles(y, (t) => [s * 7 + (t - 0.5) * 3.3, 4.85, back + 0.85], 7, 1.2);
      y.sheet(
        (u, v) => [(u - 0.5) * 8.7, 9.02 + 0.3 * Math.sin(v * Math.PI), back + 1.15 - v * 2.6],
        0xffffff,
        snowy,
        { sub: [10, 4], tone: (u, v) => 0.85 + 0.2 * v },
      );
    }
    // A long mound swallows the hall behind.
    const swell = (x, d) =>
      7.6 *
      Math.max(0, 1 - (x / 11.4) ** 2) ** 0.7 *
      Math.sin(Math.min(1, 0.42 + d * 0.75) * Math.PI) ** 0.8 *
      (1 + 0.07 * Math.sin(x * 1.3 + d * 7));
    const mound = (u, v) => {
      const x = (u - 0.5) * 22.6;
      return [x, swell(x, v) - 0.4, back - 0.7 - 9.4 * v * Math.sqrt(1.02 - (x / 11.4) ** 2)];
    };
    y.sheet(mound, rock, surface.rock, { across: 8, rise: 4, sub: [3, 3], tone: (u, v) => 0.72 + 0.3 * v });
    for (const s of [-1, 1])
      for (let k = 0; k < 4; k++) {
        const size = 2.6 - k * 0.35;
        y.rock(
          s * (8.4 + k * 0.75),
          0.5 - k * 0.12,
          back - 0.9 - k * 1.7,
          size,
          size * 0.85,
          size,
          k + s,
          rock,
        );
      }
    if (id !== 5)
      y.leaves((u, v) => mound(u, v * 0.75).map((n, i) => (i === 1 ? n + 0.05 : n)), 300, {
        size: 0.5,
        tints: leaf,
        spread: 1.7,
      });
    if (id === 1)
      for (const s of [-1, 1]) {
        ivy(y, s * 5.3, 0, back + 1.6, 1.8, 6, 0, leaf);
        ivy(y, s * 1.9, 5.8, back + 1.2, 1.6, 2.6, 0, leaf);
      }
    for (let k = 0; k < 3; k++)
      y.box(wall, 0, -0.25, back + 2.5 + k * 0.7, 6.4 + k * 0.6, 0.42 - k * 0.09, 1, {
        tile: surface.rock,
        cell: 1.5,
      });
    // Standing stones, then two old trees with their lanterns lit, mark the avenue from the road.
    for (const s of [-1, 1]) {
      const x = s * 6.3,
        z = 7.4;
      y.at(x, g(x, z), z, -s * 0.4, () => menhir(y, 0, 0, 2.6, 0, light, rock, leaf));
      const X = s * 9,
        Z = 10.4;
      y.at(X, g(X, Z) - 0.1, Z, s > 0 ? Math.PI : 0, () => gnarledTree(y, id, { glass: light, light }), 0.86);
    }
    y.light(0, 3.2, back + 1.4, light);
  });
}
