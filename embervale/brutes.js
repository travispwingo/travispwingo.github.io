import { species, sixfold } from './sculpt.js';
import { Beast, frame, loft, lump, slide } from './anatomy.js';
import { pelt } from './pelt.js';
import { eye, teeth } from './features.js';
import { lumber } from './lumber.js';

// Frostcrown's giants: slabs of blue muscle in bearskin, with the glacier growing out of their shoulders. Hrimgar
// wears a whole crown of it and carries a frozen boulder on a mast. Halvard carries the gate he was set to guard.
export const brutes = {};
const tau = Math.PI * 2;
const smooth = (a, b, n) => slide(0, 1, a, b, n);
const rime = [0x2a5cb0, 0x6fc4f4, 0xe8fcff];

// A closed hand: a palm, four fingers folded over the front of it and a thumb laid across them.
export function fist(bone, [x, y, z], k = 1, curl = 1) {
  const list = [
    lump(bone, [x, y, z], [0.13 * k, 0.17 * k, 0.17 * k], [0.15, 0, 0], { k: 0.05 }),
    lump(bone, [x + 0.01 * k, y - 0.17 * k, z], [0.09 * k, 0.1 * k * curl, 0.15 * k], [0, 0, 0], { k: 0.03 }),
  ];
  for (let i = 0; i < 4; i++) {
    const f = z + (0.12 - i * 0.082) * k,
      w = 0.05 * k * (i === 3 ? 0.88 : 1);
    list.push(
      loft(
        bone,
        [
          [x + 0.05 * k, y - 0.06 * k, f, w, w],
          [x + 0.09 * k, y - 0.17 * k, f, w * 1.05, w * 1.05],
          [x + (0.05 - 0.05 * curl) * k, y - (0.25 - 0.01 * curl) * k, f, w, w],
          [x + (0.02 - 0.12 * curl) * k, y - (0.33 - 0.12 * curl) * k, f, w * 0.85, w * 0.85],
        ],
        { k: 0.016, steps: 2 },
      ),
    );
  }
  list.push(
    loft(
      bone,
      [
        [x - 0.03 * k, y + 0.02 * k, z + 0.12 * k, 0.055 * k, 0.055 * k],
        [x - 0.09 * k, y - 0.09 * k, z + 0.19 * k, 0.056 * k, 0.056 * k],
        [x - 0.09 * k, y - 0.2 * k, z + 0.17 * k, 0.045 * k, 0.045 * k],
      ],
      { k: 0.025, steps: 2 },
    ),
  );
  return list;
}
// The bones every brute shares. `more` adds a weapon, a loincloth or a pair of wings.
export const joints = (at, more = []) => [
  ['root', null, 0, 1.16, 0],
  ['chest', 'root', 0, 1.5, 0],
  ['neck', 'chest', 0, 2.06, 0.16],
  ['head', 'neck', ...at([0, 0, -0.04])],
  ['jaw', 'head', ...at([0, -0.06, 0.03])],
  ['armL', 'chest', 0.66, 2.02, 0],
  ['foreL', 'armL', 0.94, 1.42, -0.02],
  ['handL', 'foreL', 1.02, 0.94, 0.12],
  ['hipL', 'root', 0.26, 1.1, 0],
  ['shinL', 'hipL', 0.36, 0.62, 0.08],
  ['footL', 'shinL', 0.38, 0.17, -0.04],
  ['loin', 'root', 0, 1.04, 0.32],
  ['pelt', 'chest', 0, 1.95, -0.36],
  ...more,
];
// Neck, trunk, arms and legs of a heavy man-shape; `w` widens the shoulders and `gut` the belly.
export function torso({ w = 1, gut = 0, arm = 1, leg = 1 } = {}) {
  return [
    loft(
      ['chest', 'chest', 'chest', ['chest', 'root'], 'root', 'root'],
      [
        [0, 2.12, 0.0, 0.32 * w, 0.24, 0.24],
        [0, 1.94, -0.02, 0.54 * w, 0.36, 0.36],
        [0, 1.68, 0.0, 0.55 * w, 0.38, 0.38 + gut * 0.5],
        [0, 1.42, 0.02, 0.44 + gut * 0.6, 0.32, 0.35 + gut],
        [0, 1.2, 0.02, 0.41 + gut * 0.5, 0.32, 0.33 + gut * 0.8],
        [0, 0.99, 0, 0.35, 0.29, 0.27],
      ],
    ),
    lump('chest', [0.25 * w, 1.86, 0.27], [0.27, 0.19, 0.13], [0.1, 0.35, 0.12], { k: 0.05 }),
    lump('chest', [0.26 * w, 2.08, -0.1], [0.3, 0.17, 0.24], [0, 0, -0.35], { k: 0.08 }),
    lump('chest', [0.3 * w, 1.72, -0.24], [0.24, 0.32, 0.16], [0, -0.4, 0.25], { k: 0.07 }),
    loft(
      'neck',
      [
        [0, 2.3, 0.26, 0.2, 0.2, 0.17],
        [0, 2.14, 0.13, 0.27, 0.24, 0.2],
        [0, 1.98, 0.02, 0.32, 0.26, 0.2],
      ],
      { k: 0.09 },
    ),
    lump('armL', [0.72 * w, 2.0, 0], [0.26 * arm, 0.28 * arm, 0.27 * arm], [0, 0, 0.35], { k: 0.06 }),
    loft(
      ['armL', 'armL', ['armL', 'foreL'], 'foreL', 'foreL', ['foreL', 'handL']],
      [
        [0.74, 1.98, 0, 0.2 * arm, 0.22 * arm],
        [0.86, 1.7, 0.01, 0.185 * arm, 0.2 * arm, 0.22 * arm],
        [0.94, 1.42, 0, 0.145 * arm, 0.16 * arm],
        [0.98, 1.25, 0.03, 0.2 * arm, 0.2 * arm, 0.19 * arm],
        [1.01, 1.08, 0.08, 0.165 * arm, 0.17 * arm, 0.16 * arm],
        [1.02, 0.94, 0.12, 0.12 * arm, 0.13 * arm],
      ],
      { k: 0.05 },
    ),
    loft(
      ['hipL', 'hipL', ['hipL', 'shinL'], 'shinL', 'shinL', ['shinL', 'footL']],
      [
        [0.24, 1.08, 0.0, 0.24 * leg, 0.28 * leg, 0.26 * leg],
        [0.31, 0.84, 0.05, 0.215 * leg, 0.24 * leg, 0.23 * leg],
        [0.36, 0.62, 0.06, 0.155 * leg, 0.17 * leg, 0.17 * leg],
        [0.375, 0.46, 0.01, 0.165 * leg, 0.2 * leg, 0.15 * leg],
        [0.38, 0.28, -0.03, 0.13 * leg, 0.14 * leg, 0.13 * leg],
        [0.38, 0.14, -0.03, 0.125 * leg, 0.14 * leg, 0.13 * leg],
      ],
      { k: 0.06 },
    ),
  ];
}
// A broad bare foot with four toes.
export const sole = (k = 1) => [
  loft(
    'footL',
    [
      [0.39, 0.07, 0.24, 0.15 * k, 0.07, 0.07],
      [0.385, 0.11, 0.08, 0.135 * k, 0.12, 0.1],
      [0.38, 0.12, -0.08, 0.11 * k, 0.13, 0.11],
    ],
    { k: 0.04 },
  ),
  ...[-1.4, -0.35, 0.55, 1.35].map((i) =>
    loft(
      'footL',
      [
        [0.39 + i * 0.075 * k, 0.085, 0.24, 0.05 * k, 0.05],
        [0.39 + i * 0.09 * k, 0.06, 0.36 - 0.03 * Math.abs(i), 0.05 * k, 0.05],
      ],
      { k: 0.02, steps: 2 },
    ),
  ),
];
const crystal = (s, rows, bone, rest = {}) =>
  s.husk(rows, rime, { section: sixfold, layer: pelt.ice, lip: 1.4, belly: 0.62, bone, ...rest });
// One blade of ice from a root to a tip, thickest a third of the way.
export const blade = (s, from, to, r, bone, rest = { pair: true }) =>
  crystal(
    s,
    [
      [0, 0.8, 0.7],
      [0.34, 1, 0.95],
      [0.72, 0.66, 1.1],
      [1, 0, 1.2],
    ].map(([t, k, tone]) => [...from.map((n, i) => n + (to[i] - n) * t), r * k, r * k, tone]),
    bone,
    rest,
  );

// Where one muscle passes under another, on a body of torso().
const muscles = [
  // Breast and belly.
  [[0, 2.0, 0.36], [0.01, 1.7, 0.42]],
  [[0.01, 1.62, 0.42], [0.008, 1.48, 0.4], [0, 1.26, 0.38]],
  [[0.02, 1.71, 0.42], [0.16, 1.645, 0.42], [0.36, 1.66, 0.38], [0.53, 1.8, 0.27]],
  [[0.03, 1.535, 0.4], [0.13, 1.525, 0.4], [0.23, 1.56, 0.37]],
  [[0.03, 1.4, 0.4], [0.12, 1.385, 0.4], [0.22, 1.42, 0.36]],
  [[0.2, 1.63, 0.4], [0.265, 1.5, 0.36], [0.23, 1.36, 0.36], [0.13, 1.24, 0.37]],
  [[0.32, 1.59, 0.35], [0.4, 1.53, 0.28], [0.47, 1.52, 0.18]],
  [[0.32, 1.48, 0.33], [0.39, 1.42, 0.26], [0.45, 1.41, 0.16]],
  // Back.
  [[0, 2.0, -0.38], [0, 1.6, -0.36], [0, 1.22, -0.32]],
  [[0.12, 1.86, -0.4], [0.2, 1.6, -0.4], [0.46, 1.58, -0.3]],
  [[0.08, 1.5, -0.36], [0.3, 1.32, -0.3], [0.42, 1.36, -0.16]],
  // The cap of the shoulder, both heads of the arm, and the long muscles below the elbow.
  [[0.62, 1.86, 0.24], [0.84, 1.68, 0.2], [1.02, 1.82, 0.02], [0.86, 1.68, -0.2]],
  [[0.8, 1.66, 0.2], [0.88, 1.46, 0.16], [0.98, 1.42, 0.15]],
  [[1.03, 1.72, 0.02], [1.06, 1.48, 0.0]],
  [[0.94, 1.36, 0.16], [1.04, 1.08, 0.22]],
  // Thigh, knee and calf.
  [[0.28, 1.02, 0.28], [0.35, 0.76, 0.27]],
  [[0.46, 0.98, 0.16], [0.47, 0.74, 0.18]],
  [[0.26, 0.7, 0.2], [0.36, 0.74, 0.25], [0.47, 0.7, 0.18]],
  [[0.27, 0.56, 0.18], [0.36, 0.52, 0.2], [0.46, 0.56, 0.16]],
];
// Three claws once went down his left side, somebody's axe met the right shoulder, and a spear the back.
const wounds = [
  [[0.16, 1.9, 0.4], [0.3, 1.7, 0.4], [0.4, 1.5, 0.3]],
  [[0.27, 1.94, 0.38], [0.41, 1.75, 0.34], [0.49, 1.58, 0.22]],
  [[0.05, 1.82, 0.42], [0.18, 1.62, 0.42], [0.28, 1.4, 0.36]],
  [[-0.74, 1.78, 0.24], [-0.98, 1.6, 0.14]],
  [[-0.18, 1.5, -0.38], [-0.36, 1.3, -0.28]],
  [[0.22, 0.92, 0.3], [0.42, 0.84, 0.24]],
];
function giant(kind) {
  const at = frame([0, 2.32, 0.4], 0.1, 1.22);
  const s = new Beast(joints(at, kind === 'hrimgar' ? [['club', 'handR', -1.02, 0.72, 0.14]] : []));
  const skull = [
    at.lump('head', [0, 0.06, -0.06], [0.155, 0.165, 0.18], [0, 0, 0], { k: 0.05 }),
    at.loft('head', [
      [0, -0.06, 0.13, 0.085, 0.07, 0.06],
      [0, -0.045, 0.06, 0.125, 0.1, 0.08],
      [0, -0.02, -0.05, 0.14, 0.12, 0.1],
    ]),
    // A shelf of a brow over deep sockets, high cheekbones, a broken nose.
    at.loft('head', [
      [0, 0.08, 0.14, 0.032, 0.03],
      [0.07, 0.112, 0.128, 0.038, 0.03],
      [0.135, 0.125, 0.05, 0.034, 0.03],
    ], { k: 0.03 }), // prettier-ignore
    at.lump('head', [0.095, -0.012, 0.085], [0.045, 0.032, 0.05], [0, 0.5, 0.2], { k: 0.03 }),
    at.loft('head', [
      [0, 0.085, 0.13, 0.026, 0.03],
      [0.004, 0.03, 0.172, 0.032, 0.03],
      [0, 0.0, 0.18, 0.05, 0.036],
    ], { k: 0.022 }), // prettier-ignore
    at.lump('head', [0.062, 0.052, 0.128], [0.042, 0.024, 0.045], [0, 0.35, 0], { k: 0.02, carve: true }),
    at.loft('head', [
      [0.145, 0.05, -0.05, 0.02, 0.04],
      [0.19, 0.07, -0.085, 0.016, 0.036],
      [0.245, 0.12, -0.13, 0.006, 0.008],
    ], { k: 0.02 }), // prettier-ignore
  ];
  const paint = (x, y, z, n) => {
    const [a, b, c] = at.home(x, y, z),
      face = y > 2.12 && z > 0.14;
    // Pale on top of every muscle and dark beneath, deepest where the arm lies against the ribs.
    let t = 2.02 - 0.55 * n.y * smooth(0.1, 0.4, y) - 0.1 * Math.sin(y * 7 + x * 5) - 0.25 * smooth(0.5, 1, n.z);
    t += 0.7 * smooth(0.68, 0.56, x) * smooth(0.42, 0.52, x) * smooth(1.95, 1.7, y) * smooth(1.1, 1.3, y);
    if (face) {
      t = 1.75 - 0.3 * n.y + 0.5 * smooth(-0.02, -0.12, c);
      t = slide(t, 2.75, 0.06, 0.035, Math.hypot(a - 0.066, (b - 0.05) * 1.25, (c - 0.12) * 0.7));
      t = slide(t, 2.4, -0.055, -0.075, b + 0.15 * a);
    }
    // The cold comes from outside: it has split the fists, the elbows, the shoulders, the back and the feet.
    let cold = 0.7 * smooth(0.98, 0.8, y) * smooth(0.8, 0.95, x) + 0.75 * smooth(1.8, 2.1, y) * smooth(0.5, 0.72, x);
    cold = Math.max(cold, 0.6 * smooth(-0.1, -0.3, z) * smooth(1.3, 1.6, y), 0.7 * smooth(0.3, 0.08, y));
    cold = Math.max(cold, 0.65 * smooth(0.16, 0.04, Math.hypot(x - 0.98, y - 1.42, z + 0.16) * 0.7));
    cold = Math.max(cold, 0.5 * smooth(0.15, 0.05, Math.hypot(x - 0.36, y - 0.66, z - 0.22) * 0.7));
    cold = face ? 0 : cold * (0.7 + 0.5 * Math.sin(x * 11 + z * 8) * Math.sin(y * 9));
    return [t, 1, a < 0.045 && b < 0.02 && b > -0.03 && c > 0.15 ? 0xe0a0c0 : 0xffffff, [Math.max(0, cold), 0, 0, 0]];
  };
  s.hide([...torso(), ...sole(1.08), ...fist('handL', [1.03, 0.8, 0.15], 1.18), ...skull], paint, {
    step: 0.105,
    closer: [
      [[0, 2.14, 0.2], [0.34, 2.62, 0.72], 0.034],
      [[0.8, 0.42, -0.16], [1.32, 0.98, 0.5], 0.05],
      [[0.12, -0.05, -0.2], [0.68, 0.2, 0.46], 0.06],
    ],
    layer: pelt.frost,
    legs: 3,
    grain: 0.42,
  });
  for (const line of muscles) s.crease(line);
  for (const line of wounds) s.crease(line, 0.02, true);
  s.hide(
    [
      at.loft('jaw', [
        [0, -0.135, 0.13, 0.06, 0.036, 0.045],
        [0, -0.12, 0.07, 0.105, 0.045, 0.06],
        [0, -0.09, -0.03, 0.13, 0.05, 0.07],
      ], { k: 0.03 }), // prettier-ignore
    ],
    (x, y, z, n) => (n.y > 0.5 ? 3 : 1.95),
    { step: 0.05, layer: pelt.stone, grain: 0.42, legs: 3 },
  );
  teeth(
    s, 'jaw', [[0.066, -0.095, 0.125, 0.135, 0.05], [0.03, -0.095, 0.145, 0.034, 0.032]].map(at),
    { down: false }
  );
  teeth(s, 'head', [[0.045, -0.085, 0.14, 0.03, 0.032], [0.015, -0.085, 0.15, 0.026, 0.03]].map(at)); // prettier-ignore
  eye(
    s, at([0.066, 0.05, 0.125]), at.way([0.34, 0.06, 1]), 0.082, 0x2fc8ff,
    { slant: 0.62, hood: 0.66, glow: true, lid: 0x0e1638, deep: 0.1, tall: 0.7 }
  );

  // White hair: brows, a forked beard and a mane swept back.
  const hair = { tone: 0.55, tip: 0.02, shade: [0.72, 1.12] };
  s.fringe(
    [[0.012, 0.1, 0.17], [0.07, 0.135, 0.15], [0.14, 0.15, 0.06]].map(at), [0.9, 0.75, 0.25], 0.12,
    { ...hair, teeth: 4, seed: 2, rise: 0.4 }
  );
  const beard = (rows) => {
    for (const [y, z, long, out, seed] of rows)
      s.fringe(
        [[0.0, y - 0.03, z], [0.07, y - 0.01, z - 0.03], [0.13, y + 0.05, z - 0.13]].map(at),
        [0.12, -1, 0.25], long,
        { ...hair, teeth: 5, seed, rise: out, jag: 0.5, bone: 'jaw', curl: [0, -0.1, -0.12] }
      );
  };
  beard([[-0.15, 0.1, 0.62, 0.1, 4], [-0.13, 0.14, 0.52, 0.28, 5], [-0.115, 0.165, 0.34, 0.45, 6]]); // prettier-ignore
  for (const [y, z, long, seed] of [[0.2, 0.02, 0.34, 7], [0.21, -0.08, 0.44, 8], [0.12, -0.18, 0.5, 9]]) // prettier-ignore
    s.fringe(
      [[0, y, z], [0.09, y - 0.03, z], [0.15, y - 0.13, z]].map(at), [0.25, -0.25, -1], long,
      { ...hair, teeth: 5, seed, rise: 0.24, jag: 0.5 }
    );

  // Horns, ringed with iron at the root.
  if (kind !== 'halvard') {
    s.husk(
      [
        [0.12, 0.16, -0.03, 0.12, 0.12, 0.5],
        [0.24, 0.24, -0.06, 0.125, 0.125, 0.85],
        [0.36, 0.33, -0.02, 0.1, 0.1, 1],
        [0.42, 0.45, 0.08, 0.07, 0.07, 1.1],
        [0.4, 0.57, 0.18, 0, 0, 1.2],
      ].map(at),
      [0x2c3a66, 0x86a8d8, 0xf4fbff],
      { bone: 'head', pair: true, section: sixfold },
    );
    s.husk(
      [[0.2, 0.215, -0.055, 0.15, 0.15, 0.7], [0.25, 0.245, -0.06, 0.15, 0.15, 1.1]].map(at), 0x8a7a68,
      { bone: 'head', pair: true, section: sixfold, layer: pelt.armour }
    );
  }
  // The glacier on his shoulders.
  for (const [from, to, r] of [
    [[0.72, 2.12, -0.04], [0.98, 2.76, -0.16], 0.24],
    [[0.54, 2.14, -0.14], [0.6, 2.62, -0.4], 0.2],
    [[0.88, 2.04, 0.06], [1.26, 2.4, 0.06], 0.19],
    [[0.86, 2.0, -0.16], [1.12, 2.34, -0.44], 0.16],
    [[0.68, 2.14, 0.12], [0.8, 2.46, 0.24], 0.13],
  ])
    blade(s, from, to, r, 'armL');

  // A bearskin over both shoulders, two rows deep.
  const fur = { shade: [0.5, 1.12], jag: 0.36 };
  for (const [line, flow, long, seed] of [
    [[[0.02, 1.94, 0.36], [0.34, 2.08, 0.3], [0.62, 2.16, 0.1]], [0.25, -1, 0.35], 0.3, 21],
    [[[0.02, 1.98, -0.36], [0.34, 2.0, -0.34], [0.66, 2.1, -0.14]], [0.15, -1, -0.4], 0.58, 22],
    [[[0.02, 2.14, -0.24], [0.28, 2.2, -0.2], [0.56, 2.22, -0.08]], [0.15, -0.7, -1], 0.42, 23],
    [[[0.06, 2.14, 0.24], [0.28, 2.2, 0.18], [0.54, 2.22, 0.06]], [0.35, -0.7, 0.8], 0.26, 24],
    [[[0.62, 2.12, 0.2], [0.84, 2.12, 0], [0.66, 2.1, -0.22]], [0.9, -0.8, 0], 0.34, 25],
  ])
    s.fringe(line, flow, long, { ...fur, teeth: 9, seed, rise: 0.3, tone: 2.5, tip: 0.1, wide: 1.05 });
  strap(s, kind);
  if (kind === 'hrimgar') crowned(s, at);
  if (kind === 'halvard') gated(s, at);
  return s;
}
// What hangs from the belt, the bound forearms and the boots.
function strap(s, kind) {
  const skin = [...s.volumes];
  const hoop = (y, w, d, z = 0) =>
    Array.from({ length: 19 }, (_, i) => {
      const a = (i / 18) * tau,
        { p, n } = s.on([Math.sin(a) * w, y, Math.cos(a) * d + z], skin);
      return p.addScaledVector(n, 0.03);
    });
  const fur = { shade: [0.5, 1.1], jag: 0.42, tone: 2, tip: 0.35 };
  for (const [y, long, rise, seed, tone] of [
    [1.14, 0.54, 0.3, 31, 2.4],
    [1.19, 0.34, 0.45, 32, 1.4],
  ])
    s.fringe(
      [[0.02, y, 0.42], [0.36, y, 0.24], [0.44, y, 0], [0.34, y, -0.24], [0.02, y, -0.36]], [0.1, -1, 0],
      long, { ...fur, tone, teeth: 15, seed, rise, bone: 'root' }
    );
  const leather = kind === 'halvard' ? 0x4a4650 : 0x6b4230;
  // Straps lie flat: broad along the body, thin away from it.
  const wound = (points, wide, more) =>
    s.tube(
      points.map((p, i) => [p.x, p.y, p.z, wide, wide * 0.42, i % 6 === 3 ? 0.8 : 1]), leather,
      { axis: [0, 1, 0], layer: pelt.leather, ...more }
    );
  wound(hoop(1.2, 0.6, 0.6), 0.23, { bone: 'root', tile: [0.8, 6] });
  // A ram's skull for a clasp, with the same cold light in it.
  const front = hoop(1.2, 0.6, 0.6)[0].z + 0.03;
  s.husk(
    [
      [0, 1.3, front, 0.2, 0.1, 0.9], [0, 1.2, front + 0.05, 0.2, 0.12, 1.1],
      [0, 1.08, front + 0.05, 0.1, 0.09, 1], [0, 1.0, front + 0.03, 0.05, 0.05, 0.8],
    ],
    0xe6d6b4, { bone: 'root', up: [0, 0, 1], layer: pelt.plain }
  );
  s.plate(
    [0.05, 1.21, front + 0.115], [0.026, 0.022, 0.02], [0, 0.3, -0.3], 0x7ff0ff,
    { layer: pelt.glow, bone: 'root', pair: true }
  );
  s.husk(
    [
      [0.08, 1.29, front, 0.07, 0.07, 0.6], [0.2, 1.33, front + 0.02, 0.075, 0.075, 0.9],
      [0.27, 1.25, front + 0.06, 0.055, 0.055, 1], [0.24, 1.16, front + 0.1, 0, 0, 1.1],
    ],
    [0x5a4636, 0xb89a74], { bone: 'root', pair: true, section: sixfold }
  );
  // A strip of scraped hide with the three peaks of the high passes on it.
  const z = front + 0.0;
  s.sheet(
    [
      [-0.15, 1.1, z], [0, 1.1, z + 0.04], [0.15, 1.1, z],
      [-0.17, 0.82, z + 0.05], [0, 0.82, z + 0.09], [0.17, 0.82, z + 0.05],
      [-0.15, 0.56, z + 0.03], [0, 0.52, z + 0.07], [0.15, 0.6, z + 0.03],
      [-0.09, 0.42, z], [0.01, 0.36, z + 0.03], [0.08, 0.46, z],
    ],
    3,
    0x8a6a5c,
    { layer: pelt.leather, bone: 'loin' },
  );
  for (const y of [0.86, 0.74, 0.62])
    for (const e of [1, -1])
      s.cord(
        [{ x: 0, y, z: z + 0.105 }, { x: e * 0.09, y: y - 0.07, z: z + 0.09 }], 0.022, 0xbfeaff,
        { layer: pelt.plain, sides: 4, bone: 'loin' }
      );
  // Bound forearms with a fur cuff, and boots of the same skin.
  // Wound a little past a full turn, so that no gap is left where the ends meet.
  const ring = (x, y, z, r) =>
    Array.from({ length: 11 }, (_, i) => {
      const a = (i / 10) * tau * 1.07;
      return { x: x + r * Math.sin(a), y: y + 0.02 * Math.sin(a), z: z + r * Math.cos(a) };
    });
  for (
    const [x, y, zed, r] of [[0.985, 1.24, 0.035, 0.205], [1.0, 1.14, 0.06, 0.195], [1.012, 1.04, 0.09, 0.17]]
  )
    wound(ring(x, y, zed, r), 0.085, { bone: 'foreL', pair: true, tile: [0.6, 3] });
  s.fringe(
    [[0.98, 1.34, 0.3], [1.3, 1.34, 0.04], [0.98, 1.34, -0.3], [0.7, 1.34, 0.0], [0.94, 1.34, 0.3]],
    [0.2, 0.7, 0], 0.2, { ...fur, teeth: 11, seed: 41, rise: 0.8, tone: 1.4, bone: 'foreL' }
  );
  for (const [y, long, seed, tone] of [[0.5, 0.3, 42, 1.2], [0.34, 0.24, 43, 1.9]]) // prettier-ignore
    s.fringe(
      [[0.38, y, 0.3], [0.62, y, 0], [0.38, y, -0.3], [0.14, y, 0], [0.36, y, 0.3]], [0, -1, 0.1], long,
      { ...fur, teeth: 11, seed, rise: 0.36, tone, bone: 'shinL' }
    );
}
// Hrimgar: a crown that is still growing, a glacier for a back, and a boulder frozen to a ship's mast.
function crowned(s, at) {
  for (const [x, y, z, u, v, w, r] of [
    [0.0, 0.2, 0.06, 0, 0.56, 0.0, 0.11],
    [0.07, 0.19, 0.05, 0.13, 0.47, 0.02, 0.09],
    [0.12, 0.17, -0.02, 0.24, 0.42, -0.1, 0.085],
    [0.1, 0.19, -0.12, 0.17, 0.46, -0.24, 0.09],
  ])
    blade(s, at([x, y, z]), at([u, v, w]), r, 'head', { pair: x > 0 });
  for (const [x, y, z, u, v, w, r] of [
    [0, 2.06, -0.3, 0, 2.86, -0.72, 0.3],
    [0.22, 1.96, -0.32, 0.4, 2.66, -0.78, 0.26],
    [0.06, 1.72, -0.34, 0.1, 2.2, -0.98, 0.24],
    [0.34, 1.7, -0.28, 0.56, 2.08, -0.76, 0.2],
  ])
    blade(s, [x, y, z], [u, v, w], r, 'chest', { pair: x > 0 });
  const [x, y, z] = [-1.02, 0.62, 0.12];
  s.husk(
    [
      [x, y, z - 0.85, 0.07, 0.07, 0.6], [x, y, z - 0.2, 0.1, 0.1, 0.9], [x, y, z + 0.7, 0.12, 0.12, 1],
      [x, y, z + 1.3, 0.15, 0.15, 0.8],
    ],
    0x6a4c3a, { section: sixfold, layer: pelt.leather, bone: 'club', tile: [0.5, 2] }
  );
  for (const k of [0.62, 0.78, 0.94])
    s.husk(
      [[x, y, z + k, 0.17, 0.17, 0.7], [x, y, z + k + 0.07, 0.17, 0.17, 1.1]], 0x8a8078,
      { section: sixfold, layer: pelt.armour, bone: 'club' }
    );
  s.husk(
    [
      [x, y, z + 1.02, 0.3, 0.32, 0.6], [x, y + 0.02, z + 1.16, 0.56, 0.6, 0.85],
      [x + 0.02, y, z + 1.44, 0.62, 0.66, 1], [x, y - 0.02, z + 1.66, 0.42, 0.42, 0.9],
      [x, y, z + 1.76, 0.12, 0.12, 0.8],
    ],
    [0x3c4a6a, 0x6a7ea6, 0x55688e], { section: sixfold, layer: pelt.stone, bone: 'club' }
  );
  for (
    const [a, tilt, r] of [
      [0.3, 0.2, 0.17], [1.4, -0.1, 0.2], [2.5, 0.25, 0.16], [3.6, 0, 0.19], [4.8, 0.15, 0.17],
      [5.7, -0.2, 0.14],
    ]
  ) {
    const [u, v] = [Math.sin(a), Math.cos(a)];
    blade(
      s, [x + u * 0.2, y + v * 0.2, z + 1.36], [x + u * 0.62, y + v * 0.62, z + 1.42 + tilt], r, 'club', {}
    );
  }
}
// Halvard: a pot helm with a barred visor, a portcullis for a shield, and the chain that used to raise it.
function gated(s, at) {
  const iron = [0x3a4358, 0x7f8ca6, 0xaab6cc],
    steel = { layer: pelt.armour, tile: [0.6, 0.6] };
  s.tube(
    [
      [0, 0.27, -0.05, 0.02, 0.02, 1.2], [0, 0.25, -0.05, 0.22, 0.24, 1.1], [0, 0.17, -0.04, 0.35, 0.4, 0.95],
      [0, 0.075, -0.03, 0.39, 0.44, 0.8],
    ].map(at),
    iron, { sides: 12, bone: 'head', ...steel }
  );
  const brim = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * tau,
      [x, y, z] = at([Math.sin(a) * 0.2, 0.08, -0.03 + Math.cos(a) * 0.225]);
    return { x, y, z };
  });
  s.cord(brim, 0.055, 0xb89a5a, { bone: 'head', sides: 6 });
  for (const x of [0, 0.055, 0.11])
    s.tube(
      [
        [x, 0.08, 0.2 - x * 0.5, 0.022], [x, -0.02, 0.225 - x * 0.5, 0.024], [x, -0.1, 0.2 - x * 0.5, 0.0],
      ].map(at),
      iron[1], { sides: 4, bone: 'head', pair: x > 0, layer: pelt.armour }
    );
  for (const [x, w] of [[0.1, 0.07], [0.17, 0.06]]) // prettier-ignore
    blade(s, at([x, 0.18, -0.03 - x * 0.4]), at([x * 1.9, 0.42, -0.1 - x * 0.6]), w, 'head');
  // The gate itself, strapped to the left forearm: bars, rails and a row of points. It is drawn leaning, so that it
  // stands upright and faces the enemy once the arm is raised behind it.
  const [cx, cy, cz] = [1.2, 1.0, 0.3],
    [lean, out] = [0.92, 0.75];
  const way = (u, v, d) => {
    const z = u * Math.cos(out) + d * Math.sin(out);
    return [
      d * Math.cos(out) - u * Math.sin(out), v * Math.cos(lean) - z * Math.sin(lean),
      v * Math.sin(lean) + z * Math.cos(lean),
    ];
  };
  const gate = (u, v, d = 0) => way(u, v, d).map((n, i) => n + [cx, cy, cz][i]),
    face = way(0, 0, 1);
  const bar = { bone: 'foreL', up: face, edges: false, ...steel };
  for (let i = -2; i <= 2; i++) {
    const u = i * 0.27,
      top = 1.0 - 0.09 * i * i;
    s.husk(
      [
        [...gate(u, top), 0.09, 0.09, 1], [...gate(u, -0.66), 0.1, 0.1, 0.9],
        [...gate(u, -0.72), 0.14, 0.14, 1.1], [...gate(u, -0.98), 0, 0, 1.2],
      ],
      iron, bar
    );
  }
  for (const v of [-0.5, 0.05, 0.6])
    s.husk(
      [
        [...gate(-0.68, v, 0.05), 0.15, 0.05, 0.9], [...gate(0, v, 0.06), 0.15, 0.05, 1],
        [...gate(0.68, v, 0.05), 0.15, 0.05, 0.9],
      ],
      [0x6a5a4c, 0x8c7864, 0x6a5a4c], bar
    );
  // Ice has grown through the bars.
  for (
    const [u, v, w, r] of [
      [-0.4, 0.8, 0.36, 0.14], [0.14, 0.92, 0.44, 0.16], [0.5, 0.64, 0.32, 0.13], [-0.4, -0.3, 0.3, 0.2],
    ]
  )
    blade(s, gate(u, v), gate(u * 1.1, v + w, 0.2), r, 'foreL', {});
  // Chain from shoulder to hip.
  for (let i = 0; i < 7; i++) {
    const t = i / 6,
      { p, n } = s.on([-0.5 + 0.95 * t, 2.02 - 0.76 * t, 0.6]);
    p.addScaledVector(n, 0.05);
    s.plate(
      [p.x, p.y, p.z], [0.11, 0.06, 0.04], [0, Math.atan2(n.x, n.z), -0.67 + (i % 2) * 0.25], 0x9aa6bc,
      { layer: pelt.armour, bone: 'chest' }
    );
  }
}
const winter = [0xf2fbff, 0x94bfe8, 0x4a7cc0, 0x1b2a5a];
const stand = (more) => (rig, group) => lumber(rig, group, { time: 1.1, sway: 0.09, ...more });
brutes['Ice giant'] = species(() => giant('giant'), stand(), { scale: 1.1, dyes: winter });
brutes.Hrimgar = species(
  () => giant('hrimgar'), stand({ hold: [-0.35, 0.16, -0.55] }),
  { scale: 1.1, dyes: [0xf6ffff, 0xa8d8f0, 0x4a92c4, 0x143458] }
);
brutes.Halvard = species(
  () => giant('halvard'), stand({ guard: [-0.42, 0.08, -0.5] }),
  { scale: 1.1, dyes: [0xe8eef8, 0x9aaed0, 0x5a6c98, 0x20263e] }
);
