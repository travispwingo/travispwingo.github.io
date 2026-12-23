// Sprites for everything that grows low: grass, ferns, flowers, bushes and what lies on the forest floor.
import { fade, leafStamp, stampAt, surfaceOf, tau, wash } from './leafstamp.js';

// Each blade is a tapered ribbon, dark at the root with a sunlit edge. Rows overlap back to front.
// The outer blades start higher and the roots dissolve, so a clump has no hard base.
// `soft` grass bows over at the tips and melts into the ground over a longer stretch.
export function blades(c, rand, count, tones, { ground, height, lean = 170, width = 17, seeds, soft }) {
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
    const bendX = x + dir * lean * (soft ? 0.05 : 0.14),
      bendY = foot - h * (soft ? 0.92 : 0.74);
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
  const melt = c.createLinearGradient(0, ground - (soft ? 74 : 42), 0, ground);
  melt.addColorStop(0, '#0000');
  melt.addColorStop(1, '#000');
  wash(c, 512, ground, 'destination-out', 1, melt);
}

// A tapering fern frond. Every leaflet is itself notched, and the lower ones hang in shadow.
export function fern(c, rand) {
  const tones = [
    ['#1a3a26', '#2c5a32', '#4a7c3c'],
    ['#28542e', '#5c8c3c', '#b4c060'],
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
        c.strokeStyle = k ? '#e4e49c70' : '#16301c80';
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
  wash(c, 512, 512, 'source-atop', 1, fade(c, 512, ['#ffd98a3c', '#ffd98a00', '#14281ea8']));
}

// Flowers bloom in a loose dome over their own dark leaves. Heads tilt away from each other, so every one
// is seen from a slightly different side, and each drops a shadow on what lies behind it.
export function posy(c, rand, kind) {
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

export function undergrowth(c, rand, grit, kind) {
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

export function twigs(c, rand) {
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

export function litter(c, rand, grit) {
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


// A bush from the side: stems fan out of one root and carry leaves in ragged heaps of different heights.
// Painted pale, because every land dyes it. A thicket is taller, looser and shows more of its stems.
const hedge = [
  ['#3c4c3c', '#566a4a', '#7c8c58', '#a4ac74'],
  ['#4c6046', '#7a8c54', '#a8b068', '#dcd896'],
  ['#66784c', '#a0a860', '#d4ce84', '#fff4c4'],
];
export function bush(c, rand, grit, loose = false) {
  const layers = hedge.map((tone) => [0, 1].map(() => leafStamp(loose ? 'birch' : 'oak', tone, grit, rand)));
  const heaps = (
    loose
      ? [
        [140, 164, 72], [244, 104, 76], [362, 142, 76], [420, 250, 58], [92, 280, 56], [300, 236, 88],
        [186, 284, 84],
      ]
      : [
        [256, 156, 96], [146, 230, 90], [374, 220, 92], [92, 340, 58], [424, 338, 58], [310, 318, 106],
        [194, 336, 104],
      ]
  ).map(([x, y, r]) => [x + (rand() - 0.5) * 26, y + (rand() - 0.5) * 26, r]);
  for (const [x, y] of heaps)
    for (let k = 0; k < 3; k++)
      for (const [tone, w] of [
        ['#33241f', 8 - k * 2],
        ['#7c5c40', 3 - k * 0.7],
      ]) {
        c.strokeStyle = tone;
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(256 + (x - 256) * 0.16 + k * 9, 512);
        c.quadraticCurveTo(256 + (x - 256) * 0.4, 400, x + (k - 1) * 34, y + 20);
        c.stroke();
      }
  const size = loose ? 40 : 46;
  const leaf = (level, x, y, a, length) =>
    stampAt(c, layers[level][Math.floor(rand() * 2)], x, y, length, a, 0.7 + rand() * 0.3);
  for (const [x, y, r] of heaps) {
    for (let i = 0; i < 46; i++) {
      const a = i * 2.39996,
        d = Math.sqrt(1 - i / 46) * r * (1.1 + 0.16 * Math.sin(a * 3)) - size * 0.62;
      leaf(0, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, a + Math.PI / 2 + (rand() - 0.5) * 1.4, size);
    }
    const shade = c.createRadialGradient(x, y + r * 0.7, r * 0.1, x, y + r * 0.7, r * 1.1);
    shade.addColorStop(0, '#1c2c2cb0');
    shade.addColorStop(1, '#1c2c2c00');
    wash(c, 512, 512, 'source-atop', 0.8, shade);
    for (const [level, count, lift] of [
      [1, 34, 0.12],
      [2, 17, 0.36],
    ])
      for (let i = 0; i < count; i++) {
        const a = -Math.PI / 2 + (rand() - 0.5) * (level > 1 ? 3 : 4.6),
          d = r * (1.02 - 1.2 * (i / count) ** 0.8) * (level > 1 ? 0.86 : 1) - size * 0.3;
        leaf(
          level,
          x + Math.cos(a) * d,
          y - r * lift * 0.4 + Math.sin(a) * d * 0.86,
          a + Math.PI / 2 + (rand() - 0.5) * 1.3,
          size * (0.76 + rand() * 0.4),
        );
      }
  }
  wash(c, 512, 512, 'source-atop', 1, fade(c, 512, ['#fff0b026', '#fff0b000', '#12262c66']));
  // The foot thins out, so that the bush grows from the grass and is not set down on it.
  for (let i = 0; i < 30; i++) {
    const x = rand() * 512;
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.ellipse(x, 516, 9 + rand() * 12, 18 + rand() * 46, 0, 0, tau);
    c.fill();
  }
  c.globalCompositeOperation = 'source-over';
}

// A tall spike of bells over a rosette of leaves.
export function foxglove(c, rand) {
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.3,
      l = 62 + rand() * 40;
    const g = c.createLinearGradient(64, 508, 64 + Math.cos(a) * l, 508 + Math.sin(a) * l);
    g.addColorStop(0, '#2c4a3c');
    g.addColorStop(1, '#84a058');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(64 + (Math.cos(a) * l) / 2, 506 + (Math.sin(a) * l) / 2, l / 2, 9, a, 0, tau);
    c.fill();
  }
  c.strokeStyle = '#5c7c4c';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(64, 508);
  c.quadraticCurveTo(58, 250, 66, 18);
  c.stroke();
  for (let i = 0; i < 34; i++) {
    const t = i / 34,
      s = i % 2 ? 1 : -1,
      x = 62 + s * (9 + 13 * (1 - t)),
      y = 330 - t * 306,
      r = 5 + 15 * (1 - t) ** 0.8;
    for (const [tone, k, o] of [
      ['#5c2c6c', 1.12, 0],
      ['#a858a4', 0.92, 1.5],
      ['#e8a4d4', 0.5, 4],
    ]) {
      c.fillStyle = tone;
      c.beginPath();
      c.ellipse(x - o * 0.6, y - o, r * 0.72 * k, r * k, s * -0.5, 0, tau);
      c.fill();
    }
  }
}

// A family of red caps, the small ones pressed against the large one.
export function toadstools(c, rand) {
  for (const [x, y, h] of [
    [92, 96, 74],
    [190, 128, 58],
    [48, 176, 40],
    [140, 190, 46],
    [222, 200, 34],
  ]) {
    const w = h * 0.2,
      stem = c.createLinearGradient(x - w, 0, x + w, 0);
    stem.addColorStop(0, '#fff4dc');
    stem.addColorStop(1, '#a08c80');
    c.fillStyle = stem;
    c.beginPath();
    c.moveTo(x - w * 0.8, y);
    c.quadraticCurveTo(x - w * 0.6, 240, x - w * 1.3, 254);
    c.lineTo(x + w * 1.3, 254);
    c.quadraticCurveTo(x + w * 0.6, 240, x + w * 0.8, y);
    c.fill();
    c.fillStyle = '#6c5450';
    c.beginPath();
    c.ellipse(x, y + 2, h * 0.52, h * 0.15, 0, 0, tau);
    c.fill();
    const cap = c.createRadialGradient(x - h * 0.2, y - h * 0.42, 2, x, y, h * 0.75);
    cap.addColorStop(0, '#ff9a5c');
    cap.addColorStop(0.4, '#d8402c');
    cap.addColorStop(1, '#6c1a24');
    c.fillStyle = cap;
    c.beginPath();
    c.moveTo(x - h * 0.6, y + 3);
    c.bezierCurveTo(x - h * 0.56, y - h * 0.72, x + h * 0.56, y - h * 0.72, x + h * 0.6, y + 3);
    c.quadraticCurveTo(x, y + h * 0.16, x - h * 0.6, y + 3);
    c.fill();
    for (const [u, v, r] of [
      [-0.28, -0.2, 0.075],
      [0.02, -0.38, 0.09],
      [0.28, -0.16, 0.07],
      [0, -0.12, 0.06],
      [-0.44, -0.04, 0.045],
    ]) {
      c.fillStyle = '#fff0d8';
      c.beginPath();
      c.ellipse(x + u * h, y + v * h, r * h * (0.9 + rand() * 0.3), r * h * 0.74, 0, 0, tau);
      c.fill();
    }
  }
}

// Broad leaves close to the ground, for damp and shady places.
export function broadleaf(c, rand, grit) {
  const tones = [
    ['#1f3c34', '#33604a', '#578050', '#9cb06c'],
    ['#335c42', '#5c8a4c', '#94ac5c', '#e4e09c'],
  ];
  const stamps = tones.map((tone) => leafStamp('birch', tone, grit, rand));
  for (let i = 0; i < 17; i++) {
    const a = (((i * 7) % 17) / 16 - 0.5) * 2.7;
    stampAt(
      c,
      stamps[i > 8 ? 1 : 0],
      128 + a * 12,
      252,
      (96 + rand() * 46) * (1 - Math.abs(a) * 0.12),
      a,
      1.1,
    );
  }
  wash(c, 256, 256, 'source-atop', 1, fade(c, 256, ['#fff0a81c', '#fff0a800', '#0c222c80']));
}
