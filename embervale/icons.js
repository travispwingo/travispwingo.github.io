// Every picture in the interface: abilities, equipment, goods, talents and auras.
// Each is painted once on a small canvas. Backdrops and many subjects are cropped from the game's own
// paintings; the rest are silhouettes built up with brush strokes, a light from the top left and a dark outline.
import { painting } from './gallery.js';
import { abilities, schools } from './abilities.js';
import { gear } from './items.js';
import { random } from './realm.js';

const SIZE = 128;
const hex = (n) => '#' + n.toString(16).padStart(6, '0');
export const schoolColor = (school) => hex(schools[school] ?? 0xffd36b);

// ——— Pigments: shadow, middle, light, sparkle ———
const ramps = {
  steel: ['#141a2b', '#5a6a88', '#b8c8de', '#ffffff'],
  iron: ['#15131c', '#474658', '#8d8ea6', '#dfe4f2'],
  gold: ['#4a2006', '#b56a18', '#f6c354', '#fff8cc'],
  wood: ['#24110a', '#63381a', '#ab6c34', '#e9b070'],
  leather: ['#270f0a', '#6f3420', '#ae6036', '#efad74'],
  bone: ['#4b3323', '#ab906b', '#ead9b2', '#fffdec'],
  ice: ['#0b3166', '#2f86d4', '#9fe2ff', '#ffffff'],
  ember: ['#5a0c02', '#d9430a', '#ffb12c', '#fff7c4'],
  leaf: ['#0d3413', '#2f8a2c', '#8fdc46', '#f0ffb0'],
  violet: ['#23104f', '#6d35bd', '#c08bff', '#f8e8ff'],
  shadow: ['#0d0718', '#3a2260', '#7d58b8', '#d9c0ff'],
  light: ['#7a4205', '#e39a1c', '#ffe27a', '#ffffff'],
  blood: ['#3d0206', '#a3121a', '#ee4a3c', '#ffc9b0'],
  blue: ['#0a1547', '#1f47b8', '#5f94f6', '#dceaff'],
  venom: ['#18330a', '#4f9414', '#b2ee3c', '#fbffc6'],
  cream: ['#6a4a2c', '#c9a878', '#f6e4bd', '#fffdf2'],
  meat: ['#4a0f12', '#b03a34', '#ea8570', '#ffe2d0'],
  crust: ['#4a2008', '#b0662a', '#ecb066', '#fff0c4'],
  stone: ['#1c1b2a', '#55546c', '#9897ac', '#e4e4f0'],
  rose: ['#5a0a34', '#c93a80', '#ff96bd', '#ffeef6'],
  wind: ['#0c3d43', '#35938f', '#a7ecd9', '#ffffff'],
};
// Which of the nine material paintings lends its surface to a pigment: column, row.
const hides = { steel: [0, 2], iron: [0, 2], stone: [2, 0], wood: [0, 1], leather: [0, 1], leaf: [2, 2] };
const washes = {
  steel: '#8a4a2a',
  blood: '#9c1016',
  life: '#1d8a34',
  storm: '#3a63c4',
  ward: '#2c62ac',
  arrow: '#4c7a22',
  venom: '#46861a',
  frost: '#1f78c4',
  wind: '#2f8c8a',
  fire: '#c43c08',
  arcane: '#7a36c8',
  light: '#b9801c',
  shadow: '#4a2a92',
  nature: '#35761f',
  gear: '#2c3760',
  hearth: '#70452a',
};
// ——— Backdrops ———
// Quiet corners of the sixteen icon paintings: cell, then a square inside it.
const corners = [
  [0, 0.02, 0.02, 0.42],
  [6, 0.62, 0.6, 0.36],
  [2, 0.56, 0.56, 0.42],
  [10, 0.0, 0.52, 0.3],
];
function cell(c, n, [u, v, s] = [0.015, 0.015, 0.97], { tint, flip, angle = 0, blend = 'hue' } = {}) {
  const img = painting('icons'),
    unit = img.naturalWidth / 4;
  c.save();
  c.translate(50, 50);
  c.rotate(angle);
  c.scale(flip ? -1 : 1, 1);
  if (angle) c.scale(1.4, 1.4);
  c.drawImage(
    img,
    ((n % 4) + u) * unit,
    (Math.floor(n / 4) + v) * unit,
    s * unit,
    s * unit,
    -50,
    -50,
    100,
    100,
  );
  c.restore();
  if (!tint) return;
  c.save();
  c.globalCompositeOperation = blend;
  c.fillStyle = tint;
  c.fillRect(0, 0, 100, 100);
  c.restore();
}
function ground(c, school, n = 0) {
  const [i, ...rect] = corners[n % 4];
  cell(c, i, rect, { tint: washes[school] || school, blend: 'color', flip: n % 2 });
  const glow = c.createRadialGradient(46, 42, 4, 50, 50, 68);
  glow.addColorStop(0, (washes[school] || school) + 'd0');
  glow.addColorStop(1, '#05040c00');
  c.save();
  c.globalCompositeOperation = 'screen';
  c.fillStyle = glow;
  c.fillRect(0, 0, 100, 100);
  c.restore();
}
// ——— Painted silhouettes ———
let grain = random(7),
  drawn = false;
function forge(c, d, pigment, { glow, line = 2.2, strokes = 46, tilt = 0.8 } = {}) {
  const path = d instanceof Path2D ? d : new Path2D(d),
    ramp = ramps[pigment] || pigment;
  drawn = true;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.shadowColor = glow || '#000c';
  c.shadowBlur = glow ? 26 : 9;
  if (!glow) c.shadowOffsetX = c.shadowOffsetY = 4;
  c.fillStyle = ramp[1];
  c.fill(path);
  if (glow) c.fill(path);
  c.shadowColor = 'transparent';
  c.strokeStyle = '#0a0610';
  c.lineWidth = line * 1.7;
  c.stroke(path);
  c.clip(path);
  const base = c.createLinearGradient(14, 8, 84, 94);
  base.addColorStop(0, ramp[2]);
  base.addColorStop(0.45, ramp[1]);
  base.addColorStop(1, ramp[0]);
  c.fillStyle = base;
  c.fillRect(-10, -10, 120, 120);
  // Loose strokes break up the gradient the way a loaded brush does.
  for (let i = 0; i < strokes; i++) {
    const x = grain() * 100,
      y = grain() * 100,
      l = 5 + grain() * 17,
      a = tilt + (grain() - 0.5) * 0.9;
    const tone = 1 - (x + y) / 200 + (grain() - 0.5) * 0.8;
    c.strokeStyle = tone > 0.78 ? ramp[3] : tone > 0.48 ? ramp[2] : tone > 0.2 ? ramp[1] : ramp[0];
    c.globalAlpha = 0.16 + grain() * 0.28;
    c.lineWidth = 1 + grain() * 4.5;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(
      x + (l / 2) * Math.cos(a) + 2,
      y + (l / 2) * Math.sin(a),
      x + l * Math.cos(a),
      y + l * Math.sin(a),
    );
    c.stroke();
  }
  // Pigment texture from the workshop paintings, so flat areas keep their brushwork.
  const m = painting('materials'),
    u = m.naturalWidth / 3,
    [col, row] = hides[pigment] || [2, 1];
  c.globalAlpha = 0.55;
  c.globalCompositeOperation = 'soft-light';
  c.drawImage(
    m,
    u * (col + 0.05 + grain() * 0.3),
    u * (row + 0.05 + grain() * 0.3),
    u * 0.55,
    u * 0.55,
    0,
    0,
    100,
    100,
  );
  c.globalCompositeOperation = 'source-over';
  // Round the form: shade gathers along the lower right, light along the upper left.
  const outside = new Path2D('M-60 -60H160V160H-60Z');
  outside.addPath(path);
  for (const [color, d, blur, alpha] of [
    [ramp[0], -8, 15, 1],
    [ramp[3], 3, 6, 0.5],
  ]) {
    c.globalAlpha = alpha;
    c.shadowColor = color;
    c.shadowBlur = blur;
    c.shadowOffsetX = c.shadowOffsetY = d;
    c.fillStyle = '#000';
    c.fill(outside, 'evenodd');
  }
  c.shadowColor = 'transparent';
  c.globalAlpha = 0.75;
  c.lineWidth = 1.1;
  c.translate(1.3, 1.5);
  c.strokeStyle = ramp[3];
  c.stroke(path);
  c.restore();
}
function line(c, d, color, width, glow) {
  const path = new Path2D(d);
  c.save();
  c.lineCap = c.lineJoin = 'round';
  if (glow) {
    c.shadowColor = glow;
    c.shadowBlur = 16;
  }
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke(path);
  c.restore();
}
function orb(c, x, y, r, color, core = '#fff') {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, core);
  g.addColorStop(0.28, color);
  g.addColorStop(1, color + '00');
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
function spark(c, x, y, r, color = '#fff') {
  c.save();
  c.translate(x, y);
  c.shadowColor = color;
  c.shadowBlur = 10;
  c.fillStyle = '#fff';
  const w = r * 0.13;
  c.fill(new Path2D(`M0 ${-r}L${w} ${-w}L${r} 0L${w} ${w}L0 ${r}L${-w} ${w}L${-r} 0L${-w} ${-w}Z`));
  c.restore();
}
function turned(c, x, y, angle, scale, draw) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  c.translate(-50, -50);
  draw();
  c.restore();
}
const burst = (x, y, r, inner, n, spin = 0) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = spin + (i * Math.PI) / n,
      d = i % 2 ? inner : r;
    return (i ? 'L' : 'M') + (x + Math.sin(a) * d).toFixed(1) + ' ' + (y - Math.cos(a) * d).toFixed(1);
  }).join('') + 'Z';
const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
// ——— Details lifted from the hero painting, on a clean edge ———
let cut;
export function heroCut() {
  if (cut) return cut;
  const img = painting('heroes');
  cut = document.createElement('canvas');
  cut.width = img.naturalWidth;
  cut.height = img.naturalHeight;
  const c = cut.getContext('2d', { willReadFrequently: true });
  c.drawImage(img, 0, 0);
  // The painting keeps a faint halo in its alpha channel. This is the same cutoff as the menu's #cutout filter.
  const px = c.getImageData(0, 0, cut.width, cut.height);
  for (let i = 3; i < px.data.length; i += 4) px.data[i] = px.data[i] * 2.5 - 331;
  c.putImageData(px, 0, 0);
  return cut;
}
function detail(c, [x, y, s], tint) {
  const layer = document.createElement('canvas');
  layer.width = layer.height = SIZE;
  const l = layer.getContext('2d');
  l.drawImage(heroCut(), x, y, s, s, 0, 0, SIZE, SIZE);
  if (tint) {
    l.globalCompositeOperation = 'source-atop';
    l.globalAlpha = 0.72;
    const copy = document.createElement('canvas');
    copy.width = copy.height = SIZE;
    const t = copy.getContext('2d');
    t.drawImage(layer, 0, 0);
    t.globalCompositeOperation = 'color';
    t.fillStyle = tint;
    t.fillRect(0, 0, SIZE, SIZE);
    l.drawImage(copy, 0, 0);
  }
  c.save();
  c.shadowColor = '#000d';
  c.shadowBlur = 12;
  c.drawImage(layer, 0, 0, 100, 100);
  c.restore();
}
// ——— Reusable subjects ———
const arrow = (c, tip = 'steel', glow) => {
  forge(c, 'M47 24L53 24L53 84L47 84Z', 'wood', { strokes: 20 });
  forge(c, 'M50 3L64 30L50 24L36 30Z', tip, { glow });
  forge(c, 'M50 74L62 82L62 97L50 90L38 97L38 82Z', 'cream', { strokes: 20 });
};
const shield = (c, face = 'blue', rim = 'gold') => {
  forge(c, 'M50 6C62 14 76 17 90 16C92 54 76 82 50 96C24 82 8 54 10 16C24 17 38 14 50 6Z', rim);
  forge(c, 'M50 17C60 23 70 26 80 25C80 54 68 74 50 85C32 74 20 54 20 25C30 26 40 23 50 17Z', face);
};
const heart = 'M50 90C18 66 8 50 10 32C12 14 38 8 50 28C62 8 88 14 90 32C92 50 82 66 50 90Z';
const boot = 'M30 8L64 5L66 48C70 58 88 62 92 74L93 88L56 90L50 84L46 91L22 90C20 70 34 56 30 8Z';
const flame =
  'M50 4C56 24 80 34 80 62C80 82 66 95 50 95C32 95 19 82 20 62C21 48 32 44 32 28C40 32 43 38 44 46C52 36 52 20 50 4Z';
const drop = 'M50 6C62 30 80 46 80 66C80 84 66 95 50 95C34 95 20 84 20 66C20 46 38 30 50 6Z';
const paw = (c, pigment) => {
  forge(c, 'M50 46C66 46 80 64 78 78C76 92 60 86 50 86C40 86 24 92 22 78C20 64 34 46 50 46Z', pigment);
  for (const [x, y, a] of [
    [20, 44, -0.5],
    [38, 26, -0.15],
    [62, 26, 0.15],
    [80, 44, 0.5],
  ])
    turned(c, x, y, a, 0.3, () =>
      forge(c, 'M50 0C76 10 82 80 50 96C18 80 24 10 50 0Z', pigment, { line: 5 }),
    );
};
const book = (c, cover, sign) => {
  forge(c, 'M14 18L52 10L88 20L88 82L52 92L14 80Z', cover);
  forge(c, 'M20 78L52 88L84 79L84 85L52 95L20 84Z', 'cream', { strokes: 24 });
  forge(c, burst(51, 48, 21, 9, 4), 'gold', { glow: sign });
  for (const y of [22, 72]) forge(c, `M14 ${y}L26 ${y - 2}L26 ${y + 6}L14 ${y + 7}Z`, 'gold', { strokes: 8 });
};
const flower = (c, petal, n = 6) => {
  line(c, 'M52 96C48 76 52 66 50 46', '#0c260c', 9);
  line(c, 'M52 96C48 76 52 66 50 46', '#4fa036', 5);
  forge(c, 'M50 82C30 84 16 72 12 58C32 56 46 66 50 82Z', 'leaf');
  forge(c, 'M52 78C70 80 86 68 90 52C70 50 56 60 52 78Z', 'leaf');
  for (let i = 0; i < n; i++)
    turned(
      c,
      50 + 19 * Math.sin((i * 6.283) / n),
      38 - 19 * Math.cos((i * 6.283) / n),
      (i * 6.283) / n,
      0.36,
      () => forge(c, 'M50 2C84 22 80 78 50 98C20 78 16 22 50 2Z', petal, { line: 4, strokes: 22 }),
    );
  forge(c, ring(50, 38, 9), 'light', { glow: '#ffd76a' });
};
const rock = (c, vein, glow) => {
  forge(c, 'M8 66L22 34L44 16L70 20L90 46L92 72L70 90L30 90Z', 'stone');
  line(c, 'M44 16L48 44L30 90M48 44L90 46M48 44L22 34', '#15131f99', 2.5);
  for (const [x, y, s, a] of [
    [34, 52, 0.26, 0.2],
    [64, 40, 0.3, 0.9],
    [60, 70, 0.32, -0.4],
    [80, 62, 0.17, 0.3],
  ])
    turned(c, x, y, a, s, () =>
      forge(c, 'M50 0L88 34L74 92L30 100L8 44Z', vein, { glow, line: 5, strokes: 20 }),
    );
};
const cloak = (c, tint) => {
  const drape = new Path2D(
    'M34 10C42 18 58 18 66 10C82 26 90 62 94 92C78 86 72 96 60 90C52 97 46 97 38 91C28 97 20 86 6 92C10 62 18 26 34 10Z',
  );
  forge(c, drape, 'blue');
  c.save();
  c.clip(drape);
  const m = painting('materials'),
    u = m.naturalWidth / 3;
  c.globalAlpha = 0.9;
  c.drawImage(m, u * 1.12, u * 2.05, u * 0.76, u * 0.9, 6, 8, 88, 88);
  c.globalAlpha = 1;
  if (tint) {
    c.globalCompositeOperation = 'hue';
    c.fillStyle = tint;
    c.fillRect(0, 0, 100, 100);
  }
  c.restore();
  line(c, 'M34 10C42 18 58 18 66 10', '#f6c354', 5);
  forge(c, ring(50, 18, 6), 'gold');
};
const sword = (c, blade = 'steel', glow) => {
  forge(c, 'M50 2L59 16L57 66L43 66L41 16Z', blade, { glow, tilt: 1.5 });
  line(c, 'M50 12L50 62', '#0a122766', 2);
  forge(c, 'M24 62C36 70 64 70 76 62L78 72C64 78 36 78 22 72Z', 'gold');
  forge(c, 'M45 75L55 75L55 90L45 90Z', 'leather', { strokes: 10 });
  forge(c, ring(50, 93, 6), 'gold');
};
const hare =
  'M62 92L26 92C12 90 12 72 24 64C30 52 44 52 52 46C44 34 38 14 46 8C56 12 60 28 60 38C64 24 74 14 82 18C84 30 74 42 70 46C82 50 90 58 86 66C80 72 72 70 68 72C70 80 72 88 62 92Z';
const lion = new Path2D(
  'M2 74L14 56L39 26L72 14L80 24L95 4L112 2L140 61L127 94L109 124L79 121L64 127L47 146L39 157L4 149L17 130L10 114L14 96L3 89Z',
);
export function lionHead(c, x, y, scale, flip) {
  c.save();
  c.translate(x, y);
  c.scale(flip ? -scale : scale, scale);
  c.clip(lion);
  c.drawImage(heroCut(), 36, 94, 144, 160, 0, 0, 144, 160);
  c.restore();
}
const stars = (c, list, color) => list.forEach(([x, y, r]) => spark(c, x, y, r, color));

// ——— The catalogue ———
const flask = (tint) => (c) => cell(c, 10, undefined, { tint });
const chart = {
  // Warrior
  strike: (c) => cell(c, 0),
  charge(c) {
    ground(c, 'fire', 0);
    for (const [y, w] of [
      [22, 5],
      [46, 8],
      [70, 6],
      [86, 3],
    ])
      line(c, `M${56 + w} ${y}L99 ${y - 5}`, '#ffd98acc', w, '#ff6a24');
    lionHead(c, 4, 4, 0.6);
  },
  rend(c) {
    ground(c, 'blood', 3);
    for (const [x, s] of [
      [2, 0.86],
      [24, 1],
      [46, 0.86],
    ])
      turned(c, 27 + x, 50, 0.42, s, () =>
        forge(c, 'M50 0C62 30 60 68 46 100C44 66 42 32 50 0Z', 'blood', { glow: '#ff5030', strokes: 20 }),
      );
    stars(c, [[70, 18, 12]], '#ff8a60');
  },
  wind(c) {
    ground(c, 'life', 1);
    forge(c, heart, 'blood', { glow: '#7dff8a' });
    line(c, 'M4 66C24 40 36 84 52 56C64 36 76 62 97 34', '#e9ffd8', 5, '#59ff6e');
    stars(
      c,
      [
        [80, 20, 13],
        [18, 24, 9],
      ],
      '#9dff9a',
    );
  },
  thunder(c) {
    cell(c, 7, [0.1, 0.1, 0.8], { tint: '#3a78ff' });
    for (const [r, w] of [
      [40, 3],
      [27, 5],
    ])
      line(
        c,
        `M${50 - r} 78a${r} ${r * 0.32} 0 1 0 ${r * 2} 0a${r} ${r * 0.32} 0 1 0 ${-r * 2} 0Z`,
        '#dff0ff',
        w,
        '#5aa0ff',
      );
    forge(c, 'M58 2L30 46L48 46L36 82L74 34L54 36L72 2Z', 'light', { glow: '#bfe0ff' });
  },
  bash(c) {
    cell(c, 4, [0.12, 0.1, 0.8]);
    forge(c, burst(68, 30, 32, 12, 8, 0.2), 'light', { glow: '#ffdf8a' });
  },
  wall(c) {
    ground(c, 'ward', 2);
    shield(c, 'blue', 'steel');
    c.save();
    c.clip(new Path2D('M50 17C60 23 70 26 80 25C80 54 68 74 50 85C32 74 20 54 20 25C30 26 40 23 50 17Z'));
    const m = painting('materials'),
      u = m.naturalWidth / 3;
    c.drawImage(m, u * 1.14, u * 2.06, u * 0.72, u * 0.82, 17, 14, 66, 74);
    c.restore();
    stars(c, [[24, 20, 13]], '#9fd8ff');
  },
  execute(c) {
    ground(c, 'blood', 0);
    turned(c, 50, 52, 0.7, 1.02, () => {
      forge(c, 'M46 6L54 6L55 98L45 98Z', 'wood');
      forge(c, 'M54 14C74 4 90 12 94 30C92 50 76 58 54 48Z', 'steel');
      forge(c, 'M46 14C26 4 10 12 6 30C8 50 24 58 46 48Z', 'steel');
      forge(c, 'M42 22L58 22L58 40L42 40Z', 'gold');
    });
    line(c, 'M22 60C18 70 20 78 18 88M34 74L33 84', '#e0202a', 5, '#ff3a2a');
  },
  // Hunter
  aimed: (c) => cell(c, 1),
  sting(c) {
    ground(c, 'venom', 1);
    turned(c, 50, 48, 0.72, 0.98, () => arrow(c, 'venom', '#a8ff3a'));
    for (const [x, y, s] of [
      [22, 70, 0.2],
      [38, 86, 0.15],
      [14, 46, 0.13],
    ])
      turned(c, x, y, 0, s, () => forge(c, drop, 'venom', { glow: '#a8ff3a', line: 6 }));
  },
  mend(c) {
    ground(c, 'life', 1);
    turned(c, 50, 50, -0.6, 1, () => {
      forge(c, 'M6 32L94 32L94 68L6 68Z', 'cream');
      line(c, 'M20 32L34 68M66 32L80 68', '#8a6a4a99', 3);
      forge(c, 'M43 36L57 36L57 43L64 43L64 57L57 57L57 64L43 64L43 57L36 57L36 43L43 43Z', 'blood', {
        strokes: 16,
      });
    });
    turned(c, 24, 24, -0.6, 0.42, () =>
      forge(c, 'M50 2C84 22 80 78 50 98C20 78 16 22 50 2Z', 'leaf', { line: 4 }),
    );
  },
  daze(c) {
    ground(c, 'arrow', 0);
    forge(c, boot, 'leather');
    turned(c, 48, 46, 2.3, 0.94, () => arrow(c));
  },
  multi(c) {
    ground(c, 'arrow', 1);
    for (const [x, a] of [
      [24, -0.36],
      [76, 0.36],
      [50, 0],
    ])
      turned(c, x, 52, a, 0.94, () => arrow(c, 'gold', '#d8ff7a'));
  },
  trap(c) {
    ground(c, 'frost', 2);
    line(c, 'M8 62a42 22 0 1 0 84 0a42 22 0 1 0 -84 0', '#eafcff', 5, '#4fc8ff');
    forge(
      c,
      'M8 60C8 34 28 20 50 20C72 20 92 34 92 60L82 60L74 42L68 58L58 36L50 56L42 36L32 58L26 42L18 60Z',
      'ice',
      { glow: '#58c8ff' },
    );
    forge(
      c,
      'M8 64L18 64L26 80L34 66L44 86L50 68L56 86L66 66L74 80L82 64L92 64C92 84 72 94 50 94C28 94 8 84 8 64Z',
      'steel',
    );
  },
  leap(c) {
    ground(c, 'wind', 2);
    for (const [x, y] of [
      [6, 84],
      [12, 68],
      [2, 52],
    ])
      line(c, `M${x} ${y}C24 ${y + 6} 34 ${y - 2} 52 ${y - 8}`, '#eafff8', 4, '#7cffe0');
    turned(c, 60, 44, -0.35, 0.86, () => forge(c, boot, 'leather'));
    forge(c, 'M24 44C10 30 10 16 14 6C22 16 34 16 44 26C46 34 40 44 24 44Z', 'cream');
  },
  rapid(c) {
    cell(c, 1, [0, 0, 1], { tint: '#e08a1c' });
    for (const y of [26, 42, 74]) line(c, `M2 ${y + 14}L58 ${y}`, '#fff3b8', 3, '#ffb12c');
  },
  // Mage
  firebolt: (c) => cell(c, 5),
  blast(c) {
    cell(c, 5, [0.05, 0.35, 0.55], { flip: true });
    forge(c, burst(50, 52, 46, 20, 9, 0.2), 'ember', { glow: '#ffb02c' });
    orb(c, 50, 52, 30, '#ffd76a');
  },
  nova(c) {
    ground(c, 'frost', 2);
    line(c, ring(50, 50, 42), '#9fe8ff88', 5, '#3fb8ff');
    for (let i = 0; i < 3; i++)
      turned(c, 50, 50, (i * Math.PI) / 3, 1, () =>
        forge(
          c,
          'M50 4L56 20L66 16L58 30L55 50L58 70L66 84L56 80L50 96L44 80L34 84L42 70L45 50L42 30L34 16L44 20Z',
          'ice',
          { glow: '#68d4ff', strokes: 20 },
        ),
      );
    orb(c, 50, 50, 18, '#a8f0ff');
  },
  barrier(c) {
    ground(c, 'arcane', 2);
    orb(c, 50, 50, 50, '#8a4ae8', '#e8d0ff66');
    line(c, ring(50, 50, 39), '#f0deff', 3.5, '#c070ff');
    line(c, 'M20 38C26 22 40 15 54 15', '#ffffff', 5, '#e0b0ff');
    forge(c, burst(50, 52, 24, 9, 5), 'light', { glow: '#ffe9a0' });
  },
  blink(c) {
    cell(c, 7, [0.05, 0.05, 0.9], { tint: '#a030ff', angle: 0.6 });
    for (const [x, a] of [
      [22, 0.25],
      [40, 0.5],
      [62, 1],
    ]) {
      c.globalAlpha = a;
      turned(c, x, 52, 0.12, 0.84, () =>
        forge(
          c,
          'M50 4C60 4 64 14 60 24L74 40L68 58L62 54L66 96L52 96L50 70L44 96L32 96L36 54L30 58L26 40L40 24C36 14 40 4 50 4Z',
          a === 1 ? 'violet' : 'shadow',
          { glow: '#d890ff' },
        ),
      );
    }
    c.globalAlpha = 1;
  },
  counter(c) {
    cell(c, 7, [0.1, 0.1, 0.8], { tint: '#3a48ff' });
    line(c, ring(50, 50, 34), '#120a30', 13);
    line(c, ring(50, 50, 34), '#d9b0ff', 7, '#a040ff');
    line(c, 'M25 25L75 75', '#120a30', 15);
    line(c, 'M25 25L75 75', '#ffe0a0', 8, '#ff9a3a');
  },
  starfall(c) {
    ground(c, 'arcane', 2);
    for (const [x, y, r] of [
      [26, 34, 15],
      [70, 26, 11],
      [58, 66, 24],
      [18, 78, 9],
    ]) {
      line(c, `M${x} ${y}L${x + r * 1.7} ${y - r * 2.2}`, '#d9a8ffaa', r * 0.7, '#a040ff');
      forge(c, burst(x, y, r, r * 0.42, 5, 0.3), 'light', { glow: '#ffdca0', line: 1.6, strokes: 16 });
    }
  },
  hex(c) {
    ground(c, 'arcane', 0);
    orb(c, 52, 56, 48, '#8a3ae0', '#d9a0ff');
    forge(c, hare, 'cream', { glow: '#e0a0ff' });
    c.fillStyle = '#3a1050';
    c.fill(new Path2D(ring(74, 56, 2.6)));
    stars(
      c,
      [
        [20, 24, 12],
        [86, 82, 9],
      ],
      '#f0c0ff',
    );
  },
  // Cleric
  sunray: (c) => cell(c, 3),
  restore: (c) => cell(c, 6, undefined, { tint: '#d89a20' }),
  word(c) {
    ground(c, 'light', 0);
    forge(c, 'M16 14L78 8L88 84L24 94Z', 'cream');
    line(c, 'M52 22L52 80M52 24L32 44M52 24L72 42M34 62L52 50L70 60', '#7a2208', 10);
    line(c, 'M52 22L52 80M52 24L32 44M52 24L72 42M34 62L52 50L70 60', '#ffb52e', 5, '#ff7a10');
  },
  ward(c) {
    ground(c, 'light', 2);
    shield(c, 'cream', 'gold');
    forge(c, burst(50, 50, 26, 13, 8), 'light', { glow: '#ffd04a' });
  },
  renew(c) {
    ground(c, 'life', 1);
    line(c, 'M12 88C6 40 40 8 84 14C96 50 60 88 22 78', '#fff2a8', 5, '#ffe04a');
    turned(c, 54, 50, 0.7, 0.86, () => {
      forge(c, 'M50 2C84 22 84 74 50 98C16 74 16 22 50 2Z', 'leaf', { glow: '#c8ff6a' });
      line(c, 'M50 12L50 94M50 40L66 28M50 40L34 28M50 62L68 48M50 62L32 48', '#15501acc', 2.5);
    });
  },
  hammer(c) {
    ground(c, 'light', 0);
    orb(c, 58, 34, 50, '#ffbf3a', '#fff2b0');
    turned(c, 50, 54, 0.62, 1, () => {
      forge(c, 'M46 36L54 36L55 98L45 98Z', 'wood');
      forge(c, 'M16 8L84 8L90 24L84 42L16 42L10 24Z', 'gold');
      forge(c, 'M34 4L66 4L66 46L34 46Z', 'steel');
      forge(c, burst(50, 25, 13, 6, 6), 'light', { glow: '#ffe890' });
    });
  },
  bless(c) {
    ground(c, 'light', 3);
    orb(c, 50, 58, 60, '#ff9a2a', '#fff6c0');
    forge(c, burst(50, 62, 56, 25, 12), 'light', { glow: '#ffcf4a' });
    forge(c, ring(50, 62, 23), 'gold');
    forge(c, 'M-4 68C24 56 40 74 58 66C76 58 88 70 104 64L104 104L-4 104Z', 'leaf');
  },
  hallow(c) {
    ground(c, 'light', 2);
    for (const [x, w, h] of [
      [24, 12, 70],
      [50, 20, 90],
      [76, 12, 70],
    ]) {
      const g = c.createLinearGradient(0, 84 - h, 0, 84);
      g.addColorStop(0, '#fff6c800');
      g.addColorStop(1, '#fff2b0');
      c.fillStyle = g;
      c.fillRect(x - w / 2, 84 - h, w, h);
    }
    for (const r of [44, 28])
      line(
        c,
        `M${50 - r} 78a${r} ${r * 0.36} 0 1 0 ${r * 2} 0a${r} ${r * 0.36} 0 1 0 ${-r * 2} 0Z`,
        '#ffe890',
        4,
        '#ffb020',
      );
    stars(
      c,
      [
        [50, 30, 18],
        [24, 48, 9],
        [78, 44, 9],
      ],
      '#ffe07a',
    );
  },
  // Consumables and materials
  attack: (c) => {
    ground(c, 'steel', 0);
    turned(c, 50, 50, 0.78, 1, () => sword(c));
    turned(c, 50, 50, -0.78, 1, () => sword(c));
  },
  potion: flask(),
  mana: flask('#2a6cff'),
  fury: flask('#ff7a10'),
  stone: (c) => cell(c, 10, undefined, { tint: '#9a7a58', blend: 'color' }),
  swift: flask('#39d43a'),
  bread(c) {
    ground(c, 'hearth', 0);
    forge(c, 'M10 60C8 36 34 22 58 24C82 26 96 42 92 62C90 76 74 82 50 82C26 82 12 78 10 60Z', 'crust');
    for (const x of [28, 46, 64]) line(c, `M${x} 36C${x + 8} 42 ${x + 8} 52 ${x + 2} 60`, '#fff0c4', 5);
  },
  feast(c) {
    ground(c, 'hearth', 3);
    forge(c, 'M4 74C4 64 96 64 96 74C96 90 70 94 50 94C30 94 4 90 4 74Z', 'steel');
    turned(c, 52, 44, 0.5, 0.92, () => {
      forge(c, 'M44 62L56 62L58 92C66 94 62 104 54 100C48 106 38 102 42 92Z', 'bone');
      forge(c, 'M50 0C78 2 88 30 74 54C66 68 58 70 50 70C42 70 34 68 26 54C12 30 22 2 50 0Z', 'crust');
    });
    turned(c, 22, 66, -0.5, 0.36, () =>
      forge(c, 'M50 2C84 22 80 78 50 98C20 78 16 22 50 2Z', 'leaf', { line: 4 }),
    );
  },
  fish: (c) => cell(c, 9),
  coin: (c) => cell(c, 15),
  hide(c) {
    ground(c, 'hearth', 0);
    forge(
      c,
      'M38 6L62 6L66 22L92 16L88 34L76 42L78 62L94 78L78 88L62 78L50 96L38 78L22 88L6 78L22 62L24 42L12 34L8 16L34 22Z',
      'leather',
      { strokes: 90, tilt: 1.4 },
    );
  },
  cloth(c) {
    ground(c, 'gear', 2);
    forge(c, 'M10 30L72 12L92 30L92 70L34 92L10 74Z', 'blue');
    line(c, 'M10 46L34 62L92 42M10 60L34 77L92 57M34 92L34 46', '#081240aa', 3);
    forge(c, 'M10 30L72 12L92 30L34 48Z', 'blue');
    line(c, 'M44 20L64 38L64 81', '#f6c354', 5);
  },
  meat(c) {
    ground(c, 'hearth', 3);
    forge(c, 'M14 34C24 8 72 6 88 30C98 50 80 62 70 76C60 94 28 96 16 76C8 62 8 48 14 34Z', 'cream');
    forge(c, 'M22 38C30 18 68 16 80 34C86 48 72 56 62 70C54 84 34 86 25 72C18 60 18 48 22 38Z', 'meat');
    forge(c, ring(42, 46, 10), 'bone');
  },
  essence(c) {
    ground(c, 'shadow', 2);
    orb(c, 50, 52, 50, '#4a8aff', '#c8f0ff');
    forge(
      c,
      'M50 6C62 24 86 38 78 64C72 84 58 94 46 92C28 90 16 74 24 54C30 42 44 42 42 26C46 28 50 18 50 6Z',
      'ice',
      { glow: '#8ad0ff' },
    );
    orb(c, 50, 62, 20, '#ffffff');
    stars(
      c,
      [
        [20, 26, 10],
        [82, 24, 8],
      ],
      '#a0d8ff',
    );
  },
  // States and character stats
  stun(c) {
    ground(c, 'light', 0);
    for (const [x, y, r] of [
      [28, 38, 22],
      [70, 28, 17],
      [62, 70, 24],
    ])
      forge(c, burst(x, y, r, r * 0.42, 5, 0.2), 'light', { glow: '#ffd050', line: 1.8 });
  },
  root(c) {
    ground(c, 'nature', 1);
    for (const d of [
      'M8 98C20 60 60 76 40 44C28 24 56 20 60 4',
      'M92 98C84 64 48 84 66 50C76 34 90 34 88 12',
      'M44 98C52 80 30 70 22 48C18 34 28 26 20 8',
    ]) {
      line(c, d, '#170d08', 15);
      line(c, d, '#7a4c26', 10);
      line(c, d, '#c08a4a', 3);
    }
  },
  slow(c) {
    ground(c, 'frost', 2);
    forge(c, boot, 'ice', { glow: '#58c8ff' });
    line(c, 'M4 94L96 94', '#eafcff', 6, '#4fc8ff');
  },
  rage(c) {
    ground(c, 'blood', 0);
    forge(c, flame, 'ember', { glow: '#ff5a20' });
    forge(
      c,
      'M28 58L46 66L44 74L30 70ZM72 58L54 66L56 74L70 70ZM34 82L42 78L50 82L58 78L66 82L58 90L42 90Z',
      'shadow',
      { line: 1, strokes: 12 },
    );
  },
  food: (c) => chart.bread(c),
  fed: (c) => chart.feast(c),
  crit(c) {
    ground(c, 'blood', 0);
    line(c, ring(50, 50, 38), '#1a0508', 11);
    line(c, ring(50, 50, 38), '#f6c354', 6);
    line(c, ring(50, 50, 21), '#f6c354', 4);
    turned(c, 56, 44, 0.78, 0.94, () => arrow(c, 'steel', '#ffb060'));
  },
  haste(c) {
    ground(c, 'wind', 2);
    forge(
      c,
      'M24 8L76 8L76 18C74 36 58 42 56 50C58 58 74 64 76 82L76 92L24 92L24 82C26 64 42 58 44 50C42 42 26 36 24 18Z',
      'ice',
    );
    forge(c, 'M32 84C36 70 50 74 50 58C50 74 64 70 68 84Z', 'gold', { glow: '#ffd050' });
    for (const y of [5, 87]) forge(c, `M18 ${y}L82 ${y}L82 ${y + 8}L18 ${y + 8}Z`, 'gold');
  },
  power(c) {
    ground(c, 'fire', 0);
    orb(c, 50, 30, 46, '#ff7a20', '#ffe0a0');
    sword(c, 'steel', '#ffb050');
  },
  armor: (c) => cell(c, 4),
  health(c) {
    ground(c, 'blood', 3);
    forge(c, heart, 'blood', { glow: '#ff5a4a' });
    line(c, 'M24 34C26 26 34 24 38 26', '#fff', 5);
  },
  mind(c) {
    ground(c, 'frost', 2);
    forge(c, drop, 'blue', { glow: '#5aa0ff' });
    line(c, 'M34 66C34 76 40 84 48 86', '#e8f4ff', 5);
  },
  speed: (c) => chart.leap(c),
  paw(c) {
    ground(c, 'nature', 1);
    paw(c, 'leather');
  },
  spirit(c) {
    ground(c, 'arcane', 2);
    orb(c, 50, 54, 50, '#4a9aff', '#c8f0ff');
    paw(c, 'ice');
  },
  // Trades and windows
  pick(c) {
    ground(c, 'gear', 0);
    turned(c, 50, 52, 0.7, 1, () => {
      forge(c, 'M46 14L54 14L56 98L44 98Z', 'wood');
      forge(c, 'M4 38C20 8 80 8 96 38C78 26 62 24 50 24C38 24 22 26 4 38Z', 'steel');
      forge(c, 'M42 10L58 10L58 28L42 28Z', 'gold');
    });
  },
  anvil(c) {
    ground(c, 'fire', 0);
    orb(c, 54, 40, 42, '#ff7a20', '#ffd080');
    forge(
      c,
      'M4 40L30 36L30 34L92 34L92 48C78 50 68 56 66 66L74 80L80 90L26 90L32 80L40 66C38 56 20 56 4 40Z',
      'iron',
    );
    turned(c, 62, 22, 1.15, 0.54, () => {
      forge(c, 'M45 36L55 36L55 98L45 98Z', 'wood', { line: 4 });
      forge(c, 'M20 6L80 6L80 40L20 40Z', 'steel', { line: 4 });
    });
    stars(
      c,
      [
        [36, 24, 11],
        [22, 14, 6],
      ],
      '#ffb040',
    );
  },
  mortar(c) {
    ground(c, 'nature', 1);
    turned(c, 68, 30, 0.6, 0.72, () => forge(c, 'M42 0L58 0L62 84C62 100 38 100 38 84Z', 'wood'));
    turned(c, 34, 32, -0.5, 0.46, () =>
      forge(c, 'M50 2C84 22 80 78 50 98C20 78 16 22 50 2Z', 'leaf', { line: 4 }),
    );
    forge(c, 'M8 46L92 46C90 74 76 82 66 84L70 95L30 95L34 84C24 82 10 74 8 46Z', 'stone');
    forge(c, 'M6 42L94 42L94 52L6 52Z', 'gold');
  },
  book(c) {
    ground(c, 'gear', 2);
    book(c, 'violet', '#d9a0ff');
  },
  tree(c) {
    ground(c, 'ward', 2);
    line(c, 'M50 88L50 58M50 58L24 40M50 58L76 40M50 58L50 22', '#1b0d05', 9);
    line(c, 'M50 88L50 58M50 58L24 40M50 58L76 40M50 58L50 22', '#f6c354', 4.5, '#ffb030');
    for (const [x, y, r, k] of [
      [50, 86, 11, 'ember'],
      [50, 56, 10, 'gold'],
      [22, 36, 13, 'leaf'],
      [78, 36, 13, 'violet'],
      [50, 18, 14, 'ice'],
    ])
      forge(c, `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`, k, { glow: '#ffe0a0' });
  },
  scroll: (c) => cell(c, 13),
  bag: (c) => cell(c, 12),
  plate: (c) => cell(c, 14),
  banner(c) {
    ground(c, 'ward', 2);
    for (const [x, y, k, s] of [
      [26, 46, 'leaf', 0.8],
      [76, 46, 'blood', 0.8],
      [50, 54, 'blue', 1],
    ])
      turned(c, x, y, 0, s, () => {
        forge(c, 'M24 8L76 8L76 78L50 94L24 78Z', k);
        forge(c, 'M18 4L82 4L82 13L18 13Z', 'gold', { strokes: 12 });
        forge(c, burst(50, 44, 17, 7, 4), 'gold');
      });
  },
  map(c) {
    ground(c, 'hearth', 0);
    forge(c, 'M6 22L34 12L64 22L94 12L94 80L64 90L34 80L6 90Z', 'cream');
    line(c, 'M34 12L34 80M64 22L64 90', '#8a6a4a88', 2.5);
    line(c, 'M16 72C28 50 40 66 48 48C56 34 70 46 78 30', '#b03018', 4);
    line(c, 'M72 24L84 36M84 24L72 36', '#b01818', 5);
    forge(c, 'M18 44L26 28L36 44Z', 'leaf', { strokes: 10 });
  },
  cog(c) {
    ground(c, 'gear', 2);
    forge(c, burst(50, 50, 46, 34, 8), 'gold');
    forge(c, ring(50, 50, 27), 'iron');
    forge(c, 'M50 30L66 50L50 70L34 50Z', 'blood', { glow: '#ff6a4a' });
  },
  eye(c) {
    ground(c, 'ward', 2);
    forge(c, 'M4 52C22 22 38 16 50 16C62 16 78 22 96 52C78 80 62 86 50 86C38 86 22 80 4 52Z', 'gold');
    forge(c, 'M14 52C28 32 40 27 50 27C60 27 72 32 86 52C72 71 60 76 50 76C40 76 28 71 14 52Z', 'cream', {
      strokes: 20,
    });
    orb(c, 50, 51, 23, '#2f7ad4', '#c8f0ff');
    forge(c, 'M50 40C57 40 60 45 60 51C60 58 56 62 50 62C44 62 40 58 40 51C40 45 43 40 50 40Z', 'shadow');
  },
  feat(c) {
    ground(c, 'arcane', 3);
    forge(c, 'M30 52L20 98L38 88L50 98L62 88L80 98L70 52Z', 'blood');
    forge(c, burst(50, 42, 38, 31, 14), 'gold', { glow: '#ffc040' });
    forge(c, ring(50, 42, 24), 'gold');
    forge(c, burst(50, 42, 20, 8, 5), 'light');
  },
  mount: (c) => cell(c, 8),
  hearth: (c) => cell(c, 11),
  wing(c) {
    ground(c, 'ward', 2);
    const m = painting('materials'),
      u = m.naturalWidth / 3;
    c.drawImage(m, u * 1.14, u * 2.06, u * 0.72, u * 0.72, 0, 0, 100, 100);
  },
  camp(c) {
    ground(c, 'shadow', 0);
    orb(c, 50, 60, 50, '#ff7a20', '#ffd080');
    forge(c, flame, 'ember', { glow: '#ff8a2a' });
    turned(c, 50, 88, 1.35, 0.8, () => forge(c, 'M42 0L58 0L58 100L42 100Z', 'wood'));
    turned(c, 50, 88, -1.35, 0.8, () => forge(c, 'M42 0L58 0L58 100L42 100Z', 'wood'));
  },
  skull(c) {
    ground(c, 'shadow', 3);
    forge(
      c,
      'M50 8C78 8 90 28 88 50C86 60 80 64 76 68L74 86L62 90L58 82L54 92L46 92L42 82L38 90L26 86L24 68C20 64 14 60 12 50C10 28 22 8 50 8Z',
      'bone',
    );
    forge(
      c,
      'M24 46C28 36 42 38 44 50C42 62 28 62 24 46ZM76 46C72 36 58 38 56 50C58 62 72 62 76 46ZM50 58L56 70L44 70Z',
      'shadow',
      { glow: '#7a4aff', line: 1.2, strokes: 14 },
    );
  },
};
['gold', 'ember', 'cream', 'rose', 'violet', 'ice'].forEach((petal, i) => {
  chart['herb' + i] = (c) => {
    ground(c, ['nature', 'fire', 'frost', 'hearth', 'arcane', 'frost'][i], 1 + i);
    flower(c, petal, [6, 7, 5, 6, 5, 8][i]);
  };
});
[['#4a1c08', '#c06a2c', '#f6b078', '#ffeedd'], 'gold', 'steel', 'ember', 'violet', 'ice'].forEach(
  (vein, i) => {
    chart['ore' + i] = (c) => {
      ground(c, ['hearth', 'light', 'storm', 'fire', 'arcane', 'frost'][i], i);
      rock(c, vein, i > 2 && ['#ff7a20', '#c070ff', '#70d0ff'][i - 3]);
    };
  },
);
// A school seal stands in for enemy spells that have no portrait of their own.
const seals = {
  fire: 'ember',
  frost: 'ice',
  shadow: 'shadow',
  arcane: 'violet',
  venom: 'venom',
  nature: 'leaf',
  blood: 'blood',
  light: 'light',
  storm: 'blue',
  wind: 'wind',
  life: 'leaf',
  steel: 'steel',
  arrow: 'wood',
  ward: 'blue',
};
for (const [school, pigment] of Object.entries(seals))
  chart['seal-' + school] = (c) => {
    ground(c, school, 0);
    if (school === 'blood') return chart.rend(c);
    forge(c, school === 'venom' || school === 'frost' ? drop : flame, pigment, { glow: schoolColor(school) });
    orb(c, 50, 68, 18, schoolColor(school));
  };
['#8a5a30', '', '#5a4ab0'].forEach((tint, i) => {
  chart['mount' + i] = (c) => cell(c, 8, undefined, { tint, blend: 'color' });
});
[
  ['nature', 'iron'],
  ['fire', 'ember'],
  ['frost', 'ice'],
  ['light', 'light'],
  ['arcane', 'violet'],
].forEach(([school, pigment], i) => {
  chart['pet' + i] = (c) => {
    ground(c, school, i);
    if (i > 1) orb(c, 50, 56, 50, schoolColor(school));
    paw(c, pigment);
  };
});

// ——— Equipment ———
// Squares of the hero painting for each class: warrior, hunter, mage, cleric.
const parts = {
  0: [
    [142, 92, 160],
    [572, 270, 176],
    [572, 270, 176],
    [1452, 208, 170],
  ],
  1: [
    [36, 706, 172],
    [506, 714, 160],
    [506, 714, 160],
    [1386, 706, 176],
  ],
  5: [
    [34, 88, 172],
    [520, 116, 126],
    [520, 116, 126],
    [1354, 160, 170],
  ],
  6: [
    [14, 320, 176],
    [512, 300, 156],
    [512, 300, 156],
    [1344, 380, 170],
  ],
  7: [
    [86, 470, 214],
    [556, 436, 214],
    [556, 436, 214],
    [1408, 436, 220],
  ],
};
const mageBlue = '#5a4ad8';
const gems = ['#d8843a', '#46c04a', '#48a0ff', '#ff6a2a', '#b060ff', '#8ae4ff', '#ffd04a'];
const gemRamps = ['gold', 'leaf', 'blue', 'ember', 'violet', 'ice', 'light'];
function equipment(c, it, make) {
  const tier = Math.min(6, Math.floor((it.tier - 1) / 3)),
    rare = it.quality >= 3;
  const wash = it.quality === 4 ? '#6a2cb0' : rare ? '#1f4fb0' : it.quality === 2 ? '#1f6a34' : washes.gear;
  if (it.slot === 4) {
    if (make < 3) return cell(c, make, undefined, { tint: tier % 3 ? gems[tier] : undefined });
    ground(c, wash, tier);
    return turned(c, 50, 52, 0.66, 1.04, () => {
      forge(c, 'M46 34L54 34L55 98L45 98Z', 'wood');
      forge(c, burst(50, 24, 28, 17, 8), 'gold', { glow: gems[tier] });
      forge(c, ring(50, 24, 13), gemRamps[tier], { glow: gems[tier] });
      forge(c, 'M38 46L62 46L58 56L42 56Z', 'gold');
    });
  }
  ground(c, wash, tier);
  if (parts[it.slot]) return detail(c, parts[it.slot][make], make === 2 ? mageBlue : null);
  if (it.slot === 9) return cloak(c, ['', '#2f9a3a', '#8a3ae0', '#c88a20'][make]);
  if (it.slot === 8) {
    c.save();
    c.lineWidth = 15;
    line(c, 'M50 38a27 27 0 1 0 .1 0Z', '#1a0a04', 17);
    line(c, 'M50 38a27 27 0 1 0 .1 0Z', '#c9822a', 12);
    line(c, 'M28 52C32 42 40 38 48 38', '#fff3b8', 4);
    c.restore();
    forge(c, 'M50 6L70 18L66 40L50 48L34 40L30 18Z', gemRamps[tier], { glow: gems[tier] });
  } else if (it.slot === 2) {
    line(c, 'M12 4C18 40 36 46 50 46C64 46 82 40 88 4', '#2a1406', 7);
    line(c, 'M12 4C18 40 36 46 50 46C64 46 82 40 88 4', '#f0b84a', 3.5);
    forge(c, burst(50, 64, 33, 26, 8), 'gold');
    forge(c, 'M50 42L68 64L50 86L32 64Z', gemRamps[tier], { glow: gems[tier] });
  } else if (make === 0) {
    forge(
      c,
      'M50 4C78 6 88 28 86 58L80 88L62 94L60 62L50 56L40 62L38 94L20 88L14 58C12 28 22 6 50 4Z',
      'steel',
    );
    forge(c, 'M46 2L54 2L56 58L50 64L44 58Z', 'gold');
    forge(c, 'M18 44L44 50L44 60L22 56ZM82 44L56 50L56 60L78 56Z', 'shadow', { line: 1.4, strokes: 12 });
  } else if (make === 1) {
    forge(
      c,
      'M50 4C80 10 92 46 90 94L68 88C76 56 66 36 50 34C34 36 24 56 32 88L10 94C8 46 20 10 50 4Z',
      'leaf',
    );
    forge(c, 'M50 34C66 36 76 56 68 88L50 96L32 88C24 56 34 36 50 34Z', 'shadow', { strokes: 20 });
    line(c, 'M50 34C66 36 76 56 68 88M50 34C34 36 24 56 32 88', '#f0b84a', 3);
  } else {
    const spikes =
      make === 2
        ? 'M10 76L14 40L30 58L50 14L70 58L86 40L90 76Z'
        : 'M8 78L6 32L26 54L34 20L50 48L66 20L74 54L94 32L92 78Z';
    forge(c, spikes, 'gold', { glow: make === 2 ? '#8a5aff' : '#ffcf5a' });
    forge(c, 'M8 74L92 74L90 90L10 90Z', 'gold');
    forge(c, 'M50 40L60 56L50 72L40 56Z', gemRamps[tier], { glow: gems[tier] });
  }
}
// ——— Finish and cache ———
const cache = new Map();
function make(key, draw) {
  let url = cache.get(key);
  if (url) return url;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d');
  c.scale(SIZE / 100, SIZE / 100);
  // The same brush marks every time, whichever icon happens to be painted first.
  grain = random([...key].reduce((n, x) => n * 31 + x.charCodeAt(0), 7));
  drawn = false;
  draw(c);
  c.setTransform(SIZE / 100, 0, 0, SIZE / 100, 0, 0);
  c.globalAlpha = 1;
  if (drawn) {
    // Deepen our own brushwork to sit beside the richer contrast of the paintings.
    c.globalCompositeOperation = 'overlay';
    c.globalAlpha = 0.42;
    c.drawImage(canvas, 0, 0, 100, 100);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }
  const edge = c.createRadialGradient(50, 46, 40, 50, 50, 74);
  edge.addColorStop(0, '#04020a00');
  edge.addColorStop(1, '#04020ad8');
  c.fillStyle = edge;
  c.fillRect(0, 0, 100, 100);
  line(c, 'M2 98L2 2L98 2', '#ffffff55', 2.4);
  line(c, 'M98 2L98 98L2 98', '#00000099', 3);
  url = canvas.toDataURL('image/webp', 0.9);
  cache.set(key, url);
  return url;
}
export const art = (key) => make(key, chart[key] || chart['seal-steel']);
export function itemArt(item) {
  const it = gear(item),
    job = item.w ?? item.j ?? it.job ?? 0;
  const key = ['item', it.slot, job, Math.min(6, Math.floor((it.tier - 1) / 3)), it.quality].join();
  return make(key, (c) => equipment(c, it, job));
}
const statArt = {
  crit: 'crit',
  haste: 'haste',
  power: 'power',
  armor: 'armor',
  health: 'health',
  mana: 'mind',
  speed: 'speed',
};
export const talentArt = (t) => art(t.stat ? statArt[t.stat] : t.on === 'pet' ? 'paw' : t.on);
export function auraArt(a) {
  if (a.id === 'shield') return art(a.school === 'arcane' ? 'barrier' : 'ward');
  if (a.id.startsWith('elixir')) return art(a.id.slice(6));
  if (abilities[a.id] || (chart[a.id] && a.id !== 'root')) return art(a.id);
  if (a.id === 'root') return art(a.school === 'frost' ? 'nova' : 'root');
  return art('seal-' + (a.school || 'shadow'));
}
// An icon as markup. Extra classes add a frame or a quality colour.
export const tile = (url, style = '') =>
  '<i class="art ' + style + '" style="background-image:url(' + url + ')"></i>';
export const iconKeys = Object.keys(chart);
// Icons are painted when they are first needed, which would hold up the first look into a full bag. This paints
// one of those that are still missing with every call, what the hero owns first.
export function brushUp(items) {
  const jobs = [...items.map((item) => () => itemArt(item)), ...iconKeys.map((key) => () => art(key))];
  return () => {
    const done = cache.size;
    while (jobs.length && cache.size === done) jobs.shift()();
  };
}
