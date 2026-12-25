// The grid of a continent: 384 by 384 cells of 32 m, numbered row by row from the north-west.
import { ORIGIN } from './stamp.js';
import { floor, clamp } from './numbers.js';

export const N = 384,
  ALL = N * N,
  CELL = 32,
  SIZE = N * CELL;

// The middle of a cell, in metres of the world. `n` is the number of cells in a row, for coarser grids of the
// same land.
export const middle = (i, n = N) => [
  ((i % n) + 0.5) * (SIZE / n) + ORIGIN[0],
  (floor(i / n) + 0.5) * (SIZE / n) + ORIGIN[1],
];
export const cellAt = (x, z) =>
  clamp(floor((z - ORIGIN[1]) / CELL), 0, N - 1) * N + clamp(floor((x - ORIGIN[0]) / CELL), 0, N - 1);
