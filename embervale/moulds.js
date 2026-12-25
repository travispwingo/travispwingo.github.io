// Bodies in steps. A beast is drawn in one go, by a function that calls for its skins, its horns and its tufts one after
// another, and the skins take thirty milliseconds, twice as long as a picture may. So whoever has time lets the
// function run twice: the first time it only notes which skins it wants, then they are made in the gaps between
// frames, and the second time they lie ready.
import * as T from './lib/three.module.min.js';
import { peltMaterial } from './pelt.js';
import { recede } from './distance.js';
import { atOnce } from './steps.js';

let noted = null,
  ready = [];
// The outcome of `work`, a generator: at once, or from what lies ready. Nothing while they are only noted.
export function piece(work) {
  if (noted) return void noted.push(work);
  return ready.length ? ready.shift() : atOnce(work);
}
function* prepared(draw) {
  const wanted = [],
    made = [];
  noted = wanted;
  try {
    draw();
  } finally {
    noted = null;
  }
  yield;
  for (const work of wanted) made.push(yield* work);
  ready = made;
  try {
    return draw();
  } finally {
    ready = [];
  }
}

// One geometry per species, however many are on screen. Each call returns a fresh group with its own skeleton.
// `perform(rig, group)` returns the pose function.
export function species(draw, perform, { spirit = false, scale = 1, dyes = null } = {}) {
  let cast;
  // In steps, for whoever has time (creatures.js).
  function* mould() {
    if (cast) return;
    const form = yield* prepared(draw);
    yield;
    cast ??= form.finish();
  }
  const build = (tint) => {
    cast ??= draw().finish();
    const group = new T.Group(),
      rig = {};
    const bones = cast.bones.map(({ name, parent, at }, i) => {
      const bone = new T.Bone();
      bone.name = name;
      const up = parent === null || parent === undefined ? null : cast.bones[parent];
      bone.userData.rest = up ? at.clone().sub(up.at) : at.clone();
      bone.userData.touch = cast.touch[i];
      bone.position.copy(bone.userData.rest);
      rig[name] = bone;
      return bone;
    });
    cast.bones.forEach(({ parent }, i) =>
      (parent === null || parent === undefined ? group : bones[parent]).add(bones[i]),
    );
    const mesh = new T.SkinnedMesh(cast.geometry, peltMaterial(tint, spirit, dyes, cast.creases, bones.length));
    mesh.boundingSphere = cast.reach.clone();
    mesh.castShadow = true;
    recede(mesh);
    mesh.bind(new T.Skeleton(bones, cast.inverses), new T.Matrix4());
    group.add(mesh);
    group.scale.setScalar(scale);
    // Names hang just over the head, however tall it is. Several of a kind are drawn as one (throng.js).
    Object.assign(group.userData, { height: cast.geometry.boundingBox.max.y * scale, single: mesh, share: 'creatures' });
    const pose = perform(rig, group);
    // A mount sheds its saddle and blanket under a robe, which would only poke through the skirt.
    group.userData.pose = !cast.bare
      ? pose
      : (...now) => {
          const robed = group.parent?.children.some((o) => o.userData.body?.geometry.userData.cloth?.skirt);
          mesh.geometry = robed ? cast.bare : cast.geometry;
          pose(...now);
        };
    return group;
  };
  return Object.assign(build, { mould });
}
