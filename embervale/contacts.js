import * as T from './lib/three.module.min.js';
import { blob } from './models.js';

// The soft dark patch under everybody's feet. It hugs the slope, and all of them together are one draw.
const most = 96;
export function contacts(scene, height) {
  const { geometry, material } = blob(),
    patches = new T.InstancedMesh(geometry, material, most);
  patches.frustumCulled = false;
  patches.renderOrder = -1;
  scene.add(patches);
  const flat = new T.Vector3(0, 0, 1),
    up = new T.Vector3(),
    place = new T.Vector3(),
    size = new T.Vector3(),
    turn = new T.Quaternion(),
    matrix = new T.Matrix4();
  return {
    begin() {
      patches.count = 0;
    },
    // `r` is how wide a body stands. At the edge of a step or a bridge the patch stays level.
    under(x, z, r, y = height(x, z)) {
      if (patches.count === most) return;
      const reach = r * 0.35,
        east = (height(x + reach, z) - height(x - reach, z)) / (2 * reach),
        south = (height(x, z + reach) - height(x, z - reach)) / (2 * reach);
      up.set(-east, 1, -south);
      if (Math.hypot(east, south) > 0.9) up.set(0, 1, 0);
      turn.setFromUnitVectors(flat, up.normalize());
      place.set(x, y, z).addScaledVector(up, 0.05);
      patches.setMatrixAt(patches.count++, matrix.compose(place, turn, size.set(r * 1.135, r * 0.986, 1)));
    },
    finish() {
      patches.visible = patches.count > 0;
      patches.instanceMatrix.needsUpdate = true;
    },
  };
}
