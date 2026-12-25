// What else the orcs wear: rags, pelts and knees, hair, and the clothes of the other callings.
import { brushed, folio, furrier } from './forge.js';
import { lit } from './garments.js';
import { ease } from './rulers.js';
import {
  badge, swatches, grained, forged, chance, ironed, beaten, bevelled, veined, ridged, scarred, mottledHide,
  seamed, soiled, creased,
} from './bonemail.js';
import { armour } from './tables/armour.js';

const { sin, cos, PI, min, max } = Math;
const { rich } = folio('orc');
// Torn cloth, its folds running down into the tears.
rich('bone-rag', 256, 112, (e) => {
  grained(e, 'red');
  e.wash('base', 0.24, 0.5, 0.62, 0.56);
  const at = chance(9);
  e.folds(Array.from({ length: 11 }, (_, i) => [
    24 * i + 14 * at(i), -6, 118, 16 * (at(i + 20) - 0.5), 12 + 8 * at(i + 40), 0.6 + 0.4 * at(i + 60),
  ]));
  for (let i = 0; i < 26; i++) {
    const [x, y] = [256 * at(i + 80), 112 * at(i + 110)];
    e.line(`M${x} ${y}l${8 * at(i) - 4} ${10 + 14 * at(i + 5)}`, i % 2 ? 0.1 : 0.9, 1.3, 0.35);
  }
  e.stain('M-6 84H262V118H-6Z', 'rust', { blur: 26, alpha: 0.5 });
});
// Iron is mixed a little warmer than it was painted, against the blue of the sky. The fur is a wolf's, dark
// at the roots and pale where it ends.
const { iron, wolf } = armour;
const { tint, coat } = furrier({
  deep: [26, 20, 20],
  shade: [66, 54, 50],
  brown: [104, 82, 68],
  grey: [134, 118, 108],
  ash: [170, 153, 140],
  pale: [218, 203, 186],
  warm: [186, 148, 112],
});
const among = (list) => (t, dice) => list[Math.floor(dice * list.length * 0.999)];
// The hide from the neck down. It repeats to either side as its own reflection.
rich('bone-pelt', 224, 176, (e) =>
  brushed(e, wolf, (c) => {
    c.fillStyle = tint('shade', 1);
    c.fillRect(-9, -9, 250, 200);
    const hue = among(['shade', 'shade', 'brown', 'grey', 'grey', 'ash']);
    coat(c, [224, 176], 260, [46, 6.4], () => 0, hue, 4);
  }),
);
// Four locks side by side, tips down. Their hairs run together into two points.
rich('bone-fur', 256, 128, (e) =>
  brushed(e, wolf, (c) => {
    const ground = c.createLinearGradient(0, 0, 0, 128);
    for (const [name, t] of [['deep', 0], ['shade', 0.3], ['grey', 0.75], ['ash', 1]])
      ground.addColorStop(t, tint(name, 1));
    c.fillStyle = ground;
    c.fillRect(-9, -9, 280, 150);
    for (let j = 0; j < 4; j++) {
      c.save();
      c.beginPath();
      c.rect(64 * j - (j ? 0 : 9), -9, 64 + (j % 3 ? 0 : 9), 150);
      c.clip();
      c.translate(64 * j, 0);
      const flow = (x) => (x > 46 ? 55 - x : (32 - x) * 0.55),
        hue = (t, dice) => among(
          t < 0.4 ? ['deep', 'shade', 'shade', 'brown']
            : t < 0.75 ? ['shade', 'brown', 'grey', 'grey', 'ash']
              : j % 2 ? ['ash', 'pale', 'warm', 'grey'] : ['ash', 'pale', 'pale', 'grey'],
        )(t, dice);
      coat(c, [64, 128], 62, [46, 5.4], flow, hue, 11 + j);
      // It is round: deep along both sides.
      for (const [x, k] of [[0, 1], [64, -1]]) {
        const g = c.createLinearGradient(x, 0, x + k * 15, 0);
        g.addColorStop(0, tint('deep', 0.6));
        g.addColorStop(1, tint('deep', 0));
        c.fillStyle = g;
        c.fillRect(min(x, x + k * 15), -9, 15, 150);
      }
      c.restore();
    }
  }),
);

// Hips and hanging cloth.
// The mark of the horned skull, from its better half.
const marked = { dye: 'crimson', trim: 0, even: 0.15, gain: 1.2 };
// It keeps its pale gold on cloth of any colour, for it is the second dye that it is made of.
const gilded = { second: 'gold', other: (r, g) => ease(0.35, 0.55, g / max(0.01, r)) };
const mark = (e, [x, y, w, h]) =>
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
  // The cloth is wider than the painted one, so the skull is drawn taller to keep its own shape.
  mark(e, [89, 70, 174, 134]);
});
// Plates that hang over the thigh, with a border below and along the side toward the middle.
const lapped = [
  [
    [[1072, 462], [1059, 456], [1045, 453], [1028, 449]],
    [[1070, 484], [1055.5, 481], [1030, 481], [1005, 480]],
    [[1068, 498], [1056, 498], [1030, 497], [998, 497]],
  ],
  [
    [[1083, 420], [1074, 416], [1066, 413], [1056, 411]],
    [[1080, 445], [1067, 438.6], [1050, 436], [1036, 434]],
    [[1078, 461], [1066, 456], [1050, 451], [1032, 446]],
  ],
];
lapped.forEach((rows, kind) => rich('bone-tasset-' + kind, 256, 112, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.44, 0.36);
  ironed(e, [60, 0, 196, 112], 110, 41 + kind, { gain: 0.85 });
  e.lay(rows, {
    ...forged,
    to: [0, 0, 190, 112],
    us: [0, 0.2, 0.6, 1],
    vs: [0, 0.66, 1],
    even: 0.4,
    feather: [0, 0, 60, 0],
  });
  const wide = [0, 0, 38, 38];
  beaten(e, 17 + 5 * kind, { box: [38, 0, 218, 74], stains: 0.7 });
  bevelled(e, wide, 43 + 6 * kind, { cover: 0.5 });
  for (const x of [58, 150, 236]) e.rivet(x, 58, 4.6, 'base');
  veined(e, wide, 5);
  e.soft('M-9 -4H265', 0, { width: 26, blur: 16, alpha: 1 });
}));
// The broad ones over the hip are framed all around.
rich('bone-hip', 240, 160, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.44, 0.38, 0.32);
  ironed(e, [0, 0, 240, 160], 115, 61, { gain: 0.85 });
  const wide = [30, 31, 35, 36];
  beaten(e, 25, { box: [30, 26, 180, 106] });
  bevelled(e, wide, 53);
  for (const [x, y] of [[52, 46], [190, 46], [52, 108], [190, 108]]) e.rivet(x, y, 5, 'base');
  veined(e, wide);
});
// Hide with the hair on it, torn off below.
rich('bone-shred', 192, 160, (e) => {
  grained(e, 'hide');
  e.wash('base', 0.36, 0.5, 0.6, 0.66);
  for (const x of [0, 64, 128])
    e.lay(
      [
        [[1080, 424], [1090, 424]],
        [[1078, 480], [1091, 480]],
        [[1077, 528], [1091, 534]],
      ],
      { dye: 'hide', trim: 0, even: 0.4, to: [x, 0, 64, 160], turned: x === 64, feather: [10, 0, 10, 0] },
    );
  const at = chance(16);
  for (let i = 0; i < 90; i++) {
    const [x, y] = [192 * at(i), 175 * at(i + 90) - 15],
      lean = 7 * (at(i + 40) - 0.5);
    e.line(`M${x} ${y}q${lean} 9 ${lean * 0.4} ${13 + 12 * at(i + 7)}`, i % 2 ? 0.05 : 0.98, 1.5, 0.45);
  }
});

// Knees, greaves and boots.
// The plate above the knee has a border along its peak only.
rich('bone-cop', 224, 112, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.5, 0.4, 0.3);
  const rows = [
    [[985, 562], [1002, 552], [1018.5, 543], [1039, 556], [1057, 571]],
    [[987, 574], [1004, 564], [1016, 557], [1034, 568], [1050, 582]],
    [[988, 598], [1002, 592], [1012, 586], [1028, 600], [1040, 612]],
  ];
  e.lay(rows, { ...forged, vs: [0, 0.3, 1], even: 0.45 });
  bevelled(e, [34, 0, 0, 0], 11, { cover: 0.4 });
  ridged(e, 112, 0, 116, 3);
  beaten(e, 5, { box: [0, 38, 224, 74], stains: 0.4 });
  veined(e, [34, 0, 0, 0]);
  e.soft('M-9 118H233', 0, { width: 40, blur: 24, alpha: 0.8 });
});
// The knee plate, as it is painted: a peak above, pinched sides and an arch below.
rich('bone-knee', 256, 208, (e) => {
  const rows = [
    [[940, 632], [946, 627], [972, 609], [1008, 588], [1037, 616], [1062, 643], [1068, 651]],
    [[943, 639], [953, 633], [979, 617], [1004, 607], [1028, 626], [1052, 652], [1063, 661]],
    [[949, 657], [957, 653], [978, 640], [1000, 632], [1022, 648], [1044, 668], [1055, 676]],
    [[944, 685], [955, 671], [975, 661], [996, 656.5], [1018, 668], [1036, 682], [1048, 695]],
    [[937, 697], [948, 690], [967, 680], [995, 672.5], [1018, 682], [1038, 700], [1047, 711]],
  ];
  e.lay(rows, { ...forged, us: [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1], vs: [0, 0.16, 0.5, 0.82, 1], even: 0.5 });
  const wide = [33, 26, 37, 26];
  bevelled(e, wide, 21, { cover: 0.42 });
  beaten(e, 8, { box: [30, 36, 196, 132], stains: 0.6 });
  ridged(e, 128, 0, 208, 5);
  // Cracks run from the ridge to both sides.
  for (const d of ['M128 122L104 132L88 154L70 162', 'M127 72L150 92L162 118', 'M129 126L152 140L176 138']) {
    e.line(d, 0.03, 2.4, 0.85);
    e.within([1, 1.6], () => e.line(d, 1, 1.3, 0.75));
  }
  veined(e, wide);
});
// A band around the shin: dark where it slips under the plate above, with a bright border below.
const banded = (e, rows, vs, border, seed) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.42);
  ironed(e, [0, 0, e.w, e.h], 90, seed, { gain: 0.8 });
  const middle = e.w / 2;
  e.lay(rows, {
    ...forged,
    to: [middle, 0, e.w * 0.24, e.h],
    mirror: middle,
    vs,
    even: 0.45,
    feather: [0, 0, 40, 0],
  });
  bevelled(e, [0, 0, border, 0], seed, { cover: 0.45, long: 30 });
  beaten(e, seed, { box: [0, 0, e.w, e.h - border], stains: 0.5 });
  ridged(e, middle, 0, e.h, seed);
  e.soft(`M-9 -4H${e.w + 9}`, 0, { width: 20, blur: 14, alpha: 1 });
  veined(e, [0, 0, border, 0], 6);
};
rich('bone-lames', 448, 88, (e) => banded(e, [
  [[986.5, 717], [1005, 728], [1025, 748]],
  [[985, 740], [1005, 751], [1024, 768]],
  [[990, 697], [1010, 710], [1030, 732]],
  [[988.5, 708], [1008, 723], [1026, 746]],
], [0, 0.5, 0.56, 1], 38, 4));
rich('bone-anklet', 448, 80, (e) => banded(e, [
  [[985, 738], [1004, 746], [1024, 766]],
  [[984.5, 744], [1004, 753], [1024, 774]],
  [[976, 768.5], [1004, 777], [1029, 800]],
], [0, 0.26, 1], 58, 7));
// Along the foot from heel to toe, and across it from one welt over the instep to the other.
// Worn brown leather, from the heel on the left to the toe and from the sole over the instep to the sole. The
// painted boot shows its outer side.
rich('bone-boot', 288, 160, (e) => {
  grained(e, 'leather', 'edge');
  e.wash('base', 0.34, 0.5, 0.58, 0.62, 0.58, 0.5, 0.34);
  const sides = [
    [[1166, 835], [1178, 837], [1192, 838], [1210, 842], [1230, 847], [1258, 849], [1286, 846]],
    [[1167, 818], [1178, 816], [1192, 822], [1208, 824], [1228, 830], [1258, 832], [1282, 832]],
    [[1169, 800], [1178, 797], [1190, 810], [1206, 806], [1226, 810], [1254, 815], [1272, 820]],
  ];
  const hide = { dye: 'leather', trim: 0, even: 0.55, gain: 1.35 };
  e.lay(sides, { ...hide, to: [0, 0, 288, 66], feather: [0, 0, 0, 26] });
  e.lay([...sides].reverse(), { ...hide, to: [0, 94, 288, 66], feather: [0, 26, 0, 0] });
  // Creases gather where the ankle bends, and run out over both sides.
  for (const [x, y, dx, dy, w] of [
    [84, 80, 34, -46, 9], [84, 80, 30, 48, 9], [104, 82, 34, -40, 10], [106, 78, 32, 40, 10],
    [128, 80, 30, -34, 9], [130, 80, 28, 32, 9], [152, 80, 22, -28, 7], [152, 80, 22, 28, 7],
  ]) {
    const way = `M${x} ${y}q${dx * 0.1} ${dy * 0.6} ${dx} ${dy}`;
    e.soft(way, 0, { width: w * 0.7, blur: w, alpha: 0.75 });
    e.line(way, 0.03, 1.8, 0.5);
    e.within([w * 0.7, 0], () => {
      e.soft(way, 1, { width: w * 0.5, blur: w * 0.6, alpha: 0.4 });
      e.line(way, 0.92, 1.2, 0.35);
    });
  }
  // A counter is sewn around the heel, and a band of hide lies over the instep.
  const seam = 'M42 -6Q66 34 60 80Q66 126 42 166';
  e.soft(seam, 0, { width: 9, blur: 8, alpha: 0.9 });
  e.line(seam, 0.03, 2.4, 0.9);
  e.within([-3, 0], () => e.line(seam, 0.95, 1.6, 0.6));
  e.within([-8, 0], () => e.stitches(seam, 0.8));
  const band = 'M168 -9H190Q184 80 190 169H168Q160 80 168 -9Z';
  e.soft(band, 0, { blur: 12, alpha: 0.9, dy: 2 });
  e.fill(band, lit(0.46, 0.62, 0.46, 0, 160));
  for (const x of [168, 189]) e.line(`M${x} -9Q${x - 7} 80 ${x} 169`, x < 180 ? 0.95 : 0.7, 2, 0.7);
  for (const y of [22, 50, 110, 138]) e.rivet(176, y, 4.4);
  beaten(e, 23, { stains: 0.6, scars: 1.2 });
  // It is dark along the sole, with mud splashed over it.
  for (const y of [0, 160]) e.soft(`M-6 ${y}H294`, 0, { width: 18, blur: 14, alpha: 0.8 });
});
// The iron cap over the toes, from its rim to the sole and from one side to the other.
rich('bone-toe', 224, 120, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.54, 0.6, 0.4);
  e.lay(
    [
      [[966, 813], [990, 820], [1010, 840]],
      [[965, 824], [988, 829], [1004, 842]],
      [[963, 848], [985, 848], [1008, 850]],
    ],
    { ...forged, pure: 0, gain: 0.8, to: [112, 0, 112, 120], mirror: 112, vs: [0, 0.3, 1], even: 0.6 },
  );
  ironed(e, [0, 30, 224, 90], 70, 8, { gain: 0.9 });
  beaten(e, 31, { box: [0, 30, 224, 90], stains: 0.35, scars: 0.8 });
  bevelled(e, [30, 0, 0, 0], 13, { cover: 0.7, long: 26 });
  ridged(e, 112, 30, 124, 9);
  e.soft('M-9 122H233', 0, { width: 18, blur: 14, alpha: 0.9 });
});
// The edge of a thick sole: nailed leather, trodden pale above, cracked and dark with mud below.
rich('bone-sole', 384, 40, (e) => {
  e.grain('base', 'leather', [962, 820, 38, 28], { force: 0.2 });
  e.wash('base', 0.66, 0.56, 0.42, 0.26, 0.16);
  const at = chance(19);
  for (let i = 0; i < 26; i++) {
    const x = 384 * at(i);
    e.soft(`M${x} 12h${16 + 30 * at(i + 9)}`, i % 2, { width: 9, blur: 6, alpha: 0.24 });
  }
  // Its upper edge is worn pale.
  e.line('M-9 11.4H393', 0.9, 1.8, 0.45);
  let worn = '';
  for (let x = -6; x < 390; x += 14 + 30 * at(x))
    worn += `M${x} ${11 + 2 * at(x + 5)}l${2 + 4 * at(x + 9)} 0.8`;
  e.line(worn, 0.98, 1.6, 0.6);
  for (let i = 0; i < 17; i++) {
    const x = 23 * i + 11 * at(i),
      way = `M${x} ${9 + 4 * at(i + 5)}l${5 * at(i + 40) - 2} ${9 + 14 * at(i + 60)}`;
    e.line(way, 0.03, 2, 0.8);
    e.within([1.7, 0.4], () => e.line(way, 0.95, 1, 0.5));
  }
  // Layer on layer of hide. The rest runs together under the foot, so it has only seams that go around.
  for (const y of [21.5, 26]) {
    e.line(`M-9 ${y}H393`, 0.03, 1.5, 0.85);
    e.line(`M-9 ${y + 1.4}H393`, 0.7, 0.9, 0.5);
  }
});
// Bracers. The iron plate runs from its front edge around the outside to the one behind.
rich('bone-guard', 256, 224, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.56, 0.5, 0.44);
  ironed(e, [0, 0, 256, 224], 130, 31, { gain: 0.95 });
  e.stain('M30 20H226V120H30Z', 'sky', { blur: 50, alpha: 0.6 });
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
      to: [0, 0, 138, 224],
      vs: [0, 0.2, 0.56, 0.84, 1],
      turned: true,
      mirror: 128,
      even: 0.45,
      gain: 1.25,
      feather: [50, 0, 0, 0],
    },
  );
  const wide = [28, 29, 32, 29];
  beaten(e, 14, { box: [29, 28, 198, 164] });
  bevelled(e, wide, 33, { cover: 0.75 });
  for (const [x, y] of [[48, 46], [208, 46], [48, 172], [208, 172]]) e.rivet(x, y, 5, 'base');
  veined(e, wide);
});
rich('bone-wrap', 224, 128, (e) => {
  e.lay(
    [
      [[947, 336], [962, 340], [978, 350], [988, 359]],
      [[938, 352], [955, 355], [968, 363], [977, 372]],
      [[931, 370], [945, 372], [957, 379], [965, 387]],
      [[929, 388], [941, 391], [951, 398], [957, 405]],
      [[929, 402], [940, 405], [949, 411], [953, 414]],
    ],
    { dye: 'leather', gilt: 'raw', trim: 0, to: [0, 0, 112, 128], turned: true, mirror: 112, even: 0.6 },
  );
  // Strap over strap.
  for (const y of [22, 50, 78, 104]) {
    e.soft(`M-6 ${y + 5}Q112 ${y + 13} 230 ${y + 5}`, 0, { width: 6, blur: 7, alpha: 0.9 });
    e.line(`M-6 ${y}Q112 ${y + 8} 230 ${y}`, 0.95, 1.8, 0.75);
    e.line(`M-6 ${y + 2.4}Q112 ${y + 10.4} 230 ${y + 2.4}`, 0.03, 1.8, 0.8);
  }
});
rich('bone-hand', 128, 96, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.5, 0.42);
  e.lay(
    [
      [[890, 413], [905, 408], [920, 407]],
      [[890, 431], [903, 428], [919, 430]],
      [[890, 450], [899, 446], [910, 442]],
    ],
    { ...forged, even: 0.6, turned: true },
  );
  beaten(e, 8);
  bevelled(e, [16, 14, 20, 14], 3, { cover: 0.6, long: 24, size: 0.8 });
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
      sunny = i % 5 === 0;
    e.line(
      `M${x} ${170 * at(i + 90) - 40}q${sway} ${long * 0.5} 0 ${long}t${sway} ${long * 0.9}`,
      sunny ? 0.96 : 0,
      1 + 1.4 * at(i + 9),
      sunny ? 0.6 : 0.7,
    );
  }
  e.stain('M-6 -6H134V60H-6Z', 'sky', { blur: 50, alpha: 0.6 });
  e.stain('M-6 120H134V200H-6Z', 'rust', { blur: 60, alpha: 0.5 });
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
  star: {
    fill: ['M0 -110L15 -26L64 -64L26 -15L110 0L26 15L64 64L15 26L0 110Z'],
    cut: ['M0 -17L12 0L0 17Z'],
    set: true,
  },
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
    set: true,
  },
};
// Loose threads catch the light all over a weave, down to `low`.
const woven = (e, seed, n, low = e.h) => {
  const at = chance(seed),
    ways = ['', ''];
  for (let i = 0; i < n; i++)
    ways[i % 2] += `M${e.w * at(i)} ${low * at(i + 90)}l${5 * at(i + 3) - 2.5} ${8 + 13 * at(i + 7)}`;
  ways.forEach((d, i) => e.line(d, 0.06 + 0.88 * i, 1.3, 0.3));
};
// A line of gold thread.
const thread = (e, d, w = 3) => {
  e.line(d, 0.05, w + 2.6, 0.8);
  e.line(d, 0.62, w, 1, 'trim');
  e.within([-0.6, -0.8], () => e.line(d, 0.95, w * 0.34, 0.8));
};
const stitches = (from) => Array.from({ length: 29 }, (_, i) => `M-10 ${from + 9 * i}l140 46`).join('');
// Embroidery in heavy gold thread. The stitches lie across each shape, and its edge is corded. A stone is
// `set` into the opening of a star or a sun, and through any other the cloth shows.
const sewn = (e, { fill, cut = [], set }, at) => {
  const [shape, hole] = [fill.join(''), cut.join('')];
  e.within(at, () => {
    for (const s of [-1, 1]) e.within([s < 0 ? 0.5 : -0.5, 0, s, 1], () => {
      e.soft(shape, 0, { width: 16, blur: 12, alpha: 0.8, dy: 5 });
      e.fill(shape, lit(0.9, 0.66, 0.4, -100, 110), 'trim');
      e.clip(shape, () => {
        e.line(stitches(-140), 0.12, 3, 0.4);
        e.line(stitches(-136), 1, 2, 0.35);
      });
      e.line(shape, 0.05, 8, 0.9);
      e.within([-2, -3], () => e.line(shape, 0.98, 3, 0.7));
      if (hole) {
        e.fill(hole, set ? lit(0.4, 0.62, 0.9, -24, 24) : 0.2, 'accent');
        e.line(hole, 0.04, 5, 0.9);
      }
    });
    if (set) e.fill('M-13 -4Q-10 -15 2 -14Q-4 -6 -13 -4Z', 1, null);
  });
};
// A pair of tusks around a stone, which grows up from every hem.
const tusked = {
  fill: [
    'M3 4Q46 2 58 -40Q64 -78 40 -112Q44 -70 24 -50Q8 -38 3 -34Z',
    'M8 12Q58 22 92 -6Q104 -22 104 -50Q86 -14 56 -4Q30 2 8 0Z',
    'M0 -62L13 -84L0 -112Z',
  ],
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
  e.wash('base', 0.62, 0.56, 0.5, 0.38);
  woven(e, 12, 90);
  // It is pulled tight from the shoulders to the belt, and gathers under the arms and along the spine.
  e.halves(160, () => {
    seamed(e, 'M78 -9Q92 70 74 201');
    creased(e, [
      [62, 30, -46, 150, 8, 13], [92, 44, -44, 150, 9, 12], [108, 20, -14, 120, 7, 11],
      [70, 100, -48, 92, 6, 11], [122, 58, -30, 126, 8, 13], [142, 30, -18, 90, 6, 11],
      [104, 128, -30, 66, 4, 9], [150, 96, -26, 96, 7, 12], [40, 128, -30, 60, 4, 9],
    ]);
    sewn(e, tusked, [118, 150, 0.17, 0.2, -0.2]);
    sewn(e, callings.star, [140, 60, 0.14, 0.19]);
  });
  soiled(e, 3, 9);
  // The edge that folds over it lies in the painted shade.
  e.soft('M96 -9L160 136L224 -9', 0, { width: 26, blur: 16, alpha: 0.8 });
  e.halves(160, () => {
    thread(e, 'M0 122V200', 5);
    thread(e, 'M150 40Q110 46 92 84Q84 118 104 140Q92 112 110 92Q126 76 150 74', 2.6);
  });
  e.soft('M-6 190H326', 0, { width: 22, blur: 18, alpha: 0.7 });
});
// The turned-down edge of a robe, bordered with cord around a row of fangs.
rich('bone-lapel', 256, 48, (e) => {
  grained(e, 'red', 'edge');
  e.wash('base', 0.6, 0.66, 0.5);
  woven(e, 5, 30);
  fanged(e, 14, 20, 16);
  for (const y of [2, 46]) e.soft(`M-6 ${y}H262`, 0, { width: 6, blur: 6, alpha: 0.7 });
});
// A faceted stone, seen from three sides: a bright edge between two planes and a light that burns within.
rich('bone-stone', 64, 96, (e) => {
  e.wash('base', 0.5, 0.36, 0.2);
  for (const [d, v] of [
    ['M-9 -9H20L24 60L-9 105Z', 0.3], ['M20 -9H46L38 58L24 60Z', 0.86], ['M46 -9H73V105L38 58Z', 0.42],
    ['M24 60L38 58L73 105H-9Z', 0.16], ['M20 -9L28 22L46 -9Z', 1], ['M-9 20L22 34L24 60L-9 70Z', 0.44],
  ]) e.fill(d, v);
  e.soft('M31 16V70', 1, { width: 8, blur: 12, alpha: 0.7 });
  for (const d of ['M20 -9L28 22L24 60L-9 105', 'M46 -9L28 22', 'M38 58L73 105', 'M24 60L38 58L46 -9'])
    e.line(d, 1, 1.6, 0.85);
  e.stain('M24 10L38 10L36 56L25 56Z', 'sky', { blur: 10, alpha: 0.5 });
});
rich('bone-sleeve', 160, 160, (e) => {
  grained(e, 'red', 'edge');
  e.grain('accent', 'crimson', swatches.red[2], { force: 0.6 });
  e.wash('base', 0.72, 0.64, 0.54, 0.5);
  e.creases([
    [-10, 18, 90, 12, 14],
    [70, 30, 110, -10, 14],
    [-10, 44, 120, 14, 15],
    [50, 60, 120, -12, 15],
    [-10, 88, 110, 10, 13],
    [80, 100, 100, -8, 12],
  ]);
  woven(e, 21, 50, 108);
  // Cloth bunches in the crook of the arm and hangs from the shoulder.
  creased(e, [
    [-6, 22, 78, 14, 8, 10], [58, 48, 104, 2, 9, 11], [-6, 60, 96, 4, 7, 10], [88, 12, 80, 8, 8, 10],
    [34, -6, 8, 50, 5, 9], [112, -6, -6, 46, -5, 9], [70, 92, 92, -4, 6, 10], [-6, 96, 70, 6, 5, 9],
  ]);
  seamed(e, 'M4 -9V112');
  soiled(e, 9, 6);
  for (const [i, x] of [20, 60, 100, 140].entries())
    sewn(e, i % 2 ? callings.star : tusked, [x, i % 2 ? 48 : 56, 0.13, 0.17]);
  e.fill('M-9 110H169V169H-9Z', lit(0.56, 0.44, 0.32, 110, 160), 'accent');
  e.soft('M-6 107H166', 0, { width: 6, blur: 8, alpha: 0.9 });
  fanged(e, 120, 20, 20);
  // A braid of gold runs around the upper arm.
  fanged(e, 74, 12, 16);
});
for (const [name, mark] of Object.entries(callings)) {
  // Seen from the front in the middle, with its hem at the bottom. Other layers hang over the upper third.
  rich('bone-robe-' + name, 416, 240, (e) => {
    grained(e, 'red', 'edge');
    e.grain('accent', 'crimson', swatches.red[2], { force: 0.6 });
    e.wash('base', 0.5, 0.6, 0.62, 0.5);
    e.folds(
      [14, 48, 84, 120, 156, 176, 232, 252, 288, 324, 360, 394].map((x, i) => [
        x, 14 * (i % 3), 196, (x - 208) * 0.05, 20 + 6 * (i % 2), 0.7 + 0.3 * (i % 2),
      ]),
    );
    // Between the broad folds lie narrow ones, which begin under the belt and run out toward the hem.
    const at = chance(31);
    creased(e, Array.from({ length: 24 }, (_, i) => {
      const x = 416 * ((i + 0.5 * at(i)) / 24),
        y = 16 + 74 * at(i + 40);
      return [x, y, (x - 208) * 0.06, 70 + 60 * at(i + 70), 4 * at(i + 9) - 2, 7 + 6 * at(i + 20)];
    }));
    for (const x of [70, 192, 224, 346]) {
      const lean = 0.04 * (x - 208);
      seamed(e, `M${x} -9Q${x + lean} 90 ${x + 2 * lean} 184`);
    }
    woven(e, name.length, 120, 180);
    soiled(e, 5, 14);
    e.fill('M-9 184H425V249H-9Z', lit(0.62, 0.5, 0.34, 184, 240), 'accent');
    e.soft('M-6 180H422', 0, { width: 9, blur: 10, alpha: 0.9 });
    // Pairs of tusks stand in a row above the hem, with a star or a sun over every other one.
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const x = 208 + side * (13 + 30 * i);
        sewn(e, tusked, [x, 172, 0.135, i % 2 ? 0.34 : 0.24]);
        if (i % 2) sewn(e, mark, [x, i === 3 ? 82 : 108, 0.16, 0.24]);
        else for (const y of [98, 116]) e.within(
          [x, y, 0.05, 0.09],
          () => e.fill('M0 -60L44 0L0 60L-44 0Z', 0.9, 'trim'),
        );
      }
    fanged(e, 198, 20, 20);
    for (let x = 10; x < 416; x += 20) e.rivet(x, 203, 2.4, 'trim');
    e.stain('M-6 214H422V250H-6Z', 'hide', { blur: 24, alpha: 0.7 });
    e.soft('M-6 232H422', 0, { width: 14, blur: 14, alpha: 0.6 });
  });
  rich('bone-stole-' + name, 112, 288, (e) => {
    grained(e, 'red', 'edge');
    e.wash('base', 0.62, 0.72, 0.66, 0.5);
    e.folds([
      [36, 60, 290, -4, 16, 0.6],
      [76, 70, 290, 5, 16, 0.6],
    ]);
    woven(e, 3, 50);
    // It hangs a third longer than it is painted.
    sewn(e, mark, [56, 66, 0.36, 0.3]);
    sewn(e, tusked, [56, 136, 0.36, 0.28]);
    sewn(e, badge, [56, 200, 0.36, 0.3]);
    sewn(e, tusked, [56, 258, 0.36, 0.22]);
    for (const x of [8, 104]) {
      e.band(`M${x} -6V294`, 6);
      for (let y = 8; y < 288; y += 14) e.rivet(x, y, 2, 'accent');
    }
    e.band('M-6 276H118', 9);
  });
  rich('bone-mantle-' + name, 224, 112, (e) => {
    grained(e, 'red', 'edge');
    e.wash('base', 0.7, 0.62, 0.4);
    e.folds(
      [21, 61, 101, 131, 171, 206].map((x, i) => [x, -6, 118, (x - 112) * 0.12, 14, 0.6 + 0.2 * (i % 2)]),
    );
    woven(e, 8, 40);
    for (const [i, x] of [23, 67, 112, 157, 201].entries()) {
      sewn(e, tusked, [x, 91, 0.19, 0.24]);
      sewn(e, i % 2 ? badge : mark, [x, 36, 0.19, 0.19]);
    }
    thread(e, 'M-6 101H230', 2.6);
  });
  // A disc of gold with a stone in it, for buckles and pendants.
  rich('bone-disc-' + name, 88, 88, (e) => {
    grained(e, 'iron', 'edge');
    e.wash('base', 0.92, 0.7, 0.44);
    e.fill('M44 44m-32 0a32 32 0 1 0 64 0a32 32 0 1 0 -64 0', 0.2);
    sewn(e, mark, [44, 44, 0.27, 0.27]);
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
  mark(e, [160, 116, 196, 108]);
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

export { iron, wolf };
