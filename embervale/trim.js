// Frames, ornaments and wall textures for the interface, cut from the game's paintings and drawn gold.
// They become CSS variables, so the stylesheet stays in charge of where everything goes.
import { painting } from './gallery.js';
import { heroCut, lionHead } from './works/brush.js';
import { once } from './steps.js';

const blank = (w, h = w) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')];
};
function publish(name, canvas) {
  canvas.toBlob((blob) =>
    document.documentElement.style.setProperty('--' + name, 'url(' + URL.createObjectURL(blob) + ')'),
  );
}
// One of the nine square material paintings, washed with colour.
function sheet(col, row, size, tint, depth, blend = 'color') {
  const [canvas, c] = blank(size),
    m = painting('materials'),
    u = m.naturalWidth / 3;
  c.drawImage(m, col * u, row * u, u, u, 0, 0, size, size);
  c.globalCompositeOperation = blend;
  c.fillStyle = tint;
  c.fillRect(0, 0, size, size);
  c.globalCompositeOperation = 'multiply';
  c.fillStyle = depth;
  c.fillRect(0, 0, size, size);
  return canvas;
}
export const parchment = () => sheet(2, 1, 418, '#d9a860', '#f4e2c0', 'soft-light');
// Keep only the gold from the crest painting: gold has far more red than the blue cloth behind it.
function gilt(x, y, w, h, width, height) {
  const [canvas, c] = blank(width, height),
    m = painting('materials');
  c.drawImage(m, x, y, w, h, 0, 0, width, height);
  const px = c.getImageData(0, 0, width, height),
    d = px.data;
  for (let i = 0; i < d.length; i += 4)
    d[i + 3] = Math.max(0, Math.min(255, (d[i] - d[i + 2] * 0.62 - 22) * 5));
  c.putImageData(px, 0, 0);
  return canvas;
}
const metal = (c, x0, y0, x1, y1) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [at, tone] of [
    [0, '#5b3312'],
    [0.14, '#ffeeb0'],
    [0.32, '#e0a044'],
    [0.52, '#7d4a1c'],
    [0.7, '#d99a42'],
    [0.86, '#ffdf90'],
    [1, '#4b290f'],
  ])
    g.addColorStop(at, tone);
  return g;
};
function gem(c, x, y, r, tones = ['#d8fbff', '#3f8ff0', '#0d1f6a']) {
  c.save();
  c.translate(x, y);
  c.rotate(Math.PI / 4);
  c.fillStyle = '#1b0d08';
  c.fillRect(-r - 2.4, -r - 2.4, 2 * r + 4.8, 2 * r + 4.8);
  c.fillStyle = metal(c, -r, -r, r, r);
  c.fillRect(-r - 1.2, -r - 1.2, 2 * r + 2.4, 2 * r + 2.4);
  const g = c.createRadialGradient(-r * 0.4, -r * 0.1, 0, 0, 0, r * 1.5);
  tones.forEach((tone, i) => g.addColorStop(i / 2, tone));
  c.fillStyle = g;
  c.fillRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
  c.restore();
}
// A nine-slice border: a rounded gold moulding, an engraved line and chamfered corner plates with a jewel.
function moulding(size, bar, plate, jewel) {
  const [canvas, c] = blank(size);
  for (let side = 0; side < 4; side++) {
    c.save();
    c.translate(size / 2, size / 2);
    c.rotate((side * Math.PI) / 2);
    c.translate(-size / 2, -size / 2);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(size, 0);
    c.lineTo(size - bar, bar);
    c.lineTo(bar, bar);
    c.closePath();
    c.clip();
    // The two sides away from the light stay a shade darker.
    c.fillStyle = metal(c, 0, 1, 0, bar - 1);
    c.fillRect(0, 0, size, bar);
    c.fillStyle = side === 1 || side === 2 ? '#2408005e' : '#fff2c01c';
    c.fillRect(0, 0, size, bar);
    c.fillStyle = '#1a0b08';
    c.fillRect(0, 0, size, 1.5);
    c.fillRect(0, bar - 1.8, size, 1.8);
    c.fillRect(0, bar * 0.5, size, 1);
    c.restore();
  }
  if (plate)
    for (let corner = 0; corner < 4; corner++) {
      c.save();
      c.translate(size / 2, size / 2);
      c.rotate((corner * Math.PI) / 2);
      c.translate(-size / 2, -size / 2);
      const d = new Path2D(
        `M1 1H${plate * 1.5}L${plate * 1.32} ${bar * 0.8}Q${plate * 1.1} ${bar * 1.7} ${plate * 0.86} ${bar * 1.25}Q${plate * 0.72} ${plate * 0.72} ${bar * 1.25} ${plate * 0.86}Q${bar * 1.7} ${plate * 1.1} ${bar * 0.8} ${plate * 1.32}L1 ${plate * 1.5}Z`,
      );
      c.shadowColor = '#000c';
      c.shadowBlur = 6;
      c.fillStyle = '#1a0b08';
      c.fill(d);
      c.shadowBlur = 0;
      c.fillStyle = metal(c, 0, 0, plate * 1.2, plate * 1.2);
      c.fill(d);
      c.strokeStyle = '#1a0b08';
      c.lineWidth = 1.6;
      c.stroke(d);
      c.strokeStyle = '#fff0b8a0';
      c.lineWidth = 1;
      c.translate(1.4, 1.4);
      c.stroke(d);
      c.restore();
      const near = plate * 0.44,
        far = size - near;
      gem(c, corner % 3 ? far : near, corner > 1 ? far : near, jewel);
    }
  return canvas;
}
// Round frames for portraits and the minimap: a bevelled band with studs at the compass points.
function hoop(size, band, studs, tone) {
  const [canvas, c] = blank(size),
    mid = size / 2,
    r = mid - band / 2 - 5;
  const steps = 7;
  for (let i = 0; i <= steps; i++) {
    c.beginPath();
    c.arc(mid, mid, r, 0, 7);
    c.lineWidth = band * (1 - i / (steps + 1)) + (i ? 0 : 4);
    c.strokeStyle = i
      ? ['', '#4b290f', '#8a5522', '#c98a38', '#f0be62', '#ffe49a', '#fff4c8', '#e3ab50'][i]
      : '#160a08';
    c.stroke();
  }
  // Light falls from the upper left, so the far side of the ring sinks into shade.
  c.globalCompositeOperation = 'source-atop';
  const shade = c.createLinearGradient(size * 0.15, size * 0.1, size * 0.85, size * 0.95);
  shade.addColorStop(0, '#fff6d055');
  shade.addColorStop(0.45, '#00000000');
  shade.addColorStop(1, '#1a0504b8');
  c.fillStyle = shade;
  c.fillRect(0, 0, size, size);
  c.strokeStyle = '#2a120a70';
  c.lineWidth = 1.4;
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24;
    c.beginPath();
    c.moveTo(mid + Math.cos(a) * (r - band * 0.26), mid + Math.sin(a) * (r - band * 0.26));
    c.lineTo(mid + Math.cos(a) * (r + band * 0.3), mid + Math.sin(a) * (r + band * 0.3));
    c.stroke();
  }
  c.globalCompositeOperation = 'source-over';
  for (const a of studs) gem(c, mid + Math.cos(a) * r, mid + Math.sin(a) * r, band * 0.36, tone);
  return canvas;
}
// Wings and a trophy skull surround the portrait of a dangerous foe.
function ornament(rank) {
  const [canvas, c] = blank(320),
    m = painting('materials'),
    u = m.naturalWidth / 3,
    k = u / 418;
  const wing = gilt(u + 64 * k, 2 * u + 44 * k, 148 * k, 196 * k, 148, 196);
  for (const flip of [1, -1]) {
    c.save();
    c.translate(160, 138);
    c.scale(flip, 1);
    c.rotate(0.1);
    c.shadowColor = '#000';
    c.shadowBlur = 8;
    c.drawImage(wing, -156, -112, 148, 196);
    c.restore();
  }
  c.globalCompositeOperation = 'source-atop';
  if (rank !== 'elite') {
    c.globalCompositeOperation = 'color';
    c.drawImage(canvas, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = rank === 'rare' ? '#b8d2ff' : '#ff5a34';
    c.globalAlpha = rank === 'rare' ? 0.62 : 0.42;
    c.fillRect(0, 0, 320, 320);
    c.globalAlpha = 1;
  }
  c.globalCompositeOperation = 'source-over';
  if (rank === 'boss') {
    // The orc's belt trophy, horns and all.
    c.save();
    c.shadowColor = '#000';
    c.shadowBlur = 9;
    c.translate(82, 180);
    c.clip(
      new Path2D(
        'M37 13L30 40L36 44L46 42L60 38L82 22L104 38L112 42L120 44L128 38L125 17L136 32L140 48L132 64L124 74L116 68L112 78L113 92L107 112L93 129L95 92L82 94L64 92L66 129L50 110L45 76L38 70L30 74L18 66L15 52L20 34Z',
      ),
    );
    c.drawImage(heroCut(), 1057, 260, 160, 140, 0, 0, 160, 140);
    c.restore();
  }
  return canvas;
}
// All of it, piece by piece.
export const dressing = once(function* () {
  document.documentElement.classList.add('dressed');
  publish('stone', sheet(2, 0, 320, '#3a3e66', '#5b5872'));
  publish('hide', sheet(2, 1, 320, '#343c62', '#3a3c56'));
  publish('parchment', parchment());
  yield;
  publish('wood', sheet(0, 1, 320, '#6a3a24', '#7a5a5a'));
  publish('frame', moulding(192, 13, 30, 7));
  publish('edge', moulding(96, 9, 0, 0));
  publish('plate', moulding(128, 9, 19, 4.6));
  yield;
  const compass = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  publish('hoop', hoop(256, 26, [Math.PI * 0.75, Math.PI * 1.75]));
  publish('dial', hoop(400, 27, compass));
  yield;
  const u = painting('materials').naturalWidth / 3,
    k = u / 418;
  publish('sun', gilt(u + 58 * k, 2 * u + 30 * k, 304 * k, 330 * k, 304, 330));
  publish('vine', gilt(u + 6 * k, 2 * u, 42 * k, u, 42, 418));
  for (const rank of ['elite', 'rare', 'boss']) {
    yield;
    publish(rank, ornament(rank));
  }
  for (const flip of [false, true]) {
    const [canvas, c] = blank(144, 160);
    lionHead(c, flip ? 144 : 0, 0, 1, flip);
    publish(flip ? 'lion-r' : 'lion-l', canvas);
  }
}).steps;
// The painted hero for the unit frame, on a sky that suits the class.
export function bust(race, size = 192) {
  const [canvas, c] = blank(size),
    sky = painting('horizon');
  const [x, y, s] = [
    [128, 6, 200],
    [572, 18, 190],
    [1010, 2, 230],
    [1478, 158, 200],
  ][race];
  c.drawImage(
    sky,
    sky.naturalWidth * [0.62, 0.1, 0.52, 0.82][race],
    sky.naturalHeight * 0.1,
    460,
    460,
    0,
    0,
    size,
    size,
  );
  c.fillStyle = '#120c3a66';
  c.fillRect(0, 0, size, size);
  c.shadowColor = '#000';
  c.shadowBlur = 14;
  c.drawImage(heroCut(), x, y, s, s, 0, 0, size, size);
  return canvas.toDataURL('image/webp', 0.92);
}
