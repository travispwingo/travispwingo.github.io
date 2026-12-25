// Birds of hedge and barrow: small finches that burst out of a bush all at once, and the crow in his ash-grey
// shawl who sits wherever something lies that matters. Drawn about a metre long and set down smaller.
import { species } from '../sculpt.js';
import { pelt } from '../pelt.js';
import { Beast, frame, loft, slide } from '../anatomy.js';
import { eye } from '../features.js';
import { folded, foot, open, perch } from './plumage.js';
import { goose } from './goose.js';
import { hides } from '../tables/hides.js';

const { finch: tints, crow: ash } = hides;

const smooth = (a, b, n) => slide(0, 1, a, b, n);

// ——— Finches ———
// `wing` dark, middle and edge of a feather and `bar` the band across the wing.
function finch({ wing, bar }) {
  const at = frame([0, 0.72, 0.21], 0.06, 1);
  const s = new Beast([
    ['root', null, 0, 0.44, 0],
    ['neck1', 'root', 0, 0.6, 0.14],
    ['head', 'neck1', ...at([0, -0.05, -0.03])],
    ['foldL', 'root', 0.15, 0.55, 0.1],
    ['wing1L', 'root', 0.12, 0.56, 0.1],
    ['wing2L', 'wing1L', 0.44, 0.58, 0.14],
    ['tail1', 'root', 0, 0.42, -0.28],
    ['legL', 'root', 0.075, 0.34, 0.0],
    ['shankL', 'legL', 0.08, 0.2, -0.07],
    ['toeL', 'shankL', 0.085, 0.022, 0.03],
  ]);
  s.hide(
    [
      loft(['neck1', 'root', 'root', 'root', 'root', 'tail1'], [
        [0, 0.64, 0.17, 0.115, 0.115],
        [0, 0.54, 0.12, 0.162, 0.16, 0.165],
        [0, 0.45, 0.02, 0.176, 0.165, 0.175],
        [0, 0.42, -0.12, 0.148, 0.135, 0.14],
        [0, 0.42, -0.26, 0.088, 0.075, 0.08],
        [0, 0.43, -0.36, 0.05, 0.036],
      ]),
      at.lump('head', [0, 0.015, 0.02], [0.125, 0.12, 0.135], [0, 0, 0], { k: 0.05 }),
      at.lump('head', [0.05, -0.03, 0.06], [0.07, 0.065, 0.07], [0, 0, 0], { k: 0.03 }),
      loft('legL', [[0.075, 0.36, -0.01, 0.06, 0.07], [0.078, 0.25, -0.045, 0.034, 0.036]], { k: 0.04 }),
    ],
    (x, y, z, n) => {
      const [a, b, c] = at.home(x, y, z);
      // Slate cap to the nape, a warm cheek and breast, a pale ring round the eye.
      const chest = slide(1, 0, 0.42, 0.3, y + 0.3 * Math.min(0, z));
      let t = slide(chest, 2, 0.05, 0.3, n.y - 0.6 * smooth(0.0, 0.16, z) * n.z);
      t = slide(t, 1.9, -0.2, -0.28, z);
      if (c > -0.14 && b > -0.1) {
        t = slide(1, 3, 0.028, 0.052, b - 0.25 * Math.max(0, c - 0.08) + 0.4 * Math.max(0, 0.02 - c));
        t = slide(t, 0.2, 0.05, 0.036, Math.hypot(a - 0.11, b - 0.022, (c - 0.07) * 0.8));
        t = slide(t, 3, 0.03, 0.012, Math.hypot(b + 0.005 - 0.1 * (c - 0.09),
          1.4 * Math.max(0, Math.abs(c - 0.115) - 0.03)));
      }
      return t;
    },
    {
      step: 0.075,
      closer: [[[0, 0.56, 0.02], [0.2, 0.94, 0.42], 0.042]],
      layer: pelt.sleek,
      grain: 1.5,
      legs: 0,
      soft: 0.05,
    },
  );
  s.tube(
    [[0, 0.0, 0.125, 0.085, 0.084], [0, -0.004, 0.17, 0.062, 0.062], [0, -0.012, 0.225, 0.026, 0.026],
      [0, -0.018, 0.25, 0]].map((p) => at(p)),
    tints.bill, { sides: 7, layer: pelt.plain, bone: 'head' },
  );
  eye(s, at([0.112, 0.024, 0.078]), at.way([1, 0.08, 0.38]), 0.048, tints.eye, {
    calm: true, slant: 0, hood: 0.05, deep: 0.05, tall: 0.95, spot: 0.68, shutter: null,
  });
  folded(s, {
    from: [0.13, 0.57, 0.13], to: [0.03, 0.47, -0.42], deep: 0.17,
    rows: [[3, 0.86, 0.13, [wing[0], wing[0], wing[1]], 0.12], [3, 0.6, 0.14, [wing[0], wing[1], wing[2]],
      0.02], [3, 0.36, 0.14, [wing[1], bar, bar]], [2, 0.24, 0.13, [wing[2], wing[1]]]],
  });
  open(s, {
    arm: [0.13, 0.57, 0.14], hand: [0.44, 0.6, 0.16], tip: [0.74, 0.6, 0.02], broad: 0.15, long: 0.36,
    // Folded they are brown as a hedge. When all of them go up at once, the pale bands flash.
    flight: [bar, wing[0]], cover: [wing[1], bar], fingers: 4, inner: 3,
  });
  for (const i of [0, 1, 2])
    s.quill([0.012 * i, 0.45 - 0.006 * i, -0.3], [0.09 * i, 0.03, -1], 0.4 - 0.02 * i, 0.1,
      i === 2 ? [wing[1], bar] : [wing[1], wing[0]], {
      steps: 2, coat: false, bow: 0.03, droop: 0.05, bone: 'tail1', pair: i > 0,
    });
  foot(s, [[0.077, 0.3, -0.03], [0.08, 0.2, -0.07], [0.085, 0.022, 0.03]], 0.026, tints.leg, { reach: 0.12 });
  return s;
}
const hopper = (rig, group) =>
  perch(rig, group, {
    stride: 0.8, hop: 0.2, beat: 9, deep: 0.85, rise: 0.12, bout: 7.3, tuck: 1, bow: 0.72, stoop: 0.07,
      neck: [0.25], out: [-0.1],
    face: 0.5, level: 0.2, lie: 0.1, idle: 1.9, dab: 0.18, dabs: 17, quick: 2.3, high: [0.1], fan: 0,
      lift: 0.08, nip: 12,
  });
const small = (scale, look) => species(() => finch(look), hopper, { scale, dyes: look.coat });

// ——— The crow ———
function crow() {
  const at = frame([0, 0.76, 0.33], 0.04, 1);
  const night = ash.wing;
  const s = new Beast([
    ['root', null, 0, 0.5, 0],
    ['neck1', 'root', 0, 0.62, 0.18],
    ['head', 'neck1', ...at([0, -0.04, -0.05])],
    ['jaw', 'head', ...at([0, -0.03, 0.08])],
    ['foldL', 'root', 0.14, 0.6, 0.12],
    ['wing1L', 'root', 0.12, 0.6, 0.12],
    ['wing2L', 'wing1L', 0.48, 0.63, 0.14],
    ['tail1', 'root', 0, 0.47, -0.34],
    ['legL', 'root', 0.09, 0.4, -0.02],
    ['shankL', 'legL', 0.1, 0.235, -0.09],
    ['toeL', 'shankL', 0.105, 0.03, 0.03],
  ]);
  s.hide(
    [
      loft(['neck1', 'neck1', 'root', 'root', 'root', 'root', 'tail1'], [
        [0, 0.74, 0.29, 0.088, 0.09],
        [0, 0.65, 0.22, 0.115, 0.12, 0.13],
        [0, 0.56, 0.12, 0.155, 0.15, 0.165],
        [0, 0.52, -0.02, 0.165, 0.145, 0.16],
        [0, 0.49, -0.18, 0.135, 0.115, 0.13],
        [0, 0.48, -0.32, 0.08, 0.065, 0.075],
        [0, 0.48, -0.44, 0.045, 0.03],
      ]),
      at.lump('head', [0, 0.012, 0.005], [0.096, 0.094, 0.128], [0.12, 0, 0], { k: 0.05 }),
      at.loft('head', [[0.02, 0.055, 0.09, 0.026, 0.02], [0.066, 0.05, 0.05, 0.03, 0.02],
        [0.08, 0.03, -0.01, 0.026, 0.02]], { k: 0.025 }),
      loft('legL', [[0.09, 0.42, -0.02, 0.075, 0.085], [0.095, 0.3, -0.05, 0.046, 0.05]], { k: 0.05 }),
    ],
    (x, y, z, n) => {
      const c = at.home(x, y, z)[2];
      // Black hood and breast, a shawl of ash grey over back, shoulders and flanks.
      let t = slide(2.9, 0.6, 0.2, 0.06, z + 0.55 * Math.max(0, 0.6 - y) - 0.12 * n.y);
      t = slide(t, 1.2, -0.05, -0.6, n.y);
      t = slide(t, 2.8, -0.24, -0.34, z);
      if (c > -0.13) t = slide(2.9, 2.2, 0.5, 0.95, n.y);
      return t + 0.12 * Math.sin(z * 55 + Math.sin(x * 40) * 2);
    },
    {
      step: 0.07,
      closer: [[[0, 0.6, 0.12], [0.16, 0.94, 0.5], 0.036]],
      layer: pelt.sleek,
      grain: 1.7,
      legs: 0,
      soft: 0.05,
    },
  );
  // A bill like a pick, with bristles over its root.
  s.tube(
    [[0, 0.012, 0.09, 0.078, 0.074, 0.8], [0, 0.014, 0.15, 0.064, 0.066],
      [0, 0.003, 0.215, 0.046, 0.05, 1.15], [0, -0.018, 0.27, 0.024, 0.028, 1.2],
        [0, -0.04, 0.294, 0]].map((p) => at(p)),
    ash.bill, { sides: 8, smooth: 1, layer: pelt.plain, bone: 'head' },
  );
  s.tube(
    [[0, -0.032, 0.08, 0.066, 0.036], [0, -0.028, 0.17, 0.046, 0.028], [0, -0.03, 0.25, 0]].map((p) => at(p)),
    ash.jaw, { sides: 6, layer: pelt.plain, bone: 'jaw' },
  );
  for (const [x, up] of [[0.02, 0.05], [0.036, 0.02]]) // prettier-ignore
    s.quill(at([x, up, 0.085]), at.way([0.1, 0.12, 1]), 0.12, 0.055, [night[0], night[2]], {
      steps: 2, coat: false, bone: 'head', pair: true, up: at.way([0.4, 1, 0]), droop: 0.2,
    });
  eye(s, at([0.086, 0.018, 0.06]), at.way([1, 0.1, 0.42]), 0.05, ash.eye, {
    calm: true, slant: 0.25, hood: 0.34, deep: 0.05, tall: 0.86, spot: 0.5, shutter: null,
  });
  // Hackles at the throat.
  for (const [y, z, seed] of [[0.7, 0.4, 3], [0.62, 0.34, 4]]) // prettier-ignore
    s.fringe([[0, y, z], [0.06, y + 0.01, z - 0.02], [0.1, y + 0.03, z - 0.09]], [0, -1, 0.25], 0.13, {
      teeth: 5, seed, rise: 0.22, tone: 2.9, tip: 2.3, layer: pelt.mane,
    });
  folded(s, {
    from: [0.125, 0.64, 0.17], to: [0.02, 0.5, -0.56], deep: 0.2,
    rows: [
      [4, 0.92, 0.13, [night[0], night[1], night[2]], 0.1], [4, 0.66, 0.15, [night[0], night[1], night[2]],
        0.04],
      [4, 0.42, 0.15, [night[1], night[0], night[2]], 0.02], [3, 0.27, 0.14, [night[1], night[2]]],
    ],
  });
  open(s, {
    arm: [0.12, 0.61, 0.16], hand: [0.48, 0.64, 0.18], tip: [0.92, 0.64, -0.02], broad: 0.19, long: 0.44,
    flight: [night[1], night[0]], cover: [night[1], night[2]], fingers: 5, inner: 3,
  });
  for (const i of [0, 1, 2])
    s.quill([0.016 * i, 0.5 - 0.008 * i, -0.36], [0.13 * i, 0, -1], 0.44 - 0.03 * i, 0.12, night, {
      steps: 3, coat: false, bow: 0.03, droop: 0.05, bone: 'tail1', pair: i > 0,
    });
  foot(s, [[0.093, 0.34, -0.045], [0.1, 0.235, -0.09], [0.105, 0.03, 0.03]], 0.036, ash.leg,
    { reach: 0.16 });
  // Somebody's ring, worn on one leg.
  s.tube([[0.1022, 0.15, -0.027, 0.058], [0.1012, 0.19, -0.049, 0.058]], ash.ring, {
    sides: 8, layer: pelt.gilt, bone: 'shankL',
  });
  return s;
}
const strider = (rig, group) =>
  perch(rig, group, {
    stride: 0.62, hop: 0, beat: 3.4, deep: 0.72, rise: 0.1, bow: 0.5, stoop: 0.09, neck: [0.5], out: [0.2],
      face: 0.55, level: 0.1,
    lie: 0.12, idle: 0.9, dab: 0.3, dabs: 11, quick: 1.4, high: [0.16], fan: 0.05, lift: 0.15, roll: 0.09,
      nip: 7,
  });

export const birds = {
  'Hedge finch': small(0.52, tints.hedge),
  Tit: small(0.49, tints.tit),
  Robin: small(0.5, tints.robin),
  Lilac: small(0.5, tints.lilac),
  Bunting: small(0.52, tints.bunting),
  'Moor goose': goose,
  'Barrow crow': species(crow, strider, { scale: 0.7, dyes: ash.coat }),
};
