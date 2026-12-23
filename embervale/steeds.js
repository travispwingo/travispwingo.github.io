import { Color } from './lib/three.module.min.js';
import { species } from './sculpt.js';
import { pelt } from './pelt.js';
import { Beast, frame, loft, lump, slide } from './anatomy.js';
import { ear, eye, hoof } from './features.js';
import { roam } from './stride.js';
import { harness } from './tack.js';

// Draught horses: a barrel on four pillars, a great arched neck, and feathered legs over hooves like buckets.
const smooth = (a, b, n) => slide(0, 1, a, b, n);
export const steeds = {};
const poll = frame([0, 2.37, 1.33], 0.96, 1.07);

function horse(look) {
  const at = poll;
  const s = new Beast([
    ['root', null, 0, 1.59, -0.49],
    ['loin', 'root', 0, 1.63, -0.12],
    ['chest', 'loin', 0, 1.63, 0.28],
    ['neck', 'chest', 0, 1.83, 0.6],
    ['crest', 'neck', 0, 2.12, 0.95],
    ['head', 'crest', ...at([0, 0.02, -0.06])],
    ['jaw', 'head', ...at([0, -0.12, 0.12])],
    ['earL', 'head', ...at([0.071, 0.085, -0.13])],
    ['tail1', 'root', 0, 1.83, -0.83],
    ['tail2', 'tail1', 0, 1.63, -1.01],
    ['tail3', 'tail2', 0, 1.28, -1.07],
    ['tail4', 'tail3', 0, 0.92, -1.07],
    ['bladeL', 'chest', 0.2, 1.85, 0.36],
    ['armL', 'bladeL', 0.27, 1.49, 0.66],
    ['foreL', 'armL', 0.29, 1.22, 0.42],
    ['pawL', 'foreL', 0.29, 0.745, 0.53],
    ['toeL', 'pawL', 0.29, 0.22, 0.52],
    ['hipL', 'root', 0.24, 1.55, -0.53],
    ['shinL', 'hipL', 0.29, 1.2, -0.31],
    ['hockL', 'shinL', 0.29, 0.755, -0.76],
    ['footL', 'hockL', 0.29, 0.22, -0.65],
  ]);
  const trunk = loft(
    ['chest', 'chest', 'chest', 'loin', 'loin', 'root', 'root', 'root'],
    [
      [0, 1.54, 0.87, 0.21, 0.29, 0.29],
      [0, 1.59, 0.63, 0.345, 0.41, 0.39],
      [0, 1.61, 0.3, 0.385, 0.42, 0.41],
      [0, 1.6, 0.02, 0.4, 0.38, 0.39],
      [0, 1.61, -0.26, 0.39, 0.36, 0.35],
      [0, 1.61, -0.51, 0.385, 0.37, 0.35],
      [0, 1.61, -0.75, 0.3, 0.31, 0.35],
      [0, 1.59, -0.87, 0.14, 0.18, 0.24],
    ],
  );
  const neck = loft(
    ['head', 'crest', 'crest', 'neck', 'neck', 'chest', 'chest'],
    [
      [0, 2.38, 1.27, 0.12, 0.17, 0.17],
      [0, 2.32, 1.13, 0.15, 0.25, 0.25],
      [0, 2.2, 0.98, 0.18, 0.3, 0.33],
      [0, 2.05, 0.83, 0.215, 0.31, 0.42],
      [0, 1.91, 0.67, 0.25, 0.31, 0.47],
      [0, 1.79, 0.48, 0.285, 0.33, 0.45],
      [0, 1.67, 0.22, 0.27, 0.38, 0.3],
    ],
    { k: 0.12 },
  );
  const foreleg = loft(
    [
      'bladeL',
      'armL',
      ['armL', 'foreL'],
      'foreL',
      ['foreL', 'pawL'],
      'pawL',
      'pawL',
      ['pawL', 'toeL'],
      'toeL',
      'toeL',
    ],
    [
      [0.23, 1.69, 0.48, 0.16, 0.28, 0.24],
      [0.27, 1.41, 0.54, 0.17, 0.25, 0.22],
      [0.285, 1.2, 0.5, 0.145, 0.19, 0.17],
      [0.29, 0.98, 0.51, 0.12, 0.136, 0.132],
      [0.29, 0.755, 0.535, 0.12, 0.122, 0.128],
      [0.29, 0.61, 0.525, 0.106, 0.114, 0.108],
      [0.29, 0.42, 0.51, 0.122, 0.145, 0.114],
      [0.29, 0.3, 0.512, 0.152, 0.19, 0.142],
      [0.29, 0.22, 0.525, 0.178, 0.22, 0.168],
      [0.29, 0.18, 0.535, 0.15, 0.18, 0.145],
    ],
  );
  const hindleg = loft(
    [
      'hipL',
      'hipL',
      ['hipL', 'shinL'],
      'shinL',
      ['shinL', 'hockL'],
      'hockL',
      'hockL',
      ['hockL', 'footL'],
      'footL',
      'footL',
    ],
    [
      [0.19, 1.59, -0.53, 0.2, 0.33, 0.32],
      [0.25, 1.35, -0.46, 0.195, 0.32, 0.28],
      [0.28, 1.13, -0.42, 0.158, 0.23, 0.2],
      [0.29, 0.945, -0.57, 0.124, 0.162, 0.132],
      [0.29, 0.765, -0.725, 0.112, 0.124, 0.126],
      [0.29, 0.61, -0.71, 0.106, 0.114, 0.108],
      [0.29, 0.42, -0.675, 0.122, 0.145, 0.114],
      [0.29, 0.3, -0.662, 0.152, 0.19, 0.142],
      [0.29, 0.22, -0.645, 0.178, 0.22, 0.168],
      [0.29, 0.18, -0.635, 0.15, 0.18, 0.145],
    ],
  );
  // Muscle that shows through a short coat: breast, shoulder, forearm, thigh.
  const muscle = [
    lump('chest', [0.13, 1.45, 0.87], [0.155, 0.21, 0.12], [0.2, 0.3, 0], { k: 0.05 }),
    lump('bladeL', [0.24, 1.76, 0.42], [0.16, 0.33, 0.13], [0.45, 0, -0.12], { k: 0.05 }),
    lump('armL', [0.32, 1.42, 0.6], [0.12, 0.17, 0.15], [0.3, 0, 0], { k: 0.05 }),
    lump('hipL', [0.25, 1.49, -0.65], [0.17, 0.28, 0.2], [-0.2, 0, 0], { k: 0.1 }),
    lump('shinL', [0.31, 1.08, -0.5], [0.1, 0.17, 0.12], [-0.6, 0, 0], { k: 0.05 }),
  ];
  const skull = [
    at.loft('head', [
      [0, -0.035, 0.655, 0.07, 0.066, 0.066],
      [0, -0.03, 0.6, 0.098, 0.096, 0.098],
      [0, -0.018, 0.5, 0.096, 0.1, 0.1],
      [0, -0.005, 0.36, 0.1, 0.112, 0.125],
      [0, 0.0, 0.2, 0.13, 0.13, 0.175],
      [0, 0.0, 0.05, 0.155, 0.145, 0.205],
      [0, -0.01, -0.08, 0.14, 0.13, 0.19],
    ]),
    // Round jowl, the ridge over the eye, the bone that runs down the cheek.
    at.lump('head', [0.07, -0.125, 0.1], [0.08, 0.15, 0.16], [0.15, 0, 0], { k: 0.06 }),
    at.loft('head', [
      [0.1, 0.078, 0.21, 0.036, 0.034],
      [0.128, 0.09, 0.135, 0.044, 0.04],
      [0.12, 0.08, 0.05, 0.036, 0.034],
    ]),
    at.loft('head', [
      [0.09, -0.01, 0.4, 0.02, 0.022],
      [0.124, 0.0, 0.25, 0.026, 0.03],
      [0.15, 0.0, 0.1, 0.03, 0.036],
    ]),
    at.lump('head', [0.13, 0.044, 0.17], [0.03, 0.03, 0.045], [0, 0.4, 0], { k: 0.024, carve: true }),
    at.lump('head', [0.058, 0.0, 0.62], [0.04, 0.042, 0.05], [0, 0.2, 0], { k: 0.03 }),
    at.lump('head', [0.078, 0.012, 0.655], [0.022, 0.024, 0.034], [0, 0.4, 0.4], { k: 0.016, carve: true }),
  ];
  const lip = at.loft('jaw', [
    [0, -0.118, 0.6, 0.056, 0.036, 0.034],
    [0, -0.118, 0.5, 0.07, 0.045, 0.04],
    [0, -0.12, 0.36, 0.078, 0.06, 0.05],
    [0, -0.12, 0.2, 0.09, 0.08, 0.09],
  ]);
  s.hide([trunk, neck, foreleg, hindleg, ...muscle, ...skull, lip], look.paint, {
    step: 0.1,
    closer: [
      [[0, 1.6, 1.24], [0.28, 2.66, 1.98], 0.047],
      [[0.04, 0.46, 0.26], [0.52, 1.12, 0.78], 0.068],
      [[0.04, 0.46, -0.98], [0.52, 1.12, -0.33], 0.072],
      [[0.04, 0.0, 0.22], [0.54, 0.49, 0.88], 0.062],
      [[0.04, 0.0, -0.96], [0.54, 0.49, -0.32], 0.062],
    ],
    layer: pelt.groomed,
    legs: 0.66,
    grain: 0.6,
  });

  // The mane is a low ridge of hair along the crest with one heavy sheet thrown over it to the left.
  const [root, tip] = look.mane;
  const long = look.long ?? 1;
  s.hide(
    [
      loft(
        ['head', 'head', 'crest', 'crest', 'neck', 'chest'],
        [
          [0, 2.54, 1.42, 0.045, 0.04],
          [0, 2.6, 1.27, 0.06, 0.06],
          [0, 2.57, 1.05, 0.065, 0.07],
          [0, 2.46, 0.82, 0.065, 0.07],
          [0, 2.3, 0.62, 0.06, 0.065],
          [0, 2.13, 0.42, 0.045, 0.05],
        ],
        { k: 0.05 },
      ),
      loft(
        ['root', 'tail1', 'tail2', 'tail3', 'tail4', 'tail4'],
        [
          [0, 1.85, -0.77, 0.07, 0.07],
          [0, 1.82, -0.91, 0.09, 0.09],
          [0, 1.63, -1.05, 0.12, 0.115],
          [0, 1.28, -1.1, 0.145, 0.13],
          [0, 0.92, -1.1, 0.13, 0.12],
          [0, 0.58, -1.09, 0.04, 0.04],
        ],
        { k: 0.05 },
      ),
    ],
    () => root,
    { step: 0.085, layer: pelt.coat, legs: 0.5, grain: 0.55 },
  );
  const crest = [
    [0, 2.66, 1.3],
    [0, 2.65, 1.08],
    [0, 2.54, 0.84],
    [0, 2.38, 0.63],
    [0, 2.18, 0.42],
  ];
  const hair = { tone: root, tip };
  s.mantle(crest, (u) => (0.5 + 0.2 * Math.sin(Math.PI * Math.min(1, u * 1.1 + 0.05))) * long, {
    ...hair,
    seed: 3,
    locks: 8,
    thick: 0.055,
    jag: 0.45,
    sweep: 0.5,
  });
  // Forelock, falling between the ears and down the brow.
  s.mantle(
    [
      at([-0.066, 0.13, -0.12]),
      at([0.01, 0.16, -0.12]),
      at([0.075, 0.13, -0.12]),
    ],
    0.3 * long,
    {
      ...hair,
      over: [0, 0, 1],
      flow: at.way([0.1, 0, 1]),
      past: 0.06,
      locks: 3,
      seed: 9,
      thick: 0.04,
      jag: 0.55,
      sweep: 0,
      tile: 0.4,
    },
  );
  const lock = (line, flow, length, rest) =>
    s.fringe(line, flow, length, { ...hair, rise: 0.12, jag: 0.45, shade: [0.74, 1.1], ...rest });
  lock(
    [
      [0.05, 1.83, -0.95],
      [0.1, 1.63, -1.05],
      [0.12, 1.32, -1.1],
    ],
    [0.1, -1, -0.15],
    0.5 * long,
    { teeth: 5, seed: 11 },
  );
  lock(
    [
      [0.02, 1.79, -1.03],
      [0.05, 1.52, -1.17],
      [0.06, 1.22, -1.22],
    ],
    [0.05, -1, -0.12],
    0.5 * long,
    { teeth: 5, seed: 13 },
  );
  lock(
    [
      [0.12, 1.08, -1.05],
      [0.09, 0.94, -1.17],
      [0.02, 0.9, -1.22],
    ],
    [0, -1, -0.02],
    0.5 * long,
    { teeth: 4, seed: 15 },
  );
  lock(
    [
      [0.13, 1.1, -1.07],
      [0.09, 1.06, -0.99],
      [0.02, 1.04, -0.97],
    ],
    [0, -1, 0],
    0.46 * long,
    { teeth: 4, seed: 17 },
  );

  // Feather: long hair spills from the fetlock over the hoof.
  const shaggy = look.feather ?? 1;
  for (const [x, z, seed] of [
    [0.29, 0.52, 21],
    [0.29, -0.65, 31],
  ]) {
    hoof(s, seed < 30 ? 'toeL' : 'footL', [x, z + 0.03], 0.19, look.hoof, { long: 1, tall: 0.66 });
    // The hair spreads over the hoof instead of sinking into it, short at the toe and long at the heel.
    s.volumes.push({ ...lump('root', [x, 0.05, z + 0.05], [0.2, 0.16, 0.22]), hold: null });
    const ring = (y, r, back) =>
      Array.from({ length: 9 }, (_, i) => {
        const q = (i / 8) * Math.PI * 2;
        return [x + r * Math.sin(q), y, z + 0.02 + back + r * 1.1 * Math.cos(q)];
      });
    const flow = (u) => [Math.sin(u * Math.PI * 2) * 0.5, -1, Math.cos(u * Math.PI * 2) * 0.5];
    const fall = { rise: 0.08, shift: [0, 0], jag: 0.45, shade: [0.86, 1.04] };
    s.fringe(ring(0.2, 0.19, 0), flow, (u) => (0.06 + 0.15 * Math.sin(Math.PI * u)) * shaggy, {
      ...fall,
      teeth: 14,
      seed,
    });
    s.fringe(
      ring(0.33, 0.15, -0.02).slice(1, 8),
      (u) => flow(0.125 + u * 0.75),
      (u) => (0.15 + 0.09 * Math.sin(Math.PI * u)) * shaggy,
      { ...fall, teeth: 9, seed: seed + 1 },
    );
    s.fringe(
      [
        [x, 0.6, z - 0.12],
        [x, 0.46, z - 0.15],
        [x, 0.33, z - 0.18],
      ],
      [0, -0.75, -0.93],
      0.13 * shaggy,
      { ...fall, teeth: 5, seed: seed + 2, rise: 0.4 },
    );
  }
  eye(s, at([0.134, 0.046, 0.172]), [0.93, 0.08, 0.36], 0.08, look.iris, {
    slant: -0.2,
    calm: true,
    spot: 0.66,
    tall: 0.72,
    blaze: 0.1,
    glow: look.wild,
  });
  ear(s, at([0.071, 0.09, -0.135]), [0.2, 1, 0.2], [0.35, 0, 1], 0.21, 0.12, {
    tone: look.ear ?? 1.8,
    tip: 2.6,
    inner: 2.7,
    round: 1.8,
    cup: 0.6,
  });
  look.extra?.(s, at);
  if (look.kit) harness(s, at, look.kit);
  return s;
}
const canter = {
  walk: { reach: 0.36, lift: 0.2, stride: 1.75, bob: 0.018, nod: 0.07, roll: 0.03, sway: 0.035, fold: 0.7 },
  run: {
    reach: 0.68,
    front: 1.3,
    lift: 0.42,
    rate: 1.62,
    bob: 0.07,
    pitch: 0.28,
    lean: 0.1,
    flex: 0.34,
    neck: 0.02,
    head: -0.04,
    gape: 0,
    fold: 1.2,
  },
  attack: { kind: 'bite', time: 0.8, lunge: 0.3, rise: 0.2 },
  look: 0.22,
  roar: 0.35,
  breath: 1.5,
  lie: [0.4, 0.42],
  tail: { rest: 0, run: 0.75, straight: 0.2, wide: 0.08, speed: 1.3, wave: 0.6, lash: 0.22 },
  seat: [2.01, -0.08],
};
// Shared shape of a face: blaze, soft muzzle, dark around the eye.
const face = (x, y, z, base, { blaze = 0.066, nose = 0xb59c92 } = {}) => {
  const [a, b, c] = poll.home(x, y, z);
  if (c < -0.05 || b < -0.16 - 0.4 * Math.max(0, 0.4 - c)) return null;
  let t = slide(base + 0.6, base - 0.3, -0.02, 0.16, b + 0.1);
  t = slide(t, 2.8, 0.056, 0.036, Math.hypot(a - 0.133, (b - 0.046) * 1.15, (c - 0.172) * 0.75));
  if (blaze && b > 0.03 && a + 0.12 * Math.max(0, 0.18 - c) < blaze + 0.012 * Math.sin(c * 40)) t = 0;
  if (c > 0.5) {
    const k = smooth(0.52, 0.6, c - 0.08 * b);
    if (c > 0.57 && Math.hypot(a - 0.082, b - 0.012, c - 0.66) < 0.036) return [2.9, 0.7];
    t += (0.35 - t) * k;
    if (Math.abs(b + 0.088) < 0.012) t = 2.4;
    return [t, 1, k > 0.5 ? nose : undefined];
  }
  return t;
};
const steed = (look, dyes, feel = {}) =>
  species(
    () => horse(look),
    (rig, group) => roam(rig, group, { ...canter, ...feel }),
    { scale: 1, dyes },
  );

steeds['Bay courser'] = steed(
  {
    iris: 0x6a3a1c,
    hoof: 0x2a221f,
    mane: [2.9, 2.6],
    kit: { cloth: 0x3c5a4a, trim: 0xd8b25e, strap: 0x6e4428, metal: 0xc9a45a },
    paint(x, y, z, n) {
      const skin = face(x, y, z, 1.6);
      if (skin !== null) return skin;
      let t = slide(1.95, 1.5, 1.28, 1.88, y + 0.12 * n.y + 0.08 * Math.sin(z * 5 + 1));
      t = slide(t, 2.8, 1.08, 0.8, y);
      // White stockings under dark knees. A fourth step on the scale leads from dark straight back to pale.
      return slide(t, 4, 0.76, 0.6, y + 0.03 * Math.sin(z * 31 + x * 17));
    },
  },
  [0xf0e8dc, 0xcc9049, 0xa0632b, 0x3a231b],
);

steeds['Rime grey'] = steed(
  {
    iris: 0x4a6a8c,
    hoof: 0x5a5660,
    mane: [0.15, 0.7],
    long: 1.25,
    feather: 1.3,
    ear: 0.8,
    kit: { cloth: 0x7a2e2c, trim: 0xe4d2a8, strap: 0x4e352a, metal: 0xb8b4ac },
    paint(x, y, z) {
      const skin = face(x, y, z, 0.35, { blaze: 0, nose: 0x8b8890 });
      if (skin !== null) return skin;
      // Dapples: pale coins on smoky grey, strongest over the hip and the shoulder.
      const grey = smooth(1.86, 1.4, y + 0.1 * Math.sin(z * 5)) * (0.55 + 0.45 * smooth(0.1, -0.5, z));
      const t = slide(0.4 + 1.2 * grey, 2.4, 1.12, 0.8, y);
      if (y + 0.03 * Math.sin(z * 31 + x * 17) < 0.66) return 0;
      const coins = smooth(1.0, 1.2, y) * smooth(0.75, 0.5, z) * smooth(0.08, 0.2, x) * grey;
      return [t, 1, null, [0, -0.62 * coins, z * 1.5, y * 1.5 + 0.2]];
    },
  },
  [0xf4f4f2, 0xb9bfc8, 0x868d9a, 0x4a4e5c],
);
steeds['Night runner'] = steed(
  {
    iris: 0x9a5cff,
    wild: true,
    hoof: 0x1d1a24,
    mane: [1.7, 0.9],
    long: 1.15,
    ear: 2.2,
    kit: { cloth: 0x2c3558, trim: 0xb4bccd, strap: 0x3a2c30, metal: 0xc4c8d4 },
    paint(x, y, z, n) {
      const skin = face(x, y, z, 2.1, { blaze: 0, nose: 0x6a6078 });
      if (skin !== null) return skin;
      let t = slide(2.45, 1.85, 1.36, 1.88, y + 0.12 * n.y + 0.08 * Math.sin(z * 5 + 1));
      t = slide(slide(t, 2.9, 1.0, 0.76, y), 1.2, 0.54, 0.32, y);
      // Moonlight on the crest, the back, the top of the shoulder and the front of the thigh.
      const back = smooth(0.72, 0.98, n.y) * smooth(1.6, 1.9, y),
        round = (at, wide) =>
          smooth(wide, 0, Math.hypot(z - at[1], (y - at[0]) * 0.7)) * smooth(0.55, 0.95, n.x);
      const glow = Math.max(back, 0.6 * round([1.62, 0.5], 0.2), 0.6 * round([1.6, -0.56], 0.22));
      const cool = new Color(0xffffff).lerp(new Color(0xa9c6ff), glow).getHex();
      return [t - 0.7 * glow, 1 + 0.35 * glow, glow > 0.02 ? cool : null];
    },
    extra(s, at) {
      // One swept horn, ridged and pale at the point.
      s.tube(
        [
          [0, 0.09, 0.12, 0.1, 0.1, 0.8],
          [0, 0.2, 0.09, 0.085, 0.085],
          [0, 0.34, 0.02, 0.06, 0.06],
          [0, 0.48, -0.1, 0, 0, 1.1],
        ].map((p) => at(p)),
        [0x3a3148, 0x7f6fa0, 0xe4dcf4],
        { sides: 8, smooth: 2, layer: pelt.plain, bone: 'head' },
      );
    },
  },
  [0xa694d8, 0x5e5190, 0x393157, 0x1a1623],
);

// The spirit stag: a deep-chested king of the wood under a crown wider than its shoulders.
// The spirit of the pets' stable, or the wild red stag, which carries bone on its head instead of light. A doe is
// the same animal without a crown and with a thinner ruff.
function stag(spirit, crowned = true) {
  const at = frame([0, 1.98, 0.9], 0.62, 1.16);
  const s = new Beast([
    ['root', null, 0, 1.24, -0.52],
    ['loin', 'root', 0, 1.28, -0.12],
    ['chest', 'loin', 0, 1.3, 0.24],
    ['neck', 'chest', 0, 1.44, 0.5],
    ['crest', 'neck', 0, 1.72, 0.7],
    ['head', 'crest', ...at([0, 0, -0.06])],
    ['jaw', 'head', ...at([0, -0.08, 0.06])],
    ['earL', 'head', ...at([0.1, 0.09, -0.08])],
    ['tail1', 'root', 0, 1.36, -0.82],
    ['bladeL', 'chest', 0.15, 1.46, 0.3],
    ['armL', 'bladeL', 0.22, 1.12, 0.52],
    ['foreL', 'armL', 0.23, 0.86, 0.32],
    ['pawL', 'foreL', 0.23, 0.5, 0.42],
    ['toeL', 'pawL', 0.23, 0.16, 0.41],
    ['hipL', 'root', 0.18, 1.2, -0.56],
    ['shinL', 'hipL', 0.22, 0.86, -0.34],
    ['hockL', 'shinL', 0.22, 0.56, -0.76],
    ['footL', 'hockL', 0.22, 0.16, -0.65],
  ]);
  const trunk = loft(
    ['chest', 'chest', 'chest', 'loin', 'loin', 'root', 'root'],
    [
      [0, 1.18, 0.66, 0.17, 0.24, 0.24],
      [0, 1.19, 0.48, 0.285, 0.32, 0.38],
      [0, 1.19, 0.2, 0.31, 0.32, 0.37],
      [0, 1.2, -0.12, 0.28, 0.27, 0.29],
      [0, 1.22, -0.4, 0.235, 0.23, 0.2],
      [0, 1.24, -0.64, 0.23, 0.21, 0.24],
      [0, 1.24, -0.82, 0.11, 0.13, 0.17],
    ],
  );
  const neck = loft(
    ['head', 'crest', 'crest', 'neck', 'chest'],
    [
      [0, 1.96, 0.86, 0.115, 0.13, 0.14],
      [0, 1.84, 0.77, 0.16, 0.17, 0.23],
      [0, 1.66, 0.67, 0.21, 0.21, 0.31],
      [0, 1.46, 0.52, 0.24, 0.24, 0.36],
      [0, 1.32, 0.24, 0.22, 0.24, 0.28],
    ],
  );
  // Shoulder and forearm carry the weight. Knee and fetlock are knots of bone on a flat cannon.
  const foreleg = loft(
    [
      'bladeL',
      'armL',
      ['armL', 'foreL'],
      'foreL',
      'foreL',
      ['foreL', 'pawL'],
      'pawL',
      'pawL',
      ['pawL', 'toeL'],
      'toeL',
    ],
    [
      [0.18, 1.32, 0.42, 0.14, 0.26, 0.22],
      [0.215, 1.08, 0.44, 0.145, 0.22, 0.18],
      [0.23, 0.87, 0.38, 0.118, 0.155, 0.14],
      [0.23, 0.74, 0.39, 0.09, 0.1, 0.1],
      [0.23, 0.61, 0.405, 0.068, 0.07, 0.072],
      [0.23, 0.51, 0.42, 0.076, 0.072, 0.082],
      [0.23, 0.41, 0.412, 0.052, 0.062, 0.054],
      [0.23, 0.27, 0.405, 0.052, 0.066, 0.05],
      [0.23, 0.16, 0.41, 0.068, 0.078, 0.06],
      [0.23, 0.1, 0.43, 0.06, 0.06, 0.056],
    ],
  );
  const hindleg = loft(
    [
      'hipL',
      'hipL',
      ['hipL', 'shinL'],
      'shinL',
      'shinL',
      ['shinL', 'hockL'],
      'hockL',
      'hockL',
      ['hockL', 'footL'],
      'footL',
    ],
    [
      [0.14, 1.24, -0.54, 0.16, 0.28, 0.27],
      [0.195, 1.06, -0.48, 0.17, 0.285, 0.25],
      [0.22, 0.87, -0.42, 0.13, 0.2, 0.16],
      [0.22, 0.74, -0.54, 0.092, 0.13, 0.1],
      [0.22, 0.64, -0.67, 0.068, 0.082, 0.08],
      [0.22, 0.55, -0.735, 0.066, 0.07, 0.086],
      [0.22, 0.43, -0.71, 0.054, 0.066, 0.056],
      [0.22, 0.28, -0.675, 0.052, 0.068, 0.052],
      [0.22, 0.16, -0.65, 0.068, 0.078, 0.06],
      [0.22, 0.1, -0.63, 0.06, 0.06, 0.056],
    ],
  );
  const muscle = [
    lump('chest', [0.1, 1.12, 0.72], [0.13, 0.2, 0.12], [0.2, 0.3, 0], { k: 0.07 }),
    lump('hipL', [0.2, 1.16, -0.66], [0.13, 0.24, 0.16], [-0.2, 0, 0], { k: 0.08 }),
  ];
  const scut = loft(
    ['root', 'tail1', 'tail1'],
    [
      [0, 1.37, -0.78, 0.07],
      [0, 1.34, -0.91, 0.085],
      [0, 1.2, -0.99, 0.035],
    ],
    { k: 0.04 },
  );
  const skull = [
    at.loft('head', [
      [0, -0.04, 0.44, 0.052, 0.05, 0.048],
      [0, -0.036, 0.39, 0.07, 0.066, 0.066],
      [0, -0.024, 0.28, 0.068, 0.076, 0.074],
      [0, -0.004, 0.16, 0.092, 0.094, 0.1],
      [0, 0.012, 0.03, 0.126, 0.114, 0.125],
      [0, 0.0, -0.09, 0.118, 0.106, 0.14],
    ]),
    at.lump('head', [0.055, -0.08, 0.05], [0.065, 0.1, 0.115], [0.1, 0, 0]),
    at.loft('head', [
      [0.074, 0.068, 0.14, 0.03, 0.026],
      [0.102, 0.078, 0.075, 0.036, 0.032],
      [0.095, 0.066, 0, 0.03, 0.028],
    ]),
    at.lump('head', [0.104, 0.032, 0.1], [0.024, 0.022, 0.036], [0, 0.45, 0], { k: 0.02, carve: true }),
  ];
  const paint = (x, y, z, n) => {
    const [a, b, c] = at.home(x, y, z);
    // Deep blue from the knees down and under the belly, clear blue on the flank, darkest along the spine. Light is
    // kept for the ruff, the scut, the coins on the haunch and the face around the eyes.
    let t = slide(2.75, 1.75, 0.9, 1.24, y + 0.16 * smooth(-0.2, -0.5, z) - 0.14 * Math.min(0, n.y));
    t = slide(t, 2.7, 1.34, 1.52, y + 0.2 * Math.min(0, z));
    t = slide(t, 3, 0.62, 0.4, y);
    t = slide(t, 0.2, -0.8, -0.88, z + 9 * Math.max(0, 1.12 - y));
    const ruff = smooth(0.0, 0.45, n.z + 0.3) * smooth(1.06, 1.2, y) * smooth(0.42, 0.62, z);
    t += (0.35 - t) * ruff;
    // Under the ribs, behind the elbow and inside the thighs the light runs out.
    const shade = 1 - 0.3 * smooth(0.02, -0.7, n.y) * smooth(1.2, 0.95, y) - 0.12 * smooth(0.62, 0.3, y);
    const k = c > -0.12 && b > -0.2 - 0.4 * Math.max(0, 0.2 - c) ? smooth(-0.1, 0.02, c) : 0;
    if (k) {
      let f = slide(1.9, 0.9, 0.0, -0.08, b);
      f = slide(f, 2.6, 0.05, 0.0, a + 0.5 * Math.max(0, 0.05 - b));
      f = slide(f, 3, 0.062, 0.042, Math.hypot(a - 0.104, (b - 0.034) * 1.2, (c - 0.1) * 0.8));
      if (c > 0.36) f = slide(f, 0.6, 0.36, 0.42, c);
      return [t + (f - t) * k, shade];
    }
    const coins = smooth(1.14, 1.24, y) * smooth(0.4, 0.2, z) * smooth(-0.86, -0.74, z) * smooth(0.0, 0.3, x);
    return [t, shade, null, [0, -1.35 * coins, z * 1.7, y * 2.1 + 0.1]];
  };
  s.hide([trunk, neck, foreleg, hindleg, scut, ...muscle, ...skull], paint, {
    step: 0.082,
    closer: [
      [[0, 1.58, 0.82], [0.24, 2.26, 1.34], 0.034],
      [[0.06, 0.05, 0.2], [0.42, 0.86, 0.6], 0.045],
      [[0.06, 0.05, -0.95], [0.42, 0.86, -0.26], 0.047],
    ],
    layer: pelt.groomed,
    legs: 0.75,
    grain: 0.7,
  });
  s.tube(
    [
      [0, -0.036, 0.44, 0.056, 0.03, 0.8],
      [0, -0.024, 0.47, 0.096, 0.07, 1.4],
      [0, -0.05, 0.495, 0.074, 0.056, 1],
      [0, -0.068, 0.48, 0.02, 0.02, 0.5],
    ].map((p) => at(p)),
    spirit ? 0x16305c : 0x1c1517,
    {
      sides: 8,
      smooth: 1,
      bone: 'head',
      layer: pelt.plain,
    },
  );
  const gaze = spirit ? {
    lid: 0x143468, slant: 0, glow: true, calm: true,
  } : { slant: 0.2, hood: 0.4, blaze: 0.5 };
  eye(s, at([0.106, 0.034, 0.104]), at.way([0.9, 0.12, 0.42]), 0.092, spirit ? 0xf0ffff : 0xd8822a, gaze);
  ear(s, at([0.1, 0.078, -0.07]), at.way([1, 0.35, -0.55]), at.way([0.2, -0.2, 1]), 0.28, 0.15, {
    tone: 2.2,
    tip: 2.8,
    inner: 0.8,
    round: 1.8,
    cup: 0.6,
  });
  for (const [bone, x, z] of [
    ['toeL', 0.23, 0.42],
    ['footL', 0.22, -0.64],
  ])
    hoof(s, bone, [x, z], 0.082, spirit ? 0x1c3c74 : 0x2a1c18, { cloven: true, long: 1.2 });

  if (crowned) antlers(s, at, spirit);

  // A winter ruff in three falls, the brightest thing below the antlers.
  s.fringe(
    [
      [0, 1.82, 1.04],
      [0.11, 1.74, 0.98],
      [0.18, 1.62, 0.88],
      [0.2, 1.48, 0.76],
    ],
    [0.1, -1, -0.3],
    0.27,
    { teeth: 9, seed: 3, rise: 0.14, tone: 1.1, tip: 0 },
  );
  s.fringe(
    [
      [0, 1.6, 1.0],
      [0.12, 1.5, 0.94],
      [0.21, 1.34, 0.8],
    ],
    [0, -1, 0.05],
    0.3,
    { teeth: 8, seed: 5, rise: 0.12, tone: 1.2, tip: 0 },
  );
  s.fringe(
    [
      [0, 1.32, 0.94],
      [0.12, 1.18, 0.86],
      [0.17, 1.0, 0.66],
    ],
    [0, -1, -0.2],
    0.24,
    { teeth: 7, seed: 7, rise: 0.12, tone: 1.3, tip: 0 },
  );
  // Mane down the back of the neck.
  for (const [x, seed] of [
    [0.03, 9],
    [0.1, 10],
  ])
    s.fringe(
      [
        [x, 2.02, 0.76],
        [x * 1.2, 1.84, 0.6],
        [x * 1.4, 1.62, 0.44],
        [x, 1.52, 0.24],
      ],
      [0.12, -0.6, -1],
      0.25,
      { teeth: 9, seed, rise: 0.22, tone: 2.2, tip: 0.2 },
    );
  s.fringe(
    [
      [0.06, 1.36, -0.93],
      [0.05, 1.26, -0.99],
      [0, 1.21, -1.0],
    ],
    [0, -1, -0.5],
    0.18,
    { teeth: 4, seed: 11, tone: 0.4, tip: 0, bone: 'tail1' },
  );
  s.fringe(
    [
      [0.21, 1.04, -0.74],
      [0.225, 0.84, -0.62],
      [0.225, 0.7, -0.68],
    ],
    [0.04, -0.9, -0.7],
    0.1,
    { teeth: 6, seed: 13, rise: 0.25 },
  );
  // Tufts at the elbow and over the hooves.
  s.fringe(
    [
      [0.23, 0.96, 0.24],
      [0.235, 0.78, 0.28],
    ],
    [0.04, -0.9, -0.7],
    0.1,
    { teeth: 4, seed: 15, rise: 0.25 },
  );
  for (const [x, z, seed] of [
    [0.23, 0.34, 17],
    [0.22, -0.72, 19],
  ])
    s.fringe(
      [
        [x + 0.06, 0.2, z + 0.03],
        [x, 0.22, z],
        [x - 0.06, 0.2, z + 0.03],
      ],
      [0, -1, -0.35],
      0.12,
      { teeth: 4, seed, rise: 0.2, tone: 2, tip: 0.4 },
    );
  return s;
}
// One sweeping beam a side with five rising tines.
function antlers(s, at, spirit) {
  const beam = [
    [0.05, 0.08, -0.06],
    [0.19, 0.26, -0.22],
    [0.42, 0.46, -0.3],
    [0.57, 0.74, -0.18],
    [0.5, 1.0, 0.04],
  ];
  const horn = { layer: pelt.plain, bone: 'head', pair: true };
  s.tube(
    beam.map((p, i) => at([...p, [0.13, 0.115, 0.098, 0.07, 0][i]])),
    spirit ? [0x3a7ec4, 0x9adcf8, 0xf4ffff] : [0x4a3020, 0x8a6440, 0xe8d4a8],
    { sides: 7, smooth: 3, tile: [1, 2], ...horn },
  );
  for (const [from, mid, to, w] of [
    [[0.09, 0.14, -0.1], [0.12, 0.24, 0.1], [0.15, 0.4, 0.23], 0.08],
    [[0.23, 0.3, -0.24], [0.23, 0.48, -0.11], [0.25, 0.68, 0.0], 0.082],
    [[0.4, 0.44, -0.3], [0.36, 0.64, -0.22], [0.34, 0.85, -0.08], 0.078],
    [[0.53, 0.62, -0.24], [0.68, 0.77, -0.24], [0.76, 0.96, -0.13], 0.07],
    [[0.42, 0.46, -0.3], [0.58, 0.5, -0.42], [0.7, 0.64, -0.5], 0.068],
  ])
    s.tube(
      [
        [...from, w],
        [...mid, w * 0.78],
        [...to, 0],
      ].map((p) => at(p)),
      spirit ? [0x86d0f4, 0xffffff] : [0x7a5636, 0xf0e2bc],
      { sides: 6, smooth: 2, tile: [1, 1], ...horn },
    );
}
const bound = (rig, group) =>
  roam(rig, group, {
    walk: { reach: 0.32, lift: 0.22, stride: 1.4, nod: 0.06, roll: 0.025, bob: 0.018 },
    run: {
      reach: 0.62,
      lift: 0.36,
      rate: 1.7,
      bob: 0.13,
      pitch: 0.2,
      flex: 0.4,
      neck: 0.1,
      head: 0,
      gape: 0,
      fold: 1.15,
    },
    attack: { kind: 'gore', time: 0.8, lunge: 0.4, rise: 0.18, dip: 0.55, toss: 0.5 },
    look: 0.28,
    roar: 0.4,
    lie: [0.21, 0.26],
    tail: { rest: 0, run: 1.1, wide: 0.1, lash: 0.2 },
  });
steeds['Spirit stag'] = species(
  () => stag(true), bound, { scale: 0.95, spirit: true, dyes: [0xdcfcff, 0x7ccdf0, 0x2f7fc8, 0x1b3f86] }
);
steeds.Doe = species(
  () => stag(false, false), bound, { scale: 0.86, dyes: [0xf4e6cc, 0xc89460, 0x966238, 0x4a3024] }
);
steeds['Red stag'] = species(
  () => stag(false), bound, { scale: 1.04, dyes: [0xf0dcba, 0xb87a44, 0x7c4826, 0x33201a] }
);
