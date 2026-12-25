// The houses, towers and mills of Hearthvale and the Amber Wilds: timber frames and logs.
import { surface } from './paint.js';
import { ink, plain, glow } from './masonry.js';
import { palettes, gable, pediment, chimney, quoins, footings, framing, spire, logwall } from './joinery.js';
import { lantern, banner, pennant, casement, door, ivy, sign } from './fittings.js';
import { barrel, crate, hay } from './furniture.js';

const tau = Math.PI * 2;
const { oak, brass } = ink;

// ——— Hearthvale: buttressed stone, jettied plaster and tall slate hats ———
export function hearthHouse(y, n, o = {}) {
  const c = y.look ?? palettes[0],
    inn = o.kind === 'inn';
  const w = inn ? 6.2 : 5.3,
    d = inn ? 5 : 4.8,
    base = inn ? 2.9 : 2.5,
    loft = inn ? 2.3 : 1.75;
  y.box(c.stone, 0, -0.2, 0, w + 0.55, base + 0.2, d + 0.5, {
    tile: surface.wall,
    top: [w - 0.1, d - 0.1],
    cell: 1.7,
  });
  quoins(y, w + 0.3, d + 0.25, base, c.stone);
  // Raked buttresses shoulder the jetty.
  for (const s of [-1, 1])
    for (const z of [-d * 0.28, d * 0.28])
      y.box(c.stone, s * (w / 2 + 0.22), -0.2, z, 0.85, base, 0.62, {
        tile: surface.wall,
        cell: 1,
        top: [0.25, 0.5],
      });
  footings(y, w + 0.8, d + 0.8);
  const W = w + 0.5,
    D = d + 0.55,
    top = base + loft;
  y.box(c.plaster, 0, base, 0, W, loft, D, { tile: surface.plaster, cell: 2, top: [W + 0.16, D + 0.16] });
  for (let k = 0; k < 7; k++) {
    // Joist ends carry the upper floor.
    const x = (k / 6 - 0.5) * (W - 0.2);
    y.box(oak, x, base - 0.17, 0, 0.2, 0.22, D + 0.42, { tile: surface.wood, cell: 9 });
  }
  y.strut(
    [-W / 2 - 0.12, base + 0.06, D / 2 + 0.08],
    [W / 2 + 0.12, base + 0.06, D / 2 + 0.08],
    0.26,
    0.24,
    oak,
  );
  y.strut(
    [-W / 2 - 0.12, base + 0.06, -D / 2 - 0.08],
    [W / 2 + 0.12, base + 0.06, -D / 2 - 0.08],
    0.26,
    0.24,
    oak,
  );
  for (const [yaw, span, z] of [
    [0, W, D / 2],
    [Math.PI / 2, D, W / 2],
    [Math.PI, W, D / 2],
    [-Math.PI / 2, D, W / 2],
  ])
    framing(y, span, base, loft, z + 0.06, yaw, oak, n);
  const ridge = top + (inn ? 5 : 4.6);
  const roof = gable(y, {
    half: W / 2 + 0.85,
    len: D + 1.6,
    eave: top - 0.55,
    ridge,
    color: c.roof,
    cols: 13,
    rows: 9,
    sway: 0.42,
    kick: 0.5,
  });
  for (const s of [-1, 1])
    pediment(y, roof, s * (D / 2 + 0.02), s, top - 0.02, c.plaster, surface.plaster, 0.9);
  // The front gable: king post, collar, sunburst braces and a rose window.
  const face = D / 2 + 0.1;
  y.strut([-W * 0.4, top + 0.04, face], [W * 0.4, top + 0.04, face], 0.24, 0.24, oak);
  const eye = top + 1.35;
  for (const s of [-1, 1]) {
    y.sweep(
      [
        [s * W * 0.32, top + 0.1, face, 0.08],
        [s * W * 0.26, top + 1.1, face, 0.08],
        [s * 0.5, top + 2.1, face, 0.08],
      ],
      oak,
      { tile: surface.wood },
    );
    y.sweep(
      [
        [s * 0.1, top + 2.9, face, 0.07],
        [s * 0.35, top + 2.3, face, 0.07],
        [s * 0.85, top + 1.95, face, 0.07],
      ],
      oak,
      { tile: surface.wood },
    );
  }
  y.strut([0, eye + 0.6, face], [0, ridge - 0.9, face], 0.2, 0.2, oak);
  if (n % 2) casement(y, 0, top + 0.5, face, 0.95, 0.95, { arch: 0.36, box: [0xe83f4f, 0xffc93f, 0xffffff] });
  else {
    y.at(0, eye, face, 0, () => {
      y.drum(
        oak,
        0,
        0,
        [
          [0, 0.72],
          [0.001, 0],
        ],
        { sides: 12, tile: surface.wood },
      );
      const rim = [];
      for (let k = 0; k <= 12; k++)
        rim.push([0.6 * Math.cos((k * tau) / 12), 0.6 * Math.sin((k * tau) / 12), 0.06, 0.09]);
      y.sheet((u, v) => [0.56 * v * Math.sin(-u * tau), 0.56 * v * Math.cos(-u * tau), 0.04], c.glass, glow, {
        sub: [12, 2],
        flip: true,
        tone: (u, v) => 1.15 - 0.45 * v,
      });
      y.sweep(rim, oak, { tile: surface.wood });
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 4;
        y.sweep(
          [
            [-0.56 * Math.cos(a), -0.56 * Math.sin(a), 0.07, 0.022],
            [0.56 * Math.cos(a), 0.56 * Math.sin(a), 0.07, 0.022],
          ],
          0x3b2a2a,
          { tile: plain },
        );
      }
      y.part('gem', brass, 0, 0, 0.1, 0.24, 0.24, 0.14, 0, 0, 0, surface.gold);
    });
  }
  const up = base + 0.52,
    beds = [
      [0xe83f4f, 0xffc93f, 0xff8fb0],
      [0xb383ea, 0xffffff, 0xff8fb0],
    ][n % 2];
  for (const s of [-1, 1])
    casement(y, s * W * 0.335, up, face, 0.82, loft * 0.5, { box: beds, shutters: inn ? 0x2f5f9e : 0 });
  if (inn) casement(y, 0, up - 0.1, face, 1.25, loft * 0.56, { arch: 0.22 });
  const wall = d / 2 + 0.16;
  door(y, 0, 0.16, wall, inn ? 1.45 : 1.25, 1.75, {
    color: [0x7a3f22, 0x31578f, 0x3d6b3a][n % 3],
    frame: c.stone,
    frameTile: surface.rock,
  });
  y.box(0xb7aca4, 0, -0.1, wall + 0.55, 2.1, 0.27, 0.9, { tile: surface.rock, cell: 1 });
  y.box(0xb7aca4, 0, -0.14, wall + 1, 2.6, 0.18, 0.8, { tile: surface.rock, cell: 1.2 });
  for (const s of [-1, 1])
    casement(y, s * w * 0.34, 0.95, wall - 0.03, 0.85, 1.05, {
      arch: 0.3,
      frame: c.stone,
      tile: surface.rock,
      box: beds,
    });
  // A little hood of slate over the step, on carved knees.
  const hood = (s) => (u, v) => [
    s * 1.25 * (1 - v),
    base - 0.42 + 0.72 * (0.6 * v + 0.4 * v * v),
    wall - 0.1 + u * 1.25,
  ];
  for (const s of [-1, 1]) {
    y.shingles(hood(s), c.roof, { cols: 4, rows: 3, thick: 0.09, flip: s > 0 });
    y.sweep(
      [
        [s * 1.02, 1.55, wall + 0.02, 0.08],
        [s * 1.04, 2.0, wall + 0.4, 0.08],
        [s * 1.04, base - 0.42, wall + 1, 0.08],
      ],
      oak,
      { tile: surface.wood, hint: [1, 0, 0] },
    );
    y.sweep(
      [
        [s * 1.36, base - 0.44, wall + 1.14, 0.075],
        [s * 0.6, base - 0.12, wall + 1.14, 0.08],
        [0, base + 0.36, wall + 1.14, 0.08],
      ],
      oak,
      { tile: surface.wood },
    );
  }
  y.part('gem', brass, 0, base + 0.42, wall + 1.2, 0.26, 0.46, 0.16, 0, 0, 0, surface.gold);
  lantern(y, 0, base + 0.1, wall + 1, 0.62);
  chimney(y, (n % 2 ? -1 : 1) * W * 0.3, -D * 0.2, top + 0.6, ridge + 0.5, c.stone, n % 2 ? 0.07 : -0.06);
  // Lucarnes look out of the long slopes.
  for (const s of [-1, 1])
    y.at(s * (W / 2 - 0.25), top + 0.35, 0.3, (s * Math.PI) / 2, () => {
      y.box(c.plaster, 0, 0, -0.35, 1.25, 1.1, 1.3, { tile: surface.plaster, cell: 1.4 });
      casement(y, 0, 0.18, 0.32, 0.66, 0.68, { arch: 0.16 });
      for (const q of [-1, 1])
        y.shingles((u, v) => [q * 0.95 * (1 - v), 0.92 + 0.95 * v ** 1.2, -1.5 + u * 2.15], c.roof, {
          cols: 5,
          rows: 4,
          thick: 0.08,
          flip: q > 0,
        });
    });
  ivy(y, (n % 2 ? 1 : -1) * (W / 2 - 0.4), 0, d / 2 + 0.32, 1.5, base + loft * 0.9);
  ivy(y, W / 2 + 0.1, 0, -0.6, 2, base + loft, Math.PI / 2);
  if (o.kind && o.kind !== 'home') sign(y, (n % 2 ? -1 : 1) * W * 0.44, base + 0.12, D / 2 + 0.1, o.kind);
  if (o.kind === 'stable') {
    hay(y, -w * 0.3, 0, d / 2 + 0.9, 0.2);
    hay(y, -w * 0.3 + 0.1, 0.62, d / 2 + 0.85, -0.15);
  } else {
    barrel(y, w * 0.42, 0, d / 2 + 0.62, 0.95);
    if (inn) barrel(y, -w * 0.4, 0, d / 2 + 0.72, 1.05);
    else crate(y, -w * 0.4, 0, d / 2 + 0.72, 0.7, 0.3);
  }
}
export function hearthTower(y) {
  const c = y.look ?? palettes[0];
  y.drum(
    c.stone,
    0,
    0,
    [
      [-0.2, 2.5],
      [0.9, 2.12],
      [1, 1.95],
      [6.6, 1.72],
    ].flatMap((p, i, all) => (i < 3 ? [p] : [[3.8, 1.84], p])),
    { sides: 14, across: 7, tile: surface.wall },
  );
  for (const h of [1, 3.8, 6.5])
    y.drum(
      0xb7aca4,
      0,
      0,
      [
        [h - 0.12, 2.0 - h * 0.035],
        [h + 0.02, 2.14 - h * 0.035],
        [h + 0.16, 2.0 - h * 0.035],
      ],
      { sides: 14, across: 7, tile: surface.rock },
    );
  for (let k = 0; k < 4; k++)
    y.at(0, 0, 0, (k * tau) / 4 + 0.78, () =>
      y.box(c.stone, 0, -0.2, 1.95, 0.7, 2.8, 1, { tile: surface.wall, cell: 1, top: [0.45, 0.2] }),
    );
  // The watch room overhangs on stone corbels.
  for (let k = 0; k < 12; k++)
    y.at(0, 0, 0, (k * tau) / 12, () =>
      y.box(c.stone, 0, 6.35, 1.75, 0.34, 0.75, 0.3, { tile: surface.rock, top: [0.34, 1] }),
    );
  y.drum(
    c.plaster,
    0,
    0,
    [
      [7.05, 2.22],
      [9.1, 2.3],
    ],
    { sides: 14, across: 7, tile: surface.plaster },
  );
  y.drum(
    oak,
    0,
    0,
    [
      [6.95, 2.1],
      [7, 2.36],
      [7.22, 2.36],
      [7.24, 2.2],
    ],
    { sides: 14, across: 7, tile: surface.wood },
  );
  y.drum(
    oak,
    0,
    0,
    [
      [8.9, 2.3],
      [8.95, 2.42],
      [9.15, 2.42],
    ],
    { sides: 14, across: 7, tile: surface.wood },
  );
  for (let k = 0; k < 7; k++)
    y.at(0, 0, 0, (k * tau) / 7, () => {
      casement(y, 0, 7.55, 2.16, 0.78, 0.95, { arch: 0.25 });
      y.at(0, 0, 0, tau / 14, () => y.strut([0, 7.1, 2.25], [0, 9, 2.33], 0.2, 0.18, oak));
    });
  for (const [a, h] of [
    [0.2, 2.2],
    [1.6, 4.6],
    [-1.3, 4.4],
    [3.2, 2.6],
  ])
    y.at(0, 0, 0, a, () =>
      casement(y, 0, h, 1.86 - h * 0.02, 0.46, 0.95, { arch: 0.24, frame: c.stone, tile: surface.rock }),
    );
  y.at(0, 0, 0, 0.75, () => banner(y, 0, 6.2, 1.98, 1.15, 3, c.cloth));
  spire(y, { from: 8.85, to: 14.8, r: 3.05, color: c.roof, sides: 17, rows: 12 });
  y.sweep(
    [
      [0, 14.6, 0, 0.05],
      [0, 17, 0, 0.035],
    ],
    brass,
    { tile: plain },
  );
  pennant(y, 0.03, 16.9, 0, 1.9, c.cloth);
  // A stair turret clings to one shoulder.
  y.at(1.75, 0, -1.2, 0, () => {
    y.drum(
      c.stone,
      0,
      0,
      [
        [3.2, 0.12],
        [4.6, 0.8],
        [8.2, 0.78],
      ],
      { sides: 10, across: 4, tile: surface.wall },
    );
    y.at(0, 0, 0, 1.6, () =>
      casement(y, 0, 6, 0.74, 0.34, 0.7, { arch: 0.17, frame: c.stone, tile: surface.rock }),
    );
    spire(y, { from: 8, to: 11.4, r: 1.2, color: c.roof, sides: 10, rows: 7, thick: 0.1 });
  });
  ivy(y, 0, 0, 2.0, 2.2, 5.4, -0.75);
  ivy(y, 0, 0, 2.0, 1.8, 3.6, 2.4);
}
const autumn = [0xd8621c, 0xf0962a, 0xb23a1a, 0xf4bb3c];
export function amberHouse(y, n, o = {}) {
  const c = y.look ?? palettes[1],
    inn = o.kind === 'inn',
    w = inn ? 5.6 : 4.9,
    d = inn ? 5 : 4.6;
  y.box(c.stone, 0, -0.3, 0, w + 0.9, 0.95, d + 0.9, {
    tile: surface.wall,
    top: [w + 0.5, d + 0.5],
    cell: 1.3,
  });
  footings(y, w + 1.2, d + 1.2, 14);
  const h = 2.5,
    base = 0.62;
  for (const [yaw, span, z] of [
    [0, w, d / 2],
    [Math.PI, w, d / 2],
    [Math.PI / 2, d, w / 2],
    [-Math.PI / 2, d, w / 2],
  ])
    logwall(y, span, span === w ? h : 1.8, base, z, yaw, c.wood);
  const ridge = inn ? 8.6 : 7.8;
  const roof = gable(y, {
    half: w / 2 + 1.35,
    len: d + 2.2,
    eave: 1.35,
    ridge,
    color: c.roof,
    trim: 0x553527,
    cols: 12,
    rows: 10,
    sway: 0.35,
    kick: 0.62,
    prow: 0.13,
    bare: true,
    moss: 0x8a6a25,
    mossy: 0.3,
  });
  const face = d / 2 + 0.12;
  for (const s of [-1, 1])
    pediment(y, roof, s * (d / 2 + 0.02), s, base + h - 0.05, 0x9b6a3d, surface.wood, 0.75);
  // Carved prow beams cross above each gable like antlers.
  for (const e of [-1, 1]) {
    const z = e * ((d + 2.2) / 2) * 1.14;
    for (const s of [-1, 1]) {
      y.sweep(
        [
          [-s * 0.9, ridge - 1.6, z, 0.13],
          [0, ridge - 0.1, z + e * 0.12, 0.13],
          [s * 0.62, ridge + 0.75, z + e * 0.2, 0.11],
          [s * 1.0, ridge + 1.35, z + e * 0.2, 0.08],
          [s * 0.86, ridge + 1.75, z + e * 0.2, 0.035],
        ],
        0x795336,
        { tile: surface.wood },
      );
      y.sweep(
        [
          [s * 0.66, ridge + 0.8, z + e * 0.2, 0.06],
          [s * 1.2, ridge + 0.95, z + e * 0.2, 0.02],
        ],
        0x795336,
        { tile: surface.wood },
      );
    }
    y.part('gem', brass, 0, ridge - 0.05, z + e * 0.32, 0.4, 0.6, 0.18, 0, 0, 0, surface.gold);
  }
  casement(y, 0, base + h + 0.25, face, 1.35, 1.0, { arch: 0.45, box: [0xf0962a, 0xb23a1a, 0xffd75e] });
  y.strut(
    [-w * 0.44, base + h + 0.02, face + 0.08],
    [w * 0.44, base + h + 0.02, face + 0.08],
    0.3,
    0.3,
    0x795336,
  );
  for (const s of [-1, 1])
    y.sweep(
      [
        [s * w * 0.36, base + h, face, 0.1],
        [s * w * 0.27, base + h + 1.4, face, 0.1],
        [0.12 * s, ridge - 1.1, face, 0.08],
      ],
      0x553527,
      { tile: surface.wood },
    );
  // The porch: two carved trunks and a plank deck.
  y.box(0x9b6a3d, 0, 0.1, d / 2 + 0.85, w * 0.8, 0.46, 1.5, { tile: surface.wood, cell: 0.9 });
  y.box(c.stone, 0, -0.1, d / 2 + 1.75, 1.7, 0.34, 0.6, { tile: surface.rock });
  for (const s of [-1, 1]) {
    const x = s * w * 0.36,
      z = d / 2 + 1.42;
    y.sweep(
      [
        [x, 0.4, z, 0.22],
        [x, 1.1, z, 0.16],
        [x, 1.5, z, 0.2],
        [x, 2.6, z, 0.15],
        [x * 0.98, 3.3, z, 0.19],
      ],
      0x6b4327,
      { sides: 8, tile: surface.bark },
    );
    for (const k of [0.62, 1.5, 3.02])
      y.drum(
        brass,
        x,
        z,
        [
          [k, 0.225],
          [k + 0.1, 0.225],
        ],
        { sides: 8, tile: surface.gold },
      );
    y.sweep(
      [
        [x, 2.5, z, 0.07],
        [x * 0.72, 3.05, z, 0.07],
        [x * 0.3, 3.24, z, 0.07],
      ],
      0x795336,
      { tile: surface.wood },
    );
    casement(y, s * w * 0.31, 1.25, d / 2 + 0.16, 0.85, 0.95, { shutters: 0xa8391f });
    lantern(y, x * 0.55, 3.2, z, 0.6);
    // Garlands of maple leaves run down the barge boards.
    y.leaves(
      (u, v) => {
        const p = roof.slope(s, 0.12)(0.995, v);
        return [p[0] + (u - 0.5) * 0.4, p[1] + 0.05, p[2] + 0.16 - (u - 0.5) * 0.1];
      },
      46,
      { size: 0.3, tints: autumn },
    );
  }
  y.strut([-w * 0.42, 3.36, d / 2 + 1.42], [w * 0.42, 3.36, d / 2 + 1.42], 0.24, 0.24, 0x553527);
  door(y, 0, 0.56, d / 2 + 0.2, 1.3, 1.6, { color: 0x8a552f, frame: 0x553527 });
  chimney(y, (n % 2 ? -1 : 1) * w * 0.27, -d * 0.16, 3.6, ridge + 0.7, c.stone, n % 2 ? 0.05 : -0.05);
  // Cut logs are stacked along one flank.
  y.at((n % 2 ? 1 : -1) * (w / 2 + 0.75), 0, 0, 0, () => {
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < 5 - r; k++)
        y.sweep(
          [
            [0, 0.22 + r * 0.34, -0.95 + r * 0.19 + k * 0.4, 0.19],
            [n % 2 ? 0.75 : -0.75, 0.22 + r * 0.34, -0.95 + r * 0.19 + k * 0.4, 0.19],
          ],
          0xa9713f,
          { sides: 7, tile: surface.bark, hint: [0, 1, 0] },
        );
  });
  ivy(y, (n % 2 ? 1 : -1) * w * 0.47, 0, d / 2 + 0.32, 1.2, 2.4, 0, autumn);
  if (o.kind && o.kind !== 'home') sign(y, w * 0.49, 2.75, d / 2 + 0.2, o.kind, 0x8f2f1b);
  if (o.kind === 'stable') hay(y, -w * 0.42, 0, d / 2 + 1.9, 0.3);
  else barrel(y, w * 0.44, 0.5, d / 2 + 0.75, 0.85);
}
// `leaves` are the colours of what climbs up its foot.
export function windmill(y, leaves = autumn) {
  const c = y.look ?? palettes[1];
  y.drum(
    c.stone,
    0,
    0,
    [
      [-0.2, 2.45],
      [1, 2.2],
      [2.8, 2.05],
    ],
    { sides: 12, across: 6, tile: surface.wall },
  );
  y.drum(
    0x9b6a3d,
    0,
    0,
    [
      [2.8, 2.15],
      [9.2, 1.45],
    ],
    { sides: 10, across: 10, tile: surface.wood, flat: true },
  );
  y.drum(
    0x9b6a3d,
    0,
    0,
    [
      [2.62, 2.0],
      [2.7, 3.0],
      [2.86, 3.0],
      [2.87, 2.0],
    ],
    { sides: 10, across: 10, tile: surface.wood },
  );
  for (let k = 0; k < 10; k++) {
    const a = ((k + 0.5) * tau) / 10;
    y.strut(
      [2.9 * Math.sin(a), 2.8, 2.9 * Math.cos(a)],
      [2.95 * Math.sin(a), 3.6, 2.95 * Math.cos(a)],
      0.12,
      0.12,
      0x553527,
    );
    y.strut(
      [2.05 * Math.sin(a), 1.7, 2.05 * Math.cos(a)],
      [2.8 * Math.sin(a), 2.65, 2.8 * Math.cos(a)],
      0.16,
      0.16,
      0x553527,
    );
    const b = a + tau / 10;
    y.strut(
      [2.95 * Math.sin(a), 3.55, 2.95 * Math.cos(a)],
      [2.95 * Math.sin(b), 3.55, 2.95 * Math.cos(b)],
      0.1,
      0.12,
      0x795336,
    );
  }
  for (const h of [4.9, 7.1, 9.1])
    y.drum(
      0x553527,
      0,
      0,
      [
        [h, 2.3 - h * 0.094],
        [h + 0.2, 2.28 - h * 0.094],
      ],
      { sides: 10, tile: surface.wood },
    );
  spire(y, { from: 8.95, to: 13, r: 2.35, color: c.roof, sides: 14, rows: 8, moss: 0x8a6a25, mossy: 0.3 });
  door(y, 0, 0, 2.2, 1.2, 1.5, { color: 0x8a552f });
  for (const a of [0, 1.9, -1.9, 3.1])
    y.at(0, 0, 0, a, () => casement(y, 0, 5.4, 1.84, 0.7, 0.95, { arch: 0.2 }));
  // Canvas sails on lattice arms, turned to face the square.
  y.sweep(
    [
      [0, 8.3, 1.2, 0.24],
      [0, 8.4, 2.75, 0.2],
    ],
    0x553527,
    { sides: 8, tile: surface.wood, hint: [1, 0, 0] },
  );
  const sails = (y) => {
    y.part('gem', brass, 0, 0, 0.25, 0.7, 0.7, 0.55, 0, 0, 0, surface.gold);
    for (let k = 0; k < 4; k++)
      y.at(
        0,
        0,
        0,
        0,
        () => {
          y.strut([0, 0, 0], [0, 5, 0], 0.17, 0.15, 0x553527);
          for (let j = 0; j < 7; j++)
            y.strut([-0.1, 1.1 + j * 0.62, 0.02], [1.15, 1.15 + j * 0.62, 0.1], 0.07, 0.06, 0x795336);
          y.strut([1.12, 1, 0.1], [1.12, 5, 0.1], 0.07, 0.07, 0x795336);
          y.sheet(
            (u, v) => [
              0.06 + u * 1.04,
              1.1 + v * 3.75,
              0.09 + 0.16 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI),
            ],
            k % 2 ? 0xf0d9a4 : 0xd06a2c,
            surface.fabric,
            { sub: [3, 6], both: true },
          );
        },
        1,
        0,
        (k * Math.PI) / 2 + 0.42,
      );
  };
  y.moving(0, 8.4, 2.6, 0, sails, (o, t) => (o.rotation.z = 0.34 * t));
  ivy(y, 0.8, 0, 2.15, 2, 3, 0.5, leaves);
}
export function lookout(y) {
  // A living platform wrapped about an old trunk.
  y.sweep(
    [
      [0, -0.3, 0, 1.45],
      [0.1, 0.9, 0, 0.95],
      [-0.12, 3.4, 0.1, 0.72],
      [0.15, 6.4, 0, 0.62],
      [0, 9.4, 0, 0.4],
    ],
    0x6b4327,
    { sides: 10, tile: surface.bark },
  );
  for (let k = 0; k < 6; k++) {
    const a = k * 1.05;
    y.sweep(
      [
        [0.5 * Math.cos(a), 1.2, 0.5 * Math.sin(a), 0.36],
        [1.3 * Math.cos(a), 0.35, 1.3 * Math.sin(a), 0.28],
        [2.3 * Math.cos(a + 0.3), -0.1, 2.3 * Math.sin(a + 0.3), 0.08],
      ],
      0x6b4327,
      { sides: 6, tile: surface.bark },
    );
    y.strut(
      [0.5 * Math.cos(a), 3.6, 0.5 * Math.sin(a)],
      [2.1 * Math.cos(a), 5.1, 2.1 * Math.sin(a)],
      0.2,
      0.2,
      0x553527,
    );
    y.strut(
      [2.05 * Math.cos(a), 5.2, 2.05 * Math.sin(a)],
      [1.9 * Math.cos(a), 7.8, 1.9 * Math.sin(a)],
      0.17,
      0.17,
      0x553527,
    );
    y.at(0, 0, 0, a, () => casement(y, 0, 5.95, 1.72, 0.9, 1.0, {}));
  }
  y.drum(
    0x9b6a3d,
    0,
    0,
    [
      [5, 1.9],
      [5.05, 2.45],
      [5.25, 2.45],
      [5.26, 0],
    ],
    { sides: 12, across: 8, tile: surface.wood },
  );
  y.drum(
    0x9b6a3d,
    0,
    0,
    [
      [5.25, 1.7],
      [7.6, 1.7],
    ],
    { sides: 12, across: 6, tile: surface.wood },
  );
  spire(y, {
    from: 7.4,
    to: 11.4,
    r: 2.9,
    color: (y.look ?? palettes[1]).roof,
    sides: 15,
    rows: 8,
    moss: 0x8a6a25,
    mossy: 0.3,
  });
  y.leaves(
    (u, v) => {
      const a = u * tau;
      return [2.9 * Math.sin(a) * (1 - v * 0.2), 7.3 + v * 0.7, 2.9 * Math.cos(a) * (1 - v * 0.2)];
    },
    170,
    { size: 0.42, tints: autumn, spread: 2 },
  );
  for (let k = 0; k < 9; k++)
    y.strut([1 + 0.02 * k, 0.5 + k * 0.5, -0.45], [1 + 0.02 * k, 0.5 + k * 0.5, 0.45], 0.09, 0.09, 0x795336);
  for (const s of [-1, 1]) y.strut([1, 0, s * 0.42], [1.3, 5.1, s * 0.42], 0.1, 0.1, 0x553527);
  y.at(0, 0, 0, 0.4, () => banner(y, 0, 4.95, 2.5, 1.1, 2.4, (y.look ?? palettes[1]).cloth));
  lantern(y, -1.6, 5, 1.7, 0.8);
}
