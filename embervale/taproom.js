// The inside of an inn: everything a tired traveller hopes for. Measured from the middle of the room, with
// the door in the middle of the +Z side. The floor lies at `floorLevel`; plots.js says where the big things
// stand.
import { surface } from './paint.js';
import { ink, plain, glow } from './masonry.js';
import { hoop } from './joinery.js';
import { casement } from './fittings.js';
import { barrel, sack, skull } from './furniture.js';
import { fittings, doorway } from './plots.js';
import { floorLevel } from './layout.js';
import { crystal } from './shards.js';

const tau = Math.PI * 2;
const { sin, cos, abs, max, PI } = Math;
const { oak, pale, iron, brass, hide } = ink;
export const headroom = 4; // where the ceiling hangs, from the ground
export const lintel = 3.05; // the top of the doorway

// What each house is made of inside, and the colours of its cloth and glass.
const themes = [
  {
    floor: 0xa87848, wall: 0xf0cf98, panel: 0x7a4c2e, beam: oak, rug: [0x2149a8, 0xe0a13a],
    quilt: [0x2c57b8, 0xf3e3bd], pane: 0xffc870, bottles: [0x2f7f5a, 0x8f2f2a, 0xc98a2a, 0x3a5fa8],
  },
  {
    floor: 0xb3824e, wall: 0xe8bd7e, panel: 0x8a5a34, beam: 0x6b4327, rug: [0xa8391f, 0xf0c04a],
    quilt: [0xc9561f, 0xf6dfa8], pane: 0xffc060, bottles: [0xc98a2a, 0xb4532a, 0x7f8a2c, 0xe0a13a],
  },
  {
    floor: 0x8a7350, wall: 0xc2bb88, panel: 0x5d5a44, beam: 0x4f4034, rug: [0x1f7d6c, 0xe2d9a4],
    quilt: [0x1f8a78, 0xe2d9a4], pane: 0xe6f08a, bottles: [0x3fc0b0, 0x6c9a3c, 0xc98a2a, 0x2f6f6a],
  },
  {
    floor: 0x7a6a70, wall: 0xa87a68, panel: 0x4a3f47, beam: 0x46302c, rug: [0x8f1f1a, 0x2f2a38],
    quilt: [0xa3211c, 0x5a4a50], pane: 0xff9a4a, bottles: [0xc8421c, 0x5a2a5a, 0xc98a2a, 0x2a2230],
    stone: true,
  },
  {
    floor: 0x8a7596, wall: 0xdccbe6, panel: 0x584787, beam: 0x4a3558, rug: [0x4a2a8f, 0xe8c8ff],
    quilt: [0x6a35b5, 0xf0d8ff], pane: 0xe8c0ff, bottles: [0x7a4fd0, 0x3f8fd8, 0xd86ab8, 0xffd070],
  },
  {
    floor: 0x9a7f66, wall: 0xb99a78, panel: 0x6b4c36, beam: 0x5a4034, rug: [0x1f5c94, 0xf1f7ff],
    quilt: [0x7a4a34, 0xe4d6b4], pane: 0xffc070, bottles: [0x3a6f9a, 0xc98a2a, 0x8f3a2e, 0x5f7d34],
  },
];

// ——— Small things ———
function mug(y, x, h, z, size = 1) {
  y.drum(
    0x9b6a3d, x, z, [[h, 0.06 * size], [h + 0.15 * size, 0.065 * size]],
    { sides: 7, across: 2, tile: surface.wood }
  );
  y.part('ball', 0xfff3d8, x, h + 0.15 * size, z, 0.13 * size, 0.07 * size, 0.13 * size, 0, 0, 0, plain);
  y.sweep(
    [
      [x + 0.06 * size, h + 0.12 * size, z, 0.012], [x + 0.12 * size, h + 0.08 * size, z, 0.012],
      [x + 0.06 * size, h + 0.03 * size, z, 0.012],
    ],
    iron, { tile: plain }
  );
}
function candle(y, x, h, z, tall = 0.16) {
  y.drum(0xf6e8c4, x, z, [[h, 0.035], [h + tall, 0.032], [h + tall + 0.001, 0]], { sides: 6, tile: plain });
  y.part('gem', 0xffd070, x, h + tall + 0.07, z, 0.05, 0.14, 0.05, 0, 0, 0, glow);
}
function bottle(y, x, h, z, color, tall = 0.34) {
  y.drum(color, x, z, [
    [h, 0.055], [h + tall * 0.58, 0.058], [h + tall * 0.74, 0.024], [h + tall, 0.022], [h + tall + 0.03, 0],
  ], {
    sides: 6,
    tile: plain,
    tone: (u) => 0.75 + 0.6 * max(0, sin(u * tau * 2)) ** 4,
  });
}
function plate(y, x, h, z, what = 0) {
  y.drum(0xd9cdb4, x, z, [[h, 0.07], [h + 0.02, 0.15], [h + 0.021, 0]], { sides: 9, tile: plain });
  if (what === 0) y.part('ball', 0xc98a45, x, h + 0.06, z, 0.2, 0.12, 0.13, 0, x * 9, 0, plain);
  else if (what === 1) y.box(0xf0c04a, x, h + 0.02, z, 0.15, 0.08, 0.11, { tile: plain, top: [0.14, 0.02] });
  else for (let k = 0; k < 3; k++) y.part(
    'ball', 0xc8322a, x + 0.05 * sin(k * 2.1), h + 0.06, z + 0.05 * cos(k * 2.1), 0.08, 0.08, 0.08, 0, 0, 0,
    plain
  );
}
function stool(y, x, z, seat = 0x8a552f) {
  y.at(x, 0, z, y.rand() * 3, () => {
    for (let k = 0; k < 3; k++) y.strut(
      [0.2 * sin(k * 2.1), 0, 0.2 * cos(k * 2.1)], [0.11 * sin(k * 2.1), 0.48, 0.11 * cos(k * 2.1)], 0.055,
      0.055, oak
    );
    y.drum(seat, 0, 0, [[0.45, 0.2], [0.53, 0.21], [0.535, 0]], { sides: 9, across: 3, tile: surface.wood });
  });
}
function rug(y, x, z, w, d, [field, edge], yaw = 0) {
  y.at(x, 0, z, yaw, () => {
    const lay = (h, a, b, color, tile, o) => y.sheet(
      (u, v) => [(u - 0.5) * a, h, (0.5 - v) * b], color, tile, o
    );
    lay(0.012, w, d, edge, surface.fabric, { across: 2, rise: 2 });
    lay(0.018, w - 0.24, d - 0.24, field, surface.fabric, { across: 2, rise: 2 });
    lay(0.024, w * 0.5, d * 0.62, edge, surface.fabric);
    lay(0.03, w * 0.44, d * 0.54, field, surface.crest);
    for (const s of [-1, 1])
      for (let k = 0; k < 14; k++)
        y.sheet(
          (u, v) => [((k + 0.2 + u * 0.55) / 14 - 0.5) * w, 0.012, s * (d / 2 + 0.1 * v)], edge, plain,
          { flip: s > 0, list: y.trimmings }
        );
  });
}
function roundTable(y, t) {
  y.drum(
    0x8a552f, 0, 0, [[0.78, 0.7], [0.8, 0.8], [0.88, 0.8], [0.885, 0]],
    { sides: 14, across: 7, tile: surface.wood }
  );
  y.drum(
    oak, 0, 0, [[0, 0.4], [0.07, 0.36], [0.12, 0.13], [0.6, 0.1], [0.78, 0.26]],
    { sides: 8, across: 4, tile: surface.wood }
  );
  for (let k = 0; k < 4; k++) {
    const a = k * 1.57 + 0.5;
    stool(y, 0.98 * sin(a), 0.98 * cos(a));
    if (k !== 2) mug(y, 0.52 * sin(a), 0.885, 0.52 * cos(a));
    plate(y, 0.5 * sin(a + 0.55), 0.885, 0.5 * cos(a + 0.55), k % 3);
  }
  y.sheet(
    (u, v) => [0.34 * v * sin(u * tau), 0.892, 0.34 * v * cos(u * tau)], t.rug[0], surface.fabric,
    { sub: [10, 1] }
  );
  candle(y, 0, 0.892, 0, 0.22);
  candle(y, 0.12, 0.892, 0.06, 0.13);
}
function longTable(y, t) {
  y.box(0x8a552f, 0, 0.78, 0, 0.94, 0.1, 3.9, { tile: surface.wood, cell: 1.2 });
  for (const s of [-1, 1]) {
    for (const z of [-1.5, 1.5]) y.strut([s * 0.34, 0, z], [s * 0.2, 0.8, z], 0.13, 0.13, oak);
    y.box(0x7a4c2e, s * 0.82, 0.4, 0, 0.34, 0.08, 3.7, { tile: surface.wood, cell: 1.2 });
    for (const z of [-1.4, 1.4]) y.box(oak, s * 0.82, 0, z, 0.28, 0.4, 0.12, { tile: surface.wood });
  }
  y.sheet((u, v) => [(u - 0.5) * 0.4, 0.888, (0.5 - v) * 3.7], t.rug[0], surface.fabric, { rise: 4 });
  for (let k = 0; k < 6; k++) {
    const z = -1.6 + k * 0.64;
    mug(y, 0.32 * (k % 2 ? 1 : -1), 0.88, z);
    plate(y, 0.3 * (k % 2 ? -1 : 1), 0.88, z + 0.12, k % 3);
    if (k % 2) candle(y, 0, 0.89, z - 0.2, 0.2);
  }
  // A roast that has not been touched yet.
  y.drum(0xc9b48a, 0, 0.1, [[0.89, 0.2], [0.92, 0.34], [0.93, 0]], { sides: 12, tile: plain });
  y.part('ball', 0x9c4a22, 0, 1.02, 0.1, 0.3, 0.24, 0.42, 0, 0.3, 0, plain);
}
function armchair(y, color) {
  y.box(color, 0, 0.12, 0, 0.72, 0.34, 0.66, { tile: surface.leather, top: [0.7, 0.62] });
  y.sheet(
    (u, v) => [(u - 0.5) * 0.74, 0.4 + v * 0.86, -0.3 - 0.14 * v + 0.1 * (2 * u - 1) ** 2], color,
    surface.leather, { sub: [4, 3], both: true }
  );
  y.sweep(
    [
      [-0.37, 0.4, -0.22, 0.05], [-0.38, 1.2, -0.34, 0.06], [0, 1.32, -0.44, 0.06], [0.38, 1.2, -0.34, 0.06],
      [0.37, 0.4, -0.22, 0.05],
    ],
    oak, { tile: surface.wood }
  );
  for (const s of [-1, 1]) y.sweep(
    [[s * 0.38, 0.66, -0.3, 0.07], [s * 0.4, 0.7, 0.1, 0.08], [s * 0.38, 0.64, 0.34, 0.05]], color,
    { sides: 6, tile: surface.leather, squash: 0.8 }
  );
  for (
    const [x, z] of [[-0.3, -0.26], [0.3, -0.26], [-0.3, 0.28], [0.3, 0.28]]
  ) y.strut([x, 0, z], [x, 0.14, z], 0.08, 0.08, oak);
}
function bed(y, t) {
  const wood = 0x7a4c2e;
  y.box(wood, 0, 0.12, 0, 1.12, 0.26, 2.06, { tile: surface.wood, cell: 1 });
  for (const [z, h] of [[-1.03, 1.15], [1.03, 0.68]]) {
    y.box(wood, 0, 0.1, z, 1.16, h - 0.1, 0.09, { tile: surface.wood, cell: 1.2 });
    y.sweep(
      [[-0.58, h, z, 0.05], [0, h + 0.1, z, 0.06], [0.58, h, z, 0.05]], oak,
      { tile: surface.wood, hint: [0, 0, 1] }
    );
    for (const s of [-1, 1]) {
      y.strut([s * 0.57, 0, z], [s * 0.57, h + 0.06, z], 0.11, 0.11, oak);
      y.part('ball', brass, s * 0.57, h + 0.13, z, 0.14, 0.14, 0.14, 0, 0, 0, surface.gold);
    }
  }
  // Straw tick, a fat pillow and a quilt of many squares.
  y.sheet(
    (u, v) => [(u - 0.5) * 1.06, 0.5 + 0.06 * sin(u * PI), (0.5 - v) * 1.94], 0xf4ead2, surface.fabric,
    { sub: [4, 2] }
  );
  y.part('ball', 0xfff8ea, 0, 0.62, -0.74, 0.86, 0.24, 0.44, 0, 0, 0, plain);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 5; j++)
      y.sheet(
        (u, v) => {
          const a = ((i + u) / 4 - 0.5) * 2,
            fall = max(0, abs(a) - 0.88) * 2.4;
          return [
            a * 0.6 * (1 - fall * 0.05), 0.6 + 0.05 * sin((i + u) * PI) - fall * 0.62,
            0.96 - ((j + v) / 5) * 1.34,
          ];
        },
        t.quilt[(i + j) % 2],
        surface.fabric,
        { sub: [2, 1], tone: () => 0.9 + 0.12 * ((i * 3 + j) % 3) },
      );
}

// ——— Large things ———
function hearth(y, x, z, t, id) {
  const stone = [0x9b9590, 0x9a8a78, 0x7d8f88, 0x6d6067, 0xb9aecb, 0x8f9bab][id],
    lip = id === 3 ? 0x4a3f47 : 0xb7aca4,
    top = headroom - floorLevel;
  y.at(x, 0, z, 0, () => {
    for (const s of [-1, 1]) y.box(stone, s * 0.98, 0, 0, 0.56, 1.5, 0.95, { tile: surface.wall, cell: 0.9 });
    y.box(stone, 0, 1.36, 0, 2.5, 0.5, 1, { tile: surface.wall, cell: 0.9 });
    y.box(
      stone, 0, 1.86, -0.1, 2.1, top - 1.8, 0.8, { tile: surface.wall, cell: 1, top: [1.5, 0.6], lid: false }
    );
    y.sheet(
      (u, v) => [(u - 0.5) * 1.5, v * 1.4, -0.36], 0x2a1f22, surface.wall, { tone: (u, v) => 1.7 - 1.3 * v }
    );
    y.box(lip, 0, -0.04, 0.5, 2.7, 0.12, 0.8, { tile: surface.rock, cell: 1.4 });
    // Voussoirs round the mouth, and a mantel made from one beam.
    for (let k = 0; k < 7; k++) {
      const a = ((k + 0.5) / 7 - 0.5) * 2.5;
      y.at(
        0.74 * sin(a), 0.78 + 0.62 * cos(a), 0.5, 0,
        () => y.box(lip, 0, -0.12, 0, 0.3, 0.3, 0.12, { tile: surface.rock, cell: 1 }), 1, 0, -a
      );
    }
    y.box(t.beam, 0, 1.86, 0.16, 2.8, 0.18, 0.86, { tile: surface.wood, cell: 1.4 });
    for (const s of [-1, 1]) candle(y, s * 1.1, 2.04, 0.3, 0.2);
    for (let k = 0; k < 3; k++) mug(y, -0.62 + k * 0.24, 2.04, 0.34, 1.1);
    bottle(y, 0.5, 2.04, 0.3, t.bottles[0], 0.4);
    // Logs, irons and a kettle that has seen a hundred winters.
    for (const [a, h, r] of [[0.3, 0.16, 0.1], [-0.4, 0.18, 0.09], [0.05, 0.34, 0.09]]) y.sweep(
      [
        [-0.44 * cos(a), h, -0.1 - 0.44 * sin(a) * 0.5, r],
        [0.44 * cos(a), h + 0.02, -0.1 + 0.44 * sin(a) * 0.5, r],
      ],
      0x4d3022, { sides: 6, tile: surface.bark }
    );
    for (let k = 0; k < 7; k++) y.part(
      'gem', k % 3 ? 0xff7a1e : 0xffc14a, -0.4 + k * 0.13, 0.1, 0.02 * (k % 2), 0.16, 0.12, 0.16, 0, k, 0,
      glow
    );
    y.fire(0, 0.02, -0.08, 0.6);
    y.light(0, 1, 0.9, 0xff8a34);
    y.sweep([[-0.62, 1.3, 0.1, 0.025], [0, 1.24, 0.12, 0.025]], iron, { tile: plain });
    y.strut([-0.06, 1.24, 0.12], [-0.06, 0.95, 0.12], 0.02, 0.02, iron, plain);
    y.drum(
      0x3b3440, -0.06, 0.12, [[0.6, 0.1], [0.66, 0.2], [0.82, 0.22], [0.92, 0.17], [0.96, 0.19]],
      { sides: 9, tile: plain }
    );
    // Firewood stacked beside it.
    for (let k = 0; k < 7; k++) y.at(
      1.62 + (k % 3) * 0.2 + (k > 2 ? 0.1 : 0) + (k > 4 ? 0.1 : 0),
      0.1 + (k > 2 ? 0.18 : 0) + (k > 4 ? 0.18 : 0), 0.02, 0,
      () => y.drum(
        k % 2 ? 0x8a5a34 : 0xb38557, 0, 0, [[-0.3, 0], [-0.3, 0.1], [0.3, 0.1], [0.3, 0]],
        { sides: 6, across: 2, tile: surface.bark }
      ),
      1, PI / 2
    );
  });
}
function counter(y, { x, from, to }, wallX, t, id) {
  const long = to - from,
    z = (from + to) / 2;
  y.at(x, 0, z, 0, () => {
    y.box(t.panel, 0, 0, 0, 0.62, 0.98, long, { tile: t.stone ? surface.wall : surface.wood, cell: 0.9 });
    y.box(
      t.stone ? 0x8a7a80 : 0xa87848, 0.02, 0.98, 0, 0.92, 0.11, long + 0.2,
      { tile: t.stone ? surface.rock : surface.wood, cell: 1.6 }
    );
    y.strut([0.42, 0.18, -long / 2], [0.42, 0.18, long / 2], 0.05, 0.05, brass, surface.gold);
    for (let k = 0; k <= 3; k++) y.box(
      oak, 0.32, 0.06, (k / 3 - 0.5) * (long - 0.2), 0.07, 0.92, 0.14, { tile: surface.wood }
    );
    mug(y, 0.2, 1.09, -long * 0.32);
    mug(y, 0.05, 1.09, -long * 0.24, 1.15);
    mug(y, 0.24, 1.09, long * 0.12);
    plate(y, 0.12, 1.09, -long * 0.05, 1);
    candle(y, -0.12, 1.09, long * 0.36, 0.24);
    bottle(y, -0.16, 1.09, long * 0.02, t.bottles[1]);
    // A little brass bell for the impatient, and the guest book.
    y.drum(
      brass, 0.12, long * 0.28, [[1.09, 0.09], [1.12, 0.08], [1.18, 0.05], [1.21, 0]],
      { sides: 8, tile: surface.gold }
    );
    y.box(0xf4ead2, 0.05, 1.09, long * 0.43, 0.3, 0.04, 0.22, { tile: plain });
  });
  // Shelves of bottles on the wall behind, over three casks on their sides.
  y.at(wallX, 0, z, PI / 2, () => {
    for (const h of [1.42, 1.94, 2.46]) {
      y.box(t.panel, 0, h, 0.2, long, 0.07, 0.36, { tile: surface.wood, cell: 1.2 });
      for (let k = 0; k * 0.24 < long - 0.3; k++) {
        const roll = y.rand();
        if (roll < 0.12) continue;
        const px = -long / 2 + 0.2 + k * 0.24;
        if (roll < 0.26) mug(y, px, h + 0.07, 0.22, 1.1);
        else bottle(
          y, px, h + 0.07, 0.2 + 0.05 * (k % 2), t.bottles[Math.floor(roll * 40) % 4], 0.28 + 0.12 * y.rand()
        );
      }
    }
    for (const s of [-1, 1]) y.box(
      t.panel, s * long * 0.5, 0, 0.18, 0.09, 2.7, 0.4, { tile: surface.wood, cell: 1.2 }
    );
    y.box(t.beam, 0, 2.7, 0.2, long + 0.3, 0.14, 0.5, { tile: surface.wood, cell: 1.2 });
    for (let k = 0; k < 3; k++)
      y.at((k - 1) * long * 0.31, 0.56, 0.42, 0, () => {
        y.drum(
          0x8a552f, 0, 0, [[-0.38, 0.32], [0, 0.4], [0.38, 0.32], [0.381, 0]],
          { sides: 12, across: 6, tile: surface.wood }
        );
        for (const h of [-0.26, 0.26]) hoop(y, h, 0.37, 0.025, iron, plain);
        y.strut([0, 0.38, 0.16], [0, 0.5, 0.16], 0.05, 0.05, brass, surface.gold);
      }, 1, PI / 2);
    y.box(oak, 0, 0.02, 0.36, long * 0.95, 0.14, 0.5, { tile: surface.wood });
  });
  if (id === 2) y.part('ball', 0xe6f08a, x, 1.3, to - 0.25, 0.24, 0.3, 0.24, 0, 0, 0, glow);
}
// A wheel of candles on chains.
function candleWheel(y, x, z, r, t, drop = 0.95) {
  const h = headroom - floorLevel - drop;
  y.at(x, h, z, 0.3, () => {
    hoop(y, 0, r, 0.07, t.stone ? 0x4a3f47 : 0x6b4327, t.stone ? surface.armor : surface.wood);
    for (let k = 0; k < 2; k++) y.strut(
      [r * cos(k * 1.57), 0, r * sin(k * 1.57)], [-r * cos(k * 1.57), 0, -r * sin(k * 1.57)], 0.07, 0.07,
      0x6b4327
    );
    for (let k = 0; k < 8; k++) {
      const a = (k * tau) / 8;
      y.drum(iron, r * sin(a), r * cos(a), [[0.04, 0.03], [0.09, 0.09], [0.1, 0]], { sides: 6, tile: plain });
      candle(y, r * sin(a), 0.09, r * cos(a), 0.14);
      if (k % 2) y.strut([r * sin(a), 0.05, r * cos(a)], [0, drop * 0.8, 0], 0.02, 0.02, iron, plain);
    }
    y.strut([0, drop * 0.75, 0], [0, drop, 0], 0.03, 0.03, iron, plain);
    y.light(0, -0.2, 0, 0xffa850);
  });
}
// Keepsakes on the walls tell which town this is. Each hangs at x on a wall that faces +Z.
const keepsakes = [
  (y) => {
    // The bell in its garland.
    y.drum(
      brass, 0, 0.12, [[-0.28, 0.24], [-0.24, 0.26], [0, 0.17], [0.16, 0.1], [0.2, 0]],
      { sides: 10, across: 3, tile: surface.gold }
    );
    y.sweep(
      [[-0.5, 0.2, 0.05, 0.05], [0, -0.34, 0.1, 0.07], [0.5, 0.2, 0.05, 0.05]], 0x4f7a2c,
      { tile: surface.leaves }
    );
  },
  (y) => {
    // A scythe crossed with a rake.
    y.strut([-0.6, -0.5, 0.06], [0.5, 0.55, 0.06], 0.05, 0.05, pale);
    y.sweep(
      [[0.5, 0.55, 0.08, 0.04], [0.1, 0.72, 0.08, 0.05], [-0.5, 0.5, 0.08, 0.005]], 0xd5dbe6,
      { tile: surface.armor, squash: 0.3 }
    );
    y.strut([0.6, -0.5, 0.1], [-0.45, 0.5, 0.1], 0.05, 0.05, 0x8a552f);
    for (let k = 0; k < 5; k++) y.strut(
      [-0.6 + k * 0.08, 0.38 + k * 0.08, 0.1], [-0.68 + k * 0.08, 0.46 + k * 0.08, 0.1], 0.02, 0.02, oak
    );
  },
  (y) => {
    // The biggest pike that anybody has landed.
    y.box(0x6b4327, 0, -0.26, 0.02, 1.5, 0.52, 0.05, { tile: surface.wood });
    y.sweep(
      [
        [-0.62, 0, 0.12, 0.02], [-0.4, 0.02, 0.13, 0.1], [0, 0, 0.14, 0.14], [0.36, 0, 0.13, 0.08],
        [0.5, 0.02, 0.12, 0.03],
      ],
      0x5f8a5c, { sides: 7, tile: surface.leather }
    );
    for (const s of [-1, 1]) y.sheet(
      (u, v) => [0.48 + u * 0.2, s * v * u * 0.18, 0.12], 0x8aa86a, plain, { both: true }
    );
    y.part('gem', 0xffe070, -0.46, 0.05, 0.22, 0.05, 0.05, 0.03, 0, 0, 0, glow);
  },
  (y) => {
    skull(y, 0, -0.1, 0.12, 1.1, 0, true);
  },
  (y) => {
    // A chart of the sky with seven silver stars.
    y.sheet(
      (u, v) => [(u - 0.5) * 1.3, (v - 0.5) * 0.95, 0.04 + 0.03 * sin(u * 8)], 0x1c1650, surface.fabric,
      { sub: [6, 1] }
    );
    for (let k = 0; k < 7; k++) y.part(
      'gem', 0xf4efff, -0.45 + k * 0.15, 0.22 * sin(k * 1.7), 0.09, 0.09, 0.12, 0.03, 0, 0, 0, glow
    );
    for (const h of [-0.5, 0.5]) y.strut([-0.72, h, 0.05], [0.72, h, 0.05], 0.05, 0.05, brass, surface.gold);
  },
  (y) => {
    // Round shields of the old companies over crossed spears.
    for (const s of [-1, 1]) y.strut([s * 0.75, -0.8, 0.03], [-s * 0.7, 0.8, 0.03], 0.045, 0.045, pale);
    y.at(
      0, 0, 0.08, 0,
      () => y.drum(
        0x1f5c94, 0, 0, [[0, 0.5], [0.05, 0.48], [0.12, 0.16], [0.18, 0.1], [0.2, 0]],
        { sides: 14, across: 4, tile: surface.wood }
      ),
      1, PI / 2
    );
  },
];

// ——— The room itself ———
function furnish(y, id, inn) {
  const t = themes[id],
    { w, d } = inn,
    x = w / 2,
    z = d / 2,
    f = fittings(inn),
    top = headroom - floorLevel,
    hall = d > 12;
  y.at(0, floorLevel, 0, 0, () => {
    // Floorboards run towards the door, stone flags where the house is built of stone.
    if (t.stone) y.sheet(
      (u, v) => [(u - 0.5) * w, 0, (0.5 - v) * d], t.floor, surface.rock,
      { across: 7, rise: 6, tone: (u, v) => 0.95 + 0.1 * sin(u * 41) * sin(v * 37) }
    );
    else {
      const n = Math.round(w / 0.44);
      for (let k = 0; k < n; k++) {
        const cut = 0.2 + 0.6 * y.rand();
        for (const [a, b] of [[0, cut], [cut, 1]]) {
          const tone = 0.82 + 0.28 * y.rand();
          y.sheet(
            (u, v) => [((k + u * 0.97) / n - 0.5) * w, 0, (0.5 - (a + (b - a) * v * 0.996)) * d], t.floor,
            surface.wood, { rise: Math.max(1, Math.round((b - a) * d / 1.6)), tone: () => tone }
          );
        }
      }
      y.sheet((u, v) => [(u - 0.5) * w, -0.02, (0.5 - v) * d], 0x2a1c16, plain);
    }
    // Walls: panels below, plaster above, posts at every bay.
    const wall = (a, b, yaw, off, long, low = 0, high = top) => {
      y.at(0, 0, 0, yaw, () => {
        const put = (from, to, color, tile, out) =>
          to > from && y.sheet(
            (u, v) => [a + (b - a) * u, from + (to - from) * v, -off + out], color, tile,
            { across: max(1, Math.round((b - a) / 1.5)), rise: max(1, Math.round((to - from) / 1.4)) }
          );
        put(
          low, high, t.stone ? 0x857078 : t.wall,
          t.stone ? surface.wall : hall ? surface.wood : surface.plaster, 0
        );
        if (low < 1) {
          put(0, 1.12, t.panel, t.stone ? surface.wall : surface.wood, 0.05);
          y.strut([a, 1.15, -off + 0.07], [b, 1.15, -off + 0.07], 0.1, 0.1, t.beam);
          y.strut([a, 0.07, -off + 0.06], [b, 0.07, -off + 0.06], 0.14, 0.08, t.beam);
          const n = max(1, Math.round((b - a) / 2.2));
          for (let k = 0; k <= n; k++) y.strut(
            [a + ((b - a) * k) / n, 0, -off + 0.06], [a + ((b - a) * k) / n, high, -off + 0.06], 0.2, 0.16,
            t.beam
          );
        }
        y.strut([a, high - 0.1, -off + 0.08], [b, high - 0.1, -off + 0.08], 0.24, 0.2, t.beam);
      });
    };
    wall(-x, x, 0, z);
    wall(-z, z, PI / 2, x);
    wall(-z, z, -PI / 2, x);
    wall(-x, -doorway, PI, z);
    wall(doorway, x, PI, z);
    wall(-doorway, doorway, PI, z, 0, lintel - floorLevel);
    // The ceiling rests on beams that run from side to side.
    y.sheet(
      (u, v) => [(u - 0.5) * w, top, (v - 0.5) * d], hall ? 0x7a5a42 : 0x9b7a52, surface.wood,
      { across: 7, rise: 4, tone: () => 0.8 }
    );
    const beams = Math.round(d / 1.8);
    for (let k = 0; k < beams; k++) {
      const bz = ((k + 0.5) / beams - 0.5) * d;
      y.box(t.beam, 0, top - 0.26, bz, w, 0.28, 0.24, { tile: surface.wood, cell: 1.6 });
      for (const s of [-1, 1]) y.sweep(
        [
          [s * (x - 0.06), top - 1, bz, 0.09], [s * (x - 0.32), top - 0.5, bz, 0.08],
          [s * (x - 0.85), top - 0.24, bz, 0.08],
        ],
        t.beam, { tile: surface.wood }
      );
    }
    const pane = { tint: t.pane, frame: t.beam, arch: 0.24 };
    const window = (px, yaw, off) => y.at(
      0, 0, 0, yaw, () => casement(y, px, 1.5, -off + 0.03, 0.95, 1.05, pane)
    );
    if (hall) for (const k of [-5, 0.2]) window(k, -PI / 2, x);
    else {
      window(-1.6, -PI / 2, x);
      window(1.8, -PI / 2, x);
      window(2.6, PI / 2, x);
    }
    for (const s of [-1, 1]) window(s * (doorway + (x - doorway) / 2), PI, z);

    counter(y, f.counter, -x + 0.05, t, id);
    if (f.hearth) hearth(y, f.hearth[0], f.hearth[1], t, id);
    f.tables.forEach(
      ([a, b, yaw, kind]) => y.at(a, 0, b, yaw, () => (kind === 'long' ? longTable(y, t) : roundTable(y, t)))
    );
    for (const [a, b, yaw] of f.chairs || []) y.at(
      a, 0, b, PI - yaw * 0.7, () => armchair(y, id === 3 ? 0x5a2a28 : id === 4 ? 0x5d4a9a : hide)
    );
    f.beds.forEach(([a, b]) => y.at(a, 0, b, 0, () => bed(y, t)));
    if (hall) hallFittings(y, t, f, x, z);
    else {
      rug(y, 0.9, -2.35, 2.9, 1.7, t.rug);
      rug(y, 0.2, 1.7, 2, 3.4, t.rug);
      candleWheel(y, 0.4, 0.9, 0.95, t);
      // A screen keeps the draught and the noise from the bed.
      for (let k = 0; k < 3; k++)
        y.at(x - 1.95, 0, -z + 0.45 + k * 0.62 + 0.3, PI / 2 + (k % 2 ? 0.35 : -0.35), () => {
          y.sheet(
            (u, v) => [(u - 0.5) * 0.62, 0.1 + v * 1.55, 0], t.quilt[k % 2], surface.fabric, { both: true }
          );
          for (const s of [-1, 1]) y.strut([s * 0.32, 0, 0], [s * 0.32, 1.7, 0], 0.05, 0.06, oak);
          y.strut([-0.32, 1.68, 0], [0.32, 1.68, 0], 0.05, 0.05, oak);
        });
      y.at(x - 0.45, 0, -z + 2.95, 0, () => {
        // A chest at the foot of the bed, with somebody's boots beside it.
        y.box(0x8a552f, -0.4, 0, 0, 0.9, 0.42, 0.5, { tile: surface.wood, cell: 0.9 });
        y.at(
          -0.4, 0.42, 0, 0,
          () => y.sheet(
            (u, v) => [(u - 0.5) * 0.92, 0.2 * sin(v * PI), (0.5 - v) * 0.52], 0x7a4c2e, surface.wood,
            { sub: [1, 5] }
          )
        );
        for (const s of [-0.3, 0.3]) y.box(brass, -0.4 + s, 0, 0, 0.07, 0.6, 0.54, { tile: surface.gold });
      });
      y.at(1.0, 2.55, -z + 0.98, 0, () => keepsakes[id](y), 1.05);
      y.at(-x + 0.05, 2.3, 2.7, PI / 2, () => keepsakes[id](y), 0.9);
      barrel(y, -x + 0.55, 0, 1.25, 0.9);
      sack(y, -x + 0.5, 0, 1.95, 0.75);
      // Herbs, onions and hams hang from the beams near the counter.
      for (let k = 0; k < 6; k++) {
        const px = -x + 1.2 + (k % 3) * 1.1,
          pz = -z + 1.1 + Math.floor(k / 3) * 1.8;
        y.strut([px, top - 0.3, pz], [px, top - 0.62, pz], 0.015, 0.015, 0xc0a878, plain);
        if (k % 3 === 0) y.part('ball', 0x9c4a32, px, top - 0.84, pz, 0.26, 0.46, 0.24, 0, k, 0, plain);
        else if (k % 3 === 1) for (let j = 0; j < 4; j++) y.part(
          'ball', 0xe2b25a, px + 0.06 * sin(j * 2), top - 0.66 - j * 0.1, pz + 0.06 * cos(j * 2), 0.13, 0.12,
          0.13, 0, 0, 0, plain
        );
        else y.leaves(
          (u, v) => [px + (u - 0.5) * 0.24, top - 1 + v * 0.36, pz], 10,
          { size: 0.17, tints: [0x6d9a38, 0x8a7ab0, 0x4f7a2c] }
        );
      }
    }
    if (id === 4) for (const [a, b] of [[-0.6, 3.6], [2.9, -3.7]]) crystal(
      y, a, top - 0.2, b, 0.55, 0xd28cff, PI, a, 0.2
    );
  });
}
export const room = (y, id, inn) => y.sheltered(() => furnish(y, id, inn));
// The same room as it looks through the door from across the square: floor, walls, beams, the counter, the
// tables and the glow of the fire, each in a few strokes. It stands a hand's breadth inside the real one,
// which takes over from it.
export function glimpse(y, id, inn) {
  const t = themes[id],
    f = fittings(inn),
    top = headroom - floorLevel - 0.05,
    [x, z] = [inn.w / 2 - 0.05, inn.d / 2 - 0.05],
    list = y.distant,
    fire = f.hearth ?? [f.trench.x, (f.trench.from + f.trench.to) / 2];
  // Everything is brighter the nearer it is to the fire.
  const near = (a, b) => 0.4 + 0.75 / (1 + ((a - fire[0]) ** 2 + (b - fire[1]) ** 2) * 0.07);
  const face = (fn, color, tile, across = 1, rise = 1, sub = [3, 3]) => y.sheet(fn, color, tile, {
    across, rise, sub, list, tone: (u, v) => { const [a, , b] = fn(u, v); return near(a, b); },
  });
  const crate = (a, h, b, w, tall, d, color, tile) => {
    face((u, v) => [a + (u - 0.5) * w, h + tall * v, b + d / 2], color, tile, 2, 1, [1, 1]);
    face((u, v) => [a + (u - 0.5) * w, h + tall, b + (0.5 - v) * d], color, tile, 2, 1, [1, 1]);
    for (const s of [-1, 1])
      face((u, v) => [a + (s * w) / 2, h + tall * v, b + s * (0.5 - u) * d], color, tile, 1, 1, [1, 1]);
  };
  y.at(0, floorLevel - 0.03, 0, 0, () => {
    face(
      (u, v) => [(u - 0.5) * 2 * x, 0, (0.5 - v) * 2 * z], t.floor, t.stone ? surface.rock : surface.wood, 6,
      4
    );
    face((u, v) => [(u - 0.5) * 2 * x, top, (v - 0.5) * 2 * z], 0x7a5a42, surface.wood, 5, 3, [1, 1]);
    const [skin, low] = [t.stone || z > 6 ? (t.stone ? surface.wall : surface.wood) : surface.plaster, 1.12];
    for (const [yaw, off, half] of [[0, z, x], [PI / 2, x, z], [-PI / 2, x, z]])
      y.at(0, 0, 0, yaw, () => {
        // Inside a turned frame the distance to the fire has to be measured from the turned place.
        const at = (a, b) => near(a * cos(yaw) + b * sin(yaw), -a * sin(yaw) + b * cos(yaw));
        for (const [from, to, color, tile] of [[0, low, t.panel, surface.wood], [low, top, t.wall, skin]])
          y.sheet((u, v) => [(2 * u - 1) * half, from + (to - from) * v, -off], color, tile, {
            across: 4, rise: from ? 2 : 1, sub: [2, 1], list, tone: (u) => at((2 * u - 1) * half, -off),
          });
      });
    for (let k = 0; k < 4; k++) crate(
      0, top - 0.3, ((k + 0.5) / 4 - 0.5) * 2 * z, 2 * x, 0.28, 0.24, t.beam, surface.wood
    );
    const c = f.counter;
    crate(c.x, 0, (c.from + c.to) / 2, 0.7, 1.1, c.to - c.from, t.panel, surface.wood);
    for (const [a, b, , kind] of f.tables) crate(
      a, 0.72, b, kind === 'long' ? 1 : 1.5, 0.12, kind === 'long' ? 3.8 : 1.5, 0x8a5a36, surface.wood
    );
    if (f.hearth) {
      const stone = t.stone ? 0x6d6067 : 0xb7aca4;
      for (const s of [-1, 1]) crate(fire[0] + s * 1, 0, fire[1], 0.6, 1.4, 0.95, stone, surface.wall);
      crate(fire[0], 1.4, fire[1], 2.6, 0.5, 1, stone, surface.wall);
      crate(fire[0], 1.9, fire[1] - 0.1, 1.9, top - 1.9, 0.8, stone, surface.wall);
    }
    // The fire itself, brightest at the bottom.
    y.sheet(
      (u, v) => [fire[0] + (u - 0.5) * 1.3, 0.04 + 1.1 * v, fire[1] + (f.hearth ? 0.02 : 1)], 0xff8a2c, glow,
      { sub: [6, 4], list, tone: (u, v) => max(
        0.08, 1.15 - 1.1 * v - 1.6 * abs(u - 0.5) - 0.2 * sin(u * 25)
      ) }
    );
  });
}
// The great hall of Highrest: a trench of fire between the tables, shields on every post, and the high seat.
function hallFittings(y, t, f, x, z) {
  const { trench, seat } = f,
    long = trench.to - trench.from + 1,
    mid = (trench.to + trench.from) / 2,
    top = headroom - floorLevel;
  // Years of fires have blackened the kerb.
  for (const s of [-1, 1]) y.box(
    0x6d6067, trench.x + s * 0.62, 0, mid, 0.3, 0.34, long, { tile: surface.rock, cell: 1 }
  );
  for (const s of [-1, 1]) y.box(
    0x6d6067, trench.x, 0, mid + (s * (long - 0.3)) / 2, 1.5, 0.34, 0.3, { tile: surface.rock, cell: 1 }
  );
  y.sheet(
    (u, v) => [trench.x + (u - 0.5) * 1, 0.08, mid + (0.5 - v) * long], 0x2c2124, surface.dirt, { rise: 5 }
  );
  for (let k = 0; k < 26; k++) y.part(
    'gem', k % 3 ? 0xff7a1e : 0xffc14a, trench.x + (y.rand() - 0.5) * 0.8, 0.12,
    mid + (y.rand() - 0.5) * (long - 0.7), 0.2, 0.14, 0.2, 0, k, 0, glow
  );
  for (let k = 0; k < 5; k++) {
    const q = trench.from + 0.4 + k * 1.3;
    for (const a of [0.5, -0.6]) y.sweep(
      [[trench.x - 0.4, 0.16, q - a * 0.5, 0.09], [trench.x + 0.4, 0.26, q + a * 0.5, 0.08]], 0x4d3022,
      { sides: 6, tile: surface.bark }
    );
  }
  for (const q of [0.15, 0.5, 0.85]) y.fire(
    trench.x, 0.04, trench.from + (trench.to - trench.from) * q, 0.72
  );
  y.light(trench.x, 1.9, mid, 0xff8a34);
  // The high seat stands on two steps under a pair of tusks.
  y.at(seat[0], 0, seat[1], 0, () => {
    y.box(0x8f9bab, 0, 0, -0.1, 3.2, 0.16, 2.2, { tile: surface.rock, cell: 1.2 });
    y.box(0x6b4c36, 0, 0.16, -0.2, 1.3, 0.5, 0.95, { tile: surface.wood, cell: 1 });
    y.box(0x6b4c36, 0, 0.6, -0.66, 1.34, 2, 0.16, { tile: surface.wood, cell: 1, top: [1, 0.12] });
    for (const s of [-1, 1]) {
      y.box(0x6b4c36, s * 0.66, 0.6, -0.2, 0.14, 0.42, 0.95, { tile: surface.wood });
      y.sweep(
        [[s * 0.66, 1.06, 0.3, 0.09], [s * 0.66, 1.1, -0.3, 0.07]], brass, { sides: 6, tile: surface.gold }
      );
      y.sweep(
        [
          [s * 0.8, 0.1, -0.7, 0.13], [s * 1.35, 1.5, -0.66, 0.12], [s * 1.1, 2.7, -0.68, 0.06],
          [s * 0.6, 3.1, -0.68, 0.01],
        ],
        0xe9dfc6, { sides: 7, tile: surface.rock }
      );
    }
    y.sheet(
      (u, v) => [(u - 0.5) * 1.1, 0.68 + 0.05 * sin(u * PI), 0.28 - v * 0.8], 0xe4d6b4, surface.fur,
      { sub: [3, 1] }
    );
    y.sheet((u, v) => [(u - 0.5) * 0.9, 1 + v * 1.3, -0.56], 0x1f5c94, surface.crest);
  });
  rug(y, 0, -z + 3.4, 1.9, 1.5, t.rug);
  for (const s of [-1, 1])
    for (const q of [-5.2, -1.6, 1.9, 5.4]) {
      if (s < 0 && q > 1) continue;
      y.at(s * (x - 0.14), 2.5, q, s > 0 ? -PI / 2 : PI / 2, () => keepsakes[5](y), 0.95);
    }
  for (const q of [-3.4, 0.6]) candleWheel(y, 0, q, 1.15, t, 1);
  y.at(-x + 0.5, 0, 1, 0, () => {
    for (const q of [0, 0.85]) barrel(y, 0, 0, q, 1);
  });
  for (const s of [-1, 1]) y.sweep(
    [[s * (x - 0.5), top, -z + 0.5, 0.17], [s * (x - 0.5), 0, -z + 0.5, 0.2]], 0x5a4034,
    { sides: 8, tile: surface.wood }
  );
}
