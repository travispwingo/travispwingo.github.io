// A square of ground is drawn in patches, four to a side. A patch that nobody sees is left out. One that lies
// so far away that it has wholly glided into the shape of the coarser square around it is drawn from every
// second corner: the very same shape for a quarter of the triangles. Plain numbers only, like tiles.js, so
// that node can prove that no crack opens between them.
import { rangeOf } from './tiles.js';

export const FULL = 0.999; // from this share on a corner counts as wholly glided, here and on the card
// Patches to a side of a square with n squares to a side. Half a patch still has to be whole squares, and the
// squares of a phone are too few for four.
export const sidesOf = (n) => (n % 8 ? 2 : 4);
// The card reckons with fewer digits than we do. This much further out, in metres, both are of one mind.
const SPARE = 0.5;

// What the drawing asks about the patches of a square, row by row from the north-west: the lowest and the
// highest point, how much of it lies under water, and how deep under a level sheet at least. `rise` holds
// height and level of the water of n + 1 by n + 1 corners.
export const FACTS = 4;
export function measure(rise, n) {
  const sides = sidesOf(n),
    out = new Float32Array(sides * sides * FACTS),
    side = n / sides,
    m = n + 1;
  for (let q = 0; q < sides * sides; q++) {
    const left = (q % sides) * side,
      top = Math.floor(q / sides) * side;
    let low = 1e9,
      high = -1e9,
      wet = 0,
      deep = 1e9,
      still = rise[(top * m + left) * 2 + 1];
    for (let j = top; j <= top + side; j++)
      for (let i = left; i <= left + side; i++) {
        const k = (j * m + i) * 2,
          h = rise[k],
          level = rise[k + 1];
        if (Math.abs(level - still) > 0.01) still = -1e9;
        if (level - h < deep) deep = level - h;
        if (h < low) low = h;
        if (h > high) high = h;
        if (level > h) {
          wet++;
          if (level > high) high = level;
        }
      }
    out.set([low, high, wet, still > -1e8 ? Math.max(0, deep) : 0], q * FACTS);
  }
  return out;
}
// Far down under level water nobody sees the shape of the bed, nor a crack in it, and the sheet above it is
// flat: every second corner is enough for both.
export const DEEP = 2.4;
// Whether patch q of the square t may be drawn from every second corner for an eye at (x, z). Not beside a
// finer neighbour, for that one steps onto every corner of ours.
export function plain(t, q, sides, x, z, top) {
  if (t.level === top) return false;
  const size = t.size / sides,
    i = q % sides,
    j = Math.floor(q / sides),
    left = t.x + i * size,
    north = t.z + j * size,
    [west, east, up, down] = t.ties;
  if ((i === 0 && west < 0) || (i === sides - 1 && east < 0) || (j === 0 && up < 0) ||
    (j === sides - 1 && down < 0)) return false;
  return t.fresh >= 1 || Math.max(left - x, x - left - size, north - z, z - north - size) >=
    rangeOf(t.level) + SPARE;
}
