// How people work: the poses of the upper half, and the rhythm of the hands. motion.js mixes them in.
import { bones } from './attire.js';
import { at, pose } from './moves.js';

const smoothstep = (x, from, to) => {
  const t = Math.max(0, Math.min(1, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

// What the upper half does while somebody is at work, sitting or standing. The things in their hands are those of
// handiwork.js; whatever takes both hangs where these poses bring the hands together. For the works in `joint` the
// hands are told from the middle of the body and not from the shoulders, or broad people would miss their bowl.
const near = {
  chest: [0.1, 0, 0],
  look: [0.38, 0.06, 0],
  leftHand: [0.2, -0.6, 0.58],
  leftElbow: [0.9, -0.4, -0.2],
  leftBack: [0.5, -0.8, 0.2],
  leftWrist: 0.1,
  rightElbow: [0.9, -0.35, -0.3],
  clasp: [0, 0],
  cling: 1,
};
const joint = new Set(['strike', 'stir', 'write', 'read', 'stitch', 'play', 'carry']);
export const works = {
  strike: pose(near, { leftHand: [0.1, -0.6, 0.56], rightHand: [0.06, -0.24, 0.6], rightAim: [-0.3, 0.6, 0.72] }),
  stir: pose(near, { rightHand: [0.02, -0.22, 0.6], rightAim: [-0.08, -0.95, 0.12] }),
  write: pose(near, { leftHand: [0.2, -0.62, 0.62], rightHand: [0.1, -0.34, 0.6], rightAim: [0.35, 0.8, -0.45] }),
  read: pose(near, {
    leftHand: [0.24, -0.56, 0.62], rightHand: [0.24, -0.56, 0.62], rightAim: [-0.2, 0.75, 0.6],
    rightElbow: [0.8, -0.5, -0.2], look: [0.36, 0, 0],
  }),
  stitch: pose(near, { rightHand: [0.1, -0.4, 0.62], rightAim: [-0.6, -0.1, 0.78], look: [0.45, 0, 0] }),
  play: pose(near, {
    chest: [0.06, -0.12, 0.05], look: [0.24, 0.24, 0.08], rightHand: [0.16, -0.5, 0.56], rightAim: [-0.7, -0.55, 0.45],
    leftHand: [0.7, -0.26, 0.6], leftBack: [0.3, -0.3, 0.9], leftElbow: [0.7, -0.7, 0],
  }),
  carry: pose(near, {
    chest: [-0.04, 0, 0], look: [0.05, 0, 0], leftHand: [0.3, -0.62, 0.6], rightHand: [0.3, -0.62, 0.6],
    rightAim: [-0.4, 0.2, 0.9], leftBack: [0.9, -0.3, 0.2],
  }),
  drink: pose(near, {
    chest: [0.04, 0.05, 0], look: [0.04, 0.12, 0], rightHand: [-0.1, -0.46, 0.58], rightAim: [0, 1, 0.05],
    leftHand: [0.24, -0.84, 0.22], leftBack: [0.9, 0.2, 0.3],
  }),
  // Both hands on the handle, the lower one leading.
  sweep: pose(near, {
    chest: [0.24, 0.1, 0], look: [0.3, 0, 0], rightHand: [-0.05, -0.38, 0.44], rightAim: [-0.32, -0.84, 0.44],
    rightElbow: [0.8, 0.1, -0.5], leftBack: [0.6, 0.6, 0.4], clasp: [1, 0.62], cling: 0.4,
  }),
  fetch: pose(near, {
    chest: [0.03, 0, 0.09], look: [0.03, 0.1, -0.06], rightHand: [0.24, -0.95, 0.08], rightAim: [0, 1, 0],
    leftHand: [0.42, -0.82, 0.12], leftBack: [0.95, 0, 0.1], cling: 0,
  }),
  // A rod over the water, or a pipe with glass at its end.
  dip: pose(near, {
    chest: [0.1, -0.25, 0], look: [0.2, 0.05, 0], rightHand: [0.08, -0.52, 0.5], rightElbow: [0.85, -0.4, -0.4],
    rightAim: [-0.2, 0.3, 0.93], leftBack: [0.6, 0.4, 0.6], clasp: [1, 0.3], cling: 0.4,
  }),
  // A long handle planted on the ground, one hand high on it, the other at the belt.
  lean: pose(near, {
    chest: [0.03, -0.06, -0.05], look: [0.02, 0.1, 0.03], rightHand: [0.24, -0.3, 0.52], rightAim: [0.06, 1, 0.1],
    rightElbow: [0.7, -0.7, 0], leftHand: [0.2, -0.8, 0.12], leftElbow: [1, 0, -0.5], leftBack: [0.8, 0.2, 0.5], cling: 0,
  }),
};

// The pose of a work for shoulders as wide as these.
const grasps = new WeakMap();
export function grasp(model, work) {
  if (!joint.has(work)) return works[work];
  const { geometry } = model.userData.body;
  if (!grasps.has(geometry)) grasps.set(geometry, {});
  const own = grasps.get(geometry);
  if (own[work]) return own[work];
  const { rig } = model.userData,
    wide = Math.abs([bones.clavicle, bones.arm].reduce((x, bone) => x + rig[bone[1]].userData.rest.x, 0)),
    long = rig[bones.fore[1]].userData.rest.length() + rig[bones.hand[1]].userData.rest.length();
  own[work] = Float64Array.from(works[work]);
  for (const name of ['leftHand', 'rightHand']) {
    const from = at[name],
      [x, y, z, far] = own[work].slice(from, from + 4),
      reach = [x * far - wide / long, y * far, z * far],
      whole = Math.hypot(...reach);
    own[work].set([...reach.map((v) => v / whole), whole], from);
  }
  return own[work];
}
// The rhythm of every work of moves.js.
const beat = (life, pace, sharp = 3) => Math.max(0, Math.sin(life * pace)) ** sharp;
// `add` moves one number of the pose a little.
export const toil = (add, work, life) => {
  // Now and then one looks up from what he does.
  const up = smoothstep(Math.sin(life * 0.31), 0.72, 0.95);
  if (work !== 'lean' && work !== 'fetch' && work !== 'carry') {
    add('look', 0, -0.32 * up);
    add('look', 1, 0.35 * up * Math.sign(Math.sin(life * 0.155)));
  }
  if (work === 'strike') {
    // Three blows, and a look at what has become of it.
    const blow = Math.sin(life * 1.1) > -0.4 ? Math.sin(life * 6.6) : 0.3,
      lift = Math.max(0, blow),
      hit = Math.max(0, -blow);
    add('rightHand', 1, 0.34 * lift - 0.14 * hit);
    add('rightAim', 1, 0.7 * lift - 0.62 * hit);
    add('chest', 0, 0.05 * hit - 0.03 * lift);
    add('shrug', 0, 0.05 * lift);
  } else if (work === 'stir') {
    const a = life * 3.1;
    add('rightHand', 0, 0.07 * Math.sin(a));
    add('rightHand', 2, 0.06 * Math.cos(a));
    add('rightAim', 0, 0.16 * Math.sin(a + 0.4));
    add('rightAim', 2, 0.16 * Math.cos(a + 0.4));
    add('chest', 1, 0.03 * Math.sin(a));
  } else if (work === 'write') {
    const line = (life * 0.35) % 1;
    add('rightHand', 0, 0.1 * (line - 0.5));
    add('rightHand', 1, 0.012 * Math.sin(life * 13) * (1 - up));
    add('rightAim', 0, 0.14 * Math.sin(life * 11) * (1 - up));
  } else if (work === 'read') {
    // A page is turned.
    const turn = beat(life, 0.55, 8);
    add('rightHand', 0, -0.2 * turn);
    add('rightHand', 1, 0.14 * turn);
    add('look', 1, 0.1 * Math.sin(life * 1.7));
  } else if (work === 'stitch') {
    // The needle goes in, and the thread is drawn out to the side.
    const pull = 0.5 - 0.5 * Math.cos(life * 2.3);
    add('rightHand', 0, 0.3 * pull);
    add('rightHand', 1, 0.2 * pull);
    add('rightAim', 0, 0.5 * pull);
  } else if (work === 'drink') {
    const sip = smoothstep(Math.sin(life * 0.62), 0.55, 0.9);
    add('rightHand', 0, -0.2 * sip);
    add('rightHand', 1, 0.62 * sip);
    add('rightAim', 2, -0.7 * sip);
    add('look', 0, -0.16 * sip);
  } else if (work === 'play') {
    add('rightHand', 1, 0.035 * Math.sin(life * 9));
    add('rightAim', 1, 0.22 * Math.sin(life * 9));
    add('leftHand', 1, 0.05 * Math.round(Math.sin(life * 1.3) * 2));
    add('look', 2, 0.08 * Math.sin(life * 2.2));
    add('chest', 2, 0.04 * Math.sin(life * 2.2 - 0.4));
  } else if (work === 'sweep') {
    const a = Math.sin(life * 2.4);
    add('chest', 1, 0.24 * a);
    add('rightAim', 0, 0.34 * a);
    add('rightAim', 2, 0.1 * Math.cos(life * 2.4));
    add('rightHand', 0, 0.06 * a);
  } else if (work === 'dip') {
    add('rightHand', 1, 0.03 * Math.sin(life * 1.3));
    add('rightAim', 1, 0.06 * Math.sin(life * 1.3 - 0.6));
  } else if (work === 'carry') {
    add('rightHand', 1, 0.02 * Math.sin(life * 1.4));
    add('leftHand', 1, 0.02 * Math.sin(life * 1.4));
    add('look', 0, 0.3 * up);
  } else {
    // Whoever leans on a handle looks about.
    add('look', 1, 0.4 * Math.sin(life * 0.37) * smoothstep(Math.sin(life * 0.23), 0, 0.6));
  }
};
