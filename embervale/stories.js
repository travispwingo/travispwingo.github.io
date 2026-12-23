// One quiet place in each land that no quest leads to. Whoever finds it may guess what happened there;
// haunts.js says where they lie and what stops a walker.
import { surface } from './paint.js';
import { ink, plain, glow, snowy } from './masonry.js';
import { hoop } from './joinery.js';
import { banner, casement, ivy, lantern } from './fittings.js';
import { barrel, bench, sack, skull } from './furniture.js';
import { column, mossy } from './setpieces.js';
import { turned } from './haunts.js';
import { iceSpike } from './shards.js';

const tau = Math.PI * 2;
const { sin, cos, abs, PI } = Math;
const { oak, pale, iron, brass } = ink;

const candle = (y, x, h, z, tall = 0.2, flame = 0xffc65a) => {
  y.strut([x, h, z], [x, h + tall, z], 0.075, 0.075, 0xefe6d2, plain);
  y.part('gem', flame, x, h + tall + 0.09, z, 0.075, 0.17, 0.075, 0, 0, 0, glow);
};
const flower = (y, x, h, z, tint, tall = 0.24) => {
  y.sweep([[x, h, z, 0.014], [x + 0.04, h + tall, z + 0.02, 0.01]], 0x5a8a3a, { tile: plain });
  for (let k = 0; k < 5; k++) y.part(
    'gem', tint, x + 0.04 + 0.055 * cos(k * 1.257), h + tall + 0.02, z + 0.02 + 0.055 * sin(k * 1.257), 0.075,
    0.035, 0.075, 0, 0, 0, plain
  );
  y.part('gem', 0xffd24a, x + 0.04, h + tall + 0.045, z + 0.02, 0.05, 0.045, 0.05, 0, 0, 0, plain);
};
function cup(y, x, h, z, color = 0xe9e2d0) {
  y.drum(
    color, x, z,
    [[h, 0.05], [h + 0.02, 0.06], [h + 0.11, 0.075], [h + 0.115, 0.06], [h + 0.06, 0.04], [h + 0.061, 0]],
    { sides: 8, tile: plain }
  );
}
// A round table for two.
function table(y, x, z) {
  y.drum(
    0x8a5c36, x, z,
    [
      [-0.05, 0.34], [0.05, 0.3], [0.08, 0.09], [0.66, 0.08], [0.7, 0.3], [0.72, 0.68], [0.79, 0.68],
      [0.8, 0],
    ],
    { sides: 12, across: 4, tile: surface.wood }
  );
}
function chair(y, x, z, yaw, color = 0x7a5135) {
  y.at(x, 0, z, yaw, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) y.strut(
      [a * 0.24, 0, b * 0.22], [a * 0.21, b < 0 ? 1.2 : 0.47, b * 0.2 - (b < 0 ? 0.08 : 0)], 0.06, 0.06, color
    );
    y.box(color, 0, 0.44, 0, 0.52, 0.07, 0.5, { tile: surface.wood, cell: 1 });
    for (const h of [0.72, 0.98]) y.box(
      color, 0, h, -0.25, 0.44, 0.13, 0.05, { tile: surface.wood, cell: 1 }
    );
  });
}

// A painted wagon that has not moved for so long that the ivy holds its wheels.
function hermit(y) {
  y.at(0, 0, -1.6, 0, () => {
    for (const s of [-1, 1])
      for (const z of [-1.2, 1.2])
        y.at(s * 1.12, 0.62, z, PI / 2, () => {
          y.at(0, 0, 0, 0, () => {
            for (const [r0, r1, c] of [[0.62, 0.5, 0xc9a13b], [0.14, 0, 0xa8391f]]) y.drum(
              c, 0, 0, [[-0.06, r1], [-0.06, r0], [0.06, r0], [0.06, r1]], { sides: 16, tile: surface.wood }
            );
            for (let k = 0; k < 8; k++) y.strut(
              [0, 0, 0], [0.54 * sin((k * tau) / 8), 0, 0.54 * cos((k * tau) / 8)], 0.06, 0.05, 0xa8391f
            );
          }, 1, PI / 2);
        });
    y.box(oak, 0, 0.78, 0, 1.9, 0.16, 3.7, { tile: surface.wood, cell: 1 });
    y.box(0x3f8a6c, 0, 0.92, 0, 1.9, 1.75, 3.4, { tile: surface.plaster, cell: 1.1, top: [2.3, 3.7] });
    for (const s of [-1, 1]) for (const z of [-1.72, 1.72]) y.strut(
      [s * 0.98, 0.9, z], [s * 1.17, 2.7, z * 1.08], 0.13, 0.13, 0xd8a53e, surface.wood
    );
    y.sheet(
      (u, v) => { const a = (u - 0.5) * PI; return [1.42 * sin(a), 2.62 + 0.78 * cos(a), (v - 0.5) * 4.3]; },
      0x8c3322, surface.wood, { across: 3, rise: 2, sub: [4, 1], flip: true, both: true }
    );
    for (const z of [-1, 1]) {
      y.sheet(
        (u, v) => { const a = (u - 0.5) * PI; return [1.18 * sin(a) * z, 2.6 + 0.66 * cos(a) * v, z * 1.9]; },
        0x3f8a6c, surface.plaster, { sub: [8, 1] }
      );
      const rim = [];
      for (let k = 0; k <= 10; k++) rim.push(
        [1.42 * sin((k / 10 - 0.5) * PI), 2.6 + 0.8 * cos((k / 10 - 0.5) * PI), z * 2.16, 0.07]
      );
      y.sweep(rim, 0xd8a53e, { tile: surface.wood });
    }
    for (const s of [-1, 1]) y.at(
      0, 0, 0, (s * PI) / 2,
      () => casement(
        y, 0, 1.62, 1.08, 0.8, 0.72, { arch: 0.2, frame: 0xd8a53e, box: [0xe83f4f, 0xffffff, 0xffc93f] }
      )
    );
    y.box(0xd8a53e, 0, 0.92, 1.78, 0.92, 1.62, 0.06, { tile: surface.wood, cell: 1 });
    for (const [h, c] of [[0.96, 0x7a2f23], [1.76, 0x2d6b55]]) y.box(
      c, 0, h, 1.83, 0.78, 0.72, 0.05, { tile: surface.wood, cell: 1 }
    );
    y.part('ball', brass, 0.28, 1.62, 1.9, 0.08, 0.08, 0.08, 0, 0, 0, plain);
    for (let k = 0; k < 3; k++) y.box(
      0x8a5c36, 0, 0.12 + k * 0.27, 2.75 - k * 0.32, 0.95, 0.07, 0.3, { tile: surface.wood, cell: 1 }
    );
    for (const s of [-1, 1]) y.strut([s * 0.42, 0, 2.85], [s * 0.42, 0.86, 1.95], 0.07, 0.07, oak);
    y.drum(
      iron, 0.55, -0.9, [[3, 0.12], [3.9, 0.12], [3.92, 0.2], [4.05, 0.14], [4.06, 0]],
      { sides: 8, tile: plain }
    );
    y.smoke(0.55, 4.1, -0.9);
    lantern(y, 0.72, 2.55, 2.2, 0.62);
    ivy(y, -0.7, 0, 1.94, 1.1, 1.7);
    y.leaves((u, v) => [1.2, 0.1 + v * 1.1, (u - 0.5) * 3.6], 60, { size: 0.24, tints: mossy });
  });
  table(y, -3.6, 2);
  chair(y, -4.6, 2.1, PI / 2);
  chair(y, -2.6, 1.8, -PI / 2 - 0.35);
  cup(y, -3.9, 0.8, 2.1);
  cup(y, -3.3, 0.8, 1.9);
  y.drum(
    0x3f5f8a, -3.55, 2.25, [[0.8, 0.1], [0.92, 0.15], [1.02, 0.09], [1.06, 0.03], [1.09, 0]],
    { sides: 9, tile: plain }
  );
  // A game of stones that waits for the next move.
  y.box(0xe6c98f, -3.62, 0.8, 1.72, 0.36, 0.03, 0.3, { tile: plain });
  for (let k = 0; k < 7; k++) y.part(
    'ball', k % 2 ? 0x2a2430 : 0xf6f1e4, -3.75 + 0.07 * ((k * 3) % 5), 0.85, 1.62 + 0.06 * ((k * 2) % 4),
    0.05, 0.035, 0.05, 0, 0, 0, plain
  );
  // Two hives, and the garden that feeds them.
  for (const z of [-2.6, -0.6]) {
    y.box(0x7a5135, 4.7, 0, z, 0.95, 0.4, 0.95, { tile: surface.wood, cell: 0.8 });
    const rolls = [];
    for (let k = 0; k <= 7; k++) rolls.push([0.4 + k * 0.115, 0.42 * cos((k / 7.6) * 1.5) + 0.03 * (k % 2)]);
    y.drum(0xd9ab55, 4.7, z, [...rolls, [1.27, 0]], { sides: 12, across: 6, tile: surface.hair });
    y.part('ball', 0x2a1c18, 4.7 - 0.36, 0.56, z, 0.14, 0.16, 0.2, 0, 0, 0, plain);
  }
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 5; k++) {
      const [x, z] = [2.3 + k * 0.55, 3 + j * 0.75];
      y.part('ball', 0x4d3626, x, 0, z, 0.6, 0.2, 0.55, 0, 0, 0, plain);
      if (j === 1) for (let i = 0; i < 6; i++) y.sweep(
        [
          [x, 0.08, z, 0.03], [x + 0.17 * cos(i), 0.22, z + 0.17 * sin(i), 0.05],
          [x + 0.24 * cos(i), 0.17, z + 0.24 * sin(i), 0.01],
        ],
        0x7fae5a, { tile: plain }
      );
      else flower(y, x, 0.06, z, [0xe83f4f, 0xffc93f, 0xb98cff][(j + k) % 3], 0.3);
    }
  sack(y, 1.5, 0, 0.8, 0.6);
}
// Two came here every spring to settle an old quarrel. Then only one came.
function duel(y, g) {
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * tau;
    y.rock(
      5.3 * sin(a), g(5.3 * sin(a), 5.3 * cos(a)) + 0.08, 5.3 * cos(a), 0.68, 0.46, 0.56, a, 0xe6e0d2, true
    );
  }
  for (const [x, c] of [[-7, 0x2149a8], [7, 0xa81f1c]]) {
    y.sweep([[x, -0.8, -2, 0.09], [x, 4.6, -2, 0.06]], oak, { sides: 6, tile: surface.wood });
    y.strut([x - 0.7, 4.3, -2], [x + 0.7, 4.3, -2], 0.08, 0.08, oak);
    banner(y, x, 4.25, -1.93, 1.25, 2.4, c);
  }
  // His own sword still stands in the middle, where he laid it down.
  const sword = (x, h, z, lean, ribbon) =>
    y.at(x, h, z, 0.4, () => {
      y.box(0xd5dbe6, 0, 0, 0, 0.13, 1.15, 0.035, { tile: surface.armor, top: [0.16, 0.035] });
      y.box(brass, 0, 1.12, 0, 0.52, 0.09, 0.1, { tile: surface.gold });
      y.strut([0, 1.18, 0], [0, 1.5, 0], 0.07, 0.07, 0x5d3a28, surface.leather);
      y.part('ball', brass, 0, 1.54, 0, 0.12, 0.12, 0.12, 0, 0, 0, surface.gold);
      y.sheet(
        (u, v) => [0.05 + 0.5 * v, 1.2 - 0.55 * v + 0.05 * sin(v * 9), 0.06 * sin(v * 7) + (u - 0.5) * 0.13],
        ribbon, surface.fabric, { sub: [1, 5], both: true }
      );
    }, 1, lean, lean * 0.6);
  sword(0, 0.02, 0, 0.12, 0xa81f1c);
  y.at(0, g(0, -7.4), -7.4, 0, () => {
    y.sheet(
      (u, v) => {
        const [r, a] = [v * (1.25 + 0.55 * abs(cos(u * tau))), u * tau];
        return [r * sin(a) * 0.8, 0.42 * cos(v * PI / 2) + 0.02, r * cos(a)];
      },
      0x7a5c3c, surface.dirt, { across: 5, sub: [4, 4], flip: true }
    );
    y.box(0xb7aca4, 0, -0.2, -1.55, 1.15, 1.45, 0.26, { tile: surface.rock, cell: 1, top: [1, 0.22] });
    y.sheet(
      (u, v) => { const a = (u - 0.5) * PI; return [0.5 * sin(a), 1.24 + 0.34 * cos(a) * v, -1.44]; },
      0xb7aca4, surface.rock, { sub: [8, 1] }
    );
    sword(0.02, 0.4, -1.2, -0.12, 0x2149a8);
    y.drum(
      0x2b3d66, -0.36, -1.5, [[1.24, 0.34], [1.27, 0.32], [1.29, 0.17], [1.46, 0.14], [1.48, 0]],
      { sides: 10, tile: surface.fabric }
    );
    for (let k = 0; k < 13; k++) flower(
      y, 0.7 * sin(k * 2.4), 0.3 - 0.06 * (k % 3), 0.2 + 0.8 * cos(k * 2.4),
      [0xffffff, 0xffc93f, 0xe86f9a][k % 3], 0.2
    );
    y.drum(0xb98a4a, 0.95, 0.5, [[0, 0.17], [0.24, 0.25], [0.25, 0.2]], { sides: 9, tile: surface.hair });
    for (let k = 0; k < 6; k++) flower(y, 0.95 + 0.12 * cos(k), 0.2, 0.5 + 0.12 * sin(k), 0xffffff, 0.22);
  });
  y.at(0, g(5.6, 5), 0, 0, () => {
    bench(y, 5.6, 5, PI + 0.8);
    y.drum(
      0x3f6a35, 5.1, 5.5, [[0.55, 0.06], [0.72, 0.06], [0.8, 0.025], [0.92, 0.025], [0.93, 0]],
      { sides: 8, tile: plain }
    );
    for (const s of [-1, 1]) cup(y, 5.6 + s * 0.16, 0.55, 5 - s * 0.16, 0xb9854a);
  });
}
// The mire took the village and left the chapel. The floor lies a hand's width under the water.
function chapel(y) {
  const wall = 0x8a9a92,
    trim = 0xa9b5a8;
  y.box(0x5d6a66, 0, -1.4, -1.2, 6.8, 1.05, 9.4, { tile: surface.rock, cell: 1.4 });
  // Both walls of the nave, broken lower towards the door.
  for (const s of [-1, 1])
    for (const [z, h] of [[-4.4, 5], [-1.2, 4], [1.9, 2.6]]) {
      y.box(wall, s * 3.1, -1, z, 0.75, h + 1, 1.5, { tile: surface.wall, cell: 1.3, slant: [0, -0.16] });
      y.box(
        trim, s * 3.62, -1, z, 0.55, h * 0.62 + 1, 0.8, { tile: surface.rock, cell: 1.2, top: [0.25, 0.7] }
      );
      if (z < 1)
        y.at(s * 3.1, 0, z + 1.55, PI / 2, () => {
          y.sweep(
            [
              [-0.85, h * 0.55, 0, 0.2], [-0.62, h * 0.8, 0, 0.2], [0, h * 0.98, 0, 0.2],
              [0.62, h * 0.8, 0, 0.18], [0.85, h * 0.5, 0, 0.18],
            ],
            trim, { tile: surface.rock }
          );
          y.box(wall, 0, -1, 0, 1.8, 1.9, 0.6, { tile: surface.wall, cell: 1.2 });
        });
    }
  // The east wall, with its glass still whole and somebody's light behind it.
  y.box(wall, 0, -1, -5.6, 6.8, 3, 0.8, { tile: surface.wall, cell: 1.5 });
  for (const s of [-1, 1]) y.box(
    wall, s * 2.35, 2, -5.6, 2.1, 3.3, 0.8,
    { tile: surface.wall, cell: 1.5, top: [1.2, 0.8], slant: [-s * 0.5, 0] }
  );
  const pane = (r, h) => (u, v) => { const a = u * tau; return [r * v * sin(a), h + r * v * cos(a), -5.12]; };
  y.sheet(
    pane(1.15, 3.6), 0x8fe8d8, glow,
    {
      sub: [12, 2], tone: (u, v) => (v < 0.4 ? 0.95 : 0.42 + 0.22 * Math.round(0.5 + 0.5 * sin(u * tau * 6))),
    }
  );
  for (let k = 0; k < 6; k++) y.strut(
    [0, 3.6, -5.08], [1.15 * sin((k * tau) / 6), 3.6 + 1.15 * cos((k * tau) / 6), -5.08], 0.07, 0.05, trim,
    surface.rock
  );
  for (const r of [0.46, 1.2]) y.at(
    0, 3.6, -5.08, 0,
    () => y.at(0, 0, 0, 0, () => hoop(y, 0, r, r > 1 ? 0.13 : 0.05, trim, surface.rock), 1, PI / 2)
  );
  // The altar, dry by a finger, and every candle lit.
  y.box(trim, 0, -0.6, -4, 2.3, 1.25, 0.95, { tile: surface.rock, cell: 1, top: [2.5, 1.1] });
  y.sheet(
    (u, v) => [(u - 0.5) * 0.9, 0.67 + 0.01 * sin(u * 9), -4.5 + v * 1.1], 0x1f6b5a, surface.fabric,
    { sub: [1, 2] }
  );
  for (let k = 0; k < 9; k++) candle(
    y, -1.05 + k * 0.26, 0.66, -3.8 - 0.25 * (k % 3), 0.14 + 0.09 * ((k * 5) % 4)
  );
  y.light(0, 1.3, -3.7, 0xffb45a);
  for (const [x, z, t] of [[-1.5, -0.6, 0.1], [1.5, -0.4, -0.06], [-1.4, 1.2, 0.22], [1.7, 1.5, -0.3]])
    y.at(x, -0.5, z, 0, () => {
      y.box(0x5d4a38, 0, 0.42, 0, 1.7, 0.09, 0.42, { tile: surface.wood, cell: 1 });
      y.box(0x5d4a38, 0, 0.45, -0.24, 1.7, 0.62, 0.07, { tile: surface.wood, cell: 1 });
      for (const s of [-1, 1]) y.box(
        0x4c3c2e, s * 0.86, 0, -0.04, 0.08, 1.05, 0.55, { tile: surface.wood, cell: 1 }
      );
    }, 1, t * 0.5, t);
  // The bell tower leans, but the bell is polished.
  y.at(3.1, -1, -4.9, 0, () => {
    y.box(wall, 0, 0, 0, 2.6, 7.4, 2.6, { tile: surface.wall, cell: 1.4, top: [2.2, 2.2] });
    y.box(trim, 0, 7.4, 0, 2.6, 0.3, 2.6, { tile: surface.rock, cell: 1.2 });
    for (const a of [-1, 1]) for (const b of [-1, 1]) y.box(
      wall, a * 0.9, 7.6, b * 0.9, 0.46, 1.9, 0.46, { tile: surface.wall, cell: 1 }
    );
    y.box(trim, 0, 9.5, 0, 2.7, 0.26, 2.7, { tile: surface.rock, cell: 1.2 });
    for (const a of [0, 1, 2, 3]) y.at(
      0, 0, 0, (a * PI) / 2,
      () => y.shingles(
        (u, v) => [(u - 0.5) * 2.9 * (1 - v), 9.7 + 2.5 * v ** 1.2, 1.45 * (1 - v)], 0x4d6f62,
        { cols: 6, rows: 5, thick: 0.08, moss: 0x5f8a3a, mossy: 0.4 }
      )
    );
    y.drum(
      0xe6b14c, 0, 0, [[7.95, 0.5], [8.05, 0.42], [8.5, 0.32], [8.75, 0.14], [8.8, 0]],
      { sides: 12, tile: surface.gold }
    );
    y.strut([0, 8.8, 0], [0, 9.5, 0], 0.07, 0.07, iron, plain);
    y.sweep([[0, 7.95, 0, 0.02], [-0.3, 5.5, 1.5, 0.02], [-0.5, 1.9, 1.62, 0.02]], 0xd9c79a, { tile: plain });
  }, 1, 0.05, -0.1);
  for (const [x, z] of [[-3.1, 3.6], [3.1, 3.7]]) y.at(
    x, -1, z, x, () => column(y, x > 0 ? 3.6 : 2.2, wall, true, [0x4e7f4a, 0x79a35a])
  );
  for (const s of [-1, 1]) y.leaves(
    (u, v) => [s * 3.5, 4 - v * 3, -4.8 + u * 4.6], 80, { size: 0.32, tints: [0x4e7f4a, 0x79a35a, 0x2f6a58] }
  );
  for (let k = 0; k < 14; k++) {
    const [x, z] = [6.2 * sin(k * 2.1), -1 + 5.4 * cos(k * 2.1)];
    y.sheet(
      (u, v) => [x + (0.1 + 0.36 * v) * sin(0.5 + u * 5.6), 0.07, z + (0.1 + 0.36 * v) * cos(0.5 + u * 5.6)],
      [0x5f8a3c, 0x7a9a45][k % 2], surface.leaves, { sub: [8, 1] }
    );
    if (k % 4 === 0) flower(y, x, 0.08, z, 0xffe9f4, 0.12);
  }
}
function grave(y, g) {
  const old = 0xa39478;
  y.sheet(
    (u, v) => {
      const a = u * tau;
      return [
        (2 + 0.3 * sin(a * 3)) * 1.7 * v * sin(a),
        0.75 * cos(v * PI / 2) ** 1.4 + g(4 * v * sin(a), -0.6 + 6.6 * v * cos(a)) * v - 0.06,
        -0.6 + 6.6 * v * cos(a),
      ];
    },
    0x4d4146, plain,
    { across: 6, rise: 2, sub: [4, 4], flip: true, tone: (u, v) => 0.8 + 0.35 * sin(u * 31 + v * 9) * v }
  );
  const spine = [];
  for (let k = 0; k <= 11; k++) spine.push(
    [0.25 * sin(k * 0.7), 0.95 - 0.05 * abs(k - 6), 3.6 - k * 0.86, 0.36 + 0.07 * (k % 2) - 0.012 * k]
  );
  y.sweep(spine, old, { sides: 7, tile: surface.plaster, hint: [0, 1, 0] });
  for (let k = 0; k < 6; k++)
    for (const s of [-1, 1]) {
      const z = 3 - k * 1.05,
        r = 2.7 - 0.24 * k;
      y.sweep(
        [
          [s * 0.2, 1.05, z, 0.25], [s * r * 0.62, 1.95 - 0.12 * k, z - 0.12, 0.24],
          [s * r, 0.95, z - 0.3, 0.2], [s * r * 1.02, -0.3, z - 0.45, 0.14],
        ],
        old, { sides: 7, tile: surface.plaster }
      );
    }
  skull(y, 0, 0.1, 5.2, 4.2, 0);
  // One arm stretched out, and a hand that never closed.
  const limb = (path, r) => y.sweep(
    path.map(([x, h, z], k) => [x, h, z, r * (k === 0 || k === path.length - 1 ? 1.45 : 1)]), old,
    { sides: 7, tile: surface.plaster, hint: [0, 1, 0] }
  );
  limb([[2.2, 0.75, 3.4], [2.9, 0.5, 4.2], [3.7, 0.34, 5.3]], 0.24);
  limb([[3.75, 0.32, 5.5], [3.6, 0.22, 6.6], [3.3, 0.16, 7.5]], 0.18);
  for (let k = 0; k < 4; k++) {
    const a = -0.5 + k * 0.32;
    limb(
      [
        [3.2, 0.16, 7.7], [3.2 + 0.55 * sin(a), 0.24, 7.7 + 0.55 * cos(a)],
        [3.2 + 1.05 * sin(a * 1.2), 0.08, 7.7 + 1.05 * cos(a * 1.2)],
      ],
      0.085
    );
  }
  limb([[-2.2, 0.7, 3.3], [-3.4, 0.3, 2.4], [-3.9, 0.1, 0.9]], 0.24);
  for (const s of [-1, 1]) limb([[s * 0.9, 0.5, -5.8], [s * 1.2, 0.25, -7.4], [s * 1.1, 0, -9]], 0.27);
  // The sword is taller than a house. Moss has reached the grip.
  y.at(-4.6, -0.6, -6.4, 0.7, () => {
    y.box(0x6f6a78, 0, 0, 0, 1.15, 5.4, 0.2, { tile: surface.armor, cell: 1.4, top: [1.35, 0.26] });
    y.box(0x8c8794, 0, 0, 0, 0.26, 5.4, 0.3, { tile: surface.armor, cell: 1 });
    y.box(0x7a5a3a, 0, 5.35, 0, 3.4, 0.5, 0.62, { tile: surface.rock, cell: 1 });
    y.strut([0, 5.7, 0], [0, 7.5, 0], 0.4, 0.36, 0x4a3428, surface.leather);
    y.part('ball', 0x8a6a3c, 0, 7.7, 0, 0.75, 0.75, 0.6, 0, 0, 0, surface.gold);
    y.leaves((u, v) => [(u - 0.5) * 1.4, 0.8 + 3 * v, 0.24], 60, { size: 0.26, tints: mossy });
  }, 1, 0.06, -0.12);
  // What the children bring.
  for (let k = 0; k < 24; k++) {
    const r = 0.75 * ((k * 7) % 11) / 11,
      a = k * 2.4;
    y.rock(
      3.9 + r * cos(a), 0.05 + 0.26 * (1 - r) * (k % 2), 8.6 + r * sin(a), 0.26, 0.2, 0.22, k,
      [0xd8d2c4, 0x8fa3b8, 0xc98a6a, 0xe6dfd0][k % 4], true
    );
  }
  for (let k = 0; k < 5; k++) candle(y, 2.2 + 0.28 * k, 0, 9 + 0.2 * sin(k * 3), 0.16 + 0.07 * (k % 3));
  for (let k = 0; k < 8; k++) flower(
    y, 4.6 + 0.4 * cos(k * 2.2), 0, 7.9 + 0.4 * sin(k * 2.2), [0xffffff, 0xffc93f, 0xe86f6a][k % 3]
  );
  y.light(2.7, 0.6, 9, 0xffa53c);
}
// A door, its frame and nothing else, and somebody who set a table for two on both sides of it.
function door(y) {
  const wall = 0xa99bc0;
  y.drum(wall, 0, -3, [[-0.4, 3.1], [0.12, 3], [0.13, 2.5]], { sides: 18, across: 10, tile: surface.rock });
  y.drum(0xc9bcd8, 0, -3, [[0.1, 2.5], [0.34, 2.4], [0.35, 0]], { sides: 18, across: 9, tile: surface.rock });
  for (const s of [-1, 1]) {
    y.box(wall, s * 1.45, 0.2, -3, 0.75, 3.4, 0.8, { tile: surface.wall, cell: 1.1, top: [0.65, 0.7] });
    y.box(0xc9bcd8, s * 1.45, 3.5, -3, 0.95, 0.28, 0.95, { tile: surface.rock });
  }
  y.sweep(
    [
      [-1.45, 3.7, -3, 0.3], [-1.05, 4.5, -3, 0.3], [0, 5.1, -3, 0.32], [1.05, 4.5, -3, 0.3],
      [1.45, 3.7, -3, 0.3],
    ],
    wall, { tile: surface.rock }
  );
  y.part('gem', 0xe59cff, 0, 5.55, -3, 0.5, 0.9, 0.5, 0, 0, 0, glow);
  // The other side is night, whatever the hour.
  for (const s of [-1, 1]) {
    y.sheet(
      (u, v) => [(u - 0.5) * 2.2 * s, 0.35 + v * (3.5 + 0.95 * sin(u * PI)), -3 + s * 0.04], 0x3a1f8a, glow,
      { sub: [8, 6], tone: (u, v) => 0.2 + 0.22 * sin(u * 5 + v * 7) ** 2 }
    );
    for (let k = 0; k < 22; k++) {
      const [u, v] = [y.rand(), y.rand()],
        size = 0.05 + 0.09 * ((k * 0.23) % 1);
      y.part(
        'gem', k % 3 ? 0xf2eaff : 0xffd8a0, (u - 0.5) * 1.9, 0.6 + v * 3.3, -3 + s * 0.07, size, size * 1.6,
        0.02, 0, 0, 0, glow
      );
    }
  }
  y.at(-1.06, 0.35, -2.9, -2.1, () => {
    y.box(0x5d2fa6, 0.52, 0, 0, 1.04, 3.3, 0.12, { tile: surface.wood, cell: 1.1 });
    for (const h of [0.6, 2.4]) y.box(brass, 0.46, h, 0.05, 0.9, 0.14, 0.09, { tile: surface.gold });
    y.part('ball', brass, 0.9, 1.55, 0.14, 0.13, 0.13, 0.13, 0, 0, 0, surface.gold);
  });
  y.light(0, 2.2, -2.4, 0xc070ff);
  // Stones that have forgotten to fall.
  for (let k = 0; k < 7; k++) y.rock(
    3.4 * sin(k * 0.9 + 0.5), 2.4 + 1.5 * sin(k * 2.1), -3 + 2.2 * cos(k * 0.9 + 0.5), 0.6 + 0.25 * (k % 3),
    0.4, 0.5, k, wall, true
  );
  table(y, 3.6, 1.6);
  y.sheet(
    (u, v) => [3.6 + 0.74 * v * sin(u * tau), 0.82 - (v > 0.9 ? 0.2 : 0), 1.6 + 0.74 * v * cos(u * tau)],
    0xf0e8ff, surface.fabric, { sub: [16, 6], both: true }
  );
  for (const [x, z] of [[3.3, 1.75], [3.9, 1.4]]) {
    y.drum(0xf6f1ff, x, z, [[0.825, 0.19], [0.85, 0.2], [0.851, 0]], { sides: 10, tile: plain });
    y.part('ball', 0xd9a04f, x, 0.89, z, 0.17, 0.09, 0.12, 0, x, 0, plain);
  }
  // The teapot pours by itself.
  y.moving(3.55, 1.35, 1.95, 0.4, (b) => {
    b.drum(
      0x4f6fb8, 0, 0, [[-0.13, 0.08], [-0.06, 0.16], [0.06, 0.15], [0.12, 0.07], [0.16, 0.025], [0.18, 0]],
      { sides: 10, tile: plain }
    );
    b.sweep(
      [[0.13, -0.03, 0, 0.035], [0.24, 0.02, 0, 0.026], [0.29, 0.1, 0, 0.018]], 0x4f6fb8,
      { sides: 5, tile: plain }
    );
    b.sweep(
      [[-0.13, 0.07, 0, 0.018], [-0.25, 0.05, 0, 0.018], [-0.23, -0.06, 0, 0.018], [-0.13, -0.08, 0, 0.018]],
      0xd8a53e, { sides: 5, tile: plain }
    );
  }, (o, t) => {
    o.position.y = 0.1 * sin(t * 1.1);
    o.rotation.z = -0.35 - 0.3 * sin(t * 0.55);
  });
  chair(y, 4.7, 2.1, -PI / 2 - 0.4, 0x8a5ab0);
  chair(y, -2.6, -6.2, 0.6, 0x8a5ab0);
}
// A ship under full sail, high in the hills. The snow has filled her to the benches.
function ship(y) {
  const plank = 0x6b4c36;
  const long = 8.4;
  y.at(0, 0.55, 0, 0, () => {
    const beam = (t) => 2.25 * Math.max(0, 1 - abs(t) ** 2.6) ** 0.8,
      sheer = (t) => 1.15 + 1.5 * abs(t) ** 3;
    const hull = (r) => (u, v) => {
      const t = u * 2 - 1,
        a = (v - 0.5) * PI,
        w = beam(t) * r + 0.06;
      return [
        w * sin(a) * (0.85 + 0.15 * abs(sin(a))), sheer(t) - (sheer(t) + 0.95) * cos(a) ** 0.8, t * long,
      ];
    };
    y.sheet(hull(1), plank, surface.wood, { across: 8, rise: 5, sub: [3, 2], flip: true });
    y.sheet(hull(0.93), 0x4c3627, surface.wood, { across: 8, rise: 4, sub: [3, 2] });
    for (const s of [-1, 1]) {
      const rail = [];
      for (let k = 0; k <= 18; k++) {
        const t = (k / 18) * 2 - 1;
        rail.push([s * (beam(t) + 0.05), sheer(t) + 0.03, t * long, 0.1]);
      }
      y.sweep(rail, 0x8a5c36, { tile: surface.wood, hint: [0, 1, 0] });
      for (let k = 0; k < 8; k++) {
        const t = -0.62 + k * 0.177;
        y.at(s * (beam(t) + 0.12), sheer(t) - 0.05, t * long, (s * PI) / 2, () =>
          y.at(
            0, 0, 0, 0,
            () => y.drum(
              [0x1f5c94, 0xc9d4dc, 0x9c2b22][k % 3], 0, 0, [[0, 0.46], [0.08, 0.4], [0.16, 0.13], [0.22, 0]],
              { sides: 12, tile: surface.wood }
            ),
            1, PI / 2
          ));
        if (k % 2 === 0) y.strut(
          [s * beam(t), 1.2, t * long], [s * (beam(t) + 2.6), -0.6, t * long - 0.9], 0.09, 0.09, pale
        );
      }
    }
    // Deck, benches, and the drift that lies on them.
    y.sheet(
      (u, v) => { const t = v * 1.76 - 0.88; return [(u - 0.5) * 2 * beam(t) * 0.86, 0.35, t * long]; },
      0x7a5a40, surface.wood, { across: 2, rise: 7, sub: [1, 2], flip: true }
    );
    y.sheet(
      (u, v) => {
        const t = v * 1.5 - 0.95;
        return [
          (u - 0.5) * 2 * beam(t) * 0.9,
          0.36 + 0.55 * sin(v * PI) * (0.7 + 0.3 * sin(u * 7 + v * 5)) * (0.4 + 0.6 * abs(u - 0.4) * 2),
          t * long,
        ];
      },
      0xffffff, snowy, { sub: [8, 14], flip: true }
    );
    for (let k = 0; k < 5; k++) {
      const t = -0.5 + k * 0.26;
      y.box(0x8a5c36, 0, 0.72, t * long, beam(t) * 1.75, 0.1, 0.42, { tile: surface.wood, cell: 1 });
    }
    // A heron looks out over the bow, a tail of carved feathers rises at the stern.
    y.sweep(
      [
        [0, 1.5, 7.6, 0.34], [0, 3, 8.7, 0.3], [0, 4.5, 8.5, 0.24], [0, 5.4, 8, 0.22], [0, 5.9, 8.3, 0.24],
        [0, 5.8, 8.9, 0.13], [0, 5.5, 9.9, 0.015],
      ],
      0xb9c7d2, { sides: 8, tile: surface.wood }
    );
    for (const s of [-1, 1]) {
      y.part('gem', 0xffd24a, s * 0.2, 5.95, 8.42, 0.08, 0.12, 0.14, 0, 0, 0, glow);
      y.sweep(
        [[s * 0.1, 6.05, 8.1, 0.06], [s * 0.2, 6.3, 7.5, 0.05], [s * 0.3, 6.2, 6.9, 0.01]], 0x1f3c5c,
        { tile: plain }
      );
    }
    for (const s of [-0.4, 0, 0.4]) y.sweep(
      [
        [s * 0.4, 1.7, -7.7, 0.24], [s, 3.2, -8.6, 0.2], [s * 1.5, 4.7, -8.5, 0.14],
        [s * 2.2, 5.6, -7.9, 0.02],
      ],
      0xb9c7d2, { sides: 6, tile: surface.wood }
    );
    y.sweep(
      [[0, 0.2, 0.4, 0.24], [0, 5, 0.4, 0.19], [0, 9.4, 0.4, 0.12]], 0x7a5135,
      { sides: 8, tile: surface.wood }
    );
    y.sweep(
      [[-3.5, 8.25, 0.5, 0.08], [0, 8.5, 0.5, 0.13], [3.5, 8.3, 0.5, 0.08]], 0x7a5135,
      { sides: 6, tile: surface.wood, hint: [0, 1, 0] }
    );
    for (const [x, z] of [[-2, -4.4], [2, -4.4], [0, 7]]) y.strut(
      [0, 9, 0.4], [x, 1.6, z], 0.03, 0.03, 0xc0a878, plain
    );
    y.drum(
      0x7a5135, 0, 0.4, [[8.7, 0.5], [8.75, 0.55], [9.3, 0.6], [9.31, 0.5]], { sides: 9, tile: surface.wood }
    );
    // The striped sail is frozen in the shape of the last wind.
    y.sheet((u, v) => {
      const tear = v > 0.93 ? 0.4 * sin(u * 31) * sin(u * 13) : 0;
      return [
        (u - 0.5) * (6.6 - 0.5 * v), 8.2 - v * 5.1 + tear,
        0.75 + 1.9 * sin(v * 2.6) * (0.55 + 0.45 * sin(u * PI)),
      ];
    }, 0xdfe8ee, surface.fabric, { across: 1, sub: [12, 12], both: true });
    for (const x of [-2.1, 0, 2.1])
      y.sheet(
        (u, v) => {
          const w = (x + (u - 0.5) * 0.9) / 6.4 + 0.5;
          return [
            (w - 0.5) * (6.6 - 0.5 * v), 8.2 - v * 5.02,
            0.79 + 1.9 * sin(v * 2.6) * (0.55 + 0.45 * sin(w * PI)),
          ];
        },
        0x1f5c94, surface.fabric, { sub: [2, 12], both: true }
      );
    for (let k = 0; k < 9; k++) y.sweep(
      [[-3 + k * 0.75, 8.2, 0.62, 0.06], [-3 + k * 0.75, 7.7 - 0.5 * ((k * 3) % 4) * 0.4, 0.64, 0.005]],
      0xc4e6ff, { sides: 5, tile: plain }
    );
    barrel(y, 0.9, 0.4, -5.2, 0.8);
    y.box(0x7a2f23, 0.9, 1.35, -5.2, 0.42, 0.06, 0.3, { tile: surface.leather });
    y.sheet(
      (u, v) => [0.9 + (u - 0.5) * 0.62, 1.43 + 0.05 * abs(sin(u * tau)), -5.2 + (v - 0.5) * 0.4], 0xf0e6cf,
      plain, { sub: [6, 1], flip: true }
    );
    y.strut([0, 0.4, -6.6], [0, 2.5, -6.6], 0.09, 0.09, 0x7a5135);
    lantern(y, 0, 2.5, -6.45, 0.95, 0xffb04e, 0xffa24a);
  }, 1, -0.05, 0.16);
  // Drifts climb her sides, and ice has come up through them.
  for (let k = 0; k < 14; k++) {
    const a = (k / 14) * tau;
    y.part('drift', 0xffffff, 2.9 * sin(a), -0.15, 8 * cos(a), 3.2, 1.5, 3.6, 0, a, 0, snowy);
  }
  for (
    const [x, z, t] of [[4.2, 5.2, 2.6], [-4, -5.8, 3], [-4.6, 3.2, 1.9], [4.4, -3.4, 2.2]]
  ) y.at(x, 0, z, x, () => iceSpike(y, t));
}
const draw = { hermit, duel, chapel, grave, door, ship };
export function story(y, { kind, yaw }, ground) {
  // The chapel stands in the water, everything else on the land.
  const foot = kind === 'chapel' ? -0.42 : ground(0, 0) - 0.03;
  y.at(0, foot, 0, yaw, () => draw[kind](y, (x, z) => ground(...turned(yaw, x, z)) - foot));
}
