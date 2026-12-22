import { cell } from './wardrobe.js';
import { add } from './tailor.js';
import { loft } from './plating.js';

// BOOTS
//
// A sole with a welt, a square toe cap and, on armour, bands of plate stepping down the instep.
// Everything is laid out along the foot: a share of its length from the ankle, then half widths and heights.
const { sin, cos, max, min } = Math;

// Stations from heel to toe: [along, half width, height, patch of paint]. Where one lies no further along than
// the last, a plate steps up over it.
const lasts = {
  plate: [
    [-0.315, 0, 0.4, 0],
    [-0.31, 0.64, 0.52, 0.02],
    [-0.27, 0.88, 1.16, 0.1],
    [-0.12, 0.92, 1.34, 0.24],
    [-0.02, 0.88, 1.2, 0.3],
    [-0.04, 1.08, 1.48, 0.31],
    [0.12, 0.96, 1.06, 0.43],
    [0.1, 1.15, 1.31, 0.44],
    [0.27, 1.02, 0.86, 0.58],
    [0.25, 1.22, 1.1, 0.59],
    [0.42, 1.1, 0.68, 0.72],
    [0.4, 1.31, 0.94, 0.73],
    [0.56, 1.26, 0.84, 0.86],
    [0.67, 1.1, 0.66, 0.95],
    [0.735, 0.78, 0.42, 0.99],
    [0.745, 0, 0.36, 1],
  ],
  leather: [
    [-0.315, 0, 0.4, 0],
    [-0.31, 0.62, 0.52, 0.02],
    [-0.27, 0.84, 0.95, 0.1],
    [-0.1, 0.9, 1.28, 0.26],
    [0.1, 0.94, 1.12, 0.42],
    [0.24, 1.02, 0.92, 0.55],
    [0.38, 1.1, 0.78, 0.7],
    [0.38, 1.17, 0.85, 0.71],
    [0.56, 1.16, 0.76, 0.86],
    [0.68, 0.98, 0.58, 0.95],
    [0.73, 0.68, 0.38, 0.99],
    [0.735, 0, 0.34, 1],
  ],
};
// Half a cross section, from the welt over the side to the top.
const section = [
  [0.94, 0],
  [1.02, 0.22],
  [0.98, 0.55],
  [0.66, 0.9],
  [0, 1],
];
// `skin` and `tread` name other cells to wear, painted the same way.
export function footwear(
  a,
  kind,
  { toe = 0.2, point = 0, bulk = 1, tall = 1, sole = 0.024, skin = 'foot-' + kind, tread = 'sole' } = {},
) {
  const [ax, ay, az] = a.joints.foot,
    [half, long] = a.girth.foot,
    last = lasts[kind],
    ahead = [sin(toe), 0, cos(toe)],
    side = [cos(toe), 0, -sin(toe)];
  // Pointed boots narrow and curl up toward the toe.
  const place = (s, x, y) => {
    const end = max(0, s - 0.3) * point;
    const at = add(
      add([ax, 0, az], ahead, s * long * (1 + 0.12 * point)),
      side,
      x * half * bulk * (1 - 0.9 * end),
    );
    return [at[0], y + 0.35 * end * end * long, at[2]];
  };
  const ring = [...section.map(([x, y]) => [-x, y]), ...section.slice(0, -1).reverse()],
    paint = cell(skin);
  const steps = last.map(([s], i) => s <= last[i - 1]?.[0] || s >= last[i + 1]?.[0]);
  const upper = loft(
    last.map(([s, w, h]) => ring.map(([x, y]) => place(s, x * w, sole + y * (h * 0.9 * ay * tall - sole)))),
    {
      closed: false,
      sharp: (r) => steps[r],
      t: (r, c) => [paint.x + paint.w * last[r][3], paint.y + paint.h * (c / (ring.length - 1))],
      s: (r) => (last[r][0] >= last[r + 1]?.[0] ? 0.4 : last[r][0] <= last[r - 1]?.[0] ? 1.14 : 1),
    },
  );
  // The outline of the sole, all the way around from the heel.
  const outline = [
    [-0.33, 0],
    [-0.325, 0.6],
    [-0.27, 0.95],
    [-0.05, 0.95],
    [0.36, 1.26],
    [0.58, 1.28],
    [0.71, 1.02],
    [0.765, 0.6],
    [0.775, 0],
  ];
  const round = [...outline.map(([s, w]) => [s, -w]), ...outline.slice(1, -1).reverse(), outline[0]],
    under = cell(tread);
  const rows = [
    [0.02, sole * 1.12, 0.3, 0.9],
    [1, sole * 1.12, 0.3, 1.1],
    [1.03, sole * 0.75, 0.42, 1.2],
    [1.0, 0.004, 0.68, 0.7],
    [0.05, 0.012, 1, 0.55],
  ];
  const slab = loft(
    rows.map(([k, y]) => round.map(([s, w]) => place(0.22 + (s - 0.22) * k, w * k, y))),
    {
      t: (r, c) => [under.x + under.w * (c / (round.length - 1)), under.y + under.h * min(1, rows[r][2])],
      s: (r) => rows[r][3],
    },
  );
  return { upper, sole: slab };
}
