import { tube, shell, piping, carve, ball, limb, meld, gouge, ease, mix, hash, rock } from './carving.js';
import { paint } from './monsterpaint.js';
import { effigy, beat, stride, spike, bead } from './effigy.js';

const { plate, gold, bone, cloth, magma, hide, rust, leather } = paint;
const ember = 0xff8a1f,
  flame = 0xff6a12;

function imp(c) {
  const skin = 0xe0492a,
    dark = 0x54202e;
  const shade = (col, x, y, z) => col.lerp(col.clone().setHex(dark), 0.75 * ease((-z + 0.02) / 0.28));
  const torso = meld(
    0.09,
    ball(0, 0.62, 0.03, 0.2, 0.19, 0.19),
    limb(0, 0.7, 0, 0, 0.98, 0.0, 0.14, 0.15),
    ball(0.14, 1.0, 0.0, 0.11, 0.09, 0.11),
  );
  c.add(() => carve(torso, 0.056, [0.3, 0.38, 1.16, -0.2, 0.27]), {
    tile: hide,
    tri: 1.6,
    c: skin,
    bone: ['hips', 'chest'],
    soft: 0.12,
    dye: (col, x, y, z) => {
      shade(col, x, y, z);
      if (z > 0.08)
        col.lerp(col.clone().setHex(0xffb25a), 0.5 * ease(1 - Math.hypot(x / 0.16, (y - 0.66) / 0.26)));
    },
  });
  // Head: all grin. The mouth is a furnace door.
  const head = gouge(
    0.022,
    meld(
      0.06,
      ball(0, 0.05, 0, 0.3, 0.24, 0.26),
      ball(0, -0.1, 0.07, 0.25, 0.15, 0.2),
      limb(0, 0.08, 0.25, 0.2, 0.15, 0.17, 0.045, 0.035),
      limb(0, 0.03, 0.26, 0, -0.03, 0.37, 0.035, 0.045),
      limb(0, -0.24, 0.17, 0, -0.33, 0.27, 0.06, 0.012),
      ball(0.2, -0.03, 0.14, 0.08, 0.06, 0.08),
    ),
    ball(0.115, 0.055, 0.275, 0.07, 0.045, 0.07),
    limb(0, -0.15, 0.29, 0.13, -0.12, 0.25, 0.055, 0.052),
    limb(0.13, -0.12, 0.25, 0.225, -0.03, 0.16, 0.05, 0.02),
  );
  c.add(() => carve(head, 0.037, [0.34, -0.38, 0.33, -0.3, 0.44]), {
    tile: hide,
    tri: 1.7,
    c: skin,
    bone: 'head',
    at: [0, 1.3, 0.09],
    size: 1.05,
    dye: (col, x, y, z) => {
      shade(col, x, y, z - 0.03);
      const a = Math.abs(x),
        maw = Math.hypot(Math.max(0, a - 0.12) * 0.6, y + 0.145 - a * a * 2.1, (z - 0.26) * 0.3),
        eye = Math.hypot((a - 0.115) / 1.4, y - 0.055, (z - 0.25) * 0.4);
      col.multiplyScalar(mix(0.07, 1, ease(Math.min(maw - 0.035, eye - 0.022) / 0.03)));
      if (y > 0.12) col.lerp(col.clone().setHex(dark), 0.5);
    },
  });
  c.add(
    tube(
      [
        [-0.21, 1.27, 0.24, 0.012],
        [-0.12, 1.175, 0.33, 0.036],
        [0, 1.145, 0.36, 0.042],
        [0.12, 1.175, 0.33, 0.036],
        [0.21, 1.27, 0.24, 0.012],
      ],
      { sides: 6, smooth: 2, ref: [0, 1, 0] },
    ),
    { tile: bone, c: 0xff7a14, glow: 2, bone: 'head' },
  );
  c.both((side) => {
    for (let i = 0; i < 4; i++) {
      const x = 0.03 + i * 0.053,
        y = 1.15 + x * x * 2.2,
        z = 0.405 - x * x * 1.6;
      c.add(spike([x, y + 0.055, z], [x, y - 0.01, z + 0.012], 0.023, { sides: 4 }), {
        side,
        tile: bone,
        bone: 'head',
      });
      c.add(spike([x + 0.025, y - 0.055, z], [x + 0.025, y + 0.012, z + 0.012], 0.021, { sides: 4 }), {
        side,
        tile: bone,
        bone: 'head',
      });
    }
    c.add(bead(0.036), {
      side,
      tile: bone,
      c: 0xffe23a,
      glow: 2.2,
      bone: 'head',
      at: [0.12, 1.355, 0.335],
      size: [1.25, 0.75, 0.7],
      turn: [0, 0.35, 0.25],
    });
    c.spark(0, 'head', [side * 0.12, 1.355, 0.4], 0.12, 0xffa21a);
    // Swept horns ringed with ash, and ears like torn sails.
    c.add(
      tube(
        [
          [0.16, 1.5, 0.06, 0.085],
          [0.3, 1.64, 0.0, 0.078],
          [0.42, 1.8, -0.1, 0.056],
          [0.42, 2.0, -0.13, 0.03],
          [0.34, 2.14, -0.04, 0],
        ],
        { sides: 8, smooth: 2 },
      ),
      {
        side,
        tile: bone,
        c: 0x6a4a4c,
        bone: 'head',
        dye: (col, x, y) => col.multiplyScalar(0.75 + 0.35 * Math.sin(y * 62)),
      },
    );
    const ear = (u, v) => [
      0.27 + 0.42 * v + 0.02 * u,
      1.35 + 0.17 * v ** 1.5 + u * 0.1 * Math.sin(Math.PI * (0.18 + 0.82 * v)) * (1 - 0.2 * v),
      0.04 - 0.16 * v - 0.05 * (1 - u * u),
    ];
    c.add(shell(ear, { nu: 4, nv: 5, repeat: [0.4, 0.8] }), {
      side,
      tile: hide,
      c: 0xb03038,
      bone: 'head',
      dye: (col, x) => col.lerp(col.clone().setHex(0xff9a4a), Math.max(0, 0.6 - x)),
    });
    // Bat wings: a clawed strut, three fingers, and a membrane scorched through at the hem.
    const tips = [
        [1.12, 1.62],
        [1.06, 1.06],
        [0.76, 0.72],
        [0.34, 0.6],
      ],
      wrist = [0.62, 1.62, -0.42];
    c.add(
      tube(
        [
          [0.08, 0.98, -0.15, 0.045],
          [0.32, 1.28, -0.34, 0.036],
          [...wrist, 0.038],
        ],
        { sides: 6, smooth: 2 },
      ),
      { side, tile: hide, c: 0x6a2430, bone: 'wing+' },
    );
    c.add(spike(wrist, [0.58, 1.82, -0.36], 0.032), { side, tile: bone, bone: 'wing+' });
    for (let i = 0; i < 3; i++) {
      const [x, y] = tips[i];
      c.add(
        tube(
          [
            [...wrist, 0.03],
            [mix(wrist[0], x, 0.5) + 0.04, mix(wrist[1], y, 0.5) + 0.07, -0.47, 0.023],
            [x, y, -0.42, 0],
          ],
          { sides: 6, smooth: 1 },
        ),
        { side, tile: hide, c: 0x6a2430, bone: 'wing+' },
      );
    }
    const web = (u, v) => {
      const k = ((u + 1) / 2) * 3,
        i = Math.min(2, Math.floor(k)),
        f = k - i;
      const x = mix(tips[i][0], tips[i + 1][0], f),
        y = mix(tips[i][1], tips[i + 1][1], f),
        scoop = 1 - 0.3 * Math.sin(f * Math.PI);
      const from =
        u > 0.33 ? [mix(wrist[0], 0.1, (u - 0.33) / 0.67), mix(wrist[1], 0.95, (u - 0.33) / 0.67)] : wrist;
      return [
        mix(from[0], x, v * scoop),
        mix(from[1], y, v * scoop),
        -0.42 - 0.06 * Math.sin(v * 3) * Math.sin(f * 3.1) + 0.2 * Math.max(0, u - 0.33) * (1 - v),
      ];
    };
    c.add(shell(web, { nu: 18, nv: 5, repeat: [1.4, 1] }), {
      side,
      tile: hide,
      c: 0xc23a2a,
      bone: 'wing+',
      dye: (col, x, y) =>
        col.lerp(col.clone().setHex(0xff8a34), 0.55 * ease((0.95 - y) / 0.4)).multiplyScalar(0.8),
      glow: (p) => 0.12 * ease((1.0 - p.y) / 0.4),
    });
    // Wiry arms ending in hands that are more coal than flesh.
    c.add(
      tube(
        [
          [0.17, 1.02, 0, 0.085],
          [0.29, 0.92, 0.0, 0.065],
          [0.4, 0.76, 0.02, 0.055],
          [0.45, 0.6, 0.08, 0.07],
          [0.48, 0.46, 0.14, 0.055],
        ],
        { sides: 8, smooth: 2 },
      ),
      { side, tile: hide, c: skin, bone: ['chest', 'arm+', 'fore+'], soft: 0.07 },
    );
    c.add(
      tube(
        [
          [0.445, 0.63, 0.07, 0.085],
          [0.465, 0.53, 0.115, 0.075],
        ],
        { sides: 8 },
      ),
      { side, tile: gold, c: 0xc9a478, bone: 'fore+' },
    );
    c.add(rock(7, [0.075, 0.09, 0.08], { detail: 2, cuts: 8 }), {
      side,
      tile: magma,
      tri: 2.4,
      bone: 'hand+',
      at: [0.49, 0.42, 0.16],
    });
    for (let i = 0; i < 4; i++)
      c.add(
        tube(
          [
            [0.49, 0.4, 0.11 + i * 0.035, 0.026],
            [0.52 - 0.12 * (i === 0), 0.32, 0.1 + i * 0.05, 0.022],
            [0.49 - 0.12 * (i === 0), 0.22, 0.13 + i * 0.05, 0],
          ],
          { sides: 4 },
        ),
        { side, tile: magma, bone: 'hand+' },
      );
    const on = side > 0 ? 'hand+' : 'hand-';
    for (let i = 0; i < 6; i++)
      c.spark(1, on, [side * (0.49 + (hash(i) - 0.5) * 0.08), 0.36, 0.17], 0.15 + 0.05 * hash(i + 9), flame, {
        rise: 0.36,
        rate: 1.3,
        seed: i + side * 7 + 20,
      });
    c.spark(0, on, [side * 0.49, 0.4, 0.17], 0.42, 0xb8400a);
    // Goat legs.
    c.add(
      tube(
        [
          [0.11, 0.58, 0, 0.12, 0.13],
          [0.18, 0.42, 0.1, 0.1, 0.11],
          [0.2, 0.3, 0.05, 0.055],
          [0.2, 0.17, -0.07, 0.045],
          [0.2, 0.07, -0.02, 0.05],
        ],
        { sides: 8, smooth: 2 },
      ),
      { side, tile: hide, c: 0xb03a28, bone: ['hips', 'thigh+', 'shin+'], soft: 0.07 },
    );
    c.add(
      tube(
        [
          [0.2, 0.11, -0.03, 0.055, 0.06],
          [0.2, 0.0, 0.02, 0.085, 0.11],
        ],
        { sides: 8 },
      ),
      { side, tile: bone, c: 0x4a3236, bone: 'shin+' },
    );
  });
  c.add(
    tube(
      [
        [0, 0.54, -0.12, 0.05],
        [0, 0.4, -0.34, 0.036],
        [0.05, 0.46, -0.58, 0.028],
        [0.02, 0.7, -0.72, 0.022],
        [0, 0.82, -0.68, 0.016],
      ],
      { sides: 6, smooth: 3 },
    ),
    { tile: hide, c: 0xb03a28, bone: ['hips', 'tail'], soft: 0.15 },
  );
  c.add(
    shell(
      (u, v) => [
        u * 0.11 * Math.sin(Math.PI * Math.min(1, v * 1.15 + 0.08)) ** 0.8 * (1 - v * 0.55),
        0.79 + 0.24 * v,
        -0.7 + 0.12 * v,
      ],
      { nu: 4, nv: 5 },
    ),
    { tile: hide, c: 0x5a2230, bone: 'tail' },
  );
  // A tool belt stolen from the forge.
  c.add(
    tube(
      Array.from({ length: 13 }, (_, i) => [
        Math.sin(i * 0.5236) * 0.205,
        0.56,
        0.01 + Math.cos(i * 0.5236) * 0.195,
        0.022,
        0.035,
      ]),
      { sides: 6, ref: [0, 1, 0] },
    ),
    { tile: leather, bone: 'hips' },
  );
  for (const [front, seed] of [
    [1, 1],
    [-1, 5],
  ])
    c.add(
      shell(
        (u, v) => [
          u * (0.11 + 0.02 * v),
          0.55 - v * (0.27 - 0.12 * Math.abs(Math.sin((u + seed) * 5))),
          front * (0.2 + 0.03 * v),
        ],
        { nu: 8, nv: 3, repeat: [0.4, 0.5] },
      ),
      { tile: leather, c: 0xd8b0a0, bone: 'hips', sway: (p) => 0.05 * (0.56 - p.y) },
    );
  c.add(rock(3, [0.05, 0.05, 0.025], { detail: 1, cuts: 7 }), {
    tile: gold,
    tri: 3,
    bone: 'hips',
    at: [0, 0.56, 0.21],
  });
  for (let i = 0; i < 6; i++)
    c.spark(4, 'chest', [Math.sin(i * 2.4) * 0.4, 0.8, Math.cos(i * 2.4) * 0.3], 0.028, ember, {
      rise: 0.9,
      rate: 0.6,
      seed: i + 70,
    });
}
export const Imp = effigy({
  height: 2,
  burn: ember,
  joints: {
    root: [null, 0, 0, 0],
    hips: ['root', 0, 0.58, 0],
    chest: ['hips', 0, 0.8, 0],
    head: ['chest', 0, 1.1, 0.04],
    'arm+': ['chest', 0.2, 1.0, 0],
    'fore+': ['arm+', 0.4, 0.76, 0.02],
    'hand+': ['fore+', 0.48, 0.48, 0.13],
    'arm-': ['chest', -0.2, 1.0, 0],
    'fore-': ['arm-', -0.4, 0.76, 0.02],
    'hand-': ['fore-', -0.48, 0.48, 0.13],
    'wing+': ['chest', 0.08, 0.98, -0.15],
    'wing-': ['chest', -0.08, 0.98, -0.15],
    'thigh+': ['hips', 0.12, 0.54, 0.02],
    'shin+': ['thigh+', 0.2, 0.31, 0.06],
    'thigh-': ['hips', -0.12, 0.54, 0.02],
    'shin-': ['thigh-', -0.2, 0.31, 0.06],
    tail: ['hips', 0, 0.42, -0.32],
  },
  sculpt: imp,
  act({ b, t, walk, cast, since, fall, still }) {
    const g = stride(b, t, walk, { pace: 13, long: 0.7 }),
      hop = Math.abs(Math.sin(t * 3.2)),
      fling = beat(since, [0.1, -1], [0.2, 1], [0.5, 0]),
      air = Math.max(cast, 0.35 * walk);
    b.root.position.y =
      0.05 * hop * still + 0.12 * Math.abs(Math.sin(g)) * walk + 0.34 * cast + 0.04 * Math.sin(t * 9) * cast;
    b.hips.rotation.x = 0.12 + 0.2 * walk;
    b.chest.rotation.set(
      0.06 + 0.25 * fling,
      0.12 * Math.sin(g) * walk - 0.35 * fling,
      0.06 * Math.sin(t * 3.2) * still,
    );
    b.head.rotation.set(
      -0.16 - 0.12 * walk + 0.1 * Math.sin(t * 13) * cast,
      0.22 * Math.sin(t * 1.4) * still,
      0.16 * Math.sin(t * 2.3),
    );
    const flap = Math.sin(t * mix(4, 17, air));
    for (const [side, s] of [
      ['+', 1],
      ['-', -1],
    ]) {
      b['wing' + side].rotation.set(0, s * (0.35 + 0.18 * flap), s * (0.1 + mix(0.12, 0.45, air) * flap));
      b['thigh' + side].rotation.z += s * 0.08;
      b['thigh' + side].rotation.x -= 0.25 * cast;
      const throwing = side === '-' ? fling : 0;
      b['arm' + side].rotation.set(
        -0.45 +
          0.4 * Math.sin(g) * s * walk +
          0.1 * Math.sin(t * 2.6 + s) +
          2.2 * Math.min(0, throwing) -
          1.2 * Math.max(0, throwing) -
          1.7 * cast,
        0,
        s * (0.25 + 0.4 * cast),
      );
      b['fore' + side].rotation.set(
        -0.85 + 0.12 * Math.sin(t * 2.6 + s) + 0.6 * Math.max(0, throwing) - 0.2 * cast,
        0,
        0,
      );
    }
    b.tail.rotation.set(0.12 * Math.sin(t * 2.1), 0.45 * Math.sin(t * 2.7), 0);
    if (fall) {
      const k = ease(fall / 0.5);
      b.root.rotation.x = -1.45 * k;
      b.root.position.y += 0.18 * k;
      for (const [side, s] of [
        ['+', 1],
        ['-', -1],
      ]) {
        b['arm' + side].rotation.z += 1.1 * s * k;
        b['thigh' + side].rotation.x -= 0.7 * k * (1 - 0.5 * Math.sin(fall * 26));
        b['wing' + side].rotation.y = s * 0.7 * k;
      }
    }
  },
});

// Curling solid tongues of fire give the body a painted outline; the sprites only add flicker.
function lick(c, on, [x, y, z], lean, h, r, seed, hot = 0xff9a16, tipHue = 0xc41806) {
  const [lx, lz] = lean,
    curl = (hash(seed) - 0.5) * 0.36 * h;
  c.add(
    tube(
      [
        [x, y, z, r * 0.75, r * 0.7],
        [x + lx * 0.45 + curl * 0.35, y + h * 0.25, z + lz * 0.45, r, r * 0.8],
        [x + lx * 0.9 - curl * 0.4, y + h * 0.6, z + lz * 0.9, r * 0.5, r * 0.42],
        [x + lx * 0.8 + curl * 0.7, y + h, z + lz * 0.8, 0, 0],
      ],
      { sides: 6, smooth: 2, open: true },
    ),
    {
      tile: cloth,
      c: hot,
      glow: 0.95,
      bone: on,
      sway: (p) => 0.09 * Math.max(0, (p.y - y) / h) ** 1.4 * h,
      dye: (col, px, py) => col.lerp(col.clone().setHex(tipHue), ease((py - y) / (h * 0.7))),
    },
  );
}
export function fireElemental(c) {
  // Below the ribs there is only a whirl of flame.
  c.add(
    tube(
      [
        [0, 0.1, 0, 0.1],
        [0.05, 0.35, 0, 0.24],
        [-0.03, 0.7, 0, 0.33],
        [0.02, 1.05, 0, 0.4],
        [0, 1.45, 0, 0.5, 0.42],
        [0, 1.85, 0, 0.46, 0.38],
        [0, 2.1, 0, 0.25, 0.22],
      ],
      { sides: 10, smooth: 2 },
    ),
    {
      tile: cloth,
      c: 0xff7a10,
      glow: 0.8,
      bone: ['tail', 'waist', 'chest'],
      soft: 0.3,
      sway: (p) => 0.05 * ease(1.6 - p.y),
      dye: (col, x, y, z) =>
        col.lerp(col.clone().setHex(0xb01804), 0.55 + 0.45 * Math.sin(Math.atan2(x, z) * 3 + y * 7)),
    },
  );
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      y = 0.2 + (i / 15) * 0.95,
      r = 0.16 + y * 0.22;
    lick(
      c,
      y < 0.55 ? 'tail' : 'waist',
      [Math.sin(a) * r, y, Math.cos(a) * r],
      [Math.sin(a) * 0.26, Math.cos(a) * 0.26],
      0.75 + 0.35 * hash(i),
      0.105,
      i,
    );
  }
  for (let i = 0; i < 10; i++) {
    const a = Math.PI + (i - 4.5) * 0.42;
    lick(
      c,
      'chest',
      [Math.sin(a) * 0.36, 1.85, Math.cos(a) * 0.3],
      [Math.sin(a) * 0.35, Math.cos(a) * 0.4 - 0.1],
      0.75 + 0.4 * hash(i + 3),
      0.15,
      i + 20,
    );
  }
  // Cooling slabs of basalt ride on the fire like armour.
  const slabs = [
    [
      [0.25, 1.78, 0.3],
      [0.27, 0.25, 0.14],
      [0.1, 0.45, 0.12],
    ],
    [
      [0.19, 1.4, 0.34],
      [0.18, 0.17, 0.11],
      [0.1, 0.35, -0.1],
    ],
    [
      [0.33, 1.62, -0.27],
      [0.27, 0.32, 0.14],
      [0, -0.5, 0.1],
    ],
    [
      [0.17, 1.1, 0.33],
      [0.13, 0.14, 0.09],
      [0.1, 0.4, 0.2],
    ],
  ];
  c.both((side) => {
    slabs.forEach(([at, size, turn], i) =>
      c.add(rock(i * 5 + 2, size, { detail: i ? 1 : 2, cuts: 10 }), {
        side,
        tile: magma,
        tri: 0.95,
        bone: i === 3 ? 'waist' : 'chest',
        at,
        turn,
        soft: 0.2,
      }),
    );
    c.add(rock(31, [0.36, 0.28, 0.35], { cuts: 12, detail: 2 }), {
      side,
      tile: magma,
      tri: 0.9,
      bone: 'chest',
      at: [0.72, 2.0, -0.02],
      turn: [0, 0, -0.35],
    });
    for (const [x, y, z, h, tilt] of [
      [0.62, 2.18, 0.05, 0.42, -0.25],
      [0.82, 2.14, -0.1, 0.52, -0.6],
      [0.7, 2.16, -0.22, 0.36, -0.35],
    ])
      c.add(rock(x * 50, [0.09, h * 0.55, 0.1], { cuts: 8, detail: 1, deep: 0.55 }), {
        side,
        tile: magma,
        tri: 1.3,
        bone: 'chest',
        at: [x, y + h * 0.3, z],
        turn: [z, 0, tilt],
      });
    const on = side > 0 ? '+' : '-';
    // Arms of fire inside iron bracers, and fists of half-set lava.
    c.add(
      tube(
        [
          [0.7, 1.95, 0, 0.2],
          [0.88, 1.65, 0.02, 0.165],
          [0.98, 1.38, 0.06, 0.15],
          [1.04, 1.05, 0.14, 0.17],
          [1.06, 0.9, 0.18, 0.16],
        ],
        { sides: 8, smooth: 2 },
      ),
      {
        side,
        tile: cloth,
        c: 0xff8412,
        glow: 0.85,
        bone: ['arm+', 'fore+'],
        soft: 0.12,
        sway: 0.012,
        dye: (col, x, y, z) => col.lerp(col.clone().setHex(0xd82a08), 0.5 + 0.5 * Math.sin(y * 17 + z * 9)),
      },
    );
    const bracer = (u, v) => {
      const a = Math.PI / 2 + u * Math.PI,
        r = mix(0.27, 0.235, v) + 0.03 * Math.abs(v - 0.5);
      return [1.0 + 0.055 * v + Math.sin(a) * r, 1.42 - 0.42 * v, 0.06 + 0.1 * v + Math.cos(a) * r];
    };
    c.add(shell(bracer, { nu: 14, nv: 3, thick: 0.05, repeat: [2, 1] }), {
      side,
      tile: plate,
      c: 0xe8d0c8,
      bone: 'fore+',
    });
    for (const v of [0, 0.5, 1])
      c.add(
        piping((u) => bracer(u, v), v === 0.5 ? 0.024 : 0.036, { nu: 14, hem: true, sides: 4 }),
        { side, tile: gold, c: 0xe0c0a0, bone: 'fore+' },
      );
    for (let i = 0; i < 4; i++)
      c.add(
        spike([1.27 - i * 0.02, 1.25, -0.06 + i * 0.1], [1.44 - i * 0.02, 1.32, -0.09 + i * 0.12], 0.045, {
          sides: 6,
        }),
        { side, tile: rust, bone: 'fore+' },
      );
    c.add(rock(17, [0.24, 0.24, 0.26], { cuts: 12, detail: 2 }), {
      side,
      tile: magma,
      tri: 1.1,
      bone: 'hand+',
      at: [1.08, 0.72, 0.24],
    });
    for (let i = 0; i < 4; i++)
      c.add(rock(i + 40, [0.075, 0.13, 0.085], { cuts: 8, detail: 1 }), {
        side,
        tile: magma,
        tri: 1.6,
        bone: 'hand+',
        at: [1.05 - 0.02 * i, 0.55, 0.1 + i * 0.105],
        turn: [0.2, 0, 0.35],
      });
    c.add(rock(45, [0.085, 0.14, 0.09], { cuts: 8, detail: 1 }), {
      side,
      tile: magma,
      tri: 1.6,
      bone: 'hand+',
      at: [0.86, 0.66, 0.34],
      turn: [0.5, 0, 0.7],
    });
    for (let i = 0; i < 4; i++)
      lick(
        c,
        'fore' + on,
        [side * (1.0 + 0.1 * Math.sin(i * 2)), 1.4, -0.02 + 0.08 * Math.cos(i * 2)],
        [side * 0.22, -0.18],
        0.42 + 0.2 * hash(i),
        0.1,
        i + 50,
      );
    for (let i = 0; i < 6; i++)
      c.spark(
        1,
        'hand' + on,
        [side * (1.08 + (hash(i) - 0.5) * 0.42), 0.66, 0.24 + (hash(i + 5) - 0.5) * 0.42],
        0.19,
        flame,
        { rise: 0.75, rate: 1.1, seed: i + 7 * side + 100 },
      );
    c.spark(0, 'hand' + on, [side * 1.08, 0.72, 0.26], 0.65, 0x902a04);
    for (let i = 0; i < 4; i++)
      c.spark(1, 'chest', [side * (0.4 + 0.12 * i), 2.1, -0.1], 0.3, flame, {
        rise: 0.9,
        rate: 0.9,
        seed: i + 9 * side + 130,
      });
  });
  // An iron collar, broken when the fire refused its master.
  const collar = Array.from({ length: 17 }, (_, i) => {
    const a = -2.4 + i * 0.3;
    return [Math.sin(a) * 0.36, 2.06 - 0.07 * Math.cos(a), Math.cos(a) * 0.31 + 0.02, 0.05, 0.065];
  });
  c.add(tube(collar, { sides: 6, ref: [0, 1, 0] }), { tile: rust, bone: 'chest' });
  for (let i = 0; i < 5; i++)
    c.add(
      tube(
        [
          [0.02 * (i % 2), 1.95 - i * 0.09, 0.4 + 0.012 * i, 0.018 + 0.02 * (i % 2)],
          [0.02 * (i % 2), 1.85 - i * 0.09, 0.405 + 0.012 * i, 0.018 + 0.02 * (i % 2)],
        ],
        { sides: 6 },
      ),
      { tile: rust, bone: 'chest' },
    );
  // The head is a cracked basalt mask with the furnace showing through.
  const mask = gouge(
    0.03,
    meld(
      0.06,
      ball(0, 0.02, -0.02, 0.25, 0.28, 0.24),
      limb(0, 0.05, 0.22, 0.22, 0.15, 0.12, 0.06, 0.045),
      limb(0, -0.2, 0.12, 0, -0.3, 0.17, 0.12, 0.06),
      limb(0.2, -0.02, 0.1, 0.13, -0.2, 0.16, 0.055, 0.045),
    ),
    ball(0.11, 0.015, 0.25, 0.08, 0.042, 0.14),
    limb(0, -0.165, 0.27, 0.12, -0.13, 0.22, 0.04, 0.028),
  );
  c.add(() => carve(mask, 0.052, [0.3, -0.4, 0.34, -0.3, 0.34]), {
    tile: magma,
    tri: 1.25,
    c: 0xb0a0a0,
    bone: 'head',
    at: [0, 2.4, 0.12],
    size: 1.1,
  });
  c.add(bead(0.215), {
    tile: bone,
    c: 0xff9a1c,
    glow: 1.6,
    bone: 'head',
    at: [0, 2.39, 0.13],
    size: [1, 1.05, 0.98],
  });
  for (const s of [1, -1]) {
    c.add(bead(0.04), {
      tile: bone,
      c: 0xfff0a0,
      glow: 2.6,
      bone: 'head',
      at: [s * 0.12, 2.415, 0.335],
      size: [1.5, 0.7, 0.8],
    });
    c.spark(0, 'head', [s * 0.12, 2.415, 0.42], 0.2, 0xff9a1a);
    c.add(
      tube(
        [
          [s * 0.17, 2.6, 0.12, 0.08],
          [s * 0.34, 2.72, 0.1, 0.075],
          [s * 0.46, 2.94, 0.1, 0.045],
          [s * 0.42, 3.14, 0.16, 0],
        ],
        { sides: 6, smooth: 2 },
      ),
      { tile: magma, bone: 'head' },
    );
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7;
    lick(
      c,
      'head',
      [Math.sin(a) * 0.14, 2.56, Math.cos(a) * 0.13 + 0.04],
      [Math.sin(a) * 0.13, Math.cos(a) * 0.1 - 0.22],
      0.62 + 0.32 * hash(i + 60),
      0.12,
      i + 70,
    );
  }
  for (let i = 0; i < 6; i++)
    c.spark(1, 'head', [(hash(i) - 0.5) * 0.3, 2.65, (hash(i + 4) - 0.5) * 0.2], 0.21, flame, {
      rise: 0.9,
      rate: 1.0,
      seed: i + 160,
    });
  for (let i = 0; i < 10; i++)
    c.spark(
      1,
      'tail',
      [Math.sin(i * 2.4) * 0.3, 0.3 + 0.4 * hash(i), Math.cos(i * 2.4) * 0.4],
      0.24,
      i % 3 ? flame : 0xffa01c,
      { rise: 0.9, rate: 0.8, seed: i + 180 },
    );
  for (let i = 0; i < 12; i++)
    c.spark(4, 'chest', [Math.sin(i * 2.4) * 0.7, 1.3 + hash(i), Math.cos(i * 2.4) * 0.5], 0.04, ember, {
      rise: 1.6,
      rate: 0.5,
      seed: i + 200,
    });
  c.spark(0, 'waist', [0, 0.8, 0], 0.8, 0x7a2404);
  for (let i = 0; i < 9; i++)
    c.spark(1, 'spell', [Math.sin(i * 2.4) * 0.8, 0.1, Math.cos(i * 2.4) * 0.8], 0.3, 0xff8a1a, {
      rise: 1.3,
      rate: 1.4,
      seed: i + 220,
    });
}
export const blaze = {
  burn: ember,
  height: 3.2,
  finish: { ground: 0.75 },
  joints: {
    root: [null, 0, 0, 0],
    tail: ['root', 0, 0.2, 0],
    waist: ['root', 0, 0.8, 0],
    chest: ['waist', 0, 1.45, 0],
    head: ['chest', 0, 2.12, 0.05],
    'arm+': ['chest', 0.68, 2.0, 0],
    'fore+': ['arm+', 0.97, 1.42, 0.05],
    'hand+': ['fore+', 1.07, 0.9, 0.18],
    'arm-': ['chest', -0.68, 2.0, 0],
    'fore-': ['arm-', -0.97, 1.42, 0.05],
    'hand-': ['fore-', -1.07, 0.9, 0.18],
    spell: ['root', 0, 0.1, 0],
  },
  act({ b, t, walk, cast, since, fall }) {
    const roll = Math.sin(t * 2.4),
      slam = beat(since, [0.12, -1], [0.23, 1], [0.34, 0.85], [0.54, 0]);
    b.root.position.y = 0.06 + 0.05 * roll + 0.12 * cast;
    b.root.rotation.x = 0.16 * walk;
    b.tail.position.set(0.09 * Math.sin(t * 2.9), b.tail.home.y, 0.07 * Math.cos(t * 2.3) - 0.35 * walk);
    b.waist.rotation.set(0.04 * roll + 0.2 * slam, 0.12 * Math.sin(t * 1.3), 0.05 * Math.sin(t * 1.9));
    b.chest.rotation.set(
      0.04 + 0.25 * slam - 0.12 * cast,
      0.1 * Math.sin(t * 1.1),
      -0.05 * Math.sin(t * 1.9),
    );
    b.chest.scale.setScalar(1 + 0.02 * Math.sin(t * 4) + 0.06 * cast);
    b.head.rotation.set(-0.02 + 0.12 * slam - 0.1 * cast, 0.18 * Math.sin(t * 0.8), 0.06 * Math.sin(t * 1.7));
    for (const [side, s] of [
      ['+', 1],
      ['-', -1],
    ]) {
      const lag = Math.sin(t * 2 + s * 1.2);
      b['arm' + side].rotation.set(
        -0.22 +
          0.08 * lag +
          2.1 * Math.min(0, slam) -
          0.7 * Math.max(0, slam) -
          0.3 * cast +
          0.2 * Math.sin(t * 7) * s * walk,
        0,
        s * (0.08 + 0.05 * lag + 0.75 * cast),
      );
      b['fore' + side].rotation.set(-0.4 + 0.1 * lag + 0.35 * Math.max(0, slam) - 0.5 * cast, 0, -0.2 * s);
      b['hand' + side].rotation.x = 0.1 * lag;
    }
    b.spell.scale.setScalar(Math.max(0.001, cast));
    if (fall) {
      // The fire sinks and the stones it was holding fall in a heap.
      const k = ease(fall / 0.7);
      b.waist.position.y -= 0.65 * k;
      b.chest.position.y -= 0.5 * k;
      b.head.position.y -= 0.7 * k;
      b.head.position.z += 0.4 * k;
      b.head.rotation.x += 1.1 * k;
      for (const [side, s] of [
        ['+', 1],
        ['-', -1],
      ]) {
        b['arm' + side].position.y -= 0.35 * k;
        b['fore' + side].position.y -= 0.35 * k;
        b['arm' + side].rotation.z += s * 0.35 * k;
      }
    }
  },
};
export const FireElemental = effigy({ ...blaze, sculpt: fireElemental });
