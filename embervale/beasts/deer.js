// Dapple deer: light, long-legged and spotted. The stag carries two broad palms of antler with a comb of
// points, and is always the first to lift his head.
import { MathUtils } from '../lib/three.module.min.js';
import { species } from '../sculpt.js';
import { pelt } from '../pelt.js';
import { Beast, frame, loft, lump, slide } from '../anatomy.js';
import { ear, eye, hoof } from '../features.js';
import { roam } from '../stride.js';
import { hides } from '../tables/hides.js';

const { deer: tints } = hides;

const { lerp, smoothstep } = MathUtils;
const smooth = (a, b, n) => slide(0, 1, a, b, n);

function body(stag) {
  const at = frame([0, stag ? 1.55 : 1.52, 0.7], 0.42, 1);
  const deep = stag ? 1.12 : 1,
    thick = stag ? 1.45 : 1;
  const s = new Beast([
    ['root', null, 0, 0.99, -0.4],
    ['loin', 'root', 0, 1.02, -0.08],
    ['chest', 'loin', 0, 1.0, 0.22],
    ['neck', 'chest', 0, 1.1, 0.4],
    ['crest', 'neck', 0, 1.34, 0.55],
    ['head', 'crest', ...at([0, 0.0, -0.05])],
    ['jaw', 'head', ...at([0, -0.05, 0.03])],
    ['earL', 'head', ...at([0.066, 0.05, -0.055])],
    ['tail1', 'root', 0, 1.08, -0.62],
    ['tail2', 'tail1', 0, 1.0, -0.71],
    ['bladeL', 'chest', 0.1, 1.1, 0.26],
    ['armL', 'bladeL', 0.14, 0.87, 0.4],
    ['foreL', 'armL', 0.15, 0.68, 0.25],
    ['pawL', 'foreL', 0.14, 0.38, 0.31],
    ['toeL', 'pawL', 0.14, 0.11, 0.295],
    ['hipL', 'root', 0.12, 0.96, -0.42],
    ['shinL', 'hipL', 0.155, 0.7, -0.25],
    ['hockL', 'shinL', 0.145, 0.47, -0.6],
    ['footL', 'hockL', 0.145, 0.11, -0.5],
  ]);
  const flesh = [
    loft(
      ['chest', 'chest', 'chest', 'chest', 'loin', 'loin', 'root', 'root'],
      [
        [0, 0.93, 0.5, 0.09 * deep, 0.13, 0.13],
        [0, 0.93, 0.38, 0.16 * deep, 0.2, 0.22],
        [0, 0.93, 0.2, 0.188 * deep, 0.22, 0.245],
        [0, 0.95, 0.0, 0.188 * deep, 0.2, 0.215],
        [0, 0.97, -0.2, 0.17 * deep, 0.17, 0.165],
        [0, 0.975, -0.4, 0.16, 0.16, 0.16],
        [0, 0.96, -0.55, 0.13, 0.14, 0.17],
        [0, 0.97, -0.64, 0.07, 0.08, 0.11],
      ],
    ),
    loft(
      ['crest', 'crest', 'neck', 'neck', 'chest'],
      [
        [0, 1.54, 0.67, 0.068, 0.075, 0.08],
        [0, 1.43, 0.61, 0.074 * thick, 0.08, 0.1 * thick],
        [0, 1.29, 0.54, 0.088 * thick, 0.09, 0.125 * thick],
        [0, 1.13, 0.44, 0.115 * deep, 0.12, 0.175],
        [0, 1.02, 0.26, 0.13 * deep, 0.15, 0.17],
      ],
      { k: 0.07 },
    ),
    loft(
      ['bladeL', 'bladeL', 'armL', ['armL', 'foreL'], 'foreL', ['foreL', 'pawL'], 'pawL', 'pawL',
        ['pawL', 'toeL'], 'toeL'],
      [
        [0.105, 1.02, 0.3, 0.07, 0.13, 0.12],
        [0.13, 0.88, 0.34, 0.085, 0.13, 0.115],
        [0.148, 0.76, 0.3, 0.07, 0.1, 0.085],
        [0.15, 0.66, 0.265, 0.054, 0.068, 0.064],
        [0.146, 0.52, 0.285, 0.036, 0.042],
        [0.142, 0.39, 0.312, 0.038, 0.036, 0.042],
        [0.14, 0.31, 0.306, 0.0255, 0.031, 0.027],
        [0.14, 0.2, 0.298, 0.025, 0.031, 0.025],
        [0.14, 0.115, 0.3, 0.033, 0.036, 0.032],
        [0.14, 0.07, 0.315, 0.029, 0.029],
      ],
      { k: 0.05 },
    ),
    loft(
      ['hipL', 'hipL', ['hipL', 'shinL'], 'shinL', 'shinL', ['shinL', 'hockL'], 'hockL', 'hockL',
        ['hockL', 'footL'], 'footL'],
      [
        [0.09, 0.98, -0.4, 0.09, 0.16, 0.17],
        [0.125, 0.85, -0.37, 0.095, 0.17, 0.17],
        [0.15, 0.71, -0.32, 0.075, 0.12, 0.11],
        [0.15, 0.61, -0.42, 0.05, 0.075, 0.065],
        [0.146, 0.53, -0.53, 0.035, 0.044],
        [0.145, 0.465, -0.59, 0.034, 0.036, 0.046],
        [0.145, 0.38, -0.575, 0.027, 0.034, 0.03],
        [0.145, 0.22, -0.525, 0.026, 0.034, 0.026],
        [0.145, 0.115, -0.5, 0.033, 0.037, 0.032],
        [0.145, 0.07, -0.485, 0.029, 0.029],
      ],
      { k: 0.05 },
    ),
    lump('chest', [0.055, 0.88, 0.47], [0.07, 0.12, 0.075], [0.2, 0.3, 0], { k: 0.05 }),
    loft(['tail1', 'tail1', 'tail2'], [[0, 1.05, -0.62, 0.035], [0, 1.02, -0.7, 0.042],
      [0, 0.88, -0.74, 0.02]], { k: 0.03 }),
    at.loft('head', [
      [0, -0.034, 0.262, 0.03, 0.029, 0.028],
      [0, -0.026, 0.215, 0.041, 0.039, 0.038],
      [0, -0.013, 0.14, 0.043, 0.045, 0.044],
      [0, 0.002, 0.06, 0.06, 0.058, 0.06],
      [0, 0.013, -0.01, 0.074, 0.068, 0.072],
      [0, 0.005, -0.075, 0.062, 0.058, 0.07],
    ]),
    at.lump('head', [0.036, -0.04, 0.02], [0.036, 0.052, 0.062], [0.1, 0, 0], { k: 0.03 }),
    at.loft('head', [[0.046, 0.043, 0.078, 0.017], [0.064, 0.05, 0.036, 0.021],
      [0.06, 0.043, -0.006, 0.017]], { k: 0.02 }),
    at.lump('head', [0.062, 0.02, 0.054], [0.014, 0.013, 0.021], [0, 0.45, 0], { k: 0.012, carve: true }),
    at.loft('jaw', [[0, -0.064, 0.225, 0.02, 0.014], [0, -0.068, 0.12, 0.027, 0.02],
      [0, -0.06, 0.03, 0.036, 0.03]], { k: 0.02 }),
  ];
  const paint = (x, y, z, n) => {
    const [a, b, c] = at.home(x, y, z);
    // Fawn back, white belly and stockings, a dark line along the spine that runs down the tail.
    let t = slide(1.5, 2.05, 0.4, 0.98, n.y);
    t = slide(t, 0.15, -0.3, -0.72, n.y - 1.4 * Math.max(0, y - 0.86));
    t = slide(t, 0.75, 0.62, 0.42, y);
    if (y < 0.72) t = slide(t, 0.1, 0.02, -0.4, n.x);
    t = slide(t, 1.8, 0.2, 0.1, y);
    const spine = smooth(0.034, 0.018, x) * smooth(0.55, 0.85, n.y) * smooth(0.36, 0.28, z);
    t = lerp(t, 2.95, spine);
    // The mirror: a white patch with a dark hem around the tail.
    const back = Math.hypot(x * 1.1, (y - 0.95) * 0.72);
    if (z < -0.52 && y > 0.7) {
      const rear = smooth(0.1, -0.35, n.z);
      t = lerp(t, slide(slide(t, 2.9, 0.135, 0.118, back), 0, 0.108, 0.094, back), rear);
    }
    if (z < -0.655 && y > 0.8) return x < 0.036 && n.y > -0.2 && n.z > -0.9 ? 3 : 0;
    // A pale throat, and on the stag a darker, greyer neck.
    if (z > 0.3 && y > 1.02) t = slide(t, stag ? 2.3 : 1.8, 1.02, 1.3, y);
    const throat = smooth(0.25, 0.8, n.z) * smooth(0.06, 0.02, x - 0.02) * smooth(1.05, 1.25, y);
    t = lerp(t, 0.3, throat * (c < -0.02 || b < -0.09 ? 1 : 0));
    if (c > -0.09 && b > -0.13 - 0.3 * Math.max(0, 0.14 - c) && y > 1.3) {
      let f = slide(1.75, 0.35, -0.015, -0.045, b + 0.05 * smooth(0.16, 0.06, c));
      f = slide(f, 2.5, 0.032, 0.008, a + 0.4 * Math.max(0, 0.03 - b));
      f = slide(f, 0.35, 0.036, 0.029, Math.hypot(a - 0.066, b - 0.022, (c - 0.054) * 0.75));
      f = slide(f, 0.1, 0.19, 0.208, c);
      return slide(f, 2.9, 0.225, 0.238, c + 0.5 * b);
    }
    const coat = smooth(0.86, 0.92, y) * smooth(-0.1, 0.12, n.x + n.y) * smooth(0.36, 0.26,
      z) * smooth(-0.6, -0.52, z);
    return [t, 1, null, [0, -1.5 * coat * (1 - spine), z * 2.7, y * 3.1 + 0.1]];
  };
  s.hide(flesh, paint, {
    step: 0.06,
    closer: [
      [[0, 1.3, 0.6], [0.17, 1.76, 1.06], 0.026],
      [[0.06, 0.02, 0.16], [0.24, 0.62, 0.42], 0.03],
      [[0.06, 0.02, -0.72], [0.24, 0.62, -0.32], 0.032],
    ],
    layer: pelt.groomed,
    legs: 0.5,
    grain: 0.9,
    soft: 0.045,
  });
  s.tube(
    [
      [0, -0.026, 0.262, 0.034, 0.02, 0.8],
      [0, -0.018, 0.282, 0.058, 0.042, 1.4],
      [0, -0.034, 0.297, 0.044, 0.034, 1],
      [0, -0.045, 0.288, 0.012, 0.012, 0.5],
    ].map((p) => at(p)),
    tints.nose,
    { sides: 8, smooth: 1, bone: 'head', layer: pelt.plain },
  );
  eye(s, at([0.064, 0.022, 0.058]), at.way([0.94, 0.12, 0.34]), 0.056, tints.eye, {
    calm: true, slant: 0.15, hood: 0.3, spot: 0.62, tall: 0.84, deep: 0.35, shutter: null,
  });
  ear(s, at([0.062, 0.05, -0.05]), at.way([1, 0.62, -0.5]), at.way([0.35, -0.1, 1]), 0.21, 0.115, {
    tone: 1.9, tip: 2.8, inner: 0.3, round: 1.9, cup: 0.55,
  });
  for (const [bone, x, z] of [['toeL', 0.14, 0.31], ['footL', 0.145, -0.485]]) // prettier-ignore
    hoof(s, bone, [x, z], 0.044, tints.hoof, { cloven: true, long: 1.25 });
  if (stag) {
    antlers(s, at);
    // A mane at the throat, in two falls.
    for (const [y, z, long, seed] of [[1.4, 0.7, 0.17, 3], [1.22, 0.64, 0.19, 5]]) // prettier-ignore
      s.fringe([[0, y, z], [0.07, y - 0.05, z - 0.03], [0.11, y - 0.12, z - 0.12]], [0, -1, 0.02], long, {
        teeth: 7, seed, rise: 0.14, tone: 1.4, tip: 0.6,
      });
  }
  s.fringe([[0.03, 1.0, -0.71], [0.02, 0.92, -0.74], [0, 0.86, -0.745]], [0, -1, -0.45], 0.11, {
    teeth: 5, seed: 11, tone: 0.3, tip: 0, bone: 'tail2',
  });
  return s;
}
// A round beam, a brow point, and then the beam opens into a palm with points along its hind edge.
function antlers(s, at) {
  const horn = { layer: pelt.plain, bone: 'head', pair: true },
    bark = tints.antler;
  s.tube(
    [
      [0.036, 0.055, -0.03, 0.06, 0.06],
      [0.07, 0.13, -0.09, 0.046, 0.046],
      [0.135, 0.23, -0.16, 0.044, 0.042],
      [0.205, 0.34, -0.18, 0.074, 0.038],
      [0.25, 0.46, -0.15, 0.135, 0.032],
      [0.275, 0.58, -0.09, 0.165, 0.026],
      [0.28, 0.69, -0.02, 0.12, 0.02],
      [0.27, 0.77, 0.04, 0, 0],
    ].map((p) => at(p)),
    bark,
    { sides: 8, smooth: 3, tile: [1, 2], axis: at.way([0.15, 0.35, -1]), ...horn },
  );
  for (const [from, mid, to, w] of [
    [[0.05, 0.09, -0.05], [0.075, 0.13, 0.05], [0.09, 0.22, 0.12], 0.04],
    [[0.17, 0.29, -0.17], [0.2, 0.33, -0.07], [0.2, 0.43, 0.0], 0.038],
    [[0.24, 0.42, -0.2], [0.27, 0.45, -0.29], [0.31, 0.54, -0.35], 0.042],
    [[0.265, 0.52, -0.19], [0.3, 0.57, -0.27], [0.34, 0.67, -0.31], 0.042],
    [[0.28, 0.61, -0.14], [0.31, 0.68, -0.2], [0.34, 0.79, -0.22], 0.042],
    [[0.28, 0.69, -0.06], [0.3, 0.77, -0.09], [0.31, 0.87, -0.08], 0.038],
  ])
    s.tube([[...from, w], [...mid, w * 0.74], [...to, 0]].map((p) => at(p)), bark.slice(1), {
      sides: 6, smooth: 2, ...horn,
    });
}

const bound = (rig, group) => {
  const user = group.userData;
  let low = 0,
    up = 0;
  return roam(rig, group, {
    plant: true,
    walk: { duty: 0.62, reach: 0.36, lift: 0.16, stride: 0.98, fold: 0.85, nod: 0.05, roll: 0.02,
      bob: 0.012, sway: 0.03 },
    run: {
      reach: 0.52, duty: 0.3, lift: 0.3, rate: 2, bob: 0.2, low: -0.1, pitch: 0.2, flex: 0.42, neck: 0.04,
        head: 0,
      gape: 0, fold: 1.15,
    },
    attack: { kind: 'gore', time: 0.8, lunge: 0.3, rise: 0.14, dip: 0.55, toss: 0.5 },
    look: 0.3,
    roar: 0.3,
    lie: [0.17, 0.2],
    bed: {},
    tail: { rest: 0, run: 1.5, wide: 0.12, speed: 2.6, lash: 0.2, straight: 0.35 },
    poise({ t, go, still, ease }) {
      // Heads down in the grass, or up and quite still with both ears towards whoever comes. They begin with
      // the head up, because that is how they sit for their portrait.
      up = lerp(up, user.alert ? 1 : 0, ease(4.5));
      low = lerp(low, (user.graze ?? smoothstep(Math.sin(t * 0.33 - 1.2), -0.35, 0.05)) * (1 - up), ease(1.9));
      const eat = low * (1 - 0.86 * go);
      return {
        dy: -0.07 * eat + 0.012 * up,
        pitch: 0.17 * eat - 0.05 * up * still,
        neck: 1.24 * eat - 0.12 * up,
        crest: 0.6 * eat - 0.05 * up,
        head: -0.34 * eat + 0.05 * eat * Math.sin(t * 7) + 0.1 * up,
        look: (user.look ?? 0) * up,
        ears: 0.3 * up - 0.12 * eat,
      };
    },
  });
};
export const deer = {
  'Dapple doe': species(() => body(false), bound, { scale: 1, dyes: tints.doe }),
  'Dapple stag': species(() => body(true), bound, { scale: 1.12, dyes: tints.stag }),
};
