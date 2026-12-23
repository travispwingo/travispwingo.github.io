// The painter's smallest tools for the woods: a canvas, one leaf in three planes of paint, and the pigments.
export const tau = Math.PI * 2;

export const surfaceOf = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.lineCap = c.lineJoin = 'round';
  return c;
};

// Outlines grow from the stalk at (0,0) to the tip at (0,-1). Only the right half is listed.
const outlines = {
  oak: [
    [0.03, -0.06],
    [0.13, -0.13],
    [0.2, -0.2],
    [0.11, -0.28],
    [0.27, -0.35],
    [0.35, -0.45],
    [0.17, -0.48],
    [0.33, -0.58],
    [0.36, -0.7],
    [0.17, -0.7],
    [0.2, -0.84],
    [0.12, -0.96],
  ],
  maple: [
    [0.03, -0.1],
    [0.24, -0.03],
    [0.22, -0.15],
    [0.5, -0.2],
    [0.43, -0.32],
    [0.62, -0.52],
    [0.45, -0.5],
    [0.42, -0.62],
    [0.22, -0.48],
    [0.26, -0.72],
    [0.13, -0.72],
  ],
  birch: [
    [0.08, -0.08],
    [0.27, -0.24],
    [0.24, -0.29],
    [0.33, -0.42],
    [0.27, -0.45],
    [0.28, -0.6],
    [0.19, -0.64],
    [0.13, -0.82],
  ],
  star: [
    [0.05, -0.14],
    [0.3, -0.1],
    [0.21, -0.28],
    [0.42, -0.46],
    [0.21, -0.47],
    [0.16, -0.7],
  ],
};
function outline(points, size) {
  const p = new Path2D(),
    at = ([x, y]) => [x * size, y * size];
  const loop = [[0, 0], ...points, [0, -1], ...points.map(([x, y]) => [-x, y]).reverse()].map(at);
  const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  p.moveTo(...middle(loop.at(-1), loop[0]));
  // Rounded corners with the tips pulled slightly outward read as painted lobes.
  for (let i = 0; i < loop.length; i++)
    p.quadraticCurveTo(...loop[i], ...middle(loop[i], loop[(i + 1) % loop.length]));
  p.closePath();
  return p;
}

// One leaf in three planes of paint: a cool fold, a warm blade and a sunlit rim over a bright midrib.
export function leafStamp(kind, [deep, mid, lit, vein], grit, rand) {
  const c = surfaceOf(144, 144),
    size = 128;
  c.translate(72, 138);
  const path = outline(outlines[kind], size);
  const wash = c.createLinearGradient(-30, 0, 24, -size);
  wash.addColorStop(0, deep);
  wash.addColorStop(0.42, mid);
  wash.addColorStop(1, lit);
  c.save();
  c.clip(path);
  c.fillStyle = wash;
  c.fillRect(-90, -150, 180, 160);
  c.globalAlpha = 0.5;
  c.fillStyle = deep;
  c.fillRect(0, -150, 90, 160);
  c.globalAlpha = 0.46;
  c.globalCompositeOperation = 'soft-light';
  c.drawImage(grit, rand() * 200, rand() * 200, 150, 150, -80, -145, 160, 160);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 0.34;
  c.strokeStyle = vein;
  c.lineWidth = 2.6;
  for (let i = 1; i < 5; i++)
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, -size * (0.08 + i * 0.13));
      c.quadraticCurveTo(s * 15, -size * (0.13 + i * 0.14), s * 40, -size * (0.21 + i * 0.16));
      c.stroke();
    }
  c.globalAlpha = 0.66;
  c.lineWidth = 3.4;
  c.beginPath();
  c.moveTo(0, 6);
  c.quadraticCurveTo(-5, -size * 0.5, 0, -size * 0.92);
  c.stroke();
  c.globalAlpha = 0.8;
  c.lineWidth = 6;
  c.strokeStyle = lit;
  c.translate(2.5, 3);
  c.stroke(path);
  c.restore();
  return c.canvas;
}
export const stampAt = (c, image, x, y, length, angle, wide = 1) => {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale((length / 128) * wide, length / 128);
  c.drawImage(image, -72, -138);
  c.restore();
};

// Glaze only what is already painted in the cell.
export function wash(c, w, h, mode, alpha, fill) {
  c.save();
  c.globalCompositeOperation = mode;
  c.globalAlpha = alpha;
  c.fillStyle = fill;
  c.fillRect(0, 0, w, h);
  c.restore();
}

export const fade = (c, h, stops) => {
  const g = c.createLinearGradient(0, 0, h * 0.24, h);
  stops.forEach((stop, i) => g.addColorStop(i / (stops.length - 1), stop));
  return g;
};

export const greens = [
  ['#14281e', '#21442c', '#365f36', '#567a44'],
  ['#1c3d2a', '#315f34', '#58863e', '#90a94e'],
  ['#28543a', '#4e843a', '#8ea844', '#dccf6a'],
  ['#386a38', '#87a23f', '#d8ca62', '#fff0b0'],
];
export const palettes = {
  oak: greens,
  rust: [
    ['#10252e', '#2c3a34', '#5a4030', '#8a5a36'],
    ['#2c2a2e', '#74421f', '#b0662a', '#e0a052'],
    ['#5c2f1c', '#ac5a22', '#e09a3e', '#f8d888'],
    ['#7a6a2a', '#c99a3a', '#f2d874', '#fff4c0'],
  ],
  maple: [
    ['#1c1430', '#401a30', '#6a2428', '#94402c'],
    ['#401626', '#86281e', '#bc4e26', '#e88a48'],
    ['#701f1a', '#c04a1e', '#ec8a34', '#ffc878'],
    ['#a0481a', '#ea8430', '#ffc45c', '#ffeab0'],
  ],
  birch: [
    ['#22283a', '#4c4430', '#80663a', '#ae8c4a'],
    ['#4e3c26', '#9a7430', '#d0a446', '#f2d684'],
    ['#7a5a26', '#cc9c38', '#f2cc60', '#fff0b4'],
    ['#a08030', '#eec454', '#ffe894', '#fffbe0'],
  ],
  // Silver and indigo, pale enough for each tree of the Reach to take its own dye.
  violet: [
    ['#0c1234', '#1c2456', '#363f82', '#5f68ae'],
    ['#1c2054', '#434a92', '#7c80c4', '#b6b4e6'],
    ['#383a86', '#7a78c6', '#b9b0e8', '#e6dcff'],
    ['#6a62b4', '#aea2e2', '#e4d6fa', '#fff6ee'],
  ],
};
