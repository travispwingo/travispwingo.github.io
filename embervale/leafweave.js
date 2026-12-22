import * as outfit from './outfit.js';
import { almond, arsenal, board, reflect } from './armoury.js';
import { bind, bones } from './attire.js';
import { arch, run, sym } from './brushwork.js';
import { flapPins, pattern, skirtPins } from './drapery.js';
import { footwear } from './footwear.js';
import { bodiceSize, folio, stuff } from './forge.js';
import { banner, cloaking, lit, sigil } from './garments.js';
import { mount } from './ornaments.js';
import { gem, plated, quill, scaled, stone } from './pauldrons.js';
import { cast, slate } from './plating.js';
import { both, cap, circlet, fan, lock, ring, round, seat } from './portraits.js';
import { ball, hue } from './sculpt.js';
import {
  add,
  blade,
  bodice,
  cord,
  cross,
  curve,
  ease,
  frond,
  gown,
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
import { cell, paint } from './wardrobe.js';

const { sin, cos, PI, abs, min, max } = Math;

// Heraldry, drawn from one half and mirrored.
const badge = {
  fill: [
    'M0 -112Q9 -98 12 -84Q24 -92 30 -84Q22 -72 24 -62Q42 -72 50 -60Q36 -48 34 -36' +
      'Q54 -40 60 -26Q40 -18 30 -4Q42 0 40 12Q20 14 6 30L0 34Z',
    'M10 66Q26 22 66 26Q58 62 10 78Z',
    'M10 98Q34 68 58 84Q42 108 8 108Z',
  ],
  line: ['M0 30V128'],
};

// ——— Paint ———
const { light, rich } = folio('elf');
light('torso-elf', ...bodiceSize, (e) => {
  // A fitted green bodice sewn from long leaves, with skin at the throat.
  e.wash('base', 0.62, 0.5, 0.4, 0.34);
  e.scumble(4, 20, 60, 0.07);
  const leaves = () => {
    for (let row = 4; row >= 0; row--)
      for (let i = -3; i <= 3; i++) {
        const x = i * 34 + (row % 2) * 17,
          y = 118 + row * 32,
          h = 50;
        e.slab(
          `M${x} ${y + h}Q${x + 23} ${y + 12} ${x + 15} ${y - 22}` +
            `H${x - 15}Q${x - 23} ${y + 12} ${x} ${y + h}Z`,
          lit(0.32, 0.56, 0.42, y - 10, y + h),
          { drop: 0.5, rim: 0.7, width: 2 },
        );
        e.line(`M${x} ${y - 6}V${y + h - 6}`, 0.86, 1.6, 0.55);
        e.line(`M${x + 2} ${y - 6}V${y + h - 8}`, 0.08, 1.4, 0.5);
      }
  };
  e.within([224, 0], () => {
    leaves();
    e.slab(
      sym([
        [0, 62],
        [22, 44, 10],
        [50, 34, 8],
        [92, 44, 16],
        [104, 96, 26],
        [66, 128, 26],
        [22, 136, 16],
        [0, 122],
      ]),
      lit(0.86, 0.6, 0.3, 40, 136),
    );
    e.halves(0, () => {
      e.soft('M48 80m-24 0a24 20 0 1 0 48 0a24 20 0 1 0 -48 0', 1, { blur: 20, alpha: 0.5 });
      e.band(
        run([
          [4, 118],
          [30, 112],
          [58, 92],
          [72, 60],
          [70, 40],
        ]),
        5,
        { drop: 0.45 },
      );
      e.band(
        run([
          [104, 92],
          [84, 118],
          [56, 132],
          [24, 134],
          [6, 120],
          [2, 150],
          [12, 190],
          [4, 240],
        ]),
        7,
      );
      e.band(
        run([
          [100, 150],
          [70, 176],
          [52, 220],
          [56, 272],
        ]),
        5,
        { drop: 0.45 },
      );
    });
    e.fill(
      sym([
        [0, 58],
        [24, 40, 12],
        [52, 26],
        [52, -9],
        [0, -9],
      ]),
      lit(0.7, 0.6, 0.42, 0, 58),
      'accent',
    );
    e.soft('M0 20V60', 0, { width: 4, blur: 8, alpha: 0.5 });
    e.band(
      arch([
        [0, 62],
        [24, 45],
        [54, 28],
        [70, 30],
      ]),
      7,
    );
  });
  for (const x of [0, 448])
    e.within([x, 0], () => {
      leaves();
      e.slab(
        sym([
          [0, 96],
          [40, 60, 14],
          [104, 40],
          [106, 96, 20],
          [50, 136, 20],
          [0, 152],
        ]),
        lit(0.72, 0.52, 0.32, 40, 150),
      );
      e.band(
        arch([
          [0, 152],
          [50, 134],
          [104, 98],
        ]),
        7,
      );
      e.band(
        arch([
          [0, 98],
          [40, 62],
          [104, 42],
        ]),
        6,
      );
    });
});
light('shield-leaf', 256, 320, (e) => {
  e.wash('base', 0.8, 0.64, 0.46, 0.3);
  e.soft('M128 0V320', 1, { width: 44, blur: 60, alpha: 0.4 });
  // Veins sweep from the spine to the rim.
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const y = 270 - i * 46,
        vein = `M128 ${y}Q${128 + s * 60} ${y - 14} ${128 + s * 130} ${y - 66}`;
      e.soft(vein, 0, { width: 5, blur: 8, alpha: 0.6 });
      e.within([0, 7], () => e.soft(vein, 1, { width: 4, blur: 8, alpha: 0.4 }));
    }
  e.band('M128 -6V326', 6);
  sigil(e, badge, 128, 140, 84);
});
light('tabard-elf', 144, 288, (e) => banner(e, badge));
light('cloak-elf', 384, 416, (e) => cloaking(e, badge, 2));

// ——— The heroine of the menu, unwrapped from the painting ———
// Points are in pixels of the picture. What it does not show is painted by hand with its own colours.
const lerp = (a, b, t) => a + (b - a) * t;
const around = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
// Gold thread is redder than the green cloth it is sewn on.
const threads = (r, g) => ease(0.03, 0.13, r - g);
const swatches = {
  cloth: ['base', 'green', [645, 690, 30, 42]],
  leaf: ['base', 'green', [744, 164, 18, 8], { force: 0.5 }],
  gold: ['trim', 'gold', [655, 400, 5, 150]],
  hide: ['base', 'hide', [735, 695, 14, 30], { force: 0.6 }],
  // From her own knee, because to look at another hero takes far longer.
  steel: ['base', 'steel', [582, 566, 9, 20], { force: 0.3 }],
};
const grained = (e, ...names) => {
  for (const name of names) e.grain(...swatches[name]);
};
// A smooth line through points, as text, so that a shape can be closed behind it.
const sweep = (points) => {
  const at = (i) => points[min(points.length - 1, max(0, i))];
  return points.slice(1).reduce((path, [x, y], i) => {
    const [a, b, d] = [at(i - 1), at(i), at(i + 2)];
    return `${path}C${b[0] + (x - a[0]) / 6} ${b[1] + (y - a[1]) / 6} ` +
      `${x - (d[0] - b[0]) / 6} ${y - (d[1] - b[1]) / 6} ${x} ${y}`;
  }, `M${points[0].join(' ')}`);
};
// A leaf of gold thread that points `turn` degrees from straight up.
const spray = (e, x, y, long, turn) =>
  e.within([x, y, long / 40, long / 40, (turn * PI) / 180], () => {
    const leaf = 'M0 2Q-11 -6 -12 -17L-7 -18Q-10 -26 0 -40Q10 -26 7 -18L12 -17Q11 -6 0 2Z';
    e.soft(leaf, 0, { blur: 6, alpha: 0.6, dy: 2 });
    e.fill(leaf, lit(0.74, 0.6, 0.42, -40, 0), 'trim');
    e.line('M0 -2V-32M0 -10L-7 -16M0 -10L7 -16', 0.12, 1.8, 0.6);
    e.line('M-10 -16Q-9 -8 -2 -1M-6 -20Q-7 -28 0 -38', 0.98, 1.5, 0.75);
  });
// A stem of thread along points of the cell, with leaves to both sides and one at its end.
const vine = (e, points, size, side = 1) => {
  const way = run(points),
    turn = ([x, y], [X, Y]) => (Math.atan2(X - x, y - Y) * 180) / PI;
  e.soft(way, 0, { width: 6, blur: 5, alpha: 0.5, dy: 2 });
  e.line(way, 0.56, size * 0.13, 1, 'trim');
  e.within([-0.8, -0.8], () => e.line(way, 0.95, size * 0.04, 0.8));
  points.slice(1, -1).forEach((at, i) => {
    const [before, after] = [points[i], points[i + 2]],
      k = i % 2 ? side : -side;
    spray(e, ...at, size * (0.8 + 0.2 * (i % 2)), turn(before, after) + 48 * k);
    const [x, y] = at.map((n, c) => (n + before[c]) / 2);
    spray(e, x, y, size * 0.6, turn(before, at) - 56 * k);
  });
  spray(e, ...points.at(-1), size, turn(...points.slice(-2)));
};
// A long leaf with a gilded edge and rib, `w` wide and `h` tall from its root at (x, y). It points down where
// `h` is negative.
const bough = (e, x, y, w, h, lean = 0) => {
  const leaf =
    `M${x} ${y}Q${x - w * 0.9} ${y - h * 0.35} ${x + lean} ${y - h}` +
    `Q${x + w * 0.9} ${y - h * 0.45} ${x} ${y}Z`;
  e.slab(leaf, lit(0.7, 0.52, 0.34, min(y - h, y), max(y - h, y)), { drop: 0.7, rim: 0.9, width: 2 });
  e.clip(leaf, () => {
    for (let i = 1; i < 7; i++) {
      const at = y - (h * i) / 7,
        mid = x + (lean * i) / 7,
        dy = -Math.sign(h) * 14;
      for (const k of [-1, 1]) {
        e.line(
          `M${mid} ${at}Q${mid + k * w * 0.3} ${at + dy} ${mid + k * w * 0.6} ${at + dy * 2}`,
          0.1,
          2,
          0.5,
        );
        e.line(
          `M${mid} ${at + 2}Q${mid + k * w * 0.3} ${at + dy + 2} ${mid + k * w * 0.6} ${at + dy * 2 + 2}`,
          0.88,
          1.4,
          0.4,
        );
      }
    }
  });
  e.line(leaf, 0.05, 6, 0.9);
  e.line(leaf, 0.56, 4, 1, 'trim');
  e.within([-0.8, -1], () => e.line(leaf, 0.95, 1.4, 0.8));
  e.line(`M${x} ${y}Q${x + lean * 0.2} ${y - h * 0.5} ${x + lean} ${y - h * 0.92}`, 0.62, 2.6, 1, 'trim');
};
// The thin inner line along a border. It is the one thing in a cell that tells how fine a piece is.
const inlay = (e, d, width = 2.4) => {
  e.line(d, 0.03, width + 2.6, 0.9);
  e.line(d, 0.6, width, 1, 'accent');
  e.within([-0.5, -0.7], () => e.line(d, 0.95, width * 0.4, 0.8));
};
// Leaves woven into the cloth itself, in staggered rows between the borders. Only the light picks them out.
const damask = (e, [x0, y0, x1, y1], step = 40) => {
  const leaf = 'M0 14Q-10 4 -7 -6Q-4 -14 0 -20Q4 -14 7 -6Q10 4 0 14Z';
  for (let row = 0, y = y0; y < y1; y += step * 0.62, row++)
    for (let x = x0 + (row % 2) * step * 0.5; x < x1; x += step)
      for (const [turn, size] of [[0, 1], [-0.95, 0.72], [0.95, 0.72]])
        e.within([x + 8 * sin(turn), y - 4 * abs(turn), (size * step) / 52, undefined, turn], () => {
          e.soft(leaf, 0, { blur: 3, alpha: 0.4, dy: 1.5 });
          e.soft(leaf, 0.95, { blur: 2, alpha: 0.3 });
          e.line('M0 12V-14', 0.08, 1.4, 0.35);
        });
};
// The signs of the two callings, `r` across.
const star = (e, x, y, r) =>
  e.within([x, y, r / 40, r / 40], () => {
    e.line('M0 0m-27 0a27 27 0 1 0 54 0a27 27 0 1 0 -54 0', 0.05, 7);
    e.line('M0 0m-27 0a27 27 0 1 0 54 0a27 27 0 1 0 -54 0', 0.6, 4, 1, 'trim');
    const rays = around(16)
      .slice(1)
      .map((t, i) => {
        const long = i % 2 ? 9 : i % 4 ? 24 : 40;
        return `${i ? 'L' : 'M'}${long * sin(2 * PI * t + PI / 8)} ${-long * cos(2 * PI * t + PI / 8)}`;
      })
      .join('');
    e.slab(rays + 'Z', lit(0.86, 0.66, 0.46, -40, 40), { kind: 'trim', rim: 1, width: 1.6 });
    e.line('M0 -36V36M-36 0H36', 0.98, 1.6, 0.8);
  });
const sun = (e, x, y, r) =>
  e.within([x, y, r / 40, r / 40], () => {
    for (let i = 0; i < 16; i++)
      e.within([0, 0, 1, 1, (i * PI) / 8], () => {
        const ray = i % 2 ? 'M-5 -17Q-7 -26 2 -33Q7 -24 5 -17Z' : 'M-6 -17L0 -41L6 -17Z';
        e.slab(ray, lit(0.8, 0.6, 0.46, -40, -16), { kind: 'trim', rim: 1, width: 1.4 });
      });
    const disc = 'M0 0m-18 0a18 18 0 1 0 36 0a18 18 0 1 0 -36 0';
    e.slab(disc, lit(0.96, 0.74, 0.5, -18, 18), { kind: 'trim', rim: 1, width: 2 });
    e.line('M0 0m-12 0a12 12 0 1 0 24 0a12 12 0 1 0 -24 0', 0.16, 1.8, 0.8);
  });

// How far down the trunk her neckline lies, from the front (0) around to the spine (1): two cups that meet in
// a point.
const neckline = [
  [0, 0.25],
  [0.05, 0.225],
  [0.11, 0.196],
  [0.18, 0.186],
  [0.25, 0.194],
  [0.33, 0.222],
  [0.5, 0.25],
  [0.7, 0.215],
  [1, 0.2],
];
const onNeck = (u) => look(neckline, abs(u - 0.5) * 2)[0];
// Bodices, robes and cloaks are painted from the middle of the front, or of the back, around to the other
// side and are worn twice, once turned over.
//
// The bodice, from a little above the neckline down to the crotch. `bodiceAt` turns heights on the trunk into
// heights in this cell.
const bodiceAt = (v) => (v - 0.12) / 0.88;
rich('leaf-bodice', 240, 320, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.44, 0.42, 0.42, 0.42, 0.46);
  // The flanks are sewn from leaves, and the back is laced between two gilded ribs.
  bough(e, 172, 200, 42, 150, -6);
  bough(e, 136, 218, 36, 118, 10);
  bough(e, 176, 316, 46, 150, -4);
  bough(e, 134, 326, 40, 130, 4);
  e.fill('M212 -9H249V330H212Z', 0.2);
  for (let y = 30; y < 300; y += 26) {
    e.line(`M246 ${y + 18}L208 ${y}M246 ${y}L208 ${y + 18}`, 0.03, 6, 0.8);
    e.line(`M246 ${y + 17}L208 ${y - 1}M246 ${y - 1}L208 ${y + 17}`, 0.66, 3, 1, 'trim');
  }
  e.band(run([[204, -6], [212, 110], [210, 200], [194, 330]]), 9);
  // Cups of polished green, with a bright window in each and leaves of light that follow the swell.
  const cup = sweep([
    [0, 60], [30, 40], [66, 34], [104, 48], [128, 62], [106, 80], [84, 94], [62, 99], [30, 90], [6, 74],
  ]);
  e.fill(cup + 'Z', lit(0.7, 0.58, 0.34, 34, 98));
  e.clip(cup + 'Z', () => {
    e.soft('M66 32m-34 0a34 20 0 1 0 68 0a34 20 0 1 0 -68 0', 0.9, { blur: 22, alpha: 0.45 });
    e.soft('M20 92Q64 112 112 84', 0, { width: 20, blur: 18, alpha: 0.8 });
    for (const [x, y] of [[30, 38], [50, 34], [72, 34], [96, 40]]) {
      const line = `M62 100Q${lerp(62, x, 0.5) + (x - 62) * 0.4} ${lerp(100, y, 0.5)} ${x} ${y}`;
      e.soft(line, 0, { width: 3, blur: 5, alpha: 0.5 });
      e.line(line, 0.9, 1.3, 0.4);
    }
    e.soft('M46 52Q54 44 66 46Q62 56 50 60Z', 1, { blur: 5, alpha: 0.95 });
    e.soft('M104 58Q112 66 104 78', 1, { width: 4, blur: 5, alpha: 0.6 });
    e.stain('M96 40Q124 62 92 92L112 96L134 60Z', 'gold', { blur: 12, alpha: 0.5 });
  });
  // The front is one long leaf from the breastbone to the belt, veined with thread.
  const front = sweep([
    [0, 118], [34, 104], [50, 128], [46, 168], [47, 206], [56, 250], [48, 330],
  ]) + 'H-9V118Z';
  e.slab(front, lit(0.84, 0.68, 0.54, 110, 300), { drop: 0.5, rim: 0.5 });
  e.clip(front, () => {
    e.soft('M22 120Q30 190 18 300', 1, { width: 14, blur: 20, alpha: 0.35 });
    for (let i = 0; i < 6; i++) {
      const y = 158 + i * 30,
        vein = `M0 ${y}Q20 ${y - 14} 52 ${y - 46}`;
      e.soft(vein, 0, { width: 5, blur: 7, alpha: 0.55 });
      e.line(vein, 0.05, 3, 0.55);
      e.within([0, -1.2], () => e.line(vein, 0.66, 1.7, 1, i % 2 ? 'base' : 'trim'));
    }
  });
  e.line('M0 130V330', 0.05, 5, 0.8);
  e.line('M0 130V330', 0.7, 2.8, 1, 'trim');
  // A second panel to its side: a dark leaf that curls around the ribs.
  const side = sweep([
    [60, 116], [96, 98], [122, 112], [112, 150], [100, 190], [84, 214], [64, 200], [56, 160],
  ]);
  e.slab(side + 'Z', lit(0.72, 0.56, 0.44, 100, 214), { drop: 0.7, rim: 0.7 });
  e.clip(side + 'Z', () => {
    for (const [x, y] of [[118, 112], [116, 138], [110, 162], [102, 186]]) {
      e.line(`M62 ${y + 44}Q80 ${y + 26} ${x} ${y}`, 0.04, 3, 0.65);
      e.line(`M62 ${y + 42}Q80 ${y + 24} ${x} ${y - 2}`, 0.95, 1.4, 0.5);
    }
  });
  e.band(run([[124, 108], [112, 150], [100, 190], [84, 216], [70, 236]]), 5);
  const hip = sweep([[62, 222], [84, 226], [104, 206], [122, 232], [112, 280], [96, 330]]) + 'H50Z';
  e.slab(hip, lit(0.66, 0.5, 0.36, 210, 330), { drop: 0.7, rim: 0.8 });
  e.band(run([[62, 222], [84, 226], [104, 206], [122, 232], [112, 280], [96, 330]]), 5);
  // Bright steel shows in the two eyes below the breastbone, where the gold parts.
  e.slab('M8 116L26 98L36 118L22 132Z', lit(0.98, 0.7, 0.4, 98, 132), { rim: 1, width: 1.6 });
  e.stain('M8 116L26 98L36 118L22 132Z', 'sky', { blur: 2, alpha: 0.7 });
  e.band('M6 112L24 134L38 118', 5);
  e.band(run([[65, 94], [48, 118], [46, 150], [50, 196], [60, 244], [50, 330]]), 9);
  inlay(e, run([[55, 122], [54, 152], [58, 194], [68, 244], [58, 330]]));
  e.band(run([[130, 58], [106, 74], [84, 90], [62, 95], [36, 84], [16, 76], [0, 134]]), 11);
  e.band(run(around(16).map((t) => [240 * t, 320 * bodiceAt(look(neckline, t)[0]) + 5])), 11);
  inlay(e, run(around(16).map((t) => [240 * t, 320 * bodiceAt(look(neckline, t)[0]) + 15])), 2);
});
// A closed coat of leaves for whoever shows no skin: a breastplate of green enamel over lames of steel. It
// runs from the neck to the crotch.
rich('leaf-coat', 240, 320, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.4, 0.36, 0.4, 0.44);
  // Lames cross the belly, each under the one above, and run out over the flanks.
  for (let i = 4; i >= 0; i--) {
    const y = 146 + i * 38,
      edge = `M-9 ${y + 34}L0 ${y + 30}Q34 ${y + 6} ${78 + 4 * i} ${y - 10}`;
    e.slab(`${edge}V${y - 64}H-9Z`, lit(0.36, 0.56, 0.82, y - 26, y + 32), { drop: 0.9, rim: 0.98 });
    e.stain(`${edge}V${y - 30}L0 ${y - 4}H-9Z`, 'steel', { blur: 2, alpha: 1 });
    e.soft(`M14 ${y + 8}L58 ${y - 14}`, 1, { width: 9, blur: 10, alpha: 0.6 });
    e.band(edge, 7);
  }
  // Leaves overlap down the flanks and the back.
  for (const [x, y, h] of [
    [138, 150, 130],
    [208, 130, 120],
    [172, 176, 140],
    [122, 238, 140],
    [214, 226, 130],
    [166, 276, 140],
    [116, 330, 130],
    [214, 330, 130],
  ])
    bough(e, x, y - h, 50, -h, x > 160 ? 4 : -6);
  // The breastplate is one broad leaf to either side, polished along its swell.
  const breast = 'M-9 144L0 136Q52 130 92 100Q124 66 106 -9H-9Z';
  e.slab(breast, lit(0.74, 0.58, 0.36, 0, 134), { drop: 0.95, rim: 0.95 });
  e.clip(breast, () => {
    e.soft('M40 30Q74 50 62 84', 1, { width: 22, blur: 24, alpha: 0.75 });
    e.soft('M104 0Q116 60 84 96', 0, { width: 12, blur: 14, alpha: 0.7 });
    for (const [x, y] of [[100, 2], [98, 34], [80, 70]]) {
      const vein = (o) => `M4 ${122 + o}Q${x * 0.4} ${lerp(122, y, 0.4) + o} ${x} ${y + o}`;
      e.soft(vein(-3), 0, { width: 5, blur: 7, alpha: 0.6 });
      e.line(vein(0), 0.05, 3, 0.7);
      e.line(vein(2), 0.96, 1.6, 0.7);
    }
  });
  vine(e, [[12, 108], [34, 88], [42, 58], [68, 38], [72, 16]], 30);
  inlay(e, 'M-9 128L0 121Q46 116 82 90Q110 60 94 -9', 2.4);
  e.band('M-9 144L0 136Q52 130 92 100Q124 66 106 -9', 12);
  e.band('M-6 5H246', 10);
});
// The upper half of a robe: one side crosses over the other, and the edge that shows is sewn with vines.
rich('leaf-vest', 240, 304, (e) => {
  grained(e, 'cloth', 'gold');
  e.grain('accent', 'green', swatches.cloth[2]);
  e.wash('base', 0.7, 0.62, 0.54, 0.5);
  e.folds([
    [120, -10, 314, -30, 28, 0.8],
    [160, -10, 314, -16, 30, 0.8],
    [204, -10, 314, -4, 30, 0.8],
    [76, 60, 314, -34, 24, 0.7],
  ]);
  damask(e, [100, 40, 250, 300], 38);
  // Between the lapels lies a second layer of cloth, buttoned down the middle.
  e.fill('M-9 -9H70Q46 90 0 170H-9Z', lit(0.42, 0.62, 0.36, 0, 160), 'accent');
  for (let y = 26; y < 140; y += 26) spray(e, 0, y + 12, 24, 0);
  const lapel = 'M70 -9Q46 90 -9 176V220Q80 130 112 -9Z';
  e.soft(lapel, 0, { blur: 14, alpha: 0.8, dy: 5 });
  e.fill(lapel, 0.5);
  vine(e, [[14, 180], [46, 142], [64, 100], [82, 58], [88, 14]], 34);
  e.band('M70 -9Q46 90 -9 176', 9);
  e.band('M112 -9Q80 130 -9 220', 8);
  // Embroidered leaves over the hips and the shoulder blades.
  vine(e, [[36, 300], [64, 262], [70, 220], [98, 188]], 32);
  vine(e, [[232, 40], [206, 74], [186, 58], [160, 88]], 36);
  vine(e, [[236, 230], [210, 200], [214, 164], [190, 134]], 32);
  e.band('M-6 5H246', 10);
});

// Emeralds and their gilded seats: at the throat, on the breast and on the belly. `points` is the outline and
// `share` how much of it the stone fills. Every side of the frame and of the stone turns to the light alone.
const setting = (e, points, share, stone = true) => {
  const n = points.length,
    [cx, cy] = [e.w / 2, e.h / 2],
    at = (k) => points.map(([x, y]) => [lerp(cx, x, k), lerp(cy, y, k)]),
    ring = (k) => `M${at(k).map((p) => p.join(' ')).join('L')}Z`;
  const facet = (i, from, to, tone, kind) => {
    const [a, b, c, d] = [at(to)[i], at(to)[(i + 1) % n], at(from)[(i + 1) % n], at(from)[i]];
    e.fill(`M${a.join(' ')}L${b.join(' ')}L${c.join(' ')}L${d.join(' ')}Z`, tone, kind);
  };
  // Lit from above and from the left.
  const light = (i) => {
    const [[x, y], [X, Y]] = [points[i], points[(i + 1) % n]];
    return 0.5 - 0.36 * ((Y + y - 2 * cy) / e.h) - 0.2 * ((X + x - 2 * cx) / e.w);
  };
  grained(e, 'gold');
  e.wash('trim', 0.4);
  points.forEach((_, i) => facet(i, share, 1.4, 0.16 + 0.8 * light(i), 'trim'));
  e.line(ring(1), 0.97, 3, 0.8);
  e.line(ring(lerp(share, 1, 0.45)), 0.05, 2.4, 0.7);
  e.line(ring(lerp(share, 1, 0.36)), 0.97, 2, 0.8);
  points.forEach(
    (_, i) => facet(i, 0, share, (stone ? 0.5 : 0.6) + 0.5 * (0.5 - light(i)), stone ? 'base' : 'trim'),
  );
  for (const [x, y] of at(share)) e.line(`M${cx} ${cy}L${x} ${y}`, 0.95, 1.8, 0.5);
  e.line(ring(share), 0.03, 4.5, 0.95);
};
rich('leaf-throat', 80, 88, (e) => setting(e, [[40, 0], [80, 44], [40, 88], [0, 44]], 0.62));
rich('leaf-drop', 96, 160, (e) =>
  setting(e, [[48, 0], [62, 40], [96, 50], [70, 78], [48, 160], [26, 78], [0, 50], [34, 40]], 0.6),
);
rich('leaf-diamond', 96, 88, (e) => setting(e, [[48, 0], [96, 44], [48, 88], [0, 44]], 0.6, false));
rich('leaf-gem', 64, 80, (e) =>
  e.lay([[[672, 205], [690, 205]], [[672, 232], [690, 232]]], { dye: 'green', trim: 0, even: 0 }),
);
// A rose of beaten gold: three rings of petals, each lying under the next.
rich('leaf-rose', 128, 128, (e) => {
  grained(e, 'gold');
  e.fill('M-9 -9H137V137H-9Z', 0.4, 'trim');
  for (const [n, r, wide, from] of [[5, 62, 1, 0], [5, 45, 0.86, 0.63], [4, 30, 0.8, 0.2]])
    for (let i = 0; i < n; i++)
      e.within([64, 64, r / 60, r / 60, from + (2 * PI * i) / n], () => {
        const w = 40 * wide,
          petal =
            `M0 4Q${-w * 1.1} -14 ${-w} -42Q${-w * 0.5} -62 0 -57` +
            `Q${w * 0.55} -62 ${w} -42Q${w * 1.1} -14 0 4Z`;
        e.slab(petal, lit(0.98, 0.66, 0.42, -60, 0), { kind: 'trim', drop: 0.9, rim: 1, width: 4 });
        e.line(`M0 -8Q-6 -30 -3 -46M-8 -10Q-20 -28 -18 -42M8 -10Q20 -28 17 -44`, 0.14, 2.4, 0.5);
      });
  e.fill('M64 64m-17 0a17 17 0 1 0 34 0a17 17 0 1 0 -34 0', 0.06);
});
// Round clasps with a star and a sun.
for (const [name, sign] of Object.entries({ star, sun }))
  rich('leaf-' + name, 112, 112, (e) => {
    grained(e, 'gold');
    e.wash('base', 0.3, 0.44);
    sign(e, 56, 56, 46);
    e.band('M56 56m-50 0a50 50 0 1 0 100 0a50 50 0 1 0 -100 0', 9);
  });
// A collar of leaves that part at the throat. The middle of the cell is in front.
rich('leaf-collar', 384, 80, (e) => {
  grained(e, 'gold');
  e.wash('base', 0.5, 0.42, 0.34);
  e.halves(192, () => {
    for (let x = 6; x < 200; x += 44) {
      e.within([x, 0], () => {
        const leaf = 'M-8 86Q-4 30 44 -8Q56 40 40 86Z';
        e.slab(leaf, lit(0.72, 0.5, 0.32, 0, 80), { drop: 0.7 });
        e.line('M14 86Q20 40 42 4', 0.12, 2, 0.7);
        e.line('M16 86Q22 40 43 6', 0.9, 1.4, 0.6);
        e.band('M-8 86Q-4 30 44 -8', 6);
      });
    }
  });
  e.band('M-6 74H390', 10);
  e.band('M-6 5H390', 8);
});

// One leaf of a shoulder, tip down. The mesh cuts its ragged edge, so the green runs to the sides of the cell
// and the gold is beaten along them, thin at the root and broad at the tip.
rich('leaf-petal', 96, 192, (e) => {
  grained(e, 'gold', 'leaf');
  e.fill('M-9 -9H105V201H-9Z', lit(0.14, 0.46, 0.76, 0, 190));
  e.halves(48, () => {
    // Four veins to a side. The blade swells between them and sinks along them.
    for (let y = -10; y < 180; y += 44) {
      const vein = (o) => `M0 ${y + o}Q20 ${y + 6 + o} 54 ${y + 44 + o}`;
      e.soft(vein(24), 1, { width: 14, blur: 14, alpha: 0.5 });
      e.soft(vein(-3), 0, { width: 5, blur: 9, alpha: 0.6 });
      e.line(vein(0), 0.92, 1.5, 0.5);
    }
    const edge = 'M47 -9V96Q48 156 0 192';
    e.soft(edge, 0, { width: 16, blur: 10, alpha: 0.55 });
    e.line(edge, 0.05, 9, 0.7);
    e.line(edge, 0.6, 6, 1, 'trim');
    e.fill('M52 96Q46 158 0 178V201H52Z', lit(0.36, 0.56, 0.7, 96, 192), 'trim');
    e.line('M52 96Q46 158 0 178', 0.05, 2.4, 0.7);
    e.line('M44 -9V96Q46 154 0 188', 0.94, 1.8, 0.8);
  });
  e.soft('M48 -6V190', 0, { width: 10, blur: 8, alpha: 0.7 });
  e.line('M48 -6V190', 0.74, 3.6, 1, 'trim');
  e.line('M47 -6V190', 0.98, 1.4, 0.8);
});
// A plain gold leaf for spurs, crests and tips, with a ridge down the middle.
rich('leaf-gilt', 64, 160, (e) => {
  grained(e, 'gold');
  e.fill('M-9 -9H73V169H-9Z', lit(0.34, 0.46, 0.6, 0, 160), 'trim');
  e.fill('M32 -9H-9V169H32Z', lit(0.46, 0.66, 0.84, 0, 160), 'trim');
  e.halves(32, () => {
    e.line('M24 -6Q26 90 4 150', 0.1, 3, 0.7);
    e.line('M22 -6Q24 88 3 148', 0.92, 1.8, 0.7);
  });
  e.line('M33 -6V160', 0.08, 3, 0.8);
  e.line('M31 -6V160', 1, 2.4, 0.9);
});

// Vambraces: a pointed guard with gilded edges over leather bound around the arm, and a cuff at both ends.
// The guard runs from its front edge to the outer side of the arm.
rich('leaf-bracer', 128, 256, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.66, 0.56, 0.44, 0.52);
  // The painted one is folded over a rib that leaves the ridge at the elbow and meets the edge halfway down.
  e.fill('M134 40Q60 70 -6 150V-9H134Z', lit(0.5, 0.7, 0.8, 0, 130));
  e.fill('M134 40Q60 70 -6 150V270H134Z', lit(0.3, 0.44, 0.56, 40, 256));
  inlay(e, 'M20 -6V230H110', 2.4);
  vine(e, [[104, 222], [72, 200], [80, 164], [50, 132]], 40);
  spray(e, 72, 58, 36, -60);
  e.band('M134 40Q60 70 -6 150', 9);
  e.band('M7 -6V262', 13);
  e.band('M-6 9H134', 16);
  e.band('M-6 246H134', 18);
  e.fill('M116 -6H134V262H116Z', lit(0.8, 0.56, 0.4, 0, 256), 'trim');
  e.line('M116 -6V262', 0.06, 3, 0.9);
  e.line('M125 -6V262', 0.97, 2.4, 0.8);
});
rich('leaf-wrap', 224, 160, (e) => {
  grained(e, 'hide', 'gold');
  e.grain('accent', 'green', swatches.cloth[2]);
  e.wash('base', 0.62, 0.52, 0.46, 0.4);
  // Bands of leather, each lying over the one before.
  for (let y = 34; y < 140; y += 15) {
    e.line(`M-6 ${y + 5}Q56 ${y - 6} 112 ${y + 5}T230 ${y + 5}`, 0.02, 4, 0.7);
    e.line(`M-6 ${y + 1}Q56 ${y - 10} 112 ${y + 1}T230 ${y + 1}`, 0.86, 2.2, 0.55);
  }
  for (const [y, h] of [[-9, 40], [134, 40]]) {
    e.fill(`M-9 ${y}H233V${y + h}H-9Z`, lit(0.66, 0.5, 0.34, y, y + h), 'accent');
    for (let x = -10; x < 230; x += 22) e.line(`M${x} ${y + h}q4 -20 20 -${h}`, 0.1, 2, 0.6);
  }
  e.band('M-6 32H230', 6);
  e.band('M-6 5H230', 7);
  e.band('M-6 134H230', 6);
  e.band('M-6 156H230', 7);
});

// The slanting belt, its buckle, the leaf of leather that holds its end and the green one above each hip.
rich('leaf-belt', 512, 64, (e) => {
  grained(e, 'hide', 'gold');
  e.wash('base', 0.8, 0.68, 0.6, 0.42);
  for (let i = 0; i < 26; i++) {
    const at = (n) => abs(sin((i + 1) * 12.9 + n) * 43.7) % 1;
    e.line(
      `M${512 * at(1)} ${64 * at(2)}q14 ${6 * at(3) - 3} ${20 + 30 * at(4)} 0`,
      i % 2 ? 0.9 : 0.05,
      1.4,
      0.35,
    );
  }
  for (const [y, tone] of [[4, 0.98], [8, 0.06], [56, 0.05], [60, 0.8]])
    e.line(`M-6 ${y}H518`, tone, 2.6, 0.85);
  for (let x = 24; x < 512; x += 40) {
    e.fill(`M${x} 32m-5 0a5 6 0 1 0 10 0a5 6 0 1 0 -10 0`, 0.05);
    e.line(`M${x - 5} 36a6 6 0 0 0 11 0`, 0.95, 2, 0.85);
  }
});
rich('leaf-buckle', 128, 96, (e) => {
  grained(e, 'hide', 'gold');
  e.wash('base', 0.3, 0.44, 0.3);
  e.slab('M-9 20H137V76H-9Z', lit(0.7, 0.56, 0.4, 20, 76), { drop: 0.6 });
  e.band('M12 10H88V86H12Z', 13);
  e.band('M12 48H78', 9);
  e.band('M108 14V82', 14);
});
rich('leaf-keeper', 112, 88, (e) => {
  grained(e, 'hide', 'gold');
  e.wash('base', 0.36);
  const leaf = 'M4 44Q30 2 108 8Q96 44 108 80Q30 86 4 44Z';
  e.slab(leaf, lit(0.8, 0.6, 0.42, 8, 80), { drop: 0.7 });
  e.line('M10 44H92M40 44Q56 26 76 22M40 44Q56 62 76 66', 0.08, 3, 0.8);
  e.line('M10 46H92M40 46Q56 28 76 24', 0.94, 1.8, 0.6);
  e.band(leaf, 7);
});
rich('leaf-crest', 96, 144, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.7, 0.54, 0.34);
  e.halves(48, () => {
    for (let y = 40; y < 150; y += 24) e.line(`M0 ${y + 18}Q18 ${y + 12} 34 ${y - 8}`, 0.1, 2.4, 0.7);
    for (let y = 42; y < 150; y += 24) e.line(`M0 ${y + 18}Q18 ${y + 12} 34 ${y - 8}`, 0.9, 1.6, 0.5);
    e.band('M42 -6V150', 11);
  });
  e.band('M-6 6H102', 12);
  e.line('M48 -6V150', 0.62, 3, 1, 'trim');
});

// The leaves of her skirts, from their front edge to the side, and a narrow panel that hangs beside the long
// one.
rich('leaf-skirt', 192, 160, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.4, 0.62, 0.72, 0.66);
  e.folds([[60, -10, 170, -8, 26, 0.8], [110, -10, 170, 4, 30, 0.8], [160, -10, 170, 8, 26, 0.8]]);
  vine(e, [[30, 126], [54, 108], [86, 118], [120, 104], [152, 114]], 36);
  spray(e, 32, 102, 38, 14);
  spray(e, 38, 64, 28, -10);
  inlay(e, 'M25 -6V134H198', 2.4);
  e.band('M10 -6V152', 18);
  e.band('M-2 149H198', 19);
});
rich('leaf-slip', 64, 224, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.36, 0.5, 0.6);
  e.folds([[30, -10, 230, 0, 18, 0.9], [50, -10, 230, 4, 16, 0.8]]);
  spray(e, 34, 192, 32, 20);
  spray(e, 36, 154, 24, -12);
  e.band('M8 -6V216', 14);
  e.band('M-2 214H70', 15);
});
rich('leaf-tabard', 144, 448, (e) => {
  e.lay(
    [356, 400, 460, 510, 562].map((y) => {
      const t = (y - 356) / 206;
      return [[654, 650], [664, 660], [678, 677], [692, 692], [703, 701]].map(([x, X]) => [lerp(x, X, t), y]);
    }),
    { dye: 'green', trim: threads, even: 0.25, us: [0, 0.2, 0.52, 0.8, 1] },
  );
  for (const x of [19, 125]) inlay(e, `M${x} -6V432`, 2);
  e.band('M8 -6V440', 13);
  e.band('M136 -6V440', 13);
  e.band('M-2 439H146', 14);
});

// Hose, knees, greaves and boots.
rich('leaf-hose', 160, 256, (e) => {
  grained(e, 'hide');
  e.wash('base', 0.62, 0.56, 0.5, 0.4);
  for (let y = 10; y < 260; y += 30)
    e.creases([[(y * 7) % 60, y, 80, 10, 13, 0.7], [80, y + 14, 80, -9, 12, 0.7]]);
  e.stitches('M40 -6V262', 0.7);
  e.stitches('M120 -6V262', 0.7);
});
rich('leaf-knee', 144, 216, (e) => {
  // A long kite of polished steel in a frame of gold. Every row of the plate is as wide as the cell. The
  // steel mirrors the sky above and the ground below.
  grained(e, 'steel', 'gold');
  e.fill('M-9 -9H153V225H-9Z', lit(0.66, 0.5, 0.44, 0, 216), 'trim');
  // The frame is folded: each of its four sides turns to the light in its own way.
  e.fill('M-9 -9H72V34L22 82H-9Z', lit(0.96, 0.62, 0.52, 0, 90), null);
  e.fill('M72 -9H153V82H122L72 34Z', lit(0.72, 0.5, 0.56, 0, 90), null);
  e.fill('M-9 82H22L32 142L72 184V225H-9Z', lit(0.42, 0.36, 0.5, 82, 216), null);
  e.fill('M153 82H122L112 142L72 184V225H153Z', lit(0.56, 0.62, 0.72, 82, 216), null);
  const eye = 'M72 34L122 82L112 142L72 184L32 142L22 82Z';
  e.soft(eye, 0, { width: 8, blur: 8, alpha: 0.9 });
  e.fill('M72 34L22 82L74 100Z', lit(0.94, 0.62, 0.44, 34, 100), 'base');
  e.fill('M72 34L122 82L74 100Z', lit(0.66, 0.5, 0.6, 34, 100), 'base');
  e.fill('M22 82L74 100L72 184L32 142Z', lit(0.5, 0.42, 0.34, 82, 184), 'base');
  e.fill('M122 82L74 100L72 184L112 142Z', lit(0.34, 0.4, 0.5, 82, 184), 'base');
  e.clip(eye, () => {
    e.soft('M44 104Q66 78 70 108Q66 150 50 142Z', 1, { blur: 9, alpha: 0.8 });
    e.stain('M22 88L74 104L122 88L112 146L72 188L32 146Z', 'gold', { blur: 12, alpha: 0.95 });
    e.stain('M30 98L74 108L70 176L40 142Z', 'green', { blur: 16, alpha: 0.5 });
    e.soft('M118 74L104 112', 1, { width: 7, blur: 8, alpha: 0.7 });
    e.line('M75 34L77 100L73 184', 0.98, 4.2, 0.95);
    e.line('M80 40L82 100L76 180', 0.05, 2, 0.5);
    e.line('M26 82L74 101', 0.9, 1.6, 0.5);
  });
  e.line(eye, 0.03, 5, 0.95);
  inlay(e, 'M72 26L129 81L118 146L72 194L26 146L15 81Z', 2.6);
  e.line('M72 -6V26M72 194V222', 0.98, 3, 0.9);
  e.line('M75 -6V26M75 194V222', 0.05, 2, 0.6);
  e.line('M4 -6V222M140 -6V222', 0.95, 2.4, 0.8);
});
rich('leaf-greave', 320, 288, (e) => {
  grained(e, 'hide', 'gold');
  e.wash('base', 0.56, 0.5, 0.44, 0.36);
  // Laced behind.
  e.creases([[200, 40, 100, 8, 14], [200, 96, 100, -8, 14], [200, 150, 100, 8, 14], [200, 210, 100, -8, 14]]);
  for (let y = 40; y < 250; y += 28) {
    e.line(`M236 ${y + 18}L268 ${y}M236 ${y}L268 ${y + 18}`, 0.04, 6, 0.8);
    e.line(`M236 ${y + 17}L268 ${y - 1}M236 ${y - 1}L268 ${y + 17}`, 0.66, 3);
  }
  for (const x of [232, 272]) e.line(`M${x} -6V294`, 0.05, 4, 0.7);
  for (const x of [229, 269]) e.line(`M${x} -6V294`, 0.9, 1.8, 0.6);
  e.band('M180 4H326', 12);
  e.band('M180 270H326', 14);
  // The shin: leather under a spear of gold. It springs from a vee below the knee, forks once more, runs down
  // the ridge as a shaft and opens into the vee over the ankle.
  e.fill('M-9 -9H176V297H-9Z', lit(0.56, 0.46, 0.34, 0, 288), 'base');
  const gold = (d, light) => e.slab(d, light, { kind: 'trim', drop: 0.95, rim: 0.98, width: 3.4 });
  e.halves(88, () => {
    e.soft('M44 90Q56 150 40 220', 1, { width: 18, blur: 22, alpha: 0.4 });
    e.soft('M82 60V250', 0, { width: 12, blur: 14, alpha: 0.8 });
    e.line('M66 150Q70 196 60 232', 0.05, 2.4, 0.6);
    e.line('M68 150Q72 196 62 232', 0.85, 1.4, 0.5);
    gold('M0 160L8 160Q12 212 34 232Q60 250 92 258V292Q44 280 18 254L0 236Z', lit(0.74, 0.56, 0.4, 170, 288));
    gold('M0 122Q14 88 42 78L48 64L54 80Q82 96 90 148L78 162Q70 116 46 102Q22 110 9 160L0 170Z',
      lit(0.84, 0.56, 0.42, 64, 166));
    gold('M0 58Q26 26 60 8L92 -9V34L74 40L92 74L82 78L60 38Q26 58 9 104L0 122Z',
      lit(0.92, 0.6, 0.42, 0, 120));
    inlay(e, 'M88 268Q44 256 16 230', 2.2);
  });
  e.fill('M80 116H96V218H80Z', lit(0.7, 0.54, 0.5, 90, 220), 'trim');
  for (const x of [79, 97]) e.line(`M${x} 112V206`, 0.04, 2.6, 0.9);
  e.line('M88 56V290', 1, 3, 0.9);
  e.line('M91 56V290', 0.05, 1.8, 0.5);
});
// A chevron over the ankle: leather between two gilded edges that meet in a point.
rich('leaf-instep', 144, 72, (e) => {
  grained(e, 'hide', 'gold');
  e.wash('base', 0.42, 0.5);
  e.halves(72, () => {
    e.fill('M0 34L82 18V81H0Z', lit(0.94, 0.62, 0.44, 20, 72), 'trim');
    e.line('M0 34L82 18', 0.04, 3.4, 0.9);
    e.line('M0 37L82 21', 0.98, 2.2, 0.9);
  });
  e.fill('M72 36L153 20V81H72Z', 0.44, 'trim');
  e.line('M72 34V78', 1, 3, 0.9);
  e.line('M75 36V78', 0.05, 2, 0.6);
  e.band('M-6 5H150', 9);
  inlay(e, 'M-6 38L72 52L150 38', 2.2);
});
// A boot seen from above: the heel at the left, the toe at the right and the welt along both long sides.
rich('leaf-boot', 288, 160, (e) => {
  grained(e, 'hide', 'gold');
  e.wash('base', 0.54);
  e.within([0, 80], () => {
    // Light along the top, shade above the welt, and creases where the toes bend.
    e.soft('M60 0H290', 0.98, { width: 30, blur: 36, alpha: 0.5 });
    for (const k of [-1, 1]) {
      e.soft(`M-6 ${76 * k}H294`, 0, { width: 26, blur: 24, alpha: 0.8 });
      e.line(`M36 ${84 * k}Q60 ${40 * k} 34 0`, 0.05, 3, 0.9);
      e.line(`M39 ${84 * k}Q64 ${40 * k} 38 0`, 0.9, 1.8, 0.6);
      // The gold of the greave runs on around the heel and closes over the instep.
      e.band(`M78 ${84 * k}Q92 ${50 * k} 128 ${26 * k}`, 9);
      e.line(`M222 ${84 * k}Q204 ${40 * k} 214 0`, 0.05, 3, 0.9);
      e.line(`M225 ${84 * k}Q207 ${40 * k} 217 0`, 0.92, 2, 0.7);
    }
    for (const [x, sway] of [[184, 10], [198, -6]]) {
      e.soft(`M${x} -60Q${x + sway} 0 ${x} 60`, 0, { width: 5, blur: 7, alpha: 0.8 });
      e.soft(`M${x + 7} -56Q${x + 7 + sway} 0 ${x + 7} 56`, 0.95, { width: 4, blur: 6, alpha: 0.55 });
    }
    const spear = 'M96 0L118 -30L142 -20L184 0L142 20L118 30Z';
    e.soft(spear, 0, { width: 6, blur: 9, alpha: 0.9 });
    e.fill('M96 0L118 -30L142 -20L184 0Z', 0.74, 'trim');
    e.fill('M96 0L118 30L142 20L184 0Z', 0.46, 'trim');
    e.line(spear, 0.05, 4, 0.9);
    e.line(spear, 0.95, 2, 0.8);
    e.line('M96 0H184', 1, 2.4, 0.95);
    e.soft('M238 -14Q258 -22 272 -6', 1, { width: 12, blur: 14, alpha: 0.75 });
  });
});
// The edge of the sole, from the heel around to the heel, with an arch cut out in front of the heel.
rich('leaf-sole', 256, 48, (e) => {
  grained(e, 'hide');
  e.wash('base', 0.72, 0.5, 0.36);
  e.halves(128, () => {
    e.fill('M66 21H92V54H80Q78 30 66 21Z', 0.02);
    e.line('M92 54V20H66', 0.8, 1.6, 0.6);
  });
  e.line('M-6 17H262', 0.05, 3, 0.9);
  e.line('M-6 13H262', 0.94, 2, 0.7);
});

// The cloak from the middle of the back to its edge, with the broad border of vines that she wears.
rich('leaf-cloak', 272, 512, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.5, 0.62, 0.66, 0.6);
  e.folds([
    [36, -10, 520, 6, 38, 0.8],
    [96, -10, 520, 16, 40, 0.9],
    [154, -10, 520, 22, 34],
  ]);
  damask(e, [24, 40, 190, 420], 46);
  vine(e, [[4, 452], [44, 470], [88, 444], [130, 464], [168, 438]], 60);
  vine(e, [[250, 478], [216, 440], [224, 392], [196, 352], [222, 306]], 62, -1);
  vine(e, [[222, 306], [236, 250], [210, 196], [234, 140], [212, 84], [232, 30]], 48);
  vine(e, [[2, 440], [20, 402], [6, 362], [0, 322]], 44);
  e.soft('M-6 486H278', 0, { width: 6, blur: 9, alpha: 0.8 });
  e.band('M-6 500H278', 15, { body: 0.62 });
  inlay(e, 'M-6 483H252V-6', 3);
  e.band('M263 -6V500', 14, { body: 0.62 });
});

// The skirt of a robe, from the middle of the front around to the back, over a border as wide as a hand.
rich('leaf-gown', 304, 400, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.4, 0.56, 0.66, 0.66);
  e.folds(
    [70, 116, 162, 208, 254, 296].map((x, i) => [x, -10, 410, 8 - 3 * i, 30, 0.8 + 0.2 * (i % 2)]),
  );
  damask(e, [92, 34, 310, 236]);
  e.fill('M-9 286H313V410H-9Z', lit(0.42, 0.6, 0.4, 286, 400));
  vine(e, [[44, 344], [80, 326], [116, 350], [154, 326], [192, 350], [230, 326], [268, 350], [300, 334]], 44);
  vine(e, [[52, 262], [66, 220], [48, 180], [64, 136], [50, 96]], 36);
  for (let x = 110; x < 300; x += 62) {
    spray(e, x, 286, 48, 0);
    spray(e, x - 10, 284, 30, -36);
    spray(e, x + 10, 284, 30, 36);
  }
  e.band('M-6 288H310', 10);
  e.band('M-6 388H310', 15);
  inlay(e, 'M-6 371H310', 3.2);
  inlay(e, 'M45 -6V282', 2.4);
  e.band('M36 -6V288', 11);
});
// The panel that hangs before it, under the sign of a star or a sun.
for (const [name, sign] of Object.entries({ star, sun }))
  rich('leaf-stole-' + name, 112, 384, (e) => {
    grained(e, 'cloth', 'gold');
    e.wash('base', 0.44, 0.56, 0.62);
    e.halves(56, () => {
      vine(e, [[0, 196], [22, 164], [6, 130], [24, 96], [8, 56]], 32);
      vine(e, [[0, 372], [26, 344], [20, 312]], 28);
      e.band('M48 -6V390', 11);
    });
    e.soft('M56 254m-34 0a34 34 0 1 0 68 0a34 34 0 1 0 -68 0', 0.95, { blur: 24, alpha: 0.4 });
    e.within([56, 254, 1, 0.86], () => sign(e, 0, 0, 40));
    e.band('M-6 377H118', 13);
  });

// Pale gold strands: broad waves, each shaded at its edges, with single hairs drawn over them.
const chance = (i) => abs(sin(i * 12.9) * 43.7) % 1;
rich('leaf-hair', 192, 256, (e) => {
  e.grain('base', 'fur', [701, 92, 10, 40], { force: 0.22 });
  e.wash('base', 0.34, 0.48, 0.54, 0.6, 0.72);
  const wave = (x, sway) => `M${x} -9C${x + sway} 60 ${x - sway} 110 ${x} 150S${x + sway} 230 ${x - 4} 268`;
  for (let i = 0; i < 9; i++) {
    const x = 6 + i * 22 + 6 * chance(i),
      sway = 5 + 5 * chance(i + 40);
    e.soft(wave(x, sway), 0.04, { width: 4, blur: 8, alpha: 0.6 });
    e.soft(wave(x + 11, sway), 1, { width: 8, blur: 9, alpha: 0.6 });
  }
  for (let i = 0; i < 84; i++) {
    const x = 200 * chance(i) - 4,
      dark = i % 2;
    e.line(wave(x, 4 + 7 * chance(i + 60)), dark ? 0.1 : 0.98, 0.7 + chance(i + 9), dark ? 0.3 : 0.36);
  }
  e.stain('M-9 -20H201V46H-9Z', 'umber', { blur: 60, alpha: 0.4 });
  for (let i = 0; i < 10; i++)
    e.stain(wave(192 * chance(i + 5), 8), 'gold', { width: 7, blur: 10, alpha: 0.35 });
});
// Three strands plaited together, seen from the front, from the nape to the end of the braid.
rich('leaf-plait', 96, 384, (e) => {
  e.grain('base', 'fur', [701, 92, 10, 40], { force: 0.22 });
  e.wash('base', 0.3);
  const links = 11,
    step = 384 / links;
  for (let i = -2; i <= links; i++)
    e.within([48, i * step, i % 2 ? -1 : 1, 1], () => {
      // From behind the outer edge, over the middle and under the next one.
      const strand = 'M30 -14Q54 -2 48 22Q40 50 -12 74Q-34 82 -44 72Q-14 52 -2 30Q8 6 30 -14Z';
      e.slab(strand, lit(0.52, 0.7, 0.36, -14, 78), { drop: 0.95, rim: 0.9, width: 2 });
      e.clip(strand, () => {
        for (let k = 0; k < 11; k++) {
          const o = (k - 5) * 5.4,
            hair =
              `M${34 + o * 0.7} ${-16 + o * 0.5}` +
              `Q${40 + o * 0.5} ${22 + o * 0.7} ${-40 + o * 0.6} ${66 + o * 1.1}`;
          e.line(hair, k % 2 ? 0.12 : 1, k % 2 ? 1.6 : 2, k % 2 ? 0.45 : 0.34);
        }
      });
    });
  e.halves(48, () => e.soft('M50 -9V393', 0, { width: 10, blur: 14, alpha: 0.55 }));
  for (let y = 20; y < 384; y += 70) e.stain(`M30 ${y}h36v24h-36Z`, 'gold', { blur: 22, alpha: 0.35 });
});
// The hollow of an ear, from its root to the tip: the middle of the hollow at the left, then the rim that
// runs around it, and the plain back at the right.
rich('leaf-ear', 96, 128, (e) => {
  e.grain('base', 'skin', [708, 262, 12, 12], { force: 0 });
  e.wash('base', 0.74, 0.72, 0.68);
  e.fill('M-9 -9H42Q46 80 30 140H-9Z', lit(0.42, 0.58, 0.64, 0, 128));
  e.soft('M-9 -9H22Q18 60 -9 104Z', 0.05, { blur: 16, alpha: 0.45 });
  e.soft('M45 -6Q48 90 34 136', 1, { width: 6, blur: 7, alpha: 0.85 });
  e.line('M30 -6Q32 50 14 92', 0.95, 3, 0.35);
  e.stain('M-9 -9H105V137H-9Z', 'steel', { alpha: 0.4 });
  e.stain('M-9 -9H30Q32 70 12 120H-9Z', 'crimson', { blur: 14, alpha: 0.14 });
});

// Arms: a blade and a limb of a bow, both from tip to grip, and the front of a shield.
rich('leaf-blade', 96, 320, (e) => {
  grained(e, 'steel', 'gold');
  // Two bevels lie either side of a dark hollow, in which a vine climbs from the hilt to the point.
  e.fill('M48 -9H-9V329H48Z', lit(0.9, 0.7, 0.56, 0, 320));
  e.fill('M48 -9H105V329H48Z', lit(0.62, 0.46, 0.36, 0, 320));
  for (let y = 10; y < 320; y += 37) {
    e.soft(`M-6 ${y + 20}L26 ${y}`, 1, { width: 7, blur: 8, alpha: 0.5 });
    e.soft(`M70 ${y + 8}L102 ${y + 26}`, 0, { width: 7, blur: 9, alpha: 0.5 });
  }
  const hollow = 'M48 34Q66 70 70 140V329H26V140Q30 70 48 34Z';
  e.slab(hollow, lit(0.12, 0.26, 0.34, 34, 320), { drop: 0.3, rim: 0.8, width: 2 });
  e.stain(hollow, 'green', { blur: 3, alpha: 0.9 });
  inlay(e, hollow, 2);
  vine(e, [[48, 316], [58, 276], [38, 236], [58, 196], [40, 158], [54, 122], [48, 84]], 32);
  for (const [x, v] of [[4, 1], [92, 0.9]]) e.line(`M${x} -6V326`, v, 5, 0.8);
  for (const x of [11, 85]) e.line(`M${x} -6V326`, 0.08, 2, 0.6);
});
rich('leaf-limb', 64, 256, (e) => {
  grained(e, 'hide', 'gold');
  e.wash('base', 0.8, 0.66, 0.6, 0.7);
  for (let x = 4; x < 64; x += 9) {
    e.line(`M${x} -6Q${x + 5} 80 ${x - 3} 150T${x} 262`, 0.08, 2, 0.5);
    e.line(`M${x + 3} -6Q${x + 8} 80 ${x} 150T${x + 3} 262`, 0.95, 1.4, 0.4);
  }
  for (const y of [18, 96, 174, 246]) e.band(`M-6 ${y}H70`, 9);
  for (const y of [84, 162, 236]) spray(e, 32, y, 50, 0);
});
rich('leaf-ward', 224, 288, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.66, 0.58, 0.46, 0.34);
  // Leaves fan out from the stem to the rim.
  e.halves(112, () => {
    for (let i = 5; i >= 0; i--) {
      const y = 250 - i * 42;
      e.within([0, y, 1, 1, (74 - i * 9) * (PI / 180)], () => bough(e, 0, 0, 44, 116, 0));
    }
  });
  bough(e, 112, 96, 54, 92);
  e.band('M112 100V294', 12);
  e.fill('M112 142m-36 0a36 36 0 1 0 72 0a36 36 0 1 0 -72 0', 0.2);
  star(e, 112, 142, 40);
});
// ——— Shoulder guards ———
// Elven plate: great leaves of enamelled steel, one lying over the next.
function guard(kit, k, s) {
  const rank = kit.grade[5];
  // Rows from stem to tip: [x, y, z, half width]. `up` points out of the leaf.
  const leaf = (rows, up) => {
    const at = (v, u) => {
      const [x, y, z, w] = look(
        rows.map((row, i) => [i / (rows.length - 1), ...row]),
        v,
      );
      const e = 0.05,
        [a, b] = [v - e, v + e].map(
          (t) => look(rows.map((row, i) => [i / (rows.length - 1), ...row]), Math.min(1, max(0, t))),
        );
      const along = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]),
        side = unit([
          up[1] * along[2] - up[2] * along[1],
          up[2] * along[0] - up[0] * along[2],
          up[0] * along[1] - up[1] * along[0],
        ]),
        c = 2 * u - 1;
      return add(add([x, y, z], side, -c * w), up, -0.42 * w * abs(c)).map((n) => n * s);
    };
    return slate(at, {
      rows: [0, 0.34, 0.68, 1],
      cols: [0, 0.5, 1],
      wide: 0.024 * s,
      high: 0.012,
      region: cell('leaf'),
    });
  };
  const leaves = [
    // Over the arm, in front and behind, along the top and the one that stands beside the jaw.
    [
      [[0.06, 0.04, 0, 0.09], [0.2, 0.0, 0, 0.13], [0.33, -0.04, 0, 0.1], [0.44, -0.12, 0, 0.004]],
      unit([0.8, 0.6, 0]),
      0,
    ],
    [
      [
        [-0.06, 0.08, 0.06, 0.06],
        [0.06, 0.1, 0.17, 0.095],
        [0.17, 0.02, 0.23, 0.08],
        [0.26, -0.1, 0.25, 0.004],
      ],
      unit([0.35, 0.65, 0.75]),
      0,
    ],
    [
      [
        [-0.06, 0.08, -0.06, 0.06],
        [0.06, 0.1, -0.17, 0.095],
        [0.17, 0.02, -0.23, 0.08],
        [0.26, -0.1, -0.25, 0.004],
      ],
      unit([0.35, 0.65, -0.75]),
      0,
    ],
    [
      [[-0.04, 0.14, 0, 0.07], [0.1, 0.19, 0, 0.12], [0.28, 0.17, 0, 0.1], [0.52, 0.2, 0, 0.004]],
      unit([0.35, 1, 0]),
      1,
    ],
    [
      [
        [-0.11, 0.02, 0.1, 0.05],
        [-0.085, 0.13, 0.07, 0.085],
        [-0.03, 0.23, 0.03, 0.07],
        [0.075, 0.33, -0.03, 0.004],
      ],
      unit([0.75, 0.25, 0.6]),
      2,
    ],
  ];
  // A second blade behind the first for finer work.
  if (rank > 1)
    leaves.push([
      [
        [-0.02, 0.17, -0.05, 0.05],
        [0.08, 0.235, -0.07, 0.075],
        [0.2, 0.235, -0.1, 0.058],
        [0.34, 0.24, -0.13, 0.004],
      ],
      unit([0.2, 1, 0.25]),
      2,
    ]);
  return [
    ...leaves.flatMap(([rows, up, hue]) => plated(leaf(rows, up), ['moss', 'fern', 'shoot'][hue])),
    ...(rank ? stone([-0.03 * s, 0.13 * s, 0.17 * s], 0.032 * s) : []),
  ];
}

// Leaves of the menu's heroine hang over each shoulder like the feathers of a wing at rest: small ones in
// rows, every row lying over the roots of the one below it. The shoulder they cover is a bell around the arm:
// [how far out, how high] from its crown to its hem.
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
// One leaf from `root` along `way`, `long` and half as wide as `wide`, with two teeth to each side. It arches
// over whatever lies beneath, and its tip flicks up and away by `rise`.
const teeth = [[0, 0.5], [0.24, 0.98], [0.32, 0.86], [0.54, 1], [0.62, 0.8], [0.8, 0.58], [1, 0.02]];
function feather(root, way, up, long, wide, rise, region) {
  const side = unit(cross(way, up)),
    out = unit(cross(side, way));
  return panel(teeth.length - 1, 2, region, (u, _, row) => {
    const [v, share] = teeth[row],
      w = wide * share,
      lift = 0.16 * long * sin(PI * v) + rise * v ** 3 - 0.5 * w * abs(u);
    return [...add(add(add(root, way, long * v), side, u * w), out, lift), 0.66 + 0.4 * v];
  });
}
// Rows from the crown down: [height on the bell, how far they reach around it, how many, length, half width,
// how far their tips stand off].
const plumage = [
  [0.06, 1.75, 6, 0.17, 0.054, 0.012],
  [0.24, 1.9, 7, 0.2, 0.061, 0.055],
  [0.44, 1.7, 7, 0.205, 0.061, 0.06],
  [0.64, 1.4, 6, 0.205, 0.058, 0.045],
];
// Each row as its own list, scaled by `s`.
const plumes = (rows, s) =>
  rows.map(([v, reach, n, long, wide, rise], row) =>
    around(n - 1).map((t, i) => {
      const wild = sin(i * 5.7 + row * 2.3),
        turn = lerp(reach, -reach, (t * (n - 1) + 0.5 * (row % 2) + 0.12 * wild) / (n - 0.5)),
        root = onBell(v, turn),
        down = unit(add(onBell(v + 0.12, turn), onBell(max(0, v - 0.06), turn), -1)),
        about = unit(add(onBell(v + 0.05, turn + 0.05), onBell(v + 0.05, turn - 0.05), -1)),
        up = unit(cross(down, about)).map((c) => -c),
        // They fan out from the clasp: those in front and behind sweep to the side.
        way = unit(add(down, [1, 0.04 * row, 0], (1.4 - 0.3 * row) * abs(sin(turn)) ** 1.5));
      const [at, k] = [scaled([add(root, up, 0.006 * (i % 2) + 0.007 * (3 - row))], s)[0], 1 + 0.1 * wild];
      return feather(at, way, up, long * s * k, wide * s, rise * s, cell('leaf-petal'));
    }),
  );
// What shows between them.
const beneath = (s, low) =>
  panel(4, 8, patchOf('leaf-cloak', [0.3, 0.1, 0.3, 0.3]), (u, v) => [
    ...onBell(v * low, -1.95 * u).map((n) => n * s * 0.96),
    0.34,
  ]);
const spur = (path, wide, up, s, cup = 0.5) =>
  frond(scaled(path, s), wide * s, unit(up), cell('leaf-gilt'), { cup, rows: 4 });
// Where a clasp sits: in front of the shoulder, below the collar.
const seated = (g, s) => g.rotateX(-0.42).rotateY(0.22).translate(-0.075 * s, 0.035 * s, 0.17 * s);
// A golden rose with a green stone at its heart.
const rose = (r, s) => {
  const flower = weave(4, 15, (v, u, row) => {
    const turn = 2 * PI * u,
      lobe = 1 + 0.09 * cos(turn * 5) * (row > 2),
      [far, high] = [[0, 0.036], [0.34, 0.044], [0.72, 0.036], [1, 0.014], [0.96, -0.02]][row];
    const x = far * lobe * sin(turn),
      y = far * lobe * cos(turn);
    return {
      p: [x * r * s, y * r * s, high * s],
      t: within(cell('leaf-rose'), 0.5 + 0.49 * x, 0.5 - 0.49 * y),
    };
  });
  return [
    [seated(flower, s), 'gilt'],
    [seated(gem(0.3 * r * s, 0.3 * r * s, 0.018 * s).translate(0, 0, 0.044 * s), s), 'stone'],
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
  spur([[-0.07, 0.05, 0.15], [-0.045, 0.125, 0.1], [0.03, 0.165, 0.04]], 0.03, [-0.1, 0.8, 0.7], s);
function leafGuard(kit, k, s) {
  const forged = kit.style === 'plate',
    grand = kit.grade[5] > 1;
  // The lower leaves of a warrior are steel.
  const rows = plumes(plumage, s).flatMap((row, i) =>
    row.map((g) => [g, forged && i > 2 ? 'forged' : 'petal']),
  );
  // Better guards raise a comb of gilded leaves along the shoulder.
  const comb = around(grand ? 4 : 2)
    .slice(1)
    .map((t) => {
      const turn = lerp(0.9, -0.9, (t * 5 - 0.5) / 4);
      return spur(
        [
          onBell(0.16, turn),
          add(onBell(0.3, turn), [0.03, 0.05, 0]),
          add(onBell(0.5, turn), [0.08, 0.075, 0]),
        ],
        0.03,
        [0.3, 1, 0],
        s,
      );
    });
  return [
    [beneath(s, 0.86), 'petal'],
    ...rows,
    [collarbone(s), 'gilt'],
    ...(grand ? comb : []).map((g) => [g, 'crest']),
    ...rose(0.062, s),
  ];
}
// Mages and clerics wear a shorter mantle of them. From a mage's rise three blades around a stone, and behind
// a cleric's stands half a sun.
function mantle({ grade }, sunny, s) {
  const rows = plumes(plumage.slice(0, 3), s).flatMap((row, i) =>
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
  const stones = sunny ? [] : [
    quill([0.05 * s, 0.1 * s, 0.01 * s], [0.09 * s, 0.27 * s, 0.01 * s], 0.034 * s, [1, -0.3, 0], null, 0.4),
  ];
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
// One wave of hair. `from` says which strands of the cell it shows.
function wave(points, wide, thick, from, steps = 2) {
  const path = curve(points, steps),
    n = path.length - 1;
  return weave(n, 6, (t, u, row) => {
    const along = unit(add(path[min(n, row + 1)], path[max(0, row - 1)], -1)),
      side = unit(cross(along, add(path[row], [0, 0.01, -0.02], -1))),
      face = cross(side, along),
      turn = (0.5 - u) * 2 * PI,
      size = (0.62 + 0.38 * ease(0, 0.2, t)) * (1 - 0.25 * ease(0.4, 0.8, t)) * (1 - 0.92 * ease(0.76, 1, t));
    return {
      p: add(add(path[row], side, size * wide * sin(turn)), face, size * thick * cos(turn)),
      t: within(cell(strands), from + 0.36 * (0.5 + 0.5 * sin(turn)), 0.04 + 0.94 * t),
      s: 0.88 + 0.14 * cos(turn),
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
// Long waves that lie over the cloak.
const mane = (n, sway, broad = 1) =>
  fan(
    n,
    1.75,
    2 * PI - 1.75,
    [
      [0.06, 0.15],
      [0.134, 0.08],
      [0.162, -0.04],
      [0.172, -0.13],
      [0.214, -0.23],
      [0.212, -0.33],
      [0.25, -0.44],
      [0.252, -0.55],
    ].map(([r, y]) => [r * broad, y]),
    0.066,
    0.036,
    { sway, strands },
  );
// Elf: long pale hair drawn back behind the ears, under a thin circlet.
const his = (a) => ({
  hair: [
    cap(a, [ball('', 0, 0.056, -0.038, 0.1, 0.116, 0.122)], { strands }),
    ...both(
      wave(
        [
          [0.006, 0.112, 0.082],
          [0.03, 0.15, 0.076],
          [0.078, 0.13, 0.036],
          [0.112, 0.04, -0.035],
          [0.13, -0.07, -0.06],
          [0.122, -0.18, -0.05],
        ],
        0.038,
        0.022,
        0,
      ),
    ),
    ...both(
      wave(
        [
          [0.05, 0.12, 0.074],
          [0.09, 0.098, 0.05],
          [0.116, 0.02, -0.01],
          [0.136, -0.08, -0.03],
          [0.128, -0.17, -0.02],
          [0.146, -0.27, -0.01],
        ],
        0.036,
        0.02,
        0.3,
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
    ...mane(6, 0.3),
  ],
  gold: circlet(a, [ball('', 0, 0.056, -0.034, 0.104, 0.118, 0.12)], 0.072, [0.008, 0.006]).slice(0, 1),
  rich: paleGold,
});
// Elf: a parting in the middle and long waves to both sides, with a thick braid over one shoulder.
const hers = (a) => ({
  hair: [
    cap(
      a,
      [
        ball('', 0, 0.056, -0.042, 0.106, 0.122, 0.124),
        ball('', 0.05, 0.104, -0.01, 0.054, 0.052, 0.068, { k: 0.03 }),
        ball('', -0.05, 0.104, -0.01, 0.054, 0.052, 0.068, { k: 0.03 }),
      ],
      { strands },
    ),
    // From the parting over both temples and past the cheeks.
    ...both(
      wave(
        [
          [0.002, 0.145, 0.076],
          [0.044, 0.148, 0.094],
          [0.088, 0.084, 0.084],
          [0.106, 0.0, 0.062],
          [0.114, -0.075, 0.05],
          [0.104, -0.14, 0.05],
        ],
        0.034,
        0.02,
        0,
        3,
      ),
    ),
    ...both(
      wave(
        [
          [0.004, 0.166, 0.03],
          [0.068, 0.158, 0.044],
          [0.118, 0.08, 0.026],
          [0.128, 0.03, 0.0],
          [0.138, -0.06, -0.03],
          [0.168, -0.15, -0.02],
          [0.152, -0.24, 0.0],
          [0.178, -0.33, 0.02],
        ],
        0.05,
        0.03,
        0.3,
      ),
    ),
    ...both(
      wave(
        [
          [0.03, 0.166, -0.03],
          [0.108, 0.13, -0.045],
          [0.146, 0.03, -0.075],
          [0.184, -0.07, -0.08],
          [0.178, -0.16, -0.075],
          [0.222, -0.25, -0.08],
          [0.216, -0.34, -0.09],
        ],
        0.056,
        0.034,
        0.6,
      ),
    ),
    // The hair on her right is fuller and falls forward, plaited.
    wave(
      [
        [-0.1, 0.05, 0.02],
        [-0.142, -0.04, 0.03],
        [-0.182, -0.11, 0.05],
        [-0.164, -0.19, 0.09],
        [-0.198, -0.28, 0.13],
        [-0.186, -0.38, 0.16],
      ],
      0.046,
      0.03,
      0.1,
    ),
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
    wave(
      [
        [-0.12, -0.38, 0.205],
        [-0.134, -0.45, 0.225],
        [-0.158, -0.52, 0.215],
        [-0.14, -0.6, 0.2],
      ],
      0.03,
      0.02,
      0.5,
    ),
    ...mane(7, 0.55, 1.04),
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
const emerald = 0x3f8f34;
const hues = {
  leaf: 0x7d9a41,
  cape: 0x66743a,
  sprig: 0x86a544,
  moon: 0x8e9382,
  // Steel with the green of leaves in it, and leaves bleached by the sun.
  blade: 0x8d977c,
  pale: 0xb9ae72,
  // Steel that mirrors a wood in autumn.
  bronze: 0x96864f,
  tan: 0x624534,
};
// Metal, cloth and gold look the same however fine the gear. Its quality shows in the stones, in the crests
// and in the thin line along every border, which takes the second dye.
const metal = () => paint('armour');
const cloth = () => paint('dress');
const lines = { verdant: 0x86cf5c, sapphire: 0x62a2f4, amethyst: 0xb87ff2 };
const lined = ({ p, trim }, slot) => p.accent(lines[trim(slot)] ?? 0xd8a868);
const gems = { sapphire: 0x2f5fd0, amethyst: 0x8d44cf };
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
const below = [[1, 0.018], [1.15, -0.02]];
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
  for (const part of stones) fit.put(part, gems[fit.trim(0)] ?? stuff.green, paint('gem'));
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
          tone: v === 0.2 ? (u) => 1 - 0.35 * ease(0.1, 0, abs(u - 0.5) * 2) : 1,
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
      { shaft, greave, knee, upper, sole, lace } = piece('boots' + robed, () => boot(fit));
    lined(fit, 1);
    pair([shaft, lace, upper, sole], stuff.hide, cloth(), 'leg');
    if (robed) return;
    pair(greave, plated ? hues.moon : hues.tan, plated ? metal() : cloth(), 'leg');
    pair(knee, hues.bronze, metal(), bones.leg.map((leg, k) => [leg, 0.45, bones.shin[k], 0.55]));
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
      wrap: cast((s, u) => armAt(lerp(1.12, 1.95, s), u, 0.014 + 0.006 * abs(2 * s - 1)), {
        rows: [0, 0.5, 1],
        cols: around(10),
        lip: 0.006,
        band: [0.23, 0, 0.17, 0],
        thick: 0.014,
        region: cell('leaf-wrap'),
        shut: ['left', 'right'],
      }),
      // A guard on the outside that runs up past the elbow in a point.
      guard: cast(
        (s, u) => {
          const k = mirrored(u);
          return armAt(
            lerp(1.3 - 0.68 * k ** 1.5, 1.78 + 0.2 * k, s),
            lerp(0.15, 0.85, u),
            look([[0, 0.048], [0.3, 0.032], [0.7, 0.026], [1, 0.046]], s)[0] + 0.026 * k,
          );
        },
        {
          rows: [0, 0.2, 0.46, 0.74, 1],
          cols: [0, 0.17, 0.34, 0.5, 0.66, 0.83, 1],
          thick: 0.02,
          region: cell('leaf-bracer'),
          fold: mirrored,
        },
      ),
    }));
    p.accent(stuff.green);
    pair(wrap, stuff.hide, dress(6), 'arm');
    lined(fit, 6);
    pair(guard, plated ? hues.moon : stuff.green, plated ? metal() : cloth(), 'arm');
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
    const { leaves, slip } = piece('skirts', () => ({
      // Three rows of leaves, each lowest at the side, that part further towards their tips. The first
      // follows the hips and the others the thigh.
      leaves: [0, 1, 2].map((i) =>
        cast(
          (s, u) => {
            const k = mirrored(u);
            if (i) {
              const edge = lerp(0.17, 0.25 - 0.02 * i, s);
              return legAt(
                lerp([0, 0.02, 0.26][i], [0, 0.34, 0.6][i] + 0.3 * k, s),
                lerp(edge, 1 - edge, u),
                0.052 - 0.02 * i + 0.045 * s + 0.01 * k,
              );
            }
            const turn = lerp(0.4 + 0.16 * s, 2.78 - 0.16 * s, u),
              y = lerp(heightOf(a, 0.8), j.leg[1] - 0.03 - 0.15 * k, s),
              low = ease(0, 0.7, s);
            return [
              sin(turn) * (lerp(hw, j.leg[0] + g.thigh * 1.1, low) + 0.026 + 0.066 * s),
              y,
              hz + cos(turn) * (lerp(hd, g.thigh * 1.24, low) + 0.026 + 0.06 * s),
            ];
          },
          {
            rows: [0, 0.5, 1],
            cols: [0, 0.16, 0.33, 0.5, 0.67, 0.84, 1],
            thick: 0.014,
            region: cell('leaf-skirt'),
            fold: mirrored,
            shut: ['top'],
          },
        ),
      ),
      slip: cast(
        (s, u) => legAt(lerp(0.02, 0.62 + 0.08 * (1 - u), s), lerp(0.24, 0.1, u), 0.022 + 0.012 * s),
        { rows: [0, 0.4, 0.8, 1], cols: [0, 0.5, 1], thick: 0.01, region: cell('leaf-slip'), shut: ['top'] },
      ),
    }));
    lined(fit, 7);
    const outer = plated ? [hues.moon, metal()] : [stuff.green, cloth()];
    pair(leaves[0], ...outer, [0, 1].map((k) => [bones.hips, 0.45, bones.leg[k], 0.55]));
    pair(leaves[1], ...outer, 'leg');
    pair([leaves[2], slip], stuff.green, cloth(), 'leg');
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
    const { p, kit, a, job, woman, piece } = fit,
      { hat, grade } = kit;
    // Nothing they wear on their heads hides the hair.
    outfit.head({ ...fit, kit: { ...kit, hat: hat && 'diadem' } });
    const { at, size } = seat(a),
      place = (g, color, tile) => p(g, color, ...at, ...size, 0, 0, 0, tile);
    if (hat) {
      const { band, parts } = piece(['diadem', job, grade[3]].join(), () => diadem(a, job, grade[3])),
        colours = roles({ ...kit, dress: cloth(), rich: metal(), crest: fit.rich(3) });
      place(band, stuff.gold, fit.gild(3));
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
function boot({ a, j, robed, legAt }) {
  const wrap = cell('leaf-greave'),
    plate = { ...wrap, w: wrap.w * 0.55 },
    calf = { ...wrap, x: wrap.x + wrap.w * 0.57, w: wrap.w * 0.43 };
  const shaft = weave(3, 9, (v, k) => {
    const u = 0.5 + 0.5 * k;
    return { p: legAt(lerp(robed ? 1.4 : 1.1, 1.96, v), u, robed ? -0.006 : 0.016), t: within(calf, k, v) };
  });
  // The greave: two horns beside the knee, a ridge down the shin and a wide vee over the ankle.
  const greave = cast(
    (s, u) => {
      const k = abs(2 * u - 1);
      return legAt(
        lerp(1.26 - 0.15 * ease(0, 0.68, k) + 0.12 * ease(0.72, 1, k), 1.8 + 0.12 * k, s),
        lerp(-0.05, 0.55, u),
        0.022 + 0.024 * (1 - k) ** 1.4 + 0.022 * ease(0.78, 1, s) + 0.018 * ease(0.3, 0, s),
      );
    },
    {
      rows: [0, 0.14, 0.32, 0.55, 0.8, 0.92, 1],
      cols: [0, 0.16, 0.33, 0.5, 0.67, 0.84, 1],
      thick: 0.022,
      region: plate,
      shut: ['left', 'right'],
    },
  );
  const knee = cast(
    (s, u) => {
      const [wide, lift] = look(
          [
            [0, 0.05, 0.03],
            [0.38, 1, 0.044],
            [0.6, 0.7, 0.044],
            [0.76, 0.66, 0.044],
            [1, 0.06, 0.05],
          ],
          s,
        ),
        c = 2 * u - 1;
      return legAt(
        lerp(0.62, 1.28, s),
        0.25 + 0.21 * c * wide,
        lift + 0.044 * (1 - abs(c)) * min(1, wide * 1.4),
      );
    },
    {
      rows: [0, 0.2, 0.38, 0.6, 0.76, 1],
      cols: [0, 0.22, 0.5, 0.78, 1],
      thick: 0.026,
      region: cell('leaf-knee'),
      turned: true,
    },
  );
  const { upper, sole } = footwear(
    a,
    'leather',
    { bulk: 1.06, skin: 'leaf-boot', tread: 'leaf-sole', sole: 0.046, point: 0.4 },
  );
  // A chevron over the instep, above the spearhead that is painted on the boot.
  const [wide, long] = a.girth.foot,
    [ax, ay, az] = j.foot;
  const lace = cast(
      (s, u) => {
        const turn = (u - 0.5) * PI,
          along = (0.2 * s * (1 - 0.35 * abs(sin(turn))) - 0.1 * abs(sin(turn)) ** 1.3) * long,
          rise = ay * (1.38 - 0.3 * s) + 0.012,
          x = sin(turn) * wide * 1.1;
        return [
          ax + sin(0.2) * along + cos(0.2) * x,
          0.05 + (rise - 0.05) * max(0, cos(turn)) ** 0.55,
          az + cos(0.2) * along - sin(0.2) * x,
        ];
      },
      { rows: [0, 1], cols: around(6), thick: 0.016, region: cell('leaf-instep') },
  );
  return { shaft, greave, knee, upper, sole, lace };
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
    // Wide sleeves fall open and stop short of the wrist, so a reaching hand is never lost in them.
    const { bell, cuff } = piece('bells', () => ({
      bell: cast(
        (s, u) => armAt(
          lerp(0.96, 1.74, s),
          u,
          0.02 + 0.075 * s ** 1.3 * (0.72 + 0.5 * max(0, -cos((u - 0.05) * 2 * PI + 1.2))),
        ),
        {
          rows: [0, 0.3, 0.65, 1],
          cols: around(12),
          thick: 0.012,
          region: patchOf('leaf-gown', [0.16, 0.6, 0.5, 0.4]),
          fold: (u) => abs(2 * u - 1),
          shut: ['top', 'left', 'right'],
        },
      ),
      cuff: cast((s, u) => armAt(lerp(1.4, 1.95, s), u, 0.012), {
        rows: [0, 0.5, 1],
        cols: around(9),
        region: cell('leaf-wrap'),
        shut: ['left', 'right'],
      }),
    }));
    p.accent(kit.lining);
    pair(cuff, stuff.hide, dress(6), 'arm');
    lined(fit, 6);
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
    const { skirt, stole } = piece('gown' + job, () => ({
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
        return [u * across(v), y - 0.08 * (1 - abs(u)) * v, z - 0.03 * u * u, 1.04 - 0.1 * v];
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
  const front = (name, r, deep = 0.012) =>
    parts.push([
      plaque(
        around(10).slice(1).map((t) => [r * sin(2 * PI * t), r * cos(2 * PI * t)]),
        deep,
        { bevel: 0.2, dome: 0.006, region: cell('leaf-' + name) },
      ).translate(brow[0], brow[1] + 0.008, brow[2]),
      'gilt',
    ]);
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
    const { grip, gem, bright } = arsenal.sword(rank);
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
      // Two leaves curl up along the blade, and another closes the pommel.
      gilt: [-1, 1].flatMap((z) =>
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
      gold: arsenal.sword(rank).gold.slice(1),
      grip,
      gem,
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
      gem: [0.17, -0.17].map((y) => gem(0.024, 0.04, 0.03).translate(0, y, 0.04)),
    };
  },
  staff(rank) {
    const { gem: stones } = arsenal.staff(rank);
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
      gem: stones,
    };
  },
  mace(rank) {
    // A bud of gold leaves on a stem, open enough to show the light within.
    const leavesOf = (n, wide, from, to, twist) =>
      around(n).slice(1).map((t) => {
        const turn = 2 * PI * t + twist,
          at = (r, y) => [r * sin(turn), y, r * cos(turn)];
        return sprout(
          [at(0.03, from), at(wide, lerp(from, to, 0.42)), at(0.03, to)],
          0.07,
          [sin(turn), 0, cos(turn)],
        );
      });
    return {
      limb: [
        cord([[0, 0.56, 0], [0, 0.1, 0], [0, -0.34, 0]], 0.027, { sides: 7, region: cell('leaf-limb') }),
      ],
      gilt: [
        ...leavesOf(6, 0.19 + 0.012 * rank, 0.5, 0.98, 0),
        ...leavesOf(6, 0.13, 0.52, 1.08, PI / 6),
        ...leavesOf(4, 0.06, -0.28, -0.44, 0),
      ],
      gold: [-0.28, 0.1, 0.5].map((y) => ring([0, y, 0], [0, 1, 0], 0.042, 0.03)),
      gem: [
        blade([
          [0.96, 0, 0],
          [0.8, 0.09, 0.09],
          [0.66, 0.09, 0.09],
          [0.54, 0, 0],
        ]),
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
      gem: [gem(0.05, 0.05, 0.03).translate(0, 0.06, 0.1)],
    };
  },
};
// What the parts of shoulder guards, headgear and arms are made of.
const roles = (kit) => ({
  petal: [hues.leaf, kit.dress],
  pale: [hues.pale, kit.dress],
  forged: [hues.blade, metal()],
  gilt: [stuff.gold, metal()],
  // Crests take the colour of their quality.
  crest: [stuff.gold, kit.crest ?? kit.rich],
  stone: [emerald, paint('glow')],
  cast: [hues.moon, kit.rich],
  limb: [stuff.leather, kit.dress],
  ward: [stuff.green, cloth()],
  gem: [kit.jewel, paint('glow')],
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
  guard: (kit, k, s) => (kit.hero ? leafGuard : guard)(kit, k, s),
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
