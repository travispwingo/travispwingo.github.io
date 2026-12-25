// Whatever stands between the lens and the hero steps aside as a whole: a stall with its awning, a tree with its
// crown. This file is what the painters need for it: the marks by which a shader knows the things apart, and the
// lines that let one go. Who has to go is decided in makeway.js, a few times a second.
import { Vector4 } from './lib/three.module.min.js';
import { compact } from './foliage.js';

// Each of these is one thing on its way out or already gone. A thing of a yard is told by a circle on the ground
// and the number it wears: x, z, radius, number + how far it is gone. A plant is told by its foot: x, z, -1, how
// far it is gone.
export const PLACES = 20;
export const gone = { value: Array.from({ length: PLACES }, () => new Vector4()) },
  pulse = { value: 0 }; // another grain for every picture
export const wearAside = (shader) => Object.assign(shader.uniforms, { gone, pulse });

// The list has no gaps, so nearly always the first look is the last.
const each = (test, then) => `for(int i=0;i<${PLACES};i++){ if(gone[i].z==0.) break; if(${test}) ${then} }`;
export const asideHead = `uniform vec4 gone[${PLACES}]; varying float faded;\n`;
const byFoot = `
    vec2 stem=instanceMatrix[3].xz;
    ${each('gone[i].z<0.&&distance(gone[i].xy,stem)<.1', 'faded=max(faded,gone[i].w);')}`;
// For everything a yard has built (masonry.js). Its things wear their numbers behind the point of the paint.
export const asideWood = `
  faded=0.;
  #ifdef USE_INSTANCING
    ${byFoot}
  #else
    float part_=fract(paintUV.z);
    if(part_>.15&&part_<.3){
      float number=floor(fract(part_*16.)*64.+.5);
      vec2 stand_=(modelMatrix*vec4(position,1.)).xz;
      ${each('gone[i].z>0.&&abs(floor(gone[i].w)-number)<.5&&distance(gone[i].xy,stand_)<gone[i].z',
        'faded=max(faded,fract(gone[i].w));')}
    }
  #endif
`;
// For leaves: those of a tree go with the tree, and the creepers of a thing with the thing.
export const asideLeaf = `
  faded=0.;
  #ifdef USE_INSTANCING
    ${byFoot}
  #else
    vec2 stand_=(modelMatrix*vec4(position,1.)).xz;
    ${each('gone[i].z>0.&&distance(gone[i].xy,stand_)<gone[i].z', 'faded=max(faded,fract(gone[i].w));')}
  #endif
`;
// What is gone is not painted at all.
export const asideSeen = 'varying float faded; uniform float pulse;\n';
export const letGo = 'if(faded>.98) discard;';
// A fifth of a second lies between there and gone. The four points of the smoothed edges (grade.js) let a part of
// the light through, and a grain that is another one in each picture fills the steps between them, so the eye sees
// a thing grow thin and no pattern. Telephones have no such points and make do with the grain. Goes where
// `diffuseColor` is known, on a material with alphaToCoverage.
export const thinning = `
  if(faded>0.){
    float dust=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*pulse,vec2(.06711056,.00583715))));
    ${compact ? 'if(faded>dust) discard;' : 'diffuseColor.a*=clamp(1.-faded+(dust-.5)*.25,0.,1.);'}
  }
`;

// ——— What a yard is made of ———
export const CELL = 0.5; // metres across one of the dice in which the room is counted that a thing takes
const REACH = [2.2, 2.6, 2.2], // the small parts of a house go in heaps of this size
  NUMBERS = 30; // so many numbers there are; a circle on the ground tells apart those that share one
// Which corners belong to which thing. `spans` are the corners drawn in one go by lightly(), [from, to, number],
// and what lies outside them (beams, signs and lanterns of a house) goes in heaps.
// Under a roof (`dry`) nothing wears a number: masonry.js keeps the mark for the snow there, and the circle does.
// Answers the things, each { number, trim, at, size, room } with `room` one bit for each die, and writes into
// `wear` which number each corner has.
export function thingsOf({ points, count, spans, dry }, lists, wear, things = []) {
  const owner = new Int32Array(count).fill(-1),
    heaps = new Map(),
    own = new Map(),
    begin = things.length;
  for (const [from, to, id] of spans) {
    if (!own.has(id)) own.set(id, things.push(fresh(1 + (id % NUMBERS), false)) - 1);
    owner.fill(own.get(id), from, to);
  }
  const heapOf = (v) => {
    const key = REACH.map((n, k) => Math.floor(points[v * 3 + k] / n)).join();
    if (!heaps.has(key)) heaps.set(key, things.push(fresh(1 + ((heaps.size * 7 + 11) % NUMBERS), true)) - 1);
    return heaps.get(key);
  };
  // A beam is a box of six sides, laid down one after the other, each with corners of its own.
  const low = [0, 0, 0],
    high = [0, 0, 0];
  const joins = (v) => low.every((n, k) => points[v * 3 + k] > n - 0.5 && points[v * 3 + k] < high[k] + 0.5);
  for (const list of lists) {
    let top = -1,
      heap = -1,
      sides = 0;
    for (let i = 0; i < list.length; i += 3) {
      const a = list[i],
        b = list[i + 1],
        c = list[i + 2];
      if (Math.min(a, b, c) > top && (++sides > 5 || !joins(a))) {
        heap = -1;
        sides = 0;
        for (let k = 0; k < 3; k++) low[k] = high[k] = points[a * 3 + k];
      }
      top = Math.max(top, a, b, c);
      if (owner[a] < 0) {
        if (heap < 0) heap = heapOf(a);
        owner[a] = owner[b] = owner[c] = heap;
      } else heap = owner[a];
      const t = things[owner[a]];
      for (const v of [a, b, c]) {
        owner[v] = owner[a];
        for (let k = 0; k < 3; k++) {
          const p = points[v * 3 + k];
          if (p < t.low[k]) t.low[k] = p;
          if (p > t.high[k]) t.high[k] = p;
          if (p < low[k]) low[k] = p;
          if (p > high[k]) high[k] = p;
        }
      }
    }
  }
  for (const [from, to] of dry) for (let v = from; v < to; v++) if (owner[v] >= 0) things[owner[v]].number = 0;
  for (const t of things.slice(begin)) measure(t);
  for (const list of lists) for (let i = 0; i < list.length; i += 3)
    fill(things[owner[list[i]]], points, list[i] * 3, list[i + 1] * 3, list[i + 2] * 3);
  for (let v = 0; v < count; v++) wear[v] = owner[v] < 0 ? 0 : things[owner[v]].number;
  return things;
}
const fresh = (number, trim) =>
  ({ number, trim, low: [1e9, 1e9, 1e9], high: [-1e9, -1e9, -1e9], room: null });
function measure(t) {
  if (t.low[0] > t.high[0]) t.low = t.high = [0, 0, 0];
  t.at = t.low.map((v) => v - 0.02);
  t.size = t.high.map((v, k) => Math.max(1, Math.ceil((v + 0.02 - t.at[k]) / CELL)));
  t.room = new Uint8Array(Math.ceil((t.size[0] * t.size[1] * t.size[2]) / 8));
}
// Marks the dice through which a face runs.
function fill(t, p, a, b, c) {
  const ux = p[b] - p[a],
    uy = p[b + 1] - p[a + 1],
    uz = p[b + 2] - p[a + 2],
    vx = p[c] - p[a],
    vy = p[c + 1] - p[a + 1],
    vz = p[c + 2] - p[a + 2],
    long = Math.max(Math.abs(ux), Math.abs(uy), Math.abs(uz), Math.abs(vx), Math.abs(vy), Math.abs(vz)),
    n = Math.min(60, Math.ceil(long / (CELL * 0.9)));
  for (let i = 0; i <= n; i++) for (let j = 0; i + j <= n; j++) {
    const u = n ? i / n : 0,
      v = n ? j / n : 0;
    put(t, p[a] + ux * u + vx * v, p[a + 1] + uy * u + vy * v, p[a + 2] + uz * u + vz * v);
  }
}
function put({ at, size, room }, x, y, z) {
  const n = dieOf(at, size, x, y, z);
  if (n >= 0) room[n >> 3] |= 1 << (n & 7);
}
function dieOf(at, size, x, y, z) {
  const i = Math.floor((x - at[0]) / CELL),
    j = Math.floor((y - at[1]) / CELL),
    k = Math.floor((z - at[2]) / CELL);
  return i < 0 || j < 0 || k < 0 || i >= size[0] || j >= size[1] || k >= size[2] ? -1
    : (j * size[2] + k) * size[0] + i;
}
// Whether a thing fills this place, told in the metres of its yard.
export function fills({ at, size, room }, x, y, z) {
  const n = dieOf(at, size, x, y, z);
  return n >= 0 && (room[n >> 3] & (1 << (n & 7))) > 0;
}
// How near its room comes to a place, or `most`.
export function nearness({ at, size, room }, x, y, z, most) {
  let best = most * most;
  const range = (v, k) => [Math.max(0, Math.floor((v - most - at[k]) / CELL)),
      Math.min(size[k] - 1, Math.floor((v + most - at[k]) / CELL))],
    [i0, i1] = range(x, 0),
    [j0, j1] = range(y, 1),
    [k0, k1] = range(z, 2),
    off = (v, k, i) => Math.max(0, Math.abs(at[k] + (i + 0.5) * CELL - v) - CELL / 2);
  for (let j = j0; j <= j1; j++) {
    const dy = off(y, 1, j) ** 2;
    if (dy >= best) continue;
    for (let k = k0; k <= k1; k++) {
      const dz = dy + off(z, 2, k) ** 2;
      if (dz >= best) continue;
      for (let i = i0; i <= i1; i++) {
        const n = (j * size[2] + k) * size[0] + i;
        if (room[n >> 3] & (1 << (n & 7))) best = Math.min(best, dz + off(x, 0, i) ** 2);
      }
    }
  }
  return Math.sqrt(best);
}

// ——— The outline of a plant ———
const SLICES = 10;
// How wide it is at each height, for one that stands at size 1: nine in ten of its corners lie within. Kept with
// the shape, because its corners are let go once they lie on the card.
export function outlineOf(geometry) {
  const { attributes: { position: { array, itemSize, count } }, userData } = geometry;
  if (userData.outline || !array.length) return userData.outline ?? null;
  const far = Array.from({ length: SLICES }, () => []);
  let low = Infinity,
    high = -Infinity;
  for (let i = 0; i < count; i++) {
    const y = array[i * itemSize + 1];
    low = Math.min(low, y);
    high = Math.max(high, y);
  }
  const step = Math.max(0.01, (high - low) / SLICES);
  // Every third corner is enough to know the shape by.
  for (let i = 0; i < count; i += count > 900 ? 3 : 1) {
    const [x, y, z] = [array[i * itemSize], array[i * itemSize + 1], array[i * itemSize + 2]];
    far[Math.min(SLICES - 1, Math.floor((y - low) / step))].push(Math.hypot(x, z));
  }
  const wide = far.map((list) => list.sort((a, b) => a - b)[Math.floor(list.length * 0.9)] ?? 0);
  return (userData.outline = { low, step, wide });
}
