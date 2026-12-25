// A simpler form of a shape, for the distance: corners that lie close together become one, and the faces that
// lose their size by it are left out. Corners that look different ways stay apart, so edges stay sharp, and so
// do those that are painted with different things. `least` is how many square metres a face needs to
// stay, but for the lit panes, by which a house is known at night.
import * as T from '../lib/three.module.min.js';
import { handOver } from '../handover.js';
import { glow } from '../masonry.js';
import { bodyOf, plainer } from './plainer.js';
export { handOver };

export function lighter(geometry, step, least = 5e-5) {
  const { attributes, index } = geometry,
    count = attributes.position.count,
    p = attributes.position.array,
    n = attributes.normal.array,
    paint = attributes.paintUV?.array,
    // Whoever is found by a number made of all that must be alike is asked for each of the seven again. This
    // is work for a whole village in one frame, so it goes without words and without small lists.
    slots = new Int32Array(1 << (33 - Math.clz32(count))).fill(-1),
    traits = new Float64Array(count * 7),
    own = new Uint32Array(count),
    from = new Uint32Array(count),
    mark = new Float64Array(7);
  let kept = 0;
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) {
      mark[k] = Math.round(p[i * 3 + k] / step) + 0;
      mark[k + 3] = Math.round(n[i * 3 + k] * 0.8) + 0;
    }
    // Which thing it is part of (aside.js) nobody asks from afar.
    mark[6] = paint ? Math.round(paint[i * 3 + 2] * 16) / 16 : 0;
    let slot = 0;
    for (let k = 0; k < 7; k++) slot = Math.imul(slot ^ (mark[k] * 16), 0x01000193) ^ (slot >>> 13);
    for (;; slot++) {
      slot &= slots.length - 1;
      const one = slots[slot];
      if (one < 0) {
        slots[slot] = kept;
        from[kept] = i;
        traits.set(mark, kept * 7);
        own[i] = kept++;
        break;
      }
      let k = 0;
      while (k < 7 && traits[one * 7 + k] === mark[k]) k++;
      if (k === 7) {
        own[i] = one;
        break;
      }
    }
  }
  const list = index?.array,
    total = list ? list.length : count,
    faces = new Uint32Array(total);
  let end = 0;
  for (let i = 0; i < total; i += 3) {
    const q = own[list ? list[i] : i],
      r = own[list ? list[i + 1] : i + 1],
      s = own[list ? list[i + 2] : i + 2];
    if (q === r || r === s || s === q) continue;
    const a = from[q] * 3,
      b = from[r] * 3,
      c = from[s] * 3,
      x = p[b] - p[a],
      y = p[b + 1] - p[a + 1],
      z = p[b + 2] - p[a + 2],
      u = p[c] - p[a],
      v = p[c + 1] - p[a + 1],
      w = p[c + 2] - p[a + 2],
      // masonry.js adds fractions to the number of a paint.
      small = paint && Math.round(paint[a + 2]) === glow ? 5e-5 : least;
    if ((y * w - z * v) ** 2 + (z * u - x * w) ** 2 + (x * v - y * u) ** 2 <= 4 * small * small) continue;
    faces[end++] = q;
    faces[end++] = r;
    faces[end++] = s;
  }
  const out = new T.BufferGeometry();
  for (const [name, { array, itemSize, normalized }] of Object.entries(attributes)) {
    const short = new array.constructor(kept * itemSize);
    for (let to = 0; to < kept; to++)
      for (let k = 0; k < itemSize; k++) short[to * itemSize + k] = array[from[to] * itemSize + k];
    out.setAttribute(name, new T.BufferAttribute(short, itemSize, normalized));
  }
  const Short = kept > 65535 ? Uint32Array : Uint16Array;
  out.setIndex(new T.BufferAttribute(Short.from(faces.subarray(0, end)), 1));
  return out;
}
// A work of masonry.js is changed for a simpler body when it stands further off than AFAR metres, where a hand's
// breadth is a point. To be asked for before `slim`. `wear` puts on the one that suits the distance.
// `thrift` is for a phone: how close corners may lie in the near body, in what throws its shadow and from
// afar, and how large a face is there at least.
const KEEN = 0.03; // the same for slender parts near by: signs, hooks and lanterns are known by them
const AFAR = 110;
export function* bodies(mesh, thrift = null) {
  const { geometry: full } = mesh,
    plain = new T.BufferGeometry();
  // Its own light form still has every plank, only no trimmings.
  mesh.userData.simplify(new T.Vector3(1e6, 0, 0));
  for (const [name, a] of Object.entries(full.attributes)) plain.setAttribute(name, a);
  plain.setIndex(new T.BufferAttribute(full.index.array.slice(full.drawRange.start), 1));
  yield;
  const afar = slim(lighter(plain, thrift?.[2] ?? 0.35, thrift?.[3]));
  yield;
  const near = thrift ? yield* frugal(mesh, thrift) : full;
  mesh.userData.bodies = [slim(near), afar];
  return {
    wear: (away) => (mesh.geometry = away > AFAR ? afar : near),
    dispose() {
      near.dispose();
      afar.dispose();
    },
  };
}
// The near body without its trimmings, but with the painted roofs that stand for them, and a plainer one that throws its
// shadow, in one shape.
function* frugal(mesh, [near, cast]) {
  const { geometry: g } = mesh,
    { fine, slim: thin, last } = mesh.userData.parts,
    all = g.index.array,
    solid = all.length - last,
    upTo = (end) => ({ attributes: g.attributes, index: { array: all.subarray(0, end) } }),
    body = [...(yield* plainer(upTo(fine + thin), KEEN, fine)),
      ...(yield* plainer(upTo(solid), near, fine + thin)), ...all.subarray(solid)],
    shade = yield* plainer(upTo(solid), cast, fine + thin);
  mesh.geometry = bodyOf(g, body.concat(shade));
  split(mesh, body.length, shade.length);
  return mesh.geometry;
}
// The first `seen` corners of its shape are for the eye and the `cast` after them for its shadow. This stands by itself
// because a function keeps alive whatever was at hand where it was written: the whole great shape, on a phone.
function split(mesh, seen, cast) {
  const { geometry } = mesh,
    range = () => geometry.setDrawRange(0, seen);
  range();
  mesh.userData.simplify = () => {};
  mesh.onBeforeShadow = () => geometry.setDrawRange(seen, cast);
  mesh.onAfterShadow = range;
}
// For a phone as well: behind the faces of a work a second, plainer list that is drawn for its shadow alone.
export function* shaded(mesh, step) {
  const { geometry: g } = mesh,
    { fine, slim: thin, last } = mesh.userData.parts,
    all = g.index.array,
    solid = all.length - last,
    near = all.subarray(0, solid),
    cast = yield* plainer({ attributes: g.attributes, index: { array: near } }, step, fine + thin),
    list = new Uint32Array(solid + cast.length);
  list.set(near);
  list.set(cast, solid);
  g.setIndex(new T.BufferAttribute(list, 1));
  split(mesh, solid, cast.length);
}
// The pieces of a shape that hang together by their corners, each as its list of faces: one leaf, one branch.
// Whoever built the shape has laid them down one after the other.
function piecesOf({ index }) {
  const out = [];
  let top = -1;
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (Math.min(...corners) > top) out.push([]);
    top = Math.max(top, ...corners);
    out.at(-1).push(...corners);
  }
  return out;
}
// The same corners with fewer faces.
function only(geometry, pieces) {
  const out = new T.BufferGeometry();
  for (const [name, a] of Object.entries(geometry.attributes)) out.setAttribute(name, a);
  out.setIndex(pieces.flat());
  return out;
}
export const thinned = (geometry) => only(geometry, piecesOf(geometry).filter((_, k) => k % 2 === 0));
// The wood of a tree without what costs many small faces: its roots, which stand in the grass, and its finest
// limbs, which the leaves hide. The trunk, which has the most to show, always stays.
export function stout(geometry, { faces = 60, size = 0.02 } = {}) {
  const p = geometry.attributes.position,
    [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const areaOf = (piece) => {
    let all = 0;
    for (let i = 0; i < piece.length; i += 3) {
      a.fromBufferAttribute(p, piece[i]);
      b.fromBufferAttribute(p, piece[i + 1]).sub(a);
      c.fromBufferAttribute(p, piece[i + 2]).sub(a);
      all += b.cross(c).length() / 2;
    }
    return all;
  };
  const pieces = piecesOf(geometry),
    areas = pieces.map(areaOf),
    trunk = areas.indexOf(Math.max(...areas));
  return only(geometry, pieces.filter(({ length }, k) =>
    k === trunk || length < faces * 3 || areas[k] / (length / 3) > size));
}
// Where a corner stands needs every digit. How it is turned and dyed and how it sways does not, and takes a
// third of the room when it is written shorter. To be done last: whoever copies a shape reads the long form, and
// once it lies on the card nobody can read it at all. How large it is stays known.
export function slim(geometry) {
  shorten(geometry);
  geometry.computeBoundingSphere();
  return handOver(geometry);
}
function shorten(geometry) {
  const { normal, color, uv, flex, pivot } = geometry.attributes,
    { index } = geometry;
  if (index?.array instanceof Uint32Array && geometry.attributes.position.count < 65536)
    geometry.setIndex(new T.BufferAttribute(Uint16Array.from(index.array), 1));
  if (color?.array instanceof Float32Array)
    geometry.setAttribute('color', three(shorter(color, 4, Uint16Array)));
  if (normal?.array instanceof Float32Array)
    geometry.setAttribute('normal', new T.BufferAttribute(shorter(normal, 4, Int8Array, 127), 4, true));
  if (!flex || !(flex.array instanceof Float32Array)) return;
  // The sheet of leaves goes from 0 to 1. The grain of wood and stone repeats, and needs its long numbers.
  geometry.setAttribute('uv', new T.BufferAttribute(shorter(uv, 2, Uint16Array, 65535), 2, true));
  for (const [name, a] of Object.entries({ flex, pivot }))
    geometry.setAttribute(name, new T.Float16BufferAttribute(shorter(a, 4, Uint16Array), 4));
}
// Three short numbers and an empty fourth, for the card wants steps of four bytes. three.js must not see the
// fourth, or it would take it for how clear a colour is.
function three(list) {
  const row = Object.assign(new T.InterleavedBuffer(list, 4), { isFloat16BufferAttribute: true });
  return new T.InterleavedBufferAttribute(row, 3, 0);
}
function shorter({ array, count, itemSize }, wide, Kind, whole) {
  const out = new Kind(count * wide),
    write = (v) => (whole ? Math.round(Math.max(-1, Math.min(1, v)) * whole) : T.DataUtils.toHalfFloat(v));
  for (let i = 0; i < count; i++)
    for (let k = 0; k < itemSize; k++) out[i * wide + k] = write(array[i * itemSize + k]);
  return out;
}
