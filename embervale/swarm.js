import { Sculpt, species, sixfold, ball, ramp } from './sculpt.js';
import { MathUtils } from './lib/three.module.min.js';
import { pelt } from './pelt.js';
import { mood, turn, shift } from './gait.js';
import { near, dyes } from './details.js';
import { footing } from './ground.js';
import { Beast, lump } from './anatomy.js';
import { eye } from './features.js';
import { shank, stalk } from './crawlers.js';
import { calm } from './lumber.js';

// Hard little horrors: the wasp of Amberwood and the crystal spider of Violet Reach.
export const swarm = {};
const { clamp, smoothstep } = MathUtils;
const tau = Math.PI * 2;

function wasp() {
  const s = new Sculpt([
    ['root', null, 0, 1.34, 0],
    ['head', 'root', 0, 1.44, 0.36],
    ['jawL', 'head', 0.06, 1.34, 0.52],
    ['belly', 'root', 0, 1.36, -0.22],
    ['belly2', 'belly', 0, 1.18, -0.6],
    ['sting', 'belly2', 0, 0.82, -0.72],
    ['foreL', 'root', 0.12, 1.54, 0.06],
    ['hindL', 'root', 0.12, 1.5, -0.08],
    ['leg1L', 'root', 0.12, 1.24, 0.18],
    ['leg2L', 'root', 0.13, 1.2, 0.04],
    ['leg3L', 'root', 0.12, 1.2, -0.1],
  ]);
  const c = dyes({ gold: 0xf2a81c, dark: 0x1e1418, rust: 0x9a4418 });
  const col = c.gold.clone();
  s.flesh(
    [
      ball('root', 0, 1.38, 0.04, 0.21, 0.2, 0.26),
      ball('root', 0, 1.46, 0.0, 0.17, 0.15, 0.2),
      ball('head', 0, 1.44, 0.4, 0.17, 0.17, 0.12),
      ball('belly', 0, 1.38, -0.24, 0.05, 0.05, 0.08),
    ],
    (x, y, z) => {
      // A collar of gold on a black thorax, a gold mask on a dark head.
      col.copy(c.dark).lerp(c.gold, near(0.03, 0.05, z - 0.2 + 0.4 * Math.abs(y - 1.4)) * ramp(1.2, 1.3, y));
      col.lerp(c.gold, ramp(0.34, 0.4, z) * (1 - ramp(0.09, 0.12, x)) * (1 - ramp(1.5, 1.54, y)));
      col.lerp(c.rust, 0.8 * near(0.03, 0.05, x - 0.09, (z - 0.02) * 0.3) * ramp(1.5, 1.56, y));
      return col;
    },
    { step: 0.052, layer: pelt.fur, grain: 2, lie: 1 },
  );
  // Seven overlapping rings, gold with a black edge, down to the sting.
  const path = [
    [0, 1.4, -0.28, 0.2], [0, 1.4, -0.4, 0.42], [0, 1.33, -0.54, 0.52], [0, 1.21, -0.66, 0.5],
    [0, 1.07, -0.73, 0.42], [0, 0.94, -0.75, 0.3], [0, 0.83, -0.73, 0.17],
  ];
  for (let i = 0; i < 6; i++) {
    const [p, q] = [path[i], path[i + 1]];
    s.scute(p.slice(0, 3), q.slice(0, 3), [p[3], p[3]], [q[3], q[3]], i % 2 ? [
      0x2a1a18, 0x3a221c, 0x1e1418,
    ] : [0xffb820, 0xf2a01c, 0x3a1e14], {
      up: [0, 1, -0.4],
      flare: 1.06,
      bone: i < 2 ? 'belly' : i < 5 ? 'belly2' : 'sting',
      section: Array.from({ length: 9 }, (_, k) => [Math.sin((k / 9) * tau), Math.cos((k / 9) * tau)]),
      edges: false,
    });
  }
  s.husk(
    [[0, 0.86, -0.74, 0.1, 0.1, 0.7], [0, 0.72, -0.68, 0.06, 0.06, 1], [0, 0.56, -0.56, 0, 0, 1.4]],
    [0x2a1a18, 0x4a2a1c, 0xc8f060], { section: sixfold, bone: 'sting' }
  );
  // Eyes like split almonds, saw jaws, feelers.
  s.tube(
    [[0.09, 1.34, 0.45, 0.03], [0.125, 1.44, 0.44, 0.11, 0.12], [0.11, 1.55, 0.4, 0.03]],
    [0x4a0c10, 0xd83a20, 0x7a1414],
    { sides: 8, smooth: 2, layer: pelt.shell, tile: [0.4, 0.4], bone: 'head', pair: true }
  );
  s.plate(
    [0.155, 1.48, 0.47], [0.018, 0.026, 0.02], [0, 0.6, 0], 0xffe0c0,
    { layer: pelt.glow, bone: 'head', pair: true }
  );
  s.husk(
    [
      [0.06, 1.35, 0.47, 0.07, 0.06, 0.8], [0.1, 1.27, 0.53, 0.06, 0.05, 1],
      [0.05, 1.18, 0.56, 0.04, 0.03, 1.1], [0.0, 1.14, 0.54, 0, 0, 1.2],
    ],
    [0xd87a18, 0x3a1c14], { section: sixfold, bone: 'jawL', pair: true }
  );
  s.tube(
    [[0.04, 1.56, 0.44, 0.03], [0.1, 1.74, 0.5, 0.026], [0.17, 1.72, 0.66, 0.03], [0.21, 1.6, 0.76, 0.018]],
    [0xd8902a, 0x2a1a18], { sides: 4, smooth: 2, layer: pelt.plain, bone: 'head', pair: true }
  );
  for (
    const [i, x, y, z, lean] of [
      [1, 0.12, 1.24, 0.18, 0.12], [2, 0.13, 1.2, 0.04, -0.06], [3, 0.12, 1.2, -0.1, -0.2],
    ]
  )
    s.tube(
      [
        [x, y, z, 0.05], [x + 0.16, y - 0.06, z + lean, 0.05],
        [x + 0.2, y - 0.3, z + lean * 1.6 - 0.04, 0.036], [x + 0.16, y - 0.5, z + lean * 1.4 - 0.12, 0.022],
        [x + 0.18, y - 0.58, z + lean * 1.6 - 0.06, 0],
      ],
      [0xe8a020, 0x2a1a18, 0xe8a020, 0x1e1418],
      { sides: 5, layer: pelt.chitin, bone: 'leg' + i + 'L', pair: true }
    );
  // Wings of smoked glass with dark veins.
  for (const [bone, root, tips] of [
    [
      'foreL', [0.12, 1.54, 0.06],
      [
        [1.1, 1.67, 0.2], [1.28, 1.68, 0.12], [1.35, 1.68, -0.02], [1.31, 1.67, -0.17], [1.16, 1.65, -0.28],
        [0.9, 1.62, -0.33], [0.62, 1.59, -0.29], [0.36, 1.56, -0.16],
      ],
    ],
    [
      'hindL', [0.12, 1.5, -0.08],
      [
        [0.8, 1.56, -0.24], [0.9, 1.55, -0.34], [0.89, 1.55, -0.47], [0.76, 1.53, -0.56], [0.55, 1.51, -0.55],
        [0.34, 1.5, -0.42],
      ],
    ],
  ]) { // prettier-ignore
    const grid = tips.flatMap(
      (q) => [0, 0.5, 1].map(
        (t) => root.map((n, i) => n + (q[i] - n) * t + (i === 1 ? 0.03 * Math.sin(Math.PI * t) : 0))
      )
    );
    s.sheet(grid, 3, 0xe8c890, { layer: pelt.membrane, bone, pair: true, tile: [0.9, 0.7] });
    s.tube(
      [[...root, 0.05], [...grid[1], 0.032], [...tips[0], 0.012]], [0x3a2018, 0x7a4a20],
      { sides: 4, layer: pelt.plain, bone, pair: true }
    );
  }
  return s;
}
swarm.Wasp = species(
  wasp,
  (rig, group) => {
    const feel = mood(group),
      soil = footing(rig),
      wings = ['L', 'R'].flatMap((side) => [rig['fore' + side], rig['hind' + side]]);
    return (t, moving, since = 9, casting = false) => {
      const { go, wind, fall, alive } = feel(t, moving, since, casting);
      const { daze, fear, sleep, sting } = group.userData.temper ?? calm;
      const n = since / 0.75,
        hot = n > 0 && n < 1 ? alive : 0,
        rear = hot * smoothstep(n, 0, 0.2) * (1 - smoothstep(n, 0.28, 0.4)),
        stab = hot * smoothstep(n, 0.26, 0.38) * (1 - smoothstep(n, 0.5, 1));
      const flinch = clamp((group.userData.flinch ?? 9) / 0.4, 0, 1),
        hurt = (Math.sin(Math.PI * flinch) + sting) * alive;
      // It never hangs still: short darts between moments of hovering.
      const dart = Math.sign(Math.sin(t * 1.7)) * smoothstep(
        Math.abs(Math.sin(t * 1.7)), 0, 0.35
      ) * 0.09 * (1 - go);
      shift(
        rig.root,
        (dart + 0.02 * Math.sin(t * 23) * (1 + 2 * fear) + 0.12 * daze * Math.sin(t * 3)) * alive,
        (
          0.09 * Math.sin(t * 2.6) + 0.2 * rear - 0.12 * stab - 0.4 * sleep
        ) * alive - 1.12 * smoothstep(fall, 0.05, 0.75),
        (0.32 * stab - 0.22 * rear - 0.15 * hurt) * alive,
      );
      turn(
        rig.root,
        (0.1 + 0.3 * go - 0.35 * rear - 0.65 * stab - 0.4 * wind - 0.2 * hurt + 0.3 * sleep) * alive,
        0.1 * Math.sin(t * 0.9) * alive + 1.4 * fall,
        (-dart * 1.6 + 0.2 * daze * Math.sin(t * 3)) * alive + 2.9 * smoothstep(fall, 0.05, 0.6),
      );
      turn(
        rig.head, 0.12 * Math.sin(t * 1.9) * alive - 0.2 * go + 0.3 * stab + 0.3 * fall,
        0.25 * Math.sin(t * 1.1) * alive
      );
      turn(
        rig.belly,
        0.06 * Math.sin(t * 2.6) * alive + 0.25 * go - 0.25 * rear - 0.75 * stab - 0.35 * wind - 0.4 * fall
      );
      turn(
        rig.belly2, 0.08 * Math.sin(t * 2.6 - 0.7) * alive + 0.2 * go - 0.6 * stab - 0.3 * wind - 0.8 * fall
      );
      turn(rig.sting, -0.3 * stab - 0.2 * wind - 0.4 * fall);
      for (const [side, s] of [
        ['L', 1],
        ['R', -1],
      ]) {
        // Too quick to follow: a blur of a few places, out of step with the screen.
        const buzz = Math.sin(t * 61) * alive;
        turn(
          rig['fore' + side], 0.25 * Math.cos(t * 61) * alive, s * (0.12 * go + 0.8 * fall),
          s * (0.16 + 0.52 * buzz) * alive
        );
        turn(
          rig['hind' + side], 0.2 * Math.cos(t * 61) * alive, s * (0.1 + 0.8 * fall),
          s * (0.1 + 0.46 * buzz) * alive
        );
        turn(rig['jaw' + side], 0, s * (0.12 * Math.sin(t * 7) + 0.4 * Math.max(rear, wind)), 0);
        for (let i = 1; i < 4; i++)
          turn(
            rig['leg' + i + side], 0.4 * go + 0.08 * Math.sin(t * 3 + i) * alive - 0.5 * stab, 0,
            s * (0.1 * rear - 0.1 * go + 0.9 * fall)
          );
      }
      if (fall) {
        soil.drop(rig.root, [rig.root, rig.head, rig.belly], smoothstep(fall, 0.5, 0.85));
        for (const wing of wings) soil.lift(wing, [wing], 0, fall);
      }
    };
  },
  { scale: 1.1 },
);

// The crystal spider: a body of split slate with violet light in the cracks. Its abdomen is a geode that broke open,
// and it walks on eight long splinters of what grew inside.
function crystalSpider() {
  const at = [
    [[0.2, 0.6, 0.5], [0.6, 1.2, 0.96], [0.94, 0.5, 1.4], [1.04, 0, 1.6]],
    [[0.26, 0.6, 0.34], [0.86, 1.3, 0.5], [1.34, 0.46, 0.72], [1.5, 0, 0.8]],
    [[0.26, 0.6, 0.14], [0.88, 1.28, -0.02], [1.36, 0.46, -0.18], [1.54, 0, -0.26]],
    [[0.2, 0.6, -0.02], [0.64, 1.36, -0.54], [1.06, 0.5, -1.1], [1.18, 0, -1.36]],
  ];
  const s = new Beast([
    ['root', null, 0, 0.66, 0.2],
    ['belly', 'root', 0, 0.72, -0.12],
    ['head', 'root', 0, 0.62, 0.62],
    ['fangL', 'head', 0.09, 0.56, 0.84],
    ...at.flatMap(([hip, knee], i) => [
      ['leg' + (i + 1) + 'L', 'root', ...hip],
      ['knee' + (i + 1) + 'L', 'leg' + (i + 1) + 'L', ...knee],
    ]),
  ]);
  const gem = [0x3c1290, 0x8a34f0, 0xc48cff, 0xf6e4ff];
  // How wide the cracks stand open: round the crater, along the back and between the plates of the breast.
  const paint = (x, y, z, n) => {
    let heat = 0.12 + 0.1 * Math.sin(x * 9 + 1) * Math.sin(z * 8 + y * 5);
    if (z < -0.15) {
      const rim = Math.hypot(x / 0.34, (z + 0.72) / 0.44);
      heat = Math.max(heat, 0.85 * smoothstep(1.7, 1.05, rim) * smoothstep(y, 0.85, 1.05));
      heat = Math.max(heat, 0.7 * smoothstep(0.09, 0.02, Math.abs(y - 0.86 - 0.1 * Math.sin(z * 6))) * smoothstep(x, 0.2, 0.4));
      if (rim < 1 && y > 1) heat = 0.95;
    } else {
      heat = Math.max(heat, 0.75 * smoothstep(0.09, 0.02, Math.abs(x - 0.13 - 0.2 * Math.abs(z - 0.25))) * smoothstep(y, 0.7, 0.8));
      heat = Math.max(heat, 0.6 * smoothstep(0.08, 0.02, Math.abs(z - 0.52)));
    }
    return [3 - 3 * heat, 1.05 + 0.4 * Math.max(0, n.y)];
  };
  s.hide(
    [
      lump('root', [0, 0.66, 0.26], [0.32, 0.2, 0.38], [0, 0, 0], { k: 0.06 }),
      lump('root', [0, 0.8, 0.16], [0.17, 0.12, 0.26], [0.1, 0, 0], { k: 0.05 }),
      lump('root', [0.2, 0.7, 0.42], [0.1, 0.09, 0.13], [0, 0.4, 0], { k: 0.04 }),
      lump('root', [0.24, 0.7, 0.16], [0.1, 0.09, 0.13], [0, 0, 0], { k: 0.04 }),
      lump('head', [0, 0.65, 0.68], [0.24, 0.19, 0.2], [0.2, 0, 0], { k: 0.05 }),
      // A brow of stone over the eyes, and cheeks that carry the jaws.
      lump('head', [0.09, 0.8, 0.74], [0.12, 0.05, 0.12], [0.35, 0.3, -0.25], { k: 0.03 }),
      lump('head', [0.14, 0.56, 0.78], [0.11, 0.1, 0.1], [0, 0, 0], { k: 0.04 }),
      lump('belly', [0, 0.72, -0.14], [0.12, 0.12, 0.16], [0, 0, 0], { k: 0.08 }),
      lump('belly', [0, 0.92, -0.72], [0.52, 0.42, 0.6], [-0.14, 0, 0], { k: 0.09 }),
      lump('belly', [0.3, 0.98, -0.5], [0.2, 0.2, 0.26], [0, 0.3, 0.4], { k: 0.05 }),
      lump('belly', [0.32, 0.96, -0.96], [0.18, 0.2, 0.24], [0, -0.4, 0.4], { k: 0.05 }),
      lump('belly', [0, 0.78, -1.3], [0.12, 0.12, 0.16], [0, 0, 0], { k: 0.06 }),
      lump('belly', [0, 1.44, -0.72], [0.3, 0.27, 0.4], [0, 0, 0], { k: 0.05, carve: true }),
    ],
    paint,
    {
      step: 0.074,
      closer: [[[0, 0.44, 0.52], [0.34, 0.92, 0.96], 0.042]],
      layer: pelt.crust,
      grain: 0.95,
      legs: 0,
    },
  );
  // A cut stone: six faces, each with a light edge, dark where it leaves the rock and nearly white at the point.
  const crystal = (from, to, r, bone, { pair = true, edges = false } = {}) =>
    s.husk(
      [[0, 0.72, 0.8], [0.52, 1, 1], [0.8, 0.8, 1.15], [1, 0.02, 1.3]].map(
        ([t, k, tone]) => [...from.map((n, i) => n + (to[i] - n) * t), r * k, r * k, tone]
      ),
      gem, { section: sixfold, layer: pelt.ice, lip: 2.2, belly: 0.7, tile: [0.5, 0.6], edges, bone, pair }
    );
  for (const [x, y, z, u, v, w, r, pair] of [
    [0, 1.06, -0.66, 0.02, 2.0, -0.88, 0.25, false],
    [0, 1.08, -0.46, -0.06, 1.66, -0.32, 0.18, false],
    [0, 1.06, -0.92, 0.05, 1.62, -1.28, 0.19, false],
    [0.13, 1.08, -0.7, 0.4, 1.78, -0.86, 0.19, true],
    [0.14, 1.08, -0.52, 0.4, 1.52, -0.34, 0.15, true],
    [0.12, 1.06, -0.9, 0.34, 1.5, -1.24, 0.15, true],
    [0.22, 1.08, -0.62, 0.6, 1.42, -0.6, 0.12, true],
    [0.2, 1.06, -0.84, 0.58, 1.34, -1.0, 0.12, true],
  ])
    crystal([x, y, z], [u, v, w], r, 'belly', { pair, edges: r > 0.14 });
  // Smaller ones have come through the shell wherever it was thin.
  for (const [x, y, z, u, v, w, r, bone] of [
    [0.44, 0.94, -0.56, 0.72, 1.04, -0.52, 0.1, 'belly'],
    [0.42, 0.9, -0.94, 0.68, 0.98, -1.1, 0.1, 'belly'],
    [0.16, 0.86, -1.2, 0.26, 0.98, -1.56, 0.11, 'belly'],
    [0.09, 0.88, 0.22, 0.17, 1.14, 0.12, 0.1, 'root'],
    [0.1, 0.84, 0.38, 0.16, 1.02, 0.34, 0.075, 'root'],
    [0.13, 0.8, 0.68, 0.22, 1.04, 0.56, 0.08, 'head'],
    [0.05, 0.82, 0.62, 0.07, 0.99, 0.52, 0.055, 'head'],
  ])
    crystal([x, y, z], [u, v, w], r, bone);
  const slate = [0xd8d2f0, 0xf4f0ff];
  at.forEach((leg, i) => {
    const [hip, knee, ankle, tip] = leg,
      upper = 'leg' + (i + 1) + 'L',
      shin = 'knee' + (i + 1) + 'L',
      mid = (p, q, t) => p.map((n, j) => n + (q[j] - n) * t);
    shank(s, i + 1, leg, 0.21, [slate, slate, gem], {
      layer: pelt.crust, tone: 2.55, tile: [0.5, 0.42], sides: 7, claw: { sides: 6, layer: pelt.ice, steps: 2, bend: [0.03, 0.02, 0] },
    });
    // Knees and ankles are cuffs of raw crystal, and a row of splinters runs down the outside of each shin.
    for (const [p, q, t, r, bone] of [[hip, knee, 0.9, 0.17, upper], [knee, ankle, 0.93, 0.13, shin]]) {
      const a = mid(p, q, t - 0.07), b = mid(p, q, t + 0.09); // prettier-ignore
      s.husk(
        [[...a, r * 0.7, r * 0.7, 0.8], [...mid(a, b, 0.5), r, r, 1.2], [...b, r * 0.6, r * 0.6, 0.9]],
        [0x7a2ee0, 0xc890ff], { section: sixfold, layer: pelt.ice, bone, pair: true, belly: 0.7 }
      );
    }
    const out = Math.sign(ankle[2] - hip[2]) || 1;
    crystal(mid(hip, knee, 0.86), mid(hip, knee, 1.05).map((n, j) => n + [0.06, 0.24, out * 0.05][j]), 0.09, upper);
    for (const [t, long, r] of [[0.24, 0.2, 0.07], [0.5, 0.16, 0.06], [0.74, 0.12, 0.05]])
      crystal(mid(knee, ankle, t), mid(knee, ankle, t - 0.05).map((n, j) => n + [long, long * 0.5, out * long * 0.25][j]), r, shin);
    crystal(mid(ankle, tip, -0.05), mid(ankle, tip, 0.3).map((n, j) => n + [0.12, 0.02, 0][j]), 0.05, shin);
  });
  // Jaws of slate with a blade of violet glass in each, and two feelers.
  s.tube(
    [
      [0.09, 0.62, 0.8, 0.12, 0.12, 0.7], [0.115, 0.56, 0.92, 0.19, 0.17, 1], [0.11, 0.46, 0.98, 0.17, 0.16, 1.05],
      [0.09, 0.38, 0.99, 0.09, 0.09, 0.7],
    ],
    slate, { sides: 7, smooth: 2, layer: pelt.crust, tone: 2.5, tile: [0.6, 0.4], coat: true, bone: 'fangL', pair: true }
  );
  s.tube(
    [
      [0.09, 0.42, 1.0, 0.09, 0.09, 0.9], [0.085, 0.3, 1.03, 0.085, 0.08, 1], [0.06, 0.18, 0.99, 0.055, 0.05, 1.2],
      [0.03, 0.09, 0.9, 0, 0, 1.4],
    ],
    gem, { sides: 6, layer: pelt.ice, bone: 'fangL', pair: true }
  );
  s.tube(
    [
      [0.17, 0.58, 0.82, 0.07, 0.07, 0.7], [0.27, 0.62, 1.04, 0.09, 0.08, 1], [0.27, 0.46, 1.2, 0.07, 0.06, 1],
      [0.21, 0.34, 1.24, 0.03, 0.03, 0.8],
    ],
    slate, { sides: 6, smooth: 1, layer: pelt.crust, tone: 2.6, tile: [0.4, 0.5], coat: true, bone: 'head', pair: true }
  );
  // Eight eyes in two rows, lit from behind.
  for (const [x, y, z, w] of [
    [0.06, 0.7, 0.9, 0.092], [0.15, 0.73, 0.85, 0.07], [0.045, 0.8, 0.86, 0.045], [0.2, 0.67, 0.8, 0.045],
  ])
    eye(s, [x, y, z], [x * 3.2, 0.3, 0.9], w, 0xc030ff, {
      glow: true, slant: 0.35, hood: 0.42, tall: 0.86, deep: 0, lid: 0x140a24, blaze: 0.9, shutter: 2.6,
    });
  return s;
}
swarm['Crystal spider'] = species(crystalSpider, stalk(0.42), {
  scale: 0.98,
  dyes: [0xffd8ff, 0xa030ff, 0x6f6698, 0x3a3260],
});
