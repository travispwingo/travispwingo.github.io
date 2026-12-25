// The herbal: a second sheet of painted sprigs, for the plants that only grow outside the heart. It is
// painted with the same tools and the same light as the first (foliage.js), so that both woods pass for one
// hand.
import * as T from '../lib/three.module.min.js';
import { random } from '../realm.js';
import { canvasOf } from '../gallery.js';
import { fade, greens, leafStamp, stampAt, surfaceOf, tau, wash } from '../leafstamp.js';
import { foliageSheet, sheetSize } from '../foliage.js';
import { coverMaterial, leafMaterial } from '../leafpaint.js';
import { blades } from '../plantpaint.js';

const compact = globalThis.innerWidth < 760,
  cell = compact ? 256 : 512,
  columns = 4,
  side = cell * columns;
// [x, y, w, h] in cells of the sheet, measured from the top left.
export const sprig = {
  pine: [0, 0, 1, 1],
  hawthorn: [1, 0, 1, 1],
  heather: [2, 0, 1, 0.5],
  ling: [2, 0.5, 1, 0.5],
  barley: [3, 0, 1, 1],
  ivy: [0, 1, 1, 1],
  runner: [1, 1, 0.5, 1],
  trail: [1.5, 1, 0.5, 1],
  honeybell: [2, 1, 0.5, 1],
  sunwheel: [2.5, 1, 0.5, 0.5],
  calyx: [2.5, 1.5, 0.5, 0.5],
  sunleaf: [3, 1, 0.5, 0.5],
  windstar: [3.5, 1, 0.5, 0.5],
  flag: [3, 1.5, 0.5, 0.5],
  goldcup: [3.5, 1.5, 0.5, 0.5],
  beard: [0, 2, 0.5, 1],
  reed: [0.5, 2, 0.5, 1],
  needlefall: [1, 2, 1, 1],
  juniper: [2, 2, 1, 1],
  bilberry: [3, 2, 1, 1],
  moor: [0, 3, 1, 0.5],
  cotton: [0, 3.5, 1, 0.5],
  hedge: [1, 3, 1, 1],
  bramble: [2, 3, 1, 1],
  bark: [3, 3, 0.25, 1],
};

const between = (a, b, t) => a + (b - a) * t;
const stroke = (c, tone, width, ...points) => {
  c.strokeStyle = tone;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  if (points.length > 4) c.quadraticCurveTo(...points.slice(2));
  else c.lineTo(points[2], points[3]);
  c.stroke();
};
const spot = (c, tone, x, y, w, h = w, turn = 0) => {
  c.fillStyle = tone;
  c.beginPath();
  c.ellipse(x, y, w, h, turn, 0, tau);
  c.fill();
};
// Whatever stands in the turf dissolves at its foot, so no card shows a hard base.
function melt(c, w, ground, over) {
  const g = c.createLinearGradient(0, ground - over, 0, ground);
  g.addColorStop(0, '#0000');
  g.addColorStop(1, '#000');
  wash(c, w, ground, 'destination-out', 1, g);
}
// A heap of leaves in three storeys of light: a dark mat, then rounded sprays, each with its own shadow below
// and its own sunlit shoulder. `heaps` are [x, y, radius].
function heaped(c, rand, stamps, heaps, { size, count = 34, squash = 0.88 }) {
  const leaf = (level, x, y, a, k = 1) =>
    stampAt(c, stamps[Math.min(level, stamps.length - 1)][Math.floor(rand() * 2)], x, y, size * k, a,
      0.8 + rand() * 0.3);
  for (const [x, y, r] of heaps) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996,
        d = Math.sqrt((i + 0.5) / count) * r;
      leaf(0, x + Math.cos(a) * d, y + Math.sin(a) * d * squash, a + Math.PI / 2 + (rand() - 0.5) * 1.5);
    }
    const shade = c.createRadialGradient(x, y + r * 0.7, r * 0.1, x, y + r * 0.7, r * 1.15);
    shade.addColorStop(0, '#0a1c28c0');
    shade.addColorStop(1, '#0a1c2800');
    wash(c, 512, 512, 'source-atop', 0.8, shade);
    for (const [level, share, lift] of [[1, 0.9, 0.1], [2, 0.5, 0.34], [3, 0.22, 0.56]])
      for (let i = 0; i < count * share; i++) {
        const a = -Math.PI / 2 + (rand() - 0.5) * (5.4 - level * 0.9),
          d = r * (1 - 0.72 * rand() ** 1.6) * (1.04 - 0.14 * level);
        leaf(level, x + Math.cos(a) * d, y - r * lift * 0.36 + Math.sin(a) * d * squash,
          a + Math.PI / 2 + (rand() - 0.5) * 1.3, 0.76 + rand() * 0.44);
      }
  }
}
const pairs = (kind, tones, grit, rand) =>
  tones.map((tone) => [0, 1].map(() => leafStamp(kind, tone, grit, rand)));

// A flat cloud of long needles, seen a little from above: every shoot is a star that opens upwards.
function pine(c, rand) {
  const tones = [['#0b2426', '#12362f'], ['#1a4638', '#2b6244'], ['#3c7a48', '#6f9c54'],
    ['#8fb45e', '#d8d488']];
  for (let i = 0; i < 9; i++) {
    const a = i * 2.39996;
    stroke(c, '#3a2824', 9 - i * 0.5, 256, 330, 256 + Math.cos(a) * 60, 300, 256 + Math.cos(a) * 176,
      268 + Math.sin(a) * 96);
  }
  const shoots = Array.from({ length: 58 }, (_, i) => {
    const a = i * 2.39996,
      d = Math.sqrt((i + 0.4) / 58);
    return [256 + Math.cos(a) * d * 196, 262 + Math.sin(a) * d * 150, 1 - d];
  }).sort((p, q) => q[1] - p[1]);
  for (const layer of [0, 1])
    for (const [x, y, deep] of shoots) {
      const r = (58 + rand() * 24) * (layer ? 0.86 : 1.1),
        high = 1 - (y - 112) / 300;
      if (layer) spot(c, '#0a1e2466', x + 2, y + 12, r * 0.5, r * 0.34);
      for (let k = 0; k < 46; k++) {
        const u = k / 45,
          a = -Math.PI / 2 + (rand() - 0.5) * (layer ? 4 : 5.6),
          n = r * (0.62 + rand() * 0.42),
          level = layer ? Math.min(3, Math.floor(0.7 + high * 1.5 + u * 1.5 - deep * 0.3)) :
            Math.floor(rand() * 1.5);
        c.globalAlpha = 1;
        stroke(
          c, tones[level][k % 2], layer ? 2.5 : 3.4, x, y - (layer ? 6 : 0),
          x + Math.cos(a) * n * 0.6, y + Math.sin(a) * n * 0.62, x + Math.cos(a) * n,
            y + Math.sin(a) * n * 0.86 + 7,
        );
      }
      if (layer && deep < 0.7)
        stroke(c, '#d9b878', 3.4, x, y - 6, x + (rand() - 0.5) * 9, y - 28 - rand() * 12);
    }
  wash(c, 512, 512, 'source-atop', 1, fade(c, 512, ['#ffe9a024', '#ffe9a000', '#07182c80']));
}
// Small, dark, notched leaves and sprays of white blossom that lie on them like foam.
function hawthorn(c, rand, grit) {
  const stamps = pairs('birch',
    [['#12302c', '#1e4634', '#2f5c38', '#4a7440'], ['#1f4a34', '#34683a', '#5f8c44', '#98ac58'],
    ['#33643a', '#5c8c42', '#9cb458', '#e0d888']], grit, rand);
  const heaps = [[256, 150, 104], [140, 214, 92], [376, 212, 92], [92, 330, 72], [424, 326, 72],
    [310, 330, 104], [196, 344, 100]];
  heaped(c, rand, stamps, heaps, { size: 38, count: 44 });
  for (const [hx, hy, r] of heaps)
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + (rand() - 0.5) * 4.2,
        d = r * (0.3 + rand() * 0.72),
        x = hx + Math.cos(a) * d,
        y = hy + Math.sin(a) * d * 0.84 - 8,
        n = 5 + Math.floor(rand() * 5);
      spot(c, '#14303890', x + 2, y + 7, 19, 11);
      for (let k = 0; k < n; k++) {
        const b = k * 2.39996,
          f = Math.sqrt(k / n) * 17,
          u = x + Math.cos(b) * f,
          v = y + Math.sin(b) * f * 0.66,
          low = Math.sin(b) > 0.2;
        for (let p = 0; p < 5; p++)
          spot(c, low ? '#cfc6d6' : '#fff6ea', u + Math.cos(p * 1.257 + k) * 3.9,
            v + Math.sin(p * 1.257 + k) * 3.3, 3.7, 3.2);
        spot(c, '#e0a070', u, v, 1.6);
      }
    }
  wash(c, 512, 512, 'source-atop', 1, fade(c, 512, ['#ffeeb428', '#ffeeb400', '#0a1c3270']));
}
// Heather from the side: a low mound of upright spikes, each one a row of tiny bells. `late` is the browner
// ling.
function heather(c, rand, late) {
  const bells = late
    ? [['#4a2a48', '#7c4668'], ['#8c5078', '#b87898'], ['#c890a4', '#ecc4c4']]
    : [['#4a2260', '#7a3a8c'], ['#94489c', '#c06cb8'], ['#d690cc', '#f8cce4']];
  for (let i = 0; i < 90; i++) {
    const x = 60 + rand() * 392,
      h = (60 + rand() * 70) * (1 - Math.abs(x - 256) / 420);
    stroke(c, ['#1c3630', '#2c4a34', '#4a6238'][i % 3], 4, x, 256, x + (rand() - 0.5) * 30, 256 - h * 0.6,
      x + (x - 256) * 0.22 + (rand() - 0.5) * 24, 256 - h);
  }
  for (let i = 0; i < 118; i++) {
    const row = i / 118,
      x = 256 + (rand() + rand() - 1) * 206,
      off = (x - 256) / 206,
      foot = 250 - (1 - row) * 34 - rand() * 8,
      h = (92 + rand() * 82) * (1 - 0.42 * off * off) * (1 - row * 0.3),
      tip = off * 46 + (rand() - 0.5) * 34;
    stroke(c, '#33402e', 2.6, x, foot, x + tip * 0.3, foot - h * 0.6, x + tip, foot - h);
    const n = Math.floor(h / 6.4);
    for (let k = 0; k < n; k++) {
      const t = 0.26 + (0.74 * k) / n,
        u = x + tip * (0.6 * t * (1 - t) + t * t),
        v = foot - h * t,
        s = k % 2 ? 1 : -1,
        r = 5.6 * (1.15 - 0.66 * t),
        tone = bells[Math.min(2, Math.floor(row * 1.7 + t * 1.1 + rand() * 0.5))];
      spot(c, tone[0], u + s * r * 0.8, v + 1.5, r, r * 1.15, s * 0.5);
      spot(c, tone[1], u + s * r * 0.8 - 1, v - 0.6, r * 0.62, r * 0.72, s * 0.5);
    }
  }
  wash(c, 512, 256, 'source-atop', 1, fade(c, 256, ['#ffe6c022', '#ffe6c000', '#101c3890']));
  melt(c, 512, 256, 34);
}
// Barley at harvest: stalks that all lean one way, heavy ears with long beards of light.
function barley(c, rand) {
  const straw = [['#5c5a2c', '#a88a3c'], ['#7c7434', '#cca44c'], ['#988a3c', '#e8c468']];
  for (let i = 0; i < 74; i++) {
    const row = i / 74,
      x = 256 + (rand() + rand() - 1) * 210,
      h = (400 + rand() * 76) * (1 - 0.24 * row),
      lean = 34 + rand() * 40 + (x - 256) * 0.1,
      y = 508 - h,
      tone = straw[Math.min(2, Math.floor(row * 2.4 + rand() * 0.8))];
    const g = c.createLinearGradient(0, 510, 0, y);
    g.addColorStop(0, '#3c4a2c');
    g.addColorStop(0.45, tone[0]);
    g.addColorStop(1, tone[1]);
    stroke(c, g, 3.8, x, 512, x + 2, 510 - h * 0.74, x + lean * 0.62, y + 26);
    if (i % 3 === 0) {
      const v = 512 - h * (0.3 + rand() * 0.3),
        s = rand() < 0.5 ? -1 : 1;
      stroke(c, tone[1], 5, x + 2, v, x + s * 26, v - 44, x + s * (52 + rand() * 26), v - 18 + rand() * 24);
    }
    const turn = 0.62 + rand() * 0.5,
      ex = x + lean * 0.62,
      ey = y + 26,
      dx = Math.sin(turn),
      dy = -Math.cos(turn);
    for (let k = 0; k < 13; k++) {
      const t = k / 12,
        u = ex + dx * 60 * t,
        v = ey + dy * 60 * t + 20 * t * t,
        s = k % 2 ? 1 : -1;
      c.globalAlpha = 0.85;
      stroke(c, row > 0.5 ? '#fff0b0' : '#dcb860', 1.5, u, v, u + dx * 26 + s * 7, v + dy * 30,
        u + dx * (58 + rand() * 20) + s * 13, v + dy * 52 + 10);
      c.globalAlpha = 1;
      spot(c, '#94642c', u - dy * s * 5 + 1, v + dx * s * 5 + 2, 8.6, 4.8, turn - Math.PI / 2 + s * 0.4);
      spot(c, row > 0.4 ? '#f4cc6c' : '#d8a648', u - dy * s * 5, v + dx * s * 5, 7.4, 3.6,
        turn - Math.PI / 2 + s * 0.4);
    }
  }
  wash(c, 512, 512, 'source-atop', 1, fade(c, 512, ['#fff0b020', '#fff0b000', '#1c2c30a0']));
  melt(c, 512, 512, 30);
}

const ivies = [
  ['#0c241e', '#163a2a', '#205032', '#5c8050'],
  ['#143628', '#24563a', '#3a7444', '#9cb878'],
  ['#1f4a30', '#3c7640', '#74a050', '#e0e4a0'],
  ['#4a2430', '#7c3c34', '#b06444', '#f0bc80'],
];
// Leaves along a wandering shoot. `at` answers [x, y, heading] for each step.
function vine(c, rand, stamps, steps, at, size) {
  let last = null;
  for (let k = 0; k <= steps; k++) {
    const [x, y, a] = at(k / steps);
    if (last) stroke(c, '#3a2a26', between(4.4, 1.6, k / steps), ...last, x, y);
    last = [x, y];
    const old = rand() < 0.07 ? 3 : Math.min(2, Math.floor(rand() * 2 + (k / steps) * 1.1));
    for (const s of [-1, 1]) {
      const l = size * (0.72 + rand() * 0.5) * (1 - 0.4 * (k / steps)),
        turn = a + Math.PI / 2 + s * (0.9 + rand() * 0.7);
      spot(c, '#06161a66', x + Math.sin(turn) * l * 0.5 + 3, y - Math.cos(turn) * l * 0.5 + 6, l * 0.32,
        l * 0.32);
      stampAt(c, stamps[old][Math.floor(rand() * 2)], x, y, l, turn, 0.94);
    }
  }
}
// A mat of ivy that opens at its rim into single shoots: it can lie anywhere on a wall.
function ivyMat(c, rand, grit) {
  const stamps = pairs('maple', ivies, grit, rand);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * tau + rand() * 0.3,
      long = 170 + 66 * rand(),
      bend = (rand() - 0.5) * 1.3;
    vine(c, rand, stamps, 9, (t) => {
      const b = a + bend * t;
      return [256 + Math.cos(b) * long * t, 256 + Math.sin(b) * long * t * 0.98, b];
    }, 46);
  }
  wash(c, 512, 512, 'source-atop', 1, fade(c, 512, ['#fff0b02c', '#fff0b000', '#04182a88']));
}
function runners(c, rand, grit, down) {
  const stamps = pairs('maple', ivies, grit, rand);
  for (let i = 0; i < 6; i++) {
    const x = 128 + (i - 2.5) * 27,
      long = (down ? 300 : 330) + rand() * 160,
      wave = rand() * 6;
    vine(c, rand, stamps, 20, (t) => [
      Math.max(38, Math.min(218, x + 24 * Math.sin(wave + t * 5) * t)), down ? 6 + long * t : 510 - long * t,
        down ? Math.PI / 2 : -Math.PI / 2,
    ], down ? 40 : 46);
  }
  wash(c, 256, 512, 'source-atop', 1, fade(c, 512, ['#fff0b028', '#fff0b000', '#04182a90']));
}

// Honeybell: one arched stem over broad leaves, hung with golden bells that open downwards.
function honeybell(c, rand, grit) {
  const leaves = pairs('birch',
    [['#17402f', '#2a603a', '#4c8444', '#96b060'], ['#2a5a38', '#548a42', '#98b458', '#ece49c']], grit, rand);
  for (let i = 0; i < 9; i++) {
    const a = ((i * 4) % 9) / 8 - 0.5;
    stampAt(c, leaves[i > 4 ? 1 : 0][i % 2], 128 + a * 26, 508, 176 + rand() * 54 - Math.abs(a) * 60, a * 2.1,
      0.62);
  }
  for (const [lean, high, flip] of [[-0.6, 0.8, -1], [0.55, 0.88, 1], [-0.05, 1.04, 1]]) {
    const top = 510 - 430 * high,
      bend = lean * 76,
      at = (t) => [
        128 + bend * t + flip * 58 * Math.max(0, t - 0.62) ** 1.2 * 2.6,
        510 - (510 - top) * (t < 0.86 ? t : 0.86 + (t - 0.86) * 0.1 - (t - 0.86) ** 2 * 5),
      ];
    for (let k = 0; k < 16; k++)
      stroke(c, k < 6 ? '#2c5a38' : '#6a8a44', 6 - k * 0.22, ...at(k / 16), ...at((k + 1) / 16));
    for (let k = 0; k < 9; k++) {
      const t = 1 - k * 0.062,
        [x, y] = at(t),
        s = k % 2 ? 1 : -1,
        r = 10.5 + k * 1.5,
        u = x + s * (9 + k * 1.1),
        v = y + 10 + k;
      stroke(c, '#6a7c3c', 2.6, x, y, u, y - 2, u, v);
      spot(c, '#5c2c1488', u + 3, v + r * 1.1, r, r * 0.9);
      const g = c.createLinearGradient(u - r, v, u + r, v + r * 1.6);
      g.addColorStop(0, '#fff2a0');
      g.addColorStop(0.45, '#ffc23c');
      g.addColorStop(1, '#c4681c');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(u - r * 0.34, v);
      c.bezierCurveTo(u - r * 0.98, v + r * 0.3, u - r * 0.72, v + r * 1.1, u - r * 1.22, v + r * 1.72);
      for (let p = 0; p < 4; p++)
        c.quadraticCurveTo(u + r * (-0.92 + p * 0.61), v + r * 1.34, u + r * (-0.61 + p * 0.61),
        v + r * 1.72);
      c.bezierCurveTo(u + r * 0.72, v + r * 1.1, u + r * 0.98, v + r * 0.3, u + r * 0.34, v);
      c.fill();
      spot(c, '#8a3c14', u, v + r * 1.58, r * 0.78, r * 0.2);
      spot(c, '#fff8d0', u - r * 0.34, v + r * 0.62, r * 0.14, r * 0.36, 0.2);
      spot(c, '#5e8040', u, v + 1, r * 0.42, r * 0.26);
    }
  }
  melt(c, 256, 512, 20);
}
// The great disc of a Sunwheel, face on: a seed head in golden spirals and two crowns of petals.
function sunwheel(c, rand) {
  const petal = (a, from, to, w, inner, outer) => {
    c.save();
    c.translate(128, 128);
    c.rotate(a);
    const g = c.createLinearGradient(0, -from, 0, -to);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-w * 0.4, -from);
    c.bezierCurveTo(-w, -between(from, to, 0.5), -w * 0.6, -to * 0.94, 0, -to);
    c.bezierCurveTo(w * 0.6, -to * 0.94, w, -between(from, to, 0.5), w * 0.4, -from);
    c.fill();
    c.strokeStyle = '#8c481466';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(0, -from);
    c.lineTo(0, -to * 0.9);
    c.stroke();
    c.restore();
  };
  for (let k = 0; k < 21; k++)
    petal((k * tau) / 21 + rand() * 0.1, 50, 108 + rand() * 14, 15, '#a4501a', '#eca02c');
  for (let k = 0; k < 19; k++)
    petal((k * tau) / 19 + 0.16 + rand() * 0.1, 48, 94 + rand() * 13, 14, '#dc8420', '#ffe068');
  const g = c.createRadialGradient(118, 116, 4, 128, 128, 62);
  g.addColorStop(0, '#7c5a24');
  g.addColorStop(0.5, '#4a2a18');
  g.addColorStop(1, '#7c3e14');
  spot(c, '#2c140c', 130, 132, 62);
  spot(c, g, 128, 128, 59);
  for (let n = 6; n < 260; n++) {
    const a = n * 2.399963,
      r = 3.45 * Math.sqrt(n);
    spot(c, n > 178 ? (n % 3 ? '#e8a838' : '#a45c1c') : n % 5 ? '#6c4020' : '#c48a3c', 128 + Math.cos(a) * r,
      128 + Math.sin(a) * r, 2.1);
  }
  c.globalAlpha = 0.22;
  spot(c, '#fff0b0', 110, 106, 26, 18, -0.6);
  c.globalAlpha = 1;
}
function calyx(c) {
  for (let ring = 0; ring < 2; ring++)
    for (let k = 0; k < 17; k++) {
      c.save();
      c.translate(128, 128);
      c.rotate((k * tau) / 17 + ring * 0.2);
      c.fillStyle = ring ? (k % 2 ? '#5c8c40' : '#4a7a3c') : k % 2 ? '#e09c30' : '#f0b83c';
      c.beginPath();
      c.moveTo(-12, -30);
      c.quadraticCurveTo(-14, -70, 0, ring ? -88 : -116);
      c.quadraticCurveTo(14, -70, 12, -30);
      c.fill();
      c.restore();
    }
  spot(c, '#38602f', 128, 130, 48);
  spot(c, '#6c9448', 122, 122, 34);
  spot(c, '#2c4c2a', 128, 130, 12);
}
function sunleaf(c, rand, grit) {
  const [deep, lit] = pairs('birch',
    [['#1c4430', '#2e6238', '#4e8440', '#a4bc68'], ['#2c5c38', '#548840', '#98b050', '#e8e09c']], grit, rand);
  stampAt(c, deep[0], 130, 250, 236, 0.02, 1.5);
  stampAt(c, lit[0], 126, 246, 214, -0.03, 1.32);
}
// Low flowers for drifts: pale stars of the wood, golden cups of the meadow.
function drift(c, rand, grit, gold) {
  const tone = gold ? [['#1c4a30', '#3a7038', '#74983c', '#c8c868']] :
    [['#173c34', '#2a5c40', '#4c8048', '#94b070']],
    [leaf] = pairs('star', tone, grit, rand);
  for (let i = 0; i < 30; i++) {
    const a = (rand() - 0.5) * 2.5;
    stampAt(c, leaf[i % 2], 128 + a * 34, 250 - rand() * 60, 54 + rand() * 22, a, 0.9);
  }
  for (let i = 0; i < (gold ? 12 : 10); i++) {
    const x = 34 + ((i * 7) % 12) * 17 + rand() * 9,
      y = 40 + rand() * 96 + Math.abs(x - 128) * 0.3,
      r = gold ? 13 + rand() * 4 : 17 + rand() * 6,
      squash = 0.6 + rand() * 0.3,
      turn = rand();
    stroke(c, '#4c7440', 2.8, 128 + (x - 128) * 0.4, 236, x, y + 50, x, y);
    spot(c, '#0a203070', x + 3, y + 8, r, r * squash);
    const n = gold ? 5 : 7;
    for (let k = 0; k < n; k++) {
      const b = turn + (k * tau) / n,
        up = Math.sin(b) < 0.2;
      spot(c, gold ? (up ? '#ffe45c' : '#e0a024') : up ? '#fdf8f4' : '#c4c0dc', x + Math.cos(b) * r * 0.56,
        y + Math.sin(b) * r * 0.56 * squash, r * (gold ? 0.5 : 0.52), r * (gold ? 0.44 : 0.24),
        Math.atan2(Math.sin(b) * squash, Math.cos(b)));
    }
    spot(c, gold ? '#c87818' : '#f0c850', x, y, r * 0.24, r * 0.2);
  }
  melt(c, 256, 256, 26);
}
// Yellow flags: sword leaves and golden standards, at the edge of the water.
function flag(c, rand) {
  for (let i = 0; i < 26; i++) {
    const x = 128 + (rand() - 0.5) * 80,
      tip = (x - 128) * 1.5 + (rand() - 0.5) * 30,
      h = 130 + rand() * 106;
    stroke(c, ['#1c4c40', '#2f6e48', '#5a9450', '#9cbc64'][Math.min(3, Math.floor((i / 26) * 3 + rand()))],
      8 - i * 0.12, x, 254, x + tip * 0.1, 254 - h * 0.6, x + tip, 254 - h);
  }
  for (const [x, y] of [[72, 66], [130, 34], [186, 72], [108, 98]]) {
    stroke(c, '#4c8048', 4, 128, 250, (x + 128) / 2, 170, x, y);
    for (const [dx, dy, a, tone] of [[-13, 8, 0.9, '#e8a020'], [13, 8, -0.9, '#e8a020'],
      [0, 13, 0, '#ffc834'], [-7, -10, -0.4, '#ffe470'], [7, -10, 0.4, '#fff09c']])
      spot(c, tone, x + dx, y + dy, 8.5, 15, a);
    spot(c, '#8c4814', x, y + 9, 2.6, 6);
  }
  melt(c, 256, 256, 18);
}
// Grey beards of lichen, hanging from the top of the cell.
function beard(c, rand) {
  for (let i = 0; i < 150; i++) {
    const x = 128 + (rand() + rand() - 1) * 104,
      h = (190 + rand() * 280) * (1 - Math.abs(x - 128) / 190),
      wave = (rand() - 0.5) * 34;
    c.globalAlpha = 0.9;
    stroke(c, ['#46584c', '#6c8068', '#9aa884', '#ccd0a4'][Math.min(3, Math.floor((i / 150) * 3 + rand()))],
      3 + rand() * 2.4, x, 4, x + wave, h * 0.5, x + wave * 0.2 + (128 - x) * 0.16, h);
  }
  c.globalAlpha = 1;
  wash(c, 256, 512, 'source-atop', 1, fade(c, 512, ['#0c243070', '#0c243000', '#fff0c01c']));
}
function reed(c, rand) {
  for (let i = 0; i < 34; i++) {
    const x = 128 + (rand() - 0.5) * 120,
      h = 260 + rand() * 230,
      tip = (x - 128) * 0.7 + (rand() - 0.5) * 60,
      g = c.createLinearGradient(0, 512, 0, 512 - h);
    g.addColorStop(0, '#1e4034');
    g.addColorStop(0.5, i % 2 ? '#4c7c42' : '#386a40');
    g.addColorStop(1, i % 3 ? '#a0b45c' : '#d8cc80');
    stroke(c, g, 7.5 - i * 0.08, x, 512, x + tip * 0.1, 512 - h * 0.66, x + tip, 512 - h);
  }
  for (const [x, h] of [[84, 410], [132, 470], [178, 390], [152, 330]]) {
    stroke(c, '#6c8c4c', 4, 128 + (x - 128) * 0.4, 510, x, 300, x, 512 - h);
    c.lineCap = 'round';
    stroke(c, '#3c2016', 17, x, 512 - h + 14, x, 512 - h + 74);
    stroke(c, '#7c4a28', 9, x - 2, 512 - h + 16, x - 2, 512 - h + 68);
    stroke(c, '#c08c50', 3, x - 4, 512 - h + 20, x - 4, 512 - h + 52);
  }
  melt(c, 256, 512, 24);
}
// What lies under pines: a rust-brown quilt of needles, cones and bits of moss.
function needlefall(c, rand) {
  const inside = () => {
    const a = rand() * tau,
      r = Math.sqrt(rand()) * (200 + 34 * Math.sin(a * 3) + 18 * Math.sin(a * 7));
    return [256 + Math.cos(a) * r, 256 + Math.sin(a) * r];
  };
  for (let i = 0; i < 1500; i++) {
    const [x, y] = inside(),
      a = rand() * tau,
      l = 15 + rand() * 13;
    stroke(c, ['#4a2820', '#6c3c24', '#94582c', '#c08444',
      '#e0b070'][Math.min(4, Math.floor((i / 1500) * 3.4 + rand() * 1.6))], 2.6, x, y, x + Math.cos(a) * l,
      y + Math.sin(a) * l);
  }
  for (let i = 0; i < 9; i++) {
    const [x, y] = inside(),
      a = rand() * tau;
    spot(c, '#180e1480', x + 4, y + 6, 20, 13, a);
    for (let k = 0; k < 11; k++) {
      const t = k / 10 - 0.5;
      for (const s of [-1, 1])
        spot(c, k % 2 ? '#8c5630' : '#5c3420', x + Math.cos(a) * t * 34 - Math.sin(a) * s * 5,
          y + Math.sin(a) * t * 34 + Math.cos(a) * s * 5, 7.5 * (1 - Math.abs(t)), 4.6, a + s * 0.8);
    }
  }
}
function shrub(c, rand, grit, kind) {
  const look = {
    juniper: { leaf: 'star', size: 27,
      tones: [['#12302e', '#1f4a40', '#34665a', '#5c8c78'], ['#1f4a40', '#3c6e58', '#6c987c', '#b4cca0'],
      ['#3c6c58', '#70987c', '#b4c8a4', '#f0f0cc']], berry: ['#1c2850', '#5870b0', '#d0dcf8'] },
    bilberry: { leaf: 'birch', size: 30,
      tones: [['#1a3c2c', '#2c5a34', '#4c7a38', '#8c9c50'], ['#33603a', '#5c883c', '#94a84c', '#d8cc78'],
      ['#7c3424', '#b45c2c', '#e09444', '#ffd88c']], berry: ['#241c40', '#4c4884', '#b0b4e8'] },
    bramble: { leaf: 'maple', size: 44,
      tones: [['#152f2c', '#234a34', '#38643a', '#6c8c50'], ['#2a5434', '#4c7c3c', '#84a04c', '#d4d088'],
      ['#43602e', '#738c3c', '#b0b454', '#f0dc98']], berry: ['#1c1020', '#4c2844', '#d08cb0'] },
    hedge: { leaf: 'birch', size: 34,
      tones: [['#12302a', '#1f4a34', '#335f38', '#547c44'], ['#24503a', '#3f7440', '#6c964a', '#b0b868'],
      ['#3f7040', '#74984a', '#b4bc60', '#f0e4a0']], berry: ['#5c1420', '#c83c34', '#ffb890'] },
  }[kind];
  const wide = kind === 'hedge',
    heaps = wide
      ? [[90, 120, 96], [256, 104, 100], [420, 122, 96], [92, 262, 96], [256, 256, 104], [420, 262, 96],
        [120, 400, 96], [390, 400, 98], [256, 410, 100]]
      : [[256, 170, 104], [142, 246, 94], [378, 238, 96], [96, 356, 72], [420, 354, 72], [316, 346, 104],
        [196, 358, 102]];
  for (const [x, y] of heaps) for (let k = 0; k < 2; k++)
    stroke(c, k ? '#7c5c40' : '#33241f', 8 - k * 5, 256 + (x - 256) * 0.2, 512, 256 + (x - 256) * 0.4, 420, x,
    y);
  if (kind === 'bramble')
    for (let i = 0; i < 9; i++) {
      const s = i % 2 ? 1 : -1,
        x = 256 + s * (60 + rand() * 60),
        u = 256 + s * (170 + rand() * 66);
      stroke(c, '#5c2c34', 6, 256 + s * 20, 508, x, 60 + rand() * 80, u, 330 + rand() * 100);
    }
  heaped(c, rand, pairs(look.leaf, look.tones, grit, rand), heaps,
    { size: look.size, count: Math.round(1500 / look.size) });
  for (let i = 0; i < (wide ? 20 : 34); i++) {
    const [hx, hy, r] = heaps[i % heaps.length],
      a = rand() * tau,
      d = Math.sqrt(rand()) * r * 0.86,
      n = kind === 'bramble' ? 4 : 1;
    for (let k = 0; k < n; k++) {
      const x = hx + Math.cos(a) * d + (k % 2) * 7,
        y = hy + Math.sin(a) * d * 0.8 + (k > 1 ? 7 : 0),
        s = kind === 'bramble' ? 5.4 : 6;
      spot(c, look.berry[0], x + 1, y + 1.5, s);
      spot(c, look.berry[1], x, y, s * 0.8);
      spot(c, look.berry[2], x - s * 0.3, y - s * 0.34, s * 0.26);
    }
  }
  wash(c, 512, 512, 'source-atop', 1, fade(c, 512, ['#fff0b026', '#fff0b000', '#0c1c2c78']));
  for (let i = 0; i < 30; i++) {
    c.globalCompositeOperation = 'destination-out';
    spot(c, '#000', rand() * 512, 516, 9 + rand() * 12, 14 + rand() * 40);
  }
  c.globalCompositeOperation = 'source-over';
}
// Bent, bleached grass of the heights. In spring the wet places carry white tufts.
const bleached = [
  ['#54604c', '#8c8c5c', '#c4b47c', '#f4e4b4'],
  ['#4c5c4c', '#7c8458', '#b0a870', '#ecdca4'],
  ['#5c5a44', '#9c8a54', '#d4bc7c', '#fff0c8'],
];
function moor(c, rand, white) {
  blades(c, rand, white ? 60 : 130, bleached,
    { ground: 256, height: white ? 170 : 232, lean: 240, width: 9, soft: true });
  if (!white) return;
  for (let i = 0; i < 24; i++) {
    const x = 60 + ((i * 7) % 24) * 16.5 + rand() * 10,
      y = 26 + rand() * 90 + Math.abs(x - 256) * 0.16;
    stroke(c, '#8c9464', 2.4, 256 + (x - 256) * 0.6, 250, x - 8, y + 70, x, y + 8);
    spot(c, '#a8b0c088', x + 3, y + 8, 12, 14);
    for (let k = 0; k < 16; k++)
      spot(c, k < 6 ? '#c8ccd4' : '#fffaf0', x + (rand() - 0.5) * 17, y + (rand() - 0.4) * 21, 4 + rand() * 4,
      5 + rand() * 4);
  }
}
function bark(c) {
  const wood = canvasOf('materials', [0.004, 0.337, 0.16, 0.326], 128, 512);
  c.drawImage(wood, 0, 0, 65, 512);
  c.translate(128, 0);
  c.scale(-1, 1);
  c.drawImage(wood, 0, 0, 65, 512);
}

const painters = {
  pine,
  hawthorn,
  heather: (c, r) => heather(c, r, false),
  ling: (c, r) => heather(c, r, true),
  barley,
  ivy: ivyMat,
  runner: (c, r, g) => runners(c, r, g, false),
  trail: (c, r, g) => runners(c, r, g, true),
  honeybell,
  sunwheel,
  calyx,
  sunleaf,
  windstar: (c, r, g) => drift(c, r, g, false),
  goldcup: (c, r, g) => drift(c, r, g, true),
  flag,
  beard,
  reed,
  needlefall,
  juniper: (c, r, g) => shrub(c, r, g, 'juniper'),
  bilberry: (c, r, g) => shrub(c, r, g, 'bilberry'),
  hedge: (c, r, g) => shrub(c, r, g, 'hedge'),
  bramble: (c, r, g) => shrub(c, r, g, 'bramble'),
  moor: (c, r) => moor(c, r, false),
  cotton: (c, r) => moor(c, r, true),
  bark,
};

// Carry the pigment of each sprig into its clear surroundings, or far plants would grow dark rims. The picture is
// halved again and again, counting only what is painted, and whatever is clear takes the colour of the finest
// of these that knows one. The canvas could do it with stretched copies of itself, but takes a second for that.
function* spread(c) {
  const wide = c.canvas.width,
    pixels = new Uint32Array(c.getImageData(0, 0, wide, wide).data.buffer),
    small = [];
  yield;
  // Red, green, blue and their weight, 4 to 256 pixels to one.
  for (let width = wide >> 2, step = 4; width >= 8; width >>= 1, step = 2) {
    const from = small.at(-1),
      sum = new Float32Array(width * width * 4);
    for (let y = 0; y < width * step; y++)
      for (let x = 0; x < width * step; x++) {
        const to = ((((y / step) | 0) * width + ((x / step) | 0)) * 4);
        if (from) {
          const at = (y * width * step + x) * 4;
          for (let k = 0; k < 4; k++) sum[to + k] += from.sum[at + k];
          continue;
        }
        const p = pixels[y * wide + x],
          a = p >>> 24;
        if (!a) continue;
        sum[to] += (p & 255) * a;
        sum[to + 1] += ((p >> 8) & 255) * a;
        sum[to + 2] += ((p >> 16) & 255) * a;
        sum[to + 3] += a;
      }
    small.push({ sum, width });
    if (!from) yield;
  }
  // Each of the small ones hands its colour down to the clear places of the next finer one.
  for (let n = small.length - 1; n--; ) {
    const { sum, width } = small[n],
      over = small[n + 1];
    for (let i = 0; i < width * width; i++) {
      if (sum[i * 4 + 3]) continue;
      const at = (((i / width) >> 1) * over.width + ((i % width) >> 1)) * 4;
      for (let k = 0; k < 4; k++) sum[i * 4 + k] = over.sum[at + k] * 1e-3;
    }
  }
  yield;
  const [{ sum, width }] = small;
  for (let y = 0; y < wide; y++) {
    for (let x = 0, i = y * wide; x < wide; x++, i++) {
      const p = pixels[i];
      if (p >>> 24) continue;
      const at = ((y >> 2) * width + (x >> 2)) * 4,
        w = sum[at + 3] || 1;
      pixels[i] = (sum[at] / w) | ((sum[at + 1] / w) << 8) | ((sum[at + 2] / w) << 16);
    }
    if (y % 512 === 511) yield;
  }
  return new Uint8Array(pixels.buffer);
}
// Thin leaves vanish when a picture shrinks, because their averaged alpha falls below the cut. So the smaller
// levels are made by hand, and each cell [x, y, w, h] keeps the share of itself that it covers at full size.
function* levels(base, wide, across, cells) {
  const out = [{ data: base, width: wide, height: wide }],
    tally = new Uint32Array(256);
  const count = (data, width, [x, y, w, h]) => {
    const unit = width / across;
    let all = 0;
    tally.fill(0);
    for (let v = y * unit; v < (y + h) * unit; v++)
      for (let u = x * unit; u < (x + w) * unit; u++, all++) tally[data[(v * width + u) * 4 + 3]]++;
    return all;
  };
  const share = cells.map((own) => {
    const all = count(base, wide, own);
    return tally.subarray(128).reduce((sum, n) => sum + n, 0) / all;
  });
  while (out.at(-1).width > 1) {
    yield;
    const { data: from, width: was } = out.at(-1),
      width = was >> 1,
      data = new Uint8Array(width * width * 4);
    for (let y = 0; y < width; y++)
      for (let x = 0; x < width; x++) {
        const a = (y * 2 * was + x * 2) * 4,
          b = a + was * 4,
          to = (y * width + x) * 4;
        for (let k = 0; k < 4; k++)
          data[to + k] = (from[a + k] + from[a + 4 + k] + from[b + k] + from[b + 4 + k] + 2) >> 2;
      }
    if (width >= across * 16)
      cells.forEach((own, i) => {
        let left = count(data, width, own) * share[i],
          level = 255;
        while (level > 32 && (left -= tally[level]) > 0) level--;
        if (level >= 128) return;
        const unit = width / across,
          [x, y, w, h] = own;
        for (let v = y * unit; v < (y + h) * unit; v++)
          for (let u = x * unit; u < (x + w) * unit; u++) {
            const p = (v * width + u) * 4 + 3;
            data[p] = Math.min(255, (data[p] * 128) / level);
          }
      });
    out.push({ data, width, height: width });
  }
  return out;
}
// A square canvas of cut-out plants as a texture that stays sharp and full from every distance. Made in
// steps.
export function* leafTexture(c, across, cells, flipY = true) {
  const wide = c.canvas.width,
    pixels = yield* spread(c),
    texture = new T.DataTexture(pixels, wide, wide);
  const mipmaps = yield* levels(pixels, wide, across, cells);
  Object.assign(texture, { mipmaps, flipY, generateMipmaps: false, anisotropy: 4 });
  texture.colorSpace = T.SRGBColorSpace;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

let sheet;
// The whole sheet, one plant in a step. The stage lets its pixels go when they lie on the card; when a world is
// built afresh they are painted again.
export function* paintHerbal() {
  if (sheet?.image.data) return sheet;
  sheet?.dispose();
  sheet = null;
  const c = surfaceOf(side, side),
    grit = canvasOf('materials', [2 / 3, 1 / 3, 1 / 3, 1 / 3], 418, 418);
  for (const [i, [key, [x, y, w, h]]] of Object.entries(sprig).entries()) {
    c.save();
    c.translate(x * cell, y * cell);
    c.beginPath();
    c.rect(2, 2, w * cell - 4, h * cell - 4);
    c.clip();
    c.scale(cell / 512, cell / 512);
    painters[key](c, random(4211 + i * 131), grit);
    c.restore();
    yield;
  }
  sheet ??= yield* leafTexture(c, columns, Object.values(sprig));
  return sheet;
}
export function herbalSheet() {
  if (!sheet) for (const _ of paintHerbal());
  return sheet;
}

// The sheet of the present woods. On a phone its largest level is left out: there a sprig is painted four
// times as large as one of the herbal, and larger than the screen ever shows it.
let first;
export function treeSheet() {
  if (first || !compact) return (first ??= foliageSheet());
  const whole = foliageSheet(),
    [{ data, width, height }] = whole.mipmaps.slice(1);
  first = new T.DataTexture(data, width, height);
  first.mipmaps = whole.mipmaps.slice(1);
  for (const key of ['colorSpace', 'flipY', 'generateMipmaps', 'minFilter', 'magFilter', 'anisotropy'])
    first[key] = whole[key];
  first.needsUpdate = true;
  return first;
}
// The materials of the present woods, over another sheet. The edge of a leaf is worked out from the size of
// the sheet, so that has to be told as well.
function over(material, name, map = herbalSheet()) {
  const paint = material.onBeforeCompile;
  material.map = map;
  material.onBeforeCompile = (shader) => {
    paint(shader);
    shader.fragmentShader = shader.fragmentShader.replace(`vec2(${sheetSize.join('.,')}.)`,
      `vec2(${map.image.width}.,${map.image.height}.)`);
  };
  material.customProgramCacheKey = () => name;
  return material;
}
// In a crown seen from afar the trunk is painted with the leaves, but no sun shines through wood. What does
// not sway is wood.
function dense(material, name) {
  const paint = material.onBeforeCompile;
  material.onBeforeCompile = (shader) => {
    paint(shader);
    shader.vertexShader = 'varying float thin;\n' +
      shader.vertexShader.replace('ember=flex.y;', 'ember=flex.y; thin=smoothstep(0.,.06,flex.x);');
    shader.fragmentShader = 'varying float thin;\n' +
      shader.fragmentShader.replace('diffuseColor.rgb*backlight*(', 'diffuseColor.rgb*backlight*thin*(');
  };
  material.customProgramCacheKey = () => name;
  return material;
}
export const herbLeaf = (clock, sight) => dense(over(leafMaterial(clock, sight), 'herbLeaf'), 'herbLeaf');
export const treeLeaf = (clock, sight) =>
  dense(over(leafMaterial(clock, sight), 'treeLeaf', treeSheet()), 'treeLeaf');
export const treeCover = (clock) => over(coverMaterial(clock), 'treeCover', treeSheet());
export const herbCover = (clock) => over(coverMaterial(clock), 'herbCover');
// A sprig as the painters of cards write it down: the first sheet has five and a half rows, this one has
// four.
export const cut = Object.fromEntries(Object.entries(sprig).map(([key, [x, y, w, h]]) =>
  [key, [x, y * 1.375, w, h * 1.375]]));
