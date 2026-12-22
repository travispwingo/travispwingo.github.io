import { cell } from './wardrobe.js';
import { add, blade, cord, cross, curve, look, plaque, unit, within } from './tailor.js';
import { facets, fringe, loft, slate } from './plating.js';

// SHOULDER GUARDS
//
// Each is built around the shoulder joint for the side where x is positive, on a scale where a human's
// reaches a third of a metre out. All of them share one plan, which is what gives a hero his outline: a tall
// plate beside the jaw, a broad one falling steeply away from it, a tier over the arm, something sharp at the
// corner and something ragged underneath.
const { sin, cos, PI, abs, max, min } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const fur = cell('fur'),
  lick = cell('tuft');

// A saddle over the shoulder. Rows run from beside the neck to the rim: [x, y] of its ridge, [x, y] of its
// feet in front and behind, and its reach forward. `inner` and `outer` give each edge a shape of its own.
export function saddle(rows, { arch = 0.8, inner = () => 0, outer = () => 1, lean = 0 } = {}) {
  const table = rows.map((row, i) => [i / (rows.length - 1), ...row]);
  return (s, u) => {
    const v = lerp(inner(u), outer(u), s),
      [rx, ry, fx, fy, d] = look(table, v),
      turn = (u - 0.5) * PI,
      k = cos(turn) ** arch;
    return [lerp(fx, rx, k), lerp(fy, ry, k), d * sin(turn) + lean * k];
  };
}
// Highest in the middle of an edge and level toward both ends.
export const peak = (u, sharp = 1.4) => max(0, 1 - abs(2 * u - 1)) ** sharp;
export const scaled = (rows, s) => rows.map((row) => row.map((n) => n * s));
export const gem = (w, h, d) =>
  plaque(
    [
      [0, h],
      [w, 0],
      [0, -h],
      [-w, 0],
    ],
    d,
    { bevel: 0.45 },
  );
// A horn through a pointed collar, from its root along a curve. Name rich cells of your own for `region`, root
// at the top, and for the `socket`.
export function horn(points, r, { sides = 6, collar = 1.55, region = cell('horn'), socket: metal } = {}) {
  const path = curve(points, 2),
    along = unit(add(path[1], path[0], -1)),
    across = unit([along[1], -along[0], 0]),
    ahead = unit([-along[2] * along[0], -along[2] * along[1], 1 - along[2] ** 2]);
  // A socket of forged metal holds the root, its mouth cut into points.
  const n = 8,
    round = (i, k, up) => {
      const turn = (-i / n) * 2 * PI;
      return add(add(add(path[0], across, cos(turn) * r * k), ahead, sin(turn) * r * k), along, r * up);
    };
  const socket = [
    (i) => round(i, i % 2 ? 1.12 : 1.04, i % 2 ? 0.35 : 1.0),
    (i) => round(i, collar * 0.98, 0.05),
    (i) => round(i, collar * 1.12, -0.7),
  ].map((row) => Array.from({ length: n + 1 }, (_, i) => row(i)));
  return {
    horn: cord(path, (t) => r * (1 - 0.97 * t ** 1.25) * (1 + 0.12 * sin(PI * t)), {
      sides,
      region,
      span: [0.1, 0.9],
      caps: false,
    }),
    collar: loft(socket, {
      t: (row, c) => (metal ? within(metal, c / n, row / 2) : [c / 5, row / 3]),
      s: (row) => [1.35, 0.9, 0.4][row],
    }),
  };
}
// A flat blade with a ridge down its middle, for quills of steel and rays of gold. It is widest at `waist`.
export function quill(root, tip, wide, up, region, waist = 0.58) {
  const along = unit(add(tip, root, -1)),
    side = unit([
      up[1] * along[2] - up[2] * along[1],
      up[2] * along[0] - up[0] * along[2],
      up[0] * along[1] - up[1] * along[0],
    ]);
  const long = (t) => root.map((n, i) => lerp(n, tip[i], t)),
    at = (t, x, h) => add(add(long(t), side, x * wide), up, h * wide);
  // Without a painted patch it is left to a metal that tiles.
  const uv = (x, y) => (region ? [region.x + region.w * x, region.y + region.h * y] : [x * 0.4, y * 0.8]);
  const list = [];
  for (const k of [-1, 1]) {
    const face = (p, t, s) => list.push(
      k > 0 ? { p, t, s } : { p: [...p].reverse(), t: [...t].reverse(), s: [...s].reverse() },
    );
    face(
      [at(0, 0, 0.45), at(0, k * 0.62, 0), at(waist, k, 0), at(waist + 0.04, 0, 0.4)],
      [uv(0.5, 0), uv(0.5 + k * 0.32, 0), uv(0.5 + k * 0.48, 0.58), uv(0.5, 0.6)],
      [0.5, 0.55, 1.15, 0.9],
    );
    face(
      [at(waist + 0.04, 0, 0.4), at(waist, k, 0), at(1, 0, 0)],
      [uv(0.5, 0.6), uv(0.5 + k * 0.48, 0.58), uv(0.5, 1)],
      [0.9, 1.15, 1.35],
    );
  }
  return facets(list);
}
// Ragged cloth or fur below a rim of `cols` lengths, longest under the middle.
export const rags = ({ line }, cols, count, long, { region = lick, ...options } = {}) => {
  const rim = line.slice(0, cols + 1),
    spot = (t) => {
      const i = min(cols - 1, Math.floor(t * cols));
      return add(rim[i], add(rim[i + 1], rim[i], -1), t * cols - i);
    };
  const fine = Array.from({ length: count + 1 }, (_, i) => spot(i / count));
  return fringe(
    fine.map((p) => [p[0] - 0.012, p[1] + 0.02, p[2] * 0.95]),
    (i) => {
      const k = i / count,
        [x] = fine[Math.floor(i)];
      return [long * (0.12 + 0.6 * x), -long * (0.75 + 0.35 * sin(PI * k)), long * 0.3 * (k * 2 - 1)];
    },
    region,
    options,
  );
};
// A thick hide with the hair left on: a solid rolled band, with rows of broad locks combed down and outward
// over it. The first row of `rows` tucks in beside the neck. `hide` is the cell of the band and `hair` that of
// the locks, four of them side by side with their tips at the bottom.
export function pelt(
  rows,
  s,
  { locks = 9, tiers = [0.5, 1], long = 0.1, arch = 0.7, hide = fur, hair = lick } = {},
) {
  const at = saddle(scaled(rows, s), { arch }),
    step = 0.08;
  const downAt = (v, u) => unit(add(at(min(1, v + step), u), at(max(0, v - step), u), -1));
  const outAt = (v, u) => {
    const w = min(0.96, max(0.04, u)),
      n = cross(add(at(v, w + 0.04), at(v, w - 0.04), -1), downAt(v, w));
    return unit(n[1] + 0.3 * n[0] < 0 ? n.map((x) => -x) : n);
  };
  const under = slate(at, {
    rows: [0, 0.16, 0.34, 0.6, 1],
    cols: [0, 0.1, 0.25, 0.42, 0.58, 0.75, 0.9, 1],
    wide: 0,
    region: hide,
    tone: (v) => 0.72 + 0.4 * v,
  }).face;
  const row = (n, place) => Array.from({ length: n + 1 }, (_, i) => place(i / n));
  const tufts = tiers.map((v, j) =>
    fringe(
      row(locks, (u) => add(at(v, u), outAt(v, u), 0.006 * s)),
      (i) => {
        const u = i / locks;
        return add(downAt(v, u), [0.1, -0.35, 0.12 * (2 * u - 1)]).map((n) => n * long * s);
      },
      hair,
      { seed: j, ups: (i) => outAt(v, (i + 0.5) / locks) },
    ),
  );
  // The ends before and behind hang in locks as well.
  for (const u of [0, 1]) {
    const k = 2 * u - 1;
    tufts.push(
      fringe(
        row(3, (v) => add(at(0.12 + 0.88 * v, u), [0, 0.03 * s, 0])),
        () => [0.012 * s, -0.95 * long * s, 0.1 * k * long * s],
        hair,
        { seed: 3 + u, ups: () => unit([0.1, 0.2, k]) },
      ),
    );
  }
  return [under, ...tufts];
}

// Where a guard bends on its way from back to front: evenly around the arch, or with a knot at its peak.
export const arched = [0, 0.11, 0.24, 0.4, 0.6, 0.76, 0.89, 1];
export const ridged = [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1];
// Each entry lists [geometry, what it is made of] for one shoulder. `k` is 0 on the weapon side. Plate for each
// people is in its own file, as `guard`.
const designs = {
  // Human hunters: hardened leather in three tiers, a collar of fur and a spray of feathers.
  ranger(kit, k, s) {
    const size = s * (k ? 0.92 : 1);
    const tiers = [
      [
        [
          [0.14, 0.06, 0.07, -0.1, 0.165],
          [0.25, -0.05, 0.15, -0.16, 0.175],
          [0.275, -0.15, 0.17, -0.22, 0.15],
        ],
        0.04,
      ],
      [
        [
          [0.02, 0.17, -0.02, -0.07, 0.185],
          [0.17, 0.105, 0.1, -0.1, 0.205],
          [0.255, 0.01, 0.16, -0.15, 0.185],
        ],
        0.045,
      ],
      [
        [
          [-0.09, 0.2, -0.12, -0.05, 0.175],
          [0.03, 0.19, -0.02, -0.07, 0.2],
          [0.115, 0.13, 0.06, -0.1, 0.205],
        ],
        0.045,
      ],
    ].map(([rows, wide]) =>
      slate(saddle(scaled(rows, size), { outer: (u) => 0.85 + 0.15 * peak(u, 1) }), {
        rows: [0, 0.5, 1],
        cols: ridged,
        wide: wide * size,
        high: 0.018,
        region: cell('hide'),
        tucked: true,
      }),
    );
    const list = tiers.flatMap((tier) => plated(tier));
    if (kit.look === 'bandit') {
      const spikes = [0, 1, 2].map((i) =>
        horn(
          scaled(
            [
              [0.0 + i * 0.09, 0.17 - i * 0.05, 0.02],
              [0.035 + i * 0.115, 0.24 - i * 0.045, 0.02],
              [0.05 + i * 0.145, 0.32 - i * 0.04, 0.02],
            ],
            size,
          ),
          0.034 * size,
          { sides: 5 },
        ),
      );
      return [...list, ...spikes.flatMap(({ horn, collar }) => [[horn, 'forge'], [collar, 'gild']])];
    }
    const feathers = [-1, 0, 1].map((i) =>
      quill(
        scaled([[0.02, 0.17, i * 0.05 - 0.04]], size)[0],
        scaled([[0.2 + 0.05 * i, 0.31 - 0.055 * i, i * 0.1 - 0.13]], size)[0],
        0.042 * size,
        unit([-0.45, 0.75, 0.5 + 0.2 * i]),
        cell('leaf'),
      ),
    );
    const ruff = pelt(
      [
        [-0.14, 0.1, -0.15, -0.04, 0.14],
        [-0.115, 0.17, -0.12, -0.05, 0.175],
        [-0.04, 0.2, -0.06, -0.07, 0.19],
      ],
      size,
      { locks: 7, tiers: [1], long: 0.08 },
    );
    return [
      ...list,
      ...feathers.map((g, i) => [g, i === 1 ? 'down' : 'dyed']),
      ...ruff.map((g) => [g, 'fur']),
    ];
  },
  // Mages: two stiff petals of cloth under a crescent moon.
  mage(kit, _, s) {
    const petal = (rows, region, options) =>
      slate(saddle(scaled(rows, s), options), {
        rows: [0, 0.5, 1],
        cols: [0, 0.2, 0.5, 0.8, 1],
        wide: 0.036 * s,
        high: 0.02,
        region: cell(region),
        lined: 0.014,
      });
    const low = petal(
      [
        [0.02, 0.1, -0.04, -0.12, 0.17],
        [0.2, 0.04, 0.11, -0.16, 0.2],
        [0.33, -0.06, 0.18, -0.22, 0.17],
        [0.38, -0.13, 0.2, -0.27, 0.14],
      ],
      'mantle',
      { outer: (u) => 0.72 + 0.28 * peak(u, 1) },
    );
    const high = petal(
      [
        [-0.13, 0.15, -0.14, -0.05, 0.16],
        [0.02, 0.205, -0.03, -0.09, 0.2],
        [0.18, 0.165, 0.09, -0.11, 0.2],
        [0.32, 0.14, 0.15, -0.14, 0.16],
      ],
      'mantle',
      { outer: (u) => 0.7 + 0.3 * peak(u, 1) },
    );
    // A new moon lies back behind the petals with its horns pointing up and out.
    const moon = crescent(0.125 * s, 0.05 * s)
      .rotateZ(-0.5)
      .rotateY(-0.35)
      .translate(0.07 * s, 0.235 * s, -0.05 * s);
    const crystals = [0, 1, 2].slice(0, kit.grade[5]).map((i) =>
      blade([
        [0.1 - i * 0.015, 0, 0],
        [0.05, 0.024, 0.024],
        [-0.03, 0.017, 0.017],
        [-0.05, 0, 0],
      ])
        .rotateZ(-0.2 - i * 0.35)
        .translate((0.04 + i * 0.1) * s, (0.27 - i * 0.035) * s, 0.03 * s),
    );
    return [
      ...plated(low, 'accent'),
      ...plated(high, 'dyed'),
      [moon, 'gild'],
      ...crystals.map((g) => [g, 'jewel']),
    ];
  },
  // Clerics: ivory plates with the sun rising behind them.
  cleric(kit, k, s) {
    const tier = slate(
      saddle(
        scaled(
          [
            [-0.09, 0.205, -0.12, -0.05, 0.17],
            [0.06, 0.19, 0.0, -0.09, 0.2],
            [0.2, 0.085, 0.11, -0.12, 0.195],
            [0.255, 0.0, 0.15, -0.16, 0.175],
          ],
          s,
        ),
        { outer: (u) => 0.82 + 0.18 * peak(u, 1) },
      ),
      {
        rows: [0, 0.3, 0.62, 1],
        cols: ridged,
        wide: 0.046 * s,
        high: 0.02,
        region: cell('aegis'),
        lined: 0.01,
      },
    );
    const low = slate(
      saddle(
        scaled(
          [
            [0.13, 0.06, 0.06, -0.12, 0.17],
            [0.27, -0.05, 0.15, -0.17, 0.18],
            [0.31, -0.16, 0.18, -0.25, 0.15],
          ],
          s,
        ),
        { outer: (u) => 0.76 + 0.24 * peak(u, 1) },
      ),
      {
        rows: [0, 0.5, 1],
        cols: ridged,
        wide: 0.036 * s,
        high: 0.017,
        region: cell('mantle'),
        lined: 0.01,
        tucked: true,
      },
    );
    // Long and short rays fan out from behind the plate.
    const n = 5 + 2 * (kit.grade[5] > 1);
    const rays = Array.from({ length: n }, (_, i) => {
      const a = lerp(-0.55, 1.35, i / (n - 1)),
        long = (i % 2 ? 0.15 : 0.235) * s,
        way = [sin(a), cos(a), -0.12];
      const root = [0.03 * s, 0.11 * s, -0.06 * s];
      return quill(
        add(root, way, 0.05 * s),
        add(root, way, long),
        (i % 2 ? 0.02 : 0.03) * s,
        [0, 0.1, 1],
        null,
        0.25,
      );
    });
    return [
      ...plated(low, 'accent'),
      ...rays.map((g) => [g, 'gild']),
      ...plated(tier, kit.look ? 'dyed' : 'ivory'),
      ...stone([0.05 * s, 0.1 * s, 0.19 * s], 0.034 * s),
    ];
  },
};
export const plated = ({ face, frame, inside }, role = 'metal') => [
  [face, role],
  [frame, 'brim'],
  // Whoever looks in from below sees a lining.
  ...(inside ? [[inside, 'lining']] : []),
];
// A cut stone in a gilded seat, facing forward and a little up.
export const stone = ([x, y, z], r) => [
  [gem(r * 1.35, r * 1.65, 0.022).rotateX(-0.45).rotateY(0.25).translate(x, y, z), 'gild'],
  [gem(r * 0.8, r, 0.026).rotateX(-0.45).rotateY(0.25).translate(x, y + 0.006, z + 0.016), 'jewel'],
];
// The new moon, points up, as thick as it is wide in the middle.
export function crescent(r, thick) {
  const path = Array.from({ length: 9 }, (_, i) => {
    const a = PI * (1.5 + (i / 8 - 0.5) * 1.36);
    return [r * cos(a), r * sin(a), 0];
  });
  return cord(path, (t) => [thick * sin(PI * t) ** 0.9 + 0.001, thick * 0.45 * sin(PI * t) + 0.001], {
    sides: 4,
    up: [0, 0, 1],
  });
}

// How large each race's guards are, a man's and then a woman's, how far out they sit and how high they ride
// above the joint.
const spread = [1.24, 1.02, 1.28, 1.16, 1.98, 1.24, 1.6, 1.14];
const apart = [0.02, 0.01, 0.025, 0.01, 0.085, 0.03, 0.07, 0.015];
const rise = [-0.01, 0, 0, 0, -0.04, 0, 0.01, 0];
function designOf({ house, race, job, look, style }) {
  if (look === 'bandit') return designs.ranger;
  if (style === 'robe') return designs[job === 3 ? 'cleric' : 'mage'];
  return style === 'leather' && race === 0 ? designs.ranger : house.guard;
}
// Every shape of one shoulder is made once and kept. Only the colours differ from one wearer to the next.
const made = new Map();
export function pauldron(kit, k) {
  const { race, woman } = kit.a,
    i = race * 2 + (woman ? 1 : 0),
    key = [i, kit.job, kit.look, kit.style, kit.hero, kit.grade[5], k].join();
  if (!made.has(key))
    made.set(
      key,
      designOf(kit)(kit, k, spread[i] * (0.95 + 0.03 * kit.grade[5])).map(([g, role]) => [
        g.translate(apart[i], rise[i], 0),
        role,
      ]),
    );
  return made.get(key);
}
