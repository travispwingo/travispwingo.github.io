import * as T from './lib/three.module.min.js';
import { canvasOf } from './gallery.js';
import { random } from './realm.js';
import { localColour } from './wardrobe.js';

// Hand painted surfaces for living things. Every tile is one layer of a texture array, so a whole animal
// draws with a single material and still mixes fur, horn, scales, leather and gilded steel.
export const pelt = {
  fur: 0,
  scales: 1,
  hide: 2,
  chitin: 3,
  hair: 4,
  feather: 5,
  membrane: 6,
  horn: 7,
  leather: 8,
  gilt: 9,
  armour: 10,
  cloth: 11,
  ice: 12,
  plume: 13,
  sleek: 14,
  coat: 15,
  groomed: 16,
  rosette: 17,
  mane: 18,
  glow: 30,
  plain: 31,
};
const layers = 19,
  size = 512,
  tau = Math.PI * 2;
// Roughness of each layer.
const gloss = [
  0.92, 0.5, 0.78, 0.34, 0.72, 0.8, 0.7, 0.46, 0.66, 0.3, 0.34, 0.84, 0.22, 0.85, 0.6, 0.94, 0.8, 0.94, 0.88,
];

const grey = (v, a = 1) => {
  const n = Math.round(255 * Math.min(1, Math.max(0, v)));
  return 'rgba(' + n + ',' + n + ',' + n + ',' + a + ')';
};
// Strokes lie like roof tiles: lower ones first, so each tip covers the root beneath it. A second pass of the
// last rows wraps their tips over the top edge, and x wraps by drawing every stroke near a border twice.
function thatch(c, list, reach, stroke) {
  list.sort((a, b) => b.y - a.y);
  const lay = (s, dy) => {
    for (const dx of [-size, 0, size])
      if (s.x + dx > -reach && s.x + dx < size + reach) {
        c.save();
        c.translate(s.x + dx, s.y + dy);
        stroke(s);
        c.restore();
      }
  };
  for (const s of list) lay(s, 0);
  for (const s of list) if (s.y > size - reach) lay(s, -size);
}
function scatter(rand, count) {
  return Array.from({ length: count }, () => ({ x: rand() * size, y: rand() * size, r: rand(), q: rand() }));
}
function leaf(c, w, h) {
  c.beginPath();
  c.moveTo(-w * 0.3, 0);
  c.bezierCurveTo(-w * 0.72, h * 0.3, -w * 0.42, h * 0.72, 0, h);
  c.bezierCurveTo(w * 0.42, h * 0.72, w * 0.72, h * 0.3, w * 0.3, 0);
  c.closePath();
}
function fur(c, rand) {
  c.fillStyle = grey(0.62);
  c.fillRect(0, 0, size, size);
  thatch(c, scatter(rand, 330), 150, ({ r, q }) => {
    c.rotate((r - 0.5) * 0.7);
    const w = 26 + 24 * q,
      h = 74 + 66 * r,
      lit = 0.74 + 0.2 * q;
    leaf(c, w, h);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, grey(0.6, 0));
    g.addColorStop(0.3, grey(0.62 * lit + 0.1, 0.6));
    g.addColorStop(0.75, grey(lit * 0.92, 0.95));
    g.addColorStop(1, grey(lit * 1.1));
    c.fillStyle = g;
    c.fill();
    // One side of each clump falls away into shadow, the other holds a few bright hairs.
    c.lineWidth = 3.4;
    c.strokeStyle = grey(0.26, 0.4);
    c.beginPath();
    c.moveTo(w * 0.42, h * 0.35);
    c.quadraticCurveTo(w * 0.42, h * 0.72, 0, h);
    c.stroke();
    c.lineWidth = 1.8;
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = grey(i ? 1 : 0.42, 0.28);
      c.beginPath();
      c.moveTo((i - 1.2) * w * 0.22, h * 0.3);
      c.quadraticCurveTo((i - 1.4) * w * 0.26, h * 0.7, (i - 1) * 2, h * 0.94);
      c.stroke();
    }
  });
}
// Coats for beasts: soft pointed clumps, each lit along its middle and falling into a little shade at the tip
// of the one above. The second picture is the same clumps drawn as wedges, which the shader uses to cut one
// dye into the next, so every change of colour ends in points of fur.
function combed(c, rand, { count, wide, long, low, high, stray, shade }) {
  const list = scatter(rand, count).map((s) => ({
    ...s,
    w: wide * (0.7 + 0.6 * s.q),
    h: long * (0.7 + 0.6 * s.r),
  }));
  const reach = long * 1.5;
  c.fillStyle = grey((low + high) / 2);
  c.fillRect(0, 0, size, size);
  thatch(c, list, reach, ({ r, q, w, h }) => {
    c.rotate((r - 0.5) * stray);
    // A broad soft shadow under the clump first.
    for (const [grow, a] of [
      [1.5, 0.22],
      [1.22, 0.3],
    ]) {
      leaf(c, w * grow, h * (1 + (grow - 1) * 0.35));
      const g = c.createLinearGradient(0, h * 0.3, 0, h * 1.1);
      g.addColorStop(0, grey(shade, 0));
      g.addColorStop(1, grey(shade, a));
      c.fillStyle = g;
      c.fill();
    }
    leaf(c, w, h);
    const lit = low + (high - low) * (0.35 + 0.65 * q);
    const g = c.createLinearGradient(-w * 0.4, 0, w * 0.45, h * 0.25);
    g.addColorStop(0, grey(lit * 0.93));
    g.addColorStop(0.4, grey(lit * 1.05));
    g.addColorStop(1, grey(lit * 0.86));
    c.globalAlpha = 0.86;
    c.fillStyle = g;
    c.fill();
    c.globalAlpha = 1;
    // Two or three hairs, no more.
    c.lineWidth = Math.max(1.2, w * 0.07);
    for (const [x, tone] of [
      [-0.16, high * 1.12],
      [0.13, low * 0.86],
    ]) {
      c.strokeStyle = grey(tone, 0.3);
      c.beginPath();
      c.moveTo(x * w, h * 0.25);
      c.quadraticCurveTo(x * w * 1.3, h * 0.7, 0, h * 0.97);
      c.stroke();
    }
  });
  return () => {
    c.fillStyle = grey(0.5);
    c.fillRect(0, 0, size, size);
    thatch(c, list, reach, ({ r, q, w, h }) => {
      c.rotate((r - 0.5) * stray);
      leaf(c, w * 1.05, h);
      const g = c.createLinearGradient(-w * 0.52, 0, w * 0.52, 0),
        base = 0.22 * (q - 0.5);
      g.addColorStop(0, grey(0.92 + base));
      g.addColorStop(0.5, grey(0.12 + base));
      g.addColorStop(1, grey(0.92 + base));
      c.fillStyle = g;
      c.fill();
    });
  };
}
const shaggy = { count: 470, wide: 27, long: 138, low: 0.72, high: 0.88, stray: 0.42, shade: 0.46 };
// Long flat locks for manes, tails and fringes, running from root (top) to tip.
function locks(c, rand) {
  c.fillStyle = grey(0.62);
  c.fillRect(0, 0, size, size);
  const list = Array.from({ length: 64 }, () => ({
    x: rand() * size,
    w: 16 + 34 * rand(),
    v: rand(),
    bend: rand() - 0.5,
  }));
  const sweep = (paint) => {
    for (const s of list)
      for (const dx of [-size, 0, size]) {
        c.beginPath();
        c.moveTo(s.x + dx - s.w * 0.5, -4);
        c.bezierCurveTo(
          s.x + dx - s.w * 0.6 + s.bend * 60,
          size * 0.4,
          s.x + dx - s.w * 0.4 - s.bend * 40,
          size * 0.7,
          s.x + dx,
          size + 4,
        );
        c.bezierCurveTo(
          s.x + dx + s.w * 0.5 - s.bend * 40,
          size * 0.7,
          s.x + dx + s.w * 0.5 + s.bend * 60,
          size * 0.4,
          s.x + dx + s.w * 0.5,
          -4,
        );
        c.closePath();
        paint(s, dx);
      }
  };
  sweep((s, dx) => {
    c.strokeStyle = grey(0.42, 0.3);
    c.lineWidth = 4;
    c.stroke();
    const lit = 0.72 + 0.16 * s.v,
      g = c.createLinearGradient(s.x + dx - s.w * 0.5, 0, s.x + dx + s.w * 0.5, 0);
    g.addColorStop(0, grey(lit * 0.9));
    g.addColorStop(0.35, grey(lit * 1.06));
    g.addColorStop(1, grey(lit * 0.82));
    c.fillStyle = g;
    c.fill();
  });
  return () => {
    c.fillStyle = grey(0.5);
    c.fillRect(0, 0, size, size);
    sweep((s) => {
      c.fillStyle = grey(0.24 + 0.52 * s.v);
      c.fill();
    });
  };
}
// Markings for a coat, one kind to a channel: broken rings in red, the shade inside them in green, solid spots in
// blue. Every edge is soft, so a weak marking is a small one.
function rosettes(c, rand) {
  c.fillStyle = '#000';
  c.fillRect(0, 0, size, size);
  c.globalCompositeOperation = 'lighten';
  c.lineCap = 'round';
  const wrapped = (draw) => {
    for (const dx of [-size, 0, size])
      for (const dy of [-size, 0, size]) {
        c.save();
        c.translate(dx, dy);
        draw();
        c.restore();
      }
  };
  const soft = [
    [1.7, 70],
    [1.45, 120],
    [1.2, 180],
    [0.9, 255],
  ];
  const cell = size / 4;
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const x = (i + (j % 2) * 0.5 + 0.22 * (rand() - 0.5)) * cell,
        y = (j + 0.2 * (rand() - 0.5)) * cell,
        r = cell * (0.27 + 0.05 * rand()),
        lean = rand() * tau,
        gaps = 3 + Math.floor(rand() * 2);
      const at = (a) => {
        const k = r * (1 + 0.13 * Math.sin(3 * a + lean) + 0.07 * Math.sin(5 * a - lean));
        return [x + 1.16 * k * Math.cos(a), y + 0.92 * k * Math.sin(a)];
      };
      wrapped(() => {
        for (const [grow, tone] of soft) {
          c.fillStyle = 'rgb(0,' + Math.round(tone * 0.9) + ',0)';
          c.beginPath();
          c.ellipse(x, y, r * 0.8 * grow, r * 0.62 * grow, 0, 0, tau);
          c.fill();
        }
      });
      for (let k = 0; k < gaps; k++) {
        const from = lean + (k * tau) / gaps,
          span = (tau / gaps) * (0.6 + 0.2 * rand()),
          thick = cell * (0.13 + 0.05 * rand());
        wrapped(() => {
          for (const [grow, tone] of soft) {
            c.strokeStyle = 'rgb(' + tone + ',0,0)';
            c.lineWidth = thick * grow;
            c.beginPath();
            for (let n = 0; n <= 6; n++) c.lineTo(...at(from + (span * n) / 6));
            c.stroke();
          }
        });
      }
      const u = (i + (j % 2) * 0.5 + 0.44 * (rand() - 0.5)) * cell,
        v = (j + 0.4 * (rand() - 0.5)) * cell,
        w = cell * (0.14 + 0.11 * rand()),
        turn = (rand() - 0.5) * 1.2;
      wrapped(() => {
        for (const [grow, tone] of soft) {
          c.fillStyle = 'rgb(0,0,' + tone + ')';
          c.beginPath();
          c.ellipse(u, v, w * grow, w * 0.7 * grow, turn, 0, tau);
          c.fill();
        }
      });
    }
  c.globalCompositeOperation = 'source-over';
}
function scales(c, rand) {
  c.fillStyle = grey(0.16);
  c.fillRect(0, 0, size, size);
  const cols = 8,
    rows = 10,
    list = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      list.push({ x: ((i + (j % 2) * 0.5) * size) / cols, y: (j * size) / rows, r: rand(), q: rand() });
  const w = size / cols,
    h = (size / rows) * 1.7;
  thatch(c, list, 100, ({ r, q }) => {
    const path = (k) => {
      c.beginPath();
      c.moveTo(-w * 0.5 * k, 0);
      c.bezierCurveTo(-w * 0.56 * k, h * 0.45, -w * 0.3 * k, h * 0.82 * k, 0, h * k);
      c.bezierCurveTo(w * 0.3 * k, h * 0.82 * k, w * 0.56 * k, h * 0.45, w * 0.5 * k, 0);
      c.closePath();
    };
    path(1.06);
    c.fillStyle = grey(0.09, 0.85);
    c.fill();
    path(0.95);
    const lit = 0.72 + 0.24 * r;
    const g = c.createLinearGradient(-w * 0.3, 0, w * 0.22, h);
    g.addColorStop(0, grey(0.2));
    g.addColorStop(0.42, grey(0.36 * lit));
    g.addColorStop(0.75, grey(0.72 * lit));
    g.addColorStop(1, grey(lit));
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = grey(1, 0.6);
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-w * 0.43, h * 0.45);
    c.quadraticCurveTo(-w * 0.28, h * 0.82, 0, h * 0.93);
    c.stroke();
    // A raised keel and the odd scratch.
    c.strokeStyle = grey(0.95, 0.35);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, h * 0.42);
    c.lineTo(0, h * 0.86);
    c.stroke();
    c.strokeStyle = grey(0.12, 0.35);
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(w * (q - 0.5) * 0.6, h * 0.5);
    c.lineTo(w * (q - 0.4) * 0.6, h * 0.8);
    c.stroke();
  });
}
// Leathery cells with a lit pad and dark creases, from the two nearest of a wrapped cloud of points.
function cells(c, rand, count, pad, crease, near = 2) {
  const pts = scatter(rand, count),
    image = c.createImageData(size, size);
  const step = size / 16,
    bins = Array.from({ length: 256 }, () => []);
  for (const p of pts) bins[Math.floor(p.x / step) + 16 * Math.floor(p.y / step)].push(p);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const bend = 6 * Math.sin((y / size) * tau * 3) + 5 * Math.sin((x / size) * tau * 4);
      let first = 1e9,
        next = 1e9,
        who;
      const i = Math.floor(x / step),
        j = Math.floor(y / step);
      for (let v = -near; v <= near; v++)
        for (let u = -near; u <= near; u++)
          for (const p of bins[((i + u + 16) % 16) + 16 * ((j + v + 16) % 16)]) {
            let dx = Math.abs(p.x - x),
              dy = Math.abs(p.y - y - bend * 0.4);
            dx = Math.min(dx, size - dx);
            dy = Math.min(dy, size - dy);
            const d = dx * dx + 1.44 * dy * dy;
            if (d < first) {
              next = first;
              first = d;
              who = p;
            } else if (d < next) next = d;
          }
      first = Math.sqrt(first);
      const edge = T.MathUtils.smoothstep(Math.sqrt(next) - first, 0, crease);
      const light = (0.3 + 0.7 * edge) * (0.72 + 0.2 * who.r) * (1.06 - 0.3 * (first / pad)) * 255;
      const at = 4 * (y * size + x);
      image.data[at] = image.data[at + 1] = image.data[at + 2] = Math.min(255, light);
      image.data[at + 3] = 255;
    }
  c.putImageData(image, 0, 0);
}
function hide(c, rand) {
  cells(c, rand, 300, 42, 15);
  c.fillStyle = grey(0.72, 0.52);
  c.fillRect(0, 0, size, size);
  for (const { x, y, r, q } of scatter(rand, 90)) {
    c.strokeStyle = grey(q > 0.5 ? 0.9 : 0.16, 0.2);
    c.lineWidth = 2 + 2 * r;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 30, y + 12 * (r - 0.5), x + 60, y + 30 * (q - 0.5));
    c.stroke();
  }
}
function chitin(c, rand) {
  const g = c.createLinearGradient(0, 0, 0, size);
  for (const [at, v] of [
    [0, 0.52],
    [0.2, 0.82],
    [0.32, 1],
    [0.45, 0.72],
    [0.8, 0.5],
    [1, 0.4],
  ])
    g.addColorStop(at, grey(v));
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);
  for (const { x, y, r, q } of scatter(rand, 260)) {
    c.fillStyle = grey(q > 0.45 ? 0.12 : 1, 0.12 + 0.16 * r);
    c.beginPath();
    c.ellipse(x, y, 4 + 16 * r, 2 + 5 * q, 0.4 * (r - 0.5), 0, tau);
    c.fill();
  }
  // Growth rings, each with a lit lip, where the shell thickened year by year.
  for (let i = 0; i < 9; i++) {
    const y = ((i + 0.5 * rand()) * size) / 9;
    for (const [drop, tone, wide] of [
      [0, 0.08, 7],
      [6, 1, 3],
    ]) {
      c.strokeStyle = grey(tone, 0.34);
      c.lineWidth = wide;
      c.beginPath();
      for (let x = 0; x <= size; x += 16)
        c.lineTo(x, y + drop + 7 * Math.sin((x / size) * tau * 3 + i) + 3 * Math.sin((x / size) * tau * 8));
      c.stroke();
    }
  }
  for (const { x, y, r } of scatter(rand, 60)) {
    c.strokeStyle = grey(r > 0.5 ? 1 : 0.1, 0.24);
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + 20 + 40 * r, y + 14 * (r - 0.5));
    c.stroke();
  }
}
// Long locks running from root (top) to tip.
function strands(c, rand, count, spread) {
  c.fillStyle = grey(0.5);
  c.fillRect(0, 0, size, size);
  for (let i = 0; i < count; i++) {
    const x = rand() * size,
      bend = (rand() - 0.5) * spread,
      v = rand();
    for (const dx of [-size, 0, size]) {
      c.strokeStyle = grey(v < 0.42 ? 0.16 + v * 0.4 : 0.55 + v * 0.45, 0.42);
      c.lineWidth = 3 + 9 * rand();
      c.beginPath();
      c.moveTo(x + dx, 0);
      c.bezierCurveTo(x + dx + bend, size * 0.33, x + dx - bend, size * 0.66, x + dx, size);
      c.stroke();
    }
  }
}
function hair(c, rand) {
  strands(c, rand, 150, 70);
}
// Half of the tile on each side of the shaft. Barbs sweep towards the tip.
function feather(c, rand) {
  const g = c.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, grey(0.5));
  g.addColorStop(0.5, grey(0.8));
  g.addColorStop(1, grey(0.95));
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);
  for (let i = 0; i < 230; i++) {
    const y = rand() * size * 1.2 - 90,
      v = rand();
    for (const s of [-1, 1]) {
      c.strokeStyle = grey(v < 0.5 ? 0.24 : 1, 0.2);
      c.lineWidth = 2 + 6 * rand();
      c.beginPath();
      c.moveTo(size / 2, y);
      c.quadraticCurveTo(size / 2 + s * 120, y + 30, size / 2 + s * 270, y + 150);
      c.stroke();
    }
  }
  c.fillStyle = grey(0.24, 0.8);
  c.fillRect(size / 2 + 5, 0, 7, size);
  c.fillStyle = grey(1);
  c.fillRect(size / 2 - 8, 0, 13, size);
}
function membrane(c, rand) {
  cells(c, rand, 60, 90, 9);
  c.fillStyle = grey(0.7, 0.66);
  c.fillRect(0, 0, size, size);
  // Branching veins with a lit upper edge.
  const vein = (x, y, a, w, n) => {
    if (n === 0) return;
    const u = x + Math.sin(a) * 74,
      v = y + Math.cos(a) * 74;
    for (const [shift, tone, k] of [
      [2.5, 0.12, 0.6],
      [0, 0.5, 0.8],
      [-1.5, 1, 0.5],
    ]) {
      c.strokeStyle = grey(tone, k * 0.6);
      c.lineWidth = tone === 0.5 ? w : w * 0.5;
      c.beginPath();
      c.moveTo(x + shift, y);
      c.lineTo(u + shift, v);
      c.stroke();
    }
    vein(u, v, a + 0.12 + 0.4 * rand(), w * 0.72, n - 1);
    if (rand() > 0.3) vein(u, v, a - 0.3 - 0.4 * rand(), w * 0.56, n - 1);
  };
  for (let i = 0; i < 5; i++) vein(50 + i * 104, -10, (rand() - 0.5) * 0.5, 8, 7);
}
function horn(c, rand) {
  strands(c, rand, 90, 16);
  for (let i = 0; i < 15; i++) {
    const y = ((i + 0.4 * rand()) * size) / 15;
    c.fillStyle = grey(0.14, 0.26);
    c.fillRect(0, y, size, 7);
    c.fillStyle = grey(1, 0.3);
    c.fillRect(0, y + 7, size, 5);
  }
}
function leather(c, rand) {
  cells(c, rand, 1500, 16, 5, 1);
  c.fillStyle = grey(0.66, 0.5);
  c.fillRect(0, 0, size, size);
  const edge = (x, y, w, h, tone) => {
    c.fillStyle = tone;
    c.fillRect(x, y, w, h);
  };
  for (const v of [0, size - 26]) edge(0, v, size, 26, grey(0.2, 0.55));
  for (let i = 0; i < 32; i++)
    for (const v of [32, size - 38]) edge(i * 16 + 2, v, 10, 5, 'rgba(255,214,140,.95)');
}
function facets(c, rand) {
  c.fillStyle = grey(0.6);
  c.fillRect(0, 0, size, size);
  for (const { x, y, r, q } of scatter(rand, 190)) {
    const a = r * tau,
      w = 40 + 70 * q;
    c.fillStyle = grey(q > 0.5 ? 1 : 0.24, 0.24);
    for (const dx of [-size, 0, size])
      for (const dy of [-size, 0, size]) {
        c.beginPath();
        c.moveTo(x + dx, y + dy);
        c.lineTo(x + dx + w * Math.cos(a), y + dy + w * Math.sin(a));
        c.lineTo(x + dx + w * Math.cos(a + 0.7), y + dy + w * Math.sin(a + 0.7));
        c.fill();
      }
  }
}
// Fold the outer eighth of a painting back over the opposite edge so that it repeats without a hard line.
function tileable(c, rect) {
  const source = canvasOf('materials', rect, size, size),
    band = size / 8;
  c.drawImage(source, 0, 0);
  for (const turn of [0, 1]) {
    const strip = document.createElement('canvas');
    strip.width = strip.height = size;
    const s = strip.getContext('2d');
    const copy = document.createElement('canvas');
    copy.width = copy.height = size;
    copy.getContext('2d').drawImage(c.canvas, 0, 0);
    s.drawImage(copy, turn ? 0 : size / 2, turn ? size / 2 : 0);
    s.drawImage(copy, turn ? 0 : -size / 2, turn ? -size / 2 : 0);
    s.globalCompositeOperation = 'destination-in';
    const g = turn ? s.createLinearGradient(0, 0, 0, size) : s.createLinearGradient(0, 0, size, 0);
    g.addColorStop(0, '#000');
    g.addColorStop(band / size, 'transparent');
    g.addColorStop(1 - band / size, 'transparent');
    g.addColorStop(1, '#000');
    s.fillStyle = g;
    s.fillRect(0, 0, size, size);
    c.drawImage(strip, 0, 0);
  }
}
const third = 1 / 3;
const painters = {
  fur,
  scales,
  hide,
  chitin,
  hair,
  feather,
  membrane,
  horn,
  leather,
  // The scrollwork and the winged sun are sampled from the painting itself.
  gilt: (c) => tileable(c, [0.02, 0.715, 0.13, 0.13]),
  armour(c) {
    c.drawImage(canvasOf('materials', [0, 2 * third, third, third], size, size), 0, 0);
    // Lift the brown shadows to a cooler, brighter steel that still reads at a distance.
    c.globalCompositeOperation = 'screen';
    c.fillStyle = '#28345c';
    c.fillRect(0, 0, size, size);
    c.globalCompositeOperation = 'source-over';
  },
  cloth: (c, rand) => {
    strands(c, rand, 40, 60);
    c.fillStyle = grey(0.72, 0.46);
    c.fillRect(0, 0, size, size);
  },
  ice: facets,
  plume(c, rand) {
    strands(c, rand, 260, 26);
    c.fillStyle = grey(0.78, 0.36);
    c.fillRect(0, 0, size, size);
  },
  // Short groomed hair: the same strokes under a soft glaze.
  sleek(c, rand) {
    fur(c, rand);
    c.fillStyle = grey(0.76, 0.62);
    c.fillRect(0, 0, size, size);
  },
  coat: (c, rand) => combed(c, rand, shaggy),
  // A groomed horse: the same clumps, short and all but melted together.
  groomed: (c, rand) =>
    combed(c, rand, { count: 640, wide: 26, long: 84, low: 0.76, high: 0.86, stray: 0.4, shade: 0.55 }),
  rosette: rosettes,
  mane: locks,
};
const coloured = new Set([pelt.gilt, pelt.armour, pelt.rosette]);

// Paint each tile and keep its brightness in alpha, where it polishes the raised parts. Grey tiles are
// balanced around one mid value so that a dye keeps its own lightness whichever tile carries it.
let sheet, pending;
// Hand back one job for each tile, so that a loading screen or a quiet moment can take them a few at a time.
export function peltWork() {
  if (sheet) return [];
  if (pending) return pending;
  const names = Object.keys(painters),
    data = new Uint8Array(size * size * 4 * names.length);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  const paintTile = (name, layer) => {
    c.clearRect(0, 0, size, size);
    const relief = painters[name](c, random(layer * 97 + 11));
    const { data: rgb } = c.getImageData(0, 0, size, size);
    relief?.();
    const cut = relief && c.getImageData(0, 0, size, size).data;
    let sum = 0;
    for (let i = 0; i < rgb.length; i += 4) sum += (rgb[i] / 255) ** 2.2;
    const level = coloured.has(layer) ? 1 : (0.4 / (sum / (size * size))) ** (1 / 2.2);
    for (let i = 0; i < rgb.length; i += 4) {
      const value = rgb[i] * 0.3 + rgb[i + 1] * 0.59 + rgb[i + 2] * 0.11;
      for (let k = 0; k < 3; k++) rgb[i + k] = Math.min(255, rgb[i + k] * level);
      rgb[i + 3] = cut ? cut[i] : value;
    }
    data.set(rgb, layer * size * size * 4);
  };
  let left = names.length;
  pending = names.map((name, layer) => {
    let done = false;
    return () => {
      if (done) return;
      done = true;
      paintTile(name, layer);
      if (--left === 0) sheet = bind(data, names.length);
    };
  });
  return pending;
}
function bind(data, count) {
  const map = new T.DataArrayTexture(data, size, size, count);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

const list = (values) => 'float[' + layers + '](' + values.map((v) => v.toFixed(3)).join() + ')';
const vertexHead = `
  attribute vec3 paintUV;
  varying vec3 dab;
  varying vec3 restAt;
  varying vec3 restNormal;
  #ifdef GROOMED
  attribute float tone;
  attribute vec4 spots;
  varying float dyeAt;
  varying vec4 spotAt;
  #endif
`;
const fragmentHead = `
  precision highp sampler2DArray;
  uniform sampler2DArray hides;
  uniform vec3 coatTint;
  uniform float haunt;
  varying vec3 dab;
  varying vec3 restAt;
  varying vec3 restNormal;
  const float glossOf[${layers}]=${list(gloss)};
  // Sample along the lie of the coat. Flow runs backwards and down the flanks, and straight down the chest.
  vec4 flowing(float layer,vec2 lie){
    vec3 w=pow(abs(normalize(restNormal)),vec3(5.));
    w/=w.x+w.y+w.z;
    vec3 p=restAt*lie.x;
    float a=sin(lie.y),b=cos(lie.y);
    vec2 flank=vec2(-p.z*b+p.y*a,-p.z*a-p.y*b);
    return texture(hides,vec3(flank,layer))*w.x
      +texture(hides,vec3(p.x+.37,-p.z,layer))*w.y
      +texture(hides,vec3(p.x+.37,-p.y,layer))*w.z;
  }
  #ifdef GROOMED
  // Beasts carry four dyes, pale to dark, and each point of the skin asks for a place between them. One step past
  // the dark lies the pale again, for a white leg under a dark knee.
  uniform vec3 pigment[4];
  varying float dyeAt;
  varying vec4 spotAt;
  vec3 dyed4(float t,float edge){
    t=clamp(t,0.,dyeAt>3.01?3.999:2.999);
    float i=floor(t);
    int next=i>2.5?0:int(i)+1;
    edge=max(edge,min(.5,fwidth(t)*.7));
    return mix(pigment[int(i)],pigment[next],smoothstep(.5-edge,.5+edge,t-i));
  }
  // Hair lies back along the body and straight down the legs. way.y says which, and the clumps settle the border.
  vec4 combed(float layer,vec2 way){
    vec3 w=pow(abs(normalize(restNormal)),vec3(4.));
    w/=w.x+w.y+w.z;
    vec3 p=restAt*way.x;
    vec4 a=texture(hides,vec3(p.y*.9-p.z*.44,-p.z*.9-p.y*.44,layer)),b=texture(hides,vec3(p.z+.41,-p.y,layer));
    vec4 flank=mix(a,b,smoothstep(.36,.64,way.y+(b.a-a.a)*.35));
    return flank*w.x+texture(hides,vec3(p.x+.37,-p.z,layer))*w.y+texture(hides,vec3(p.x+.37,-p.y,layer))*w.z;
  }
  // Markings lie over the dyes. spotAt says how strong the rosettes are here, how strong the solid spots are
  // (below nothing they are pale ones), and where to look on the sheet. The fur frays their edges.
  vec3 marked(float t,float edge,float fray){
    vec4 sheet=texture(hides,vec3(spotAt.zw,${pelt.rosette}.));
    float ring=smoothstep(.3,.55,sheet.r*spotAt.x+fray*spotAt.x),solid=abs(spotAt.y);
    solid=smoothstep(.3,.55,sheet.b*solid+fray*solid)*min(1.,solid);
    vec3 coat=dyed4(t+.75*sheet.g*spotAt.x,edge);
    return mix(coat,spotAt.y<0.?pigment[0]:mix(pigment[3],coat,.12),max(ring,solid));
  }
  #endif
`;
const colouring = `
  #include <color_fragment>
  float code=floor(dab.z+.5);
  float dyed=step(64.,code);
  code-=64.*dyed;
  float flows=step(32.,code);
  code-=32.*flows;
  int layer=int(code);
  float polish=0.,ember=0.;
  if(layer<${layers}){
    #ifdef GROOMED
    vec4 daub=flows>.5?combed(code,dab.xy):texture(hides,vec3(dab.xy,code));
    polish=dyed>.5?.5:daub.a;
    // Long fur parts in points; a groomed coat melts from one dye into the next.
    float melt=layer==${pelt.groomed}?1.:0.;
    if(dyed>.5) diffuseColor.rgb*=marked(dyeAt+(.5-daub.a)*mix(.95,.55,melt),mix(.13,.5,melt),(.5-daub.a)*.5);
    #else
    vec4 daub=flows>.5?flowing(code,dab.xy):texture(hides,vec3(dab.xy,code));
    polish=daub.a;
    #endif
    diffuseColor.rgb*=daub.rgb*2.05;
  }
  if(layer==30) ember=1.;
  diffuseColor.rgb*=mix(vec3(1.),coatTint,dyed);
  // Painted-in light: cool undersides, warm backs, and a little ground shadow in the legs.
  float lift=normalize(restNormal).y;
  #ifdef GROOMED
  vec3 baked=mix(vec3(.62,.64,.74),vec3(1.2,1.15,1.05),smoothstep(-.95,.8,lift));
  baked*=mix(.86,1.,smoothstep(-.1,.7,restAt.y));
  #else
  vec3 baked=mix(vec3(.6,.6,.8),vec3(1.26,1.16,1.),smoothstep(-.95,.7,lift));
  baked*=mix(.72,1.,smoothstep(-.1,.75,restAt.y));
  #endif
  diffuseColor.rgb*=mix(baked,vec3(1.),ember);
`;
// A saturated bounce in the shadows and a two-tone rim, warm towards the sun and blue away from it.
const finishing = `
  vec3 toEye=normalize(vViewPosition);
  float grazing=pow(1.-clamp(dot(toEye,normal),0.,1.),2.6);
  float close=1.-smoothstep(24.,48.,length(vViewPosition));
  vec3 rim=vec3(.1,.17,.42);
  #if NUM_DIR_LIGHTS > 0
    float facing=dot(normal,directionalLights[0].direction);
    float shaded=1.-smoothstep(-.5,.5,facing);
    outgoingLight+=diffuseColor.rgb*vec3(.36,.31,.36)*shaded*(1.-ember);
    rim=mix(rim,directionalLights[0].color*vec3(.15,.11,.07),smoothstep(-.3,.6,facing));
  #endif
  ${localColour('.34')}
  // The sky catches every upper edge, so a dark back still parts from dark ground.
  vec3 upward=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  float crown=smoothstep(.05,.85,dot(normal,upward));
  rim=mix(rim,vec3(.72,.48,.24),crown*.85);
  #ifdef GROOMED
  // Fur is matt. Keep only a breath of the rim, or every beast looks cast in wax.
  outgoingLight+=(vec3(.018,.016,.014)+rim*.03+diffuseColor.rgb*.34)*grazing*close*(1.-ember);
  #else
  outgoingLight+=(rim+diffuseColor.rgb*.45)*grazing*close*(1.-ember);
  #endif
  outgoingLight=mix(outgoingLight,diffuseColor.rgb*1.35,ember);
  float veil=haunt*(1.-ember);
  #ifdef GROOMED
  outgoingLight+=veil*(diffuseColor.rgb*.3+vec3(.08,.5,.8)*(.02+.6*grazing));
  #else
  outgoingLight+=veil*(diffuseColor.rgb*.42+vec3(.1,.62,.9)*(.06+1.1*grazing));
  #endif
  #include <opaque_fragment>
`;
const materials = new Map();
// `dyes` lists four colours from pale to dark for a beast whose skin was carved by anatomy.js.
export function peltMaterial(tint = 0xffffff, spirit = false, dyes = null) {
  const key = [tint, spirit, dyes].join();
  if (materials.has(key)) return materials.get(key);
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.8,
    metalness: 0,
  });
  // A dye changes the hue of the coat. Keep most of its lightness, or dark dyes would bury the painted detail.
  const dye = new T.Color(tint);
  if (tint !== 0xffffff)
    dye.multiplyScalar(1.2 / Math.max(0.35, dye.r, dye.g, dye.b)).lerp(new T.Color(0xffffff), 0.25);
  if (dyes) material.defines.GROOMED = '';
  material.onBeforeCompile = (shader) => {
    for (const job of peltWork()) job();
    if (dyes) shader.uniforms.pigment = { value: dyes.map((c) => new T.Color(c)) };
    shader.uniforms.hides = { value: sheet };
    shader.uniforms.coatTint = { value: dye };
    shader.uniforms.haunt = { value: Number(spirit) };
    shader.vertexShader =
      vertexHead +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ndab=paintUV;restAt=position;restNormal=normal;\n' +
          '#ifdef GROOMED\ndyeAt=tone;spotAt=spots;\n#endif',
      );
    shader.fragmentShader =
      fragmentHead +
      shader.fragmentShader
        .replace('#include <color_fragment>', colouring)
        // Both faces of a card of fur are lit like the skin it grows from.
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\n#ifdef GROOMED\nnormal=normalize(vNormal);\n#endif',
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>\nif(layer<${layers}) roughnessFactor=clamp(glossOf[layer]+.5*(.55-polish),.16,1.);`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>\nif(layer==${pelt.gilt}||layer==${pelt.armour}) metalnessFactor=.14;`,
        )
        .replace('#include <opaque_fragment>', finishing);
  };
  // The viewport disposes of its materials when it closes. The sheet's copy on the graphics card goes with them.
  material.addEventListener('dispose', () => sheet?.dispose());
  materials.set(key, material);
  return material;
}
