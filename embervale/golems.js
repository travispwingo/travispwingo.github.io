import { tube, shell, piping, ease, hash, rock, shard } from './carving.js';
import { paint } from './monsterpaint.js';
import { effigy, beat, stride, bead } from './effigy.js';

const { plate, gold, bone, rock: stone, magma, ice, rust, steel } = paint;

// Three quarries: violet geodes in the Reach, slag and black glass in the Forge, and Slagheart, who is a furnace.
const quarries = {
  geode: {
    rock: stone, slate: 0xf0e6ff, dull: 0xcfc4e4, lit: 0xa040ff, gem: [ice, 0xa040ff, 1], halo: 0x7a2fd0,
    eye: 0xf0c8ff, glare: 0xb860ff, dust: 0xd8a0ff, band: [plate, gold],
  },
  forge: {
    rock: magma, slate: 0xb8a8a8, dull: 0x8a7c80, lit: 0xff7a1c, gem: [magma, 0x6a5a64, 0.05], halo: 0xc0400a,
    eye: 0xffe0a0, glare: 0xff7a1c, dust: 0xffb050, band: [rust, steel],
  },
};
quarries.slagheart = { ...quarries.forge, slate: 0x8a7a7e, dull: 0x6a5e64, halo: 0xff5a10 };
function golem(c, kind) {
  const { rock: grain, slate, dull, lit, gem: glass, halo, eye, glare, dust, band: iron } = quarries[kind],
    furnace = kind === 'slagheart';
  // Each boulder has a slightly different stone, all cut by the same hand.
  const put = (seed, at, size, on, turn = [0, 0, 0], side = 1, tint = slate) =>
    c.add(rock(seed, size, { detail: Math.max(...size) > 0.5 ? 3 : 2, cuts: 12, deep: 0.6 }), {
      side,
      tile: grain,
      tri: grain === magma ? 0.5 : 0.75,
      c: tint,
      bone: on,
      at,
      turn,
    });
  const gem = (seed, at, r, h, on, turn, side = 1, glow = 0.55) =>
    c.add(
      shard(seed, r, h), { side, tile: glass[0], c: glass[1], glow: glow * glass[2], bone: on, at, turn }
    );
  put(2, [0, 0.98, 0], [0.5, 0.32, 0.4], 'hips');
  put(11, [0, 1.72, -0.16], [0.82, 0.66, 0.52], 'chest');
  // Core: a glowing seam of crystal where the pieces should have fallen apart.
  c.add(rock(5, [0.4, 0.42, 0.34], { detail: 2, cuts: 8 }), {
    tile: ice,
    c: lit,
    glow: 0.5,
    tri: 1.4,
    bone: ['hips', 'chest'],
    at: [0, 1.32, 0],
  });
  c.both((side) => {
    // The split chest, opened like a geode around its heart.
    put(23, [0.47, 1.9, 0.27], [0.36, 0.36, 0.27], 'chest', [0, 0.35, -0.2], side);
    put(29, [0.42, 1.42, 0.27], [0.28, 0.24, 0.24], 'chest', [0, 0.3, 0.25], side);
    put(37, [0.96, 2.14, -0.04], [0.46, 0.4, 0.46], 'chest', [0, 0.2, -0.3], side);
    gem(3, [0.95, 2.4, -0.1], 0.13, 0.72, 'chest', [-0.2, 0, -0.42], side);
    gem(8, [1.14, 2.32, 0.06], 0.1, 0.5, 'chest', [0.15, 0, -0.85], side);
    gem(13, [0.76, 2.42, -0.16], 0.085, 0.42, 'chest', [-0.35, 0, -0.1], side);
    c.add(rock(6, [0.17, 0.3, 0.17], { detail: 1, cuts: 8 }), {
      side,
      tile: ice,
      c: lit,
      glow: 0.6,
      tri: 1.6,
      bone: 'arm+',
      at: [1.13, 1.72, 0],
    });
    put(41, [1.14, 1.72, 0.0], [0.24, 0.24, 0.25], 'arm+', [0, 0.4, 0.2], side);
    c.add(rock(7, [0.17, 0.2, 0.17], { detail: 1, cuts: 8 }), {
      side,
      tile: ice,
      c: lit,
      glow: 0.6,
      tri: 1.6,
      bone: ['arm+', 'fore+'],
      at: [1.22, 1.44, 0.03],
    });
    put(43, [1.29, 1.1, 0.1], [0.4, 0.42, 0.42], 'fore+', [0.1, 0.3, 0.05], side);
    put(47, [1.33, 0.56, 0.2], [0.35, 0.27, 0.37], 'hand+', [0, 0.1, 0.1], side, dull);
    for (let i = 0; i < 4; i++)
      c.add(rock(i + 50, [0.095, 0.17, 0.11], { detail: 1, cuts: 9 }), {
        side,
        tile: grain,
        tri: 1.2,
        c: dull,
        bone: 'hand+',
        at: [1.27 - 0.01 * i, 0.36, 0.02 + i * 0.145],
        turn: [0.1, 0, 0.35],
      });
    c.add(rock(57, [0.11, 0.19, 0.12], { detail: 1, cuts: 9 }), {
      side,
      tile: grain,
      tri: 1.2,
      c: dull,
      bone: 'hand+',
      at: [1.0, 0.5, 0.36],
      turn: [0.6, 0, 0.7],
    });
    // Dwarf-made bands hold the forearms together.
    for (const [y, r] of [
      [1.24, 0.315],
      [0.95, 0.315],
    ]) {
      const band = (u, v) => {
        const a = Math.PI / 2 + u * Math.PI,
          k = r + 0.02 * Math.sin(v * 3.1);
        return [1.29 + Math.sin(a) * k, y + 0.06 - 0.12 * v, 0.1 + Math.cos(a) * k * 1.04];
      };
      c.add(shell(band, { nu: 18, nv: 2, repeat: [3, 0.4] }), { side, tile: iron[0], bone: 'fore+' });
      for (const v of [0, 1])
        c.add(
          piping((u) => band(u, v), 0.02, { nu: 18, hem: true, sides: 4 }),
          { side, tile: iron[1], bone: 'fore+' },
        );
    }
    gem(19, [1.5, 1.14, 0.02], 0.09, 0.44, 'fore+', [0, 0, -1.15], side);
    gem(20, [1.48, 0.98, -0.14], 0.07, 0.32, 'fore+', [-0.5, 0, -1.3], side);
    put(61, [0.38, 0.68, 0.02], [0.29, 0.3, 0.31], 'thigh+', [0, 0.3, 0], side);
    c.add(rock(9, [0.17, 0.16, 0.17], { detail: 1, cuts: 8 }), {
      side,
      tile: ice,
      c: lit,
      glow: 0.6,
      tri: 1.6,
      bone: 'thigh+',
      at: [0.41, 0.44, 0.03],
    });
    put(67, [0.44, 0.2, 0.1], [0.36, 0.24, 0.43], 'shin+', [0, -0.1, 0], side, dull);
    put(71, [0.26, 0.98, 0.3], [0.16, 0.17, 0.13], 'hips', [0.2, 0.2, 0.3], side);
  });
  if (furnace) stokehole(c);
  else {
    gem(1, [0, 1.62, 0.16], 0.14, 0.52, 'chest', [1.25, 0, 0], 1, 0.95);
    gem(4, [0.15, 1.72, 0.18], 0.09, 0.36, 'chest', [1.1, 0, -0.55], 1, 0.85);
    gem(6, [-0.15, 1.7, 0.18], 0.09, 0.38, 'chest', [1.1, 0, 0.55], 1, 0.85);
    gem(9, [0.06, 1.5, 0.2], 0.08, 0.3, 'chest', [1.7, 0, -0.3], 1, 0.85);
    gem(14, [-0.09, 1.9, 0.12], 0.07, 0.34, 'chest', [0.75, 0, 0.2], 1, 0.85);
    c.spark(0, 'chest', [0, 1.68, 0.55], 0.75, halo);
  }
  // A ridge of crystal down the back. Slagheart's stacks stand there instead.
  for (const [i, x, y, h] of furnace ? [] : [
    [0, 0.1, 2.12, 0.85],
    [1, -0.28, 2.0, 0.62],
    [2, 0.36, 1.92, 0.58],
    [3, -0.05, 1.7, 0.6],
    [4, -0.42, 1.68, 0.4],
  ])
    gem(i * 9 + 2, [x, y, -0.45], 0.14 - i * 0.012, h, 'chest', [-0.55 - 0.18 * i, 0, -x * 0.9]);
  // Small, low-set head: a jutting brow over two sparks, and an anvil of a jaw.
  put(73, [0, 2.3, 0.3], [0.26, 0.24, 0.27], 'head');
  put(79, [0, 2.36, 0.46], [0.27, 0.09, 0.15], 'head', [0.25, 0, 0], 1, dull);
  put(83, [0, 2.1, 0.42], [0.21, 0.12, 0.2], 'head', [-0.1, 0, 0], 1, dull);
  if (!furnace) gem(17, [0, 2.46, 0.24], 0.085, 0.4, 'head', [-0.4, 0, 0]);
  if (!furnace) gem(18, [0.13, 2.43, 0.2], 0.06, 0.26, 'head', [-0.45, 0, -0.4]);
  if (!furnace) gem(21, [-0.13, 2.43, 0.2], 0.06, 0.28, 'head', [-0.45, 0, 0.4]);
  for (const s of [1, -1]) {
    c.add(bead(0.042), {
      tile: bone,
      c: eye,
      glow: 2.6,
      bone: 'head',
      at: [s * 0.105, 2.25, 0.55],
      size: [1.4, 0.75, 0.8],
    });
    c.spark(0, 'head', [s * 0.105, 2.25, 0.6], 0.2, glare);
  }
  for (let i = 0; i < 9; i++)
    c.spark(4, 'chest', [Math.sin(i * 2.4) * 0.9, 1.1 + hash(i), Math.cos(i * 2.4) * 0.6], 0.04, dust, {
      rise: 0.9,
      rate: 0.35,
      seed: i + 5,
    });
  for (let i = 0; i < 9; i++)
    c.spark(4, 'spell', [Math.sin(i * 2.4) * 0.9, 0.05, Math.cos(i * 2.4) * 0.9], 0.08, glare, {
      rise: 2.2,
      rate: 1.1,
      seed: i + 25,
    });
}
// Slagheart was built around a forge that never went out: a barred mouth, two stacks and a pair of molten horns.
function stokehole(c) {
  c.add(rock(5, [0.33, 0.36, 0.13], { detail: 2, cuts: 6 }), {
    tile: magma,
    c: 0xffc080,
    glow: 1.7,
    tri: 1.1,
    bone: 'chest',
    at: [0, 1.66, 0.31],
  });
  const arch = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return [Math.sin(a) * 0.35, 1.66 + Math.cos(a) * 0.38, 0.46, 0.055, 0.07];
  });
  c.add(tube(arch, { sides: 6 }), { tile: rust, c: 0x9a8a8a, bone: 'chest' });
  for (let i = -2; i <= 2; i++) {
    const h = 0.36 * Math.sqrt(1 - (i / 3) ** 2);
    c.add(
      tube(
        [
          [i * 0.115, 1.66 - h, 0.47, 0.022], [i * 0.115, 1.66, 0.52, 0.026],
          [i * 0.115, 1.66 + h, 0.47, 0.022],
        ],
        { sides: 4 }
      ),
      { tile: steel, c: 0x4a3c40, bone: 'chest' }
    );
  }
  for (let i = 0; i < 8; i++)
    c.spark(1, 'chest', [
      (hash(i) - 0.5) * 0.42, 1.5 + 0.14 * hash(i + 4), 0.44,
    ], 0.2, i % 3 ? 0xff6a12 : 0xffa030, {
      rise: 0.5,
      rate: 0.9,
      seed: i + 70,
    });
  c.spark(0, 'chest', [0, 1.66, 0.6], 0.8, 0xff5a10);
  c.both((side) => {
    c.add(
      tube(
        [
          [0.36, 1.9, -0.46, 0.2],
          [0.42, 2.4, -0.6, 0.16],
          [0.46, 2.88, -0.7, 0.18],
          [0.46, 2.94, -0.71, 0.22],
          [0.47, 3.02, -0.73, 0.22],
          [0.47, 3.02, -0.73, 0.14],
        ],
        { sides: 10 },
      ),
      { side, tile: rust, c: 0xa89890, bone: 'chest' },
    );
    c.add(
      bead(0.13),
      { side, tile: magma, c: 0xffb060, glow: 1.8, bone: 'chest', at: [0.47, 3.0, -0.73], size: [1, 0.35, 1] }
    );
    for (let i = 0; i < 4; i++)
      c.spark(
        2, 'chest', [side * 0.47, 3.05, -0.75], 0.34, 0x4a3a3a,
        { rise: 1.5, rate: 0.35, seed: i + side * 3 + 90 }
      );
    for (let i = 0; i < 3; i++)
      c.spark(
        1, 'chest', [side * 0.47, 3.02, -0.73], 0.2, 0xff7a1c,
        { rise: 0.45, rate: 1, seed: i + side * 5 + 40 }
      );
    // Horns run from black at the brow to white heat at the point.
    c.add(
      tube(
        [
          [0.16, 2.4, 0.3, 0.12],
          [0.46, 2.5, 0.3, 0.13],
          [0.72, 2.74, 0.42, 0.095],
          [0.76, 3.04, 0.62, 0.05],
          [0.66, 3.26, 0.78, 0],
        ],
        { sides: 8, smooth: 2, grain: 0.7 },
      ),
      {
        side,
        tile: magma,
        c: 0x9a8078,
        bone: 'head',
        glow: (p) => 1.9 * ease((p.y - 2.62) / 0.5),
        dye: (col, x, y) => col.lerp(col.clone().setHex(0xffc060), ease((y - 2.6) / 0.5)),
      },
    );
    c.spark(0, 'head', [side * 0.7, 3.12, 0.7], 0.3, 0xff7a1c);
  });
}
const hewn = (kind, burn) => effigy({
  burn,
  height: 3,
  joints: {
    root: [null, 0, 0, 0],
    hips: ['root', 0, 0.95, 0],
    chest: ['hips', 0, 1.3, 0],
    head: ['chest', 0, 2.14, 0.22],
    'arm+': ['chest', 0.96, 2.08, 0],
    'fore+': ['arm+', 1.22, 1.44, 0.04],
    'hand+': ['fore+', 1.32, 0.76, 0.14],
    'arm-': ['chest', -0.96, 2.08, 0],
    'fore-': ['arm-', -1.22, 1.44, 0.04],
    'hand-': ['fore-', -1.32, 0.76, 0.14],
    'thigh+': ['hips', 0.36, 0.9, 0],
    'shin+': ['thigh+', 0.41, 0.44, 0.03],
    'thigh-': ['hips', -0.36, 0.9, 0],
    'shin-': ['thigh-', -0.41, 0.44, 0.03],
    spell: ['root', 0, 0, 0],
  },
  sculpt: (c) => golem(c, kind),
  act({ b, t, walk, cast, since, fall }) {
    const g = stride(b, t, walk, { pace: 5.8, long: 0.4 }),
      breath = Math.sin(t * 1.5),
      slam = beat(since, [0.14, -1], [0.25, 1], [0.37, 0.95], [0.58, 0]);
    b.root.position.y = 0.05 * Math.abs(Math.cos(g)) * walk - 0.1 * Math.max(0, slam);
    b.hips.rotation.set(0.06, 0.12 * Math.sin(g) * walk, 0.08 * Math.sin(g) * walk);
    b.chest.rotation.set(
      0.06 + 0.02 * breath + 0.32 * Math.max(0, slam) + 0.22 * Math.min(0, slam) - 0.15 * cast,
      -0.16 * Math.sin(g) * walk,
      -0.05 * Math.sin(g) * walk,
    );
    b.chest.position.y += 0.02 * breath;
    b.head.rotation.set(0.04 - 0.2 * Math.max(0, slam), 0.2 * Math.sin(t * 0.6), 0.03 * breath);
    for (const [side, s] of [
      ['+', 1],
      ['-', -1],
    ]) {
      b['arm' + side].rotation.set(
        -0.08 +
          0.36 * Math.sin(g) * s * walk +
          2.2 * Math.min(0, slam) -
          0.8 * Math.max(0, slam) -
          2.0 * cast,
        0,
        s * (0.02 + 0.03 * breath + 0.12 * cast),
      );
      b['fore' + side].rotation.set(
        -0.3 - 0.03 * breath + 0.25 * Math.max(0, slam) - 0.25 * cast,
        0,
        -0.1 * s,
      );
      b['hand' + side].rotation.x = 0.06 * breath;
    }
    b.spell.scale.setScalar(Math.max(0.001, cast));
    if (fall) {
      // The light goes out of the seams and every boulder remembers its weight.
      const k = ease(fall / 0.55);
      b.hips.position.y -= 0.55 * k;
      b.chest.position.y -= 0.35 * k;
      b.chest.rotation.x += 0.35 * k;
      b.head.position.y -= 1.0 * k;
      b.head.position.z += 0.75 * k;
      b.head.rotation.x += 1.6 * k;
      for (const [side, s] of [
        ['+', 1],
        ['-', -1],
      ]) {
        b['arm' + side].position.y -= 0.75 * k;
        b['arm' + side].position.x += 0.3 * s * k;
        b['arm' + side].rotation.z += 0.35 * s * k;
        b['fore' + side].position.y += 0.35 * k;
        b['hand' + side].position.y += 0.3 * k;
        b['thigh' + side].rotation.z += 0.45 * s * k;
      }
    }
  },
});
export const golems = {
  'Crystal golem': hewn('geode', 0xa040ff),
  'Forge golem': hewn('forge', 0xff7a1c),
  Slagheart: hewn('slagheart', 0xff7a1c),
};
