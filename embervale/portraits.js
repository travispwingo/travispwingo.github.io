import * as T from './lib/three.module.min.js';
import { Flesh } from './builds.js';
import { ball, limb } from './sculpt.js';
import { cell, paint } from './wardrobe.js';
import { faceAt, people } from './faces.js';
import { add, cord, curve, ease, frond, mirror, plaque, unit, weave, within } from './tailor.js';

// HEADS
//
// A head is modelled in its own space and then placed on the neck: eyes at height 0, the face toward +z, a
// tenth of a metre from nose to ear. The painted face in faces.js was measured against the same landmarks.
const { sin, cos, PI, abs, max, min } = Math;
const skinTile = paint('skin'),
  gilt = paint('gilt'),
  glow = paint('glow'),
  strands = paint('cloth');
const golden = 0xefad40;
// Bare skin for each race, a man's and then a woman's.
export const complexions = [0xb0704a, 0xc08460, 0xb87a54, 0xc88c6a, 0x656d34, 0x6f7f39, 0xb87250, 0xc4825e];
export const complexionOf = (race, woman) => complexions[race * 2 + (woman ? 1 : 0)];
const manes = [0x4a2c1c, 0x7a3a1c, 0xd8cdb6, 0xe8b860, 0x2a2024, 0x3a1c1c, 0xc4531c, 0xb8491c];

// One skull for each race, a man's and then a woman's: jaw corner [x, y, z, r], chin [half, z, r], brow ridge
// [z, r], cheekbone [x, y, z, r], nose [bridge, tip, wing, reach] and lips [half, z, r].
const skulls = [
  {
    vault: [0.09, 0.108, 0.118],
    jaw: [0.056, -0.098, -0.002, 0.031],
    point: [0.024, 0.07, 0.029],
    ridge: [0.088, 0.016],
    cheek: [0.056, -0.032, 0.058, 0.026],
    beak: [0.0115, 0.0145, 0.01, 0.124],
    lips: [0.026, 0.1, 0.0075],
  },
  // Soft and round, with a small chin.
  {
    vault: [0.089, 0.108, 0.116],
    jaw: [0.045, -0.087, 0, 0.031],
    point: [0.012, 0.071, 0.025],
    ridge: [0.083, 0.012],
    cheek: [0.055, -0.034, 0.057, 0.027],
    beak: [0.0085, 0.0112, 0.007, 0.115],
    lips: [0.022, 0.102, 0.009],
    full: [0.041, -0.068, 0.046, 0.032],
  },
  // Long and lean: high cheekbones over a narrow jaw.
  {
    vault: [0.09, 0.108, 0.118],
    jaw: [0.046, -0.104, 0.002, 0.027],
    point: [0.014, 0.076, 0.026],
    ridge: [0.091, 0.0145],
    cheek: [0.061, -0.022, 0.058, 0.022],
    beak: [0.0095, 0.0112, 0.0075, 0.126],
    lips: [0.022, 0.101, 0.0072],
  },
  {
    vault: [0.089, 0.108, 0.116],
    jaw: [0.051, -0.09, 0.002, 0.036],
    point: [0.012, 0.071, 0.026],
    ridge: [0.081, 0.0105],
    cheek: [0.055, -0.034, 0.056, 0.028],
    // Soft flesh between the cheekbone and the jaw.
    full: [0.04, -0.072, 0.044, 0.034],
    beak: [0.0078, 0.0098, 0.006, 0.115],
    lips: [0.0215, 0.104, 0.0102],
  },
  {
    vault: [0.088, 0.1, 0.12],
    jaw: [0.068, -0.112, 0.012, 0.042],
    point: [0.036, 0.084, 0.036],
    ridge: [0.098, 0.023],
    cheek: [0.062, -0.032, 0.062, 0.03],
    beak: [0.016, 0.02, 0.0165, 0.116],
    lips: [0.04, 0.112, 0.014],
  },
  // Heavy below: a square jaw, a deep chin and a blunt nose.
  {
    vault: [0.089, 0.106, 0.117],
    jaw: [0.064, -0.106, 0.008, 0.039],
    point: [0.03, 0.08, 0.034],
    ridge: [0.093, 0.0185],
    cheek: [0.062, -0.03, 0.06, 0.028],
    beak: [0.0125, 0.0158, 0.0128, 0.113],
    lips: [0.029, 0.108, 0.011],
  },
  {
    vault: [0.09, 0.1, 0.114],
    jaw: [0.06, -0.098, 0, 0.034],
    point: [0.026, 0.07, 0.03],
    ridge: [0.094, 0.021],
    cheek: [0.058, -0.036, 0.06, 0.031],
    beak: [0.015, 0.0215, 0.015, 0.138],
    lips: [0.026, 0.098, 0.0075],
  },
  // Broad and apple cheeked, with a button of a nose.
  {
    vault: [0.091, 0.106, 0.116],
    jaw: [0.06, -0.082, 0.002, 0.036],
    point: [0.021, 0.07, 0.03],
    ridge: [0.086, 0.0145],
    cheek: [0.06, -0.036, 0.059, 0.033],
    full: [0.046, -0.07, 0.044, 0.036],
    beak: [0.0115, 0.0168, 0.0112, 0.121],
    lips: [0.023, 0.101, 0.0092],
  },
].map((shape, i) => {
  const [brow, nose, mouth, chin] = people[i].marks;
  return { brow, nose, mouth, chin, ...shape };
});
const skullOf = (race, woman) => skulls[race * 2 + (woman ? 1 : 0)];
function features(s, race, woman) {
  const [bridge, tip, wing, reach] = s.beak;
  const list = [
    ball('', 0, 0.045, -0.018, ...s.vault, { k: 0.04 }),
    ball('', 0, -0.04, 0.018, 0.072, 0.09, 0.074, { k: 0.05 }),
    limb('', s.jaw, [s.point[0], s.chin + s.point[2] * 0.9, s.point[1], s.point[2]], { k: 0.035 }),
    ball(
      '',
      0,
      s.chin + s.point[2] * 0.85,
      s.point[1] + 0.012,
      s.point[0] + 0.012,
      s.point[2] * 0.78,
      0.022,
      { k: 0.016 },
    ),
    // Brow, cheekbones, and the hollows the eyes sit in.
    limb(
      '',
      [0.014, s.brow - 0.002, s.ridge[0], s.ridge[1]],
      [0.064, s.brow + 0.004, s.ridge[0] - 0.032, s.ridge[1] * 0.92],
      { k: 0.022 },
    ),
    ball('', s.cheek[0], s.cheek[1], s.cheek[2], s.cheek[3], s.cheek[3] * 0.7, s.cheek[3] * 0.9, {
      k: 0.026,
    }),
    ball('', 0.046, -0.002, s.ridge[0] + 0.012, 0.027, 0.0135, 0.02, { k: 0.014, carve: true }),
    ball('', 0.0455, -0.001, 0.07, 0.019, 0.0155, 0.0165, { k: 0.005 }),
    // Nose, from the bridge to the wings of the nostrils.
    limb('', [0, 0.012, s.ridge[0] + 0.004, bridge], [0, s.nose + 0.018, reach - tip, tip], { k: 0.014 }),
    ball('', 0, s.nose + 0.012, reach - tip * 0.9, tip * 1.06, tip * 0.86, tip * 1.05, { k: 0.008 }),
    ball('', wing * 1.45, s.nose + 0.008, reach - tip * 2, wing, wing * 0.92, wing * 1.2, { k: 0.007 }),
    // The muzzle carries the lips, with a groove between them.
    ball('', 0, s.mouth, 0.072, 0.042, 0.03, 0.026, { k: 0.024 }),
    limb(
      '',
      [0, s.mouth + s.lips[2] * 0.95, s.lips[1], s.lips[2]],
      [s.lips[0], s.mouth + 0.001, s.lips[1] - 0.012, s.lips[2] * 0.5],
      { k: 0.006 },
    ),
    limb(
      '',
      [0, s.mouth - s.lips[2] * 1.1, s.lips[1] - 0.001, s.lips[2] * 1.12],
      [s.lips[0] * 0.8, s.mouth - s.lips[2] * 0.7, s.lips[1] - 0.012, s.lips[2] * 0.7],
      { k: 0.006 },
    ),
  ];
  if (s.full) list.push(ball('', ...s.full.slice(0, 3), ...[1, 1.1, 1].map((k) => k * s.full[3]), { k: 0.03 }));
  // An orc's lower jaw juts out past the upper lip.
  if (race === 2)
    list.push(
      woman
        ? ball('', 0, s.mouth - 0.024, 0.078, 0.046, 0.022, 0.028, { k: 0.022 })
        : ball('', 0, s.mouth - 0.022, 0.082, 0.056, 0.024, 0.034, { k: 0.02 }),
    );
  return list;
}

// Angles around the head, tighter in front where the features are.
const half = [0, 0.085, 0.17, 0.26, 0.355, 0.455, 0.57, 0.7, 0.86, 1.06, 1.34, 1.8, 2.45, PI];
const around = [...half.slice(1).reverse().map((a) => -a), ...half];
const made = new Map();
const keep = (key, make) => {
  if (!made.has(key)) made.set(key, make());
  return made.get(key);
};
const inHead = (h, [x, y, z]) => [
  (x - h.at[0]) / h.size[0],
  (y - h.at[1]) / h.size[1],
  (z - h.at[2]) / h.size[2],
];
// Where the head sits on this body, and how large it is.
export function seat(a) {
  const [w, h] = a.girth.head;
  return { at: [0, a.crown - 0.178 * h, a.joints.head[2] + 0.012], size: [w, h, (w + h) / 2] };
}
// Solid flesh of the head and throat, before it is turned into a mesh.
function bone(a) {
  return keep('bone' + a.race + a.woman, () => {
    const h = seat(a),
      { neck, head: nod } = a.joints;
    const low = inHead(h, [0, neck[1] - 0.05, neck[2] - 0.012]),
      top = inHead(h, [0, nod[1] + 0.02, nod[2] - 0.03]);
    const flesh = new Flesh([
      ...features(skullOf(a.race, a.woman), a.race, a.woman),
      limb(
        '',
        [...top, (a.girth.neck * 0.92) / h.size[0]],
        [...low, (a.girth.neck * 1.06) / h.size[0]],
        { k: 0.03 },
      ),
    ]);
    return { flesh, low, top };
  });
}
export function skull(a) {
  const { flesh, low, top } = bone(a),
    s = skullOf(a.race, a.woman);
  // Rows crowd around the eyes, the nose and the mouth.
  const { brow: B, nose: N, mouth: M, chin: C } = s,
    l = s.lips[2];
  const rows = [
    ...[1.57, 1.05, 0.55, 0.26].map((pitch) => [0.05, pitch]),
    ...[0.05, B + 0.012, B + 0.002, B - 0.008, 0.006, -0.001, -0.009, -0.018].map((y) => [y, 0]),
    ...[N * 0.55, N * 0.78, N + 0.009, N + 0.001, N - 0.007, (N + M) / 2 - 0.001].map((y) => [y, 0]),
    ...[M + l, M, M - l * 1.1, M - l * 2.4].map((y) => [y, 0]),
  ];
  // Below the mouth the rays in front fan out under the chin, while those behind run on down the neck.
  const heart = C + 0.045,
    seen = rows.length;
  for (const pitch of [0.12, 0.42, 0.72, 1.02, 1.3]) rows.push([heart, -pitch]);
  for (const t of [0.4, 1]) rows.push([C - 0.012 + (low[1] - C + 0.012) * t, 0]);
  const spineAt = (y) => top[2] + ((y - top[1]) / (low[1] - top[1])) * (low[2] - top[2]);
  const g = weave(rows.length - 1, around.length - 1, (_, u, r, c) => {
    const turn = around[c],
      front = ease(-0.35, 0.25, cos(turn)),
      last = rows.length - 2;
    let [y, pitch] = rows[r],
      z = -0.004;
    if (r >= seen && r < last) {
      const back = M - l * 2.4 + ((r - seen + 1) / (last - seen + 1)) * (C - 0.03 - M);
      y = back + (heart - back) * front;
      pitch *= front;
      z = 0.018 * front + spineAt(back) * (1 - front) * ease(C + 0.05, C, back);
    } else if (r >= last) z = spineAt(y);
    const way = [sin(turn) * cos(pitch), sin(pitch), cos(turn) * cos(pitch)];
    const from = [0, y, z],
      p = add(from, way, flesh.leave(from, way));
    return {
      p,
      n: flesh.facing(...p, 0.004),
      t: within(faceCell(a), ...faceAt(p[0], p[1], turn, 0.092)),
      // The throat sits in the shadow of the jaw.
      s: 1 - 0.14 * ease(C + 0.008, C - 0.014, p[1]) * front,
    };
  });
  // Only orcs show the backs of their heads. Everyone else's is never seen beneath the hair, except for
  // the nape of a woman who wears it up.
  if (a.race !== 2) {
    const wide = around.length,
      hidden = (i) => abs(around[i % wide]) > 1.7 && i < (a.woman && a.race !== 1 ? 12 : seen - 1) * wide;
    const shown = [];
    for (let i = 0; i < g.index.count; i += 3) {
      const face = [0, 1, 2].map((k) => g.index.getX(i + k));
      if (!face.every(hidden)) shown.push(...face);
    }
    g.setIndex(shown);
  }
  return g;
}
const faceCell = (a) => cell('face-' + (a.race * 2 + (a.woman ? 1 : 0)));

// ——— Hair ———
// The styles themselves are in the files of each race.
// A round section of hair that thickens from its root and closes to a point.
const lockShape = (t) =>
  (0.5 + 0.5 * ease(0, 0.22, t)) * (1 - 0.35 * ease(0.4, 0.8, t)) * (1 - 0.88 * ease(0.78, 1, t));
const fromCentre = (path) => (_, i) => unit(add(path[i], [0, 0.01, -0.02], -1));
// `strands` names the cell its strands are painted in.
export function lock(
  points,
  wide,
  thick,
  { span = [0, 0.34], steps = 3, sides = 5, shape = lockShape, strands = 'hair' } = {},
) {
  const path = curve(points, steps);
  return cord(path, (t) => [wide * shape(t), thick * shape(t)], {
    sides,
    up: fromCentre(path),
    region: cell(strands),
    span,
    tone: (t, z) => 0.86 + 0.16 * z,
  });
}
// Points around the head: angle from the front, distance from its axis, height.
export const round = (turn, r, y) => [sin(turn) * r * 0.93, y, cos(turn) * r * 1.12 - 0.018];
// A row of locks fanned between two angles. `path` lists [distance, height] from the root down.
export const fan = (n, from, to, path, wide, thick, { sway = 0.12, seed = 0, ...options } = {}) =>
  Array.from({ length: n }, (_, i) => {
    const turn = from + ((to - from) * i) / max(1, n - 1),
      w = sin(i * 12.9 + seed * 4.7);
    return lock(
      path.map(([r, y], k) =>
        round(turn + (sway * w * k) / path.length, r, y + (k === path.length - 1 ? 0.03 * w : 0)),
      ),
      wide * (1 + 0.14 * w),
      thick,
      { span: [(i * 0.223) % 0.66, ((i * 0.223) % 0.66) + 0.34], steps: 2, sides: 4, ...options },
    );
  });
export const plait = (points, r, links, options) =>
  lock(points, r, r, {
    steps: Math.ceil((links * 3) / (points.length - 1)),
    sides: 5,
    shape: (t) => (0.72 + 0.36 * abs(sin(PI * links * t))) * (t > 0.97 ? 0.4 : 1 - 0.25 * t),
    ...options,
  });
// A closed ring around a braid, a finger or a belt.
export const ring = (at, along, r, wide, { sides = 8, region } = {}) => {
  const d = unit(along);
  return cord([-1, 0, 1].map((k) => add(at, d, k * wide)), (t) => r * (t === 0 || t === 1 ? 0.9 : 1.04), {
    sides,
    region,
    up: abs(d[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0],
  });
};
// Hair that hugs the skull. Wherever it dips below the skin the scalp shows, which draws the hairline.
export function cap(a, volumes, { ripple = 0.005, waves = 9, low = -1.0, cols = 20, strands = 'hair' } = {}) {
  const hair = new Flesh(volumes),
    { flesh } = bone(a),
    from = [0, 0.045, -0.02];
  const pitches = [1.57, 1.2, 0.86, 0.55, 0.26, 0, -0.3, -0.62, low];
  const g = weave(pitches.length - 1, cols, (v, u, r) => {
    const turn = (u - 0.5) * 2 * PI,
      pitch = pitches[r],
      way = [sin(turn) * cos(pitch), sin(pitch), cos(turn) * cos(pitch)];
    const p = add(from, way, hair.leave(from, way, ripple * cos(turn * waves + pitch * 2) * cos(pitch)));
    return {
      p,
      n: hair.facing(...p, 0.012),
      t: within(cell(strands), abs(((u * 2) % 2) - 1), v * 0.8),
      s: 0.92,
    };
  });
  // Leave out whatever the scalp hides.
  const { position } = g.attributes,
    hidden = Array.from({ length: position.count }, (_, i) => {
      const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
      return flesh.depth(x, y, z) < -0.004;
    });
  const seen = [];
  for (let i = 0; i < g.index.count; i += 3) {
    const face = [g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)];
    if (!face.every((k) => hidden[k])) seen.push(...face);
  }
  g.setIndex(seen);
  return g;
}
export const both = (g) => [g, mirror(g)];

// A band around the brow, resting on the hair.
export const circlet = (a, volumes, rise = 0.066, size = [0.0125, 0.007]) => {
  const flesh = new Flesh([...bone(a).flesh.volumes, ...volumes]);
  const path = Array.from({ length: 20 }, (_, i) => {
    const turn = (i / 20) * 2 * PI,
      way = [sin(turn), 0, cos(turn)],
      from = [0, rise - 0.014 * cos(turn), -0.02];
    return add(from, way, flesh.leave(from, way, 0.003));
  });
  return [
    cord(path, size, {
      sides: 5,
      up: (_, i) => unit([path[i % 20][0], 0, path[i % 20][2] + 0.03]),
      closed: true,
    }),
    path[0],
  ];
};
const kite = (w, h) => [
  [0, h],
  [w, 0],
  [0, -h],
  [-w, 0],
];
export const setting = ([x, y, z], w, h) => plaque(kite(w, h), 0.014, { bevel: 0.45 }).translate(x, y, z);

// Ears are cupped leaves: [root ... tip] with the width of each point.
const ears = [
  [
    [
      [0.086, -0.028, -0.004],
      [0.104, -0.008, -0.014],
      [0.108, 0.014, -0.02],
    ],
    (t) => 0.021 * sin(PI * (0.2 + 0.72 * t)) + 0.002,
  ],
  [
    [
      // An elf's sweep up and back past the crown.
      [0.084, -0.032, -0.002],
      [0.136, 0.004, -0.032],
      [0.226, 0.082, -0.1],
      [0.318, 0.212, -0.205],
    ],
    (t) => 0.05 * (1 - t) ** 0.75 * (0.5 + 0.5 * ease(0, 0.24, t)) + 0.001,
  ],
  [
    [
      [0.09, -0.03, 0.0],
      [0.124, -0.006, -0.022],
      [0.166, 0.022, -0.05],
      [0.198, 0.05, -0.076],
    ],
    (t) => 0.034 * (1 - t) ** 0.6 * (0.62 + 0.38 * ease(0, 0.25, t)) + 0.001,
  ],
  [
    [
      [0.09, -0.034, -0.004],
      [0.112, -0.012, -0.016],
      [0.118, 0.016, -0.022],
    ],
    (t) => 0.027 * sin(PI * (0.2 + 0.72 * t)) + 0.002,
  ],
];
const ear = (race) => {
  const [points, wide] = ears[race],
    path = curve(points, 3);
  return cord(path, (t) => [wide(t), 0.0085 * (1 - 0.6 * t)], {
    sides: 6,
    up: [0.42, 0.1, 0.9],
    region: cell('ear'),
    span: [0, 1],
  });
};

// ——— Head and headgear ———
// Cloth or metal around the head, open in front. `open(y)` is half the angle left bare at each height.
export function cowl(flesh, rows, region, { cols = 22, ripple = 0 } = {}) {
  return weave(rows.length - 1, cols, (v, u, r) => {
    const { y, pitch = 0, open = 0, lift = 0, z = -0.02, tone = 1 } = rows[r],
      turn = open + (2 * PI - 2 * open) * u;
    const way = [sin(turn) * cos(pitch), sin(pitch), cos(turn) * cos(pitch)],
      from = [0, y, z],
      p = add(from, way, flesh.leave(from, way, lift + ripple * v * cos(turn * 7)));
    return { p, n: flesh.facing(...p, 0.012), t: within(region, u, v), s: tone };
  });
}
// The outline of a cowl's opening, from one side over the brow to the other.
export const opening = (flesh, rows) => {
  const edge = rows.filter((row) => row.open).map((row) => ({ z: -0.02, lift: 0, ...row }));
  const at = ({ y, open, lift, z }, s) => {
    const way = [s * sin(open), 0, cos(open)];
    return add([0, y, z], way, flesh.leave([0, y, z], way, lift));
  };
  const { y, lift, z } = edge[0],
    over = [-0.6, -0.3, 0, 0.3, 0.6].map((k) => {
      const turn = k * edge[0].open,
        way = [sin(turn), 0, cos(turn)];
      return add([0, y, z], way, flesh.leave([0, y, z], way, lift));
    });
  return [...edge.map((row) => at(row, -1)).reverse(), ...over, ...edge.map((row) => at(row, 1))];
};
export const outward = (path) => (_, i) => unit(add(path[i], [0, 0, -0.03], -1));

// Complexions that war paint, frost and shadow leave behind.
const tinted = { cultist: 0xb09ac8, raider: 0xf0d8ce, frost: 0xe6f0ff };
// Everything above the collar. `kit.hat` is '', 'hood', 'helm' or 'crown'.
export function portrait(p, kit) {
  const { a, look, hat, cloth, accent, jewel, trim, grade, plate, weave: woven } = kit,
    { race, woman } = a,
    h = seat(a);
  const place = (g, color, tile) => p(g, color, ...h.at, ...h.size, 0, 0, 0, tile);
  const shaded = look === 'cultist',
    skin = kit.skin,
    gold = paint('gilt', trim);
  place(keep('skull' + race + woman, () => skull(a)), tinted[look] ?? 0xffffff, paint('raw'));
  if (shaded || look === 'frost')
    for (const side of [-1, 1]) {
      const gleam = () =>
        new T.SphereGeometry(1, 6, 3).scale(0.013, 0.0055, 0.006).translate(side * 0.046, 0.002, 0.09);
      place(keep('gleam' + side, gleam), shaded ? 0xe07bff : 0x9fe8ff, glow);
    }
  const covered = hat === 'hood' || hat === 'helm';
  // A people may have ears of their own, painted in a rich cell.
  const { ears: lobes } = kit.house;
  if (hat !== 'hood' || race === 1)
    for (const g of both(keep('ear' + race + (lobes ? woman : ''), () => (lobes ? lobes(woman) : ear(race)))))
      place(g, skin, lobes ? paint('dress') : skinTile);
  const mane = kit.hair ?? manes[race * 2 + (woman ? 1 : 0)];
  const {
    hair,
    beard,
    gold: rings,
    stone,
    rich,
  } = keep('hair' + race + woman, () => kit.house.hair[woman ? 1 : 0](a));
  // `rich` hair is painted in a rich cell and names its own colour, from the painting.
  const [shade, brushed] = rich ? [kit.hair ?? rich, paint('dress')] : [mane, strands];
  if (!covered) hair.forEach((g) => place(g, shade, brushed));
  beard?.forEach((g) => place(g, shade, brushed));
  if (!covered && hat !== 'crown') {
    rings.forEach((g) => place(g, golden, gold));
    if (stone) place(stone, 0xff9a2e, glow);
  }
  if (race === 2) {
    const tusk = keep('tusk' + woman, () => {
      // They rise from the corners of the lower lip.
      const path = woman
        ? [
            [0.028, -0.096, 0.084],
            [0.036, -0.092, 0.1],
            [0.041, -0.08, 0.104],
            [0.039, -0.062, 0.098],
          ]
        : [
            [0.052, -0.104, 0.1],
            [0.07, -0.098, 0.124],
            [0.078, -0.068, 0.126],
            [0.072, -0.032, 0.112],
          ];
      const thick = woman ? 0.0085 : 0.0135;
      return cord(curve(path, 2), (t) => thick * (1 - 0.86 * t * t), { sides: 6, region: cell('horn') });
    });
    for (const g of both(tusk)) place(g, 0xf0dcb4, strands);
  }
  // A people's heroes may wear headgear of their own.
  const own = kit.hero && kit.house.headgear?.[hat];
  (own || headgear[hat])?.({ place, a, kit, h, cloth, accent, jewel, gold, grade, plate, woven, race, look });
}
const headgear = {
  hood({ place, a, cloth, accent, gold, woven, look, race }) {
    const [g, rim] = keep('hood' + race + a.woman, () => {
      const flesh = new Flesh([
        ball('', 0, 0.05, -0.028, 0.126, 0.136, 0.146),
        limb('', [0, 0.13, -0.05, 0.06], [0, 0.1, -0.17, 0.028], { k: 0.08 }),
        limb('', [0, 0.0, -0.03, 0.128], [0, -0.17, -0.05, 0.15], { k: 0.07 }),
        limb('', [0.05, -0.26, -0.05, 0.14], [0.12, -0.3, -0.05, 0.13], { k: 0.08 }),
        ball('', 0, 0.1, 0.07, 0.092, 0.05, 0.075, { k: 0.05 }),
      ]);
      const rows = [
        { y: 0.05, pitch: 1.57 },
        { y: 0.05, pitch: 1.15 },
        { y: 0.05, pitch: 0.68 },
        { y: 0.084 },
        { y: 0.0832, open: 0.44, z: 0 },
        { y: 0.04, open: 0.66, z: 0 },
        { y: -0.02, open: 0.8, z: 0 },
        { y: -0.09, open: 0.8 },
        { y: -0.16, open: 0.6, lift: 0.012 },
        { y: -0.215, open: 0.22, lift: 0.014, tone: 0.92 },
        { y: -0.27, open: 0.14, lift: 0.024 },
        { y: -0.35, open: 0.1, lift: 0.034 },
      ];
      const path = curve(opening(flesh, rows), 2);
      return [
        cowl(flesh, rows, cell('cloth'), { ripple: 0.018 }),
        cord(path, [0.012, 0.008], { sides: 5, up: outward(path), caps: false }),
      ];
    });
    place(g, look === 'cultist' ? cloth : accent, woven);
    place(rim, golden, gold);
  },
  helm({ place, a, race, jewel, gold, grade, plate, kit }) {
    const [g, rim, crest] = keep('helm' + race + a.woman, () => {
      const flesh = new Flesh([
        ball('', 0, 0.052, -0.024, 0.114, 0.128, 0.136),
        limb('', [0, 0.0, -0.016, 0.108], [0, -0.13, -0.016, 0.104], { k: 0.05 }),
      ]);
      const rows = [
        { y: 0.05, pitch: 1.57 },
        { y: 0.05, pitch: 1.1 },
        { y: 0.05, pitch: 0.66 },
        { y: 0.05, pitch: 0.26 },
        { y: 0.036, lift: 0.004 },
        { y: 0.0355, open: 0.8, lift: 0.004 },
        { y: 0.0, open: 0.92, lift: 0.002 },
        { y: -0.05, open: 0.86 },
        { y: -0.11, open: 0.66 },
        { y: -0.15, open: 0.72, lift: 0.012 },
      ];
      const path = curve(opening(flesh, rows), 2);
      const brow = [0, 0.08, flesh.leave([0, 0.08, 0], [0, 0, 1])];
      const ridge = [1.25, 1.55, 1.9, 2.3, 2.8].map((pitch) => {
        const way = [0, sin(pitch), cos(pitch)];
        return add([0, 0.05, -0.02], way, flesh.leave([0, 0.05, -0.02], way));
      });
      return [
        cowl(flesh, rows, cell('slate')),
        cord(path, [0.012, 0.009], { sides: 5, up: outward(path), caps: false }),
        cord(curve([brow, ...ridge], 2), [0.03, 0.012], { sides: 5, up: [1, 0, 0] }),
      ];
    });
    place(g, plate[1], plate[0]);
    place(rim, golden, gold);
    place(crest, golden, gold);
    const horned = race >= 2;
    const sides = keep('horn' + race, () =>
      horned
        ? both(
            cord(
              curve(
                [
                  [0.1, 0.09, 0],
                  [0.16, 0.1, 0.004],
                  [0.2, 0.15, 0.02],
                  [0.19, 0.24, 0.05],
                ],
                3,
              ),
              (t) => 0.03 * (1 - 0.93 * t),
              { sides: 7, region: cell('horn') },
            ),
          )
        : // Three feathers of metal sweep back from each temple.
          [0, 1, 2].flatMap((i) =>
            both(
              frond(
                [
                  [0.11, 0.0 - 0.012 * i, 0.05 - 0.014 * i],
                  [0.142, 0.07 - 0.03 * i, -0.02 - 0.03 * i],
                  [0.15, 0.25 - 0.085 * i, -0.09 - 0.05 * i],
                ],
                0.036,
                [1, 0, 0.35],
                cell('leaf'),
                { cup: 0.2, rows: 6 },
              ),
            ),
          ),
    );
    for (const g of sides)
      place(
        g,
        horned ? 0xe8d4ac : kit.look ? 0x8b8592 : 0xf4d68a,
        horned ? strands : paint('plate', kit.trim),
      );
    const outline = [
      [0, 0.028],
      [0.017, 0],
      [0, -0.028],
      [-0.017, 0],
    ];
    const stone = () => plaque(outline, 0.016, { bevel: 0.45 }).translate(0, 0.066, 0.122);
    if (grade > 1) place(keep('browgem', stone), jewel, glow);
  },
  crown({ place, a, race, jewel, gold, grade }) {
    const [band, points, stone] = keep('crown' + race + a.woman + min(3, grade), () => {
      const flesh = new Flesh([ball('', 0, 0.05, -0.03, 0.114, 0.13, 0.134)]);
      const spots = Array.from({ length: 24 }, (_, i) => {
        const turn = (i / 24) * 2 * PI,
          way = [sin(turn), 0, cos(turn)],
          from = [0, 0.062 - 0.012 * cos(turn), -0.02];
        return add(from, way, flesh.leave(from, way, 0.002));
      });
      const spikes = [];
      const count = grade > 2 ? 5 : grade > 1 ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const k = i - (count - 1) / 2,
          at = spots[(Math.round(k * 2.4) + 24) % 24],
          tall = 0.052 + 0.022 * grade * (1 - abs(k) * 0.24);
        spikes.push(
          cord(
            [add(at, [0, -0.016, 0.003]), add(at, [0, tall * 0.4, 0.006]), add(at, [0, tall, -0.006])],
            (t) => [0.017 * (1 - t) + 0.001, 0.007],
            { sides: 5, up: unit([at[0], 0, at[2]]) },
          ),
        );
      }
      return [
        cord(spots, [0.0125, 0.007], {
          sides: 5,
          up: (_, i) => unit([spots[i % 24][0], 0, spots[i % 24][2] + 0.03]),
          closed: true,
        }),
        spikes,
        plaque(
          [
            [0, 0.024],
            [0.015, 0],
            [0, -0.024],
            [-0.015, 0],
          ],
          0.014,
          { bevel: 0.45 },
        ).translate(0, spots[0][1], spots[0][2] + 0.002),
      ];
    });
    place(band, golden, gold);
    points.forEach((g) => place(g, golden, gold));
    place(stone, jewel, glow);
  },
};
