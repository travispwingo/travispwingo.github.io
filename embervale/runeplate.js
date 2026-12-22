import * as T from './lib/three.module.min.js';
import * as outfit from './outfit.js';
import { arsenal, board, disc, reflect } from './armoury.js';
import { bind, bones } from './attire.js';
import { arch, bent, outline, sym, vee } from './brushwork.js';
import { flapPins, pattern, skirtPins } from './drapery.js';
import { footwear } from './footwear.js';
import { Anvil, bodiceSize, even, folio, pigment, strength, stuff } from './forge.js';
import { banner, cloaking, lit } from './garments.js';
import { mount } from './ornaments.js';
import { arched, pelt, plated as lames, saddle, scaled, stone } from './pauldrons.js';
import { cast, facets, loft, slate } from './plating.js';
import { both, cap, fan, lock, seat } from './portraits.js';
import { ball } from './sculpt.js';
import {
  add,
  bodice,
  cord,
  cross,
  curve,
  ease,
  gown,
  hand,
  legging,
  look,
  mix,
  plaque,
} from './tailor.js';
import { panel, sleeve, unit, weave, within } from './tailor.js';
import { cell, paint } from './wardrobe.js';

const { sin, cos, asin, PI, abs, hypot, max, min, floor, round, sign, sqrt } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const around = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

// Heraldry, drawn from one half and mirrored.
const badge = {
  fill: ['M0 -100L40 -92L62 -104V-28L40 -40L0 -32Z', 'M0 -32H11V100L0 118Z'],
  line: ['M24 -18L70 28L24 74', 'M82 -10L44 28L82 66', 'M0 -66H34'],
};

// ——— Paint ———
const { light, rich } = folio('dwarf');
light('torso-dwarf', ...bodiceSize, (e) => {
  // Quilted hide beneath a broad brigandine with squared, knotted borders.
  e.wash('accent', 0.44, 0.36, 0.26, 0.2);
  const knot = (y, n, size = 13) => {
    for (let i = -n; i <= n; i++) {
      const x = i * size * 1.9;
      e.band(
        bent([
          [x - size, y],
          [x, y - size],
          [x + size, y],
          [x, y + size],
          [x - size, y],
        ]),
        4.5,
        { drop: 0.4 },
      );
    }
  };
  const panels = () => {
    for (let row = 2; row >= 0; row--)
      for (let i = -2; i <= 2; i++) {
        const x = i * 46,
          y = 178 + row * 38;
        e.slab(
          outline([
            [x - 22, y - 24, 4],
            [x + 22, y - 24, 4],
            [x + 22, y + 12, 5],
            [x, y + 22, 5],
            [x - 22, y + 12, 5],
          ]),
          lit(0.42, 0.62, 0.32, y - 16, y + 22),
          { drop: 0.6 },
        );
        e.rivet(x, y + 4, 4.2);
      }
  };
  e.within([224, 0], () => {
    panels();
    e.slab(
      sym([
        [0, 34],
        [60, 24, 8],
        [100, 40, 10],
        [106, 118, 8],
        [62, 146, 8],
        [0, 160],
      ]),
      lit(0.84, 0.58, 0.28, 24, 160),
    );
    e.halves(0, () => {
      e.soft('M50 70m-32 0a32 24 0 1 0 64 0a32 24 0 1 0 -64 0', 1, { blur: 24, alpha: 0.45 });
      e.band(
        bent([
          [22, 28],
          [22, 100],
          [54, 100],
          [54, 60],
          [86, 60],
          [86, 112],
        ]),
        7,
      );
      e.rivet(38, 78, 4.5);
      e.rivet(70, 86, 4.5);
    });
    e.band(
      vee([
        [0, 158],
        [62, 144],
        [105, 118],
      ]),
      12,
    );
    e.band(
      vee([
        [0, 38],
        [60, 27],
        [98, 41],
      ]),
      11,
    );
    knot(126, 2, 10);
  });
  for (const x of [0, 448])
    e.within([x, 0], () => {
      panels();
      e.slab(
        sym([
          [0, 28],
          [90, 30, 10],
          [106, 118, 8],
          [0, 150],
        ]),
        lit(0.7, 0.5, 0.26, 24, 150),
      );
      e.band(
        vee([
          [0, 148],
          [105, 118],
        ]),
        11,
      );
      knot(90, 3, 12);
    });
});
light('tabard-dwarf', 144, 288, (e) => banner(e, badge));
light('cloak-dwarf', 384, 416, (e) => cloaking(e, badge, 4));

// ——— The menu hero, unwrapped from the painting ———
const wave = (n) => sin(n * 12.9898) * cos(n * 4.137);
// Points are in pixels of the picture. Pieces are taken from the side that is turned to us and laid down
// again in reverse for the other one.
const swatches = {
  bronze: ['base', 'leather', [1512, 628, 12, 28], { force: 0.3 }],
  gold: ['trim', 'gold', [1470, 558, 22, 8]],
  hide: ['base', 'hide', [1476, 335, 9, 38], { force: 0.6 }],
  lining: ['accent', 'hide', [1476, 335, 9, 38], { force: 0.6 }],
  leather: ['base', 'leather', [1410, 854, 80, 8], { force: 0.35 }],
  skin: ['base', 'skin', [1393, 585, 26, 14], { force: 0.12 }],
};
const grained = (e, ...names) => {
  for (const name of names) e.grain(...swatches[name]);
};
const scatter = (seed) => (i) => abs(sin(i * 12.9 + seed * 4.1) * 43.7) % 1;
// Bronze that has been through the forge smoke: rust in the hollows and small nicks.
const worn = (e, seed) => {
  const at = scatter(seed);
  e.scumble(seed, 16, 50, 0.14);
  const spots = around(6).map((_, i) => `M${e.w * at(i)} ${e.h * at(i + 20)}h28v20h-28Z`);
  e.stain(spots.join(''), 'rust', { blur: 30, alpha: 0.7 });
  for (let i = 0; i < 12; i++) {
    const [x, y, l] = [e.w * at(i + 50), e.h * at(i + 70), 6 + 18 * at(i + 90)],
      way = `M${x} ${y}l${l} ${l * (at(i + 11) - 0.7)}`;
    e.line(way, 0.06, 1.6, 0.5);
    e.within([0, 1.4], () => e.line(way, 0.95, 1, 0.45));
  }
};
// Paint in the measures of a larger sheet.
const drawnAt = (e, w, h, draw) => e.within([0, 0, e.w / w, e.h / h], draw);
// A flat strap of gold with bevelled edges, the way the painter drew every border.
const gilded = (e, path, wide, { body = 0.56, drop = 0.7 } = {}) => {
  if (drop) e.soft(path, 0, { width: wide + 2, blur: 8, alpha: drop, dy: 3 });
  e.line(path, 0.05, wide + 3, 0.95);
  e.line(path, 0.9, wide, 1, 'trim');
  e.line(path, body, wide * 0.66, 1, 'trim');
  e.within([wide * 0.1, wide * 0.14], () => e.line(path, body * 0.72, wide * 0.36, 0.5));
};
// Dwarven knotwork: four straps that run from edge to edge of a strip and pass over and under one another.
// `turns` is how many times they touch each edge.
const interlace = (e, [x, y, w, h], turns = Math.round((1.9 * w) / h), size = 0.14) => {
  const step = w / turns,
    wide = h * size,
    [top, low] = [y + wide * 0.8, y + h - wide * 0.8],
    all = Array.from({ length: turns + 4 }, (_, i) => i - 3);
  const run = (from, to) =>
    all.map((i) => `M${x + (i + 0.5) * step} ${from}L${x + (i + 2.5) * step} ${to}`).join('');
  e.clip(`M${x} ${y - 4}H${x + w}V${y + h + 4}H${x}Z`, () => {
    const [falling, rising] = [run(top, low), run(low, top)];
    gilded(e, falling, wide);
    gilded(e, rising, wide, { drop: 0.4 });
    // Along the middle the falling straps lie on top again.
    const [cx, cy] = [step * 0.46, h * 0.12],
      middle = (top + low) / 2;
    e.clip(
      all.map((i) => `M${x + (i + 1.5) * step - cx} ${middle - cy}h${2 * cx}v${2 * cy}h${-2 * cx}Z`).join(''),
      () => gilded(e, falling, wide, { drop: 0 }),
    );
  });
};
// A lozenge of gold with a dark heart, as on the belt.
const lozenge = (e, x, y, w, h = w * 1.2) =>
  gilded(e, `M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`, w * 0.42);

// The fur of the menu is paler and cooler than other hides.
const hoar = 0xccb498;
// Bronze is dark and warm with smoke, so that the gold on it shines.
const smoked = 0x72492f;
// Gear of any quality keeps the colours of the menu. Whatever was painted so far is stored against plain
// gold, so from here on only strokes of the second dye change with the quality of a piece. `plain` and
// `rest` say what its two dyes were, and `polish` how much of the shine of gold the first of them has. With
// `cloth` that one stays free.
const settle = (e, { plain = smoked, rest = stuff.hide, polish = 0.4, cloth = false } = {}) => {
  const art = e.flush(),
    dyes = [rest, plain, stuff.gold].map(pigment),
    leaf = dyes[2],
    shares = dyes.map((p) => strength(...p) / strength(...leaf));
  for (let i = 0; i < art.length; i += 4) {
    const a = art[i + 3] * 2,
      x = a < 1 ? 1 - a : 0,
      z = a > 1 ? a - 1 : 0,
      y = 1 - x - z,
      own = cloth ? y : 0,
      ours = y - own,
      v = strength(art[i], art[i + 1], art[i + 2]) / even,
      // As bright as before, measured against the other dye.
      w = v * (own + x * shares[0] + ours * shares[1] + z),
      gilt = v * z - w * (1 - own);
    for (let k = 0; k < 3; k++)
      art[i + k] += v * (dyes[0][k] * x + dyes[1][k] * ours) + gilt * leaf[k] + (w - v) * even;
    art[i + 3] = cloth ? 1 - own / 2 : 0.5 + 0.5 * (y * polish + z);
  }
};
// Leather is dull.
const tanned = { plain: stuff.leather, polish: 0 };
// What those dyes are for gear of every quality, by the number of its trim.
const tints = [0xc38f5a, 0xa57a50, 0x6fa860, 0x5f8fd0, 0xa070d4, 0x8a6a50];
const inlaid = (tile) => tints[(tile - 32) >> 4];
// Paint for settled cells, and for gold that stays gold.
const gilt = paint('dress', 'gold');
// A thin line inside the borders of a finished cell, in the colour of its quality.
const inlay = (e, path, wide = 3) => {
  e.line(path, 0.04, wide + 2.4, 0.9, 'accent');
  e.line(path, 0.62, wide, 1, 'accent');
  e.within([-0.3, -0.5], () => e.line(path, 0.9, wide * 0.35, 0.9, 'accent'));
};
// A piece of armour out of the painting, just as it is.
// Straight from the painting, with its depths a little darker and its gold a little purer, for the sun of the
// game is paler than the painted one.
const forged = (e, from, options) => e.lay(from, { dye: 'gold', trim: () => 1, even: 0.15, ...options });
const deepen = (e, bite = 0.45, pure = 1.3) => {
  const art = e.flush();
  for (let i = 0; i < art.length; i += 4) {
    const v = strength(art[i], art[i + 1], art[i + 2]),
      deep = 0.92 * (v / 0.5) ** bite;
    // A little red and yellow stand in for the evening sun.
    for (let k = 0; k < 3; k++)
      art[i + k] = max(0, (v + (art[i + k] - v) * pure + v * [0.05, 0, -0.1][k]) * deep);
  }
};

// Lengths of painted border, from their inner edge to the outer one.
const lengths = {
  gold: [
    [[1493, 630], [1478, 633], [1464, 635], [1450, 639], [1434, 646]],
    [[1494, 645], [1478, 649], [1464, 653], [1450, 657], [1434, 663]],
  ],
  bronze: [
    [[1565, 512], [1564, 545], [1563, 580], [1562, 615], [1561, 638]],
    [[1553, 512], [1552, 545], [1551, 580], [1550, 615], [1549, 645]],
  ],
};
const strips = {};
const strip = (name) =>
  (strips[name] ??= (() => {
    const e = new Anvil(name === 'gold' ? 120 : 250, 24);
    forged(e, lengths[name], { even: 0.3 });
    return { art: e.flush(), w: e.w, h: e.h, wide: e.light.canvas.width };
  })());
// Borders of painted metal, mitred at their corners. Each is [corners, width, which one], and the plate that
// it frames lies to the left of its way.
const borders = (e, list, { drop = 0.8 } = {}) => {
  const ways = list.map(([points]) => 'M' + points.map((p) => p.join(' ')).join('L'));
  list.forEach(([, wide], i) => {
    if (drop) e.soft(ways[i], 0, { width: wide, blur: 10, alpha: drop, dy: 3 });
    e.line(ways[i], 0.04, wide + 3, 0.95);
  });
  const art = e.flush(),
    { width: W, height: H } = e.light.canvas,
    { a, b, c, d, e: ox, f: oy } = e.light.getTransform(),
    turned = sign(a * d - b * c),
    size = sqrt(abs(a * d - b * c));
  for (const [points, wide, name = 'gold'] of list) {
    const { art: from, w, h, wide: row } = strip(name),
      line = points.map(([x, y]) => [a * x + c * y + ox, b * x + d * y + oy]),
      half = (wide * size) / 2,
      ways = line.slice(1).map(([x, y], i) => {
        const [dx, dy] = [x - line[i][0], y - line[i][1]],
          long = hypot(dx, dy);
        return [dx / long, dy / long, long];
      });
    let run = 0;
    ways.forEach(([dx, dy, long], i) => {
      const [[x0, y0], [x1, y1]] = [line[i], line[i + 1]],
        // Where this length meets its neighbours: along the line that halves the corner.
        ends = [ways[i - 1], ways[i + 1]].map((n) => n && [dx + n[0], dy + n[1]]),
        reach = half * 2.4;
      for (let y = max(0, floor(min(y0, y1) - reach)); y < min(H, max(y0, y1) + reach); y++)
        for (let x = max(0, floor(min(x0, x1) - reach)); x < min(W, max(x0, x1) + reach); x++) {
          const [px, py] = [x + 0.5 - x0, y + 0.5 - y0],
            along = px * dx + py * dy,
            aside = turned * (py * dx - px * dy);
          if (abs(aside) > half) continue;
          if (ends[0] ? px * ends[0][0] + py * ends[0][1] < 0 : along < 0) continue;
          if (ends[1] ? (px - dx * long) * ends[1][0] + (py - dy * long) * ends[1][1] >= 0 : along > long)
            continue;
          // The strip runs there and back again for as long as it is needed.
          const t = (((run + along) * 0.75 * h) / (2 * half) + 4 * w) % (2 * w),
            u = min(w - 1, floor(t < w ? t : 2 * w - t)),
            v = min(h - 1, floor((0.5 + aside / (2 * half)) * h)),
            k = ((v + 3) * row + u + 3) * 4,
            to = (y * W + x) * 4,
            cover = min(1, half - abs(aside) + 0.4);
          for (let n = 0; n < 4; n++) art[to + n] += (from[k + n] - art[to + n]) * cover;
        }
      run += long;
    });
  }
};

// Two tiers of the skirt from the front edge to the side, and the narrow straps between them and the middle.
const skirts = [
  [
    [[1532, 502], [1514, 502], [1492, 509], [1472, 515], [1457, 520]],
    [[1519, 540], [1503, 538], [1482, 538], [1462, 541], [1449, 546]],
    [[1513, 556], [1497, 553], [1478, 553], [1462, 554], [1450, 558]],
    [[1507, 575], [1491, 570], [1476, 568], [1462, 569], [1450, 573]],
  ],
  [
    [[1513, 577], [1497, 578], [1478, 578], [1462, 579], [1450, 581]],
    [[1507, 612], [1490, 612], [1470, 612], [1451, 616], [1438, 622]],
    [[1502, 630], [1486, 627], [1464, 630], [1440, 638], [1420, 648]],
    [[1498, 647], [1480, 648], [1456, 651], [1432, 659], [1412, 671]],
  ],
];
// The trunk, from the collar to the belt. Beard and fur hide the middle and the corners of the painted one.
const chestDeep = 0.56;
rich('rune-cuirass', 512, 200, (e) => {
  grained(e, 'bronze', 'gold', 'lining');
  // Dark cloth, and on it one plate in front, one behind and one under either arm.
  e.wash('accent', 0.5, 0.46, 0.4);
  // Drawn 512 by 224.
  drawnAt(e, 512, 224, () => {
    e.creases([[130, 40, 60, 12, 12], [380, 44, 60, -12, 12], [230, 196, 50, 8, 10], [280, 206, 50, -8, 10]]);
    // Two straps cross over the belly and run down under the belt.
    borders(e, [
      [[[182, 158], [292, 232]], 15, 'bronze'],
      [[[330, 158], [220, 232]], 15, 'bronze'],
    ]);
    const breast = [[0, 2], [74, 4], [86, 50], [84, 104], [72, 158], [0, 134]],
      ribs = [[0, 84], [27, 94], [30, 216], [0, 212]];
    const plate = (x, points, y0, y1) =>
      e.within([x, 0], () => e.slab(sym(points), lit(0.5, 0.44, 0.34, y0, y1), { drop: 0.9 }));
    for (const x of [0, 256, 512]) plate(x, breast, 0, 150);
    for (const x of [128, 384]) plate(x, ribs, 84, 216);
    worn(e, 3);
    // Straps of gold cross over each half, around a lozenge in the middle.
    for (const x of [0, 256, 512])
      e.halves(x, () => {
        gilded(e, 'M-4 6L92 58', 9);
        gilded(e, 'M8 52L84 132', 13);
        gilded(e, 'M92 62L10 134', 13);
      });
    for (const x of [0, 256, 512]) lozenge(e, x, 92, 18, 24);
    for (const x of [128, 384]) {
      gilded(e, `M${x - 26} 112L${x + 26} 160M${x - 26} 208L${x + 26} 160`, 9);
      gilded(e, `M${x + 26} 112L${x - 26} 160M${x + 26} 208L${x - 26} 160`, 9);
    }
  });
  drawnAt(e, 512, 224, () => {
    for (const x of [0, 256, 512])
      e.halves(x, () =>
        borders(e, [
          [[[74, -8], [85, 44], [84, 100], [70, 166]], 17],
          [[[76, 164], [38, 148], [0, 135]], 17],
        ]),
      );
    for (const x of [128, 384])
      borders(e, [[[[x - 26, 230], [x - 26, 94], [x + 26, 94], [x + 26, 230]].reverse(), 12, 'bronze']]);
  });
  settle(e);
  drawnAt(e, 512, 224, () => {
    for (const x of [0, 256, 512])
      e.halves(x, () => inlay(e, 'M62 -6Q74 60 66 118L58 145L36 137L0 124', 2.4));
  });
});
// Pale fur is sewn together from what the painting shows of it, with the hair running down. Each patch lists
// rows of points from the roots to the tips. The first two are whole shoulders, the next two the thickest of
// the hair and the last two its ends in the light.
const locks = [
  [
    [[1504, 320], [1502, 284], [1500, 242]],
    [[1480, 318], [1468, 282], [1466, 244]],
    [[1446, 312], [1434, 290], [1428, 256]],
    [[1414, 326], [1404, 308], [1393, 284]],
    [[1386, 360], [1377, 342], [1366, 326]],
  ],
  [
    [[1650, 246], [1656, 272], [1670, 304]],
    [[1676, 249], [1678, 280], [1684, 316]],
    [[1705, 266], [1704, 296], [1704, 326]],
    [[1732, 290], [1729, 318], [1725, 344]],
    [[1752, 320], [1748, 344], [1744, 362]],
  ],
  [[[1492, 252], [1498, 298]], [[1452, 260], [1456, 308]], [[1410, 270], [1410, 314]]],
  [[[1434, 264], [1426, 308]], [[1400, 292], [1402, 326]], [[1368, 320], [1382, 346]]],
  [[[1714, 324], [1708, 278]], [[1730, 340], [1730, 298]], [[1744, 356], [1750, 318]]],
];
// Lay patches over one another, each [which, x, y, w, h, reversed]. They fade into what lies beneath wherever
// they end inside the cell.
const sew = (e, list, options) => {
  for (const [which, x, y, w, h, turned = false] of list) {
    const ends = [x > 0, y > 0, x + w < e.w, y + h < e.h].map(
      (inside, i) => (inside ? (i % 2 ? h : w) * 0.4 : 0),
    );
    e.lay(locks[which], {
      dye: 'fur', trim: 0, even: 0.6, ...options,
      to: [x, y, w, h],
      turned,
      feather: turned ? [ends[2], ends[1], ends[0], ends[3]] : ends,
    });
  }
};
// Soft tufts shaped like flames, `wide` across and `long`. The lower ones come first, so that every tip
// lies in the light upon the shaded root of the next.
const tufted = (e, wide, long, force = 1) => {
  const at = scatter(e.w),
    c = e.light,
    list = [];
  for (let y = -long * 0.7; y < e.h; y += long * 0.34)
    for (let x = 0; x < e.w + wide; x += wide * 0.8)
      list.push([x + wide * (at(list.length) - 0.5), y + long * 0.5 * (at(list.length + 400) - 0.5)]);
  list.sort((p, q) => q[1] - p[1]);
  c.save();
  list.forEach(([x, y], i) => {
    const w = wide * (0.28 + 0.32 * at(i + 90)),
      l = long * (0.7 + 0.6 * at(i + 50)),
      s = wide * 1.5 * (at(i + 33) - 0.5);
    const flame = (r, down) =>
      new Path2D(
        `M${x - r} ${y + down}c${-r * 0.1} ${l * 0.45} ${r * 0.6 + s * 0.4} ${l * 0.72} ${r + s} ${l}` +
          `c${r * 0.2 - s * 0.1} ${-l * 0.3} ${r * 1.1 - s} ${-l * 0.5} ${r - s} ${-l}Z`,
      );
    const paint = (stops, r, down) => {
      const g = c.createLinearGradient(0, y, 0, y + l);
      for (const [t, v, a] of stops) {
        const n = round(v * 255);
        g.addColorStop(t, `rgba(${n},${n},${n},${a * force})`);
      }
      c.fillStyle = g;
      c.fill(flame(r, down));
    };
    paint([[0.25, 0.1, 0], [1, 0.1, 0.48]], w * 1.2, 5);
    paint([[0.05, 0.3, 0], [0.4, 0.4, 0.4], [0.7, 0.58, 0.45], [1, 0.94, 0.7]], w, 0);
    // A pair of single hairs in each.
    for (const k of [-0.3, 0.55])
      e.line(
        `M${x + k * w} ${y + l * 0.3}q${-k * w * 0.1} ${l * 0.4} ${s * 0.8 - k * w * 0.8} ${l * 0.62}`,
        k > 0.5 ? 0.12 : 0.95, 1.1, 0.26 * force,
      );
  });
  c.restore();
};
// A shoulder of it, from the neck (above) down to the tips and from the front (left) over the top to the
// back.
rich('rune-fur', 256, 256, (e) => {
  sew(e, [[2, 0, 0, 256, 256], [0, 0, 0, 160, 256], [1, 96, 0, 160, 256]]);
  tufted(e, 25, 50);
  e.soft('M-6 254H262', 1, { width: 22, blur: 30, alpha: 0.3 });
});
// Plates over the arm, from their front edge to the outer side.
// Half of a plate under the fur, from its edge to its middle. Only the lower part looks out.
rich('rune-pauldron', 176, 144, (e) => {
  grained(e, 'bronze', 'gold');
  e.wash('base', 0.2, 0.46, 0.42, 0.38);
  worn(e, 5);
  interlace(e, [20, 30, 156, 78], 4, 0.16);
  borders(e, [[[[5, -12], [5, 129], [190, 129]], 22]]);
  for (const x of [6, 62, 118]) e.rivet(x, 130, 3.4);
  settle(e);
  inlay(e, 'M18 -6V114H182', 2.4);
});
rich('rune-lame', 144, 72, (e) => {
  grained(e, 'bronze', 'gold');
  e.wash('base', 0.16, 0.42, 0.44);
  for (const x of [40, 92, 144]) lozenge(e, x, 26, 12, 13);
  borders(e, [[[[10, -12], [10, 59], [156, 59]], 22]]);
  settle(e);
});
// Limbs are painted from the inner side over the front to the outer one, and back again behind.
rich('rune-bracer', 304, 200, (e) => {
  grained(e, 'bronze', 'gold');
  e.wash('base', 0.46, 0.46, 0.42, 0.36);
  worn(e, 6);
  const sides = [0, 76, 152, 228, 304];
  for (const x of sides.slice(0, 4))
    e.within([x + 38, 30, 1, 1, PI / 2], () => interlace(e, [0, -26, 136, 52], 3, 0.17));
  for (const x of sides) borders(e, [[[[x, 20], [x, 180]], 18, x % 152 ? 'bronze' : 'gold']]);
  for (const x of [0, 152, 304]) for (const y of [56, 98, 140]) lozenge(e, x, y, 13);
  borders(e, [[[[310, 13], [-6, 13]], 28], [[[-6, 182], [310, 182]], 34]]);
  for (const x of sides) for (const y of [13, 182]) e.rivet(x, y, 4);
  settle(e);
  inlay(e, 'M-6 31H310M-6 161H310', 2.6);
});
rich('rune-cuff', 128, 96, (e) => {
  forged(
    e,
    [
      [[1364, 545], [1380, 534], [1395, 527], [1406, 525]],
      [[1363, 562], [1378, 554], [1393, 545], [1411, 537]],
      [[1358, 588], [1376, 578], [1400, 564], [1411, 546]],
    ],
    { turned: true, gain: 0.9 },
  );
  e.stain('M-6 -6H134V102H-6Z', 'rust', { blur: 1, alpha: 0.5 });
  deepen(e, 0.6);
  settle(e);
});
// Half a belt, from the buckle to the spine.
rich('rune-belt', 448, 72, (e) => {
  grained(e, 'bronze', 'gold');
  e.wash('base', 0.7, 0.56, 0.4);
  const strap = [[[1548, 457], [1528, 458], [1507, 461]], [[1558, 499], [1530, 500], [1503, 501]]],
    bar = [[[1507, 459], [1490, 463]], [[1502, 506], [1487, 504]]],
    knot = [[[1491, 463], [1475, 468], [1462, 475]], [[1487, 504], [1471, 511], [1456, 519]]];
  const paint = { even: 0.4 };
  forged(e, strap, { ...paint, to: [0, 0, 152, 72], feather: [0, 0, 0, 0] });
  forged(e, knot, { ...paint, to: [180, 0, 88, 72] });
  forged(e, strap, { ...paint, to: [296, 0, 120, 72] });
  for (const y of [5, 67]) {
    e.soft(`M-6 ${y + (y < 36 ? 7 : -7)}H454`, 0, { width: 5, blur: 7, alpha: 0.8 });
    e.line(`M-6 ${y}H454`, 0.05, 10, 0.9);
    e.line(`M-6 ${y}H454`, 0.58, 8, 1, 'trim');
    e.line(`M-6 ${y - 2}H454`, 0.92, 2, 0.9, 'trim');
  }
  for (const x of [150, 266, 414]) {
    e.soft(`M${x - 2} 0V72M${x + 36} 0V72`, 0, { width: 4, blur: 6, alpha: 0.8 });
    forged(e, bar, { ...paint, to: [x, 0, 34, 72] });
  }
  deepen(e);
  settle(e);
  inlay(e, 'M-6 13H146M190 13H262M306 13H410M-6 59H146M190 59H262M306 59H410', 2);
});
const square = (xs, ys) => ys.map((y) => xs.map((x) => [x, y]));
rich('rune-buckle', 144, 160, (e) => {
  forged(e, square([1543, 1596, 1642], [424, 478, 538]));
  deepen(e);
  settle(e);
});
rich('rune-gem', 72, 96, (e) =>
  e.lay(square([1576, 1595, 1614], [453, 478, 502]), { dye: 'gold', trim: 0, even: 0, gain: 1.15 }),
);
// Plates of the skirt, from their front edge to the middle, where the paint folds back.
for (const [i, from] of skirts.entries())
  rich('rune-tier-' + i, 192, 144, (e) => {
    grained(e, 'bronze', 'gold');
    forged(e, from, { us: [0, 0.16, 0.42, 0.72, 1], vs: [0, 0.5, 0.76, 1], feather: [0, 0, 30, 0] });
    e.fill('M30 -9H201V112H30Z', { stops: [[0, 0.2], [0.3, 0.46], [1, 0.4]], y0: 0, y1: 112 });
    worn(e, 20 + i);
    interlace(e, [36, i ? 20 : 26, 156, i ? 76 : 70], 4, 0.16);
    borders(e, [[[[15, -14], [15, 126], [206, 126]], 31]]);
    for (const [x, y] of [[15, 127], [72, 127], [132, 127], [15, 66]]) e.rivet(x, y, 3.8);
    settle(e);
    inlay(e, 'M33 -6V108H198', 2.8);
  });
// The narrow plates before them, on both sides of the long panel.
for (const i of [0, 1])
  rich('rune-strap-' + i, 72, 144, (e) => {
    grained(e, 'bronze', 'gold');
    e.wash('base', 0.14, 0.4, 0.46, 0.4);
    worn(e, 31 + i);
    lozenge(e, 36, i ? 76 : 70, 11, 24);
    borders(e, [[[[7, -14], [7, 128], [65, 128], [65, -14]], 15]]);
    for (const x of [7, 65]) e.rivet(x, 128, 3.2);
    settle(e);
  });
rich('rune-tabard', 160, 336, (e) => {
  grained(e, 'bronze', 'gold');
  e.wash('base', 0.5);
  forged(
    e,
    [
      [[1557, 506], [1576, 506], [1595, 506], [1612, 506], [1626, 506]],
      [[1553, 600], [1574, 600], [1595, 600], [1616, 600], [1632, 600]],
      [[1549, 656], [1572, 678], [1597, 701], [1619, 678], [1640, 656]],
    ],
    { vs: [0, 0.62, 1], gain: 0.95 },
  );
  deepen(e, 0.6);
  settle(e);
  inlay(e, 'M31 -6V262L80 312L129 262V-6', 2.6);
});
// The dark cloth that hangs lower, with a gilded point.
rich('rune-tail', 80, 176, (e) => {
  grained(e, 'leather', 'gold');
  e.wash('base', 0.4, 0.5, 0.56);
  e.lay(
    [
      [[1545, 700], [1567, 702], [1588, 704]],
      [[1543, 740], [1567, 740], [1590, 742]],
      [[1541, 768], [1566, 791], [1592, 769]],
    ],
    { to: [0, 60, 80, 116], dye: 'leather', even: 0.2, feather: [0, 30, 0, 0] },
  );
  for (const x of [4, 76]) gilded(e, `M${x} -6V94`, 8, { body: 0.5 });
  settle(e, tanned);
});
// Boots: a plate before the shin with a kite of steel in its knot, bound leather behind, and a toe in bands
// of metal.
rich('rune-greave', 240, 112, (e) => {
  grained(e, 'bronze', 'gold');
  e.wash('base', 0.4, 0.46, 0.38);
  worn(e, 9);
  e.halves(120, () => {
    gilded(e, 'M92 6L46 56L92 106', 10);
    gilded(e, 'M44 -6L92 48M44 118L92 64', 10);
    gilded(e, 'M-2 -10L58 56L-2 122', 13);
  });
  borders(e, [[[[17, -12], [17, 124]], 27], [[[223, 124], [223, -12]], 27]]);
  settle(e);
  inlay(e, 'M34 -6V118M206 -6V118', 2.4);
});
rich('rune-shaft', 88, 96, (e) => {
  grained(e, 'leather', 'gold');
  e.wash('base', 0.66, 0.56, 0.42);
  for (const y of [15, 47, 79]) {
    e.soft(`M-6 ${y + 11}H94`, 0, { width: 6, blur: 9, alpha: 0.8 });
    e.line(`M-6 ${y - 9}H94`, 0.9, 2.4, 0.8);
    e.line(`M-6 ${y + 10}H94`, 0.05, 3, 0.9);
    e.rivet(40, y, 4);
  }
  settle(e, tanned);
});
// The band around the ankle, bevelled above and below.
rich('rune-ankle', 176, 48, (e) => {
  forged(e, [
    [
      [1411, 798], [1424, 780], [1440, 766], [1456, 759], [1467, 757], [1480, 760], [1494, 768], [1506, 780],
      [1519, 800],
    ],
    [
      [1414, 812], [1430, 792], [1444, 779], [1458, 772], [1468, 770], [1479, 773], [1490, 780], [1502, 792],
      [1516, 812],
    ],
  ], { gain: 1.1 });
  e.line('M-6 44H182', 0.05, 4, 0.8);
  settle(e);
});
// Across the cell a boot runs from heel to toe, and down it from one side over the top to the other.
const boot = { heel: [0, 0.3], shoe: [0.31, 0.46], band: [0.47, 0.64], cap: [0.65, 1] };
rich('rune-boot', 240, 144, (e) => {
  grained(e, 'bronze', 'gold');
  e.wash('base', 0.4, 0.56, 0.4);
  const [heel, shoe, band, cap] = Object.values(boot).map((ends) => ends.map((t) => 240 * t));
  // Bands of warm bronze, each dark where it slips under the one before it and rounded toward its rim.
  for (const [[from, to], bright] of [[heel, 0.36], [shoe, 0.42], [band, 0.46], [cap, 0.4]])
    e.within([from, 72, 1, 1, -PI / 2], () =>
      e.fill(
        `M-90 -3H90V${to - from + 3}H-90Z`,
        { stops: [[0, 0.1], [0.24, bright - 0.06], [0.7, bright + 0.1], [1, bright]], y0: 0, y1: to - from },
      ),
    );
  worn(e, 7);
  // The cap over the toes stands out from beneath a last band, its polished top bright against the sides.
  const toes = cap[0] + 0.46 * (cap[1] - cap[0]);
  e.fill(`M${toes} -6H252V150H${toes}Z`, 0.36, 'base');
  e.soft(`M${toes + 18} 40V104`, 1, { width: 10, blur: 16, alpha: 0.4 });
  e.soft(`M${toes + 6} -6V150`, 0, { width: 6, blur: 10, alpha: 0.9 });
  e.soft(`M${band[0] + 14} 20V124M${shoe[0] + 12} 24V120M${cap[0] + 16} 30V114`, 1, {
    width: 8, blur: 14, alpha: 0.26,
  });
  e.stain('M-6 -6H246V24H-6ZM-6 120H246V150H-6Z', 'hide', { blur: 24, alpha: 0.5 });
  borders(e, [
    [[[heel[0] + 5, 156], [heel[0] + 5, -12]], 10],
    [[[heel[1] - 6, 156], [heel[1] - 6, -12]], 11],
    [[[shoe[1] - 4, 156], [shoe[1] - 4, -12]], 8],
    [[[band[1] - 6, 156], [band[1] - 6, -12]], 12],
    [[[toes, 156], [toes, -12]], 13],
    [[[toes + 30, 156], [toes + 30, -12]], 9],
  ]);
  for (const x of [heel[1] - 6, band[1] - 6, toes]) for (const y of [16, 50, 94, 128]) e.rivet(x, y, 2.8);
  settle(e);
  inlay(e, `M${band[1] - 14} -6V150`, 2);
});
// A heavy sole of iron-bound leather, with a lit edge above.
rich('rune-sole', 224, 32, (e) => {
  forged(
    e,
    [[[1648, 851], [1690, 850], [1755, 847]], [[1650, 866], [1690, 868], [1755, 863]]],
    { even: 0.5 },
  );
  borders(e, [[[[-6, 5], [230, 5]], 10]], { drop: 0 });
  e.soft('M-6 13H230', 0, { width: 5, blur: 8, alpha: 0.8 });
  // Dark leather beneath, worn at the edge.
  e.fill('M-9 21H233V41H-9Z', { stops: [[0, 0.24], [0.5, 0.36], [1, 0.4]], y0: 21, y1: 32 });
  settle(e, { polish: 0 });
});
rich('rune-hose', 112, 160, (e) => {
  grained(e, 'hide');
  e.wash('base', 0.72, 0.62, 0.56, 0.5);
  for (let y = 14; y < 160; y += 26) e.creases([[(y * 7) % 30, y, 80, 10, 12], [60, y + 13, 70, -9, 12]]);
  e.stitches('M56 -6V166', 0.7);
});
rich('rune-hand', 224, 144, (e) => {
  grained(e, 'skin', 'lining');
  e.wash('base', 0.6);
  // Drawn 240 by 160.
  drawnAt(e, 240, 160, () => {
    // Dark bindings around the palm leave the knuckles bare.
    e.fill('M-9 -9H249V66H-9Z', { stops: [[0, 0.42], [1, 0.56]], y0: 0, y1: 66 }, 'accent');
    for (const y of [12, 30, 48, 64]) {
      e.line(`M-6 ${y}Q120 ${y + 6} 246 ${y}`, 0.04, 3, 0.8);
      e.line(`M-6 ${y + 3}Q120 ${y + 9} 246 ${y + 3}`, 0.9, 1.4, 0.5);
    }
    for (let i = 0; i < 5; i++) {
      const x = 48 * i;
      e.fill(
        `M${x} 101H${x + 48}V166H${x}Z`,
        { stops: [[0, 0.56], [0.4, 0.68], [1, 0.5]], y0: 101, y1: 160 },
      );
      for (const y of [104, 126]) e.soft(`M${x + 8} ${y}H${x + 40}`, 0.1, { width: 2, blur: 4, alpha: 0.6 });
      e.soft(`M${x + 16} 115H${x + 32}`, 1, { width: 5, blur: 8, alpha: 0.5 });
    }
  });
});
// Hair the colour of copper, and the parts of a beard that takes an hour to braid.
rich('rune-hair', 112, 192, (e) => {
  e.lay([[[1562, 264], [1610, 264]], [[1564, 298], [1612, 298]]], { dye: 'rust', trim: 0, even: 0.7 });
  const at = scatter(1);
  for (let i = 0; i < 26; i++) {
    const x = 112 * at(i) - 4,
      sway = 9 * (at(i + 60) - 0.5),
      y = 120 * at(i + 90) - 40;
    e.soft(`M${x} ${y}q${sway} 50 0 90t${sway} 90`, i % 2 ? 0.05 : 0.9, {
      width: 2 + 2 * at(i + 9), blur: 3, alpha: 0.3,
    });
  }
});
const strands = { dye: 'rust', trim: 0, even: 0.2 };
rich('rune-beard', 128, 184, (e) =>
  e.lay(
    [
      [[1566, 266], [1585, 258], [1606, 264]],
      [[1558, 278], [1588, 278], [1616, 276]],
      [[1560, 294], [1591, 296], [1615, 291]],
      [[1566, 304], [1595, 309], [1617, 302]],
      [[1564, 322], [1600, 324], [1624, 319]],
      [[1576, 343], [1602, 345], [1621, 338]],
    ],
    { ...strands, vs: [0, 0.16, 0.38, 0.52, 0.74, 1] },
  ),
);
rich('rune-link', 96, 64, (e) =>
  e.lay(
    [
      [[1518, 311], [1527, 307], [1536, 314], [1545, 306], [1554, 304]],
      [[1515, 320], [1525, 319], [1536, 323], [1547, 318], [1556, 315]],
      [[1520, 333], [1528, 334], [1537, 334], [1547, 333], [1554, 330]],
    ],
    strands,
  ),
);
rich('rune-tassel', 96, 112, (e) =>
  e.lay(
    [
      [[1590, 381], [1605, 379], [1618, 382]],
      [[1580, 398], [1605, 398], [1629, 398]],
      [[1586, 414], [1606, 416], [1625, 414]],
      [[1600, 434], [1606, 438], [1611, 432]],
    ],
    strands,
  ),
);
// Half a moustache, root to tip.
rich('rune-tache', 48, 152, (e) =>
  e.lay(
    [
      [[1580, 237], [1580, 243], [1580, 249]],
      [[1566, 236], [1568, 244], [1570, 252]],
      [[1552, 242], [1556, 250], [1559, 259]],
      [[1540, 251], [1543, 257], [1545, 263]],
      [[1526, 256], [1529, 259], [1532, 262]],
    ],
    strands,
  ),
);
const golden = { trim: () => 1, dye: 'gold', even: 0.1 };
rich('rune-ring', 112, 72, (e) =>
  e.lay(
    [
      [[1579, 354], [1590, 348], [1601, 346], [1612, 348], [1622, 355]],
      [[1582, 368], [1592, 363], [1603, 361], [1613, 363], [1622, 368]],
      [[1583, 382], [1593, 377], [1604, 376], [1614, 377], [1622, 382]],
    ],
    golden,
  ),
);
// A broad band with a raised rim, and runes cut into it on both sides of the stone.
rich('rune-circlet', 240, 36, (e) => {
  e.lay([[[1527, 207], [1546, 192], [1565, 186]], [[1532, 217], [1549, 204], [1567, 199]]], {
    ...golden, to: [0, 0, 120, 36], mirror: 120,
  });
  e.line('M-6 8.5H246M-6 27.5H246', 0.06, 2, 0.75);
  e.line('M-6 4H246M-6 31H246', 0.94, 3, 0.7);
  const cuts = [
    'M0 12V24M0 12L7 17L0 20',
    'M0 12L7 24M7 12L0 24',
    'M0 24V12L7 18V24',
    'M3 12V24M-2 15L3 12L8 15',
  ];
  e.halves(120, () => {
    for (let i = 0; i < 8; i++)
      e.within([22 + 13 * i, 0], () => {
        e.within([0.8, 1.2], () => e.line(cuts[i % 4], 0.96, 1.6, 0.6));
        e.line(cuts[i % 4], 0.03, 1.9, 0.85);
      });
  });
});
rich('rune-crest', 72, 88, (e) =>
  e.lay([[[1564, 175], [1596, 175]], [[1564, 206], [1596, 206]]], { ...golden, even: 0 }),
);
// Put one painted piece on another. Its upper left corner lies at `from`, `along` is the way its rows run and
// its first rows fade in.
const graft = (e, piece, [x0, y0], [dx, dy], soft) => {
  const [art, paint] = [e.flush(), piece.flush()],
    [W, w] = [e, piece].map((p) => p.light.canvas.width),
    fits = (v, size) => v >= -3 && v < size + 3;
  for (let y = 0; y < piece.h + 3; y++)
    for (let x = -3; x < piece.w + 3; x++) {
      const [X, Y] = [x0 + dx * x - dy * y, y0 + dy * x + dx * y];
      if (!fits(X, e.w) || !fits(Y, e.h)) continue;
      const k = ((y + 3) * w + x + 3) * 4,
        to = ((Y + 3) * W + X + 3) * 4,
        cover = ease(0, soft, y);
      for (let n = 0; n < 4; n++) art[to + n] += (paint[k + n] - art[to + n]) * cover;
    }
};
// The cloak: a broad hide that keeps its fur along both sides and the hem, with a band of knots.
rich('rune-cloak', 384, 288, (e) => {
  grained(e, 'leather', 'gold');
  e.wash('base', 0.72, 0.64, 0.58, 0.5);
  e.folds([
    [70, 10, 288, -12, 30],
    [126, 0, 288, -8, 34, 0.9],
    [192, 0, 288, 0, 30, 0.8],
    [250, 0, 288, 6, 32, 0.9],
    [314, 0, 288, 12, 34, 0.9],
  ]);
  const band = [176, 226];
  e.soft(`M-6 ${band[0] - 6}H390`, 0, { width: 6, blur: 10, alpha: 0.8 });
  e.fill(`M-9 ${band[0]}H393V${band[1]}H-9Z`, { stops: [[0, 0.44], [1, 0.3]], y0: band[0], y1: band[1] });
  interlace(e, [0, band[0] + 4, 384, 42], 11, 0.17);
  borders(e, [[[[390, band[0]], [-6, band[0]]], 11], [[[-6, band[1]], [390, band[1]]], 11]]);
  // Fur from the edge inward, its ends in the light.
  e.soft('M50 -6V240M334 -6V240M40 244H344', 0, { width: 10, blur: 16, alpha: 0.7 });
  const sewnOn = { second: 'fur', other: () => 1, pure: 0.4 };
  const strip = new Anvil(256, 54);
  sew(strip, [[3, 0, 0, 120, 54], [4, 70, 0, 120, 54], [3, 140, 0, 116, 54, true]], sewnOn);
  // On both sides the hair runs outward.
  tufted(strip, 22, 38);
  graft(e, strip, [53, 0], [0, 1], 12);
  graft(e, strip, [330, 255], [0, -1], 12);
  const hem = new Anvil(384, 58);
  sew(hem, [
    [3, 0, 0, 120, 58], [4, 72, 0, 120, 58], [3, 144, 0, 120, 58, true], [4, 210, 0, 110, 58, true],
    [3, 274, 0, 110, 58],
  ], sewnOn);
  tufted(hem, 22, 40);
  graft(e, hem, [0, 230], [1, 0], 12);
  settle(e, { rest: hoar, cloth: true });
  inlay(e, `M60 ${band[0] - 12}H324`, 2.6);
});
// The round shield: planks, two rings, four bands of knots and an amber in the middle.
rich('rune-shield', 200, 200, (e) => {
  grained(e, 'bronze', 'gold', 'lining');
  e.wash('base', 0.5, 0.44, 0.36);
  worn(e, 11);
  // Drawn 256 by 256.
  drawnAt(e, 256, 256, () => {
    const c = 128;
    const round = (r) => `M${c - r} ${c}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 -${2 * r} 0Z`;
    e.fill(round(58), { stops: [[0, 0.42], [1, 0.26]], y0: 70, y1: 186 }, 'accent');
    for (let i = 0; i < 8; i++)
      e.within([c, c, 1, 1, (i * PI) / 4 + PI / 8], () => {
        e.line('M0 -64V-116', 0.04, 3, 0.8);
        e.line('M2 -64V-116', 0.92, 1.6, 0.6);
      });
    for (let i = 0; i < 4; i++) {
      e.within([c, c, 1, 1, (i * PI) / 2 + PI / 4], () => {
        e.within([0, -60, 1, 1, -PI / 2], () => interlace(e, [0, -15, 56, 30]));
        gilded(e, 'M-19 -58V-116', 6);
        gilded(e, 'M19 -58V-116', 6);
      });
      e.within([c, c, 1, 1, (i * PI) / 2], () => lozenge(e, 0, -88, 15));
    }
    gilded(e, round(119), 14);
    gilded(e, round(58), 12);
    for (let i = 0; i < 16; i++) e.rivet(c + 119 * cos((i * PI) / 8), c + 119 * sin((i * PI) / 8), 3.4);
    settle(e);
    inlay(e, round(107), 3);
  });
});
// The blade of the axe, from the haft at the left to the edge at the right.
rich('rune-axe', 136, 192, (e) => {
  grained(e, 'bronze', 'gold');
  e.wash('base', 0.46, 0.42, 0.36);
  worn(e, 13);
  // Drawn 160 by 224.
  drawnAt(e, 160, 224, () => {
    e.within([88, 44, 1, 1, PI / 2], () => interlace(e, [0, -34, 120, 68], 3, 0.15));
    gilded(e, 'M-6 66L56 52L122 12Q146 60 150 112T120 208L62 172L-6 158', 13);
    settle(e);
    inlay(e, 'M-6 80L60 65L114 32Q133 70 137 112T113 187L66 159L-6 145', 3);
  });
});
// Its edge: ground steel, bright where it cuts, with runes along the bronze.
const crescent = [
  [0.26, 0.29], [0.31, 0.34], [0.4, 0.2], [0.435, 0], [0.41, -0.22], [0.3, -0.44], [0.25, -0.38],
  [0.32, -0.2],
  [0.34, 0], [0.32, 0.2],
];
rich('rune-edge', 64, 192, (e) => {
  const spot = ([x, y]) => [((x - 0.25) / 0.185) * 64, ((0.34 - y) / 0.78) * 192],
    way = (list) => 'M' + list.map((p) => spot(p).map((n) => n.toFixed(1)).join(' ')).join('L'),
    [cutting, back] = [crescent.slice(1, 6), [...crescent.slice(6), crescent[0]]];
  forged(
    e,
    [[[1536, 432], [1556, 424], [1577, 416]], [[1541, 442], [1560, 434], [1580, 425]]],
    { even: 0.9 },
  );
  e.stain('M-9 -9H73V201H-9Z', 'steel', { blur: 0, alpha: 0.7 });
  e.soft(way(back), 0, { width: 20, blur: 14, alpha: 0.7 });
  for (let i = 1; i < 14; i++) {
    const t = (i / 14) * 4,
      k = min(3, floor(t)),
      [a, b] = [back[k], back[k + 1]].map((p) => spot(p)),
      [x, y] = [0, 1].map((n) => lerp(a[n], b[n], t - k));
    gilded(
      e,
      i % 2 ? `M${x + 4} ${y - 4}L${x + 13} ${y}L${x + 4} ${y + 4}` : `M${x + 4} ${y}H${x + 14}`,
      2.4,
      { drop: 0 },
    );
  }
  gilded(e, way(back), 7, { drop: 0 });
  e.soft(way(cutting), 1, { width: 14, blur: 9, alpha: 0.75 });
  e.line(way(cutting), 1, 4, 0.95);
  settle(e);
});
// ——— Leather, robes and vestments of the same people ———
swatches.weave = ['base', 'hide', [1476, 335, 9, 38], { force: 0.3 }];
swatches.tan = ['base', 'leather', [1555, 705, 26, 40], { force: 0.25 }];
// Everything these people wear is hemmed with the same gold.
const sewn = { rest: 0x7d4a20, cloth: true };
// A gem in a stepped setting of gold, painted flat.
const setStone = (e, x, y, r) => {
  const kite = (k) => {
    const [w, h] = [r * k, r * 1.25 * k];
    return `M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`;
  };
  e.soft(kite(1), 0, { blur: 10, alpha: 0.8, dy: 3 });
  e.fill(kite(1), lit(0.96, 0.6, 0.3, y - r, y + r), 'trim');
  e.fill(kite(0.74), 0.06, 'trim');
  e.fill(kite(0.62), lit(0.5, 0.75, 1, y - r, y + r), 'trim');
  e.line(`M${x - r * 0.3} ${y - r * 0.2}L${x} ${y - r * 0.55}`, 1, 2, 0.9);
};
// A star of so many points, or a sun when they are many. `deep` is how far in the notches go.
const starry = (points, r, deep, turn = 0) =>
  Array.from({ length: points * 2 }, (_, i) => {
    const way = turn + (i * PI) / points - PI / 2,
      k = i % 2 ? r * deep : r;
    return `${i ? 'L' : 'M'}${k * cos(way)} ${k * sin(way)}`;
  }).join('') + 'Z';
const disk = (r) => `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
// Every point has a lit side and a dark one, as if it were folded out of gold.
const folded = (e, points, r, deep) => {
  e.soft(starry(points, r, deep), 0, { blur: 12, alpha: 0.8, dy: 3 });
  e.fill(starry(points, r, deep), 0.62, 'trim');
  for (let i = 0; i < points; i++) {
    const way = (2 * PI * i) / points - PI / 2,
      [tip, side] = [way, way + PI / points].map(
        (t, k) => [cos(t), sin(t)].map((n) => n * (k ? r * deep : r)),
      );
    e.fill(`M0 0L${tip.join(' ')}L${side.join(' ')}Z`, 0.34, 'trim');
  }
  e.line(starry(points, r, deep), 0.98, 1.6, 0.8, 'trim');
};
const emblems = {
  star(e, x, y, r) {
    e.within([x, y], () => {
      gilded(e, disk(r * 0.72), r * 0.09);
      e.within([0, 0, 1, 1, PI / 4], () => folded(e, 4, r * 0.66, 0.36));
      folded(e, 4, r, 0.3);
    });
    setStone(e, x, y, r * 0.24);
  },
  sun(e, x, y, r) {
    e.within([x, y], () => {
      e.within([0, 0, 1, 1, PI / 12], () => folded(e, 12, r * 0.86, 0.62));
      folded(e, 12, r, 0.56);
      e.fill(disk(r * 0.5), lit(0.86, 0.62, 0.36, -r * 0.5, r * 0.5), 'trim');
      gilded(e, disk(r * 0.5), r * 0.1);
    });
    setStone(e, x, y, r * 0.3);
  },
};
const tooled = (e) => {
  grained(e, 'tan', 'gold', 'lining');
  e.wash('base', 0.62, 0.56, 0.48, 0.42);
};
// The hunter's coat: panels of tooled leather, laced before the chest and buckled at the ribs.
rich('rune-coat', 512, 200, (e) => {
  tooled(e);
  // Drawn 512 by 224.
  drawnAt(e, 512, 224, () => {
    e.creases([[150, 60, 40, 10, 10], [146, 110, 46, -8, 10], [330, 80, 40, 9, 10], [324, 130, 46, -8, 10]]);
    e.halves(256, () => {
      e.slab('M34 -9H112Q124 60 104 128T96 233H34Z', lit(0.62, 0.5, 0.4, 0, 224));
      e.stitches('M104 -6Q114 60 95 126T86 230', 0.8);
      gilded(e, 'M112 -6Q124 60 104 128T96 230', 9);
      for (const y of [34, 78, 122, 166]) {
        e.line(`M-4 ${y}L30 ${y - 16}`, 0.04, 6, 0.9);
        e.line(`M-4 ${y - 1}L30 ${y - 17}`, 0.86, 3, 0.8, 'trim');
        e.rivet(34, y - 17, 5);
      }
      e.fill('M118 146H262V176H118Z', lit(0.5, 0.4, 0.3, 146, 176));
      for (const y of [146, 176]) e.line(`M118 ${y}H262`, 0.9, 2, 0.6);
      gilded(e, 'M138 140V182M168 140V182', 7);
    });
    for (const s of [-1, 1])
      e.within([256 + s * 72, 28, 1, 1, PI / 2], () => interlace(e, [0, -19, 130, 38]));
    e.back(() => {
      e.slab('M-9 14H86L108 60L96 176L-9 200Z', lit(0.6, 0.48, 0.38, 14, 200));
      gilded(e, 'M-6 16H86L107 60L95 174L-6 197', 9);
      e.stitches('M-6 30H78L94 64L84 160L-6 182', 0.8);
    });
    for (const x of [0, 512]) e.within([x, 40, 1, 1, PI / 2], () => interlace(e, [0, -38, 126, 76], 4));
    settle(e, tanned);
    e.halves(256, () => inlay(e, 'M100 -6Q112 60 92 128T84 230', 2.4));
  });
});
rich('rune-flap', 192, 144, (e) => {
  tooled(e);
  e.wash('base', 0.36, 0.6, 0.54, 0.46);
  e.creases([[60, 30, 90, 8, 12], [90, 84, 80, -8, 12]]);
  e.stitches('M42 -6V98H198', 0.8);
  interlace(e, [56, 24, 136, 56], 3, 0.17);
  borders(e, [[[[15, -14], [15, 126], [206, 126]], 28]]);
  for (const [x, y] of [[15, 127], [72, 127], [132, 127], [15, 66]]) e.rivet(x, y, 3.8);
  settle(e, tanned);
  inlay(e, 'M32 -6V109H198', 2.8);
});
rich('rune-apron', 128, 288, (e) => {
  tooled(e);
  // Drawn 144 by 320.
  drawnAt(e, 144, 320, () => {
    e.folds([[24, 0, 320, 6, 20, 0.6], [112, 0, 320, -6, 20, 0.6]]);
    e.stitches('M22 -6V262L72 300L122 262V-6', 0.8);
    gilded(e, 'M8 -6V270L72 314L136 270V-6', 12);
    e.within([72, 0, 1, 1, PI / 2], () => interlace(e, [0, -30, 232, 60]));
    gilded(e, 'M36 240H108', 8);
    lozenge(e, 72, 266, 15);
    settle(e, tanned);
    inlay(e, 'M29 -6V257L72 291L115 257V-6', 2.4);
  });
});
rich('rune-wrap', 288, 144, (e) => {
  tooled(e);
  // Drawn 320 by 176.
  drawnAt(e, 320, 176, () => {
    for (const y of [36, 72, 108, 140]) {
      e.soft(`M-6 ${y + 6}H326`, 0, { width: 6, blur: 8, alpha: 0.8 });
      e.line(`M-6 ${y - 8}H326`, 0.86, 2, 0.6);
    }
    e.slab('M104 22H216V154H104Z', lit(0.66, 0.54, 0.42, 22, 154));
    e.within([160, 26, 1, 1, PI / 2], () => interlace(e, [0, -30, 124, 60], 4));
    gilded(e, 'M112 24V152M208 24V152', 9);
    gilded(e, 'M-6 10H326M-6 166H326', 13);
    for (const x of [60, 260]) for (const y of [54, 90, 124]) e.rivet(x, y, 4.5);
    settle(e, tanned);
    inlay(e, 'M-6 22H326M-6 154H326', 2.4);
  });
});
// A whole pelt, worn as a cloak: long hair down the middle and a fringe in the light all around it.
rich('rune-hide', 224, 200, (e) => {
  sew(e, [[2, 0, 0, 224, 200], [0, 0, 0, 130, 200], [0, 94, 0, 130, 200, true]], { pure: 0.45, even: 0.8 });
  tufted(e, 24, 54, 0.8);
  // Dark along the spine and pale around the edge.
  e.soft('M112 -6V170', 0, { width: 26, blur: 44, alpha: 0.5 });
  e.soft('M-6 -6V206H230V-6', 1, { width: 14, blur: 30, alpha: 0.3 });
});
// Robes: the cloth and its lining take their colours from the calling, the gold and the knots are the same.
const broidered = (e) => {
  grained(e, 'weave', 'gold');
  e.wash('base', 0.7, 0.6, 0.52, 0.46);
};
rich('rune-robe', 448, 200, (e) => {
  broidered(e);
  // Drawn 448 by 224.
  drawnAt(e, 448, 224, () => {
    e.folds([
      [100, 60, 224, 14, 16, 0.7],
      [140, 70, 224, 10, 14, 0.7],
      [310, 70, 224, -10, 14, 0.7],
      [350, 60, 224, -14, 16, 0.7],
    ]);
    e.halves(224, () => {
      // A broad stole over both shoulders, crossed before the chest.
      e.slab('M150 -9L30 224H-9V120L70 -9Z', lit(0.72, 0.56, 0.42, 0, 224), 'accent');
      gilded(e, 'M150 -6L36 224', 10);
      gilded(e, 'M74 -6L-6 122', 9);
      e.within([112, -6, 1, 1, PI - 1.112], () => interlace(e, [0, -17, 250, 34]));
    });
    e.back(() => {
      e.slab('M-9 -9H92L70 70L-9 150Z', lit(0.72, 0.56, 0.42, 0, 150), 'accent');
      gilded(e, 'M96 -6L72 72L-6 152', 10);
    });
    for (const x of [0, 448]) emblems.star(e, x, 56, 44);
    gilded(e, 'M-6 214H454', 10);
    settle(e, sewn);
    e.halves(224, () => inlay(e, 'M163 -6L48 224', 2.4));
  });
});
rich('rune-gown', 512, 288, (e) => {
  broidered(e);
  // Drawn 512 by 320.
  drawnAt(e, 512, 320, () => {
    const at = scatter(4);
    for (let i = 0; i < 14; i++) {
      const x = (512 * (i + 0.3)) / 14;
      e.folds([[x, -6, 330, 10 * (at(i) - 0.5), 26 + 10 * at(i + 9), 0.95]]);
    }
    e.soft('M-6 -2H518', 0, { width: 20, blur: 24, alpha: 0.6 });
    // Small stitched stars thicken toward the hem.
    for (let i = 0; i < 26; i++) {
      const [x, y] = [512 * at(i + 30), 40 + 170 * at(i + 60) ** 0.6];
      e.within([x, y], () => e.fill(starry(4, 5 + 5 * at(i + 80), 0.3), 0.8, 'trim'));
    }
    e.fill('M-9 236H521V329H-9Z', { stops: [[0, 0.6], [1, 0.36]], y0: 236, y1: 320 }, 'accent');
    interlace(e, [0, 246, 512, 46], 18, 0.17);
    borders(e, [[[[518, 238], [-6, 238]], 11], [[[-6, 302], [518, 302]], 13]]);
    settle(e, sewn);
    inlay(e, 'M-6 226H518', 2.8);
  });
});
rich('rune-bell', 240, 112, (e) => {
  broidered(e);
  // Drawn 256 by 160.
  drawnAt(e, 256, 160, () => {
    e.folds([
      [30, 0, 160, 6, 16, 0.8],
      [80, 0, 160, -6, 16, 0.8],
      [130, 0, 160, 6, 16, 0.8],
      [180, 0, 160, -6, 16, 0.8],
      [230, 0, 160, 5, 16, 0.8],
    ]);
    e.fill('M-9 98H265V169H-9Z', { stops: [[0, 0.6], [1, 0.4]], y0: 98, y1: 160 }, 'accent');
    interlace(e, [0, 106, 256, 38], 10, 0.17);
    borders(e, [[[[262, 98], [-6, 98]], 11], [[[-6, 151], [262, 151]], 13]]);
    settle(e, sewn);
    inlay(e, 'M-6 86H262', 2.8);
  });
});
// The long panel before a robe, and the plate over its shoulders, with the star of the mages or the sun of
// the clerics.
for (const [name, motif] of Object.entries(emblems)) {
  rich('rune-stole-' + name, 128, 320, (e) => {
    broidered(e);
    // Drawn 144 by 384.
    drawnAt(e, 144, 384, () => {
      e.folds([[30, 0, 384, 6, 18, 0.6], [114, 0, 384, -6, 18, 0.6]]);
      motif(e, 72, 74, 46);
      e.within([72, 132, 1, 1, PI / 2], () => interlace(e, [0, -29, 140, 58]));
      gilded(e, 'M10 132H134M10 272H134', 8);
      e.within([72, 312], () => folded(e, name === 'sun' ? 12 : 4, 28, name === 'sun' ? 0.6 : 0.3));
      for (const x of [30, 114]) lozenge(e, x, 100, 7);
      borders(e, [[[[8, -14], [8, 336], [72, 376], [136, 336], [136, -14]], 14]]);
      settle(e, sewn);
      inlay(e, 'M20 -6V329L72 361L124 329V-6', 2.6);
    });
  });
  // Half a guard, from its edge to its middle, where the emblem stands.
  rich('rune-guard-' + name, 176, 144, (e) => {
    const metal = name === 'sun';
    grained(e, metal ? 'bronze' : 'weave', 'gold');
    e.wash('base', ...(metal ? [0.5, 0.46, 0.36] : [0.66, 0.54, 0.42]));
    if (metal) worn(e, 41);
    // Drawn 192 by 160.
    drawnAt(e, 192, 160, () => {
      e.clip('M26 -9H201V136H26Z', () => {
        e.within([24, 112, 1, 1, 0], () => interlace(e, [0, -44, 100, 52]));
      });
      motif(e, 192, 70, 62);
      borders(e, [[[[14, -14], [14, 143], [206, 143]], 28]]);
      for (const [x, y] of [[14, 144], [74, 144], [14, 84]]) e.rivet(x, y, 4);
      settle(e, metal ? {} : sewn);
      inlay(e, 'M31 -6V125H198', 2.8);
    });
  });
}

// ——— Shapes ———
// Where the fur is painted: from its roots (0) to the tips at 1, over the length of a hide. `span` is how
// much of the picture it shows. The rest is for the hair that hangs past its edges.
const furred = ([from, to] = [0, 1], [left, right] = [0, 1]) => {
  const r = cell('rune-fur');
  return (v, u) => within(r, lerp(left, right, 0.06 + 0.88 * u), lerp(from, to, v));
};
// The soft ends of a pelt. Each is one small triangle that grows out of the hide with the same paint and the
// same light, so nothing shows where it begins. `at(v, u)` places the hide, v running the way the hair lies
// and u from its left to its right as seen from outside. `rows` lists [where they grow, how many, how long,
// [from, to] across].
function tips(at, paint, rows, { long, rise = 0.25, sway = 0.5, hang = () => 0, tone = () => 1 }) {
  const list = [],
    step = 0.05,
    inside = (u) => min(1, max(0, u));
  rows.forEach(([v, n, size = 1, [from, to] = [0, 1]], j) => {
    for (let i = 0; i < n; i++) {
      const [w, x, y] = [3, 7, 5].map((k) => wave(i * k + j * 17 + k)),
        gap = (to - from) / n,
        u = from + (i + 0.5 + 0.3 * x) * gap,
        half = gap * (0.85 + 0.35 * w),
        [a, b] = [inside(u - half), inside(u + half)],
        root = at(v, u),
        [left, right, before] = [at(v, a), at(v, b), at(v - step, u)];
      const down = unit(add(root, before, -1)),
        across = unit(add(right, left, -1)),
        out = unit(cross(down, across)),
        length = long * size * (0.85 + 0.45 * y),
        way = unit(add(add(add(down, across, sway * w), out, rise), [0, -1, 0], hang(v))),
        // How much further down the paint a tip lies.
        run = (length * step) / hypot(...add(root, before, -1)),
        light = tone(v);
      const n0 = out,
        n1 = unit(add(out, way, 0.3));
      list.push({
        p: [left, add(root, way, length), right],
        t: [paint(v, a), paint(v + run, inside(u + 0.4 * sway * w * gap)), paint(v, b)],
        s: [light, light * 1.12, light],
        n: [n0, n1, n0],
      });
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

// ——— Shoulder guards ———
const half = (u) => 1 - abs(2 * u - 1);
// The curve of a guard over the shoulder. Looks past either end stay on the end.
function vault(rows, s, arch = 0.6) {
  const at = saddle(scaled(rows, s), { arch });
  return (v, u) => at(v, min(1, max(0, u)));
}
// The menu's mantle: pale fur that lies thick beside the jaw and falls over the arm.
const mound = [
  [-0.15, 0.075, -0.13, 0.02, 0.1],
  [-0.115, 0.135, -0.105, 0.012, 0.142],
  [-0.045, 0.176, -0.045, 0.006, 0.17],
  [0.045, 0.176, 0.03, 0.014, 0.184],
  [0.112, 0.138, 0.07, 0.022, 0.182],
  [0.156, 0.078, 0.092, 0.014, 0.17],
];
const pale = (v) => 0.98 + 0.08 * v;
function mantle(s, shape = mound, reach = 0.84, rows = [[0.36, 24, 0.8], [0.54, 26, 0.9], [0.74, 28]]) {
  const at = vault(shape, s, 0.62),
    paint = furred([0, reach]),
    // As seen from outside, the front of it lies to the left.
    flat = (v, u) => at(v, 1 - u);
  const hull = weave(6, 9, (v, u) => ({ p: flat(v, u), t: paint(v, u), s: pale(v) }));
  const long = 0.066 * s,
    sprung = { long, tone: pale };
  // Both ends hang down before and behind the arm.
  const ends = [0, 1].map((back) =>
    tips(
      (v, u) => flat(back ? 1 - u : u, back ? 0.8 + 0.2 * v : 0.2 - 0.2 * v),
      (v, u) => paint(back ? 1 - u : u, back ? 0.8 + 0.22 * v : 0.2 - 0.22 * v),
      [[0.5, 12, 0.9, [0.1, 1]], [0.94, 16, 1.1]],
      { ...sprung, hang: () => 0.25 },
    ),
  );
  return [
    hull,
    tips(flat, paint, rows, { ...sprung, rise: 0.28, hang: (v) => 0.6 * v }),
    tips(flat, paint, [[0.88, 26, 1.1], [0.97, 30, 1.25]], { ...sprung, hang: () => 0.35 }),
    ...ends,
  ];
}
// The same fur behind the neck, from one shoulder to the other, over the edge of the cloak.
function ruff(a) {
  const k = a.joints.arm[0] / 0.375,
    [, y0, z0] = a.joints.neck,
    rows = [[0.115, 0.09], [0.16, 0.165], [0.225, 0.17], [0.285, 0.1], [0.315, -0.01]];
  const at = (v, u) => {
    const turn = (u - 0.5) * 1.36 * PI,
      side = sin(turn) ** 2,
      [r, y] = look(rows.map((row, i) => [i / (rows.length - 1), ...row]), v);
    return [
      -k * r * (1 + 0.12 * side) * sin(turn),
      y0 + (0.4 + 0.6 * k) * (y + 0.03 * side),
      z0 - 0.02 - (0.3 + 0.7 * k) * r * cos(turn),
    ];
  };
  const paint = furred([0.3, 0.84]);
  return [
    weave(5, 12, (v, u) => ({ p: at(v, u), t: paint(v, u), s: 0.92 * pale(v) })),
    tips(at, paint, [[0.45, 26, 0.7], [0.7, 30, 0.9], [0.96, 34, 1.1]], {
      long: 0.09 * (0.4 + 0.6 * k), tone: pale, rise: 0.26, hang: (v) => 0.6 * v,
    }),
  ];
}
const plateOver = (rows, s, name, options) => {
  const at = vault(rows, s);
  return cast((v, u) => at(v, 1 - u), {
    rows: [0, 0.5, 1],
    // One column stands in the middle, where the paint folds.
    cols: [0, 0.12, 0.26, 0.39, 0.5, 0.61, 0.74, 0.88, 1],
    lip: 0.012 * s,
    thick: 0.03 * s,
    region: cell(name),
    fold: half,
    shut: ['top'],
    ...options,
  });
};
// The plate that looks out from under the fur.
const brim = [
  [0.11, 0.1, -0.02, 0.045, 0.155],
  [0.18, 0.045, -0.015, -0.01, 0.184],
  [0.225, -0.045, 0.005, -0.085, 0.188],
];
function mountain(kit, k, s) {
  const tier = plateOver(
    brim,
    s,
    'rune-pauldron',
    { band: [0, 0.045, 0.24, 0.045] },
  );
  const lame = plateOver(
    [
      [0.17, -0.02, 0.025, -0.06, 0.166],
      [0.21, -0.1, 0.05, -0.14, 0.172],
    ],
    s,
    'rune-lame',
    { rows: [0, 1], band: [0, 0.07, 0.36, 0.07] },
  );
  return [
    [tier, 'cast'],
    [lame, 'cast'],
    ...mantle(s).map((g) => [g, 'pelt']),
    ...regalia(kit, s, mound, brim, 0.62),
  ];
}

// Hunters wear the same fur over tooled leather.
const trapper = (kit, k, s) => [
  [
    plateOver(
      brim,
      s,
      'rune-flap',
      { band: [0, 0.065, 0.24, 0.065] },
    ),
    'cast',
  ],
  ...mantle(s).map((g) => [g, 'pelt']),
  ...regalia(kit, s, mound, brim, 0.62),
];
// Mages and clerics carry two broad guards, one above the other, over a collar of fur.
const canopy = (name, role) => (kit, k, s) => {
  const region = 'rune-guard-' + name;
  const upper = [
    [-0.05, 0.19, -0.06, 0.09, 0.13],
    [0.07, 0.2, 0.01, 0.06, 0.175],
    [0.2, 0.13, 0.05, 0, 0.18],
  ];
  const lower = [
    [0.05, 0.165, 0, 0.045, 0.168],
    [0.19, 0.04, 0.02, -0.03, 0.182],
    [0.24, -0.06, 0.045, -0.09, 0.17],
  ];
  const collar = [
    [-0.15, 0.075, -0.13, 0.05, 0.1],
    [-0.115, 0.165, -0.105, 0.06, 0.142],
    [-0.055, 0.2, -0.05, 0.065, 0.16],
    [0.01, 0.198, -0.01, 0.06, 0.168],
  ];
  return [
    [plateOver(lower, s, region, { band: [0, 0.08, 0.13, 0.08] }), role],
    [plateOver(upper, s, region, { band: [0, 0.08, 0.13, 0.08] }), role],
    ...mantle(s, collar, 0.6, [[0.3, 18, 0.8], [0.64, 24]]).map((g) => [g, 'pelt']),
    ...regalia(kit, s, upper, upper, 0.9),
  ];
};
const guards = { 0: mountain, 1: trapper, 2: canopy('star', 'silk'), 3: canopy('sun', 'cast') };
// Nobody is broader than a dwarf, so his guards stand wide of the neck and high.
const towering = (kit, k, s) =>
  guards[kit.job](kit, k, 1.22 * s).map(([g, role]) => [g.translate(0.045 * s, 0.006 * s, 0), role]);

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
// In the space of the head. Hair stays on beneath all of it, and so does the circlet. `gold` is the same on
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
  hood(rank) {
    const rows = [
      [0.222, 0.01, 0.2],
      [0.206, 0.1, 0.3],
      [0.142, 0.152, 0.6],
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
      tips(
        (v, u) => cowl(...brink(side)(v, u)),
        (v, u) => within(hide, ...brink(side)(v, u).reverse()),
        [[0.3, 14, 0.8], [0.95, 18]],
        { long: 0.05, rise: 0.4 },
      );
    return {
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
              [0.075, 0.16, -0.01],
              [0.1, 0.2, -0.02],
              [0.112, 0.255, -0.026],
            ],
            (t) => [0.034 * (1 - 0.95 * t), 0.016],
            { sides: 5, up: [0.3, 0, 1], region: hide },
          ),
        ),
      ],
      brow: [0.146, 0.128, rank > 1 ? 0.044 : 0.03],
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
function head(fit) {
  const { p, kit, a, job, grade, piece, rich } = fit;
  if (!kit.hero || !kit.hat) return outfit.head(fit);
  outfit.head({ ...fit, kit: { ...kit, hat: '' } });
  const rank = min(3, grade[3] ?? 0),
    { at, size } = seat(a);
  const name = ['rune-hat', kit.hat, rank, job].join();
  const { cast = [], gold = [], peaks = [], pelt = [], jewel } = piece(name, () => {
    const { brow, ...parts } = hats[kit.hat](rank, job),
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
// Later shoulder guards bear a gem before the arm and a row of golden horns above, taller with every grade.
function regalia(kit, s, ridge, plate, v) {
  const rank = kit.grade[5] ?? 0;
  if (!rank) return [];
  const [top, face] = [ridge, plate].map((rows) => vault(rows, s));
  const over = (v, u, lift) => {
    const step = 0.02,
      [down, along] = [
        add(face(v + step, 1 - u), face(v - step, 1 - u), -1),
        add(face(v, 0.52), face(v, 0.48), -1),
      ];
    return add(face(v, 1 - u), unit(cross(along, down)), lift);
  };
  const [setting, stone] = treasure((0.042 + 0.006 * rank) * s).map((g) => mount(g, over, v, 0.5, 0.004 * s));
  const horns = Array.from({ length: rank < 2 ? 0 : rank + 1 }, (_, i) => {
    const k = (i + 0.5) / (rank + 1) - 0.5,
      root = top(0.44, 0.5 - 0.66 * k),
      tall = (0.075 + 0.025 * rank) * s * (1 - 0.6 * abs(k)),
      up = unit([0.35, 1, -1.4 * k]);
    // Square peaks, cut like the mountains they come from.
    const size = (t) => look([[0, 0.046, 0.03], [0.6, 0.036, 0.023], [1, 0.002, 0.001]], t).map((r) => r * s);
    return cord(
      [-0.04 * s, tall * 0.55, tall].map((rise) => add(root, up, rise)),
      size,
      { sides: 4, region: cell('rune-ring') },
    );
  });
  return [[setting, 'cast'], [stone, 'amber'], ...horns.map((g) => [g, 'peak'])];
}
// Dwarven plate: square tiers with heavy borders, stub spikes at the corner and a mantle of fur over all.
function guard(kit, k, s) {
  const rank = kit.grade[5],
    light = kit.style === 'leather';
  const tier = slate(
    saddle(
      scaled(
        [
          [-0.02, 0.2, -0.06, -0.06, 0.19],
          [0.12, 0.19, 0.07, -0.09, 0.225],
          [0.255, 0.13, 0.15, -0.1, 0.215],
          [0.3, 0.035, 0.18, -0.15, 0.19],
        ],
        s,
      ),
      { arch: 0.55, outer: (u) => 0.86 + 0.14 * (abs(2 * u - 1) > 0.5 ? 1 : 0) },
    ),
    {
      rows: [0, 0.6, 1],
      cols: arched,
      wide: 0.055 * s,
      high: 0.026,
      region: cell(light ? 'hide' : 'slate'),
      tucked: true,
    },
  );
  const low = slate(
    saddle(
      scaled(
        [
          [0.17, 0.05, 0.08, -0.12, 0.17],
          [0.275, -0.04, 0.17, -0.17, 0.18],
          [0.285, -0.13, 0.18, -0.22, 0.16],
        ],
        s,
      ),
      { arch: 0.55 },
    ),
    {
      rows: [0, 1],
      cols: arched,
      wide: 0.044 * s,
      high: 0.022,
      region: cell(light ? 'hide' : 'slate'),
      tucked: true,
    },
  );
  // Squared spikes with four faces.
  const spikes = [
    [0.23, 0.115, 0.055, 0.17, 0.05],
    [0.27, 0.035, 0.0, 0.17, -0.012],
    [0.2, 0.04, 0.14, 0.09, 0.0],
  ].map(([x, y, z, out, up]) =>
    cord(
      scaled(
        [
          [x - out * 0.2, y - up * 0.2, z],
          [x + out * 0.15, y + up * 0.15, z],
          [x + out * 0.9, y + up * 1.1, z],
        ],
        s,
      ),
      (t) => [[0.058, 0.058], [0.058, 0.058], [0.001, 0.001]][Math.round(t * 2)].map((n) => n * s),
      { sides: 4, up: [0, 0.2, 1], caps: false },
    ),
  );
  const mantle = pelt(
    [
      [-0.15, 0.1, -0.15, -0.05, 0.16],
      [-0.12, 0.165, -0.115, -0.06, 0.205],
      [-0.02, 0.215, -0.04, -0.085, 0.24],
      [0.07, 0.205, 0.035, -0.1, 0.245],
    ],
    s,
    { locks: 9, tiers: [0.45, 1], long: 0.105, arch: 0.6 },
  );
  return [
    ...lames(low),
    ...lames(tier),
    ...spikes.slice(0, light ? 0 : 3).map((g) => [g, 'gild']),
    ...mantle.map((g) => [g, 'fur']),
    ...(rank > 1 ? stone([0.2 * s, 0.045 * s, 0.21 * s], 0.04 * s) : []),
  ];
}


// ——— Hair ———
// In the space of the head: eyes at height 0, the face toward +z. One link after another, each a pair of
// plaits folded over the last, down to a ring and a brush of loose ends.
const braid = (path, [w, d], links, [ringAt, ring], tail) => {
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
    }, cell('rune-link'), { sides: 7, tone: (t) => 1.08 - 0.3 * t }),
  );
  const [from, to] = [ringAt - ring / 2, ringAt + ring / 2],
    end = spot(to),
    drop = unit(add(end, spot(from), -1));
  const band = strand([from, from + ring * 0.12, to - ring * 0.12, to].map(spot), (t) => {
    const k = t === 0 || t === 1 ? 0.94 : 0.88;
    return [w * k, d * k * 1.06];
  }, cell('rune-ring'), { sides: 8 });
  const brush = strand(
    [0, 0.3, 0.7, 1].map((k) => add(end, drop, tail * k - 0.01)),
    (t) => [w, d].map((r) => r * look([[0, 0.72], [0.36, 1.02], [0.7, 0.62], [1, 0.04]], t)[0]),
    cell('rune-tassel'),
    { sides: 7 },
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
// The circlet of the menu: a broad band over the brow that rises to a lozenge with an amber in it.
const headband = ([rx, rz], rise) => {
  const at = (s, u, lift = 0) => {
    const turn = (0.5 - u) * 2 * PI,
      front = max(0, cos(turn)) ** 3;
    return [
      -(rx + lift) * sin(turn),
      rise + 0.03 * front - 0.05 * s * (1 + 0.12 * front),
      -0.014 + (rz + lift + 0.006 * s) * cos(turn),
    ];
  };
  return [
    cast(at, {
      rows: [0, 1], cols: around(18), thick: 0.016, region: cell('rune-circlet'), shut: ['left', 'right'],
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
const comb = 'rune-hair';
// Dwarf: a mane held by a circlet, a moustache like the horns of a bull, and a beard in plaits bound with
// gold.
const his = (a) => {
  const bulk = [
    ball('', 0, 0.056, -0.046, 0.108, 0.114, 0.122),
    ball('', 0.07, -0.05, -0.036, 0.046, 0.1, 0.08, { k: 0.05 }),
  ];
  const plaits = braid(
    [[0.1, -0.06, 0.066], [0.122, -0.13, 0.112], [0.136, -0.21, 0.138], [0.134, -0.31, 0.152]],
    [0.037, 0.034], 3, [0.86, 0.15], 0.115,
  );
  const curl = [
    [0.004, -0.056, 0.128],
    [0.036, -0.062, 0.134],
    [0.07, -0.086, 0.128],
    [0.104, -0.112, 0.118],
    [0.138, -0.108, 0.112],
  ];
  const tache = strand(curve(curl, 3), (t) => {
    const [w, d] = look([[0, 0.016, 0.014], [0.3, 0.027, 0.019], [0.65, 0.022, 0.016], [1, 0.002, 0.002]], t);
    return [w, d];
  }, cell('rune-tache'), { sides: 7, up: [0, 0.25, 1] });
  const brow = strand(
    curve([[0.012, 0.016, 0.118], [0.038, 0.026, 0.122], [0.068, 0.024, 0.106], [0.092, 0.004, 0.074]], 2),
    (t) => look([[0, 0.009, 0.007], [0.3, 0.014, 0.01], [0.7, 0.012, 0.009], [1, 0.002, 0.002]], t),
    cell('rune-tache'),
    { sides: 5, up: [0, 0.2, 1] },
  );
  // Out from the parting and down the neck.
  const fall = [[0.06, 0.14], [0.126, 0.08], [0.138, -0.02], [0.146, -0.13], [0.17, -0.25]];
  const strands = { strands: comb, sides: 5, steps: 2 };
  return {
    hair: [
      ...headband([0.12, 0.122], 0.1),
      cap(a, bulk, { strands: comb }),
      ...both(
        lock(
          [[0.088, 0.09, 0.056], [0.104, 0.04, 0.06], [0.11, -0.02, 0.06], [0.1, -0.078, 0.068]],
          0.022,
          0.014,
          strands,
        ),
      ),
      ...both(
        lock(
          [[0.112, 0.06, -0.02], [0.132, -0.02, -0.02], [0.142, -0.12, 0], [0.15, -0.21, 0.03]],
          0.046,
          0.026,
          { ...strands, span: [0.3, 0.7] },
        ),
      ),
      ...fan(7, 1.9, 2 * PI - 1.9, fall, 0.05, 0.026, { strands: comb, sway: 0.16 }),
    ],
    beard: [...chin(), ...plaits.flatMap(both), ...both(tache), ...both(brow)],
    gold: [],
    rich: stuff.rust,
  };
};
// Her hair is parted under the circlet and falls before the shoulders in two great plaits.
const hers = (a) => {
  const fall = [[0.06, 0.14], [0.122, 0.08], [0.132, -0.02], [0.138, -0.13], [0.15, -0.23]];
  const strands = { strands: comb, sides: 5, steps: 2 };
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
  return {
    hair: [
      ...headband([0.114, 0.118], 0.098),
      cap(
        a,
        [
          ball('', 0, 0.052, -0.027, 0.106, 0.114, 0.121),
          ball('', 0.05, 0.096, 0.022, 0.05, 0.042, 0.062, { k: 0.03 }),
          ball('', 0.076, -0.04, -0.024, 0.04, 0.07, 0.06, { k: 0.05 }),
        ],
        { strands: comb },
      ),
      ...both(
        lock(
          [[0.03, 0.118, 0.082], [0.066, 0.092, 0.084], [0.096, 0.03, 0.062], [0.108, -0.03, 0.04]],
          0.03, 0.017, strands,
        ),
      ),
      ...fan(5, 2.1, 2 * PI - 2.1, fall, 0.056, 0.026, { strands: comb, sway: 0.16 }),
      ...plaits.flatMap(both),
    ],
    gold: [],
    rich: stuff.rust,
  };
};

// ——— The warrior ———
const px = 0.003; // One pixel of the painted skirt on ours.
// Hunters go in darker fur than the others.
const pelts = (job) => (job === 1 ? 0xb08d68 : hoar);
// How far skirts follow the thighs.
const follow = (share) => [0, 1].map((k) => [bones.hips, 1 - share, bones.leg[k], share]);
// The belt sits high, over the belly, as in the menu.
const girdle = 0.575;
// The bell of a skirt from the belt down. `share` runs to the knee.
function bell({ j, g, trunkAt }) {
  const [, high] = trunkAt(girdle + 0.055, 0.5, 0),
    deep = high - j.shin[1] - 0.07,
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
// A boot from heel to toe: a plate over the instep, a golden band and a great round cap. Every row is
// [share of the foot from the ankle, half width, height, place in the paint].
const last = [
  [-0.315, 0, 0.4, 0],
  [-0.31, 0.64, 0.6, 0.02],
  [-0.27, 0.88, 1.3, 0.1],
  [-0.12, 0.92, 1.8, 0.22],
  [-0.02, 0.9, 2, 0.3],
  [-0.05, 1.04, 2.35, boot.shoe[0]],
  [0.1, 1.12, 2.16, boot.shoe[1]],
  [0.07, 1.26, 2, boot.band[0]],
  [0.33, 1.42, 1.66, boot.band[1]],
  [0.3, 1.24, 1.22, boot.cap[0]],
  [0.42, 1.32, 1.16, 0.74],
  [0.53, 1.3, 0.96, 0.83],
  [0.64, 1.14, 0.7, 0.92],
  [0.73, 0.86, 0.42, 1],
];
function plated(a) {
  const [ax, ay, az] = a.joints.foot,
    [half, long] = a.girth.foot,
    toe = 0.2,
    region = cell('rune-boot');
  const ring = Array.from({ length: 11 }, (_, i) => {
    const turn = PI * (1 - i / 10);
    return [cos(turn) * (1 + 0.04 * sin(2 * abs(turn - PI / 2))), sin(turn) ** 0.8];
  });
  const place = ([s, w, h], [x, y]) => {
    const [out, ahead] = [x * w * half * 1.12, s * long];
    return [
      ax + ahead * sin(toe) + out * cos(toe),
      lerp(0.045, h * 0.9 * ay, y),
      az + ahead * cos(toe) - out * sin(toe),
    ];
  };
  const steps = last.map(([s], i) => s <= last[i - 1]?.[0] || s >= last[i + 1]?.[0]);
  return loft(last.map((row) => ring.map((spot) => place(row, spot))), {
    closed: false,
    sharp: (r) => steps[r],
    t: (r, c) => within(region, last[r][3], c / 10),
    // The rim of each band is lit, and what it stands over lies in its shade.
    s: (r) => (last[r][0] >= last[r + 1]?.[0] ? 1.16 : last[r][0] <= last[r - 1]?.[0] ? 0.42 : 1),
  });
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
      [-0.12, 0.04, 0.24, 0.5, 0.78, 1, 1.2].map((v) => ({ v, lift: 0.012 })),
      12,
      cell('rune-hose'),
    ),
  );
  p.accent(stuff.hide);
  pair(legs, dye, dress(7), 'leg');
}
function undersleeves({ p, a, piece, pair, dress }, dye) {
  const arm = piece('rune-sleeves', () =>
    sleeve(
      a,
      [-0.7, -0.2, 0.1, 0.4, 0.7, 0.94, 1.15, 1.4].map(
        (v) => ({ v, lift: v < -0.5 ? -0.03 : v < -0.1 ? 0 : 0.014 }),
      ),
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
    // Hair stands out from the hem and from both sides, in the paint of the cloak itself.
    const rims = [
      [(v, u) => [2 * u - 1, lerp(0.92, 1, v)], [[0.2, 34, 0.9], [0.95, 44, 1.1]]],
      ...[-1, 1].map((s) => [
        (v, u) => [s * lerp(0.9, 1, v), s < 0 ? lerp(0.1, 0.98, u) : lerp(0.98, 0.1, u)],
        [[0.2, 26, 0.7], [0.95, 40, 0.8]],
      ]),
    ];
    return [
      panel(cut.length - 1, 14, region, (u, _, r) => [
        ...place(u, cut[r]),
        0.86 + 0.16 * cos(u * PI * 2.6 + 0.4) * ease(0, 0.4, cut[r]),
      ]),
      ...rims.map(([spot, rows]) =>
        tips(
          (v, u) => add(place(...spot(v, u)), [0, 0, -0.004]),
          (v, u) => [spot(v, u)].map(([x, y]) => within(region, 0.5 + 0.5 * x, y))[0],
          rows,
          { long: 0.075, sway: 0.8, hang: () => 0.5 },
        ),
      ),
    ];
  });
  p.pin(weights.cape);
  p.accent(inlaid(rich(9)));
  for (const part of cape) put(part, dye, gilt);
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
    const { gorget, fur } = piece('rune-ruff', () => ({
      gorget: cast((s, u) => trunkAt(lerp(-0.03, 0.07, s), 0.5 + 0.42 * (2 * u - 1), 0.034 + 0.012 * s), {
        rows: [0, 1],
        cols: around(12),
        thick: 0.016,
        region: cell('rune-circlet'),
      }),
      fur: ruff(fit.a),
    }));
    p.pin(weights.trunk);
    put(gorget, stuff.gold, gilt);
    for (const part of fur) put(part, pelts(fit.job), gilt);
  },
  trousers: (fit) => hose(fit, stuff.hide),
  boots(fit) {
    const { p, kit, a, job, piece, pair, rich, legAt } = fit;
    const parts = piece('rune-boots', () => {
      const shaft = weave(2, 9, (v, k) => ({
        p: legAt(lerp(1, 1.98, v), lerp(0.42, 1.08, k), 0.034),
        t: within(cell('rune-shaft'), abs(2 * k - 1), v),
      }));
      const shin = cast(
        (s, u) =>
          legAt(lerp(0.9, 1.54, s), lerp(0.02, 0.48, u), 0.046 + 0.022 * half(u) + 0.014 * ease(0.7, 1, s)),
        { rows: [0, 0.5, 1], cols: [0, 0.18, 0.34, 0.5, 0.66, 0.82, 1], lip: 0.007, band: [0, 0.14, 0, 0.14],
          region: cell('rune-greave') },
      );
      // An upright kite in the middle of the knot.
      const kite = [crest(0.05, 0.078, small), amber(0.024, 0.042, 0.02).translate(0, 0, 0.012)].map((g) =>
        mount(g, legAt, 1.21, 0.25, 0.07),
      );
      const ankle = cast(
        (s, u) => {
          const k = (2 * u - 1) ** 2;
          return add(
            legAt(lerp(1.44, 1.64, s) + 0.14 * k, lerp(-0.12, 0.62, u), 0.084 + 0.016 * s),
            [0, -0.055 * k, 0],
          );
        },
        { rows: [0, 1], cols: around(8), thick: 0.03, region: cell('rune-ankle'), turned: true },
      );
      const upper = plated(a),
        { sole } = footwear(a, 'plate', { bulk: 1.12, tread: 'rune-sole', sole: 0.05 });
      // A thick cuff of fur below the knee.
      const roll = (v, u) => {
        const [lift] = look([[0, 0.01], [0.25, 0.056], [0.65, 0.076], [1, 0.062]], v),
          [x, y, z] = legAt(lerp(0.62, 0.97, v), u - 0.25, lift);
        // Where the thighs touch, a point may land on the other leg.
        return [max(0.03, x), y, z];
      };
      const fur = furred([0.4, 0.84]);
      const cuff = [
        weave(4, 12, (v, u) => ({ p: roll(v, u), t: fur(v, u), s: pale(v) })),
        tips(roll, fur, [[0.3, 16, 0.8], [0.62, 20], [0.95, 26, 1.1]], {
          long: 0.06, tone: pale, rise: 0.4, hang: () => 0.4,
        }),
      ];
      return { shaft, shin, kite, ankle, upper, sole, cuff };
    });
    const knees = bones.shin.map((b) => [b, 1]);
    p.accent(inlaid(rich(1)));
    pair(parts.shaft, stuff.gold, gilt, 'leg');
    pair([parts.shin, parts.kite[0]], stuff.gold, gilt, knees);
    pair(parts.kite[1], kit.stone, paint('gem'), knees);
    pair([parts.ankle, parts.upper, parts.sole], stuff.gold, gilt, 'leg');
    pair(parts.cuff, pelts(job), gilt, 'leg');
  },
  sleeves: (fit) => undersleeves(fit, stuff.hide),
  bracers(fit) {
    const { p, kit, weights, piece, pair, rich, armAt } = fit;
    const outer = (u) => max(0, -cos(u * 2 * PI));
    const { shell, cuff } = piece('rune-bracers', () => ({
      shell: cast(
        (s, u) =>
          armAt(
            lerp(1.06 - 0.2 * outer(u) ** 1.4, 1.7 + 0.03 * outer(u), s),
            u,
            look([[0, 0.088], [0.18, 0.07], [0.5, 0.05], [0.8, 0.046], [1, 0.06]], s)[0] +
              0.035 * outer(u) ** 4 * ease(1, 0, s),
          ),
        {
          rows: [0, 0.3, 0.55, 0.8, 1],
          cols: around(12),
          lip: 0.009,
          band: [0.14, 0, 0.18, 0],
          thick: 0.034,
          region: cell('rune-bracer'),
          shut: ['left', 'right'],
        },
      ),
      cuff: cast(
        (s, u) => add(
          armAt(lerp(1.68, 1.98, s), lerp(0.2, 0.8, u), 0.034 + 0.02 * s),
          [0, -0.03 * s * half(u), 0],
        ),
        {
          rows: [0, 0.6, 1],
          cols: around(6),
          lip: 0.007,
          band: [0, 0.11, 0.28, 0.11],
          region: cell('rune-cuff'),
          fold: half,
          shut: ['top'],
        },
      ),
    }));
    p.accent(inlaid(rich(6)));
    pair([shell, cuff], stuff.gold, gilt, 'arm');
    studs(fit, 'arm', 6, weights.arm, () => [[armAt, 1.28, 0.5, 0.074, 0.05]]);
  },
  hands({ p, kit, a, piece, put, dress }) {
    // The same as on the face, where the painting is less red than its dye.
    const skin = new T.Color(kit.skin).multiply(new T.Color(0.98, 1.34, 1.55));
    const fists = piece('rune-fists', () =>
      [1, 0.34].map((curl) => hand(a, curl, cell('rune-hand'), { bulk: 1.1 })),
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
    const { tiers, laps } = piece('rune-hips', () => {
      const { at, turn } = bell(fit);
      // Front edges, in pixels from the middle of the painted hero, above and below.
      const tier = ([from, to], [a, b], lift, name) =>
        cast(
          (s, u) => {
            const share = lerp(from, to, s) - 0.035 * s * (1 - half(u)) ** 3;
            return at(share, lerp(turn(share, lerp(a, b, s)), 2.72, u), lift + 0.014 * s);
          },
          {
            rows: [0, 0.4, 0.75, 1],
            cols: [0, 0.1, 0.24, 0.38, 0.52, 0.66, 0.8, 1],
            lip: 0.009,
            band: [0, 0.08, 0.24, 0.08],
            thick: 0.026,
            region: cell(name),
            fold: half,
            shut: ['top'],
          },
        );
      // Straps hang between them and the middle, cut at a slant.
      const lap = (from, [near, far], [nearer, farther], [a, b], lift, name) =>
        cast(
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
            thick: 0.02,
            region: cell(name),
            turned: true,
            shut: ['top'],
          },
        );
      return {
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
    for (const list of [tiers, laps])
      list.forEach((part, i) => pair(part, stuff.gold, gilt, follow(i ? 0.7 : 0.4)));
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
const moss = 0x737c48;
// The parts of a champion again, in other materials.
const hunter = {
  ...champion,
  trunk({ p, a, weights, piece, put, rich }) {
    p.pin(weights.trunk);
    p.accent(inlaid(rich(0)));
    put(piece('rune-coat', () => shell(a, 'rune-coat')), stuff.gold, gilt);
  },
  trousers: (fit) => hose(fit, moss),
  sleeves: (fit) => undersleeves(fit, moss),
  bracers(fit) {
    const { p, weights, piece, pair, rich, armAt } = fit;
    const outer = (u) => max(0, -cos(u * 2 * PI));
    const wrap = piece('rune-wrap', () =>
      cast(
        (s, u) =>
          armAt(
            lerp(1.1 - 0.1 * outer(u) ** 2, 1.78, s),
            u,
            look([[0, 0.06], [0.2, 0.048], [0.8, 0.038], [1, 0.046]], s)[0],
          ),
        {
          rows: [0, 0.3, 0.6, 1],
          cols: around(12),
          lip: 0.008,
          band: [0.1, 0, 0.1, 0],
          thick: 0.026,
          region: cell('rune-wrap'),
          shut: ['left', 'right'],
        },
      ),
    );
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
      const options = {
        cols: [0, 0.1, 0.24, 0.38, 0.52, 0.66, 0.8, 1],
        lip: 0.008,
        thick: 0.022,
        region: cell('rune-flap'),
        fold: half,
        shut: ['top'],
      };
      return {
        tiers: [over, under].map(
          (shape) => cast(shape, { rows: [0, 0.4, 0.75, 1], band: [0, 0.08, 0.24, 0.08], ...options }),
        ),
        // The lower tier ends in fur.
        hem: tips((v, u) => under(0.84 + 0.16 * v, u), furred([0.5, 0.84]), [
          [0.3, 24, 0.9], [0.95, 28, 1.2],
        ], {
          long: 0.075, rise: 0.3, tone: pale,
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
    const wide = piece('rune-bells', () =>
      cast(
        (s, u) => armAt(lerp(0.86, 1.76, s), u, look([[0, 0.034], [0.4, 0.06], [1, 0.115]], s)[0] * drop(u)),
        {
          rows: [0, 0.35, 0.65, 1],
          cols: around(14),
          lip: 0.008,
          band: [0, 0, 0.09, 0],
          thick: 0.02,
          region: cell('rune-bell'),
          shut: ['left', 'right', 'top'],
        },
      ),
    );
    p.accent(inlaid(rich(6)));
    pair(wide, kit.cloth, gilt, 'arm');
  },
  robe(fit) {
    const { p, kit, a, j, g, job, woman, piece, put, rich, hw, hd, hz } = fit;
    const { high } = bell(fit),
      low = 0.09;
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
      across = (t) => hw * lerp(0.5, 0.64, t);
    const falls = [1, -1].map((s) => (t) => {
      const [y, , d, z] = cut(t * share);
      return [y, z + s * (d * (s < 0 ? 1 + 0.08 * t : 1) + 0.022)];
    });
    const stoles = piece('rune-stole' + job, () =>
      falls.map((fall, back) =>
        panel(12, 6, cell('rune-stole-' + emblem(job)), (u, v) => {
          const [y, z] = fall(v),
            s = back ? -1 : 1;
          return [
            s * u * across(v),
            y - 0.06 * (1 - abs(u)) * ease(0.7, 1, v),
            z - s * 0.03 * u * u,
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
    const { upper, sole, shaft } = piece('rune-shoes', () => ({
      upper: plated(a),
      sole: footwear(a, 'plate', { bulk: 1.12, tread: 'rune-sole', sole: 0.05 }).sole,
      shaft: legging(a, [1.4, 1.7, 2].map((v) => ({ v, lift: 0.03 })), 9, cell('rune-hose')),
    }));
    p.accent(stuff.hide);
    pair(shaft, stuff.hide, dress(1), 'leg');
    p.accent(inlaid(rich(1)));
    pair([upper, sole], stuff.gold, gilt, 'leg');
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

// Their guards are dyed as well as forged.
const shoulderguards = (fit) => {
  const { p, kit, rich } = fit;
  if (!kit.hero) return outfit.shoulderguards(fit);
  // Robes would bring guards of their own.
  outfit.shoulderguards({ ...fit, kit: { ...kit, style: 'plate', lining: inlaid(rich(5)) } });
  // The arms come next.
  p.accent(inlaid(rich(4)));
};

export const dwarf = {
  name: 'dwarf',
  // Their bronze is dark with smoke.
  metal: 'leather',
  arms,
  ...wear,
  head,
  shoulderguards,
  roles,
  guard: (kit, k, s) => (kit.hero ? towering(kit, k, s) : guard(kit, k, s)),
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
