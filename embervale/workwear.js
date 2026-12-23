import * as T from './lib/three.module.min.js';
import { bones, bind } from './attire.js';
import { reflect } from './armoury.js';
import { cell, paint } from './wardrobe.js';
import { stuff } from './forge.js';
import {
  add,
  bodice,
  cord,
  curve,
  ease,
  fade,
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
  weave,
  within,
} from './tailor.js';
import { cast, hoop, loft, ribbon, track } from './plating.js';
import { pattern, skirtPins } from './drapery.js';
import { footwear } from './footwear.js';
import { hats } from './hats.js';
import { quill, shag } from './pauldrons.js';

// THE CLOTHES OF THE TOWN
//
// Everyone with a trade dresses for it. `kit.garb` lists what each wears, from the table of trades in
// models.js:
//   body    the cell of the trunk, `cloth` its dye and `lining` the second one
//   sleeves 'rolled' over the elbow, 'long' or 'bare'      shirt  their dye
//   skirt   'long', 'coat', or a short tail if left out     hem    the dye of its ribbon
//   apron   its cell, with `apronDye`                       legs   the dye of the hose
//   hat     from hats.js, with `hatDye`                     things carried about, from `goods` below
// As in outfit.js, each function dresses one part of the body.
const { sin, cos, PI, abs, hypot, min, max } = Math;
const { lerp } = T.MathUtils;
const cloth = paint('dress', 'brass'),
  hide = paint('dress', 'iron'),
  metal = paint('armour', 'iron'),
  flesh = paint('skin');
const cols = 24; // Around the trunk.
const around = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
const pair = (points) => [points, reflect(points)];

// ——— Pieces that people of every kind wear ———
// The head of an orc hangs forward, so his clothes are cut low in front, unless a hood hides his neck.
export const deepNeck = ({ kit, bull }) => bull && ![
  'hood', 'mask', 'cowl',
].includes(kit.garb.hood ?? kit.garb.hat);
// Everything over the ribs. `region` is a cell painted for the trunk, which ends a little below the belt.
export function shell(fit, name, { lift = 0.014, open = false, more = 0 } = {}) {
  const { a, piece } = fit;
  const front = (u) => max(0, cos((u - 0.5) * 2 * PI)),
    wide = open || deepNeck(fit);
  return piece('shell' + name + wide, () =>
    bodice(
      a,
      [0, 0.05, 0.11, 0.17, 0.23, 0.29, 0.36, 0.43, 0.5, 0.57, 0.64, 0.72, 0.8].map((v) => ({
        // Broad necks need a neckline cut lower in front.
        v: wide && v < 0.23 ? (u) => lerp(0.05 + 0.13 * front(u) ** 0.7, 0.23, v / 0.23) : v,
        lift: lift + (v === 0 ? 0.008 : 0) + more * ease(0.3, 0.8, v),
        paint: (_, t) => t / 0.8,
      })),
      cols,
      cell(name),
    ),
  );
}
// Skin inside a low neckline.
export function nape({ p, kit, a, piece, put, weights }) {
  const { x, y, w, h } = cell('arm-bare'),
    patch = { x: x + w * 0.3, y: y + h * 0.04, w: w * 0.4, h: h * 0.16 };
  p.pin(weights.trunk);
  put(
    piece('nape', () =>
      bodice(
        a,
        [0, 0.05, 0.1, 0.15, 0.2].map((v) => ({ v, lift: 0.001, paint: (_, t) => t * 5 })),
        cols,
        patch,
      ),
    ),
    tanned(kit),
    flesh,
  );
}
// Hose, close at the ankle and loose at the knee.
export const hose = (fit, region, { loose = 0.012, tuck = 0 } = {}) =>
  fit.piece('hose' + region, () =>
    legging(
      fit.a,
      [-0.12, 0.04, 0.2, 0.4, 0.62, 0.82, 0.98, 1.2, 1.45, 1.7, 1.94].map((v) => ({
        v,
        // Drawn in at the hips, where a skirt or a coat lies over them.
        lift: 0.008 + loose * sin(min(PI, v * 2.4)) ** 2 - tuck * fade(0, 0.65, v),
      })),
      14,
      cell(region),
    ),
  );
// Boots: a creased shaft laced in front, its top folded over, on a stitched shoe.
export function boot(fit, { top = 1.22, cuff = true, last = 'soft', skin = 'shoe', bulk = 1.06 } = {}) {
  const { a, race, piece } = fit;
  return piece('work boot' + [top, cuff, last, skin], () => {
    const size = race >= 2 ? 1.2 : 1;
    const rows = [
      [top, 0.028],
      [lerp(top, 1.96, 0.3), 0.02],
      [lerp(top, 1.96, 0.62), 0.021],
      [lerp(top, 1.96, 0.8), 0.016],
      [1.96, 0.026],
    ];
    const shaft = legging(
      a,
      rows.map(([v, lift]) => ({ v, lift: lift * size, paint: (_, t) => lerp(0, 1, (t - 1.22) / 0.74) })),
      13,
      cell('bootleg'),
    );
    const { upper, sole, strap, buckle } = footwear(a, last, {
      bulk,
      toe: 0.24,
      sole: race >= 2 ? 0.042 : 0.036,
      skin,
      tread: 'tread',
      band: last === 'soft' && ['strap', 'edging'],
    });
    const fold = legging(
      a,
      [
        [top - 0.02, 0.022], [top - 0.03, 0.044], [top + 0.05, 0.056], [top + 0.13, 0.052],
        [top + 0.135, 0.03],
      ].map(
        ([v, lift], i) => ({ v, lift: lift * size, paint: () => [0, 0.06, 0.4, 0.97, 1][i] }),
      ),
      12,
      cell('tanned'),
    );
    return { shaft, upper, sole, strap, buckle, fold: cuff ? fold : null };
  });
}
export function shoes(fit, parts, dye, laces = 0x9a7a52, upper = [dye, cloth]) {
  const { p, pair } = fit;
  p.accent(laces);
  pair(parts.shaft, dye, cloth, 'leg');
  pair(parts.upper, ...upper, 'leg');
  if (parts.fold) pair(parts.fold, new T.Color(dye).multiplyScalar(1.25), cloth, 'leg');
  if (parts.strap) {
    pair(parts.strap, new T.Color(dye).multiplyScalar(0.72), cloth, 'leg');
    pair(parts.buckle, stuff.gold, metal, 'leg');
  }
  pair(parts.sole, 0x5c4636, cloth, 'leg');
}
// A belt drawn through a square buckle, at a height on the trunk.
export const girdle = (fit, { at = 0.7, wide = 0.05, lift = 0.034, big = 1 } = {}) =>
  fit.piece('girdle' + [at, wide, lift, big], () => {
    const { a, trunkAt, race } = fit,
      size = race >= 2 ? 1.2 : 1;
    const band = track(
      trunkAt,
      around(28).map((u) => [at, u]),
      lift - 0.006,
      wide * 2 * size,
      0.012,
      { closed: true, region: cell('strap'), whole: 0.62, from: 0.04 },
    );
    const y = heightOf(a, at),
      z = trunkAt(at, 0.5, lift)[2],
      h = wide * 1.25 * size * big,
      w = h * 1.12;
    const frame = [
      [-w, h], [0, h * 1.06], [w, h], [w * 1.05, 0], [w, -h], [0, -h * 1.06], [-w, -h], [-w * 1.05, 0],
      [-w, h],
    ];
    const buckle = ribbon(
      frame.map(([x, up]) => [x, y + up, z + 0.018 - 0.05 * x * x]),
      frame.map(() => [0, 0, 1]),
      0.024 * size,
      0.012,
      { closed: true, region: cell('edging'), whole: 0.5 },
    );
    const tongue = cord([
      [-w * 0.9, y, z + 0.022], [0, y + 0.004, z + 0.036], [w * 1.05, y, z + 0.03],
    ], [0.008, 0.007], {
      sides: 5,
      region: cell('edging'),
    });
    // The loose end hangs down beside it.
    const tail = ribbon(
      [
        [w * 1.3, y + 0.004, z + 0.012], [w * 2, y - 0.004, z + 0.008], [w * 2.5, y - 0.05, z + 0.012],
        [w * 2.62, y - 0.13, z + 0.02],
      ],
      [[0.2, 0, 1], [0.3, 0, 1], [0.4, 0.1, 1], [0.4, 0, 1]].map(unit),
      wide * 1.3,
      0.008,
      { region: cell('strap'), whole: 0.62 },
    );
    return { band, tail, metal: [buckle, tongue] };
  });
// A bag of hide with a flap, seen from outside: `w` and `h` are half its size.
export const bag = (w, h, deep) => [
  plaque(
    [[-w, h], [w, h], [w * 1.08, -h * 0.4], [w * 0.8, -h], [-w * 0.8, -h], [-w * 1.08, -h * 0.4]],
    deep,
    { bevel: 0.3, region: cell('tanned'), dome: 0.004 },
  ),
  plaque(
    [
      [-w * 1.06, h * 1.1], [w * 1.06, h * 1.1], [w * 1.1, h * 0.1], [w * 0.5, -h * 0.34],
      [-w * 0.5, -h * 0.34], [-w * 1.1, h * 0.1],
    ],
    deep * 0.42,
    { bevel: 0.16, region: cell('tanned'), dome: 0.003 },
  ).translate(0, 0, deep * 0.8),
];
const stud = (r) =>
  cord([[0, 0, 0], [0, 0, r * 0.5], [0, 0, r * 0.8]], (t) => r * Math.sqrt(1 - 0.96 * t * t), {
    sides: 8,
    up: [0, 1, 0],
    region: cell('edging'),
    span: [0.1, 0.2],
  });
// Put a piece on the hips: `turn` runs from the front toward the actor's left, `v` is a height on the trunk.
export const onHip = (fit, g, turn, v, lift = 0.02) => {
  const { a, kit, trunkAt } = fit,
    y = heightOf(a, v);
  let [x, , z] = trunkAt(0.8, 0.5 + turn / (2 * PI), lift);
  // A long skirt spreads right below the belt, so things lie on its folds.
  if (kit.garb.skirt === 'long') {
    const [, w, d, middle] = fit.spread(y - 0.09);
    [x, z] = [(w * 1.05 + lift) * sin(turn), middle + (d * 1.05 + lift) * cos(turn)];
  }
  return g.rotateY(turn).translate(x, y, z);
};

// ——— The trunk ———
// How far each garment stands away from the body.
const rise = { shirt: 0.012, waistcoat: 0.018, kirtle: 0.012, greatcoat: 0.024, jerkin: 0.018 };
export function trunk(fit) {
  const { p, kit, weights, put } = fit,
    { body, cloth: dye, lining, low } = kit.garb;
  p.pin(weights.trunk);
  p.accent(lining);
  put(shell(fit, body, { lift: rise[body], open: low, more: body === 'shirt' ? 0.008 : 0 }), dye, cloth);
  if (low || deepNeck(fit)) nape(fit);
}
// Where a scarf lies: close around the neck, or for an orc, whose head hangs forward, low on the chest.
export const neckline = (bull) => (u) => {
  const front = max(0, cos((u - 0.5) * 2 * PI));
  return bull ? 0.03 + 0.2 * front ** 0.6 : 0.03 + 0.05 * front ** 2;
};
// A cloth wound around the neck, which rolls over itself, falls in folds and ends in a point on the chest.
// Its lower edge is `torn` by that much.
export function swathe({ trunkAt, bull }, { torn = 0 } = {}) {
  const at = neckline(bull),
    rolls = [[0, -0.012], [0.12, 0.03], [0.34, 0.046], [0.5, 0.026], [0.72, 0.042], [1, 0.016]];
  return weave(5, 28, (_, u, r, c) => {
    const [s, lift] = rolls[r],
      front = max(0, cos((u - 0.5) * 2 * PI)),
      low = at(u) + 0.12 + 0.13 * front ** 5 + (c % 28 ? torn * sin(c * 7.3) * (0.5 + front) : 0);
    return {
      p: trunkAt(lerp(at(u) - 0.02, low, s), u, lift + (r && r < 5 ? 0.007 * sin(u * 26 + r * 2.4) : 0)),
      t: within(cell('bone-scarf'), u, s),
      s: 0.96 + 0.2 * front - 0.14 * s,
    };
  });
}
export function collar(fit) {
  const { p, kit, weights, bull, piece, put, trunkAt } = fit,
    { body, shirt, cloth: dye, scarf } = kit.garb;
  p.pin(weights.trunk);
  if (scarf) {
    // A kerchief drawn together at the throat.
    put(piece('neckerchief' + bull, () => swathe(fit)), scarf, cloth);
  }
  if (bull || body === 'kirtle') return;
  // A band of linen stands around the neck, and its corners lie on the chest.
  const band = piece('neckband', () =>
    hoop(trunkAt, -0.03, 0.05, { cols: 18, lift: 0.024, high: 0.014, region: cell('homespun') }),
  );
  put(band, body === 'greatcoat' ? dye : shirt ?? dye, cloth);
}

// ——— Legs ———
export function trousers(fit) {
  const { p, kit, pair } = fit,
    { legs = 0x4a3e34, skirt } = kit.garb;
  if (skirt === 'long') return;
  p.accent(new T.Color(legs).multiplyScalar(1.6));
  pair(hose(fit, 'breeches', { tuck: 0.05 }), legs, cloth, 'leg');
}
export function boots(fit) {
  const { kit } = fit,
    { skirt, boots: dye = 0x5a4030, low } = kit.garb;
  shoes(
    fit,
    boot(fit, { top: low ? 1.62 : skirt === 'long' ? 1.4 : 1.24, cuff: skirt !== 'long' && !low }),
    dye,
  );
}

// ——— Arms ———
// Arms that work outdoors are darker than a face, and painted orcs darker still.
const tanned = ({ skin, race }) => new T.Color(skin).multiplyScalar(race === 2 ? 0.66 : 0.84);
const bareRows = [0.86, 1, 1.12, 1.3, 1.55, 1.8, 2.02];
export function sleeves(fit) {
  const { p, kit, a, bull, piece, pair, armAt } = fit,
    { sleeves: kind = 'rolled', shirt, cloth: dye, body } = kit.garb,
    linen = shirt ?? dye;
  p.accent(dye);
  if (kind === 'bare') {
    const arm = piece('bare arm', () =>
      sleeve(
        a,
        [-0.4, -0.1, 0.1, 0.3, 0.52, 0.72, ...bareRows].map((v) => ({ v, lift: v < 0 ? -0.012 : 0.001 })),
        11,
        cell('arm-bare'),
      ),
    );
    pair(arm, tanned(kit), flesh, 'arm');
    // What is left of a sleeve that was torn off.
    const cap = piece('torn sleeve', () =>
      cast((s, u) => armAt(lerp(-0.62, 0.2 + 0.05 * sin(u * 40), s), u, lerp(-0.02, 0.03, ease(0, 0.5, s))), {
        rows: [0, 0.3, 0.65, 1],
        cols: around(14),
        thick: 0.012,
        region: cell('homespun'),
        shut: ['left', 'right', 'top'],
      }),
    );
    pair(cap, linen, cloth, 'arm');
    return;
  }
  const long = kind === 'long';
  const arm = piece('linen' + long, () =>
    sleeve(
      a,
      (long
        ? [
          [-0.7, -0.034], [-0.42, -0.022], [-0.2, -0.004], [0, 0.01], [0.2, 0.02], [0.45, 0.024],
          [0.7, 0.026], [0.92, 0.03], [1.05, 0.026], [1.25, 0.022], [1.5, 0.026], [1.72, 0.032],
          [1.86, 0.02],
        ]
        : [
          [-0.7, -0.034], [-0.42, -0.022], [-0.2, -0.004], [0, 0.012], [0.2, 0.024], [0.45, 0.032],
          [0.68, 0.036], [0.86, 0.034], [0.98, 0.02],
        ]
      ).map(([v, lift]) => ({
        v,
        // The cloth of an orc strains over the shoulder.
        lift: lift + (bull ? 0.03 * ease(-0.45, -0.1, v) * fade(0.1, 0.5, v) : 0),
        paint: (_, t) => max(0, t) / (long ? 1.9 : 1.3),
      })),
      14,
      cell('linen'),
    ),
  );
  pair(arm, linen, cloth, 'arm');
  // A piped seam lies wherever the sleeve comes out of the trunk. An orc's shoulders swallow it.
  if (!bull)
    pair(
      piece('armhole' + body, () => {
        const high = (v) => lerp(-0.03, 0.014, ease(-0.5, -0.12, v)),
          line = around(24).slice(1).map((u) => {
            let v = 0.2;
            while (v > -0.5 && a.torso.depth(...armAt(v, u, high(v))) > rise[body]) v -= 0.02;
            return [v, u];
          });
        const at = line.map(([v, u], i) => {
          const [before, after] = [line.at(i - 1)[0], line[(i + 1) % line.length][0]];
          return [v * 0.5 + (before + after) * 0.25, u];
        });
        const out = at.map((q) => unit(add(armAt(...q, 0.03), armAt(...q, 0.01), -1)));
        return cord(
          at.map(([v, u]) => armAt(v, u, high(v))),
          body === 'shirt' || body === 'greatcoat' ? 0.01 : 0.015,
          { sides: 5, closed: true, up: (_, i) => out[i % out.length], region: cell('homespun') },
        );
      }),
      dye,
      cloth,
      'arm',
    );
  if (long) {
    const cuff = piece(
      'cuffs',
      () => hoop(armAt, 1.76, 1.95, { cols: 11, lift: 0.026, high: 0.012, region: cell('tanned') }),
    );
    pair(cuff, body === 'greatcoat' ? kit.garb.lining : dye, cloth, 'arm');
    return;
  }
  const roll = piece('rolled cuff', () =>
    [[0.84, 0.99, 0.034], [0.95, 1.08, 0.028]].map(([from, to, lift]) =>
      hoop(armAt, (u) => from + 0.02 * sin(u * 9), (u) => to + 0.02 * sin(u * 7 + 1), {
        cols: 12,
        lift,
        high: 0.018,
        bevel: 0.45,
        region: cell('homespun'),
      }),
    ),
  );
  pair(roll, linen, cloth, 'arm');
  const fore = piece('bare forearm', () =>
    sleeve(a, bareRows.map((v) => ({ v, lift: 0.001 })), 11, cell('arm-bare')),
  );
  pair(fore, tanned(kit), flesh, 'arm');
}
// Guards of hide laced around the wrist.
export function bracers(fit) {
  const { p, kit, a, race, piece, pair, armAt } = fit,
    { cuffs, gloves, sleeves } = kit.garb,
    size = race >= 2 ? 1.15 : 1;
  if (gloves) {
    // The wide cuff of a working glove.
    const cuff = piece('gauntlet cuff', () =>
      cast((s, u) => armAt(lerp(1.42, 1.96, s), u, lerp(0.056, 0.02, s ** 0.8) * size), {
        rows: [0, 0.35, 0.7, 1],
        cols: around(12),
        thick: 0.02,
        region: cell('tanned'),
        shut: ['left', 'right', 'bottom'],
      }),
    );
    pair(cuff, gloves, cloth, 'arm');
  } else if (cuffs) {
    const wrap = piece('wrist guard', () => [
      sleeve(
        a,
        [[1.46, 0.008], [1.47, 0.02], [1.68, 0.016], [1.89, 0.018], [1.9, 0.006]].map(([v, lift], i) => ({
          v,
          lift: lift * size,
          paint: () => [0, 0.04, 0.5, 0.96, 1][i],
        })),
        11,
        cell('tanned'),
      ),
      ...[1.54, 1.8].map((v) =>
        track(armAt, around(12).map((u) => [v, u]), 0.02 * size, 0.024, 0.01, {
          closed: true,
          region: cell('strap'),
          whole: 0.4,
        }),
      ),
    ]);
    p.accent(0x9a7a52);
    pair(wrap[0], cuffs, cloth, 'arm');
    pair(wrap.slice(1), new T.Color(cuffs).multiplyScalar(0.62), cloth, 'arm');
  } else if (sleeves !== 'long') {
    // Nothing but a thong around the wrist.
    const thong = piece('thong', () =>
      track(armAt, around(12).map((u) => [1.92 + 0.02 * sin(u * 2 * PI), u]), 0.012 * size, 0.03, 0.012, {
        closed: true,
        region: cell('strap'),
        whole: 0.4,
      }),
    );
    pair(thong, 0x5e3f2e, cloth, 'arm');
  }
}
export function hands(fit) {
  const { p, kit, a, piece, put } = fit,
    { gloves } = kit.garb;
  const fists = piece('working hands' + !!gloves, () =>
    [1, 0.34].map((curl) =>
      hand(a, curl, cell(gloves ? 'glove' : 'hand'), { bulk: gloves ? 1.14 : 1.04, knuckles: true }),
    ),
  );
  p.accent(gloves ?? 0);
  for (const k of [0, 1]) {
    p.pin([bones.hand[k], 1]);
    for (const part of fists[1]) put(
      k ? part : reflect(part),
      gloves ?? tanned(kit),
      gloves ? paint('cloth') : flesh,
    );
  }
}

// ——— Below the belt ———
// The outline of a skirt at shares of its length: [height, half width, half depth, forward]. It is always
// wide enough for the thighs and knees inside it, and hangs on the bones of drapery.js.
export const cutOf = ({ j, g, hw, hd, hz, top }, low, full = 1) => {
  const knee = min(1, (top - j.shin[1]) / (top - low));
  return (t) => {
    const snug = 0.94 + 0.06 * ease(0, 0.1, t),
      share = t * ((top - low) / (top - 0.1));
    const [wide] = look(
      [
        [0, (hw + 0.026) * 1.02],
        [0.2 / max(0.3, (top - low) / (top - 0.1)), (hw + 0.034) * 1.22],
        [max(0.6, knee), max(j.shin[0] + g.knee * 1.6, hw * 1.46)],
        [1.4, max(j.foot[0] + g.foot[0] * 1.4, hw * 1.9)],
      ],
      t,
    );
    return [
      lerp(top, low, t),
      wide * snug * lerp(1, full, t),
      // Broad thighs push it out behind.
      lerp(hd + 0.032, max(hd + 0.032, g.thigh * 1.2 + 0.035), ease(0, 0.12, share)) *
        (1.05 + 0.74 * share ** 0.8) * snug * lerp(1, full, t),
      hz,
    ];
  };
};
export const hangs = (top, low, cut) => (x, y, z) => {
  const t = (top - y) / (top - low),
    [, w, d, z0] = cut(min(1, max(0, t)));
  return bind(skirtPins(t, Math.atan2(x / w, (z - z0) / d)));
};
const drops = [0, 0.06, 0.14, 0.24, 0.35, 0.47, 0.6, 0.73, 0.86, 1];
// The skirts of a coat, open in front from `gap` radians to either side of the middle.
const tails = (cut, region, gap, folds = 9, deep = 0.05) =>
  weave(drops.length - 1, 30, (_, u, r) => {
    const v = drops[r],
      [y, w, d, z] = cut(v),
      turn = PI + (u - 0.5) * 2 * (PI - gap * (0.3 + 0.7 * v)),
      wave = 0.65 * cos(turn * folds) + 0.35 * cos(turn * 14 + 1.3),
      swell = 1 + deep * v * wave;
    return {
      p: [w * swell * sin(turn), y, z + d * swell * cos(turn)],
      t: within(region, u, v),
      s: 0.94 + 0.2 * v * wave,
    };
  });
export function tunic(fit) {
  const { p, kit, a, j, weights, rib, hip, top, piece, put, hz, race } = fit,
    { cloth: dye, skirt, skirtDye, hem, apron, apronDye, half } = kit.garb;
  const long = skirt === 'long',
    coat = skirt === 'coat',
    tail = hip - 0.3 * (hip / 1.16),
    // An apron reaches below the knee, and the cloth is cut for whatever hangs lowest.
    skirtLow = long ? 0.15 : coat ? j.shin[1] * 0.72 : tail,
    apronLow = long ? 0.3 * (hip / 1.16) : j.shin[1] - 0.1 * (hip / 1.16),
    low = apron ? min(skirtLow, apronLow) : skirtLow,
    cut = cutOf(fit, low, long ? 1.12 : 1),
    share = (top - skirtLow) / (top - low);
  kit.hung = pattern(a, { skirt: cut, cop: long ? 0.02 : 0.06, plate: long ? 0.01 : 0.035 });
  fit.spread = (y) => cut(max(0, (top - y) / (top - low)));
  p.pin(hangs(top, low, cut));
  p.accent(hem ?? kit.garb.lining);
  const sheet = piece('skirts' + [skirt, !!apron], () =>
    coat
      ? tails((t) => cut(t * share), cell('petticoat'), 0.42)
      : gown(drops.map((t) => cut(t * share)), long ? 40 : 28, cell('petticoat'), {
          folds: long ? 11 : 8,
          deep: long ? 0.1 : 0.05,
          // A short tail shows only the plain cloth.
          to: long ? 1 : 0.66,
        }),
  );
  put(sheet, skirtDye ?? dye, cloth);
  if (kit.garb.stole) stole(fit, (t) => cut(t * share), hangs(top, low, cut));
  if (!apron) return;
  const bib = !half;
  const parts = piece('apron' + [apron, half, long], () => {
    const high = bib ? heightOf(a, 0.27) : top + 0.01,
      reach = high - apronLow;
    // Against the body as far as the belt, and just in front of the skirt below it.
    const place = (u, v) => {
      const y = high - reach * v,
        t = (top - y) / (top - low);
      const [turn] = look([[0, bib ? 0.62 : 0.94], [0.26, bib ? 0.74 : 0.96], [0.42, 0.98], [1, 0.8]], v),
        way = [sin(u * turn), 0, cos(u * turn)];
      const from = [0, y, lerp(hz, j.chest[2], ease(hip, rib, y))];
      const close = add(from, way, a.torso.leave(from, way, 0.036));
      if (t <= 0) return close;
      const [, w, d, z] = cut(t),
        out = 1.07,
        hung = [(w * out + 0.008) * way[0], y, z + (d * out + 0.016) * way[2]];
      // Whichever stands further out, belly or skirt.
      const [inner, outer] = [close, hung].map(([x, , z]) => hypot(x, z - hz));
      return mix(hung, close, ease(-0.012, 0.012, inner - outer) * fade(0.1, 0.3, t));
    };
    const front = panel(14, 10, cell(apron), (u, v) => [
      ...place(u, v),
      1 - 0.08 * v + 0.05 * sin(u * 7) * v,
    ]);
    // Bound along its edge, so that it is thicker than paper.
    const rim = [
      ...around(8).map((t) => [-1, t]),
      ...around(6).slice(1).map((t) => [2 * t - 1, 1]),
      ...around(8).slice(1).map((t) => [1, 1 - t]),
    ].map(([u, v]) => place(u, v));
    const bound = cord(rim, [0.009, 0.007], {
      sides: 4,
      up: (_, i) => unit([rim[i][0], 0, rim[i][2] - hz]),
      region: cell('strap'),
      span: [0, 0.3],
    });
    if (!bib) return { front, bound, straps: [] };
    const [x, y, z] = place(0.9, 0.02);
    // Straps run over both shoulders and cross behind.
    const over = [
      [x, y - 0.01, z],
      ...[
        [0.17, 0.592], [0.08, 0.612], [0.02, 0.64], [-0.02, 0.71],
      ].map(([v, u]) => fit.trunkAt(v, u, 0.034)),
      ...[
        [0.03, 0.83], [0.12, 0.9], [0.26, 0.98], [0.42, 1.05], [0.58, 1.11], [0.68, 1.14],
      ].map(([v, u]) => fit.trunkAt(v, u, 0.03)),
    ];
    const strap = ribbon(
      over,
      over.map(([x, y, z], i) => unit(i > 1 && i < 6 ? [0.15, 1, 0.1] : [x * 0.6, 0.35, z - j.chest[2]])),
      0.046 * (race >= 2 ? 1.2 : 1),
      0.012,
      { region: cell(apron === 'smithy' ? 'strap' : 'homespun'), whole: 0.62 },
    );
    return { front, bound, straps: [strap] };
  });
  const hang = hangs(top, low, cut);
  p.pin((x, y, z) => (y > top - 0.01 ? weights.trunk(x, y, z) : hang(x, y, z)));
  p.accent(hem ?? 0x9a3440);
  put(parts.front, apronDye, apron === 'smithy' ? hide : cloth);
  put(parts.bound, new T.Color(apronDye).multiplyScalar(0.8), cloth);
  p.pin(weights.trunk);
  for (const strap of parts.straps)
    for (const side of [strap, reflect(strap)]) put(side, new T.Color(apronDye).multiplyScalar(0.72), hide);
}
// A priest's stole: around the neck, down over the chest and to the knees.
function stole({ p, kit, top, trunkAt, weights, piece, put }, cut, hang) {
  const band = piece('stole', () => {
    const chest = [
      [0, 0.86], [-0.02, 0.76], [0, 0.66], [0.06, 0.61], [0.16, 0.585], [0.3, 0.575], [0.46, 0.57],
      [0.6, 0.57],
    ];
    const skirt = [0.02, 0.12, 0.24, 0.36, 0.48, 0.6].map((t) => {
      const [y, w, d, z] = cut(t),
        turn = 0.34 + 0.06 * t;
      return [w * 1.1 * sin(turn), y, z + d * 1.1 * cos(turn) + 0.024];
    });
    const path = [...chest.map(([v, u]) => trunkAt(v, u, 0.04)), ...skirt],
      long = path.reduce((sum, q, i) => (i ? sum + hypot(...add(q, path[i - 1], -1)) : 0), 0);
    const out = path.map(([x, y, z], i) =>
      unit(i < 3 ? [x * 0.4, 1, i < 2 ? -0.5 : 0.1] : i < 5 ? [x, 0.5, 1] : [x * 0.6, 0, 1]),
    );
    return ribbon(path, out, 0.105, 0.008, { region: cell('stole'), whole: long });
  });
  p.pin((x, y, z) => (y > top - 0.01 ? weights.trunk(x, y, z) : hang(x, y, z)));
  p.accent(kit.garb.stole);
  for (const side of [band, reflect(band)]) put(side, kit.garb.stole, cloth);
}
export function belt(fit) {
  const { p, kit, weights, put, piece } = fit,
    { belt: dye = 0x5e3f2e, things = [], apron } = kit.garb;
  p.pin(weights.trunk);
  const { band, tail, metal: buckle } = girdle(fit, { lift: apron ? 0.058 : 0.036, wide: 0.034 });
  put(band, dye, cloth);
  put(tail, dye, cloth);
  for (const part of buckle) put(part, stuff.gold, paint('armour', 'brass'));
  for (const name of things) {
    const [pin, list] = goods[name],
      key = 'goods' + [name, kit.garb.skirt, !!apron];
    p.pin(pin === 'hips' ? [bones.hips, 1] : weights[pin]);
    for (const [g, color, tile, accent] of piece(key, () => list(fit))) {
      p.accent(accent ?? 0);
      put(g, color, tile);
    }
  }
}

// ——— What they carry ———
// A solid block with bevelled faces before and behind.
const block = (w, h, d, region) => {
  const outline = [[-w, h], [w, h], [w, -h], [-w, -h]];
  const front = plaque(outline, d, { bevel: 0.16, region });
  return [front, plaque(outline, d, { bevel: 0.16, region }).rotateY(PI)];
};
const rod = (from, to, r, region = 'strap', sides = 6) =>
  cord([from, mix(from, to, 0.5), to], r, { sides, region: cell(region) });
const wound = (at, r, thick, turns, region) =>
  Array.from({ length: turns }, (_, i) => {
    const path = around(12).slice(0, -1).map((u) => {
      const t = u * 2 * PI;
      return [
        r[0] * cos(t) * (1 + 0.05 * sin(i * 5)), r[1] * sin(t) - 0.012 * i,
        thick * (i - turns / 2) * 1.5 + 0.01 * sin(t + i),
      ];
    });
    return cord(
      path.map((q) => add(q, at)),
      thick,
      { sides: 5, closed: true, region: cell(region), up: [0, 0, 1] },
    );
  });
const brass = [stuff.gold, paint('armour', 'brass')],
  black = [0x6a6468, metal];
const goods = {
  pouches: ['hips', (fit) =>
    [[0.95, 0.052, 0.054], [-1.0, 0.044, 0.05]].flatMap(([turn, w, h]) => [
      ...bag(w, h, 0.05).map((g) => [onHip(fit, g, turn, 0.8, 0.02), 0x7a5236, cloth]),
      [onHip(fit, stud(0.012).translate(0, -0.006, 0.076), turn, 0.8, 0.02), ...brass],
    ])],
  // A broad bag at the left hip, on a strap across the chest.
  satchel: ['trunk', (fit) => {
    const { trunkAt } = fit;
    const strap = track(
      trunkAt,
      [
        [0.0, 0.32], [0.09, 0.37], [0.18, 0.43], [0.28, 0.5], [0.4, 0.57], [0.52, 0.63], [0.64, 0.7],
        [0.7, 0.78], [0.6, 0.88], [0.44, 0.97], [0.28, 1.06], [0.12, 1.15], [0.01, 1.26], [0, 1.32],
      ],
      0.044,
      0.05,
      0.012,
      { closed: true, region: cell('strap'), whole: 0.62 },
    );
    return [
      [strap, 0x5e3f2e, cloth],
      ...bag(0.115, 0.1, 0.075).map((g) => [onHip(fit, g, 1.45, 0.92, 0.035), 0x86583a, cloth]),
      [onHip(fit, stud(0.016).translate(0, -0.014, 0.112), 1.45, 0.92, 0.035), ...brass],
    ];
  }],
  hammer: ['hips', (fit) => [
    [onHip(fit, rod([0, 0.1, 0.03], [0, -0.26, 0.03], 0.014), -1.25, 0.86, 0.045), 0x8a5e3a, cloth],
    ...block(0.075, 0.036, 0.036, cell('scrap')).map((g) => [
      onHip(fit, g.translate(0, 0.12, 0.03), -1.25, 0.86, 0.045),
      ...black,
    ]),
  ]],
  tongs: ['hips', (fit) =>
    [-1, 1].map((s) => [
      onHip(
        fit,
        cord(
          curve(
            [
              [0.03 * s, 0.13, 0.02], [0.014 * s, 0.05, 0.022], [-0.008 * s, 0, 0.026],
              [-0.02 * s, -0.1, 0.02], [-0.034 * s, -0.25, 0.02],
            ],
            2,
          ),
          (t) => 0.011 * (1 - 0.3 * t),
          { sides: 5, region: cell('edging') },
        ),
        1.3,
        0.86,
        0.045,
      ),
      0x6a6468,
      paint('forge'),
    ])],
  keys: ['hips', (fit) => [
    [
      onHip(
        fit,
        cord(
          around(10).slice(0, -1).map(
            (u) => [0.034 * sin(u * 2 * PI), 0.034 * cos(u * 2 * PI) - 0.02, 0.012],
          ),
          0.006,
          { sides: 4, closed: true, region: cell('edging') },
        ),
        0.72,
        0.8,
        0.03,
      ),
      ...brass,
    ],
    ...[-0.35, 0, 0.35].flatMap((lean, i) => {
      const down = (d) => [sin(lean) * d, -0.05 - cos(lean) * d, 0.014 + 0.006 * i];
      return [
        rod(down(0), down(0.1), 0.006, 'edging', 4),
        ...block(0.018, 0.012, 0.004, cell('edging')).map(
          (g) => g.translate(...add(down(0.09), [0.014, 0, 0])),
        ),
      ].map((g) => [onHip(fit, g, 0.72, 0.8, 0.03), ...(i === 1 ? brass : black)]);
    }),
  ]],
  rope: [
    'hips',
    (fit) => wound([0, -0.09, 0.05], [0.085, 0.12], 0.014, 4, 'straw').map(
      (g) => [onHip(fit, g, 1.35, 0.8, 0.03), 0xb8935a, cloth],
    ),
  ],
  // A bound book, its pages showing past the cover, and a quill pen.
  ledger: ['hips', (fit) => [
    ...block(0.07, 0.09, 0.024, cell('tanned')).map(
      (g) => [onHip(fit, g.translate(0, 0, 0.035), -1.2, 0.95, 0.06), 0x5c2f38, cloth],
    ),
    ...block(0.077, 0.082, 0.014, cell('homespun')).map(
      (g) => [onHip(fit, g.translate(0.004, -0.002, 0.035), -1.2, 0.95, 0.06), 0xd8c8a0, cloth],
    ),
    [onHip(fit, rod([0, 0.13, 0.03], [0, -0.07, 0.068], 0.007), -1.2, 0.95, 0.06), 0x5e3f2e, cloth],
  ]],
  // Bundles of what grew in the wood this morning.
  herbs: ['hips', (fit) =>
    [[0.62, 1], [-0.72, 0.86]].flatMap(([turn, k]) => [
      ...Array.from({ length: 9 }, (_, i) => {
        const lean = (i - 4) * 0.16,
          long = (0.15 + 0.03 * sin(i * 5)) * k;
        return [
          onHip(
            fit,
            quill(
              [0, 0.02, 0.03],
              [sin(lean) * long, -cos(lean) * long, 0.045 + 0.02 * (i % 2)],
              0.02 * k,
              [0, 0.2, 1],
              cell('leaf'),
            ),
            turn,
            0.78,
            0.05,
          ),
          [0x5f8a3a, 0x86a24a, 0x4a6e3a][i % 3],
          paint('cloth'),
        ];
      }),
      ...[-1, 0, 1].map((s) => [
        onHip(fit, stud(0.017 * k).translate(0.045 * s, -0.12 * k + 0.03 * abs(s), 0.07), turn, 0.78, 0.05),
        s ? 0xc8a2dc : 0xe6c860,
        cloth,
      ]),
      [
        onHip(
          fit,
          cord(
            [[0, 0.04, 0.03], [0, 0.01, 0.034], [0, -0.02, 0.036]],
            0.018 * k,
            { sides: 6, region: cell('strap') },
          ),
          turn,
          0.78,
          0.05,
        ),
        0x9a7a52, cloth,
      ],
    ])],
  // Two fish on a line.
  fish: ['hips', (fit) =>
    [[-1.1, 0], [-1.36, 0.05]].flatMap(([turn, drop]) => [
      [
        onHip(
          fit,
          cord(
            curve([[0, 0.02, 0.03], [0.006, -0.05, 0.036], [0, -0.13, 0.036], [-0.004, -0.2, 0.034]], 2),
            (t) => [0.012 + 0.036 * sin(PI * min(1, t * 1.12)) ** 0.8, 0.01 + 0.014 * sin(PI * t)],
            { sides: 7, up: [0, 0, 1], region: cell('ringmail') },
          ),
          turn,
          0.86 + drop,
          0.05,
        ),
        0x7aa0b4, metal,
      ],
      ...[-1, 1].map((s) => [
        onHip(
          fit,
          quill([0, -0.19, 0.034], [0.034 * s, -0.27, 0.036], 0.018, [0, 0, 1], cell('leaf'), 0.7),
          turn,
          0.86 + drop,
          0.05,
        ),
        0x5e8296,
        paint('cloth'),
      ]),
    ])],
  // A rod and line, slung across the back.
  tackle: ['trunk', (fit) => {
    const { trunkAt } = fit,
      [x, y, z] = trunkAt(0.36, 1, 0.07);
    const pole = curve(
      [
        [x + 0.3, y - 0.62, z + 0.02], [x + 0.06, y - 0.1, z - 0.01], [x - 0.22, y + 0.5, z],
        [x - 0.42, y + 0.98, z + 0.06],
      ],
      3,
    );
    return [
      [cord(pole, (t) => 0.018 * (1 - 0.7 * t), { sides: 6, region: cell('strap') }), 0xa8763e, cloth],
      ...wound([0, 0, 0], [0.034, 0.034], 0.009, 4, 'straw').map(
        (g) => [g.rotateY(PI / 2).translate(...add(pole[2], [0, 0, -0.02])), 0xd8c08a, cloth],
      ),
      ...[1, 5].map(
        (i) => [
          cord(
            [pole[i], add(pole[i], add(pole[i + 1], pole[i], -1), 0.16)],
            0.024,
            { sides: 7, region: cell('edging') },
          ),
          ...brass,
        ],
      ),
    ];
  }],
  // Rolled maps in a case across the back, and a blanket above it.
  maps: ['trunk', (fit) => {
    const { kit, bull, trunkAt } = fit,
      [x, y, z] = trunkAt(0.4, 1, (kit.garb.cape ? 0.15 : 0.09) + (bull ? 0.07 : 0)),
      at = (t, k = 0) => [x + 0.27 * t, y + 0.17 * t + k, z - 0.012 + 0.03 * t * t];
    const tube = (from, to, r, region, k = 0) => cord(
      [at(from, k), at((from + to) / 2, k), at(to, k)],
      r,
      { sides: 9, region: cell(region) },
    );
    return [
      [tube(-0.95, 0.95, 0.052, 'tanned'), 0x7a5236, cloth],
      ...[-0.9, -0.3, 0.3, 0.9].map((t) => [tube(t - 0.07, t + 0.07, 0.058, 'edging'), ...brass]),
      [tube(-0.86, 0.86, 0.07, 'homespun', 0.125), 0x8c4a34, cloth],
      ...[-0.5, 0.5].map((t) => [tube(t - 0.06, t + 0.06, 0.076, 'strap', 0.125), 0x5e3f2e, cloth]),
    ];
  }],
  // A cloth over the shoulder, for tables and mugs.
  towel: ['trunk', (fit) => {
    const { bull, trunkAt } = fit;
    const path = [
      [0.32, 0.61], [0.2, 0.615], [0.1, 0.63], [0.02, 0.66], [-0.03, 0.74], [0.02, 0.83], [0.12, 0.88],
      [0.26, 0.9], [0.4, 0.905],
    ];
    return [[
      panel(8, 5, cell('homespun'), (u, v, r, c) => {
        const [w, turn] = path[r],
          at = trunkAt(w, turn + u * 0.055, (bull ? 0.06 : 0.04) + 0.006 * (c % 2));
        return [...at, 0.96 + 0.1 * (c % 2)];
      }),
      0xe6dcc6,
      cloth,
    ]];
  }],
};

// ——— Above the collar ———
export function cloak(fit) {
  const { p, kit, a, j, weights, piece, put } = fit,
    { cape, hem } = kit.garb;
  // A short cape that ends at the thigh.
  const sheet = piece('short cape', () => {
    const [, nape] = j.cape,
      wide = j.arm[0] * 1.02,
      low = j.hips[1] - 0.24,
      back = (y) => -a.torso.leave([0, y, j.chest[2]], [0, 0, -1], 0.05) + j.chest[2],
      fall = [];
    return panel(8, 16, cell('petticoat'), (u, v, r) => {
      const [half] = look([[0, 0.52], [0.12, 0.82], [0.4, 0.98], [1, 1.22]], v);
      const fold = 1 - 2 * abs(sin(u * PI * 1.82 + 0.35)) ** 0.75,
        deep = 0.012 + 0.05 * ease(0.08, 0.9, v),
        y = lerp(nape + 0.02 - 0.05 * u * u, low + 0.03 * u * u, v ** 0.92);
      fall[r] = min(fall[r - 1] ?? 1, back(max(y, j.hips[1])));
      return [
        -u * half * wide - 0.35 * deep * cos(u * PI * 3.64 + 0.7),
        y,
        fall[r] - 0.02 - 0.08 * v * v + 0.1 * u * u * (1 - 0.6 * v) - deep * (0.5 + 0.5 * fold),
        0.8 + 0.3 * fold * ease(0, 0.35, v),
      ];
    });
  });
  p.pin(weights.cape);
  p.accent(hem);
  put(sheet, cape, cloth);
}
export const head = (fit) => hats(fit, fit.kit.garb);
export function shoulderguards(fit) {
  const { p, kit, race, bull, weights, piece, put, trunkAt } = fit,
    { ruff } = kit.garb;
  if (!ruff) return;
  // A collar of fur, turned up around the neck, one row of tufts over the next.
  const fur = piece('ruff' + bull, () => {
    const size = race >= 2 ? 1.2 : 1,
      at = (v, u, lift) => trunkAt(v, 0.56 + 0.88 * u, lift * size),
      rows = [[-0.06, 0.03], [-0.05, 0.07], [0.04, 0.08], [0.12, 0.05], [0.14, 0.02]];
    const roll = loft(
      rows.map(([v, lift]) => around(18).map((u) => at(v, u, lift))),
      {
        closed: false,
        sharp: () => false,
        t: (r, c) => within(cell('shag'), 1 - abs(1 - ((c / 6) % 2)), r / 4),
        s: (r) => [0.5, 0.95, 1, 0.8, 0.7][r],
      },
    );
    const locks = shag(
      (v, u) => at(v, u, look([[-0.08, 0.052], [0.04, 0.074], [0.12, 0.056]], v)[0]),
      [
        [0.105, 18, 1.1], [0.07, 17], [0.035, 16], [0.005, 14, 0.75, [0.04, 0.96]],
        // Against a slender neck the last row would stand up beside the face.
        ...(bull ? [[-0.03, 13, 0.8, [0.04, 0.96]]] : []),
      ],
      {
        region: cell('fell'),
        long: 0.1 * size,
        rise: 0.3,
        sway: 0.3,
        step: 0.03,
        tone: (v) => 1.2 - 1.6 * v,
      },
    );
    return [roll, locks];
  });
  p.pin(weights.trunk);
  put(fur[0], ruff, cloth);
  put(fur[1], ruff, cloth);
}
