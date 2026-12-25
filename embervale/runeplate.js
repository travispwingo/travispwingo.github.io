import * as T from './lib/three.module.min.js';
import * as outfit from './outfit.js';
import { arsenal, board, disc, reflect } from './armoury.js';
import { bind, bones } from './attire.js';
import { flapPins, pattern, skirtPins } from './drapery.js';
import { stuff } from './forge.js';
import { mount } from './ornaments.js';
import { cast, facets, loft, normalOf } from './plating.js';
import { Flesh } from './builds.js';
import { both, seat } from './portraits.js';
import { ball } from './sculpt.js';
import {
  add, bodice, cord, cross, curve, ease, gown, hand, handFrame, legging, look, mix, plaque,
} from './tailor.js';
import { panel, sleeve, unit, weave, within } from './tailor.js';
import { cell, paint } from './wardrobe.js';
import { lerp, around, wave, inlaid, chestDeep } from './runemail.js';
import { boot, crescent } from './runedress.js';

const { sin, cos, asin, PI, abs, hypot, max, min, sign } = Math;
// Paint for settled cells, and for gold that stays gold.
const gilt = paint('dress', 'gold');

// ——— Shapes ——— Where fur is painted. Its picture lies `n` times side by side, each a reflection of the one
// before, so a hide needs a column wherever two of them meet.
const furred = (n, [from, to] = [0, 1]) => {
  const r = cell('rune-fur');
  return (v, u) => within(r, 1 - abs(1 - ((abs(u) * n) % 2)), lerp(from, to, v));
};
// Shaggy fur. Every lock lies on the hide with the paint of the hide itself, dark at its root and bright at
// both of its points, so that one row shades the next. `at(v, u)` places the hide, v running the way the hair
// lies and u from its left to its right as seen from outside. `rows` lists [where they grow, how many, how
// long, [from, to] across]. `hue` is where the hide is painted and `reach` how far down it a lock is as long
// as `long`.
function shag(at, rows, { long, hue, reach = 0.3, rise = 0.12, sway = 0.4, hang = () => 0, tone = () => 1 }) {
  const list = [],
    inside = (u) => min(1, max(0, u)),
    step = 0.05;
  rows.forEach(([v0, n, size = 1, [from, to] = [0, 1]], j) => {
    for (let i = 0; i < n; i++) {
      const [w, x, y, z] = [3, 7, 5, 11].map((k) => wave(i * k + j * 17 + k)),
        gap = (to - from) / n,
        u = from + (i + 0.5 + 0.3 * x) * gap,
        half = gap * (0.82 + 0.24 * w),
        v = v0 + 0.05 * z;
      const [root, left, right] = [at(v, u), at(v, inside(u - half)), at(v, inside(u + half))],
        down = unit(add(root, at(v - step, u), -1)),
        across = unit(add(right, left, -1)),
        out = unit(cross(down, across)),
        broad = hypot(...add(right, left, -1)) / 2,
        grown = size * (0.9 + 0.35 * y),
        way = unit(add(add(add(down, across, sway * w), out, rise), [0, -1, 0], hang(v)));
      // Down the lock, to its right and off the hide, in shares of its length and of half its breadth.
      const side = z < 0 ? -1 : 1,
        light = tone(v);
      const knot = (d, r, o, s, tilt = 0) => [
        add(add(add(root, way, long * grown * d), across, broad * r * side), out, long * grown * o),
        hue(min(1, v + reach * grown * d), u + half * r * side),
        unit(add(add(out, across, 0.3 * r * side), way, tilt)),
        s * light,
      ];
      const knots = {
        a: knot(0, -0.9, 0, 0.5),
        b: knot(0, 0.9, 0, 0.5),
        l: knot(0.42, -1, 0.02, 0.74),
        r: knot(0.36, 1, 0.02, 0.72),
        m: knot(0.55, 0.12, 0.1, 0.94),
        tip: knot(1, -0.25 + 0.35 * w, 0.02, 1.08, 0.3),
        end: knot(0.84, 0.78, 0.02, 1.04, 0.3),
      };
      for (const names of ['a l m', 'a m b', 'b m r', 'l tip m', 'm end r']) {
        const corners = names.split(' ').map((name) => knots[name]);
        if (side < 0) corners.reverse();
        const [p, t, normal, light] = [0, 1, 2, 3].map((k) => corners.map((corner) => corner[k]));
        list.push({ p, t, n: normal, s: light });
      }
    }
  });
  return facets(list);
}
// Something long and round whose paint is seen from the front: hair, plaits and the rings around them. `path`
// runs down it and `size(t)` is [half width, half depth].
function strand(path, size, region, { sides = 8, up = [0, 0, 1], tone = () => 1, sharp = false } = {}) {
  const n = path.length - 1;
  return weave(n, sides, (t, u, r) => {
    const along = unit(add(path[min(n, r + 1)], path[max(0, r - 1)], -1)),
      side = unit(cross(along, up)).map((k) => -k),
      face = cross(along, side),
      turn = (u - 0.5) * 2 * PI,
      [w, d] = size(t);
    return {
      p: add(add(path[r], side, w * sin(turn)), face, d * cos(turn)),
      t: within(region, 0.5 + 0.5 * sin(turn), t),
      s: tone(t) * (0.78 + 0.24 * cos(turn)),
    };
  }, { hard: sharp });
}
// A lozenge with stepped edges. `steps` lists [share of its size, height, share of its paint] from the middle
// outward. The paint keeps to the size if it is left out.
const facet = (w, h, steps, region) => {
  const ring = [[0, 1], [-1, 0], [0, -1], [1, 0], [0, 1]];
  return weave(steps.length - 1, 4, (_, u, r, c) => {
    const [x, y] = ring[c],
      [k, z, t = k] = steps[r];
    return {
      p: [x * w * k, y * h * k, z],
      t: within(region, 0.5 + 0.5 * x * t, 0.5 - 0.5 * y * t),
      s: k > 1 ? 0.62 : 1,
    };
  }, { hard: true });
};
// The setting of the great buckle, and of the small ones made after it.
const grand = [
    [0, 0.02],
    [0.4, 0.05],
    [0.47, 0.044],
    [0.52, 0.018],
    [0.69, 0.02],
    [0.73, 0.052],
    [0.86, 0.064],
    [1, 0.03],
    // Its sides wear the rim once more, down to the dark line within.
    [1.03, -0.03, 0.72],
  ],
  small = [[0.4, 0.034], [0.62, 0.02], [0.86, 0.044], [1, 0.016], [1.02, -0.024, 0.74]];
const crest = (w, h, steps = grand) =>
  facet(w, h, steps.map(([k, z, t]) => [k, (z * w) / 0.134, t]), cell('rune-buckle'));
const amber = (w, h, deep) => facet(w, h, [[0, deep], [0.42, deep * 0.94], [1, 0]], cell('rune-gem'));

// ——— Shoulders ———
const half = (u) => 1 - abs(2 * u - 1);
const bowed = (n, power) => sign(n) * abs(n) ** power;
// How broad a pair of shoulders is. `k` is the size of whatever lies on them and `w` half their width.
function breadth(a, rank = 0) {
  const k = (a.woman ? 0.712 : 1) * (1 + 0.03 * rank),
    [x, y] = a.joints.arm;
  return { k, x, y, w: x + 0.47 * k };
}
// The menu's mantle: one great hide that lies around the neck, over both shoulders and down the back, open
// before the beard. Each table runs from the neck down: [how far, reach, height above the shoulder]. The
// reach to the side is a share of its width.
const hides = {
  // Low beside the neck, for the beard lies there when somebody looks along a raised arm.
  side: [
    [0, 0.13, 0.15], [0.2, 0.41, 0.155], [0.4, 0.65, 0.168],
    [0.6, 0.84, 0.14], [0.8, 0.95, 0.08], [1, 0.99, 0.02],
  ],
  front: [
    [0, 0.09, 0.03], [0.2, 0.17, 0.045], [0.4, 0.235, 0.035],
    [0.6, 0.275, 0.01], [0.8, 0.295, -0.04], [1, 0.3, -0.08],
  ],
  back: [
    [0, 0.09, 0.15], [0.2, 0.19, 0.17], [0.4, 0.25, 0.13],
    [0.6, 0.31, 0.04], [0.8, 0.36, -0.08], [1, 0.38, -0.22],
  ],
  // How far it stands out before and behind the arm.
  arm: [[0, 0.09], [0.2, 0.22], [0.4, 0.32], [0.6, 0.37], [0.8, 0.39], [1, 0.4]],
};
function draped(a, { w, k, y: high }, reach = 1) {
  const [side, front, back, arm] = Object.values(hides).map((rows) => curve(rows, 4));
  const spot = (v, turn) => {
    const [s, c] = [sin(turn), cos(turn)],
      far = v * reach,
      [[x, ySide], [z, y], [deep]] = [side, c > 0 ? front : back, arm].map((rows) => look(rows, far)),
      over = ease(0.1, 0.75, abs(s)),
      behind = max(0, -c) * abs(s);
    const p = [
      w * x * bowed(s, lerp(1, 0.68, min(1, 1.6 * far))),
      high + k * (lerp(y, ySide, over) - 0.13 * far * far * behind),
      0.01 + k * lerp(z, deep, ease(0.15, 0.6, abs(s))) * bowed(c, lerp(1, 0.42, min(1, 1.6 * far))),
    ];
    // It lies on the body and never sinks into it.
    for (let i = 0; i < 3; i++) {
      const air = 0.035 * k + 0.01 - min(a.torso.depth(...p), a.arm.depth(...p));
      if (air > 0 && far > 0.15) [p[0], p[2]] = [p[0] * (1 + air), p[2] + air * sign(c)];
    }
    return p;
  };
  // The gap before the beard, as an angle.
  const open = (v) => {
    const far = v * reach,
      [x] = look(side, far);
    return asin(min(0.9, ((k * lerp(0.13, 0.28, far)) / (w * x)) ** (1 / lerp(1, 0.68, min(1, 1.6 * far)))));
  };
  const ring = paced((_, u) => spot(0.7, lerp(open(0.7), 2 * PI - open(0.7), u)), 0, 72);
  return (v, u) => {
    const q = min(1, max(0, v)),
      gap = open(q),
      p = spot(q, lerp(gap, 2 * PI - gap, ring(u)));
    // Beyond its edge a hide just hangs.
    return v > q ? add(p, [0, -0.6 * (v - q), 0]) : p;
  };
}
// The share of the way at which `at(v, u)` has covered the share u of its length, so that paint keeps its
// proportions around a corner.
function paced(at, v, n = 40) {
  const spots = around(n).map((u) => at(v, u)),
    run = [0];
  for (let i = 1; i <= n; i++) run.push(run[i - 1] + hypot(...add(spots[i], spots[i - 1], -1)));
  return (u) => {
    const to = u * run[n];
    let i = 0;
    while (i < n - 1 && run[i + 1] < to) i++;
    return (i + (to - run[i]) / (run[i + 1] - run[i])) / n;
  };
}
// A surface as those who mount things on it expect: with a lift off it.
const tubeward = (at) => (v, u, lift = 0) => {
  const n = normalOf([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => at(v + 0.02 * s, u + 0.02 * t)));
  return add(at(v, u), n, lift);
};
const furry = (v) => 0.8 + 0.2 * ease(0, 0.4, v);
// `rows` as for shag.
function mantle(at, size, far, rows) {
  const hue = furred(8, [0, 1]),
    long = 0.15 * size.k,
    grown = { long, hue, reach: 0.3 / far, tone: furry, hang: (v) => 0.5 * v };
  return [
    weave(6, 24, (v, u) => ({ p: at(v, u), t: hue(v, u), s: 0.6 * furry(v) })),
    shag(at, rows, grown),
    // Both edges beside the beard.
    ...[0, 1].map((k) =>
      shag(
        (v, u) => (k ? at(1 - u, 0.95 + 0.05 * v) : at(u, 0.05 - 0.05 * v)),
        [[0.3, 6, 0.6, [0.2, 1]], [0.9, 8, 0.6, [0.12, 1]]],
        { ...grown, hue: furred(1, [0.2, 0.7]), hang: () => 0.9 },
      ),
    ),
  ];
}
// Beneath the beard both halves of the mantle meet on the chest.
function bibbed({ trunkAt, woman }, k) {
  const at = (v, u) => {
      const low = (woman ? 0.2 : 0.3) - 0.06 * abs(2 * u - 1),
        lift = 0.03 + 0.03 * k * sin(PI * min(1, v));
      return trunkAt(lerp(0.04, low, v), 0.5 + 0.15 * (1 - 2 * u), lift);
    },
    hue = furred(1, [0.12, 0.72]);
  return [
    weave(3, 8, (v, u) => ({ p: at(v, u), t: hue(v, u), s: 0.62 })),
    shag(at, [[0.2, 8], [0.55, 10], [0.95, 12, 1.1]], {
      long: (woman ? 0.08 : 0.11) * k, hue, reach: 0.5, hang: () => 0.5, tone: () => 1.12,
    }),
  ];
}
// A plate with a wall all around it and a lining, so that it looks finished from below. `core` lists the
// options of a cast plate.
function shod(at, { thick = 0.03, lining = 'rune-lining', ...core }) {
  const { band = [0, 0, 0, 0], lip = 0, region, fold = (u) => u, turned } = core,
    across = (u) => (turned ? 1 - fold(u) : fold(u)),
    face = cast(at, { ...core, thick: 0 }),
    step = 0.01;
  const inner = (s, u, deep) => {
    const [s0, s1, u0, u1] = [max(0, s - step), min(1, s + step), max(0, u - step), min(1, u + step)],
      n = normalOf([at(s0, u0), at(s1, u0), at(s1, u1), at(s0, u1)]);
    return add(at(s, u), n, deep);
  };
  // Up the front edge, along the rim and up the back.
  const ring = [
    ...[0, 0.35, 0.7].map((s) => [s, 0]),
    ...around(12).map((u) => [1, u]),
    ...[0.7, 0.35, 0].map((s) => [s, 1]),
  ];
  const wall = weave(1, ring.length - 1, (v, _, r, c) => {
    const [s, u] = ring[c],
      beside = s < 1 ? (u ? 1 - band[1] * 0.4 : band[3] * 0.4) : u;
    return {
      p: inner(s, u, v ? -thick : lip),
      t: within(region, across(beside), min(s, 1 - band[2] * 0.45)),
      s: v ? 0.55 : 0.78,
    };
  }, { hard: false });
  const under = weave(2, 8, (v, u) => ({
    p: inner(v, 1 - u, -thick),
    t: within(cell(lining), u, v),
    s: 0.5 + 0.4 * v,
  }));
  return { face: [face, wall], under };
}
// The inside of a tube seen at one of its ends: its thickness and then its lining. `at(s, u)` places the
// tube, and `end` is 0 or 1.
function mouth(at, end, { thick = 0.03, deep = 0.3, cols = 12, region = cell('rune-lining') }) {
  const step = 0.01;
  const inner = (s, u, by) => {
    const near = ([v, h]) => at(abs(end - step * (end ? 1 - v : v)), u + step * h);
    return add(at(s, u), normalOf([[0, -1], [1, -1], [1, 1], [0, 1]].map(near)), by);
  };
  const rows = [[0, 0, 0.95], [0, -thick, 0.7], [deep, -thick, 0.42]];
  return weave(2, cols, (_, u, r) => {
    const [far, by, light] = rows[end ? r : 2 - r];
    return { p: inner(abs(end - far), u, by), t: within(region, u, far * 0.6), s: light };
  });
}
// A plate around the upper arm. Rows run down it: [how far, height, reach outward, reach forward], and `span`
// is half the way around. The rim rises over the arm, and both of its corners are cut. The one behind stays
// under the fur.
function armlet({ x, y, k }, rows, span, rise = 0.03) {
  const at = (s, u) => {
    const turn = span * (2 * u - 1) * (u > 0.5 ? 0.82 : 1),
      [h, out, front] = look(rows, s),
      from = abs(2 * u - 1),
      ahead = front - (u > 0.5 ? 0.05 * ease(0.2, 0.8, from) : 0);
    return [
      x + k * (0.095 + out * bowed(cos(turn), 0.8)),
      y + k * (h + s * s * (rise * (1 - ease(0, 0.7, from)) + 1.6 * rise * ease(0.84, 1, from))),
      -k * ahead * bowed(sin(turn), 0.8),
    ];
  };
  const pace = paced(at, 1);
  return (s, u) => at(s, pace(u));
}
const plates = {
  tier: [[0, 0.1, 0.28, 0.26], [0.45, -0.02, 0.375, 0.325], [1, -0.185, 0.405, 0.345]],
  tall: [[0, 0.12, 0.2, 0.18], [0.4, 0.05, 0.35, 0.31], [0.75, -0.07, 0.4, 0.34], [1, -0.185, 0.415, 0.35]],
  lame: [[0, -0.1, 0.33, 0.285], [1, -0.27, 0.355, 0.3]],
};
const guarded = {
  cols: [0, 0.12, 0.26, 0.39, 0.5, 0.61, 0.74, 0.88, 1],
  fold: half,
  shut: ['top'],
};
// Rows of locks, for a mantle that covers the plates and for one that shows an emblem on them.
const layers = {
  long: [[0.08, 22, 0.75], [0.22, 30, 0.85], [0.37, 38, 0.95], [0.53, 44], [0.7, 50], [0.93, 58, 1.05]],
  short: [[0.1, 24, 0.75], [0.3, 34, 0.9], [0.5, 42], [0.72, 48], [0.95, 52, 1.1]],
};
// What each calling wears: [cells of the upper and the lower plate, its shape, how far down the fur reaches,
// its locks].
const shoulders = [
  ['rune-pauldron', 'rune-lame', 'tier', 0.84, layers.long],
  ['rune-flap', 'rune-lame', 'tier', 0.92, layers.long],
  ['rune-guard-star', 'rune-lame', 'tall', 0.66, layers.short],
  ['rune-guard-sun', 'rune-lame', 'tall', 0.66, layers.short],
];
// Finer guards bear a stone on the outside, and later a row of peaks that stand out of the fur, taller with
// every grade.
function regalia(plate, hide, k, rank, job) {
  const height = job > 1 ? 0.46 : 0.8,
    [setting, stone] = rank
      ? treasure((0.05 + 0.007 * rank) * k).map((g) => mount(g, tubeward(plate), height, 0.5, 0.012 * k))
      : [];
  // Where the hide reaches furthest to the side.
  const mid = around(60).reduce((best, u) => (hide(1, u / 2)[0] > hide(1, best)[0] ? u / 2 : best), 0),
    count = rank < 2 ? 0 : rank + 1;
  const horns = Array.from({ length: count }, (_, i) => {
    const aside = (i + 0.5) / count - 0.5,
      root = hide(job > 1 ? 0.72 : 0.5, mid - 0.17 * aside),
      tall = (0.1 + 0.03 * rank) * k * (1 - 0.7 * abs(aside)),
      up = unit([0.5, 1, 0.9 * aside]);
    // Square peaks, cut like the mountains they come from.
    const wide = (t) => look([[0, 0.04, 0.026], [0.62, 0.032, 0.02], [1, 0.002, 0.001]], t).map((r) => r * k);
    return cord(
      [-0.03 * k, tall * 0.62, tall].map((rise) => add(root, up, rise)),
      wide,
      { sides: 4, region: cell('rune-ring') },
    );
  });
  return { setting, stone, horns };
}
function shoulderguards(fit) {
  const { p, kit, a, job, weights, grade, piece, put, pair, rich } = fit;
  if (!kit.hero) return outfit.shoulderguards(fit);
  const rank = min(4, grade[5] ?? 0),
    size = breadth(a, rank),
    [upper, lower, shape, reach, locks] = shoulders[job];
  const { tier, lame, fur, bib, finery } = piece(['rune-shoulders', job, rank].join(), () => {
    const over = armlet(size, plates[shape], 1.92),
      hide = draped(a, size, reach);
    return {
      finery: regalia(over, hide, size.k, rank, job),
      tier: shod(over, {
        ...guarded,
        rows: [0, 0.4, 0.7, 1],
        lip: 0.014 * size.k,
        thick: 0.035 * size.k,
        band: [0, 0.055, 0.2, 0.055],
        region: cell(upper),
      }),
      lame: shod(armlet(size, plates.lame, 1.5, 0.02), {
        ...guarded,
        rows: [0, 1],
        lip: 0.01 * size.k,
        thick: 0.03 * size.k,
        band: [0, 0.08, 0.36, 0.08],
        region: cell(lower),
      }),
      fur: mantle(hide, size, reach, locks),
      bib: bibbed(fit, size.k),
    };
  });
  // More than a third of the arm's own turn would lift them before the face.
  const [shrug, swing, still] = [0.68, 0.26, 0.06],
    borne = [0, 1].map((k) => [bones.clavicle[k], shrug, bones.arm[k], swing, bones.chest, still]);
  p.accent(inlaid(rich(5)));
  const cloth = job === 2 ? kit.cloth : stuff.gold;
  pair([...lame.face, ...tier.face], cloth, gilt, borne);
  pair([lame.under, tier.under], stuff.gold, gilt, borne);
  if (rank) {
    pair(finery.setting, stuff.gold, gilt, borne);
    pair(finery.stone, kit.stone, paint('gem'), borne);
    if (finery.horns.length) pair(finery.horns, stuff.gold, rich(5), borne);
  }
  // The fur bends with the back and rides on the collarbones. In front it gives way a little further out, or
  // a raised arm would push it over the beard.
  p.pin((x, y, z) => {
    const near = z > 0 ? 0.32 : 0.2,
      share = ease(near * size.w, 0.72 * size.w, abs(x)),
      k = x < 0 ? 0 : 1,
      own = weights.trunk(x, y, z),
      list = Array.from({ length: own.length / 2 }, (_, i) => [own[2 * i], own[2 * i + 1] * (1 - share)]);
    return bind([...list, [bones.clavicle[k], (1 - swing) * share], [bones.arm[k], swing * share]]);
  });
  for (const part of fur) put(part, pelts(job), gilt);
  p.pin(weights.trunk);
  for (const part of bib) put(part, pelts(job), gilt);
  // The arms come next.
  p.accent(inlaid(rich(4)));
}

// ——— Headgear and treasure ———
// A gem in its setting, in the space of whatever it is mounted on: [gold, gem].
const treasure = (w) => [
  crest(w, w * 1.16, small),
  amber(w * 0.42, w * 0.5, w * 0.34).translate(0, 0, w * 0.2),
];
const spire = (points, w, d) =>
  cord(points, (t) => [w * (1 - 0.94 * t), d * (1 - 0.94 * t)], { sides: 4, region: cell('rune-circlet') });
// Pieces of armour from the third grade up carry gems of their own.
function studs({ p, kit, piece, pair, rich }, name, slot, pin, list) {
  if (!(kit.grade[slot] > 1)) return;
  const [settings, gems] = piece('rune-studs' + name, () => {
    const all = list().map(([at, v, u, lift, w]) => treasure(w).map((g) => mount(g, at, v, u, lift)));
    return [0, 1].map((k) => all.map((pieces) => pieces[k]));
  });
  p.accent(inlaid(rich(slot)));
  pair(settings, stuff.gold, gilt, pin);
  pair(gems, kit.stone, paint('gem'), pin);
}
// In the space of the head. `gold` is the same on
// gear of any quality, and `peaks` take its colour.
const hats = {
  // A helm of engraved plates with a comb of gold, and horns of gold on the later ones.
  helm(rank) {
    const dome = (s, u) => {
      const turn = (0.5 - u) * 2 * PI,
        back = 0.5 - 0.5 * cos(turn),
        rise = lerp(PI / 2, -0.06 - 0.42 * back, s);
      return [
        -0.147 * cos(max(rise, 0)) * sin(turn) * (1 - 0.05 * back * s),
        0.088 + (rise > 0 ? 0.138 : 0.2) * sin(rise),
        -0.022 + 0.156 * cos(max(rise, 0)) * cos(turn),
      ];
    };
    const comb = [0.98, 0.8, 0.5, 0.2, 0.02].map((k) => {
      const [, y, z] = dome(k < 0.5 ? 1 - 2 * k : 2 * k - 1, k < 0.5 ? 0 : 0.5);
      return [0, y + 0.012, z * 1.03];
    });
    const brim = (s, u) => {
      const [x, y, z] = dome(1, u);
      return [1.05 * x, y + 0.03 - 0.045 * s, 1.05 * z];
    };
    // Cheek plates frame the beard.
    const cheek = (s, u) => [
      0.132 - 0.012 * s, 0.07 - 0.15 * s - 0.02 * half(u), lerp(0.075 - 0.03 * s, -0.03, u),
    ];
    const horn = [
      [0.12, 0.11, 0],
      [0.18, 0.118, 0.004],
      [0.222, 0.17, 0.02],
      [0.216, 0.2 + 0.035 * rank, 0.045],
    ];
    return {
      cast: [
        cast(dome, {
          rows: [0.03, 0.2, 0.45, 0.72, 1],
          cols: around(12),
          region: cell('rune-bracer'),
          thick: 0.02,
          shut: ['top', 'left', 'right'],
        }),
        ...both(
          cast(cheek, {
            rows: [0, 1],
            cols: [0, 0.5, 1],
            lip: 0.006,
            band: [0, 0.2, 0.16, 0.2],
            thick: 0.012,
            region: cell('rune-strap-0'),
          }),
        ),
      ],
      gold: [
        cast(brim, {
          rows: [0, 1], cols: around(12), thick: 0.014, region: cell('rune-circlet'), shut: ['left', 'right'],
        }),
        cord(curve(comb, 2), [0.02, 0.026], { sides: 5, up: [1, 0, 0], region: cell('rune-ring') }),
      ],
      peaks: rank > 1 ? both(spire(curve(horn, 2), 0.046, 0.04)) : [],
      brow: [0.1, 0.142, rank > 1 ? 0.05 : 0.036],
    };
  },
  // The head of a beast, drawn up over the hunter's own.
  hood(rank, job, woman) {
    const rows = [
      [0.222, 0.01, 0.02],
      [0.206, 0.1, 0.05],
      [0.142, 0.152, 0.22],
      [0.03, 0.162, 0.86],
      [-0.08, 0.158, 0.94],
      [-0.17, 0.174, 0.98],
      [-0.25, 0.21, 0.96],
    ];
    const cowl = (s, u) => {
      const [y, r, open] = look(rows.map((row, i) => [i / (rows.length - 1), ...row]), s),
        turn = lerp(open, 2 * PI - open, u);
      return [r * sin(turn), y, -0.022 + r * cos(turn) * (cos(turn) < 0 ? 1.32 : 1)];
    };
    // Around the face the hair stands out from the opening.
    const [hide, brink] = [cell('rune-hide'), (side) => (v, u) => [
      side ? lerp(0.98, 0.16, u) : lerp(0.16, 0.98, u),
      side ? 0.9 + 0.1 * v : 0.1 - 0.1 * v,
    ]];
    const rim = (side) =>
      shag((v, u) => cowl(...brink(side)(v, u)), [[0.3, 14, 0.8], [0.95, 18]], {
        long: 0.075, rise: 0.4, hue: furred(2, [0.3, 0.9]),
      });
    return {
      cast: band(woman),
      pelt: [
        weave(
          8,
          16,
          (v, u) => ({ p: cowl(v, u), t: within(cell('rune-hide'), u, v), s: 0.95 }),
          { hard: false },
        ),
        ...[0, 1].map(rim),
        // Ears.
        ...both(
          cord(
            [
              [0.078, 0.15, -0.02],
              [0.096, 0.182, -0.02],
              [0.11, 0.214, -0.02],
              [0.116, 0.232, -0.02],
            ],
            (t) => look([[0, 0.036, 0.022], [0.4, 0.043, 0.022], [0.8, 0.032, 0.016], [1, 0.008, 0.006]], t),
            { sides: 6, up: [0.3, 0, 1], region: hide },
          ),
        ),
      ],
      brow: [0.176, 0.122, rank > 1 ? 0.04 : 0.028],
    };
  },
  // Points of gold rise from the circlet.
  crown(rank, job) {
    const count = [3, 3, 5, 5][rank];
    const rays = Array.from({ length: count }, (_, i) => {
      const k = i - (count - 1) / 2,
        turn = k * (job === 3 ? 0.36 : 0.44),
        tall = (0.05 + 0.024 * rank) * (1 - abs(k) * (job === 3 ? 0.08 : 0.16)),
        [x, z] = [0.126 * sin(turn), -0.014 + 0.13 * cos(turn)];
      return spire(
        [[x, 0.095, z], [x * 1.08, 0.1 + tall * 0.5, z * 1.05], [x * 1.12, 0.1 + tall, z * 0.96]],
        0.034,
        0.012,
      );
    });
    return { peaks: rays, brow: [0.112, 0.128, 0.04] };
  },
};
// Beards and plaits are long, so they follow a turning head a little less with every inch, down to the chest.
const hung = (a, weigh) => {
  const [, chin, axis] = a.joints.head,
    // Hers come to rest above the bust.
    rest = chin - (a.woman ? 0.27 : 0.42);
  return (x, y, z) => {
    const loose = ease(0.1, 0.15, hypot(x, z - axis)) * (1 - ease(chin - 0.06, chin, y)),
      own = weigh(x, y, z),
      nod = ease(rest, chin + 0.02, y),
      share = new Map([[bones.head, loose * nod], [bones.chest, loose * (1 - nod)]]);
    for (let i = 0; i < own.length; i += 2)
      share.set(own[i], (share.get(own[i]) ?? 0) + own[i + 1] * (1 - loose));
    return bind([...share]);
  };
};
function head(fit) {
  const { p, kit, a, job, grade, piece, rich } = fit;
  const worn = { ...fit, weights: { ...fit.weights, head: hung(a, fit.weights.head) } };
  if (!kit.hero || !kit.hat) return outfit.head(worn);
  // Whatever hair a helm or a hood would hide is left out, and a crown stands on the circlet.
  const bare = kit.hat === 'crown' ? '' : kit.hat;
  outfit.head({ ...worn, kit: { ...kit, hat: bare, house: { ...kit.house, headgear: { [bare]() {} } } } });
  const rank = min(3, grade[3] ?? 0),
    { at, size } = seat(a);
  const name = ['rune-hat', kit.hat, rank, job].join();
  const { cast = [], gold = [], peaks = [], pelt = [], jewel } = piece(name, () => {
    const { brow, ...parts } = hats[kit.hat](rank, job, a.woman),
      [y, z, w] = brow;
    return { ...parts, jewel: treasure(w).map((g) => g.translate(0, y, z)) };
  });
  const place = (list, dye, paint) => list.forEach((g) => p(g, dye, ...at, ...size, 0, 0, 0, paint));
  p.accent(inlaid(rich(3)));
  place([...cast, ...gold, jewel[0]], stuff.gold, gilt);
  place(peaks, stuff.gold, rich(3));
  place(pelt, pelts(job), gilt);
  place([jewel[1]], kit.stone, paint('gem'));
}
// ——— Hair ———
// In the space of the head: eyes at height 0, the face toward +z. One link after another, each a pair of
// plaits folded over the last, down to a ring and a brush of loose ends.
const braid = (path, [w, d], links, [ringAt, ring], tail, up = [0, 0, 1]) => {
  const line = curve(path, 8),
    n = line.length - 1,
    spot = (t) => {
      const i = min(n - 1, Math.floor(t * n));
      return mix(line[i], line[i + 1], t * n - i);
    };
  const step = ringAt / links,
    swell = [[0, 0.7], [0.28, 1], [0.62, 1.02], [1, 0.66]];
  const knots = Array.from({ length: links }, (_, i) =>
    strand([0, 0.28, 0.62, 1].map((k) => spot(step * (i + k * 1.12))), (t) => {
      const [k] = look(swell, t);
      return [w * k * (1 - 0.12 * (i / links)), d * k];
    }, cell('rune-link'), { sides: 7, up, tone: (t) => 1.08 - 0.3 * t }),
  );
  const [from, to] = [ringAt - ring / 2, ringAt + ring / 2],
    end = spot(to),
    drop = unit(add(end, spot(from), -1));
  const band = strand([from, from + ring * 0.12, to - ring * 0.12, to].map(spot), (t) => {
    const k = t === 0 || t === 1 ? 0.94 : 0.88;
    return [w * k, d * k * 1.06];
  }, cell('rune-ring'), { sides: 8, up });
  const brush = strand(
    [0, 0.3, 0.7, 1].map((k) => add(end, drop, tail * k - 0.01)),
    (t) => [w, d].map((r) => r * look([[0, 0.72], [0.36, 1.02], [0.7, 0.62], [1, 0.04]], t)[0]),
    cell('rune-tassel'),
    { sides: 7, up },
  );
  return [...knots, band, brush];
};
// The great beard: a full bulb below the lip, a second one gathered into a broad ring, and a brush over the
// belt.
function chin() {
  const rows = [
    [-0.062, 0.036, 0.026, 0.088, 0],
    [-0.084, 0.066, 0.046, 0.082, 0.1],
    [-0.122, 0.086, 0.06, 0.09, 0.26],
    [-0.166, 0.08, 0.06, 0.108, 0.42],
    [-0.196, 0.064, 0.05, 0.12, 0.52],
    [-0.216, 0.072, 0.055, 0.128, 0.58],
    [-0.262, 0.079, 0.058, 0.14, 0.74],
    [-0.308, 0.06, 0.05, 0.15, 0.94],
    [-0.322, 0.046, 0.04, 0.152, 1],
  ];
  const bulbs = weave(rows.length - 1, 14, (_, u, r) => {
    const [y, w, d, z, t] = rows[r],
      turn = (u - 0.5) * 2 * PI;
    return {
      p: [w * sin(turn), y + 0.01 * (1 - cos(turn)), z + d * cos(turn)],
      t: within(cell('rune-beard'), 0.5 + 0.5 * sin(turn), t),
      s: 0.72 + 0.3 * cos(turn),
    };
  });
  const place = (list) => list.map(([y, z]) => [0, y, z]);
  const ringed = strand(place([[-0.31, 0.152], [-0.318, 0.153], [-0.362, 0.158], [-0.37, 0.158]]), (t) =>
    (t === 0 || t === 1 ? [0.056, 0.048] : [0.05, 0.044]), cell('rune-ring'), { sides: 10 });
  const brush = strand(
    place([[-0.36, 0.158], [-0.405, 0.162], [-0.445, 0.161], [-0.475, 0.156], [-0.5, 0.148]]),
    (t) => {
      const [r] = look([[0, 0.72], [0.28, 1.06], [0.55, 0.86], [0.8, 0.42], [1, 0.03]], t);
      return [0.06 * r, 0.046 * r];
    },
    cell('rune-tassel'),
    { sides: 9 },
  );
  return [bulbs, ringed, brush];
}
// Hair combed back over the skull to a tie behind the crown: one tress beside the next, each a lit ridge
// between two furrows. `axis` points from the middle of the head to the tie, and `ends(turn)` tells how far
// from it hair reaches, from the brow at 0 to the nape at half a turn.
const mid = [0, 0.045, -0.03];
function swept(volumes, axis, tresses, ends) {
  const hair = new Flesh(volumes),
    region = cell('rune-hair'),
    side = [1, 0, 0],
    over = cross(axis, side),
    rows = [0, 0.1, 0.26, 0.45, 0.64, 0.83, 1];
  return weave(rows.length - 1, tresses * 2, (_, u, r, c) => {
    const turn = 2 * PI * (u - 0.5),
      tilt = rows[r] * ends(abs(turn)),
      ridge = c % 2,
      back = add(axis.map((n) => n * cos(tilt)), over, -sin(tilt) * cos(turn)),
      way = add(back, side, sin(tilt) * sin(turn)),
      lift = (ridge ? 0.006 : -0.004) * min(1, 3 * rows[r]);
    const p = add(mid, way, hair.leave(mid, way, lift));
    return {
      p,
      n: hair.facing(...p, 0.012),
      t: within(region, 1 - abs(1 - ((u * 6) % 2)), 0.05 + 0.9 * rows[r]),
      s: ridge ? 1.06 : 0.62,
    };
  });
}
// Hair that falls to the neck from under the band, from one ear around to the other, in tresses with a furrow
// between each two. `fall` lists [radius, height].
function nape(from, fall, tresses) {
  const region = cell('rune-hair'),
    last = fall.length - 1;
  return weave(last, tresses * 2, (v, u, r, c) => {
    const turn = lerp(from, 2 * PI - from, u),
      ridge = c % 2,
      out = fall[r][0] + (ridge ? 0.007 : -0.007);
    return {
      p: [out * sin(turn), fall[r][1] - (ridge && r === last ? 0.035 : 0), out * cos(turn) - 0.03],
      t: within(region, 1 - abs(1 - ((u * 4) % 2)), lerp(0.12, 1, v)),
      s: (ridge ? 1.04 : 0.58) * lerp(0.8, 1, min(1, 3 * v)),
    };
  });
}
// The circlet of the menu: a broad band over the brow that rises to a lozenge with an amber in it. Behind it
// lies on the hair, a little lower.
const headband = ([rx, rz], rise, volumes) => {
  const hair = new Flesh(volumes);
  const at = (s, u, lift = 0) => {
    const turn = (0.5 - u) * 2 * PI,
      front = max(0, cos(turn)) ** 3,
      back = ease(0.2, 1, -cos(turn)),
      y = rise + 0.03 * front - 0.036 * back - 0.05 * s * (1 + 0.12 * front),
      way = [-sin(turn), 0, cos(turn)],
      brow = 1 / hypot(sin(turn) / rx, cos(turn) / rz);
    return add([0, y, -0.014], way, max(brow + 0.006 * s, hair.leave([0, y, -0.014], way, 0.008)) + lift);
  };
  return [
    cast(at, {
      rows: [0, 1], cols: around(20), thick: 0.016, region: cell('rune-circlet'), shut: ['left', 'right'],
      fold: (u) => (u < 0.25 ? 0.25 + u : u > 0.75 ? u - 0.25 : u),
    }),
    // The setting, and a cut stone that takes its glow from the hair around it.
    ...[
      facet(
        0.041,
        0.054,
        [[0, 0.004], [0.5, 0.006], [0.62, 0.006], [0.84, 0.012], [1, 0.002], [1.01, -0.012, 0.8]],
        cell('rune-crest'),
      ),
      facet(0.022, 0.03, [[0, 0.024], [0.45, 0.02], [1, 0.002]], cell('rune-gem')),
    ].map((g) => g.rotateX(-0.1).translate(0, rise + 0.008, rz - 0.013)),
  ];
};
// Where the hair is tied behind the crown a ring of gold holds it, and a plait hangs from there to the fur.
const tail = (points, [w, d]) => [
  strand(
    [-0.4, -0.3, 0.3, 0.4].map((k) => mix(points[0], points[1], 0.4 + k)),
    (t) => [w, d].map((r) => r * (t === 0 || t === 1 ? 0.86 : 0.98)),
    cell('rune-ring'),
    { sides: 8, up: [0, 0, -1] },
  ),
  ...braid(points, [w, d], 4, [0.88, 0.1], 0.07, [0, 0, -1]),
];
// What the hair of a man and of a woman is wrapped around, and the circlet that lies upon it.
const crowns = [
  [
    ball('', 0, 0.056, -0.046, 0.108, 0.114, 0.122),
    ball('', 0.055, -0.05, -0.066, 0.05, 0.09, 0.07, { k: 0.05 }),
  ],
  [
    ball('', 0, 0.052, -0.027, 0.106, 0.114, 0.121),
    ball('', 0.05, 0.096, 0.022, 0.05, 0.042, 0.062, { k: 0.03 }),
    ball('', 0.066, -0.04, -0.044, 0.046, 0.08, 0.066, { k: 0.05 }),
  ],
];
const band = (woman) =>
  woman ? headband([0.114, 0.118], 0.098, crowns[1]) : headband([0.12, 0.122], 0.1, crowns[0]);
// A loose tress on the side of the head, from its root to its point.
const tress = (points, wide, thick) =>
  strand(
    curve(points, 2),
    (t) => [wide, thick].map((r) => r * look([[0, 0.7], [0.3, 1], [0.7, 0.8], [1, 0.12]], t)[0]),
    cell('rune-hair'),
    { sides: 6, up: [1, 0, 0.2], tone: (t) => 0.86 + 0.2 * sin(PI * t) },
  );
const tied = unit([0, 0.5, -0.86]);
const hairline = (turn) => lerp(2.2, 1.62, 0.5 - 0.5 * cos(turn));
// Dwarf: a mane held by a circlet and bound behind, a moustache like the horns of a bull, and a beard in
// plaits bound with gold.
const his = () => {
  const plaits = braid(
    [[0.1, -0.06, 0.066], [0.122, -0.13, 0.112], [0.136, -0.21, 0.138], [0.134, -0.31, 0.152]],
    [0.037, 0.034], 3, [0.86, 0.15], 0.115,
  );
  // It parts under the nose, sweeps out over both plaits and curls up at its end. A second tress hangs below.
  const whisker = (points, wide, thick, sides) =>
    strand(
      curve(points, 2),
      (t) => {
        const [r] = look([[0, 0.56], [0.25, 1], [0.6, 0.86], [0.85, 0.42], [1, 0.05]], t);
        return [wide * r, thick * r];
      },
      cell('rune-tache'),
      { sides, up: [0, 0.25, 1] },
    );
  const tache = [
    whisker([
      [0.003, -0.05, 0.132], [0.03, -0.056, 0.139], [0.062, -0.078, 0.135], [0.096, -0.108, 0.124],
      [0.13, -0.116, 0.114], [0.155, -0.1, 0.106],
    ], 0.03, 0.021, 7),
    whisker(
      [[0.03, -0.07, 0.132], [0.066, -0.102, 0.13], [0.1, -0.136, 0.124], [0.134, -0.146, 0.118]],
      0.02, 0.014, 5,
    ),
  ];
  const brow = strand(
    curve([[0.012, 0.016, 0.118], [0.038, 0.026, 0.122], [0.068, 0.024, 0.106], [0.092, 0.004, 0.074]], 2),
    (t) => look([[0, 0.009, 0.007], [0.3, 0.014, 0.01], [0.7, 0.012, 0.009], [1, 0.002, 0.002]], t),
    cell('rune-tache'),
    { sides: 5, up: [0, 0.2, 1] },
  );
  // From under the band before and behind the ear, down into the plaits.
  const sides = [
    tress(
      [[0.09, 0.085, 0.056], [0.099, 0.03, 0.05], [0.103, -0.03, 0.054], [0.1, -0.085, 0.07]],
      0.03, 0.013,
    ),
    tress(
      [[0.102, 0.08, -0.05], [0.12, 0.01, -0.06], [0.126, -0.06, -0.03], [0.12, -0.13, 0.03]],
      0.05, 0.02,
    ),
  ];
  const back = tail(
    [[0, 0.112, -0.146], [0, 0.092, -0.176], [0, 0.04, -0.186], [0, -0.04, -0.19], [0, -0.11, -0.214]],
    [0.036, 0.028],
  );
  return {
    hair: [...band(false), swept(crowns[0], tied, 15, hairline), ...back],
    beard: [
      ...sides.flatMap(both), ...chin(), ...plaits.flatMap(both), ...tache.flatMap(both), ...both(brow),
      nape(1.8, [[0.104, 0.07], [0.124, 0.02], [0.13, -0.07], [0.146, -0.16]], 10),
    ],
    gold: [],
    rich: stuff.rust,
  };
};
// Her hair is parted under the circlet and falls before the shoulders in two great plaits.
const hers = () => {
  const plaits = braid(
    [
      [0.104, -0.05, 0.03],
      [0.128, -0.13, 0.075],
      [0.124, -0.24, 0.135],
      [0.112, -0.35, 0.168],
      [0.106, -0.46, 0.17],
    ],
    [0.044, 0.04], 5, [0.84, 0.11], 0.13,
  );
  const sides = [
    tress(
      [[0.03, 0.118, 0.082], [0.066, 0.092, 0.084], [0.094, 0.03, 0.058], [0.102, -0.03, 0.036]],
      0.03, 0.015,
    ),
    tress(
      [[0.1, 0.08, -0.034], [0.116, 0.01, -0.044], [0.12, -0.05, -0.02], [0.116, -0.11, 0.04]],
      0.046, 0.02,
    ),
  ];
  const back = tail(
    [[0, 0.11, -0.132], [0, 0.09, -0.16], [0, 0.04, -0.17], [0, -0.04, -0.172], [0, -0.12, -0.186]],
    [0.034, 0.027],
  );
  return {
    hair: [...band(true), swept(crowns[1], tied, 15, hairline), ...back],
    beard: [
      ...sides.flatMap(both),
      ...plaits.flatMap(both),
      nape(1.8, [[0.1, 0.07], [0.118, 0.02], [0.124, -0.07], [0.138, -0.16]], 10),
    ],
    gold: [],
    rich: stuff.rust,
  };
};

// ——— The warrior ———
const px = 0.003; // One pixel of the painted skirt on ours.
// Fur is a little browner in the game's own sun. Hunters go in the darkest, and the short capes of mages and
// clerics, which are mostly bright ends, are toned down.
const pelts = (job) => [0xb3967b, 0x9c7e64, 0xa08268, 0xa08268][job] ?? 0xb3967b;
// How far skirts follow the thighs.
const follow = (share) => [0, 1].map((k) => [bones.hips, 1 - share, bones.leg[k], share]);
// The belt sits high, over the belly, as in the menu.
const girdle = 0.575;
// The bell of a skirt from the belt down. `share` runs to the knee.
function bell({ j, g, trunkAt }) {
  const [, high] = trunkAt(girdle + 0.055, 0.5, 0),
    deep = high - j.shin[1] - 0.06,
    [wide] = trunkAt(0.7, 0.75, 0.03),
    [, , ahead] = trunkAt(girdle + 0.05, 0.5, 0.02);
  const widest = j.leg[0] + g.thigh * 1.98;
  const size = (share, lift) => [lerp(wide, widest, share) + lift, lerp(ahead, g.thigh * 2.2, share) + lift],
    k = wide / 0.33;
  return {
    k,
    high,
    at(share, turn, lift) {
      const [x, z] = size(share, lift);
      return [x * sin(turn), high - deep * share, z * cos(turn)];
    },
    // The way toward a point that many pixels from the middle.
    turn: (share, pixels) => asin(min(0.95, (pixels * px * k) / size(share, 0)[0])),
    front: (share) => size(share, 0)[1],
  };
}
// A boot from heel to toe: leather around the heel, two lames over the instep and a great round cap. Every
// row is [share of the foot from the ankle, half width, height, place in the paint].
const last = [
  [-0.315, 0, 0.4, 0],
  [-0.31, 0.62, 0.62, 0.02],
  [-0.27, 0.88, 1, 0.09],
  [-0.14, 0.94, 1.24, 0.19],
  [0.06, 0.98, 1.44, 0.29],
  [0.2, 1.04, 1.56, 0.36],
  [0.13, 1.14, 1.72, boot.shoe[0]],
  [0.31, 1.26, 1.48, boot.shoe[1]],
  [0.27, 1.3, 1.56, boot.band[0]],
  [0.41, 1.45, 1.3, 0.59],
  [0.45, 1.46, 1.18, boot.band[1]],
  // The cap reaches back beneath the last lame, for toes bend.
  [0.33, 1.2, 1.1, boot.cap[0]],
  [0.44, 1.32, 1.12, 0.71],
  [0.54, 1.37, 1.05, 0.78],
  [0.63, 1.3, 0.9, 0.85],
  [0.71, 1.1, 0.68, 0.92],
  [0.755, 0.82, 0.48, 0.97],
  [0.77, 0.6, 0.38, 1],
];
// Where a boot stands on the ground: `s` runs forward from the ankle and `w` to its outer side, both in
// shares of the foot.
const footing = (a, robed) => {
  const [ax, , az] = a.joints.foot,
    [half, long] = a.girth.foot,
    toe = 0.2;
  return (s, w, y) => {
    const [out, ahead] = [w * half * 0.86, s * long * (robed ? 0.8 : 0.94)];
    return [ax + ahead * sin(toe) + out * cos(toe), y, az + ahead * cos(toe) - out * sin(toe)];
  };
};
// Under the hem of a robe only the toes are to be seen, so all of it is low.
function plated(a, robed = false) {
  const region = cell('rune-boot'),
    stand = footing(a, robed),
    ankle = a.joints.foot[1];
  const ring = Array.from({ length: 13 }, (_, i) => {
    const turn = PI * (1 - i / 12);
    return [cos(turn) * (1 + 0.05 * sin(2 * abs(turn - PI / 2))), sin(turn) ** 0.8];
  });
  const steps = last.map(([s], i) => s <= last[i - 1]?.[0] || s >= last[i + 1]?.[0]);
  return loft(
    last.map(([s, w, high]) =>
      ring.map(([x, y]) => stand(s, x * w, lerp(0.045, (robed ? min(high, 0.72) : high) * 0.9 * ankle, y))),
    ),
    {
      closed: false,
      sharp: (r) => steps[r],
      t: (r, c) => within(region, last[r][3], c / 12),
      // The rim of each lame is lit, and what it stands over lies in its shade.
      s: (r) => (last[r][0] >= last[r + 1]?.[0] ? 1.16 : last[r][0] <= last[r - 1]?.[0] ? 0.74 : 1),
    },
  );
}
// The sole beneath it has an edge all the way around and a tread, and its waist is clear of the ground. Each
// of its rows, from heel to toe, is [share of the foot, half width, how far from the ground].
const tread = [
  [-0.33, 0, 0], [-0.325, 0.62, 0], [-0.27, 0.96, 0], [-0.09, 0.99, 0],
  [-0.07, 0.9, 0.026], [0.09, 0.98, 0.026], [0.12, 1.12, 0], [0.36, 1.36, 0], [0.56, 1.42, 0],
  [0.7, 1.16, 0], [0.77, 0.7, 0], [0.785, 0, 0],
];
function soled(a, robed = false) {
  const stand = footing(a, robed),
    round = [...tread.map(([s, w, y]) => [s, -w, y]), ...tread.slice(0, -1).reverse()],
    along = (s) => 1 - (s + 0.33) / 1.115,
    // [how wide, height, place in the paint, light]
    rows = [[0.75, 0.056, 0.3, 0.9], [1, 0.056, 0.3, 1.1], [1.03, 0.038, 0.42, 1.2], [1, 0.004, 0.68, 1.4]];
  const edge = loft(
    rows.map(([k, y], r) =>
      round.map(([s, w, up]) => stand(0.22 + (s - 0.22) * k, w * k, y + (r > 2 ? up : 0))),
    ),
    {
      t: (r, c) => within(cell('rune-sole'), along(round[c][0]), rows[r][2]),
      s: (r) => rows[r][3],
    },
  );
  const under = weave(tread.length - 1, 1, (v, u, r) => {
    const [s, w, up] = tread[r],
      out = w * (1 - 2 * u),
      t = within(cell('rune-tread'), 0.5 + out / 2.9, 1 - along(s));
    return { p: stand(s, out, 0.004 + up), t, s: up ? 0.7 : 1.2 };
  });
  return [edge, under];
}
// The shape of a garment around the trunk. The breast stands out over the belt. With `tucked` it ends inside
// the skirt of a robe, or its edge would show below the belt.
const shell = (a, name, tucked = 0) =>
  bodice(
    a,
    [
      [0, 0.022], [0.06, 0.028], [0.12, 0.034], [0.2, 0.038], [0.28, 0.04], [0.36, 0.042], [0.44, 0.042],
      [0.5, 0.036], [0.56, 0.03], [0.64, 0.02], [0.74, 0.014], [0.86, 0.016], [1, 0.018], [1.15, -0.02],
    ].map(([v, lift]) => ({ v, lift: lift - tucked * ease(0.58, 0.72, v), paint: (_, v) => v / chestDeep })),
    24,
    cell(name),
  );
function hose({ p, a, piece, pair, dress }, dye) {
  const legs = piece('rune-hose', () =>
    legging(
      a,
      [-0.12, 0.15, 0.45, 0.75, 1, 1.2].map((v) => ({ v, lift: 0.012 })),
      12,
      cell('rune-hose'),
    ),
  );
  p.accent(stuff.hide);
  pair(legs, dye, dress(7), 'leg');
}
function undersleeves({ p, a, job, piece, pair, dress }, dye) {
  // The shoulder of it stays well below the fur. Those of a mage reach down to the wrist inside the wide
  // ones.
  const rows = [-0.15, 0.12, 0.45, 0.8, 1, 1.25, ...(job === 2 ? [1.6, 1.98] : [])];
  const arm = piece('rune-sleeves' + (job === 2), () =>
    sleeve(
      a,
      rows.map((v) => ({ v, lift: v < 0 ? -0.05 : v < 0.6 ? -0.016 : 0.014 })),
      10,
      cell('rune-hose'),
    ),
  );
  p.accent(stuff.hide);
  pair(arm, dye, dress(0), 'arm');
}
// Panels before and behind from the belt down, `size` times as wide as the painted one.
function apron(fit, name, size = 1) {
  const { p, kit, a, j, hip, hz, piece, put, rich } = fit;
  const skirt = bell(fit),
    { high } = skirt,
    deep = (high - j.shin[1]) * 1.14,
    wide = (t) => lerp(0.118, 0.142, t) * skirt.k * size;
  const falls = [0, 1].map((back) => (t) => {
    const y = high - deep * t,
      s = back ? -1 : 1,
      out = max(
        skirt.front(min(1, t * 1.1)) + 0.03,
        s * a.torso.leave([0, max(y, hip), hz], [0, 0, s], 0.05),
      );
    return [y, hz + s * out];
  });
  // Beneath a cloak the one behind ends at the hips. In the saddle it would come through the cloth.
  const share = [1, kit.cape ? 0.48 : 1];
  const flaps = piece(name + share[1], () =>
    falls.map((fall, back) =>
      panel(9, 6, cell(name), (u, v) => {
        const [y, z] = fall(v * share[back]),
          s = back ? -1 : 1;
        return [s * u * wide(v), y + 0.11 * abs(u) * ease(0.6, 1, v), z - s * 0.03 * u * u, 1];
      }),
    ),
  );
  kit.hung = pattern(a, { flaps: falls, wide: wide(0.6), cop: 0.1, plate: 0.05 });
  const hang = (back) => {
    const [low] = falls[back](1);
    p.pin((x, y) => bind(flapPins(max(0, high - y) / (high - low), back)));
  };
  p.accent(inlaid(rich(7)));
  flaps.forEach((flap, back) => {
    hang(back);
    put(flap, stuff.gold, gilt);
  });
  return { falls, wide, hang };
}
// The painted belt, with a buckle `size` times as large as the painted one.
function cinch(fit, size) {
  const { p, kit, weights, piece, put, rich, trunkAt } = fit;
  const { band, buckle, gem } = piece('rune-girdle' + size, () => {
    const rim = [[-0.5, 0.1], [-0.43, 1], [0.43, 1], [0.5, 0.1]],
      seat = [girdle, 0.5, 0.058],
      k = size * max(0.84, trunkAt(0.665, 0.75, 0)[0] / 0.303);
    return {
      band: weave(3, 28, (_, u, r) => {
        const [v, lift] = rim[r];
        return {
          p: trunkAt(girdle + 0.17 * v, u, 0.006 + 0.05 * lift),
          t: within(cell('rune-belt'), abs(2 * u - 1), v + 0.5),
        };
      }),
      buckle: mount(crest(0.134 * k, 0.154 * k), trunkAt, ...seat),
      gem: mount(amber(0.052 * k, 0.064 * k, 0.05).translate(0, 0, 0.036), trunkAt, ...seat),
    };
  });
  p.pin(weights.trunk);
  p.accent(inlaid(rich(0)));
  put(band, stuff.gold, gilt);
  put(buckle, stuff.gold, gilt);
  put(gem, kit.stone, paint('gem'));
  studs(fit, 'belt', 0, [weights.trunk, weights.trunk], () => [[trunkAt, girdle, 0.67, 0.058, 0.062]]);
}
// A cloak with fur along its hem and up both sides.
function mantled({ p, kit, a, j, job, weights, hip, piece, put, rich }, name, dye) {
  // So much fur is heavy, and stays beneath whatever is slung over it.
  kit.hung.loosen = 0.05;
  const cape = piece('rune-cloak' + name + min(job, 2), () => {
    const [, nape] = j.cape,
      wide = j.arm[0],
      back = (y) => -a.torso.leave([0, y, j.chest[2]], [0, 0, -1], job ? 0.06 : 0.035) + j.chest[2];
    const place = (u, v) => {
      const [half] = look([[0, 0.5], [0.12, 0.86], [0.4, 1.02], [0.7, 1.2], [1, 1.36]], v),
        fold = cos(u * PI * 2.6 + 0.4),
        deep = 0.004 + (job === 1 ? 0.034 : 0.056) * ease(0.45, 1, v),
        y = lerp(nape + 0.015 - 0.05 * u * u, 0.2 + 0.05 * abs(u), v ** 0.92);
      let behind = 1;
      for (let t = 0; t <= v + 1e-6; t += 0.1) behind = min(behind, back(max(hip, lerp(nape, 0.2, t))));
      return [
        -u * half * wide,
        y,
        // It hangs clear of the skirt of a robe.
        behind - 0.012 - (
          job > 1 ? 0.1 * ease(0.1, 0.5, v) : 0
        ) - 0.05 * v ** 2 + 0.12 * u * u * (1 - 0.5 * v) - deep * (0.5 + 0.5 * fold),
      ];
    };
    // Whoever can spare the triangles has closer rows, for a staff or a bow lies better against them.
    const cut = job ? around(13) : [0, 0.1, 0.24, 0.42, 0.6, 0.78, 0.9, 1],
      region = cell(name);
    // Hair stands out from the hem and from both sides.
    const hair = furred(2, [0.4, 0.95]);
    const rims = [
      [(v, u) => [2 * u - 1, lerp(0.84, 1, v)], [[0.04, 22, 0.8], [0.45, 24], [0.95, 28, 1.1]]],
      ...[-1, 1].map((s) => [
        (v, u) => [s * lerp(0.86, 1, v), s < 0 ? lerp(0.1, 0.98, u) : lerp(0.98, 0.1, u)],
        [[0.1, 14, 0.8], [0.5, 16, 0.8], [0.95, 20, 0.9]],
      ]),
    ];
    return {
      sheet: panel(cut.length - 1, 14, region, (u, _, r) => [
        ...place(u, cut[r]),
        0.86 + 0.16 * cos(u * PI * 2.6 + 0.4) * ease(0, 0.4, cut[r]),
      ]),
      rims: rims.flatMap(([spot, rows]) => {
        const at = (v, u) => add(place(...spot(v, u)), [0, 0, -0.012]);
        return [
          weave(1, 14, (v, u) => ({ p: at(0.1 + 0.9 * v, u), t: hair(v, u), s: 0.5 })),
          shag(at, rows, { long: 0.13, sway: 0.7, hang: () => 0.5, hue: hair }),
        ];
      }),
    };
  });
  p.pin(weights.cape);
  p.accent(inlaid(rich(9)));
  put(cape.sheet, dye, gilt);
  for (const rim of cape.rims) put(rim, pelts(job), gilt);
}
const champion = {
  trunk({ p, a, weights, piece, put, rich }) {
    p.pin(weights.trunk);
    p.accent(inlaid(rich(0)));
    put(piece('rune-cuirass', () => shell(a, 'rune-cuirass')), stuff.gold, gilt);
  },
  collar(fit) {
    const { p, weights, piece, put, trunkAt } = fit;
    outfit.lining(fit);
    const gorget = piece('rune-gorget', () =>
      cast((s, u) => trunkAt(lerp(-0.03, 0.07, s), 0.5 + 0.42 * (2 * u - 1), 0.034 + 0.012 * s), {
        rows: [0, 1],
        cols: around(12),
        thick: 0.016,
        region: cell('rune-circlet'),
      }),
    );
    p.pin(weights.trunk);
    put(gorget, stuff.gold, gilt);
  },
  trousers: (fit) => hose(fit, stuff.hide),
  boots(fit) {
    const { p, kit, a, job, piece, pair, rich, legAt } = fit;
    const parts = piece('rune-boots', () => {
      const shaft = weave(2, 9, (v, k) => ({
        p: legAt(lerp(1, 1.98, v), lerp(0.42, 1.08, k), 0.034),
        t: within(cell('rune-shaft'), abs(2 * k - 1), v),
      }));
      const shin = shod(
        (s, u) =>
          legAt(lerp(0.88, 1.54, s), lerp(0.02, 0.48, u), 0.046 + 0.022 * half(u) + 0.014 * ease(0.7, 1, s)),
        {
          rows: [0, 0.5, 1],
          cols: [0, 0.18, 0.34, 0.5, 0.66, 0.82, 1],
          lip: 0.007,
          band: [0, 0.14, 0, 0.14],
          thick: 0.022,
          region: cell('rune-greave'),
        },
      );
      // An upright kite in the middle of the knot.
      const kite = [crest(0.05, 0.078, small), amber(0.024, 0.042, 0.02).translate(0, 0, 0.012)].map((g) =>
        mount(g, legAt, 1.16, 0.25, 0.07),
      );
      const ankle = shod(
        (s, u) => {
          const k = (2 * u - 1) ** 2;
          return add(
            legAt(lerp(1.4, 1.62, s) + 0.14 * k, lerp(-0.12, 0.62, u), 0.08 - 0.036 * k + 0.016 * s),
            [0, -0.055 * k, 0],
          );
        },
        { rows: [0, 1], cols: around(8), thick: 0.026, region: cell('rune-ankle'), turned: true },
      );
      // Leather over the instep closes the space between the ankle and the boot.
      const instep = weave(3, 12, (v, u) => ({
        p: add(legAt(lerp(1.42, 1.96, v), u, 0.05 + 0.012 * v), [0, 0, 0.035 * v * max(0, sin(u * 2 * PI))]),
        t: within(cell('rune-lining'), u, v),
        s: lerp(0.62, 0.95, v),
      }));
      // A thick cuff of fur below the knee.
      const roll = (v, u) => {
        const [lift] = look([[0, 0.01], [0.3, 0.044], [0.7, 0.066], [1, 0.056]], v),
          [x, y, z] = legAt(lerp(0.6, 0.84, v), u - 0.25, lift);
        // Where the thighs touch, a point may land on the other leg.
        return [max(0.03, x), y, z];
      };
      const fur = furred(2, [0.25, 0.85]);
      const cuff = [
        weave(4, 12, (v, u) => ({ p: roll(v, u), t: fur(v, u), s: 0.9 })),
        shag(roll, [[0.2, 14], [0.52, 18, 1.1], [0.88, 22, 1.1]], {
          long: 0.075, hue: fur, reach: 0.4, hang: () => 0.5,
        }),
      ];
      return { shaft, shin, kite, ankle, foot: [instep, plated(a), ...soled(a)], cuff };
    });
    const knees = bones.shin.map((b) => [b, 1]);
    p.accent(inlaid(rich(1)));
    pair(parts.shaft, stuff.gold, gilt, 'leg');
    pair([...parts.shin.face, parts.shin.under, parts.kite[0]], stuff.gold, gilt, knees);
    pair(parts.kite[1], kit.stone, paint('gem'), knees);
    pair([...parts.ankle.face, parts.ankle.under, ...parts.foot], stuff.gold, gilt, 'leg');
    pair(parts.cuff, pelts(job), gilt, 'leg');
  },
  sleeves: (fit) => undersleeves(fit, stuff.hide),
  bracers(fit) {
    const { p, kit, a, piece, pair, rich, armAt } = fit;
    const parts = piece('rune-bracers', () => {
      const outer = (u) => max(0, -cos(u * 2 * PI)),
        big = a.woman ? 0.8 : 1;
      // Broad at the elbow, where it rises to a peak, and flared again over the wrist.
      const tube = (s, u) => {
        const [lift] = look([[0, 0.05], [0.16, 0.042], [0.5, 0.036], [0.82, 0.05], [1, 0.062]], s),
          ridge = outer(u) ** 5;
        return armAt(
          lerp(1.08 - 0.24 * outer(u) ** 1.3, 1.88 + 0.07 * outer(u), s),
          u,
          big * (lift + ridge * (0.02 + 0.045 * (1 - s) ** 2)),
        );
      };
      const { at, k } = handFrame(a);
      // A plate over the back of the hand, its corners cut.
      const guard = (s, u) => {
        const turn = 1.45 * (2 * u - 1),
          corner = ease(0.62, 1, abs(2 * u - 1));
        return at([
          (0.052 + 0.014 * s) * cos(turn) + 0.006,
          lerp(-0.03, 0.098 - 0.045 * corner, s),
          -(0.062 + 0.008 * s) * bowed(sin(turn), 0.8),
        ]);
      };
      return {
        shell: cast(tube, {
          rows: [0, 0.3, 0.55, 0.8, 1],
          cols: around(12),
          lip: 0.009,
          band: [0.16, 0, 0.18, 0],
          thick: 0,
          region: cell('rune-bracer'),
          fold: half,
        }),
        ends: [0, 1].map((end) => mouth(tube, end, { thick: 0.024 * big, deep: 0.35 })),
        back: shod(guard, {
          rows: [0, 1], cols: around(6), lip: 0.004, band: [0, 0.12, 0.28, 0.12], thick: 0.007 * k,
          region: cell('rune-cuff'), fold: half,
        }),
        spike: [crest(0.05, 0.07, small), amber(0.022, 0.034, 0.02).translate(0, 0, 0.012)].map((g) =>
          mount(g, tubeward(tube), 0.36, 0.5, 0.006),
        ),
      };
    });
    const rigid = (list) => list.map((b) => [b, 1]);
    p.accent(inlaid(rich(6)));
    pair([parts.shell, ...parts.ends, parts.spike[0]], stuff.gold, gilt, rigid(bones.fore));
    pair(parts.spike[1], kit.stone, paint('gem'), rigid(bones.fore));
    pair([...parts.back.face, parts.back.under], stuff.gold, gilt, rigid(bones.hand));
    const over = tubeward((s, u) => armAt(lerp(1.06, 1.9, s), u, 0.07));
    studs(fit, 'arm', 6, rigid(bones.fore), () => [[over, 0.36, 0.5, 0.02, 0.06]]);
  },
  hands({ p, kit, a, piece, put, dress }) {
    // The same as on the face, where the painting is less red than its dye.
    const skin = new T.Color(kit.skin).multiply(new T.Color(0.98, 1.34, 1.55));
    const fists = piece('rune-fists', () =>
      [1, 0.34].map((curl) => hand(a, curl, cell('rune-hand'), { bulk: 1.24, knuckles: true })),
    );
    p.accent(stuff.hide);
    for (const k of [0, 1]) {
      p.pin([bones.hand[k], 1]);
      // The weapon hand is always closed.
      for (const part of fists[k === 0 && kit.armed ? 0 : 1])
        put(k ? part : reflect(part), skin, dress(6));
    }
  },
  tabard(fit) {
    const { piece, put } = fit,
      { falls, wide, hang } = apron(fit, 'rune-tabard');
    // A length of dark cloth swings behind it.
    const tail = piece('rune-tail', () =>
      panel(8, 4, cell('rune-tail'), (u, v) => {
        const [y, z] = falls[0](v * 1.3);
        return [
          u * wide(0) * lerp(1.3, 0.66, ease(0.35, 0.8, v)),
          y + 0.06 * abs(u) * ease(0.6, 1, v),
          z - 0.028 - 0.02 * u * u,
          1,
        ];
      }),
    );
    hang(0);
    put(tail, stuff.gold, gilt);
  },
  hips(fit) {
    const { p, kit, piece, pair, rich } = fit;
    const { tiers, laps, backing } = piece('rune-hips', () => {
      const { at, turn } = bell(fit);
      // Front edges, in pixels from the middle of the painted hero, above and below.
      const tier = ([from, to], [a, b], lift, name) => {
        const plate = (s, u) => {
          const share = lerp(from, to, s) - 0.035 * s * (1 - half(u)) ** 3;
          return at(share, lerp(turn(share, lerp(a, b, s)), 2.72, u), lift + 0.014 * s);
        };
        const pace = paced(plate, 0.7);
        return shod((s, u) => plate(s, pace(u)), {
          rows: [0, 0.4, 0.75, 1],
          cols: [0, 0.14, 0.32, 0.5, 0.68, 0.86, 1],
          lip: 0.009,
          band: [0, 0.08, 0.24, 0.08],
          thick: 0.024,
          region: cell(name),
          fold: half,
        });
      };
      // Straps hang between them and the middle, cut at a slant.
      const lap = (from, [near, far], [nearer, farther], [a, b], lift, name) =>
        shod(
          (s, u) => {
            const share = from + s * lerp(a, b, u);
            return at(
              share,
              turn(share, lerp(lerp(near, far, u), lerp(nearer, farther, u), s)),
              lift + 0.01 * s,
            );
          },
          {
            rows: [0, 0.5, 1],
            cols: [0, 0.5, 1],
            lip: 0.006,
            band: [0, 0, 0.2, 0.3],
            thick: 0.018,
            region: cell(name),
            turned: true,
          },
        );
      // Dark leather fills the gaps between all of them, however far the legs part.
      const backing = weave(3, 10, (v, u) => ({
        p: at(0.96 * v, turn(v, lerp(-84, 84, u)), -0.034),
        t: within(cell('rune-lining'), u, v),
        s: 1.2,
      }));
      return {
        backing,
        tiers: [
          tier([0, 0.5], [58, 80], 0.028, 'rune-tier-0'),
          tier([0.42, 1], [76, 90], 0, 'rune-tier-1'),
        ],
        laps: [
          lap(0, [28, 72], [38, 94], [0.62, 0.45], 0.012, 'rune-strap-0'),
          lap(0.4, [34, 88], [40, 104], [0.62, 0.5], -0.014, 'rune-strap-1'),
        ],
      };
    });
    p.accent(inlaid(rich(7)));
    p.pin((x) => {
      const aside = 0.55 * ease(0, 0.16, abs(x));
      return bind([[bones.hips, 1 - aside], [bones.leg[x < 0 ? 0 : 1], aside]]);
    });
    fit.put(backing, 0x80603c, gilt);
    for (const list of [tiers, laps])
      list.forEach(({ face, under }, i) =>
        pair([...face, under], stuff.gold, gilt, follow(i ? 0.7 : 0.4)),
      );
  },
  belt: (fit) => cinch(fit, 1),
  cloak: (fit) => mantled(fit, 'rune-cloak', stuff.leather),
};

// ——— Arms ———
// A band of gold around a haft, and one piece on both faces of a weapon.
const collar = (y, r, high) =>
  cord(
    [-0.5, 0, 0.5].map((k) => [0, y + k * high, 0]),
    (t) => [0, 1].map(() => r * (0.86 + 0.28 * half(t))),
    { sides: 6, region: cell('rune-ring') },
  );
const facing = (g, y, deep = 0) =>
  [0, PI].map((turn) => g.clone().translate(0, 0, deep).rotateY(turn).translate(0, y, 0));
// Weapons lie flat when seen from the side, as an axe does, and on the back.
const edgewise = (parts) => {
  for (const g of Object.values(parts).flat()) g.rotateY(PI / 2);
  return parts;
};
const arms = {
  axe(rank) {
    const old = arsenal.axe(rank, 2),
      heads = rank > 1 ? [0, PI] : [0];
    // A bearded blade, listed from the haft outward and round, and its bright edge.
    const blade = [
      [0, 0.1], [0.12, 0.14], [0.27, 0.29], [0.33, 0.2], [0.35, 0], [0.33, -0.2], [0.26, -0.38], [0.2, -0.2],
      [0.12, -0.12],
      [0, -0.1],
    ];
    const faces = (outline, deep, options) =>
      heads.flatMap((turn) =>
        [1, -1].map((s) =>
          plaque(outline.map(([x, y]) => [s * x, y]), deep, options)
            .rotateY((s < 0 ? PI : 0) - PI / 2 + turn)
            .translate(0, 0.74, 0),
        ),
      );
    return {
      cast: [
        ...faces(blade, 0.046, { bevel: 0.14, region: cell('rune-axe') }),
        ...faces(crescent, 0.03, { bevel: 0.5, region: cell('rune-edge') }),
      ],
      gold: rank > 1 ? old.gold.slice(0, 4) : [
        ...old.gold.slice(0, 4),
        cord(
          [[0, 0.74, 0], [0, 0.74, -0.1], [0, 0.72, -0.2]],
          (t) => [0.05 * (1 - t) + 0.006, 0.07 * (1 - t) + 0.004],
          { sides: 4 },
        ),
      ],
      grip: old.grip,
      amber: [0, PI].map(
        (turn) => amber(
          0.036, 0.056, 0.02,
        ).translate(0, 0, 0.046).rotateY(PI / 2 + turn).translate(0, 0.74, 0),
      ),
    };
  },
  // A tall staff with a jewel between horns.
  staff(rank) {
    const big = 1 + 0.12 * rank;
    // Close rows along the haft, so that it lies well on the back.
    const haft = around(20).map((t) => [0, lerp(-0.95, 1.16, t), 0]);
    const horn = (s) =>
      cord(
        curve([[0, 1.1, 0], [s * 0.13, 1.17, 0], [s * 0.185, 1.34, 0], [s * 0.12, 1.52 + 0.05 * rank, 0]], 2),
        (t) => [0.036, 0.05].map((r) => r * look([[0, 0.8], [0.4, 1], [1, 0.06]], t)[0]),
        { sides: 4, up: [0, 0, 1], region: cell('rune-circlet') },
      );
    return edgewise({
      haft: [cord(haft, [0.034, 0.034], { sides: 5, region: cell('leather') })],
      cast: [
        ...[-0.62, -0.1, 0.34, 0.8].map((y) => collar(y, 0.05, 0.1)),
        collar(1.06, 0.064, 0.16),
        ...[-1, 1].map(horn),
        ...facing(crest(0.2 * big, 0.26 * big, small), 1.35),
        ...(rank > 1 ? [spire([[0, 1.52, 0], [0, 1.6, 0], [0, 1.68 + 0.03 * rank, 0]], 0.05, 0.03)] : []),
      ],
      amber: facing(amber(0.092 * big, 0.13 * big, 0.12 * big), 1.35),
    });
  },
  // A smith's hammer, blessed: a gem at either end of the head and on both its faces.
  mace(rank) {
    const big = 1 + 0.08 * rank,
      y = 0.78;
    const block = [[0, 0.13], [0.075, 0.155], [0.2, 0.128], [0.8, 0.128], [0.925, 0.155], [1, 0.13]];
    const head = cord(
      block.map(([t]) => [lerp(-0.2, 0.2, t) * big, 0, 0]),
      (t) => [0, 1].map(() => look(block, t)[0] * big),
      { sides: 4, up: [0, 1, 0], region: cell('rune-tier-0') },
    );
    const ends = [1, -1].map((s) =>
      [crest(0.13 * big, 0.13 * big, small), amber(0.05, 0.05, 0.05)].map((g) =>
        g.rotateY((s * PI) / 2).translate(s * 0.2 * big, y, 0),
      ),
    );
    return edgewise({
      haft: [
        cord(
          around(9).map((t) => [0, lerp(-0.36, 0.7, t), 0]),
          [0.032, 0.032],
          { sides: 5, region: cell('leather') },
        ),
      ],
      cast: [
        head.rotateX(PI / 4).translate(0, y, 0),
        collar(-0.36, 0.05, 0.08), collar(0.2, 0.046, 0.07), collar(0.6, 0.056, 0.1),
        spire([[0, y + 0.08, 0], [0, y + 0.18, 0], [0, y + 0.27 + 0.02 * rank, 0]], 0.07, 0.07),
        ...facing(crest(0.13 * big, 0.15 * big, small), y, 0.09 * big),
        ...ends.map(([g]) => g),
      ],
      amber: [...facing(amber(0.05, 0.06, 0.05), y, 0.105 * big), ...ends.map(([, g]) => g)],
    });
  },
  // Two heavy limbs of dark horn, each with an engraved band of gold along its back and a cap at the end.
  bow(rank) {
    const { string, arrow, point } = arsenal.bow(rank),
      limb = [
        [0, 0.06, 0], [0, 0.24, 0.055], [0, 0.46, 0.05], [0, 0.68, -0.06], [0, 0.84, -0.2], [0, 0.94, -0.22],
        [0, 0.99, -0.16],
      ],
      ends = [1, -1].map((k) => (path) => curve(path.map(([x, y, z]) => [x, k * y, z]), 2));
    const flat = { sides: 4, up: [1, 0, 0], region: cell('rune-circlet') };
    return {
      string, arrow, point,
      haft: ends.map((end) =>
        cord(end(limb), (t) => [0.042 + 0.014 * sin(PI * t) - 0.016 * t, 0.036 * (1 - 0.5 * t)], {
          sides: 6, up: [1, 0, 0], region: cell('leather'),
        }),
      ),
      grip: [
        cord([[0, -0.13, 0], [0, 0, 0.004], [0, 0.13, 0]], 0.046, { sides: 7, region: cell('leather') }),
      ],
      cast: [
        ...[-0.15, 0.15].map((y) => collar(y, 0.056, 0.04)),
        ...ends.flatMap((end) => [
          cord(
            end([[0, 0.2, 0.072], [0, 0.42, 0.09], [0, 0.62, 0.02]]),
            (t) => [0.05 - 0.02 * t, 0.012],
            flat,
          ),
          cord(end(limb.slice(-3)), (t) => [0.046 * (1 - 0.4 * t), 0.03], flat),
        ]),
        ...[-0.17, 0.17].map((y) => crest(0.075, 0.1, small).translate(0, y, 0.062)),
      ],
      peak: rank > 1
        ? ends.map(
          (end) => spire(end([[0, 0.6, 0.02], [0, 0.7, 0.03], [0, 0.82, 0.06 + 0.02 * rank]]), 0.04, 0.03),
        )
        : [],
      amber: [-0.17, 0.17].map((y) => amber(0.034, 0.044, 0.03).translate(0, y, 0.078)),
    };
  },
  shield(rank) {
    const outline = disc(0.42, 18);
    // The vambraces are thick, so it is carried a little further out.
    const out = (list) => list.map((g) => g.translate(0, 0, 0.045));
    return {
      cast: out([
        board(outline, 0.1, cell('rune-shield'), 0),
        crest(0.13, 0.15).translate(0, 0, 0.085),
      ]),
      back: out([board(outline, 0.1, cell('leather'), 1)]),
      gold: out([
        cord(outline.map(([x, y]) => [x, y, 0.004]), [0.03, 0.03], { sides: 4, up: [0, 0, 1], closed: true }),
        ...(rank > 1
          ? [0, 1, 2, 3].map((i) =>
              facet(0.05, 0.09, [[0, 0.03], [1, 0.012], [1, -0.03]], cell('rune-circlet'))
                .translate(0, 0.44, 0).rotateZ((i * PI) / 2),
            )
          : []),
      ]),
      amber: out([amber(0.052, 0.064, 0.05).translate(0, 0, 0.12)]),
    };
  },
};

// ——— The hunter ———
const moss = 0x5c5a38;
// The parts of a champion again, in other materials.
const hunter = {
  ...champion,
  trunk({ p, a, weights, piece, put, rich }) {
    p.pin(weights.trunk);
    p.accent(inlaid(rich(0)));
    put(piece('rune-coat', () => shell(a, 'rune-coat')), stuff.gold, gilt);
  },
  trousers: (fit) => hose(fit, stuff.hide),
  sleeves: (fit) => undersleeves(fit, moss),
  bracers(fit) {
    const { p, weights, piece, pair, rich, armAt } = fit;
    const outer = (u) => max(0, -cos(u * 2 * PI));
    const wrap = piece('rune-wrap', () => {
      const tube = (s, u) =>
        armAt(
          lerp(1.1 - 0.16 * outer(u) ** 2, 1.84, s),
          u,
          look([[0, 0.062], [0.2, 0.048], [0.8, 0.042], [1, 0.054]], s)[0],
        );
      return [
        cast(tube, {
          rows: [0, 0.3, 0.6, 1],
          cols: around(12),
          lip: 0.008,
          band: [0.1, 0, 0.1, 0],
          thick: 0,
          region: cell('rune-wrap'),
        }),
        ...[0, 1].map((end) => mouth(tube, end, { thick: 0.02 })),
      ];
    });
    p.accent(inlaid(rich(6)));
    pair(wrap, stuff.gold, gilt, 'arm');
    studs(fit, 'wrap', 6, weights.arm, () => [[armAt, 1.42, 0.5, 0.05, 0.042]]);
  },
  tabard: (fit) => apron(fit, 'rune-apron', 0.84),
  hips: (fit) => {
    const { p, piece, pair, rich } = fit;
    const { tiers, hem } = piece('rune-flaps', () => {
      const { at, turn } = bell(fit);
      const flap = ([from, to], [a, b], lift) => (s, u) => {
        const share = lerp(from, to, s) - 0.05 * s * (1 - half(u)) ** 2;
        return at(share, lerp(turn(share, lerp(a, b, s)), 2.72, u), lift + 0.014 * s);
      };
      const [over, under] = [flap([0, 0.46], [52, 74], 0.028), flap([0.38, 0.86], [60, 76], 0.002)];
      const plates = [over, under].map((shape) => {
        const pace = paced(shape, 0.7);
        return shod((s, u) => shape(s, pace(u)), {
          rows: [0, 0.45, 1],
          cols: [0, 0.14, 0.32, 0.5, 0.68, 0.86, 1],
          lip: 0.008,
          band: [0, 0.08, 0.24, 0.08],
          thick: 0.022,
          region: cell('rune-flap'),
          fold: half,
        });
      });
      return {
        tiers: plates.map(({ face, under }) => [...face, under]),
        // The lower tier ends in fur.
        hem: shag((v, u) => under(0.84 + 0.16 * v, u), [[0.3, 14, 0.9], [0.95, 18, 1.2]], {
          long: 0.12, hue: furred(2, [0.3, 0.9]),
        }),
      };
    });
    p.accent(inlaid(rich(7)));
    tiers.forEach((part, i) => pair(part, stuff.gold, gilt, follow(i ? 0.7 : 0.4)));
    pair(hem, pelts(1), gilt, follow(0.7));
  },
  belt: (fit) => cinch(fit, 0.78),
  // Arrows hang from the belt behind the hip, where no cloak covers them.
  quiver(fit) {
    const { p, kit, piece, put, rich, trunkAt } = fit;
    const { tube, rims, vanes } = piece('rune-quiver', () => {
      const at = trunkAt(girdle, 0.79, 0.13);
      const set = (g) => g.rotateX(-0.42).rotateZ(0.12 * (at[0] < 0 ? 1 : -1)).translate(...at);
      const shafts = [[-0.03, 0.012, 0.12], [0.03, 0.026, 0.16], [0.008, -0.034, 0.09]];
      const side = [[0.018, -0.07], [0.03, -0.03], [0.03, 0.05]],
        feather = [...side, [0, 0.07], ...side.map(([x, y]) => [-x, y]).reverse()];
      return {
        tube: set(cord([[0, -0.34, 0], [0, -0.2, 0], [0, 0.08, 0]], (t) => [0, 1].map(() => 0.056 + 0.02 * t),
          { sides: 8, region: cell('rune-wrap') })),
        rims: [collar(-0.33, 0.064, 0.05), collar(0.07, 0.08, 0.05)].map(set),
        vanes: shafts.flatMap(([x, z, y], i) =>
          [0, 1].map((n) =>
            set(
              plaque(feather, 0.006, { bevel: 0.2 })
                .rotateY((n * PI) / 2 + i)
                .translate(x, 0.08 + y, z),
            ),
          ),
        ),
      };
    });
    p.pin([bones.hips, 1]);
    p.accent(inlaid(rich(4)));
    put(tube, stuff.gold, gilt);
    for (const rim of rims) put(rim, stuff.gold, gilt);
    vanes.forEach((vane, i) => put(vane, i % 4 < 2 ? 0xe8dcc0 : kit.cloth, paint('cloth')));
  },
  cloak: (fit) => mantled(fit, 'rune-hide', pelts(1)),
};

// ——— Mages and clerics ———
const emblem = (job) => (job === 3 ? 'sun' : 'star');
// Clerics are bright, and brighter than any cloth is by itself.
const habit = ({ kit, job }) => (job === 3 ? 0xfff2d6 : kit.cloth);
const scholar = {
  ...champion,
  trunk(fit) {
    const { p, a, weights, piece, put, rich } = fit;
    p.pin(weights.trunk);
    p.accent(inlaid(rich(0)));
    put(piece('rune-robe', () => shell(a, 'rune-robe', 0.06)), habit(fit), gilt);
  },
  // Nothing shows between a robe and the boots beneath it.
  trousers() {},
  sleeves: (fit) => undersleeves(fit, fit.job === 3 ? fit.kit.lining : fit.kit.cloth),
  bracers(fit) {
    const { p, kit, job, piece, pair, rich, armAt } = fit;
    if (job === 3) return champion.bracers(fit);
    // Wide sleeves fall open and stop short of the wrist, so a reaching hand is never lost in them.
    const drop = (u) => 0.72 + 0.5 * max(0, -cos((u - 0.05) * 2 * PI + 1.2));
    const wide = piece('rune-bells', () => {
      const tube = (s, u) =>
        armAt(lerp(0.86, 1.76, s), u, look([[0, 0.034], [0.4, 0.06], [1, 0.115]], s)[0] * drop(u));
      return [
        cast(tube, {
          rows: [0, 0.35, 0.65, 1],
          cols: around(14),
          lip: 0.008,
          band: [0, 0, 0.09, 0],
          thick: 0,
          region: cell('rune-bell'),
        }),
        // Its lining closes on the forearm, so that nobody looks through it to the elbow.
        weave(4, 14, (_, u, r) => {
          const [s, share, light] = [
            [1, 1, 0.95], [1, 0.88, 0.8], [0.92, 0.72, 0.56], [0.84, 0.36, 0.38], [0.8, 0, 0.26],
          ][r];
          const [x, y, z] = tube(s, u),
            core = armAt(lerp(0.86, 1.76, s), u, 0.004);
          return {
            p: mix(core, [x, y, z], share),
            t: within(cell('rune-hose'), u, 0.1 + 0.2 * r),
            s: light,
          };
        }),
      ];
    });
    p.accent(inlaid(rich(6)));
    pair(wide, kit.cloth, gilt, 'arm');
  },
  robe(fit) {
    const { p, kit, a, j, g, job, woman, piece, put, rich, hw, hd, hz } = fit;
    const { high } = bell(fit),
      low = 0.115;
    // Wide enough for the legs inside at every height, and no wider than the feet at the hem.
    const cut = (t) => {
      const [wide] = look(
        [
          [0, hw + 0.045],
          [0.22, (hw + 0.03) * 1.22],
          [0.52, max(j.shin[0] + g.knee * 1.5, hw * 1.42)],
          [1, max(j.foot[0] + g.foot[0] * 1.35, hw * 1.7)],
        ],
        t,
      );
      return [lerp(high, low, t), wide, (hd + 0.05) * (1.14 + 0.78 * t ** 0.8), hz];
    };
    const skirt = piece('rune-gown', () =>
      gown(
        [0, 0.05, 0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.69, 0.78, 0.89, 1].map(cut),
        40,
        cell('rune-gown'),
        { folds: 10, deep: 0.075 },
      ),
    );
    // Long panels before and behind carry the emblem, for they never stretch.
    const share = 0.92,
      across = (t) => hw * lerp(0.42, 0.54, t);
    const falls = [1, -1].map((s) => (t) => {
      const [y, , d, z] = cut(t * share);
      // The one before stands clear of a rising knee.
      const lift = s < 0 ? 0.08 * d * t : 0.052 * sin(PI * min(0.76, 1.5 * t));
      return [y, z + s * (d + 0.022 + lift)];
    });
    const stoles = piece('rune-stole' + job, () =>
      falls.map((fall, back) =>
        panel(12, 6, cell('rune-stole-' + emblem(job)), (u, v) => {
          const [y, z] = fall(v),
            s = back ? -1 : 1;
          return [
            s * u * across(v),
            y - 0.06 * (1 - abs(u)) * ease(0.7, 1, v),
            back ? z + 0.03 * u * u : z,
            1.06 - 0.1 * v,
          ];
        }),
      ),
    );
    kit.hung = pattern(a, { skirt: cut, flaps: falls.slice(0, 1), wide: across(0.6) });
    p.accent(inlaid(rich(7)));
    p.pin((x, y, z) => {
      const t = (high - y) / (high - low),
        [, w, d, z0] = cut(min(1, max(0, t)));
      return bind(skirtPins(t, Math.atan2(x / w, (z - z0) / d)));
    });
    put(skirt, habit(fit), gilt);
    // The one behind is sewn on.
    put(stoles[1], kit.lining, gilt);
    const [end] = falls[0](1);
    p.pin((x, y) => bind(flapPins(max(0, high - y) / (high - end), 0)));
    put(stoles[0], kit.lining, gilt);
  },
  belt: (fit) => cinch(fit, fit.woman ? 0.8 : 0.86),
  cloak: (fit) => mantled(fit, 'rune-cloak', fit.job === 3 ? fit.kit.lining : fit.kit.cloth),
  // Only the shoes are ever seen.
  boots({ p, kit, a, piece, pair, rich, dress, legAt }) {
    const { foot, shaft } = piece('rune-shoes', () => ({
      foot: [plated(a, true), ...soled(a, true)],
      shaft: legging(a, [1.4, 1.7, 2].map((v) => ({ v, lift: 0.03 })), 9, cell('rune-hose')),
    }));
    p.accent(stuff.hide);
    pair(shaft, stuff.hide, dress(1), 'leg');
    p.accent(inlaid(rich(1)));
    pair(foot, stuff.gold, gilt, 'leg');
  },
};

// ——— Who wears what ———
const roles = (kit) => ({
  cast: [stuff.gold, gilt],
  silk: [kit.cloth, gilt],
  // Horns and points take the colour of their quality.
  peak: [stuff.gold, kit.rich],
  pelt: [pelts(kit.job), gilt],
  haft: [0x4a2e20, paint('cloth')],
  amber: [kit.stone, paint('gem')],
});
const wardrobes = { plate: champion, leather: hunter, robe: scholar };
// Their enemies, and people of other callings, wear the common outfit.
const wear = Object.fromEntries(
  [...Object.keys(champion), 'robe', 'quiver'].map((part) => [
    part,
    (fit) => ((fit.kit.hero && wardrobes[fit.kit.style]?.[part]) || outfit[part])(fit),
  ]),
);

export const dwarf = {
  name: 'dwarf',
  // Their bronze is dark with smoke.
  metal: 'leather',
  arms,
  ...wear,
  head,
  shoulderguards,
  roles,
  hair: [his, hers],
  // Where the painted breastplate ends, as a height on the trunk, from the front (0) to the spine (1).
  breast: [
    [0, 0.495],
    [0.28, 0.45],
    [0.47, 0.37],
    [0.53, 0.37],
    [1, 0.465],
  ],
  // The hem of the cloak, as a share of hip height above the straight one. `c` counts columns and `u` runs
  // from -1 to 1.
  hem: (c, u) => 0.03 * abs(sin(u * 8)),
};
