import * as T from './lib/three.module.min.js';
import { bones } from './attire.js';

// THE FALLEN
//
// moves.js throws a body down and motion.js poses it. Here it comes to rest: no boot, pauldron or elbow sinks
// into the ground, arms that ended up in the air come down to it, and whatever was carried lies flat beside.
const { Vector3, Quaternion, Matrix4 } = T;
const { clamp } = T.MathUtils;

// ——— Measuring ———
// The outermost points of each part, looking every way. A part touches the ground with one of these.
const ways = Array.from({ length: 80 }, (_, i) => {
  const y = 1 - (2 * i + 1) / 80,
    round = i * 2.39996;
  return [Math.sqrt(1 - y * y) * Math.cos(round), y, Math.sqrt(1 - y * y) * Math.sin(round)];
});
const parts = 'hips spine chest neck head clavicle arm fore hand leg shin foot'.split(' ');
// Some ten thousand points of every body are held against all of them, so it is done with plain numbers.
const [east, upward, south] = [0, 1, 2].map((k) => Float64Array.from(ways, (way) => way[k]));
export function contacts(position, main, rest) {
  const found = [],
    from = (i, [x, y, z]) => [position.getX(i) - x, position.getY(i) - y, position.getZ(i) - z];
  for (const bone of parts.flatMap((name) => bones[name]))
    found[bone] = { far: new Float64Array(ways.length).fill(-9), at: new Int32Array(ways.length).fill(-1) };
  main.forEach((bone, i) => {
    if (!found[bone]) return;
    const { far, at } = found[bone],
      [x, y, z] = from(i, rest[bone]);
    for (let n = 0; n < far.length; n++) {
      const d = x * east[n] + y * upward[n] + z * south[n];
      if (d > far[n]) {
        far[n] = d;
        at[n] = i;
      }
    }
  });
  return found.map(({ at }, bone) => [...new Set(at)].filter((i) => i >= 0).map((i) => from(i, rest[bone])));
}

// ——— Resting ———
const turn = new Quaternion(),
  world = new Quaternion(),
  nudge = new Quaternion(),
  joint = new Vector3(),
  axis = new Vector3(),
  a = new Vector3(),
  low = new Vector3();
// How high the lowest point of a part is above its own joint, once turned. `low` holds that point.
export function lowest(points, { x, y, z, w }) {
  const [mx, my, mz] = [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)];
  let least = 0,
    at = null;
  for (const p of points) {
    const high = p[0] * mx + p[1] * my + p[2] * mz;
    if (at && high >= least) continue;
    least = high;
    at = p;
  }
  if (at) low.set(...at);
  return least;
}
// Turn a part about its joint until its lowest point just touches the ground. Unless it is `limp`, it only
// ever goes up. `most` is the furthest it may turn, and `pad` how far above the ground it stays.
function ease(bone, points, limp, most, w, pad = 0) {
  for (let i = 0; i < 5; i++) {
    turn.copy(world).multiply(bone.quaternion);
    const high = lowest(points, turn);
    if (joint.y + high >= pad && (!limp || i)) return;
    tilt(bone, a.copy(low).applyQuaternion(turn), pad - joint.y, most, w);
  }
}
// Turn a part until the point `p`, seen from its joint, is at a certain height above that joint.
function tilt(bone, p, high, most, w) {
  const far = p.length();
  if (far < 1e-3 || Math.hypot(p.x, p.z) < 1e-3) return;
  const angle = Math.asin(clamp(high / far, -1, 1)) - Math.asin(clamp(p.y / far, -1, 1));
  axis.set(-p.z, 0, p.x).normalize();
  nudge.setFromAxisAngle(axis, clamp(angle, -most, most) * w);
  bone.quaternion.premultiply(turn.copy(world).invert().multiply(nudge).multiply(world));
}
// Fingers never point at the sky.
function wilt(bone, points, w) {
  const tip = points.reduce((best, p) => (Math.hypot(...p) > Math.hypot(...best) ? p : best));
  turn.copy(world).multiply(bone.quaternion);
  a.set(...tip).applyQuaternion(turn);
  if (joint.y + a.y > 0.1) tilt(bone, a, 0.06 - joint.y, 1.5, w);
}
const limbs = [0, 1].flatMap((k) => [
  // Heavy shoulder armour pushes the whole shoulder up.
  [bones.chest, [bones.clavicle[k], false, 0.7, 0.05], [bones.arm[k], true, 0.9], [bones.fore[k], true, 0.9], [bones.hand[k], false, 0.7]], // prettier-ignore
  [bones.hips, [bones.leg[k], false, 0.5], [bones.shin[k], false, 0.7], [bones.foot[k], false, 1.2]],
]);
// `trunk` says where the hips and ribs are, as { [bone]: { turn, at } }. Afterwards `hands` holds the same
// for both hands.
export const hands = [0, 1].map(() => ({ turn: new Quaternion(), at: new Vector3() }));
export function rest(rig, touch, trunk, w) {
  for (const [from, ...chain] of limbs) {
    world.copy(trunk[from].turn);
    joint.copy(trunk[from].at);
    for (const [bone, limp, most, pad] of chain) {
      joint.add(a.copy(rig[bone].position).applyQuaternion(world));
      const k = bones.hand.indexOf(bone);
      if (k >= 0) wilt(rig[bone], touch[bone], w);
      ease(rig[bone], touch[bone], limp, most, w, pad);
      world.multiply(rig[bone].quaternion);
      if (k < 0) continue;
      hands[k].turn.copy(world);
      hands[k].at.copy(joint);
    }
  }
}

// ——— What they carried ———
const up = new Vector3(0, 1, 0),
  ahead = new Vector3(),
  side = new Vector3(),
  spot = new Vector3(),
  flat = new Quaternion(),
  basis = new Matrix4();
const square = (out, x, y) =>
  out.setFromRotationMatrix(basis.makeBasis(x, y, a.crossVectors(x, y)));
// Lay a weapon or a shield flat on the ground: next to the body if it hung on the back, else where the hand
// let go of it. `item` and `lay` are its place and its turn until now, and change.
export function drop(k, { ribs, item, lay, stowed, built, w }) {
  const { sling, strap, tip, butt } = built,
    thin = Math.min(...built.across),
    edge = built.across[0] > built.across[1]; // it lies on whichever side is the thinner
  if (w <= 0 || !(k ? strap : sling)) return;
  // The way the body points, and the right or left side of it.
  ahead.copy(up).applyQuaternion(ribs.turn).setY(0).normalize();
  side.set(k ? 1 : -1, 0, 0).applyQuaternion(ribs.turn).setY(0);
  side.addScaledVector(ahead, -side.dot(ahead)).normalize();
  if (k) {
    const { heart, back, before, wide } = strap.resting;
    spot.copy(stowed > 0.5 ? ribs.at : hands[1].at);
    if (stowed > 0.5) spot.addScaledVector(side, built.broad + wide * 0.7).addScaledVector(ahead, -0.2);
    else spot.addScaledVector(side, wide * 0.35);
    spot.y = back + 0.012;
    square(flat, side.crossVectors(ahead, up), ahead).multiply(before);
    spot.sub(a.copy(heart).applyQuaternion(flat));
  } else if (stowed > 0.5) {
    spot.copy(ribs.at).addScaledVector(side, built.broad + 0.12).addScaledVector(ahead, -0.15);
    ahead.addScaledVector(side, 0.22).normalize();
    spot.addScaledVector(ahead, -(tip + butt) / 2);
    spot.y = thin + 0.01;
    if (edge) square(flat, side.crossVectors(ahead, up), ahead);
    else square(flat, up, ahead);
  } else {
    ahead.set(0, 1, 0).applyQuaternion(lay).setY(0).normalize();
    a.set(edge ? 0 : 1, 0, edge ? 1 : 0).applyQuaternion(lay);
    side.set(0, a.y < 0 ? -1 : 1, 0);
    if (edge) side.crossVectors(ahead, side);
    square(flat, side, ahead);
    spot.copy(item).setY(Math.min(Math.max(item.y, thin + 0.01), thin + 0.05));
  }
  item.lerp(spot, w);
  lay.slerp(flat, w);
}
