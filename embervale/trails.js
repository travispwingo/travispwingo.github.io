import * as T from './lib/three.module.min.js';
import { cutting, measure } from './motion.js';
import { bones } from './attire.js';

// Light hangs in the air for a moment behind a swung blade. Every trail follows the real edge of the weapon,
// so it can never leave the hand, and all of them share one draw.
const most = 10, // fighters with a trail at once
  kept = 14, // moments remembered for each
  fine = 4, // steps drawn between two moments
  life = 0.13, // seconds a trail lingers
  // Across the blade: how far along it, and how brightly it burns there. Only the outer edge is really
  // bright.
  bands = [
    [0.52, 0],
    [0.88, 0.16],
    [1, 1],
  ];

export function bladeTrails(scene) {
  const rows = (kept - 1) * fine + 1,
    points = new T.BufferAttribute(new Float32Array(most * rows * 9), 3).setUsage(T.DynamicDrawUsage),
    colors = new T.BufferAttribute(new Float32Array(most * rows * 9), 3).setUsage(T.DynamicDrawUsage),
    index = [];
  for (let n = 0; n < most; n++)
    for (let i = 0; i < rows - 1; i++)
      for (let j = 0; j < 2; j++) {
        const k = (n * rows + i) * 3 + j;
        index.push(k, k + 1, k + 3, k + 3, k + 1, k + 4);
      }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', points);
  geometry.setAttribute('color', colors);
  geometry.setIndex(index);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      forceSinglePass: true,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.visible = false;
  scene.add(mesh);
  const paths = new Map(),
    edge = new T.Vector3(),
    tint = new T.Color();
  // A moment is a list: three numbers for the place of each band, then the time.
  const clock = 3 * bands.length;
  const spline = (list, i, k, u) => {
    const at = (n) => list[Math.min(list.length - 1, Math.max(0, n))][k],
      [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
  };
  return {
    // Call for every fighter once its body is in place for this frame.
    follow(model, t, color = 0xffe9b8) {
      let path = paths.get(model);
      if (!cutting(model)) return;
      if (!path) {
        if (paths.size >= most) return;
        paths.set(model, (path = { moments: [], color }));
      }
      path.color = color;
      const grip = model.userData.rig[bones.grip[0]],
        { tip } = measure(model);
      grip.updateWorldMatrix(true, false);
      const moment = [];
      for (const [along] of bands) {
        edge.set(0, tip * along, 0).applyMatrix4(grip.matrixWorld);
        moment.push(edge.x, edge.y, edge.z);
      }
      path.moments.push([...moment, t]);
      if (path.moments.length > kept) path.moments.shift();
    },
    draw(t) {
      let n = 0;
      for (const [model, { moments, color }] of paths) {
        while (moments.length && t - moments[0][clock] > life) moments.shift();
        if (!moments.length) {
          paths.delete(model);
          continue;
        }
        if (moments.length < 2) continue;
        tint.setHex(color);
        const last = (moments.length - 1) * fine;
        for (let i = 0; i < rows; i++) {
          const step = Math.min(i, last),
            m = Math.min(moments.length - 2, Math.floor(step / fine)),
            u = step / fine - m,
            then = moments[m][clock] + (moments[m + 1][clock] - moments[m][clock]) * u,
            fresh = Math.max(0, 1 - (t - then) / life);
          bands.forEach(([, heat], j) => {
            const k = (n * rows + i) * 3 + j,
              from = j * 3,
              glow = fresh * fresh * heat;
            points.setXYZ(k, ...[0, 1, 2].map((axis) => spline(moments, m, from + axis, u)));
            colors.setXYZ(k, tint.r * glow, tint.g * glow, tint.b * glow);
          });
        }
        n++;
      }
      mesh.visible = n > 0;
      geometry.setDrawRange(0, n * (rows - 1) * 12);
      if (n) points.needsUpdate = colors.needsUpdate = true;
    },
  };
}
