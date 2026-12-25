import * as T from './lib/three.module.min.js';

// Who throws a shadow into the picture. Shadows are drawn for a square of light in front of the hero, and whatever
// does not reach into it with its own body throws its shadow beside it. Whoever stands behind the lens or beside it
// matters only if his shadow, drawn out from his head to the ground, falls into the picture all the same.
export function sunbeam() {
  const up = new T.Vector3(0, 1, 0),
    toSun = new T.Vector3(),
    across = new T.Vector3(),
    above = new T.Vector3(),
    middle = new T.Vector3(),
    half = new T.Vector3(),
    frustum = new T.Frustum(),
    matrix = new T.Matrix4();
  let wide = Infinity,
    x = 0,
    y = 0;
  const near = (at, r, s) =>
    Math.abs(at.dot(across) - x) < wide + r && Math.abs(at.dot(above) - y) < wide + s;
  const along = (axis) => Math.abs(axis.x) * half.x + Math.abs(axis.y) * half.y + Math.abs(axis.z) * half.z;
  // `tall` is the height of a thing over the ground at its foot, `reach` how far its body goes towards a plane. The
  // ground beside it may lie lower by a few metres.
  function falls(at, tall, reach) {
    if (toSun.y < 0.05) return true;
    const long = (tall + 5) / toSun.y;
    for (const { normal, constant } of frustum.planes) {
      const d = normal.dot(at) + constant + reach(normal);
      if (d < 0 && d - normal.dot(toSun) * long < 0) return false;
    }
    return true;
  }
  return {
    aim(sun, camera) {
      const { position } = sun.target;
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(matrix);
      toSun.subVectors(sun.position, position).normalize();
      across.crossVectors(up, toSun).normalize();
      above.crossVectors(toSun, across);
      x = position.dot(across);
      y = position.dot(above);
      // A little more than the square itself, for the soft rim of a shadow.
      wide = sun.shadow.camera.right + 1.5;
    },
    reaches: ({ center, radius }) => near(center, radius, radius) && falls(center, radius * 2, () => radius),
    meets(box) {
      box.getCenter(middle);
      box.getSize(half).multiplyScalar(0.5);
      return near(middle, along(across), along(above)) && falls(middle, half.y * 2, along);
    },
  };
}
