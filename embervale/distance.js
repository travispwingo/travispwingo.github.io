import { Vector3 } from './lib/three.module.min.js';

// Far-off figures. A coarse copy keeps the same paint and joints but joins every vertex to a neighbour in a
// small grid, which drops about two thirds of the triangles. Its triangles stand behind the fine ones in
// the same list, so that each drawing only has to say which stretch it wants.
const copies = new WeakMap(),
  asked = new Map(); // shapes that want a copy, and how coarse
// Metres from which a figure of two metres is coarse. On the small screen of a phone it is no taller
// there than at twice the distance on a large one.
export const COARSE = globalThis.innerWidth < 760 ? 9 : 18;
let lastCut = 0;
function thin(geometry, cell = 0.1, neck = Infinity) {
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
    const key = [at(0), at(1), at(2), head, Math.round(paintUV.getZ(i)), sheet(paintUV.getX),
      sheet(paintUV.getY)].join();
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
  // He may have been drawn already. Then the card has to let go of him first, or it would keep the old list
  // for good. If he is drawn again he brings everything along.
  geometry.dispose();
  geometry.setIndex(new geometry.index.constructor(both, 1));
  copies.set(geometry, { fine: index.length, coarse: kept.length });
}

// Which stretch of the triangles to draw, `{ start, count }`. A coarse copy is cut the first time somebody asks.
export function cutOf(geometry, coarse, cell, neck) {
  if (coarse && !copies.has(geometry)) thin(geometry, cell, neck);
  return stretchOf(geometry, coarse);
}
// The same in the middle of a picture. Whoever wants a coarse copy that is not there yet gets the fine one, and
// another answer soon.
export function stretchOf(geometry, coarse, cell, neck) {
  const copy = copies.get(geometry);
  if (copy) return { start: coarse ? copy.fine : 0, count: coarse ? copy.coarse : copy.fine };
  if (coarse) asked.set(geometry, [cell, neck]);
  return { start: 0, count: Infinity };
}
// Before a picture begins, and never in the middle of one, a shape may change. At most one copy is cut every
// few frames, so that riding into a town never stutters.
export function cutNext(now = performance.now()) {
  const [next] = asked;
  if (!next || now - lastCut < 60) return;
  lastCut = now;
  asked.delete(next[0]);
  cutOf(next[0], true, ...next[1]);
}

const place = new Vector3(),
  eye = new Vector3();
// Draw a mesh fine or coarse, by how far it is from the camera. `reach` is where a two metre figure becomes
// coarse. Nobody looks closely at a shadow, so those change over much sooner.
export function recede(mesh, { reach = COARSE, cell = 0.1, neck = Infinity } = {}) {
  const { geometry } = mesh;
  let far = false;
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
    const { start, count } = stretchOf(geometry, coarse, cell, neck);
    geometry.setDrawRange(start, count);
  }
  mesh.onBeforeRender = (renderer, scene, camera) => choose((far = span(camera) > reach * (far ? 0.92 : 1)));
  mesh.onBeforeShadow = (renderer, object, camera) => choose(span(camera) > reach * 0.2);
  mesh.onAfterShadow = mesh.onAfterRender = () => choose(false);
}
