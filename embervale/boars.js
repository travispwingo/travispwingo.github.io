import { species, sixfold } from './sculpt.js';
import { pelt } from './pelt.js';
import { Beast, frame, loft, lump, slide } from './anatomy.js';
import { bone as ivory, ear, eye, hoof, stroke, teeth } from './features.js';
import { roam } from './stride.js';

// The boar of Hearthvale, and the one that three generations of hunters have failed to bring home.
export const boars = {};

function boar(old = false) {
  const at = frame([0, 0.82, 0.98], 0.34, 1.24);
  const s = new Beast([
    ['root', null, 0, 0.79, -0.43],
    ['loin', 'root', 0, 0.85, -0.104],
    ['chest', 'loin', 0, 0.89, 0.2],
    ['neck', 'chest', 0, 0.89, 0.5],
    ['crest', 'neck', 0, 0.87, 0.74],
    ['head', 'crest', ...at([0, 0, -0.06])],
    ['jaw', 'head', ...at([0, -0.12, 0.06])],
    ['earL', 'head', ...at([0.15, 0.15, -0.02])],
    ['tail1', 'root', 0, 0.91, -0.75],
    ['tail2', 'tail1', 0, 0.83, -0.89],
    ['tail3', 'tail2', 0, 0.65, -0.95],
    ['bladeL', 'chest', 0.24, 1.05, 0.28],
    ['armL', 'bladeL', 0.28, 0.77, 0.48],
    ['foreL', 'armL', 0.3, 0.51, 0.32],
    ['pawL', 'foreL', 0.3, 0.235, 0.4],
    ['toeL', 'pawL', 0.3, 0.09, 0.42],
    ['hipL', 'root', 0.2, 0.79, -0.43],
    ['shinL', 'hipL', 0.27, 0.51, -0.238],
    ['hockL', 'shinL', 0.27, 0.304, -0.51],
    ['footL', 'hockL', 0.275, 0.09, -0.46],
  ]);
  const trunk = loft(
    ['chest', 'chest', 'chest', 'loin', 'loin', 'root', 'root'],
    [
      [0, 0.83, 0.7, 0.2, 0.28, 0.28],
      [0, 0.85, 0.48, 0.34, 0.4, 0.42],
      [0, 0.85, 0.2, 0.39, 0.45, 0.43],
      [0, 0.82, -0.074, 0.38, 0.39, 0.4],
      [0, 0.8, -0.31, 0.31, 0.33, 0.29],
      [0, 0.79, -0.57, 0.25, 0.25, 0.26],
      [0, 0.78, -0.73, 0.11, 0.13, 0.15],
    ],
  );
  const nape = loft(
    ['head', 'crest', 'neck', 'chest', 'chest'],
    [
      [0, 0.85, 0.92, 0.24, 0.24, 0.26],
      [0, 0.87, 0.72, 0.32, 0.36, 0.34],
      [0, 0.89, 0.46, 0.35, 0.42, 0.38],
      [0, 0.89, 0.18, 0.32, 0.43, 0.34],
      [0, 0.87, -0.059, 0.2, 0.32, 0.2],
    ],
    { k: 0.1 },
  );
  const foreleg = loft(
    ['armL', 'armL', ['armL', 'foreL'], 'foreL', ['foreL', 'pawL'], 'pawL', 'toeL'],
    [
      [0.25, 0.91, 0.42, 0.18, 0.27, 0.22],
      [0.285, 0.71, 0.41, 0.165, 0.23, 0.19],
      [0.295, 0.53, 0.355, 0.12, 0.13, 0.13],
      [0.3, 0.384, 0.38, 0.092, 0.09, 0.095],
      [0.3, 0.235, 0.405, 0.08, 0.08, 0.082],
      [0.3, 0.131, 0.415, 0.08, 0.082, 0.078],
      [0.3, 0.08, 0.43, 0.07, 0.07, 0.07],
    ],
  );
  const hindleg = loft(
    ['hipL', 'hipL', ['hipL', 'shinL'], 'shinL', ['shinL', 'hockL'], 'hockL', 'footL'],
    [
      [0.18, 0.8, -0.43, 0.19, 0.29, 0.27],
      [0.225, 0.66, -0.36, 0.185, 0.27, 0.23],
      [0.26, 0.51, -0.31, 0.125, 0.16, 0.14],
      [0.27, 0.407, -0.42, 0.094, 0.11, 0.095],
      [0.27, 0.292, -0.495, 0.076, 0.08, 0.082],
      [0.272, 0.166, -0.48, 0.074, 0.075, 0.074],
      [0.275, 0.08, -0.46, 0.068, 0.068, 0.068],
    ],
  );
  const skull = [
    at.loft('head', [
      [0, -0.066, 0.53, 0.088, 0.078, 0.072],
      [0, -0.06, 0.46, 0.086, 0.078, 0.07],
      [0, -0.045, 0.36, 0.104, 0.096, 0.086],
      [0, -0.015, 0.24, 0.134, 0.128, 0.112],
      [0, 0.022, 0.11, 0.172, 0.158, 0.14],
      [0, 0.04, -0.04, 0.21, 0.19, 0.19],
      [0, 0.03, -0.2, 0.22, 0.2, 0.22],
    ]),
    // The gristle disc, brows, cheeks and flews.
    at.lump('head', [0, -0.06, 0.555], [0.116, 0.1, 0.034], [-0.16, 0, 0], { k: 0.022 }),
    at.loft('head', [
      [0.035, 0.112, 0.225, 0.04, 0.036],
      [0.1, 0.14, 0.165, 0.05, 0.044],
      [0.178, 0.12, 0.06, 0.046, 0.042],
    ]),
    at.lump('head', [0.15, -0.06, 0.04], [0.085, 0.13, 0.15], [0, 0, 0.12]),
    at.lump('head', [0.088, -0.095, 0.3], [0.05, 0.055, 0.11], [0, 0.16, 0], { k: 0.035 }),
    at.lump('head', [0.142, 0.064, 0.17], [0.036, 0.026, 0.046], [0, 0.55, 0], { k: 0.024, carve: true }),
    at.lump('head', [0.044, -0.054, 0.597], [0.023, 0.03, 0.03], [0, 0, 0.3], { k: 0.012, carve: true }),
  ];
  const paint = (x, y, z, n) => {
    const [a, b, c] = at.home(x, y, z);
    if (c > 0 && y > 0.4) {
      let t = slide(2, 0.9, 0.0, -0.08, b - 0.1 * c);
      // The mane runs out in a point between the eyes, and the snout darkens towards its disc.
      if (b > 0.05) t = slide(t, 2.9, 0.12, 0.05, a + 0.42 * Math.max(0, c + 0.05));
      t = slide(t, 2.5, 0.3, 0.5, c + 0.25 * b);
      t = slide(t, 3, 0.05, 0.034, Math.hypot(a - 0.142, (b - 0.064) * 1.3, (c - 0.165) * 0.8));
      if (c > 0.5) return [0, slide(0.95, 0.3, 0.038, 0.024, Math.hypot(a - 0.044, b + 0.054)), 0xd98a84];
      return t;
    }
    let t = slide(
      0.9,
      2,
      0.47,
      0.67,
      y - 0.18 * Math.min(0, n.y) + 0.04 * Math.sin(z * 11) + 1.4 * Math.max(0, x - 0.16),
    );
    t = slide(t, 3, 1.05, 1.24, y + 0.32 * Math.min(0, z) + 0.04 * Math.sin(z * 13));
    if (y < 0.5) t = slide(t, 2.9, 0.4, 0.18, y);
    return t;
  };
  s.hide([trunk, nape, foreleg, hindleg, ...skull], paint, {
    step: 0.074,
    closer: [
      [[0, 0.4, 1.0], [0.32, 1.18, 1.72], 0.034],
      [[0.09, -0.05, 0.2], [0.5, 0.61, 0.66], 0.045],
      [[0.09, -0.05, -0.7], [0.5, 0.61, -0.12], 0.045],
    ],
    legs: 0.5,
  });
  s.hide(
    [
      at.loft('jaw', [
        [0, -0.212, 0.41, 0.05, 0.034, 0.038],
        [0, -0.204, 0.33, 0.08, 0.04, 0.054],
        [0, -0.188, 0.2, 0.105, 0.05, 0.075],
        [0, -0.155, 0.05, 0.14, 0.055, 0.11],
      ]),
    ],
    (x, y, z, n) => (n.y > 0.4 ? 3 : 0.7),
    { step: 0.042, legs: 0 },
  );
  s.tube(
    [
      [0, -0.125, 0.44, 0.06, 0.02],
      [0, -0.13, 0.31, 0.17, 0.05],
      [0, -0.135, 0.14, 0.2, 0.11],
      [0, -0.14, 0.02, 0.1, 0.08],
    ].map(at),
    [0x6a2422, 0x2a0c0e],
    { sides: 7, layer: pelt.plain, bone: 'head' },
  );
  teeth(
    s,
    'jaw',
    [
      [0.024, -0.196, 0.41, 0.036, 0.028],
      [0.062, -0.184, 0.25, 0.026, 0.032],
      [0.068, -0.176, 0.18, 0.026, 0.032],
    ].map(at),
    { down: false },
  );
  // Two tusks sweep out of the lower jaw and up past the eye, with a stub over each.
  s.tube(
    [
      [0.065, -0.185, 0.32, 0.08, 0.085, 0.6],
      [0.135, -0.165, 0.37, 0.084, 0.09, 0.8],
      [0.205, -0.075, 0.41, 0.076, 0.08, 1],
      [0.238, 0.05, 0.4, 0.054, 0.056, 1.05],
      [0.226, 0.18, 0.35, 0, 0, 1.1],
    ].map(at),
    ivory,
    { sides: 7, smooth: 2, layer: pelt.horn, tile: [1, 0.4], bone: 'jaw', pair: !old },
  );
  if (old) scarred(s, at);
  s.tube(
    [
      [0.085, -0.1, 0.32, 0.05, 0.05, 0.6],
      [0.14, -0.07, 0.34, 0.046, 0.05, 1],
      [0.165, 0.01, 0.33, 0, 0, 1.1],
    ].map(at),
    ivory,
    { sides: 5, smooth: 1, layer: pelt.horn, tile: [1, 0.3], bone: 'head', pair: true },
  );
  eye(s, at([0.146, 0.068, 0.165]), at.way([0.8, 0.14, 0.56]), 0.078, 0xe0702a, {
    slant: 0.48,
    hood: 0.62,
    blaze: 0.4,
  });
  ear(s, at([0.14, 0.15, -0.03]), at.way([0.62, 1, -0.3]), at.way([0.5, 0, 1]), 0.27, 0.19, {
    tone: 2,
    tip: 2.6,
    inner: 0.8,
    round: 1.8,
  });
  hoof(s, 'toeL', [0.3, 0.43], 0.085, 0x2e2628, { cloven: true });
  hoof(s, 'footL', [0.275, -0.455], 0.08, 0x2e2628, { cloven: true });

  // The mane stands from brow to loin, tallest over the hump, in two ragged ranks.
  const ridge = [
    [0.02, 1.05, 0.92],
    [0.03, 1.23, 0.66],
    [0.03, 1.32, 0.34],
    [0.03, 1.25, 0],
    [0.025, 1.11, -0.27],
  ];
  const tall = (u) => 0.18 + 0.2 * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.08));
  s.fringe(ridge, [0, 0.55, -1], tall, {
    teeth: 11,
    tone: 2.8,
    tip: 3,
    seed: 2,
    rise: 1.3,
    jag: 0.45,
    curl: [0, -0.1, -0.35],
    shade: [0.8, 1.2],
  });
  s.fringe(
    ridge.map(([x, y, z]) => [x + 0.09, y - 0.02, z]),
    [0.2, 0.4, -1],
    (u) => tall(u) * 0.72,
    { teeth: 10, tone: 2.9, tip: 2.9, seed: 4, rise: 0.8, jag: 0.42, curl: [0, -0.15, -0.3] },
  );
  s.fringe(
    [
      [0.2, 0.97, 0.86],
      [0.25, 0.79, 0.86],
      [0.19, 0.61, 0.88],
    ],
    [0.4, -0.4, -1],
    0.17,
    { teeth: 7, seed: 6, rise: 0.25 },
  );
  s.fringe(
    [
      [0.26, 1.13, 0.42],
      [0.4, 0.91, 0.3],
      [0.36, 0.65, 0.3],
    ],
    [0.05, -0.5, -1],
    0.18,
    { teeth: 9, seed: 8, rise: 0.12, shift: [0, 0] },
  );
  s.fringe(
    [
      [0.05, 0.42, 0.6],
      [0.12, 0.407, 0.4],
      [0.14, 0.395, 0.1],
      [0.1, 0.441, -0.186],
    ],
    [0, -1, -0.55],
    0.15,
    { teeth: 9, tone: 2.6, tip: 3, seed: 10, rise: 0.1 },
  );
  s.fringe(
    [
      [0.29, 0.61, 0.24],
      [0.3, 0.441, 0.29],
      [0.3, 0.258, 0.33],
    ],
    [0.05, -0.8, -1],
    0.1,
    { teeth: 5, seed: 12, rise: 0.35, tone: 2.2, tip: 2.7 },
  );
  s.fringe(
    [
      [0.2, 0.69, -0.61],
      [0.25, 0.53, -0.51],
    ],
    [0.04, -0.8, -0.8],
    0.11,
    { teeth: 4, seed: 14, rise: 0.3 },
  );
  s.fringe(
    [
      [0.27, 0.395, -0.58],
      [0.27, 0.235, -0.59],
    ],
    [0.04, -0.8, -0.8],
    0.09,
    { teeth: 4, seed: 15, rise: 0.3 },
  );
  s.guide([
    loft(
      ['root', 'tail1', 'tail2', 'tail3'],
      [
        [0, 0.93, -0.69, 0.04],
        [0, 0.87, -0.83, 0.04],
        [0, 0.71, -0.93, 0.03],
        [0, 0.55, -0.96, 0.03],
      ],
    ),
  ]);
  s.tube(
    [
      [0, 0.93, -0.69, 0.085, 0.085, 0.8],
      [0, 0.88, -0.83, 0.06],
      [0, 0.73, -0.93, 0.045],
      [0, 0.57, -0.96, 0.04],
    ],
    0xffffff,
    { sides: 6, smooth: 2, layer: pelt.mane, coat: true },
  );
  for (const [i, x] of [-0.012, 0.012].entries())
    s.fringe(
      [
        [x, 0.63, -0.97],
        [x, 0.53, -0.98],
      ],
      [x * 9, -1, -0.12],
      0.2,
      { teeth: 3, tone: 2.9, tip: 3, seed: 16 + i, rise: 0.2 },
    );
  return s;
}
const root = (rig, group) =>
  roam(rig, group, {
    walk: { reach: 0.2, lift: 0.12, stride: 0.95, roll: 0.04 },
    run: {
      reach: 0.46,
      front: 1.3,
      lift: 0.24,
      rate: 1.8,
      bob: 0.09,
      pitch: 0.18,
      lean: 0.07,
      flex: 0.36,
      neck: 0.05,
      head: -0.14,
      gape: 0.1,
      fold: 0.95,
    },
    attack: { kind: 'gore', time: 0.8, lunge: 0.55, rise: 0.16 },
    bite: 0.2,
    look: 0.2,
    roar: 0.25,
    lie: [0.26, 0.29],
    stand: [0.06, -0.04, -0.05, 0.06],
    tail: { rest: 0.1, run: 0.9, straight: 0.3, wide: 0.25, speed: 3.6, lash: 0.5 },
  });
boars.Boar = species(() => boar(), root, { scale: 1.08, dyes: [0xdcc4a0, 0xb28758, 0x87573a, 0x30272c] });

// What the hunters left on Old Hedgebreaker, and what he grew in answer.
function scarred(s, at) {
  const iron = [0x2c2a34, 0x7a7684, 0xc8c4d0],
    steel = { section: sixfold, layer: pelt.armour };
  // The right tusk broke on a shield; the left one wears the shield's rim.
  s.tube(
    [
      [-0.065, -0.185, 0.32, 0.08, 0.085, 0.6], [-0.14, -0.165, 0.375, 0.088, 0.094, 0.8],
      [-0.21, -0.085, 0.41, 0.08, 0.084, 0.95], [-0.225, -0.045, 0.41, 0.05, 0.06, 0.5],
    ].map(at),
    ivory, { sides: 7, smooth: 1, layer: pelt.horn, tile: [1, 0.4], bone: 'jaw' }
  );
  s.tube(
    [
      [0.226, 0.14, 0.366, 0.055, 0.056, 1], [0.2, 0.25, 0.31, 0.04, 0.04, 1.1],
      [0.15, 0.36, 0.25, 0, 0, 1.2],
    ].map(at),
    ivory, { sides: 7, smooth: 1, layer: pelt.horn, tile: [1, 0.3], bone: 'jaw' }
  );
  for (
    const [x, y, z, x2, y2, z2] of [
      [0.19, -0.1, 0.402, 0.215, -0.055, 0.412], [0.234, 0.02, 0.408, 0.239, 0.065, 0.398],
    ]
  )
    s.husk(
      [[x, y, z, 0.094, 0.096, 0.9], [x2, y2, z2, 0.09, 0.092, 1.1]].map(at), iron, { bone: 'jaw', ...steel }
    );
  // A ring through the gristle, from the one summer somebody owned him.
  s.tube(
    Array.from(
      { length: 10 },
      (_, i) => at(
        [
          0.062 * Math.sin((i / 9) * 6.28), -0.125 - 0.062 * Math.cos((i / 9) * 6.28 + 3.14),
          0.595 + 0.012 * Math.cos((i / 9) * 6.28), 0.024,
        ]
      )
    ),
    0xb8a070, { sides: 5, layer: pelt.gilt, bone: 'head' }
  );
  // Quills as long as an arm stand between the bristles.
  const back = [
    [0.78, 1.17, 'crest'], [0.6, 1.24, 'neck'], [0.42, 1.29, 'chest'], [0.24, 1.29, 'chest'],
    [0.06, 1.25, 'chest'], [-0.12, 1.17, 'loin'], [-0.3, 1.09, 'loin'],
  ];
  back.forEach(([z, y, bone], i) => {
    const long = 0.44 + 0.16 * Math.sin((i / 6) * Math.PI) + 0.05 * Math.sin(i * 4);
    for (const [x, k] of [[0.04, 1], [0.15, 0.82]]) { // prettier-ignore
      const from = [x, y - 0.06 - x * 0.35, z + (x > 0.1 ? 0.08 : 0)],
        to = [x * 2.6 + 0.02, y + long * k * 0.86, from[2] - long * k * 0.62];
      const mid = from.map((n, j) => n + (to[j] - n) * 0.5 + (j === 1 ? 0.04 : 0));
      s.tube(
        [[...from, 0.05, 0.05, 0.7], [...mid, 0.036, 0.036, 1], [...to, 0, 0, 1.2]],
        [0x2a1c1c, 0x8a5a40, 0xf4e0b8], { sides: 5, layer: pelt.horn, bone, pair: true }
      );
    }
  });
  // Claw marks on the shoulder and over the snout.
  for (let i = 0; i < 3; i++)
    stroke(
      s,
      [
        [0.42, 1.04 - i * 0.09, 0.42 - i * 0.03, 0], [0.44, 0.96 - i * 0.09, 0.28 - i * 0.03, 0.04],
        [0.42, 0.9 - i * 0.09, 0.1 - i * 0.03, 0],
      ],
      { tone: 0, shade: 1.1, pair: false, lift: 0.012 }
    );
  for (const c of [0.24, 0.31])
    stroke(
      s,
      [
        [-0.02, 0.09, c + 0.03, 0], [0.05, 0.08, c, 0.026], [0.13, 0.0, c - 0.03, 0],
      ].map((p) => [...at(p.slice(0, 3)), p[3]]),
      { tone: 0, shade: 1.1, pair: false, lift: 0.01 }
    );
  // Two spears that snapped, and an arrow with its feathers still on.
  for (
    const [x, y, z, u, v, w] of [[0.3, 1.0, -0.12, 0.62, 1.42, -0.42], [-0.32, 1.02, 0.22, -0.7, 1.36, 0.02]]
  )
    s.husk(
      [
        [x, y, z, 0.052, 0.052, 0.7], [u, v, w, 0.052, 0.052, 1],
        [u * 1.03, v + 0.06, w - 0.02, 0.015, 0.05, 1.1],
      ],
      [0x5a4030, 0xa07c54], { section: sixfold, bone: 'chest', layer: pelt.leather }
    );
  s.tube(
    [[0.2, 0.86, -0.56, 0.024], [0.46, 1.16, -0.82, 0.02]], [0x5a4030, 0x9a7650],
    { sides: 4, layer: pelt.leather, bone: 'root' }
  );
  for (const up of [[1, 0, 0], [0, 0.7, 0.7]]) // prettier-ignore
    s.quill(
      [0.4, 1.09, -0.76], [0.26, 0.3, -0.26], 0.17, 0.1, [0xe8dcc8, 0xb03a30],
      { up, coat: false, steps: 3, bone: 'root' }
    );
}
boars.Hedgebreaker = species(
  () => boar(true), root, { scale: 1.08, dyes: [0xcbaa92, 0x94604c, 0x5c342e, 0x1d181f] }
);
