// Everything a village leaves lying about: barrels, carts, stalls, wells, hay and bones.
import { surface } from './paint.js';
import { ink, plain, glow } from './masonry.js';
import { lantern, sign } from './fittings.js';

const tau = Math.PI * 2;
const { oak, pale, iron, brass } = ink;

export function barrel(y, x, h, z, size = 1, lying = false) {
  y.at(
    x,
    h + (lying ? 0.38 * size : 0),
    z,
    y.rand() * 6,
    () => {
      const at = lying ? -0.45 : 0;
      y.drum(
        0x8a552f,
        0,
        0,
        [
          [at, 0.3],
          [at + 0.45, 0.385],
          [at + 0.9, 0.3],
        ],
        { sides: 10, across: 5, tile: surface.wood },
      );
      for (const k of [0.1, 0.36, 0.56, 0.8]) {
        const r = 0.3 + 0.092 * Math.sin((k / 0.9) * Math.PI);
        y.drum(
          iron,
          0,
          0,
          [
            [at + k - 0.035, r + 0.012],
            [at + k + 0.035, r + 0.012],
          ],
          { sides: 10, tile: plain, tone: () => 1.5 },
        );
      }
      y.drum(
        0xa9713f,
        0,
        0,
        [
          [at + 0.86, 0.28],
          [at + 0.861, 0],
        ],
        { sides: 10, across: 1, tile: surface.wood },
      );
    },
    size,
    lying ? Math.PI / 2 : 0,
  );
}
export function crate(y, x, h, z, size = 0.8, yaw = 0) {
  y.at(x, h, z, yaw, () => {
    const s = size;
    y.box(0xa57443, 0, 0, 0, s, s, s, { tile: surface.wood, cell: 9 });
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        y.strut(
          [a * s * 0.5, -0.02, b * s * 0.5],
          [a * s * 0.5, s + 0.02, b * s * 0.5],
          0.11 * s,
          0.11 * s,
          0x6b4327,
          surface.wood,
        );
        y.strut(
          [a * s * 0.5, s, -s * 0.52],
          [a * s * 0.5, s, s * 0.52],
          0.1 * s,
          0.1 * s,
          0x6b4327,
          surface.wood,
        );
        y.strut(
          [-s * 0.52, b > 0 ? s : 0.05, a * s * 0.5],
          [s * 0.52, b > 0 ? s : 0.05, a * s * 0.5],
          0.1 * s,
          0.1 * s,
          0x6b4327,
          surface.wood,
        );
      }
    y.strut(
      [-s * 0.46, 0.08, s * 0.52],
      [s * 0.46, s * 0.92, s * 0.52],
      0.1 * s,
      0.05,
      0x6b4327,
      surface.wood,
    );
  });
}
export function sack(y, x, h, z, size = 0.6, color = 0xc7a877) {
  y.at(
    x,
    h,
    z,
    y.rand() * 6,
    () => {
      y.drum(
        color,
        0,
        0,
        [
          [0, 0.3],
          [0.16, 0.44],
          [0.42, 0.4],
          [0.62, 0.16],
          [0.7, 0.1],
          [0.84, 0.19],
        ],
        { sides: 9, tile: surface.leather },
      );
      y.drum(
        brass,
        0,
        0,
        [
          [0.64, 0.135],
          [0.71, 0.13],
        ],
        { sides: 9, tile: plain },
      );
    },
    size,
    0,
    0.08,
  );
}
// Loose straw on the ground, in a ring from r0 to r1 metres round the middle.
export function stalks(y, r0, r1, count, h = 0.03) {
  for (let k = 0; k < count; k++) {
    const [a, r, way, half] = [
      y.rand() * tau, r0 + (r1 - r0) * y.rand(), y.rand() * tau, 0.1 + 0.1 * y.rand(),
    ],
      [x, z, dx, dz] = [r * Math.sin(a), r * Math.cos(a), half * Math.sin(way), half * Math.cos(way)],
      tint = [0xe8c05c, 0xc7973c, 0xf5d987][k % 3];
    y.strut([x - dx, h, z - dz], [x + dx, h + 0.04 * y.rand(), z + dz], 0.02, 0.02, tint, plain);
  }
}
export function hay(y, x, h, z, yaw = 0) {
  y.at(x, h, z, yaw, () => {
    // Pressed straw bulges between its cords.
    for (const k of [-1, 0, 1]) y.box(k ? 0xdca746 : 0xe8b654, k * 0.38, 0, 0, 0.4, 0.62, 0.7, {
      tile: surface.hair,
      cell: 0.8,
      top: [0.37, 0.66],
      bulge: 0.035,
    });
    for (const s of [-0.19, 0.19]) y.box(
      0x5a3a26, s, -0.01, 0, 0.045, 0.64, 0.72, { tile: plain, lid: true }
    );
    // Loose ends stick out on every side.
    for (let k = 0; k < 26; k++) {
      const u = (y.rand() - 0.5) * 1.06,
        v = 0.06 + 0.54 * y.rand(),
        s = k % 2 ? 1 : -1,
        out = 0.05 + 0.1 * y.rand();
      const [p, q] = k % 5
        ? [[u, v, s * 0.35], [u + 0.16 * (y.rand() - 0.5), v - 0.07 * y.rand(), s * (0.35 + out)]]
        : [[u, 0.61, s * 0.3 * y.rand()], [u + 0.1, 0.62 + out, s * 0.3 * y.rand()]];
      y.strut(p, q, 0.011, 0.011, [0xc99a45, 0xe0b85e, 0xa87c34][k % 3], plain);
    }
    stalks(y, 0.4, 0.95, 16);
  });
}
function wheel(y, x, h, z, r, yaw = 0) {
  y.at(x, h, z, yaw, () => {
    const rim = [];
    for (let k = 0; k <= 12; k++)
      rim.push([Math.cos((k * tau) / 12) * r, Math.sin((k * tau) / 12) * r, 0, 0.055]);
    y.sweep(rim, 0x6b4327, { tile: surface.wood });
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3 + 0.2;
      y.strut(
        [-r * Math.cos(a), -r * Math.sin(a), 0],
        [r * Math.cos(a), r * Math.sin(a), 0],
        0.07,
        0.06,
        0x8a552f,
        surface.wood,
      );
    }
    y.part('gem', iron, 0, 0, 0, 0.26, 0.26, 0.24, 0, 0, 0, plain);
  });
}
export function cart(y, x, h, z, yaw = 0, o = {}) {
  y.at(x, h, z, yaw, () => {
    const tilt = o.broken ? 0.2 : 0;
    y.at(
      0,
      0.62,
      0,
      0,
      () => {
        y.box(0x9b6a3d, 0, 0, 0, 1.25, 0.12, 2.3, { tile: surface.wood });
        for (const s of [-1, 1]) {
          y.box(0x8a552f, s * 0.66, 0.05, 0, 0.09, 0.52, 2.35, { tile: surface.wood, top: [0.09, 2.6] });
          y.strut([s * 0.42, 0.05, 1.1], [s * 0.36, 0.14, 2.7], 0.1, 0.1, 0x6b4327, surface.wood);
        }
        y.box(0x8a552f, 0, 0.05, -1.18, 1.3, 0.5, 0.09, { tile: surface.wood });
        if (o.load === 'hay') {
          y.box(0xe0b04c, 0, 0.1, -0.1, 1.2, 0.95, 2.1, {
            tile: surface.thatch,
            top: [0.8, 1.4],
            bulge: 0.12,
            cell: 0.9,
          });
        } else if (o.load) {
          crate(y, -0.2, 0.12, -0.6, 0.72, 0.2);
          sack(y, 0.25, 0.12, 0.2, 0.75);
          sack(y, -0.3, 0.12, 0.4, 0.7, 0xb38a5c);
          barrel(y, 0.2, 0.12, 0.85, 0.7);
        }
      },
      1,
      0,
      tilt,
    );
    wheel(y, 0.82, 0.55, -0.35, 0.55, Math.PI / 2);
    if (o.broken) y.at(-1.15, 0.1, 0.3, 0.6, () => wheel(y, 0, 0, 0, 0.55), 1, -1.35);
    else wheel(y, -0.82, 0.55, -0.35, 0.55, Math.PI / 2);
    y.strut([-0.9, 0.55, -0.35], [0.9, 0.55, -0.35], 0.1, 0.1, 0x553527, surface.wood);
  });
}
// A slab of split oak on scrolled stone feet, with a plank to lean against.
export function bench(y, x, z, yaw = 0, color = 0x7a4c2e) {
  y.at(x, 0, z, yaw, () => {
    for (const [d, w] of [
      [-0.13, 0.13],
      [0.14, 0.13],
    ])
      y.sweep(
        [
          [-1.02, 0.49, d + 0.02, 0.05],
          [-0.94, 0.5, d, w],
          [0, 0.46, d - 0.01, w],
          [0.94, 0.5, d, w],
          [1.02, 0.49, d - 0.02, 0.05],
        ],
        color,
        { sides: 8, tile: surface.wood, squash: 0.42, hint: [0, 1, 0] },
      );
    y.sweep(
      [
        [-0.98, 0.96, -0.36, 0.05],
        [-0.8, 1.02, -0.38, 0.13],
        [0, 1.1, -0.39, 0.15],
        [0.8, 1.02, -0.38, 0.13],
        [0.98, 0.96, -0.36, 0.05],
      ],
      color,
      { sides: 8, tile: surface.wood, squash: 0.4, hint: [0, 0, 1] },
    );
    for (const s of [-1, 1]) {
      y.box(ink.stone, s * 0.7, -0.1, 0, 0.34, 0.2, 0.7, { tile: surface.rock, cell: 0.7 });
      y.sweep(
        [
          [s * 0.7, 0.05, 0.05, 0.13],
          [s * 0.7, 0.25, -0.05, 0.1],
          [s * 0.7, 0.41, 0.02, 0.15],
        ],
        ink.stone,
        { sides: 8, tile: surface.rock, squash: 1.5, hint: [1, 0, 0] },
      );
      y.sweep(
        [
          [s * 0.7, 0.36, -0.26, 0.05],
          [s * 0.7, 0.7, -0.33, 0.045],
          [s * 0.7, 1.16, -0.37, 0.03],
          [s * 0.7, 1.2, -0.46, 0.02],
        ],
        iron,
        { tile: plain },
      );
      y.part('gem', brass, s * 0.7, 1.04, -0.31, 0.1, 0.13, 0.06, 0, 0, 0, plain);
      y.rock(s * 0.98, 0, 0.2 * s, 0.32, 0.22, 0.3, s, 0x88847b, true);
    }
  });
}
export function fence(y, length = 2.9, color = 0x795336) {
  const n = Math.round(length / 1.45);
  for (let k = 0; k <= n; k++) {
    const x = (k / n - 0.5) * length,
      h = 1.15 + 0.12 * Math.sin(k * 5);
    y.strut([x, -0.1, 0], [x + 0.04, h, 0], 0.19, 0.19, color, surface.wood);
    y.part('finial', color, x + 0.04, h + 0.08, 0, 0.3, 0.2, 0.3, 0, 0.78, 0, surface.wood);
  }
  for (const h of [0.42, 0.88])
    y.strut([-length / 2 - 0.15, h, 0.1], [length / 2 + 0.15, h + 0.05, 0.1], 0.16, 0.09, pale, surface.wood);
}
// An open stone well under a wrought-iron arch.
export function well(y, x, z, o = {}) {
  y.at(x, 0, z, o.yaw || 0.3, () => {
    y.drum(
      ink.stone,
      0,
      0,
      [
        [-0.1, 1.06],
        [0.76, 0.96],
      ],
      { sides: 12, across: 5, tile: surface.wall },
    );
    y.drum(
      0xb7aca4,
      0,
      0,
      [
        [0.74, 1.08],
        [0.92, 1.08],
        [0.921, 0.74],
      ],
      { sides: 12, across: 6, tile: surface.rock },
    );
    y.drum(
      ink.stone,
      0,
      0,
      [
        [0.92, 0.74],
        [0.3, 0.74],
      ],
      { sides: 12, across: 4, tile: surface.wall },
    );
    y.drum(
      o.water ?? 0x2b87a8,
      0,
      0,
      [
        [0.5, 0.75],
        [0.501, 0],
      ],
      { sides: 12, across: 1, tile: plain, tone: (u) => 0.8 + 0.3 * Math.sin(u * 18) },
    );
    // Wrought iron rises from two carved posts and meets in a gilded crown. Nothing hides the view behind it.
    for (const s of [-1, 1]) {
      y.box(ink.stone, s * 0.98, 0, 0, 0.42, 1.22, 0.46, {
        tile: surface.rock,
        cell: 0.8,
        top: [0.34, 0.36],
      });
      y.part('ball', brass, s * 0.98, 1.3, 0, 0.26, 0.26, 0.26, 0, 0, 0, surface.gold);
      y.sweep(
        [
          [s * 0.94, 1.2, 0, 0.05],
          [s * 0.98, 1.8, 0, 0.045],
          [s * 0.72, 2.3, 0, 0.04],
          [s * 0.3, 2.42, 0, 0.035],
          [0, 2.66, 0, 0.03],
        ],
        iron,
        { tile: plain },
      );
      y.sweep(
        [
          [s * 0.97, 1.75, 0, 0.03],
          [s * 0.68, 1.86, 0, 0.026],
          [s * 0.56, 2.06, 0, 0.022],
          [s * 0.68, 2.14, 0, 0.018],
          [s * 0.76, 2.04, 0, 0.012],
        ],
        iron,
        { tile: plain },
      );
    }
    y.part('gem', brass, 0, 2.78, 0, 0.2, 0.42, 0.2, 0, 0, 0, surface.gold);
    y.sweep(
      [
        [0, 2.5, 0, 0.018],
        [0, 1.34, 0, 0.018],
      ],
      0xd9b27a,
      { tile: plain },
    );
    y.drum(
      0x8a552f,
      0,
      0,
      [
        [1.02, 0.14],
        [1.34, 0.19],
      ],
      { sides: 8, tile: surface.wood },
    );
    y.drum(
      iron,
      0,
      0,
      [
        [1.24, 0.185],
        [1.3, 0.195],
      ],
      { sides: 8, tile: plain },
    );
    y.leaves((u, v) => [1.08 * Math.sin(u * 3), v * 0.85, 1.08 * Math.cos(u * 3)], 90, {
      size: 0.2,
      spread: 1.7,
    });
    for (let k = 0; k < 7; k++)
      y.rock(1.25 * Math.sin(k * 0.95), 0.03, 1.25 * Math.cos(k * 0.95), 0.5, 0.3, 0.42, k, 0x88847b, true);
  });
}
// A striped awning over a counter of wares. The counter faces +Z.
export function stall(y, x, z, yaw, stripes, wares = 'supplies') {
  y.at(x, 0, z, yaw, () => {
    y.box(0x9b6a3d, 0, 0, 0.35, 2.3, 0.86, 0.6, { tile: surface.wood, cell: 1.1, top: [2.4, 0.66] });
    y.strut([-1.3, 0.92, 0.35], [1.3, 0.92, 0.35], 0.12, 0.8, pale);
    for (const s of [-1, 1]) {
      y.strut([s * 1.2, 0, 0.72], [s * 1.2, 2.05, 0.72], 0.12, 0.12, oak);
      y.strut([s * 1.2, 0, -0.75], [s * 1.2, 2.6, -0.75], 0.12, 0.12, oak);
    }
    const n = 7;
    for (let k = 0; k < n; k++)
      y.sheet(
        (u, v) => {
          const t = 1 - v;
          const drop = t > 0.82 ? (t - 0.82) * 1.7 * (0.8 + 0.5 * Math.sin(u * Math.PI)) : 0;
          return [
            ((k + u) / n - 0.5) * 2.9,
            2.68 - 0.62 * t - 0.12 * Math.sin(t * Math.PI) - drop,
            -0.85 + Math.min(t, 0.84) * 2.3,
          ];
        },
        stripes[k % 2],
        surface.fabric,
        { sub: [2, 5], both: true },
      );
    y.strut([-1.45, 2.66, -0.82], [1.45, 2.66, -0.82], 0.1, 0.1, oak);
    if (wares === 'supplies') {
      const tint = [0xd8362b, 0x7fae33, 0xf2a52c];
      for (let k = 0; k < 3; k++) {
        y.box(0x8a552f, -0.78 + k * 0.78, 0.98, 0.4, 0.62, 0.16, 0.5, {
          tile: surface.wood,
          top: [0.68, 0.56],
          lid: false,
        });
        for (let i = 0; i < 11; i++)
          y.part(
            'ball',
            tint[k],
            -0.98 + k * 0.78 + (i % 4) * 0.135,
            1.12 + (i > 7 ? 0.09 : 0),
            0.26 + Math.floor((i % 8) / 4) * 0.2 + (i > 7 ? 0.1 : 0),
            0.17,
            0.16,
            0.17,
            0,
            0,
            0,
            plain,
          );
      }
    } else if (wares === 'herbs') {
      for (let k = 0; k < 6; k++) {
        const px = -0.95 + k * 0.38;
        y.drum(
          [0xb4632c, 0x4d7f9a, 0x9a6b3d][k % 3],
          px,
          0.45,
          [
            [0.98, 0.07],
            [1.1, 0.12],
            [1.22, 0.06],
            [1.3, 0.075],
          ],
          { sides: 7, tile: plain },
        );
        y.leaves((u, v) => [px + (u - 0.5) * 0.3, 1.28 + v * 0.3, 0.45], 12, {
          size: 0.17,
          tints: [0x7fae33, 0xb383ea, 0xffd55e],
          spread: 1.6,
        });
      }
    }
    lantern(y, 0.95, 2.02, 0.72, 0.5);
    barrel(y, 1.75, 0, 0.1, 0.95);
    sack(y, -1.65, 0, 0.45, 0.8);
    sack(y, -1.75, 0, -0.25, 0.9, 0xb38a5c);
  });
}
// Forge hood, coals, bellows, anvil and quenching barrel. The smith works on the +Z side.
export function smithy(y, x, z, yaw) {
  y.at(x, 0, z, yaw, () => {
    y.box(ink.stone, 0, 0, -0.2, 1.7, 0.95, 1.2, { tile: surface.wall, cell: 1.1, top: [1.5, 1.05] });
    y.box(ink.stone, 0, 1.75, -0.35, 1.7, 0.95, 1.05, { tile: surface.wall, cell: 1.1, top: [0.7, 0.6] });
    y.box(ink.stone, 0, 2.7, -0.4, 0.66, 1.5, 0.6, { tile: surface.wall, cell: 0.9, top: [0.56, 0.5] });
    y.box(iron, 0, 1.66, -0.33, 1.8, 0.12, 1.15, { tile: plain, tone: () => 1.4 });
    for (const s of [-1, 1])
      y.box(ink.stone, s * 0.66, 0.92, -0.55, 0.3, 0.85, 0.4, { tile: surface.wall, cell: 0.9 });
    for (let k = 0; k < 10; k++)
      y.part(
        'gem',
        k % 3 ? 0xff7a1e : 0xffc14a,
        -0.42 + (k % 5) * 0.2,
        0.99,
        -0.35 + Math.floor(k / 5) * 0.28,
        0.26,
        0.17,
        0.26,
        0,
        k,
        0,
        glow,
      );
    y.fire(0, 0.92, -0.2, 0.42);
    y.bellows(0, 1.15, 0);
    y.smoke(0, 4.3, -0.4);
    sign(y, 0, 3.2, -0.12, 'smith', 0x39404f);
    y.drum(
      0x6b4327,
      1,
      1.05,
      [
        [0, 0.3],
        [0.5, 0.25],
      ],
      { sides: 9, tile: surface.bark },
    );
    y.box(0x8992a3, 1, 0.5, 1.05, 0.34, 0.14, 0.24, { tile: surface.armor, top: [0.2, 0.18] });
    y.box(0xa3adbf, 1, 0.64, 1.05, 0.62, 0.17, 0.26, { tile: surface.armor });
    y.sweep(
      [
        [1.3, 0.73, 1.05, 0.07],
        [1.62, 0.77, 1.05, 0.01],
      ],
      0xa3adbf,
      { tile: surface.armor, sides: 6 },
    );
    y.strut([0.75, 0.86, 1.05], [1.25, 0.86, 1.1], 0.06, 0.06, pale);
    y.box(0x59606e, 1.22, 0.8, 1.1, 0.14, 0.14, 0.24, { tile: plain });
    barrel(y, -1.3, 0, 0.3, 0.9);
    y.strut([-1.35, 0.8, 0.35], [-1.2, 1.5, 0.1], 0.05, 0.05, 0xd5dbe6, surface.armor);
    y.sweep(
      [
        [0.95, 0.75, -0.3, 0.22],
        [1.25, 0.75, -0.3, 0.3],
        [1.5, 0.75, -0.3, 0.06],
      ],
      ink.hide,
      { tile: surface.leather, squash: 0.8 },
    );
    // Finished blades lean on a rack.
    y.strut([-1.7, 1, -0.6], [-0.95, 1, -0.75], 0.09, 0.09, oak);
    for (let k = 0; k < 3; k++)
      y.strut(
        [-1.6 + k * 0.25, 0.1, -0.3],
        [-1.6 + k * 0.25, 1.35, -0.68],
        0.09,
        0.03,
        0xd5dbe6,
        surface.armor,
      );
  });
}
export function trough(y, x, z, yaw = 0) {
  y.at(x, 0, z, yaw, () => {
    y.box(0x8a552f, 0, 0.12, 0, 1.6, 0.42, 0.55, { tile: surface.wood, top: [1.75, 0.66], lid: false });
    y.liquid(
      (u, v) => [(u - 0.5) * 1.62, 0.46, (0.5 - v) * 0.56], 'pool',
      { color: 0x2f7284, flat: true, sub: [8, 3] }
    );
    y.box(0x6a4028, 0, 0.13, 0, 1.5, 0.04, 0.45, { tile: surface.wood });
    for (const s of [-1, 1]) y.box(oak, s * 0.62, 0, 0, 0.16, 0.3, 0.7, { tile: surface.wood });
  });
}
export function noticeboard(y, x, z, yaw, roof) {
  y.at(x, 0, z, yaw, () => {
    for (const s of [-1, 1]) y.strut([s * 0.8, -0.1, 0], [s * 0.78, 2.1, 0], 0.16, 0.16, oak);
    y.box(pale, 0, 0.85, 0, 1.55, 1.05, 0.08, { tile: surface.wood, cell: 0.9 });
    for (let k = 0; k < 6; k++) {
      const px = -0.52 + (k % 3) * 0.5,
        py = 1.08 + Math.floor(k / 3) * 0.46;
      y.sheet(
        (u, v) => [
          px + (u - 0.5) * 0.36 + 0.05 * (v - 0.5) * ((k % 3) - 1),
          py + (v - 0.4) * 0.4,
          0.06 + 0.05 * (1 - v) * (k % 2),
        ],
        [0xfff0c9, 0xf1d8a0, 0xfff7e2][k % 3],
        plain,
        { sub: [1, 2] },
      );
      y.part('gem', 0xd8362b, px, py + 0.19, 0.09, 0.05, 0.05, 0.05, 0, 0, 0, plain);
    }
    for (const s of [-1, 1])
      y.shingles(
        (u, v) => [(u - 0.5) * 2.2, 1.98 + 0.42 * v + 0.05 * (2 * u - 1) ** 2, s * 0.48 * (1 - v)],
        roof,
        { cols: 7, rows: 2, thick: 0.06, flip: s < 0 },
      );
  });
}
export function signpost(y, tints = [pale, 0x9b6a3d]) {
  y.strut([0, -0.2, 0], [0.06, 2.5, 0], 0.19, 0.19, oak);
  y.part('finial', oak, 0.06, 2.62, 0, 0.36, 0.3, 0.36, 0, 0.78, 0, surface.wood);
  [
    [2.12, 0.35],
    [1.68, -2.7],
    [1.25, 1.9],
  ].forEach(([h, a], k) =>
    y.at(
      0.04,
      h,
      0,
      a,
      () => {
        y.box(tints[k % 2], 0.5, -0.16, 0.12, 0.95, 0.31, 0.07, { tile: surface.wood, cell: 1.2 });
        y.sheet((u, v) => [0.97 + u * 0.24, (v - 0.5) * 0.31 * (1 - u), 0.155], tints[k % 2], surface.wood, {
          both: true,
        });
        y.box(0x553527, 0.45, -0.03, 0.158, 0.6, 0.045, 0.01, { tile: plain });
      },
      1,
      0,
      0.05 * (k - 1),
    ),
  );
  for (let k = 0; k < 5; k++)
    y.rock(0.36 * Math.cos(k * 1.3), 0.02, 0.36 * Math.sin(k * 1.3), 0.42, 0.34, 0.36, k, 0x88847b, true);
}
export function brazier(y, x, h, z, size = 1, tint) {
  y.at(
    x,
    h,
    z,
    0.3,
    () => {
      for (let k = 0; k < 3; k++) {
        const a = (k * tau) / 3;
        y.sweep(
          [
            [0.42 * Math.cos(a), 0, 0.42 * Math.sin(a), 0.04],
            [0.16 * Math.cos(a), 0.5, 0.16 * Math.sin(a), 0.035],
            [0.4 * Math.cos(a), 1.02, 0.4 * Math.sin(a), 0.03],
            [0.52 * Math.cos(a), 1.24, 0.52 * Math.sin(a), 0.012],
          ],
          iron,
          { tile: plain },
        );
      }
      y.drum(
        iron,
        0,
        0,
        [
          [0.66, 0.12],
          [0.76, 0.32],
          [1, 0.42],
          [1.05, 0.45],
          [1.04, 0.36],
          [0.9, 0],
        ],
        { sides: 9, across: 3, tile: plain, tone: () => 1.35 },
      );
      y.drum(
        brass,
        0,
        0,
        [
          [0.93, 0.43],
          [1.0, 0.45],
        ],
        { sides: 9, tile: plain },
      );
      for (let k = 0; k < 7; k++)
        y.part(
          'gem',
          tint ?? (k % 2 ? 0xff7a1e : 0xffc14a),
          0.22 * Math.cos(k * 0.9),
          1.0,
          0.22 * Math.sin(k * 0.9),
          0.24,
          0.2,
          0.24,
          0,
          k,
          0,
          glow,
        );
      y.fire(0, 0.92, 0, 0.5 * size, tint);
    },
    size,
  );
}
// Skulls grin towards +Z.
export function skull(y, x, h, z, size = 1, yaw = 0, horns = false) {
  y.at(
    x,
    h,
    z,
    yaw,
    () => {
      const bone = ink.bone;
      // One carved mass runs from a domed crown to a long muzzle, pinched beneath the cheekbones.
      const swell = [0.03, 0.17, 0.225, 0.235, 0.2, 0.13, 0.115, 0.105, 0.03];
      y.sheet(
        (u, v) => {
          const a = -u * tau,
            k = Math.min(7, Math.floor(v * 8)),
            f = v * 8 - k;
          const r = swell[k] + (swell[k + 1] - swell[k]) * f;
          return [r * Math.sin(a), 0.49 - 0.52 * v, r * 0.92 * Math.cos(a) + 0.12 * v * v - 0.03];
        },
        bone,
        surface.plaster,
        { across: 2, sub: [6, 8], flip: true, tone: (u, v) => 1.05 - 0.35 * v },
      );
      for (const s of [-1, 1]) {
        y.part('ball', 0x1c1016, s * 0.095, 0.27, 0.17, 0.12, 0.12, 0.1, 0, 0, s * 0.4, plain);
        y.sweep(
          [
            [s * 0.02, 0.29, 0.22, 0.022],
            [s * 0.1, 0.35, 0.2, 0.034],
            [s * 0.2, 0.36, 0.08, 0.02],
          ],
          bone,
          { sides: 6, tile: surface.plaster },
        );
        y.sweep(
          [
            [s * 0.21, 0.24, 0.06, 0.03],
            [s * 0.16, 0.18, 0.17, 0.03],
            [s * 0.08, 0.12, 0.2, 0.015],
          ],
          bone,
          { sides: 6, tile: surface.plaster },
        );
        y.part('gem', 0x1c1016, s * 0.035, 0.08, 0.19, 0.035, 0.1, 0.04, 0, 0, s * 0.3, plain);
        if (horns)
          y.sweep(
            [
              [s * 0.17, 0.4, 0, 0.075],
              [s * 0.42, 0.5, 0.02, 0.06],
              [s * 0.6, 0.72, 0.1, 0.035],
              [s * 0.56, 0.95, 0.2, 0.006],
            ],
            0xc9b48a,
            { sides: 7, tile: surface.bark },
          );
      }
      for (let k = 0; k < 6; k++)
        y.sweep(
          [
            [-0.075 + k * 0.03, 0.01, 0.17, 0.015],
            [-0.075 + k * 0.03, -0.07 - 0.03 * (k % 5 ? 0 : 1), 0.18, 0.004],
          ],
          0xfff4d8,
          { tile: plain },
        );
    },
    size,
  );
}
// A leaning rib or tusk, tapering to a point.
export function rib(y, x, z, yaw, tall, curl, color = ink.bone, thick = 0.16) {
  y.at(x, 0, z, yaw, () => {
    const path = [];
    for (let k = 0; k <= 7; k++) {
      const t = k / 7;
      path.push([
        0,
        tall * Math.sin(t * 1.75) - 0.2,
        curl * (1 - Math.cos(t * 1.9)) * 0.8,
        thick * (1.05 - t) + 0.012,
      ]);
    }
    y.sweep(path, color, { sides: 7, tile: plain, hint: [1, 0, 0] });
  });
}
export function bones(y, x, z, count = 6) {
  for (let k = 0; k < count; k++) {
    const a = y.rand() * tau,
      r = y.rand() * 0.9,
      l = 0.25 + y.rand() * 0.35,
      b = y.rand() * tau;
    const px = x + r * Math.cos(a),
      pz = z + r * Math.sin(a);
    y.sweep(
      [
        [px, 0.07, pz, 0.075],
        [px + l * 0.2 * Math.cos(b), 0.09, pz + l * 0.2 * Math.sin(b), 0.035],
        [px + l * 0.8 * Math.cos(b), 0.09, pz + l * 0.8 * Math.sin(b), 0.035],
        [px + l * Math.cos(b), 0.07, pz + l * Math.sin(b), 0.075],
      ],
      ink.bone,
      { sides: 5, tile: plain },
    );
  }
}
// Standing stone with a carved, glowing rune. Faces +Z.
export function menhir(y, x, z, tall, yaw = 0, rune, color = 0x8d8a92, tints) {
  y.at(x, 0, z, yaw, () => {
    // A slab that wind and frost have worn: uneven all round, one shoulder higher than the other.
    const seed = y.rand() * 9,
      slant = (y.rand() < 0.5 ? 1 : -1) * 0.55;
    const square = (c) => Math.sign(c) * Math.abs(c) ** 0.6;
    y.sheet(
      (u, v) => {
        const a = u * tau,
          close = v > 0.86 ? Math.sqrt(Math.max(0, 1 - ((v - 0.86) / 0.14) ** 2)) : 1,
          worn = 1 + 0.07 * Math.sin(a * 3 + seed + v * 5) + 0.05 * Math.sin(a * 5 - v * 9 + seed * 2),
          wide = tall * 0.23 * (1 - 0.32 * v * v) * worn * close,
          x = wide * square(Math.sin(a));
        return [x, -0.3 + v * (tall + 0.3) + slant * x * v ** 3, 0.6 * wide * square(Math.cos(a))];
      },
      color,
      surface.rock,
      { across: 3, rise: 2, sub: [5, 5], tone: (u, v) => 0.62 + 0.45 * Math.min(1, v * 3) },
    );
    y.leaves((u, v) => [(u - 0.5) * tall * 0.5, v * tall * 0.3, tall * 0.15], 14, {
      size: 0.18,
      tints,
      spread: 1.6,
    });
    if (rune) {
      const s = tall * 0.075,
        q = tall * 0.132;
      const line = (a, b, c, d) =>
        y.sweep(
          [
            [a * s, tall * 0.62 + b * s, q, 0.016],
            [c * s, tall * 0.62 + d * s, q, 0.016],
          ],
          rune,
          { tile: glow },
        );
      line(0, -2, 0, 2);
      line(0, 2, 1, 1);
      line(1, 1, 0, 0);
      line(0, 0, -1, 1);
      line(-1, -1, 0, -2);
    }
  });
}
