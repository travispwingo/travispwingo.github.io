import * as T from './lib/three.module.min.js';
import { bones } from './attire.js';

// Weapons and shields hang on the back until they are needed. Every outfit is measured once, so nothing sinks
// into a cloak, a quiver or a broad neck. motion.js decides when each piece changes places.

const { clamp } = T.MathUtils;
// How each kind of weapon hangs. `lean` turns it from upright toward the left, in radians, and `middle` is
// the part of it, in metres above the grip, that crosses the spine. Swords go in point first, with the hilt
// above the right shoulder. Anything with a long shaft hangs head up, the grip within reach of the right hip.
const straps = {
  sword: { lean: Math.PI - 0.45, middle: 0.52 },
  axe: { lean: 0.7, middle: 0.3 },
  bow: { lean: 0.55, middle: 0 },
  staff: { lean: 0.62, middle: 0.35 },
  mace: { lean: 0.62, middle: 0.3 },
};
const { grip, nock, fore, hand, shin, foot } = bones,
  limbs = new Set([...grip, nock, ...fore, ...hand, ...shin, ...foot]);
// Cloth and shoulder furs give way under a load, by this much.
const soft = [];
for (const bone of bones.cape) soft[bone] = 0.05;
for (const bone of bones.clavicle) soft[bone] = 0.15;

// `main` lists the bone that moves each point the most, and `rest` where every joint is at first. The answer
// holds `sling` for the weapon and `strap` for the shield: where each lies against the ribs.
export function burden(geometry, main, rest, job) {
  const { position } = geometry.attributes,
    ribs = rest[bones.chest],
    [, handle] = rest[grip[0]],
    [, high] = rest[bones.arm[1]],
    [, low] = rest[bones.hips];
  const armed = main.includes(grip[0]),
    shield = armed && free(geometry, main);
  if (!armed) return { shield, packs: [] };
  let [butt, tip] = [0, 0];
  main.forEach((bone, i) => {
    if (bone !== grip[0]) return;
    butt = Math.min(butt, position.getY(i) - handle);
    tip = Math.max(tip, position.getY(i) - handle);
  });
  const kind = job ? ['', 'bow', 'staff', 'mace'][job] : butt < -0.32 ? 'axe' : 'sword',
    centre = low + (high - low) * 0.62;
  let { lean, middle } = straps[kind];
  // Nobody trails a staff along the ground.
  const spare = (centre - 0.24) / (middle - butt);
  if (kind !== 'sword' && spare < 1) lean = Math.max(lean, Math.min(1.1, Math.acos(spare)));

  // Lay a straight edge against the back along the weapon. It touches once above the middle and once below.
  const along = [Math.sin(lean), Math.cos(lean)],
    ends = kind === 'sword' ? [middle - tip, middle - butt] : [butt - middle, tip - middle],
    touch = [0, 0];
  main.forEach((bone, i) => {
    if (limbs.has(bone)) return;
    const x = position.getX(i),
      y = position.getY(i) - centre,
      up = Math.sign(along[1]) * (along[1] * y + along[0] * x),
      aside = Math.abs(along[1] * x - along[0] * y);
    if (up < ends[0] - 0.05 || up > ends[1] + 0.05) return;
    if (aside > (shield ? 0.3 : 0.13) && !(shield && Math.hypot(x, y) < 0.36)) return;
    const half = y > 0 ? 1 : 0;
    touch[half] = Math.max(touch[half], -position.getZ(i) - (soft[bone] ?? 0));
  });
  const slope = clamp((touch[1] - touch[0]) / 0.7, -0.3, 0.3),
    up = new T.Vector3(0, 1, -slope).normalize(),
    out = new T.Vector3(0, -slope, -1).normalize(),
    spine = new T.Vector3(0, centre - ribs[1], -Math.max(...touch) - 0.055 - ribs[2]);

  // The flat of the weapon lies against the back.
  const shaft = new T.Vector3(along[0], 0, 0).addScaledVector(up, along[1]).normalize(),
    turn = square(out, shaft),
    at = spine.clone().addScaledVector(shaft, -middle);
  const strap = shield ? cover(position, main, rest, spine, up, out) : null;
  // A straight edge touches only the highest folds. Let the load sink until it really rests on something.
  const load = [{ at, turn, bone: grip[0] }, strap && { ...strap, bone: grip[1] }],
    sink = slack(position, main, rest, shield, load);
  for (const place of [spine, at, strap?.at]) place?.addScaledVector(out, -sink);
  // What the cloak has to stay under: each thing as a strip lying on the back.
  const packs = [{ at: spine, out, shaft, ends: [butt - middle, tip - middle], wide: 0.05 }];
  if (strap) {
    // A shield bears on the cloth down to its lower tip.
    const { tall, wide, tip } = strap;
    packs.push({ at: spine, out, shaft: up, ends: [-tip, tall], wide, broad: true });
  }
  return { shield, kind, sling: { at, turn }, strap, packs };
}
// How much air there is between the load and whatever is under it, at the closest place.
function slack(position, main, rest, shield, items) {
  const patch = 0.1,
    key = (x, y) => Math.round(x / patch) * 1000 + Math.round(y / patch),
    under = new Map(),
    p = new T.Vector3();
  main.forEach((bone, i) => {
    if (limbs.has(bone)) return;
    const k = key(position.getX(i), position.getY(i)),
      give = (soft[bone] ?? 0) * (shield ? 1 : 0.3);
    under.set(k, Math.min(under.get(k) ?? 9, position.getZ(i) + give));
  });
  let gap = 9;
  for (const item of items)
    if (item)
      main.forEach((bone, i) => {
        if (bone !== item.bone) return;
        p.fromBufferAttribute(position, i);
        p.set(...rest[bone].map((v, n) => p.getComponent(n) - v)).applyQuaternion(item.turn);
        p.add(item.at);
        const [x, y, z] = rest[bones.chest];
        gap = Math.min(gap, (under.get(key(p.x + x, p.y + y)) ?? 9) - p.z - z);
      });
  return clamp(gap - 0.005, -0.05, 0.16);
}
// The left grip carries nothing, so it takes over the shield, which is laid down after every weapon.
function free({ attributes: { skinIndex } }, main) {
  const last = Math.max(main.lastIndexOf(grip[0]), main.lastIndexOf(nock));
  for (let i = last + 1; i < main.length; i++) {
    if (main[i] !== fore[1]) continue;
    main[i] = grip[1];
    for (let k = 0; k < 4; k++)
      if (skinIndex.getComponent(i, k) === fore[1]) skinIndex.setComponent(i, k, grip[1]);
    skinIndex.needsUpdate = true;
  }
  return main.includes(grip[1]);
}
// The shield covers the weapon, face outward.
function cover(position, main, rest, spine, up, out) {
  const pivot = rest[grip[1]],
    points = [];
  main.forEach((bone, i) => {
    if (bone === grip[1]) points.push(['getX', 'getY', 'getZ'].map((axis) => position[axis](i)));
  });
  const heart = [0, 1, 2].map((k) => points.reduce((sum, point) => sum + point[k], 0) / points.length),
    spread = (j, k) => points.reduce((sum, p) => sum + (p[j] - heart[j]) * (p[k] - heart[k]), 0);
  // On the arm it stands upright and faces left, the way in which it is thinnest.
  const flat = 0.5 * Math.atan2(2 * spread(0, 2), spread(0, 0) - spread(2, 2)),
    side = Math.sin(flat) > 0 ? -1 : 1,
    face = new T.Vector3(-Math.sin(flat) * side, 0, Math.cos(flat) * side);
  const before = square(new T.Vector3(face.z, 0, -face.x), new T.Vector3(0, 1, 0)).invert(),
    turn = square(new T.Vector3().crossVectors(up, out), up).multiply(before);
  const at = spine
    .clone()
    .addScaledVector(out, 0.07)
    .sub(new T.Vector3(...heart.map((v, k) => v - pivot[k])).applyQuaternion(turn));
  at.y -= 0.04;
  const reach = (k) => Math.max(...points.map((p) => Math.abs(p[k] - heart[k]))),
    wide = reach(Math.abs(face.x) > 0.7 ? 2 : 0);
  // For laying it down: how it stands on the arm, and how far it reaches behind its middle.
  const resting = {
    before,
    heart: new T.Vector3(...heart.map((v, k) => v - pivot[k])),
    back: Math.max(
      ...points.map((p) => -heart.reduce((sum, v, k) => sum + (p[k] - v) * face.getComponent(k), 0)),
    ),
    wide,
  };
  return { at, turn, tall: reach(1) * 0.72, tip: reach(1) + 0.04, wide: wide * 0.5, resting };
}
// The turn that carries x and y onto two directions at right angles.
function square(x, y) {
  const z = new T.Vector3().crossVectors(x, y);
  return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
}
