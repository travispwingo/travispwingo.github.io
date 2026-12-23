import { outline, run } from './brushwork.js';
import { folio } from './forge.js';
import { lit } from './garments.js';

// HOMESPUN AND IRON
//
// What people wear who are nobody's hero: linen, wool and tanned hide for those who work, and patched
// leather, black iron, fur and ritual cloth for those who rob them. All of it is painted at the forge with
// the surfaces of the painted orc, whose things have seen the most weather. One hero is enough, because every
// other one would have to be unwrapped as well.
//
// The trunk ends below the belt, where a skirt or a coat takes over, so its cells do too: the collar is at 0,
// the ribs at .45, the waist at .8 and the lower edge of the belt at .95 of their height.
const { sin, cos, PI, abs } = Math;
const { rich } = folio('common');
const surfaces = {
  iron: ['base', 'iron', [960, 628, 36, 34], { scale: 1.7 }],
  edge: ['trim', 'raw', [926, 186, 46, 9], { force: 0.6 }],
  leather: ['base', 'leather', [962, 820, 38, 28], { scale: 3, force: 0.55 }],
  strap: ['accent', 'leather', [962, 820, 38, 28], { scale: 3, force: 0.55 }],
  hide: ['accent', 'hide', [1079, 440, 12, 60], { force: 0.6 }],
  cloth: ['base', 'crimson', [1100, 524, 44, 50], { force: 0.32 }],
  lining: ['accent', 'crimson', [1100, 524, 44, 50], { force: 0.32 }],
};
const grained = (e, ...names) => {
  for (const name of names) e.grain(...surfaces[name]);
};
const chance = (seed) => (i) => abs(sin(i * 12.9 + seed * 4.1) * 43.7) % 1;
const several = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
// A line cut in, with light on its lower lip.
const engrave = (e, d, width = 1.8, alpha = 0.8) => {
  e.line(d, 0.03, width, alpha);
  e.within([0.7, width * 0.8], () => e.line(d, 0.95, width * 0.6, alpha * 0.7));
};
// A flat raised border: a dark seam, a plain face and two edges rubbed bright.
const border = (e, d, w = 10, { kind = 'trim', tone = 0.54 } = {}) => {
  e.soft(d, 0, { width: w + 4, blur: 9, alpha: 0.8, dy: 3 });
  e.line(d, 0.03, w + 3, 1);
  e.line(d, 0.86, w, 1, kind);
  e.line(d, tone, w - 3, 1, kind);
  e.within([w * 0.08, w * 0.16], () => e.line(d, tone * 0.64, w * 0.4, 0.5));
};
// Folds as the painting draws them: over the soft shade lies a sliver of dark that thins toward both ends,
// with a sliver of light along its lip. `bend` is how far its middle bows out to the right of its way.
const sliver = (x, y, dx, dy, bend, wide) => {
  const long = Math.hypot(dx, dy),
    at = (out) => `${x + dx / 2 - (dy / long) * out} ${y + dy / 2 + (dx / long) * out}`;
  return `M${x} ${y}Q${at(bend * 2)} ${x + dx} ${y + dy}Q${at((bend + wide) * 2)} ${x} ${y}Z`;
};
const draw = (e, dark, light, force) => {
  const c = e.light;
  c.globalAlpha = 0.62 * force;
  e.fill(dark, 0.08, null);
  c.globalAlpha = 0.42 * force;
  e.fill(light, 0.97, null);
  c.globalAlpha = 1;
};
// Creases where cloth is pulled: [x, y, how far across, how far down, bend, width].
const pulls = (e, list) => {
  const drawn = (lift, thin) =>
    list.map(([x, y, dx, dy, bend, wide]) => sliver(x, y + lift * wide, dx, dy, bend, wide * thin)).join('');
  for (const [x, y, dx, dy, bend, wide] of list) {
    e.soft(sliver(x, y, dx, dy, bend, wide * 0.5), 0, { blur: wide * 0.9, alpha: 0.7 });
    e.soft(sliver(x, y - wide * 0.75, dx, dy, bend, wide * 0.4), 1, { blur: wide * 0.7, alpha: 0.5 });
  }
  draw(e, drawn(0, 0.2), drawn(-0.3, 0.1), 1);
};
// Folds that hang down: [x, top, bottom, lean, width, depth], as for `folds`.
const falls = (e, list, force = 1) => {
  e.folds(list);
  const down = (aside, thin) =>
    list.map(([x, y0, y1, lean, wide]) =>
      sliver(x + aside * wide, y0 + 6, lean, y1 - y0, -lean * 0.12, wide * thin)).join('');
  draw(e, down(0, 0.16), down(0.3, 0.1), force);
};
// The seam where two pieces of cloth or hide are sewn together.
const seam = (e, d, tone = 0.82) => {
  e.soft(d, 0, { width: 5, blur: 6, alpha: 0.6 });
  engrave(e, d, 2, 0.7);
  e.within([4.5, 0], () => e.stitches(d, tone));
};
// A piece sewn over a hole with long uneven stitches.
const patch = (e, corners, tone = 0.62, kind = 'accent') => {
  const d = outline(corners);
  e.soft(d, 0, { blur: 9, alpha: 0.75, dy: 3 });
  e.line(d, 0.04, 2.6, 0.9);
  e.fill(d, tone, kind);
  e.clip(d, () => e.within([0, 2], () => e.line(d, 0.92, 2, 0.55)));
  corners.forEach(([x, y], i) => {
    const [X, Y] = corners[(i + 1) % corners.length],
      n = Math.max(2, Math.round(Math.hypot(X - x, Y - y) / 11)),
      out = [(Y - y) / Math.hypot(X - x, Y - y), (x - X) / Math.hypot(X - x, Y - y)];
    const threads = several(n, (k) => {
      const t = (k + 0.5) / n,
        [a, b] = [x + (X - x) * t, y + (Y - y) * t];
      return `M${a - out[0] * 4.5} ${b - out[1] * 4.5}L${a + out[0] * 4 + 1.5} ${b + out[1] * 4 + 1}`;
    });
    e.line(threads, 0.05, 3.2, 0.8);
    e.line(threads, 0.9, 1.5, 0.95);
  });
};
// Scuffs and small cuts all over a cell.
const scuffs = (e, seed, n = 18, top = 0, low = e.h) => {
  const at = chance(seed);
  engrave(
    e,
    several(
      n,
      (i) => `M${e.w * at(i)} ${top + (low - top) * at(i + 40)}l${5 + 11 * at(i + 8)} ${8 * at(i + 60) - 4}`,
    ),
    1.3,
    0.45,
  );
};
// Thick metal thread laid on cloth.
const thread = (e, d, width = 2.6) => {
  e.soft(d, 0, { width: width + 4, blur: 6, alpha: 0.6, dy: 2 });
  e.line(d, 0.04, width + 2.6, 0.9);
  e.line(d, 0.66, width, 1, 'trim');
  e.within([-0.5, -0.7], () => e.line(d, 0.97, width * 0.36, 0.9));
};
const buckle = (e, x, y, w, h, kind = 'trim') => {
  border(e, `M${x - w} ${y - h}h${2 * w}v${2 * h}h${-2 * w}Z`, 5.5, { kind });
  e.line(`M${x - w} ${y}h${w * 1.6}`, 0.92, 2.6, 1, kind);
};
// A belt across part of a cell, with its holes.
const belt = (e, x0, x1, y, h, kind = 'accent') => {
  e.slab(`M${x0} ${y - h}H${x1}V${y + h}H${x0}Z`, lit(0.66, 0.5, 0.34, y - h, y + h), { drop: 0.9, kind });
  e.stitches(`M${x0} ${y - h + 4}H${x1}`, 0.84);
  e.stitches(`M${x0} ${y + h - 4}H${x1}`, 0.7);
};

// ——— Things that everybody shares ———
// A strap or belt, end to end: worn hide with holes, a stitched rim and shine along the middle.
rich('strap', 384, 56, (e) => {
  grained(e, 'leather');
  e.wash('base', 0.62, 0.68, 0.52, 0.36);
  e.soft('M-9 20H393', 1, { width: 8, blur: 16, alpha: 0.35 });
  scuffs(e, 4, 16);
  for (const [y, tone] of [[2, 0.92], [54, 0.4]]) e.line(`M-9 ${y}H393`, tone, 3, 0.7);
  for (const y of [9, 47]) {
    engrave(e, `M-9 ${y}H393`, 1.4, 0.5);
    e.stitches(`M-9 ${y + (y < 30 ? 4 : -4)}H393`, 0.86);
  }
  for (let x = 20; x < 384; x += 26) e.fill(`M${x} 28m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`, 0.02);
});
// Raised borders of whatever metal the wearer can afford, with nicks and rivets.
rich('edging', 384, 32, (e) => {
  grained(e, 'edge');
  e.fill('M-9 -9H393V41H-9Z', { stops: [[0, 0.66], [0.45, 0.56], [1, 0.34]], y0: 5, y1: 29 }, 'trim');
  for (const [y, tone, w] of [[2, 0.5, 5], [5.5, 0.95, 3], [8.5, 0.12, 1.6], [24, 0.05, 1.8], [30, 0.24, 5]])
    e.line(`M-9 ${y}H393`, tone, w, 1, 'trim');
  const at = chance(6);
  for (let i = 0; i < 12; i++) engrave(
    e,
    `M${384 * at(i)} ${6 + 4 * at(i + 9)}l${4 - 8 * at(i + 5)} 11`,
    1.8,
    0.7,
  );
  for (let x = 24; x < 384; x += 48) e.rivet(x, 16, 4);
});
// Coarse cloth with a hem along its lower edge, for hoods, scarves, kerchiefs and rolled sleeves.
rich('homespun', 224, 144, (e) => {
  grained(e, 'cloth');
  e.wash('base', 0.6, 0.62, 0.54, 0.46);
  e.folds([
    [18, -9, 152, 14, 18], [56, -9, 152, -10, 22], [98, -9, 152, 12, 18], [138, -9, 152, -12, 22],
    [182, -9, 152, 10, 20], [216, -9, 152, -6, 16],
  ]);
  engrave(e, 'M-9 128H233', 1.6, 0.6);
  e.stitches('M-9 133H233', 0.85);
  e.line('M-9 142H233', 0.85, 3, 0.6);
});
// A hood laid out from the right edge of its opening around the back to the left one, from the crown to the
// hem on the shoulders. Two halves meet in a seam down the back, and the cloth sags in rolls about the neck.
rich('hooded', 320, 224, (e) => {
  grained(e, 'cloth');
  e.wash('base', 0.66, 0.64, 0.6, 0.52, 0.5, 0.42);
  e.halves(160, () => {
    falls(e, [[34, 14, 150, 22, 16], [66, 30, 160, 30, 18], [98, 44, 150, 34, 16], [128, 60, 150, 26, 12]]);
    pulls(e, [
      [4, 30, 74, 20, -8, 12], [4, 62, 62, 34, -7, 11], [150, 52, -44, 60, 9, 12], [152, 96, -60, 44, 8, 12],
      [0, 136, 96, 14, 10, 14], [148, 132, -84, 26, 9, 13], [6, 164, 110, 6, 9, 13],
      [150, 168, -70, 18, 6, 11], [30, 192, 90, 6, 6, 10],
    ]);
    // The edge around the face is turned over and sewn down.
    e.soft('M160 -9V233', 0, { width: 16, blur: 12, alpha: 0.6 });
    e.line('M158 -9V233', 0.9, 3, 0.5);
    engrave(e, 'M147 -9V233', 1.6, 0.6);
    e.stitches('M151 -9V233', 0.86);
  });
  seam(e, 'M160 -9Q156 90 160 233');
  scuffs(e, 15, 20);
  patch(e, [[196, 82], [226, 76], [232, 108], [200, 112]], 0.5, 'base');
  engrave(e, 'M-9 208H329', 1.6, 0.6);
  e.stitches('M-9 213H329', 0.85);
  e.line('M-9 222H329', 0.85, 3, 0.6);
});
// A kerchief, laid out in the same way. Its folds run back to the knot, and dots are printed all over it.
rich('kerchief', 320, 160, (e) => {
  grained(e, 'cloth');
  e.wash('base', 0.64, 0.68, 0.62, 0.54);
  for (let y = 10; y < 160; y += 17)
    for (let x = (y % 2) * 13 + 6; x < 320; x += 26) {
      e.fill(`M${x} ${y}m-3.4 0a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0 -6.8 0`, 0.92);
      e.line(`M${x - 3} ${y + 3}q3 2 6 0`, 0.1, 1, 0.4);
    }
  e.halves(160, () => {
    pulls(e, [
      [156, 40, -120, 88, 12, 15], [150, 84, -128, 54, 10, 14], [120, 8, -96, 112, 10, 14],
      [80, -6, -66, 118, 8, 13], [44, -6, -36, 124, 5, 11], [158, 118, -130, 26, 6, 12],
      [110, 60, -88, 74, -6, 11],
    ]);
  });
  e.soft('M160 160m-26 0a26 34 0 1 0 52 0a26 34 0 1 0 -52 0', 0, { blur: 26, alpha: 0.6 });
  engrave(e, 'M-9 146H329', 1.6, 0.6);
  e.stitches('M-9 151H329', 0.9);
});
// A cut piece of tanned hide: satchels, pouches, wrist guards and the flaps of coats.
rich('tanned', 192, 128, (e) => {
  grained(e, 'leather');
  e.wash('base', 0.7, 0.62, 0.5, 0.38);
  e.soft('M96 50m-50 0a50 22 0 1 0 100 0a50 22 0 1 0 -100 0', 1, { blur: 40, alpha: 0.3 });
  e.creases([[14, 44, 80, 8, 11], [100, 76, 80, -8, 12], [20, 100, 90, 6, 10]]);
  scuffs(e, 12, 16);
  e.soft('M2 2H190V126H2Z', 0, { width: 14, blur: 12, alpha: 0.6 });
  e.line('M1 1H191V127H1Z', 0.9, 3, 0.5);
  e.stitches('M9 9H183V119H9Z', 0.88);
});
// The shaft of a working boot. Its front is at a quarter, where it is laced.
rich('bootleg', 256, 160, (e) => {
  grained(e, 'leather', 'strap', 'edge');
  e.wash('base', 0.66, 0.6, 0.5, 0.42);
  e.creases([
    [110, 74, 70, 12, 14], [120, 104, 80, -10, 15], [190, 86, 66, 10, 14], [-6, 96, 34, 8, 12],
    [100, 132, 90, 10, 15], [180, 128, 80, -10, 14],
  ]);
  scuffs(e, 21, 20);
  seam(e, 'M190 -9V169');
  // The tongue and the laces over it.
  e.fill('M50 -9H78V169H50Z', lit(0.4, 0.5, 0.36, 0, 160), 'accent');
  e.halves(64, () => {
    e.soft('M14 -9V169', 0, { width: 6, blur: 7, alpha: 0.9 });
    e.line('M16 -9V169', 0.88, 3, 0.7);
  });
  const laces = several(9, (i) => `M49 ${8 + i * 17}L79 ${18 + i * 17}M79 ${8 + i * 17}L49 ${18 + i * 17}`);
  e.line(laces, 0.04, 5, 0.9);
  e.line(laces, 0.82, 2.6, 1, 'accent');
  // A strap around the ankle.
  belt(e, -9, 265, 134, 10);
  buckle(e, 128, 134, 9, 12);
  e.line('M-9 3H265', 0.88, 5, 0.7);
  e.stitches('M-9 10H265', 0.85);
});
// Its foot, from the heel on the left to the toe, and from one side of the sole over the top to the other.
rich('shoe', 288, 144, (e) => {
  grained(e, 'leather');
  e.wash('base', 0.4, 0.58, 0.66, 0.58, 0.4);
  e.soft('M232 72m-34 0a34 30 0 1 0 68 0a34 30 0 1 0 -68 0', 1, { blur: 30, alpha: 0.4 });
  // It bends across the ball of the foot, and the tongue ends above that.
  e.creases([[118, 20, 40, 60, 9, 0.8], [140, 124, 40, -60, 9, 0.7], [160, 30, 26, 50, 8, 0.6]]);
  for (const d of ['M96 40Q128 72 96 104']) {
    e.soft(d, 0, { width: 7, blur: 8, alpha: 0.8 });
    engrave(e, d, 2.2, 0.9);
    e.within([6, 0], () => e.stitches(d, 0.86));
  }
  scuffs(e, 31, 26);
  // The cap over the toes and the counter around the heel.
  for (const d of ['M204 -9Q216 72 204 153', 'M44 -9Q56 72 44 153']) {
    e.soft(d, 0, { width: 8, blur: 8, alpha: 0.8 });
    engrave(e, d, 2.4, 0.9);
    e.within([7, 0], () => e.stitches(d, 0.86));
  }
  for (const y of [4, 140]) e.soft(`M-9 ${y}H297`, 0, { width: 14, blur: 12, alpha: 0.8 });
});
// The edge of a sole: a pale welt with its stitches above, and two layers of hide under it, scuffed and
// caked with dirt. The heel is at both ends, where a third layer lifts it.
rich('tread', 256, 40, (e) => {
  grained(e, 'leather');
  e.wash('base', 0.74, 0.5, 0.36, 0.2);
  e.line('M-9 9H265', 0.95, 3.4, 0.75);
  e.stitches('M-9 5H265', 0.98);
  for (const y of [14, 21]) {
    e.line(`M-9 ${y}H265`, 0.03, 2, 0.9);
    e.line(`M-9 ${y + 2}H265`, 0.85, 1, 0.45);
  }
  e.fill('M-9 11H34V49H-9ZM222 11H265V49H222Z', 0.3);
  for (const x of [34, 222]) e.line(`M${x} 10V49`, 0.02, 2.6, 0.9);
  for (const y of [18, 25]) e.line(`M-9 ${y}H33M223 ${y}H265`, 0.72, 1.2, 0.6);
  const at = chance(8);
  for (let i = 0; i < 18; i++)
    engrave(e, `M${256 * at(i)} ${11 + 6 * at(i + 9)}l${3 - 6 * at(i + 4)} 9`, 1.4, 0.6);
});
// Half the underside of a sole, from the heel on the left to the toe and from the rim down to its middle.
// Hardly any light gets there, so it is painted bright.
rich('underfoot', 208, 48, (e) => {
  grained(e, 'leather', 'edge');
  e.wash('base', 0.62, 0.78, 0.72);
  e.soft('M118 48m-40 0a40 26 0 1 0 80 0a40 26 0 1 0 -80 0', 1, { blur: 20, alpha: 0.4 });
  scuffs(e, 77, 22);
  engrave(e, 'M-9 9H217', 1.8, 0.8);
  e.stitches('M-9 13H217', 0.95);
  // The heel is a block of its own, and nails hold the ball of the foot.
  e.soft('M62 -9V57', 0, { width: 9, blur: 7, alpha: 0.9 });
  e.line('M60 -9V57', 0.95, 2.4, 0.6);
  rivets(e, [[16, 26], [34, 24], [50, 28], [22, 42], [44, 43], [112, 24], [130, 22], [148, 23]], 2.6);
  rivets(e, [[166, 27], [121, 40], [140, 39], [159, 41]], 2.6);
});
// Fur in deep locks, combed downward, the upper ones lying over those beneath.
rich('shag', 256, 128, (e) => {
  grained(e, 'cloth');
  const at = chance(3);
  e.wash('base', 0.2, 0.2);
  for (let r = 6; r >= 0; r--) {
    const y = r * 19 - 30;
    for (let i = -1; i < 19; i++) {
      const n = i * 3 + r * 31,
        x = (i + 0.5 * (r % 2) + 0.5 * at(n)) * 14.2,
        long = 40 + 18 * at(n + 7),
        lean = 16 * (at(n + 13) - 0.5),
        tone = 0.5 + 0.22 * at(n + 21);
      const [mid, low] = [y + long * 0.6, y + long];
      const lock = (w) => `M${x - w} ${y}Q${x - w * 1.1 + lean * 0.3} ${mid} ${x + lean} ${low}`
        + `Q${x + w * 1.2 + lean * 0.4} ${y + long * 0.55} ${x + w} ${y}Z`;
      e.soft(lock(9), 0, { blur: 6, alpha: 0.75, dy: 3 });
      e.fill(lock(9), { stops: [[0, 0.14], [0.5, tone * 0.8], [1, tone * 1.35]], y0: y, y1: y + long });
      const hairs = several(
        4,
        (k) => `M${x - 6 + k * 4} ${y}Q${x - 6 + k * 4 + lean * 0.3} ${mid} ${x + lean} ${low}`,
      );
      e.line(hairs, 0.05, 1.3, 0.5);
      e.within([1.5, 0], () => e.line(hairs, 0.95, 0.9, 0.35));
    }
  }
});
// Four locks of fur or four rags side by side, gathered to a point at the bottom.
rich('fell', 256, 112, (e) => {
  grained(e, 'cloth');
  e.wash('base', 0.16, 0.34, 0.5, 0.62, 0.68);
  for (let i = 0; i < 4; i++)
    e.within([32 + i * 64, 0], () => {
      const lean = [5, -6, 3, -4][i];
      for (const x of [-32, 32]) e.soft(`M${x} -6V84`, 0, { width: 13, blur: 9, alpha: 0.95 });
      const strands = several(
        7,
        (k) => `M${k * 8 - 25} -6Q${k * 8 - 25 + lean} 54 ${(k * 8 - 25) * 0.14 + lean} 118`,
      );
      e.line(strands, 0.04, 2, 0.5);
      e.within([2.6, 0], () => e.line(strands, 0.92, 1.1, 0.35));
      // Two tongues of shorter hair lie on top.
      for (const [x, y] of [[-13, 46], [11, 58]]) {
        const tongue = `M${x - 10} -9Q${x - 9} ${y * 0.6} ${x * 0.6} ${y}Q${x + 10} ${y * 0.6} ${x + 11} -9Z`;
        e.soft(tongue, 0, { blur: 6, alpha: 0.8, dy: 3 });
        e.fill(tongue, { stops: [[0, 0.16], [0.6, 0.42], [1, 0.72]], y0: -9, y1: y });
        e.line(
          `M${x - 4} -9Q${x - 3} ${y * 0.6} ${x * 0.6} ${y}M${x + 4} -9Q${x + 4} ${y * 0.6} ${x * 0.6} ${y}`,
          0.05,
          1.4,
          0.5,
        );
      }
      e.soft(`M-9 50Q-11 76 ${lean} 104`, 1, { width: 6, blur: 9, alpha: 0.35 });
    });
});

// ——— Clothes of the townsfolk ———
// Loose linen, gathered at a drawstring neck. The second dye is the lacing and the cloth behind it.
const trunkSize = [448, 224];
const blouse = (e) => {
  e.back(() => {
    falls(e, [[18, 96, 236, 2, 16], [44, 52, 236, -6, 18], [70, 116, 236, -10, 16], [96, 70, 236, -20, 18]]);
    pulls(e, [[108, 56, -58, 26, 7, 13], [22, 66, 40, 4, -5, 10]]);
    engrave(e, 'M0 34Q50 28 96 52', 1.8, 0.6);
    e.stitches('M0 40Q50 34 94 58', 0.86);
  });
  e.front(() => {
    e.soft('M60 72m-36 0a36 22 0 1 0 72 0a36 22 0 1 0 -72 0', 1, { blur: 30, alpha: 0.35 });
    falls(e, [
      [20, 128, 236, -2, 14], [40, 96, 236, -8, 16], [62, 134, 236, -12, 15], [88, 78, 236, -24, 18],
      [106, 118, 236, -14, 15],
    ]);
    pulls(e, [[104, 52, -52, 34, 7, 13], [110, 74, -40, 40, 6, 11], [26, 168, 44, -16, 5, 11]]);
  });
};
rich('shirt', ...trunkSize, (e) => {
  grained(e, 'cloth', 'lining');
  e.wash('base', 0.7, 0.64, 0.56, 0.44);
  blouse(e);
  // Open at the throat, with a cord through eyelets.
  e.fill('M210 -9H238L226 74H222Z', lit(0.3, 0.4, 0.5, 0, 74), 'accent');
  e.halves(224, () => {
    e.soft('M15 -9L2 76', 0, { width: 6, blur: 7, alpha: 0.9 });
    e.line('M17 -9L3 78', 0.92, 3.4, 0.8);
    e.stitches('M25 -9L10 84', 0.84);
  });
  const cords = several(4, (i) => {
    const [y, a, b] = [10 + i * 15, 15 - i * 2.6, 12 - i * 2.6];
    return `M${224 - a} ${y}L${224 + b} ${y + 13}M${224 + a} ${y}L${224 - b} ${y + 13}`;
  });
  e.line(cords, 0.04, 5, 0.9);
  e.line(cords, 0.86, 2.6, 1, 'trim');
  e.line('M-9 5H457', 0.9, 4, 0.6);
  e.stitches('M-9 12H457', 0.86);
});
// A waistcoat over a shirt. The shirt takes the second dye and the buttons are of metal.
rich('waistcoat', ...trunkSize, (e) => {
  grained(e, 'cloth', 'lining', 'edge');
  e.wash('base', 0.66, 0.6, 0.52, 0.42);
  scuffs(e, 14, 10);
  e.back(() => {
    e.folds([[40, 30, 150, 8, 18, 0.8], [80, 40, 160, -16, 18, 0.8]]);
    seam(e, 'M34 -9Q28 80 38 233');
    // It is drawn in behind with a strap.
    belt(e, -9, 66, 140, 10, 'base');
    e.rivet(58, 140, 4);
  });
  // The shirt shows at the throat, in folds.
  const throat = run([[64, -9], [52, 28], [30, 66], [7, 96]]);
  e.fill('M160 -9H288L276 28L254 66L231 96H217L194 66L172 28Z', lit(0.74, 0.66, 0.5, 0, 96), 'accent');
  e.halves(224, () => {
    e.folds([[12, -9, 84, -8, 13], [30, -9, 66, -10, 13]]);
    e.soft(throat, 0, { width: 9, blur: 9, alpha: 0.9 });
  });
  e.fill('M218 84H230V233H218Z', 0.4);
  e.front(() => {
    // Lapels, welt pockets and a pointed seam over the ribs.
    const lapel = 'M66 -9L92 14L66 40L72 52L12 104L7 96L30 66L52 28Z';
    e.soft(lapel, 0, { blur: 10, alpha: 0.8, dy: 4 });
    e.fill(lapel, lit(0.78, 0.66, 0.5, 0, 104));
    e.line(lapel, 0.04, 2, 0.8);
    e.within([-2, 2], () => e.line('M88 14L62 40L68 52L14 100', 0.94, 1.6, 0.6));
    e.soft('M66 80m-26 0a28 18 0 1 0 56 0a28 18 0 1 0 -56 0', 1, { blur: 26, alpha: 0.3 });
    seam(e, 'M58 70Q50 130 58 233');
    for (const y of [150]) {
      e.slab(`M34 ${y}L88 ${y - 7}V${y + 9}L34 ${y + 16}Z`, lit(0.76, 0.6, 0.46, y - 6, y + 14));
      e.stitches(`M38 ${y + 4}L84 ${y - 2}`, 0.86);
    }
    pulls(e, [[92, 104, -46, 20, 6, 11], [20, 178, 54, -16, 6, 11], [88, 182, -40, 14, 5, 10]]);
  });
  e.soft('M221 96V233', 0, { width: 5, blur: 6, alpha: 0.9 });
  e.line('M222 98V233', 0.04, 2, 0.8);
  for (const y of [108, 132, 156]) e.rivet(230, y, 5);
  // Dark armholes, so that the sleeves of the shirt stand out.
  e.halves(224, () => e.soft('M116 -9Q100 40 124 84', 0, { width: 6, blur: 9, alpha: 0.6 }));
  e.line('M-9 3H457', 0.3, 5, 0.6);
});
// A woman's bodice of stout cloth, laced over a gathered chemise in the second dye.
rich('kirtle', ...trunkSize, (e) => {
  grained(e, 'cloth', 'lining', 'edge');
  e.wash('accent', 0.76, 0.7, 0.6, 0.5);
  for (let i = 0; i < 28; i++)
    e.folds([[8 + i * 16, -9, 74, i % 2 ? 4 : -4, 10, 0.75]]);
  e.line('M-9 6H457', 0.94, 5, 0.7);
  engrave(e, 'M-9 12H457', 1.6, 0.6);
  // The bodice itself, cut low and drawn to a point in front.
  const cut = (x) => 68 - 22 * cos((x / 448) * PI * 4) ** 2 - 12 * cos((x / 448) * PI * 2);
  const top = run(Array.from({ length: 33 }, (_, i) => [i * 14, cut(i * 14)]));
  const body = `M${Array.from(
    { length: 33 }, (_, i) => `${i * 14} ${cut(i * 14)}`,
  ).join('L')}L457 233H-9V60Z`;
  e.soft(body, 0, { blur: 10, alpha: 0.8 });
  e.fill(body, lit(0.72, 0.6, 0.44, 50, 224));
  e.clip(body, () => {
    e.back(() => {
      seam(e, 'M30 -9Q24 100 30 233');
      e.folds([[64, 40, 190, -8, 16, 0.7]]);
    });
    e.front(() => {
      e.soft('M58 78m-34 0a34 20 0 1 0 68 0a34 20 0 1 0 -68 0', 1, { blur: 28, alpha: 0.45 });
      e.soft(run([[10, 100], [50, 112], [96, 96]]), 0, { width: 10, blur: 16, alpha: 0.55 });
      // Bones sewn into the cloth.
      for (const [a, b] of [[40, 28], [66, 48], [90, 70]]) {
        engrave(e, `M${a} 104Q${b} 150 ${b} 233`, 1.8, 0.7);
        e.within([4, 0], () => e.soft(`M${a} 104Q${b} 150 ${b} 233`, 1, { width: 3, blur: 5, alpha: 0.4 }));
      }
    });
    // The laced gap down the middle.
    e.fill('M208 30H240L234 233H214Z', lit(0.6, 0.66, 0.5, 40, 200), 'accent');
    e.halves(224, () => {
      e.soft('M17 30L11 233', 0, { width: 7, blur: 8, alpha: 0.9 });
      e.line('M19 30L13 233', 0.88, 4, 0.8);
      for (let i = 0; i < 9; i++) e.rivet(23 - i * 0.6, 62 + i * 18, 2.6);
    });
    const laces = several(
      9,
      (i) => `M203 ${62 + i * 18}L245 ${76 + i * 18}M245 ${62 + i * 18}L203 ${76 + i * 18}`,
    );
    e.line(laces, 0.04, 5, 0.9);
    e.line(laces, 0.9, 2.6, 1, 'trim');
  });
  border(e, top, 6, { kind: 'base', tone: 0.8 });
});
// A sleeve of the same linen. What lies past the elbow is only seen on those who keep them down.
rich('linen', 160, 288, (e) => {
  grained(e, 'cloth');
  e.wash('base', 0.64, 0.66, 0.58, 0.6, 0.48);
  falls(e, [[24, -9, 90, 8, 18], [62, -9, 110, -8, 20], [100, -9, 96, 8, 20], [138, -9, 90, -6, 18]]);
  // They fan out from the bend of the elbow.
  pulls(e, [
    [14, 34, 52, 52, -8, 13], [150, 26, -50, 50, 7, 12], [-6, 112, 80, 26, 9, 14], [66, 146, 74, -28, 9, 14],
    [92, 92, 76, 20, -7, 12], [0, 154, 62, -12, 7, 12], [72, 174, 92, 8, 9, 13], [-8, 190, 82, -18, 7, 12],
    [36, 212, 64, 16, 7, 11], [104, 210, 60, -16, 6, 11], [-6, 250, 88, -6, 6, 10], [92, 244, 70, 10, 6, 10],
  ]);
  engrave(e, 'M-9 270H169', 1.8, 0.7);
  e.stitches('M-9 276H169', 0.86);
});
// Wool hose with a patch on each knee.
rich('breeches', 200, 288, (e) => {
  grained(e, 'cloth', 'lining');
  e.wash('base', 0.5, 0.6, 0.56, 0.5, 0.42);
  falls(e, [[20, 20, 120, 6, 18, 0.8], [96, -9, 120, -8, 20, 0.8], [146, 10, 124, 6, 22, 0.8]]);
  pulls(e, [
    [0, 86, 84, 22, 8, 13], [196, 82, -84, 26, 8, 14], [104, 150, 96, -20, 8, 14], [2, 178, 86, -14, 8, 13],
    [96, 186, 96, 14, 8, 13], [-6, 222, 100, 12, 7, 12], [196, 224, -96, 20, 7, 12],
  ]);
  seam(e, 'M100 -9V297');
  patch(e, [[28, 112], [76, 106], [80, 152], [24, 156]], 0.62);
});
// A full skirt in pleats with two rows of ribbon above its hem, in the second dye.
rich('petticoat', 512, 256, (e) => {
  grained(e, 'cloth', 'lining');
  e.wash('base', 0.5, 0.62, 0.62, 0.54);
  falls(
    e,
    Array.from({ length: 19 }, (_, i) => {
      const x = 14 + i * 27;
      return [x, [-20, 46, -20, 14][i % 4], 270, (x - 256) * 0.05, 13 + 5 * (i % 3), 0.95];
    }),
    0.8,
  );
  // Short tails end here, in a hem.
  engrave(e, 'M-9 158H521', 1.8, 0.6);
  e.stitches('M-9 164H521', 0.86);
  for (const [y, w] of [[196, 15], [222, 8]]) {
    e.soft(`M-9 ${y}H521`, 0, { width: w + 3, blur: 8, alpha: 0.5, dy: 3 });
    e.line(`M-9 ${y}H521`, 0.05, w + 2.5, 0.8);
    e.line(`M-9 ${y}H521`, 0.62, w, 1, 'accent');
    e.stitches(`M-9 ${y - w / 2 + 2}H521`, 0.86);
    e.stitches(`M-9 ${y + w / 2 - 2}H521`, 0.86);
  }
  // Folds run on through the ribbon.
  for (let x = 14, i = 0; x < 512; x += 27, i++)
    e.soft(`M${x + (x - 256) * 0.05} 180V262`, 0, { width: 6, blur: 9, alpha: 0.55 });
  e.soft('M-9 252H521', 0, { width: 16, blur: 14, alpha: 0.6 });
  e.stitches('M-9 247H521', 0.8);
});
// A smith's apron: thick hide with scorched edges, spark holes, a riveted pocket and rubbed patches.
rich('smithy', 224, 336, (e) => {
  grained(e, 'leather', 'edge');
  e.wash('base', 0.66, 0.62, 0.56, 0.46);
  e.soft('M112 60m-60 0a60 34 0 1 0 120 0a60 34 0 1 0 -120 0', 1, { blur: 44, alpha: 0.3 });
  e.creases(
    [[20, 112, 180, 10, 14], [10, 136, 200, -10, 14], [30, 260, 150, 12, 16], [10, 300, 140, -8, 14]],
  );
  scuffs(e, 8, 34);
  // Burnt from below, and where sparks have landed.
  e.stain('M-9 345V290Q30 262 60 300T130 286T190 300T233 270V345Z', 'umber', { blur: 24, alpha: 0.9 });
  e.soft('M-9 345V310Q30 290 66 316T140 306T233 296V345Z', 0, { blur: 22, alpha: 0.75 });
  const at = chance(5);
  for (let i = 0; i < 13; i++) {
    const [x, y, r] = [18 + 188 * at(i), 150 + 160 * at(i + 20), 2 + 5 * at(i + 40)],
      spot = `M${x - r} ${y}a${r} ${r * 0.8} 0 1 0 ${2 * r} 0a${r} ${r * 0.8} 0 1 0 ${-2 * r} 0`;
    e.soft(spot, 0, { width: r, blur: 9, alpha: 0.8 });
    e.stain(spot, 'rust', { width: 5, blur: 6, alpha: 0.7 });
    if (r > 4) e.fill(spot, 0.02);
  }
  // Two rows of stitches run around the rim and rivets hold its corners.
  e.line('M2 2H222V334H2Z', 0.92, 3.4, 0.7);
  e.stitches('M10 10H214V326H10Z', 0.88);
  e.stitches('M16 16H208V320H16Z', 0.7);
  for (const [x, y] of [[14, 14], [210, 14], [14, 126], [210, 126]]) e.rivet(x, y, 6);
  // A broad pocket for tongs and punches.
  e.slab('M60 176H164V244Q112 262 60 244Z', lit(0.72, 0.6, 0.44, 176, 250));
  e.stitches('M66 184H158M66 190V240M158 190V240M112 184V250', 0.86);
  for (const x of [66, 158]) e.rivet(x, 182, 4.6);
});
// An apron of bleached linen with an embroidered hem, a pocket and a few old stains.
rich('pinafore', 224, 288, (e) => {
  grained(e, 'cloth', 'lining');
  e.wash('base', 0.72, 0.68, 0.64, 0.56);
  e.folds([
    [26, 96, 297, -6, 20, 0.9], [62, 100, 297, 6, 22, 0.8], [104, 104, 297, -6, 20, 0.8],
    [146, 100, 297, 8, 22, 0.8], [190, 96, 297, 6, 20, 0.9], [60, 10, 90, 4, 16, 0.5],
    [150, 10, 90, -4, 16, 0.5],
  ]);
  e.stain('M40 214q16 -14 30 0q6 18 -12 20q-22 2 -18 -20ZM150 120q14 -8 20 6q0 14 -16 10Z', 'umber', {
    blur: 14, alpha: 0.35,
  });
  e.line('M2 2H222V286H2Z', 0.95, 3, 0.7);
  e.stitches('M8 8H216V280H8Z', 0.8);
  // Leaves and berries in coloured thread.
  const row = several(9, (i) => `M${12 + i * 25} 262q12 -16 25 0`);
  e.line(row, 0.05, 5, 0.5, 'accent');
  e.line(row, 0.6, 3.2, 1, 'accent');
  for (let i = 0; i < 9; i++) {
    const x = 24 + i * 25;
    e.fill(`M${x} 250q-9 -5 -6 -14q9 3 6 14ZM${x} 250q9 -5 6 -14q-9 3 -6 14Z`, 0.62, 'accent');
    e.fill(`M${x + 9} 266m-3.4 0a3.4 3.4 0 1 0 6.8 0a3.4 3.4 0 1 0 -6.8 0`, 0.66, 'accent');
  }
  engrave(e, 'M-9 272H233', 1.8, 0.5);
  e.slab('M76 134H150V188Q113 200 76 188Z', lit(0.74, 0.66, 0.56, 134, 196), { drop: 0.55, rim: 0.98 });
  e.stitches('M82 141H144', 0.7);
});
// One half of a priest's stole, from the neck on the left to its fringe: suns and sheaves between two braids.
rich('stole', 352, 64, (e) => {
  grained(e, 'lining', 'edge');
  e.wash('accent', 0.7, 0.62, 0.52);
  const sun = several(8, (i) => {
    const [s, c] = [sin((i * PI) / 4), cos((i * PI) / 4)];
    return `M${s * 8} ${c * 8}L${s * 15} ${c * 15}`;
  });
  const sheaf = 'M-13 0H13M-7 0L-13 -7M-7 0L-13 7M1 0L-5 -7M1 0L-5 7M9 0L3 -7M9 0L3 7';
  for (let i = 0; i < 7; i++)
    e.within([40 + i * 43, 32], () =>
      i % 2 ? thread(e, sheaf, 2.4) : thread(e, `M-5 0a5 5 0 1 0 10 0a5 5 0 1 0 -10 0${sun}`, 2.8),
    );
  for (const y of [6, 58]) border(e, `M-9 ${y}H330`, 7);
  border(e, 'M326 -9V73', 8);
  // Threads of the fringe.
  e.fill('M331 -9H361V73H331Z', 0.2, 'trim');
  e.line(several(13, (i) => `M331 ${2 + i * 5}l22 ${i % 2 ? 1.5 : -1}`), 0.82, 2.4, 1, 'trim');
});
// Plaited straw. x runs around the brim and y from the crown to the rim.
rich('straw', 224, 96, (e) => {
  grained(e, 'cloth');
  e.wash('base', 0.5, 0.62, 0.66);
  for (let y = 4, r = 0; y < 100; y += 12, r++) {
    e.soft(`M-9 ${y + 7}H233`, 0, { width: 4, blur: 5, alpha: 0.8 });
    const [up, down] = [0, 1].map((k) =>
      several(24, (i) => `M${i * 10 + 5 * ((r + k) % 2) - 4} ${y + (k ? 5 : -5)}l9 ${k ? -9 : 9}`),
    );
    e.line(up, 0.1, 5, 0.7);
    e.line(up, 0.76, 3, 1);
    e.line(down, 0.08, 5, 0.6);
    e.line(down, 0.9, 2.8, 1);
  }
});
// A long coat of hide, crossed over the chest and buckled at the side. Its lining takes the second dye.
rich('greatcoat', ...trunkSize, (e) => {
  grained(e, 'leather', 'lining', 'edge');
  e.wash('base', 0.7, 0.62, 0.5, 0.4);
  scuffs(e, 17, 26);
  e.back(() => {
    seam(e, 'M6 -9V233');
    engrave(e, 'M0 62Q60 54 112 70', 2.2, 0.8);
    e.stitches('M0 68Q60 60 110 76', 0.86);
    pulls(e, [[104, 92, -62, 30, 8, 13], [12, 150, 80, -20, 7, 13], [98, 164, -56, 16, 7, 12]]);
  });
  e.halves(224, () => {
    e.soft('M64 76m-34 0a34 20 0 1 0 68 0a34 20 0 1 0 -68 0', 1, { blur: 30, alpha: 0.35 });
    seam(e, 'M78 30Q100 60 96 110T86 233');
    pulls(e, [[90, 74, -48, 34, 8, 12], [32, 152, 54, -18, 7, 12], [120, 130, -22, 34, 6, 11]]);
  });
  // The flap that folds over runs from one shoulder to the other hip.
  const edge = run([[262, -9], [262, 44], [246, 110], [240, 233]]);
  e.soft(edge, 0, { width: 14, blur: 14, alpha: 0.9 });
  e.line(edge, 0.04, 4, 0.9);
  e.within([-4, 0], () => e.line(edge, 0.92, 3, 0.75));
  e.within([-12, 0], () => e.stitches(edge, 0.88));
  // A folded collar shows the lining.
  e.halves(224, () => {
    const fold = 'M14 -9H96L84 26L40 44Z';
    e.soft(fold, 0, { blur: 9, alpha: 0.8, dy: 4 });
    e.fill(fold, lit(0.74, 0.62, 0.5, 0, 44), 'accent');
    e.line(fold, 0.04, 2, 0.7);
  });
  for (const y of [66, 100, 134]) {
    belt(e, 196, 280, y, 8);
    buckle(e, 214, y, 8, 10);
    e.rivet(272, y, 3.4);
  }
});

// ——— What robbers, raiders and worshippers wear ———
// Black iron, beaten out in a camp: dents, soot, running rust and rivets.
const beaten = (e, seed, dents = 9) => {
  const at = chance(seed),
    { w, h } = e;
  e.stain(
    several(6, (i) => `M${w * at(i)} ${h * at(i + 20) * 0.7}q${8 * at(i + 3) - 4} ${h * 0.2} 2 ${h * 0.4}`),
    'rust',
    { width: 12, blur: 18, alpha: 0.5 },
  );
  for (let i = 0; i < dents; i++) {
    const [x, y, r] = [w * at(i + 50), h * at(i + 70), 8 + 12 * at(i + 90)];
    e.soft(`M${x - r} ${y}Q${x} ${y - r} ${x + r} ${y}`, 0, { width: 6, blur: 9, alpha: 0.65 });
    e.soft(`M${x - r} ${y + 5}Q${x} ${y + r * 0.8} ${x + r} ${y + 3}`, 1, { width: 4, blur: 7, alpha: 0.5 });
  }
  const cuts = several(
    9,
    (i) => `M${w * at(i + 5)} ${h * at(i + 7)}l${10 + 22 * at(i + 9)} ${16 * at(i + 11) - 8}`,
  );
  engrave(e, cuts, 1.8, 0.75);
};
const rivets = (e, spots, r = 4.4) => spots.forEach(([x, y]) => e.rivet(x, y, r));

// A breastplate riveted together from what was at hand, over dark hide in the second dye.
rich('scrapiron', ...trunkSize, (e) => {
  grained(e, 'iron', 'edge', 'hide');
  e.wash('accent', 0.62, 0.56, 0.4);
  e.creases([[10, 150, 90, 10, 14], [120, 160, 90, -10, 14], [240, 154, 90, 8, 14], [350, 162, 90, -8, 14]]);
  // Bands over the belly, each tucked in under the one above.
  const bands = () => {
    for (const [y, dip] of [[178, 14], [152, 16]]) {
      e.slab(
        `M-2 ${y - 26 + dip}L70 ${y - 34 + dip}L108 ${y - 46}V${y - 14}L70 ${y + 2}L-2 ${y + dip}Z`,
        lit(0.34, 0.62, 0.38, y - 30, y + dip),
      );
      rivets(e, [[86, y - 20], [24, y - 6]], 3.6);
    }
  };
  const plates = (behind) => {
    bands();
    const plate = behind
      ? 'M-2 26L84 18L108 60L104 120L-2 142Z'
      : 'M-2 36L44 22L88 26L108 64L104 112L56 138L-2 152Z';
    e.slab(plate, lit(0.74, 0.54, 0.3, 24, 150), { rim: 0.9 });
  };
  e.back(() => plates(true));
  e.front(() => plates(false));
  beaten(e, 41, 12);
  e.back(() => {
    border(e, 'M-9 140L104 118', 10);
    rivets(e, [[20, 134], [60, 127], [92, 120]]);
  });
  e.front(() => {
    e.soft('M56 78m-34 0a34 20 0 1 0 68 0a34 20 0 1 0 -68 0', 1, { blur: 26, alpha: 0.5 });
    border(e, 'M-9 154L56 138L108 110', 11);
    border(e, 'M-9 38L44 22L92 27', 10);
    // A keel, and a bar down each side.
    e.soft('M0 40V150', 0, { width: 16, blur: 12, alpha: 0.7 });
    border(e, 'M76 28L88 70L80 126', 8);
    rivets(e, [[80, 46], [86, 72], [84, 98], [26, 30], [30, 146], [60, 135]], 4);
  });
  e.within([224, 0], () => {
    e.line('M0 38V152', 0.95, 2.6, 0.9);
    // One plate has been mended with another.
    const mend = outline([[-66, 58], [-26, 52], [-20, 96], [-60, 104]]);
    e.soft(mend, 0, { blur: 9, alpha: 0.9, dy: 3 });
    e.line(mend, 0.04, 3, 0.9);
    e.fill(mend, lit(0.78, 0.66, 0.5, 52, 104));
    e.line(mend, 0.9, 1.4, 0.5);
    rivets(e, [[-58, 66], [-33, 62], [-28, 88], [-54, 94]], 3.8);
    engrave(e, 'M20 60L58 110M34 56L70 100M48 54L80 92', 3, 0.85);
  });
  e.fill('M-9 -9H457V12H-9Z', 0.3, 'accent');
});
// One hammered plate with a broad border all the way around. For shins, knees, thighs, wrists and helmets.
rich('scrap', 224, 160, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.66, 0.56, 0.44, 0.34);
  beaten(e, 47, 10);
  e.soft('M112 0V160', 1, { width: 30, blur: 34, alpha: 0.35 });
  border(e, 'M9 9H215V151H9Z', 18);
  rivets(e, [[9, 9], [215, 9], [215, 151], [9, 151], [112, 9], [112, 151], [9, 80], [215, 80]], 5);
  engrave(e, 'M60 0l4 18M168 142l5 18M0 52l18 4M206 112l18 -5', 2.4, 0.9);
});
// The iron shoe of a raider: four plates that lie over one another down the foot, from the heel to the toes.
rich('ironshoe', 288, 144, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.38, 0.58, 0.68, 0.58, 0.38);
  beaten(e, 53, 9);
  for (const [x0, x1] of [[0, 88], [89, 125], [126, 168], [169, 209], [210, 288]]) {
    e.soft(`M${x0 + 3} -9V153`, 1, { width: 6, blur: 6, alpha: 0.45 });
    e.soft(`M${x1} -9V153`, 0, { width: 13, blur: 9, alpha: 0.95 });
  }
  for (const x of [91, 128, 171, 214]) border(e, `M${x + 3} -9V153`, 8);
  rivets(e, [[95, 40], [95, 104], [132, 36], [132, 108], [175, 40], [175, 104], [217, 30], [217, 114]], 3.6);
  // A keel runs over the toes.
  e.line('M222 72H290', 0.95, 3, 0.8);
  e.line('M222 75H290', 0.04, 2.4, 0.7);
  for (const y of [5, 139]) border(e, `M-9 ${y}H297`, 9);
});
// Rings of mail, for arms and legs.
rich('ringmail', 160, 224, (e) => {
  grained(e, 'iron');
  e.wash('base', 0.16, 0.12);
  let upper = '',
    lower = '';
  for (let y = 0, r = 0; y < 232; y += 8, r++)
    for (let x = r % 2 ? 5 : 0; x < 168; x += 10) {
      upper += `M${x - 5} ${y}A5.4 5.4 0 0 1 ${x + 5} ${y}`;
      lower += `M${x - 5} ${y}A5.4 5.4 0 0 0 ${x + 5} ${y}`;
    }
  e.line(lower, 0.42, 2.6, 1);
  e.line(upper, 0.82, 2.4, 1);
  e.folds([[30, -9, 232, 6, 18, 0.7], [80, -9, 232, -6, 22, 0.7], [126, -9, 232, 6, 18, 0.7]]);
  for (const y of [100, 124]) e.soft(`M-9 ${y}Q80 ${y + 12} 169 ${y}`, 0, { width: 8, blur: 12, alpha: 0.6 });
});
// Stolen leather, cut up and sewn together again, with a studded strap across it.
rich('jerkin', ...trunkSize, (e) => {
  grained(e, 'leather', 'strap', 'edge');
  e.wash('base', 0.68, 0.62, 0.5, 0.38);
  scuffs(e, 51, 34);
  e.back(() => {
    seam(e, 'M4 -9V233');
    pulls(e, [[104, 98, -70, 26, 8, 13], [12, 150, 84, -20, 8, 13], [100, 168, -60, 18, 7, 12]]);
    patch(e, [[24, 48], [78, 40], [84, 88], [30, 94]], 0.6);
  });
  e.front(() => {
    e.soft('M62 74m-34 0a34 20 0 1 0 68 0a34 20 0 1 0 -68 0', 1, { blur: 28, alpha: 0.4 });
    seam(e, run([[84, 6], [104, 60], [92, 120], [84, 233]]));
    pulls(e, [[96, 64, -56, 38, 8, 13], [16, 146, 66, -20, 7, 13], [84, 150, -58, 26, 7, 12]]);
  });
  // Open at the neck, with rough lacing, and darker hide underneath.
  e.fill('M204 -9H246L230 122H220Z', lit(0.26, 0.36, 0.3, 0, 120), 'accent');
  e.halves(224, () => {
    e.soft('M20 -9L4 124', 0, { width: 8, blur: 9, alpha: 0.9 });
    e.line('M22 -9L5 124', 0.9, 4, 0.7);
  });
  const lace = several(6, (i) => {
    const w = 24 - i * 2.6;
    return `M${224 - w} ${10 + i * 18}l${2 * w} 12M${224 + w} ${8 + i * 18}l${-2 * w} 18`;
  });
  e.line(lace, 0.03, 6.5, 0.9);
  e.line(lace, 0.74, 3.6, 1, 'accent');
  patch(e, [[266, 96], [318, 88], [326, 142], [272, 148]], 0.66);
  patch(e, [[132, 128], [176, 134], [170, 176], [128, 168]], 0.5);
  patch(e, [[140, 44], [170, 40], [174, 74], [146, 78]], 0.7);
  border(e, 'M-9 5H457', 9, { kind: 'accent', tone: 0.5 });
  e.stitches('M-9 14H457', 0.84);
});
// Wool or hide wound about with strips of cloth below the knee, for legs. The strips take the second dye.
rich('windings', 200, 288, (e) => {
  grained(e, 'leather', 'lining');
  e.wash('base', 0.52, 0.6, 0.54, 0.44);
  scuffs(e, 57, 20, 0, 130);
  pulls(e, [
    [14, 8, 26, 70, -8, 13], [150, 4, -20, 74, 8, 14], [0, 88, 84, 18, 8, 13], [196, 86, -80, 24, 8, 14],
  ]);
  seam(e, 'M100 -9V130');
  patch(e, [[22, 60], [70, 54], [76, 104], [26, 110]], 0.6);
  for (let i = 0; i < 9; i++) {
    const y = 134 + i * 18,
      strip = `M-9 ${y + 10}L70 ${y - 2}L209 ${y + 14}V${y + 34}L70 ${y + 18}L-9 ${y + 30}Z`;
    e.soft(strip, 0, { blur: 8, alpha: 0.7, dy: -2 });
    e.fill(strip, lit(0.76, 0.6, 0.4, y, y + 30), 'accent');
    e.line(`M-9 ${y + 10}L70 ${y - 2}L209 ${y + 14}`, 0.04, 2, 0.8);
    e.within([0, 2.4], () => e.line(`M-9 ${y + 10}L70 ${y - 2}L209 ${y + 14}`, 0.92, 1.8, 0.6));
    e.soft(`M${20 + 30 * (i % 3)} ${y + 6}l24 10M${120 + 20 * (i % 2)} ${y + 8}l30 12`, 0, {
      width: 3, blur: 4, alpha: 0.6,
    });
  }
});
// A rag on a belt, worn thin at the end. Four strokes of a claw are daubed on it in the second dye.
rich('warrag', 144, 288, (e) => {
  grained(e, 'cloth', 'lining');
  e.wash('base', 0.44, 0.62, 0.58, 0.44);
  falls(e, [[22, -9, 297, 6, 20], [58, -9, 297, -8, 22], [98, -9, 297, 8, 22], [128, -9, 297, -4, 16]]);
  for (const [x, y, w] of [[38, 84, 11], [62, 70, 13], [87, 74, 13], [110, 92, 11]]) {
    const claw = `M${x} ${y}Q${x + w} ${y + 50} ${x - 8} ${y + 116 - w}Q${x - w * 0.8} ${y + 50} ${x} ${y}Z`;
    e.fill(claw, lit(0.8, 0.7, 0.5, y, y + 110), 'accent');
    e.line(claw, 0.12, 1.4, 0.5);
  }
  falls(e, [[40, 60, 220, -6, 14, 0.5], [84, 60, 220, 6, 14, 0.5]]);
  e.soft('M-9 252H153V297H-9Z', 0, { blur: 34, alpha: 0.75 });
  const at = chance(61);
  const threads = several(26, (i) => `M${144 * at(i)} ${220 + 40 * at(i + 9)}l${6 * at(i + 5) - 3} 70`);
  e.line(threads, 0.05, 2, 0.6);
  e.within([1.5, 0], () => e.line(threads, 0.86, 1.1, 0.6));
  for (const x of [3, 141]) {
    e.line(`M${x} -9V297`, 0.86, 3, 0.4);
    e.stitches(`M${x + (x < 9 ? 6 : -6)} -9V297`, 0.8);
  }
});
// A cloak that has slept in ditches: mended, faded toward the ground and frayed.
rich('tatters', 320, 320, (e) => {
  grained(e, 'cloth', 'lining');
  e.wash('base', 0.46, 0.6, 0.6, 0.5, 0.36);
  falls(e, [
    [22, 6, 329, 6, 26], [64, 10, 329, -8, 28], [112, 4, 329, 8, 26], [160, 10, 329, -6, 30],
    [210, 4, 329, 8, 26], [256, 10, 329, -8, 28], [300, 6, 329, 4, 22],
  ]);
  patch(e, [[70, 150], [124, 142], [130, 200], [78, 206]], 0.6);
  patch(e, [[206, 214], [252, 220], [246, 262], [202, 256]], 0.5);
  e.soft('M-9 286H329V329H-9Z', 0, { blur: 40, alpha: 0.75 });
  const at = chance(67);
  const threads = several(50, (i) => `M${320 * at(i)} ${250 + 44 * at(i + 9)}l${8 * at(i + 5) - 4} 80`);
  e.line(threads, 0.05, 2.2, 0.55);
  e.within([1.6, 0], () => e.line(threads, 0.86, 1.1, 0.55));
  e.line('M-9 4H329', 0.86, 5, 0.5);
  e.stitches('M-9 12H329', 0.8);
});
// Signs of the cult, one of them to every length of border: an eye in a triangle, a sickle moon, a thorn.
const signs = [
  'M-13 9L0 -13L13 9ZM-6 3Q0 -4 6 3Q0 8 -6 3Z',
  'M7 -11A12 12 0 1 0 7 11A9.4 9.4 0 1 1 7 -11Z',
  'M0 -13L5 0L0 13L-5 0ZM-11 -5L-5 0L-11 5M11 -5L5 0L11 5',
];
// A dark band of the second dye between two metal braids, with signs along it.
const script = (e, y, high, step) => {
  e.fill(
    `M-9 ${y}H${e.w + 9}V${y + high}H-9Z`,
    { stops: [[0, 0.5], [1, 0.34]], y0: y, y1: y + high },
    'accent',
  );
  for (let x = step / 2, i = 0; x < e.w; x += step, i++)
    e.within([x, y + high / 2, high / 38], () => thread(e, signs[i % 3]));
  for (const at of [y, y + high]) border(e, `M-9 ${at}H${e.w + 9}`, 6);
};
rich('vestment', ...trunkSize, (e) => {
  grained(e, 'cloth', 'lining', 'edge');
  e.wash('base', 0.66, 0.6, 0.5, 0.4);
  e.back(() => falls(e, [[24, 70, 240, 4, 18], [58, 20, 240, -8, 20], [100, 60, 240, -20, 18]]));
  e.front(() => {
    falls(e, [[72, 120, 240, -14, 18], [98, 60, 240, -22, 20]]);
    pulls(e, [[106, 50, -48, 32, 7, 13]]);
    e.soft('M66 76m-34 0a34 20 0 1 0 68 0a34 20 0 1 0 -68 0', 1, { blur: 28, alpha: 0.35 });
    // One side is folded over the other, with a broad dark edge.
    const edge = [[60, -9], [54, 40], [34, 100], [14, 160], [6, 233]];
    e.fill(`${edge.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join('')}L-2 233V-9Z`, 0.42, 'accent');
    border(e, run(edge), 7);
  });
  e.within([224, 0], () => {
    for (const [i, y] of [[0, 34], [1, 74], [2, 112]]) e.within(
      [0, y, 1.25 - i * 0.16],
      () => thread(e, signs[i]),
    );
  });
  border(e, 'M-9 5H457', 9);
});
rich('habit', 512, 288, (e) => {
  grained(e, 'cloth', 'lining', 'edge');
  e.wash('base', 0.46, 0.6, 0.6, 0.5);
  falls(
    e,
    Array.from({ length: 14 }, (_, i) => {
      const x = 12 + i * 36;
      return [x, [-20, 40, -20, 12][i % 4], 300, (x - 256) * 0.05, 20 + 5 * (i % 3), 1];
    }),
    0.8,
  );
  script(e, 206, 40, 50);
  for (let x = 12, i = 0; x < 512; x += 36, i++)
    e.soft(`M${x + (x - 256) * 0.05} 200V250`, 0, { width: 7, blur: 10, alpha: 0.5 });
  // Mud and fraying below the border.
  e.soft('M-9 268H521V297H-9Z', 0, { blur: 26, alpha: 0.8 });
  const at = chance(71);
  e.line(several(60, (i) => `M${512 * at(i)} ${256 + 14 * at(i + 9)}l${6 * at(i + 5) - 3} 40`), 0.05, 2, 0.5);
});
rich('scroll', 128, 352, (e) => {
  grained(e, 'lining', 'edge');
  e.wash('accent', 0.4, 0.56, 0.52, 0.42);
  e.folds([[38, -6, 330, 6, 20, 0.7], [92, -6, 330, -6, 20, 0.7]]);
  e.within([64, 74, 2.5], () => thread(e, signs[0], 2));
  for (let i = 0; i < 5; i++) e.within([64, 148 + i * 36, 1.15], () => thread(e, signs[(i + 1) % 3], 2.6));
  for (const x of [8, 120]) border(e, `M${x} -9V361`, 11);
  border(e, 'M-9 344H137', 11);
});
rich('drape', 160, 224, (e) => {
  grained(e, 'cloth', 'lining', 'edge');
  e.wash('base', 0.6, 0.62, 0.54, 0.44);
  falls(e, [[20, -9, 190, 8, 20], [58, -9, 190, -8, 22], [98, -9, 190, 8, 22], [138, -9, 190, -6, 18]]);
  pulls(e, [[0, 62, 76, 24, 9, 14], [160, 58, -72, 30, 8, 14], [16, 112, 88, -12, 8, 13]]);
  script(e, 176, 36, 40);
});

// ——— What enemies fight with ———
// The head of an axe, its edge to the left. It has cut more stone than wood.
rich('axehead', 160, 160, (e) => {
  grained(e, 'iron');
  e.wash('base', 0.66, 0.56, 0.42);
  beaten(e, 61, 9);
  const bevel = 'M66 22Q30 74 62 120';
  e.fill('M66 22Q30 74 62 120L30 160H-9V-9H50Z', lit(0.9, 0.8, 0.66, 0, 160));
  e.soft(bevel, 0, { width: 9, blur: 10, alpha: 0.8, dy: 0 });
  engrave(e, bevel, 2.8, 0.95);
  engrave(
    e,
    several(9, (i) => `M${8 + 5 * (i % 3)} ${30 + i * 12}l${16 + 6 * (i % 2)} ${i % 2 ? 6 : -5}`),
    1.4,
    0.5,
  );
  e.line('M44 6L22 22L10 48L4 80L8 116L22 150', 0.98, 5, 0.9);
  // The socket, held by a wedge and two rivets.
  e.slab('M108 40H152V112H108Q100 76 108 40Z', lit(0.72, 0.56, 0.4, 40, 112), { drop: 1, kind: 'trim' });
  rivets(e, [[120, 54], [120, 98], [140, 54], [140, 98]], 4.4);
  e.soft('M84 76m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 0, { blur: 5, alpha: 0.9 });
  e.fill('M84 76m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', 0.02);
  scuffs(e, 71, 20);
});
// A broad chopping sword, point up and its edge to the right.
rich('falchion', 96, 320, (e) => {
  grained(e, 'iron');
  e.fill('M-9 -9H105V329H-9Z', lit(0.7, 0.6, 0.44, 0, 320));
  beaten(e, 83, 12);
  const bevel = 'M42 12Q62 60 56 130T54 262';
  e.fill('M42 12Q62 60 56 130T54 262H105V-9H42Z', lit(0.94, 0.86, 0.72, 0, 260));
  engrave(e, bevel, 2.6, 0.95);
  // A groove down the back, and signs scratched beside it.
  engrave(e, 'M38 70V230', 5, 0.7);
  engrave(e, several(5, (i) => `M45 ${96 + i * 26}l7 6l-7 6`), 1.8, 0.8);
  e.line('M72 26L76 70L70 110L74 118L68 170L70 178L64 256', 0.98, 5, 0.9);
  scuffs(e, 91, 26, 0, 260);
  e.fill('M-9 262H105V329H-9Z', lit(0.66, 0.5, 0.32, 262, 320), 'trim');
  engrave(e, 'M-9 264H105', 3, 1);
});
// Weathered wood, wound with strips of hide where the hands go.
rich('haft', 96, 288, (e) => {
  grained(e, 'leather');
  e.wash('base', 0.4, 0.4);
  for (let x = 5; x < 96; x += 11) {
    const d = `M${x} -9Q${x + 5} 90 ${x - 3} 160T${x + 2} 297`;
    engrave(e, d, 1.8, 0.7);
    e.soft(d, 1, { width: 4, blur: 5, alpha: 0.3 });
  }
  for (const [y0, n] of [[24, 4], [128, 7]])
    for (let i = 0; i < n; i++)
      e.slab(`M-9 ${y0 + i * 13}l114 -9v14l-114 9Z`, 0.56 - 0.03 * (i % 3), { drop: 0.9, kind: 'accent' });
});
// Planks of a round shield under a coat of paint that has mostly gone.
rich('roundel', 224, 224, (e) => {
  grained(e, 'leather', 'lining');
  e.wash('base', 0.62, 0.52, 0.42);
  e.fill('M-9 -9H112V233H-9Z', lit(0.62, 0.52, 0.4, 0, 224), 'accent');
  e.fill('M112 -9L156 60L132 112L164 170L112 233Z', lit(0.62, 0.52, 0.4, 0, 224), 'accent');
  for (let x = 28; x < 224; x += 28) {
    e.soft(`M${x} -9V233`, 0, { width: 9, blur: 8, alpha: 0.9 });
    engrave(e, `M${x} -9V233`, 3, 1);
  }
  const at = chance(41);
  engrave(e, several(34, (i) => `M${224 * at(i)} ${224 * at(i + 50)}v${14 + 34 * at(i + 9)}`), 1.4, 0.55);
  // Three cuts right through the paint.
  for (const x of [66, 84, 102]) {
    e.fill(`M${x} 52L${x + 34} 168L${x + 6} 116Z`, 0.86);
    e.line(`M${x} 52L${x + 34} 168`, 0.03, 2.4, 0.9);
  }
  scuffs(e, 101, 30);
  const rim = 'M112 112m-103 0a103 103 0 1 0 206 0a103 103 0 1 0 -206 0';
  e.soft(rim, 0, { width: 26, blur: 16, alpha: 0.9 });
  border(e, rim, 13);
  const round = Array.from({ length: 12 }, (_, i) => (i * PI) / 6);
  rivets(e, round.map((turn) => [112 + 103 * cos(turn), 112 + 103 * sin(turn)]), 4.6);
});
// Old ice, its root at the top: deep below, clouded, and white along every crack.
rich('ice', 96, 192, (e) => {
  e.wash('base', 0.34, 0.46, 0.6, 0.78, 0.98);
  e.fill('M48 -9V201H105V-9Z', { stops: [[0, 0.22], [0.6, 0.44], [1, 0.8]], y0: 0, y1: 192 });
  for (
    const [d, a] of [['M10 0L22 70L8 130', 0.7], ['M70 20L60 90L84 150', 0.6], ['M30 60L44 120L30 180', 0.7]]
  ) {
    e.soft(d, 1, { width: 9, blur: 12, alpha: 0.5 });
    e.line(d, 1, 2, a);
  }
  e.line('M48 -9V201', 1, 4, 0.9);
  e.soft('M48 -9V201', 1, { width: 12, blur: 12, alpha: 0.4 });
});
