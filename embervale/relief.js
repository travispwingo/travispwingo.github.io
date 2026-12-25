// The lie of the land: how high every town stands, the landforms between them, streams, ponds, roads and the
// ring of hills and sea that closes the map. Everything here is a plain function of a place, so the ground
// that is drawn, the feet that walk on it, the camera and the map can never disagree.
import { hollow, shallow, deck, footing, lagoon, beyond } from './layout.js';
import { dungeonAt } from './dungeons.js';
const { sin, cos, abs, min, max, hypot, floor, exp, atan2, PI } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;

// Smooth value noise from 0 to 1.
const grain = (i, j) => {
  let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
export function noise(x, z) {
  const i = floor(x),
    j = floor(z);
  let u = x - i,
    v = z - j;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  return mix(mix(grain(i, j), grain(i + 1, j), u), mix(grain(i, j + 1), grain(i + 1, j + 1), u), v);
}
// Sharp crests between soft valleys, also from 0 to 1.
export const crests = (x, z) => {
  const a = 1 - abs(2 * noise(x, z) - 1),
    b = 1 - abs(2 * noise(x * 2.1 + 7.3, z * 2.1 - 3.1) - 1);
  return a * a * 0.7 + b * b * a * 0.3;
};

// The six towns, in the order of `zones` in realm.js, and how high each town square lies.
const towns = [
  [0, 0],
  [180, 0],
  [360, 0],
  [360, -180],
  [180, -180],
  [0, -180],
];
export const levels = [0, 2.5, 0, 5, 7, 10];
const west = -90,
  east = 450,
  north = -270,
  south = 90;
// Which town's land a place outside the dungeons belongs to.
const landOf = (x, z) => {
  const column = clamp(Math.round(x / 180), 0, 2);
  return z < -90 ? 5 - column : column;
};

/* Landforms, in metres from the middle of their town */

// hill: a mound with a flat crown (`flat` 0 to 1). ring: a crater with a breach in it. steps: a hill in
// terraces. ridge: gentle on one side and a rock face on the other, which lies to the left of its line.
const landforms = [
  [
    { kind: 'hill', x: -60, z: -54, r: 24, h: 7.5, flat: 0.46 },
    { kind: 'hill', x: -74, z: 21, r: 11, h: 4.2, flat: 0.2 },
    { kind: 'hill', x: -57, z: 23, r: 9, h: 3.1, flat: 0.2 },
    { kind: 'hill', x: 73, z: 17, r: 17, h: -4.2, flat: 0.3 },
    { kind: 'ridge', x0: 66, z0: -32, x1: 88, z1: -14, h: 5.5, w: 15 },
  ],
  [
    { kind: 'hill', x: -59, z: -55, r: 21, h: 8.5, flat: 0.66 },
    { kind: 'hill', x: -25, z: -54, r: 12, h: 6.4, flat: 0.62 },
    { kind: 'ridge', x0: 12, z0: 62, x1: 34, z1: 84, h: 6.5, w: 17 },
    { kind: 'hill', x: -66, z: 20, r: 14, h: -3.6, flat: 0.25 },
    { kind: 'hill', x: 78, z: -20, r: 12, h: 5.2, flat: 0.6 },
  ],
  [
    { kind: 'hill', x: -59, z: -53, r: 15, h: 5.2, flat: 0.55 },
    { kind: 'hill', x: -20, z: 66, r: 13, h: 4.2, flat: 0.15 },
    { kind: 'ridge', x0: 64, z0: -26, x1: 86, z1: -10, h: 4.6, w: 14 },
    { kind: 'hill', x: -30, z: -66, r: 12, h: 3.4, flat: 0.2 },
  ],
  [
    { kind: 'ring', x: -58, z: -56, r: 17, h: 6.5, breach: 0.7 },
    { kind: 'ring', x: 74, z: -2, r: 8, h: 9.5, breach: 9, cone: 13 },
    { kind: 'ridge', x0: -34, z0: 78, x1: -14, z1: 44, h: 7, w: 18 },
    { kind: 'hill', x: -22, z: -62, r: 11, h: 5.6, flat: 0.55 },
  ],
  [
    { kind: 'steps', x: -58, z: -52, r: 28, h: 9.6 },
    { kind: 'hill', x: 74, z: 14, r: 18, h: -5.4, flat: 0.34 },
    { kind: 'ridge', x0: -66, z0: 12, x1: -84, z1: 34, h: 6.5, w: 16 },
    { kind: 'hill', x: -20, z: 66, r: 10, h: 6.6, flat: 0.6 },
  ],
  [
    { kind: 'hill', x: -58, z: -54, r: 26, h: 9.5, flat: 0.34 },
    // The bluff that the ice fall hangs from.
    { kind: 'hill', x: 27, z: -96, r: 23, h: 8.4, flat: 0.72 },
    { kind: 'ridge', x0: 84, z0: 22, x1: 66, z1: -18, h: 8, w: 18 },
    { kind: 'hill', x: -20, z: 64, r: 15, h: 5.4, flat: 0.2 },
    { kind: 'ridge', x0: -34, z0: 24, x1: -76, z1: 12, h: 4.5, w: 13 },
  ],
];
function rise(form, x, z) {
  if (form.kind === 'ridge') {
    const { x0, z0, x1, z1, h, w } = form,
      l = hypot(x1 - x0, z1 - z0),
      ux = (x1 - x0) / l,
      uz = (z1 - z0) / l,
      along = (x - x0) * ux + (z - z0) * uz;
    if (along < -12 || along > l + 12) return 0;
    const across = (x - x0) * -uz + (z - z0) * ux + 5 * (noise(x * 0.11, z * 0.11) - 0.5);
    if (across < -5 || across > w) return 0;
    const ends = smooth(-11, 5, along) * smooth(l + 11, l - 5, along);
    return h * ends * (across < 0.6 ? smooth(-3.6, 0.6, across) : 1 - smooth(0.6, w, across));
  }
  const { r, h } = form,
    reach = max(r * 1.25, r + (form.cone || 0));
  let d = hypot(x - form.x, z - form.z);
  if (d > reach) return 0;
  d += (noise(x * 0.13 + form.x, z * 0.13) - 0.5) * r * 0.34 * smooth(0, r * 0.5, d);
  if (form.kind === 'ring') {
    const a = atan2(x - form.x, z - form.z),
      gap = smooth(0.95, 0.35, abs(a - form.breach)),
      wall = d < r ? exp(-(((d - r) / 3.4) ** 2)) : 1 - smooth(0, form.cone || 9, d - r);
    return h * wall * (1 - gap) * (0.82 + 0.36 * noise(a * 2.2 + 5, form.r)) - 1.6 * smooth(r, r * 0.5, d);
  }
  if (form.kind === 'steps') {
    const t = clamp(1.12 - d / r, 0, 1) * 3,
      tread = min(2, floor(t));
    return (h * (tread + smooth(0.62, 1, t - tread))) / 3;
  }
  return h * smooth(0, 1, (1 - d / r) / (1 - form.flat));
}

const roadX = (z) => 2.1 * sin(z * 0.07),
  roadZ = (x) => 2.25 * sin(x * 0.1);
// Outside the map every road turns away between the hills and is lost to sight behind a shoulder of rock.
// paint.js draws the same bend.
const bend = (out) => 26 * smooth(24, 66, out),
  northRoad = (column, z) => column + roadX(z) + (column === 180 ? -1 : 1) * bend(north - z),
  eastRoad = (row, x) => row + roadZ(x) + (row ? 1 : -1) * bend(max(west - x, x - east));
// How far a place outside the map lies from the road that leads out there, and from the straight line of
// sight that the pass keeps open towards the horizon. South there is only the sea.
export function outerRoad(x, z) {
  const column = clamp(Math.round(x / 180), 0, 2) * 180,
    row = z < -90 ? -180 : 0;
  if (z < north) return { road: abs(x - northRoad(column, z)), sight: abs(x - column), out: north - z };
  if (x < west || x > east)
    return { road: abs(z - eastRoad(row, x)), sight: abs(z - row), out: max(west - x, x - east) };
  return { road: 99, sight: 99, out: 0 };
}

/* Water */

// Streams run through the listed points as [x, z, half width], in metres of the world. Each stretch lies
// level, and where one ends above the next there is a fall. Ponds are rounded, uneven ovals on a stretch's
// level.
const reaches = [
  // From the ice fall behind Highrest down to the brink above Bellwick.
  { ice: true, level: levels[5] + 7.4, open: 1, path: [[22, -300, 5], [25, -278, 4], [27, -258.6, 3.4]] },
  {
    ice: true,
    level: levels[5] - 0.4,
    open: 1,
    path: [
      [27, -258, 3.6], [24, -240, 2.6], [29, -218, 2.5], [25, -196, 2.7], [27, -180, 2.6], [28, -166, 3],
      [22, -146, 2.6], [26, -124, 2.4], [30, -106, 2.6], [28, -94, 2.8],
    ],
    pond: [28, -167, 9.5, 7.5],
  },
  { level: levels[5] - 0.45, open: 1, path: [[28, -94, 2.8], [30, -84, 2.8], [28, -70.4, 2.6]] },
  // The mill stream of Hearthvale, from the pool under the falls to the harbour.
  {
    level: levels[0] - 0.4,
    open: 1,
    path: [
      [28, -68.4, 4], [27, -62, 5.2], [25, -52, 3.2], [30, -36, 2.6], [31, -20, 2.7], [27, -6, 2.6],
      [27, 2, 2.6], [27, 12, 3], [24, 28, 2.7], [29, 44, 2.6], [26, 62, 2.9], [20, 78, 3.6], [21, 97.5, 3.2],
    ],
    pond: [28, 13.5, 8, 6.6],
  },
  // The star water of Violet Reach feeds the brook of Amberwood, and that one the fen.
  {
    level: levels[4] - 0.4,
    open: 1,
    path: [
      [206, -168, 3], [203, -150, 2.4], [209, -132, 2.3], [212, -112, 2.4], [208, -94, 2.4], [210, -76, 2.3],
    ],
    pond: [208, -167, 8, 7.4],
  },
  {
    level: levels[1] - 0.4,
    open: 1,
    path: [
      [210, -74, 3.2], [209, -68, 4.2], [216, -54, 2.4], [212, -36, 2.3], [214, -18, 2.5], [212, -4, 2.4],
      [212, 4, 2.4], [209, 14, 3], [222, 22, 2.4], [240, 25, 2.3], [256, 18, 2.3], [264, 17, 2.4],
    ],
    pond: [209, 13, 9.4, 6.2],
  },
  {
    level: levels[2] - 0.4,
    open: 1,
    path: [
      [266, 17, 3.2], [276, 20, 3.4], [296, 15, 2.6], [312, 25, 2.8], [330, 33, 2.7], [346, 37, 2.7],
      [361, 36, 2.6], [374, 32, 2.8], [389, 14, 3], [394, 32, 2.8], [388, 52, 2.7], [383, 74, 3.4],
      [386, 97.5, 3.4],
    ],
    pond: [390, 13, 11.5, 8.6],
  },
];
// Still water without a stream. `deep` is the depth in the middle.
const pools = [
  // Reedwatch stands on boardwalks in a lagoon.
  { ...lagoon, level: levels[2] - 0.4, calm: 0.2 },
  { x: 388, z: -167, a: 7.6, b: 6.8, level: levels[3] - 0.4, deep: 1.9 },
  // The mere around the beacon isle, and the tarns of the fen.
  { x: 301, z: -53, a: 23, b: 20, level: levels[2] - 0.5, deep: 0.8, isle: 12.5 },
  { x: 438, z: 14, a: 7.5, b: 9, level: levels[2] - 0.5, deep: 0.8 },
  { x: 285, z: -9.5, a: 6.5, b: 4.6, level: levels[2] - 0.5, deep: 0.6 },
  { x: 331, z: -22, a: 5.4, b: 4.2, level: levels[2] - 0.4, deep: 0.5 },
  { x: 376, z: -62, a: 8.5, b: 6.4, level: levels[2] - 0.4, deep: 0.8 },
  // Rain in the crater of the Ash March, and the bowl of stars in Violet Reach.
  { x: 302, z: -236, a: 7, b: 6, level: levels[3] - 1.1, deep: 0.8 },
  { x: 254, z: -166, a: 6.4, b: 5.6, level: levels[4] - 4.4, deep: 0.9 },
];
export const seaLevel = -1.2;
// Where a stretch ends above the next one: the brink, the level above and below, and half the width.
export const falls = [
  { x: 27, z: -258.6, top: levels[5] + 7.4, foot: levels[5] - 0.4, w: 3.4, ice: true },
  { x: 28, z: -70.4, top: levels[5] - 0.45, foot: levels[0] - 0.4, w: 2.6 },
  { x: 210, z: -76, top: levels[4] - 0.4, foot: levels[1] - 0.4, w: 2.3 },
  { x: 264, z: 17, top: levels[1] - 0.4, foot: levels[2] - 0.4, w: 2.4, dx: 1, dz: 0 },
  // Where the streams tumble into the sea.
  { x: 21, z: 97.5, top: levels[0] - 0.4, foot: seaLevel, w: 3.2 },
  { x: 386, z: 97.5, top: levels[2] - 0.4, foot: seaLevel, w: 3.4 },
];
// The outer roads and what has closed them: the edge they run out over, the way outward and the story.
export const ends = [
  { x: roadX(90), z: 90, yaw: 0, zone: 0, kind: 'harbour' },
  { x: 180 + roadX(90), z: 90, yaw: 0, zone: 1, kind: 'fallen bridge' },
  { x: 360 + roadX(90), z: 90, yaw: 0, zone: 2, kind: 'causeway' },
  { x: 450, z: roadZ(450), yaw: PI / 2, zone: 2, kind: 'tree' },
  { x: 450, z: -180 + roadZ(450), yaw: PI / 2, zone: 3, kind: 'slide' },
  { x: 360 + roadX(-270), z: -270, yaw: PI, zone: 3, kind: 'fallen bridge', gorge: true },
  { x: 180 + roadX(-270), z: -270, yaw: PI, zone: 4, kind: 'runes' },
  { x: roadX(-270), z: -270, yaw: PI, zone: 5, kind: 'gate' },
  { x: -90, z: -180 + roadZ(-90), yaw: -PI / 2, zone: 5, kind: 'slide' },
  { x: -90, z: roadZ(-90), yaw: -PI / 2, zone: 0, kind: 'gate' },
];
// Where the ice of Highrest is open for a line.
export const icehole = { x: 24.5, z: -169, r: 1.15 };

// Cut every stream into short pieces along a smooth curve, sorted into squares of the map.
const square = 12,
  squares = new Map();
const squareOf = (x, z) => floor(x / square) * 1000 + floor(z / square);
export const streams = reaches.map((reach) => {
  const { path } = reach,
    at = (i, k) => path[clamp(i, 0, path.length - 1)][k],
    line = [];
  for (let i = 0; i < path.length - 1; i++) {
    const steps = max(2, Math.ceil(hypot(at(i + 1, 0) - at(i, 0), at(i + 1, 1) - at(i, 1)) / 3));
    for (let s = 0; s < steps + (i === path.length - 2); s++) {
      const t = s / steps;
      const [x, z, w] = [0, 1, 2].map((k) => {
        const [a, b, c, d] = [at(i - 1, k), at(i, k), at(i + 1, k), at(i + 2, k)];
        return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
      });
      line.push({ x, z, w });
    }
  }
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i],
      b = line[i + 1],
      piece = { a, b, reach, l2: (b.x - a.x) ** 2 + (b.z - a.z) ** 2 },
      wide = max(a.w, b.w) + 14;
    for (let x = floor((min(a.x, b.x) - wide) / square); x <= (max(a.x, b.x) + wide) / square; x++)
      for (let z = floor((min(a.z, b.z) - wide) / square); z <= (max(a.z, b.z) + wide) / square; z++) {
        const key = x * 1000 + z;
        if (!squares.has(key)) squares.set(key, []);
        squares.get(key).push(piece);
      }
  }
  const [p, q] = line.slice(-2),
    l = hypot(q.x - p.x, q.z - p.z);
  Object.assign(reach, { end: { ...q, dx: (q.x - p.x) / l, dz: (q.z - p.z) / l } });
  return line;
});
// Ponds are asked for hundreds of thousands of times. As a class of their own they stay quick: a plain object
// shares its inner shape with every other on the page that begins with the same names, and one of those with
// something else in it makes all of them slow.
class Basin {
  constructor({ x, z, a, b, level, deep, calm = 1, isle = 0, ice = false }) {
    Object.assign(this, { x, z, a, b, level, deep, calm, isle, ice: !!ice });
  }
}
const basins = [
  ...reaches.filter((r) => r.pond).map(
    (r) => ({
      x: r.pond[0],
      z: r.pond[1],
      a: r.pond[2],
      b: r.pond[3],
      level: r.level,
      deep: 2,
      ice: r.ice,
    })
  ),
  ...pools,
].map((p) => new Basin(p));
// The pond beside each town, for the map.
export const ponds = basins
  .filter((p) => p.deep > 1.5)
  .map(({ x, z, a, b }) => ({ zone: landOf(x, z), x, z, a, b }));
// Metres from the edge of a pond, below zero inside. The shore swings in and out so that no two are alike.
function shore(p, x, z) {
  const dx = x - p.x,
    dz = z - p.z,
    a = atan2(dz, dx),
    r = 1
      + p.calm * (0.09 * sin(2 * a + p.x) + 0.06 * sin(3 * a + p.z) + 0.035 * sin(5 * a + p.x * 2)),
    d = hypot(dx, dz),
    edge = (r * p.a * p.b) / hypot(p.b * cos(a), p.a * sin(a));
  return p.isle ? max(d - edge, p.isle * (0.94 + 0.12 * sin(3 * a)) - d) : d - edge;
}
const none = { gap: 99, level: 0, deep: 0, ice: false, dx: 0, dz: 0 };
// The nearest water: metres to its edge (below zero inside), its level, its greatest depth and its current.
function wet(x, z) {
  let best = none;
  const pieces = squares.get(squareOf(x, z));
  if (pieces)
    for (const piece of pieces) {
      const { a, b, reach, l2 } = piece,
        { end } = reach,
        t = ((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / l2;
      // Above a fall the water ends in a straight brink.
      if (reach.open && (x - end.x) * end.dx + (z - end.z) * end.dz > 0 && hypot(x - end.x, z - end.z) < 14)
        continue;
      const u = clamp(t, 0, 1),
        gap = hypot(x - a.x - (b.x - a.x) * u, z - a.z - (b.z - a.z) * u) - mix(a.w, b.w, u);
      if (gap < best.gap || (best.gap < 0 && gap < 0 && reach.level > best.level)) {
        const l = Math.sqrt(l2);
        best = {
          gap,
          level: reach.level,
          deep: 0.85,
          ice: !!reach.ice,
          dx: (b.x - a.x) / l,
          dz: (b.z - a.z) / l,
        };
      }
    }
  for (const p of basins) {
    if (abs(x - p.x) > p.a * 1.2 + 14 || abs(z - p.z) > p.b * 1.2 + 14) continue;
    const gap = shore(p, x, z);
    if (gap < best.gap) best = { ...best, gap, level: p.level, deep: p.deep, ice: !!p.ice };
    // Where a stream enters a pond the bed goes on deepening.
    else if (best.gap < 0 && gap < 0) best.deep = p.deep;
  }
  return best;
}
const bed = ({ gap, deep }, x, z) => min(
  shallow(x, z),
  deep * smooth(0, deep > 1.2 ? 4.4 : 2.1, -gap) ** 0.8,
);
const hole = (x, z) => hypot(x - icehole.x, z - icehole.z) < icehole.r;

/* Roads and bridges */

// `along` is the way the road runs. The deck is a rectangle with a hump.
export const bridges = [
  { x: 27, z: roadZ(27), along: 'x', length: 11, width: 3.6, hump: 0.75, zone: 0 },
  { x: 212, z: roadZ(212), along: 'x', length: 10, width: 3.4, hump: 0.55, zone: 1, wood: true },
  { x: 360 + roadX(36), z: 36, along: 'z', length: 10.5, width: 3.2, hump: 0.35, zone: 2, wood: true },
  { x: 27, z: -180 + roadZ(27), along: 'x', length: 11, width: 3.6, hump: 0.85, zone: 5 },
  // No road leads over this one, only the path to the den in the Violet Reach.
  { x: 208.6, z: -134, along: 'x', length: 8.6, width: 2.6, hump: 0.4, zone: 4, wood: true },
];
const spanAt = (x, z) =>
  bridges.find((b) => {
    const [along, across] = b.along === 'x' ? [x - b.x, z - b.z] : [z - b.z, x - b.x];
    return abs(along) <= b.length / 2 && abs(across) <= b.width / 2 + 0.2;
  });
// The railings stop a walker. Circles close enough together make a wall, open at both ends.
export const railings = bridges.flatMap((b) => {
  const posts = [];
  for (const side of [-1, 1])
    for (let t = -b.length / 2 + 0.2; t <= b.length / 2; t += 0.8) {
      const across = side * (b.width / 2 + 0.05);
      posts.push({
        x: b.x + (b.along === 'x' ? t : across),
        z: b.z + (b.along === 'x' ? across : t),
        r: 0.22,
        h: 1.1,
      });
    }
  return posts;
});

/* The whole shape */

// How rough each land is.
const roughness = [1, 1.1, 0.4, 0.95, 1.05, 1.15];
// How high the hills outside the map rise on each side, by town.
const walls = [
  { w: 25 },
  {},
  { e: 17 },
  { e: 31, n: 30 },
  { n: 27 },
  { n: 38, w: 34 },
];
const cell = 1.5,
  lattice = { x: -96, z: -276, wide: 369, tall: 249 };

export function landscape(seed, sites) {
  const p = (seed % 1024) * 0.014;
  // Smooth shares of the three columns of towns.
  const columns = (x) => {
    const a = smooth(45, 135, x),
      b = smooth(225, 315, x);
    return [1 - a, a - b, b];
  };
  // The height of the open country between the towns. The land steps down from north to south over a line of
  // cliffs. A road takes the gentle way, so it cuts a pass through them.
  function country(x, z, gentle) {
    const c = columns(x),
      slope = smooth(-134, -44, z);
    let y = 0,
      rough = 0;
    let brink = -71.5 + 4.5 * sin(x * 0.051) + 5 * (noise(x * 0.09, 4.5) - 0.5);
    for (const f of falls) if (abs(f.z + 73) < 9) brink = mix(brink, f.z + 0.8, smooth(17, 5, abs(x - f.x)));
    const drop = smooth(brink - 2.2, brink + 2.2, z);
    for (let k = 0; k < 3; k++) {
      if (!c[k]) continue;
      const down = gentle ? slope : mix(slope, drop, [0.78, 0.7, 0.7][k]);
      y += c[k] * mix(levels[5 - k], levels[k], down);
      rough += c[k] * mix(roughness[5 - k], roughness[k], slope);
    }
    const [tx, tz] = towns[landOf(x, z)];
    const ramp = smooth(21, 62, hypot(x - tx, z - tz));
    const hills =
      sin(x * 0.055 + p) * cos(z * 0.052) * 3.6 +
      sin((x + z) * 0.112 + p) * 1.2 +
      (noise(x * 0.036 + p, z * 0.036) - 0.5) * 5.4;
    const knolls = gentle ? 0 : (noise(x * 0.15, z * 0.15 + p) - 0.5) * 1.15;
    return y + (hills * (gentle ? 0.5 : 1) + knolls) * rough * ramp;
  }
  // Beyond the edge the ground climbs into steep hills, or drops away to the southern sea.
  function beyond(x, z, y) {
    const ew = west - x,
      ee = x - east,
      en = north - z,
      es = z - south,
      e = hypot(max(0, ew, ee), max(0, en, es));
    if (e <= 0) return y;
    const c = columns(x),
      upper = smooth(-130, -50, z);
    const side = (key) => {
      let h = 0;
      for (let k = 0; k < 3; k++) h += c[k] * mix(walls[5 - k][key] || 0, walls[k][key] || 0, upper);
      return h;
    };
    const climb = (d) => smooth(-2, 40, d) * 0.72 + smooth(30, 84, d) * 0.5;
    const rough = 0.62 + 0.75 * crests(x * 0.021 + 3, z * 0.021) + 0.22 * (noise(x * 0.1, z * 0.1) - 0.5);
    let up = 0;
    if (ew > 0) up = max(up, side('w') * climb(ew));
    if (ee > 0) up = max(up, side('e') * climb(ee));
    if (en > 0) up = max(up, side('n') * climb(en));
    y += up * rough;
    if (es > -4) {
      // Headlands reach out where the coast meets the hills.
      const out = es + 9 * (noise(x * 0.045, 9) - 0.5) + 5 * (noise(x * 0.14, 2) - 0.5) - up * 0.9;
      y = mix(y, seaLevel - 5, smooth(1, 13, out));
    }
    return y;
  }
  const forms = landforms.flatMap((list, i) => list.map((f) => shift(f, towns[i])));
  function wild(x, z) {
    let y = country(x, z, false);
    for (const f of forms) if (abs(x - (f.x ?? f.x0)) < 60 && abs(z - (f.z ?? f.z0)) < 60) y += rise(f, x, z);
    // Nothing but the streams reaches down to the level of the sea.
    const low = mix(-2.3, 0.2, smooth(50, 86, z));
    if (y < low + 1.5) y = low + 1.5 * exp((y - low - 1.5) / 1.5);
    return beyond(x, z, y);
  }
  // The roads keep an even grade of their own, worked out once for every metre and a half.
  const lanes = {};
  function lane(key, at, t) {
    const profile = (lanes[key] ??= []),
      i = floor(t / 3),
      point = (k) => {
        if (profile[k] !== undefined) return profile[k];
        let y = 0;
        for (let s = -2; s <= 2; s++) {
          const [x, z] = at((k + s * 1.6) * 3),
            out = hypot(max(0, west - x, x - east), max(0, north - z, z - south));
          y += country(x, z, true) + 10 * smooth(24, 78, out);
        }
        return (profile[k] = y / 5);
      };
    return mix(point(i), point(i + 1), t / 3 - i);
  }
  // The pass that a road takes through the hills outside: a jagged notch with a high sill, so that the giants
  // on the horizon look in over solid rock. `across` is measured from the line of sight, `level` is that of
  // the road.
  function pass(y, x, z, across, out, level, wall) {
    if (out < 6 || !wall) return y;
    const broken = noise(x * 0.17 + 31, z * 0.17),
      sill = level + 2 * smooth(24, 46, out) + 2.6 * (noise(x * 0.31, z * 0.13 + 8) - 0.5),
      // One shoulder leans back and the other stands steep, and both climb in broken steps.
      rise = abs(across + 3 * (broken - 0.5)) * (across < 0 ? 0.8 : 1.35),
      tread = 4.2 + 2.6 * noise(z * 0.09 + 3, across > 0 ? 5 : 1),
      step = floor(rise / tread) + smooth(0.5, 0.86, rise / tread - floor(rise / tread)),
      notch = sill + mix(rise, step * tread, 0.8) + 2.4 * (broken - 0.5);
    const low = max(y, sill - max(0, abs(across) - 11) * 1.6 - 40 * smooth(30, 18, out));
    return mix(y, min(low, notch), smooth(6, 20, out));
  }
  const gates = sites.filter((s) => s.kind === 'portal');
  const grounds = sites.map((s) => ({
    ...s,
    level: s.kind === 'portal' ? undefined : country(s.x, s.z, true),
  }));
  function ground(x, z) {
    let y = wild(x, z);
    // Camps, dens and lairs sit on level clearings. A dungeon gate lies level with the road that leads to it.
    for (const s of grounds) {
      const d = hypot(x - s.x, z - s.z);
      if (d > s.r * 0.72 + 11) continue;
      s.level ??= lane('z' + (s.z < -90), (t) => [t, eastRoad(s.z < -90 ? -180 : 0, t)], s.x);
      y = mix(s.level, y, smooth(0, 1, (d - s.r * 0.72) / 11));
    }
    // Lay each road level from side to side, and let its banks run out into the hill. Between the hills
    // outside the banks are cliffs.
    const cut = (d, level, out = 0) => {
      const width = mix(4.5 + abs(y - level) * 1.15, 3 + abs(y - level) * 0.5, smooth(2, 16, out));
      if (d < 2.9 + width) y = mix(level - 0.16, y, smooth(2.5, 2.9 + width, d));
    };
    const k = clamp(Math.round(x / 180), 0, 2),
      column = k * 180,
      row = z < -90 ? -180 : 0,
      town = row ? 5 - k : k;
    const sea = smooth(4, 12, z - south);
    if (abs(x - column) < 75 && sea < 1) {
      const level = lane('x' + column, (t) => [northRoad(column, t), t], z),
        out = north - z;
      y = pass(y, x, z, x - column, out, level, walls[town].n);
      cut(abs(x - northRoad(column, z)) + 60 * sea, level, out);
    }
    if (abs(z - row) < 75) {
      const level = lane('z' + (row < 0), (t) => [t, eastRoad(row, t)], x),
        out = max(west - x, x - east);
      y = pass(y, x, z, z - row, out, level, x < 0 ? walls[town].w : walls[town].e);
      cut(abs(z - eastRoad(row, x)), level, out);
    }
    for (const s of gates)
      if (abs(x - s.x) < 22 && z > s.z && z < s.z + 24)
        cut(max(0, hypot(x - s.x, z - clamp(z, s.z + 1, s.z + 15)) - 2.6), s.level ?? y);
    y -= hollow(x, z);
    // A chasm has opened across the northern pass of the Ash March.
    if (z < -272 && abs(x - 360) < 80) {
      const rim = -283.5 + 2.6 * sin(x * 0.13) + 2 * noise(x * 0.2, 3);
      y -= 17 * smooth(-6.4, -3.6, -abs(z - rim)) * smooth(80, 50, abs(x - 360));
    }
    // Streams and ponds sink into it all, between banks that slope down to the water.
    const w = wet(x, z);
    if (w.gap < 0) return w.ice && !hole(x, z) ? w.level : w.level - bed(w, x, z);
    if (w.gap < 14) {
      const bank = w.level + 0.1 + w.gap * 0.22;
      y = mix(bank, y, smooth(0.4, 3.4 + min(9, abs(y - bank) * 1.2), w.gap));
    }
    // The coast breaks off below the mouth of a stream.
    for (const f of falls)
      if (z > f.z && f.z > south && abs(x - f.x) < 10)
        y = mix(y, min(y, f.top - 0.3 - 4.5 * smooth(0, 2.4, z - f.z)), smooth(10, 5, abs(x - f.x)));
    return y;
  }
  // The mesh, the feet and the camera all read the same corners, worked out when somebody first asks.
  const corners = new Float32Array(lattice.wide * lattice.tall).fill(NaN);
  const corner = (i, j) => {
    const k = j * lattice.wide + i;
    if (corners[k] !== corners[k]) {
      const x = lattice.x + i * cell,
        z = lattice.z + j * cell;
      // The hills outside are drawn twice as coarse. Along the seam every other corner lies on their edge.
      if ((x === west || x === east) && (z - north) % (2 * cell))
        corners[k] = (corner(i, j - 1) + corner(i, j + 1)) / 2;
      else if ((z === north || z === south) && (x - west) % (2 * cell))
        corners[k] = (corner(i - 1, j) + corner(i + 1, j)) / 2;
      else corners[k] = ground(x, z);
    }
    return corners[k];
  };
  function land(x, z) {
    const u = (x - lattice.x) / cell,
      v = (z - lattice.z) / cell,
      i = floor(u),
      j = floor(v);
    if (i < 0 || j < 0 || i >= lattice.wide - 1 || j >= lattice.tall - 1) return ground(x, z);
    const a = u - i,
      b = v - j;
    return a + b < 1
      ? corner(i, j) * (1 - a - b) + corner(i + 1, j) * a + corner(i, j + 1) * b
      : corner(i + 1, j + 1) * (a + b - 1) + corner(i, j + 1) * (1 - a) + corner(i + 1, j) * (1 - b);
  }
  const decks = bridges.map((b) => {
    const [x, z] = b.along === 'x' ? [b.length / 2 + 0.3, 0] : [0, b.length / 2 + 0.3];
    return { from: land(b.x - x, b.z - z), to: land(b.x + x, b.z + z) };
  });
  function height(x, z) {
    if (dungeonAt(x)) return 0;
    const b = spanAt(x, z);
    if (!b) {
      const floor = deck(x, z);
      return floor === null ? land(x, z) : levels[landOf(x, z)] + floor;
    }
    const { from, to } = decks[bridges.indexOf(b)];
    return deckAt(b, from, to, ((b.along === 'x' ? x - b.x : z - b.z) + b.length / 2) / b.length);
  }
  // The bare ground, under every bridge and floor.
  height.land = land;
  height.decks = decks;
  return height;
}
export const deckAt = (b, from, to, t) => mix(from, to, t) + b.hump * sin(PI * clamp(t, 0, 1)) ** 0.9;
const shift = (f, [x, z]) =>
  f.kind === 'ridge'
    ? { ...f, x0: f.x0 + x, x1: f.x1 + x, z0: f.z0 + z, z1: f.z1 + z }
    : { ...f, x: f.x + x, z: f.z + z };

/* Questions about a place */

// Whoever knows about a place outside these six regions, or null.
const afield = (x, z) => (dungeonAt(x) ? null : beyond(x, z));

// Metres of water over the ground, 0 on dry land, on a bridge and on ice.
export function waterDepth(x, z) {
  if (afield(x, z)) return afield(x, z).depth(x, z);
  if (dungeonAt(x) || spanAt(x, z) || deck(x, z) !== null) return 0;
  const w = wet(x, z);
  return w.gap >= 0 || (w.ice && !hole(x, z)) ? 0 : bed(w, x, z);
}
// The water at a place, also under a bridge and beneath ice: { gap, level, depth, ice, dx, dz }, or null when
// it is further than `near` metres away. `gap` counts from the edge, below zero inside.
export function waterAt(x, z, near = 0) {
  if (afield(x, z)) return afield(x, z).water(x, z, near);
  const w = dungeonAt(x) ? none : wet(x, z);
  return w.gap > near ? null : { ...w, depth: w.gap < 0 ? bed(w, x, z) : 0 };
}
export function groundAt(x, z) {
  if (dungeonAt(x)) return 'stone';
  if (afield(x, z)) return afield(x, z).footing(x, z);
  const b = spanAt(x, z);
  if (b) return b.wood ? 'wood' : 'stone';
  const id = landOf(x, z),
    [tx, tz] = towns[id],
    w = wet(x, z),
    floor = footing(x, z);
  if (floor) return floor;
  if (w.gap < 0) return w.ice && !hole(x, z) ? 'stone' : 'water';
  if (hypot(x - tx, z - tz) < 12.5) return 'stone';
  const road = min(abs(x - tx - roadX(z)), abs(z - tz - roadZ(x)));
  if (road < 2.6) return 'road';
  if (id === 5) return 'snow';
  if (w.gap < 1) return 'sand';
  if (road < 3.6) return 'dirt';
  return id === 3 ? 'ash' : 'grass';
}
// Whether one step climbs a face that nobody can walk up, steeper than about fifty degrees.
export function tooSteep(height, x, z, toX, toZ) {
  const run = hypot(toX - x, toZ - z);
  if (run < 1e-4) return false;
  const from = height(x, z),
    up = (k) => height(x + (toX - x) * k, z + (toZ - z) * k) - from > 0.86;
  // Behind a tooth of rock the ground may be low again, so the step itself is asked about as well.
  return up(0.7 / run) || (run < 0.7 && up(1));
}
