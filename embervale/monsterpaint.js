// The skins of monsters, painted at the title painting's own colours. Nothing here needs three.js, so it is done beside
// the page (painters.js), and monsterhide.js lays it on the bodies.
import { bytesOf } from './brushwork.js';
import { canvasOf } from './gallery.js';
import { hash } from './rulers.js';

// Sixteen brushed surfaces share one texture, so a whole creature is a single draw.
// Most are the title painting's own brushwork, recoloured by brightness.
export const paint = {
  plate: 0,
  steel: 1,
  gold: 2,
  bone: 3,
  cloth: 4,
  banner: 5,
  fur: 6,
  bark: 7,
  rock: 8,
  magma: 9,
  ice: 10,
  leaf: 11,
  hide: 12,
  rust: 13,
  rune: 14,
  leather: 15,
};
export const cell = 384;
const tile = (column, row, trim = 0.004) => [
  column / 3 + trim,
  row / 3 + trim,
  1 / 3 - 2 * trim,
  1 / 3 - 2 * trim,
];
const rgb = (hex) => [hex >> 16, (hex >> 8) & 255, hex & 255];

// Map the light and dark of a painting onto a new palette, dark to pale.
function recolour(canvas, palette) {
  const ctx = canvas.getContext('2d'),
    image = ctx.getImageData(0, 0, canvas.width, canvas.height),
    { data } = image;
  const value = new Float32Array(data.length / 4);
  for (let i = 0; i < value.length; i++)
    value[i] = data[i * 4] * 0.3 + data[i * 4 + 1] * 0.59 + data[i * 4 + 2] * 0.11;
  const sorted = Float32Array.from(value).sort(),
    low = sorted[Math.floor(sorted.length * 0.02)],
    high = sorted[Math.floor(sorted.length * 0.985)];
  const stops = palette.map(rgb);
  for (let i = 0; i < value.length; i++) {
    const u = Math.min(0.9999, Math.max(0, (value[i] - low) / (high - low))) * (stops.length - 1),
      k = Math.floor(u);
    for (let c = 0; c < 3; c++) data[i * 4 + c] = stops[k][c] + (stops[k + 1][c] - stops[k][c]) * (u - k);
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
const plaster = (palette, rect = tile(2, 1)) => recolour(canvasOf('materials', rect, cell, cell), palette);
const strokes = (ctx, count, draw) => {
  for (let i = 0; i < count; i++) {
    ctx.save();
    draw((n) => hash(i * 13.7 + n * 3.3), i);
    ctx.restore();
  }
};

// Broken cells with a bright or molten seam between them.
function shattered(canvas, cells, colour) {
  const ctx = canvas.getContext('2d'),
    image = ctx.getImageData(0, 0, cell, cell),
    { data } = image;
  const seeds = Array.from({ length: cells }, (_, i) => [
    hash(i + 0.3) * cell,
    hash(i + 71.9) * cell,
    hash(i + 9.1),
  ]);
  for (let y = 0; y < cell; y++)
    for (let x = 0; x < cell; x++) {
      const px = x + 9 * Math.sin(y * 0.061) + 4 * Math.sin(y * 0.23),
        py = y + 9 * Math.sin(x * 0.053) + 4 * Math.cos(x * 0.19);
      let a = 1e9,
        b = 1e9,
        face = 0,
        across = 0;
      for (const [sx, sy, id] of seeds) {
        const d = (px - sx) ** 2 + (py - sy) ** 2;
        if (d < a) {
          b = a;
          a = d;
          face = id;
          across = (px - sx + py - sy) / 60;
        } else if (d < b) b = d;
      }
      const i = (y * cell + x) * 4;
      colour(data, i, Math.sqrt(b) - Math.sqrt(a), face, across);
    }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function oakLeaf(ctx, length, inner, outer) {
  const edge = [
    [0, 0.05],
    [0.16, 0.1],
    [0.24, 0.27],
    [0.34, 0.15],
    [0.46, 0.36],
    [0.57, 0.18],
    [0.7, 0.31],
    [0.8, 0.13],
    [1, 0],
  ];
  const shade = ctx.createLinearGradient(0, 0, length, 0);
  shade.addColorStop(0, inner);
  shade.addColorStop(1, outer);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (const s of [1, -1]) {
    const run = s > 0 ? edge : [...edge].reverse();
    for (const [x, y] of run) ctx.lineTo(x * length, y * length * s * 0.9);
  }
  ctx.closePath();
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(66,14,18,.75)';
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle = 'rgba(255,226,120,.3)';
  ctx.fillRect(0, -length * 0.4, length, length * 0.4);
  ctx.strokeStyle = 'rgba(255,220,130,.8)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-length * 0.1, 0);
  ctx.lineTo(length, 0);
  for (const x of [0.2, 0.42, 0.62])
    for (const s of [1, -1]) {
      ctx.moveTo(x * length, 0);
      ctx.lineTo((x + 0.14) * length, 0.24 * length * s);
    }
  ctx.stroke();
}

const recipes = {
  // The gilded panel sits dark and cold so the scrollwork carries the light.
  plate() {
    const canvas = canvasOf('materials', tile(0, 2), cell, cell),
      ctx = canvas.getContext('2d'),
      image = ctx.getImageData(0, 0, cell, cell),
      { data } = image;
    for (let i = 0; i < data.length; i += 4) {
      const [r, g, b] = data.subarray(i, i + 3),
        gilt = Math.min(1, Math.max(0, (r - b - 28) / 50)),
        v = (r + g + b) / 765,
        steel = [18 + 168 * v * v + 24 * v, 18 + 158 * v * v + 32 * v, 38 + 160 * v * v + 62 * v];
      for (let k = 0; k < 3; k++)
        data[i + k] = steel[k] + (Math.min(255, data[i + k] * 1.08) - steel[k]) * gilt;
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  },
  steel() {
    const canvas = plaster([0x23253a, 0x4b526b, 0x79839c, 0xa4aec2, 0xe4e8ee]),
      ctx = canvas.getContext('2d');
    strokes(ctx, 90, (r) => {
      ctx.globalAlpha = 0.12 + 0.3 * r(1);
      ctx.strokeStyle = r(2) > 0.45 ? '#e9f0ff' : '#1c1d30';
      ctx.lineWidth = 0.8 + 2.2 * r(3);
      ctx.translate(r(4) * cell, r(5) * cell);
      ctx.rotate(0.9 + r(6) * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(20 + 70 * r(7), 5);
      ctx.stroke();
    });
    return canvas;
  },
  gold: () => plaster([0x2e1012, 0x8a4212, 0xd98a18, 0xffc23c, 0xfff0a8]),
  bone: () => plaster([0x6b4238, 0xa87f5e, 0xdcbb88, 0xf4e0b2, 0xfffbe2]),
  cloth: () => plaster([0x40404c, 0x767482, 0xaaa6b0, 0xd8d3d6, 0xffffff], [0.385, 0.9, 0.062, 0.085]),
  // Grave cloth for the dead courts: a crowned skull in tarnished gold between two worked borders.
  banner() {
    const canvas = plaster([0x140a24, 0x2c1748, 0x4a2a72, 0x6e4698, 0x9468b8], [0.385, 0.9, 0.062, 0.085]),
      ctx = canvas.getContext('2d');
    const border = recolour(
      canvasOf('materials', [0.342, 0.672, 0.038, 0.322], 40, cell),
      [0x120820, 0x3a2030, 0x9a6420, 0xe8b048, 0xffe9a8],
    );
    ctx.drawImage(border, 0, 0);
    ctx.drawImage(border, cell - 40, 0);
    const half = [
      'M0 -30Q44 -32 48 6Q48 26 32 34L30 52L18 46L12 58L0 50Z',
      'M0 -40H46L58 -92L36 -66L24 -104L12 -70L0 -116Z',
      'M0 66L16 84L0 132Z',
      'M22 74Q52 66 66 34Q72 78 34 96Z',
    ];
    const holes = ['M8 4Q20 -8 34 4Q32 22 16 20Z', 'M0 22L7 36H0Z'];
    // Shadow, lit upper lip, then beaten gold cut from the same painting as every other fitting.
    const beaten = ctx.createPattern(recipes.gold(), 'repeat');
    for (const [drop, tone, line] of [
      [3, '#0a0414', 9],
      [-2, '#fff0b4', 0],
      [0, beaten, 0],
    ])
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(cell / 2, cell * 0.48 + drop);
        ctx.scale(side * 1.05, 1.05);
        ctx.fillStyle = ctx.strokeStyle = tone;
        ctx.lineWidth = line;
        for (const d of half) {
          const path = new Path2D(d);
          if (line) ctx.stroke(path);
          ctx.fill(path);
        }
        ctx.fillStyle = '#1a0c2c';
        if (tone === beaten) for (const d of holes) ctx.fill(new Path2D(d));
        ctx.restore();
      }
    return canvas;
  },
  fur() {
    const canvas = plaster([0x3b3440, 0x5a4f5b, 0x7b6d73]),
      ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    strokes(ctx, 1500, (r, i) => {
      const y = ((i / 1500) * 1.15 - 0.1) * cell,
        light = r(1);
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle =
        light > 0.72 ? '#fff6e6' : light > 0.42 ? '#c3b4b0' : light > 0.18 ? '#87777f' : '#443949';
      ctx.lineWidth = 2 + 3.4 * r(2);
      ctx.beginPath();
      ctx.moveTo(r(3) * cell, y);
      ctx.quadraticCurveTo(r(3) * cell + 8, y + 16, r(3) * cell + 26 * (r(4) - 0.5), y + 28 + 24 * r(5));
      ctx.stroke();
    });
    return canvas;
  },
  bark: () =>
    recolour(
      canvasOf('materials', tile(0, 1), cell, cell),
      [0x1c1018, 0x4a2a24, 0x80513a, 0xb98658, 0xf0cf96],
    ),
  rock: () =>
    plaster([0x2a2438, 0x57506c, 0x86809c, 0xaba6ba, 0xdcd8df], [2 / 3 + 0.01, 1 / 3 + 0.01, 0.2, 0.2]),
  magma: () =>
    shattered(plaster([0x120b14, 0x2a1b22, 0x46303a, 0x6b4c4c]), 17, (d, i, seam, face) => {
      const hot = Math.max(0, 1 - seam / 8),
        warm = Math.max(0, 1 - seam / 26);
      const lit = [255, 60 + 190 * hot ** 1.5, 12 + 110 * hot ** 4];
      for (let k = 0; k < 3; k++) {
        const stone = d[i + k] * (0.75 + 0.5 * face) + warm * warm * [92, 18, 0][k];
        d[i + k] = hot > 0 ? stone + (lit[k] - stone) * Math.min(1, hot * 1.9) : stone;
      }
    }),
  ice: () =>
    shattered(plaster([0x6f86b8, 0x9fbce0, 0xc6e2f4, 0xf2fcff]), 24, (d, i, seam, face, across) => {
      const edge = Math.max(0, 1 - seam / 5),
        k = 0.62 + 0.42 * face + 0.26 * across;
      for (let c = 0; c < 3; c++) d[i + c] = Math.min(255, d[i + c] * k + (255 - d[i + c] * k) * edge * 0.75);
    }),
  leaf() {
    const canvas = document.createElement('canvas'),
      ctx = canvas.getContext('2d');
    canvas.width = canvas.height = cell;
    const hues = ['#8e1f1a', '#c23a17', '#de6a1b', '#a92a1c', '#ec9a2c', '#d4511a'];
    strokes(ctx, 26, (r, i) => {
      const a = i * 2.4,
        reach = (1 - i / 26) * cell * 0.27;
      ctx.translate(cell / 2 + Math.cos(a) * reach, cell / 2 + Math.sin(a) * reach);
      ctx.rotate(a + r(1) - 0.5);
      oakLeaf(ctx, cell * (0.18 + 0.08 * r(2)), '#5a1420', hues[i % hues.length]);
    });
    return canvas;
  },
  hide: () => {
    const canvas = plaster(
        [0x6a5560, 0xa08d8e, 0xc4b7ae, 0xdcd3c6, 0xf6f0e2],
        [2 / 3 + 0.02, 0.5, 0.15, 0.15],
      ),
      ctx = canvas.getContext('2d');
    strokes(ctx, 60, (r) => {
      ctx.globalAlpha = 0.13;
      ctx.fillStyle = r(1) > 0.5 ? '#6b3246' : '#fff8dd';
      ctx.beginPath();
      ctx.ellipse(r(2) * cell, r(3) * cell, 8 + 26 * r(4), 5 + 14 * r(5), r(6) * 3, 0, 7);
      ctx.fill();
    });
    return canvas;
  },
  rust() {
    const canvas = plaster([0x17141e, 0x33303c, 0x55515b, 0x777077, 0xb0a69c]),
      ctx = canvas.getContext('2d');
    strokes(ctx, 60, (r) => {
      const [x, y, s] = [r(1) * cell, r(2) * cell, 14 + 62 * r(3) ** 2];
      const stain = ctx.createRadialGradient(x, y, 0, x, y, s);
      stain.addColorStop(0, r(4) > 0.5 ? 'rgba(168,84,38,.6)' : 'rgba(88,44,34,.7)');
      stain.addColorStop(0.6, 'rgba(120,60,36,.3)');
      stain.addColorStop(1, 'rgba(120,60,36,0)');
      ctx.fillStyle = stain;
      ctx.fillRect(x - s, y - s, s * 2, s * 2);
    });
    return canvas;
  },
  // A sword laid along the tile: dark fuller, bright bevels and letters that the shader sets alight.
  rune() {
    const canvas = plaster([0x23273a, 0x363c55, 0x4b5470, 0x606a86]),
      ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(8,8,24,.6)';
    ctx.fillRect(cell * 0.34, 0, cell * 0.32, cell);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const glyphs = [
      [0, 0, 0, 4, 0, 1, 2, 0, 0, 2, 2, 3],
      [0, 0, 1, 2, 2, 0, 1, 2, 1, 4],
      [0, 0, 0, 4, 2, 0, 2, 4, 0, 2, 2, 2],
      [0, 1, 1, 0, 2, 1, 1, 0, 1, 4, 0, 3, 2, 3],
      [0, 0, 2, 2, 2, 2, 0, 4, 1, 1, 1, 3],
      [0, 4, 1, 0, 2, 4, 1, 0, 0, 2, 2, 2],
    ];
    glyphs.forEach((g, n) => {
      ctx.beginPath();
      for (let i = 0; i < g.length; i += 4) {
        const at = (x, y) => [cell * (0.42 + 0.08 * x), (cell * (n + 0.18 + y * 0.155)) / 6];
        if (g[i + 2] === undefined) continue;
        ctx.moveTo(...at(g[i], g[i + 1]));
        ctx.lineTo(...at(g[i + 2], g[i + 3]));
      }
      ctx.stroke();
    });
    return canvas;
  },
  leather: () =>
    recolour(
      canvasOf('materials', [0.02, 0.36, 0.12, 0.12], cell, cell),
      [0x1d1015, 0x3e2320, 0x68402f, 0x9c6a45],
    ),
};
export const paintSkin = (name) => bytesOf(recipes[name]());
