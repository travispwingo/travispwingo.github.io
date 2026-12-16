import * as T from './lib/three.module.min.js';
import { surface } from './paint.js';
import { sweep, portrait } from './portraits.js';

const gold = 0xe4a64a,
  iron = 0x3d3441,
  hide = 0x59332a;
const skin = [0xe5a371, 0xf8b88b, 0x759743, 0xd98e5c];

// A sequence of fitted elliptical sections. Each hem dips along the front,
// lifts over the hip and bevels back into the layer beneath it.
function shell(rings, dip = 0, sides = 16) {
  const g = new T.PlaneGeometry(1, 1, sides, rings.length - 1);
  const { position, uv } = g.attributes,
    tones = [];
  for (let i = 0; i < position.count; i++) {
    const j = Math.floor(i / (sides + 1)),
      [y, w, d, c = 0, tint = 1] = rings[j];
    const a = (uv.getX(i) - 0.5) * 2 * Math.PI,
      co = Math.cos(a),
      si = Math.sin(a);
    const fall = (1 - Math.abs(si)) * 0.77 + co * co * 0.23;
    position.setXYZ(i, w * 0.5 * si, y - (dip * fall * j) / (rings.length - 1), c + d * 0.5 * co);
    tones.push(tint * (0.88 + 0.12 * co * co));
  }
  g.setAttribute('tone', new T.Float32BufferAttribute(tones, 1));
  g.computeVertexNormals();
  return g;
}

const chest = shell(
  [
    [1.84, 0.33, 0.32, 0, 0.54],
    [1.796, 0.573, 0.393],
    [1.708, 0.744, 0.461, 0.011],
    [1.6, 0.743, 0.489, 0.026, 1.18],
    [1.509, 0.668, 0.451, 0.027],
    [1.449, 0.589, 0.411, 0.01, 0.81],
    [1.417, 0.523, 0.337, 0, 0.46],
  ],
  0.068,
);
const bodice = shell(
  [
    [1.86, 0.261, 0.277],
    [1.77, 0.441, 0.309],
    [1.72, 0.543, 0.386, 0.026],
    [1.601, 0.584, 0.456, 0.039],
    [1.548, 0.547, 0.413, 0.029],
    [1.455, 0.433, 0.337, 0.009, 0.76],
    [1.331, 0.382, 0.319],
    [1.187, 0.466, 0.368],
  ],
  0.022,
);
const muscle = shell(
  [
    [1.847, 0.299, 0.289, 0, 0.63],
    [1.782, 0.699, 0.414],
    [1.673, 0.771, 0.483],
    [1.578, 0.735, 0.494, 0.009, 1.21],
    [1.525, 0.634, 0.455, 0, 0.768],
    [1.489, 0.574, 0.405, 0, 0.6],
    [1.442, 0.557, 0.396, 0, 1.079],
    [1.397, 0.541, 0.389, 0, 0.716],
    [1.35, 0.527, 0.379, 0, 1.065],
    [1.302, 0.501, 0.37, 0, 0.73],
    [1.245, 0.491, 0.369],
    [1.121, 0.486, 0.339],
  ],
  0.023,
  28,
);
const physique = muscle.attributes.position;
for (let i = 0; i < physique.count; i++) {
  const x = physique.getX(i),
    y = physique.getY(i),
    z = physique.getZ(i);
  if (z > 0)
    physique.setZ(
      i,
      z +
        (0.049 * Math.exp(-((y - 1.621) ** 2) / 0.009) + 0.023) *
          Math.sin(Math.PI * Math.min(1, Math.abs(x) * 3.18)) -
        0.019 * Math.exp(-x * x * 490),
    );
}
muscle.computeVertexNormals();
const waist = shell([
  [1.575, 0.584, 0.403],
  [1.432, 0.56, 0.383],
  [1.311, 0.465, 0.339],
  [1.233, 0.51, 0.38],
  [1.125, 0.551, 0.375],
]);
const hip = shell(
  [
    [0.51, 0.75, 0.83],
    [0.43, 0.856, 0.933],
    [0.21, 0.919, 0.929],
    [0.053, 0.983, 0.997],
    [-0.23, 1.04, 1.017],
    [-0.356, 1.034, 0.981, 0, 0.83],
    [-0.48, 0.977, 0.931, 0, 0.45],
  ],
  0.121,
  12,
);
const shoulder = shell(
  [
    [0.538, 0.13, 0.13],
    [0.484, 0.53, 0.514],
    [0.36, 0.775, 0.73],
    [0.17, 0.897, 0.91],
    [-0.119, 0.939, 0.973],
    [-0.336, 1.019, 0.99],
    [-0.363, 1.04, 1.02],
    [-0.459, 0.96, 0.958, 0, 0.57],
    [-0.474, 0.5, 0.54, 0, 0.423],
  ],
  0.191,
  16,
);
const hem = shell(
  [
    [-0.278, 1.032, 1.007, 0, 0.77],
    [-0.296, 1.064, 1.036, 0, 1.24],
    [-0.373, 1.092, 1.067],
    [-0.44, 1.044, 1.043, 0, 0.68],
    [-0.46, 1.01, 1, 0, 0.51],
  ],
  0.113,
  16,
);
const leaf = shell(
  [
    [0.51, 0.1, 0.078],
    [0.397, 0.525, 0.33],
    [0.22, 0.872, 0.55],
    [0.027, 1, 0.95],
    [-0.13, 0.845, 0.802],
    [-0.292, 0.525, 0.749],
    [-0.5, 0.01, 0.1],
  ],
  0,
  8,
);

function pauldrons(p, race, side, plate, fabric, jewel, job, ornate) {
  const orc = race === 2,
    elf = race === 1,
    dwarf = race === 3;
  const sign = side;
  const x = (orc ? 0.429 : elf ? 0.316 : 0.382) * sign;
  const dominant = side === 1;
  const flare =
    (elf ? 0.334 : orc ? 0.599 : dwarf ? 0.521 : 0.471) *
    (job === 0 ? (dominant ? 1.14 : 1.01) : job === 1 ? (dominant ? 0.94 : 0.846) : 0.9);
  const edging = orc ? 0xa68464 : gold;
  const angle = side * -0.432;
  for (let j = 0; j < (elf || (job === 1 && !dominant) ? 1 : 2); j++) {
    const y = 1.694 + j * 0.096,
      w = flare * (1 - j * 0.016);
    const place = (shape, color, tile) =>
      p(shape, color, x - j * 0.03 * side, y, 0, w, 0.318, w * 1.08, 0, 0, angle, tile);
    place(shoulder, elf ? fabric : plate, elf ? surface.fabric : surface.armor);
    place(hem, ornate || j === 0 ? edging : plate, ornate || j === 0 ? surface.gold : surface.armor);
  }
  const flourish = (path, r, d, tint, tile = surface.gold) =>
    sweep(
      p,
      path.map(([u, y, z]) => [u * side, y, z]),
      r,
      d,
      tint,
      tile,
    );
  if (elf) {
    for (let j = 0; j < 3; j++)
      for (let k = -2; k <= 2; k++) {
        const a = k * 0.67,
          end = 0.211 - j * 0.032;
        const tilt = -side * (2.054 - j * 0.126);
        const color = [0x145335, 0x327338, 0x6e9133][j];
        const X = x + Math.cos(a) * end * side - 0.069 * side;
        const z = Math.sin(a) * end * 1.07;
        p(
          leaf,
          color,
          X,
          1.677 + j * 0.081,
          z,
          0.153,
          0.354 - j * 0.029,
          0.087,
          0,
          -a * side,
          tilt,
          surface.fabric,
        );
        p(
          leaf,
          j === 2 ? gold : 0x8faf39,
          X,
          1.698 + j * 0.081,
          z,
          0.021,
          0.353 - j * 0.029,
          0.095,
          0,
          -a * side,
          tilt,
        );
      }
  } else if (dwarf) {
    // A wind-swept fur collar with warm ends and a cool dense undercoat.
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 11; i++) {
        const a = i * 0.365 - 1.82,
          depth = Math.sin(a) * 0.226;
        const end = 0.387 + 0.248 * Math.cos(a) - j * 0.089;
        const y = 1.695 + 0.093 * j + 0.041 * Math.cos(i * 4);
        flourish(
          [
            [0.244, 1.813, depth * 0.36],
            [0.389, 1.971 + j * 0.045, depth * 0.72],
            [end, 1.816 + j * 0.062, depth],
            [end + 0.035, y, depth * 1.28],
          ],
          0.051,
          0.057,
          [0xb49375, 0xe0bc8a, 0x977358][(i + j) % 3],
          surface.hair,
        );
      }
  } else if (orc) {
    for (let i = -1; i <= 1; i++) {
      const z = 0.164 * i;
      const rise = (i === 0 ? 0.325 : 0.167) * (dominant ? 1.09 : 0.64);
      flourish(
        [
          [0.508, 1.769, z * 0.72],
          [0.529, 1.852, z * 0.91],
          [0.624, 1.849 + rise * 0.28, z * 1.19],
          [0.659, 1.826 + rise, z * 1.47],
        ],
        0.073,
        0.07,
        0xb68753,
        surface.gold,
      );
    }
    p('scallop', iron, 0.516 * side, 1.828, 0, 0.214, 0.089, 0.187, 0, 0, angle);
  } else if (job === 0 || ornate) {
    // A swept gilded harness over each shoulder, with a relief of a sun lion.
    for (const z of [-1, 1]) {
      flourish(
        [
          [0.226, 1.74, 0.151 * z],
          [0.238, 1.971, 0.202 * z],
          [0.401, 2.076, 0.147 * z],
          [0.538, 1.824, 0.152 * z],
        ],
        0.018,
        0.02,
        gold,
      );
      const detail = (shape, color, x, y, d, w, h, b, tilt = 0) =>
        p(shape, color, x * side, y, d * z, w, h, b, 0, 0, tilt * side, surface.gold);
      for (let k = -2; k <= 2; k++)
        detail(
          'lock',
          k % 2 ? 0xc38032 : gold,
          0.437 + 0.029 * k,
          1.754 - 0.009 * k * k,
          0.243,
          0.075,
          0.215,
          0.063,
          0.27 * k,
        );
      detail('head', gold, 0.437, 1.769, 0.27, 0.156, 0.155, 0.104);
      detail('detail', 0xe6ae55, 0.448, 1.735, 0.311, 0.103, 0.085, 0.078);
      detail('detail', 0x442123, 0.455, 1.747, 0.348, 0.05, 0.032, 0.026);
      for (const k of [-1, 1])
        detail('detail', 0x48301f, 0.446 + 0.031 * k, 1.786, 0.311, 0.033, 0.018, 0.019, 0.278 * k);
    }
  }
  for (const z of [-1, 1]) {
    const k = elf ? 0.252 : 0.266;
    p('gem', edging, side * k, 1.752, 0.181 * z, 0.11, 0.133, 0.087, 0, 0, angle);
    p('gem', jewel, side * k, 1.752, 0.205 * z, 0.067, 0.088, 0.06, 0, 0, angle);
  }
}

export function costume(p, race, plate, fabric, etched, crown, job, ornate) {
  const elf = race === 1,
    orc = race === 2,
    dwarf = race === 3;
  const width = elf ? 0.841 : dwarf ? 1.142 : orc ? 1.101 : 1;
  const dress = (g, c, tile, s = width) => p(g, c, 0, 0, 0, s, 1, 1, 0, 0, 0, tile);
  if (elf) dress(bodice, fabric, surface.fabric, 1);
  else {
    if (orc) dress(muscle, skin[race], surface.skin);
    else {
      dress(waist, iron, surface.armor);
      dress(chest, plate, surface.armor);
    }
  }
  p('scallop', fabric, 0, 1.05, 0, 0.577 * width, 0.417, 0.428, 0, 0, 0, surface.fabric);
  if (job >= 2) {
    // The split robe moves with the legs. Its central panel hangs from the belt.
    p(
      'tabard',
      fabric,
      0,
      0.777,
      0.264,
      elf ? 0.287 : 0.337,
      0.82,
      0.287,
      -0.157,
      0,
      0,
      surface.vanguard + job,
    );
  } else
    p(
      'tabard',
      fabric,
      0,
      job === 1 ? 0.929 : 0.85,
      0.242,
      elf ? 0.294 : 0.33,
      job === 1 ? 0.55 : 0.75,
      0.19,
      -0.142,
      0,
      0,
      surface.vanguard + job,
    );
  p('drum', hide, 0, 1.182, 0.004, 0.597 * width, 0.123, 0.458, 0, 0, -0.095, surface.leather);
  p('drum', 0x522d1c, 0, 1.107, 0.029, 0.754 * width, 0.068, 0.547, 0, 0, 0.212, surface.leather);
  p('shield', gold, 0.136 * width, 1.135, 0.297, 0.081, 0.091, 0.028, 0, 0.283, 0.197);
  p('shield', gold, 0, 1.174, 0.254, 0.156, 0.142, 0.056);
  p('gem', etched, 0, 1.174, 0.285, 0.081, 0.083, 0.044);
  if (elf) {
    p('drum', gold, 0, 1.813, 0, 0.308, 0.021, 0.302);
    p('drum', fabric, 0, 1.839, 0, 0.282, 0.094, 0.294, 0, 0, 0, surface.fabric);
    p('drum', gold, 0, 1.877, 0, 0.295, 0.019, 0.311);
  }
  if (!elf) {
    p(
      'taper',
      orc ? fabric : plate,
      0,
      1.819,
      0,
      0.394,
      0.169,
      0.348,
      Math.PI,
      0,
      0,
      orc ? surface.fabric : surface.armor,
    );
    p('drum', orc ? hide : gold, 0, 1.88, 0, 0.396, 0.029, 0.354);
  }
  for (const side of [-1, 1]) {
    pauldrons(p, race, side, plate, fabric, etched, job, ornate);
    p(
      'bracer',
      hide,
      side * width * 0.266,
      1.077,
      0.228,
      0.085,
      0.188,
      0.089,
      -0.116,
      0,
      side * 0.144,
      surface.leather,
    );
    p('bead', gold, side * width * 0.266, 1.14, 0.277, 0.047, 0.048, 0.032);
    const line = (path, r, d, c, tile) =>
      sweep(
        p,
        path.map(([u, y, z]) => [side * u * width, y, z]),
        r,
        d,
        c,
        tile,
      );
    if (!orc) {
      for (let i = 0; i < (ornate ? 2 : 1); i++) {
        const y = 1.293 + i * 0.149;
        line(
          [
            [0, y, 0.186 + i * 0.024],
            [0.074, y + 0.087, 0.216 + i * 0.037],
            [0.197, y + 0.062, 0.161 + i * 0.009],
            [0.291, y + 0.23, 0.057],
          ],
          0.017,
          0.021,
          gold,
          surface.gold,
        );
      }
      line(
        [
          [0, 1.503, 0.278],
          [0.033, 1.776, 0.279],
          [0.169, 1.654, 0.242],
          [0.31, 1.796, 0.109],
        ],
        0.021,
        0.018,
        gold,
        surface.gold,
      );
    }
    for (let i = 0; i < (job === 0 ? 2 : 1); i++) {
      const x = side * width * (0.222 + i * 0.017),
        y = 1.022 - i * 0.112;
      p(
        hip,
        elf ? fabric : plate,
        x,
        y,
        0,
        0.221 + i * 0.011,
        0.205,
        0.407,
        0,
        0,
        -side * 0.113,
        elf ? surface.fabric : surface.armor,
      );
      p(
        'scallop',
        ornate ? gold : hide,
        x,
        y - 0.079,
        0,
        0.225 + i * 0.01,
        0.036,
        0.408,
        0,
        0,
        -side * 0.113,
      );
      p(
        'bead',
        gold,
        side * width * (0.113 + i * 0.054),
        1.181 - side * 0.015,
        0.224 - i * 0.021,
        0.029,
        0.035,
        0.023,
      );
    }
  }
  if (orc) {
    sweep(
      p,
      [
        [-0.302, 1.283, 0.011],
        [-0.142, 1.426, 0.396],
        [0.184, 1.615, 0.394],
        [0.313, 1.771, 0.129],
      ],
      0.066,
      0.033,
      hide,
      surface.leather,
      12,
      8,
    );
    for (let j = -1; j <= 1; j++)
      p(
        'shield',
        0xb18d5f,
        0.094 * j,
        1.534 + 0.069 * j,
        0.355 - 0.022 * j * j,
        0.076,
        0.091,
        0.039,
        0,
        0.263 * j,
        -0.263,
      );
  } else {
    const cy = elf ? 1.718 : 1.701,
      z = elf ? 0.199 : 0.247;
    p('gem', gold, 0, cy, z, 0.175, 0.228, 0.087);
    p('gem', etched, 0, cy, z + 0.037, 0.106, 0.133, 0.069);
    p('gem', gold, 0, cy - 0.122, z + 0.012, 0.04, 0.142, 0.048);
  }
  // Move the entire head assembly around its neck pivot, keeping the ears,
  // hair, diadem, skin painting and tusks in the same local coordinates.
  const headScale = orc ? 1.224 : dwarf ? 1.151 : elf ? 1.017 : 1.046;
  const head = (shape, color, x, y, z, w, h, d, ...args) =>
    p(
      shape,
      color,
      x * headScale,
      1.93 + (y - 1.93) * headScale - (orc ? 0.093 : dwarf ? 0.034 : 0),
      z * headScale + (orc ? 0.18 : dwarf ? 0.052 : 0),
      w * headScale,
      h * headScale,
      d * headScale,
      ...args,
    );
  portrait(head, race, crown, etched);
}
