// A continent as one block of bytes, to hand from the worker to the page and to keep between visits.
import { imul } from './numbers.js';

const MARK = 0x4c4e4431, // changes when the block is laid out differently
  TYPES = [Int8Array, Uint8Array, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array,
    Float64Array];
const sum = (bytes) => {
  const words = new Int32Array(bytes, 0, bytes.byteLength >> 2);
  let d = 0x811c9dc5 | 0;
  for (let i = 0; i < words.length; i++) d = imul(d ^ words[i], 16777619);
  return d;
};
export function packContinent(c) {
  const lists = [];
  let at = 0;
  // Lists of numbers go behind the text, each from an even eight.
  const text = JSON.stringify(c, (key, v) => {
    if (!ArrayBuffer.isView(v)) return v;
    const row = [TYPES.indexOf(v.constructor), at, v.length];
    lists.push([v, at]);
    at = (at + v.byteLength + 7) & ~7;
    return { list: row };
  });
  const words = new TextEncoder().encode(text),
    head = (16 + words.length + 7) & ~7,
    out = new ArrayBuffer(head + at),
    bytes = new Uint8Array(out);
  bytes.set(words, 16);
  for (const [v, from] of lists) bytes.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), head + from);
  new Int32Array(out, 0, 3).set([MARK, words.length, out.byteLength]);
  new Int32Array(out, 12, 1)[0] = sum(out);
  return out;
}
// The continent again, or null if the block comes from another version or has been damaged.
export function unpackContinent(block) {
  if (!(block instanceof ArrayBuffer) || block.byteLength < 24 || block.byteLength & 7) return null;
  const [mark, long, all, check] = new Int32Array(block, 0, 4);
  if (mark !== MARK || all !== block.byteLength) return null;
  const copy = block.slice(0);
  new Int32Array(copy, 12, 1)[0] = 0;
  if (sum(copy) !== check) return null;
  const head = (16 + long + 7) & ~7;
  return JSON.parse(new TextDecoder().decode(new Uint8Array(copy, 16, long)), (key, v) =>
    v && v.list && v.list.length === 3 ? new TYPES[v.list[0]](copy, head + v.list[1], v.list[2]) : v,
  );
}
// One number for all bytes of a continent. Every engine has to find the same.
export const digest = (c) => sum(packContinent(c)) >>> 0;
