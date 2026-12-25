import { tube, shell, carve, ball, limb, meld, gouge, ease, mix, hash } from './carving.js';
import { paint } from './monsterpaint.js';
import { effigy, beat, stride, spike, skull, bead } from './effigy.js';

const { gold, bone, bark, leaf, hide, rust } = paint;
const ember = 0xff8a1f,
  flame = 0xff6a12;

// A spray of painted oak leaves, dished outward from the crown so the canopy shades as one soft mass.
function spray(c, [x, y, z], r, seed, centre, on, tint = 0xffffff) {
  const [dx, dy, dz] = [x - centre[0], y - centre[1], z - centre[2]],
    yaw = Math.atan2(dx, dz) + (hash(seed) - 0.5) * 0.9,
    pitch = -Math.atan2(dy, Math.hypot(dx, dz)) * 0.75 + (hash(seed + 3) - 0.5) * 0.5;
  const card = (u, v) => [u * r, (0.5 - v) * 2 * r, -0.3 * r * (u * u + (2 * v - 1) ** 2)];
  c.add(shell(card, { nu: 2, nv: 2 }), {
    tile: leaf,
    bone: on,
    at: [x, y, z],
    turn: [pitch, yaw, hash(seed + 7) * 6],
    c: tint,
    sway: 0.022,
    glow: 0.14,
  });
}

function rootwalker(c) {
  // A split trunk leaning over its own roots. The bark has cracked into a face, with a coal fire behind it.
  const trunk = gouge(
    0.05,
    meld(
      0.13,
      limb(0, 0.86, -0.02, 0, 1.45, -0.04, 0.4, 0.36),
      limb(0, 1.45, -0.04, 0, 2.2, 0.06, 0.38, 0.46),
      limb(0.3, 2.1, 0.0, 0.62, 2.18, 0.0, 0.25, 0.22),
      limb(0.24, 1.05, 0, 0.34, 0.72, 0, 0.22, 0.2),
      limb(0, 2.2, 0.06, 0, 2.52, -0.08, 0.36, 0.2),
      // Brow boughs, a hooked nose, cheeks and a heavy lower lip.
      limb(0.05, 2.0, 0.5, 0.36, 2.16, 0.36, 0.1, 0.07),
      limb(0, 2.02, 0.48, 0, 1.78, 0.63, 0.06, 0.09),
      limb(0.24, 1.74, 0.42, 0.33, 1.52, 0.3, 0.09, 0.06),
      limb(0, 1.36, 0.42, 0.24, 1.45, 0.34, 0.09, 0.07),
      limb(0, 1.32, 0.4, 0, 1.08, 0.44, 0.08, 0.03),
    ),
    ball(0.175, 1.93, 0.53, 0.1, 0.07, 0.14),
    limb(0, 1.56, 0.52, 0.19, 1.62, 0.44, 0.055, 0.035),
    ball(0, 2.62, -0.02, 0.17, 0.2, 0.17),
  );
  c.add(() => carve(trunk, 0.066, [0.92, 0.46, 2.76, -0.56, 0.78]), {
    tile: bark,
    tri: 0.85,
    c: 0xf2dccc,
    bone: ['trunk', 'top'],
    soft: 0.35,
    dye: (col, x, y, z) => {
      const eye = Math.hypot((Math.abs(x) - 0.175) / 1.3, (y - 1.93) * 1.1, (z - 0.47) * 0.5),
        maw = Math.hypot(Math.max(0, Math.abs(x) - 0.15), y - 1.58 - Math.abs(x) * 0.25, (z - 0.46) * 0.4);
      col.multiplyScalar(mix(0.08, 1, ease((Math.min(eye - 0.045, maw - 0.02) + 0.01) / 0.05)));
      // Moss gathers wherever rain would.
      if (y > 2.12) col.lerp(col.clone().setHex(0x7fa04a), ease((y - 2.12) / 0.4) * 0.55);
    },
  });
  for (const s of [1, -1]) {
    c.add(bead(0.052), {
      tile: bone,
      c: ember,
      glow: 2.4,
      bone: 'top',
      at: [s * 0.17, 1.925, 0.45],
      size: [1.35, 0.8, 0.8],
    });
    c.spark(0, 'top', [s * 0.17, 1.93, 0.5], 0.2, flame);
  }
  c.add(
    tube(
      [
        [-0.19, 1.62, 0.4, 0.02],
        [-0.08, 1.57, 0.44, 0.042],
        [0.08, 1.57, 0.44, 0.042],
        [0.19, 1.62, 0.4, 0.02],
      ],
      { sides: 6 },
    ),
    { tile: bone, c: flame, glow: 1.7, bone: 'top' },
  );
  c.spark(0, 'top', [0, 1.57, 0.52], 0.3, 0xd84a0c);
  for (const [x, y, d] of [
    [-0.13, 1.66, -1],
    [-0.04, 1.63, -1],
    [0.07, 1.63, -1],
    [0.15, 1.67, -1],
    [-0.09, 1.49, 1],
    [0.03, 1.47, 1],
    [0.12, 1.51, 1],
  ])
    c.add(
      spike([x, y, 0.5 - Math.abs(x) * 0.3], [x + 0.01, y + d * 0.1, 0.535 - Math.abs(x) * 0.3], 0.028, {
        sides: 4,
      }),
      { tile: bark, c: 0xe8c8a0, bone: 'top' },
    );
  // Broken heartwood around the crown.
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7,
      [s, k] = [Math.sin(a), Math.cos(a)];
    c.add(
      spike([s * 0.24, 2.46, k * 0.24 - 0.04], [s * 0.31, 2.78 + 0.26 * hash(i + 2), k * 0.31 - 0.08], 0.1, {
        sides: 6,
      }),
      { tile: bark, c: 0xd8b890, bone: 'top' },
    );
  }
  const hub = [0, 2.7, -0.1];
  const boughs = [
    [
      [0.1, 2.42, -0.1, 0.14],
      [0.45, 2.8, -0.12, 0.1],
      [0.86, 2.98, 0.02, 0.06],
      [1.2, 3.2, 0.05, 0],
    ],
    [
      [-0.1, 2.42, -0.1, 0.14],
      [-0.42, 2.84, -0.2, 0.1],
      [-0.84, 3.04, -0.12, 0.055],
      [-1.16, 3.08, 0, 0],
    ],
    [
      [0, 2.42, -0.18, 0.13],
      [0.06, 2.85, -0.48, 0.09],
      [0, 3.1, -0.85, 0.05],
      [0.12, 3.35, -1.0, 0],
    ],
    [
      [0, 2.5, -0.02, 0.12],
      [-0.1, 2.95, 0.12, 0.08],
      [0.1, 3.3, 0.32, 0.045],
      [0.02, 3.6, 0.36, 0],
    ],
  ];
  boughs.forEach((path) =>
    c.add(tube(path, { sides: 8, smooth: 2, grain: 1.2 }), { tile: bark, c: 0xdcc4b8, bone: 'top' }),
  );
  let n = 0;
  for (const path of boughs)
    for (const [i, count] of [
      [1, 6],
      [2, 15],
      [3, 12],
    ])
      for (let k = 0; k < count; k++) {
        const [x, y, z] = path[i],
          a = n * 2.4,
          far = 0.16 + 0.36 * hash(n + 40),
          at = [x + Math.cos(a) * far, y + 0.3 * Math.sin(n * 1.7) + 0.08, z + Math.sin(a) * far];
        // Every third tuft hangs on a twig of its own, so that branch shows between the leaves.
        if (n % 3 === 0)
          c.add(
            tube([
              [x, y, z, 0.03], [(x + at[0]) / 2, (y + at[1]) / 2 + 0.05, (z + at[2]) / 2, 0.02],
              [...at, 0.006],
            ], {
              sides: 4,
            }),
            { tile: bark, c: 0xb89a90, bone: 'top' },
          );
        spray(c, at, 0.17 + 0.09 * hash(n), n++, hub, 'top', [0xffd0b0, 0xffe0a0, 0xf0b8a0, 0xffc890][n % 4]);
      }
  c.both((side) => {
    // One continuous gnarled arm, then claws of splintered twig.
    c.add(
      tube(
        [
          [0.52, 2.16, 0, 0.23],
          [0.78, 2.08, 0.02, 0.19],
          [0.96, 1.8, 0.04, 0.135],
          [1.04, 1.52, 0.08, 0.165],
          [1.08, 1.3, 0.14, 0.12],
          [1.12, 1.02, 0.22, 0.15],
          [1.13, 0.84, 0.27, 0.13],
        ],
        { sides: 10, smooth: 2, grain: 1.1 },
      ),
      { side, tile: bark, c: 0xf2dccc, bone: ['top', 'arm+', 'fore+', 'hand+'], soft: 0.14 },
    );
    for (let i = 0; i < 4; i++) {
      const z = 0.14 + i * 0.09,
        out = i === 0 ? -0.16 : 0.03 * i;
      c.add(
        tube(
          [
            [1.13, 0.86, 0.2 + i * 0.04, 0.062],
            [1.15 + out, 0.62, z, 0.05],
            [1.12 + out, 0.45, z + 0.07, 0.042],
            [1.02 + out * 0.5, 0.26 + 0.03 * i, z + 0.12, 0],
          ],
          { sides: 6, smooth: 1, grain: 1.6 },
        ),
        { side, tile: bark, c: 0xd0b4a8, bone: 'hand+' },
      );
    }
    c.add(
      tube(
        [
          [0.86, 1.98, -0.06, 0.07],
          [1.12, 2.16, -0.16, 0.05],
          [1.26, 2.42, -0.14, 0.03],
          [1.42, 2.56, -0.1, 0],
        ],
        { sides: 6, smooth: 1, grain: 1.4 },
      ),
      { side, tile: bark, c: 0xdcc4b8, bone: 'arm+' },
    );
    for (let i = 0; i < 11; i++)
      spray(
        c,
        [1.1 + 0.035 * i, 2.2 + 0.05 * i, -0.14 + 0.34 * (hash(i * 3 + side) - 0.5)],
        0.11 + 0.06 * hash(i),
        i + 60,
        [0.8, 2, -0.1],
        side > 0 ? 'arm+' : 'arm-',
      );
    c.add(spike([1.02, 1.5, 0], [1.16, 1.66, -0.28], 0.08), { side, tile: bark, c: 0xd8b890, bone: 'fore+' });
    // Legs of twisted root that splay into toes.
    c.add(
      tube(
        [
          [0.28, 0.98, 0, 0.23, 0.25],
          [0.37, 0.72, 0.05, 0.2],
          [0.4, 0.48, 0.05, 0.16],
          [0.42, 0.24, -0.01, 0.2],
          [0.43, 0.1, 0, 0.23, 0.22],
        ],
        { sides: 10, smooth: 2, grain: 1.1 },
      ),
      { side, tile: bark, c: 0xe0c8bc, bone: ['trunk', 'thigh+', 'shin+'], soft: 0.12 },
    );
    for (let i = 0; i < 6; i++) {
      const a = -1.0 + i * 0.68,
        [s, k] = [Math.sin(a), Math.cos(a)],
        r = 0.42 + 0.14 * hash(i + 4) + 0.1 * (k > 0.5);
      c.add(
        tube(
          [
            [0.43 + s * 0.08, 0.26, k * 0.08, 0.1],
            [0.43 + s * 0.24, 0.12, k * 0.24, 0.085],
            [0.43 + s * r, 0.045, k * r, 0.05],
            [0.43 + s * (r + 0.16), 0.0, k * (r + 0.16), 0],
          ],
          { sides: 6, smooth: 1, grain: 1.4 },
        ),
        { side, tile: bark, c: 0xc4a8a0, bone: 'shin+' },
      );
    }
  });
  // Shelf fungus and hanging moss.
  for (const [x, y, z, r] of [
    [0.36, 1.2, 0.16, 0.13],
    [0.39, 1.05, 0.1, 0.1],
    [-0.42, 2.36, 0.12, 0.12],
    [-0.34, 1.35, 0.2, 0.09],
  ])
    c.add(
      tube(
        [
          [x, y - 0.02, z, r * 0.4],
          [x, y, z, r],
          [x, y + 0.035, z, r * 0.85],
          [x, y + 0.055, z, 0],
        ],
        { sides: 10 },
      ),
      { tile: hide, c: 0xe89a4a, bone: y > 1.7 ? 'top' : 'trunk' },
    );
  for (const [x, y, z, l] of [
    [0.5, 1.98, 0.14, 0.5],
    [-0.56, 2.0, 0.12, 0.62],
    [-0.34, 2.0, -0.4, 0.55],
    [0.3, 2.0, -0.4, 0.7],
  ])
    c.add(
      shell(
        (u, v) => [
          x + u * 0.12 * (1 - v * 0.8),
          y - v * l * (1 - 0.3 * Math.abs(u)),
          z + 0.03 * Math.cos(u * 6),
        ],
        { nu: 4, nv: 4 },
      ),
      { tile: paint.fur, c: 0x86a03e, bone: 'top', sway: (p) => 0.05 * (y - p.y) },
    );
  for (let i = 0; i < 5; i++)
    c.spark(4, 'top', [Math.sin(i * 2.4) * 0.3, 1.8, 0.5], 0.03, ember, {
      rise: 1.3,
      rate: 0.35,
      seed: i + 5,
    });
  for (let i = 0; i < 6; i++)
    c.spark(4, 'spell', [Math.sin(i * 2.4) * 0.6, 0.1, 0.7 + Math.cos(i * 2.4) * 0.4], 0.05, 0xa8ff5a, {
      rise: 1.5,
      rate: 0.9,
      seed: i + 15,
    });
}
export const Rootwalker = effigy({
  burn: ember,
  height: 3.6,
  joints: {
    root: [null, 0, 0, 0],
    trunk: ['root', 0, 0.9, 0],
    top: ['trunk', 0, 1.5, 0],
    'arm+': ['top', 0.62, 2.14, 0],
    'fore+': ['arm+', 1.02, 1.56, 0.08],
    'hand+': ['fore+', 1.13, 0.88, 0.25],
    'arm-': ['top', -0.62, 2.14, 0],
    'fore-': ['arm-', -1.02, 1.56, 0.08],
    'hand-': ['fore-', -1.13, 0.88, 0.25],
    'thigh+': ['trunk', 0.3, 0.92, 0],
    'shin+': ['thigh+', 0.4, 0.48, 0.05],
    'thigh-': ['trunk', -0.3, 0.92, 0],
    'shin-': ['thigh-', -0.4, 0.48, 0.05],
    spell: ['root', 0, 0.1, 0.7],
  },
  sculpt: rootwalker,
  act({ b, t, walk, cast, since, fall }) {
    const g = stride(b, t, walk, { pace: 5.6, long: 0.42 }),
      creak = Math.sin(t * 1.2),
      smash = beat(since, [0.13, -1], [0.25, 1], [0.36, 0.9], [0.56, 0]);
    b.root.position.y = 0.05 * Math.abs(Math.cos(g)) * walk;
    b.trunk.rotation.set(
      0.05 + 0.26 * Math.max(0, smash) + 0.14 * Math.min(0, smash),
      0.12 * Math.sin(g) * walk,
      0.07 * Math.sin(g) * walk + 0.015 * creak,
    );
    b.top.rotation.set(
      0.06 + 0.02 * creak + 0.3 * smash - 0.12 * cast,
      0.05 * Math.sin(t * 0.6),
      0.03 * Math.sin(t * 0.9),
    );
    for (const [side, s] of [
      ['+', 1],
      ['-', -1],
    ]) {
      b['arm' + side].rotation.set(
        -0.16 +
          0.34 * Math.sin(g) * s * walk +
          2.1 * Math.min(0, smash) -
          0.75 * Math.max(0, smash) -
          0.5 * cast,
        0,
        s * (0.03 * creak + 0.05 + 0.4 * cast),
      );
      b['fore' + side].rotation.set(
        -0.32 + 0.05 * Math.sin(t * 1.2 + s) + 0.3 * Math.min(0, smash) - 0.2 * cast,
        0,
        -0.16 * s,
      );
      b['hand' + side].rotation.x = 0.1 * Math.sin(t * 1.6 + s) + 0.6 * cast;
    }
    b.spell.scale.setScalar(Math.max(0.001, cast));
    if (fall) {
      // Timber: it hesitates, then goes over backwards.
      const k = ease(fall / 0.75) ** 1.4;
      b.root.rotation.x = -1.35 * k;
      b.root.position.y += 0.25 * k;
      for (const s of ['+', '-']) b['arm' + s].rotation.x -= 0.9 * k;
    }
  },
});

function wisp(c) {
  const pale = 0x9ffcff;
  // A drowned face made of light, glaring out of its own fire.
  skull(c, {
    at: [0, 1.32, 0.05],
    size: 1.16,
    bone: 'core',
    eye: 0xb8f6ff,
    tint: 0x3f9fe0,
    halo: 0.12,
    glow: 2.6,
    fine: 0.036,
  });
  // A mane of soft flame sweeps back from the brow: flat cards that thin out to nothing at the tip.
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      r = 0.15 + 0.05 * (i % 3),
      [s, k] = [Math.sin(a), Math.cos(a)],
      up = 0.6 + 0.5 * hash(i) + 0.3 * Math.max(0, k),
      wide = 0.13 + 0.05 * hash(i + 9);
    c.veil(
      (u, v) => [
        s * (r + 0.16 * Math.sin(v * 2.4)) + k * u * wide * (1 - 0.7 * v),
        1.36 + k * r * 0.9 + up * v,
        -0.08 - 0.62 * up * v * v - s * u * wide * (1 - 0.7 * v),
      ],
      'core',
      [0x1f7be0, 0x35c4f0, 0x9ff4ff][i % 3],
      { seed: i + 80, sway: 0.13, nu: 2, nv: 7 },
    );
  }
  // What is left of the lantern that drowned with it: bent hoops, a hook and a broken chain.
  const hoop = (r, n) =>
    Array.from({ length: n + 1 }, (_, i) => [
      Math.sin((i / n) * 5.4) * r,
      0.02 * Math.sin(i),
      Math.cos((i / n) * 5.4) * r,
      0.03,
      0.045,
    ]);
  c.add(tube(hoop(0.62, 18), { sides: 6, ref: [0, 1, 0] }), {
    tile: rust,
    c: 0xb8b0c0,
    bone: 'ring',
    at: [0, 0.98, -0.02],
    turn: [0.16, 0.6, 0.12],
  });
  c.add(tube(hoop(0.44, 16), { sides: 6, ref: [0, 1, 0] }), {
    tile: gold,
    c: 0xb8a890,
    bone: 'loop',
    at: [0, 0.74, -0.05],
    turn: [-0.24, 2.4, -0.2],
  });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.18 + 0.4;
    c.add(
      spike(
        [Math.sin(a) * 0.61, 0.98, Math.cos(a) * 0.61],
        [Math.sin(a) * 0.72, 1.2 + 0.1 * hash(i), Math.cos(a) * 0.72],
        0.035,
      ),
      { tile: rust, bone: 'ring' },
    );
  }
  for (let i = 0; i < 7; i++)
    c.add(
      tube(
        [
          [-0.44, 0.7 - i * 0.075, 0.0, 0.012 + 0.016 * (i % 2)],
          [-0.445, 0.62 - i * 0.075, 0.0, 0.012 + 0.016 * (i % 2)],
        ],
        { sides: 6 },
      ),
      { tile: rust, bone: 'loop', sway: 0.01 * i },
    );
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7,
      [s, k] = [Math.sin(a), Math.cos(a)],
      len = 0.85 + 0.35 * hash(i);
    c.veil(
      (u, v) => [
        s * (0.16 + 0.12 * Math.sin(v * 2.6)) + k * u * 0.13 * (1 - 0.4 * v),
        1.2 - len * v,
        k * (0.14 + 0.1 * Math.sin(v * 2.6)) - 0.3 * v * v - s * u * 0.13,
      ],
      ['core', 'tail', 'tip'],
      i % 2 ? 0x4fd6ff : 0x3a7dff,
      { seed: i, sway: 0.24, nv: 9, soft: 0.25 },
    );
  }
  c.spark(0, 'core', [0, 1.35, -0.1], 0.95, 0x1c6fb0);
  for (let i = 0; i < 20; i++)
    c.spark(
      1,
      'core',
      [Math.sin(i * 2.4) * 0.25, 1.38 + 0.16 * Math.cos(i * 2.4), -0.14 - 0.12 * hash(i)],
      0.2 + 0.14 * hash(i + 3),
      [0x1f7fff, 0x2fd8e8, 0x1c5fd8][i % 3],
      { rise: 0.8, rate: 0.7, seed: i },
    );
  for (let i = 0; i < 10; i++)
    c.spark(4, 'ring', [Math.sin(i * 2.4) * 0.6, 0.8 + hash(i) * 0.5, Math.cos(i * 2.4) * 0.6], 0.035, pale, {
      rise: 0.6,
      rate: 0.35,
      seed: i + 30,
    });
  for (let i = 0; i < 6; i++)
    c.spark(1, 'spell', [Math.sin(i) * 0.08, 0.98, 0.66], 0.15, 0x24b4f0, {
      rise: 0.2,
      rate: 1.6,
      seed: i + 50,
    });
  c.spark(0, 'spell', [0, 1.02, 0.66], 0.42, 0x2474c0);
}
export const Wisp = effigy({
  height: 2.3,
  joints: {
    root: [null, 0, 0, 0],
    core: ['root', 0, 1.25, 0],
    jaw: ['core', 0, 1.24, 0.05],
    tail: ['core', 0, 0.85, -0.05],
    tip: ['tail', 0, 0.5, -0.15],
    ring: ['core', 0, 0.98, 0],
    loop: ['core', 0, 0.74, 0],
    spell: ['core', 0, 1.0, 0.66],
  },
  sculpt: wisp,
  act({ b, t, walk, cast, since, fall }) {
    const bob = Math.sin(t * 2.1),
      dart = beat(since, [0.1, -0.6], [0.2, 1], [0.5, 0]);
    b.root.position.set(0.09 * Math.sin(t * 1.3), 0.22 + 0.13 * bob, 0.35 * dart);
    b.core.rotation.set(
      -0.16 + 0.22 * walk + 0.3 * dart - 0.2 * cast,
      0.16 * Math.sin(t * 0.8),
      0.1 * Math.sin(t * 1.4),
    );
    b.jaw.rotation.x = 0.14 + 0.07 * bob + 0.5 * Math.max(cast, dart, 0);
    b.tail.rotation.set(0.12 + 0.5 * walk + 0.12 * Math.sin(t * 2.4), 0, 0.14 * Math.sin(t * 1.9));
    b.tip.rotation.set(0.15 + 0.4 * walk + 0.2 * Math.sin(t * 2.4 - 1), 0, 0.22 * Math.sin(t * 1.9 - 1));
    b.ring.rotation.set(0.1 * Math.sin(t), t * (0.9 + 3 * cast), 0.12 * Math.cos(t * 0.7));
    b.loop.rotation.set(0.14 * Math.cos(t * 0.8), -t * 0.6, 0.1 * Math.sin(t * 1.1));
    b.spell.scale.setScalar(Math.max(0.001, cast, dart));
    if (fall) {
      // The light gutters, and a cold skull drops into the tangle of its own iron.
      const k = ease(fall / 0.7);
      b.root.position.y *= 1 - k;
      b.core.position.y -= 1.05 * k;
      b.core.rotation.x -= 0.35 * k;
      b.core.rotation.z += 0.5 * k;
      b.ring.position.y += 0.12 * k;
      b.loop.position.y += 0.36 * k;
      b.tail.scale.setScalar(1 - 0.9 * k);
    }
  },
});
