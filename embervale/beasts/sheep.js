// Woolback sheep. Nobody has ever shorn one to the skin: the fleece on their backs is so old that moss and
// meadow flowers grow in it. Dark faces, thin dark legs, and a ram with curled horns and a bell.
import { Euler, MathUtils, Quaternion, Vector3 } from '../lib/three.module.min.js';
import { species } from '../sculpt.js';
import { pelt } from '../pelt.js';
import { Beast, frame, loft, lump, slide } from '../anatomy.js';
import { ear, eye, hoof } from '../features.js';
import { roam } from '../stride.js';
import { hides } from '../tables/hides.js';

const { sheep: tints } = hides;

const { lerp, smoothstep } = MathUtils;
const petal = Array.from({ length: 10 }, (_, i) => {
  const a = (i / 10) * Math.PI * 2,
    r = i % 2 ? 0.52 : 1;
  return [Math.sin(a) * r, Math.cos(a) * r];
});
// Cushions of wool, wound round a barrel: [x, y, z, radius].
const middle = [0, 0.67, -0.1],
  barrel = [0.215, 0.215, 0.36];
const cushions = [];
for (let i = 0; i < 74; i++) {
  const y = 1 - (2 * (i + 0.5)) / 74,
    r = Math.sqrt(1 - y * y),
    a = i * 2.399963;
  const p = [Math.cos(a) * r, y, Math.sin(a) * r];
  if (p[0] < -0.12 || y < -0.78) continue;
  cushions.push([
    Math.max(0, p[0]) * barrel[0], middle[1] + y * barrel[1] * (y > 0 ? 1.12 : 0.9),
      middle[2] + p[2] * barrel[2],
    0.092 + 0.022 * Math.sin(i * 5.1) + 0.012 * Math.max(0, y),
  ]);
}

function body(ram) {
  const at = frame([0, 0.88, 0.52], 0.5, ram ? 1.14 : 1.05);
  const s = new Beast([
    ['root', null, 0, 0.66, -0.34],
    ['loin', 'root', 0, 0.68, -0.1],
    ['chest', 'loin', 0, 0.66, 0.16],
    ['neck', 'chest', 0, 0.72, 0.28],
    ['crest', 'neck', 0, 0.82, 0.4],
    ['head', 'crest', ...at([0, 0, -0.05])],
    ['jaw', 'head', ...at([0, -0.05, 0.03])],
    ['earL', 'head', ...at([0.07, 0.035, -0.045])],
    ['tail1', 'root', 0, 0.7, -0.52],
    ['bladeL', 'chest', 0.1, 0.72, 0.18],
    ['armL', 'bladeL', 0.13, 0.54, 0.26],
    ['foreL', 'armL', 0.135, 0.42, 0.15],
    ['pawL', 'foreL', 0.13, 0.23, 0.19],
    ['toeL', 'pawL', 0.13, 0.075, 0.18],
    ['hipL', 'root', 0.11, 0.6, -0.33],
    ['shinL', 'hipL', 0.135, 0.44, -0.24],
    ['hockL', 'shinL', 0.13, 0.28, -0.44],
    ['footL', 'hockL', 0.13, 0.075, -0.38],
  ]);
  const wool = [
    loft(
      ['chest', 'chest', 'loin', 'root', 'root'],
      [
        [0, 0.66, 0.24, 0.19, 0.19, 0.18],
        [0, 0.67, 0.06, 0.25, 0.25, 0.22],
        [0, 0.68, -0.14, 0.26, 0.27, 0.22],
        [0, 0.68, -0.32, 0.24, 0.25, 0.22],
        [0, 0.66, -0.46, 0.15, 0.16, 0.16],
      ],
      { k: 0.04 },
    ),
    // The collar: a ring of wool where the neck comes out.
    ...[[0, 0.87, 0.27, 0.1], [0.1, 0.82, 0.31, 0.095], [0.12, 0.73, 0.35, 0.1],
      [0.05, 0.63, 0.36, 0.105]].map(
      ([x, y, z, r]) => lump(['chest', 'neck'][Number(y > 0.8)], [x, y, z], [r, r, r], [0, 0, 0],
        { k: 0.03 }),
    ),
    ...cushions.map(([x, y, z, r]) =>
      lump(z > 0.08 ? 'chest' : z > -0.22 ? 'loin' : 'root', [x, y, z], [r, r * 0.92, r], [0, 0, 0],
        { k: 0.026 }),
    ),
    // Breeches of wool on the thighs.
    lump('hipL', [0.15, 0.52, -0.31], [0.085, 0.13, 0.12], [0, 0, 0], { k: 0.035 }),
    lump('hipL', [0.145, 0.42, -0.3], [0.062, 0.075, 0.08], [0, 0, 0], { k: 0.025 }),
    lump('armL', [0.14, 0.5, 0.2], [0.075, 0.1, 0.09], [0, 0, 0], { k: 0.035 }),
    // A cap on the brow and a round tail.
    at.lump('head', [0, 0.075, -0.04], [0.055, 0.045, 0.055], [0, 0, 0], { k: 0.02 }),
    at.lump('head', [0.05, 0.062, -0.06], [0.045, 0.042, 0.05], [0, 0, 0], { k: 0.02 }),
    at.lump('head', [0.02, 0.066, 0.01], [0.034, 0.028, 0.034], [0, 0, 0], { k: 0.02 }),
    lump('tail1', [0, 0.66, -0.55], [0.055, 0.075, 0.055], [0.3, 0, 0], { k: 0.025 }),
    lump('tail1', [0, 0.58, -0.565], [0.04, 0.05, 0.04], [0.3, 0, 0], { k: 0.02 }),
  ];
  const skin = [
    loft(['crest', 'neck', 'chest'], [
      [0, 0.89, 0.47, 0.066, 0.07, 0.08],
      [0, 0.81, 0.39, 0.09, 0.09, 0.11],
      [0, 0.72, 0.24, 0.12, 0.13, 0.14],
    ]),
    at.loft('head', [
      [0, -0.044, 0.214, 0.036, 0.034, 0.032],
      [0, -0.032, 0.165, 0.047, 0.046, 0.043],
      [0, -0.008, 0.09, 0.05, 0.054, 0.052],
      [0, 0.012, 0.02, 0.065, 0.06, 0.064],
      [0, 0.012, -0.05, 0.066, 0.06, 0.07],
    ]),
    at.lump('head', [0.034, -0.04, 0.02], [0.038, 0.052, 0.06], [0.1, 0, 0], { k: 0.03 }),
    at.loft('head', [[0.046, 0.034, 0.075, 0.017], [0.065, 0.043, 0.04, 0.02], [0.062, 0.036, 0, 0.016]],
      { k: 0.02 }),
    at.loft('jaw', [[0, -0.075, 0.175, 0.025, 0.016], [0, -0.075, 0.09, 0.032, 0.022],
      [0, -0.06, 0.02, 0.038, 0.03]], { k: 0.02 }),
    loft(['armL', 'foreL', ['foreL', 'pawL'], 'pawL', ['pawL', 'toeL'], 'toeL'], [
      [0.135, 0.46, 0.18, 0.04, 0.055],
      [0.135, 0.33, 0.17, 0.024, 0.03],
      [0.131, 0.235, 0.19, 0.025, 0.028],
      [0.13, 0.15, 0.186, 0.017, 0.021],
      [0.13, 0.08, 0.185, 0.023, 0.026],
      [0.13, 0.05, 0.195, 0.022, 0.022],
    ], { k: 0.03 }),
    loft(['hipL', 'shinL', ['shinL', 'hockL'], 'hockL', ['hockL', 'footL'], 'footL'], [
      [0.135, 0.44, -0.29, 0.05, 0.075],
      [0.133, 0.35, -0.37, 0.027, 0.036],
      [0.13, 0.275, -0.435, 0.024, 0.032],
      [0.13, 0.18, -0.412, 0.018, 0.022],
      [0.13, 0.08, -0.38, 0.023, 0.026],
      [0.13, 0.05, -0.37, 0.022, 0.022],
    ], { k: 0.03 }),
  ];
  const felt = (x, y, z) => wool.reduce((d, v) => Math.min(d, v.at(x, y, z)), 9);
  const paint = (x, y, z, n) => {
    const [a, b, c] = at.home(x, y, z);
    if (c > -0.09 && y > 0.62 && b > -0.2) {
      if (b > 0.04 && felt(x, y, z) < 0.012) return [0.25, 1.05];
      // A soot-black face with a pale nose.
      const t = slide(2.75, 3, 0.05, 0.1, b);
      return slide(t, 1.5, 0.16, 0.2, c - 0.2 * Math.max(0, b));
    }
    if (felt(x, y, z) > 0.014) return y > 0.4 ? 2.4 : 2.95;
    // Cream above, straw below, and deep green shade where moss sits in the parting of the back.
    const old = smoothstep(n.y, 0.35, 0.95) * smoothstep(y, 0.86,
      0.93) * smoothstep(Math.sin(z * 19) * Math.cos(x * 23 + 1), -0.1, 0.5);
    const t = slide(0.2, 1.2, 0.72, 0.45, y + 0.05 * n.y);
    return old > 0.02 ? [t, 1, tints.old[Math.round(old * 2)]] : t;
  };
  s.hide([...wool, ...skin], paint, {
    step: 0.05,
    closer: [
      [[0, at([0, -0.14, 0])[1] - 0.1, 0.47], [0.17, 1.06, 0.84], 0.026],
      [[0.05, 0, 0.1], [0.21, 0.36, 0.28], 0.026],
      [[0.05, 0, -0.52], [0.21, 0.34, -0.29], 0.026],
    ],
    layer: pelt.coat,
    legs: 0.1,
    grain: 1.5,
    soft: 0.045,
  });
  eye(s, at([0.066, 0.016, 0.052]), at.way([0.95, 0.1, 0.3]), 0.05, tints.eye, {
    calm: true, slant: 0.1, hood: 0.3, spot: 0.46, tall: 0.75, deep: 0.2, shutter: null,
  });
  ear(s, at([0.066, 0.03, -0.035]), at.way([1, -0.18, -0.25]), at.way([0.1, -0.5, 1]), 0.16, 0.085, {
    tone: 2.8, tip: 3, inner: 1.6, round: 2, cup: 0.5,
  });
  s.tube([[0, -0.024, 0.218, 0.03, 0.016], [0, -0.034, 0.238, 0.04, 0.026],
    [0, -0.052, 0.234, 0.012, 0.01]].map((p) => at(p)), tints.nose, {
    sides: 7, bone: 'head', layer: pelt.plain,
  });
  for (const [bone, z] of [['toeL', 0.19], ['footL', -0.372]]) // prettier-ignore
    hoof(s, bone, [0.13, z], 0.034, tints.hoof, { cloven: true, long: 1.25 });
  meadow(s);
  if (ram) finery(s, at);
  return s;
}
// What grows on the back: a few flowers with their leaves, each square to the wool it stands in.
function meadow(s) {
  const turn = new Quaternion(),
    ahead = new Vector3(0, 0, 1);
  for (const [side, z, size, tint, heart] of [
    [0.11, 0.06, 0.056, ...tints.aster], [-0.13, -0.06, 0.066, ...tints.mallow],
    [0.17, -0.17, 0.058, ...tints.bellflower], [-0.05, -0.27, 0.062, ...tints.buttercup],
    [0.07, -0.33, 0.05, ...tints.daisy], [-0.18, 0.1, 0.05, ...tints.buttercup],
  ]) {
    const { p, n } = s.on([Math.abs(side), 1.05, z]),
      flip = Math.sign(side);
    p.x *= flip;
    n.x *= flip;
    const { x, y, z: w } = new Euler().setFromQuaternion(turn.setFromUnitVectors(ahead, n), 'YXZ'),
      out = (h) => p.clone().addScaledVector(n, h).toArray(),
      stand = { outline: petal, layer: pelt.plain, bone: z > 0.02 ? 'chest' : z > -0.22 ? 'loin' : 'root' };
    s.plate(out(0.02), [size, size], [x, y, w], tint, { ...stand, rise: 0.3 });
    s.plate(out(0.03), [size * 0.34, size * 0.34], [x, y, w], heart, { ...stand, rise: 0.8 });
    for (const a of [0.6, 2.7, 4.6])
      s.quill(p, [Math.sin(a + z * 9), 0.3, Math.cos(a + z * 9)], size * 2, size * 0.9,
        tints.leaf, {
        coat: false, steps: 2, bow: 0.12, droop: 0.2, bone: stand.bone, layer: pelt.plain, up: n.toArray(),
      });
  }
}
// Horns wound once around the ear, a red strap and a bell.
function finery(s, at) {
  const horn = [];
  for (let i = 0; i <= 15; i++) {
    const t = i / 15,
      a = 0.1 + t * 6.3,
      r = 0.092 - 0.03 * t,
      w = 0.088 * (1 - t) ** 0.7;
    horn.push(at([0.05 + 0.105 * t ** 1.3, 0.005 + r * Math.cos(a), -0.045 - r * Math.sin(a), w, w * 0.9,
      i % 2 ? 0.66 : 1.12]));
  }
  s.tube(horn, tints.horn, { sides: 8, bone: 'head', pair: true, layer: pelt.plain });
  const ring = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return [Math.sin(a) * 0.118, 0.775 + Math.cos(a) * 0.112, 0.435 - Math.cos(a) * 0.07, 0.03, 0.03];
  });
  s.tube(ring, tints.strap, { sides: 6, bone: 'crest', layer: pelt.leather });
  s.tube(
    [[0, 0.655, 0.53, 0.02], [0, 0.645, 0.535, 0.05], [0, 0.615, 0.54, 0.07], [0, 0.585, 0.545, 0.094],
      [0, 0.578, 0.546, 0.1], [0, 0.58, 0.546, 0]],
    tints.bell, { sides: 10, bone: 'crest', layer: pelt.gilt },
  );
}

const trot = (rig, group) => {
  const user = group.userData;
  let low = 0,
    up = 0;
  return roam(rig, group, {
    plant: true,
    walk: { duty: 0.64, reach: 0.22, lift: 0.08, stride: 0.6, fold: 0.7, nod: 0.05, roll: 0.05, bob: 0.014,
      sway: 0.03 },
    run: {
      reach: 0.3, duty: 0.34, lift: 0.14, rate: 2.5, bob: 0.13, low: -0.05, pitch: 0.17, flex: 0.2,
        neck: 0.08, head: -0.05,
      gape: 0.05, fold: 0.9,
    },
    attack: { kind: 'gore', time: 0.8, lunge: 0.3, rise: 0.05, dip: 0.4, toss: 0.4 },
    stand: [0.02, -0.02, -0.02, 0.03],
    breath: 2.4,
    look: 0.25,
    roar: 0.2,
    lie: [0.24, 0.24],
    bed: { sunk: 1.7 },
    tail: { rest: 0.05, run: 0.3, wide: 0.3, speed: 5, lash: 0.2 },
    poise({ t, go, ease }) {
      up = lerp(up, user.alert ? 1 : 0, ease(5));
      low = lerp(low, (user.graze ?? smoothstep(Math.sin(t * 0.37), -0.6, -0.2)) * (1 - up), ease(2.2));
      const eat = low * (1 - 0.75 * go);
      return {
        dy: -0.02 * eat,
        pitch: 0.06 * eat,
        neck: 0.75 * eat - 0.12 * up,
        crest: 0.55 * eat,
        head: -0.2 * eat + 0.07 * eat * Math.sin(t * 9) + 0.08 * up,
        look: (user.look ?? 0) * up,
        ears: 0.15 * up,
      };
    },
  });
};
const flock = (ram, scale) =>
  species(() => body(ram), trot, { scale, dyes: tints.coat });
export const sheep = { 'Woolback sheep': flock(false, 1), 'Woolback ram': flock(true, 1.12) };
