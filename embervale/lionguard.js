import * as outfit from './outfit.js';
import { arsenal, board, heater, reflect } from './armoury.js';
import { bind, bones } from './attire.js';
import { arch, outline, run, sym } from './brushwork.js';
import { flapPins, pattern, skirtPins } from './drapery.js';
import { footwear } from './footwear.js';
import { Flesh } from './builds.js';
import { bodiceSize, folio, strength, stuff } from './forge.js';
import { banner, cloaking, lit, sigil } from './garments.js';
import { mount, relief, tracing } from './ornaments.js';
import {
  arched,
  crescent,
  gem,
  peak,
  pelt,
  plated,
  quill,
  ridged,
  saddle,
  scaled,
  stone,
} from './pauldrons.js';
import { cast, loft, slate } from './plating.js';
import { both, cap, cowl, fan, lock, opening, outward, plait, ring } from './portraits.js';
import { ball, limb } from './sculpt.js';
import {
  add,
  blade,
  bodice,
  cord,
  cross,
  curve,
  ease,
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

// Heraldry, drawn from one half and mirrored.
const badge = {
  fill: [
    'M0 -96L8 -60L22 -70L20 -46L40 -44L26 -30L44 -20L22 -14Q14 -26 0 -26Z',
    'M10 -6Q34 -8 60 -30Q100 -62 104 -96Q116 -52 96 -20Q74 12 28 26Q16 14 10 -6Z',
    'M30 34Q70 24 98 -6Q94 32 62 50Q42 58 28 54Z',
    'M26 62Q50 64 74 50Q62 78 36 82Q24 80 20 74Z',
    'M0 14L14 40L10 84L0 116Z',
  ],
  cut: ['M0 -4m-8 0a8 8 0 1 0 16 0a8 8 0 1 0 -16 0'],
};

const lerp = (a, b, t) => a + (b - a) * t;
// Evenly spaced columns all the way around a limb.
const around = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
const { light, rich } = folio('human');
// Finished pieces of headgear are kept.
const made = new Map();
const keep = (key, make) => {
  if (!made.has(key)) made.set(key, make());
  return made.get(key);
};

// ——— What enemies and the folk of the towns wear ———
light('torso-human', ...bodiceSize, (e) => {
  e.wash('accent', 0.5, 0.36, 0.34, 0.5);
  const lames = (deep) => {
    // Three plates over the belly, each tucked under the one above.
    for (const [y, w, tip] of [
      [234, 104, 22],
      [204, 100, 24],
      [176, 98, 26],
    ])
      e.slab(
        sym([
          [0, y + tip * deep],
          [w * 0.55, y + 8, 8],
          [w, y - 14, 6],
          [w, y - 60],
          [0, y - 50],
        ]),
        lit(0.3, 0.62, 0.34, y - 40, y + tip),
        { rim: 0.8 },
      );
  };
  e.within([224, 0], () => {
    lames(1);
    e.band(
      arch([
        [0, 258],
        [56, 241],
        [104, 219],
      ]),
      8,
    );
    e.slab(
      sym([
        [0, 44],
        [44, 26, 10],
        [82, 34, 12],
        [104, 76, 24],
        [104, 126, 16],
        [62, 160, 16],
        [0, 186],
      ]),
      lit(0.82, 0.58, 0.26, 26, 186),
    );
    e.halves(0, () => {
      e.soft('M46 74m-30 0a30 22 0 1 0 60 0a30 22 0 1 0 -60 0', 1, { blur: 24, alpha: 0.55 });
      e.soft(
        run([
          [6, 116],
          [40, 128],
          [84, 104],
        ]),
        0,
        { width: 9, blur: 16, alpha: 0.55 },
      );
      e.soft('M5 60V178', 0, { width: 5, blur: 8, alpha: 0.55 });
      e.soft('M-3 60V178', 1, { width: 2.5, blur: 3, alpha: 0.7 });
      e.band(
        run([
          [20, 152],
          [30, 118],
          [62, 100],
          [94, 94],
        ]),
        5,
        { drop: 0.5 },
      );
      e.rivet(92, 118, 3.6);
      e.rivet(80, 46, 3.6);
    });
    e.band(
      arch([
        [0, 184],
        [60, 159],
        [101, 128],
      ]),
      10,
    );
    e.band(
      arch([
        [0, 48],
        [44, 29],
        [80, 35],
      ]),
      9,
    );
  });
  const behind = () => {
    lames(0.4);
    e.slab(
      sym([
        [0, 30],
        [50, 24, 10],
        [86, 34, 12],
        [106, 80, 24],
        [104, 130, 14],
        [50, 158, 14],
        [0, 164],
      ]),
      lit(0.72, 0.5, 0.24, 26, 164),
    );
    e.soft('M0 40V160', 0, { width: 8, blur: 10, alpha: 0.6 });
    e.band(
      arch([
        [0, 164],
        [50, 157],
        [102, 130],
      ]),
      9,
    );
  };
  for (const x of [0, 448]) e.within([x, 0], behind);
});
light('shield-heater', 256, 320, (e) => {
  e.wash('base', 0.82, 0.62, 0.44, 0.3);
  e.soft('M128 0V320', 1, { width: 50, blur: 60, alpha: 0.4 });
  e.band('M128 -6V326', 6);
  sigil(e, badge, 128, 136, 88);
});
light('tabard-human', 144, 288, (e) => banner(e, badge));
light('cloak-human', 384, 416, (e) => cloaking(e, badge, 1));
// ——— The warrior's armour, unwrapped from the painting ——— Points are in pixels of the picture. Everything
// is taken from the side of the hero that is turned to us, and laid down again in reverse for the other one.
// Brushes then draw every border, seam and scratch once more, for they have to stay crisp much closer than
// the picture was painted for.
const swatches = {
  steel: ['base', 'steel', [178, 182, 34, 18]],
  gold: ['trim', 'gold', [118, 640, 12, 12]],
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
// Everything on the lion's head is gold but the red inside of its mouth.
const manes = (r, g, b, u, v) =>
  hypot(u - 0.31, (v - 0.71) * 1.05) < 0.1 && r < 0.45 && g / (r + 0.01) < 0.6 ? 0 : 1;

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
// The trunk. The painting covers the front as far round as it can be seen.
rich('lion-cuirass', 512, 352, (e) => {
  grained(e, 'steel', 'gold', 'hide');
  e.wash('base', 0.46, 0.44, 0.34, 0.3);
  worn(e, 3);
  // Below the plates lies quilted padding, sewn into long pleats.
  e.fill('M-9 190H521V361H-9Z', lit(0.62, 0.7, 0.5, 198, 352), 'accent');
  const pleats = (from, to, top, low) => {
    let all = '';
    for (let x = from, i = 0; x < to; x += 13, i++)
      all += `M${x} ${top}q${i % 2 ? 3 : -3} ${(low - top) / 2} 0 ${low - top}`;
    e.soft(all, 0, { width: 5, blur: 6, alpha: 0.85 });
    e.within([6, 0], () => e.soft(all, 1, { width: 2.6, blur: 5, alpha: 0.5 }));
  };
  pleats(4, 512, 192, 352);
  // Two plates over the shoulder blades and a ridge down the spine.
  e.back(() => {
    e.slab(
      outline([[0, 60], [96, 52, 20], [126, 96, 20], [104, 178, 14], [0, 190]]),
      lit(0.66, 0.5, 0.36, 50, 190),
    );
    border(e, 'M-6 62L84 56Q116 82 98 170L-6 182', 10);
    for (const y of [92, 120, 148]) engrave(e, `M8 ${y}Q56 ${y - 12} 92 ${y - 4}`);
    ridge(e, 'M5 60V190');
  });
  e.lay(
    [
      [[172, 150], [180, 152], [190, 152], [203, 153], [215, 156], [222, 158]],
      [[172, 160], [179, 161], [189, 162], [202, 161], [212, 162], [218, 163]],
      [[176, 174], [180, 174], [186, 174], [194, 173], [198, 172], [200, 172]],
      [[178, 190], [183, 191], [190, 192], [204, 194], [216, 194], [222, 195]],
      [[178, 200], [182, 201], [190, 203], [206, 206], [224, 207], [234, 208]],
      [[174, 216], [178, 217], [187, 219], [206, 222], [226, 227], [238, 234]],
      [[155, 250], [167, 250], [185, 250], [212, 250], [236, 250], [249, 250]],
      [[158, 268], [168, 268], [186, 268], [212, 268], [236, 262], [249, 258]],
    ],
    {
      to: [126, 26, 130, 176],
      us: [0, 0.23, 0.45, 0.67, 0.87, 1],
      vs: [0, 0.09, 0.2, 0.42, 0.56, 0.72, 0.88, 1],
      mirror: 256,
      feather: [30, 0, 0, 10],
      even: 0.3,
      gain: 0.9,
      trim: 0.4,
    },
  );
  e.front(() => {
    // The breast is beaten into two broad domes that catch the sky.
    e.stain('M30 44Q70 30 104 62M26 102Q70 88 110 110', 'rust', { width: 9, blur: 16, alpha: 0.5 });
    e.soft('M62 66m-30 0a30 15 0 1 0 60 0a30 15 0 1 0 -60 0', 1, { blur: 26, alpha: 0.42 });
    e.soft(run([[4, 118], [44, 112], [84, 116], [112, 140]]), 0, { width: 18, blur: 22, alpha: 0.6 });
    engrave(e, run([[14, 108], [50, 100], [88, 98], [106, 84]]), 2.4);
    e.soft('M36 128Q74 120 112 148', 1, { width: 16, blur: 20, alpha: 0.42 });
    // Cracks and old blows.
    engrave(e, 'M30 84l9 7l7 -3l5 8', 1.6, 0.6);
    engrave(e, 'M96 60l-10 6l-3 9M70 124l14 6l10 -2', 1.6, 0.6);
    // A narrow strip runs from the neck around the arm and down the side.
    border(e, run([[74, 24], [100, 48], [114, 84], [116, 120], [134, 172], [152, 200]]), 9);
    // Dark leather shows at the flanks, beside the plate over the belly.
    e.fill(
      'M46 146Q96 152 140 184L176 240H30L56 198Q62 168 46 146Z',
      lit(0.5, 0.72, 0.54, 146, 220),
      'accent',
    );
    pleats(64, 172, 150, 240);
    // Flutes, and a pale rib to either side of them.
    e.soft('M22 134Q34 160 32 196', 0, { width: 6, blur: 9, alpha: 0.8 });
    engrave(e, 'M20 134Q31 158 29 192');
    border(e, run([[36, 146], [54, 158], [58, 176], [54, 204]]), 9, { kind: 'base', tone: 0.74 });
    ridge(e, 'M0 134V176', 3.4);
    e.soft(run([[0, 126], [40, 132], [92, 156], [159, 196]]), 0, { width: 20, blur: 14, alpha: 0.8, dy: 8 });
  });
  // Blue cloth shows above the gilded neckline.
  e.fill('M-9 -9H521V20H-9Z', 0.26, 'accent');
  border(e, 'M-9 25H521', 13);
  for (let x = 16; x < 512; x += 48) e.rivet(x, 25, 3.4);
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
rich('lion-head', 256, 272, (e) => {
  e.lay(
    [[[32, 105], [147, 105]], [[32, 227], [147, 227]]],
    { dye: 'crimson', trim: manes, even: 0.2, pure: 0.4, gain: 0.86 },
  );
  // From here on in pixels of the picture. The whole head is cast and chased in gold, so its darkest hollows
  // are dark gold and never black.
  const s = 256 / 115;
  e.within([-32 * s, -105 * s, s], () => {
    const furrow = (d, width = 1.5, deep = 0.17) => {
      e.soft(d, 0.12, { width: width * 2.6, blur: 7, alpha: 0.55 });
      e.line(d, deep, width, 0.85);
      e.within([0.25, -width * 0.95], () => e.line(d, 0.96, width * 0.55, 0.6));
    };
    // The painted outline of nose and jaw would meet its own mirror image there, as a dark seam.
    e.soft('M37 180L36 169L42 165L50 160L57 152L60 144L64 136L70 132L80 126L92 119', 0.66, {
      width: 11,
      blur: 8,
      alpha: 1,
    });
    e.soft('M46 203L46 216L52 227L61 226', 0.6, { width: 7, blur: 8, alpha: 0.9 });
    // Locks of the mane, parted by furrows with a bright edge.
    furrow(
      'M99 151Q118 146 145 151M100 158Q124 158 142 173M100 162Q121 168 132 189M98 169Q117 180 117 199' +
        'M93 169Q105 182 102 203M89 178Q95 192 89 206M81 140Q98 127 119 126M84 142Q104 131 134 132' +
        'M71 143Q80 128 104 112M80 199Q82 206 77 213',
    );
    const crests =
      'M108 153Q122 153 134 160M110 165Q120 171 125 181M107 174Q113 182 112 192M98 182Q100 190 97 198' +
      'M112 142Q124 143 134 147M88 133Q100 125 112 124';
    e.soft(crests, 1, { width: 3.6, blur: 7, alpha: 0.75 });
    // The bridge of the nose, the brow and the cheekbone are polished bright.
    e.soft('M66 134Q58 146 45 162M74 130Q68 138 66 146M84 163Q92 166 96 158', 1, {
      width: 4,
      blur: 9,
      alpha: 0.55,
    });
    furrow('M58 160Q56 168 50 172M62 163Q72 170 84 172M86 168Q90 178 84 190', 1.2, 0.2);
    // The ear is a cup.
    e.soft('M103 146Q104 139 113 140.5Q112 147.5 104 148Z', 0.1, { blur: 5, alpha: 0.95 });
    e.fill('M104 146.5Q105 141 112 141.5Q111 147 105 147.5Z', lit(0.12, 0.24, 0.3, 140, 148), 'trim');
    e.line('M101 149Q102 137 113 138Q117 140 114 145Q109 151 101 149Z', 0.95, 1.5, 0.8);
    // A heavy brow over a smooth eye without a pupil, as a sculptor leaves it.
    e.soft('M61 157Q72 149 91 153Q84 162 67 162Z', 0.1, { width: 2, blur: 8, alpha: 0.8 });
    e.fill('M68 158Q74 152.5 84 155.5Q79 161.5 68 158Z', lit(0.34, 0.62, 0.84, 153, 161), 'trim');
    e.line('M66 157.5Q74 151 87 154', 0.1, 1.4, 0.9);
    e.line('M68 158.6Q78 162.6 85 156', 0.92, 0.9, 0.7);
    e.line('M61 152.5Q73 143.5 92 150', 0.96, 1.7, 0.75);
    // Nose, whiskers and lips.
    e.fill('M37 172Q41 167.5 47 171Q46 177 41 176.5Z', 0.16, 'trim');
    e.line('M36 170Q42 166 50 170', 0.96, 1.3, 0.85);
    e.line('M43 187Q55 190 64 184Q74 178 80 187Q83 196 76 203Q68 211 58 207', 0.96, 1.8, 0.75);
    e.line('M50 176l7 -2M52 180l8 -3M56 183l7 -4', 0.16, 0.9, 0.7);
    // It roars, so the jaws stand apart in front as well.
    e.fill('M44 191Q52 192 60 187L64 206Q56 208 49 203L45 199Z', 0.04, 'base');
    // The open mouth: deep shadow, with the back of the tongue catching some light.
    e.fill(
      'M59 188Q66 181 74 184Q80 190 77 198Q71 207 62 205Q56 197 59 188Z',
      lit(0.02, 0.04, 0.12, 183, 206),
      'base',
    );
    e.soft('M63 202Q68 193 75 195Q74 203 66 204Z', 0.34, { blur: 5, alpha: 0.7 });
  });
});
// One great lock of the mane, unwrapped along its curve: roots at the top, tip at the bottom.
rich('lion-lock', 72, 160, (e) => {
  e.lay(
    [
      [[101, 160], [100, 153], [100, 147]],
      [[112, 160], [113, 153], [114, 147]],
      [[121, 164], [125, 157], [128, 150]],
      [[129, 171], [134, 165], [138, 161]],
      [[140, 174], [141, 173], [142, 172]],
    ],
    { trim: () => 1, pure: 0.45, even: 0.25, gain: 0.9, vs: [0, 0.28, 0.56, 0.84, 1] },
  );
  // Rounded across, with two furrows that swing along with it and meet at the tip.
  e.soft('M-4 -9V170M76 -9V170', 0.1, { width: 14, blur: 14, alpha: 0.85 });
  e.soft('M28 -4Q22 70 36 160', 1, { width: 9, blur: 12, alpha: 0.75 });
  for (const [d, tone, w] of [
    ['M17 -6Q9 70 33 164', 0.2, 2.6],
    ['M49 -6Q46 74 38 164', 0.16, 3],
    ['M62 -6Q64 80 41 164', 0.24, 2],
    ['M21 -6Q13 70 34 164', 0.95, 1.8],
    ['M53 -6Q50 74 39 164', 0.92, 1.8],
    ['M30 -6Q25 70 36 164', 0.98, 2.4],
  ])
    e.line(d, tone, w, 0.75);
  e.soft('M-9 -6H81', 0.1, { width: 30, blur: 24, alpha: 0.8 });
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
  border(e, 'M-9 10H297', 19);
  border(e, 'M-9 216H297', 30);
  for (const x of [22, 78, 210, 266]) e.rivet(x, 216, 5);
  e.slab('M144 34L170 74L144 122L118 74Z', lit(0.86, 0.6, 0.4, 34, 122), { kind: 'trim' });
  ridge(e, 'M144 36V120', 2.6);
  engrave(e, 'M144 52L158 74L144 102L130 74Z');
});

// Belt and buckles.
rich('lion-hose', 200, 320, (e) => {
  e.grain('base', ...swatches.hide.slice(1));
  e.wash('base', 0.84, 0.8, 0.72, 0.6);
  for (let y = 24; y < 320; y += 34)
    e.creases([[(y * 7) % 40, y, 110, 12, 14], [90, y + 16, 110, -10, 13]]);
  e.stitches('M100 -6V326', 0.8);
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
rich('lion-boss', 80, 80, (e) =>
  e.lay([[[184, 304], [221, 304]], [[184, 342], [221, 342]]], { trim: 1, even: 0 }),
);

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
  for (const y of [58, 104, 150]) engrave(e, `M-9 ${y}H185`, 1.6, 0.6);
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
  e.wash('accent', 0.46, 0.5, 0.4, 0.3);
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
      even: 0.35,
      trim: 0.3,
      feather: [8, 0, 12, 0],
    },
  );
  // Flutes run down to the ankle on both sides of a sharp ridge.
  e.halves(76, () => {
    e.soft(run([[34, 30], [28, 120], [36, 220]]), 0, { width: 14, blur: 14, alpha: 0.7 });
    engrave(e, run([[30, 34], [24, 120], [30, 214]]), 2.2);
    border(e, run([[70, -9], [54, 30], [50, 110], [62, 222]]), 10, { kind: 'base', tone: 0.72 });
  });
  ridge(e, 'M76 20V214', 4);
  border(e, 'M-9 236H294', 30);
  for (const x of [28, 124, 180, 260]) e.rivet(x, 236, 4.5);
  engrave(e, 'M76 220V252', 2.2);
});
rich('lion-hand', 112, 96, (e) => {
  grained(e, 'steel', 'gold');
  e.lay(
    [
      [[34, 425], [50, 413], [68, 401]],
      [[34, 440], [54, 429], [77, 414]],
      [[33, 453], [50, 446], [66, 437]],
    ],
    { even: 0.5, gain: 1.1, turned: true, trim: 0.4 },
  );
  border(e, 'M-9 88H121', 13);
  engrave(e, 'M10 52L56 62L102 52M10 26L56 34L102 26', 2);
});
// The glove leaves the fingers free. The back of the hand is above, four fingers and the thumb below.
rich('lion-glove', 240, 176, (e) => {
  e.grain('base', ...swatches.hide.slice(1));
  e.grain('accent', 'skin', [238, 62, 10, 8], { force: 0.4 });
  e.wash('base', 0.84, 0.8, 0.74, 0.76);
  e.creases([[20, 30, 90, 8, 10], [120, 52, 90, -8, 10], [30, 80, 180, 8, 10]]);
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
  for (const x of [2, 174]) e.soft(`M${x} -6V80`, 0, { width: 30, blur: 26, alpha: 0.7 });
  ridge(e, 'M88 10V54', 3);
  engrave(e, 'M30 26l16 9M138 22l-9 14l5 8', 1.6, 0.6);
  border(e, 'M-9 63H185', 19);
  for (const x of [24, 66, 110, 152]) e.rivet(x, 62, 3);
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
});
rich('lion-sole', 256, 48, (e) => {
  e.lay(
    [[[334, 852], [364, 851], [392, 849]], [[334, 863], [364, 864], [392, 861]]],
    { dye: 'leather', trim: 0, even: 0.6 },
  );
  // A bright welt, seams, and the hollow in front of the heel.
  e.line('M-9 9H265', 0.95, 3, 0.7);
  e.line('M-9 13H265', 0.04, 2.4, 0.8);
  for (let x = 20; x < 256; x += 36) engrave(e, `M${x} 14l3 30`, 1.6, 0.6);
  for (const x of [30, 194]) e.fill(`M${x} 57V34Q${x + 14} 22 ${x + 32} 36V57Z`, 0.03);
});

// Royal blue with gold needlework.
const embroidered = { dye: 'blue', trim: (r, g, b) => ease(-0.04, 0.12, r - b), pure: 0.55, even: 0.25 };
// Weave figured in the cloth itself: small flowers that only show where the light strikes them.
const damask = (e, [left, top, right, low], step = 34, alpha = 0.2) => {
  const bud = 'm0 -13q7 9 0 17q-7 -8 0 -17zm3 16q10 -7 12 3q-6 6 -13 1zm-6 0q-10 -7 -12 3q6 6 13 1zm3 4v9',
    all = new Path2D();
  for (let y = top, row = 0; y < low; y += step, row++)
    for (let x = left + (row % 2) * step * 0.5; x < right; x += step)
      all.addPath(new Path2D('M0 0' + bud), { a: step / 40, d: step / 40, e: x, f: y });
  e.line(all, 0.95, 2 * (step / 40), alpha);
  e.within([1.2, 1.4], () => e.line(all, 0.02, 1.6 * (step / 40), alpha));
};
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
  leafwork = [[[208, 546], [286, 546]], [[208, 634], [286, 634]]],
  sprig = [[[213, 546], [281, 546]], [[213, 606], [281, 606]]];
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
  damask(e, [10, 14, 256, 320], 36, 0.16);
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
// Strands that lie in clumps, dark between them, with sunlit ends. Roots at the top.
rich('lion-hair', 160, 224, (e) => {
  e.grain('base', 'umber', [214, 14, 24, 12], { force: 0.2 });
  e.wash('base', 0.44, 0.54, 0.62, 0.8);
  const at = chance(0);
  const strands = (from, n) =>
    Array.from({ length: n }, (_, k) => {
      const i = k + from,
        sway = 10 * (at(i + 60) - 0.5);
      return `M${168 * at(i) - 4} ${150 * at(i + 90) - 60}q${sway} 60 0 120t${sway} 120`;
    }).join('');
  e.soft(
    'M20 -9q8 120 -2 250M58 -9q-8 120 4 250M96 -9q8 120 -4 250M134 -9q-6 120 4 250',
    0,
    { width: 9, blur: 12, alpha: 0.6 },
  );
  // Where it bends it shines.
  e.soft('M-6 70Q40 92 82 72T168 80M-6 158Q40 172 82 156T168 164', 1, { width: 16, blur: 22, alpha: 0.4 });
  e.line(strands(0, 26), 0.03, 1.8, 0.4);
  e.line(strands(30, 22), 0.97, 1.3, 0.3);
  e.line(strands(60, 12), 0.05, 3, 0.35);
  e.stain('M-6 184H166V236H-6Z' + strands(80, 7), 'gold', { width: 3, blur: 26, alpha: 0.7 });
});
// The cloak: deep folds of figured cloth, a great lion and the gold hem of the painting.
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
  e.wash('base', 0.78, 0.84, 0.84, 0.8);
  e.within(all, () => damask(e, [14, 20, 500, 370], 40, 0.22));
  figure();
  e.within(all, () => {
    e.folds([
      [50, 20, 448, -20, 34],
      [130, 10, 448, -16, 40, 0.9],
      [210, 10, 448, 0, 34, 0.5],
      [300, 10, 448, 6, 38, 0.5],
      [390, 10, 448, 16, 40, 0.9],
      [466, 20, 448, 22, 32],
    ]);
  });
  // Violet in the shade, and the low sun along two of the folds.
  glaze(
    'M100 40Q120 200 84 380M420 60Q400 220 440 380M250 260V380',
    'crimson',
    { width: 26, blur: 40, alpha: 0.35 },
  );
  glaze('M152 40Q156 220 136 376M492 60Q494 240 506 376', 'gold', { width: 5, blur: 12, alpha: 0.6 });
  e.within(all, () => {
    // A border of gold with triangles of blue left open in it, as in the painting.
    e.soft('M-6 392H518', 0, { width: 10, blur: 14, alpha: 0.9 });
    e.fill('M-6 396H518V460H-6Z', { stops: [[0, 0.7], [1, 0.46]], y0: 396, y1: 440 }, 'trim');
    const teeth = Array.from({ length: 27 }, (_, i) => {
      const x = 20 * i - 8;
      return `M${x} 429H${x + 15}L${x + 7.5} 416ZM${x + 10.5} 407H${x + 24.5}L${x + 17.5} 419Z`;
    }).join('');
    e.fill(teeth, 0.5);
    e.line(teeth, 0.04, 1.8, 0.9);
    e.within([0.8, 1.4], () => e.line(teeth, 0.95, 0.9, 0.5));
    for (const y of [399, 438]) border(e, `M-6 ${y}H518`, 9);
    for (const x of [7, 505]) border(e, `M${x} -6V440`, 12);
  });
};
// A rampant lion between the shoulders. Whoever carries a shield there has it on the shield, and leaves on
// the cloak beneath.
rich('lion-cloak', 512, 448, (e) => {
  const narrow = (y) => spreadOf(y / 448) / spreadOf(104 / 448);
  cloaked(e, () => needlework(e, rampant, [76, 104, 360, 200], narrow));
});
rich('lion-cape', 384, 336, (e) =>
  cloaked(e, () => {
    needlework(e, sprig, [138, 210, 108, 76]);
    // A knot holds the stems together.
    e.slab('M192 270L212 281L192 292L172 281Z', lit(0.7, 0.5, 0.4, 270, 292), { kind: 'trim' });
  }),
);
rich('lion-collar', 256, 72, (e) => {
  grained(e, 'blue', 'gold');
  e.wash('base', 0.7, 0.6, 0.4);
  damask(e, [20, 26, 240, 72], 30, 0.25);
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
  border(e, 'M9 -9V128H215V-9', 17);
  for (const [x, y] of [[9, 44], [9, 92], [60, 128], [112, 128], [164, 128], [215, 92], [215, 44]])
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
  border(e, 'M-9 11H297', 20);
  border(e, 'M-9 181H297', 19);
  for (const x of [28, 100, 188, 260]) for (const y of [11, 181]) e.rivet(x, y, 4);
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
  damask(e, [14, 34, 440, 280], 34, 0.2);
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
  damask(e, [14, 20, 500, 236], 38, 0.2);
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
    damask(e, [26, 20, 130, 440], 34, 0.22);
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
  damask(e, [18, 18, 250, 170], 32, 0.2);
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
// Human plate: a standing collar, two ridged tiers and a wing of steel quills folded back over the arm.
function guard(kit, k, s) {
  const { grade } = kit,
    rank = grade[5];
  const collar = slate(
    saddle(
      scaled(
        [
          [-0.085, 0.265, -0.13, -0.07, 0.19],
          [0.03, 0.2, -0.045, -0.1, 0.225],
        ],
        s,
      ),
      { inner: (u) => -0.5 * peak(u, 1) },
    ),
    { rows: [0, 1], cols: arched, wide: 0.05 * s, high: 0.024, region: cell('slate') },
  );
  const tier = slate(
    saddle(
      scaled(
        [
          [-0.05, 0.215, -0.08, -0.05, 0.19],
          [0.1, 0.18, 0.06, -0.1, 0.225],
          [0.25, 0.065, 0.15, -0.13, 0.2],
          [0.275, 0.0, 0.17, -0.17, 0.185],
        ],
        s,
      ),
      { outer: (u) => 0.82 + 0.18 * peak(u, 1) },
    ),
    {
      rows: [0, 0.3, 0.62, 1],
      cols: ridged,
      wide: 0.055 * s,
      high: 0.022,
      region: cell('slate'),
      tucked: true,
    },
  );
  const low = slate(
    saddle(
      scaled(
        [
          [0.15, 0.06, 0.08, -0.1, 0.17],
          [0.265, -0.06, 0.16, -0.17, 0.18],
          [0.285, -0.17, 0.18, -0.25, 0.155],
        ],
        s,
      ),
      { outer: (u) => 0.8 + 0.2 * peak(u, 1) },
    ),
    { rows: [0, 1], cols: ridged, wide: 0.046 * s, high: 0.02, region: cell('slate'), tucked: true },
  );
  const quills = [
    [0.13, 0.12, 0.4, 0.2, -0.07, 0.055],
    [0.2, 0.05, 0.52, 0.055, -0.07, 0.06],
    [0.235, -0.02, 0.45, -0.075, -0.07, 0.05],
  ]
    .slice(0, 2 + (rank > 1))
    .map(
      ([x, y, X, Y, z, w]) => quill(
        scaled([[x, y, -0.03]], s)[0],
        scaled([[X, Y, z]], s)[0],
        w * s,
        unit([0.1, 0.55, 0.85]),
        cell('leaf'),
      ),
    );
  return [
    ...plated(low),
    ...plated(tier),
    ...quills.map((g) => [g, 'steel']),
    ...plated(collar),
    ...(rank > 1 ? stone([0.045 * s, 0.17 * s, 0.17 * s], 0.036 * s) : []),
  ];
}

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

// ——— The lion ——— Traced around the painted head and across it, in pixels of the picture, each with its
// distance from the middle of the head. The mane is spread wide enough to hold the dome between its sides.
const broad = ([x, y, h = 0]) => [
  x,
  y,
  h * lerp(1.2, 0.8, ease(92, 112, x)) + 36 * max(
    ease(94, 116, x),
    0.75 * ease(168, 190, y) * ease(70, 88, x),
  ) * ease(4, 13, h),
];
// Along the nose, the lips and the chin both halves meet in the middle, so no seam runs down the face.
const profile = [
  [35, 173], [36, 168], [42, 164], [50, 159], [57, 151], [60, 143], [64, 135], [70, 131], [80, 125],
  [92, 119], [107, 107, 5], [114, 116, 6], [121, 125, 10], [136, 132, 11],
  [130, 140, 12], [146, 151, 12], [134, 154, 12], [144, 173, 12], [134, 172, 12], [133, 189, 12],
  [125, 185, 12], [118, 199, 11], [112, 192, 10], [102, 204, 9], [98, 196, 8], [89, 207, 7], [86, 201, 6],
  [77, 214, 5], [73, 212], [62, 225], [53, 226], [47, 217], [45, 207], [50, 205], [51, 198], [47, 192],
  [45, 199], [41, 193], [36, 186],
].map(broad);
const carved = [
  // The ridge from the nose to the crown and the chin are rounded.
  [38, 170, 5], [43.5, 166, 5], [51.5, 161, 5], [59, 152.5, 5], [62, 144, 5], [65.7, 137, 5], [71, 133, 5],
  [81, 127, 5], [93, 121, 5], [39, 185, 4], [61.5, 223, 4], [54, 224, 4], [49, 216.5, 4], [47.5, 208, 4],
  // Nose, muzzle and lips.
  [40, 171, 9], [41, 179, 9], [47, 165, 9], [47, 174, 13], [51, 181, 16], [45, 186, 9], [56, 158, 9],
  [56, 166, 13], [63, 170, 17], [60, 177, 19], [67, 180, 19],
  // The hollow of the mouth, its rim and the jaw below it.
  [57, 187, 15], [65, 182, 17], [73, 182, 18], [78, 190, 19], [76, 199, 18], [68, 207, 16], [58, 205, 11],
  [60, 193, 3], [66, 189, 2], [73, 189, 3], [71, 197, 2], [63, 201, 3], [54, 212, 11], [57, 219, 9],
  [66, 215, 13],
  // Forehead, brow, eye and cheek.
  [66, 143, 10], [73, 138, 13], [83, 132, 13], [95, 127, 13], [106, 125, 13], [64, 151, 15], [71, 146, 19],
  [82, 146, 23], [92, 149, 26], [67, 157, 14], [75, 158, 18], [84, 156, 23], [74, 166, 22], [84, 164, 28],
  [93, 160, 28], [80, 175, 26], [90, 174, 29], [84, 188, 25], [82, 198, 17], [92, 186, 27], [92, 197, 17],
  // The mane behind them.
  [97, 142, 28], [104, 136, 31], [113, 135, 30], [118, 140, 31], [115, 147, 34], [103, 151, 35],
  [108, 144, 18], [107, 130, 20], [120, 133, 22],
  [100, 163, 34], [113, 157, 34], [122, 152, 28], [121, 168, 27], [110, 173, 34], [101, 179, 31],
  [112, 184, 24], [102, 190, 22],
].map(broad);
// The free locks of the mane and the beard, in pixels of the picture: four points along each, from the root
// to the tip, and half its width. All of them swing back and down in a long S. The later ones lie over the
// roots of the earlier ones, nearer to the face.
const locks = [
  [[[113, 130, 30], [122, 123, 38], [130, 123, 42], [141, 131, 44]], 9],
  [[[118, 143, 46], [128, 136, 54], [138, 139, 58], [149, 151, 58]], 10.5],
  [[[107, 153, 52], [126, 148, 62], [141, 157, 66], [147, 175, 64]], 11.5],
  [[[105, 163, 54], [123, 163, 64], [134, 175, 66], [135, 194, 62]], 11.5],
  [[[101, 173, 50], [115, 176, 59], [122, 189, 60], [118, 207, 55]], 10.5],
  [[[94, 182, 42], [105, 187, 49], [108, 200, 49], [101, 216, 44]], 9.5],
  [[[86, 190, 32], [94, 197, 37], [93, 210, 36], [85, 223, 31]], 8.5],
  [[[76, 199, 22], [81, 209, 24], [78, 220, 23], [70, 231, 18]], 7.5],
  [[[64, 207, 14], [66, 217, 14], [61, 226, 11], [52, 234, 5]], 7],
  [[[104, 154, 46], [113, 150, 60], [122, 153, 67], [128, 167, 66]], 9],
  [[[95, 161, 48], [108, 162, 61], [116, 173, 65], [115, 189, 61]], 9],
  [[[90, 173, 42], [101, 176, 53], [105, 188, 55], [100, 203, 50]], 8],
  [[[84, 183, 35], [92, 188, 43], [93, 199, 43], [86, 211, 38]], 7],
  [[[81, 133, 9], [89, 121, 12], [98, 112, 13], [109, 104, 12]], 9],
  [[[93, 129, 17], [104, 118, 21], [116, 113, 23], [128, 114, 24]], 9],
];
// Four fangs: [root, tip, half width], in the same pixels.
const fangs = [[[57, 187, 16], [59, 202, 14], 3], [[52, 208, 11], [50, 194, 10], 2.8]];
const eyes = [76, 157.5, 17];
let head;
function lionHead() {
  if (head) return head;
  const size = px * 1.16,
    middle = [92, 165],
    trace = tracing([32, 105, 115, 122], cell('lion-head'), middle, size);
  const spot = ([x, y, h], side) => trace.at(x, y, side * h);
  const both = (list, make) => [1, -1].flatMap((side) => list.map((one) => make(one, side)));
  // Everything turns its back to the front and outward, where it is seen from.
  const keel = (tip, side) => unit([side, (165 - tip[1]) / 60, 1]);
  // A lock is thick and round, broadest before the middle.
  const tress = ([points, wide], side) => {
    const region = cell('lion-lock'),
      line = points.map((p) => spot(p, side)),
      up = keel(points[2], side);
    const rows = line.map((p, i) => {
      const along = unit(add(line[min(3, i + 1)], line[max(0, i - 1)], -1)),
        across = unit(cross(up, along)),
        out = cross(along, across),
        half = [0.86, 1, 0.66, 0.03][i] * wide * size;
      return [[-1, -0.1], [-0.42, 0.62], [0.42, 0.62], [1, -0.1]].map(([k, h]) =>
        add(add(p, across, k * half), out, h * half),
      );
    });
    return loft(rows, {
      closed: false,
      sharp: () => false,
      t: (r, c) => within(region, side > 0 ? 1 - c / 3 : c / 3, [0, 0.36, 0.72, 1][r]),
      s: (r, c) => [0.62, 0.95, 1.05, 1.1][r] * (c % 3 ? 1 : 0.8),
    });
  };
  head = {
    face: relief(trace, profile, carved, { both: true, crisp: 0.35 }),
    mane: both(locks, tress),
    fangs: both(fangs, ([root, tip, wide], side) =>
      quill(spot(root, side), spot(tip, side), wide * size, keel(tip, side), cell('horn'), 0.35),
    ),
    eyes: [1, -1].map(
      (side) => gem(0.0085, 0.006, 0.008).rotateY(side * 1.25).translate(...spot(eyes, side)),
    ),
  };
  return head;
}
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
        [-0.075, 0.262, -0.122, 0.078, 0.158],
        [-0.04, 0.252, -0.1, 0.05, 0.164],
        [-0.005, 0.236, -0.072, 0.02, 0.168],
        [0.03, 0.214, -0.069, -0.014, 0.172],
        [0.062, 0.188, -0.086, -0.044, 0.172],
        [0.095, 0.155, -0.046, -0.09, 0.172],
        [0.128, 0.115, -0.01, -0.074, 0.17],
        [0.158, 0.07, 0.03, -0.077, 0.166],
        [0.184, 0.022, 0.062, -0.1, 0.162],
        [0.206, -0.03, 0.078, -0.13, 0.158],
        [0.224, -0.082, 0.135, -0.142, 0.15],
        [0.236, -0.125, 0.19, -0.15, 0.138],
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
  const lion = lionHead(),
    set = (g) =>
      g
        .clone()
        .scale(s, s, s)
        .rotateY(1.42)
        .translate(0.155 * s, 0.085 * s, 0.02 * s);
  // Blades rise from behind the mane.
  const rays = [
    [-0.05, 0.3, 0.1],
    [0.02, 0.38, 0],
    [0.1, 0.33, -0.1],
    [-0.02, 0.33, -0.12],
    [0.08, 0.36, 0.08],
  ]
    .slice(0, [0, 0, 3, 5][rank])
    .map(([x, y, z]) =>
      quill(
        [0.02 * s, 0.17 * s, z * 0.55 * s],
        [(x + 0.06) * s, y * s, z * 1.25 * s],
        0.03 * s,
        unit([0.3, 0.2, z < 0 ? -1 : 1]),
        cell('lion-flame'),
        0.4,
      ),
    );
  return [
    [dome.face, 'cast'],
    [dome.frame, 'cast'],
    [dome.inside, 'hollow'],
    [set(lion.face), 'idol'],
    ...lion.mane.map((g) => [set(g), 'mane']),
    ...lion.fangs.map((g) => [set(g), 'fang']),
    ...(rank > 1 ? lion.eyes.map((g) => [set(g), 'jewel']) : []),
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
// A lock that ends in a sharp flick.
const flick = (t) => (0.6 + 0.4 * ease(0, 0.24, t)) * (1 - 0.94 * ease(0.5, 1, t));
const strand = (i) => [(i * 0.23) % 0.6, ((i * 0.23) % 0.6) + 0.4];
const wisps = (paths, wide, thick, options) =>
  paths.map((path, i) =>
    lock(path, wide, thick, {
      strands: 'lion-hair',
      steps: 2,
      sides: 4,
      shape: flick,
      span: strand(i),
      ...options,
    }),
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
const his = (a) => {
  // The parting is a little to the left.
  const sided = (paths, wide, thick, options) =>
    [1, -1].flatMap((s, k) =>
      wisps(
        paths.map((path, i) =>
          path.map(([x, y, z], n) => [
            s * x + 0.026 * (1 - ease(0, 3, n)) * ease(0.06, 0.02, abs(x)),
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
        { strands: 'lion-hair' },
      ),
      ...sided(swept, 0.04, 0.022),
      ...wisps(across, 0.04, 0.024),
      ...sided(nape, 0.03, 0.017, { steps: 1 }),
      ...fan(
        7,
        2.1,
        2 * PI - 2.1,
        [[0.05, 0.15], [0.132, 0.1], [0.146, -0.01], [0.13, -0.1], [0.176, -0.15]],
        0.052,
        0.024,
        { sway: 0.3, steps: 1, sides: 4, strands: 'lion-hair', shape: flick },
      ),
    ],
    gold: [],
    rich: 0x6a4f3e,
  };
};
// The middle of the braid, link by link, as height and depth.
const braid = [
  [0.07, -0.14],
  [0.03, -0.2],
  [-0.05, -0.222],
  [-0.13, -0.224],
  [-0.21, -0.214],
  [-0.29, -0.204],
  [-0.36, -0.196],
  [-0.42, -0.19],
];
// Women wear it long: swept over from the parting, loose around the face, and the rest in a heavy braid that
// is bound with gold.
const hers = (a) => ({
  hair: [
    cap(
      a,
      [
        ball('', 0, 0.056, -0.034, 0.107, 0.12, 0.126),
        ball('', 0, 0, -0.08, 0.08, 0.1, 0.066, { k: 0.05 }),
      ],
      { strands: 'lion-hair' },
    ),
    ...wisps(
      [
        [
          [-0.04, 0.124, 0.084],
          [0.022, 0.158, 0.112],
          [0.088, 0.116, 0.098],
          [0.116, 0.026, 0.07],
          [0.104, -0.07, 0.07],
          [0.122, -0.16, 0.1],
        ],
        [
          [-0.04, 0.14, 0.05],
          [0.04, 0.17, 0.07],
          [0.112, 0.124, 0.04],
          [0.134, 0.01, 0.02],
          [0.12, -0.1, 0.03],
          [0.142, -0.2, 0.06],
        ],
        [
          [-0.034, 0.152, 0.014],
          [0.042, 0.176, 0.014],
          [0.116, 0.12, -0.024],
          [0.13, 0, -0.05],
          [0.11, -0.1, -0.06],
          [0.134, -0.17, -0.05],
        ],
        [
          [-0.044, 0.124, 0.084],
          [-0.082, 0.14, 0.088],
          [-0.114, 0.076, 0.07],
          [-0.118, -0.02, 0.05],
          [-0.106, -0.1, 0.062],
          [-0.128, -0.18, 0.09],
        ],
        [
          [-0.044, 0.14, 0.05],
          [-0.098, 0.15, 0.036],
          [-0.134, 0.05, 0.004],
          [-0.122, -0.06, -0.01],
          [-0.112, -0.13, 0.01],
          [-0.14, -0.2, 0.03],
        ],
        [
          [-0.034, 0.146, 0.01],
          [-0.1, 0.15, -0.024],
          [-0.132, 0.04, -0.056],
          [-0.114, -0.06, -0.07],
          [-0.13, -0.14, -0.06],
        ],
      ],
      0.042,
      0.022,
    ),
    // A curl that has slipped out over the brow.
    ...wisps(
      [[[-0.044, 0.126, 0.09], [-0.064, 0.108, 0.116], [-0.084, 0.06, 0.108], [-0.074, 0.02, 0.112]]],
      0.016,
      0.01,
    ),
    ...[[0, 0], [1, 0.33], [2, 0.66]].map(([i, from]) =>
      plait(
        braid.map(([y, z], k) => {
          const turn = i * 2.09 + k * 1.7;
          return [0.002 * k + 0.03 * sin(turn), y, z + 0.018 * cos(turn)];
        }),
        0.034,
        4,
        { span: [from, from + 0.34], strands: 'lion-hair' },
      ),
    ),
    ...wisps([[[0.014, -0.42, -0.19], [0.016, -0.5, -0.2], [0.03, -0.58, -0.19]]], 0.03, 0.026),
  ],
  gold: [
    ring([0, 0.045, -0.178], [0, 0.6, -1], 0.052, 0.014),
    ring([0.014, -0.42, -0.19], [0, 1, 0.06], 0.036, 0.014),
  ],
  rich: 0x74462e,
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
// Gold runs from the star to both shoulders, and the best of it carries two more stones.
function tracery({ p, kit, grade, weights, piece, put, crest, trunkAt }, lift) {
  const rank = grade[0];
  if (rank < 2) return;
  const { vines, seats, stones } = piece('tracery' + [lift, rank], () => {
    const paths = [
      [[0.225, 0.565], [0.2, 0.61], [0.2, 0.65], [0.24, 0.69]],
      [[0.27, 0.55], [0.3, 0.6], [0.3, 0.65], [0.27, 0.69]],
    ];
    const stoneAt = (g) => mount(g, trunkAt, 0.25, 0.675, lift);
    return {
      vines: paths.flatMap((path) =>
        [1, -1].map((s) =>
          track(
            trunkAt,
            path.map(([v, u]) => [v, 0.5 + s * (u - 0.5)]).sort((a, b) => a[1] - b[1]),
            lift,
            0.024,
            0.01,
          ),
        ),
      ),
      seats: rank > 2 ? [stoneAt(gem(0.042, 0.052, 0.02))] : [],
      stones: rank > 2 ? [stoneAt(cut(0.028, 0.036, 0.036))] : [],
    };
  });
  p.pin(weights.trunk);
  for (const vine of vines) put(vine, kit.alloy, crest(0));
  for (const s of [seats, stones])
    for (const g of s)
      for (const part of [g, reflect(g)])
        put(
          part,
          s === seats ? stuff.gold : kit.stone,
          s === seats ? paint('gilt', kit.trim(0)) : paint('gem'),
        );
}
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
          { v: 0.15, lift: 0.036 },
          { v: 0.21, lift: (u) => 0.038 + 0.014 * ease(0.12, 0, half(u)) },
          { v: 0.27, lift: (u) => 0.04 + 0.016 * ease(0.12, 0, half(u)) },
          { v: (u) => onArch(u) - 0.06, lift: 0.04 },
          { v: (u) => onArch(u) - 0.03, lift: 0.05, tone: 1.1 },
          { v: onArch, lift: 0.05 },
          { v: (u) => onArch(u) + 0.008, lift: 0.014, tone: 0.5 },
          // The belly plate stands out from the leather at the flanks.
          { v: (u) => max(onArch(u) + 0.03, 0.47), lift: (u) => 0.012 + 0.016 * ease(0.26, 0.2, half(u)) },
          { v: 0.57, lift: (u) => 0.012 + 0.02 * ease(0.26, 0.2, half(u)) },
          { v: 0.63, lift: 0.012 },
          { v: 0.72, lift: 0.014 },
          { v: 0.86, lift: 0.018 },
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
    tracery(fit, 0.06);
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
    const legs = piece('hose', () =>
      legging(
        a,
        [-0.12, 0.04, 0.2, 0.4, 0.62, 0.82, 0.98, 1.26].map(
          (v) => ({ v, lift: 0.01 + 0.012 * sin(v * 2.6) ** 2 }),
        ),
        12,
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
        return { p: legAt(lerp(1.08, 1.96, v), u, 0.02), t: within(calf, abs(2 * k - 1), v) };
      });
      // The greave: tall at both sides of the knee, drawn in above the ankle and flared over the foot.
      const greave = cast(
        (s, u) => {
          const k = abs(2 * u - 1);
          return legAt(
            lerp(1.2 - 0.09 * k, 1.84 + 0.1 * k, s),
            lerp(-0.045, 0.545, u),
            0.03 + 0.024 * (1 - k) ** 1.5 + 0.018 * ease(0.8, 1, s) + 0.012 * ease(0.2, 0, s),
          );
        },
        {
          rows: [0, 0.35, 0.65, 1],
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
      const { upper, sole } = footwear(
        a,
        'leather',
        { bulk: 1.12, tall: 1.06, skin: 'lion-boot', tread: 'lion-sole', sole: 0.056 },
      );
      // Three broad lames step down over the instep, each from beneath the one above it.
      const [half, long] = a.girth.foot,
        [ax, ay, az] = j.foot,
        [ahead, side] = [
          [sin(0.2), cos(0.2)],
          [cos(0.2), -sin(0.2)],
        ];
      const laces = [0, 1, 2].map((i) =>
        cast(
          (s, u) => {
            const turn = (u - 0.5) * PI * 0.9,
              // They sweep back along the sides of the foot, their lower edges further still.
              t = 0.16 * i - 0.07 + 0.22 * s - (0.07 + 0.11 * s) * abs(sin(turn)) ** 2,
              along = t * long,
              rise = ay * (1.62 - 1.72 * (t + 0.07)) + 0.012 + 0.018 * s,
              x = sin(turn) * (half * (1.06 + 0.42 * t) + 0.008 + 0.018 * s);
            return [
              ax + ahead[0] * along + side[0] * x,
              0.06 + (rise - 0.06) * max(0, cos(turn)) ** 0.55,
              az + ahead[1] * along + side[1] * x,
            ];
          },
          {
            rows: [0, 1],
            cols: [0, 0.14, 0.32, 0.5, 0.68, 0.86, 1],
            thick: 0.02,
            region: cell('lion-lace'),
          },
        ),
      );
      return { shaft, greave, knee, chevron, upper, sole, laces };
    });
    p.accent(stuff.hide);
    pair(parts.shaft, kit.alloy, rich(1), 'leg');
    pair([parts.upper, parts.sole], stuff.leather, dress(1), 'leg');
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
      // A whole band, and two more that cover the outside of the arm above it.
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
        ...[0.4, 0.26].map((v, i) =>
          cast((s, u) => armAt(lerp(v, v + 0.19, s), lerp(0.14, 0.86, u), 0.034 + 0.008 * i + 0.012 * s), {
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
    const shell = piece('bracers', () =>
      cast(
        (s, u) =>
          armAt(
            lerp(1.16 - 0.2 * outer(u) ** 1.5, 1.93 - 0.04 * outer(u), s),
            u,
            look([[0, 0.066], [0.22, 0.05], [0.5, 0.036], [0.8, 0.034], [1, 0.05]], s)[0] +
              0.03 * outer(u) ** 4 * ease(0.62, 0.1, s),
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
    fins(fit, 0.07);
  },
  hands({ p, kit, a, piece, put, pair, dress, rich }) {
    const { fists, guard } = piece('gloves', () => {
      const { at } = handFrame(a);
      return {
        fists: [1, 0.34].map((curl) => hand(a, curl, cell('lion-glove'), { bulk: 1.12 })),
        guard: cast(
          (s, u) => {
            const c = 2 * u - 1;
            return at([
              0.054 - 0.03 * c * c + 0.002 * s,
              lerp(-0.03, 0.09 - 0.02 * abs(c), s),
              0.056 * c * (1 - 0.1 * s),
            ]);
          },
          {
            rows: [0, 0.5, 1],
            cols: [0, 0.3, 0.7, 1],
            thick: 0.014,
            region: cell('lion-hand'),
            turned: true,
          },
        ),
      };
    });
    p.accent(kit.skin);
    for (const k of [0, 1]) {
      p.pin([bones.hand[k], 1]);
      // The weapon hand is always closed.
      for (const part of fists[k === 0 && kit.armed ? 0 : 1])
        put(k ? part : reflect(part), kit.style === 'plate' ? stuff.hide : stuff.leather, dress(6));
    }
    if (kit.style === 'plate') pair(guard, kit.alloy, rich(6), bones.hand.map((b) => [b, 1]));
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
        panel(10, 8, cell('lion-tabard'), (u, v) => {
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
      return panel(10, 18, cell(kit.job ? 'lion-cloak' : 'lion-cape'), (u, v, r) => {
        const half = spreadOf(v),
          fold = 1 - 2 * abs(sin(u * PI * 2.32 + 0.35)) ** 0.75,
          deep = 0.012 + 0.07 * ease(0.3, 1, v),
          // Two long tails, higher in the middle.
          hem = 0.12 + hip * (0.05 * cos(u * PI) ** 2 + 0.1 * ease(0.6, 1, abs(u))),
          y = lerp(nape + 0.015 - 0.05 * u * u, hem, v ** 0.92);
        fall[r] = min(fall[r - 1] ?? 1, back(0, max(y, hip)));
        const x = -u * half * wide - 0.3 * deep * cos(u * PI * 4.64 + 0.7),
          z = fall[r] - 0.02 - 0.16 * v ** 3 + 0.12 * u * u * (1 - 0.5 * v) - deep * (0.5 + 0.5 * fold);
        return [
          x,
          y,
          // Nowhere does it sink into the plates of the back.
          y > hip ? min(z, back(x, y)) : z,
          0.78 + 0.34 * fold * ease(0, 0.35, v),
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
    piece('neckline', () =>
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
    tracery(fit, 0.028);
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
      ...footwear(a, 'leather', { bulk: 1.1, skin: 'lion-boot', tread: 'lion-sole', sole: 0.034 }),
    }));
    p.accent(stuff.hide);
    pair(Object.values(parts), stuff.leather, dress(1), 'leg');
    wings(fit, 0.045);
  },
  bracers(fit) {
    const { p, piece, pair, dress, armAt } = fit;
    const outer = (u) => max(0, -cos(u * 2 * PI));
    const shell = piece('vambraces', () =>
      cast(
        (s, u) =>
          armAt(
            lerp(1.16 - 0.18 * outer(u) ** 1.5, 1.93 - 0.04 * outer(u), s),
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
    );
    p.accent(stuff.hide);
    pair(shell, stuff.leather, dress(6), 'arm');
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
    tracery(fit, 0.026);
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
      ...footwear(a, 'leather', { bulk: 1, skin: 'lion-boot', tread: 'lion-sole', sole: 0.028 }),
    }));
    p.accent(stuff.hide);
    pair(Object.values(parts), stuff.leather, dress(1), 'leg');
  },
  sleeves({ p, kit, a, piece, pair, dress }) {
    const arm = piece('wide sleeves', () =>
      sleeve(
        a,
        [-0.7, -0.3, 0, 0.24, 0.48, 0.72, 0.94, 1.08, 1.25].map((v) => ({
          v,
          lift: v < -0.5 ? -0.03 : v < -0.2 ? -0.008 : 0.014 + 0.022 * ease(0.2, 1, v),
        })),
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
    const { bell, hem, inside, cuff } = piece('bells', () => {
      const flare = (s) => look([[0, 0.02], [0.3, 0.042], [0.65, 0.07], [1, 0.104]], s)[0];
      return {
        bell: cast((s, u) => armAt(lerp(0.94, 1.76, s), u, flare(s) * drop(u)), {
          rows: [0, 0.3, 0.65, 1],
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
    pair(inside, lining, dress(6), 'arm');
    p.accent(enamel(6));
    pair([hem, cuff], stuff.gold, dress(6), 'arm');
    fins(fit, 0.075);
  },
  hands: (fit) => outfit.hands(fit),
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
const lionAt = (size, turn, at) => {
  const lion = lionHead(),
    set = (g) => g.clone().scale(size, size, size).rotateY(turn).translate(...at);
  // So small a head does without the locks that lie over the roots of the others.
  const outer = lion.mane.filter((_, i) => i % locks.length < 9 || i % locks.length > 12);
  return [
    [set(lion.face), 'idol'],
    ...outer.map((g) => [set(g), 'mane']),
    ...lion.fangs.map((g) => [set(g), 'fang']),
  ];
};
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
      low = tier(brim, s, 'lion-hide', { fine: 2 }),
      high = tier(crown, s, 'lion-hide', { fine: 3 });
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
      ...[low, high].flatMap((t) => [[t.face, 'hide'], [t.frame, 'cast'], [t.inside, 'hollow']]),
      ...feathers.map((g, i) => [g, i % 2 ? 'down' : 'dyed']),
      ...ruff.map((g) => [g, 'fur']),
      ...lionAt((0.56 + 0.05 * rank) * s, 1.1, [0.13 * s, 0.09 * s, 0.09 * s]),
    ];
  },
  // Mages: two winged tiers of figured cloth under a new moon, each with a star, and crystals that hang
  // above.
  (kit, s) => {
    const rank = kit.grade[5];
    const petal = (rows, deep) =>
      slate(saddle(scaled(rows, s), { arch: 0.8, outer: (u) => 1 - deep + deep * peak(u, 1) }), {
        rows: [0, 0.3, 0.65, 1],
        cols: ridged,
        wide: 0.04 * s,
        high: 0.02,
        region: cell('lion-mantle'),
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
    const high = petal(
      [
        [-0.13, 0.2, -0.15, -0.05, 0.165],
        [0.02, 0.24, -0.04, -0.08, 0.205],
        [0.19, 0.205, 0.09, -0.1, 0.21],
        [0.36, 0.2, 0.17, -0.13, 0.17],
      ],
      0.32,
    );
    const moon = crescent(0.145 * s, 0.056 * s).rotateZ(-0.45).rotateY(-0.35).translate(
      0.06 * s,
      0.33 * s,
      -0.06 * s,
    );
    const crystals = [0, 1, 2].slice(0, rank).map((i) =>
      blade([[0.11 - i * 0.015, 0, 0], [0.05, 0.026, 0.026], [-0.03, 0.018, 0.018], [-0.055, 0, 0]])
        .rotateZ(-0.2 - i * 0.35)
        .translate((0.05 + i * 0.12) * s, (0.32 - i * 0.03) * s, 0.02 * s),
    );
    return [
      ...[[low, 'lining'], [high, 'cloth']].flatMap(
        ([t, dye]) => [[t.face, dye], [t.frame, 'cast'], [t.inside, 'hollow']],
      ),
      [moon, 'gilt'],
      ...crystals.map((g) => [g, 'jewel']),
      ...starAt(px * 1.05 * s, 0.35, [0.1 * s, 0.16 * s, 0.185 * s]),
    ];
  },
  // Clerics: a pale dome over a blue one, with a lion's head in front of the rising sun.
  (kit, s) => {
    const rank = kit.grade[5],
      low = tier(brim, s, 'lion-mantle', { fine: 2 }),
      high = tier(crown, s, 'lion-mantle', { fine: 3 }),
      n = 7 + 2 * (rank > 1);
    const rays = Array.from({ length: n }, (_, i) => {
      const a = lerp(-0.75, 1.5, i / (n - 1)),
        way = [sin(a), cos(a), -0.1],
        root = [0.05 * s, 0.13 * s, -0.03 * s];
      return quill(
        add(root, way, 0.08 * s),
        add(root, way, (i % 2 ? 0.2 : 0.27 + 0.015 * rank) * s),
        (i % 2 ? 0.026 : 0.036) * s,
        [0, 0.1, 1],
        cell('lion-flame'),
        0.3,
      );
    });
    return [
      ...[[low, 'lining'], [high, 'cloth']].flatMap(
        ([t, dye]) => [[t.face, dye], [t.frame, 'cast'], [t.inside, 'hollow']],
      ),
      ...rays.map((g) => [g, 'mane']),
      ...lionAt((0.66 + 0.05 * rank) * s, 1.25, [0.12 * s, 0.1 * s, 0.05 * s]),
    ];
  },
];
// They sit where the common ones do, half on the collarbone and half on the arm.
const draped = ({ p, kit, pins, piece, woman, crest, dress, jewel, enamel }) => {
  const { cloth, lining } = garb[kit.job],
    parts = piece(['mantle', kit.job, kit.grade[5]].join(), () =>
      mantles[kit.job](kit, (woman ? 1.02 : 1.24) * (0.95 + 0.03 * kit.grade[5])),
    );
  const dyes = {
    ...roles({ ...kit, rich: crest(5) }),
    ...{ cloth: [cloth, dress(5)], lining: [lining, dress(5)], hide: [stuff.leather, dress(5)] },
    ...{ dyed: [cloth, dress(5)], down: [0xe2d4b8, dress(5)], fur: [0x8c6e50, dress(5)] },
    jewel: [jewel(5), paint('glow')],
    stone: [kit.stone, paint('gem')],
    hollow: [stuff.hide, dress(5)],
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
  fang: [0xffe2a8, paint('cloth')],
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
            [1.32, 0, 0],
            [1.14, 0.09, 0.014],
            [0.9, 0.106, 0.02],
            [0.5, 0.09, 0.024],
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
      bright: rank > 2 ? bright : [],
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
    const lion = lionHead(),
      set = (g) => g.clone().scale(0.42, 0.42, 0.42).translate(0, 0, 0.05);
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
      idol: [set(lion.face)],
      grip: [haft([[0, -0.12, 0], [0, 0, 0], [0, 0.12, 0]], 0.03)],
      ...{ string, arrow, point },
    };
  },
  // A crystal between the horns of the moon, with the star below it.
  staff(rank) {
    const around3 = (n, make) => Array.from({ length: n }, (_, i) => make((i / n) * 2 * PI));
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
      stone: [0, PI].map(
        (turn) => cut(0.04, 0.045, 0.026).translate(0, 0, 0.044).rotateY(PI / 2 + turn).translate(0, 1.13, 0),
      ),
      gilt: [crescent(0.21, 0.056).rotateY(PI / 2).translate(0, 1.44, 0)],
      gem: [
        blade([[1.66, 0, 0], [1.5, 0.07, 0.07], [1.36, 0.062, 0.062], [1.24, 0, 0]]),
        ...around3(
          rank > 1 ? rank : 0,
          (a) => gem(0.024, 0.055, 0.024).translate(0.13 * sin(a), 1.62, 0.13 * cos(a)),
        ),
      ],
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
  guard: (kit, k, s) => (kit.hero ? lionGuard : guard)(kit, k, s),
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
