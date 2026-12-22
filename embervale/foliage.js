// Sprites for everything that grows. Each cell is painted once from single leaves, blades and petals whose
// brushwork comes from the painted canopy and plaster tiles, so the woods share the look of the artwork.
import * as T from './lib/three.module.min.js';
import { random } from './realm.js';
import { canvasOf } from './gallery.js';

const tau = Math.PI * 2;
// Small screens get a lighter sheet, and no multisampling. Painters always work in a 512-unit cell.
export const compact = globalThis.innerWidth < 760;
const cell = compact ? 512 : 640;
export const side = cell * 4;
// [x, y, w, h] in cells of the sheet, measured from the top left.
export const sprite = {
  oak: [0, 0, 1, 1],
  rust: [1, 0, 1, 1],
  maple: [2, 0, 1, 1],
  birch: [3, 0, 1, 1],
  spruce: [0, 1, 0.5, 1],
  spruceB: [0.5, 1, 0.5, 1],
  snowbough: [1, 1, 0.5, 1],
  snowboughB: [1.5, 1, 0.5, 1],
  willow: [2, 1, 0.5, 1],
  wisteria: [2.5, 1, 0.5, 1],
  violet: [3, 1, 1, 1],
  tuft: [0, 2, 1, 0.5],
  tuftB: [0, 2.5, 1, 0.5],
  sedge: [1, 2, 1, 1],
  fern: [2, 2, 1, 1],
  daisy: [3, 2, 0.5, 0.5],
  bell: [3.5, 2, 0.5, 0.5],
  poppy: [3, 2.5, 0.5, 0.5],
  lily: [3.5, 2.5, 0.5, 0.5],
  litter: [0, 3, 1, 1],
  twigs: [1, 3, 1, 1],
  moss: [2, 3, 0.5, 1],
  ivy: [2.5, 3, 0.5, 1],
  clover: [3, 3, 0.5, 0.5],
  berries: [3.5, 3, 0.5, 0.5],
  thorn: [3, 3.5, 0.5, 0.5],
  crystal: [3.5, 3.5, 0.5, 0.5],
};
// A few pixels of clear gutter stop neighbouring sprites from bleeding into each other.
export function spriteUV([x, y, w, h], u, v) {
  const inset = 5 / side;
  return [(x + w * u) / 4 + inset * (1 - 2 * u), 1 - (y + h * (1 - v)) / 4 + inset * (1 - 2 * v)];
}

const surfaceOf = (w, h) => {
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
function leafStamp(kind, [deep, mid, lit, vein], grit, rand) {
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
const stampAt = (c, image, x, y, length, angle, wide = 1) => {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale((length / 128) * wide, length / 128);
  c.drawImage(image, -72, -138);
  c.restore();
};

// Glaze only what is already painted in the cell.
function wash(c, w, h, mode, alpha, fill) {
  c.save();
  c.globalCompositeOperation = mode;
  c.globalAlpha = alpha;
  c.fillStyle = fill;
  c.fillRect(0, 0, w, h);
  c.restore();
}

// Lay a whole bough back to front. Leaves gather into a few sprays, each with its own shadow and its own
// sunlit shoulder, so the clump keeps big readable shapes under all the small leaves.
function cluster(c, rand, grit, kind, tones, { length = 54 } = {}) {
  const layers = tones.map((tone) => [0, 1, 2].map(() => leafStamp(kind, tone, grit, rand)));
  c.strokeStyle = '#2b1a26';
  for (let i = 0; i < 11; i++) {
    const a = i * 2.39996,
      r = 150 + rand() * 70;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(256, 270);
    c.quadraticCurveTo(
      256 + Math.cos(a) * r * 0.3,
      256 + Math.sin(a) * r * 0.7,
      256 + Math.cos(a) * r,
      256 + Math.sin(a) * r,
    );
    c.stroke();
  }
  const leaf = (level, x, y, angle, size) =>
    stampAt(
      c,
      layers[Math.max(0, Math.min(layers.length - 1, level))][Math.floor(rand() * 3)],
      x,
      y,
      size,
      angle,
      0.7 + rand() * 0.4,
    );
  // A ragged mat of shadow leaves holds the clump together.
  for (let i = 0; i < 120; i++) {
    const a = i * 2.39996,
      reach = 176 + 34 * Math.sin(a * 5) + 20 * Math.sin(a * 3 + 1);
    const r = Math.sqrt((i + 0.5) / 120) * reach - 20;
    leaf(0, 256 + Math.cos(a) * r, 256 + Math.sin(a) * r, a + Math.PI / 2 + (rand() - 0.5) * 1.6, length);
  }
  const sprays = Array.from({ length: 15 }, (_, i) => {
    const a = i * 2.39996 + 0.6,
      r = Math.sqrt((i + 0.3) / 15) * 168;
    return [256 + Math.cos(a) * r, 262 + Math.sin(a) * r, 52 + rand() * 24];
  }).sort((a, b) => b[1] - a[1]);
  for (const [x, y, size] of sprays) {
    const shade = c.createRadialGradient(x + 7, y + 14, size * 0.2, x + 7, y + 14, size * 1.15);
    shade.addColorStop(0, '#06141ecc');
    shade.addColorStop(1, '#06141e00');
    wash(c, 512, 512, 'source-atop', 0.72, shade);
    const lift = y < 200 ? 1 : 0;
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 13 - k * 3; i++) {
        const a = -Math.PI / 2 + (rand() - 0.5) * (5.6 - k * 1.5),
          d = size * (0.9 - k * 0.28) * (0.4 + rand() * 0.6);
        leaf(
          k + (rand() < 0.5 ? lift : 0),
          x + Math.cos(a) * d - k * 4,
          y + Math.sin(a) * d * 0.85 - k * 7,
          a + Math.PI / 2 + (rand() - 0.5) * 1.3,
          length * (0.78 + rand() * 0.42) * (1 - k * 0.07),
        );
      }
  }
  wash(c, 512, 512, 'source-atop', 1, fade(c, 512, ['#ffe9a01c', '#ffe9a000', '#07142c70']));
}
const fade = (c, h, stops) => {
  const g = c.createLinearGradient(0, 0, h * 0.24, h);
  stops.forEach((stop, i) => g.addColorStop(i / (stops.length - 1), stop));
  return g;
};

// One slender fir branch rises through a half cell. Shoots alternate along it and each carries its own
// needles, dark beneath and sunlit above. Snow lies in broken drifts with the needles showing through.
function bough(c, rand, snow) {
  const shoots = [[128, 505, -Math.PI / 2, 470, 25]];
  for (let i = 0; i < 22; i++) {
    const t = i / 22,
      y = 484 - t * 420,
      s = i % 2 ? 1 : -1;
    const swell = 0.35 + 0.65 * Math.sin(Math.PI * (0.16 + 0.8 * t)),
      length = swell * (112 + rand() * 26) * (1 - t * 0.34);
    const angle = -Math.PI / 2 + s * (1.02 - t * 0.4 + rand() * 0.16);
    shoots.push([128, y, angle, length, 21]);
    for (const [at, turn, share] of [
      [0.32, -0.66, 0.5],
      [0.5, 0.6, 0.36],
    ])
      if (length > 60)
        shoots.push([
          128 + Math.cos(angle) * length * at,
          y + Math.sin(angle) * length * at,
          angle + s * turn,
          length * share,
          17,
        ]);
  }
  const along = ([x, y, a, length], t) => [
    x + Math.cos(a) * length * t,
    // The outer half of each shoot bends towards the light.
    y + Math.sin(a) * length * t - 9 * t * t,
  ];
  const needles = (shoot, tone, spread, size, step, alpha) => {
    const [, , angle, length, reach] = shoot;
    c.strokeStyle = tone;
    c.globalAlpha = alpha;
    for (let d = 0; d < length; d += step)
      for (const s of [-1, 1]) {
        const t = d / length,
          [px, py] = along(shoot, t);
        const a = angle + s * (spread + rand() * 0.42) * (1 - t * 0.6),
          w = reach * size * (1 - t * 0.5) * (0.7 + rand() * 0.5);
        c.lineWidth = 1.5 + rand() * 1.4;
        c.beginPath();
        c.moveTo(px, py);
        c.quadraticCurveTo(
          px + Math.cos(a) * w * 0.6,
          py + Math.sin(a) * w * 0.6,
          px + Math.cos(a) * w,
          py + Math.sin(a) * w - 2,
        );
        c.stroke();
      }
  };
  shoots.reverse();
  for (const shoot of shoots) {
    needles(shoot, '#071f2b', 0.75, 1.15, 1.9, 1);
    needles(shoot, '#0e3539', 0.55, 1.1, 2.2, 1);
  }
  for (const shoot of shoots) {
    const [x, y] = shoot,
      [u, v] = along(shoot, 0.94);
    c.globalAlpha = 1;
    c.strokeStyle = '#4a2f2c';
    c.lineWidth = shoot[4] > 22 ? 6 : 3;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.stroke();
    needles(shoot, '#1b5548', 0.55, 1, 3, 0.95);
    needles(shoot, snow ? '#3f7d74' : '#4a8a4c', 0.42, 0.86, 4.6, 0.95);
    needles(shoot, snow ? '#a9cfd6' : '#b9c86a', 0.32, 0.66, 9, 0.8);
  }
  if (!snow) return;
  for (const [k, tone] of ['#5f86bd', '#a9c8ea', '#f4faff'].entries())
    for (const shoot of shoots) {
      const [, , angle, length, reach] = shoot;
      const drift = rand() * 9;
      for (let d = 3; d < length * 0.96; d += 3.6) {
        // Gaps in the drift leave bare needles between the pillows of snow.
        if (Math.sin(d * 0.21 + drift) < -0.1) continue;
        const [x, y] = along(shoot, d / length),
          r = reach * (0.46 - k * 0.11) * (1 - (d / length) * 0.55) * (0.75 + rand() * 0.5);
        c.globalAlpha = k ? 0.92 : 0.85;
        c.fillStyle = tone;
        c.beginPath();
        c.ellipse(x - k * 1.6, y - k * 2.2, r * 1.25, r * 0.8, angle, 0, tau);
        c.fill();
      }
    }
  c.globalAlpha = 1;
  wash(c, 256, 512, 'source-atop', 1, fade(c, 512, ['#fff2d024', '#ffffff00', '#1b2f6a4a']));
}

// Long strands hang from the top edge of a half cell. Blossom swells where the strand is thickest.
function strands(c, rand, grit, tones, kind, { size = 34, blossom } = {}) {
  const stamps = tones.map((tone) => leafStamp(kind, tone, grit, rand));
  for (let i = 0; i < 17; i++) {
    const x = 22 + ((i * 5) % 17) * 13.2 + rand() * 7,
      length = 250 + rand() * 240 - Math.abs(x - 128) * 0.5,
      bend = (rand() - 0.5) * 34;
    const depth = Math.min(tones.length - 1, Math.floor((i / 17) * tones.length));
    const start = 4 + (i % 4) * 14 + rand() * 12;
    c.globalAlpha = 1;
    c.strokeStyle = tones[0][0];
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(x, start);
    c.quadraticCurveTo(x + bend, length * 0.5, x + bend * 0.7, length);
    c.stroke();
    for (let y = start; y < length; y += blossom ? 8 : 10) {
      const t = y / length,
        px = x + bend * (2 * t * (1 - t) + 0.7 * t * t);
      if (blossom && t > 0.2) {
        const r = 12 * Math.sin(Math.PI * Math.min(1, 0.32 + t * 0.68)) + 2.5;
        for (const [o, tone] of blossom.slice(depth, depth + 3).entries()) {
          c.fillStyle = tone;
          c.beginPath();
          c.ellipse(
            px + (rand() - 0.5) * r * 1.5 - o * 1.6,
            y + (rand() - 0.5) * 8 - o * 2,
            r * (0.62 - o * 0.15),
            r * (0.5 - o * 0.12),
            rand() * 3,
            0,
            tau,
          );
          c.fill();
        }
        continue;
      }
      for (const s of [-1, 1])
        stampAt(
          c,
          stamps[depth],
          px,
          y,
          size * (1.15 - t * 0.55),
          Math.PI + s * (0.4 + rand() * 0.45),
          blossom ? 0.8 : 0.5,
        );
    }
  }
  wash(c, 256, 512, 'source-atop', 1, fade(c, 512, ['#06182a90', '#06182a10', '#fff0b024']));
}

// Ivy climbs from the foot of a trunk in branching runners, green in the shade and rusty where it is old.
function ivy(c, rand, grit) {
  const stamps = [greens[0], greens[1], greens[2], palettes.maple[1], palettes.rust[2]].map((tone) =>
    leafStamp('maple', tone, grit, rand),
  );
  for (let i = 0; i < 7; i++) {
    let x = 74 + i * 18,
      y = 512,
      a = -Math.PI / 2 + (rand() - 0.5) * 0.7;
    const steps = 12 + rand() * 22;
    for (let k = 0; k < steps; k++) {
      const u = Math.max(42, Math.min(214, x + Math.cos(a) * 14)),
        v = y + Math.sin(a) * 14;
      c.strokeStyle = '#3a2526';
      c.lineWidth = 3.4 * (1 - k / steps) + 1;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
      [x, y] = [u, v];
      a += (rand() - 0.5) * 0.75 + (-Math.PI / 2 - a) * 0.2;
      const old = rand() < 0.2 ? 3 + Math.floor(rand() * 2) : Math.floor(rand() * 3);
      for (const s of [-1, 1])
        stampAt(c, stamps[old], x, y, 34 - k * 0.4 + rand() * 12, s * (1.1 + rand() * 1.1), 1);
    }
  }
  wash(c, 256, 512, 'source-atop', 1, fade(c, 512, ['#fff0a020', '#fff0a000', '#061826a0']));
}

// Each blade is a tapered ribbon, dark at the root with a sunlit edge. Rows overlap back to front.
// The outer blades start higher and the roots dissolve, so a clump has no hard base.
function blades(c, rand, count, tones, { ground, height, lean = 170, width = 17, seeds }) {
  for (let i = 0; i < count; i++) {
    const row = i / count,
      x = 256 + (rand() + rand() - 1) * 170 * (0.7 + 0.3 * row);
    const off = (x - 256) / 170,
      foot = ground + 4 - off * off * 26 - rand() * 12,
      dir = off * 1.25 + (rand() - 0.5) * 0.9;
    const h = height * (1 - row * 0.45) * (0.5 + rand() * 0.5) * (1 - Math.abs(off) * 0.32);
    const tipX = x + dir * lean * (0.4 + rand() * 0.6),
      tipY = foot - h,
      w = width * (0.55 + rand() * 0.6);
    const tone = tones[Math.floor(rand() * tones.length)],
      deep = row < 0.4 ? 1 : 0;
    const dye = c.createLinearGradient(0, foot, 0, tipY);
    dye.addColorStop(0, tone[0]);
    dye.addColorStop(0.5, tone[1 - deep]);
    dye.addColorStop(1, tone[2 - deep]);
    const bendX = x + dir * lean * 0.14,
      bendY = foot - h * 0.74;
    const blade = new Path2D();
    blade.moveTo(x - w / 2, foot);
    blade.quadraticCurveTo(bendX - w * 0.55, bendY, tipX, tipY);
    blade.quadraticCurveTo(bendX + w * 0.65, bendY + 8, x + w / 2, foot);
    c.fillStyle = dye;
    c.fill(blade);
    if (row > 0.35) {
      const glint = c.createLinearGradient(0, foot - h * 0.4, 0, tipY);
      glint.addColorStop(0, tone[3] + '00');
      glint.addColorStop(0.7, tone[3]);
      c.strokeStyle = glint;
      c.globalAlpha = 0.7;
      c.lineWidth = w * 0.16;
      c.beginPath();
      c.moveTo(x - w * 0.22, foot);
      c.quadraticCurveTo(bendX - w * 0.35, bendY, tipX, tipY + 3);
      c.stroke();
      c.globalAlpha = 1;
    }
    if (seeds && i % 4 === 0)
      for (let k = 0; k < 10; k++) {
        c.fillStyle = seeds[(k + i) % seeds.length];
        c.beginPath();
        c.ellipse(
          tipX - dir * k * 3 + (k % 2 ? 4 : -4),
          tipY + k * 7,
          3.6 - k * 0.12,
          8,
          dir * 0.5 + (k % 2 ? 0.4 : -0.4),
          0,
          tau,
        );
        c.fill();
      }
  }
  const melt = c.createLinearGradient(0, ground - 42, 0, ground);
  melt.addColorStop(0, '#0000');
  melt.addColorStop(1, '#000');
  wash(c, 512, ground, 'destination-out', 1, melt);
}

// A tapering fern frond. Every leaflet is itself notched, and the lower ones hang in shadow.
function frond(c, rand) {
  const tones = [
    ['#08252e', '#123f3a', '#24604a'],
    ['#0f3a38', '#33704a', '#8f9f50'],
  ];
  for (const [k, tone] of tones.entries())
    for (let i = 0; i < 19; i++) {
      const t = i / 19,
        y = 486 - t * 440,
        len = 150 * Math.sin(Math.PI * (0.2 + 0.8 * t ** 0.85)) + 8;
      for (const s of [-1, 1]) {
        const x2 = 256 + s * len,
          y2 = y - 30 - 46 * t + k * -5 + (rand() - 0.5) * 12;
        const wash = c.createLinearGradient(256, y, x2, y2);
        tone.forEach((stop, n) => wash.addColorStop(n / 2, stop));
        c.fillStyle = wash;
        const leaflet = new Path2D();
        leaflet.moveTo(256, y + 9 - k * 3);
        for (let j = 1; j <= 7; j++) {
          const u = j / 7,
            px = 256 + (x2 - 256) * u,
            py = y + (y2 - y) * u ** 1.4,
            w = (14 - k * 3.5) * (1.05 - u);
          leaflet.quadraticCurveTo(px - s * 6, py + w + 7, px, py + w * 0.6);
        }
        for (let j = 7; j >= 0; j--) {
          const u = j / 7,
            px = 256 + (x2 - 256) * u,
            py = y + (y2 - y) * u ** 1.4;
          leaflet.quadraticCurveTo(px + s * 9, py - (14 - k * 3.5) * (1.05 - u) - 5, px, py - 5 * (1 - u));
        }
        c.fill(leaflet);
        c.strokeStyle = k ? '#d9d98c60' : '#0a262b80';
        c.lineWidth = 1.8;
        c.beginPath();
        c.moveTo(256, y);
        c.quadraticCurveTo((256 + x2) / 2, (y + y2) / 2 + 8, x2, y2);
        c.stroke();
      }
    }
  c.strokeStyle = '#6d7a40';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(256, 508);
  c.lineTo(256, 34);
  c.stroke();
  wash(c, 512, 512, 'source-atop', 1, fade(c, 512, ['#ffd98a3c', '#ffd98a00', '#06182ac0']));
}

// Flowers bloom in a loose dome over their own dark leaves. Heads tilt away from each other, so every one
// is seen from a slightly different side, and each drops a shadow on what lies behind it.
function posy(c, rand, kind) {
  const petal = (x, y, a, w, h, inner, outer, squash = 1, turn = 0) => {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.scale(1, squash);
    c.rotate(a);
    const dye = c.createLinearGradient(0, 0, 0, -h);
    dye.addColorStop(0, inner);
    dye.addColorStop(0.75, outer);
    c.fillStyle = dye;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-w, -h * 0.4, -w * 0.8, -h, 0, -h);
    c.bezierCurveTo(w * 0.8, -h, w, -h * 0.4, 0, 0);
    c.fill();
    c.restore();
  };
  const dot = (x, y, r, tone, squash = 1) => {
    c.fillStyle = tone;
    c.beginPath();
    c.ellipse(x, y, r, r * squash, 0, 0, tau);
    c.fill();
  };
  for (let i = 0; i < 38; i++) {
    const a = (rand() - 0.5) * 2.5,
      late = i / 38;
    petal(
      128 + a * 22,
      252 - rand() * 16,
      a,
      8 + rand() * 7,
      (60 + rand() * 84) * (1 - Math.abs(a) * 0.22) * (1 - late * 0.3),
      '#0c2a30',
      ['#164a42', '#2a6440', '#4c7f40', '#7f9a4a'][Math.floor(late * 3 + rand())],
    );
  }
  const spots = [
    [58, 104],
    [196, 98],
    [94, 58],
    [160, 48],
    [128, 92],
    [218, 142],
    [34, 148],
    [172, 128],
    [88, 134],
  ];
  const heads = kind === 'bell' ? spots.slice(0, 6) : spots;
  heads.forEach(([hx, hy], i) => {
    const x = hx + (rand() - 0.5) * 16,
      y = hy + (rand() - 0.5) * 14,
      near = i / heads.length;
    c.strokeStyle = '#285540';
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(128 + (x - 128) * 0.25, 246);
    c.quadraticCurveTo(128 + (x - 128) * 0.7, y + 60, x, y);
    c.stroke();
    if (kind === 'bell') {
      const height = 74 + rand() * 26;
      for (let k = 11; k >= 0; k--) {
        const t = k / 11,
          s = k % 2 ? 1 : -1;
        petal(
          x + s * (1 + t * 6),
          y - 24 + t * height,
          Math.PI - s * (0.95 - t * 0.2),
          5 + t * 5,
          9 + t * 13,
          '#2e2470',
          ['#c9b6f2', '#9a86dc', '#6a5abc'][Math.min(2, Math.floor(t * 2 + rand() * 1.2))],
        );
      }
      return;
    }
    const size = (17 + rand() * 7) * (0.86 + near * 0.3),
      squash = 0.62 + rand() * 0.3,
      turn = (x - 128) / 190 + (rand() - 0.5) * 0.3;
    dot(x + 4, y + 9, size * 1.05, '#06182688', squash);
    if (kind === 'lily') {
      for (let k = 0; k < 7; k++)
        petal(x, y + 4, (k - 3) * 0.5, 9, size * 1.5, '#2b7f92', k % 2 ? '#d9f2ea' : '#8fd0d0', 1, turn);
      dot(x, y - 3, 3.4, '#f2cf72');
      return;
    }
    if (kind === 'poppy') {
      for (const [n, inner, outer, scale] of [
        [5, '#34101e', '#86301f', 1.25],
        [4, '#581a1e', '#c8622e', 1.02],
      ])
        for (let k = 0; k < n; k++)
          petal(x, y, (k * tau) / n + i, 17, size * scale, inner, k % 2 ? outer : '#9c3a22', squash, turn);
      c.strokeStyle = '#f0a05a';
      c.globalAlpha = 0.75;
      c.lineWidth = 1.8;
      c.beginPath();
      c.ellipse(x, y, size, size * squash, turn, Math.PI * 1.1, Math.PI * 1.75);
      c.stroke();
      c.globalAlpha = 1;
      dot(x, y, 6, '#1e0d1c', squash);
      dot(x - 1.5, y - 2, 2.4, '#c99a4a');
      return;
    }
    for (let k = 0; k < 13; k++) {
      const a = (k * tau) / 13 + rand() * 0.2,
        // Petals on the far side of the head turn towards the sky.
        lit = Math.cos(a) > 0.1;
      petal(x, y, a, 5.4, size * 1.12, '#8f7d86', lit ? '#fbeccb' : '#c9b4a6', squash, turn);
    }
    dot(x, y + 1, 6.6, '#7a4418', squash);
    dot(x - 0.8, y - 0.8, 5.2, '#e2a233', squash);
    dot(x - 2, y - 2, 2, '#ffe39a');
  });
  wash(c, 256, 256, 'source-atop', 1, fade(c, 256, ['#ffe9a010', '#ffe9a000', '#07182ab0']));
  const melt = c.createLinearGradient(0, 226, 0, 254);
  melt.addColorStop(0, '#0000');
  melt.addColorStop(1, '#000');
  wash(c, 256, 256, 'destination-out', 1, melt);
}

function undergrowth(c, rand, grit, kind) {
  if (kind === 'crystal') {
    for (let i = 0; i < 9; i++) {
      const x = 40 + ((i * 4) % 9) * 22,
        h = 90 + rand() * 140,
        lean = (x - 128) * 0.45;
      for (const [s, a, b] of [
        [-1, '#3a3a9c', '#d6e4ff'],
        [1, '#1d1f5c', '#7f78dc'],
      ]) {
        const wash = c.createLinearGradient(0, 256, 0, 256 - h);
        wash.addColorStop(0, a);
        wash.addColorStop(1, b);
        c.fillStyle = wash;
        c.beginPath();
        c.moveTo(x, 256);
        c.lineTo(x + s * 11, 256);
        c.lineTo(x + lean + s * 13, 256 - h * 0.8);
        c.lineTo(x + lean * 1.2, 256 - h);
        c.fill();
      }
    }
    return;
  }
  if (kind === 'thorn') {
    // Charred briars with bone-pale burrs. Only a few still hold a coal at the heart.
    for (let i = 0; i < 26; i++) {
      const a = (rand() - 0.5) * 2.5,
        length = (120 + rand() * 104) * (1 - Math.abs(a) * 0.16);
      const x = 128 + Math.sin(a) * length * 0.6,
        y = 252 - Math.cos(a) * length,
        bow = 128 + Math.sin(a) * 26;
      for (const [tone, width] of [
        ['#1c141c', 6.4 - i * 0.12],
        [i % 3 ? '#54434a' : '#8a7252', 2],
      ]) {
        c.strokeStyle = tone;
        c.lineWidth = width;
        c.beginPath();
        c.moveTo(128 + a * 9, 256);
        c.quadraticCurveTo(bow, 180, x, y);
        c.stroke();
      }
      for (let k = 0; k < 6; k++) {
        const t = 0.3 + k * 0.11,
          u = (1 - t) ** 2 * (128 + a * 9) + 2 * t * (1 - t) * bow + t * t * x,
          v = (1 - t) ** 2 * 256 + 2 * t * (1 - t) * 180 + t * t * y,
          s = k % 2 ? 1 : -1;
        c.strokeStyle = '#3a2a30';
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(u, v);
        c.lineTo(u + s * 9, v - 6);
        c.stroke();
      }
      if (i % 2) continue;
      const hot = i % 12 === 0;
      for (let k = 0; k < 15; k++) {
        const b = (k * tau) / 15 + rand() * 0.3,
          r = 9 + rand() * 6;
        c.strokeStyle = hot ? (k % 2 ? '#e8742c' : '#8c2f1e') : k % 2 ? '#efe2bc' : '#a8946c';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r - 2);
        c.stroke();
      }
      c.fillStyle = hot ? '#ffc060' : '#5a4636';
      c.beginPath();
      c.arc(x, y, hot ? 4 : 5, 0, tau);
      c.fill();
    }
    return;
  }
  const berries = kind === 'berries';
  const tones = berries
    ? [
        ['#0b2a32', '#1c4c3c', '#4a6a3c', '#8a8a4a'],
        ['#23482f', '#5f7436', '#b08a3a', '#e8c070'],
      ]
    : [
        ['#0b2a32', '#18503f', '#3a7446', '#7f9a54'],
        ['#174a3c', '#3f7a42', '#8fa64c', '#e0d080'],
      ];
  const stamps = tones.map((tone) => leafStamp('birch', tone, grit, rand));
  for (let i = 0; i < 44; i++) {
    const a = (rand() - 0.5) * 2.7,
      r = 40 + rand() * 150 * (1 - Math.abs(a) * 0.12);
    stampAt(
      c,
      stamps[i > 22 ? 1 : 0],
      128 + Math.sin(a) * r * 0.6,
      252 - Math.cos(a) * r * 0.85,
      56,
      a * 1.1,
    );
  }
  for (let i = 0; berries && i < 15; i++) {
    const x = 50 + rand() * 156,
      y = 70 + rand() * 130;
    for (const [r, tone, o] of [
      [8.6, '#3c0c20', 0],
      [7, '#a8242c', 1],
      [2.4, '#ffbf96', 3.4],
    ]) {
      c.fillStyle = tone;
      c.beginPath();
      c.arc(x - o, y - o, r, 0, tau);
      c.fill();
    }
  }
}

function twigs(c, rand) {
  const grow = (x, y, a, len, w) => {
    const u = x + Math.cos(a) * len,
      v = y + Math.sin(a) * len;
    for (const [tone, width, o] of [
      ['#1a1019', w, 0],
      ['#5b4144', w * 0.45, -w * 0.2],
    ]) {
      c.strokeStyle = tone;
      c.lineWidth = Math.max(1.3, width);
      c.beginPath();
      c.moveTo(x + o, y);
      c.quadraticCurveTo((x + u) / 2 + (rand() - 0.5) * len * 0.3, (y + v) / 2, u + o, v);
      c.stroke();
    }
    if (len < 24) return;
    for (let k = 0; k < 3; k++)
      grow(u, v, a + (k - 1) * 0.56 + (rand() - 0.5) * 0.5, len * (0.6 + rand() * 0.16), w * 0.62);
  };
  grow(256, 510, -Math.PI / 2, 132, 21);
  for (const s of [-1, 1]) grow(256, 440, -Math.PI / 2 + s * 0.95, 112, 14);
}

function litter(c, rand, grit) {
  const tones = [
    ['#5d1c1f', '#b13c1e', '#f08a34', '#ffd27a'],
    ['#6b3518', '#c97a24', '#ffc857', '#ffeeb0'],
    ['#4a1a26', '#8c2a24', '#d9572b', '#ffb066'],
  ];
  const stamps = tones.flatMap((tone) => ['maple', 'oak'].map((kind) => leafStamp(kind, tone, grit, rand)));
  for (let i = 0; i < 34; i++) {
    const a = i * 2.4,
      r = Math.sqrt(i / 34) * 205;
    const x = 256 + Math.cos(a) * r,
      y = 256 + Math.sin(a) * r,
      turn = rand() * tau;
    c.save();
    c.globalAlpha = 0.42;
    c.fillStyle = '#1a1020';
    c.beginPath();
    c.ellipse(x + 5, y + 7, 17, 25, turn, 0, tau);
    c.fill();
    c.restore();
    // Stamps hang from the stalk, so step back half a leaf to centre it on its shadow.
    const length = 54 + rand() * 24;
    stampAt(
      c,
      stamps[i % stamps.length],
      x - Math.sin(turn) * length * 0.5,
      y + Math.cos(turn) * length * 0.5,
      length,
      turn,
    );
  }
}

const greens = [
  ['#08202b', '#0f3a3a', '#1c5340', '#33694a'],
  ['#0e3438', '#1d5a42', '#3f7c42', '#7f9f4c'],
  ['#1a4d3e', '#437f3c', '#86a544', '#d8cc6a'],
  ['#386a38', '#87a23f', '#d8ca62', '#fff0b0'],
];
const palettes = {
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
const willow = [
  ['#08262e', '#123f40', '#275e4c', '#4c7f5c'],
  ['#103c3c', '#2a664a', '#5c8e52', '#98b66c'],
  ['#1f5442', '#4e8248', '#9cb45c', '#e6dc94'],
];
// Pale enough to take the colour of any zone's meadow, but still cool in the root and warm at the tip.
const straw = [
  ['#2f4650', '#6f8a78', '#b4c49a', '#fff6d0'],
  ['#2a3f4a', '#5c7a70', '#98b08c', '#f0eab8'],
  ['#33484a', '#7c8c70', '#c8c492', '#fff0c0'],
];

function paintSheet() {
  const c = surfaceOf(side, side),
    grit = canvasOf('materials', [2 / 3, 1 / 3, 1 / 3, 1 / 3], 418, 418);
  const painters = {
    twigs: (b, r) => twigs(b, r),
    spruce: (b, r) => bough(b, r, false),
    spruceB: (b, r) => bough(b, r, false),
    snowbough: (b, r) => bough(b, r, true),
    snowboughB: (b, r) => bough(b, r, true),
    willow: (b, r) => strands(b, r, grit, willow, 'birch'),
    wisteria: (b, r) =>
      strands(b, r, grit, willow, 'birch', {
        size: 24,
        blossom: ['#2c2a72', '#5a55ac', '#9488d6', '#cfc0f4', '#fbf0fa'],
      }),
    moss: (b, r) => strands(b, r, grit, willow.slice(0, 2), 'star', { size: 22 }),
    ivy: (b, r) => ivy(b, r, grit),
    tuft: (b, r) => blades(b, r, 120, straw, { ground: 256, height: 238, lean: 150, width: 11 }),
    tuftB: (b, r) =>
      blades(b, r, 92, straw, {
        ground: 256,
        height: 246,
        lean: 120,
        width: 9,
        seeds: ['#e6c98a', '#a98a5a'],
      }),
    sedge: (b, r) =>
      blades(b, r, 40, straw, {
        ground: 512,
        height: 500,
        lean: 110,
        width: 12,
        seeds: ['#ecd292', '#a07a48', '#c9a264'],
      }),
    fern: (b, r) => frond(b, r),
    litter: (b, r) => litter(b, r, grit),
  };
  for (const kind of ['daisy', 'bell', 'poppy', 'lily']) painters[kind] = (b, r) => posy(b, r, kind);
  for (const kind of ['clover', 'berries', 'thorn', 'crystal'])
    painters[kind] = (b, r) => undergrowth(b, r, grit, kind);
  const shapes = { oak: 'oak', rust: 'oak', maple: 'maple', birch: 'birch', violet: 'star' };
  for (const [kind, shape] of Object.entries(shapes))
    painters[kind] = (b, r) =>
      cluster(b, r, grit, shape, palettes[kind], { length: { birch: 44, maple: 60 }[kind] || 54 });
  Object.entries(sprite).forEach(([key, [x, y, w, h]], i) => {
    c.save();
    c.translate(x * cell, y * cell);
    c.beginPath();
    c.rect(2, 2, w * cell - 4, h * cell - 4);
    c.clip();
    c.scale(cell / 512, cell / 512);
    painters[key](c, random(811 + i * 97));
    c.restore();
  });
  return c;
}

// Carry the pigment of each sprite into its transparent surroundings. Without it, the smaller mip levels
// average in black and every distant tree grows a dark outline.
function spreadPigment(c) {
  const under = surfaceOf(side, side);
  for (const n of [32, 128, 512, 1024]) {
    const small = surfaceOf(n, n);
    small.drawImage(c.canvas, 0, 0, n, n);
    under.imageSmoothingQuality = 'high';
    for (let i = 0; i < 6; i++) under.drawImage(small.canvas, 0, 0, side, side);
  }
  under.drawImage(c.canvas, 0, 0);
  const alpha = c.getImageData(0, 0, side, side).data;
  const pixels = under.getImageData(0, 0, side, side).data;
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = alpha[i];
  return new Uint8Array(pixels.buffer);
}

// Thin leaves vanish when a sprite shrinks, because averaged alpha falls below the cut. Build the mip levels
// by hand and lift the alpha of every sprite until it covers as much of its cell as the full-size painting.
function mipChain(base) {
  const levels = [{ data: base, width: side, height: side }];
  const covered = (data, width, [x, y, w, h], tally) => {
    tally.fill(0);
    const unit = width / 4;
    for (let v = Math.ceil(y * unit); v < (y + h) * unit; v++)
      for (let u = Math.ceil(x * unit); u < (x + w) * unit; u++) tally[data[(v * width + u) * 4 + 3]]++;
    return tally.reduce((sum, n) => sum + n, 0);
  };
  const cells = Object.values(sprite),
    tally = new Uint32Array(256);
  const share = cells.map((cut) => {
    const total = covered(base, side, cut, tally);
    return tally.subarray(128).reduce((sum, n) => sum + n, 0) / total;
  });
  while (levels.at(-1).width > 1) {
    const { data: from, width: wide } = levels.at(-1),
      width = wide >> 1,
      data = new Uint8Array(width * width * 4);
    for (let y = 0; y < width; y++)
      for (let x = 0; x < width; x++) {
        const a = (y * 2 * wide + x * 2) * 4,
          b = a + wide * 4,
          to = (y * width + x) * 4;
        for (let k = 0; k < 4; k++)
          data[to + k] = (from[a + k] + from[a + 4 + k] + from[b + k] + from[b + 4 + k] + 2) >> 2;
      }
    if (width >= 64)
      cells.forEach((cut, i) => {
        let left = covered(data, width, cut, tally) * share[i],
          level = 255;
        while (level > 32 && (left -= tally[level]) > 0) level--;
        if (level >= 128) return;
        const unit = width / 4,
          [x, y, w, h] = cut;
        for (let v = Math.ceil(y * unit); v < (y + h) * unit; v++)
          for (let u = Math.ceil(x * unit); u < (x + w) * unit; u++) {
            const p = (v * width + u) * 4 + 3;
            data[p] = Math.min(255, (data[p] * 128) / level);
          }
      });
    levels.push({ data, width, height: width });
  }
  return levels;
}

let sheet;
export function foliageSheet() {
  if (sheet) return sheet;
  const pixels = spreadPigment(paintSheet());
  sheet = new T.DataTexture(pixels, side, side);
  sheet.mipmaps = mipChain(pixels);
  sheet.colorSpace = T.SRGBColorSpace;
  sheet.flipY = true;
  sheet.generateMipmaps = false;
  sheet.minFilter = T.LinearMipmapLinearFilter;
  sheet.magFilter = T.LinearFilter;
  sheet.anisotropy = 4;
  sheet.needsUpdate = true;
  return sheet;
}
