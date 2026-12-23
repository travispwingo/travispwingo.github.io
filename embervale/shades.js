import { Sculpt, species, ball, limb, ramp, hue, disc, sixfold } from './sculpt.js';
import { MathUtils, Vector3 } from './lib/three.module.min.js';
import { pelt } from './pelt.js';
import { mood, turn, shift, chain } from './gait.js';
import { near, dyes } from './details.js';

// Shades: a robe, a mask and two hands, with nobody inside. Umbriel, their eldest, wears the night sky, carries
// the hours she has stolen in a glass at her belt, and has the old moon for a crown.
export const shades = {};
const { clamp } = MathUtils;
const tau = Math.PI * 2;
const robes = {
  shade: {
    coat: 0x5c36a0, dark: 0x140a28, pale: 0xa884e8, trim: 0xffe6a0, hem: 0xb48cff, eye: 0xff7cf4,
    thorn: [0x1c1230, 0x5a4488, 0xd8c0ff],
  },
  umbriel: {
    coat: 0x27306e, dark: 0x070818, pale: 0x7a94e0, trim: 0xe4ecff, hem: 0x8fd0ff, eye: 0x9fe8ff,
    thorn: [0x0c1024, 0x3c4a84, 0xe0f0ff],
  },
};

function shade(kind) {
  const look = robes[kind],
    night = kind === 'umbriel';
  const s = new Sculpt([
    ['root', null, 0, 1.42, 0],
    ['chest', 'root', 0, 1.6, 0],
    ['head', 'chest', 0, 2.0, 0.08],
    ['moon', 'head', 0, 2.2, -0.2],
    ['armL', 'chest', 0.36, 1.78, 0.04],
    ['foreL', 'armL', 0.68, 1.46, 0.22],
    ['handL', 'foreL', 0.8, 1.22, 0.6],
    ['robe1', 'root', 0, 1.2, -0.02],
    ['robe2', 'robe1', 0, 0.82, -0.12],
    ['robe3', 'robe2', 0, 0.44, -0.3],
  ]);
  const c = dyes({ coat: look.coat, dark: look.dark, pale: look.pale, void: 0x05030a });
  const col = c.coat.clone();
  s.flesh(
    [
      ball('chest', 0, 1.66, 0, 0.36, 0.34, 0.25),
      ball('root', 0, 1.34, -0.01, 0.27, 0.3, 0.21),
      ball('armL', 0.36, 1.76, 0.02, 0.2, 0.17, 0.19),
      limb('armL', [0.42, 1.74, 0.04, 0.15], [0.68, 1.46, 0.22, 0.14]),
      limb('foreL', [0.68, 1.46, 0.22, 0.14], [0.78, 1.28, 0.5, 0.21]),
      ball('foreL', 0.8, 1.2, 0.58, 0.15, 0.13, 0.12, { carve: true, k: 0.03 }),
      ball('head', 0, 2.1, 0.06, 0.29, 0.34, 0.31),
      limb('head', [0, 2.3, -0.02, 0.2], [0, 2.44, -0.38, 0.05]),
      ball('head', 0, 2.05, 0.28, 0.2, 0.25, 0.24, { carve: true, k: 0.05 }),
    ],
    (x, y, z, n) => {
      col.copy(c.coat).lerp(c.dark, 0.75 * (1 - ramp(1.2, 1.75, y)) * (1 - ramp(0.5, 0.6, x)));
      col.lerp(c.pale, 0.35 * ramp(0.2, 0.8, n.y));
      col.lerp(
        c.void,
        near(0.205, 0.235, x, (y - 2.05) * 0.8) * ramp(-0.14, 0.0, z) * (1 - ramp(0.3, 0.35, z)),
      );
      return col;
    },
    { step: 0.062, layer: pelt.cloth, grain: 1.2, lie: 0.3 },
  );
  // Nothing lives under the hood but a cracked bone mask with two slits of light in it.
  const ivory = dyes({ lit: 0xf4e6d2, mid: 0xb79fae, deep: 0x4a3558, void: 0x07040c });
  const face = [
    ball('head', 0, 2.1, 0.17, 0.115, 0.12, 0.1),
    limb('head', [0, 2.03, 0.19, 0.095], [0, 1.88, 0.23, 0.045]),
    limb('head', [0.02, 2.13, 0.262, 0.022], [0.09, 2.15, 0.215, 0.014], { k: 0.035 }),
    limb('head', [0.05, 2.035, 0.265, 0.022], [0.11, 2.07, 0.2, 0.024], { k: 0.03 }),
    limb('head', [0, 2.13, 0.27, 0.014], [0, 2.02, 0.285, 0.02], { k: 0.03 }),
    ball('head', 0.062, 2.098, 0.285, 0.042, 0.02, 0.05, { carve: true, k: 0.012 }),
    ball('head', 0.012, 1.985, 0.3, 0.008, 0.018, 0.03, { carve: true, k: 0.01 }),
  ];
  const skin = ivory.lit.clone();
  s.flesh(
    face,
    (x, y, z, n) => {
      skin.copy(ivory.mid).lerp(ivory.lit, ramp(-0.35, 0.6, n.y * 0.6 + n.z * 0.7));
      skin.lerp(ivory.deep, 0.7 * ramp(0.06, 0.125, x) * (1 - ramp(2.06, 2.16, y)));
      return skin.lerp(
        ivory.void, near(0.022, 0.044, (x - 0.062) * 0.62, (y - 2.098) * 1.25, (z - 0.27) * 0.3)
      );
    },
    { step: 0.021, layer: pelt.plain, coat: false },
  );
  // Stitched teeth and one long crack from brow to jaw.
  const scar = (path, width, tint = 0x140a18) =>
    s.cord(
      path.map((p) => {
        const { p: at, n } = s.on(p, face);
        return at.addScaledVector(n, 0.0015);
      }),
      width,
      tint,
      { bone: 'head', layer: pelt.plain, sides: 4 },
    );
  scar(
    [[-0.03, 2.2, 0.3], [-0.05, 2.15, 0.3], [-0.03, 2.05, 0.3], [-0.06, 1.98, 0.3], [-0.045, 1.92, 0.3]],
    0.007
  );
  scar([[-0.05, 1.955, 0.3], [0, 1.94, 0.3], [0.05, 1.955, 0.3]], 0.009);
  for (let i = -2; i <= 2; i++) scar(
    [[i * 0.02, 1.968 - 0.004 * (2 - Math.abs(i)), 0.3], [i * 0.019, 1.922, 0.3]], 0.006
  );
  s.tube(
    [
      [0.028, 2.083, 0.262, 0],
      [0.062, 2.096, 0.258, 0.034, 0.02],
      [0.106, 2.118, 0.235, 0],
    ],
    look.eye,
    { sides: 6, smooth: 1, layer: pelt.glow, bone: 'head', pair: true, axis: [0, 1, 0] },
  );
  // Gilded lip of the cowl.
  const rim = Array.from({ length: 15 }, (_, i) => {
    const q = 0.5 + (i / 14) * (tau - 1);
    return {
      x: -0.235 * Math.sin(q),
      y: 2.06 - 0.29 * Math.cos(q),
      z: 0.3 - 0.05 * Math.abs(Math.sin(q)) + 0.02 * Math.cos(q),
    };
  });
  s.cord(rim, 0.05, look.trim, { bone: 'head' });
  // Three lames of black steel on each shoulder, a thorn rising out of every one.
  for (let i = 0; i < 3; i++) {
    const x = 0.32 + 0.1 * i,
      y = 1.95 - 0.075 * i;
    s.scute([x - 0.05, y, 0.02], [
      x + 0.15, y - 0.12, 0.02,
    ], [0.4 - 0.03 * i, 0.16], [0.44 - 0.03 * i, 0.2], look.thorn, {
      up: [0.5, 1, 0],
      bone: 'armL',
      pair: true,
      flare: 1.08,
    });
    s.husk(
      [
        [x + 0.02, y + 0.05, -0.04, 0.12, 0.12, 0.5],
        [x + 0.12 + 0.03 * i, y + 0.24, -0.09, 0.09, 0.09, 0.9],
        [x + 0.13 + 0.06 * i, y + 0.42 - 0.03 * i, -0.17, 0.05, 0.05, 1],
        [x + 0.08 + 0.08 * i, y + 0.6 - 0.06 * i, -0.3, 0, 0, 1.2],
      ],
      look.thorn,
      { section: sixfold, bone: 'armL', pair: true, up: [0, 0, 1] },
    );
  }
  // The robe falls in heavy folds, sweeps back and frays into long violet-edged tongues over a darker lining.
  s.guide([
    limb('robe1', [0, 1.2, 0, 0.2], [0, 0.95, -0.06, 0.25]),
    limb('robe2', [0, 0.82, -0.12, 0.28], [0, 0.6, -0.2, 0.28]),
    limb('robe3', [0, 0.44, -0.3, 0.26], [0, 0.1, -0.5, 0.2]),
  ]);
  const drop = [
    [1.32, 0, 0.23, 0.19],
    [1.12, -0.02, 0.27, 0.24],
    [0.9, -0.07, 0.33, 0.31],
    [0.68, -0.14, 0.4, 0.4],
    [0.46, -0.23, 0.46, 0.49],
    [0.28, -0.33, 0.5, 0.56],
    [0.12, -0.45, 0.52, 0.62],
  ];
  const flame = hue(look.hem);
  for (const [inset, dark, seed] of [
    [1, 0, 0],
    [0.86, 0.55, 5.3],
  ]) {
    const around = 54,
      last = drop.length - 1,
      points = [],
      faces = [],
      colors = [],
      uv = [];
    drop.forEach(([y, z, w, d], j) => {
      const v = j / last;
      for (let i = 0; i <= around; i++) {
        const q = (i / around) * tau,
          ridge = Math.cos(q * 9 + 1.6 * Math.sin(q * 2 + seed)),
          fold = (1 + 0.15 * v * ridge) * (j ? inset : 1);
        // Each tongue has its own length. Only the lower rows are drawn down into it.
        const tongue = Math.abs(((i / 6 + seed) % 1) * 2 - 1),
          long = 0.55 + 0.45 * Math.sin(Math.floor(i / 6 + seed) * 2.7);
        const rise = v ** 4 * (0.42 * tongue * (0.5 + 0.5 * long) - 0.1 * dark);
        points.push(
          new Vector3(Math.sin(q) * w * fold, Math.max(0.03, y + rise), z * inset + Math.cos(q) * d * fold),
        );
        col
          .copy(c.coat)
          .lerp(c.dark, clamp(0.55 * v + dark, 0, 0.9))
          .multiplyScalar(0.92 + 0.42 * ridge * Math.min(1, v * 2.5))
          .lerp(flame, 0.75 * ramp(0.78, 1, v));
        colors.push(col.r, col.g, col.b);
        uv.push((i / around) * 5, v * 1.4);
        if (i < around && j < last) {
          const k = j * (around + 1) + i;
          faces.push(k, k + around + 1, k + 1, k + 1, k + around + 1, k + around + 2);
        }
      }
    });
    s.patch(points, faces, colors, uv, { layer: pelt.cloth, coat: true });
  }
  // Tabard, belt and hanging jewel.
  s.sheet(
    [
      [-0.13, 1.3, 0.24],
      [0.13, 1.3, 0.24],
      [-0.15, 1.0, 0.34],
      [0.15, 1.0, 0.34],
      [-0.15, 0.66, 0.36],
      [0.15, 0.66, 0.36],
      [-0.02, 0.44, 0.3],
      [0.02, 0.44, 0.3],
    ],
    2,
    night ? 0x131a4a : 0x3a1c78,
    { layer: pelt.cloth, coat: true },
  );
  s.cord(
    [
      [0.14, 1.3, 0.25],
      [0.16, 1.0, 0.35],
      [0.16, 0.66, 0.37],
      [0.02, 0.44, 0.31],
    ].map(([x, y, z]) => ({ x, y, z })),
    0.035,
    look.trim,
    { pair: true, tile: [0.5, 1] },
  );
  s.cord(
    Array.from(
      { length: 13 },
      (_, i) => s.on([Math.sin((i / 12) * tau) * 0.4, 1.32, Math.cos((i / 12) * tau) * 0.3]).p,
    ),
    0.09,
    look.trim,
    { bone: 'root' },
  );
  s.plate([0, 1.33, 0.27], [0.1, 0.13, 0.08], [0, 0, 0], look.trim, {
    layer: pelt.gilt,
    bone: 'root',
    uv: 0.4,
  });
  s.plate([0, 1.33, 0.32], [0.05, 0.07, 0.06], [0, 0, 0], look.eye, {
    layer: pelt.glow,
    bone: 'root',
    outline: disc,
    rise: 0.6,
  });
  // Tattered cuffs and long bone claws.
  for (let i = 0; i < 9; i++) {
    const q = (i / 9) * tau;
    s.tuft(
      [0.78 + 0.15 * Math.sin(q), 1.27 + 0.13 * Math.cos(q), 0.52],
      [0.25 * Math.sin(q), 0.2 * Math.cos(q) - 0.7, 0.55],
      0.34,
      0.14,
      look.coat,
      { tip: look.dark, layer: pelt.cloth, bone: 'foreL', pair: true },
    );
  }
  // Hands of bare bone: a slim palm and long jointed fingers that end in black.
  const bone3 = [0xa88f9c, 0xeaddcc, 0xf6ecdc],
    hand = { section: sixfold, bone: 'handL', pair: true, layer: pelt.plain };
  s.husk(
    [
      [0.77, 1.3, 0.46, 0.07, 0.06, 0.5], [0.79, 1.24, 0.6, 0.11, 0.06, 0.95],
      [0.81, 1.2, 0.74, 0.15, 0.055, 1.05], [0.81, 1.18, 0.78, 0.1, 0.04, 0.8],
    ],
    bone3, hand
  );
  for (let i = 0; i < 5; i++) {
    const thumb = i === 4,
      f = i - 1.5,
      long = [0.92, 1.06, 1.04, 0.88, 0.8][i];
    const at = thumb
      ? [[0.75, 1.22, 0.6], [0.67, 1.17, 0.7], [0.65, 1.06, 0.78], [0.67, 0.92, 0.8]] // prettier-ignore
      : [
          [0.81 + f * 0.04, 1.19, 0.74],
          [0.81 + f * 0.062, 1.21, 0.74 + 0.14 * long],
          [0.81 + f * 0.078, 1.13, 0.74 + 0.27 * long],
          [0.81 + f * 0.082, 0.94, 0.74 + 0.33 * long],
        ];
    for (let k = 0; k < 2; k++) {
      const [p, q] = [at[k], at[k + 1]],
        mid = p.map((n, j) => (n + q[j]) / 2),
        w = 0.042 - 0.006 * k;
      s.husk(
        [[...p, w * 0.8, w * 0.8, 0.6], [...mid, w * 0.66, w * 0.66, 1], [...q, w, w, 1.1]], bone3, hand
      );
    }
    s.husk(
      [
        [...at[2], 0.034, 0.034, 0.9],
        [...at[2].map((n, j) => n * 0.45 + at[3][j] * 0.55 + (j === 2 ? 0.02 : 0)), 0.024, 0.024, 1],
        [...at[3], 0, 0, 1],
      ],
      [0xcbb4a8, 0x2a1a30, 0x0c0812], hand
    );
  }
  if (night) heirlooms(s, look);
  return s;
}
// The crescent behind Umbriel's hood, and the hourglass in which other people's hours run down.
function heirlooms(s, look) {
  const arc = (r, a) => [Math.sin(a) * r, 2.2 - Math.cos(a) * r];
  for (const back of [0, 1]) {
    const points = [],
      faces = [],
      colors = [],
      uv = [],
      steps = 10;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        a = -2.45 + 4.9 * u,
        thick = 0.2 * Math.sin(Math.PI * u) ** 0.75;
      for (const [k, tone] of [
        [0, 1.25],
        [0.5, 0.72],
        [1, 1.3],
      ]) {
        const [x, y] = arc(0.66 - thick * k, a);
        points.push(new Vector3(x, y, -0.2 + (back ? -0.035 : 0.035) * (k === 0.5 ? 1 : 0)));
        colors.push(tone * 0.92, tone * 0.97, tone);
        uv.push(u * 4, k * 0.4);
        if (i < steps && k < 1) {
          const q = i * 3 + k * 2;
          if (back) faces.push(q, q + 1, q + 3, q + 3, q + 1, q + 4);
          else faces.push(q, q + 3, q + 1, q + 1, q + 3, q + 4);
        }
      }
    }
    s.patch(points, faces, colors, uv, { layer: pelt.shell, bone: 'moon' });
  }
  // Seven small stars hang between its horns.
  for (let i = -3; i <= 3; i++) {
    const [x, y] = [i * 0.12, 2.86 - 0.035 * i * i];
    s.plate([x, y, -0.2], [
      0.035 - 0.004 * Math.abs(i), 0.06 - 0.007 * Math.abs(i), 0.03,
    ], [0, 0, 0], look.eye, {
      layer: pelt.glow,
      bone: 'moon',
      outline: [[0, -1], [0.3, -0.3], [1, 0], [0.3, 0.3], [0, 1], [-0.3, 0.3], [-1, 0], [-0.3, -0.3]], // prettier-ignore
    });
  }
  const glass = [0.24, 0.98, 0.42],
    ring = (y, r) => [glass[0], glass[1] + y, glass[2], r, r];
  for (const y of [-0.17, 0.17])
    s.tube(
      [ring(y - 0.02, 0.2), ring(y, 0.24), ring(y + 0.02, 0.2)], look.trim,
      { sides: 10, layer: pelt.gilt, bone: 'robe1' }
    );
  s.tube(
    [
      ring(-0.16, 0.17), ring(-0.09, 0.17), ring(-0.03, 0.06), ring(0.03, 0.05), ring(0.09, 0.17),
      ring(0.16, 0.17),
    ],
    [0x3fa8ff, 0x2a4ab8, 0x9fe8ff], { sides: 8, smooth: 1, layer: pelt.glow, bone: 'robe1' }
  );
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * tau + 0.5,
      [x, z] = [glass[0] + Math.sin(a) * 0.105, glass[2] + Math.cos(a) * 0.105];
    s.tube(
      [[x, glass[1] - 0.17, z, 0.025], [x, glass[1] + 0.17, z, 0.025]], look.trim,
      { sides: 4, layer: pelt.gilt, bone: 'robe1' }
    );
  }
  s.cord(
    [[0.12, 1.3, 0.26], [0.2, 1.24, 0.36], [0.24, 1.16, 0.42]].map(([x, y, z]) => ({ x, y, z })), 0.03,
    look.trim, { bone: 'robe1' }
  );
}
const perform = (rig, group) => {
    const feel = mood(group),
      robe = chain(rig, 'robe');
    return (t, moving, since = 9, casting = false) => {
      const { go, wind, hit, fall, alive } = feel(t, moving, since, casting);
      const snap = Math.max(0, hit),
        coil = Math.max(0, -hit) * 2.4;
      shift(
        rig.root,
        0.05 * Math.sin(t * 0.9) * alive,
        0.14 + (0.08 * Math.sin(t * 1.7) + 0.12 * wind) * alive - 1.0 * fall,
        0.4 * snap - 0.14 * coil,
      );
      turn(rig.root, 0.3 * go + 0.18 * snap - 0.12 * wind + 0.5 * fall, 0, 0.04 * Math.sin(t * 1.2) * alive);
      turn(
        rig.chest,
        0.05 * Math.sin(t * 1.7) * alive - 0.12 * coil + 0.2 * snap + 0.4 * fall,
        0.08 * Math.sin(t * 0.8) * alive,
      );
      turn(
        rig.head,
        0.06 - 0.16 * go - 0.2 * wind + 0.5 * fall,
        0.18 * Math.sin(t * 0.7) * alive,
        0.07 * Math.sin(t * 1.1) * alive,
      );
      turn(rig.moon, 0, 0, 0.05 * Math.sin(t * 0.7) * alive);
      robe.forEach((bone, i) =>
        turn(
          bone,
          0.09 * Math.sin(t * 2.1 - i * 0.9) + 0.22 * go - 0.25 * snap,
          0,
          0.09 * Math.sin(t * 1.6 - i * 0.8),
        ),
      );
      for (const [side, s] of [
        ['L', 1],
        ['R', -1],
      ]) {
        const drift = Math.sin(t * 1.7 + s * 0.6) * alive;
        turn(
          rig['arm' + side],
          0.1 * drift - 0.6 * wind - 0.9 * coil + 0.35 * snap,
          s * (-0.12 * coil + 0.35 * snap),
          s * (0.08 * drift + 0.45 * wind + 0.35 * coil - 0.2 * snap - 0.5 * fall),
        );
        turn(rig['fore' + side], -0.1 + 0.1 * drift - 0.5 * wind - 0.4 * coil + 0.3 * snap);
        turn(rig['hand' + side], 0.15 * drift - 0.4 * wind + 0.5 * snap);
      }
    };
  };
shades.Shade = species(() => shade('shade'), perform, { scale: 1.06 });
shades.Umbriel = species(() => shade('umbriel'), perform, { scale: 1.06 });
