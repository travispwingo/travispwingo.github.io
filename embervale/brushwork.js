// The painter's tools for everything people wear. A garment is painted as light, with a second canvas that
// marks which strokes are trim and which take the second dye. wardrobe.js explains how the two become colour.

const grey = (v, a = 1) => {
  const n = Math.round(255 * Math.min(1, Math.max(0, v)));
  return `rgba(${n},${n},${n},${a})`;
};
const marks = { base: '#000', trim: '#0f0', accent: '#00f' };
const shape = (d) => (typeof d === 'string' ? new Path2D(d) : d);
export const bleed = 3; // Paint runs this far past every edge, so filtering never finds a neighbour.
const far = 20000;

function board(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w + 2 * bleed;
  canvas.height = h + 2 * bleed;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.translate(bleed, bleed);
  c.lineCap = c.lineJoin = 'round';
  return c;
}

// What was painted, as { data, width, height }.
export const bytesOf = (art) =>
  art.data ? art : art.getContext('2d').getImageData(0, 0, art.width, art.height);

export class Easel {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.light = board(w, h);
    this.mask = board(w, h);
    this.mask.fillStyle = marks.base;
    this.mask.fillRect(-bleed, -bleed, w + 9, h + 9);
  }
  both(work) {
    for (const c of [this.light, this.mask]) work(c);
  }
  // Run `draw` in a moved, turned or mirrored frame.
  within([x, y, sx = 1, sy = sx, turn = 0], draw) {
    this.both((c) => {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.scale(sx, sy);
    });
    draw();
    this.both((c) => c.restore());
  }
  // Mirrored halves about a vertical line. x grows away from it.
  halves(x, draw) {
    for (const s of [1, -1]) this.within([x, 0, s, 1], draw);
  }
  // On a garment that wraps the body the back seam is split between both ends of the cell.
  front(draw) {
    this.halves(this.w / 2, draw);
  }
  back(draw) {
    this.within([0, 0, 1, 1], draw);
    this.within([this.w, 0, -1, 1], draw);
  }
  clip(d, draw) {
    this.both((c) => {
      c.save();
      c.clip(shape(d));
    });
    draw();
    this.both((c) => c.restore());
  }
  // A brightness, or [top, bottom, y0, y1] and any number of stops between.
  tone(v) {
    if (typeof v === 'number') return grey(v);
    const g = this.light.createLinearGradient(0, v.y0 ?? 0, 0, v.y1 ?? this.h);
    v.stops.forEach(([t, n]) => g.addColorStop(t, grey(n)));
    return g;
  }
  // Cover the whole cell, dark to light as listed from the top down.
  wash(kind, ...values) {
    const area = `M-9 -9H${this.w + 9}V${this.h + 9}H-9Z`;
    this.fill(area, { stops: values.map((v, i) => [i / Math.max(1, values.length - 1), v]) }, kind);
  }
  fill(d, light, kind = 'base') {
    const p = shape(d);
    this.light.fillStyle = this.tone(light);
    this.light.fill(p);
    if (!kind) return;
    this.mask.fillStyle = marks[kind];
    this.mask.fill(p);
  }
  line(d, v, width = 2, alpha = 1, kind) {
    const p = shape(d);
    this.light.strokeStyle = grey(v, alpha);
    this.light.lineWidth = width;
    this.light.stroke(p);
    if (!kind) return;
    this.mask.strokeStyle = marks[kind];
    this.mask.lineWidth = width;
    this.mask.stroke(p);
  }
  // A blurred stroke or patch of light. Only the shadow of an off-canvas shape lands on the board, which
  // works in every browser.
  soft(d, v, { width = 0, blur = 10, alpha = 1, dx = 0, dy = 0 } = {}) {
    const c = this.light,
      p = shape(d);
    c.save();
    const m = c.getTransform();
    c.shadowColor = grey(v, alpha);
    c.shadowBlur = blur;
    c.shadowOffsetX = far + dx;
    c.shadowOffsetY = dy;
    c.setTransform(m.a, m.b, m.c, m.d, m.e - far, m.f);
    c.fillStyle = c.strokeStyle = '#000';
    if (width) {
      c.lineWidth = width;
      c.stroke(p);
    } else c.fill(p);
    c.restore();
  }
  // A closed plate that stands proud of what lies beneath: cast shadow, body, lit upper and dark lower edge.
  slab(d, light, { kind = 'base', drop = 0.75, rim = 0.95, width = 3 } = {}) {
    const p = shape(d);
    this.soft(p, 0, { blur: 12, alpha: drop, dy: 4 });
    this.line(p, 0.06, 2.4, 0.9);
    this.fill(p, light, kind);
    this.clip(p, () => {
      this.within([0, -width * 0.7], () => this.line(p, 0.08, width * 1.1, 0.5));
      this.within([0, width * 0.55], () => this.line(p, rim, width, 0.85));
    });
  }
  // A raised strip along a path, gilded unless told otherwise.
  band(d, width = 9, { kind = 'trim', body = 0.54, drop = 0.7 } = {}) {
    const p = shape(d);
    this.soft(p, 0, { width: width + 1, blur: 9, alpha: drop, dy: 4 });
    this.line(p, 0.05, width + 3, 0.95);
    this.line(p, body, width, 1, kind);
    this.within([width * 0.08, width * 0.2], () => this.line(p, body * 0.62, width * 0.42, 0.75));
    this.within([-width * 0.06, -width * 0.2], () => this.line(p, 0.93, width * 0.24, 0.95));
  }
  rivet(x, y, r = 4, kind = 'trim') {
    const dot = (k, dx = 0, dy = 0) => {
      const p = new Path2D();
      p.arc(x + dx, y + dy, r * k, 0, 7);
      return p;
    };
    this.soft(dot(1.2), 0, { blur: 5, alpha: 0.8, dy: 2 });
    this.fill(dot(1.15), 0.08, kind);
    this.fill(dot(0.95), 0.5, kind);
    this.fill(dot(0.5, -r * 0.18, -r * 0.28), 0.96, null);
  }
  // A cut stone in a gilded seat. The stone itself takes the second dye.
  stone(x, y, w, h) {
    const kite = (k) => `M${x} ${y - h * k}L${x + w * k} ${y}L${x} ${y + h * k}L${x - w * k} ${y}Z`;
    this.slab(
      kite(1.45),
      {
        stops: [
          [0, 0.8],
          [1, 0.36],
        ],
        y0: y - h * 1.4,
        y1: y + h * 1.4,
      },
      { kind: 'trim' },
    );
    this.fill(
      kite(0.95),
      {
        stops: [
          [0, 0.3],
          [0.6, 0.62],
          [1, 0.95],
        ],
        y0: y - h,
        y1: y + h,
      },
      'accent',
    );
    this.fill(`M${x} ${y - h * 0.8}L${x - w * 0.75} ${y}L${x} ${y - h * 0.1}Z`, 0.98, null);
  }
  // Long hanging folds. Each is [x, top, bottom, lean, width, depth].
  folds(list) {
    for (const [x, y0, y1, lean, width, depth = 1] of list) {
      const run = (o) =>
        `M${x + o} ${y0}C${x + o + lean * 0.2} ${y0 + (y1 - y0) * 0.35} ${x + o + lean * 0.7} ${y0 + (y1 - y0) * 0.6} ${x + o + lean} ${y1}`;
      this.soft(run(0), 0.02, { width: width * 0.5, blur: width * 0.9, alpha: 0.75 * depth });
      this.soft(run(width * 0.75), 0.92, { width: width * 0.3, blur: width * 0.7, alpha: 0.5 * depth });
    }
  }
  // Creases that pull across a sleeve or behind a knee: [x, y, length, sag, width].
  creases(list) {
    for (const [x, y, len, sag, width, depth = 1] of list) {
      const run = (o) => `M${x} ${y + o}Q${x + len / 2} ${y + o + sag} ${x + len} ${y + o + sag * 0.25}`;
      this.soft(run(0), 0.02, { width: width * 0.4, blur: width * 0.8, alpha: 0.7 * depth });
      this.soft(run(-width * 0.7), 0.95, { width: width * 0.32, blur: width * 0.6, alpha: 0.5 * depth });
    }
  }
  // Broad, barely visible strokes, so large areas look brushed instead of filled.
  scumble(seed, count = 26, reach = 60, alpha = 0.06) {
    const wave = (n) => {
      const s = Math.sin(n * 127.1 + seed * 31.7) * 43758.5;
      return s - Math.floor(s);
    };
    for (let i = 0; i < count; i++) {
      const x = this.w * wave(i + 1),
        y = this.h * wave(i * 3.1),
        r = reach * (0.5 + wave(i * 7.7));
      this.soft(`M${x} ${y}q${r * 0.4} ${r * 0.16} ${r} ${r * 0.3}`, wave(i * 5.3) > 0.5 ? 1 : 0, {
        width: 6 + 12 * wave(i * 2.9),
        blur: 10,
        alpha,
      });
    }
  }
  stitches(d, v = 0.8) {
    const p = shape(d);
    for (const [c, tone] of [[this.light, v]]) {
      c.save();
      c.setLineDash([5, 5]);
      c.lineCap = 'butt';
      c.strokeStyle = grey(0.05, 0.7);
      c.lineWidth = 3.4;
      c.stroke(p);
      c.strokeStyle = grey(tone, 0.9);
      c.lineWidth = 1.6;
      c.stroke(p);
      c.restore();
    }
  }
  // Paint a whole cell with `draw` and hand it over.
  show(draw) {
    draw(this);
    return this.finish();
  }
  // Merge the light and its masks into one picture.
  finish() {
    const { width, height } = this.light.canvas;
    const light = this.light.getImageData(0, 0, width, height),
      mask = this.mask.getImageData(0, 0, width, height).data;
    for (let i = 0; i < mask.length; i += 4) {
      light.data[i + 1] = mask[i + 1];
      light.data[i + 2] = mask[i + 2];
      light.data[i + 3] = 255;
    }
    return light;
  }
}

// Path helpers. A point is [x, y] or [x, y, radius] for a rounded corner.
export function outline(points) {
  const p = new Path2D(),
    n = points.length,
    [a, b] = [points[n - 1], points[0]];
  p.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  points.forEach(([x, y, r = 0], i) => {
    const next = points[(i + 1) % n];
    if (r) p.arcTo(x, y, (x + next[0]) / 2, (y + next[1]) / 2, r);
    else p.lineTo(x, y);
    p.lineTo((x + next[0]) / 2, (y + next[1]) / 2);
  });
  p.closePath();
  return p;
}
const mirrored = (points) => points.map(([x, y, r]) => [-x, y, r]).reverse();
// A closed shape from its right half, listed from the middle outward and back to the middle.
export const sym = (points) =>
  outline([...points, ...mirrored(points).filter(([x]) => Math.abs(x) > 0.01)]);
// A smooth open curve through its points.
export function run(points) {
  const p = new Path2D(),
    at = (i) => points[Math.min(points.length - 1, Math.max(0, i))];
  p.moveTo(...at(0));
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    p.bezierCurveTo(
      b[0] + (c[0] - a[0]) / 6,
      b[1] + (c[1] - a[1]) / 6,
      c[0] - (d[0] - b[0]) / 6,
      c[1] - (d[1] - b[1]) / 6,
      c[0],
      c[1],
    );
  }
  return p;
}
// Straight runs that keep their corners.
export function bent(points) {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  return p;
}
// The same, continued on the other side of the middle.
export const arch = (points) =>
  run([...mirrored(points), ...points.filter(([x]) => Math.abs(x) > 0.01 || points[0][0] !== 0)]);
export const vee = (points) =>
  bent([...mirrored(points), ...points.filter(([x]) => Math.abs(x) > 0.01 || points[0][0] !== 0)]);
