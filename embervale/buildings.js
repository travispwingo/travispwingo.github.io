// Six towns, six building traditions. Every house faces +Z and fits the collision circle in realm.js.
import { surface } from './paint.js';
import { ink, plain, glow } from './masonry.js';
import {
  lantern,
  bracket,
  banner,
  pennant,
  casement,
  door,
  ivy,
  sign,
  barrel,
  crate,
  hay,
  skull,
  brazier,
  crystal,
  floater,
  sack,
} from './furniture.js';

const tau = Math.PI * 2;
const { oak, iron, brass, stone, snow } = ink;
export const palettes = [
  {
    roof: 0x326190,
    cloth: 0x2149a8,
    stone: 0x9b9590,
    plaster: 0xeac187,
    wood: 0x553527,
    light: 0xff9231,
    glass: 0xffa83e,
    stripes: [0x2c57b8, 0xf3e3bd],
  },
  {
    roof: 0xb4532a,
    cloth: 0xa8391f,
    stone: 0x9a8a78,
    plaster: 0xdfae6a,
    wood: 0x6b4327,
    light: 0xff9231,
    glass: 0xffa83e,
    stripes: [0xc9561f, 0xf6dfa8],
  },
  {
    roof: 0x8a7a45,
    cloth: 0x1f7d6c,
    stone: 0x6f8580,
    plaster: 0xb9b27c,
    wood: 0x4f4034,
    light: 0x4fffc9,
    glass: 0xc9e86a,
    stripes: [0x1f8a78, 0xe2d9a4],
  },
  {
    roof: 0x53262d,
    cloth: 0xb3231b,
    stone: 0x74636a,
    plaster: 0xa3654a,
    wood: 0x46302c,
    light: 0xff6a22,
    glass: 0xff7a26,
    stripes: [0xa3211c, 0x3b2a30],
  },
  {
    roof: 0x584787,
    cloth: 0x5d2fa6,
    stone: 0xa99bc0,
    plaster: 0xd8c3e2,
    wood: 0x4a3558,
    light: 0xd08cff,
    glass: 0xe59cff,
    stripes: [0x6a35b5, 0xf0d8ff],
  },
  {
    roof: 0x35638c,
    cloth: 0x1f5c94,
    stone: 0x8f9bab,
    plaster: 0xc9d4dc,
    wood: 0x5a4034,
    light: 0xffa24a,
    glass: 0xffb04e,
    stripes: [0x2b6fa8, 0xf1f7ff],
  },
];

// A steep swaybacked roof with flared eaves. The ridge runs along Z and rises at both gable ends.
function gable(y, o) {
  const {
    half,
    len,
    eave,
    ridge,
    color,
    trim = oak,
    sway = 0.3,
    kick = 0.42,
    prow = 0.07,
    cols = 13,
    rows = 8,
  } = o;
  const x = o.x || 0,
    z = o.z || 0;
  const climb = (v) => 0.6 * v + 0.4 * v ** 2.1;
  const slope =
    (s, out = 0) =>
    (u, v) => {
      const l = 2 * u - 1;
      return [
        x + s * half * (1 - v),
        eave + (ridge - eave) * climb(v) - sway * (1 - l * l) * (0.35 + 0.65 * v) + kick * l ** 4 + out,
        z + l * (len / 2) * (1 + prow * v),
      ];
    };
  for (const s of [-1, 1]) {
    y.shingles(slope(s), color, {
      cols,
      rows,
      thick: 0.15,
      flip: s > 0,
      tile: o.tile,
      moss: o.moss,
      mossy: o.mossy,
    });
    y.sheet(slope(s, -0.06), trim, surface.wood, {
      across: 3,
      rise: 2,
      sub: [3, 2],
      flip: s < 0,
      tone: () => 0.6,
    });
    // Barge boards curl into horns above each gable.
    for (const end of [0, 1]) {
      const path = [];
      for (let k = 0; k <= 7; k++) {
        const p = slope(s, 0.05)(end, k / 7);
        path.push([p[0], p[1], p[2] + (end ? 0.1 : -0.1), 0.115]);
      }
      const e = path[0];
      path.unshift([e[0] + s * 0.24, e[1] + 0.16, e[2], 0.05], [e[0] + s * 0.12, e[1] + 0.01, e[2], 0.1]);
      y.sweep(path, trim, { tile: surface.wood });
      const gilt = path.slice(2).map((p) => [p[0], p[1] - 0.03, p[2] + (end ? 0.11 : -0.11), 0.028]);
      if (!o.bare) y.sweep(gilt, brass, { tile: plain });
    }
    if (o.snow) snowcap(y, slope(s, 0.1), s > 0, o.snow, s);
  }
  const spine = [];
  for (let k = 0; k <= 8; k++) {
    const p = slope(1, 0.12)(k / 8, 1);
    spine.push([p[0], p[1], p[2], 0.15]);
  }
  y.sweep(spine, o.snow ? snow : color, { tile: o.snow ? plain : surface.roof });
  for (const end of [0, 1]) {
    const p = slope(1, 0.1)(end, 1),
      d = end ? 1 : -1;
    if (!o.bare)
      y.sweep(
        [
          [p[0], p[1] - 0.1, p[2] - d * 0.1, 0.13],
          [p[0], p[1] + 0.28, p[2] + d * 0.2, 0.1],
          [p[0], p[1] + 0.75, p[2] + d * 0.22, 0.05],
          [p[0], p[1] + 1, p[2] + d * 0.1, 0.012],
        ],
        brass,
        { sides: 6, tile: surface.gold },
      );
  }
  return { slope, at: (v) => [half * (1 - v), eave + (ridge - eave) * climb(v)] };
}
// A thick quilt of snow with a drooping lower lip.
function snowcap(y, fn, flip, depth, seed) {
  const low = (u) => 0.16 + 0.09 * Math.sin(u * 17 + seed) + 0.06 * Math.sin(u * 41);
  const top = (u, v) => {
    const p = fn(u, low(u) + (1 - low(u)) * v);
    const puff =
      depth * (0.55 + 0.45 * Math.sin(Math.min(1, v * 3) * 1.57)) * (0.9 + 0.12 * Math.sin(u * 23));
    return [p[0], p[1] + puff, p[2]];
  };
  y.sheet(top, snow, plain, { across: 2, sub: [9, 5], flip, tone: (u, v) => 0.8 + 0.25 * v });
  y.sheet((u, v) => (v > 0.5 ? top(u, 0) : fn(u, low(u))), 0xa9c9ee, plain, {
    sub: [18, 1],
    flip,
    tone: () => 0.85,
  });
}
function icicles(y, fn, count, long = 0.7) {
  for (let k = 0; k < count; k++) {
    const p = fn((k + 0.3 + y.rand() * 0.4) / count),
      l = long * (0.35 + y.rand() * 0.8);
    y.sweep(
      [
        [p[0], p[1], p[2], 0.075],
        [p[0], p[1] - l * 0.5, p[2], 0.04],
        [p[0], p[1] - l, p[2], 0.004],
      ],
      0xc4e6ff,
      { sides: 5, tile: plain },
    );
  }
}
// The triangle of wall beneath a gable, following the roof line. `d` picks the front (1) or back (-1).
function pediment(y, roof, z, d, from, color, tile, inset = 0.25) {
  y.sheet(
    (u, v) => {
      const p = roof.at(v * 0.93);
      return [d * (2 * u - 1) * Math.max(0, p[0] - inset), Math.max(from, p[1] - 0.12), z];
    },
    color,
    tile,
    { across: 2, rise: 2, sub: [1, 3] },
  );
}
function chimney(y, x, z, from, to, color, lean = 0.05, hat = 0) {
  y.at(
    x,
    from,
    z,
    0,
    () => {
      const h = to - from;
      y.box(color, 0, 0, 0, 0.98, h * 0.55, 0.9, { tile: surface.wall, cell: 1, top: [0.78, 0.74] });
      y.box(color, 0.03, h * 0.55, 0, 0.72, h * 0.45, 0.68, {
        tile: surface.wall,
        cell: 0.9,
        top: [0.66, 0.62],
      });
      y.box(0xb7aca4, 0.03, h, 0, 0.92, 0.2, 0.88, { tile: surface.rock });
      for (const s of [-0.18, 0.2])
        y.drum(
          0xb4632c,
          s,
          0,
          [
            [h + 0.18, 0.13],
            [h + 0.5, 0.11],
            [h + 0.56, 0.15],
            [h + 0.561, 0.05],
          ],
          { sides: 8, tile: plain },
        );
      if (hat) y.part('ball', snow, 0.03, h + 0.26, 0, 1.1, 0.3, 1, 0, 0, 0, plain);
      y.smoke(0, h + 0.7, 0);
    },
    1,
    0,
    lean,
  );
}
// Rounded cornerstones, alternately long and short.
function quoins(y, w, d, h, color, from = 0) {
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      for (let k = 0; from + k * 0.42 < h - 0.2; k++) {
        const long = k % 2;
        y.part(
          'beam',
          k % 3 ? color : 0xb7aca4,
          a * (w / 2 - (long ? 0.14 : 0.04)),
          from + 0.2 + k * 0.42,
          b * (d / 2 - (long ? 0.04 : 0.14)),
          long ? 0.72 : 0.46,
          0.4,
          long ? 0.46 : 0.72,
          0,
          0,
          0,
          surface.wall,
        );
      }
}
function footings(y, w, d, count = 16) {
  for (let k = 0; k < count; k++) {
    const t = (k / count) * tau,
      c = Math.cos(t),
      s = Math.sin(t);
    const m = Math.max(Math.abs(c) / (w / 2), Math.abs(s) / (d / 2));
    if (s > 0 && Math.abs(c) < 0.45) continue;
    y.rock(c / m, 0.05, s / m, 0.55 + 0.35 * y.rand(), 0.5, 0.5 + 0.2 * y.rand(), k, 0x88847b, true);
  }
}
// Timber framing: posts, rails and curved braces standing proud of a plaster wall that faces +Z.
function framing(y, w, from, h, z, yaw, color, pattern = 0) {
  y.at(0, 0, 0, yaw, () => {
    const posts = [-0.5, -0.17, 0.17, 0.5];
    for (const p of posts)
      y.strut([p * w, from, z + 0.05], [p * w * 1.02, from + h, z + 0.05], 0.22, 0.17, color, surface.wood);
    for (const k of [0, 0.52, 1])
      y.strut(
        [-w / 2 - 0.1, from + h * k, z + 0.07],
        [w / 2 + 0.1, from + h * k, z + 0.07],
        0.2,
        0.17,
        color,
        surface.wood,
      );
    for (const s of [-1, 1])
      for (let k = 0; k < 2; k++) {
        const x0 = s * w * 0.48,
          x1 = s * w * 0.19;
        const [a, b] = pattern % 2 === k ? [x0, x1] : [x1, x0];
        const base = from + h * 0.52 * k,
          reach = h * 0.48;
        y.sweep(
          [
            [a, base, z + 0.04, 0.07],
            [a * 0.62 + b * 0.38, base + reach * 0.62, z + 0.04, 0.07],
            [b, base + reach, z + 0.04, 0.07],
          ],
          color,
          { tile: surface.wood },
        );
      }
  });
}

// ——— Hearthvale: buttressed stone, jettied plaster and tall slate hats ———
function hearthHouse(y, n, o = {}) {
  const c = palettes[0],
    inn = o.kind === 'inn';
  const w = inn ? 6.2 : 5.3,
    d = inn ? 5 : 4.8,
    base = inn ? 2.9 : 2.5,
    loft = inn ? 2.3 : 1.75;
  y.box(c.stone, 0, -0.2, 0, w + 0.55, base + 0.2, d + 0.5, {
    tile: surface.wall,
    top: [w - 0.1, d - 0.1],
    cell: 1.7,
  });
  quoins(y, w + 0.3, d + 0.25, base, c.stone);
  // Raked buttresses shoulder the jetty.
  for (const s of [-1, 1])
    for (const z of [-d * 0.28, d * 0.28])
      y.box(c.stone, s * (w / 2 + 0.22), -0.2, z, 0.85, base, 0.62, {
        tile: surface.wall,
        cell: 1,
        top: [0.25, 0.5],
      });
  footings(y, w + 0.8, d + 0.8);
  const W = w + 0.5,
    D = d + 0.55,
    top = base + loft;
  y.box(c.plaster, 0, base, 0, W, loft, D, { tile: surface.plaster, cell: 2, top: [W + 0.16, D + 0.16] });
  for (let k = 0; k < 7; k++) {
    // Joist ends carry the upper floor.
    const x = (k / 6 - 0.5) * (W - 0.2);
    y.box(oak, x, base - 0.17, 0, 0.2, 0.22, D + 0.42, { tile: surface.wood, cell: 9 });
  }
  y.strut(
    [-W / 2 - 0.12, base + 0.06, D / 2 + 0.08],
    [W / 2 + 0.12, base + 0.06, D / 2 + 0.08],
    0.26,
    0.24,
    oak,
  );
  y.strut(
    [-W / 2 - 0.12, base + 0.06, -D / 2 - 0.08],
    [W / 2 + 0.12, base + 0.06, -D / 2 - 0.08],
    0.26,
    0.24,
    oak,
  );
  for (const [yaw, span, z] of [
    [0, W, D / 2],
    [Math.PI / 2, D, W / 2],
    [Math.PI, W, D / 2],
    [-Math.PI / 2, D, W / 2],
  ])
    framing(y, span, base, loft, z + 0.06, yaw, oak, n);
  const ridge = top + (inn ? 5 : 4.6);
  const roof = gable(y, {
    half: W / 2 + 0.85,
    len: D + 1.6,
    eave: top - 0.55,
    ridge,
    color: c.roof,
    cols: 13,
    rows: 9,
    sway: 0.42,
    kick: 0.5,
  });
  for (const s of [-1, 1])
    pediment(y, roof, s * (D / 2 + 0.02), s, top - 0.02, c.plaster, surface.plaster, 0.9);
  // The front gable: king post, collar, sunburst braces and a rose window.
  const face = D / 2 + 0.1;
  y.strut([-W * 0.4, top + 0.04, face], [W * 0.4, top + 0.04, face], 0.24, 0.24, oak);
  const eye = top + 1.35;
  for (const s of [-1, 1]) {
    y.sweep(
      [
        [s * W * 0.32, top + 0.1, face, 0.08],
        [s * W * 0.26, top + 1.1, face, 0.08],
        [s * 0.5, top + 2.1, face, 0.08],
      ],
      oak,
      { tile: surface.wood },
    );
    y.sweep(
      [
        [s * 0.1, top + 2.9, face, 0.07],
        [s * 0.35, top + 2.3, face, 0.07],
        [s * 0.85, top + 1.95, face, 0.07],
      ],
      oak,
      { tile: surface.wood },
    );
  }
  y.strut([0, eye + 0.6, face], [0, ridge - 0.9, face], 0.2, 0.2, oak);
  if (n % 2) casement(y, 0, top + 0.5, face, 0.95, 0.95, { arch: 0.36, box: [0xe83f4f, 0xffc93f, 0xffffff] });
  else {
    y.at(0, eye, face, 0, () => {
      y.drum(
        oak,
        0,
        0,
        [
          [0, 0.72],
          [0.001, 0],
        ],
        { sides: 12, tile: surface.wood },
      );
      const rim = [];
      for (let k = 0; k <= 12; k++)
        rim.push([0.6 * Math.cos((k * tau) / 12), 0.6 * Math.sin((k * tau) / 12), 0.06, 0.09]);
      y.sheet((u, v) => [0.56 * v * Math.sin(-u * tau), 0.56 * v * Math.cos(-u * tau), 0.04], c.glass, glow, {
        sub: [12, 2],
        flip: true,
        tone: (u, v) => 1.15 - 0.45 * v,
      });
      y.sweep(rim, oak, { tile: surface.wood });
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 4;
        y.sweep(
          [
            [-0.56 * Math.cos(a), -0.56 * Math.sin(a), 0.07, 0.022],
            [0.56 * Math.cos(a), 0.56 * Math.sin(a), 0.07, 0.022],
          ],
          0x3b2a2a,
          { tile: plain },
        );
      }
      y.part('gem', brass, 0, 0, 0.1, 0.24, 0.24, 0.14, 0, 0, 0, surface.gold);
    });
  }
  const up = base + 0.52,
    beds = [
      [0xe83f4f, 0xffc93f, 0xff8fb0],
      [0xb383ea, 0xffffff, 0xff8fb0],
    ][n % 2];
  for (const s of [-1, 1])
    casement(y, s * W * 0.335, up, face, 0.82, loft * 0.5, { box: beds, shutters: inn ? 0x2f5f9e : 0 });
  if (inn) casement(y, 0, up - 0.1, face, 1.25, loft * 0.56, { arch: 0.22 });
  const wall = d / 2 + 0.16;
  door(y, 0, 0.16, wall, inn ? 1.45 : 1.25, 1.75, {
    color: [0x7a3f22, 0x31578f, 0x3d6b3a][n % 3],
    frame: c.stone,
    frameTile: surface.rock,
  });
  y.box(0xb7aca4, 0, -0.1, wall + 0.55, 2.1, 0.27, 0.9, { tile: surface.rock, cell: 1 });
  y.box(0xb7aca4, 0, -0.14, wall + 1, 2.6, 0.18, 0.8, { tile: surface.rock, cell: 1.2 });
  for (const s of [-1, 1])
    casement(y, s * w * 0.34, 0.95, wall - 0.03, 0.85, 1.05, {
      arch: 0.3,
      frame: c.stone,
      tile: surface.rock,
      box: beds,
    });
  // A little hood of slate over the step, on carved knees.
  const hood = (s) => (u, v) => [
    s * 1.25 * (1 - v),
    base - 0.42 + 0.72 * (0.6 * v + 0.4 * v * v),
    wall - 0.1 + u * 1.25,
  ];
  for (const s of [-1, 1]) {
    y.shingles(hood(s), c.roof, { cols: 4, rows: 3, thick: 0.09, flip: s > 0 });
    y.sweep(
      [
        [s * 1.02, 1.55, wall + 0.02, 0.08],
        [s * 1.04, 2.0, wall + 0.4, 0.08],
        [s * 1.04, base - 0.42, wall + 1, 0.08],
      ],
      oak,
      { tile: surface.wood, hint: [1, 0, 0] },
    );
    y.sweep(
      [
        [s * 1.36, base - 0.44, wall + 1.14, 0.075],
        [s * 0.6, base - 0.12, wall + 1.14, 0.08],
        [0, base + 0.36, wall + 1.14, 0.08],
      ],
      oak,
      { tile: surface.wood },
    );
  }
  y.part('gem', brass, 0, base + 0.42, wall + 1.2, 0.26, 0.46, 0.16, 0, 0, 0, surface.gold);
  lantern(y, 0, base + 0.1, wall + 1, 0.62);
  chimney(y, (n % 2 ? -1 : 1) * W * 0.3, -D * 0.2, top + 0.6, ridge + 0.5, c.stone, n % 2 ? 0.07 : -0.06);
  // Lucarnes look out of the long slopes.
  for (const s of [-1, 1])
    y.at(s * (W / 2 - 0.25), top + 0.35, 0.3, (s * Math.PI) / 2, () => {
      y.box(c.plaster, 0, 0, -0.35, 1.25, 1.1, 1.3, { tile: surface.plaster, cell: 1.4 });
      casement(y, 0, 0.18, 0.32, 0.66, 0.68, { arch: 0.16 });
      for (const q of [-1, 1])
        y.shingles((u, v) => [q * 0.95 * (1 - v), 0.92 + 0.95 * v ** 1.2, -1.5 + u * 2.15], c.roof, {
          cols: 5,
          rows: 4,
          thick: 0.08,
          flip: q > 0,
        });
    });
  ivy(y, (n % 2 ? 1 : -1) * (W / 2 - 0.4), 0, d / 2 + 0.32, 1.5, base + loft * 0.9);
  ivy(y, W / 2 + 0.1, 0, -0.6, 2, base + loft, Math.PI / 2);
  if (o.kind && o.kind !== 'home') sign(y, (n % 2 ? -1 : 1) * W * 0.44, base + 0.12, D / 2 + 0.1, o.kind);
  if (o.kind === 'stable') {
    hay(y, -w * 0.3, 0, d / 2 + 0.9, 0.2);
    hay(y, -w * 0.3 + 0.1, 0.62, d / 2 + 0.85, -0.15);
  } else {
    barrel(y, w * 0.42, 0, d / 2 + 0.62, 0.95);
    if (inn) barrel(y, -w * 0.4, 0, d / 2 + 0.72, 1.05);
    else crate(y, -w * 0.4, 0, d / 2 + 0.72, 0.7, 0.3);
  }
}
// Conical hat of slate with a flared brim.
function spire(y, o) {
  const { from, to, r, color, sides = 16, rows = 11, bell = 1.5 } = o;
  const fn = (u, v) => {
    const a = u * tau,
      q = r * (Math.max(0, 1 - v) ** bell * 0.72 + (1 - v) * 0.28) + 0.03;
    return [q * Math.sin(a), from + (to - from) * v, q * Math.cos(a)];
  };
  y.shingles(fn, color, {
    cols: sides,
    rows,
    wrap: true,
    taper: 0.72,
    thick: o.thick ?? 0.14,
    ragged: o.ragged,
    tile: o.tile,
    moss: o.moss,
    mossy: o.mossy,
  });
  y.drum(
    oak,
    0,
    0,
    [
      [from - 0.12, r * 0.6],
      [from - 0.06, r * 0.99],
    ],
    { sides, tile: surface.wood, tone: () => 0.6 },
  );
  if (o.snow) {
    y.sheet(
      (u, v) => {
        const p = fn(u, 0.12 + 0.06 * Math.sin(u * tau * 4) + v * 0.86);
        return [p[0] * 1.12, p[1] + 0.16, p[2] * 1.12];
      },
      snow,
      plain,
      { across: 2, sub: [12, 5], tone: (u, v) => 0.82 + 0.22 * v },
    );
  }
  y.drum(
    brass,
    0,
    0,
    [
      [to - 0.35, 0.16],
      [to - 0.2, 0.24],
      [to, 0.12],
      [to + 0.2, 0.2],
      [to + 0.4, 0.07],
      [to + 1.3, 0],
    ],
    { sides: 8, tile: surface.gold },
  );
  return fn;
}
function hearthTower(y) {
  const c = palettes[0];
  y.drum(
    c.stone,
    0,
    0,
    [
      [-0.2, 2.5],
      [0.9, 2.12],
      [1, 1.95],
      [6.6, 1.72],
    ].flatMap((p, i, all) => (i < 3 ? [p] : [[3.8, 1.84], p])),
    { sides: 14, across: 7, tile: surface.wall },
  );
  for (const h of [1, 3.8, 6.5])
    y.drum(
      0xb7aca4,
      0,
      0,
      [
        [h - 0.12, 2.0 - h * 0.035],
        [h + 0.02, 2.14 - h * 0.035],
        [h + 0.16, 2.0 - h * 0.035],
      ],
      { sides: 14, across: 7, tile: surface.rock },
    );
  for (let k = 0; k < 4; k++)
    y.at(0, 0, 0, (k * tau) / 4 + 0.78, () =>
      y.box(c.stone, 0, -0.2, 1.95, 0.7, 2.8, 1, { tile: surface.wall, cell: 1, top: [0.45, 0.2] }),
    );
  // The watch room overhangs on stone corbels.
  for (let k = 0; k < 12; k++)
    y.at(0, 0, 0, (k * tau) / 12, () =>
      y.box(c.stone, 0, 6.35, 1.75, 0.34, 0.75, 0.3, { tile: surface.rock, top: [0.34, 1] }),
    );
  y.drum(
    c.plaster,
    0,
    0,
    [
      [7.05, 2.22],
      [9.1, 2.3],
    ],
    { sides: 14, across: 7, tile: surface.plaster },
  );
  y.drum(
    oak,
    0,
    0,
    [
      [6.95, 2.1],
      [7, 2.36],
      [7.22, 2.36],
      [7.24, 2.2],
    ],
    { sides: 14, across: 7, tile: surface.wood },
  );
  y.drum(
    oak,
    0,
    0,
    [
      [8.9, 2.3],
      [8.95, 2.42],
      [9.15, 2.42],
    ],
    { sides: 14, across: 7, tile: surface.wood },
  );
  for (let k = 0; k < 7; k++)
    y.at(0, 0, 0, (k * tau) / 7, () => {
      casement(y, 0, 7.55, 2.16, 0.78, 0.95, { arch: 0.25 });
      y.at(0, 0, 0, tau / 14, () => y.strut([0, 7.1, 2.25], [0, 9, 2.33], 0.2, 0.18, oak));
    });
  for (const [a, h] of [
    [0.2, 2.2],
    [1.6, 4.6],
    [-1.3, 4.4],
    [3.2, 2.6],
  ])
    y.at(0, 0, 0, a, () =>
      casement(y, 0, h, 1.86 - h * 0.02, 0.46, 0.95, { arch: 0.24, frame: c.stone, tile: surface.rock }),
    );
  y.at(0, 0, 0, 0.75, () => banner(y, 0, 6.2, 1.98, 1.15, 3, c.cloth));
  spire(y, { from: 8.85, to: 14.8, r: 3.05, color: c.roof, sides: 17, rows: 12 });
  y.sweep(
    [
      [0, 14.6, 0, 0.05],
      [0, 17, 0, 0.035],
    ],
    brass,
    { tile: plain },
  );
  pennant(y, 0.03, 16.9, 0, 1.9, c.cloth);
  // A stair turret clings to one shoulder.
  y.at(1.75, 0, -1.2, 0, () => {
    y.drum(
      c.stone,
      0,
      0,
      [
        [3.2, 0.12],
        [4.6, 0.8],
        [8.2, 0.78],
      ],
      { sides: 10, across: 4, tile: surface.wall },
    );
    y.at(0, 0, 0, 1.6, () =>
      casement(y, 0, 6, 0.74, 0.34, 0.7, { arch: 0.17, frame: c.stone, tile: surface.rock }),
    );
    spire(y, { from: 8, to: 11.4, r: 1.2, color: c.roof, sides: 10, rows: 7, thick: 0.1 });
  });
  ivy(y, 0, 0, 2.0, 2.2, 5.4, -0.75);
  ivy(y, 0, 0, 2.0, 1.8, 3.6, 2.4);
}

// ——— Amberwood: log lodges under roofs that nearly touch the leaf litter ———
function logwall(y, w, h, from, z, yaw, color) {
  y.at(0, 0, 0, yaw, () => {
    const n = Math.round(h / 0.36);
    for (let k = 0; k < n; k++) {
      const e = 0.38 + 0.12 * Math.sin(k * 4.1);
      y.sweep(
        [
          [-w / 2 - e, from + (k + 0.5) * 0.36, z, 0.2],
          [0, from + (k + 0.5) * 0.36 + 0.015, z, 0.205],
          [w / 2 + e, from + (k + 0.5) * 0.36, z, 0.19],
        ],
        k % 3 ? color : 0x8a552f,
        { sides: 7, tile: surface.bark },
      );
    }
  });
}
const autumn = [0xd8621c, 0xf0962a, 0xb23a1a, 0xf4bb3c];
function amberHouse(y, n, o = {}) {
  const c = palettes[1],
    inn = o.kind === 'inn',
    w = inn ? 5.6 : 4.9,
    d = inn ? 5 : 4.6;
  y.box(c.stone, 0, -0.3, 0, w + 0.9, 0.95, d + 0.9, {
    tile: surface.wall,
    top: [w + 0.5, d + 0.5],
    cell: 1.3,
  });
  footings(y, w + 1.2, d + 1.2, 14);
  const h = 2.5,
    base = 0.62;
  for (const [yaw, span, z] of [
    [0, w, d / 2],
    [Math.PI, w, d / 2],
    [Math.PI / 2, d, w / 2],
    [-Math.PI / 2, d, w / 2],
  ])
    logwall(y, span, span === w ? h : 1.8, base, z, yaw, c.wood);
  const ridge = inn ? 8.6 : 7.8;
  const roof = gable(y, {
    half: w / 2 + 1.35,
    len: d + 2.2,
    eave: 1.35,
    ridge,
    color: c.roof,
    trim: 0x553527,
    cols: 12,
    rows: 10,
    sway: 0.35,
    kick: 0.62,
    prow: 0.13,
    bare: true,
    moss: 0x8a6a25,
    mossy: 0.3,
  });
  const face = d / 2 + 0.12;
  for (const s of [-1, 1])
    pediment(y, roof, s * (d / 2 + 0.02), s, base + h - 0.05, 0x9b6a3d, surface.wood, 0.75);
  // Carved prow beams cross above each gable like antlers.
  for (const e of [-1, 1]) {
    const z = e * ((d + 2.2) / 2) * 1.14;
    for (const s of [-1, 1]) {
      y.sweep(
        [
          [-s * 0.9, ridge - 1.6, z, 0.13],
          [0, ridge - 0.1, z + e * 0.12, 0.13],
          [s * 0.62, ridge + 0.75, z + e * 0.2, 0.11],
          [s * 1.0, ridge + 1.35, z + e * 0.2, 0.08],
          [s * 0.86, ridge + 1.75, z + e * 0.2, 0.035],
        ],
        0x795336,
        { tile: surface.wood },
      );
      y.sweep(
        [
          [s * 0.66, ridge + 0.8, z + e * 0.2, 0.06],
          [s * 1.2, ridge + 0.95, z + e * 0.2, 0.02],
        ],
        0x795336,
        { tile: surface.wood },
      );
    }
    y.part('gem', brass, 0, ridge - 0.05, z + e * 0.32, 0.4, 0.6, 0.18, 0, 0, 0, surface.gold);
  }
  casement(y, 0, base + h + 0.25, face, 1.35, 1.0, { arch: 0.45, box: [0xf0962a, 0xb23a1a, 0xffd75e] });
  y.strut(
    [-w * 0.44, base + h + 0.02, face + 0.08],
    [w * 0.44, base + h + 0.02, face + 0.08],
    0.3,
    0.3,
    0x795336,
  );
  for (const s of [-1, 1])
    y.sweep(
      [
        [s * w * 0.36, base + h, face, 0.1],
        [s * w * 0.27, base + h + 1.4, face, 0.1],
        [0.12 * s, ridge - 1.1, face, 0.08],
      ],
      0x553527,
      { tile: surface.wood },
    );
  // The porch: two carved trunks and a plank deck.
  y.box(0x9b6a3d, 0, 0.1, d / 2 + 0.85, w * 0.8, 0.46, 1.5, { tile: surface.wood, cell: 0.9 });
  y.box(c.stone, 0, -0.1, d / 2 + 1.75, 1.7, 0.34, 0.6, { tile: surface.rock });
  for (const s of [-1, 1]) {
    const x = s * w * 0.36,
      z = d / 2 + 1.42;
    y.sweep(
      [
        [x, 0.4, z, 0.22],
        [x, 1.1, z, 0.16],
        [x, 1.5, z, 0.2],
        [x, 2.6, z, 0.15],
        [x * 0.98, 3.3, z, 0.19],
      ],
      0x6b4327,
      { sides: 8, tile: surface.bark },
    );
    for (const k of [0.62, 1.5, 3.02])
      y.drum(
        brass,
        x,
        z,
        [
          [k, 0.225],
          [k + 0.1, 0.225],
        ],
        { sides: 8, tile: surface.gold },
      );
    y.sweep(
      [
        [x, 2.5, z, 0.07],
        [x * 0.72, 3.05, z, 0.07],
        [x * 0.3, 3.24, z, 0.07],
      ],
      0x795336,
      { tile: surface.wood },
    );
    casement(y, s * w * 0.31, 1.25, d / 2 + 0.16, 0.85, 0.95, { shutters: 0xa8391f });
    lantern(y, x * 0.55, 3.2, z, 0.6);
    // Garlands of maple leaves run down the barge boards.
    y.leaves(
      (u, v) => {
        const p = roof.slope(s, 0.12)(0.995, v);
        return [p[0] + (u - 0.5) * 0.4, p[1] + 0.05, p[2] + 0.16 - (u - 0.5) * 0.1];
      },
      46,
      { size: 0.3, tints: autumn },
    );
  }
  y.strut([-w * 0.42, 3.36, d / 2 + 1.42], [w * 0.42, 3.36, d / 2 + 1.42], 0.24, 0.24, 0x553527);
  door(y, 0, 0.56, d / 2 + 0.2, 1.3, 1.6, { color: 0x8a552f, frame: 0x553527 });
  chimney(y, (n % 2 ? -1 : 1) * w * 0.27, -d * 0.16, 3.6, ridge + 0.7, c.stone, n % 2 ? 0.05 : -0.05);
  // Cut logs are stacked along one flank.
  y.at((n % 2 ? 1 : -1) * (w / 2 + 0.75), 0, 0, 0, () => {
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < 5 - r; k++)
        y.sweep(
          [
            [0, 0.22 + r * 0.34, -0.95 + r * 0.19 + k * 0.4, 0.19],
            [n % 2 ? 0.75 : -0.75, 0.22 + r * 0.34, -0.95 + r * 0.19 + k * 0.4, 0.19],
          ],
          0xa9713f,
          { sides: 7, tile: surface.bark, hint: [0, 1, 0] },
        );
  });
  ivy(y, (n % 2 ? 1 : -1) * w * 0.47, 0, d / 2 + 0.32, 1.2, 2.4, 0, autumn);
  if (o.kind && o.kind !== 'home') sign(y, w * 0.49, 2.75, d / 2 + 0.2, o.kind, 0x8f2f1b);
  if (o.kind === 'stable') hay(y, -w * 0.42, 0, d / 2 + 1.9, 0.3);
  else barrel(y, w * 0.44, 0.5, d / 2 + 0.75, 0.85);
}
function windmill(y) {
  const c = palettes[1];
  y.drum(
    c.stone,
    0,
    0,
    [
      [-0.2, 2.45],
      [1, 2.2],
      [2.8, 2.05],
    ],
    { sides: 12, across: 6, tile: surface.wall },
  );
  y.drum(
    0x9b6a3d,
    0,
    0,
    [
      [2.8, 2.15],
      [9.2, 1.45],
    ],
    { sides: 10, across: 10, tile: surface.wood, flat: true },
  );
  y.drum(
    0x9b6a3d,
    0,
    0,
    [
      [2.62, 2.0],
      [2.7, 3.0],
      [2.86, 3.0],
      [2.87, 2.0],
    ],
    { sides: 10, across: 10, tile: surface.wood },
  );
  for (let k = 0; k < 10; k++) {
    const a = ((k + 0.5) * tau) / 10;
    y.strut(
      [2.9 * Math.sin(a), 2.8, 2.9 * Math.cos(a)],
      [2.95 * Math.sin(a), 3.6, 2.95 * Math.cos(a)],
      0.12,
      0.12,
      0x553527,
    );
    y.strut(
      [2.05 * Math.sin(a), 1.7, 2.05 * Math.cos(a)],
      [2.8 * Math.sin(a), 2.65, 2.8 * Math.cos(a)],
      0.16,
      0.16,
      0x553527,
    );
    const b = a + tau / 10;
    y.strut(
      [2.95 * Math.sin(a), 3.55, 2.95 * Math.cos(a)],
      [2.95 * Math.sin(b), 3.55, 2.95 * Math.cos(b)],
      0.1,
      0.12,
      0x795336,
    );
  }
  for (const h of [4.9, 7.1, 9.1])
    y.drum(
      0x553527,
      0,
      0,
      [
        [h, 2.3 - h * 0.094],
        [h + 0.2, 2.28 - h * 0.094],
      ],
      { sides: 10, tile: surface.wood },
    );
  spire(y, { from: 8.95, to: 13, r: 2.35, color: c.roof, sides: 14, rows: 8, moss: 0x8a6a25, mossy: 0.3 });
  door(y, 0, 0, 2.2, 1.2, 1.5, { color: 0x8a552f });
  for (const a of [0, 1.9, -1.9, 3.1])
    y.at(0, 0, 0, a, () => casement(y, 0, 5.4, 1.84, 0.7, 0.95, { arch: 0.2 }));
  // Canvas sails on lattice arms, turned to face the square.
  y.sweep(
    [
      [0, 8.3, 1.2, 0.24],
      [0, 8.4, 2.75, 0.2],
    ],
    0x553527,
    { sides: 8, tile: surface.wood, hint: [1, 0, 0] },
  );
  y.at(0, 8.4, 2.6, 0, () => {
    y.part('gem', brass, 0, 0, 0.25, 0.7, 0.7, 0.55, 0, 0, 0, surface.gold);
    for (let k = 0; k < 4; k++)
      y.at(
        0,
        0,
        0,
        0,
        () => {
          y.strut([0, 0, 0], [0, 5, 0], 0.17, 0.15, 0x553527);
          for (let j = 0; j < 7; j++)
            y.strut([-0.1, 1.1 + j * 0.62, 0.02], [1.15, 1.15 + j * 0.62, 0.1], 0.07, 0.06, 0x795336);
          y.strut([1.12, 1, 0.1], [1.12, 5, 0.1], 0.07, 0.07, 0x795336);
          y.sheet(
            (u, v) => [
              0.06 + u * 1.04,
              1.1 + v * 3.75,
              0.09 + 0.16 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI),
            ],
            k % 2 ? 0xf0d9a4 : 0xd06a2c,
            surface.fabric,
            { sub: [3, 6], both: true },
          );
        },
        1,
        0,
        (k * Math.PI) / 2 + 0.42,
      );
  });
  ivy(y, 0.8, 0, 2.15, 2, 3, 0.5, autumn);
}
function lookout(y) {
  // A living platform wrapped about an old trunk.
  y.sweep(
    [
      [0, -0.3, 0, 1.45],
      [0.1, 0.9, 0, 0.95],
      [-0.12, 3.4, 0.1, 0.72],
      [0.15, 6.4, 0, 0.62],
      [0, 9.4, 0, 0.4],
    ],
    0x6b4327,
    { sides: 10, tile: surface.bark },
  );
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05;
    y.sweep(
      [
        [0.5 * Math.cos(a), 1.2, 0.5 * Math.sin(a), 0.36],
        [1.3 * Math.cos(a), 0.35, 1.3 * Math.sin(a), 0.28],
        [2.3 * Math.cos(a + 0.3), -0.1, 2.3 * Math.sin(a + 0.3), 0.08],
      ],
      0x6b4327,
      { sides: 6, tile: surface.bark },
    );
    y.strut(
      [0.5 * Math.cos(a), 3.6, 0.5 * Math.sin(a)],
      [2.1 * Math.cos(a), 5.1, 2.1 * Math.sin(a)],
      0.2,
      0.2,
      0x553527,
    );
    y.strut(
      [2.05 * Math.cos(a), 5.2, 2.05 * Math.sin(a)],
      [1.9 * Math.cos(a), 7.8, 1.9 * Math.sin(a)],
      0.17,
      0.17,
      0x553527,
    );
    y.at(0, 0, 0, a, () => casement(y, 0, 5.95, 1.72, 0.9, 1.0, {}));
  }
  y.drum(
    0x9b6a3d,
    0,
    0,
    [
      [5, 1.9],
      [5.05, 2.45],
      [5.25, 2.45],
      [5.26, 0],
    ],
    { sides: 12, across: 8, tile: surface.wood },
  );
  y.drum(
    0x9b6a3d,
    0,
    0,
    [
      [5.25, 1.7],
      [7.6, 1.7],
    ],
    { sides: 12, across: 6, tile: surface.wood },
  );
  spire(y, {
    from: 7.4,
    to: 11.4,
    r: 2.9,
    color: palettes[1].roof,
    sides: 15,
    rows: 8,
    moss: 0x8a6a25,
    mossy: 0.3,
  });
  y.leaves(
    (u, v) => {
      const a = u * tau;
      return [2.9 * Math.sin(a) * (1 - v * 0.2), 7.3 + v * 0.7, 2.9 * Math.cos(a) * (1 - v * 0.2)];
    },
    170,
    { size: 0.42, tints: autumn, spread: 2 },
  );
  for (let k = 0; k < 9; k++)
    y.strut([1 + 0.02 * k, 0.5 + k * 0.5, -0.45], [1 + 0.02 * k, 0.5 + k * 0.5, 0.45], 0.09, 0.09, 0x795336);
  for (const s of [-1, 1]) y.strut([1, 0, s * 0.42], [1.3, 5.1, s * 0.42], 0.1, 0.1, 0x553527);
  y.at(0, 0, 0, 0.4, () => banner(y, 0, 4.95, 2.5, 1.1, 2.4, palettes[1].cloth));
  lantern(y, -1.6, 5, 1.7, 0.8);
}

// ——— Mistfen: reed huts on crooked stilts above the black water ———
const fen = [0x4e7f4a, 0x79a35a, 0x2f6a58];
function floats(y, x, h, z, count, reach) {
  for (let k = 0; k < count; k++) {
    const px = x + (k / Math.max(1, count - 1) - 0.5) * reach,
      l = 0.35 + 0.35 * Math.abs(Math.sin(k * 2.3));
    y.sweep(
      [
        [px, h, z, 0.014],
        [px, h - l, z, 0.014],
      ],
      0x3a3428,
      { tile: plain },
    );
    y.part(
      'ball',
      [0x36e0b0, 0x8ae05c, 0x3fc7e8][k % 3],
      px,
      h - l - 0.13,
      z,
      0.27,
      0.29,
      0.27,
      0,
      0,
      0,
      glow,
    );
    y.drum(
      0x3a3428,
      px,
      z,
      [
        [h - l - 0.02, 0.08],
        [h - l + 0.05, 0.03],
      ],
      { sides: 6, tile: plain },
    );
  }
}
function fenHouse(y, n, o = {}) {
  const c = palettes[2],
    inn = o.kind === 'inn',
    deck = inn ? 1.5 : 1.2,
    r = inn ? 2.5 : 2.2;
  for (let k = 0; k < 9; k++) {
    const a = (k * tau) / 9 + 0.2,
      s = Math.sin(a),
      q = Math.cos(a);
    y.sweep(
      [
        [(r + 0.75) * s, -0.5, (r + 0.75) * q, 0.17],
        [(r + 0.35) * s + 0.08, deck * 0.5, (r + 0.35) * q, 0.14],
        [(r + 0.45) * s, deck, (r + 0.45) * q, 0.15],
        [(r + 0.55) * s, deck + 0.95, (r + 0.55) * q, 0.1],
      ],
      c.wood,
      { sides: 6, tile: surface.bark },
    );
    y.part('ball', c.wood, (r + 0.55) * s, deck + 1, (r + 0.55) * q, 0.27, 0.2, 0.27, 0, 0, 0, surface.bark);
    if (q < 0.72) {
      // Rope rails sag between the posts.
      const b = a + tau / 9;
      for (const h of [0.45, 0.85])
        y.sweep(
          [0, 0.5, 1].map((t) => [
            (r + 0.55) * (s + (Math.sin(b) - s) * t),
            deck + h - 0.1 * Math.sin(t * Math.PI),
            (r + 0.55) * (q + (Math.cos(b) - q) * t),
            0.028,
          ]),
          0xc0a878,
          { tile: plain, hint: [0, 1, 0] },
        );
    }
  }
  y.drum(
    0x8a7350,
    0,
    0,
    [
      [deck - 0.16, r + 0.3],
      [deck - 0.14, r + 0.72],
      [deck + 0.04, r + 0.72],
      [deck + 0.05, 0],
    ],
    { sides: 14, across: 8, tile: surface.wood },
  );
  for (let k = 0; k < 4; k++)
    y.box(0x8a7350, 0, deck * (k / 4) - 0.02, r + 0.75 + (3 - k) * 0.36, 1.35, 0.12, 0.42, {
      tile: surface.wood,
      cell: 1.4,
    });
  const top = deck + (inn ? 2.6 : 2.1);
  y.drum(
    c.plaster,
    0,
    0,
    [
      [deck, r - 0.1],
      [(deck + top) / 2, r + 0.1],
      [top, r - 0.08],
    ],
    { sides: 14, across: 7, tile: surface.thatch },
  );
  for (let k = 0; k < 7; k++) {
    const a = ((k + 0.5) * tau) / 7;
    y.sweep(
      [
        [r * Math.sin(a), deck, r * Math.cos(a), 0.11],
        [(r + 0.16) * Math.sin(a), (deck + top) / 2, (r + 0.16) * Math.cos(a), 0.1],
        [r * Math.sin(a), top, r * Math.cos(a), 0.11],
      ],
      c.wood,
      { sides: 6, tile: surface.bark },
    );
  }
  for (const h of [deck + 0.18, top - 0.2])
    y.drum(
      c.wood,
      0,
      0,
      [
        [h, r + 0.06],
        [h + 0.14, r + 0.06],
      ],
      { sides: 14, across: 7, tile: surface.wood },
    );
  const cap = top + (inn ? 4.4 : 3.7);
  // A shaggy bell of thatch, tied with withies and crowned by a knot.
  const fn = spire(y, {
    from: top - 0.75,
    to: cap,
    r: r + 1.35,
    color: c.roof,
    sides: 34,
    rows: 7,
    bell: 1.25,
    tile: surface.hair,
    thick: 0.26,
    ragged: 1.3,
    moss: 0x5f8a3a,
    mossy: 0.35,
  });
  for (const v of [0.42, 0.68]) {
    const ring = [];
    for (let k = 0; k <= 14; k++) {
      const p = fn(k / 14, v);
      ring.push([p[0] * 1.09, p[1] + 0.12, p[2] * 1.09, 0.055]);
    }
    y.sweep(ring, 0x5d4a35, { tile: surface.bark, hint: [0, 1, 0] });
  }
  y.at(0, 0, 0, 0, () => {
    door(y, 0, deck, r + 0.02, 1.15, 1.45, { color: 0x4d6f62, frame: 0x4f4034 });
    for (const a of [-0.95, 0.95])
      y.at(0, 0, 0, a, () =>
        casement(y, 0, deck + 0.75, r + 0.06, 0.8, 0.8, {
          arch: 0.3,
          tint: c.glass,
          frame: 0x4f4034,
          box: [0xfff0b8, 0xffffff, 0x9be8ff],
        }),
      );
    for (const a of [2.2, -2.2])
      y.at(0, 0, 0, a, () =>
        casement(y, 0, deck + 0.8, r + 0.04, 0.7, 0.7, { arch: 0.3, tint: c.glass, frame: 0x4f4034 }),
      );
  });
  for (const a of [-1.45, 1.45, 3.1]) y.at(0, 0, 0, a, () => floats(y, 0, top - 0.72, r + 1.1, 4, 1.7));
  // A drying net full of silver fish.
  y.at((n % 2 ? 1 : -1) * 1.9, 0, r + 1.05, (n % 2 ? 1 : -1) * 0.5, () => {
    for (const s of [-1, 1]) y.strut([s * 0.7, -0.2, 0], [s * 0.62, 1.9, 0], 0.1, 0.1, c.wood, surface.bark);
    y.strut([-0.85, 1.8, 0], [0.85, 1.8, 0], 0.08, 0.08, c.wood, surface.bark);
    for (let k = 0; k < 5; k++) {
      y.part('gem', 0xb9d7dc, -0.5 + k * 0.25, 1.42, 0.02, 0.15, 0.52, 0.08, 0, 0, 0, plain);
      y.part('gem', 0x8fb4bd, -0.5 + k * 0.25, 1.12, 0.02, 0.2, 0.16, 0.04, 0, 0, 0, plain);
    }
  });
  y.leaves(
    (u, v) => {
      const a = u * tau;
      return [(r + 0.95) * Math.sin(a), v * 0.8 - 0.1, (r + 0.95) * Math.cos(a)];
    },
    90,
    { size: 0.4, tints: fen, spread: 2 },
  );
  if (inn) lantern(y, 0.95, top - 0.35, r + 0.7, 0.75, c.glass, c.light);
  if (o.kind && o.kind !== 'home')
    y.at(0, 0, 0, 0.42, () => sign(y, 0.2, top - 0.15, r + 0.1, o.kind, 0x1d5f57));
  barrel(y, -1.7, 0, -r - 1.1, 0.95);
  sack(y, 1.25, deck + 0.04, r + 0.25, 0.7, 0x9c9468);
}
function fenTower(y) {
  const c = palettes[2];
  // A lamp for lost punts, high on lashed poles.
  for (let k = 0; k < 6; k++) {
    const a = (k * tau) / 6,
      s = Math.sin(a),
      q = Math.cos(a),
      b = a + tau / 6;
    y.sweep(
      [
        [2.35 * s, -0.4, 2.35 * q, 0.24],
        [1.75 * s + 0.1, 3, 1.75 * q, 0.19],
        [1.5 * s, 7.2, 1.5 * q, 0.16],
      ],
      c.wood,
      { sides: 7, tile: surface.bark },
    );
    for (const [h0, r0, h1, r1] of [
      [0.6, 2.2, 3.2, 1.76],
      [3.4, 1.74, 6.6, 1.54],
    ])
      y.strut([r0 * s, h0, r0 * q], [r1 * Math.sin(b), h1, r1 * Math.cos(b)], 0.12, 0.12, 0x8a7350);
    y.at(0, 0, 0, a + tau / 12, () => {
      y.sheet((u, v) => [(u - 0.5) * 1.35, 7.5 + v * 1.7, 1.32], 0x5ffbd0, glow, {
        sub: [3, 3],
        tone: (u, v) => 0.3 + 0.55 * Math.sin(v * 3.1) * Math.sin(0.2 + u * 2.7),
      });
      y.strut([0, 7.45, 1.36], [0, 9.25, 1.36], 0.07, 0.07, 0x4f4034);
    });
    y.strut([1.5 * s, 7.2, 1.5 * q], [1.55 * s, 9.4, 1.55 * q], 0.18, 0.18, 0x4f4034);
  }
  y.drum(
    0x8a7350,
    0,
    0,
    [
      [7.1, 1.4],
      [7.15, 2.15],
      [7.35, 2.15],
      [7.36, 0],
    ],
    { sides: 12, across: 6, tile: surface.wood },
  );
  y.drum(
    c.plaster,
    0,
    0,
    [
      [4.2, 1.35],
      [7.1, 1.35],
    ],
    { sides: 12, across: 6, tile: surface.thatch },
  );
  spire(y, {
    from: 8.9,
    to: 12.8,
    r: 2.75,
    color: c.roof,
    sides: 28,
    rows: 6,
    tile: surface.hair,
    thick: 0.24,
    ragged: 1.3,
    bell: 1.2,
    moss: 0x5f8a3a,
    mossy: 0.3,
  });
  for (let k = 0; k < 3; k++) y.at(0, 0, 0, k * 2.09, () => floats(y, 0, 8.95, 2.35, 4, 1.8));
  y.light(0, 8.3, 0, c.light);
  y.at(0, 0, 0, 0.3, () => banner(y, 0, 6.9, 1.75, 1.1, 2.6, c.cloth));
}

// ——— The Ash March: battered iron forts beneath red war banners ———
function plates(y, w, h, z, yaw, rows = [0.25, 0.75]) {
  y.at(0, 0, 0, yaw, () => {
    for (const k of rows) {
      y.box(iron, 0, h * k, z + 0.03, w, 0.26, 0.12, { tile: plain, lid: true, tone: () => 1.35 });
      for (let j = 0; j < 6; j++)
        y.part(
          'gem',
          0x8d7f86,
          (j / 5 - 0.5) * w * 0.92,
          h * k + 0.13,
          z + 0.11,
          0.13,
          0.13,
          0.11,
          0,
          0,
          0,
          plain,
        );
    }
  });
}
function tusk(y, x, h, z, dx, dz, tall, color = iron) {
  y.sweep(
    [
      [x, h, z, 0.24],
      [x + dx * 0.55, h + tall * 0.42, z + dz * 0.55, 0.18],
      [x + dx * 0.62, h + tall * 0.75, z + dz * 0.62, 0.1],
      [x + dx * 0.25, h + tall, z + dz * 0.25, 0.01],
    ],
    color,
    { sides: 6, tile: plain },
  );
}
function ashHouse(y, n, o = {}) {
  const c = palettes[3],
    inn = o.kind === 'inn',
    w = 5.7,
    d = 5,
    h = inn ? 3.9 : 3.3;
  y.box(c.stone, 0, -0.3, 0, w + 0.7, h + 0.3, d + 0.7, {
    tile: surface.wall,
    top: [w - 0.5, d - 0.5],
    cell: 1.6,
  });
  footings(y, w + 1, d + 1, 14);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      y.at(a * (w / 2 - 0.05), 0, b * (d / 2 - 0.05), 0, () =>
        y.box(c.stone, 0, -0.2, 0, 1.35, h + 0.75, 1.35, {
          tile: surface.wall,
          top: [0.95, 0.95],
          cell: 1.2,
        }),
      );
      tusk(y, a * (w / 2 - 0.1), h + 0.35, b * (d / 2 - 0.1), a * 0.6, b * 0.6, 1.9);
      y.box(iron, a * (w / 2 - 0.05), h * 0.62, b * (d / 2 - 0.05), 1.18, 0.24, 1.18, {
        tile: plain,
        tone: () => 1.35,
      });
    }
  for (const [yaw, span, z] of [
    [Math.PI / 2, d - 0.6, w / 2 + 0.1],
    [-Math.PI / 2, d - 0.6, w / 2 + 0.1],
    [Math.PI, w - 0.6, d / 2 + 0.1],
  ])
    plates(y, span, h, z, yaw, [0.62]);
  y.box(iron, 0, h, 0, w - 0.2, 0.22, d - 0.2, { tile: plain, tone: () => 1.2 });
  for (let k = 0; k < 4; k++)
    y.box(c.stone, -1.35 + k * 0.9, h + 0.2, d / 2 - 0.35, 0.55, 0.6, 0.45, { tile: surface.rock });
  // The upper keep wears a hammered iron hat.
  const u0 = h + 0.2,
    u1 = u0 + (inn ? 2.2 : 1.7);
  y.box(c.stone, 0, u0, -0.35, 3.7, u1 - u0, 3.1, { tile: surface.wall, top: [3.4, 2.8], cell: 1.4 });
  for (const s of [-1, 1])
    casement(y, s * 0.9, u0 + 0.5, 1.16, 0.42, 0.85, { arch: 0.2, tint: c.glass, frame: iron, tile: plain });
  const hat = (u, v) => {
    const a = (Math.floor(u * 4) + ((u * 4) % 1)) * (Math.PI / 2) + Math.PI / 4,
      q = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
    const r = 2.55 * (1 - v) ** 1.25 + 0.12;
    return [r * q * Math.sin(a), u1 - 0.25 + 2.7 * v, -0.35 + r * q * Math.cos(a) * 0.86];
  };
  y.shingles(hat, 0x5d3036, {
    cols: 20,
    rows: 6,
    wrap: true,
    taper: 0.7,
    thick: 0.12,
    tile: surface.roof,
    mossy: 0.3,
    moss: 0x2c2430,
  });
  y.sheet(
    (u, v) => {
      const p = hat(u, v);
      return [p[0] * 0.96, p[1] - 0.05, p[2] * 0.96];
    },
    iron,
    plain,
    { across: 1, sub: [16, 3], both: true, tone: () => 0.5 },
  );
  for (let k = 0; k < 4; k++) {
    const p = hat(k / 4, 0);
    tusk(y, p[0] * 0.95, p[1], p[2] * 0.95, p[0] * 0.22, p[2] * 0.22, 1.1);
  }
  y.sweep(
    [
      [0, u1 + 2.3, -0.35, 0.14],
      [0, u1 + 3.6, -0.35, 0.02],
    ],
    iron,
    { sides: 6, tile: plain },
  );
  // The mouth of the fort: iron teeth, a furnace glow and a trophy skull.
  const face = d / 2 + 0.24;
  door(y, 0, 0, face, 1.6, 1.9, { color: 0x4d2c26, frame: iron, frameTile: plain, trim: 0x8d7f86 });
  for (const s of [-1, 1]) {
    tusk(y, s * 1.2, 0, face + 0.35, s * 0.15, 0.1, 3.1, 0x4a3f4c);
    banner(y, s * 1.95, h - 0.2, face + 0.02, 0.98, 2.5, c.cloth);
  }
  skull(y, 0, 2.72, face + 0.12, 1.35, 0, true);
  y.smoke(0.9, u1 + 2, -1);
  if (o.kind && o.kind !== 'home')
    sign(y, (n % 2 ? 1 : -1) * (w / 2 + 0.1), 2.95, d / 2 + 0.3, o.kind, 0x7c1c18);
  brazier(y, (n % 2 ? -1 : 1) * 1.75, 0, d / 2 + 1.05, 0.85);
  for (const s of [-1, 1])
    y.at(0, 0, 0, (s * Math.PI) / 2, () =>
      casement(y, 0, 1.5, w / 2 + 0.02, 0.5, 0.95, { arch: 0.24, tint: c.glass, frame: iron, tile: plain }),
    );
}
function ashTower(y) {
  const c = palettes[3];
  y.box(c.stone, 0, -0.3, 0, 3.9, 7.3, 3.9, { tile: surface.wall, top: [2.7, 2.7], cell: 1.6 });
  for (const h of [0.9, 3.4, 5.9])
    y.box(iron, 0, h, 0, 3.9 - h * 0.165, 0.3, 3.9 - h * 0.165, { tile: plain, tone: () => 1.35 });
  y.box(iron, 0, 7, 0, 2.9, 0.4, 2.9, { tile: plain, top: [3.8, 3.8], tone: () => 1.2 });
  y.box(c.stone, 0, 7.4, 0, 3.7, 0.35, 3.7, { tile: surface.rock });
  for (let k = 0; k < 4; k++)
    y.at(0, 0, 0, (k * Math.PI) / 2, () => {
      for (const s of [-1.35, -0.45, 0.45, 1.35])
        y.box(c.stone, s, 7.7, 1.62, 0.55, 0.75, 0.42, { tile: surface.rock });
      if (k % 2)
        casement(y, 0, 4.2, 1.52, 0.42, 1.05, { arch: 0.2, tint: c.glass, frame: iron, tile: plain });
      else banner(y, 0, 6.7, 1.58, 1.35, 2.2, c.cloth);
      y.at(1.7, 0, 1.7, 0, () => tusk(y, 0, 7.4, 0, 0.65, 0.65, 2.7));
      y.at(1.5, 0, 1.5, 0, () => tusk(y, 0.1, 4.2, 0.1, 0.75, 0.75, 1.5));
    });
  brazier(y, 0, 7.7, 0, 2);
  door(y, 0, 0, 1.95, 1.1, 1.5, { color: 0x4d2c26, frame: iron, frameTile: plain, trim: 0x8d7f86 });
}

// ——— Violet Reach: gilded observatories under bell-curved spires ———
const amethyst = 0xb04cff,
  orchid = 0xff7ce8,
  azure = 0x63b8ff;
function hoop(y, h, r, thick, color, tile, tilt = 0) {
  const ring = [];
  for (let k = 0; k <= 24; k++) {
    const a = (k * tau) / 24;
    ring.push([r * Math.cos(a), h + tilt * r * Math.sin(a), r * Math.sin(a), thick]);
  }
  y.sweep(ring, color, { tile, hint: [0, 1, 0] });
}
function violetHouse(y, n, o = {}) {
  const c = palettes[4],
    inn = o.kind === 'inn',
    r = inn ? 3 : 2.75,
    h = inn ? 3.6 : 3.1;
  y.drum(
    c.stone,
    0,
    0,
    [
      [-0.3, r + 0.55],
      [0.35, r + 0.35],
      [0.5, r],
    ],
    { sides: 8, across: 8, flat: true, tile: surface.wall },
  );
  y.drum(
    c.plaster,
    0,
    0,
    [
      [0.5, r],
      [h, r - 0.12],
    ],
    { sides: 8, across: 8, flat: true, tile: surface.plaster },
  );
  footings(y, r * 2 + 1, r * 2 + 1, 12);
  const eighth = tau / 8;
  for (let k = 0; k < 8; k++) {
    const a = k * eighth;
    y.at(0, 0, 0, a, () => {
      y.box(c.stone, 0, -0.2, r - 0.02, 0.62, h * 0.72, 0.8, {
        tile: surface.wall,
        cell: 1,
        top: [0.42, 0.34],
      });
      y.sweep(
        [
          [0, h * 0.7, r + 0.12, 0.16],
          [0, h, r + 0.02, 0.13],
          [0, h + 0.55, r + 0.35, 0.12],
        ],
        c.stone,
        { tile: surface.rock, hint: [1, 0, 0] },
      );
      y.part('gem', brass, 0, h * 0.72 + 0.1, r + 0.22, 0.26, 0.5, 0.26, 0, 0, 0, surface.gold);
    });
    const front = k === 0;
    y.at(0, 0, 0, a + eighth / 2, () => {
      const p = (r - 0.05) * Math.cos(eighth / 2);
      if (!front)
        casement(y, 0, 1.05, p + 0.05, 0.85, 1.05, {
          arch: 0.75,
          tint: k % 2 ? c.glass : 0xc77bff,
          frame: brass,
          tile: surface.gold,
        });
    });
  }
  // The octagon is turned so that one face, with the door, looks down the path.
  const flat = (r - 0.02) * Math.cos(eighth / 2);
  y.at(0, 0, 0, eighth / 2, () => {
    door(y, 0, 0.32, flat + 0.05, 1.25, 1.75, {
      color: 0x5b3a94,
      frame: brass,
      frameTile: surface.gold,
      trim: brass,
    });
    y.box(0xc4b8d6, 0, -0.1, flat + 0.6, 1.9, 0.42, 1, { tile: surface.rock });
    y.box(0xc4b8d6, 0, -0.1, flat + 1.2, 2.3, 0.22, 0.8, { tile: surface.rock });
    for (const s of [-1, 1]) lantern(y, s * 0.95, 2.62, flat + 0.6, 0.66, c.glass, c.light);
    for (const s of [-1, 1]) bracket(y, s * 0.95, 2.62, flat, 0.62);
    if (o.kind && o.kind !== 'home') sign(y, 1.15, h + 0.15, flat + 0.1, o.kind, 0x4a2a96);
  });
  y.drum(
    brass,
    0,
    0,
    [
      [h - 0.05, r + 0.02],
      [h + 0.02, r + 0.16],
      [h + 0.16, r + 0.16],
      [h + 0.18, r],
    ],
    { sides: 8, across: 8, tile: surface.gold },
  );
  const crown = h + (inn ? 7.4 : 6.2);
  spire(y, {
    from: h + 0.3,
    to: crown,
    r: r + 0.8,
    color: c.roof,
    sides: 18,
    rows: 13,
    bell: 1.8,
    moss: 0x7a4aa0,
    mossy: 0.3,
  });
  hoop(y, h + 0.36, r + 0.83, 0.055, brass, surface.gold);
  for (const v of [h + 2.5, h + 3.9]) hoop(y, v, v < h + 3 ? 1.62 : 1.02, 0.05, brass, surface.gold);
  // A little oriel with its own spire.
  y.at((n % 2 ? 1 : -1) * 1.75, 0, -1.1, 0, () => {
    y.drum(
      c.plaster,
      0,
      0,
      [
        [h + 0.4, 0.75],
        [h + 3.1, 0.72],
      ],
      { sides: 8, across: 4, tile: surface.plaster },
    );
    for (const a of [0.2, 2, -1.7])
      y.at(0, 0, 0, a, () =>
        casement(y, 0, h + 1.65, 0.7, 0.42, 0.72, {
          arch: 0.4,
          tint: c.glass,
          frame: brass,
          tile: surface.gold,
        }),
      );
    spire(y, {
      from: h + 2.95,
      to: h + 6.4,
      r: 1.2,
      color: c.roof,
      sides: 10,
      rows: 8,
      bell: 1.9,
      thick: 0.09,
    });
  });
  for (let k = 0; k < 4; k++) {
    const a = k * 1.57 + n;
    floater(
      y,
      (r + 1.1) * Math.cos(a),
      h + 2.6 + 0.8 * Math.sin(k * 2.4),
      (r + 1.1) * Math.sin(a),
      0.9 + 0.35 * (k % 2),
      [amethyst, orchid, azure][k % 3],
    );
  }
  y.at(0, 0, 0, 1.3 * (n % 2 ? 1 : -1), () => {
    crystal(y, 0, -0.1, r + 0.75, 1.35, amethyst, 0.16);
    crystal(y, 0.4, -0.1, r + 0.7, 0.8, orchid, -0.38);
    crystal(y, -0.4, -0.1, r + 0.85, 0.65, azure, 0.5);
  });
  ivy(y, 0.4, 0, r + 0.24, 1.5, 3, -1.2, [0x6b4aa8, 0x8f5fd0, 0x4a7a5a, 0xd57ae0]);
}
function violetTower(y) {
  const c = palettes[4];
  y.drum(
    c.stone,
    0,
    0,
    [
      [-0.3, 2.5],
      [0.8, 2.0],
      [1, 1.7],
      [5, 1.32],
      [9.4, 1.24],
    ],
    { sides: 12, across: 6, tile: surface.wall },
  );
  for (let k = 0; k < 6; k++)
    y.at(0, 0, 0, (k * tau) / 6, () =>
      y.sweep(
        [
          [0, -0.2, 2.75, 0.3],
          [0, 1.9, 2.05, 0.24],
          [0, 3.8, 1.5, 0.16],
          [0, 5.4, 1.42, 0.08],
        ],
        c.stone,
        { tile: surface.rock, hint: [1, 0, 0] },
      ),
    );
  for (const [h, r] of [
    [1, 1.86],
    [5, 1.42],
    [9.2, 1.34],
  ])
    y.drum(
      brass,
      0,
      0,
      [
        [h, r - 0.06],
        [h + 0.08, r + 0.06],
        [h + 0.22, r + 0.06],
        [h + 0.26, r - 0.08],
      ],
      { sides: 12, tile: surface.gold },
    );
  for (const [a, h] of [
    [0.1, 2.4],
    [2.2, 3.6],
    [-1.8, 3.2],
    [0.6, 6.2],
    [2.9, 6.9],
    [-1.2, 7.2],
  ])
    y.at(0, 0, 0, a, () =>
      casement(y, 0, h, 1.7 - h * 0.05, 0.5, 0.95, {
        arch: 0.5,
        tint: c.glass,
        frame: brass,
        tile: surface.gold,
      }),
    );
  // Open claws of gold hold the great crystal where a roof should be.
  y.drum(
    c.stone,
    0,
    0,
    [
      [9.4, 1.3],
      [10.3, 2.15],
      [10.6, 2.15],
      [10.61, 0],
    ],
    { sides: 12, across: 6, tile: surface.wall },
  );
  for (let k = 0; k < 6; k++)
    y.at(0, 0, 0, (k * tau) / 6 + 0.3, () => {
      y.sweep(
        [
          [0, 10.4, 1.9, 0.2],
          [0, 11.9, 2.4, 0.17],
          [0, 13.6, 2, 0.12],
          [0, 14.9, 1.1, 0.05],
          [0, 15.3, 0.9, 0.01],
        ],
        brass,
        { sides: 6, tile: surface.gold, hint: [1, 0, 0] },
      );
      y.part('gem', orchid, 0, 11.9, 2.6, 0.24, 0.5, 0.24, 0, 0, 0, glow);
    });
  floater(y, 0, 12.9, 0, 3.7, amethyst);
  for (let k = 0; k < 5; k++)
    floater(
      y,
      2.9 * Math.cos(k * 1.26),
      13 + 0.7 * Math.sin(k * 2.2),
      2.9 * Math.sin(k * 1.26),
      0.75,
      k % 2 ? orchid : azure,
    );
  hoop(y, 12.7, 3.05, 0.05, brass, surface.gold, 0.22);
  y.light(0, 12.9, 0, 0xc070ff);
  y.at(0, 0, 0, 0.75, () => banner(y, 0, 8.9, 1.42, 1.15, 3.2, c.cloth));
  y.at(0, 0, 0, 0.1, () =>
    door(y, 0, 0, 2.12, 1.05, 1.5, { color: 0x5b3a94, frame: brass, frameTile: surface.gold }),
  );
}

// ——— Frostcrown: dwarf halls of cut granite shouldering the snow ———
function rail(y, w, h, z, tall = 0.36) {
  // A frieze of gold chevrons on dark stone.
  y.box(0x4a5a74, 0, h, z, w, tall, 0.16, { tile: surface.rock });
  const n = Math.round(w / 0.42);
  for (let k = 0; k < n; k++) {
    const x = ((k + 0.5) / n - 0.5) * w;
    for (const s of [-1, 1])
      y.strut(
        [x + s * 0.17, h + 0.06, z + 0.09],
        [x, h + tall - 0.06, z + 0.09],
        0.055,
        0.05,
        brass,
        surface.gold,
      );
  }
}
function frostHouse(y, n, o = {}) {
  const c = palettes[5],
    inn = o.kind === 'inn',
    w = 5.8,
    d = 5,
    h = inn ? 3.3 : 2.8;
  y.box(c.stone, 0, -0.3, 0, w + 0.6, h + 0.3, d + 0.5, { tile: surface.wall, top: [w, d], cell: 1.9 });
  footings(y, w + 1, d + 1, 14);
  for (let k = 0; k < 14; k++) {
    const t = (k / 14) * tau;
    if (Math.sin(t) > 0 && Math.abs(Math.cos(t)) < 0.45) continue;
    y.part(
      'ball',
      snow,
      Math.cos(t) * (w / 2 + 0.45),
      0.05,
      Math.sin(t) * (d / 2 + 0.5),
      1.3,
      0.5,
      0.9,
      0,
      k,
      0,
      plain,
    );
  }
  const ridge = h + (inn ? 4.4 : 3.9);
  const roof = gable(y, {
    half: w / 2 + 0.95,
    len: d + 1.9,
    eave: h - 0.55,
    ridge,
    color: c.roof,
    trim: 0x5a4034,
    cols: 10,
    rows: 7,
    sway: 0.18,
    kick: 0.3,
    prow: 0.1,
    bare: true,
    snow: 0.42,
  });
  const face = d / 2 + 0.1;
  for (const s of [-1, 1]) pediment(y, roof, s * (d / 2 + 0.02), s, h - 0.05, c.stone, surface.wall, 0.75);
  for (const s of [-1, 1])
    icicles(
      y,
      (t) => {
        const p = roof.slope(s)(t, 0.01);
        return [p[0], p[1] - 0.05, p[2]];
      },
      13,
    );
  // Beast-headed prows guard the gables.
  for (const e of [-1, 1])
    y.at(0, ridge - 0.12, e * ((d + 1.9) / 2) * 1.08, e < 0 ? Math.PI : 0, () => {
      y.sweep(
        [
          [0, -0.3, -0.7, 0.24],
          [0, 0.1, 0.1, 0.24],
          [0, 0.55, 0.5, 0.22],
          [0, 0.85, 0.95, 0.17],
          [0, 0.72, 1.35, 0.1],
        ],
        0x795336,
        { tile: surface.wood, hint: [1, 0, 0] },
      );
      for (const s of [-1, 1]) {
        y.sweep(
          [
            [s * 0.16, 0.95, 0.62, 0.1],
            [s * 0.42, 1.1, 0.36, 0.085],
            [s * 0.55, 0.82, 0.12, 0.06],
            [s * 0.6, 0.62, 0.42, 0.012],
          ],
          brass,
          { sides: 6, tile: surface.gold },
        );
        y.part('gem', 0xffb04e, s * 0.17, 0.85, 0.92, 0.1, 0.12, 0.12, 0, 0, 0, glow);
      }
    });
  // Four squat columns carry a carved lintel over the hearth door.
  for (const x of [-2.55, -1.25, 1.25, 2.55]) {
    y.box(c.stone, x, -0.2, face + 0.28, 0.95, 0.55, 0.95, { tile: surface.rock });
    y.drum(
      c.stone,
      x,
      face + 0.28,
      [
        [0.35, 0.36],
        [h - 0.6, 0.31],
      ],
      { sides: 8, across: 4, tile: surface.wall },
    );
    for (const k of [0.42, h - 0.78])
      y.drum(
        brass,
        x,
        face + 0.28,
        [
          [k, 0.38],
          [k + 0.17, 0.38],
        ],
        { sides: 8, tile: surface.gold },
      );
    y.box(c.stone, x, h - 0.62, face + 0.28, 0.7, 0.4, 0.7, { tile: surface.rock, top: [1, 0.95] });
  }
  y.box(c.stone, 0, h - 0.22, face + 0.28, 6.2, 0.5, 0.95, { tile: surface.rock, cell: 1.6 });
  rail(y, 5.9, h - 0.16, face + 0.72);
  y.sheet(
    (u, v) => [(u - 0.5) * 6.3, h + 0.3 + 0.2 * Math.sin(v * Math.PI), face + 0.85 - v * 0.75],
    snow,
    plain,
    { sub: [12, 3], tone: (u, v) => 0.85 + 0.2 * v },
  );
  icicles(y, (t) => [(t - 0.5) * 6, h - 0.2, face + 0.7], 9, 0.45);
  door(y, 0, 0.1, face + 0.02, 1.6, 1.55, {
    color: 0x9a6232,
    frame: 0x4a5a74,
    frameTile: surface.rock,
    trim: brass,
  });
  y.box(0xb7c3d2, 0, -0.1, face + 0.9, 2.1, 0.24, 1.1, { tile: surface.rock });
  for (const s of [-1, 1]) {
    casement(y, s * 1.9, 0.95, face - 0.03, 0.66, 0.95, {
      arch: 0.12,
      tint: c.glass,
      frame: 0x4a5a74,
      tile: surface.rock,
    });
    y.at(0, 0, 0, (s * Math.PI) / 2, () => {
      rail(y, d - 0.3, h * 0.66, w / 2 + 0.12);
      for (const q of [-1.2, 1.2])
        casement(y, q, 0.75, w / 2 + 0.16, 0.6, 0.8, {
          arch: 0.1,
          tint: c.glass,
          frame: 0x4a5a74,
          tile: surface.rock,
        });
    });
  }
  casement(y, 0, h + 0.75, face, 0.9, 0.7, { arch: 0.4, tint: c.glass, frame: 0x4a5a74, tile: surface.rock });
  for (const s of [-1, 1])
    y.sweep(
      [
        [s * 1.8, h + 0.4, face, 0.09],
        [s * 0.95, h + 1.7, face, 0.09],
        [0, h + 2.6, face, 0.09],
      ],
      brass,
      { tile: surface.gold },
    );
  chimney(y, (n % 2 ? -1 : 1) * 1.7, -1, h + 0.6, ridge + 0.6, c.stone, 0, 1);
  if (o.kind && o.kind !== 'home') sign(y, (n % 2 ? 1 : -1) * 2.6, h - 0.55, face + 0.62, o.kind, 0x1f4f86);
  brazier(y, (n % 2 ? -1 : 1) * 1.7, 0, face + 1.35, 0.8);
  barrel(y, (n % 2 ? 1 : -1) * 2.1, 0, face + 1.15, 0.95);
}
function frostTower(y) {
  const c = palettes[5];
  y.box(c.stone, 0, -0.3, 0, 4, 8.3, 4, { tile: surface.wall, top: [2.9, 2.9], cell: 1.9 });
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      y.sweep(
        [
          [a * 1.95, -0.2, b * 1.95, 0.36],
          [a * 1.42, 8.1, b * 1.42, 0.27],
        ],
        c.stone,
        { tile: surface.rock },
      );
  for (let k = 0; k < 4; k++)
    y.at(0, 0, 0, (k * Math.PI) / 2, () => {
      rail(y, 3.5, 1.3, 1.9);
      rail(y, 2.9, 5.5, 1.62);
      if (k)
        casement(y, 0, 3, 1.76, 0.62, 1.15, {
          arch: 0.15,
          tint: c.glass,
          frame: 0x4a5a74,
          tile: surface.rock,
        });
      casement(y, 0, 6.3, 1.56, 0.62, 0.95, {
        arch: 0.15,
        tint: c.glass,
        frame: 0x4a5a74,
        tile: surface.rock,
      });
      icicles(y, (t) => [(t - 0.5) * 3.8, 7.98, 1.95], 6, 0.7);
      if (k === 0) banner(y, 0, 5.35, 1.78, 1.2, 2.3, c.cloth);
    });
  y.box(c.stone, 0, 8, 0, 4, 0.45, 4, { tile: surface.rock });
  y.box(snow, 0, 8.4, 0, 3.95, 0.18, 3.95, { tile: plain, top: [3.6, 3.6] });
  y.at(0, 0, 0, Math.PI / 4, () =>
    spire(y, { from: 8.5, to: 13, r: 2.35, color: c.roof, sides: 12, rows: 7, snow: true }),
  );
  door(y, 0, 0, 1.98, 1.1, 1.35, { color: 0x9a6232, frame: 0x4a5a74, frameTile: surface.rock, trim: brass });
}

export const houses = [hearthHouse, amberHouse, fenHouse, ashHouse, violetHouse, frostHouse];
export const towers = [
  hearthTower,
  (y, n) => (n ? lookout(y) : windmill(y)),
  fenTower,
  ashTower,
  violetTower,
  frostTower,
];

// The town gate stands on the two round footings at x = ±4.1.
export function gatehouse(y, id) {
  const c = palettes[id];
  for (const s of [-1, 1])
    y.at(s * 4.1, 0, 0, 0, () => {
      y.box(c.stone, 0, -0.3, 0, 2.3, 1.5, 2.6, { tile: surface.wall, top: [1.75, 2.05], cell: 1.3 });
      y.box(c.stone, 0, 1.2, 0, 1.65, 4.5, 1.95, { tile: surface.wall, top: [1.5, 1.8], cell: 1.5 });
      y.box(0xb7aca4, 0, 1.1, 0, 1.95, 0.24, 2.25, { tile: surface.rock });
      for (const q of [-1, 1])
        for (const e of [-1, 1])
          y.box(c.stone, q * 0.72, 5.2, e * 0.86, 0.34, 0.55, 0.34, {
            tile: surface.rock,
            top: [0.62, 0.62],
          });
      y.box(0xb7aca4, 0, 5.7, 0, 2.3, 0.3, 2.6, { tile: surface.rock });
      for (const e of [-1, 1])
        y.at(0, 0, 0, e < 0 ? Math.PI : 0, () => banner(y, 0, 5.1, 1.04, 1.15, 3, c.cloth));
      if (id === 3) {
        for (const q of [-1, 1])
          for (const e of [-1, 1])
            y.sweep(
              [
                [q * 0.85, 5.9, e * 1, 0.2],
                [q * 1.05, 6.8, e * 1.2, 0.13],
                [q * 0.8, 7.7, e * 1, 0.01],
              ],
              iron,
              { sides: 6, tile: plain },
            );
        brazier(y, 0, 5.95, 0, 1.25);
      } else {
        y.at(0, 0, 0, Math.PI / 4, () =>
          spire(y, {
            from: 5.85,
            to: id === 5 ? 8.6 : 9.6,
            r: 1.95,
            color: c.roof,
            sides: id === 2 ? 24 : 12,
            rows: 8,
            snow: id === 5,
            tile: id === 2 ? surface.hair : surface.roof,
          }),
        );
        const mast = id === 5 ? 9.7 : 10.7;
        pennant(y, 0.03, mast + 0.6, 0, 1.6, c.cloth);
        y.sweep(
          [
            [0, mast, 0, 0.035],
            [0, mast + 0.7, 0, 0.03],
          ],
          brass,
          { tile: plain },
        );
      }
      if (id !== 3)
        ivy(
          y,
          s * 0.2,
          0,
          1.12,
          1.5,
          3.6,
          0,
          id === 1 ? [0xc9561f, 0xe08a2a, 0x9c3a1c] : id === 5 ? [0xdcecff, 0xb9d5f0, 0xcfe2ee] : undefined,
        );
      footings(y, 2.6, 2.9, 11);
    });
  // Wedge-shaped stones spring from pier to pier.
  const n = 11;
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) / n - 0.5) * Math.PI * 0.96;
    const key = k === (n - 1) / 2;
    y.at(
      3.3 * Math.sin(a),
      3.6 + 2.35 * Math.cos(a),
      0,
      0,
      () => {
        y.box(key ? 0xb7aca4 : c.stone, 0, -0.45, 0, key ? 0.8 : 0.72, key ? 1.35 : 1.02, key ? 1.75 : 1.45, {
          tile: surface.rock,
          cell: 2,
          top: [key ? 1.1 : 0.98, key ? 1.75 : 1.45],
        });
      },
      1,
      0,
      -a,
    );
  }
  for (const s of [-1, 1]) {
    y.sweep(
      [
        [s * 3.2, 5.62, 0, 0.2],
        [s * 1.7, 6.5, 0, 0.2],
        [0, 6.95, 0, 0.2],
      ],
      id === 5 ? snow : c.roof,
      { tile: id === 5 ? plain : surface.roof, squash: 3.4 },
    );
    for (const e of [-1, 1]) {
      y.at(0, 0, 0, e < 0 ? Math.PI : 0, () => {
        bracket(y, s * 2.72, 4.35, 0.55, 0.62);
        lantern(y, s * 2.72, 4.35, 1.14, 1.05, c.glass, c.light);
      });
    }
  }
  // A gilded sun marks the keystone on both faces.
  for (const e of [-1, 1])
    y.at(0, 6.05, e * 0.9, e < 0 ? Math.PI : 0, () => {
      y.sheet(
        (u, v) => [0.78 * v * Math.sin(-u * tau), 0.78 * v * Math.cos(-u * tau), 0.06],
        c.cloth,
        surface.fabric,
        { sub: [14, 1], flip: true },
      );
      const rim = [];
      for (let k = 0; k <= 14; k++)
        rim.push([0.8 * Math.cos((k * tau) / 14), 0.8 * Math.sin((k * tau) / 14), 0.06, 0.08]);
      y.sweep(rim, brass, { tile: surface.gold });
      for (let k = 0; k < 8; k++) {
        const a = (k * tau) / 8;
        y.part(
          'gem',
          brass,
          0.44 * Math.sin(a),
          0.44 * Math.cos(a),
          0.1,
          0.13,
          k % 2 ? 0.34 : 0.5,
          0.1,
          0,
          0,
          -a,
          surface.gold,
        );
      }
      y.part('gem', c.glass, 0, 0, 0.12, 0.36, 0.44, 0.24, 0, 0, 0, glow);
    });
}
export { spire, footings, icicles, tusk, hoop, rail };
