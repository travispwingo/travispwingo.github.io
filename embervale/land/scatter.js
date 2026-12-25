// Places for things to stand, the same in whatever order cells are visited. Every candidate has its place and
// its rank from a hash of its own square. One wins if no higher one lives within r, and a second round fills
// the gaps.
import { floor, hash } from './numbers.js';

// Points at least r apart inside [left, top, right, bottom]. `fits(x, z, dice)` answers whether a candidate
// may live at all; it may only look at the place itself, never at what else has been planted.
export function scatter([left, top, right, bottom], r, salt, fits) {
  const step = r / 1.42,
    reach = 3 * r,
    i0 = floor((left - reach) / step),
    j0 = floor((top - reach) / step),
    wide = floor((right + reach) / step) - i0 + 1,
    deep = floor((bottom + reach) / step) - j0 + 1,
    px = new Float64Array(wide * deep),
    pz = new Float64Array(wide * deep),
    rank = new Uint32Array(wide * deep),
    // 0 waits, 1 stands, 2 has lost, 3 never lived.
    state = new Uint8Array(wide * deep);
  for (let j = 0, q = 0; j < deep; j++)
    for (let i = 0; i < wide; i++, q++) {
      const h = hash(i0 + i, j0 + j, salt),
        g = hash(i0 + i, j0 + j, salt + 1);
      px[q] = (i0 + i + (h & 65535) / 65536) * step;
      pz[q] = (j0 + j + (h >>> 16) / 65536) * step;
      rank[q] = g;
      if (!fits(px[q], pz[q], (hash(i0 + i, j0 + j, salt + 2) >>> 8) / 16777216)) state[q] = 3;
    }
  // Does any neighbour within r answer? `won` asks for one that stands, otherwise for a higher one that
  // lives.
  const beaten = (q, won) => {
    const i = q % wide,
      j = (q / wide) | 0;
    for (let b = -2; b <= 2; b++) {
      if (j + b < 0 || j + b >= deep) continue;
      for (let a = -2; a <= 2; a++) {
        if (i + a < 0 || i + a >= wide || (!a && !b)) continue;
        const k = q + b * wide + a;
        if (state[k] > 1 || (won && !state[k])) continue;
        const x = px[q] - px[k],
          z = pz[q] - pz[k];
        if (x * x + z * z >= r * r) continue;
        if (won || state[k] === 1 || rank[k] > rank[q] || (rank[k] === rank[q] && k > q)) return true;
      }
    }
    return false;
  };
  for (let round = 0; round < 2; round++) {
    const won = [];
    for (let q = 0; q < state.length; q++) if (!state[q] && !beaten(q, false)) won.push(q);
    for (const q of won) state[q] = 1;
    for (let q = 0; q < state.length; q++) if (!state[q] && beaten(q, true)) state[q] = 2;
  }
  const out = [];
  for (let q = 0; q < state.length; q++)
    if (state[q] === 1 && px[q] >= left && px[q] < right && pz[q] >= top && pz[q] < bottom)
      out.push([px[q], pz[q], i0 + (q % wide), j0 + ((q / wide) | 0)]);
  return out;
}

// One candidate in every square of `size`, away from the rim, so two of them never stand closer than 0.36 of
// it. Each asks only its own square, which lets rare and wide things be found from far outside.
export function squares([left, top, right, bottom], size, salt, visit) {
  for (let j = floor(top / size); j * size < bottom; j++)
    for (let i = floor(left / size); i * size < right; i++) {
      const h = hash(i, j, salt),
        x = (i + 0.18 + (0.64 * (h & 65535)) / 65536) * size,
        z = (j + 0.18 + (0.64 * (h >>> 16)) / 65536) * size;
      if (x >= left && x < right && z >= top && z < bottom) visit(x, z, i, j);
    }
}
