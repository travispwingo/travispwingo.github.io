import * as T from './lib/three.module.min.js';
import { random } from './realm.js';
import { canvasOf } from './gallery.js';

// Two hand-painted sheets shared by every spell, footprint of light and drifting leaf.
// Red holds heat: shadows stay deep in the school's colour, mid tones carry it, and highlights burn pale.
// That single ramp lets one flame serve fire, frostfire and shadow, all with the look of a painting.
const TAU = Math.PI * 2;
export const cells = [
  'glow', 'flame', 'lick', 'smoke', 'mist', 'streak', 'glint', 'shard',
  'leaf', 'ring', 'bubble', 'glyphA', 'glyphB', 'feather', 'flake', 'wings',
  'impact', 'claw', 'star', 'cross', 'petal', 'drop', 'crest', 'hammer', 'quill',
].reduce((map, name, i) => ({ ...map, [name]: i }), {});
export const floors = [
  'seal', 'rune', 'dawn', 'scorch', 'rime', 'shock', 'cracks', 'wreath',
].reduce((map, name, i) => ({ ...map, [name]: i }), { warning: 8, cone: 9, halo: 10 });

let rand;
const between = (a, b) => a + (b - a) * rand();
const grey = (heat, alpha) => {
  const n = Math.round(255 * Math.min(1, heat));
  return 'rgba(' + n + ',' + n + ',' + n + ',' + alpha + ')';
};
function dab(c, x, y, r, heat, alpha) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, grey(heat, alpha));
  g.addColorStop(0.45, grey(heat, alpha * 0.62));
  g.addColorStop(1, grey(heat, 0));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
// A tapered brush mark along a curve: thick in the middle, dry at both ends.
function mark(c, x0, y0, bx, by, x1, y1, width, heat, alpha = 1) {
  const left = [],
    right = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14,
      v = 1 - u;
    const x = v * v * x0 + 2 * v * u * bx + u * u * x1,
      y = v * v * y0 + 2 * v * u * by + u * u * y1;
    const dx = 2 * v * (bx - x0) + 2 * u * (x1 - bx),
      dy = 2 * v * (by - y0) + 2 * u * (y1 - by);
    const l = Math.hypot(dx, dy) || 1,
      w = width * 0.5 * Math.sin(Math.PI * (0.04 + 0.96 * u)) ** 0.8;
    left.push([x - (dy / l) * w, y + (dx / l) * w]);
    right.unshift([x + (dy / l) * w, y - (dx / l) * w]);
  }
  c.fillStyle = grey(heat, alpha);
  c.beginPath();
  for (const [x, y] of [...left, ...right]) c.lineTo(x, y);
  c.fill();
}
function shape(c, points, heat, alpha = 1) {
  c.fillStyle = grey(heat, alpha);
  c.beginPath();
  for (const [x, y] of points) c.lineTo(x, y);
  c.closePath();
  c.fill();
}
function spike(c, angle, inner, outer, width, heat, alpha = 1) {
  const x = Math.sin(angle),
    y = -Math.cos(angle),
    m = inner + (outer - inner) * 0.22;
  shape(
    c,
    [
      [x * inner, y * inner],
      [x * m + y * width, y * m - x * width],
      [x * outer, y * outer],
      [x * m - y * width, y * m + x * width],
    ],
    heat,
    alpha,
  );
}
function circle(c, r, width, heat, alpha = 1) {
  c.strokeStyle = grey(heat, alpha);
  c.lineWidth = width;
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.stroke();
}
// Angular strokes from an invented alphabet, chiselled with a bright heart.
function glyph(c, size, seed) {
  const pick = random(seed * 7919 + 11);
  const paths = [];
  for (let i = 0; i < 3; i++) {
    const x = (pick() - 0.5) * 0.7;
    paths.push([
      [x, -0.5 + pick() * 0.2],
      [(pick() - 0.5) * 0.9, (pick() - 0.5) * 0.4],
      [x * 0.4, 0.5 - pick() * 0.2],
    ]);
  }
  c.lineCap = 'round';
  c.lineJoin = 'miter';
  for (const [width, heat, alpha] of [[0.3, 0.35, 0.5], [0.15, 0.7, 1], [0.06, 1, 1]]) {
    c.strokeStyle = grey(heat, alpha);
    c.lineWidth = size * width;
    c.beginPath();
    c.moveTo(0, -size * 0.55);
    c.lineTo(0, size * 0.55);
    for (const [first, ...rest] of paths) {
      c.moveTo(first[0] * size, first[1] * size);
      for (const [x, y] of rest) c.lineTo(x * size, y * size);
    }
    c.stroke();
  }
}
// One tongue of fire: a round belly that swings once and tapers into a hooked tip.
function tongue(c, x, base, height, width, bend, heat, alpha) {
  const left = [],
    right = [];
  for (let i = 0; i <= 18; i++) {
    const u = i / 18,
      w = width * (1 - u) ** 0.85 * (0.62 + 1.5 * u * (1 - u) + 0.5 * u);
    const mid = x + bend * Math.sin(u * 3.6) * (0.35 + u) + bend * 0.7 * u * u;
    left.push([mid - w, base - height * u + 9 * Math.sin((x + 1) * u * 0.4)]);
    right.unshift([mid + w, base - height * u]);
  }
  shape(c, [...left, ...right], heat, alpha);
}
// Licks of fire: broad dark strokes first, then ever smaller and hotter ones on top.
function flame(c, lean) {
  dab(c, 0, 52, 72, 0.36, 0.7);
  for (const [heat, scale, alpha] of [
    [0.2, 1, 0.62],
    [0.4, 0.86, 0.72],
    [0.6, 0.68, 0.85],
    [0.82, 0.48, 0.9],
    [1, 0.29, 0.95],
  ])
    for (const [x, tall, wide, bend] of [
      [-46, 118, 25, -13],
      [44, 134, 24, 15],
      [-22, 168, 31, 15],
      [22, 152, 29, -17],
      [0, 208, 37, 21],
    ])
      tongue(
        c, x * scale ** 0.6, 100 - 10 * (1 - scale) - Math.abs(x) * 0.3, tall * scale * between(0.9, 1.06),
        wide * scale ** 0.7, bend * lean * scale + between(-3, 3), heat, alpha,
      );
  dab(c, 0, 66, 40, 1, 0.5);
}
// Rounded billows lit from the upper left like the clouds on the title screen.
function billow(c, count, spread, softness) {
  const puffs = Array.from({ length: count }, () => {
    const a = rand() * TAU,
      r = spread * Math.sqrt(rand());
    return [Math.cos(a) * r, Math.sin(a) * r * 0.86, between(22, 42)];
  });
  for (const [x, y, r] of puffs) dab(c, x + 6, y + 8, r * 1.25, 0.16, softness);
  for (const [x, y, r] of puffs) dab(c, x, y, r, 0.42, softness);
  for (const [x, y, r] of puffs) dab(c, x - r * 0.3, y - r * 0.36, r * 0.62, 0.82, softness * 0.8);
}
const paint = {
  glow(c) {
    dab(c, 0, 0, 126, 0.55, 0.34);
    dab(c, 0, 0, 78, 0.78, 0.5);
    dab(c, 0, 0, 34, 1, 1);
  },
  flame: (c) => flame(c, 1),
  lick: (c) => flame(c, -1.25),
  smoke: (c) => billow(c, 17, 62, 0.62),
  mist(c) {
    c.scale(1, 0.46);
    billow(c, 26, 78, 0.24);
  },
  streak(c) {
    mark(c, -124, 0, 0, 0, 124, 0, 46, 0.4, 0.3);
    mark(c, -112, 0, 20, 0, 122, 0, 22, 0.72, 0.75);
    mark(c, -64, 0, 50, 0, 118, 0, 10, 1);
  },
  glint(c) {
    dab(c, 0, 0, 52, 0.6, 0.55);
    for (let i = 0; i < 8; i++) spike(c, (i * TAU) / 8, 0, i % 2 ? 46 : 120, i % 2 ? 6 : 10, 0.75, 0.75);
    for (let i = 0; i < 4; i++) spike(c, (i * TAU) / 4, 0, 88, 4, 1);
    dab(c, 0, 0, 20, 1, 1);
  },
  shard(c) {
    shape(c, [[-6, -118], [34, -34], [26, 62], [2, 112], [-28, 56], [-34, -26]], 0.44, 0.96);
    shape(c, [[-6, -118], [34, -34], [6, 6], [2, 112], [26, 62], [34, -34]], 0.68, 0.9);
    shape(c, [[-6, -118], [-34, -26], [-10, -16]], 0.95);
    shape(c, [[-34, -26], [-10, -16], [2, 112], [-28, 56]], 0.3, 0.95);
    mark(c, -6, -112, 8, -30, 5, 8, 7, 1);
    mark(c, 5, 8, 12, 50, 3, 104, 5, 1);
  },
  // An oak leaf cut from the painted canopy's own lobes, with a pale midrib.
  leaf(c) {
    const lobes = [
      [
        0, -112,
      ], [
        14, -86,
      ], [38, -82], [30, -56], [62, -44], [46, -20], [74, 4], [44, 18], [54, 44], [22, 44], [6, 74],
    ];
    const outline = [...lobes, ...lobes.slice(1).reverse().map(([x, y]) => [-x, y])];
    shape(c, outline.map(([x, y]) => [x * 1.06, y * 1.05 + 3]), 0.12);
    shape(c, outline, 0.5);
    shape(c, [...lobes, [0, 0]], 0.34);
    for (const side of [-1, 1])
      for (let i = 0; i < 4; i++)
        mark(
          c,
          0,
          48 - i * 34,
          side * 20,
          26 - i * 34,
          side * (62 - i * 10),
          0 - i * 26,
          7,
          side < 0 ? 0.76 : 0.55,
        );
    mark(c, 2, 118, 3, 20, 0, -100, 8, 0.86);
  },
  ring(c) {
    for (let i = 0; i < 90; i++) {
      const a = rand() * TAU,
        r = between(76, 104);
      c.strokeStyle = grey(between(0.4, 0.9), 0.22);
      c.lineWidth = between(2, 9);
      c.beginPath();
      c.arc(0, 0, r, a, a + between(0.3, 1.1));
      c.stroke();
    }
    circle(c, 108, 9, 0.75, 0.85);
    circle(c, 110, 4, 1);
  },
  bubble(c) {
    dab(c, 0, 0, 74, 0.35, 0.34);
    circle(c, 58, 10, 0.5, 0.85);
    circle(c, 60, 4, 0.9);
    mark(c, -38, -18, -34, -40, -10, -44, 14, 1);
    dab(c, 26, 28, 14, 0.9, 0.7);
  },
  glyphA: (c) => glyph(c, 150, 5),
  glyphB: (c) => glyph(c, 150, 12),
  feather(c) {
    for (let i = 0; i < 17; i++)
      for (const side of [-1, 1]) {
        const y = 62 - i * 10,
          w = 40 * Math.sin(Math.PI * (0.14 + i * 0.05));
        mark(c, 0, y, side * w * 0.7, y - 6, side * w, y - 30, 14, side < 0 ? 0.74 : 0.46);
      }
    mark(c, 4, 118, -4, 0, 0, -116, 8, 0.98);
  },
  flake(c) {
    dab(c, 0, 0, 62, 0.7, 0.42);
    for (let i = 0; i < 6; i++) {
      c.rotate(TAU / 6);
      mark(c, 0, 0, 0, -40, 0, -84, 12, 0.9, 0.9);
      for (const side of [-1, 1]) mark(c, 0, -42, side * 10, -52, side * 24, -64, 8, 0.8, 0.85);
    }
    dab(c, 0, 0, 24, 1, 1);
  },
  wings(c) {
    for (const side of [-1, 1]) {
      const wing = [
        [4, 6],
        [30, -58],
        [78, -84],
        [108, -64],
        [98, -22],
        [58, 6],
        [76, 34],
        [62, 72],
        [32, 70],
        [8, 34],
      ];
      shape(c, wing.map(([x, y]) => [x * side * 1.04, y * 1.04]), 0.06);
      shape(c, wing.map(([x, y]) => [side * (x * 0.86 + 7), y * 0.84]), 0.56);
      for (let i = 0; i < 5; i++)
        mark(c, side * 10, 4, side * 40, -30 + i * 14, side * (92 - i * 9), -58 + i * 28, 9, 0.8);
      dab(c, side * 84, -58, 16, 1, 0.9);
      dab(c, side * 54, 52, 12, 1, 0.9);
    }
    mark(c, 0, -40, 0, 0, 0, 52, 15, 0.1);
  },
  impact(c) {
    dab(c, 0, 0, 96, 0.5, 0.62);
    for (let i = 0; i < 19; i++)
      spike(c, i * 2.4, between(6, 24), between(62, 122), between(5, 13), between(0.45, 0.85), 0.8);
    for (let i = 0; i < 9; i++) spike(c, i * 2.4 + 0.3, 0, between(42, 84), between(5, 9), 1, 0.95);
    dab(c, 0, 0, 38, 1, 1);
  },
  claw(c) {
    for (let i = -1; i <= 1; i++) {
      mark(c, i * 44 + 34, -106, i * 40 - 18, -10, i * 42 - 34, 106, 30, 0.34, 0.75);
      mark(c, i * 44 + 31, -98, i * 40 - 16, -10, i * 42 - 30, 96, 17, 0.72);
      mark(c, i * 44 + 27, -84, i * 40 - 14, -10, i * 42 - 26, 80, 7, 1);
    }
  },
  star(c) {
    const five = (r) =>
      Array.from({ length: 10 }, (_, i) => {
        const a = (i * TAU) / 10,
          q = i % 2 ? r * 0.44 : r;
        return [Math.sin(a) * q, -Math.cos(a) * q];
      });
    dab(c, 0, 0, 124, 0.5, 0.42);
    shape(c, five(100), 0.24);
    shape(c, five(86), 0.62);
    shape(c, five(58), 1);
  },
  cross(c) {
    dab(c, 0, 0, 116, 0.55, 0.45);
    for (const [r, w, heat] of [[86, 25, 0.35], [80, 17, 0.7], [70, 8, 1]])
      for (let i = 0; i < 4; i++) spike(c, (i * TAU) / 4, -14, r, w, heat);
  },
  petal(c) {
    mark(c, 0, 100, -58, 0, 0, -104, 96, 0.36);
    mark(c, 2, 90, 48, 0, 0, -92, 56, 0.64);
    mark(c, 0, 82, 10, 0, 0, -74, 15, 0.95);
  },
  drop(c) {
    shape(c, [[0, -108], [26, -34], [44, 18], [32, 62], [0, 78], [-32, 62], [-44, 18], [-26, -34]], 0.38);
    dab(c, 4, 26, 46, 0.7, 0.9);
    mark(c, -14, -24, -28, 16, -12, 46, 12, 1);
  },
  // The winged sun of the royal cloak, lifted off its blue cloth by the warmth of the thread.
  crest(c) {
    const art = canvasOf('materials', [0.379, 0.69, 0.242, 0.268], 227, 251);
    const pen = art.getContext('2d'),
      image = pen.getImageData(0, 0, art.width, art.height),
      { data } = image;
    for (let i = 0; i < data.length; i += 4) {
      const gold = Math.max(0, Math.min(1, (data[i] - data[i + 2] - 24) / 60));
      data[i] = data[i + 1] = data[i + 2] = Math.min(255, data[i] * 1.05);
      data[i + 3] = gold * 255;
    }
    pen.putImageData(image, 0, 0);
    c.drawImage(art, -113, -125);
  },
  hammer(c) {
    dab(c, 0, -44, 84, 0.6, 0.5);
    shape(c, [[-9, -40], [9, -40], [11, 108], [0, 118], [-11, 108]], 0.4);
    shape(c, [[-3, -40], [4, -40], [4, 104], [-3, 104]], 0.85);
    shape(
      c,
      [
        [-72, -88],
        [-50, -80],
        [50, -80],
        [72, -88],
        [78, -44],
        [72, 0],
        [50, -8],
        [-50, -8],
        [-72, 0],
        [-78, -44],
      ],
      0.34,
    );
    shape(c, [[-64, -76], [-46, -70], [46, -70], [64, -76], [68, -48], [-68, -48]], 0.95);
    shape(c, [[-68, -44], [68, -44], [64, -12], [46, -18], [-46, -18], [-64, -12]], 0.62);
    for (let i = 0; i < 4; i++) spike(c, (i * TAU) / 4, 0, 20, 5, 1);
  },
  // A long feather of a wing: the quill to the left, the tip to the right, each barb a stroke of its own.
  quill(c) {
    mark(c, -122, 4, 0, -34, 124, 10, 60, 0.5, 0.5);
    for (let i = 0; i < 26; i++)
      for (const side of [-1, 1]) {
        const u = i / 25,
          x = -104 + u * 206,
          y = 4 - 22 * Math.sin(Math.PI * (0.08 + u * 0.84)) + 8 * u,
          w = (side < 0 ? 21 : 33) * Math.sin(Math.PI * (0.1 + u * 0.78)) ** 0.7;
        mark(c, x, y, x + 13, y + side * w * 0.6, x + 34, y + side * w, 9, side < 0 ? 0.86 : 0.6 - 0.12 * (i % 3), 0.95);
      }
    mark(c, -124, 6, 0, -38, 122, 8, 6, 1);
  },
};
// Curling gold inlay between two rims, after the dais on the title screen.
function inlay(c, inner, outer, points) {
  const middle = (inner + outer) / 2,
    gap = (outer - inner) / 2;
  for (const [r, w] of [[outer, 5], [outer + 7, 2], [inner, 3.5]]) {
    circle(c, r, w + 5, 0.24, 0.55);
    circle(c, r, w, 0.82);
  }
  const step = TAU / points;
  for (let i = 0; i < points; i++)
    for (const side of [-1, 1])
      for (const [w, heat] of [[9, 0.3], [4.5, 0.95]]) {
        c.strokeStyle = grey(heat, heat < 0.5 ? 0.5 : 1);
        c.lineWidth = w;
        c.lineCap = 'round';
        c.beginPath();
        for (let k = 0; k <= 26; k++) {
          const u = k / 26,
            curl = Math.max(0, u - 0.52) * 11,
            r = middle + side * gap * (0.62 * Math.sin(u * 4.4) * (1 - 0.72 * Math.max(0, u - 0.5) * 2) + 0.12 * Math.sin(curl));
          const a = i * step + side * step * (0.1 + 0.36 * Math.min(u, 0.68) + 0.045 * Math.sin(curl));
          c.lineTo(Math.sin(a) * r, -Math.cos(a) * r);
        }
        c.stroke();
      }
  for (let i = 0; i < points; i++) {
    c.save();
    c.rotate(i * step);
    c.translate(0, -middle);
    for (const [r, w, heat] of [[gap * 1.75, 15, 0.28], [gap * 1.5, 10, 0.85], [gap, 4, 1]])
      for (let k = 0; k < 4; k++) spike(c, (k * TAU) / 4, 0, r * (k % 2 ? 0.8 : 1), w, heat);
    c.restore();
  }
}
const ground = {
  seal(c) {
    inlay(c, 176, 212, 4);
    for (let i = 0; i < 4; i++) {
      c.save();
      c.rotate(((i + 0.5) * TAU) / 4);
      shape(c, [[0, -138], [22, -172], [0, -162], [-22, -172]], 0.95);
      c.restore();
    }
  },
  rune(c) {
    dab(c, 0, 0, 236, 0.45, 0.3);
    inlay(c, 204, 236, 6);
    for (let i = 0; i < 12; i++) {
      c.save();
      c.rotate((i * TAU) / 12);
      c.translate(0, -168);
      glyph(c, 36, i + 3);
      c.restore();
    }
    circle(c, 138, 3, 0.8);
    circle(c, 74, 3, 0.8);
    // Two interlaced squares hold the heart of the circle.
    for (const [w, heat, alpha] of [[9, 0.3, 0.5], [3.5, 0.95, 1]]) {
      c.strokeStyle = grey(heat, alpha);
      c.lineWidth = w;
      for (const turn of [0, TAU / 8]) {
        c.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = turn + (i * TAU) / 4;
          c.lineTo(Math.sin(a) * 137, -Math.cos(a) * 137);
        }
        c.closePath();
        c.stroke();
      }
    }
    for (let i = 0; i < 8; i++) spike(c, (i * TAU) / 8, 4, i % 2 ? 42 : 66, 7, 0.95);
  },
  dawn(c) {
    dab(c, 0, 0, 244, 0.5, 0.45);
    inlay(c, 190, 224, 8);
    for (let i = 0; i < 32; i++)
      spike(c, (i * TAU) / 32, 104, i % 2 ? 148 : 182, 7, i % 2 ? 0.6 : 0.85, 0.85);
    circle(c, 104, 4, 0.95);
    c.save();
    c.scale(0.78, 0.78);
    paint.crest(c);
    c.restore();
  },
  scorch(c) {
    for (let i = 0; i < 80; i++) {
      const a = rand() * TAU,
        r = 150 * rand() ** 0.7;
      dab(c, Math.cos(a) * r, Math.sin(a) * r, between(26, 74), 0.03, 0.34);
    }
    for (let i = 0; i < 26; i++) spike(c, rand() * TAU, 60, between(150, 236), between(8, 20), 0.03, 0.36);
    // Cinders still glowing in the char.
    for (let i = 0; i < 70; i++) {
      const a = i * 2.4,
        r = 168 * rand() ** 0.8,
        x = Math.cos(a) * r,
        y = Math.sin(a) * r;
      dab(c, x, y, between(9, 24), 0.6, 0.5);
      mark(
        c,
        x,
        y,
        x + between(-9, 9),
        y + between(-9, 9),
        x + between(-24, 24),
        y + between(-24, 24),
        between(3, 8),
        1,
        0.9,
      );
    }
    dab(c, 0, 0, 90, 0.7, 0.55);
  },
  // Ferns of frost, each growing outward from the blow.
  rime(c) {
    dab(c, 0, 0, 246, 0.42, 0.74);
    dab(c, 0, 0, 150, 0.6, 0.5);
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4,
        r = 172 * Math.sqrt(i / 46);
      c.save();
      c.rotate(a);
      c.translate(0, -r);
      c.rotate(between(-0.3, 0.3));
      const long = between(44, 78);
      mark(c, 0, 0, between(-9, 9), -long / 2, 0, -long, 6, 0.8, 0.75);
      for (let k = 1; k < 6; k++)
        for (const side of [-1, 1]) {
          const y = (-long * k) / 6.5,
            w = 24 * Math.sin((k / 6) * Math.PI) + 4;
          mark(c, 0, y, side * w * 0.6, y - w * 0.3, side * w, y - w * 0.95, 4, k % 2 ? 0.92 : 0.66, 0.7);
        }
      c.restore();
    }
  },
  shock(c) {
    for (let i = 0; i < 170; i++) spike(
      c,
      rand() * TAU,
      between(130, 190),
      between(214, 240),
      between(2, 8),
      between(0.3, 0.8),
      0.32,
    );
    circle(c, 218, 22, 0.55, 0.35);
    circle(c, 226, 11, 0.82, 0.8);
    circle(c, 229, 4, 1);
  },
  cracks(c) {
    dab(c, 0, 0, 200, 0.05, 0.6);
    const paths = Array.from({ length: 11 }, (_, i) => {
      let a = (i * TAU) / 11 + between(-0.18, 0.18);
      const path = [[0, 0]];
      for (let k = 0; k < 7; k++) {
        const [x, y] = path.at(-1),
          reach = between(20, 40);
        path.push([x + Math.cos(a) * reach, y + Math.sin(a) * reach]);
        a += between(-0.6, 0.6);
      }
      return path;
    });
    for (const [width, heat] of [[12, 0.03], [5, 0.62], [2, 1]])
      for (const path of paths) {
        const wide = ([x, y], i) => {
          const [ax, ay] = path[Math.max(0, i - 1)],
            [bx, by] = path[Math.min(7, i + 1)];
          const l = Math.hypot(bx - ax, by - ay),
            w = width * (1 - i / 7) ** 0.7;
          return [x, y, (-(by - ay) / l) * w, ((bx - ax) / l) * w];
        };
        const sides = path.map(wide);
        shape(
          c,
          [
            ...sides.map(([x, y, p, q]) => [x + p, y + q]),
            ...sides.reverse().map(([x, y, p, q]) => [x - p, y - q]),
          ],
          heat,
          0.95,
        );
      }
  },
  wreath(c) {
    dab(c, 0, 0, 230, 0.4, 0.3);
    for (const [r, w, heat] of [[196, 15, 0.26], [196, 7, 0.62], [182, 3, 0.85]]) circle(c, r, w, heat, 0.95);
    for (let i = 0; i < 26; i++) {
      c.save();
      c.rotate((i * TAU) / 26);
      c.translate(0, i % 2 ? -214 : -172);
      c.rotate(i % 2 ? 1.05 : 2.1);
      c.scale(0.25, 0.31);
      paint.petal(c);
      c.restore();
    }
  },
};
let sheets;
export function brushes() {
  if (sheets) return sheets;
  rand = random(4127);
  const sheet = (list, columns, rows, size) => {
    const canvas = document.createElement('canvas');
    canvas.width = columns * size;
    canvas.height = rows * size;
    const c = canvas.getContext('2d');
    Object.values(list).forEach((draw, i) => {
      c.save();
      c.beginPath();
      c.rect((i % columns) * size, Math.floor(i / columns) * size, size, size);
      c.clip();
      c.translate(((i % columns) + 0.5) * size, (Math.floor(i / columns) + 0.5) * size);
      draw(c);
      c.restore();
    });
    const map = new T.CanvasTexture(canvas);
    map.anisotropy = 4;
    return map;
  };
  sheets = { sprites: sheet(paint, 8, 4, 256), ground: sheet(ground, 4, 2, 512) };
  return sheets;
}
// Shared by every painted spell shader. `gain` cools a particle as it ages.
export const ramp = `
  vec3 ramp(vec3 tint,float heat,float gain){
    float h=heat*gain,peak=max(tint.r,max(tint.g,tint.b))+.0001;
    // Deepen the hue first: tone mapping pales anything bright, and pale magic looks weak.
    tint=mix(tint,tint*tint/peak,.62);
    vec3 col=mix(tint*tint*.2,tint*1.12,smoothstep(.04,.58,h));
    col=mix(col,(tint*.86+.14*peak)*1.9,smoothstep(.6,.96,h));
    return mix(col,(tint*.5+.5*peak)*2.7,smoothstep(1.,1.24,h));
  }
`;
