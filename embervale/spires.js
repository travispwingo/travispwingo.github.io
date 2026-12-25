// The houses and towers of the Violet Reach and of Frostcrown: slim turrets, and halls under snow.
import { surface } from './paint.js';
import { ink, glow, snowy } from './masonry.js';
import { palettes, gable, icicles, pediment, chimney, footings, spire, hoop } from './joinery.js';
import { lantern, bracket, banner, casement, door, ivy, sign } from './fittings.js';
import { barrel, brazier } from './furniture.js';
import { crystal, floater } from './shards.js';

const tau = Math.PI * 2;
const { brass } = ink;

// ——— Violet Reach: gilded observatories under bell-curved spires ———
const amethyst = 0xb04cff,
  orchid = 0xff7ce8,
  azure = 0x63b8ff;

export function violetHouse(y, n, o = {}) {
  const c = y.look ?? palettes[4],
    inn = o.kind === 'inn',
    r = inn ? 3 : 2.75,
    h = inn ? 3.6 : 3.1;
  y.drum(
    c.stone,
    0,
    0,
    [
      [-0.3, r + 0.55],
      [0.35, r + 0.35],
      [0.5, r],
    ],
    { sides: 8, across: 8, flat: true, tile: surface.wall },
  );
  y.drum(
    c.plaster,
    0,
    0,
    [
      [0.5, r],
      [h, r - 0.12],
    ],
    { sides: 8, across: 8, flat: true, tile: surface.plaster },
  );
  footings(y, r * 2 + 1, r * 2 + 1, 12);
  const eighth = tau / 8;
  for (let k = 0; k < 8; k++) {
    const a = k * eighth;
    y.at(0, 0, 0, a, () => {
      y.box(c.stone, 0, -0.2, r - 0.02, 0.62, h * 0.72, 0.8, {
        tile: surface.wall,
        cell: 1,
        top: [0.42, 0.34],
      });
      y.sweep(
        [
          [0, h * 0.7, r + 0.12, 0.16],
          [0, h, r + 0.02, 0.13],
          [0, h + 0.55, r + 0.35, 0.12],
        ],
        c.stone,
        { tile: surface.rock, hint: [1, 0, 0] },
      );
      y.part('gem', brass, 0, h * 0.72 + 0.1, r + 0.22, 0.26, 0.5, 0.26, 0, 0, 0, surface.gold);
    });
    const front = k === 0;
    y.at(0, 0, 0, a + eighth / 2, () => {
      const p = (r - 0.05) * Math.cos(eighth / 2);
      if (!front)
        casement(y, 0, 1.05, p + 0.05, 0.85, 1.05, {
          arch: 0.75,
          tint: k % 2 ? c.glass : 0xc77bff,
          frame: brass,
          tile: surface.gold,
        });
    });
  }
  // The octagon is turned so that one face, with the door, looks down the path.
  const flat = (r - 0.02) * Math.cos(eighth / 2);
  y.at(0, 0, 0, eighth / 2, () => {
    door(y, 0, 0.32, flat + 0.05, 1.25, 1.75, {
      color: 0x5b3a94,
      frame: brass,
      frameTile: surface.gold,
      trim: brass,
    });
    y.box(0xc4b8d6, 0, -0.1, flat + 0.6, 1.9, 0.42, 1, { tile: surface.rock });
    y.box(0xc4b8d6, 0, -0.1, flat + 1.2, 2.3, 0.22, 0.8, { tile: surface.rock });
    for (const s of [-1, 1]) lantern(y, s * 0.95, 2.62, flat + 0.6, 0.66, c.glass, c.light);
    for (const s of [-1, 1]) bracket(y, s * 0.95, 2.62, flat, 0.62);
    if (o.kind && o.kind !== 'home') sign(y, 1.15, h + 0.15, flat + 0.1, o.kind, 0x4a2a96);
  });
  y.drum(
    brass,
    0,
    0,
    [
      [h - 0.05, r + 0.02],
      [h + 0.02, r + 0.16],
      [h + 0.16, r + 0.16],
      [h + 0.18, r],
    ],
    { sides: 8, across: 8, tile: surface.gold },
  );
  const crown = h + (inn ? 7.4 : 6.2);
  spire(y, {
    from: h + 0.3,
    to: crown,
    r: r + 0.8,
    color: c.roof,
    sides: 18,
    rows: 13,
    bell: 1.8,
    moss: 0x7a4aa0,
    mossy: 0.3,
  });
  hoop(y, h + 0.36, r + 0.83, 0.055, brass, surface.gold);
  for (const v of [h + 2.5, h + 3.9]) hoop(y, v, v < h + 3 ? 1.62 : 1.02, 0.05, brass, surface.gold);
  // A little oriel with its own spire.
  y.at((n % 2 ? 1 : -1) * 1.75, 0, -1.1, 0, () => {
    y.drum(
      c.plaster,
      0,
      0,
      [
        [h + 0.4, 0.75],
        [h + 3.1, 0.72],
      ],
      { sides: 8, across: 4, tile: surface.plaster },
    );
    for (const a of [0.2, 2, -1.7])
      y.at(0, 0, 0, a, () =>
        casement(y, 0, h + 1.65, 0.7, 0.42, 0.72, {
          arch: 0.4,
          tint: c.glass,
          frame: brass,
          tile: surface.gold,
        }),
      );
    spire(y, {
      from: h + 2.95,
      to: h + 6.4,
      r: 1.2,
      color: c.roof,
      sides: 10,
      rows: 8,
      bell: 1.9,
      thick: 0.09,
    });
  });
  for (let k = 0; k < 4; k++) {
    const a = k * 1.57 + n;
    floater(
      y,
      (r + 1.1) * Math.cos(a),
      h + 2.6 + 0.8 * Math.sin(k * 2.4),
      (r + 1.1) * Math.sin(a),
      0.9 + 0.35 * (k % 2),
      [amethyst, orchid, azure][k % 3],
    );
  }
  y.at(0, 0, 0, 1.3 * (n % 2 ? 1 : -1), () => {
    crystal(y, 0, -0.1, r + 0.75, 1.35, amethyst, 0.16);
    crystal(y, 0.4, -0.1, r + 0.7, 0.8, orchid, -0.38);
    crystal(y, -0.4, -0.1, r + 0.85, 0.65, azure, 0.5);
  });
  ivy(y, 0.4, 0, r + 0.24, 1.5, 3, -1.2, [0x6b4aa8, 0x8f5fd0, 0x4a7a5a, 0xd57ae0]);
}
export function violetTower(y) {
  const c = y.look ?? palettes[4];
  y.drum(
    c.stone,
    0,
    0,
    [
      [-0.3, 2.5],
      [0.8, 2.0],
      [1, 1.7],
      [5, 1.32],
      [9.4, 1.24],
    ],
    { sides: 12, across: 6, tile: surface.wall },
  );
  for (let k = 0; k < 6; k++)
    y.at(0, 0, 0, (k * tau) / 6, () =>
      y.sweep(
        [
          [0, -0.2, 2.75, 0.3],
          [0, 1.9, 2.05, 0.24],
          [0, 3.8, 1.5, 0.16],
          [0, 5.4, 1.42, 0.08],
        ],
        c.stone,
        { tile: surface.rock, hint: [1, 0, 0] },
      ),
    );
  for (const [h, r] of [
    [1, 1.86],
    [5, 1.42],
    [9.2, 1.34],
  ])
    y.drum(
      brass,
      0,
      0,
      [
        [h, r - 0.06],
        [h + 0.08, r + 0.06],
        [h + 0.22, r + 0.06],
        [h + 0.26, r - 0.08],
      ],
      { sides: 12, tile: surface.gold },
    );
  for (const [a, h] of [
    [0.1, 2.4],
    [2.2, 3.6],
    [-1.8, 3.2],
    [0.6, 6.2],
    [2.9, 6.9],
    [-1.2, 7.2],
  ])
    y.at(0, 0, 0, a, () =>
      casement(y, 0, h, 1.7 - h * 0.05, 0.5, 0.95, {
        arch: 0.5,
        tint: c.glass,
        frame: brass,
        tile: surface.gold,
      }),
    );
  // Open claws of gold hold the great crystal where a roof should be.
  y.drum(
    c.stone,
    0,
    0,
    [
      [9.4, 1.3],
      [10.3, 2.15],
      [10.6, 2.15],
      [10.61, 0],
    ],
    { sides: 12, across: 6, tile: surface.wall },
  );
  for (let k = 0; k < 6; k++)
    y.at(0, 0, 0, (k * tau) / 6 + 0.3, () => {
      y.sweep(
        [
          [0, 10.4, 1.9, 0.2],
          [0, 11.9, 2.4, 0.17],
          [0, 13.6, 2, 0.12],
          [0, 14.9, 1.1, 0.05],
          [0, 15.3, 0.9, 0.01],
        ],
        brass,
        { sides: 6, tile: surface.gold, hint: [1, 0, 0] },
      );
      y.part('gem', orchid, 0, 11.9, 2.6, 0.24, 0.5, 0.24, 0, 0, 0, glow);
    });
  floater(y, 0, 12.9, 0, 3.7, amethyst);
  for (let k = 0; k < 5; k++)
    floater(
      y,
      2.9 * Math.cos(k * 1.26),
      13 + 0.7 * Math.sin(k * 2.2),
      2.9 * Math.sin(k * 1.26),
      0.75,
      k % 2 ? orchid : azure,
    );
  hoop(y, 12.7, 3.05, 0.05, brass, surface.gold, 0.22);
  y.light(0, 12.9, 0, 0xc070ff);
  y.at(0, 0, 0, 0.75, () => banner(y, 0, 8.9, 1.42, 1.15, 3.2, c.cloth));
  y.at(0, 0, 0, 0.1, () =>
    door(y, 0, 0, 2.12, 1.05, 1.5, { color: 0x5b3a94, frame: brass, frameTile: surface.gold }),
  );
}
// ——— Frostcrown: dwarf halls of cut granite shouldering the snow ———
function rail(y, w, h, z, tall = 0.36) {
  // A frieze of gold chevrons on dark stone.
  y.box(0x4a5a74, 0, h, z, w, tall, 0.16, { tile: surface.rock });
  const n = Math.round(w / 0.42);
  for (let k = 0; k < n; k++) {
    const x = ((k + 0.5) / n - 0.5) * w;
    for (const s of [-1, 1])
      y.strut(
        [x + s * 0.17, h + 0.06, z + 0.09],
        [x, h + tall - 0.06, z + 0.09],
        0.055,
        0.05,
        brass,
        surface.gold,
      );
  }
}
export function frostHouse(y, n, o = {}) {
  const c = y.look ?? palettes[5],
    inn = o.kind === 'inn',
    w = 5.8,
    d = 5,
    h = inn ? 3.3 : 2.8;
  y.box(c.stone, 0, -0.3, 0, w + 0.6, h + 0.3, d + 0.5, { tile: surface.wall, top: [w, d], cell: 1.9 });
  footings(y, w + 1, d + 1, 14);
  for (let k = 0; k < 14; k++) {
    const t = (k / 14) * tau;
    if (Math.sin(t) > 0 && Math.abs(Math.cos(t)) < 0.45) continue;
    y.part(
      'drift',
      0xffffff,
      Math.cos(t) * (w / 2 + 0.45),
      0.05,
      Math.sin(t) * (d / 2 + 0.5),
      1.3,
      0.5,
      0.9,
      0,
      k,
      0,
      snowy,
    );
  }
  const ridge = h + (inn ? 4.4 : 3.9);
  const roof = gable(y, {
    half: w / 2 + 0.95,
    len: d + 1.9,
    eave: h - 0.55,
    ridge,
    color: c.roof,
    trim: 0x5a4034,
    cols: 10,
    rows: 7,
    sway: 0.18,
    kick: 0.3,
    prow: 0.1,
    bare: true,
    snow: 0.42,
  });
  const face = d / 2 + 0.1;
  for (const s of [-1, 1]) pediment(y, roof, s * (d / 2 + 0.02), s, h - 0.05, c.stone, surface.wall, 0.75);
  for (const s of [-1, 1])
    icicles(
      y,
      (t) => {
        const p = roof.slope(s)(t, 0.01);
        return [p[0], p[1] - 0.05, p[2]];
      },
      13,
    );
  // Beast-headed prows guard the gables.
  for (const e of [-1, 1])
    y.at(0, ridge - 0.12, e * ((d + 1.9) / 2) * 1.08, e < 0 ? Math.PI : 0, () => {
      y.sweep(
        [
          [0, -0.3, -0.7, 0.24],
          [0, 0.1, 0.1, 0.24],
          [0, 0.55, 0.5, 0.22],
          [0, 0.85, 0.95, 0.17],
          [0, 0.72, 1.35, 0.1],
        ],
        0x795336,
        { tile: surface.wood, hint: [1, 0, 0] },
      );
      for (const s of [-1, 1]) {
        y.sweep(
          [
            [s * 0.16, 0.95, 0.62, 0.1],
            [s * 0.42, 1.1, 0.36, 0.085],
            [s * 0.55, 0.82, 0.12, 0.06],
            [s * 0.6, 0.62, 0.42, 0.012],
          ],
          brass,
          { sides: 6, tile: surface.gold },
        );
        y.part('gem', 0xffb04e, s * 0.17, 0.85, 0.92, 0.1, 0.12, 0.12, 0, 0, 0, glow);
      }
    });
  // Four squat columns carry a carved lintel over the hearth door.
  for (const x of [-2.55, -1.25, 1.25, 2.55]) {
    y.box(c.stone, x, -0.2, face + 0.28, 0.95, 0.55, 0.95, { tile: surface.rock });
    y.drum(
      c.stone,
      x,
      face + 0.28,
      [
        [0.35, 0.36],
        [h - 0.6, 0.31],
      ],
      { sides: 8, across: 4, tile: surface.wall },
    );
    for (const k of [0.42, h - 0.78])
      y.drum(
        brass,
        x,
        face + 0.28,
        [
          [k, 0.38],
          [k + 0.17, 0.38],
        ],
        { sides: 8, tile: surface.gold },
      );
    y.box(c.stone, x, h - 0.62, face + 0.28, 0.7, 0.4, 0.7, { tile: surface.rock, top: [1, 0.95] });
  }
  y.box(c.stone, 0, h - 0.22, face + 0.28, 6.2, 0.5, 0.95, { tile: surface.rock, cell: 1.6 });
  rail(y, 5.9, h - 0.16, face + 0.72);
  y.sheet(
    (u, v) => [(u - 0.5) * 6.3, h + 0.3 + 0.2 * Math.sin(v * Math.PI), face + 0.85 - v * 0.75],
    0xffffff,
    snowy,
    { sub: [12, 3], tone: (u, v) => 0.85 + 0.2 * v },
  );
  icicles(y, (t) => [(t - 0.5) * 6, h - 0.2, face + 0.7], 9, 0.45);
  door(y, 0, 0.1, face + 0.02, 1.6, 1.55, {
    color: 0x9a6232,
    frame: 0x4a5a74,
    frameTile: surface.rock,
    trim: brass,
  });
  y.box(0xb7c3d2, 0, -0.1, face + 0.9, 2.1, 0.24, 1.1, { tile: surface.rock });
  for (const s of [-1, 1]) {
    casement(y, s * 1.9, 0.95, face - 0.03, 0.66, 0.95, {
      arch: 0.12,
      tint: c.glass,
      frame: 0x4a5a74,
      tile: surface.rock,
    });
    y.at(0, 0, 0, (s * Math.PI) / 2, () => {
      rail(y, d - 0.3, h * 0.66, w / 2 + 0.12);
      for (const q of [-1.2, 1.2])
        casement(y, q, 0.75, w / 2 + 0.16, 0.6, 0.8, {
          arch: 0.1,
          tint: c.glass,
          frame: 0x4a5a74,
          tile: surface.rock,
        });
    });
  }
  casement(y, 0, h + 0.75, face, 0.9, 0.7, { arch: 0.4, tint: c.glass, frame: 0x4a5a74, tile: surface.rock });
  for (const s of [-1, 1])
    y.sweep(
      [
        [s * 1.8, h + 0.4, face, 0.09],
        [s * 0.95, h + 1.7, face, 0.09],
        [0, h + 2.6, face, 0.09],
      ],
      brass,
      { tile: surface.gold },
    );
  chimney(y, (n % 2 ? -1 : 1) * 1.7, -1, h + 0.6, ridge + 0.6, c.stone, 0, 1);
  if (o.kind && o.kind !== 'home') sign(y, (n % 2 ? 1 : -1) * 2.6, h - 0.55, face + 0.62, o.kind, 0x1f4f86);
  brazier(y, (n % 2 ? -1 : 1) * 1.7, 0, face + 1.35, 0.8);
  barrel(y, (n % 2 ? 1 : -1) * 2.1, 0, face + 1.15, 0.95);
}
export function frostTower(y) {
  const c = y.look ?? palettes[5];
  y.box(c.stone, 0, -0.3, 0, 4, 8.3, 4, { tile: surface.wall, top: [2.9, 2.9], cell: 1.9 });
  for (const a of [-1, 1])
    for (const b of [-1, 1])
      y.sweep(
        [
          [a * 1.95, -0.2, b * 1.95, 0.36],
          [a * 1.42, 8.1, b * 1.42, 0.27],
        ],
        c.stone,
        { tile: surface.rock },
      );
  for (let k = 0; k < 4; k++)
    y.at(0, 0, 0, (k * Math.PI) / 2, () => {
      rail(y, 3.5, 1.3, 1.9);
      rail(y, 2.9, 5.5, 1.62);
      if (k)
        casement(y, 0, 3, 1.76, 0.62, 1.15, {
          arch: 0.15,
          tint: c.glass,
          frame: 0x4a5a74,
          tile: surface.rock,
        });
      casement(y, 0, 6.3, 1.56, 0.62, 0.95, {
        arch: 0.15,
        tint: c.glass,
        frame: 0x4a5a74,
        tile: surface.rock,
      });
      icicles(y, (t) => [(t - 0.5) * 3.8, 7.98, 1.95], 6, 0.7);
      if (k === 0) banner(y, 0, 5.35, 1.78, 1.2, 2.3, c.cloth);
    });
  y.box(c.stone, 0, 8, 0, 4, 0.45, 4, { tile: surface.rock });
  y.box(0xffffff, 0, 8.4, 0, 3.95, 0.18, 3.95, { tile: snowy, top: [3.6, 3.6] });
  y.at(0, 0, 0, Math.PI / 4, () =>
    spire(y, { from: 8.5, to: 13, r: 2.35, color: c.roof, sides: 12, rows: 7, snow: true }),
  );
  door(y, 0, 0, 1.98, 1.1, 1.35, { color: 0x9a6232, frame: 0x4a5a74, frameTile: surface.rock, trim: brass });
}
