// The parts that all six building traditions share: their colours, roofs, chimneys, corners and frames.
import { surface } from './paint.js';
import { ink, plain, snowy } from './masonry.js';

const tau = Math.PI * 2;
const { oak, iron, brass } = ink;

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
export function gable(y, o) {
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
    y.sheet(slope(s, -0.1), trim, surface.wood, {
      across: 3,
      rise: 2,
      sub: [3, rows > 10 ? 5 : 2],
      flip: s < 0,
      tone: () => 0.6,
      list: y.under,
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
    if (o.snow && y.wintry) snowcap(y, slope(s, 0.1), s > 0, o.snow, s, rows > 10 ? 4 : 2);
  }
  const spine = [];
  for (let k = 0; k <= 8; k++) {
    const p = slope(1, 0.12)(k / 8, 1);
    spine.push([p[0], p[1], p[2], 0.15]);
  }
  y.sweep(spine, color, { tile: surface.roof });
  // The wind leaves only tufts along the ridge.
  if (o.snow && y.wintry)
    for (const k of [0.08, 0.22, 0.45, 0.62, 0.9]) {
      const p = slope(1, 0.2)(k, 1);
      y.part('drift', 0xffffff, p[0], p[1], p[2], 0.6, 0.3, len * 0.16, 0, 0, 0, snowy);
    }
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
// Snow lies on a roof in quilts that have slid at different times. Between them, along the wind-swept ridge
// and in bites at the eaves the shingles show. Each quilt is thick, combed by the wind, and thins out to a
// round edge.
function snowcap(y, fn, flip, depth, seed, wide) {
  const wave = (a, b = 0) => Math.sin(a * 5.1 + seed * 2 + b) + 0.6 * Math.sin(a * 11.7 + b * 3 + seed);
  let from = -0.01;
  for (let n = 0; n < wide; n++) {
    const to = n === wide - 1 ? 1.01 : (n + 1 + 0.26 * wave(n, 2)) / wide,
      low = 0.05 + 0.05 * (wave(n, 4) + 1),
      high = 0.95 - 0.06 * (wave(n, 7) + 1),
      left = from + 0.004,
      // Some have run into their neighbour, others have left a wide lane bare.
      span = to - from - (n % 2 ? 0.006 : 0.05);
    from = to;
    const spread = (s, t) => {
      // Round corners: the lower and the upper edge draw in towards both ends.
      const end = Math.abs(2 * s - 1) ** 5,
        lo = low + 0.2 * end + 0.035 * wave(s * 2.3 * span * wide, n) * (1 - end),
        hi = high - 0.12 * end - 0.03 * wave(s * 2.9 * span * wide, n + 5);
      return [left + span * s, Math.max(0.01, lo + (hi - lo) * t)];
    };
    const thick = (s, t) => {
      const rim = Math.min(s, 1 - s) * span * wide * 5,
        foot = t * 6,
        head = (1 - t) * 2.6,
        edge = Math.min(1, Math.max(0, Math.min(rim, foot, head)));
      return Math.sqrt(1 - (1 - edge) ** 2) * (
        0.86 + 0.16 * wave(s * 3.1 + t, n) + 0.13 * Math.sin(t * 13 - s * 7 + n) + 0.3 * (1 - t) ** 3
      );
    };
    const top = (s, t) => {
      const p = fn(...spread(s, t));
      return [p[0], p[1] - 0.06 + depth * thick(s, t), p[2]];
    };
    y.sheet(top, 0xffffff, snowy, {
      across: 3,
      rise: 2,
      sub: [Math.max(3, Math.round(((y.still ? 9 : 12) * span * wide) / 3)), y.still ? 3 : 4],
      flip,
      // Blue in the hollows and where the quilt bends down to its rim.
      tone: (s, t) => 0.36 + 0.62 * Math.min(1, thick(s, t)) + 0.1 * Math.sin(t * 13 - s * 7 + n),
    });
  }
}
export function icicles(y, fn, count, long = 0.7) {
  if (!y.wintry) return;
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
// The wall under a roof: as wide as the house, which lies `inset` inside the eaves, until the slopes close
// in.
export function pediment(y, roof, z, d, from, color, tile, inset = 0.25) {
  const widest = roof.at(0)[0] - inset,
    // From afar no beam covers the seam between the two walls.
    foot = from - (y.still ? 0.3 : 0);
  y.sheet(
    (u, v) => {
      const p = roof.at(v * 0.97);
      return [d * (2 * u - 1) * Math.max(0, Math.min(widest, p[0] - 0.12)), Math.max(foot, p[1] - 0.1), z];
    },
    color,
    tile,
    { across: 2, rise: 2, sub: [1, 5] },
  );
}
export function chimney(y, x, z, from, to, color, lean = 0.05, hat = 0) {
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
      if (hat) y.part('drift', 0xffffff, 0.03, h + 0.26, 0, 1.1, 0.3, 1, 0, 0, 0, snowy);
      y.smoke(0, h + 0.7, 0);
    },
    1,
    0,
    lean,
  );
}
// Rounded cornerstones, alternately long and short.
export function quoins(y, w, d, h, color, from = 0) {
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      for (let k = 0; from + k * 0.42 < h - 0.2; k++) {
        const long = k % 2,
          // In a village they follow the wall, which leans inwards.
          lean = y.still ? 0.07 * k : 0;
        y.part(
          'beam',
          k % 3 ? color : 0xb7aca4,
          a * (w / 2 - lean - (long ? 0.14 : 0.04)),
          from + 0.2 + k * 0.42,
          b * (d / 2 - lean - (long ? 0.04 : 0.14)),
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
export function footings(y, w, d, count = 16) {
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
export function framing(y, w, from, h, z, yaw, color, pattern = 0) {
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
// Conical hat of slate with a flared brim.
export function spire(y, o) {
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
  if (o.snow && y.wintry) {
    y.sheet(
      (u, v) => {
        const p = fn(u, 0.12 + 0.06 * Math.sin(u * tau * 4) + v * 0.86);
        return [p[0] * 1.12, p[1] + 0.16, p[2] * 1.12];
      },
      0xffffff,
      snowy,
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
// ——— Amberwood: log lodges under roofs that nearly touch the leaf litter ———
export function logwall(y, w, h, from, z, yaw, color) {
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
// ——— The Ash March: battered iron forts beneath red war banners ———
export function plates(y, w, h, z, yaw, rows = [0.25, 0.75]) {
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
export function tusk(y, x, h, z, dx, dz, tall, color = iron) {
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
export function hoop(y, h, r, thick, color, tile, tilt = 0) {
  const ring = [];
  for (let k = 0; k <= 24; k++) {
    const a = (k * tau) / 24;
    ring.push([r * Math.cos(a), h + tilt * r * Math.sin(a), r * Math.sin(a), thick]);
  }
  y.sweep(ring, color, { tile, hint: [0, 1, 0] });
}
