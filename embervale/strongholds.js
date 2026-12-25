// The houses and towers of the fen, on stilts, and of the Ash March, behind iron plates.
import { surface } from './paint.js';
import { ink, plain, glow } from './masonry.js';
import { palettes, footings, spire, plates, tusk } from './joinery.js';
import { lantern, banner, casement, door, sign } from './fittings.js';
import { barrel, skull, brazier, sack } from './furniture.js';

const tau = Math.PI * 2;
const { iron } = ink;

// ——— Mistfen: reed huts on crooked stilts above the black water ———
const fen = [0x4e7f4a, 0x79a35a, 0x2f6a58];
function floats(y, x, h, z, count, reach) {
  for (let k = 0; k < count; k++) {
    const px = x + (k / Math.max(1, count - 1) - 0.5) * reach,
      l = 0.35 + 0.35 * Math.abs(Math.sin(k * 2.3));
    y.sweep(
      [
        [px, h, z, 0.014],
        [px, h - l, z, 0.014],
      ],
      0x3a3428,
      { tile: plain },
    );
    y.part(
      'ball',
      [0x36e0b0, 0x8ae05c, 0x3fc7e8][k % 3],
      px,
      h - l - 0.13,
      z,
      0.27,
      0.29,
      0.27,
      0,
      0,
      0,
      glow,
    );
    y.drum(
      0x3a3428,
      px,
      z,
      [
        [h - l - 0.02, 0.08],
        [h - l + 0.05, 0.03],
      ],
      { sides: 6, tile: plain },
    );
  }
}
export function fenHouse(y, n, o = {}) {
  const c = y.look ?? palettes[2],
    inn = o.kind === 'inn',
    deck = inn ? 1.5 : 1.2,
    r = inn ? 2.5 : 2.2;
  for (let k = 0; k < 9; k++) {
    const a = (k * tau) / 9 + 0.2,
      s = Math.sin(a),
      q = Math.cos(a);
    y.sweep(
      [
        [(r + 0.75) * s, -0.5, (r + 0.75) * q, 0.17],
        [(r + 0.35) * s + 0.08, deck * 0.5, (r + 0.35) * q, 0.14],
        [(r + 0.45) * s, deck, (r + 0.45) * q, 0.15],
        [(r + 0.55) * s, deck + 0.95, (r + 0.55) * q, 0.1],
      ],
      c.wood,
      { sides: 6, tile: surface.bark },
    );
    y.part('ball', c.wood, (r + 0.55) * s, deck + 1, (r + 0.55) * q, 0.27, 0.2, 0.27, 0, 0, 0, surface.bark);
    if (q < 0.72) {
      // Rope rails sag between the posts.
      const b = a + tau / 9;
      for (const h of [0.45, 0.85])
        y.sweep(
          [0, 0.5, 1].map((t) => [
            (r + 0.55) * (s + (Math.sin(b) - s) * t),
            deck + h - 0.1 * Math.sin(t * Math.PI),
            (r + 0.55) * (q + (Math.cos(b) - q) * t),
            0.028,
          ]),
          0xc0a878,
          { tile: plain, hint: [0, 1, 0] },
        );
    }
  }
  y.drum(
    0x8a7350,
    0,
    0,
    [
      [deck - 0.16, r + 0.3],
      [deck - 0.14, r + 0.72],
      [deck + 0.04, r + 0.72],
      [deck + 0.05, 0],
    ],
    { sides: 14, across: 8, tile: surface.wood },
  );
  for (let k = 0; k < 4; k++)
    y.box(0x8a7350, 0, deck * (k / 4) - 0.02, r + 0.75 + (3 - k) * 0.36, 1.35, 0.12, 0.42, {
      tile: surface.wood,
      cell: 1.4,
    });
  const top = deck + (inn ? 2.6 : 2.1);
  y.drum(
    c.plaster,
    0,
    0,
    [
      [deck, r - 0.1],
      [(deck + top) / 2, r + 0.1],
      [top, r - 0.08],
    ],
    { sides: 14, across: 7, tile: surface.thatch },
  );
  for (let k = 0; k < 7; k++) {
    const a = ((k + 0.5) * tau) / 7;
    y.sweep(
      [
        [r * Math.sin(a), deck, r * Math.cos(a), 0.11],
        [(r + 0.16) * Math.sin(a), (deck + top) / 2, (r + 0.16) * Math.cos(a), 0.1],
        [r * Math.sin(a), top, r * Math.cos(a), 0.11],
      ],
      c.wood,
      { sides: 6, tile: surface.bark },
    );
  }
  for (const h of [deck + 0.18, top - 0.2])
    y.drum(
      c.wood,
      0,
      0,
      [
        [h, r + 0.06],
        [h + 0.14, r + 0.06],
      ],
      { sides: 14, across: 7, tile: surface.wood },
    );
  const cap = top + (inn ? 4.4 : 3.7);
  // A shaggy bell of thatch, tied with withies and crowned by a knot.
  const fn = spire(y, {
    from: top - 0.75,
    to: cap,
    r: r + 1.35,
    color: c.roof,
    sides: 34,
    rows: 7,
    bell: 1.25,
    tile: surface.hair,
    thick: 0.26,
    ragged: 1.3,
    moss: 0x5f8a3a,
    mossy: 0.35,
  });
  for (const v of [0.42, 0.68]) {
    const ring = [];
    for (let k = 0; k <= 14; k++) {
      const p = fn(k / 14, v);
      ring.push([p[0] * 1.09, p[1] + 0.12, p[2] * 1.09, 0.055]);
    }
    y.sweep(ring, 0x5d4a35, { tile: surface.bark, hint: [0, 1, 0] });
  }
  y.at(0, 0, 0, 0, () => {
    door(y, 0, deck, r + 0.02, 1.15, 1.45, { color: 0x4d6f62, frame: 0x4f4034 });
    for (const a of [-0.95, 0.95])
      y.at(0, 0, 0, a, () =>
        casement(y, 0, deck + 0.75, r + 0.06, 0.8, 0.8, {
          arch: 0.3,
          tint: c.glass,
          frame: 0x4f4034,
          box: [0xfff0b8, 0xffffff, 0x9be8ff],
        }),
      );
    for (const a of [2.2, -2.2])
      y.at(0, 0, 0, a, () =>
        casement(y, 0, deck + 0.8, r + 0.04, 0.7, 0.7, { arch: 0.3, tint: c.glass, frame: 0x4f4034 }),
      );
  });
  for (const a of [-1.45, 1.45, 3.1]) y.at(0, 0, 0, a, () => floats(y, 0, top - 0.72, r + 1.1, 4, 1.7));
  // A drying net full of silver fish.
  y.at((n % 2 ? 1 : -1) * 1.9, 0, r + 1.05, (n % 2 ? 1 : -1) * 0.5, () => {
    for (const s of [-1, 1]) y.strut([s * 0.7, -0.2, 0], [s * 0.62, 1.9, 0], 0.1, 0.1, c.wood, surface.bark);
    y.strut([-0.85, 1.8, 0], [0.85, 1.8, 0], 0.08, 0.08, c.wood, surface.bark);
    for (let k = 0; k < 5; k++) {
      y.part('gem', 0xb9d7dc, -0.5 + k * 0.25, 1.42, 0.02, 0.15, 0.52, 0.08, 0, 0, 0, plain);
      y.part('gem', 0x8fb4bd, -0.5 + k * 0.25, 1.12, 0.02, 0.2, 0.16, 0.04, 0, 0, 0, plain);
    }
  });
  y.leaves(
    (u, v) => {
      const a = u * tau;
      return [(r + 0.95) * Math.sin(a), v * 0.8 - 0.1, (r + 0.95) * Math.cos(a)];
    },
    90,
    { size: 0.4, tints: fen, spread: 2 },
  );
  if (inn) lantern(y, 0.95, top - 0.35, r + 0.7, 0.75, c.glass, c.light);
  if (o.kind && o.kind !== 'home')
    y.at(0, 0, 0, 0.42, () => sign(y, 0.2, top - 0.15, r + 0.1, o.kind, 0x1d5f57));
  barrel(y, -1.7, 0, -r - 1.1, 0.95);
  sack(y, 1.25, deck + 0.04, r + 0.25, 0.7, 0x9c9468);
}
export function fenTower(y) {
  const c = y.look ?? palettes[2];
  // A lamp for lost punts, high on lashed poles.
  for (let k = 0; k < 6; k++) {
    const a = (k * tau) / 6,
      s = Math.sin(a),
      q = Math.cos(a),
      b = a + tau / 6;
    y.sweep(
      [
        [2.35 * s, -0.4, 2.35 * q, 0.24],
        [1.75 * s + 0.1, 3, 1.75 * q, 0.19],
        [1.5 * s, 7.2, 1.5 * q, 0.16],
      ],
      c.wood,
      { sides: 7, tile: surface.bark },
    );
    for (const [h0, r0, h1, r1] of [
      [0.6, 2.2, 3.2, 1.76],
      [3.4, 1.74, 6.6, 1.54],
    ])
      y.strut([r0 * s, h0, r0 * q], [r1 * Math.sin(b), h1, r1 * Math.cos(b)], 0.12, 0.12, 0x8a7350);
    y.at(0, 0, 0, a + tau / 12, () => {
      y.sheet((u, v) => [(u - 0.5) * 1.35, 7.5 + v * 1.7, 1.32], 0x5ffbd0, glow, {
        sub: [3, 3],
        tone: (u, v) => 0.3 + 0.55 * Math.sin(v * 3.1) * Math.sin(0.2 + u * 2.7),
      });
      y.strut([0, 7.45, 1.36], [0, 9.25, 1.36], 0.07, 0.07, 0x4f4034);
    });
    y.strut([1.5 * s, 7.2, 1.5 * q], [1.55 * s, 9.4, 1.55 * q], 0.18, 0.18, 0x4f4034);
  }
  y.drum(
    0x8a7350,
    0,
    0,
    [
      [7.1, 1.4],
      [7.15, 2.15],
      [7.35, 2.15],
      [7.36, 0],
    ],
    { sides: 12, across: 6, tile: surface.wood },
  );
  y.drum(
    c.plaster,
    0,
    0,
    [
      [4.2, 1.35],
      [7.1, 1.35],
    ],
    { sides: 12, across: 6, tile: surface.thatch },
  );
  spire(y, {
    from: 8.9,
    to: 12.8,
    r: 2.75,
    color: c.roof,
    sides: 28,
    rows: 6,
    tile: surface.hair,
    thick: 0.24,
    ragged: 1.3,
    bell: 1.2,
    moss: 0x5f8a3a,
    mossy: 0.3,
  });
  for (let k = 0; k < 3; k++) y.at(0, 0, 0, k * 2.09, () => floats(y, 0, 8.95, 2.35, 4, 1.8));
  y.light(0, 8.3, 0, c.light);
  y.at(0, 0, 0, 0.3, () => banner(y, 0, 6.9, 1.75, 1.1, 2.6, c.cloth));
}
export function ashHouse(y, n, o = {}) {
  const c = y.look ?? palettes[3],
    inn = o.kind === 'inn',
    w = 5.7,
    d = 5,
    h = inn ? 3.9 : 3.3;
  y.box(c.stone, 0, -0.3, 0, w + 0.7, h + 0.3, d + 0.7, {
    tile: surface.wall,
    top: [w - 0.5, d - 0.5],
    cell: 1.6,
  });
  footings(y, w + 1, d + 1, 14);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      y.at(a * (w / 2 - 0.05), 0, b * (d / 2 - 0.05), 0, () =>
        y.box(c.stone, 0, -0.2, 0, 1.35, h + 0.75, 1.35, {
          tile: surface.wall,
          top: [0.95, 0.95],
          cell: 1.2,
        }),
      );
      tusk(y, a * (w / 2 - 0.1), h + 0.35, b * (d / 2 - 0.1), a * 0.6, b * 0.6, 1.9);
      y.box(iron, a * (w / 2 - 0.05), h * 0.62, b * (d / 2 - 0.05), 1.18, 0.24, 1.18, {
        tile: plain,
        tone: () => 1.35,
      });
    }
  for (const [yaw, span, z] of [
    [Math.PI / 2, d - 0.6, w / 2 + 0.1],
    [-Math.PI / 2, d - 0.6, w / 2 + 0.1],
    [Math.PI, w - 0.6, d / 2 + 0.1],
  ])
    plates(y, span, h, z, yaw, [0.62]);
  y.box(iron, 0, h, 0, w - 0.2, 0.22, d - 0.2, { tile: plain, tone: () => 1.2 });
  for (let k = 0; k < 4; k++)
    y.box(c.stone, -1.35 + k * 0.9, h + 0.2, d / 2 - 0.35, 0.55, 0.6, 0.45, { tile: surface.rock });
  // The upper keep wears a hammered iron hat.
  const u0 = h + 0.2,
    u1 = u0 + (inn ? 2.2 : 1.7);
  y.box(c.stone, 0, u0, -0.35, 3.7, u1 - u0, 3.1, { tile: surface.wall, top: [3.4, 2.8], cell: 1.4 });
  for (const s of [-1, 1])
    casement(y, s * 0.9, u0 + 0.5, 1.16, 0.42, 0.85, { arch: 0.2, tint: c.glass, frame: iron, tile: plain });
  const hat = (u, v) => {
    const a = (Math.floor(u * 4) + ((u * 4) % 1)) * (Math.PI / 2) + Math.PI / 4,
      q = 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
    const r = 2.55 * (1 - v) ** 1.25 + 0.12;
    return [r * q * Math.sin(a), u1 - 0.25 + 2.7 * v, -0.35 + r * q * Math.cos(a) * 0.86];
  };
  y.shingles(hat, 0x5d3036, {
    cols: 20,
    rows: 6,
    wrap: true,
    taper: 0.7,
    thick: 0.12,
    tile: surface.roof,
    mossy: 0.3,
    moss: 0x2c2430,
  });
  y.sheet(
    (u, v) => {
      const p = hat(u, v);
      return [p[0] * 0.96, p[1] - 0.05, p[2] * 0.96];
    },
    iron,
    plain,
    { across: 1, sub: [16, 3], both: true, tone: () => 0.5 },
  );
  for (let k = 0; k < 4; k++) {
    const p = hat(k / 4, 0);
    tusk(y, p[0] * 0.95, p[1], p[2] * 0.95, p[0] * 0.22, p[2] * 0.22, 1.1);
  }
  y.sweep(
    [
      [0, u1 + 2.3, -0.35, 0.14],
      [0, u1 + 3.6, -0.35, 0.02],
    ],
    iron,
    { sides: 6, tile: plain },
  );
  // The mouth of the fort: iron teeth, a furnace glow and a trophy skull.
  const face = d / 2 + 0.24;
  door(y, 0, 0, face, 1.6, 1.9, { color: 0x4d2c26, frame: iron, frameTile: plain, trim: 0x8d7f86 });
  for (const s of [-1, 1]) {
    tusk(y, s * 1.2, 0, face + 0.35, s * 0.15, 0.1, 3.1, 0x4a3f4c);
    banner(y, s * 1.95, h - 0.2, face + 0.02, 0.98, 2.5, c.cloth);
  }
  skull(y, 0, 2.72, face + 0.12, 1.35, 0, true);
  y.smoke(0.9, u1 + 2, -1);
  if (o.kind && o.kind !== 'home')
    sign(y, (n % 2 ? 1 : -1) * (w / 2 + 0.1), 2.95, d / 2 + 0.3, o.kind, 0x7c1c18);
  brazier(y, (n % 2 ? -1 : 1) * 1.75, 0, d / 2 + 1.05, 0.85);
  for (const s of [-1, 1])
    y.at(0, 0, 0, (s * Math.PI) / 2, () =>
      casement(y, 0, 1.5, w / 2 + 0.02, 0.5, 0.95, { arch: 0.24, tint: c.glass, frame: iron, tile: plain }),
    );
}
export function ashTower(y) {
  const c = y.look ?? palettes[3];
  y.box(c.stone, 0, -0.3, 0, 3.9, 7.3, 3.9, { tile: surface.wall, top: [2.7, 2.7], cell: 1.6 });
  for (const h of [0.9, 3.4, 5.9])
    y.box(iron, 0, h, 0, 3.9 - h * 0.165, 0.3, 3.9 - h * 0.165, { tile: plain, tone: () => 1.35 });
  y.box(iron, 0, 7, 0, 2.9, 0.4, 2.9, { tile: plain, top: [3.8, 3.8], tone: () => 1.2 });
  y.box(c.stone, 0, 7.4, 0, 3.7, 0.35, 3.7, { tile: surface.rock });
  for (let k = 0; k < 4; k++)
    y.at(0, 0, 0, (k * Math.PI) / 2, () => {
      for (const s of [-1.35, -0.45, 0.45, 1.35])
        y.box(c.stone, s, 7.7, 1.62, 0.55, 0.75, 0.42, { tile: surface.rock });
      if (k % 2)
        casement(y, 0, 4.2, 1.52, 0.42, 1.05, { arch: 0.2, tint: c.glass, frame: iron, tile: plain });
      else banner(y, 0, 6.7, 1.58, 1.35, 2.2, c.cloth);
      y.at(1.7, 0, 1.7, 0, () => tusk(y, 0, 7.4, 0, 0.65, 0.65, 2.7));
      y.at(1.5, 0, 1.5, 0, () => tusk(y, 0.1, 4.2, 0.1, 0.75, 0.75, 1.5));
    });
  brazier(y, 0, 7.7, 0, 2);
  door(y, 0, 0, 1.95, 1.1, 1.5, { color: 0x4d2c26, frame: iron, frameTile: plain, trim: 0x8d7f86 });
}
