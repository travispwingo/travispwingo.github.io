import { species } from './sculpt.js';
import { pelt } from './pelt.js';
import { Beast, frame, loft, lump, slide } from './anatomy.js';
import { eye } from './features.js';
import { claws, paw } from './canines.js';
import { mood, turn, chain, sway, legs, topple } from './gait.js';
import { buckle, saddle } from './tack.js';

// The Skywing carries travellers between towns: eagle before, lion behind, and always drawn in flight.
const wing = [
  [0.32, 1.5, 0.42],
  [1.12, 1.86, 0.1],
  [2.06, 2.0, 0.56],
];
const kit = { cloth: 0x2f4a6b, trim: 0xd9bd78, strap: 0x6e4428 };
const horn = { layer: pelt.horn, bone: 'head' };

function skywing() {
  const at = frame([0, 1.98, 1.16], 0.12, 1.06);
  const s = new Beast([
    ['root', null, 0, 1.25, -0.2],
    ['chest', 'root', 0, 1.3, 0.4],
    ['neck', 'chest', 0, 1.48, 0.78],
    ['head', 'neck', 0, 1.88, 1.08],
    ['jaw', 'head', ...at([0, -0.13, 0.08])],
    ['tail1', 'root', 0, 1.34, -0.92],
    ['tail2', 'tail1', 0, 1.28, -1.3],
    ['tail3', 'tail2', 0, 1.3, -1.7],
    ['tail4', 'tail3', 0, 1.36, -2.1],
    ['armL', 'chest', 0.28, 1.12, 0.62],
    ['foreL', 'armL', 0.3, 0.82, 0.86],
    ['pawL', 'foreL', 0.3, 0.46, 0.74],
    ['hipL', 'root', 0.24, 1.16, -0.7],
    ['shinL', 'hipL', 0.28, 0.82, -0.52],
    ['hockL', 'shinL', 0.28, 0.6, -0.96],
    ['wing1L', 'chest', ...wing[0]],
    ['wing2L', 'wing1L', ...wing[1]],
    ['wing3L', 'wing2L', ...wing[2]],
  ]);
  const trunk = loft(
    ['chest', 'chest', 'chest', 'root', 'root', 'root', 'root'],
    [
      [0, 1.3, 0.9, 0.17, 0.2, 0.22],
      [0, 1.28, 0.66, 0.34, 0.36, 0.38],
      [0, 1.26, 0.32, 0.39, 0.36, 0.4],
      [0, 1.27, 0.0, 0.34, 0.32, 0.32],
      [0, 1.28, -0.34, 0.31, 0.3, 0.28],
      [0, 1.28, -0.66, 0.32, 0.3, 0.32],
      [0, 1.3, -0.92, 0.15, 0.17, 0.2],
    ],
  );
  const neck = loft(
    ['head', 'neck', 'neck', 'chest', 'chest'],
    [
      [0, 2.0, 1.08, 0.18, 0.17, 0.2],
      [0, 1.84, 0.99, 0.22, 0.21, 0.26],
      [0, 1.62, 0.84, 0.3, 0.27, 0.34],
      [0, 1.44, 0.6, 0.35, 0.3, 0.38],
      [0, 1.36, 0.3, 0.3, 0.28, 0.3],
    ],
    { k: 0.1 },
  );
  const foreleg = loft('armL', [
    [0.25, 1.28, 0.54, 0.18, 0.27, 0.23],
    [0.28, 1.06, 0.62, 0.185, 0.23, 0.21],
    [0.3, 0.89, 0.76, 0.145, 0.16, 0.15],
    [0.3, 0.77, 0.835, 0.1, 0.11, 0.1],
  ]);
  const hindleg = loft(
    ['hipL', 'hipL', ['hipL', 'shinL'], 'shinL', ['shinL', 'hockL'], 'hockL', 'hockL'],
    [
      [0.2, 1.22, -0.66, 0.18, 0.3, 0.28],
      [0.25, 1.02, -0.6, 0.18, 0.27, 0.22],
      [0.28, 0.84, -0.56, 0.14, 0.18, 0.14],
      [0.28, 0.73, -0.76, 0.1, 0.12, 0.1],
      [0.28, 0.62, -0.92, 0.082, 0.088, 0.09],
      [0.28, 0.48, -0.93, 0.08, 0.08, 0.08],
      [0.28, 0.36, -0.9, 0.09, 0.08, 0.085],
    ],
  );
  const tail = loft(
    ['root', 'tail1', 'tail2', 'tail3', 'tail4'],
    [
      [0, 1.36, -0.84, 0.1],
      [0, 1.32, -1.08, 0.068],
      [0, 1.29, -1.4, 0.055],
      [0, 1.31, -1.76, 0.048],
      [0, 1.37, -2.12, 0.05],
    ],
    { k: 0.06 },
  );
  const arm = loft(
    ['wing1L', ['wing1L', 'wing2L'], ['wing2L', 'wing3L'], 'wing3L'],
    [
      [0.26, 1.46, 0.42, 0.16],
      [...wing[1], 0.1],
      [...wing[2], 0.075],
      [2.5, 1.98, 0.34, 0.03],
    ],
  );
  const skull = [
    at.lump('head', [0, 0.02, 0.03], [0.185, 0.175, 0.23]),
    // A frowning ridge that overhangs each eye.
    at.loft('head', [
      [0.05, 0.09, 0.24, 0.04, 0.035],
      [0.13, 0.11, 0.16, 0.05, 0.04],
      [0.18, 0.09, 0.0, 0.04, 0.036],
    ]),
    at.lump('head', [0.15, 0.03, 0.15], [0.04, 0.032, 0.06], [0, 0.6, 0], { k: 0.03, carve: true }),
  ];
  const paint = (x, y, z, n) => {
    const [a, b, c] = at.home(x, y, z);
    if (z > 0.86 && y > 1.6)
      return slide(0, 3, 0.062, 0.044, Math.hypot(a - 0.15, (b - 0.035) * 1.2, (c - 0.15) * 0.8));
    if (x > 0.44) return slide(2, 3, 0.1, 0.7, n.y);
    // White hackles darken through gold into a tawny hide with a pale belly.
    let t = slide(1, 2, 0.98, 1.2, y - 0.12 * Math.min(0, n.y));
    t = slide(t, 2.5, 1.46, 1.6, y + 0.1 * Math.min(0, z));
    t = slide(t, 1, 0.46, 0.8, z);
    return slide(t, 0, 0.78, 0.94, z + 0.6 * (y - 1.6));
  };
  s.hide(
    [trunk, neck, foreleg, hindleg, tail, arm, ...paw('hockL', 0.28, -0.88, 1.25, { y: 0.24 }), ...skull],
    paint,
    {
      step: 0.092,
      closer: [
        [[0, 1.72, 0.96], [0.3, 2.3, 1.5], 0.042],
        [[0.08, 0.2, -1.08], [0.5, 0.56, -0.5], 0.042],
        [[0, 1.2, -2.24], [0.14, 1.48, -1.02], 0.036],
      ],
      legs: 0.9,
      grain: 0.7,
    },
  );

  // Hooked beak in three tones over an open lower mandible.
  s.tube(
    [
      [0, -0.03, 0.17, 0.27, 0.24],
      [0, -0.025, 0.29, 0.23, 0.23, 1.1],
      [0, -0.05, 0.42, 0.17, 0.2, 1.15],
      [0, -0.14, 0.52, 0.11, 0.14],
      [0, -0.24, 0.53, 0.05],
      [0, -0.31, 0.49, 0],
    ].map((p) => at(p)),
    [0xe8b04a, 0xd98f2c, 0x4a2a1c],
    { sides: 10, smooth: 2, tile: [1, 0.3], ...horn, layer: pelt.plain },
  );
  s.tube(
    [
      [0, -0.15, 0.12, 0.17, 0.09],
      [0, -0.17, 0.28, 0.14, 0.08],
      [0, -0.2, 0.41, 0],
    ].map((p) => at(p)),
    [0xd98f2c, 0x7a4420],
    {
      sides: 7,
      smooth: 1,
      ...horn,
      layer: pelt.plain,
      bone: 'jaw',
    },
  );
  eye(s, at([0.155, 0.035, 0.145]), at.way([0.82, 0.12, 0.56]), 0.11, 0xf0b828, { slant: 0.35, spot: 0.36 });

  // Hackles fall in tiers from the brow to the breast, each a shade warmer than the last.
  const tiers = [
    [
      [0, 2.13, 1.1],
      [0.13, 2.08, 1.06],
      [0.2, 1.94, 1.06],
      [0.15, 1.82, 1.14],
    ],
    [
      [0, 2.06, 0.94],
      [0.17, 1.98, 0.94],
      [0.24, 1.82, 0.98],
      [0.16, 1.68, 1.12],
    ],
    [
      [0, 1.94, 0.8],
      [0.2, 1.84, 0.82],
      [0.29, 1.66, 0.88],
      [0.18, 1.5, 1.06],
    ],
    [
      [0, 1.8, 0.62],
      [0.22, 1.7, 0.64],
      [0.35, 1.5, 0.72],
      [0.22, 1.28, 0.96],
    ],
    [
      [0.02, 1.68, 0.4],
      [0.22, 1.6, 0.44],
      [0.38, 1.36, 0.56],
      [0.24, 1.08, 0.82],
    ],
  ];
  tiers.forEach((line, i) =>
    s.fringe(line, [0.08, -0.7, -0.75], 0.27 + 0.03 * i, {
      teeth: 7 + 2 * i,
      seed: 3 + i * 2,
      rise: 0.16,
      jag: 0.5,
      wide: 1.15,
      tone: [0, 0, 0.3, 0.9, 1.6][i],
      tip: [0, 0, 0, 0.7, 1.1][i],
      shade: [0.7, 1.08],
    }),
  );
  s.fringe(
    [
      [0.02, 2.17, 1.14],
      [0.06, 2.16, 1.0],
      [0.05, 2.08, 0.84],
    ],
    [0.1, 0.35, -1],
    0.34,
    { teeth: 5, seed: 21, rise: 0.4, jag: 0.6, tone: 0, tip: 0.8 },
  );
  // Feathered thighs: one fall down the outside, then two that close like a cuff over the shank.
  for (const [line, long, seed, teeth] of [
    [
      [
        [0.42, 1.18, 0.4],
        [0.45, 1.06, 0.54],
        [0.42, 0.98, 0.76],
      ],
      0.24,
      23,
      6,
    ],
    [
      [
        [0.36, 0.86, 0.94],
        [0.44, 0.86, 0.8],
        [0.38, 0.88, 0.63],
      ],
      0.22,
      25,
      5,
    ],
    [
      [
        [0.34, 0.86, 0.94],
        [0.17, 0.87, 0.8],
        [0.3, 0.88, 0.63],
      ],
      0.22,
      27,
      5,
    ],
  ])
    s.fringe(line, [0, -1, 0.1], long, { teeth, seed, rise: 0.12, jag: 0.5, tone: 1.5, tip: 1 });

  // Flight feathers, long at the hand and short at the shoulder, under two tiers of coverts.
  const along = (t) => {
    const k = Math.min(1, Math.floor(t)),
      p = wing[k],
      q = wing[k + 1];
    return p.map((n, j) => n + (q[j] - n) * (t - k));
  };
  const vane = { pair: true, coat: false, steps: 4 };
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    s.quill(
      [2.02 + 0.44 * t, 1.985, 0.52 - 0.16 * t],
      [0.3 + 1.05 * t, 0, -1 + 0.62 * t],
      1.62 + 0.42 * Math.sin(t * 2.6),
      0.33,
      [0xe6d3a8, 0x6b452c, 0x2b1c1a],
      { ...vane, bone: 'wing3L', up: [-0.08, 1, 0], droop: 0.1, bow: 0.05 },
    );
  }
  for (let i = 0; i < 8; i++)
    s.quill(
      along(1.02 + (i / 8) * 0.98),
      [0.02 + 0.05 * i, -0.02, -1],
      1.18 + 0.05 * i,
      0.3,
      [0xe6d3a8, 0xa8713c, 0x3a251d],
      {
        ...vane,
        bone: 'wing2L',
        up: [-0.14, 1, 0],
        droop: 0.14,
      },
    );
  for (let i = 0; i < 6; i++)
    s.quill(along(0.18 + i * 0.15), [0, -0.03, -1], 0.98 + 0.03 * i, 0.29, [0xe6d3a8, 0xa8713c, 0x3a251d], {
      ...vane,
      bone: 'wing1L',
      up: [-0.35, 1, 0],
      droop: 0.16,
    });
  for (const [tier, long, tints] of [
    [0, 0.72, [0x4a3022, 0x8a5a32, 0xd2ab6e]],
    [1, 0.44, [0x3a251d, 0x5c3a26, 0xb9813f]],
  ])
    for (let i = 0; i < 16; i++) {
      const t = 0.1 + i * 0.172,
        hand = t > 2,
        // On the hand they fan out with the feathers beneath them.
        fan = Math.max(0, t - 2) * 1.45,
        root = hand ? [2.02 + 0.44 * fan, 1.985, 0.52 - 0.16 * fan] : along(t);
      s.quill(
        [root[0], root[1] + 0.07 + 0.035 * tier, root[2] + 0.02],
        hand
          ? [0.3 + 1.05 * fan, 0, -1 + 0.62 * fan]
          : [0.05 + 0.2 * Math.max(0, t - 1), 0.02, -1 + 0.28 * Math.max(0, t - 1.6)],
        long * (0.85 + 0.1 * t),
        0.27,
        tints,
        {
          ...vane,
          bone: t < 1 ? 'wing1L' : hand ? 'wing3L' : 'wing2L',
          up: [t < 1 ? -0.35 : hand ? -0.08 : -0.12, 1, 0],
          bow: hand ? 0.05 : 0.1,
          // Coverts lie on the flight feathers, so none may dip through them.
          droop: hand ? 0 : tier ? -0.16 : -0.05,
          steps: 3,
        },
      );
    }
  for (let i = -2; i <= 2; i++)
    s.quill(
      [0.05 * i, 1.38, -0.94],
      [0.32 * i, 0.12, -1],
      0.72 - 0.06 * Math.abs(i),
      0.26,
      [0xe6cf9e, 0xa8713c, 0x3a251d],
      {
        coat: false,
        bone: 'tail1',
      },
    );

  // Talons: scaled shank and four hooked toes, tucked for flight.
  const scaled = { layer: pelt.plain, pair: true };
  s.tube(
    [
      [0.3, 0.84, 0.84, 0.19, 0.2],
      [0.3, 0.72, 0.82, 0.15, 0.17],
      [0.3, 0.6, 0.79, 0.135, 0.15],
      [0.3, 0.46, 0.74, 0.17, 0.18],
    ],
    [0x8a5222, 0xe0a24a, 0x9a5f28, 0xe0a24a, 0x9a5f28, 0xe0a24a, 0xb87430],
    { ...scaled, sides: 7, smooth: 1, bone: 'foreL' },
  );
  for (const [x, z] of [
    [-0.1, 0.2],
    [0, 0.25],
    [0.1, 0.2],
    [0, -0.14],
  ]) {
    s.tube(
      [
        [0.3, 0.46, 0.74, 0.13],
        [0.3 + x * 0.7, 0.41, 0.74 + z * 0.7, 0.11],
        [0.3 + x, 0.32, 0.74 + z, 0.095],
      ],
      0xd08c30,
      {
        ...scaled,
        sides: 6,
        smooth: 1,
        bone: 'pawL',
      },
    );
    s.spike([0.3 + x, 0.34, 0.74 + z], [0.3 + x * 1.1, 0.2, 0.74 + z * 1.12], 0.075, 0x2c1f1e, {
      bone: 'pawL',
      layer: pelt.plain,
      pair: true,
      bend: [0, 0.02, z * 0.14],
      sides: 5,
    });
  }
  claws(s, 'hockL', 0.28, -0.88, 1.25, 0x2c1f1e, 0.05, { y: 0.24 });
  // Lion's tuft.
  for (const [x, y, seed] of [
    [0.03, 0.03, 31],
    [0.03, -0.03, 33],
  ])
    s.fringe(
      [
        [x, 1.36 + y, -2.02],
        [x * 1.2, 1.38 + y, -2.12],
        [x * 0.3, 1.38 + y * 1.5, -2.16],
      ],
      [0.3, y * 6, -1],
      0.34,
      { teeth: 4, seed, rise: 0.3, tone: 2.8, tip: 2.4, bone: 'tail4' },
    );

  s.spare(() =>
    saddle(s, kit, {
      drop: 0.29,
      back: 0.24,
      bone: 'root',
      hang: 1.35,
      over: [trunk, hindleg],
      cling: 'root',
    }),
  );
  buckle(
    s,
    kit.strap,
    [
      [0.5, 1.4, 0.1],
      [0.56, 1.24, 0.44],
      [0.4, 1.06, 0.78],
      [0.2, 1.04, 0.92],
      [0, 1.04, 0.98],
    ],
    0.085,
    [0, 1, 0],
  );
  buckle(
    s,
    kit.strap,
    [
      [0.36, 1.2, -0.14],
      [0.32, 1.02, -0.14],
      [0.16, 0.94, -0.14],
      [0, 0.93, -0.14],
    ],
    0.085,
    [0, 0, 1],
  );
  return s;
}
export const flyers = {
  Skywing: species(
    skywing,
    (rig, group) => {
      const feel = mood(group),
        step = legs(rig, { stance: [0.5, 0.75] }),
        tail = chain(rig, 'tail');
      group.userData.seat = { y: 1.76, z: -0.36, pitch: 0, rest: 1.76 };
      return (t, moving, since = 9, casting = false) => {
        const { wind, hit, fall, alive } = feel(t, moving, since, casting);
        // The viewport lifts the rider on the same beat of 4.7 radians a second.
        const beat = Math.sin(t * 4.7) * alive,
          late = Math.sin(t * 4.7 - 0.9) * alive,
          last = Math.sin(t * 4.7 - 1.6) * alive;
        turn(rig.root, 0.03 * beat, 0, 0);
        turn(rig.chest, -0.03 * beat);
        turn(rig.neck, 0.18 - 0.05 * beat - 0.3 * wind, 0.1 * Math.sin(t * 0.7) * alive);
        turn(rig.head, -0.12 + 0.04 * beat + 0.2 * hit, 0.14 * Math.sin(t * 0.7 - 0.4) * alive);
        turn(rig.jaw, 0.05 + 0.4 * wind + 0.3 * Math.max(0, hit));
        step(0, 0, fall);
        rig.foreL.rotation.x = rig.foreR.rotation.x = 0.18 + 0.06 * late;
        rig.pawL.rotation.x = rig.pawR.rotation.x = 0.45 + 0.08 * last;
        rig.hockL.rotation.x = rig.hockR.rotation.x = 0.3 + 0.08 * late;
        for (const [side, s] of [
          ['L', 1],
          ['R', -1],
        ]) {
          turn(rig['wing1' + side], 0.08 * late, 0, s * (0.08 + 0.44 * beat));
          turn(rig['wing2' + side], 0.1 * late, s * 0.06 * late, s * (-0.06 + 0.3 * late));
          turn(rig['wing3' + side], 0, s * -0.1 * last, s * (-0.08 + 0.34 * last));
        }
        sway(tail, t, { speed: 1.7, wide: 0.12, wave: 0.7, lift: 0.05 });
        if (fall) topple(rig.root, fall, 0.4);
      };
    },
    { scale: 1.102, dyes: [0xf2ead8, 0xcda468, 0x94643a, 0x3e2a20] },
  ),
};
