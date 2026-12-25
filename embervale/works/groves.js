// Trees that belong to one kind of land, and the young ones that no two of look alike. Most of them wear a
// coat (tables/coats.js), so the leaves here are green and the coat makes them blossom, burn or shine.
import * as T from '../lib/three.module.min.js';
import { random } from '../realm.js';
import { surface } from '../paint.js';
import { prop } from '../models.js';
import { sprite } from '../foliage.js';
import { bough, golden, limb, tau } from '../timber.js';
import { brush, curtain, puff, stage, white } from '../leafcraft.js';
import { farBark, hue, tree, wood } from './growth.js';

const { lerp } = T.MathUtils;

// A tree of one or several bent stems. `stems` are [four knots, thickness at the foot, at the end]; `puffs`
// are clouds of leaves, each on its own bough from stem `on` at `at` (0 foot, 1 end). `roots` is how many
// there are and how far they reach, and `legs` lifts the whole tree above the water on them.
function stemmed(key, seed, plan) {
  const { bark, stems, puffs, leaf = sprite.oak, tint = white, under, accent, roots = [5, 2.4], sides = 10,
    fringe, lush = 1, twigs, legs } = plan,
    lines = stems.map(([knots, thick, thin], k) =>
      bough(knots, thick, thin, 8, random(seed + k), [0.72, 1.02])),
    base = puffs.reduce((m, q) => Math.min(m, q.y - q.r), 99),
    top = puffs.reduce((m, q) => Math.max(m, q.y + q.r), 0),
    thickest = stems[0][1];
  const armOf = (q, steps) => {
    const line = lines[q.on ?? 0],
      s = Math.min(0.98, q.at ?? 0.8) * 8,
      i = Math.min(7, Math.floor(s)),
      [x, y, z, r] = line[i].map((v, k) => lerp(v, line[i + 1][k], s - i)),
      to = [q.x * 0.94, q.y - q.r * 0.25, q.z * 0.94],
      flat = Math.hypot(to[0] - x, to[2] - z);
    return bough([[x, y, z], [lerp(x, to[0], 0.3), y + 0.3 * (to[1] - y) + (q.sink ?? 0) * flat,
      lerp(z, to[2], 0.3)], [lerp(x, to[0], 0.75), lerp(y, to[1], 0.6) + (q.sink ?? 0) * flat,
      lerp(z, to[2], 0.75)], to], r * 0.62, 0.03, steps, random(seed + 40 + Math.round(q.x * 9)), [0.74,
          0.95]);
  };
  const feet = Array.from({ length: roots[0] }, (_, i) => {
    const a = (i * tau) / roots[0] + ((i * 7) % 5) * 0.13 + seed,
      [x, , z] = lines[0][0],
      d = roots[1] * (0.8 + ((i * 3) % 4) * 0.13),
      c = Math.cos(a),
      s = Math.sin(a);
    return legs
      ? [[x + c * 0.1, legs * 1.45, z + s * 0.1, thickest * 0.42, 0.8],
        [x + c * d * 0.4, legs * 1.2, z + s * d * 0.4, thickest * 0.4, 0.86],
        [x + c * d * 0.72, legs * 0.72, z + s * d * 0.72, thickest * 0.33, 0.8],
        [x + c * d * 0.95, 0.1, z + s * d * 0.95, thickest * 0.27, 0.66],
        [x + c * d * 1.02, -0.8, z + s * d * 1.02, thickest * 0.25, 0.5]]
      : [[x, thickest * 1.5, z, thickest * 0.55, 0.8],
        [x + c * d * 0.45, thickest * 0.62, z + s * d * 0.45, thickest * 0.4, 0.8],
        [x + c * d, -0.12, z + s * d, thickest * 0.18, 0.7]];
  });
  return tree(key, 'first', {
    timber(p, few) {
      const plain = few(10) < 10,
        thin = (path) => (plain ? path.filter((_, i) => i % 2 === 0) : path);
      for (const line of lines) {
        const [x, y, z, r] = line[0];
        const foot = legs ? [] : [[x, y - 0.6, z, r * 1.25, 0.6]];
        wood(p, limb([...foot, ...thin(line)], few(sides)), bark);
      }
      for (const path of feet) wood(p, limb(path, few(7)), bark);
      for (const q of puffs) if (!q.bare) wood(p, limb(armOf(q, plain ? 3 : 6), few(6)), bark);
    },
    leaves(s) {
      const rand = random(seed + 3),
        far = s.stage === stage.far;
      for (const q of puffs) {
        if (twigs) brush(s, rand, [q.x, q.y, q.z], hue(...twigs), far ? 2 : 4);
        else puff(s, rand, { ...q, cut: leaf, tint, under, base: base - 0.6, top, blend: accent,
          count: Math.round((q.r > 1 ? 20 : 13) * lush) });
        if (fringe && !q.stray) curtain(s, rand, { ...fringe, x: q.x, y: q.y, z: q.z, r: q.r, under });
      }
      if (!far) return;
      const dye = farBark(bark);
      for (const line of lines)
        s.stem([[line[0][0], line[0][1] - 0.6, line[0][2], line[0][3] * 1.3, 0.6],
          ...[0, 3, 6, 8].map((k) => line[k])], 5, sprite.bark, dye);
      if (legs) for (const path of feet) s.stem([0, 2, 4].map((k) => path[k]), 3, sprite.bark, dye);
      for (const q of puffs) if (!q.bare && !q.stray) s.stem(armOf(q, 2), 3, sprite.bark, dye);
    },
  });
}

// Flat roofs of leaves on boughs that open like the ribs of an umbrella.
const roofs = [
  ...Array.from({ length: 8 }, (_, i) => {
    const a = i * 0.785 + 0.2;
    return { x: 0.5 + Math.cos(a) * 3.6, y: 6.7 + 0.3 * Math.sin(i * 2.3), z: Math.sin(a) * 3.3, r: 1.45,
      flat: 0.4, on: i % 3, at: 0.72 + 0.08 * (i % 3), sink: -0.02 };
  }),
  ...Array.from({ length: 5 }, (_, i) => ({ x: 0.5 + Math.cos(i * 1.257) * 1.6, y: 7.3,
    z: Math.sin(i * 1.257) * 1.5, r: 1.6, flat: 0.42, on: i % 3, at: 0.96, bare: i > 2 })),
  { x: -3.3, y: 5.1, z: 1.4, r: 1.1, flat: 0.42, on: 1, at: 0.55 },
  { x: -4.1, y: 5.3, z: 0.4, r: 0.85, flat: 0.42, on: 1, at: 0.6, bare: true },
];
// Clouds that lie one above the other on wide, low boughs.
const clouds = [
  ...Array.from({ length: 7 }, (_, i) => {
    const a = i * 0.898;
    return { x: Math.cos(a) * 3.7, y: 3.9 + 0.55 * Math.sin(i * 1.9), z: Math.sin(a) * 3.5, r: 1.42,
      flat: 0.66, on: i % 3, at: 0.5 + 0.1 * (i % 3), sink: 0.05 };
  }),
  ...Array.from({ length: 6 }, (_, i) => {
    const a = i * 1.047 + 0.5;
    return { x: Math.cos(a) * 2.2, y: 5.6 + 0.4 * Math.sin(i * 2.7), z: Math.sin(a) * 2.1, r: 1.5, flat: 0.7,
      on: i % 3, at: 0.8 };
  }),
  { x: 0.4, y: 7, z: 0.2, r: 1.5, flat: 0.75, on: 0, at: 0.98 },
  { x: -0.9, y: 6.7, z: -0.8, r: 1.2, flat: 0.75, on: 1, at: 0.98, bare: true },
  ...Array.from({ length: 6 }, (_, i) => ({ x: Math.cos(i * 2.4) * 4.7, y: 3.5 + (i % 3) * 0.8,
    z: Math.sin(i * 2.4) * 4.5, r: 0.72, flat: 0.7, on: i % 3, at: 0.62, stray: true })),
];
const spread = (count, x, z, low, high, wide, r, on) => Array.from({ length: count }, (_, i) => {
  const t = i / (count - 1),
    a = i * golden + on,
    d = wide * (1 - 0.55 * t) * (0.8 + 0.3 * ((i * 5) % 3) / 2);
  return { x: x * (0.45 + 0.6 * t) + Math.cos(a) * d, y: lerp(low, high, t), z: z * (0.45 + 0.6 * t) +
    Math.sin(a) * d, r: r * (1 - 0.22 * t) * (0.88 + 0.24 * ((i * 7) % 4) / 3), on, at: 0.42 + 0.55 * t };
});
const birchen = { bark: 0xe6dccb, tint: hue(1.36, 1.3, 0.78), under: hue(0.5, 0.52, 0.28),
  accent: [sprite.birch, 0.12] };

export const groves = {
  umbrella: stemmed('umbrella', 1021, {
    bark: 0x7c5a42, puffs: roofs, lush: 1.1, roots: [6, 2.2], tint: hue(1.05, 1.02, 0.8),
    stems: [
      [[[0, -0.1, 0], [0.3, 1.6, 0], [0.7, 2.6, 0.5], [2.2, 6.3, 1.2]], 0.5, 0.12],
      [[[0, 1.2, 0], [-0.2, 2.2, 0.1], [-1.2, 3.4, 0.4], [-1.5, 6.4, -0.6]], 0.34, 0.1],
      [[[0.1, 1.6, 0], [0.4, 2.6, -0.2], [0.8, 3.6, -1.2], [0.9, 6.6, -1.7]], 0.32, 0.1],
    ],
  }),
  cherry: stemmed('cherry', 1033, {
    bark: 0x6a4438, puffs: clouds, roots: [6, 2.6], under: hue(0.6, 0.46, 0.56),
    stems: [
      [[[0, -0.1, 0], [0.25, 1.2, 0.1], [0.2, 2.2, 0.6], [1.4, 5.6, 1.1]], 0.58, 0.12],
      [[[0, 1, 0], [-0.3, 1.8, 0], [-1.3, 2.7, -0.2], [-1.6, 5.6, -0.6]], 0.4, 0.1],
      [[[0.1, 1.3, 0], [0.5, 2, -0.3], [1, 2.8, -1.2], [0.8, 5.3, -1.7]], 0.36, 0.1],
    ],
  }),
  fen: stemmed('fen', 1049, {
    bark: 0x6c5c4c, legs: 1.7, roots: [7, 2], tint: hue(0.74, 0.96, 0.7), under: hue(0.4, 0.5, 0.36),
    fringe: { cut: sprite.moss, length: 2.7, count: 3, tint: hue(1.1, 1.25, 0.8) },
    stems: [
      [[[0, 1.4, 0], [0.2, 3.2, 0.1], [-0.5, 5, 0.4], [0.4, 9, 0.2]], 0.46, 0.14],
      [[[-0.1, 4, 0.1], [-0.8, 5, 0.2], [-1.9, 5.8, 0.6], [-2.5, 7.4, 0.8]], 0.24, 0.08],
    ],
    puffs: [
      { x: -3, y: 7.4, z: 1, r: 1.35, flat: 0.55, on: 1, at: 0.98 },
      { x: 2.6, y: 7.1, z: -0.8, r: 1.5, flat: 0.55, at: 0.55, sink: -0.06 },
      { x: -0.8, y: 7.9, z: -2.6, r: 1.4, flat: 0.55, at: 0.66 },
      { x: 1.1, y: 8.5, z: 2.4, r: 1.45, flat: 0.55, at: 0.72 },
      { x: -1.7, y: 9.3, z: 0.4, r: 1.35, flat: 0.6, at: 0.88 },
      { x: 1.5, y: 9.9, z: -0.3, r: 1.5, flat: 0.6, at: 0.95 },
      { x: 0.1, y: 10.7, z: 0.4, r: 1.35, flat: 0.65, at: 0.98 },
      { x: 3.6, y: 6.6, z: 0.5, r: 0.8, flat: 0.6, at: 0.52, bare: true, stray: true },
    ],
  }),
  // Two stems from one root that lean away from each other.
  twin: stemmed('twin', 1061, {
    ...birchen, roots: [5, 1.3],
    stems: [
      [[[0.12, -0.1, 0], [0.5, 2.4, 0.1], [0.8, 5, 0.6], [2.3, 8.4, 0.7]], 0.22, 0.06],
      [[[-0.1, 0, 0], [-0.6, 2, -0.1], [-1.5, 3.8, -0.3], [-1.9, 6.4, -0.9]], 0.18, 0.05],
      [[[-0.7, 2.4, 0], [-1.2, 3, 0.5], [-1.5, 3.7, 1.1], [-1.6, 4.9, 1.7]], 0.09, 0.04],
    ],
    puffs: [...spread(8, 2.1, 0.6, 3.7, 9, 1.45, 1.16, 0), ...spread(6, -2, -0.8, 3, 7, 1.2, 1.02, 1),
      { x: -1.6, y: 5.1, z: 1.9, r: 0.95, on: 2, at: 0.98 }, { x: 0.3, y: 5.9, z: -0.4, r: 0.9, at: 0.6 }],
  }),
  // One that has always had the wind on the same cheek.
  wind: stemmed('wind', 1073, {
    ...birchen, roots: [5, 1.4],
    stems: [
      [[[-0.3, -0.1, 0], [-0.7, 2.4, 0.1], [0.1, 4.4, 0.1], [3, 6.8, 0.2]], 0.25, 0.05],
      [[[-0.4, 2.2, 0], [-0.2, 3, -0.5], [0.7, 3.5, -0.9], [2, 4, -1.1]], 0.1, 0.04],
    ],
    puffs: [{ x: 0.5, y: 5.3, z: 0.5, r: 1.05, at: 0.6 }, { x: 1.5, y: 6.1, z: -0.6, r: 1.12, at: 0.72 },
      { x: 2.5, y: 6.7, z: 0.5, r: 1.15, at: 0.86 }, { x: 3.6, y: 7, z: -0.1, r: 1, at: 0.98 },
      { x: 4.5, y: 6.9, z: 0.4, r: 0.72, at: 0.99, bare: true, stray: true },
      { x: 1.9, y: 5, z: 0.9, r: 0.92, at: 0.66 }, { x: 3.1, y: 5.8, z: -0.8, r: 0.86, at: 0.86 },
      { x: 2.2, y: 4.2, z: -1.2, r: 0.95, on: 1, at: 0.98 },
      { x: 3.1, y: 4.3, z: -1, r: 0.66, on: 1, at: 0.98, bare: true, stray: true },
      { x: 0.7, y: 3.8, z: -0.9, r: 0.72, on: 1, at: 0.6 }],
  }),
  // Bare, black and older than the country: a hand out of the earth.
  claw: stemmed('claw', 1087, {
    bark: 0x7a6458, roots: [7, 2.9], twigs: [0.62, 0.52, 0.5], sides: 12,
    stems: [
      [[[0, -0.1, 0], [0.7, 1.6, 0.2], [-0.7, 3, 0.4], [0.5, 7.6, 0.6]], 0.6, 0.07],
      [[[0.1, 1.9, 0.1], [0.9, 2.5, -0.4], [2.7, 3.2, -1], [2.5, 6.5, -1.5]], 0.32, 0.04],
      [[[-0.1, 2.6, 0.3], [-1, 3, 0.7], [-2.7, 3.6, 1], [-2.5, 6.8, 0.6]], 0.3, 0.04],
      [[[0, 3.6, 0.3], [0.1, 4.2, 1], [0.6, 4.6, 2.1], [0.5, 7, 2.5]], 0.2, 0.03],
    ],
    puffs: [{ x: 1.5, y: 8, z: 0, r: 0.5, at: 0.9 }, { x: -0.9, y: 8.2, z: 1.1, r: 0.5, at: 0.8 },
      { x: 3.5, y: 6.6, z: -0.7, r: 0.5, on: 1, at: 0.7 }, { x: 1.7, y: 6.9, z: -2.5, r: 0.5, on: 1,
          at: 0.8 },
      { x: 3.9, y: 4.4, z: -1.9, r: 0.5, on: 1, at: 0.52 }, { x: -3.6, y: 6.5, z: 1.4, r: 0.5, on: 2,
          at: 0.72 },
      { x: -2.3, y: 7.4, z: -0.4, r: 0.5, on: 2, at: 0.9 }, { x: -3.8, y: 4.7, z: 0.2, r: 0.5, on: 2,
          at: 0.52 },
      { x: 1.4, y: 7.1, z: 3.3, r: 0.5, on: 3, at: 0.86 }, { x: -0.5, y: 6.5, z: 3.1, r: 0.5, on: 3,
          at: 0.7 }],
  }),
  // Six-sided splinters out of one root. The brush of the glass is in paint.js.
  crystal: {
    *build() {
      return {
        solid: prop('wild-crystal', (p) => {
          const at = new T.Vector3(),
            up = new T.Vector3(0, 1, 0),
            turn = new T.Quaternion(),
            bend = new T.Euler();
          for (let k = 0; k < 9; k++) {
            const a = k * golden,
              d = k ? 0.34 + 0.1 * k : 0,
              high = k ? (3.1 - 0.24 * k) * (0.72 + 0.4 * ((k * 5) % 3) / 2) : 4.1,
              r = 0.2 + high * 0.1;
            at.set(Math.sin(a) * (k ? 0.5 : 0.08), 1, Math.cos(a) * (k ? 0.5 : 0.08)).normalize();
            bend.setFromQuaternion(turn.setFromUnitVectors(up, at));
            p(splinter(r, high, k * 3), 0xffffff, Math.sin(a) * d, -0.5, Math.cos(a) * d, 1, 1, 1, bend.x,
              bend.y, bend.z, 40);
          }
        }),
      };
    },
  },
  // Snow that the wind has laid against a trunk or a stone: steep on its lee side.
  drift: {
    *build() {
      return {
        solid: prop('wild-drift', (p) => {
          const g = new T.SphereGeometry(1, 14, 6, 0, tau, 0, Math.PI / 2),
            v = g.attributes.position;
          for (let i = 0; i < v.count; i++) {
            const [x, y, z] = [v.getX(i), v.getY(i), v.getZ(i)];
            v.setXYZ(i, x * 1.7 + 0.35 * y + 0.12 * Math.sin(z * 4), y * 0.62 * (1 + 0.25 * Math.sin(x *
                2.4)) - 0.1,
              z * 1.15 + 0.16 * Math.sin(x * 3));
          }
          g.computeVertexNormals();
          g.setAttribute('tone', new T.Float32BufferAttribute(Array(v.count).fill(1), 1));
          p(g, 0xffffff, 0, 0, 0, 1, 1, 1, 0, 0, 0, 42);
        }),
      };
    },
  },
};
function splinter(r, high, facet) {
  const g = new T.BufferGeometry(),
    rings = [[0, 0.72], [0.34, 1], [0.72, 0.9], [1, 0.05]],
    position = [],
    uv = [],
    tone = [];
  for (let i = 0; i < 6; i++)
    for (let k = 0; k < 3; k++) {
      const corner = (n, m) => {
        const a = ((i + n) * tau) / 6,
          [t, wide] = rings[k + m];
        position.push(Math.cos(a) * r * wide, t * high, Math.sin(a) * r * wide * 0.86);
        uv.push(facet + i + 0.02 + 0.96 * n, t);
        tone.push(0.8 + 0.3 * t);
      };
      for (const [n, m] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) corner(n, m);
    }
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  g.computeVertexNormals();
  return g;
}
