import { cell } from './wardrobe.js';
import { add, cord, cross, curve, look, plaque, unit, within } from './tailor.js';
import { cast, facets, fringe, loft, slate } from './plating.js';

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
export const gem = (w, h, d, region) =>
  plaque(
    [
      [0, h],
      [w, 0],
      [0, -h],
      [-w, 0],
    ],
    d,
    { bevel: 0.45, region },
  );
// A horn through a pointed collar, from its root along a curve. Name rich cells of your own for `region`,
// root at the top, and for the `socket`.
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
// A thick hide with the hair left on: a solid rolled band, with rows of broad locks combed down and outward
// over it. The first row of `rows` tucks in beside the neck. `hide` is the cell of the band and `hair` that
// of the locks, four of them side by side with their tips at the bottom.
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

// Shaggy fur, lock by lock. Each one grows out of the hide, swells and ends in a long tip with a shorter one
// beside it. `at(v, u)` places the hide, v running the way the hair lies and u from its left to its right as
// seen from outside. `rows` lists [where they grow, how many, how long, [from, to] across]. `region` shows
// `kinds` locks side by side with their tips at the bottom.
export function shag(
  at,
  rows,
  {
    region, kinds = 4, long, rise = 0.14, sway = 0.4, fall = () => 0.3, tone = () => 1, seed = 0,
    step = 0.05,
  },
) {
  const list = [],
    inside = (u) => min(1, max(0, u)),
    wave = (i) => sin(i * 7.3 + seed * 3.1);
  rows.forEach(([v0, n, size = 1, [from, to] = [0, 1]], j) => {
    for (let i = 0; i < n; i++) {
      const [w, x, y, z] = [3, 7, 5, 11].map((k) => wave(i * k + j * 17 + k)),
        gap = (to - from) / n,
        u = from + (i + 0.5 + 0.25 * x) * gap,
        half = gap * (0.78 + 0.22 * w),
        v = v0 + 0.045 * z;
      const [root, left, right] = [at(v, u), at(v, inside(u - half)), at(v, inside(u + half))],
        down = unit(add(root, at(v - step, u), -1)),
        across = unit(add(right, left, -1)),
        out = unit(cross(down, across)),
        broad = Math.hypot(...add(right, left, -1)) / 2,
        length = long * size * (0.9 + 0.35 * y),
        way = unit(add(add(add(down, across, sway * w), out, rise), [0, -1, 0], fall(v)));
      // Down the lock, to its right and off the hide, in shares of its length and of half its breadth.
      const side = z < 0 ? -1 : 1,
        spot = (d, r, o = 0) =>
          add(add(add(root, way, length * d), across, broad * r * side), out, length * o);
      const which = Math.floor(abs(41 * x + 7 * i)) % kinds,
        place = (d, r) => [region.x + (region.w * (which + 0.5 + 0.47 * r)) / kinds, region.y + region.h * d],
        light = tone(v),
        lean = (k, d) => unit(add(add(out, across, 0.28 * k * side), way, 0.2 * d));
      const knots = {
        a: [side > 0 ? left : right, place(0, -1), lean(-1, 0), 0.9],
        b: [side > 0 ? right : left, place(0, 1), lean(1, 0), 0.9],
        ridge: [spot(0.42, 0, 0.1), place(0.42, 0), lean(0, 0), 1.02],
        l: [spot(0.4, -0.9), place(0.4, -1), lean(-1, 0.3), 0.96],
        r: [spot(0.36, 0.96), place(0.36, 1), lean(1, 0.3), 0.96],
        tip: [spot(1, 0.35 * w), place(1, 0), lean(0, 1), 1.03],
        notch: [spot(0.6, 0.42), place(0.6, 0.5), lean(0.5, 0.6), 0.98],
        end: [spot(0.86, 0.76), place(0.86, 0.72), lean(0.8, 1), 1.02],
      };
      const faces = [
        ...['a l ridge', 'a ridge b', 'b ridge r', 'l tip ridge'],
        ...['ridge tip notch', 'ridge notch r', 'notch end r'],
      ];
      for (const names of faces) {
        const corners = names.split(' ').map((name) => knots[name]);
        if (side < 0) corners.reverse();
        list.push({
          p: corners.map(([p]) => p),
          t: corners.map(([, t]) => t),
          n: corners.map(([, , m]) => m),
          s: corners.map(([, , , k]) => k * light),
        });
      }
    }
  });
  return facets(list);
}

// Where a guard bends on its way from back to front: evenly around the arch, or with a knot at its peak.
export const arched = [0, 0.11, 0.24, 0.4, 0.6, 0.76, 0.89, 1];
export const ridged = [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1];
const across = [0, 0.14, 0.32, 0.5, 0.68, 0.86, 1];
// One hammered plate over the shoulder, `band` telling how broad its painted border is.
const beaten = (rows, s, { point = 0.18, lift = 0, region = 'scrap', thick = 0.014 } = {}) =>
  cast(
    saddle(
      scaled(rows, s),
      { outer: (u) => 1 - point + point * peak(u, 1), inner: (u) => lift * peak(u, 1) },
    ),
    {
      rows: [0, 0.3, 0.65, 1],
      cols: across,
      lip: 0.008 * s,
      band: [0.12, 0.08, 0.13, 0.08],
      thick: thick * s,
      region: cell(region),
    },
  );
const thorn = (points, r, s) =>
  horn(scaled(points, s), r * s, { sides: 6, region: cell('horn'), socket: cell('edging') });
const crystal = (root, tip, r) => quill(root, tip, r, unit([-0.3, 0.4, 1]), cell('ice'), 0.32);
// Fur over the joint, for `pelt`: from beside the neck down over the arm.
const shaggy = [
  [-0.12, 0.12, -0.13, -0.06, 0.16],
  [-0.02, 0.17, -0.05, -0.08, 0.2],
  [0.12, 0.11, 0.05, -0.13, 0.21],
  [0.21, -0.02, 0.12, -0.18, 0.18],
];
// What enemies carry on their shoulders. Each lists [geometry, what it is made of] for one side, by the names
// `hoard` in plunder.js gives their paints. `k` is 0 on the weapon side.
const designs = {
  // One plate from some soldier's armour, and a pad of hide and fur on the side that had none.
  stolen(kit, k, s) {
    if (k)
      return [
        ...pelt(
          shaggy,
          s * 0.86,
          { locks: 8, tiers: [0.45, 0.95], long: 0.09, hide: cell('shag'), hair: cell('fell') },
        ).map((g, i) => [
          g,
          'pelt',
        ]),
        [
          beaten(
            [[0.0, 0.17, -0.02, -0.06, 0.13], [0.1, 0.14, 0.05, -0.08, 0.14], [0.18, 0.05, 0.1, -0.1, 0.12]],
            s * 0.92,
            { region: 'tanned', thick: 0.016 },
          ),
          'hide',
        ],
      ];
    const low = beaten(
      [[0.1, 0.06, 0.04, -0.07, 0.13], [0.23, -0.04, 0.13, -0.15, 0.17], [0.28, -0.15, 0.17, -0.23, 0.15]],
      s,
    ),
      high = beaten(
        [
          [-0.09, 0.2, -0.12, -0.05, 0.17], [0.03, 0.21, -0.03, -0.08, 0.205],
          [0.16, 0.14, 0.08, -0.11, 0.21], [0.23, 0.03, 0.13, -0.15, 0.19],
        ],
        s,
      );
    const spikes = [0, 1, 2].map((i) =>
      thorn(
        [
          [0.0 + i * 0.08, 0.2 - i * 0.05, 0.01], [0.03 + i * 0.105, 0.28 - i * 0.045, 0.0],
          [0.05 + i * 0.14, 0.38 - i * 0.05, -0.01],
        ],
        0.034,
        s,
      ),
    );
    return [
      [low, 'iron'], [high, 'iron'],
      ...spikes.flatMap(({ horn, collar }) => [[horn, 'horn'], [collar, 'iron']]),
    ];
  },
  // Three tiers of black iron with spikes standing out of them, over fur or torn cloth.
  spiked(kit, k, s) {
    const great = kit.look === 'warlord' ? 1.12 : 1,
      size = s * great;
    const rows = [
      [[0.15, 0.0, 0.07, -0.1, 0.12], [0.27, -0.1, 0.15, -0.18, 0.155], [0.31, -0.21, 0.18, -0.27, 0.13]],
      [[0.04, 0.12, 0.0, -0.06, 0.14], [0.2, 0.06, 0.1, -0.12, 0.18], [0.27, -0.06, 0.16, -0.18, 0.175]],
      [
        [-0.12, 0.19, -0.14, -0.04, 0.17], [-0.03, 0.25, -0.06, -0.07, 0.205],
        [0.11, 0.2, 0.05, -0.1, 0.215], [0.19, 0.09, 0.11, -0.13, 0.2],
      ],
    ];
    const tiers = rows.map((tier) => beaten(tier, size));
    const spikes = [
      [[[-0.02, 0.23, 0.02], [0.02, 0.33, 0.0], [0.0, 0.45, -0.05]], 0.042],
      [[[0.11, 0.18, 0.03], [0.2, 0.25, 0.02], [0.26, 0.37, -0.02]], 0.042],
      [[[0.21, 0.05, 0.05], [0.31, 0.09, 0.05], [0.4, 0.18, 0.03]], 0.036],
      [[[0.1, 0.11, 0.17], [0.13, 0.13, 0.24], [0.16, 0.18, 0.3]], 0.028],
      [[[0.1, 0.11, -0.17], [0.13, 0.13, -0.24], [0.16, 0.18, -0.3]], 0.028],
    ].map(([points, r]) => thorn(points, r, size));
    // Cloth or fur hangs out below the last of them.
    const inside = saddle(scaled(rows[0], size * 0.93)),
      under = Array.from({ length: 9 }, (_, i) => inside(0.97, 0.06 + 0.88 * (i / 8)));
    const rag = fringe(under, () => [0.03 * size, -0.15 * size, 0], cell('fell'), {
      ups: (i) => unit([1, 0.2, (i / 8 - 0.5) * 2]),
    });
    return [
      ...tiers.map((g) => [g, 'iron']),
      ...spikes.flatMap(({ horn, collar }) => [[horn, 'horn'], [collar, 'iron']]),
      [rag, kit.garb.pelt ? 'pelt' : 'rag'],
    ];
  },
  // Fur under two plates the colour of old ice, with crystals growing through both.
  rime(kit, k, s) {
    const fur = pelt(
      shaggy,
      s * 1.08,
      { locks: 9, tiers: [0.3, 0.68, 1], long: 0.1, hide: cell('shag'), hair: cell('fell') },
    );
    const plate = beaten(
      [
        [-0.08, 0.2, -0.11, -0.03, 0.15], [0.04, 0.235, -0.01, -0.05, 0.18],
        [0.17, 0.165, 0.08, -0.08, 0.18], [0.24, 0.06, 0.13, -0.11, 0.16],
      ],
      s * 1.06,
    );
    const shards = [
      [[0.0, 0.18, 0.0], [-0.02, 0.45, -0.06], 0.04],
      [[0.08, 0.17, 0.02], [0.14, 0.41, -0.03], 0.045],
      [[0.15, 0.13, 0.0], [0.29, 0.31, -0.05], 0.04],
      [[0.2, 0.06, 0.03], [0.38, 0.17, 0.0], 0.034],
      [[0.05, 0.18, 0.08], [0.1, 0.32, 0.12], 0.028],
      [[0.12, 0.13, 0.1], [0.22, 0.23, 0.16], 0.026],
    ].map(([root, tip, r]) => crystal(root.map((n) => n * s), tip.map((n) => n * s), r * s));
    return [...fur.map((g) => [g, 'pelt']), [plate, 'iron'], ...shards.map((g) => [g, 'ice'])];
  },
  // A stiff mantle of cloth with thorns of metal along its spine and a dark stone in front.
  ritual(kit, k, s) {
    const petal = (rows, region) =>
      cast(saddle(scaled(rows, s), { outer: (u) => 0.72 + 0.28 * peak(u, 1) }), {
        rows: [0, 0.35, 0.7, 1],
        cols: across,
        thick: 0.02 * s,
        region: cell(region),
      });
    const low = petal(
      [
        [0.02, 0.12, -0.03, -0.1, 0.18], [0.2, 0.04, 0.11, -0.16, 0.205], [0.32, -0.08, 0.18, -0.24, 0.17],
        [0.34, -0.17, 0.2, -0.31, 0.13],
      ],
      'drape',
    ),
      high = petal(
        [
          [-0.13, 0.16, -0.14, -0.04, 0.16], [0.0, 0.215, -0.04, -0.08, 0.2], [0.16, 0.17, 0.08, -0.11, 0.2],
          [0.29, 0.13, 0.14, -0.14, 0.15],
        ],
        'drape',
      );
    const rays = [0, 1, 2, 3].map((i) =>
      quill(
        scaled([[-0.02 + i * 0.075, 0.2 - i * 0.016, -0.02]], s)[0],
        scaled([[0.0 + i * 0.115, 0.42 - i * 0.06, -0.09 - 0.02 * i]], s)[0],
        0.026 * s,
        unit([-0.3, 0.3, 1]),
        cell('scrap'),
        0.2,
      ),
    );
    const [x, y, z] = [0.07 * s, 0.09 * s, 0.2 * s];
    return [
      [low, 'second'],
      [high, 'cloth'],
      ...rays.map((g) => [g, 'gilt']),
      [
        gem(0.05 * s, 0.062 * s, 0.022, cell('scrap')).rotateX(-0.45).rotateY(0.25).translate(x, y, z),
        'gilt',
      ],
      [
        gem(
          0.03 * s,
          0.04 * s,
          0.028,
          cell('ice'),
        ).rotateX(-0.45).rotateY(0.25).translate(x, y + 0.006, z + 0.016),
        'gem',
      ],
    ];
  },
};
const worn = { bandit: 'stolen', cultist: 'ritual', frost: 'rime', raider: 'spiked', warlord: 'spiked' };
// The new moon, points up, as thick as it is wide in the middle.
export function crescent(r, thick, region) {
  const path = Array.from({ length: 9 }, (_, i) => {
    const a = PI * (1.5 + (i / 8 - 0.5) * 1.36);
    return [r * cos(a), r * sin(a), 0];
  });
  return cord(path, (t) => [thick * sin(PI * t) ** 0.9 + 0.001, thick * 0.45 * sin(PI * t) + 0.001], {
    sides: 4,
    up: [0, 0, 1],
    region,
  });
}

// How large each race's guards are, a man's and then a woman's, how far out they sit and how high they ride
// above the joint.
const spread = [1.24, 1.02, 1.28, 1.16, 1.98, 1.24, 1.6, 1.14];
const apart = [0.02, 0.01, 0.025, 0.01, 0.085, 0.03, 0.07, 0.015];
const rise = [-0.01, 0, 0, 0, -0.04, 0, 0.01, 0];
// Enemies carry less on theirs, or an orc's would hide him.
const loose = [1.2, 1.02, 1.12, 1.08, 1.42, 1.16, 1.28, 1.08];
const designOf = ({ house, look }) => designs[worn[look]] ?? house.guard;
// Every shape of one shoulder is made once and kept. Only the colours differ from one wearer to the next.
const made = new Map();
export function pauldron(kit, k) {
  const { race, woman } = kit.a,
    i = race * 2 + (woman ? 1 : 0),
    key = [i, kit.job, kit.look, kit.style, kit.hero, kit.grade[5], k].join();
  if (!made.has(key))
    made.set(
      key,
      designOf(kit)(
        kit,
        k,
        (kit.look ? loose : spread)[i] * (0.95 + 0.03 * kit.grade[5]),
      ).map(([g, role]) => [
        g.translate(apart[i], rise[i], 0),
        role,
      ]),
    );
  return made.get(key);
}
