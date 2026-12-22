import { Sculpt, species, ball, limb, ramp, hue, disc } from './sculpt.js';
import { MathUtils, Vector3 } from './lib/three.module.min.js';
import { pelt } from './pelt.js';
import { mood, turn, shift, chain, bump } from './gait.js';
import { near, dyes, ivory } from './details.js';

// Things that walk or drift upright.
export const titans = {};
const { clamp } = MathUtils;
const tau = Math.PI * 2;

function giant() {
  const s = new Sculpt([
    ['root', null, 0, 1.22, 0],
    ['chest', 'root', 0, 1.6, 0.04],
    ['neck', 'chest', 0, 2.22, 0.18],
    ['head', 'neck', 0, 2.36, 0.3],
    ['jaw', 'head', 0, 2.32, 0.42],
    ['armL', 'chest', 0.7, 2.12, 0.02],
    ['foreL', 'armL', 1.02, 1.5, 0.02],
    ['handL', 'foreL', 1.14, 0.94, 0.22],
    ['hipL', 'root', 0.28, 1.14, 0.02],
    ['shinL', 'hipL', 0.38, 0.64, 0.12],
    ['footL', 'shinL', 0.4, 0.2, -0.02],
    ['loin', 'root', 0, 1.06, 0.3],
    ['pelt', 'chest', 0, 1.9, -0.4],
  ]);
  const c = dyes({ coat: 0x5b8fc8, dark: 0x1f2f66, pale: 0xc4ecff, blush: 0x7a6cc0, night: 0x131a38 });
  const col = c.coat.clone();
  s.flesh(
    [
      ball('root', 0, 1.36, 0.08, 0.5, 0.44, 0.44),
      ball('root', 0, 1.14, 0, 0.42, 0.28, 0.36),
      ball('chest', 0, 1.86, 0.04, 0.62, 0.48, 0.44),
      ball('chest', 0.27, 1.94, 0.33, 0.3, 0.23, 0.18, { k: 0.06 }),
      ball('chest', 0.32, 2.2, -0.06, 0.36, 0.26, 0.32),
      ball('chest', 0.12, 1.56, 0.42, 0.13, 0.1, 0.09, { k: 0.05 }),
      ball('armL', 0.77, 2.1, 0.02, 0.33, 0.33, 0.33, { k: 0.06 }),
      limb('armL', [0.84, 1.96, 0.02, 0.27], [1.0, 1.52, 0.02, 0.19]),
      limb('foreL', [1.02, 1.5, 0.03, 0.2], [1.09, 1.24, 0.12, 0.27]),
      limb('foreL', [1.09, 1.24, 0.12, 0.27], [1.14, 0.94, 0.22, 0.18]),
      ball('handL', 1.15, 0.8, 0.27, 0.19, 0.2, 0.21),
      limb('hipL', [0.29, 1.08, 0.02, 0.28], [0.38, 0.66, 0.12, 0.2]),
      limb('shinL', [0.38, 0.66, 0.12, 0.2], [0.4, 0.22, 0, 0.17]),
      ball('footL', 0.41, 0.12, 0.13, 0.2, 0.13, 0.3),
      limb('neck', [0, 2.12, 0.12, 0.3], [0, 2.34, 0.28, 0.23]),
      ball('head', 0, 2.52, 0.34, 0.235, 0.26, 0.26, { k: 0.06 }),
      ball('head', 0.13, 2.42, 0.46, 0.11, 0.1, 0.12, { k: 0.05 }),
      limb('head', [0, 2.6, 0.57, 0.062], [0.2, 2.6, 0.47, 0.06], { k: 0.04 }),
      limb('head', [0, 2.55, 0.6, 0.045], [0, 2.44, 0.66, 0.07], { k: 0.035 }),
      ball('head', 0.115, 2.53, 0.585, 0.075, 0.045, 0.075, { carve: true, k: 0.035 }),
    ],
    (x, y, z) => {
      col.copy(c.coat).lerp(c.pale, 0.45 * ramp(1.8, 2.3, y) * (1 - ramp(-0.1, 0.35, z) * 0.4));
      col.lerp(c.dark, 0.5 * (1 - ramp(0.2, 0.9, y)));
      col.lerp(
        c.blush,
        0.7 * near(0.05, 0.16, x - 1.02, y - 1.5) + 0.6 * near(0.04, 0.12, x, y - 2.44, z - 0.68),
      );
      col.lerp(c.dark, 0.35 * (1 - ramp(0.02, 0.07, x)) * ramp(0.2, 0.36, z) * (1 - ramp(2.05, 2.15, y)));
      // Woad whorls over the shoulders and chest.
      const ring = Math.hypot(x - 0.42, y - 1.98) * 26;
      col.lerp(
        c.night,
        0.6 * ramp(0.55, 0.9, Math.sin(ring)) * near(0.16, 0.24, x - 0.42, y - 1.98) * ramp(0.1, 0.25, z),
      );
      col.lerp(c.night, 0.75 * near(0.05, 0.1, x - 0.115, y - 2.53, z - 0.56));
      return col;
    },
    {
      step: 0.114,
      fine: [
        [1, 2.28, 2.9, 0.06],
        [2, 0.42, 0.8, 0.07],
      ],
      layer: pelt.sleek,
      grain: 0.62,
      lie: 0.5,
    },
  );
  s.flesh([ball('jaw', 0, 2.29, 0.46, 0.19, 0.11, 0.18)], () => col.copy(c.coat).lerp(c.dark, 0.3), {
    step: 0.066,
    layer: pelt.hide,
  });
  for (const [x, len] of [
    [0.1, 0.17],
    [0.05, 0.07],
  ])
    s.spike([x, 2.33, 0.6], [x * 1.2, 2.33 + len, 0.68], 0.07, ivory, { bone: 'jaw', pair: true, sides: 5 });
  s.eye([0.11, 2.535, 0.585], [0.3, 0.02, 0.95], 0.085, 0.05, 0x5feaff, {
    tilt: -0.3,
    out: 0.0,
    lid: 0x1a2550,
  });
  // Fists: four thick fingers and a thumb.
  for (let i = 0; i < 4; i++) {
    const z = 0.13 + i * 0.09;
    s.tube(
      [
        [1.24, 0.84, z, 0.09],
        [1.31, 0.74, z + 0.02, 0.13],
        [1.27, 0.62, z + 0.03, 0.13],
        [1.14, 0.58, z + 0.02, 0.11],
        [1.06, 0.64, z, 0.02],
      ],
      0x5b8fc8,
      { smooth: 1, sides: 6, layer: pelt.hide, coat: true, bone: 'handL', pair: true, tile: [0.3, 0.4] },
    );
  }
  s.tube(
    [
      [1.06, 0.84, 0.42, 0.1],
      [1.04, 0.74, 0.5, 0.13],
      [1.12, 0.66, 0.5, 0.11],
      [1.2, 0.64, 0.46, 0.02],
    ],
    0x5b8fc8,
    { smooth: 1, sides: 6, layer: pelt.hide, coat: true, bone: 'handL', pair: true, tile: [0.3, 0.4] },
  );
  // Frost-white beard, brows and swept hair.
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 4; i++) {
      const x = 0.03 + i * 0.062;
      s.tuft(
        [x, 2.36 - 0.05 * row + 0.03 * i, 0.62 - 0.05 * row - 0.05 * i],
        [x * 1.3, -1, 0.5 - 0.2 * row],
        (0.62 - 0.09 * i) * (1 - 0.1 * row),
        0.18,
        0xa9cdf0,
        { tip: 0xffffff, bone: 'jaw', pair: true, droop: [-x * 0.6, -0.2, -0.25], steps: 5 },
      );
    }
  for (let i = 0; i < 3; i++)
    s.tuft([0.06 + 0.06 * i, 2.63, 0.62 - 0.03 * i], [0.7, 0.35, 0.2], 0.2, 0.08, 0xdff2ff, {
      tip: 0xffffff,
      bone: 'head',
      pair: true,
    });
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 4; i++) {
      const q = 0.2 + i * 0.5;
      s.lock(
        [Math.sin(q) * 0.22, 2.52 + Math.cos(q) * 0.24, 0.3 - row * 0.1],
        [Math.sin(q) * 0.4, -0.2, -1],
        0.4 + 0.06 * row,
        0.14,
        0xa9cdf0,
        { tip: 0xffffff, rise: 0.3, pair: true },
      );
    }
  // Horns of blue ice.
  s.tube(
    [
      [0.17, 2.64, 0.26, 0.17],
      [0.36, 2.74, 0.2, 0.16],
      [0.52, 2.92, 0.24, 0.12],
      [0.54, 3.12, 0.36, 0.06],
      [0.48, 3.24, 0.46, 0],
    ],
    [0x2f5fae, 0x7fd8ff, 0xf4ffff],
    { smooth: 2, sides: 6, layer: pelt.ice, bone: 'head', pair: true },
  );
  s.cord(
    [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({
      x: 0.27 + 0.02 * Math.cos((i / 8) * tau),
      y: 2.69 + 0.095 * Math.cos((i / 8) * tau),
      z: 0.23 + 0.095 * Math.sin((i / 8) * tau),
    })),
    0.045,
    0xffe6a0,
    { bone: 'head', pair: true },
  );
  // Glacier shards burst from the shoulders and spine.
  for (const [x, y, z, u, v, w, r] of [
    [0.76, 2.3, 0.0, 0.92, 2.96, -0.1, 0.26],
    [0.56, 2.36, -0.08, 0.56, 2.86, -0.2, 0.21],
    [0.95, 2.18, 0.06, 1.3, 2.62, 0.02, 0.21],
    [0.88, 2.24, -0.16, 1.12, 2.62, -0.42, 0.18],
    [0.68, 2.3, 0.18, 0.74, 2.66, 0.32, 0.16],
  ])
    s.tube(
      [
        [x, y - 0.06, z, r * 0.8],
        [x + (u - x) * 0.45, y + (v - y) * 0.45, z + (w - z) * 0.45, r],
        [u, v, w, 0],
      ],
      [0x2f6fc0, 0x6fd8ff, 0xf4ffff],
      { sides: 5, layer: pelt.ice, bone: 'armL', pair: true, tile: [1, 0.8] },
    );
  // A heavy white bearskin rides over both shoulders, darkest where it tucks under the next row.
  const winter = [
    [0x35406c, 0x9db8e2],
    [0x66759f, 0xdcebfb],
    [0xa3b4d6, 0xffffff],
  ];
  winter.forEach(([root, tip], row) => {
    for (let i = 0; i < 9; i++) {
      const q = 0.12 + (i + (row % 2) * 0.5) * 0.34,
        x = Math.sin(q),
        z = -Math.cos(q);
      s.lock(
        [x * (0.72 - 0.14 * row), 2.12 + 0.12 * row, z * 0.42],
        [x * 0.7, -1, z * 0.7],
        0.44 - 0.05 * row,
        0.27,
        root,
        { tip, rise: 0.42, pair: true, steps: 5, flat: 0.45 },
      );
    }
  });
  // Cold light burns through cuts in the hide.
  const rune = (strokes, options) => {
    for (const path of strokes)
      s.cord(
        path.map((p) => {
          const { p: at, n } = s.on(p);
          return at.addScaledVector(n, 0.012);
        }),
        0.034,
        0x58dcff,
        { layer: pelt.glow, sides: 4, pair: true, ...options },
      );
  };
  // Three peaks on either breast: the mark of the high passes.
  rune(
    [1.83, 1.73, 1.63].map((y, i) => [
      [0.36 - 0.02 * i, y, 0.6],
      [0.28, y - 0.05, 0.6],
      [0.2 - 0.01 * i, y - 0.09, 0.6],
    ]),
  );
  // A cord of beast teeth, closed by a shard of old ice.
  const throat = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => {
    const { p, n } = s.on([i * 0.085, 1.8 + 0.016 * i * i, 0.7]);
    return p.addScaledVector(n, 0.03);
  });
  s.cord(throat, 0.05, 0x5a3322, { layer: pelt.leather, bone: 'chest', tile: [1, 3] });
  for (const i of [5, 6, 7])
    s.spike(throat[i], [throat[i].x * 1.02, throat[i].y - 0.2, throat[i].z + 0.05], 0.07, ivory, {
      bone: 'chest',
      pair: true,
    });
  s.tube(
    [
      [0, throat[4].y + 0.08, throat[4].z + 0.02, 0],
      [0, throat[4].y, throat[4].z + 0.05, 0.16, 0.12],
      [0, throat[4].y - 0.24, throat[4].z + 0.05, 0],
    ],
    [0xd8ffff, 0x58dcff],
    { sides: 6, layer: pelt.glow, bone: 'chest' },
  );
  // Layered pelts hang from a broad hide belt.
  const belt = Array.from(
    { length: 17 },
    (_, i) => s.on([Math.sin((i / 16) * tau) * 0.6, 1.18, Math.cos((i / 16) * tau) * 0.5]).p,
  );
  [
    [0x2a3260, 0x7f9ccf, 0.56, 0],
    [0x55638f, 0xdcebfb, 0.36, 0.06],
  ].forEach(([root, tip, long, out], row) => {
    for (let i = 0; i < 8; i++) {
      const q = 0.3 + (i + row * 0.5) * 0.37,
        x = Math.sin(q),
        z = Math.cos(q),
        { p } = s.on([x * 0.7, 1.1, z * 0.6]);
      s.tuft(
        [p.x + x * out * 0.5, 1.17, p.z + z * out * 0.5],
        [x * (0.34 + out), -1, z * (0.34 + out)],
        long,
        0.27,
        root,
        { tip, pair: true, steps: 5, flat: 0.4, bone: 'root', droop: [0, -0.06, 0] },
      );
    }
  });
  s.cord(belt, 0.2, 0x6b3e28, { layer: pelt.leather, bone: 'root', tile: [1, 6] });
  // Icicles have grown along the belt.
  for (let i = 0; i < 5; i++) {
    const q = 0.52 + i * 0.52,
      { p, n } = s.on([Math.sin(q) * 0.7, 1.14, Math.cos(q) * 0.6]),
      long = 0.24 + 0.1 * ((i * 2) % 3);
    p.addScaledVector(n, 0.09);
    s.tube(
      [
        [p.x, p.y + 0.02, p.z, 0.05],
        [p.x, p.y - 0.05, p.z, 0.11],
        [p.x * 1.05, p.y - long, p.z * 1.05, 0],
      ],
      [0x4f9fe0, 0xa8ecff, 0xffffff],
      { sides: 5, layer: pelt.ice, bone: 'root', pair: true },
    );
  }
  // A beast's skull clasps the belt, its sockets lit from within.
  const front = belt[0].z + 0.1;
  s.plate([0, 1.17, front], [0.2, 0.23, 0.17], [0.12, 0, 0], 0xf0dcb4, {
    layer: pelt.hide,
    bone: 'root',
    uv: 0.4,
    rise: 0.5,
    outline: [
      [0, -1],
      [0.36, -0.8],
      [0.46, -0.1],
      [0.92, 0.3],
      [0.7, 0.82],
      [0, 0.94],
      [-0.7, 0.82],
      [-0.92, 0.3],
      [-0.46, -0.1],
      [-0.36, -0.8],
    ],
  });
  s.plate([0.085, 1.22, front + 0.085], [0.05, 0.045, 0.03], [0, 0.3, -0.3], 0x58dcff, {
    layer: pelt.glow,
    bone: 'root',
    pair: true,
    outline: disc,
    rise: 0.5,
  });
  s.tube(
    [
      [0.14, 1.27, front, 0.07],
      [0.3, 1.32, front + 0.03, 0.085],
      [0.38, 1.22, front + 0.12, 0.06],
      [0.36, 1.12, front + 0.18, 0],
    ],
    ivory,
    { smooth: 2, sides: 6, layer: pelt.horn, bone: 'root', pair: true },
  );
  // A strip of scraped hide marked with a snow crystal above a single peak.
  s.sheet(
    [
      [-0.2, 1.1, 0.5],
      [0, 1.1, 0.54],
      [0.2, 1.1, 0.5],
      [-0.21, 0.8, 0.55],
      [0, 0.8, 0.59],
      [0.21, 0.8, 0.55],
      [-0.18, 0.46, 0.51],
      [0, 0.44, 0.55],
      [0.18, 0.5, 0.51],
      [-0.13, 0.3, 0.49],
      [0.01, 0.22, 0.51],
      [0.1, 0.34, 0.49],
    ],
    3,
    0x4a3a5e,
    { layer: pelt.hide, bone: 'loin' },
  );
  for (const path of [
    [
      [0, 0.92, 0.6],
      [0, 0.72, 0.6],
    ],
    [
      [0, 0.82, 0.605],
      [0.085, 0.875, 0.585],
    ],
    [
      [0, 0.82, 0.605],
      [0.085, 0.765, 0.585],
    ],
    [
      [0, 0.64, 0.59],
      [0.13, 0.47, 0.545],
    ],
  ])
    s.cord(
      path.map(([x, y, z]) => ({ x, y, z })),
      0.028,
      0x58dcff,
      { layer: pelt.glow, sides: 4, bone: 'loin', pair: true },
    );
  // Bound forearms: a hide wrap, a fur cuff and blades of ice along the outside.
  for (const t of [0.34, 0.52, 0.7])
    s.cord(
      Array.from({ length: 13 }, (_, i) => ({
        x: 1.05 + 0.08 * t + 0.27 * Math.sin((i / 12) * tau),
        y: 1.46 - 0.5 * t + 0.03 * Math.sin((i / 12) * tau),
        z: 0.06 + 0.17 * t + 0.27 * Math.cos((i / 12) * tau),
      })),
      0.09,
      0x6b3e28,
      { layer: pelt.leather, bone: 'foreL', pair: true, tile: [1, 4] },
    );
  for (let i = 0; i < 8; i++) {
    const q = (i / 8) * tau;
    s.tuft(
      [1.07 + 0.22 * Math.sin(q), 1.36, 0.1 + 0.22 * Math.cos(q)],
      [Math.sin(q) * 0.75, 0.55, Math.cos(q) * 0.75],
      0.24,
      0.2,
      0x66759f,
      { tip: 0xffffff, bone: 'foreL', pair: true, droop: [0, -0.2, 0] },
    );
  }
  for (let i = 0; i < 3; i++)
    s.tube(
      [
        [1.24, 1.24 - 0.12 * i, 0.1 + 0.05 * i, 0.1],
        [1.36, 1.3 - 0.12 * i, 0.08 + 0.05 * i, 0.13 - 0.015 * i],
        [1.56 - 0.05 * i, 1.52 - 0.14 * i, 0.02 + 0.05 * i, 0],
      ],
      [0x2f6fc0, 0x6fd8ff, 0xf4ffff],
      { sides: 5, layer: pelt.ice, bone: 'foreL', pair: true, tile: [1, 0.8] },
    );
  // Fur boots.
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 7; i++) {
      const q = ((i + row * 0.5) / 7) * tau;
      s.tuft(
        [0.4 + 0.16 * Math.sin(q), 0.34 + 0.13 * row, 0.03 + 0.03 * row + 0.17 * Math.cos(q)],
        [Math.sin(q) * 0.45, -1, Math.cos(q) * 0.45],
        0.32,
        0.24,
        [0x35406c, 0x66759f, 0xa3b4d6][row],
        { tip: [0x9db8e2, 0xdcebfb, 0xffffff][row], bone: 'shinL', pair: true, droop: [0, -0.08, 0] },
      );
    }
  for (let k = -1; k <= 1; k++)
    s.tube(
      [
        [0.41 + k * 0.12, 0.13, 0.3, 0.14],
        [0.41 + k * 0.14, 0.09, 0.44, 0.13],
        [0.41 + k * 0.14, 0.06, 0.52, 0],
      ],
      0x3a5a9c,
      { sides: 6, layer: pelt.hide, coat: true, bone: 'footL', pair: true },
    );
  return s;
}
titans['Ice giant'] = species(
  giant,
  (rig, group) => {
    const feel = mood(group);
    return (t, moving, since = 9, casting = false) => {
      const { go, wind, hit, fall, alive } = feel(t, moving, since, casting);
      const at = t * 6.4,
        swing = Math.sin(at),
        breath = Math.sin(t * 1.7) * alive,
        snap = Math.max(0, hit),
        coil = Math.max(0, -hit) * 2.6;
      shift(
        rig.root,
        0.03 * go * swing,
        0.07 * go * Math.abs(Math.cos(at)) - 0.03 + 0.012 * breath - 0.1 * snap,
        0.1 * snap,
      );
      turn(rig.root, 0.05 * go + 0.16 * snap - 0.05 * wind, 0.12 * go * swing, 0.05 * go * swing);
      turn(
        rig.chest,
        0.1 + 0.025 * breath + 0.42 * snap - 0.24 * coil - 0.22 * wind,
        -0.24 * go * swing + 0.3 * coil - 0.34 * snap,
        0,
      );
      turn(rig.neck, -0.1 - 0.2 * snap + 0.1 * wind, 0.12 * go * swing);
      turn(rig.head, 0.03 * breath - 0.24 * wind + 0.4 * fall, 0.16 * Math.sin(t * 0.6) * alive * (1 - go));
      turn(rig.jaw, 0.05 + 0.03 * breath + 0.5 * wind + 0.6 * bump(since / 0.4) * alive);
      turn(rig.loin, -0.16 * go + 0.22 * go * swing + 0.04 * Math.sin(t * 1.9), 0, 0.05 * Math.sin(t * 1.3));
      turn(rig.pelt, 0.04 * Math.sin(t * 2.1) - 0.1 * go);
      for (const [side, s] of [
        ['L', 1],
        ['R', -1],
      ]) {
        const lead = s < 0 ? 1 : 0.45;
        turn(
          rig['arm' + side],
          s * swing * 0.5 * go - lead * 2.3 * coil + lead * 0.95 * snap - 2.2 * wind + 0.03 * breath,
          0,
          s * (0.05 + 0.25 * coil + 0.35 * wind - 0.25 * snap + 0.5 * fall),
        );
        turn(rig['fore' + side], -0.28 - 0.25 * go - 0.7 * coil * lead + 0.1 * snap - 0.4 * wind, 0, 0);
        turn(rig['hand' + side], 0.12 * breath);
        const step = -s * swing,
          lift = Math.max(0, s * Math.cos(at));
        turn(rig['hip' + side], step * 0.5 * go - 0.2 * lift * go - 0.12 * snap, 0, s * 0.04);
        turn(rig['shin' + side], 0.75 * lift * go + 0.16 * snap + 0.6 * fall * (s > 0 ? 1 : 0.4));
        turn(rig['foot' + side], -0.2 * lift * go - 0.05 * snap);
      }
      if (fall) {
        // Fall flat on the back.
        rig.root.rotation.x -= 1.5 * fall;
        rig.root.position.y += (0.42 - rig.root.position.y) * fall;
      }
    };
  },
  { scale: 1.1 },
);

function shade() {
  const s = new Sculpt([
    ['root', null, 0, 1.42, 0],
    ['chest', 'root', 0, 1.6, 0],
    ['head', 'chest', 0, 2.0, 0.08],
    ['armL', 'chest', 0.36, 1.78, 0.04],
    ['foreL', 'armL', 0.68, 1.46, 0.22],
    ['handL', 'foreL', 0.8, 1.22, 0.6],
    ['robe1', 'root', 0, 1.2, -0.02],
    ['robe2', 'robe1', 0, 0.82, -0.12],
    ['robe3', 'robe2', 0, 0.44, -0.3],
  ]);
  const c = dyes({ coat: 0x6a3cae, dark: 0x160c2a, pale: 0xb48cf0, void: 0x05030a });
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
        near(0.2, 0.25, x, (y - 2.05) * 0.8) *
          ramp(-0.12, 0.05, z) *
          (1 - ramp(0.0, 0.5, n.z * 0.6 + ramp(0.26, 0.34, z) * 0.6)),
      );
      return col;
    },
    { step: 0.062, layer: pelt.cloth, grain: 1.2, lie: 0.3 },
  );
  // Nothing lives under the hood but a pair of burning eyes and a pale half-mask.
  s.plate([0, 1.96, 0.27], [0.15, 0.17, 0.12], [-0.1, 0, 0], 0xcbb8e8, {
    layer: pelt.hide,
    bone: 'head',
    uv: 0.3,
    rise: 0.4,
    bend: 0.7,
    outline: [
      [0, -1],
      [0.55, -0.55],
      [0.9, 0.5],
      [0.34, 0.62],
      [0, 0.3],
      [-0.34, 0.62],
      [-0.9, 0.5],
      [-0.55, -0.55],
    ],
  });
  s.tube(
    [
      [0.035, 2.075, 0.3, 0],
      [0.09, 2.09, 0.31, 0.085, 0.05],
      [0.17, 2.14, 0.27, 0],
    ],
    0xff7cf4,
    { sides: 6, smooth: 2, layer: pelt.glow, bone: 'head', pair: true, axis: [0, 1, 0] },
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
  s.cord(rim, 0.05, 0xffe6a0, { bone: 'head' });
  // Layered shoulder thorns over blackened steel.
  for (let i = 0; i < 3; i++) {
    s.plate(
      [0.4 + 0.07 * i, 1.94 - 0.09 * i, 0.03],
      [0.24, 0.15, 0.22],
      [0, Math.PI / 2, -0.9 - 0.25 * i],
      0x9a86cc,
      { layer: pelt.armour, rim: 0xffe6a0, bone: 'armL', pair: true, uv: 0.4, rise: 0.3, bend: 0.35 },
    );
    s.tube(
      [
        [0.44 + 0.07 * i, 1.95 - 0.09 * i, -0.02, 0.1],
        [0.58 + 0.1 * i, 2.18 - 0.1 * i, -0.08, 0.085],
        [0.62 + 0.14 * i, 2.44 - 0.16 * i, -0.2, 0],
      ],
      [0x2a1a48, 0x9a70e8, 0xf0c8ff],
      { smooth: 2, sides: 5, bone: 'armL', pair: true, layer: pelt.horn },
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
  const flame = hue(0xb48cff);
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
    0x3a1c78,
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
    0xffe6a0,
    { pair: true, tile: [0.5, 1] },
  );
  s.cord(
    Array.from(
      { length: 13 },
      (_, i) => s.on([Math.sin((i / 12) * tau) * 0.4, 1.32, Math.cos((i / 12) * tau) * 0.3]).p,
    ),
    0.09,
    0xffe6a0,
    { bone: 'root' },
  );
  s.plate([0, 1.33, 0.27], [0.1, 0.13, 0.08], [0, 0, 0], 0xffe6a0, {
    layer: pelt.gilt,
    bone: 'root',
    uv: 0.4,
  });
  s.plate([0, 1.33, 0.32], [0.05, 0.07, 0.06], [0, 0, 0], 0xff7cf4, {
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
      0x4c2a86,
      { tip: 0x24143f, layer: pelt.cloth, bone: 'foreL', pair: true },
    );
  }
  s.tube(
    [
      [0.77, 1.3, 0.48, 0.08],
      [0.8, 1.22, 0.66, 0.15, 0.1],
      [0.81, 1.18, 0.76, 0.13, 0.08],
    ],
    0xcbb8e8,
    { sides: 6, smooth: 1, bone: 'handL', pair: true, layer: pelt.horn },
  );
  for (let i = 0; i < 4; i++) {
    const x = 0.745 + i * 0.045;
    s.tube(
      [
        [x, 1.2, 0.74, 0.05],
        [x + (i - 1.5) * 0.03, 1.2, 0.88, 0.045],
        [x + (i - 1.5) * 0.045, 1.12, 1.0, 0.036],
        [x + (i - 1.5) * 0.05, 0.96, 1.05, 0],
      ],
      [0xcbb8e8, 0xcbb8e8, 0x2a1a48],
      { sides: 5, smooth: 1, bone: 'handL', pair: true, layer: pelt.horn },
    );
  }
  s.tube(
    [
      [0.74, 1.22, 0.64, 0.05],
      [0.67, 1.16, 0.74, 0.04],
      [0.66, 1.04, 0.8, 0],
    ],
    [0xcbb8e8, 0x2a1a48],
    { sides: 5, smooth: 1, bone: 'handL', pair: true, layer: pelt.horn },
  );
  return s;
}
titans.Shade = species(
  shade,
  (rig, group) => {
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
  },
  { scale: 1.06 },
);
