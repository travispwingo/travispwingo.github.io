// The dark frame around a bright view: old gnarled trees hung with lanterns, and the stump of a ruined arch.
// Timber and stone are poured into the yard. Leaves are gathered apart, because they need their own material.
import * as T from './lib/three.module.min.js';
import { surface } from './paint.js';
import { ink, plain, glow, snowy } from './masonry.js';
import { lantern, bracket, ivy } from './fittings.js';
import { Canopy } from './canopy.js';
import { sprite } from './foliage.js';

const tau = Math.PI * 2;
const { iron, brass, stone } = ink;

const shade = new T.Color(0.09, 0.16, 0.24),
  sunny = new T.Color(1, 0.92, 0.68);
function clump(y, at, r, kind, count = 24) {
  y.canopy ??= new Canopy();
  y.canopy.shady = true;
  const rand = y.rand,
    middle = y.where(...at);
  const { cuts, tint = 0xffffff, light = 0 } = kind;
  const dir = new T.Vector3(),
    face = new T.Vector3(),
    right = new T.Vector3(),
    rise = new T.Vector3(),
    foot = new T.Vector3(),
    up = new T.Vector3(0, 1, 0);
  const tone = (v) =>
    shade
      .clone()
      .lerp(sunny, T.MathUtils.clamp(v, 0, 1))
      .multiply(new T.Color(tint));
  for (let i = 0; i < count; i++) {
    const h = 1 - (2 * (i + 0.5)) / count,
      a = i * 2.39996 + rand(),
      flat = Math.sqrt(1 - h * h);
    dir.set(Math.cos(a) * flat, h * 0.75, Math.sin(a) * flat);
    face
      .set(rand() - 0.5, rand() - 0.5, rand() - 0.5)
      .add(dir)
      .normalize();
    right.crossVectors(up, face).normalize();
    rise.crossVectors(face, right);
    const s = r * (0.95 + rand() * 0.6),
      roll = rand() * tau;
    const u = right.clone().multiplyScalar(Math.cos(roll)).addScaledVector(rise, Math.sin(roll));
    const v = rise.clone().multiplyScalar(Math.cos(roll)).addScaledVector(right, -Math.sin(roll));
    foot
      .copy(middle)
      .addScaledVector(dir, r * (0.45 + 0.5 * rand()))
      .addScaledVector(v, -s / 2);
    const lit = 0.38 + 0.5 * h + 0.2 * rand();
    y.canopy.card(
      foot,
      u.multiplyScalar(s),
      v.multiplyScalar(s),
      sprite[cuts[Math.floor(rand() * cuts.length)]],
      dir.clone().addScaledVector(up, 0.35).normalize(),
      [tone(lit - 0.12), tone(lit + 0.12)],
      [0.6, 1],
      light,
    );
  }
}
// Strands that hang from a bough or a ledge.
function curtain(y, at, w, length, kind) {
  y.canopy ??= new Canopy();
  const rand = y.rand,
    top = y.where(...at);
  const colour = new T.Color(kind.tint ?? 0xffffff);
  for (let i = 0; i < 3; i++) {
    const a = i * 1.05 + rand(),
      l = length * (0.7 + rand() * 0.5);
    const out = new T.Vector3(Math.sin(a), 0.3, Math.cos(a)).normalize();
    y.canopy.card(
      top.clone().setY(top.y - l),
      new T.Vector3(Math.cos(a) * w, 0, -Math.sin(a) * w),
      new T.Vector3(0, l, 0),
      sprite[kind.cut],
      out,
      [colour.clone().multiplyScalar(0.8), colour.clone().multiplyScalar(0.42)],
      [1.6, 0.1],
      kind.light ?? 0,
    );
  }
}

const autumn = [0xb23a1a, 0xd8621c, 0x7d2a1a];
const vines = [0x35602c, 0x4f7a2c, 0x274a26, 0x8a3a1e];
// What grows, hangs and glows in each zone.
// Violet leaves come out of this dye as if rimed with frost.
const hoar = new T.Color(1.5, 2.6, 1.45);
const wilds = [
  { bark: 0x5a4334, leaf: { cuts: ['rust', 'rust', 'oak'] }, vine: vines },
  { bark: 0x5c4132, leaf: { cuts: ['maple', 'maple', 'rust'], tint: 0xffd8c8 }, vine: autumn },
  {
    bark: 0x55594a,
    leaf: { cuts: ['oak'], tint: 0x9fd8c4 },
    hang: { cut: 'willow', tint: 0x9fd6b4 },
    vine: [0x3c6a3e, 0x79a35a, 0x2f6a58],
  },
  { bark: 0x4a3a3a, leaf: null, vine: [0x6b3a2c, 0x46282a], cinders: true },
  {
    bark: 0x4c3f66,
    leaf: { cuts: ['violet'], light: 0.12 },
    hang: { cut: 'willow', tint: 0xb06cf0, light: 0.1 },
    vine: [0x6b4aa8, 0x8f5fd0, 0x4a7a5a],
  },
  { bark: 0x5a5560, leaf: { cuts: ['violet'], tint: hoar }, vine: [
    0xdcecff, 0xb9d5f0, 0xcfe2ee,
  ], frost: true },
];

// Smooth a few guide points of [x, y, z, radius] into a flowing limb.
function flow(points, steps) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(p[0], p[1], p[2])));
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps,
      k = Math.min(points.length - 2, Math.floor(t * (points.length - 1))),
      f = t * (points.length - 1) - k;
    const p = curve.getPoint(t);
    return [p.x, p.y, p.z, points[k][3] + (points[k + 1][3] - points[k][3]) * f];
  });
}
// An ancient tree that leans towards +X and holds its lanterns out over the path.
export function gnarledTree(y, id, { glass, light, lamps = 2 } = {}) {
  const { bark, leaf, hang, vine, cinders, frost } = wilds[id];
  const rand = y.rand;
  const wood = (points, steps, sides) =>
    y.sweep(flow(points, steps), bark, { tile: surface.bark, sides, hint: [0, 0, 1] });
  wood(
    [
      [0, -0.3, 0, 1.02],
      [-0.16, 0.7, 0.05, 0.72],
      [-0.34, 1.9, 0.2, 0.6],
      [0.05, 3.1, 0.02, 0.56],
      [0.1, 4, -0.15, 0.54],
    ],
    10,
    12,
  );
  // Strands of wood wind around the trunk and spill into its roots.
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * tau + rand() * 0.4,
      out = 1.7 + rand() * 0.9;
    const around = (r, h, turn, girth, dx = 0) => [
      dx + r * Math.cos(a + turn),
      h,
      r * Math.sin(a + turn),
      girth,
    ];
    wood(
      [
        around(out, -0.22, -0.35, 0.07),
        around(out * 0.62, 0.12, -0.1, 0.2),
        around(0.74, 0.6, 0.1, 0.27, -0.1),
        around(0.5, 1.8, 0.6, 0.2, -0.33),
        around(0.42, 3.2, 1.3, 0.13, 0.04),
      ],
      9,
      6,
    );
  }
  // A hollow with a dark heart.
  y.part('ball', 0x120c12, -0.14, 1.75, 0.68, 0.46, 0.8, 0.36, 0.1, 0, 0.2, plain);
  const boughs = [
    // The long arm over the square, then a crown that spreads behind it.
    [
      [0.1, 3.8, -0.1, 0.42],
      [1.1, 4.9, 0.1, 0.33],
      [2.4, 5.1, 0.35, 0.25],
      [3.5, 5.6, 0.2, 0.17],
      [4.6, 5.5, 0.4, 0.06],
    ],
    [
      [2.2, 5.08, 0.3, 0.2],
      [3, 5.9, 0.9, 0.13],
      [3.7, 6.5, 0.8, 0.04],
    ],
    [
      [0.1, 3.8, -0.1, 0.4],
      [-0.6, 5, 0.3, 0.3],
      [-1.9, 5.7, 0.7, 0.2],
      [-3, 6.4, 0.5, 0.06],
    ],
    [
      [0.1, 3.8, -0.1, 0.4],
      [0.5, 5.4, -0.6, 0.3],
      [0.2, 6.8, -0.9, 0.18],
      [0.8, 8, -0.7, 0.05],
    ],
    [
      [0.1, 3.7, -0.1, 0.34],
      [0.6, 4.7, 1.1, 0.24],
      [0.4, 5.6, 2.3, 0.14],
      [1, 6.1, 3.2, 0.04],
    ],
    [
      [0.1, 3.7, -0.1, 0.34],
      [-0.1, 4.7, -1.3, 0.24],
      [0.6, 5.5, -2.5, 0.14],
      [0.4, 6.2, -3.4, 0.04],
    ],
  ];
  for (const b of boughs) {
    wood(b, 8, 7);
    // Crooked twigs leave each bough on alternate sides.
    for (let k = 1; k < b.length; k++) {
      const p = b[k],
        s = k % 2 ? 1 : -1,
        r = Math.min(0.09, p[3] * 0.5);
      wood(
        [
          [p[0], p[1], p[2], r],
          [p[0] + 0.35, p[1] + 0.35, p[2] + s * 0.45, r * 0.7],
          [p[0] + 0.5 + rand() * 0.5, p[1] + 0.95, p[2] + s * 0.7, 0.015],
        ],
        4,
        4,
      );
    }
    if (cinders) {
      const tip = b.at(-1);
      y.part('gem', 0xff5a1c, tip[0], tip[1], tip[2], 0.1, 0.24, 0.1, 0, 0, 0.4, glow);
    }
  }
  if (cinders)
    // Fire still runs up the split in the bark.
    y.sweep(
      flow(
        [
          [0.35, 0.5, 0.7, 0.02],
          [0.12, 1.2, 0.66, 0.07],
          [0.16, 2.2, 0.72, 0.06],
          [0.3, 3.2, 0.5, 0.015],
        ],
        9,
      ),
      0xff5a14,
      { tile: glow, squash: 0.5 },
    );
  if (leaf)
    for (const [x, h, z, r] of [
      [4.5, 5.9, 0.4, 1.05],
      [3.4, 6.6, 0.9, 1.25],
      [2.2, 6.2, -0.5, 1.2],
      [-2.9, 6.5, 0.6, 1.45],
      [-1.4, 6.9, -0.5, 1.4],
      [0.7, 8.1, -0.7, 1.7],
      [0.9, 6.7, 3, 1.35],
      [0.3, 6.6, -3.2, 1.45],
      [1.9, 7.4, 1.4, 1.35],
    ])
      clump(y, [x, h, z], r, leaf);
  if (hang)
    for (const [x, h, z] of [
      [4.3, 5.6, 0.4],
      [2.9, 5.6, 1],
      [-2.4, 6, 0.6],
      [0.7, 5.8, 2.7],
      [0.4, 5.8, -2.8],
      [1.7, 5.2, -0.2],
    ])
      curtain(y, [x, h, z], 1.5, 2.3, hang);
  if (frost)
    for (let k = 0; k < 14; k++) {
      const x = 0.9 + k * 0.26,
        l = 0.25 + rand() * 0.5;
      y.sweep(
        [
          [x, 4.95 + 0.12 * Math.sin(k), 0.2, 0.05],
          [x, 4.75 - l, 0.2, 0.004],
        ],
        0xc4e6ff,
        { sides: 5, tile: plain },
      );
    }
  ivy(y, 0.1, 0.1, 0.72, 1, 3.2, 0, vine);
  ivy(y, 0.5, 0.1, 0.35, 0.9, 2.6, Math.PI / 2, vine);
  // Lanterns hang on chains from the long arm.
  for (const [x, h, drop, size] of [
    [2.5, 4.95, 0.9, 1.25],
    [3.9, 5.45, 0.65, 0.95],
  ].slice(0, lamps)) {
    y.sweep(
      [
        [x, h, 0.32, 0.022],
        [x, h - drop, 0.32, 0.022],
      ],
      iron,
      { tile: plain },
    );
    lantern(y, x, h - drop, 0.32, size, glass, light);
  }
}

// The last standing pier of a great arch. Its broken curve reaches for +X, with a lantern under the haunch.
export function archStump(y, id, { glass, light, wall = stone } = {}) {
  const { vine, hang, frost } = wilds[id];
  const pale = 0xb7aca4;
  y.box(wall, 0, -0.3, 0, 2.1, 0.75, 2.1, { tile: surface.rock, cell: 1.1 });
  y.box(wall, 0, 0.45, 0, 1.75, 0.5, 1.75, { tile: surface.rock, cell: 0.9, top: [1.35, 1.35] });
  y.box(wall, 0, 0.9, 0, 1.2, 3.5, 1.2, { tile: surface.wall, cell: 1.2 });
  // Slim shafts stand at the corners, tied by a gilded band.
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      y.drum(
        pale,
        a * 0.6,
        b * 0.6,
        [
          [0.9, 0.2],
          [1.08, 0.14],
          [4.1, 0.13],
          [4.4, 0.24],
        ],
        { sides: 8, across: 2, tile: surface.rock },
      );
      y.drum(
        brass,
        a * 0.6,
        b * 0.6,
        [
          [2.6, 0.17],
          [2.76, 0.17],
        ],
        { sides: 8, tile: surface.gold },
      );
    }
  y.box(pale, 0, 4.4, 0, 1.7, 0.3, 1.7, { tile: surface.rock, cell: 0.9, top: [1.95, 1.95] });
  y.box(wall, 0, 4.7, 0, 1.95, 0.24, 1.95, { tile: surface.rock, cell: 1 });
  // Voussoirs climb towards a crown that fell long ago. The masonry above steps down as it follows them.
  const span = 3.9,
    n = 6;
  const centre = span + 0.2;
  for (let k = 0; k < n; k++) {
    const a = -Math.PI / 2 + ((k + 0.5) / 11) * Math.PI;
    const wide = (r) => (r * Math.PI * 1.02) / 11;
    y.at(
      centre + span * Math.sin(a),
      4.9 + span * 0.86 * Math.cos(a),
      0,
      0,
      () => {
        y.box(k % 2 ? pale : wall, 0, -0.42, 0, wide(span - 0.4), 0.95, 1.25, {
          tile: surface.rock,
          cell: 2,
          top: [wide(span + 0.55), 1.35],
        });
      },
      1,
      0,
      -a,
    );
  }
  for (const [x, h, w] of [
    [-0.45, 3.4, 1.05],
    [0.35, 3.7, 0.7],
  ])
    y.box(wall, x, 4.94, 0, w, h, 1, { tile: surface.wall, cell: 1.1, top: [w * 0.9, 0.86] });
  y.rock(-0.5, 8.4, 0, 1, 0.6, 0.9, 1, wall, true);
  y.rock(0.4, 8.7, 0, 0.7, 0.5, 0.8, 2, wall, true);
  for (const [x, z, s] of [
    [1.7, 0.9, 0.9],
    [1.35, -1.2, 0.7],
    [-1.4, 1.3, 1],
    [2.4, 0.1, 0.5],
  ])
    y.rock(x, 0.12, z, s, s * 0.62, s * 0.8, x * 3, wall, true);
  // Creepers fall from the haunch and climb the pier.
  const crown = (u, v) => {
    const a = -1.45 + u * 1.15;
    return [
      centre + (span + 0.6) * Math.sin(a),
      4.95 + (span + 0.6) * 0.86 * Math.cos(a) - v * 0.3,
      (v - 0.5) * 1.5,
    ];
  };
  y.leaves(crown, 90, { size: 0.3, tints: vine, spread: 1.9 });
  for (let k = 0; k < 6; k++) {
    const a = -1.2 + k * 0.16,
      x = centre + (span - 0.35) * Math.sin(a),
      h = 4.9 + (span - 0.35) * 0.86 * Math.cos(a),
      l = 0.8 + 0.9 * y.rand(),
      z = k % 2 ? 0.5 : -0.4;
    y.sweep(
      [
        [x, h, z, 0.018],
        [x + 0.06, h - l, z, 0.01],
      ],
      0x54422e,
      { tile: plain },
    );
    y.leaves((u, v) => [x + (u - 0.5) * 0.3, h - v * l, z + (u - 0.5) * 0.2], 24, { size: 0.2, tints: vine });
    if (hang && k % 2) curtain(y, [x, h, z], 0.9, 1.7, hang);
  }
  ivy(y, 0.25, 0, 0.66, 0.7, 3.2, 0, vine);
  ivy(y, -0.66, 0, 0, 1, 4.4, -Math.PI / 2, vine);
  ivy(y, 0, 0, -0.66, 0.8, 3.6, Math.PI, vine);
  if (frost)
    for (const [x, h, w] of [
      [0, 4.98, 2.1],
      [-0.1, 8.75, 1.9],
    ])
      y.part('drift', 0xffffff, x, h, 0, w, 0.34, w * 0.8, 0, 0, 0, snowy);
  y.at(0, 0, 0, Math.PI / 2, () => {
    bracket(y, 0, 4.1, 0.64, 1.15);
    lantern(y, 0, 4.12, 1.72, 1.45, glass, light);
  });
}
