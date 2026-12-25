// The dens of beasts: a cave behind a hollow, a cleft between walls of rock, or a nesting ground out in the
// open. haunts.js deals the plans.
import { surface } from './paint.js';
import { ink, plain, glow, snowy } from './masonry.js';
import { icicles } from './joinery.js';
import { bones, rib, skull } from './furniture.js';
import { bands, cinderCrack, layOut } from './setpieces.js';
import { planOf } from './haunts.js';
import { crystal, iceSpike } from './shards.js';

const tau = Math.PI * 2;
const { sin, cos, PI } = Math;
const { bone, brass } = ink;

function cave(y, id, r = 3) {
  const { rock, leaf } = bands[id];
  y.sheet(
    (u, v) => {
      const a = (u - 0.5) * Math.PI;
      return [r * 0.86 * Math.sin(a), Math.max(0, r * 1.05 * Math.cos(a)) * v, -0.7];
    },
    0x120c14,
    plain,
    { sub: [10, 1] },
  );
  for (let k = 0; k < 9; k++) {
    const a = ((k + 0.5) / 9 - 0.5) * Math.PI * 1.02,
      s = 2.3 + 0.7 * y.rand();
    y.rock(
      r * 1.22 * Math.sin(a),
      r * 1.2 * Math.cos(a) + 0.15,
      0.1 + 0.4 * y.rand(),
      s,
      s * 0.85,
      s * 1.2,
      k * 1.3,
      rock,
    );
  }
  // The hill behind the mouth.
  for (let k = 0; k < 13; k++) {
    const a = ((k % 7) / 6 - 0.5) * 2.7,
      deep = k < 7 ? 2.3 : 4.6,
      s = 4 - (k < 7 ? 0 : 0.8) + y.rand();
    y.rock(
      r * 1.35 * Math.sin(a),
      r * (k < 7 ? 0.85 : 0.5) * Math.cos(a),
      -deep,
      s,
      s * 0.95,
      s,
      k * 2.1,
      rock,
    );
  }
  y.leaves(
    (u, v) => {
      const a = (u - 0.5) * 2.6;
      return [r * 1.5 * Math.sin(a), r * 1.78 * Math.cos(a) + 0.35 - v * 0.5, 0.5 - v * 2.4];
    },
    190,
    { size: 0.42, tints: leaf, spread: 1.8 },
  );
  if (id === 5)
    for (let k = 0; k < 6; k++) {
      const a = (k / 5 - 0.5) * 2.4;
      y.part(
        'drift',
        0xffffff,
        r * 1.35 * Math.sin(a),
        r * 1.62 * Math.cos(a) + 0.3,
        -0.6,
        2.6,
        0.8,
        3,
        0,
        0,
        -a * 0.6,
        snowy,
      );
    }
  // Stone teeth hang from the lintel.
  for (let k = 0; k < 6; k++) {
    const a = (k / 5 - 0.5) * 1.7;
    y.part(
      'finial',
      rock,
      r * 0.88 * Math.sin(a),
      r * 0.95 * Math.cos(a) - 0.35,
      0.2,
      0.55,
      0.9 + 0.5 * (k % 2),
      0.5,
      Math.PI,
      k,
      0,
      surface.rock,
    );
  }
}
function web(y, r, yaw = 0) {
  // Rays and sagging rings of silk strung between two stones.
  y.at(0, 0, 0, yaw, () => {
    const n = 9;
    for (let k = 0; k < n; k++) {
      const a = (k * tau) / n;
      y.sweep(
        [
          [0, 0, 0, 0.014],
          [r * 1.25 * Math.cos(a), r * Math.sin(a), 0.1 * Math.sin(k), 0.012],
        ],
        0xe9eef5,
        { tile: plain },
      );
      for (let j = 1; j < 5; j++) {
        const b = a + tau / n,
          q = (r * j) / 5,
          m = (a + b) / 2;
        y.sweep(
          [
            [q * 1.25 * Math.cos(a), q * Math.sin(a), 0, 0.01],
            [q * 1.08 * Math.cos(m), q * 0.88 * Math.sin(m) - 0.03, 0.04, 0.01],
            [q * 1.25 * Math.cos(b), q * Math.sin(b), 0, 0.01],
          ],
          0xd8e2ee,
          { tile: plain },
        );
      }
    }
  });
}
function deadTree(y, tall, color = 0x5b4840) {
  y.sweep(
    [
      [0, -0.3, 0, 0.55],
      [0.15, tall * 0.25, 0, 0.36],
      [-0.2, tall * 0.55, 0.15, 0.26],
      [0.25, tall * 0.82, 0, 0.14],
      [0.1, tall, 0.1, 0.02],
    ],
    color,
    { sides: 7, tile: surface.bark },
  );
  for (let k = 0; k < 6; k++) {
    const a = k * 2.2,
      h = tall * (0.35 + k * 0.09),
      l = tall * (0.42 - k * 0.04);
    y.sweep(
      [
        [0, h, 0, 0.17],
        [l * 0.5 * Math.cos(a), h + l * 0.25, l * 0.5 * Math.sin(a), 0.1],
        [l * 0.8 * Math.cos(a + 0.3), h + l * 0.62, l * 0.8 * Math.sin(a + 0.3), 0.055],
        [l * Math.cos(a), h + l * 0.95, l * Math.sin(a), 0.008],
      ],
      color,
      { sides: 5, tile: surface.bark },
    );
  }
  for (let k = 0; k < 5; k++)
    y.sweep(
      [
        [0.3 * Math.cos(k * 1.26), 0.5, 0.3 * Math.sin(k * 1.26), 0.24],
        [1.1 * Math.cos(k * 1.26), 0.02, 1.1 * Math.sin(k * 1.26), 0.1],
        [1.7 * Math.cos(k * 1.4), -0.2, 1.7 * Math.sin(k * 1.4), 0.03],
      ],
      color,
      { sides: 5, tile: surface.bark },
    );
}
export function nest(y, r, eggs, color) {
  for (let k = 0; k < 26; k++) {
    const a = k * 0.47 + y.rand() * 0.2,
      h = 0.1 + 0.4 * y.rand();
    y.sweep(
      [
        [r * Math.cos(a), h, r * Math.sin(a), 0.07],
        [r * 1.12 * Math.cos(a + 0.35), h + 0.12, r * 1.12 * Math.sin(a + 0.35), 0.05],
        [r * Math.cos(a + 0.8), h + 0.05, r * Math.sin(a + 0.8), 0.02],
      ],
      k % 3 ? 0x6b5238 : 0x8d7044,
      { sides: 5, tile: surface.bark, hint: [0, 1, 0] },
    );
  }
  for (let k = 0; k < eggs; k++) {
    const a = k * 2.4,
      q = k ? r * 0.45 : 0;
    y.at(
      q * Math.cos(a),
      0.1,
      q * Math.sin(a),
      a,
      () =>
        y.drum(
          color,
          0,
          0,
          [
            [0, 0.14],
            [0.2, 0.3],
            [0.45, 0.27],
            [0.68, 0.13],
            [0.74, 0],
          ],
          { sides: 9, tile: plain, tone: (u, v) => 0.75 + 0.3 * v + 0.12 * Math.sin(u * 40) },
        ),
      r * 0.75,
      0.15,
    );
  }
}

// Moss or dead leaves on the crown of a rock that stands at (x, h, z).
const crown = (y, id, n, x, h, z, wide, tall, deep) =>
  y.leaves(
    (u, v) => {
      const [a, b] = [u * tau, 0.95 * Math.sqrt(v)];
      return [x + 0.5 * wide * sin(b) * sin(a), h + 0.5 * tall * cos(b), z + 0.5 * deep * sin(b) * cos(a)];
    },
    n,
    { size: 0.3, tints: bands[id].leaf, spread: 1.5 },
  );
function boulder(y, id) {
  const { rock } = bands[id],
    s = 2 + 1.3 * y.rand();
  y.rock(0, 0.2, 0, s, s * 0.9, s, y.rand() * 6, rock);
  y.rock(s * 0.6, 0.1, 0.4, s * 0.5, s * 0.45, s * 0.55, y.rand() * 6, rock, true);
  if (y.rand() < 0.6) crown(y, id, 26, 0, 0.2, 0, s, s * 0.9, s);
}
// One leaning tooth of a broken wall of rock.
function slab(y, id, k) {
  const { rock } = bands[id],
    tall = [4.4, 5.6, 5, 6.2][k];
  y.rock(0, tall * 0.28, 0, 3.7, tall, 3, k * 1.7, rock);
  y.rock(0.9, tall * 0.62, -0.7, 2.5, tall * 0.7, 2.4, k * 2.3 + 1, rock);
  y.rock(-1.2, 0.5, 0.5, 2, 1.7, 1.8, k + 2, rock);
  y.rock(0.6, 0.1, 1.9, 1.2, 0.7, 1, k + 4, rock, true);
  crown(y, id, 34, 0, tall * 0.28, 0, 3.7, tall, 3);
  crown(y, id, 22, 0.9, tall * 0.62, -0.7, 2.5, tall * 0.7, 2.4);
}
// Two walls lean together and hold a stone between them.
function overhang(y, id) {
  const { rock } = bands[id];
  y.sheet((u, v) => [(u - 0.5) * 4.6, 3.9 * v * sin(0.2 + u * 2.74), -0.9], 0x120c14, plain, { sub: [8, 1] });
  for (const s of [-1, 1]) {
    y.rock(s * 2.9, 1.7, -0.4, 3, 5.4, 3.4, s + 3, rock);
    y.rock(s * 4.6, 0.9, 0.4, 2.8, 3.2, 2.8, s + 5, rock);
    y.rock(s * 1.9, 3.8, -0.9, 2.6, 2.2, 3, s + 7, rock);
  }
  y.rock(0, 4.7, -0.6, 3.4, 2, 3.4, 1, rock);
  for (const x of [-2.4, 0, 2.4]) y.rock(x, 2, -3.4, 4, 4.6, 3.4, x + 2, rock);
  crown(y, id, 34, 0, 4.7, -0.6, 3.4, 2, 3.4);
  for (const q of [-1, 1]) crown(y, id, 30, q * 2.9, 1.7, -0.4, 3, 5.4, 3.4);
}
// Somebody who came to look, wrapped up for later.
function cocoon(y, size) {
  y.at(0, 0, 0, 0, () => {
    y.drum(
      0xe4e6e4, 0, 0, [[0, 0.2], [0.35, 0.5], [0.9, 0.44], [1.35, 0.26], [1.5, 0.05]],
      { sides: 9, tile: surface.hair }
    );
    for (let k = 0; k < 5; k++) y.sweep(
      [[0, 1.4, 0, 0.018], [1.1 * sin(k * 1.3), 0, 1.1 * cos(k * 1.3), 0.012]], 0xf2f4f2, { tile: plain }
    );
  }, size, 0, 0.12);
}
function eggs(y) {
  for (let j = 0; j < 7; j++)
    y.part(
      'ball', 0xd7f0a8, 0.4 * cos(j * 1.3) * (j > 4 ? 0.4 : 1), 0.16 + 0.14 * (j % 2) + (j > 4 ? 0.2 : 0),
      0.4 * sin(j * 1.3) * (j > 4 ? 0.4 : 1), 0.36, 0.42, 0.36, 0, 0, 0, plain
    );
}
function log(y) {
  y.sweep(
    [[-3, 0.6, 0, 0.75], [0, 0.55, 0.2, 0.7], [3, 0.5, 0, 0.6]], 0x6b4327,
    { sides: 10, tile: surface.bark, hint: [0, 1, 0] }
  );
}
const litter = (y, id) => y.leaves(
  (u, v) => [(u - 0.5) * 2.6, 0.06, (v - 0.5) * 2.2], 46, { size: 0.32, tints: bands[id].leaf, spread: 2 }
);
// Mud that heavy bellies have smoothed, with a rim of what they threw out of it.
function wallow(y, _, lie) {
  const edge = (u) => 4.6 + 0.5 * sin(u * tau * 2 + 1) + 0.3 * sin(u * tau * 5);
  const mud = (r, a, h) => [r * sin(a), lie(r * sin(a), r * cos(a)) + h, r * cos(a)];
  // What they threw out of it lies round the rim; the middle is wet and shines.
  y.sheet(
    (u, v) => mud(
      edge(u) - 1.3 + 2.4 * v, u * tau, 0.3 * sin(v * PI) * (0.6 + 0.4 * sin(u * 44) * sin(u * 23))
    ),
    0x4b4a36, plain,
    { across: 12, sub: [6, 4], flip: true, tone: (u, v) => 0.6 + 0.5 * v + 0.1 * sin(u * 90 + v * 5) }
  );
  y.liquid(
    (u, v) => mud((edge(u) - 1) * (0.04 + 0.96 * v), -u * tau, 0.14), 'pool',
    { color: 0x5a5a38, flat: true, sub: [30, 5] }
  );
}
// The hollow foot of a tree that must have been a tower once.
function trunk(y, id) {
  const { leaf } = bands[id];
  const wall = (out) => (u, v) => {
    const a = 0.42 + u * (tau - 0.84),
      r = (2.3 + 0.5 * (1 - v) ** 3 + 0.16 * sin(a * 7)) * (out ? 1 : 0.84),
      tall = 5.6 + 1.6 * sin(a * 3 + 1) + 0.8 * sin(a * 7);
    return [r * sin(a), -0.3 + tall * v, r * cos(a)];
  };
  y.sheet(wall(true), 0x5b4a34, surface.bark, { across: 7, rise: 2, sub: [4, 4] });
  y.sheet(wall(false), 0x2f261d, surface.bark, { across: 7, rise: 2, sub: [4, 2], flip: true });
  for (let k = 0; k < 8; k++) {
    const a = 0.7 + k * 0.7;
    y.sweep(
      [
        [2.2 * sin(a), 1.7, 2.2 * cos(a), 0.4], [3 * sin(a), 0.5, 3 * cos(a), 0.36],
        [4.4 * sin(a + 0.15), -0.1, 4.4 * cos(a + 0.15), 0.16],
      ],
      0x5b4a34, { sides: 7, tile: surface.bark }
    );
  }
  y.leaves(
    (u, v) => [2.5 * sin(u * tau), 5.4 - 3 * v, 2.5 * cos(u * tau)], 80,
    { size: 0.36, tints: leaf, spread: 1.6 }
  );
}
function boat(y) {
  y.at(0, 0.1, 0, 0, () => y.sheet(
    (u, v) => {
      const a = (v - 0.5) * 2.6,
        w = 0.75 * sin(PI * (0.06 + u * 0.88)) ** 0.6;
      return [(u - 0.5) * 4, 0.75 - 0.75 * cos(a) + 0.35 * (2 * u - 1) ** 4, w * sin(a)];
    },
    0x5d4a38, surface.wood, { across: 3, rise: 2, sub: [3, 3], both: true },
  ), 1, 0.25, 0.2);
}
function rushes(y) {
  for (let n = 0; n < 5; n++) {
    const [x, z] = [1.6 * (y.rand() - 0.5), 1.6 * (y.rand() - 0.5)];
    for (let j = 0; j < 3; j++) y.sweep(
      [
        [x + j * 0.12, -0.1, z, 0.03], [x + j * 0.16, 0.9, z + 0.05 * j, 0.022],
        [x + j * 0.24, 1.7 - j * 0.2, z + 0.1, 0.004],
      ],
      0x6f9a4a, { tile: plain }
    );
    y.drum(
      0x6b4326, x, z, [[0, 0.015], [1.19, 0.015], [1.2, 0.05], [1.6, 0.05], [1.62, 0]],
      { sides: 6, tile: plain }
    );
  }
}
// Columns that cooled in the shape of honeycomb.
function basalt(y) {
  for (let j = 0; j < 9; j++) {
    const h = 1.4 + 3 * y.rand(),
      r = j ? 0.62 : 0;
    y.drum(
      0x4e4450, r * cos(j * 0.785), r * sin(j * 0.785), [[-0.2, 0.36], [h, 0.33], [h + 0.02, 0]],
      { sides: 6, across: 6, flat: true, tile: surface.rock }
    );
  }
}
function vent(y, id) {
  const { rock } = bands[id];
  y.rock(0, 0.2, 0, 1.7, 0.9, 1.5, 1, rock);
  for (let k = 0; k < 5; k++) y.rock(cos(k * 1.3), 0.05, sin(k * 1.3), 0.7, 0.5, 0.6, k, rock, true);
  y.fire(0, 0.45, 0, 0.85);
}
const hues = [0xb04cff, 0xff7ce8, 0x63b8ff];
function shards(y, id, k) {
  for (let j = 0; j < 3; j++) {
    const c = hues[(k + j) % 3],
      h = 1.5 + 1.8 * y.rand(),
      [x, z] = [(j - 1) * 1.3, 0.8 * sin(j * 4 + k)];
    crystal(y, x, -0.1, z, h, c, 0.12, j);
    crystal(y, x + 0.35, -0.1, z + 0.1, h * 0.55, c, -0.5, j);
    y.rock(x, 0.05, z, 1.2, 0.6, 1.1, j, bands[id].rock, true);
  }
  if (k % 2 === 0) y.light(0, 1.2, 0, hues[k % 3]);
}
// A ball of stone as big as a house, cracked open on a heart of crystal.
function geode(y, id) {
  const { rock } = bands[id];
  const bowl = (r) => (u, v) => {
    const a = u * tau,
      b = v * 1.75;
    return [r * sin(b) * sin(a), 2.1 - r * cos(b) * 0.96 + 0.2, r * sin(b) * cos(a)];
  };
  y.at(0, 0, 0, 0, () => {
    y.sheet(bowl(2.7), rock, surface.rock, { across: 6, rise: 3, sub: [3, 3], flip: true });
    y.sheet(bowl(2.35), 0x6a2fb0, glow, { across: 1, sub: [16, 6], tone: (u, v) => 0.24 + 0.3 * v });
    for (let k = 0; k < 26; k++) {
      const a = k * 2.4,
        b = 0.25 + 1.4 * ((k % 9) / 9),
        r = 2.3;
      y.at(
        r * sin(b) * sin(a), 2.3 - r * cos(b) * 0.96, r * sin(b) * cos(a), a + PI,
        () => crystal(y, 0, 0, 0, 0.7 + 0.5 * (k % 3), hues[k % 2], 0, k, 0.2), 1, 0.3 + b * 0.6
      );
    }
    for (let k = 0; k < 16; k++) y.rock(
      2.5 * sin(k * 0.393), 2.7 + 0.12 * (k % 3), 2.5 * cos(k * 0.393), 0.9, 0.7, 0.8, k, rock, true
    );
  }, 1, 0.85);
  y.light(0, 2.4, 1.2, 0xc070ff);
}
// Unfinished servants of a master who never came back: a hand, a head, and one that still waits on its knees.
function golem(y, id, part) {
  const c = 0x9a8fb4;
  if (part === 0) {
    y.box(c, 0, -0.5, 0, 1.5, 1.5, 1, { tile: surface.rock, cell: 1, bulge: 0.1 });
    for (let k = 0; k < 4; k++) y.sweep(
      [
        [-0.55 + k * 0.37, 0.9, 0, 0.2], [-0.6 + k * 0.4, 1.7 + 0.25 * sin(k + 0.6), 0.06, 0.18],
        [-0.6 + k * 0.4, 2.2 + 0.4 * sin(k + 0.6), 0.5, 0.14],
      ],
      c, { sides: 5, tile: surface.rock }
    );
    y.sweep(
      [[0.7, 0.4, 0.1, 0.24], [1.25, 1, 0.3, 0.2], [1.15, 1.5, 0.6, 0.15]], c,
      { sides: 5, tile: surface.rock }
    );
    y.part('gem', hues[2], 0, 0.5, 0.52, 0.5, 0.7, 0.2, 0, 0, 0, glow);
  } else if (part === 1) {
    y.at(0, 0.5, 0, 0, () => {
      y.box(c, 0, -0.7, 0, 1.9, 1.9, 1.7, { tile: surface.rock, cell: 1, bulge: 0.12, top: [1.6, 1.3] });
      y.box(c, 0, 0.45, 0.72, 2, 0.36, 0.5, { tile: surface.rock, cell: 1 });
      for (const s of [-1, 1]) y.part('gem', hues[0], s * 0.42, 0.24, 0.86, 0.36, 0.2, 0.1, 0, 0, 0, glow);
      y.box(c, 0, -0.3, 0.8, 0.4, 0.5, 0.36, { tile: surface.rock, cell: 1 });
    }, 1, 0.24, 0.3);
  } else {
    y.box(c, 0, 0.4, 0, 1.7, 1.7, 1.1, { tile: surface.rock, cell: 1, bulge: 0.12, top: [2.2, 1.3] });
    y.box(c, 0, 2, 0.3, 0.9, 0.85, 0.9, { tile: surface.rock, cell: 1, bulge: 0.06 });
    y.part('gem', hues[1], 0, 1.35, 0.68, 0.6, 0.8, 0.2, 0, 0, 0, glow);
    for (const s of [-1, 1]) {
      y.part('gem', hues[1], s * 0.2, 2.36, 0.78, 0.16, 0.1, 0.06, 0, 0, 0, glow);
      y.box(c, s * 0.75, -0.3, 0.75, 0.7, 0.75, 1.7, { tile: surface.rock, cell: 1 });
      y.sweep(
        [[s * 1.2, 1.9, 0, 0.42], [s * 1.6, 1, 0.3, 0.34], [s * 1.1, 0.4, 1, 0.38]], c,
        { sides: 6, tile: surface.rock }
      );
    }
    y.strut([0.3, 1.2, 0.8], [0.5, 1.9, 1.1], 0.05, 0.05, brass, surface.gold);
  }
}
// A hunter who sat down for a moment, a hundred winters ago.
function frozen(y) {
  // The cloak, the bowed hood and two arms show darkly through the ice.
  y.drum(
    0x3f6ea0, 0, 0.12, [[0, 0.6], [0.8, 0.52], [1.25, 0.4], [1.5, 0.2], [1.95, 0.24], [2.15, 0.02]],
    { sides: 9, tile: surface.fabric }
  );
  y.part('ball', 0xe9c9a4, 0, 1.68, 0.36, 0.22, 0.26, 0.14, 0, 0, 0, plain);
  y.part('ball', 0xd8d2c8, 0, 1.52, 0.4, 0.2, 0.3, 0.12, 0, 0, 0, plain);
  for (const s of [-1, 1]) y.sweep(
    [[s * 0.4, 1.3, 0.1, 0.13], [s * 0.55, 0.95, 0.4, 0.12], [s * 0.5 + 0.1, 1.1, 0.72, 0.09]], 0x4f7eb0,
    { sides: 6, tile: surface.fabric }
  );
  // The ice holds his back and his knees; it has let go of his face.
  for (
    const [x, z, h, r, lean] of [
      [-0.5, -0.4, 2.5, 0.5, 0.1], [0.45, -0.45, 2.9, 0.55, -0.08], [0, -0.75, 2.1, 0.6, 0],
      [-0.75, 0.2, 1.5, 0.42, 0.16], [0.78, 0.15, 1.3, 0.4, -0.18], [-0.3, 0.75, 0.75, 0.4, 0.1],
      [0.3, 0.72, 0.6, 0.42, -0.1],
    ]
  )
    y.at(x, -0.1, z, x * 5, () => crystal(y, 0, 0, 0, h, 0x9fd8f6, lean, x, r / h));
  y.strut([0.46, -0.05, 1.05], [0.7, 2.7, 0.7], 0.06, 0.06, 0x7a5135);
  y.part('gem', 0xd5dbe6, 0.72, 2.85, 0.68, 0.16, 0.5, 0.06, 0, 0, 0, surface.armor);
  y.part('drift', 0xffffff, 0, 0, 0, 2.6, 0.5, 2.4, 0, 0, 0, snowy);
}

// Every thing of a plan by its name. stage/camps.js draws the camps of made land with the same hands.
export const furnish = (id) => ({
  cave: (y) => cave(y, id, 3.1),
  boulder: (y) => boulder(y, id),
  slab: (y, k) => slab(y, id, k),
  overhang: (y) => overhang(y, id),
  bones: (y) => bones(y, 0, 0, 9),
  skull: (y) => skull(y, 0, 0, 0, 1.3, 0, true),
  ribs: (y) => {
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) rib(
      y, s * 0.35, -1.2 + k * 0.75, (s * PI) / 2, 1.5 - 0.15 * k, 0.9, bone, 0.09
    );
  },
  deadtree: (y, tall) => deadTree(y, tall, id === 1 ? 0x6b4a34 : 0x5b4840),
  web: (y, r) => y.at(0, r + 0.2, 0, 0, () => web(y, r)),
  nest: (y) => nest(y, 1.05, 4, 0xb7c78a),
  leaves: (y) => litter(y, id),
  trunk: (y) => trunk(y, id),
  vent: (y) => vent(y, id),
  shards: (y, k) => shards(y, id, k),
  geode: (y) => geode(y, id),
  golem: (y, part) => golem(y, id, part),
  ice: (y, tall) => iceSpike(y, tall),
  cocoon, eggs, log, wallow, boat, rushes, basalt, frozen,
});
export function den(y, id, ground, toward) {
  layOut(y, planOf({ kind: 'den', zone: id }), ground, toward, furnish(id), (g) => {
    if (id === 3) for (let k = 0; k < 6; k++) cinderCrack(
      y, [0, 0.5, 2.8, 3.14, 3.5, 5.8][k], 1.2 + (k % 2), 8 + (k % 3), g
    );
    if (id === 5) icicles(y, (t) => [3.1 * sin((t - 0.5) * 2.2), 3.2 * cos((t - 0.5) * 2.2), -10.9], 9, 1.3);
  });
}
