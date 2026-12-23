import { tube, shell, ease, mix, hash, rock, shard } from './carving.js';
import { paint } from './monsterpaint.js';
import { effigy, beat, longBone, skull, talons, rag } from './effigy.js';
import { frame, robe, hood, sleeve } from './undead.js';

const { steel, cloth, ice } = paint;

export function frostWraith(
  c,
  {
    night = 0x86acf8, under = 0x7aa0f0, pale = 0x9fdcff, frost = 0x9fe6ff, thorny = true, face = 0x24407c,
  } = {},
) {
  // The face is only a cold gleam in an empty hood.
  skull(c, { at: [0, 2.12, 0.07], size: 0.88, eye: 0x8ff4ff, tint: face, halo: 0.2, glow: 2.2 });
  hood(c, { at: [0, 2.12, 0], size: 1.12, tint: night, trim: 0xeaf6ff, metal: steel, back: 0.5 });
  robe(c, {
    top: 1.86,
    low: 0.95,
    flare: (v) => 0.17 + 0.2 * Math.sin(Math.min(1, v * 1.5) * 1.57) - 0.03 * v,
    on: ['chest', 'hips'],
    tint: under,
    folds: 7,
    tatter: 0.02,
    nv: 6,
    depth: 0.05,
  });
  robe(c, {
    top: 1.22,
    low: 0.28,
    flare: (v) => 0.3 + 0.24 * v,
    on: ['hips', 'skirt', 'hem'],
    tint: night,
    folds: 8,
    tatter: 0.62,
    points: 12,
    depth: 0.14,
    nv: 9,
    hem: frost,
  });
  robe(c, {
    top: 1.18,
    low: 0.5,
    flare: (v) => 0.36 + 0.24 * v,
    on: ['hips', 'skirt'],
    tint: under,
    folds: 6,
    tatter: 0.5,
    points: 9,
    depth: 0.12,
    nv: 6,
    open: 0.5,
    seed: 8,
    hem: 0xd4f6ff,
  });
  // Silver girdle, chest clasp and chains.
  c.add(
    tube(
      Array.from({ length: 17 }, (_, i) => [
        Math.sin(i * 0.3927) * 0.37,
        1.2 - 0.09 * Math.max(0, Math.cos(i * 0.3927)),
        Math.cos(i * 0.3927) * 0.33,
        0.022,
        0.05,
      ]),
      { sides: 6, ref: [0, 1, 0] },
    ),
    { tile: steel, c: 0xcfe6ff, bone: 'hips' },
  );
  c.add(rock(12, [0.12, 0.14, 0.05], { cuts: 7, detail: 2 }), {
    tile: steel,
    c: 0xcfe6ff,
    tri: 3,
    bone: 'hips',
    at: [0, 1.12, 0.35],
  });
  c.add(shard(4, 0.06, 0.2), { tile: ice, c: pale, glow: 1.2, bone: 'hips', at: [0, 1.02, 0.4] });
  c.both((side) => {
    sleeve(c, { side, tint: night, trim: 0xeaf6ff, metal: steel, wide: 0.25, drop: 0.55 });
    talons(c, {
      side,
      bone: 'hand+',
      at: [0.66, 1.05, 0.12],
      size: 1.55,
      curl: 0.18,
      tile: ice,
      tint: 0xa8dcf6,
      nail: 0xf4ffff,
    });
    c.add(longBone([0.6, 1.36, 0], [0.66, 1.08, 0.12], 0.042), {
      side,
      tile: ice,
      c: 0xa8dcf6,
      bone: 'fore+',
    });
    // Ice has grown through the shoulders like a crown of thorns.
    const thorns = [
      [0.36, 1.88, 0.0, -0.45, 0.66],
      [0.46, 1.82, 0.08, -0.85, 0.5],
      [0.3, 1.88, -0.16, -0.25, 0.86],
      [0.48, 1.8, -0.12, -1.05, 0.46],
      [0.4, 1.86, 0.14, -0.6, 0.38],
    ];
    if (thorny) thorns.forEach(([x, y, z, tilt, h], i) =>
      c.add(shard(i * 7 + 3, 0.095, h, 5), {
        side,
        tile: ice,
        c: 0x8fdcff,
        glow: 0.35,
        bone: ['chest', 'arm+'],
        at: [x, y - 0.06, z],
        turn: [z * 2.4, 0, tilt],
      }),
    );
    const cape = (u, v) => [
      0.16 + 0.24 * v + 0.13 * u * (1 - 0.5 * v),
      1.86 - 0.34 * v + 0.06 * rag(u, 3, 5) * v - 0.1 * u * u,
      0.02 + 0.05 * v + Math.cos(u * 1.6) * 0.17 - 0.02,
    ];
    c.add(shell(cape, { nu: 8, nv: 4 }), { side, tile: cloth, c: under, bone: ['chest', 'arm+'] });
    for (let i = 0; i < 4; i++)
      c.spark(1, 'spell' + '+-'[side > 0 ? 0 : 1], [side * 0.62, 0.72, 0.2], 0.2, 0x5fd8ff, {
        rise: 0.4,
        rate: 1.3,
        seed: i * 3 + side,
      });
    c.spark(0, 'spell' + '+-'[side > 0 ? 0 : 1], [side * 0.62, 0.74, 0.2], 0.62, 0x2f9fe0);
    c.spark(0, 'hand' + '+-'[side > 0 ? 0 : 1], [side * 0.66, 0.8, 0.16], 0.36, 0x1b5f96);
  });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.4,
      [sx, cz] = [Math.sin(a), Math.cos(a)];
    c.veil(
      (u, v) => [
        sx * (0.3 + 0.22 * v) + cz * u * 0.13,
        0.95 - 0.95 * v,
        cz * (0.28 + 0.2 * v) - 0.22 * v * v - sx * u * 0.13,
      ],
      ['hips', 'skirt', 'hem'],
      0x58b8ff,
      { seed: i, sway: 0.16, nv: 7 },
    );
  }
  for (let i = 0; i < 9; i++)
    c.spark(
      2,
      'hem',
      [Math.sin(i * 2.4) * 0.34, 0.35 + 0.2 * hash(i), Math.cos(i * 2.4) * 0.32 - 0.1],
      0.4,
      0x5aa6ee,
      { rise: -0.4, rate: 0.28, seed: i + 9 },
    );
  for (let i = 0; i < 8; i++)
    c.spark(
      4,
      'chest',
      [Math.sin(i * 2.4) * 0.55, 1.1 + hash(i) * 0.7, Math.cos(i * 2.4) * 0.45],
      0.035,
      0xbdf4ff,
      { rise: -0.8, rate: 0.3, seed: i + 31 },
    );
}
export const wraith = {
  height: 2.75,
  joints: {
    ...frame,
    'arm+': ['chest', 0.36, 1.76, -0.02],
    'fore+': ['arm+', 0.54, 1.42, -0.04],
    'hand+': ['fore+', 0.66, 1.08, 0.12],
    'arm-': ['chest', -0.36, 1.76, -0.02],
    'fore-': ['arm-', -0.54, 1.42, -0.04],
    'hand-': ['fore-', -0.66, 1.08, 0.12],
    skirt: ['hips', 0, 0.85, 0],
    hem: ['skirt', 0, 0.5, 0],
    'spell+': ['hand+', 0.62, 0.74, 0.2],
    'spell-': ['hand-', -0.62, 0.74, 0.2],
  },
  act({ b, t, walk, cast, since, fall }) {
    const drift = Math.sin(t * 1.6),
      grasp = beat(since, [0.09, -0.6], [0.2, 1], [0.32, 0.9], [0.52, 0]);
    b.root.position.y = 0.2 + 0.09 * drift + 0.1 * cast;
    b.root.position.z = 0.25 * Math.max(0, grasp);
    b.root.rotation.x = 0.26 * walk;
    b.root.rotation.z = 0.04 * Math.sin(t * 1.1);
    b.chest.rotation.set(0.16 + 0.3 * grasp - 0.28 * cast, 0.08 * Math.sin(t * 0.9), 0);
    b.head.rotation.set(0.1 - 0.2 * walk + 0.12 * cast, 0.12 * Math.sin(t * 0.7), 0.08 * Math.sin(t * 1.2));
    b.jaw.rotation.x = 0.12 + 0.5 * cast + 0.5 * Math.max(0, grasp);
    b.skirt.rotation.set(0.14 + 0.35 * walk + 0.06 * Math.sin(t * 2.1), 0, 0.07 * Math.sin(t * 1.7));
    b.hem.rotation.set(
      0.24 + 0.45 * walk + 0.12 * Math.sin(t * 2.1 - 0.9),
      0,
      0.12 * Math.sin(t * 1.7 - 0.9),
    );
    for (const [side, s] of [
      ['+', 1],
      ['-', -1],
    ]) {
      const lag = Math.sin(t * 1.6 + s);
      b['arm' + side].rotation.set(
        -0.42 - 0.06 * lag - 1.2 * Math.max(0, grasp) + 0.5 * Math.min(0, grasp) - 1.5 * cast,
        0,
        s * (0.3 + 0.05 * lag + 0.45 * cast - 0.35 * Math.max(0, grasp)),
      );
      b['fore' + side].rotation.set(
        -0.75 - 0.08 * lag - 0.25 * cast + 0.45 * Math.max(0, grasp),
        0,
        -0.2 * s,
      );
      b['hand' + side].rotation.x = 0.35 + 0.16 * lag - 0.7 * cast - 0.5 * Math.max(0, grasp);
      b['spell' + side].scale.setScalar(Math.max(0.001, cast, grasp));
    }
    if (fall) {
      const k = ease(fall);
      // The robe empties and settles flat on the ground.
      b.root.position.y = mix(b.root.position.y, -0.72, k);
      b.hips.scale.set(1 + 0.15 * k, 1 - 0.62 * k, 1 + 0.15 * k);
      b.chest.rotation.x -= 0.5 * k;
      b.head.rotation.x -= 0.6 * k;
    }
  },
};
export const Wraith = effigy({ ...wraith, sculpt: (c) => frostWraith(c) });
