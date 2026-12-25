// Six inns that stand open. Outside they follow the building tradition of their town; taproom.js furnishes
// them. The room is a real place: walls with a doorway, seen from both sides, and a ceiling under the roof.
import { surface } from './paint.js';
import { ink, plain, glow, snowy } from './masonry.js';
import {
  palettes, gable, pediment, chimney, quoins, framing, footings, icicles, tusk, hoop, logwall, plates,
} from './joinery.js';
import { lantern, bracket, casement, banner, ivy, emblems } from './fittings.js';
import { barrel } from './furniture.js';
import { doorway } from './plots.js';
import { floorLevel } from './layout.js';
import { headroom, lintel, glimpse } from './taproom.js';
import { sheaf, pumpkin } from './centrepieces.js';
import { crystal, floater } from './shards.js';

const tau = Math.PI * 2;
const { sin, cos, abs, max, PI } = Math;
const { oak, pale, iron, brass } = ink;
const thick = 0.45; // of the outer walls
const gap = doorway;
const worn = [0x9a7a58, 0x8a6b4c, 0xa88862]; // steps that everybody has trodden

// Four walls with an opening in the front one. `out` pushes the faces beyond the room.
function shell(y, inn, from, to, out, color, tile, o = {}) {
  const w = inn.w / 2 + out,
    d = inn.d / 2 + out,
    { cell = 1.7, tone } = o;
  const face = (yaw, off, a, b, low, high) =>
    high > low &&
    y.at(0, 0, 0, yaw, () =>
      y.sheet((u, v) => [a + (b - a) * u, low + (high - low) * v, off], color, tile, {
        across: max(1, Math.round((b - a) / cell)),
        rise: max(1, Math.round((high - low) / (cell * 0.75))),
        tone,
      }),
    );
  face(PI, d, -w, w, from, to);
  face(PI / 2, w, -d, d, from, to);
  face(-PI / 2, w, -d, d, from, to);
  face(0, d, -w, -gap, from, to);
  face(0, d, gap, w, from, to);
  face(0, d, -gap, gap, max(from, lintel), to);
}
// The frame of the doorway: cheeks as deep as the wall, posts, a lintel, and two leaves that stand open.
function entrance(y, inn, id, { post = oak, leaf = 0x6d3b22, tile = surface.wood } = {}) {
  const d = inn.d / 2;
  for (const s of [-1, 1]) {
    y.sheet(
      (u, v) => [
        s * (gap - 0.01), floorLevel - 0.3 + v * (lintel - floorLevel + 0.3),
        d + (s > 0 ? u : 1 - u) * (thick + 0.16) - 0.02,
      ],
      post, tile, { rise: 2, flip: true }
    );
    y.box(post, s * (gap + 0.06), -0.2, d + thick + 0.06, 0.34, lintel + 0.2, 0.3, { tile, cell: 1.2 });
    // Each leaf is folded flat against the wall outside.
    y.at(s * (gap + 0.22), floorLevel, d + thick + 0.2, s > 0 ? -0.16 : 0.16, () => {
      const n = 4;
      for (let k = 0; k < n; k++)
        y.box(
          leaf, s * (0.2 + k * 0.38), 0, 0, 0.36, lintel - floorLevel - 0.1 + 0.03 * (k % 2), 0.1,
          { tile, cell: 1.5, tone: () => 0.86 + 0.1 * (k % 3) }
        );
      for (const h of [0.45, 1.95]) {
        y.box(iron, s * 0.75, h, 0.06, 1.45, 0.13, 0.05, { tile: plain });
        for (let k = 0; k < 4; k++) y.part(
          'gem', brass, s * (0.2 + k * 0.38), h + 0.065, 0.1, 0.07, 0.07, 0.05, 0, 0, 0, plain
        );
      }
    });
  }
  y.sheet(
    (u, v) => [(u - 0.5) * gap * 2, lintel - 0.005, d + v * (thick + 0.16) - 0.02], post, tile, { across: 2 }
  );
  y.box(post, 0, lintel - 0.02, d + thick + 0.06, gap * 2 + 0.7, 0.38, 0.36, { tile, cell: 1.4 });
  // The threshold and two broad steps, along the slope that deck() has here.
  const c = (y.look ?? palettes[id]).stone,
    edge = d + thick + 0.2;
  if (id === 3 || id === 4) {
    y.box(
      c, 0, -0.3, d + thick / 2 + 0.05, gap * 2 + 0.1, 0.3 + floorLevel - 0.004, thick + 0.3,
      { tile: surface.rock, cell: 1.2 }
    );
    y.box(c, 0, -0.3, edge + 0.3, 3.8, 0.47, 0.8, { tile: surface.rock, cell: 1.2 });
  } else {
    for (let k = 0; k < 3; k++) y.board(
      0, floorLevel - 0.004, d + 0.13 + k * 0.27, gap * 2 + 0.06, 0.25, 0.4, worn
    );
    for (let k = 0; k < 3; k++) y.board(0, 0.17, edge + 0.08 + k * 0.27, 3.8, 0.25, 0.3, worn);
  }
  for (const s of [-1, 1]) y.box(
    c, s * 2.05, -0.3, d + 0.95, 0.34, 0.72, 1.2, { tile: surface.rock, cell: 1, top: [0.28, 1.1] }
  );
}
// The sign swings on its hooks in the wind.
function swinging(y, x, h, z, field, kind = 'inn') {
  bracket(y, x, h, z, 1.3);
  y.moving(
    x,
    h + 0.02,
    z + 0.66,
    PI / 2,
    (b) => {
      for (const s of [-1, 1]) b.strut([s * 0.3, -0.02, 0], [s * 0.3, -0.24, 0], 0.022, 0.022, iron, plain);
      b.box(pale, 0, -1.2, 0, 1.06, 0.96, 0.07, { tile: surface.wood, cell: 2 });
      for (const turn of [0, PI])
        b.at(0, 0, 0, turn, () => {
          b.sheet((u, v) => [(u - 0.5) * 0.9, -1.13 + v * 0.82, 0.045], field, surface.fabric);
          b.at(0, -0.72, 0.09, 0, emblems[kind], 1.25);
        });
      const rim = [
        [-0.53, -0.24], [0.53, -0.24], [0.53, -1.2], [-0.53, -1.2], [-0.53, -0.24],
      ].map(([a, c]) => [a, c, 0, 0.045]);
      b.sweep(rim, oak, { tile: surface.wood });
    },
    (o, t) => (o.rotation.x = 0.1 * sin(t * 1.5 + x) + 0.06 * sin(t * 2.7)),
  );
}
const lamps = (y, z, c, h = 2.75, x = 2.55) => {
  for (const s of [-1, 1]) {
    bracket(y, s * x, h, z, 0.5);
    lantern(y, s * x, h, z + 0.44, 0.95, c.glass, c.light);
  }
};
const sides = (inn, out) => [
  [PI / 2, inn.d + 2 * out, inn.w / 2 + out], [-PI / 2, inn.d + 2 * out, inn.w / 2 + out],
  [PI, inn.w + 2 * out, inn.d / 2 + out],
];

// The Golden Bell: buttressed stone, a jettied gable of plaster and timber, and a tall slate roof.
function hearth(y, inn) {
  const c = y.look ?? palettes[0],
    W = inn.w + 2 * thick,
    D = inn.d + 2 * thick,
    front = D / 2;
  shell(y, inn, -0.4, 1.35, thick + 0.12, c.stone, surface.wall);
  shell(y, inn, 1.3, headroom + 0.1, thick, c.plaster, surface.plaster, { cell: 2 });
  quoins(y, W + 0.2, D + 0.2, 1.4, c.stone);
  for (const [yaw, long, off] of sides(inn, thick)) framing(y, long, 1.35, headroom - 1.25, off, yaw, oak, 1);
  for (const s of [-1, 1]) y.at(
    s * (gap + (W / 2 - gap) / 2), 0, 0, 0,
    () => framing(y, W / 2 - gap - 0.4, 1.35, headroom - 1.25, front, 0, oak, s > 0 ? 1 : 0)
  );
  footings(y, W + 0.5, D + 0.5, 26);
  const roof = gable(
    y,
    {
      half: W / 2 + 0.95, len: D + 1.9, eave: headroom - 0.18, ridge: 10, color: c.roof, cols: 20, rows: 13,
      sway: 0.5, kick: 0.6,
    }
  );
  for (const s of [-1, 1]) {
    pediment(y, roof, s * (D / 2 + 0.04), s, headroom + 0.2, c.plaster, surface.plaster, 1);
    y.strut(
      [-W * 0.44, headroom + 0.28, s * (D / 2 + 0.1)], [W * 0.44, headroom + 0.28, s * (D / 2 + 0.1)], 0.3,
      0.3, oak
    );
    y.at(0, 0, 0, s > 0 ? 0 : PI, () => {
      const f = D / 2 + 0.1;
      for (const e of [-1, 1]) {
        y.sweep(
          [[e * W * 0.36, headroom + 0.4, f, 0.1], [e * W * 0.27, 5.9, f, 0.1], [e * 0.9, 7.7, f, 0.1]], oak,
          { tile: surface.wood }
        );
        y.strut([e * 1.5, headroom + 0.3, f], [e * 1.5, 7, f], 0.2, 0.18, oak);
      }
      y.strut([-2.7, 6.5, f], [2.7, 6.5, f], 0.22, 0.2, oak);
      casement(y, 0, 4.75, f, 1.5, 1.2, { arch: 0.4, box: s > 0 && [0xe83f4f, 0xffc93f, 0xffffff] });
      casement(y, 0, 7.05, f, 0.7, 0.7, { arch: 0.3 });
    });
  }
  // A little gable shelters the door.
  y.at(0, 0, front + 0.75, 0, () => {
    const porch = gable(
      y, { half: 2.75, len: 2, eave: 3.05, ridge: 5.1, color: c.roof, cols: 6, rows: 5, sway: 0.1, kick: 0.2 }
    );
    pediment(y, porch, 0.62, 1, 3.35, c.plaster, surface.plaster, 0.5);
    for (const s of [-1, 1]) {
      y.sweep(
        [[s * 2.28, 0, 0.55, 0.15], [s * 2.24, 1.6, 0.55, 0.12], [s * 2.28, 3.3, 0.55, 0.14]], oak,
        { tile: surface.wood }
      );
      y.box(0xb7aca4, s * 2.28, -0.2, 0.55, 0.52, 0.62, 0.52, { tile: surface.rock, top: [0.42, 0.42] });
      y.sweep(
        [[s * 2.24, 2.4, 0.55, 0.08], [s * 1.7, 3, 0.55, 0.08], [s * 0.7, 3.3, 0.55, 0.08]], oak,
        { tile: surface.wood }
      );
      lantern(y, s * 1.35, 3.12, 0.55, 0.85, c.glass, c.light);
    }
    y.strut([-2.4, 3.34, 0.55], [2.4, 3.34, 0.55], 0.24, 0.24, oak);
    y.drum(
      brass, 0, 0.78, [[3.52, 0.3], [3.57, 0.33], [3.85, 0.21], [4.02, 0.12], [4.06, 0]],
      { sides: 12, across: 3, tile: surface.gold }
    );
  });
  for (const s of [-1, 1]) casement(
    y, s * 4, 1.7, front + 0.06, 1.25, 1.15, { arch: 0.24, box: [0xe83f4f, 0xffc93f, 0xffffff] }
  );
  for (const z of [-1.6, 1.8]) for (const s of [-1, 1]) y.at(
    0, 0, 0, (s * PI) / 2, () => casement(y, -s * z, 1.7, W / 2 + 0.05, 1.1, 1.1, { arch: 0.24 })
  );
  chimney(y, 0.9, -D / 2 - 0.05, -0.2, 9.6, c.stone, 0);
  ivy(y, W / 2 - 1, 0, front + 0.16, 1.6, 3.8);
  y.at(0, 0, 0, PI, () => ivy(y, -3.6, 0, D / 2 + 0.16, 2.4, 4.4));
  swinging(y, -3, 4.35, front + 0.1, c.cloth);
  barrel(y, 4.9, 0, front + 0.7, 1);
  barrel(y, 5.5, 0, front + 0.35, 0.8);
}
// The Last Sheaf: whole logs, a long red roof that comes down over a porch, and the harvest on the steps.
function amber(y, inn) {
  const c = y.look ?? palettes[1],
    W = inn.w + 2 * thick,
    D = inn.d + 2 * thick,
    front = D / 2,
    log = 0xa87042;
  shell(y, inn, -0.4, 0.6, thick + 0.18, c.stone, surface.wall);
  shell(y, inn, 0.5, headroom + 0.1, thick - 0.12, 0x5a3a26, plain);
  for (
    const [yaw, long, off] of sides(inn, thick - 0.05)
  ) logwall(y, long - 0.5, headroom - 0.4, 0.6, off, yaw, log);
  for (const s of [-1, 1]) y.at(
    s * (gap + (W / 2 - gap) / 2 + 0.12), 0, 0, 0,
    () => logwall(y, W / 2 - gap - 1, headroom - 0.4, 0.6, front - 0.05, 0, log)
  );
  for (let k = 0; k < 3; k++) y.sweep(
    [[-2.2, 3.45 + k * 0.36, front - 0.05, 0.19], [2.2, 3.46 + k * 0.36, front - 0.05, 0.19]], log,
    { sides: 7, tile: surface.bark }
  );
  footings(y, W + 0.7, D + 0.7, 26);
  const roof = gable(
    y,
    {
      half: W / 2 + 1.2, len: D + 1.6, eave: headroom - 0.25, ridge: 8.7, color: c.roof, cols: 20, rows: 12,
      sway: 0.35, kick: 0.35, moss: 0x8a6a25, mossy: 0.3,
    }
  );
  for (const s of [-1, 1]) {
    pediment(y, roof, s * (D / 2 - 0.05), s, headroom + 0.1, 0xb3804a, surface.wood, 1.2);
    y.at(0, 0, 0, s > 0 ? 0 : PI, () => {
      casement(y, 0, 4.9, D / 2, 1.2, 1, { arch: 0.3, box: s > 0 && [0xf0962a, 0xb23a1a, 0xf4bb3c] });
      // Rays of split logs fill the gable like a rising sun.
      for (let k = 0; k < 9; k++) {
        const a = ((k + 0.5) / 9 - 0.5) * 2.5;
        if (abs(a) < 0.2) continue;
        let reach = 1.2;
        while (
          4.65 + reach * cos(a) < roof.at(1 - (reach * abs(sin(a))) / roof.at(0)[0])[1] - 0.25
        ) reach += 0.1;
        y.strut(
          [1.1 * sin(a), 4.55 + 1.1 * cos(a), D / 2 + 0.03],
          [reach * sin(a), 4.55 + reach * cos(a), D / 2 + 0.03], 0.14, 0.12, 0x6b4327
        );
      }
    });
  }
  // The porch: a lean-to on four trunks, deep enough for a bench and a pipe.
  const eave = (u, v) => [
    (u - 0.5) * (W + 0.6), 2.95 + 0.95 * v - 0.12 * (1 - (2 * u - 1) ** 2), front + 2.1 - 2 * v,
  ];
  y.shingles(eave, c.roof, { cols: 19, rows: 4, moss: 0x8a6a25, mossy: 0.3 });
  y.sweep(
    [
      [-W / 2 - 0.2, 2.86, front + 1.85, 0.15], [0, 2.78, front + 1.85, 0.16],
      [W / 2 + 0.2, 2.86, front + 1.85, 0.15],
    ],
    0x8a5a34, { sides: 7, tile: surface.bark, hint: [0, 1, 0] }
  );
  for (const x of [-W / 2, -2.25, 2.25, W / 2]) {
    y.sweep(
      [[x, -0.2, front + 1.85, 0.2], [x, 1.5, front + 1.85, 0.16], [x, 2.8, front + 1.85, 0.17]], 0x8a5a34,
      { sides: 8, tile: surface.bark }
    );
    for (const s of [-1, 1]) y.strut(
      [x, 2.1, front + 1.85], [x + s * 0.6, 2.72, front + 1.85], 0.1, 0.1, 0x6b4327
    );
  }
  for (const s of [-1, 1]) {
    lantern(y, s * 1.5, 2.6, front + 1.85, 0.95, c.glass, c.light);
    sheaf(y, s * 2.75, 0, front + 1.5, 1.2);
    pumpkin(y, s * 3.35, 0, front + 1.7, 0.6);
    pumpkin(y, s * 3.75, 0, front + 1.35, 0.4, 0xe8a13a);
    casement(y, s * 4.1, 1.35, front + 0.2, 1.2, 1, { arch: 0.2, box: [0xf0962a, 0xb23a1a, 0xf4bb3c] });
    for (const z of [-1.7, 1.8]) y.at(
      0, 0, 0, (s * PI) / 2, () => casement(y, -s * z, 1.4, W / 2 + 0.2, 1.1, 1, { arch: 0.2 })
    );
  }
  chimney(y, 0.9, -D / 2 - 0.1, -0.2, 8.9, c.stone, 0);
  swinging(y, -W / 2 + 0.5, 3.0, front + 1.95, 0xa8391f);
}
// The Lantern Eel: a long round-ended house of woven reed under one enormous thatch, standing in the water.
function fen(y, inn) {
  const c = y.look ?? palettes[2],
    W = inn.w + 2 * thick,
    D = inn.d + 2 * thick,
    front = D / 2;
  // Piles hold the floor above the lagoon.
  for (let k = 0; k < 8; k++)
    for (const s of [-1, 1]) y.sweep(
      [
        [((k + 0.5) / 8 - 0.5) * W, -1.7, s * (D / 2 - 0.1), 0.2],
        [((k + 0.5) / 8 - 0.5) * W, 0.3, s * (D / 2 - 0.1), 0.18],
      ],
      c.wood, { sides: 6, tile: surface.bark }
    );
  for (let k = 1; k < 6; k++)
    for (const s of [-1, 1]) y.sweep(
      [[s * (W / 2 - 0.1), -1.7, (k / 6 - 0.5) * D, 0.2], [s * (W / 2 - 0.1), 0.3, (k / 6 - 0.5) * D, 0.18]],
      c.wood, { sides: 6, tile: surface.bark }
    );
  shell(y, inn, -0.25, 0.42, thick + 0.12, 0x7d5c40, surface.wood);
  shell(
    y, inn, 0.4, headroom + 0.2, thick, c.plaster, surface.thatch,
    { cell: 1.2, tone: (u, v) => 0.82 + 0.12 * sin(u * 60) }
  );
  for (const [yaw, long, off] of [...sides(inn, thick), [0, W, front]])
    y.at(0, 0, 0, yaw, () => {
      const n = Math.round(long / 1.55);
      for (let k = 0; k <= n; k++) {
        const x = (k / n - 0.5) * long;
        if (yaw === 0 && abs(x) < gap + 0.1) continue;
        y.sweep(
          [
            [x, -0.3, off + 0.04, 0.13], [x + 0.06 * sin(k * 3), 2, off + 0.08, 0.11],
            [x, headroom, off + 0.02, 0.12],
          ],
          c.wood, { sides: 6, tile: surface.bark }
        );
      }
      for (const h of [1.05, 2.9]) {
        if (yaw === 0) for (const s of [-1, 1]) y.sweep(
          [[s * (gap + 0.2), h, off + 0.1, 0.06], [(s * long) / 2, h, off + 0.1, 0.06]], 0xc0a878,
          { tile: surface.hair, hint: [0, 1, 0] }
        );
        else y.sweep(
          [[-long / 2, h, off + 0.1, 0.06], [long / 2, h, off + 0.1, 0.06]], 0xc0a878,
          { tile: surface.hair, hint: [0, 1, 0] }
        );
      }
    });
  // Thatch in one sweep from the shaggy eaves to a ridge like the back of a sleeping beast.
  const cover = (u, v) => {
    const a = u * tau,
      q = 5 - 2.6 * v,
      r = 1 / (abs(sin(a)) ** q + abs(cos(a)) ** q) ** (1 / q);
    const out = 0.7 * (1 - v) ** 1.3 + 0.3 * (1 - v),
      spine = 2.7 * max(-1, Math.min(1, 1.5 * sin(a)));
    const x = r * sin(a) * (W / 2 + 1.25),
      z = r * cos(a) * (D / 2 + 1.3);
    // The eaves lift over the door, and both ends of the ridge rear up a little.
    const brow = 0.55 * max(0, cos(a)) ** 8 * (1 - v) ** 2;
    return [x * out + spine * (1 - out), 2.95 + brow + 6.1 * v + 0.55 * v ** 3 * sin(a) ** 2, z * out];
  };
  y.shingles(
    cover, c.roof,
    {
      cols: 44, rows: 8, wrap: true, taper: 0.72, thick: 0.28, tile: surface.hair, moss: 0x5f8a3a,
      mossy: 0.35, ragged: 1.3,
    }
  );
  // Withies tie it down.
  for (const v of [0.4, 0.7]) {
    const rope = [];
    for (let k = 0; k <= 24; k++) {
      const [x, h, z] = cover(k / 24, v);
      rope.push([x * 1.05, h + 0.14, z * 1.07, 0.06]);
    }
    y.sweep(rope, 0x5d4a35, { tile: surface.bark, hint: [0, 1, 0] });
  }
  y.sweep(
    [
      [-3.9, 10, 0, 0.02], [-3.7, 9.75, 0, 0.12], [-2.9, 9.35, 0, 0.26], [-1.4, 9.1, 0, 0.29],
      [0, 9.05, 0, 0.29], [1.4, 9.1, 0, 0.29], [2.9, 9.35, 0, 0.26], [3.7, 9.75, 0, 0.12], [3.9, 10, 0, 0.02],
    ],
    0x7d6d38, { sides: 7, tile: surface.hair, hint: [0, 1, 0] }
  );
  // The eel itself, carved from one trunk, holds the lamp over the door.
  const eel = [];
  for (let k = 0; k <= 16; k++) eel.push(
    [
      -2.6 + k * 0.32, 4 + 0.26 * sin(k * 0.85), front + 1 + 0.12 * cos(k * 0.85),
      0.06 + 0.16 * sin((k / 16) * 2.4 + 0.3),
    ]
  );
  y.sweep(eel, 0x2f7f6a, { sides: 8, tile: surface.leather, hint: [0, 1, 0] });
  y.part('gem', 0xffe070, 2.62, 4.2, front + 1.18, 0.12, 0.12, 0.08, 0, 0, 0, glow);
  y.strut([0, 4.05, front + 0.2], [0, 4.05, front + 1], 0.1, 0.1, c.wood);
  lantern(y, 1.6, 3.95, front + 1.02, 1, c.glass, c.light);
  lantern(y, -1.6, 3.8, front + 1.02, 1, c.glass, c.light);
  for (const s of [-1, 1]) {
    casement(y, s * 4, 1.5, front + 0.08, 1, 1, { arch: 0.4, frame: c.wood, tint: c.glass });
    for (const z of [-1.7, 1.8]) y.at(
      0, 0, 0, (s * PI) / 2,
      () => casement(y, -s * z, 1.5, W / 2 + 0.08, 0.95, 1, { arch: 0.4, frame: c.wood, tint: c.glass })
    );
    // Nets and floats dry under the eaves.
    y.sheet(
      (u, v) => [
        s * 4 + (u - 0.5) * 2.2, 1.1 + v * 2 - 0.4 * sin(u * PI) * (1 - v), front + 0.42 + 0.1 * sin(u * 9),
      ],
      0x9fae8a, surface.fur,
      { sub: [6, 3], both: true, tone: (u, v) => 0.7 + 0.35 * sin(u * 19) * sin(v * 17) }
    );
    for (let k = 0; k < 4; k++) y.part(
      'ball', [0x3fc0b0, 0xe0a24a][k % 2], s * 4 - 0.9 + k * 0.6, 1.1 - 0.3 * sin(((k + 0.5) / 4) * PI),
      front + 0.46, 0.22, 0.22, 0.22, 0, 0, 0, plain
    );
  }
  y.smoke(0.9, 9.5, -1.6);
  y.drum(
    0x6f8580, 0.9, -1.6, [[6.4, 0.42], [9.3, 0.36], [9.32, 0.5], [9.5, 0.5], [9.51, 0.2]],
    { sides: 8, across: 4, tile: surface.wall }
  );
  swinging(y, -2.95, 3.5, front + 0.2, 0x1f7d6c);
}
// The Cold Anvil: black stone under riveted iron, two smoking stacks and a door like a set of jaws.
function ash(y, inn) {
  const c = y.look ?? palettes[3],
    W = inn.w + 2 * thick,
    D = inn.d + 2 * thick,
    front = D / 2,
    metal = 0x5a525c;
  shell(y, inn, -0.4, 1.2, thick + 0.2, c.stone, surface.wall, { cell: 1.5 });
  shell(y, inn, 1.1, headroom + 0.25, thick, c.stone, surface.wall, { cell: 1.5 });
  for (const [yaw, long, off] of sides(inn, thick)) plates(y, long * 0.98, headroom, off, yaw, [0.3, 0.86]);
  for (const s of [-1, 1]) y.at(
    s * (gap + (W / 2 - gap) / 2 + 0.1), 0, 0, 0,
    () => plates(y, W / 2 - gap - 0.5, headroom, front, 0, [0.3, 0.86])
  );
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      // Bastions at the corners carry tusks of iron.
      y.box(
        c.stone, a * W * 0.5, -0.4, b * D * 0.5, 1.3, headroom + 1.2, 1.3,
        { tile: surface.wall, cell: 1.3, top: [0.95, 0.95] }
      );
      y.box(0x8a7a80, a * W * 0.5, headroom + 0.75, b * D * 0.5, 1.3, 0.22, 1.3, { tile: surface.rock });
      tusk(y, a * W * 0.5, headroom + 0.95, b * D * 0.5, a * 0.5, b * 0.4, 1.7, 0x4a3f47);
    }
  footings(y, W + 0.8, D + 0.8, 24);
  const roof = gable(
    y,
    {
      half: W / 2 + 0.7, len: D + 0.9, eave: headroom + 0.1, ridge: 7.9, color: c.roof, trim: 0x46302c,
      cols: 18, rows: 9, sway: 0.1, kick: 0.15, bare: true,
    }
  );
  for (const s of [-1, 1]) {
    pediment(y, roof, s * (D / 2 + 0.03), s, headroom + 0.4, 0x6b5f69, surface.armor, 0.8);
    y.at(0, 0, 0, s > 0 ? 0 : PI, () => {
      casement(
        y, 0, 5.1, D / 2 + 0.05, 1.3, 1, { arch: 0.1, frame: metal, tint: 0xff7a26, tile: surface.armor }
      );
      for (const e of [-1, 1]) banner(y, e * 2.7, 6, D / 2 + 0.14, 1.1, 2.2, c.cloth);
    });
  }
  for (let k = 0; k < 5; k++) tusk(y, 0, 7.75, (k / 4 - 0.5) * D, 0, 0, 1.15, 0x4a3f47);
  // The jaws.
  y.at(0, 0, front + thick * 0.2, 0, () => {
    for (const s of [-1, 1]) {
      y.sweep(
        [
          [s * 2.5, 0, 0.45, 0.3], [s * 2.75, 1.8, 0.6, 0.27], [s * 2.1, 3.4, 0.75, 0.2],
          [s * 1.1, 4.2, 0.9, 0.09], [s * 0.5, 4.3, 1, 0.01],
        ],
        0x4a3f47, { sides: 7, tile: surface.armor }
      );
      brazier3(y, s * 3.6, front);
    }
    for (let k = 0; k < 6; k++) y.sweep(
      [
        [-1.4 + k * 0.56, lintel + 0.32, 0.45, 0.13], [-1.4 + k * 0.56, lintel - 0.02, 0.5, 0.09],
        [-1.4 + k * 0.56, lintel - 0.24, 0.5, 0.005],
      ],
      0xd9cdb4, { sides: 5, tile: plain }
    );
  });
  for (const s of [-1, 1]) {
    casement(
      y, s * 4.2, 1.55, front + 0.1, 0.95, 1.05,
      { arch: 0.1, frame: metal, tint: 0xff7a26, tile: surface.armor }
    );
    for (const z of [-1.7, 1.8]) y.at(
      0, 0, 0, (s * PI) / 2,
      () => casement(
        y, -s * z, 1.55, W / 2 + 0.1, 0.95, 1.05,
        { arch: 0.1, frame: metal, tint: 0xff7a26, tile: surface.armor }
      )
    );
  }
  for (const [x, z, tall] of [[0.9, -D / 2 - 0.2, 9.4], [3.6, -D / 2 + 1.8, 8]]) {
    y.drum(
      0x6b5f69, x, z,
      [[x > 2 ? 4.6 : -0.3, 0.72], [tall - 1, 0.5], [tall - 0.9, 0.66], [tall, 0.72], [tall + 0.02, 0.4]],
      { sides: 10, across: 5, tile: surface.armor }
    );
    y.part('gem', 0xff7a1e, x, tall, z, 0.7, 0.2, 0.7, 0, 0, 0, glow);
    y.smoke(x, tall + 0.4, z);
  }
  swinging(y, -3, 4.3, front + 0.12, 0x5a1614);
}
const brazier3 = (y, x) => {
  y.drum(
    0x4a3f47, x, 0.9,
    [[-0.1, 0.42], [0.1, 0.36], [0.2, 0.12], [0.9, 0.12], [1.05, 0.36], [1.3, 0.46], [1.31, 0.3]],
    { sides: 8, across: 4, tile: surface.armor }
  );
  y.fire(x, 1.18, 0.9, 0.42);
};
// The Sleeping Star: pale plaster and violet slate, a round tower for the stargazers and a dome that opens.
function violet(y, inn) {
  const c = y.look ?? palettes[4],
    W = inn.w + 2 * thick,
    D = inn.d + 2 * thick,
    front = D / 2,
    stone = 0xb9aecb,
    dark = c.wood;
  shell(y, inn, -0.4, 1.1, thick + 0.14, stone, surface.wall);
  shell(y, inn, 1, headroom + 0.1, thick, c.plaster, surface.plaster, { cell: 2 });
  for (const [yaw, long, off] of [...sides(inn, thick), [0, W, front]])
    y.at(0, 0, 0, yaw, () => {
      const n = Math.round(long / 2.4);
      for (let k = 0; k <= n; k++) {
        const x = (k / n - 0.5) * long;
        if (yaw === 0 && abs(x) < gap + 0.3) continue;
        y.box(
          stone, x, -0.2, off + 0.08, 0.4, headroom + 0.4, 0.34,
          { tile: surface.rock, cell: 1.4, top: [0.3, 0.2] }
        );
        y.part('gem', c.glass, x, headroom - 0.1, off + 0.3, 0.18, 0.4, 0.12, 0, 0, 0, glow);
      }
      if (yaw !== 0) y.strut(
        [-long / 2, headroom - 0.1, off + 0.1], [long / 2, headroom - 0.1, off + 0.1], 0.2, 0.22, dark
      );
    });
  footings(y, W + 0.5, D + 0.5, 24);
  const roof = gable(
    y,
    {
      half: W / 2 + 0.85, len: D + 1.4, eave: headroom - 0.02, ridge: 9.6, color: c.roof, trim: dark,
      cols: 19, rows: 13, sway: 0.6, kick: 0.9,
    }
  );
  for (const s of [-1, 1]) {
    pediment(y, roof, s * (D / 2 + 0.03), s, headroom + 0.3, c.plaster, surface.plaster, 0.95);
    y.at(0, 0, 0, s > 0 ? 0 : PI, () => {
      // A rose of coloured glass under a crescent.
      y.at(0, 6, D / 2 + 0.06, 0, () => {
        y.sheet(
          (u, v) => [0.95 * v * sin(-u * tau), 0.95 * v * cos(-u * tau), 0.02], c.glass, glow,
          { sub: [18, 2], flip: true, tone: (u, v) => 0.5 + 0.35 * sin(u * tau * 6) * v + 0.3 * (1 - v) }
        );
        const rim = [];
        for (let k = 0; k <= 18; k++) rim.push(
          [0.98 * cos((k * tau) / 18), 0.98 * sin((k * tau) / 18), 0.05, 0.1]
        );
        y.sweep(rim, stone, { tile: surface.rock });
        for (let k = 0; k < 6; k++) y.strut(
          [0, 0, 0.05], [0.95 * sin((k * tau) / 6), 0.95 * cos((k * tau) / 6), 0.05], 0.05, 0.05, dark
        );
      });
      y.strut(
        [-W * 0.42, headroom + 0.4, D / 2 + 0.1], [W * 0.42, headroom + 0.4, D / 2 + 0.1], 0.24, 0.26, dark
      );
    });
  }
  // The stargazers' tower takes one corner.
  const [tx, tz, tr] = inn.turret;
  y.at(tx, 0, tz, 0, () => {
    y.drum(stone, 0, 0, [[-0.4, tr + 0.25], [1, tr + 0.1]], { sides: 14, across: 7, tile: surface.wall });
    y.drum(c.plaster, 0, 0, [[1, tr], [7.8, tr - 0.08]], { sides: 14, across: 7, tile: surface.plaster });
    for (const h of [1.05, 4.4, 7.7]) hoop(y, h, tr + 0.02, 0.09, stone, surface.rock);
    y.drum(
      dark, 0, 0, [[7.6, tr], [8, tr + 0.5], [8.2, tr + 0.5], [8.21, tr]],
      { sides: 14, across: 7, tile: surface.wood }
    );
    y.drum(
      c.plaster, 0, 0, [[8.2, tr + 0.35], [9.6, tr + 0.35]], { sides: 14, across: 7, tile: surface.plaster }
    );
    for (let k = 0; k < 7; k++) y.at(
      0, 0, 0, (k * tau) / 7,
      () => casement(y, 0, 8.45, tr + 0.3, 0.6, 0.7, { arch: 0.3, frame: dark, tint: c.glass })
    );
    // Half the dome stands open, and the long glass looks out.
    const w = tr + 0.62;
    y.sheet(
      (u, v) => [
        w * cos(v * PI * 0.5) * sin(u * tau * 0.86), 9.55 + w * 1.05 * sin(v * PI * 0.5),
        w * cos(v * PI * 0.5) * cos(u * tau * 0.86),
      ],
      0x5b6fb0, surface.armor, { across: 7, rise: 2, sub: [2, 3], both: true }
    );
    hoop(y, 9.58, w, 0.1, brass, surface.gold);
    y.sweep(
      [
        [-0.2, 10.1, 0.1, 0.3], [-0.75, 10.75, 0.78, 0.24], [-0.8, 10.8, 0.84, 0.32], [-1.4, 11.5, 1.6, 0.27],
        [-1.44, 11.55, 1.66, 0.34],
      ],
      brass, { sides: 8, tile: surface.gold }
    );
    for (const a of [0.4, 2.2, 4.4]) y.at(
      0, 0, 0, a, () => casement(y, 0, 3, tr - 0.02, 0.5, 1.1, { arch: 0.35, frame: dark, tint: c.glass })
    );
    y.light(0, 9, tr + 0.6, 0xd08cff);
  });
  // Two young crystals grow beside the door.
  for (const s of [-1, 1]) {
    y.at(s * 2.7, 0, front + 0.9, 0, () => {
      y.drum(
        stone, 0, 0, [[-0.1, 0.42], [0.55, 0.32], [0.6, 0.42], [0.75, 0.4], [0.76, 0]],
        { sides: 8, across: 4, tile: surface.rock }
      );
      crystal(y, 0, 0.7, 0, 1.1, 0xd28cff, s * 0.12, s, 0.2);
      crystal(y, 0.14, 0.7, 0.1, 0.6, 0x9fb4ff, -s * 0.4, s * 2, 0.22);
    });
    casement(y, s * 4.1, 1.5, front + 0.06, 0.95, 1.2, { arch: 0.5, frame: dark, tint: c.glass });
    for (const z of [-1.7, 1.8]) y.at(
      0, 0, 0, (s * PI) / 2,
      () => casement(y, -s * z, 1.5, W / 2 + 0.06, 0.9, 1.2, { arch: 0.5, frame: dark, tint: c.glass })
    );
  }
  for (const s of [-1, 1]) {
    y.sweep(
      [
        [s * 2.05, 0, front + 0.35, 0.16], [s * 2.05, 2.6, front + 0.35, 0.14],
        [s * 1.5, 3.9, front + 0.4, 0.13], [0, 4.9, front + 0.45, 0.05],
      ],
      stone, { sides: 6, tile: surface.rock }
    );
    lantern(y, s * 1.5, 3.75, front + 0.75, 0.85, c.glass, c.light);
  }
  floater(y, 0, 5.05, front + 0.9, 0.7, 0xd28cff);
  chimney(y, 0.9, -D / 2 - 0.05, -0.2, 9, stone, 0);
  swinging(y, -3.1, 4.1, front + 0.1, 0x3d1f7a);
}
// The Long Hearth: the hall of the hill clans, thirty paces of oak under snow, with beasts on the ridge.
function frost(y, inn) {
  const c = y.look ?? palettes[5],
    W = inn.w + 2 * thick,
    D = inn.d + 2 * thick,
    front = D / 2,
    wood = 0x7a5a42;
  shell(y, inn, -0.4, 1.5, thick + 0.16, c.stone, surface.wall);
  shell(y, inn, 1.4, headroom + 0.1, thick, wood, surface.wood, { cell: 1.3 });
  for (const [yaw, long, off] of sides(inn, thick))
    y.at(0, 0, 0, yaw, () => {
      const n = Math.round(long / 2.4);
      for (let k = 0; k <= n; k++) {
        const x = (k / n - 0.5) * long;
        // Raking posts lean against the wall like the ribs of a ship.
        y.sweep(
          [[x, -0.3, off + 1.05, 0.17], [x, 1.9, off + 0.62, 0.15], [x, headroom - 0.1, off + 0.12, 0.14]],
          0x5a4034, { sides: 6, tile: surface.wood }
        );
        if (k < n && yaw !== PI) {
          const m = ((k + 0.5) / n - 0.5) * long;
          y.at(
            m, 2.75, off + 0.12, 0,
            () => y.drum(
              [0x1f5c94, 0x8f3a2e, 0xd9cdb4][k % 3], 0, 0,
              [[0, 0.56], [0.06, 0.54], [0.14, 0.2], [0.22, 0.12], [0.24, 0]],
              { sides: 14, across: 4, tile: surface.wood }
            ),
            1, PI / 2
          );
          y.at(m, 2.75, off + 0.13, 0, () => {
            const rim = [];
            for (let j = 0; j <= 14; j++) rim.push(
              [0.56 * cos((j * tau) / 14), 0.56 * sin((j * tau) / 14), 0.02, 0.045]
            );
            y.sweep(rim, brass, { tile: surface.gold });
          });
        }
      }
    });
  footings(y, W + 0.6, D + 0.6, 30);
  const roof = gable(
    y,
    {
      half: W / 2 + 1.35, len: D + 2.6, eave: headroom - 0.45, ridge: 10.6, color: c.roof, trim: 0x5a4034,
      cols: 26, rows: 13, sway: 0.7, kick: 0.9, snow: 0.34,
    }
  );
  for (const s of [-1, 1]) {
    pediment(y, roof, s * (D / 2 + 0.04), s, headroom + 0.2, wood, surface.wood, 1.1);
    y.at(0, 0, 0, s > 0 ? 0 : PI, () => {
      const f = D / 2 + 0.12;
      y.strut([-W * 0.46, headroom + 0.3, f], [W * 0.46, headroom + 0.3, f], 0.34, 0.34, 0x5a4034);
      for (const e of [-1, 1]) {
        y.sweep(
          [[e * W * 0.36, headroom + 0.5, f, 0.13], [e * W * 0.22, 6.6, f, 0.12], [0, 8.9, f, 0.12]],
          0x5a4034, { tile: surface.wood }
        );
        // Knotwork climbs on both sides of the great window.
        const knot = [];
        for (let k = 0; k <= 18; k++) knot.push(
          [e * (1.25 + 0.26 * sin(k * 0.95)), 4.7 + k * 0.14, f + 0.04, 0.05]
        );
        y.sweep(knot, brass, { tile: surface.gold });
      }
      casement(y, 0, 4.9, f, 1.4, 1.7, { arch: 0.5, tint: c.glass });
      // The ridge ends in the heads of two beasts.
      const nose = D / 2 + 1.35;
      y.sweep(
        [
          [0, 9.9, nose - 1.2, 0.26], [0, 11, nose - 0.3, 0.3], [0, 12, nose + 0.1, 0.27],
          [0, 12.35, nose + 0.6, 0.3], [0, 12.1, nose + 1.15, 0.2], [0, 11.9, nose + 1.5, 0.08],
        ],
        0x6b4c36, { sides: 7, tile: surface.wood, hint: [1, 0, 0] }
      );
      for (const e of [-1, 1]) {
        y.sweep(
          [
            [e * 0.18, 12.5, nose + 0.4, 0.09], [e * 0.45, 13, nose + 0.1, 0.07],
            [e * 0.4, 13.5, nose - 0.3, 0.01],
          ],
          0xe9dfc6, { sides: 6, tile: surface.rock }
        );
        y.part('gem', 0x7fd8ff, e * 0.25, 12.42, nose + 0.72, 0.1, 0.12, 0.12, 0, 0, 0, glow);
      }
      y.sheet(
        (u, v) => [(u - 0.5) * 0.5, 12.42 + 0.14 * sin(u * PI), nose - 0.3 + v * 0.8], 0xffffff, snowy,
        { sub: [4, 2], flip: true }
      );
    });
  }
  // Two carved columns and a porch roof keep the drifts from the door.
  y.at(0, 0, front + 0.9, 0, () => {
    const porch = gable(
      y,
      {
        half: 3.1, len: 2.6, eave: 3.1, ridge: 5.4, color: c.roof, trim: 0x5a4034, cols: 6, rows: 5,
        sway: 0.1, kick: 0.3, snow: 0.26,
      }
    );
    pediment(y, porch, 0.85, 1, 3.4, wood, surface.wood, 0.6);
    y.strut([-2.7, 3.36, 0.85], [2.7, 3.36, 0.85], 0.3, 0.3, 0x5a4034);
    y.sweep(
      [
        [-0.9, 3.8, 1.02, 0.06], [-0.5, 4.3, 1.02, 0.07], [0, 3.95, 1.02, 0.09], [0.5, 4.3, 1.02, 0.07],
        [0.9, 3.8, 1.02, 0.06],
      ],
      brass, { tile: surface.gold }
    );
    for (const s of [-1, 1]) {
      y.drum(
        0x6b4c36, s * 2.35, 0.85,
        [
          [-0.2, 0.36], [0.4, 0.3], [0.45, 0.24], [1.7, 0.2], [1.8, 0.3], [1.95, 0.3], [2, 0.22], [3, 0.22],
          [3.05, 0.34], [3.25, 0.34],
        ],
        { sides: 8, across: 4, tile: surface.wood }
      );
      const coil = [];
      for (let k = 0; k <= 20; k++) coil.push(
        [s * 2.35 + 0.25 * sin(k * 0.8), 0.5 + k * 0.06, 0.85 + 0.25 * cos(k * 0.8), 0.035]
      );
      y.sweep(coil, brass, { tile: surface.gold, hint: [0, 1, 0] });
      lantern(y, s * 1.5, 3.1, 0.95, 1, c.glass, c.light);
      icicles(y, (t) => [s * (0.8 + t * 2.1), 5 - (t * 2 + 0.3) * 0.83, 1.5], 4, 0.5);
    }
  });
  for (const s of [-1, 1]) casement(y, s * 3.8, 1.75, front + 0.06, 1, 1.05, { arch: 0.3, tint: c.glass });
  for (const s of [-1, 1]) icicles(y, (t) => [s * (W / 2 + 1.3), headroom - 0.55, (t - 0.5) * D], 13);
  // Drifts lie along the foot of all four walls, clear of the door, and none of them reaches into the room.
  for (let k = 0; k < 22; k++) {
    const t = (k / 22) * tau,
      out = max(abs(cos(t)), abs(sin(t)));
    if (sin(t) > 0.3 && abs(cos(t)) < 0.8) continue;
    y.part(
      'drift', 0xffffff, (cos(t) / out) * (W / 2 + 0.95), 0, (sin(t) / out) * (D / 2 + 0.95),
      1.7, 0.62, 1.7, 0, k, 0, snowy
    );
  }
  for (const q of [-3.4, 0.6, 3.6]) y.smoke(0, 10.9, q);
  swinging(y, -2.8, 4.3, front + 0.1, 0x1f5c94);
  lamps(y, front + 0.05, c, 2.9, 4.8);
}
const houses = [hearth, amber, fen, ash, violet, frost];
export function inn(y, id, plot) {
  entrance(
    y, plot, id,
    id === 3 ? {
      post: 0x5a525c, leaf: 0x6b5f69, tile: surface.armor,
    } : id === 4 ? { post: 0x4a3558, leaf: 0x5d4a9a } : id === 5 ? { post: 0x5a4034, leaf: 0x7a5a42 } : {}
  );
  houses[id](y, plot);
  y.sheltered(() => glimpse(y, id, plot));
}
