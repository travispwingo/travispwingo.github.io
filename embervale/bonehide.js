import * as outfit from './outfit.js';
import { arsenal, board, disc, reflect } from './armoury.js';
import { bind, bones } from './attire.js';
import { arch, outline, run } from './brushwork.js';
import { flapPins, pattern, skirtPins } from './drapery.js';
import { footwear } from './footwear.js';
import { bodiceSize, folio, stuff } from './forge.js';
import { banner, cloaking, lit, physique, sigil } from './garments.js';
import { mount, relief, tracing } from './ornaments.js';
import { arched, horn, peak, pelt, plated, quill, rags, saddle, scaled } from './pauldrons.js';
import { cast, fringe, hoop, slate } from './plating.js';
import { both, cap, lock, plait, ring, seat, setting } from './portraits.js';
import { ball } from './sculpt.js';
import {
  add,
  blade,
  bodice,
  cord,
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
} from './tailor.js';
import { cell, paint } from './wardrobe.js';

const { sin, cos, PI, abs, hypot, min, max } = Math;
const lerp = (a, b, t) => a + (b - a) * t;

// Heraldry, drawn from one half and mirrored.
const badge = {
  fill: [
    'M0 -52Q42 -54 50 -10Q50 18 28 28L22 54L10 42L0 56Z',
    'M44 -22Q94 -34 88 -88Q120 -30 82 10Q60 22 46 12Z',
    'M20 40Q52 58 44 112Q18 90 8 54Z',
  ],
  cut: ['M12 -12L38 -22Q38 4 18 6Z', 'M0 14L9 28L0 30Z'],
};

// ——— Paint ———
const { light, rich } = folio('orc');
light('torso-orc', ...bodiceSize, (e) => {
  // Bare muscle under a heavy crossed harness.
  e.wash('accent', 0.56, 0.5, 0.42, 0.34);
  physique(e, 1.7);
  const plates = (list) => {
    for (const [x, y, w, h, turn] of list)
      e.within([x, y, 1, 1, turn], () => {
        e.slab(
          outline([
            [-w, -h, 6],
            [w, -h, 6],
            [w, h, 6],
            [-w, h, 6],
          ]),
          lit(0.86, 0.52, 0.26, -h, h),
        );
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) e.rivet(sx * (w - 7), sy * (h - 7), 3.4);
      });
  };
  const strap = (d, w) => {
    e.soft(d, 0, { width: w + 6, blur: 12, alpha: 0.9, dy: 4 });
    e.line(d, 0.05, w + 4);
    e.line(d, 0.44, w, 1, 'base');
    e.within([-w * 0.16, -w * 0.3], () => e.line(d, 0.78, 2.4, 0.8));
    e.within([w * 0.1, w * 0.3], () => e.line(d, 0.12, 5, 0.5));
  };
  e.within([224, 0], () => {
    strap(
      run([
        [-104, 30],
        [-40, 84],
        [30, 140],
        [110, 196],
      ]),
      30,
    );
    strap(
      run([
        [104, 28],
        [52, 78],
        [4, 116],
      ]),
      20,
    );
    plates([
      [-66, 62, 17, 19, 0.7],
      [-26, 97, 17, 19, 0.7],
      [54, 159, 17, 19, 0.62],
      [92, 186, 17, 19, 0.6],
    ]);
    e.within([10, 122], () => {
      e.slab('M0 -30L28 0L0 30L-28 0Z', lit(0.95, 0.56, 0.24, -30, 30));
      e.rivet(0, 0, 10, 'trim');
    });
  });
  for (const [x, s] of [
    [0, 1],
    [448, -1],
  ])
    e.within([x, 0, s, 1], () =>
      strap(
        run([
          [-10, 118],
          [60, 70],
          [120, 26],
        ]),
        24,
      ),
    );
});
light('tabard-orc', 144, 288, (e) => banner(e, badge));
light('cloak-orc', 384, 416, (e) => cloaking(e, badge, 3));

// ——— The hero of the menu, unwrapped ———
// The red of old cloth. The game is lit more warmly than the painting, so it is mixed a little duller.
const blood = 0x74392e;
// Players and the captains of a town wear all of this. Enemies and working folk keep the common outfit.
const heroic = (kit) => kit.hero || (!kit.look && kit.style === 'plate');
// Points are in pixels of the picture. Bare iron counts as trim along every edge, by the share below, so that
// better gear can tint it.
const swatches = {
  iron: ['base', 'iron', [960, 628, 36, 34], { scale: 1.7 }],
  edge: ['trim', 'raw', [926, 186, 46, 9]],
  leather: ['base', 'leather', [1046, 248, 32, 12], { force: 0.7 }],
  strap: ['accent', 'leather', [1046, 248, 32, 12], { force: 0.7 }],
  hide: ['base', 'hide', [1079, 440, 12, 60], { force: 0.7 }],
  dark: ['accent', 'hide', [1079, 440, 12, 60], { force: 0.7 }],
  red: ['base', 'crimson', [1100, 524, 44, 50], { force: 0.6 }],
  skin: ['base', 'green', [948, 246, 32, 42], { force: 0.5 }],
};
const grained = (e, ...names) => {
  for (const name of names) e.grain(...swatches[name]);
};
// Iron keeps its painted colours in every tier. Better gear shows in the inlaid lines and the stones.
const forged = { dye: 'iron', trim: 0, gain: 1.02, pure: 0.1 };
// A thin line of inlay, which takes the colour of the trim.
const inlay = (e, d, w = 2.4) => {
  e.line(d, 0.04, w + 1.6, 0.8);
  e.line(d, 0.62, w, 1, 'trim');
  e.within([-0.5, -0.7], () => e.line(d, 0.95, w * 0.36, 0.8));
};
const chance = (seed) => (i) => abs(sin(i * 12.9 + seed * 4.1) * 43.7) % 1;
// Where the painting shows bare iron and nothing else, as [x, y, width, height].
const sheets = [
  [955, 622, 40, 38], [1003, 620, 36, 40], [975, 118, 36, 32], [1212, 98, 28, 28], [1030, 455, 24, 26],
  [985, 384, 26, 28], [958, 726, 26, 20],
];
// The border of a plate, `[top, right, bottom, left]` wide in shares of the cell: paler than what it frames,
// with a dark seam, a worn edge on either side and a line of inlay.
const framed = (e, [top, right, bottom, left], light = 0.28) => {
  const { w, h } = e,
    [x0, x1, y0, y1] = [
      left ? w * left : -9,
      right ? w * (1 - right) : w + 9,
      h * top || -9,
      h * (1 - bottom),
    ],
    low = bottom ? y1 : h + 9,
    seam = `M${x0} ${y0}H${x1}V${low}H${x0}Z`,
    [near, far] = [left ? 1 : -9, right ? w - 1 : w + 9],
    out = `M${near} ${top ? 1 : -9}H${far}V${bottom ? h - 1 : h + 9}H${near}Z`;
  e.soft(`M-9 -9H${w + 9}V${h + 9}H-9ZM${x0} ${y0}V${low}H${x1}V${y0}Z`, 0.92, { blur: 3, alpha: light });
  e.within([0, 1.5], () => e.soft(seam, 0, { width: 6, blur: 6, alpha: 1 }));
  // Rust has crept along the seam.
  e.stain(`M${x0} ${low - 9}H${x1}V${low + 3}H${x0}Z`, 'rust', { blur: 14, alpha: 1 });
  e.line(out, 0.98, 2.6, 0.8);
  inlay(e, seam, 1.8);
};
// Cover part of a cell with iron from the painting, one patch fading into the next.
const ironed = (e, [x, y, w, h], size, seed, options) => {
  const at = chance(seed),
    [n, m] = [w, h].map((long) => max(1, Math.round((long / size) * 1.35)));
  for (let i = 0; i < n * m; i++) {
    const [sx, sy, sw, sh] = sheets[Math.floor(at(i) * sheets.length)],
      spot = [
        x + ((w - size) * (i % n)) / max(1, n - 1), y + ((h - size) * Math.floor(i / n)) / max(1, m - 1),
      ];
    e.lay([[[sx, sy], [sx + sw, sy]], [[sx, sy + sh], [sx + sw, sy + sh]]], {
      ...forged,
      to: [...spot, size, size],
      even: 0.7,
      turned: at(i + 30) > 0.5,
      feather: [0, 1, 2, 3].map(() => size * 0.3),
      ...options,
    });
  }
};
// Iron that has seen a hundred fights: rust, cold light, and scars with one bright lip.
const scarred = (e, seed, n = 12) => {
  const at = chance(seed),
    blots = (k, m, r) =>
      Array.from(
        { length: m },
        (_, i) => `M${e.w * at(i + k)} ${e.h * at(i + k + 9)}h${r}v${r * 0.7}h${-r}Z`,
      );
  e.stain(blots(3, 5, 22).join(''), 'rust', { blur: 26, alpha: 0.8 });
  e.stain(blots(40, 4, 26).join(''), 'sky', { blur: 30, alpha: 0.6 });
  for (let i = 0; i < n; i++) {
    const long = 8 + 24 * at(i + 90),
      way = `M${e.w * at(i + 50)} ${e.h * at(i + 70)}l${long} ${long * (at(i + 11) - 0.6)}`;
    e.line(way, 0.06, 2.2, 0.7);
    e.within([0.4, 1.6], () => e.line(way, 0.92, 1.2, 0.7));
  }
};
// Blows have bitten into the edges of a plate, from the top and from the bottom.
const nicked = (e, seed, n) => {
  const at = chance(seed);
  for (let i = 0; i < n; i++) {
    const x = (e.w * (i + 0.2 + 0.6 * at(i))) / n,
      wide = 2 + 4 * at(i + 20),
      deep = e.h * (0.14 + 0.2 * at(i + 40)),
      [y, tip] = i % 2 ? [-4, deep] : [e.h + 4, e.h - deep];
    e.fill(`M${x - wide} ${y}L${x} ${tip}L${x + wide} ${y}Z`, 0.12, 'base', 0.75);
    e.line(`M${x + wide + 1} ${y}L${x + 1} ${tip}`, 0.96, 1.4, 0.8);
  }
};
// Warm blood shows through the skin, and old scars cross it.
const mottled = (e, seed) => {
  const at = chance(seed),
    spots = (k, m) =>
      Array.from({ length: m }, (_, i) => `M${e.w * at(i + k)} ${e.h * at(i + k + 9)}h14v10h-14Z`).join('');
  e.stain(spots(5, 12), 'skin', { blur: 20, alpha: 0.5 });
  e.stain(spots(61, 7), 'crimson', { blur: 16, alpha: 0.4 });
};
const mottledHide = (e, seed) => {
  const at = chance(seed);
  for (let i = 0; i < 16; i++) {
    const way = `M${e.w * at(i)} ${e.h * at(i + 20)}l${20 * at(i + 40) - 10} ${12 * at(i + 60)}`;
    e.line(way, i % 2 ? 0.1 : 0.85, 1.4, 0.4);
  }
};

// Bare muscle. The painting shows the belly, one arm and a thigh.
const bare = { dye: 'green', trim: 0 };
// The chest cell ends at the belt. Its middle is the front, and both sides meet along the spine.
rich('bone-chest', 320, 256, (e) => {
  grained(e, 'skin');
  e.wash('base', 0.52, 0.56, 0.56, 0.5);
  mottled(e, 2);
  // A furrow has a soft shadow and a sharp core. A muscle swells into the light, brightest on its upper side.
  const furrow = (d, width) => {
      e.soft(d, 0, { width, blur: width * 1.5, alpha: 0.75 });
      e.soft(d, 0, { width: 2.4, blur: 5, alpha: 0.6 });
    },
    swell = (x, y, rx, ry, turn = 0, light = 0.6) => e.within([x, y, 1, 1, turn], () => {
      const oval = (k, dy) => {
        const half = `${rx * k} ${ry * k} 0 1 0`;
        return `M${-rx * k} ${dy}a${half} ${2 * rx * k} 0a${half} ${-2 * rx * k} 0Z`;
      };
      e.soft(oval(0.8, 0), 0.9, { blur: ry * 0.7, alpha: light });
      e.soft(oval(0.4, -ry * 0.35), 1, { blur: ry * 0.5, alpha: light * 0.9 });
    });
  e.halves(160, () => {
    swell(46, 92, 42, 28, -0.1);
    furrow('M0 66V128', 8);
    furrow('M2 116Q42 132 78 110Q92 98 96 70', 7);
    // Fingers of muscle lace over the ribs.
    for (const [i, y] of [134, 154, 174, 194].entries()) {
      swell(82 - 4 * i, y, 15, 7, -0.75, 0.6);
      furrow(`M${66 - 3 * i} ${y + 16}Q${82 - 3 * i} ${y + 6} ${98 - 4 * i} ${y - 14}`, 5);
    }
    for (const y of [144, 170, 196]) swell(19, y, 16, 11, 0, 0.7);
  });
  // The belly comes from the painting, a little larger than life.
  e.lay(
    [
      [[1138, 229], [1150, 229], [1164, 233], [1180, 243]],
      [[1138, 249], [1152, 249], [1166, 252], [1183, 258]],
      [[1138, 262], [1152, 267], [1166, 273], [1184, 281]],
    ],
    {
      ...bare,
      to: [160, 122, 66, 84],
      vs: [0, 0.52, 1],
      mirror: 160,
      even: 0,
      gain: 0.95,
      pure: 0.2,
      feather: [0, 16, 18, 14],
    },
  );
  e.halves(160, () => {
    // Two rows of muscle on either side of a groove.
    furrow('M0 120V262', 3);
    for (const y of [148, 176, 206]) furrow(`M2 ${y}Q22 ${y + 6} 42 ${y - 5}`, 3);
    e.soft('M56 140Q62 180 48 250', 0, { width: 5, blur: 9, alpha: 0.6 });
  });
  // The back: a deep groove between two columns, the shoulder blades and the broad muscle below them.
  e.back(() => {
    swell(26, 34, 22, 14, 0.3);
    swell(44, 78, 24, 22, 0.4, 0.7);
    swell(62, 122, 14, 24, 0.3);
    swell(46, 172, 22, 42, 0.1, 0.55);
    for (const y of [110, 148, 186, 224]) swell(13, y, 9, 21, 0, 0.6);
    furrow('M0 14V262', 8);
    furrow('M24 250Q26 176 30 132Q26 116 20 104', 5);
    furrow('M12 26Q30 52 62 48', 6);
    furrow('M22 104Q46 116 66 96Q78 76 66 50', 7);
    furrow('M74 104Q88 160 66 236', 8);
  });
  mottled(e, 6);
  const at = chance(8);
  for (let i = 0; i < 70; i++)
    e.line(`M${320 * at(i)} ${230 * at(i + 80)}h0.1`, i % 3 ? 0.08 : 0.98, 1.4 + at(i + 50), 0.35);
  // Old scars.
  for (const d of ['M196 74l26 22', 'M44 150l18 34', 'M268 60l22 34', 'M118 176l14 16']) {
    e.line(d, 0.06, 2.6, 0.6);
    e.within([1, 1.4], () => e.line(d, 0.98, 1.4, 0.8));
  }
});
// From the top of the shoulder to the wrist. The shoulder is wrapped in torn cloth.
rich('bone-arm', 192, 224, (e) => {
  grained(e, 'skin', 'edge');
  e.wash('base', 0.66, 0.66, 0.56);
  mottled(e, 5);
  e.lay(
    [
      [[950, 222], [964, 222], [980, 215], [996, 205], [1007, 201]],
      [[934, 245], [950, 245], [967, 243], [986, 238], [1004, 235]],
      [[928, 268], [944, 268], [962, 268], [985, 266], [1002, 262]],
      [[922, 286], [936, 290], [955, 296], [976, 300], [992, 296]],
      [[924, 291], [940, 297], [958, 306], [972, 316], [983, 324]],
    ],
    {
      ...bare,
      to: [0, 76, 96, 130],
      vs: [0, 0.24, 0.5, 0.78, 1],
      turned: true,
      mirror: 96,
      even: 0.25,
      gain: 1.2,
      feather: [0, 14, 0, 14],
    },
  );
  e.grain('accent', 'crimson', swatches.red[2], { force: 0.6 });
  const hem = [112, 90, 104, 84, 118, 96, 88, 110, 92, 122, 86, 100, 112],
    cloth = 'M-9 -9H201V100L' + hem.map(
      (y, i) => `${192 - 16 * i} ${y}L${184 - 16 * i} ${y - 20}`,
    ).join('L') + 'Z';
  e.soft(cloth, 0, { blur: 12, alpha: 0.9, dy: 6 });
  e.fill(cloth, { stops: [[0, 0.62], [0.6, 0.6], [1, 0.44]], y0: 0, y1: 118 }, 'accent');
  e.clip(cloth, () => e.creases([
    [-10, 22, 110, 14, 13], [90, 34, 120, -12, 13], [-10, 56, 120, 16, 13], [80, 70, 130, -14, 13],
  ]));
});
rich('bone-thigh', 192, 176, (e) => {
  grained(e, 'skin');
  e.wash('base', 0.4, 0.56, 0.5, 0.3);
  mottled(e, 8);
  e.lay(
    [
      [[988, 505], [1010, 503], [1035, 503], [1060, 505], [1078, 512]],
      [[986, 525], [1008, 527], [1032, 527], [1056, 530], [1078, 535]],
      [[990, 540], [1005, 540], [1022, 538], [1050, 555], [1074, 570]],
    ],
    { ...bare, to: [0, 24, 96, 84], turned: true, mirror: 96, even: 0.25, feather: [0, 18, 0, 18] },
  );
  // The calf is bound in leather straps.
  e.grain(...swatches.dark);
  e.fill('M-9 108H201V185H-9Z', 0.34, 'accent');
  for (const y of [116, 136, 156]) {
    e.soft(`M-6 ${y + 16}H198`, 0, { width: 6, blur: 7, alpha: 0.9 });
    e.line(`M-6 ${y + 2}Q96 ${y - 5} 198 ${y + 2}`, 0.8, 2.4, 0.6, 'accent');
  }
});
// The back of a fist is above, four fingers and the thumb below. A finger is painted from its back to its
// palm.
rich('bone-fist', 200, 160, (e) => {
  grained(e, 'skin');
  e.wash('base', 0.56, 0.6, 0.54, 0.5);
  e.lay(
    [
      [[934, 422], [948, 424], [958, 436]],
      [[930, 440], [945, 444], [959, 452]],
      [[926, 458], [938, 456], [948, 458]],
    ],
    { ...bare, to: [40, 0, 120, 100], even: 0.4, feather: [30, 0, 30, 20] },
  );
  for (let i = 0; i < 5; i++)
    e.within([40 * i, 101], () => {
      e.fill('M0 0H40V66H0Z', { stops: [[0, 0.62], [1, 0.46]], y0: 0, y1: 59 });
      e.soft('M40 -4V66', 0.1, { width: 16, blur: 14, alpha: 0.6 });
      for (const y of [16, 36]) {
        e.soft(`M-4 ${y}H24`, 0.02, { width: 3, blur: 5, alpha: 0.8 });
        e.soft(`M-4 ${y - 6}H20`, 0.95, { width: 5, blur: 7, alpha: 0.5 });
      }
      // A thick pale nail.
      e.fill('M-9 45H7Q11 52 6 58H-9Z', 0.66);
      e.stain('M-9 45H7Q11 52 6 58H-9Z', 'fur', { blur: 2, alpha: 0.9 });
      e.line('M-9 45H7Q11 52 6 58', 0.14, 1.4, 0.6);
    });
  mottled(e, 4);
});

// Women lace on a bodice of hide, with plates of iron over the breast and fur along its upper edge.
rich('bone-bodice', 320, 128, (e) => {
  grained(e, 'iron', 'edge');
  e.grain(...swatches.strap);
  e.wash('accent', 0.44, 0.5, 0.4, 0.3);
  for (const x of [18, 54, 266, 302]) e.soft(`M${x} -6V134`, 0, { width: 5, blur: 7, alpha: 0.8 });
  const cup = 'M0 4Q42 -4 72 6Q86 34 72 64Q48 88 14 78L0 64Z';
  e.halves(160, () => {
    e.soft(cup, 0, { width: 10, blur: 10, alpha: 1 });
    e.fill(cup, lit(0.62, 0.46, 0.28, 0, 84), 'base');
    e.line(cup, 0.62, 7, 1, 'trim');
    e.line('M4 8Q42 1 68 10', 0.95, 2, 0.8, 'trim');
    for (const [x, y] of [[56, 15], [66, 40], [48, 68], [18, 68]]) e.rivet(x, y, 3.6);
  });
  for (let y = 84; y < 128; y += 14) {
    e.line(`M146 ${y}L174 ${y + 10}M174 ${y}L146 ${y + 10}`, 0.72, 3, 0.9, 'accent');
    e.rivet(142, y + 2, 2.6);
    e.rivet(178, y + 2, 2.6);
  }
});

// The scarf, the strap and the belt.
rich('bone-scarf', 384, 128, (e) => {
  grained(e, 'red');
  e.wash('base', 0.5, 0.62, 0.5, 0.56);
  e.creases([
    [-10, 16, 130, 30, 14],
    [10, 44, 120, 34, 13],
    [-10, 78, 130, 26, 14],
    [264, 24, 140, -24, 14],
    [270, 54, 130, -30, 14],
    [260, 88, 140, -22, 13],
  ]);
  // Two pieces of the painting, on either side of the braid.
  const cloth = { dye: 'crimson', trim: 0, even: 0.2, gain: 1.3, pure: 0.6 };
  e.lay(
    [
      [[1046, 128], [1060, 146], [1073, 156]],
      [[1047, 160], [1060, 172], [1074, 178]],
      [[1028, 186], [1048, 198], [1070, 200]],
      [[1040, 226], [1050, 234], [1066, 218]],
    ],
    { ...cloth, to: [60, 0, 140, 128], feather: [34, 0, 24, 0] },
  );
  e.lay(
    [
      [[1099, 163], [1118, 160], [1138, 150]],
      [[1099, 178], [1116, 172], [1134, 162]],
      [[1099, 196], [1112, 186], [1126, 174]],
    ],
    { ...cloth, to: [180, 0, 140, 128], feather: [24, 0, 34, 0] },
  );
  for (const [d, w] of [
    ['M70 -4Q120 60 176 74', 6], ['M84 40Q130 92 182 104', 6], ['M108 90Q140 116 170 134', 5],
    ['M316 -4Q262 52 206 66', 6], ['M304 40Q250 84 200 96', 6], ['M286 86Q250 112 214 132', 5],
  ]) {
    e.soft(d, 0, { width: w, blur: 7, alpha: 0.85 });
    e.within([0, -9], () => e.soft(d, 1, { width: w, blur: 6, alpha: 0.4 }));
  }
});
rich('bone-strap', 384, 56, (e) => {
  grained(e, 'leather');
  e.wash('base', 0.6, 0.5, 0.36);
  const paint = { dye: 'leather', trim: 0, even: 0.3, gain: 1.35 };
  const [high, low] = [
    [
      [[1133, 174], [1119, 187], [1104, 203], [1098, 209]],
      [[1151, 204], [1139, 217], [1126, 230], [1117, 236]],
    ],
    [
      [[1077, 231], [1060, 245], [1040, 263], [1024, 277]],
      [[1097, 252], [1082, 263], [1062, 281], [1044, 294]],
    ],
  ];
  e.lay(high, { ...paint, to: [0, 0, 104, 56], feather: [0, 0, 8, 0] });
  e.lay(low, { ...paint, to: [100, 0, 100, 56], feather: [8, 0, 0, 0] });
  e.lay(low, { ...paint, to: [196, 0, 100, 56], feather: [8, 0, 0, 0] });
  e.lay(low, { ...paint, to: [290, 0, 94, 56], feather: [8, 0, 0, 0] });
  for (const x of [128, 170, 222, 266, 316, 360]) e.rivet(x, 28, 6);
  for (const [y, v] of [[2, 0.9], [54, 0.7]]) e.line(`M-6 ${y}H390`, v, 2, 0.7);
});
// Old red leather above and a band of iron below.
rich('bone-belt', 384, 88, (e) => {
  grained(e, 'iron', 'edge');
  e.grain(...swatches.strap);
  e.wash('accent', 0.3, 0.46, 0.4);
  e.stain('M-6 -6H390V44H-6Z', 'crimson', { alpha: 0.5 });
  e.creases([
    [20, 16, 120, 8, 9],
    [150, 26, 90, -6, 9],
    [250, 14, 120, 8, 9],
  ]);
  e.soft('M-6 36H390', 0, { width: 10, blur: 10, alpha: 0.9 });
  e.fill('M-9 38H393V97H-9Z', lit(0.62, 0.5, 0.32, 38, 88));
  const plate = [
    [[1020, 334], [1038, 333], [1056, 338]],
    [[1008, 356], [1030, 357], [1050, 361]],
  ];
  for (let x = 0; x < 384; x += 96)
    e.lay(
      plate,
      { ...forged, to: [x, 38, 96, 50], even: 0.5, feather: [8, 0, 8, 0] },
    );
  for (let x = 48; x < 384; x += 96) {
    e.line(`M${x} 38V92`, 0.05, 3, 0.9);
    e.line(`M${x - 2.5} 40V86`, 0.86, 1.6, 0.7);
  }
  for (let x = 24; x < 384; x += 48) e.rivet(x, 62, 5);
});
rich('bone-skull', 128, 160, (e) =>
  e.lay([[[1098, 279], [1178, 279]], [[1098, 379], [1178, 379]]], {
    dye: 'fur',
    trim: 0,
    even: 0.25,
    pure: 0.4,
    gain: 1.12,
  }),
);
rich('bone-tusk', 40, 128, (e) =>
  e.lay(
    [
      [[1103, 339], [1111, 338], [1118, 340]],
      [[1103, 353], [1112, 353], [1120, 353]],
      [[1108, 370], [1114, 368], [1121, 368]],
      [[1119, 385], [1121, 384], [1122, 384]],
    ],
    { dye: 'fur', trim: 0, even: 0 },
  ),
);
rich('bone-crest', 160, 40, (e) =>
  e.lay(
    [
      [[1101, 279], [1119, 271], [1138, 263], [1158, 271], [1180, 284]],
      [[1103, 293], [1121, 284], [1138, 278], [1156, 285], [1176, 298]],
    ],
    { ...forged, even: 0.2 },
  ),
);
rich('bone-boss', 56, 64, (e) =>
  e.lay([[[1062, 337], [1097, 337]], [[1062, 376], [1097, 376]]], { ...forged, even: 0 }),
);

// Shoulder guards.
// Laid out from the edge before the wearer, over the ridge, to the one behind him, and down from his neck.
rich('bone-dome', 384, 224, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.5, 0.46, 0.4);
  ironed(e, [0, 0, 384, 224], 150, 12, { gain: 0.86 });
  // Cold light along the ridge, rust along every border.
  e.stain('M120 -9H264V120H120Z', 'sky', { blur: 60, alpha: 0.4 });
  e.stain('M-9 -9H393V233H-9Z M30 26V198H354V26Z', 'rust', { blur: 34, alpha: 0.45 });
  const at = chance(12);
  // Beaten flat, one blow beside the other.
  for (let i = 0; i < 30; i++) {
    const [x, y, r] = [384 * at(i), 224 * at(i + 60), 7 + 9 * at(i + 30)];
    e.soft(`M${x} ${y}q${r} ${r * 0.5} ${r * 1.6} 0`, 0, { width: r * 0.6, blur: 9, alpha: 0.45 });
    e.soft(`M${x} ${y + r * 0.7}q${r} ${r * 0.5} ${r * 1.6} 0`, 1, { width: 3, blur: 5, alpha: 0.55 });
  }
  scarred(e, 3, 26);
  // Holes, each with one torn bright lip.
  for (const [x, y, r] of [[92, 70, 6], [250, 96, 5], [318, 58, 6], [60, 150, 5], [196, 170, 6]]) {
    e.fill(`M${x} ${y}l${r} ${-r * 0.6}l${r} ${r * 0.7}l${-r * 0.7} ${r}l${-r} ${-r * 0.3}Z`, 0.02);
    e.line(`M${x} ${y + 1.5}l${r * 0.4} ${r * 0.8}l${r} ${r * 0.2}l${r * 0.7} ${-r}`, 0.97, 1.8, 0.9);
  }
  // The shadow of the border lies on the plate.
  e.soft('M-9 -9H393V233H-9Z M9 9V215H375V9Z', 0, { blur: 16, alpha: 0.9 });
});
rich('bone-rim', 384, 40, (e) => {
  grained(e, 'edge');
  e.lay(
    [
      [
        [1019, 102], [1031, 113], [1040, 133], [1045, 156], [1042, 175], [1022, 167], [1004, 170], [991, 181],
        [986, 196], [984, 213], [966, 203], [942, 197], [919, 200],
      ],
      [
        [1003, 114], [1012, 125], [1019, 139], [1021, 153], [1021, 156], [1008, 156], [996, 161], [984, 169],
        [977, 178], [972, 188], [955, 184], [938, 182], [918, 187],
      ],
    ],
    {
      ...forged,
      gain: 0.9,
      even: 0.5,
      us: [0, 0.09, 0.2, 0.32, 0.4, 0.47, 0.54, 0.61, 0.68, 0.76, 0.85, 0.94, 1],
    },
  );
  // The border was hammered flat piece by piece, and blows have bitten into it.
  for (const x of [38, 92, 141, 199, 246, 301, 350]) {
    e.line(`M${x} -4L${x + 5} 44`, 0.12, 1.4, 0.5);
    e.line(`M${x + 2.2} -4L${x + 7.2} 44`, 0.96, 1.4, 0.5);
  }
  nicked(e, 5, 9);
  e.line('M-6 2H390', 0.98, 2.4, 0.9);
  inlay(e, 'M-6 30H390', 1.8);
  e.fill('M-9 35H393V49H-9Z', 0.16, 'base');
});
rich('bone-horn', 56, 144, (e) => {
  e.lay(
    [
      [[922, 156], [941, 151], [958, 133]],
      [[914, 130], [930, 127], [946, 121]],
      [[914, 108], [923, 108], [933, 106]],
      [[920, 92], [926, 91], [930, 91]],
      [[926, 83], [927, 83], [928, 83]],
    ],
    { dye: 'fur', trim: 0, even: 0.3 },
  );
  // It grew in long ridges, dark at the root and along its back.
  const at = chance(4);
  for (let i = 0; i < 9; i++) {
    const x = 5 + 6 * i,
      way = `M${x} ${20 * at(i)}Q${x + 5 * at(i + 20) - 2} 70 ${x} ${120 + 24 * at(i + 40)}`;
    e.line(way, 0.08, 1.6, 0.22);
    e.within([1.8, 0], () => e.line(way, 0.95, 1.5, 0.26));
  }
  e.soft('M-6 -6H62V6H-6Z', 0, { blur: 30, alpha: 0.9 });
  e.soft('M-3 -6V150', 0, { width: 8, blur: 12, alpha: 0.7 });
});
// A cone of iron, bright on one side.
rich('bone-spike', 48, 48, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.9, 0.72, 0.5);
  e.fill('M26 -6H60V60H26Z', 0.36);
  e.line('M20 -6V54', 0.98, 3, 0.6, 'trim');
});
rich('bone-socket', 96, 32, (e) => {
  grained(e, 'iron');
  e.wash('base', 0.86, 0.6, 0.46);
  ironed(e, [0, 0, 96, 32], 40, 5, { gain: 1.25 });
  e.soft('M-6 12H102', 0, { width: 4, blur: 5, alpha: 0.7 });
  e.line('M-6 2H102', 0.96, 3, 0.8);
  e.line('M-6 17H102', 0.9, 1.8, 0.6);
});
// Four torn strips side by side, tips down.
rich('bone-rag', 128, 96, (e) => {
  grained(e, 'red');
  e.wash('base', 0.26, 0.5, 0.66);
  for (let i = 0; i < 4; i++)
    e.folds([
      [32 * i + 8, -6, 100, 6, 12, 0.9],
      [32 * i + 24, 10, 100, -6, 10, 0.7],
    ]);
  e.stain('M-6 70H134V102H-6Z', 'rust', { blur: 26, alpha: 0.5 });
});
// Four locks of coarse fur, tips down.
rich('bone-fur', 128, 80, (e) => {
  e.grain('base', 'hide', [1030, 287, 34, 13], { force: 0.6 });
  e.wash('base', 0.34, 0.6, 0.8);
  const at = chance(6);
  for (let i = 0; i < 60; i++) {
    const x = 128 * at(i),
      y = 80 * at(i + 90) - 20,
      lean = 8 * (at(i + 40) - 0.5);
    e.line(`M${x} ${y}q${lean} 14 ${lean * 0.4} ${22 + 20 * at(i + 7)}`, i % 2 ? 0.05 : 0.95, 1.6, 0.5);
  }
});

// Hips and hanging cloth.
// The mark of the horned skull, from its better half.
const marked = { dye: 'crimson', trim: 0, even: 0.15, gain: 1.2 };
// It keeps its pale gold on cloth of any colour, for it is the second dye that it is made of.
const gilded = { second: 'gold', other: (r, g) => ease(0.35, 0.55, g / max(0.01, r)) };
const sign = (e, [x, y, w, h]) =>
  e.lay([[[1138.5, 436], [1179, 436]], [[1138.5, 520], [1179, 520]]], {
    ...marked,
    ...gilded,
    pure: 0.7,
    even: 0,
    gain: 1.05,
    to: [x, y, w / 2, h],
    mirror: x,
    feather: [0, 10, 10, 10],
  });
rich('bone-tabard', 176, 384, (e) => {
  grained(e, 'red');
  e.wash('base', 0.4, 0.6, 0.6, 0.66);
  e.lay(
    [
      [[1097, 379], [1117, 379], [1138, 379], [1159, 379], [1178, 379]],
      [[1097, 440], [1117, 440], [1138, 440], [1159, 440], [1177, 440]],
      [[1098, 540], [1117, 540], [1138, 540], [1159, 540], [1176, 540]],
      [[1099, 600], [1117, 600], [1138, 600], [1156, 600], [1168, 590]],
      [[1112, 664], [1117, 664], [1133, 664], [1146, 640], [1152, 632]],
    ],
    { ...marked, ...gilded, vs: [0, 0.214, 0.565, 0.775, 1] },
  );
  sign(e, [89, 77, 174, 113]);
});
// Three lames over the thigh, one under the other, each with a bright border below and towards the middle.
rich('bone-tasset', 160, 192, (e) => {
  grained(e, 'iron');
  e.wash('base', 0.5);
  ironed(e, [0, 0, 160, 192], 110, 41);
  const lame = [
      [[1016, 456], [1050, 458], [1071, 463]],
      [[1010, 477], [1046, 480], [1068, 484]],
      [[1000, 496], [1036, 495], [1065, 498]],
    ],
    small = [
      [[1048, 416], [1068, 417], [1084, 421]],
      [[1041, 434], [1064, 438], [1082, 442]],
      [[1032, 447], [1056, 450], [1079, 461]],
    ];
  for (const [i, rows] of [small, lame, lame].entries()) {
    const y = 64 * i;
    // The border runs on along the lower edge.
    e.fill(`M-6 ${y + 45}H166V${y + 64}H-6Z`, 0.86, 'base', 0.55);
    e.soft(`M-6 ${y + 44}H166`, 0, { width: 3, blur: 3, alpha: 0.9 });
    e.lay(rows, {
      ...forged,
      to: [36, y, 124, 64],
      us: [0, 0.6, 1],
      vs: [0, 0.5, 1],
      gain: 1.05,
      pure: 0.35,
      even: 0.12,
      feather: [44, 0, 0, 0],
    });
    e.soft(`M-6 ${y}H166`, 0, { width: 9, blur: 7, alpha: 1 });
    e.line(`M-6 ${y + 62}H158V${y + 6}`, 0.97, 2.4, 0.8);
    inlay(e, `M-6 ${y + 46}H122V${y + 6}`, 1.5);
  }
  scarred(e, 17, 8);
});
rich('bone-shred', 48, 144, (e) => {
  grained(e, 'hide');
  e.wash('base', 0.5, 0.6, 0.7);
  e.lay(
    [
      [[1080, 424], [1090, 424]],
      [[1078, 480], [1091, 480]],
      [[1077, 528], [1091, 534]],
    ],
    { dye: 'hide', trim: 0, even: 0.2 },
  );
});

// Knees, greaves and boots.
rich('bone-cop', 160, 80, (e) => {
  e.lay(
    [
      [[985, 563], [1002, 552], [1020, 543], [1040, 556], [1057, 571]],
      [[987, 576], [1004, 565], [1018, 558], [1034, 570], [1048, 582]],
      [[988, 594], [1000, 588], [1011, 585], [1026, 597], [1038, 607]],
    ],
    { ...forged, gain: 1.35, vs: [0, 0.34, 1], even: 0.1, pure: 0.35 },
  );
  framed(e, [0.32, 0, 0, 0]);
});
rich('bone-knee', 192, 192, (e) => {
  e.lay(
    [
      [[997, 593], [1002, 590], [1008, 587], [1014, 593], [1021, 599]],
      [[936, 629], [968, 618], [1005, 612], [1036, 632], [1067, 651]],
      [[945, 662], [972, 656], [999, 652], [1026, 666], [1052, 678]],
      [[935, 698], [964, 683], [997, 672], [1024, 684], [1045, 706]],
    ],
    { ...forged, gain: 1.35, vs: [0, 0.3, 0.64, 1], even: 0.05, pure: 0.25 },
  );
  framed(e, [0.15, 0.12, 0.13, 0.12]);
  // Cracks run from the ridge to both sides.
  for (const d of ['M96 100L62 134L70 150', 'M96 74L128 104L122 130', 'M96 112L118 140']) {
    e.line(d, 0.04, 2.6, 0.8);
    e.within([1.2, 1.4], () => e.line(d, 0.95, 1.4, 0.7));
  }
});
rich('bone-lames', 256, 80, (e) => {
  e.lay(
    [
      [[950, 699], [968, 686], [993, 680]],
      [[946, 718], [966, 703], [991, 696]],
      [[950, 726], [966, 716], [989, 710]],
    ],
    { ...forged, to: [0, 0, 128, 80], mirror: 128, vs: [0, 0.56, 1], even: 0.15, pure: 0.35 },
  );
  framed(e, [0, 0, 0.42, 0]);
});
rich('bone-anklet', 256, 72, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.7, 0.6, 0.44);
  e.lay(
    [
      [[947, 752], [962, 747], [983, 744], [1002, 752], [1020, 767]],
      [[932, 786], [950, 775], [978, 768], [1003, 777], [1031, 798]],
    ],
    { ...forged, to: [44, 0, 168, 72], even: 0.2, pure: 0.4, feather: [26, 0, 26, 0] },
  );
  framed(e, [0, 0, 0.3, 0]);
});
// Along the foot from heel to toe, and across it from one welt over the instep to the other.
rich('bone-boot', 288, 160, (e) => {
  grained(e, 'leather', 'edge');
  e.grain('accent', 'leather', [950, 822, 40, 24], { force: 0.6 });
  e.wash('accent', 0.34, 0.44, 0.5, 0.44, 0.34);
  ironed(e, [0, 0, 160, 160], 90, 23, { gain: 0.72, dye: 'leather' });
  // Creased over the ankle, with a strap around the heel.
  for (const [x, a] of [[70, 0.9], [96, 0.7], [118, 0.8], [140, 0.6]]) {
    e.soft(`M${x} -6Q${x + 14} 80 ${x} 166`, 0, { width: 6, blur: 9, alpha: a });
    e.soft(`M${x + 9} -6Q${x + 23} 80 ${x + 9} 166`, 1, { width: 6, blur: 8, alpha: a * 0.6 });
  }
  e.stain('M-6 -6H150V24H-6Z M-6 136H150V166H-6Z', 'rust', { blur: 26, alpha: 0.6 });
  e.within([44, 0], () => {
    e.soft('M0 -6V166', 0, { width: 28, blur: 10, alpha: 1 });
    e.fill('M-11 -9H11V169H-11Z', 0.6, 'accent');
    for (const x of [-10, 10]) e.line(`M${x} -6V166`, 0.92, 2, 0.8);
    for (const y of [16, 60, 100, 144]) e.rivet(0, y, 4);
  });
  // The toe cap, in the shadow of the band above it.
  e.lay(
    [935, 948, 966, 990, 1008].map((x, i) => {
      const y = [828, 820, 816, 820, 832][i];
      return [[x, y], [x, lerp(y, 850, 0.5)], [x, 849]];
    }),
    { ...forged, to: [204, 0, 84, 160], even: 0.7, gain: 0.9, pure: 0.35, feather: [0, 30, 0, 0] },
  );
  ironed(e, [236, 0, 52, 160], 60, 9, { gain: 0.8 });
  e.soft('M204 -6V166', 0, { width: 20, blur: 14, alpha: 1 });
  e.soft('M232 40Q238 80 232 120', 1, { width: 8, blur: 14, alpha: 0.5 });
  e.line('M216 80H288', 0.98, 2, 0.5);
  e.soft('M290 -6V166', 0, { width: 24, blur: 14, alpha: 0.8 });
  scarred(e, 21, 10);
});
rich('bone-sole', 192, 40, (e) =>
  e.lay(
    [
      [[1213, 850], [1255, 852], [1301, 849]],
      [[1213, 860], [1255, 863], [1301, 860]],
    ],
    { ...forged, even: 0.6, gain: 0.7 },
  ),
);

// Bracers. The iron plate runs from its front edge around the outside to the one behind.
rich('bone-guard', 192, 192, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.6, 0.5, 0.4);
  ironed(e, [0, 0, 192, 192], 96, 31);
  e.lay(
    [
      [[888, 307], [907, 311], [926, 321], [944, 331]],
      [[890, 332], [902, 336], [918, 345], [937, 353]],
      [[890, 368], [900, 370], [912, 373], [929, 378]],
      [[888, 397], [898, 393], [911, 389], [926, 399]],
      [[882, 420], [893, 412], [906, 405], [923, 400]],
    ],
    {
      ...forged,
      to: [0, 0, 104, 192],
      vs: [0, 0.2, 0.56, 0.84, 1],
      turned: true,
      mirror: 96,
      even: 0.3,
      feather: [40, 0, 0, 0],
    },
  );
  framed(e, [0.12, 0.11, 0.13, 0.11]);
  scarred(e, 14, 10);
});
rich('bone-wrap', 224, 128, (e) =>
  e.lay(
    [
      [[947, 336], [962, 340], [978, 350], [988, 359]],
      [[938, 352], [955, 355], [968, 363], [977, 372]],
      [[931, 370], [945, 372], [957, 379], [965, 387]],
      [[929, 388], [941, 391], [951, 398], [957, 405]],
      [[929, 402], [940, 405], [949, 411], [953, 414]],
    ],
    {
      dye: 'leather',
      gilt: 'raw',
      trim: 0,
      to: [0, 0, 112, 128],
      turned: true,
      mirror: 112,
      even: 0.6,
      gain: 1.0,
    },
  ),
);
rich('bone-hand', 96, 80, (e) => {
  e.lay(
    [
      [[890, 413], [905, 408], [920, 407]],
      [[890, 431], [903, 428], [919, 430]],
      [[890, 450], [899, 446], [910, 442]],
    ],
    { ...forged, even: 0.6, turned: true, gain: 1.1 },
  );
  scarred(e, 8, 6);
  nicked(e, 3, 5);
});
rich('bone-armlet', 256, 40, (e) =>
  e.lay(
    [
      [[1214, 263], [1230, 250], [1249, 242], [1268, 239]],
      [[1216, 276], [1232, 266], [1251, 259], [1270, 255]],
    ],
    { dye: 'leather', trim: 0, to: [0, 0, 128, 40], mirror: 128, even: 0.5 },
  ),
);

// Black hair with a cold shine and sunlit ends, laid over the tail of the painted topknot.
rich('bone-hair', 128, 192, (e) => {
  e.grain('base', 'hide', [1100, 14, 14, 8], { force: 0.3 });
  e.wash('base', 0.5, 0.6, 0.5);
  e.lay(
    [
      [[1102, 24], [1111, 7]],
      [[1092, 29], [1088, 13]],
      [[1080, 40], [1072, 25]],
      [[1072, 50], [1061, 40]],
    ],
    { dye: 'hide', trim: 0, even: 0.7, gain: 1.9, to: [0, 0, 64, 192], mirror: 64 },
  );
  // Long strands, some of them in the sun.
  const at = chance(1);
  for (let i = 0; i < 84; i++) {
    const x = 132 * at(i) - 2,
      sway = 9 * (at(i + 60) - 0.5),
      long = 26 + 40 * at(i + 30),
      sunny = i % 3 === 0;
    e.line(
      `M${x} ${170 * at(i + 90) - 40}q${sway} ${long * 0.5} 0 ${long}t${sway} ${long * 0.9}`,
      sunny ? 0.96 : 0,
      1 + 1.4 * at(i + 9),
      sunny ? 0.6 : 0.7,
    );
  }
  e.stain('M-6 -6H134V60H-6Z', 'sky', { blur: 50, alpha: 0.6 });
  e.stain('M-6 90H134V200H-6Z', 'rust', { blur: 60, alpha: 0.9 });
});
// A braid of three strands: each crosses over the last.
rich('bone-braid', 48, 160, (e) => {
  e.grain('base', 'hide', [1100, 14, 14, 8], { force: 0.3 });
  e.wash('base', 0.3);
  for (let i = -1; i < 9; i++) {
    const y = 20 * i,
      side = i % 2 ? 1 : -1,
      strand = [
        `M${side * 26} ${y - 4}Q${side * 8} ${y + 2} ${-side * 14} ${y + 26}`,
        `Q${-side * 6} ${y + 40} ${side * 6} ${y + 34}Q${side * 24} ${y + 22} ${side * 28} ${y + 14}Z`,
      ].join('');
    e.within([24, 0], () => {
      e.soft(strand, 0, { width: 5, blur: 4, alpha: 1 });
      e.fill(strand, 0.6);
      e.clip(strand, () => {
        for (let k = 0; k < 6; k++) {
          const lift = 5 * k - 4;
          e.line(
            `M${side * 28} ${y + lift}Q${side * 8} ${y + 4 + lift} ${-side * 12} ${y + 28 + lift}`,
            k % 2 ? 0.02 : 0.95 - 0.08 * k,
            1.6,
            k % 2 ? 0.7 : 0.55,
          );
        }
      });
    });
  }
  e.stain('M-6 60H54V170H-6Z', 'rust', { blur: 50, alpha: 0.7 });
});
// Copper, steel and copper again.
rich('bone-bead', 48, 48, (e) =>
  e.lay([[[1082, 171], [1094, 171]], [[1082, 189], [1094, 189]]], { dye: 'hide', trim: 1, even: 0 }),
);

// ——— Hunters, mages and clerics ———
// Their badges, drawn from one half: a star with four long points and a sun with eight rays.
const callings = {
  star: { fill: ['M0 -110L15 -26L64 -64L26 -15L110 0L26 15L64 64L15 26L0 110Z'], cut: ['M0 -17L12 0L0 17Z'] },
  sun: {
    fill: [
      'M0 -44Q44 -44 44 0Q44 44 0 44Z',
      ...[0, 1, 2, 3, 4].map((i) => {
        const at = (turn, r) => `${max(0, r * sin(turn))} ${-r * cos(turn)}`,
          turn = (i * PI) / 4;
        return `M${at(turn, i % 2 ? 84 : 112)}L${at(turn + 0.24, 52)}L${at(turn - 0.24, 52)}Z`;
      }),
    ],
    cut: ['M0 -24Q24 -24 24 0Q24 24 0 24Z'],
  },
};
// A line of gold thread.
const thread = (e, d, w = 3) => {
  e.line(d, 0.05, w + 2.6, 0.8);
  e.line(d, 0.62, w, 1, 'trim');
  e.within([-0.6, -0.8], () => e.line(d, 0.95, w * 0.34, 0.8));
};
// A row of fangs in thread between two lines, which borders everything they embroider.
const fanged = (e, y, h, step) => {
  let d = '';
  for (let x = -step; x < e.w + step; x += step) d += `M${x} ${y}L${x + step / 2} ${y + h}L${x + step} ${y}`;
  thread(e, d, 2.4);
  for (const at of [y - 5, y + h + 5]) thread(e, `M-6 ${at}H${e.w + 6}`, 3.4);
};
rich('bone-tooled', 224, 160, (e) => {
  grained(e, 'leather', 'edge');
  e.wash('base', 0.6, 0.5, 0.4, 0.3);
  // The skull is burnt into the hide, between knots that were cut with a knife.
  const burnt = (d, w) => {
    e.line(d, 0.08, w, 0.85);
    e.within([1, 1.4], () => e.line(d, 0.86, 1.2, 0.5));
  };
  e.halves(112, () => {
    e.within([0, 72, 0.5], () => {
      for (const d of badge.fill) e.fill(d, 0.14);
      for (const d of badge.fill) e.within([2, 3], () => e.line(d, 0.8, 2, 0.5));
      for (const d of badge.cut) e.fill(d, 0.6);
    });
    burnt('M58 30Q92 18 92 52Q88 78 68 66Q58 52 74 46', 4);
    burnt('M58 124Q92 136 92 102Q88 82 72 92Q62 104 76 110', 4);
    for (const [x, y] of [[100, 24], [100, 136], [40, 14], [40, 146]]) e.rivet(x, y, 5);
  });
  e.stitches('M8 8H216V152H8Z', 0.8);
  mottledHide(e, 7);
});
rich('bone-vest', 320, 192, (e) => {
  grained(e, 'red', 'edge');
  e.grain('accent', 'green', swatches.skin[2], { force: 0.5 });
  e.wash('base', 0.62, 0.54, 0.46, 0.34);
  e.folds([
    [30, 20, 200, 6, 18],
    [70, 40, 200, 12, 16, 0.8],
    [250, 40, 200, -12, 16, 0.8],
    [290, 20, 200, -6, 18],
  ]);
  // Bare skin where it falls open.
  const open = 'M112 -9H208L160 112Z';
  e.soft('M100 -9L160 124L220 -9', 0, { width: 14, blur: 10, alpha: 0.8 });
  e.fill(open, { stops: [[0, 0.3], [0.5, 0.6], [1, 0.4]], y0: 0, y1: 112 }, 'accent');
  e.clip(open, () => {
    e.soft('M160 0V112', 0, { width: 6, blur: 10, alpha: 0.7 });
    e.soft('M108 -9L160 116L212 -9', 0, { width: 16, blur: 14, alpha: 0.9 });
  });
  e.halves(160, () => {
    thread(e, 'M54 -9L0 122V200', 5);
    thread(e, 'M70 -9L14 124V200', 2.4);
    for (let i = 0; i < 6; i++) e.rivet(58 - 9.4 * i, 8 + 21 * i, 3);
    thread(e, 'M150 40Q110 46 92 84Q84 118 104 140Q92 112 110 92Q126 76 150 74', 2.6);
  });
});
rich('bone-sleeve', 160, 160, (e) => {
  grained(e, 'red', 'edge');
  e.grain('accent', 'crimson', swatches.red[2], { force: 0.6 });
  e.wash('base', 0.62, 0.54, 0.46, 0.5);
  e.creases([
    [-10, 34, 100, 16, 13],
    [60, 56, 110, -14, 13],
    [-10, 78, 110, 14, 12],
  ]);
  e.fill('M-9 110H169V169H-9Z', lit(0.56, 0.44, 0.32, 110, 160), 'accent');
  e.soft('M-6 107H166', 0, { width: 6, blur: 8, alpha: 0.9 });
  fanged(e, 120, 20, 20);
});
for (const [name, mark] of Object.entries(callings)) {
  // Seen from the front in the middle, with its hem at the bottom.
  rich('bone-robe-' + name, 416, 240, (e) => {
    grained(e, 'red', 'edge');
    e.grain('accent', 'crimson', swatches.red[2], { force: 0.6 });
    e.wash('base', 0.64, 0.56, 0.48, 0.42);
    e.folds(
      [14, 48, 84, 120, 156, 176, 232, 252, 288, 324, 360, 394].map((x, i) => [
        x, 14 * (i % 3), 196, (x - 208) * 0.05, 20 + 6 * (i % 2), 0.7 + 0.3 * (i % 2),
      ]),
    );
    // Threads run down the folds and end in fangs. The hem is twice as wide as it is painted.
    for (const x of [18, 86, 130, 286, 330, 398]) {
      const long = 112 + 9 * (x % 5);
      thread(e, `M${x} -6V${long}`, 2.4);
      e.within([x, long, 0.6, 1], () => {
        e.fill('M-7 0H7L0 26Z', 0.84, 'trim');
        e.line('M-7 0H7L0 26Z', 0.08, 2, 0.8);
      });
    }
    for (const [x, y, size] of [[44, 144, 36], [156, 138, 34], [100, 158, 22]])
      for (const side of [-x, x]) e.within([208 + side, y, 0.56, 1], () => sigil(e, mark, 0, 0, size));
    for (const x of [164, 252]) {
      thread(e, `M${x} -6V66`, 2.4);
      for (const y of [76, 90, 102]) e.within(
        [x, y, 0.05, 0.09],
        () => e.fill('M0 -60L44 0L0 60L-44 0Z', 0.9, 'trim'),
      );
    }
    e.fill('M-9 188H425V249H-9Z', lit(0.56, 0.44, 0.3, 188, 240), 'accent');
    e.soft('M-6 184H422', 0, { width: 7, blur: 9, alpha: 0.9 });
    fanged(e, 200, 22, 26);
    e.stain('M-6 222H422V250H-6Z', 'hide', { blur: 20, alpha: 0.5 });
  });
  rich('bone-stole-' + name, 112, 288, (e) => {
    grained(e, 'red', 'edge');
    e.wash('base', 0.66, 0.58, 0.5, 0.4);
    e.folds([
      [36, 60, 290, -4, 16, 0.6],
      [76, 70, 290, 5, 16, 0.6],
    ]);
    // It hangs a third longer than it is painted.
    e.within([56, 74, 1, 0.76], () => sigil(e, mark, 0, 0, 38));
    e.within([56, 206, 1, 0.76], () => sigil(e, badge, 0, 0, 34));
    for (const y of [132, 148, 164]) e.within(
      [56, y, 0.09, 0.1],
      () => e.fill('M0 -60L44 0L0 60L-44 0Z', 0.9, 'trim'),
    );
    for (const x of [8, 104]) e.band(`M${x} -6V294`, 6);
    e.band('M-6 276H118', 9);
  });
  rich('bone-mantle-' + name, 224, 112, (e) => {
    grained(e, 'red', 'edge');
    e.wash('base', 0.66, 0.54, 0.4);
    e.folds([
      [40, -6, 118, -8, 16, 0.7],
      [84, -6, 118, -3, 14, 0.6],
      [142, -6, 118, 3, 14, 0.6],
      [186, -6, 118, 8, 16, 0.7],
    ]);
    sigil(e, mark, 112, 54, 34);
    e.halves(112, () => sigil(e, mark, 76, 58, 13));
    thread(e, 'M12 12H212V100H12Z', 3);
  });
  // A disc of gold with a stone in it, for buckles and pendants.
  rich('bone-disc-' + name, 88, 88, (e) => {
    grained(e, 'iron', 'edge');
    e.wash('base', 0.92, 0.7, 0.44);
    e.fill('M44 44m-32 0a32 32 0 1 0 64 0a32 32 0 1 0 -64 0', 0.2);
    sigil(e, mark, 44, 44, 30);
    for (let i = 0; i < 12; i++) e.rivet(44 + 38 * sin((i * PI) / 6), 44 + 38 * cos((i * PI) / 6), 2.6);
  });
}

rich('bone-cloak', 320, 288, (e) => {
  grained(e, 'red');
  e.wash('base', 0.42, 0.54, 0.5, 0.56);
  e.folds([
    [28, 10, 298, -12, 26],
    [84, 6, 298, -10, 28, 0.9],
    [136, 6, 298, 2, 24, 0.7],
    [186, 6, 298, 4, 26, 0.7],
    [242, 6, 298, 10, 28, 0.9],
    [292, 10, 298, 14, 26],
  ]);
  e.soft('M-6 262H326V298H-6Z', 0.05, { blur: 50, alpha: 0.7 });
  sign(e, [160, 160, 196, 92]);
});
const bevel = 'M44 -6L42 30L32 60L28 92L34 122L52 166';
rich('bone-shield', 224, 224, (e) => {
  grained(e, 'red', 'edge');
  e.grain(...swatches.dark);
  e.wash('base', 0.6, 0.52, 0.4);
  for (let x = 28; x < 224; x += 34) {
    e.line(`M${x} -6V230`, 0.04, 3, 0.8);
    e.line(`M${x + 2.5} -6V230`, 0.86, 1.4, 0.5);
  }
  
  e.line('M112 112m-104 0a104 104 0 1 0 208 0a104 104 0 1 0 -208 0', 0.05, 5, 0.8);
});
// The head of an axe, its edge to the left.
rich('bone-axe', 160, 160, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.5, 0.42, 0.34);
  scarred(e, 9, 16);
  // The ground edge is bright and full of notches.
  e.soft(bevel, 0, { width: 9, blur: 9, alpha: 1, dy: 0 });
  e.fill('M44 -9L42 30L32 60L28 92L34 122L52 170H-9V-9Z', lit(0.7, 0.86, 0.64, 0, 160));
  const at = chance(17);
  for (let i = 0; i < 26; i++) {
    const y = 160 * at(i);
    e.line(
      `M${2 + 18 * at(i + 40)} ${y}l${8 + 18 * at(i + 80)} ${5 * at(i + 9) - 2}`,
      i % 2 ? 0.95 : 0.2,
      1.5,
      0.6,
    );
  }
  e.line(bevel, 0.94, 3, 0.8, 'trim');
  for (const y of [62, 92]) e.rivet(106, y, 6);
});
// ——— Shoulder guards ———
// Orcish iron: a slab with a wall beside the head, three great horns and torn cloth.
function guard(kit, k, s) {
  const rank = kit.grade[5],
    big = kit.look === 'warlord' ? 1.25 : 0.9 + 0.1 * rank;
  const wall = slate(
    saddle(
      scaled(
        [
          [-0.05, 0.27, -0.125, -0.1, 0.165],
          [0.045, 0.185, -0.03, -0.13, 0.2],
        ],
        s,
      ),
      { arch: 0.7, inner: (u) => -0.42 * peak(u, 0.8) },
    ),
    { rows: [0, 1], cols: arched, wide: 0.06 * s, high: 0.028, region: cell('slate') },
  );
  const tier = slate(
    saddle(
      scaled(
        [
          [-0.02, 0.195, -0.06, -0.09, 0.165],
          [0.11, 0.165, 0.06, -0.12, 0.195],
          [0.235, 0.075, 0.13, -0.15, 0.185],
          [0.265, 0.0, 0.16, -0.18, 0.17],
        ],
        s,
      ),
      { arch: 0.66, outer: (u) => 0.8 + 0.2 * peak(u, 0.8) },
    ),
    {
      rows: [0, 0.3, 0.62, 1],
      cols: arched,
      wide: 0.06 * s,
      high: 0.026,
      region: cell('slate'),
      tucked: true,
    },
  );
  const low = slate(
    saddle(
      scaled(
        [
          [0.16, 0.05, 0.08, -0.12, 0.155],
          [0.265, -0.07, 0.16, -0.19, 0.16],
          [0.29, -0.16, 0.18, -0.25, 0.14],
        ],
        s,
      ),
      { arch: 0.66, outer: (u) => 0.8 + 0.2 * abs(sin(u * 3 * PI)) },
    ),
    {
      rows: [0, 1],
      cols: [0, 0.17, 0.33, 0.5, 0.67, 0.83, 1],
      wide: 0.046 * s,
      high: 0.022,
      region: cell('slate'),
      tucked: true,
    },
  );
  // One fringe of fur lines the wall. It lies along the rim and points in at the neck, clear of the jaw.
  const lip = saddle(
    scaled(
      [
        [-0.035, 0.25, -0.115, -0.1, 0.17],
        [0.045, 0.185, -0.03, -0.13, 0.2],
      ],
      s,
    ),
    { arch: 0.7 },
  );
  const mane = fringe(
    Array.from({ length: 13 }, (_, i) => lip(0, i / 12)),
    (i) => {
      const turn = (i / 12 - 0.5) * PI;
      return [-0.075 * s, -0.052 * s * cos(turn), 0.03 * s * sin(turn)];
    },
    cell('tuft'),
    { ups: (i) => unit([-0.2, cos(((i + 0.5) / 12 - 0.5) * PI), 1.2 * sin(((i + 0.5) / 12 - 0.5) * PI)]) },
  );
  // Two great ones point out over the arm and a short one stands in front.
  const horns = [
    [0.175, 0.095, 0.04, 0.16, 0.012, 0.064],
    [0.225, 0.005, 0.045, 0.115, -0.05, 0.056],
    [0.15, 0.02, 0.135, 0.055, -0.02, 0.04],
  ].map(([x, y, z, out, up, r]) =>
    horn(
      scaled(
        [
          [x, y, z],
          [x + out * 0.75 * big, y + (up * 0.55 - 0.006) * big, z + 0.012],
          [x + out * 1.45 * big, y + (up * 1.1 + 0.008) * big, z + 0.02],
          [x + out * 1.9 * big, y + (up * 1.5 + 0.055) * big, z + 0.022],
        ],
        s,
      ),
      r * s,
    ),
  );
  return [
    [rags(low, 6, 8, 0.1 * s), kit.style === 'plate' ? 'rags' : 'fur'],
    ...plated(low),
    ...plated(tier),
    [mane, 'fur'],
    ...plated(wall),
    ...horns.flatMap(({ horn, collar }) => [
      [horn, 'bone'],
      [collar, 'gild'],
    ]),
  ];
}

// What gives every orc his outline: a dome behind a tall rim, and two scalloped lames over the arm. Each
// lists its rows, how it is bent and how broad its border is.
const marks = [0, 0.27, 0.62, 1];
const scallop =
  (deep) =>
  (u) => {
    const i = min(marks.length - 2, marks.findLastIndex((m) => u >= m)),
      f = (u - marks[i]) / (marks[i + 1] - marks[i]);
    return 1 - deep * sin(PI * f) ** 0.7;
  };
const bends = [0, 0.05, 0.13, 0.2, 0.27, 0.35, 0.445, 0.54, 0.62, 0.7, 0.81, 0.93, 1];
// A plate bent over the shoulder like a roof. Its rows are those of a saddle, but its front and back lean out
// all the way down instead of hanging like doors.
const lean = 1.1;
const roof = (rows, outer = () => 1) => {
  const table = rows.map((row, i) => [i / (rows.length - 1), ...row]),
    end = cos(lean);
  return (s, u) => {
    const [rx, ry, fx, fy, d] = look(table, s * outer(u)),
      turn = (2 * u - 1) * lean,
      k = ((cos(turn) - end) / (1 - end)) ** 0.9;
    return [lerp(fx, rx, k), lerp(fy, ry, k), (d * sin(turn)) / sin(lean)];
  };
};
const cuts = {
  dome: [
    [
      [-0.052, 0.2, -0.09, 0.02, 0.155],
      [0.0, 0.2, -0.045, -0.012, 0.18],
      [0.105, 0.182, 0.05, -0.045, 0.19],
      [0.2, 0.125, 0.125, -0.062, 0.18],
    ],
    scallop(0.14),
    [0, 0.34, 0.68, 1],
    0.046,
  ],
  upper: [
    [
      [0.113, 0.139, 0.052, -0.041, 0.165],
      [0.238, 0.082, 0.148, -0.082, 0.18],
      [0.282, 0.02, 0.18, -0.124, 0.17],
    ],
    scallop(0.18),
    [0, 0.55, 1],
    0.04,
  ],
  lower: [
    [
      [0.155, 0.041, 0.09, -0.103, 0.155],
      [0.24, -0.02, 0.156, -0.145, 0.165],
      [0.264, -0.082, 0.174, -0.188, 0.15],
    ],
    scallop(0.22),
    [0, 1],
    0.038,
  ],
};
const shell = (s, name, region) => {
  const [rows, outer, bent, wide] = cuts[name];
  return slate(roof(scaled(rows, s), outer), {
    rows: bent,
    cols: bends,
    wide: wide * s,
    high: 0.034,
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
const torn = (low, s, region = 'bone-rag') => rags(low, 12, 9, 0.085 * s, { region: cell(region) });
// Horns from their roots along a curve, each with its thickness. Better guards grow longer ones.
const tower = [[0.18, 0.12, 0.02], [0.25, 0.15, 0.026], [0.306, 0.215, 0.031], [0.314, 0.305, 0.031], 0.062],
  behind = [[0.05, 0.18, -0.055], [0.066, 0.232, -0.064], [0.066, 0.29, -0.07], 0.038],
  outward = [[0.255, 0.034, 0.015], [0.318, 0.04, 0.02], [0.354, 0.075, 0.026], [0.36, 0.125, 0.03], 0.042],
  before = [[0.05, 0.095, 0.142], [0.074, 0.125, 0.18], [0.106, 0.172, 0.205], 0.044],
  aback = [[0.06, 0.09, -0.148], [0.082, 0.11, -0.19], [0.1, 0.15, -0.222], 0.032],
  high = [[0.11, 0.17, 0.085], [0.126, 0.215, 0.1], [0.13, 0.27, 0.105], 0.026];
const horned = (list, rank, s) =>
  list.flatMap(([root, ...way]) => {
    const r = way.pop() * s * (0.84 + 0.05 * rank),
      path = [root, ...way.map((p) => mix(root, p, 0.72 + 0.1 * rank))];
    const { horn: point, collar } = horn(scaled(path, s), r, {
      sides: path.length > 3 ? 7 : 6,
      collar: 1.24,
      region: cell('bone-horn'),
      socket: cell('bone-socket'),
    });
    return [
      [point, 'tusk'],
      [collar, 'cast'],
    ];
  });
// Each lists [geometry, what it is made of] for one shoulder. `k` is 0 on the weapon side.
const guards = [
  // Warriors: dark iron, great horns and torn red cloth beneath.
  (rank, k, s) => {
    const [low, up, dome] = ['lower', 'upper', 'dome'].map((name) => shell(s, name, 'bone-dome'));
    return [
      [torn(low, s), 'torn'],
      ...[low, up, dome].flatMap((part) => shelled(part, 'cast')),
      ...horned([tower, behind, outward, before, aback, high].slice(0, 4 + max(0, rank - 1)), rank, s),
    ];
  },
  // Hunters: burnt leather under a thick pelt. The skull of a beast looks out over the weapon arm, and its
  // claws are set along the other.
  (rank, k, s) => {
    const [low, up, dome] = ['lower', 'upper', 'dome'].map((name) => shell(s, name, 'bone-tooled'));
    const mane = pelt(
      [
        [-0.1, 0.18, -0.12, -0.02, 0.15],
        [-0.05, 0.29, -0.09, -0.04, 0.185],
        [0.05, 0.26, -0.02, -0.06, 0.2],
      ],
      s,
      { locks: 9, tiers: [0.7, 1], long: 0.1, hide: cell('bone-fur'), hair: cell('bone-fur') },
    );
    const trophy = () => {
      const { bone, iron } = beastSkull((0.0016 + 0.0001 * rank) * s),
        set = (g) => g.rotateX(-0.35).rotateY(0.5).translate(0.15 * s, 0.12 * s, 0.16 * s);
      return [...bone.map((g) => [set(g), 'tusk']), ...iron.slice(1, 3).map((g) => [set(g), 'cast'])];
    };
    return [
      [torn(low, s, 'bone-shred'), 'pelt'],
      ...[low, up, dome].flatMap((part) => shelled(part, 'hide')),
      ...mane.map((g) => [g, 'pelt']),
      ...(k ? horned([before, outward, aback, tower].slice(0, 2 + rank), rank, s) : trophy()),
    ];
  },
  // Mages: stiff embroidered cloth, two great horns and the crystals that grow between them.
  (rank, k, s) => {
    const [low, up, dome] = ['lower', 'upper', 'dome'].map((name) => shell(s, name, 'bone-mantle-star'));
    const crystals = Array.from({ length: 1 + rank }, (_, i) =>
      blade([
        [0.17 - 0.03 * i, 0, 0],
        [0.09 - 0.02 * i, 0.034, 0.034],
        [-0.03, 0.022, 0.022],
        [-0.05, 0, 0],
      ].map((row) => row.map((n) => n * s)))
        .rotateZ(-0.15 - 0.3 * i)
        .rotateX(0.2 - 0.35 * (i % 2))
        .translate((0.075 + 0.045 * i) * s, (0.25 - 0.045 * i) * s, (i % 2 ? 0.07 : -0.03) * s),
    );
    return [
      [torn(low, s), 'field'],
      ...shelled(low, 'sash'),
      ...shelled(up, 'sash'),
      ...shelled(dome, 'field'),
      ...horned([tower, behind, before].slice(0, rank > 1 ? 3 : 2), rank, s),
      ...crystals.map((g) => [g, 'jewel']),
    ];
  },
  // Clerics: bright cloth, with a golden sun rising behind it and its disc in front.
  (rank, k, s) => {
    const [low, up, dome] = ['lower', 'upper', 'dome'].map((name) => shell(s, name, 'bone-mantle-sun')),
      n = 5 + 2 * (rank > 1);
    const rays = Array.from({ length: n }, (_, i) => {
      const a = lerp(-0.5, 1.2, i / (n - 1)),
        way = [sin(a), cos(a), -0.1],
        root = [0.03 * s, 0.13 * s, -0.05 * s];
      return quill(
        add(root, way, 0.07 * s),
        add(root, way, (i % 2 ? 0.2 : 0.29 + 0.02 * rank) * s),
        (i % 2 ? 0.024 : 0.036) * s,
        [0, 0.1, 1],
        cell('bone-spike'),
        0.25,
      );
    });
    return [
      [torn(low, s), 'sash'],
      ...shelled(low, 'sash'),
      ...shelled(up, 'sash'),
      ...shelled(dome, 'field'),
      ...rays.map((g) => [g, 'cast']),
      ...horned([outward, before].slice(0, rank > 1 ? 2 : 1), rank, s),
      [
        plaque(disc(0.062 * s, 10), 0.026, { bevel: 0.2, region: cell('bone-disc-sun') })
          .rotateX(-0.3)
          .rotateY(0.3)
          .translate(0.09 * s, 0.09 * s, 0.19 * s),
        'cast',
      ],
    ];
  },
];

// ——— Hair ———
const strands = 'bone-hair';
// A bead of copper and steel around a braid.
const bead = (at, along, r, tall) => ring(at, along, r, tall, { sides: 7, region: cell('bone-bead') });
// A braid that ends in a loose tail below its beads.
const braid = (path, r) => {
  const [low, end] = path.slice(-2),
    way = unit(add(end, low, -1));
  return [
    plait(path.slice(0, -1), r, 4, { strands: 'bone-braid', span: [0, 1] }),
    bead(add(low, way, 0.004), way, r * 0.92, 0.024),
    lock([low, mix(low, end, 0.5), end], r * 0.95, r * 0.95, { strands, sides: 5, steps: 2 }),
  ];
};
// Orc: a high topknot that falls behind one shoulder, two braids with beads and a short beard.
const his = (a) => ({
  hair: [
    cap(
      a,
      [
        ball('', 0, 0.06, -0.03, 0.074, 0.108, 0.128),
        ball('', 0, 0.02, -0.08, 0.09, 0.1, 0.07, { k: 0.05 }),
      ],
      { waves: 6, strands, cols: 16 },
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
    // One thick tail, bound at its root. It falls behind the arm that swings the axe.
    ...[
      [
        [0, 0.12, -0.05], [-0.008, 0.215, -0.06], [-0.058, 0.264, -0.105], [-0.122, 0.195, -0.165],
        [-0.165, 0.05, -0.2], [-0.182, -0.12, -0.205], [-0.172, -0.32, -0.17],
      ],
      [
        [-0.005, 0.13, -0.06], [-0.03, 0.2, -0.1], [-0.082, 0.15, -0.15], [-0.116, 0, -0.185],
        [-0.13, -0.2, -0.185],
      ],
    ].map((path, i) =>
      lock(path, [0.066, 0.062][i], [0.06, 0.058][i], {
        strands,
        sides: [8, 6][i],
        steps: 2,
        span: [0.25 * i, 0.25 * i + 0.6],
        // Full to the very end, where it comes to a point.
        shape: (t) => (0.5 + 0.55 * ease(0.08, 0.26, t)) * (1 - 0.8 * ease(0.8, 1, t)),
      }),
    ),
    bead([-0.004, 0.182, -0.056], [-0.1, 1, -0.1], 0.044, 0.04),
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
        ball('', 0, 0.058, -0.034, 0.08, 0.112, 0.122),
        ball('', 0, 0.02, -0.08, 0.086, 0.09, 0.06, { k: 0.05 }),
      ],
      { waves: 6, strands, cols: 16 },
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
    ...[
      [
        [0, 0.13, -0.07],
        [0, 0.23, -0.11],
        [0, 0.24, -0.2],
        [0.01, 0.1, -0.28],
        [0.02, -0.1, -0.27],
        [0.01, -0.34, -0.24],
      ],
      [
        [0.02, 0.13, -0.08],
        [0.05, 0.22, -0.12],
        [0.085, 0.17, -0.21],
        [0.09, -0.01, -0.26],
        [0.07, -0.24, -0.23],
      ],
      [
        [-0.02, 0.13, -0.08],
        [-0.05, 0.22, -0.12],
        [-0.085, 0.17, -0.21],
        [-0.09, -0.01, -0.26],
        [-0.07, -0.24, -0.23],
      ],
    ].map((path, i) =>
      lock(path, [0.054, 0.036, 0.036][i], [0.048, 0.03, 0.03][i], {
        strands,
        steps: 2,
        span: [0.2 * i, 0.2 * i + 0.5],
      }),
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
const tan = 0x6b4a34;
const craft = ({ kit, hunts, dress, rich }, slot) => (hunts ? [tan, dress(slot)] : [ore(kit), rich(slot)]);
// Iron stays iron however fine the gear is, and a cleric's is gilded. It is mixed a little warmer than it was
// painted, against the blue of the sky.
const ore = (kit) => (!heroic(kit) ? kit.alloy : kit.job === 3 ? stuff.gold : 0x776658);
const violet = 0x43305c,
  ivory = 0xbfae8e;
const field = (job) => (job === 3 ? ivory : violet);

// Warriors and hunters.
// Women wear a studded collar, which joins the neck to the chest.
function choke({ p, j, g, weights, piece, put, dress }) {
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
  put(choker, stuff.leather, dress(0));
}

const savage = {
  // Bare skin, bound by a studded strap.
  trunk(fit) {
    const { p, kit, a, woman, weights, piece, put, dress, trunkAt } = fit;
    const { body, strap, top, trim } = piece('bone-trunk', () => ({
      body: bodice(
        a,
        [0, 0.08, 0.17, 0.26, 0.35, 0.44, 0.52, 0.61, 0.8, 1].map((v) => ({
          v,
          lift: v > 0.7 ? -0.01 : 0.001,
          paint: () => v / 0.66,
          // He leans over his belly, which needs light of its own. Hair shades his nape.
          tone: (u) =>
            (woman || v > 0.05 ? 1 : 0.62) + 0.75 * max(0, -cos(u * 2 * PI)) * peak(v / 0.9, 0.6),
        })),
        20,
        cell('bone-chest'),
      ),
      strap: strapped(
        trunkAt,
        [
          [0, 0.68, 0.14], [0.12, 0.585, 0.26], [0.24, 0.47, 0.4], [0.36, 0.35, 0.53], [0.48, 0.22, 0.6],
          [0.6, 0.08, 0.57], [0.74, -0.08, 0.42], [0.87, -0.2, 0.24], [1, -0.32, 0.14],
        ],
        0.11,
        0.03,
        cell('bone-strap'),
        0.72,
        10,
      ),
      ...(woman && {
        top: bodice(
          a,
          [[0.25, 0], [0.26, 0.022], [0.35, 0.03], [0.45, 0.028], [0.6, 0.02]].map(([v, lift]) => ({
            v: (u) => v - 0.04 * cos(u * 4 * PI) * ease(0.5, 0.25, v),
            lift,
            paint: () => (v - 0.25) / 0.35,
          })),
          16,
          cell('bone-bodice'),
        ),
        trim: ruff(around(16).map((u) => trunkAt(0.25 - 0.04 * cos(u * 4 * PI), u, 0.022)), 0.045),
      }),
    }));
    p.pin(weights.trunk);
    p.accent(stuff.hide);
    put(body, kit.skin, dress(0));
    p.accent(stuff.leather);
    if (woman) {
      put(top, ...craft(fit, 0));
      put(trim, stuff.hide, dress(0));
    }
    put(strap, stuff.leather, dress(0));
    if (woman) choke(fit);
  },
  // A blood-red scarf, torn along its lower edge and longest on the weapon side.
  collar({ p, hunts, woman, weights, piece, put, dress, trunkAt }) {
    if (hunts) {
      // Hunters wrap their neck in fur.
      const row = (v, lift, n) => around(n).map((u) => trunkAt(v + 0.1 * max(0, -cos(u * 2 * PI)), u, lift));
      const mane = piece('bone-mane', () => [
        ruff(row(0.12, 0.03, 16), -0.13),
        ruff(row(0.05, 0.05, 14), -0.12),
      ]);
      p.pin(weights.trunk);
      for (const part of mane) put(part, stuff.hide, dress(0));
      return;
    }
    const hem = [
      0.13, 0.17, 0.14, 0.18, 0.14, 0.2, 0.17, 0.24, 0.2, 0.29, 0.35, 0.26, 0.3, 0.22, 0.27, 0.2, 0.24, 0.17,
      0.2,
      0.15, 0.18, 0.14, 0.17, 0.14, 0.13,
    ];
    const n = hem.length - 1;
    // The folds run on behind the torn edge instead of bending with it.
    const scarf = piece('bone-scarf', () =>
      panel(4, n, cell('bone-scarf'), (x, _, r, c) => {
        const u = c / n,
          s = [0, 0.14, 0.4, 0.72, 1][r],
          front = max(0, -cos(u * 2 * PI)),
          v = lerp(0.02 + 0.135 * front ** 0.7, hem[c], s),
          [lift] = look([[0, 0.012], [0.14, 0.055], [0.4, 0.05], [1, 0.036]], s);
        return [
          ...trunkAt(v, u, lift + (woman ? 0.05 * min(1, 2 * s) : 0) + 0.012 * sin(u * 40 + s * 7)),
          1.1 - 0.2 * s,
          v / 0.36,
        ];
      }),
    );
    p.pin(weights.trunk);
    put(scarf, blood, dress(0));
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
    const { p, a, hunts, robed, piece, pair, dress, legAt, j } = fit,
      made = craft(fit, 1);
    const parts = piece('bone-boots', () => {
      const cop = cast(
        (s, u) => {
          const c = 2 * u - 1;
          return legAt(
            lerp(0.62 + 0.14 * abs(c), 1.02, s),
            0.25 + 0.23 * c,
            0.05 + 0.034 * (1 - abs(c)) + 0.006 * s,
          );
        },
        {
          rows: [0, 0.4, 1],
          cols: [0, 0.25, 0.5, 0.75, 1],
          lip: 0.01,
          band: [0.3, 0, 0, 0],
          thick: 0.024,
          region: cell('bone-cop'),
          turned: true,
          shut: ['bottom'],
        },
      );
      const knee = cast(
        (s, u) => {
          const [wide, lift] = look(
            [[0, 0.05, 0.075], [0.3, 1.14, 0.1], [0.64, 0.84, 0.076], [1, 1.08, 0.1]],
            s,
          ),
            c = 2 * u - 1;
          return legAt(
            lerp(0.8, 1.5, s) + 0.07 * abs(c) * ease(0.6, 1, s),
            0.25 + 0.25 * c * wide,
            lift + 0.045 * (1 - abs(c)) * min(1, wide * 1.4),
          );
        },
        {
          rows: [0, 0.16, 0.3, 0.64, 1],
          cols: [0, 0.25, 0.5, 0.75, 1],
          lip: 0.012,
          band: [0, 0.12, 0.13, 0.12],
          thick: 0.034,
          region: cell('bone-knee'),
          turned: true,
        },
      );
      // Three lames step down the shin, and the last one flares over the boot.
      const lame = (from, to, lift, flare, region) =>
        cast(
          (s, u) => legAt(
            lerp(from, to, s) - 0.05 * max(0, sin(u * 2 * PI)) ** 2,
            u,
            lift + flare * s + 0.02 * max(0, sin(u * 2 * PI)) ** 6,
          ),
          {
            rows: [0, 1],
            cols: around(12),
            thick: 0.02,
            region: cell(region),
            fold: (u) => (u + 0.25) % 1.0001,
            shut: ['left', 'right', 'top'],
          },
        );
      const { upper, sole } = footwear(a, 'leather', {
        toe: 0.34,
        bulk: 1.22,
        tall: 1.4,
        skin: 'bone-boot',
        tread: 'bone-sole',
        sole: 0.036,
      });
      const [half, long] = a.girth.foot,
        [ax, ay, az] = j.foot,
        [ahead, side] = [
          [sin(0.34), cos(0.34)],
          [cos(0.34), -sin(0.34)],
        ];
      // The toe cap is as round as a skull.
      const { position } = upper.attributes;
      for (let i = 0; i < position.count; i++) {
        const [x, y, z] = [0, 1, 2].map((k) => position.getComponent(i, k)),
          s = ((x - ax) * ahead[0] + (z - az) * ahead[1]) / long;
        position.setY(i, y * (1 + 0.18 * ease(0.3, 0.42, s)));
      }
      // A band of iron bends over the instep and juts out above the cap. Two spikes stand on it.
      const instep = (s, u) => {
        const turn = (u - 0.5) * PI * 0.96,
          along = lerp(0.2, 0.45, s) * long,
          x = lerp(1.34, 1.56, s) * half * sin(turn),
          y = (0.12 + lerp(1.24, 1.42, s) * cos(turn) ** 0.6) * ay;
        return [ax + ahead[0] * along + side[0] * x, y, az + ahead[1] * along + side[1] * x];
      };
      const band = cast(instep, {
        rows: [0, 1],
        cols: around(6),
        thick: 0.026,
        region: cell('bone-lames'),
        shut: ['left', 'right', 'top'],
      });
      const spikes = [0.36, 0.64].map((u) =>
        cord(
          [0, 0.5, 1].map((t) => add(instep(0.55, u), [0.1 * (u - 0.5) * t, 0.11 * t, 0.03 * t])),
          (t) => 0.042 * (1.02 - t),
          { sides: 6, region: cell('bone-spike'), caps: false },
        ),
      );
      return {
        cop,
        knee,
        lames: [
          lame(1.34, 1.62, 0.036, 0.022, 'bone-lames'),
          lame(1.54, 1.8, 0.034, 0.024, 'bone-lames'),
          lame(1.7, 2.0, 0.04, 0.075, 'bone-anklet'),
        ],
        upper,
        sole,
        spikes: [band, ...spikes],
        cuff: furred(legAt, 1.3, 11, 0.06, 0.15, [0, -1, 0]),
      };
    });
    p.accent(stuff.leather);
    pair([parts.upper, parts.sole], ...made, 'leg');
    // A robe hides the rest.
    if (robed) return;
    pair(hunts ? parts.lames.slice(1) : [...parts.lames, ...parts.spikes], ...made, 'leg');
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
    const { j, hunts, piece, pair, dress, armAt } = fit,
      made = craft(fit, 6);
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
    pair(parts.plate, ...made, 'arm');
    if (hunts) return;
    pair(parts.sockets, ...made, 'arm');
    pair(parts.horns, stuff.fur, dress(6), 'arm');
  },
  hands(fit) {
    const { p, kit, a, robed, piece, put, pair, dress } = fit;
    const { fists, guard } = piece('bone-fists', () => {
      const { at } = handFrame(a);
      return {
        fists: [1, 0.34].map((curl) => hand(a, curl, cell('bone-fist'), { bulk: 1.04 })),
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
  // Three plates on each side hang over one another like tiles, with ragged hide beneath: one in front of the
  // thigh, one beside it and the broadest over the hip.
  hips(fit) {
    const { j, g, top, hw, hd, hz, hunts, piece, pair, dress, legAt } = fit;
    const parts = piece('bone-hips' + hunts, () => {
      const seat = (s, u) => {
        const turn = lerp(2.85, 0.98, u),
          low = top - 0.14 - 0.06 * peak(u, 0.8);
        return [
          sin(turn) * (lerp(hw, j.leg[0] + g.thigh, 0.6 + 0.4 * s) + 0.05 + 0.02 * s),
          lerp(top + 0.02, low, s),
          hz + cos(turn) * (lerp(hd, g.thigh * 1.2, 0.6 + 0.4 * s) + 0.05 + 0.02 * s),
        ];
      };
      // The front ones hang from the belt and step out at every lame, clear of the thigh.
      const [out, ahead] = [legAt(0.5, 0.5, 0.1)[0], legAt(0.5, 0.25, 0.13)[2] - hz],
        low = lerp(j.leg[1], j.shin[1], 0.5);
      const front = (s, u) => {
        const turn = lerp(1.4, 0.36, u),
          step = 0.026 * ((s * 3 - 1e-4) % 1);
        return [
          sin(turn) ** 0.85 * (lerp(hw + 0.07, out, s ** 0.7) + step),
          lerp(top - 0.06, low - 0.03 * (1 - u), s),
          hz + cos(turn) ** 0.45 * (lerp(hd + 0.07, ahead, s ** 0.7) + step),
        ];
      };
      const side = (s, u) => {
        const k = peak(u, 0.7);
        return legAt(
          lerp(-0.7, 0.36 + 0.07 * k - 0.1 * (u - 0.5), s),
          lerp(0.88, 0.45, u),
          0.1 + 0.012 * k + 0.036 * s,
        );
      };
      const plate = (at, wide, region) =>
        slate(at, {
          rows: [0, 0.5, 1],
          cols: [0, 0.25, 0.5, 0.75, 1],
          wide,
          high: 0.026,
          region,
          strip: cell('bone-rim'),
          tucked: true,
        });
      const skin = (x, y, w, h) => (hunts ? cell('bone-tooled') : part('bone-dome', x, y, w, h)),
        plates = [
          plate(side, 0.05, skin(0.5, 0.05, 0.45, 0.85)),
          plate(seat, 0.05, skin(0.2, 0.2, 0.6, 0.7)),
        ];
      // Ragged hide shows below the lames and runs on around the thigh.
      const edge = [
        ...[1, 0.75, 0.5, 0.25, 0].map((u) => {
          const [x, y, z] = front(0.94, u);
          return [x * 0.92, y, lerp(hz, z, 0.9)];
        }),
        ...[0.62, 0.74, 0.86].map((u) => legAt(0.3, u, 0.05)),
      ];
      const skirt = fringe(edge, (i) => [0, -0.1 - 0.02 * sin(i * 3), 0], cell('bone-shred'), {
        ups: (i) => unit([edge[i][0] - j.leg[0], 0, edge[i][2] - hz]),
      });
      const lames = cast(front, {
        rows: [0, 0.325, 0.334, 0.658, 0.667, 1],
        cols: [0, 0.33, 0.66, 1],
        thick: 0.03,
        region: cell('bone-tasset'),
        shut: ['top'],
      });
      return { plates, lames, skirt };
    });
    const seat = [0, 1].map((k) => [bones.hips, 0.45, bones.leg[k], 0.55]),
      [, tile] = craft(fit, 7);
    pair(parts.skirt, stuff.hide, dress(7), 'leg');
    pair(parts.lames, ...craft(fit, 7), seat);
    for (const { face, frame } of parts.plates) {
      pair(face, ...craft(fit, 7), seat);
      pair(frame, ore(fit.kit), hunts ? fit.rich(7) : tile, seat);
    }
  },
  belt(fit) {
    const { p, kit, a, job, woman, weights, piece, put, rich, dress, trunkAt } = fit;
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
    if (job === 3) put(parts.disc, ore(kit), rich(0));
    // The bodice of a woman leaves no room for the crest above it.
    for (const part of parts.iron.slice(job === 3 ? 3 : +woman)) put(part, ore(kit), rich(0));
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
          deep = 0.012 + 0.066 * ease(0.2, 1, v),
          y =
            lerp(nape + 0.015 - 0.05 * u * u, 0.1, v ** 0.92) + tatters[c] * hip * 1.25 * ease(0.5, 1, v);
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
    const { p, kit, a, job, grade, piece, rich, dress, jewel } = fit,
      rank = grade[3],
      helmed = kit.hat === 'helm',
      hooded = kit.hat === 'hood';
    outfit.head(helmed || hooded ? { ...fit, kit: { ...kit, hat: '' } } : fit);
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
        stone: rank > 2 && job < 2 ? [setting([0, 0.135, 0.15], 0.014, 0.02)] : [],
      };
    });
    for (const part of parts.tusk) place(part, stuff.fur, dress(3));
    for (const part of parts.cast) place(part, ore(kit), rich(3));
    for (const part of parts.pelt) place(part, stuff.hide, dress(3));
    for (const part of parts.stone) place(part, jewel(3), paint('glow'));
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
    cap(a, scalp, { ripple: 0.006, strands: 'bone-fur', cols: 14 }),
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
  // A wrapped robe that falls open over the chest, under a string of fangs.
  trunk(fit) {
    const { p, kit, a, job, woman, weights, piece, put, rich, dress, trunkAt } = fit;
    const { vest, fangs, string, disc: gold } = piece('bone-vest' + job, () => {
      const lace = (u) => trunkAt(0.05 + 0.21 * max(0, -cos(u * 2 * PI)) ** 1.5, u, 0.03),
        spots = [-3, -2, -1, 1, 2, 3];
      return {
        vest: bodice(
          a,
          [0, 0.08, 0.17, 0.26, 0.35, 0.45, 0.55, 0.65, 0.76].map((v) => ({
            v,
            lift: v && v < 0.7 ? 0.02 : 0.012,
            paint: () => v / 0.76,
          })),
          20,
          cell('bone-vest'),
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
    p.pin(weights.trunk);
    p.accent(kit.skin);
    put(vest, field(job), dress(0));
    put(string, stuff.leather, dress(0));
    for (const part of fangs) put(part, stuff.fur, dress(0));
    put(gold, ore(kit), rich(0));
    if (woman) choke(fit);
  },
  collar() {},
  trousers() {},
  sleeves({ p, a, job, piece, pair, dress }) {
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
    pair(sleeves, field(job), dress(0), 'arm');
  },
  // Wide cuffs fall open over wrapped wrists.
  bracers({ p, kit, job, piece, pair, dress, rich, armAt, race, woman }) {
    const { bell, rim, wrap } = piece('bone-cuffs', () => {
      const size = woman ? 1 : 0.86,
        drop = (u) => 0.72 + 0.5 * max(0, -cos((u - 0.05) * 2 * PI + 1.2)),
        lift = (s, u) => look([[0, 0.022], [0.3, 0.036], [0.65, 0.062], [1, 0.094]], s)[0] * size * drop(u);
      return {
        bell: cast((s, u) => armAt(lerp(0.94, 1.76, s), u, lift(s, u)), {
          rows: [0, 0.3, 0.65, 1],
          cols: around(12),
          thick: 0.02,
          region: cell('bone-sleeve'),
          shut: ['left', 'right', 'top'],
        }),
        rim: hoop(
          armAt,
          1.72,
          1.84,
          { cols: 12, lift: (u) => lift(1, u), high: 0.012, region: cell('bone-rim') },
        ),
        wrap: cast((s, u) => armAt(lerp(1.4, 1.98, s), u, 0.018), {
          rows: [0, 1],
          cols: around(10),
          thick: 0.012,
          region: cell('bone-wrap'),
          shut: ['left', 'right', 'top'],
        }),
      };
    });
    p.accent(blood);
    pair(bell, field(job), dress(6), 'arm');
    pair(rim, ore(kit), rich(6), 'arm');
    pair(wrap, stuff.leather, dress(6), 'arm');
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
    const { skirt, stole } = piece('bone-robe' + job, () => {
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
    put(skirt, field(job), dress(7));
    p.pin((x, y) => bind(flapPins((top - y) / (top - before(1)[0]), 0)));
    put(stole, blood, dress(7));
  },
  shoulderguards({ p, kit, pins, race, woman, job, grade, piece, rich, dress, jewel }) {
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
    const colours = {
      ...roles({ ...kit, rich: rich(5), dress: dress(5) }),
      jewel: [jewel(5), paint('glow')],
    };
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
const roles = (kit) => ({
  cast: [ore(kit), kit.rich ?? paint('armour', kit.trim(5))],
  tusk: [stuff.fur, kit.dress ?? paint('dress', kit.trim(5))],
  torn: [blood, kit.dress ?? paint('dress', kit.trim(5))],
  hide: [tan, kit.dress ?? paint('dress', kit.trim(5))],
  pelt: [stuff.hide, kit.dress ?? paint('dress', kit.trim(5))],
  field: [field(kit.job), kit.dress ?? paint('dress', kit.trim(5))],
  sash: [blood, kit.dress ?? paint('dress', kit.trim(5))],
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
      gem: [
        blade([[1.66 + 0.03 * rank, 0, 0], [1.46, 0.078, 0.078], [1.32, 0.07, 0.07], [1.18, 0, 0]]),
        ...(
          rank > 1 ? both(
            blade([[1.52, 0, 0], [1.42, 0.036, 0.036], [1.28, 0, 0]]).rotateZ(-0.1).translate(-0.04, 0, 0),
          ) : []
        ),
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
      gem: [PI / 2, -PI / 2].map(
        (turn) => setting([0, 0, 0.03], 0.036, 0.036).rotateY(turn).translate(0, 0.72, 0),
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
  guard: (kit, k, s) => (heroic(kit) ? guards[kit.job](kit.grade[5], k, s) : guard(kit, k, s)),
  hair: [his, hers],
  hem: (c) => tatters[c],
};
