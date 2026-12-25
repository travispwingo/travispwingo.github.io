// The coat of the elf on the menu, piece by piece as it lies on the sheet. leafweave.js cuts it to the body.
import { run } from './brushwork.js';
import { folio } from './forge.js';
import { lit } from './garments.js';
import { look } from './rulers.js';

const { sin, cos, PI, abs, min, max } = Math;
const { rich } = folio('elf');

// ——— Paint ———

// ——— The heroine of the menu, unwrapped from the painting ———
// Points are in pixels of the picture. What it does not show is painted by hand with its own colours.
const lerp = (a, b, t) => a + (b - a) * t;
const around = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
const swatches = {
  // Fine cloth, clean enough to be dyed white.
  linen: ['base', 'green', [645, 690, 30, 42], { force: 0.25 }],
  cloth: ['base', 'green', [645, 690, 30, 42]],
  leaf: ['base', 'green', [744, 164, 18, 8], { force: 0.5 }],
  gold: ['trim', 'gold', [655, 400, 5, 150], { force: 0.5 }],
  // Smooth gold, for whatever is wide enough to look like wood otherwise.
  sheen: ['trim', 'gold', [655, 400, 5, 150], { force: 0.25 }],
  hide: ['base', 'hide', [735, 695, 14, 30], { force: 0.6 }],
  // From her own knee, because to look at another hero takes far longer.
  steel: ['base', 'steel', [582, 566, 9, 20], { force: 0.3 }],
};
const grained = (e, ...names) => {
  for (const name of names) e.grain(...swatches[name]);
};
// A smooth line through points, as text, so that a shape can be closed behind it.
const sweep = (points) => {
  const at = (i) => points[min(points.length - 1, max(0, i))];
  return points.slice(1).reduce((path, [x, y], i) => {
    const [a, b, d] = [at(i - 1), at(i), at(i + 2)];
    return `${path}C${b[0] + (x - a[0]) / 6} ${b[1] + (y - a[1]) / 6} ` +
      `${x - (d[0] - b[0]) / 6} ${y - (d[1] - b[1]) / 6} ${x} ${y}`;
  }, `M${points[0].join(' ')}`);
};
// A leaf of gold thread that points `turn` degrees from straight up.
const spray = (e, x, y, long, turn) =>
  e.within([x, y, long / 40, long / 40, (turn * PI) / 180], () => {
    const leaf = 'M0 2Q-11 -6 -12 -17L-7 -18Q-10 -26 0 -40Q10 -26 7 -18L12 -17Q11 -6 0 2Z';
    e.soft(leaf, 0, { blur: 6, alpha: 0.6, dy: 2 });
    e.fill(leaf, lit(0.74, 0.6, 0.42, -40, 0), 'trim');
    e.line('M0 -2V-32M0 -10L-7 -16M0 -10L7 -16', 0.12, 1.8, 0.6);
    e.line('M-10 -16Q-9 -8 -2 -1M-6 -20Q-7 -28 0 -38', 0.98, 1.5, 0.75);
  });
// A stem of thread along points of the cell, with leaves to both sides and one at its end.
const vine = (e, points, size, side = 1) => {
  const way = run(points),
    turn = ([x, y], [X, Y]) => (Math.atan2(X - x, y - Y) * 180) / PI;
  e.soft(way, 0, { width: 6, blur: 5, alpha: 0.5, dy: 2 });
  e.line(way, 0.56, size * 0.13, 1, 'trim');
  e.within([-0.8, -0.8], () => e.line(way, 0.95, size * 0.04, 0.8));
  points.slice(1, -1).forEach((at, i) => {
    const [before, after] = [points[i], points[i + 2]],
      k = i % 2 ? side : -side;
    spray(e, ...at, size * (0.8 + 0.2 * (i % 2)), turn(before, after) + 48 * k);
    const [x, y] = at.map((n, c) => (n + before[c]) / 2);
    spray(e, x, y, size * 0.6, turn(before, at) - 56 * k);
  });
  spray(e, ...points.at(-1), size, turn(...points.slice(-2)));
};
// A long leaf with a gilded edge and rib, `w` wide and `h` tall from its root at (x, y). It points down where
// `h` is negative.
const bough = (e, x, y, w, h, lean = 0) => {
  const leaf =
    `M${x} ${y}Q${x - w * 0.9} ${y - h * 0.35} ${x + lean} ${y - h}` +
    `Q${x + w * 0.9} ${y - h * 0.45} ${x} ${y}Z`;
  e.slab(leaf, lit(0.7, 0.52, 0.34, min(y - h, y), max(y - h, y)), { drop: 0.7, rim: 0.9, width: 2 });
  e.clip(leaf, () => {
    for (let i = 1; i < 7; i++) {
      const at = y - (h * i) / 7,
        mid = x + (lean * i) / 7,
        dy = -Math.sign(h) * 14;
      for (const k of [-1, 1]) {
        e.line(
          `M${mid} ${at}Q${mid + k * w * 0.3} ${at + dy} ${mid + k * w * 0.6} ${at + dy * 2}`,
          0.1,
          2,
          0.5,
        );
        e.line(
          `M${mid} ${at + 2}Q${mid + k * w * 0.3} ${at + dy + 2} ${mid + k * w * 0.6} ${at + dy * 2 + 2}`,
          0.88,
          1.4,
          0.4,
        );
      }
    }
  });
  e.line(leaf, 0.05, 6, 0.9);
  e.line(leaf, 0.56, 4, 1, 'trim');
  e.within([-0.8, -1], () => e.line(leaf, 0.95, 1.4, 0.8));
  e.line(`M${x} ${y}Q${x + lean * 0.2} ${y - h * 0.5} ${x + lean} ${y - h * 0.92}`, 0.62, 2.6, 1, 'trim');
};
// The thin inner line along a border. It is the one thing in a cell that tells how fine a piece is.
const inlay = (e, d, width = 2.4) => {
  e.line(d, 0.03, width + 2.6, 0.9);
  e.line(d, 0.6, width, 1, 'accent');
  e.within([-0.5, -0.7], () => e.line(d, 0.95, width * 0.4, 0.8));
};
// Leaves woven into the cloth itself, in staggered rows between the borders. Only the light picks them out.
const damask = (e, [x0, y0, x1, y1], step = 40) => {
  const leaf = 'M0 14Q-10 4 -7 -6Q-4 -14 0 -20Q4 -14 7 -6Q10 4 0 14Z';
  for (let row = 0, y = y0; y < y1; y += step * 0.62, row++)
    for (let x = x0 + (row % 2) * step * 0.5; x < x1; x += step)
      for (const [turn, size] of [[0, 1], [-0.95, 0.72], [0.95, 0.72]])
        e.within([x + 8 * sin(turn), y - 4 * abs(turn), (size * step) / 52, undefined, turn], () => {
          e.soft(leaf, 0, { blur: 3, alpha: 0.26, dy: 1.5 });
          e.soft(leaf, 0.95, { blur: 2, alpha: 0.24 });
          e.line('M0 12V-14', 0.08, 1.4, 0.24);
        });
};
// The signs of the two callings, `r` across.
const star = (e, x, y, r) =>
  e.within([x, y, r / 40, r / 40], () => {
    e.line('M0 0m-27 0a27 27 0 1 0 54 0a27 27 0 1 0 -54 0', 0.05, 7);
    e.line('M0 0m-27 0a27 27 0 1 0 54 0a27 27 0 1 0 -54 0', 0.6, 4, 1, 'trim');
    const rays = around(16)
      .slice(1)
      .map((t, i) => {
        const long = i % 2 ? 9 : i % 4 ? 24 : 40;
        return `${i ? 'L' : 'M'}${long * sin(2 * PI * t + PI / 8)} ${-long * cos(2 * PI * t + PI / 8)}`;
      })
      .join('');
    e.slab(rays + 'Z', lit(0.86, 0.66, 0.46, -40, 40), { kind: 'trim', rim: 1, width: 1.6 });
    e.line('M0 -36V36M-36 0H36', 0.98, 1.6, 0.8);
  });
const sun = (e, x, y, r) =>
  e.within([x, y, r / 40, r / 40], () => {
    for (let i = 0; i < 16; i++)
      e.within([0, 0, 1, 1, (i * PI) / 8], () => {
        const ray = i % 2 ? 'M-5 -17Q-7 -26 2 -33Q7 -24 5 -17Z' : 'M-6 -17L0 -41L6 -17Z';
        e.slab(ray, lit(0.8, 0.6, 0.46, -40, -16), { kind: 'trim', rim: 1, width: 1.4 });
      });
    const disc = 'M0 0m-18 0a18 18 0 1 0 36 0a18 18 0 1 0 -36 0';
    e.slab(disc, lit(0.96, 0.74, 0.5, -18, 18), { kind: 'trim', rim: 1, width: 2 });
    e.line('M0 0m-12 0a12 12 0 1 0 24 0a12 12 0 1 0 -24 0', 0.16, 1.8, 0.8);
  });

// How far down the trunk her neckline lies, from the front (0) around to the spine (1): two cups that meet in
// a point.
const neckline = [
  [0, 0.25],
  [0.05, 0.225],
  [0.11, 0.196],
  [0.18, 0.186],
  [0.25, 0.194],
  [0.33, 0.222],
  [0.5, 0.25],
  [0.7, 0.215],
  [1, 0.2],
];
const onNeck = (u) => look(neckline, abs(u - 0.5) * 2)[0];
// Bodices, robes and cloaks are painted from the middle of the front, or of the back, around to the other
// side and are worn twice, once turned over.
//
// The bodice, from a little above the neckline down to the crotch. `bodiceAt` turns heights on the trunk into
// heights in this cell.
const bodiceAt = (v) => (v - 0.12) / 0.88;
rich('leaf-bodice', 240, 320, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.44, 0.42, 0.42, 0.42, 0.46);
  // The flanks are sewn from leaves, and the back is laced between two gilded ribs.
  bough(e, 172, 200, 42, 150, -6);
  bough(e, 136, 218, 36, 118, 10);
  bough(e, 176, 316, 46, 150, -4);
  bough(e, 134, 326, 40, 130, 4);
  e.fill('M212 -9H249V330H212Z', 0.2);
  for (let y = 30; y < 300; y += 26) {
    e.line(`M246 ${y + 18}L208 ${y}M246 ${y}L208 ${y + 18}`, 0.03, 6, 0.8);
    e.line(`M246 ${y + 17}L208 ${y - 1}M246 ${y - 1}L208 ${y + 17}`, 0.66, 3, 1, 'trim');
  }
  e.band(run([[204, -6], [212, 110], [210, 200], [194, 330]]), 9);
  // Cups of polished green, with a bright window in each and leaves of light that follow the swell.
  const cup = sweep([
    [0, 60], [30, 40], [66, 34], [104, 48], [128, 62], [106, 80], [84, 94], [62, 99], [30, 90], [6, 74],
  ]);
  e.fill(cup + 'Z', lit(0.7, 0.58, 0.34, 34, 98));
  e.clip(cup + 'Z', () => {
    e.soft('M66 32m-34 0a34 20 0 1 0 68 0a34 20 0 1 0 -68 0', 0.9, { blur: 22, alpha: 0.45 });
    e.soft('M20 92Q64 112 112 84', 0, { width: 20, blur: 18, alpha: 0.8 });
    for (const [x, y] of [[30, 38], [50, 34], [72, 34], [96, 40]]) {
      const line = `M62 100Q${lerp(62, x, 0.5) + (x - 62) * 0.4} ${lerp(100, y, 0.5)} ${x} ${y}`;
      e.soft(line, 0, { width: 3, blur: 5, alpha: 0.5 });
      e.line(line, 0.9, 1.3, 0.4);
    }
    e.soft('M46 52Q54 44 66 46Q62 56 50 60Z', 1, { blur: 5, alpha: 0.95 });
    e.soft('M104 58Q112 66 104 78', 1, { width: 4, blur: 5, alpha: 0.6 });
    e.stain('M96 40Q124 62 92 92L112 96L134 60Z', 'gold', { blur: 12, alpha: 0.5 });
  });
  // The front is one long leaf from the breastbone to the belt, veined with thread.
  const front = sweep([
    [0, 118], [34, 104], [50, 128], [46, 168], [47, 206], [56, 250], [48, 330],
  ]) + 'H-9V118Z';
  e.slab(front, lit(0.84, 0.68, 0.54, 110, 300), { drop: 0.5, rim: 0.5 });
  e.clip(front, () => {
    e.soft('M22 120Q30 190 18 300', 1, { width: 14, blur: 20, alpha: 0.35 });
    for (let i = 0; i < 6; i++) {
      const y = 158 + i * 30,
        vein = `M0 ${y}Q20 ${y - 14} 52 ${y - 46}`;
      e.soft(vein, 0, { width: 5, blur: 7, alpha: 0.55 });
      e.line(vein, 0.05, 3, 0.55);
      e.within([0, -1.2], () => e.line(vein, 0.66, 1.7, 1, i % 2 ? 'base' : 'trim'));
    }
  });
  e.line('M0 130V330', 0.05, 5, 0.8);
  e.line('M0 130V330', 0.7, 2.8, 1, 'trim');
  // A second panel to its side: a dark leaf that curls around the ribs.
  const side = sweep([
    [60, 116], [96, 98], [122, 112], [112, 150], [100, 190], [84, 214], [64, 200], [56, 160],
  ]);
  e.slab(side + 'Z', lit(0.72, 0.56, 0.44, 100, 214), { drop: 0.7, rim: 0.7 });
  e.clip(side + 'Z', () => {
    for (const [x, y] of [[118, 112], [116, 138], [110, 162], [102, 186]]) {
      e.line(`M62 ${y + 44}Q80 ${y + 26} ${x} ${y}`, 0.04, 3, 0.65);
      e.line(`M62 ${y + 42}Q80 ${y + 24} ${x} ${y - 2}`, 0.95, 1.4, 0.5);
    }
  });
  e.band(run([[124, 108], [112, 150], [100, 190], [84, 216], [70, 236]]), 5);
  const hip = sweep([[62, 222], [84, 226], [104, 206], [122, 232], [112, 280], [96, 330]]) + 'H50Z';
  e.slab(hip, lit(0.66, 0.5, 0.36, 210, 330), { drop: 0.7, rim: 0.8 });
  e.band(run([[62, 222], [84, 226], [104, 206], [122, 232], [112, 280], [96, 330]]), 5);
  e.band('M2 128Q20 122 36 104', 5);
  e.band(run([[65, 94], [48, 118], [46, 150], [50, 196], [60, 244], [50, 330]]), 9);
  inlay(e, run([[55, 122], [54, 152], [58, 194], [68, 244], [58, 330]]));
  e.band(run([[130, 58], [106, 74], [84, 90], [62, 95], [36, 84], [16, 76], [0, 134]]), 11);
  e.band(run(around(16).map((t) => [240 * t, 320 * bodiceAt(look(neckline, t)[0]) + 5])), 11);
  inlay(e, run(around(16).map((t) => [240 * t, 320 * bodiceAt(look(neckline, t)[0]) + 15])), 2);
});
// A closed coat of leaves for whoever shows no skin: a breastplate of green enamel over lames of steel. It
// runs from the neck to the crotch.
rich('leaf-coat', 240, 320, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.4, 0.36, 0.4, 0.44);
  // Lames cross the belly, each under the one above, and run out over the flanks.
  for (let i = 4; i >= 0; i--) {
    const y = 146 + i * 38,
      edge = `M-9 ${y + 34}L0 ${y + 30}Q34 ${y + 6} ${78 + 4 * i} ${y - 10}`;
    e.slab(`${edge}V${y - 64}H-9Z`, lit(0.36, 0.56, 0.82, y - 26, y + 32), { drop: 0.9, rim: 0.98 });
    e.stain(`${edge}V${y - 30}L0 ${y - 4}H-9Z`, 'steel', { blur: 2, alpha: 1 });
    e.soft(`M14 ${y + 8}L58 ${y - 14}`, 1, { width: 9, blur: 10, alpha: 0.6 });
    e.band(edge, 7);
  }
  // Leaves overlap down the flanks and the back.
  for (const [x, y, h] of [
    [138, 150, 130],
    [208, 130, 120],
    [172, 176, 140],
    [122, 238, 140],
    [214, 226, 130],
    [166, 276, 140],
    [116, 330, 130],
    [214, 330, 130],
  ])
    bough(e, x, y - h, 50, -h, x > 160 ? 4 : -6);
  // The breastplate is one broad leaf to either side, polished along its swell.
  const breast = 'M-9 144L0 136Q52 130 92 100Q124 66 106 -9H-9Z';
  e.slab(breast, lit(0.74, 0.58, 0.36, 0, 134), { drop: 0.95, rim: 0.95 });
  e.clip(breast, () => {
    e.soft('M40 30Q74 50 62 84', 1, { width: 22, blur: 24, alpha: 0.75 });
    e.soft('M104 0Q116 60 84 96', 0, { width: 12, blur: 14, alpha: 0.7 });
    for (const [x, y] of [[100, 2], [98, 34], [80, 70]]) {
      const vein = (o) => `M4 ${122 + o}Q${x * 0.4} ${lerp(122, y, 0.4) + o} ${x} ${y + o}`;
      e.soft(vein(-3), 0, { width: 5, blur: 7, alpha: 0.6 });
      e.line(vein(0), 0.05, 3, 0.7);
      e.line(vein(2), 0.96, 1.6, 0.7);
    }
  });
  vine(e, [[12, 108], [34, 88], [42, 58], [68, 38], [72, 16]], 30);
  inlay(e, 'M-9 128L0 121Q46 116 82 90Q110 60 94 -9', 2.4);
  e.band('M-9 144L0 136Q52 130 92 100Q124 66 106 -9', 12);
  e.band('M-6 5H246', 10);
});
// The upper half of a robe: one side crosses over the other, and the edge that shows is sewn with vines.
rich('leaf-vest', 240, 304, (e) => {
  grained(e, 'linen', 'gold');
  e.grain('accent', 'green', swatches.cloth[2]);
  e.wash('base', 0.7, 0.62, 0.54, 0.5);
  e.folds([
    [120, -10, 314, -30, 28, 0.8],
    [160, -10, 314, -16, 30, 0.8],
    [204, -10, 314, -4, 30, 0.8],
    [76, 60, 314, -34, 24, 0.7],
  ]);
  damask(e, [100, 40, 250, 300], 38);
  // Between the lapels lies a second layer of cloth, buttoned down the middle.
  e.fill('M-9 -9H70Q46 90 0 170H-9Z', lit(0.42, 0.62, 0.36, 0, 160), 'accent');
  for (let y = 26; y < 140; y += 26) spray(e, 0, y + 12, 24, 0);
  const lapel = 'M70 -9Q46 90 -9 176V220Q80 130 112 -9Z';
  e.soft(lapel, 0, { blur: 14, alpha: 0.8, dy: 5 });
  e.fill(lapel, 0.5);
  vine(e, [[14, 180], [46, 142], [64, 100], [82, 58], [88, 14]], 34);
  e.band('M70 -9Q46 90 -9 176', 9);
  e.band('M112 -9Q80 130 -9 220', 8);
  // Embroidered leaves over the hips and the shoulder blades.
  vine(e, [[36, 300], [64, 262], [70, 220], [98, 188]], 32);
  vine(e, [[232, 40], [206, 74], [186, 58], [160, 88]], 36);
  vine(e, [[236, 230], [210, 200], [214, 164], [190, 134]], 32);
  e.band('M-6 5H246', 10);
});

// Emeralds and their gilded seats: at the throat, on the breast and on the belly. `points` is the outline and
// `share` how much of it the stone fills. Every side of the frame and of the stone turns to the light alone.
const setting = (e, points, share, stone = true) => {
  const n = points.length,
    [cx, cy] = [e.w / 2, e.h / 2],
    at = (k) => points.map(([x, y]) => [lerp(cx, x, k), lerp(cy, y, k)]),
    ring = (k) => `M${at(k).map((p) => p.join(' ')).join('L')}Z`;
  const facet = (i, from, to, tone, kind) => {
    const [a, b, c, d] = [at(to)[i], at(to)[(i + 1) % n], at(from)[(i + 1) % n], at(from)[i]];
    e.fill(`M${a.join(' ')}L${b.join(' ')}L${c.join(' ')}L${d.join(' ')}Z`, tone, kind);
  };
  // Lit from above and from the left.
  const light = (i) => {
    const [[x, y], [X, Y]] = [points[i], points[(i + 1) % n]];
    return 0.5 - 0.36 * ((Y + y - 2 * cy) / e.h) - 0.2 * ((X + x - 2 * cx) / e.w);
  };
  grained(e, 'gold');
  e.wash('trim', 0.4);
  points.forEach((_, i) => facet(i, share, 1.4, 0.16 + 0.8 * light(i), 'trim'));
  e.line(ring(1), 0.97, 3, 0.8);
  e.line(ring(lerp(share, 1, 0.45)), 0.05, 2.4, 0.7);
  e.line(ring(lerp(share, 1, 0.36)), 0.97, 2, 0.8);
  points.forEach(
    (_, i) => facet(i, 0, share, (stone ? 0.5 : 0.6) + 0.5 * (0.5 - light(i)), stone ? 'base' : 'trim'),
  );
  for (const [x, y] of at(share)) e.line(`M${cx} ${cy}L${x} ${y}`, 0.95, 1.8, 0.5);
  e.line(ring(share), 0.03, 4.5, 0.95);
};
rich('leaf-throat', 80, 88, (e) => setting(e, [[40, 0], [80, 44], [40, 88], [0, 44]], 0.62));
rich('leaf-drop', 96, 160, (e) =>
  setting(e, [[48, 0], [62, 40], [96, 50], [70, 78], [48, 160], [26, 78], [0, 50], [34, 40]], 0.6),
);
rich('leaf-diamond', 96, 88, (e) => setting(e, [[48, 0], [96, 44], [48, 88], [0, 44]], 0.6, false));
// A cut stone: light falls in from the upper left and gathers low on the right.
rich('leaf-gem', 64, 80, (e) => {
  const facet = (d, ...tones) => e.fill(d, lit(...tones, 0, 80));
  facet('M-9 -9H73V89H-9Z', 0.7, 0.55, 0.45);
  facet('M32 -6L-6 40H20L32 18Z', 1, 0.9, 0.78);
  facet('M32 -6L70 40H44L32 18Z', 0.74, 0.62, 0.52);
  facet('M-6 40H20L32 62V86Z', 0.55, 0.46, 0.34);
  facet('M70 40H44L32 62V86Z', 0.4, 0.66, 0.98);
  facet('M32 18L44 40L32 62L20 40Z', 0.9, 0.6, 0.86);
  e.line('M32 -4V18L20 40L32 62V84M32 18L44 40L32 62M-4 40H20M44 40H68', 1, 1.3, 0.6);
  e.soft('M20 24L31 8L27 36Z', 1, { blur: 3, alpha: 1 });
});
// A rose of beaten gold: three rings of petals, each lying under the next.
rich('leaf-rose', 128, 128, (e) => {
  grained(e, 'sheen');
  e.fill('M-9 -9H137V137H-9Z', 0.4, 'trim');
  for (const [n, r, wide, from] of [[5, 62, 1, 0], [5, 45, 0.86, 0.63], [4, 30, 0.8, 0.2]])
    for (let i = 0; i < n; i++)
      e.within([64, 64, r / 60, r / 60, from + (2 * PI * i) / n], () => {
        const w = 40 * wide,
          petal =
            `M0 4Q${-w * 1.1} -14 ${-w} -42Q${-w * 0.5} -62 0 -57` +
            `Q${w * 0.55} -62 ${w} -42Q${w * 1.1} -14 0 4Z`;
        e.slab(petal, lit(1, 0.82, 0.56, -60, 0), { kind: 'trim', drop: 0.8, rim: 1, width: 4 });
        e.line(`M0 -8Q-6 -30 -3 -46M-8 -10Q-20 -28 -18 -42M8 -10Q20 -28 17 -44`, 0.14, 2.4, 0.5);
      });
  e.fill('M64 64m-17 0a17 17 0 1 0 34 0a17 17 0 1 0 -34 0', 0.06);
});
// Round clasps with a star and a sun.
for (const [name, sign] of Object.entries({ star, sun }))
  rich('leaf-' + name, 112, 112, (e) => {
    grained(e, 'gold');
    e.wash('base', 0.3, 0.44);
    sign(e, 56, 56, 46);
    e.band('M56 56m-50 0a50 50 0 1 0 100 0a50 50 0 1 0 -100 0', 9);
  });
// A collar of leaves that part at the throat. The middle of the cell is in front.
// A throat, seen from the front, with the nape at both sides: shade under the jaw, the two cords that run to
// the pit between the collarbones, and light on them.
rich('leaf-neck', 160, 96, (e) => {
  e.grain('base', 'skin', [708, 262, 12, 12], { force: 0 });
  e.wash('base', 0.66, 0.86, 0.94, 0.96);
  e.halves(80, () => {
    e.soft('M58 -6Q46 50 6 88', 1, { width: 12, blur: 12, alpha: 0.6 });
    e.soft('M44 -6Q34 48 2 78', 0.35, { width: 8, blur: 12, alpha: 0.3 });
    e.soft('M84 -6H60Q66 40 84 50Z', 0.3, { blur: 20, alpha: 0.4 });
  });
  e.soft('M80 78V102', 0.35, { width: 14, blur: 12, alpha: 0.35 });
  e.stain('M-9 -9H169V105H-9Z', 'steel', { alpha: 0.3 });
});
rich('leaf-collar', 384, 80, (e) => {
  grained(e, 'gold');
  e.wash('base', 0.5, 0.42, 0.34);
  e.halves(192, () => {
    for (let x = 6; x < 200; x += 44) {
      e.within([x, 0], () => {
        const leaf = 'M-8 86Q-4 30 44 -8Q56 40 40 86Z';
        e.slab(leaf, lit(0.72, 0.5, 0.32, 0, 80), { drop: 0.7 });
        e.line('M14 86Q20 40 42 4', 0.12, 2, 0.7);
        e.line('M16 86Q22 40 43 6', 0.9, 1.4, 0.6);
        e.band('M-8 86Q-4 30 44 -8', 6);
      });
    }
  });
  e.band('M-6 74H390', 10);
  e.band('M-6 5H390', 8);
});

// One leaf of a shoulder, tip down. The mesh cuts its ragged edge, so the green runs to the sides of the cell
// and the gold is beaten along them, thin at the root and broad at the tip.
rich('leaf-petal', 112, 224, (e) => {
  grained(e, 'gold', 'leaf');
  e.fill('M-9 -9H121V233H-9Z', lit(0.06, 0.42, 0.6, 0, 200));
  e.halves(56, () => {
    // The blade swells between its veins and sinks along them.
    for (let y = -16; y < 200; y += 34) {
      const vein = (o) => `M0 ${y + o}Q22 ${y + 4 + o} 60 ${y + 42 + o}`;
      e.soft(vein(19), 1, { width: 12, blur: 12, alpha: 0.55 });
      e.soft(vein(-4), 0, { width: 6, blur: 8, alpha: 0.75 });
      e.line(vein(-2.2), 0.04, 2, 0.5);
      e.line(vein(0), 0.95, 1.6, 0.6);
    }
    // The beaten rim is nicked all the way down, and spreads until the whole tip is gold.
    const notches = [
        [52, -9], [51, 20], [48, 40], [51, 46], [47, 72], [50, 78], [45, 104], [49, 110], [42, 138],
        [45, 144], [34, 170], [36, 176], [18, 192], [0, 208],
      ],
      rim = `M${notches.map((p) => p.join(' ')).join('L')}V233H66V-9Z`;
    e.soft(rim, 0, { width: 6, blur: 9, alpha: 0.9 });
    e.fill(rim, lit(0.4, 0.56, 0.8, 0, 224), 'trim');
    e.line(rim, 0.03, 2.8, 0.9);
    e.within([1.6, 0.8], () => e.line(rim, 0.97, 1.8, 0.9));
    e.line('M54 -9V233', 0.98, 3, 0.7);
  });
  e.soft('M56 -6V210', 0, { width: 9, blur: 8, alpha: 0.75 });
  e.line('M56 -6V206', 0.7, 3.4, 1, 'trim');
  e.line('M55 -6V206', 0.98, 1.4, 0.85);
  e.fill('M56 204L50 233H62Z', 0.62, null);
  e.line('M56 204V233', 1, 2.4, 0.9);
});
// A plain gold leaf for spurs, crests and tips, with a ridge down the middle.
rich('leaf-gilt', 64, 160, (e) => {
  grained(e, 'sheen');
  e.fill('M-9 -9H32V169H-9Z', lit(0.62, 0.84, 0.96, 0, 160), 'trim');
  e.fill('M32 -9H73V169H32Z', lit(0.4, 0.54, 0.72, 0, 160), 'trim');
  for (const y of [34, 84, 128]) {
    e.soft(`M-9 ${y + 14}L32 ${y - 6}`, 1, { width: 8, blur: 9, alpha: 0.6 });
    e.soft(`M32 ${y - 2}L73 ${y + 18}`, 0, { width: 8, blur: 9, alpha: 0.4 });
  }
  e.halves(32, () => {
    e.line('M24 -6Q26 90 4 150', 0.12, 3, 0.7);
    e.line('M22 -6Q24 88 3 148', 1, 1.8, 0.8);
  });
  e.line('M33.4 -6V160', 0.08, 2.6, 0.8);
  e.line('M31 -6V160', 1, 2.8, 1);
});

// Vambraces: a pointed guard with gilded edges over leather bound around the arm, and a cuff at both ends.
// The guard runs from its front edge to the outer side of the arm, where a ridge climbs to its point.
rich('leaf-bracer', 144, 288, (e) => {
  grained(e, 'cloth', 'gold');
  e.wash('base', 0.6, 0.66, 0.5, 0.36);
  // A leaf is chased into the green, with its veins running up to the ridge.
  e.soft('M126 40V262', 1, { width: 22, blur: 26, alpha: 0.5 });
  for (let y = 60; y < 300; y += 34) {
    const vein = (o) => `M134 ${y + o}Q84 ${y + 8 + o} 22 ${y - 34 + o}`;
    e.soft(vein(-5), 0, { width: 6, blur: 9, alpha: 0.7 });
    e.line(vein(0), 0.04, 2.6, 0.7);
    e.line(vein(2), 0.92, 1.5, 0.55);
  }
  // Thorns of gold curl in from the edge, as on the painted ones.
  for (const [y, long, high] of [[96, 62, -30], [150, 76, 26], [206, 58, -26]]) {
    const thorn =
      `M8 ${y - 13}Q${long * 0.5} ${y - 8} ${long} ${y + high}` + `Q${long * 0.62} ${y + 12} 8 ${y + 15}Z`;
    e.slab(thorn, lit(0.86, 0.6, 0.42, y - 30, y + 30), { kind: 'trim', drop: 0.9, rim: 1, width: 2 });
  }
  inlay(e, 'M24 34V246H112', 2.2);
  e.band('M8 -6V294', 17);
  e.band('M-6 10H150', 20);
  e.band('M-6 276H150', 24);
  e.line('M-6 262H150', 0.96, 2, 0.8);
  e.fill('M126 -6H153V297H126Z', lit(0.94, 0.7, 0.5, 0, 288), 'trim');
  e.line('M125 -6V294', 0.04, 3.4, 0.9);
  e.line('M139 -6V294', 1, 3.4, 0.9);
  e.line('M131 -6V294', 0.2, 1.8, 0.5);
});

export { swatches, grained, spray, vine, bough, inlay, damask, star, sun, lerp, around, onNeck, bodiceAt };
