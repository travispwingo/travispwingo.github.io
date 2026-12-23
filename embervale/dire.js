import { species, sixfold } from './sculpt.js';
import { pelt } from './pelt.js';
import { Beast, frame, loft, lump, slide } from './anatomy.js';
import { ear, eye, stroke, teeth } from './features.js';
import { claws, frameOf, pack, paw, shanks, snarl, wolf } from './canines.js';
import { roam } from './stride.js';
import { calm } from './lumber.js';

// Dogs of a worse kind: the frost wolf of the high passes, Grimjaw with his iron jaw, and the fire hound, which is
// a mastiff of cooled lava with the fire still alight inside.
export const dire = {};
const smooth = (a, b, n) => slide(0, 1, a, b, n);
const at = frame([0, 1.2, 0.92], 0.46, 1.26);
const rime = [0x3a78c8, 0x8fd4f8, 0xf4feff];

function frostWolf(iris) {
  const s = wolf(iris, false, 0.086);
  const ice = (from, to, r, bone, pair = true) =>
    s.husk(
      [
        [...from, r * 0.7, r * 0.7, 0.75],
        [...from.map((n, i) => n + (to[i] - n) * 0.36), r, r, 1],
        [...to, 0, 0, 1.2],
      ],
      rime,
      { section: sixfold, layer: pelt.ice, bone, pair },
    );
  // Rime has frozen along the crest and over the shoulders.
  for (const [y, z, h, bone] of [
    [1.36, 0.62, 0.2, 'crest'],
    [1.4, 0.42, 0.28, 'neck'],
    [1.4, 0.2, 0.33, 'chest'],
    [1.32, -0.02, 0.27, 'chest'],
    [1.2, -0.24, 0.2, 'loin'],
  ])
    ice([0, y - 0.04, z], [0, y + h, z - 0.2], 0.13, bone, false);
  for (const [x, y, z, u, v, w, r] of [
    [0.3, 1.24, 0.3, 0.46, 1.5, 0.14, 0.12],
    [0.36, 1.1, 0.22, 0.6, 1.26, 0.04, 0.11],
    [0.2, 1.34, 0.14, 0.28, 1.6, -0.06, 0.1],
  ])
    ice([x, y, z], [u, v, w], r, 'bladeL');
  ice(at([0.1, 0.12, 0.08]), at([0.17, 0.34, -0.06]), 0.075, 'head');
  ice(at([0.15, 0.08, 0.04]), at([0.27, 0.2, -0.08]), 0.06, 'head');
  for (const [x, z, long] of [[0.03, 0.27, 0.12], [0.065, 0.18, 0.09], [0.055, 0.08, 0.1]]) // prettier-ignore
    ice(at([x, -0.28, z]), at([x, -0.28 - long, z - 0.02]), 0.036, 'jaw');
  return s;
}
dire['Frost wolf'] = pack(frostWolf, 0x7fe4ff, [0xfafdff, 0xb4cbe6, 0x6c8cba, 0x2a3a62], 1.12, snarl);

function grimjaw(iris) {
  const s = wolf(iris, false, 0.092);
  const iron = [0x2c2a34, 0x77707c, 0xb8b0b4],
    steel = { layer: pelt.armour, tile: [0.5, 0.5] };
  // A smith once gave him a new jaw. He did not thank the smith.
  s.husk(
    [
      [0, -0.245, 0.42, 0.06, 0.05, 0.8],
      [0, -0.262, 0.37, 0.15, 0.1, 1.1],
      [0, -0.256, 0.24, 0.2, 0.13, 1],
      [0, -0.215, 0.1, 0.27, 0.16, 0.95],
      [0, -0.15, -0.02, 0.33, 0.16, 0.8],
    ].map(at),
    iron,
    { bone: 'jaw', ...steel },
  );
  for (
    const [x, z, long, w] of [
      [0.06, 0.36, 0.21, 0.062], [0.08, 0.27, 0.11, 0.05], [0.095, 0.18, 0.12, 0.052],
      [0.115, 0.09, 0.09, 0.05],
    ]
  )
    s.husk(
      [
        [x, -0.235, z, w, w, 0.8], [x * 1.12, -0.235 + long * 0.55, z + 0.02, w * 0.7, w * 0.7, 1],
        [x * 1.08, -0.235 + long, z + 0.005, 0, 0, 1.3],
      ].map(at),
      iron, { bone: 'jaw', pair: true, section: sixfold, ...steel }
    );
  s.plate(
    at([0.165, -0.09, 0.0]), [0.05, 0.05, 0.05], [0, Math.PI / 2, 0], 0xb08c50,
    { layer: pelt.gilt, bone: 'head', pair: true, rise: 0.6 }
  );
  // Old wounds: three furrows that run from the brow down over one eye.
  for (const [dx, k] of [[0, 1], [0.034, 0.8], [-0.032, 0.7]]) // prettier-ignore
    stroke(
      s,
      [
        [0.05 + dx, 0.21, 0.06, 0], [0.085 + dx, 0.12, 0.17, 0.022 * k], [0.12 + dx, 0.0, 0.18, 0.026 * k],
        [0.14 + dx, -0.09, 0.15, 0],
      ].map((p) => [...at(p.slice(0, 3)), p[3] * 1.4]),
      { tone: 0, shade: 1.05, pair: false, lift: 0.012 }
    );
  // A broken spear from the last hunt that went after him, and the collar of an earlier master.
  s.husk(
    [
      [0.24, 1.22, -0.06, 0.05, 0.05, 0.7], [0.34, 1.62, -0.3, 0.05, 0.05, 1],
      [0.37, 1.74, -0.37, 0.02, 0.06, 1.1],
    ],
    [0x5a4030, 0x9a7650], { section: sixfold, bone: 'chest', layer: pelt.leather }
  );
  const ring = Array.from({ length: 15 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    return s.on([Math.sin(a) * 0.5, 1.12 + Math.cos(a) * 0.5, 0.66 - Math.cos(a) * 0.1]);
  });
  s.cord(
    ring.map(({ p, n }) => p.clone().addScaledVector(n, 0.012)), 0.1, 0x4a4450,
    { layer: pelt.armour, bone: 'crest', tile: [0.5, 4] }
  );
  ring.forEach(({ p, n }, i) => {
    if (i % 2 || i > 12) return;
    const tip = p.clone().addScaledVector(n, 0.24);
    s.husk(
      [[p.x, p.y, p.z, 0.08, 0.08, 0.8], [tip.x, tip.y, tip.z, 0, 0, 1.2]], iron,
      { bone: 'crest', section: sixfold, ...steel }
    );
  });
  return s;
}
dire.Grimjaw = pack(grimjaw, 0xc060ff, [0xb8a8b4, 0x5e5468, 0x3c3446, 0x17131e], 1.06, { gape: 0.2 });

const flame = [0xe85410, 0xffd060, 0xffa020, 0xe8400c, 0x8a1808];
// Where the crust is torn open: [height, place, heat] along the edges of the muscles, seen from the side, and
// [aside, height, forward, heat] on the head, in its own measure.
const burning = [
  [[1.32, 0.46, 0.7], [1.14, 0.55, 0.85], [0.96, 0.54, 0.9], [0.8, 0.44, 0.7]],
  [[1.3, 0.2, 0.7], [1.1, 0.13, 0.85], [0.92, 0.18, 0.85], [0.74, 0.27, 0.8]],
  [[0.9, 0.36, 0.5], [0.72, 0.31, 0.7], [0.58, 0.38, 0.7], [0.44, 0.3, 0.6], [0.3, 0.38, 0.7], [0.14, 0.36, 0.6]],
  [[1.18, 0.02, 0.5], [0.98, -0.05, 0.75], [0.8, 0, 0.7]],
  [[1.14, -0.13, 0.4], [0.98, -0.2, 0.65], [0.84, -0.14, 0.6]],
  [[1.1, -0.36, 0.6], [0.95, -0.33, 0.8], [0.78, -0.33, 0.8], [0.62, -0.42, 0.7]],
  [[1.02, -0.68, 0.6], [0.88, -0.74, 0.8], [0.7, -0.63, 0.75], [0.52, -0.56, 0.7], [0.36, -0.7, 0.7], [0.18, -0.66, 0.6]],
  [[1.36, 0.78, 0.6], [1.2, 0.68, 0.8], [1.02, 0.74, 0.8], [0.9, 0.66, 0.6]],
];
const scowl = [
  // From between the eyes up over the brow, down the cheekbone, and three folds of a snarl along the muzzle.
  [[0.0, 0.07, 0.17, 0.5], [0.045, 0.125, 0.125, 0.8], [0.12, 0.16, 0.05, 0.8], [0.17, 0.14, -0.06, 0.6]],
  [[0.13, 0.0, 0.11, 0.85], [0.165, -0.06, 0.03, 0.75], [0.165, -0.15, -0.02, 0.7]],
  [[0.03, 0.05, 0.2, 0.45], [0.075, 0.0, 0.2, 0.62], [0.1, -0.07, 0.19, 0.6]],
  [[0.02, 0.03, 0.26, 0.4], [0.06, -0.02, 0.27, 0.55], [0.08, -0.08, 0.25, 0.5]],
  [[0.0, 0.17, 0.03, 0.5], [0.0, 0.2, -0.1, 0.75]],
];
function scorch(lines, x, y, z, wide) {
  let most = 0;
  for (const line of lines)
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1].length > 3 ? line[i - 1] : [0, ...line[i - 1]],
        q = line[i].length > 3 ? line[i] : [0, ...line[i]],
        d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]],
        t = Math.max(0, Math.min(1, ((x - p[0]) * d[0] + (y - p[1]) * d[1] + (z - p[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)));
      const far = Math.hypot(x - p[0] - d[0] * t, y - p[1] - d[1] * t, z - p[2] - d[2] * t);
      most = Math.max(most, (p[3] + (q[3] - p[3]) * t) * smooth(wide, wide * 0.25, far));
    }
  return most;
}
function hound() {
  const to = frame([0, 1.16, 0.92], 0.36, 1.3);
  const s = new Beast([
    ...frameOf({ at: to }),
    ['fire1', 'crest', 0, 1.32, 0.62],
    ['fire2', 'chest', 0, 1.34, 0.2],
    ['fire3', 'loin', 0, 1.2, -0.2],
    ['fire4', 'tail4', 0, 0.44, -1.2],
  ]);
  const tail = loft(
    ['root', 'tail1', 'tail2', 'tail3', 'tail4'],
    [
      [0, 0.98, -0.74, 0.08], [0, 0.94, -0.9, 0.05], [0, 0.82, -1.04, 0.045], [0, 0.62, -1.15, 0.04],
      [0, 0.44, -1.2, 0.035],
    ]
  );
  const body = [
    loft(['chest', 'chest', 'chest', 'loin', 'loin', 'root', 'root'], [
      [0, 0.92, 0.62, 0.2, 0.24, 0.26],
      [0, 0.94, 0.42, 0.33, 0.37, 0.43],
      [0, 0.94, 0.12, 0.33, 0.37, 0.4],
      [0, 0.95, -0.18, 0.235, 0.25, 0.22],
      [0, 0.94, -0.42, 0.2, 0.2, 0.17],
      [0, 0.92, -0.64, 0.215, 0.2, 0.2],
      [0, 0.9, -0.8, 0.1, 0.11, 0.13],
    ]),
    loft(['head', 'crest', 'neck', 'chest'], [
      [0, 1.15, 0.86, 0.21, 0.19, 0.22],
      [0, 1.11, 0.66, 0.27, 0.25, 0.32],
      [0, 1.06, 0.42, 0.32, 0.32, 0.4],
      [0, 1.0, 0.14, 0.28, 0.32, 0.3],
    ], { k: 0.09 }),
    lump('bladeL', [0.24, 1.08, 0.32], [0.14, 0.27, 0.19], [0.2, 0, 0.1], { k: 0.05 }),
    lump('chest', [0.13, 0.78, 0.66], [0.15, 0.17, 0.13], [0, 0.3, 0], { k: 0.05 }),
    ...shanks(1.12),
  ];
  const skull = [
    to.loft('head', [
      [0, -0.05, 0.31, 0.075, 0.05, 0.05],
      [0, -0.045, 0.24, 0.1, 0.08, 0.075],
      [0, -0.02, 0.14, 0.12, 0.105, 0.1],
      [0, 0.02, 0.03, 0.175, 0.14, 0.14],
      [0, 0.02, -0.12, 0.18, 0.15, 0.18],
    ]),
    to.loft('head', [
      [0.02, 0.065, 0.165, 0.036, 0.032],
      [0.08, 0.1, 0.12, 0.046, 0.036],
      [0.16, 0.12, 0.02, 0.04, 0.034],
    ], { k: 0.03 }),
    to.lump('head', [0.13, -0.08, 0.0], [0.09, 0.13, 0.13], [0, 0, 0.12], { k: 0.04 }),
    // Flews: the heavy lips of a mastiff.
    to.lump('head', [0.07, -0.1, 0.23], [0.05, 0.075, 0.09], [0.1, 0.12, 0], { k: 0.03 }),
    to.lump('head', [0.108, 0.04, 0.125], [0.036, 0.024, 0.042], [0, 0.6, 0], { k: 0.02, carve: true }),
  ];
  // Black crust everywhere, split where the muscles pull at it. The nearer a seam of `burning`, the hotter.
  const paint = (x, y, z, n) => {
    const [a, b, c] = to.home(x, y, z),
      head = c > -0.12 && y > 0.72;
    let heat = (0.16 + 0.12 * Math.sin(x * 9 + z * 6) * Math.sin(y * 8 + z * 3)) * (head ? 0.3 : 1);
    heat = Math.max(heat, head ? scorch(scowl, Math.abs(a), b, c, 0.055) : scorch(burning, 0, y, z, 0.1));
    if (!head) {
      // The furnace shows through the belly and the throat, and the paws walk in their own embers.
      heat = Math.max(heat, 0.9 * smooth(0.8, 0.62, y) * smooth(0.5, 0.58, y) * smooth(0.16, 0.02, x));
      heat = Math.max(heat, 0.8 * smooth(0.11, 0.02, y), 0.75 * smooth(0.1, 0.02, x) * smooth(1.16, 1.3, y));
    } else heat = Math.max(heat, 0.95 * smooth(-0.1, -0.16, b) * smooth(0.0, 0.08, c));
    // Its face must be read from afar, so the brow, the cheeks and the muzzle are paler ash.
    return [3 - 3 * Math.min(1, heat), head ? 1.25 + 0.55 * Math.max(0, n.y + 0.3 * n.z) : 1.1];
  };
  s.hide([...body, ...paw('toeL', 0.265, 0.41, 1.3), ...paw('footL', 0.24, -0.61, 1.2), ...skull], paint, {
    step: 0.08,
    closer: [
      [[0, 0.72, 0.9], [0.32, 1.44, 1.42], 0.04],
      [[0.06, 0.12, 0.02], [0.46, 0.74, 0.66], 0.058],
      [[0.04, 0.12, -1.0], [0.46, 0.74, -0.1], 0.058],
      [[0.08, -0.05, 0.3], [0.48, 0.2, 0.76], 0.039],
      [[0.08, -0.05, -0.74], [0.48, 0.2, -0.3], 0.039],
    ],
    layer: pelt.crust,
    legs: 0.6,
    grain: 0.92,
  });
  s.hide(
    [
      to.loft(
        'jaw',
        [
          [0, -0.235, 0.27, 0.06, 0.035, 0.045], [0, -0.225, 0.18, 0.09, 0.04, 0.065],
          [0, -0.19, 0.06, 0.12, 0.05, 0.085], [0, -0.14, -0.03, 0.13, 0.055, 0.1],
        ]
      ),
    ],
    (x, y, z, n) => (n.y > 0.35 ? 0.2 : 1.9),
    { step: 0.055, layer: pelt.crust, legs: 0, grain: 1.3 },
  );
  // The furnace behind the teeth.
  s.tube(
    [
      [0, -0.12, 0.27, 0.08, 0.03], [0, -0.14, 0.17, 0.19, 0.1], [0, -0.155, 0.06, 0.24, 0.17],
      [0, -0.14, -0.04, 0.12, 0.1],
    ].map(to),
    [0xffa030, 0xffe070, 0xff7a18], { sides: 7, bone: 'head', layer: pelt.glow }
  );
  const coal = { tint: [0x4a3a38, 0xf0dcb0] };
  teeth(
    s, 'jaw',
    [
      [0.066, -0.2, 0.25, 0.15, 0.05], [0.025, -0.21, 0.275, 0.04, 0.034], [0.09, -0.19, 0.15, 0.05, 0.036],
      [0.1, -0.18, 0.09, 0.045, 0.036],
    ].map(to),
    { down: false, ...coal }
  );
  teeth(
    s, 'head',
    [
      [0.05, -0.105, 0.29, 0.1, 0.042], [0.018, -0.1, 0.31, 0.034, 0.03], [0.1, -0.15, 0.19, 0.05, 0.036],
    ].map(to),
    coal
  );
  s.tube(
    [
      [0, -0.01, 0.3, 0.05, 0.03, 0.8], [0, 0.0, 0.335, 0.11, 0.07, 1.3], [0, -0.03, 0.36, 0.09, 0.06, 1],
      [0, -0.05, 0.35, 0.03, 0.02, 0.5],
    ].map(to),
    0x1a1214, { sides: 8, smooth: 1, bone: 'head', layer: pelt.plain }
  );
  eye(
    s, to([0.108, 0.038, 0.118]), to.way([0.62, 0.14, 0.8]), 0.1, 0xffa018,
    { slant: 0.55, glow: true, deep: 0.02, hood: 0.5, tall: 0.7, lid: 0x120a0a, blaze: 0.5, shutter: 2.6 }
  );
  ear(
    s, to([0.15, 0.08, -0.05]), to.way([1, 0.5, -0.9]), to.way([0.4, -0.2, 1]), 0.17, 0.12,
    { tone: 2.8, tip: 3, inner: 1.4 }
  );
  // Horns of black glass, still red at the points, each growing out of a collar of rock.
  s.tube(
    [
      [0.07, 0.1, 0.03, 0.1, 0.1, 0.4], [0.12, 0.2, -0.01, 0.105, 0.1, 0.7], [0.175, 0.28, -0.08, 0.088, 0.085, 0.95],
      [0.21, 0.33, -0.19, 0.068, 0.066, 1], [0.21, 0.375, -0.3, 0.042, 0.042, 1.15], [0.18, 0.44, -0.37, 0, 0, 1.4],
    ].map(to),
    [0x1c1416, 0x2e2022, 0x5a2c22, 0xc8481c, 0xff9a3c], { bone: 'head', pair: true, sides: 7, smooth: 2, tile: [1, 1.4], layer: pelt.horn }
  );
  s.husk(
    [[0.085, 0.11, 0.02, 0.13, 0.13, 0.6], [0.108, 0.17, 0.002, 0.128, 0.128, 1.1], [0.118, 0.185, -0.005, 0.1, 0.1, 0.8]].map(to), 0x4a3a3e,
    { bone: 'head', pair: true, section: sixfold, layer: pelt.stone, belly: 0.8 }
  );
  claws(s, 'toeL', 0.265, 0.41, 1.3, 0x181214, 0.06);
  claws(s, 'footL', 0.24, -0.61, 1.2, 0x181214, 0.055);
  s.guide([tail]);
  s.tube(
    [
      [0, 0.98, -0.74, 0.15], [0, 0.94, -0.9, 0.1], [0, 0.82, -1.04, 0.085], [0, 0.62, -1.15, 0.07],
      [0, 0.42, -1.2, 0.06],
    ],
    [0x3a2628, 0x241618], { sides: 7, smooth: 2, layer: pelt.stone }
  );
  // Fire for a mane. A tongue is a leaf of light with a bright heart: it leaves the skin upright, swells, and is
  // bent back by the wind, once this way and once that.
  const tongue = (bone, [x, y, z], [u, v, w], high, wide, pair, bend = 1) => {
    const rows = [[0, 0.55], [0.2, 1], [0.45, 0.78], [0.75, 0.34], [1, 0]]; // prettier-ignore
    const list = rows.map(([t, k]) => {
      const lick = 0.17 * high * Math.sin(t * 5.6) * bend;
      return [
        x + u * high * t + (pair ? lick * 0.4 : lick), y + v * high * t, z + w * high * t * t + lick * 0.8,
        wide * k * 0.5, wide * k * 0.86,
      ];
    });
    s.tube(list, flame, { sides: 3, smooth: 2, layer: pelt.glow, bone, pair, axis: [0, 0, 1] });
  };
  for (
    const [bone, y, z, h] of [
      ['fire1', 1.33, 0.76, 0.3], ['fire1', 1.36, 0.58, 0.44], ['fire2', 1.36, 0.36, 0.54],
      ['fire2', 1.32, 0.13, 0.48], ['fire3', 1.23, -0.09, 0.38], ['fire3', 1.17, -0.3, 0.27],
    ]
  ) {
    tongue(bone, [0, y - 0.08, z], [0, 1, -0.75], h, 0.22, false, z > 0.3 ? 1 : -1);
    tongue(bone, [0.08, y - 0.12, z + 0.09], [0.3, 0.85, -0.85], h * 0.68, 0.16, true, -1);
  }
  tongue('fire4', [0, 0.5, -1.16], [0, 0.1, -1.2], 0.46, 0.2, false);
  tongue('fire4', [0.02, 0.62, -1.12], [0.16, 0.5, -1.1], 0.34, 0.15, true, -1);
  tongue('fire4', [0.01, 0.44, -1.18], [0.12, -0.35, -1], 0.26, 0.12, true);
  for (const [bone, x, y, z] of [['pawL', 0.27, 0.22, 0.29], ['hockL', 0.24, 0.24, -0.74]]) // prettier-ignore
    tongue(bone, [x, y, z], [0.1, 0.9, -0.9], 0.26, 0.13, true);
  // Smoke-blackened slabs stand up along the spine between the flames.
  for (const [bone, y, z, h] of [
    ['crest', 1.36, 0.66, 0.13], ['neck', 1.4, 0.46, 0.17], ['chest', 1.38, 0.25, 0.18],
    ['chest', 1.29, 0.02, 0.15], ['loin', 1.19, -0.2, 0.13], ['root', 1.15, -0.44, 0.1],
  ]) {
    s.husk(
      [[0, y - 0.09, z + 0.03, 0.16, 0.2, 0.5], [0, y + h * 0.45, z - 0.02, 0.11, 0.14, 0.95], [0, y + h, z - 0.1, 0.02, 0.04, 1.3]],
      [0x221a1e, 0x5a4a50], { bone, section: sixfold, layer: pelt.stone, up: [0, 0, 1] }
    );
    s.husk(
      [[0.13, y - 0.1, z - 0.04, 0.12, 0.16, 0.5], [0.17, y + h * 0.2, z - 0.09, 0.08, 0.1, 0.95], [0.19, y + h * 0.55, z - 0.17, 0.01, 0.02, 1.3]],
      [0x221a1e, 0x5a4a50], { bone, pair: true, section: sixfold, layer: pelt.stone, up: [0, 0, 1] }
    );
  }
  return s;
}
dire['Fire hound'] = species(
  hound,
  (rig, group) => {
    const pose = roam(rig, group, {
      gape: 0.16,
      attack: { kind: 'bite', time: 0.8, lunge: 0.55, rise: 0.24 },
      tail: { rest: -0.2, run: 0.7, straight: 0.2, wide: 0.2, speed: 2.4 },
    });
    // Flames lick up and lean back in the wind of a run; they flare before a blow and go out with the hound.
    return (t, moving, since = 9, casting = false) => {
      pose(t, moving, since, casting);
      const fall = group.userData.fall || 0,
        flare = (casting ? 0.5 : 0) + (since < 0.5 ? 0.35 : 0) - 0.4 * (group.userData.temper ?? calm).sleep;
      for (let i = 1; i < 5; i++) {
        const lick = Math.sin(t * 11 + i * 2.1) * 0.12 + Math.sin(t * 17.3 + i * 4.7) * 0.09;
        rig['fire' + i].scale.set(
          1 - lick * 0.5, Math.max(0.02, (1 + lick + flare) * (1 - fall)), 1 + lick * 0.4
        );
        rig['fire' + i].rotation.set(
          (moving ? -0.5 : 0) + 0.1 * Math.sin(t * 7 + i), 0, 0.1 * Math.sin(t * 9 + i * 3)
        );
      }
    };
  },
  { scale: 1.08, dyes: [0xffd070, 0xff5a10, 0x50424a, 0x231c24] },
);

