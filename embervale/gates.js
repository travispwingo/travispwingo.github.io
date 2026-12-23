// The way into each town. The posts stand 4.1 m to either side of the road, and the road runs along Z.
import { surface } from './paint.js';
import { ink, plain, glow } from './masonry.js';
import { palettes, footings, hoop, tusk } from './joinery.js';
import { gatehouse } from './buildings.js';
import { lantern, banner } from './fittings.js';
import { hay, barrel } from './furniture.js';
import { sheaf, pumpkin } from './centrepieces.js';
import { crystal } from './shards.js';

const tau = Math.PI * 2;
const { sin, cos, PI } = Math;
const { iron, brass } = ink;
const facing = (y, draw) => [0, PI].forEach((turn) => y.at(0, 0, 0, turn, () => draw(turn ? -1 : 1)));

// A ranch gate of whole trunks, with a wagon wheel and the sheaf of the mill.
function timber(y) {
  const c = palettes[1],
    log = 0x8a5a34;
  for (const s of [-1, 1]) {
    y.sweep(
      [[s * 4.1, -0.4, 0, 0.36], [s * 4.05, 2.6, 0, 0.3], [s * 4.12, 6.1, 0, 0.26]], log,
      { sides: 8, tile: surface.bark }
    );
    y.sweep(
      [[s * 4.1, 3.6, 0, 0.13], [s * 3.4, 4.7, 0, 0.12], [s * 2.3, 5.2, 0, 0.11]], log,
      { sides: 6, tile: surface.bark }
    );
    for (const h of [2.2, 5.2]) y.at(s * 4.08, h, 0, 0, () => hoop(y, 0, 0.36, 0.05, 0xc0a878, surface.hair));
    y.part('ball', brass, s * 4.12, 6.22, 0, 0.4, 0.34, 0.4, 0, 0, 0, surface.gold);
    // Harvest piled at the foot of each post.
    for (let k = 0; k < 4; k++) sheaf(
      y, s * 4.1 + 0.55 * sin(k * 1.6 + s), -0.05, 0.55 * cos(k * 1.6 + s), 1.25
    );
    pumpkin(y, s * 3.5, 0, 0.75, 0.55);
    pumpkin(y, s * 4.9, 0, 0.6, 0.44, 0xe8a13a);
    pumpkin(y, s * 3.45, 0, -0.8, 0.5, 0xd9541a);
    // Open field gates, folded back along the road.
    y.at(s * 4.5, 0, s * 0.2, s > 0 ? -0.5 : PI + 0.5, () => {
      for (const h of [0.35, 0.8, 1.25]) y.strut([0.1, h, 0], [2.7, h, 0], 0.13, 0.08, 0x9b6a3d);
      for (const x of [0.15, 2.65]) y.strut([x, 0.12, 0], [x, 1.5, 0], 0.14, 0.12, 0x795336);
      y.strut([0.2, 0.35, 0.02], [2.6, 1.25, 0.02], 0.11, 0.07, 0x9b6a3d);
    });
  }
  y.sweep([
    [-5.2, 5.4, 0, 0.2], [-2.6, 5.62, 0, 0.25], [0, 5.72, 0, 0.26], [2.6, 5.62, 0, 0.25], [5.2, 5.4, 0, 0.2],
  ], log, {
    sides: 8,
    tile: surface.bark,
    hint: [0, 1, 0],
  });
  facing(y, () => {
    y.at(0, 6.5, 0.05, 0, () => {
      const rim = [];
      for (let k = 0; k <= 16; k++) rim.push(
        [1.05 * cos((k * tau) / 16), 1.05 * sin((k * tau) / 16), 0, 0.1]
      );
      y.sweep(rim, 0x6b4327, { tile: surface.wood });
      for (let k = 0; k < 4; k++) y.strut(
        [-cos((k * PI) / 4), -sin((k * PI) / 4), 0], [cos((k * PI) / 4), sin((k * PI) / 4), 0], 0.1, 0.08,
        0x8a552f
      );
      y.part('gem', brass, 0, 0, 0.12, 0.5, 0.5, 0.24, 0, 0, 0, surface.gold);
    });
    for (const s of [-1, 1]) {
      y.strut([s * 2.9, 5.45, 0.24], [s * 2.9, 4.95, 0.24], 0.03, 0.03, iron, plain);
      lantern(y, s * 2.9, 4.95, 0.24, 1.1, c.glass, c.light);
      banner(y, s * 1.45, 5.35, 0.3, 0.9, 1.5, c.cloth);
    }
  });
  hay(y, 5.7, 0, 1.2, 0.3);
  barrel(y, -5.5, 0, 0.9, 1);
}
// Bundles of bent poles, tied to a pointed arch and hung with nets, floats and a dried pike.
function reed(y) {
  const c = palettes[2];
  for (let n = 0; n < 5; n++)
    for (const s of [-1, 1]) {
      const z = (n - 2) * 0.27,
        w = 0.1 * ((n * 7) % 3);
      y.sweep(
        [
          [s * (4.2 + w), -0.9, z, 0.13], [s * (4.3 + w), 1.6, z * 0.9, 0.12],
          [s * (3.5 + w * 0.5), 4.3, z * 0.7, 0.1], [s * 1.6, 6.5, z * 0.5, 0.08],
          [-s * 0.5, 7.7 + w, z, 0.03],
        ],
        n % 2 ? 0x8a7a45 : c.wood,
        { sides: 6, tile: surface.bark },
      );
    }
  for (const s of [-1, 1])
    for (const h of [0.5, 2.1, 3.9])
      y.at(s * [4.27, 4.24, 3.72][[0.5, 2.1, 3.9].indexOf(h)], h, 0, 0, () => {
        const ring = [];
        for (let k = 0; k <= 12; k++) ring.push(
          [0.32 * cos((k * tau) / 12), 0, 0.74 * sin((k * tau) / 12), 0.08]
        );
        y.sweep(ring, 0xc0a878, { tile: surface.hair, hint: [0, 1, 0] });
      });
  // Thatch keeps the rain off whoever waits under it.
  for (const s of [-1, 1])
    y.sheet(
      (u, v) => [
        s * (2.9 * (1 - v) + 0.02), 5.15 + 2.1 * v - 0.25 * sin(v * PI) + 0.12 * (1 - v) * sin(u * 23),
        (u - 0.5) * (2.3 - 0.5 * v),
      ],
      0x9a8a4c,
      surface.thatch,
      { across: 2, rise: 2, sub: [4, 2], both: true, flip: s > 0 },
    );
  y.sweep(
    [[0, 7.3, -1.1, 0.16], [0, 7.24, 0, 0.18], [0, 7.3, 1.1, 0.16]], 0x7d6d38,
    { sides: 6, tile: surface.hair }
  );
  facing(y, (e) => {
    y.sheet((u, v) => [
      e * 2.9 + (u - 0.5) * 1.9, 2 + v * 2.5 - 0.5 * sin(u * PI) * (1 - v), 0.5 + 0.12 * sin(u * 7),
    ], 0x9fae8a, surface.fur, {
      sub: [6, 4],
      both: true,
      tone: (u, v) => 0.7 + 0.35 * sin(u * 19) * sin(v * 17),
    });
    for (let k = 0; k < 4; k++)
      y.part(
        'ball', [0x3fc0b0, 0xe0a24a, 0xb7f0e0][k % 3], e * 2.9 - 0.8 + k * 0.52,
        1.95 - 0.35 * sin(((k + 0.5) / 4) * PI), 0.56, 0.24, 0.24, 0.24, 0, 0, 0, plain
      );
    y.strut([0, 5.9, 0.35], [0, 5.35, 0.35], 0.025, 0.025, 0xc0a878, plain);
    lantern(y, 0, 5.35, 0.35, 1.35, c.glass, c.light);
    for (const s of [-1, 1]) lantern(y, s * 2.35, 5.1, 0.6, 0.75, 0xffd070, 0xffc45a);
  });
}
// Black piers with tusks, a raised grille between them, and the wall that runs off to the towers.
function grille(y) {
  gatehouse(y, 3);
  for (let k = 0; k < 8; k++) {
    const x = -2.45 + k * 0.7;
    y.strut([x, 3.9 + 0.2 * (k % 2), 0], [x, 6, 0], 0.12, 0.12, 0x4a3f47, surface.armor);
    y.sweep(
      [[x, 3.95 + 0.2 * (k % 2), 0, 0.09], [x, 3.4 + 0.2 * (k % 2), 0, 0.005]], 0x4a3f47,
      { sides: 4, tile: surface.armor }
    );
  }
  for (const h of [4.35, 5.1]) y.strut([-2.9, h, 0], [2.9, h, 0], 0.11, 0.11, 0x4a3f47, surface.armor);
}
export function rampart(y, [x0, z0, x1, z1], ground) {
  const c = palettes[3],
    long = Math.hypot(x1 - x0, z1 - z0),
    yaw = Math.atan2(-(z1 - z0), x1 - x0);
  y.at((x0 + x1) / 2, ground((x0 + x1) / 2, (z0 + z1) / 2), (z0 + z1) / 2, yaw, () => {
    y.box(c.stone, 0, -0.8, 0, long + 0.6, 4, 1.5, { tile: surface.wall, top: [long + 0.4, 1.1], cell: 1.6 });
    y.box(0x8a7a80, 0, 3.2, 0, long + 0.6, 0.22, 1.5, { tile: surface.rock });
    const n = Math.max(2, Math.round(long / 1.6));
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) / n - 0.5) * long;
      y.box(c.stone, x, 3.4, 0, 0.92, 0.72, 1.16, { tile: surface.wall, cell: 1.2, top: [0.8, 1] });
      tusk(y, x, 4, 0, 0, 0, 0.95, 0x4a3f47);
    }
    // Iron straps with fat rivets hold the masonry together.
    for (let k = 0; k <= n; k += 2) {
      const x = (k / n - 0.5) * long * 0.96;
      for (const e of [-1, 1]) {
        y.box(0x4a3f47, x, -0.2, e * 0.68, 0.34, 3.3, 0.12, { tile: surface.armor, cell: 4 });
        for (const h of [0.5, 1.5, 2.5]) y.part(
          'ball', brass, x, h, e * 0.76, 0.14, 0.14, 0.09, 0, 0, 0, plain
        );
      }
    }
    if (long > 8) facing(y, () => banner(y, 0, 3.2, 0.82, 1.3, 2.3, c.cloth));
  });
}
// A full circle of pale stone, set on edge, with a crescent of silver in it.
function moon(y) {
  const c = palettes[4],
    pale = 0xb9aecb,
    middle = 2.55,
    r = 3.75,
    n = 30;
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) / n) * tau;
    if (middle + r * cos(a) < -0.7) continue;
    y.at(
      r * sin(a),
      middle + r * cos(a),
      0,
      0,
      () => y.box(
        k % 5 ? pale : 0xa08fc4, 0, -0.44, 0, 0.74, 0.88, 1.15,
        { tile: surface.rock, cell: 2, top: [0.94, 1.15] }
      ),
      1,
      0,
      -a,
    );
  }
  for (const s of [-1, 1]) {
    y.box(c.stone, s * 4.15, -0.4, 0, 2, 1.7, 2.3, { tile: surface.wall, cell: 1.2, top: [1.5, 1.7] });
    y.box(pale, s * 4.15, 1.28, 0, 1.7, 0.2, 1.9, { tile: surface.rock });
    crystal(y, s * 4.45, 1.4, 0.1, 2.1, 0xd28cff, -s * 0.14, s, 0.17);
    crystal(y, s * 4.1, 1.4, 0.55, 1.1, 0x9fb4ff, s * 0.2, s * 2, 0.2);
    crystal(y, s * 4.2, 1.4, -0.55, 1.3, 0xd28cff, -s * 0.3, s * 3, 0.18);
    y.at(s * 4.15, 0, 0, 0, () => footings(y, 2.3, 2.6, 11));
  }
  facing(y, () => {
    const band = (rr, thick, color, tile, from = -2.35, to = 2.35) => {
      const path = [];
      for (let k = 0; k <= 34; k++) {
        const a = from + ((to - from) * k) / 34;
        path.push([rr * sin(a), middle + rr * cos(a), 0.6, thick]);
      }
      y.sweep(path, color, { tile, hint: [0, 0, 1] });
    };
    band(r + 0.36, 0.06, brass, surface.gold);
    band(r - 0.3, 0.05, brass, surface.gold);
    band(r + 0.04, 0.045, c.glass, glow, -1.7, 1.7);
    for (let k = -3; k <= 3; k++)
      if (k) y.part(
        'gem', c.glass, r * sin(k * 0.42), middle + r * cos(k * 0.42), 0.62, 0.2, k % 2 ? 0.36 : 0.24, 0.12,
        0, 0, -k * 0.42, glow
      );
  });
  // The young moon stands at the top and always shows the same side.
  y.at(0, middle + r + 0.55, 0, 0, () => {
    const crescent = [];
    for (let k = 0; k <= 14; k++) {
      const a = PI * 0.62 + (k / 14) * PI * 1.26 - PI / 2 + 0.06;
      crescent.push(
        [0.78 * cos(a + PI / 2), 0.95 + 0.78 * sin(a + PI / 2), 0, 0.02 + 0.2 * sin((k / 14) * PI)]
      );
    }
    y.sweep(crescent, 0xe8ecff, { sides: 6, tile: surface.armor, hint: [0, 0, 1] });
  });
  y.moving(
    0, middle + r + 1.6, 0, 0, (b) => crystal(b, 0, -0.32, 0, 0.7, 0xffe9a8, 0, 0, 0.24),
    (o, t) => o.rotation.set(0, t * 0.8, 0)
  );
  y.light(0, middle + r + 1.4, 0, 0xe0c8ff);
  for (const s of [-1, 1]) lantern(y, s * 2.1, middle + 2.72, 0, 0.95, c.glass, c.light);
}
const kinds = { stone: gatehouse, timber, reed, iron: grille, moon };
export const gate = (y, kind, id) => kinds[kind](y, id);
