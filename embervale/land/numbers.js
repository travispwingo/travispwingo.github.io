// The arithmetic of made land. A continent has to come out the same, to the last bit, in every browser, in
// the worker and in node. The language leaves the last digits of sine, power and logarithm to the engine, so
// nothing in this folder uses more than + - * /, the square root, floor, whole numbers and comparisons.
export const { imul, floor, sqrt, abs, min, max } = Math;
export const clamp = (v, low, high) => (v < low ? low : v > high ? high : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// Every draw is this function of a place, a place and a salt. There is no running stream, so nothing depends
// on the order in which places are visited.
export function hash(x, y, s) {
  let h = imul((s | 0) ^ 0x9e3779b9, 0x85ebca6b);
  h = imul(h ^ (h >>> 13) ^ (x | 0), 0xcc9e2d51);
  h = (h << 15) | (h >>> 17);
  h = imul(h ^ (y | 0), 0x1b873593);
  h ^= h >>> 16;
  h = imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
// From 0 up to, but never quite, 1.
export const chance = (x, y, s) => hash(x, y, s) / 4294967296;
// The salt of one question in one world. Worlds with neighbouring numbers have nothing in common.
export const saltOf = (root, salt) => hash(root, salt, 0x5eed);

// Sixteen directions, written out.
const A = 0.7071067811865476,
  B = 0.9238795325112867,
  C = 0.3826834323650898;
export const dirs = [
  1, 0, B, C, A, A, C, B, 0, 1, -C, B, -A, A, -B, C, -1, 0, -B, -C, -A, -A, -C, -B, 0, -1, C, -B, A, -A, B,
  -C,
];

// Which ways the four corners of a square of noise lean, four bits each. Neighbouring places ask for the same
// square, so the last few thousand are kept.
const KEPT = 8192,
  leans = new Uint16Array(KEPT),
  whose = new Int32Array(KEPT * 3).fill(0x7fffffff);
function leansAt(X, Y, s) {
  const slot = (imul(X, 73856093) ^ imul(Y, 19349663) ^ imul(s, 83492791)) & (KEPT - 1),
    w = slot * 3;
  if (whose[w] === X && whose[w + 1] === Y && whose[w + 2] === s) return leans[slot];
  whose[w] = X;
  whose[w + 1] = Y;
  whose[w + 2] = s;
  return (leans[slot] = (hash(X, Y, s) >>> 28) | ((hash(X + 1, Y, s) >>> 28) << 4)
    | ((hash(X, Y + 1, s) >>> 28) << 8) | ((hash(X + 1, Y + 1, s) >>> 28) << 12));
}
// Smooth noise about zero, seldom beyond 1 either way.
export function noise(x, y, s) {
  const X = floor(x),
    Y = floor(y),
    a = x - X,
    b = y - Y,
    u = a * a * a * (a * (a * 6 - 15) + 10),
    v = b * b * b * (b * (b * 6 - 15) + 10),
    lean = leansAt(X | 0, Y | 0, s | 0),
    d0 = (lean & 15) * 2,
    d1 = ((lean >> 4) & 15) * 2,
    d2 = ((lean >> 8) & 15) * 2,
    d3 = (lean >> 12) * 2,
    p = dirs[d0] * a + dirs[d0 + 1] * b,
    q = dirs[d1] * (a - 1) + dirs[d1 + 1] * b,
    r = dirs[d2] * a + dirs[d2 + 1] * (b - 1),
    t = dirs[d3] * (a - 1) + dirs[d3 + 1] * (b - 1);
  return (p + u * (q - p) + v * (r - p) + u * v * (p - q - r + t)) * 1.5;
}
// The same in n layers, each half as strong and about twice as fine as the one before.
export function layers(x, y, s, n) {
  let size = 1,
    sum = 0,
    all = 0;
  for (let i = 0; i < n; i++) {
    sum += size * noise(x, y, s + i * 17);
    all += size;
    size *= 0.5;
    x *= 2.03;
    y *= 2.03;
  }
  return sum / all;
}
// Long crests with sharp edges between round valleys, 0 to 1.
export function crests(x, y, s, n) {
  let size = 1,
    sum = 0,
    all = 0,
    keep = 1;
  for (let i = 0; i < n; i++) {
    const v = 1 - min(1, abs(noise(x, y, s + i * 17)) * 1.7),
      w = v * v * keep;
    sum += size * w;
    all += size;
    keep = clamp(w * 1.6, 0, 1);
    size *= 0.5;
    x *= 2.07;
    y *= 2.07;
  }
  return sum / all;
}
// The cosine of t whole turns, wrong by less than a two-millionth.
export function cosTurn(t) {
  t -= floor(t);
  if (t > 0.5) t = 1 - t;
  const far = t > 0.25;
  if (far) t = 0.5 - t;
  const z = t * t * 39.47841760435743,
    c = 1 + z * (-1 / 2 + z * (1 / 24 + z * (-1 / 720 + z * (1 / 40320 - z / 3628800))));
  return far ? -c : c;
}

// A queue that always hands out its least entry. Equal keys go by the number of the cell, so the order never
// depends on the engine.
export class Heap {
  constructor(n) {
    this.key = new Float64Array(n);
    this.cell = new Int32Array(n);
    this.n = 0;
  }
  push(key, cell) {
    const { key: K, cell: L } = this;
    let i = this.n++;
    while (i) {
      const up = (i - 1) >> 1,
        k = K[up];
      if (k < key || (k === key && L[up] < cell)) break;
      K[i] = k;
      L[i] = L[up];
      i = up;
    }
    K[i] = key;
    L[i] = cell;
  }
  pop() {
    const { key: K, cell: L } = this,
      first = L[0],
      n = --this.n,
      key = K[n],
      cell = L[n];
    let i = 0;
    for (;;) {
      let k = 2 * i + 1;
      if (k >= n) break;
      if (k + 1 < n && (K[k + 1] < K[k] || (K[k + 1] === K[k] && L[k + 1] < L[k]))) k++;
      if (key < K[k] || (key === K[k] && cell < L[k])) break;
      K[i] = K[k];
      L[i] = L[k];
      i = k;
    }
    K[i] = key;
    L[i] = cell;
    return first;
  }
}

// The eight neighbours of a cell in a square of n by n: how far apart in the list, and how many cells away.
export const around = (n) => [-n - 1, -n, -n + 1, -1, 1, n - 1, n, n + 1];
const D = 1.4142135623730951;
export const paces = [D, 1, D, 1, 1, D, 1, D];

// A list of short pieces sorted into 60 m squares, so that a place only has to look at the pieces around it.
// `reach(i)` answers how far the influence of a piece goes, and `box(i)` its corners: left, top, right,
// bottom.
export const SQUARE = 60,
  WIDE = 205;
export function sorted(count, box) {
  const many = new Uint32Array(WIDE * WIDE + 1),
    span = new Uint8Array(count * 4);
  for (let i = 0; i < count; i++) {
    const [l, t, r, b] = box(i);
    for (let k = 0; k < 4; k++) span[i * 4 + k] = clamp(floor([l, t, r, b][k] / SQUARE), 0, WIDE - 1);
    for (let z = span[i * 4 + 1]; z <= span[i * 4 + 3]; z++)
      for (let x = span[i * 4]; x <= span[i * 4 + 2]; x++) many[z * WIDE + x + 1]++;
  }
  for (let k = 1; k < many.length; k++) many[k] += many[k - 1];
  const list = new Uint16Array(many[WIDE * WIDE]),
    next = many.slice();
  for (let i = 0; i < count; i++)
    for (let z = span[i * 4 + 1]; z <= span[i * 4 + 3]; z++)
      for (let x = span[i * 4]; x <= span[i * 4 + 2]; x++) list[next[z * WIDE + x]++] = i;
  return { first: many, list };
}
