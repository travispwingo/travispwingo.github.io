// The armour of the warrior on the menu, piece by piece as it lies on the sheet. lionguard.js cuts it to the
// body.
import { outline, run } from './brushwork.js';
import { folio, strength } from './forge.js';
import { lit } from './garments.js';
import { look } from './rulers.js';

const { sin, cos, PI, abs, hypot, min, max, floor } = Math;
const { rich } = folio('human');

const lerp = (a, b, t) => a + (b - a) * t;
// Evenly spaced columns all the way around a limb.
const around = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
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
// The lower edge of the plate on the breast, told in the same way, and the seam of the one below it.
const seam = [[0, 0.318], [0.06, 0.312], [0.2, 0.3], [0.35, 0.278], [0.48, 0.25], [0.62, 0.235], [1, 0.235]];
const ribs = [[0.05, 0.345], [0.16, 0.366], [0.28, 0.392], [0.44, 0.41], [0.62, 0.4], [1, 0.4]];

export {
  lerp, swatches, grained, chance, worn, border, engrave, ridge, around, keep, kneeWidths, arches, seam,
};
