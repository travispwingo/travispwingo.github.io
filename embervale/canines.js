import { species } from './sculpt.js';
import { pelt } from './pelt.js';
import { Beast, frame, loft, lump, slide } from './anatomy.js';
import { claw, ear, eye, teeth } from './features.js';
import { roam } from './stride.js';

// Wolves and foxes. A wolf is all shoulder: a huge ruffed neck and chest, a long snarling head carried low, short
// strong legs on spreading paws, and a back that slopes away to narrow hips.
const smooth = (a, b, n) => slide(0, 1, a, b, n);

// A paw: a pad, four arched toes and a hooked claw on each.
export function paw(bone, x, z, k = 1, { spread = 1, y = 0 } = {}) {
  return [
    lump(bone, [x, y + 0.085 * k, z], [0.092 * k, 0.075 * k, 0.105 * k], [0.25, 0, 0], { k: 0.04 }),
    ...[-1.5, -0.5, 0.5, 1.5].map((i) => {
      const far = (Math.abs(i) > 1 ? 0.07 : 0.115) * k,
        w = 0.036 * k;
      return loft(
        bone,
        [
          [x + i * 0.034 * k, y + 0.105 * k, z + 0.01, w, w],
          [x + i * 0.05 * k * spread, y + 0.094 * k, z + far, w * 1.05, w * 1.2, w * 1.4],
          [x + i * 0.058 * k * spread, y + 0.044 * k, z + far + 0.06 * k, w * 0.86, w * 0.9, w],
        ],
        { k: 0.018, steps: 2 },
      );
    }),
  ];
}
export function claws(s, bone, x, z, k, tint, size = 0.055, { spread = 1, y = 0 } = {}) {
  for (const i of [-1.5, -0.5, 0.5, 1.5])
    claw(
      s,
      bone,
      [x + i * 0.059 * k * spread, y + 0.05 * k, z + (Math.abs(i) > 1 ? 0.15 : 0.196) * k],
      size * k,
      tint,
      {
        out: i * 0.12,
      },
    );
}

export const frameOf = (b) => [
  ['root', null, 0, 0.9, -0.52],
  ['loin', 'root', 0, 0.98, -0.12],
  ['chest', 'loin', 0, 1.04, 0.2],
  ['neck', 'chest', 0, 1.08, 0.46],
  ['crest', 'neck', 0, 1.13, 0.64],
  ['head', 'crest', ...b.at([0, 0, -0.1])],
  ['jaw', 'head', ...b.at([0, -0.11, 0.02])],
  ['earL', 'head', ...b.at([0.11, 0.15, -0.04])],
  ['tail1', 'root', 0, 0.97, -0.78],
  ['tail2', 'tail1', 0, 0.86, -0.97],
  ['tail3', 'tail2', 0, 0.66, -1.1],
  ['tail4', 'tail3', 0, 0.44, -1.17],
  ['bladeL', 'chest', 0.17, 1.2, 0.24],
  ['armL', 'bladeL', 0.23, 0.84, 0.46],
  ['foreL', 'armL', 0.25, 0.56, 0.26],
  ['pawL', 'foreL', 0.255, 0.24, 0.36],
  ['toeL', 'pawL', 0.265, 0.09, 0.4],
  ['hipL', 'root', 0.17, 0.9, -0.58],
  ['shinL', 'hipL', 0.225, 0.56, -0.36],
  ['hockL', 'shinL', 0.23, 0.35, -0.72],
  ['footL', 'hockL', 0.24, 0.09, -0.62],
];
const stout = (ring, k) => ring.map((n, i) => (i > 2 ? n * k : n));
// The four legs of a wolf, `k` times as stout.
export const shanks = (k = 1) => [
  loft(
    ['armL', 'armL', ['armL', 'foreL'], 'foreL', 'foreL', ['foreL', 'pawL'], 'pawL'],
    [
      [0.22, 0.98, 0.4, 0.13, 0.2, 0.17],
      [0.24, 0.78, 0.38, 0.13, 0.19, 0.16],
      [0.25, 0.58, 0.305, 0.108, 0.135, 0.13],
      [0.255, 0.46, 0.315, 0.098, 0.105, 0.115],
      [0.255, 0.35, 0.345, 0.086, 0.086, 0.092],
      [0.258, 0.24, 0.365, 0.086, 0.084, 0.086],
      [0.262, 0.12, 0.39, 0.092, 0.084, 0.088],
    ].map((ring) => stout(ring, k)),
  ),
  loft(
    ['hipL', 'hipL', ['hipL', 'shinL'], 'shinL', ['shinL', 'hockL'], 'hockL', 'hockL'],
    [
      [0.15, 0.9, -0.56, 0.14, 0.23, 0.21],
      [0.19, 0.74, -0.5, 0.15, 0.24, 0.21],
      [0.22, 0.56, -0.42, 0.115, 0.165, 0.14],
      [0.23, 0.45, -0.57, 0.088, 0.115, 0.095],
      [0.232, 0.345, -0.69, 0.072, 0.078, 0.085],
      [0.236, 0.22, -0.68, 0.074, 0.076, 0.074],
      [0.24, 0.1, -0.64, 0.084, 0.078, 0.078],
    ].map((ring) => stout(ring, k)),
  ),
];
// `fine` is the size of the net's cells: a wolf that carries much else wears a coarser skin.
export function wolf(iris, glow, fine = 0.078) {
  const at = frame([0, 1.2, 0.92], 0.46, 1.26);
  const s = new Beast(frameOf({ at }));
  const trunk = loft(
    ['chest', 'chest', 'chest', 'loin', 'loin', 'root', 'root'],
    [
      [0, 0.94, 0.58, 0.18, 0.24, 0.26],
      [0, 0.96, 0.38, 0.3, 0.38, 0.44],
      [0, 0.96, 0.12, 0.3, 0.4, 0.4],
      [0, 0.94, -0.14, 0.25, 0.3, 0.3],
      [0, 0.92, -0.4, 0.215, 0.23, 0.22],
      [0, 0.9, -0.64, 0.2, 0.19, 0.2],
      [0, 0.9, -0.8, 0.1, 0.11, 0.13],
    ],
  );
  const ruff = loft(
    ['head', 'crest', 'neck', 'chest', 'chest'],
    [
      [0, 1.19, 0.82, 0.25, 0.2, 0.22],
      [0, 1.13, 0.64, 0.37, 0.32, 0.42],
      [0, 1.06, 0.4, 0.44, 0.41, 0.56],
      [0, 1.02, 0.14, 0.4, 0.43, 0.48],
      [0, 0.98, -0.12, 0.26, 0.33, 0.32],
    ],
    { k: 0.1 },
  );
  const [foreleg, hindleg] = shanks();
  const tail = loft(
    ['root', 'tail1', 'tail2', 'tail3', 'tail4', 'tail4'],
    [
      [0, 0.98, -0.72, 0.09, 0.09, 0.09],
      [0, 0.94, -0.88, 0.105, 0.1, 0.11],
      [0, 0.82, -1.02, 0.135, 0.125, 0.14],
      [0, 0.62, -1.13, 0.145, 0.135, 0.14],
      [0, 0.41, -1.19, 0.12, 0.11, 0.11],
      [0, 0.21, -1.21, 0.035, 0.035, 0.035],
    ],
    { k: 0.06 },
  );
  const skull = [
    // A short deep wedge of a muzzle under a flat, heavy forehead.
    at.loft('head', [
      [0, -0.066, 0.425, 0.048, 0.044, 0.042],
      [0, -0.058, 0.385, 0.07, 0.068, 0.058],
      [0, -0.038, 0.28, 0.08, 0.09, 0.076],
      [0, -0.01, 0.17, 0.108, 0.114, 0.096],
      [0, 0.02, 0.05, 0.168, 0.142, 0.14],
      [0, 0.03, -0.12, 0.19, 0.16, 0.19],
    ]),
    // Brows that meet in a scowl, then cheekbones and the bulge of the jaw muscle.
    at.loft('head', [
      [0.02, 0.07, 0.19, 0.034, 0.03],
      [0.08, 0.1, 0.145, 0.046, 0.038],
      [0.16, 0.1, 0.05, 0.042, 0.036],
    ]),
    at.loft('head', [
      [0.075, -0.036, 0.2, 0.034, 0.04],
      [0.13, -0.022, 0.1, 0.048, 0.05],
      [0.178, 0.0, -0.03, 0.054, 0.056],
    ]),
    at.lump('head', [0.135, -0.09, -0.05], [0.085, 0.13, 0.12], [0, 0, 0.1]),
    // The lip lifts off the big teeth.
    at.lump('head', [0.05, -0.088, 0.34], [0.04, 0.044, 0.08], [0, 0.08, 0], { k: 0.03 }),
    at.lump('head', [0.118, 0.034, 0.142], [0.03, 0.024, 0.044], [0, 0.7, 0], { k: 0.022, carve: true }),
  ];
  const face = (x, y, z, n) => {
    // Grey runs down the bridge and over the crown; lips, cheeks and chin are pale.
    let t = slide(1.9, 0, 0.03, -0.075, y - 0.3 * (z - 0.2) - 0.24 * x);
    t += (2.55 - t) * smooth(0.075, 0.0, x) * smooth(-0.02, 0.03, y - 0.05 + 0.2 * (z - 0.1));
    t = slide(t, 0.7, 0.045, 0.015, Math.hypot(x - 0.078, (y - 0.125) * 1.4, (z - 0.155) * 0.8));
    t = slide(t, 3, 0.046, 0.032, Math.hypot(x - 0.112, (y - 0.032) * 1.5, (z - 0.146) * 0.8));
    // Black lips.
    return t + (3 - t) * smooth(0.35, 0.7, -n.y) * smooth(0.12, 0.18, z) * smooth(-0.06, -0.09, y);
  };
  const paint = (x, y, z, n) => {
    // A dark mantle over a mid coat over a pale underside, and pale legs.
    const belly = 0.62 + 0.3 * smooth(0.1, 0.62, z) + 0.05 * Math.sin(z * 13);
    // The haunch keeps its colour, or a white thigh would ride up over the flank at every step.
    const haunch = 0.17 * smooth(-0.2, -0.4, z) * smooth(0.1, 0.18, x);
    let t = slide(0.1, 1.9, belly, belly + 0.24, y + haunch - 0.14 * Math.min(0, n.y));
    t = slide(t, 2.64, 0.98, 1.34, y + 0.3 * Math.min(0, z) + 0.05 * Math.sin(z * 9));
    if (z < -0.76 && x < 0.16)
      t = Math.max(slide(1.5, 3, 0.44, 0.26, y), slide(0.9, 2.5, -0.2, 0.7, n.z * -0.7 + n.y));
    if (y < 0.6 && z > -0.85) t = slide(t, -0.12, 0.62, 0.34, y + haunch);
    if (y < 0.12) t = slide(t, 1.4, 0.05, 0.02, y);
    const [a, b, c] = at.home(x, y, z),
      k = y > 0.6 ? smooth(-0.12, 0.04, c) : 0;
    return k ? t + (face(a, b, c, n) - t) * k : t;
  };
  s.hide(
    [
      trunk,
      ruff,
      foreleg,
      hindleg,
      tail,
      ...paw('toeL', 0.265, 0.41, 1.2),
      ...paw('footL', 0.24, -0.61, 1.12),
      ...skull,
    ],
    paint,
    {
      step: fine,
      closer: [
        [[0, 0.74, 0.9], [0.34, 1.5, 1.6], 0.038],
        [[0.06, 0.12, 0.02], [0.45, 0.74, 0.66], 0.052],
        [[0.04, 0.12, -1.0], [0.45, 0.74, -0.1], 0.052],
        [[0.08, -0.05, 0.3], [0.45, 0.19, 0.74], 0.033],
        [[0.08, -0.05, -0.74], [0.45, 0.19, -0.3], 0.033],
      ],
      legs: 0.6,
    },
  );
  // The open mouth: a jaw with its own teeth, a tongue, and red gums above. A spirit's is blue throughout.
  s.hide(
    [
      at.loft('jaw', [
        [0, -0.276, 0.32, 0.042, 0.03, 0.04],
        [0, -0.258, 0.235, 0.064, 0.034, 0.056],
        [0, -0.212, 0.11, 0.092, 0.044, 0.08],
        [0, -0.155, 0, 0.12, 0.055, 0.11],
      ]),
    ],
    (x, y, z, n) => (n.y > 0.35 ? [3, 1] : 0.1),
    { step: 0.05, layer: pelt.coat, legs: 0 },
  );
  const red = { layer: pelt.plain, bone: 'head' };
  s.tube(
    [
      [0, -0.108, 0.37, 0.06, 0.02],
      [0, -0.114, 0.28, 0.14, 0.05],
      [0, -0.126, 0.18, 0.19, 0.13],
      [0, -0.155, 0.09, 0.24, 0.22],
      [0, -0.16, 0.0, 0.14, 0.12],
    ].map(at),
    glow ? [0x245a9c, 0x102a5c] : [0x7a2a2a, 0x3a0f14],
    { sides: 7, ...red },
  );
  s.tube(
    [
      [0, -0.2, 0.26, 0.04, 0.014, 1.1],
      [0, -0.212, 0.2, 0.095, 0.028, 1.1],
      [0, -0.18, 0.1, 0.11, 0.036],
      [0, -0.14, 0.0, 0.1, 0.04, 0.5],
    ].map(at),
    glow ? [0x8fdcf6, 0x2f78c0] : [0xb85450, 0x7a2529],
    { sides: 7, layer: pelt.plain, bone: 'jaw' },
  );
  const set = (list) => list.map(at);
  teeth(
    s,
    'head',
    set([
      [0.052, -0.112, 0.362, 0.115, 0.042],
      [0.022, -0.108, 0.405, 0.024, 0.02],
      [0.068, -0.118, 0.295, 0.024, 0.026],
      [0.076, -0.124, 0.245, 0.028, 0.03],
      [0.086, -0.13, 0.195, 0.026, 0.032],
    ]),
  );
  teeth(
    s,
    'jaw',
    set([
      [0.046, -0.244, 0.305, 0.105, 0.042],
      [0.014, -0.252, 0.332, 0.022, 0.02],
      [0.062, -0.228, 0.2, 0.022, 0.026],
      [0.074, -0.208, 0.15, 0.024, 0.03],
    ]),
    { down: false },
  );
  s.tube(
    [
      [0, -0.048, 0.395, 0.05, 0.03, 0.8],
      [0, -0.032, 0.43, 0.086, 0.06, 1.4],
      [0, -0.052, 0.464, 0.078, 0.06, 1],
      [0, -0.082, 0.46, 0.03, 0.02, 0.5],
    ].map(at),
    glow ? 0x16305c : 0x1c1517,
    { sides: 8, smooth: 1, bone: 'head', layer: pelt.plain },
  );
  eye(s, at([0.118, 0.036, 0.136]), at.way([0.72, 0.1, 0.7]), 0.072, iris, {
    slant: 0.5,
    glow,
    deep: 0.3,
    hood: glow ? 0.5 : 0.72,
    spot: 0.36,
    blaze: 0.35,
  });
  ear(s, at([0.115, 0.125, -0.06]), at.way([0.4, 1, -0.5]), at.way([0.5, 0.1, 1]), 0.24, 0.2, {
    tone: 2.4,
    tip: 2.8,
    inner: 1.1,
  });
  claws(s, 'toeL', 0.265, 0.41, 1.2, 0x2a2224);
  claws(s, 'footL', 0.24, -0.61, 1.12, 0x2a2224);

  // Fur that leaves the outline: cheeks, collar, crest, breast, elbows, breeches, belly and brush.
  s.fringe(
    [
      [0.15, 0.1, -0.06],
      [0.21, -0.02, -0.04],
      [0.2, -0.15, -0.02],
      [0.08, -0.26, 0.02],
    ].map(at),
    [0.5, -0.5, -1],
    0.25,
    { teeth: 10, seed: 3, rise: 0.34 },
  );
  s.fringe(
    [
      [0.05, 1.44, 0.28],
      [0.3, 1.32, 0.14],
      [0.42, 1.04, 0.1],
      [0.37, 0.72, 0.18],
      [0.14, 0.53, 0.34],
    ],
    [0.05, -0.45, -1],
    0.3,
    { teeth: 15, seed: 5, rise: 0.1, shift: [0, 0] },
  );
  s.fringe(
    [
      [0.1, 1.43, 0.54],
      [0.34, 1.28, 0.44],
      [0.43, 1.0, 0.42],
      [0.34, 0.68, 0.48],
    ],
    [0.05, -0.5, -1],
    0.24,
    { teeth: 12, seed: 6, rise: 0.1, shift: [0, 0] },
  );
  s.fringe(
    [
      [0.03, 1.33, 0.74],
      [0.035, 1.42, 0.5],
      [0.035, 1.43, 0.25],
      [0.035, 1.3, 0],
    ],
    [0.1, 0.1, -1],
    0.24,
    { teeth: 10, tone: 2.6, tip: 2.9, seed: 7, rise: 0.36, jag: 0.5 },
  );
  s.fringe(
    [
      [0.0, 0.58, 0.68],
      [0.15, 0.53, 0.55],
      [0.24, 0.54, 0.38],
    ],
    [0, -1, -0.25],
    0.17,
    { teeth: 6, seed: 9, rise: 0.1 },
  );
  s.fringe(
    [
      [0.25, 0.7, 0.18],
      [0.25, 0.5, 0.2],
      [0.255, 0.3, 0.28],
    ],
    [0.05, -0.75, -1],
    0.12,
    { teeth: 6, seed: 11, rise: 0.35 },
  );
  s.fringe(
    [
      [0.14, 0.88, -0.8],
      [0.2, 0.7, -0.75],
      [0.22, 0.56, -0.72],
    ],
    [0.04, -0.8, -0.8],
    0.13,
    { teeth: 6, seed: 13, rise: 0.3 },
  );
  s.fringe(
    [
      [0.23, 0.4, -0.77],
      [0.235, 0.2, -0.75],
    ],
    [0.04, -0.8, -0.8],
    0.11,
    { teeth: 4, seed: 14, rise: 0.3 },
  );
  s.fringe(
    [
      [0.12, 0.58, 0.12],
      [0.13, 0.66, -0.12],
      [0.12, 0.72, -0.34],
    ],
    [0, -1, -0.5],
    0.09,
    { teeth: 6, seed: 15, rise: 0.1 },
  );
  s.fringe(
    [
      [0.08, 0.82, -0.92],
      [0.11, 0.66, -1.0],
      [0.11, 0.46, -1.06],
      [0.06, 0.28, -1.12],
    ],
    [0.1, -1, 0.1],
    0.18,
    { teeth: 7, seed: 17, rise: 0.25 },
  );
  s.fringe(
    [
      [0.05, 0.9, -1.0],
      [0.08, 0.76, -1.16],
      [0.08, 0.55, -1.26],
      [0.05, 0.36, -1.28],
    ],
    [0.1, -1, -0.35],
    0.2,
    { teeth: 7, seed: 19, rise: 0.25 },
  );
  s.fringe(
    [
      [0.035, 0.3, -1.18],
      [0.02, 0.24, -1.24],
    ],
    [0, -1, -0.1],
    0.18,
    { teeth: 3, tone: 3, seed: 21, rise: 0.05 },
  );
  s.fringe(
    [
      [0, -0.3, 0.28],
      [0.05, -0.3, 0.21],
      [0.07, -0.28, 0.12],
    ].map(at),
    [0, -1, -0.1],
    0.13,
    { teeth: 4, tone: 0.1, tip: 0, seed: 23, bone: 'jaw' },
  );
  return s;
}

// A fox is a wisp of a body between a big clever head and a bigger brush.
function fox(iris, glow) {
  const at = frame([0, 1.13, 0.62], 0.24, 1.14);
  const s = new Beast([
    ['root', null, 0, 0.82, -0.48],
    ['loin', 'root', 0, 0.86, -0.12],
    ['chest', 'loin', 0, 0.88, 0.18],
    ['neck', 'chest', 0, 0.94, 0.36],
    ['crest', 'neck', 0, 1.04, 0.5],
    ['head', 'crest', ...at([0, 0, -0.08])],
    ['jaw', 'head', ...at([0, -0.07, 0.02])],
    ['earL', 'head', ...at([0.1, 0.11, -0.04])],
    ['tail1', 'root', 0, 0.9, -0.7],
    ['tail2', 'tail1', 0, 0.84, -0.9],
    ['tail3', 'tail2', 0, 0.71, -1.12],
    ['tail4', 'tail3', 0, 0.59, -1.38],
    ['bladeL', 'chest', 0.1, 1.0, 0.22],
    ['armL', 'bladeL', 0.15, 0.74, 0.4],
    ['foreL', 'armL', 0.165, 0.5, 0.24],
    ['pawL', 'foreL', 0.17, 0.18, 0.31],
    ['toeL', 'pawL', 0.175, 0.06, 0.34],
    ['hipL', 'root', 0.11, 0.8, -0.52],
    ['shinL', 'hipL', 0.155, 0.5, -0.34],
    ['hockL', 'shinL', 0.16, 0.3, -0.66],
    ['footL', 'hockL', 0.165, 0.06, -0.58],
  ]);
  const trunk = loft(
    ['chest', 'chest', 'chest', 'loin', 'loin', 'root', 'root'],
    [
      [0, 0.8, 0.47, 0.13, 0.17, 0.17],
      [0, 0.8, 0.3, 0.195, 0.22, 0.27],
      [0, 0.81, 0.08, 0.2, 0.2, 0.24],
      [0, 0.82, -0.16, 0.175, 0.17, 0.18],
      [0, 0.83, -0.4, 0.16, 0.155, 0.155],
      [0, 0.83, -0.6, 0.15, 0.145, 0.16],
      [0, 0.83, -0.74, 0.075, 0.08, 0.1],
    ],
  );
  const nape = loft(
    ['head', 'crest', 'neck', 'chest'],
    [
      [0, 1.13, 0.6, 0.15, 0.14, 0.18],
      [0, 1.04, 0.49, 0.195, 0.17, 0.25],
      [0, 0.95, 0.36, 0.21, 0.19, 0.29],
      [0, 0.88, 0.18, 0.19, 0.19, 0.22],
    ],
  );
  const foreleg = loft(
    ['armL', 'armL', ['armL', 'foreL'], 'foreL', 'foreL', ['foreL', 'pawL'], 'pawL'],
    [
      [0.14, 0.82, 0.34, 0.09, 0.14, 0.12],
      [0.155, 0.66, 0.33, 0.084, 0.12, 0.1],
      [0.165, 0.5, 0.27, 0.066, 0.08, 0.078],
      [0.168, 0.38, 0.28, 0.054, 0.058, 0.06],
      [0.17, 0.26, 0.3, 0.048, 0.048, 0.05],
      [0.172, 0.17, 0.312, 0.05, 0.048, 0.05],
      [0.175, 0.09, 0.33, 0.052, 0.046, 0.05],
    ],
  );
  const hindleg = loft(
    ['hipL', 'hipL', ['hipL', 'shinL'], 'shinL', ['shinL', 'hockL'], 'hockL', 'hockL'],
    [
      [0.1, 0.8, -0.5, 0.1, 0.18, 0.17],
      [0.13, 0.66, -0.45, 0.105, 0.18, 0.16],
      [0.152, 0.5, -0.39, 0.078, 0.115, 0.1],
      [0.158, 0.4, -0.52, 0.058, 0.08, 0.066],
      [0.16, 0.3, -0.635, 0.047, 0.05, 0.057],
      [0.163, 0.18, -0.615, 0.048, 0.048, 0.048],
      [0.165, 0.08, -0.59, 0.052, 0.046, 0.048],
    ],
  );
  const brush = loft(
    ['root', 'tail1', 'tail2', 'tail3', 'tail4', 'tail4', 'tail4'],
    [
      [0, 0.9, -0.66, 0.062, 0.062, 0.062],
      [0, 0.88, -0.8, 0.09, 0.085, 0.09],
      [0, 0.79, -0.99, 0.15, 0.14, 0.15],
      [0, 0.66, -1.22, 0.195, 0.18, 0.19],
      [0, 0.56, -1.47, 0.185, 0.17, 0.18],
      [0, 0.52, -1.7, 0.115, 0.11, 0.11],
      [0, 0.53, -1.87, 0.025, 0.025, 0.025],
    ],
    { k: 0.05 },
  );
  const skull = [
    at.loft('head', [
      [0, -0.05, 0.385, 0.028, 0.028, 0.024],
      [0, -0.044, 0.33, 0.044, 0.044, 0.034],
      [0, -0.03, 0.215, 0.058, 0.066, 0.046],
      [0, 0, 0.1, 0.105, 0.1, 0.08],
      [0, 0.022, -0.01, 0.152, 0.128, 0.12],
      [0, 0.015, -0.13, 0.145, 0.125, 0.15],
    ]),
    at.loft('head', [
      [0.024, 0.06, 0.13, 0.028, 0.026],
      [0.066, 0.078, 0.095, 0.03, 0.028],
      [0.12, 0.066, 0.03, 0.028, 0.026],
    ]),
    // Full cheeks give the face its heart shape.
    at.lump('head', [0.122, -0.045, -0.01], [0.08, 0.09, 0.1], [0, 0.2, 0.3]),
    at.lump('head', [0.076, 0.022, 0.118], [0.032, 0.024, 0.036], [0, 0.55, 0], { k: 0.02, carve: true }),
  ];
  const chin = at.loft('jaw', [
    [0, -0.092, 0.325, 0.026, 0.02, 0.018],
    [0, -0.092, 0.22, 0.044, 0.028, 0.026],
    [0, -0.09, 0.1, 0.075, 0.04, 0.04],
    [0, -0.07, 0, 0.1, 0.05, 0.07],
  ]);
  const paint = (x, y, z, n) => {
    const [a, b, c] = at.home(x, y, z);
    if (c > -0.06 && y > 0.8) {
      // White cheeks and lips sweep up under the eyes; a dark tear runs to the nose.
      let t = slide(2, 0, 0.012, -0.03, b - 0.12 * (c - 0.12) - 0.42 * Math.max(0, a - 0.06));
      t = slide(t, 1.1, 0.05, 0.02, Math.hypot(a - 0.05, (b - 0.085) * 1.4, (c - 0.1) * 0.8));
      t = slide(t, 3, 0.052, 0.03, Math.hypot(a - 0.08, (b - 0.022) * 1.2, (c - 0.115) * 0.8));
      // The tear is a short smudge in front of the eye. The lip ends below it and fades into the white.
      const tear = smooth(0.026, 0.008, Math.abs(b + 0.012 + 0.2 * (c - 0.14))) * smooth(0.22, 0.14, c),
        lip = smooth(0.016, 0.005, Math.abs(b + 0.078)) * smooth(0.14, 0.2, c);
      return [t, 1 - 0.7 * Math.max(tear * smooth(0.1, 0.13, c), lip)];
    }
    if (z < -0.74 && y > 0.3) {
      const u = -z + 0.03 * Math.sin(x * 40 + y * 31);
      return slide(slide(2, 2.6, 1.3, 1.42, u), 0, 1.44, 1.5, u);
    }
    let t = slide(0.1, 1.9, 0.6, 0.74, y + 2.5 * Math.max(0, x - 0.06) + 0.12 * Math.max(0, n.y + 0.6));
    // A white bib from chin to breast.
    t = slide(t, 0, 0.1, 0.3, n.z + 0.5 * Math.min(0, -n.y) + (z > 0.42 ? 0 : -1));
    t = slide(t, 2.35, 0.96, 1.08, y + 0.3 * Math.min(0, z));
    if (y < 0.7) t = slide(slide(t, 2, 0.62, 0.6, y - 0.5 * Math.max(0, 0.1 - x)), 3, 0.5, 0.36, y);
    return t;
  };
  s.hide(
    [
      trunk,
      nape,
      foreleg,
      hindleg,
      brush,
      ...paw('toeL', 0.175, 0.33, 0.78),
      ...paw('footL', 0.165, -0.59, 0.74),
      ...skull,
      chin,
    ],
    paint,
    {
      step: 0.06,
      closer: [
        [[0, 0.88, 0.56], [0.26, 1.42, 1.12], 0.0245],
        [[0.05, 0.09, 0.08], [0.32, 0.56, 0.5], 0.036],
        [[0.04, 0.09, -0.82], [0.32, 0.56, -0.18], 0.036],
        [[0.04, -0.05, 0.22], [0.32, 0.13, 0.58], 0.028],
        [[0.04, -0.05, -0.72], [0.32, 0.13, -0.38], 0.028],
      ],
      legs: 0.5,
      grain: 0.95,
    },
  );
  s.tube(
    [
      [0, -0.04, 0.37, 0.026, 0.018, 0.8],
      [0, -0.03, 0.4, 0.056, 0.042, 1.5],
      [0, -0.044, 0.424, 0.046, 0.036, 1],
      [0, -0.06, 0.415, 0.014, 0.012, 0.5],
    ].map(at),
    0x1c1517,
    { sides: 8, smooth: 1, bone: 'head', layer: pelt.plain },
  );
  eye(s, at([0.078, 0.022, 0.123]), at.way([0.66, 0.12, 0.7]), 0.07, iris, { slant: 0.42, slit: 0.55, glow });
  ear(s, at([0.1, 0.1, -0.03]), at.way([0.42, 1, -0.16]), at.way([0.42, 0.05, 1]), 0.28, 0.21, {
    tone: 2,
    tip: 3,
    inner: 0.05,
    round: 1.7,
  });
  claws(s, 'toeL', 0.175, 0.33, 0.78, 0x2a2224, 0.045);
  claws(s, 'footL', 0.165, -0.59, 0.74, 0x2a2224, 0.045);

  s.fringe(
    [
      [0.12, 0.05, -0.08],
      [0.18, -0.03, -0.04],
      [0.16, -0.12, 0],
      [0.07, -0.15, 0.04],
    ].map(at),
    [0.75, -0.45, -1],
    0.14,
    { teeth: 8, seed: 3, rise: 0.35, tone: 0.2, tip: 0 },
  );
  s.fringe(
    [
      [0.04, 1.08, 0.42],
      [0.17, 1.0, 0.36],
      [0.21, 0.84, 0.32],
      [0.15, 0.66, 0.38],
    ],
    [0.05, -0.55, -1],
    0.17,
    { teeth: 11, seed: 5, rise: 0.1, shift: [0, 0] },
  );
  s.fringe(
    [
      [0, 0.86, 0.62],
      [0.1, 0.8, 0.55],
      [0.14, 0.72, 0.44],
    ],
    [0, -1, 0.1],
    0.17,
    { teeth: 6, seed: 7, rise: 0.12, tone: 0, tip: 0 },
  );
  s.fringe(
    [
      [0, 0.7, 0.54],
      [0.08, 0.62, 0.46],
      [0.12, 0.58, 0.3],
    ],
    [0, -1, -0.3],
    0.14,
    { teeth: 5, seed: 9, rise: 0.12 },
  );
  s.fringe(
    [
      [0.165, 0.6, 0.22],
      [0.168, 0.44, 0.22],
    ],
    [0.04, -0.8, -1],
    0.09,
    { teeth: 5, seed: 11, rise: 0.16, jag: 0.62, tone: 2.1, tip: 2.5 },
  );
  s.fringe(
    [
      [0.1, 0.8, -0.7],
      [0.14, 0.62, -0.62],
      [0.155, 0.46, -0.56],
    ],
    [0.04, -0.8, -0.8],
    0.1,
    { teeth: 8, seed: 13, rise: 0.06, jag: 0.62, tone: 2.1, tip: 2.4 },
  );
  s.fringe(
    [
      [0.1, 0.6, 0.06],
      [0.1, 0.65, -0.14],
      [0.1, 0.68, -0.3],
    ],
    [0, -1, -0.5],
    0.07,
    { teeth: 5, seed: 15, rise: 0.1 },
  );
  for (const [x, up, seed] of [
    [0.09, 0.06, 17],
    [0.08, -0.08, 19],
  ])
    s.fringe(
      [
        [x * 1.4, 0.82 + up, -0.94],
        [x * 2, 0.68 + up * 1.6, -1.18],
        [x * 2, 0.58 + up * 1.6, -1.42],
        [x, 0.54 + up, -1.64],
      ],
      [0.12, up * 2, -1],
      0.2,
      { teeth: 9, seed, rise: 0.22, shift: [0, 0] },
    );
  s.fringe(
    [
      [0.03, 0.93, -0.84],
      [0.035, 0.86, -1.08],
      [0.035, 0.74, -1.36],
    ],
    [0.1, 0, -1],
    0.19,
    { teeth: 7, seed: 21, rise: 0.25, shift: [0, 0] },
  );
  s.fringe(
    [
      [0.03, 0.62, -1.0],
      [0.035, 0.46, -1.26],
      [0.035, 0.38, -1.5],
    ],
    [0.05, -0.4, -1],
    0.19,
    { teeth: 7, seed: 23, rise: 0.25, shift: [0, 0] },
  );
  s.fringe(
    [
      [0.03, 0.6, -1.74],
      [0.05, 0.52, -1.74],
      [0.02, 0.45, -1.74],
    ],
    [0, 0, -1],
    0.2,
    { teeth: 4, seed: 25, rise: 0.1, tone: 0, tip: 0 },
  );
  return s;
}

export const canines = {};
export const pack = (draw, iris, dyes, scale, { spirit = false, ...feel } = {}) =>
  species(
    () => draw(iris, spirit),
    (rig, group) => roam(rig, group, feel),
    { scale, spirit, dyes },
  );
export const snarl = { gape: 0.15 };
// Light on its feet, nose and ears always busy, the brush floating behind.
const sly = {
  walk: { reach: 0.26, lift: 0.13, stride: 1.15, bob: 0.014, roll: 0.03 },
  run: { reach: 0.44, lift: 0.22, rate: 1.95, bob: 0.1, pitch: 0.2, flex: 0.6, gape: 0.06 },
  attack: { kind: 'bite', time: 0.7, lunge: 0.5, rise: 0.3 },
  look: 0.45,
  breath: 2.6,
  lie: [0.15, 0.19],
  tail: { rest: 0.05, run: 0.45, straight: 0.08, wide: 0.16, speed: 1.4, wave: 0.6, lash: 0.32 },
};
canines.Wolf = pack(wolf, 0xe8a02c, [0xe4d6b8, 0xb48c5e, 0x8c6440, 0x3e2c28], 1.06, snarl);
canines['Timber wolf'] = pack(wolf, 0xe0b040, [0xf3f0e4, 0xc9c9bf, 0x96978f, 0x474845], 0.86, snarl);
canines['Spirit wolf'] = pack(wolf, 0xe8ffff, [0xd2faff, 0x7fd6f2, 0x3c93d2, 0x27509c], 1, {
  ...snarl,
  spirit: true,
});
canines['Red fox'] = pack(fox, 0xf2b03a, [0xf6ead8, 0xd68c50, 0xb45526, 0x2c1b1c], 0.74, sly);
canines['Spirit fox'] = pack(fox, 0xf0ffff, [0xe2f0ff, 0xb39af0, 0x7f55d2, 0x3a2c9a], 0.78, {
  ...sly,
  spirit: true,
});
