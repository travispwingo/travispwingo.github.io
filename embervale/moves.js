// The vocabulary of people motion: where each pose puts the body and how each blow travels.
// motion.js blends these and then bends the skeleton to meet them.
//
// Everything is measured against the body itself, so one pose fits a dwarf and an elf alike.
//   root        [left, up, ahead] of the pelvis from standing height, in leg lengths
//   hips, chest, look   [tip forward, turn left, lean right] in radians, against the way the actor faces
//   shrug       lift of both shoulders, radians
//   rightHand, leftHand     [out, up, ahead] of the wrist from its shoulder, in arm lengths, chest upright
//   rightElbow, leftElbow   which way the elbow points, on the same axes
//   rightAim    which way the weapon points
//   leftBack    which way the back of the hand, or shield, faces
//   rightBack   the same for the right hand while it is empty
//   rightWrist, leftWrist   bends the hand back toward the forearm, radians
//   rightFoot, leftFoot     [out from the hip, up, ahead, toes out, heel up] in leg lengths, then radians
//   clasp       [how firmly the left hand joins the weapon, how far up its shaft in arm lengths]
//   cheek       how far the left hand is drawn to the jaw
//   cling       0 lets arms hang from an upright heading, 1 fixes them to the chest however it lies
const widths = {
  root: 3,
  hips: 3,
  rightFoot: 5,
  leftFoot: 5,
  chest: 3,
  look: 3,
  shrug: 1,
  rightHand: 4,
  rightElbow: 3,
  rightAim: 3,
  rightWrist: 1,
  rightBack: 3,
  leftHand: 4,
  leftElbow: 3,
  leftBack: 3,
  leftWrist: 1,
  clasp: 2,
  cheek: 1,
  cling: 1,
};
export const at = {};
let count = 0;
for (const [name, width] of Object.entries(widths)) {
  at[name] = count;
  count += width;
}
export const size = count;
// Everything before the chest moves the legs. A running actor strikes with the rest.
export const lower = at.chest;

// Hands travel around the shoulder, so a direction and a distance blend better than a point.
const spell = (name, value) => {
  const list = Array.isArray(value) ? value : [value];
  if (!name.endsWith('Hand')) return list;
  const far = Math.hypot(...list);
  return [...list.map((n) => n / far), far];
};
export const pose = (...layers) => {
  const flat = new Float64Array(size);
  for (const [name, value] of Object.entries(Object.assign({}, ...layers)))
    flat.set(spell(name, value), at[name]);
  return flat;
};
// A clip lists moments: [seconds, what changes]. Each channel eases between the moments that mention it,
// never overshooting, so hips can lead, the chest follow and the hand arrive last.
export function clip(length, moments) {
  const tracks = new Map();
  for (const [time, changes] of moments)
    for (const [name, value] of Object.entries(changes)) {
      if (!tracks.has(name)) tracks.set(name, { from: at[name], times: [], values: [] });
      tracks.get(name).times.push(time);
      tracks.get(name).values.push(spell(name, value));
    }
  for (const track of tracks.values()) {
    const { times, values } = track,
      slope = (i, k) => (values[i + 1][k] - values[i][k]) / (times[i + 1] - times[i]);
    track.slopes = values.map((row, i) =>
      row.map((_, k) => {
        if (!i || i === times.length - 1) return 0;
        const [a, b] = [slope(i - 1, k), slope(i, k)];
        return a * b > 0 ? (2 * a * b) / (a + b) : 0;
      }),
    );
  }
  return { length, tracks: [...tracks.values()] };
}
// Lay a clip over a pose. `whole` weighs everything, `legs` weighs hips and feet once more. Until the first
// moment that mentions it, a channel eases away from whatever the body was doing.
export function play({ tracks }, time, out, whole = 1, legs = 1) {
  for (const { from, times, values, slopes } of tracks) {
    const start = times[0] ? Math.min(1, Math.max(0, time / times[0])) : 1,
      weight = (from < lower ? whole * legs : whole) * start * start * (3 - 2 * start);
    if (weight <= 0) continue;
    let i = 0;
    while (i < times.length - 2 && time > times[i + 1]) i++;
    const next = Math.min(i + 1, times.length - 1),
      span = times[next] - times[i] || 1,
      u = Math.min(1, Math.max(0, (time - times[i]) / span)),
      v = 1 - u;
    for (let k = 0; k < values[i].length; k++) {
      const value =
        (1 + 2 * u) * v * v * values[i][k] +
        u * v * v * span * slopes[i][k] +
        u * u * (3 - 2 * u) * values[next][k] -
        u * u * v * span * slopes[next][k];
      out[from + k] += (value - out[from + k]) * weight;
    }
  }
}

// ——— Bearing ———
// What sets the races apart, whatever they are doing. `idle` is how much they fidget.
//   lean, crouch, spread   added to every stance on foot
//   turn                   how much of a turn the chest takes from a stance or a blow, for each class. Wide
//                          shoulders on a short neck would hide the face
//   run and walk           lean, chest and hip turn, shoulder roll, drop of the free hip, sway and bounce in
//                          leg lengths, splay of the feet, height of the heel kick, tempo of the stride, and
//                          how far a planted foot travels
export const manners = [
  {
    lean: 0,
    turn: [1, 1, 1, 1],
    crouch: 0,
    spread: 0,
    idle: 1,
    run: {
      lean: 0.25,
      twist: 0.34,
      hips: 0.2,
      roll: 0.07,
      drop: 0.07,
      sway: 0.02,
      bounce: 0.06,
      splay: -0.06,
      kick: 1.1,
      tempo: 1,
      grip: 1.24,
    },
    walk: {
      lean: 0.07,
      twist: 0.26,
      hips: 0.12,
      roll: 0.05,
      drop: 0.055,
      sway: 0.045,
      bounce: 0.03,
      splay: -0.03,
      kick: 1,
      tempo: 1,
    },
  },
  {
    lean: -0.03,
    turn: [1, 1, 1, 1],
    crouch: 0.005,
    spread: -0.01,
    idle: 1.25,
    run: {
      lean: 0.15,
      twist: 0.34,
      hips: 0.22,
      roll: 0.05,
      drop: 0.07,
      sway: 0.015,
      bounce: 0.055,
      splay: -0.09,
      kick: 1.15,
      tempo: 1,
      grip: 1.24,
    },
    walk: {
      lean: 0.02,
      twist: 0.2,
      hips: 0.17,
      roll: 0.03,
      drop: 0.06,
      sway: 0.05,
      bounce: 0.026,
      splay: -0.07,
      kick: 0.9,
      tempo: 1,
    },
  },
  {
    lean: 0.24,
    turn: [0.8, 0.62, 1, 1],
    crouch: -0.07,
    spread: 0.11,
    idle: 0.85,
    run: {
      lean: 0.44,
      twist: 0.3,
      hips: 0.2,
      roll: 0.22,
      drop: 0.12,
      sway: 0.07,
      bounce: 0.095,
      splay: 0.06,
      kick: 0.9,
      tempo: 0.98,
      grip: 1.36,
    },
    walk: {
      lean: 0.32,
      twist: 0.28,
      hips: 0.12,
      roll: 0.18,
      drop: 0.09,
      sway: 0.08,
      bounce: 0.045,
      splay: 0.1,
      kick: 1.1,
      tempo: 0.95,
    },
  },
  {
    lean: 0.03,
    turn: [0.75, 0.6, 0.78, 0.78],
    crouch: -0.03,
    spread: 0.06,
    idle: 0.8,
    run: {
      lean: 0.18,
      twist: 0.33,
      hips: 0.22,
      roll: 0.24,
      drop: 0.13,
      sway: 0.11,
      bounce: 0.13,
      splay: 0.02,
      kick: 1.3,
      tempo: 1.1,
      grip: 1.62,
    },
    walk: {
      lean: 0.05,
      twist: 0.32,
      hips: 0.14,
      roll: 0.19,
      drop: 0.09,
      sway: 0.11,
      bounce: 0.06,
      splay: 0.04,
      kick: 1.1,
      tempo: 1,
    },
  },
];

// ——— Stances ———
// Layers for each race, then for what each class holds.
const down = {
  rightHand: [0.2, -0.93, 0.12],
  rightElbow: [0.5, -0.1, -0.85],
  leftHand: [0.2, -0.93, 0.09],
  leftElbow: [0.5, -0.1, -0.85],
  leftBack: [1, 0.1, 0.1],
  leftWrist: -0.12,
  rightBack: [1, 0.05, 0.25],
};
// At ease with the weapon on the back: loose arms, elbows a little bent, fists beside the thighs.
const rest = {
  base: {
    ...down,
    root: [0, -0.02, 0],
    hips: [0, 0.06, 0],
    chest: [0.02, -0.07, 0],
    look: [0.02, 0, 0],
    rightHand: [0.27, -0.88, 0.2],
    rightElbow: [0.8, 0, -0.6],
    rightAim: [0.3, 0, 1],
    leftHand: [0.25, -0.89, 0.15],
    leftElbow: [0.8, 0, -0.6],
    leftBack: [1, 0.05, 0.25],
    rightFoot: [0.05, 0, -0.07, 0.5, 0],
    leftFoot: [0.03, 0, 0.05, 0.2, 0],
  },
  race: [
    {},
    {
      rightHand: [0.2, -0.93, 0.12],
      leftHand: [0.2, -0.93, 0.07],
      hips: [0, 0.12, 0],
      chest: [-0.02, -0.08, 0],
    },
    {
      rightHand: [0.36, -0.84, 0.3],
      leftHand: [0.36, -0.84, 0.27],
      rightElbow: [0.95, 0.05, -0.4],
      leftElbow: [0.95, 0.05, -0.4],
      rightBack: [0.8, 0.1, 0.6],
      leftBack: [0.8, 0.1, 0.6],
      chest: [0.08, -0.08, 0],
    },
    {
      rightHand: [0.4, -0.84, 0.2],
      leftHand: [0.4, -0.84, 0.17],
      rightElbow: [0.9, 0, -0.5],
      leftElbow: [0.9, 0, -0.5],
      rightBack: [0.9, 0.1, 0.45],
      leftBack: [0.9, 0.1, 0.45],
    },
  ],
  job: [{}, {}, {}, {}],
};
const calm = {
  base: {
    ...down,
    root: [0, -0.02, 0],
    hips: [0, 0.06, 0],
    chest: [0.02, -0.07, 0],
    look: [0.02, 0, 0],
    rightAim: [0.24, -0.08, 1],
    rightFoot: [0.05, 0, -0.07, 0.5, 0],
    leftFoot: [0.03, 0, 0.05, 0.2, 0],
  },
  race: [
    {},
    {
      rightHand: [0.15, -0.95, 0.06],
      leftHand: [0.16, -0.95, 0.02],
      hips: [0, 0.12, 0],
      chest: [-0.02, -0.08, 0],
    },
    {
      rightHand: [0.34, -0.86, 0.26],
      leftHand: [0.34, -0.86, 0.26],
      rightElbow: [0.9, 0, -0.5],
      leftElbow: [0.9, 0, -0.5],
      chest: [0.08, -0.08, 0],
    },
    {
      rightHand: [0.34, -0.88, 0.14],
      leftHand: [0.34, -0.88, 0.12],
      rightElbow: [0.8, 0, -0.6],
      leftElbow: [0.8, 0, -0.6],
    },
  ],
  job: [
    { leftHand: [0.22, -0.84, 0.26], leftElbow: [0.7, -0.1, -0.7] },
    { rightAim: [0.1, 0.96, 0.3] },
    { rightHand: [0.34, -0.72, 0.42], rightElbow: [0.7, -0.4, -0.6], rightAim: [0.05, 1, 0.06] },
    { rightAim: [0.24, 0.3, 0.95] },
  ],
};
// Long robes hide the knees, so the feet stand further apart.
const skirted = {
  root: [0, -0.1, -0.02],
  rightFoot: [0.13, 0, -0.26, 0.8, 0.1],
  leftFoot: [0.09, 0, 0.3, 0.1, 0],
};
// Feet wide and staggered, knees bent, side turned to the foe.
const guard = {
  base: {
    root: [0, -0.12, -0.03],
    hips: [0.08, -0.3, 0],
    chest: [0.17, -0.38, 0],
    look: [0.04, 0.04, 0],
    rightHand: [0.4, -0.8, 0.02],
    rightElbow: [0.75, 0.1, -0.7],
    rightAim: [-0.08, -0.16, 1],
    leftHand: [0.36, -0.55, 0.42],
    leftElbow: [0.85, -0.2, -0.5],
    leftBack: [0.8, 0.4, 0.3],
    rightFoot: [0.17, 0, -0.27, 0.75, 0.12],
    leftFoot: [0.11, 0, 0.25, 0.12, 0],
  },
  race: [
    {},
    // Elves stand side-on and upright, the blade trailing low behind them with its point toward the foe.
    {
      root: [0, -0.14, -0.06],
      hips: [0.05, -0.5, 0],
      chest: [0.1, -0.78, 0],
      rightHand: [0.56, -0.72, 0.1],
      rightElbow: [0.75, 0.25, -0.7],
      rightAim: [0.5, 0.24, 0.88],
      leftHand: [0.62, -0.4, 0.46],
      leftElbow: [0.6, -0.8, 0],
      rightFoot: [0.13, 0, -0.33, 0.85, 0.12],
      leftFoot: [0.06, 0, 0.3, 0.05, 0],
    },
    // Orcs squat square to the foe, arms hanging wide and ready.
    {
      root: [0, -0.15, -0.02],
      hips: [0.16, -0.12, 0],
      chest: [0.3, -0.18, 0],
      look: [0.02, 0.02, 0],
      rightHand: [0.44, -0.74, 0.26],
      rightElbow: [1, 0.1, -0.4],
      rightAim: [-0.42, 0.12, 0.9],
      leftHand: [0.5, -0.66, 0.34],
      leftElbow: [1, 0.1, -0.3],
      rightFoot: [0.24, 0, -0.17, 0.65, 0],
      leftFoot: [0.22, 0, 0.19, 0.35, 0],
    },
    {
      root: [0, -0.13, 0],
      chest: [0.2, -0.3, 0],
      rightHand: [0.6, -0.56, 0.16],
      rightElbow: [0.8, 0, -0.6],
      rightAim: [0, 0.12, 1],
      leftHand: [0.55, -0.5, 0.4],
      rightFoot: [0.18, 0, -0.28, 0.7, 0],
      leftFoot: [0.16, 0, 0.28, 0.25, 0],
    },
  ],
  job: [
    // The shield stays beside the chest, not in front of it.
    { leftHand: [0.42, -0.72, 0.24], leftElbow: [0.95, -0.1, -0.4], leftBack: [1, 0.1, 0.16] },
    // The bow rests low and level with its near shoulder to the foe.
    {
      hips: [0.06, 0.62, 0],
      chest: [0.12, 0.92, 0],
      look: [0.04, 0.05, 0],
      rightHand: [0.56, -0.76, 0.24],
      rightElbow: [0.5, 0, -0.85],
      rightAim: [0.62, 0.3, 0.72],
      leftHand: [0.1, -0.62, 0.42],
      leftElbow: [0.9, -0.1, -0.45],
      leftBack: [0.7, 0.4, 0.5],
      rightFoot: [0.08, 0, 0.27, 0.05, 0],
      leftFoot: [0.15, 0, -0.28, 0.85, 0.1],
    },
    // Both hands on the staff, its head toward the foe.
    {
      hips: [0.06, -0.42, 0],
      chest: [0.14, -0.6, 0],
      rightHand: [0.4, -0.72, -0.08],
      rightElbow: [0.7, 0, -0.75],
      rightAim: [-0.62, 0.8, 0.62],
      leftElbow: [0.8, -0.6, 0],
      clasp: [1, 0.62],
      ...skirted,
    },
    {
      ...skirted,
      hips: [0.06, -0.42, 0],
      chest: [0.14, -0.62, 0],
      rightHand: [0.6, -0.36, 0.1],
      rightElbow: [0.55, -0.7, -0.4],
      rightAim: [0.05, 1, 0.16],
      leftHand: [0.42, -0.3, 0.6],
    },
  ],
};
// Hands gather power before a spell. Staffs and maces stay in the right.
const gather = {
  base: {
    root: [0, -0.1, -0.04],
    hips: [0.1, -0.5, 0],
    chest: [0.16, -0.82, 0],
    look: [0.08, 0, 0],
    shrug: 0.12,
    rightHand: [-0.02, -0.34, 0.5],
    rightElbow: [0.9, -0.5, -0.2],
    rightAim: [0.35, 0.95, -0.1],
    leftHand: [-0.1, -0.24, 0.55],
    leftElbow: [0.9, -0.55, -0.1],
    leftBack: [0.7, 0.2, -0.7],
    leftWrist: 0.35,
    rightFoot: [0.13, 0, -0.22, 0.85, 0.1],
    leftFoot: [0.05, 0, 0.2, 0.1, 0],
  },
  race: [
    {},
    {
      root: [0, -0.07, -0.02],
      hips: [0, -0.45, 0],
      chest: [-0.06, -0.7, 0],
      look: [-0.06, 0, 0],
      rightHand: [0.2, 0.18, 0.5],
      rightElbow: [0.95, -0.2, 0.1],
      leftHand: [0.12, 0.24, 0.52],
      leftElbow: [0.95, -0.25, 0.1],
    },
    {
      root: [0, -0.18, 0],
      hips: [0.16, -0.3, 0],
      chest: [0.4, -0.75, 0.12],
      rightHand: [0.55, -0.5, -0.25],
      leftHand: [0.1, -0.62, 0.5],
      rightFoot: [0.24, 0, -0.34, 0.8, 0.1],
      leftFoot: [0.18, 0, 0.32, 0.1, 0],
    },
    {
      root: [0, -0.11, -0.02],
      chest: [0.24, -0.8, 0],
      rightHand: [0.6, -0.1, -0.2],
      rightAim: [0.1, 1, 0.1],
      leftHand: [0.1, -0.52, 0.56],
      rightFoot: [0.18, 0, -0.24, 0.8, 0.1],
      leftFoot: [0.12, 0, 0.22, 0.1, 0],
    },
  ],
  job: [{}, {}, {}, {}],
};
// The same two moods for bare hands. Spells are worked between the palms while the staff stays on the back.
const ready = {
  base: {
    ...skirted,
    root: [0, -0.17, -0.02],
    hips: [0.1, -0.5, 0],
    chest: [0.2, -0.72, 0],
    look: [0.05, 0, 0],
    rightHand: [0.26, -0.5, 0.5],
    rightElbow: [0.85, -0.3, -0.5],
    rightAim: [-0.4, 0.8, 0.5],
    rightBack: [0.8, 0.5, 0.1],
    leftHand: [0.2, -0.36, 0.66],
    leftElbow: [0.85, -0.45, -0.3],
    leftBack: [0.7, 0.6, 0],
    leftWrist: 0.25,
  },
  race: [
    {},
    { root: [0, -0.13, -0.02], chest: [0.1, -0.72, 0] },
    {
      root: [0, -0.24, 0],
      hips: [0.18, -0.25, 0],
      chest: [0.4, -0.35, 0],
      rightHand: [0.4, -0.6, 0.45],
      leftHand: [0.36, -0.5, 0.56],
      rightFoot: [0.26, 0, -0.22, 0.7, 0],
      leftFoot: [0.22, 0, 0.26, 0.3, 0],
    },
    { rightHand: [0.3, -0.52, 0.56], leftHand: [0.26, -0.42, 0.66] },
  ],
  job: [{}, {}, {}, {}],
};
const weave = {
  base: {
    root: [0, -0.31, -0.05],
    hips: [0.12, -0.75, 0],
    chest: [0.26, -1.02, 0],
    look: [0.08, -0.05, 0],
    shrug: 0.08,
    rightHand: [0.1, -0.36, 0.76],
    rightElbow: [0.5, -0.85, -0.3],
    rightAim: [-0.5, 0.75, 0.4],
    rightBack: [0.8, -0.5, 0.1],
    rightWrist: 0.2,
    leftHand: [0.06, -0.12, 0.82],
    leftElbow: [0.55, -0.8, -0.2],
    leftBack: [0.8, 0.55, 0.1],
    leftWrist: 0.3,
    rightFoot: [0.14, 0, -0.36, 1.05, 0.12],
    leftFoot: [0.06, 0, 0.4, 0.1, 0],
  },
  race: [
    {},
    // Elves draw power down in front of the brow.
    {
      root: [0, -0.24, -0.05],
      hips: [0.04, -0.6, 0],
      chest: [0.02, -0.8, 0],
      look: [0, -0.05, 0],
      rightHand: [0.2, -0.02, 0.78],
      leftHand: [0.16, 0.14, 0.8],
    },
    // Orcs drag it up from the ground.
    {
      root: [0, -0.36, 0],
      hips: [0.24, -0.4, 0],
      chest: [0.62, -0.6, 0.1],
      look: [0.1, 0, 0],
      rightHand: [0.16, -0.66, 0.62],
      leftHand: [0.3, -0.42, 0.7],
      rightFoot: [0.28, 0, -0.42, 0.8, 0.15],
      leftFoot: [0.22, 0, 0.42, 0.2, 0],
    },
    {
      root: [0, -0.27, 0],
      hips: [0.16, -0.7, 0],
      chest: [0.36, -0.95, 0],
      rightHand: [0.16, -0.5, 0.74],
      leftHand: [0.14, -0.26, 0.84],
      rightFoot: [0.18, 0, -0.32, 0.8, 0.1],
      leftFoot: [0.12, 0, 0.4, 0.1, 0],
    },
  ],
  job: [{}, {}, {}, {}],
};
// Bow arm straight at the target, string to the cheek, body side-on.
const draw = {
  root: [0, -0.06, -0.02],
  hips: [0, 0.95, 0],
  chest: [0.02, 1.28, 0.02],
  look: [0, 0.02, 0.06],
  shrug: 0,
  rightHand: [0.945, 0.02, 0.3],
  rightElbow: [0, -0.7, 0.7],
  rightAim: [0.12, 1, 0.1],
  leftHand: [-0.3, 0.12, 0.2],
  leftElbow: [0.55, 0.62, 0.62],
  leftBack: [0.1, 0.6, 0.8],
  leftWrist: 0,
  cheek: 1,
  rightFoot: [0.03, 0, 0.23, 0.05, 0],
  leftFoot: [0.1, 0, -0.24, 1.05, 0],
};
gather.job[1] = weave.job[1] = draw;
const table = ({ base, race, job }) =>
  // A drawn bow looks the same on everybody. Otherwise race colours the pose and the weapon has the last
  // word.
  race.map((looks) => job.map((held) => pose(base, held === draw ? {} : looks, held)));
export const stances = {
  // With the weapon in hand, then with both hands free.
  calm: table(calm),
  guard: table(guard),
  gather: table(gather),
  rest: table(rest),
  ready: table(ready),
  weave: table(weave),
};

// ——— Blows ———
// Every blow is a second long or less and lands at its class's `contact` in motion.js.
// The left side counterbalances: it reaches out in the wind-up and is thrown back by the turn.
// The front foot leaves the ground as the weapon goes up, and lands a long way out as it comes down. That is
// what throws the weight of the body into the blow.
const lunge = {
  lift: { leftFoot: [0.1, 0.2, 0.18, 0.1, 0.3], rightFoot: [0.14, 0, -0.34, 0.85, 0.05] },
  pass: { leftFoot: [0.1, 0.22, 0.46, 0.1, -0.15] },
  land: { leftFoot: [0.12, 0, 0.62, 0.15, 0] },
  hold: { leftFoot: [0.12, 0, 0.62, 0.15, 0], rightFoot: [0.14, 0, -0.42, 0.85, 0.7] },
};
export const acts = {
  // Up beside the head and behind it, then down through the target to the far hip.
  slash: clip(1.08, [
    [
      0.07,
      {
        rightHand: [0.6, -0.1, 0.16],
        rightElbow: [0.9, -0.2, -0.4],
        rightAim: [0.05, 0.98, 0.15],
        rightWrist: 0.1,
      },
    ],
    [
      0.15,
      {
        root: [-0.02, 0, -0.16],
        hips: [-0.06, -0.6, 0.05],
        chest: [-0.18, -0.78, 0.14],
        look: [-0.04, 0, 0],
        rightHand: [0.36, 0.72, -0.28],
        rightElbow: [0.95, 0.15, -0.1],
        rightAim: [-0.15, 0.4, -1],
        rightWrist: 0.3,
        leftHand: [0.5, -0.84, -0.06],
        leftElbow: [0.8, 0, -0.6],
        leftBack: [0.9, 0.1, -0.4],
        ...lunge.lift,
      },
    ],
    [
      0.2,
      {
        rightHand: [0.5, 0.74, 0.1],
        rightElbow: [0.9, 0.1, 0.1],
        rightAim: [0.35, 0.9, -0.45],
        ...lunge.pass,
      },
    ],
    [0.24, { hips: [0.1, -0.2, 0], root: [0, -0.1, 0.1] }],
    [
      0.27,
      {
        chest: [0.26, 0.05, -0.04],
        rightHand: [0.24, 0.12, 0.92],
        rightElbow: [0.7, -0.6, 0.2],
        rightAim: [0.12, 0.34, 0.95],
        rightWrist: 0,
        ...lunge.land,
      },
    ],
    [0.32, { rightHand: [-0.3, -0.36, 0.78], rightAim: [-0.72, -0.3, 0.55] }],
    [
      0.38,
      {
        root: [0.03, -0.33, 0.24],
        hips: [0.24, 0.4, 0],
        chest: [0.66, 0.9, -0.1],
        look: [0.1, 0, 0],
        rightHand: [-0.62, -0.62, 0.36],
        rightElbow: [0.75, -0.1, 0.65],
        rightAim: [-0.92, -0.2, -0.35],
        leftHand: [0.82, -0.3, -0.36],
        leftElbow: [0.5, -0.2, -0.85],
        leftBack: [0.9, 0.2, -0.3],
        ...lunge.hold,
      },
    ],
    // The blade rolls through low on its way home rather than stopping dead.
    [
      0.56,
      {
        root: [0.02, -0.2, 0.16],
        chest: [0.34, 0.42, -0.04],
        rightHand: [-0.12, -0.84, 0.46],
        rightAim: [-0.6, -0.5, 0.55],
      },
    ],
    [0.64, { ...lunge.hold, hips: [0.12, 0.08, 0], leftHand: [0.62, -0.56, 0] }],
  ]),
  // Straight down from overhead with the whole back in it.
  chop: clip(1.1, [
    [0.07, { rightHand: [0.5, 0.06, 0.36], rightAim: [0, 1, 0.1], rightElbow: [0.9, -0.4, 0] }],
    [
      0.15,
      {
        root: [0, 0.03, -0.16],
        hips: [-0.16, -0.5, 0],
        chest: [-0.44, -0.56, 0.1],
        look: [-0.1, 0, 0],
        rightHand: [0.16, 0.86, -0.25],
        rightElbow: [0.7, 0.6, 0.5],
        rightAim: [-0.1, 0.15, -1],
        rightWrist: 0.35,
        leftHand: [0.62, -0.78, -0.08],
        leftElbow: [0.8, 0, -0.6],
        leftBack: [0.9, 0.1, -0.4],
        ...lunge.lift,
      },
    ],
    [0.21, { rightHand: [0.1, 0.94, 0.14], rightAim: [0, 0.95, -0.4], ...lunge.pass }],
    [
      0.27,
      {
        root: [0, -0.16, 0.12],
        hips: [0.26, -0.05, 0],
        chest: [0.5, 0.02, 0],
        look: [0.14, 0, 0],
        rightHand: [-0.04, 0.14, 0.96],
        rightElbow: [0.8, -0.3, 0.3],
        rightAim: [0, 0.3, 1],
        rightWrist: 0,
        ...lunge.land,
      },
    ],
    [
      0.36,
      {
        root: [0, -0.36, 0.28],
        hips: [0.4, 0.2, 0],
        chest: [0.86, 0.36, -0.08],
        rightHand: [-0.1, -0.72, 0.62],
        rightElbow: [0.95, 0.1, 0.2],
        rightAim: [-0.1, -0.42, 0.85],
        leftHand: [0.86, -0.2, -0.42],
        leftElbow: [0.4, 0.4, -0.85],
        leftBack: [0.9, 0.1, -0.3],
        ...lunge.hold,
      },
    ],
    [
      0.58,
      {
        root: [0, -0.22, 0.18],
        chest: [0.46, 0.06, -0.03],
        look: [0.12, 0, 0],
        rightHand: [0.24, -0.84, 0.4],
        rightAim: [-0.4, -0.3, 0.75],
      },
    ],
    [0.66, { hips: [0.2, 0, 0], leftHand: [0.66, -0.5, -0.04], ...lunge.hold }],
  ]),
  // An orc plants both feet, rears up with the weapon behind the neck and falls on the target with all of his
  // weight. The blade carries on around him and swings wide again on the way back.
  hew: clip(1.15, [
    [0.06, { rightHand: [0.62, -0.15, 0.36], rightAim: [-0.2, 0.9, 0.3], rightElbow: [0.95, -0.3, -0.1] }],
    [
      0.15,
      {
        root: [0, 0.07, -0.12],
        hips: [-0.24, -0.3, 0],
        chest: [-0.36, -0.55, 0.14],
        look: [-0.14, 0, 0],
        shrug: 0.12,
        rightHand: [0.12, 0.92, -0.22],
        rightElbow: [0.85, 0.5, 0.3],
        rightAim: [0.2, -0.1, -1],
        rightWrist: 0.3,
        leftHand: [0.76, -0.62, -0.08],
        leftElbow: [0.8, 0, -0.6],
        leftBack: [0.9, 0.1, -0.4],
        rightFoot: [0.5, 0, -0.38, 0.8, 0.3],
        leftFoot: [0.48, 0, 0.42, 0.2, 0],
      },
    ],
    [
      0.21,
      {
        root: [0, 0.02, 0.02],
        chest: [-0.2, -0.3, 0.08],
        rightHand: [0.1, 0.98, 0.2],
        rightAim: [0, 0.9, -0.5],
      },
    ],
    [
      0.27,
      {
        root: [0, -0.22, 0.18],
        hips: [0.24, 0.05, 0],
        chest: [0.5, 0.12, 0],
        look: [0.1, 0, 0],
        rightHand: [-0.05, 0.1, 0.98],
        rightElbow: [0.9, -0.3, 0.2],
        rightAim: [-0.1, 0.25, 1],
        rightWrist: 0,
      },
    ],
    [
      0.36,
      {
        root: [0, -0.36, 0.3],
        hips: [0.32, 0.4, 0],
        chest: [0.66, 0.72, -0.1],
        look: [0.2, 0.05, 0],
        shrug: 0,
        rightHand: [-0.45, -0.6, 0.52],
        rightElbow: [0.9, 0.1, 0.4],
        rightAim: [-0.85, -0.16, 0.35],
        leftHand: [0.88, -0.06, -0.4],
        leftElbow: [0.4, 0.3, -0.85],
        leftBack: [0.9, 0.2, -0.3],
        rightFoot: [0.54, 0, -0.54, 0.9, 0.85],
        leftFoot: [0.48, 0, 0.5, 0.3, 0],
      },
    ],
    [
      0.47,
      {
        root: [0, -0.34, 0.3],
        chest: [0.58, 0.94, -0.12],
        rightHand: [-0.72, -0.56, 0.12],
        rightAim: [-0.9, 0.05, -0.6],
      },
    ],
    [
      0.7,
      {
        root: [0, -0.2, 0.14],
        hips: [0.18, 0, 0],
        chest: [0.36, -0.06, 0],
        rightHand: [0.42, -0.8, 0.34],
        rightElbow: [0.95, 0.1, -0.2],
        rightAim: [0.35, -0.2, 0.95],
        leftHand: [0.76, -0.36, 0.06],
        rightFoot: [0.54, 0, -0.5, 0.9, 0.4],
        leftFoot: [0.48, 0, 0.5, 0.3, 0],
      },
    ],
  ]),
  // A flat, spinning cut. The blade starts level behind and the free hand marks the target.
  sweep: clip(1.05, [
    [0.07, { rightHand: [0.8, 0.05, 0.1], rightAim: [0.4, 0.7, -0.4] }],
    [
      0.15,
      {
        root: [0, -0.12, -0.16],
        hips: [0.12, -0.8, 0],
        chest: [0.22, -1.2, 0.08],
        rightHand: [0.74, 0.12, -0.5],
        rightElbow: [0.6, 0.35, -0.7],
        rightAim: [0.5, 0.95, -0.3],
        leftHand: [0.62, -0.86, -0.12],
        leftElbow: [0.8, 0, -0.6],
        leftBack: [0.9, 0.1, -0.4],
        leftFoot: [0.08, 0.26, 0.24, 0.05, 0.35],
        rightFoot: [0.14, 0, -0.34, 0.85, 0.05],
      },
    ],
    [0.21, { rightHand: [0.78, 0.46, -0.06], rightAim: [0.55, 1, 0.1], ...lunge.pass }],
    [
      0.27,
      {
        root: [0, -0.2, 0.08],
        hips: [0.14, -0.1, 0],
        chest: [0.2, 0.12, 0],
        rightHand: [0.42, 0, 0.88],
        rightElbow: [0.8, 0.1, -0.2],
        rightAim: [0.5, 0.05, 0.9],
        ...lunge.land,
      },
    ],
    [0.33, { rightHand: [-0.4, -0.26, 0.76], rightAim: [-0.8, -0.05, 0.5] }],
    [
      0.4,
      {
        root: [0.02, -0.38, 0.22],
        hips: [0.24, 0.66, 0],
        chest: [0.56, 1.2, -0.12],
        look: [0.06, 0, 0],
        rightHand: [-0.66, -0.52, 0.4],
        rightElbow: [0.8, 0.1, 0.6],
        rightAim: [-0.86, 0.26, -0.5],
        leftHand: [0.9, -0.06, -0.26],
        leftElbow: [0.4, -0.3, -0.85],
        leftBack: [0.9, 0.3, -0.3],
        ...lunge.hold,
      },
    ],
    [
      0.56,
      {
        root: [0.02, -0.22, 0.16],
        chest: [0.3, 0.55, -0.05],
        rightHand: [-0.2, -0.78, 0.5],
        rightAim: [-0.7, -0.2, 0.5],
      },
    ],
    [0.64, { hips: [0.12, 0.16, 0], leftHand: [0.72, -0.44, -0.06], ...lunge.hold }],
  ]),
  // Back the other way: from low across the body, rising out to the right.
  backhand: clip(1.02, [
    [0.07, { rightHand: [-0.1, -0.5, 0.6], rightAim: [-0.6, 0.6, 0.5] }],
    [
      0.15,
      {
        root: [0.05, -0.2, -0.1],
        hips: [0.14, 0.36, 0],
        chest: [0.4, 0.98, -0.12],
        rightHand: [-0.62, -0.16, 0.42],
        rightElbow: [0.6, 0.1, 0.8],
        rightAim: [-0.85, 0.42, -0.4],
        leftHand: [0.8, -0.5, -0.16],
        leftElbow: [0.6, -0.1, -0.8],
        leftBack: [1, 0.1, -0.1],
        leftFoot: [0.1, 0.14, 0.2, 0.1, 0.3],
        rightFoot: [0.14, 0, -0.34, 0.85, 0.05],
      },
    ],
    [0.21, { rightHand: [-0.36, -0.1, 0.72], rightAim: [-0.95, 0.2, 0.3], ...lunge.pass }],
    [
      0.27,
      {
        root: [0, -0.28, 0.16],
        hips: [0.18, -0.05, 0],
        chest: [0.42, 0, 0],
        rightHand: [0.2, 0, 0.96],
        rightElbow: [0.5, -0.5, 0.4],
        rightAim: [0.05, 0.2, 1],
        ...lunge.land,
      },
    ],
    [0.32, { rightHand: [0.74, 0.1, 0.6], rightAim: [0.95, 0.3, 0.3] }],
    [
      0.38,
      {
        root: [-0.04, -0.34, 0.24],
        hips: [0.2, -0.58, 0],
        chest: [0.42, -0.98, 0.18],
        look: [0.06, 0, 0],
        rightHand: [0.94, 0.2, -0.12],
        rightElbow: [0.3, -0.6, -0.7],
        rightAim: [0.6, 0.55, -0.65],
        leftHand: [0.7, -0.52, 0.14],
        leftElbow: [0.9, -0.4, -0.2],
        leftBack: [0.95, 0.2, -0.2],
        ...lunge.hold,
      },
    ],
    [
      0.54,
      {
        root: [-0.03, -0.22, 0.16],
        chest: [0.26, -0.58, 0.07],
        rightHand: [0.8, -0.16, -0.26],
        rightAim: [0.62, 0.66, -0.3],
      },
    ],
    [0.62, { hips: [0.14, -0.5, 0], ...lunge.hold }],
  ]),
  // Point first, from the hip to full stretch.
  thrust: clip(0.96, [
    [0.07, { rightHand: [0.5, -0.6, 0.1], rightAim: [-0.4, 0.2, 0.9] }],
    [
      0.15,
      {
        root: [0, -0.18, -0.16],
        hips: [0.06, -0.8, 0],
        chest: [0.12, -1.12, 0.05],
        rightHand: [0.36, -0.36, -0.46],
        rightElbow: [0.4, 0.25, -0.9],
        rightAim: [-0.9, 0.05, 0.42],
        leftHand: [0.78, -0.36, 0.36],
        leftElbow: [0.8, -0.5, -0.2],
        leftBack: [0.95, 0.2, 0],
        ...lunge.lift,
      },
    ],
    [0.21, lunge.pass],
    [
      0.27,
      {
        root: [0, -0.32, 0.3],
        hips: [0.2, 0.2, 0],
        chest: [0.46, 0.62, 0],
        look: [0.05, 0, 0],
        rightHand: [0.56, 0, 0.82],
        rightElbow: [0.6, -0.7, 0],
        rightAim: [0.56, 0.08, 0.82],
        leftHand: [0.8, -0.4, -0.45],
        leftElbow: [0.4, 0, -0.9],
        leftBack: [0.9, 0.2, -0.3],
        leftFoot: [0.1, 0, 0.72, 0.05, 0],
        rightFoot: [0.14, 0, -0.42, 0.85, 0.75],
      },
    ],
    [
      0.4,
      {
        root: [0, -0.3, 0.28],
        chest: [0.42, 0.54, 0],
        rightHand: [0.55, -0.06, 0.8],
        rightAim: [0.5, 0.16, 0.84],
      },
    ],
    [
      0.56,
      {
        rightHand: [0.46, -0.42, 0.3],
        hips: [0.12, -0.06, 0],
        leftFoot: [0.1, 0, 0.7, 0.05, 0],
        rightFoot: [0.14, 0, -0.42, 0.85, 0.7],
      },
    ],
  ]),
  // Both hands on the shaft, over the shoulder and down across. For staffs, and axes carried without a
  // shield.
  cleave: clip(1.08, [
    [0, { clasp: [1, 0.5] }],
    [
      0.15,
      {
        root: [0, -0.02, -0.15],
        hips: [-0.08, -0.7, 0],
        chest: [-0.22, -1.05, 0.12],
        rightHand: [0.34, 0.12, -0.02],
        rightElbow: [0.9, -0.1, -0.5],
        rightAim: [0.12, 0.72, -0.7],
        rightWrist: 0.3,
        leftElbow: [0.6, -0.7, 0.4],
        ...lunge.lift,
      },
    ],
    [0.21, { rightHand: [0.36, 0.34, 0.3], rightAim: [0.4, 0.95, -0.1], ...lunge.pass }],
    [
      0.27,
      {
        root: [0, -0.16, 0.12],
        hips: [0.16, -0.05, 0],
        chest: [0.34, 0.06, -0.02],
        rightHand: [0.02, -0.12, 0.8],
        rightElbow: [0.9, -0.3, 0],
        rightAim: [0.02, 0.4, 0.95],
        rightWrist: 0,
        ...lunge.land,
      },
    ],
    [
      0.38,
      {
        root: [0.02, -0.36, 0.24],
        hips: [0.3, 0.42, 0],
        chest: [0.74, 0.86, -0.08],
        rightHand: [-0.36, -0.56, 0.6],
        rightElbow: [0.8, 0.2, 0.5],
        rightAim: [-0.72, -0.34, 0.6],
        leftElbow: [0.8, 0, -0.5],
        ...lunge.hold,
      },
    ],
    [
      0.56,
      {
        root: [0.02, -0.32, 0.22],
        chest: [0.62, 0.7, -0.05],
        rightHand: [-0.3, -0.56, 0.58],
        rightAim: [-0.66, -0.1, 0.72],
      },
    ],
    [0.64, { hips: [0.22, 0.24, 0], clasp: [1, 0.5], ...lunge.hold }],
  ]),
  // Shoulder and shield driven into the target.
  bash: clip(0.8, [
    [
      0.14,
      {
        root: [0, -0.2, -0.1],
        hips: [0.1, -0.1, 0],
        chest: [0.2, 0.3, 0],
        leftHand: [0.1, -0.5, 0.1],
        leftElbow: [0.8, 0, -0.6],
        leftBack: [0.4, 0.1, 0.9],
        leftFoot: [0.05, 0, 0.2, 0.05, 0],
      },
    ],
    [0.2, { leftFoot: [0.05, 0.1, 0.4, 0.05, 0] }],
    [
      0.27,
      {
        root: [0, -0.28, 0.3],
        hips: [0.2, -0.5, 0],
        chest: [0.42, -0.92, -0.12],
        leftHand: [0.42, -0.1, 0.66],
        leftElbow: [0.7, -0.5, 0.3],
        leftBack: [0.8, 0.05, 0.6],
        rightHand: [0.6, -0.5, -0.5],
        leftFoot: [0.08, 0, 0.66, 0.05, 0],
      },
    ],
    [
      0.44,
      {
        root: [0, -0.27, 0.28],
        chest: [0.4, -0.9, -0.1],
        leftHand: [0.42, -0.14, 0.62],
        leftFoot: [0.08, 0, 0.66, 0.05, 0],
      },
    ],
  ]),
  // Both arms up, then the weapon and one knee drive into the ground.
  slam: clip(1.05, [
    [
      0.14,
      {
        root: [0, 0.02, -0.05],
        hips: [-0.1, -0.1, 0],
        chest: [-0.34, -0.1, 0],
        look: [-0.2, 0, 0],
        rightHand: [0.1, 0.9, 0.05],
        rightElbow: [0.9, 0.3, 0.2],
        rightAim: [0, 0.6, -0.8],
        leftHand: [0.25, 0.85, 0.1],
        leftElbow: [0.9, 0.3, 0.2],
        rightFoot: [0.12, 0.1, -0.05, 0.3, 0.3],
      },
    ],
    [
      0.27,
      {
        root: [0, -0.42, 0.06],
        hips: [0.4, 0, 0],
        chest: [1, 0, 0],
        look: [0.3, 0, 0],
        rightHand: [-0.05, -0.62, 0.7],
        rightElbow: [1, 0.1, 0],
        rightAim: [0, -0.25, 1],
        leftHand: [0.7, -0.5, 0.2],
        leftElbow: [0.8, 0.4, -0.4],
        rightFoot: [0.14, 0, -0.36, 0.3, 0.9],
        leftFoot: [0.12, 0, 0.36, 0.2, 0],
      },
    ],
    [
      0.52,
      {
        root: [0, -0.44, 0.06],
        hips: [0.4, 0, 0],
        chest: [0.96, 0, 0],
        look: [0.1, 0, 0],
        rightHand: [-0.05, -0.66, 0.64],
        rightAim: [0, -0.2, 1],
        rightFoot: [0.14, 0, -0.36, 0.3, 0.9],
        leftFoot: [0.12, 0, 0.36, 0.2, 0],
      },
    ],
  ]),
  // Weapon to the sky, chest out, head back.
  shout: clip(1.15, [
    [0, { root: [0, -0.12, 0] }],
    [
      0.2,
      {
        root: [0, -0.14, 0.02],
        hips: [-0.04, -0.1, 0],
        chest: [-0.2, -0.25, 0.05],
        look: [-0.36, 0.05, 0],
        shrug: 0.2,
        rightHand: [0.35, 0.92, 0.1],
        rightElbow: [0.8, 0.2, 0.2],
        rightAim: [0.12, 1, -0.1],
        leftHand: [0.62, -0.36, 0.16],
        leftElbow: [0.8, 0, -0.6],
        rightFoot: [0.18, 0, -0.18, 0.6, 0],
        leftFoot: [0.14, 0, 0.2, 0.2, 0],
      },
    ],
    [
      0.7,
      {
        chest: [-0.24, -0.2, 0.05],
        look: [-0.4, 0.05, 0],
        rightHand: [0.32, 0.94, 0.14],
        leftHand: [0.66, -0.3, 0.2],
      },
    ],
  ]),
  // The string is already at the cheek when time starts. It snaps away and the bow rolls forward.
  shot: clip(0.85, [
    [
      0,
      {
        root: draw.root,
        hips: draw.hips,
        chest: draw.chest,
        look: draw.look,
        rightHand: draw.rightHand,
        rightElbow: draw.rightElbow,
        rightAim: draw.rightAim,
        leftHand: draw.leftHand,
        leftElbow: draw.leftElbow,
        leftBack: draw.leftBack,
        rightFoot: draw.rightFoot,
        leftFoot: draw.leftFoot,
        cheek: 1,
      },
    ],
    [0.05, { cheek: 0.2 }],
    [
      0.09,
      {
        chest: [-0.03, 1.42, 0.05],
        rightHand: [0.955, 0.09, 0.25],
        rightAim: [0.2, 0.9, 0.4],
        leftHand: [0.62, 0.1, 0.1],
        leftElbow: [0.3, 0.1, 0.9],
        cheek: 0,
      },
    ],
    [
      0.2,
      {
        leftHand: [0.86, 0.02, -0.12],
        leftElbow: [0.2, -0.7, 0.6],
        rightAim: [0.45, 0.62, 0.62],
        rightHand: [0.95, 0.04, 0.28],
      },
    ],
    [
      0.42,
      {
        chest: [0.02, 1.32, 0.02],
        leftHand: [0.66, -0.34, -0.04],
        rightAim: [0.4, 0.72, 0.55],
        hips: draw.hips,
      },
    ],
    [0.5, { rightFoot: draw.rightFoot, leftFoot: draw.leftFoot, look: draw.look }],
  ]),
  // The left palm drives forward behind a long step and stays there while the spell flies. The other fist is
  // drawn back to the ribs.
  spell: clip(1, [
    [0.03, { leftFoot: [0.05, 0.1, 0.5, 0.05, -0.2], leftBack: [0.2, 0.9, -0.2] }],
    [
      0.09,
      {
        root: [0, -0.4, 0.15],
        hips: [0.14, -0.8, 0],
        chest: [0.28, -1.2, -0.06],
        look: [0.04, 0.05, 0],
        shrug: 0.1,
        leftHand: [0.86, 0.06, 0.46],
        leftElbow: [0.2, -0.95, -0.2],
        leftBack: [0.1, 1, -0.1],
        leftWrist: 1.15,
        rightHand: [0.5, -0.36, -0.3],
        rightElbow: [0.5, 0.2, -0.85],
        rightAim: [0.1, 0.98, -0.2],
        rightBack: [0.8, -0.3, 0.4],
        rightWrist: 0,
        leftFoot: [0.06, 0, 0.86, 0.05, 0],
        rightFoot: [0.12, 0, -0.44, 1.05, 0.42],
        clasp: [0, 0.6],
      },
    ],
    [
      0.55,
      {
        root: [0, -0.38, 0.14],
        hips: [0.14, -0.78, 0],
        chest: [0.26, -1.17, -0.05],
        look: [0.04, 0.05, 0],
        leftHand: [0.84, 0.04, 0.46],
        leftBack: [0.1, 1, -0.1],
        leftWrist: 1.05,
        rightHand: [0.5, -0.4, -0.28],
        leftFoot: [0.06, 0, 0.86, 0.05, 0],
        rightFoot: [0.12, 0, -0.44, 1.05, 0.42],
      },
    ],
  ]),
  // Orcs throw spells with their whole weight, arm first and chest low.
  hurl: clip(1.05, [
    [0.04, { leftFoot: [0.18, 0.08, 0.5, 0.05, -0.1] }],
    [
      0.1,
      {
        root: [0, -0.5, 0.2],
        hips: [0.24, -0.6, 0],
        chest: [0.5, -1.02, -0.12],
        look: [0.05, 0, 0],
        leftHand: [0.86, 0.1, 0.48],
        leftElbow: [0.6, -0.7, 0],
        leftBack: [0.2, 1, 0],
        leftWrist: 1.1,
        rightHand: [0.66, -0.3, -0.4],
        rightElbow: [0.4, 0.5, -0.75],
        rightAim: [0.2, 0.95, -0.2],
        rightBack: [0.8, 0.4, 0.3],
        rightWrist: 0,
        leftFoot: [0.2, 0, 0.9, 0.1, 0],
        rightFoot: [0.28, 0, -0.62, 0.9, 0.6],
        clasp: [0, 0.6],
      },
    ],
    [
      0.6,
      {
        root: [0, -0.48, 0.19],
        hips: [0.24, -0.58, 0],
        chest: [0.46, -1, -0.1],
        leftHand: [0.84, 0.08, 0.48],
        rightHand: [0.66, -0.34, -0.38],
        leftFoot: [0.2, 0, 0.9, 0.1, 0],
        rightFoot: [0.28, 0, -0.62, 0.9, 0.6],
      },
    ],
  ]),
  // A quick throw from the right shoulder, for the small spells between the great ones.
  bolt: clip(0.85, [
    [
      0.09,
      {
        root: [0, -0.32, 0.2],
        hips: [0.14, -0.1, 0],
        chest: [0.3, 0.3, 0],
        look: [0.03, 0, 0],
        rightHand: [0.02, 0.04, 0.95],
        rightElbow: [0.7, -0.7, 0],
        rightBack: [0.1, 1, -0.1],
        rightWrist: 1.05,
        leftHand: [0.5, -0.44, -0.3],
        leftElbow: [0.5, 0.2, -0.85],
        leftBack: [0.8, -0.2, 0.4],
        leftWrist: 0,
        leftFoot: [0.06, 0, 0.68, 0.05, 0],
        rightFoot: [0.14, 0, -0.36, 0.95, 0.4],
        clasp: [0, 0.6],
      },
    ],
    [
      0.36,
      {
        root: [0, -0.3, 0.19],
        hips: [0.14, -0.12, 0],
        chest: [0.28, 0.24, 0],
        rightHand: [0.04, 0, 0.93],
        rightWrist: 0.95,
        leftHand: [0.5, -0.48, -0.26],
        leftFoot: [0.06, 0, 0.68, 0.05, 0],
        rightFoot: [0.14, 0, -0.36, 0.95, 0.4],
      },
    ],
  ]),
  // The same with a staff or a mace already in hand: a jab with its head.
  jab: clip(0.85, [
    [0, { root: [0, -0.12, -0.04], hips: [0.06, -0.6, 0], chest: [0.06, -0.95, 0.04] }],
    [
      0.08,
      {
        root: [0, -0.3, 0.2],
        hips: [0.1, -0.1, 0],
        chest: [0.3, -0.06, 0],
        rightHand: [0.02, -0.12, 0.8],
        rightElbow: [0.9, -0.4, 0],
        rightAim: [-0.06, 0.42, 0.95],
        leftElbow: [0.8, -0.6, 0.1],
        leftFoot: [0.06, 0, 0.66, 0.05, 0],
      },
    ],
    [
      0.36,
      {
        root: [0, -0.28, 0.19],
        hips: [0.1, -0.12, 0],
        chest: [0.28, -0.08, 0],
        rightHand: [0.02, -0.16, 0.78],
        rightAim: [-0.06, 0.5, 0.9],
        leftFoot: [0.06, 0, 0.66, 0.05, 0],
      },
    ],
  ]),
  // Both hands lift the light, then open.
  bless: clip(1.15, [
    [
      0.12,
      {
        root: [0, -0.03, 0.02],
        hips: [0, -0.1, 0],
        chest: [-0.14, -0.12, 0],
        look: [-0.3, 0, 0],
        shrug: 0.15,
        rightHand: [0.2, 0.72, 0.42],
        rightElbow: [0.9, -0.3, 0.2],
        rightAim: [0.12, 1, 0.1],
        leftHand: [0.2, 0.74, 0.42],
        leftElbow: [0.9, -0.3, 0.2],
        leftBack: [0.2, -0.2, 1],
        leftWrist: 0.4,
        rightFoot: [0.08, 0, -0.14, 0.5, 0.1],
        leftFoot: [0.05, 0, 0.14, 0.15, 0],
        clasp: [0, 0.6],
      },
    ],
    [
      0.6,
      {
        root: [0, -0.04, 0.02],
        chest: [-0.12, -0.08, 0],
        look: [-0.2, 0, 0],
        rightHand: [0.7, 0.42, 0.36],
        rightAim: [0.2, 1, 0.1],
        leftHand: [0.72, 0.4, 0.38],
        leftBack: [0.4, -0.8, 0.3],
        rightFoot: [0.08, 0, -0.14, 0.5, 0.1],
        leftFoot: [0.05, 0, 0.14, 0.15, 0],
      },
    ],
  ]),
  // One wave of a channelled spell: the hands gather overhead and cast it down.
  pulse: clip(0.62, [
    [
      0,
      {
        root: [0, -0.04, 0],
        chest: [-0.12, -0.3, 0],
        look: [-0.16, 0, 0],
        rightHand: [0.3, 0.7, 0.42],
        rightElbow: [0.9, -0.2, 0.2],
        leftHand: [0.3, 0.72, 0.42],
        leftElbow: [0.9, -0.2, 0.2],
        leftBack: [0.3, 0.3, -0.9],
        clasp: [0, 0.6],
      },
    ],
    [
      0.13,
      {
        root: [0, -0.15, 0.04],
        chest: [0.26, -0.36, 0],
        look: [0.04, 0, 0],
        rightHand: [0.36, 0.02, 0.82],
        rightElbow: [0.8, -0.5, 0],
        rightAim: [0.1, 0.9, 0.4],
        leftHand: [0.34, 0.02, 0.84],
        leftElbow: [0.8, -0.5, 0],
        leftBack: [0, 1, 0.1],
        leftWrist: 0.9,
      },
    ],
    [0.3, { chest: [0.24, -0.34, 0], leftHand: [0.36, 0, 0.8], rightHand: [0.38, 0, 0.78] }],
  ]),
  // Power thrown out in a ring: arms sweep down and wide from a crouch.
  nova: clip(1, [
    [
      0,
      { root: [0, -0.1, 0], chest: [-0.05, -0.2, 0], rightHand: [0.3, 0.6, 0.4], leftHand: [0.3, 0.6, 0.4] },
    ],
    [
      0.11,
      {
        root: [0, -0.28, 0.02],
        hips: [0.16, -0.1, 0],
        chest: [0.4, -0.1, 0],
        look: [0.05, 0, 0],
        rightHand: [0.86, -0.36, 0.2],
        rightElbow: [0.6, 0.4, -0.6],
        rightAim: [0.4, 0.9, 0],
        leftHand: [0.86, -0.36, 0.2],
        leftElbow: [0.6, 0.4, -0.6],
        leftBack: [0.2, 1, 0],
        leftWrist: 0.8,
        rightFoot: [0.2, 0, -0.16, 0.6, 0.05],
        leftFoot: [0.18, 0, 0.18, 0.3, 0],
        clasp: [0, 0.6],
      },
    ],
    [
      0.5,
      {
        root: [0, -0.27, 0.02],
        chest: [0.36, -0.1, 0],
        rightHand: [0.86, -0.3, 0.22],
        leftHand: [0.86, -0.3, 0.22],
        leftWrist: 0.7,
        rightFoot: [0.2, 0, -0.16, 0.6, 0.05],
        leftFoot: [0.18, 0, 0.18, 0.3, 0],
      },
    ],
  ]),
};
// Which blows each race favours with a weapon in one hand, in the order they come round.
export const blows = [
  ['slash', 'backhand', 'thrust'],
  ['sweep', 'thrust', 'backhand'],
  ['hew', 'sweep', 'backhand'],
  ['chop', 'slash', 'backhand'],
];
// Acts that need the weapon in hand. Everything else is done with empty hands.
export const wielded = new Set([
  ...['slash', 'chop', 'hew', 'sweep', 'backhand', 'thrust', 'cleave'],
  ...['bash', 'slam', 'shout', 'shot', 'jab'],
]);
// The blow or gesture that suits each ability in abilities.js. Anything missing is an ordinary attack.
const suits = {
  chop: ['strike', 'sunder'],
  bash: ['charge', 'bash'],
  sweep: ['rend', 'round'],
  shout: ['wind', 'wall', 'rapid', 'colours', 'oath', 'whistle', 'quarry'],
  slam: ['thunder'],
  slash: ['execute'],
  bless: ['mend', 'barrier', 'restore', 'ward', 'renew', 'bless', 'surge', 'moonlight', 'choir', 'seconddawn'],
  nova: ['trap', 'nova'],
  spell: ['firebolt', 'hex', 'sunray', 'word', 'creep'],
  hurl: ['blast', 'hammer', 'lance', 'answer', 'skysteel'],
  bolt: ['counter'],
  pulse: ['starfall', 'hallow', 'comet', 'noon', 'wings'],
};
export const gestures = {};
for (const [act, skills] of Object.entries(suits)) for (const id of skills) gestures[id] = act;

// ——— Whole-body moments ———
// Off the ground, by share of the leap: push off, tuck, reach for the landing.
export const leaping = clip(1, [
  [
    0,
    {
      root: [0, 0, 0],
      hips: [0.1, 0, 0],
      chest: [0.2, 0.1, 0],
      look: [-0.1, 0, 0],
      rightFoot: [0.02, 0.02, -0.24, 0.1, 0.9],
      leftFoot: [0.02, 0.14, 0.16, 0.1, 0.4],
      rightHand: [0.42, -0.5, 0.45],
      rightElbow: [0.7, -0.2, -0.7],
      leftHand: [0.42, -0.5, 0.45],
      leftElbow: [0.7, -0.2, -0.7],
    },
  ],
  [
    0.35,
    {
      root: [0, 0.02, 0],
      hips: [0.06, 0, 0],
      chest: [0.12, 0, 0],
      look: [0.05, 0, 0],
      rightFoot: [0.06, 0.24, -0.34, 0.15, 1.1],
      leftFoot: [0.06, 0.34, 0.2, 0.1, 0.35],
      rightHand: [0.76, -0.12, 0.1],
      rightElbow: [0.5, -0.4, -0.75],
      leftHand: [0.76, -0.08, 0.14],
      leftElbow: [0.5, -0.4, -0.75],
    },
  ],
  [
    1,
    {
      root: [0, -0.04, 0],
      hips: [0.06, 0, 0],
      chest: [0.2, 0, 0],
      look: [0.12, 0, 0],
      rightFoot: [0.06, 0, -0.1, 0.2, 0.2],
      leftFoot: [0.06, 0, 0.16, 0.1, 0.1],
      rightHand: [0.72, -0.3, 0.1],
      leftHand: [0.72, -0.3, 0.14],
    },
  ],
]);
// By share of the fall. Forward: struck, stagger, knees give way, then down on the face with the head
// turned aside.
const forward = clip(1, [
  [0, { cling: 0 }],
  [
    0.13,
    {
      root: [-0.03, -0.1, -0.12],
      hips: [-0.1, -0.12, 0.06],
      chest: [-0.36, 0.22, 0.18],
      look: [-0.5, 0.3, 0.2],
      rightFoot: [0.12, 0, -0.22, 0.5, 0],
      leftFoot: [0.08, 0, 0.12, 0.2, 0],
      rightHand: [0.6, -0.36, 0.3],
      rightElbow: [0.6, -0.4, -0.6],
      rightAim: [0.4, 0.6, 0.6],
      leftHand: [0.1, -0.35, 0.52],
      leftElbow: [0.8, -0.5, -0.3],
      clasp: [0, 0.6],
      cheek: 0,
    },
  ],
  [
    0.32,
    {
      root: [0.04, -0.22, 0.04],
      hips: [0.16, 0.12, -0.06],
      chest: [0.36, -0.12, -0.14],
      look: [0.4, -0.1, -0.1],
      rightFoot: [0.12, 0, -0.26, 0.4, 0.4],
      leftFoot: [0.08, 0, 0.18, 0.25, 0],
    },
  ],
  // On both knees, swaying.
  [
    0.52,
    {
      root: [0, -0.52, 0.06],
      hips: [0.02, 0.05, 0],
      chest: [0.1, 0.1, 0.1],
      look: [0.45, 0.15, 0.16],
      rightFoot: [0.06, 0, -0.42, 0.1, 1.35],
      leftFoot: [0.06, 0, -0.38, 0.1, 1.35],
      rightHand: [0.44, -0.74, 0.16],
      rightElbow: [0.6, 0, -0.8],
      rightAim: [0.3, -0.1, 1],
      leftHand: [0.34, -0.8, 0.14],
      leftElbow: [0.6, 0, -0.8],
      leftBack: [1, 0, 0.2],
      cling: 0.2,
    },
  ],
  [
    0.64,
    {
      root: [0, -0.53, 0.12],
      hips: [0.24, 0.05, 0],
      chest: [0.42, 0.1, 0.1],
      rightHand: [0.6, -0.3, 0.6],
      leftHand: [0.5, -0.4, 0.6],
    },
  ],
  // Flat. The code keeps the belly on the ground and lays the blade beside it.
  [
    0.9,
    {
      root: [0.02, -1.1, 0.42],
      hips: [1.5, 0.05, 0],
      chest: [1.53, 0.12, 0],
      look: [1.5, 1.05, 0],
      rightFoot: [0.08, 0.06, -0.98, 0.35, 1.9],
      leftFoot: [0.2, 0.06, -0.86, 0.6, 1.9],
      rightHand: [0.62, 0.7, 0.1],
      rightElbow: [0.9, -0.3, 0.1],
      rightAim: [0.5, 0.85, 0.06],
      leftHand: [0.76, -0.34, 0.12],
      leftElbow: [0.7, 0.7, 0.05],
      leftBack: [0, 0.1, -1],
      leftWrist: 0,
      cling: 1,
    },
  ],
  [
    1,
    {
      root: [0.02, -1.1, 0.42],
      hips: [1.55, 0.05, 0],
      chest: [1.55, 0.12, 0],
      look: [1.52, 1.1, 0],
      cling: 1,
    },
  ],
]);

// Backward: knocked off balance, a step to save it, the seat hits first and the arms fly out.
const backward = clip(1, [
  [0, { cling: 0 }],
  [
    0.13,
    {
      root: [0.03, -0.08, 0.05],
      hips: [0.16, 0.1, 0],
      chest: [0.4, 0.2, -0.12],
      look: [0.5, 0.1, 0],
      rightFoot: [0.12, 0, -0.2, 0.5, 0],
      leftFoot: [0.08, 0, 0.14, 0.2, 0],
      rightHand: [0.3, -0.6, 0.4],
      rightElbow: [0.8, 0, -0.6],
      rightAim: [0.3, 0, 1],
      leftHand: [-0.1, -0.4, 0.4],
      leftElbow: [0.9, -0.2, -0.3],
      clasp: [0, 0.6],
      cheek: 0,
    },
  ],
  [
    0.34,
    {
      root: [-0.03, -0.2, -0.16],
      hips: [-0.2, -0.1, 0.05],
      chest: [-0.44, -0.2, 0.14],
      look: [-0.5, -0.1, 0.1],
      rightFoot: [0.16, 0, -0.34, 0.5, 0.2],
      leftFoot: [0.1, 0, 0.12, 0.2, -0.1],
      rightHand: [0.8, 0.1, 0.2],
      rightElbow: [0.5, -0.6, -0.4],
      rightAim: [0.5, 0.7, 0.2],
      leftHand: [0.8, 0.05, 0.3],
      leftElbow: [0.5, -0.6, -0.4],
      cling: 0.2,
    },
  ],
  [
    0.58,
    {
      root: [-0.02, -0.92, -0.42],
      hips: [-0.62, 0, 0],
      chest: [-0.52, 0.05, 0.05],
      look: [-0.1, 0.1, 0],
      rightFoot: [0.16, 0, -0.06, 0.4, 0],
      leftFoot: [0.12, 0, 0.3, 0.3, -0.3],
      rightHand: [0.7, -0.3, 0.3],
      leftHand: [0.7, -0.3, 0.3],
    },
  ],
  // The code keeps the back on the ground.
  [
    0.86,
    {
      root: [0, -1.1, -0.46],
      hips: [-1.5, 0, 0],
      chest: [-1.52, 0, 0],
      look: [-1.42, 0.75, 0],
      rightFoot: [0.2, 0, 0.02, 0.5, 0],
      leftFoot: [0.24, 0, 0.52, 0.5, -1.1],
      rightHand: [0.86, 0.3, -0.08],
      rightElbow: [0.2, -0.9, -0.1],
      rightAim: [0.72, 0.66, -0.06],
      leftHand: [0.84, -0.4, -0.06],
      leftElbow: [0.2, 0.9, -0.1],
      leftBack: [-0.1, 0.1, -1],
      leftWrist: 0,
      cling: 1,
    },
  ],
  [
    1,
    { root: [0, -1.1, -0.46], hips: [-1.54, 0, 0], chest: [-1.55, 0, 0], look: [-1.45, 0.85, 0], cling: 1 },
  ],
]);
export const dying = { forward, backward };

const seated = {
  hips: [0.04, 0, 0],
  chest: [0.14, 0, 0],
  look: [0.02, 0, 0],
  rightFoot: [0.42, 0.2, 0.2, 0.5, -0.1],
  leftFoot: [0.42, 0.2, 0.2, 0.5, -0.1],
  rightHand: [0.02, -0.58, 0.5],
  rightElbow: [0.75, -0.5, -0.45],
  rightAim: [0.34, 0.7, 0.62],
  leftHand: [0, -0.52, 0.54],
  leftElbow: [0.75, -0.5, -0.45],
  leftBack: [0.8, 0.5, 0.3],
};
// Poses held for as long as the mood lasts.
export const tasks = {
  // Deep in the saddle, knees bent, reins in front of the belt.
  ride: pose(down, seated),
  // Cross-legged beside a meal.
  sit: pose(down, {
    root: [0, -1.1, -0.1],
    hips: [-0.14, 0, 0],
    chest: [0.2, 0.05, 0],
    look: [0.14, 0, 0],
    rightFoot: [-0.12, -0.13, 0.5, 1.15, 0.2],
    leftFoot: [-0.1, -0.13, 0.36, 1.2, 0.2],
    rightHand: [0.3, -0.62, 0.42],
    rightElbow: [0.9, -0.3, -0.3],
    rightAim: [0.5, 0.05, 0.85],
    leftHand: [0.06, -0.5, 0.5],
    leftElbow: [0.9, -0.4, 0],
    leftBack: [0.9, 0.3, 0.2],
    leftWrist: 0.2,
  }),
  // One knee down, both hands busy with whatever grows or lies there.
  kneel: pose(down, {
    root: [0, -0.5, 0.02],
    hips: [0.3, -0.12, 0],
    chest: [0.78, -0.1, 0],
    look: [0.7, 0.05, 0],
    rightFoot: [0.08, 0, -0.42, 0.15, 1.2],
    leftFoot: [0.08, 0, 0.32, 0.15, 0],
    rightHand: [0.24, -0.72, 0.36],
    rightElbow: [0.9, 0, -0.5],
    rightAim: [0.8, 0.1, 0.5],
    leftHand: [-0.06, -0.68, 0.6],
    leftElbow: [0.9, 0.1, -0.3],
    leftBack: [0.3, 0.9, 0.2],
    leftWrist: -0.1,
  }),
  // The weapon serves as a rod: angled over the water, watched closely.
  fish: pose(down, {
    root: [0, -0.07, 0],
    hips: [0.02, -0.25, 0],
    chest: [0.1, -0.35, 0],
    look: [0.24, 0.02, 0],
    rightHand: [0.08, -0.52, 0.5],
    rightElbow: [0.85, -0.4, -0.4],
    rightAim: [-0.3, 0.5, 0.82],
    leftHand: [-0.05, -0.42, 0.6],
    leftElbow: [0.85, -0.5, -0.2],
    leftBack: [0.6, 0.4, 0.6],
    rightFoot: [0.09, 0, -0.16, 0.6, 0],
    leftFoot: [0.05, 0, 0.17, 0.15, 0],
    clasp: [1, 0.3],
  }),
  // Stunned: folded over, arms loose, head rolling.
  daze: pose(down, {
    root: [0, -0.1, 0],
    hips: [0.1, 0, 0],
    chest: [0.4, 0, 0],
    look: [0.5, 0, 0.1],
    rightHand: [0.26, -0.84, 0.34],
    rightElbow: [0.8, 0, -0.6],
    rightAim: [0.2, -0.2, 1],
    leftHand: [0.26, -0.84, 0.3],
    rightFoot: [0.12, 0, -0.1, 0.5, 0],
    leftFoot: [0.1, 0, 0.12, 0.3, 0],
  }),
};
