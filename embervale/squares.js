// The square of each town: its floor where that is built and not painted, its centrepiece, and all the props
// that plots.js lists. `ground(x, z)` is the height underfoot, counted from the level of the town.
import { surface } from './paint.js';
import { ink, plain, glow, snowy } from './masonry.js';
import { palettes, hoop } from './joinery.js';
import { windmill } from './cottages.js';
import { gnarledTree, archStump } from './framing.js';
import { gate, rampart } from './gates.js';
import { centrepieces, forgePit, moonDais, crystalRing, sheaf, straw } from './centrepieces.js';
import { washing } from './streetlife.js';
import { towns } from './plots.js';
import { boardwalks, landings, boards, jetty, wharf, pit, dais } from './layout.js';
import { post, banner } from './fittings.js';
import {
  fence, well, stall, smithy, trough, noticeboard, bench, hay, cart, crate, barrel, sack, stalks,
} from './furniture.js';
import { crystal } from './shards.js';

const tau = Math.PI * 2;
const { sin, cos, sqrt, abs, hypot, PI } = Math;
const { oak, pale, brass } = ink;
const plank = 0x9b6a3d;

// ——— Props ———
// A ring of stones round a fire of whole logs. No snow lies so close to the flames.
const campfire = (y) => y.sheltered(logs);
function logs(y) {
  for (let k = 0; k < 11; k++) {
    const a = (k * tau) / 11;
    y.rock(
      0.86 * sin(a), 0.1, 0.86 * cos(a), 0.46, 0.34 + 0.1 * (k % 3), 0.38, a, k % 2 ? 0x76727e : 0x88847b,
      true
    );
  }
  y.drum(0x2c2124, 0, 0, [[0.05, 0.78], [0.09, 0]], { sides: 10, tile: surface.dirt });
  for (let k = 0; k < 5; k++) {
    const a = k * 1.26 + 0.3;
    y.sweep(
      [[0.62 * sin(a), 0.08, 0.62 * cos(a), 0.1], [0.06 * sin(a), 0.62, 0.06 * cos(a), 0.08]], 0x4d3022,
      { sides: 6, tile: surface.bark }
    );
  }
  y.fire(0, 0.05, 0, 1);
}
// A rick: hay built round a pole, with a thatched hat tied down with stones.
function rick(y) {
  y.drum(
    straw, 0, 0, [[-0.1, 1.16], [0.5, 1.4], [1.3, 1.46], [1.75, 1.3]],
    { sides: 14, across: 7, tile: surface.thatch }
  );
  y.drum(
    0xc79a45, 0, 0, [[1.6, 1.62], [1.72, 1.6], [2.3, 0.98], [2.9, 0.3], [3.1, 0.05]],
    { sides: 14, across: 7, tile: surface.thatch }
  );
  y.sweep([[0, 2.8, 0, 0.07], [0.04, 3.7, 0, 0.04]], oak, { tile: surface.wood });
  for (let k = 0; k < 7; k++) {
    const a = (k * tau) / 7;
    y.sweep(
      [
        [0.2 * sin(a), 2.98, 0.2 * cos(a), 0.02], [1.02 * sin(a), 2.32, 1.02 * cos(a), 0.02],
        [1.68 * sin(a), 1.5, 1.68 * cos(a), 0.02],
      ],
      0x8a7350, { tile: plain }
    );
    y.rock(1.7 * sin(a), 1.4, 1.7 * cos(a), 0.22, 0.26, 0.2, k, 0x9a8a78, true);
  }
  stalks(y, 1.35, 2.3, 44);
  y.strut([1.2, 0, 0.9], [0.72, 1.9, 0.5], 0.06, 0.06, pale);
}
// Where the skywings wait between flights: a high perch over a nest of straw.
function roost(y, id) {
  const c = y.look ?? palettes[id];
  for (const s of [-1, 1]) {
    y.sweep(
      [[s * 1.15, -0.2, 0.75, 0.13], [s * 1.02, 1.7, 0.1, 0.12], [s * 1, 3.3, 0, 0.11]], c.wood,
      { sides: 6, tile: surface.bark }
    );
    y.sweep(
      [[s * 1.15, -0.2, -0.75, 0.13], [s * 1.02, 1.7, -0.1, 0.12]], c.wood, { sides: 6, tile: surface.bark }
    );
    y.part('ball', brass, s * 1, 3.4, 0, 0.24, 0.24, 0.24, 0, 0, 0, surface.gold);
  }
  y.sweep(
    [[-1.7, 2.86, 0, 0.1], [0, 2.74, 0, 0.13], [1.7, 2.86, 0, 0.1]], 0x8a5a34,
    { sides: 7, tile: surface.bark, hint: [0, 1, 0] }
  );
  for (const x of [-0.45, 0.4]) y.sweep(
    [[x, 2.85, 0.12, 0.03], [x + 0.03, 2.7, 0.18, 0.03], [x, 2.55, 0.14, 0.006]], 0x3b2a2a, { tile: plain }
  );
  // Claw marks, a heap of straw and what is left of breakfast.
  y.drum(
    straw, 0, 0, [[-0.05, 1.02], [0.26, 0.96], [0.34, 0.66], [0.18, 0.2]],
    { sides: 12, across: 6, tile: surface.thatch }
  );
  stalks(y, 0.4, 0.85, 26, 0.34);
  stalks(y, 1, 1.6, 20);
  for (let k = 0; k < 3; k++)
    y.sheet((u, v) => [
      -0.3 + k * 0.32 + (u - 0.5) * 0.13 * sin(v * PI), 0.42 + v * 0.5, 0.2 - 0.12 * v + 0.05 * k,
    ], [0xf2ead8, c.cloth, 0xe0a13a][k], surface.hair, {
      sub: [2, 3],
      both: true,
    });
  banner(y, 0, 2.6, 0.02, 0.8, 1.2, c.cloth);
  y.drum(
    0x8a552f, 1.5, 0.5, [[0, 0.24], [0.42, 0.3], [0.4, 0.22], [0.3, 0.2]],
    { sides: 9, across: 3, tile: surface.wood }
  );
  for (let k = 0; k < 3; k++) y.part(
    'ball', 0x9fb4c8, 1.44 + k * 0.07, 0.42, 0.46 + k * 0.06, 0.12, 0.1, 0.34, 0.6, k, 0, plain
  );
}
function boat(y) {
  y.sheet(
    (u, v) => {
      const a = (v - 0.5) * 2.5,
        w = 0.62 * sin(PI * (0.05 + u * 0.9)) ** 0.55;
      return [w * sin(a), 0.42 - 0.62 * cos(a) + 0.24 * (2 * u - 1) ** 4, (0.5 - u) * 3.2];
    },
    0x7a5135,
    surface.wood,
    { across: 3, rise: 2, sub: [3, 3], both: true },
  );
  for (const z of [-0.7, 0.5]) y.box(plank, 0, 0.2, z, 1.02, 0.06, 0.28, { tile: surface.wood, cell: 2 });
  y.strut([-0.75, 0.42, 0.8], [0.95, 0.5, -0.9], 0.05, 0.05, pale);
}
function crates(y) {
  crate(y, -0.3, 0, -0.15, 0.85, 0.2);
  crate(y, 0.5, 0, 0.1, 0.62, -0.4);
  crate(y, -0.25, 0.84, -0.2, 0.55, 0.7);
  barrel(y, 0.32, 0, -0.62, 0.8);
  sack(y, -0.4, 0, 0.55, 0.8);
  sack(y, 0.1, 0, 0.66, 0.66, 0xb38a5c);
}
// A bolt thrower with a bow of black steel.
function ballista(y) {
  y.box(oak, 0, 0, 0, 1.5, 0.3, 2, { tile: surface.wood, cell: 1 });
  for (const s of [-1, 1]) for (const z of [-0.7, 0.7]) y.at(s * 0.82, 0.3, z, PI / 2, () => {
    y.at(
      0, 0, 0, 0,
      () => y.drum(
        0x4a3f47, 0, 0, [[-0.07, 0.3], [0.07, 0.3], [0.071, 0]], { sides: 10, tile: surface.armor }
      ),
      1, PI / 2
    );
  });
  y.strut([0, 0.25, -0.2], [0, 1.15, -0.2], 0.4, 0.4, oak);
  y.at(
    0,
    1.2,
    0,
    0,
    () => {
      y.box(0x6b4327, 0, 0, 0.1, 0.36, 0.26, 2.9, { tile: surface.wood, cell: 1 });
      y.box(0x4a3f47, 0, 0.1, 1.15, 0.6, 0.34, 0.4, { tile: surface.armor });
      for (const s of [-1, 1]) y.sweep(
        [[s * 0.2, 0.28, 1.2, 0.11], [s * 1, 0.32, 1.12, 0.09], [s * 1.55, 0.4, 0.62, 0.045]], 0x5a525c,
        { sides: 5, tile: surface.armor, hint: [0, 1, 0] }
      );
      for (const s of [-1, 1]) y.strut([s * 1.52, 0.4, 0.64], [0, 0.34, -0.8], 0.025, 0.025, 0xd9c79a, plain);
      y.strut([0, 0.36, -0.8], [0, 0.36, 1.7], 0.07, 0.07, pale);
      y.sweep([[0, 0.36, 1.65, 0.1], [0, 0.36, 2.1, 0.005]], 0xd5dbe6, { tile: surface.armor });
    },
    1,
    -0.16,
  );
}
// Swords, axes and a shield, ready for the watch.
function rack(y, id) {
  for (const s of [-1, 1]) y.strut([s * 0.85, 0, 0], [s * 0.8, 1.55, -0.12], 0.13, 0.13,
    (y.look ?? palettes[id]).wood);
  for (const h of [0.5, 1.3]) y.strut([-0.95, h, 0], [0.95, h, -0.06], 0.09, 0.12, pale);
  for (let k = 0; k < 5; k++) {
    const x = -0.62 + k * 0.31;
    y.strut(
      [x, 0.05, 0.22], [x, 1.62 - 0.14 * (k % 2), -0.04], 0.06, 0.06, k % 2 ? 0x8a552f : 0xd5dbe6,
      k % 2 ? surface.wood : surface.armor
    );
    if (k % 2) y.box(
      0xa3adbf, x + 0.1, 1.2, -0.01, 0.26, 0.3, 0.05, { tile: surface.armor, top: [0.36, 0.03] }
    );
    else y.box(brass, x, 0.42, 0.18, 0.26, 0.06, 0.08, { tile: surface.gold });
  }
}
// The sun, its moons and the wanderers, on a stand that never needs winding.
function orrery(y) {
  y.drum(0xa99bc0, 0, 0, [
    [-0.2, 1.45], [0.2, 1.4], [0.22, 1], [0.42, 0.95], [0.44, 0.4], [1.1, 0.26], [1.3, 0.42], [1.32, 0],
  ], {
    sides: 12,
    across: 6,
    tile: surface.rock,
  });
  hoop(y, 0.24, 1.2, 0.04, brass, surface.gold);
  y.strut([0, 1.2, 0], [0, 2.4, 0], 0.09, 0.09, brass, surface.gold);
  y.part('ball', 0xffd070, 0, 2.45, 0, 0.62, 0.62, 0.62, 0, 0, 0, glow);
  y.light(0, 2.45, 0, 0xffd070);
  [
    [0.75, 0.2, 0.55, 0xb7a5ff, 0.3], [1.15, 0.27, 0.32, 0x8fd4ff, -0.24], [1.6, 0.36, 0.2, 0xe59cff, 0.18],
  ].forEach(([r, size, pace, color, lean], k) =>
    y.moving(
      0,
      2.45,
      0,
      0,
      (b) => {
        hoop(b, 0, r, 0.028, brass, surface.gold);
        b.part('ball', color, r, 0, 0, size, size, size, 0, 0, 0, plain);
        if (k === 2) hoop(b, 0, r, 0.028, brass, surface.gold);
        b.part('ball', 0xf4efff, r + size, 0.12, 0, size * 0.36, size * 0.36, size * 0.36, 0, 0, 0, plain);
      },
      (o, t) => o.rotation.set(lean, t * pace, lean * 0.6, 'ZXY'),
    ),
  );
}
// A basin so still that it shows tomorrow's stars.
function starpool(y) {
  const stone = 0xb9aecb;
  y.drum(
    stone, 0, 0,
    [[-0.2, 1.72], [0.5, 1.6], [0.54, 1.78], [0.72, 1.78], [0.74, 1.46], [0.66, 1.4], [0.3, 1.38]],
    { sides: 16, across: 16, tile: surface.rock }
  );
  hoop(y, 0.76, 1.62, 0.035, brass, surface.gold);
  y.drum(0x1c1440, 0, 0, [[0.6, 1.42], [0.61, 0]], { sides: 16, tile: plain });
  for (let k = 0; k < 26; k++) {
    const a = k * 2.39996,
      r = 1.3 * sqrt((k + 0.5) / 26),
      s = 0.03 + 0.05 * y.rand() ** 3;
    y.part('gem', k % 4 ? 0xdfe6ff : 0xffe2a0, r * sin(a), 0.625, r * cos(a), s, 0.012, s, 0, k, 0, glow);
  }
  y.light(0, 1.1, 0, 0x9f8cff);
}
function snowman(y) {
  for (
    const [h, r] of [[0.36, 0.95], [0.98, 0.7], [1.46, 0.48]]
  ) y.part('drift', 0xffffff, 0, h, 0, r, r * 0.92, r, 0, 0, 0, snowy);
  for (const s of [-1, 1]) {
    y.part('ball', 0x2a2230, s * 0.09, 1.54, 0.21, 0.06, 0.06, 0.05, 0, 0, 0, plain);
    y.sweep(
      [[s * 0.3, 1.05, 0, 0.025], [s * 0.66, 1.24, 0.1, 0.02], [s * 0.82, 1.44, 0.08, 0.008]], 0x5a4034,
      { tile: plain }
    );
  }
  y.sweep([[0, 1.47, 0.22, 0.05], [0.01, 1.45, 0.46, 0.004]], 0xe0701c, { sides: 5, tile: plain });
  y.drum(0x8f3a2e, 0, 0, [[1.23, 0.3], [1.32, 0.27]], { sides: 10, tile: surface.fabric });
  y.box(0x8f3a2e, 0.16, 0.78, 0.33, 0.14, 0.48, 0.05, { tile: surface.fabric });
  // Somebody's old iron cap, a size too small.
  y.drum(
    0x7f8fa3, 0, 0, [[1.64, 0.25], [1.8, 0.2], [1.92, 0.02]], { sides: 9, across: 3, tile: surface.armor }
  );
}
function sledge(y) {
  for (const s of [-1, 1]) y.sweep(
    [
      [s * 0.42, 0.1, -1.1, 0.05], [s * 0.42, 0.06, 0.6, 0.05], [s * 0.4, 0.24, 1.1, 0.05],
      [s * 0.36, 0.56, 1.2, 0.04],
    ],
    0x5a4034, { tile: surface.wood }
  );
  y.box(plank, 0, 0.3, -0.15, 1, 0.08, 1.9, { tile: surface.wood, cell: 1 });
  for (const s of [-1, 1]) for (const z of [-0.8, 0.4]) y.strut(
    [s * 0.42, 0.08, z], [s * 0.42, 0.34, z], 0.07, 0.07, oak
  );
  for (let k = 0; k < 5; k++) y.at(
    -0.3 + (k % 3) * 0.3 + (k > 2 ? 0.15 : 0), 0.5 + (k > 2 ? 0.25 : 0), -0.15, 0,
    () => y.drum(
      0x6b4327, 0, 0, [[-0.7, 0], [-0.7, 0.14], [0.7, 0.14], [0.7, 0]],
      { sides: 7, across: 3, tile: surface.bark }
    ),
    1, PI / 2
  );
  y.sweep(
    [[0.3, 0.4, 1.1, 0.02], [0.1, 0.16, 1.9, 0.02], [-0.3, 0.06, 2.3, 0.02]], 0xc0a878, { tile: plain }
  );
}
function woodpile(y, id) {
  const [bark, cut] = [0x6b4327, 0xd9a86c],
    list = y.still ? y.fittings : undefined;
  for (const s of [-1, 1]) y.strut([s * 1.25, -0.1, 0], [s * 1.25, 1.2, 0], 0.13, 0.13, oak);
  // In a village one block stands for the logs from afar, dark between them and pale where they are cut.
  if (list) for (const s of [-1, 1]) y.sheet((u, v) => [s * (u - 0.5) * 2.3, 1.03 * v, s * 0.37], cut,
    plain, { across: 8, rise: 4, list: y.distant, tone: (u, v, t) => 0.42 + 0.5 * Math.sin(Math.PI * t) });
  if (list) y.sheet((u, v) => [(u - 0.5) * 2.3, 1.03, (0.5 - v) * 0.74], bark, surface.bark,
    { across: 4, list: y.distant });
  for (let j = 0; j < 4; j++)
    for (let k = 0; k < 8 - (j % 2); k++)
      y.at(-1.05 + k * 0.29 + (j % 2) * 0.14, 0.15 + j * 0.25, 0, 0, () => {
        const r = 0.13 + 0.015 * ((k * 7 + j) % 3);
        // Of the lower logs in a village one sees no more than their ends.
        if (!list || j === 3 || !k || k === 7 - (j % 2))
          y.drum(bark, 0, 0, [[-0.42, r], [0.42, r]], { sides: 6, across: 2, tile: surface.bark, list });
        for (const e of [-1, 1]) y.drum(
          cut, 0, 0, e > 0 ? [[0.42, r], [0.425, 0]] : [[-0.425, 0], [-0.42, r]],
          { sides: list ? 5 : 6, tile: plain, list, tone: () => 0.8 + 0.06 * ((k * 5 + j) % 4) }
        );
      }, 1, PI / 2);
  if (id === 5) y.part('drift', 0xffffff, 0, 1.18, 0, 2.7, 0.28, 1, 0, 0, 0, snowy);
  y.drum(
    bark, 2, 0.5, [[-0.1, 0.32], [0.5, 0.27], [0.501, 0]], { sides: 9, across: 3, tile: surface.bark }
  );
  y.strut([2, 0.45, 0.5], [2.34, 1.12, 0.6], 0.05, 0.05, pale);
  y.box(0xa3adbf, 1.95, 0.44, 0.49, 0.28, 0.2, 0.06, { tile: surface.armor });
}
// The anvil of a giant, on a stump of iron.
function anvil(y) {
  y.box(0x4a3f47, 0, 0, 0, 0.8, 0.34, 0.6, { tile: surface.armor, top: [0.5, 0.4] });
  y.box(0x5a525c, 0, 0.34, 0, 0.42, 0.26, 0.34, { tile: surface.armor, top: [0.7, 0.42] });
  y.box(0x7f7a86, 0, 0.6, 0, 1.05, 0.28, 0.46, { tile: surface.armor });
  y.sweep(
    [[0.5, 0.75, 0, 0.13], [0.95, 0.82, 0, 0.07], [1.16, 0.84, 0, 0.005]], 0x7f7a86,
    { sides: 7, tile: surface.armor }
  );
  y.box(0xff8a2a, -0.12, 0.88, 0, 0.5, 0.05, 0.09, { tile: glow });
  y.strut([-0.5, 0.92, 0.1], [0.16, 0.94, -0.16], 0.06, 0.06, pale);
  y.box(0x4a3f47, 0.12, 0.88, -0.14, 0.2, 0.18, 0.3, { tile: surface.armor });
}
export const props = {
  ...centrepieces,
  tree: (y, id, c) => gnarledTree(y, id, { glass: c.glass, light: c.light }),
  arch: (y, id, c) => archStump(y, id, { glass: c.glass, light: c.light, wall: c.stone }),
  mill: (y) => y.at(0, 0, 0, 0, () => windmill(y), 1.2),
  rick,
  wagon: (y, id, c, load) => cart(y, 0, 0, 0, 0, { load }),
  stall: (y, id, c, wares) => stall(
    y, 0, 0, 0, wares === 'herbs' ? [...c.stripes].reverse() : c.stripes, wares
  ),
  smithy: (y) => smithy(y, 0, 0, 0),
  roost,
  trough: (y) => trough(y, 0, 0),
  hay: (y) => {
    hay(y, 0, 0, 0);
    y.at(0.2, 0, -0.72, 0.5, () => hay(y, 0, 0, 0));
    y.at(0.08, 0.6, -0.3, -0.3, () => hay(y, 0, 0, 0));
  },
  board: (y, id, c) => noticeboard(y, 0, 0, 0, c.roof),
  bench: (y) => bench(y, 0, 0),
  well: (y) => well(y, 0, 0),
  post: (y, id, c, flag) => post(
    y, 0, 0, { tint: c.glass, light: c.light, wood: c.wood, cloth: flag && c.cloth }
  ),
  fire: campfire,
  crates,
  boat,
  anvil,
  ballista,
  rack,
  orrery,
  starpool,
  snowman,
  sledge,
  woodpile,
  washing,
};

// What the lens may not look through (masonry.js).
export const massive = new Set(['mill', 'smithy', 'tree', 'arch', 'rick', 'forge']);

// ——— Floors that are built ———
const pile = (y, x, z, top, r = 0.15) => {
  y.sweep([[x, -1.5, z, r * 1.1], [x + 0.03, top, z, r]], 0x5d4a3a, { sides: 6, tile: surface.bark });
};
// Planks laid across the way from p to q, each a little longer, shorter or paler than the last.
function planks(y, x0, z0, x1, z1, half, level, from = 0) {
  const long = hypot(x1 - x0, z1 - z0),
    yaw = Math.atan2(x1 - x0, z1 - z0),
    n = Math.round((long - from) / 0.46);
  y.at(x0, level, z0, yaw, () => {
    for (let k = 0; k < n; k++) {
      const z = from + ((k + 0.5) / n) * (long - from),
        slip = (y.rand() - 0.5) * 0.24;
      y.board(slip, 0, z, half * 2 + 0.1 + y.rand() * 0.16, (long - from) / n - 0.03);
    }
    for (const s of [-1, 1]) y.strut(
      [s * (half - 0.35), -0.24, from], [s * (half - 0.35), -0.24, long], 0.2, 0.2, 0x5d4a3a
    );
  });
}
function landing(y, x, z, r, level) {
  const n = Math.round((2 * r) / 0.52);
  for (let k = 0; k < n; k++) {
    const b = ((k + 0.5) / n) * 2 * r - r,
      w = sqrt(Math.max(0.1, r * r - b * b)),
      cut = r > 5 ? (y.rand() - 0.5) * w * 0.9 : null;
    const spans = cut === null ? [[-w, w]] : [[-w, cut - 0.02], [cut + 0.02, w]];
    for (const [a, e] of spans)
      y.board(x + (a + e) / 2, level, z + b, e - a, (2 * r) / n - 0.03);
  }
  // A curb of split logs runs round it, open where the boardwalks come in.
  const posts = Math.round(r * 2.3);
  for (let k = 0; k < posts; k++) {
    const a = (k / posts) * tau;
    pile(y, x + (r - 0.12) * sin(a), z + (r - 0.12) * cos(a), level - 0.08, 0.17);
  }
}
function lagoonDecks(y) {
  boardwalks.forEach(([x0, z0, x1, z1, half], i) => {
    const long = hypot(x1 - x0, z1 - z0),
      through = i < 4 ? landings[0][2] - 0.35 : 0,
      ux = (x1 - x0) / long,
      uz = (z1 - z0) / long;
    // The last stretch of the four main ways slopes to the bank.
    const slope = i < 4 ? 1.6 : 0;
    planks(
      y, x0, z0, x0 + ux * (long - slope), z0 + uz * (long - slope), half, boards - 0.006 * (i + 1), through
    );
    if (slope)
      y.at(
        x0 + ux * (long - slope), boards - 0.006 * (i + 1), z0 + uz * (long - slope), Math.atan2(ux, uz),
        () => planks(y, 0, 0, 0, slope + 0.5, half, 0), 1, 0.2
      );
    for (let t = through + 0.6; t < long - slope; t += 2.3)
      for (const s of [-1, 1]) {
        const x = x0 + ux * t - uz * s * (half - 0.1),
          z = z0 + uz * t + ux * s * (half - 0.1);
        if (landings.some(([a, b, r]) => hypot(x - a, z - b) < r)) continue;
        const tall = (Math.round(t / 2.3) + (s > 0)) % 2;
        pile(y, x, z, boards + (tall ? 0.62 : -0.05));
        if (tall) y.at(x, boards + 0.4, z, 0, () => hoop(y, 0, 0.17, 0.04, 0xc0a878, surface.hair));
      }
  });
  for (const [x, z, r] of landings) landing(y, x, z, r, boards);
  // Reeds and rushes stand in the shallows, and pads float in the quiet corners.
  for (
    const [x, z, n] of [
      [9.4, -6.6, 9], [-8.4, 5.6, 8], [-7.4, -6.4, 9], [7.2, 9.4, 8], [13.6, 7.6, 7], [-3.8, 15.6, 7],
      [5.2, -14.4, 8], [-14.6, -7.2, 7],
    ]
  )
    for (let k = 0; k < n; k++) {
      const a = y.rand() * tau,
        r = 1.4 * sqrt(y.rand()),
        [u, w] = [x + r * sin(a), z + r * cos(a)],
        tall = 1.1 + y.rand() * 1.3,
        lean = (y.rand() - 0.5) * 0.5;
      y.sweep(
        [[u, -1, w, 0.035], [u + lean * 0.3, tall * 0.55, w, 0.03], [u + lean, tall, w + lean * 0.4, 0.005]],
        k % 2 ? 0x6c7f3c : 0x54702f, { tile: surface.leaves }
      );
      if (k % 3 === 0) y.sweep(
        [
          [u + 0.1, -1, w, 0.02], [u + 0.12, tall, w, 0.02], [u + 0.12, tall + 0.05, w, 0.065],
          [u + 0.13, tall + 0.4, w, 0.06], [u + 0.13, tall + 0.44, w, 0.01],
        ],
        0x6b4327, { sides: 5, tile: plain }
      );
      else if (k % 3 === 1)
        y.sheet(
          (p, q) => [
            u + 0.9 + (0.12 + 0.36 * q) * sin(0.5 + p * 5.6), -0.36,
            w + (0.12 + 0.36 * q) * cos(0.5 + p * 5.6),
          ],
          [0x5f8a3c, 0x7a9a45][k % 2], surface.leaves, { sub: [8, 1] }
        );
    }
}
// The plank jetty beside the pond, with a boat tied to it.
export function pier(y, id) {
  const [x, z, long, half] = jetty,
    c = palettes[id];
  planks(y, x - long, z, x + long, z, half, wharf);
  for (const s of [-1, 1])
    for (const k of [-0.8, 0.1, 0.95]) {
      pile(y, x + k * long, z + s * (half + 0.04), wharf + (k > 0.5 ? 0.75 : 0.3), 0.12);
      if (k > 0.5) y.part(
        'ball', c.wood, x + k * long, wharf + 0.8, z + s * (half + 0.04), 0.3, 0.2, 0.3, 0, 0, 0, surface.bark
      );
    }
  // In Highrest the boat has been frozen in since autumn.
  y.at(x + 1, id === 5 ? -0.28 : -0.3, z + 1.7, PI / 2 + 0.12, () => boat(y), 1, 0, id === 5 ? 0.12 : 0);
  y.sweep(
    [
      [x + 1.4, wharf + 0.3, z + half, 0.02], [x + 1.6, wharf - 0.1, z + half + 0.3, 0.02],
      [x + 1.9, 0.05, z + 1.5, 0.02],
    ],
    0xc0a878, { tile: plain }
  );
  post(y, x - long - 0.5, z - half - 0.5, { tint: c.glass, light: c.light, wood: c.wood });
  barrel(y, x - long - 0.7, 0, z + half + 0.4, 0.75);
}

// ——— The whole square ———
// The keel of a punt, a hand deep in Reedwatch's lagoon.
const afloat = -0.24;
export function square(y, id, ground) {
  const c = y.look ?? palettes[id],
    { gate: g, props: things, walls = [] } = towns[id];
  const set = (x, z, yaw, fn) => y.at(x, ground(x, z), z, yaw, fn);
  set(g.x, g.z, g.yaw, () => gate(y, g.kind, id));
  for (const wall of walls) rampart(y, wall, ground);
  // A punt lies on the water, everything else on the ground below it.
  for (const [kind, x, z, yaw = 0, detail] of things) {
    const put = () => props[kind](y, id, c, detail);
    y.at(x, kind === 'boat' ? afloat : ground(x, z), z, yaw, massive.has(kind) ? put : () => y.lightly(put));
  }
  if (id === 0 || id === 5)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) set(s * 5.4, -15 - i * 2.9, PI / 2, () => fence(y, 2.9, c.wood));
  if (id === 1) farmyard(y, set);
  if (id === 2) lagoonDecks(y);
  if (id === 3) y.at(pit.x, 0, pit.z, 0, () => forgePit(y));
  if (id === 4)
    y.at(dais.x, 0, dais.z, 0, () => {
      moonDais(y);
      crystalRing(y);
      for (let k = 0; k < 8; k++) {
        const a = ((k + 0.5) * tau) / 8;
        if (abs(sin(a)) < 0.3) continue;
        y.at(7.2 * sin(a), 0, 7.2 * cos(a), a, () => {
          y.drum(
            0xb9aecb, 0, 0, [[-0.1, 0.34], [0.5, 0.26], [0.56, 0.34], [0.7, 0.3], [0.71, 0]],
            { sides: 8, across: 4, tile: surface.rock }
          );
          crystal(y, 0, 0.66, 0, 0.62, k % 2 ? 0x9fb4ff : 0xd28cff, 0.1, k, 0.22);
          y.light(0, 1.1, 0, 0xd08cff);
        });
      }
    });
}
// Rails round the hay, sheaves in rows, and what fell off the wagons.
function farmyard(y, set) {
  for (
    const [x, z, yaw, long] of [
      [-19.6, 9.4, PI / 2, 5.8], [-16.6, 5.4, 0, 5.8], [-11.2, 12.9, 0.3, 2.9], [16.4, -7.2, 0.5, 2.9],
    ]
  ) set(x, z, yaw, () => fence(y, long));
  for (
    const [x, z] of [
      [-10.8, 5.6], [-11.6, 9.6], [-12.4, 13.6], [3.9, -12.4], [6.6, -13.6], [12.9, -13.6], [-3.4, -17.4],
      [-16.4, -2.8], [-17.6, -1.2],
    ]
  )
    set(x, z, 0, () => {
      for (let k = 0; k < 3; k++) sheaf(y, 0.3 * sin(k * 2.1), 0, 0.3 * cos(k * 2.1), 0.95 + 0.1 * k);
    });
}
