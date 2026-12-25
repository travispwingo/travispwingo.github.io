// The mail of the dwarf on the menu, piece by piece as it lies on the sheet. runeplate.js cuts it to the
// body.
import { sym } from './brushwork.js';
import { Anvil, even, folio, pigment, strength, stuff } from './forge.js';
import { lit } from './garments.js';
import { ease } from './rulers.js';
import { armour } from './tables/armour.js';

const { sin, cos, asin, PI, abs, hypot, max, min, floor, round, sign, sqrt } = Math;
const { rich } = folio('dwarf');

// ——— Paint ———
const lerp = (a, b, t) => a + (b - a) * t;
const around = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);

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
const scatter = (seed) => (i) => {
  const n = sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return n - floor(n);
};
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
// Cloth that falls in pleats: `n` of them side by side, each a deep furrow beside a lit ridge, wider toward
// the hem.
const pleats = (e, w, n, [y0, y1], seed, depth = 1) => {
  const at = scatter(seed);
  for (let i = 0; i < n; i++) {
    const wide = (w / n) * (0.3 + 0.22 * at(i + 40)),
      x = (w * (i + 0.25 + 0.5 * at(i))) / n,
      lean = 0.5 * (w / n) * (at(i + 20) - 0.5),
      top = lerp(y0, y1, 0.22 * at(i + 60)),
      way = (o) =>
        `M${x + o * 0.35} ${top}Q${x + o * 0.6 + lean * 0.2} ${lerp(top, y1, 0.5)} ${x + o + lean} ${y1}`;
    e.soft(way(0), 0, { width: wide * 0.5, blur: wide * 0.55, alpha: 0.62 * depth });
    e.line(way(-wide * 0.12), 0, 2, 0.4 * depth);
    e.soft(way(wide * 0.75), 1, { width: wide * 0.34, blur: wide * 0.45, alpha: 0.5 * depth });
    e.line(way(wide * 0.3), 1, 1.5, 0.28 * depth);
  }
};
// Sleeves and trousers wrinkle where they bend.
const wrinkles = (e, w, h, n, seed, depth = 1) => {
  const at = scatter(seed);
  for (let i = 0; i < n; i++) {
    const x = w * (at(i) - 0.15),
      y = (h * (i + 0.2 + 0.6 * at(i + 20))) / n,
      l = w * (0.4 + 0.5 * at(i + 40)),
      sag = (h / n) * (at(i + 60) - 0.35),
      way = (o) => `M${x} ${y + o * 0.4}Q${x + l * 0.5} ${y + o + sag} ${x + l} ${y + o * 0.4 - sag * 0.3}`;
    e.soft(way(0), 0, { width: 5, blur: 9, alpha: 0.6 * depth });
    e.line(way(1), 0, 1.8, 0.45 * depth);
    e.soft(way(-7), 1, { width: 4, blur: 6, alpha: 0.42 * depth });
  }
};
// Paint in the measures of a larger sheet.
const drawnAt = (e, w, h, draw) => e.within([0, 0, e.w / w, e.h / h], draw);
// A flat strap of gold with bevelled edges, the way the painter drew every border.
const gilded = (e, path, wide, { body = 0.56, drop = 0.7 } = {}) => {
  if (drop) e.soft(path, 0, { width: wide + 2, blur: 8, alpha: drop, dy: 3 });
  e.line(path, 0.05, wide + 3, 0.95);
  e.line(path, body * 0.6, wide, 1, 'trim');
  e.within([-0.1 * wide, -0.13 * wide], () => e.line(path, 0.92, wide * 0.72, 1, 'trim'));
  e.line(path, body, wide * 0.62, 1, 'trim');
};
// A lozenge of gold with a dark heart, as on the belt.
const lozenge = (e, x, y, w, h = w * 1.2) =>
  gilded(e, `M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`, w * 0.42);

// The fur of the menu.
const hoar = stuff.fur;
// Bronze is dark and warm with smoke, so that the gold on it shines.
const { smoked } = armour;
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
const inlaid = (tile) => armour.inlaid[(tile - 32) >> 4];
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
    forged(e, lengths[name], { even: 0.3, gain: name === 'gold' ? 1.42 : 1.15 });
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
// The same borders to the right and to the left of each of these places, all in one go, because every pass
// over a large cell takes its time.
const abreast = (spots, list) =>
  spots.flatMap((x) => [
    ...list.map(([points, ...rest]) => [points.map(([px, y]) => [x + px, y]), ...rest]),
    ...list.map(([points, ...rest]) => [points.map(([px, y]) => [x - px, y]).reverse(), ...rest]),
  ]);

// The knot of the painted panel, laid `count` times end to end along a strip.
const knot = [0, 0.5, 1].map((t) =>
  [[562, 1569.5, 1616], [590, 1568, 1619.5], [618, 1566.5, 1623]].map(([y, l, r]) => [lerp(l, r, t), y]),
);
const knots = {};
const knotted = (w, h) =>
  (knots[w + ',' + h] ??= (() => {
    const piece = new Anvil(w, h);
    forged(piece, knot, { even: 0.1, gain: 1.16 });
    // The ground between the straps lies in shade.
    deepen(piece, 0.8, 1.15);
    return piece;
  })());
const plait = (e, [x, y, w, h], count = max(1, round((0.85 * w) / h))) => {
  e.soft(`M${x} ${y}h${w}v${h}h${-w}Z`, 0, { blur: 12, alpha: 0.3 });
  const art = e.flush(),
    { width: W, height: H } = e.light.canvas,
    { a, b, c, d, e: ox, f: oy } = e.light.getTransform(),
    area = a * d - b * c,
    size = sqrt(abs(area)),
    fine = size * 2,
    piece = knotted(round((w * fine) / count), round(h * fine));
  const from = piece.flush(),
    row = piece.light.canvas.width,
    mean = [0, 0, 0, 0],
    corners = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(
      ([X, Y]) => [a * X + c * Y + ox, b * X + d * Y + oy],
    ),
    [[left, right], [top, low]] = [W, H].map((end, k) => {
      const all = corners.map((spot) => spot[k]);
      return [max(0, floor(min(...all))), min(end, max(...all))];
    });
  for (let Y = top; Y < low; Y++)
    for (let X = left; X < right; X++) {
      const [px, py] = [X + 0.5 - ox, Y + 0.5 - oy],
        u = (d * px - c * py) / area - x,
        v = (a * py - b * px) / area - y;
      if (u < 0 || v < 0 || u >= w || v >= h) continue;
      const i = (Y * W + X) * 4,
        cover = min(1, (min(v, h - v) * size) / 4 + 0.2);
      // Twice as fine as the cell, so four of its points make one.
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const across = ((floor(u * fine) + dx) % piece.w) + 3,
          k = ((min(piece.h - 1, floor(v * fine) + dy) + 3) * row + across) * 4;
        for (let n = 0; n < 4; n++) mean[n] = (dx || dy ? mean[n] : 0) + from[k + n] / 4;
      }
      for (let n = 0; n < 4; n++) art[i + n] += (mean[n] - art[i + n]) * cover;
    }
};
// The trunk, from the collar to the belt. Beard and fur hide the middle and the corners of the painted one.
const chestDeep = 0.56;
rich('rune-cuirass', 640, 256, (e) => {
  grained(e, 'bronze', 'gold', 'leather');
  e.wash('base', 0.4, 0.44, 0.42, 0.36);
  worn(e, 3);
  // Under either arm and over the belly the plates lie like tiles, one above the next.
  const tile = (d, y0, y1) => e.slab(d, lit(0.62, 0.48, 0.34, y0, y1), { drop: 0.9 });
  for (const y of [206, 150, 94, 38]) {
    for (const x of [160, 480]) tile(`M${x - 84} ${y - 9}H${x + 84}V${y + 62}H${x - 84}Z`, y, y + 62);
    borders(e, [160, 480].map((x) => [[[x - 90, y + 54], [x + 90, y + 54]], 11, 'bronze']));
    for (const x of [160, 480]) for (const dx of [-54, -18, 18, 54]) e.rivet(x + dx, y + 53, 3.2);
  }
  for (const x of [0, 320, 640]) {
    tile(sym([[0, 150], [96, 150], [88, 266], [0, 266]]), 150, 262);
    e.within([x, 0], () => {
      tile(sym([[0, 196], [94, 176], [86, 266], [0, 266]]), 180, 262);
      tile(sym([[0, -9], [104, -9], [116, 50, 20], [110, 120, 30], [90, 186], [0, 150]]), 0, 180);
    });
  }
  worn(e, 4);
  // Two straps of steel cross over the belly and run down under the belt.
  borders(e, [
    [[[232, 178], [344, 262]], 17, 'bronze'],
    [[[408, 178], [296, 262]], 17, 'bronze'],
  ]);
  const middles = [0, 320, 640];
  borders(e, abreast(middles, [
    [[[-8, 58], [92, 136]], 13],
    [[[100, 40], [-8, 128]], 13],
    [[[70, -14], [-8, 66]], 15, 'bronze'],
  ]));
  // The rim, and below it a peak of gold over either side of the belly.
  borders(e, [
    ...abreast(middles, [
      [[[100, -14], [111, 26], [113, 66], [106, 118], [88, 178]], 17],
      [[[92, 186], [46, 158], [-6, 146]], 15],
    ]),
    ...abreast([320], [[[[118, 226], [58, 188], [30, 226]], 15]]),
    ...abreast([0, 640], [[[[104, 222], [-6, 206]], 13]]),
  ]);
  for (const x of middles)
    e.halves(x, () => {
      for (const [rx, ry] of [[108, 40], [111, 84], [100, 140], [60, 164]]) e.rivet(rx, ry, 3.4);
    });
  settle(e);
  for (const x of middles)
    e.halves(x, () => inlay(e, 'M90 -6Q104 40 101 70Q100 110 84 168L44 146L0 135', 2));
});
// Fur is brushed in full colour, with short strokes that end in a point and paints mixed from the picture.
const furs = {
  deep: [76, 52, 38],
  shade: [136, 104, 82],
  grey: [172, 140, 116],
  cream: [218, 187, 156],
  pale: [242, 218, 188],
  warm: [232, 178, 124],
  gold: [226, 148, 82],
  // What the evening sun makes of the palest tips.
  flame: [255, 212, 146],
};
const tint = (name, alpha) => `rgba(${furs[name].join()},${alpha})`;
// Whatever `draw` leaves on a plain canvas covers the cell, dyed so that `dye` gives it back as it was.
const brushed = (e, dye, draw) => {
  const c = new Anvil(e.w, e.h).light;
  draw(c);
  const { width, height } = c.canvas,
    from = c.getImageData(0, 0, width, height).data,
    art = e.flush(),
    own = pigment(dye),
    share = strength(...own);
  for (let i = 0; i < art.length; i += 4) {
    const cover = from[i + 3] / 255;
    if (!cover) continue;
    const rgb = [0, 1, 2].map((k) => from[i + k] / 255),
      light = strength(...rgb);
    for (let k = 0; k < 3; k++)
      art[i + k] = lerp(art[i + k], (even * light) / share + rgb[k] - (own[k] * light) / share, cover);
    art[i + 3] = lerp(art[i + 3], 0.5, cover);
  }
};
// One tuft, from its root down to its point: `wide` across, bent to the side by `bow`, in one coat of paint
// or with a second along its middle.
const tuft = (c, [x, y], [tx, ty], wide, bow, name, force, coats = [1]) => {
  const g = c.createLinearGradient(x, y, tx, ty);
  for (const [t, k] of [[0, 0], [0.3, 0.45], [0.7, 1], [1, 0.85]]) g.addColorStop(t, tint(name, force * k));
  c.fillStyle = g;
  const [mx, my] = [lerp(x, tx, 0.5) + bow, lerp(y, ty, 0.5)];
  for (const k of coats) {
    const w = wide * k;
    c.beginPath();
    c.moveTo(x - w * 0.6, y);
    c.quadraticCurveTo(mx - w, my, tx, ty);
    c.quadraticCurveTo(mx + w, my, x + w * 0.6, y);
    c.fill();
  }
};
// A coat of tufts, `long` and `wide` on average. `flow(x, y)` says how far aside each of them runs, and
// `hues(y, dice)` picks its paint. The upper ones lie over the roots of the lower.
const coat = (c, w, h, count, long, wide, flow, hues, seed = 1) => {
  const at = scatter(seed);
  Array.from({ length: count }, (_, i) => [w * (1.1 * at(i) - 0.05), (h + long) * at(i + 500) - long, i])
    .sort((p, q) => q[1] - p[1])
    .forEach(([x, y, i]) => {
      const l = long * (0.6 + 0.8 * at(i + 90)),
        r = wide * (0.5 + 0.9 * at(i + 170)),
        end = [x + flow(x, y) + l * 0.3 * (at(i + 40) - 0.5), y + l],
        bow = wide * 1.4 * (at(i + 230) - 0.5);
      tuft(c, [x + 1.5, y + 4], [end[0] + 1.5, end[1] + 5], r * 1.25, bow, 'deep', 0.36);
      tuft(c, [x, y], end, r, bow, hues((y + l) / h, at(i + 310)), 0.62, [1, 0.55]);
      tuft(c, [x - r * 0.2, y + l * 0.3], [end[0], end[1] - 1], r * 0.3, bow, 'pale', 0.4);
    });
};
const among = (list) => (_, dice) => list[floor(dice * list.length * 0.999)];
// Both painted shoulders of fur, from the root of the hair to its sunlit ends.
const mantles = [
  [
    [[1501, 246], [1505, 260], [1503, 274], [1494, 285], [1472, 297], [1444, 306]],
    [[1479, 239], [1467, 253], [1450, 270], [1436, 285], [1417, 303], [1400, 320]],
    [[1461, 236], [1436, 249], [1405, 269], [1383, 292], [1367, 319], [1362, 350]],
  ],
  [
    [[1645, 250], [1652, 265], [1660, 283], [1670, 300], [1692, 316]],
    [[1664, 248], [1682, 263], [1700, 281], [1712, 302], [1724, 326]],
    [[1680, 247], [1709, 264], [1735, 291], [1749, 317], [1751, 347]],
  ],
];
// Paint is broad where the picture was enlarged. Single wisps, dark ones between and bright ones upon them,
// make it hair again. `sunny(t)` is how golden they are at the share t of the height.
const wisps = (c, w, h, count, long, sunny, seed) => {
  const at = scatter(seed);
  for (let i = 0; i < count; i++) {
    const [x, y] = [w * at(i), (h + long) * at(i + 700) - long],
      l = long * (0.5 + 0.9 * at(i + 90)),
      end = [x + l * 0.55 * (at(i + 40) - 0.5), y + l],
      bow = 5 * (at(i + 230) - 0.5),
      gold = at(i + 310) < sunny((y + l) / h);
    tuft(c, [x + 2, y + 5], [end[0] + 2, end[1] + 4], 3.2 + 2 * at(i + 170), bow, 'deep', 0.2);
    const color = gold ? 'flame' : i % 3 ? 'cream' : 'pale';
    tuft(c, [x, y], end, 2 + 2.4 * at(i + 170), bow, color, 0.34, [1, 0.5]);
  }
};
// The hide itself, from the neck down to its sunlit edge. It repeats to either side as its own reflection.
rich('rune-fur', 512, 264, (e) => {
  const soft = { dye: 'fur', trim: 0, even: 0.3, gain: 0.94 };
  e.lay(mantles[0], { ...soft, to: [0, 0, 220, 264] });
  e.lay(mantles[1], { ...soft, to: [170, 0, 200, 264], feather: [50, 0, 0, 0] });
  e.lay(mantles[0], { ...soft, to: [320, 0, 192, 264], feather: [0, 0, 50, 0], turned: true });
  // Dark by the neck, and the ends a warmer gold than under the sun of the picture.
  brushed(e, hoar, (c) => {
    const shade = c.createLinearGradient(0, 0, 0, 264);
    const stops = [[0, 'deep', 0.6], [0.3, 'deep', 0.16], [0.6, 'gold', 0], [1, 'gold', 0.42]];
    for (const [t, name, alpha] of stops) shade.addColorStop(t, tint(name, alpha));
    c.fillStyle = shade;
    c.fillRect(-9, -9, 540, 290);
    wisps(c, 512, 264, 300, 44, (t) => ease(0.55, 0.95, t), 8);
  });
});
// Half of a plate under the fur, from its front edge to its middle. Only the lower part looks out.
rich('rune-pauldron', 256, 128, (e) => {
  grained(e, 'bronze', 'gold');
  e.wash('base', 0.3, 0.42, 0.38, 0.34);
  worn(e, 5);
  plait(e, [52, 34, 204, 54]);
  borders(e, [[[[13, -14], [13, 113], [270, 113]], 27]]);
  for (const [x, y] of [[13, 60], [13, 113], [70, 113], [128, 113], [192, 113], [256, 113]])
    e.rivet(x, y, 3.6);
  settle(e);
  inlay(e, 'M30 -6V97H262', 2);
});
// The leather that every plate is lined with.
rich('rune-lining', 96, 64, (e) => {
  grained(e, 'leather');
  e.wash('base', 0.5, 0.62, 0.7);
  e.creases([[10, 20, 50, 6, 12], [44, 44, 46, -6, 12]]);
  e.stitches('M-6 56H102', 0.8);
  settle(e, tanned);
});
rich('rune-lame', 192, 80, (e) => {
  grained(e, 'bronze', 'gold');
  e.wash('base', 0.16, 0.4, 0.42);
  worn(e, 8);
  borders(e, [[[[12, -12], [12, 64], [206, 64]], 28, 'bronze']]);
  for (const x of [12, 58, 104, 148, 192]) e.rivet(x, 64, 3.2);
  settle(e);
});
// Limbs are painted from the inner side over the front to the outer one. Behind, the same is seen again in
// reverse. On the inside a vambrace is only two straps over leather.
rich('rune-bracer', 208, 224, (e) => {
  grained(e, 'bronze', 'gold', 'leather');
  e.wash('base', 0.5, 0.62, 0.58, 0.48);
  worn(e, 6);
  e.stain('M-9 -9H84V233H-9Z', 'leather', { blur: 4, alpha: 0.8 });
  e.creases([[4, 60, 70, 8, 14], [20, 96, 60, -9, 14], [2, 132, 66, 7, 14], [24, 160, 50, -7, 12]]);
  borders(e, [
    // With their reflections three straps weave a knot around the stone.
    [[[216, 58], [154, 120]], 20],
    [[[216, 98], [120, 194]], 20],
    [[[216, 110], [168, 62], [134, 96], [216, 178]], 20],
    [[[97, -12], [97, 236]], 22],
    [[[216, 15], [-8, 15]], 34],
    [[[-8, 205], [216, 205]], 40],
  ]);
  for (const [x, y] of [[97, 60], [97, 156], [30, 15], [30, 206], [97, 15], [97, 205], [156, 206]])
    e.rivet(x, y, 3.4);
  settle(e);
  inlay(e, 'M113 38V180H214', 1.8);
});
// Half of the plate on the back of the hand, from its front edge to its middle.
rich('rune-cuff', 128, 112, (e) => {
  grained(e, 'bronze', 'gold');
  e.wash('base', 0.36, 0.5, 0.4);
  worn(e, 10);
  e.soft('M60 -6L74 70', 1, { width: 16, blur: 18, alpha: 0.3 });
  borders(e, [[[[13, -12], [13, 60], [44, 94], [140, 94]], 26, 'bronze']]);
  e.rivet(40, 90, 3);
  e.rivet(104, 95, 3);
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
// The buckle and its stone, painted anew at a greater size and with the same facets.
rich('rune-buckle', 256, 288, (e) => {
  forged(e, square([1543, 1595, 1637], [427, 479, 537]), { gain: 0.9 });
  grained(e, 'gold');
  e.within([128, 144, 1, 1.125], () => {
    const kite = (k) => `M0 ${-128 * k}L${128 * k} 0L0 ${128 * k}L${-128 * k} 0Z`,
      sides = [[-1, -1, 0.78], [1, -1, 0.6], [1, 1, 0.46], [-1, 1, 0.66]];
    // Four bevelled lengths, mitred where they meet.
    const frame = (outer, inner, force) => {
      for (const [sx, sy, v] of sides) {
        const face = (a, b) =>
          `M${128 * a * sx} 0L0 ${128 * a * sy}L0 ${128 * b * sy}L${128 * b * sx} 0Z`;
        const middle = lerp(outer, inner, 0.3);
        e.light.globalAlpha = force;
        e.fill(face(outer, middle), v * 0.62, 'trim');
        e.fill(face(middle, inner), { stops: [[0, v + 0.1], [1, v - 0.12]], y0: -128, y1: 128 }, 'trim');
        e.light.globalAlpha = 1;
      }
      e.line(kite(lerp(outer, inner, 0.3)), 0.98, 2.4, 0.9, 'trim');
      e.line(kite(inner), 0.96, 2, 0.6, 'trim');
      e.soft(kite(inner - 0.03), 0, { width: 6, blur: 6, alpha: 0.9 });
      e.line(kite(outer), 0.05, 3, 0.9);
    };
    frame(1, 0.73, 0.62);
    frame(0.55, 0.44, 0.7);
    // Prongs hold the stone's setting.
    for (const [x, y, turns] of [[-1, -1, 0], [1, -1, 1], [1, 1, 2], [-1, 1, 3]])
      e.within([41 * x, 41 * y, 1, 1, (turns - 0.5) * (PI / 2)], () => {
        e.slab('M-9 -13H9L6 9H-6Z', lit(0.95, 0.6, 0.4, -13, 9), { kind: 'trim', width: 2 });
      });
    e.line('M0 -126V-94M126 0H94M0 126V94M-126 0H-94', 0.98, 2, 0.8);
    e.line('M2 -126V-94M126 3H94M2 126V94M-126 3H-94', 0.05, 1.6, 0.7);
    // Old cracks.
    for (const way of ['M58 -56l-9 -12', 'M-50 -64l10 6', 'M-72 40l12 3', 'M44 70l3 -13', 'M86 -26l-12 4'])
      e.line(way, 0.06, 1.8, 0.7);
  });
  settle(e);
});
rich('rune-gem', 96, 128, (e) => {
  e.lay(square([1577, 1595, 1613], [455, 478, 502]), { dye: 'gold', trim: 0, even: 0, gain: 1.1 });
  // Cut faces: pale where the sky falls in, dark on one side and aglow at the bottom.
  const cuts = [
    ['M48 4L18 48L48 58Z', 0.95, 0.4],
    ['M48 4L78 48L48 58Z', 0.7, 0.3],
    ['M18 48L6 62L48 124L48 58Z', 0.3, 0.34],
    ['M78 48L90 62L48 124L48 58Z', 0.55, 0.26], ['M34 70L48 58L62 70L48 116Z', 1, 0.42],
  ];
  for (const [way, v, alpha] of cuts) {
    e.light.globalAlpha = alpha;
    e.fill(way, v, null);
    e.light.globalAlpha = 1;
  }
  e.line('M48 4L18 48L48 58L78 48ZM18 48L6 62M78 48L90 62M48 58L34 70L48 124L62 70Z', 1, 1.6, 0.6);
  e.line('M20 50L48 122L76 50', 0.1, 1.2, 0.35);
  e.line('M40 22L30 40', 1, 4, 0.9);
});
// Plates of the skirt, from their front edge to the middle, where the paint folds back.
for (const i of [0, 1])
  rich('rune-tier-' + i, 192, 144, (e) => {
    grained(e, 'bronze', 'gold');
    e.wash('base', 0.2, 0.46, 0.43, 0.4);
    worn(e, 20 + i);
    plait(e, [44, i ? 30 : 34, 148, 58]);
    borders(e, [[[[15, -14], [15, 126], [206, 126]], 31]]);
    for (const [x, y] of [[15, 127], [72, 127], [132, 127], [15, 66]]) e.rivet(x, y, 3.8);
    settle(e);
    inlay(e, 'M33 -6V108H198', 2.8);
  });
// The narrow plates before them, on both sides of the long panel.
for (const i of [0, 1])
  rich('rune-strap-' + i, 80, 160, (e) => {
    grained(e, 'bronze', 'gold');
    e.wash('base', 0.16, 0.36, 0.4, 0.3);
    worn(e, 31 + i);
    borders(e, [
      [[[8, -14], [8, 140], [90, 140]], 17, 'bronze'],
      [[[66, 170], [66, -14]], 26, i ? 'bronze' : 'gold'],
    ]);
    gilded(e, 'M28 88L35 70L42 88', 4.5, { body: 0.46 });
    for (const [x, y] of [[66, 36], [66, 92], [66, 142]]) e.rivet(x, y, 3);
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
rich('rune-greave', 208, 128, (e) => {
  grained(e, 'bronze', 'gold');
  e.wash('base', 0.3, 0.42, 0.38, 0.3);
  worn(e, 9);
  // Straps cross below a kite of gold and curl back at their ends.
  e.halves(104, () =>
    borders(e, [
      [[[0, 122], [50, 72], [66, 88], [46, 108], [20, 82]], 11],
      [[[0, 6], [47, 50], [0, 102]], 13],
    ]),
  );
  borders(e, [[[[15, -12], [15, 140]], 26], [[[193, 140], [193, -12]], 26]]);
  for (const x of [15, 193]) for (const y of [26, 100]) e.rivet(x, y, 3.2);
  settle(e);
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

export {
  lerp, swatches, grained, scatter, worn, pleats, wrinkles, drawnAt, gilded, lozenge, hoar, settle, tanned,
  inlay, forged, deepen, borders, plait, tint, brushed, coat, among, around, wave, inlaid, chestDeep,
};
