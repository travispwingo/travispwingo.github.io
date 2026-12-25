// What a hero has seen of the wide land outside the heart: squares of 18 m in tiles of 540 m, the same
// squares as those of discovery.js. In the save it is one short text. Knows nothing of the page and nothing
// of the land.
import { HEART } from './world.js';

export const SIDE = 18,
  TILE = 30, // squares along one side of a tile
  TILES = 23, // tiles along one side of the continent; the heart lies in the twelfth
  WIDE = TILE * TILES,
  LEFT = HEART.left - 11 * SIDE * TILE,
  TOP = HEART.top - 11 * SIDE * TILE;
// How far one sees on foot in the open country, from the middle of a village, and over the land in front of a
// viewpoint.
// The text in the save never grows longer than this, wherever a hero wanders.
export const MOST = 5900;
export const SIGHT = { way: 126, village: 330, view: 300 };

// ——— Writing it down ———
// Tile by tile, row by row: a run of empty tiles, a run of tiles that are seen as a whole, or the squares of
// one tile. Those are not written as squares. A square is mostly like the ones beside and above it, so each
// only costs what it surprises: an arithmetic coder, with whole numbers alone, so that every machine reads
// the same.
const signs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',
  value = Object.fromEntries([...signs].map((s, n) => [s, n])),
  FORM = '1', // the first sign of the text; another way of writing gets another one
  EMPTY = '.',
  WHOLE = '!',
  PART = ',';
const TOPMOST = 2 ** 30,
  DIGIT = 2 ** 24;
// The chance of a seen square in 4096, by the six squares that are written before it: west, north-west,
// north, north-east, and the second ones to the west and north. Counted over the wanderings of 210 heroes.
const likely = [
  14, 4056, 87, 2048, 2048, 2048, 2048, 2048, 1380, 4082, 2048, 2048, 4031, 4082, 2048, 3990, 27, 2049, 14,
  1893, 2048, 3855, 2048, 4082, 1672, 3854, 1541, 3473, 4024, 4082, 2979, 4082, 14, 3755, 14, 3328, 87,
  2048, 25, 2048, 96, 3915, 523, 3623, 2168, 4082, 2111, 4082, 47, 1753, 14, 418, 2048, 2048, 14, 2719, 108,
  2570, 697, 1785, 1773, 3827, 794, 4082,
];
// `i` is the number of a square in the list of the whole continent, row by row, and `n` within its tile. All
// it asks for is written already, in the tiles before as well. Only the tile to the right is not, except in
// the first row. Beyond the first and the last column there is nothing: the list goes on in another row there,
// which is not read yet.
const around = (seen, i, n) => {
  const a = i % WIDE,
    ahead = n >= TILE && n % TILE === TILE - 1 ? i - WIDE : a < WIDE - 1 ? i - WIDE + 1 : -1;
  return (a > 0 ? seen[i - 1] + 2 * (seen[i - WIDE - 1] | 0) : 0) + 4 * (seen[i - WIDE] | 0)
    + 8 * (seen[ahead] | 0) + 16 * (a > 1 ? seen[i - 2] : 0) + 32 * (seen[i - 2 * WIDE] | 0);
};
function written(seen, cell) {
  let low = 0,
    high = TOPMOST - 1,
    text = '';
  for (let n = 0; n < TILE * TILE; n++) {
    const i = cell(n),
      mid = low + Math.floor(((high - low) * likely[around(seen, i, n)]) / 4096);
    if (seen[i]) high = mid;
    else low = mid + 1;
    while (Math.floor(low / DIGIT) === Math.floor(high / DIGIT)) {
      text += signs[Math.floor(low / DIGIT)];
      low = (low % DIGIT) * 64;
      high = (high % DIGIT) * 64 + 63;
    }
  }
  // As few signs as still tell the last squares. What is missing is read as zeros.
  for (let size = DIGIT; low > 0; size /= 64) {
    const up = Math.ceil(low / size) * size;
    if (up > high && size > 1) continue;
    for (let rest = up, s = DIGIT; s >= size; s /= 64) {
      text += signs[Math.floor(rest / s)];
      rest %= s;
    }
    break;
  }
  return text.replace(/A+$/, '');
}
function read(text, seen, cell) {
  let low = 0,
    high = TOPMOST - 1,
    at = 0,
    now = 0,
    many = 0;
  const next = () => value[text[at++]] ?? 0;
  for (let k = 0; k < 5; k++) now = now * 64 + next();
  for (let n = 0; n < TILE * TILE; n++) {
    const i = cell(n),
      mid = low + Math.floor(((high - low) * likely[around(seen, i, n)]) / 4096);
    if (now <= mid) {
      seen[i] = 1;
      many++;
      high = mid;
    } else low = mid + 1;
    while (Math.floor(low / DIGIT) === Math.floor(high / DIGIT)) {
      low = (low % DIGIT) * 64;
      high = (high % DIGIT) * 64 + 63;
      now = (now % DIGIT) * 64 + next();
    }
  }
  return many;
}

export const validField = (s) => typeof s === 'string' && s.length < 2e4 && /^(1[\w\-.!,]*)?$/.test(s);
// The squares of the wide land that a hero has seen, from the text of his save.
export function openField(text = '') {
  const seen = new Uint8Array(WIDE * WIDE),
    codes = new Array(TILES * TILES).fill(''),
    many = new Uint16Array(TILES * TILES),
    stale = new Set();
  let known = null,
    changes = 0;
  const first = (t) => Math.floor(t / TILES) * TILE * WIDE + (t % TILES) * TILE,
    cell = (t) => {
      const at = first(t);
      return (n) => at + Math.floor(n / TILE) * WIDE + (n % TILE);
    };
  if (validField(text) && text[0] === FORM) {
    let t = 0;
    for (const [, kind, rest] of text.slice(1).matchAll(/([.!,])([\w-]*)/g)) {
      if (t >= codes.length) break;
      if (kind === PART) {
        many[t] = read(rest, seen, cell(t));
        codes[t++] = PART + rest;
        continue;
      }
      for (let k = (value[rest[0]] ?? 0) + 1; k > 0 && t < codes.length; k--, t++) {
        if (kind === EMPTY) continue;
        const at = cell(t);
        for (let n = 0; n < TILE * TILE; n++) seen[at(n)] = 1;
        many[t] = TILE * TILE;
        codes[t] = WHOLE;
      }
    }
  }
  return {
    seen,
    get changes() {
      return changes;
    },
    has(x, z) {
      const a = Math.floor((x - LEFT) / SIDE),
        b = Math.floor((z - TOP) / SIDE);
      return a >= 0 && b >= 0 && a < WIDE && b < WIDE && seen[b * WIDE + a] === 1;
    },
    // The middle of every square that has been seen.
    each(fn) {
      for (let t = 0; t < codes.length; t++) {
        if (!many[t]) continue;
        const at = cell(t);
        for (let n = 0; n < TILE * TILE; n++) {
          const i = at(n);
          if (seen[i]) fn(LEFT + ((i % WIDE) + 0.5) * SIDE, TOP + (Math.floor(i / WIDE) + 0.5) * SIDE);
        }
      }
    },
    // Everything within r metres has been seen. Says whether any of it is new.
    uncover(x, z, r = SIGHT.way) {
      const [a0, a1] = [x - r, x + r].map((v) => Math.floor((v - LEFT) / SIDE)),
        [b0, b1] = [z - r, z + r].map((v) => Math.floor((v - TOP) / SIDE));
      let fresh = false;
      for (let b = Math.max(0, b0); b <= Math.min(WIDE - 1, b1); b++)
        for (let a = Math.max(0, a0); a <= Math.min(WIDE - 1, a1); a++) {
          const i = b * WIDE + a;
          if (seen[i] || Math.hypot(LEFT + (a + 0.5) * SIDE - x, TOP + (b + 0.5) * SIDE - z) > r) continue;
          seen[i] = 1;
          const t = Math.floor(b / TILE) * TILES + Math.floor(a / TILE);
          many[t]++;
          touched(t);
          fresh = true;
        }
      if (fresh) {
        known = null;
        changes++;
      }
      return fresh;
    },
    // Only somebody who has strayed through half of the continent without a plan would need more room than there
    // is. Of the tiles he has begun, the one that lacks least is then given to him as a whole, and the next.
    text() {
      if (known !== null) return known;
      known = compose();
      while (known.length > MOST) {
        let best = -1;
        for (let t = 0; t < codes.length; t++)
          if (many[t] < TILE * TILE && many[t] > (many[best] ?? 0)) best = t;
        const at = cell(best);
        for (let n = 0; n < TILE * TILE; n++) seen[at(n)] = 1;
        many[best] = TILE * TILE;
        touched(best);
        changes++;
        known = compose();
      }
      return known;
    },
  };
  // The tiles behind and below look over the edge into this one.
  function touched(t) {
    for (const k of [0, 1, TILES - 1, TILES, TILES + 1]) if (t + k < codes.length) stale.add(t + k);
  }
  function compose() {
    for (const t of stale)
      codes[t] = !many[t] ? '' : many[t] === TILE * TILE ? WHOLE : PART + written(seen, cell(t));
    stale.clear();
    let out = '';
    for (let t = 0; t < codes.length; ) {
      const code = codes[t];
      if (code[0] === PART) {
        out += code;
        t++;
        continue;
      }
      let long = 1;
      while (long < 64 && t + long < codes.length && codes[t + long] === code) long++;
      t += long;
      if (code || t < codes.length) out += (code || EMPTY) + signs[long - 1];
    }
    // Nothing seen yet is no text at all.
    return /[!,]/.test(out) ? FORM + out.replace(/(\.[\w-])+$/, '') : '';
  }
}
