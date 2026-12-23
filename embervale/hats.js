import { Flesh } from './builds.js';
import { ball, limb } from './sculpt.js';
import { paint, cell } from './wardrobe.js';
import { stuff } from './forge.js';
import { add, cord, curve, panel, unit, within } from './tailor.js';
import { cast, loft, ribbon } from './plating.js';
import { both, cowl, opening, outward, portrait } from './portraits.js';
import { horn, quill } from './pauldrons.js';

// HATS AND HOODS
//
// What the people of the towns and those who prey on them wear on their heads. Everything is made around the
// painted head: its middle lies at [0, 0.05, -0.02], it is a tenth of a metre wide to either side, the eyes
// are at 0 and the chin at -0.13. A hat with a `crown` presses the hair beneath it into that shape, so any
// hair goes under any hat. One with `covers` hides the hair altogether.
const { sin, cos, PI, abs, hypot, max } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const around = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
const cloth = paint('dress', 'brass'),
  gold = [stuff.gold, paint('armour', 'brass')];
const made = new Map();
const keep = (key, make) => {
  if (!made.has(key)) made.set(key, make());
  return made.get(key);
};

// ——— Hair under a hat ———
// Whatever rises above the brim is pushed inside the crown.
const pressed = new Map();
function press(g, { at, r, brim, lean = 0, band = 0 }) {
  if (!pressed.has(g)) pressed.set(g, new Map());
  const done = pressed.get(g);
  if (!done.has(brim + at[1])) {
    const out = g.clone(),
      { position: v } = out.attributes;
    for (let i = 0; i < v.count; i++) {
      const [x, y, z] = [v.getX(i), v.getY(i), v.getZ(i)],
        over = y - (brim + lean * z);
      if (over < 0 || (band && over > band)) continue;
      const far = hypot((x - at[0]) / r[0], band ? 0 : (y - at[1]) / r[1], (z - at[2]) / r[2]);
      if (far <= 0.94) continue;
      const k = 0.94 / far;
      v.setXYZ(i, at[0] + (x - at[0]) * k, band ? y : at[1] + (y - at[1]) * k, at[2] + (z - at[2]) * k);
    }
    done.set(brim + at[1], out);
  }
  return done.get(brim + at[1]);
}

// ——— Shapes ———
// Turned like a pot: rows of [distance from the middle, height, how far down the paint], from the middle of
// the crown out to the rim. `bend(turn, r)` lifts the brim.
const turned = (rows, region, {
  cols = 24, lean = -0.1, z = -0.022, bend = () => 0, times = 2, tone,
} = {}) => {
  const [c, s] = [cos(lean), sin(lean)];
  const grid = rows.map(([r, y]) =>
    around(cols).map((u) => {
      const turn = -u * 2 * PI,
        [px, py, pz] = [sin(turn) * r * 0.93, y + bend(turn, r) - 0.05, cos(turn) * r * 1.09];
      return [px, py * c - pz * s + 0.05, pz * c + py * s + z];
    }),
  );
  return loft(grid, {
    sharp: () => false,
    t: (r, c) => within(region, 1 - abs(1 - ((c / cols) * times) % 2), rows[r][2]),
    s: (r) => rows[r][3] ?? tone ?? 1,
  });
};
const wrap = (flesh, y, wide, high, region, { slope = 0.1, whole = 0.45, lift = 0.004 } = {}) => {
  const path = around(24).map((u) => {
    const turn = u * 2 * PI,
      way = [sin(turn), 0, cos(turn)],
      from = [0, y - slope * 0.13 * cos(turn), -0.02];
    return add(from, way, flesh.leave(from, way, lift));
  });
  return ribbon(
    path,
    path.map(([x, , z]) => unit([x, 0.08, z + 0.02])),
    wide,
    high,
    { closed: true, region, whole },
  );
};
const scalp = (r = [0.118, 0.13, 0.138]) => new Flesh([ball('', 0, 0.052, -0.026, ...r)]);
// Loose ends of a knot at the back of the head.
const knot = (at, long, region, spread = 0.03, big = 1) => [
  cord(
    [-1, 0, 1].map((s) => add(at, [0.018 * s, 0.01 * abs(s), 0.012 * abs(s) - 0.012], big)),
    [0.018 * big, 0.013 * big],
    { sides: 6, region, span: [0.1, 0.4] },
  ),
  ...[-1, 1].map((s) =>
    panel(5, 2, region, (u, v) => [
      at[0] + s * spread * (0.3 + v) - u * 0.017 * big * (0.7 + 0.7 * v),
      at[1] - long * v * (s > 0 ? 1 : 0.8),
      at[2] - 0.012 - 0.03 * sin(PI * v * 0.8),
      0.9 + 0.12 * u,
    ]),
  ),
];
// An orc's neck is as broad as his shoulders, and the hood lies wide over both.
const hoodFlesh = (broad) =>
  new Flesh([
    ball('', 0, 0.05, -0.028, 0.128, 0.138, 0.148),
    // Its point is drawn out behind, for an orc as far as the crest of his back.
    broad
      ? limb('', [0, 0.13, -0.05, 0.08], [0, 0.16, -0.26, 0.045], { k: 0.08 })
      : limb('', [0, 0.13, -0.05, 0.06], [0, 0.09, -0.19, 0.026], { k: 0.08 }),
    limb('', [0, 0.0, -0.03, 0.13], [0, -0.17, -0.05, 0.15], { k: 0.07 }),
    broad
      ? limb('', [0.05, -0.26, -0.05, 0.14], [0.12, -0.3, -0.05, 0.13], { k: 0.08 })
      : limb('', [0.03, -0.24, -0.05, 0.13], [0.09, -0.31, -0.045, 0.1], { k: 0.07 }),
    ball('', 0, 0.1, 0.075, 0.094, 0.05, 0.078, { k: 0.05 }),
  ]);
const hoodRows = (deep, broad) => [
  { y: 0.05, pitch: 1.57 },
  { y: 0.05, pitch: 1.15 },
  { y: 0.05, pitch: 0.68 },
  { y: 0.084 },
  { y: 0.0832, open: 0.44 - deep, z: 0 },
  { y: 0.04, open: 0.66 - deep, z: 0 },
  { y: -0.02, open: 0.8 - deep, z: 0 },
  { y: -0.09, open: 0.8 - deep },
  { y: -0.16, open: 0.6 - deep, lift: 0.012 },
  { y: -0.215, open: 0.22, lift: 0.014, tone: 0.92 },
  ...(broad
    ? [{ y: -0.27, open: 0.14, lift: 0.024 }, { y: -0.35, open: 0.1, lift: 0.036 }]
    : [{ y: -0.262, open: 0.14, lift: 0.016 }, { y: -0.315, open: 0.1, lift: 0.004 }]),
];
const hoodOf = (deep, wide, broad) => {
  const flesh = hoodFlesh(broad),
    rows = hoodRows(deep, broad),
    path = curve(opening(flesh, rows), 2);
  return [
    cowl(flesh, rows, cell('hooded'), { ripple: broad ? 0.02 : 0.011, cols: 28 }),
    ribbon(
      path,
      path.map((_, i) => outward(path)(0, i)),
      wide,
      0.012,
      { region: cell('edging'), whole: 0.5 },
    ),
  ];
};

// Each lists what it does to the hair and how to make it: [geometry, colour, paint, second dye] for every
// part.
// What goes around the brow presses the hair in there and nowhere else.
const brow = { at: [0, 0.05, -0.024], r: [0.117, 1, 0.136], brim: 0.036, lean: -0.1, band: 0.05 };
// A strap with two round glasses.
const goggles = (flesh) => {
  const lens = (s) => {
    const at = [0.046 * s, 0.088, 0.1],
      way = unit([0.42 * s, 0.4, 1]);
    const tube = (from, to, r, region = cell('edging')) =>
      cord([add(at, way, from), add(at, way, (from + to) / 2), add(at, way, to)], r, {
        sides: 10,
        region,
        up: [0, 1, 0],
      });
    return [
      [tube(-0.02, 0.03, 0.036), ...gold],
      [tube(0.02, 0.0325, 0.028, cell('ice')), 0x4f8f9c, paint('gem')],
    ];
  };
  return [
    [wrap(flesh, 0.078, 0.03, 0.012, cell('strap'), { slope: -0.12 }), 0x4a3628, cloth],
    ...lens(-1),
    ...lens(1),
  ];
};
const shapes = {
  // Wide and shaggy at the rim, against the sun.
  straw: {
    crown: { at: [0, 0.06, -0.022], r: [0.122, 0.12, 0.142], brim: 0.062, lean: 0.1 },
    parts: ({ hatBand }) => {
      const bend = (turn, r) => max(0, r - 0.15) * (0.24 * cos(turn * 2) + 0.05 * sin(turn * 9) - 0.12);
      return [
        [
          turned(
            [
              [0, 0.184, 0], [0.06, 0.18, 0.12], [0.112, 0.156, 0.3], [0.13, 0.11, 0.48],
              [0.136, 0.066, 0.6, 0.6], [0.19, 0.062, 0.72], [0.262, 0.052, 0.94, 1.05],
              [0.27, 0.046, 1, 0.7], [0.19, 0.052, 0.7, 0.5], [0.12, 0.056, 0.5, 0.4],
            ],
            cell('straw'),
            { bend },
          ),
          0xc9a45c, cloth,
        ],
        [
          turned(
            [[0.133, 0.118, 0.1], [0.14, 0.112, 0.2], [0.142, 0.074, 0.8], [0.137, 0.066, 0.9]],
            cell('homespun'),
          ),
          hatBand, cloth,
        ],
      ];
    },
  },
  // Soft felt, turned up on one side, with a long feather.
  felt: {
    crown: { at: [0, 0.06, -0.022], r: [0.12, 0.13, 0.14], brim: 0.066, lean: 0.1 },
    parts: ({ hatDye, hatBand, feather = 0xd8d0c0 }) => {
      const bend = (turn, r) => max(0, r - 0.145) * (0.9 * max(0, -sin(turn)) ** 2 + 0.12 * cos(turn * 2));
      const plume = curve(
        [[-0.13, 0.09, 0.03], [-0.17, 0.17, -0.03], [-0.17, 0.25, -0.12], [-0.12, 0.27, -0.21]],
        3,
      );
      return [
        [
          turned(
            [
              [0, 0.172, 0.5], [0.05, 0.184, 0.4], [0.098, 0.184, 0.3], [0.118, 0.15, 0.1], [0.13, 0.1, 0.4],
              [0.136, 0.07, 0.6, 0.6], [0.18, 0.066, 0.75], [0.224, 0.062, 0.94, 1.1], [0.23, 0.056, 1, 0.7],
              [0.17, 0.056, 0.7, 0.5], [0.12, 0.06, 0.5, 0.4],
            ],
            cell('homespun'),
            { bend, times: 4, tone: 1.25 },
          ),
          hatDye, cloth,
        ],
        [
          turned(
            [[0.128, 0.116, 0.05], [0.138, 0.11, 0.15], [0.14, 0.078, 0.85], [0.134, 0.07, 0.95]],
            cell('strap'),
            { times: 2 },
          ),
          hatBand, cloth,
        ],
        [panel(plume.length - 1, 4, cell('leaf'), (u, v, r) => [
          plume[r][0] + 0.004 * abs(u), plume[r][1] + u * 0.03 * sin(PI * (0.12 + 0.84 * v)) ** 0.7,
          plume[r][2] - 0.4 * abs(u) * 0.03, 1,
        ]), feather, paint('cloth')],
      ];
    },
  },
  // A flat woollen cap with a small peak.
  flat: {
    crown: { at: [0, 0.05, -0.03], r: [0.122, 0.092, 0.14], brim: 0.066, lean: 0.12 },
    parts: ({ hatDye }) => {
      const bend = (turn, r) => r * (0.09 * cos(turn) - 0.1 * max(0, -cos(turn)));
      return [
        [
          turned(
            [
              [0, 0.15, 0], [0.07, 0.152, 0.2], [0.13, 0.142, 0.45], [0.162, 0.118, 0.7],
              [0.152, 0.092, 0.86, 0.8], [0.124, 0.078, 0.96, 0.6], [0.128, 0.06, 1, 0.9],
              [0.118, 0.054, 0.94, 0.5],
            ],
            cell('homespun'),
            { bend, times: 4, z: -0.018, tone: 1.35 },
          ),
          hatDye, cloth,
        ],
        [cast((s, u) => {
          const turn = (u - 0.5) * 2.1,
            r = lerp(0.12, 0.12 + 0.07 * cos(turn * 0.8), s);
          return [sin(turn) * r * 0.95, 0.076 - 0.034 * s * s, cos(turn) * r * 1.12 - 0.02];
        }, { rows: [0, 0.5, 1], cols: around(8), thick: 0.01, region: cell('tanned'), shut: ['top'] }),
        hatDye, cloth],
      ];
    },
  },
  // A square of cloth tied behind the head.
  kerchief: {
    crown: { at: [0, 0.05, -0.03], r: [0.117, 0.126, 0.134], brim: 0.02, lean: -0.55 },
    parts: ({ hatDye }, bull, race) => {
      // It sags over the back of the head, where the hair fills it.
      const flesh = new Flesh([
        ball('', 0, 0.052, -0.026, 0.12, 0.13, 0.138),
        ball('', 0, 0.03, -0.112, 0.108, 0.09, 0.078, { k: 0.05 }),
      ]);
      const rows = [
        { y: 0.05, pitch: 1.57 }, { y: 0.05, pitch: 1.15 }, { y: 0.05, pitch: 0.78 },
        { y: 0.05, pitch: 0.46 },
        { y: 0.074 }, { y: 0.0735, open: 0.62 }, { y: 0.054, open: 1.08 }, { y: 0.02, open: 1.5 },
        { y: -0.03, open: 1.98 },
        { y: -0.06, open: 2.4 },
      ];
      const path = curve(opening(flesh, rows), 2);
      return [
        [cowl(flesh, rows, cell('kerchief'), { ripple: 0.012, cols: 28 }), hatDye, cloth],
        [
          ribbon(
            path,
            path.map((_, i) => outward(path)(0, i)),
            0.026,
            0.01,
            { region: cell('homespun'), whole: 0.6 },
          ),
          hatDye, cloth,
        ],
        // The knot sits beside the plait. An elf's hair falls over hers.
        ...(race === 1 ? [] : knot([0.074, -0.022, -0.166], 0.15, cell('homespun'), 0.05, 1.5)).map(
          (g) => [g, hatDye, cloth],
        ),
      ];
    },
  },
  // A strip of cloth to keep the sweat out of the eyes.
  band: {
    crown: brow,
    parts: ({ hatBand, hatDye = hatBand }, bull) => [
      // An orc wears it over his hairline.
      [
        bull
          ? wrap(scalp([0.106, 0.13, 0.122]), 0.084, 0.06, 0.012, cell('homespun'))
          : wrap(scalp([0.116, 0.13, 0.136]), 0.062, 0.042, 0.012, cell('homespun')),
        hatDye,
        cloth,
      ],
      ...knot([0.02, 0.062, -0.168], 0.17, cell('homespun')).map((g) => [g, hatDye, cloth]),
    ],
  },
  // A flyer's cap of soft hide with goggles pushed up on it.
  goggles: {
    covers: 'helm',
    parts: ({ hatDye }) => {
      const flesh = new Flesh([
        ball('', 0, 0.052, -0.026, 0.12, 0.132, 0.14),
        limb('', [0, 0, -0.02, 0.114], [0, -0.13, -0.02, 0.106], { k: 0.05 }),
      ]);
      const rows = [
        { y: 0.05, pitch: 1.57 }, { y: 0.05, pitch: 1.1 }, { y: 0.05, pitch: 0.66 }, { y: 0.05, pitch: 0.3 },
        { y: 0.05, lift: 0.002 }, { y: 0.0495, open: 0.72, lift: 0.002 }, { y: 0, open: 0.98 },
        { y: -0.05, open: 0.96 },
        { y: -0.1, open: 0.8 }, { y: -0.135, open: 0.72, lift: 0.004 },
      ];
      const path = curve(opening(flesh, rows), 2);
      return [
        [cowl(flesh, rows, cell('tanned'), { cols: 24 }), hatDye, cloth],
        [
          ribbon(
            path,
            path.map((_, i) => outward(path)(0, i)),
            0.024,
            0.012,
            { region: cell('strap'), whole: 0.5 },
          ),
          hatDye, cloth,
        ],
        ...goggles(flesh),
      ];
    },
  },
  // Goggles alone, for whoever has too much hair for the cap.
  lenses: {
    crown: brow,
    parts: () => goggles(scalp([0.106, 0.13, 0.122])),
  },
  // A hood drawn up against the weather, or against being known.
  hood: {
    covers: 'hood',
    parts: ({ hatDye, rim = 'brass' }, broad) => {
      const [g, edge] = hoodOf(0, 0.02, broad);
      return [[g, hatDye, cloth], [edge, stuff.gold, paint('armour', rim)]];
    },
  },
  // The same with a rag over nose and mouth.
  mask: {
    covers: 'hood',
    parts: ({ hatDye, maskDye }, broad) => {
      const [g] = hoodOf(0, 0.02, broad);
      const flesh = new Flesh([
        ball('', 0, -0.03, 0.0, 0.094, 0.1, 0.114),
        ball('', 0, -0.036, 0.094, 0.026, 0.03, 0.03, { k: 0.04 }),
        ball('', 0, -0.105, 0.062, 0.05, 0.05, 0.056, { k: 0.05 }),
      ]);
      const rag = panel(6, 12, cell('homespun'), (u, v) => {
        const turn = u * 1.35,
          y = lerp(-0.014 + 0.012 * abs(u), -0.16 - 0.05 * (1 - abs(u)), v),
          way = [sin(turn), 0, cos(turn)],
          from = [0, max(-0.115, y), -0.01];
        const at = add(from, way, flesh.leave(from, way, 0.01 + 0.014 * v));
        return [at[0], y, at[2], 0.92 + 0.14 * sin(v * 14 + u * 3)];
      });
      return [[g, hatDye, cloth], [rag, maskDye, cloth]];
    },
  },
  // The deep hood of the cult, edged with metal and drawn up to a point.
  cowl: {
    covers: 'hood',
    parts: ({ hatDye, rim }, broad) => {
      const [g, edge] = hoodOf(0.1, 0.034, broad);
      const third = [
        [0, 0.118, 0.126], [0.024, 0.092, 0.136], [0, 0.056, 0.142], [-0.024, 0.092, 0.136],
        [0, 0.118, 0.126],
      ];
      return [
        [g, hatDye, cloth],
        [edge, stuff.gold, paint('armour', rim)],
        [
          ribbon(
            third,
            third.map(() => [0, 0.3, 1]),
            0.012,
            0.012,
            { closed: true, region: cell('edging'), whole: 0.4 },
          ),
          stuff.gold, paint('armour', rim),
        ],
      ];
    },
  },
  // An iron pot with a noseguard, cheek plates and whatever was found to put on top.
  pot: {
    covers: 'helm',
    parts: ({ metal, rim, horns, crest, ice }) => {
      const flesh = new Flesh([
        ball('', 0, 0.054, -0.026, 0.12, 0.134, 0.142),
        limb('', [0, 0.0, -0.016, 0.112], [0, -0.13, -0.016, 0.108], { k: 0.05 }),
      ]);
      const rows = [
        { y: 0.05, pitch: 1.57 }, { y: 0.05, pitch: 1.1 }, { y: 0.05, pitch: 0.66 }, { y: 0.05, pitch: 0.26 },
        { y: 0.036, lift: 0.004 }, { y: 0.0355, open: 0.84, lift: 0.004 },
        { y: 0.0, open: 0.94, lift: 0.003 },
        { y: -0.05, open: 0.86, lift: 0.002 }, { y: -0.1, open: 0.62, lift: 0.004 },
        { y: -0.15, open: 0.66, lift: 0.014 },
      ];
      const iron = [metal, paint('armour', rim)],
        path = curve(opening(flesh, rows), 2),
        over = (pitch, lift = 0) => {
          const way = [0, sin(pitch), cos(pitch)];
          return [add([0, 0.05, -0.02], way, flesh.leave([0, 0.05, -0.02], way, lift)), way];
        };
      const line = around(9).map((t) => over(lerp(0.24, 2.9, t)));
      const list = [
        [cowl(flesh, rows, cell('scrap'), { cols: 24 }), ...iron],
        [
          ribbon(
            path,
            path.map((_, i) => outward(path)(0, i)),
            0.026,
            0.012,
            { region: cell('edging'), whole: 0.5 },
          ),
          ...iron,
        ],
        [
          ribbon(
            line.map(([at]) => at),
            line.map(([, way]) => way),
            0.042,
            0.014,
            { region: cell('edging'), whole: 0.5 },
          ),
          ...iron,
        ],
        [wrap(flesh, 0.048, 0.03, 0.012, cell('edging'), { slope: 0.12, lift: 0.006 }), ...iron],
        // The noseguard.
        [cast((s, u) => [
          (u - 0.5) * lerp(0.03, 0.044, s) * (1 - 0.5 * max(0, s - 0.7)), lerp(0.05, -0.045, s),
          0.128 + 0.012 * s - 0.05 * abs(u - 0.5),
        ], {
          rows: [0, 0.6, 1], cols: [0, 0.5, 1], thick: 0.012, region: cell('edging'), shut: ['top'],
        }), ...iron],
      ];
      if (horns)
        for (
          const { horn: h, collar } of [
            horn(
              [[0.112, 0.085, -0.01], [0.17, 0.1, 0.0], [0.215, 0.16, 0.02], [0.2, 0.25, 0.05]],
              0.03,
              { sides: 7, socket: cell('edging') },
            ),
          ]
        )
          for (const [g, h2] of [...both(h).map((g) => [g, 1]), ...both(collar).map((g) => [g, 0])])
            list.push(h2 ? [g, horns, paint('cloth')] : [g, ...iron]);
      if (crest)
        for (let i = 0; i < 5; i++) {
          const [at, way] = over(lerp(0.75, 2.6, i / 4), -0.006),
            tip = add(add(at, way, crest * (1 - 0.16 * abs(i - 1.4))), [0, 0, -0.035 * i]);
          list.push([quill(at, tip, 0.036, [1, 0, 0], cell('axehead'), 0.16), ...iron]);
        }
      if (ice)
        for (
          const [pitch, side, long] of [
            [0.9, 0, 0.16], [1.2, 0.07, 0.12], [1.2, -0.07, 0.13], [1.6, 0.03, 0.17], [1.9, -0.05, 0.11],
          ]
        ) {
          const [at, way] = over(pitch, -0.01);
          list.push(
            [
              quill(
                [at[0] + side * 0.7, at[1] - abs(side) * 0.2, at[2]],
                add([at[0] + side * 1.7, at[1], at[2]], way, long),
                0.022,
                [0.2, 0, 1],
                cell('ice'),
                0.3,
              ),
              ice, paint('gem'),
            ],
          );
        }
      return list;
    },
  },
};

// No hat goes over the topknot of an orc, so he wears something else around his brow.
const swaps = { felt: 'band', flat: 'band', straw: 'band', kerchief: 'band', goggles: 'lenses' };
// The head, its hair and whatever `garb` puts on it.
export function hats({ p, kit, weights, race, woman, bull }, garb) {
  const name = (bull && swaps[garb.hat]) || garb.hat,
    hat = shapes[name];
  p.pin(kit.house.nod?.(kit.a.joints) ?? weights.head);
  // The face stays as it is.
  const face = paint('raw'),
    under = hat?.crown ? (g, ...rest) => p(rest.at(-1) === face ? g : press(g, hat.crown), ...rest) : p;
  const worn = {
    [hat?.covers ?? name]: ({ h }) => {
      const parts = keep([name, race, woman, kit.look, garb.name].join(), () => hat.parts(garb, bull, race));
      for (const [g, color, tile, accent = 0] of parts) {
        p.accent(accent);
        p(g, color, ...h.at, ...h.size, 0, 0, 0, tile);
      }
    },
  };
  portrait(under, {
    ...kit,
    hero: true,
    house: { ...kit.house, headgear: hat ? worn : {} },
    hat: hat ? hat.covers ?? name : '',
    trim: 'brass',
    accent: kit.lining,
    grade: 1,
  });
}
