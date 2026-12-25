// What else the first people wear: gloves, boots, tabard and cloak, hair, and the clothes of the other
// callings.
import { run } from './brushwork.js';
import { folio } from './forge.js';
import { lit } from './garments.js';
import { ease, look } from './rulers.js';
import { lerp, swatches, grained, chance, worn, border, engrave, ridge } from './lionmail.js';

const { sin, cos, PI, abs, min, max, floor } = Math;
const { rich } = folio('human');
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

export { spreadOf };
