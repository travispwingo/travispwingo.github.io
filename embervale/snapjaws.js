import { Sculpt, species, sixfold, ball, limb, ramp } from './sculpt.js';
import { MathUtils } from './lib/three.module.min.js';
import { pelt } from './pelt.js';
import { mood, turn, shift, chain, scuttle, sway, bump } from './gait.js';
import { footing } from './ground.js';
import { ivory, dyes } from './details.js';

// The long jaws of Mistfen, and the oldest of them, which has lain still so long that the fen grew over it.
export const snapjaws = {};
const { smoothstep } = MathUtils;
const tau = Math.PI * 2;
const young = {
  coat: 0x3f7a4a, dark: 0x173a38, belly: 0xe6cf86, lime: 0x9cc64a, mouth: 0xb4485a,
  ridge: [0x1d4238, 0x4f8a4a, 0xd8e08a],
};
function crocolisk(look = young) {
  const at = [
    [
      [0.3, 0.42, 0.74],
      [0.68, 0.46, 0.8],
      [0.74, 0.1, 0.92],
    ],
    [
      [0.38, 0.42, 0.06],
      [0.8, 0.48, 0.04],
      [0.88, 0.1, 0.12],
    ],
    [
      [0.32, 0.42, -0.6],
      [0.72, 0.5, -0.66],
      [0.8, 0.1, -0.6],
    ],
  ];
  const tail = [
    [0, 0.46, -0.9],
    [0, 0.44, -1.3],
    [0, 0.4, -1.7],
    [0, 0.35, -2.1],
    [0, 0.31, -2.5],
    [0, 0.29, -2.9],
  ];
  const s = new Sculpt([
    ['root', null, 0, 0.46, -0.2],
    ['chest', 'root', 0, 0.48, 0.4],
    ['neck', 'chest', 0, 0.5, 0.92],
    ['head', 'neck', 0, 0.52, 1.24],
    ['jaw', 'head', 0, 0.42, 1.24],
    ['hips', 'root', 0, 0.46, -0.42],
    ...tail.map((p, i) => ['tail' + (i + 1), i ? 'tail' + i : 'hips', ...p]),
    ...at.flatMap(([hip, knee], i) => [
      ['leg' + (i + 1) + 'L', ['chest', 'root', 'hips'][i], ...hip],
      ['knee' + (i + 1) + 'L', 'leg' + (i + 1) + 'L', ...knee],
    ]),
  ]);
  const { ridge, ...tones } = look;
  const c = dyes(tones);
  const col = c.coat.clone();
  const paint = (x, y, z) => {
    col.copy(c.coat);
    const band = Math.sin(z * 7.5 + 0.7 * Math.sin(x * 9));
    col.lerp(c.dark, 0.7 * ramp(0.1, 0.7, band) * ramp(0.4, 0.55, y));
    col.lerp(c.lime, 0.45 * ramp(0.2, 0.9, -band) * ramp(0.4, 0.5, y));
    col.lerp(c.belly, 1 - ramp(0.28, 0.4, y));
    if (z > 1.25) col.lerp(c.lime, 0.35 * ramp(1.6, 2.2, z));
    return col;
  };
  s.flesh(
    [
      ball('chest', 0, 0.5, 0.46, 0.41, 0.27, 0.56),
      ball('root', 0, 0.5, -0.16, 0.48, 0.31, 0.62),
      ball('hips', 0, 0.49, -0.66, 0.37, 0.27, 0.4),
      limb('neck', [0, 0.5, 0.86, 0.29], [0, 0.52, 1.2, 0.25], { wide: 1.2 }),
      ...tail.map((p, i) =>
        limb(
          'tail' + (i + 1),
          [...p, 0.25 - i * 0.036],
          [...(tail[i + 1] || [0, 0.28, -3.3]), i === 5 ? 0.02 : 0.214 - i * 0.036],
          { wide: 0.86 },
        ),
      ),
      ball('head', 0, 0.57, 1.36, 0.3, 0.17, 0.27),
      limb('head', [0, 0.55, 1.48, 0.15], [0, 0.5, 2.24, 0.095], { wide: 1.55 }),
      ball('head', 0, 0.54, 2.32, 0.17, 0.1, 0.12),
      ball('head', 0.07, 0.63, 2.34, 0.055, 0.045, 0.07, { k: 0.03 }),
      ball('head', 0.15, 0.7, 1.46, 0.085, 0.09, 0.14, { k: 0.04 }),
      ...at.flatMap(([hip, knee, foot], i) => [
        limb('leg' + (i + 1) + 'L', [hip[0], hip[1], hip[2], 0.17], [...knee, 0.13]),
        limb('knee' + (i + 1) + 'L', [...knee, 0.13], [...foot, 0.1]),
        ball('knee' + (i + 1) + 'L', foot[0] + 0.03, 0.07, foot[2] + 0.08, 0.14, 0.07, 0.17),
      ]),
    ],
    paint,
    {
      step: 0.086,
      fine: [
        [2, 1.3, 2.5, 0.06],
        [1, -0.1, 0.18, 0.06],
      ],
      layer: pelt.scales,
      grain: 1.35,
      lie: 1.35,
    },
  );
  s.flesh(
    [limb('jaw', [0, 0.36, 1.26, 0.14], [0, 0.35, 2.2, 0.075], { wide: 1.65 })],
    (x, y) => col.copy(c.belly).lerp(c.mouth, ramp(0.39, 0.43, y)),
    { step: 0.062, layer: pelt.scales, grain: 1.7, coat: false },
  );
  // Interlocking teeth along both jaws, longest at the front.
  for (let i = 0; i < 8; i++) {
    const z = 1.52 + i * 0.105,
      x = 0.235 - i * 0.013,
      big = i === 6 || i === 2 ? 0.17 : 0.1;
    s.spike([x, 0.5, z], [x * 1.12, 0.5 - big, z + 0.01], 0.06, ivory, {
      bone: 'head',
      pair: true,
      sides: 4,
      layer: pelt.plain,
    });
    if (i < 7)
      s.spike([x * 0.98, 0.38, z + 0.05], [x * 1.12, 0.38 + big * 0.9, z + 0.06], 0.055, ivory, {
        bone: 'jaw',
        pair: true,
        sides: 4,
        layer: pelt.plain,
      });
  }
  s.eye([0.215, 0.73, 1.52], [0.85, 0.3, 0.55], 0.12, 0.1, 0xffc21e, { slit: true });
  // Armour: keeled scutes in four rows down the back, merging into one tall crest on the tail.
  for (let i = 0; i < 12; i++) {
    const z = 0.98 - i * 0.165,
      w = 0.13 + 0.03 * Math.sin((i / 11) * Math.PI);
    for (const [x, k] of [
      [0.1, 1],
      [0.28, 0.82],
    ]) {
      const { p } = s.on([x * (i > 9 ? 0.8 : 1), 1, z]);
      s.spike(
        [p.x, p.y - 0.05, p.z + 0.07],
        [p.x * 1.1, p.y + 0.15 * k, p.z - 0.13],
        w * 1.5 * k,
        ridge,
        { pair: true, sides: 5, coat: true, steps: 2, bone: i < 5 ? 'chest' : i < 9 ? 'root' : 'hips', layer: pelt.horn },
      );
    }
  }
  for (let i = 0; i < 15; i++) {
    const z = -1.0 - i * 0.15,
      { p } = s.on([0, 1, z]),
      k = 1.15 - i * 0.05;
    s.spike(
      [0, p.y - 0.05, z + 0.06],
      [0, p.y + 0.24 * k, z - 0.12],
      0.19 * k,
      ridge,
      { sides: 5, coat: true, steps: 2, layer: pelt.horn },
    );
  }
  for (let i = 0; i < 3; i++)
    s.spike(
      [0.24, 0.6, 1.24 - i * 0.12],
      [0.4 - i * 0.02, 0.72, 1.02 - i * 0.14],
      0.11,
      ridge,
      { pair: true, sides: 5, bone: 'head', coat: true },
    );
  at.forEach(([, , foot], i) => {
    for (let k = -1; k <= 1; k++)
      s.spike(
        [foot[0] + 0.03 + k * 0.085, 0.07, foot[2] + 0.18],
        [foot[0] + 0.05 + k * 0.12, 0, foot[2] + 0.36],
        0.075,
        [0x4f8a4a, 0x2c2a20],
        { bone: 'knee' + (i + 1) + 'L', pair: true, sides: 4, bend: [0, 0.03, 0] },
      );
  });
  return s;
}
const crawl = (sink) => (rig, group) => {
  const feel = mood(group),
    step = scuttle(rig, 3, { reach: 0.52, rise: 0.66, curl: [0.3, 0.5] }),
    knees = [1, 2, 3].flatMap((i) => ['L', 'R'].map((side) => [rig['knee' + i + side], rig['leg' + i + side]])),
    tail = chain(rig, 'tail'),
    soil = footing(rig);
  return (t, moving, since = 9, casting = false) => {
    const { go, wind, hit, fall, alive } = feel(t, moving, since, casting);
    const snap = Math.max(0, hit),
      coil = Math.max(0, -hit) * 2.4,
      beat = t * 1.5 * tau;
    step(t * 1.5, go, fall * 0.5);
    // Short legs have to come well off the ground, so the knee gives back a part of what it folds.
    for (const [knee, hip] of knees) knee.rotation.z += 0.25 * go * hip.rotation.z;
    // On the move one wave runs from the neck to the tip of the tail, wider as it goes. Every joint knows which way
    // its part of the body points, and turns only by what the part in front of it has not turned already. The
    // shoulders swing with the forefeet.
    const idle = 0.07 * alive * (1 - go),
      way = (i) => go * alive * (0.24 + 0.035 * i) * Math.sin(beat - 0.62 * i) + idle * Math.sin(t - 0.6 * i);
    const bob = Math.abs(Math.sin(beat)) * go * alive;
    shift(rig.root, -0.05 * go * Math.sin(beat), 0.015 * Math.sin(t * 1.8) * alive + 0.05 * bob, 0.35 * snap - 0.14 * coil);
    turn(rig.root, 0, way(2), 0.07 * go * alive * Math.sin(beat + 0.4));
    turn(rig.chest, -0.06 * coil - 0.1 * wind, way(0) - way(2));
    // The head swings back, so that the eyes stay on whatever it is after.
    turn(
      rig.neck,
      -0.18 * coil - 0.3 * wind + 0.06 * snap,
      -0.75 * way(0) + 0.3 * snap * Math.sin(since * 40),
    );
    turn(rig.head, -0.2 * wind - 0.16 * coil, 0.12 * Math.sin(t * 0.6) * alive * (1 - go) - 0.15 * way(0));
    turn(rig.hips, 0, way(4) - way(2), -0.1 * go * alive * Math.sin(beat + 0.4));
    const yawn = Math.max(0, Math.sin(t * 0.37)) ** 8 * (1 - go) * alive;
    turn(
      rig.jaw,
      0.06 + 0.5 * yawn + 0.42 * coil + 0.6 * wind + 0.4 * bump(since / 0.22) * alive + 0.3 * fall,
    );
    sway(tail, t, { speed: 1.1, wide: (0.1 + 0.18 * wind) * alive * (1 - go), wave: 0.75 });
    tail.forEach((bone, i) => (bone.rotation.y += go * (way(5 + i) - way(4 + i))));
    if (fall) {
      rig.root.rotation.z += 2.85 * smoothstep(fall, 0, 0.75);
      rig.root.position.y += 0.3 * Math.sin(Math.PI * smoothstep(fall, 0, 0.75));
      soil.drop(rig.root, [rig.root, rig.chest, rig.hips], smoothstep(fall, 0.35, 0.8), sink);
      soil.lay([rig.neck, rig.head], 0, 0.7 * fall);
      soil.lay(tail, 0, 0.7 * fall);
    }
  };
};
snapjaws.Crocolisk = species(crocolisk, crawl(0.12), { scale: 1.16 });

// Old Weedmaw: weed for a mane, bulrushes and barnacles on the back, one milky eye and somebody's harpoon.
const drowned = {
  coat: 0x46603c, dark: 0x1a2822, belly: 0xb4a878, lime: 0x86a03c, mouth: 0x8a3a4a,
  ridge: [0x14221c, 0x4a603a, 0xb4b878],
};
const weed = [0x0e1c0c, 0x2c4a18, 0x6e8a34];
function weedmaw() {
  const s = crocolisk(drowned);
  const strand = (x, z, dir, long, bone, k) =>
    s.quill(
      s.on([x, 0.95, z]).p.toArray().map((n, i) => n + (i === 1 ? -0.02 : 0)), dir, long, 0.13, weed,
      { layer: pelt.mane, droop: 0.62, bow: 0.14, steps: 4, cup: 0.05, bone, coat: false, pair: k }
    );
  // Weed trails from both flanks, longer towards the middle and never in step from one side to the other.
  for (let i = 0; i < 13; i++) {
    const z = 0.98 - i * 0.155,
      long = 0.42 + 0.2 * Math.sin((i / 12) * Math.PI) + 0.09 * Math.sin(i * 2.7);
    for (const side of [1, -1])
      strand(
        side * (0.3 + 0.05 * Math.sin(i * 1.9 + side)), z + 0.05 * Math.sin(i * 3 + side),
        [side, 0.16, -0.5 + 0.3 * Math.sin(i + side)], long, i < 5 ? 'chest' : 'root', false
      );
  }
  for (let i = 0; i < 6; i++)
    for (const side of [1, -1])
      strand(
        side * 0.1, -1.05 - i * 0.24, [side, 0.1, -0.7], 0.34 - 0.03 * i,
        'tail' + Math.min(6, 1 + Math.floor(i * 0.7)), false
      );
  for (const side of [1, -1])
    for (const [z, long] of [[1.3, 0.34], [1.18, 0.42], [1.05, 0.46]]) // prettier-ignore
      strand(side * 0.22, z, [side, 0.1, -0.6], long, z > 1.2 ? 'head' : 'neck', false);
  // Lily pads that came up with it, and bulrushes that took root.
  for (const [x, z, r, turnOf] of [[0.2, 0.44, 0.2, 0.3], [-0.26, 0.02, 0.23, 2], [0.24, -0.46, 0.19, 4]]) { // prettier-ignore
    const { p } = s.on([x, 1.1, z]);
    const pad = Array.from({ length: 11 }, (_, i) => [Math.cos(0.28 + i * 0.57), Math.sin(0.28 + i * 0.57)]);
    s.plate(
      [p.x, p.y + 0.13, p.z], [r, r, r], [-1.45, turnOf, x * 0.6], 0x6a9a3c,
      {
        outline: [[0.12, 0], ...pad], rise: 0.05, layer: pelt.scales, bone: z > 0.3 ? 'chest' : 'root',
        rim: 0xa8c050,
      }
    );
  }
  for (
    const [x, z, tall, lean] of [
      [0.06, 0.12, 0.86, 0.1], [-0.05, -0.06, 1.04, -0.12], [0.12, -0.2, 0.7, 0.2], [-0.12, 0.26, 0.6, -0.24],
    ]
  ) {
    const p = s.on([x, 1.1, z]).p,
      up = (t) => [p.x + lean * tall * t, p.y - 0.04 + tall * t, p.z - 0.2 * tall * t * t];
    s.tube(
      [[...up(0), 0.03], [...up(0.6), 0.022], [...up(1), 0.012]], [0x3a5a20, 0x9aa850],
      { sides: 4, layer: pelt.plain, bone: 'root' }
    );
    s.tube(
      [[...up(0.66), 0.03], [...up(0.68), 0.07], [...up(0.88), 0.07], [...up(0.9), 0.02]],
      [0x4a2a18, 0x7a4a28], { sides: 6, layer: pelt.fur, bone: 'root' }
    );
    s.quill(
      up(0.05), [lean * 3 + 0.4, 1, -0.3], tall * 0.8, 0.07, [0x2c4c1c, 0x7a9a3c],
      { layer: pelt.plain, droop: 0.3, up: [1, 0, 0], bone: 'root', coat: false }
    );
  }
  // Barnacles, thickest where the armour is oldest.
  for (const [x, y, z, r, bone] of [
    [0.36, 0.8, 0.5, 0.07, 'chest'], [0.44, 0.7, 0.4, 0.05, 'chest'], [0.42, 0.74, 0.62, 0.045, 'chest'],
    [-0.4, 0.78, 0.3, 0.065, 'chest'], [-0.46, 0.68, 0.2, 0.05, 'root'], [0.46, 0.72, -0.3, 0.065, 'root'],
    [-0.42, 0.74, -0.5, 0.06, 'root'], [-0.36, 0.8, -0.38, 0.045, 'root'], [0.14, 0.8, 1.36, 0.055, 'head'],
    [-0.1, 0.8, 1.42, 0.06, 'head'], [-0.03, 0.78, 1.56, 0.04, 'head'], [0.08, 0.62, 2.1, 0.04, 'head'],
  ]) { // prettier-ignore
    const { p, n } = s.on([x, y, z]),
      q = p.clone().addScaledVector(n, r * 1.3);
    s.husk(
      [
        [p.x, p.y, p.z, r * 2.3, r * 2.3, 0.8], [q.x, q.y, q.z, r * 1.2, r * 1.2, 1.1],
        [p.x, p.y, p.z, r * 0.3, r * 0.3, 0.2],
      ],
      [0xb8b0a0, 0xe8e0cc], { section: sixfold, layer: pelt.shell, bone }
    );
  }
  s.plate(
    [-0.243, 0.752, 1.532], [0.05, 0.042, 0.05], [-0.25, -1.0, 0], 0xd8e4dc,
    { layer: pelt.sleek, bone: 'head', rise: 0.5 }
  );
  // The harpoon went in deep and stayed; the rope rotted off.
  const h = s.on([-0.2, 1, -0.72]).p;
  s.tube(
    [
      [h.x, h.y - 0.06, h.z, 0.045], [h.x - 0.2, h.y + 0.5, h.z - 0.24, 0.045],
      [h.x - 0.34, h.y + 0.92, h.z - 0.42, 0.035],
    ],
    [0x4a3628, 0x9a7a54], { sides: 6, layer: pelt.leather, bone: 'root' }
  );
  s.tube(
    [[h.x - 0.02, h.y + 0.04, h.z - 0.02, 0.065], [h.x - 0.06, h.y + 0.16, h.z - 0.07, 0.065]], 0x6a5a58,
    { sides: 6, layer: pelt.armour, bone: 'root' }
  );
  s.tube(
    [
      [h.x - 0.3, h.y + 0.8, h.z - 0.37, 0.06], [h.x - 0.34, h.y + 0.62, h.z - 0.5, 0.03],
      [h.x - 0.36, h.y + 0.4, h.z - 0.54, 0.024],
    ],
    0xa89468, { sides: 4, layer: pelt.leather, bone: 'root' }
  );
  return s;
}
snapjaws.Weedmaw = species(weedmaw, crawl(0.92), { scale: 1.16 });
