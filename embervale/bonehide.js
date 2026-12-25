import * as outfit from './outfit.js';
import { arsenal, board, disc, reflect } from './armoury.js';
import { bind, bones } from './attire.js';
import { flapPins, pattern, skirtPins } from './drapery.js';
import { footwear } from './footwear.js';
import { stuff } from './forge.js';
import { mount, relief, tracing } from './ornaments.js';
import { horn, peak, quill, saddle, scaled, shag } from './pauldrons.js';
import { cast, fringe, loft, slate, track } from './plating.js';
import { both, cap, lock, plait, ring, seat, setting } from './portraits.js';
import { ball } from './sculpt.js';
import {
  add, blade, bodice, cord, cross, curve, ease, fade, gown, hand, handFrame, legging, look, mix, panel,
  plaque, sleeve, unit, weave, within,
} from './tailor.js';
import { cell, paint } from './wardrobe.js';
import { lerp, blood, heroic } from './bonemail.js';
import { iron, wolf } from './bonedress.js';

const { sin, cos, PI, abs, hypot, min, max, sign } = Math;
// ——— Shoulder guards ———
// What gives every orc his outline: a round dome of iron with lames stepping out from under it, each with a
// thick scalloped border. A guard is part of a ball about the shoulder. Its crown leans toward the neck,
// `turn` runs around the crown from behind (negative) over the outside to the front, and `fall` down from it.
// Below the widest ring the iron hangs on, flaring a little over the arm.
const crown = { at: [0.062, 0.028, 0], size: [0.182, 0.186, 0.196], lean: 0.33 };
const onGuard = (fall, turn, grow = 1, flare = 0.3) => {
  const { at, size, lean } = crown,
    up = [-sin(lean), cos(lean), 0],
    out = [cos(turn) * cos(lean), cos(turn) * sin(lean), sin(turn)],
    past = max(0, fall - PI / 2),
    k = past ? 1 + flare * past : sin(fall),
    h = past ? -past : cos(fall);
  return at.map((n, i) => n + size[i] * grow * (up[i] * h + out[i] * k));
};
// Each plate lists where its scallops meet, in degrees around the crown, with how far down they reach there.
// In between the edge rises by `arch`. `from` is where it begins and `grow` how far it stands out.
const cuts = {
  dome: {
    tips: [[-122, 84], [-74, 108], [-26, 99], [24, 97], [72, 112], [122, 86]],
    from: 0,
    arch: 13,
    grow: [1, 1.03],
    rows: [0, 0.3, 0.56, 0.8, 1],
    wide: 0.054,
  },
  lame: {
    tips: [[-94, 134], [-48, 143], [0, 140], [48, 145], [94, 136]],
    from: 80,
    arch: 17,
    grow: [0.95, 1.02],
    rows: [0, 0.4, 0.7, 1],
    wide: 0.047,
  },
};
const degrees = PI / 180;
const shell = (s, name, region) => {
  const { tips, from, arch, grow, rows, wide } = cuts[name],
    last = tips.length - 1,
    cols = [0, ...tips.slice(1).flatMap((_, i) => [0.2, 0.5, 0.8, 1].map((f) => (i + f) / last))];
  const at = (s0, u) => {
    const i = min(last - 1, Math.floor(u * last + 1e-6)),
      f = u * last - i,
      [turn, low] = [0, 1].map((k) => lerp(tips[i][k], tips[i + 1][k], f)),
      fall = lerp(from, low - arch * sin(PI * f) ** 0.6, s0);
    return onGuard(fall * degrees, turn * degrees, lerp(...grow, s0)).map((n) => n * s);
  };
  return slate(at, {
    rows,
    cols,
    wide: wide * s,
    high: 0.028,
    region: cell(region),
    strip: cell('bone-rim'),
    tucked: name !== 'dome',
  });
};
const shelled = ({ face, frame }, role) => [
  [face, role],
  [frame, 'cast'],
];
// Part of a cell, by its left, top, width and height in shares.
const part = (name, x, y, w, h) => {
  const { x: x0, y: y0, w: wide, h: high } = cell(name);
  return { x: x0 + wide * x, y: y0 + high * y, w: wide * w, h: high * h };
};
// Cloth torn off below a line of points. `hang(t)` says which way and how far it falls at its longest, and
// `ragged` how much of that is left at each step along it.
const shreds = [0.72, 0.34, 0.9, 0.5, 1, 0.42, 0.66, 0.3, 0.84, 0.58, 0.96, 0.4, 0.78];
const tearing = (line, hang, region, { steps = 12, seed = 0 } = {}) => {
  const rim = line.map((p, i) => [i / (line.length - 1), ...p]);
  return panel(2, steps, region, (x, v, r, c) => {
    const t = c / steps,
      long = r === 2 ? shreds[(c + seed) % 13] : r ? 0.26 + 0.1 * (c % 2) : -0.1,
      wave = c % 2 ? 1 : -1;
    return [...add(look(rim, t), hang(t, wave * v), long), 0.8 + 0.3 * v + 0.1 * wave * v, max(0.02, long)];
  });
};
// Red cloth hangs out from under the lowest lame.
const torn = ({ line }, s, region = 'bone-rag') =>
  tearing(
    line.slice(0, 13).map(([x, y, z]) => [x - 0.03 * s, y + 0.03 * s, z * 0.93]),
    (t, wave) => [(0.045 + 0.02 * wave) * s * sin(PI * t), -0.15 * s, 0.03 * s * (2 * t - 1)],
    cell(region),
  );
// Horns from their roots along a curve, each with its thickness. A band of iron holds the root.
const spur = (path, r, { sides = 8, steps = 2, region = 'bone-horn', band = 0.34 } = {}) => {
  const way = curve(path, steps),
    along = unit(add(way[1], way[0], -1)),
    side = unit(abs(along[1]) > 0.9 ? [1, 0, 0] : [along[2], 0, -along[0]]),
    face = [
      along[1] * side[2] - along[2] * side[1], along[2] * side[0] - along[0] * side[2],
      along[0] * side[1] - along[1] * side[0],
    ];
  const hoops = [[1.0, 0.62], [1.24, 0.52], [1.3, -0.1], [1.42, -0.6]].map(([k, up]) =>
    Array.from({ length: sides + 1 }, (_, i) => {
      const turn = (-i / sides) * 2 * PI;
      const edge = add(add(way[0], side, cos(turn) * r * k), face, sin(turn) * r * k);
      return add(edge, along, 2 * r * up * band);
    }),
  );
  return {
    horn: cord(way, (t) => r * (1 - 0.96 * t ** 1.35) * (1 + 0.1 * sin(PI * t)), {
      sides,
      region: cell(region),
      span: [0.05, 0.95],
      caps: false,
    }),
    collar: loft(hoops, {
      t: (row, c) => within(cell('bone-socket'), c / sides, [0, 0.12, 0.45, 1][row]),
      s: (row) => [1.1, 1.1, 0.95, 0.5][row],
      sharp: (row) => row === 1,
    }),
  };
};
// A six-sided stone from root to tip, broadest a little below its point.
const crystal = ([from, to], r) =>
  cord([0, 0.62, 1].map((t) => mix(from, to, t)), (t) => r * [0.72, 1, 0.04][Math.round(t * 2)], {
    sides: 6,
    region: cell('bone-stone'),
    caps: false,
  });
// Where a horn stands on a guard: [fall, turn] of its root in degrees, then its way in from there.
const tower = [[50, 12], [0.082, 0.034, 0.004], [0.144, 0.094, 0.014], [0.152, 0.178, 0.034], 0.054],
  behind = [[26, -50], [0.012, 0.064, -0.016], [0.034, 0.128, -0.016], 0.034],
  outward = [[100, 4], [0.062, 0.026, 0.004], [0.1, 0.07, 0.012], [0.108, 0.12, 0.022], 0.034],
  before = [[64, 56], [0.032, 0.034, 0.03], [0.05, 0.096, 0.042], 0.034],
  aback = [[62, -78], [0.02, 0.02, -0.045], [0.04, 0.06, -0.08], 0.034],
  high = [[26, 60], [0.006, 0.05, 0.012], [0.004, 0.1, 0.008], 0.024];
const horned = (list, rank, s, region = 'bone-horn', role = 'tusk') =>
  list.flatMap(([[fall, turn], ...way]) => {
    const r = way.pop() * s * (0.92 + 0.04 * rank),
      root = onGuard(fall * degrees, turn * degrees, 0.985),
      path = [root, ...way.map((p) => add(root, p, 0.9 + 0.08 * rank))],
      fine = r > 0.04 * s ? { sides: 9, steps: 3 } : { sides: 6, region },
      { horn: point, collar } = spur(scaled(path, s), r, fine);
    return [
      [point, role],
      [collar, 'cast'],
    ];
  });
// Each lists [geometry, what it is made of] for one shoulder. `k` is 0 on the weapon side.
const guards = [
  // Warriors: dark iron, great horns and torn red cloth beneath.
  (rank, k, s) => {
    const [low, dome] = ['lame', 'dome'].map((name) => shell(s, name, 'bone-dome'));
    const own = k ? [tower, outward] : [tower, behind, outward];
    return [
      [torn(low, s), 'torn'],
      ...[low, dome].flatMap((part) => shelled(part, 'cast')),
      ...horned([...own, ...(rank > 1 ? [aback] : []), ...(rank > 2 && !k ? [high] : [])], rank, s),
      ...(k ? horned([before], rank, s, 'bone-spike', 'cast') : []),
    ];
  },
  // Hunters: burnt leather under a thick pelt. The skull of a beast looks out over the weapon arm, and its
  // claws are set along the other.
  (rank, k, s) => {
    const [low, dome] = ['lame', 'dome'].map((name) => shell(s, name, 'bone-dome'));
    // The hide lies over the guard, and locks stand out from it all the way down.
    const over = saddle(
      scaled(
        [
          [-0.12, 0.16, -0.12, -0.02, 0.15],
          [-0.075, 0.262, -0.1, -0.04, 0.185],
          [0.01, 0.282, -0.05, -0.06, 0.2],
          [0.1, 0.236, 0.01, -0.05, 0.2],
        ],
        s,
      ),
      { arch: 0.7 },
    );
    const mane = [
      slate(over, {
        rows: [0, 0.3, 0.65, 1],
        cols: [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1],
        wide: 0,
        region: cell('bone-pelt'),
        tone: (v) => 0.7 + 0.3 * v,
      }).face,
      shag(
        (v, u) => over(v, 1 - u),
        [
          [0.95, 10], [0.66, 8, 1.05, [0.05, 0.95]], [0.36, 7, 1.05, [0.1, 0.9]], [0.08, 5, 0.9, [0.2, 0.8]],
        ],
        {
          region: cell('bone-fur'),
          long: 0.13 * s,
          rise: 0.2,
          fall: (v) => 0.2 + 0.9 * v * v,
          seed: k,
          tone: (v) => 0.84 + 0.26 * v,
        },
      ),
    ];
    const trophy = () => {
      const { bone, iron } = beastSkull((0.0016 + 0.0001 * rank) * s),
        set = (g) => g.rotateX(-0.35).rotateY(0.5).translate(0.15 * s, 0.12 * s, 0.16 * s);
      return [...bone.map((g) => [set(g), 'tusk']), ...iron.slice(1, 3).map((g) => [set(g), 'cast'])];
    };
    return [
      [torn(low, s, 'bone-shred'), 'rough'],
      ...[low, dome].flatMap((part) => shelled(part, 'hide')),
      ...mane.map((g) => [g, 'pelt']),
      ...(k ? horned([before, outward, aback, tower].slice(0, 2 + rank), rank, s) : trophy()),
    ];
  },
  // Mages: stiff embroidered cloth, two great horns, and small crystals that grow at the root of the first.
  (rank, k, s) => {
    const [low, dome] = ['lame', 'dome'].map((name) => shell(s, name, 'bone-mantle-star'));
    const crystals = [[20, 80, 0.074], [34, 52, 0.056], [36, 100, 0.05], [30, 128, 0.044], [46, 76, 0.04]]
      .slice(0, 2 + rank)
      .map(([fall, turn, long]) => {
        const root = onGuard(fall * degrees, turn * degrees, 0.96),
          out = unit(add(add(root, crown.at, -1), [0, 0.08, 0]));
        return crystal(scaled([root, add(root, out, long)], s), 0.3 * long * s);
      });
    return [
      [torn(low, s), 'field'],
      ...shelled(low, 'sash'),
      ...shelled(dome, 'field'),
      ...horned([tower, behind, before].slice(0, rank > 1 ? 3 : 2), rank, s),
      ...crystals.map((g) => [g, 'jewel']),
    ];
  },
  // Clerics: bright cloth, with a golden sun rising behind it and its disc in front.
  (rank, k, s) => {
    const [low, dome] = ['lame', 'dome'].map((name) => shell(s, name, 'bone-mantle-sun')),
      n = 5 + 2 * (rank > 1);
    const rays = Array.from({ length: n }, (_, i) => {
      const a = lerp(-0.5, 1.2, i / (n - 1)),
        way = [sin(a), cos(a), -0.1],
        root = [0.03 * s, 0.13 * s, -0.05 * s];
      return quill(
        add(root, way, 0.07 * s),
        add(root, way, (i % 2 ? 0.19 + 0.02 * rank : 0.27 + 0.035 * rank) * s),
        (i % 2 ? 0.024 : 0.036) * s,
        [0, 0.1, 1],
        cell('bone-spike'),
        0.25,
      );
    });
    return [
      [torn(low, s), 'sash'],
      ...shelled(low, 'sash'),
      ...shelled(dome, 'field'),
      ...rays.map((g) => [g, 'cast']),
      ...horned([outward, before].slice(0, rank > 1 ? 2 : 1), rank, s),
      ...[
        [plaque(disc(0.066 * s, 10), 0.026, { bevel: 0.2, region: cell('bone-disc-sun') }), 'gilded'],
        [setting([0, 0, 0.024], (0.024 + 0.004 * rank) * s, (0.027 + 0.005 * rank) * s), 'gem'],
      ].map(([g, role]) => [g.rotateX(-0.3).rotateY(0.3).translate(0.09 * s, 0.09 * s, 0.19 * s), role]),
    ];
  },
];

// ——— Hair ———
const strands = 'bone-hair';
// A bead of copper and steel around a braid.
const bead = (at, along, r, tall) => ring(at, along, r, tall, { sides: 7, region: cell('bone-bead') });
// A braid that ends in a loose tail below its beads.
const braid = (path, r, links = 4) => {
  const [low, end] = path.slice(-2),
    way = unit(add(end, low, -1));
  return [
    plait(path.slice(0, -1), r, links, { strands: 'bone-braid', span: [0, 1] }),
    bead(add(low, way, 0.004), way, r * 0.92, 0.024),
    lock([low, mix(low, end, 0.5), end], r * 0.95, r * 0.95, { strands, sides: 5, steps: 2 }),
  ];
};
// The way out of the head from any point of its hair.
const outOf = (p) => unit(add(p, [0, 0.01, -0.02], -1));
// A thick plait that reads from every side: fat strands take turns to cross over the middle.
const plaited = (points, r, links) => {
  const way = curve(points, 4),
    at = (t) => {
      const s = min(way.length - 1.001, max(0, t) * (way.length - 1)),
        i = Math.floor(s);
      return mix(way[i], way[i + 1], s - i);
    };
  return Array.from({ length: links }, (_, i) => {
    const step = 1 / (links + 1.1),
      k = r * (1 - 0.35 * i * step),
      side = i % 2 ? 1 : -1;
    const spots = [[-0.15, 0.1], [0.5, 0.66], [1.3, 0.56], [2.1, -0.3]].map(([far, out]) => {
      const t = (i + far) * step,
        p = at(t),
        along = unit(add(at(t + 0.03), at(t - 0.03), -1));
      return add(p, unit(cross(along, outOf(p))), side * out * k);
    });
    return cord(spots, (t) => [0.36 + 1.5 * t * (1 - t), 0.5 + 1.8 * t * (1 - t)].map((n) => n * k), {
      sides: 6,
      up: (_, k) => outOf(spots[k]),
      region: cell(strands),
      span: [(0.31 * i) % 0.6, ((0.31 * i) % 0.6) + 0.4],
      tone: (t, z) => (0.62 + 1.7 * t * (1 - t)) * (0.88 + 0.16 * z),
      caps: false,
    });
  });
};
// Its unbound end below the bead, in three locks of uneven length.
const loose = ([x, y, z], long) =>
  [[-0.012, 0.8, 0.004], [0.012, 1, -0.006], [0.002, 0.62, -0.02]].map(([aside, far, out], i) =>
    lock(
      [
        [x + 0.4 * aside, y, z + 0.4 * out], [x + 1.7 * aside, y - 0.45 * long * far, z + 1.6 * out],
        [x + 1.1 * aside, y - long * far, z + out],
      ],
      0.026,
      0.022,
      {
        ...{ strands, sides: 5, steps: 1, span: [0.3 * i, 0.3 * i + 0.3] },
        shape: (t) => 0.8 + 0.9 * t - 1.6 * t * t,
      },
    ),
  );
// Loose hair that falls from the back of the head over the shoulders, lock over lock. `rows` lists [half its
// width, height, depth] from the head down and `locks` what `shag` takes.
const mane = (rows, locks, long) => {
  const table = rows.map((row, i) => [i / (rows.length - 1), ...row]),
    at = (v, u) => {
      const [wide, y, z] = look(table, v),
        x = 1 - 2 * u;
      return [wide * x, y - 0.05 * v * x * x, z + 0.07 * x * x * (0.4 + v)];
    };
  return [
    weave(rows.length - 1, 6, (v, u) => ({
      p: at(0.92 * v, u),
      t: within(cell(strands), u, 0.3 + 0.7 * v),
      s: 0.66 + 0.3 * v,
    })),
    shag(at, locks, { region: cell(strands), kinds: 2, long, rise: 0.16, sway: 0.24, tone: () => 1.1 }),
  ];
};
// Orc: a high topknot that falls behind one shoulder, two braids with beads and a short beard.
const his = (a) => ({
  hair: [
    cap(
      a,
      [
        ball('', 0, 0.056, -0.034, 0.086, 0.111, 0.126),
        ball('', 0, 0, -0.074, 0.098, 0.13, 0.078, { k: 0.05 }),
        // It grows down to a point over his brow.
        ball('', 0, 0.112, 0.062, 0.03, 0.022, 0.034, { k: 0.02 }),
      ],
      { ripple: 0.0015, strands, cols: 18 },
    ),
    ...braid(
      [
        [0.084, 0.07, -0.01],
        [0.112, 0.03, 0.022],
        [0.124, -0.04, 0.056],
        [0.126, -0.13, 0.094],
        [0.126, -0.215, 0.12],
        [0.122, -0.3, 0.125],
      ],
      0.022,
    ).flatMap(both),
    // One thick tail, bound at its root and plaited to its end. It lies over the shoulders behind the arm
    // that swings the axe.
    lock([[0, 0.12, -0.05], [-0.003, 0.18, -0.055], [-0.012, 0.235, -0.085]], 0.05, 0.046, {
      strands,
      sides: 7,
      steps: 2,
      shape: (t) => 1 - 0.36 * sin(PI * min(1, t * 1.3)),
    }),
    ...plaited(
      [
        [-0.006, 0.205, -0.06], [-0.024, 0.262, -0.128], [-0.058, 0.24, -0.24], [-0.088, 0.162, -0.362],
        [-0.102, 0.036, -0.472], [-0.104, -0.09, -0.52],
      ],
      0.064,
      11,
    ),
    bead([-0.104, -0.102, -0.522], [0, -1, -0.12], 0.036, 0.026),
    ...loose([-0.104, -0.102, -0.522], 0.17),
    ...mane(
      [[0.09, 0.13, -0.14], [0.13, 0.142, -0.25], [0.165, 0.12, -0.355], [0.18, 0.03, -0.44]],
      [[0.98, 6, 1.1], [0.7, 5], [0.42, 4, 0.9, [0.15, 0.85]]],
      0.17,
    ),
    bead([-0.003, 0.176, -0.054], [-0.05, 1, -0.05], 0.036, 0.034),
  ],
  // A short soft beard over the chin.
  beard: [
    panel(4, 8, cell(strands), (u, v) => {
      const x = u * look([[0, 0.042], [0.35, 0.06], [0.75, 0.05], [1, 0.03]], v)[0],
        [y, z] = look([[0, -0.112, 0.112], [0.3, -0.138, 0.13], [0.65, -0.172, 0.128], [1, -0.206, 0.1]], v);
      return [x, y + 9 * x * x * v + 0.006 * v * sin(u * 14), z - 9 * x * x, 1, 0.1 + 0.5 * v];
    }),
  ],
  gold: [],
  rich: 0x40322e,
});

// Women tie it higher and wear the braids in front of the ears.
const hers = (a) => ({
  hair: [
    cap(
      a,
      [
        // It covers the temples and falls behind the ears.
        ball('', 0, 0.054, -0.036, 0.1, 0.114, 0.124),
        ball('', 0, -0.02, -0.078, 0.1, 0.11, 0.06, { k: 0.05 }),
      ],
      { ripple: 0.002, waves: 6, strands, cols: 17 },
    ),
    ...braid(
      [
        [0.055, 0.115, 0.05],
        [0.096, 0.062, 0.062],
        [0.108, -0.02, 0.068],
        [0.11, -0.11, 0.084],
        [0.116, -0.2, 0.1],
        [0.112, -0.29, 0.1],
      ],
      0.019,
    ).flatMap(both),
    lock([[0, 0.13, -0.07], [0, 0.195, -0.095], [0, 0.236, -0.14]], 0.05, 0.044, {
      strands,
      sides: 7,
      steps: 2,
      shape: (t) => 1 - 0.36 * sin(PI * min(1, t * 1.3)),
    }),
    ...plaited(
      [
        [0, 0.215, -0.105], [0, 0.245, -0.17], [0.004, 0.18, -0.245], [0.01, 0.03, -0.276],
        [0.014, -0.14, -0.27], [0.012, -0.3, -0.268],
      ],
      0.058,
      10,
    ),
    bead([0.012, -0.305, -0.268], [0, -1, 0], 0.032, 0.026),
    ...loose([0.012, -0.305, -0.268], 0.18),
    ...mane(
      [[0.07, 0.03, -0.142], [0.09, -0.06, -0.165], [0.11, -0.14, -0.2]],
      [[0.98, 5, 1.1], [0.55, 4, 1, [0.1, 0.9]]],
      0.14,
    ),
    bead([0, 0.165, -0.085], [0, 1, -0.4], 0.042, 0.026),
  ],
  gold: [],
  rich: 0x40322e,
});

const tatters = [
  0.02, 0.17, 0.05, 0.2, 0.0, 0.12, 0.03, 0.22, 0.02, 0.15, 0.05, 0.24, 0.0, 0.13, 0.04, 0.19, 0.06,
];

// ——— The warrior ———
const px = 0.0026; // One pixel of the painted hero on a tall one of ours.
const around = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
// A flat strap along a way over the body. `path` lists [t, u, v] and `at` is trunkAt or a limb's. Its cell
// covers `long` metres and is laid back and forth along it.
function strapped(at, path, wide, lift, region, long, n = 18) {
  const spot = (t) => look(path, t),
    e = 0.004;
  // Even steps along its length.
  const fine = around(90),
    way = [0];
  fine.slice(1).forEach((t, i) => {
    const [p, q] = [fine[i], t].map((k) => at(spot(k)[1], spot(k)[0], lift));
    way.push(way[i] + hypot(...add(q, p, -1)));
  });
  const far = way.at(-1),
    laps = max(1, Math.round(far / long)),
    paced = way.map((d, i) => [d / far, fine[i]]);
  return cast(
    (s, u) => {
      const [t] = look(paced, u),
        [x0, y0] = spot(t),
        [a, b] = [spot(max(0, t - 0.03)), spot(min(1, t + 0.03))];
      const middle = at(y0, x0, lift),
        gu = hypot(...add(at(y0, x0 + e, lift), middle, -1)) / e,
        gv = hypot(...add(at(y0 + e, x0, lift), middle, -1)) / e;
      const [x, y] = [(b[0] - a[0]) * gu, (b[1] - a[1]) * gv],
        k = ((s - 0.5) * wide) / hypot(x, y);
      return at(y0 + (x * k) / gv, x0 - (y * k) / gu, lift);
    },
    {
      rows: [0, 1],
      cols: around(n * laps),
      thick: 0.016,
      region,
      fold: (u) => 1 - abs(1 - ((u * laps) % 2)),
      shut: ['left', 'right'],
    },
  );
}
// A rolled edge of fur around a limb, its tufts pointing along `way`.
function furred(at, v, n, lift, long, up) {
  const line = around(n).map((u) => at(v, u, lift)),
    middle = line.slice(1).reduce((sum, p) => add(sum, p, 1 / n), [0, 0, 0]);
  return fringe(line, (i) => {
    const p = line[Math.floor(i) % n],
      out = unit(add(p, middle, -1));
    return add(up.map((x) => x * long), out, 0.3 * long);
  }, cell('bone-fur'), { ups: (i) => unit(add(line[i], middle, -1)) });
}
// Fur that stands up from a line around the trunk.
const ruff = (line, long) =>
  fringe(line, () => [0, long, 0], cell('bone-fur'), { ups: (i) => unit([line[i][0], 0.2, line[i][2]]) });
// How far down each column of the tabard is torn, in pixels of the picture, from the wearer's right.
const ragged = [
  [1097, 604], [1101, 610], [1106, 590], [1111, 618], [1115, 650], [1120, 628], [1127, 636], [1134, 660],
  [1140, 638], [1146, 622], [1152, 630], [1157, 598], [1164, 596], [1170, 578], [1177, 592],
];
// The belt skull, traced from the painting. Each point has its height above the belt.
const brow = [
  [1138, 283, 10], [1149, 288, 10], [1160, 297, 8], [1168, 308, 6], [1171, 321, 5], [1168, 332, 5],
  [1160, 344, 5], [1158, 360, 4], [1155, 371, 6], [1138, 378, 10], [1122, 371, 6], [1119, 360, 4],
  [1117, 344, 5], [1108, 333, 5], [1104, 322, 5], [1108, 308, 6], [1116, 297, 8], [1127, 288, 10],
];
const carved = [
  [1138, 296, 24], [1124, 303, 21], [1152, 303, 21], [1115, 312, 17], [1161, 312, 17],
  [1123, 317, 11], [1153, 317, 11], [1138, 316, 30], [1131, 325, 30], [1146, 325, 30], [1112, 324, 18],
  [1164, 324, 18], [1138, 333, 33], [1126, 337, 27], [1150, 337, 27], [1138, 350, 27], [1128, 350, 23],
  [1147, 350, 23], [1138, 358, 8], [1127, 360, 8], [1149, 360, 8], [1138, 368, 20], [1127, 367, 14],
  [1149, 367, 14],
];
// Everything on the front of the belt, around the middle of the skull and facing forward.
function beastSkull(size, coarse = false) {
  const trace = tracing([1098, 279, 80, 100], cell('bone-skull'), [1138, 334], size, true),
    at = ([x, y, z]) => trace.at(x, y, z);
  const skull = relief(trace, brow, carved);
  const tusk = cord(
    curve([[1111, 331, 14], [1108, 350, 24], [1112, 370, 30], [1122, 388, 32]].map(at), coarse ? 1 : 2),
    (t) => size * (9.5 * (1 - 0.9 * t ** 1.6)),
    { sides: coarse ? 4 : 6, region: cell('bone-tusk') },
  );
  const { horn: spire, collar } = horn(
    [[1094, 326, 10], [1079, 308, 17], ...(coarse ? [] : [[1079, 294, 20]]), [1091, 270, 24]].map(at),
    11 * size,
    { sides: coarse ? 4 : 6, region: cell('bone-horn'), socket: cell('bone-socket') },
  );
  const crest = cast(
    (s, u) => {
      const c = 2 * u - 1;
      return at([1138 + 41 * c, 262 + 15 * s + 20 * abs(c), 8 + 8 * (1 - abs(c))]);
    },
    { rows: [0, 1], cols: [0, 0.25, 0.5, 0.75, 1], thick: 0.022, region: cell('bone-crest') },
  );
  const boss = plaque(
    [[0, 19], [15, 6], [12, -10], [0, -19], [-13, -9], [-15, 6]].map(([x, y]) => [x * size, y * size]),
    0.026,
    { bevel: 0.3, region: cell('bone-boss') },
  ).translate(...at([1080, 357, 0]));
  return { bone: [skull, ...both(tusk), ...both(spire)], iron: [crest, ...both(collar), ...both(boss)] };
}

// Hunters wear what warriors forge as boiled leather, bordered with the same bare iron.
const tan = 0x6b4a34,
  sole = 0x5f4c40;
const craft = ({ kit, hunts, dress }, slot) => [hunts ? tan : ore(kit), dress(slot)];
// Iron stays iron however fine the gear is, and a cleric's is gilded.
const ore = (kit) => (!heroic(kit) ? kit.alloy : kit.job === 3 ? stuff.gold : iron);
const violet = 0x43305c,
  ivory = 0xbfae8e;
const field = (job) => (job === 3 ? ivory : violet);
const glow = paint('glow');
// Stones tell how fine a piece of gear is: amber on common gear, and then green, blue and purple.
const stones = { verdant: 0x3fae62, sapphire: 0x4688f0, amethyst: 0xa352f0 };
const stone = (kit, slot) => stones[kit.trim(slot)] ?? 0xd07a2c;
// Needlework is gold however fine the gear is.
const gilt = () => paint('dress', 'gold');

// Warriors and hunters.
// Women wear a studded collar, which joins the neck to the chest.
function choke({ p, kit, j, g, weights, piece, put, dress }) {
  const choker = piece('bone-choker', () =>
    cast(
      (s, u) => {
        const turn = u * 2 * PI,
          r = 1.4 * g.neck + 0.012 + 0.012 * s;
        return [
          -sin(turn) * r,
          j.neck[1] + lerp(0.052, 0, s) + 0.03 * cos(turn),
          j.neck[2] - 0.016 - cos(turn) * r * 1.04,
        ];
      },
      {
        rows: [0, 1],
        cols: around(12),
        thick: 0.014,
        region: cell('bone-strap'),
        shut: ['left', 'right'],
      },
    ),
  );
  p.pin(weights.head);
  p.accent(ore(kit));
  put(choker, stuff.leather, dress(0));
}

// An orc carries his head in front of his chest, with the jaw lower than the neck. So the line between them
// leans: the jaw goes with the head, and the nape and the ends of the braids stay with the chest.
const jawed = ({ neck }) => (x, y, z) => {
  const at = y - neck[1] + 0.8 * (z - neck[2]),
    head = ease(0, 0.1, at),
    chest = 1 - ease(-0.1, 0, at);
  return bind([[bones.head, head], [bones.neck, 1 - head - chest], [bones.chest, chest]]);
};
// An iron band around the brow, with a peak in front.
const circlet = () =>
  cast(
    (s, u) => {
      const turn = u * 2 * PI,
        peak = max(0, -cos(turn)) ** 8;
      return [
        -sin(turn) * (0.102 + 0.006 * s),
        lerp(0.106 + 0.03 * peak, 0.066 - 0.012 * peak, s),
        -0.028 - cos(turn) * (0.14 + 0.006 * s),
      ];
    },
    { rows: [0, 1], cols: around(16), thick: 0.012, region: cell('bone-rim'), shut: ['left', 'right'] },
  );
// The bare trunk under everything they wear.
const bared = ({ p, kit, a, woman, weights, piece, put, dress }) => {
  const body = piece('bone-body', () =>
    bodice(
      a,
      [0, 0.08, 0.17, 0.26, 0.35, 0.44, 0.52, 0.61, 0.8, 1].map((v) => ({
        v,
        // It ends inside the neck.
        lift: v > 0.7 ? -0.01 : v ? 0.001 : -0.05,
        paint: () => v / 0.66,
        // He leans over his belly, which needs light of its own. Hair shades his nape.
        tone: (u) =>
          (woman || v > 0.05 ? 1 : 0.62) + 0.6 * max(0, -cos(u * 2 * PI)) * peak(v / 0.9, 0.6),
      })),
      20,
      cell('bone-chest'),
    ),
  );
  p.pin(weights.trunk);
  p.accent(stuff.hide);
  put(body, kit.skin, dress(0));
};
const savage = {
  // Bare skin, bound by a studded strap.
  trunk(fit) {
    const { p, kit, a, woman, piece, put, dress, trunkAt } = fit;
    const { strap, side, top, trim } = piece('bone-trunk', () => ({
      strap: strapped(
        trunkAt,
        [
          [0, 0.68, 0.14], [0.12, 0.585, 0.26], [0.24, 0.47, 0.4], [0.36, 0.35, 0.53], [0.48, 0.22, 0.6],
          [0.6, 0.08, 0.57], [0.74, -0.08, 0.42], [0.87, -0.2, 0.24], [1, -0.32, 0.14],
        ],
        0.14,
        0.05,
        cell('bone-strap'),
        0.72,
        10,
      ),
      // A second one comes over the other shoulder and runs down his ribs.
      side: strapped(
        trunkAt,
        [[0, 0.62, 0.04], [0.3, 0.665, 0.18], [0.6, 0.71, 0.34], [1, 0.75, 0.56]],
        0.11,
        0.024,
        cell('bone-strap'),
        0.72,
        8,
      ),
      ...(woman && {
        top: bodice(
          a,
          [[0.25, 0], [0.26, 0.022], [0.35, 0.03], [0.45, 0.028], [0.6, 0.02]].map(([v, lift]) => ({
            v: (u) => v - 0.04 * cos(u * 4 * PI) * fade(0.25, 0.5, v),
            lift,
            paint: () => (v - 0.25) / 0.35,
          })),
          16,
          cell('bone-bodice'),
        ),
        trim: ruff(around(16).map((u) => trunkAt(0.25 - 0.04 * cos(u * 4 * PI), u, 0.022)), 0.045),
      }),
    }));
    bared(fit);
    p.accent(stuff.leather);
    if (woman) {
      put(top, ...craft(fit, 0));
      put(trim, stuff.hide, dress(0));
    }
    p.accent(ore(kit));
    if (!woman) put(side, stuff.leather, dress(0));
    put(strap, stuff.leather, dress(0));
    if (woman) choke(fit);
  },
  // A blood-red scarf, torn along its lower edge and longest on the weapon side.
  collar({ p, hunts, woman, weights, piece, put, dress, trunkAt }) {
    if (hunts) {
      // Hunters wrap their neck in fur. It dips in front, below his heavy jaw or her collar.
      const dip = woman ? 0.14 : 0.18;
      const pelt = piece('bone-ruff', () =>
        shag(
          (v, u) => trunkAt(v + dip * max(0, -cos(u * 2 * PI)) ** 0.6, u, 0.03 + 0.02 * (1 - v / 0.14)),
          [[0.13, 17], [0.07, 14], [0.01, 11]],
          { region: cell('bone-fur'), long: woman ? 0.13 : 0.17, rise: 0.3, seed: 2, step: 0.03 },
        ),
      );
      p.pin(weights.trunk);
      put(pelt, wolf, dress(0));
      return;
    }
    const n = 32,
      folded = [
        [0, -0.03], [0.06, 0.038], [0.22, 0.054], [0.36, 0.032], [0.56, 0.05], [0.78, 0.028], [1, 0.03],
      ],
      hem = [
        [0, 0.18], [0.2, 0.18], [0.32, 0.22], [0.42, 0.37], [0.5, 0.26], [0.6, 0.23], [0.75, 0.18], [1, 0.18],
      ],
      front = (u) => max(0, -cos(u * 2 * PI)),
      under = (s) => (woman ? 0.05 * min(1, 2 * s) : 0);
    // It lies in two thick folds. A second layer in their shade closes the gaps along the torn edge.
    const scarf = piece('bone-scarf', () => [
      weave(6, n, (_, u, r, c) => {
        const [s, lift] = folded[r],
          [low] = look(hem, u),
          torn = c % n ? 0.085 * (shreds[(c * 5) % 13] - 0.55) * (0.5 + front(u)) : 0,
          v = lerp(0.02 + 0.125 * front(u) ** 0.7, low + torn * s ** 3, s),
          roll = r && r < 6 ? 0.009 * sin(u * 26 + r * 2.4) : 0;
        return {
          p: trunkAt(v, u, lift + roll + under(s)),
          t: within(cell('bone-scarf'), u, s),
          s: 0.94 + 0.35 * front(u) - 0.12 * s,
        };
      }),
      weave(1, 16, (s, x, r, c) => {
        const u = lerp(0.29, 0.71, x),
          [low] = look(hem, u);
        return {
          p: trunkAt(low + (s ? 0.05 + 0.06 * (shreds[(c * 7) % 13] - 0.5) : -0.08), u, 0.016 + under(1)),
          t: within(cell('bone-scarf'), u, 0.62 + 0.38 * s),
          s: 0.5 + 0.12 * s,
        };
      }),
    ]);
    p.pin(weights.trunk);
    for (const layer of scarf) put(layer, blood, dress(0));
  },
  trousers({ p, kit, a, hunts, piece, pair, dress }) {
    p.accent(hunts ? stuff.leather : stuff.hide);
    const legs = piece('bone-legs', () =>
      legging(
        a,
        [-0.1, 0.16, 0.36, 0.56, 0.8, 1.06, 1.38].map((v) => ({
          v,
          lift: 0.001,
          paint: (_, t) => (t + 0.1) / 1.48,
        })),
        12,
        cell('bone-thigh'),
      ),
    );
    pair(legs, kit.skin, dress(7), 'leg');
  },
  boots(fit) {
    const { p, kit, a, hunts, robed, piece, pair, dress, legAt, j } = fit,
      made = craft(fit, 1);
    const parts = piece('bone-boots', () => {
      const cop = cast(
        (s, u) => {
          const c = 2 * u - 1;
          return legAt(
            lerp(0.56 + 0.12 * abs(c), 0.94, s),
            0.25 + 0.23 * c,
            0.03 + 0.03 * (1 - abs(c)) + 0.016 * (1 - s),
          );
        },
        {
          rows: [0, 1],
          cols: [0, 0.25, 0.5, 0.75, 1],
          lip: 0.012,
          band: [0.3, 0, 0, 0],
          thick: 0.024,
          region: cell('bone-cop'),
          turned: true,
          shut: ['bottom'],
        },
      );
      // A peak above, pinched sides and an arch below.
      const knee = cast(
        (s, u) => {
          const c = 2 * u - 1,
            [wide, lift] = look(
              [[0, 1, 0.066], [0.17, 0.98, 0.058], [0.5, 0.86, 0.048], [0.82, 0.92, 0.056], [1, 1.02, 0.078]],
              s,
            );
          return legAt(
            lerp(0.68 + 0.4 * abs(c) ** 0.9, 1.3 + 0.28 * abs(c) ** 1.1, s),
            0.25 + 0.245 * c * wide,
            lift + 0.046 * (1 - abs(c)),
          );
        },
        {
          rows: [0, 0.5, 1],
          cols: [0, 0.25, 0.5, 0.75, 1],
          lip: 0.014,
          band: [0.16, 0.1, 0.18, 0.1],
          thick: 0.036,
          region: cell('bone-knee'),
          turned: true,
        },
      );
      // Bands step down the shin, each out from under the last, and the lowest flares over the boot.
      const lame = (from, to, lift, flare, region, border) =>
        cast(
          (s, u) => {
            const front = max(0, sin(u * 2 * PI));
            return legAt(
              lerp(from, to, s) - 0.08 * front ** 2,
              u,
              lift + flare * s * (1 + 0.35 * abs(cos(u * 2 * PI))) + 0.022 * front ** 6,
            );
          },
          {
            rows: [0, 1],
            cols: around(12),
            lip: 0.01,
            band: [0, 0, border, 0],
            thick: 0.022,
            region: cell(region),
            fold: (u) => (u + 0.25) % 1.0001,
            shut: ['left', 'right', 'top'],
          },
        );
      const { upper, sole } = footwear(a, 'leather', {
        toe: 0.34,
        bulk: 1.04,
        tall: 1.2,
        skin: 'bone-boot',
        tread: 'bone-sole',
        sole: 0.062,
      });
      const [half, long] = a.girth.foot,
        [ax, ay, az] = j.foot,
        [ahead, side] = [
          [sin(0.34), cos(0.34)],
          [cos(0.34), -sin(0.34)],
        ];
      // A round cap of iron over the toes. Two cones stand behind its rim.
      const toes = (s, u) => {
        const [along, wide, high] = look(
            [
              [-0.6, 0.18, 1.1, 1.36], [0, 0.34, 1.32, 1.22], [0.3, 0.45, 1.38, 1.18], [0.6, 0.6, 1.28, 1.04],
              [0.82, 0.71, 0.98, 0.8], [0.94, 0.76, 0.66, 0.58], [1, 0.77, 0.6, 0.4],
            ],
            s,
          ),
          turn = (u - 0.5) * PI,
          x = wide * half * sin(turn) * 1.02,
          y = 0.05 + (high * ay - 0.05) * cos(turn) ** 0.46;
        return [ax + ahead[0] * along * long + side[0] * x, y, az + ahead[1] * along * long + side[1] * x];
      };
      const cap = cast(toes, {
        rows: [0, 0.45, 0.65, 0.82, 0.94, 1],
        cols: around(10),
        lip: 0.016,
        band: [0.25, 0, 0, 0],
        thick: 0.03,
        region: cell('bone-toe'),
        shut: ['left', 'right', 'bottom'],
      });
      // An iron welt runs around the cap along the ground, in line with the sole.
      const [left, right] = [0, 1].map((u) => [0, 0.4, 0.66, 0.86, 1].map((v) => toes(v, u))),
        tip = add(mix(left[4], right[4], 0.5), [ahead[0], 0, ahead[1]], 0.05 * long),
        trail = [...left, tip, ...right.reverse()],
        far = [0];
      trail.slice(1).forEach(([x, , z], i) => far.push(far[i] + hypot(x - trail[i][0], z - trail[i][2])));
      const welt = cast(
        (s, u) => {
          const [x, , z] = trail[Math.round(u * 10)],
            out = 1.065 + 0.03 * sin(PI * s);
          return [lerp(ax, x, out), lerp(0.078, 0.004, s), lerp(az, z, out)];
        },
        {
          rows: [0, 1],
          cols: around(10),
          lip: 0.008,
          thick: 0.022,
          region: part('bone-sole', 0.1, 0.26, 0.7, 0.44),
          fold: (u) => far[Math.round(u * 10)] / far[10],
          shut: ['left', 'right', 'bottom'],
        },
      );
      const cones = [0.36, 0.64].map((u) => {
        const root = toes(0.02, u);
        return cord(
          [0, 0.5, 1].map((t) => add(root, [0.24 * (u - 0.5) * t, 0.15 * t - 0.012, 0.03 * t])),
          (t) => 0.05 * (1.02 - t),
          { sides: 8, region: cell('bone-spike'), caps: false },
        );
      });
      return {
        cop,
        knee,
        lames: [
          lame(1.24, 1.52, 0.036, 0.012, 'bone-lames', 0.43),
          lame(1.43, 1.71, 0.04, 0.016, 'bone-lames', 0.43),
          lame(1.62, 1.92, 0.046, 0.046, 'bone-anklet', 0.72),
        ],
        upper,
        sole,
        cap: [cap, ...cones],
        welt,
        // Fur shows behind the knee, where the plates are strapped on.
        cuff: furred(legAt, 1.3, 11, 0.06, 0.15, [0, -1, 0]),
      };
    });
    pair(parts.upper, stuff.leather, dress(1), 'leg');
    pair([parts.sole, parts.welt], sole, dress(1), 'leg');
    // A robe hides the rest.
    if (robed) return;
    p.accent(ore(kit));
    pair([...parts.lames, ...parts.cap], ...made, 'leg');
    pair(parts.knee, ...made, bones.shin.map((b) => [b, 1]));
    pair(parts.cop, ...made, bones.leg.map((leg, k) => [leg, 0.6, bones.shin[k], 0.4]));
    if (hunts) pair(parts.cuff, stuff.hide, dress(1), 'leg');
  },
  sleeves({ p, kit, a, hunts, weights, piece, put, pair, dress, armAt }) {
    const { arm, armlet } = piece('bone-arms', () => ({
      arm: sleeve(
        a,
        [-0.7, -0.32, 0, 0.3, 0.62, 0.88, 1.04, 1.26].map((v) => ({
          v,
          lift: v < -0.5 ? -0.03 : v < -0.25 ? -0.012 : 0.001,
          paint: (_, t) => (t + 0.7) / 1.96,
        })),
        12,
        cell('bone-arm'),
      ),
      armlet: cast((s, u) => armAt(0.56 + 0.15 * s, u, 0.014), {
        rows: [0, 1],
        cols: around(10),
        thick: 0.016,
        region: cell('bone-armlet'),
        shut: ['left', 'right'],
      }),
    }));
    p.accent(hunts ? stuff.hide : blood);
    pair(arm, kit.skin, dress(0), 'arm');
    // One strap, on the shield arm.
    p.pin(weights.arm[1]);
    put(armlet, stuff.leather, dress(0));
  },
  bracers(fit) {
    const { p, kit, j, hunts, robed, piece, pair, dress, armAt } = fit,
      made = robed ? [iron, dress(6)] : craft(fit, 6);
    const parts = piece('bone-bracers', () => {
      const wrap = cast(
        (s, u) => armAt(lerp(1.14, 1.96, s), u, look([[0, 0.05], [0.4, 0.026], [1, 0.03]], s)[0]),
        {
          rows: [0, 0.4, 1],
          cols: around(12),
          thick: 0.02,
          region: cell('bone-wrap'),
          shut: ['left', 'right', 'top'],
        },
      );
      const plate = cast(
        (s, u) => {
          const c = abs(2 * u - 1);
          return armAt(
            lerp(1.06 + 0.12 * c, 1.88 - 0.05 * c, s),
            lerp(0.2, 0.8, u),
            look([[0, 0.092], [0.3, 0.066], [0.8, 0.05], [1, 0.076]], s)[0] + 0.014 * (1 - c),
          );
        },
        {
          rows: [0, 0.3, 0.6, 1],
          cols: [0, 0.3, 0.5, 0.7, 1],
          lip: 0.012,
          band: [0.1, 0.1, 0.12, 0.1],
          thick: 0.034,
          region: cell('bone-guard'),
        },
      );
      const spikes = [
        [1.32, 0.5],
        [1.62, 0.5],
      ].map(([v, u]) =>
        horn([0.07, 0.14, 0.2].map((lift, i) => add(armAt(v, u, lift), [0, 0.016 * i * i, 0])), 0.036, {
          sides: 5,
          region: cell('bone-horn'),
          socket: cell('bone-socket'),
        }),
      );
      return {
        wrap,
        plate,
        fur: furred(armAt, 1.14, 12, 0.056, 0.1, unit(add(j.arm, j.fore, -1))),
        horns: spikes.map(({ horn }) => horn),
        sockets: spikes.map(({ collar }) => collar),
      };
    });
    pair(parts.fur, stuff.hide, dress(6), 'arm');
    pair(parts.wrap, stuff.leather, dress(6), 'arm');
    p.accent(ore(kit));
    pair(parts.plate, ...made, 'arm');
    if (hunts || robed) return;
    pair(parts.sockets, ...made, 'arm');
    pair(parts.horns, stuff.fur, dress(6), 'arm');
  },
  hands(fit) {
    const { p, kit, a, robed, piece, put, pair, dress } = fit;
    const { fists, guard } = piece('bone-fists', () => {
      const { at } = handFrame(a);
      return {
        fists: [1, 0.34].map((curl) => hand(a, curl, cell('bone-fist'), { bulk: 1.04, knuckles: true })),
        guard: cast(
          (s, u) => {
            const c = 2 * u - 1;
            return at([
              0.05 - 0.028 * c * c + 0.006 * s,
              lerp(-0.045, 0.066 + 0.02 * c, s),
              0.058 * c * (1 - 0.12 * s),
            ]);
          },
          {
            rows: [0, 0.5, 1],
            cols: [0, 0.3, 0.7, 1],
            thick: 0.018,
            region: cell('bone-hand'),
            turned: true,
          },
        ),
      };
    });
    for (const k of [0, 1]) {
      p.pin([bones.hand[k], 1]);
      // The weapon hand is always closed.
      for (const part of fists[k === 0 && kit.armed ? 0 : 1])
        put(k ? part : reflect(part), kit.skin, dress(6));
    }
    p.accent(ore(kit));
    if (!robed) pair(guard, ...craft(fit, 6), bones.hand.map((b) => [b, 1]));
  },
  tabard({ p, kit, a, g, hip, top, hw, hd, hz, piece, put, dress }) {
    const from = 379,
      size = (0.8 * hip) / 285,
      half = (t) => lerp(0.76, 0.86, t) * hw;
    // Where the cloth hangs at `t` of its longest way down.
    const fall = (back) => (t) => {
      const y = top - (back ? 0.92 : 1) * 285 * size * t,
        s = back ? -1 : 1;
      const out = max(
        lerp(hd + 0.045, hd + 0.13 + g.thigh * 0.3, ease(0, 0.4, t)),
        s * a.torso.leave([0, max(y, hip), hz], [0, 0, s], 0.05 + 0.03 * ease(0.1, 0.3, t)),
      );
      return [y, hz + s * out];
    };
    const falls = [fall(0), fall(1)];
    const flaps = piece('bone-tabard', () =>
      falls.map((fall, back) =>
        panel(back ? 5 : 7, ragged.length - 1, cell('bone-tabard'), (_, v, r, c) => {
          const [x, low] = ragged[c],
            u = (x - 1137) / 40.5,
            t = ((low - from) / 285) * v,
            s = back ? -1 : 1,
            [y, z] = fall(t),
            wave = 0.35 * sin(u * 7) + 0.65 * cos(u * 4.4);
          return [
            s * u * half(t),
            y,
            z + s * (0.022 * t * wave - 0.03 * u * u),
            1 - 0.1 * t + 0.16 * t * wave,
            t,
          ];
        }),
      ),
    );
    kit.hung = pattern(a, { flaps: falls, wide: half(0.6), cop: 0.12, plate: 0.05 });
    p.accent(stuff.gold);
    flaps.forEach((flap, back) => {
      const low = falls[back](1)[0];
      p.pin((x, y) => bind(flapPins((top - y) / (top - low), back)));
      put(flap, blood, dress(7));
    });
  },
  // Plates hang from the belt and overlap like tiles: three in front of the thigh, each broader than the
  // last, and two over the hip. Ragged hide shows below them, and a red cloth falls between them on the
  // weapon side.
  hips(fit) {
    const { p, j, g, top, hw, hd, hz, hunts, weights, piece, put, pair, dress, legAt } = fit;
    const parts = piece('bone-hips', () => {
      const low = lerp(j.leg[1], j.shin[1], 0.5),
        tall = top - low,
        out = legAt(0.45, 0.5, 0.06)[0],
        ahead = legAt(0.45, 0.25, 0.08)[2] - hz;
      // Around the hips: `turn` in degrees from the front past the side to the back, `t` down to mid thigh.
      const place = (t, turn, lift = 0) => {
        const a = turn * degrees,
          k = ease(-0.15, 0.75, t),
          behind = max(0, -cos(a));
        return [
          sin(a) ** 0.9 * (lerp(hw + 0.02, out, k) + lift),
          top - tall * t,
          hz + sign(cos(a)) * abs(cos(a)) ** 0.7 * (lerp(hd + 0.03, ahead, k) + lift) * (1 - 0.12 * behind),
        ];
      };
      const front = [
        [-0.06, 0.46, [15, 60], 0.05, 0],
        [0.26, 0.76, [16, 68], 0.044, 1],
        [0.56, 1.06, [18, 76], 0.05, 0],
      ].map(([from, to, [near, far], lift, kind]) =>
        cast(
          (s, u) => place(
            lerp(from, to, s) + 0.05 * (1 - u) * s,
            lerp(near + 6 * (1 - s), far, u),
            lift + 0.014 * s + 0.016 * sin(PI * u),
          ),
          {
            rows: [0, 1],
            cols: [0, 0.4, 0.7, 1],
            lip: 0.013,
            band: [0, 0, 0.34, 0.15],
            thick: 0.03,
            region: cell('bone-tasset-' + kind),
            shut: ['top'],
          },
        ),
      );
      const side = [
        [0.3, 0.86, [70, 158], 0.075],
        [-0.08, 0.5, [64, 166], 0.1],
      ].map(([from, to, [near, far], lift]) =>
        cast(
          (s, u) => {
            const bow = sin(PI * u);
            return place(
              lerp(from + 0.05 * (1 - bow), to + 0.07 * bow, s),
              lerp(near + 8 * s, far - 6 * s, u),
              lift + 0.055 * s + 0.02 * bow,
            );
          },
          {
            rows: [0, 0.5, 1],
            cols: [0, 0.33, 0.66, 1],
            lip: 0.014,
            band: [0.17, 0.12, 0.2, 0.14],
            thick: 0.034,
            region: cell('bone-hip'),
          },
        ),
      );
      // Ragged hide, longest beside the tabard.
      const rim = (t, near, far, lift, n = 8) =>
        around(n).map((u) => place(typeof t === 'function' ? t(u) : t, lerp(near, far, u), lift));
      const hide = [
        tearing(rim(0.86, 16, 172, 0.012, 14), () => [0, -0.13, 0], cell('bone-shred'), { steps: 18 }),
        tearing(rim(0.05, 11, 25, 0.01, 2), (t, wave) => [0.02, -1.24 * tall, 0.05 + 0.01 * wave],
          cell('bone-shred'), { steps: 3, seed: 2 }),
      ];
      // The cloth is caught under the belt, pulled over the hip, and hangs free behind the leg.
      const cloth = panel(7, 8, cell('bone-rag'), (x, v, r, c) => {
        const across = c / 8 - 0.5,
          torn = r === 7 ? 0.2 * shreds[(c * 3) % 13] : 0,
          t = lerp(-0.02, 1.42 + torn, v),
          turn = lerp(34, 112, ease(-0.1, 0.8, v)) + across * lerp(26, 44, v),
          edge = across < 0 && r && r < 7 ? 5 * (r % 2) : 0,
          fold = sin(c * 2.2 + r * 0.5);
        return [
          ...place(t - 0.16 * across * v, turn + edge, 0.108 - 0.02 * v + 0.012 * fold),
          0.95 + 0.14 * fold,
          0.1 + 0.9 * v,
        ];
      });
      return { front, side, hide, cloth };
    });
    const seat = [0, 1].map((k) => [bones.hips, 0.45, bones.leg[k], 0.55]);
    pair(parts.hide, stuff.hide, dress(7), 'leg');
    p.accent(ore(fit.kit));
    pair([...parts.front, ...parts.side], ...craft(fit, 7), seat);
    p.pin((x, y, z) => {
      const loose = 0.5 * fade(g.thigh + j.shin[1], top, y);
      return bind([[bones.hips, 0.45 + 0.1 * loose], [bones.leg[0], 0.55 - 0.1 * loose]]);
    });
    put(reflect(parts.cloth), hunts ? 0x5a4431 : blood, dress(7));
  },
  belt(fit) {
    const { p, kit, a, job, woman, weights, piece, put, dress, trunkAt } = fit;
    const parts = piece('bone-belt', () => {
      const band = bodice(
        a,
        [
          [0.55, 0.01, 0], [0.575, 0.042, 0.04], [0.655, 0.036, 0.41], [0.658, 0.062, 0.44],
          [0.765, 0.066, 0.94],
          [0.775, 0.02, 1],
        ].map(([v, lift, t]) => ({ v, lift, paint: () => t })),
        20,
        cell('bone-belt'),
      );
      const { bone, iron } = beastSkull(px * 1.24);
      const place = (part) => mount(part, trunkAt, 0.69, 0.5, 0.05);
      const line = around(16).map((u) => trunkAt(0.57, u, 0.036));
      return {
        band,
        bone: bone.map(place),
        iron: iron.map(place),
        disc: place(plaque(disc(0.1, 12), 0.04, { bevel: 0.2, region: cell('bone-disc-sun') })),
        fur: ruff(line, 0.055),
      };
    });
    p.pin(weights.trunk);
    p.accent(stuff.leather);
    put(parts.fur, stuff.hide, dress(0));
    put(parts.band, ...craft(fit, 0));
    const [x, y, z] = trunkAt(0.665, 0.5, 0);
    p.pin(weights.trunk(x, y, z));
    // Clerics carry the sun on their belt, and all others the skull of a beast.
    if (job === 3) {
      p.accent(stone(kit, 0));
      put(parts.disc, ore(kit), gilt());
    }
    // The bodice of a woman leaves no room for the crest above it.
    for (const part of parts.iron.slice(job === 3 ? 3 : +woman)) put(part, ore(kit), dress(0));
    if (job !== 3) for (const part of parts.bone) put(part, stuff.fur, dress(0));
  },
  cloak({ p, kit, a, j, job, weights, hip, piece, put, dress }) {
    const cape = piece('bone-cloak', () => {
      const [, nape] = j.cape,
        wide = j.arm[0],
        n = 16,
        back = (y) => -a.torso.leave([0, y, j.chest[2]], [0, 0, -1], 0.05) + j.chest[2],
        fall = [];
      return panel(9, n, cell('bone-cloak'), (u, v, r, c) => {
        const [half] = look([[0, 0.5], [0.12, 0.84], [0.4, 0.98], [0.7, 1.16], [1, 1.36]], v),
          fold = 1 - 2 * abs(sin(u * PI * 2.32 + 0.35)) ** 0.75,
          // It lies flat where the skull is, so that no fold bends it.
          flat = ease(0.62, 0.86, abs(u) + 0.9 * ease(0.62, 0.9, v)),
          deep = (0.012 + 0.066 * ease(0.2, 1, v)) * lerp(0.16, 1, flat),
          y =
            lerp(nape + 0.015 - 0.05 * u * u, 0.1, v ** 0.92) + tatters[c] * hip * 1.25 * ease(0.74, 1, v);
        fall[r] = min(fall[r - 1] ?? 1, back(max(y, hip)));
        return [
          -u * half * wide - 0.3 * deep * cos(u * PI * 4.64 + 0.7),
          y,
          fall[r] - 0.02 - 0.14 * v ** 2 + 0.12 * u * u * (1 - 0.5 * v) - deep * (0.5 + 0.5 * fold),
          0.8 + 0.32 * fold * ease(0, 0.35, v),
        ];
      });
    });
    p.pin(weights.cape);
    p.accent(stuff.gold);
    put(cape, [blood, 0x5a4431, violet, blood][job], dress(9));
  },
  // Arrows in a case of burnt leather, with fur around its mouth.
  quiver({ p, a, j, rib, hip, piece, put, dress }) {
    const parts = piece('bone-quiver', () => {
      const size = hip / 1.06,
        from = [0, rib - 0.02, j.chest[2]],
        back = from[2] - a.torso.leave(from, [0, 0, -1], 0.03);
      const set = (part) =>
        part
          .scale(size, size, size)
          .rotateZ(-0.52)
          .rotateX(-0.12)
          .translate(-j.arm[0] * 0.18, rib - 0.2 * size, back - 0.1 * size);
      const rim = around(8).map((u) => [0.092 * sin(u * 2 * PI), 0.47, 0.092 * cos(u * 2 * PI)]);
      const shafts = [[-0.04, 0.01, 0.12], [0.03, 0.034, 0.16], [0.01, -0.04, 0.09], [0.05, -0.02, 0.13]];
      return {
        hide: [
          set(
            cord([[0, -0.08, 0], [0, 0.1, 0.004], [0, 0.3, 0.004], [0, 0.48, 0]], (s) => 0.066 + 0.026 * s, {
              sides: 8,
              region: cell('bone-tooled'),
            }),
          ),
        ],
        fur: [
          set(
            fringe(
              rim,
              () => [0, -0.13, 0],
              cell('bone-fur'),
              { ups: (i) => unit([rim[i][0], 0, rim[i][2]]) },
            ),
          ),
        ],
        rings: [0.46, 0.02].map((y) =>
          set(ring([0, y, 0], [0, 1, 0], 0.076 + 0.02 * (y > 0.1), 0.03, { region: cell('bone-socket') })),
        ),
        vanes: shafts.flatMap(([x, z, y]) =>
          [0, 1].map((n) =>
            set(
              blade(
                [[0.09, 0, 0], [0.05, 0.028, 0.003], [-0.06, 0.028, 0.003], [-0.1, 0.004, 0.003]],
                cell('bone-rag'),
              )
                .rotateY(n * 1.57 + x * 9)
                .translate(x, 0.5 + y, z),
            ),
          ),
        ),
      };
    });
    p.pin([bones.chest, 1]);
    for (const part of parts.hide) put(part, tan, dress(4));
    for (const part of parts.fur) put(part, stuff.hide, dress(4));
    for (const part of parts.rings) put(part, stuff.iron, dress(4));
    parts.vanes.forEach((vane, i) => put(vane, i % 4 < 2 ? blood : stuff.fur, dress(4)));
  },
  // Better hoods, helms and crowns keep the topknot free and carry horns.
  head(fit) {
    const { p, kit, a, j, job, grade, weights, piece, dress } = fit,
      rank = grade[3],
      helmed = kit.hat === 'helm',
      hooded = kit.hat === 'hood';
    outfit.head({
      ...fit,
      kit: { ...kit, hat: '' },
      weights: { ...weights, head: jawed(j) },
    });
    if (!kit.hat) return;
    const { at, size } = seat(a),
      place = (part, color, tile) => p(part, color, ...at, ...size, 0, 0, 0, tile);
    const parts = piece('bone-hat' + [job, rank], () => {
      const grown = 0.8 + 0.12 * rank,
        root = helmed || hooded ? [0.098, 0.1, 0.01] : [0.1, 0.12, 0.0];
      const bow = [[0, 0, 0], [0.05, 0.03, 0], [0.105, 0.09, 0.02], [0.1, 0.19, 0.05]];
      const tip = horn(bow.map((d) => add(root, d, grown)), 0.034, {
        region: cell('bone-horn'),
        socket: cell('bone-socket'),
      });
      const { bone, iron } = beastSkull(0.00125, true),
        brow = (g) => g.rotateX(-0.3).translate(0, 0.106, helmed ? 0.112 : 0.118);
      const n = 5 + 2 * (rank > 1);
      return {
        tusk: [...both(tip.horn), ...(job < 2 ? bone.map(brow) : [])],
        cast: [
          ...both(tip.collar),
          ...(job < 2 ? iron.slice(1, 3).map(brow) : []),
          ...(helmed ? helm(a) : []),
          ...(job > 1 ? [circlet()] : []),
          // The sun rises over the brow of a cleric.
          ...(job === 3
            ? Array.from({ length: n }, (_, i) => {
                const turn = lerp(-1, 1, i / (n - 1)),
                  way = [sin(turn), cos(turn), -0.15];
                return quill(
                  add([0, 0.09, 0.09], way, 0.05),
                  add([0, 0.09, 0.09], way, i % 2 ? 0.14 : 0.19 + 0.015 * rank),
                  0.018,
                  [0, 0.15, 1],
                  cell('bone-spike'),
                  0.25,
                );
              })
            : []),
        ],
        pelt: hooded ? hood(a) : [],
        // Crystals grow from the brow of a mage.
        stone: job === 2
          ? [-2, -1, 0, 1, 2].map((i) => {
              const root = [0.03 * i, 0.1, 0.108 - 0.006 * i * i],
                tip = add(root, [0.014 * i, 0.09 - 0.017 * abs(i), 0.012]);
              return crystal([root, tip], 0.015 - 0.002 * abs(i));
            })
          : [],
      };
    });
    for (const part of parts.tusk) place(part, stuff.fur, dress(3));
    for (const part of parts.cast) place(part, ore(kit), dress(3));
    for (const part of parts.pelt) place(part, stuff.hide, dress(3));
    for (const part of parts.stone) place(part, stone(kit, 3), dress(3));
  },
};
const scalp = [
  ball('', 0, 0.062, -0.028, 0.092, 0.116, 0.134),
  ball('', 0, 0.02, -0.075, 0.1, 0.1, 0.078, { k: 0.05 }),
];
// The pelt of a beast, drawn over the head from the brow to the neck.
function hood(a) {
  const around = (from, to, n, y, wide) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const turn = lerp(from, to, i / n) * 2 * PI;
      return [0.12 * wide * sin(turn), y - 0.02 * cos(turn), 0.15 * wide * cos(turn) - 0.024];
    });
  return [
    cap(a, scalp, { ripple: 0.006, strands: 'bone-pelt', cols: 14 }),
    ruff(around(-0.14, 0.14, 5, 0.1, 1), -0.05),
    ruff(around(0.24, 0.76, 9, 0.08, 1.02), -0.2),
    ruff(around(0.28, 0.72, 8, 0.0, 1.06), -0.2),
  ];
}
// A cap of dark iron with a band around the brow and a plate over each cheek.
function helm(a) {
  const cheek = cast(
    (s, u) => {
      const x = lerp(0.118, 0.1 - 0.012 * u, s);
      return [x, lerp(0.05, -0.12 + 0.05 * (1 - u), s), lerp(-0.03, 0.062, u) + 0.012 * s];
    },
    {
      rows: [0, 0.6, 1],
      cols: [0, 0.5, 1],
      thick: 0.012,
      region: cell('bone-hand'),
      turned: true,
    },
  );
  const band = cast(
    (s, u) => {
      const turn = u * 2 * PI;
      return [0.118 * sin(turn), 0.05 + 0.045 * (1 - s) - 0.014 * cos(turn), 0.15 * cos(turn) - 0.024];
    },
    {
      rows: [0, 1],
      cols: around(14),
      thick: 0.016,
      region: cell('bone-rim'),
      shut: ['left', 'right'],
    },
  );
  return [
    cap(a, scalp, { ripple: 0, strands: 'bone-dome', cols: 14 }),
    band,
    ...both(cheek),
  ];
}

// Mages and clerics. Their robes are cut alike and differ in what is embroidered on them.
const mystic = {
  ...savage,
  // A wrapped robe that falls open over the chest, under a string of fangs. Its edge lies well below the
  // jaw, because he carries his head in front of his chest.
  trunk(fit) {
    const { p, kit, a, job, woman, weights, piece, put, dress, trunkAt } = fit;
    const { vest, lapel, fangs, string, disc: gold } = piece('bone-vest' + job, () => {
      const lace = (u) => {
          const front = -cos(u * 2 * PI);
          return trunkAt(0.05 + 0.23 * max(0, front) ** 1.5, u, 0.024 + 0.012 * front);
        },
        spots = [-3, -2, -1, 1, 2, 3],
        deep = woman ? 0.4 : 0.47,
        edge = (u) => look([[0, deep], [0.36, 0.17], [0.5, 0.1], [0.7, 0.05], [1, 0.03]], abs(2 * u - 1))[0];
      return {
        vest: bodice(
          a,
          [0, 0.1, 0.24, 0.4, 0.56, 0.72, 0.87, 1].map((s) => ({
            v: (u) => lerp(edge(u), 0.76, s),
            lift: s && s < 0.9 ? 0.02 : 0.012,
            paint: (_, v) => v / 0.76,
          })),
          20,
          cell('bone-vest'),
        ),
        lapel: track(
          trunkAt,
          around(28).map((u) => [edge(u) + 0.004, u]),
          0.022,
          0.062,
          0.016,
          { closed: true, region: cell('bone-lapel'), whole: 0.5, from: 0 },
        ),
        string: cord(
          around(18).slice(0, -1).map(lace),
          0.011,
          { sides: 4, closed: true, region: cell('bone-strap') },
        ),
        fangs: spots.map((i) => {
          const from = lace(0.5 + i * 0.05);
          const line = [from, add(from, [0, -0.045, 0.014]), add(from, [0, -0.1, 0.006])];
          return cord(line, (t) => 0.017 * (1.05 - t), {
            sides: 5,
            region: cell('bone-horn'),
            caps: false,
          });
        }),
        disc: mount(
          plaque(
            disc(0.062, 10),
            0.024,
            { bevel: 0.2, region: cell('bone-disc-' + (job === 3 ? 'sun' : 'star')) },
          ),
          trunkAt,
          0.31,
          0.5,
          0.03,
        ),
      };
    });
    bared(fit);
    put(vest, field(job), gilt());
    put(lapel, blood, gilt());
    put(string, stuff.leather, dress(0));
    for (const part of fangs) put(part, stuff.fur, dress(0));
    p.accent(stone(kit, 0));
    put(gold, ore(kit), gilt());
    if (woman) choke(fit);
  },
  collar() {},
  trousers() {},
  sleeves({ p, a, job, piece, pair }) {
    const sleeves = piece('bone-sleeves', () =>
      sleeve(
        a,
        [-0.7, -0.35, -0.05, 0.22, 0.5, 0.8, 1.05, 1.25].map((v) => ({
          v,
          lift: look([[-0.7, -0.03], [-0.05, 0.012], [0.5, 0.024], [1.05, 0.024], [1.25, 0.016]], v)[0],
          paint: (_, t) => (t / 1.25) * 0.62,
        })),
        12,
        cell('bone-sleeve'),
      ),
    );
    p.accent(blood);
    pair(sleeves, field(job), gilt(), 'arm');
  },
  // The same bracers as a warrior's, over the torn end of a red sleeve.
  bracers(fit) {
    const { j, piece, pair, armAt } = fit,
      way = add(j.fore, j.arm, -1);
    const sleeve = piece('bone-cuffs', () =>
      tearing(
        around(12).map((u) => armAt(0.74, u, 0.045)),
        (t, wave) => add(way.map((n) => 0.62 * n), armAt(0.74, t, 0.03 * wave), 0).map(
          (n, i) => n + 0.05 * (armAt(1, t, 1)[i] - armAt(1, t, 0)[i]),
        ),
        cell('bone-rag'),
        { steps: 16 },
      ),
    );
    pair(sleeve, blood, gilt(), 'arm');
    savage.bracers(fit);
  },
  robe(fit) {
    const { p, kit, a, j, g, job, top, piece, put, dress, hw, hd, hz } = fit;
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
    const share = 0.86,
      across = (t) => hw * lerp(0.6, 0.78, t),
      before = (t) => {
        const [y, , d, z] = cut(t * share);
        return [y, z + d + 0.02];
      };
    const { skirt, over, stole } = piece('bone-robe' + job, () => {
      const skirt = gown(
        [0, 0.05, 0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.69, 0.78, 0.89, 1].map(cut),
        36,
        cell('bone-robe-' + (job === 3 ? 'sun' : 'star')),
        { folds: 9, deep: 0.085 },
      );
      // The hem is worn to tatters.
      const { position } = skirt.attributes;
      for (let i = 0; i < position.count; i++)
        if (position.getY(i) < 0.12) position.setY(i, 0.1 + 0.32 * tatters[(i * 5) % 17]);
      return {
        skirt,
        // Ragged hide hangs from the belt over a longer layer of torn red cloth.
        over: [[0.4, 0.05, 'bone-rag', 3], [0.2, 0.075, 'bone-shred', 0]].map(([long, lift, name, seed]) => {
          const at = (t, turn, out) => {
            const [y, w, d, z] = cut(t);
            return [(w + out) * sin(turn), y, z + (d + out) * cos(turn)];
          };
          return [0, 1, 2, 3].map((k) => {
            const turn = (u) => ((22 + 79 * (k % 2) + 79 * u) * (k < 2 ? 1 : -1) + 360) * degrees;
            return tearing(
              around(8).map((u) => at(0.01, turn(u), lift - 0.02)),
              (t, wave) => add(at(long, turn(t), lift + 0.02 * wave), at(0.01, turn(t), lift - 0.02), -1),
              cell(name),
              { steps: 11, seed: seed + 4 * k },
            );
          });
        }),
        stole: panel(10, 6, cell('bone-stole-' + (job === 3 ? 'sun' : 'star')), (u, v) => {
          const [y, z] = before(v);
          return [u * across(v), y - 0.09 * (1 - abs(u)) * v, z - 0.03 * u * u, 1.04 - 0.1 * v];
        }),
      };
    });
    kit.hung = pattern(a, { skirt: cut, flaps: [before], wide: across(0.6) });
    p.accent(blood);
    p.pin((x, y, z) => {
      const t = (top - y) / (top - 0.1),
        [, w, d, z0] = cut(min(1, max(0, t)));
      return bind(skirtPins(t, Math.atan2(x / w, (z - z0) / d)));
    });
    put(skirt, field(job), gilt());
    over.forEach((parts, i) => parts.forEach((part) => put(part, i ? stuff.hide : blood, dress(7))));
    p.pin((x, y) => bind(flapPins((top - y) / (top - before(1)[0]), 0)));
    put(stole, blood, gilt());
  },
  shoulderguards({ p, kit, pins, woman, job, grade, piece, dress }) {
    const rank = grade[5],
      made = [0, 1].map((k) =>
        piece('bone-guard' + [job, rank, k], () => {
          const s = (woman ? 1.24 : 1.98) * (0.95 + 0.03 * rank);
          return guards[job](rank, k, s).map(([g, role]) => [
            woman ? g.translate(0.03, 0, 0) : g.translate(0.085, -0.04, 0),
            role,
          ]);
        }),
      );
    const colours = { ...roles(kit, dress(5)), jewel: [stone(kit, 5), dress(5)], gem: [stone(kit, 5), glow] };
    p.accent(stone(kit, 5));
    for (const k of [0, 1]) {
      p.pin([bones.clavicle[k], 0.62, bones.arm[k], 0.38]);
      for (const [g, role] of made[k]) {
        const [color, tile] = colours[role];
        p(k ? g : reflect(g), color, ...pins[bones.arm[k]], 1, 1, 1, 0, 0, 0, tile);
      }
    }
  },
};

// What a warrior's own shoulder guards and arms are made of.
const roles = (kit, tile = kit.dress ?? paint('dress', kit.trim(5))) => ({
  cast: [ore(kit), tile],
  gilded: [ore(kit), gilt()],
  tusk: [stuff.fur, tile],
  torn: [blood, tile],
  jewel: [stone(kit, 4), tile],
  gem: [stone(kit, 4), glow],
  hide: [tan, tile],
  pelt: [wolf, tile],
  rough: [stuff.hide, tile],
  field: [field(kit.job), gilt()],
  sash: [blood, gilt()],
});
const arms = {
  // A bearded axe, with a spike of horn behind it. Better ones have two heads.
  axe(rank) {
    const trace = tracing([0, 0, 160, 160], cell('bone-axe'), [126, 76], 0.0046),
      heads = rank > 1 ? 2 : 1;
    const head = relief(
      trace,
      [
        [122, 50, 8], [98, 46, 8], [72, 32, 5], [38, 4], [20, 26], [8, 56], [13, 62], [5, 88], [9, 118],
        [24, 152], [46, 130], [62, 110], [84, 102, 5], [100, 104, 8], [122, 102, 8],
      ],
      [[42, 34, 7], [32, 62, 7], [28, 92, 7], [35, 120, 6], [66, 72, 7], [98, 76, 9]],
      { both: true },
    );
    const spike = (points, r) => horn(points, r, { region: cell('bone-horn'), socket: cell('bone-socket') });
    const spikes = [
      spike([[0, 0.92, 0], [0, 1.02, 0.01], [0, 1.16, 0.03]], 0.036),
      ...(heads > 1 ? [] : [spike([[0, 0.72, -0.05], [0, 0.74, -0.16], [0, 0.68, -0.28]], 0.05)]),
    ];
    const haft = (points, r, name) => cord(points, r, { sides: 7, region: cell(name) });
    return {
      cast: [
        ...[head, head.clone().rotateY(PI)].slice(0, heads).map((g) => g.translate(0, 0.72, 0)),
        ...spikes.map(({ collar }) => collar),
        ...[0.9, 0.5, -0.44].map(
          (y) => ring([0, y, 0], [0, 1, 0], 0.044, 0.05, { region: cell('bone-socket') }),
        ),
      ],
      tusk: spikes.map(({ horn }) => horn),
      grip: [haft([[0, -0.46, 0], [0, 0.2, 0], [0, 0.92, 0]], 0.028, 'bone-strap')],
      torn: [
        fringe(
          around(5).map((u) => [0.034 * cos(-u * 2 * PI), 0.47, 0.034 * sin(-u * 2 * PI)]),
          (i) => [0, -0.16 - 0.05 * sin(i * 3), 0.02],
          cell('bone-rag'),
          { ups: (i) => [cos(-((i + 0.5) / 5) * 2 * PI), 0, sin(-((i + 0.5) / 5) * 2 * PI)] },
        ),
      ],
    };
  },
  // Two great horns bound together make a bow.
  bow(rank) {
    const { bright, string, gem, arrow, point } = arsenal.bow(rank);
    const limb = [
      [0, 0.08, 0], [0, 0.24, 0.055], [0, 0.46, 0.05], [0, 0.68, -0.06], [0, 0.84, -0.2], [0, 0.94, -0.22],
      [0, 0.99, -0.16],
    ];
    const parts = [1, -1].map((k) => ({
      horn: cord(
        curve(limb.map(([x, y, z]) => [x, k * y, z]), 2),
        (t) => [0.034 + 0.012 * sin(PI * t) - 0.022 * t, 0.034 * (1 - 0.7 * t)],
        { sides: 6, up: [1, 0, 0], region: cell('bone-horn') },
      ),
      ring: ring([0, k * 0.13, 0.015], [0, 1, 0.3 * k], 0.05, 0.05, { region: cell('bone-socket') }),
      rag: fringe(
        around(4).map((u) => [0.04 * cos(u * 2 * PI), k * 0.17, 0.02 - 0.04 * sin(u * 2 * PI)]),
        (i) => [0, -0.13 - 0.05 * sin(i * 3), -0.02],
        cell('bone-rag'),
        { ups: (i) => [cos(((i + 0.5) / 4) * 2 * PI), 0, -sin(((i + 0.5) / 4) * 2 * PI)] },
      ),
      barb: horn(
        [[0, k * 0.5, 0.06], [0, k * 0.56, 0.12], [0, k * 0.66, 0.15 + 0.02 * rank]],
        0.022 + 0.003 * rank,
        { sides: 5, region: cell('bone-horn'), socket: cell('bone-socket') },
      ),
    }));
    return {
      tusk: parts.flatMap(({ horn, barb }) => [horn, barb.horn]),
      cast: parts.flatMap(({ ring, barb }) => [ring, barb.collar]),
      torn: parts.map(({ rag }) => rag),
      grip: [
        cord([[0, -0.13, 0], [0, 0, 0.008], [0, 0.13, 0]], 0.036, { sides: 7, region: cell('bone-strap') }),
      ],
      ...{ bright, string, gem, arrow, point },
    };
  },
  // A bone staff. The horns of a skull hold the crystal.
  staff(rank) {
    const shaft = [[0, -0.95, 0], [0.014, -0.4, 0], [-0.01, 0.3, 0.01], [0.008, 0.8, -0.006], [0, 1.14, 0]];
    const { bone, iron } = beastSkull(0.0027, true),
      at = (g) => g.translate(0, 1.1, 0.035);
    const arms = horn(
      [[0.06, 1.14, 0], [0.17, 1.2, 0], [0.21, 1.38, 0], [0.12, 1.56 + 0.03 * rank, 0]],
      0.044,
      { region: cell('bone-horn'), socket: cell('bone-socket') },
    );
    return {
      grip: [
        cord(curve(shaft, 2), (t) => 0.026 + 0.012 * t, {
          sides: 7,
          region: cell('bone-strap'),
        }),
      ],
      cast: [
        ...[-0.9, -0.12, 0.26, 0.86].map(
          (y) => ring([0, y, 0], [0, 1, 0], 0.044, 0.05, { region: cell('bone-socket') }),
        ),
        ...both(arms.collar),
        ...iron.slice(1, 3).map(at),
      ],
      tusk: [...both(arms.horn), ...bone.map(at)],
      torn: [
        fringe(
          around(5).map((u) => [0.046 * cos(-u * 2 * PI), 0.86, 0.046 * sin(-u * 2 * PI)]),
          (i) => [0, -0.2 - 0.06 * sin(i * 3), 0.02],
          cell('bone-rag'),
          { ups: (i) => [cos(-((i + 0.5) / 5) * 2 * PI), 0, sin(-((i + 0.5) / 5) * 2 * PI)] },
        ),
      ],
      jewel: [
        crystal([[0, 1.18, 0], [0, 1.6 + 0.03 * rank, 0]], 0.07),
        ...both(crystal([[0.02, 1.2, 0.03], [0.09, 1.38 + 0.02 * rank, 0.04]], 0.034)),
        crystal([[0, 1.2, -0.03], [-0.02, 1.4 + 0.02 * rank, -0.08]], 0.034),
      ],
    };
  },
  // A golden sun on a leather haft, with rays of iron and horn.
  mace(rank) {
    const rays = Array.from({ length: 8 }, (_, i) => {
      const turn = ((i + 0.5) * PI) / 4,
        way = [0, cos(turn), sin(turn)],
        from = [0, 0.72, 0];
      return quill(
        add(from, way, 0.1),
        add(from, way, (i % 2 ? 0.2 : 0.27) + 0.015 * rank),
        0.036,
        [1, 0, 0],
        cell('bone-spike'),
        0.25,
      );
    });
    const face = (turn) =>
      plaque(
        disc(0.14, 12),
        0.05,
        { bevel: 0.2, region: cell('bone-disc-sun') },
      ).rotateY(turn).translate(0, 0.72, 0);
    return {
      grip: [
        cord([[0, -0.42, 0], [0, 0.1, 0], [0, 0.6, 0]], 0.029, { sides: 7, region: cell('bone-strap') }),
      ],
      cast: [
        face(PI / 2),
        face(-PI / 2),
        ...rays,
        ...[-0.4, 0.1, 0.54].map(
          (y) => ring([0, y, 0], [0, 1, 0], 0.044, 0.05, { region: cell('bone-socket') }),
        ),
      ],
      torn: [
        fringe(
          around(5).map((u) => [0.04 * cos(-u * 2 * PI), 0.52, 0.04 * sin(-u * 2 * PI)]),
          (i) => [0, -0.18 - 0.05 * sin(i * 3), 0.02],
          cell('bone-rag'),
          { ups: (i) => [cos(-((i + 0.5) / 5) * 2 * PI), 0, sin(-((i + 0.5) / 5) * 2 * PI)] },
        ),
      ],
      gem: [PI / 2, -PI / 2].map((turn) =>
        setting([0, 0, 0.05], 0.04 + 0.004 * rank, 0.05 + 0.004 * rank).rotateY(turn).translate(0, 0.72, 0),
      ),
    };
  },
  // Red planks within an iron rim, and the horned skull in the middle.
  shield(rank) {
    const outline = disc(0.42, 14),
      { bone, iron } = beastSkull(0.0044, true);
    const spikes = Array.from({ length: 6 }, (_, i) => ((i + 0.5) / 6) * 2 * PI).map(
      (turn) =>
        horn(
          [0.41, 0.48, 0.55 + 0.03 * rank].map((r, i) => [r * cos(turn), r * sin(turn), 0.02 + 0.02 * i * i]),
          0.036,
          { sides: 5, region: cell('bone-horn'), socket: cell('bone-socket') },
        ),
    );
    return {
      torn: [board(outline, 0.1, cell('bone-shield'), 0)],
      back: [board(outline, 0.1, cell('leather'), 1)],
      cast: [
        cast(
          (s, u) => {
            const r = 0.385 + 0.075 * s,
              turn = -u * 2 * PI;
            return [r * sin(turn), r * cos(turn), 0.036 - 0.014 * s];
          },
          { rows: [0, 1], cols: around(16), thick: 0.05, region: cell('bone-rim'), shut: ['left', 'right'] },
        ),
        ...spikes.map(({ collar }) => collar),
        ...iron.slice(0, 3).map((g) => g.translate(0, 0, 0.09)),
      ],
      tusk: [...spikes.map(({ horn }) => horn), ...bone.map((g) => g.translate(0, 0, 0.09))],
    };
  },
};
const wear = Object.fromEntries(
  Object.keys(mystic).map((part) => [
    part,
    (fit) => ((heroic(fit.kit) && (fit.robed ? mystic : savage)[part]) || outfit[part])(fit),
  ]),
);
export const orc = {
  name: 'orc',
  metal: 'iron',
  ...wear,
  arms,
  roles,
  guard: (kit, k, s) => guards[kit.job](kit.grade[5], k, s),
  hair: [his, hers],
  nod: jawed,
  hem: (c) => tatters[c],
};
