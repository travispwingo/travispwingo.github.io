import { Easel, arch, outline, run, sym } from './brushwork.js';
import { canvasOf } from './gallery.js';
import { faces } from './faces.js';
import { shelve } from './pages.js';

// Every cell of the wardrobe sheet. Sizes are in pixels.
// A torso, arm or leg unrolls its garment. The front is at the middle of a torso. On a limb it is at a
// quarter, the outer side is at the middle and the inner seam at both ends. y runs down the body.
//   torso   0 collar   0.06 shoulders   0.36 below the chest   0.64 waist   1 crotch
//   arm     0 shoulder   0.5 elbow   1 wrist            leg   0 hip   0.45 knee   1 ankle
const make = (name, w, h, paint) => shelve('common', name, [w, h], () => new Easel(w, h).show(paint));
export const lit = (top, middle, bottom, y0, y1) => ({
  stops: [
    [0, top],
    [0.45, middle],
    [1, bottom],
  ],
  y0,
  y1,
});

// ——— Torsos ———
const torso = (name, paint) => make('torso-' + name, 448, 320, paint);
// Breathing muscle beneath thin cloth or bare skin.
export function physique(e, k = 1) {
  e.front(() => {
    e.soft(
      run([
        [4, 96],
        [30, 112],
        [70, 108],
        [92, 84],
      ]),
      0.02,
      { width: 7, blur: 12, alpha: 0.7 * k },
    );
    e.soft('M44 66m-26 0a26 15 0 1 0 52 0a26 15 0 1 0 -52 0', 1, { blur: 22, alpha: 0.42 * k });
    e.soft('M0 40V190', 0.02, { width: 5, blur: 9, alpha: 0.6 * k });
    for (const [y, w] of [
      [134, 30],
      [160, 28],
      [186, 24],
    ]) {
      e.soft(
        run([
          [2, y],
          [w * 0.6, y + 3],
          [w, y - 6],
        ]),
        0.02,
        { width: 3, blur: 7, alpha: 0.6 * k },
      );
      e.soft(`M${w * 0.5} ${y - 13}m-9 0a9 7 0 1 0 18 0a9 7 0 1 0 -18 0`, 1, { blur: 10, alpha: 0.34 * k });
    }
    e.soft(
      run([
        [42, 122],
        [50, 170],
        [30, 226],
      ]),
      0.02,
      { width: 5, blur: 12, alpha: 0.55 * k },
    );
    for (let i = 0; i < 3; i++)
      e.soft(
        run([
          [60 + i * 9, 122 + i * 15],
          [78 + i * 5, 126 + i * 14],
          [94, 116 + i * 14],
        ]),
        0.02,
        { width: 3, blur: 7, alpha: 0.45 * k },
      );
  });
  e.back(() => {
    e.soft('M0 20V230', 0.02, { width: 7, blur: 12, alpha: 0.8 * k });
    e.soft(
      run([
        [18, 40],
        [54, 78],
        [40, 118],
        [14, 150],
      ]),
      0.02,
      { width: 5, blur: 12, alpha: 0.6 * k },
    );
    e.soft('M40 60m-20 0a20 22 0 1 0 40 0a20 22 0 1 0 -40 0', 1, { blur: 20, alpha: 0.3 * k });
  });
}
torso('leather', (e) => {
  e.wash('base', 0.66, 0.52, 0.4, 0.3);
  e.scumble(11, 30, 70, 0.09);
  physique(e, 0.55);
  e.within([224, 0], () => {
    // Shirt at the open collar, laced down the front.
    e.fill(
      sym([
        [0, 104],
        [16, 44],
        [40, -9],
        [0, -9],
      ]),
      lit(0.66, 0.6, 0.4, 0, 104),
      'accent',
    );
    e.soft(
      sym([
        [0, 104],
        [16, 44],
        [40, -9],
        [0, -9],
      ]),
      0,
      { width: 6, blur: 10, alpha: 0.6 },
    );
    e.halves(0, () => {
      e.band(
        run([
          [1, 108],
          [17, 46],
          [40, 4],
          [66, -4],
        ]),
        6,
        { kind: 'base', body: 0.7 },
      );
      e.stitches(
        run([
          [12, 112],
          [27, 52],
          [50, 16],
        ]),
      );
      e.stitches(
        run([
          [40, 110],
          [58, 168],
          [48, 250],
        ]),
      );
      e.soft(
        run([
          [36, 110],
          [54, 168],
          [44, 250],
        ]),
        0,
        { width: 3, blur: 5, alpha: 0.6 },
      );
      e.stitches(
        run([
          [104, 60],
          [96, 150],
          [104, 250],
        ]),
        0.6,
      );
      e.creases([
        [54, 184, 44, 8, 9],
        [50, 214, 52, -6, 10],
      ]);
    });
    e.soft('M0 108V290', 0, { width: 5, blur: 8, alpha: 0.8 });
    for (let y = 60; y < 200; y += 18) {
      const w = y < 100 ? 16 - (y - 60) * 0.16 : 9;
      e.line(`M${-w} ${y}L${w} ${y + 12}M${w} ${y}L${-w} ${y + 12}`, 0.08, 5, 0.8);
      e.line(`M${-w} ${y}L${w} ${y + 12}M${w} ${y}L${-w} ${y + 12}`, 0.86, 2.4, 1, 'accent');
    }
    // A buckled strap for the quiver.
    const strap = run([
      [-108, 26],
      [-40, 92],
      [36, 146],
      [112, 188],
    ]);
    e.soft(strap, 0, { width: 24, blur: 10, alpha: 0.8, dy: 4 });
    e.line(strap, 0.05, 23);
    e.line(strap, 0.36, 19);
    e.within([-3, -6], () => e.line(strap, 0.74, 2, 0.8));
    e.stitches(
      run([
        [-104, 38],
        [-38, 100],
        [32, 151],
        [104, 191],
      ]),
      0.62,
    );
    e.within([-34, 97, 1, 1, 0.72], () => {
      e.band(
        outline([
          [-13, -15, 4],
          [13, -15, 4],
          [13, 15, 4],
          [-13, 15, 4],
        ]),
        5,
      );
      e.line('M-12 0H8', 0.9, 3, 1, 'trim');
    });
  });
  for (const x of [0, 448])
    e.within([x, 0], () => {
      e.soft('M0 20V280', 0, { width: 4, blur: 7, alpha: 0.7 });
      e.stitches('M-5 20V280');
      e.stitches(
        arch([
          [0, 88],
          [60, 74],
          [108, 44],
        ]),
      );
      e.soft(
        arch([
          [0, 92],
          [60, 78],
          [108, 48],
        ]),
        0,
        { width: 3, blur: 6, alpha: 0.6 },
      );
    });
});
torso('mage', (e) => {
  e.wash('base', 0.74, 0.56, 0.44, 0.36);
  physique(e, 0.35);
  e.within([224, 0], () => {
    e.folds([
      [-70, 120, 230, 24, 20, 0.8],
      [66, 116, 232, -22, 20, 0.8],
    ]);
    // Dark inner robe between two gilded lapels that cross at the waist.
    e.fill(
      sym([
        [0, 215],
        [30, 130],
        [40, 50],
        [24, -9],
        [0, -9],
      ]),
      lit(0.5, 0.42, 0.3, 0, 200),
      'accent',
    );
    e.halves(0, () => {
      e.soft(
        run([
          [34, 0],
          [44, 50],
          [32, 130],
          [2, 214],
        ]),
        0,
        { width: 12, blur: 14, alpha: 0.8 },
      );
      e.band(
        run([
          [36, -6],
          [47, 50],
          [35, 132],
          [2, 218],
        ]),
        11,
      );
      e.line(
        run([
          [52, 40],
          [44, 120],
          [18, 190],
        ]),
        0.95,
        1.6,
        0.6,
        'trim',
      );
      e.band(
        run([
          [60, -4],
          [74, 60],
          [62, 120],
        ]),
        3.5,
        { drop: 0.3 },
      );
      for (const [x, y] of [
        [74, 78],
        [68, 104],
      ])
        e.rivet(x, y, 4);
    });
    star(e, 0, 96, 22);
    e.line('M0 122V196', 0.9, 2, 0.8, 'trim');
  });
  for (const x of [0, 448])
    e.within([x, 0], () => {
      e.folds([
        [-40, 90, 230, 16, 22, 0.8],
        [40, 90, 230, -16, 22, 0.8],
      ]);
      star(e, 0, 80, 34);
    });
});
torso('cleric', (e) => {
  e.wash('base', 0.9, 0.68, 0.5, 0.36, 0.26);
  physique(e, 0.55);
  // Cloth pulls from the shoulders and gathers under the belt.
  for (const x of [224, 0, 448])
    e.halves(x, () =>
      e.folds([
        [66, 40, 210, 14, 18, 0.7],
        [92, 60, 220, 2, 20, 0.9],
        [48, 150, 250, -10, 14, 0.8],
        [106, 150, 260, -16, 16, 0.8],
      ]),
    );
  e.within([224, 0], () => {
    e.folds([
      [-80, 130, 240, 20, 20, 0.6],
      [80, 130, 240, -20, 20, 0.6],
    ]);
    // A dyed stole falls from both shoulders.
    e.halves(0, () => {
      const stole = outline([
        [18, -9],
        [66, -9],
        [52, 90, 30],
        [40, 330],
        [6, 330],
        [10, 110, 40],
      ]);
      e.slab(stole, lit(0.72, 0.54, 0.36, 0, 300), { kind: 'accent', rim: 0.6 });
      e.band(
        run([
          [18, -6],
          [12, 110],
          [8, 326],
        ]),
        6,
        { drop: 0.4 },
      );
      e.band(
        run([
          [66, -6],
          [52, 90],
          [42, 326],
        ]),
        6,
        { drop: 0.4 },
      );
      sun(e, 29, 226, 12);
      e.rivet(33, 176, 4);
      e.rivet(31, 276, 4);
    });
    e.slab('M0 58L30 96L0 134L-30 96Z', lit(0.9, 0.6, 0.4, 58, 134), { kind: 'trim' });
    sun(e, 0, 96, 22);
  });
  // A dyed yoke crosses the shoulders behind and narrows down the spine.
  for (const x of [0, 448])
    e.within([x, 0], () => {
      e.slab(
        sym([
          [0, 330],
          [20, 330],
          [26, 150, 30],
          [64, 96, 24],
          [112, 62, 10],
          [112, -9],
          [0, -9],
        ]),
        lit(0.74, 0.54, 0.34, 0, 300),
        { kind: 'accent', rim: 0.5 },
      );
      e.halves(0, () =>
        e.band(
          run([
            [112, 62],
            [64, 96],
            [30, 150],
            [20, 330],
          ]),
          7,
          { drop: 0.6 },
        ),
      );
      sun(e, 0, 96, 34);
    });
});
torso('tunic', (e) => {
  e.wash('base', 0.92, 0.7, 0.52, 0.4, 0.26);
  e.scumble(7, 26, 80, 0.09);
  physique(e, 0.5);
  // Folds hang from the shoulders and gather above the belt, where the cloth blouses over it.
  for (const x of [224, 0, 448])
    e.halves(x, () => {
      e.folds([
        [58, 30, 200, 12, 18, 0.9],
        [88, 54, 214, 4, 20, 1],
        [34, 116, 214, -8, 14, 0.9],
        [106, 120, 216, -10, 16, 0.9],
      ]);
      e.creases([
        [16, 176, 92, 16, 15, 1.2],
        [30, 202, 84, -12, 14, 1.1],
      ]);
    });
  e.soft('M-6 214H454', 0, { width: 18, blur: 18, alpha: 0.75 });
  e.soft('M-6 4H454', 1, { width: 8, blur: 9, alpha: 0.5 });
  e.within([224, 0], () => {
    e.fill(
      sym([
        [0, 86],
        [12, 34],
        [30, -9],
        [0, -9],
      ]),
      lit(0.62, 0.52, 0.3, 0, 86),
      'accent',
    );
    e.halves(0, () => {
      e.soft(
        run([
          [2, 90],
          [15, 36],
          [33, 0],
        ]),
        0,
        { width: 7, blur: 9, alpha: 0.7 },
      );
      e.line(
        run([
          [2, 90],
          [15, 36],
          [33, 0],
        ]),
        0.9,
        3.4,
        0.9,
      );
      e.stitches(
        run([
          [10, 92],
          [23, 40],
          [44, 4],
        ]),
        0.95,
      );
      e.creases([
        [26, 150, 66, 14, 12],
        [40, 188, 60, -12, 12],
        [14, 214, 80, 10, 11],
        [60, 74, 46, 16, 9],
      ]);
    });
    for (const y of [50, 72]) e.line(`M-11 ${y}L10 ${y + 7}M11 ${y}L-10 ${y + 7}`, 0.9, 2.2, 1, 'accent');
  });
  for (const x of [0, 448])
    e.within([x, 0], () => {
      e.soft('M0 30V250', 0, { width: 6, blur: 14, alpha: 0.5 });
      e.creases([
        [-60, 150, 120, 16, 13],
        [-70, 200, 140, -12, 13],
        [-60, 60, 120, 14, 11],
      ]);
    });
});

// ——— Heraldry ———
// A badge lists what to fill, line and cut out of one half. The other is its mirror image. Those of each people
// are in its own file.
const heraldry = {
  star: {
    fill: ['M0 -100L15 -18L70 -44L32 6L88 22L26 32L42 84L8 44L0 112Z'],
    line: ['M0 -124Q96 -106 104 -6Q98 84 40 112', 'M116 -30L116 -8'],
  },
  sun: {
    fill: [
      'M0 -38Q38 -38 38 0Q38 38 0 38Z',
      'M0 -104L12 -46H0Z',
      'M34 -78L34 -32L22 -42Z',
      'M80 -34L46 -4L42 -20Z',
      'M84 26L42 22L48 8Z',
      'M52 78L26 40L38 32Z',
      'M0 130L16 46H0Z',
    ],
    line: ['M0 -56Q56 -56 58 0Q56 56 0 58'],
  },
};
export function sigil(e, badge, x, y, size) {
  const { fill, line = [], cut = [] } = badge,
    k = size / 100;
  const each = (draw) => {
    for (const s of [-1, 1]) e.within([x, y, s * k, k], draw);
  };
  each(() => {
    for (const d of fill) {
      e.soft(d, 0, { width: 6 / k, blur: 6, alpha: 0.8, dy: 3 });
      e.line(d, 0.05, 5 / Math.max(k, 0.3), 0.9);
    }
    for (const d of line) e.line(d, 0.05, 8 + 4 / Math.max(k, 0.3), 0.9);
  });
  each(() => {
    for (const d of fill) {
      e.fill(
        d,
        {
          stops: [
            [0, 0.92],
            [0.5, 0.6],
            [1, 0.42],
          ],
          y0: -100,
          y1: 110,
        },
        'trim',
      );
      e.line(d, 0.98, 1.2 / Math.max(k, 0.25), 0.8);
    }
    for (const d of line) {
      e.line(d, 0.58, 8, 1, 'trim');
      e.within([-1.4, -1.8], () => e.line(d, 0.95, 2.4, 0.9));
    }
    for (const d of cut) e.fill(d, 0.12, 'accent');
  });
}
const star = (e, x, y, size) => sigil(e, heraldry.star, x, y, size);
const sun = (e, x, y, size) => sigil(e, heraldry.sun, x, y, size);

// ——— Arms ———
const arm = (name, paint) => make('arm-' + name, 144, 304, paint);
const armMuscle = (e, k = 1) => {
  e.soft('M34 92m-13 0a13 34 0 1 0 26 0a13 34 0 1 0 -26 0', 1, { blur: 18, alpha: 0.45 * k });
  e.soft('M72 34m-26 0a26 26 0 1 0 52 0a26 26 0 1 0 -52 0', 1, { blur: 24, alpha: 0.5 * k });
  e.soft(
    run([
      [22, 56],
      [50, 70],
      [72, 78],
      [100, 66],
      [124, 54],
    ]),
    0,
    { width: 5, blur: 12, alpha: 0.75 * k },
  );
  e.soft(
    run([
      [58, 74],
      [60, 110],
      [52, 146],
    ]),
    0,
    { width: 5, blur: 10, alpha: 0.6 * k },
  );
  e.soft('M100 96m-14 0a14 32 0 1 0 28 0a14 32 0 1 0 -28 0', 1, { blur: 18, alpha: 0.34 * k });
  e.soft(
    run([
      [10, 146],
      [40, 156],
      [72, 150],
      [110, 158],
      [136, 148],
    ]),
    0,
    { width: 4, blur: 10, alpha: 0.5 * k },
  );
  e.soft('M56 196m-14 0a14 34 0 1 0 28 0a14 34 0 1 0 -28 0', 1, { blur: 18, alpha: 0.4 * k });
  e.soft(
    run([
      [78, 166],
      [84, 210],
      [76, 276],
    ]),
    0,
    { width: 4, blur: 10, alpha: 0.5 * k },
  );
};
arm('bare', (e) => {
  e.wash('base', 0.62, 0.52, 0.46, 0.42);
  armMuscle(e, 1.6);
});
// Cloth falls in long pulls from the shoulder, bunches at the elbow and darkens toward the cuff.
const sleeveCloth = (e) => {
  e.wash('base', 0.86, 0.66, 0.5, 0.42, 0.3);
  armMuscle(e, 0.45);
  e.folds([
    [30, 10, 128, 8, 14, 0.7],
    [70, 24, 120, -4, 16, 0.7],
    [112, 10, 128, -10, 14, 0.7],
  ]);
  e.creases([
    [-6, 118, 86, 18, 14, 1.15],
    [58, 134, 92, 16, 14, 1.2],
    [-6, 150, 100, -12, 15, 1.25],
    [62, 164, 90, 14, 13, 1.1],
    [-6, 186, 84, 14, 13, 1],
    [56, 214, 94, 12, 13, 0.9],
    [-6, 236, 90, 10, 12, 0.8],
  ]);
  e.soft('M-6 160H150', 0, { width: 14, blur: 22, alpha: 0.35 });
};
arm('cloth', sleeveCloth);
// The same with a dyed band and gold braid above the elbow.
arm('vestment', (e) => {
  sleeveCloth(e);
  e.fill('M-6 196H150V232H-6Z', lit(0.66, 0.52, 0.34, 196, 232), 'accent');
  e.soft('M-6 192H150M-6 238H150', 0, { width: 6, blur: 9, alpha: 0.7 });
  e.band('M-6 197H150', 5, { drop: 0.5 });
  e.band('M-6 231H150', 5, { drop: 0.5 });
});
arm('plate', (e) => {
  // A cloth sleeve, three lames around the upper arm and a winged guard over the elbow.
  e.wash('accent', 0.6, 0.46, 0.4, 0.34);
  e.creases([
    [0, 160, 90, 12, 11],
    [70, 178, 74, 10, 10],
    [6, 210, 80, 12, 11],
  ]);
  for (const [y, h] of [
    [112, 40],
    [84, 44],
    [52, 48],
  ]) {
    e.slab(
      outline([
        [8, y - h / 2, 6],
        [136, y - h / 2, 6],
        [136, y + h / 2 - 5, 6],
        [72, y + h / 2 + 7, 24],
        [8, y + h / 2 - 5, 6],
      ]),
      lit(0.4, 0.66, 0.34, y - h * 0.4, y + h * 0.6),
    );
    e.soft(`M50 ${y - 6}V${y + 14}`, 1, { width: 9, blur: 12, alpha: 0.5 });
  }
  e.band(
    run([
      [8, 127],
      [72, 139],
      [136, 127],
    ]),
    8,
  );
  e.slab(
    outline([
      [72, 124, 10],
      [106, 152, 10],
      [72, 182, 10],
      [38, 152, 10],
    ]),
    lit(0.9, 0.56, 0.26, 126, 180),
  );
  e.band(
    outline([
      [72, 128, 8],
      [101, 152, 8],
      [72, 178, 8],
      [43, 152, 8],
    ]),
    5,
  );
  e.rivet(72, 152, 6);
});

// ——— Legs ———
const leg = (name, paint) => make('leg-' + name, 200, 400, paint);
const legMuscle = (e, k = 1) => {
  e.soft('M46 86m-20 0a20 58 0 1 0 40 0a20 58 0 1 0 -40 0', 1, { blur: 24, alpha: 0.45 * k });
  e.soft('M88 90m-14 0a14 56 0 1 0 28 0a14 56 0 1 0 -28 0', 1, { blur: 20, alpha: 0.3 * k });
  e.soft(
    run([
      [70, 20],
      [74, 90],
      [64, 150],
    ]),
    0,
    { width: 5, blur: 12, alpha: 0.6 * k },
  );
  e.soft(
    run([
      [24, 150],
      [36, 166],
      [50, 170],
      [66, 164],
      [78, 148],
    ]),
    0,
    { width: 5, blur: 10, alpha: 0.7 * k },
  );
  e.soft('M50 184m-14 0a14 15 0 1 0 28 0a14 15 0 1 0 -28 0', 1, { blur: 14, alpha: 0.5 * k });
  e.soft('M150 250m-20 0a20 46 0 1 0 40 0a20 46 0 1 0 -40 0', 1, { blur: 22, alpha: 0.35 * k });
};
leg('cloth', (e) => {
  e.wash('base', 0.46, 0.66, 0.52, 0.36, 0.24);
  legMuscle(e, 0.6);
  e.folds([
    [24, 30, 150, 14, 16, 0.8],
    [80, 20, 150, -10, 16, 0.8],
    [136, 20, 160, 4, 18, 0.8],
  ]);
  e.creases([
    [0, 18, 90, 22, 13],
    [90, 28, 100, 18, 13],
    [6, 140, 80, 16, 12],
    [70, 158, 110, 14, 12],
    [0, 196, 90, -8, 13],
    [90, 208, 100, 12, 12],
    [10, 236, 90, 10, 12],
  ]);
});
leg('bare', (e) => {
  e.wash('base', 0.44, 0.42, 0.38, 0.36);
  // Four long muscles meet above the knee, with hollows between them and one down the outside of the thigh.
  const swell = (x, y, rx, ry, alpha) =>
    e.soft(`M${x} ${y}m-${rx} 0a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 -${2 * rx} 0`, 1, {
      blur: 13,
      alpha,
    });
  for (const [x, y, rx, ry, alpha] of [
    [40, 76, 9, 60, 0.85],
    [72, 74, 10, 62, 0.85],
    [34, 142, 8, 16, 0.85],
    [73, 136, 9, 18, 0.8],
    [104, 74, 8, 60, 0.6],
    [136, 90, 11, 56, 0.6],
    [174, 90, 11, 56, 0.6],
    [51, 180, 11, 12, 0.8],
    [142, 250, 13, 46, 0.6],
    [170, 246, 10, 42, 0.5],
  ])
    swell(x, y, rx, ry, alpha);
  const hollow = (points, width) => {
    e.soft(run(points), 0, { width: width * 2, blur: width * 2, alpha: 0.9 });
    e.soft(run(points), 0, { width, blur: width, alpha: 0.9 });
  };
  hollow([[22, -4], [18, 70], [24, 130], [40, 160]], 6);
  hollow([[92, -4], [95, 60], [88, 128], [66, 160]], 6);
  hollow([[56, 10], [57, 90], [53, 146]], 4);
  hollow([[118, 0], [121, 80], [112, 166]], 7);
  hollow([[155, 40], [156, 120], [150, 172]], 5);
  hollow([[30, 196], [50, 206], [72, 196]], 5);
  hollow([[156, 210], [157, 260], [154, 300]], 4);
});
leg('plate', (e) => {
  e.wash('accent', 0.46, 0.4, 0.3, 0.24);
  legMuscle(e, 0.5);
  e.creases([
    [110, 40, 90, 18, 12],
    [110, 90, 90, 14, 12],
    [110, 140, 90, 16, 12],
  ]);
  // Overlapping thigh plates on the front and outside.
  for (const [y, w] of [
    [128, 0],
    [88, 4],
    [46, 8],
  ]) {
    e.slab(
      outline([
        [14 + w, y - 34, 8],
        [130 - w, y - 34, 8],
        [130 - w, y + 14, 8],
        [70, y + 30, 14],
        [14 + w, y + 14, 8],
      ]),
      lit(0.36, 0.68, 0.34, y - 28, y + 28),
    );
    e.soft(`M46 ${y - 14}V${y + 12}`, 1, { width: 14, blur: 16, alpha: 0.5 });
  }
  e.band(
    run([
      [14, 142],
      [70, 158],
      [130, 142],
    ]),
    9,
  );
});
leg('leather', (e) => {
  e.wash('base', 0.56, 0.54, 0.44, 0.36);
  e.scumble(21, 24, 60, 0.09);
  legMuscle(e, 0.8);
  for (const x of [100, 112]) {
    e.soft(`M${x} 0V400`, 0, { width: 2, blur: 5, alpha: 0.5 });
    e.stitches(`M${x + 4} 0V400`, 0.7);
  }
  e.creases([
    [4, 22, 84, 18, 11],
    [10, 206, 80, 8, 10],
    [120, 180, 80, 12, 10],
  ]);
});

// ——— Boots, gloves and bracers ———
make('boot-plate', 200, 224, (e) => {
  // Dark hide under straps, seen on either side of the shin plate.
  e.wash('accent', 0.62, 0.5, 0.36, 0.24);
  e.scumble(33, 16, 50, 0.12);
  for (const y of [46, 104, 162]) {
    const strap = `M-6 ${y}Q100 ${y + 12} 206 ${y}`;
    e.soft(strap, 0, { width: 26, blur: 9, alpha: 0.85, dy: 5 });
    e.line(strap, 0.05, 25);
    e.line(strap, 0.42, 20, 1, 'base');
    e.within([0, -7], () => e.line(strap, 0.9, 2.4, 0.8));
    e.within([0, 6], () => e.line(strap, 0.14, 5, 0.6));
    for (const x of [112, 142, 188]) e.rivet(x, y + 7 - Math.abs(x - 100) * 0.05, 4);
  }
  for (const x of [100, 0, 200]) e.soft(`M${x} 0V224`, 0, { width: 14, blur: 20, alpha: 0.5 });
});
make('boot-leather', 200, 224, (e) => {
  e.wash('base', 0.72, 0.56, 0.4, 0.26);
  e.scumble(31, 26, 60, 0.12);
  e.soft('M46 0V224', 1, { width: 18, blur: 24, alpha: 0.35 });
  e.creases([
    [0, 138, 100, 12, 11],
    [90, 150, 110, 10, 11],
    [0, 186, 110, 8, 11],
    [96, 196, 104, 10, 10],
  ]);
  e.soft('M100 0V224', 0, { width: 4, blur: 6, alpha: 0.7 });
  e.stitches('M106 0V224', 0.75);
  for (const y of [70, 118]) {
    const strap = `M-6 ${y}Q100 ${y + 14} 206 ${y}`;
    e.soft(strap, 0, { width: 22, blur: 9, alpha: 0.85, dy: 5 });
    e.line(strap, 0.04, 21);
    e.line(strap, 0.34, 17, 1, 'accent');
    e.within([0, -5.5], () => e.line(strap, 0.82, 2, 0.8));
    e.within([62, y + 6], () => {
      e.band(
        outline([
          [-11, -13, 3],
          [11, -13, 3],
          [11, 13, 3],
          [-11, 13, 3],
        ]),
        5,
      );
      e.line('M-9 0H6', 0.92, 2.6, 1, 'trim');
    });
  }
});
// A boot unrolls with the heel at the left, the toe at the right and the welt along the top and bottom edges.
const upper = (name, paint) =>
  make('foot-' + name, 256, 128, (e) => {
    const g = e.light.createLinearGradient(0, 0, 0, 128);
    for (const [t, v] of [
      [0, 0.3],
      [0.16, 0.56],
      [0.5, 0.84],
      [0.84, 0.56],
      [1, 0.3],
    ])
      g.addColorStop(t, `rgb(${[v, v, v].map((n) => Math.round(n * 255)).join()})`);
    e.light.fillStyle = g;
    e.light.fillRect(-4, -4, 264, 140);
    paint(e);
    e.soft('M-6 3H262M-6 125H262', 0, { width: 9, blur: 8, alpha: 0.9 });
  });
upper('plate', (e) => {
  // A plate cups the heel, then four lames step down to a broad toe cap, each with a bright lip.
  e.scumble(43, 16, 40, 0.12);
  e.soft('M22 6Q38 64 22 122', 1, { width: 14, blur: 14, alpha: 0.4 });
  for (const [x, w, bold] of [
    [54, 9, 0],
    [79, 13, 1],
    [113, 7, 0],
    [151, 7, 0],
    [187, 13, 1],
  ]) {
    // The shadow it throws on the plate behind, its rolled lip and the light falling away along it.
    e.soft(`M${x - 8} -6V134`, 0, { width: 16, blur: 9, alpha: 1 });
    e.soft(`M${x + 12} -6V134`, 1, { width: 13, blur: 9, alpha: 0.7 });
    e.line(`M${x + w / 2 + 1} -6V134`, bold ? 0.54 : 0.8, w, 1, bold ? 'trim' : undefined);
    e.line(`M${x + 1.5} -6V134`, 1, 3.6, 1);
    e.line(`M${x + w + 2} -6V134`, 0.05, bold ? 2.4 : 4.5, 0.9);
    e.line(`M${x - 1.5} -6V134`, 0.03, 4, 0.95);
    if (bold) for (const y of [26, 45, 64, 83, 102]) e.rivet(x + w / 2 + 1, y, 3.4);
  }
  // The cap itself is forged from the metal of the borders.
  e.fill(
    'M200 -9H266V137H200Z',
    { stops: [[0, 0.24], [0.2, 0.42], [0.5, 0.62], [0.8, 0.42], [1, 0.24]] },
    'trim',
  );
  e.soft('M203 -6V134', 0, { width: 7, blur: 6, alpha: 0.8 });
  e.scumble(47, 12, 30, 0.12);
  // A keel runs over the instep, brightest on the cap.
  e.soft('M84 64H250', 1, { width: 9, blur: 9, alpha: 0.6 });
  e.soft('M204 30Q230 64 204 98', 1, { width: 14, blur: 16, alpha: 0.5 });
});
upper('leather', (e) => {
  e.scumble(41, 18, 40, 0.14);
  for (const x of [112, 136, 158]) {
    e.soft(`M${x} 22Q${x + 10} 64 ${x} 106`, 0, { width: 5, blur: 8, alpha: 0.75 });
    e.soft(`M${x + 9} 26Q${x + 19} 64 ${x + 9} 102`, 1, { width: 5, blur: 8, alpha: 0.45 });
  }
  // A strap over the instep and a hard cap over the toes.
  const strap = 'M84 -6Q96 64 84 134';
  e.soft(strap, 0, { width: 24, blur: 9, alpha: 0.85, dx: 3 });
  e.line(strap, 0.04, 22);
  e.line(strap, 0.36, 18, 1, 'accent');
  e.within([-6, 0], () => e.line(strap, 0.8, 2, 0.8));
  e.within([92, 64], () => e.band('M-9 -13H9V13H-9Z', 5));
  e.soft('M179 0V128', 0, { width: 10, blur: 8, alpha: 0.9 });
  e.fill(
    'M182 -9H266V137H182Z',
    { stops: [[0, 0.2], [0.2, 0.46], [0.5, 0.88], [0.8, 0.46], [1, 0.2]] },
    'accent',
  );
  // The cap is bound on with a riveted strip of metal.
  e.line('M187 -6V134', 0.56, 12, 1, 'trim');
  e.line('M182 -6V134', 0.96, 2.4, 0.9);
  e.line('M194 -6V134', 0.06, 3, 0.9);
  for (const y of [26, 45, 64, 83, 102]) e.rivet(187, y, 3.2);
  e.soft('M226 34Q238 64 226 94', 1, { width: 10, blur: 14, alpha: 0.45 });
});
// Top of the welt, its stitched edge, the stacked side and the tread beneath.
make('sole', 256, 64, (e) => {
  e.wash('accent', 0.5, 0.62, 0.36, 0.26, 0.14, 0.1);
  e.stitches('M-6 21H262', 0.9);
  e.soft('M-6 30H262', 0, { width: 3, blur: 3, alpha: 0.9 });
  e.soft('M-6 38H262', 0, { width: 2, blur: 2, alpha: 0.6 });
});
const bracer = (name, paint) => make('bracer-' + name, 192, 144, paint);
bracer('plate', (e) => {
  e.wash('base', 0.72, 0.56, 0.38);
  e.soft('M48 0V144', 1, { width: 20, blur: 24, alpha: 0.5 });
  e.soft('M96 0V144', 1, { width: 8, blur: 12, alpha: 0.6 });
  for (const x of [0, 192, 70, 124]) e.soft(`M${x} 0V144`, 0, { width: 8, blur: 16, alpha: 0.5 });
  e.slab('M96 22L124 70L96 124L68 70Z', lit(0.9, 0.62, 0.34, 22, 124));
  e.band('M96 26L121 70L96 120L71 70Z', 6);
  e.fill('M96 48L108 70L96 94L84 70Z', lit(0.4, 0.6, 0.9, 48, 94), 'accent');
  e.line('M96 52L88 68', 0.98, 3, 0.9);
  for (const y of [9, 135]) e.band(`M-6 ${y}H198`, 13);
  for (const x of [28, 164]) for (const y of [44, 100]) e.rivet(x, y, 4);
});
bracer('leather', (e) => {
  e.wash('base', 0.7, 0.54, 0.38);
  e.scumble(51, 18, 50, 0.1);
  for (const x of [66, 126]) {
    e.soft(`M${x} 0V144`, 0, { width: 3, blur: 6, alpha: 0.7 });
    e.stitches(`M${x + 5} 4V140`, 0.75);
  }
  for (const y of [36, 72, 108]) {
    e.line(`M12 ${y - 8}L34 ${y + 8}M34 ${y - 8}L12 ${y + 8}`, 0.06, 6, 0.8);
    e.line(`M12 ${y - 8}L34 ${y + 8}M34 ${y - 8}L12 ${y + 8}`, 0.85, 3, 1, 'accent');
    e.rivet(96, y, 5);
  }
});
// A hand unrolls with its back in the middle and the palm at both ends, from the wrist down to the knuckles.
// Below it lie four fingers and the thumb, each from the back of the finger at the left to its pad at the right.
const palmOf = (name, paint) =>
  make(name, 240, 176, (e) => {
    e.wash('base', 0.66, 0.6, 0.54);
    const knuckles = [70, 103, 137, 169];
    // Both edges of the cell are the palm, in shadow.
    for (const x of [0, 240]) e.soft(`M${x} -6V104`, 0, { width: 60, blur: 26, alpha: 0.6 });
    // Tendons fan out from the wrist with hollows between them.
    knuckles.forEach((x, i) => {
      const from = 108 + i * 8;
      e.soft(`M${from} 2Q${(from + x) / 2} 44 ${x} 80`, 1, { width: 7, blur: 9, alpha: 0.6 });
      if (i < 3) {
        const gap = (x + knuckles[i + 1]) / 2;
        e.soft(`M${from + 4} 14Q${(from + 4 + gap) / 2} 50 ${gap} 104`, 0, { width: 6, blur: 8, alpha: 0.8 });
        e.soft(`M${gap} 78V108`, 0, { width: 7, blur: 5, alpha: 0.95 });
      }
    });
    e.soft('M46 104Q120 92 194 104', 0, { width: 6, blur: 7, alpha: 0.6 });
    for (const x of knuckles)
      e.soft(`M${x} 84m-9 0a9 8 0 1 0 18 0a9 8 0 1 0 -18 0`, 1, { blur: 9, alpha: 0.85 });
    paint(e, knuckles);
    for (let i = 0; i < 5; i++)
      e.within([i * 48, 108], () => {
        e.fill('M0 0H48V72H0Z', lit(0.7, 0.62, 0.56, 0, 68));
        // Lit along the back, dark where it meets its neighbour, then the soft pad.
        e.soft('M5 -6V78', 1, { width: 9, blur: 8, alpha: 0.55 });
        e.soft('M27 -6V78', 0, { width: 14, blur: 9, alpha: 0.95 });
        for (const [y, r] of [
          [4, 9],
          [32, 7],
          [53, 5],
        ]) {
          e.soft(`M0 ${y}m-${r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 -${2 * r} 0`, 1, {
            blur: 7,
            alpha: 0.75,
          });
          e.soft(`M-4 ${y + r + 3}H20`, 0, { width: 3, blur: 5, alpha: 0.7 });
        }
      });
  });
palmOf('hand', (e) => {
  e.soft('M70 20Q120 8 170 20', 0, { width: 5, blur: 9, alpha: 0.5 });
});
palmOf('glove', (e, knuckles) => {
  // A strap around the wrist and a studded guard across the knuckles.
  e.soft('M-6 18H246', 0, { width: 17, blur: 8, alpha: 0.8 });
  e.line('M-6 14H246', 0.5, 13, 1, 'accent');
  e.line('M-6 9H246', 0.9, 2, 0.8);
  e.stitches('M88 30V74M152 30V74', 0.8);
  for (const x of knuckles) e.rivet(x, 85, 6);
});

// ——— Hammered plate ———
// Four lengths of forged border side by side, each held by a rivet. y runs from the outer edge to the seam.
make('brim', 512, 48, (e) => {
  e.wash('trim', 0.3, 0.86, 0.6, 0.52, 0.44, 0.34, 0.1);
  for (let i = 0; i < 4; i++)
    e.within([i * 128, 0], () => {
      const lean = [5, -7, 9, -4][i];
      // Broad hammer marks, a crack at each joint and a nick or two along the lit edge.
      e.soft(`M${34 + lean} 8L${26 - lean} 44`, 1, { width: 15, blur: 9, alpha: 0.3 });
      e.soft(`M${98 - lean} 10L${104 + lean} 44`, 0, { width: 14, blur: 9, alpha: 0.38 });
      e.soft('M-2 4V46', 0, { width: 3, blur: 4, alpha: 0.75 });
      e.line(`M${20 + lean * 2} 9l7 5l5 -5`, 0.1, 2.4, 0.7);
      e.line(`M${86 + lean} 40l-6 -6l-7 5`, 0.12, 2, 0.55);
      e.line(`M${84 + lean} 42l-6 -6`, 0.95, 1.2, 0.6);
      e.rivet(64, 26, 6.5);
    });
  e.line('M-6 10H118M134 9H262M286 10H420M432 9H520', 0.98, 1.8, 0.75);
  e.line('M-6 45H520', 0.02, 4, 0.8);
});
// A great buckle: a riveted rim, a dark well and a pointed boss that carries the stone.
make('buckle', 160, 160, (e) => {
  const at = (k) =>
    outline(
      [
        [-0.7, 1],
        [0.7, 1],
        [1.1, 0.5],
        [1.1, -0.5],
        [0.7, -1],
        [0, -1.25],
        [-0.7, -1],
        [-1.1, -0.5],
        [-1.1, 0.5],
      ].map(([x, y]) => [80 + x * 72.7 * k, 71 - y * 71 * k, 2]),
    );
  e.wash('trim', 0.8, 0.62, 0.42);
  e.scumble(53, 14, 40, 0.16);
  e.line(at(0.93), 0.95, 2.4, 0.8);
  e.soft(at(0.7), 0, { width: 8, blur: 7, alpha: 0.9 });
  e.fill(at(0.68), { stops: [[0, 0.1], [0.5, 0.2], [1, 0.34]] }, 'trim');
  e.line(at(0.69), 0.92, 2, 0.7);
  const boss = 'M80 22L122 71L80 124L38 71Z';
  e.soft(boss, 0, { width: 8, blur: 8, alpha: 0.9, dy: 3 });
  e.fill(boss, { stops: [[0, 0.86], [0.5, 0.6], [1, 0.36]] }, 'trim');
  e.line(boss, 0.96, 2.2, 0.8);
  for (const [x, y] of [[80, 11], [22, 34], [138, 34], [22, 108], [138, 108], [80, 142]]) e.rivet(x, y, 4.5);
});
// A few broad dents, each a dark crescent over a lit one.
const dents = (e, list) => {
  for (const [x, y, r, turn = 0] of list)
    e.within([x, y, r / 10, r / 10, turn], () => {
      e.soft('M-10 0Q0 -7 10 0', 0, { width: 4, blur: 5, alpha: 0.65 });
      e.soft('M-8 5Q0 -1 8 5', 1, { width: 2.6, blur: 4, alpha: 0.5 });
    });
};
// The middle of a plate: lit along the top, dark where it runs in under its border.
const inlay = (name, kind, paint) =>
  make(name, 224, 176, (e) => {
    e.wash(kind, 0.74, 0.62, 0.44, 0.3, 0.2);
    paint(e);
    e.soft('M0 0H224V176H0Z', 0, { width: 20, blur: 22, alpha: 0.85 });
  });
inlay('slate', 'base', (e) => {
  // A shield-shaped boss is beaten up from behind, so the plate is dark around it and bright along its top.
  const boss = 'M112 14L176 34Q184 92 112 160Q40 92 48 34Z';
  e.soft('M112 0V176', 1, { width: 46, blur: 40, alpha: 0.35 });
  e.soft(boss, 0, { width: 15, blur: 13, alpha: 0.85, dy: 3 });
  e.fill(boss, lit(0.86, 0.6, 0.36, 16, 156), null);
  e.clip(boss, () => {
    e.soft('M112 14V160', 1, { width: 20, blur: 20, alpha: 0.5 });
    e.soft('M176 34Q184 92 112 160', 0, { width: 16, blur: 16, alpha: 0.6 });
    for (const [x, y, w, a] of [
      [92, 52, 60, 0.4],
      [140, 84, 60, 0.3],
      [98, 112, 60, 0.3],
    ])
      e.soft(`M${x - w / 2} ${y + 10}L${x + w / 2} ${y - 12}`, 1, { width: 11, blur: 11, alpha: a });
    for (const [x, y, w] of [
      [118, 66, 70],
      [104, 128, 60],
    ])
      e.soft(`M${x - w / 2} ${y + 12}L${x + w / 2} ${y - 6}`, 0, { width: 8, blur: 11, alpha: 0.5 });
  });
  e.line(boss, 0.06, 2.4, 0.75);
  e.line('M49 37L112 17L175 37', 0.98, 3, 0.9);
  e.line('M52 60Q58 104 112 154', 0.8, 1.6, 0.5);
  dents(e, [
    [88, 78, 11, 0.4],
    [146, 54, 9, -0.5],
    [124, 118, 11, 0.2],
  ]);
  e.line('M150 92l8 12l-3 9', 0.06, 2, 0.7);
  e.line('M153 92l8 11', 0.95, 1.2, 0.6);
});
// Ivory over the shoulder of a cleric: an engraved ray fans from the neck to a dyed band along the rim.
inlay('aegis', 'base', (e) => {
  e.wash('base', 0.98, 0.8, 0.56, 0.4, 0.3);
  for (let i = -3; i <= 3; i++) {
    const ray = (o) => `M${112 + i * 12 + o} -6L${112 + i * 38 + o} 118`;
    e.soft(ray(0), 0, { width: 5, blur: 9, alpha: 0.6 });
    e.soft(ray(9), 1, { width: 6, blur: 9, alpha: 0.5 });
  }
  e.fill('M-6 118Q112 134 230 118V182H-6Z', lit(0.72, 0.52, 0.32, 118, 176), 'accent');
  e.soft('M-6 113Q112 129 230 113', 0, { width: 6, blur: 9, alpha: 0.8 });
  e.band('M-6 118Q112 134 230 118', 6, { drop: 0.6 });
  dents(e, [
    [70, 70, 11, 0.3],
    [158, 54, 10, -0.4],
  ]);
});
inlay('hide', 'base', (e) => {
  e.scumble(81, 26, 70, 0.14);
  e.soft('M112 0V176', 1, { width: 60, blur: 44, alpha: 0.3 });
  e.stitches('M22 -6V152H202V-6', 0.72);
  dents(e, [
    [70, 96, 12, 0.3],
    [150, 62, 11, -0.3],
  ]);
});
inlay('mantle', 'base', (e) => {
  for (let i = 0; i < 6; i++) {
    const x = 112 + (i - 2.5) * 40,
      run = (o) => `M${112 + (x - 112) * 0.5 + o} -6Q${x + o} 90 ${x + o * 1.4} 184`;
    e.soft(run(0), 0, { width: 7, blur: 12, alpha: 0.7 });
    e.soft(run(11), 1, { width: 8, blur: 12, alpha: 0.45 });
  }
  // An embroidered line inside the border and a four-pointed star in front and behind.
  e.line('M20 -6V150H204V-6', 0.62, 3.2, 1, 'trim');
  for (const x of [58, 166]) {
    const star = 'M0 -34Q4 -5 22 0Q4 5 0 34Q-4 5 -22 0Q-4 -5 0 -34Z';
    e.within([x, 88], () => {
      e.soft(star, 0, { width: 6, blur: 7, alpha: 0.8 });
      e.fill(star, { stops: [[0, 0.8], [0.5, 0.66], [1, 0.4]] }, 'trim');
      e.line('M0 -32V32M-20 0H20', 0.95, 1.4, 0.7);
    });
  }
});
make('leaf', 96, 192, (e) => {
  e.wash('base', 0.44, 0.7, 0.86);
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const y = 26 + i * 27;
      e.soft(`M48 ${y}Q${48 + s * 26} ${y + 8} ${48 + s * 48} ${y + 34}`, 0, {
        width: 3,
        blur: 6,
        alpha: 0.6,
      });
      e.soft(`M48 ${y - 7}Q${48 + s * 26} ${y + 1} ${48 + s * 48} ${y + 27}`, 1, {
        width: 4,
        blur: 7,
        alpha: 0.45,
      });
    }
  e.soft('M52 0V192', 0, { width: 6, blur: 7, alpha: 0.8 });
  e.band('M48 -6V190', 5, { drop: 0 });
});

// ——— Belts, tabards, skirts and cloaks ———
make('belt', 448, 64, (e) => {
  e.wash('base', 0.7, 0.5, 0.32);
  e.scumble(91, 22, 60, 0.1);
  for (const y of [9, 55]) e.stitches(`M-6 ${y}H454`, 0.8);
  for (let x = 28; x < 448; x += 28) if (Math.abs(x - 224) > 40) e.rivet(x, 32, 6);
});
// Heraldic cloth for the front of a tabard and for a cloak. `badge` is what the bearer's people wear on it.
export function banner(e, badge, trim = 8) {
  const { w, h } = e;
  e.wash('base', 0.74, 0.6, 0.5, 0.36);
  e.folds([
    [w * 0.3, 0, h, -6, 16, 0.7],
    [w * 0.66, 0, h, 8, 18, 0.7],
  ]);
  sigil(e, badge, w / 2, h * 0.44, w * 0.28);
  for (const x of [9, w - 9]) e.band(`M${x} -6V${h + 6}`, trim, { drop: 0.5 });
  e.band(`M-6 ${h - 9}H${w + 6}`, trim + 3);
}
export function cloaking(e, badge, seed) {
  e.wash('base', 0.72, 0.6, 0.48, 0.34);
  e.scumble(seed * 7, 20, 120, 0.05);
  e.folds([
    [60, 30, 416, -26, 26],
    [118, 10, 416, -14, 30, 0.9],
    [186, 20, 416, 4, 30, 0.8],
    [250, 10, 416, 18, 28, 0.9],
    [318, 30, 416, 28, 26],
  ]);
  sigil(e, badge, 192, 168, 84);
  for (const x of [14, 370]) e.band(`M${x} -6V390`, 9);
  e.fill('M-6 380H390V424H-6Z', 0.3, 'accent');
  e.soft('M-6 376H390', 0, { width: 6, blur: 10, alpha: 0.8 });
  e.band('M-6 380H390', 7);
  e.band('M-6 411H390', 7);
  for (let x = 16; x < 384; x += 32) e.band(`M${x - 10} 402L${x} 389L${x + 10} 402`, 3.4, { drop: 0.3 });
}
// A robe opens a little over a second colour in front and is let out with another gore behind. Its emblem is
// on the panel that hangs over it.
make('robe', 448, 320, (e) => {
  e.wash('base', 0.86, 0.68, 0.52, 0.4, 0.3);
  e.scumble(4, 24, 110, 0.06);
  // Deep pleats, each a dark valley beside a lit ridge that broadens toward the hem.
  const pleat = (x, top, lean, width, depth = 1) => {
    const line = (o, k = 1) =>
      `M${x + o * 0.3} ${top}C${x + o * 0.5} ${top + 80} ${x + lean * 0.6 + o} 190 ${x + lean + o * k} 330`;
    e.soft(line(0), 0, { width: width * 0.62, blur: width * 0.8, alpha: 0.85 * depth });
    e.line(line(1), 0.06, 2.2, 0.4 * depth);
    e.soft(line(width * 0.8, 1.2), 1, { width: width * 0.4, blur: width * 0.6, alpha: 0.6 * depth });
  };
  for (const [x, top, lean, width, depth] of [
    [46, -10, -12, 22, 1],
    [76, 60, -10, 16, 0.8],
    [104, -10, -9, 24, 1],
    [136, 90, -6, 16, 0.8],
    [162, 10, -5, 18, 0.9],
    [268, 30, 5, 18, 0.9],
    [296, -10, 8, 24, 1],
    [330, 80, 9, 16, 0.8],
    [356, -10, 11, 22, 1],
    [392, 40, 12, 18, 0.9],
  ])
    pleat(x, top, lean, width, depth);
  for (const [x, half] of [
    [224, 26],
    [0, 24],
    [448, 24],
  ]) {
    const strip = `M${x - half} -6H${x + half}L${x + half + 8} 326H${x - half - 8}Z`;
    e.fill(strip, lit(0.42, 0.36, 0.22), 'accent');
    e.soft(`M${x} -6V326`, 0, { width: 10, blur: 12, alpha: 0.6 });
    for (const s of [-1, 1]) {
      const seam = `M${half} -6L${half + 8} 326`;
      e.within([x, 0, s, 1], () => {
        e.soft(seam, 0, { width: 12, blur: 12, alpha: 0.7, dx: 4 });
        e.band(seam, 6);
      });
    }
  }
  // Above the hem the cloth darkens, and the border catches the light again.
  e.soft('M-6 262H454', 0, { width: 26, blur: 26, alpha: 0.6 });
  e.fill('M-6 278H454V328H-6Z', lit(0.62, 0.5, 0.3, 278, 320), 'accent');
  e.soft('M-6 274H454', 0, { width: 7, blur: 10, alpha: 0.9 });
  e.band('M-6 280H454', 9);
  e.band('M-6 312H454', 9);
  for (let x = 16; x <= 448; x += 32) e.band(`M${x - 11} 301L${x} 290L${x + 11} 301`, 3.6, { drop: 0.4 });
});
// The panel over the front of a robe, three and a half times as tall as it is wide.
for (const name of ['star', 'sun'])
  make('stole-' + name, 128, 448, (e) => {
    e.wash('base', 0.8, 0.66, 0.54, 0.34);
    e.folds([
      [40, 150, 448, -6, 16, 0.6],
      [84, 150, 448, 7, 16, 0.6],
    ]);
    e.line('M22 -6V400H106V-6', 0.9, 1.8, 0.75, 'trim');
    sigil(e, heraldry[name], 64, 96, 40);
    for (const y of [196, 224, 252]) e.stone(64, y, 5, 8);
    for (const x of [8, 120]) e.band(`M${x} -6V454`, 9, { drop: 0.5 });
    e.fill('M-6 408H134V454H-6Z', 0.42, 'accent');
    e.band('M-6 408H134', 8);
    e.band('M-6 440H134', 11);
  });
make('skirt', 320, 224, (e) => {
  // Lightest where it leaves the belt, deep between the folds and darkest at a bound hem.
  e.wash('base', 0.5, 0.86, 0.66, 0.5, 0.34);
  e.scumble(13, 18, 70, 0.08);
  e.folds([
    [22, 6, 224, -10, 22, 1.2],
    [48, 60, 224, -9, 14, 0.9],
    [74, 10, 224, -6, 20, 1.1],
    [112, 0, 224, -4, 22, 1.2],
    [138, 70, 224, 0, 14, 0.9],
    [162, 10, 224, 2, 20, 1],
    [206, 0, 224, 4, 22, 1.2],
    [230, 60, 224, 7, 14, 0.9],
    [254, 10, 224, 8, 20, 1.1],
    [296, 0, 224, 10, 22, 1.2],
  ]);
  e.soft('M-6 -2H326', 0, { width: 14, blur: 12, alpha: 0.8 });
  e.soft('M-6 186H326', 0, { width: 6, blur: 9, alpha: 0.7 });
  e.fill('M-6 192H326V232H-6Z', lit(0.56, 0.4, 0.24, 192, 222), 'accent');
  e.line('M-6 193H326', 0.95, 2.2, 0.7);
  e.stitches('M-6 208H326', 0.85);
});
make('apron', 160, 224, (e) => {
  e.wash('base', 0.66, 0.6, 0.46);
  for (const [x, top] of [
    [30, 60],
    [66, 100],
    [104, 90],
    [134, 60],
  ]) {
    e.soft(`M${x} ${top}Q${x + 5} 160 ${x - 4} 230`, 0, { width: 5, blur: 11, alpha: 0.5 });
    e.soft(`M${x + 12} ${top}Q${x + 17} 160 ${x + 8} 230`, 1, { width: 7, blur: 12, alpha: 0.4 });
  }
  const pocket = 'M46 104H114V146Q80 158 46 146Z';
  e.soft(pocket, 0, { width: 6, blur: 9, alpha: 0.7, dy: 3 });
  e.fill(pocket, lit(0.72, 0.6, 0.46, 104, 150));
  e.line('M46 106H114', 0.95, 2.4, 0.8);
  for (const d of ['M10 -6V214H150V-6', 'M52 112H108M52 112V140Q80 150 108 140V112']) e.stitches(d, 0.8);
});
make('cloth', 192, 192, (e) => {
  e.wash('base', 0.72, 0.58, 0.44);
  e.creases([
    [0, 40, 110, 20, 16],
    [80, 82, 112, 16, 16],
    [0, 120, 120, 14, 16],
    [70, 158, 122, 18, 14],
  ]);
});
make('leather', 128, 128, (e) => {
  e.wash('base', 0.72, 0.56, 0.4);
  e.scumble(101, 18, 40, 0.14);
});
// The hollow of an ear, dark inside its bright rim. Both edges are the rim.
make('ear', 96, 96, (e) => {
  e.wash('base', 0.5, 0.56, 0.62);
  e.soft('M48 -6V80', 0, { width: 34, blur: 22, alpha: 0.6 });
  for (const x of [6, 90]) e.soft(`M${x} -6V102`, 1, { width: 12, blur: 12, alpha: 0.6 });
});
make('horn', 64, 192, (e) => {
  e.wash('base', 0.3, 0.62, 0.86, 0.8, 0.5, 0.16);
  // Growth rings near the root, long grain above them and a charred tip.
  for (let y = 10; y < 96; y += 14) {
    e.soft(`M-6 ${y}Q32 ${y + 9} 70 ${y - 2}`, 0, { width: 3.4, blur: 4, alpha: 0.75 * (1 - y / 120) });
    e.soft(`M-6 ${y + 6}Q32 ${y + 15} 70 ${y + 4}`, 1, { width: 3, blur: 4, alpha: 0.5 * (1 - y / 120) });
  }
  for (const [x, a] of [
    [10, 0.5],
    [30, 0.35],
    [48, 0.5],
  ])
    e.soft(`M${x} 30Q${x + 5} 100 ${x - 2} 176`, 0, { width: 2.4, blur: 4, alpha: a });
  e.soft('M20 0V150', 1, { width: 9, blur: 12, alpha: 0.45 });
});
const tufts = (name, w, h, size, seed) =>
  make(name, w, h, (e) => {
    e.wash('base', 0.4, 0.4);
    const wave = (n) => {
      const s = Math.sin(n * 91.7 + seed) * 43758.5;
      return s - Math.floor(s);
    };
    const list = Array.from({ length: Math.round((w * h * 2.6) / (size * size)) }, (_, i) => i).map((i) => [
      w * wave(i),
      (h + size) * wave(i * 3.3) - size * 0.6,
      wave(i * 5.9),
    ]);
    list.sort((a, b) => b[1] - a[1]);
    for (const [x, y, r] of list) {
      const s = size * (0.8 + 0.5 * r),
        lean = (r - 0.5) * s * 0.5;
      const mid = y + s * 0.6,
        tip = `${x + lean} ${y + s * 1.25}`;
      const d =
        `M${x - s * 0.26} ${y}Q${x - s * 0.34} ${mid} ${tip}` +
        `Q${x + s * 0.36} ${mid} ${x + s * 0.26} ${y}Z`;
      e.soft(d, 0, { blur: 7, alpha: 0.55, dy: 3 });
      e.fill(d, {
        stops: [
          [0, 0.4],
          [0.5, 0.56 + 0.12 * r],
          [1, 0.94],
        ],
        y0: y,
        y1: y + s * 1.2,
      });
      e.line(`M${x} ${y + s * 0.3}Q${x} ${y + s * 0.8} ${x + lean} ${y + s * 1.15}`, 0.98, 1.4, 0.45);
    }
  });
tufts('fur', 224, 224, 38, 3);
// Four combed locks side by side, each gathered to a point: dark at the root and bleached at the tip.
make('tuft', 256, 96, (e) => {
  e.wash('base', 0.2, 0.42, 0.62, 0.82, 0.96);
  for (let i = 0; i < 4; i++)
    e.within([32 + i * 64, 0], () => {
      const lean = [5, -6, 3, -4][i];
      for (const x of [-32, 32]) e.soft(`M${x} -6V66`, 0, { width: 9, blur: 9, alpha: 0.85 });
      // Strands draw together toward the tip, and one side of the lock catches the sun.
      for (const x of [-24, -15, -6, 4, 13, 23]) {
        const to = x * 0.16 + lean * 0.4;
        e.line(`M${x} -6Q${x + lean * 0.5} 46 ${to} 100`, 0.08, 1.8, 0.42);
        const lip = `M${x + 3} 4Q${x + 3 + lean * 0.5} 48 ${to + 1.5} 100`;
        e.soft(lip, 1, { width: 2.6, blur: 3, alpha: 0.5 });
      }
      e.soft(`M-9 14Q-10 48 ${lean * 0.4 - 1} 92`, 1, { width: 6, blur: 9, alpha: 0.45 });
      e.soft(`M19 20Q17 54 ${lean * 0.4 + 3} 92`, 0, { width: 6, blur: 8, alpha: 0.5 });
    });
});

// Thick painted locks that run from root to tip, each with one shadowed and one shining side.
make('hair', 256, 256, (e) => {
  e.wash('base', 0.44, 0.54, 0.6);
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * 256,
      sway = 9 * Math.sin(i * 2.7);
    const at = (o) => `M${x + o} -6C${x + o + sway} 80 ${x + o - sway} 170 ${x + o + sway * 0.6} 262`;
    e.soft(at(0), 0, { width: 6, blur: 9, alpha: 0.9 });
    e.soft(at(11), 1, { width: 7, blur: 9, alpha: 0.6 });
    e.line(at(0), 0.04, 2, 0.5);
    e.line(at(13), 1, 1.6, 0.45);
    e.line(at(19), 0.16, 1.4, 0.4);
    e.line(at(8), 0.9, 1.2, 0.3);
  }
  // Two soft bands of shine cross every lock.
  e.soft('M-20 62Q128 40 276 62', 1, { width: 14, blur: 26, alpha: 0.42 });
  e.soft('M-20 172Q128 150 276 172', 1, { width: 8, blur: 22, alpha: 0.24 });
});

// ——— Shields ———
make('shield-round', 256, 256, (e) => {
  e.wash('base', 0.78, 0.6, 0.46, 0.3);
  // Boards bound with iron.
  for (let x = 32; x < 256; x += 32) {
    e.soft(`M${x} 0V256`, 0, { width: 3, blur: 5, alpha: 0.8 });
    e.line(`M${x + 3} 0V256`, 0.9, 1.6, 0.4);
  }
  e.scumble(111, 24, 50, 0.12);
  for (const a of [0.785, 2.356])
    e.within([128, 128, 1, 1, a], () => {
      e.slab('M-140 -15H140V15H-140Z', lit(0.86, 0.54, 0.3, -15, 15), { kind: 'trim' });
      for (const x of [-96, -64, 64, 96]) e.rivet(x, 0, 6);
    });
});

// ——— Metals and stone that tile over any shape ———
// Age, laid over everything: soft clouds of dirt and polish with a few chips. Middle grey changes nothing.
make('wear', 192, 192, (e) => {
  e.wash('base', 0.5, 0.5);
  e.scumble(17, 34, 90, 0.34);
  e.scumble(29, 40, 40, 0.26);
  for (const [x, y, r] of [
    [38, 52, 1],
    [122, 30, 0.7],
    [84, 118, 1.2],
    [158, 146, 0.8],
    [26, 162, 0.7],
  ]) {
    e.line(`M${x} ${y}l${9 * r} ${5 * r}l${3 * r} ${11 * r}`, 0.08, 3.2 * r, 0.8);
    e.line(`M${x + 2} ${y + 3}l${7 * r} ${4 * r}l${3 * r} ${9 * r}`, 0.95, 1.6 * r, 0.7);
  }
});
const burnish = (name, seed) =>
  make(name, 128, 192, (e) => {
    e.wash('base', 0.82, 0.58, 0.4, 0.56, 0.34);
    e.scumble(seed, 16, 60, 0.09);
    e.soft('M40 -6L30 200', 1, { width: 14, blur: 20, alpha: 0.45 });
    e.soft('M100 -6L92 200', 0, { width: 14, blur: 24, alpha: 0.35 });
  });
burnish('gilt', 121);
burnish('forge', 131);
// The face of a single castle block, so every carved stone reads as one piece.
make('stone', 240, 104, (e) => {
  e.wash('base', 0.6, 0.5);
  const c = e.light;
  c.filter = 'grayscale(1) contrast(1.15) brightness(1.5)';
  c.drawImage(canvasOf('materials', [0.79, 0.067, 0.117, 0.043], 246, 110), -3, -3);
});
for (const [name, { size, draw }] of Object.entries(faces)) shelve('common', name, size, draw);
