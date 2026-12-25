// A plainer body of a house, made in slices of a few milliseconds while somebody rides towards it: corners
// closer together than `step` become one, and faces with two corners in one spot go. What looks another way,
// wears another paint or begins its painted tile anew stays apart, so edges stay sharp and nothing is
// smeared. As lighter.js, but for shapes as large as a street.
import * as T from '../lib/three.module.min.js';
import { glow } from '../masonry.js';

const SLICE = 5000; // corners or faces in one go

// Answers the faces that are left as a list of corners of the shape itself, so that all its bodies can lie in
// one buffer. Faces before `from` are not looked at, nor the `wide` ones from `gap` on.
export function* plainer({ attributes, index }, step, from = 0, [gap, wide] = [0, 0]) {
  const { position: P, normal: N, paintUV: C } = attributes,
    p = P.array,
    n = N.array,
    c = C.array,
    faces = index.array,
    own = new Int32Array(P.count).fill(-1),
    size = 1 << Math.ceil(Math.log2(P.count + 2)),
    table = new Int32Array(size).fill(-1),
    next = [],
    keys = [],
    kept = [],
    out = [];
  const side = (v) => Math.round(v * 0.8) + 1;
  // The number of the corner that stands for corner v.
  function stand(v) {
    if (own[v] >= 0) return own[v];
    const x = Math.round(p[v * 3] / step),
      y = Math.round(p[v * 3 + 1] / step),
      z = Math.round(p[v * 3 + 2] / step),
      seam = (c[v * 3] > 0.5 ? 1 : 0) + (c[v * 3 + 1] > 0.5 ? 2 : 0),
      way = seam + 4 * side(n[v * 3]) + 12 * side(n[v * 3 + 1]) + 36 * side(n[v * 3 + 2])
        + 108 * Math.round(c[v * 3 + 2] * 16),
      slot = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(way,
        2654435)) &
        (size - 1);
    for (let k = table[slot]; k >= 0; k = next[k]) {
      const q = k * 4;
      if (keys[q] === x && keys[q + 1] === y && keys[q + 2] === z && keys[q + 3] === way) return (own[v] = k);
    }
    keys.push(x, y, z, way);
    next.push(table[slot]);
    table[slot] = kept.length;
    kept.push(v);
    return (own[v] = kept.length - 1);
  }
  const same = (a, b) => {
    const [i, j] = [a * 4, b * 4];
    return keys[i] === keys[j] && keys[i + 1] === keys[j + 1] && keys[i + 2] === keys[j + 2];
  };
  for (let i = from; i < faces.length; i += 3) {
    if (i === gap) i += wide;
    const a = stand(faces[i]),
      b = stand(faces[i + 1]),
      d = stand(faces[i + 2]);
    if (!same(a, b) && !same(b, d) && !same(d, a)) out.push(kept[a], kept[b], kept[d]);
    if ((i - from) % (SLICE * 3) === 0) yield;
  }
  return out;
}
// The faces between `from` and `to` that are larger than `size` square metres: of many slender timbers the
// long sides, by which a house is known from far away. With `panes` the lit ones stay as well, by which it is known at
// night; masonry.js adds fractions to the number of a paint.
export function* large({ attributes, index }, from, to, size, panes = false) {
  const p = attributes.position.array,
    paint = attributes.paintUV?.array,
    out = [];
  for (let i = from; i < to; i += 3) {
    const [a, b, c] = [index.array[i] * 3, index.array[i + 1] * 3, index.array[i + 2] * 3],
      [ux, uy, uz] = [p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]],
      [vx, vy, vz] = [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]];
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) > 2 * size
      || (panes && Math.round(paint[a + 2]) === glow))
      out.push(a / 3, b / 3, c / 3);
    if ((i - from) % (SLICE * 3) === 0) yield;
  }
  return out;
}
// These faces alone, with no corner that they do not need.
export function bodyOf({ attributes }, faces) {
  const own = new Int32Array(attributes.position.count).fill(-1),
    kept = [],
    list = faces.map((v) => (own[v] < 0 ? (own[v] = kept.push(v) - 1) : own[v])),
    body = new T.BufferGeometry();
  for (const [name, { array, itemSize }] of Object.entries(attributes)) {
    const to = new Float32Array(kept.length * itemSize);
    for (let i = 0; i < kept.length; i++)
      for (let k = 0; k < itemSize; k++) to[i * itemSize + k] = array[kept[i] * itemSize + k];
    body.setAttribute(name, new T.BufferAttribute(to, itemSize));
  }
  body.setIndex(new T.BufferAttribute(new Uint32Array(list), 1));
  return body;
}
