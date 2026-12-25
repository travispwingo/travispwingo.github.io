import * as outfit from './outfit.js';
import { almond, arsenal, board, reflect } from './armoury.js';
import { bind, bones } from './attire.js';
import { flapPins, pattern, skirtPins } from './drapery.js';
import { stuff } from './forge.js';
import { mount } from './ornaments.js';
import { gem, quill, scaled } from './pauldrons.js';
import { cast, facets, loft } from './plating.js';
import { both, cap, circlet, ring, round, seat } from './portraits.js';
import { ball } from './sculpt.js';
import {
  add, blade, bodice, cord, cross, curve, ease, fade, frond, gown, heightOf, legging, look, mix, panel,
  plaque, sleeve, unit, weave, within,
} from './tailor.js';
import { cell, paint } from './wardrobe.js';
import { crystal } from './lionguard.js';
import { lerp, around, onNeck, bodiceAt } from './leafmail.js';
import { chance } from './leafdress.js';

const { sin, cos, PI, abs, min, max } = Math;
// ——— Shoulder guards ———
// The shoulders of the menu's heroine are two wings of leaves. Every leaf springs from the shoulder and
// points outward: the highest row climbs beside the jaw, the next ones reach out over the arm and the last
// lies along it. The shoulder they cover is a bell around the arm: [how far out, how high] from its crown to
// its hem.
const bell = [
  [0, 0.03, 0.115],
  [0.22, 0.105, 0.1],
  [0.45, 0.165, 0.045],
  [0.7, 0.195, -0.05],
  [1, 0.205, -0.17],
];
// A point on it. `turn` runs around the arm: 0 outward, a quarter to the front.
const onBell = (v, turn) => {
  const [r, y] = look(bell, v);
  return [r * cos(turn) - 0.045, y, 0.9 * r * sin(turn) + 0.012];
};
// One stiff leaf from `root` along `way`, `long` and half as wide as `wide`, with two teeth to each side. It
// is arched, its tip bends up by `rise`, and its rim is folded under, so that it shows how thick it is.
const teeth = [[0, 0.46], [0.2, 0.94], [0.28, 0.82], [0.5, 1], [0.58, 0.82], [0.8, 0.52], [1, 0]];
function feather(root, way, up, long, wide, rise, region, bare = false) {
  const side = unit(cross(way, up)),
    out = unit(cross(side, way)),
    ribs = bare ? [-1, 0, 1] : [-1, -1, 0, 1, 1];
  return weave(teeth.length - 1, ribs.length - 1, (_, u, row, c) => {
    const [v, share] = teeth[row],
      k = ribs[c],
      under = !bare && (c === 0 || c === 4),
      w = wide * share * (under ? 0.9 : 1);
    const arch = 0.09 * long * sin(PI * v) - 0.42 * wide * share * abs(k),
      lift = arch + rise * v * v - (under ? 0.016 : 0);
    return {
      p: add(add(add(root, way, long * v * (under ? 0.985 : 1)), side, k * w), out, lift),
      t: within(region, 0.5 + 0.5 * k * (under ? 1 : 0.985), v),
      s: under ? 0.5 : 0.7 + 0.42 * v,
    };
  });
}
// Rows from the crown down: [height on the bell, how far they reach around it, how many, how steeply they
// climb, length, half width, how far their tips bend up].
const plumage = [
  [0.02, 1, 3, 0.2, 0.24, 0.084, 0.02],
  [0.14, 1.3, 4, -0.02, 0.3, 0.1, 0.02],
  [0.32, 1.5, 5, -0.34, 0.33, 0.102, 0.02],
  [0.52, 1.5, 4, -0.7, 0.32, 0.1, 0.02],
  [0.7, 1.3, 3, -1.04, 0.27, 0.088, 0.02],
];
// Each row as its own list, scaled by `s`.
const plumes = (rows, s) =>
  rows.map(([v, reach, n, climb, long, wide, rise], row) =>
    around(n - 1).map((t, i) => {
      const wild = sin(i * 5.7 + row * 2.3),
        turn = lerp(reach, -reach, (t * (n - 1) + 0.5 * (row % 2) + 0.1 * wild) / (n - 0.5)),
        root = onBell(v, turn),
        down = unit(add(onBell(v + 0.12, turn), onBell(max(0, v - 0.04), turn), -1)),
        about = unit(add(onBell(v + 0.05, turn + 0.05), onBell(v + 0.05, turn - 0.05), -1)),
        up = unit(cross(down, about)).map((c) => -c);
      // Those in front and behind sweep to the side as well, and show their faces to whoever stands there.
      const steep = climb + 0.04 * wild - 0.06 * abs(turn),
        yaw = 0.34 * turn,
        way = [cos(steep) * cos(yaw), sin(steep), cos(steep) * sin(yaw)],
        face = unit(add(up, [0, 0, 1], 0.7 * sin(turn)));
      const at = scaled([add(add(root, face, 0.006 * (i % 2) + 0.01 * (4 - row)), way, -0.035)], s)[0],
        k = 1 + 0.08 * wild - 0.08 * abs(turn);
      return feather(at, way, face, long * s * k, wide * s, rise * s, cell('leaf-petal'), turn < -0.7);
    }),
  );
// What shows between them.
const beneath = (s, low) =>
  panel(4, 8, patchOf('leaf-cloak', [0.3, 0.1, 0.3, 0.3]), (u, v) => [
    ...onBell(v * low * (1 - 0.4 * u * u), -1.5 * u).map((n) => n * s * 0.94),
    0.34,
  ]);
const spur = (path, wide, up, s, cup = 0.5) =>
  frond(scaled(path, s), wide * s, unit(up), cell('leaf-gilt'), { cup, rows: 4 });
// Where a clasp sits: in front of the shoulder, below the collar.
const seated = (g, s) => g.rotateX(-0.42).rotateY(0.22).translate(-0.075 * s, 0.035 * s, 0.17 * s);
// A golden rose with a green stone at its heart.
const rose = (r, s) => {
  const round = (rows, name, lobes) =>
    seated(
      weave(rows.length - 1, 15, (v, u, row) => {
        const turn = 2 * PI * u,
          [far, high] = rows[row],
          lobe = 1 + lobes * cos(turn * 5) * (row > 2),
          [x, y] = [far * lobe * sin(turn), far * lobe * cos(turn)];
        return { p: [x * r * s, y * r * s, high * s], t: within(cell(name), 0.5 + 0.49 * x, 0.5 - 0.49 * y) };
      }),
      s,
    );
  const stone = plaque(
    around(6).slice(1).map((t) => [0.4 * r * s * sin(2 * PI * t), 0.46 * r * s * cos(2 * PI * t)]),
    0.03 * s,
    { bevel: 0.5, dome: 0.006 * s, region: cell('leaf-gem') },
  ).translate(0, 0, 0.026 * s);
  return [
    [round([[0, 0.03], [0.34, 0.038], [0.72, 0.036], [1, 0.016], [0.96, -0.02]], 'leaf-rose', 0.09), 'gilt'],
    [seated(stone, s), 'emerald'],
  ];
};
// A round clasp in the same place, with the sign of a calling.
const clasp = (name, r, s) =>
  seated(
    plaque(
      around(12).slice(1).map((t) => [r * s * sin(2 * PI * t), r * s * cos(2 * PI * t)]),
      0.03 * s,
      { bevel: 0.2, dome: 0.016 * s, region: cell('leaf-' + name) },
    ),
    s,
  );
// A gilded leaf along the collar, from the clasp to the crown of the shoulder.
const collarbone = (s) =>
  spur([[-0.07, 0.06, 0.16], [-0.05, 0.15, 0.13], [0.03, 0.26, 0.09]], 0.034, [-0.35, 0.3, 0.9], s);
function leafGuard(kit, k, s) {
  const forged = kit.style === 'plate',
    grand = kit.grade[5] > 1;
  // The lower leaves of a warrior are steel.
  const rows = plumes(plumage, s).flatMap((row, i) =>
    row.map((g) => [g, forged && i > 2 ? 'forged' : 'petal']),
  );
  // Better guards raise a comb of gilded blades behind the highest leaves.
  const comb = around(grand ? 4 : 2)
    .slice(1)
    .map((t) => {
      const turn = lerp(0.8, -0.9, (t * 5 - 0.5) / 4),
        way = unit([0.72, 0.72, 0.5 * sin(turn)]),
        root = add(onBell(0.08, turn), [-0.02, 0.01, -0.03]);
      return spur(
        [root, add(root, way, 0.19), add(add(root, way, 0.4), [-0.05, 0.05, 0])],
        0.054,
        [-0.5, 0.6, 0.5],
        s,
      );
    });
  return [
    [beneath(s, 0.62), 'petal'],
    ...rows,
    [collarbone(s), 'gilt'],
    ...(grand ? comb : []).map((g) => [g, 'crest']),
    ...rose(0.058, s),
  ];
}
// Mages and clerics wear a shorter mantle of them. From a mage's rise three blades around a stone, and behind
// a cleric's stands half a sun.
function mantle({ grade }, sunny, s) {
  const rows = plumes(plumage.slice(0, 4), 0.86 * s).flatMap((row, i) =>
    row.map((g) => [g, sunny && i > 1 ? 'pale' : 'petal']),
  );
  const n = sunny ? 7 + 2 * (grade[5] > 1) : 3 + 2 * (grade[5] > 1);
  const rays = around(n - 1).map((t, i) => {
    const turn = sunny ? lerp(-0.7, 1.45, t) : lerp(-0.9, 0.9, t),
      long = sunny ? (i % 2 ? 0.13 : 0.2) : 0.24 - 0.09 * abs(2 * t - 1);
    // A sun faces the front, and the blades of a mage stand along the shoulder.
    const way = sunny ? [sin(turn), cos(turn), -0.1] : [0.55, cos(turn), sin(turn)],
      root = sunny ? [-0.01, 0.06, -0.03] : [0.0, 0.08, 0.01];
    return spur(
      [
        add(root, way, 0.03),
        add(root, way, long * 0.55),
        add(add(root, way, long), sunny ? [0, 0, 0] : [-0.03, 0, 0]),
      ],
      sunny ? 0.026 : 0.034,
      sunny ? [0, 0.1, 1] : [1, -0.4, 0],
      s,
      0.3,
    );
  });
  // Finer ones hold a cluster of crystals.
  const stones = [[0.2, 0.036, 0], [0.14, 0.026, 0.6], [0.14, 0.026, -0.6]]
    .slice(0, sunny ? 0 : max(1, grade[5]))
    .map(([tall, wide, lean]) =>
      crystal(tall * s, wide * s).rotateX(lean).rotateZ(-0.3).translate(0.04 * s, 0.09 * s, 0.01 * s),
    );
  return [
    [beneath(s, 0.7), 'petal'],
    ...rows,
    ...rays.map((g, i) => [g, i % 2 || !sunny ? 'crest' : 'gilt']),
    ...stones.map((g) => [g, 'gem']),
    [clasp(sunny ? 'sun' : 'star', 0.062, s), 'gilt'],
  ];
}
// A leaf with a toothed edge, folded a little along its rib. `path` runs from root to tip.
function toothed(path, wide, up, region) {
  const n = 8,
    line = curve(path, 4);
  return panel(n, 2, region, (u, v, r) => {
    const along = unit(add(line[min(n, r + 1)], line[max(0, r - 1)], -1)),
      side = unit(cross(along, up)),
      w = wide * sin(PI * (0.16 + 0.84 * v) ** 0.85) ** 0.8 * (r % 2 || r === n ? 1.08 : 0.92);
    return [...add(add(line[r], side, u * w), unit(cross(side, along)), -0.5 * w * abs(u)), 0.62 + 0.42 * v];
  });
}

// ——— Hair ———
const paleGold = 0xd6ae7c;
const strands = 'leaf-hair';
// One loose lock of hair, flat and arched, that thins to a point. `from` says which strands of the cell it
// shows and `curl` how far it winds around its own path, once in every `pace` of its length.
const tress = [
  [0, 0.06],
  [0.14, 0.82],
  [0.24, 0.96],
  [0.42, 1],
  [0.7, 0.84],
  [0.88, 0.6],
  [0.96, 0.36],
  [1, 0.1],
];
function wave(points, wide, thick, from, { steps = 3, curl = 0, pace = 2.4, phase = 0, sides = 6 } = {}) {
  const line = curve(points, steps),
    n = line.length - 1;
  const frame = (path, row) => {
    const along = unit(add(path[min(n, row + 1)], path[max(0, row - 1)], -1)),
      side = unit(cross(along, add(path[row], [0, 0.01, -0.02], -1)));
    return [side, cross(side, along)];
  };
  const path = line.map((p, row) => {
    const [side, face] = frame(line, row),
      t = row / n,
      turn = 2 * PI * (pace * t + phase),
      far = curl * ease(0.1, 0.45, t);
    return add(add(p, side, far * sin(turn)), face, 0.6 * far * cos(turn));
  });
  return weave(n, sides, (t, u, row) => {
    const [side, face] = frame(path, row),
      turn = (0.5 - u) * 2 * PI,
      size = look(tress, t)[0];
    return {
      p: add(add(path[row], side, size * wide * sin(turn)), face, size * thick * cos(turn)),
      t: within(cell(strands), from + 0.36 * (0.5 + 0.5 * sin(turn)), 0.03 + 0.95 * t),
      s: 0.86 + 0.16 * cos(turn),
    };
  });
}
// Three strands plaited into one. The swell of each crossing shows at its sides.
function braid(points, r, links) {
  const path = curve(points, Math.ceil((2 * links) / (points.length - 1))),
    n = path.length - 1;
  return weave(n, 7, (t, u, row) => {
    const along = unit(add(path[min(n, row + 1)], path[max(0, row - 1)], -1)),
      side = unit(cross(along, [0.15 * Math.sign(points[0][0]), 0, 1])),
      face = cross(side, along),
      turn = (0.5 - u) * 2 * PI,
      k = row % 2 ? 1 : -1,
      // It gathers slowly out of the hair above it and is tied off at the end.
      size = r * (row === n ? 0.3 : 0.25 + 0.75 * ease(0, 0.24, t)) * (1 - 0.22 * t),
      x = sin(turn) * (1 + 0.1 * k * sin(turn));
    return {
      p: add(add(path[row], side, size * x), face, size * 0.72 * cos(turn)),
      t: within(cell('leaf-plait'), 0.5 + 0.47 * sin(turn), t),
      s: 0.9 + 0.12 * cos(turn),
    };
  });
}
// Long waves that lie over the cloak. Each falls from the crown at its own angle and has its own length.
const mane = (falls, { broad = 1, wide = 0.054, thick = 0.028, curl = 0.016 } = {}) =>
  falls.map(([turn, long, sweep], i) => {
    // Those behind begin before the crown and hide the middle of the cap.
    const drop = [
      ...(cos(turn) < -0.75 ? [[-0.05, 0.166], [0.066, 0.164]] : [[0.07, 0.15]]),
      [0.136, 0.085],
      [0.154, -0.03],
      [0.178, -0.14],
      [0.214, -0.26],
      [0.242, -0.39],
      [0.25, -0.54],
    ].map(([r, y]) => {
      // They spread to both sides, but lie close to the back.
      const at = turn + sweep * max(0, 0.7 * (0.1 - y)) ** 1.6 * 2.5,
        [x, high, z] = round(at, r * broad, y < 0 ? y * long : y);
      return [x, high, z * (1 - 0.2 * ease(0, 0.4, -y))];
    });
    return wave(drop, wide * (1 - 0.2 * (i % 2)), thick, (0.21 * i) % 0.64, {
      steps: 2,
      curl,
      phase: chance(i + 2),
      sides: 4,
    });
  });
// Elf: long pale hair drawn back behind the ears, under a thin circlet.
const his = (a) => ({
  hair: [
    cap(a, [ball('', 0, 0.056, -0.038, 0.1, 0.116, 0.122)], { strands }),
    ...both(
      wave(
        [
          [0.004, 0.13, 0.086],
          [0.04, 0.156, 0.07],
          [0.088, 0.12, 0.026],
          [0.112, 0.04, -0.035],
          [0.13, -0.07, -0.06],
          [0.122, -0.2, -0.05],
        ],
        0.036,
        0.018,
        0,
        { steps: 2 },
      ),
    ),
    ...both(
      wave(
        [
          [0.05, 0.12, 0.074],
          [0.09, 0.098, 0.05],
          [0.116, 0.02, -0.01],
          [0.136, -0.08, -0.03],
          [0.128, -0.18, -0.02],
          [0.146, -0.3, 0],
        ],
        0.032,
        0.017,
        0.3,
        { steps: 2, curl: 0.008 },
      ),
    ),
    // One thin braid hangs before each shoulder.
    ...both(
      braid(
        [
          [0.088, 0.045, 0.066],
          [0.108, -0.04, 0.056],
          [0.11, -0.14, 0.07],
          [0.1, -0.25, 0.13],
          [0.094, -0.38, 0.17],
        ],
        0.021,
        8,
      ),
    ),
    ...mane(
      [
        [1.85, 0.8, 0.1],
        [2.2, 0.98, 0.06],
        [2.52, 1.12, 0.03],
        [2.84, 0.96, 0],
        [3.14, 1.14, 0],
        [3.45, 1.0, 0],
        [3.77, 1.12, -0.03],
        [4.1, 0.94, -0.06],
        [4.43, 0.84, -0.1],
      ],
      { curl: 0.009 },
    ),
  ],
  gold: circlet(a, [ball('', 0, 0.056, -0.034, 0.104, 0.118, 0.12)], 0.072, [0.008, 0.006]).slice(0, 1),
  rich: paleGold,
});
// Elf: a parting in the middle and loose waves to both sides, with a thick braid over one shoulder. The wind
// carries the locks on her right away from her.
const hers = (a) => ({
  hair: [
    cap(
      a,
      [
        ball('', 0, 0.056, -0.042, 0.106, 0.122, 0.124),
        ball('', 0.05, 0.104, -0.012, 0.054, 0.052, 0.062, { k: 0.03 }),
        ball('', -0.05, 0.104, -0.012, 0.054, 0.052, 0.062, { k: 0.03 }),
      ],
      { strands },
    ),
    // From the parting over both temples and past the cheeks.
    ...both(
      wave(
        [
          [0.0, 0.142, 0.07],
          [0.03, 0.15, 0.092],
          [0.078, 0.108, 0.092],
          [0.1, 0.03, 0.074],
          [0.112, -0.05, 0.056],
          [0.098, -0.13, 0.062],
          [0.112, -0.21, 0.09],
        ],
        0.034,
        0.016,
        0.02,
        { steps: 2, curl: 0.007, pace: 1.6 },
      ),
    ),
    ...both(
      wave(
        [
          [0.0, 0.17, 0.034],
          [0.056, 0.166, 0.05],
          [0.11, 0.1, 0.04],
          [0.126, 0.03, 0.006],
          [0.138, -0.06, -0.02],
          [0.166, -0.15, -0.01],
          [0.156, -0.25, 0.02],
          [0.186, -0.36, 0.05],
        ],
        0.044,
        0.022,
        0.3,
        { steps: 2, curl: 0.012, pace: 1.5 },
      ),
    ),
    ...both(
      wave(
        [
          [0.01, 0.174, -0.02],
          [0.09, 0.15, -0.03],
          [0.142, 0.05, -0.06],
          [0.176, -0.06, -0.08],
          [0.186, -0.18, -0.09],
          [0.226, -0.3, -0.1],
          [0.226, -0.43, -0.11],
        ],
        0.05,
        0.026,
        0.6,
        { steps: 2, curl: 0.018, pace: 1.7, phase: 0.3 },
      ),
    ),
    // A thin curl beside each cheek.
    ...both(
      wave(
        [
          [0.086, 0.066, 0.092],
          [0.102, -0.01, 0.08],
          [0.1, -0.08, 0.078],
          [0.11, -0.16, 0.086],
        ],
        0.0105,
        0.008,
        0.5,
        { curl: 0.011, pace: 1.7, phase: 0.2 },
      ),
    ),
    // Locks blown out to her right, over the leaves of her shoulder.
    ...[
      [
        [-0.128, 0.0, -0.05],
        [-0.18, -0.09, -0.06],
        [-0.27, -0.15, -0.09],
        [-0.37, -0.17, -0.12],
        [-0.45, -0.23, -0.13],
      ],
      [
        [-0.13, -0.05, -0.07],
        [-0.19, -0.16, -0.1],
        [-0.28, -0.24, -0.15],
        [-0.36, -0.29, -0.2],
        [-0.42, -0.38, -0.22],
      ],
    ].map((points, i) =>
      wave(points, 0.034 - 0.006 * i, 0.016, 0.25 + 0.3 * i, { curl: 0.02, pace: 1.5, phase: 0.1 + 0.4 * i }),
    ),
    // The hair on that side is fuller and falls forward, plaited.
    braid(
      [
        [-0.106, 0.03, 0.058],
        [-0.124, -0.08, 0.08],
        [-0.12, -0.2, 0.125],
        [-0.118, -0.3, 0.18],
        [-0.122, -0.4, 0.21],
      ],
      0.043,
      7,
    ),
    ...[
      [[-0.12, -0.38, 0.205], [-0.142, -0.46, 0.225], [-0.156, -0.54, 0.215], [-0.134, -0.64, 0.2]],
      [[-0.118, -0.38, 0.21], [-0.108, -0.45, 0.232], [-0.12, -0.52, 0.225], [-0.104, -0.57, 0.215]],
    ].map((points, i) =>
      wave(points, 0.026 - 0.006 * i, 0.016, 0.5, { curl: 0.01, pace: 1.3, phase: 0.5 * i }),
    ),
    ...mane(
      [
        [1.8, 0.86, 0.12],
        [2.12, 1.14, 0.1],
        [2.44, 1.3, 0.12],
        [2.76, 1.16, 0.14],
        [3.06, 1.42, 0.15],
        [3.38, 1.22, 0.18],
        [3.72, 1.38, 0.22],
        [4.06, 1.1, 0.25],
        [4.42, 0.92, 0.24],
      ],
      { broad: 1.03, curl: 0.022 },
    ),
  ],
  gold: [],
  rich: paleGold,
});
// Her ear is a broad leaf, turned a little forward, that rises gently to its point. His is longer.
const ears = (woman) => {
  const path = curve(
    [
      [0.08, -0.04, 0.004],
      [0.134, -0.024, -0.016],
      [0.196, 0.012, -0.048],
      woman ? [0.262, 0.056, -0.088] : [0.284, 0.084, -0.106],
    ],
    2,
  );
  const half = [[0, 0.038], [0.2, 0.048], [0.45, 0.041], [0.75, 0.021], [1, 0.001]];
  return cord(path, (t) => [look(half, t)[0], 0.012 * (1 - 0.7 * t)], {
    sides: 8,
    up: [0.3, 0.1, 0.95],
    region: cell('leaf-ear'),
  });
};

// ——— Garments ———
// Leaves and the great cloak are lighter than the rest of what they wear.
const hues = {
  leaf: 0x7d9a41,
  cape: 0x35563a,
  moss: 0x4c6a35,
  sprig: 0x86a544,
  moon: 0x8e9382,
  // Steel with the green of leaves in it, and leaves bleached by the sun.
  blade: 0x8d977c,
  pale: 0xb9ae72,
  mirror: 0xa9a49a,
  tan: 0x624534,
};
// Metal, cloth and gold look the same however fine the gear. Its quality shows in the stones, in the crests
// and in the thin line along every border, which takes the second dye.
const metal = () => paint('armour');
const cloth = () => paint('dress');
const lines = { verdant: 0x86cf5c, sapphire: 0x62a2f4, amethyst: 0xb87ff2 };
const lined = ({ p, trim }, slot) => p.accent(lines[trim(slot)] ?? 0xd8a868);
const gems = { sapphire: 0x2f5fd0, amethyst: 0x8d44cf },
  emerald = 0x2f9a34;
// Part of a cell, by shares of its width and height.
const patchOf = (name, [x, y, w, h]) => {
  const all = cell(name);
  return { x: all.x + all.w * x, y: all.y + all.h * y, w: all.w * w, h: all.h * h };
};
// Something shaped over the paint `entire` wears half a cell twice, from its middle to both sides.
const entire = { x: 0, y: 0, w: 1, h: 1 };
const twice = (g, region) => {
  const { uv } = g.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, ...within(region, abs(2 * uv.getX(i) - 1), uv.getY(i)));
  return g;
};
// A coat around the trunk from rows of [height, lift] or whole ones. `paint` turns heights into paint.
const coat = (a, rows, name, paint) =>
  twice(
    bodice(
      a,
      rows.map((row) => ({
        paint: (_, v) => paint(v),
        ...(Array.isArray(row) ? { v: row[0], lift: row[1] } : row),
      })),
      24,
      entire,
    ),
    cell(name),
  );
const flat = [...[0.42, 0.5, 0.58, 0.66].map((v) => [v, 0.017]), [0.75, 0.019], [0.86, 0.021]];
const below = [[1, 0.02], [1.04, -0.03]];
// Shapes traced from the painting, in its pixels.
const shapes = {
  throat: [[673, 156], [687, 170], [673, 184], [659, 170]],
  drop: [[681, 197], [690, 211], [701, 217], [692, 229], [681, 261], [670, 229], [661, 217], [672, 211]],
  diamond: [[681, 294], [702, 316], [681, 335], [661, 316]],
  stone: [[681, 205], [689, 219], [681, 232], [673, 219]],
};
// One of them laid on the front of the trunk, or a round clasp where there is no such shape. `centre` is the
// point of the picture that comes to lie at height `v`.
const emblem = ({ a, trunkAt }, name, centre, v, lift, deep, scale = 1, shape = name) => {
  const size = (scale * 0.0028 * a.crown) / 2.37,
    outline = shapes[shape]
      ? shapes[shape].map(([x, y]) => [(x - centre[0]) * size, (centre[1] - y) * size])
      : around(12).slice(1).map((t) => [30 * size * sin(2 * PI * t), 30 * size * cos(2 * PI * t)]);
  return mount(
    plaque(outline, deep, { bevel: 0.24, dome: 0.005, region: cell('leaf-' + name) }),
    trunkAt,
    v,
    0.5,
    lift,
  );
};
// Gold and stones on somebody's chest.
const adorn = (fit, { gold, stones }) => {
  for (const part of gold) fit.put(part, stuff.green, cloth());
  for (const part of stones) fit.put(part, gems[fit.trim(0)] ?? emerald, paint('gem'));
};
// The belt hangs lower on the shield side, but lies level over a robe.
const slant = (u) => 0.79 + 0.085 * sin((u - 0.5) * 2 * PI);
const level = () => 0.715;
const mirrored = (u) => 1 - abs(2 * u - 1);

const ranger = {
  trunk(fit) {
    const { p, kit, a, woman, weights, piece, put, dress } = fit;
    p.pin(weights.trunk);
    if (!woman) return mail(fit, stuff.green, cloth());
    const { skin, shell, ...jewels } = piece('bodice', () => ({
      skin: bodice(
        a,
        [0, 0.05, 0.1, 0.15, 0.2, (u) => max(0.24, onNeck(u) + 0.04)].map((v) => ({
          v,
          lift: 0.001,
          paint: (_, t) => t * 4,
          // A shadow between the breasts.
          tone: v === 0.2 ? (u) => 1 - 0.35 * fade(0, 0.1, abs(u - 0.5) * 2) : 1,
        })),
        24,
        patchOf('arm-bare', [0.3, 0.04, 0.4, 0.16]),
      ),
      shell: coat(
        a,
        [
          { v: onNeck, lift: 0, tone: 0.5 },
          { v: onNeck, lift: 0.024, tone: 1.12 },
          ...[0.12, 0.35, 0.6, 0.82, 1].map((t) => ({ v: (u) => lerp(onNeck(u), 0.36, t), lift: 0.022 })),
          ...flat,
          ...below,
        ],
        'leaf-bodice',
        bodiceAt,
      ),
      gold: [
        emblem(fit, 'throat', [673, 170], 0.13, 0.026, 0.018, 1.15),
        emblem(fit, 'drop', [681, 224], 0.29, 0.012, 0.03, 1.15),
        emblem(fit, 'diamond', [681, 316], 0.69, 0.02, 0.026, 1.1),
      ],
      stones: [
        emblem(fit, 'gem', [681, 218.5], 0.13, 0.038, 0.016, 0.86, 'stone'),
        emblem(fit, 'gem', [681, 221], 0.28, 0.034, 0.02, 1.25, 'stone'),
      ],
    }));
    put(skin, kit.skin, paint('skin'));
    lined(fit, 0);
    put(shell, stuff.green, cloth());
    adorn(fit, jewels);
  },
  collar({ p, kit, j, g, plated, robed, weights, piece, put, trunkAt }) {
    // A smooth throat between the jaw and the collarbones.
    const throat = piece('throat', () => {
      const ring = (y, wide) => (turn) => [
        g.neck * wide * sin(turn),
        y,
        lerp(j.neck[2] - 0.012, j.head[2] - 0.03, (y - j.neck[1]) / (j.head[1] - j.neck[1])) +
          g.neck * wide * cos(turn),
      ];
      // It opens forward under the chin.
      const chin = ring(j.head[1] - 0.035, 1.06),
        gorge = ring(lerp(j.neck[1], j.head[1], 0.45), 1.1);
      const rings = [
        // Its rim hides inside the jaw.
        ring(j.head[1] + 0.035, 0.8),
        (turn) => add(chin(turn), [0, 0, 0.034 * max(0, cos(turn))]),
        (turn) => add(gorge(turn), [0, 0, 0.018 * max(0, cos(turn))]),
        ring(j.neck[1], 1.18),
        ring(j.neck[1] - 0.045, 1.3),
        (turn) => trunkAt(0.05, turn / (2 * PI) + 0.5, 0.004),
      ];
      return weave(5, 14, (v, u, row) => ({
        p: rings[row]((u - 0.5) * 2 * PI),
        t: within(cell('leaf-neck'), u, max(0, 1.25 * v - 0.25)),
        s: 1,
      }));
    });
    p.pin(weights.head);
    put(throat, kit.skin, cloth());
    // Leaves stand around the neck and part at the throat. The middle of their paint lies behind.
    const ruff = piece('ruff', () =>
      cast(
        (s, u) => {
          const gap = lerp(0.6, 0.12, s),
            turn = lerp(gap, 2 * PI - gap, u),
            open = max(0, cos(turn)),
            low = trunkAt(0.1 + 0.03 * open, turn / (2 * PI) + 0.5, 0.026),
            r = g.neck * (1.36 + 0.2 * open);
          const top = [
            r * sin(turn) * 1.1,
            j.neck[1] + 0.075 - 0.05 * open,
            j.neck[2] - 0.004 + r * cos(turn),
          ];
          return mix(top, low, s);
        },
        {
          rows: [0, 0.5, 1],
          cols: [0, 0.08, 0.18, 0.3, 0.42, 0.5, 0.58, 0.7, 0.82, 0.92, 1],
          lip: 0.007,
          band: [0.12, 0.03, 0.16, 0.03],
          thick: 0.012,
          region: cell('leaf-collar'),
        },
      ),
    );
    p.pin(weights.trunk);
    if (plated) put(ruff, hues.moon, metal());
    else put(ruff, robed ? kit.lining : stuff.green, cloth());
  },
  trousers({ a, robed, piece, pair }) {
    // Nothing shows between a robe and the boots beneath it.
    if (robed) return;
    const legs = piece('hose', () =>
      legging(
        a,
        [-0.12, 0.04, 0.2, 0.4, 0.62, 0.82, 0.98, 1.26].map((v) => ({ v, lift: 0.008 })),
        12,
        cell('leaf-hose'),
      ),
    );
    pair(legs, stuff.hide, cloth(), 'leg');
  },
  boots(fit) {
    const { kit, plated, robed, piece, pair } = fit,
      { shaft, greave, knee, steel, shoe, laces } = piece('boots' + robed, () => boot(fit));
    lined(fit, 1);
    pair([shaft, ...shoe, ...laces], stuff.hide, cloth(), 'leg');
    if (robed) return;
    pair(greave, plated ? hues.moon : hues.tan, plated ? metal() : cloth(), 'leg');
    const cop = bones.leg.map((leg, k) => [leg, 0.45, bones.shin[k], 0.55]);
    pair(knee, stuff.gold, metal(), cop);
    pair(steel, hues.mirror, metal(), cop);
  },
  sleeves(fit) {
    const { p, piece, put, dress, armAt, weights } = fit;
    outfit.sleeves({ ...fit, barearm: true });
    // A band of leather around one arm only.
    const band = piece('armlet', () =>
      cast((s, u) => armAt(lerp(0.46, 0.7, s), u, 0.012), {
        rows: [0, 1],
        cols: around(9),
        lip: 0.004,
        band: [0.24, 0, 0.2, 0],
        thick: 0.012,
        region: cell('leaf-wrap'),
        shut: ['left', 'right'],
      }),
    );
    p.accent(stuff.green);
    p.pin(weights.arm[1]);
    put(band, stuff.hide, dress(0));
  },
  bracers(fit) {
    const { p, kit, plated, piece, pair, dress, armAt } = fit;
    const { wrap, guard } = piece('vambraces', () => ({
      wrap: cast((s, u) => armAt(lerp(1.22, 1.95, s), u, 0.007 + 0.004 * s), {
        rows: [0, 0.5, 1],
        cols: around(10),
        lip: 0.005,
        band: [0.23, 0, 0.17, 0],
        thick: 0.012,
        region: cell('leaf-wrap'),
        shut: ['left', 'right'],
      }),
      // A close guard on the outside that climbs past the elbow in one tall point.
      guard: cast(
        (s, u) => {
          const k = mirrored(u);
          return armAt(
            lerp(1.24 - 0.6 * k ** 1.35, 1.8 + 0.16 * k, s),
            lerp(0.17, 0.83, u),
            look([[0, 0.022], [0.3, 0.013], [0.75, 0.008], [1, 0.016]], s)[0] + 0.013 * k,
          );
        },
        {
          rows: [0, 0.16, 0.36, 0.58, 0.8, 1],
          cols: [0, 0.17, 0.34, 0.5, 0.66, 0.83, 1],
          thick: 0.016,
          region: cell('leaf-bracer'),
          fold: mirrored,
        },
      ),
    }));
    p.accent(stuff.green);
    pair(wrap, stuff.hide, dress(6), 'arm');
    lined(fit, 6);
    // It is stiff, and its point stands clear of the upper arm when the elbow bends.
    pair(guard, plated ? hues.moon : stuff.green, plated ? metal() : cloth(), bones.fore.map((b) => [b, 1]));
  },
  hands: (fit) => outfit.hands({ ...fit, hunts: fit.plated }),
  tabard(fit) {
    const { p, kit, a, g, hip, hw, hd, hz, piece, put } = fit;
    const top = heightOf(a, 0.81),
      long = 0.66 * (hip / 1.235),
      half = (t) => lerp(0.52, 0.6, t) * hw,
      // Its hem is cut aslant, as in the painting: how much of the length each side of it has.
      cut = (u) => look([[-1, 0.755], [-0.6, 0.82], [0.04, 0.91], [0.6, 1], [1, 0.93]], u)[0];
    const falls = [1, 0.94].map((share, back) => (t) => {
      const y = top - long * share * t,
        s = back ? -1 : 1;
      const out = max(
        lerp(hd + 0.03, hd + 0.075 + g.thigh * 0.3, ease(0, 0.4, t)),
        s * a.torso.leave([0, max(y, hip), hz], [0, 0, s], 0.05 + 0.02 * ease(0.1, 0.3, t)),
      );
      return [y, hz + s * out];
    });
    const flaps = piece('tabard', () =>
      falls.map((fall, back) =>
        panel(10, 8, cell('leaf-tabard'), (u, v) => {
          const s = back ? -1 : 1,
            t = v * cut(u),
            [y, z] = fall(t),
            wave = 0.35 * sin(u * 7) + 0.65 * cos(u * 4.4);
          return [
            s * u * half(t),
            y,
            z + s * (0.014 * v * wave - 0.03 * u * u),
            1 - 0.08 * v + 0.12 * v * wave,
          ];
        }),
      ),
    );
    kit.hung = pattern(a, { flaps: falls, wide: half(0.6), cop: 0.09, plate: 0.05 });
    lined(fit, 7);
    flaps.forEach((flap, back) => {
      const low = falls[back](1)[0];
      p.pin((x, y) => bind(flapPins((top - y) / (top - low), back)));
      put(flap, stuff.green, cloth());
    });
  },
  hips(fit) {
    const { kit, j, g, hw, hd, hz, a, plated, piece, pair, legAt } = fit;
    // A point on the hips, where nothing belongs to one leg alone: `turn` runs from the front to the back.
    const top = heightOf(a, 0.79),
      low = j.leg[1] - 0.2,
      onHip = (s, turn, lift) => {
        const k = ease(0, 0.7, s);
        return [
          sin(turn) * (lerp(hw, j.leg[0] + g.thigh * 1.12, k) + lift),
          lerp(top, low, s),
          hz + cos(turn) * (lerp(hd, g.thigh * 1.26, k) + lift),
        ];
      };
    // One narrow leaf: `at(s, c)` places it, from its root to its tip and from edge to edge.
    const shares = [[0, 0.8], [0.4, 1], [0.7, 0.84], [1, 0.006]],
      leaf = (at) =>
        cast((s, u) => at(s, look(shares, s)[0] * (2 * u - 1), 0.016 * (1 - abs(2 * u - 1)) * (1 - s)), {
          rows: [0, 0.22, 0.44, 0.66, 0.84, 1],
          cols: [0, 0.5, 1],
          thick: 0.016,
          region: cell('leaf-pennant'),
          shut: ['top'],
          crease: 0.9,
        });
    const { upper, lower, slip } = piece('skirts', () => ({
      // Three short leaves lie over each hip. The front of the thigh stays bare between the ones below them
      // and the narrow panel beside the tabard. Their roots are tucked under the coat.
      upper: [[0.78, 0.42, 0.9], [1.5, 0.38, 1.06], [2.2, 0.34, 0.96]].map(([mid, half, long]) =>
        leaf((s, c, ridge) => {
          const lift = 0.042 * ease(-0.06, 0.24, s) + 0.044 * s + ridge;
          return onHip(s * long, mid + half * c * (1 - 0.15 * s), lift);
        }),
      ),
      lower: [
        [0.35, 0.08, 0.02, 0.68, 0.022],
        [0.52, 0.075, 0, 0.8, 0.03],
        [0.67, 0.08, 0, 0.7, 0.024],
        [0.445, 0.06, 0.1, 0.78, 0.014],
        [0.6, 0.06, 0.1, 0.9, 0.014],
      ].map(([mid, half, from, to, lift]) =>
        leaf((s, c, ridge) => legAt(lerp(from, to, s), mid + half * c, lift + 0.03 * s * s + ridge)),
      ),
      slip: cast(
        (s, u) => legAt(lerp(0.02, 0.5 + 0.12 * (1 - u), s), lerp(0.19, 0.06, u), 0.022 + 0.012 * s),
        { rows: [0, 0.4, 0.8, 1], cols: [0, 0.5, 1], thick: 0.01, region: cell('leaf-slip'), shut: ['top'] },
      ),
    }));
    lined(fit, 7);
    const outer = plated ? [hues.moon, metal()] : [stuff.green, cloth()];
    pair(upper, ...outer, [0, 1].map((k) => [bones.hips, 0.45, bones.leg[k], 0.55]));
    pair(lower.slice(0, 3), ...outer, 'leg');
    pair([...lower.slice(3), slip], hues.moss, cloth(), 'leg');
  },
  belt(fit) {
    const { p, a, job, robed, weights, piece, put, trunkAt } = fit,
      at = robed ? level : slant;
    const { strap, tackle, crests } = piece('belts' + job, () => {
      const plate = (name, w, h, u, lift, turn) =>
        mount(
          plaque(
            [[-w, h], [w, h], [w, -h], [-w, -h]],
            0.02,
            { bevel: 0.14, region: cell(name) },
          ).rotateZ(turn),
          trunkAt,
          at(u),
          u,
          lift,
        );
      return {
        strap: bodice(
          a,
          [[-0.5, 0.004], [-0.42, 0.056], [0.42, 0.06], [0.5, 0.004]].map(([k, lift]) => ({
            v: (u) => at(u) + 0.1 * k,
            lift: robed ? lift * 1.3 : lift,
            paint: () => k + 0.5,
          })),
          24,
          cell('leaf-belt'),
        ),
        tackle: robed
          ? [emblem(fit, job === 3 ? 'sun' : 'star', [0, 0], 0.715, 0.074, 0.03, 1.1)]
          : [
              plate('leaf-buckle', 0.07, 0.054, 0.585, 0.056, -0.24),
              plate('leaf-keeper', 0.066, 0.052, 0.365, 0.056, -0.16),
            ],
        // A gilded leaf stands over the belt on each hip.
        crests: [0.33, 0.67].map((mid, i) =>
          cast(
            (s, u) => {
              const c = 2 * u - 1,
                wide = look([[0, 0.02], [0.35, 0.6], [1, 1]], s)[0],
                out = i ? 1 : -1;
              return trunkAt(
                lerp(0.5, 0.82, s) + 0.03 * c * out * s,
                mid + out * (0.08 * wide * c + 0.02 * s),
                0.03 + 0.016 * (1 - abs(c)) + 0.022 * (1 - s),
              );
            },
            {
              rows: [0, 0.35, 0.65, 1],
              cols: [0, 0.5, 1],
              thick: 0.014,
              region: cell('leaf-crest'),
              shut: ['bottom'],
            },
          ),
        ),
      };
    });
    p.pin(weights.trunk);
    lined(fit, 0);
    put(strap, stuff.hide, cloth());
    for (const part of tackle) put(part, stuff.hide, cloth());
    if (!robed) for (const part of crests) put(part, stuff.green, cloth());
  },
  quiver({ p, a, j, rib, hip, kit, piece, put, dress }) {
    const { tube, trim, vanes } = piece('quiver', () => {
      // Local to the quiver, which stands on its base and leans across the back.
      const size = hip / 1.16,
        from = [0, rib - 0.02, j.chest[2]],
        behind = from[2] - a.torso.leave(from, [0, 0, -1], 0.03);
      const set = (part) =>
        part
          .scale(size, size, size)
          .rotateZ(-0.52)
          .rotateX(-0.12)
          .translate(-j.arm[0] * 0.18, rib - 0.2 * size, behind - 0.09 * size);
      const arrows = [[-0.035, 0.01, 0.12], [0.03, 0.03, 0.15], [0.01, -0.035, 0.09], [0.045, -0.02, 0.12]];
      return {
        tube: set(
          cord(
            [[0, 0.48, 0], [0, 0.42, 0.002], [0, 0.18, 0.004], [0, 0, 0.002], [0, -0.08, 0]],
            (t) => 0.09 - 0.026 * t,
            { sides: 8, region: cell('leaf-wrap') },
          ),
        ),
        // Two gilded leaves hold it.
        trim: [-0.03, 0.03].map((x) =>
          set(
            frond(
              [[x, -0.1, -0.05], [x * 1.6, 0.1, -0.095], [x * 0.6, 0.34, -0.1]],
              0.05,
              [x * 6, 0, -1],
              cell('leaf-gilt'),
              { rows: 4 },
            ),
          ),
        ),
        vanes: arrows.flatMap(([x, z, y]) =>
          [0, 1].map((n) =>
            set(
              blade([
                [0.075, 0, 0],
                [0.045, 0.022, 0.003],
                [-0.05, 0.022, 0.003],
                [-0.075, 0.003, 0.003],
              ], cell('leaf'))
                .rotateY(n * 1.57 + x * 9)
                .translate(x, 0.5 + y, z),
            ),
          ),
        ),
      };
    });
    p.pin([bones.chest, 1]);
    p.accent(stuff.green);
    put(tube, stuff.hide, dress(4));
    for (const part of trim) put(part, stuff.gold, metal());
    vanes.forEach((vane, i) => put(vane, i % 4 < 2 ? 0xe8dcc0 : kit.cloth, paint('cloth')));
  },
  cloak(fit) {
    const { p, kit, a, j, job, weights, hip, piece, put } = fit;
    const cape = piece('cloak', () => {
      const [, nape] = j.cape,
        wide = j.arm[0],
        back = (y) => -a.torso.leave([0, y, j.chest[2]], [0, 0, -1], 0.05) + j.chest[2],
        fall = [];
      const g = panel(11, 20, entire, (u, v, r) => {
        const [half] = look([[0, 0.6], [0.12, 0.98], [0.4, 1.3], [0.7, 1.95], [1, 2.75]], v),
          fold = 1 - 2 * abs(sin(u * PI * 2.32 + 0.35)) ** 0.75,
          deep = 0.012 + 0.08 * ease(0.3, 1, v),
          // Long over the heels and drawn up to both sides, in waves.
          hem = 0.09 + hip * (0.12 * ease(0.5, 1, abs(u)) + 0.035 * cos(u * PI * 3.2)),
          y = lerp(nape + 0.015 - 0.05 * u * u, hem, v ** 0.92);
        fall[r] = min(fall[r - 1] ?? 1, back(max(y, hip)));
        return [
          -u * half * wide - 0.3 * deep * cos(u * PI * 4.64 + 0.7),
          y,
          fall[r] - 0.02 - 0.16 * v ** 3 + 0.16 * u * u * (1 - 0.5 * v) - deep * (0.5 + 0.5 * fold),
          0.8 + 0.32 * fold * ease(0, 0.35, v),
        ];
      });
      return twice(g, cell('leaf-cloak'));
    });
    p.pin(weights.cape);
    lined(fit, 9);
    put(cape, job === 2 ? kit.cape : hues.cape, cloth());
  },
  head(fit) {
    const { p, kit, a, j, job, woman, weights, piece } = fit,
      { hat, grade } = kit,
      [, nape, back] = j.cape;
    // Long hair lies on the cloak and moves with it. Whatever is above or before that follows the head.
    const head = (x, y, z) =>
      weights[kit.cape && y < nape - 0.06 && z < back && abs(x) < 0.3 ? 'cape' : 'head'](x, y, z);
    // Nothing they wear on their heads hides the hair.
    outfit.head({ ...fit, weights: { ...weights, head }, kit: { ...kit, hat: hat && 'diadem' } });
    p.pin(weights.head);
    const { at, size } = seat(a),
      place = (g, color, tile) => p(g, color, ...at, ...size, 0, 0, 0, tile);
    if (hat) {
      const { band, parts } = piece(['diadem', job, grade[3]].join(), () => diadem(a, job, grade[3])),
        colours = roles({ ...kit, dress: cloth(), rich: metal(), crest: fit.rich(3) }, 3);
      place(band, stuff.gold, paint('gilt'));
      for (const [g, role] of parts) place(g, ...colours[role]);
    } else if (woman)
      // A sprig of leaves behind the temple.
      for (const part of piece('sprig', () =>
        around(5).map((t, i) => {
          const turn = lerp(-1.5, 2.1, t),
            root = [-0.106, 0.05, 0.05],
            tip = add(root, unit([-0.75, cos(turn), sin(turn)]), [0.08, 0.115, 0.13, 0.12, 0.1, 0.07][i]);
          return toothed(
            [root, add(mix(root, tip, 0.5), [-0.016, 0.008, 0.016]), tip],
            0.028,
            unit([-0.8, 0.1, 0.6]),
            cell('leaf-petal'),
          );
        }),
      ))
        place(part, hues.sprig, cloth());
  },
  shoulderguards(fit) {
    const { p, kit, a, job, robed, grade, pins, piece, put } = fit,
      own = { ...kit, dress: cloth(), rich: metal(), crest: fit.rich(5) };
    if (!robed) return outfit.shoulderguards({ ...fit, kit: own, rich: metal });
    const s = (a.woman ? 1.16 : 1.28) * (0.95 + 0.03 * grade[5]),
      colours = roles(own);
    for (const k of [0, 1]) {
      p.pin([bones.clavicle[k], 0.62, bones.arm[k], 0.38]);
      for (const [g, role] of piece(['mantle', job, grade[5]].join(), () => mantle(kit, job === 3, s)))
        p(k ? g : reflect(g), colours[role][0], ...pins[bones.arm[k]], 1, 1, 1, 0, 0, 0, colours[role][1]);
    }
  },
};
// A closed coat of leaves with an emerald on the breast, for everyone who shows no skin.
function mail(fit, color, tile) {
  const { p, a, piece, put } = fit;
  const { shell, ...jewels } = piece('mail', () => ({
    shell: coat(
      a,
      [
        [0, 0.004],
        [0.02, 0.022],
        ...[0.09, 0.15, 0.2, 0.25, 0.3, 0.36].map((v) => [v, 0.027]),
        ...flat,
        ...below,
      ],
      'leaf-coat',
      (v) => v,
    ),
    gold: [
      emblem(fit, 'throat', [673, 170], 0.13, 0.034, 0.018, 1.2),
      emblem(fit, 'drop', [681, 224], 0.3, 0.026, 0.03, 1.4),
      emblem(fit, 'diamond', [681, 316], 0.69, 0.022, 0.026, 1.1),
    ],
    stones: [
      emblem(fit, 'gem', [681, 218.5], 0.13, 0.046, 0.016, 0.9, 'stone'),
      emblem(fit, 'gem', [681, 221], 0.288, 0.048, 0.02, 1.5, 'stone'),
    ],
  }));
  lined(fit, 0);
  put(shell, color, tile);
  adorn(fit, jewels);
}
// A slim boot with a heel. Stations run along the foot, from behind the heel to the toe: [share of its
// length, half width, underside and top as shares of the height of the ankle].
const last = [
  [-0.215, 0, 0.4, 1.0],
  [-0.21, 0.44, 0.36, 1.12],
  [-0.16, 0.6, 0.33, 1.4],
  [-0.07, 0.65, 0.34, 1.46],
  [0.07, 0.62, 0.32, 1.26],
  [0.2, 0.64, 0.23, 0.98],
  [0.33, 0.73, 0.15, 0.76],
  [0.46, 0.77, 0.13, 0.62],
  [0.58, 0.65, 0.14, 0.52],
  [0.67, 0.38, 0.16, 0.4],
  [0.7, 0, 0.18, 0.28],
];
// Half around a foot, from the welt to the top.
const instep = [[1, 0], [1.02, 0.3], [0.86, 0.7], [0.48, 0.94], [0, 1]];
function shoe(a, along) {
  const ring = [...instep.map(([x, y]) => [-x, y]), ...instep.slice(0, -1).reverse()],
    n = ring.length - 1,
    high = a.joints.foot[1],
    skin = cell('leaf-boot'),
    tread = cell('leaf-sole');
  const upper = weave(last.length - 1, n, (_, u, r, c) => ({
    p: along(last[r][0], ring[c][0] * last[r][1], lerp(last[r][2], last[r][3], ring[c][1]) * high),
    t: within(skin, (last[r][0] + 0.215) / 0.915, c / n),
    s: 1,
  }));
  // The sole: a stacked heel, an arch that clears the ground, and a tread that is thin at the toe.
  const treads = [
    [-0.23, 0.1, 0.42, 0.004],
    [-0.225, 0.52, 0.42, 0.004],
    [-0.16, 0.66, 0.4, 0.004],
    [-0.07, 0.7, 0.4, 0.004],
    [-0.06, 0.68, 0.4, 0.3 * high],
    [0.08, 0.65, 0.38, 0.27 * high],
    [0.2, 0.69, 0.29, 0.13 * high],
    [0.3, 0.77, 0.22, 0.012],
    [0.46, 0.84, 0.19, 0.004],
    [0.6, 0.71, 0.2, 0.008],
    [0.69, 0.42, 0.22, 0.02],
    [0.72, 0.06, 0.24, 0.03],
  ];
  // Its edge runs down both sides, and the underside lies flat between them.
  const share = (s) => (s + 0.23) / 0.95,
    grid = (cut, t) =>
      loft(
        treads.map(([s, w, up, ground]) => cut.map(([x, y]) => along(s, x * w, lerp(ground, up * high, y)))),
        { closed: false, t, s: () => 1.1 },
      );
  const side = [[1, 1], [1.05, 0.7], [1, 0]],
    edge = (r, c) => within(tread, share(treads[r][0]), side[c][1] ? 1 - side[c][1] : 0.9);
  const sole = [
    grid(side, edge),
    grid(side.map(([x, y]) => [-x, y]).reverse(), (r, c) => edge(r, 2 - c)),
    // The painted heel is a little longer than this one.
    grid([[1, 0], [-1, 0]], (r, c) => {
      const [s] = treads[r];
      return within(cell('lion-sole'), s < -0.065 ? 1.33 * share(s) : lerp(0.226, 1, (s + 0.06) / 0.78), c);
    }),
  ];
  return [upper, ...sole];
}
function boot({ a, j, robed, legAt }) {
  const wrap = cell('leaf-greave'),
    plate = { ...wrap, w: wrap.w * 0.55 },
    calf = { ...wrap, x: wrap.x + wrap.w * 0.57, w: wrap.w * 0.43 };
  const shaft = weave(3, 9, (v, k) => {
    const u = 0.5 + 0.5 * k;
    return { p: legAt(lerp(robed ? 1.4 : 1.1, 1.98, v), u, robed ? -0.006 : 0.012), t: within(calf, k, v) };
  });
  // The greave follows the calf and closes around the ankle: two horns beside the knee, a ridge down the shin
  // and a vee below it.
  const greave = cast(
    (s, u) => {
      const k = abs(2 * u - 1);
      return legAt(
        lerp(1.28 - 0.18 * ease(0, 0.68, k) + 0.14 * ease(0.72, 1, k), 1.76 + 0.16 * k, s),
        lerp(-0.05, 0.55, u),
        0.012 + 0.018 * (1 - k) ** 1.4 * (1 - 0.5 * s) + 0.02 * fade(0, 0.3, s),
      );
    },
    {
      rows: [0, 0.14, 0.32, 0.55, 0.8, 0.92, 1],
      cols: [0, 0.16, 0.33, 0.5, 0.67, 0.84, 1],
      thick: 0.018,
      region: plate,
      shut: ['left', 'right'],
    },
  );
  // The knee: [half width, lift] of its frame from the upper point to the lower one.
  const kite = [
      [0, 0.04, 0.026],
      [0.36, 1, 0.03],
      [0.62, 0.72, 0.034],
      [0.74, 0.74, 0.034],
      [1, 0.04, 0.036],
    ],
    onKnee = (s, c, rise) => legAt(lerp(0.66, 1.29, s), 0.25 + 0.185 * c, rise);
  const knee = cast(
    (s, u) => {
      const [wide, lift] = look(kite, s),
        c = 2 * u - 1;
      return onKnee(s, c * wide, lift + 0.03 * (1 - abs(c)) * min(1, wide * 1.6));
    },
    {
      rows: [0, 0.18, 0.36, 0.62, 0.74, 1],
      cols: [0, 0.25, 0.5, 0.75, 1],
      thick: 0.022,
      region: cell('leaf-knee'),
      turned: true,
    },
  );
  // Its steel stands out of the frame in two sharp halves.
  const rim = [[0.17, 0], [0.38, 0.58], [0.64, 0.42], [0.86, 0]],
    crest = [0.17, 0.4, 0.62, 0.86].map((s, i) => onKnee(s, 0, [0.056, 0.092, 0.094, 0.064][i])),
    paintAt = (s, c) => within(cell('leaf-steel'), 0.5 + c * 0.84, (s - 0.17) / 0.69);
  const steel = facets(
    [-1, 1].flatMap((k) =>
      [0, 1, 2].map((i) => {
        const [[s0, c0], [s1, c1]] = [rim[i], rim[i + 1]],
          edge = [[s0, k * c0], [s1, k * c1]].map(([s, c], n) =>
            (n ? c1 : c0) ? onKnee(s, -c, 0.05) : crest[n ? i + 1 : i]);
        const p = [edge[0], edge[1], crest[i + 1], crest[i]],
          t = [paintAt(s0, k * c0), paintAt(s1, k * c1), paintAt(s1, 0), paintAt(s0, 0)];
        // The outer corner of the first and last facet lies on the ridge itself.
        const kept = i === 0 ? [1, 2, 3] : i === 2 ? [0, 1, 3] : [0, 1, 2, 3],
          order = k < 0 ? kept : [...kept].reverse();
        return { p: order.map((n) => p[n]), t: order.map((n) => t[n]), s: order.map(() => 1) };
      }),
    ),
  );
  const [half, long] = a.girth.foot,
    [ax, ay, az] = j.foot,
    [ahead, side] = [[sin(0.2), 0, cos(0.2)], [cos(0.2), 0, -sin(0.2)]];
  // A point on the foot: along it as a share of its length, out as a share of its width, and its height.
  const along = (s, out, y) => add(add([ax, y, az], ahead, s * long), side, out * half);
  // Two pointed plates lie across it: a chevron over the ankle and one below it that ends in a spearhead.
  const across = (s, u, lift) => {
    const turn = (u - 0.5) * PI * 0.94,
      [w, low, top] = look(last, s);
    return along(
      s,
      sin(turn) * (w * 1.03 + lift / half),
      lerp(low, top, max(0, cos(turn)) ** 0.62) * ay + lift * cos(turn),
    );
  };
  const laces = [
    [(k) => 0.0 + 0.1 * k, (k) => 0.12 + 0.05 * k, 0.018],
    [(k) => 0.15 + 0.08 * k, (k) => 0.36 - 0.1 * k ** 0.6, 0.01],
  ].map(([from, to, lift]) =>
    cast(
      (s, u) => {
        const k = abs(2 * u - 1);
        return across(lerp(from(k), to(k), s), u, lift + 0.01 * (1 - k));
      },
      {
        rows: [0, 0.5, 1],
        cols: around(6),
        thick: 0.014,
        region: cell('leaf-instep'),
        shut: ['left', 'right'],
      },
    ),
  );
  return { shaft, greave, knee, steel, shoe: shoe(a, along), laces };
}

// Warriors wear the same in steel.
const warden = {
  ...ranger,
  trunk: (fit) => (fit.p.pin(fit.weights.trunk), mail(fit, stuff.green, metal())),
};

// Mages and clerics wear long robes sewn with vines, under the sign of a star or of the sun.
const sage = {
  ...ranger,
  trunk(fit) {
    const { p, kit, a, job, weights, piece, put } = fit;
    const { shell, ...jewels } = piece('vest' + job, () => ({
      shell: coat(
        a,
        [
          [0, 0.004],
          [0.02, 0.02],
          ...[0.09, 0.15, 0.2, 0.25, 0.3, 0.36].map((v) => [v, 0.024]),
          ...flat.slice(0, 5),
          [0.84, 0.0],
        ],
        'leaf-vest',
        (v) => v / 0.95,
      ),
      gold: [
        emblem(fit, 'throat', [673, 170], 0.13, 0.034, 0.018, 1.2),
        emblem(fit, job === 3 ? 'sun' : 'star', [0, 0], 0.36, 0.026, 0.024, 0.95),
      ],
      stones: [emblem(fit, 'gem', [681, 218.5], 0.13, 0.046, 0.016, 0.9, 'stone')],
    }));
    p.pin(weights.trunk);
    p.accent(kit.lining);
    put(shell, kit.cloth, cloth());
    adorn(fit, jewels);
  },
  sleeves({ kit, a, piece, pair }) {
    const arm = piece('sleeves', () =>
      twice(
        sleeve(
          a,
          [-0.7, -0.35, -0.05, 0.2, 0.45, 0.72, 0.94, 1.05, 1.25].map((v) => ({
            v,
            lift: v < -0.5 ? -0.03 : v < -0.25 ? -0.012 : 0.01 + 0.02 * ease(0.2, 1, v),
          })),
          12,
          entire,
        ),
        patchOf('leaf-gown', [0.3, 0, 0.6, 0.6]),
      ),
    );
    pair(arm, kit.cloth, cloth(), 'arm');
  },
  bracers(fit) {
    const { p, kit, piece, pair, dress, armAt } = fit;
    // Wide sleeves fall open in a leaf's point below the elbow, over a gilded cuff that ends in another.
    const { bell, wrap, cuff } = piece('bells', () => ({
      bell: cast(
        (s, u) => {
          const k = mirrored(u);
          return armAt(lerp(0.96, 1.36 + 0.34 * k ** 1.3, s), u, 0.02 + (0.05 + 0.045 * k) * s ** 1.2);
        },
        {
          rows: [0, 0.35, 0.7, 1],
          cols: around(12),
          thick: 0.012,
          region: patchOf('leaf-gown', [0.16, 0.6, 0.5, 0.36]),
          fold: (u) => abs(2 * u - 1),
          shut: ['top', 'left', 'right'],
        },
      ),
      wrap: cast((s, u) => armAt(lerp(1.2, 1.95, s), u, 0.009), {
        rows: [0, 0.5, 1],
        cols: around(9),
        region: cell('leaf-wrap'),
        shut: ['left', 'right'],
      }),
      cuff: cast(
        (s, u) => {
          const k = mirrored(u);
          return armAt(lerp(1.34, 1.84 + 0.2 * k ** 1.4, s), lerp(0.1, 0.9, u), 0.018 + 0.014 * k * s);
        },
        {
          rows: [0, 0.4, 0.75, 1],
          cols: around(6),
          thick: 0.014,
          region: cell('leaf-bracer'),
          fold: mirrored,
          shut: ['left', 'right'],
        },
      ),
    }));
    p.accent(kit.lining);
    pair(wrap, stuff.hide, dress(6), 'arm');
    lined(fit, 6);
    pair(cuff, kit.lining, cloth(), 'arm');
    pair(bell, kit.cloth, cloth(), 'arm');
  },
  robe(fit) {
    const { p, kit, a, j, g, job, top, piece, put, hw, hd, hz } = fit;
    // Wide enough for the legs inside at every height.
    const cut = (t) => {
      const snug = 0.94 + 0.06 * ease(0, 0.1, t),
        [wide] = look(
          [
            [0, (hw + 0.03) * 1.02],
            [0.22, (hw + 0.03) * 1.2],
            [0.52, max(j.shin[0] + g.knee * 1.5, hw * 1.4)],
            [1, max(j.foot[0] + g.foot[0] * 1.35, hw * 1.76)],
          ],
          t,
        );
      return [lerp(top, 0.1, t), wide * snug, (hd + 0.035) * (1.06 + 0.9 * t ** 0.8) * snug, hz];
    };
    const share = 0.9,
      across = (t) => hw * lerp(0.56, 0.74, t),
      before = (t) => {
        const [y, , d, z] = cut(t * share);
        return [y, z + d + 0.02];
      };
    // Two rows of narrow leaves lie over the hips and leave the panel in front free.
    const leaf = (turn, half, from, to, lift) =>
      cast(
        (s, u) => {
          const k = 2 * u - 1,
            [y, w, d, z] = cut(lerp(from, to, s)),
            at = turn + half * look([[0, 0.8], [0.4, 1], [0.7, 0.84], [1, 0.006]], s)[0] * k,
            out = 1.03 + 0.05 * s + (lift + 0.016 * (1 - abs(k)) * (1 - s)) / w;
          return [w * out * sin(at), y, z + d * out * cos(at)];
        },
        {
          rows: [0, 0.22, 0.44, 0.7, 1],
          cols: [0, 0.5, 1],
          thick: 0.014,
          region: cell('leaf-pennant'),
          shut: ['top'],
          crease: 0.9,
        },
      );
    const { skirt, stole, leaves } = piece('gown' + job, () => ({
      leaves: [
        ...[0.92, 1.62, 2.4].flatMap((turn) => both(leaf(turn, 0.36, 0, 0.42, 0.024))),
        ...[1.28, 2.0, 2.8].flatMap((turn) => both(leaf(turn, 0.34, 0.02, 0.56, 0.01))),
      ],
      skirt: twice(
        gown(
          [0, 0.05, 0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.69, 0.78, 0.89, 1].map(cut),
          40,
          entire,
          { folds: 10, deep: 0.075 },
        ),
        cell('leaf-gown'),
      ),
      // A long panel falls from the belt in front, down to a point.
      stole: panel(12, 6, cell('leaf-stole-' + (job === 3 ? 'sun' : 'star')), (u, v) => {
        const [y, z] = before(v);
        return [u * across(v), y - 0.08 * (1 - abs(u)) * ease(0.78, 1, v), z - 0.03 * u * u, 1.04 - 0.1 * v];
      }),
    }));
    kit.hung = pattern(a, { skirt: cut, flaps: [before], wide: across(0.6) });
    lined(fit, 7);
    p.pin((x, y, z) => {
      const t = (top - y) / (top - 0.1),
        [, w, d, z0] = cut(min(1, max(0, t)));
      return bind(skirtPins(t, Math.atan2(x / w, (z - z0) / d)));
    });
    put(skirt, kit.cloth, cloth());
    leaves.forEach((g) => put(g, kit.lining, cloth()));
    p.pin((x, y) => bind(flapPins((top - y) / (top - before(1)[0]), 0)));
    put(stole, kit.lining, cloth());
  },
};

// ——— Headgear ———
// A gilded band under the hair line, and what each calling raises on it: green leaves, wings of steel, spires
// around a stone or the rays of the sun. In the space of a head.
function diadem(a, job, grade) {
  const [band, brow] = circlet(a, [ball('', 0, 0.054, -0.018, 0.106, 0.122, 0.118)], 0.072, [0.012, 0.008]);
  const root = (turn, y, r = 0.124) => round(turn, r, y),
    parts = [];
  // The sign of a calling above the brow, with a cut stone in it.
  const front = (name, r, deep = 0.012) => {
    const disc = (n, wide, high, thick, options) =>
      plaque(
        around(n).slice(1).map((t) => [wide * sin(2 * PI * t), high * cos(2 * PI * t)]),
        thick,
        options,
      ).translate(brow[0], brow[1] + 0.008, brow[2]);
    parts.push(
      [disc(10, r, r, deep, { bevel: 0.2, dome: 0.006, region: cell('leaf-' + name) }), 'gilt'],
      [
        disc(6, 0.42 * r, 0.56 * r, 0.014, { bevel: 0.5, dome: 0.004, region: cell('leaf-gem') })
          .translate(0, 0, deep + 0.002),
        'emerald',
      ],
    );
  };
  const pairOf = (g, role) => parts.push(...both(g).map((part) => [part, role]));
  const gilt = (path, wide, up, cup = 0.4) =>
    frond(path, wide, unit(up), cell('leaf-gilt'), { cup, rows: 4 });
  if (job === 1 || job === 0) {
    // Leaves sweep back over the temples, the longest behind.
    const n = 3 + grade;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1),
        turn = lerp(0.42, 1.95, t),
        from = root(turn, 0.062 + 0.012 * t),
        out = [sin(turn), 0, cos(turn)],
        way = unit(add([0.35 * sin(turn), 0.62 + 0.3 * t, -0.75], out, 0.25)),
        long = (0.1 + 0.07 * t) * (0.9 + 0.12 * grade);
      pairOf(
        toothed(
          [from, add(add(from, way, long * 0.5), out, 0.022), add(from, way, long)],
          0.034,
          out,
          cell('leaf-petal'),
        ),
        job ? 'petal' : 'forged',
      );
    }
  }
  if (job === 1) front('rose', 0.028);
  if (job === 0) {
    // A blade above the brow, a guard before each ear and a pair of wings.
    parts.push([
      gilt(
        [[0, brow[1] - 0.03, brow[2] + 0.004], [0, 0.13, 0.115], [0, 0.22 + 0.02 * grade, 0.04]],
        0.034,
        [0, 0.4, 1],
      ),
      'gilt',
    ]);
    pairOf(
      gilt([[0.088, 0.07, 0.07], [0.102, -0.01, 0.062], [0.078, -0.1, 0.082]], 0.034, [1, 0, 0.4]),
      'forged',
    );
    for (const k of [0, 1])
      pairOf(
        gilt(
          [
            [0.11, 0.06, 0.0 - 0.04 * k],
            [0.16, 0.15 - 0.03 * k, -0.07 - 0.04 * k],
            [0.17, 0.27 + 0.02 * grade - 0.09 * k, -0.2 - 0.04 * k],
          ],
          0.042,
          [1, 0.2, 0.2],
        ),
        'crest',
      );
    front('rose', 0.024);
  }
  if (job === 2) {
    // Spires around the brow, tallest in the middle, and a stone that rises before them.
    const n = 5 + 2 * (grade > 1);
    for (const t of around(n - 1)) {
      const turn = lerp(-1.15, 1.15, t),
        from = root(turn, 0.055),
        tall = (0.17 - 0.09 * abs(2 * t - 1)) * (0.8 + 0.13 * grade);
      parts.push([
        gilt(
          [
            from,
            add(from, [0.02 * sin(turn), tall * 0.5, 0.012]),
            add(from, [0.05 * sin(turn), tall, -0.02]),
          ],
          0.024,
          [sin(turn), 0, cos(turn)],
        ),
        'crest',
      ]);
    }
    parts.push([
      quill(
        [0, brow[1] + 0.02, brow[2] + 0.012],
        [0, brow[1] + 0.12, brow[2] + 0.004],
        0.018,
        [0, 0, 1],
        null,
        0.4,
      ),
      'gem',
    ]);
    front('star', 0.034, 0.018);
  }
  if (job === 3) {
    // Rays stand behind the crown of the head like a rising sun.
    const n = 9 + 2 * (grade > 1);
    around(n - 1).forEach((t, i) => {
      const turn = lerp(-1.5, 1.5, t),
        out = [sin(turn), cos(turn), 0],
        base = add([0, 0.06, -0.09], out, 0.1),
        long = (i % 2 ? 0.09 : 0.15) * (0.85 + 0.12 * grade);
      parts.push([
        gilt([base, add(base, out, long * 0.5), add(base, out, long)], i % 2 ? 0.016 : 0.024, [0, 0, 1], 0.2),
        i % 2 ? 'crest' : 'gilt',
      ]);
    });
    front('sun', 0.036, 0.018);
  }
  return { band, parts };
}

// ——— Arms ———
const sprout = (path, wide, up, rows = 5) =>
  frond(path, wide, unit(up), cell('leaf-gilt'), { cup: 0.4, rows });
const arms = {
  sword(rank) {
    const { grip, bright } = arsenal.sword(rank);
    return {
      cast: [
        blade(
          [
            [1.34, 0, 0],
            [1.16, 0.062, 0.014],
            [0.96, 0.104, 0.02],
            [0.72, 0.094, 0.023],
            [0.44, 0.062, 0.025],
            [0.26, 0.07, 0.026],
            [0.12, 0.05, 0.026],
          ],
          cell('leaf-blade'),
        ),
      ],
      bright: rank > 2 ? bright : [],
      // Two leaves curl up along the blade, and a closed bud is the pommel.
      gilt: [
        ...[-1, 1].flatMap((z) =>
          [-1, 1].map((x) =>
            sprout(
              [
                [0.012 * x, 0.08, 0.02 * z],
                [0.02 * x, 0.1, 0.14 * z],
                [0.012 * x, 0.24 + 0.03 * rank, (0.24 + 0.02 * rank) * z],
              ],
              0.046,
              [x, 0, 0],
            ),
          ),
        ),
        blade(
          [
            [-0.09, 0.026, 0.026],
            [-0.12, 0.044, 0.038],
            [-0.16, 0.05, 0.044],
            [-0.21, 0.03, 0.028],
            [-0.26, 0, 0],
          ],
          cell('leaf-gilt'),
        ),
      ],
      gold: arsenal.sword(rank).gold.slice(1, 2),
      grip,
      gem: [-1, 1].map((x) =>
        gem(0.026, 0.036, 0.024, cell('leaf-gem')).rotateY((x * PI) / 2).translate(0.03 * x, 0.1, 0),
      ),
    };
  },
  bow(rank) {
    const { string, arrow, point, grip } = arsenal.bow(rank);
    const flip = (path) => path.map(([x, y, z]) => [x, -y, z]);
    const limb = [
      [0, 0.96, -0.16],
      [0, 0.92, -0.22],
      [0, 0.82, -0.2],
      [0, 0.66, -0.06],
      [0, 0.46, 0.05],
      [0, 0.24, 0.055],
      [0, 0.08, 0],
    ];
    // Leaves grow along the back of each limb, and one curls from its tip.
    const leaves = [
      [[0, 0.14, 0.03], [0, 0.32, 0.13], [0, 0.52, 0.15]],
      [[0, 0.46, 0.05], [0, 0.62, 0.06], [0, 0.8, 0.0]],
      [[0, 0.82, -0.2], [0, 0.95, -0.21], [0, 1.08, -0.1]],
    ];
    const ends = [(path) => path, flip];
    return {
      limb: ends.map((end) =>
        cord(curve(end(limb), 2), (t) => [0.018 + 0.03 * sin(PI * (0.05 + 0.75 * t)), 0.012 + 0.016 * t], {
          sides: 6,
          up: [1, 0, 0],
          region: cell('leaf-limb'),
        }),
      ),
      gilt: ends.flatMap((end) =>
        leaves.flatMap((path) =>
          [-1, 1].map(
            (x) => sprout(end(path).map(([, y, z]) => [0.016 * x, y, z]), 0.045 + 0.004 * rank, [x, 0, 0], 4),
          ),
        ),
      ),
      petal: rank > 1
        ? ends.flatMap((end) =>
            [-1, 1].map((x) =>
              toothed(
                end([[0.02 * x, 0.3, 0.04], [0.05 * x, 0.42, 0.1], [0.06 * x, 0.56, 0.17]]),
                0.05,
                unit([x, 0, 0.2]),
                cell('leaf-petal'),
              ),
            ),
          )
        : [],
      gold: [0.13, -0.13].map((y) => ring([0, y, 0.005], [0, 1, 0], 0.04, 0.03)),
      grip,
      string,
      arrow,
      point,
      gem: [0.17, -0.17].map((y) => gem(0.024, 0.04, 0.03, cell('leaf-gem')).translate(0, y, 0.04)),
    };
  },
  staff(rank) {
    const petals = 4 + (rank > 1);
    // A flower of gold closes around a stone.
    const flower = (from, long, wide, twist) =>
      around(petals).slice(1).map((t) => {
        const turn = 2 * PI * t + twist,
          at = (r, y) => [r * sin(turn), y, r * cos(turn)];
        return [
          at(0.03, from),
          at(wide, from + long * 0.45),
          at(wide * 0.5, from + long),
          [sin(turn), 0, cos(turn)],
        ];
      });
    return {
      limb: [
        cord(
          curve(
            [[0, 1.14, 0], [0.006, 0.8, -0.006], [-0.008, 0.3, 0.008], [0.012, -0.4, 0], [0, -0.95, 0]],
            3,
          ),
          (t) => 0.034 - 0.008 * t,
          { sides: 7, region: cell('leaf-limb') },
        ),
      ],
      gilt: flower(1.1, 0.56, 0.2, 0).map(([a, b, c, up]) => sprout([a, b, c], 0.05, up)),
      petal: flower(1.02, 0.3, 0.24, PI / petals).map(([a, b, c, up]) =>
        toothed([a, b, add(c, up, 0.14)], 0.07, up, cell('leaf-petal')),
      ),
      gold: [-0.66, -0.12, 0.2, 0.92, 1.08].map(
        (y) => ring([0, y, 0], [0, 1, 0], y > 1 ? 0.056 : 0.038, 0.03),
      ),
      // Smaller crystals grow from the same root on a fine staff.
      gem: [
        crystal(0.52, 0.078).translate(0, 1.12, 0),
        ...around(3).slice(rank > 1 ? 1 : 3).map((t) =>
          crystal(0.28, 0.036).rotateX(0.52).translate(0, 1.14, 0.02).rotateY(2 * PI * t + 0.5),
        ),
      ],
    };
  },
  mace(rank) {
    // A flower of gold blades, open around the light it carries.
    const bloom = (n, twist, wide, path) =>
      around(n).slice(1).map((t) => {
        const turn = 2 * PI * t + twist;
        return sprout(
          path.map(([r, y]) => [r * sin(turn), y, r * cos(turn)]),
          wide,
          [sin(turn), 0, cos(turn)],
        );
      });
    const far = 0.2 + 0.014 * rank;
    return {
      limb: [
        cord([[0, 0.6, 0], [0, 0.1, 0], [0, -0.34, 0]], 0.027, { sides: 7, region: cell('leaf-limb') }),
      ],
      gilt: [
        ...bloom(6, 0, 0.066, [[0.03, 0.5], [0.13, 0.6], [far, 0.88]]),
        ...bloom(6, PI / 6, 0.05, [[0.03, 0.54], [0.1, 0.72], [0.075, 1.0]]),
        ...bloom(4, 0, 0.044, [[0.03, -0.28], [0.06, -0.35], [0.03, -0.44]]),
      ],
      petal: bloom(5, 0, 0.05, [[0.03, 0.52], [0.13, 0.47], [0.19, 0.36]]),
      gold: [-0.28, 0.1, 0.5].map((y) => ring([0, y, 0], [0, 1, 0], y > 0.4 ? 0.056 : 0.042, 0.03)),
      gem: [
        blade(
          [
            [1.08, 0, 0],
            [0.86, 0.075, 0.075],
            [0.68, 0.085, 0.085],
            [0.52, 0, 0],
          ],
          cell('lion-crystal'),
        ),
      ],
    };
  },
  shield(rank) {
    const outline = almond();
    return {
      ward: [board(outline, 0.1, cell('leaf-ward'), 0)],
      back: [board(outline, 0.1, cell('leather'), 1)],
      gilt: [
        cord(
          curve(
            outline.map(([x, y]) => [x, y, 0.004]),
            1,
            true,
          ),
          [0.03, 0.028],
          { sides: 6, up: [0, 0, 1], closed: true, region: cell('leaf-gilt') },
        ),
      ],
      crest: (rank > 1 ? [-1, 1] : []).map((k) =>
        sprout([[0.04 * k, 0.5, 0.05], [0.16 * k, 0.56, 0.08], [0.2 * k, 0.77, 0.02]], 0.06, [0, 0, 1]),
      ),
      gem: [gem(0.05, 0.05, 0.03, cell('leaf-gem')).translate(0, 0.06, 0.1)],
    };
  },
};
// What the parts of shoulder guards, headgear and arms are made of. The gear in `slot` chooses its stones.
const roles = (kit, slot = 5) => ({
  petal: [hues.leaf, kit.dress],
  pale: [hues.pale, kit.dress],
  forged: [hues.blade, metal()],
  gilt: [stuff.gold, metal()],
  // Crests take the colour of their quality.
  crest: [stuff.gold, kit.crest ?? kit.rich],
  emerald: [gems[kit.trim(slot)] ?? emerald, paint('gem')],
  cast: [hues.moon, kit.rich],
  limb: [stuff.leather, kit.dress],
  ward: [stuff.green, cloth()],
  // The crystals of a mage are violet, however fine they are.
  gem: [kit.job === 2 ? 0x7a30c8 : (gems[kit.trim(slot)] ?? kit.stone), paint('gem')],
});

// Their enemies, and people of other callings, wear the common outfit. Shapes are kept by name, so ours get
// names of their own.
const outfits = { plate: warden, leather: ranger, robe: sage };
const dressed = ({ hero, style }) => (hero && outfits[style]) || {};
const wear = Object.fromEntries(
  [...new Set(Object.values(outfits).flatMap(Object.keys))].map((part) => [
    part,
    (fit) => {
      const own = dressed(fit.kit)[part];
      if (!own) return outfit[part](fit);
      own({ ...fit, piece: (name, make) => fit.piece('leaf ' + name, make) });
    },
  ]),
);

export const elf = {
  name: 'elf',
  ...wear,
  arms,
  roles,
  guard: leafGuard,
  hair: [his, hers],
  ears,
  // Where the painted breastplate ends, as a height on the trunk, from the front (0) to the spine (1).
  breast: [
    [0, 0.38],
    [0.1, 0.42],
    [0.3, 0.4],
    [0.46, 0.3],
    [0.54, 0.31],
    [0.78, 0.42],
    [1, 0.475],
  ],
  // The hem of the cloak, as a share of hip height above the straight one. `c` counts columns and `u` runs
  // from -1 to 1.
  hem: (c, u) => 0.11 * abs(cos(u * PI * 1.5)) + 0.05 * (1 - u * u),
};
