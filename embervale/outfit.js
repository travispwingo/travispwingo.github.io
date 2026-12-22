import * as T from './lib/three.module.min.js';
import { bones, bind } from './attire.js';
import { reflect, shoulders } from './armoury.js';
import { cell, paint } from './wardrobe.js';
import {
  add,
  blade,
  bodice,
  cord,
  curve,
  ease,
  gown,
  hand,
  heightOf,
  legging,
  look,
  mix,
  panel,
  plaque,
  sleeve,
  unit,
  weave as grid,
  within,
} from './tailor.js';
import { flapPins, pattern, skirtPins } from './drapery.js';
import { footwear } from './footwear.js';
import { fringe, hoop, slate } from './plating.js';
import { portrait, ring } from './portraits.js';

// THE COMMON OUTFIT
//
// One function for each thing people wear, called in this order by costume() in attire.js. The file of a race may
// put its own in place of any of them, and call the one here for whatever it leaves alone. `fit` is the person
// being dressed: attire.js lists what it holds.
const { sin, cos, PI, abs, hypot, min, max } = Math;
const { lerp } = T.MathUtils;
const gold = 0xefad40,
  glow = paint('glow'),
  cloth = paint('cloth'),
  flesh = paint('skin'),
  forge = paint('forge');

// Bound edges of leather show its plain grain. Gilded ones lay their own.
const hem = cell('leather');
// Loose tufts of fur are cut from the painted hair.
const fluff = cell('tuft');
// The outline of one row of a garment that closes around the body, with the way it faces.
function outlineOf(g, cols, row) {
  const { position, normal } = g.attributes,
    first = row * (cols + 1);
  const read = (v, i) => [v.getX(first + i), v.getY(first + i), v.getZ(first + i)];
  return Array.from({ length: cols }, (_, i) => ({ at: read(position, i), up: read(normal, i) }));
}
// A raised border along that row.
const border = (g, cols, row, size, region) => {
  const line = outlineOf(g, cols, row);
  return cord(
    line.map(({ at }) => at),
    size,
    { sides: 3, up: (_, i) => line[i % cols].up, closed: true, region },
  );
};
// How far down its picture a banner is at `d` widths below its top, when it is `whole` widths long and painted
// `tall` widths high. The emblem keeps its shape and the border its breadth. Plain cloth between them gives.
export const laid = (d, whole, tall, emblem = 1.45, edge = 0.4) => {
  const end = whole - edge,
    marks = [[0, 0], ...(end > emblem ? [[emblem, emblem]] : []), [end, end > emblem ? tall - edge : end]];
  return look([...marks, [whole, tall]], d)[0] / tall;
};
const cols = 24, // around the trunk
  armCols = 11;
function trunkShape(fit) {
  const { house, a, job, style, plated, robed, bare, brigand, bull, piece } = fit;
  const cut = (plated || brigand) && house.breast;
  return piece('trunk' + style + bull, () => {
    const front = (u) => max(0, cos((u - 0.5) * 2 * PI));
    if (cut) {
      // A breastplate stands proud of the bands below it, along the border that is painted on it.
      const at = (u) => look(cut, abs(u - 0.5) * 2)[0];
      const keel = (k) => (u) => k + 0.016 * front(u) ** 6;
      return bodice(
        a,
        [
          { v: 0.0, lift: 0.024 },
          { v: 0.05, lift: 0.026 },
          { v: 0.11, lift: 0.026 },
          { v: 0.17, lift: keel(0.026) },
          { v: 0.23, lift: keel(0.028) },
          { v: (u) => min(0.3, at(u) - 0.05), lift: keel(0.03) },
          { v: (u) => lerp(min(0.3, at(u) - 0.05), at(u), 0.6), lift: keel(0.032) },
          { v: at, lift: keel(0.036) },
          { v: (u) => at(u) + 0.012, lift: 0.012, tone: 0.6 },
          { v: (u) => max(at(u) + 0.03, 0.56), lift: 0.016 },
          { v: 0.64, lift: 0.014 },
          { v: 0.74, lift: 0.018 },
          { v: 0.86, lift: 0.02 },
          { v: 1, lift: 0.02 },
          { v: 1.15, lift: -0.02 },
        ],
        cols,
        cell('torso-' + house.name),
      );
    }
    const lift = bare ? 0.001 : robed ? 0.016 : 0.012,
      calling = job === 3 ? 'cleric' : 'mage',
      garb = bare || plated ? 'orc' : robed ? calling : style === 'plain' ? 'tunic' : 'leather';
    return bodice(
      a,
      [0, 0.05, 0.11, 0.17, 0.23, 0.29, 0.36, 0.43, 0.5, 0.57, 0.64, 0.74, 0.86, 1, 1.15]
        // The skirt of a robe covers the rest.
        .filter((v) => !robed || v < 0.8)
        .map((v) => ({
          v: bull && v < 0.23 ? (u) => lerp(0.07 + 0.11 * front(u) ** 0.6, 0.23, v / 0.23) : v,
          lift: v > 1 ? -0.02 : v === 0 ? lift + 0.006 : lift,
        })),
      cols,
      cell('torso-' + garb),
    );
  });
}
// Everything between the collar and the belt.
export function trunk(fit) {
  const { p, kit, a, weights, race, plated, robed, hunts, bare, brigand, bull, piece, put, armour } = fit,
    { weave } = fit;
  p.pin(weights.trunk);
  if (bare || (plated && race === 1)) p.accent(kit.skin);
  else if (plated) p.accent(kit.quilt);
  else if (!plated && !brigand) p.accent(kit.lining);
  put(trunkShape(fit), plated || hunts ? kit.metal : kit.cloth, plated ? armour(0) : weave(0));
  if (bull) {
    const { x, y, w, h } = cell('arm-bare');
    const patch = { x: x + w * 0.3, y: y + h * 0.04, w: w * 0.4, h: h * 0.16 };
    const nape = piece('nape', () =>
      bodice(
        a,
        [0, 0.05, 0.1, 0.15, 0.2].map((v) => ({ v, lift: 0.001, paint: (_, t) => t * 5 })),
        cols,
        patch,
      ),
    );
    put(nape, kit.skin, flesh);
  }
}

// A standing collar and the lining inside it.
export function collar(fit) {
  const { p, kit, j, g, weights, style, plated, robed, bare, brigand, bull, piece, put, gild, armour } = fit,
    { weave, leather, trunkAt } = fit;
  if (!bare && !bull && style !== 'plain')
    put(
      piece('collar' + style, () =>
        hoop(trunkAt, 0.0, 0.06, {
          cols: 18,
          lift: plated || brigand ? 0.03 : robed ? 0.02 : 0.016,
          high: 0.012,
        }),
      ),
      gold,
      armour(0),
    );
  else if (!bare)
    put(
      piece('collar' + style, () => border(trunkShape(fit), cols, 0, [0.02, 0.014], robed ? undefined : hem)),
      robed ? gold : leather,
      robed ? gild(0) : cloth,
    );
  lining(fit);
}
// A padded lining rises inside the collar and closes around the neck, wherever the head turns.
export function lining(fit) {
  const { p, kit, j, g, weights, style, plated, robed, bare, brigand, bull, piece, put, weave } = fit,
    { leather, trunkAt } = fit;
  if (!bull && !bare && style !== 'plain') {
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
      const near = ease(g.neck * 1.7, g.neck * 1.1, hypot(x, z - nz));
      return near < 0.02 ? weights.trunk(x, y, z) : bind([[bones.chest, 1 - near], [bones.neck, near]]);
    });
    put(lining, robed ? kit.lining : plated ? kit.cloth : leather, weave(0));
  }
}

// Hose, or bare legs.
export function trousers(fit) {
  const { p, kit, a, race, style, grade, plated, robed, savage, under, piece, pair, armour, weave } = fit;
  const legs = savage
    ? 'bare'
    : plated && race !== 1 && grade[7] > 1
      ? 'plate'
      : plated || style === 'leather'
        ? 'leather'
        : 'cloth';
  const trousers = piece('legs' + legs, () =>
    legging(
      a,
      [-0.12, 0.04, 0.2, 0.4, 0.62, 0.82, 0.98, 1.26].map((v) => ({
        v,
        lift: { bare: 0.001, plate: 0.016 - 0.008 * v }[legs] ?? 0.01 + 0.01 * sin(v * 2.6) ** 2,
      })),
      14,
      cell('leg-' + legs),
    ),
  );
  p.accent(under);
  // Nothing shows between a robe and the boots beneath it.
  if (!robed)
    pair(
      trousers,
      { bare: kit.skin, plate: kit.metal, leather: plated ? kit.quilt : under, cloth: kit.lining }[legs],
      { bare: flesh, plate: armour(7), leather: weave(7), cloth: weave(7) }[legs],
      'leg',
    );
}

// Around a leg the front is at a quarter. This is 1 there and falls away to both sides.
const shinward = (u) => max(0, cos((u - 0.25) * 2 * PI));
// The shaft of a boot, its foot and its sole.
export function boots(fit) {
  const { p, kit, a, j, race, style, orc, plated, robed, hunts, furry, under } = fit,
    { piece, pair, armour, weave, leather, legAt } = fit;
  const boot = piece('boot' + style, () => {
    const size = robed ? 0.5 : race >= 2 ? 1.2 : 1,
      top = plated ? 1.14 : 1.24;
    const rows = plated
      ? [
          [1.14, 0.034],
          [1.4, 0.026],
          [1.7, 0.024],
          [1.96, 0.03],
        ]
      : [
          [1.24, 0.03],
          [1.5, robed ? 0.006 : 0.018],
          [1.76, 0.022],
          [1.96, 0.03],
          // Only the ankle ever shows below a robe.
        ].slice(robed ? 1 : 0);
    const shaft = legging(
      a,
      rows.map(([v, lift]) => ({ v, lift: lift * size, paint: (_, t) => (t - top) / (1.96 - top) })),
      12,
      cell('boot-' + (plated ? 'plate' : 'leather')),
    );
    const { upper, sole } = footwear(a, plated ? 'plate' : 'leather', {
      bulk: robed ? 0.96 : 1.06,
      toe: orc ? 0.34 : 0.2,
      point: race === 1 ? 0.8 : 0,
      sole: robed ? 0.018 : race >= 2 ? 0.028 : 0.024,
    });
    const parts = { shaft: [shaft], upper: [upper], sole: [sole], brass: [], fur: [] };
    if (robed) return parts;
    if (plated) {
      // A keeled plate down the shin, a flared cuff behind it and a cop over the knee.
      const shin = slate(
        (s, u) => {
          const mid = 1 - abs(2 * u - 1);
          return legAt(
            lerp((furry ? 1.34 : 1.2) - 0.05 * mid, 1.8 + 0.06 * mid, s),
            lerp(0.55, -0.05, u),
            (0.032 + 0.024 * mid) * size,
          );
        },
        {
          rows: [0, 0.5, 1],
          cols: [0, 0.22, 0.5, 0.78, 1],
          wide: 0.026 * size,
          high: 0.012,
          region: cell('slate'),
        },
      );
      const cop = slate(
        (s, u) => {
          const [wide, lift] = look(
            [
              [0, 0.3, 0.05],
              [0.4, 1, furry ? 0.066 : 0.056],
              // On top of the fur, for those who wear it.
              [1, 0.26, furry ? 0.084 : 0.05],
            ],
            s,
          );
          const c = 2 * u - 1;
          return legAt(lerp(0.8, 1.22, s), 0.25 - 0.2 * c * wide, (lift + 0.024 * (1 - abs(c))) * size);
        },
        { rows: [0, 0.4, 1], cols: [0, 0.5, 1], wide: 0.024 * size, high: 0.014, region: cell('slate') },
      );
      Object.assign(parts, { shin, cop });
      parts.brass.push(
        hoop(legAt, 1.08, (u) => 1.2 + 0.05 * shinward(u) ** 2, {
          cols: 10,
          lift: (u) => (0.044 - 0.012 * shinward(u)) * size,
        }),
        // A broad cuff over the ankle, drawn to a point in front.
        hoop(legAt, (u) => 1.76 - 0.1 * shinward(u) ** 3, 1.93, {
          cols: 12,
          lift: (u) => (0.044 + 0.01 * shinward(u)) * size,
          high: 0.02,
        }),
      );
    } else
      parts.brass.push(hoop(legAt, 1.83, 1.92, { cols: 10, lift: 0.03 * size, high: 0.01 }));
    // A cuff folded down below the knee, of fur in the cold north.
    if (furry || hunts)
      parts.fur.push(
        legging(
          a,
          [
            [1.0, 0.012],
            [1.05, 0.05],
            [1.16, 0.06],
            [1.27, furry ? 0.066 : 0.058],
          ].map(([v, lift]) => ({ v, lift: lift * size, paint: (_, t) => (t - 1) / 0.27 })),
          10,
          cell(furry ? 'fur' : 'leather'),
        ),
      );
    if (furry) {
      const line = Array.from({ length: 11 }, (_, i) => legAt(1.24, i / 10, 0.07 * size));
      parts.fur.push(
        fringe(line, () => [0, -0.085 * size, 0], fluff, {
          ups: (i) => unit([line[i][0] - j.shin[0], 0.25, line[i][2] - j.shin[2]]),
        }),
      );
    }
    return parts;
  });
  // The straps and toe caps of leather boots are a paler hide.
  const hides = plated ? 0x3a2820 : 0x7a5434;
  p.accent(hides);
  pair(boot.shaft, plated ? kit.metal : leather, plated ? armour(1) : weave(1), 'leg');
  pair(boot.upper, plated ? kit.metal : leather, plated ? armour(1) : weave(1), 'leg');
  p.accent(0x4e3726);
  pair(boot.sole, 0x4e3726, cloth, 'leg');
  const knees = bones.shin.map((b) => [b, 1]);
  p.accent(under);
  // The shin plate is stiff, and the cop turns halfway between the thigh and the shin. Bands follow the leg.
  if (boot.cop)
    for (const [{ face, frame }, pin] of [
      [boot.shin, knees],
      [boot.cop, bones.leg.map((leg, k) => [leg, 0.45, bones.shin[k], 0.55])],
    ]) {
      pair(face, kit.metal, armour(1), pin);
      pair(frame, gold, armour(1), pin);
    }
  pair(boot.brass, gold, armour(1), 'leg');
  pair(boot.fur, furry ? kit.fur : leather, cloth, 'leg');
}

// From the shoulder to the wrist.
export function sleeves(fit) {
  const { p, kit, a, style, orc, plated, robed, barearm, under, piece, pair, armour, weave, leather } = fit,
    { armAt, sleeveOf } = fit;
  const short = style === 'plain' || (style === 'leather' && !orc);
  p.accent(plated ? kit.cloth : kit.lining);
  const arm = piece('arm' + (barearm ? 'bare' : sleeveOf + short + style), () =>
    sleeve(
      a,
      (plated && !barearm
        ? [-0.7, -0.2, 0.1, 0.36, 0.62, 0.86, 1, 1.15, 1.4]
        : robed
          ? [-0.7, -0.35, -0.05, 0.2, 0.45, 0.72, 0.94, 1.05, 1.25]
          : [-0.7, -0.35, -0.05, 0.18, 0.42, 0.66, 0.88, 1, 1.12, 1.3, 1.55, 1.8, 2.02].slice(
              0,
              style === 'plain' ? -1 : undefined,
            )
      ).map((v) => ({
        v,
        // The shoulder end tucks under the trunk.
        lift:
          v < -0.5
            ? -0.03
            : v < -0.25
              ? -0.012
              : barearm
                ? 0.001
                : short && v > 1.05
                  ? 0.002
                  : 0.01 + (robed ? 0.02 * ease(0.2, 1, v) : 0),
      })),
      armCols,
      cell('arm-' + (barearm ? 'bare' : sleeveOf)),
    ),
  );
  pair(
    arm,
    barearm ? kit.skin : plated ? kit.metal : style === 'leather' ? kit.lining : kit.cloth,
    barearm ? flesh : plated ? armour(0) : weave(0),
    'arm',
  );
  // A rolled seam joins a plain sleeve to its shoulder.
  if (style === 'plain')
    pair(
      piece('seam', () =>
        hoop(armAt, -0.12, 0.07, {
          cols: armCols,
          lift: 0.026,
          high: 0.012,
          bevel: 0.4,
          region: cell('leather'),
        }),
      ),
      leather,
      cloth,
      'arm',
    );
}

// Bracers with a keeled guard, or the fallen sleeves of a robe.
export function bracers(fit) {
  const { p, kit, a, j, race, woman, style, plated, robed, furry, piece, pair, armour, weave, leather } = fit,
    { armAt, sleeveOf } = fit;
  // On an arm the outer side is at the middle. This is 1 there and falls away to both sides.
  const outer = (u) => max(0, -cos(u * 2 * PI));
  const bracer = piece('bracer' + plated, () => {
    const size = (plated ? 1 : 0.8) * (race >= 2 ? 1.2 : 1);
    const rows = [
      [1.16, 0.036],
      [1.4, 0.026],
      [1.7, 0.02],
      [1.9, 0.024],
    ];
    const shell = sleeve(
      a,
      rows.map(([v, lift]) => ({ v, lift: lift * size, paint: (_, t) => (t - 1.16) / 0.74 })),
      armCols,
      cell('bracer-' + (plated ? 'plate' : 'leather')),
    );
    // A keeled plate along the outside of the forearm.
    const guard = slate(
      (s, u) => {
        const mid = 1 - abs(2 * u - 1);
        return armAt(
          lerp(1.16 - 0.24 * mid * plated, 1.84 + 0.04 * mid, s),
          lerp(0.79, 0.21, u),
          (lerp(0.056, 0.032, s) + 0.02 * mid) * size,
        );
      },
      {
        rows: [0, 0.45, 1],
        cols: [0, 0.25, 0.5, 0.75, 1],
        wide: 0.024 * size,
        high: 0.012,
        region: cell(plated ? 'slate' : 'hide'),
      },
    );
    return {
      shell,
      guard: guard.face,
      brass: [
        guard.frame,
        hoop(armAt, (u) => 1.1 - 0.06 * outer(u) ** 2, 1.24, {
          cols: armCols,
          lift: (u) => (0.042 + 0.008 * outer(u)) * size,
        }),
        hoop(armAt, 1.83, 1.95, { cols: armCols, lift: 0.024 * size, high: 0.012 }),
      ],
      fur: furry
        ? fringe(
            Array.from({ length: 10 }, (_, i) => armAt(1.12, i / 9, 0.05 * size)),
            () => unit(add(j.arm, j.fore, -1)).map((n) => n * 0.06 * size),
            fluff,
          )
        : null,
    };
  });
  p.accent(style === 'plain' ? 0x8a6c48 : 0x2c1f1a);
  if (style === 'plain') pair(bracer.shell, leather, weave(6), 'arm');
  else if (!robed) {
    pair(bracer.shell, plated ? kit.metal : leather, plated ? armour(6) : weave(6), 'arm');
    pair(bracer.guard, plated ? kit.metal : leather, plated ? armour(6) : weave(6), 'arm');
    pair(bracer.brass, gold, armour(6), 'arm');
    if (bracer.fur) pair(bracer.fur, kit.fur, cloth, 'arm');
  } else {
    // Wide sleeves fall open and stop short of the wrist, so a reaching hand is never lost in them.
    p.accent(kit.lining);
    const bell = piece('bell' + sleeveOf, () => {
      const size = race === 2 && !woman ? 0.8 : 1;
      const rows = [
        [0.96, 0.02],
        [1.2, 0.034],
        [1.48, 0.056],
        [1.74, 0.08],
      ];
      // They hang lowest on the outside.
      const drop = (u) => 0.72 + 0.5 * max(0, -cos((u - 0.05) * 2 * PI + 1.2));
      const shape = sleeve(
        a,
        rows.map(([v, lift]) => ({
          v,
          lift: (u) => lift * size * drop(u),
          paint: (_, t) => 0.45 + (t - 0.96) * 0.62,
        })),
        armCols,
        cell('arm-' + sleeveOf),
      );
      return {
        shape,
        rim: hoop(armAt, 1.7, 1.83, { cols: armCols, lift: (u) => 0.08 * size * drop(u), high: 0.012 }),
      };
    });
    pair(bell.shape, kit.cloth, weave(6), 'arm');
    pair(bell.rim, gold, armour(6), 'arm');
  }
}

// Fists and gloves.
export function hands(fit) {
  const { p, kit, a, race, plated, hunts, savage, under, piece, put, weave } = fit;
  const gloved = (plated && !savage && race !== 1) || hunts;
  const fists = piece('hands' + gloved, () =>
    [1, 0.34].map((curl) => hand(a, curl, cell(gloved ? 'glove' : 'hand'), { bulk: gloved ? 1.12 : 1.04 })),
  );
  p.accent(gloved ? 0x7a5434 : under);
  for (const k of [0, 1]) {
    p.pin([bones.hand[k], 1]);
    // The weapon hand is always closed.
    for (const part of fists[k === 0 && kit.armed ? 0 : 1])
      put(k ? part : reflect(part), gloved ? 0x522c1e : kit.skin, gloved ? weave(6) : flesh);
  }
}

// A long robe and the panel that falls from the belt in front of it.
export function robe(fit) {
  const { p, kit, a, j, g, job, top, piece, put, weave, hw, hd, hz } = fit;
  // Wide enough for the legs inside at every height, and no wider than the feet at the hem.
  const cut = (t) => {
    const snug = 0.94 + 0.06 * ease(0, 0.1, t),
      [wide] = look(
        [
          [0, (hw + 0.03) * 1.02],
          [0.22, (hw + 0.03) * 1.2],
          [0.52, max(j.shin[0] + g.knee * 1.5, hw * 1.4)],
          [1, max(j.foot[0] + g.foot[0] * 1.35, hw * 1.68)],
        ],
        t,
      );
    return [lerp(top, 0.1, t), wide * snug, (hd + 0.035) * (1.06 + 0.86 * t ** 0.8) * snug, hz];
  };
  const robe = piece('gown', () =>
    gown(
      [0, 0.05, 0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.69, 0.78, 0.89, 1].map(cut),
      40,
      cell('robe'),
      { folds: 10, deep: 0.075 },
    ),
  );
  // A long panel falls from the belt in front. It carries the emblem, for it never stretches.
  const share = 0.9,
    across = (t) => hw * lerp(0.56, 0.72, t),
    before = (t) => {
      const [y, , d, z] = cut(t * share);
      return [y, z + d + 0.02];
    };
  const stole = piece('stole' + job, () =>
    panel(12, 6, cell('stole-' + (job === 3 ? 'sun' : 'star')), (u, v) => {
      const point = 0.07 * (1 - abs(u)),
        [y, z] = before(v),
        whole = (top - before(1)[0] + point) / (2 * across(0.4));
      return [
        u * across(v),
        y - point * v,
        z - 0.03 * u * u,
        1.04 - 0.1 * v,
        laid(v * whole, whole, 3.5),
      ];
    }),
  );
  kit.hung = pattern(a, { skirt: cut, flaps: [before], wide: across(0.6) });
  p.accent(kit.lining);
  p.pin((x, y, z) => {
    const t = (top - y) / (top - 0.1),
      [, w, d, z0] = cut(min(1, max(0, t)));
    return bind(skirtPins(t, Math.atan2(x / w, (z - z0) / d)));
  });
  put(robe, kit.cloth, weave(7));
  p.pin((x, y) => bind(flapPins((top - y) / (top - before(1)[0]), 0)));
  p.accent(kit.cloth);
  put(stole, kit.lining, weave(7));
}

// The short skirt of working folk, with an apron for some.
export function tunic(fit) {
  const { p, kit, a, j, g, weights, woman, rib, waist, hip, top, piece, put, hw, hd, hz, skirtPin } = fit;
  // Half widths of the skirt at 0 to 1 from the belt to its hem, clear of the thighs beneath it.
  const drop = woman ? 0.66 * hip : 0.34;
  const flare = (t) => {
    const k = 1.08 + (woman ? 0.56 : 0.24) * t,
      knee = min(1, (t * drop) / (hip - j.shin[1])),
      clear = (lerp(j.leg[0], j.shin[0], knee) + g.thigh * 1.3 + 0.03) * ease(-0.1, 0.3, t);
    return [max(clear, (hw + 0.026) * k), max(clear * 0.8, (hd + 0.03) * k)];
  };
  // It hangs over the thighs, which lean forward to the knees.
  const forward = (t) => lerp(hz, j.shin[2], 0.6 * t);
  const tail = piece('tunic', () =>
    gown(
      [0, 0.14, 0.36, 0.66, 1].map((t) => [lerp(top, hip - drop, t), ...flare(t), forward(t)]),
      24,
      cell('skirt'),
      { folds: 8, deep: 0.05 },
    ),
  );
  p.pin(skirtPin);
  p.accent(woman ? kit.cloth : kit.lining);
  put(tail, woman ? kit.lining : kit.cloth, cloth);
  if (kit.apron) {
    // A long apron, tied at the waist and hung from the neck by two straps.
    const apron = piece('apron', () => {
      const high = heightOf(a, 0.3),
        low = hip - drop * 0.86;
      const place = (u, v) => {
        const y = lerp(high, low, v),
          hang = (top - y) / (top - hip + drop);
        const angle = u * look(
          [
            [0, 0.5],
            [0.32, 0.62],
            [0.46, 0.92],
            [1, 0.86],
          ],
          v,
        )[0],
          way = [sin(angle), 0, cos(angle)];
        // Against the body as far as the belt, and just in front of the skirt below it.
        if (hang < 0.08) {
          const from = [0, y, lerp(hz, j.chest[2], ease(hip, rib, y))];
          return add(from, way, a.torso.leave(from, way, 0.024));
        }
        const [wide, deep] = flare(hang).map((n) => n * (1.01 + 0.05 * hang) + 0.014);
        return [wide * way[0], y, forward(hang) + deep * way[2]];
      };
      const sheet = panel(12, 8, cell('apron'), (u, v) => [...place(u, v), 1 - 0.1 * v]);
      const [x] = place(0.92, 0.02);
      // Straps lie on the chest all the way up to the neck.
      const strap = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t) => {
        const from = [lerp(x, g.neck * 1.15, t), lerp(high - 0.02, j.arm[1] + 0.03, t), j.chest[2]];
        return add(from, [0, 0, 1], a.torso.leave(from, [0, 0, 1], 0.02));
      });
      return {
        sheet,
        strap: cord(strap, [0.02, 0.008], { sides: 4, up: [0.2, 0.5, 1], region: cell('leather') }),
      };
    });
    // The bib bends with the chest and the rest swings with the legs.
    p.pin((x, y, z) => (y > top ? weights.trunk(x, y, z) : skirtPin(x, y)));
    put(apron.sheet, kit.apron, cloth);
    p.pin(weights.trunk);
    for (const part of [apron.strap, reflect(apron.strap)]) put(part, kit.apron, cloth);
  }
}

// Heraldic cloth before and behind.
export function tabard(fit) {
  const { p, kit, a, g, race, orc, savage, hip, top, piece, put, weave, leather, house, hw, hd, hz } = fit;
  // A heraldic tabard in front and a shorter one behind, over plates or leather at the hips. Each hangs from
  // the middle of the belt, so it swings without ever spreading.
  const long = (orc ? 0.56 : 0.6) * (hip / 1.16),
    half = (t) => lerp(0.7, 0.8, t) * hw;
  const falls = [1, 0.86].map((share) => (t) => {
    const y = lerp(top, hip - long * share, t),
      s = share === 1 ? 1 : -1;
    // It falls straight from the belt, over the fullest part of the belly.
    const out = max(
      lerp(hd + 0.045, hd + 0.085 + g.thigh * 0.24, ease(0, 0.6, t)),
      s * (a.torso.leave([0, max(y, hip), hz], [0, 0, s], 0.045)),
    );
    return [y, hz + s * out];
  });
  const flaps = piece('tabard' + race, () =>
    falls.map((fall, back) =>
      panel(9, 8, cell('tabard-' + house.name), (u, v, r, c) => {
        // Orcs wear theirs to shreds. Everyone else's ends in a point.
        const end = savage ? 0.09 * (1 - abs(u)) - 0.07 * (c % 2) : 0.14 * (hip / 1.16) * (1 - abs(u)),
          s = back ? -1 : 1;
        const [y, z] = fall(v),
          whole = (top - fall(1)[0] + end) / (2 * half(0.5)),
          wave = 0.35 * sin(u * 7) + 0.65 * cos(u * 4.4);
        return [
          s * u * half(v),
          y - end * v,
          z + s * (0.016 * v * wave - 0.03 * u * u),
          1 - 0.1 * v + 0.14 * v * wave,
          laid(v * whole, whole, 2),
        ];
      }),
    ),
  );
  kit.hung = pattern(a, { flaps: falls, wide: half(0.6), cop: 0.06 });
  flaps.forEach((flap, back) => {
    const low = falls[back](1)[0];
    p.pin((x, y) => bind(flapPins((top - y) / (top - low), back)));
    put(flap, kit.cloth, weave(7));
  });
}

// Plates overlap down the outside of each thigh, every row wider than the one that covers it.
export function hips(fit) {
  const { p, kit, a, j, g, race, style, plated, brigand, under, hip, top, piece, pair, armour, weave } = fit,
    { leather, hw, hd, hz } = fit;
  const plates = piece('hips' + style, () =>
    [1, 0].map((i) => {
      const drop = 0.135 * (hip / 1.16) * (race === 3 ? 1.25 : 1),
        high = top + 0.012 - i * drop * 0.92;
      return slate(
        (s, u) => {
          const mid = 1 - abs(2 * u - 1),
            turn = lerp(1.62 + 0.96, 1.62 - 1.14, u),
            // Each row comes to a point in front and behind.
            y = high - drop * (1.3 * s + 0.34 * s * (abs(2 * u - 1) > 0.3 && abs(2 * u - 1) < 0.8));
          // Clear of the hip above and of the thigh below, and flaring over the next row down.
          const low = ease(0, 0.24, top - y),
            flare = 0.022 + 0.014 * i + 0.034 * s + 0.008 * mid;
          return [
            sin(turn) * (lerp(hw + 0.02, j.leg[0] + g.thigh * 1.12, low) + flare),
            y,
            hz + cos(turn) * (lerp(hd + 0.03, g.thigh * 1.28, low) + flare),
          ];
        },
        {
          rows: [0, 1],
          cols: [0, 0.2, 0.42, 0.58, 0.8, 1],
          wide: 0.028 * (race >= 2 ? 1.15 : 1),
          high: 0.013,
          region: cell(plated ? 'slate' : 'hide'),
          tone: (s) => 0.7 + 0.3 * s,
          tucked: true,
        },
      );
    }),
  );
  const thigh = [0, 1].map((k) => [bones.hips, 0.45, bones.leg[k], 0.55]);
  p.accent(under);
  for (const { face, frame } of plates) {
    pair(face, plated || brigand ? kit.metal : leather, plated ? armour(7) : weave(7), thigh);
    pair(frame, gold, armour(7), thigh);
  }
}

// The belt, its buckle and its stone.
export function belt(fit) {
  const { p, a, weights, race, style, plated, robed, savage, piece, put, pair, armour, weave, jewel } = fit,
    { leather, hw, hd, hz } = fit;
  const belt = piece('belt' + plated, () => {
    const size = (plated ? 1 : 0.8) * (race >= 2 ? 1.25 : 1);
    const band = bodice(
      a,
      [
        [0.585, 0.012],
        [0.6, 0.034],
        [0.665, 0.04],
        [0.73, 0.038],
        [0.745, 0.014],
      ].map(([v, lift]) => ({
        v,
        lift: lift * size + (robed ? 0.012 : 0.006),
        paint: (_, t) => (t - 0.585) / 0.16,
      })),
      cols,
      cell('belt'),
    );
    const at = heightOf(a, 0.665),
      front = band.attributes.position.getZ(2 * (cols + 1) + cols / 2);
    const w = 0.082 * size * (race >= 2 ? 1.1 : 1),
      big = plaque(
        [
          [-0.7, 1],
          [0.7, 1],
          [1.1, 0.5],
          [1.1, -0.5],
          [0.7, -1],
          [0, -1.25],
          [-0.7, -1],
          [-1.1, -0.5],
          [-1.1, 0.5],
        ].map(([x, y]) => [x * w, y * w]),
        0.034,
        { bevel: 0.24, region: cell('buckle') },
      );
    const inner = plaque(
      [
        [0, 1],
        [0.8, 0],
        [0, -1],
        [-0.8, 0],
      ].map(([x, y]) => [x * w * 0.62, y * w * 0.62]),
      0.022,
      { bevel: 0.45 },
    );
    return {
      band,
      buckle: big.translate(0, at, front - 0.008),
      stone: inner.translate(0, at, front + 0.024),
    };
  });
  p.pin(weights.trunk);
  put(belt.band, leather, weave(0));
  put(belt.buckle, gold, armour(0));
  if (savage) {
    // A horned skull grins from the buckle.
    const skullParts = piece('skull', () => {
      const [x, y, z] = [
        0,
        heightOf(a, 0.665),
        belt.band.attributes.position.getZ(2 * (cols + 1) + cols / 2) + 0.02,
      ];
      const bone = plaque(
        [
          [0, 0.1],
          [0.07, 0.085],
          [0.09, 0.02],
          [0.062, -0.03],
          [0.045, -0.1],
          [0, -0.115],
          [-0.045, -0.1],
          [-0.062, -0.03],
          [-0.09, 0.02],
          [-0.07, 0.085],
        ],
        0.045,
        { bevel: 0.4, dome: 0.02 },
      );
      const horns = [-1, 1].map((k) =>
        cord(
          curve(
            [
              [k * 0.07, 0.05, 0.02],
              [k * 0.14, 0.055, 0.03],
              [k * 0.17, 0.11, 0.04],
              [k * 0.15, 0.17, 0.05],
            ],
            2,
          ),
          (t) => 0.026 * (1 - 0.94 * t),
          { sides: 6, region: cell('horn') },
        ),
      );
      const fangs = [-1, 1].map((k) =>
        cord(
          curve(
            [
              [k * 0.035, -0.07, 0.04],
              [k * 0.05, -0.12, 0.055],
              [k * 0.04, -0.17, 0.05],
            ],
            2,
          ),
          (t) => 0.014 * (1 - 0.9 * t),
          { sides: 5, region: cell('horn') },
        ),
      );
      const eyes = [-1, 1].map((k) =>
        plaque(
          [
            [0.03, 0.018],
            [0.03, -0.012],
            [-0.022, -0.016],
          ].map(([u, v]) => [k * u, v]),
          0.01,
        ).translate(k * 0.036, 0.018, 0.056),
      );
      const move = (part) => part.translate(x, y, z);
      return { ivory: [...horns, ...fangs].map(move), bone: [bone].map(move), eyes: eyes.map(move) };
    });
    skullParts.ivory.forEach((part) => put(part, 0xe8d4ac, cloth));
    skullParts.bone.forEach((part) => put(part, 0xd8c49a, paint('stone')));
    skullParts.eyes.forEach((part) => put(part, 0x2a1410, forge));
  } else if (style === 'plain') put(belt.stone, 0x8a6a40, forge);
  else put(belt.stone, jewel(0), glow);
  if (style === 'plain') {
    const pouch = piece('pouch', () => {
      const shape = plaque(
        [
          [-0.05, 0.05],
          [0.05, 0.05],
          [0.058, -0.04],
          [0.03, -0.065],
          [-0.03, -0.065],
          [-0.058, -0.04],
        ],
        0.05,
        { bevel: 0.3, region: cell('leather') },
      );
      return shape.rotateY(1.05).translate(hw * 0.92, heightOf(a, 0.78), hz + hd * 0.72);
    });
    pair(pouch, leather, cloth, [
      [bones.hips, 1],
      [bones.hips, 1],
    ]);
  }
}

// Arrows over the shoulder.
export function quiver(fit) {
  const { p, kit, a, j, rib, hip, piece, put, gild, leather } = fit;
  const quiver = piece('quiver', () => {
    // Local to the quiver, which stands on its base and leans across the back.
    const size = hip / 1.16,
      from = [0, rib - 0.02, j.chest[2]],
      behind = from[2] - a.torso.leave(from, [0, 0, -1], 0.03);
    const set = (part) =>
      part
        .scale(size, size, size)
        .rotateZ(-0.52)
        .rotateX(-0.12)
        .translate(-j.arm[0] * 0.18, rib - 0.2 * size, behind - 0.085 * size);
    const tube = [
      [0, -0.06, 0],
      [0, 0.12, 0.004],
      [0, 0.3, 0.004],
      [0, 0.46, 0],
    ];
    const shafts = [
      [-0.035, 0.01, 0.12],
      [0.03, 0.03, 0.15],
      [0.01, -0.035, 0.09],
      [0.045, -0.02, 0.12],
    ];
    return {
      case: set(cord(tube, (t) => 0.06 + 0.022 * t, { sides: 8, region: cell('leather') })),
      rims: [0.45, 0.06].map((y, i) =>
        set(ring([0, y, 0], [0, 1, 0], i ? 0.07 : 0.084, 0.03, { sides: 8 })),
      ),
      vanes: shafts.flatMap(([x, z, y]) =>
        [0, 1].map((n) =>
          set(
            blade([
              [0.075, 0, 0],
              [0.045, 0.022, 0.003],
              [-0.05, 0.022, 0.003],
              [-0.075, 0.003, 0.003],
            ], cell('leaf'))
              .rotateY(n * 1.57 + x * 9)
              .translate(x, 0.46 + y, z),
          ),
        ),
      ),
    };
  });
  p.pin([bones.chest, 1]);
  put(quiver.case, leather, cloth);
  quiver.rims.forEach((rim) => put(rim, gold, gild(4)));
  quiver.vanes.forEach((vane, i) => put(vane, i % 4 < 2 ? 0xe8dcc0 : kit.cloth, cloth));
}

// The cloak.
export function cloak(fit) {
  const { p, kit, a, j, weights, race, robed, hip, piece, put, weave, house } = fit;
  const cape = piece('cape' + robed, () => {
    const [, nape] = j.cape,
      wide = j.arm[0] * (robed ? 0.94 : 1),
      cols = 16;
    // It lies on the shoulder blades and falls straight from wherever they stand out furthest.
    const back = (y) => -a.torso.leave([0, y, j.chest[2]], [0, 0, -1], 0.035) + j.chest[2];
    const fall = [];
    return panel(9, cols, cell('cloak-' + house.name), (u, v, r, c) => {
      // Gathered at the neck, then four deep folds that open toward the hem.
      const [half] = look(
        [
          [0, 0.5],
          [0.12, 0.78],
          [0.4, 0.9],
          [1, 1.22],
        ],
        v,
      );
      const fold = 1 - 2 * abs(sin(u * PI * 1.82 + 0.35)) ** 0.75,
        deep = 0.012 + 0.058 * ease(0.08, 0.9, v);
      const y = lerp(nape + 0.015 - 0.05 * u * u, 0.12 + house.hem(c, u, cols) * hip, v ** 0.92);
      fall[r] = min(fall[r - 1] ?? 1, back(max(y, hip)));
      return [
        -u * half * wide - 0.35 * deep * cos(u * PI * 3.64 + 0.7),
        y,
        fall[r] - 0.02 - 0.12 * v * v + 0.1 * u * u * (1 - 0.6 * v) - deep * (0.5 + 0.5 * fold),
        0.8 + 0.3 * fold * ease(0, 0.35, v),
      ];
    });
  });
  p.pin(weights.cape);
  p.accent(kit.cape === kit.cloth ? kit.lining : kit.cloth);
  put(cape, kit.cape, weave(9));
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
  const { p, kit, pins, job, style, plated, armour, weave, rich, jewel } = fit;
  p.accent(kit.lining);
  if (style !== 'plain')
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
