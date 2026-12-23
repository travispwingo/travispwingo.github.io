import { MathUtils } from './lib/three.module.min.js';
import { bones, joints } from './attire.js';
import { at, manners, play, size, stances, tasks } from './moves.js';

// The legs of people: how they walk, run, wade and swim, turn on the spot and come down from a jump.
const { clamp, lerp, smoothstep } = MathUtils;
const tau = Math.PI * 2;
export const wrap = (angle) => angle - tau * Math.round(angle / tau);

// ——— Stride ———
// One full cycle, in seconds, for a speed in leg lengths a second. Short legs hurry and long ones lope.
export const walkCycle = (v) => 0.8 / v + 0.52;
export const runCycle = (v, tempo) => (0.65 * (5.94 / Math.max(2, v)) ** 0.32) / tempo;
export const heroSpeed = 6;
const legs = manners.map((_, race) => {
  const rest = joints(race),
    span = (a, b) => Math.hypot(...rest[a].map((n, i) => n - rest[b][i]));
  return span(bones.leg[1], bones.shin[1]) + span(bones.shin[1], bones.foot[1]);
});
// Each race's gait at a hero's run, in radians a second: 2π is two steps.
export const paces = manners.map(({ run }, race) => tau / runCycle(heroSpeed / legs[race], run.tempo));

// Eased segments through [time, value] pairs.
export function keys(u, list) {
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

export const mix = (out, other, w, from = 0, to = size) => {
  if (w <= 0) return;
  for (let i = from; i < to; i++) out[i] += (other[i] - out[i]) * w;
};
export const nudge = (out, name, k, amount) => (out[at[name] + k] += amount);

// Write the running or walking pose for this moment into `out`.
export function walkOn(out, model, v, moods) {
  const { race, job, state } = model.userData,
    { run, walk } = manners[race],
    { gait, bank, surge, wade = 0 } = moods,
    legs = state.swerve,
    course = (model.userData.course ?? 0) - legs,
    p = state.phase,
    of = (name) => lerp(walk[name], run[name], gait);
  const cycle = v * lerp(walkCycle(v), runCycle(v, run.tempo), gait) * state.haste;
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
  out[at.hips + 1] = of('hips') * beat(0) * ahead + 0.5 * aside + legs * 0.9;
  out[at.hips + 2] = -of('drop') * load - bank * 0.6;
  out[at.chest] = lean + 0.03 * gait * vault;
  out[at.chest + 1] = -of('twist') * beat(0.035) * ahead + 0.2 * aside + legs * 0.45;
  out[at.chest + 2] = of('roll') * load - bank;
  // The head rides level and looks where it is going.
  out[at.look] = 0.04 + 0.03 * gait * vault;
  out[at.look + 1] = 0.12 * out[at.chest + 1] - legs * 0.05;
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
    out[foot0 + 1] = up * (1 + 0.55 * wade);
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
    // Up to the thighs in water, the arms stay out of it.
    out[hand] += 0.34 * wade;
    out[hand + 1] += 0.2 * wade;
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

// Whoever runs sideways turns the legs that way and keeps the chest to the front. Whoever backs away takes the
// nearest line behind, in shorter and quicker steps.
const turned = 1.2; // radians, as far as hips can turn below the chest
export function swerve({ userData: { course = 0, state } }, walking, dt, snap) {
  const back = Math.abs(course) > 1.9,
    goal = walking ? clamp(back ? wrap(course + Math.PI) : course, -turned, turned) : 0,
    keep = snap ? 0 : Math.exp(-dt * 11);
  state.swerve = lerp(goal, state.swerve ?? goal, keep);
  if (walking) state.haste = lerp(back ? 0.7 : 1, state.haste ?? 1, keep);
}
// Counts the steps, so that the sound of each can be made when the foot comes down: `steps` on the userData.
export function footfall({ userData }, before, walking) {
  const { state } = userData;
  const landed = state.phase < before || (before < 0.5 && state.phase >= 0.5);
  if (walking && landed) userData.steps = (userData.steps ?? 0) + 1;
}
// Follow the way the actor faces. Returns how fast it is turning. Feet on the ground stay where they were put
// and step round one at a time once the body has twisted too far above them.
export function heading({ userData }, dt, snap, walking) {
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
export function land(pose, state, airborne, dt, snap) {
  if (state.airborne && !airborne) state.landed = 0;
  state.airborne = airborne;
  if (snap) state.landed = 9;
  state.landed = (state.landed ?? 9) + dt;
  const give = keys(clamp(state.landed / 0.36, 0, 1), [[0, 0], [0.25, 1], [1, 0]]); // prettier-ignore
  nudge(pose, 'root', 1, -0.17 * give);
  nudge(pose, 'chest', 0, 0.2 * give);
  nudge(pose, 'look', 0, 0.1 * give);
}
