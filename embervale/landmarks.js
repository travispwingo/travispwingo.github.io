// Keep one draw per shared geometry. Cull empty cells before testing individual
// plants, then compact only the visible transforms into each GPU instance buffer.
import * as T from './lib/three.module.min.js';

const cellSize = 22.5,
  plain = new T.Color(1, 1, 1);
const cellId = (x, z) => Math.floor(x / cellSize) * 100 + Math.floor(z / cellSize);
export function instancer(scene, height, defaultMaterial) {
  const batches = new Map(),
    ground = [],
    pieces = [];
  const obj = new T.Object3D();
  const slope = new T.Vector3(),
    turn = new T.Quaternion(),
    up = new T.Vector3(0, 1, 0);
  const frustum = new T.Frustum(),
    matrix = new T.Matrix4();
  function place(mesh, x, z, scale = 1, yaw = 0, y = height(x, z), options = {}) {
    const geo = mesh.geometry;
    if (!batches.has(geo)) {
      const { min = 0, max = 106, material = defaultMaterial, shadow = true } = options;
      if (!geo.boundingSphere) geo.computeBoundingSphere();
      batches.set(geo, { cells: new Map(), slots: [], total: 0, min, max, material, shadow });
    }
    const entry = batches.get(geo),
      id = cellId(x, z);
    let cell = entry.cells.get(id);
    if (!cell) {
      cell = { sites: [], bound: new T.Sphere() };
      entry.cells.set(id, cell);
    }
    obj.position.set(x, y, z);
    obj.rotation.set(0, yaw, 0);
    // Wide patches of turf lie along the hillside instead of cutting into it.
    if (mesh.userData.drape)
      slope.set(height(x - 0.9, z) - height(x + 0.9, z), 1.8, height(x, z - 0.9) - height(x, z + 0.9));
    // Rocks bring the slope that they lie on: [fall to the east, fall to the south].
    if (options.lie) slope.set(options.lie[0], 1, options.lie[1]);
    if (mesh.userData.drape || options.lie)
      obj.quaternion.premultiply(turn.setFromUnitVectors(up, slope.normalize()));
    obj.scale.setScalar(scale);
    obj.updateMatrix();
    // Roots follow the hillside while the trunk stays upright.
    if (mesh.userData.rooted) {
      const e = obj.matrix.elements,
        dx = (height(x + 1.2, z) - height(x - 1.2, z)) / 2.4,
        dz = (height(x, z + 1.2) - height(x, z - 1.2)) / 2.4;
      for (const k of [0, 8]) e[k + 1] += dx * e[k] + dz * e[k + 2];
    }
    const bound = geo.boundingSphere.clone().applyMatrix4(obj.matrix);
    cell.bound.union(bound);
    cell.sites.push({ x, y, z, bound, transform: obj.matrix.clone(), tint: options.tint });
    entry.tinted ||= !!options.tint;
    entry.total++;
  }
  // Keep all terrain samples (including shared edges) in their original local
  // coordinates. Reorder only the index buffer, so grass and roads do not tile
  // differently at LOD boundaries.
  function addLand(mesh, { reach = 164, patches = 6 } = {}) {
    const geo = mesh.geometry,
      segments = geo.parameters.widthSegments;
    const indices = geo.index.array;
    const groups = [];
    const p = geo.attributes.position;
    const vertex = new T.Vector3();
    const rows = geo.parameters.heightSegments;
    const stride = Math.ceil(segments / patches);
    for (let row = 0; row < rows; row += stride) {
      const h = Math.min(stride, rows - row);
      for (let col = 0; col < segments; col += stride) {
        const w = Math.min(stride, segments - col);
        const chunk = new indices.constructor(w * h * 6);
        const box = new T.Box3();
        for (let j = 0; j <= h; j++) {
          // Each patch has w*h cells but shares the outer vertex ring with
          // its neighbours. Include the far edge in the bounds exactly once.
          if (j < h) {
            const from = ((row + j) * segments + col) * 6;
            chunk.set(indices.subarray(from, from + w * 6), j * w * 6);
          }
          for (let k = 0; k <= w; k++) {
            vertex.fromBufferAttribute(p, (row + j) * (segments + 1) + col + k);
            box.expandByPoint(vertex);
          }
        }
        const bound = box.translate(mesh.position).getBoundingSphere(new T.Sphere());
        groups.push({ bound, chunk });
      }
    }
    geo.index.setUsage(T.DynamicDrawUsage);
    ground.push({ mesh, groups, reach });
    scene.add(mesh);
  }
  // Something drawn once that is not worth sending to the graphics card from far away.
  function addPiece(mesh, reach = 170) {
    mesh.geometry.computeBoundingSphere();
    pieces.push({ mesh, reach, bound: mesh.geometry.boundingSphere.clone().translate(mesh.position) });
    scene.add(mesh);
  }
  function finish() {
    for (const [geo, b] of batches) {
      const mesh = new T.InstancedMesh(geo, b.material, b.total);
      mesh.castShadow = b.shadow;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      b.mesh = mesh;
      let i = 0;
      for (const cell of b.cells.values())
        for (const site of cell.sites) {
          if (b.tinted) mesh.setColorAt(i, site.tint || plain);
          mesh.setMatrixAt(i++, site.transform);
        }
      mesh.instanceColor?.setUsage(T.DynamicDrawUsage);
      scene.add(mesh);
    }
  }
  function update(camera) {
    const eye = camera.position;
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const { mesh, groups, reach } of ground) {
      const geo = mesh.geometry;
      let k = 0,
        first = Infinity;
      for (let i = 0; i < groups.length; i++) {
        const { bound, chunk } = groups[i];
        const draw = eye.distanceTo(bound.center) < reach + bound.radius && frustum.intersectsSphere(bound);
        if (draw) {
          if (groups[i].offset !== k) {
            geo.index.array.set(chunk, k);
            first = Math.min(first, k);
            groups[i].offset = k;
          }
          k += chunk.length;
        } else groups[i].offset = -1;
      }
      if (first < k) {
        geo.index.addUpdateRange(first, k - first);
        geo.index.needsUpdate = true;
      }
      geo.setDrawRange(0, k);
      mesh.visible = k > 0;
    }
    for (const { mesh, reach, bound } of pieces) {
      mesh.visible = eye.distanceTo(bound.center) < reach + bound.radius;
      mesh.userData.simplify?.(eye);
    }
    for (const b of batches.values()) {
      const { mesh, cells, min, max, shadow } = b;
      let count = 0,
        first = Infinity;
      for (const { bound, sites } of cells.values()) {
        const distance = eye.distanceTo(bound.center) - bound.radius;
        if (distance > max || (!frustum.intersectsSphere(bound) && (!shadow || distance > 21))) continue;
        for (const site of sites) {
          const d2 = (site.x - eye.x) ** 2 + (site.z - eye.z) ** 2 + (site.y - eye.y) ** 2;
          if (
            d2 >= max * max ||
            d2 < min * min ||
            ((!shadow || d2 > 441) && !frustum.intersectsSphere(site.bound))
          ) {
            continue;
          }
          // An unchanged index alone is insufficient after a whole cell was
          // culled. Compare with the actual owner of this GPU slot instead.
          if (b.slots[count] !== site) {
            mesh.setMatrixAt(count, site.transform);
            if (b.tinted) mesh.setColorAt(count, site.tint || plain);
            first = Math.min(first, count);
            b.slots[count] = site;
          }
          count++;
        }
      }
      // Avoid transferring the full six-zone transform buffer as a few plants
      // cross the edge of the viewport. Three clears ranges after each upload.
      if (first < count) {
        mesh.instanceMatrix.addUpdateRange(first * 16, (count - first) * 16);
        mesh.instanceMatrix.needsUpdate = true;
        if (b.tinted) {
          mesh.instanceColor.addUpdateRange(first * 3, (count - first) * 3);
          mesh.instanceColor.needsUpdate = true;
        }
      }
      mesh.visible = count > 0;
      mesh.count = count;
    }
  }
  return { place, addLand, addPiece, finish, update };
}
