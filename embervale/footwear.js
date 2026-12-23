import { cell } from './wardrobe.js';
import { add, cord, look, mix } from './tailor.js';
import { loft } from './plating.js';

// BOOTS
//
// A sole with a welt, a square toe cap and, on armour, bands of plate stepping down the instep.
// Everything is laid out along the foot: a share of its length from the ankle, then half widths and heights.
const { sin, cos, max } = Math;

// Stations from heel to toe: [along, half width, height, patch of paint]. Where one lies no further along
// than the last, a plate steps up over it.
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
  // Soft shoes, low over the toes and rounded off, for people who walk rather than march.
  soft: [
    [-0.31, 0, 0.36, 0],
    [-0.305, 0.52, 0.5, 0.02],
    [-0.26, 0.76, 0.92, 0.1],
    [-0.1, 0.82, 1.24, 0.26],
    [0.08, 0.84, 1.06, 0.4],
    [0.24, 0.92, 0.82, 0.54],
    [0.4, 1.02, 0.66, 0.69],
    [0.52, 1.0, 0.56, 0.8],
    [0.63, 0.84, 0.44, 0.91],
    [0.7, 0.52, 0.31, 0.98],
    [0.715, 0, 0.27, 1],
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
// `skin` is the cell of the upper, drawn from heel to toe and from one side over the top to the other, and
// `tread` that of the edge of the sole.
export function footwear(
  a,
  kind,
  { toe = 0.2, point = 0, bulk = 1, tall = 1, sole = 0.024, tread, skin = tread, band } = {},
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
  // The outline of the sole, all the way around from the heel. Soft shoes have a heel of their own, with a
  // hollow before it.
  const soft = kind === 'soft';
  const outline = [
    [-0.33, 0],
    [-0.325, 0.6],
    [-0.27, 0.95],
    [-0.05, 0.95],
    ...(soft ? [[-0.03, 0.95], [0.16, 1.06]] : []),
    [0.36, 1.26],
    [0.58, 1.28],
    [0.71, 1.02],
    [0.765, 0.6],
    [0.775, 0],
  ].map(([s, w]) => (soft ? [s * 0.965, w * 0.86] : [s, w]));
  const round = [...outline.map(([s, w]) => [s, -w]), ...outline.slice(1, -1).reverse(), outline[0]],
    edge = cell(tread),
    under = cell('underfoot');
  // Rows down the edge: how wide, how high, how far down its paint and how light.
  const rows = [
    [0.02, sole * 1.12, 0.3, 0.9],
    [1, sole * 1.12, 0.3, 1.1],
    [1.03, sole * 0.75, 0.42, 1.2],
    [1.0, 0.004, 0.68, 0.7],
  ];
  const hollow = (s) => (soft && s > -0.04 && s < 0.2 ? 0.45 * sole : 0);
  const slab = loft(
    [
      ...rows.map(([k, y], r) =>
        round.map(([s, w]) => place(0.22 + (s - 0.22) * k, w * k, r === 3 ? y + hollow(s) : y)),
      ),
      // The underside lies flat, from its rim to the line down its middle.
      ...[1, 0].map((k) => round.map(([s, w]) => place(s, w * k, 0.004 + hollow(s)))),
    ],
    {
      sharp: (r) => r === rows.length,
      t: (r, c) =>
        r < rows.length
          ? [edge.x + edge.w * (c / (round.length - 1)), edge.y + edge.h * rows[r][2]]
          : [under.x + under.w * ((round[c][0] + 0.33) / 1.11), under.y + under.h * (r - rows.length)],
      s: (r) => rows[r]?.[3] ?? 1.2,
    },
  );
  if (!band) return { upper, sole: slab };
  // A strap over the instep, `band[0]` its cell and `band[1]` that of its buckle.
  const over = (s, k) => {
      const [w, h] = look(last, s);
      return ring.map(([x, y]) => place(s, x * w * k, sole + y * (h * 0.9 * ay * tall - sole) * k));
    },
    strip = cell(band[0]);
  const [top, foot] = [over(0.13, 1.1)[4], over(0.27, 1.1)[4]],
    lean = Math.atan2(foot[2] - top[2], top[1] - foot[1]),
    size = 0.34 * half;
  return {
    upper,
    sole: slab,
    strap: loft([[0.13, 1], [0.14, 1.07], [0.26, 1.08], [0.27, 1]].map(([s, k]) => over(s, k)), {
      closed: false,
      t: (r, c) => [strip.x + strip.w * (0.1 + 0.8 * (c / (ring.length - 1))), strip.y + (strip.h * r) / 3],
      s: (r) => [0.6, 1.1, 1, 0.6][r],
    }),
    buckle: cord(
      [[-1, 0.8], [1, 0.8], [1, -0.8], [-1, -0.8]].map(([x, y]) => [x * size, y * size, 0]),
      0.18 * size,
      { sides: 4, closed: true, region: cell(band[1]) },
    )
      .rotateX(-lean)
      .rotateY(toe)
      .translate(...mix(top, foot, 0.5)),
  };
}
