// Rulers and templates: steps, tables and curves for whoever paints or cuts. Nothing here needs three.js, so
// the painters can take them along when they work beside the page (painters.js).
const { min, max } = Math;

export const clamp = (v, lo, hi) => max(lo, min(hi, v));
export const lerp = (a, b, t) => (1 - t) * a + t * b;
export const smoothstep = (v, lo, hi) => {
  if (v <= lo) return 0;
  if (v >= hi) return 1;
  v = (v - lo) / (hi - lo);
  return v * v * (3 - 2 * v);
};
export const mix = (a, b, t) => a.map((n, i) => lerp(n, b[i], t));
// `ease` rises from 0 at `lo` to 1 at `hi`, which must be the greater one. `fade` falls from 1 to 0.
export const ease = (lo, hi, v) => smoothstep(v, lo, hi);
export const fade = (lo, hi, v) => 1 - smoothstep(v, lo, hi);
// Read a table of [key, value, ...] rows at any key between them.
export function look(table, key) {
  let i = 0;
  while (i < table.length - 2 && key > table[i + 1][0]) i++;
  const [a, b] = [table[i], table[i + 1]];
  return mix(a, b, clamp((key - a[0]) / (b[0] - a[0]), 0, 1)).slice(1);
}
// Pull a smooth curve through a few points.
export function curve(points, steps = 4, closed = false) {
  const n = points.length,
    at = (i) => (closed ? points[(i + n) % n] : points[clamp(i, 0, n - 1)]);
  const out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++)
    for (let k = 0; k < steps; k++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)],
        t = k / steps;
      out.push(
        b.map(
          (_, m) =>
            0.5 *
            (2 * b[m] +
              (c[m] - a[m]) * t +
              (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t +
              (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3),
        ),
      );
    }
  if (!closed) out.push([...at(n - 1)]);
  return out;
}
// Dice that fall the same way for the same number.
export function random(seed) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
// Repeatable noise, so a creature has the same dents and tatters on every visit.
export const hash = (n) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};
