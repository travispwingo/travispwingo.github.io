// The moor goose: brown as heather, with a black neck, a white chin strap and pale hems on every feather. It
// grazes on the bank, sleeps on the water, and one of the flock always keeps its neck up.
import { species } from '../sculpt.js';
import { pelt } from '../pelt.js';
import { Beast, frame, loft, slide } from '../anatomy.js';
import { eye } from '../features.js';
import { folded, foot, open, perch } from './plumage.js';
import { hides } from '../tables/hides.js';

const { goose: tints } = hides;

const { abs, floor, hypot, max, min, sin } = Math;
const smooth = (a, b, n) => slide(0, 1, a, b, n);

function body() {
  const at = frame([0, 1.13, 0.38], 0.1, 1);
  const { brown } = tints;
  const s = new Beast([
    ['root', null, 0, 0.5, 0],
    ['neck1', 'root', 0, 0.62, 0.24],
    ['neck2', 'neck1', 0, 0.8, 0.31],
    ['neck3', 'neck2', 0, 0.98, 0.32],
    ['head', 'neck3', ...at([0, -0.03, -0.03])],
    ['jaw', 'head', ...at([0, -0.025, 0.05])],
    ['foldL', 'root', 0.17, 0.64, 0.14],
    ['wing1L', 'root', 0.15, 0.64, 0.14],
    ['wing2L', 'wing1L', 0.62, 0.68, 0.18],
    ['tail1', 'root', 0, 0.5, -0.42],
    ['legL', 'root', 0.1, 0.36, -0.02],
    ['shankL', 'legL', 0.115, 0.2, -0.08],
    ['toeL', 'shankL', 0.12, 0.028, 0.03],
  ]);
  s.hide(
    [
      loft(['neck1', 'root', 'root', 'root', 'root', 'root', 'tail1'], [
        [0, 0.6, 0.3, 0.1, 0.1, 0.11],
        [0, 0.53, 0.22, 0.175, 0.15, 0.17],
        [0, 0.49, 0.06, 0.215, 0.175, 0.2],
        [0, 0.48, -0.14, 0.205, 0.17, 0.18],
        [0, 0.5, -0.32, 0.14, 0.12, 0.13],
        [0, 0.51, -0.46, 0.08, 0.06, 0.08],
        [0, 0.52, -0.56, 0.045, 0.03],
      ]),
      loft(['head', 'neck3', 'neck3', 'neck2', 'neck1', 'root'], [
        [0, 1.12, 0.36, 0.05, 0.05],
        [0, 1.02, 0.335, 0.05, 0.052],
        [0, 0.9, 0.32, 0.056, 0.058],
        [0, 0.78, 0.31, 0.068, 0.07],
        [0, 0.66, 0.27, 0.092, 0.096],
        [0, 0.55, 0.16, 0.13, 0.13],
      ], { k: 0.06 }),
      at.loft('head', [
        [0, 0.0, 0.1, 0.038, 0.036],
        [0, 0.012, 0.04, 0.058, 0.056],
        [0, 0.012, -0.03, 0.056, 0.054],
        [0, -0.006, -0.08, 0.044, 0.046],
      ], { k: 0.04 }),
      loft('legL', [[0.1, 0.4, -0.02, 0.085, 0.1], [0.11, 0.26, -0.06, 0.045, 0.05]], { k: 0.05 }),
    ],
    (x, y, z, n) => {
      const [a, b, c] = at.home(x, y, z);
      if (y > 0.7) {
        // The strap runs from one cheek to the other below the chin.
        const strap = smooth(0.036, 0.024, abs(c - 0.012 + 0.5 * min(0, b))) * smooth(0.02, 0.005,
          b) * smooth(-0.1, -0.075, b);
        return slide(slide(2.95, 2.6, 1.0, 0.7, y), 0, 0.3, 0.7, strap - 0.4 * max(0, a - 1));
      }
      // Rows of feathers, each brown with a pale hem, white from the legs back.
      const row = z * 11 + 0.9 * hypot(x * 2, (y - 0.5) * 2),
        hem = row - floor(row) + 0.14 * sin(y * 60 + floor(row) * 2) * 0.6;
      let t = slide(1.95, 0.95, 0.72, 1.0, hem);
      t = slide(t, 2.7, 0.6, 0.72, y - 0.35 * max(0, 0.3 - z));
      t = slide(t, 0.05, -0.1, -0.24, z + 0.5 * (y - 0.42) - 0.25 * min(0, n.y));
      if (z < -0.3 && y > 0.55) t = 2.4;
      return y < 0.4 && x > 0.05 && z < 0.1 ? slide(t, 0.1, 0.4, 0.3, y) : t;
    },
    {
      step: 0.075,
      closer: [
        [[0, 0.84, 0.2], [0.12, 1.24, 0.56], 0.03],
        [[0, 0.6, 0.1], [0.2, 0.86, 0.46], 0.05],
      ],
      layer: pelt.sleek,
      grain: 1.3,
      legs: 0,
      soft: 0.05,
    },
  );
  s.tube(
    [[0, 0.01, 0.085, 0.066, 0.07, 0.8], [0, 0.004, 0.13, 0.062, 0.05],
      [0, -0.012, 0.185, 0.06, 0.03, 1.1], [0, -0.02, 0.212, 0.036, 0.016, 1.1],
        [0, -0.022, 0.216, 0]].map((p) => at(p)),
    tints.bill, { sides: 8, smooth: 1, layer: pelt.plain, bone: 'head' },
  );
  s.tube([[0, -0.026, 0.07, 0.05, 0.03], [0, -0.03, 0.15, 0.048, 0.02], [0, -0.032, 0.2, 0]].map((p) =>
    at(p)), tints.jaw, {
    sides: 6, layer: pelt.plain, bone: 'jaw',
  });
  eye(s, at([0.053, 0.022, 0.05]), at.way([1, 0.1, 0.4]), 0.032, tints.eye, {
    calm: true, slant: 0, hood: 0.12, deep: 0, tall: 0.92, spot: 0.6, shutter: null,
  });
  folded(s, {
    from: [0.15, 0.66, 0.2], to: [0.03, 0.56, -0.62], deep: 0.24, out: 0.04,
    rows: [
      [3, 0.9, 0.13, tints.quill, 0.16], [4, 0.64, 0.16, brown, 0.08],
        [4, 0.44, 0.17, brown, 0.03],
      [4, 0.3, 0.17, [brown[1], brown[1], brown[2]]], [3, 0.2, 0.15, [brown[1], brown[2]], -0.02],
    ],
  });
  open(s, {
    arm: [0.14, 0.65, 0.2], hand: [0.62, 0.69, 0.24], tip: [1.16, 0.7, 0.0], broad: 0.21, long: 0.5,
    flight: tints.flight, cover: [brown[1], brown[1], brown[2]], fingers: 6, inner: 4,
  });
  for (const i of [0, 1, 2])
    s.quill([0.022 * i, 0.53 - 0.008 * i, -0.48], [0.2 * i, 0.04, -1], 0.26 - 0.02 * i, 0.12,
      tints.tail, {
      steps: 3, coat: false, bow: 0.03, droop: 0.02, bone: 'tail1', pair: i > 0,
    });
  foot(s, [[0.108, 0.28, -0.055], [0.115, 0.2, -0.08], [0.12, 0.028, 0.03]], 0.036, tints.leg,
    { reach: 0.17, web: true });
  return s;
}
export const goose = species(
  body,
  (rig, group) =>
    perch(rig, group, {
      stride: 0.42, crouch: 0.03, under: -0.06, beat: 2.7, deep: 0.62, rise: 0.12, bow: 0.16, neck: [1.0, 0.75, 0.35],
        out: [1.0, 0.25, 0.1], face: -0.35, level: -1.1,
      lie: 0.06, idle: 0.55, dab: 0.14, dabs: 8, quick: 0.8, high: [0.12, 0.05, 0], lift: 0.12, roll: 0.1,
        sink: 0.4, nip: 2.6,
    }),
  { scale: 0.86, dyes: tints.coat },
);
