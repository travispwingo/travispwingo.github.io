import { species, sixfold } from './sculpt.js';
import { Beast, frame, loft, lump, slide } from './anatomy.js';
import { pelt } from './pelt.js';
import { claw, ear, eye, teeth } from './features.js';
import { fist, joints, sole, torso } from './brutes.js';
import { lumber } from './lumber.js';

// Three more that walk on two legs: the yeti of Frostcrown, the bog beast that Mistfen grew out of its own mud, and
// the gargoyle that stands on a ruin in Violet Reach until somebody comes too near.
export const hulks = {};
const smooth = (a, b, n) => slide(0, 1, a, b, n);

function yeti() {
  const at = frame([0, 2.12, 0.5], 0.16, 1.42);
  const s = new Beast(joints(at));
  const skull = [
    at.lump('head', [0, 0.06, -0.08], [0.16, 0.16, 0.19], [0, 0, 0], { k: 0.06 }),
    at.loft('head', [
      [0, -0.045, 0.16, 0.085, 0.055, 0.05],
      [0, -0.03, 0.09, 0.12, 0.085, 0.07],
      [0, 0, -0.04, 0.15, 0.13, 0.11],
    ]),
    at.loft('head', [
      [0, 0.075, 0.118, 0.034, 0.03],
      [0.07, 0.1, 0.1, 0.038, 0.03],
      [0.14, 0.1, 0.02, 0.034, 0.03],
    ], { k: 0.03 }), // prettier-ignore
    at.lump('head', [0.034, 0.008, 0.165], [0.034, 0.028, 0.034], [0, 0.3, 0], { k: 0.03 }),
    at.lump('head', [0.03, 0.0, 0.196], [0.013, 0.012, 0.016], [0, 0, 0], { k: 0.01, carve: true }),
    at.lump('head', [0.07, 0.045, 0.118], [0.036, 0.024, 0.04], [0, 0.4, 0], { k: 0.02, carve: true }),
  ];
  const paint = (x, y, z, n) => {
    const [a, b, c] = at.home(x, y, z);
    let t = 0.75 - 0.5 * n.y + 0.12 * Math.sin(y * 9 + z * 5);
    t = slide(t, 1.5, 0.7, 0.3, y);
    // Bare skin: the breast, the palms, the feet and the face.
    const breast = smooth(1.0, 0.72, Math.hypot(x / 0.38, (y - 1.76) / 0.26)) * smooth(0.2, 0.3, z);
    t += (2.15 - t) * breast;
    if (y < 0.13) t = 2.4;
    if (y < 0.9 && x > 0.78) t = 2.3;
    const face = smooth(-0.02, 0.05, c - 0.6 * Math.max(0, a - 0.09)) * smooth(0.13, 0.105, b);
    if (y > 1.8) t += (2.1 - 0.3 * n.y - t) * face;
    return y > 1.8 ? slide(
      t, 2.9, 0.055, 0.03, Math.hypot(a - 0.07, (b - 0.045) * 1.3, (c - 0.11) * 0.7)
    ) : t;
  };
  s.hide([
    ...torso({ w: 1.06, gut: 0.05, arm: 1.12, leg: 1.12 }), ...sole(1.15),
    ...fist('handL', [1.04, 0.8, 0.16], 1.2, 0.3), ...skull
  ], paint, {
    step: 0.11,
    closer: [
      [[0, 1.84, 0.34], [0.36, 2.44, 0.92], 0.04],
      [[0.78, 0.34, -0.16], [1.36, 1.0, 0.5], 0.058],
      [[0.12, -0.05, -0.2], [0.7, 0.2, 0.46], 0.064],
    ],
    legs: 3,
    grain: 0.6,
  });
  s.hide(
    [
      at.loft('jaw', [
        [0, -0.135, 0.16, 0.07, 0.04, 0.05],
        [0, -0.125, 0.08, 0.115, 0.05, 0.07],
        [0, -0.09, -0.03, 0.14, 0.05, 0.08],
      ], { k: 0.03 }), // prettier-ignore
    ],
    (x, y, z, n) => [n.y > 0.4 ? 3 : 1.7, n.y > 0.4 ? 0.8 : 1],
    { step: 0.055, legs: 3, grain: 0.6 },
  );
  s.tube(
    [[0, -0.105, 0.17, 0.06, 0.02], [0, -0.1, 0.1, 0.16, 0.05], [0, -0.09, 0.0, 0.16, 0.06]].map(at),
    [0x7a2430, 0x2a0a12], { sides: 7, layer: pelt.plain, bone: 'jaw' }
  );
  teeth(
    s, 'jaw',
    [
      [0.07, -0.1, 0.15, 0.15, 0.052], [0.042, -0.1, 0.185, 0.04, 0.032], [0.014, -0.1, 0.195, 0.036, 0.03],
      [0.095, -0.1, 0.09, 0.045, 0.036],
    ].map(at),
    { down: false }
  );
  teeth(
    s, 'head',
    [
      [0.05, -0.078, 0.18, 0.07, 0.036], [0.018, -0.078, 0.2, 0.034, 0.03],
      [0.082, -0.078, 0.13, 0.045, 0.034],
    ].map(at)
  );
  eye(
    s, at([0.07, 0.044, 0.112]), at.way([0.36, 0.04, 1]), 0.074, 0xffc23a,
    { slant: 0.5, hood: 0.6, lid: 0x141a2c, spot: 0.3, blaze: 1, deep: 0.1 }
  );
  // Ram's horns, black at the root.
  s.husk(
    [
      [0.11, 0.17, -0.06, 0.12, 0.12, 0.5],
      [0.23, 0.22, -0.13, 0.125, 0.125, 0.85],
      [0.32, 0.14, -0.2, 0.11, 0.11, 0.95],
      [0.35, 0.0, -0.15, 0.09, 0.09, 1.05],
      [0.36, -0.09, -0.02, 0.06, 0.06, 1.1],
      [0.35, -0.08, 0.1, 0, 0, 1.2],
    ].map(at),
    [0x2a2c3c, 0x6a6c84, 0xcfd4e4],
    { bone: 'head', pair: true, section: sixfold },
  );
  ear(
    s, at([0.15, 0.05, -0.02]), at.way([1, 0.1, -0.35]), at.way([0.1, 0, 1]), 0.12, 0.1,
    { tone: 1.6, tip: 2, inner: 2.2, bone: 'head' }
  );
  for (const i of [-1, 0, 1, 2]) claw(
    s, 'handL', [1.1 - 0.012 * i, 0.44, 0.13 + i * 0.1], 0.13, 0x262a3a, { hook: 0.7 }
  );
  for (const i of [-1.4, -0.35, 0.55, 1.35]) claw(
    s, 'footL', [0.39 + i * 0.104, 0.055, 0.41 - 0.03 * Math.abs(i)], 0.075, 0x262a3a
  );
  const fur = { shade: [0.62, 1.1], jag: 0.42, rise: 0.28, shift: [0.5, -0.4] };
  for (const [line, flow, long, count, seed, rest] of [
    [
      [[0.02, 2.3, 0.62], [0.14, 2.3, 0.5], [0.2, 2.16, 0.44]].map(([x, y, z]) => [x, y + 0.04, z - 0.1]),
      [0.3, 0.6, -1], 0.3, 6, 51, { tone: 0.8, tip: 0 },
    ],
    [
      [[0.16, 2.1, 0.56], [0.19, 1.98, 0.56], [0.08, 1.88, 0.58]], [0.4, -1, -0.1], 0.26, 6, 52,
      { tone: 1.0, tip: 0 },
    ],
    [[[0.02, 2.24, 0.1], [0.36, 2.2, 0.06], [0.68, 2.2, 0]], [0.3, 0.1, -1], 0.4, 9, 53],
    [[[0.02, 2.04, -0.3], [0.36, 2.02, -0.32], [0.7, 2.04, -0.2]], [0.1, -1, -0.5], 0.44, 9, 54],
    [[[0.46, 2.06, 0.3], [0.76, 2.16, 0.2], [0.98, 2.0, 0]], [0.5, -1, 0.3], 0.36, 8, 55],
    [[[1.14, 1.56, 0.1], [1.12, 1.5, -0.12], [0.98, 1.5, -0.22]], [0.4, -1, -0.4], 0.36, 6, 56],
    [[[1.2, 1.26, 0.14], [1.22, 1.22, -0.04], [1.06, 1.2, -0.18]], [0.3, -1, -0.3], 0.36, 7, 57],
    [
      [[0.03, 1.1, 0.42], [0.2, 1.3, 0.38], [0.42, 1.14, 0.2]], [0.1, -1, 0.1], 0.3, 6, 58,
      { shade: [1, 1.06] },
    ],
    [
      [[0.44, 1.32, 0.12], [0.5, 1.12, -0.04], [0.36, 1.3, -0.3]], [0.1, -1, 0], 0.3, 6, 63,
      { shade: [1, 1.06] },
    ],
    [[[0.36, 0.7, 0.26], [0.56, 0.66, 0.06], [0.4, 0.62, -0.18]], [0.15, -1, 0], 0.32, 8, 59],
    [[[0.36, 0.38, 0.18], [0.55, 0.36, -0.02], [0.4, 0.34, -0.2]], [0.15, -1, 0.1], 0.26, 8, 60],
    [
      [[0.2, 1.42, 0.38], [0.36, 1.6, 0.3], [0.5, 1.46, 0.1]], [0.05, -1, 0.1], 0.28, 5, 61,
      { shade: [1, 1.06] },
    ],
    [
      [[0.04, 1.54, -0.36], [0.28, 1.74, -0.36], [0.52, 1.56, -0.16]], [0.05, -1, -0.2], 0.38, 7, 62,
      { shade: [1, 1.06] },
    ],
  ])
    s.fringe(line, flow, long, { ...fur, teeth: count, seed, ...rest });
  // Icicles in the beard and on the elbows.
  for (
    const [x, y, z, r, long, bone] of [
      [1.2, 1.36, -0.2, 0.06, 0.24, 'foreL'], [1.08, 1.34, -0.25, 0.07, 0.32, 'foreL'],
      [0.12, 1.86, 0.62, 0.045, 0.2, 'jaw'], [0.05, 1.83, 0.68, 0.045, 0.26, 'jaw'],
    ]
  )
    s.husk(
      [[x, y, z, r, r, 0.8], [x, y - 0.05, z, r * 1.2, r * 1.2, 1], [x, y - long, z, 0, 0, 1.2]],
      [0x7ac0f0, 0xe8fcff], { section: sixfold, layer: pelt.ice, bone, pair: true }
    );
  return s;
}
hulks.Yeti = species(
  yeti,
  (rig, group) =>
    lumber(
      rig, group,
      {
        attack: 'swipe', time: 0.95, crouch: 0.1, lean: 0.16, swing: 0.55, sway: 0.1, reach: 0.44,
        hang: [-0.22, 0.12, -0.42], breath: 1.9, gape: 0.14,
      }
    ),
  { scale: 1.04, dyes: [0xffffff, 0xb8cbe4, 0x6a86b4, 0x1e2640] },
);

function bogBeast() {
  const at = frame([0, 1.94, 0.44], 0.1, 1.5);
  const s = new Beast(joints(at));
  const skull = [
    at.lump('head', [0, 0.04, -0.12], [0.2, 0.17, 0.2], [0, 0, 0], { k: 0.09 }),
    at.loft('head', [
      [0, 0.075, 0.07, 0.04, 0.035],
      [0.09, 0.1, 0.05, 0.045, 0.036],
      [0.17, 0.07, -0.04, 0.036, 0.034],
    ], { k: 0.04 }), // prettier-ignore
    at.lump('head', [0.075, 0.035, 0.075], [0.05, 0.03, 0.05], [0, 0.3, 0], { k: 0.02, carve: true }),
    at.lump('head', [0, -0.05, 0.08], [0.14, 0.032, 0.07], [0, 0, 0], { k: 0.03, carve: true }),
  ];
  const paint = (x, y, z, n) => {
    const [a, b, c] = at.home(x, y, z);
    // Living moss on every upper side, wet mud below.
    const patch = 0.35 * Math.sin(x * 9 + z * 7) * Math.sin(y * 8 - z * 5);
    let t = 1.55 - 1.1 * n.y + patch;
    t = slide(t, 2.35 + patch, 0.8, 0.3, y);
    if (y < 1.0 && x > 0.74) t = 1.9 - 0.5 * n.y + patch;
    if (c > 0.02 && y > 1.7 && a < 0.2) {
      t = slide(t, 3, 0.055, 0.025, Math.hypot(a - 0.075, (b - 0.035) * 1.3, 0));
      t = slide(t, 3, 0.02, 0.0, Math.max(a - 0.13, Math.abs(b + 0.05) - 0.012));
    }
    // The brow of the hood stays clean, or its stains look like a second pair of eyes.
    if (z > 0.2 && y > 2.0 && x < 0.4) t = Math.min(t, 1);
    return Math.max(0.1, Math.min(3, t));
  };
  s.hide([
    ...torso({ w: 1.12, gut: 0.16, arm: 1.2, leg: 1.2 }),
    lump('chest', [0, 2.06, -0.16], [0.5, 0.36, 0.42], [0.3, 0, 0], { k: 0.14 }), ...sole(1.3),
    ...fist('handL', [1.05, 0.78, 0.15], 1.4, 0.5), ...skull
  ], paint, {
    step: 0.105,
    closer: [
      [[0, 1.66, 0.3], [0.36, 2.2, 0.8], 0.045],
      [[0.74, 0.3, -0.2], [1.42, 1.0, 0.52], 0.066],
      [[0.1, -0.05, -0.2], [0.72, 0.2, 0.5], 0.07],
    ],
    legs: 3,
    grain: 0.5,
  });
  s.hide(
    [
      at.loft(
        'jaw',
        [
          [0, -0.13, 0.09, 0.1, 0.045, 0.06], [0, -0.13, 0.0, 0.16, 0.05, 0.08],
          [0, -0.09, -0.1, 0.17, 0.05, 0.08],
        ]
      ),
    ],
    (x, y, z, n) => (n.y > 0.4 ? 3 : 2.1),
    { step: 0.065, legs: 3, grain: 0.5 },
  );
  // Broken roots for teeth, and a pale marsh light in the hollow of the eyes.
  teeth(
    s, 'jaw',
    [
      [0.11, -0.1, 0.075, 0.1, 0.05], [0.055, -0.1, 0.115, 0.06, 0.042], [0.0, -0.1, 0.125, 0.075, 0.044],
    ].map(at),
    { down: false, tint: [0x5a4a30, 0xd0c088] }
  );
  teeth(
    s, 'head', [[0.085, -0.025, 0.09, 0.06, 0.044], [0.03, -0.02, 0.115, 0.045, 0.04]].map(at),
    { tint: [0x5a4a30, 0xd0c088] }
  );
  eye(
    s, at([0.075, 0.032, 0.062]), at.way([0.3, 0.04, 1]), 0.12, 0xd8ff5a,
    { slant: 0.45, hood: 0.5, glow: true, lid: 0x141608, deep: 0.2 }
  );
  const moss = { shade: [0.55, 1.12], jag: 0.55, rise: 0.2, layer: pelt.mane };
  for (const [line, flow, long, count, seed, tone, tip] of [
    [[[0.02, 2.14, 0.48], [0.2, 2.12, 0.42], [0.34, 1.98, 0.36]], [0.2, -0.5, 1], 0.24, 7, 71, 1.4, 0.2],
    [[[0.02, 1.72, 0.62], [0.16, 1.74, 0.58], [0.3, 1.86, 0.46]], [0.05, -1, 0.05], 0.5, 8, 72, 1.6, 0.5],
    [[[0.02, 2.36, -0.04], [0.32, 2.3, -0.04], [0.62, 2.2, 0]], [0.2, 0.1, -1], 0.46, 9, 73, 1.2, 0.1],
    [[[0.02, 2.1, -0.52], [0.34, 2.04, -0.46], [0.66, 2.0, -0.28]], [0.05, -1, -0.3], 0.6, 9, 74, 1.7, 0.6],
    [[[0.56, 2.1, 0.32], [0.84, 2.2, 0.18], [1.06, 2.02, -0.02]], [0.4, -1, 0.3], 0.5, 8, 75, 1.3, 0.2],
    [[[0.9, 1.6, 0.24], [1.14, 1.54, 0.06], [1.04, 1.5, -0.2]], [0.2, -1, 0], 0.46, 7, 76, 1.8, 0.7],
    [[[0.94, 1.24, 0.24], [1.22, 1.2, 0.1], [1.1, 1.18, -0.14]], [0.15, -1, 0], 0.4, 7, 77, 1.9, 0.8],
    [
      [[0.02, 1.2, 0.56], [0.46, 1.22, 0.3], [0.56, 1.2, -0.06], [0.3, 1.18, -0.36]], [0.05, -1, 0.05], 0.52,
      13, 78, 1.8, 0.6,
    ],
    [[[0.36, 0.6, 0.28], [0.58, 0.58, 0.04], [0.38, 0.56, -0.2]], [0.1, -1, 0], 0.36, 8, 79, 2, 0.9],
  ])
    s.fringe(line, flow, long, { ...moss, teeth: count, seed, tone, tip });
  // Things grow on it: shelf mushrooms on one shoulder, reeds on the back, a root through the other shoulder.
  for (
    const [x, y, z, r, tilt] of [
      [0.72, 2.26, 0.06, 0.3, 0.2], [0.92, 2.16, 0.14, 0.22, 0.5], [0.6, 2.34, -0.14, 0.2, 0],
      [0.86, 2.2, -0.16, 0.16, 0.4],
    ]
  ) {
    const [u, v] = [Math.sin(tilt), Math.cos(tilt)],
      up = (n) => [x + u * n * r, y + v * n * r, z];
    s.tube(
      [[...up(-0.5), r * 0.24], [...up(0.35), r * 0.2]], 0xe4d8b0,
      { sides: 6, bone: 'armL', layer: pelt.plain }
    );
    s.tube(
      [
        [...up(0.3), r * 0.5, r * 0.5, 0.45], [...up(0.34), r * 1.05, r * 1.05, 0.7],
        [...up(0.5), r * 0.95, r * 0.95, 1.05], [...up(0.68), r * 0.5, r * 0.5, 1.15], [...up(0.72), 0],
      ],
      [0xf0d8a0, 0xd8783a, 0xe89a4a], { sides: 9, smooth: 1, bone: 'armL', layer: pelt.sleek }
    );
  }
  for (
    const [x, z, h, lean, head] of [
      [-0.1, -0.34, 0.95, -0.12, 1], [0.12, -0.42, 0.8, 0.14, 1], [-0.28, -0.3, 0.66, -0.3, 0],
      [0.3, -0.3, 0.7, 0.3, 0], [0.02, -0.22, 0.6, 0.02, 0],
    ]
  ) {
    s.tube(
      [
        [x, 2.2, z, 0.04], [x + lean * 0.5, 2.2 + h * 0.6, z - 0.06, 0.03],
        [x + lean, 2.2 + h, z - 0.16, head ? 0.018 : 0],
      ],
      [0x4c5a26, 0xa8b050], { sides: 4, bone: 'chest', layer: pelt.plain }
    );
    if (head) s.tube(
      [
        [x + lean * 0.8, 2.2 + h * 0.86, z - 0.12, 0.03], [x + lean * 0.84, 2.2 + h * 0.9, z - 0.13, 0.085],
        [x + lean, 2.2 + h * 1.12, z - 0.18, 0.08], [x + lean * 1.03, 2.2 + h * 1.16, z - 0.19, 0.0],
      ],
      0x6a3f22, { sides: 7, bone: 'chest', layer: pelt.fur }
    );
  }
  s.husk(
    [
      [-0.6, 2.0, -0.1, 0.16, 0.16, 0.6], [-0.86, 2.36, -0.1, 0.13, 0.13, 0.9],
      [-0.94, 2.62, 0.02, 0.09, 0.09, 1], [-1.14, 2.82, 0.06, 0, 0, 1.1],
    ],
    [0x3e2e1e, 0x7a5c3a], { bone: 'armR', section: sixfold, layer: pelt.leather }
  );
  s.husk(
    [[-0.9, 2.44, -0.06, 0.07, 0.07, 0.8], [-0.78, 2.7, -0.12, 0.05, 0.05, 1], [-0.8, 2.86, -0.1, 0, 0, 1.1]],
    [0x4a3826, 0x7a5c3a], { bone: 'armR', section: sixfold, layer: pelt.leather }
  );
  return s;
}
hulks['Bog beast'] = species(
  bogBeast,
  (rig, group) =>
    lumber(
      rig, group,
      {
        attack: 'slam', time: 1.15, crouch: 0.08, lean: 0.12, sway: 0.13, bob: 0.06, reach: 0.36, lift: 0.17,
        swing: 0.36, hang: [-0.16, 0.14, -0.3], breath: 1.2, gape: 0.1, back: false,
      }
    ),
  { scale: 0.98, dyes: [0xc4d468, 0x7a963c, 0x54452c, 0x17180e] },
);

function gargoyle() {
  const at = frame([0, 2.12, 0.48], 0.2, 1.3);
  const s = new Beast(
    joints(at, [
      ['wingL', 'chest', 0.2, 1.96, -0.32],
      ['tipL', 'wingL', 0.72, 2.72, -0.62],
      ['tail1', 'root', 0, 1.06, -0.26],
      ['tail2', 'tail1', 0, 0.72, -0.62],
      ['tail3', 'tail2', 0, 0.5, -1.02],
    ]),
  );
  const skull = [
    at.lump('head', [0, 0.05, -0.05], [0.14, 0.14, 0.17], [0, 0, 0], { k: 0.05 }),
    at.loft('head', [
      [0, -0.03, 0.2, 0.06, 0.05, 0.045],
      [0, -0.02, 0.12, 0.09, 0.075, 0.06],
      [0, 0, 0.0, 0.12, 0.11, 0.09],
    ]),
    at.loft('head', [
      [0, 0.07, 0.13, 0.03, 0.028],
      [0.065, 0.105, 0.1, 0.036, 0.028],
      [0.125, 0.14, 0.02, 0.03, 0.026],
    ], { k: 0.025 }), // prettier-ignore
    at.lump('head', [0.04, 0.02, 0.19], [0.03, 0.026, 0.03], [0, 0.4, 0], { k: 0.022 }),
    at.lump('head', [0.062, 0.045, 0.125], [0.036, 0.022, 0.04], [0, 0.4, 0], { k: 0.016, carve: true }),
  ];
  const paint = (x, y, z, n) => {
    const [a, b, c] = at.home(x, y, z);
    // Weathered above, dark below, with rain streaks down the chest and lichen on the shoulders.
    let t = 1.5 - 0.75 * n.y + 0.3 * Math.sin(x * 22 + Math.sin(y * 5)) * smooth(0.3, 0, Math.abs(n.y));
    t = slide(t, 2.4, 0.7, 0.1, y);
    if (y > 1.85 && c > 0) t = slide(
      t, 3, 0.05, 0.028, Math.hypot(a - 0.064, (b - 0.045) * 1.3, (c - 0.12) * 0.7)
    );
    const moss = smooth(0.55, 0.9, n.y) * smooth(1.7, 2, y) * smooth(
      -0.1, 0.5, Math.sin(x * 13) * Math.cos(z * 11)
    );
    return [Math.max(0, Math.min(3, t)), 1, moss > 0.4 ? 0xb8d0a0 : 0xffffff];
  };
  s.hide([...torso(
    { w: 0.94, gut: -0.05, arm: 0.92, leg: 0.95 }
  ), ...sole(1.05), ...fist('handL', [1.02, 0.8, 0.15], 1.05, 0.25), ...skull,
    loft(
      ['root', 'tail1', 'tail2', 'tail3'],
      [
        [0, 1.08, -0.2, 0.15, 0.16], [0, 0.88, -0.44, 0.11, 0.11], [0, 0.6, -0.82, 0.09, 0.09],
        [0, 0.48, -1.3, 0.075, 0.075],
      ]
    )], paint, {
    step: 0.105,
    closer: [
      [[0, 1.86, 0.3], [0.32, 2.42, 0.86], 0.037],
      [[0.78, 0.36, -0.14], [1.32, 0.98, 0.46], 0.052],
      [[0.12, -0.05, -0.2], [0.66, 0.2, 0.46], 0.064],
    ],
    layer: pelt.stone,
    legs: 3,
    grain: 0.6,
  });
  s.hide(
    [
      at.loft(
        'jaw',
        [
          [0, -0.115, 0.18, 0.05, 0.035, 0.045], [0, -0.1, 0.09, 0.085, 0.04, 0.06],
          [0, -0.07, -0.02, 0.11, 0.05, 0.07],
        ],
        { k: 0.03 }
      ),
    ],
    (x, y, z, n) => (n.y > 0.4 ? 3 : 1.9),
    { step: 0.052, layer: pelt.stone, legs: 3, grain: 0.6 },
  );
  const chalk = { tint: [0x8c8698, 0xe6e0ec] };
  teeth(
    s, 'jaw',
    [
      [0.045, -0.085, 0.18, 0.09, 0.038], [0.016, -0.085, 0.2, 0.034, 0.028],
      [0.066, -0.075, 0.11, 0.04, 0.034],
    ].map(at),
    { down: false, ...chalk }
  );
  teeth(s, 'head', [[0.038, -0.066, 0.215, 0.08, 0.036], [0.064, -0.066, 0.15, 0.04, 0.034]].map(at), chalk); // prettier-ignore
  eye(
    s, at([0.064, 0.044, 0.118]), at.way([0.4, 0.05, 1]), 0.074, 0xd050ff,
    { slant: 0.55, hood: 0.55, glow: true, lid: 0x16101f, deep: 0.1 }
  );
  const rock = [0x34304a, 0x68627e, 0xa6a0b8],
    hard = { layer: pelt.stone, section: sixfold, pair: true };
  s.husk(
    [
      [0.08, 0.16, -0.02, 0.1, 0.1, 0.6], [0.14, 0.28, -0.1, 0.095, 0.095, 0.9],
      [0.19, 0.38, -0.24, 0.07, 0.07, 1], [0.2, 0.42, -0.42, 0, 0, 1.2],
    ].map(at),
    rock, { ...hard, bone: 'head' }
  );
  s.husk(
    [
      [0.12, 0.05, -0.03, 0.05, 0.1, 0.7], [0.22, 0.12, -0.1, 0.03, 0.1, 1], [0.34, 0.24, -0.2, 0, 0, 1.2],
    ].map(at),
    rock, { ...hard, bone: 'head' }
  );
  for (
    const [y, z, k] of [
      [2.18, -0.2, 0.9], [2.0, -0.36, 1.1], [1.76, -0.4, 1.1], [1.5, -0.36, 1], [1.26, -0.34, 0.8],
    ]
  )
    s.husk(
      [
        [0, y + 0.06, z + 0.08, 0.1 * k, 0.16 * k, 0.6], [0, y + 0.08 * k, z - 0.1 * k, 0.06 * k, 0.1 * k, 1],
        [0, y + 0.06, z - 0.24 * k, 0, 0, 1.2],
      ],
      rock, { ...hard, pair: false, bone: y > 1.4 ? 'chest' : 'root' }
    );
  s.husk(
    [[0, 0.48, -1.2, 0.07, 0.07, 0.8], [0, 0.48, -1.32, 0.26, 0.06, 1], [0, 0.48, -1.56, 0, 0, 1.2]], rock,
    { ...hard, pair: false, bone: 'tail3' }
  );
  for (const i of [-1, 0, 1, 2]) claw(
    s, 'handL', [1.08 - 0.01 * i, 0.48, 0.12 + i * 0.085], 0.13, 0x2c283a, { hook: 0.7 }
  );
  for (const i of [-1.4, -0.35, 0.55, 1.35]) claw(
    s, 'footL', [0.39 + i * 0.095, 0.055, 0.4 - 0.03 * Math.abs(i)], 0.085, 0x2c283a
  );
  // Violet light in the cracks: this one is not only stone.
  for (const path of [
    [[0.1, 1.98, 0.5], [0.16, 1.88, 0.5], [0.1, 1.78, 0.5], [0.2, 1.68, 0.5]],
    [[0.3, 1.94, 0.5], [0.24, 1.86, 0.5], [0.34, 1.78, 0.5]],
    [[0.06, 1.5, 0.5], [0.12, 1.42, 0.5], [0.05, 1.32, 0.5]],
  ])
    s.tube(
      path.map(
        (q, i) => {
          const { p, n } = s.on(q);
          p.addScaledVector(n, 0.002);
          return [p.x, p.y, p.z, [0, 0.03, 0.022, 0][i + (path.length < 4 && i ? 1 : 0)]];
        }
      ),
      0x8a30e8, { layer: pelt.glow, sides: 4, pair: true, bone: 'chest' }
    );
  // Wings: an arm, a wrist with a hook, four fingers, and a skin between them that hangs in scallops.
  const root = [0.2, 1.96, -0.32],
    wrist = [0.72, 2.72, -0.62],
    tips = [[1.78, 2.5, -0.98], [1.62, 1.78, -1.0], [1.2, 1.24, -0.9], [0.66, 1.06, -0.66]]; // prettier-ignore
  s.husk(
    [[...root, 0.17, 0.17, 0.7], [0.36, 2.36, -0.5, 0.12, 0.12, 0.95], [...wrist, 0.13, 0.13, 1]], rock,
    { ...hard, bone: 'wingL' }
  );
  s.husk(
    [[0.72, 2.68, -0.62, 0.1, 0.1, 0.8], [0.74, 2.9, -0.58, 0.07, 0.07, 1], [0.84, 3.02, -0.5, 0, 0, 1.2]],
    rock, { ...hard, bone: 'tipL' }
  );
  const between = (p, q, t) => p.map((n, i) => n + (q[i] - n) * t);
  const bend = (q, t) => {
    const p = between(wrist, q, t);
    p[1] += 0.18 * Math.sin(Math.PI * t);
    p[2] -= 0.08 * Math.sin(Math.PI * t);
    return p;
  };
  for (const q of tips)
    s.husk(
      [0, 0.34, 0.68, 1.04].map(
        (t, i) => [
          ...bend(q, t), ...[0.075, 0.06, 0.045, 0].slice(i, i + 1).flatMap((n) => [n, n]),
          [0.8, 0.95, 1, 1.2][i],
        ]
      ),
      rock, { ...hard, edges: false, bone: 'tipL' }
    );
  const rows = [];
  tips.forEach((q, i) => {
    rows.push([q, 1]);
    if (tips[i + 1]) rows.push([between(q, tips[i + 1], 0.5), 0.84]);
  });
  rows.push([root, 1]);
  const net = rows.flatMap(([q, far]) => [0.04, 0.35, 0.7, 1].map((t) => bend(q, t * far)));
  for (const lift of [0.012, -0.012])
    s.sheet(
      net.map(([x, y, z]) => [x, y, z + lift]), 4, lift > 0 ? 0x6a5a8c : 0x54486e,
      { layer: pelt.membrane, bone: 'tipL', pair: true, tile: [1.2, 1.2] }
    );
  return s;
}
hulks.Gargoyle = species(
  gargoyle,
  (rig, group) =>
    lumber(rig, group, {
      attack: 'swipe',
      time: 0.85,
      crouch: 0.14,
      lean: 0.2,
      swing: 0.5,
      reach: 0.42,
      hang: [-0.3, 0.16, -0.5],
      breath: 1.1,
      gape: 0.08,
      back: false,
      // The wings hang like a cloak, open in a threat, and beat to throw its weight about.
      also(t, { go, wind, coil, blow, hurt, fall, breath, brisk, c }) {
        const beat = Math.sin(Math.PI * 4 * c) * go * brisk,
          open = Math.min(1, 0.75 * wind + 0.8 * coil + 0.5 * blow + 0.4 * hurt + 0.45 * go * brisk);
        for (const [side, s] of [
          ['L', 1],
          ['R', -1],
        ]) {
          rig['wing' + side].rotation.set(
            0.16 - 0.3 * open + 0.02 * breath + 0.18 * beat,
            s * (0.75 - 0.95 * open + 0.22 * beat - 1.15 * fall), s * (0.3 - 0.45 * open - 0.7 * fall)
          );
          rig['tip' + side].rotation.set(0, s * (0.5 - 0.6 * open + 0.3 * beat), s * (0.12 - 0.2 * open)); // prettier-ignore
        }
        ['tail1', 'tail2', 'tail3'].forEach((name, i) =>
          rig[name].rotation.set(
            0.1 * go - 0.15 * coil + (i ? 0.15 : -1.35) * fall,
            (0.14 + 0.06 * i) * Math.sin(t * 1.6 - i * 0.8) * (1 - fall), 0
          ),
        );
      },
    }),
  { scale: 0.96, dyes: [0xc2bed0, 0x87829a, 0x565168, 0x1c1828] },
);
