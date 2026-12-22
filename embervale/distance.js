import { Vector3 } from './lib/three.module.min.js';

// Far-off figures. A coarse copy keeps the same paint and joints but joins every vertex to a neighbour in a
// small grid, which drops about two thirds of the triangles. The two copies share all of their vertex data.
const coarse = new WeakMap();
function thin(geometry, cell, neck) {
  const { position, paintUV } = geometry.attributes,
    index = geometry.index.array;
  const keeper = new Map(),
    join = new Uint32Array(position.count);
  for (let i = 0; i < position.count; i++) {
    // Faces above the neck keep twice the detail, for they are what people look at.
    const head = position.array[i * 3 + 1] > neck,
      step = head ? cell / 2 : cell;
    const at = (axis) => Math.round(position.array[i * 3 + axis] / step) + 512;
    // Never join two different paints, nor two distant spots on the same painted sheet: that tears the cloth.
    const sheet = (axis) => Math.round(axis.call(paintUV, i) * 14);
    const key = [at(0), at(1), at(2), head, Math.round(paintUV.getZ(i)), sheet(paintUV.getX), sheet(paintUV.getY)].join();
    if (!keeper.has(key)) keeper.set(key, i);
    join[i] = keeper.get(key);
  }
  const kept = [],
    seen = new Set();
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [join[index[i]], join[index[i + 1]], join[index[i + 2]]];
    if (a === b || b === c || a === c) continue;
    const key = [a, b, c].sort((p, q) => p - q).join();
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(a, b, c);
  }
  const far = new geometry.constructor();
  for (const name in geometry.attributes) far.setAttribute(name, geometry.attributes[name]);
  far.setIndex(kept);
  far.boundingSphere = geometry.boundingSphere;
  return far;
}

const place = new Vector3(),
  eye = new Vector3();
let lastCut = 0;
// Swap a mesh between its two copies as the camera moves. `reach` is where a two metre figure becomes coarse.
export function recede(mesh, { reach = 21, cell = 0.1, neck = Infinity } = {}) {
  const near = mesh.geometry;
  mesh.onBeforeRender = (renderer, scene, camera) => {
    const { elements } = mesh.matrixWorld;
    const size = Math.hypot(elements[0], elements[1], elements[2]);
    const span = place
      .setFromMatrixPosition(mesh.matrixWorld)
      .distanceTo(eye.setFromMatrixPosition(camera.matrixWorld));
    const far = mesh.geometry !== near;
    if (span < reach * size * (far ? 0.92 : 1)) {
      mesh.geometry = near;
      return;
    }
    if (far) return;
    let copy = coarse.get(near);
    if (!copy) {
      // Cut at most one copy every few frames, so that riding into a town never stutters.
      const now = performance.now();
      if (now - lastCut < 60) return;
      lastCut = now;
      copy = thin(near, cell, neck);
      coarse.set(near, copy);
      // The buffers are shared, so the two copies leave together.
      let leaving = false;
      const leave = () => {
        if (leaving) return;
        leaving = true;
        near.dispose();
        copy.dispose();
        leaving = false;
      };
      near.addEventListener('dispose', leave);
      copy.addEventListener('dispose', leave);
    }
    mesh.geometry = copy;
  };
}
