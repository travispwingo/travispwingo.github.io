import { tube, shell, piping, ease, mix, hash, rock, shard } from './carving.js';
import { paint } from './monsterpaint.js';
import { effigy, beat, stride, spike, skull, talons, pauldron, rag, bead } from './effigy.js';
import { ribcage, robe } from './undead.js';

const { plate, steel, gold, bone, banner, fur, ice, rune, leather } = paint;
const grave = 0x22b8ff;

// The monarch. Taller than a doorway, built around an open ribcage where a cold hearth still burns.
export function monarch(
  c,
  {
    iron = 0xb9bbdc,
    flame = grave,
    metal = gold,
    plates = plate,
    sail = banner,
    gilt = 0xffd98c,
    dye = 0x54308f,
    lining = 0xf0e4ff,
    frost,
    horn = { tile: bone, c: 0xcbb79c },
  } = {},
) {
  const wide = ['chest', 'arm+'];
  // For a colder king the frost climbs from the hems.
  const rimed = frost && (
    (col, x, y) => col.lerp(
      col.clone().setHex(frost), ease((1.25 - y) / 1.0)
    ).multiplyScalar(1 + 1.2 * ease((0.9 - y) / 0.8))
  );
  // Legs: stacked plate, flared knees and clawed sabatons.
  c.both((side) => {
    c.add(
      tube(
        [
          [0.25, 1.44, -0.02, 0.2, 0.22],
          [0.29, 1.15, 0.03, 0.18, 0.19],
          [0.3, 0.86, 0.05, 0.125, 0.13],
        ],
        { sides: 10, smooth: 2 },
      ),
      { side, tile: steel, c: 0x5d5f86, bone: ['hips', 'thigh+'] },
    );
    c.add(
      tube(
        [
          [0.3, 0.84, 0.03, 0.12, 0.13],
          [0.31, 0.6, -0.02, 0.15, 0.17],
          [0.31, 0.25, -0.03, 0.105, 0.115],
        ],
        { sides: 10, smooth: 2 },
      ),
      { side, tile: steel, c: 0x5d5f86, bone: ['thigh+', 'shin+'] },
    );
    const cuisse = (u, v) => {
      const a = 0.35 + u * 1.5,
        r = 0.225 - 0.03 * v;
      return [
        0.27 + 0.03 * v + Math.sin(a) * r,
        1.42 - 0.44 * v - 0.08 * (1 - u * u) * v,
        0.02 + Math.cos(a) * r * 1.05,
      ];
    };
    const greave = (u, v) => {
      const a = u * 2,
        r = 0.165 - 0.035 * v + 0.05 * (1 - v) ** 3;
      return [
        0.31 + Math.sin(a) * r,
        0.86 - 0.62 * v + 0.12 * (1 - Math.abs(u)) * (1 - v) ** 2,
        0.02 - 0.03 * v + Math.cos(a) * r * 1.12,
      ];
    };
    for (const [form, on] of [
      [cuisse, 'thigh+'],
      [greave, 'shin+'],
    ]) {
      c.add(shell(form, { nu: 10, nv: 6, thick: 0.02 }), { side, tile: plates, c: iron, bone: on });
      c.add(piping(form, 0.018, { nu: 10, nv: 6 }), { side, tile: metal, bone: on });
    }
    c.add(rock(21, [0.12, 0.15, 0.09], { cuts: 7, detail: 2 }), {
      side,
      tile: metal,
      tri: 2,
      bone: 'shin+',
      at: [0.31, 0.93, 0.2],
    });
    c.add(spike([0.31, 0.95, 0.24], [0.33, 1.12, 0.42], 0.055), { side, tile: bone, bone: 'shin+' });
    for (let i = 0; i < 4; i++) {
      const z = -0.1 + i * 0.12;
      const lame = (u, v) => [
        0.31 + Math.sin(u * 1.75) * (0.125 + 0.012 * i - 0.02 * (i === 3)),
        0.02 + Math.cos(u * 1.75) * (0.2 - 0.034 * i) + 0.03,
        z + v * 0.17 - 0.03 * u * u,
      ];
      c.add(shell(lame, { nu: 8, nv: 2, thick: 0.015 }), { side, tile: steel, c: 0x9496b8, bone: 'foot+' });
      c.add(piping(lame, 0.012, { nu: 8, hem: true }), { side, tile: metal, bone: 'foot+' });
    }
    for (let i = -1; i < 2; i++)
      c.add(spike([0.31 + i * 0.075, 0.07, 0.36], [0.31 + i * 0.1, 0.02, 0.6 - 0.04 * Math.abs(i)], 0.05), {
        side,
        tile: bone,
        bone: 'foot+',
      });
    // Tassets hang over the hips like the petals of a black flower.
    for (let i = 0; i < 3; i++) {
      const a = 0.55 + i * 0.82;
      const petal = (u, v) => {
        const r = 0.33 + 0.16 * v + 0.012 * i,
          w = (0.2 + 0.05 * v) * (v > 0.7 ? 1 - ((v - 0.7) / 0.3) ** 2 * 0.75 : 1);
        return [
          Math.sin(a) * r + Math.cos(a) * u * w,
          1.6 - 0.56 * v,
          Math.cos(a) * r * 0.86 - Math.sin(a) * u * w - 0.05 * u * u,
        ];
      };
      c.add(shell(petal, { nu: 6, nv: 7, thick: 0.022 }), { side, tile: plates, c: iron, bone: 'hips' });
      c.add(piping(petal, 0.018, { nu: 6, nv: 7 }), { side, tile: metal, bone: 'hips' });
    }
  });
  // Long war skirt behind the plates, and the crowned skull of a kingdom nobody remembers.
  robe(c, {
    top: 1.56,
    low: 0.2,
    flare: (v) => 0.3 + 0.24 * v,
    on: ['hips', 'skirt', 'hem'],
    tint: dye,
    folds: 9,
    points: 13,
    tatter: 0.42,
    open: 0.55,
    depth: 0.12,
    hem: frost,
  });
  const tabard = (u, v) => [
    u * (0.17 + 0.07 * v),
    1.52 - 1.12 * v + 0.2 * (Math.abs(u) - 1) * v ** 4 + 0.1 * v * rag(u, 5, 3),
    0.33 + 0.14 * v + 0.02 * Math.cos(u * 7) * v,
  ];
  const flutter = (p) => 0.045 * Math.max(0, 1.5 - p.y) ** 2;
  c.add(shell(tabard, { nu: 10, nv: 9 }), {
    tile: sail,
    c: sail === banner ? 0xffffff : lining,
    dye: rimed,
    bone: ['hips', 'skirt', 'hem'],
    soft: 0.3,
    sway: flutter,
  });
  c.add(
    piping((u, v) => tabard(u < 0 ? -1 : 1, v), 0.02, { nu: 1, nv: 9 }),
    { tile: metal, bone: ['hips', 'skirt', 'hem'], soft: 0.3, sway: flutter },
  );
  c.add(
    tube(
      Array.from({ length: 21 }, (_, i) => [
        Math.sin(i * 0.31416) * 0.36,
        1.58,
        Math.cos(i * 0.31416) * 0.3,
        0.035,
        0.085,
      ]),
      { sides: 6, ref: [0, 1, 0] },
    ),
    { tile: leather, bone: 'hips' },
  );
  c.add(
    tube(
      Array.from({ length: 21 }, (_, i) => [
        Math.sin(i * 0.31416) * 0.375,
        1.66,
        Math.cos(i * 0.31416) * 0.315,
        0.022,
      ]),
      { sides: 5, ref: [0, 1, 0] },
    ),
    { tile: metal, bone: 'hips' },
  );
  c.add(rock(8, [0.17, 0.16, 0.07], { cuts: 9, detail: 2 }), {
    tile: metal,
    tri: 2,
    bone: 'hips',
    at: [0, 1.57, 0.33],
  });
  skull(c, { at: [0, 1.6, 0.35], size: 0.44, bone: 'hips', jaw: null, tint: gilt, teeth: false });
  // Ribs, and the hearth caged inside them.
  ribcage(c, { at: [0, 1.72, 0.0], size: 1.42, pairs: 5 });
  c.add(shard(3, 0.13, 0.42), { tile: ice, c: flame, glow: 1.7, bone: 'chest', at: [0, 1.86, 0.0] });
  c.add(shard(9, 0.08, 0.26), {
    tile: ice,
    c: flame,
    glow: 1.5,
    bone: 'chest',
    at: [0.09, 1.84, 0.03],
    turn: [0.2, 0, -0.5],
  });
  c.add(shard(14, 0.08, 0.24), {
    tile: ice,
    c: flame,
    glow: 1.5,
    bone: 'chest',
    at: [-0.09, 1.84, 0.03],
    turn: [0.2, 0, 0.5],
  });
  c.spark(0, 'chest', [0, 2.03, 0.02], 0.42, 0x135c8c);
  for (let i = 0; i < 6; i++)
    c.spark(1, 'chest', [(hash(i) - 0.5) * 0.2, 1.98, 0.1], 0.2, flame, {
      rise: 0.55,
      rate: 0.8,
      seed: i + 60,
    });
  c.both((side) => {
    // Two halves of a breastplate, forced apart by what grew between them.
    const breast = (u, v) => {
      const a = 1.2 + u * 0.88,
        r = mix(0.52, 0.4, v) + 0.05 * Math.sin(v * 3.1);
      return [Math.sin(a) * r, 2.42 - 0.72 * v - 0.12 * Math.cos(a) * v, Math.cos(a) * r * 0.86 + 0.02];
    };
    c.add(shell(breast, { nu: 9, nv: 7, thick: 0.035 }), { side, tile: plates, c: 0xffffff, bone: 'chest' });
    c.add(piping(breast, 0.028, { nu: 9, nv: 7 }), { side, tile: metal, bone: 'chest' });
    const back = (u, v) => {
      const a = 2.6 + u * 0.56,
        r = mix(0.5, 0.38, v);
      return [Math.sin(a) * r, 2.42 - 0.75 * v, Math.cos(a) * r * 0.8];
    };
    c.add(shell(back, { nu: 5, nv: 5 }), { side, tile: plates, c: iron, bone: 'chest' });
    // Arms: mail over bone, then flared gauntlets.
    c.add(
      tube(
        [
          [0.64, 2.4, -0.04, 0.15],
          [0.74, 2.12, -0.05, 0.135],
          [0.83, 1.84, -0.05, 0.105],
          [0.86, 1.6, 0, 0.1],
          [0.9, 1.36, 0.06, 0.075],
        ],
        { sides: 9, smooth: 2 },
      ),
      { side, tile: steel, c: 0x5d5f86, bone: ['arm+', 'fore+'] },
    );
    const gauntlet = (u, v) => {
      const a = Math.PI / 2 + u * 2.5,
        r = mix(0.2, 0.115, v) + 0.03 * (1 - v) ** 4;
      return [
        0.835 + 0.06 * v + Math.sin(a) * r,
        1.92 - 0.54 * v + 0.13 * (1 - Math.abs(u)) * (1 - v) ** 2,
        -0.03 + 0.09 * v + Math.cos(a) * r,
      ];
    };
    c.add(shell(gauntlet, { nu: 12, nv: 6, thick: 0.02 }), { side, tile: plates, c: iron, bone: 'fore+' });
    c.add(piping(gauntlet, 0.018, { nu: 12, nv: 6 }), { side, tile: metal, bone: 'fore+' });
    for (let i = 0; i < 3; i++)
      c.add(
        spike(
          [1.0 - i * 0.02, 1.82 - i * 0.16, -0.05 + i * 0.03],
          [1.24 - i * 0.05, 1.96 - i * 0.16, -0.12 + i * 0.03],
          0.05,
        ),
        { side, tile: bone, bone: 'fore+' },
      );
    talons(c, {
      side,
      bone: 'hand+',
      at: [0.9, 1.31, 0.09],
      size: 1.45,
      curl: side < 0 ? 0.92 : 0.3,
      nail: 0x2a2436,
    });
    pauldron(c, {
      side,
      bone: wide,
      at: [0.63, 2.46, -0.03],
      r: 0.47,
      lames: 4,
      tile: plates,
      tint: 0xffffff,
      tilt: -0.22,
      pipe: 0.026,
      trimTile: metal,
      flare: 0.16,
    });
    // A golden mask on each shoulder, horned like a crescent moon.
    skull(c, {
      at: [side * 0.86, 2.76, 0.16],
      size: 0.55,
      bone: side > 0 ? 'arm+' : 'arm-',
      jaw: null,
      tint: gilt,
      eye: flame,
      halo: 0.2,
      teeth: false,
    });
    for (const [z, h, w] of [
      [0.14, 0.62, 0.075],
      [-0.12, 0.8, 0.085],
      [-0.34, 0.56, 0.07],
    ])
      c.add(
        tube(
          [
            [0.86, 2.76, z, w],
            [1.1, 2.86, z * 1.25, w * 0.95],
            [1.27, 2.86 + h * 0.5, z * 1.4, w * 0.66],
            [1.18, 2.86 + h, z * 1.3, 0],
          ],
          { sides: 7, smooth: 3 },
        ),
        { ...horn, side, bone: wide },
      );
    // Tall wing collar behind the skull.
    const collar = (u, v) => {
      const a = 2.35 + u * 0.72,
        r = 0.3 + 0.2 * (1 - v);
      return [
        Math.sin(a) * r,
        2.42 + 0.62 * (1 - v) * (0.72 + 0.28 * Math.cos(u * 6.2)),
        Math.cos(a) * r * 0.9 - 0.06,
      ];
    };
    c.add(shell(collar, { nu: 8, nv: 4, thick: 0.024 }), { side, tile: plates, c: iron, bone: 'chest' });
    c.add(piping(collar, 0.02, { nu: 8, nv: 4 }), { side, tile: metal, bone: 'chest' });
  });
  c.add(
    tube(
      [
        [0, 2.36, -0.14, 0.075],
        [0, 2.62, -0.04, 0.08],
      ],
      { sides: 7 },
    ),
    { tile: bone, bone: ['chest', 'head'] },
  );
  // Ruff of winter fur over the shoulders, then the cape.
  for (let i = 0; i < 44; i++) {
    const ring = i % 2,
      a = Math.PI + ((i / 43) * 2 - 1) * 2.35 + 0.09 * (hash(i + 7) - 0.5),
      r = 0.36 + 0.17 * ring + 0.05 * hash(i + 3),
      [s, k] = [Math.sin(a), Math.cos(a)],
      len = 0.28 + 0.26 * hash(i);
    c.add(
      tube(
        [
          [s * r * 1.15, 2.5 - ring * 0.08, k * r * 0.86 - 0.03, 0.1, 0.055, 0.45],
          [s * (r + 0.13) * 1.15, 2.49 - ring * 0.1, k * (r + 0.13) * 0.86 - 0.03, 0.12, 0.06, 1],
          [
            s * (r + 0.2) * 1.15,
            2.44 - ring * 0.08 - len * 0.62,
            k * (r + 0.2) * 0.86 - 0.04,
            0.075,
            0.035,
            1.05,
          ],
          [s * (r + 0.16) * 1.15, 2.42 - ring * 0.08 - len, k * (r + 0.16) * 0.86 - 0.05, 0, 0, 1.3],
        ],
        { sides: 6, smooth: 1, ref: [s, 0.2, k] },
      ),
      { tile: fur, c: i % 3 ? 0xe6e2f2 : 0xb7b0cf, bone: 'chest', uv: [0.7, 2.2] },
    );
  }
  const cape = (u, v) => {
    const w = 0.5 + 0.62 * v ** 0.8,
      fold = 0.075 * v * Math.cos(u * 13);
    return [
      -u * w,
      2.42 - 2.3 * v + 0.42 * v ** 3 * rag(u, 9, 4),
      -0.36 - 0.42 * v - 0.12 * Math.cos(u * 1.5) * (0.4 + v) + fold,
    ];
  };
  const billow = (p) => 0.06 * Math.max(0, (2.3 - p.y) / 2) ** 2;
  const capeBones = ['chest', 'cape', 'train'];
  c.add(shell(cape, { nu: 30, nv: 13 }), {
    tile: sail,
    c: lining,
    bone: capeBones,
    soft: 0.45,
    sway: billow,
    dye: rimed,
  });
  c.both((side) =>
    c.add(
      piping((u, v) => cape(side * (0.985 + 0.015 * u), v), 0.026, { nu: 1, nv: 13 }),
      { tile: metal, bone: capeBones, soft: 0.45, sway: billow },
    ),
  );
  // The head: a long-dead face and white hair.
  skull(c, { at: [0, 2.92, 0.06], size: 1.18, eye: flame, halo: 0.2, glow: 2.4, fine: 0.036 });
  for (let i = 0; i < 13; i++) {
    const a = Math.PI + (i - 6) * 0.29,
      [s, k] = [Math.sin(a), Math.cos(a)];
    c.add(
      tube(
        [
          [s * 0.2, 3.02, k * 0.22 + 0.02, 0.055, 0.03],
          [s * 0.3, 2.86, k * 0.3, 0.06, 0.03],
          [s * 0.36, 2.5, k * 0.36 + 0.03, 0.05, 0.022],
          [s * 0.34 + 0.05 * Math.sin(i * 3), 2.12 + 0.13 * hash(i), k * 0.42 + 0.05, 0, 0],
        ],
        { sides: 5, smooth: 2, ref: [s, 0, k] },
      ),
      { tile: fur, c: 0xe4ecff, bone: ['head'], uv: [0.6, 1.6], sway: (p) => 0.02 * Math.max(0, 2.9 - p.y) },
    );
  }
  // Crownfire gathers in the free hand.
  for (let i = 0; i < 6; i++)
    c.spark(1, 'spell', [0.86 + (hash(i) - 0.5) * 0.18, 1.0, 0.2], 0.26, flame, {
      rise: 0.6,
      rate: 1.3,
      seed: i + 140,
    });
  c.spark(0, 'spell', [0.86, 1.05, 0.2], 0.7, 0x2f9fd8);
  for (let i = 0; i < 9; i++)
    c.spark(2, 'root', [Math.sin(i * 2.4) * 0.7, 0.12, Math.cos(i * 2.4) * 0.6 - 0.2], 0.6, 0x3a6cc0, {
      rise: 0.14,
      rate: 0.2,
      seed: i + 170,
    });
}
// A band of twelve spires, every second one alight.
function burningCrown(c) {
  const band = Array.from({ length: 21 }, (_, i) => [
    Math.sin(i * 0.31416) * 0.275,
    3.09 + 0.05 * Math.cos(i * 0.31416),
    Math.cos(i * 0.31416) * 0.315 + 0.02,
    0.03,
    0.075,
  ]);
  c.add(tube(band, { sides: 6, ref: [0, 1, 0] }), { tile: gold, bone: 'head' });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2,
      [s, k] = [Math.sin(a), Math.cos(a)],
      tall = i % 2 ? 0.36 : i === 0 ? 0.98 : 0.72 - 0.16 * (k < -0.4),
      y = 3.12 + 0.05 * k,
      r = i % 2 ? 0.045 : 0.066;
    const p = (up, out, w) => [s * (0.275 + out), y + up * tall, k * (0.315 + out) + 0.02, w, w];
    // Each spire has a flared base, a collar and a needle.
    c.add(
      tube(
        [
          p(0, 0, r * 1.3),
          p(0.18, 0.015, r * 0.85),
          p(0.4, 0.035, r * 0.75),
          p(0.44, 0.038, r * 1.35),
          p(0.5, 0.042, r * 1.2),
          p(0.62, 0.06, r * 0.6),
          p(1, 0.12, 0),
        ],
        { sides: 6 },
      ),
      { tile: gold, bone: 'head' },
    );
    if (i % 2 === 0) {
      c.add(bead(0.04), {
        tile: ice,
        c: grave,
        glow: 1.6,
        bone: 'head',
        at: [s * 0.31, y + 0.01, k * 0.35 + 0.02],
      });
      c.spark(1, 'head', [s * 0.2, y + 0.12, k * 0.23], 0.2, grave, { rise: 0.6, rate: 0.75, seed: i + 80 });
      c.spark(1, 'head', [s * 0.1, y + 0.12, k * 0.1], 0.26, grave, { rise: 0.75, rate: 0.7, seed: i + 95 });
    }
  }
  c.spark(0, 'head', [0, 3.4, 0], 0.85, 0x17608f);
}
function runeSword(c) {
  // Greatsword: a slab of black iron lettered in cold fire, winged guard, skull pommel.
  const [x, y, z] = [-0.86, 1.13, 0.16];
  const sword = { bone: 'hand-', at: [x, y, z] };
  const edge = (u, v) => {
    const barb = v > 0.06 && v < 0.2 ? 0.55 * (1 - Math.abs((v - 0.13) / 0.07)) : 0,
      tip = v > 0.84 ? 1 - ((v - 0.84) / 0.16) ** 1.4 : 1;
    return [
      0.05 * (1 - u * u) * (0.3 + 0.7 * tip) + 0.003,
      u * 0.21 * (1 + barb + 0.12 * Math.sin(v * 9)) * tip,
      0.26 + v * 2.15,
    ];
  };
  for (const s of [1, -1]) c.add(shell(edge, { nu: 6, nv: 24 }), { ...sword, tile: rune, size: [-s, 1, 1] });
  c.add(
    tube(
      [
        [0, 0, -0.42, 0.034],
        [0, 0, -0.3, 0.042],
        [0, 0, 0.2, 0.038],
      ],
      { sides: 7, ref: [0, 1, 0] },
    ),
    { ...sword, tile: leather },
  );
  c.both((s) => {
    c.add(
      tube(
        [
          [0, 0, 0.2, 0.06, 0.07],
          [0, s * 0.18, 0.2, 0.05, 0.062],
          [0, s * 0.36, 0.3, 0.036, 0.05],
          [0, s * 0.42, 0.5, 0, 0],
        ],
        { sides: 6, smooth: 2, ref: [1, 0, 0] },
      ),
      { ...sword, tile: gold },
    );
    c.add(
      tube(
        [
          [0, s * 0.1, 0.22, 0.03],
          [0, s * 0.24, 0.36, 0.028],
          [0, s * 0.23, 0.56, 0],
        ],
        { sides: 5, smooth: 2, ref: [1, 0, 0] },
      ),
      { ...sword, tile: gold },
    );
  });
  c.add(bead(0.075), { ...sword, at: [x, y, z + 0.24], tile: ice, c: grave, glow: 1.6 });
  skull(c, { at: [x, y, z - 0.5], size: 0.36, bone: 'hand-', jaw: null, tint: 0xffd98c, teeth: false });
  for (let i = 0; i < 7; i++)
    c.spark(2, 'hand-', [x, y, z + 0.5 + i * 0.28], 0.28, 0x2f9fd8, {
      rise: -0.35,
      rate: 0.35,
      seed: i + 120,
    });
  c.spark(0, 'hand-', [x, y, z + 0.24], 0.4, 0x1f8fc8);
}
export const king = {
  height: 4.05,
  finish: { ground: 0.66 },
  joints: {
    root: [null, 0, 0, 0],
    hips: ['root', 0, 1.5, 0],
    chest: ['hips', 0, 1.76, -0.02],
    head: ['chest', 0, 2.62, 0],
    jaw: ['head', 0, 2.84, 0.06],
    'arm+': ['chest', 0.64, 2.42, -0.04],
    'fore+': ['arm+', 0.83, 1.86, -0.05],
    'hand+': ['fore+', 0.9, 1.34, 0.08],
    'arm-': ['chest', -0.64, 2.42, -0.04],
    'fore-': ['arm-', -0.83, 1.86, -0.05],
    'hand-': ['fore-', -0.9, 1.34, 0.08],
    'thigh+': ['hips', 0.26, 1.44, 0],
    'shin+': ['thigh+', 0.3, 0.86, 0.04],
    'foot+': ['shin+', 0.31, 0.18, -0.02],
    'thigh-': ['hips', -0.26, 1.44, 0],
    'shin-': ['thigh-', -0.3, 0.86, 0.04],
    'foot-': ['shin-', -0.31, 0.18, -0.02],
    skirt: ['hips', 0, 1.05, 0],
    hem: ['skirt', 0, 0.6, 0],
    cape: ['chest', 0, 1.7, -0.5],
    train: ['cape', 0, 0.95, -0.65],
    spell: ['hand+', 0.86, 1.02, 0.2],
  },
  act({ b, t, walk, cast, since, fall, still }) {
    const g = stride(b, t, walk, { pace: 6.2, long: 0.46 }),
      breath = Math.sin(t * 1.35);
    const lift = beat(since, [0.13, 1], [0.24, 0], [0.5, 0]),
      sweep = beat(since - 0.1, [0.13, 1], [0.25, 0.9], [0.46, 0]);
    b.root.position.y = 0.045 * Math.abs(Math.cos(g)) * walk;
    b.hips.rotation.y = 0.1 * Math.sin(g) * walk - 0.18 * lift + 0.28 * sweep;
    b.chest.rotation.set(
      0.05 + 0.018 * breath + 0.06 * walk - 0.2 * lift + 0.32 * sweep - 0.16 * cast,
      0.12 * still - 0.12 * Math.sin(g) * walk - 0.35 * lift + 0.45 * sweep,
      0.012 * breath,
    );
    b.head.rotation.set(
      0.06 - 0.02 * breath + 0.1 * cast - 0.15 * sweep,
      -0.12 * still + 0.12 * Math.sin(t * 0.5) * still,
      0.04 * Math.sin(t * 0.8),
    );
    b.jaw.rotation.x = 0.05 + 0.35 * cast * (0.8 + 0.2 * Math.sin(t * 11)) + 0.45 * sweep;
    b['thigh+'].rotation.x -= 0.14 * still;
    b['shin+'].rotation.x += 0.12 * still;
    b['thigh+'].rotation.z += 0.12;
    b['thigh-'].rotation.z -= 0.12;
    // The sword rests low and outward, climbs overhead, then falls through the target.
    b['arm-'].rotation.set(
      -0.2 + 0.14 * Math.sin(g) * walk - 2.5 * lift - 1.0 * sweep - 0.35 * cast,
      -0.15 + 0.5 * sweep,
      -0.34 - 0.25 * lift,
    );
    b['fore-'].rotation.set(-0.45 - 0.02 * breath - 0.5 * lift + 0.25 * sweep, 0, 0.1);
    b['hand-'].rotation.set(
      0.98 - 0.9 * lift - 0.1 * sweep - 0.1 * walk,
      0.35 * still,
      1.05 * (1 - Math.max(lift, sweep)),
    );
    b['arm+'].rotation.set(
      -0.1 - 0.2 * Math.sin(g) * walk - 1.35 * cast - 0.2 * sweep,
      0,
      0.4 + 0.02 * breath + 0.12 * cast,
    );
    b['fore+'].rotation.set(-0.62 - 0.03 * breath - 0.45 * cast, 0, -0.35);
    b['hand+'].rotation.set(0.1 - 0.9 * cast, 0, 0.05 * Math.sin(t * 1.9));
    b.spell.scale.setScalar(Math.max(0.001, cast));
    b.skirt.rotation.x = 0.1 * walk;
    b.hem.rotation.set(0.12 * walk + 0.03 * breath, 0, 0.05 * Math.sin(g) * walk);
    b.cape.rotation.set(
      0.05 + 0.03 * Math.sin(t * 1.2) + 0.24 * walk - 0.1 * sweep,
      0,
      0.02 * Math.sin(t * 0.9) + 0.03 * Math.sin(g) * walk,
    );
    b.train.rotation.set(
      0.06 * Math.sin(t * 1.2 - 0.8) + 0.2 * walk + 0.2 * sweep,
      0,
      0.04 * Math.sin(t * 0.9 - 0.8),
    );
    if (fall) {
      // A king kneels before he burns.
      const k = ease(fall / 0.55),
        end = ease((fall - 0.45) / 0.55);
      b.root.position.y -= 0.74 * k + 0.4 * end;
      b['thigh+'].rotation.x -= 1.35 * k;
      b['shin+'].rotation.x += 1.4 * k;
      b['thigh-'].rotation.x += 0.3 * k;
      b['shin-'].rotation.x += 1.5 * k;
      b.chest.rotation.x += 0.45 * k + 0.3 * end;
      b.head.rotation.x += 0.4 * k;
      b['arm-'].rotation.x -= 0.4 * k;
      b['arm+'].rotation.x += 0.2 * k;
      b.cape.rotation.x += 0.3 * k;
    }
  },
};
export const BarrowKing = effigy({
  ...king,
  accent: () => 0x2ff0b0,
  sculpt(c) {
    monarch(c);
    burningCrown(c);
    runeSword(c);
  },
});
