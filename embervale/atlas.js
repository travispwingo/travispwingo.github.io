// Paints the chart of the world once, and the floor plans of its dungeons. map.js shows them.
import {
  zones,
  settlements,
  sites,
  clamp,
  random,
  zoneAt,
  ponds,
  streams,
  bridges,
  waterDepth,
} from './realm.js';
import { ends } from './relief.js';
import { painting } from './gallery.js';
import { grid, seen } from './discovery.js';
import { parchment } from './trim.js';

// Three pixels to the metre keeps both the atlas and the closer minimap crisp.
const K = 3,
  LEFT = -90,
  TOP = -270,
  WIDE = 540 * K,
  TALL = 360 * K;
const px = (x) => (x - LEFT) * K,
  py = (z) => (z - TOP) * K;
const lands = [
  ['#4f9a3a', 0.18],
  ['#d08a2a', 0.62],
  ['#2f8a78', 0.55],
  ['#a2452c', 0.86],
  ['#7a52b0', 0.72],
  ['#cfe4f6', 0.86],
];
const canopies = ['#4a8a34', '#d9691e', '#2a7a68', '#8a3226', '#8a44b8', '#3f7f8c'];
export const roofs = ['#2c5ac0', '#a8482a', '#2a6c84', '#8a2e2e', '#6a48b8', '#3a72b8'];

const sheet = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')];
};
// One material painting as a small repeating swatch.
export function swatch(col, row, size, tint, strength = 1) {
  const [canvas, c] = sheet(size, size),
    m = painting('materials'),
    u = m.naturalWidth / 3;
  c.drawImage(m, col * u, row * u, u, u, 0, 0, size, size);
  if (tint) {
    c.globalCompositeOperation = 'color';
    c.globalAlpha = strength;
    c.fillStyle = tint;
    c.fillRect(0, 0, size, size);
  }
  return canvas;
}
// Meadow, marsh, ash and snow run into each other like wet paint.
function ground(g, c) {
  zones.forEach((z, i) => {
    const [layer, l] = sheet(280 * K, 280 * K),
      mid = 140 * K;
    const [tint, strength] = lands[i];
    l.fillStyle = l.createPattern(swatch(1, 0, 150, tint, strength), 'repeat');
    l.fillRect(0, 0, layer.width, layer.height);
    if (i === 5 || i === 3) {
      l.globalCompositeOperation = i === 5 ? 'screen' : 'multiply';
      l.fillStyle = i === 5 ? '#aac4dcd0' : '#b87a68';
      l.fillRect(0, 0, layer.width, layer.height);
    }
    l.globalCompositeOperation = 'destination-in';
    const fade = l.createRadialGradient(mid, mid, 76 * K, mid, mid, 134 * K);
    fade.addColorStop(0, '#000');
    fade.addColorStop(1, '#0000');
    l.fillStyle = fade;
    l.fillRect(0, 0, layer.width, layer.height);
    if (i === 0) {
      c.fillStyle = c.createPattern(swatch(1, 0, 150, '#6f8a48', 0.7), 'repeat');
      c.fillRect(0, 0, WIDE, TALL);
    }
    c.drawImage(layer, px(z.x) - mid, py(z.z) - mid);
  });
  // Real elevations, sampled coarsely and smoothed on the way up. Light comes from the north-west. The bare land is
  // enough: whoever asks for floors and walls beyond the edge wakes the farms there.
  const { land } = g.height,
    step = 2.5,
    [relief, r] = sheet(540 / step, 360 / step);
  for (let y = 0; y < relief.height; y++)
    for (let x = 0; x < relief.width; x++) {
      const a = LEFT + x * step,
        b = TOP + y * step,
        h = land(a, b);
      const light = h * 0.5 + (h - land(a - 4, b - 4)) * 1.5;
      r.globalAlpha = clamp(Math.abs(light) * 0.055, 0, 0.5);
      r.fillStyle = light > 0 ? '#fff0c8' : '#1a1238';
      r.fillRect(x, y, 1, 1);
    }
  c.imageSmoothingQuality = 'high';
  c.drawImage(relief, 0, 0, WIDE, TALL);
}
function roads(c, z) {
  const stone = c.createPattern(swatch(0, 0, 90), 'repeat');
  c.save();
  c.lineCap = 'round';
  for (let j = 0; j < 2; j++) {
    c.beginPath();
    for (let t = -92; t <= 92; t += 2)
      c.lineTo(
        px(z.x + (j ? t : 2.1 * Math.sin((z.z + t) * 0.07))),
        py(z.z + (j ? 2.25 * Math.sin((z.x + t) * 0.1) : t)),
      );
    for (const [width, tint] of [
      [15, '#2a180f70'],
      [11, stone],
      [11, '#e8b87a38'],
    ]) {
      c.lineWidth = width;
      c.strokeStyle = tint;
      c.stroke();
    }
  }
  c.beginPath();
  c.arc(px(z.x), py(z.z), 17 * K, 0, 7);
  c.fillStyle = '#2a180f70';
  c.fill();
  c.beginPath();
  c.arc(px(z.x), py(z.z), 16 * K, 0, 7);
  c.fillStyle = stone;
  c.fill();
  c.restore();
}
// Streams first, then the ponds they feed, then the bridges that carry the roads over them.
function water(c) {
  c.save();
  c.lineCap = c.lineJoin = 'round';
  for (const [grow, tint] of [
    [1.1, '#e8cf9ab0'],
    [0, '#2a7fae'],
    [-1.6, '#6ccbe4a0'],
  ])
    for (const line of streams)
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1],
          b = line[i];
        c.beginPath();
        c.moveTo(px(a.x), py(a.z));
        c.lineTo(px(b.x), py(b.z));
        c.lineWidth = Math.max(1, (a.w + b.w + grow) * K);
        c.strokeStyle = tint;
        c.stroke();
      }
  for (const p of ponds) {
    const x = px(p.x),
      y = py(p.z),
      r = Math.min(p.a, p.b) * K;
    const deep = c.createRadialGradient(x - r * 0.15, y - r * 0.2, r * 0.1, x, y, r * 1.05);
    deep.addColorStop(0, '#8fe6f4');
    deep.addColorStop(0.5, '#2f98c4');
    deep.addColorStop(1, '#15447c');
    c.beginPath();
    c.ellipse(x, y, p.a * K, p.b * K, 0, 0, 7);
    c.fillStyle = deep;
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = '#e8cf9a';
    c.stroke();
    c.lineWidth = 1.5;
    c.strokeStyle = '#e6fbffb0';
    c.stroke(new Path2D(`M${x - 14} ${y + 4}h11M${x - 4} ${y + 11}h9M${x + 1} ${y - 9}h12`));
  }
  c.restore();
}
// The roads that lead out of the land are closed, as long as no land lies around it. A cross where they stop saves
// the walk.
export function closings(c) {
  c.save();
  c.lineCap = 'round';
  for (const e of ends) {
    const x = clamp(px(e.x), 16, WIDE - 16),
      y = clamp(py(e.z), 16, TALL - 16),
      cross = new Path2D(`M${x - 7} ${y - 7}l14 14M${x + 7} ${y - 7}l-14 14`);
    for (const [width, tint] of [
      [8, '#1c0f14c0'],
      [4, '#e0573a'],
    ]) {
      c.lineWidth = width;
      c.strokeStyle = tint;
      c.stroke(cross);
    }
  }
  c.restore();
}
function spans(c) {
  for (const b of bridges) {
    c.save();
    c.translate(px(b.x), py(b.z));
    if (b.along === 'z') c.rotate(Math.PI / 2);
    const long = b.length * K,
      wide = (b.width + 1.4) * K;
    c.fillStyle = '#1c0f14';
    c.fillRect(-long / 2 - 1.5, -wide / 2 - 1.5, long + 3, wide + 3);
    c.fillStyle = b.wood ? '#b07c48' : '#c9bda8';
    c.fillRect(-long / 2, -wide / 2, long, wide);
    c.fillStyle = '#0a062048';
    for (let t = -long / 2 + 3; t < long / 2; t += 5) c.fillRect(t, -wide / 2, 1.4, wide);
    c.restore();
  }
}
function woods(g, c, rand) {
  const leaves = canopies.map((tint) => swatch(2, 2, 120, tint, 0.85)),
    marks = [];
  for (let i = 0; i < 420; i++) {
    const x = rand() * 530 - 85,
      z = rand() * 350 - 265,
      zone = zoneAt(x, z);
    for (let k = 0; k < 5; k++) {
      const u = x + rand() * 18 - 9,
        v = z + rand() * 16 - 8;
      if (Math.min(Math.abs(u - zone.x), Math.abs(v - zone.z)) < 8 || Math.hypot(u - zone.x, v - zone.z) < 27)
        continue;
      if (waterDepth(u, v) > 0) continue;
      if (sites.some((s) => s.zone === zone.id && Math.hypot(u - s.x, v - s.z) < s.r)) continue;
      const peak = g.height(u, v) > 3.4;
      if (peak && k > 1) continue;
      marks.push({ x: px(u), y: py(v), r: (peak ? 11 : 6.5) + rand() * 5, peak, zone: zone.id });
    }
  }
  marks.sort((a, b) => a.y - b.y);
  for (const { x, y, r, peak, zone } of marks) {
    c.save();
    c.translate(x, y);
    c.fillStyle = '#140c2466';
    c.beginPath();
    c.ellipse(r * 0.35, r * 0.5, r, r * 0.6, 0.3, 0, 7);
    c.fill();
    if (peak) {
      c.scale(r / 14, r / 14);
      const crag = new Path2D('M-18 9L-9 -5L-5 -4L2 -18L9 -7L12 -8L20 9L8 7L2 10L-7 7Z');
      c.fillStyle = zone === 5 ? '#7f9cc4' : '#7a6e88';
      c.fill(crag);
      c.fillStyle = '#1f163a80';
      c.fill(new Path2D('M2 -18L9 -7L12 -8L20 9L8 7L2 10L5 -2Z'));
      c.fillStyle = zone === 5 ? '#ffffffe0' : '#f4e2c4a0';
      c.fill(new Path2D('M2 -18L-5 -4L-2 -6L0 -2L3 -8L5 -10Z'));
      c.strokeStyle = '#1c122ca0';
      c.stroke(crag);
    } else {
      c.beginPath();
      for (let i = 0; i < 7; i++)
        c.arc(Math.cos(i * 0.9) * r * 0.5, Math.sin(i * 0.9) * r * 0.45, r * 0.58, 0, 7);
      c.save();
      c.clip();
      c.drawImage(leaves[zone], (x * 7) % 60, (y * 5) % 60, 56, 56, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
      const sun = c.createRadialGradient(-r * 0.4, -r * 0.5, 0, 0, 0, r * 1.25);
      sun.addColorStop(0, '#fff2b480');
      sun.addColorStop(0.45, '#fff2b400');
      sun.addColorStop(1, '#0a0826b0');
      c.fillStyle = sun;
      c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      c.restore();
    }
    c.restore();
  }
}
function village(c, z) {
  const tiles = swatch(1, 1, 60, roofs[z.id], 0.8);
  const { houses, towers } = settlements[z.id];
  for (const [a, b, turn] of houses) {
    c.save();
    c.translate(px(z.x + a), py(z.z + b));
    c.rotate(-turn);
    c.shadowColor = '#0a0620c0';
    c.shadowBlur = 6;
    c.shadowOffsetX = c.shadowOffsetY = 3;
    c.fillStyle = '#2a1a1c';
    c.fillRect(-11, -9, 22, 18);
    c.shadowColor = 'transparent';
    c.drawImage(tiles, 0, 0, 60, 30, -10, -8, 20, 8);
    c.drawImage(tiles, 0, 0, 60, 30, -10, 0, 20, 8);
    c.fillStyle = '#0a062060';
    c.fillRect(-10, 0, 20, 8);
    c.fillStyle = '#f4cf86';
    c.fillRect(-11, -0.8, 22, 1.6);
    c.restore();
  }
  for (const [a, b, scale] of towers) {
    const x = px(z.x + a),
      y = py(z.z + b),
      r = 7.5 * scale;
    c.save();
    c.shadowColor = '#0a0620c0';
    c.shadowBlur = 6;
    c.shadowOffsetX = c.shadowOffsetY = 3;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = '#8a86a0';
    c.fill();
    c.restore();
    c.beginPath();
    c.arc(x, y, r * 0.8, 0, 7);
    c.save();
    c.clip();
    c.drawImage(tiles, x - r, y - r, r * 2, r * 2);
    c.fillStyle = '#0a062058';
    c.fill(new Path2D(`M${x} ${y}L${x + r} ${y - r}V${y + r}H${x - r}Z`));
    c.restore();
    c.beginPath();
    c.arc(x, y, 1.6, 0, 7);
    c.fillStyle = '#ffe08a';
    c.fill();
  }
}
// Camps, dens, lairs and dungeon mouths, drawn as worn earth with a landmark in the middle.
function landmark(c, s) {
  const x = px(s.x),
    y = py(s.z),
    r = s.r * K * 0.8;
  const earth = c.createRadialGradient(x, y, r * 0.3, x, y, r);
  earth.addColorStop(0, s.kind === 'portal' ? '#2a1a4ae0' : '#6a4428d0');
  earth.addColorStop(1, '#6a442800');
  c.fillStyle = earth;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.save();
  c.translate(x, y);
  c.lineWidth = 1.4;
  c.strokeStyle = '#1c0f14';
  if (s.kind === 'camp')
    for (const [a, b] of [
      [-13, 4],
      [9, -8],
      [8, 11],
    ]) {
      const tent = new Path2D(`M${a - 9} ${b + 6}L${a} ${b - 9}L${a + 9} ${b + 6}Z`);
      c.fillStyle = '#b84a30';
      c.fill(tent);
      c.stroke(tent);
      c.fillStyle = '#2a1018';
      c.fill(new Path2D(`M${a - 3} ${b + 6}L${a} ${b - 3}L${a + 3} ${b + 6}Z`));
    }
  c.restore();
}
export function compass(c) {
  c.save();
  c.translate(528, TALL - 96);
  c.scale(1.4, 1.4);
  c.strokeStyle = '#1d0f0c';
  c.lineWidth = 1.5;
  for (const [r, tint] of [
    [29, '#1b1436c0'],
    [22, '#0000'],
  ]) {
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.fillStyle = tint;
    c.fill();
    c.strokeStyle = '#e9b659';
    c.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const length = i % 2 ? 20 : 37;
    c.fillStyle = '#ffe9ac';
    c.fill(new Path2D('M-6 0 L0 -' + length + ' L6 0 Z'));
    c.fillStyle = '#9a5f22';
    c.fill(new Path2D('M0 0 L0 -' + length + ' L6 0 Z'));
    c.rotate(Math.PI / 4);
  }
  c.beginPath();
  c.arc(0, 0, 5, 0, 7);
  c.fillStyle = '#3f8ff0';
  c.fill();
  c.font = '700 17px Cinzel, Georgia';
  c.textAlign = 'center';
  c.fillStyle = '#ffe6a0';
  c.fillText('N', 0, -41);
  c.restore();
}
// The floor plan of a dungeon, cut from the same rooms the walls are built from.
export function plan(d) {
  const k = 7,
    pad = 12;
  const x0 = d.x + Math.min(...d.rooms.map(([x, , w]) => x - w / 2)) - pad,
    x1 = d.x + Math.max(...d.rooms.map(([x, , w]) => x + w / 2)) + pad,
    z0 = d.z + Math.min(...d.rooms.map(([, z, , h]) => z - h / 2)) - pad,
    z1 = d.z + Math.max(...d.rooms.map(([, z, , h]) => z + h / 2)) + pad;
  const [canvas, c] = sheet((x1 - x0) * k, (z1 - z0) * k);
  const tint = { crypt: '#5a5684', forge: '#8a4a30', ice: '#4a86b8' }[d.theme];
  c.fillStyle = c.createPattern(swatch(2, 0, 200, '#1c1a38'), 'repeat');
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#06041ad0';
  c.fillRect(0, 0, canvas.width, canvas.height);
  const rooms = (grow, style) => {
    c.fillStyle = style;
    c.beginPath();
    for (const [x, z, w, h] of d.rooms)
      c.rect(
        (d.x + x - w / 2 - x0 - grow) * k,
        (d.z + z - h / 2 - z0 - grow) * k,
        (w + 2 * grow) * k,
        (h + 2 * grow) * k,
      );
    c.fill();
  };
  c.shadowColor = tint;
  c.shadowBlur = 40;
  rooms(1.7, '#0a0614');
  c.shadowBlur = 0;
  rooms(1.3, '#d9a550');
  rooms(1, '#4a2a18');
  rooms(0.7, tint);
  rooms(0, c.createPattern(swatch(2, 0, 110, tint, 0.8), 'repeat'));
  rooms(0, '#fff0d01c');
  return { canvas, x0, z0, k };
}
// Paint the whole world. North stays up.
export function* atlas(g) {
  const [canvas, c] = sheet(WIDE, TALL),
    rand = random(g.p.seed + 1818);
  ground(g, c);
  yield;
  water(c);
  for (const z of zones) roads(c, z);
  spans(c);
  for (const s of sites) landmark(c, s);
  yield;
  woods(g, c, rand);
  yield;
  for (const z of zones) village(c, z);
  return { canvas, x0: LEFT, z0: TOP, k: K };
}
// Unseen land is blank parchment with soft, uneven edges: one small picture of the squares, blurred by growing.
export function veil(chart) {
  const [cells, m] = sheet(grid.wide, grid.tall);
  for (let y = 0; y < grid.tall; y++)
    for (let x = 0; x < grid.wide; x++)
      if (!seen(chart, grid.left + (x + 0.5) * grid.side, grid.top + (y + 0.5) * grid.side))
        m.fillRect(x, y, 1, 1);
  const [canvas, c] = sheet(WIDE / 2, TALL / 2);
  c.imageSmoothingQuality = 'high';
  c.drawImage(cells, 0, 0, canvas.width, canvas.height);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = c.createPattern(parchment(), 'repeat');
  c.fillRect(0, 0, canvas.width, canvas.height);
  return canvas;
}
