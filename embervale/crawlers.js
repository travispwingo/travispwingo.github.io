import { Sculpt, species, ball, limb, ramp } from './sculpt.js';
import { MathUtils, Vector3 } from './lib/three.module.min.js';
import { pelt } from './pelt.js';
import { mood, turn, shift, scuttle, legs, bump } from './gait.js';
import { footing } from './ground.js';
import { fangs, ivory, near, dyes } from './details.js';

// Many-legged, scaled and winged things.
export const crawlers = {};
const { smoothstep } = MathUtils;
const tau = Math.PI * 2;
// A jointed leg: thick segments swell between narrow knees. Points run from hip to claw.
export function shank(
  s,
  i,
  [hip, knee, ankle, tip],
  width,
  tints,
  { layer = pelt.chitin, coat = true, sides = 7, claw = {}, ...rest } = {},
) {
  s.guide([
    limb('leg' + i + 'L', [...hip, 0.05], [...knee, 0.05]),
    limb('knee' + i + 'L', [...knee, 0.05], [...ankle, 0.04]),
    limb('knee' + i + 'L', [...ankle, 0.04], [...tip, 0.02]),
  ]);
  const mix = (p, q, t) => p.map((n, k) => n + (q[k] - n) * t);
  const part = (p, q, w, bone, tint) =>
    s.tube(
      [
        [...p, w * 0.5, w * 0.5, 0.55],
        [...mix(p, q, 0.2), w * 1.05, w * 1.1, 0.95],
        [...mix(p, q, 0.6), w * 0.82, w * 0.86, 1.1],
        [...mix(p, q, 0.95), w * 0.62, w * 0.66, 0.9],
        [...mix(p, q, 1.03), w * 0.2, w * 0.2, 0.5],
      ],
      tint,
      { sides, layer, coat, bone, pair: true, tile: [1, 0.8], ...rest },
    );
  part(hip, knee, width, 'leg' + i + 'L', tints[0]);
  part(knee, ankle, width * 0.84, 'knee' + i + 'L', tints[1]);
  s.spike(ankle, tip, width * 0.6, tints[2], {
    bone: 'knee' + i + 'L',
    pair: true,
    sides: 5,
    bend: [width * 0.4, 0, 0],
    ...claw,
  });
}

function spider() {
  const at = [
    // hip, knee, ankle, claw for each leg, front to back
    [
      [0.2, 0.62, 0.56],
      [0.62, 1.16, 1.0],
      [0.98, 0.5, 1.42],
      [1.08, 0, 1.62],
    ],
    [
      [0.26, 0.62, 0.38],
      [0.88, 1.24, 0.52],
      [1.36, 0.46, 0.72],
      [1.52, 0, 0.8],
    ],
    [
      [0.26, 0.62, 0.18],
      [0.9, 1.22, 0.02],
      [1.38, 0.46, -0.14],
      [1.56, 0, -0.2],
    ],
    [
      [0.2, 0.62, 0.02],
      [0.66, 1.3, -0.5],
      [1.08, 0.5, -1.06],
      [1.2, 0, -1.32],
    ],
  ];
  const s = new Sculpt([
    ['root', null, 0, 0.66, 0.2],
    ['belly', 'root', 0, 0.72, -0.12],
    ['head', 'root', 0, 0.62, 0.62],
    ['fangL', 'head', 0.09, 0.56, 0.84],
    ...at.flatMap(([hip, knee], i) => [
      ['leg' + (i + 1) + 'L', 'root', ...hip],
      ['knee' + (i + 1) + 'L', 'leg' + (i + 1) + 'L', ...knee],
    ]),
  ]);
  const c = dyes({ coat: 0x4a3a5c, dark: 0x1b1428, moss: 0x6f9a3a, bright: 0xf2b53c, red: 0xc8412c });
  const col = c.coat.clone();
  s.flesh(
    [
      ball('root', 0, 0.66, 0.28, 0.33, 0.21, 0.4),
      ball('root', 0, 0.78, 0.2, 0.2, 0.16, 0.24),
      ball('head', 0, 0.64, 0.68, 0.23, 0.18, 0.2),
      ball('belly', 0, 0.72, -0.16, 0.11, 0.11, 0.14),
      ball('belly', 0, 0.94, -0.72, 0.5, 0.45, 0.6, { pitch: -0.16 }),
      ball('belly', 0, 0.98, -0.42, 0.42, 0.36, 0.36),
      ball('belly', 0, 0.7, -1.28, 0.09, 0.08, 0.13),
    ],
    (x, y, z) => {
      col.copy(c.coat).lerp(c.dark, 0.7 * (1 - ramp(0.5, 0.85, y)));
      if (z < -0.2) {
        // A thorned crest of green and gold runs down the abdomen, over darker chevrons.
        const down = (z + 0.28) / -1;
        const leaf = 0.2 * (1 - down * 0.75) + 0.09 * Math.abs(Math.sin(down * 11));
        const top = ramp(0.94, 1.08, y);
        col.lerp(c.dark, top * (1 - ramp(leaf + 0.06, leaf + 0.1, x)));
        col.lerp(c.moss, top * (1 - ramp(leaf, leaf + 0.03, x)));
        col.lerp(c.bright, top * (1 - ramp(leaf * 0.42, leaf * 0.42 + 0.03, x)));
        col.lerp(c.red, 0.9 * near(0.05, 0.08, x - 0.34, y - 0.95 + 0.1 * down, ((z + 0.55) % 0.24) + 0.12));
      } else col.lerp(c.moss, 0.55 * near(0.03, 0.1, x - 0.1, (z - 0.2) * 0.35) * ramp(0.72, 0.82, y));
      return col;
    },
    { step: 0.072, grain: 1.5, lie: 1.2 },
  );
  at.forEach((leg, i) => {
    shank(s, i + 1, leg, 0.2, [0x3a2c4c, 0x54426a, 0x15101f], { layer: pelt.fur });
    const [hip, knee, ankle] = leg;
    for (const [p, q, bone] of [
      [hip, knee, 'leg'],
      [knee, ankle, 'knee'],
    ]) {
      for (let k = 0; k < 5; k++) {
        const t = 0.2 + k * 0.17,
          root = p.map((n, j) => n + (q[j] - n) * t);
        const out = [0.2 + (k % 2) * 0.5, k % 2 ? 0.6 : 1, (k % 3) - 1];
        s.tuft(root, out, 0.21, 0.07, 0x241a33, {
          tip: 0xb7a0d8,
          sides: 3,
          steps: 2,
          bone: bone + (i + 1) + 'L',
          pair: true,
        });
      }
    }
    // A bright band above each knee.
    const mid = (t) => hip.map((n, j) => n + (knee[j] - n) * t);
    s.tube(
      [
        [...mid(0.72), 0.19],
        [...mid(0.84), 0.18],
      ],
      0xf2b53c,
      { sides: 7, layer: pelt.fur, coat: false, bone: 'leg' + (i + 1) + 'L', pair: true },
    );
  });
  // Bristles fan backwards from the abdomen.
  for (let row = 0; row < 5; row++)
    for (let i = 0; i < 5; i++) {
      const q = 0.35 + (i + (row % 2) * 0.5) * 0.42;
      s.lock(
        [Math.sin(q) * 0.5, 0.92 + Math.cos(q) * 0.44, -0.34 - row * 0.2],
        [Math.sin(q) * 0.4, 0.1, -1],
        0.24,
        0.07,
        0x2c2140,
        {
          tip: 0xb7a0d8,
          rise: 0.7,
          pair: true,
          sides: 3,
          steps: 3,
        },
      );
    }
  // Swollen jaws and curved fangs dripping green.
  s.tube(
    [
      [0.09, 0.66, 0.78, 0.09],
      [0.1, 0.6, 0.88, 0.19],
      [0.1, 0.48, 0.94, 0.17],
      [0.09, 0.38, 0.94, 0.09],
    ],
    0x54426a,
    { sides: 7, smooth: 2, layer: pelt.fur, coat: true, bone: 'fangL', pair: true },
  );
  s.spike([0.1, 0.42, 0.95], [0.05, 0.12, 0.86], 0.09, [0x1b1428, 0x3b2a4e, 0xb8ff4a], {
    bone: 'fangL',
    pair: true,
    bend: [0.03, 0, 0.07],
  });
  for (const [x, y, z, w] of [
    [0.07, 0.72, 0.88, 0.105],
    [0.165, 0.75, 0.82, 0.075],
    [0.09, 0.82, 0.8, 0.055],
    [0.2, 0.67, 0.8, 0.05],
  ])
    s.eye([x, y, z], [x * 3, 0.35, 0.9], w, w, 0xff4326, { out: 0.02 });
  s.tube(
    [
      [0.13, 0.6, 0.84, 0.05],
      [0.25, 0.62, 1.08, 0.07],
      [0.25, 0.44, 1.24, 0.05],
      [0.19, 0.34, 1.26, 0.02],
    ],
    0x54426a,
    { sides: 5, smooth: 1, layer: pelt.fur, coat: true, bone: 'head', pair: true },
  );
  return s;
}
// Eight legs, two of them raised in threat. The crystal spider of Violet Reach walks the same way.
export const stalk = (sink) => (rig, group) => {
  const feel = mood(group),
    step = scuttle(rig, 4, { reach: 0.32, rise: 0.34, curl: [-0.75, -1.2] }),
    soil = footing(rig),
    trunk = [rig.root, rig.belly, rig.head];
  return (t, moving, since = 9, casting = false) => {
    const { go, wind, hit, fall, alive } = feel(t, moving, since, casting);
    const snap = Math.max(0, hit),
      coil = Math.max(0, -hit) * 2.4,
      rear = Math.max(coil, wind);
    step(t * 2.6, go, fall, t);
    shift(
      rig.root,
      0,
      0.03 * Math.sin(t * 2.4) * alive + 0.1 * rear - 0.06 * snap,
      0.42 * snap - 0.18 * coil,
    );
    turn(rig.root, -0.36 * rear + 0.2 * snap, 0.05 * go * Math.sin(t * 16), 0);
    turn(rig.belly, 0.04 * Math.sin(t * 2.1) * alive + 0.42 * rear, 0.07 * Math.sin(t * 1.3) * alive);
    turn(rig.head, -0.2 * rear + 0.2 * snap, 0.14 * Math.sin(t * 0.9) * alive);
    for (const [side, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      turn(rig['fang' + side], -0.9 * rear + 0.3 * snap + 0.08 * Math.sin(t * 5 + s), 0, s * 0.2 * rear);
      // The front pair rises in threat.
      rig['leg1' + side].rotation.z += s * (0.62 * rear - 0.35 * snap);
      rig['knee1' + side].rotation.z += s * 0.5 * rear;
    }
    // The lunge brings the front legs down hard, but not through the grass.
    if (snap > 0.01) {
      soil.place(rig.root);
      for (const side of ['L', 'R']) soil.lay([rig['leg1' + side], rig['knee1' + side]], 0, 0.6);
    }
    if (fall) {
      // Over onto its back, with the legs drawn in above it.
      const over = smoothstep(fall, 0, 0.7);
      rig.root.rotation.z += 2.9 * over;
      rig.root.position.y += 0.5 * Math.sin(Math.PI * over);
      soil.drop(rig.root, trunk, smoothstep(fall, 0.35, 0.8), sink);
    }
  };
};
crawlers['Thicket spider'] = species(spider, stalk(0.08), { scale: 1.05 });

function mireling() {
  const s = new Sculpt([
    ['root', null, 0, 0.7, -0.1],
    ['head', 'root', 0, 0.86, 0.36],
    ['jaw', 'head', 0, 0.6, 0.3],
    ['lure1', 'head', 0, 1.26, 0.5],
    ['lure2', 'lure1', 0, 1.62, 0.66],
    ['armL', 'root', 0.52, 0.62, 0.3],
    ['foreL', 'armL', 0.72, 0.36, 0.34],
    ['pawL', 'foreL', 0.7, 0.12, 0.46],
    ['hipL', 'root', 0.5, 0.6, -0.5],
    ['shinL', 'hipL', 0.82, 0.62, -0.16],
    ['hockL', 'shinL', 0.8, 0.2, -0.56],
  ]);
  const c = dyes({ coat: 0x3f8a5c, dark: 0x143a44, lime: 0xb4d048, belly: 0xf0cf7c, mouth: 0x8a2c4a });
  const col = c.coat.clone();
  s.flesh(
    [
      ball('root', 0, 0.74, -0.28, 0.62, 0.52, 0.68, { pitch: -0.12 }),
      ball('root', 0, 1.02, -0.06, 0.46, 0.34, 0.5),
      ball('head', 0, 0.96, 0.4, 0.62, 0.32, 0.46),
      limb('head', [0.1, 0.84, 0.76, 0.12], [0.56, 0.82, 0.42, 0.13], { k: 0.12 }),
      ball('head', 0.36, 1.24, 0.46, 0.19, 0.2, 0.2, { k: 0.06 }),
      ball('head', 0, 1.04, 0.8, 0.16, 0.1, 0.12),
      ball('armL', 0.54, 0.62, 0.3, 0.19, 0.22, 0.2),
      limb('armL', [0.56, 0.6, 0.3, 0.17], [0.74, 0.36, 0.34, 0.12]),
      limb('foreL', [0.74, 0.36, 0.34, 0.12], [0.72, 0.1, 0.46, 0.13]),
      ball('hipL', 0.56, 0.56, -0.42, 0.27, 0.32, 0.4, { pitch: 0.4 }),
      limb('hipL', [0.6, 0.6, -0.4, 0.24], [0.84, 0.6, -0.14, 0.15]),
      limb('shinL', [0.84, 0.6, -0.14, 0.14], [0.82, 0.18, -0.56, 0.1]),
      limb('hockL', [0.82, 0.14, -0.56, 0.1], [0.86, 0.07, -0.14, 0.08], { wide: 1.3 }),
    ],
    (x, y, z) => {
      col.copy(c.coat).lerp(c.lime, 0.5 * ramp(0.85, 1.25, y) * ramp(-0.2, 0.6, z));
      const blots = Math.sin(z * 9 + 2 * y) + Math.cos(x * 10 - z * 2) + Math.sin(y * 11);
      col.lerp(c.dark, 0.8 * ramp(0.8, 1.5, blots) * ramp(0.6, 0.8, y));
      col.lerp(c.lime, 0.8 * ramp(1.1, 1.7, -blots) * ramp(0.6, 0.8, y));
      col.lerp(c.belly, (1 - ramp(0.5, 0.72, y - 0.12 * x)) * ramp(-0.6, 0.2, z) * (1 - ramp(0.56, 0.66, x)));
      col.lerp(c.dark, 0.5 * (1 - ramp(0.06, 0.2, y)));
      return col;
    },
    { step: 0.09, fine: [[2, 0.3, 1.0, 0.066]], layer: pelt.hide, grain: 0.75, lie: 0.8 },
  );
  // A bucket of a lower jaw with an underbite.
  s.flesh(
    [
      limb('jaw', [0.08, 0.6, 0.76, 0.14], [0.54, 0.62, 0.34, 0.14], { k: 0.12 }),
      ball('jaw', 0, 0.58, 0.36, 0.52, 0.17, 0.46),
    ],
    (x, y) =>
      col
        .copy(c.belly)
        .lerp(c.coat, 0.55 * ramp(0.52, 0.66, y))
        .lerp(c.mouth, ramp(0.69, 0.73, y)),
    { step: 0.075, layer: pelt.hide, grain: 0.8 },
  );
  for (let i = 0; i < 6; i++) {
    const q = 0.1 + i * 0.24,
      x = Math.sin(q) * 0.62,
      z = 0.34 + Math.cos(q) * 0.52,
      big = i === 1 ? 0.26 : 0.12 + 0.05 * (i % 2);
    s.spike([x, 0.68, z], [x * 1.05, 0.7 + big, z + 0.05], 0.085, ivory, {
      bone: 'jaw',
      pair: true,
      sides: 4,
      layer: pelt.plain,
    });
    if (i < 5)
      s.spike([x * 0.96 + 0.05, 0.78, z - 0.02], [x + 0.06, 0.66, z + 0.02], 0.065, ivory, {
        bone: 'head',
        pair: true,
        sides: 4,
        layer: pelt.plain,
      });
  }
  s.eye([0.4, 1.28, 0.62], [0.5, 0.12, 0.86], 0.26, 0.24, 0xffa21e, {
    slit: true,
    tilt: -0.2,
    lid: 0x1c3f38,
  });
  // Torn sail down the back and fins at elbow and heel.
  for (let i = 0; i < 9; i++) {
    const z = 0.28 - i * 0.14,
      { p, n } = s.on([0, 1.6, z]),
      high = 0.46 * Math.sin(((i + 1.4) / 10.4) * Math.PI) + 0.08;
    s.spike([0, p.y - 0.04, z], [0, p.y + high * n.y, z - 0.2], 0.05, [0x1c4a44, 0xe8f07a], {
      steps: 3,
      bone: i < 2 ? 'head' : 'root',
    });
    if (i < 8) {
      const next = s.on([0, 1.6, z - 0.14]).p,
        tall = 0.46 * Math.sin(((i + 2.4) / 10.4) * Math.PI) + 0.08;
      const dip = 0.72;
      s.sheet(
        [
          [0, p.y - 0.04, z],
          [0, next.y - 0.04, z - 0.14],
          [0, p.y + high * 0.5, z - 0.1],
          [0, next.y + tall * 0.5, z - 0.24],
          [0, p.y + high * 0.9, z - 0.18],
          [0, next.y + tall * dip, z - 0.31],
        ],
        2,
        i % 2 ? 0xe0683a : 0xd8883c,
        { layer: pelt.membrane, bone: i < 2 ? 'head' : 'root', tile: [0.3, 0.6] },
      );
    }
  }
  for (const [bone, from, to, w] of [
    ['foreL', [0.8, 0.44, 0.28], [1.1, 0.66, 0.04], 0.16],
    ['foreL', [0.8, 0.36, 0.3], [1.1, 0.42, 0.06], 0.14],
    ['head', [0.6, 0.96, 0.3], [0.98, 1.16, 0.0], 0.2],
    ['head', [0.62, 0.88, 0.3], [1.0, 0.92, -0.02], 0.18],
    ['head', [0.6, 0.78, 0.28], [0.92, 0.68, -0.02], 0.16],
  ])
    s.spike(from, to, w, [0x2c6a50, 0xd8883c, 0xe8f07a], {
      bone,
      pair: true,
      sides: 4,
      layer: pelt.membrane,
    });
  // Webbed hands and feet.
  for (const [bone, x, z, w] of [
    ['pawL', 0.72, 0.48, 0.15],
    ['hockL', 0.86, -0.14, 0.18],
  ])
    for (let k = -1; k <= 1; k++) {
      s.tube(
        [
          [x + k * 0.05, 0.12, z, 0.1],
          [x + k * w * 0.8, 0.09, z + 0.16, 0.075],
          [x + k * w * 1.4, 0.045, z + 0.32, 0.1, 0.07],
          [x + k * w * 1.5, 0.03, z + 0.38, 0],
        ],
        [0x3f8a5c, 0xe8c95a],
        { smooth: 1, sides: 6, layer: pelt.hide, bone, pair: true },
      );
      if (k < 1)
        s.sheet(
          [
            [x + k * 0.05, 0.1, z],
            [x + (k + 1) * 0.05, 0.1, z],
            [x + k * w * 1.1, 0.05, z + 0.24],
            [x + (k + 1) * w * 1.1, 0.05, z + 0.24],
          ],
          2,
          0xd8883c,
          { layer: pelt.membrane, bone, pair: true, tile: [0.3, 0.3] },
        );
    }
  // Marsh light swinging from its brow.
  s.tube(
    [
      [0, 1.18, 0.44, 0.1],
      [0, 1.44, 0.52, 0.06],
      [0, 1.64, 0.68, 0.045],
    ],
    0x2c6a50,
    { smooth: 2, layer: pelt.hide, bone: 'lure1' },
  );
  s.tube(
    [
      [0, 1.64, 0.68, 0.045],
      [0, 1.68, 0.86, 0.04],
      [0, 1.56, 0.96, 0.035],
    ],
    0x2c6a50,
    { smooth: 2, layer: pelt.hide, bone: 'lure2' },
  );
  s.tube(
    [
      [0, 1.58, 0.96, 0.03],
      [0, 1.5, 0.97, 0.16],
      [0, 1.4, 0.97, 0.15],
      [0, 1.33, 0.97, 0],
    ],
    [0xeaff9a, 0x8dffcf],
    { smooth: 2, sides: 9, layer: pelt.glow, bone: 'lure2' },
  );
  // Warts.
  for (const [x, z, r] of [
    [0.2, -0.3, 0.1],
    [0.42, -0.1, 0.08],
    [0.34, -0.56, 0.11],
    [0.5, -0.5, 0.07],
    [0.16, 0.05, 0.07],
    [0.52, 0.16, 0.06],
  ]) {
    const { p, n } = s.on([x, 1.4, z]);
    s.tube(
      [
        [p.x - n.x * 0.03, p.y - n.y * 0.03, p.z - n.z * 0.03, r * 1.7],
        [p.x + n.x * r * 0.4, p.y + n.y * r * 0.4, p.z + n.z * r * 0.4, r * 1.2, r * 1.2, 1.2],
        [p.x + n.x * r * 0.7, p.y + n.y * r * 0.7, p.z + n.z * r * 0.7, 0],
      ],
      0xb4d048,
      { sides: 7, layer: pelt.hide, pair: true, coat: true },
    );
  }
  return s;
}
crawlers.Mireling = species(
  mireling,
  (rig, group) => {
    const feel = mood(group);
    const step = legs(rig, { beats: [0, 0, 0.12, 0.12], reach: 0.5, fold: 0.5 }),
      soil = footing(rig);
    return (t, moving, since = 9, casting = false) => {
      const { go, wind, hit, fall, alive } = feel(t, moving, since, casting);
      const hop = (t * 1.5) % 1,
        air = go * bump(hop / 0.62),
        squash = go * bump((hop - 0.6) / 0.4) + 0.4 * Math.max(0, -hit);
      const snap = Math.max(0, hit),
        gulp = Math.sin(t * 2.1) * alive;
      step(hop, go * 0.8, fall, squash);
      shift(rig.root, 0, 0.46 * air - 0.13 * squash + 0.012 * gulp, 0.36 * hit);
      turn(rig.root, -0.26 * go * Math.sin(hop * tau) - 0.3 * wind + 0.12 * snap);
      rig.root.scale.set(1 + 0.05 * squash + 0.008 * gulp, 1 - 0.07 * squash, 1);
      turn(
        rig.head,
        0.03 * gulp - 0.24 * wind - 0.3 * Math.max(0, -hit),
        0.12 * Math.sin(t * 0.8) * alive * (1 - go),
      );
      turn(
        rig.jaw,
        0.05 +
          0.05 * gulp +
          0.62 * wind +
          1.5 * Math.max(0, -hit) +
          0.7 * bump(since / 0.26) * alive +
          0.4 * fall,
      );
      turn(
        rig.lure1,
        0.12 * Math.sin(t * 1.7) + 0.4 * air - 0.3 * squash,
        0,
        0.12 * Math.sin(t * 1.3) * alive,
      );
      turn(rig.lure2, 0.2 * Math.sin(t * 1.7 - 0.8) + 0.5 * air, 0, 0.2 * Math.sin(t * 1.3 - 0.8) * alive);
      if (fall) {
        rig.root.rotation.z += 2.85 * smoothstep(fall, 0, 0.7);
        soil.drop(rig.root, [rig.root, rig.head], smoothstep(fall, 0.25, 0.7), 0.4);
      }
    };
  },
  { scale: 0.98 },
);

// Upper and lower wing outlines as [distance along the span, leading edge, trailing edge].
const foreWing = [
  [0, 0.12, -0.2],
  [0.2, 0.36, -0.44],
  [0.45, 0.7, -0.58],
  [0.7, 0.98, -0.56],
  [0.9, 1.1, -0.2],
  [1, 1.02, 0.3],
];
const hindWing = [
  [0, 0.04, -0.2],
  [0.25, 0.06, -0.66],
  [0.5, 0.0, -1.0],
  [0.72, -0.12, -1.28],
  [0.88, -0.4, -1.52],
  [1, -0.9, -1.72],
];
function moth() {
  const s = new Sculpt([
    ['root', null, 0, 1.3, 0],
    ['head', 'root', 0, 1.42, 0.42],
    ['belly', 'root', 0, 1.22, -0.2],
    ['belly2', 'belly', 0, 1.0, -0.6],
    ['foreL', 'root', 0.16, 1.46, 0.12],
    ['foretipL', 'foreL', 0.98, 1.6, 0.4],
    ['hindL', 'root', 0.14, 1.36, -0.08],
    ['leg1L', 'root', 0.14, 1.12, 0.2],
    ['leg2L', 'root', 0.16, 1.1, 0.0],
  ]);
  const c = dyes({
    coat: 0x7c5cc8,
    dark: 0x24184a,
    cream: 0xf4e2ff,
    teal: 0x3fe0e8,
    rose: 0xf07ac8,
    gold: 0xffd06a,
  });
  const col = c.coat.clone();
  s.flesh(
    [
      ball('root', 0, 1.34, 0.08, 0.25, 0.26, 0.32),
      ball('head', 0, 1.42, 0.46, 0.17, 0.16, 0.16),
      limb('belly', [0, 1.24, -0.2, 0.19], [0, 1.02, -0.6, 0.18]),
      limb('belly2', [0, 1.02, -0.6, 0.18], [0, 0.76, -0.96, 0.05]),
    ],
    (x, y, z) => {
      col.copy(c.coat).lerp(c.cream, ramp(0.0, 0.3, z));
      if (z < -0.16)
        col
          .lerp(c.dark, 0.8 * ramp(-0.2, 0.3, Math.sin(z * 26)))
          .lerp(c.gold, 0.6 * ramp(0.4, 0.9, -Math.sin(z * 26)));
      return col;
    },
    { step: 0.06, grain: 1.7 },
  );
  // Fluffy ruff.
  for (let row = 0; row < 3; row++)
    for (let i = 0; i < 7; i++) {
      const q = 0.15 + (i + (row % 2) * 0.5) * 0.42;
      s.lock(
        [Math.sin(q) * 0.24, 1.36 + Math.cos(q) * 0.24, 0.32 - row * 0.14],
        [Math.sin(q) * 0.5, Math.cos(q) * 0.3 - 0.2, -0.8],
        0.27,
        0.13,
        row ? 0xb79af0 : 0xf4e2ff,
        { tip: row === 1 ? 0xf4e2ff : 0xffffff, rise: 0.6, pair: true },
      );
    }
  s.eye([0.13, 1.45, 0.54], [0.8, 0.1, 0.6], 0.17, 0.17, 0x57f4ff, { out: 0.03 });
  // Feathered antennae.
  const horn = [
    [0.06, 1.54, 0.52],
    [0.18, 1.82, 0.66],
    [0.38, 2.0, 0.7],
    [0.58, 2.04, 0.62],
  ];
  s.tube(
    horn.map((p, i) => [...p, 0.035 - i * 0.008]),
    0xffd06a,
    { smooth: 3, sides: 4, bone: 'head', pair: true, layer: pelt.plain },
  );
  for (let i = 1; i < 10; i++) {
    const t = (i / 10) * 3,
      k = Math.min(2, Math.floor(t)),
      p = horn[k].map((n, j) => n + (horn[k + 1][j] - n) * (t - k));
    for (const d of [-1, 1])
      s.tuft(p, [0.25, -0.1 * d + 0.35, d * 0.9], 0.2 * Math.sin((i / 10) * Math.PI) + 0.05, 0.05, 0xffd06a, {
        tip: 0xfff0c0,
        sides: 3,
        steps: 2,
        bone: 'head',
        pair: true,
        coat: false,
      });
  }
  // Wings are painted point by point: dark veins, a scalloped border, and a luminous eye on each.
  const wing = (outline, span, base, eye, bones, lift) => {
    const nu = 26,
      nv = 18,
      points = [],
      colors = [],
      uv = [],
      faces = [];
    const edge = (u) => {
      const t = u * (outline.length - 1),
        i = Math.min(outline.length - 2, Math.floor(t)),
        f = t - i;
      return outline[i].map((n, k) => n + (outline[i + 1][k] - n) * f);
    };
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const [along, lead, trail] = edge(i / nu),
          v = j / nv;
        const scallop = 0.035 * Math.abs(Math.sin((i / nu) * 17)) * v * v;
        const x = along * span,
          z = lead + (trail + scallop - lead) * v;
        points.push(
          new Vector3(
            base[0] + x,
            base[1] + lift * x - 0.12 * (v - 0.4) ** 2 * x + 0.02 * Math.sin(v * 22),
            base[2] + z,
          ),
        );
        const d = Math.hypot(x - eye[0], z - eye[1]) / eye[2];
        const rim = Math.min(v, 1 - v, 1 - i / nu) * 1;
        col
          .copy(c.coat)
          .lerp(c.rose, 0.7 * ramp(0.1, 0.9, i / nu))
          .lerp(c.dark, 0.5 * (1 - ramp(0, 0.24, i / nu)));
        col.lerp(c.cream, 0.85 * near(0.02, 0.07, v - 0.72 - 0.05 * Math.sin(i * 1.1)));
        col.lerp(c.dark, 0.9 * (1 - ramp(0.05, 0.13, rim)));
        col.lerp(c.dark, 1 - ramp(1.0, 1.22, d));
        const vein = 0.72 + 0.36 * ramp(0.12, 0.5, Math.abs(Math.sin(v * 9 + i * 0.12)));
        colors.push(col.r * vein, col.g * vein, col.b * vein);
        uv.push(v * 1.2, i / nu);
        if (i < nu && j < nv) {
          const q = j * (nu + 1) + i;
          faces.push(q, q + nu + 1, q + 1, q + 1, q + nu + 1, q + nu + 2);
        }
      }
    s.guide(bones);
    s.patch(points, faces, colors, uv, { layer: pelt.plume, coat: true, pair: true });
    // The eye itself gives off light: crisp rings floated just clear of both faces of the wing.
    const around = 24,
      rings = [
        [0, c.dark],
        [0.3, c.dark],
        [0.36, c.teal],
        [0.64, c.teal],
        [0.72, c.gold],
        [0.94, c.gold],
        [1.02, c.dark],
      ];
    for (const side of [-1, 1]) {
      const spots = [],
        dabs = [],
        cells = [];
      rings.forEach(([r, tint], j) => {
        for (let i = 0; i <= around; i++) {
          const a = (i / around) * Math.PI * 2,
            x = eye[0] + r * eye[2] * Math.cos(a),
            z = eye[1] + r * eye[2] * Math.sin(a) * (1 - 0.18 * Math.cos(a)),
            [, lead, trail] = edge(Math.min(1, x / span)),
            v = (z - lead) / (trail - lead);
          const y = lift * x - 0.12 * (v - 0.4) ** 2 * x + 0.02 * Math.sin(v * 22);
          spots.push(new Vector3(base[0] + x, base[1] + y + side * 0.022, base[2] + z));
          dabs.push(tint.r, tint.g, tint.b);
          if (j && i < around) {
            const q = (j - 1) * (around + 1) + i;
            cells.push(q, q + around + 1, q + 1, q + 1, q + around + 1, q + around + 2);
          }
        }
      });
      s.patch(spots, cells, dabs, Array(spots.length * 2).fill(0), { layer: pelt.glow, pair: true });
    }
  };
  wing(
    foreWing,
    1.75,
    [0.14, 1.46, 0.1],
    [1.1, 0.26, 0.36],
    [
      limb('foreL', [0.14, 1.46, 0.12, 0.2], [0.8, 1.6, 0.2, 0.4]),
      limb('foretipL', [1.2, 1.68, 0.4, 0.4], [1.8, 1.8, 0.5, 0.4]),
    ],
    0.22,
  );
  wing(
    hindWing,
    1.05,
    [0.14, 1.34, -0.06],
    [0.6, -0.72, 0.24],
    [limb('hindL', [0.14, 1.34, -0.06, 0.1], [0.9, 1.4, -1.1, 0.4])],
    0.08,
  );
  for (const i of [1, 2])
    s.tube(
      [
        [0.14, 1.14, 0.22 - i * 0.12, 0.06],
        [0.34, 0.96, 0.28 - i * 0.14, 0.05],
        [0.28, 0.72, 0.34 - i * 0.2, 0.035],
        [0.32, 0.6, 0.36 - i * 0.2, 0],
      ],
      0x4a347c,
      { smooth: 1, sides: 5, bone: 'leg' + i + 'L', pair: true, layer: pelt.fur },
    );
  return s;
}
crawlers['Moon moth'] = species(
  moth,
  (rig, group) => {
    const feel = mood(group),
      soil = footing(rig);
    return (t, moving, since = 9, casting = false) => {
      const { go, wind, hit, fall, alive } = feel(t, moving, since, casting);
      const beat = Math.sin(t * (9 + 4 * go)),
        late = Math.sin(t * (9 + 4 * go) - 0.7);
      shift(
        rig.root,
        0.05 * Math.sin(t * 1.1) * alive,
        (0.16 * Math.sin(t * 1.9) - 0.07 * beat) * alive - 0.96 * smoothstep(fall, 0, 0.8),
        0.6 * hit,
      );
      turn(
        rig.root,
        (0.05 + 0.26 * go - 0.4 * wind + 0.5 * Math.max(0, hit)) * alive,
        0,
        0.06 * Math.sin(t * 1.3) * alive,
      );
      turn(rig.head, -0.1 * go + 0.1 * Math.sin(t * 1.6) * alive);
      turn(rig.belly, 0.1 * beat * alive + 0.4 * Math.max(0, hit));
      turn(rig.belly2, 0.14 * late * alive + 0.4 * Math.max(0, hit));
      for (const [side, s] of [
        ['L', 1],
        ['R', -1],
      ]) {
        turn(
          rig['fore' + side],
          0,
          s * -0.12 * go,
          s * ((0.24 + 0.62 * beat + 0.3 * wind) * alive - 0.12 * fall),
        );
        turn(rig['foretip' + side], 0, 0, s * (0.24 * late - 0.05) * alive);
        turn(rig['hind' + side], 0, 0, s * ((0.1 + 0.46 * late + 0.2 * wind) * alive - 0.1 * fall));
        turn(rig['leg1' + side], 0.3 * go + 0.1 * late);
        turn(rig['leg2' + side], 0.4 * go + 0.1 * beat);
      }
      if (fall) soil.drop(rig.root, [rig.root, rig.belly, rig.belly2], smoothstep(fall, 0.5, 0.9), 0.16);
    };
  },
  { scale: 1.02 },
);
