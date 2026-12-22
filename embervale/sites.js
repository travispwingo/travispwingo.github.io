// The wilderness: enemy camps, beast dens, elite lairs, dungeon gates and the things travellers leave beside a road.
// Every site is drawn around its own centre, with `ground(x, z)` giving the height of the land beneath a local point.
import { surface } from './paint.js';
import { siteOf, zones } from './realm.js';
import { gnarledTree } from './framing.js';
import { ink, plain, glow } from './masonry.js';
import { spire, tusk, hoop, icicles } from './buildings.js';
import {
  banner,
  pennant,
  barrel,
  crate,
  sack,
  cart,
  skull,
  rib,
  bones,
  brazier,
  menhir,
  ivy,
  lantern,
  post,
  signpost,
  crystal,
  floater,
} from './furniture.js';

const tau = Math.PI * 2;
const { oak, pale, iron, brass, stone, snow, bone } = ink;
const mossy = [0x55702f, 0x6e8b3a, 0x3f5b2a, 0x87a944];
// hide, trim, banner, camp light, foliage
const bands = [
  { hide: 0xa8653a, patch: 0xc23a2a, flag: 0xa81f1c, tint: null, rock: 0x88847b, leaf: mossy },
  {
    hide: 0x8a5c36,
    patch: 0xc98a3c,
    flag: 0x7a3a18,
    tint: null,
    rock: 0x8d7f6c,
    leaf: [0xd8621c, 0xf0962a, 0xb23a1a],
  },
  {
    hide: 0x5e6b46,
    patch: 0x8fae5a,
    flag: 0x1f6b5a,
    tint: 0x5dff9a,
    rock: 0x66776f,
    leaf: [0x4e7f4a, 0x79a35a, 0x2f6a58],
  },
  { hide: 0x7c2a22, patch: 0x3b2a30, flag: 0xb3231b, tint: null, rock: 0x5f5058, leaf: [0x6b3a2c, 0x8a4a30] },
  {
    hide: 0x5b3a94,
    patch: 0xc9a2ff,
    flag: 0x5d2fa6,
    tint: 0xd07cff,
    rock: 0x837a9c,
    leaf: [0x6b4aa8, 0x8f5fd0, 0x4a7a5a],
  },
  { hide: 0x7d8ea0, patch: 0xe6f2ff, flag: 0x1f5c94, tint: null, rock: 0x92a3b8, leaf: [0xdcecff, 0xb9d5f0, 0xcfe2ee] },
];

// ——— Shared set pieces ———
// A ribbed hide tent. Poles cross above the smoke hole and the flap is tied back towards +Z.
function tent(y, r, h, id, chief = false) {
  const { hide, patch } = bands[id];
  const n = 8;
  const skin = (u, v) => {
    const a = 0.34 + u * (tau - 0.68);
    const scallop = 1 - 0.1 * Math.abs(Math.sin((u * n * Math.PI) / 1)) * (1 - v * 0.6);
    const q = (r * (1 - v) ** 0.82 + 0.16) * scallop;
    return [q * Math.sin(a), h * v - 0.05, q * Math.cos(a)];
  };
  y.sheet(skin, hide, surface.leather, {
    across: n,
    rise: 2,
    sub: [3, 3],
    both: true,
    tone: (u, v) => 0.72 + 0.4 * Math.abs(Math.sin(u * n * Math.PI)) + 0.1 * v,
  });
  y.drum(
    0x1c1216,
    0,
    0,
    [
      [0, r * 0.62],
      [h * 0.6, 0],
    ],
    { sides: 8, tile: plain },
  );
  for (const s of [-1, 1])
    y.sheet(
      (u, v) => {
        const p = skin(s > 0 ? 0 : 1, v);
        const fold = (1 - v) * (0.25 + 0.75 * u);
        return [p[0] + s * 0.55 * fold, p[1], p[2] + 0.42 * fold];
      },
      patch,
      surface.leather,
      { sub: [2, 4], both: true },
    );
  for (let k = 0; k < n; k++) {
    const a = 0.34 + (k / n) * (tau - 0.68);
    const x = Math.sin(a),
      z = Math.cos(a);
    y.strut(
      [r * 1.02 * x, -0.1, r * 1.02 * z],
      [-0.34 * x, h + 0.75 + 0.15 * (k % 3), -0.34 * z],
      0.1,
      0.1,
      oak,
      surface.bark,
    );
    y.strut(
      [r * 1.3 * x, -0.05, r * 1.3 * z],
      [r * 0.86 * x, h * 0.24, r * 0.86 * z],
      0.03,
      0.03,
      pale,
      plain,
    );
  }
  // Patches, painted bands and trophies.
  for (const [a, b, c] of [
    [0.2, 0.3, 0.1],
    [0.68, 0.45, 0.12],
    [0.86, 0.2, 0.09],
  ])
    y.sheet(
      (u, v) => {
        const p = skin(a + (u - 0.5) * c, b + (v - 0.5) * 0.26);
        return [p[0] * 1.04, p[1] + 0.02, p[2] * 1.04];
      },
      patch,
      surface.leather,
      { sub: [3, 2] },
    );
  if (chief) {
    skull(y, 0, h * 0.72, r * 0.42, 1.5, 0, true);
    for (const s of [-1, 1])
      tusk(y, s * r * 0.75, 0, r * 0.9, s * 0.5, 0.4, h * 0.85, id === 3 ? iron : bone);
    banner(y, 0, h + 0.4, 0.25, 0.9, 1.5, bands[id].flag);
  }
  if (id === 5)
    y.sheet(
      (u, v) => {
        const p = skin(u, 0.42 + 0.07 * Math.sin(u * 30) + v * 0.5);
        return [p[0] * 1.09, p[1] + 0.08, p[2] * 1.09];
      },
      snow,
      plain,
      { across: 4, sub: [5, 3], tone: (u, v) => 0.82 + 0.2 * v },
    );
}
function bonfire(y, id, big = 1) {
  const { tint, rock } = bands[id];
  for (let k = 0; k < 11; k++)
    y.rock(1.05 * Math.cos(k * 0.571), 0.08, 1.05 * Math.sin(k * 0.571), 0.52, 0.42, 0.46, k, rock, true);
  y.drum(
    0x2a1c20,
    0,
    0,
    [
      [0.01, 0.95],
      [0.07, 0.4],
      [0.08, 0],
    ],
    { sides: 10, tile: plain },
  );
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9;
    y.strut(
      [0.72 * Math.cos(a), 0.06, 0.72 * Math.sin(a)],
      [-0.1 * Math.cos(a), 1.15 + 0.1 * (k % 2), -0.1 * Math.sin(a)],
      0.17,
      0.17,
      0x4a2f24,
      surface.bark,
    );
  }
  for (let k = 0; k < 7; k++)
    y.part(
      'gem',
      tint ?? (k % 2 ? 0xff6a18 : 0xffb63e),
      0.4 * Math.cos(k * 0.9),
      0.16,
      0.4 * Math.sin(k * 0.9),
      0.32,
      0.24,
      0.32,
      0,
      k,
      0,
      glow,
    );
  y.fire(0, 0, 0, 1.25 * big, tint);
}
function seat(y, x, z, yaw) {
  y.at(x, 0, z, yaw, () =>
    y.sweep(
      [
        [-1, 0.26, 0, 0.27],
        [0.1, 0.25, 0.05, 0.25],
        [1, 0.27, 0, 0.24],
      ],
      0x6b4327,
      { sides: 8, tile: surface.bark, hint: [0, 1, 0] },
    ),
  );
}
// A run of sharpened stakes, lashed with rope.
function palisade(y, r, from, to, ground, id) {
  const n = Math.round(((to - from) * r) / 0.52);
  for (let k = 0; k <= n; k++) {
    const a = from + ((to - from) * k) / n,
      x = r * Math.sin(a),
      z = r * Math.cos(a),
      h = 1.55 + 0.45 * y.rand(),
      g = ground(x, z);
    const lean = 0.25 + 0.18 * y.rand();
    y.sweep(
      [
        [x, g - 0.3, z, 0.24],
        [x + lean * 0.6 * Math.sin(a), g + h * 0.75, z + lean * 0.6 * Math.cos(a), 0.21],
        [x + lean * Math.sin(a), g + h + 0.35, z + lean * Math.cos(a), 0.015],
      ],
      id === 3 ? 0x4b3640 : 0x7a5135,
      { sides: 6, tile: surface.bark },
    );
    if (k && k % 2) {
      const b = from + ((to - from) * (k - 1)) / n,
        X = r * Math.sin(b),
        Z = r * Math.cos(b);
      for (const q of [0.6, 1.25])
        y.strut(
          [X * 0.985, ground(X, Z) + q, Z * 0.985],
          [x * 0.985, g + q, z * 0.985],
          0.12,
          0.09,
          pale,
          surface.leather,
        );
    }
    if (k % 9 === 4) skull(y, x * 0.975, g + h - 0.2, z * 0.975, 0.9, a + Math.PI, id > 2);
    if (id === 5 && k % 2)
      y.part(
        'ball',
        snow,
        x + lean * 0.8 * Math.sin(a),
        g + h * 0.86,
        z + lean * 0.8 * Math.cos(a),
        0.4,
        0.26,
        0.4,
        0,
        0,
        0,
        plain,
      );
  }
}
// Stacked, painted faces that grin down on whoever comes through the gate.
function totem(y, id) {
  const { flag, patch, tint } = bands[id];
  y.sweep(
    [
      [0, -0.3, 0, 0.42],
      [0, 1.4, 0, 0.38],
      [0.04, 2.9, 0, 0.36],
      [0, 4.2, 0, 0.3],
    ],
    0x7a5135,
    { sides: 8, tile: surface.bark },
  );
  for (const [k, h] of [
    [0, 0.55],
    [1, 1.85],
    [2, 3.1],
  ]) {
    const w = 1.02 - k * 0.09;
    y.box([flag, patch, flag][k], 0, h, 0.12, w, 0.95, 0.72, {
      tile: surface.wood,
      top: [w * 0.86, 0.6],
      cell: 3,
    });
    y.box(0x2a1a1e, 0, h + 0.18, 0.46, w * 0.6, 0.2, 0.08, { tile: plain });
    for (let j = 0; j < 4; j++)
      y.part('gem', bone, (j - 1.5) * w * 0.15, h + 0.31, 0.52, 0.11, 0.18, 0.06, 0, 0, 0, plain);
    for (const s of [-1, 1]) {
      y.part('gem', tint ?? 0xffb63e, s * w * 0.24, h + 0.64, 0.45, 0.24, 0.17, 0.12, 0, 0, s * 0.35, glow);
      y.strut(
        [s * w * 0.08, h + 0.72, 0.5],
        [s * w * 0.42, h + 0.86, 0.5],
        0.1,
        0.12,
        0x3b2a2a,
        surface.wood,
      );
      if (k === 1)
        y.box(patch, s * 0.88, h + 0.3, 0.1, 0.85, 0.36, 0.13, { tile: surface.wood, top: [0.7, 0.13] });
    }
    y.part('gem', brass, 0, h + 0.48, 0.52, 0.18, 0.26, 0.2, 0, 0, 0, plain);
  }
  for (const s of [-1, 1])
    y.sweep(
      [
        [s * 0.25, 4, 0, 0.15],
        [s * 0.85, 4.35, 0, 0.12],
        [s * 1.05, 5, 0.05, 0.07],
        [s * 0.8, 5.5, 0.1, 0.01],
      ],
      bone,
      { sides: 6, tile: plain },
    );
  if (id === 5) y.part('ball', snow, 0, 4.25, 0, 0.85, 0.35, 0.85, 0, 0, 0, plain);
}
function standard(y, id, tall = 5) {
  y.sweep(
    [
      [0, -0.3, 0, 0.09],
      [0.05, tall, 0, 0.06],
    ],
    oak,
    { sides: 6, tile: surface.wood },
  );
  y.strut([-0.75, tall - 0.35, 0], [0.8, tall - 0.3, 0], 0.09, 0.09, oak);
  banner(y, 0.02, tall - 0.45, 0.08, 1.35, 2.9, bands[id].flag);
  skull(y, 0.03, tall - 0.12, 0.05, 0.85, 0, true);
}
function loot(y) {
  crate(y, 0, 0, 0, 0.85, 0.3);
  crate(y, 0.95, 0, 0.25, 0.7, -0.2);
  crate(y, 0.3, 0.85, 0.1, 0.6, 0.9);
  barrel(y, -0.85, 0, 0.3, 1);
  barrel(y, -0.5, 0, 1.1, 0.9, true);
  sack(y, 0.5, 0, 0.95, 0.75);
  sack(y, 1.25, 0, 0.95, 0.65, 0xb38a5c);
  for (let k = 0; k < 16; k++)
    y.part(
      'gem',
      0xffcf52,
      0.2 + 0.6 * (y.rand() - 0.5),
      0.05,
      1.35 + 0.5 * (y.rand() - 0.5),
      0.13,
      0.05,
      0.13,
      0,
      k,
      0,
      surface.gold,
    );
}
// Hides stretched on a frame, or fish and herbs hung to dry.
function rack(y, id) {
  for (const s of [-1, 1]) {
    y.strut([s * 1.05, -0.1, 0.35], [s * 0.95, 2.05, 0], 0.11, 0.11, oak, surface.bark);
    y.strut([s * 1.05, -0.1, -0.35], [s * 0.95, 2.05, 0], 0.11, 0.11, oak, surface.bark);
  }
  y.strut([-1.25, 1.95, 0], [1.25, 1.95, 0], 0.11, 0.11, oak, surface.bark);
  for (const [x, w, c] of [
    [-0.5, 0.85, bands[id].hide],
    [0.5, 0.75, 0xb98a5a],
  ])
    y.sheet(
      (u, v) => {
        const t = 1 - v,
          l = 2 * u - 1;
        return [
          x + l * w * 0.5 * (0.78 + 0.3 * Math.sin(t * 5 + 1)),
          1.92 - t * 1.45 + 0.22 * t * Math.abs(l),
          0.05 + 0.08 * Math.sin(u * 5),
        ];
      },
      c,
      surface.fur,
      { sub: [5, 5], both: true },
    );
}
function cage(y) {
  y.box(0x6b4327, 0, 0, 0, 1.7, 0.16, 1.5, { tile: surface.wood });
  y.box(0x6b4327, 0, 1.5, 0, 1.75, 0.16, 1.55, { tile: surface.wood });
  for (let k = 0; k < 5; k++)
    for (const s of [-1, 1])
      y.strut(
        [(k / 4 - 0.5) * 1.55, 0.1, s * 0.68],
        [(k / 4 - 0.5) * 1.55, 1.55, s * 0.68],
        0.07,
        0.07,
        iron,
        plain,
      );
  for (const s of [-1, 1])
    for (const z of [-0.35, 0, 0.35])
      y.strut([s * 0.78, 0.1, z], [s * 0.78, 1.55, z], 0.07, 0.07, iron, plain);
  bones(y, 0, 0, 3);
}
function cauldron(y) {
  for (let k = 0; k < 3; k++)
    y.strut(
      [1.1 * Math.cos(k * 2.09), -0.1, 1.1 * Math.sin(k * 2.09)],
      [0, 2.4, 0],
      0.09,
      0.09,
      oak,
      surface.bark,
    );
  y.sweep(
    [
      [0, 2.35, 0, 0.02],
      [0, 1.2, 0, 0.02],
    ],
    iron,
    { tile: plain },
  );
  y.drum(
    iron,
    0,
    0,
    [
      [0.42, 0.1],
      [0.55, 0.52],
      [0.9, 0.64],
      [1.12, 0.52],
      [1.2, 0.6],
      [1.21, 0.5],
    ],
    { sides: 10, tile: plain, tone: () => 1.35 },
  );
  y.drum(
    0x7dff5a,
    0,
    0,
    [
      [1.12, 0.5],
      [1.13, 0],
    ],
    { sides: 10, across: 1, tile: glow, tone: (u) => 0.55 + 0.25 * Math.sin(u * 20) },
  );
  for (let k = 0; k < 5; k++)
    y.part(
      'ball',
      0xb4ff7a,
      0.3 * Math.cos(k * 1.3),
      1.16,
      0.3 * Math.sin(k * 1.3),
      0.14 + 0.06 * (k % 2),
      0.14,
      0.14,
      0,
      0,
      0,
      glow,
    );
  y.light(0, 1.6, 0, 0x7dff5a);
}
function lookoutPost(y, id) {
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      y.strut([a * 1.15, -0.4, b * 1.15], [a * 0.85, 5.4, b * 0.85], 0.2, 0.2, oak, surface.bark);
  y.box(0x9b6a3d, 0, 3.2, 0, 2.5, 0.18, 2.5, { tile: surface.wood, cell: 1 });
  for (let k = 0; k < 4; k++)
    y.at(0, 0, 0, (k * Math.PI) / 2, () => {
      y.strut([-1.05, 0.5, 1.12], [1, 2.9, 0.98], 0.11, 0.11, pale);
      if (k !== 2) y.box(0x7a5135, 0, 3.35, 1.05, 2.1, 0.75, 0.1, { tile: surface.wood, cell: 0.8 });
    });
  for (const s of [-1, 1])
    y.sheet(
      (u, v) => [(u - 0.5) * 2.9, 5.2 + 1.1 * v ** 1.3, s * 1.6 * (1 - v)],
      bands[id].hide,
      surface.leather,
      { across: 2, sub: [2, 3], both: true },
    );
  for (let k = 0; k < 7; k++)
    y.strut(
      [-0.4, 0.4 + k * 0.42, 1.35 - k * 0.03],
      [0.4, 0.4 + k * 0.42, 1.35 - k * 0.03],
      0.08,
      0.08,
      pale,
    );
  for (const s of [-1, 1]) y.strut([s * 0.36, 0, 1.4], [s * 0.36, 3.5, 1.15], 0.08, 0.08, oak);
  pennant(y, 0, 7.3, 0, 1.4, bands[id].flag);
  y.strut([0, 6.2, 0], [0, 7.35, 0], 0.07, 0.07, oak);
}

// ——— Camps ———
export function camp(y, id, ground, toward) {
  y.at(0, 0, 0, toward, () => {
    // Local +Z now looks at the town road, where the gate stands open.
    const g = (x, z) =>
      ground(x * Math.cos(toward) + z * Math.sin(toward), -x * Math.sin(toward) + z * Math.cos(toward));
    // Gaps in the fence keep a way through on every side.
    for (const [a, b] of [
      [0.36, 1.25],
      [1.6, 2.5],
      [2.78, 3.5],
      [3.78, 4.68],
      [5.03, tau - 0.36],
    ])
      palisade(y, 15.4, a, b, g, id);
    const spot = (r, a, yaw, fn, scale) =>
      y.at(
        r * Math.sin(a),
        g(r * Math.sin(a), r * Math.cos(a)) - 0.03,
        r * Math.cos(a),
        a + Math.PI + (yaw || 0),
        fn,
        scale,
      );
    spot(11.8, Math.PI, 0, () => tent(y, 2.9, 4.9, id, true));
    spot(12, 2.05, 0.1, () => tent(y, 2.05, 3.4, id));
    spot(12, -2.05, -0.1, () => tent(y, 2.05, 3.4, id));
    spot(12.2, 1.15, 0, () => tent(y, 1.9, 3.1, id));
    for (const s of [-1, 1]) {
      spot(15.2, s * 0.3, Math.PI, () => totem(y, id));
      spot(8.7, Math.PI + s * 0.36, 0, () => standard(y, id));
      spot(6, s * 0.95, Math.PI, () => brazier(y, 0, 0, 0, 1, bands[id].tint ?? undefined));
    }
    y.at(3.4, 0, 2.6, 0, () => bonfire(y, id));
    seat(y, 3.4, 4.9, 0.1);
    seat(y, 5.7, 2.3, 1.5);
    seat(y, 1.9, 0.6, 2.6);
    spot(8.6, Math.PI - 0.85, 0.3, () => loot(y));
    spot(12.4, -1.2, 0, () => [lookoutPost, rack, cauldron, lookoutPost, cauldron, rack][id](y, id));
    spot(13, -0.72, 0.2, () => rack(y, id));
    if (id < 2) spot(13, 0.72, 0.4, () => cage(y));
    if (id === 0 || id === 3) spot(12.6, -2.75, 1, () => cart(y, 0, 0, 0, 0, { load: 'goods' }));
    if (id === 4)
      for (let k = 0; k < 6; k++)
        floater(
          y,
          6.8 * Math.cos(k * 1.05),
          3.4 + Math.sin(k * 2),
          6.8 * Math.sin(k * 1.05),
          0.9,
          k % 2 ? 0xb04cff : 0xff7ce8,
        );
    if (id === 3)
      for (let k = 0; k < 7; k++) spot(16.3, 0.7 + k * 0.72, Math.PI, () => tusk(y, 0, -0.2, 0, 0, 1.2, 3.4));
    if (id === 5) for (let k = 0; k < 6; k++) spot(16, 0.8 + k * 0.85, 0, () => iceSpike(y, 2.2 + (k % 3)));
    bones(y, -3, 3.4, 5);
  });
}
function iceSpike(y, tall, n = 4) {
  for (let k = 0; k < n; k++) {
    const a = k * 2.4,
      h = tall * (k ? 0.35 + 0.3 * ((k * 7) % 3) * 0.5 : 1);
    y.at(
      k ? 0.32 * tall * Math.cos(a) * 0.6 : 0,
      -0.2,
      k ? 0.32 * tall * Math.sin(a) * 0.6 : 0,
      a,
      () => {
        const facets = [0.55, 0.9, 1.12, 0.74, 0.62, 1];
        y.drum(
          0x9ed3f7,
          0,
          0,
          [
            [0, h * 0.13],
            [h * 0.5, h * 0.12],
            [h, 0.01],
          ],
          {
            sides: 6,
            across: 6,
            flat: true,
            tile: plain,
            tone: (u, v) => facets[Math.min(5, Math.floor(u * 5.999))] * (0.75 + 0.45 * v),
          },
        );
      },
      1,
      k ? 0.28 : 0.04,
    );
  }
}

// ——— Dens ———
function cave(y, id, r = 3) {
  const { rock, leaf } = bands[id];
  y.sheet(
    (u, v) => {
      const a = (u - 0.5) * Math.PI;
      return [r * 0.86 * Math.sin(a), Math.max(0, r * 1.05 * Math.cos(a)) * v, -0.7];
    },
    0x120c14,
    plain,
    { sub: [10, 1] },
  );
  for (let k = 0; k < 9; k++) {
    const a = ((k + 0.5) / 9 - 0.5) * Math.PI * 1.02,
      s = 2.3 + 0.7 * y.rand();
    y.rock(
      r * 1.22 * Math.sin(a),
      r * 1.2 * Math.cos(a) + 0.15,
      0.1 + 0.4 * y.rand(),
      s,
      s * 0.85,
      s * 1.2,
      k * 1.3,
      rock,
    );
  }
  // The hill behind the mouth.
  for (let k = 0; k < 13; k++) {
    const a = ((k % 7) / 6 - 0.5) * 2.7,
      deep = k < 7 ? 2.3 : 4.6,
      s = 4 - (k < 7 ? 0 : 0.8) + y.rand();
    y.rock(
      r * 1.35 * Math.sin(a),
      r * (k < 7 ? 0.85 : 0.5) * Math.cos(a),
      -deep,
      s,
      s * 0.95,
      s,
      k * 2.1,
      rock,
    );
  }
  y.leaves(
    (u, v) => {
      const a = (u - 0.5) * 2.6;
      return [r * 1.5 * Math.sin(a), r * 1.78 * Math.cos(a) + 0.35 - v * 0.5, 0.5 - v * 2.4];
    },
    190,
    { size: 0.42, tints: leaf, spread: 1.8 },
  );
  if (id === 5)
    for (let k = 0; k < 6; k++) {
      const a = (k / 5 - 0.5) * 2.4;
      y.part(
        'ball',
        snow,
        r * 1.35 * Math.sin(a),
        r * 1.62 * Math.cos(a) + 0.3,
        -0.6,
        2.6,
        0.8,
        3,
        0,
        0,
        -a * 0.6,
        plain,
      );
    }
  // Stone teeth hang from the lintel.
  for (let k = 0; k < 6; k++) {
    const a = (k / 5 - 0.5) * 1.7;
    y.part(
      'finial',
      rock,
      r * 0.88 * Math.sin(a),
      r * 0.95 * Math.cos(a) - 0.35,
      0.2,
      0.55,
      0.9 + 0.5 * (k % 2),
      0.5,
      Math.PI,
      k,
      0,
      surface.rock,
    );
  }
}
function web(y, r, yaw = 0) {
  // Rays and sagging rings of silk strung between two stones.
  y.at(0, 0, 0, yaw, () => {
    const n = 9;
    for (let k = 0; k < n; k++) {
      const a = (k * tau) / n;
      y.sweep(
        [
          [0, 0, 0, 0.014],
          [r * 1.25 * Math.cos(a), r * Math.sin(a), 0.1 * Math.sin(k), 0.012],
        ],
        0xe9eef5,
        { tile: plain },
      );
      for (let j = 1; j < 5; j++) {
        const b = a + tau / n,
          q = (r * j) / 5,
          m = (a + b) / 2;
        y.sweep(
          [
            [q * 1.25 * Math.cos(a), q * Math.sin(a), 0, 0.01],
            [q * 1.08 * Math.cos(m), q * 0.88 * Math.sin(m) - 0.03, 0.04, 0.01],
            [q * 1.25 * Math.cos(b), q * Math.sin(b), 0, 0.01],
          ],
          0xd8e2ee,
          { tile: plain },
        );
      }
    }
  });
}
function deadTree(y, tall, color = 0x5b4840) {
  y.sweep(
    [
      [0, -0.3, 0, 0.55],
      [0.15, tall * 0.25, 0, 0.36],
      [-0.2, tall * 0.55, 0.15, 0.26],
      [0.25, tall * 0.82, 0, 0.14],
      [0.1, tall, 0.1, 0.02],
    ],
    color,
    { sides: 7, tile: surface.bark },
  );
  for (let k = 0; k < 6; k++) {
    const a = k * 2.2,
      h = tall * (0.35 + k * 0.09),
      l = tall * (0.42 - k * 0.04);
    y.sweep(
      [
        [0, h, 0, 0.17],
        [l * 0.5 * Math.cos(a), h + l * 0.25, l * 0.5 * Math.sin(a), 0.1],
        [l * 0.8 * Math.cos(a + 0.3), h + l * 0.62, l * 0.8 * Math.sin(a + 0.3), 0.055],
        [l * Math.cos(a), h + l * 0.95, l * Math.sin(a), 0.008],
      ],
      color,
      { sides: 5, tile: surface.bark },
    );
  }
  for (let k = 0; k < 5; k++)
    y.sweep(
      [
        [0.3 * Math.cos(k * 1.26), 0.5, 0.3 * Math.sin(k * 1.26), 0.24],
        [1.1 * Math.cos(k * 1.26), 0.02, 1.1 * Math.sin(k * 1.26), 0.1],
        [1.7 * Math.cos(k * 1.4), -0.2, 1.7 * Math.sin(k * 1.4), 0.03],
      ],
      color,
      { sides: 5, tile: surface.bark },
    );
}
function nest(y, r, eggs, color) {
  for (let k = 0; k < 26; k++) {
    const a = k * 0.47 + y.rand() * 0.2,
      h = 0.1 + 0.4 * y.rand();
    y.sweep(
      [
        [r * Math.cos(a), h, r * Math.sin(a), 0.07],
        [r * 1.12 * Math.cos(a + 0.35), h + 0.12, r * 1.12 * Math.sin(a + 0.35), 0.05],
        [r * Math.cos(a + 0.8), h + 0.05, r * Math.sin(a + 0.8), 0.02],
      ],
      k % 3 ? 0x6b5238 : 0x8d7044,
      { sides: 5, tile: surface.bark, hint: [0, 1, 0] },
    );
  }
  for (let k = 0; k < eggs; k++) {
    const a = k * 2.4,
      q = k ? r * 0.45 : 0;
    y.at(
      q * Math.cos(a),
      0.1,
      q * Math.sin(a),
      a,
      () =>
        y.drum(
          color,
          0,
          0,
          [
            [0, 0.14],
            [0.2, 0.3],
            [0.45, 0.27],
            [0.68, 0.13],
            [0.74, 0],
          ],
          { sides: 9, tile: plain, tone: (u, v) => 0.75 + 0.3 * v + 0.12 * Math.sin(u * 40) },
        ),
      r * 0.75,
      0.15,
    );
  }
}
export function den(y, id, ground, toward) {
  y.at(0, 0, 0, toward, () => {
    const g = (x, z) =>
      ground(x * Math.cos(toward) + z * Math.sin(toward), -x * Math.sin(toward) + z * Math.cos(toward));
    const spot = (r, a, fn, scale = 1) =>
      y.at(r * Math.sin(a), g(r * Math.sin(a), r * Math.cos(a)), r * Math.cos(a), a + Math.PI, fn, scale);
    const { rock, leaf } = bands[id];
    spot(11.2, Math.PI, () => cave(y, id, 3.1));
    // Boulders ring the hollow, leaving the way in open.
    for (let k = 0; k < 15; k++) {
      const a = 0.7 + (k / 14) * (tau - 1.4);
      if (Math.abs(a - Math.PI) < 0.45) continue;
      spot(13.4 + 1.2 * y.rand(), a, () => {
        const s = 1.6 + 1.5 * y.rand();
        y.rock(0, 0.2, 0, s, s * 0.9, s, k, rock);
        y.rock(s * 0.6, 0.1, 0.4, s * 0.5, s * 0.45, s * 0.55, k * 2, rock, true);
        if (k % 2)
          y.leaves((u, v) => [(u - 0.5) * s * 0.9, s * 0.45 + 0.1, (v - 0.5) * s * 0.8], 24, {
            size: 0.3,
            tints: leaf,
            spread: 1.7,
          });
      });
    }
    bones(y, 2.6, 2.4, 9);
    bones(y, -3.4, -1.8, 9);
    skull(y, 3.4, 0, 3, 1.3, -0.6, true);
    spot(8.6, 2.3, () => {
      for (let k = 0; k < 4; k++)
        for (const s of [-1, 1])
          rib(y, s * 0.35, -1.2 + k * 0.75, (s * Math.PI) / 2, 1.5 - 0.15 * k, 0.9, bone, 0.09);
    });
    if (id === 0) {
      for (const [a, t] of [
        [1.1, 6.5],
        [-1.25, 7.4],
        [2.2, 6],
      ])
        spot(12, a, () => deadTree(y, t));
      spot(10.4, Math.PI, () => y.at(0, 2, 0.8, 0, () => web(y, 2.1)));
      spot(12, 1.55, () => y.at(0, 2.2, 0, 0.3, () => web(y, 2.1)));
      spot(12, -1.7, () => y.at(0, 2.4, 0, -0.2, () => web(y, 2.4)));
      for (let k = 0; k < 9; k++)
        spot(
          9 + (k % 3),
          1.5 + k * 0.42,
          () => {
            y.drum(
              0xe4e6e4,
              0,
              0,
              [
                [0, 0.2],
                [0.35, 0.48],
                [0.8, 0.4],
                [1.1, 0.06],
              ],
              { sides: 8, tile: surface.hair },
            );
          },
          0.7 + (k % 3) * 0.28,
        );
      for (let k = 0; k < 4; k++)
        spot(7.6, 1.9 + k * 0.8, () => {
          for (let j = 0; j < 5; j++)
            y.part(
              'ball',
              0xd7f0a8,
              0.3 * Math.cos(j * 1.3),
              0.16 + 0.12 * (j % 2),
              0.3 * Math.sin(j * 1.3),
              0.34,
              0.38,
              0.34,
              0,
              0,
              0,
              plain,
            );
        });
    } else if (id === 1) {
      spot(9.5, -1.4, () =>
        y.at(0, 0, 0, 0.5, () =>
          y.sweep(
            [
              [-3, 0.6, 0, 0.75],
              [0, 0.55, 0.2, 0.7],
              [3, 0.5, 0, 0.6],
            ],
            0x6b4327,
            { sides: 10, tile: surface.bark, hint: [0, 1, 0] },
          ),
        ),
      );
      for (const [a, t] of [
        [1.2, 5.5],
        [-2.2, 6],
      ])
        spot(12.4, a, () => deadTree(y, t, 0x6b4a34));
      for (let k = 0; k < 4; k++)
        spot(6 + k, 1.9 + k, () =>
          y.leaves((u, v) => [(u - 0.5) * 2.6, 0.06, (v - 0.5) * 2.2], 46, {
            size: 0.32,
            tints: leaf,
            spread: 2,
          }),
        );
    } else if (id === 2) {
      for (const a of [1.2, -1.3, 2.4, -2.3]) spot(8.4, a, () => nest(y, 1.05, 4, 0xb7c78a));
      spot(11, 1.7, () =>
        y.at(
          0,
          0.1,
          0,
          0.7,
          () => {
            y.sheet(
              (u, v) => {
                const a = (v - 0.5) * 2.6,
                  w = 0.75 * Math.sin(Math.PI * (0.06 + u * 0.88)) ** 0.6;
                return [(u - 0.5) * 4, 0.75 - 0.75 * Math.cos(a) + 0.35 * (2 * u - 1) ** 4, w * Math.sin(a)];
              },
              0x5d4a38,
              surface.wood,
              { across: 3, rise: 2, sub: [3, 3], both: true },
            );
          },
          1,
          0.25,
          0.2,
        ),
      );
      for (let k = 0; k < 22; k++)
        spot(10 + 3 * y.rand(), 0.8 + 4.6 * y.rand(), () => {
          for (let j = 0; j < 3; j++)
            y.sweep(
              [
                [j * 0.12, -0.1, 0, 0.03],
                [j * 0.16, 0.9, 0.05 * j, 0.022],
                [j * 0.24, 1.7 - j * 0.2, 0.1, 0.004],
              ],
              0x6f9a4a,
              { tile: plain },
            );
          y.drum(
            0x6b4326,
            0,
            0,
            [
              [1.2, 0.05],
              [1.6, 0.05],
            ],
            { sides: 6, tile: plain },
          );
        });
    } else if (id === 3) {
      for (let k = 0; k < 14; k++)
        spot(9.5 + 3 * y.rand(), 0.8 + k * 0.33, () => {
          for (let j = 0; j < 4; j++) {
            const h = 1 + 2.6 * y.rand();
            y.drum(
              0x4e4450,
              0.45 * Math.cos(j * 1.6),
              0.45 * Math.sin(j * 1.6),
              [
                [-0.2, 0.34],
                [h, 0.31],
                [h + 0.02, 0],
              ],
              { sides: 6, across: 6, flat: true, tile: surface.rock },
            );
          }
        });
      for (let k = 0; k < 7; k++) cinderCrack(y, 0.9 * k + 0.3, 2.4, 7.5 + (k % 3));
      for (const a of [1.4, -1.4])
        spot(8, a, () => {
          y.rock(0, 0.2, 0, 1.5, 0.9, 1.4, 1, rock);
          y.fire(0, 0.45, 0, 0.8);
        });
    } else if (id === 4) {
      for (let k = 0; k < 12; k++)
        spot(8.6 + 3.4 * y.rand(), 0.8 + k * 0.4, () => {
          const c = [0xb04cff, 0xff7ce8, 0x63b8ff][k % 3],
            h = 1.1 + 2 * y.rand();
          crystal(y, 0, -0.1, 0, h, c, 0.12, k);
          crystal(y, 0.35, -0.1, 0.1, h * 0.55, c, -0.5, k);
          crystal(y, -0.3, -0.1, 0.2, h * 0.45, c, 0.6, k);
          y.rock(0, 0.05, 0, 1.2, 0.6, 1.1, k, rock, true);
          if (k % 4 === 0) y.light(0, h * 0.6, 0, c);
        });
    } else {
      for (let k = 0; k < 9; k++) spot(12 + y.rand(), 0.75 + k * 0.6, () => iceSpike(y, 2 + 2.4 * y.rand()));
      icicles(
        y,
        (t) => {
          const a = (t - 0.5) * 2.2;
          return [3.1 * Math.sin(a), 3.2 * Math.cos(a), -10.9];
        },
        9,
        1.3,
      );
    }
  });
}
// A jagged seam of molten light running outwards across the ground.
function cinderCrack(y, a, from, to, color = 0xff5a14) {
  const path = [];
  for (let k = 0; k <= 7; k++) {
    const r = from + ((to - from) * k) / 7,
      b = a + 0.12 * Math.sin(k * 2.7 + a);
    path.push([r * Math.sin(b), 0.03, r * Math.cos(b), 0.13 * Math.sin(((k + 0.6) / 8) * Math.PI) + 0.012]);
  }
  y.sweep(path, color, { tile: glow, squash: 0.16, hint: [0, 1, 0] });
  y.sweep(
    path.map((p) => [p[0], 0.0, p[2], p[3] * 2.2]),
    0x241a20,
    { tile: plain, squash: 0.12, hint: [0, 1, 0] },
  );
}

// ——— Lairs ———
function column(y, tall, color, broken = false, leaf = mossy) {
  y.box(color, 0, -0.3, 0, 1.6, 0.75, 1.6, { tile: surface.rock });
  y.drum(
    color,
    0,
    0,
    [
      [0.45, 0.68],
      [0.65, 0.58],
      [tall * 0.5, 0.55],
      [tall, 0.5],
    ],
    { sides: 10, across: 5, tile: surface.wall },
  );
  if (broken) {
    y.rock(0, tall, 0, 1.05, 0.55, 1.05, tall, color, true);
    y.rock(1.2, 0.15, 0.6, 0.9, 0.6, 0.7, 1, color, true);
  } else {
    y.drum(
      color,
      0,
      0,
      [
        [tall - 0.05, 0.52],
        [tall + 0.25, 0.85],
        [tall + 0.45, 0.85],
        [tall + 0.46, 0],
      ],
      { sides: 10, across: 5, tile: surface.rock },
    );
    y.box(color, 0, tall + 0.42, 0, 1.75, 0.35, 1.75, { tile: surface.rock });
  }
  // A creeper winds up the shaft and leaves most of the stone bare.
  const wind = (u, v) => {
    const a = tall + v * 4.4 + (u - 0.5) * 0.9;
    return [0.6 * Math.sin(a), tall * (0.1 + v * 0.9), 0.6 * Math.cos(a)];
  };
  y.leaves(wind, 34, { size: 0.2, tints: leaf });
}
function ruinedArch(y, color = stone, leaf = mossy, whole = 0.72, span = 2.3) {
  for (const s of [-1, 1]) {
    const h = s < 0 || whole > 0.95 ? 3.3 : 2.6 + whole;
    y.at(s * span, 0, 0, 0, () => {
      y.box(color, 0, -0.3, 0, 1.45, 0.8, 1.45, { tile: surface.rock });
      y.box(color, 0, 0.4, 0, 1.05, h - 0.4, 1.1, { tile: surface.wall, cell: 1.3 });
      y.box(color, 0, h - 0.05, 0, 1.4, 0.32, 1.4, { tile: surface.rock });
    });
  }
  const n = 11;
  // Wedges widen outwards so that every joint closes, whatever the span.
  const wedge = (r) => (r * Math.PI * 1.03) / n;
  for (let k = 0; k < n * whole; k++) {
    const a = -Math.PI / 2 + ((k + 0.5) / n) * Math.PI;
    y.at(
      span * Math.sin(a),
      3.4 + span * Math.cos(a),
      0,
      0,
      () =>
        y.box(color, 0, -0.42, 0, wedge(span - 0.42), 0.95, 1, {
          tile: surface.rock,
          cell: 2,
          top: [wedge(span + 0.53), 1.05],
        }),
      1,
      0,
      -a,
    );
  }
  // The underside of the vault.
  const last = Math.ceil(n * whole) / n;
  y.sheet(
    (u, v) => {
      const a = -Math.PI / 2 + v * last * Math.PI,
        r = span - 0.41;
      return [r * Math.sin(a), 3.4 + r * Math.cos(a), u - 0.5];
    },
    color,
    surface.rock,
    { rise: 5, sub: [1, 2], both: true },
  );
  if (whole < 0.95) {
    y.rock(span * 0.6, 0.2, 1.4, 1.1, 0.75, 0.8, 1, color, true);
    y.rock(span * 1.1, 0.1, -1.3, 0.8, 0.6, 0.9, 2, color, true);
  }
  y.leaves(
    (u, v) => {
      const a = -1.5 + u * 1.5;
      return [
        (span + 0.55 - v * 0.3) * Math.sin(a),
        3.4 + (span + 0.52) * Math.cos(a) - v * 0.5,
        (v - 0.5) * 1.1,
      ];
    },
    64,
    { size: 0.27, tints: leaf, spread: 1.9 },
  );
  ivy(y, -span, 0, 0.6, 1.1, 3.4, 0, leaf);
}
function throne(y, color, trim) {
  y.box(color, 0, -0.2, 0, 4.6, 0.55, 3.8, { tile: surface.rock, cell: 1.5 });
  y.box(color, 0, 0.35, -0.3, 3.4, 0.4, 2.7, { tile: surface.rock, cell: 1.4 });
  y.box(color, 0, 0.75, -0.2, 1.9, 0.7, 1.5, { tile: surface.wall, cell: 1.1 });
  y.box(color, 0, 0.75, -1.05, 2.1, 3.6, 0.55, { tile: surface.wall, cell: 1.2, top: [1.5, 0.4] });
  for (const s of [-1, 1]) {
    y.box(color, s * 1.02, 0.75, -0.2, 0.42, 1.15, 1.6, { tile: surface.rock });
    y.part('ball', trim, s * 1.02, 2, 0.5, 0.42, 0.42, 0.42, 0, 0, 0, surface.gold);
    y.sweep(
      [
        [s * 0.8, 3.9, -1.05, 0.2],
        [s * 1.35, 4.7, -1.1, 0.15],
        [s * 1.3, 5.5, -1, 0.08],
        [s * 0.95, 6.1, -0.9, 0.01],
      ],
      trim,
      { sides: 6, tile: surface.gold },
    );
  }
  y.part('gem', trim, 0, 4.4, -0.95, 0.75, 1.1, 0.4, 0, 0, 0, surface.gold);
}
// Rings of light and carved runes laid flat on the ground.
function circle(y, r, color) {
  for (const [q, w] of [
    [r, 0.06],
    [r * 0.86, 0.035],
    [r * 0.42, 0.04],
  ])
    hoop(y, 0.035, q, w, color, glow);
  for (let k = 0; k < 3; k++) {
    const p = [];
    for (let j = 0; j <= 3; j++) {
      const a = (j * tau) / 3 + (k * tau) / 9;
      p.push([r * 0.86 * Math.cos(a), 0.035, r * 0.86 * Math.sin(a), 0.03]);
    }
    y.sweep(p, color, { tile: glow, hint: [0, 1, 0] });
  }
  for (let k = 0; k < 12; k++)
    y.at(
      r * 0.93 * Math.cos((k * tau) / 12),
      0.035,
      r * 0.93 * Math.sin((k * tau) / 12),
      (-k * tau) / 12,
      () => {
        y.sweep(
          [
            [0, 0, -0.22, 0.02],
            [0, 0, 0.22, 0.02],
          ],
          color,
          { tile: glow, hint: [0, 1, 0] },
        );
        y.sweep(
          [
            [0, 0, k % 2 ? 0.2 : -0.2, 0.02],
            [0.2, 0, 0, 0.02],
          ],
          color,
          { tile: glow, hint: [0, 1, 0] },
        );
      },
    );
}
export function lair(y, id, ground, toward) {
  y.at(0, 0, 0, toward, () => {
    const g = (x, z) =>
      ground(x * Math.cos(toward) + z * Math.sin(toward), -x * Math.sin(toward) + z * Math.cos(toward));
    const spot = (r, a, fn, scale = 1) =>
      y.at(r * Math.sin(a), g(r * Math.sin(a), r * Math.cos(a)), r * Math.cos(a), a + Math.PI, fn, scale);
    if (id === 5) return roost(y, spot);
    const { rock, leaf } = bands[id];
    const light = [0x8dff7a, 0xffa53c, 0x4fffc9, 0xff5a14, 0xc070ff][id];
    const wall = [0x9b9590, 0x9a8a78, 0x6f8580, 0x6a565e, 0xa99bc0][id];
    circle(y, 6.2, light);
    spot(11.6, Math.PI, () => throne(y, wall, id === 3 ? iron : brass));
    for (let k = 0; k < 8; k++) {
      const a = 0.62 + (k / 7) * (tau - 1.24);
      if (Math.abs(a - Math.PI) < 0.3) continue;
      spot(11, a, () => column(y, [4.6, 2.1, 4.9, 3.2][k % 4], wall, k % 4 === 1 || k % 4 === 3, leaf));
    }
    spot(13.2, 0, () => ruinedArch(y, wall, leaf, 1, 2.7));
    spot(14.6, 1.6, () => ruinedArch(y, wall, leaf, 0.6));
    spot(14.6, -1.75, () => ruinedArch(y, wall, leaf, 0.72));
    for (const s of [-1, 1])
      spot(8, Math.PI + s * 0.5, () =>
        brazier(y, 0, 0, 0, 1.25, id === 3 || id === 1 || id === 0 ? undefined : light),
      );
    for (let k = 0; k < 10; k++)
      spot(12.5 + 2 * y.rand(), 0.4 + k * 0.58, () =>
        y.rock(0, 0.1, 0, 0.9 + y.rand(), 0.7, 0.8, k, rock, true),
      );
    if (id === 0 || id === 1) {
      for (const s of [-1, 1])
        spot(9.6, Math.PI + s * 0.34, () => {
          for (const q of [-1, 1]) rib(y, q * 0.8, 0, -q * 1.57, 3.8, 2.2, bone, 0.26);
        });
      bones(y, 2.5, -4, 10);
      skull(y, -3, 0, -5.2, 2.3, 0.4, true);
    }
    if (id === 2)
      for (let k = 0; k < 8; k++)
        spot(9.4, 0.9 + k * 0.62, () => {
          for (let j = 0; j < 3; j++)
            y.sweep(
              [
                [j * 0.3, -0.3, 0, 0.16],
                [j * 0.4 - 0.3, 0.9, 0.3, 0.11],
                [j * 0.2, 1.9, 0.9, 0.07],
                [j * 0.5 - 0.4, 2.5, 0.6, 0.01],
              ],
              0x3f6a44,
              { sides: 6, tile: plain },
            );
        });
    if (id === 3) for (let k = 0; k < 9; k++) cinderCrack(y, k * 0.7, 6.4, 11.5);
    if (id === 4)
      for (let k = 0; k < 9; k++)
        floater(
          y,
          7.4 * Math.cos(k * 0.7),
          3 + 1.4 * Math.sin(k * 2.1),
          7.4 * Math.sin(k * 0.7),
          1 + 0.4 * (k % 3),
          [0xb04cff, 0xff7ce8, 0x63b8ff][k % 3],
        );
    y.light(0, 0.8, 0, light);
  });
}
// The Winterwyrm sleeps on a hoard among the ribs of something that was larger still.
function roost(y, spot) {
  for (let k = 0; k < 6; k++)
    for (const s of [-1, 1])
      y.at(s * 7.6, -0.2, -8 + k * 2.7, (-s * Math.PI) / 2, () =>
        rib(y, 0, 0, 0, 7.4 - 0.5 * Math.abs(k - 2), 5.2, 0xdfe3e0, 0.52),
      );
  const spine = [];
  for (let k = 0; k <= 9; k++) spine.push([0.5 * Math.sin(k), 0.1, -13.5 + k * 0.62, 0.5 - 0.03 * k]);
  y.sweep(spine, 0xdfe3e0, { sides: 7, tile: plain, hint: [0, 1, 0] });
  spot(12.6, Math.PI, () => skull(y, 0, 0, 0, 6.2, 0, true));
  // Coins and captured arms heap up along the edge of the hollow.
  for (const [a, r, s] of [
    [2.35, 9.6, 1.4],
    [-2.35, 9.6, 1.6],
    [1.75, 11.4, 1.1],
    [-1.7, 11.2, 1],
  ])
    spot(
      r,
      a,
      () => {
        y.sheet(
          (u, v) => {
            const q = v * 1.9,
              b = u * tau;
            return [
              q * Math.sin(b),
              0.85 * Math.cos(v * 1.5) ** 2 + 0.06 * Math.sin(u * 40 + v * 18),
              q * Math.cos(b),
            ];
          },
          0xffc545,
          surface.gold,
          {
            across: 4,
            rise: 2,
            sub: [6, 4],
            flip: true,
            tone: (u, v) => 0.85 + 0.3 * Math.sin(u * 60) * Math.sin(v * 30),
          },
        );
        for (let k = 0; k < 34; k++) {
          const b = y.rand() * tau,
            q = y.rand() * 2.1;
          y.part(
            'gem',
            k % 7 ? 0xffd566 : [0xe83f4f, 0x4fb8ff, 0x7dff9a][k % 3],
            q * Math.cos(b),
            0.85 * Math.cos((q / 1.9) * 1.5) ** 2 + 0.06,
            q * Math.sin(b),
            0.2,
            0.1,
            0.2,
            y.rand(),
            k,
            y.rand(),
            k % 7 ? surface.gold : glow,
          );
        }
        y.strut([0.5, 0.3, 0.2], [0.9, 1.9, 0.1], 0.13, 0.04, 0xd5dbe6, surface.armor);
        y.strut([0.62, 1.4, 0.18], [1.05, 1.5, 0.12], 0.08, 0.08, brass, surface.gold);
        y.at(
          -0.7,
          0.45,
          0.7,
          0.5,
          () =>
            y.drum(
              0x2f62b8,
              0,
              0,
              [
                [0, 0.62],
                [0.08, 0.5],
                [0.16, 0.16],
                [0.2, 0],
              ],
              { sides: 12, tile: surface.fabric },
            ),
          1,
          0.7,
        );
      },
      s,
    );
  spot(8.4, 2.85, () => nest(y, 1.7, 5, 0x9fd4f2));
  for (let k = 0; k < 13; k++) {
    const a = 0.55 + (k / 12) * (tau - 1.1);
    spot(14 + 1.6 * y.rand(), a, () => iceSpike(y, 3.4 + 4.4 * y.rand(), 5));
  }
  for (const [a, h, b] of [
    [0.42, 5, false],
    [-0.42, 3, true],
    [1.25, 2.4, true],
    [-1.2, 5.2, false],
  ])
    spot(12.4, a, () => column(y, h, 0x9fb0c4, b, [0xdcecff, 0xb9d5f0]));
  for (const s of [-1, 1]) spot(9.8, s * 0.5, () => brazier(y, 0, 0, 0, 1.4, 0x6fd8ff));
  for (let k = 0; k < 7; k++)
    y.part('ball', snow, 10.5 * Math.cos(k * 0.9), 0, 10.5 * Math.sin(k * 0.9), 4, 0.6, 3, 0, k, 0, plain);
}

// ——— Dungeon gates, facing +X towards the town road ———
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
  y.at(0, 0, 0, 0, () => {
    const g = ground;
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
        y.sweep(
          [
            [s * 5.4, 0.5, back + 1.3, 0.2],
            [s * 5.4, 0.06, 1.2, 0.24],
            [s * 4.6, 0.04, 4.5, 0.26],
            [s * 4.9, 0.03, 8, 0.05],
          ],
          0xff5a14,
          { tile: glow, squash: 0.35, hint: [0, 1, 0] },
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
        snow,
        plain,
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

// ——— Beside the road ———
function brokenWall(y, color, leaf) {
  const steps = [2.4, 1.9, 2.2, 1.2, 0.7];
  steps.forEach((h, k) =>
    y.box(color, (k - 2) * 1.15, -0.3, 0.06 * Math.sin(k * 3), 1.17, h + 0.3, 0.75, {
      tile: surface.wall,
      cell: 1.15,
      top: [1.17, 0.66],
    }),
  );
  y.rock(3, 0.1, 0.7, 0.9, 0.6, 0.8, 1, color, true);
  y.rock(2, 0.1, 1.1, 0.6, 0.45, 0.6, 2, color, true);
  ivy(y, -1.4, 0, 0.4, 2, 2.3, 0, leaf);
  y.leaves((u, v) => [(u - 0.5) * 5.6, 2.35 - Math.max(0, u - 0.45) * 2.7, (v - 0.5) * 0.7], 70, {
    size: 0.24,
    tints: leaf,
    spread: 2,
  });
}
function fallenColumn(y, color, leaf) {
  y.at(0, 0, 0, 0, () => column(y, 1.7, color, true, leaf));
  for (let k = 0; k < 3; k++)
    y.at(
      1.7 + k * 1.35,
      0.5,
      0.3 - k * 0.1,
      0,
      () =>
        y.drum(
          color,
          0,
          0,
          [
            [-0.55, 0],
            [-0.54, 0.54],
            [0.55, 0.53],
            [0.56, 0],
          ],
          { sides: 10, across: 5, tile: surface.wall },
        ),
      1,
      0.05,
      Math.PI / 2 + 0.06 * k,
    );
  y.leaves((u, v) => [1 + u * 4, 1.06, (v - 0.5) * 0.8], 40, { size: 0.24, tints: leaf, spread: 2 });
}
// A weathered guardian who still holds up a lamp.
function wayshrine(y, color, leaf, tint) {
  y.box(color, 0, -0.3, 0, 1.7, 0.8, 1.5, { tile: surface.rock });
  y.drum(
    color,
    0,
    0,
    [
      [0.45, 0.55],
      [1.2, 0.42],
      [2, 0.46],
      [2.35, 0.24],
      [2.45, 0.2],
      [2.75, 0.32],
      [3, 0.24],
      [3.15, 0],
    ],
    { sides: 9, across: 3, tile: surface.rock },
  );
  y.part('ball', 0x2a2028, 0, 2.7, 0.2, 0.36, 0.42, 0.26, 0, 0, 0, plain);
  for (const s of [-1, 1])
    y.sweep(
      [
        [s * 0.42, 2.05, 0, 0.17],
        [s * 0.5, 1.6, 0.35, 0.13],
        [s * 0.1, 1.55, 0.62, 0.11],
      ],
      color,
      { sides: 6, tile: surface.rock },
    );
  lantern(y, 0, 1.72, 0.7, 0.62, tint);
  y.leaves((u, v) => [(u - 0.5) * 1.8, 0.52, (v - 0.5) * 1.6], 40, { size: 0.22, tints: leaf, spread: 2 });
}
const roadside = [signpost, wayshrine, brokenWall, cart, menhir, ruinedArch, fallenColumn, post];
// One arm of a zone's crossroads. `dir` 0–3 runs north, east, south, west from the town.
export function wayside(y, zone, dir, ground, lamp) {
  const { leaf } = bands[zone.id];
  const wall = [0x9b9590, 0x9a8a78, 0x6f8580, 0x6a565e, 0xa99bc0, 0x9fb0c4][zone.id];
  const north = dir % 2 === 0,
    sign = dir === 0 || dir === 3 ? -1 : 1;
  const blocked = [
    siteOf(zone.id, 'camp'),
    siteOf(zone.id, 'den'),
    siteOf(zone.id, 'lair'),
    siteOf(zone.id, 'portal'),
  ].filter(Boolean);
  for (let k = 0; k < 6; k++) {
    const along = sign * (dir === 1 && k === 0 ? 38 : 27 + k * 10.5);
    const side = (k + dir) % 2 ? 1 : -1;
    const off = side * (4.7 + 0.5 * (k % 3));
    const curve = north ? 2.1 * Math.sin((zone.z + along) * 0.07) : 2.25 * Math.sin((zone.x + along) * 0.1);
    const x = north ? curve + off : along,
      z = north ? along : curve + off;
    // Nothing may stand before a dungeon avenue, on either side of the road.
    const room = (s) => s.r + (s.kind === 'portal' ? 9 : 4);
    if (blocked.some((s) => Math.hypot(zone.x + x - s.x, zone.z + z - s.z) < room(s))) continue;
    // Face the travellers on the road.
    const yaw = north ? (side > 0 ? -Math.PI / 2 : Math.PI / 2) : side > 0 ? Math.PI : 0;
    const kind = k === 0 ? 0 : k === 3 ? 7 : 1 + ((k * 2 + dir * 3 + zone.id) % 6);
    const h = Math.min(
      ground(x, z),
      ground(x + 0.8, z),
      ground(x - 0.8, z),
      ground(x, z + 0.8),
      ground(x, z - 0.8),
    );
    y.at(x, h, z, yaw, () => {
      const draw = roadside[kind];
      if (draw === signpost) signpost(y);
      else if (draw === cart) {
        cart(y, 0, 0.05, 0, 1.2, { broken: true, load: zone.id % 2 ? 'goods' : null });
        crate(y, 1.6, 0, 0.8, 0.65, 0.5);
        barrel(y, 1.9, 0, -0.4, 0.85, true);
      } else if (draw === menhir) {
        menhir(y, 0, 0, 3.1, 0, lamp.light, wall, leaf);
        menhir(y, 1.7, -0.6, 2, 0.5, null, wall, leaf);
        menhir(y, -1.5, -0.7, 1.5, -0.5, null, wall, leaf);
      } else if (draw === post) post(y, 0, 0, { tint: lamp.tint, light: lamp.light, yaw: Math.PI / 2 });
      else if (draw === ruinedArch) y.at(0, 0, -1.4, 0.2, () => ruinedArch(y, wall, leaf, 0.65));
      else draw(y, wall, leaf, lamp.tint);
    });
  }
}
// Which way each site opens: back towards the middle of its own zone.
export const facing = (s) => Math.atan2(zones[s.zone].x - s.x, zones[s.zone].z - s.z);
