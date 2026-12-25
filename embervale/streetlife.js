// What people leave outside their doors: a line of washing in every town, each with its own idea of clothes.
import { surface } from './paint.js';
import { ink, plain } from './masonry.js';

const { sin, cos, round } = Math;
const { oak } = ink;
const line = 2.15, // metres up
  reach = 1.9; // from the middle to each post
const rope = (x) => line - 0.2 * (1 - (x / reach) ** 2);

// One piece of cloth of w by `drop` metres, pegged to the rope at x. shape(v) narrows or widens it on the way
// down.
function piece(
  b, x, w, drop, color, { shape = () => 1, tile = surface.fabric, tone, lift = 0, lean = 0 } = {}
) {
  b.sheet(
    (u, v) => {
      const a = x + (u - 0.5) * w * shape(1 - v) + lean * (1 - v);
      return [a, rope(x + (u - 0.5) * w) - lift - (1 - v) * drop, 0.05 * sin(u * 9 + v * 2) * (1 - v)];
    },
    color,
    tile,
    { sub: b.still ? [4, 3] : [6, 6], both: true, tone: tone ?? ((u, v) => 0.82 + 0.2 * cos(u * 9 + v * 2)) },
  );
}
const peg = (y, x) => y.box(0xd9b27a, x, rope(x) - 0.07, 0.015, 0.035, 0.13, 0.04, { tile: plain });
const shirt = (b, x, color) => {
  piece(b, x, 0.62, 0.8, color, { shape: (v) => 1 + 0.12 * v });
  for (const s of [-1, 1]) piece(
    b, x + s * 0.36, 0.2, 0.52, color, { lean: s * 0.16, shape: (v) => 1 - 0.2 * v }
  );
};
const breeches = (b, x, color) => {
  piece(b, x, 0.5, 0.26, color);
  for (const s of [-1, 1]) piece(
    b, x + s * 0.13, 0.24, 0.72, color, { lift: 0.24, shape: (v) => 1 - 0.25 * v }
  );
};
const sock = (b, x, color) => {
  piece(b, x, 0.13, 0.4, color);
  piece(b, x + 0.07, 0.24, 0.12, color, { lift: 0.36 });
};
const checked = (u, v) => ((round(u * 6 - 0.5) + round(v * 6 - 0.5)) % 2 ? 0.55 : 1);
const striped = (u) => (round(u * 7 - 0.5) % 2 ? 0.5 : 1);
const loads = [
  // Bellwick: Sunday best and a tablecloth.
  (b) => {
    shirt(b, -1.3, 0xf4efe2);
    piece(b, -0.32, 0.8, 0.85, 0xe25a4a, { tone: checked });
    breeches(b, 0.5, 0x4a6ba6);
    sock(b, 1.02, 0xe8c24a);
    sock(b, 1.32, 0xe8c24a);
  },
  // Ochre Mill: a quilt and flour sacks.
  (b) => {
    piece(b, -0.85, 1.3, 1.15, 0xd98a35, { tone: checked });
    for (const x of [0.3, 0.85]) piece(b, x, 0.42, 0.66, 0xe6d3a4);
    shirt(b, 1.4, 0xa8391f);
  },
  // Reedwatch: a net with its floats, and a mat.
  (b) => {
    for (let k = 0; k <= 12; k++) {
      const x = -1.5 + k * 0.15;
      for (const s of [-1, 1])
        b.sweep(
          [[x, rope(x), 0, 0.012], [x + s * 0.25, rope(x) - 0.65, 0.03, 0.012], [x, rope(x) - 1.3, 0, 0.012]],
          0x8fa38a, { sides: 3, tile: plain }
        );
      if (k % 2 === 0) b.part(
        'ball', k % 4 ? 0xe07a3a : 0xf0e6cf, x, rope(x) - 1.34, 0, 0.13, 0.13, 0.13, 0, 0, 0, plain
      );
    }
    piece(b, 1.1, 0.8, 1, 0x7fa06a, { tile: surface.thatch });
  },
  // Kilnkeep: aprons with holes that sparks have burned.
  (b) => {
    for (const [x, c] of [[-1.15, 0x7a4a30], [-0.2, 0x5d3a2c], [1.25, 0x7a4a30]]) piece(
      b, x, 0.66, 1, c, { tile: surface.leather, shape: (v) => 0.7 + 0.4 * v }
    );
    piece(b, 0.55, 0.5, 0.7, 0xa3211c);
  },
  // Moonspire: robes dyed in the colours of the evening sky.
  (b) => {
    [0x5d2fa6, 0x8a5ad0, 0xd08cff, 0x3f5fc0].forEach(
      (c, k) => piece(
        b, -1.25 + k * 0.82, 0.6, 1.15 + 0.12 * (k % 2), c,
        { tile: k % 2 ? surface.crest : surface.fabric, shape: (v) => 1 + 0.15 * v }
      )
    );
  },
  // Highrest: blankets that froze as stiff as doors within the hour.
  (b) => {
    piece(b, -0.95, 1.1, 1.1, 0x2b6fa8, { tone: striped });
    shirt(b, 0.35, 0xe9e2d0);
    piece(b, 1.3, 0.62, 0.9, 0x8f3a2e, { tone: striped });
  },
];
export function washing(y, id) {
  const wood = [oak, 0x8a5a34, 0x5d4a3a, 0x46302c, 0x4a3558, 0x5a4034][id];
  for (const s of [-1, 1]) {
    y.sweep(
      [[s * (reach + 0.12), -0.3, 0, 0.08], [s * reach, line + 0.12, 0, 0.055]], wood,
      { sides: 6, tile: surface.bark }
    );
    y.strut([s * reach, line - 0.06, -0.32], [s * reach, line - 0.06, 0.32], 0.07, 0.07, wood);
  }
  y.sweep(
    Array.from({ length: 9 }, (_, k) => [(k / 4 - 1) * reach, rope((k / 4 - 1) * reach), 0, 0.012]), 0xd9c79a,
    { sides: 3, tile: plain }
  );
  for (let k = 0; k < 11; k++) peg(y, -1.6 + k * 0.32);
  // The basket it came in.
  y.drum(
    0x8a6436, 2.45, 0.3, [[0, 0.24], [0.3, 0.33], [0.32, 0.28], [0.12, 0.24]],
    { sides: 10, across: 5, tile: surface.hair }
  );
  y.part(
    'ball', [0xf4efe2, 0xe6d3a4, 0x8fa38a, 0x7a4a30, 0x8a5ad0, 0xe9e2d0][id], 2.45, 0.27, 0.3, 0.46, 0.22,
    0.42, 0, 0, 0, plain
  );
  y.linen((x, h) => (id === 5 ? 0.12 : 1) * (rope(x) - h), loads[id]);
  if (id === 5) for (let k = 0; k < 7; k++) y.sweep(
    [
      [-1.4 + k * 0.46, rope(-1.4 + k * 0.46), 0.03, 0.02],
      [-1.4 + k * 0.46, rope(0) - 0.16 - 0.1 * (k % 3), 0.03, 0.003],
    ],
    0xc4e6ff, { sides: 4, tile: plain }
  );
}
