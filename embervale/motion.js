import * as T from './lib/three.module.min.js';
import { bones, joints } from './attire.js';
import {
  acts,
  at,
  blows,
  dying,
  leaping,
  lower,
  manners,
  play,
  size,
  stances,
  tasks,
  wielded,
} from './moves.js';
import { burden } from './baggage.js';
import { backing, flow, hangOn, put, spot, tailored } from './mantle.js';
import { contacts, drop, hands, lowest, rest as settle } from './fallen.js';
import { drape } from './drapery.js';

// Choreography for people. moves.js says where hands, feet and spine should be. This file blends those poses,
// plants the feet, then bends every joint to match. attire.js explains the bones.
//
// Nothing here knows how tall anybody is. Lengths come from each bone's resting offset, `bone.userData.rest`,
// and from the sculpted body itself, so any build walks, swings and falls correctly.
//
// Whoever draws the actor may set these moods on its userData. Left alone, it is calm and runs at a hero's
// pace.
//   alert     true in a fight: feet wide, weapon ready. Otherwise weapon and shield hang on the back
//   drawn     true or false to hold or stow the weapon whatever the mood
//   flinch    seconds since the last hit landed
//   fall      0 standing to 1 dead on the ground. It alone drives a death, even if time stands still
//   sprawl    true to fall on the back instead of the face. Dwarven warriors do unless told otherwise
//   speed     metres a second over the ground. Slow movers walk, quick ones run, and the stride always fits
//   course    where it is heading, against the way it faces: 0 ahead, ±π backward
//   heading   which way it faces in the world. Feet stay planted while the body turns, and step to catch up
//   gaze      how far to the left it looks, in radians
//   leap      0 to 1 through a jump
//   act       which blow or spell from moves.js the current strike is. 'blow' takes the next weapon stroke in
//             turn, and empty picks whatever suits the actor's class
//   task      what it is busy with: 'sit', 'kneel', 'fish' or 'daze'
//   tug       true while a fish pulls on the line
//   talk      true while speaking
//   saddle    the mount's back: how far it has risen, and how far it tips forward

// All timing lives here, in seconds. The game's view and effects read it too.
export const strikeTime = 1.15; // the longest blow, from the first move back to rest
export const contact = [0.27, 0.205, 0.205, 0.205]; // when the blow of each class lands
export const windUp = 0.3; // a blow that is seen coming may start this much before time nought
export const flinchTime = 0.5; // the recoil from a hit
export const fallTime = 1.25; // from standing to flat on the ground
// How quickly one mood gives way to another, per second.
const haste = { go: 9, ready: 7, raise: 9, air: 16, gait: 5, speed: 9, sit: 6, kneel: 8, fish: 6, daze: 8, talk: 5 }; // prettier-ignore

const { clamp, lerp, smoothstep } = T.MathUtils;
const tau = Math.PI * 2;
const bump = (n) => (n > 0 && n < 1 ? Math.sin(Math.PI * n) : 0);
const wrap = (angle) => angle - tau * Math.round(angle / tau);
const length = (bone) => bone.userData.rest.length();

// ——— Stride ———
// One full cycle, in seconds, for a speed in leg lengths a second. Short legs hurry and long ones lope.
const walkCycle = (v) => 0.8 / v + 0.52;
const runCycle = (v, tempo) => (0.65 * (5.94 / Math.max(2, v)) ** 0.32) / tempo;
const heroSpeed = 6;
const legs = manners.map((_, race) => {
  const rest = joints(race),
    span = (a, b) => Math.hypot(...rest[a].map((n, i) => n - rest[b][i]));
  return span(bones.leg[1], bones.shin[1]) + span(bones.shin[1], bones.foot[1]);
});
// Each race's gait at a hero's run, in radians a second: 2π is two steps.
export const paces = manners.map(({ run }, race) => tau / runCycle(heroSpeed / legs[race], run.tempo));

// Eased segments through [time, value] pairs.
function keys(u, list) {
  let i = 0;
  while (i < list.length - 2 && u > list[i + 1][0]) i++;
  const [a, b] = [list[i], list[i + 1]];
  return lerp(a[1], b[1], smoothstep(u, a[0], b[0]));
}
const kicks = {
  // Height of the foot through its swing, and how far it tips: toes down behind, heel first in front.
  run: { lift: [[0, 0], [0.14, 0.21], [0.38, 0.49], [0.72, 0.23], [1, 0]], tip: [[0, 0.95], [0.24, 1.5], [0.62, 0.5], [0.92, -0.28], [1, -0.28]] }, // prettier-ignore
  walk: { lift: [[0, 0], [0.35, 0.1], [0.75, 0.05], [1, 0]], tip: [[0, 0.62], [0.16, 0.8], [0.6, 0.1], [0.9, -0.36], [1, -0.36]] }, // prettier-ignore
};
const foot = { ahead: 0, up: 0, tip: 0 };
// One foot at `p`, 0 to 1 through its cycle. It lands heel first, travels back exactly as fast as the ground,
// and peels off its toes. `share` is the part of the cycle spent on the ground, `reach` the distance
// covered then.
function step(p, share, reach, cycle, shape, height, lead) {
  if (p < share) {
    const s = p / share;
    foot.ahead = lead + reach * (0.5 - s);
    foot.up = 0;
    const off = shape.tip[0][1],
      land = shape.tip.at(-1)[1];
    foot.tip = land * (1 - smoothstep(s, 0, 0.2)) + off * smoothstep(s, 0.45, 1.12) * 1.06;
    return foot;
  }
  const q = (p - share) / (1 - share),
    // Leave and meet the ground at its own speed, or a little less so the foot does not trail too far.
    drift = -0.88 * cycle * (1 - share),
    r = 1 - q;
  foot.ahead =
    lead +
    reach * (q * q * (3 - 2 * q) - 0.5) +
    drift * (q * r * r - q * q * r);
  foot.up = height * keys(q, shape.lift);
  foot.tip = keys(q, shape.tip);
  return foot;
}
// Arms swing through three places: behind, beside and in front. Listed as directions and distances like
// every hand.
const through = (back, side, front) =>
  [back, side, front].map((v) => {
    const far = Math.hypot(...v);
    return [...v.map((n) => n / far), far];
  });
const armSwings = {
  run: through([0.36, -0.6, -0.44], [0.3, -0.74, 0.12], [-0.12, -0.42, 0.58]),
  // A hand with a weapon swings less, and a shield stays beside the body with its face outward.
  laden: through([0.42, -0.62, -0.3], [0.32, -0.74, 0.1], [0.04, -0.56, 0.5]),
  shield: through([0.6, -0.66, -0.26], [0.56, -0.72, 0.02], [0.5, -0.7, 0.26]),
  walk: through([0.3, -0.84, -0.3], [0.24, -0.92, 0.08], [0.12, -0.84, 0.36]),
};
const swingElbow = [
  [0.55, 0.2, -0.9],
  [0.6, -0.3, -0.75],
];
const swingArm = (out, from, name, a, weight) => {
  const [back, side, front] = armSwings[name];
  for (let i = 0; i < 4; i++)
    out[from + i] +=
      weight * (side[i] + (a * (front[i] - back[i])) / 2 + a * a * ((front[i] + back[i]) / 2 - side[i]));
};

// ——— The body itself ———
// Measured once for each outfit: how long the feet are, how deep the trunk, where the weapon begins and ends,
// and how both hang on the back.
const sizes = new WeakMap();
export function measure(model) {
  const { body, race, woman, job } = model.userData,
    { geometry } = body;
  if (sizes.has(geometry)) return sizes.get(geometry);
  const rest = joints(race, woman),
    { position } = geometry.attributes,
    heel = rest[bones.foot[1]],
    wide = rest[bones.arm[1]][0],
    m = { toe: 0.1, heel: 0.05, belly: 0.1, back: 0.1, tip: 0, butt: 0, edge: 0, beard: 1, shield: false };
  const main = strongest(geometry);
  Object.assign(m, burden(geometry, main, rest, job));
  // How far cloth and armour stand out before and behind each part of the trunk, for lying down.
  const thick = [bones.hips, bones.chest, bones.head].map((bone) => {
    const most = bone === bones.head ? 0.3 : 1;
    return { bone, front: 0.05, back: 0.05, most };
  });
  for (let i = 0; i < position.count; i++) {
    const bone = main[i],
      x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i);
    if (bone === bones.foot[1]) {
      m.toe = Math.max(m.toe, z - heel[2]);
      m.heel = Math.max(m.heel, heel[2] - z);
    } else if (bone === bones.grip[0]) {
      m.tip = Math.max(m.tip, y - rest[bone][1]);
      m.butt = Math.min(m.butt, y - rest[bone][1]);
      // The part that stands out the most, usually the blade of an axe, and how far up the shaft it is.
      const out = Math.hypot(x - rest[bone][0], z - rest[bone][2]);
      if (out > m.edge) Object.assign(m, { edge: out, beard: Math.max(0.3, y - rest[bone][1]) });
    } else if ([bones.spine, bones.chest, bones.hips].includes(bone) && Math.abs(x) < wide * 0.6) {
      if (y < rest[bones.hips][1] - 0.05 || y > rest[bones.neck][1]) continue;
      m.belly = Math.max(m.belly, z);
      m.back = Math.max(m.back, -z);
    }
    for (const part of thick) {
      const [, high, deep] = rest[part.bone],
        level = part.bone === bones.head ? high + 0.1 : high;
      if (bone !== part.bone && bone !== bones.spine) continue;
      // The ribs reach up to the collar, so a hunched back rests on its hump.
      const top = part.bone === bones.chest ? rest[bones.neck][1] : level + 0.1;
      if (y < level - 0.1 || y > top || Math.abs(x) > wide * 0.5) continue;
      part.front = Math.max(part.front, z - deep);
      part.back = Math.max(part.back, deep - z);
    }
  }
  m.thick = thick;
  m.touch = contacts(position, main, rest);
  // Half the size of the weapon across its shaft, both ways, and half the width of the body with an arm
  // beside it.
  m.across = [0, 2].map((k) => {
    const reach = (bone, i) =>
      bone === bones.grip[0] ? Math.abs(position.getComponent(i, k) - rest[bone][k]) : 0;
    return Math.max(0.02, ...main.map(reach));
  });
  m.broad = wide * 1.5;
  m.mantle = tailored(geometry, main, rest, model.userData.rig.length);
  // Boots roll over the ball of the foot, a third of the way back from the toe.
  m.ball = m.toe * 0.64;
  sizes.set(geometry, m);
  return m;
}
// The bone that moves each point the most.
function strongest({ attributes: { skinIndex, skinWeight } }) {
  return Array.from({ length: skinIndex.count }, (_, i) => {
    let main = 0;
    for (let k = 1; k < 4; k++)
      if (skinWeight.getComponent(i, k) > skinWeight.getComponent(i, main)) main = k;
    return skinIndex.getComponent(i, main);
  });
}

const stand = new Float64Array(size),
  stride = new Float64Array(size);
const mix = (out, other, w, from = 0, to = size) => {
  if (w <= 0) return;
  for (let i = from; i < to; i++) out[i] += (other[i] - out[i]) * w;
};
const nudge = (out, name, k, amount) => (out[at[name] + k] += amount);

// Write the running or walking pose for this moment into `out`.
function walkOn(out, model, v, moods) {
  const { race, job, state } = model.userData,
    { run, walk } = manners[race],
    { gait, bank, surge } = moods,
    course = model.userData.course ?? 0,
    p = state.phase,
    of = (name) => lerp(walk[name], run[name], gait);
  const cycle = v * lerp(walkCycle(v), runCycle(v, run.tempo), gait);
  // Feet stay down for as much of the cycle as the legs can span.
  // A robe allows neither the longest stride nor a high kick behind.
  const robed = job > 1,
    share = Math.min(lerp(0.6, 0.34, gait), ((robed ? 0.86 : 1) * lerp(1.42, run.grip, gait)) / cycle),
    reach = cycle * share,
    lead = lerp(-0.04, -0.17, gait);
  const beat = (lag) => Math.cos(tau * (p - lag)),
    load = Math.cos(tau * (p - share / 2)),
    ahead = Math.cos(course),
    aside = Math.sin(course);
  out.set(stances.rest[race][job]);
  // The pelvis drops onto each foot and springs off again. A walk vaults over the straight leg instead.
  const flight = Math.cos(2 * tau * (p - (share + 0.5) / 2)),
    vault = Math.cos(2 * tau * (p - share / 2));
  out[at.root] = -of('sway') * load + bank * 0.06;
  out[at.root + 1] = lerp(-0.035 + walk.bounce * vault, -0.075 + run.bounce * flight, gait);
  out[at.root + 2] = 0.03 * gait * ahead;
  const lean = of('lean') * ahead + surge;
  out[at.hips] = lean * 0.55;
  out[at.hips + 1] = of('hips') * beat(0) * ahead + 0.5 * aside;
  out[at.hips + 2] = -of('drop') * load - bank * 0.6;
  out[at.chest] = lean + 0.03 * gait * vault;
  out[at.chest + 1] = -of('twist') * beat(0.035) * ahead + 0.2 * aside;
  out[at.chest + 2] = of('roll') * load - bank;
  // The head rides level and looks where it is going.
  out[at.look] = 0.04 + 0.03 * gait * vault;
  out[at.look + 1] = 0.12 * out[at.chest + 1];
  out[at.look + 2] = 0.3 * out[at.chest + 2] - bank * 0.3;
  out[at.shrug] = lerp(0.02, 0.1, gait);
  for (const k of [0, 1]) {
    const side = k ? 1 : -1,
      q = (p + (k ? 0.5 : 0)) % 1,
      foot0 = k ? at.leftFoot : at.rightFoot;
    let [z, up, tip] = [0, 0, 0];
    for (const [shape, w, height] of [
      [kicks.walk, 1 - gait, walk.kick],
      [kicks.run, gait, run.kick],
    ]) {
      if (w <= 0) continue;
      const f = step(q, share, reach, cycle, shape, height, lead);
      z += w * f.ahead;
      up += w * f.up;
      tip += w * f.tip;
    }
    // Beneath it the foot swings low and lands wide, or the boot would come through the cloth.
    let wide = 0;
    if (robed) {
      [up, tip] = [up * lerp(0.8, 0.25, gait), Math.min(tip, lerp(0.72, 0.5, gait))];
      const swing = gait * smoothstep(up, 0, 0.08),
        front = smoothstep(z, -0.1, 0.4);
      wide = lerp(race === 3 ? -0.08 : 0, 0.11, front) * swing;
      z -= 0.2 * front * swing;
    }
    // Backing away lands on the toes with hardly any kick.
    if (ahead < 0) [up, tip] = [up * (1 + 0.5 * ahead), Math.max(0, tip) * (1 + 0.6 * ahead)];
    out[foot0] = of('splay') + side * z * aside + wide;
    out[foot0 + 1] = up;
    out[foot0 + 2] = z * ahead;
    out[foot0 + 3] = lerp(0.16, 0.08, gait) + (race > 1 ? 0.1 : 0);
    out[foot0 + 4] = tip;
    // Arms answer the opposite leg a moment later. Full hands swing less.
    const a = side * beat(0.05) * (ahead < 0 ? 0.5 : 1),
      hand = k ? at.leftHand : at.rightHand,
      elbow = k ? at.leftElbow : at.rightElbow,
      laden = k ? moods.shield : moods.armed;
    out.fill(0, hand, hand + 4);
    swingArm(out, hand, 'walk', a * (1 - 0.4 * laden), 1 - gait);
    swingArm(out, hand, 'run', a, gait * (1 - laden));
    swingArm(out, hand, k ? 'shield' : 'laden', a, gait * laden);
    for (let i = 0; i < 3; i++)
      out[elbow + i] = lerp(
        out[elbow + i],
        lerp(swingElbow[0][i], swingElbow[1][i], (a + 1) / 2),
        Math.max(0.4, gait),
      );
    // Broad backs carry their arms out and forward.
    if (race > 1) {
      out[hand] += 0.12;
      out[hand + 2] += race === 2 ? 0.14 : 0;
    }
  }
  // Keep the weapon pointing ahead while the chest swings beneath it. The tip dips behind and rises in front.
  const turn = out[at.chest + 1],
    sweep = -beat(0.05) * lerp(0.12, 0.42, gait),
    tilt =
      job === 2
        ? [0.12, 0.5 + sweep, 0.8]
        : job === 1
          ? [0.2, 0.7 + sweep, 0.6]
          : [0.26, lerp(-0.06, 0.14, gait) + sweep, 1];
  out[at.rightAim] = tilt[0] * Math.cos(turn) - tilt[2] * -Math.sin(turn) * 0.8;
  out[at.rightAim + 1] = tilt[1];
  out[at.rightAim + 2] = tilt[2] * Math.cos(turn);
  for (const hand of [at.rightBack, at.leftBack]) {
    out[hand] = 1;
    out[hand + 1] = 0.15;
    out[hand + 2] = 0.15;
  }
  // The shield keeps facing outward while the chest turns above it.
  out[at.leftBack + 2] = lerp(0.15, Math.max(0, -turn) * 0.9 - 0.12, moods.shield);
  out[at.leftWrist] = -0.1;
}

// How far a foot may go to the side, ahead and up on its toe before a robe stretches out of shape.
const hem = [[0, 0.06, 0.3], [2, -0.48, 0.92], [4, -0.3, 0.42]]; // prettier-ignore

// Decide the whole pose for this moment. The result lives in `state.pose`.
function compose(model, t, moving, riding, since, casting) {
  const { race, job, rig, state, speed, leap, task, talk } = model.userData,
    { alert = false, flinch = 9, fall = 0, gaze = 0 } = model.userData;
  const { sprawl = race === 3 && !job } = model.userData;
  const manner = manners[race],
    built = measure(model),
    first = state.t === undefined,
    gap = t - (state.t ?? t),
    dt = clamp(gap, 0, 0.1);
  state.t = t;
  state.dt = dt;
  if (first) {
    Object.assign(state, { weights: {}, phase: 0, speed: 0, gait: 0, seed: (t * 7.3) % 5, swing: 0, bank: 0, lift: [0, 0], lay: [], roll: [], sense: [] }); // prettier-ignore
    state.pose = new Float64Array(size);
    state.drift = new Float64Array(size);
    state.settle = 9;
  }
  // After a long absence everything starts where it ought to be instead of easing there.
  const snap = first || Math.abs(gap) > 0.5;
  state.snap = snap;
  const ease = (name, goal) => {
    const w = state.weights;
    return (w[name] = snap ? +goal : lerp(w[name] ?? +goal, +goal, 1 - Math.exp(-dt * haste[name])));
  };
  const leg = length(rig[bones.shin[0]]) + length(rig[bones.foot[0]]),
    airborne = leap > 0 && leap < 1;
  const walking = moving && !riding;
  const go = ease('go', walking && !airborne),
    ready = ease('ready', alert && !riding && !task),
    bare = holster(model, { t, dt, since, casting, riding, fall, snap }),
    held = 1 - bare,
    raise = ease('raise', !!casting && task !== 'kneel'),
    air = ease('air', airborne),
    chat = ease('talk', !!talk && !walking);

  // Stride and tempo follow the ground.
  const pace = Math.max(walking ? 0.8 : 0, (speed ?? heroSpeed) / (leg * model.scale.y));
  if (walking) {
    const before = state.speed;
    state.speed = snap || !before ? pace : lerp(before, pace, 1 - Math.exp(-dt * haste.speed));
  }
  const v = state.speed || pace || 1;
  // Hunters of men run at speeds where villagers stroll.
  const running = smoothstep(v, alert ? 2.3 : 4, alert ? 3.4 : 5.2);
  state.gait = snap ? running : lerp(state.gait, running, 1 - Math.exp(-dt * haste.gait));
  const cycle = lerp(walkCycle(v), runCycle(v, manner.run.tempo), state.gait);
  if (snap) state.phase = t / cycle;
  // Set off on the foot that is already behind.
  else if (walking && !state.walking) state.phase = 0.34;
  else if (walking) state.phase += dt / cycle;
  state.phase -= Math.floor(state.phase);
  // Lean into a start, back from a stop, and into a turn.
  const push = clamp((walking && !snap ? 1 : 0) - go, -1, 1);
  const spin = heading(model, dt, snap, walking);
  state.bank = lerp(state.bank, clamp(spin * 0.045 * go, -0.2, 0.2), 1 - Math.exp(-dt * 8));
  state.walking = walking;

  // Standing: breath, slow shifts of weight, and a watchful bounce when there is a fight.
  const pose = stand,
    still = 1 - go;
  pose.set(stances.rest[race][job]);
  mix(pose, stances.calm[race][job], held);
  mix(pose, stances.ready[race][job], ready);
  mix(pose, stances.guard[race][job], ready * (job > 1 ? held : 1));
  const life = t + state.seed,
    breath = Math.sin(life * lerp(2.05, 3.3, ready)),
    rest = 1 - ready;
  // Weight settles on one leg for a while, then the other.
  const favour = Math.tanh(3.2 * Math.sin(life * 0.42 * manner.idle)) * rest;
  nudge(pose, 'root', 0, 0.085 * favour);
  const spring = ready * 0.014 * (1 + Math.sin(life * 4.6));
  nudge(pose, 'root', 1, 0.009 * breath - 0.018 - 0.012 * Math.abs(favour) - spring);
  nudge(pose, 'root', 2, ready * 0.02 * Math.sin(life * 2.3));
  nudge(pose, 'hips', 2, 0.1 * favour);
  nudge(pose, 'hips', 1, -0.09 * favour);
  nudge(pose, 'chest', 0, -0.035 * breath);
  nudge(pose, 'chest', 1, 0.09 * favour + 0.035 * Math.sin(life * 0.9));
  nudge(pose, 'chest', 2, -0.08 * favour);
  nudge(pose, 'look', 0, 0.02 * breath);
  const glance = Math.sin(life * 0.41) * Math.max(0, Math.sin(life * 0.23));
  nudge(pose, 'look', 1, rest * manner.idle * 0.42 * glance);
  nudge(pose, 'look', 2, 0.03 * Math.sin(life * 0.53));
  nudge(pose, 'shrug', 0, (race > 1 ? 0.03 : 0.05) * breath); // Broad shoulders need less.
  for (const name of ['rightHand', 'leftHand']) {
    const side = name === 'leftHand' ? 1 : -1;
    nudge(pose, name, 0, 0.03 * breath + 0.03 * side * favour);
    nudge(pose, name, 2, 0.06 * Math.sin(life * 0.9 - 0.9 + side * 0.7) - 0.03 * breath);
    nudge(pose, name, 2, -0.02 * ready * Math.sin(life * 4.6 - 1));
    nudge(pose, name, 3, -0.012 * breath);
  }
  if (chat > 0.01) speak(pose, life, chat);
  state.gaze = snap ? gaze : lerp(state.gaze, gaze, 1 - Math.exp(-dt * 5));
  nudge(pose, 'look', 1, state.gaze);
  nudge(pose, 'chest', 1, 0.25 * state.gaze);

  // Feet may sit, kneel, fish or reel instead of standing.
  let grounded = 0;
  for (const name of ['sit', 'kneel', 'fish', 'daze']) {
    const w = ease(name, task === name && !walking);
    if (w < 0.004) continue;
    mix(pose, tasks[name], w);
    busy(pose, name, life, w, model.userData.tug, measure(model).shield);
    if (name !== 'fish') grounded = Math.max(grounded, w);
  }
  // Each race carries itself in its own way.
  const bearing = 1 - grounded;
  nudge(pose, 'chest', 0, manner.lean * bearing);
  nudge(pose, 'root', 1, manner.crouch * bearing);
  nudge(pose, 'rightFoot', 0, manner.spread * bearing);
  nudge(pose, 'leftFoot', 0, manner.spread * bearing);

  if (go > 0.004) {
    walkOn(stride, model, v, {
      gait: state.gait,
      bank: state.bank,
      surge: 0.22 * push,
      armed: built.tip > 0.2 ? held : 0,
      shield: built.shield ? held : 0,
    });
    // An alert runner keeps the weapon up.
    const up = 0.3 * ready * held;
    if (up > 0.01) mix(stride, stances.guard[race][job], up, at.rightHand, at.rightWrist);
    mix(pose, stride, go);
  } else if (Math.abs(push) > 0.01) nudge(pose, 'chest', 0, 0.12 * push);

  if (raise > 0.004) {
    for (const [cast, w] of [
      [stances.weave[race][job], raise],
      [stances.gather[race][job], raise * held],
    ]) {
      mix(pose, cast, w * still, 0, lower);
      mix(pose, cast, w, lower);
    }
    conjure(pose, life, raise * (job === 1 ? 0 : 1), race);
    nudge(pose, 'chest', 0, manner.lean * 0.3 * raise);
  }
  if (air > 0.004) play(leaping, airborne ? leap : 1, pose, air, 1);
  land(pose, state, airborne, dt, snap);
  strike(pose, model, still);
  // A robe follows a lunge, within reason.
  if (job > 1 && still > 0)
    for (const foot of [at.rightFoot, at.leftFoot])
      for (const [k, low, high] of hem) {
        const n = foot + k,
          // Long legs reach the hem sooner.
          most = k === 2 && race === 1 ? 0.74 : high;
        pose[n] = lerp(pose[n], clamp(pose[n], low, most), still);
      }
  if (riding) ride(pose, model, life, raise);
  if (riding !== state.riding && !snap) state.settle = -1;
  state.riding = riding;

  // A hit snaps the chest and head back and loosens the knees. Alternate sides so a flurry does not look
  // stamped.
  if (flinch >= 0 && flinch < flinchTime) {
    if (!state.side || flinch < state.flinch) state.side = -(state.side || 1);
    // Somebody in the middle of a stroke or a sprint shrugs off most of it.
    const nerve = (state.since < 0.6 ? 0.45 : 1) * (1 - 0.35 * go),
      jolt = nerve * keys(flinch / flinchTime, [[0, 0], [0.16, 1], [0.42, 0.42], [1, 0]]); // prettier-ignore
    nudge(pose, 'chest', 0, -0.3 * jolt);
    nudge(pose, 'chest', 1, 0.24 * jolt * state.side);
    nudge(pose, 'chest', 2, 0.1 * jolt * state.side);
    nudge(pose, 'look', 0, -0.36 * jolt);
    nudge(pose, 'look', 1, 0.3 * jolt * state.side);
    nudge(pose, 'root', 1, -0.05 * jolt * still);
    nudge(pose, 'root', 2, -0.06 * jolt * still);
    nudge(pose, 'shrug', 0, 0.22 * jolt);
    for (const name of ['rightHand', 'leftHand']) nudge(pose, name, 1, 0.16 * jolt);
  }
  state.flinch = flinch;

  // Whatever changed all at once is blended away: remember the jump and let it fade.
  if (state.settle < 0) {
    for (let i = 0; i < size; i++) state.drift[i] = state.pose[i] - pose[i];
    state.settle = 0;
  }
  state.settle += dt;
  const late = snap ? 0 : 1 - smoothstep(state.settle, 0, 0.17);
  if (late > 0) for (let i = 0; i < size; i++) pose[i] += state.drift[i] * late;

  if (fall > 0) {
    // The last living pose hands over during the first stagger.
    play(sprawl ? dying.backward : dying.forward, fall, pose, smoothstep(fall, 0, 0.12), 1);
  }
  state.pose.set(pose);
  return state.pose;
}

// Follow the way the actor faces. Returns how fast it is turning. Feet on the ground stay where they were put
// and step round one at a time once the body has twisted too far above them.
function heading({ userData }, dt, snap, walking) {
  const { state, heading: facing } = userData;
  state.twist ??= [0, 0];
  if (facing === undefined) return 0;
  const turned = snap || state.facing === undefined ? 0 : wrap(facing - state.facing);
  state.facing = facing;
  if (snap || walking || !dt || Math.abs(turned) > 2.5) {
    // Under way, the next step always lands facing forward.
    const fade = walking && !snap ? Math.exp(-dt * 14) : 0;
    state.twist = state.twist.map((n) => n * fade);
    state.stepping = -1;
    return dt ? turned / dt : 0;
  }
  state.twist = state.twist.map((n) => wrap(n - turned));
  if (!(state.stepping >= 0)) {
    const k = Math.abs(state.twist[0]) > Math.abs(state.twist[1]) ? 0 : 1;
    if (Math.abs(state.twist[k]) > 0.42 || (Math.abs(state.twist[k]) > 0.06 && Math.abs(turned) < 0.002)) {
      state.stepping = k;
      state.stepped = 0;
    }
  }
  if (state.stepping >= 0) {
    state.stepped += dt / 0.22;
    const left = Math.max(1e-3, 1 - state.stepped + dt / 0.22);
    state.twist[state.stepping] *= clamp(1 - dt / 0.22 / left, 0, 1);
    if (state.stepped >= 1) state.stepping = -1;
  }
  return turned / dt;
}
// Absorb a landing with the knees.
function land(pose, state, airborne, dt, snap) {
  if (state.airborne && !airborne) state.landed = 0;
  state.airborne = airborne;
  if (snap) state.landed = 9;
  state.landed = (state.landed ?? 9) + dt;
  const give = keys(clamp(state.landed / 0.36, 0, 1), [[0, 0], [0.25, 1], [1, 0]]); // prettier-ignore
  nudge(pose, 'root', 1, -0.17 * give);
  nudge(pose, 'chest', 0, 0.2 * give);
  nudge(pose, 'look', 0, 0.1 * give);
}
// Weapon and shield move between the hands and the back. Returns 0 for in hand to 1 for stowed.
const reaching = 0.6; // seconds to put a weapon away or take it up at leisure
function holster(model, { t, dt, since, casting, riding, fall, snap }) {
  const { job, state, alert, act, task, drawn } = model.userData,
    using = begin(model, t, since, snap) && wielded.has(state.blow),
    // Spells need both palms. Only somebody who fights hand to hand keeps hold of a staff or a mace.
    blow = using || (act === 'blow' && casting);
  if (snap) state.brawl = -9;
  if (job > 1 && blow) state.brawl = t;
  let hold = using || task === 'fish';
  if (fall > 0) hold = snap || state.hold;
  else if (riding) hold = false;
  else if (drawn !== undefined) hold = drawn;
  else if (job > 1) hold ||= blow || (!!alert && !casting && t - state.brawl < 3.5);
  else hold ||= !!alert || (job === 1 && !!casting);
  state.hold = hold;
  const rush = hold && (using || casting) ? 2.6 : 1;
  state.stow = snap ? +!hold : clamp(state.stow + ((hold ? -1 : 1) * dt * rush) / reaching, 0, 1);
  return stowed(state);
}
// How far whatever changes places has come on its way to the back.
const stowed = (state) => smoothstep(state.stow, 0.3, 0.7);
const poised = 0.15; // when every wind-up in moves.js is complete
// Choose the next blow as soon as its clock starts. Returns true while one is under way.
function begin(model, t, since, snap) {
  const { race, job, state } = model.userData;
  // Orcs throw their spells.
  let { act } = model.userData;
  if (act === 'spell' && race === 2) act = 'hurl';
  if (act === 'bolt' && !snap && state.stow < 0.5) act = 'jab';
  // Nobody joins a blow that is already dying away.
  const latest = state.since < strikeTime ? strikeTime : 0.8;
  if (!(since >= -windUp && since < latest)) {
    // Called off half-way: ease out of it.
    if (state.since < strikeTime - 0.3 && !snap) state.settle = -1;
    state.since = 9;
    return false;
  }
  // A new blow begins whenever the clock runs backward.
  if (since < state.since - 0.1 || state.since === undefined || (acts[act] && act !== state.blow)) {
    const turn = snap ? Math.round((t - since) * 1.7) : state.swing++,
      { shield } = measure(model),
      own = shield || job === 1 || job === 3 ? blows[race] : ['cleave'];
    const spell = race === 2 ? 'hurl' : 'spell',
      plain = act === 'blow' || job === 0 ? own[Math.abs(turn) % own.length] : job === 1 ? 'shot' : spell;
    state.blow = acts[act] ? act : plain;
    state.early = Math.max(0, -since);
    if (!snap) state.settle = -1;
  }
  state.since = since;
  return true;
}
// Lay the current blow over whatever the legs are doing.
function strike(pose, { userData: { race, state } }, still) {
  const { since, early } = state;
  if (since >= strikeTime) return;
  const clip = acts[state.blow],
    fade = 1 - smoothstep(since, clip.length - 0.5, clip.length);
  // With warning the wind-up takes its time. The stroke itself never changes pace.
  const time = early && since < poised ? (poised * (since + early)) / (poised + early) : since;
  play(clip, time, pose, fade, still);
  if (still > 0) nudge(pose, 'chest', 0, manners[race].lean * 0.35 * fade);
}
// True while a blade is on its way through the target. trails.js paints the air behind it.
const strokes = new Set(['slash', 'chop', 'hew', 'sweep', 'backhand', 'cleave', 'slam']);
export const cutting = ({ userData: { state } }) =>
  strokes.has(state?.blow) && state.since > 0.165 && state.since < (state.blow === 'slam' ? 0.3 : 0.42);
// In the saddle the hips follow the mount and the back gives, so the head stays quiet.
function ride(pose, model, life, raise) {
  const { state } = model.userData,
    { rise = 0, tip = 0 } = model.userData.saddle ?? {};
  state.seat = state.snap ? rise : lerp(state.seat ?? rise, rise, 1 - Math.exp(-state.dt * 9));
  const lag = clamp(state.seat - rise, -0.12, 0.12);
  const { ride: seat } = tasks;
  mix(pose, seat, 1, 0, lower);
  mix(pose, seat, 1 - raise, lower);
  nudge(pose, 'root', 1, 0.55 * lag);
  nudge(pose, 'hips', 0, tip * 0.7);
  nudge(pose, 'chest', 0, tip * 0.25 + 1.1 * lag);
  nudge(pose, 'look', 0, -0.4 * lag + 0.02 * Math.sin(life));
  nudge(pose, 'look', 1, 0.3 * Math.sin(life * 0.41) * Math.max(0, Math.sin(life * 0.23)));
  for (const name of ['rightHand', 'leftHand']) nudge(pose, name, 1, 0.9 * lag);
  for (const name of ['rightFoot', 'leftFoot']) nudge(pose, name, 1, 0.3 * lag);
}
// Hands circle each other while power gathers between them.
function conjure(pose, life, w, race) {
  if (w <= 0) return;
  const a = life * 5.4,
    wide = race === 2 ? 0.05 : 0.07;
  nudge(pose, 'leftHand', 0, w * wide * Math.sin(a));
  nudge(pose, 'leftHand', 1, w * wide * Math.cos(a));
  nudge(pose, 'rightHand', 0, w * wide * 0.6 * Math.sin(a + 2.4));
  nudge(pose, 'rightHand', 1, w * wide * 0.6 * Math.cos(a + 2.4));
  nudge(pose, 'leftWrist', 0, w * 0.2 * Math.sin(a * 1.5));
  nudge(pose, 'root', 1, w * 0.012 * Math.sin(life * 3.1));
  nudge(pose, 'chest', 1, w * 0.05 * Math.sin(life * 2.7));
}
// Conversation: an open hand that rises with each phrase, and nods.
function speak(pose, life, w) {
  const phrase = Math.max(0, Math.sin(life * 2.1)) * w,
    beat = Math.sin(life * 6.3);
  nudge(pose, 'leftHand', 1, 0.62 * phrase + 0.05 * phrase * beat);
  nudge(pose, 'leftHand', 2, 0.6 * phrase);
  nudge(pose, 'leftHand', 3, -0.18 * phrase);
  nudge(pose, 'leftBack', 1, -1.1 * phrase);
  nudge(pose, 'look', 0, 0.06 * beat * w);
  nudge(pose, 'look', 2, 0.07 * Math.sin(life * 1.7) * w);
  nudge(pose, 'chest', 0, 0.03 * beat * phrase);
}
// Small motions that keep a held task alive.
function busy(pose, name, life, w, tug, shield) {
  if (name === 'sit') {
    // Hand to mouth, chew, and down again. A shield stays where it is.
    const bite = shield ? 0 : smoothstep(Math.sin(life * 1.5), 0.2, 0.8) * w;
    nudge(pose, 'leftHand', 1, 0.55 * bite);
    nudge(pose, 'leftHand', 0, -0.12 * bite);
    nudge(pose, 'leftHand', 3, -0.06 * bite);
    nudge(pose, 'look', 0, 0.1 * bite + 0.025 * Math.sin(life * 9) * w);
  } else if (name === 'kneel') {
    const work = Math.sin(life * 6.5) * w;
    nudge(pose, 'leftHand', 1, 0.07 * work);
    nudge(pose, 'leftHand', 0, 0.06 * work);
    nudge(pose, 'rightHand', 1, -0.05 * work);
    nudge(pose, 'chest', 1, 0.05 * work);
  } else if (name === 'fish') {
    nudge(pose, 'rightHand', 1, 0.03 * Math.sin(life * 1.3) * w);
    nudge(pose, 'rightAim', 1, 0.05 * Math.sin(life * 1.3 - 0.6) * w);
    // Something is on the line.
    if (tug) {
      const jerk = 0.5 + 0.5 * Math.sin(life * 17);
      nudge(pose, 'chest', 0, -0.22 * w);
      nudge(pose, 'root', 2, -0.06 * w);
      nudge(pose, 'rightHand', 1, 0.12 * w * jerk);
      nudge(pose, 'rightAim', 1, (0.5 + 0.22 * jerk) * w);
    }
  } else {
    const roll = life * 2.4;
    nudge(pose, 'root', 0, 0.05 * Math.sin(roll) * w);
    nudge(pose, 'chest', 2, -0.13 * Math.sin(roll - 0.5) * w);
    nudge(pose, 'chest', 0, 0.09 * Math.cos(roll - 0.5) * w);
    nudge(pose, 'look', 2, -0.24 * Math.sin(roll - 1.1) * w);
    nudge(pose, 'look', 1, 0.2 * Math.cos(roll - 1.1) * w);
  }
}

// ——— Solving the skeleton ———
const { Vector3, Quaternion, Matrix4, Euler } = T;
const angles = new Euler(0, 0, 0, 'YXZ'),
  basis = new Matrix4(),
  axisX = new Vector3(1, 0, 0),
  axisY = new Vector3(0, 1, 0),
  none = new Quaternion();
const [a, b, c, d, e, f, g, h] = Array.from({ length: 8 }, () => new Vector3());
const [q0, q1, q2] = Array.from({ length: 3 }, () => new Quaternion());
const pelvis = new Quaternion(),
  gaze = new Quaternion(),
  chest = new Quaternion(),
  level = new Quaternion(),
  shoulder = new Quaternion(),
  forearm = new Quaternion();
const hipsAt = new Vector3(),
  chestAt = new Vector3(),
  headAt = new Vector3(),
  held = new Vector3(),
  former = new Vector3(),
  along = new Vector3();
const ankles = [new Vector3(), new Vector3()];
// Orientation from [tip forward, turn left, lean right].
const facing = (out, p, from) => out.setFromEuler(angles.set(p[from], p[from + 1], p[from + 2]));
const across = (out, x, y) => {
  // A right-handed frame from its first axis and a second that is nearly square to it.
  const z = h.crossVectors(x, y).normalize();
  basis.makeBasis(x, y.crossVectors(z, x), z);
  return out.setFromRotationMatrix(basis);
};
const frameA = new Quaternion(),
  frameB = new Quaternion();
// An elbow or a blade has no clear way to face when it lines up with its guide, and would flip about.
// So each remembers how it lay and turns about `axis` toward `want` no faster than a real joint could.
const steer = (state, slot, want, axis, sure) => {
  const was = (state.lay[slot] ??= new Vector3());
  if (!state.snap && was.lengthSq()) {
    const old = former.copy(was).addScaledVector(axis, -was.dot(axis)).normalize(),
      off = Math.atan2(h.crossVectors(old, want).dot(axis), old.dot(want)),
      most = state.dt * lerp(3, 28, smoothstep(sure, 0.05, 0.45));
    want.copy(old).applyAxisAngle(axis, clamp(off, -most, most));
  }
  was.copy(want);
};
// Likewise a hand sent to the far side of its shoulder travels round there. The fastest sword stroke stays
// below this.
const quickest = 40;
const travel = (state, slot, aim) => {
  const far = aim.length(),
    was = (state.lay[slot] ??= new Vector3());
  aim.divideScalar(far || 1);
  if (!state.snap && was.lengthSq()) {
    const off = was.angleTo(aim),
      most = state.dt * quickest;
    if (off > most) {
      h.crossVectors(was, aim);
      if (h.lengthSq() < 1e-6) h.set(-was.z, 0, was.x);
      if (h.lengthSq() < 1e-6) h.set(1, 0, 0);
      aim.copy(was).applyAxisAngle(h.normalize(), most);
    }
  }
  was.copy(aim);
  aim.multiplyScalar(far);
};
// Bend a limb of two bones until its end meets `to`, an offset from its first joint in that joint's parent
// frame. The middle joint points toward `pole`. Knees fold the other way to elbows. Neither ever quite
// locks straight.
function reachFor(upper, middle, end, to, pole, knee, state, slot) {
  const A = middle.userData.rest,
    B = end.userData.rest,
    P = A.y * B.y + A.z * B.z,
    Q = A.z * B.y - A.y * B.z,
    span = Math.hypot(P, Q),
    base = A.lengthSq() + B.lengthSq() + 2 * A.x * B.x,
    most = Math.sqrt(base + 2 * span),
    soft = most * 0.03,
    far = to.length();
  const stretch =
    far > most - soft ? most - soft * Math.exp(-(far - most + soft) / soft) : Math.max(far, most * 0.2);
  const bend =
    Math.atan2(Q, P) + (knee ? 1 : -1) * Math.acos(clamp((stretch * stretch - base) / (2 * span), -1, 1));
  middle.quaternion.setFromAxisAngle(axisX, bend);
  // Match two frames: the limb as it hangs, and the limb as it should lie.
  a.copy(B).applyQuaternion(middle.quaternion).add(A).normalize();
  across(frameA, a, b.copy(axisX));
  a.copy(to).normalize();
  if (knee) b.crossVectors(pole, a);
  else b.crossVectors(a, pole);
  const sure = b.length() / pole.length();
  if (sure < 1e-3) b.copy(axisX).addScaledVector(a, -a.x);
  steer(state, slot, b.normalize(), a, sure);
  across(frameB, a, b);
  upper.quaternion.copy(frameB).multiply(frameA.invert());
  return stretch;
}
// Twists past a natural range are held back smoothly, so nothing flips over.
const pronate = (n) =>
  Math.abs(n) < 1.9 ? n : Math.sign(n) * 1.9 * ((Math.PI - Math.abs(n)) / (Math.PI - 1.9));

// Spine and ribs share the turn between hips and shoulders, neck and head the one between shoulders and gaze.
function backbone(rig) {
  const [waist, ribs, neck, head] = [bones.spine, bones.chest, bones.neck, bones.head].map((i) => rig[i]);
  q0.copy(pelvis).invert().multiply(chest);
  waist.quaternion.slerpQuaternions(none, q0, 0.48);
  ribs.quaternion.copy(waist.quaternion).invert().multiply(q0);
  q1.copy(pelvis);
  chestAt.copy(waist.userData.rest).applyQuaternion(q1).add(hipsAt);
  chestAt.add(a.copy(ribs.userData.rest).applyQuaternion(q1.multiply(waist.quaternion)));
  q0.copy(chest).invert().multiply(gaze);
  // Nobody can look over their own spine.
  const swivel = 2 * Math.acos(clamp(Math.abs(q0.w), 0, 1));
  if (swivel > 1.35) q0.slerpQuaternions(none, q1.copy(q0), 1.35 / swivel);
  neck.quaternion.slerpQuaternions(none, q0, 0.45);
  head.quaternion.copy(neck.quaternion).invert().multiply(q0);
  q1.copy(chest).multiply(neck.quaternion);
  headAt.copy(neck.userData.rest).applyQuaternion(chest).add(chestAt);
  headAt.add(a.copy(head.userData.rest).applyQuaternion(q1));
}
// The dead lie flat, however bent they walked: hips, ribs and head each come to rest on their own thickness,
// and on whatever they wear beneath them.
function lie(rig, { thick, touch }, w) {
  a.set(0, 0, 1).applyQuaternion(pelvis);
  const side = a.y > 0 ? 'back' : 'front',
    from = hipsAt.y;
  let [low, middle, top] = thick.map((part) => Math.min(part[side], part.most));
  // Tip whatever follows a joint until the next one is as high as it should be.
  const tip = (from, to, rise, turned) => {
    a.subVectors(to, from);
    const far = a.length(),
      angle = Math.asin(clamp(rise / far, -1, 1)) - Math.asin(clamp(a.y / far, -1, 1));
    q2.setFromAxisAngle(b.set(-a.z, 0, a.x).normalize(), angle * w);
    for (const part of turned) part.premultiply(q2);
  };
  const buried = (bone, joint, turn) => Math.max(0, -joint.y - lowest(touch[bone], turn));
  for (let i = 0; i < 5; i++) {
    hipsAt.y = lerp(from, low, w);
    backbone(rig);
    tip(hipsAt, chestAt, middle - low, [pelvis, chest]);
    backbone(rig);
    tip(chestAt, headAt, top - middle, [chest]);
    backbone(rig);
    // Shoulder armour lifts the ribs a little. fallen.js pushes the shoulders up for the rest.
    let most = 0;
    for (const bone of bones.clavicle) {
      c.copy(rig[bone].userData.rest).applyQuaternion(chest).add(chestAt);
      most = Math.max(most, buried(bone, c, chest) - 0.08);
    }
    const sunk = [
      buried(bones.hips, hipsAt, pelvis),
      Math.max(buried(bones.chest, chestAt, chest), Math.min(most, 0.16)),
      buried(bones.head, headAt, gaze),
    ];
    // Each part gives way a little, then the body rises as a whole.
    const whole = i === 3 ? Math.max(...sunk) : 0;
    [low, middle, top] = [low, middle, top].map(
      (high, n) => high + (whole || (i < 3 ? Math.min(sunk[n], 0.03) : 0)),
    );
  }
}
function solve(model, p) {
  const { rig, state } = model.userData,
    built = measure(model);
  const hips = rig[bones.hips],
    [thigh, shin, ankle] = [bones.leg, bones.shin, bones.foot].map((pair) => rig[pair[1]]),
    leg = length(shin) + length(ankle),
    sole = hips.userData.rest.y + thigh.userData.rest.y + shin.userData.rest.y + ankle.userData.rest.y;
  facing(pelvis, p, at.hips);
  hipsAt.set(p[at.root], p[at.root + 1], p[at.root + 2]).multiplyScalar(leg).add(hips.userData.rest);

  // Feet first. Each sole rolls about its toe or its heel, whichever is on the ground.
  let sink = 0;
  for (const k of [0, 1]) {
    const from = k ? at.leftFoot : at.rightFoot,
      side = k ? 1 : -1,
      hip = rig[bones.leg[k]].userData.rest,
      twist = state.twist[k],
      tip = p[from + 4],
      pivot = tip > 0 ? built.ball : -built.heel;
    const out = ankles[k];
    const under = hip.z + shin.userData.rest.z + ankle.userData.rest.z;
    out.set(hip.x + side * p[from] * leg, 0, p[from + 2] * leg + under);
    if (twist) out.applyAxisAngle(axisY, twist);
    const [cos, sin] = [Math.cos(tip), Math.sin(tip)];
    a.set(0, sole * cos + pivot * sin, pivot + sole * sin - pivot * cos);
    out.add(a.applyAxisAngle(axisY, side * p[from + 3] + twist));
    out.y += p[from + 1] * leg;
    if (state.stepping === k) out.y += 0.07 * leg * bump(state.stepped);
    // A foot that is being moved without a stride lifts a little rather than scraping across.
    const was = state.trod?.[k],
      slip = was && state.dt > 0 ? Math.hypot(out.x - was.x, out.z - was.z) / state.dt : 0;
    const rises = state.walking || !was || model.userData.fall ? 0 : clamp(slip * 0.05, 0, 0.09 * leg);
    state.lift[k] = lerp(state.lift[k], rises, 1 - Math.exp(-state.dt * 22));
    state.trod ??= [new Vector3(), new Vector3()];
    state.trod[k].copy(out);
    if (p[from + 1] < 0.02) out.y += state.lift[k];
    // Lower the pelvis until a planted foot can be reached.
    const weight = 1 - smoothstep(p[from + 1], 0.01, 0.07);
    b.copy(hip).applyQuaternion(pelvis).add(hipsAt);
    const flat = Math.hypot(b.x - out.x, b.z - out.z),
      most = 0.985 * leg;
    const drop = b.y - out.y - Math.sqrt(Math.max(0, most * most - flat * flat));
    if (weight > 0) sink = Math.max(sink, weight * drop);
  }
  hipsAt.y -= Math.max(0, sink);
  // Sitting or lying, the body rests on the ground instead of passing through it.
  a.set(0, 1, 0).applyQuaternion(pelvis);
  b.set(0, 0, 1).applyQuaternion(pelvis);
  const seat = Math.abs(rig[bones.leg[1]].userData.rest.x) * 0.6 + 0.04,
    clear = Math.hypot(seat * a.y, (b.y > 0 ? built.back : built.belly) * b.y);
  hipsAt.y = Math.max(hipsAt.y, clear);
  facing(chest, p, at.chest);
  facing(gaze, p, at.look);
  if (model.userData.fall > 0.6) lie(rig, built, smoothstep(model.userData.fall, 0.6, 0.92));
  hips.position.copy(hipsAt);
  hips.quaternion.copy(pelvis);

  for (const k of [0, 1]) {
    const from = k ? at.leftFoot : at.rightFoot,
      side = k ? 1 : -1,
      [upper, middle, end] = [bones.leg, bones.shin, bones.foot].map((pair) => rig[pair[k]]);
    q0.copy(pelvis).invert();
    const yaw = side * p[from + 3] + state.twist[k];
    // Knees follow the toes, shared with the pelvis, and never turn inward.
    b.set(Math.sin(yaw), 0, Math.cos(yaw));
    c.set(side * 0.16, 0, 1).applyQuaternion(pelvis).add(b);
    if (c.lengthSq() < 0.01) c.set(0, 1, 0);
    c.applyQuaternion(q0);
    d.copy(upper.userData.rest).applyQuaternion(pelvis).add(hipsAt);
    d.subVectors(ankles[k], d).applyQuaternion(q0);
    reachFor(upper, middle, end, d, c, true, state, k);
    q1.copy(pelvis).multiply(upper.quaternion).multiply(middle.quaternion).invert();
    end.quaternion.copy(q1).multiply(q2.setFromEuler(angles.set(p[from + 4], yaw, 0)));
  }

  backbone(rig);

  // Arms hang from an upright heading unless the pose fixes them to the chest.
  a.set(0, 0, 1).applyQuaternion(chest);
  level.setFromAxisAngle(axisY, Math.atan2(a.x, a.z)).slerp(chest, clamp(p[at.cling], 0, 1));
  for (const k of [0, 1]) arm(k, model.userData, p, built);
  if (built.sling) for (const k of [0, 1]) hang(k, model.userData, built);
  if (model.userData.fall > 0.55) rest(model.userData, built);
  string(rig, clamp(p[at.cheek], 0, 1));
}
// Let everything that fell come down on the ground. fallen.js knows how.
const trunk = { [bones.hips]: { turn: pelvis, at: hipsAt }, [bones.chest]: { turn: chest, at: chestAt } };
function rest({ rig, state, fall }, built) {
  const w = smoothstep(fall, 0.55, 0.9);
  settle(rig, built.touch, trunk, w);
  for (const k of [0, 1]) {
    if (!(k ? built.strap : built.sling)) continue;
    const { item, lay } = fists[k],
      { turn, at } = hands[k],
      grip = rig[bones.grip[k]];
    drop(k, { ribs: trunk[bones.chest], item, lay, stowed: stowed(state), built, w });
    q0.copy(turn).invert();
    grip.position.copy(item).sub(at).applyQuaternion(q0);
    grip.quaternion.copy(q0).multiply(lay);
  }
}
// Move a point between the frame of a bone and that of the whole model.
const outward = (bone, point) => {
  for (; bone?.isBone; bone = bone.parent) point.applyQuaternion(bone.quaternion).add(bone.position);
  return point;
};
const inward = (bone, point) => {
  if (!bone?.isBone) return point;
  return inward(bone.parent, point).sub(bone.position).applyQuaternion(q0.copy(bone.quaternion).invert());
};
// The drawing hand takes the middle of the bowstring along, with an arrow that points through the bow.
function string(rig, drawn) {
  const nock = rig[bones.nock];
  nock.position.copy(nock.userData.rest);
  nock.quaternion.identity();
  nock.scale.setScalar(Math.max(1e-3, smoothstep(drawn, 0.4, 0.9)));
  if (!drawn) return;
  inward(rig[bones.grip[0]], outward(rig[bones.grip[1]], a.set(0, 0, 0)));
  nock.position.lerp(a, drawn);
  // The shaft rests on top of the fist.
  a.set(0, 0.1, 0).sub(nock.position).normalize();
  nock.quaternion.setFromUnitVectors(b.set(0, 0, 1), a);
}
// Where each hand is, and how whatever it holds lies in the grasp.
const fists = [0, 1].map(() => ({
  at: new Vector3(),
  turn: new Quaternion(),
  item: new Vector3(),
  lay: new Quaternion(),
}));
// Weapon and shield belong to the hand at one end of the change and to the ribs at the other. In between
// they swing round the side of the body.
function sweep(from, to, w, sense) {
  const angle = Math.acos(clamp(sense * from.dot(to), -0.999, 1)),
    s = Math.sin(angle),
    [f, g] = s < 0.02 ? [1 - w, w] : [Math.sin((1 - w) * angle) / s, Math.sin(w * angle) / s];
  for (const n of ['x', 'y', 'z', 'w']) from[n] = f * from[n] + sense * g * to[n];
  from.normalize();
}
function hang(k, { rig, state }, { sling, strap }) {
  const { at: wrist, turn, item, lay } = fists[k],
    grip = rig[bones.grip[k]],
    place = k ? strap : sling;
  if (!place) return;
  const w = stowed(state);
  a.copy(place.at);
  // In the saddle a shield is slung higher, clear of the cantle and of the cloak that lies on it.
  if (k && state.mounted) a.add(b.set(0, 0.2, -0.12));
  a.applyQuaternion(chest).add(chestAt);
  b.set(k ? 0.34 : -0.46, 0, -0.16).applyQuaternion(chest);
  item.lerp(a, w).addScaledVector(b, 4 * w * (1 - w));
  q0.copy(chest).multiply(place.turn);
  // Keep turning the way it set out, even once the other way round becomes shorter.
  if (w <= 0 || w >= 1 || state.snap || !state.sense[k]) state.sense[k] = lay.dot(q0) < 0 ? -1 : 1;
  sweep(lay, q0, w, state.sense[k]);
  q0.copy(turn).invert();
  grip.position.copy(item).sub(wrist).applyQuaternion(q0);
  grip.quaternion.copy(q0).multiply(lay);
}
// Tilt whatever a fist holds at this height just enough to keep both of its ends out of the ground.
function skim(aim, height, { tip, butt, edge, beard }, falling) {
  const flat = Math.hypot(aim.x, aim.z),
    spare = height - (falling ? 0.05 : 0.11),
    low = Math.max(-spare / Math.max(tip, 0.1), ((falling ? 0 : edge * flat) - spare) / beard),
    high = spare / Math.max(-butt, 0.1);
  const y = clamp(Math.max(low, Math.min(aim.y, high)), -0.99, 0.99);
  if (y === aim.y) return;
  const wide = Math.sqrt(1 - y * y) / Math.max(flat, 1e-3);
  aim.set(aim.x * wide, y, aim.z * wide);
}
function arm(k, { rig, state, fall }, p, built) {
  const side = k ? 1 : -1,
    [collar, upper, middle, hand, grip] = [bones.clavicle, bones.arm, bones.fore, bones.hand, bones.grip].map(
      (pair) => rig[pair[k]],
    ),
    [reach, elbow, wrist] = k
      ? [at.leftHand, at.leftElbow, at.leftWrist]
      : [at.rightHand, at.rightElbow, at.rightWrist];
  const span = length(middle) + length(hand);
  const to = c.set(side * p[reach], p[reach + 1], p[reach + 2]);
  to.normalize();
  // Shoulders rise with a raised arm and follow it forward or across.
  const lift = p[at.shrug] + 0.62 * smoothstep(to.y, -0.25, 1),
    draw = -0.32 * to.z * p[reach + 3] - 0.18 * Math.max(0, -side * to.x);
  collar.quaternion.setFromEuler(angles.set(0, side * draw, side * lift));
  to.applyQuaternion(level).multiplyScalar(p[reach + 3] * span);
  shoulder.copy(chest).multiply(collar.quaternion);
  // Where the shoulder itself has got to.
  d.copy(collar.userData.rest).applyQuaternion(chest).add(chestAt);
  d.add(a.copy(upper.userData.rest).applyQuaternion(shoulder));
  const palm = length(grip),
    away = stowed(state);
  if (k) {
    // Join the right hand on the weapon, or draw the string to the jaw.
    const joins = built.shield ? 0 : clamp(p[at.clasp], 0, 1) * (1 - away),
      cheek = clamp(p[at.cheek], 0, 1);
    if (joins > 0) {
      e.copy(held).addScaledVector(along, p[at.clasp + 1] * span).sub(d);
      e.setLength(Math.max(0.1, e.length() - palm * 0.8));
      to.lerp(e, joins);
    }
    if (cheek > 0) {
      const small = headAt.y - chestAt.y;
      e.set(0.14 * small, 0.06 * small, 0.28 * small).add(headAt);
      e.z -= palm;
      to.lerp(e.sub(d), cheek);
    }
  }
  g.set(side * p[elbow], p[elbow + 1], p[elbow + 2]).applyQuaternion(level);
  // Reach over the shoulder, or behind the hip, for whatever changes places.
  const place = k ? built.strap : built.sling,
    grab = place ? smoothstep(state.stow, 0, 0.3) * (1 - smoothstep(state.stow, 0.7, 1)) : 0;
  if (grab > 0) {
    e.copy(place.at);
    // A shield is taken by its near edge.
    if (k) e.set(0.28, 0.06, e.z);
    const above = e.y > 0.2;
    e.applyQuaternion(chest).add(chestAt).sub(d);
    e.setLength(Math.max(0.1, Math.min(e.length() - palm * 0.6, span * 0.92)));
    to.lerp(e, grab);
    e.set(side, above ? 0.7 : 0, above ? 0.2 : -0.6).applyQuaternion(chest);
    g.lerp(e, grab);
  }
  // Not even the deepest blow drives a fist into the ground.
  if (!fall) to.y = Math.max(to.y, 0.08 + palm + (k ? 0 : 0.5 * built.edge * (1 - away)) - d.y);
  const back = q0.copy(shoulder).invert();
  f.copy(to).applyQuaternion(back);
  travel(state, 5 + k, f);
  g.applyQuaternion(back);
  reachFor(upper, middle, hand, f, g, false, state, 2 + k);
  forearm.copy(shoulder).multiply(upper.quaternion).multiply(middle.quaternion);

  // Turn the forearm so that whatever it carries faces the right way. For an empty hand, and for the shield,
  // that is the back of the hand. For a weapon it is the thumb.
  const bone = f.copy(hand.userData.rest).normalize(),
    unroll = q1.copy(forearm).invert();
  const { at: hold, turn, item, lay } = fists[k];
  // The solver may fall short of an impossible reach, so follow the real elbow and wrist.
  lay.copy(shoulder).multiply(upper.quaternion);
  item.copy(middle.userData.rest).applyQuaternion(lay).add(d);
  hold.copy(hand.userData.rest).applyQuaternion(forearm).add(item);
  const fist = hold.y + (palm * (hold.y - item.y)) / length(hand);
  let square = 0,
    slant = 0;
  const roll = (from, slot, thumb) => {
    const want = g.set(side * p[from], p[from + 1], p[from + 2]).normalize();
    // A weapon comes off the back sideways, clear of the body.
    if (thumb && grab > 0)
      want.lerp(built.kind === 'bow' ? e.set(0.5 * side, 1, -0.3) : e.set(side, 0.5, 0.1), grab).normalize();
    want.applyQuaternion(level);
    travel(state, slot, want);
    if (thumb) {
      skim(want, fist, built, fall > 0);
      along.copy(want);
    }
    want.applyQuaternion(unroll);
    slant = want.dot(bone);
    e.copy(want).addScaledVector(bone, -slant);
    square = e.length();
    // Compare with where the thumb, or the back of the hand, already points.
    if (thumb) a.set(0, 0, 1);
    else a.set(side, 0, 0);
    a.addScaledVector(bone, -a.dot(bone)).normalize();
    const twist = Math.atan2(b.crossVectors(a, e).dot(bone), a.dot(e));
    return pronate(twist) * smoothstep(square, 0.04, 0.4);
  };
  let twist = 0;
  if (k || away) twist = roll(k ? at.leftBack : at.rightBack, 8 + k, false);
  if (!k && away < 1) twist = lerp(roll(at.rightAim, 7, true), twist, away);
  // A forearm only rolls so fast. The grip makes up the difference, so the blade still points true.
  const rolled = state.roll[k],
    most = state.dt * 24;
  if (!state.snap && rolled !== undefined) twist = rolled + clamp(twist - rolled, -most, most);
  state.roll[k] = twist;
  const rigid = k && built.shield ? lerp(1, 0.55, away) : 0.55;
  middle.quaternion.multiply(q2.setFromAxisAngle(bone, twist * rigid));
  hand.quaternion.setFromAxisAngle(bone, twist * (1 - rigid));
  lay.multiply(middle.quaternion);
  if (k) {
    hand.quaternion.multiply(q2.setFromAxisAngle(axisX, -p[wrist]));
    turn.copy(lay).multiply(hand.quaternion);
    grip.position.copy(grip.userData.rest);
    grip.quaternion.identity();
    // The shield is strapped to the forearm, wherever the hand turns.
    item.add(a.copy(hand.userData.rest).add(grip.userData.rest).applyQuaternion(lay));
    return;
  }
  // The wrist gives part of the angle between forearm and weapon. The grip has the rest.
  const cock = Math.atan2(square, -slant),
    flex = away < 1 ? clamp((cock - 1.45) * 0.45, -0.5, 0.5) - 0.3 * p[wrist] : 0;
  hand.quaternion.multiply(q2.setFromAxisAngle(axisX, lerp(flex, -p[wrist], away)));
  turn.copy(lay).multiply(hand.quaternion);
  held.copy(hold).add(a.copy(grip.userData.rest).applyQuaternion(turn));
  item.copy(held);
  a.copy(along).applyQuaternion(q2.copy(turn).invert());
  // Keep the edge in line with the knuckles.
  b.copy(axisX).addScaledVector(a, -a.x);
  const sure = b.length();
  if (sure < 1e-3) b.set(0, 0, 1);
  steer(state, 4, b.normalize(), a, sure);
  basis.makeBasis(b, a, e.crossVectors(b, a));
  grip.position.copy(grip.userData.rest);
  grip.quaternion.setFromRotationMatrix(basis);
  lay.copy(turn).multiply(grip.quaternion);
}

// ——— Cloak ———
// mantle.js moves the cloth. All it needs is where each part of the body went, and how the air passes by.
const places = joints(0).map(() => spot()),
  shoulders = [spot(), spot()],
  wind = [0, 0, 0];
function follow(rig, bone, from, above) {
  const turn = (turns[bone] ??= new Quaternion()).copy(turns[from]).multiply(rig[bone].quaternion),
    at = (joinsAt[bone] ??= new Vector3()).copy(rig[bone].userData.rest);
  put(places[bone], turn, at.applyQuaternion(turns[from]).add(above));
  return at;
}
const turns = [],
  joinsAt = [];
function cloak(model, t, riding) {
  const { rig, state, body, saddle, course = 0, leap, fall = 0 } = model.userData,
    built = measure(model);
  if (!built.mantle) return;
  state.mantle ??= hangOn(body, model);
  // Robes and tabards fall into place after this, except on somebody who has only just appeared.
  if (state.snap) drape(model, t, riding);
  backing(state.mantle, built.mantle, rig, state.snap);
  turns[bones.hips] ??= new Quaternion();
  turns[bones.hips].copy(pelvis);
  put(places[bones.hips], pelvis, hipsAt);
  const waist = follow(rig, bones.spine, bones.hips, hipsAt);
  follow(rig, bones.chest, bones.spine, waist);
  for (const k of [0, 1]) {
    const hip = follow(rig, bones.leg[k], bones.hips, hipsAt),
      knee = follow(rig, bones.shin[k], bones.leg[k], hip);
    follow(rig, bones.foot[k], bones.shin[k], knee);
    const collar = rig[bones.clavicle[k]];
    a.copy(collar.userData.rest).applyQuaternion(chest).add(chestAt);
    put(shoulders[k], q0.copy(chest).multiply(collar.quaternion), a);
  }
  // Air streams past whoever runs or rides, and up past whoever is coming down from a leap.
  const pace = riding
      ? gallop(state, saddle, model.userData.speed)
      : (state.weights.go ?? 0) * (model.userData.speed ?? heroSpeed),
    life = t + state.seed,
    breeze = 0.35 * (1 - fall) * (0.6 + 0.4 * Math.sin(life * 0.37));
  wind[0] = -pace * Math.sin(course) + breeze * Math.sin(life * 0.9);
  wind[1] = leap > 0 && leap < 1 ? -5.3 * Math.cos(Math.PI * leap) : 0;
  wind[2] = -pace * Math.cos(course) - breeze * (0.5 + 0.5 * Math.sin(life * 1.3));
  const turned = wrap((state.facing ?? 0) - (state.faced ?? state.facing ?? 0));
  state.faced = state.facing;
  flow(state.mantle, built.mantle, {
    dt: state.dt,
    // Climbing into the saddle, or down again, takes no time at all.
    snap: state.snap || !!riding !== !!state.mounted,
    t,
    wind,
    places,
    clavicles: shoulders,
    spin: Math.abs(turned) > 1.2 ? 0 : turned,
    packs: built.packs,
    stowed: built.sling ? stowed(state) * (1 - smoothstep(fall, 0.5, 0.7)) : 0,
    ground: riding ? -9 : 0.03 * fall,
    // However hard somebody swings about, a cloak on two feet stays more or less upright.
    hang: riding || leap > 0 ? 0 : (0.55 - 0.03 * pace) * (1 - smoothstep(fall, 0, 0.4)),
    saddle: riding ? { hip: rig[bones.hips].userData.rest.y, tip: saddle?.tip ?? 0 } : null,
  });
  state.mounted = !!riding;
}
// How fast a mount goes. If nobody says, judge by how hard it tosses its rider.
function gallop(state, saddle, speed) {
  // At a walk the cloak stays where it lies.
  if (speed !== undefined) return Math.min(speed, 14) * smoothstep(speed, 2.5, 6);
  const rise = saddle?.rise ?? 0,
    toss = state.dt > 0 ? Math.abs(rise - (state.risen ?? rise)) / state.dt : 0;
  state.risen = rise;
  state.toss = state.snap ? 0 : lerp(state.toss ?? 0, toss, 1 - Math.exp(-state.dt * 3));
  return Math.min(11, Math.max(0, state.toss - 0.12) * 22);
}

// Whoever calls this also decides `since`, the seconds since the last blow began, and whether a spell is
// under way.
export function perform(model, t, moving, riding, since, casting) {
  solve(model, compose(model, t, moving, riding, since, casting));
  cloak(model, t, riding);
}
