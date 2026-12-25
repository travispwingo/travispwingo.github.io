// The kinds of tree that grow in each land, and where they stand. Every kind is drawn once and planted many
// times: in full beside the hero, and from further off as a single light mesh with the same outline.
import * as T from './lib/three.module.min.js';
import { random, roadDistance } from './realm.js';
import { surface } from './paint.js';
import { prop } from './models.js';
import { sprite } from './foliage.js';
import { bough, boughs, limb, spine, stance, tau, golden, trunk } from './timber.js';
import { brush, creeper, curtain, dome, fir, puff, spray, stage, white } from './leafcraft.js';
import { reach } from './leafpaint.js';
import { crystals, glowcap } from './stones.js';

const hue = (r, g, b) => new T.Color(r, g, b);
const wood = (p, geometry, tint) => p(geometry, tint, 0, 0, 0, 1, 1, 1, 0, 0, 0, surface.bark);
// The painted bark is redder than most trees, and pale kinds need more light than the painting has.
const farBark = (bark) => new T.Color(bark).multiplyScalar(2.4).addScalar(0.12);
// The trunk of a far tree, thicker at the foot, where the roots would be.
function farTrunk(s, along, bark) {
  const [x, y, z, r] = along(1);
  s.stem(
    [
      ...[0, 0.1, 0.4, 0.75, 1].map((t) => {
        const [x, y, z, r] = along(t);
        return [x, t ? y : -0.6, z, r * (1 + 0.75 * (1 - t) ** 7), 0.62 + 0.4 * t];
      }),
      [x, y + r * 1.4, z, 0.02, 1.1],
    ],
    6,
    sprite.bark,
    farBark(bark),
  );
}

// Oaks, maples, birches and willows: a trunk that divides into boughs, and a heap of leaf clumps on their
// ends.
function broadleaf(plan) {
  const {
    bark,
    low,
    top,
    spread,
    clump,
    rings = [6, 5, 3],
    strays,
    girth,
    fork,
    cut,
    accent,
    tint = white,
    under,
    glow,
  } = plan;
  return (seed) => {
    const shape = { ...plan, height: fork, tint: bark };
    const rand = random(seed + 1),
      puffs = dome(rand, { low, top, spread, clump, rings, strays });
    // The first ring of clumps hangs on boughs of its own.
    const targets = puffs.filter((q, i) => i < rings[0] || q.stray).map((q) => [
      q.x * 0.86,
      q.y - q.r * 0.3,
      q.z * 0.86,
    ]);
    return {
      shape,
      timber(p) {
        const end = trunk(p, random(seed), shape);
        boughs(
          p,
          random(seed + 2),
          { fork: end, targets, limbs: plan.limbs ?? 4, tint: bark, sides: girth > 1.2 ? 9 : 7 },
        );
      },
      leaves(s) {
        const roll = random(seed + 3),
          along = spine(random(seed), shape),
          far = s.stage === stage.far;
        const base = low - clump * 1.1;
        for (const q of puffs)
          puff(s, roll, {
            ...q,
            cut: sprite[cut],
            tint,
            under,
            glow,
            base,
            top,
            count: Math.round((q.stray ? 12 : 22) * (plan.lush ?? 1)),
            blend: accent && [sprite[accent[0]], accent[1]],
          });
        for (const fringe of plan.fringes ?? [])
          puffs.forEach((q, i) => {
            if (i < rings[0] + (rings[1] ?? 0) || q.stray) curtain(
              s,
              roll,
              {
                ...fringe,
                x: q.x,
                y: q.y,
                z: q.z,
                r: q.r,
                cut: sprite[fringe.cut],
                tint: fringe.tint ?? tint,
                under,
              },
            );
          });
        if (far) {
          farTrunk(s, along, bark);
          const [x, y, z, r] = along(1);
          for (const [a, b, c] of targets.slice(0, 5)) {
            const elbow = [(x + a) / 2, y + (b - y) * 0.45, (z + c) / 2, r * 0.4, 0.8],
              path = [[x, y - 0.3, z, r * 0.6, 0.8], elbow, [a, b, c, r * 0.14, 0.8]];
            s.stem(path, 3, sprite.bark, farBark(bark));
          }
        } else if (plan.ivy) creeper(s, roll, along, girth, plan.ivy);
      },
    };
  };
}

// Firs, pines, spruces and larches.
function conifer(plan) {
  const { height, base, girth = 0.4, bark = 0x5d4133, cut = 'spruce', tint = white } = plan;
  const shape = {
    height: height * 0.97,
    girth,
    lean: 0.16,
    twist: 0.1,
    taper: 0.12,
    roots: 5,
    flare: 0.8,
    reach: 2.6,
    sides: 15,
    tint: bark,
  };
  return (seed) => ({
    shape,
    timber: (p) => trunk(p, random(seed), shape),
    leaves(s) {
      if (s.stage === stage.far) farTrunk(s, spine(random(seed), shape), bark);
      fir(s, random(seed + 5), { ...plan, base, cut: sprite[cut], tint });
    },
  });
}

// A trunk without leaves whose boughs claw at the sky. `splintered` trees have lost their heads.
function bare(plan) {
  const { height, girth, arms, bark, twigs = hue(1.5, 1.36, 1.3), span = 2.6, splintered, embers } = plan;
  return (seed) => {
    const shape = {
      lean: 0.8,
      roots: 6,
      twist: 0.5,
      taper: splintered ? 0.62 : 0.16,
      reach: 3.8,
      flutes: 0.2,
      ...plan,
      tint: bark,
    },
      along = spine(random(seed), shape),
      rand = random(seed + 1);
    const claws = Array.from({ length: arms }, (_, i) => {
      const t = splintered ? 0.55 + (0.36 * i) / arms : 0.4 + (0.56 * (i + 0.5)) / arms,
        [x, y, z, r] = along(t),
        a = i * golden + rand() * 0.8,
        d = span * (1.12 - 0.5 * t) * (0.8 + rand() * 0.5),
        lift = d * (0.35 + rand() * 0.5);
      return bough(
        [
          [x, y, z],
          [x + Math.cos(a) * d * 0.5, y - d * 0.04, z + Math.sin(a) * d * 0.5],
          [x + Math.cos(a + 0.3) * d * 0.96, y + lift * 0.2, z + Math.sin(a + 0.3) * d * 0.96],
          [x + Math.cos(a - 0.12) * d, y + lift + 0.5, z + Math.sin(a - 0.12) * d],
        ],
        Math.min(r * 0.62, girth * 0.4),
        0.035,
        7,
        rand,
        [0.86, 0.72],
      );
    });
    return {
      shape,
      timber(p) {
        const roll = random(seed);
        const [x, y, z, r] = trunk(p, roll, { ...shape, closed: !splintered });
        if (splintered) {
          // Torn wood stands round a hollow heart, higher on one side.
          for (let i = 0; i < 9; i++) {
            const a = (i * tau) / 9 + 0.2,
              h = r * (0.7 + 1.5 * (0.5 + 0.5 * Math.cos(a - 1)) ** 2 + roll() * 0.7);
            const at = (k, up) => [x + Math.cos(a) * r * k, y + up, z + Math.sin(a) * r * k];
            wood(
              p,
              limb(
                [
                  [...at(0.8, -0.5), r * 0.36, 0.8],
                  [...at(0.82, h * 0.4), r * 0.27, 0.95],
                  [...at(0.92, h), 0.015, 1.15],
                ],
                5,
              ),
              bark,
            );
          }
          p('ball', 0x140c12, x, y - r * 0.2, z, r * 1.7, r * 0.5, r * 1.7);
        }
        claws.forEach((path, i) => {
          wood(p, limb(path, 6), bark);
          const from = path[4],
            a = Math.atan2(from[2] - z, from[0] - x) + (i % 2 ? 0.8 : -0.8),
            d = span * 0.34;
          const fork = [0, 1, 2].map((k) => [
            from[0] + Math.cos(a) * d * k * 0.5,
            from[1] + d * 0.36 * k * k,
            from[2] + Math.sin(a) * d * k * 0.5,
            from[3] * (0.75 - 0.33 * k),
            0.8,
          ]);
          wood(p, limb(fork, 5), bark);
        });
      },
      leaves(s) {
        const roll = random(seed + 3);
        if (s.stage === stage.far) {
          farTrunk(s, along, bark);
          for (const claw of claws) {
            const path = [0, 3, 5, 7].map((k) => claw[k]).map(([x, y, z, r]) => [x, y, z, r * 1.2, 0.7]);
            s.stem(path, 3, sprite.bark, farBark(bark));
          }
        }
        if (twigs) for (const path of claws) brush(
          s,
          roll,
          path.at(-1),
          twigs,
          s.stage === stage.far ? 2 : 3,
        );
        for (const path of embers ? claws.slice(-embers.count) : []) {
          const [x, y, z] = path.at(-1);
          puff(
            s,
            roll,
            {
              x,
              y: y + 0.2,
              z,
              r: embers.r,
              cut: sprite.rust,
              tint: embers.tint,
              base: 0,
              top: height + 2,
              glow: 0.07,
              count: 14,
            },
          );
        }
      },
    };
  };
}

// Shaded leaves keep the colour of their own land.
const dusky = {
  russet: hue(0.62, 0.46, 0.4),
  fen: hue(0.5, 0.64, 0.5),
  violet: hue(0.42, 0.46, 0.8),
  frost: hue(0.4, 0.56, 0.9),
};
// The painted fir is green. These turn it to gold, and to the teal that stands against the violet of the
// Reach.
const gild = hue(6.6, 1.4, 0.5),
  tide = hue(0.9, 0.92, 2.7);

// Five kinds for every land, the last one ancient. `share` is how often a kind grows and `crown` how far its
// shade reaches.
const oakBark = 0x7a5038;
const kinds = [
  [
    {
      share: 4,
      crown: 5,
      draw: broadleaf({
        bark: oakBark,
        low: 5.4,
        top: 11,
        spread: 3.3,
        clump: 2,
        girth: 0.78,
        fork: 4.4,
        cut: 'oak',
        accent: ['rust', 0.06],
        ivy: 0.36,
        lean: 0.5,
      }),
    },
    {
      share: 2,
      crown: 4.2,
      draw: broadleaf({
        bark: 0x6d4630,
        low: 4.7,
        top: 8.8,
        spread: 2.9,
        clump: 1.85,
        rings: [6, 5, 2],
        strays: 8,
        girth: 0.6,
        fork: 3.4,
        lean: 1,
        cut: 'rust',
        accent: ['oak', 0.3],
        under: dusky.russet,
      }),
    },
    {
      share: 4,
      crown: 3.4,
      draw: conifer({ height: 14.5, base: 1.7, width: 3.2, girth: 0.44, tint: hue(1.35, 1.04, 0.66) }),
    },
    {
      share: 2,
      crown: 2.6,
      draw: broadleaf({
        bark: 0xe6dccb,
        low: 4.8,
        top: 11.4,
        spread: 1.6,
        clump: 1.35,
        rings: [4, 5, 4, 3],
        strays: 8,
        girth: 0.27,
        fork: 5.4,
        roots: 4,
        flare: 0.7,
        limbs: 3,
        cut: 'oak',
        tint: hue(1.32, 1.24, 0.8),
      }),
    },
    {
      crown: 10.5,
      draw: broadleaf({
        bark: 0x74503a,
        low: 10.4,
        top: 21.5,
        spread: 7.2,
        clump: 3.5,
        rings: [8, 7, 4],
        strays: 9,
        limbs: 6,
        girth: 1.65,
        fork: 8,
        roots: 8,
        flare: 1.35,
        reach: 3.5,
        flutes: 0.24,
        sides: 30,
        taper: 0.62,
        twist: 0.7,
        cut: 'oak',
        accent: ['rust', 0.04],
        ivy: 0.5,
        lush: 1.35,
      }),
    },
  ],
  [
    {
      share: 4,
      crown: 3,
      draw: broadleaf({
        bark: 0xe6dccb,
        low: 5,
        top: 12.2,
        spread: 1.9,
        clump: 1.5,
        rings: [5, 5, 4, 3],
        strays: 8,
        girth: 0.31,
        fork: 5.4,
        roots: 4,
        flare: 0.7,
        limbs: 3,
        cut: 'birch',
        tint: hue(1.24, 1.16, 1),
        under: dusky.russet,
      }),
    },
    {
      share: 4,
      crown: 5,
      draw: broadleaf({
        bark: 0x6a4434,
        low: 5.2,
        top: 11,
        spread: 3.3,
        clump: 2.05,
        girth: 0.76,
        fork: 4.3,
        cut: 'maple',
        accent: ['rust', 0.25],
        tint: hue(1.12, 1.08, 1),
        under: dusky.russet,
      }),
    },
    {
      share: 2,
      crown: 4.4,
      draw: broadleaf({
        bark: 0x5c3a30,
        low: 4.5,
        top: 8.4,
        spread: 3.1,
        clump: 1.8,
        rings: [6, 5, 2],
        strays: 8,
        girth: 0.66,
        fork: 3.4,
        lean: 1.2,
        twist: 0.6,
        cut: 'rust',
        accent: ['birch', 0.35],
        tint: hue(1.18, 1.1, 0.96),
        ivy: 0.4,
        under: dusky.russet,
      }),
    },
    {
      share: 2,
      crown: 3,
      draw: conifer({ height: 13.5, base: 2, width: 2.6, girth: 0.38, tint: gild, under: dusky.russet }),
    },
    {
      crown: 10,
      draw: broadleaf({
        bark: 0x684335,
        low: 10,
        top: 20.5,
        spread: 7,
        clump: 3.4,
        rings: [8, 7, 4],
        strays: 9,
        limbs: 6,
        girth: 1.6,
        fork: 7.4,
        roots: 8,
        flare: 1.35,
        reach: 3.6,
        flutes: 0.26,
        sides: 30,
        taper: 0.62,
        twist: 0.8,
        cut: 'maple',
        accent: ['rust', 0.18],
        tint: hue(1.12, 1.06, 1),
        under: dusky.russet,
        lush: 1.35,
      }),
    },
  ],
  [
    {
      share: 3,
      crown: 5,
      draw: broadleaf({
        bark: 0x96805f,
        low: 5.6,
        top: 9.6,
        spread: 3,
        clump: 1.75,
        rings: [7, 4],
        girth: 0.82,
        fork: 4.2,
        roots: 7,
        cut: 'oak',
        tint: hue(1.05, 1.1, 0.8),
        under: dusky.fen,
        fringes: [{ cut: 'willow', length: 4.4, count: 5 }],
      }),
    },
    {
      share: 3,
      crown: 4,
      draw: broadleaf({
        bark: 0x8a7458,
        low: 5.6,
        top: 10.4,
        spread: 2.2,
        clump: 1.5,
        girth: 0.5,
        fork: 5,
        lean: 1.1,
        cut: 'birch',
        tint: hue(0.72, 1.06, 0.92),
        under: dusky.fen,
        fringes: [{ cut: 'moss', length: 2.6, count: 3, tint: hue(0.9, 1.25, 1) }],
      }),
    },
    {
      share: 2,
      crown: 5,
      draw: broadleaf({
        bark: 0x7d705e,
        low: 4.6,
        top: 7.8,
        spread: 3.5,
        clump: 1.5,
        rings: [7, 4],
        girth: 0.92,
        fork: 3.2,
        roots: 8,
        flare: 1.5,
        reach: 3.6,
        twist: 0.7,
        cut: 'oak',
        ivy: 0.5,
        tint: hue(0.8, 1, 0.86),
        under: dusky.fen,
        fringes: [{ cut: 'moss', length: 2.2, count: 4, tint: hue(0.9, 1.25, 1) }],
      }),
    },
    {
      share: 2,
      crown: 3,
      draw: conifer({
        height: 14.5,
        base: 5.2,
        width: 2.7,
        girth: 0.62,
        bark: 0x857462,
        close: 1.3,
        tint: hue(1.16, 1.2, 0.8),
        under: dusky.fen,
      }),
    },
    {
      crown: 10,
      draw: broadleaf({
        bark: 0x857560,
        low: 9,
        top: 16.5,
        spread: 7.4,
        clump: 3,
        rings: [9, 7, 3],
        strays: 9,
        limbs: 7,
        girth: 1.75,
        fork: 6.6,
        roots: 9,
        flare: 1.6,
        reach: 3.5,
        flutes: 0.32,
        sides: 32,
        taper: 0.66,
        twist: 0.9,
        cut: 'oak',
        tint: hue(0.98, 1.1, 0.8),
        under: dusky.fen,
        ivy: 0.5,
        lush: 1.2,
        fringes: [{ cut: 'willow', length: 6.6, count: 5 }],
      }),
    },
  ],
  [
    { share: 4, crown: 2, draw: bare({ height: 8.6, girth: 0.62, arms: 7, bark: 0x55494e }) },
    {
      share: 2,
      crown: 1.6,
      draw: bare({ height: 2.7, girth: 0.86, arms: 0, bark: 0x4f4448, splintered: true, lean: 0.3 }),
    },
    {
      share: 3,
      crown: 2.4,
      draw: bare({ height: 6, girth: 0.54, arms: 6, span: 3.4, lean: 2.3, bark: 0x51444a }),
    },
    {
      share: 2,
      crown: 2.6,
      draw: bare({
        height: 7.4,
        girth: 0.6,
        arms: 7,
        span: 2.9,
        bark: 0x5c4a46,
        embers: { count: 5, r: 0.95, tint: hue(1.3, 0.72, 0.5) },
      }),
    },
    {
      crown: 5,
      draw: bare({
        height: 11.5,
        girth: 1.6,
        arms: 8,
        span: 6.4,
        bark: 0x5a4c4e,
        splintered: true,
        roots: 8,
        sides: 30,
        flare: 1.4,
        flutes: 0.34,
        lean: 1.4,
        reach: 3.7,
      }),
    },
  ],
  [
    {
      share: 4,
      crown: 4.8,
      draw: broadleaf({
        bark: 0x43365c,
        low: 5.2,
        top: 10.8,
        spread: 3.1,
        clump: 1.9,
        girth: 0.68,
        fork: 4.4,
        twist: 0.7,
        cut: 'violet',
        tint: hue(1.2, 0.92, 1.3),
        under: dusky.violet,
        glow: 0.05,
      }),
    },
    {
      share: 3,
      crown: 4.8,
      draw: broadleaf({
        bark: 0x3a2f52,
        low: 5.2,
        top: 8.8,
        spread: 3,
        clump: 1.6,
        rings: [7, 4],
        girth: 0.72,
        fork: 3.8,
        lean: 1.1,
        cut: 'violet',
        tint: hue(1.42, 0.92, 1.16),
        under: dusky.violet,
        glow: 0.05,
        fringes: [{ cut: 'wisteria', length: 3.4, count: 5, tint: hue(1.25, 1, 1.15), glow: 0.08 }],
      }),
    },
    {
      share: 2,
      crown: 2.8,
      draw: broadleaf({
        bark: 0xe2e4ee,
        low: 5,
        top: 11,
        spread: 1.8,
        clump: 1.4,
        rings: [4, 5, 4, 3],
        strays: 8,
        girth: 0.3,
        fork: 5.2,
        roots: 4,
        flare: 0.7,
        limbs: 3,
        cut: 'violet',
        tint: hue(0.36, 1.5, 1.2),
        under: dusky.violet,
        glow: 0.05,
      }),
    },
    {
      share: 3,
      crown: 3,
      draw: conifer({
        height: 14,
        base: 1.5,
        width: 2.8,
        girth: 0.42,
        bark: 0x3c3450,
        tint: tide,
        under: dusky.violet,
      }),
    },
    {
      crown: 10,
      draw: broadleaf({
        bark: 0x4a3d64,
        low: 10,
        top: 20.5,
        spread: 7,
        clump: 3.4,
        rings: [8, 7, 4],
        strays: 9,
        limbs: 6,
        girth: 1.6,
        fork: 7.6,
        roots: 8,
        flare: 1.4,
        reach: 3.6,
        flutes: 0.3,
        sides: 30,
        taper: 0.62,
        twist: 0.9,
        cut: 'violet',
        tint: hue(1.2, 0.92, 1.3),
        under: dusky.violet,
        glow: 0.05,
        lush: 1.3,
        fringes: [{ cut: 'wisteria', length: 5, count: 4, tint: hue(1.25, 1, 1.15), glow: 0.08 }],
      }),
    },
  ],
  [
    {
      share: 4,
      crown: 3.4,
      draw: conifer({ height: 14, base: 1.4, width: 3.3, girth: 0.44, cut: 'snowbough', under: dusky.frost }),
    },
    {
      share: 3,
      crown: 3.4,
      draw: conifer({ height: 8.4, base: 0.9, width: 3.1, girth: 0.4, cut: 'snowbough', under: dusky.frost }),
    },
    {
      share: 3,
      crown: 2.8,
      draw: conifer({
        height: 15.5,
        base: 2.4,
        width: 2.7,
        girth: 0.42,
        tint: hue(0.86, 0.98, 1.3),
        under: dusky.frost,
      }),
    },
    {
      share: 1.4,
      crown: 2.2,
      draw: bare({
        height: 7.6,
        girth: 0.34,
        arms: 8,
        span: 2.5,
        bark: 0xcfd0d6,
        twigs: hue(4, 4.6, 6),
        roots: 4,
        reach: 2.6,
      }),
    },
    {
      crown: 7.5,
      draw: conifer({
        height: 28,
        base: 9,
        width: 5.8,
        girth: 1.45,
        droop: 0.62,
        cut: 'snowbough',
        under: dusky.frost,
      }),
    },
  ],
];
// What gathers round the foot of a trunk: glowcaps in the fen, crystals in the Reach.
function dressing(p, zone, r, rand) {
  const ring = (d) => {
    const a = rand() * tau;
    return [Math.cos(a) * d, Math.sin(a) * d];
  };
  if (zone === 2)
    for (let i = 0; i < 5; i++) {
      const [x, z] = ring(r * 1.5 + 0.5 + rand() * 0.4);
      glowcap(p, x, -0.05, z, 0.22 + rand() * 0.34);
    }
  if (zone === 4) {
    const [x, z] = ring(r * 1.4 + 0.8);
    crystals(p, x, -0.15, z, 1 + r * 0.4, rand);
  }
}
const drawn = new Map();
function kind(zone, n) {
  const key = 'tree' + zone + n;
  if (!drawn.has(key)) {
    const plan = kinds[zone][n],
      seed = 1999 + zone * 911 + n * 173,
      tree = plan.draw(seed),
      feet = stance(random(seed), tree.shape);
    const timber = prop(key, (p) => {
      tree.timber(p);
      dressing(p, zone, feet[0][2], random(seed + 9));
    });
    timber.userData.rooted = true;
    const near = spray(key + 'near', (s) => tree.leaves(s), stage.near),
      { position } = near.geometry.attributes;
    // How far whatever hangs lower than a hero's head reaches out.
    let skirt = 0;
    for (let i = 0; i < position.count; i++)
      if (position.getY(i) < 2.6) skirt = Math.max(skirt, Math.hypot(position.getX(i), position.getZ(i)));
    drawn.set(key, {
      ...plan,
      feet,
      skirt,
      timber,
      near,
      far: spray(key + 'far', (s) => tree.leaves(s), stage.far),
    });
  }
  return drawn.get(key);
}

// Whole numbers from a place, so that a tree always grows into the same kind without using up anybody's dice.
const chance = (x, z, k) => {
  const v = Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453;
  return v - Math.floor(v);
};
// How deep a place lies in the shade of the trees of its zone: 0 in the open, 1 beside a trunk.
const shades = new Map();
export function shelter(zone, x, z) {
  let deep = 0;
  for (const tree of shades.get(zone.id) ?? []) {
    const a = tree.x - x,
      b = tree.z - z;
    if (a * a + b * b > tree.crown * tree.crown * 1.001) continue;
    const d = Math.hypot(a, b);
    if (d < tree.crown) deep = Math.max(deep, 1 - d / tree.crown);
  }
  return deep;
}
const level = (height, x, z) =>
  [0, 1, 2, 3, 4, 5].every(
    (k) => Math.abs(height(x + 4 * Math.cos(k * 1.05), z + 4 * Math.sin(k * 1.05)) - height(x, z)) < 1.3,
  );
// The woods of one zone. The giants are planted at once, beside the roads where a traveller walks under them.
// All other trees are planted by whoever lays out the land.
export function forest(zone, { place, height, foliage, clear }) {
  const own = kinds[zone.id],
    young = own.slice(0, -1),
    total = young.reduce((sum, k) => sum + k.share, 0);
  // Boughs that sweep the ground may not sweep the road, so a kind that has them stays small beside it.
  const fitting = (n, x, z, wanted) =>
    Math.min(wanted, Math.max(0.36, (roadDistance(x, z, zone) - 4.4) / kind(zone.id, n).skirt));
  const plant = (n, x, z, scale, yaw, h) => {
    const { timber, near, far, feet, crown } = kind(zone.id, n);
    place(timber, x, z, scale, yaw, h, { max: reach.near });
    // A stump has no leaves to draw.
    if (near.geometry.index.count) place(near, x, z, scale, yaw, h, { max: reach.near, material: foliage });
    place(far, x, z, scale, yaw, h, { min: reach.soft, max: reach.far, material: foliage, shadow: false });
    grown.push({ x, z, crown: crown * scale });
    // The circles nobody may walk or look through, turned and sized like the tree.
    const [bole, ...toes] = feet.map(([a, b, r]) => ({
      x: x + scale * (a * Math.cos(yaw) + b * Math.sin(yaw)),
      z: z + scale * (b * Math.cos(yaw) - a * Math.sin(yaw)),
      r: r * scale,
    }));
    return { r: bole.r, toes, crown: crown * scale };
  };
  const elders = [],
    grown = [],
    rand = random(4100 + zone.id * 37);
  shades.set(zone.id, grown);
  for (let i = 0; i < 1500 && elders.length < 5; i++) {
    const a = rand() * 164 - 82,
      b = rand() * 164 - 82,
      x = zone.x + a,
      z = zone.z + b,
      verge = roadDistance(x, z, zone);
    if (
      verge < 7.5 ||
      verge > 15 ||
      Math.hypot(a, b) < 36 ||
      (a < -48 && a > -70 && b < -40 && b > -66) ||
      Math.hypot(a + 37, b + 24) < 11 ||
      elders.some((e) => Math.hypot(e.x - x, e.z - z) < 38) ||
      // Their feet are six metres wide, so they need level ground.
      !level(height, x, z) ||
      !clear(x, z, 3)
    )
      continue;
    const scale = 0.86 + rand() * 0.28;
    elders.push({ x, z, ...plant(own.length - 1, x, z, scale, rand() * tau, height(x, z) - 0.1) });
  }
  return {
    elders,
    // The roots of the giants stand in the way of feet, but the lens looks over them.
    feet: elders.flatMap((e) => e.toes.map((toe) => ({ ...toe, h: 1.6 }))),
    room: (x, z) => !elders.some((e) => Math.hypot(e.x - x, e.z - z) < e.crown * 0.62 + 1),
    plant(x, z, scale, yaw, h) {
      // Trees of a kind like each other's company, so the kinds change from hill to hill.
      const winding = Math.sin(x * 0.061 + 2 * Math.sin(z * 0.037)),
        stand = 0.5 + 0.34 * winding + 0.3 * Math.sin(z * 0.083 + x * 0.019);
      let pick = ((((stand + (chance(x, z, 1) - 0.5) * 0.62) % 1) + 1) % 1) * total,
        n = 0;
      while (n < young.length - 1 && (pick -= young[n].share) > 0) n++;
      // Where it would stay a dwarf, a kind that carries its crown higher takes its place.
      const sizes = young.map((_, k) => fitting(k, x, z, scale * 0.94));
      if (sizes[n] < scale * 0.55) n = sizes.indexOf(Math.max(...sizes));
      return plant(n, x, z, sizes[n], yaw, h);
    },
  };
}
