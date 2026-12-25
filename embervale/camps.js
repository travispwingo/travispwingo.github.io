// Enemy camps. Three plans from haunts.js, a ring, a street and a half circle under a cliff, each dealt to
// two lands whose people furnish it in their own way.
import { surface } from './paint.js';
import { ink, plain, glow } from './masonry.js';
import { spire, tusk } from './joinery.js';
import { lantern } from './fittings.js';
import { barrel, bones, brazier, cart, skull } from './furniture.js';
import {
  bands, bonfire, cage, cauldron, layOut, lookoutPost, loot, palisade, rack, seat, standard, tent,
  totem,
} from './setpieces.js';
import { planOf, fences } from './haunts.js';
import { crystal, floater, iceSpike } from './shards.js';

const tau = Math.PI * 2;
const { sin, cos, PI } = Math;
const { oak, pale, iron, bone } = ink;

// A wall of rock with a ledge and whatever clings to it.
function ledge(y, id) {
  const { rock, leaf } = bands[id];
  y.rock(0, 1.1, -0.6, 5.4, 4.6, 4.2, y.rand() * 6, rock);
  y.rock(-1.5, 3, -1.4, 3.8, 3.4, 3.4, y.rand() * 6, rock);
  y.rock(1.7, 2.5, -1.5, 3.4, 3.8, 3, y.rand() * 6, rock);
  y.rock(1.2, 0.2, 1.6, 1.7, 1.1, 1.3, y.rand() * 6, rock);
  y.leaves(
    (u, v) => [(u - 0.5) * 4.6, 4.1 - v * 1.6, -0.6 + v * 1.8], 60, { size: 0.36, tints: leaf, spread: 1.8 }
  );
}
// Crossed stakes on a beam.
function spikes(y) {
  y.sweep(
    [[-1.35, 0.62, 0, 0.13], [1.35, 0.6, 0, 0.12]], oak, { sides: 6, tile: surface.bark, hint: [0, 1, 0] }
  );
  for (let k = 0; k < 6; k++) {
    const x = -1.15 + k * 0.46,
      s = k % 2 ? 1 : -1;
    y.sweep(
      [[x, 0, s * -0.75, 0.085], [x, 0.62, 0, 0.08], [x, 1.42, s * 0.95, 0.01]], pale,
      { sides: 5, tile: surface.wood }
    );
  }
}
// Whole trunks, stacked and held by stakes.
function timber(y) {
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 4 - j; k++)
      y.at((k - (3 - j) / 2) * 0.82, 0.36 + j * 0.68, 0, 0, () => {
        const r = 0.4 - 0.03 * ((k + j) % 3);
        y.drum(
          0x6b4327, 0, 0, [[-2 - 0.12 * (k % 2), r], [2 + 0.1 * j, r * 0.92]],
          { sides: 9, across: 3, tile: surface.bark }
        );
        for (const e of [-1, 1]) y.drum(
          0xdcae72, 0, 0,
          e > 0 ? [[2 + 0.1 * j, r * 0.92], [2.01 + 0.1 * j, 0]] : [
            [-2.01 - 0.12 * (k % 2), 0], [-2 - 0.12 * (k % 2), r],
          ],
          { sides: 9, tile: plain, tone: (u, v) => 0.72 + 0.3 * v }
        );
      }, 1, PI / 2);
  for (const s of [-1, 1]) for (const z of [-1.2, 1.2]) y.strut(
    [s * 1.72, -0.2, z], [s * 1.72, 1.1, z], 0.16, 0.16, oak, surface.bark
  );
}
function sawbuck(y) {
  for (const x of [-0.8, 0.8])
    for (const s of [-1, 1]) y.strut([x, -0.05, s * 0.55], [x, 1.25, s * -0.4], 0.13, 0.13, oak);
  y.sweep(
    [[-1.7, 0.98, 0, 0.27], [1.7, 0.96, 0, 0.25]], 0x6b4327, { sides: 9, tile: surface.bark, hint: [0, 1, 0] }
  );
  y.box(0xd5dbe6, 0.1, 0.86, 0, 0.035, 0.36, 1.9, { tile: surface.armor });
  for (const s of [-1, 1]) y.strut([0.1, 1, s * 0.98], [0.1, 1.42, s * 1.02], 0.08, 0.06, pale);
  for (let k = 0; k < 9; k++) y.part(
    'gem', 0xe3b877, 0.1 + 0.8 * (y.rand() - 0.5), 0.02, 1.1 * (y.rand() - 0.5), 0.5, 0.05, 0.4, 0, k, 0,
    plain
  );
}
function stump(y) {
  y.drum(
    0x6b4327, 0, 0, [[-0.2, 0.62], [0.16, 0.44], [0.48, 0.4]], { sides: 9, across: 3, tile: surface.bark }
  );
  y.drum(0xdcae72, 0, 0, [[0.48, 0.4], [0.49, 0]], { sides: 9, tile: plain, tone: (u, v) => 0.7 + 0.35 * v });
  y.strut([0.05, 0.42, 0], [0.42, 1.16, 0.16], 0.055, 0.055, pale);
  y.box(0xa3adbf, 0, 0.42, 0, 0.3, 0.2, 0.06, { tile: surface.armor });
}
// The open eye that the cult prays to, over a table of offerings.
function altar(y) {
  y.box(0x6d5f8e, 0, -0.1, 0, 2.5, 0.35, 1.5, { tile: surface.rock, cell: 1 });
  y.box(0x8d7fae, 0, 0.22, 0, 1.9, 0.72, 0.95, { tile: surface.rock, cell: 1, top: [2.2, 1.15] });
  for (const s of [-1, 1]) {
    y.sweep(
      [
        [s * 1.25, -0.2, -0.75, 0.24], [s * 1.5, 1.7, -0.8, 0.19], [s * 1.2, 3.1, -0.8, 0.13],
        [s * 0.5, 3.8, -0.8, 0.02],
      ],
      0x5d5078, { sides: 6, tile: surface.rock }
    );
    for (const [x, h] of [[0.8, 0.34], [0.58, 0.22]]) {
      y.strut([s * x, 0.94, 0.2], [s * x, 0.94 + h, 0.2], 0.09, 0.09, 0xefe6d2, plain);
      y.part('gem', 0xe6b0ff, s * x, 1.03 + h, 0.2, 0.09, 0.2, 0.09, 0, 0, 0, glow);
    }
  }
  const lid = (s) => (u, v) => [(u - 0.5) * 2, 2.35 + s * (0.12 + 0.62 * sin(u * PI) * v), -0.72 + 0.1 * v];
  for (const s of [-1, 1]) y.sheet(lid(s), 0x7a3fb8, surface.crest, { sub: [8, 2], both: true });
  y.part('ball', 0xf3e4ff, 0, 2.35, -0.66, 1.1, 0.8, 0.3, 0, 0, 0, plain);
  y.part('gem', 0xb04cff, 0, 2.35, -0.46, 0.42, 0.66, 0.16, 0, 0, 0, glow);
  y.light(0, 2.3, -0.3, 0xc070ff);
}
function shard(y, id) {
  const { rock } = bands[id];
  y.rock(0, 0.1, 0, 2, 0.8, 1.8, 2, rock);
  crystal(y, 0, 0, 0, 3.4, 0xb04cff, 0.1, 1, 0.24);
  crystal(y, 0.62, 0, 0.2, 1.9, 0xff7ce8, -0.45, 2, 0.24);
  crystal(y, -0.6, 0, 0.1, 1.5, 0x9a5cff, 0.5, 3, 0.24);
  y.light(0, 1.7, 0, 0xc070ff);
}
// A witch's hut of reed on bent legs.
function hut(y, id) {
  const { hide, patch, tint } = bands[id];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * tau;
    y.sweep(
      [
        [1.75 * sin(a), -0.4, 1.75 * cos(a), 0.15], [2 * sin(a), 0.3, 2 * cos(a), 0.13],
        [1.5 * sin(a), 0.95, 1.5 * cos(a), 0.12],
      ],
      0x4f4034, { sides: 6, tile: surface.bark }
    );
  }
  y.drum(
    0x7d6b44, 0, 0, [[0.75, 1.3], [0.86, 1.85], [1, 1.7], [2.35, 1.62]],
    { sides: 12, across: 6, tile: surface.hair }
  );
  spire(
    y,
    {
      from: 2.1, to: 4.9, r: 2.4, color: hide, sides: 18, rows: 5, bell: 1.2, tile: surface.hair, thick: 0.18,
      ragged: 1.5, moss: patch, mossy: 0.4,
    }
  );
  y.sheet((u, v) => [(u - 0.5) * 0.95, 0.98 + 1.25 * v * (0.75 + 0.25 * sin(u * PI)), 1.69], 0x1a1420, plain);
  y.sweep(
    [
      [-0.6, 0.95, 1.7, 0.07], [-0.55, 2, 1.7, 0.06], [0, 2.35, 1.72, 0.06], [0.55, 2, 1.7, 0.06],
      [0.6, 0.95, 1.7, 0.07],
    ],
    bone, { sides: 5, tile: plain }
  );
  skull(y, 0, 2.3, 1.78, 0.75, 0, true);
  for (let k = 0; k < 3; k++) y.box(
    0x8f8a72, 0, 0.16 + k * 0.26, 2.9 - k * 0.36, 1, 0.07, 0.3, { tile: surface.wood }
  );
  lantern(y, 1.15, 2.1, 1.75, 0.6, tint, tint);
}
// A crooked post with somebody's last lantern and an iron cage.
function gallows(y, id) {
  const { tint } = bands[id];
  y.sweep(
    [
      [0, -0.4, 0, 0.2], [0.12, 2, 0, 0.16], [0.02, 3.8, 0, 0.14], [0.5, 4.5, 0, 0.11], [1.5, 4.55, 0, 0.07],
      [1.9, 4.25, 0, 0.03],
    ],
    0x4f4034, { sides: 7, tile: surface.bark }
  );
  y.strut([1.45, 4.5, 0], [1.45, 3.7, 0], 0.03, 0.03, iron, plain);
  for (const h of [1.9, 2.8, 3.66]) y.drum(
    iron, 1.45, 0, [[h, h === 2.8 ? 0.42 : 0.24], [h + 0.05, h === 2.8 ? 0.42 : 0.24]],
    { sides: 8, tile: plain }
  );
  for (let k = 0; k < 8; k++) {
    const [a, c] = [sin((k * tau) / 8), cos((k * tau) / 8)];
    y.sweep(
      [
        [1.45 + 0.24 * a, 1.9, 0.24 * c, 0.022], [1.45 + 0.42 * a, 2.8, 0.42 * c, 0.022],
        [1.45 + 0.24 * a, 3.68, 0.24 * c, 0.022],
      ],
      iron, { tile: plain }
    );
  }
  skull(y, 1.45, 1.98, 0, 0.62, 0.4);
  lantern(y, 0.52, 4.35, 0.14, 0.7, tint, tint);
}
// A ram with a horned head, slung under a roof of hides on four wheels.
function ram(y, id) {
  const { hide } = bands[id];
  y.box(oak, 0, 0.55, 0, 1.7, 0.2, 3.6, { tile: surface.wood, cell: 1 });
  for (const s of [-1, 1]) {
    for (const z of [-1.2, 1.2]) {
      y.at(s * 1, 0.55, z, PI / 2, () => {
        y.at(
          0, 0, 0, 0,
          () => y.drum(
            0x5d4332, 0, 0, [[-0.1, 0.52], [0.1, 0.52], [0.101, 0]], { sides: 12, tile: surface.wood }
          ),
          1, PI / 2
        );
        y.at(
          0, 0, 0, 0,
          () => y.drum(iron, 0, 0, [[-0.13, 0.13], [0.13, 0.13], [0.131, 0]], { sides: 8, tile: plain }), 1,
          PI / 2
        );
      });
      y.strut([s * 0.8, 0.7, z], [s * 0.1, 2.7, z], 0.14, 0.14, oak);
    }
    y.sheet(
      (u, v) => [s * (1.15 - 1.12 * v), 1.55 + 1.25 * v, (u - 0.5) * 3.7 * (1 + 0.04 * sin(v * 9))], hide,
      surface.leather, { across: 3, sub: [2, 3], both: true }
    );
  }
  y.strut([0, 2.72, -1.8], [0, 2.72, 1.8], 0.15, 0.15, oak);
  for (const z of [-0.9, 0.9]) y.strut([0, 2.7, z], [0, 1.5, z], 0.05, 0.05, 0xc0a878, plain);
  y.sweep(
    [[0, 1.36, -1.9, 0.24], [0, 1.36, 2, 0.26]], 0x6b4327, { sides: 9, tile: surface.bark, hint: [0, 1, 0] }
  );
  skull(y, 0, 1.1, 2.4, 1.15, 0, true);
}

// Every thing of a plan by its name. stage/camps.js draws the camps of made land with the same hands.
export const furnish = (id) => {
  const c = bands[id];
  return {
    chief: (y) => tent(y, 2.9, 4.9, id, true),
    tent: (y) => tent(y, 2.05, 3.4, id),
    totem: (y) => totem(y, id),
    standard: (y) => standard(y, id),
    brazier: (y) => brazier(y, 0, 0, 0, 1, c.tint ?? undefined),
    bonfire: (y) => bonfire(y, id),
    seat: (y) => seat(y, 0, 0, 0),
    lookout: (y) => lookoutPost(y, id),
    rack: (y) => rack(y, id),
    cart: (y) => cart(y, 0, 0, 0, 0, { load: 'goods' }),
    cauldron: (y, size = 1) => y.at(0, 0, 0, 0, () => cauldron(y), size),
    ledge: (y) => ledge(y, id),
    shard: (y) => shard(y, id),
    hut: (y) => hut(y, id),
    gallows: (y) => gallows(y, id),
    ram: (y) => ram(y, id),
    tooth: (y) => tusk(y, 0, -0.2, 0, 0, 1.5, 4.4),
    ice: (y, tall) => iceSpike(y, tall),
    loot, cage, spikes, timber, sawbuck, stump, altar,
  };
};
export function camp(y, id, ground, toward) {
  layOut(y, planOf({ kind: 'camp', zone: id }), ground, toward, furnish(id), (g) => {
    for (const [a, b] of fences[id]) palisade(y, 15.4, a, b, g, id);
    bones(y, -3, 3.4, 5);
    if (id === 1) for (const [x, z] of [[4.6, 9.2], [5.5, 9.4]]) barrel(y, x, g(x, z), z, 0.9);
    if (id === 4)
      for (let k = 0; k < 6; k++) floater(
        y, (k % 2 ? 1 : -1) * 3.4, 3.6 + sin(k * 2) * 0.5, 9.4 - (k >> 1) * 5.8, 0.9,
        k % 2 ? 0xb04cff : 0xff7ce8
      );
  });
}
