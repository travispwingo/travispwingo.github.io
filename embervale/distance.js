import { Vector3 } from './lib/three.module.min.js';

// Far-off figures. A coarse copy keeps the same paint and joints but joins every vertex to a neighbour in a
// small grid, which drops about two thirds of the triangles. Its triangles stand behind the fine ones in the same
// list, so that each drawing only has to say which stretch it wants.
const copies = new WeakMap();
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
  const both = new index.constructor(index.length + kept.length);
  both.set(index);
  both.set(kept, index.length);
  geometry.setIndex(new geometry.index.constructor(both, 1));
  copies.set(geometry, { fine: index.length, coarse: kept.length });
}

const place = new Vector3(),
  eye = new Vector3();
let lastCut = 0;
// Draw a mesh fine or coarse, by how far it is from the camera. `reach` is where a two metre figure becomes coarse.
// Nobody looks closely at a shadow, so those change over much sooner.
export function recede(mesh, { reach = 18, cell = 0.1, neck = Infinity } = {}) {
  const { geometry } = mesh;
  let far = false,
    wanted = false;
  // Metres between the mesh and the camera, as if it were two metres tall.
  function span(camera) {
    const { elements } = mesh.matrixWorld;
    place.setFromMatrixPosition(mesh.matrixWorld);
    return (
      place.distanceTo(eye.setFromMatrixPosition(camera.matrixWorld)) /
      Math.hypot(elements[0], elements[1], elements[2])
    );
  }
  function choose(coarse) {
    const copy = copies.get(geometry);
    if (coarse && copy) geometry.setDrawRange(copy.fine, copy.coarse);
    else whole();
    if (coarse) wanted = !copy;
  }
  function whole() {
    geometry.setDrawRange(0, copies.get(geometry)?.fine ?? Infinity);
  }
  mesh.onBeforeRender = (renderer, scene, camera) => choose((far = span(camera) > reach * (far ? 0.92 : 1)));
  mesh.onBeforeShadow = (renderer, object, camera) => choose(span(camera) > reach * 0.55);
  mesh.onAfterShadow = mesh.onAfterRender = () => {
    whole();
    // Cut at most one copy every few frames, so that riding into a town never stutters.
    const now = performance.now();
    if (!wanted || copies.has(geometry) || now - lastCut < 60) return;
    lastCut = now;
    wanted = false;
    thin(geometry, cell, neck);
  };
}
