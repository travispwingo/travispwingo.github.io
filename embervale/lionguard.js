import * as outfit from './outfit.js';
import { arsenal, board, heater, reflect } from './armoury.js';
import { bind, bones } from './attire.js';
import { run } from './brushwork.js';
import { flapPins, pattern, skirtPins } from './drapery.js';
import { Flesh } from './builds.js';
import { folio, stuff } from './forge.js';
import { lit } from './garments.js';
import { mount } from './ornaments.js';
import { arched, crescent, peak, pelt, quill, ridged, saddle, scaled } from './pauldrons.js';
import { cast, loft, slate } from './plating.js';
import { both, cap, cowl, lock, opening, outward, ring, round } from './portraits.js';
import { ball, limb } from './sculpt.js';
import {
  add, blade, bodice, cord, cross, curve, ease, fade, gown, hand, handFrame, legging, look, mix, panel,
  plaque, sleeve, unit, weave, within,
} from './tailor.js';
import { cell, paint } from './wardrobe.js';
import { lerp, around, keep, chance, kneeWidths, arches, seam } from './lionmail.js';
import { spreadOf } from './liondress.js';

const { sin, cos, PI, abs, hypot, min, max, floor } = Math;
const { rich } = folio('human');
// The head of the lion, unrolled: nose at the left, the crest along the top and the roof of the mouth at the
// bottom. Its two cells lie on the clay below, so they are painted here and not in lionmail.js. The painting
// is laid where the sculpture shows it, and a chisel follows. `trail` runs through points of the picture and
// finds them again on the unrolled skin.
const chisel = (e, skin) => {
  const trail = (points) => run(curve(points.map((p) => skin.find(p, e)), 6));
  return {
    trail,
    cut: (points, width = 2, deep = 0.06, alpha = 0.9) => {
      const d = trail(points);
      e.soft(d, 0.06, { width: width * 2.4, blur: 7, alpha: 0.6 });
      e.line(d, deep, width, alpha);
      e.within([0, -width * 0.9], () => e.line(d, 0.97, width * 0.6, alpha * 0.8));
    },
    glow: (points, width, tone = 1, alpha = 0.6, blur = 9) =>
      e.soft(trail(points), tone, { width, blur, alpha }),
    edge: (points, width = 2, alpha = 0.9) => e.line(trail(points), 0.98, width, alpha),
  };
};
const shut = (d) => {
  const p = new Path2D(d);
  p.closePath();
  return p;
};
rich('lion-head', 320, 256, (e) => {
  const skin = lionSkin().upper,
    { trail, cut, glow, edge } = chisel(e, skin);
  e.wash('trim', 0.6, 0.55, 0.48, 0.38);
  // Burnt umber in the hollows: beside the nose, around the eye, under the cheekbone and behind the lip.
  const burn = (points, width, blur, alpha) => e.stain(trail(points), 'umber', { width, blur, alpha });
  burn([[56, 160], [62, 166], [72, 169]], 16, 16, 0.55);
  burn([[62, 156], [72, 158], [86, 157], [97, 160]], 24, 16, 0.9);
  burn([[62, 136], [74, 131], [90, 130]], 26, 22, 0.6);
  burn([[74, 175], [84, 176], [94, 182], [100, 192]], 24, 20, 0.8);
  burn([[42, 184], [56, 184], [70, 181], [80, 184]], 12, 14, 0.5);
  burn([[60, 144], [68, 147], [76, 143]], 8, 12, 0.35);
  // Fur on the forehead, the cheeks and the jowls, all of it combed back.
  for (const hair of [
    [[64, 144], [70, 137], [80, 131]], [[67, 148], [76, 140], [88, 135]], [[75, 148], [84, 143], [95, 140]],
    [[86, 167], [93, 169], [99, 177]], [[80, 172], [87, 176], [93, 187]], [[84, 184], [89, 191], [91, 200]],
  ]) {
    glow(hair, 5, 0.04, 0.6, 7);
    glow(hair.map(([x, y]) => [x - 1, y - 3]), 4, 1, 0.6, 6);
  }
  const at = chance(41);
  for (let i = 0; i < 46; i++) {
    // Short hairs, all over, that turn down behind the eye.
    const [x, y] = [56 + 46 * at(i), 130 + 62 * at(i + 60)],
      fall = ease(140, 185, y);
    if (x < 84 && y > 150 && y < 168) continue;
    glow([[x, y], [x + 4, y - 2 + 4 * fall], [x + 9 - 5 * fall, y - 3 + 11 * fall]], 1.6, i % 2, 0.5, 2);
  }
  // The muzzle is drawn up into wrinkles from the bridge of the nose down beside it.
  glow([[44, 167], [52, 163], [59, 158], [64, 150], [71, 140]], 12, 1, 0.55, 14);
  for (const fold of [
    [[49, 163], [52, 168], [57, 171.5], [64, 172]],
    [[54, 159], [57, 164.5], [62, 168], [69, 168.5]],
    [[59, 155], [62, 160], [66, 163]],
  ]) {
    glow(fold, 5, 0.03, 0.85, 6);
    glow(fold.map(([x, y]) => [x - 1.6, y - 2]), 3, 1, 0.7, 4);
  }
  // The frown: a furrow between the brows, and the brows themselves, heavy and low.
  cut([[60, 147], [63, 151], [68, 152]], 2.8);
  const lid = [[63, 158.5], [69, 155.5], [79, 154.5], [90, 156]],
    under = [[86, 160.5], [78, 163.5], [69, 162.5]];
  e.soft(shut(trail([...lid, ...under])), 0.03, { width: 3, blur: 6, alpha: 1 });
  cut([...lid, [96, 160]], 4.5, 0.02, 1);
  glow([[60, 152], [67, 148.5], [77, 147], [87, 149], [95, 153]], 9, 1, 0.9, 8);
  edge([[61, 154], [68, 151.5], [78, 150], [88, 151.5], [95, 155]], 2.4);
  // The lower lid, and the crease that runs from the eye to the nose.
  edge([[67, 162.5], [74, 165.5], [82, 164], [89, 159.5]], 2.6, 0.9);
  cut([[65, 162], [61, 167], [57, 172]], 2.4);
  glow([[70, 171], [82, 167], [94, 161]], 10, 1, 0.7, 12);
  // Nose, lip and whiskers.
  // A dark pad of a nose, broad on top and drawn together underneath, where a groove runs down to the lip.
  const [side, low] = skin.find([46, 172], e);
  const pad =
    `M-9 -9H${side}C${side * 1.1} ${low} ${side * 0.8} ${low * 1.1} ${side * 0.5} ${low * 1.2}` +
    `Q${side * 0.3} ${low * 1.4} -9 ${low * 1.45}Z`;
  e.soft(pad, 0.02, { width: 4, blur: 7, alpha: 0.9 });
  e.fill(pad, lit(0.5, 0.3, 0.2, 0, low * 1.4), 'trim');
  e.line(`M-9 5H${side}`, 0.98, 6, 0.5);
  e.fill(shut(trail([[37.5, 173.5], [40, 171.5], [44, 171.5], [44, 175], [40, 176.5]])), 0.01, null);
  edge([[38, 171], [42, 169.5], [46, 171.5]], 2);
  e.line(`M-9 ${low * 1.4}H9V${e.h}`, 0.02, 4, 0.8);
  for (const [x, y] of [[47, 177], [51, 175.5], [55.5, 176], [48, 181], [53, 179.5], [58, 178.5]])
    e.rivet(...skin.find([x, y], e), 2, 'trim');
  glow([[43, 179], [50, 177], [59, 176], [66, 177]], 13, 1, 0.7, 14);
  glow([[48, 168], [58, 168], [66, 171]], 7, 1, 0.4, 10);
  // Within the lips everything is flesh: gums, the roof of the mouth and the dark of the throat.
  const edgeOf = [[38, 182], [41, 185.5], [47, 187], [55, 186.5], [62, 185.5], [70, 186], [78, 187]]
      .map((p) => skin.find(p, e)),
    [x1, y1] = edgeOf.at(-1),
    lip = run([[-9, edgeOf[0][1]], ...edgeOf, [x1 + 12, y1 + 6]]),
    mouth = new Path2D(lip);
  mouth.lineTo(x1 + 12, e.h + 9);
  mouth.lineTo(-9, e.h + 9);
  mouth.closePath();
  e.fill(mouth, { stops: [[0, 0.5], [0.3, 0.34], [1, 0.12]], y0: y1, y1: e.h }, 'base');
  e.clip(mouth, () => e.soft(`M${x1} ${y1}V270`, 0, { width: 60, blur: 36, alpha: 0.9 }));
  e.soft(lip, 0, { width: 6, blur: 6, alpha: 0.8 });
  e.line(lip, 0.5, 6, 1, 'trim');
  e.within([1, -1.6], () => e.line(lip, 0.98, 2.6, 1));
});
// The lower jaw, unrolled in the same way: the tongue at the top, then the lip and the chin.
rich('lion-jaw', 192, 144, (e) => {
  const skin = lionSkin().lower,
    { cut, glow } = chisel(e, skin);
  e.wash('trim', 0.7, 0.62, 0.5, 0.36);
  e.stain('M-9 80H201M-9 130H201', 'umber', { width: 16, blur: 18, alpha: 0.55 });
  for (const hair of [
    [[52, 212], [54, 218], [53, 225]], [[57, 211], [60, 217], [59, 225]], [[63, 209], [67, 214], [67, 222]],
    [[70, 205], [75, 209], [76, 217]], [[77, 201], [82, 205], [84, 212]],
  ])
    cut(hair, 2, 0.1);
  glow([[50, 210], [58, 210], [68, 206]], 6, 1, 0.6, 8);
  const lip = skin.vs[3] * e.h;
  e.fill('M-9 -9H201V' + lip + 'H-9Z', { stops: [[0, 0.3], [0.7, 0.34], [1, 0.56]], y0: 0, y1: lip }, 'base');
  // A tongue that lies in it, wet along the middle.
  e.fill(`M24 -9H201V${lip * 0.5}H60Q26 ${lip * 0.4} 24 -9Z`, lit(0.6, 0.5, 0.3, 0, lip * 0.5), 'base');
  e.soft('M50 7H150', 1, { width: 5, blur: 6, alpha: 0.6 });
  e.soft('M40 ' + lip * 0.55 + 'H201', 0, { width: 6, blur: 7, alpha: 0.9 });
  e.soft('M201 -9V' + lip, 0, { width: 70, blur: 34, alpha: 1 });
  e.line('M-9 ' + lip + 'H201', 0.5, 7, 1, 'trim');
  e.line('M-9 ' + (lip + 1.5) + 'H201', 0.98, 2.4, 1);
  e.soft('M-9 ' + (lip + 8) + 'H201', 0.05, { width: 5, blur: 6, alpha: 0.7 });
});
// ——— Shoulder guards ———
// ——— Raised work ———
const px = 0.00262; // One pixel of the painted hero on a tall one of ours.
// A raised band of metal along a path. `out` lists the way that faces away from the skin at every point.
function ribbon(path, out, wide, high, options = {}) {
  const { region = cell('lion-trim'), closed = false, from = 0, whole = 1.3 } = options;
  const n = path.length - 1,
    at = (i) => (closed ? path[(i + n) % n] : path[min(n, max(0, i))]);
  const down = path.map((_, i) => unit(cross(add(at(i + 1), at(i - 1), -1), out[i])));
  const rows = [[-0.5, -0.4, 0, 0.6], [-0.42, 1, 0.12, 1.12], [0.42, 1, 0.88, 0.96], [0.5, -0.4, 1, 0.5]];
  const grid = rows.map(([w, h]) => path.map((p, i) => add(add(p, down[i], w * wide), out[i], h * high)));
  const along = [from];
  for (let i = 1; i <= n; i++) along[i] = along[i - 1] + hypot(...add(path[i], path[i - 1], -1)) / whole;
  return loft(grid, { closed, t: (r, c) => within(region, along[c], rows[r][2]), s: (r) => rows[r][3] });
}
// The same along points [v, u] of the body. `at` is trunkAt, armAt or legAt.
const track = (at, points, lift, wide, high, options) =>
  ribbon(
    points.map(([v, u]) => at(v, u, lift)),
    points.map(([v, u]) => unit(add(at(v, u, lift + 0.02), at(v, u, lift), -1))),
    wide,
    high,
    options,
  );

// A stone cut like the sapphire of the painting. Its colour comes from the wearer's jewel.
const cut = (w, h, deep) =>
  plaque([[0, h], [w, 0], [0, -h], [-w, 0]], deep, { bevel: 0.4, dome: 0.004, region: cell('lion-gem') });

// ——— The lion ——— Its head is modelled in clay over the painted one, in pixels of the picture: x and y as
// painted, and how far out to the side. The nose is at 36 and the mane begins near 96. The clay is a hundred
// times larger than a pixel.
const lump = (x, y, out, wide, high, long, k = 8, carve = false) =>
  ball('', ...[out, 165 - y, 92 - x, wide, high, long].map((n) => n / 100), { k: k / 100, carve });
const bar = (from, to, k = 6) => {
  const at = ([x, y, out, r]) => [out, 165 - y, 92 - x, r].map((n) => n / 100);
  return limb('', at(from), at(to), { k: k / 100 });
};
const beast = {
  // Skull and upper jaw. Lumps marked true are pressed into the clay.
  upper: {
    clay: [
      lump(92, 151, 0, 28, 22, 26),
      lump(74, 146, 0, 21, 12, 12, 7),
      bar([66, 158, 0, 10], [48, 170, 0, 9.5], 7),
      lump(56, 175, 0, 19, 12, 17),
      // Full, round lips on both sides of the nose.
      lump(50, 178.5, 10, 11.5, 9.5, 11.5, 4),
      lump(40, 170, 0, 10, 7, 6, 3),
      lump(42, 180, 0, 8, 7, 6, 4),
      // Brow, cheekbone and jowl.
      bar([61, 152.5, 6, 5.2], [88, 149, 26, 6.4], 4),
      bar([70, 169, 17, 6], [92, 160, 29, 8], 8),
      lump(92, 186, 16, 15, 26, 14, 10),
      // The upper lip, pulled up over the teeth and around the corner of the mouth.
      bar([43, 186, 6, 2.6], [61, 183.5, 17, 3], 3),
      bar([61, 183.5, 17, 3], [79, 184, 22.5, 3.4], 3),
      bar([79, 184, 22.5, 3.4], [81, 199, 21, 3.6], 3),
      // Sockets and nostrils.
      lump(74, 159.5, 19, 7, 4.4, 6, 3, true),
      lump(38, 173, 5.5, 2.8, 2.4, 3, 2, true),
    ],
    spine: [[40, 172], [54, 172], [66, 165], [80, 159], [104, 156]],
    fan: [90, 62, 40, 20],
    stations: [54, 60, 65.5, 70, 75, 79.5, 84, 91, 100],
    turns: [0, 0.3, 0.58, 0.8, 0.98, 1.17, 1.38, 1.6, 1.9, 2.3, PI],
    lip: 9,
  },
  lower: {
    clay: [
      bar([92, 197, 18, 10], [58, 215, 7, 8], 8),
      lump(55, 217, 0, 11, 10, 10, 6),
      lump(66, 216, 0, 12, 8, 15, 6),
      lump(86, 210, 0, 18, 10, 14, 8),
      bar([82, 198, 21, 3.6], [61, 208, 13.5, 3], 3),
      bar([61, 208, 13.5, 3], [48.5, 206.5, 4, 3], 3),
      lump(66, 201, 0, 11, 8, 16, 4, true),
    ],
    spine: [[40, 215], [70, 215], [90, 211]],
    fan: [90, 50, 20],
    stations: [58, 66, 75, 86],
    turns: [0, 0.5, 0.95, 1.3, 1.8, 2.4, PI],
    lip: 3,
  },
};
// The clay as a net of points: rings around a line that runs back from the nose, or straight ahead of it a
// fan. A ring starts at the crest and ends underneath, on one side only.
let skins;
function lionSkin() {
  if (skins) return skins;
  const net = ({ clay, spine, fan: ahead, stations, turns, lip }) => {
    const flesh = new Flesh(clay),
      rings = [...ahead.map((p) => [stations[0], (p * PI) / 180]), ...stations.map((x) => [x, 0])];
    const rows = rings.map(([x, pitch]) =>
      turns.map((a) => {
        const from = [0, (165 - look(spine, x)[0]) / 100, (92 - x) / 100],
          way = [sin(a) * cos(pitch), cos(a) * cos(pitch), sin(pitch)],
          p = add(from, way, flesh.leave(from, way));
        return { p, n: flesh.facing(...p, 0.012) };
      }),
    );
    // Paint is spread evenly over the skin, however the rings are spaced.
    const spread = (list) => {
      const far = [0];
      list.slice(1).forEach(({ p }, i) => far.push(far[i] + hypot(...add(p, list[i].p, -1))));
      return far.map((d) => d / far.at(-1));
    };
    const us = spread(rows.map((row) => row[(turns.length >> 1) - 1])),
      vs = spread(rows[ahead.length + (stations.length >> 1)]);
    const seen = ({ p: [, y, z] }) => [92 - 100 * z, 165 - 100 * y];
    // What lies at the very edge of the painted head carries the glow of the menu, so it is read a little
    // further in.
    const grid = turns.map((_, k) =>
      rows.map((row) => {
        const [x, y] = seen(row[k]);
        return [lerp(x, 78, 0.06), lerp(y, 165, 0.07)];
      }),
    );
    // Where on the paint a point of the picture lies: a search through the visible side of the net.
    const spots = [];
    for (let r = 0; r < rows.length - 1; r++)
      for (let k = 0; k < turns.length - 1; k++)
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 6; j++) {
            const [f, g] = [i / 6, j / 6],
              between = (a, b, c, d) => a.map((_, m) => lerp(lerp(a[m], b[m], g), lerp(c[m], d[m], g), f));
            const [x, y] = between(
              ...[[r, k], [r, k + 1], [r + 1, k], [r + 1, k + 1]].map(([a, b]) => seen(rows[a][b])),
            );
            // Of two places one behind the other, the outer one is meant.
            spots.push([x, y, lerp(us[r], us[r + 1], f), lerp(vs[k], vs[k + 1], g), k > lip ? 4 : 0]);
          }
    const find = ([x, y], e) => {
      let best,
        near = 1e9;
      for (const spot of spots) {
        const d = (spot[0] - x) ** 2 + (spot[1] - y) ** 2 + spot[4];
        if (d < near) [near, best] = [d, spot];
      }
      return [best[2] * e.w, best[3] * e.h];
    };
    return { rows, us, vs, grid, find };
  };
  return (skins = { upper: net(beast.upper), lower: net(beast.lower) });
}
// The mane in wreaths around the face, each lying over the roots of the one behind it: how many locks, how
// far around they reach, the distance of their roots, how long and wide they are, and where they begin beside
// and above the face.
const wreaths = [
  { n: 11, reach: 2.7, root: 22, long: 42, wide: 12.5, side: 103, top: 90, high: 28 },
  { n: 11, reach: 2.5, root: 21, long: 36, wide: 11, side: 95, top: 74, high: 23 },
  { n: 10, reach: 2.2, root: 20, long: 27, wide: 9, side: 88, top: 65, high: 21 },
];
// Each lock runs through points [x, y, out] from its root to its tip. Beside the face it rises off the head,
// falls back over the dome and curls down at its end. Above the brow it lies back along the skull and only
// its tip stands up.
const locks = wreaths.flatMap(({ n, reach, root, long, wide, side, top, high }, layer) =>
  Array.from({ length: n }, (_, i) => {
    const turn = lerp(-reach, reach, i / (n - 1)) + 0.07 * sin(i * 5.1 + layer * 2),
      size = 1 + 0.16 * sin(i * 3.7 + layer * 1.9),
      crest = ease(0, 1, max(0, cos(turn)));
    const beside = [[0, 0, 0], [0.3, 0.02, -0.04], [0.6, 0.24, 0], [0.82, 0.6, 0.18], [0.88, 0.92, 0.58]],
      above = [[-0.14, 0, 0], [0.14, 0.34, 0], [0.22, 0.7, 0], [0.22, 1, 0], [0.4, 1.26, 0]];
    const line = beside.map((p, k) => {
      const [away, back, fall] = p.map((v, c) => lerp(v, above[k][c], crest)),
        r = lerp(root, high, crest) + away * long * size;
      return [
        lerp(side, top, crest) + back * long * size,
        157 - cos(turn) * r * 0.98 + fall * long * size,
        sin(turn) * r * 1.04,
      ];
    });
    return { line, wide: wide * size, turn };
  }),
);
// Tufts fall down the cheeks and along the jaw, on one side and mirrored on the other.
for (const [wide, ...line] of [
  [9.5, [95, 166, 31], [98, 178, 38], [102, 189, 42], [109, 198, 43], [120, 202, 42]],
  [8.5, [86, 171, 28], [87, 182, 34], [89, 193, 37], [95, 203, 37], [106, 209, 35]],
  [7, [80, 194, 24], [79, 204, 27], [80, 213, 28], [85, 220, 27], [94, 224, 25]],
  [6, [71, 206, 16], [70, 215, 19], [71, 223, 20], [75, 229, 19], [83, 232, 17]],
])
  for (const s of [1, -1])
    locks.push({ line: line.map(([x, y, out]) => [x, y, s * out]), wide, turn: 1.7 * s });
// Another hangs from the chin.
for (const [x, out, wide] of [[53, 0, 8], [62, 9, 7], [62, -9, 7]])
  locks.push({
    line: [[x, 217, out], [x - 2, 223, out], [x - 2, 230, out], [x + 2, 236, out], [x + 8, 239, out]],
    wide,
    turn: PI + out * 0.05,
  });
// Teeth: [root, tip, half width], again [x, y, out]. The first two are the fangs.
const teeth = [
  [[52, 184, 11], [55, 201, 10.5], 3.4],
  [[51, 208, 8], [46.5, 192, 7], 2.9],
  [[43, 184, 2], [44, 191, 2], 1.9],
  [[44, 184, 5.8], [45, 192, 5.8], 2],
  [[59, 183, 14], [60, 192, 13], 2.5],
  [[65, 183, 16], [66, 191, 15], 2.7],
  [[71, 183.5, 17.6], [71, 190, 16.6], 2.6],
  [[47, 206, 2], [46, 199.5, 2], 1.7],
  [[48, 206, 5.4], [47, 199, 5.4], 1.8],
  [[61, 207, 12], [60, 199, 11.4], 2.3],
  [[67, 204, 14.4], [66, 196.5, 13.8], 2.5],
];
let head;
function lionHead() {
  if (head) return head;
  const size = px * 1.16,
    // The painted head is seen a little from the front, so the muzzle in the round is shorter than it looks.
    ahead = (z) => z - 0.24 * max(0, z - 16),
    spot = ([x, y, out], side = 1) => [out * side * size, (165 - y) * size, ahead(92 - x) * size],
    region = cell('lion-lock');
  const sides = [1, -1];
  // Both halves of a net in one piece.
  const hide = ({ rows, us, vs }, name) => {
    const last = vs.length - 1;
    return weave(rows.length - 1, 2 * last, (_, u, r, c) => {
      const k = abs(c - last),
        side = c < last ? 1 : -1,
        { p, n } = rows[r][k];
      return {
        p: [side * p[0] * 100, p[1] * 100, ahead(p[2] * 100)].map((v) => v * size),
        n: [side * n[0], n[1], n[2]],
        t: within(cell(name), us[r], vs[k]),
      };
    });
  };
  const { upper, lower } = lionSkin();
  const tress = ({ line, wide, turn }) => {
    const path = line.map((p) => spot(p)),
      up = unit([sin(turn), cos(turn), 0.5]),
      end = path.length - 1;
    const rows = path.map((p, i) => {
      const t = i / end,
        along = unit(add(path[min(end, i + 1)], path[max(0, i - 1)], -1)),
        across = unit(cross(up, along)),
        out = cross(along, across),
        half = look([[0, 0.3], [0.25, 0.86], [0.5, 1], [0.75, 0.7], [1, 0.02]], t)[0] * wide * size;
      return [[-1, -0.15], [-0.45, 0.6], [0.4, 0.66], [1, -0.15]].map(([k, h]) =>
        add(add(p, across, k * half), out, h * half),
      );
    });
    return loft(rows, {
      closed: false,
      sharp: () => false,
      t: (r, c) => within(region, c / 3, r / end),
      s: (r, c) => lerp(0.7, 1.12, min(1, r / 2.5)) * (c % 3 ? 1 : 0.86),
    });
  };
  // The fangs are round. Of the smaller teeth only the outside is ever seen.
  const tooth = ([root, tip, wide], side, i) =>
    i > 1
      ? quill(
          spot(root, side),
          spot(tip, side),
          wide * size,
          unit([side * root[2], 0, 8]),
          cell('lion-tooth'),
          0.3,
        )
      : cord(
          [root, mix(root, tip, 0.55), tip].map((p) => spot(p, side)),
          (t) => wide * size * (1 - 0.94 * t),
          { sides: 5, region: cell('lion-tooth'), caps: false },
        );
  // Leaves of gold, hollow in front.
  const ear = (side) => {
    const out = unit([0.62 * side, 0.12, 0.78]),
      across = unit(cross([0, 1, 0], out)),
      up = unit(add(cross(out, across), [0.5 * side, 0, 0]));
    return weave(2, 8, (v, u, r) => {
      const a = -u * 2 * PI,
        [far, deep] = [[0, -7], [1, 0], [0.8, -11]][r],
        tall = sin(a) > 0 ? 15 : 8;
      const at = add(
        add(spot([97, 139, 40], side), across, cos(a) * far * 10 * size),
        up,
        sin(a) * far * tall * size,
      );
      return { p: add(at, out, deep * size), t: within(cell('lion-ear'), u, v) };
    });
  };
  // The corners of the mouth: a bright lip drawn back in a bow. Between them the throat bulges forward,
  // painted dark, so that the open mouth is never seen through.
  const maw = () => {
    const bow = [
      [[94, 170, 29], [74, 174, 20], [68, 173, 11], [62, 172, 0]],
      [[96, 183, 31], [79, 185, 24], [71, 186, 13], [62, 187, 0]],
      [[96, 194, 30], [83, 193, 24], [71, 195, 13], [61, 196, 0]],
      [[94, 204, 27], [81, 200, 22.5], [70, 202, 13], [60, 204, 0]],
      [[88, 213, 22], [74, 206, 19], [67, 208, 12], [58, 210, 0]],
    ];
    return weave(4, 6, (v, u, r, c) => {
      const side = c < 3 ? -1 : 1;
      return {
        p: spot(bow[r][c < 3 ? c : 6 - c], side),
        t: within(cell('lion-maw'), [0, 0.19, 0.34, 0.5, 0.66, 0.81, 1][c], v),
      };
    });
  };
  const eye = (side) => {
    const out = unit([0.72 * side, 0.02, 0.7]),
      across = unit(cross([0, 1, 0], out)),
      up = cross(out, across);
    return weave(2, 8, (v, u, r) => {
      const a = -u * 2 * PI,
        [far, high] = [[0, 0], [0.62, -1.3], [1, -4]][r];
      const at = add(
        add(
          add(spot([75.5, 160, 17.4], side), across, cos(a) * far * 5.4 * size),
          up,
          sin(a) * far * 5 * size,
        ),
        out,
        high * size,
      );
      return { p: at, t: within(cell('lion-eye'), 0.5 + 0.47 * far * cos(a), 0.5 - 0.47 * far * sin(a)) };
    });
  };
  head = {
    idol: [hide(upper, 'lion-head'), hide(lower, 'lion-jaw'), maw()],
    mane: [...locks.map(tress), ...sides.map(ear)],
    fang: sides.flatMap((side) => teeth.map((one, i) => tooth(one, side, i))),
    gaze: sides.map(eye),
  };
  return head;
}
// The whole beast, moved into place by `set`. A small one does with fewer locks.
const roaring = (set, sparse = false) =>
  Object.entries(lionHead()).flatMap(([role, list]) =>
    list
      .filter((_, i) => !(sparse && role === 'mane' && i < locks.length && i % 3 === 1))
      .map((g) => [set(g.clone()), role]),
  );
// A dome of steel with a scalloped border, and on it a roaring head that looks outward. Finer ones are
// crowned with blades of gold, and the eyes of the finest burn.
function lionGuard(kit, k, size) {
  const rank = kit.grade[5],
    s = size * 1.2;
  // Its edge follows the painted one. The first row comes down beside the neck to a sharp corner on the
  // chest. From there on three hollows are cut out of the front, and the same behind.
  const place = saddle(
    scaled(
      [
        [-0.014, 0.222, -0.118, 0.062, 0.158],
        [0.008, 0.216, -0.096, 0.036, 0.166],
        [0.031, 0.206, -0.07, 0.008, 0.172],
        [0.056, 0.189, -0.066, -0.022, 0.176],
        [0.083, 0.166, -0.082, -0.05, 0.176],
        [0.111, 0.138, -0.044, -0.092, 0.176],
        [0.138, 0.105, -0.008, -0.074, 0.174],
        [0.169, 0.062, 0.034, -0.077, 0.169],
        [0.196, 0.015, 0.068, -0.1, 0.164],
        [0.218, -0.036, 0.086, -0.13, 0.16],
        [0.235, -0.086, 0.14, -0.142, 0.152],
        [0.244, -0.127, 0.192, -0.15, 0.14],
      ],
      s,
    ),
    { arch: 0.72 },
  );
  const dome = slate(place, {
    rows: around(11),
    cols: [0, 0.12, 0.26, 0.42, 0.58, 0.74, 0.88, 1],
    wide: 0.05 * s,
    high: 0.024,
    region: cell('lion-dome'),
    strip: cell('lion-rim'),
    lined: 0.012,
  });
  const lion = roaring((g) =>
    g
      .scale(s, s, s)
      .rotateY(1.42)
      .translate(0.184 * s, 0.064 * s, 0.02 * s),
  );
  // Blades stand in a row on the bare steel beside the mane, the tallest at the top.
  const rays = [0.44, 0.33, 0.22, 0.11, 0.02].slice(0, [0, 0, 3, 5][rank]).map((u) => {
    const long = 0.05 + 0.24 * u,
      root = place(0.16, u);
    return quill(
      add(root, [0, -0.02 * s, 0]),
      add(root, [-0.01 * s, long * s, (u - 0.5) * 0.36 * s]),
      0.026 * s,
      unit([1, 0.1, 0]),
      cell('lion-flame'),
      0.4,
    );
  });
  return [
    [dome.face, 'cast'],
    [dome.frame, 'cast'],
    [dome.inside, 'hollow'],
    ...lion,
    ...rays.map((g) => [g, 'crest']),
  ];
}

// What people of each calling have dyed: the cloth they wear, the one that lines it and the one at the
// throat.
const garb = [
  { cloth: stuff.blue, lining: stuff.hide, throat: stuff.blue },
  { cloth: 0x2f6a72, lining: stuff.hide, throat: 0x2f6a72 },
  { cloth: 0x5a48a6, lining: 0x8f3048, throat: 0x8f3048 },
  { cloth: 0xd9ccb2, lining: stuff.blue, throat: stuff.blue },
];

// ——— Hair ———
// A lock that thins out toward its end.
const flick = (t) => (0.6 + 0.4 * ease(0, 0.24, t)) * (1 - 0.92 * max(0, (t - 0.32) / 0.68) ** 1.7);
// A flat lock that lies on the head, with one of the four painted ones on it.
const tuft = (line, wide, thick, column, shape = flick) => {
  const end = line.length - 1;
  const rows = line.map((p, i) => {
    const along = unit(add(line[min(end, i + 1)], line[max(0, i - 1)], -1)),
      across = unit(cross(add(p, [0, 0.03, -0.02], -1), along)),
      out = cross(along, across),
      k = shape(i / end);
    return [[-1, -0.5], [-0.42, 0.5], [0.38, 0.56], [1, -0.5]].map(([x, h]) =>
      add(add(p, across, x * wide * k), out, h * thick * k),
    );
  });
  return loft(rows, {
    closed: false,
    sharp: () => false,
    t: (r, c) => within(cell('lion-hair'), ((column % 4) + [0.03, 0.34, 0.66, 0.97][c]) / 4, r / end),
    // No two locks catch the same light.
    s: (r, c) => (c % 3 ? 1.06 : 0.8) * (0.96 + 0.14 * sin(column * 2.4)),
  });
};
const wisps = (paths, wide, thick, { steps = 2, shape, first = 0 } = {}) =>
  paths.map((path, i) =>
    tuft(curve(path, steps), wide * (1 + 0.16 * sin(i * 4.3 + first)), thick, i + first, shape),
  );
// A row of them around the back of the head. `path` lists [distance, height] from the root down, and `ragged`
// is how far their ends differ.
const curtain = (n, from, to, path, wide, thick, { sway = 0.3, first = 0, ragged = 0.022 } = {}) =>
  wisps(
    Array.from({ length: n }, (_, i) => {
      const turn = lerp(from, to, i / (n - 1)),
        w = sin(i * 12.9 + first * 4.7);
      return path.map(([r, y], k) => {
        const drop = k > 2 ? ragged * w * (k - 1) * 0.4 : 0;
        return round(turn + (sway * w * k) / path.length, r * (1 + 0.04 * w), y + drop);
      });
    }),
    wide,
    thick,
    { first, steps: 1 },
  );
// Human: tousled, swept up from the brow and back over the ears, with the ends flicking out behind them. Each
// list is one side. The other mirrors it with a little change, so that no two locks agree.
const swept = [
  // Up from the parting and back, one behind the other.
  [
    [0, 0.088, 0.108], [-0.03, 0.122, 0.12], [-0.076, 0.114, 0.098],
    [-0.114, 0.078, 0.05], [-0.144, 0.044, -0.004], [-0.19, 0.036, -0.05],
  ],
  [
    [-0.046, 0.086, 0.1], [-0.082, 0.086, 0.092], [-0.11, 0.058, 0.05],
    [-0.134, 0.034, -0.004], [-0.152, 0.004, -0.044], [-0.194, -0.022, -0.07],
  ],
  [
    [0.006, 0.106, 0.096], [-0.03, 0.154, 0.09], [-0.088, 0.146, 0.044],
    [-0.13, 0.104, -0.016], [-0.15, 0.08, -0.06], [-0.186, 0.082, -0.1],
  ],
  [
    [0.01, 0.12, 0.056], [-0.03, 0.17, 0.036], [-0.09, 0.15, -0.026],
    [-0.126, 0.09, -0.086], [-0.138, 0.044, -0.114], [-0.176, 0.02, -0.144],
  ],
];
// Two that cross the parting.
const across = [
  [
    [0.062, 0.088, 0.1], [0.034, 0.136, 0.118], [-0.02, 0.15, 0.106],
    [-0.074, 0.146, 0.066], [-0.112, 0.128, 0.014], [-0.146, 0.13, -0.03],
  ],
  [
    [0.05, 0.13, 0.05], [0.014, 0.176, 0.03], [-0.03, 0.184, -0.026],
    [-0.066, 0.16, -0.08], [-0.084, 0.13, -0.124], [-0.112, 0.128, -0.16],
  ],
];
const nape = [
  // In front of the ear, behind it, and down to the collar.
  [[-0.09, 0.07, 0.068], [-0.108, 0.034, 0.05], [-0.107, 0, 0.036], [-0.102, -0.03, 0.034]],
  [[-0.118, 0.036, -0.03], [-0.146, -0.014, -0.05], [-0.15, -0.05, -0.058], [-0.2, -0.066, -0.064]],
  [[-0.108, 0, -0.056], [-0.138, -0.06, -0.072], [-0.136, -0.1, -0.076], [-0.178, -0.13, -0.074]],
];
// Thinner ones between them.
const drift = [
  [[-0.02, 0.1, 0.112], [-0.062, 0.122, 0.108], [-0.1, 0.094, 0.07], [-0.134, 0.056, 0.02],
   [-0.178, 0.054, -0.03]],
  [[0, 0.14, 0.07], [-0.05, 0.172, 0.05], [-0.106, 0.142, 0], [-0.14, 0.1, -0.05], [-0.182, 0.106, -0.09]],
  [[-0.07, 0.07, 0.092], [-0.104, 0.05, 0.064], [-0.124, 0.02, 0.02], [-0.15, -0.006, -0.01],
   [-0.184, -0.004, -0.02]],
];
const forelocks = [
  [[0.014, 0.1, 0.108], [-0.028, 0.114, 0.124], [-0.064, 0.086, 0.118], [-0.084, 0.052, 0.104],
   [-0.098, 0.026, 0.1]],
  [[-0.004, 0.108, 0.104], [-0.046, 0.118, 0.114], [-0.086, 0.084, 0.098], [-0.104, 0.044, 0.082],
   [-0.124, 0.014, 0.084]],
  [[0.02, 0.092, 0.108], [-0.014, 0.1, 0.122], [-0.046, 0.082, 0.122], [-0.066, 0.056, 0.116]],
];
const loose = [
  [[[-0.088, 0.06, 0.078], [-0.11, 0.024, 0.07], [-0.106, -0.03, 0.068], [-0.096, -0.07, 0.076],
   [-0.104, -0.1, 0.09]], 0.009],
  [[[0.09, 0.05, 0.074], [0.112, 0.01, 0.066], [0.108, -0.04, 0.062], [0.12, -0.085, 0.07]], 0.008],
];
const his = (a) => {
  // The parting is a little to the left.
  const sided = (paths, wide, thick, options) =>
    [1, -1].flatMap((s, k) =>
      wisps(
        paths.map((path, i) =>
          path.map(([x, y, z], n) => [
            s * x + 0.026 * (1 - ease(0, 3, n)) * fade(0.02, 0.06, abs(x)),
            y + k * 0.014 * sin(i * 2.3 + n),
            z + k * 0.014 * cos(i * 1.7 + n),
          ]),
        ),
        wide,
        thick,
        options,
      ),
    );
  return {
    hair: [
      cap(
        a,
        [
          ball('', 0, 0.05, -0.04, 0.106, 0.106, 0.126),
          ball('', 0, -0.04, -0.07, 0.08, 0.09, 0.064, { k: 0.06 }),
        ],
        { strands: 'lion-hair', cols: 14, ripple: 0.001 },
      ),
      // Three layers down the back, each shorter than the one under it.
      ...curtain(
        9,
        1.7,
        2 * PI - 1.7,
        [[0.06, 0.15], [0.122, 0.1], [0.142, 0.01], [0.132, -0.08], [0.136, -0.13], [0.166, -0.172]],
        0.04,
        0.024,
        { ragged: 0.03 },
      ),
      ...curtain(
        7,
        1.95,
        2 * PI - 1.95,
        [[0.05, 0.17], [0.13, 0.12], [0.154, 0.04], [0.15, -0.045], [0.172, -0.1]],
        0.033,
        0.024,
        { first: 3, ragged: 0.03 },
      ),
      ...curtain(
        5,
        2.2,
        2 * PI - 2.2,
        [[0.03, 0.186], [0.116, 0.15], [0.156, 0.086], [0.164, 0.016], [0.186, -0.036]],
        0.034,
        0.024,
        { first: 6, ragged: 0.03 },
      ),
      ...sided(swept, 0.034, 0.028),
      ...sided(drift, 0.019, 0.016, { first: 1, steps: 1 }),
      ...wisps(across, 0.034, 0.028, { first: 2 }),
      ...sided(nape, 0.022, 0.018, { first: 1, steps: 1 }),
      // They fall forward over one temple, and a few strands have come loose beside the jaw.
      ...wisps(forelocks, 0.02, 0.014, { first: 5 }),
      ...loose.map(([path, wide]) =>
        lock(path, wide, wide * 0.6, {
          strands: 'lion-hair',
          sides: 3,
          steps: 2,
          shape: flick,
          span: [0.02, 0.24],
        }),
      ),
    ],
    gold: [],
    rich: 0x64503f,
  };
};
// Where the braid runs, from the back of the head down over the shoulders.
const braid = [
  [0, 0.052, -0.158], [0, 0.05, -0.2], [0, 0.012, -0.234], [0, -0.06, -0.242],
  [0.004, -0.14, -0.234], [0.008, -0.23, -0.22], [0.012, -0.32, -0.206], [0.014, -0.42, -0.194],
];
const links = (n, wide) => {
  const way = curve(braid, 4),
    at = (t) => {
      const k = min(t, 0.9999) * (way.length - 1),
        i = floor(k);
      return mix(way[i], way[i + 1], k - i);
    };
  // Every link swells and dips under the one above it.
  return Array.from({ length: n }, (_, i) =>
    cord(
      [-0.12, 0.3, 0.7, 1].map((k) => at(max(0, i + k) / n)),
      (t) => {
        const [swell] = look([[0, 0.66], [0.33, 1.06], [0.67, 1], [1, 0.6]], t),
          r = wide * swell * (1 - (0.4 * (i + t)) / n);
        return [r, r * 0.8];
      },
      { sides: 8, up: [0, 0.3, -1], region: cell('lion-braid'), caps: false },
    ),
  );
};
// Women wear it long: swept over from the parting and loose around the face. What lies behind the ears is
// gathered into a heavy braid that is bound with gold, over shorter hair that falls to the collar.
const falling = [
  [[-0.04, 0.122, 0.088], [0.016, 0.152, 0.116], [0.07, 0.126, 0.114], [0.102, 0.066, 0.088],
   [0.106, -0.01, 0.076], [0.102, -0.08, 0.084], [0.12, -0.15, 0.106]],
  [[-0.042, 0.134, 0.07], [0.02, 0.166, 0.09], [0.088, 0.134, 0.08], [0.12, 0.05, 0.052],
   [0.116, -0.04, 0.044], [0.112, -0.12, 0.056], [0.136, -0.19, 0.074]],
  [[-0.038, 0.144, 0.044], [0.03, 0.176, 0.054], [0.104, 0.14, 0.038], [0.13, 0.04, 0.014],
   [0.122, -0.06, 0.008], [0.12, -0.13, 0.024], [0.146, -0.18, 0.04]],
  [[-0.034, 0.152, 0.014], [0.042, 0.178, 0.014], [0.112, 0.13, -0.02], [0.132, 0.03, -0.036],
   [0.118, -0.07, -0.04], [0.136, -0.15, -0.034]],
  [[-0.044, 0.122, 0.088], [-0.074, 0.13, 0.1], [-0.098, 0.09, 0.092], [-0.11, 0.02, 0.07],
   [-0.106, -0.06, 0.07], [-0.12, -0.14, 0.096]],
  [[-0.044, 0.134, 0.066], [-0.086, 0.144, 0.07], [-0.122, 0.09, 0.05], [-0.126, 0, 0.032],
   [-0.116, -0.09, 0.04], [-0.136, -0.18, 0.062]],
  [[-0.04, 0.146, 0.036], [-0.096, 0.156, 0.034], [-0.134, 0.07, 0.006], [-0.13, -0.03, -0.006],
   [-0.118, -0.11, 0.004], [-0.146, -0.18, 0.02]],
  [[-0.034, 0.15, 0.008], [-0.1, 0.15, -0.024], [-0.132, 0.05, -0.05], [-0.118, -0.05, -0.06],
   [-0.134, -0.14, -0.052]],
];
const gathered = [
  [[0.012, 0.166, 0.02], [0.034, 0.172, -0.05], [0.036, 0.142, -0.112], [0.014, 0.084, -0.158]],
  [[0.05, 0.156, 0], [0.084, 0.142, -0.066], [0.07, 0.1, -0.126], [0.022, 0.062, -0.162]],
  [[0.096, 0.11, -0.01], [0.116, 0.08, -0.074], [0.086, 0.05, -0.128], [0.024, 0.044, -0.16]],
];
// A curl has slipped out over the brow, and another beside the cheek.
const curls = [
  [[-0.044, 0.126, 0.09], [-0.066, 0.108, 0.116], [-0.088, 0.062, 0.104], [-0.082, 0.01, 0.098],
   [-0.092, -0.03, 0.098]],
  [[-0.03, 0.124, 0.096], [0.014, 0.132, 0.122], [0.054, 0.104, 0.122], [0.08, 0.052, 0.104],
   [0.09, 0, 0.092], [0.084, -0.034, 0.096]],
];
const bound = (t) => 0.62 + 0.4 * sin(PI * min(1, t * 1.15));
const hers = (a) => ({
  hair: [
    cap(
      a,
      [
        ball('', 0, 0.056, -0.034, 0.107, 0.12, 0.126),
        ball('', 0, 0, -0.08, 0.08, 0.1, 0.066, { k: 0.05 }),
      ],
      { strands: 'lion-hair', ripple: 0.001 },
    ),
    ...curtain(
      9,
      1.8,
      2 * PI - 1.8,
      [[0.1, 0.05], [0.13, -0.01], [0.124, -0.08], [0.128, -0.14], [0.152, -0.186]],
      0.038,
      0.022,
      { first: 2, ragged: 0.03 },
    ),
    ...wisps(gathered.flatMap((path) => [path, path.map(([x, y, z]) => [-x, y, z])]), 0.034, 0.02, {
      shape: bound,
      steps: 1,
    }),
    ...wisps(falling, 0.031, 0.022, { first: 1 }),
    ...wisps(curls, 0.013, 0.01, { first: 2 }),
    ...links(8, 0.044),
    ...wisps(
      [
        [[0.014, -0.41, -0.196], [0.018, -0.48, -0.208], [0.034, -0.58, -0.2]],
        [[0.006, -0.41, -0.196], [-0.008, -0.48, -0.204], [-0.014, -0.55, -0.188]],
      ],
      0.024,
      0.026,
    ),
  ],
  gold: [
    ring([0, 0.044, -0.196], [0, -0.3, -1], 0.044, 0.014),
    ring([0.014, -0.42, -0.194], [0, 1, -0.12], 0.032, 0.016),
  ],
  rich: 0x7c553e,
});
// ——— Quality ———
// However fine a piece is, it stays the armour of the painting: silver steel, royal blue and gold. Its
// quality is told by its stones, by the crests that grow from it, and by a thin line of enamel inside its
// borders.
const enamels = { verdant: 0x5fae4e, sapphire: 0x4a86dc, amethyst: 0x9a5cdc };
// The blue-grey of quilted padding.
const padding = 0x6d666c;
const enamel = (trim) => enamels[trim] ?? 0x5a3520;
// What the functions below are given. `crest(slot)` paints whatever only fine gear has.
const noble = (fit) => {
  const { kit, trim } = fit;
  kit.alloy = stuff.steel;
  return {
    ...fit,
    rich: () => paint('armour'),
    dress: () => paint('dress'),
    crest: (slot) => paint('armour', trim(slot)),
    enamel: (slot) => enamel(trim(slot)),
  };
};

// The top of a bracer is closed with quilted leather, so that nobody looks down a hollow tube when the elbow
// is bent. `edge(u)` says where the bracer begins, `lift` how far it stands off the arm there.
const padded = (armAt, edge, lift) =>
  weave(1, 12, (v, u) => ({
    p: armAt(edge(u) + 0.004 + 0.03 * v, u, lerp(lift, -0.006, v)),
    t: within(cell('lion-hose'), u, 0.4 + 0.1 * v),
    s: 1.5 - 0.7 * v,
  }));

// ——— The warrior ———
const half = (u) => abs(u - 0.5) * 2;
const onArch = (u) => look(arches, half(u))[0];
const onSeam = (u) => look(seam, half(u))[0];
const star = [
  [241, 144],
  [260, 164],
  [287, 179],
  [263, 194],
  [255, 214],
  [248, 240],
  [240, 214],
  [231, 195],
  [199, 179],
  [223, 162],
];
// The star of the painting with its stone, leaning back with the chest or lying on the belt.
function brooch(fit, big, [low, middle, high] = [0.33, 0.235, 0.14], lift = 0.05) {
  const { kit, a, piece, put, rich, trunkAt } = fit;
  const { gold, stone } = piece('star' + [big, middle, lift], () => {
    const size = px * (a.crown / 2.27) * big,
      [under, over] = [trunkAt(low, 0.5, lift), trunkAt(high, 0.5, lift - 0.005)],
      lean = Math.atan2(over[2] - under[2], over[1] - under[1]),
      seat = trunkAt(middle, 0.5, lift + 0.002);
    const set = (list, [x, y], deep, region, bevel, dome) =>
      plaque(
        list.map(([a, b]) => [(a - x) * size, (y - b) * size]),
        deep,
        { bevel, dome, region },
      )
        .rotateX(lean)
        .translate(...seat);
    return {
      gold: set(star, [246, 178], 0.022, cell('lion-star'), 0.2, 0.012),
      stone: set(
        [[246, 160], [260, 174], [247, 191], [231, 174]],
        [246, 178],
        0.05,
        cell('lion-gem'),
        0.4,
        0.008,
      ),
    };
  });
  put(gold, kit.alloy, rich(0));
  put(stone, kit.stone, paint('gem'));
}
// Fine armour grows blades of gold, in the shape of the mane, and stones to match the one in the star. These
// are the same on plate, leather and cloth.
const blades = (list, region = 'lion-flame') =>
  list.map(([root, tip, wide, up]) => quill(root, tip, wide, unit(up), cell(region), 0.36));
// Small wings behind the ankle.
function wings({ kit, grade, piece, pair, crest, legAt }, lift) {
  const rank = grade[1];
  if (rank < 2) return;
  const plumes = piece('wings' + [lift, rank], () =>
    blades(
      [0, 1, 2].slice(0, rank).map((i) => [
        legAt(1.86 - 0.02 * i, 0.5 + 0.03 * i, lift),
        add(legAt(1.62 - 0.11 * i, 0.62 + 0.035 * i, lift), [0.05, 0, -0.07 + 0.01 * i]),
        0.034 - 0.003 * i,
        [1, 0.1, 0.4],
      ]),
    ),
  );
  pair(plumes, kit.alloy, crest(1), 'leg');
}
// Blades that sweep back over the elbow.
function fins({ kit, grade, piece, pair, crest, armAt }, lift) {
  const rank = grade[6];
  if (rank < 2) return;
  const plumes = piece('fins' + [lift, rank], () =>
    blades(
      [0, 1, 2].slice(0, rank).map((i) => [
        armAt(1.4 + 0.13 * i, 0.52, lift * (0.7 - 0.12 * i)),
        add(armAt(1.02 + 0.16 * i, 0.55, lift + 0.05), [0.02, 0.02, -0.05]),
        0.032 - 0.003 * i,
        [0.6, 0.2, 1],
      ]),
    ),
  );
  pair(plumes, kit.alloy, crest(6), 'arm');
}
// The breast swells to either side of the star, and once more in the middle to carry it.
const dome = (u) => max(fade(0, 0.12, half(u)), ease(0.06, 0.22, half(u)) * fade(0.34, 0.52, half(u)));
// Half the width and the height of a boot at shares of its length from the ankle, and half a cross section of
// it from the welt up.
const boot = [
  [-0.315, 0.1, 0.4], [-0.31, 0.62, 0.55], [-0.26, 0.86, 1], [-0.1, 0.92, 1.28], [0.1, 0.96, 1.12],
  [0.24, 1.04, 0.92],
  [0.4, 1.08, 0.85], [0.54, 1.08, 0.86], [0.64, 0.96, 0.76], [0.715, 0.72, 0.57], [0.755, 0.4, 0.38],
  [0.765, 0, 0.32],
];
const girdle = [[0.94, 0], [1.02, 0.22], [0.98, 0.55], [0.66, 0.9], [0, 1]];
// A soldier's boot: a leather heel and a stitched toe cap, for plates to lie between, and a sole that is
// thick under the ball of the foot and hollow under the arch.
function sturdy(a, bulk, thick, tall = 1) {
  const [ax, , az] = a.joints.foot,
    [half, long] = a.girth.foot,
    edge = [
      [-0.33, 0, 0], [-0.325, 0.6, 0], [-0.25, 0.95, 0], [-0.1, 0.95, 0], [-0.07, 0.94, 0.7],
      [0.08, 0.98, 0.7],
      [0.16, 1.05, 0], [0.4, 1.14, 0], [0.55, 1.13, 0], [0.68, 0.9, 0], [0.76, 0.5, 0], [0.785, 0, 0],
    ],
    round = [...edge.map(([s, w, up]) => [s, -w, up]), ...edge.slice(1, -1).reverse(), edge[0]];
  const place = ([s, w], k, y) => {
    const [x, z] = [w * k * half * bulk, (0.22 + (s - 0.22) * k) * long];
    return [ax + sin(0.2) * z + cos(0.2) * x, y, az + cos(0.2) * z - sin(0.2) * x];
  };
  const ring = [...girdle.map(([x, y]) => [-x, y]), ...girdle.slice(0, -1).reverse()];
  const upper = (stations, name) =>
    loft(
      stations.map((s) => {
        const [wide, high] = look(boot, s),
          rise = high * 0.94 * tall * a.joints.foot[1] - thick;
        return ring.map(([x, y]) => place([s, x * wide], 1, thick + y * rise));
      }),
      {
        closed: false,
        sharp: () => false,
        t: (r, c) =>
          within(
            cell(name),
            r === stations.length - 1 ? 1 : (stations[r] - stations[0]) / (stations.at(-1) - stations[0]),
            c / (ring.length - 1),
          ),
      },
    );
  const rows = [
    [0.8, 1.14, 0.1, 0.9], [1, 1.14, 0.12, 1.15], [1.05, 0.8, 0.34, 1.25], [1.03, 0, 0.9, 0.9],
  ];
  const foot = (up) => max(0.003, thick * up * 0.62);
  const rim = loft(
    rows.map(([k, high]) => round.map((at) => place(at, k, max(foot(at[2]), thick * high)))),
    { t: (r, c) => within(cell('lion-tread'), c / (round.length - 1), rows[r][2]), s: (r) => rows[r][3] },
  );
  // The underside lies flat from one side to the other, and steps up where the heel ends.
  const under = loft(
    edge.map(([s, w, up]) => [1, -1].map((k) => place([s, k * w], 1.03, foot(up)))),
    {
      closed: false,
      t: (r, c) => within(cell('lion-sole'), (edge[r][0] - edge[0][0]) / (edge.at(-1)[0] - edge[0][0]), c),
      s: () => 1.2,
    },
  );
  return { upper, sole: [rim, under] };
}
// The plainer boot of the others, all of leather.
const laced = (...measures) => {
  const { upper, sole } = sturdy(...measures);
  return {
    shoe: upper([-0.315, -0.31, -0.26, -0.1, 0.1, 0.26, 0.4, 0.56, 0.65, 0.715, 0.75, 0.757], 'lion-boot'),
    sole,
  };
};
const champion = {
  trunk(fit) {
    const { p, kit, a, weights, piece, put, rich, enamel, trunkAt } = fit;
    const body = piece('cuirass', () =>
      bodice(
        a,
        [
          { v: 0, lift: 0.024 },
          { v: 0.05, lift: 0.028 },
          { v: 0.1, lift: 0.032 },
          { v: 0.15, lift: (u) => 0.036 + 0.008 * dome(u) },
          { v: (u) => 0.2 - 0.02 * half(u), lift: (u) => 0.038 + 0.014 * dome(u) },
          { v: (u) => onSeam(u) - 0.022, lift: (u) => 0.044 + 0.012 * dome(u) },
          { v: onSeam, lift: (u) => 0.046 + 0.008 * dome(u), tone: 1.1 },
          { v: (u) => onSeam(u) + 0.006, lift: 0.034, tone: 0.6 },
          { v: (u) => lerp(onSeam(u), onArch(u), 0.45), lift: 0.04 },
          { v: (u) => onArch(u) - 0.03, lift: 0.05, tone: 1.1 },
          { v: onArch, lift: 0.05 },
          { v: (u) => onArch(u) + 0.008, lift: 0.014, tone: 0.5 },
          // The belly plate stands out from the leather at the flanks.
          { v: (u) => max(onArch(u) + 0.03, 0.47), lift: (u) => 0.012 + 0.016 * fade(0.2, 0.26, half(u)) },
          { v: 0.57, lift: (u) => 0.012 + 0.02 * fade(0.2, 0.26, half(u)) },
          { v: 0.63, lift: 0.012 },
          { v: 0.8, lift: 0.016 },
          { v: 1, lift: 0.02 },
          { v: 1.15, lift: -0.02 },
        ],
        24,
        cell('lion-cuirass'),
      ),
    );
    p.pin(weights.trunk);
    // Quilted padding shows wherever there is no plate.
    p.accent(padding);
    put(body, kit.alloy, rich(0));
    brooch(fit, 1.08);
    p.accent(enamel(0));
    const bands = piece('bands', () => [
      track(
        trunkAt,
        around(24).map((u) => [onArch(u) - 0.02, u]),
        0.05,
        0.05,
        0.014,
        { closed: true, whole: 1.8 },
      ),
      // The edge of the breastplate, from the armpits to the star.
      ...[1, -1].map((s) =>
        track(
          trunkAt,
          [0.05, 0.13, 0.23, 0.34, 0.46]
            .map((k) => [onSeam(0.5 + k / 2), 0.5 + (s * k) / 2])
            .sort((a, b) => a[1] - b[1]),
          0.046,
          0.026,
          0.012,
        ),
      ),
      // The raised chevron over the belly.
      track(
        trunkAt,
        [[0.572, 0.4], [0.532, 0.45], [0.49, 0.5], [0.532, 0.55], [0.572, 0.6]],
        0.03,
        0.046,
        0.016,
        { from: 0.2 },
      ),
    ]);
    for (const band of bands) put(band, kit.alloy, rich(0));
  },
  collar(fit) {
    const { p, kit, j, g, weights, piece, put, dress, trunkAt } = fit;
    outfit.lining(fit);
    // A tall collar edged with gold stands open at the throat.
    const high = piece('ruff', () =>
      cast(
        (s, u) => {
          const turn = lerp(0.36, 2 * PI - 0.36, u),
            open = max(0, cos(turn)) ** 2,
            low = trunkAt(0.04, turn / (2 * PI) + 0.5, 0.03),
            r = g.neck * (1.5 + 0.34 * open),
            top = [r * sin(turn) * 1.12, j.neck[1] + 0.115 - 0.05 * open, j.neck[2] + 0.004 + r * cos(turn)];
          // It bellies out over the padding inside it.
          return add(mix(top, low, s), [sin(turn), 1.2, cos(turn)], 0.02 * sin(PI * s));
        },
        {
          rows: [0, 0.45, 0.75, 1],
          cols: [0, 0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88, 1],
          lip: 0.01,
          band: [0.24, 0.045, 0, 0.045],
          thick: 0.014,
          region: cell('lion-collar'),
          shut: ['bottom'],
        },
      ),
    );
    p.pin(weights.trunk);
    put(high, garb[kit.job].throat, dress(0));
  },
  trousers({ p, kit, a, piece, pair, dress }) {
    const legs = piece('hose' + kit.style, () =>
      legging(
        a,
        [-0.12, 0.08, 0.36, 0.62, 0.84, 1, 1.24].map((v) => ({ v, lift: 0.01 + 0.012 * sin(v * 2.6) ** 2 })),
        kit.style === 'plate' ? 8 : 12,
        cell('lion-hose'),
      ),
    );
    p.accent(stuff.hide);
    pair(legs, kit.style === 'plate' ? stuff.hide : 0x5f5142, dress(7), 'leg');
  },
  boots(fit) {
    const { p, kit, a, piece, pair, rich, dress, enamel, legAt, j } = fit;
    const parts = piece('boots', () => {
      const wrap = cell('lion-greave'),
        plate = { ...wrap, w: wrap.w * 0.53 },
        calf = { ...wrap, x: wrap.x + wrap.w * 0.55, w: wrap.w * 0.44 };
      const shaft = weave(3, 10, (v, k) => {
        const u = 0.48 + 0.54 * k;
        const [lift] = look([[0, 0.022], [0.34, 0.034], [0.8, 0.006], [1, 0.022]], v);
        return { p: legAt(lerp(1.08, 1.96, v), u, lift), t: within(calf, abs(2 * k - 1), v) };
      });
      // The greave: tall at both sides of the knee, drawn in above the ankle and flared over the foot.
      const greave = cast(
        (s, u) => {
          const k = abs(2 * u - 1);
          return legAt(
            lerp(1.2 - 0.09 * k, 1.8 + 0.15 * k, s),
            lerp(-0.045, 0.545, u),
            // It swells with the calf, pinches above the ankle and flares over the foot.
            look([[0, 0.05], [0.22, 0.062], [0.5, 0.044], [0.8, 0.014], [0.9, 0.024], [1, 0.05]], s)[0] +
              0.028 * (1 - k) ** 1.5,
          );
        },
        {
          rows: [0, 0.2, 0.4, 0.62, 1],
          cols: [0, 0.16, 0.34, 0.5, 0.66, 0.84, 1],
          lip: 0.012,
          band: [0, 0, 0.15, 0],
          thick: 0.024,
          region: plate,
        },
      );
      const knee = cast(
        (s, u) => {
          const [wide, lift] = look(
              [
                [0, 0.05, 0.05],
                [0.38, 1, 0.052],
                [0.76, 0.62, 0.05],
                [1, 0.06, 0.056],
              ],
              s,
            ),
            c = 2 * u - 1;
          return legAt(
            lerp(0.66, 1.26, s),
            0.25 + 0.225 * c * wide,
            lift + 0.05 * (1 - abs(c)) * min(1, wide * 1.4),
          );
        },
        {
          rows: [0, 0.2, 0.38, 0.57, 0.76, 1],
          cols: [0, 0.2, 0.5, 0.8, 1],
          thick: 0.03,
          region: cell('lion-knee'),
          turned: true,
        },
      );
      // A chevron of gold beneath the knee.
      const chevron = cast(
        (s, u) => {
          const k = abs(2 * u - 1);
          return legAt(1.29 - 0.2 * k + 0.085 * s, lerp(0.05, 0.45, u), 0.048 + 0.016 * (1 - k));
        },
        {
          rows: [0, 1],
          cols: [0, 0.25, 0.5, 0.75, 1],
          thick: 0.026,
          region: cell('lion-chevron'),
          turned: true,
        },
      );
      const { upper, sole } = sturdy(a, 1.04, 0.056),
        heel = upper([-0.315, -0.31, -0.26, -0.1, 0.06], 'lion-heel'),
        toe = upper([0.37, 0.54, 0.64, 0.715, 0.755, 0.765], 'lion-toe');
      // Three broad lames step down over the instep, each from beneath the one above it, and leave the toe
      // cap free.
      const [half, long] = a.girth.foot,
        [ax, ay, az] = j.foot,
        [ahead, side] = [
          [sin(0.2), cos(0.2)],
          [cos(0.2), -sin(0.2)],
        ];
      const laces = [0, 1, 2].map((i) =>
        cast(
          (s, u) => {
            const c = 2 * u - 1,
              turn = c * PI * 0.47,
              // They sweep back along the sides of the foot, their lower edges further still.
              t = 0.03 + 0.16 * i + 0.225 * s - (0.05 + 0.1 * s) * abs(c) ** 2.2,
              [wide, high] = look(boot, t),
              lift = 0.007 + (0.014 - 0.004 * i) * s + (i ? 0 : 0.03 * (1 - s) ** 2);
            const x = Math.sign(turn) * abs(sin(turn)) ** 0.8 * (half * 1.04 * wide + lift),
              top = 0.05 + (high * 0.94 * ay - 0.05 + lift) * cos(turn) ** 0.62 + 0.012 * (1 - abs(c)) ** 2;
            return [ax + ahead[0] * t * long + side[0] * x, top, az + ahead[1] * t * long + side[1] * x];
          },
          {
            rows: [0, 0.55, 1],
            cols: [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1],
            thick: 0.014,
            region: cell('lion-lace'),
            shut: ['top'],
          },
        ),
      );
      return { shaft, greave, knee, chevron, heel, toe, sole, laces };
    });
    p.accent(stuff.hide);
    pair(parts.shaft, kit.alloy, rich(1), 'leg');
    pair([parts.heel, parts.toe, ...parts.sole], stuff.leather, dress(1), 'leg');
    p.accent(enamel(1));
    pair([parts.greave, ...parts.laces], kit.alloy, rich(1), 'leg');
    pair(parts.chevron, kit.alloy, rich(1), bones.shin.map((b) => [b, 1]));
    pair(parts.knee, kit.alloy, rich(1), bones.leg.map((leg, k) => [leg, 0.45, bones.shin[k], 0.55]));
    wings(fit, 0.05);
  },
  sleeves({ p, kit, a, piece, pair, dress, rich, enamel, armAt }) {
    const { arm, bands } = piece('sleeves', () => ({
      arm: sleeve(
        a,
        [-0.7, -0.2, 0.1, 0.36, 0.62, 0.86, 1, 1.15, 1.4].map(
          (v) => ({ v, lift: v < -0.5 ? -0.03 : v < -0.1 ? 0 : 0.012 }),
        ),
        10,
        cell('lion-sleeve'),
      ),
      // A whole band.
      bands: [
        cast((s, u) => armAt(lerp(0.54, 0.76, s), u, 0.028 + 0.01 * s), {
          rows: [0, 1],
          cols: around(10),
          lip: 0.01,
          band: [0.28, 0, 0.28, 0],
          thick: 0.02,
          region: cell('lion-band'),
          shut: ['left', 'right'],
        }),
        // Another covers the outside of the arm above it.
        ...[0.36].map((v) =>
          cast((s, u) => armAt(lerp(v, v + 0.23, s), lerp(0.14, 0.86, u), 0.036 + 0.012 * s), {
            rows: [0, 1],
            cols: around(6),
            thick: 0.02,
            region: cell('lion-band'),
          }),
        ),
      ],
    }));
    p.accent(padding);
    pair(arm, garb[kit.job].cloth, dress(0), 'arm');
    p.accent(enamel(0));
    pair(bands, kit.alloy, rich(0), 'arm');
  },
  bracers(fit) {
    const { p, kit, piece, pair, rich, enamel, armAt } = fit;
    const outer = (u) => max(0, -cos(u * 2 * PI));
    const edge = (u) => 1.16 - 0.2 * outer(u) ** 1.5;
    const shell = piece('bracers', () =>
      cast(
        (s, u) =>
          armAt(
            lerp(edge(u), 1.93 - 0.04 * outer(u), s),
            u,
            look([[0, 0.07], [0.22, 0.056], [0.48, 0.042], [0.78, 0.024], [0.86, 0.026], [1, 0.044]], s)[0] +
              0.03 * outer(u) ** 4 * fade(0.1, 0.62, s),
          ),
        {
          rows: [0, 0.24, 0.42, 0.7, 1],
          cols: around(12),
          lip: 0.01,
          band: [0.1, 0, 0.14, 0],
          thick: 0.03,
          region: cell('lion-bracer'),
          shut: ['left', 'right'],
        },
      ),
    );
    p.accent(enamel(6));
    pair(shell, kit.alloy, rich(6), 'arm');
    const { spike, seals } = piece('elbow', () => ({
      // A pointed plate with a spine stands over the elbow.
      spike: cast(
        (s, u) => {
          const c = 2 * u - 1,
            wide = look(kneeWidths, s)[0];
          return armAt(
            lerp(0.88, 1.47, s),
            0.5 + 0.125 * c * wide,
            lerp(0.112, 0.056, s) + 0.044 * (1 - abs(c)) * min(1, wide * 1.6),
          );
        },
        {
          rows: [0, 0.2, 0.38, 0.57, 0.76, 1],
          cols: [0, 0.2, 0.5, 0.8, 1],
          thick: 0.03,
          region: cell('lion-knee'),
        },
      ),
      // The cuff is closed around the wrist by a ring of leather.
      seals: [
        weave(1, 12, (v, u) => ({
          p: armAt(1.94 - 0.03 * v, u, lerp(0.03, -0.004, v)),
          t: within(cell('lion-hose'), u, 0.4 + 0.1 * v),
          s: 0.6 - 0.3 * v,
        })),
        padded(armAt, edge, 0.072),
      ],
    }));
    pair(spike, kit.alloy, rich(6), bones.fore.map((b) => [b, 1]));
    pair(seals, stuff.hide, paint('dress'), 'arm');
    fins(fit, 0.07);
  },
  hands(fit) {
    const { p, kit, a, piece, put, pair, dress, rich } = fit;
    const { fists, guards } = piece('gloves', () => {
      const { at } = handFrame(a);
      // Around the back of the hand: `turn` 0 faces outward, and `d` runs from the wrist to the knuckles.
      const back = (turn, d, lift) => {
        const [wide, deep] = look(
            [[-0.06, 0.044, 0.042], [0.015, 0.054, 0.043], [0.06, 0.068, 0.043], [0.12, 0.066, 0.038]],
            d,
          ),
          power = (n) => Math.sign(n) * abs(n) ** 0.72;
        return at([power(cos(turn)) * (deep + lift), d, power(sin(turn)) * (wide + lift)]);
      };
      // Three plates, each from beneath the one before it: over the wrist, the back of the hand and the
      // knuckles.
      const plate = (from, to, reach, lift, point = 0) =>
        cast(
          (s, u) => {
            const c = 2 * u - 1;
            return back(-c * reach, lerp(from, to + point * (1 - abs(c)), s), lift + 0.008 * s);
          },
          {
            rows: [0, 1],
            cols: [0, 0.2, 0.4, 0.6, 0.8, 1],
            thick: 0.014,
            region: cell('lion-hand'),
            shut: ['top'],
          },
        );
      return {
        fists: [1, 0.34].map((curl) => hand(a, curl, cell('lion-glove'), { bulk: 1.16, knuckles: true })),
        guards: [
          plate(-0.06, 0.024, 1.75, 0.012),
          plate(0.006, 0.088, 1.35, 0.01, 0.014),
          ...[0.049, 0.0165, -0.0165, -0.048].map((f, i) =>
            cast(
              (s, u) => {
                const c = 2 * u - 1;
                return at([
                  0.044 - 0.044 * s * s - 0.012 * c * c,
                  0.088 + 0.046 * sin(1.45 * s) - 0.004 * i * s,
                  f * 1.1 - 0.0165 * c,
                ]);
              },
              {
                rows: [0, 0.5, 1],
                cols: [0, 0.5, 1],
                thick: 0.01,
                region: cell('lion-knuckle'),
                shut: ['top'],
              },
            ),
          ),
        ],
      };
    });
    p.accent(kit.skin);
    for (const k of [0, 1]) {
      p.pin([bones.hand[k], 1]);
      // The weapon hand is always closed.
      for (const part of fists[k === 0 && kit.armed ? 0 : 1])
        put(k ? part : reflect(part), kit.style === 'plate' ? stuff.hide : stuff.leather, dress(6));
    }
    if (kit.style === 'plate') pair(guards, kit.alloy, rich(6), bones.hand.map((b) => [b, 1]));
  },
  tabard({ p, kit, a, g, hip, top, hw, hd, hz, piece, put }) {
    const half = (t) => lerp(0.68, 0.77, t) * hw,
      long = 0.74 * (hip / 1.16);
    const falls = [1, 0.9].map((share, back) => (t) => {
      const y = top - long * share * t,
        s = back ? -1 : 1;
      const out = max(
        lerp(hd + 0.04, hd + 0.13 + g.thigh * 0.3, ease(0, 0.34, t)),
        s * a.torso.leave([0, max(y, hip), hz], [0, 0, s], 0.05 + 0.03 * ease(0.1, 0.3, t)),
      );
      return [y, hz + s * out];
    });
    const flaps = piece('tabard', () =>
      falls.map((fall, back) =>
        // Behind, it is mostly hidden by the cloak.
        panel(back ? 6 : 10, back ? 4 : 8, cell('lion-tabard'), (u, v) => {
          const s = back ? -1 : 1,
            [y, z] = fall(v),
            wave = 0.35 * sin(u * 7) + 0.65 * cos(u * 4.4);
          return [
            s * u * half(v),
            y + 0.13 * abs(u) * ease(0.72, 1, v),
            z + s * (0.016 * v * wave - 0.03 * u * u),
            1 - 0.1 * v + 0.14 * v * wave,
          ];
        }),
      ),
    );
    kit.hung = pattern(a, { flaps: falls, wide: half(0.6), cop: 0.09, plate: 0.04 });
    flaps.forEach((flap, back) => {
      const low = falls[back](1)[0];
      p.pin((x, y) => bind(flapPins((top - y) / (top - low), back)));
      // The lion stays golden, however fine the rest is.
      put(flap, garb[kit.job].cloth, paint('dress'));
    });
  },
  hips({ p, kit, j, g, hip, top, hw, hd, hz, piece, pair, rich, dress, enamel, legAt }) {
    const steel = kit.style === 'plate';
    const { lames, thigh } = piece('lames' + kit.style, () => ({
      // Three lames, each flaring over the one below it. The painting shows them from the front edge to the
      // side. The first follows the hips and the others the leg.
      lames: [0, 1, 2].map((i) =>
        cast(
          (s, u) => {
            const k = 1 - abs(2 * u - 1);
            // Every lower edge falls steeply from the front to the side.
            if (i) return legAt(
              [0, -0.08, 0.1][i] + (0.17 + 0.3 * k) * s,
              lerp(0.17 + 0.03 * s, 0.8, u),
              0.082 - 0.016 * i + 0.028 * s,
            );
            const turn = lerp(0.3 + 0.1 * s, 2.8, u),
              y = lerp(top + 0.02, j.leg[1] + 0.02 - 0.15 * k, s),
              flare = 0.03 + 0.024 * s;
            return [
              sin(turn) * (lerp(hw, j.leg[0] + g.thigh * 1.12, s) + flare),
              y,
              hz + cos(turn) * (lerp(hd, g.thigh * 1.3, s) + flare),
            ];
          },
          {
            rows: [0, 1],
            cols: [0, 0.18, 0.34, 0.5, 0.66, 0.82, 1],
            lip: 0.01,
            band: [0, 0.07, 0.24, 0.07],
            thick: 0.016,
            region: cell(steel ? 'lion-lame-' + i : 'lion-hide'),
            fold: steel ? (u) => 1 - abs(2 * u - 1) : (u) => u,
            shut: ['top'],
          },
        ),
      ),
      thigh: cast(
        (s, u) => {
          const c = 2 * u - 1;
          return legAt(
            lerp(0.4, 0.68 + 0.12 * abs(c), s),
            0.295 + 0.205 * c,
            0.036 + 0.004 * s + 0.024 * s * (1 - abs(c)),
          );
        },
        {
          rows: [0, 0.5, 1],
          cols: [0, 0.25, 0.5, 0.75, 1],
          lip: 0.01,
          band: [0, 0, 0.2, 0],
          thick: 0.022,
          region: cell('lion-thigh'),
          turned: true,
          shut: ['top'],
        },
      ),
    }));
    const seat = [0, 1].map((k) => [bones.hips, 0.45, bones.leg[k], 0.55]);
    p.accent(enamel(7));
    if (steel) pair(thigh, kit.alloy, rich(7), 'leg');
    pair(
      steel ? lames : lames.slice(0, 2),
      steel ? kit.alloy : stuff.leather,
      steel ? rich(7) : dress(7),
      seat,
    );
  },
  belt({ p, kit, a, weights, piece, put, rich, dress, trunkAt }) {
    const parts = piece('belts', () => {
      const strap = (at, wide, lift) =>
        bodice(
          a,
          [
            [-0.5, 0.004],
            [-0.42, 1],
            [0.42, 1],
            [0.5, 0.004],
          ].map(([k, h]) => ({ v: (u) => at(u) + k * wide, lift: lift * h, paint: () => k + 0.5 })),
          24,
          cell('lion-belt'),
        );
      // The second one hangs lower on the shield side.
      const slant = (u) => 0.78 + 0.075 * sin((u - 0.5) * 2 * PI);
      const metal = (v, u, w, h, name, deep, lift = 0.04) =>
        mount(
          plaque([[-w, h], [w, h], [w, -h], [-w, -h]], deep, { bevel: 0.16, region: cell(name) }),
          trunkAt,
          v,
          u,
          lift,
        );
      return {
        straps: [strap(() => 0.665, 0.14, 0.046), strap(slant, 0.1, 0.074)],
        buckles: [
          metal(0.665, 0.5, 0.066, 0.062, 'lion-buckle', 0.022),
          metal(slant(0.585), 0.585, 0.05, 0.048, 'lion-buckle', 0.024, 0.07),
        ],
        bosses: [-1, 1].map((k) => metal(0.665, 0.5 + 0.125 * k, 0.052, 0.056, 'lion-boss', 0.026)),
      };
    });
    p.pin(weights.trunk);
    for (const part of parts.straps) put(part, stuff.leather, dress(0));
    for (const part of parts.buckles) put(part, stuff.leather, dress(0));
    for (const part of parts.bosses) put(part, kit.alloy, rich(0));
  },
  cloak({ p, kit, a, j, weights, hip, piece, put, dress }) {
    const cape = piece(kit.job ? 'cloak' : 'cape', () => {
      const [, nape] = j.cape,
        wide = j.arm[0],
        back = (x, y) => j.chest[2] - a.torso.leave([x, y, j.chest[2]], [0, 0, -1], 0.095),
        fall = [];
      return panel(10, 20, cell(kit.job ? 'lion-cloak' : 'lion-cape'), (u, v, r) => {
        // Five rolls of cloth, round on the outside, that grow toward the hem. The painted ones lie on them.
        const roll = abs(cos(u * PI * 2.5)) ** 0.7,
          deep = 0.014 + 0.105 * ease(0.15, 1, v),
          edge = ease(0.86, 1, abs(u)),
          // Two long tails, higher in the middle.
          hem = 0.12 + hip * (0.05 * cos(u * PI) ** 2 + 0.1 * ease(0.6, 1, abs(u))) - 0.022 * roll,
          y = lerp(nape + 0.015 - 0.05 * u * u, hem, v ** 0.92);
        fall[r] = min(fall[r - 1] ?? 1, back(0, max(y, hip)));
        // Its sides swing out and in again on their way down, and the last hand of cloth turns outward.
        const sway = 0.09 * sin(v * 7.2 + (u > 0 ? 0.5 : 0)) * v * u * u,
          x = -u * wide * (spreadOf(v) + sway) + 0.03 * u * edge,
          z =
            fall[r] - 0.02 - 0.15 * v ** 3 - 0.045 * ease(0.9, 1, v) + 0.12 * u * u * (1 - 0.5 * v) +
            0.09 * edge * ease(0.25, 1, v) - deep * roll;
        return [
          x,
          y,
          // Nowhere does it sink into the plates of the back.
          y > hip ? min(z, back(x, y)) : z,
          0.74 + 0.36 * roll * ease(0, 0.35, v) + 0.26 * (1 - ease(0, 0.35, v)),
        ];
      });
    });
    p.pin(weights.cape);
    p.accent(kit.lining);
    put(cape, kit.job === 3 ? stuff.blue : garb[kit.job].cloth, dress(9));
  },
  shoulderguards(fit) {
    const { p, enamel } = fit;
    outfit.shoulderguards({ ...fit, rich: fit.crest, kit: { ...fit.kit, lining: enamel(5) } });
    // For the weapons, which come last.
    p.accent(enamel(4));
  },
};

// ——— The hunter ———
const collared = (fit, wide = 0.045) => {
  const { p, weights, piece, put, dress, enamel, trunkAt } = fit;
  p.pin(weights.trunk);
  p.accent(enamel(0));
  put(
    piece('neckline' + wide, () =>
      track(trunkAt, around(20).map((u) => [0.07, u]), 0.026, wide, 0.014, { closed: true, whole: 0.9 }),
    ),
    stuff.gold,
    dress(0),
  );
};
const ranger = {
  ...champion,
  trunk(fit) {
    const { p, kit, a, weights, piece, put, dress, trunkAt } = fit;
    p.pin(weights.trunk);
    p.accent(garb[1].cloth);
    const body = piece('jerkin', () =>
      bodice(
        a,
        [
          [0, 0.02], [0.05, 0.024], [0.1, 0.026], [0.16, 0.028], [0.22, 0.03], [0.29, 0.03], [0.36, 0.028],
          [0.44, 0.024], [0.52, 0.02], [0.62, 0.016], [0.74, 0.018], [0.86, 0.02], [1, 0.02], [1.15, -0.02],
        ].map(([v, lift]) => ({ v, lift })),
        24,
        cell('lion-jerkin'),
      ),
    );
    put(body, stuff.leather, dress(0));
    collared(fit);
    // The strap of the quiver, held at the breast by the star of the realm.
    const strap = piece('baldric', () =>
      track(
        trunkAt,
        [
          [0, 0.3], [0.09, 0.36], [0.17, 0.43], [0.26, 0.5], [0.37, 0.57], [0.48, 0.63], [0.57, 0.71],
          [0.6, 0.8], [0.52, 0.9], [0.38, 1], [0.22, 1.1], [0.08, 1.2], [0, 1.3],
        ],
        0.036,
        0.085,
        0.016,
        { closed: true, region: cell('lion-belt'), whole: 1.6 },
      ),
    );
    put(strap, stuff.leather, dress(0));
    brooch(fit, 0.86, [0.36, 0.265, 0.17], 0.056);
  },
  boots(fit) {
    const { p, a, piece, pair, dress, legAt } = fit;
    const top = (u) => 1.16 - 0.4 * max(0, cos(2 * PI * (u - 0.25))) ** 2.4;
    const parts = piece('high boots', () => ({
      shaft: cast(
        (s, u) => legAt(lerp(1.14, 1.94, s), u, look([[0, 0.046], [0.4, 0.028], [1, 0.036]], s)[0]),
        {
          rows: [0, 0.4, 1],
          cols: around(12),
          lip: 0.01,
          band: [0, 0, 0.12, 0],
          thick: 0.03,
          region: cell('lion-shaft'),
          shut: ['left', 'right', 'top'],
        },
      ),
      // Their tops are folded over and rise to a point in front of the knee.
      cuff: cast((s, u) => legAt(lerp(1.26, top(1 - u), s), 1 - u, 0.05 + 0.012 * s), {
        rows: [0, 0.5, 1],
        cols: around(14),
        lip: 0.01,
        band: [0, 0, 0.2, 0],
        thick: 0.03,
        region: cell('lion-hide'),
        shut: ['left', 'right'],
      }),
      ...laced(a, 1.02, 0.05),
    }));
    p.accent(stuff.hide);
    pair(Object.values(parts).flat(), stuff.leather, dress(1), 'leg');
    wings(fit, 0.045);
  },
  bracers(fit) {
    const { p, piece, pair, dress, armAt } = fit;
    const outer = (u) => max(0, -cos(u * 2 * PI));
    const edge = (u) => 1.16 - 0.18 * outer(u) ** 1.5;
    const { shell, seal } = piece('vambraces', () => ({
      shell: cast(
        (s, u) =>
          armAt(
            lerp(edge(u), 1.93 - 0.04 * outer(u), s),
            u,
            look([[0, 0.058], [0.22, 0.044], [0.5, 0.032], [0.8, 0.03], [1, 0.042]], s)[0],
          ),
        {
          rows: [0, 0.35, 0.65, 1],
          cols: around(12),
          lip: 0.01,
          band: [0.12, 0, 0.12, 0],
          thick: 0.026,
          region: cell('lion-shaft'),
          shut: ['left', 'right'],
        },
      ),
      seal: padded(armAt, edge, 0.06),
    }));
    p.accent(stuff.hide);
    pair(shell, stuff.leather, dress(6), 'arm');
    pair(seal, stuff.hide, dress(6), 'arm');
    fins(fit, 0.055);
  },
  quiver({ p, a, j, rib, hip, piece, put, dress, enamel }) {
    const { hull, rims, vanes } = piece('arrow case', () => {
      const size = hip / 1.16,
        from = [0, rib - 0.02, j.chest[2]],
        behind = from[2] - a.torso.leave(from, [0, 0, -1], 0.03);
      const set = (part) =>
        part
          .scale(size, size, size)
          .rotateZ(-0.52)
          .rotateX(-0.12)
          .translate(-j.arm[0] * 0.18, rib - 0.2 * size, behind - 0.1 * size);
      const about = (y, r) => (u) => [r * sin(u * 2 * PI), y, r * cos(u * 2 * PI)];
      const band = (y, r, wide) =>
        ribbon(
          around(8).map(about(y, r)),
          around(8).map(about(0, 1)),
          wide,
          0.012,
          { closed: true, whole: 0.8 },
        );
      const shafts = [
        [-0.04, 0.02, 0.14],
        [0.034, 0.036, 0.19],
        [0.01, -0.042, 0.11],
        [0.052, -0.02, 0.15],
        [-0.02, -0.01, 0.2],
      ];
      return {
        hull: set(
          cast((s, u) => about(lerp(0.48, -0.08, s), lerp(0.09, 0.062, s))(u), {
            rows: [0, 0.5, 1],
            cols: around(10),
            thick: 0.02,
            region: cell('lion-shaft'),
            shut: ['left', 'right'],
          }),
        ),
        rims: [band(0.45, 0.092, 0.05), band(-0.05, 0.066, 0.05)].map(set),
        vanes: shafts.flatMap(([x, z, y]) =>
          [0, 1].map((n) =>
            set(
              blade(
                [[-0.12, 0.003, 0.003], [-0.05, 0.026, 0.003], [0.06, 0.03, 0.003], [0.11, 0.004, 0.003]],
                cell('lion-feather'),
              )
                .rotateY(n * 1.57 + x * 9)
                .translate(x, 0.46 + y, z),
            ),
          ),
        ),
      };
    });
    p.pin([bones.chest, 1]);
    p.accent(enamel(4));
    put(hull, stuff.leather, dress(4));
    for (const rim of rims) put(rim, stuff.gold, dress(4));
    vanes.forEach((vane, i) => put(vane, i % 4 < 2 ? 0xe2d4b8 : garb[1].cloth, dress(4)));
  },
};

// ——— Mages and clerics ———
const votary = {
  ...champion,
  trunk(fit) {
    const { p, kit, a, weights, piece, put, dress } = fit,
      { cloth, lining } = garb[kit.job];
    p.pin(weights.trunk);
    p.accent(lining);
    const body = piece('vest', () =>
      bodice(
        a,
        [0, 0.05, 0.1, 0.16, 0.22, 0.29, 0.36, 0.44, 0.52, 0.6, 0.68, 0.78].map((v) => ({
          v,
          lift: 0.022 + 0.008 * sin(PI * min(1, v * 2)),
        })),
        24,
        cell('lion-vest'),
      ),
    );
    put(body, cloth, dress(0));
    collared(fit, 0.055);
    brooch(fit, 1.0, [0.33, 0.235, 0.14], 0.046);
  },
  // Nothing shows between a robe and the boots beneath it.
  trousers() {},
  boots({ p, a, piece, pair, dress, legAt }) {
    const parts = piece('shoes', () => ({
      shaft: cast((s, u) => legAt(lerp(1.5, 1.96, s), u, 0.016 + 0.016 * s), {
        rows: [0, 1],
        cols: around(10),
        thick: 0,
        region: cell('lion-shaft'),
      }),
      // Low enough to stand under the hem of a robe.
      ...laced(a, 0.92, 0.036, 0.7),
    }));
    p.accent(stuff.hide);
    pair(Object.values(parts).flat(), stuff.leather, dress(1), 'leg');
  },
  sleeves({ p, kit, a, piece, pair, dress }) {
    const arm = piece('wide sleeves', () =>
      sleeve(
        a,
        // Its embroidered end lies over the top of the wide cuff. Within that it clings to the arm.
        [
          [-0.7, -0.03], [-0.3, -0.008], [0, 0.014], [0.24, 0.016], [0.5, 0.02], [0.74, 0.026], [0.93, 0.034],
          [0.94, 0.012], [1.25, -0.02],
        ].map(([v, lift]) => ({ v, lift })),
        12,
        cell('lion-drape'),
      ),
    );
    p.accent(garb[kit.job].lining);
    pair(arm, garb[kit.job].cloth, dress(0), 'arm');
  },
  // The sleeves fall open and stop short of the wrist, so that a reaching hand is never lost in them.
  bracers(fit) {
    const { p, kit, piece, pair, dress, enamel, armAt } = fit,
      { cloth, lining } = garb[kit.job];
    const drop = (u) => 0.72 + 0.56 * max(0, -cos((u - 0.05) * 2 * PI + 1.2));
    const { bell, hem, inside, wrap, cuff } = piece('bells', () => {
      const flare = (s) => look([[0, 0.012], [0.14, 0.026], [0.36, 0.05], [0.65, 0.072], [1, 0.104]], s)[0];
      return {
        bell: cast((s, u) => armAt(lerp(0.86, 1.76, s), u, flare(s) * drop(u)), {
          rows: [0, 0.16, 0.36, 0.65, 1],
          cols: around(12),
          thick: 0,
          region: cell('lion-cuff'),
        }),
        // Seen from the hand.
        inside: cast((s, u) => armAt(lerp(1.76, 1.2, s), u, flare(1 - 0.7 * s) * drop(u) - 0.01), {
          rows: [0, 1],
          cols: around(12),
          thick: 0,
          region: cell('lion-collar'),
          tone: (s) => 0.8 - 0.5 * s,
        }),
        // A close sleeve of the lining covers the forearm in there.
        wrap: cast((s, u) => armAt(lerp(1.16, 1.93, s), u, 0.012), {
          rows: [0, 0.5, 1],
          cols: around(9),
          thick: 0,
          region: cell('lion-sleeve'),
        }),
        hem: track(armAt, around(12).map((u) => [1.75, u]), 0, 0.045, 0.012, { closed: true, whole: 0.8 }),
        cuff: track(
          armAt,
          around(10).map((u) => [1.88, u]),
          0.012,
          0.06,
          0.012,
          { closed: true, whole: 0.6 },
        ),
      };
    });
    p.accent(lining);
    pair(bell, cloth, dress(6), 'arm');
    pair([inside, wrap], lining, dress(6), 'arm');
    p.accent(enamel(6));
    pair([hem, cuff], stuff.gold, dress(6), 'arm');
    fins(fit, 0.075);
  },
  hands: outfit.hands,
  robe({ p, kit, a, j, g, job, top, piece, put, dress, enamel, hw, hd, hz }) {
    const { cloth, lining } = garb[job];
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
    // The panel in front never stretches, for it carries the emblem.
    const share = 0.92,
      across = (t) => hw * lerp(0.54, 0.7, t),
      before = (t) => {
        const [y, , d, z] = cut(t * share);
        return [y, z + d + 0.026];
      };
    const heights = [0, 0.05, 0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.69, 0.78, 0.89, 1],
      folds = 10,
      deep = 0.075;
    // How far forward the folds of the robe come at a distance from its middle.
    const ahead = (x, t) => {
      const [, w, d, z] = cut(t),
        turn = Math.asin(min(1, max(-1, x / w))),
        k = max(1, heights.findIndex((h) => h >= t)),
        v = (k - 1 + (t - heights[k - 1]) / (heights[k] - heights[k - 1])) / (heights.length - 1);
      const wave = 0.65 * cos(turn * folds) + 0.35 * cos(turn * Math.round(folds * 1.7) + 1.3);
      return z + d * (1 + deep * v * wave) * cos(turn);
    };
    const { skirt, stole, flaps, edges } = piece('robe' + job, () => {
      // A shorter garment lies over the robe at both sides and ends in points.
      const over = (v, u, lift = 0) => {
        const turn = lerp(0.52, 2.5, u),
          t = v * (0.46 + 0.16 * sin(PI * u)),
          [y, w, d, z] = cut(t),
          out = 1.05 + 0.1 * v + 0.02 * sin(u * 9) * v + lift;
        return [w * out * sin(turn), y, z + d * out * cos(turn)];
      };
      const rim = around(12).map((u) => over(0.985, u, 0.015)),
        up = rim.map(([x, , z]) => unit([x, 0.1, z - hz]));
      return {
        skirt: gown(
          heights.map(cut),
          40,
          cell('lion-robe'),
          { folds, deep },
        ),
        stole: panel(12, 6, cell(job === 3 ? 'lion-stole-sun' : 'lion-stole-star'), (u, v) => {
          const [y, z] = before(v),
            x = u * across(v);
          return [
            x,
            y - 0.09 * (1 - abs(u)) * v,
            max(z - 0.03 * u * u, ahead(x, v * share)) + 0.03 + 0.03 * ease(0, 0.4, v),
            1.04 - 0.1 * v,
          ];
        }),
        flaps: cast(over, {
          rows: [0, 0.33, 0.66, 1],
          cols: around(8),
          thick: 0.012,
          region: cell('lion-mantle'),
          shut: ['top'],
        }),
        edges: ribbon(rim, up, 0.036, 0.012, { whole: 1 }),
      };
    });
    kit.hung = pattern(a, { skirt: cut, flaps: [before], wide: across(0.6) });
    p.accent(lining);
    p.pin((x, y, z) => {
      const t = (top - y) / (top - 0.1),
        [, w, d, z0] = cut(min(1, max(0, t)));
      return bind(skirtPins(t, Math.atan2(x / w, (z - z0) / d)));
    });
    put(skirt, cloth, dress(7));
    for (const part of [flaps, reflect(flaps)]) put(part, cloth, dress(7));
    p.accent(enamel(7));
    for (const part of [edges, reflect(edges)]) put(part, stuff.gold, dress(7));
    p.pin((x, y) => bind(flapPins((top - y) / (top - before(1)[0]), 0)));
    p.accent(cloth);
    put(stole, lining, paint('dress'));
  },
  belt(fit) {
    const { p, kit, a, weights, piece, put, dress, enamel, trunkAt } = fit;
    const { sash, bands } = piece('sash', () => ({
      sash: bodice(
        a,
        [[0.6, 0.02], [0.61, 0.05], [0.72, 0.05], [0.73, 0.02]].map(([v, lift], i) => ({
          v,
          lift,
          paint: () => [0, 0.12, 0.88, 1][i],
        })),
        24,
        cell('lion-belt'),
      ),
      bands: [0.605, 0.725].map((v) =>
        track(trunkAt, around(20).map((u) => [v, u]), 0.044, 0.03, 0.014, { closed: true, whole: 1.4 }),
      ),
    }));
    p.pin(weights.trunk);
    put(sash, stuff.leather, dress(0));
    p.accent(enamel(0));
    for (const band of bands) put(band, stuff.gold, dress(0));
    brooch(fit, 0.92, [0.72, 0.665, 0.6], 0.066);
  },
};

// ——— Shoulders for the three of them ———
const crown = [
  [-0.11, 0.22, -0.14, -0.05, 0.165],
  [-0.01, 0.222, -0.06, -0.09, 0.19],
  [0.11, 0.16, 0.04, -0.13, 0.195],
  [0.2, 0.05, 0.1, -0.17, 0.18],
];
const brim = [
  [0.08, 0.13, 0.02, -0.1, 0.17],
  [0.21, 0.02, 0.12, -0.16, 0.195],
  [0.285, -0.12, 0.17, -0.23, 0.165],
];
const tier = (rows, s, region, { wide = 0.04, deep = 0.12, fine = 4 } = {}) =>
  slate(saddle(scaled(rows, s), { arch: 0.76, outer: (u) => 1 - deep * abs(sin(2 * PI * u)) }), {
    rows: around(fine),
    cols: arched,
    wide: wide * s,
    high: 0.02,
    region: cell(region),
    strip: cell('lion-rim'),
    lined: 0.012,
  });
// The inside of a guard is lined: its paint is moved from the cell of its face to the quilted one.
const quilted = (g, region) => {
  const [from, to] = [cell(region), cell('lion-quilt')],
    { uv } = g.attributes;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(
      i,
      to.x + ((uv.getX(i) - from.x) / from.w) * to.w,
      to.y + ((uv.getY(i) - from.y) / from.h) * to.h,
    );
  return g;
};
// The three parts of a tier with what each is made of.
const layers = (t, dye, region) => [[t.face, dye], [t.frame, 'cast'], [quilted(t.inside, region), 'quilt']];
// A crystal that stands on its root, and the claw of gold that holds it.
export const crystal = (tall, wide) =>
  blade(
    [
      [tall, 0, 0],
      [tall * 0.7, wide, wide],
      [tall * 0.24, wide * 0.84, wide * 0.84],
      [0, wide * 0.3, wide * 0.3],
    ],
    cell('lion-crystal'),
  );
const claw = (r, tall, n = 4) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) / n) * 2 * PI,
      at = (far, y) => [far * r * sin(a), y * tall, far * r * cos(a)];
    return quill(at(0.55, -0.3), at(1.05, 1), r * 0.62, unit(at(1, 0)), cell('lion-flame'), 0.5);
  });
const lionAt = (size, turn, at) =>
  roaring((g) => g.scale(size, size, size).rotateY(turn).translate(...at), true);
const starAt = (size, tilt, at) => {
  const set = (list, deep, region, bevel, dome) =>
    plaque(list.map(([x, y]) => [(x - 246) * size, (178 - y) * size]), deep, { bevel, dome, region })
      .rotateX(-0.35)
      .rotateY(tilt)
      .translate(...at);
  return [
    [set(star, 0.02, cell('lion-star'), 0.2, 0.012), 'cast'],
    [set([[246, 160], [260, 174], [247, 191], [231, 174]], 0.045, cell('lion-gem'), 0.4, 0.008), 'stone'],
  ];
};
const mantles = [
  null,
  // Hunters: two tiers of tooled hide, fur against the neck, feathers behind and a small lion in front.
  (kit, s) => {
    const rank = kit.grade[5],
      low = tier(brim, s, 'lion-tooled', { fine: 2 }),
      high = tier(crown, s, 'lion-tooled', { fine: 3 });
    const feathers = [-1.5, -0.5, 0.5, 1.5, 2.5].slice(0, 3 + (rank > 1) + (rank > 2)).map((i) =>
      quill(
        scaled([[0.0, 0.16, i * 0.04 - 0.06]], s)[0],
        scaled([[0.13 + 0.05 * i, 0.42 - 0.045 * abs(i) + 0.02 * rank, i * 0.07 - 0.17]], s)[0],
        0.042 * s,
        unit([-0.5, 0.3, 0.8]),
        cell('lion-feather'),
      ),
    );
    const ruff = pelt(
      [
        [-0.15, 0.12, -0.16, -0.04, 0.14],
        [-0.125, 0.205, -0.13, -0.05, 0.175],
        [-0.05, 0.245, -0.07, -0.07, 0.195],
      ],
      s,
      { locks: 9, tiers: [0.3, 0.7, 1], long: 0.075, hide: cell('lion-fur'), hair: cell('lion-fur') },
    );
    return [
      ...[low, high].flatMap((t) => layers(t, 'hide', 'lion-tooled')),
      ...feathers.map((g, i) => [g, i % 2 ? 'down' : 'dyed']),
      ...ruff.map((g) => [g, 'fur']),
      ...lionAt((0.56 + 0.05 * rank) * s, 1.1, [0.13 * s, 0.09 * s, 0.09 * s]),
    ];
  },
  // Mages: two winged tiers of figured cloth, a star on the upper one, and above it a new moon that holds a
  // crystal in a claw.
  (kit, s) => {
    const rank = kit.grade[5];
    const petal = (rows, deep) =>
      slate(saddle(scaled(rows, s), { arch: 0.8, outer: (u) => 1 - deep + deep * peak(u, 1) }), {
        rows: [0, 0.3, 0.65, 1],
        cols: ridged,
        wide: 0.04 * s,
        high: 0.02,
        region: cell('lion-tier'),
        strip: cell('lion-rim'),
        lined: 0.014,
      });
    const low = petal(
      [
        [0.02, 0.12, -0.04, -0.1, 0.18],
        [0.2, 0.05, 0.11, -0.15, 0.21],
        [0.33, -0.05, 0.18, -0.21, 0.19],
        [0.4, -0.1, 0.21, -0.26, 0.16],
      ],
      0.28,
    );
    // It leans outward, away from the face.
    const high = petal(
      [
        [-0.12, 0.13, -0.14, -0.08, 0.15],
        [0.02, 0.19, -0.03, -0.1, 0.19],
        [0.18, 0.16, 0.09, -0.115, 0.205],
        [0.33, 0.1, 0.17, -0.14, 0.175],
      ],
      0.32,
    );
    const hung = (g) =>
      g.rotateZ(-0.7).rotateY(-0.2).translate(0.16 * s, 0.21 * s, -0.1 * s);
    const moon = hung(crescent(0.12 * s, 0.05 * s)),
      foot = [0, -0.082 * s, 0];
    // Finer ones hold a cluster.
    const cluster = [[0.17, 0.031, 0], [0.12, 0.022, 0.62], [0.12, 0.022, -0.62]].slice(0, rank);
    const crystals = cluster.map(([tall, wide, lean]) =>
      hung(crystal(tall * s, wide * s).rotateZ(lean).translate(...foot)),
    );
    const prongs = claw(0.042 * s, 0.055 * s).map((g) => hung(g.translate(...foot)));
    return [
      ...layers(low, 'lining', 'lion-tier'),
      ...layers(high, 'cloth', 'lion-tier'),
      [moon, 'gilt'],
      ...prongs.map((g) => [g, 'mane']),
      ...crystals.map((g) => [g, 'stone']),
      ...starAt(px * 1.05 * s, 0.4, [0.11 * s, 0.085 * s, 0.185 * s]),
    ];
  },
  // Clerics: a pale dome over a blue one, with a lion's head in front of the rising sun.
  (kit, s) => {
    const rank = kit.grade[5],
      low = tier(brim, s, 'lion-tier', { fine: 2 }),
      high = tier(crown, s, 'lion-tier', { fine: 3 }),
      n = 7 + 2 * (rank > 1);
    const rays = Array.from({ length: n }, (_, i) => {
      const a = lerp(-0.75, 1.5, i / (n - 1)),
        way = [sin(a), cos(a), -0.1],
        root = [0.05 * s, 0.13 * s, -0.03 * s];
      return quill(
        add(root, way, 0.02 * s),
        add(root, way, (i % 2 ? 0.2 : 0.27 + 0.015 * rank) * s),
        (i % 2 ? 0.026 : 0.036) * s,
        [0, 0.1, 1],
        cell('lion-flame'),
        0.3,
      );
    });
    return [
      ...layers(low, 'lining', 'lion-tier'),
      ...layers(high, 'cloth', 'lion-tier'),
      ...rays.map((g) => [g, 'mane']),
      ...lionAt((0.66 + 0.05 * rank) * s, 1.25, [0.12 * s, 0.1 * s, 0.05 * s]),
    ];
  },
];
// They sit where the common ones do, half on the collarbone and half on the arm.
const draped = ({ p, kit, pins, piece, woman, crest, dress, enamel }) => {
  const { cloth, lining } = garb[kit.job],
    parts = piece(['mantle', kit.job, kit.grade[5]].join(), () =>
      mantles[kit.job](kit, (woman ? 1.02 : 1.24) * (0.95 + 0.03 * kit.grade[5])),
    );
  const dyes = {
    ...roles({ ...kit, rich: crest(5) }),
    ...{ cloth: [cloth, dress(5)], lining: [lining, dress(5)], hide: [stuff.leather, dress(5)] },
    ...{ dyed: [cloth, dress(5)], down: [0xe2d4b8, dress(5)], fur: [0x8c6e50, dress(5)] },
    stone: [kit.stone, paint('gem')],
    quilt: [kit.job === 1 ? stuff.leather : lining, dress(5)],
  };
  p.accent(enamel(5));
  for (const k of [0, 1]) {
    p.pin([bones.clavicle[k], 0.62, bones.arm[k], 0.38]);
    const [x, y, z] = pins[bones.arm[k]],
      s = k ? 1 : -1;
    for (const [g, name] of parts)
      p(k ? g : reflect(g), dyes[name][0], x + s * 0.015, y, z, 1, 1, 1, 0, 0, 0, dyes[name][1]);
  }
  p.accent(enamel(4));
};
ranger.shoulderguards = draped;
votary.shoulderguards = draped;

// ——— Headgear ———
const brow = [0, 0.062, -0.02];
// A band of gold around the head at a height, resting on whatever volumes are there.
const fillet = (flesh, wide, rise = 0) => {
  const path = around(20).map((u) => {
    const turn = u * 2 * PI,
      way = [sin(turn), 0, cos(turn)],
      from = add(brow, [0, rise - 0.014 * cos(turn), 0]);
    return add(from, way, flesh.leave(from, way, 0.004));
  });
  return ribbon(
    path,
    path.map(([x, , z]) => unit([x, 0.12, z + 0.02])),
    wide,
    0.01,
    { closed: true, whole: 0.5 },
  );
};
const headgear = {
  // An open helmet of steel with a brow of gold. The mane of the lion runs over it as a crest.
  helm({ place, a, kit, grade }) {
    const { shell, rim, ridge, crest, jewel } = keep('helm' + [a.woman, grade], () => {
      const flesh = new Flesh([
        ball('', 0, 0.054, -0.026, 0.118, 0.13, 0.14),
        limb('', [0, 0, -0.016, 0.11], [0, -0.13, -0.016, 0.106], { k: 0.05 }),
      ]);
      const rows = [
        { y: 0.05, pitch: 1.57 },
        { y: 0.05, pitch: 1.1 },
        { y: 0.05, pitch: 0.66 },
        { y: 0.05, pitch: 0.26 },
        { y: 0.044, lift: 0.004 },
        { y: 0.0435, open: 0.78, lift: 0.004 },
        { y: 0, open: 0.98, lift: 0.002 },
        { y: -0.05, open: 0.92 },
        { y: -0.11, open: 0.66 },
        { y: -0.155, open: 0.78, lift: 0.014 },
      ];
      const path = opening(flesh, rows);
      const over = (pitch) => {
        const way = [0, sin(pitch), cos(pitch)];
        return [add([0, 0.05, -0.02], way, flesh.leave([0, 0.05, -0.02], way)), way];
      };
      const tall = 0.07 + 0.018 * grade;
      return {
        shell: cowl(flesh, rows, cell('lion-dome')),
        rim: ribbon(path, path.map((_, i) => outward(path)(0, i)), 0.03, 0.01, { whole: 0.6 }),
        crest: [
          ...[0.5, 0.86, 1.22, 1.58, 1.94, 2.3, 2.66, 3.0].map((pitch, i) => {
            const [at, way] = over(pitch),
              [, back] = over(pitch + 0.8);
            return quill(
              add(at, way, -0.012),
              add(add(at, back, tall), way, 0.02 + 0.004 * i),
              0.034,
              [1, 0, 0],
              cell('lion-flame'),
              0.36,
            );
          }),
          ...both(
            quill(
              [0.112, 0.02, 0.03],
              [0.17, 0.13 + 0.02 * grade, -0.09],
              0.032,
              [1, 0.2, 0.3],
              cell('lion-flame'),
              0.36,
            ),
          ),
          ...both(
            quill([0.114, -0.01, 0.02], [0.172, 0.05, -0.13], 0.028, [1, 0.2, 0.3], cell('lion-flame'), 0.36),
          ),
        ],
        ridge: ribbon(
          [0.42, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8, 3.1].map((pitch) => over(pitch)[0]),
          [0.42, 0.8, 1.2, 1.6, 2.0, 2.4, 2.8, 3.1].map((pitch) => over(pitch)[1]),
          0.044,
          0.012,
          { whole: 0.5 },
        ),
        jewel: cut(0.022, 0.03, 0.02).translate(0, 0.078, 0.124),
      };
    });
    const gilt = [stuff.steel, paint('armour')];
    place(shell, ...gilt);
    place(rim, ...gilt);
    place(ridge, ...gilt);
    for (const flame of crest) place(flame, stuff.steel, paint('armour', kit.trim));
    place(jewel, kit.stone, paint('gem'));
  },
  // A hood of figured cloth, with a feather or two behind the ear.
  hood({ place, a, kit, grade }) {
    const { shell, rim, plumes } = keep('hood' + [a.woman, grade], () => {
      const flesh = new Flesh([
        ball('', 0, 0.05, -0.028, 0.126, 0.136, 0.146),
        limb('', [0, 0.13, -0.05, 0.06], [0, 0.1, -0.17, 0.028], { k: 0.08 }),
        limb('', [0, 0, -0.03, 0.128], [0, -0.17, -0.05, 0.15], { k: 0.07 }),
        ball('', 0, 0.1, 0.07, 0.092, 0.05, 0.075, { k: 0.05 }),
      ]);
      const rows = [
        { y: 0.05, pitch: 1.57 },
        { y: 0.05, pitch: 1.15 },
        { y: 0.05, pitch: 0.68 },
        { y: 0.084 },
        { y: 0.0832, open: 0.44, z: 0 },
        { y: 0.04, open: 0.66, z: 0 },
        { y: -0.02, open: 0.8, z: 0 },
        { y: -0.09, open: 0.8 },
        { y: -0.16, open: 0.6, lift: 0.012 },
        { y: -0.215, open: 0.22, lift: 0.014, tone: 0.92 },
      ];
      const path = opening(flesh, rows);
      return {
        shell: cowl(flesh, rows, cell('lion-mantle'), { ripple: 0.014 }),
        rim: ribbon(path, path.map((_, i) => outward(path)(0, i)), 0.028, 0.01, { whole: 0.6 }),
        plumes: [0, 1, 2].slice(0, grade).map((i) =>
          quill(
            [0.125, 0.05 - 0.03 * i, 0.02],
            [0.2 + 0.02 * i, 0.27 - 0.09 * i, -0.16 - 0.03 * i],
            0.026,
            [1, 0, 0.3],
            cell('lion-feather'),
          ),
        ),
      };
    });
    const { cloth } = garb[kit.job],
      dye = paint('dress');
    place(shell, cloth, dye);
    place(rim, stuff.gold, dye);
    plumes.forEach((plume, i) => place(plume, i % 2 ? cloth : 0xe2d4b8, dye));
  },
  // A star for the mage and a rising sun for the cleric, over the brow.
  crown({ place, a, kit, grade }) {
    const { band, points, gold, jewel } = keep('crown' + [a.woman, grade, kit.job], () => {
      const flesh = new Flesh([ball('', 0, 0.056, -0.034, 0.122, 0.132, 0.144)]),
        front = flesh.leave(brow, [0, 0, 1], 0.004) + brow[2],
        holy = kit.job === 3,
        n = 5 + 2 * (grade - 1);
      const points = Array.from({ length: n }, (_, i) => {
        const turn = (i - (n - 1) / 2) * (holy ? 0.3 : 0.42),
          way = [sin(turn), 0, cos(turn)],
          root = add(brow, way, flesh.leave(brow, way, 0.012)),
          tall = (0.09 + 0.024 * grade) * (1 - 0.09 * abs(i - (n - 1) / 2)) * (holy && i % 2 ? 0.7 : 1);
        return quill(
          add(root, [0, -0.01, 0]),
          add(add(root, [0, tall, 0]), way, 0.034),
          holy ? 0.024 : 0.02,
          way,
          cell('lion-flame'),
          0.3,
        );
      });
      const size = 0.00125 * (1 + 0.1 * grade),
        small = star.map(([x, y]) => [(x - 246) * size, (178 - y) * size]);
      const sun = around(16)
        .slice(1)
        .map((u, i) => [sin(u * 2 * PI), cos(u * 2 * PI)].map((n) => n * (i % 2 ? 0.05 : 0.036)));
      return {
        band: fillet(flesh, 0.034),
        points,
        gold: holy
          ? plaque(sun, 0.014, { region: cell('lion-sun'), bevel: 0.3 }).translate(0, 0.062, front)
          : plaque(small, 0.014, { region: cell('lion-star'), bevel: 0.2 }).translate(0, 0.066, front),
        jewel: cut(0.017, 0.022, 0.026).translate(0, holy ? 0.062 : 0.066, front + 0.004),
      };
    });
    const gilt = [stuff.steel, paint('armour')];
    place(band, ...gilt);
    for (const point of points) place(point, stuff.steel, paint('armour', kit.trim));
    place(gold, ...gilt);
    place(jewel, kit.stone, paint('gem'));
  },
};
// Sword and shield. The names of their parts, and of those of a shoulder guard, are looked up here.
const roles = (kit) => ({
  cast: [stuff.steel, paint('armour')],
  // Whatever only fine gear has.
  crest: [stuff.steel, kit.rich],
  // Lions are of gold, whatever else the armour is trimmed with.
  field: [stuff.blue, paint('dress')],
  idol: [stuff.crimson, paint('armour')],
  mane: [stuff.steel, paint('armour')],
  hollow: [0x2a2321, paint('armour')],
  fang: [0xe6cfa4, paint('dress')],
  gaze: kit.grade?.[5] > 2 ? [kit.stone, paint('gem')] : [0xd9ac5c, paint('dress')],
  stone: [kit.stone, paint('gem')],
  wood: [stuff.leather, paint('dress')],
  grip: [stuff.leather, paint('dress')],
  gilt: [stuff.gold, paint('gilt')],
});
const collar = (y, r, wide = 0.05) =>
  ribbon(
    around(8).map((u) => [r * sin(u * 2 * PI), y, r * cos(u * 2 * PI)]),
    around(8).map((u) => [sin(u * 2 * PI), 0, cos(u * 2 * PI)]),
    wide,
    0.012,
    { closed: true, whole: 0.4 },
  );
const haft = (points, r) => cord(curve(points, 2), r, { sides: 7, region: cell('lion-haft') });
// The star of the realm on both faces of something, `out` from the middle.
const twoStars = (size, y, out) =>
  [0, PI].map((turn) =>
    plaque(
      star.map(([x, v]) => [(x - 246) * size, (178 - v) * size]),
      0.014,
      { region: cell('lion-star'), bevel: 0.2 },
    )
      .translate(0, 0, out)
      .rotateY(PI / 2 + turn)
      .translate(0, y, 0),
  );
const arms = {
  sword(rank) {
    const { gem, bright } = arsenal.sword(rank);
    const guard = (s) =>
      quill(
        [0, 0.12, 0],
        [0, 0.2 + 0.02 * rank, s * (0.24 + 0.02 * rank)],
        0.04,
        [1, 0, 0],
        cell('lion-flame'),
        0.3,
      );
    return {
      cast: [
        blade(
          [
            [1.12, 0, 0],
            [0.97, 0.09, 0.014],
            [0.78, 0.106, 0.02],
            [0.46, 0.09, 0.024],
            [0.28, 0.094, 0.026],
            [0.2, 0.124, 0.025],
            [0.13, 0.064, 0.025],
          ],
          cell('lion-blade'),
        ),
        ...[1, -1].map(guard),
        ...[1, -1].map((s) => guard(s).scale(-1, 1, -1)),
        ...twoStars(0.0021, 0.15, 0.014),
        collar(0.09, 0.03, 0.04),
        collar(-0.13, 0.034, 0.05),
      ],
      // Late swords burn along the middle.
      bright: rank > 2 ? bright.map((g) => g.scale(1, 0.85, 1)) : [],
      wood: [haft([[0, -0.15, 0], [0, 0, 0], [0, 0.12, 0]], 0.026)],
      // Flat enough to stay behind the shield when both hang on the back.
      gem: gem.map((g) => g.scale(0.44, 1, 1)),
    };
  },
  bow(rank) {
    const { string, arrow, point } = arsenal.bow(rank);
    const arm = [
      [0, 0.08, 0], [0, 0.24, 0.055], [0, 0.46, 0.05], [0, 0.68, -0.06], [0, 0.84, -0.2], [0, 0.94, -0.22],
      [0, 0.99, -0.16],
    ];
    const limb = (s) =>
      cord(
        curve(arm.map(([x, y, z]) => [x, s * y, z]), 2),
        (t) => [0.024 + 0.03 * sin(PI * (0.1 + 0.6 * t)), 0.028 * (1 - 0.6 * t)],
        { sides: 6, up: [1, 0, 0], region: cell('lion-haft') },
      );
    // Blades of gold lie along the back of both limbs, and a small lion roars at the target.
    const leaves = [
      [0.2, 0.05, 0.52, 0.17],
      [0.46, 0.05, 0.8, 0.02],
      [0.66, -0.05, 0.99, -0.06],
    ].slice(0, rank);
    return {
      wood: [limb(1), limb(-1)],
      crest: leaves.flatMap(([y0, z0, y1, z1]) =>
        [1, -1].flatMap((s) =>
          [1, -1].map((face) =>
            quill([0, s * y0, z0], [0, s * y1, z1], 0.04, [face, 0, 0], cell('lion-flame'), 0.4),
          ),
        ),
      ),
      cast: [
        ...[0.13, -0.13, 0.44, -0.44].map(
          (y) => collar(y, 0.05, 0.05).translate(0, 0, abs(y) > 0.2 ? 0.05 : 0.01),
        ),
      ],
      idol: lionHead().idol.map((g) => g.clone().scale(0.42, 0.42, 0.42).translate(0, 0, 0.05)),
      grip: [haft([[0, -0.12, 0], [0, 0, 0], [0, 0.12, 0]], 0.03)],
      ...{ string, arrow, point },
    };
  },
  // A crystal between the horns of the moon, with the star below it.
  staff(rank) {
    return {
      wood: [
        haft(
          [[0, -0.95, 0], [0.012, -0.4, 0], [-0.008, 0.3, 0.008], [0.006, 0.8, -0.006], [0, 1.2, 0]],
          (t) => 0.024 + 0.009 * t,
        ),
      ],
      cast: [
        ...[-0.9, -0.5, -0.12, 0.2, 0.66, 1.06].map((y, i) => collar(y, 0.032 + 0.002 * i, 0.05)),
        ...twoStars(0.0026, 1.12, 0.04),
        ...[1, -1].flatMap((s) =>
          [1, -1].map(
            (face) => quill([0, 1.14, 0], [0, 1.2, s * 0.22], 0.045, [face, 0, 0], cell('lion-flame'), 0.4),
          ),
        ),
      ],
      // It stands in a claw at the bottom of the moon, with smaller ones beside it on a fine staff.
      stone: [
        ...[0, PI].map(
          (turn) =>
            cut(0.04, 0.045, 0.026).translate(0, 0, 0.044).rotateY(PI / 2 + turn).translate(0, 1.13, 0),
        ),
        ...[[0.44, 0.07, 0], [0.28, 0.045, 0.6], [0.28, 0.045, -0.6]]
          .slice(0, max(1, rank))
          .map(([tall, wide, lean]) => crystal(tall, wide).rotateX(lean).translate(0, 1.25, 0)),
      ],
      mane: claw(0.082, 0.1).map((g) => g.translate(0, 1.27, 0)),
      gilt: [crescent(0.21, 0.056).rotateY(PI / 2).translate(0, 1.44, 0)],
    };
  },
  // The sun on a haft: a disc on both faces and rays all around it.
  mace(rank) {
    const n = 10,
      y = 0.74,
      r = 0.13;
    const disc = (turn) =>
      plaque(
        around(16).slice(1).map((u) => [r * sin(u * 2 * PI), r * cos(u * 2 * PI)]),
        0.05,
        { region: cell('lion-sun'), bevel: 0.35, dome: 0.02 },
      )
        .rotateY(PI / 2 + turn)
        .translate(0, y, 0);
    return {
      wood: [haft([[0, -0.36, 0], [0, 0.1, 0], [0, 0.62, 0]], 0.027)],
      cast: [
        disc(0),
        disc(PI),
        ...Array.from({ length: n }, (_, i) => {
          const a = ((i + 0.5) * 2 * PI) / n,
            way = [0, -cos(a), sin(a)],
            far = (i % 2 ? 0.215 : 0.27) + 0.012 * rank;
          return [1, -1].map((s) =>
            quill(
              add([0, y, 0], way, 0.09),
              add([0, y, 0], way, far),
              0.042,
              [s, 0, 0],
              cell('lion-flame'),
              0.3,
            ),
          );
        }).flat(),
        ...[-0.32, 0.08, 0.5].map((at) => collar(at, 0.036)),
      ],
      stone: [0, PI].map(
        (turn) => cut(0.05, 0.06, 0.03).translate(0, 0, 0.055).rotateY(PI / 2 + turn).translate(0, y, 0),
      ),
    };
  },
  // Blades of gold grow from the rim of a fine one, with a stone at its crest.
  shield(rank) {
    const outline = heater(9),
      // All the way around, back to where it began.
      line = [...outline, outline[0]].map(([x, y]) => [x, y, 0.016]);
    const crest = [[0, 0.5, 0], [0.12, 0.485, 0.35], [0.24, 0.455, 0.7], [0.34, 0.3, 1.25], [0.33, 0.12, 1.5]]
      .slice(0, [0, 0, 3, 5][rank])
      .flatMap(([x, y, a], i) =>
        (i ? [1, -1] : [1]).map((s) => {
          const long = 0.17 - 0.018 * i;
          return quill(
            [s * x, y - 0.02, 0.02],
            [s * (x + sin(a) * long), y + cos(a) * long, 0.05],
            0.034,
            [0, 0, 1],
            cell('lion-flame'),
            0.36,
          );
        }),
      );
    return {
      stone: rank > 1 ? [cut(0.045, 0.055, 0.03).translate(0, 0.44, 0.05)] : [],
      field: [board(outline, 0.1, cell('lion-shield'), 0)],
      back: [board(outline, 0.1, cell('leather'), 1)],
      cast: [
        ribbon(
          line,
          line.map(([x, y]) => unit([x * 0.8, y * 0.5, 1])),
          0.066,
          0.026,
          { closed: true, whole: 1.1 },
        ),
      ],
      crest,
    };
  },
};
// Their enemies, and the folk of the towns, wear the common outfit.
const guise = (kit) => (kit.hero ? { plate: champion, leather: ranger, robe: votary }[kit.style] : null);
const parts = [...new Set([champion, ranger, votary].flatMap(Object.keys))];
const wear = Object.fromEntries(
  parts.map((part) => [
    part,
    (fit) => {
      const own = guise(fit.kit)?.[part];
      return own ? own(noble(fit)) : outfit[part](fit);
    },
  ]),
);

export const human = {
  name: 'human',
  ...wear,
  arms,
  roles,
  headgear,
  guard: lionGuard,
  hair: [his, hers],
  // Where the painted breastplate ends, as a height on the trunk, from the front (0) to the spine (1).
  breast: [
    [0, 0.575],
    [0.27, 0.5],
    [0.46, 0.41],
    [0.54, 0.41],
    [0.78, 0.49],
    [1, 0.512],
  ],
  // The hem of the cloak, as a share of hip height above the straight one. `c` counts columns and `u` runs
  // from -1 to 1.
  hem: (c, u) => 0.1 * cos(u * PI) ** 2 + 0.02 * sin(u * 9),
};
