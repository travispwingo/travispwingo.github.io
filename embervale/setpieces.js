// What stands in more than one camp, den or ruin: tents, fires, stakes, totems, ice, columns and arches.
import { surface } from './paint.js';
import { ink, plain, glow, snowy } from './masonry.js';
import { tusk } from './joinery.js';
import { banner, ivy, pennant } from './fittings.js';
import { barrel, bones, crate, sack, skull } from './furniture.js';
import { turned } from './haunts.js';

const tau = Math.PI * 2;
const { oak, pale, iron, brass, stone, bone } = ink;

export const mossy = [0x55702f, 0x6e8b3a, 0x3f5b2a, 0x87a944];
// hide, trim, banner, camp light, foliage
export const bands = [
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
  {
    hide: 0x7d8ea0, patch: 0xe6f2ff, flag: 0x1f5c94, tint: null, rock: 0x92a3b8,
    leaf: [0xdcecff, 0xb9d5f0, 0xcfe2ee],
  },
];

// A ribbed hide tent. Poles cross above the smoke hole and the flap is tied back towards +Z.
export function tent(y, r, h, id, chief = false) {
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
      0xffffff,
      snowy,
      { across: 4, sub: [5, 3], tone: (u, v) => 0.82 + 0.2 * v },
    );
}
// Even in the snow the stones round a fire are bare.
export const bonfire = (y, id, big = 1) => y.sheltered(() => pyre(y, id, big));
function pyre(y, id, big) {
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
export function seat(y, x, z, yaw) {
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
export function palisade(y, r, from, to, ground, id) {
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
        'drift',
        0xffffff,
        x + lean * 0.8 * Math.sin(a),
        g + h * 0.86,
        z + lean * 0.8 * Math.cos(a),
        0.4,
        0.26,
        0.4,
        0,
        0,
        0,
        snowy,
      );
  }
}
// Stacked, painted faces that grin down on whoever comes through the gate.
export function totem(y, id) {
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
  if (id === 5) y.part('drift', 0xffffff, 0, 4.25, 0, 0.85, 0.35, 0.85, 0, 0, 0, snowy);
}
export function standard(y, id, tall = 5) {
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
export function loot(y) {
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
export function rack(y, id) {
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
export function cage(y) {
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
export function cauldron(y) {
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
export function lookoutPost(y, id) {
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

// A jagged seam of molten light running outwards across the ground.
// A glowing crack in the soil. g(x, z) is the height of the ground.
export function cinderCrack(y, a, from, to, g, color = 0xff5a14) {
  const path = [];
  for (let k = 0; k <= 7; k++) {
    const r = from + ((to - from) * k) / 7,
      b = a + 0.12 * Math.sin(k * 2.7 + a);
    path.push(
      [
        r * Math.sin(b), g(r * Math.sin(b), r * Math.cos(b)) + 0.03, r * Math.cos(b),
        0.13 * Math.sin(((k + 0.6) / 8) * Math.PI) + 0.012,
      ]
    );
  }
  y.sweep(path, color, { tile: glow, squash: 0.16, hint: [0, 1, 0] });
  y.sweep(
    path.map((p) => [p[0], p[1] - 0.03, p[2], p[3] * 2.2]),
    0x241a20,
    { tile: plain, squash: 0.12, hint: [0, 1, 0] },
  );
}

export function column(y, tall, color, broken = false, leaf = mossy) {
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
export function ruinedArch(y, color = stone, leaf = mossy, whole = 0.72, span = 2.3) {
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
// What the lens may not look through (masonry.js).
const massive = new Set(
  [
    'ledge', 'cave', 'boulder', 'slab', 'overhang', 'tower', 'trunk', 'tier', 'cagegate', 'geode', 'basalt',
    'throne',
  ]
);
// Draw every thing of a plan from haunts.js on the ground where it stands. `toward` turns +Z to the way in,
// and `rest(g)` adds whatever the plan does not list: g(x, z) is the height of the land in the turned frame.
// A thing that spreads over the ground gets the same as its last argument, seen from where it lies.
export function layOut(y, plan, ground, toward, draw, rest) {
  const g = (x, z) => ground(...turned(toward, x, z));
  y.at(0, 0, 0, toward, () => {
    for (const [kind, x, z, yaw = 0, detail] of plan) {
      const foot = g(x, z) - 0.03;
      const lie = (a, b) => {
        const [dx, dz] = turned(yaw, a, b);
        return g(x + dx, z + dz) - foot;
      };
      const put = () => draw[kind](y, detail, lie);
      y.at(x, foot, z, yaw, massive.has(kind) ? put : () => y.lightly(put));
    }
    rest?.(g);
  });
}
