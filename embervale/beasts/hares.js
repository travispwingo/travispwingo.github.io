// Hares: all leg and ear. They crouch with their heels on the ground, sit up to look about them, and run in a
// bound that is longer than they are. Drawn about a metre long, where the clay is easy to work.
import { MathUtils } from '../lib/three.module.min.js';
import { species } from '../sculpt.js';
import { pelt } from '../pelt.js';
import { Beast, frame, loft, lump, slide } from '../anatomy.js';
import { ear, eye } from '../features.js';
import { roam } from '../stride.js';
import { hides } from '../tables/hides.js';

const { hare: tints } = hides;

const { lerp, smoothstep } = MathUtils;
const smooth = (a, b, n) => slide(0, 1, a, b, n);

function body() {
  const at = frame([0, 0.77, 0.47], 0.24, 1.22);
  const s = new Beast([
    ['root', null, 0, 0.5, -0.3],
    ['loin', 'root', 0, 0.55, -0.08],
    ['chest', 'loin', 0, 0.49, 0.18],
    ['neck', 'chest', 0, 0.57, 0.31],
    ['crest', 'neck', 0, 0.68, 0.4],
    ['head', 'crest', ...at([0, -0.02, -0.06])],
    ['jaw', 'head', ...at([0, -0.05, 0.04])],
    ['earL', 'head', ...at([0.045, 0.085, -0.05])],
    ['tail1', 'root', 0, 0.55, -0.47],
    ['bladeL', 'chest', 0.08, 0.54, 0.22],
    ['armL', 'bladeL', 0.11, 0.41, 0.32],
    ['foreL', 'armL', 0.115, 0.28, 0.21],
    ['pawL', 'foreL', 0.11, 0.11, 0.31],
    ['toeL', 'pawL', 0.11, 0.045, 0.36],
    ['hipL', 'root', 0.12, 0.46, -0.28],
    ['shinL', 'hipL', 0.165, 0.27, -0.08],
    ['hockL', 'shinL', 0.155, 0.13, -0.42],
    ['footL', 'hockL', 0.155, 0.05, -0.13],
  ]);
  const flesh = [
    // The back is an arch: deep chest, light waist, strong haunches.
    loft(
      ['chest', 'chest', 'chest', 'loin', 'loin', 'root', 'root'],
      [
        [0, 0.46, 0.4, 0.095, 0.11, 0.11],
        [0, 0.46, 0.28, 0.15, 0.155, 0.165],
        [0, 0.47, 0.12, 0.172, 0.175, 0.18],
        [0, 0.51, -0.06, 0.165, 0.17, 0.165],
        [0, 0.52, -0.2, 0.18, 0.185, 0.18],
        [0, 0.49, -0.34, 0.17, 0.19, 0.18],
        [0, 0.46, -0.48, 0.09, 0.11, 0.12],
      ],
    ),
    loft(
      ['crest', 'crest', 'neck', 'chest'],
      [
        [0, 0.75, 0.43, 0.09, 0.09],
        [0, 0.67, 0.39, 0.108, 0.11, 0.12],
        [0, 0.57, 0.31, 0.13, 0.13, 0.15],
        [0, 0.5, 0.18, 0.14, 0.14],
      ],
    ),
    lump('hipL', [0.125, 0.38, -0.25], [0.092, 0.18, 0.175], [0.5, 0.1, 0.1], { k: 0.05 }),
    loft(
      ['hipL', 'shinL', 'shinL', ['shinL', 'hockL'], 'hockL', 'hockL', ['hockL', 'footL'], 'footL'],
      [
        [0.14, 0.4, -0.2, 0.075, 0.14, 0.12],
        [0.165, 0.27, -0.12, 0.062, 0.085],
        [0.165, 0.21, -0.24, 0.045, 0.06],
        [0.155, 0.135, -0.4, 0.034, 0.042],
        [0.155, 0.075, -0.38, 0.036, 0.04, 0.05],
        [0.155, 0.055, -0.25, 0.038, 0.036, 0.04],
        [0.155, 0.05, -0.12, 0.044, 0.036, 0.04],
        [0.157, 0.042, -0.035, 0.038, 0.03, 0.036],
      ],
      { k: 0.03 },
    ),
    loft(
      ['bladeL', 'armL', ['armL', 'foreL'], 'foreL', ['foreL', 'pawL'], 'pawL', 'toeL'],
      [
        [0.09, 0.5, 0.25, 0.07, 0.11, 0.1],
        [0.112, 0.38, 0.28, 0.06, 0.09, 0.08],
        [0.115, 0.28, 0.225, 0.046, 0.06],
        [0.113, 0.19, 0.265, 0.035, 0.04],
        [0.11, 0.11, 0.31, 0.031, 0.034],
        [0.11, 0.055, 0.34, 0.033, 0.036, 0.035],
        [0.112, 0.038, 0.395, 0.034, 0.028, 0.03],
      ],
      { k: 0.035 },
    ),
    loft('tail1', [[0, 0.53, -0.46, 0.04], [0, 0.57, -0.54, 0.055], [0, 0.63, -0.58, 0.03]], { k: 0.03 }),
    at.loft('head', [
      [0, -0.034, 0.175, 0.034, 0.034, 0.034],
      [0, -0.024, 0.13, 0.052, 0.05, 0.048],
      [0, -0.006, 0.05, 0.072, 0.07, 0.072],
      [0, 0.012, -0.03, 0.082, 0.078, 0.088],
      [0, 0.01, -0.1, 0.066, 0.066, 0.08],
    ]),
    // Full cheeks, a split lip and a brow that shelters the eye.
    at.lump('head', [0.034, -0.042, 0.13], [0.034, 0.03, 0.04], [0, 0.2, 0], { k: 0.02 }),
    at.lump('head', [0.05, -0.03, 0.02], [0.04, 0.052, 0.06], [0, 0, 0], { k: 0.03 }),
    at.loft('head', [[0.05, 0.052, 0.075, 0.018], [0.074, 0.056, 0.03, 0.022], [0.07, 0.05, -0.02, 0.018]], {
      k: 0.02,
    }),
    at.loft('jaw', [[0, -0.07, 0.13, 0.024, 0.016], [0, -0.064, 0.06, 0.036, 0.022],
      [0, -0.05, 0, 0.04, 0.03]], {
      k: 0.02,
    }),
  ];
  const paint = (x, y, z, n) => {
    const [a, b, c] = at.home(x, y, z);
    const grizzle = 0.1 * Math.sin(z * 46 + 5 * Math.sin(x * 23 + y * 9)) * Math.sin(y * 31 + z * 11);
    if (c > -0.09 && b > -0.13 && y > 0.6) {
      // A pale ring round the eye, a white chin and a star on the brow.
      let t = slide(1.7 + 0.4 * grizzle, 0.35, -0.03, -0.062, b);
      t = slide(t, 0.5, 0.052, 0.04, Math.hypot(a - 0.078, b - 0.022, (c - 0.045) * 0.75));
      t = slide(t, 2.5, 0.022, 0.006, a + 0.4 * Math.max(0, 0.05 - b));
      return slide(t, 0, 0.022, 0.013, Math.hypot(a, (b - 0.062) * 0.5, (c - 0.05) * 0.5));
    }
    if (z < -0.47 && y > 0.5) return n.y > 0.1 && z > -0.62 && x < 0.028 ? 3 : 0;
    // Dark along the spine, warm on flank and shoulder, white below.
    let t = slide(1.5, 2.2, 0.3, 0.95, n.y) + grizzle;
    t = slide(t, 1.35, 0.2, 0.05, Math.hypot(y - 0.4, z + 0.24));
    t = slide(t, 0, -0.35, -0.75, n.y - 0.6 * Math.max(0, y - 0.45));
    t = slide(t, 1.0, 0.22, 0.12, y);
    return slide(t, 0.45, 0.075, 0.035, y);
  };
  s.hide(flesh, paint, {
    step: 0.058,
    closer: [
      [[0, 0.62, 0.32], [0.16, 0.98, 0.74], 0.03],
      [[0.05, -0.02, -0.5], [0.24, 0.24, 0.5], 0.034],
    ],
    legs: 0.2,
    grain: 0.9,
    soft: 0.035,
  });
  eye(s, at([0.08, 0.02, 0.045]), at.way([1, 0.12, 0.35]), 0.066, tints.eye, {
    calm: true,
    slant: 0,
    hood: 0.16,
    deep: 0,
    tall: 0.92,
    spot: 0.6,
    shutter: null,
  });
  // Ears as long as the head, with black tips.
  const [root, up, face] = [at([0.04, 0.07, -0.05]), at.way([0.22, 1, -0.3]), at.way([0.6, 0, 1])];
  ear(s, root, up, face, 0.42, 0.13, { tone: 1.7, tip: 2.3, inner: 0.5, round: 2.2, cup: 0.5 });
  const v = up.map((n) => n / Math.hypot(...up));
  const tip = root.map((n, i) => n + v[i] * 0.285);
  ear(s, tip, up, face, 0.145, 0.088, { tone: 2.9, tip: 3, inner: 2.8, round: 1.7, cup: 0.42 });
  s.tube(
    [
      [0, -0.006, 0.185, 0.034, 0.02],
      [0, -0.016, 0.204, 0.03, 0.022],
      [0, -0.034, 0.206, 0],
    ].map((p) => at(p)),
    tints.nose,
    { sides: 6, layer: pelt.plain, bone: 'head' },
  );
  // Loose fur at the breast, the haunch and under the black-topped scut.
  s.fringe([[0, 0.56, 0.45], [0.07, 0.5, 0.4], [0.1, 0.42, 0.33]], [0, -1, 0.1], 0.12, {
    teeth: 6, seed: 3, rise: 0.2, tone: 0.7, tip: 0,
  });
  s.fringe([[0.17, 0.5, -0.34], [0.19, 0.4, -0.38], [0.17, 0.3, -0.34]], [0, -0.6, -1], 0.09, {
    teeth: 5, seed: 5, rise: 0.12, tip: 1.2,
  });
  for (const [seed, h] of [[7, 0.55], [8, 0.6]]) // prettier-ignore
    s.fringe([[0, h - 0.06, -0.5], [0.04, h - 0.02, -0.54], [0.03, h + 0.04, -0.58]], [0.25, 0.7, -1], 0.1, {
      teeth: 5, seed, rise: 0.5, tone: 0, tip: 0, bone: 'tail1',
    });
  return s;
}

const bound = (rig, group) => {
  const user = group.userData;
  let up = 0;
  return roam(rig, group, {
    plant: true,
    // A slow hare rocks: both forefeet, then both hind feet past them.
    walk: {
      beats: [0.44, 0.54, 0, 0.03], duty: 0.56, reach: 0.2, lift: 0.08, fold: 0.7, stride: 0.62,
        heel: 0.12, hind: 0.3,
      bob: 0.03, roll: 0.01, sway: 0.01, nod: 0.06,
    },
    run: {
      beats: [0.5, 0.6, 0.98, 0.03], duty: 0.26, reach: 0.37, lift: 0.13, fold: 0.9, rate: 2.9, heel: 0.5,
      hind: 0.35, bob: 0.2, low: -0.14, pitch: 0.26, flex: 0.7, surge: 0.08, neck: 0.1, head: -0.05, gape: 0,
    },
    attack: { kind: 'swipe', time: 0.6, lunge: 0.12, rise: 0.1 },
    stand: [0.02, -0.02, 0.02, -0.02],
    breath: 3.4,
    look: 0.55,
    roar: 0.1,
    lie: [0.13, 0.14],
    bed: { sunk: 1.1 },
    tail: { rest: 0.1, run: 0.5, straight: 0, wide: 0.05, speed: 2, lash: 0.3, sail: 0.1 },
    hang: [0.15, -1.0, 0.9, 0.5],
    poise({ t, go, run, ease }) {
      // Sitting up: the back rises over the heels and the forepaws hang.
      up = lerp(up, user.alert && go < 0.4 ? 1 : 0, ease(7));
      const eat = (1 - up) * (1 - go) * (user.graze ?? smoothstep(Math.sin(t * 0.43), -0.3, 0.1));
      return {
        dy: 0.1 * up - 0.05 * (1 - go) * (1 - up),
        dz: -0.13 * up,
        pitch: -0.95 * up - 0.12 * (1 - go) * (1 - up) * (1 - eat),
        flex: 0.25 * up,
        neck: 0.75 * eat - 0.15 * up + 0.12 * go * run,
        crest: 0.3 * eat + 0.45 * up,
        head: 0.1 * eat + 0.06 * eat * Math.sin(t * 24) + 0.25 * up,
        look: up * 1.4 * Math.sign(Math.sin(t * 0.9)) * smoothstep(Math.abs(Math.sin(t * 0.9)), 0.1, 0.5),
        ears: -0.62 * go * run - 0.55 * eat - 0.2 * go * (1 - run) + 0.12 * up,
        paws: up,
      };
    },
  });
};
const hare = (scale, dyes) => species(body, bound, { scale, dyes });
export const hares = {
  'Meadow hare': hare(0.8, tints.meadow),
  'Snow hare': hare(0.8, tints.snow),
  'Dusk hare': hare(0.8, tints.dusk),
};
