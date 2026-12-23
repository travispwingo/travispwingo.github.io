import { Matrix4, Quaternion, Vector3 } from './lib/three.module.min.js';

// Keeps a beast on the ground instead of in it. Every bone knows the outermost points of the flesh it carries, and
// a joint that would push one of them under turns just far enough to lay it on top.
const p = new Vector3(),
  joint = new Vector3(),
  axis = new Vector3(),
  aside = new Quaternion(),
  spin = new Quaternion(),
  still = new Matrix4();

// The outermost points of each bone's share of the skin, in fourteen directions, measured from its joint.
export function extremes(bones, position, skin, weight) {
  const ways = [];
  for (let x = -1; x < 2; x++)
    for (let y = -1; y < 2; y++)
      for (let z = -1; z < 2; z++) {
        const n = Math.abs(x) + Math.abs(y) + Math.abs(z);
        if (n === 1 || n === 3) ways.push([x, y, z]);
      }
  const far = bones.map(() => ways.map(() => [-Infinity, -1]));
  for (let i = 0; i < position.length / 3; i++) {
    let k = 0;
    for (let j = 1; j < 4; j++) if (weight[i * 4 + j] > weight[i * 4 + k]) k = j;
    const list = far[skin[i * 4 + k]];
    ways.forEach(([x, y, z], j) => {
      const reach = x * position[i * 3] + y * position[i * 3 + 1] + z * position[i * 3 + 2];
      if (reach > list[j][0]) list[j] = [reach, i];
    });
  }
  return far.map((list, b) =>
    [...new Set(list.map(([, i]) => i))]
      .filter((i) => i >= 0)
      .map((i) => new Vector3().fromArray(position, i * 3).sub(bones[b].at)),
  );
}

export function footing(rig) {
  const at = new Map(Object.values(rig).map((bone) => [bone, new Matrix4()]));
  // Work out where a bone and all it carries stand now, in the beast's own space.
  function place(bone, up = at.get(bone.parent) ?? still) {
    bone.updateMatrix();
    const m = at.get(bone).multiplyMatrices(up, bone.matrix);
    for (const child of bone.children) if (at.has(child)) place(child, m);
  }
  function lowest(bones, out) {
    let least = Infinity;
    for (const bone of bones)
      for (const point of bone?.userData.touch ?? []) {
        p.copy(point).applyMatrix4(at.get(bone));
        if (p.y < least) {
          least = p.y;
          out?.copy(p);
        }
      }
    return least;
  }
  // Turn `bone` until nothing in `carried` lies below `floor`, but by no more than `most`.
  const under = new Vector3();
  function lift(bone, carried, floor = 0, most = 0.8) {
    if (!bone) return;
    let left = most;
    for (let i = 0; i < 4 && left > 0.001; i++) {
      const miss = floor - lowest(carried, under);
      if (!(miss > 0.002)) return;
      joint.setFromMatrixPosition(at.get(bone));
      under.sub(joint);
      const flat = Math.hypot(under.x, under.z),
        long = Math.hypot(flat, under.y);
      if (flat < 0.02) return;
      const angle = Math.min(
        left,
        Math.asin(Math.min(1, (under.y + miss) / long)) - Math.atan2(under.y, flat),
      );
      left -= angle;
      axis.set(-under.z / flat, 0, under.x / flat);
      const up = at.get(bone.parent) ?? still;
      aside.setFromRotationMatrix(up);
      spin.setFromAxisAngle(axis, angle).premultiply(aside.clone().invert()).multiply(aside);
      bone.quaternion.premultiply(spin);
      place(bone, up);
    }
  }
  // Let a fallen body down, or up, until its trunk touches the ground. Fins, reeds and crystals on its back give
  // way under the weight, so it may `sink` by so much.
  function drop(root, trunk, by = 1, sink = 0.02) {
    place(root);
    root.position.y -= (lowest(trunk) + sink) * by;
    place(root);
  }
  // Lay a whole tail or limb down, joint after joint, each with everything that hangs from it.
  const lay = (chain, floor = 0, most = 0.8) =>
    chain.forEach((bone, i) => lift(bone, chain.slice(i), floor, most));
  return { place, lowest, lift, drop, lay };
}
