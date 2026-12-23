import { bones, bind } from './attire.js';
import { reflect, shoulders } from './armoury.js';
import { cell, paint } from './wardrobe.js';
import { fade, hand, mix, sleeve, weave as grid, within } from './tailor.js';
import { portrait } from './portraits.js';

// WHAT THE HEROES OF ALL PEOPLES SHARE
//
// Each function makes one thing that people wear, for a `fit` as attire.js describes it. The file of a race
// holds everything of its own under the same names and calls these for the rest: a padded collar, bare arms,
// hands, a head with its hair, and the two shoulders. Townsfolk are dressed in workwear.js and enemies in
// rabble.js.
const { sin, cos, PI, hypot, min } = Math;
const flesh = paint('skin');

// A padded lining rises inside the collar and closes around the neck, wherever the head turns.
export function lining(fit) {
  const { p, kit, j, g, weights, style, plated, robed, brigand, piece, put, weave } = fit,
    { leather, trunkAt } = fit;
  const [, ny, nz] = j.neck;
  const lining = piece('lining' + style, () =>
    grid(4, 18, (v, u) => {
      const low = trunkAt(0.035, u, plated || brigand ? 0.03 : 0.018),
        turn = (u - 0.5) * 2 * PI,
        r = g.neck * 1.05,
        high = [r * sin(turn), ny + 0.052, nz + 0.012 + r * cos(turn)];
      const at = mix(low, high, v);
      return {
        p: [at[0], at[1] + 0.022 * sin(PI * v ** 0.7), at[2]],
        t: within(cell('leather'), 0.5 + 0.5 * cos(u * PI * 6), v),
        s: 0.62 + 0.5 * sin(PI * min(1, v * 1.25)),
      };
    }),
  );
  p.pin((x, y, z) => {
    // It belongs to the ribs below and to the neck where it touches.
    const near = fade(g.neck * 1.1, g.neck * 1.7, hypot(x, z - nz));
    return near < 0.02 ? weights.trunk(x, y, z) : bind([[bones.chest, 1 - near], [bones.neck, near]]);
  });
  put(lining, robed ? kit.lining : plated ? kit.cloth : leather, weave(0));
}

// Bare arms, from the shoulder to the wrist. The upper end tucks under the trunk.
export function sleeves(fit) {
  const { kit, a, piece, pair } = fit;
  const arm = piece('bare arms', () =>
    sleeve(
      a,
      [-0.7, -0.35, -0.05, 0.18, 0.42, 0.66, 0.88, 1, 1.12, 1.3, 1.55, 1.8, 2.02].map((v) => ({
        v,
        lift: v < -0.5 ? -0.03 : v < -0.25 ? -0.012 : 0.001,
      })),
      11,
      cell('arm-bare'),
    ),
  );
  pair(arm, kit.skin, flesh, 'arm');
}

// Fists and gloves.
export function hands(fit) {
  const { p, kit, a, race, plated, hunts, savage, under, piece, put, weave } = fit;
  const gloved = (plated && !savage && race !== 1) || hunts;
  const fists = piece('hands' + gloved, () =>
    [1, 0.34].map((curl) =>
      hand(a, curl, cell(gloved ? 'glove' : 'hand'), { bulk: gloved ? 1.12 : 1.04, knuckles: true }),
    ),
  );
  p.accent(gloved ? 0x7a5434 : under);
  for (const k of [0, 1]) {
    p.pin([bones.hand[k], 1]);
    // The weapon hand is always closed.
    for (const part of fists[k === 0 && kit.armed ? 0 : 1])
      put(k ? part : reflect(part), gloved ? 0x522c1e : kit.skin, gloved ? weave(6) : flesh);
  }
}

// The head, its hair and whatever it wears.
export function head(fit) {
  const { p, kit, weights, grade, trim, armour, weave, jewel } = fit;
  p.pin(weights.head);
  portrait(p, {
    ...kit,
    weave: weave(3),
    plate: [armour(3), kit.metal],
    trim: trim(3),
    accent: kit.lining,
    jewel: jewel(3),
    grade: grade[3],
  });
}

// Guards over both shoulders.
export function shoulderguards(fit) {
  const { p, kit, pins, job, plated, armour, weave, rich, jewel } = fit;
  p.accent(kit.lining);
  shoulders(
    p,
    {
      ...kit,
      accent: kit.lining,
      jewel: jewel(5),
      plate: plated || job === 3 ? armour(5) : weave(5),
      brim: armour(5),
      rich: rich(5),
    },
    pins,
  );
}
