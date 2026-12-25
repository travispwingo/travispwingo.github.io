// The brushes of every picture in the interface: backdrops cropped from the game's own paintings, silhouettes built
// up with strokes, a light from the top left and a dark outline, and subjects that several pictures share.
// works/arts.js paints the abilities with them, icons.js everything else.
import { painting } from '../gallery.js';
import { random } from '../realm.js';
import { pigments, ramps, washes } from '../tables/pigments.js';

export const SIZE = 128;

// Which of the nine material paintings lends its surface to a pigment: column, row.
const hides = { steel: [0, 2], iron: [0, 2], stone: [2, 0], wood: [0, 1], leather: [0, 1], leaf: [2, 2] };
// ——— Backdrops ———
// Quiet corners of the sixteen icon paintings: cell, then a square inside it.
const corners = [
  [0, 0.02, 0.02, 0.42],
  [6, 0.62, 0.6, 0.36],
  [2, 0.56, 0.56, 0.42],
  [10, 0.0, 0.52, 0.3],
];
export function cell(c, n, [u, v, s] = [0.015, 0.015, 0.97], { tint, flip, angle = 0, blend = 'hue' } = {}) {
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
export function ground(c, school, n = 0) {
  const [i, ...rect] = corners[n % 4];
  cell(c, i, rect, { tint: washes[school] || school, blend: 'color', flip: n % 2 });
  const glow = c.createRadialGradient(46, 42, 4, 50, 50, 68);
  glow.addColorStop(0, (washes[school] || school) + 'd0');
  glow.addColorStop(1, pigments.ground[0]);
  c.save();
  c.globalCompositeOperation = 'screen';
  c.fillStyle = glow;
  c.fillRect(0, 0, 100, 100);
  c.restore();
}
// ——— Painted silhouettes ———
let grain = random(7),
  drawn = false;
// The same brush marks every time, whichever picture happens to be painted first, and whether there were any.
export function begin(key) {
  grain = random([...key].reduce((n, x) => n * 31 + x.charCodeAt(0), 7));
  drawn = false;
}
export const brushed = () => drawn;
export function forge(c, d, pigment, { glow, line = 2.2, strokes = 46, tilt = 0.8 } = {}) {
  const path = d instanceof Path2D ? d : new Path2D(d),
    ramp = ramps[pigment] || pigment;
  drawn = true;
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.shadowColor = glow || pigments.forge[0];
  c.shadowBlur = glow ? 26 : 9;
  if (!glow) c.shadowOffsetX = c.shadowOffsetY = 4;
  c.fillStyle = ramp[1];
  c.fill(path);
  if (glow) c.fill(path);
  c.shadowColor = 'transparent';
  c.strokeStyle = pigments.forge[1];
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
    c.fillStyle = pigments.forge[2];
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
export function line(c, d, color, width, glow) {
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
export function orb(c, x, y, r, color, core = pigments.orb[0]) {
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
export function spark(c, x, y, r, color = pigments.spark[0]) {
  c.save();
  c.translate(x, y);
  c.shadowColor = color;
  c.shadowBlur = 10;
  c.fillStyle = pigments.spark[0];
  const w = r * 0.13;
  c.fill(new Path2D(`M0 ${-r}L${w} ${-w}L${r} 0L${w} ${w}L0 ${r}L${-w} ${w}L${-r} 0L${-w} ${-w}Z`));
  c.restore();
}
export function turned(c, x, y, angle, scale, draw) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(scale, scale);
  c.translate(-50, -50);
  draw();
  c.restore();
}
export const burst = (x, y, r, inner, n, spin = 0) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = spin + (i * Math.PI) / n,
      d = i % 2 ? inner : r;
    return (i ? 'L' : 'M') + (x + Math.sin(a) * d).toFixed(1) + ' ' + (y - Math.cos(a) * d).toFixed(1);
  }).join('') + 'Z';
export const ring = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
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
export function detail(c, [x, y, s], tint) {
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
  c.shadowColor = pigments.detail[0];
  c.shadowBlur = 12;
  c.drawImage(layer, 0, 0, 100, 100);
  c.restore();
}
// ——— Reusable subjects ———
export const arrow = (c, tip = 'steel', glow) => {
  forge(c, 'M47 24L53 24L53 84L47 84Z', 'wood', { strokes: 20 });
  forge(c, 'M50 3L64 30L50 24L36 30Z', tip, { glow });
  forge(c, 'M50 74L62 82L62 97L50 90L38 97L38 82Z', 'cream', { strokes: 20 });
};
export const shield = (c, face = 'blue', rim = 'gold') => {
  forge(c, 'M50 6C62 14 76 17 90 16C92 54 76 82 50 96C24 82 8 54 10 16C24 17 38 14 50 6Z', rim);
  forge(c, 'M50 17C60 23 70 26 80 25C80 54 68 74 50 85C32 74 20 54 20 25C30 26 40 23 50 17Z', face);
};
export const heart = 'M50 90C18 66 8 50 10 32C12 14 38 8 50 28C62 8 88 14 90 32C92 50 82 66 50 90Z';
export const boot = 'M30 8L64 5L66 48C70 58 88 62 92 74L93 88L56 90L50 84L46 91L22 90C20 70 34 56 30 8Z';
export const flame =
  'M50 4C56 24 80 34 80 62C80 82 66 95 50 95C32 95 19 82 20 62C21 48 32 44 32 28C40 32 43 38 44 46C52 36 52 20 50 4Z';
export const drop = 'M50 6C62 30 80 46 80 66C80 84 66 95 50 95C34 95 20 84 20 66C20 46 38 30 50 6Z';
export const paw = (c, pigment) => {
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
export const book = (c, cover, sign) => {
  forge(c, 'M14 18L52 10L88 20L88 82L52 92L14 80Z', cover);
  forge(c, 'M20 78L52 88L84 79L84 85L52 95L20 84Z', 'cream', { strokes: 24 });
  forge(c, burst(51, 48, 21, 9, 4), 'gold', { glow: sign });
  for (const y of [22, 72]) forge(c, `M14 ${y}L26 ${y - 2}L26 ${y + 6}L14 ${y + 7}Z`, 'gold', { strokes: 8 });
};
export const flower = (c, petal, n = 6) => {
  line(c, 'M52 96C48 76 52 66 50 46', pigments.flower[0], 9);
  line(c, 'M52 96C48 76 52 66 50 46', pigments.flower[1], 5);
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
  forge(c, ring(50, 38, 9), 'light', { glow: pigments.flower[2] });
};
export const rock = (c, vein, glow) => {
  forge(c, 'M8 66L22 34L44 16L70 20L90 46L92 72L70 90L30 90Z', 'stone');
  line(c, 'M44 16L48 44L30 90M48 44L90 46M48 44L22 34', pigments.rock[0], 2.5);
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
export const cloak = (c, tint) => {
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
  line(c, 'M34 10C42 18 58 18 66 10', pigments.cloak[0], 5);
  forge(c, ring(50, 18, 6), 'gold');
};
export const sword = (c, blade = 'steel', glow) => {
  forge(c, 'M50 2L59 16L57 66L43 66L41 16Z', blade, { glow, tilt: 1.5 });
  line(c, 'M50 12L50 62', pigments.sword[0], 2);
  forge(c, 'M24 62C36 70 64 70 76 62L78 72C64 78 36 78 22 72Z', 'gold');
  forge(c, 'M45 75L55 75L55 90L45 90Z', 'leather', { strokes: 10 });
  forge(c, ring(50, 93, 6), 'gold');
};
export const hare =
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
export const stars = (c, list, color) => list.forEach(([x, y, r]) => spark(c, x, y, r, color));
