import * as outfit from './outfit.js';
import { arsenal, board, heater, reflect } from './armoury.js';
import { bind, bones } from './attire.js';
import { arch, outline, run } from './brushwork.js';
import { flapPins, pattern, skirtPins } from './drapery.js';
import { Flesh } from './builds.js';
import { folio, strength, stuff } from './forge.js';
import { lit } from './garments.js';
import { mount } from './ornaments.js';
import {
  arched,
  crescent,
  gem,
  peak,
  pelt,
  quill,
  ridged,
  saddle,
  scaled,
} from './pauldrons.js';
import { cast, loft, slate } from './plating.js';
import { both, cap, cowl, lock, opening, outward, ring, round } from './portraits.js';
import { ball, limb } from './sculpt.js';
import {
  add,
  blade,
  bodice,
  cord,
  cross,
  curve,
  ease,
  fade,
  gown,
  hand,
  handFrame,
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

const { sin, cos, PI, abs, hypot, min, max, floor } = Math;

const lerp = (a, b, t) => a + (b - a) * t;
// Evenly spaced columns all the way around a limb.
const around = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
const { rich } = folio('human');
// Finished pieces of headgear are kept.
const made = new Map();
const keep = (key, make) => {
  if (!made.has(key)) made.set(key, make());
  return made.get(key);
};

// ——— The warrior's armour, unwrapped from the painting ——— Points are in pixels of the picture. Everything
// is taken from the side of the hero that is turned to us, and laid down again in reverse for the other one.
// Brushes then draw every border, seam and scratch once more, for they have to stay crisp much closer than
// the picture was painted for.
const swatches = {
  steel: ['base', 'steel', [178, 182, 34, 18]],
  gold: ['trim', 'gold', [118, 640, 12, 12], { force: 0.5 }],
  hide: ['accent', 'hide', [172, 275, 14, 18], { force: 0.5 }],
  leather: ['base', 'leather', [152, 312, 30, 18], { force: 0.45 }],
  blue: ['base', 'blue', [372, 565, 26, 70]],
};
const grained = (e, ...names) => {
  for (const name of names) e.grain(...swatches[name]);
};
const chance = (seed) => (i) => abs(sin(i * 12.9 + seed * 4.1) * 43.7) % 1;
// Steel that has seen weather: rust runs down it, the light of the sky pools in it and scratches cross it.
const worn = (e, seed, marks = 14) => {
  const at = chance(seed),
    { w, h } = e;
  const several = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const runs = several(
    7,
    (i) => `M${w * at(i)} ${h * at(i + 20) * 0.7}q${8 * at(i + 3) - 4} ${h * 0.2} 2 ${h * 0.4}`,
  ),
    pools = several(5, (i) => `M${w * at(i + 7)} ${h * at(i + 31)}h34v20h-34Z`);
  e.stain(runs, 'rust', { width: 11, blur: 18, alpha: 0.35 });
  e.stain(pools, 'sky', { blur: 34, alpha: 0.9 });
  const cuts = several(marks, (i) => {
    const l = 8 + 24 * at(i + 90);
    return `M${w * at(i + 50)} ${h * at(i + 70)}l${l} ${l * (at(i + 11) - 0.7)}`;
  });
  e.line(cuts, 0.06, 1.7, 0.6);
  e.within([0, 1.5], () => e.line(cuts, 0.95, 1, 0.6));
};
// A flat border as the painting has them: a dark seam, a face of plain metal and two edges worn bright.
const border = (e, d, w = 14, { kind = 'trim', tone = 0.56 } = {}) => {
  e.soft(d, 0, { width: w + 5, blur: 11, alpha: 0.85, dy: 3 });
  e.line(d, 0.02, w + 4, 1);
  e.line(d, 0.94, w, 1, kind);
  e.line(d, tone, w - 4, 1, kind);
  e.within([w * 0.08, w * 0.16], () => e.line(d, tone * 0.62, w * 0.4, 0.55));
};
// A line cut into metal, with the light caught on its lower lip.
const engrave = (e, d, width = 1.8, alpha = 0.85) => {
  e.line(d, 0.03, width, alpha);
  e.within([0.7, width * 0.8], () => e.line(d, 0.96, width * 0.6, alpha * 0.8));
};
// The crest of a ridge, lit from the left.
const ridge = (e, d, width = 3) => {
  e.within([width * 1.4, 0], () => e.soft(d, 0, { width: width * 2.4, blur: 12, alpha: 0.7 }));
  e.soft(d, 1, { width: width * 2, blur: 9, alpha: 0.6 });
  e.line(d, 0.98, width * 0.6, 0.9);
};
// Whatever `draw` lays down stays inside the path.
const masked = (e, d, draw) => {
  const under = e.flush().slice();
  draw();
  const art = e.flush();
  e.fill(d, 1, null);
  const { width, height } = e.light.canvas,
    cover = e.light.getImageData(0, 0, width, height).data;
  for (let i = 0; i < art.length; i++) art[i] = lerp(under[i], art[i], cover[i | 3] / 255);
  e.wipe();
};
const buckleMetal = (r, g, b) => (strength(r, g, b) > 0.42 ? 1 : 0);
// One long strip of gold for every raised border, with the joints a smith would leave.
rich('lion-trim', 512, 32, (e) => {
  grained(e, 'gold');
  e.lay([[[203, 420], [203, 500], [202, 590]], [[211, 420], [211, 500], [210, 590]]], { trim: 1, even: 0.6 });
  e.fill('M-9 -9H521V41H-9Z', { stops: [[0, 0.62], [0.45, 0.56], [1, 0.36]], y0: 6, y1: 28 }, 'trim');
  e.stain(
    'M40 -6v44h30v-44ZM180 -6v44h46v-44ZM330 -6v44h24v-44ZM440 -6v44h50v-44Z',
    'rust',
    { blur: 26, alpha: 0.7 },
  );
  e.fill('M-9 20H521V25H-9Z', 0.56, 'accent');
  const lines = [
    [2, 0.6, 5],
    [6, 0.98, 3],
    [8.6, 0.12, 1.6],
    [19, 0.03, 1.8],
    [25.2, 0.92, 1.8],
    [30, 0.3, 4],
  ];
  for (const [y, tone, w] of lines)
    e.line(`M-9 ${y}H521`, tone, w, 1, 'trim');
  for (const x of [64, 152, 262, 330, 438]) engrave(e, `M${x} 7L${x + 3} 18`, 1.6, 0.8);
  for (const x of [28, 108, 206, 296, 384, 474]) e.rivet(x, 13, 2.8);
});
// The trunk, drawn on a sheet of 512 by 352 from one half and mirrored. On the breast lies a plate with two
// broad domes. Its gilded edge runs from the armpits to the breastbone, over a second plate and a third below
// that.
rich('lion-cuirass', 704, 484, (e) => {
  const half = (list, up = 0) => run(list.map(([k, v]) => [k * 256, v * 352 + up]));
  // Everything on one side of a line, down to the bottom.
  const below = (d) => {
    const p = new Path2D(d);
    p.lineTo(265, 361);
    p.lineTo(-9, 361);
    p.closePath();
    return p;
  };
  grained(e, 'steel', 'gold', 'hide');
  e.wash('base', 0.66, 0.6, 0.5, 0.42);
  // The light and the weather of the painted breastplate.
  e.lay(
    [
      [[178, 172], [186, 168], [196, 166], [206, 166], [214, 168]],
      [[178, 182], [186, 182], [196, 182], [206, 184], [216, 188]],
      [[180, 192], [186, 193], [194, 194], [206, 196], [216, 197]],
      [[182, 198], [188, 199], [196, 200], [206, 202], [218, 203]],
    ],
    { to: [172, 36, 180, 118], mirror: 352, feather: [60, 20, 30, 20], even: 0.5, gain: 0.95, trim: 0 },
  );
  worn(e, 3, 20);
  const pleats = (from, to, top, low) => {
    let all = '';
    for (let x = from, i = 0; x < to; x += 13, i++)
      all += `M${x} ${top}q${i % 2 ? 3 : -3} ${(low - top) / 2} 0 ${low - top}`;
    e.soft(all, 0, { width: 5, blur: 6, alpha: 0.85 });
    e.within([6, 0], () => e.soft(all, 1, { width: 2.6, blur: 5, alpha: 0.5 }));
  };
  // A plate ends: the light breaks on its lower edge and it throws a thin hard shadow on the one beneath it.
  const brink = (d, wide) => {
    e.soft(d, 0, { width: wide, blur: 9, alpha: 0.95, dy: 8 });
    border(e, d, wide);
  };
  const drawn = () => {
    e.halves(256, () => {
      // The second plate, darker, and the third that runs around the ribs.
      e.fill(below(half(seam)), lit(0.6, 0.5, 0.62, 100, 150));
      e.soft(half(seam, 17), 1, { width: 9, blur: 12, alpha: 0.6 });
      e.fill(below(half(ribs)), lit(0.66, 0.5, 0.4, 118, 190));
      e.soft(half(ribs, 11), 1, { width: 6, blur: 9, alpha: 0.65 });
      e.soft(half(ribs), 0, { width: 6, blur: 8, alpha: 0.95, dy: 4 });
      engrave(e, half(ribs), 2.6, 1);
      e.within([0, -3], () => e.line(half(ribs), 0.99, 1.8, 0.9));
      for (const k of [0.3, 0.44, 0.58]) e.rivet(k * 256, look(ribs, k)[0] * 352 - 8, 2.4);
      // Two domes that catch the sky, and the shade between them.
      e.soft('M50 62m-28 0a28 17 -14 1 0 56 0a28 17 -14 1 0 -56 0', 1, { blur: 34, alpha: 0.38 });
      e.soft(half(seam, -13), 0, { width: 12, blur: 18, alpha: 0.45 });
      e.stain(half(seam, -9), 'rust', { width: 9, blur: 12, alpha: 0.6 });
      e.soft('M0 40V100', 0, { width: 12, blur: 16, alpha: 0.5 });
      e.soft('M108 44Q124 66 118 92', 0, { width: 14, blur: 18, alpha: 0.6 });
      // Cracks and old blows, cut deep and lit on one side.
      engrave(e, 'M100 94q-9 -7 -8 -16q-10 -4 -14 -14M92 78q-9 5 -17 2', 1.5, 0.85);
      engrave(e, 'M34 105q-2 -9 5 -15l-3 -9M62 38q3 9 12 11l2 10', 1.4, 0.8);
      engrave(e, 'M126 112q-9 5 -10 14l-9 5', 1.4, 0.8);
      e.stain('M94 80l-12 -8M37 96l1 -9M66 46l9 8M116 122l-8 7', 'rust', { width: 8, blur: 10, alpha: 0.8 });
      brink(half(seam), 8);
      // Chips of gold are set into its edge.
      for (const [k, size] of [[0.27, 9], [0.12, 6]]) {
        const [x, y] = [k * 256, look(seam, k)[0] * 352 + 2];
        const kite =
          `M${x} ${y - size}L${x + size * 1.3} ${y}L${x} ${y + size * 1.5}L${x - size * 1.3} ${y}Z`;
        e.slab(kite, lit(0.9, 0.6, 0.4, y - size, y + size), { kind: 'trim', width: 1.6 });
      }
    });
    // Below the arches lies quilted padding, sewn into long pleats, and over the belly a plate with a ridge.
    e.halves(256, () => e.clip(below(half(arches)), () => {
      e.fill(below(half(arches)), lit(0.5, 0.66, 0.5, 130, 352), 'accent');
      pleats(8, 262, 130, 352);
      const strip = (a, b, tone) => {
        const p = new Path2D(run([[a - 6, 124], [a + 9, 146], [a + 11, 172], [a + 4, 214]]));
        p.lineTo(b + 4, 214);
        p.lineTo(b - 6, 124);
        p.closePath();
        e.fill(p, tone);
      };
      strip(42, 0, lit(0.62, 0.5, 0.4, 130, 212));
      strip(20, 0, lit(0.92, 0.68, 0.48, 130, 212));
      for (const [x, w, kind, tone] of [[20, 5, 'trim', 0.6], [42, 9, 'base', 0.78]])
        border(e, run([[x - 6, 124], [x + 9, 146], [x + 11, 172], [x + 4, 214]]), w, { kind, tone });
      engrave(e, 'M38 142q9 18 6 40', 1.6, 0.8);
      ridge(e, 'M0 130V214', 3.4);
      engrave(e, 'M12 152l7 6l-3 8', 1.6, 0.9);
      e.soft(half(arches), 0, { width: 12, blur: 10, alpha: 0.95, dy: 10 });
    }));
    // A narrow strip runs from the neck around the arm and down the side.
    const arc = run([[74, 24], [100, 46], [116, 76], [124, 110], [134, 150], [142, 190]]);
    e.halves(256, () => border(e, arc, 8));
    // Two plates over the shoulder blades and a ridge down the spine.
    for (const side of [[0, 0], [512, 0, -1, 1]])
      e.within(side, () => {
        e.slab(
          outline([[0, 60], [96, 52, 20], [118, 96, 20], [104, 178, 14], [0, 190]]),
          lit(0.7, 0.54, 0.4, 50, 190),
        );
        e.soft('M56 84m-30 0a30 18 0 1 0 60 0a30 18 0 1 0 -60 0', 1, { blur: 26, alpha: 0.5 });
        border(e, 'M-6 62L84 56Q110 82 98 170L-6 182', 9);
        for (const y of [92, 120, 148]) engrave(e, `M8 ${y}Q56 ${y - 12} 92 ${y - 4}`);
        ridge(e, 'M5 60V190');
      });
    // Blue cloth shows above the gilded neckline.
    e.fill('M-9 -9H521V20H-9Z', 0.26, 'accent');
    border(e, 'M-9 25H521', 13);
    for (let x = 16; x < 512; x += 48) e.rivet(x, 25, 3.4);
  };
  e.within([0, 0, 1.375], drawn);
});
// The star of the realm. Its rays are chiselled down the middle.
rich('lion-star', 176, 184, (e) => {
  e.lay([[[196, 143], [290, 143]], [[196, 241], [290, 241]]], { trim: 1, pure: 0.2, even: 0.1 });
  const at = (x, y) => [((x - 196) / 94) * 176, ((y - 143) / 98) * 184].map((n) => n.toFixed(1)).join(' '),
    [top, left, low, right] = [[241, 144], [199, 179], [248, 240], [287, 179]].map((p) => at(...p));
  const corners = [
    [top, at(245, 160)],
    [left, at(231, 175)],
    [low, at(248, 191)],
    [right, at(261, 175)],
  ];
  for (const [tip, inner] of corners)
    ridge(e, `M${tip}L${inner}`, 2.6);
  engrave(e, `M${at(245, 156)}L${at(265, 175)}L${at(248, 197)}L${at(227, 175)}Z`, 2);
});
rich('lion-gem', 80, 96, (e) => {
  e.lay(
    [[[234, 163], [258, 163]], [[234, 188], [258, 188]]],
    { dye: 'sapphire', trim: 0, pure: 0.4, even: 0 },
  );
  e.line('M40 6L74 46L40 90L6 46ZM6 46H74M40 6L28 46L40 90L52 46Z', 0.96, 1.4, 0.35);
});

// The shoulder: a steel dome, the scalloped border around it, and a roaring head of gold.
rich('lion-dome', 256, 224, (e) => {
  grained(e, 'steel', 'gold');
  e.wash('base', 0.54, 0.46, 0.38, 0.3);
  worn(e, 7, 24);
  // It is hammered: soft dents, and a crease that follows the border.
  const at = chance(17);
  for (let i = 0; i < 14; i++) {
    const [x, y] = [256 * at(i), 224 * at(i + 30)];
    e.soft(`M${x} ${y}q14 8 30 2`, i % 2, { width: 9, blur: 13, alpha: 0.3 });
  }
  engrave(e, 'M14 14H242V210H14Z', 2.2, 0.7);
  for (const x of [22, 92, 164, 234]) for (const y of [24, 200]) e.rivet(x, y, 4.5);
});
// Its border steps down twice, a broad band of gold and a thin one, with a line of enamel between them.
rich('lion-rim', 384, 56, (e) => {
  grained(e, 'steel', 'gold');
  e.wash('trim', 0.66, 0.5);
  e.lay(
    [
      [
        [133, 105], [146, 122], [155, 140], [161, 157], [146, 168], [141, 183], [142, 196], [131, 206],
        [112, 202], [97, 207], [85, 220], [62, 229], [50, 233],
      ],
      [
        [147, 99], [160, 118], [170, 140], [177, 162], [160, 172], [153, 185], [156, 202], [135, 222],
        [112, 213], [100, 221], [90, 234], [65, 239], [42, 243],
      ],
    ],
    {
      trim: () => 1,
      pure: 0.62,
      even: 0.55,
      gain: 1.02,
      us: [0, 0.1, 0.19, 0.28, 0.37, 0.44, 0.51, 0.62, 0.72, 0.8, 0.87, 0.94, 1],
    },
  );
  // Outer edge first: a worn lip, the broad band, the step, the enamel and the inner bead.
  for (const [y, tone, w] of [[1, 0.6, 5], [5, 0.98, 3.4], [8.4, 0.14, 1.8]])
    e.line(`M-9 ${y}H393`, tone, w, 1, 'trim');
  for (const x of [40, 74, 108, 142, 170, 196, 238, 276, 308, 350])
    engrave(e, `M${x} 9L${x - 5} 34`, 2, 0.85);
  for (const x of [22, 92, 156, 218, 292, 366]) e.rivet(x, 21, 3.6);
  e.soft('M-9 39H393', 0, { width: 6, blur: 8, alpha: 0.8 });
  e.fill('M-9 35H393V41H-9Z', 0.56, 'accent');
  e.line('M-9 34.4H393', 0.03, 2.4, 1);
  e.line('M-9 32H393', 0.9, 1.6, 0.8, 'trim');
  e.fill('M-9 42H393V66H-9Z', 0.5, 'trim');
  e.line('M-9 43H393', 0.97, 2.6, 0.95, 'trim');
  e.line('M-9 53H393', 0.06, 5, 0.9, 'trim');
});
// The head of the lion, unrolled: nose at the left, the crest along the top and the roof of the mouth at the
// bottom. The painting is laid where the sculpture shows it, and a chisel follows. `trail` runs through
// points of the picture and finds them again on the unrolled skin.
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
// The corners of the mouth and the throat between them, from one cheek across to the other.
rich('lion-maw', 192, 96, (e) => {
  grained(e, 'gold');
  e.wash('trim', 0.62, 0.5, 0.42);
  const dusk = { stops: [[0, 0.02], [0.35, 0.16], [0.7, 0.46], [1, 0.62]], y0: 0, y1: 96 };
  e.fill('M36 -9H156V105H36Z', dusk, 'base');
  e.halves(96, () => {
    // Folds of flesh run back into the throat.
    for (const [x, y] of [[-46, 30], [-32, 44], [-16, 56]]) {
      e.soft(`M${x} ${y}q14 14 10 60`, 0.02, { width: 8, blur: 8, alpha: 0.8 });
      e.soft(`M${x - 6} ${y + 14}q12 14 9 50`, 0.9, { width: 3, blur: 5, alpha: 0.5 });
    }
    e.soft('M-62 -9V105', 0, { width: 9, blur: 8, alpha: 0.8 });
    e.line('M-61 -9V105', 0.5, 8, 1, 'trim');
    e.line('M-62 -9V105', 0.98, 3, 1);
    e.soft('M-78 -9V105', 0.1, { width: 9, blur: 9, alpha: 0.6 });
  });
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
// An eye of amber under its lid, with a pupil and a spark in it.
rich('lion-eye', 48, 48, (e) => {
  e.wash('base', 0.12, 0.16);
  const round = (r, x = 24, y = 24) => `M${x} ${y - r}a${r} ${r} 0 1 0 .1 0Z`;
  e.fill(round(17), 0.1);
  e.fill(round(15), { stops: [[0, 0.4], [0.5, 0.74], [1, 0.98]], y0: 9, y1: 39 });
  e.line(round(11), 0.98, 1.6, 0.6);
  e.fill(round(6, 24, 25), 0.01, null);
  e.fill(round(2.6, 19, 21), 1, null);
  // The heavy lid.
  e.soft('M-9 12Q24 6 57 12', 0, { width: 14, blur: 6, alpha: 0.95 });
  e.fill('M-9 -9H57V17Q24 11 -9 17Z', 0.03, null);
  e.soft('M-9 42Q24 48 57 42', 0.1, { width: 8, blur: 5, alpha: 0.8 });
});
rich('lion-ear', 64, 64, (e) => {
  grained(e, 'gold');
  e.wash('trim', 0.12, 0.3, 0.7, 0.5);
  for (let x = 0; x < 64; x += 9) e.line(`M${x} 4L${x + 3} 40`, x % 2 ? 0.7 : 0.05, 1.8, 0.5);
  e.soft('M-9 4H73', 0, { width: 26, blur: 18, alpha: 0.9 });
  e.line('M-9 34H73', 0.98, 4, 0.9);
});
// Ivory, brown where it leaves the gum. Tip at the bottom.
rich('lion-tooth', 40, 64, (e) => {
  e.wash('base', 0.3, 0.62, 0.84, 0.98);
  e.soft('M12 -4L18 64', 1, { width: 6, blur: 6, alpha: 0.8 });
  e.soft('M32 -4L24 64', 0.1, { width: 6, blur: 8, alpha: 0.5 });
});
// One great lock of the mane, roots at the top and the tip at the bottom: many hairs that swing together,
// dark between them, and a burnished end.
rich('lion-lock', 80, 256, (e) => {
  e.lay(
    [
      [[101, 160], [100, 153], [100, 147]],
      [[112, 160], [113, 153], [114, 147]],
      [[121, 164], [125, 157], [128, 150]],
      [[129, 171], [134, 165], [138, 161]],
      [[140, 174], [141, 173], [142, 172]],
    ],
    { trim: () => 1, pure: 0.3, even: 0.2, gain: 0.86, vs: [0, 0.28, 0.56, 0.84, 1] },
  );
  // Every hair starts across the root and ends in the tip.
  const hair = (k) => {
    const x = 80 * k,
      bow = 7 * sin(k * 9);
    return `M${x} -9C${x + bow} 90 ${lerp(x, 40, 0.35) - bow} 170 ${lerp(x, 40, 0.92)} 262`;
  };
  e.soft(hair(0) + hair(1), 0.02, { width: 12, blur: 12, alpha: 0.95 });
  e.stain('M-9 -9H89V120H-9Z', 'umber', { blur: 40, alpha: 0.7 });
  e.soft(hair(0.34), 1, { width: 14, blur: 14, alpha: 0.55 });
  e.soft(hair(0.62), 0.04, { width: 9, blur: 9, alpha: 0.8 });
  e.soft(hair(0.8), 1, { width: 6, blur: 8, alpha: 0.5 });
  for (const [k, w] of [[0.18, 2.4], [0.6, 3.6]]) {
    e.line(hair(k), 0.03, w, 0.9);
    e.within([w, 0], () => e.line(hair(k), 0.98, w * 0.5, 0.8));
  }
  e.line(hair(0.4), 0.98, 1.6, 0.7);
  e.soft('M40 150V262', 1, { width: 26, blur: 26, alpha: 0.6 });
  e.soft('M-9 -4H89', 0, { width: 70, blur: 44, alpha: 0.95 });
  e.stain('M-9 -9H89V70H-9Z', 'rust', { blur: 40, alpha: 0.6 });
});
// A single lock of the mane, tip down: a bright flank, a dark one and two grooves that follow them.
rich('lion-flame', 64, 144, (e) => {
  grained(e, 'gold');
  e.fill('M-9 -9H73V153H-9Z', { stops: [[0, 0.36], [0.35, 0.66], [1, 0.8]], y0: 0, y1: 144 }, 'trim');
  e.fill('M32 -9H73V153H32Z', { stops: [[0, 0.24], [0.4, 0.46], [1, 0.58]], y0: 0, y1: 144 }, 'trim');
  e.soft('M14 10Q12 80 30 140', 1, { width: 10, blur: 14, alpha: 0.7 });
  for (const [d, tone, w] of [
    ['M20 -6Q18 70 31 140', 0.12, 2.4],
    ['M47 -6Q47 70 34 140', 0.08, 2.4],
    ['M32 6V150', 0.98, 3],
    ['M3 20Q2 90 28 150', 0.95, 3],
    ['M61 20Q62 90 36 150', 0.8, 2.4],
  ])
    e.line(d, tone, w, 0.7);
});
// Arms. Limbs are painted from the inner side over the front to the outer one, and back again behind.
const wrapped = (e) => ({ to: [0, 0, e.w / 2, e.h], turned: true, mirror: e.w / 2 });
rich('lion-sleeve', 160, 320, (e) => {
  grained(e, 'blue', 'hide');
  e.wash('base', 0.8, 0.74, 0.6, 0.5);
  e.fill('M-9 144H169V329H-9Z', lit(0.62, 0.8, 0.56, 144, 320), 'accent');
  e.folds([[30, 0, 142, 20, 18], [84, 0, 142, -16, 20], [126, 10, 142, 14, 16]]);
  e.creases([
    [-4, 120, 90, 12, 14],
    [60, 146, 104, -12, 14],
    [70, 182, 94, -10, 12],
    [0, 206, 100, 12, 12],
    [60, 228, 100, -10, 12],
    [0, 262, 160, 12, 12],
    [0, 296, 160, -10, 12],
  ]);
});
rich('lion-band', 256, 72, (e) => {
  grained(e, 'steel', 'gold');
  e.wash('base', 0.6, 0.4);
  e.lay(
    [
      [[70, 240], [96, 229], [115, 238], [128, 249], [139, 266]],
      [[62, 265], [82, 261], [102, 267], [115, 277], [126, 291]],
    ],
    { ...wrapped(e), even: 0.6, trim: 0 },
  );
  for (const y of [9, 62]) border(e, `M-9 ${y}H265`, 15);
  engrave(e, 'M30 24L52 44M96 26l14 10M170 44l20 -12M214 24l10 14');
  for (let x = 16; x < 256; x += 32) e.rivet(x, 62, 3);
});
rich('lion-bracer', 288, 240, (e) => {
  grained(e, 'steel', 'gold');
  e.wash('base', 0.6, 0.5, 0.4);
  e.lay(
    [
      [[38, 267], [58, 276], [76, 289], [94, 305], [114, 326]],
      [[30, 296], [52, 302], [72, 314], [88, 328], [106, 346]],
      [[29, 322], [46, 326], [62, 334], [76, 345], [98, 354]],
      [[36, 352], [48, 354], [60, 358], [72, 364], [92, 368]],
      [[35, 384], [48, 380], [62, 376], [76, 376], [90, 384]],
      [[26, 418], [42, 410], [58, 401], [74, 392], [87, 402]],
    ],
    { ...wrapped(e), even: 0.55, trim: 0.5 },
  );
  // The gilded frame: a rim, two arches from the kite at the elbow, and a broad cuff.
  e.halves(144, () => {
    ridge(e, 'M0 118V196', 3);
    engrave(e, 'M34 118q10 30 -6 62M60 96l20 34l-4 30');
    border(e, run([[78, 104], [92, 138], [92, 176], [84, 204]]), 10, { kind: 'base', tone: 0.72 });
    border(e, 'M10 72Q50 44 72 84L78 108L96 98Q104 74 150 66', 13);
  });
  e.soft('M-9 -4H297', 0, { width: 40, blur: 30, alpha: 0.6 });
  border(e, 'M-9 10H297', 19);
  // A gold seam where the arches meet the shell, then the cuff in two steps with square blocks for its
  // hinges.
  e.soft('M-9 188H297', 0, { width: 10, blur: 12, alpha: 0.8 });
  border(e, 'M-9 216H297', 30);
  e.line('M-9 208H297', 0.04, 2, 0.8);
  e.line('M-9 210H297', 0.95, 1.6, 0.7);
  for (const x of [66, 222])
    e.slab(`M${x - 11} 197h22v36h-22Z`, lit(0.94, 0.62, 0.42, 197, 233), { kind: 'trim', width: 2 });
  for (const x of [22, 110, 178, 266]) e.rivet(x, 219, 4);
});

// Belt and buckles.
rich('lion-hose', 200, 320, (e) => {
  e.wash('base', 0.8, 0.72, 0.64, 0.54);
  // Woven wool, a little brighter down the front of the thigh, that gathers in folds above the knee.
  const at = chance(19),
    thread = (i) => `M${200 * at(i)} ${300 * at(i + 70)}v${20 + 40 * at(i + 9)}`,
    threads = (from) => Array.from({ length: 60 }, (_, i) => thread(from + i)).join('');
  e.line(threads(0), 0.05, 1.6, 0.22);
  e.line(threads(80), 0.95, 1.4, 0.18);
  e.soft('M50 -9V200M150 -9V200', 1, { width: 26, blur: 30, alpha: 0.3 });
  e.soft('M0 -9V329M100 -9V329M200 -9V329', 0, { width: 20, blur: 26, alpha: 0.45 });
  e.creases([
    [30, 34, 46, 18, 6],
    [122, 52, 44, -17, 6],
    [36, 92, 40, -19, 6],
    [116, 110, 52, 15, 7],
    [24, 128, 52, 12, 8],
    [128, 138, 48, -9, 8],
    [10, 240, 110, -10, 13],
  ]);
  // Hide sewn over the inside of the thigh, where a rider sits.
  for (const x of [0, 200]) {
    e.line(`M${x - 26} -6V150M${x + 26} -6V150`, 0.06, 3, 0.7);
    e.line(`M${x - 23} -6V150M${x + 29} -6V150`, 0.92, 1.6, 0.4);
    e.stitches(`M${x - 33} -6V150`, 0.8);
    e.stitches(`M${x + 34} -6V150`, 0.8);
  }
  e.line('M100 -6V326', 0.06, 3, 0.7);
  e.line('M103 -6V326', 0.92, 1.6, 0.4);
  e.stitches('M94 -6V326', 0.8);
});
rich('lion-belt', 512, 72, (e) => {
  grained(e, 'leather');
  e.wash('base', 0.68, 0.52, 0.44, 0.34);
  // Cracks where it has been bent for years.
  const at = chance(5);
  for (let i = 0; i < 26; i++)
    engrave(
      e,
      `M${512 * at(i)} ${16 + 40 * at(i + 40)}l${4 + 10 * at(i + 8)} ${8 * at(i + 60) - 4}`,
      1.2,
      0.5,
    );
  for (const [y, tone] of [[4, 0.98], [9, 0.03], [63, 0.03], [68, 0.8]]) e.line(`M-6 ${y}H518`, tone, 3, 0.9);
  for (const [y, tone] of [[15, 0.86], [57, 0.72]]) e.stitches(`M-6 ${y}H518`, tone);
  for (let x = 20; x < 512; x += 36) {
    e.fill(`M${x} 36m-4 0a4 5 0 1 0 8 0a4 5 0 1 0 -8 0`, 0.03);
    e.line(`M${x - 5} 40a6 6 0 0 0 11 0`, 0.9, 1.8, 0.8);
  }
});
rich('lion-buckle', 96, 96, (e) =>
  e.lay([[[233, 299], [272, 299]], [[233, 338], [272, 338]]], { dye: 'leather', trim: buckleMetal, even: 0 }),
);
// A steel plate on the belt, framed in gold around a raised lozenge.
rich('lion-boss', 80, 80, (e) => {
  grained(e, 'steel', 'gold');
  e.wash('base', 0.72, 0.56, 0.42);
  worn(e, 8, 4);
  border(e, 'M9 9H71V71H9Z', 12);
  e.soft('M40 19L61 40L40 61L19 40Z', 0, { width: 7, blur: 6, alpha: 0.9, dy: 2 });
  e.fill('M40 20L60 40L40 60L20 40Z', 0.6, 'trim');
  e.fill('M40 20L60 40H20Z', 0.86, 'trim');
  e.line('M20 40L40 20L60 40', 0.98, 2.4, 1);
  e.line('M20 40H60M40 20V60', 0.96, 1.6, 0.5);
  e.line('M20 40L40 60L60 40', 0.04, 2.4, 0.9);
});

// Three lames over the hip, from their front edge around to the side. The painting shows each of them as far
// as a glint on the edge, which gives way to plain steel.
const lames = [
  [[[203, 338], [186, 338], [165, 338], [144, 340]], [[179, 373], [158, 382], [138, 393], [116, 411]]],
  [[[208, 356], [180, 376], [150, 388], [118, 414]], [[174, 407], [152, 418], [130, 432], [107, 458]]],
  [[[186, 410], [168, 411], [140, 426], [112, 458]], [[173, 454], [150, 464], [125, 480], [103, 506]]],
];
lames.forEach((from, i) =>
  rich('lion-lame-' + i, 208, 128, (e) => {
    grained(e, 'steel', 'gold');
    e.wash('base', 0.4, 0.62, 0.5, 0.36);
    e.lay(from, { even: 0.45, feather: [0, 0, 80, 0], trim: 0 });
    e.soft('M-9 -4H217', 0, { width: 44, blur: 30, alpha: 0.9 });
    engrave(e, [
      'M60 50l22 10l10 -4M120 60l18 14M150 44l10 12',
      'M54 62q30 -16 60 4M140 50l20 16l12 -4',
      'M70 46l14 20l20 4M150 70l24 -10',
    ][i]);
    e.stain('M-9 90H217V104H-9Z', 'rust', { blur: 26, alpha: 0.5 });
    // Gold follows the front edge, turns at a mitred corner and runs on around the leg.
    border(e, 'M14 -9V109H217', 25);
    engrave(e, 'M2 126L26 98', 2);
    engrave(e, 'M96 99L90 120M168 99L164 120', 1.6);
    for (const [x, y] of [[14, 40], [60, 109], [128, 109], [192, 109]]) e.rivet(x, y, 4);
  }),
);
rich('lion-thigh', 208, 144, (e) => {
  grained(e, 'steel', 'gold');
  e.wash('base', 0.6, 0.5, 0.4);
  e.lay(
    [
      [[126, 488], [145, 477], [162, 468], [178, 463], [194, 474]],
      [[121, 510], [142, 497], [162, 484], [180, 492], [201, 510]],
      [[113, 540], [138, 514], [162, 498], [180, 512], [198, 543]],
    ],
    { to: [0, 0, 208, 122], even: 0.4, trim: 0.3 },
  );
  e.soft('M-9 -4H217', 0, { width: 40, blur: 30, alpha: 0.9 });
  ridge(e, 'M104 20V124', 3.4);
  e.halves(104, () => {
    border(e, 'M78 -9Q74 60 92 130', 9, { kind: 'base', tone: 0.7 });
    engrave(e, 'M40 40q14 20 6 52M56 58l8 16');
  });
  border(e, 'M-9 128H217', 26);
  for (const x of [22, 62, 146, 186]) e.rivet(x, 128, 4);
  engrave(e, 'M104 114V143', 2);
});

// Knees, greaves and boots.
// A kite is cut from a rectangle that narrows toward both ends, so its border has to widen there.
const kneeWidths = [[0, 0.05], [0.38, 1], [0.76, 0.62], [1, 0.06]];
const field = (e, edge) => {
  const rows = Array.from({ length: 41 }, (_, i) => i / 40)
    .map((s) => [s, 0.5 * (1 - edge / look(kneeWidths, s)[0])])
    .filter(([, half]) => half > 0);
  const side = (k) => rows.map(([s, half]) => [e.w * (0.5 + k * half), e.h * s]);
  return outline([...side(1), ...side(-1).reverse()]);
};
rich('lion-knee', 176, 208, (e) => {
  grained(e, 'steel', 'gold');
  e.wash('trim', 0.86, 0.62, 0.56, 0.36);
  e.line('M88 -9V217', 0.98, 3, 0.8);
  e.soft('M94 -9V217', 0, { width: 6, blur: 9, alpha: 0.6 });
  e.line(field(e, 0.07), 0.98, 5, 0.8);
  e.line('M-9 79H185', 0.03, 2, 0.8);
  e.line('M-9 82H185', 0.98, 2, 0.7);
  const seam = field(e, 0.36),
    inside = field(e, 0.42);
  e.soft(seam, 0, { width: 10, blur: 8, alpha: 0.9 });
  e.line(seam, 0.96, 3.4, 1, 'trim');
  e.fill(inside, 0.5, 'base');
  const steel = [
    [[122, 552], [152, 545], [178, 562]],
    [[112, 570], [147, 572], [174, 584]],
    [[116, 598], [142, 600], [166, 606]],
    [[132, 620], [138, 624], [146, 622]],
  ];
  masked(e, inside, () => e.lay(steel, { to: [28, 40, 120, 130], even: 0.1, trim: 0, gain: 1.05 }));
  e.line(inside, 0.02, 4, 0.9);
  ridge(e, 'M88 44V172', 4);
  engrave(e, 'M52 88l16 9l6 -4M112 116l10 16M64 126l10 -6');
});
rich('lion-chevron', 176, 48, (e) => {
  grained(e, 'gold');
  e.wash('trim', 0.5);
  border(e, 'M-9 24H185', 46, { tone: 0.6 });
  engrave(e, 'M88 -4V52', 2.4);
  for (const x of [24, 60, 116, 152]) e.rivet(x, 24, 4);
});
rich('lion-greave', 288, 256, (e) => {
  grained(e, 'steel', 'gold', 'hide');
  e.wash('accent', 0.8, 0.86, 0.7, 0.6);
  e.creases([[150, 60, 130, 10, 14], [160, 110, 120, -10, 14], [150, 160, 130, 12, 14]]);
  for (const y of [70, 150]) {
    border(e, `M130 ${y}H294`, 15, { kind: 'accent', tone: 0.6 });
    e.rivet(222, y, 5);
  }
  e.lay(
    [
      [[84, 640], [104, 636], [128, 662], [152, 648], [177, 652]],
      [[88, 662], [106, 662], [125, 672], [149, 666], [171, 667]],
      [[93, 694], [106, 694], [121, 694], [140, 694], [158, 694]],
      [[88, 748], [102, 740], [116, 735], [130, 744], [143, 756]],
      [[72, 779], [92, 765], [115, 753], [133, 769], [150, 789]],
    ],
    {
      to: [0, 0, 152, 256],
      turned: true,
      us: [0, 0.24, 0.48, 0.74, 1],
      vs: [0, 0.16, 0.42, 0.82, 1],
      even: 0.5,
      trim: 0.15,
      pure: 0.4,
      gain: 1.35,
      feather: [8, 0, 12, 0],
    },
  );
  // The plate bulges with the calf: bright where it swells, dark where it is drawn in above the ankle.
  e.clip('M-9 -9H152V265H-9Z', () => {
    e.soft('M44 70v50M108 70v50', 1, { width: 22, blur: 26, alpha: 0.45 });
    e.soft('M-9 196H161', 0, { width: 26, blur: 26, alpha: 0.6 });
  });
  // Flutes run down to the ankle on both sides of a sharp ridge.
  e.halves(76, () => {
    e.soft(run([[34, 30], [28, 120], [36, 220]]), 0, { width: 14, blur: 14, alpha: 0.7 });
    engrave(e, run([[30, 34], [24, 120], [30, 214]]), 2.2);
    border(e, run([[70, -9], [54, 30], [50, 110], [62, 222]]), 10, { kind: 'base', tone: 0.72 });
    border(e, run([[74, -9], [73, 90], [74, 222]]), 7);
    engrave(e, 'M40 60l-7 9l3 9M16 130l10 8', 1.6, 0.85);
  });
  e.stain('M20 150H132M40 200H110', 'rust', { width: 16, blur: 18, alpha: 0.5 });
  ridge(e, 'M76 20V214', 4);
  border(e, 'M-9 236H294', 30);
  for (const x of [28, 124, 180, 260]) e.rivet(x, 236, 4.5);
  engrave(e, 'M76 220V252', 2.2);
});
// The plate over the back of the hand, with a pale rib to either side, and one of the small ones on the
// knuckles.
rich('lion-hand', 176, 128, (e) => {
  grained(e, 'steel', 'gold');
  e.wash('base', 0.62, 0.5, 0.44);
  e.lay(
    [
      [[34, 425], [50, 413], [60, 405]],
      [[34, 440], [50, 430], [62, 420]],
      [[33, 453], [48, 446], [60, 438]],
    ],
    { to: [28, 0, 120, 110], even: 0.5, gain: 1.1, turned: true, trim: 0, feather: [20, 0, 20, 10] },
  );
  e.soft('M-9 -4H185', 0, { width: 26, blur: 20, alpha: 0.9 });
  e.halves(88, () => {
    border(e, 'M58 -9Q30 40 44 118', 9, { kind: 'base', tone: 0.76 });
    engrave(e, 'M24 34q-8 30 2 58', 1.6, 0.8);
  });
  ridge(e, 'M88 6V108', 3);
  engrave(e, 'M70 40l9 7l-3 8M112 70l-8 9', 1.6, 0.8);
  e.stain('M50 90H126', 'rust', { width: 16, blur: 18, alpha: 0.5 });
  border(e, 'M-9 116H185', 20);
  for (const x of [26, 68, 108, 150]) e.rivet(x, 115, 3);
});
rich('lion-knuckle', 64, 64, (e) => {
  grained(e, 'steel', 'gold');
  e.wash('base', 0.5, 0.74, 0.5);
  e.soft('M-9 -2H73', 0, { width: 18, blur: 12, alpha: 0.9 });
  ridge(e, 'M32 6V46', 2.6);
  for (const x of [2, 62]) e.soft(`M${x} -9V73`, 0, { width: 9, blur: 10, alpha: 0.8 });
  border(e, 'M-9 55H73', 15);
});
// The glove leaves the fingers free. The back of the hand is above, four fingers and the thumb below.
rich('lion-glove', 240, 176, (e) => {
  e.grain('base', ...swatches.hide.slice(1));
  e.grain('accent', 'skin', [238, 62, 10, 8], { force: 0.4 });
  e.wash('base', 0.84, 0.8, 0.74, 0.76);
  e.creases([[20, 30, 90, 8, 10], [120, 52, 90, -8, 10], [30, 80, 180, 8, 10]]);
  for (const x of [38, 158]) e.stitches(`M${x} -6Q${x + 8} 50 ${x} 112`, 0.9);
  for (let i = 0; i < 5; i++) {
    const x = 48 * i;
    e.fill(`M${x} 111H${x + 48}V182H${x}Z`, { stops: [[0, 0.52], [1, 0.42]], y0: 111, y1: 140 });
    e.fill(
      `M${x} 138H${x + 48}V182H${x}Z`,
      { stops: [[0, 0.62], [0.5, 0.84], [1, 0.74]], y0: 138, y1: 176 },
      'accent',
    );
    e.line(`M${x} 137H${x + 48}`, 0.05, 3, 0.9);
    e.line(`M${x} 134H${x + 48}`, 0.9, 1.6, 0.7);
    e.soft(`M${x + 10} 156H${x + 38}`, 0.1, { width: 1.5, blur: 3, alpha: 0.7 });
  }
});
rich('lion-lace', 176, 72, (e) => {
  grained(e, 'steel', 'gold');
  e.wash('base', 0.4, 0.6);
  e.lay(
    [
      [[96, 774], [104, 769], [112, 767], [122, 771], [131, 781]],
      [[95, 794], [102, 791], [111, 789], [124, 795], [135, 807]],
    ],
    { even: 0.35, trim: 0, gain: 1.1 },
  );
  // In the shadow of the plate above, and dimmer down on the welt.
  e.soft('M-9 -4H185', 0, { width: 24, blur: 16, alpha: 0.9 });
  for (const x of [2, 174]) e.soft(`M${x} -6V80`, 0, { width: 22, blur: 22, alpha: 0.5 });
  e.soft('M50 40Q88 30 126 40', 1, { width: 12, blur: 14, alpha: 0.6 });
  ridge(e, 'M88 10V54', 3);
  engrave(e, 'M30 26l16 9M138 22l-9 14l5 8', 1.6, 0.6);
  border(e, 'M-9 64H185', 15);
  for (const x of [24, 66, 110, 152]) e.rivet(x, 63, 2.6);
});
// The heavy boots of the warrior: a stitched toe cap of brown leather, the heel, and the sole.
rich('lion-toe', 192, 192, (e) => {
  grained(e, 'leather');
  e.wash('base', 0.4, 0.62, 0.8, 0.62, 0.4);
  e.stain('M-9 -9H201V46H-9ZM-9 146H201V201H-9Z', 'umber', { blur: 26, alpha: 0.6 });
  // Rubbed pale on top of the toes, golden where the sun meets it.
  e.stain('M112 56Q150 96 112 136', 'gold', { width: 20, blur: 24, alpha: 0.7 });
  e.soft('M104 62Q138 96 104 130', 1, { width: 16, blur: 18, alpha: 0.65 });
  e.soft('M-9 2H140Q190 96 140 190H-9', 0, { width: 18, blur: 18, alpha: 0.7 });
  e.soft('M192 60V132', 0, { width: 12, blur: 16, alpha: 0.6 });
  // Cracks where it bends, scuffs at the tip.
  const cracks = [[76, 40, 10], [82, 122, 9], [104, 26, 8], [118, 152, 8], [140, 72, 7], [146, 112, 8]];
  for (const [x, y, w] of cracks)
    engrave(e, `M${x} ${y}q${w} ${w * 1.2} ${w * 0.3} ${w * 2.6}`, 1.8, 0.75);
  // The seam of the toe cap, in the shadow of the last plate.
  e.soft('M-9 -9V201', 0, { width: 44, blur: 22, alpha: 0.9 });
  e.soft('M58 -9Q74 96 58 201', 0, { width: 9, blur: 8, alpha: 0.9 });
  e.line('M56 -9Q72 96 56 201', 0.03, 2.4, 0.95);
  e.line('M60 -9Q76 96 60 201', 0.94, 2.6, 0.85);
  for (const x of [66, 73]) e.stitches(`M${x} -6Q${x + 16} 96 ${x} 198`, 0.85);
});
// The sole from below, heel to toe: nailed layers of hide, bright enough to be seen in its own shade.
rich('lion-sole', 208, 96, (e) => {
  grained(e, 'leather');
  e.wash('base', 0.66, 0.82, 0.86, 0.82, 0.66);
  e.stain('M-9 -9H217V105H-9Z', 'umber', { alpha: 0.2 });
  const at = chance(5);
  // Trodden pale under the heel and the ball of the foot, with grit worked into it.
  e.soft('M8 48H36M124 48H176', 1, { width: 40, blur: 26, alpha: 0.4 });
  for (let i = 0; i < 30; i++)
    engrave(e, `M${208 * at(i)} ${96 * at(i + 40)}l${6 + 12 * at(i + 9)} ${6 * at(i + 70) - 3}`, 1.4, 0.55);
  // The hollow of the arch behind the edge of the heel.
  e.soft('M58 -9V105', 0, { width: 26, blur: 16, alpha: 0.75 });
  e.line('M47 -9V105', 0.03, 3.4, 1);
  e.line('M43 -9V105', 0.98, 3, 0.8);
  engrave(e, 'M82 -9V105', 2, 0.8);
  for (const y of [11, 85]) {
    e.line(`M-9 ${y}H217`, 0.1, 5, 0.75);
    e.stitches(`M60 ${y}H212`, 0.98);
  }
  for (const y of [22, 40, 56, 74]) e.rivet(10, y, 2.6);
  for (const x of [22, 34, 100, 120, 140]) for (const y of [22, 74]) e.rivet(x, y, 2.4);
  e.soft('M-9 0H217M-9 96H217', 0, { width: 6, blur: 6, alpha: 0.8 });
});
rich('lion-heel', 128, 160, (e) => {
  grained(e, 'leather');
  e.wash('base', 0.5, 0.66, 0.74, 0.66, 0.5);
  e.stain('M-9 -9H137V169H-9Z', 'umber', { blur: 4, alpha: 0.45 });
  for (const y of [40, 120]) e.soft(`M20 ${y}Q70 ${y - 12} 130 ${y}`, 1, { width: 14, blur: 18, alpha: 0.4 });
  for (const s of [1, -1])
    e.within([0, 80, 1, s], () => {
      engrave(e, 'M88 80Q56 40 92 6', 2.4);
      e.within([-6, 0], () => e.stitches('M88 80Q56 40 92 6', 0.9));
      engrave(e, 'M34 60q16 -8 22 -24M104 60q-8 -16 4 -30', 1.8, 0.7);
      e.soft('M-9 82H137', 0, { width: 14, blur: 12, alpha: 0.8 });
    });
  e.soft('M128 -9V169', 0, { width: 22, blur: 16, alpha: 0.8 });
});
rich('lion-tread', 384, 64, (e) => {
  grained(e, 'leather');
  e.wash('base', 0.7, 0.42, 0.34, 0.2);
  e.stain('M-9 14H393V73H-9Z', 'umber', { blur: 6, alpha: 0.75 });
  // The welt with its thread, then layers of hide worn at the corners.
  e.line('M-9 6H393', 0.95, 3, 0.8);
  e.stitches('M-9 11H393', 0.95);
  e.line('M-9 17H393', 0.02, 3, 0.95);
  e.line('M-9 21H393', 0.8, 1.6, 0.6);
  for (const y of [29, 37]) engrave(e, `M-9 ${y}H393`, 1.6, 0.7);
  const at = chance(9);
  for (let i = 0; i < 26; i++)
    engrave(e, `M${384 * at(i)} ${24 + 12 * at(i + 40)}l${3 + 5 * at(i + 9)} 7`, 1.5, 0.7);
});
rich('lion-boot', 288, 144, (e) => {
  grained(e, 'leather');
  const side = [
    [[299, 800], [310, 812], [328, 827], [358, 827], [388, 832]],
    [[299, 822], [311, 826], [332, 838], [366, 838], [392, 840]],
    [[299, 835], [314, 837], [332, 847], [368, 849], [394, 845]],
  ];
  const paint = { dye: 'leather', trim: 0, even: 0.5 };
  e.lay([...side].reverse(), { ...paint, to: [0, 0, 288, 72] });
  e.lay(side, { ...paint, to: [0, 72, 288, 72] });
  // Creases over the instep, and the seam of the toe cap.
  for (const x of [84, 110, 134]) engrave(e, `M${x} 20Q${x + 12} 72 ${x} 124`, 2, 0.7);
  // Worn and bronzed: dark where it bends, pale where it has rubbed against stirrups and stones.
  e.stain('M150 -9H297V153H150Z', 'umber', { width: 0, blur: 20, alpha: 0.75 });
  e.soft('M160 -9V153M184 -9Q190 72 184 153M297 20Q262 72 297 124', 0, { width: 14, blur: 16, alpha: 0.6 });
  const cracks = [
    [158, 34, 9],
    [166, 92, 8],
    [178, 48, 8],
    [186, 104, 7],
    [226, 40, 9],
    [236, 96, 9],
    [252, 62, 8],
  ];
  for (const [x, y, w] of cracks)
    engrave(e, `M${x} ${y}q${w} ${w * 1.3} ${w * 0.4} ${w * 3}`, 1.8, 0.75);
  e.stain('M222 44Q252 72 224 104', 'gold', { width: 14, blur: 14, alpha: 0.8 });
  e.soft('M228 50Q246 72 228 96', 1, { width: 9, blur: 12, alpha: 0.6 });
  e.soft('M206 -6Q218 72 206 150', 0, { width: 6, blur: 8, alpha: 0.8 });
  e.line('M210 -6Q222 72 210 150', 0.92, 2.4, 0.8);
  e.within([8, 0], () => e.stitches('M206 6Q218 72 206 138', 0.8));
  for (const y of [8, 136]) e.soft(`M-9 ${y}H297`, 0, { width: 14, blur: 12, alpha: 0.8 });
  // A strap over the instep with its buckle, and gold along the seam of the toe cap.
  e.slab('M118 -9H140V153H118Z', lit(0.66, 0.5, 0.36, 0, 144), { drop: 0.9 });
  e.stitches('M122 -6V150M136 -6V150', 0.8);
  for (const y of [34, 110]) {
    border(e, `M115 ${y - 11}H143V${y + 11}H115Z`, 5);
    e.line(`M129 ${y - 11}V${y + 3}`, 0.95, 2.6, 1, 'trim');
  }
  border(e, 'M205 -9Q217 72 205 153', 9);
});
// Royal blue with gold needlework.
const embroidered = { dye: 'blue', trim: (r, g, b) => ease(-0.04, 0.12, r - b), pure: 0.55, even: 0.25 };
// Gold needlework of the painted tabard, laid onto cloth of any colour without the blue around it. Where a
// garment widens on its way down, `narrow` says by how much each row is drawn in, so that a figure keeps its
// proportions.
const needlework = (e, from, to, narrow = () => 1) => {
  const cloth = e.flush().slice();
  e.lay(from, { to, ...embroidered });
  const { art } = e,
    { width } = e.light.canvas,
    bleed = (width - e.w) / 2,
    [left, top, wide, high] = to,
    middle = bleed + left + wide / 2,
    last = 4 * (width - 1);
  for (let y = top; y < top + high + 2 * bleed; y++) {
    const at = 4 * width * y,
      row = art.slice(at, at + 4 * width),
      k = narrow(y - bleed);
    for (let x = 0; x < width; x++) {
      const from = middle + (x - middle) * k,
        near = floor(from),
        a = min(last, max(0, 4 * near)),
        b = min(last, a + 4),
        // Slivers of the painted border stand at either edge. They stay behind.
        inside = ease(0, 5, 0.44 * wide - abs(from - middle)),
        gold = inside && ease(0.6, 0.86, lerp(row[a + 3], row[b + 3], from - near)) * inside,
        i = at + 4 * x;
      for (let c = 0; c < 4; c++)
        art[i + c] = lerp(cloth[i + c], lerp(row[a + c], row[b + c], from - near), gold);
    }
  }
};
const rampant = [[[215, 410], [281.5, 410]], [[215, 538], [281.5, 538]]],
  leafwork = [[[208, 546], [286, 546]], [[208, 634], [286, 634]]];
rich('lion-tabard', 176, 448, (e) => {
  grained(e, 'blue', 'gold');
  e.wash('base', 0.36, 0.5, 0.56, 0.5, 0.5);
  e.folds([[50, -6, 150, 10, 20], [92, -6, 160, 0, 26], [128, -6, 150, -8, 20]]);
  for (const x of [9, 167]) e.band(`M${x} -6V120`, 18, { body: 0.6 });
  e.lay(
    [
      [[207, 392], [227, 392], [246, 392], [265, 392], [287, 392]],
      [[201, 590], [223, 590], [247, 590], [270, 590], [293, 590]],
      [[199, 612], [222, 640], [247, 668], [270, 640], [294, 612]],
    ],
    { ...embroidered, to: [0, 56, 176, 392], vs: [0, 0.76, 1], feather: [0, 36, 0, 0] },
  );
  // The gold border, once more by hand.
  for (const s of [0, 1])
    e.within([s * 176, 0, s ? -1 : 1, 1], () => {
      for (const [x, tone, w] of [[2, 0.95, 3], [19, 0.95, 2.2], [22, 0.03, 2.4]])
        e.line(`M${x} -6V368`, tone, w, 0.8);
      for (const y of [58, 140, 226, 300]) engrave(e, `M3 ${y}L18 ${y + 6}`, 1.4, 0.6);
    });
});
rich('lion-shield', 256, 320, (e) => {
  grained(e, 'blue', 'gold');
  e.wash('base', 0.8, 0.72, 0.62, 0.46);
  needlework(e, rampant, [46, 46, 164, 214]);
  e.line('M20 30Q128 0 236 30L226 170Q200 262 128 306Q56 262 30 170Z', 0.03, 6, 0.8);
  e.line('M20 30Q128 0 236 30L226 170Q200 262 128 306Q56 262 30 170Z', 0.7, 3, 1, 'trim');
});
// The blade lies tip up, from one edge over the ridge to the other.
rich('lion-blade', 80, 288, (e) => {
  grained(e, 'steel', 'gold');
  // Its flats are dark, with a deep fuller between them, and the ground edges catch the light.
  e.wash('base', 0.46, 0.4, 0.36, 0.28);
  e.fill('M20 -9H60V297H20Z', { stops: [[0, 0.34], [0.6, 0.27], [1, 0.2]], y0: 0, y1: 288 });
  worn(e, 11, 26);
  e.fill('M32 26L40 8L48 26V297H32Z', { stops: [[0, 0.2], [1, 0.1]], y0: 0, y1: 288 });
  e.line('M33 27V297', 0.02, 3, 0.9);
  e.line('M48 27V297', 0.9, 2, 0.8);
  e.fill('M37.5 40H42.5V290H37.5Z', 0.6, 'accent');
  for (const s of [0, 1])
    e.within([s * 80, 0, s ? -1 : 1, 1], () => {
      e.line('M20 -6V294', 0.02, 2.4, 0.9);
      e.line('M17 -6V294', 0.86, 1.6, 0.7);
      e.line('M2 -6V294', 1, 3.4, 0.95);
    });
  // Nicks from old fights.
  for (const [x, y] of [[3, 60], [77, 104], [3, 168], [77, 214]])
    e.line(`M${x - 5} ${y - 3}l10 6`, 0.04, 2, 0.8);
  // Gold runs up the ridge from the hilt.
  const flame = 'M40 176L48 214L46 232L60 258L50 297H30L20 258L34 232L32 214Z';
  e.fill(flame, lit(0.7, 0.6, 0.44, 176, 288), 'trim');
  e.line(flame, 0.04, 2.4, 0.9);
  e.within([-0.8, -1], () => e.line(flame, 0.95, 1.2, 0.7));
  engrave(e, 'M40 190V290M40 240l12 14M40 240l-12 14', 2);
});
// Four locks side by side, roots at the top. Each is made of strands that part and join on their way down,
// dark between them, and its end is lit by the sun.
rich('lion-hair', 384, 320, (e) => {
  e.grain('base', 'umber', [214, 14, 24, 12], { force: 0 });
  e.wash('base', 0.34, 0.5, 0.58, 0.66, 0.92);
  for (const n of [0, 1, 2, 3]) {
    const at = chance(n + 2),
      hair = (k, bend = 1, from = -9) => {
        const x = 96 * (n + k),
          bow = 9 * bend * sin(k * 5 + n * 2.1);
        return `M${x} ${from}C${x + bow} ${from + 100} ${x - bow} 210 ${lerp(x, 96 * (n + 0.5), 0.5)} 332`;
      };
    e.clip(`M${96 * n} -9h96v338h-96Z`, () => {
      for (let i = 0; i < 6; i++) {
        const k = (i + 0.35 + 0.3 * at(i)) / 6,
          bend = 0.6 + at(i + 9),
          alpha = 0.32 + 0.3 * at(i + 5);
        e.soft(hair(k + 0.07, bend), 1, { width: 6 + 5 * at(i + 20), blur: 9, alpha });
        e.soft(hair(k - 0.02, bend), 0, { width: 5 + 4 * at(i + 30), blur: 7, alpha: 0.6 });
        e.line(hair(k - 0.02, bend), 0.08, 1.6, 0.4);
      }
      for (let i = 0; i < 44; i++) {
        const dark = i % 5 < 2;
        e.line(
          hair(at(i + 50), 0.6 + at(i + 60), 250 * at(i + 40) - 90),
          dark ? 0.06 : 0.98,
          0.8 + 0.7 * at(i + 80),
          (dark ? 0.3 : 0.2) + 0.2 * at(i + 70),
        );
      }
      // Shine where the lock bends.
      const y = 76 + 26 * at(n + 3);
      e.soft(`M${96 * n - 6} ${y}q54 26 108 0`, 1, { width: 26, blur: 28, alpha: 0.3 });
    });
    for (let i = 0; i < 4; i++)
      e.stain(hair(0.16 + 0.22 * i, 1, 130 + 60 * at(i + 90)), 'gold', { width: 9, blur: 12, alpha: 0.5 });
  }
  e.stain('M-6 250H390V332H-6Z', 'gold', { blur: 50, alpha: 0.9 });
  for (const x of [0, 96, 192, 288, 384]) e.soft(`M${x} -9V330`, 0, { width: 10, blur: 11, alpha: 0.8 });
  e.soft('M-9 -4H393', 0, { width: 44, blur: 36, alpha: 0.6 });
});
// One link of a braid, from the middle of the plait (left) around to its back: thick strands that slant down
// into the middle, each lying over the next.
rich('lion-braid', 64, 96, (e) => {
  e.grain('base', 'umber', [214, 14, 24, 12], { force: 0.15 });
  e.wash('base', 0.4, 0.56, 0.5);
  const slant = (y) => `M-6 ${y + 44}Q24 ${y + 14} 74 ${y}`;
  for (const y of [-46, 2, 50]) {
    e.soft(slant(y + 22), 1, { width: 18, blur: 14, alpha: 0.6 });
    for (const k of [9, 14, 19, 24, 29, 34, 39]) e.line(slant(y + k), k % 2 ? 0.98 : 0.04, 1.3, 0.4);
    e.soft(slant(y), 0, { width: 11, blur: 7, alpha: 0.95 });
    e.line(slant(y), 0.02, 3, 0.95);
    e.line(slant(y + 4), 0.96, 1.6, 0.6);
  }
  e.soft('M0 -9V105M64 -9V105', 0, { width: 9, blur: 9, alpha: 0.8 });
});
// The cloak: heavy folds, a great lion and the fine gold hem of the painting.
// How wide a cloak hangs, as a share of the shoulders, from the collar to the hem.
const spreadOf = (v) => look([[0, 0.5], [0.12, 0.86], [0.4, 1.08], [0.7, 1.55], [1, 2.05]], v)[0];
// Everything is laid out for a cell 512 wide, and shrinks with a smaller one.
const cloaked = (e, figure) => {
  const k = e.w / 512,
    all = [0, 0, k];
  const glaze = (d, dye, { width, blur, alpha }) => {
    const path = new Path2D();
    path.addPath(new Path2D(d), { a: k, d: k });
    e.stain(path, dye, { width: width * k, blur: blur * k, alpha });
  };
  grained(e, 'blue', 'gold');
  e.wash('base', 0.7, 0.78, 0.8, 0.74);
  // The nap of heavy cloth, brushed downward.
  const at = chance(31),
    nap = (from, n) =>
      Array.from({ length: n }, (_, i) => {
        const [x, y] = [512 * at(from + i), 400 * at(from + i + 70)];
        return `M${x} ${y}q${8 * at(i + 9) - 4} ${20 + 40 * at(i + 5)} 0 ${50 + 70 * at(i + 5)}`;
      }).join('');
  e.within(all, () => {
    e.soft(nap(0, 34), 0, { width: 5, blur: 8, alpha: 0.3 });
    e.soft(nap(40, 34), 1, { width: 4, blur: 8, alpha: 0.22 });
  });
  figure();
  e.within(all, () => {
    // Five great rolls of cloth, each lit on the side of the sun, with deep shade between them.
    for (const x of [-1, 0, 1, 2, 3, 4, 5].map((i) => 102.4 * i)) {
      const side = 0.12 * (x - 256),
        down = (dx) => `M${x + dx - side} 12Q${x + dx - side * 0.2} 160 ${x + dx} 448`;
      e.soft(down(0), 0, { width: 20, blur: 24, alpha: 0.75 });
      e.soft(down(3), 0, { width: 5, blur: 8, alpha: 0.7 });
      e.soft(down(34), 1, { width: 16, blur: 26, alpha: 0.5 });
      e.soft(down(30), 1, { width: 4, blur: 9, alpha: 0.4 });
      e.soft(down(78), 0, { width: 20, blur: 28, alpha: 0.35 });
    }
    e.soft('M-6 6H518', 0, { width: 24, blur: 24, alpha: 0.6 });
  });
  // Violet in the shade, and the low sun along the edge of every other roll.
  glaze(
    'M88 40Q92 200 90 380M290 60V380M396 60Q394 220 398 380M192 160V380',
    'crimson',
    { width: 24, blur: 30, alpha: 0.4 },
  );
  glaze(
    'M8 30V390M112 60Q108 240 110 390M314 120Q310 260 316 390',
    'gold',
    { width: 5, blur: 7, alpha: 0.95 },
  );
  e.within(all, () => {
    e.soft('M9 30V390M113 80Q109 240 111 390', 1, { width: 2.4, blur: 5, alpha: 0.8 });
    // A fine border of gold with triangles of blue left open in it, as in the painting.
    e.soft('M-6 415H518', 0, { width: 8, blur: 10, alpha: 0.9 });
    e.fill('M-6 418H518V460H-6Z', { stops: [[0, 0.86], [0.5, 0.62], [1, 0.44]], y0: 418, y1: 444 }, 'trim');
    const teeth = Array.from({ length: 27 }, (_, i) => {
      const x = 20 * i - 10;
      return `M${x + 1} 435.5H${x + 15}L${x + 8} 425ZM${x + 11} 424.5H${x + 25}L${x + 18} 435Z`;
    }).join('');
    e.fill(teeth, 0.42);
    e.line(teeth, 0.03, 1, 0.9);
    for (const y of [420, 440]) {
      e.line(`M-6 ${y}H518`, 0.02, 5.4, 1);
      e.line(`M-6 ${y}H518`, 0.62, 4, 1, 'trim');
      e.line(`M-6 ${y - 1.1}H518`, 0.99, 1.5, 0.95);
    }
    for (const x of [4, 508]) border(e, `M${x} -6V440`, 7);
    for (const x of [7, 505]) border(e, `M${x} -6V440`, 12);
  });
};
// A rampant lion between the shoulders. Whoever carries a shield there has it on the shield.
rich('lion-cloak', 576, 512, (e) => {
  const narrow = (y) => spreadOf(y / 512) / spreadOf(118 / 512);
  cloaked(e, () => needlework(e, rampant, [85, 118, 406, 226], narrow));
});
rich('lion-cape', 576, 512, (e) => cloaked(e, () => {}));
rich('lion-collar', 256, 72, (e) => {
  grained(e, 'blue', 'gold');
  e.wash('base', 0.7, 0.6, 0.4);
  e.creases([[0, 46, 110, 10, 14], [146, 46, 110, 10, 14]]);
  border(e, 'M8 81V9H248V81', 17);
  engrave(e, 'M1 1L16 17M255 1L240 17', 2);
});

// ——— The other callings ——— Hunters, mages and clerics of the same people wear leather and cloth, but from
// the same workshops: the gold, the leaves and the lion of the painting come back on everything. Half of a
// spray of leaves: a stem with a curled end and the leaves along it, growing upward from 0, 0.
const stem = 'M0 0C4 -34 34 -40 36 -70C36 -92 12 -96 10 -80C10 -70 22 -68 23 -77';
const sprout =
  'M7 -24C20 -34 38 -30 50 -12C32 -8 14 -8 7 -24ZM26 -46C42 -60 62 -54 72 -38C54 -32 36 -30 26 -46Z' +
  'M3 -16C-10 -22 -18 -40 -14 -56C-2 -46 6 -32 3 -16ZM30 -62C18 -66 8 -58 6 -46C18 -44 28 -50 30 -62Z';
const starry =
  'M0 -50L9 -14L30 -30L14 -9L42 0L14 9L30 30L9 14L0 50L-9 14L-30 30L-14 9L-42 0L-14 -9L-30 -30L-9 -14Z';
const sunny =
  Array.from({ length: 12 }, (_, i) => {
    const [a, r] = [(i * PI) / 6, i % 2 ? 38 : 50];
    const at = (turn, far) => `${(sin(a + turn) * far).toFixed(1)} ${(-cos(a + turn) * far).toFixed(1)}`;
    return `M${at(-0.17, 25)}L${at(0, r)}L${at(0.17, 25)}Z`;
  }).join('') + 'M0 -20a20 20 0 1 0 .1 0Z';
// Gold thread, raised above the cloth: a shadow, a dark edge, the thread and the light along its upper side.
const stitched = (e, d, { width = 0, tone = 0.66 } = {}) => {
  e.soft(d, 0, { width: width + 5, blur: 7, alpha: 0.6, dy: 3 });
  e.line(d, 0.04, width + 3.4, 0.9);
  if (width) e.line(d, tone, width, 1, 'trim');
  else e.fill(d, tone, 'trim');
  e.within([-0.5, -0.7], () => e.line(d, 0.96, 1, 0.7));
};
const sprays = (e, spots, draw) => {
  for (const [x, y, sx, sy = abs(sx)] of spots) for (const s of [-1, 1]) e.within([x, y, s * sx, sy], draw);
};
const embroider = (e, ...spots) =>
  sprays(e, spots, () => {
    stitched(e, stem, { width: 4.6 });
    stitched(e, sprout);
  });
// The same leaves pressed into leather with a hot iron.
const tooled = (e, ...spots) =>
  sprays(e, spots, () => {
    e.fill(sprout, 0.36, null);
    engrave(e, stem + sprout, 2.4, 0.8);
  });
const emblem = (e, d, x, y, size) => e.within([x, y, size / 100], () => stitched(e, d));
// A band of the second colour between two gold borders, with leaves and lozenges along it.
const orphrey = (e, y, high, step, w = 10) => {
  e.fill(
    `M-9 ${y}H${e.w + 9}V${y + high}H-9Z`,
    { stops: [[0, 0.6], [1, 0.42]], y0: y, y1: y + high },
    'accent',
  );
  for (let x = step / 2; x < e.w; x += step) {
    embroider(e, [x, y + high * 0.86, high / 125]);
    const [w, h] = [high * 0.14, high * 0.26];
    stitched(e, `M${x + step / 2} ${y + high * 0.24}l${w} ${h}l${-w} ${h}l${-w} ${-h}Z`);
  }
  for (const at of [y, y + high]) border(e, `M-9 ${at}H${e.w + 9}`, w);
};

// Worked leather, laced down the front over dyed cloth.
rich('lion-jerkin', 448, 288, (e) => {
  grained(e, 'leather', 'gold', 'blue');
  e.wash('base', 0.74, 0.64, 0.5, 0.4);
  const at = chance(9);
  for (let i = 0; i < 20; i++)
    engrave(e, `M${448 * at(i)} ${288 * at(i + 40)}l${6 + 12 * at(i + 8)} ${8 * at(i + 60) - 4}`, 1.2, 0.4);
  // The back: two panels sewn along the spine.
  e.back(() => {
    e.stitches('M6 40V200', 0.86);
    engrave(e, 'M0 30V210', 3);
    tooled(e, [58, 128, 0.62]);
    border(e, 'M-6 38Q60 30 92 62Q80 130 64 190', 8);
  });
  e.front(() => {
    // The breast swells out from under a yoke that runs over the shoulder.
    e.soft('M62 78m-40 0a40 26 0 1 0 80 0a40 26 0 1 0 -80 0', 1, { blur: 34, alpha: 0.4 });
    tooled(e, [66, 112, 0.66]);
    border(e, run([[28, 20], [40, 34], [84, 42], [116, 66], [122, 110], [106, 160], [92, 200]]), 9);
    e.stitches(run([[44, 48], [80, 54], [103, 72], [108, 108], [94, 156], [82, 194]]), 0.86);
    // Straps of thicker hide run around the ribs.
    for (const y of [138, 164]) {
      e.slab(
        `M12 ${y}L92 ${y + 6}L88 ${y + 25}L12 ${y + 20}Z`,
        lit(0.72, 0.54, 0.38, y, y + 24),
        { drop: 0.8 },
      );
      e.stitches(`M18 ${y + 5}L86 ${y + 10}`, 0.86);
      e.rivet(80, y + 16, 3.6);
    }
  });
  // Cloth behind the laces.
  e.fill('M206 -9H242L236 190H212Z', { stops: [[0, 0.62], [1, 0.4]], y0: 0, y1: 190 }, 'accent');
  e.halves(224, () => {
    e.soft('M16 -9L11 190', 0, { width: 9, blur: 9, alpha: 0.9 });
    e.line('M17 -9L12 190', 0.92, 3, 0.8);
  });
  for (let y = 52; y < 186; y += 17) {
    e.line(`M205 ${y}L243 ${y + 14}M243 ${y}L205 ${y + 14}`, 0.03, 5.5, 0.9);
    e.line(`M205 ${y}L243 ${y + 14}M243 ${y}L205 ${y + 14}`, 0.7, 3, 1, 'trim');
    for (const x of [203, 245]) e.rivet(x, y, 3.4);
  }
  border(e, 'M-9 18H457', 12);
  for (let x = 14; x < 448; x += 42) e.rivet(x, 18, 3.2);
});
// A plate of boiled leather with a gilded edge.
rich('lion-hide', 224, 144, (e) => {
  grained(e, 'leather', 'gold');
  e.wash('base', 0.7, 0.72, 0.56, 0.44);
  e.soft('M-9 -4H233', 0, { width: 36, blur: 26, alpha: 0.8 });
  tooled(e, [112, 110, 0.9]);
  engrave(e, 'M20 -9V108H204V-9', 2, 0.7);
  e.stitches('M27 -9V101H197V-9', 0.88);
  // As on the shaft below, the gold runs off the picture.
  border(e, 'M6 -9V134H218V-9', 26);
  for (const [x, y] of [[9, 44], [9, 92], [60, 133], [112, 133], [164, 133], [215, 92], [215, 44]])
    e.rivet(x, y, 4);
});
// A shaft of leather with two buckled straps, for a boot or a bracer. The outside of the limb is in the
// middle.
rich('lion-shaft', 288, 192, (e) => {
  grained(e, 'leather', 'gold');
  e.wash('base', 0.7, 0.6, 0.5, 0.44);
  e.creases([
    [10, 60, 110, 10, 14],
    [180, 84, 100, -10, 14],
    [10, 128, 120, -8, 13],
    [170, 142, 110, 10, 13],
  ]);
  tooled(e, [144, 156, 1.06]);
  for (const y of [58, 128]) {
    e.slab(`M-9 ${y - 9}H297V${y + 9}H-9Z`, lit(0.62, 0.46, 0.32, y - 9, y + 9), { drop: 0.9 });
    for (const x of [56, 232]) {
      border(e, `M${x - 10} ${y - 12}h20v24h-20Z`, 6);
      e.line(`M${x - 10} ${y}h14`, 0.95, 2.6, 1, 'trim');
    }
  }
  // The gold runs off the picture, because the rim of the leather is painted with its outermost row.
  border(e, 'M-9 8H297', 26);
  border(e, 'M-9 184H297', 25);
  for (const x of [28, 100, 188, 260]) for (const y of [9, 183]) e.rivet(x, y, 4);
});
// A long feather, quill at the top.
rich('lion-feather', 64, 176, (e) => {
  e.wash('base', 0.3, 0.5, 0.66, 0.5);
  for (let y = -20; y < 190; y += 7)
    for (const s of [-1, 1]) {
      e.line(`M32 ${y}Q${32 + 16 * s} ${y + 10} ${32 + 34 * s} ${y + 34}`, y % 3 ? 0.08 : 0.94, 1.8, 0.45);
    }
  for (const y of [44, 84, 122]) e.soft(
    `M-6 ${y + 12}L32 ${y}L70 ${y + 12}`,
    0,
    { width: 12, blur: 8, alpha: 0.75 },
  );
  e.soft('M-6 176H70', 0, { width: 40, blur: 22, alpha: 0.8 });
  e.line('M32 -9V186', 0.04, 5, 0.8);
  e.line('M31.4 -9V186', 0.96, 2.4, 1);
});

// The bodice of a robe, with a long panel of the second colour down its middle.
rich('lion-vest', 448, 288, (e) => {
  grained(e, 'blue', 'gold');
  e.wash('base', 0.72, 0.64, 0.54, 0.44);
  e.back(() => {
    e.folds([[40, 30, 210, 10, 20], [84, 30, 210, -14, 18]]);
    embroider(e, [0, 150, 0.8]);
    border(e, 'M-6 44Q70 40 100 76Q86 140 74 210', 10);
  });
  e.front(() => {
    e.soft('M70 78m-36 0a36 24 0 1 0 72 0a36 24 0 1 0 -72 0', 1, { blur: 34, alpha: 0.35 });
    e.folds([[74, 100, 230, -34, 20], [104, 80, 230, -40, 18]]);
    embroider(e, [80, 132, 0.6]);
    e.fill(
      run([[-2, -9], [46, 20], [40, 90], [24, 170], [30, 300], [-2, 300]]) + 'Z',
      lit(0.72, 0.56, 0.42, 10, 230),
      'accent',
    );
    border(e, run([[48, 14], [46, 40], [38, 100], [25, 168], [30, 300]]), 11);
    // A stole lies over the shoulders and is caught at the breast.
    border(e, run([[62, 14], [94, 40], [118, 84], [120, 130], [104, 190], [84, 240]]), 10);
  });
  for (const y of [112, 138, 164]) stitched(e, `M224 ${y - 10}l7 10l-7 10l-7 -10Z`);
  border(e, 'M-9 18H457', 14);
  for (let x = 14; x < 448; x += 42) e.rivet(x, 18, 3.4);
});
// Its skirt: deep folds, an open front and a broad embroidered hem.
rich('lion-robe', 512, 320, (e) => {
  grained(e, 'blue', 'gold');
  e.wash('base', 0.6, 0.66, 0.6, 0.5);
  e.halves(256, () => e.fill('M-2 -9H40L58 244H-2Z', lit(0.72, 0.6, 0.5, 0, 240), 'accent'));
  e.folds([
    [30, -9, 244, -8, 30], [84, -9, 244, -10, 34], [140, -9, 244, -8, 30], [188, -9, 244, -10, 26],
    [324, -9, 244, 10, 26], [372, -9, 244, 8, 30], [428, -9, 244, 10, 34], [482, -9, 244, 8, 30],
  ]);
  e.halves(256, () => border(e, 'M42 -9L62 244', 13));
  orphrey(e, 242, 62, 64, 11);
  e.fill('M-9 306H521V330H-9Z', 0.34);
});
// The panel that falls from the belt: a sign of the sky above, the leaves of the painted tabard below.
for (const [name, sign] of [['star', starry], ['sun', sunny]])
  rich('lion-stole-' + name, 144, 448, (e) => {
    grained(e, 'blue', 'gold');
    e.wash('base', 0.5, 0.64, 0.58, 0.5);
    e.folds([[48, -6, 400, 8, 22], [98, -6, 400, -8, 22]]);
    emblem(e, sign, 72, 74, 92);
    if (name === 'sun') needlework(e, rampant, [27, 138, 90, 158]);
    else {
      embroider(e, [72, 226, 0.66], [72, 300, 0.66]);
      for (const y of [140, 236]) stitched(e, `M72 ${y - 16}l10 16l-10 16l-10 -16Z`);
    }
    needlework(e, leafwork, [22, 316, 100, 112]);
    for (const x of [9, 135]) border(e, `M${x} -9V457`, 15);
  });
rich('lion-drape', 160, 256, (e) => {
  grained(e, 'blue', 'gold');
  e.wash('base', 0.76, 0.64, 0.52, 0.44);
  e.folds([[30, 0, 256, 20, 18], [84, 0, 256, -16, 20], [126, 10, 256, 14, 16]]);
  e.creases([[-4, 150, 90, 12, 14], [60, 176, 104, -12, 14], [0, 210, 100, 14, 14]]);
  orphrey(e, 92, 40, 40, 8);
});
// A wide cuff. Its outside is in the middle.
rich('lion-cuff', 288, 144, (e) => {
  grained(e, 'blue', 'gold');
  e.wash('base', 0.7, 0.6, 0.5, 0.42);
  e.folds([[40, -9, 80, 10, 20], [110, -9, 80, -8, 24], [180, -9, 80, 8, 24], [246, -9, 80, -10, 20]]);
  orphrey(e, 70, 58, 58, 11);
});
// Cloth stretched over a stiff plate, for the shoulders and the flaps of a robe.
rich('lion-mantle', 256, 176, (e) => {
  grained(e, 'blue', 'gold');
  e.wash('base', 0.66, 0.72, 0.6, 0.46);
  e.soft('M-9 -4H265', 0, { width: 34, blur: 26, alpha: 0.7 });
  embroider(e, [128, 132, 0.86], [44, 124, 0.5], [212, 124, 0.5]);
  border(e, 'M-9 26H265', 8);
  border(e, 'M10 -9V160H246V-9', 17);
  for (const [x, y] of [[10, 60], [10, 116], [70, 160], [128, 160], [186, 160], [246, 116], [246, 60]])
    e.rivet(x, y, 4);
});
// A gilded sun.
rich('lion-sun', 128, 128, (e) => {
  grained(e, 'gold');
  e.fill('M-9 -9H137V137H-9Z', { stops: [[0, 0.72], [1, 0.4]], y0: 0, y1: 128 }, 'trim');
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8;
    e.line(`M64 64L${64 + 80 * sin(a)} ${64 + 80 * cos(a)}`, i % 2 ? 0.04 : 0.97, 2.4, 0.8);
  }
  border(e, 'M64 34a30 30 0 1 0 .1 0Z', 10);
});
// Fur in four locks, side by side, tips down.
// A broad band of beaten gold: bevelled, cracked with age, and set with small lozenges.
const beaten = (e, y, high, seed = 3) => {
  const w = e.w + 9,
    low = y + high;
  e.soft(`M-9 ${y + high / 2}H${w}`, 0, { width: high + 6, blur: 10, alpha: 0.9, dy: 3 });
  e.fill(`M-9 ${y - 2}H${w}V${low + 2}H-9Z`, 0.03, 'trim');
  e.fill(
    `M-9 ${y}H${w}V${low}H-9Z`,
    { stops: [[0, 0.96], [0.14, 0.72], [0.5, 0.56], [0.82, 0.4], [1, 0.22]], y0: y, y1: low },
    'trim',
  );
  const [step, foot] = [y + high * 0.22, low - high * 0.2];
  for (const [at, tone, wide] of [
    [y + 1, 1, 2], [step, 0.05, 1.6], [step + 1.6, 0.95, 1.2], [foot, 0.05, 1.6], [foot + 1.6, 0.9, 1.2],
  ])
    e.line(`M-9 ${at}H${w}`, tone, wide, 0.9);
  const at = chance(seed);
  for (let x = 15, i = 0; x < e.w; x += 26, i++) {
    const [mid, h] = [y + high * 0.51, high * 0.2];
    const crack = `l${3 - 6 * at(i + 9)} ${high * 0.4}l${5 * at(i + 5) - 2} ${high * 0.5}`,
      lozenge = `M${x} ${mid - h}L${x + h * 1.7} ${mid}L${x} ${mid + h}L${x - h * 1.7} ${mid}Z`;
    if (i % 2) engrave(e, `M${x - 3 + 6 * at(i)} ${y + 1}` + crack, 1.6, 0.95);
    else e.slab(lozenge, lit(0.98, 0.7, 0.42, mid - h, mid + h), { kind: 'trim', width: 1.4 });
  }
  const patch = (x, w) => `M${e.w * x} ${y}v${high}h${w}v-${high}Z`;
  e.stain(patch(0.2, 30) + patch(0.7, 22), 'rust', { blur: 16, alpha: 0.6 });
};
// The tiers of a shoulder guard, in cloth or in tooled hide. The frame around them is a border of its own, so
// here they run on into its shadow.
const tiered = (e, draw) => {
  e.soft('M-9 -4H297', 0, { width: 34, blur: 26, alpha: 0.7 });
  draw();
  border(e, 'M-9 24H297', 8);
  beaten(e, 140, 26);
  e.fill('M-9 170H297V217H-9Z', 0.3);
  e.soft('M-9 174H297', 0, { width: 10, blur: 10, alpha: 0.9 });
  for (const x of [0, 288]) e.soft(`M${x} -9V217`, 0, { width: 18, blur: 18, alpha: 0.8 });
};
rich('lion-tier', 288, 192, (e) => {
  grained(e, 'blue', 'gold');
  e.wash('base', 0.66, 0.74, 0.6, 0.46);
  e.folds([[70, 30, 140, 16, 20], [200, 30, 140, -14, 20]]);
  tiered(e, () => embroider(e, [144, 118, 0.86], [52, 112, 0.5], [236, 112, 0.5]));
});
rich('lion-tooled', 288, 192, (e) => {
  grained(e, 'leather', 'gold');
  e.wash('base', 0.7, 0.74, 0.6, 0.46);
  tiered(e, () => {
    tooled(e, [144, 104, 0.95]);
    for (const [x, y, l] of [[40, 60, 18], [70, 104, 14], [214, 54, 16], [244, 100, 18]])
      engrave(e, `M${x} ${y}q${l} -6 ${l * 1.6} 3`, 1.8, 0.7);
    e.stitches('M-6 34H294', 0.9);
    e.stitches('M-6 131H294', 0.9);
  });
});
// Quilted lining, for whoever looks underneath.
rich('lion-quilt', 96, 96, (e) => {
  e.grain('base', ...swatches.blue.slice(1));
  e.wash('base', 0.95, 0.8);
  for (let x = -96; x < 192; x += 24)
    for (const d of [`M${x} -6L${x + 108} 102`, `M${x + 108} -6L${x} 102`]) {
      e.soft(d, 0, { width: 4, blur: 6, alpha: 0.8 });
      e.within([0, 5], () => e.soft(d, 1, { width: 3, blur: 6, alpha: 0.35 }));
      e.stitches(d, 0.7);
    }
});
// A crystal, tip up: three facets side by side, bright, deep and dark, broken twice along its length. The
// heart is dark and something stirs in it.
rich('lion-crystal', 128, 224, (e) => {
  const facet = (d, ...tones) => e.fill(d, lit(...tones, 0, 224));
  facet('M-9 -9H137V233H-9Z', 0.62, 0.2, 0.5);
  facet('M-9 -9H32V233H-9Z', 0.98, 0.62, 0.78);
  facet('M96 -9H137V233H96Z', 0.5, 0.26, 0.36);
  // The break below the tip and the one above the root catch the light the other way about.
  facet('M32 -9H96V75H32Z', 0.86, 0.66, 0.5);
  facet('M96 -9H137V75H96Z', 0.36, 0.3, 0.6);
  facet('M32 149H96V233H32Z', 0.1, 0.34, 0.6);
  e.soft('M64 84Q84 116 66 150Q46 120 64 84Z', 0, { blur: 22, alpha: 1 });
  // Splinters of light inside.
  for (const [d, tone, alpha] of [
    ['M40 82L58 96L44 140Z', 0.9, 0.5],
    ['M88 80L70 120L90 142Z', 0.75, 0.4],
    ['M50 150L64 132L80 152L66 186Z', 0.8, 0.5],
    ['M38 14L60 8L48 60Z', 1, 0.8], ['M8 90L24 80L20 150Z', 1, 0.6], ['M104 90L120 110L106 140Z', 0.7, 0.45],
  ]) {
    e.soft(d, tone, { blur: 5, alpha });
    e.line(d + 'Z', 1, 1.2, alpha * 0.8);
  }
  for (const d of ['M32 -9V233', 'M96 -9V233', 'M-9 75H137', 'M-9 149H137']) {
    e.soft(d, 1, { width: 4, blur: 8, alpha: 0.7 });
    e.line(d, 1, 2, 0.95);
  }
  e.line('M-9 -4V233M136 -9V233', 1, 5, 0.7);
  e.soft('M44 40l8 -14l4 26z', 1, { blur: 6, alpha: 1 });
});
rich('lion-fur', 192, 112, (e) => {
  e.grain('base', 'umber', [214, 14, 24, 12], { force: 0.2 });
  e.wash('base', 0.36, 0.56, 0.72, 0.86);
  const at = chance(4);
  for (let i = 0; i < 90; i++) {
    const lock = i % 4,
      x = 48 * (lock + at(i)),
      y = 100 * at(i + 30) - 30;
    e.line(
      `M${x} ${y}Q${lerp(x, 48 * lock + 24, 0.2)} ${y + 30} ${lerp(x, 48 * lock + 24, 0.7)} ${y + 62}`,
      i % 3 ? 0.06 : 0.96,
      1.6,
      0.5,
    );
  }
  for (const x of [0, 48, 96, 144, 192]) e.soft(`M${x} -9V121`, 0, { width: 9, blur: 10, alpha: 0.8 });
});
// Dark wood with gold wire wound around it.
rich('lion-haft', 64, 288, (e) => {
  grained(e, 'leather', 'gold');
  e.wash('base', 0.56, 0.5, 0.56);
  const at = chance(2);
  for (let i = 0; i < 26; i++)
    e.line(
      `M${64 * at(i)} ${288 * at(i + 40) - 60}q${6 * at(i + 9) - 3} 40 0 90`,
      i % 3 ? 0.08 : 0.9,
      1.6,
      0.6,
    );
  e.soft('M12 -9V297', 1, { width: 8, blur: 12, alpha: 0.4 });
  for (let y = -30; y < 300; y += 48) border(e, `M-6 ${y}L70 ${y + 34}`, 6);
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
// How far down the trunk the breastplate reaches, from the front (0) to the spine (1): over the belly it is
// cut away in two arches, and raised gold runs along them.
const arches = [
  [0, 0.375],
  [0.14, 0.4],
  [0.235, 0.46],
  [0.335, 0.51],
  [0.445, 0.545],
  [0.62, 0.54],
  [1, 0.52],
];
const onArch = (u) => look(arches, half(u))[0];
// The lower edge of the plate on the breast, told in the same way, and the seam of the one below it.
const seam = [[0, 0.318], [0.06, 0.312], [0.2, 0.3], [0.35, 0.278], [0.48, 0.25], [0.62, 0.235], [1, 0.235]];
const ribs = [[0.05, 0.345], [0.16, 0.366], [0.28, 0.392], [0.44, 0.41], [0.62, 0.4], [1, 0.4]];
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
