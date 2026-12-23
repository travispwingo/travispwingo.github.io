// The small graveyard outside each town, around the shrine where the fallen wake. plots.js says where they
// lie and what stops a walker. The way in is on +Z, and the shrine itself is a thing of its own (relics.js).
import * as T from './lib/three.module.min.js';
import { surface } from './paint.js';
import { ink, plain, glow, snowy } from './masonry.js';
import { hoop } from './joinery.js';
import { lantern, ivy } from './fittings.js';
import { bench, skull } from './furniture.js';
import { broken } from './rubble.js';
import { crystal } from './shards.js';
import { headstones, railings } from './plots.js';

const tau = Math.PI * 2;
const { sin, cos, abs, sqrt, hypot, atan2, PI } = Math;
const { brass } = ink;
// Stone of the walls and of the headstones, iron, flowers, soil, and what has grown over it all.
const manners = [
  { wall: 0x9b9590, stone: 0xb3aca6, iron: 0x3a3f4c, bloom: [
    0xffffff, 0x7fa6ff, 0xffd24a,
  ], soil: 0x7a5c3c, moss: [0x55702f, 0x6e8b3a, 0x3f5b2a] },
  { wall: 0x9a8a78, stone: 0xb8a48e, iron: 0x4a3a34, bloom: [
    0xff9a3a, 0xffd24a, 0xe04a2a,
  ], soil: 0x80573a, moss: [0x8a7a34, 0xa8632c, 0x6b6a30] },
  { wall: 0x6f8580, stone: 0x93a59c, iron: 0x35463f, bloom: [
    0xd6fff4, 0xa8e08a, 0xffffff,
  ], soil: 0x584a38, moss: [0x3c6a3e, 0x79a35a, 0x2f6a58] },
  { wall: 0x6a565e, stone: 0x8d7a80, iron: 0x2c2529, bloom: [
    0xff475c, 0xb3231b, 0xffa04a,
  ], soil: 0x4c3634, moss: [0x6b3a2c, 0x46282a, 0x7a5a34] },
  { wall: 0xa99bc0, stone: 0xbfb3d2, iron: 0x51446e, bloom: [
    0xe59cff, 0xffffff, 0x9fb4ff,
  ], soil: 0x5c4a62, moss: [0x6b4aa8, 0x4a7a5a, 0x8f5fd0] },
  { wall: 0x8f9bab, stone: 0xa9b6c6, iron: 0x3a4658, bloom: [
    0x9fe2ff, 0xffffff, 0x6fa0ff,
  ], soil: 0x6a5a50, moss: null },
];
// Half the width of a headstone at each height, as a part of its widest.
const outlines = {
  round: (v) => (v < 0.66 ? 1 - 0.06 * v : 0.96 * sqrt(Math.max(0, 1 - ((v - 0.66) / 0.34) ** 2))),
  pointed: (v) => (v < 0.6 ? 1 : 1 - ((v - 0.6) / 0.4) ** 1.7),
  shouldered: (v) => (v < 0.68 ? 1 : v < 0.7 ? 0.62 : 0.62 * sqrt(Math.max(0, 1 - ((v - 0.7) / 0.3) ** 2))),
  needle: (v) => (v < 0.86 ? 1 - 0.42 * v : 0.64 * (1 - (v - 0.86) / 0.14)),
};
function tablet(y, shape, w, h, d, color) {
  const half = (v) => (w / 2) * outlines[shape](v),
    // Damp and moss darken the foot, and weather bleaches the crown.
    worn = (u, v) => 0.62 + 0.5 * Math.min(1, v * 1.6),
    // One block of the painted wall, or a headstone would be a wall of its own.
    crop = [0.08, 0.1, 0.36, 0.44],
    grid = { sub: [2, 12], tone: worn, crop };
  for (const s of [-1, 1])
    y.sheet((u, v) => [s * (u - 0.5) * 2 * half(v), h * v, (s * d) / 2], color, surface.rock, grid);
  for (const s of [-1, 1])
    y.sheet(
      (u, v) => [s * half(v), h * v, -s * (u - 0.5) * d], color, surface.rock,
      { sub: [1, 12], tone: (u, v) => 1.12 * worn(u, v), crop }
    );
}
// A stone over a grave: a sunken field with a few lines that nobody can read any more.
function headstone(y, m, [kind, w, h], id, n) {
  const d = kind === 'needle' ? w * 0.8 : 0.2;
  y.box(
    m.wall, 0, -0.25, 0, w + 0.26, 0.4, d + 0.24, { tile: surface.rock, cell: 1, top: [w + 0.12, d + 0.14] }
  );
  tablet(y, kind, w, h, d, m.stone);
  if (kind !== 'needle') {
    y.at(0, h * 0.2, d / 2 - 0.045, 0, () => tablet(y, kind, w * 0.76, h * 0.68, 0.11, m.wall));
    for (let k = 0; k < 3; k++) y.box(
      0x4a4550, 0.03 * sin(n + k * 2), h * (0.36 + 0.1 * k), d / 2 + 0.012, w * (
        0.5 - 0.09 * ((k + n) % 3)
      ), 0.035, 0.012,
      { tile: plain }
    );
    y.part(
      'gem', n % 2 ? brass : 0x4a4550, 0, h * 0.74, d / 2 + 0.02, 0.13, 0.17, 0.04, 0, 0, 0,
      n % 2 ? surface.gold : plain
    );
  } else y.at(0, h * 0.55, 0, 0, () => hoop(y, 0, w * 0.44, 0.045, brass, surface.gold));
  if (id === 5) {
    // Snow lies on the shoulders and hangs over a little in front.
    const lap = (v) => 0.6 + 0.4 * v,
      half = (v) => (w / 2) * outlines[kind](Math.min(0.995, lap(v)));
    y.sheet(
      (u, v) => {
        const s = u < 0.5 ? -1 : 1,
          t = abs(2 * u - 1);
        return [
          s * half(1 - t) * 1.04,
          h * lap(1 - t) + (0.09 + 0.02 * cos(t * 9)) * (1 - t ** 3) - 0.09 * (2 * v - 1) ** 2,
          (v - 0.5) * (d + 0.15),
        ];
      },
      0xffffff, snowy, { sub: [16, 4], flip: true, both: true }
    );
  }
  else if (id === 4 && n % 3 === 0) crystal(y, w * 0.62, 0, 0.12, 0.62, 0xb48cff, 0.24, n);
}
// The earth over it: fresh, or sunken and grown over, or under snow.
function mound(y, m, id, fresh, n) {
  const long = 1.05;
  y.sheet(
    (u, v) => {
      const a = u * tau,
        lump = 1 + 0.07 * sin(a * 3 + n) + 0.05 * sin(a * 7 + n * 2);
      v = 0.004 + 0.996 * v;
      return [
        0.62 * v * lump * sin(a), -0.05 + (fresh ? 0.42 : 0.24) * cos((v * PI) / 2) ** 0.8,
        1.25 + long * v * lump * cos(a),
      ];
    },
    fresh ? m.soil : id === 5 ? 0xffffff : m.soil, id === 5 && !fresh ? snowy : surface.dirt,
    { across: 4, sub: [5, 4], flip: true, tone: (u, v) => 1.06 - 0.32 * v }
  );
  if (!fresh && m.moss) y.leaves(
    (u, v) => {
      const a = u * tau;
      return [0.56 * v * sin(a), 0.2 * (1 - v * v), 1.25 + v * cos(a)];
    },
    34, { size: 0.21, tints: m.moss, spread: 1.9 }
  );
}
const candle = (y, x, h, z, tall, flame) => {
  y.drum(0xefe6d2, x, z, [[h, 0.05], [h + tall, 0.04], [h + tall + 0.005, 0]], { sides: 7, tile: plain });
  y.part('gem', flame, x, h + tall + 0.085, z, 0.065, 0.17, 0.065, 0, 0, 0, glow);
};
function posy(y, x, h, z, tints, n) {
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4 + n,
      r = 0.05 + 0.028 * k,
      [px, ph, pz] = [x + r * sin(a), h + 0.2 - 0.012 * k, z + r * cos(a)];
    y.sweep([[x, h, z, 0.012], [px, ph, pz, 0.009]], 0x4f7a3a, { tile: plain });
    for (let q = 0; q < 5; q++) y.part(
      'gem', tints[k % tints.length], px + 0.04 * cos(q * 1.257), ph + 0.01, pz + 0.04 * sin(q * 1.257),
      0.062, 0.03, 0.062, 0, 0, 0, plain
    );
    y.part('gem', 0xffd24a, px, ph + 0.03, pz, 0.036, 0.036, 0.036, 0, 0, 0, plain);
  }
}
// A flat stone set into the ground, and stones that fell off a wall.
const lay = new T.Matrix4();
const strew = (y, grade, k, color, w, h) =>
  y.pour(broken(grade, k), color, lay.makeScale(w, h, w * 0.8), surface.rock, y.fittings);
// One length of the fence from a to b, both on the ground: a low wall and iron spears, or stakes in the mire.
function length(y, m, id, [ax, ay, az], [bx, by, bz], n, whole) {
  const run = hypot(bx - ax, bz - az),
    fall = by - ay;
  y.at(ax, ay, az, atan2(bx - ax, bz - az) - PI / 2, () => {
    const at = (x) => (fall * x) / run;
    if (id === 2) {
      for (let k = 0; k < 7; k++) {
        const x = 0.2 + ((run - 0.4) * k) / 6,
          h = 1.02 + 0.2 * sin(n * 3 + k * 1.9);
        if (whole || k % 3) y.box(
          [0x7e7d68, 0x98896a, 0x6d6a52][(k + n) % 3], x, at(x) - 0.2, 0.02 * sin(k * 5), 0.25, h, 0.07,
          { tile: surface.wood, cell: 1, top: [0.1, 0.05], slant: [0, 0] }
        );
      }
      for (const h of [0.34, 0.74]) y.strut(
        [0, h, -0.08], [run, fall + h, -0.08], 0.1, 0.07, 0x6a5a44, surface.wood
      );
      return;
    }
    y.sheet(
      (u, v) => [u * run, at(u * run) - 0.3 + v * 0.68, 0.17 - 0.03 * v], m.wall, surface.wall, { across: 2 }
    );
    y.sheet(
      (u, v) => [(1 - u) * run, at((1 - u) * run) - 0.3 + v * 0.68, -0.17 + 0.03 * v], m.wall, surface.wall,
      { across: 2 }
    );
    y.sheet(
      (u, v) => [u * run, at(u * run) + 0.38 + 0.02 * sin(v * PI), 0.2 - 0.4 * v], m.stone, surface.rock,
      { across: 2 }
    );
    for (const s of [-1, 1]) y.sheet(
      (u, v) => [
        s < 0 ? (1 - u) * run : u * run, at(s < 0 ? (1 - u) * run : u * run) + 0.28 + 0.1 * v, s * 0.2,
      ],
      m.stone, surface.rock, { across: 2 }
    );
    if (id === 5) y.part(
      'drift', 0xffffff, run / 2, fall / 2 + 0.36, 0, run * 0.92, 0.2, 0.42, 0, 0, atan2(fall, run), snowy
    );
    for (const h of [0.62, 1.12]) y.strut([0, h, 0], [run, fall + h, 0], 0.055, 0.045, m.iron, surface.armor);
    for (let k = 0; k < 8; k++) {
      // Here and there a spear has rusted through.
      if (!whole && (k * 5 + n) % 7 < 3) continue;
      const x = (run * (k + 0.5)) / 8,
        lean = whole ? 0 : 0.09 * sin(k * 7 + n);
      y.strut([x, at(x) + 0.38, 0], [x + lean, at(x) + 1.3, 0], 0.04, 0.04, m.iron, surface.armor);
      y.part(
        'gem', id === 4 ? brass : m.iron, x + lean, at(x) + 1.38, 0, 0.1, 0.24, 0.06, 0, 0, 0,
        id === 4 ? surface.gold : surface.armor
      );
    }
  });
}
function pier(y, m, id, tall, wide) {
  if (id === 2) {
    y.sweep(
      [[0, -0.4, 0, wide * 0.36], [0.03, tall * 0.6, 0.02, wide * 0.3], [0, tall + 0.1, 0, wide * 0.27]],
      0x5a5546, { sides: 7, tile: surface.bark }
    );
    hoop(y, tall * 0.55, wide * 0.34, 0.035, 0xb09a6a, surface.hair);
    if (tall > 1.5) skull(y, 0, tall + 0.18, 0, 0.8);
    return;
  }
  y.box(
    m.wall, 0, -0.4, 0, wide, tall + 0.4, wide, { tile: surface.wall, cell: 1, top: [wide * 0.9, wide * 0.9] }
  );
  y.box(m.stone, 0, tall, 0, wide + 0.18, 0.15, wide + 0.18, { tile: surface.rock, cell: 1 });
  y.box(
    m.stone, 0, tall + 0.15, 0, wide * 0.9, 0.2, wide * 0.9,
    { tile: surface.rock, cell: 1, top: [0.06, 0.06] }
  );
  if (id === 5) y.part('drift', 0xffffff, 0, tall + 0.14, 0, wide * 1.3, 0.34, wide * 1.3, 0, 0, 0, snowy);
  else if (tall > 1.5) y.part('ball', brass, 0, tall + 0.42, 0, 0.2, 0.2, 0.2, 0, 0, 0, surface.gold);
}
// Two piers, an arch of iron between them, and the lamp that is never put out.
function gateway(y, m, id, half) {
  for (const s of [-1, 1]) y.at(s * half, 0, 0, 0, () => pier(y, m, id, 2.15, 0.62));
  const bow = (r, lift, girth) => {
    const path = [];
    for (let k = 0; k <= 12; k++) {
      const a = (k / 12 - 0.5) * PI;
      path.push([half * r * sin(a), 2.18 + lift * cos(a), 0, girth]);
    }
    y.sweep(
      path, id === 2 ? 0x5a5546 : m.iron,
      { tile: id === 2 ? surface.bark : surface.armor, sides: id === 2 ? 6 : 4 }
    );
  };
  bow(1, 1.05, id === 2 ? 0.085 : 0.05);
  if (id !== 2) {
    bow(0.8, 0.78, 0.035);
    for (let k = 1; k < 8; k++) {
      const a = (k / 8 - 0.5) * PI;
      y.strut(
        [half * 0.8 * sin(a), 2.18 + 0.78 * cos(a), 0], [
          half * sin(a), 2.18 + 1.05 * cos(a), 0,
        ], 0.03, 0.03, m.iron, surface.armor
      );
    }
    y.part('gem', brass, 0, 3.42, 0, 0.16, 0.4, 0.1, 0, 0, 0, surface.gold);
    // One leaf of the gate still hangs, and stands open.
    y.at(-half + 0.34, 0, 0.05, -1.15, () => {
      for (const h of [0.3, 1.45]) y.strut([0, h, 0], [1.05, h - 0.05, 0], 0.05, 0.05, m.iron, surface.armor);
      for (let k = 0; k < 6; k++) {
        const x = 0.03 + k * 0.2;
        y.strut([x, 0.1, 0], [x, 1.62 + 0.22 * sin((k / 5) * PI), 0], 0.036, 0.036, m.iron, surface.armor);
        y.part('gem', m.iron, x, 1.7 + 0.22 * sin((k / 5) * PI), 0, 0.09, 0.2, 0.05, 0, 0, 0, surface.armor);
      }
    });
  }
  lantern(y, 0, id === 2 ? 3.12 : 2.9, 0, 0.8, 0x9ff2ff, 0x73eafa);
}
// The tomb of whoever founded the place: a chest of stone, and his sword on the lid.
function tomb(y, m, id) {
  y.box(m.wall, 0, -0.3, 0, 1.5, 0.46, 2.6, { tile: surface.rock, cell: 1 });
  y.box(m.stone, 0, 0.16, 0, 1.12, 0.62, 2.2, { tile: surface.wall, cell: 1.1 });
  y.box(m.stone, 0, 0.78, 0, 1.36, 0.13, 2.44, { tile: surface.rock, cell: 1.2, top: [1.36, 2.44] });
  y.box(m.stone, 0, 0.91, 0, 1.3, 0.16, 2.36, { tile: surface.rock, cell: 1.2, top: [0.9, 1.9] });
  for (const s of [-1, 1]) for (const z of [-0.7, 0, 0.7]) y.box(
    m.wall, s * 0.57, 0.24, z, 0.04, 0.44, 0.44, { tile: surface.rock, cell: 1 }
  );
  y.box(0xcfd8e4, 0, 1.08, 0.18, 0.13, 0.045, 1.25, { tile: surface.armor });
  y.box(brass, 0, 1.08, -0.5, 0.5, 0.07, 0.1, { tile: surface.gold });
  y.strut([0, 1.12, -0.55], [0, 1.12, -0.85], 0.07, 0.07, 0x5d3a28, surface.leather);
  if (id === 5) y.part('drift', 0xffffff, 0.12, 0.98, 0.62, 1.1, 0.26, 1.15, 0, 0, 0, snowy);
  else for (let k = 0; k < 3; k++) candle(
    y, -0.42 + 0.08 * k, 1.05, 0.92 - 0.16 * k, 0.1 + 0.07 * k, 0xffd27a
  );
}

export function graveyard(y, id, { half, gap }, ground) {
  y.lightly(() => {
    const m = manners[id],
      set = (x, z, yaw, fn, roll = 0, pitch = 0) => y.at(x, ground(x, z), z, yaw, fn, 1, pitch, roll);
    set(0, half, 0, () => gateway(y, m, id, gap));
    railings(half, gap).forEach(([ax, az, bx, bz, state], n) => {
      if (state !== 'gone') length(
        y, m, id, [ax, ground(ax, az), az], [bx, ground(bx, bz), bz], n, state === 'whole'
      );
      // The gate has piers of its own.
      if (az < half - 0.1 || abs(ax) > gap + 0.5) set(
        ax, az, 0, () => pier(y, m, id, id === 2 ? 1.25 : 1.3, 0.42)
      );
    });
    // Where the back wall came down, what is left of it lies in the grass. The people take the short way home
    // there.
    for (let k = 0; k < 9; k++) {
      const x = -half * 0.42 + 0.95 * sin(k * 2.3),
        z = -half + 0.75 * cos(k * 1.7);
      if (id !== 2) set(
        x, z, k, () => strew(y, k % 3 ? 'chip' : 'stone', k, m.wall, 0.52 - 0.12 * (k % 3), 0.36)
      );
    }
    headstones.forEach(([kind, x, z, yaw, w, h, fresh], n) => set(x, z, yaw, () => {
      y.at(
        0, 0, 0, 0, () => headstone(y, m, [kind, w, h], id, n), 1, -0.09 * abs(sin(n * 2.1)),
        0.075 * sin(n * 4.7)
      );
      mound(y, m, id, fresh, n);
      if (n % 3 === 1 || fresh) posy(y, 0.24, 0.12, 0.62, m.bloom, n);
      if (n % 4 === 0) candle(y, -0.36, 0.02, 0.5, 0.16, 0xffd27a);
      if (n % 3 === 2 && m.moss) ivy(y, -0.1, 0, 0.12, 0.6, h * 0.7, 0, m.moss);
    }));
    set(half - 1.5, -half + 2, 0.12, () => tomb(y, m, id));
    // The spade beside the last grave: somebody has not finished here.
    const [, x, z] = headstones.find((g) => g[6]);
    set(x + 0.95, z + 1.5, 0.6, () => {
      y.strut([0, 0.24, 0], [0, 1.24, 0], 0.045, 0.045, 0x8a6238, surface.wood);
      y.strut([-0.13, 1.25, 0], [0.13, 1.25, 0], 0.045, 0.045, 0x8a6238, surface.wood);
      y.box(0x8b93a3, 0, -0.08, 0, 0.13, 0.36, 0.03, { tile: surface.armor, top: [0.26, 0.05] });
    }, 0.13, -0.16);
    set(half - 1.15, 2.1, -PI / 2, () => bench(y, 0, 0));
    // Flagstones from the gate to the steps of the shrine.
    for (let k = 0; k < 11; k++) {
      const z = half - 0.4 - k * 0.68,
        off = 0.34 * sin(k * 2.6);
      set(off, z, k * 1.3, () => strew(y, 'stone', k, m.stone, 0.98 - 0.12 * (k % 3), 0.16));
    }
  });
}
