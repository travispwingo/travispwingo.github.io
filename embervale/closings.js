// The ten outer roads and what has closed them. Each is drawn from the last flagstone outward: x runs along
// the edge of the map, z leads away from it, and heights are those of the world. The hero stops two metres
// before z = 0.
import * as T from './lib/three.module.min.js';
import { ends, seaLevel } from './relief.js';
import { Yard, ink, glow, plain, snowy } from './masonry.js';
import { palettes } from './joinery.js';
import { surface } from './paint.js';
import { ripples } from './waters.js';
import { broken } from './rubble.js';
import { crystal } from './shards.js';

const { sin, cos, abs, min, max, PI } = Math;
const { oak, pale, iron, brass } = ink;
const scale = new T.Matrix4();
const pick = (y, list) => list[Math.floor(y.rand() * list.length)];

/* Things that lie about where a road has ended */

function lantern(y, x, h, z, tint) {
  y.part('eaves', iron, x, h + 0.33, z, 0.44, 0.2, 0.44, 0, 0.78, 0, plain);
  y.part('ball', tint, x, h, z, 0.33, 0.48, 0.33, 0, 0, 0, glow);
  y.part('eaves', iron, x, h - 0.29, z, 0.36, 0.12, 0.36, 0, 0.78, 0, plain);
  y.light(x, h, z, tint);
}
function lampPost(y, x, z, base, tint, lean = 0) {
  y.at(x, base, z, 0, () => {
    y.sweep([[0, -0.8, 0, 0.13], [0, 1.6, 0, 0.11], [0, 3.1, 0, 0.09]], oak, { tile: surface.wood });
    y.sweep([[-0.05, 2.9, 0, 0.07], [0.35, 3.12, 0, 0.06], [0.72, 3, 0, 0.05]], oak, { tile: surface.wood });
    lantern(y, 0.72, 2.6, 0, tint);
  }, 1, lean * 0.6, lean);
}
// A board nailed to a stake: the road is closed.
function notice(y, x, z, base, yaw, cloth) {
  y.at(x, base, z, yaw, () => {
    y.strut([0, -0.5, 0], [0.04, 2, 0], 0.16, 0.16, oak);
    y.part('beam', pale, 0.02, 1.62, -0.12, 1.5, 0.62, 0.09, 0, 0, 0.05, surface.wood);
    y.part('beam', cloth, 0.02, 1.62, -0.18, 0.94, 0.13, 0.03, 0, 0, 0.72, plain);
    y.part('beam', cloth, 0.02, 1.62, -0.185, 0.94, 0.13, 0.03, 0, 0, -0.62, plain);
  });
}
function crate(y, x, h, z, s, yaw) {
  y.at(x, h, z, yaw, () => {
    y.box(0x9b6d3e, 0, 0, 0, s, s, s, { tile: surface.wood });
    for (const e of [-1, 1])
      for (const v of [0.06, 0.94]) {
        y.part('beam', oak, 0, s * v, (e * s) / 2, s * 1.06, 0.12, 0.09);
        y.part('beam', oak, (e * s) / 2, s * v, 0, 0.09, 0.12, s * 1.06);
      }
  });
}
function barrel(y, x, h, z, s = 1, roll = 0) {
  y.at(x, h, z, 0.4 * x, () => {
    y.drum(0x8a5a32, 0, 0, [[0, 0.32], [0.3, 0.42], [0.66, 0.42], [0.96, 0.32], [0.97, 0.02]], {
      tile: surface.wood,
      sides: 12,
    });
    for (const [v, r] of [[0.2, 0.41], [0.74, 0.42]])
      y.drum(iron, 0, 0, [[v, r], [v + 0.09, r]], { tile: plain, sides: 12 });
  }, s, 0, roll);
}
function wheel(y, x, h, z, yaw, pitch, r = 0.62) {
  y.at(x, h, z, yaw, () => {
    const rim = [];
    for (let k = 0; k <= 14; k++) rim.push([r * cos((k * PI) / 7), r * sin((k * PI) / 7), 0, 0.07]);
    y.sweep(rim, 0x7a5230, { tile: surface.wood });
    for (let k = 0; k < 4; k++) {
      const a = (k * PI) / 4;
      y.strut([-r * cos(a), -r * sin(a), 0], [r * cos(a), r * sin(a), 0], 0.08, 0.08, 0x8a5f38);
    }
    y.part('ball', iron, 0, 0, 0, 0.26, 0.26, 0.24, 0, 0, 0, plain);
  }, 1, pitch);
}
// A cart that did not make it.
function wreck(y, x, z, base, yaw, roll, load) {
  y.at(x, base, z, yaw, () => {
    for (let k = 0; k < 6; k++)
      y.part('beam', k % 2 ? 0x8d6038 : 0x7b5230, -0.62 + k * 0.25, 0.72, 0, 0.23, 0.09, 2.6);
    for (const s of [-1, 1]) {
      for (const v of [0.95, 1.24]) y.part('beam', 0x8a5b33, s * 0.8, v, 0.05, 0.08, 0.24, 2.6, 0.02 * s);
      for (const e of [-1.2, 0, 1.2]) y.strut([s * 0.84, 0.6, e], [s * 0.9, 1.45, e], 0.1, 0.1, oak);
      y.strut([s * 0.5, 0.66, -1.2], [s * 0.42, 0.24, -3.1], 0.11, 0.11, oak);
    }
    wheel(y, 0.98, 0.6, 0.3, PI / 2, 0);
    wheel(y, -1.35, 0.12, 0.8, 0.3, PI / 2 - 0.12);
    if (load) {
      barrel(y, 0.3, 0.78, 0.6, 0.72);
      y.at(
        -0.25,
        1.05,
        -0.3,
        0.2,
        () => y.box(0xc9b48a, 0, -0.28, 0, 0.8, 0.5, 0.6, {
          tile: surface.fabric,
          top: [0.5, 0.36],
          bulge: 0.1,
        }),
      );
    }
  }, 1, 0, roll);
}
// Stones heaped over the road, wide at the foot and lower towards the sides.
function heap(y, g, { from, to, half, tall, tints, count, white }) {
  const crest = (x, z) => {
    const u = (z - from) / (to - from);
    return u < 0 || u > 1
      ? 0
      : tall * sin(PI * u ** 0.72) ** 0.8 * (1 - 0.45 * (x / half) ** 2) * (0.85 + 0.15 * sin(x * 1.3 + z));
  };
  // Rubble and earth fill the heap, so no light shines through between the stones.
  const mound = (u, v) => {
    const x = (u - 0.5) * 2.3 * half,
      z = from + (to - from) * v;
    return [-x, g(-x, z) - 0.4 + crest(x, z) * 0.74 + 0.16 * sin(x * 2.3 + z * 1.7) * sin(z * 2.9 - x), z];
  };
  y.sheet(mound, white ? 0xffffff : tints[0], white ? snowy : surface.dirt, {
    across: 6,
    rise: 5,
    sub: [4, 3],
    crop: [0.04, 0.04, 0.96, 0.96],
  });
  const stone = (grade, k, x, h, z, s) => y.at(x, h, z, y.rand() * 6.28, () =>
    y.pour(broken(grade, k), pick(y, tints), scale.makeScale(s * 1.15, s, s), surface.rock,
      grade === 'chip' ? y.fittings : y.indices),
  1, (y.rand() - 0.5) * 0.9, (y.rand() - 0.5) * 0.9);
  // A few great blocks carry the heap, stones that a man could roll fill it, and chips have run out over the
  // road.
  const blocks = Math.ceil(count * 0.42);
  for (let k = 0; k < count * 1.9; k++) {
    const big = k < blocks,
      x = (big ? 2 * ((k * 0.618) % 1) - 1 : y.rand() * 2 - 1) * half * 0.98,
      z = from + (to - from) * (big ? 0.05 + 0.6 * ((k * 0.382 + 0.2) % 1) : 0.01 + 0.62 * y.rand()),
      top = crest(-x, z),
      s = (big ? 1.6 + 1.5 * y.rand() : 0.7 + 0.6 * y.rand()) * (0.6 + 0.5 * (top / tall));
    stone(big ? 'block' : 'stone', k, x, g(x, z) - 0.2 + top * 0.86 + s * (big ? 0.12 : 0.2), z, s);
    // The wind has packed snow behind the stones.
    if (white && k % 4 === 1) y.part(
      'drift', 0xffffff, x + 0.6, g(x, z) - 0.35 + top * 0.8, z + 0.3 * s, 1.9, 0.8, 1.5, -0.4, k, 0, snowy
    );
  }
  for (let k = 0; k < count * 2.4; k++) {
    const x = (y.rand() * 2 - 1) * half,
      far = y.rand() ** 1.7,
      z = from + 0.5 - 2.7 * far,
      s = (0.2 + 0.42 * y.rand() ** 2) * (1.15 - 0.5 * far);
    stone('chip', k, x, g(x, z) + s * 0.16, z, s);
  }
}
// A course of masonry whose top is broken off in steps.
function ruin(y, color, x0, x1, z, foot, tops, deep) {
  const w = (x1 - x0) / tops.length;
  tops.forEach((top, k) => y.box(
    color,
    x0 + (k + 0.5) * w,
    foot,
    z,
    w + 0.02,
    top - foot,
    deep - 0.05 * (k % 2),
    { tile: surface.wall, cell: 1.4 },
  ));
}

/* The ten ends */

// Bellwick's harbour. The ferry lies at the quay with her sails furled, and a chain hangs across the pier.
function harbour(y, g, c) {
  const deck = 0.55,
    out = 24;
  for (let k = 0; k < 66; k++)
    y.part(
      'beam', pick(y, [0x9b6a3d, 0x86592f, 0xa67647]), (y.rand() - 0.5) * 0.12,
      max(deck, g(0, 0) + 0.1) - 0.07, 0.4 + k * 0.38, 4.3 + y.rand() * 0.2, 0.14, 0.35, 0,
      (y.rand() - 0.5) * 0.02, 0, surface.wood,
    );
  for (const s of [-1, 1]) {
    y.sweep([[s * 1.7, deck - 0.3, 0.2, 0.16], [s * 1.7, deck - 0.3, out + 1.2, 0.16]], oak, {
      tile: surface.wood,
      hint: [0, 1, 0],
    });
    for (let z = 1; z <= out + 1; z += 4) {
      y.drum(
        0x5d4030,
        s * 2.15,
        z,
        [[g(s * 2.15, z) - 0.8, 0.24], [deck + 0.85, 0.2], [deck + 0.98, 0.14], [deck + 1, 0.01]],
        { tile: surface.bark, sides: 9 },
      );
      y.drum(0xc7a56a, s * 2.15, z, [[deck + 0.38, 0.24], [deck + 0.62, 0.24]], {
        tile: surface.thatch,
        sides: 9,
      });
      if (z + 4 <= out + 1 && !(s > 0 && z > 7)) {
        const rope = [];
        for (let k = 0; k <= 8; k++)
          rope.push([s * 2.15, deck + 0.72 - 0.3 * sin((k / 8) * PI), z + k * 0.5, 0.045]);
        y.sweep(rope, 0xc9a86c, { sides: 5, tile: surface.thatch });
      }
    }
    lampPost(y, s * 2.15, 1, deck + 0.6, c.glass);
  }
  // The chain and its board.
  const chain = [];
  for (let k = 0; k <= 12; k++)
    chain.push([-2.1 + k * 0.35, deck + 0.9 - 0.34 * sin((k / 12) * PI), 1, 0.05]);
  y.sweep(chain, iron, { sides: 5, tile: plain });
  y.part('beam', pale, 0, deck + 0.34, 0.98, 1.3, 0.44, 0.07, 0, 0, 0.03, surface.wood);
  y.part('beam', c.cloth, 0, deck + 0.34, 0.93, 0.8, 0.1, 0.03, 0, 0, 0.3, plain);
  crate(y, -1.35, deck, 3.4, 0.95, 0.2);
  crate(y, -1.3, deck, 4.7, 0.8, -0.3);
  crate(y, -1.35, deck + 0.95, 3.5, 0.62, 0.6);
  barrel(y, 1.4, deck, 3, 1);
  barrel(y, 1.5, deck, 4, 0.9);
  crate(y, -1.3, deck, 19, 0.9, 0.5);
  barrel(y, -0.4, deck, 21.6, 1);
  y.at(6.1, 0, 15, 0, () => ship(y, c));
  y.sheet(
    (u, v) => [2 + 2.5 * v, deck + 0.05 + 0.75 * v, 15.4 - u * 1],
    0x9b6a3d,
    surface.wood,
    { both: true },
  );
}
// A round-bellied ferry, bow towards the open sea.
function ship(y, c) {
  const long = 6.6,
    belly = (t) => 2.25 * max(0, 1 - abs(t) ** 2.6) ** 0.62 * (t > 0 ? 1 : 1 - 0.1 * t),
    gunwale = (t) => 0.95 + 1.15 * abs(t) ** 2.4 + (t < -0.45 ? 0.75 : 0),
    side = (s) => (u, v) => {
      const t = 2 * u - 1,
        w = v ** 0.55;
      return [
        s * (belly(t) * (0.28 + 0.72 * w) + 0.06),
        seaLevel - 0.9 + (gunwale(t) - seaLevel + 0.9) * v,
        t * long,
      ];
    };
  for (const s of [-1, 1]) {
    y.sheet(side(s), 0x8b5a34, surface.wood, { across: 6, rise: 2, sub: [3, 3], flip: s > 0 });
    y.sheet((u, v) => { const p = side(s)(u, v); p[0] *= 0.93; return p; }, 0x5f3f2a, surface.wood, {
      across: 6,
      rise: 1,
      sub: [3, 3],
      flip: s < 0,
    });
    for (const [v, tint, r] of [[1, oak, 0.13], [0.72, c.cloth, 0.09]]) {
      const strake = [];
      for (let k = 0; k <= 18; k++) {
        const p = side(s)(k / 18, v);
        strake.push([p[0] + s * 0.03, p[1], p[2], r]);
      }
      y.sweep(strake, tint, { tile: surface.wood, hint: [0, 1, 0] });
    }
  }
  y.sheet(
    (u, v) => {
      const t = 2 * v - 1;
      return [(0.5 - u) * 1.9 * belly(t), t < -0.45 ? 1.15 : 0.35, t * long];
    },
    0xa8794a,
    surface.wood,
    { across: 2, rise: 5, sub: [1, 2], flip: true },
  );
  y.sweep([[0, 1.9, long - 0.3, 0.14], [0, 2.9, long + 1.6, 0.1], [0, 3.6, long + 2.7, 0.06]], oak, {
    tile: surface.wood,
    sides: 7,
  });
  // Mast, yard with a furled sail, and the shrouds.
  y.sweep([[0, 0, 0.6, 0.22], [0, 5, 0.6, 0.18], [0, 9.6, 0.6, 0.09]], 0x7b5230, {
    tile: surface.wood,
    sides: 8,
  });
  y.sweep([[-3.1, 7.4, 0.42, 0.07], [0, 7.5, 0.42, 0.13], [3.1, 7.4, 0.42, 0.07]], oak, {
    tile: surface.wood,
    sides: 7,
    hint: [0, 1, 0],
  });
  const roll = [];
  for (let k = 0; k <= 16; k++)
    roll.push([-2.8 + k * 0.35, 7.12 - 0.12 * abs(sin(k * 1.18)), 0.42, 0.23 + 0.09 * abs(sin(k * 1.18))]);
  y.sweep(roll, 0xeadfc4, { tile: surface.fabric, sides: 9, hint: [0, 1, 0] });
  for (const s of [-1, 1])
    for (const z of [-1.2, 0.6, 2.4])
      y.sweep([[s * 2.15, 1.1, z, 0.035], [0, 8.3, 0.6, 0.03]], 0x4b3a2c, { tile: plain });
  y.sheet(
    (u, v) => [0.05 * sin(u * 7), 9.5 - 0.35 * v * (1 - 0.6 * u) - 0.1 * u, 0.6 - 1.7 * u],
    c.cloth,
    surface.fabric,
    { both: true, sub: [5, 1] },
  );
  y.at(0, 1.15, -4.6, 0, () => { crate(y, 0.7, 0, 0.6, 0.7, 0.3); barrel(y, -0.8, 0, 0.7, 0.9); });
  lantern(y, 0, 3.1, -long + 0.2, c.glass);
  y.strut([0, 1.6, -long + 0.2], [0, 2.9, -long + 0.2], 0.1, 0.1, oak);
}

// The great bridge has fallen. Its piers still stand in the water, or over the glowing chasm of the Ash
// March.
function fallenBridge(y, g, c, end) {
  const rim = end.gorge ? 5.6 : 4.4,
    level = g(0, 0) + 0.12,
    wide = 2.9,
    face = 0xb7aca0;
  const slab = (z0, z1, torn) => {
    y.sheet(
      (u, v) => [
        (0.5 - u) * 2 * wide,
        level + 0.02,
        z0 + (z1 + (torn ? 0.55 * sin(u * 9) + 0.4 * sin(u * 23) : 0) - z0) * v,
      ],
      0xa99d8d,
      surface.road,
      {
        across: 2,
        rise: max(1, Math.round((z1 - z0) / 3)),
        sub: [5, 1],
        crop: [0.02, 0.02, 0.98, 0.98],
        flip: true,
      },
    );
    for (const s of [-1, 1]) {
      const n = Math.round((z1 - z0) / 1.1);
      for (let k = 0; k < n; k++) {
        const gone = torn && k > n - 3 ? 0.35 : 1;
        y.box(
          c.stone, s * (wide - 0.1), level - 0.9, z0 + (k + 0.5) * 1.1, 0.5, 0.9 + 0.75 * gone, 1.08,
          { tile: surface.wall },
        );
        if (gone === 1)
          y.part(
            'eaves', face, s * (wide - 0.1), level + 0.83, z0 + (k + 0.5) * 1.1, 0.66, 0.2, 1.1, 0, 0, 0,
            surface.rock,
          );
      }
    }
  };
  slab(0.6, rim + (end.gorge ? 0.5 : 2.4), true);
  // What is left of the first arch curls out into nothing.
  for (let k = 0; k < 6; k++) {
    const a = k * 0.2;
    y.box(
      k % 2 ? c.stone : face, 0, level - 0.75 - 3.4 * (1 - sin(a + 0.55)),
      rim + (end.gorge ? 0.8 : 2.6) - k * 0.52, wide * 2 - 0.5 - (k % 2) * 0.2, 0.72, 0.6,
      { tile: surface.rock },
    );
  }
  y.box(c.stone, 0, g(0, rim) - 4, rim - 0.4, wide * 2 + 0.6, level - g(0, rim) + 3.6, 3, {
    tile: surface.wall,
    cell: 1.8,
  });
  const bed = end.gorge ? g(0, 13) : -6.2;
  const far = end.gorge
    ? [[12.6, -2.4, 0.05]]
    : [[14, -0.3, 0.02], [24, -2.2, -0.05], [35, -0.8, 0.04], [47, -3.4, 0.09]];
  for (const [z, drop, lean] of far)
    y.at(0, bed - 0.5, z, 0, () => {
      const tall = level - bed + drop;
      y.box(c.stone, 0, 0, 0, wide * 2 + 0.7, tall, 2.9, {
        tile: surface.wall,
        top: [wide * 2, 2.2],
        cell: 1.9,
      });
      y.box(face, 0, tall * 0.72, 0, wide * 2 + 0.6, 0.34, 2.8, { tile: surface.rock });
      ruin(
        y, c.stone, -wide, wide, 0, tall,
        [0.9, 1.5, 0.6, 0.25, 0.8, 1.2].map((h) => tall + h * (0.6 + 0.6 * y.rand())), 2.1,
      );
      for (const s of [-1, 1])
        for (let k = 0; k < 3; k++)
          y.box(
            k % 2 ? face : c.stone, 0, tall - 0.2 + k * 0.42, s * (1.25 + k * 0.4), wide * 2 - 0.4 - k * 0.5,
            0.55, 0.62, { tile: surface.rock },
          );
      for (let k = 0; k < 7; k++)
        y.rock(
          (y.rand() - 0.5) * 9,
          0.6 + (end.gorge ? 0 : 4.6),
          (y.rand() - 0.5) * 5,
          1.6,
          1.3,
          1.5,
          y.rand() * 6,
          c.stone,
        );
    }, 1, lean, lean * 0.7);
  if (end.gorge) {
    const other = 19.4;
    y.box(c.stone, 0, g(0, other + 2) - 5, other + 2, wide * 2 + 0.6, level - g(0, other + 2) + 4.6, 3, {
      tile: surface.wall,
      cell: 1.8,
    });
    y.at(0, 0, 0, 0, () => slab(other, 26, false));
  }
  for (const s of [-1, 1]) {
    y.box(c.stone, s * (wide + 0.1), level - 0.8, 0.5, 1.05, 3.3, 1.05, {
      tile: surface.wall,
      top: [0.88, 0.88],
    });
    y.part('eaves', face, s * (wide + 0.1), level + 2.66, 0.5, 1.3, 0.4, 1.3, 0, 0, 0, surface.rock);
    lantern(y, s * (wide + 0.1), level + 3.2, 0.5, c.glass);
  }
  // Two trestles bar the way.
  for (const s of [-1, 1])
    y.at(s * 1.25, level, 1.7 + 0.25 * s, s * 0.12, () => {
      for (const e of [-0.9, 0.9]) {
        y.strut([e, 0, -0.42], [e, 1.12, 0.06], 0.13, 0.13, oak);
        y.strut([e, 0, 0.42], [e, 1.12, -0.06], 0.13, 0.13, oak);
      }
      y.part('beam', pale, 0, 1.12, 0, 2.3, 0.26, 0.14, 0, 0, 0.02, surface.wood);
      for (const e of [-0.72, -0.24, 0.24, 0.72])
        y.part('beam', c.cloth, e, 1.13, -0.09, 0.22, 0.27, 0.03, 0, 0, 0.4, plain);
    });
}

// The dam to the southern isles has gone down into the bog. Its lamps still burn.
function causeway(y, g, c) {
  const sink = (z) => 0.2 - 0.075 * max(0, z - 1) ** 1.22;
  for (let k = 0; k < 44; k++) {
    const z = 0.3 + k * 0.42 + y.rand() * 0.2,
      x = (y.rand() * 2 - 1) * 1.9,
      s = 0.9 + y.rand() * 0.6;
    if (sink(z) > seaLevel - 0.3)
      y.rock(
        x, max(sink(z), g(x, z)) - 0.1, z, s * 1.3, 0.42, s, y.rand() * 6,
        pick(y, [0x7d8f86, 0x6f8580, 0x889789]),
      );
  }
  y.sheet(
    (u, v) => {
      const x = (0.5 - u) * 5.4, z = 14 * v;
      return [x, sink(z) - 0.28 - 0.5 * (x / 2.7) ** 4, z];
    },
    0x55604a,
    surface.dirt,
    { across: 2, rise: 4, sub: [3, 2], flip: true },
  );
  for (let k = 0; k < 7; k++) {
    const s = k % 2 ? 1 : -1,
      z = 1.6 + k * 4.4;
    lampPost(
      y, s * (2.5 + 0.3 * sin(k * 3)), z, max(seaLevel - 0.2 - k * 0.24, g(s * 2.6, z)), c.glass,
      s * (0.05 + 0.035 * k),
    );
  }
  wreck(y, 0.7, 7.4, seaLevel - 0.25, 2.7, 0.3, true);
  barrel(y, -2, seaLevel - 0.38, 9.4, 1, 1.2);
  y.strut([-2.5, 0.75, 1.2], [2.6, 0.62, 1.4], 0.15, 0.15, oak);
  y.strut([-2.5, 0.35, 1.2], [2.6, 1.05, 1.4], 0.13, 0.13, 0x6b5138);
  // Drowned trunks.
  for (const [x, z, h, a] of [
    [-7, 11, 5.6, 0.2], [6.5, 16, 6.8, -0.16], [-5, 24, 4.6, -0.3], [11, 9, 5, 0.12],
  ])
    y.at(x, -4, z, 0, () => {
      y.sweep(
        [
          [0, 0, 0, 0.62],
          [a * 2, 3.6, 0, 0.42],
          [a * 5, 3.6 + h * 0.6, 0.3, 0.26],
          [a * 9, 3.6 + h, 0.1, 0.05],
        ],
        0x6d6a58,
        { tile: surface.bark, sides: 9 },
      );
      for (const [v, s, l] of [[0.5, 1, 1.9], [0.66, -1, 1.5], [0.8, 1, 1]]) {
        const h0 = 3.6 + h * v;
        y.sweep(
          [[a * 5 * v * 1.5, h0, 0.2, 0.16], [s * l * 0.6, h0 + 0.5, 0.5, 0.1], [s * l, h0 + 1.3, 0.3, 0.02]],
          0x6d6a58,
          { tile: surface.bark, sides: 6 },
        );
      }
    });
}

// One of the elder trees of the fen came down in a storm, roots and all, right across the pass.
function fallenTree(y, g, c) {
  const bark = 0x7a6450;
  const trunk = [];
  for (let k = 0; k <= 12; k++) {
    const x = -13 + k * 2.2;
    trunk.push([x, g(0, 5) + 1.5 + 0.0055 * x * x + 0.16 * sin(k), 5 + 0.35 * sin(k * 0.8), 1.75 - k * 0.07]);
  }
  y.sweep(trunk, bark, { tile: surface.bark, sides: 14, hint: [0, 1, 0] });
  // The torn-up root plate.
  const [bx, by, bz] = trunk[0];
  for (let k = 0; k < 13; k++) {
    const a = (k / 13) * 2 * PI + 0.2,
      l = 2.6 + 1.6 * y.rand();
    y.sweep(
      [
        [bx + 1, by + cos(a) * 0.9, bz + sin(a) * 0.9, 0.62],
        [bx - 0.4, by + cos(a) * 1.9, bz + sin(a) * 1.9, 0.4],
        [bx - 0.7 - y.rand(), by + cos(a) * l + 0.3, bz + sin(a) * l, 0.2],
        [bx - 0.2, by + cos(a) * (l + 0.9), bz + sin(a) * (l + 0.7), 0.03],
      ],
      bark,
      { tile: surface.bark, sides: 7 },
    );
  }
  y.at(bx - 0.2, by, bz, 0, () => y.rock(0, 0, 0, 1.6, 4.4, 4.2, 0.2, 0x5b4a38, false, surface.dirt));
  for (const [k, s, l] of [[5, -1, 2.4], [6, 1, 3.2], [8, -1, 3], [9, 1, 2.2], [10, -1, 1.8]]) {
    const [x, h, z] = trunk[k];
    y.sweep(
      [
        [x, h + 0.6, z, 0.55],
        [x + 0.8, h + 1 + l * 0.6, z + s * 1.1, 0.34],
        [x + 1.9, h + 1.2 + l, z + s * 1.4, 0.16],
        [x + 2.4, h + 1.9 + l, z + s * 1.1, 0.02],
      ],
      bark,
      { tile: surface.bark, sides: 8, hint: [1, 0, 0] },
    );
  }
  // Moss along the back and shelves of glowing mushrooms.
  y.sheet((u, v) => {
    const t = 0.4 + u * 10.8, k = min(11, Math.floor(t)), f = t - k,
      a = (v - 0.5) * (1.7 + 0.5 * sin(u * 31)),
      p = trunk[k].map((n, i) => n + (trunk[k + 1][i] - n) * f);
    return [p[0], p[1] + (p[3] + 0.07) * cos(a), p[2] + (p[3] + 0.07) * sin(a)];
  }, 0x7d9a48, surface.moss, { across: 7, rise: 2, sub: [4, 2] });
  for (let k = 0; k < 12; k++) {
    const i = 2 + Math.floor(y.rand() * 8),
      [x, h, z, r] = trunk[i],
      a = 0.5 + y.rand() * 0.9,
      s = 0.3 + 0.45 * y.rand();
    y.at(x + y.rand() * 2, h + r * cos(a), z - r * sin(a), 0, () => {
      y.drum(0xd9d3a8, 0, -0.1, [[-0.1, s * 0.3], [0.02, s]], { tile: surface.plaster, sides: 10 });
      y.drum(k % 3 ? 0xc77a3f : 0x57d0ae, 0, -0.1, [[0.02, s], [0.1, s * 0.8], [0.17, 0.02]], {
        tile: k % 3 ? surface.leather : glow,
        sides: 10,
      });
    });
  }
  notice(y, -2.1, 1.2, g(-2.1, 1.2), 0.2, c.cloth);
  // Somebody gave up halfway through.
  y.at(1.3, g(1.3, 1.6) + 0.02, 1.7, 0.6, () => {
    y.drum(bark, 0, 0, [[0, 0.52], [0.5, 0.47], [0.51, 0.02]], { tile: surface.bark, sides: 10 });
    y.strut([0.05, 0.45, 0], [0.55, 1.2, 0.1], 0.07, 0.07, pale);
    y.part('beam', 0xb9c0cc, 0.02, 0.5, 0, 0.36, 0.28, 0.07, 0, 0, 0.5, surface.armor);
  });
}

// Half a mountainside has come down.
function slide(y, g, c, end) {
  const white = end.zone === 5;
  heap(y, g, {
    from: 2.4,
    to: 17,
    half: 7.4,
    tall: white ? 5.6 : 5,
    count: 74,
    white,
    tints: white ? [0x8e9bb0, 0x7f8ca3, 0x9aa5b6] : [0x74636a, 0x635560, 0x857278],
  });
  wreck(y, -2.7, 1.1, g(-2.7, 1.1) - 0.1, 0.9, -0.32, true);
  wheel(y, 2.4, g(2.4, 1.3) + 0.2, 1.4, 0.4, PI / 2 - 0.25);
  for (const [x, z, a] of [[1.2, 4.6, 0.7], [-0.7, 6, -0.5], [3.6, 6.4, 0.3]])
    y.strut([x, g(x, z) + 1.2, z - 1.2], [x + a * 2.2, g(x, z) + 4.4, z + 0.5], 0.3, 0.3, oak);
  notice(y, 1, 0.7, g(1, 0.7), -0.25, c.cloth);
  if (white) lampPost(y, 3.3, 0.9, g(3.3, 0.9), c.glass, -0.06);
}

// The realm has barred this pass. In Frostcrown the snow has settled the matter.
function barredGate(y, g, c, end) {
  const base = min(g(0, 5), g(-2, 5), g(2, 5)),
    white = end.zone === 5,
    face = white ? 0xb4c0d2 : 0xb7aca4,
    z = 5;
  // Walls run up into the hills on both sides.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 7; k++) {
      const x = s * (5.4 + k * 2.1),
        top = max(base + 6.2, g(x, z) + 2.6) + (k % 2) * 0.02;
      y.box(c.stone, x, min(g(x, z), base) - 1.5, z, 2.14, top - min(g(x, z), base) + 1.5, 1.7, {
        tile: surface.wall,
        cell: 1.7,
      });
      for (const e of [-0.5, 0.55]) {
        y.box(face, x + e, top, z - 0.55, 0.62, 0.72, 0.5, { tile: surface.rock });
        if (white) y.part('eaves', 0xffffff, x + e, top + 0.8, z - 0.55, 0.74, 0.24, 0.62, 0, 0, 0, snowy);
      }
    }
    y.at(s * 4.1, base, z, 0, () => {
      y.box(c.stone, 0, -1.6, 0, 3, 3, 3.2, { tile: surface.wall, top: [2.5, 2.7], cell: 1.5 });
      y.box(c.stone, 0, 1.4, 0, 2.4, 6.4, 2.6, { tile: surface.wall, top: [2.2, 2.4], cell: 1.6 });
      y.box(face, 0, 7.8, 0, 2.9, 0.4, 3.1, { tile: surface.rock });
      for (const q of [-1, 0, 1])
        for (const e of [-1, 1]) y.box(face, q * 1.08, 8.2, e * 1.2, 0.6, 0.8, 0.5, { tile: surface.rock });
      if (white) y.box(0xffffff, 0, 8.15, 0, 2.5, 0.36, 2.6, { tile: snowy, top: [1.6, 1.6] });
      // A long banner hangs from each tower.
      y.sheet(
        (u, v) => [
          (u - 0.5) * 1.15,
          7.2 - 4.1 * v - (v > 0.99 ? 0.4 * (1 - abs(2 * u - 1)) : 0),
          -1.34 + 0.05 * sin(v * 6 + u * 4) - 0.06 * (1 - v),
        ],
        c.cloth,
        surface.fabric,
        { across: 1, rise: 2, sub: [6, 5], both: true },
      );
      y.part('gem', brass, 0, 5.6, -1.43, 0.6, 0.86, 0.08, 0, 0, 0, surface.gold);
      y.sweep([[-0.8, 7.25, -1.36, 0.06], [0.8, 7.25, -1.36, 0.06]], brass, {
        tile: surface.gold,
        hint: [0, 1, 0],
      });
      y.strut([-s * 0.9, 2.4, -1.2], [-s * 0.9, 2.95, -1.75], 0.12, 0.12, iron, plain);
      lantern(y, -s * 0.9, 2.6, -1.8, c.glass);
    });
  }
  // The arch over the leaves.
  for (let k = 0; k < 11; k++) {
    const a = ((k + 0.5) / 11 - 0.5) * PI;
    y.at(
      2.75 * sin(a),
      base + 3.3 + 2.1 * cos(a),
      z,
      0,
      () => y.box(k === 5 ? face : c.stone, 0, -0.42, 0, 0.82, k === 5 ? 1.25 : 0.95, k === 5 ? 1.9 : 1.6, {
        tile: surface.rock,
        top: [1.04, 1.6],
      }),
      1,
      0,
      -a,
    );
  }
  y.box(c.stone, 0, base + 5.9, z, 6, 1.4, 1.5, { tile: surface.wall });
  for (let k = -5; k <= 5; k++) {
    const foot = base + 3.3 + 2.1 * Math.sqrt(max(0, 1 - (max(0, abs(k * 0.54) - 0.27) / 2.75) ** 2));
    y.box(c.stone, k * 0.54, foot, z, 0.56, base + 6 - foot, 1.3, { tile: surface.wall, lid: false });
  }
  for (const q of [-2, -0.7, 0.7, 2])
    y.box(face, q, base + 7.3, z - 0.45, 0.7, 0.72, 0.5, { tile: surface.rock });
  // Two leaves of oak with iron bands, and beams nailed across.
  for (const s of [-1, 1]) {
    for (let k = 0; k < 5; k++) {
      const x = s * (0.27 + k * 0.53),
        tall = 3.3 + 2.05 * Math.sqrt(max(0, 1 - (x / 2.75) ** 2)) - 0.1;
      y.box(
        k % 2 ? 0x6f4a2c : 0x7d5533, x, base - 0.4, z + 0.1, 0.52, tall + 0.4, 0.2, { tile: surface.wood },
      );
    }
    for (const h of [0.7, 2.1, 3.5]) {
      y.part('beam', iron, s * 1.35, base + h, z - 0.05, 2.6, 0.2, 0.08, 0, 0, 0, plain);
      for (const q of [0.4, 1.1, 1.8, 2.5])
        y.part('ball', 0x5a5468, s * q, base + h, z - 0.1, 0.13, 0.13, 0.1, 0, 0, 0, plain);
    }
    y.sweep(
      [
        [s * 0.35 - 0.18, base + 1.45, z - 0.12, 0.035],
        [s * 0.35, base + 1.2, z - 0.2, 0.04],
        [s * 0.35 + 0.18, base + 1.45, z - 0.12, 0.035],
      ],
      brass,
      { tile: surface.gold, sides: 6 },
    );
  }
  for (const [h, a] of [[1.5, 0.1], [2.75, -0.07]])
    y.part('beam', 0x9b6d3e, 0, base + h, z - 0.24, 5, 0.36, 0.2, 0, 0, a, surface.wood);
  if (white)
    heap(y, g, { from: 1.6, to: 6.6, half: 4.4, tall: 2.1, count: 9, white, tints: [0x8e9bb0, 0x9aa5b6] });
  else {
    for (const [x, w, a] of [[-3.1, 2.2, 0.2], [3, 2, -0.24]])
      y.at(x, g(x, 1.9), 1.9, a, () => {
        for (const e of [-1, 1])
          for (const q of [-1, 1])
            y.strut([e * w * 0.4, 0, q * 0.55], [e * w * 0.4, 1.45, -q * 0.5], 0.16, 0.16, oak);
        y.sweep([[-w * 0.62, 0.74, 0, 0.11], [w * 0.62, 0.74, 0, 0.11]], 0x8a5f38, {
          tile: surface.bark,
          sides: 7,
          hint: [0, 1, 0],
        });
      });
  }
  notice(y, 1.9, 1.3, g(1.9, 1.3), -0.2, c.cloth);
}

// The mages of the Reach have sealed their northern pass with light.
function runes(y, g, c) {
  const z = 4.6,
    base = g(0, z);
  for (const s of [-1, 1]) {
    y.at(s * 4, g(s * 4, z), z, -s * 0.1, () => {
      y.drum(c.stone, 0, 0, [[-1.2, 1.7], [0.5, 1.55], [0.55, 1.25], [1.2, 1.2], [1.22, 0.05]], {
        tile: surface.wall,
        sides: 8,
        flat: true,
      });
      // An obelisk with runes cut into its face.
      y.box(0xb9a9d6, 0, 1.1, 0, 1.5, 5.6, 1.5, { tile: surface.rock, top: [0.95, 0.95] });
      y.box(brass, 0, 1.15, 0, 1.68, 0.24, 1.68, { tile: surface.gold });
      y.box(brass, 0, 6.6, 0, 1.12, 0.22, 1.12, { tile: surface.gold });
      y.drum(0xb9a9d6, 0, 0, [[6.8, 0.7], [7.8, 0.02]], { tile: surface.rock, sides: 4, flat: true });
      for (const face of [0, PI])
        y.at(0, 0, 0, face, () => {
          [2, 3.1, 4.2, 5.3].forEach((h, k) => {
            const d = 0.8 - (h - 1.1) * 0.05;
            y.strut([-0.18, h, d], [0.2, h + 0.62, d - 0.03], 0.1, 0.07, 0xd9a0ff, glow);
            y.strut(
              [k % 2 ? 0.2 : -0.18, h + 0.6, d - 0.03], [k % 2 ? 0.02 : 0.12, h + 0.12, d], 0.1, 0.07,
              0xd9a0ff, glow,
            );
          });
        });
    });
    // Crystals have grown in along the slopes.
    for (let k = 0; k < 9; k++) {
      const x = s * (6 + k * 1.25 + y.rand()),
        d = z + (y.rand() - 0.5) * 4.4,
        t = 1.5 + 2.6 * y.rand();
      const lean = (y.rand() - 0.5) * 0.7;
      crystal(y, x, g(x, d) - 0.5, d, t + 0.35, [0xb04cff, 0x8f6bff, 0xe07cff][k % 3], lean, k, 0.13);
      crystal(y, x + 0.4, g(x, d) - 0.5, d + 0.1, t * 0.62, 0x8f6bff, lean - 0.35, k + 1, 0.16);
    }
  }
  // Rings of gold in the road.
  for (const r of [1.7, 2.5]) {
    const ring = [];
    for (let k = 0; k <= 28; k++) {
      const x = r * cos((k * PI) / 14), d = z - 0.6 + r * sin((k * PI) / 14);
      ring.push([x, g(x, d) + 0.05, d, 0.06]);
    }
    y.sweep(ring, brass, { tile: surface.gold, hint: [0, 1, 0] });
  }
  return { z, base };
}

const drawn = {
  harbour,
  'fallen bridge': fallenBridge,
  causeway,
  tree: fallenTree,
  slide,
  gate: barredGate,
  runes,
};

// Moving light: the seal of the Violet Reach, and what glows at the bottom of the chasm in the Ash March.
function radiance(clock, body, solid) {
  return new T.ShaderMaterial({
    transparent: !solid,
    depthWrite: solid,
    side: T.DoubleSide,
    fog: true,
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), clock, ripples: { value: ripples() } },
    vertexShader: `varying vec2 at;
      #include <fog_pars_vertex>
      void main(){
        at=uv; vec4 mvPosition=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 at; uniform float clock; uniform sampler2D ripples;
      #include <fog_pars_fragment>
      void main(){ ${body}
      #include <fog_fragment>
      }`,
  });
}
const seal = `
  vec2 q=at*vec2(6.4,5.2);
  float veil=texture2D(ripples,q*.16+vec2(0.,-clock*.06)).a;
  float net=texture2D(ripples,q*.21+vec2(clock*.015,-clock*.03)).b;
  float d=length((q-vec2(3.2,2.7))),ring=smoothstep(.09,.0,abs(d-1.75))+smoothstep(.05,.0,abs(d-1.45));
  float a=atan(q.y-2.7,q.x-3.2)+clock*.12,marks=step(.62,fract(a*2.5465))*smoothstep(.1,.0,abs(d-1.6));
  float edge=smoothstep(0.,.05,at.x)*smoothstep(1.,.95,at.x)*smoothstep(1.,.72,at.y);
  vec3 rgb=mix(vec3(.2,.06,.62),vec3(.78,.42,1.25),clamp(veil*.7+net*.6+ring+marks,0.,1.));
  gl_FragColor=vec4(rgb,edge*clamp(.22+.3*veil+.34*net+.7*ring+.6*marks+.35*smoothstep(.2,.0,at.y),0.,.92));`;
// Hot air trembles over the chasm.
const heat = `
  float rise=texture2D(ripples,vec2(at.x*3.,at.y*.35-clock*.05)).a;
  float lick=texture2D(ripples,vec2(at.x*7.,at.y*.8-clock*.11)).a;
  float glow=pow(max(0.,1.-at.y),.8)*(.45+.9*rise)*(.6+.8*lick);
  glow*=smoothstep(0.,.12,at.x)*smoothstep(1.,.88,at.x);
  gl_FragColor=vec4(mix(vec3(.9,.16,.03),vec3(1.7,.72,.14),glow),clamp(glow*1.15,0.,.85));`;
const melt = `
  float crust=texture2D(ripples,at*.09+vec2(clock*.004,0.)).a;
  float seams=texture2D(ripples,at*.14+vec2(clock*.007,.3)).b;
  float hot=clamp(seams*1.3+smoothstep(.52,.72,crust),0.,1.);
  vec3 rgb=mix(vec3(.035,.012,.016),mix(vec3(.75,.09,.01),vec3(2.1,.9,.16),hot),smoothstep(.12,.6,hot));
  gl_FragColor=vec4(rgb*(.92+.08*sin(clock*1.7)),1.);`;

// `lamps` is the list of everything the lamplighter tends.
export function closings(height, material, addPiece, clock, lamps) {
  ends.forEach((end, i) => {
    const y = new Yard(900 + i),
      [s, c] = [sin(end.yaw), cos(end.yaw)],
      g = (x, z) => height.land(end.x + c * x + s * z, end.z - s * x + c * z);
    let mark;
    y.at(end.x, 0, end.z, end.yaw, () => (mark = drawn[end.kind](y, g, palettes[end.zone], end)));
    addPiece(y.mesh(material), 190);
    lamps.push(...y.lights);
    if (mark) {
      const light = new T.Mesh(new T.PlaneGeometry(6.4, 5.2), radiance(clock, seal, false));
      light.position.set(end.x + s * mark.z, mark.base + 2.5, end.z + c * mark.z);
      light.rotation.y = end.yaw;
      addPiece(light, 190);
    }
    if (end.gorge) {
      const lava = new T.Mesh(new T.PlaneGeometry(120, 16).rotateX(-PI / 2), radiance(clock, melt, true)),
        { uv, position } = lava.geometry.attributes;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, position.getX(k), position.getZ(k));
      lava.position.set(end.x, g(0, 12) + 1.3, end.z - 13.5);
      addPiece(lava, 190);
      const air = new T.Mesh(new T.PlaneGeometry(70, 17), radiance(clock, heat, false));
      air.position.set(end.x, g(0, 12) + 9.6, end.z - 17.2);
      addPiece(air, 190);
    }
  });
}
