import * as T from './lib/three.module.min.js';
import { ball, limb } from './sculpt.js';

// THE BODY BENEATH THE CLOTHES
//
// Every race has a man's and a woman's build. A build is a table of joints and a table of girths, and the
// muscles are soft volumes hung between them. Nothing here is drawn directly: tailor.js casts rays from the
// inside until they leave the flesh, so skin, cloth and plate follow one anatomy at different distances.

// Where every joint rests, in metres: [sideways, height, forward]. Soles are at 0 and pairs are mirrored.
// This is the only place that decides it. Muscles, garments, skin weights and motion all follow.
// `cape` is the nape. The other two links are spaced evenly down to the hem.
const build = (joints, crown, girth) => ({ joints, crown, girth });
const builds = [
  [
    build(
      {
        hips: [0, 1.16, 0],
        spine: [0, 1.35, 0],
        chest: [0, 1.53, 0],
        neck: [0, 1.925, -0.015],
        head: [0, 2.07, 0.02],
        clavicle: [0.07, 1.85, 0],
        arm: [0.31, 1.85, -0.01],
        fore: [0.5, 1.52, -0.03],
        hand: [0.565, 1.215, 0.045],
        grip: [0.566, 1.07, 0.08],
        leg: [0.145, 1.16, 0],
        shin: [0.205, 0.665, 0.02],
        foot: [0.24, 0.17, -0.03],
        cape: [0, 1.93, -0.17],
      },
      2.35,
      {
        chest: [0.24, 0.15],
        waist: [0.165, 0.118],
        hip: [0.185, 0.13],
        neck: 0.084,
        delt: 0.11,
        arm: 0.08,
        fore: 0.078,
        wrist: 0.048,
        thigh: 0.115,
        knee: 0.073,
        calf: 0.098,
        ankle: 0.068,
        hand: 1.28,
        foot: [0.116, 0.48],
        head: [1.04, 1],
      },
    ),
    build(
      {
        hips: [0, 1.12, 0],
        spine: [0, 1.32, 0],
        chest: [0, 1.47, 0],
        neck: [0, 1.81, -0.015],
        head: [0, 1.95, 0.02],
        clavicle: [0.055, 1.745, 0],
        arm: [0.225, 1.745, -0.01],
        fore: [0.362, 1.428, -0.03],
        hand: [0.42, 1.14, 0.04],
        grip: [0.42, 1.03, 0.064],
        leg: [0.122, 1.12, 0],
        shin: [0.15, 0.64, 0.015],
        foot: [0.172, 0.155, -0.03],
        cape: [0, 1.81, -0.14],
      },
      2.21,
      {
        chest: [0.18, 0.122],
        waist: [0.12, 0.094],
        hip: [0.18, 0.126],
        neck: 0.056,
        delt: 0.073,
        arm: 0.055,
        fore: 0.056,
        wrist: 0.036,
        thigh: 0.106,
        knee: 0.062,
        calf: 0.075,
        ankle: 0.05,
        hand: 1.04,
        foot: [0.086, 0.38],
        head: [0.95, 0.97],
        bust: 1,
      },
    ),
  ],
  [
    build(
      {
        hips: [0, 1.24, 0],
        spine: [0, 1.45, 0],
        chest: [0, 1.64, 0],
        neck: [0, 2.025, -0.015],
        head: [0, 2.17, 0.02],
        clavicle: [0.07, 1.955, 0],
        arm: [0.285, 1.955, -0.01],
        fore: [0.445, 1.588, -0.03],
        hand: [0.505, 1.265, 0.045],
        grip: [0.506, 1.13, 0.077],
        leg: [0.13, 1.24, 0],
        shin: [0.165, 0.71, 0.015],
        foot: [0.188, 0.17, -0.03],
        cape: [0, 2.03, -0.16],
      },
      2.45,
      {
        chest: [0.222, 0.138],
        waist: [0.143, 0.104],
        hip: [0.165, 0.118],
        neck: 0.07,
        delt: 0.097,
        arm: 0.07,
        fore: 0.071,
        wrist: 0.043,
        thigh: 0.1,
        knee: 0.065,
        calf: 0.084,
        ankle: 0.058,
        hand: 1.24,
        foot: [0.102, 0.455],
        head: [0.96, 1],
      },
    ),
    build(
      {
        hips: [0, 1.235, 0],
        spine: [0, 1.445, 0],
        chest: [0, 1.61, 0],
        neck: [0, 1.955, -0.015],
        head: [0, 2.105, 0.02],
        clavicle: [0.055, 1.885, 0],
        arm: [0.23, 1.885, -0.01],
        fore: [0.4, 1.55, -0.03],
        hand: [0.462, 1.243, 0.04],
        grip: [0.463, 1.115, 0.066],
        leg: [0.122, 1.235, 0],
        shin: [0.15, 0.705, 0.015],
        foot: [0.17, 0.165, -0.03],
        cape: [0, 1.955, -0.14],
      },
      2.37,
      {
        chest: [0.182, 0.12],
        waist: [0.112, 0.088],
        hip: [0.174, 0.12],
        neck: 0.053,
        delt: 0.077,
        arm: 0.059,
        fore: 0.061,
        wrist: 0.04,
        thigh: 0.11,
        knee: 0.066,
        calf: 0.082,
        ankle: 0.054,
        hand: 1.12,
        foot: [0.086, 0.4],
        head: [0.93, 1],
        bust: 0.95,
      },
    ),
  ],
  [
    build(
      {
        hips: [0, 1.06, -0.05],
        spine: [0, 1.25, -0.01],
        chest: [0, 1.45, 0.05],
        neck: [0, 1.86, 0.15],
        head: [0, 1.945, 0.265],
        clavicle: [0.12, 1.88, 0.06],
        arm: [0.435, 1.88, 0.06],
        fore: [0.6, 1.42, 0.01],
        hand: [0.61, 1.02, 0.12],
        grip: [0.6, 0.85, 0.16],
        leg: [0.17, 1.06, -0.05],
        shin: [0.32, 0.6, 0.06],
        foot: [0.385, 0.185, -0.04],
        cape: [0, 1.99, -0.26],
      },
      2.235,
      {
        chest: [0.355, 0.24],
        waist: [0.18, 0.15],
        hip: [0.19, 0.15],
        neck: 0.15,
        delt: 0.175,
        arm: 0.135,
        fore: 0.135,
        wrist: 0.088,
        thigh: 0.155,
        knee: 0.1,
        calf: 0.125,
        ankle: 0.09,
        hand: 1.86,
        foot: [0.134, 0.53],
        head: [1.42, 1.27],
      },
    ),
    build(
      {
        hips: [0, 1.15, 0],
        spine: [0, 1.35, 0],
        chest: [0, 1.51, 0],
        neck: [0, 1.875, 0.005],
        head: [0, 2.01, 0.05],
        clavicle: [0.07, 1.81, 0],
        arm: [0.29, 1.81, -0.01],
        fore: [0.42, 1.455, -0.03],
        hand: [0.48, 1.128, 0.05],
        grip: [0.48, 1.0, 0.08],
        leg: [0.145, 1.15, 0],
        shin: [0.205, 0.65, 0.02],
        foot: [0.24, 0.165, -0.03],
        cape: [0, 1.88, -0.15],
      },
      2.28,
      {
        chest: [0.225, 0.15],
        waist: [0.142, 0.108],
        hip: [0.194, 0.136],
        neck: 0.077,
        delt: 0.1,
        arm: 0.077,
        fore: 0.076,
        wrist: 0.048,
        thigh: 0.118,
        knee: 0.071,
        calf: 0.083,
        ankle: 0.052,
        hand: 1.15,
        foot: [0.09, 0.41],
        head: [1.04, 1],
        bust: 1.1,
      },
    ),
  ],
  [
    build(
      {
        hips: [0, 0.72, 0],
        spine: [0, 0.89, 0.01],
        chest: [0, 1.06, 0.01],
        neck: [0, 1.42, 0.02],
        head: [0, 1.51, 0.07],
        clavicle: [0.09, 1.37, 0],
        arm: [0.375, 1.37, 0],
        fore: [0.53, 1.07, -0.02],
        hand: [0.59, 0.79, 0.06],
        grip: [0.59, 0.65, 0.095],
        leg: [0.165, 0.72, 0],
        shin: [0.225, 0.42, 0.02],
        foot: [0.26, 0.16, -0.03],
        cape: [0, 1.44, -0.23],
      },
      1.84,
      {
        chest: [0.3, 0.215],
        waist: [0.265, 0.2],
        hip: [0.24, 0.18],
        neck: 0.13,
        delt: 0.148,
        arm: 0.115,
        fore: 0.116,
        wrist: 0.076,
        thigh: 0.145,
        knee: 0.105,
        calf: 0.115,
        ankle: 0.085,
        hand: 1.36,
        foot: [0.124, 0.48],
        head: [1.24, 1.16],
      },
    ),
    build(
      {
        hips: [0, 0.7, 0],
        spine: [0, 0.88, 0],
        chest: [0, 1.01, 0],
        neck: [0, 1.32, 0],
        head: [0, 1.435, 0.03],
        clavicle: [0.07, 1.265, 0],
        arm: [0.265, 1.265, 0],
        fore: [0.378, 0.99, -0.02],
        hand: [0.428, 0.742, 0.045],
        grip: [0.428, 0.635, 0.067],
        leg: [0.135, 0.7, 0],
        shin: [0.175, 0.4, 0.015],
        foot: [0.198, 0.145, -0.02],
        cape: [0, 1.33, -0.17],
      },
      1.72,
      {
        chest: [0.22, 0.155],
        waist: [0.168, 0.132],
        hip: [0.215, 0.152],
        neck: 0.078,
        delt: 0.095,
        arm: 0.078,
        fore: 0.076,
        wrist: 0.05,
        thigh: 0.124,
        knee: 0.08,
        calf: 0.088,
        ankle: 0.06,
        hand: 1.04,
        foot: [0.078, 0.34],
        head: [1.08, 1.04],
        bust: 1.25,
      },
    ),
  ],
];
export const buildOf = (race, woman) => builds[race][woman ? 1 : 0];
// Elves are led by their women and everyone else is drawn as a man, unless told otherwise.
export const usually = (race) => race === 1;

const { lerp } = T.MathUtils;
const mid = (a, b, t) => a.map((n, i) => lerp(n, b[i], t));

// Muscles, always for the side where x is positive. The other half is a reflection.
function torso({ joints: j, girth: g }, race, woman) {
  const [cw, cd] = g.chest,
    [ww, wd] = g.waist,
    [hw, hd] = g.hip,
    orc = race === 2 && !woman,
    dwarf = race === 3;
  const shoulder = j.arm[1],
    ribs = j.chest[1],
    waist = j.spine[1],
    hip = j.hips[1],
    sx = j.arm[0],
    cz = j.chest[2],
    tall = shoulder - ribs;
  const list = [
    // Pelvis, belly and the barrel of the ribs.
    ball('', 0, hip - 0.02, j.hips[2], hw, tall * 0.46, hd, { k: 0.1 }),
    limb('', [0, hip, j.hips[2], wd], [0, ribs, cz, wd * 1.05], { k: 0.09, wide: ww / wd }),
    ball('', 0, ribs + tall * 0.42, cz - 0.01, cw * 0.86, tall * 0.8, cd, { k: 0.09 }),
    // Lats sweep from the waist up under the arms and make the wedge.
    limb(
      '',
      [ww * 0.62, waist + 0.02, cz - 0.03, wd * 0.62],
      [sx * 0.62, shoulder - tall * 0.36, cz - 0.035, cd * 0.7],
      { k: 0.08 },
    ),
    // Collarbones and shoulder blades.
    limb(
      '',
      [0, shoulder - 0.03, cz - 0.03, g.neck * 1.05],
      [sx * 0.92, shoulder - 0.02, j.arm[2] - 0.01, g.delt * 0.72],
      { k: 0.07 },
    ),
    // The slope from neck to shoulder.
    limb(
      '',
      [g.neck * 0.45, j.neck[1] + 0.05, j.neck[2] - 0.03, g.neck * 0.62],
      [sx * 0.8, shoulder + g.delt * 0.42, j.arm[2] - 0.02, g.delt * 0.45],
      { k: 0.07 },
    ),
    // Neck.
    limb(
      '',
      [0, j.neck[1] - 0.08, j.neck[2] - 0.01, g.neck * 1.06],
      [0, j.head[1] + 0.05, j.head[2] - 0.035, g.neck * 0.94],
      { k: 0.05 },
    ),
    // Buttocks.
    ball('', hw * 0.5, hip - 0.07, j.hips[2] - hd * 0.52, hw * 0.52, tall * 0.33, hd * 0.68, { k: 0.05 }),
  ];
  if (woman)
    list.push(
      ball(
        '',
        cw * 0.46,
        ribs + tall * 0.42,
        cz + cd * 0.72,
        cw * 0.44,
        tall * 0.29 * g.bust,
        cd * 0.62 * g.bust,
        { k: 0.045 },
      ),
    );
  else
    list.push(
      // Chest muscles meet in a groove at the breastbone.
      ball('', cw * 0.42, ribs + tall * 0.62, cz + cd * 0.64, cw * 0.48, tall * 0.29, cd * 0.42, {
        k: 0.035,
      }),
      limb(
        '',
        [ww * 0.25, waist - 0.05, wd * 0.74, wd * 0.32],
        [ww * 0.28, ribs + 0.03, cz + wd * 0.72, wd * 0.36],
        { k: 0.03 },
      ),
    );
  if (orc)
    // A hunched back carries the head forward.
    list.push(
      ball('', 0, shoulder, j.arm[2] - 0.09, sx * 0.8, 0.22, 0.2, { k: 0.1 }),
      limb(
        '',
        [0.05, shoulder + 0.03, j.arm[2] - 0.02, 0.16],
        [0.03, j.head[1] + 0.02, j.head[2] - 0.08, 0.12],
        { k: 0.08 },
      ),
    );
  if (dwarf && !woman)
    list.push(ball('', 0, waist + 0.03, 0.06, ww * 0.98, tall * 0.72, wd * 0.98, { k: 0.09 }));
  return list;
}
function arm({ joints: j, girth: g }) {
  const [s, e, w] = [j.arm, j.fore, j.hand],
    out = [0.35, 0, -0.1];
  const along = (a, b, t, dx = 0, dz = 0) => {
    const p = mid(a, b, t);
    return [p[0] + dx, p[1], p[2] + dz];
  };
  const upper = Math.hypot(...s.map((n, i) => n - e[i])),
    lower = Math.hypot(...w.map((n, i) => n - e[i]));
  return [
    limb('', [...s, g.arm * 0.92], [...along(s, e, 0.96), g.arm * 0.74], { k: 0.04 }),
    // Where the slope of the neck runs out onto the shoulder.
    limb(
      '',
      [s[0] - g.delt * 1.3, s[1] + g.delt * 0.34, s[2] - 0.015, g.delt * 0.56],
      [s[0], s[1] + g.delt * 0.12, s[2], g.delt * 0.62],
      { k: 0.06 },
    ),
    // Shoulder cap, biceps in front and triceps behind.
    ball('', s[0] + g.delt * 0.1, s[1] - g.delt * 0.44, s[2], g.delt * 0.98, g.delt * 1.24, g.delt, {
      k: 0.05,
    }),
    ball(
      '',
      ...along(s, e, 0.56, -g.arm * 0.08, g.arm * 0.42),
      g.arm * 0.72,
      upper * 0.27,
      g.arm * 0.72,
      { k: 0.035 },
    ),
    ball(
      '',
      ...along(s, e, 0.48, g.arm * 0.2, -g.arm * 0.42),
      g.arm * 0.74,
      upper * 0.31,
      g.arm * 0.7,
      { k: 0.04 },
    ),
    // The forearm is widest just below the elbow.
    limb('', [...e, g.arm * 0.7], [...w, g.wrist], { k: 0.04 }),
    ball(
      '',
      ...along(e, w, 0.24, g.fore * 0.2 + out[0] * 0.02, 0.01),
      g.fore * 0.98,
      lower * 0.36,
      g.fore,
      { k: 0.05 },
    ),
    ball('', ...e, g.arm * 0.72, g.arm * 0.8, g.arm * 0.76, { k: 0.03 }),
  ];
}
function leg({ joints: j, girth: g }) {
  const [h, k, a] = [j.leg, j.shin, j.foot];
  const along = (p, q, t, dx = 0, dz = 0) => {
    const m = mid(p, q, t);
    return [m[0] + dx, m[1], m[2] + dz];
  };
  const upper = h[1] - k[1],
    lower = k[1] - a[1];
  return [
    limb('', [h[0], h[1] - 0.02, h[2], g.thigh], [...along(h, k, 0.94), g.knee * 0.98], { k: 0.05 }),
    // Front and outside of the thigh, hamstrings, and the buttock above them.
    ball(
      '',
      ...along(h, k, 0.42, g.thigh * 0.22, g.thigh * 0.34),
      g.thigh * 0.82,
      upper * 0.42,
      g.thigh * 0.76,
      { k: 0.05 },
    ),
    ball(
      '',
      ...along(h, k, 0.4, -g.thigh * 0.05, -g.thigh * 0.4),
      g.thigh * 0.72,
      upper * 0.4,
      g.thigh * 0.66,
      { k: 0.05 },
    ),
    ball(
      '',
      h[0] - g.thigh * 0.12,
      h[1] - 0.08,
      h[2] - g.thigh * 0.62,
      g.thigh * 0.86,
      upper * 0.24,
      g.thigh * 0.74,
      { k: 0.05 },
    ),
    // Kneecap, shin and the two bellies of the calf.
    ball('', k[0], k[1] + 0.005, k[2] + g.knee * 0.34, g.knee * 0.78, g.knee * 0.95, g.knee * 0.74, {
      k: 0.03,
    }),
    limb('', [...k, g.knee * 0.9], [...a, g.ankle], { k: 0.04 }),
    ball('', ...along(k, a, 0.3, 0.004, -g.calf * 0.42), g.calf * 0.92, lower * 0.32, g.calf * 0.86, {
      k: 0.05,
    }),
  ];
}

// A body of soft volumes that can be asked how deep a point lies. Negative is inside.
export class Flesh {
  constructor(volumes) {
    this.volumes = volumes;
  }
  depth(x, y, z) {
    x = Math.abs(x);
    let d = 10;
    for (const v of this.volumes) {
      const n = v.carve ? -v.at(x, y, z) : v.at(x, y, z),
        m = Math.max(0, v.k - Math.abs(d - n)) / v.k;
      if (v.carve) d = Math.max(d, n) + m * m * v.k * 0.25;
      else d = Math.min(d, n) - m * m * v.k * 0.25;
    }
    return d;
  }
  // The outward direction of the nearest skin.
  facing(x, y, z, e = 0.005) {
    const n = [
      this.depth(x + e, y, z) - this.depth(x - e, y, z),
      this.depth(x, y + e, z) - this.depth(x, y - e, z),
      this.depth(x, y, z + e) - this.depth(x, y, z - e),
    ];
    const l = Math.hypot(...n) || 1;
    return n.map((v) => v / l);
  }
  // Walk outward from `from` along `way` until `lift` metres clear of the skin.
  leave(from, way, lift = 0) {
    let r = 0.004;
    for (let i = 0; i < 18; i++) {
      const step = lift - this.depth(from[0] + way[0] * r, from[1] + way[1] * r, from[2] + way[2] * r);
      r = Math.max(0.002, r + step * 0.92);
      if (Math.abs(step) < 0.0006) break;
    }
    return r;
  }
}

const cache = new Map();
// The three regions of one body, plus the numbers its tailor needs.
export function anatomy(race, woman) {
  const key = race * 2 + (woman ? 1 : 0);
  if (!cache.has(key)) {
    const b = buildOf(race, woman);
    cache.set(key, {
      ...b,
      race,
      woman,
      torso: new Flesh(torso(b, race, woman)),
      arm: new Flesh(arm(b)),
      leg: new Flesh(leg(b)),
    });
  }
  return cache.get(key);
}
