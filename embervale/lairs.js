// Where the rare beasts live: a ruined temple, an arena, a fallen tower, and the roost of the Winterwyrm.
// haunts.js deals the plans.
import { surface } from './paint.js';
import { ink, plain, glow, snowy } from './masonry.js';
import { hoop } from './joinery.js';
import { banner } from './fittings.js';
import { bones, brazier, rib, skull } from './furniture.js';
import { bands, cinderCrack, column, layOut, ruinedArch } from './setpieces.js';
import { nest } from './dens.js';
import { planOf } from './haunts.js';
import { floater, iceSpike } from './shards.js';

const tau = Math.PI * 2;
const { sin, cos, PI } = Math;
const { iron, brass, bone, oak, pale } = ink;
const walls = [0x9b9590, 0x9a8a78, 0x6f8580, 0x6a565e, 0xa99bc0];
const lights = [0x8dff7a, 0xffa53c, 0x4fffc9, 0xff5a14, 0xc070ff];

function throne(y, color, trim) {
  y.box(color, 0, -0.2, 0, 4.6, 0.55, 3.8, { tile: surface.rock, cell: 1.5 });
  y.box(color, 0, 0.35, -0.3, 3.4, 0.4, 2.7, { tile: surface.rock, cell: 1.4 });
  y.box(color, 0, 0.75, -0.2, 1.9, 0.7, 1.5, { tile: surface.wall, cell: 1.1 });
  y.box(color, 0, 0.75, -1.05, 2.1, 3.6, 0.55, { tile: surface.wall, cell: 1.2, top: [1.5, 0.4] });
  for (const s of [-1, 1]) {
    y.box(color, s * 1.02, 0.75, -0.2, 0.42, 1.15, 1.6, { tile: surface.rock });
    y.part('ball', trim, s * 1.02, 2, 0.5, 0.42, 0.42, 0.42, 0, 0, 0, surface.gold);
    y.sweep(
      [
        [s * 0.8, 3.9, -1.05, 0.2],
        [s * 1.35, 4.7, -1.1, 0.15],
        [s * 1.3, 5.5, -1, 0.08],
        [s * 0.95, 6.1, -0.9, 0.01],
      ],
      trim,
      { sides: 6, tile: surface.gold },
    );
  }
  y.part('gem', trim, 0, 4.4, -0.95, 0.75, 1.1, 0.4, 0, 0, 0, surface.gold);
}
// Rings of light and carved runes that lie on the ground, however it rolls.
function circle(y, r, color, g) {
  const line = (points, w) =>
    y.sweep(
      points.map(([x, z]) => [x, g(x, z) + 0.05, z, w]), color, { tile: glow, squash: 0.3, hint: [0, 1, 0] }
    );
  const round = (q, a) => [q * cos(a), q * sin(a)];
  for (const [q, w] of [[r, 0.08], [r * 0.86, 0.045], [r * 0.42, 0.05]])
    line(Array.from({ length: 41 }, (_, k) => round(q, (k * tau) / 40)), w);
  for (let k = 0; k < 9; k++) {
    const [a, b] = [round(r * 0.86, (k * tau) / 9), round(r * 0.86, ((k + 3) * tau) / 9)];
    line(
      Array.from({ length: 9 }, (_, j) => [a[0] + ((b[0] - a[0]) * j) / 8, a[1] + ((b[1] - a[1]) * j) / 8]),
      0.035
    );
  }
  for (let k = 0; k < 12; k++) {
    const [a, s] = [(k * tau) / 12, k % 2 ? 0.045 : -0.045];
    line([round(r * 0.89, a - 0.03), round(r * 0.97, a - 0.03 + s), round(r * 0.93, a + 0.03)], 0.03);
  }
}
// Three steps of worn benches with a torn awning over some of them.
function tier(y, id) {
  const wall = walls[id];
  for (let k = 0; k < 3; k++) {
    const w = 5.2 - 0.2 * k;
    y.box(
      wall, 0, -0.3, -1.25 * k, w, 0.95 + 0.62 * k, 1.35,
      { tile: k % 2 ? surface.wall : surface.rock, cell: 1.3 }
    );
    y.box(
      0xb7aca4, 0, 0.6 + 0.62 * k, -1.25 * k + 0.1, w + 0.12, 0.12, 1.3, { tile: surface.rock, cell: 1.3 }
    );
  }
  y.rock(2.5, 0, 0.5, 1.1, 0.8, 0.9, 2, wall, true);
  y.box(wall, 0, -0.3, -3.6, 5.2, 2.9 + y.rand(), 0.7, { tile: surface.wall, cell: 1.4 });
  if (y.rand() < 0.5) {
    for (const s of [-1, 1]) y.strut([s * 2.3, 2, -3.2], [s * 2.4, 4.5, -2.9], 0.13, 0.13, oak, surface.bark);
    y.sheet(
      (u, v) => [
        (u - 0.5) * 5, 4.4 - 0.5 * sin(u * PI) * (0.4 + v) - 0.5 * v + (v > 0.95 ? 0.3 * sin(u * 23) : 0),
        -2.9 + 2.6 * v,
      ],
      bands[id].flag, surface.fabric, { across: 3, sub: [4, 4], both: true }
    );
  }
}
// The iron gate that the beast bent open.
function cagegate(y, id) {
  const wall = walls[id];
  for (const s of [-1, 1]) {
    y.box(wall, s * 2.7, -0.4, 0, 1.7, 5.2, 2, { tile: surface.wall, cell: 1.4, top: [1.5, 1.7] });
    y.box(0xb7aca4, s * 2.7, 4.7, 0, 1.9, 0.4, 2.1, { tile: surface.rock });
    skull(y, s * 2.7, 5, 0.1, 1.1, 0, true);
    y.rock(s * 4.5, 1, -0.3, 2.6, 3.4, 2.6, s + 2, bands[id].rock);
  }
  y.box(wall, 0, 4, 0, 4, 1.3, 1.5, { tile: surface.wall, cell: 1.4 });
  y.sheet((u, v) => [(u - 0.5) * 3.8, 4 * v, -0.55], 0x0d090d, plain);
  for (let k = 0; k < 6; k++) {
    const x = -1.6 + k * 0.64,
      bent = Math.max(0, 1 - Math.abs(k - 2.5) / 2.2);
    y.sweep(
      [
        [x, 4.1, 0.1, 0.075], [x + (k < 3 ? -1 : 1) * bent * 0.35, 2.4, 0.1 + bent * 0.5, 0.075],
        [x + (k < 3 ? -1 : 1) * bent * 0.75, 0.9 + bent, 0.1 + bent * 1.2, 0.07],
      ],
      iron, { sides: 5, tile: plain }
    );
  }
  for (const h of [3.3, 2.2]) y.sweep(
    [[-1.9, h, 0.12, 0.06], [-0.9, h - 0.05, 0.3, 0.06], [-0.4, h - 0.3, 0.7, 0.05]], iron,
    { sides: 5, tile: plain }
  );
  banner(y, 0, 4.7, 0.82, 1.3, 1.9, bands[id].flag);
}
// A ring in the floor, a long chain and an open collar.
function chain(y) {
  y.box(0x5d5560, 0, -0.2, 0, 1.1, 0.36, 1.1, { tile: surface.rock, cell: 1 });
  let last = [0, 0.24, 0];
  for (let k = 1; k <= 11; k++) {
    const p = [0.5 * sin(k * 0.7), 0.1, k * 0.24];
    y.strut(last, p, k % 2 ? 0.1 : 0.05, k % 2 ? 0.05 : 0.1, iron, plain);
    last = p;
  }
  y.at(last[0], 0.1, last[2] + 0.4, 0, () => hoop(y, 0, 0.42, 0.055, iron, plain, 0.2));
}
// What is left of those who fought here.
function arms(y) {
  for (let k = 0; k < 7; k++) {
    const a = k * 2.3,
      lean = 0.5 + 0.2 * (k % 2);
    y.strut(
      [0.5 * cos(a), -0.1, 0.5 * sin(a)], [lean * cos(a + 1), 1.3 + 0.35 * (k % 3), lean * sin(a + 1)], 0.075,
      0.03, k % 3 ? 0xb9c2d0 : pale, k % 3 ? surface.armor : surface.wood
    );
    y.box(brass, 0.52 * cos(a + 0.2), 0.22, 0.52 * sin(a + 0.2), 0.3, 0.07, 0.1, { tile: surface.gold });
  }
  for (const [x, z, c] of [[0.9, 0.3, 0x9c2b22], [-0.7, 0.8, 0x2f62b8]])
    y.at(
      x, 0.06, z, x,
      () => y.drum(
        c, 0, 0, [[0, 0.55], [0.08, 0.46], [0.17, 0.15], [0.2, 0]], { sides: 12, tile: surface.wood }
      ),
      1, 0.3
    );
}
// The stump of a round tower, torn open on one side.
function tower(y, id) {
  const wall = walls[id];
  const tall = (a) => 5.4 + 2.2 * sin(a * 1.5 + 0.6) + 0.7 * sin(a * 7);
  const face = (r) => (u, v) => {
    const a = 0.5 + u * (tau - 1);
    return [r * sin(a), -0.4 + tall(a) * v, r * cos(a)];
  };
  y.sheet(face(3.1), wall, surface.wall, { across: 10, rise: 4, sub: [2, 2] });
  y.sheet(face(2.5), wall, surface.wall, { across: 9, rise: 4, sub: [2, 1], flip: true, tone: () => 0.5 });
  y.sheet((u, v) => face(3.1 - 0.6 * v)(u, 1), 0xb7aca4, surface.rock, { across: 12, sub: [2, 1] });
  for (const s of [-1, 1]) y.sheet(
    (u, v) => face(3.1 - 0.6 * (s > 0 ? u : 1 - u))(s > 0 ? 0 : 1, v), wall, surface.rock,
    { rise: 4, flip: true }
  );
  y.drum(
    0xb7aca4, 0, 0, [[-0.3, 3.7], [0.2, 3.6], [0.3, 3.2]], { sides: 16, across: 10, tile: surface.rock }
  );
  for (let k = 0; k < 9; k++) y.at(
    0, 0.25 + k * 0.42, 0, 1 + k * 0.42,
    () => y.box(0x8d8a92, 0, 0, 2.1, 0.9, 0.16, 0.9, { tile: surface.rock })
  );
  for (let k = 0; k < 9; k++) y.rock(
    1.7 * sin(k) + 0.4 * k, 0.1, 3.4 + sin(k * 3), 0.8 + 0.5 * y.rand(), 0.7, 0.8, k, wall, true
  );
}
// A length of the shaft that rolled where it fell.
function drum(y, id, k) {
  const wall = walls[id],
    r = 1.75 - 0.12 * k;
  y.at(0, r * 0.72, 0, 0, () => {
    y.drum(
      wall, 0, 0, [[-1.6, r], [1.5 + 0.3 * (k % 2), r * 0.97]], { sides: 14, across: 7, tile: surface.wall }
    );
    for (const e of [-1, 1]) y.drum(
      0xb7aca4, 0, 0,
      e > 0 ? [
        [1.5 + 0.3 * (k % 2), r * 0.97], [1.52 + 0.3 * (k % 2), r * 0.68],
      ] : [[-1.62, r * 0.7], [-1.6, r]],
      { sides: 14, across: 5, tile: surface.rock }
    );
    y.drum(
      0x1a1518, 0, 0, [[-1.4, 0], [-1.4, r * 0.7], [1.45, r * 0.7], [1.45, 0]], { sides: 14, tile: plain }
    );
  }, 1, PI / 2, 0.14 * (k % 2 ? 1 : -1));
  y.leaves(
    (u, v) => [(u - 0.5) * 2.2, r * 1.7 - 0.3 * v, (v - 0.5) * 2.4], 34,
    { size: 0.34, tints: bands[id].leaf, spread: 1.7 }
  );
}
// One wall still stands, with the frame of its window.
function windowed(y, id) {
  const wall = walls[id];
  for (const s of [-1, 1]) y.box(
    wall, s * 1.25, -0.3, 0, 1.1, 3.4 + (s > 0 ? 1.7 : 0.3), 0.7, { tile: surface.wall, cell: 1.2 }
  );
  y.box(wall, 0, -0.3, 0, 1.5, 1.5, 0.66, { tile: surface.wall, cell: 1.2 });
  y.sweep(
    [
      [-0.75, 1.2, 0, 0.13], [-0.72, 2.6, 0, 0.13], [0, 3.7, 0, 0.13], [0.72, 2.6, 0, 0.13],
      [0.75, 1.2, 0, 0.13],
    ],
    0xb7aca4, { tile: surface.rock }
  );
  y.strut([0, 1.2, 0], [0, 3.6, 0], 0.09, 0.09, 0xb7aca4, surface.rock);
  y.leaves((u, v) => [1.2 + (u - 0.5) * 1.3, 4.7 - 3.4 * v, 0.42], 50, { size: 0.32, tints: bands[id].leaf });
}
function roots(y) {
  for (let j = 0; j < 3; j++)
    y.sweep(
      [
        [j * 0.3, -0.3, 0, 0.17], [j * 0.4 - 0.3, 0.9, 0.3, 0.12], [j * 0.2, 1.9, 0.9, 0.08],
        [j * 0.5 - 0.4, 2.5, 0.6, 0.01],
      ],
      0x3f6a44, { sides: 6, tile: surface.bark }
    );
}
const furnish = (id) => ({
  throne: (y) => throne(y, walls[id], id === 3 ? iron : brass),
  column: (y, k) => column(y, [4.6, 2.1, 4.9, 3.2][k % 4], walls[id], k % 2 === 1, bands[id].leaf),
  arch: (y, whole) => ruinedArch(y, walls[id], bands[id].leaf, whole, whole === 1 ? 2.7 : 2.3),
  brazier: (y, size) => brazier(y, 0, 0, 0, size, id === 2 || id === 4 ? lights[id] : undefined),
  rubble: (y) => {
    for (let k = 0; k < 10; k++) {
      const a = 0.4 + k * 0.58,
        r = 12.5 + 2 * y.rand();
      y.rock(r * sin(a), 0.1, r * cos(a), 0.9 + y.rand(), 0.7, 0.8, k, bands[id].rock, true);
    }
  },
  bones: (y) => bones(y, 0, 0, 10),
  skull: (y, size) => skull(y, 0, 0, 0, size, 0, true),
  tier: (y) => tier(y, id),
  cagegate: (y) => cagegate(y, id),
  tower: (y) => tower(y, id),
  drum: (y, k) => drum(y, id, k),
  windowed: (y) => windowed(y, id),
  chain, arms, roots,
});
export function lair(y, id, ground, toward) {
  const plan = planOf({ kind: 'lair', zone: id });
  if (!plan)
    return layOut(y, [], ground, toward, {}, (g) =>
      roost(
        y, (r, a, fn, scale = 1) => y.at(r * sin(a), g(r * sin(a), r * cos(a)), r * cos(a), a + PI, fn, scale)
      ),
    );
  layOut(y, plan, ground, toward, furnish(id), (g) => {
    if (id !== 1) circle(y, 6.2, lights[id], g);
    if (id === 0)
      for (const s of [-1, 1])
        y.at(9.6 * sin(PI + s * 0.34), 0, 9.6 * cos(PI + s * 0.34), s * 0.34, () => {
          for (const q of [-1, 1]) rib(y, q * 0.8, 0, -q * 1.57, 3.8, 2.2, bone, 0.26);
        });
    if (id === 3) for (let k = 0; k < 9; k++) cinderCrack(y, k * 0.7, 6.4, 10.5, g);
    if (id === 4)
      for (let k = 0; k < 9; k++) floater(
        y, 7.4 * cos(k * 0.7), 3 + 1.4 * sin(k * 2.1), 7.4 * sin(k * 0.7), 1 + 0.4 * (k % 3),
        [0xb04cff, 0xff7ce8, 0x63b8ff][k % 3]
      );
    y.light(0, 0.8, 0, lights[id]);
  });
}
// The Winterwyrm sleeps on a hoard among the ribs of something that was larger still.
function roost(y, spot) {
  for (let k = 0; k < 6; k++)
    for (const s of [-1, 1])
      y.at(s * 7.6, -0.2, -8 + k * 2.7, (-s * Math.PI) / 2, () =>
        rib(y, 0, 0, 0, 7.4 - 0.5 * Math.abs(k - 2), 5.2, 0xdfe3e0, 0.52),
      );
  const spine = [];
  for (let k = 0; k <= 9; k++) spine.push([0.5 * Math.sin(k), 0.1, -13.5 + k * 0.62, 0.5 - 0.03 * k]);
  y.sweep(spine, 0xdfe3e0, { sides: 7, tile: plain, hint: [0, 1, 0] });
  spot(12.6, Math.PI, () => skull(y, 0, 0, 0, 6.2, 0, true));
  // Coins and captured arms heap up along the edge of the hollow.
  for (const [a, r, s] of [
    [2.35, 9.6, 1.4],
    [-2.35, 9.6, 1.6],
    [1.75, 11.4, 1.1],
    [-1.7, 11.2, 1],
  ])
    spot(
      r,
      a,
      () => {
        y.sheet(
          (u, v) => {
            const q = v * 1.9,
              b = u * tau;
            return [
              q * Math.sin(b),
              0.85 * Math.cos(v * 1.5) ** 2 + 0.06 * Math.sin(u * 40 + v * 18),
              q * Math.cos(b),
            ];
          },
          0xffc545,
          surface.gold,
          {
            across: 4,
            rise: 2,
            sub: [6, 4],
            flip: true,
            tone: (u, v) => 0.85 + 0.3 * Math.sin(u * 60) * Math.sin(v * 30),
          },
        );
        for (let k = 0; k < 34; k++) {
          const b = y.rand() * tau,
            q = y.rand() * 2.1;
          y.part(
            'gem',
            k % 7 ? 0xffd566 : [0xe83f4f, 0x4fb8ff, 0x7dff9a][k % 3],
            q * Math.cos(b),
            0.85 * Math.cos((q / 1.9) * 1.5) ** 2 + 0.06,
            q * Math.sin(b),
            0.2,
            0.1,
            0.2,
            y.rand(),
            k,
            y.rand(),
            k % 7 ? surface.gold : glow,
          );
        }
        y.strut([0.5, 0.3, 0.2], [0.9, 1.9, 0.1], 0.13, 0.04, 0xd5dbe6, surface.armor);
        y.strut([0.62, 1.4, 0.18], [1.05, 1.5, 0.12], 0.08, 0.08, brass, surface.gold);
        y.at(
          -0.7,
          0.45,
          0.7,
          0.5,
          () =>
            y.drum(
              0x2f62b8,
              0,
              0,
              [
                [0, 0.62],
                [0.08, 0.5],
                [0.16, 0.16],
                [0.2, 0],
              ],
              { sides: 12, tile: surface.fabric },
            ),
          1,
          0.7,
        );
      },
      s,
    );
  spot(8.4, 2.85, () => nest(y, 1.7, 5, 0x9fd4f2));
  for (let k = 0; k < 13; k++) {
    const a = 0.55 + (k / 12) * (tau - 1.1);
    spot(14 + 1.6 * y.rand(), a, () => iceSpike(y, 3.4 + 4.4 * y.rand(), 5));
  }
  for (const [a, h, b] of [
    [0.42, 5, false],
    [-0.42, 3, true],
    [1.25, 2.4, true],
    [-1.2, 5.2, false],
  ])
    spot(12.4, a, () => column(y, h, 0x9fb0c4, b, [0xdcecff, 0xb9d5f0]));
  for (const s of [-1, 1]) spot(9.8, s * 0.5, () => brazier(y, 0, 0, 0, 1.4, 0x6fd8ff));
  for (let k = 0; k < 7; k++)
    y.part(
      'drift', 0xffffff, 10.5 * Math.cos(k * 0.9), 0, 10.5 * Math.sin(k * 0.9), 4, 0.6, 3, 0, k, 0, snowy
    );
}
