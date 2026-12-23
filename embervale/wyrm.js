import { Vector3 } from './lib/three.module.min.js';
import { Sculpt, species, ball, limb, ramp } from './sculpt.js';
import { pelt } from './pelt.js';
import { mood, turn, shift, chain, legs, bump } from './gait.js';
import { near, dyes, ivory } from './details.js';
import { footing } from './ground.js';

// The winter dragon. A quadruped with a serpent's neck and a second pair of limbs for the wings.
const spine = [
  [0, 1.72, 1.02, 0.5],
  [0, 2.02, 1.52, 0.42],
  [0, 2.44, 1.86, 0.36],
  [0, 2.92, 2.04, 0.32],
  [0, 3.36, 2.24, 0.29],
  [0, 3.62, 2.6, 0.27],
];
const tail = [
  [0, 1.5, -1.3, 0.46],
  [0, 1.32, -1.92, 0.39],
  [0, 1.06, -2.5, 0.33],
  [0, 0.78, -3.08, 0.27],
  [0, 0.54, -3.66, 0.215],
  [0, 0.4, -4.24, 0.165],
  [0, 0.36, -4.8, 0.12],
  [0, 0.42, -5.34, 0.08],
  [0, 0.56, -5.86, 0.03],
];
const shoulder = [0.46, 2.12, 0.5],
  elbow = [1.5, 2.86, -0.12],
  wrist = [2.62, 3.72, 0.62];
// Finger bones fan from the wrist: a bend point, then the tip.
const fingers = [
  [
    [4.3, 4.06, 0.5],
    [6.1, 3.3, -0.3],
  ],
  [
    [4.0, 3.72, -0.5],
    [5.5, 2.72, -1.7],
  ],
  [
    [3.4, 3.42, -1.0],
    [4.3, 2.4, -2.5],
  ],
  [
    [2.6, 3.1, -1.1],
    [2.8, 2.1, -2.7],
  ],
];
const between = (p, q, t) => p.map((n, i) => n + (q[i] - n) * t);
// A finger bows upwards between wrist and tip.
const along = (f, t) => {
  const [bend, tip] = fingers[f];
  return between(between(wrist, bend, t), between(bend, tip, t), t);
};

function wyrm() {
  const s = new Sculpt([
    ['root', null, 0, 1.55, -0.3],
    ['chest', 'root', 0, 1.65, 0.4],
    ...spine.slice(0, 5).map(([x, y, z], i) => ['neck' + (i + 1), i ? 'neck' + i : 'chest', x, y, z]),
    ['head', 'neck5', 0, 3.6, 2.56],
    ['jaw', 'head', 0, 3.42, 2.66],
    ...tail.slice(0, 8).map(([x, y, z], i) => ['tail' + (i + 1), i ? 'tail' + i : 'root', x, y, z]),
    ['armL', 'chest', 0.5, 1.6, 0.74],
    ['foreL', 'armL', 0.78, 0.94, 0.5],
    ['pawL', 'foreL', 0.8, 0.3, 0.78],
    ['hipL', 'root', 0.46, 1.5, -0.86],
    ['shinL', 'hipL', 0.78, 0.98, -0.4],
    ['hockL', 'shinL', 0.78, 0.54, -1.14],
    ['wing1L', 'chest', ...shoulder],
    ['wing2L', 'wing1L', ...elbow],
    ['wing3L', 'wing2L', ...wrist],
    ...fingers.map((_, i) => ['f' + (i + 1) + 'L', 'wing3L', ...wrist]),
  ]);
  const c = dyes({
    coat: 0x2a5cc4,
    dark: 0x121c58,
    teal: 0x2fb4d8,
    belly: 0xcdeeff,
    violet: 0x5a3cc0,
    night: 0x0c1030,
  });
  const col = c.coat.clone();
  const neckAt = (t) => {
    const k = Math.min(spine.length - 2, Math.floor(t));
    return between(spine[k], spine[k + 1], t - k);
  };
  // Where the underside begins, following the curve of neck and tail.
  const under = (y, z) => {
    if (z < -1.3) {
      const t = (-1.3 - z) / 0.57,
        k = Math.min(tail.length - 2, Math.floor(t));
      const [, ty, , r] = between(tail[k], tail[k + 1], Math.min(1, t - k));
      return (ty - y) / r;
    }
    if (z > 0.9) {
      let best = 9,
        at = 0;
      for (let i = 0; i <= 25; i++) {
        const [, ny, nz, r] = neckAt(i / 5),
          d = Math.hypot(y - ny, z - nz);
        if (d < best) {
          best = d;
          const [, ay, az] = neckAt(Math.min(4.99, i / 5 + 0.1)),
            [, by, bz] = neckAt(Math.max(0, i / 5 - 0.1));
          at = ((z - nz) * (ay - by) - (y - ny) * (az - bz)) / Math.hypot(ay - by, az - bz) / r;
        }
      }
      return at;
    }
    return (1.5 - y) / 0.55;
  };
  const paint = (x, y, z, n) => {
    col.copy(c.coat);
    const low = under(y, z),
      limbs = ramp(0.42, 0.6, x);
    // Night-blue along the spine, teal flanks and a pale, banded belly.
    col.lerp(c.dark, 0.85 * ramp(0.15, 0.85, -low) * (1 - ramp(0.25, 0.5, x)));
    col.lerp(c.teal, 0.6 * near(0.05, 0.6, low - 0.2) * (1 - limbs));
    const plates = ramp(0.42, 0.56, low) * (1 - ramp(0.2, 0.34, x)) * (1 - limbs) * (1 - ramp(2.5, 2.66, z));
    if (plates > 0) {
      const band = z > 0.9 ? y * 2.4 + z * 1.6 : z * 3.4;
      const step = band * 3 - Math.floor(band * 3);
      col.lerp(c.belly, plates);
      col.lerp(c.coat, plates * 0.7 * (1 - ramp(0.0, 0.3, step)));
    }
    col.lerp(c.violet, 0.45 * ramp(0.2, 0.7, Math.sin(z * 3.1 + y * 2)) * ramp(-0.4, 0.2, -low));
    col.lerp(c.dark, 0.7 * (1 - ramp(0.1, 0.7, y)) * ramp(0.35, 0.5, x));
    if (z > 2.5) {
      col.lerp(c.teal, 0.5 * ramp(2.9, 3.4, z));
      col.lerp(c.night, 0.9 * near(0.07, 0.17, x - 0.24, y - 3.76, z - 2.94));
      col.lerp(c.belly, 0.7 * (1 - ramp(3.5, 3.6, y)) * (n.y < 0.2 ? 1 : 0));
    }
    return col;
  };
  s.flesh(
    [
      ball('chest', 0, 1.66, 0.44, 0.62, 0.66, 0.76),
      ball('chest', 0.24, 1.44, 0.82, 0.32, 0.4, 0.34),
      ball('root', 0, 1.5, -0.36, 0.55, 0.54, 0.86),
      ball('root', 0, 1.56, -0.94, 0.5, 0.5, 0.56),
      ball('chest', 0.34, 2.02, 0.4, 0.28, 0.26, 0.4),
      ...spine.slice(0, 5).map((p, i) => limb('neck' + (i + 1), p, spine[i + 1], { k: 0.12, wide: 0.9 })),
      ...tail.slice(0, 8).map((p, i) => limb('tail' + (i + 1), p, tail[i + 1], { k: 0.12 })),
      ball('armL', 0.56, 1.5, 0.7, 0.3, 0.48, 0.38, { pitch: 0.3 }),
      limb('armL', [0.64, 1.34, 0.66, 0.32], [0.8, 0.94, 0.5, 0.23]),
      limb('foreL', [0.8, 0.94, 0.5, 0.235], [0.8, 0.32, 0.78, 0.17]),
      ball('pawL', 0.8, 0.17, 0.92, 0.23, 0.15, 0.27),
      ball('hipL', 0.54, 1.34, -0.74, 0.34, 0.58, 0.52, { pitch: -0.5 }),
      limb('hipL', [0.66, 1.18, -0.6, 0.32], [0.8, 0.96, -0.4, 0.22]),
      limb('shinL', [0.8, 0.96, -0.42, 0.22], [0.8, 0.54, -1.1, 0.13]),
      limb('hockL', [0.8, 0.56, -1.12, 0.135], [0.8, 0.22, -0.92, 0.12]),
      ball('hockL', 0.8, 0.15, -0.74, 0.2, 0.13, 0.27),
      limb('wing1L', [...shoulder, 0.26], [...elbow, 0.15]),
      limb('wing2L', [...elbow, 0.155], [...wrist, 0.1]),
      ball('wing3L', ...wrist, 0.13, 0.13, 0.13),
    ],
    paint,
    {
      step: 0.088,
      fine: [
        [1, -0.1, 0.3, 0.06],
        [2, 1.4, 2.7, 0.074],
      ],
      layer: pelt.scales,
      grain: 0.82,
      lie: 1.15,
    },
  );
  // Long wedge skull with flared cheeks, a hooked upper lip and heavy brows.
  s.flesh(
    [
      limb('neck5', [0, 3.4, 2.3, 0.28], [0, 3.62, 2.58, 0.27], { wide: 0.9 }),
      ball('head', 0, 3.72, 2.74, 0.29, 0.26, 0.36, { k: 0.07 }),
      ball('head', 0.22, 3.58, 2.7, 0.16, 0.2, 0.25, { k: 0.07 }),
      limb('head', [0, 3.7, 2.98, 0.2], [0, 3.56, 3.56, 0.12], { k: 0.07, wide: 1.12 }),
      ball('head', 0, 3.58, 3.62, 0.165, 0.12, 0.13, { k: 0.05 }),
      ball('head', 0.1, 3.68, 3.62, 0.055, 0.045, 0.08, { k: 0.03 }),
      ball('head', 0.115, 3.67, 3.7, 0.03, 0.03, 0.045, { k: 0.02, carve: true }),
      limb('head', [0.09, 3.84, 3.22, 0.055], [0.29, 3.95, 2.78, 0.075], { k: 0.04 }),
      ball('head', 0.235, 3.76, 2.98, 0.075, 0.055, 0.12, { carve: true, k: 0.04 }),
      limb('head', [0.13, 3.5, 3.4, 0.05], [0.24, 3.5, 2.9, 0.06], { k: 0.04 }),
    ],
    paint,
    { step: 0.056, layer: pelt.scales, grain: 1.7, lie: 1.3 },
  );
  s.flesh(
    [
      limb('jaw', [0, 3.42, 2.72, 0.17], [0, 3.34, 3.46, 0.095], { wide: 1.3 }),
      ball('jaw', 0, 3.27, 3.46, 0.07, 0.11, 0.09, { k: 0.05 }),
    ],
    (x, y, z, n) =>
      col
        .copy(c.belly)
        .lerp(c.coat, 0.6 * ramp(0.12, 0.24, x))
        .lerp(c.night, ramp(0.6, 0.9, n.y) * 0.9),
    { step: 0.06, layer: pelt.scales, grain: 1.7, lie: 1.3 },
  );
  // Cold fire banked in the throat, and a forked tongue.
  s.tube(
    [
      [0, 3.47, 2.82, 0.04],
      [0, 3.45, 2.98, 0.2, 0.05],
      [0, 3.42, 3.16, 0.12, 0.04],
      [0, 3.41, 3.3, 0],
    ],
    [0x8ff4ff, 0x3fb8ff],
    { sides: 6, smooth: 1, layer: pelt.glow, bone: 'jaw' },
  );
  for (let i = 0; i < 9; i++) {
    const t = i / 8,
      z = 3.62 - t * 0.72,
      x = 0.1 + 0.12 * Math.sqrt(t),
      big = [0.12, 0.27, 0.13, 0.2, 0.12, 0.16, 0.1, 0.1, 0.08][i];
    s.spike([x, 3.5 + 0.02 * t, z], [x * 1.08, 3.5 - big, z - 0.03], 0.06 + big * 0.12, ivory, {
      bone: 'head',
      pair: true,
      sides: 5,
      layer: pelt.plain,
      bend: [0.01, 0, 0.02],
    });
    if (i < 8)
      s.spike([x * 0.95, 3.41, z - 0.12], [x * 1.04, 3.42 + big * 0.8, z - 0.13], 0.055 + big * 0.1, ivory, {
        bone: 'jaw',
        pair: true,
        sides: 5,
        layer: pelt.plain,
      });
  }
  s.eye([0.24, 3.77, 3.0], [0.8, 0.1, 0.6], 0.17, 0.105, 0x5ff2ff, { slit: true, tilt: -0.3, out: 0.008 });
  // Crown of horns: two great sweeping pairs, then thorns along jaw and brow.
  const hornTint = [0x3a2c4c, 0xb89a78, 0xfff0cc];
  const curl = (points, bone = 'head') =>
    s.tube(points, hornTint, { sides: 8, smooth: 3, layer: pelt.horn, bone, pair: true, tile: [1, 0.7] });
  curl([
    [0.17, 3.86, 2.66, 0.2],
    [0.34, 4.12, 2.4, 0.2],
    [0.56, 4.34, 2.04, 0.165],
    [0.66, 4.62, 1.72, 0.115],
    [0.58, 4.96, 1.58, 0.06],
    [0.44, 5.2, 1.62, 0],
  ]);
  curl([
    [0.29, 3.68, 2.56, 0.14],
    [0.52, 3.74, 2.3, 0.14],
    [0.78, 3.7, 2.1, 0.105],
    [0.94, 3.78, 1.9, 0.06],
    [0.98, 3.94, 1.78, 0],
  ]);
  for (const [x, y, z, u, v, w, r] of [
    [0.3, 3.5, 2.6, 0.58, 3.36, 2.34, 0.1],
    [0.27, 3.4, 2.74, 0.48, 3.16, 2.52, 0.085],
    [0.2, 3.32, 2.92, 0.34, 3.1, 2.78, 0.07],
    [0.27, 3.94, 2.84, 0.42, 4.14, 2.66, 0.085],
    [0.17, 3.86, 3.14, 0.25, 4.02, 3.0, 0.065],
  ])
    s.spike([x, y, z], [u, v, w], r, hornTint, { bone: z < 2.95 && y < 3.45 ? 'jaw' : 'head', pair: true });
  s.spike([0, 3.7, 3.58], [0, 3.94, 3.5], 0.11, hornTint, { bone: 'head' });
  s.spike([0, 3.18, 3.46], [0, 2.98, 3.36], 0.1, hornTint, { bone: 'jaw' });
  // Ridge of ice blades from nape to tail tip, tallest over the shoulders, with armour scutes either side.
  const back = [];
  for (let i = 0; i < 15; i++) {
    const [, y, z, r] = neckAt(4.9 - i * 0.33),
      [, y2, z2] = neckAt(4.8 - i * 0.33);
    const l = Math.hypot(y - y2, z - z2) || 1;
    back.push([
      y + ((z - z2) / l) * r * 0.92,
      z - ((y - y2) / l) * r * 0.92,
      (z - z2) / l,
      -(y - y2) / l,
      0.3 + 0.012 * i,
    ]);
  }
  for (let i = 0; i < 9; i++) {
    const z = 0.72 - i * 0.24;
    back.push([s.on([0, 3, z]).p.y, z, 1, -0.35, 0.44 - 0.012 * i]);
  }
  for (let i = 0; i < 17; i++) {
    const t = i * 0.45,
      k = Math.min(7, Math.floor(t)),
      [, y, z, r] = between(tail[k], tail[k + 1], t - k);
    back.push([y + r * 0.9, z, 0.92, -0.4, 0.34 - 0.015 * i]);
  }
  back.forEach(([y, z, ny, nz, high], i) => {
    const w = high * 0.5,
      tip = [0, y + ny * high - 0.02, z + nz * high - high * 0.35];
    s.tube(
      [
        [0, y - ny * 0.06, z - nz * 0.06, w * 0.5, w * 1.1, 0.6],
        [0, y + ny * high * 0.35, z + nz * high * 0.35 - high * 0.08, w * 0.42, w * 0.95],
        [0, y + ny * high * 0.72, z + nz * high * 0.72 - high * 0.2, w * 0.24, w * 0.55, 1.15],
        [...tip, 0],
      ],
      [0x1c3a9a, 0x57c8f4, 0xf2ffff],
      { sides: 6, layer: pelt.ice, tile: [1, 0.6], coat: true },
    );
    if (i < 34) {
      const { p, n } = s.on([0.2, y - 0.02, z]);
      s.plate(
        [p.x + n.x * 0.02, p.y + n.y * 0.02, p.z + n.z * 0.02],
        [0.13, 0.17, 0.12],
        [-Math.asin(Math.min(1, n.y)) - 0.35, Math.atan2(n.x, n.z), 0],
        0x22409e,
        { layer: pelt.chitin, pair: true, coat: true, rise: 0.45, uv: 0.3 },
      );
    }
  });
  // A mace of ice shards at the tail's end.
  for (const [x, y, z] of [
    [0.46, 0.66, -5.9],
    [0.36, 0.98, -5.72],
    [0.32, 0.3, -5.76],
    [0.24, 0.56, -6.34],
  ])
    s.tube(
      [
        [0.02, 0.5, -5.5, 0.12],
        [x * 0.5, (0.5 + y) / 2, (z - 5.5) / 2, 0.15],
        [x, y, z, 0],
      ],
      [0x2f6fc0, 0x6fd8ff, 0xf4ffff],
      { sides: 5, layer: pelt.ice, bone: 'tail8', pair: true },
    );
  // Talons.
  for (const [bone, z0, x0] of [
    ['pawL', 0.98, 0.8],
    ['hockL', -0.68, 0.8],
  ]) {
    for (let k = -1; k <= 1; k++) {
      s.tube(
        [
          [x0 + k * 0.09, 0.2, z0 - 0.08, 0.13],
          [x0 + k * 0.15, 0.2, z0 + 0.12, 0.17],
          [x0 + k * 0.19, 0.12, z0 + 0.27, 0.13],
          [x0 + k * 0.2, 0.09, z0 + 0.33, 0.04],
        ],
        0x2a5cc4,
        { sides: 7, smooth: 1, layer: pelt.scales, coat: true, bone, pair: true, tile: [0.6, 0.4] },
      );
      s.tube(
        [
          [x0 + k * 0.19, 0.14, z0 + 0.26, 0.11],
          [x0 + k * 0.215, 0.15, z0 + 0.4, 0.09],
          [x0 + k * 0.23, 0.02, z0 + 0.54, 0],
        ],
        hornTint,
        { sides: 6, smooth: 2, layer: pelt.horn, bone, pair: true },
      );
    }
    s.spike([x0 + 0.02, 0.24, z0 - 0.3], [x0 + 0.04, 0.06, z0 - 0.54], 0.1, hornTint, {
      bone,
      pair: true,
      bend: [0, 0.04, 0],
    });
  }
  s.spike([0.86, 0.96, 0.4], [1.0, 1.02, 0.04], 0.13, hornTint, { bone: 'foreL', pair: true });
  s.spike([0.82, 1.04, -0.3], [0.94, 1.22, 0.0], 0.12, hornTint, { bone: 'shinL', pair: true });
  // Wing fingers, wrist claw and elbow spur.
  fingers.forEach((_, f) =>
    s.tube(
      Array.from({ length: 9 }, (_, i) => [
        ...along(f, i / 8),
        0.15 * (1 - i / 8) ** 0.8 * (i % 4 === 2 ? 1.15 : 1) + 0.012,
      ]),
      [0x2a5cc4, 0x22409e, 0xbfe8ff],
      { sides: 6, layer: pelt.scales, coat: true, bone: 'f' + (f + 1) + 'L', pair: true, tile: [0.6, 3] },
    ),
  );
  s.tube(
    [
      [2.62, 3.78, 0.68, 0.13],
      [2.7, 4.02, 0.92, 0.11],
      [2.86, 4.1, 1.16, 0],
    ],
    hornTint,
    { sides: 6, smooth: 2, layer: pelt.horn, bone: 'wing3L', pair: true },
  );
  s.spike([1.46, 2.9, -0.2], [1.5, 3.1, -0.62], 0.14, hornTint, { bone: 'wing2L', pair: true });
  // Membranes stretch between neighbouring fingers, and from the last finger to the elbow and flank.
  const sail = (p, q, bonesP, bonesQ, scallop, nu = 8, nv = 12) => {
    const points = [],
      colors = [],
      uv = [],
      faces = [],
      share = [];
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          arch = Math.sin(Math.PI * u),
          reach = v * (1 - scallop * arch * v);
        const at = between(p(reach), q(reach), u);
        points.push(new Vector3(at[0], at[1] - 0.16 * arch * Math.sin(Math.PI * v * 0.8), at[2]));
        // Thin skin glows violet and teal towards the edge, dark by the bones.
        col
          .copy(c.dark)
          .lerp(c.violet, 0.9 * ramp(0.05, 0.6, v))
          .lerp(c.teal, 0.8 * ramp(0.45, 1, v) * (0.4 + 0.6 * arch));
        col.lerp(c.belly, 0.55 * ramp(0.9, 1, v)).multiplyScalar(0.72 + 0.42 * arch);
        colors.push(col.r, col.g, col.b);
        uv.push(u * 1.1, v * 1.7);
        share.push([
          [bonesP(v), 1 - u],
          [bonesQ(v), u],
        ]);
        if (i < nu && j < nv) {
          const k = j * (nu + 1) + i;
          faces.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2);
        }
      }
    s.patch(points, faces, colors, uv, {
      layer: pelt.membrane,
      coat: true,
      pair: true,
      blend: (i) => share[i],
    });
  };
  for (let f = 0; f < 3; f++)
    sail(
      (t) => along(f, t),
      (t) => along(f + 1, t),
      () => 'f' + (f + 1) + 'L',
      () => 'f' + (f + 2) + 'L',
      0.2,
    );
  const arm = (t) => between(wrist, elbow, t);
  sail(
    (t) => along(3, t),
    (t) => (t < 0.5 ? arm(t * 2) : between(elbow, [1.3, 1.9, -2.0], (t - 0.5) * 2)),
    () => 'f4L',
    (t) => (t < 0.5 ? 'wing2L' : 'wing1L'),
    0.12,
  );
  sail(
    (t) => between(elbow, [1.3, 1.9, -2.0], t),
    (t) => between([0.42, 2.06, 0.2], [0.34, 1.7, -1.5], t),
    () => 'wing1L',
    (t) => (t < 0.3 ? 'chest' : 'root'),
    0.16,
  );
  return s;
}

export const dragon = species(
  wyrm,
  (rig, group) => {
    const feel = mood(group),
      step = legs(rig, { beats: [0, 0.5, 0.72, 0.22], reach: 0.4, fold: 0.6 });
    const neck = chain(rig, 'neck'),
      tails = chain(rig, 'tail'),
      soil = footing(rig),
      limbs = ['L', 'R'].flatMap((side) =>
        [
          ['arm', 'fore', 'paw'],
          ['hip', 'shin', 'hock'],
          ['wing1', 'wing2', 'wing3'],
        ].map((limb) => limb.map((name) => rig[name + side])),
      );
    let last,
      busy = 9,
      rest = 0,
      menace = 0,
      blast = 0;
    return (t, moving, since = 9, casting = false) => {
      const { go, wind, hit, fall, alive } = feel(t, moving, since, casting);
      const dt = last === undefined ? 0 : Math.min(0.1, Math.max(0, t - last));
      last = t;
      // After ten quiet seconds the dragon settles, head on its forelegs. Any stir brings it up again.
      busy = moving || casting || since < 4 ? 0 : busy + dt;
      rest += ((busy > 10 ? 1 : 0) * alive - rest) * Math.min(1, dt * (busy > 10 ? 0.9 : 4));
      // In a fight the neck drops forward, so the jaws hang over whoever stands before it.
      menace += ((casting || since < 5 ? 1 : 0) * alive - menace) * Math.min(1, dt * 3);
      // A strike that ends a long breath becomes a blast instead of a claw.
      if (casting) blast = 1;
      else if (since > 1.1) blast = 0;
      const breath = blast * alive * bump(since / 1.1) * Number(!casting),
        claw = blast ? 0 : hit;
      const snap = Math.max(0, claw),
        coil = Math.max(0, -claw) * 2.6;
      const up = 1 - rest,
        beat = t * 0.85 * Math.PI * 2,
        lung = Math.sin(t * 1.5) * alive;
      shift(
        rig.root,
        0,
        0.05 * go * Math.abs(Math.sin(beat)) + 0.02 * lung - 0.86 * rest + 0.14 * wind - 0.06 * snap,
        0.34 * snap - 0.16 * coil + 0.3 * breath - 0.12 * wind,
      );
      turn(
        rig.root,
        -0.12 * wind - 0.1 * coil + 0.05 * snap + 0.08 * breath,
        0.05 * go * Math.sin(beat),
        0.03 * go * Math.sin(beat),
      );
      turn(
        rig.chest,
        0.012 * lung - 0.14 * wind - 0.12 * coil + 0.1 * breath,
        -0.07 * go * Math.sin(beat) - 0.12 * snap,
      );
      const look = 0.09 * Math.sin(t * 0.43) * up * alive * (1 - go);
      neck.forEach((bone, i) => {
        const n = i / 4,
          wave = 0.035 * Math.sin(t * 1.1 - i * 0.6) * alive;
        // Coil back in an S, whip forward for bite and blast, or lie along the ground.
        const bend =
          (i < 2 ? -0.24 : 0.2) * (wind + 0.7 * coil) + (i < 2 ? 0.3 : -0.06) * (snap * 0.7 + breath * 1.1);
        turn(
          bone,
          wave +
            bend +
            go * (i < 2 ? 0.1 : -0.04) +
            rest * [0.62, 0.5, 0.18, -0.14, -0.42][i] +
            menace * [0.38, 0.36, 0.14, -0.1, -0.24][i] +
            fall * (i < 3 ? 0.42 : -0.12),
          look + 0.07 * go * Math.sin(beat - n) + rest * 0.2 + 0.1 * fall,
          0.05 * rest,
        );
      });
      turn(
        rig.head,
        0.03 * lung -
          0.3 * wind +
          0.16 * coil -
          0.22 * snap -
          0.34 * breath -
          0.72 * rest -
          0.6 * menace -
          0.5 * fall,
        1.4 * look + 0.12 * rest,
        0.05 * Math.sin(t * 0.7) * up * alive,
      );
      const growl = Math.max(0, Math.sin(t * 0.31)) ** 12 * up * (1 - go);
      turn(
        rig.jaw,
        0.05 +
          0.03 * lung * up +
          0.55 * wind +
          0.62 * coil +
          0.75 * breath +
          0.4 * bump(since / 0.25) * alive * (1 - blast) +
          0.4 * growl +
          0.3 * fall,
      );
      step(t * 0.85, go, fall * 0.6);
      // The right foreclaw rakes across; both forelegs brace for a blast.
      rig.armR.rotation.x -= 1.15 * coil + 0.75 * snap;
      rig.armR.rotation.z = -0.55 * coil + 0.3 * snap;
      rig.foreR.rotation.x += 0.75 * coil - 0.2 * snap;
      for (const [side, s] of [
        ['L', 1],
        ['R', -1],
      ]) {
        rig['arm' + side].rotation.x -= 1.0 * rest + 0.12 * wind;
        rig['fore' + side].rotation.x -= 0.35 * rest;
        rig['paw' + side].rotation.x += 1.35 * rest;
        rig['hip' + side].rotation.x -= 0.75 * rest;
        rig['hip' + side].rotation.z = s * 0.3 * (rest + fall);
        rig['shin' + side].rotation.x += 1.15 * rest;
        rig['hock' + side].rotation.x -= 0.5 * rest;
        rig['arm' + side].rotation.z += s * 0.75 * fall;
        // Half-furled wings shift now and then, fan while walking, and flare to threaten.
        const stir = 0.5 + 0.5 * Math.sin(t * 0.8 + s * 0.5),
          fan = Math.sin(t * 3.1);
        const spread = Math.max(wind, 0.9 * breath, 0.7 * coil, 0.55 * snap) * up,
          furl = (1 - spread) * (0.72 + 0.1 * stir * up + 0.28 * rest) * alive + 0.35 * fall;
        const flap = (0.05 * Math.sin(t * 1.5) + 0.1 * go * fan + 0.12 * wind * Math.sin(t * 9)) * up;
        turn(
          rig['wing1' + side],
          0.05 * lung,
          s * 0.42 * furl,
          s * (flap + 0.22 * furl - 0.35 * rest + 0.18 * spread - 0.75 * fall),
        );
        turn(rig['wing2' + side], 0, s * (0.3 * furl), s * (flap * 1.4 + 0.12 * furl - 0.35 * fall));
        turn(rig['wing3' + side], 0, s * 0.62 * furl, s * (-0.62 * furl + 0.5 * flap));
        for (let f = 1; f <= 4; f++)
          turn(
            rig['f' + f + side],
            0,
            s * (0.86 - 0.26 * f) * furl,
            s * ((-0.3 + 0.08 * f) * furl + flap * 0.8),
          );
      }
      tails.forEach((bone, i) =>
        turn(
          bone,
          0.03 * Math.sin(t * 0.9 - i * 0.5) * alive +
            (rest + fall) * [0.1, 0.05, -0.08, -0.1, -0.08, -0.03, 0, 0][i],
          (0.07 + 0.05 * go) * Math.sin(t * (1 + go) - i * 0.55) * alive +
            0.16 * rest +
            0.2 * snap * Math.sin(i * 0.9) +
            0.06 * fall,
        ),
      );
      if (fall) {
        rig.root.rotation.z += 0.6 * fall;
        rig.root.position.y += (0.56 - rig.root.position.y) * fall;
        // Legs, wings and tail come to rest on the snow instead of in it.
        soil.place(rig.root);
        for (const limb of [...limbs, tails]) soil.lay(limb, 0, 1.1 * fall);
      }
    };
  },
  { scale: 1 },
);
