// What else the elves wear: belts, boots, cloak and gown, hair, and their arms.
import { folio } from './forge.js';
import { lit } from './garments.js';
import { swatches, grained, spray, vine, bough, inlay, damask, star, sun } from './leafmail.js';

const { sin, PI, abs } = Math;
const { rich } = folio('elf');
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

// The leaves of her skirts hang tip down. The mesh narrows them to a point, and their borders with them.
rich('leaf-pennant', 112, 288, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.36, 0.6, 0.7, 0.62);
  e.folds([[34, -10, 300, 6, 20, 0.8], [74, -10, 300, -6, 20, 0.8]]);
  e.line('M56 -6V250', 0.04, 3, 0.6);
  e.line('M57.6 -6V250', 0.9, 1.4, 0.4);
  e.halves(56, () => {
    for (const [y, long, turn] of [[214, 26, 34], [176, 34, 42], [128, 36, 44], [78, 34, 44]])
      spray(e, 3, y, long, turn);
  });
  spray(e, 56, 82, 34, 0);
  e.halves(56, () => {
    inlay(e, 'M33 -6V288', 2);
    e.band('M46 -6V296', 20);
  });
  // The tip is gold altogether.
  e.fill('M-9 262L56 246L121 262V297H-9Z', lit(0.52, 0.74, 0.86, 246, 288), 'trim');
  e.line('M-9 262L56 246L121 262', 0.04, 3.4, 0.9);
  e.line('M-9 265L56 249L121 265', 0.98, 2, 0.9);
  e.line('M56 250V290', 0.98, 2.4, 0.8);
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
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.3, 0.5, 0.62, 0.6, 0.62);
  e.folds([[44, -10, 460, 4, 22, 0.6], [98, -10, 460, -4, 22, 0.6]]);
  // Lilies of thread stand one above another, and tendrils run from each to the next.
  e.halves(72, () => {
    for (const y of [36, 160, 284]) {
      const tendril = `M2 ${y + 60}C10 ${y + 78} 36 ${y + 76} 35 ${y + 102}S16 ${y + 134} 3 ${y + 140}`;
      e.soft(tendril, 0, { width: 6, blur: 5, alpha: 0.5, dy: 2 });
      e.line(tendril, 0.56, 4, 1, 'trim');
      e.within([-0.8, -0.8], () => e.line(tendril, 0.95, 1.4, 0.8));
      spray(e, 34, y + 96, 24, -52);
      spray(e, 33, y + 108, 22, 156);
      spray(e, 3, y + 58, 34, 62);
      spray(e, 3, y + 54, 40, 26);
    }
  });
  for (const y of [36, 160, 284]) {
    spray(e, 72, y + 54, 48, 0);
    e.fill(`M72 ${y + 52}l-6 9l6 9l6 -9Z`, 0.8, 'trim');
  }
  e.halves(72, () => {
    inlay(e, 'M52 -6V432', 2);
    e.band('M64 -6V440', 14);
  });
  e.band('M-2 439H146', 15);
});

// Hose, knees, greaves and boots.
rich('leaf-hose', 160, 256, (e) => {
  grained(e, 'hide');
  e.wash('base', 0.5, 0.56, 0.5, 0.34);
  // Leather polished along the thigh, with a seam down either side of it.
  e.soft('M40 10Q48 80 40 150', 1, { width: 26, blur: 30, alpha: 0.5 });
  for (let y = 24; y < 260; y += 26)
    e.creases([[(y * 7) % 50, y, 66, 7, 10, 0.8], [84, y + 12, 70, -7, 10, 0.8]]);
  for (const x of [16, 72]) {
    e.line(`M${x} -6V262`, 0.03, 3, 0.7);
    e.line(`M${x + 2.4} -6V262`, 0.85, 1.6, 0.5);
  }
  e.stitches('M22 -6V262', 0.7);
  e.stitches('M66 -6V262', 0.7);
});
// The frame of a knee: a kite of folded gold. Every row of the plate is as wide as the cell, and each of its
// four sides turns to the light in its own way.
rich('leaf-knee', 144, 216, (e) => {
  grained(e, 'sheen');
  e.fill('M-9 -9H72V100H-9Z', lit(0.98, 0.72, 0.62, 0, 100), 'trim');
  e.fill('M72 -9H153V100H72Z', lit(0.74, 0.52, 0.46, 0, 100), 'trim');
  e.fill('M-9 100H72V225H-9Z', lit(0.6, 0.5, 0.42, 100, 216), 'trim');
  e.fill('M72 100H153V225H72Z', lit(0.42, 0.5, 0.62, 100, 216), 'trim');
  for (const [x, y] of [[20, 40], [116, 52], [30, 176], [112, 188], [18, 128], [130, 120]]) {
    e.line(`M${x} ${y}l7 -9`, 0.08, 2, 0.6);
    e.line(`M${x + 2} ${y + 1}l7 -9`, 0.98, 1.4, 0.7);
  }
  inlay(e, 'M72 16L126 82L114 146L72 204L30 146L18 82Z', 3);
  for (const x of [-1, 1]) e.line(`M${72 + 68 * x} -6V222`, x < 0 ? 1 : 0.8, 4, 0.9);
  e.line('M72 -6V222', 1, 3.4, 0.95);
  e.line('M75 -6V222', 0.05, 2, 0.6);
});
// The steel it holds, in two halves that meet along the ridge: one mirrors the sky, the other the wood.
// The two polished halves of a knee: the left one takes the light and the right one shades into the sky.
rich('leaf-steel', 112, 160, (e) => {
  grained(e, 'steel');
  e.fill('M-9 -9H56V169H-9Z', { stops: [[0, 0.8], [0.4, 1], [0.7, 0.86], [1, 0.62]], y0: 0, y1: 160 });
  e.fill('M56 -9H121V169H56Z', { stops: [[0, 0.7], [0.45, 0.5], [0.75, 0.64], [1, 0.84]], y0: 0, y1: 160 });
  e.soft('M4 96L54 40V84L12 128Z', 1, { blur: 12, alpha: 0.8 });
  e.soft('M58 126L108 74V100L60 160Z', 1, { blur: 12, alpha: 0.55 });
  e.soft('M58 30L104 66V80L58 60Z', 0, { blur: 12, alpha: 0.35 });
  e.stain('M-9 110Q30 96 56 116V169H-9Z', 'green', { blur: 12, alpha: 0.3 });
  e.stain('M56 108Q90 92 121 104V169H56Z', 'gold', { blur: 14, alpha: 0.4 });
  // A sprig cut into both halves, and a line that runs inside the frame.
  e.halves(56, () => {
    for (const d of ['M6 134Q26 112 18 76M10 126Q28 122 38 104M20 100Q34 92 38 74M18 78Q28 66 26 50',
      'M46 80L10 22M46 84L8 138']) {
      e.line(d, 0.04, 2.2, 0.6);
      e.within([1.2, 1.4], () => e.line(d, 1, 1.3, 0.7));
    }
  });
  for (const [x, y, u, v] of [[14, 96, 30, 82], [74, 60, 88, 50]]) {
    e.line(`M${x} ${y}L${u} ${v}`, 0.05, 1.6, 0.35);
    e.line(`M${x} ${y + 2}L${u} ${v + 2}`, 1, 1.1, 0.5);
  }
  e.line('M59.4 -6V166', 0.03, 3, 0.8);
  e.line('M56 -6V166', 1, 4, 1);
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
// A boot seen from above: the heel at the left, the toe at the right and the welt along both long sides.
rich('leaf-boot', 288, 160, (e) => {
  grained(e, 'hide');
  e.wash('base', 0.56);
  e.within([0, 80], () => {
    // Light along the top, shade above the welt, and creases where the toes bend.
    e.soft('M20 0H290', 1, { width: 26, blur: 34, alpha: 0.6 });
    for (const k of [-1, 1]) {
      e.soft(`M-6 ${78 * k}H294`, 0, { width: 24, blur: 22, alpha: 0.8 });
      // A counter around the heel, sewn on, and a seam from it down to the ball.
      e.line(`M70 ${84 * k}Q92 ${44 * k} 62 0`, 0.03, 3.4, 0.9);
      e.line(`M73.4 ${84 * k}Q95 ${44 * k} 65.4 0`, 0.92, 1.8, 0.6);
      e.stitches(`M62 ${84 * k}Q84 ${44 * k} 54 0`, 0.7);
      e.line(`M92 ${40 * k}Q150 ${34 * k} 206 ${66 * k}`, 0.04, 2.6, 0.7);
      e.line(`M92 ${43 * k}Q150 ${37 * k} 206 ${69 * k}`, 0.85, 1.4, 0.5);
    }
    for (const [x, sway, deep] of [[172, 12, 1], [190, -8, 0.8], [206, 10, 0.7]]) {
      e.soft(`M${x} -62Q${x + sway} 0 ${x} 62`, 0, { width: 6, blur: 8, alpha: 0.8 * deep });
      e.soft(`M${x + 8} -58Q${x + 8 + sway} 0 ${x + 8} 58`, 1, { width: 4, blur: 6, alpha: 0.6 * deep });
    }
    e.soft('M232 -18Q258 -24 274 -6', 1, { width: 14, blur: 14, alpha: 0.95 });
    e.stain('M200 -84H297V-20Q240 -30 200 -50Z', 'gold', { blur: 20, alpha: 0.4 });
  });
});
// The edge of the sole and its heel, stacked from leather: the welt at the top and the ground below.
rich('leaf-sole', 256, 48, (e) => {
  grained(e, 'hide');
  e.wash('base', 0.8, 0.6, 0.5);
  for (const y of [22, 30, 38]) e.line(`M-6 ${y}H262`, 0.04, 2, 0.6);
  e.stitches('M-6 6H262', 0.8);
  e.line('M-6 14H262', 0.03, 3, 0.9);
  e.line('M-6 11H262', 0.94, 1.8, 0.7);
});
// Pointed plates over the ankle and the instep: gold folded along the middle, over a strip of leather.
rich('leaf-instep', 144, 88, (e) => {
  grained(e, 'hide', 'gold');
  e.wash('base', 0.46, 0.36);
  e.halves(72, () => {
    e.line('M10 40Q40 48 82 40', 0.05, 2.4, 0.6);
    e.line('M10 43Q40 51 82 43', 0.9, 1.4, 0.5);
  });
  e.band('M-6 11H150', 22);
  e.band('M-6 78H150', 18);
  e.line('M72 -6V94', 1, 2.6, 0.7);
});

// The cloak from the middle of the back to its edge, with the broad border of vines that she wears.
rich('leaf-cloak', 272, 512, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.36, 0.5, 0.56, 0.6);
  e.folds([
    [30, -10, 520, 6, 38, 1],
    [92, -10, 520, 16, 42, 1.2],
    [150, -10, 520, 22, 36, 1],
  ]);
  damask(e, [24, 60, 170, 420], 50);
  // Light falls through the cloth along its edge.
  e.soft('M272 -9V521', 1, { width: 46, blur: 40, alpha: 0.7 });
  e.stain('M214 -9H281V521H200Q226 300 214 -9Z', 'gold', { blur: 26, alpha: 0.55 });
  vine(e, [[4, 452], [44, 470], [88, 444], [130, 464], [168, 438]], 60);
  vine(e, [[250, 478], [216, 440], [224, 392], [196, 352], [222, 306]], 62, -1);
  vine(e, [[222, 306], [236, 250], [210, 196], [234, 140], [212, 84], [232, 30]], 48);
  vine(e, [[2, 440], [20, 402], [6, 362], [0, 322]], 44);
  e.soft('M-6 486H278', 0, { width: 6, blur: 9, alpha: 0.8 });
  e.band('M-6 500H278', 16, { body: 0.66 });
  inlay(e, 'M-6 483H250V-6', 3);
  e.band('M262 -6V500', 17, { body: 0.72 });
  e.line('M269 -6V506', 1, 3, 0.9);
});

// The skirt of a robe, from the middle of the front around to the back, over a border as wide as a hand.
rich('leaf-gown', 304, 400, (e) => {
  grained(e, 'linen', 'gold');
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
    // The panel is narrower than its paint, so what should look round is drawn wide.
    e.within([56, 254, 1.12, 0.71], () => sign(e, 0, 0, 40));
    e.band('M-6 377H118', 13);
  });

// Pale gold hair: a few broad waves that turn from light into shade, and single hairs that follow them.
const chance = (i) => abs(sin(i * 12.9) * 43.7) % 1;
rich('leaf-hair', 192, 256, (e) => {
  e.grain('base', 'fur', [701, 92, 10, 40], { force: 0.1 });
  e.wash('base', 0.4, 0.52, 0.6, 0.66, 0.8);
  // Seven waves side by side, all bent the same way, so that a lock may show any part of the cell.
  const wave = (x, wide = 1) =>
    `M${x} -9C${x + 12 * wide} 44 ${x + 13 * wide} 76 ${x} 128S${x - 13 * wide} 212 ${x} 266`;
  for (let i = -1; i < 9; i++) {
    const x = i * 27 + 7 * chance(i + 3);
    e.soft(wave(x), 0.1, { width: 9, blur: 13, alpha: 0.5 });
    e.soft(wave(x + 13), 0.9, { width: 9, blur: 12, alpha: 0.5 });
  }
  // Light lies across them where they swell.
  for (const [y, high] of [[54, 34], [178, 30]])
    e.soft(`M-9 ${y}Q96 ${y - 14} 201 ${y}`, 1, { width: high, blur: 30, alpha: 0.34 });
  for (let i = 0; i < 60; i++) {
    const x = 208 * chance(i) - 8,
      dark = i % 3 === 0;
    const hair = wave(x, 0.8 + 0.5 * chance(i + 60));
    e.line(hair, dark ? 0.16 : 0.96, 0.7 + 0.7 * chance(i + 9), dark ? 0.26 : 0.22);
  }
  e.stain('M-9 -20H201V46H-9Z', 'umber', { blur: 60, alpha: 0.34 });
  for (let i = 0; i < 8; i++)
    e.stain(wave(192 * chance(i + 5)), 'gold', { width: 9, blur: 12, alpha: 0.34 });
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
  e.wash('base', 0.92, 0.9, 0.86);
  e.fill('M-9 -9H42Q46 80 30 140H-9Z', lit(0.56, 0.72, 0.8, 0, 128));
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

export { chance };
