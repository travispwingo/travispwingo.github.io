import { canvasOf } from './gallery.js';
import { random, smoothstep } from './rulers.js';

// The brushes behind pelt.js: one painter for each tile of fur, horn, scales, leather, stone and lava. All of
// them repeat without a seam. A painter may return a second one, whose picture goes into the alpha channel.
export const size = 512;
const tau = Math.PI * 2;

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
  c.lineCap = 'round';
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
// Markings for a coat, one kind to a channel: broken rings in red, the shade inside them in green, solid
// spots in blue. Every edge is soft, so a weak marking is a small one.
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
      const edge = smoothstep(Math.sqrt(next) - first, 0, crease);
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
const hashOf = (n) => {
  const v = Math.sin(n * 127.1) * 43758.5453;
  return v - Math.floor(v);
};
// Broad quiet brushwork for hard skins: the plates carry the form, so the paint only warms and cools it.
function daubed(c, rand, base, spread) {
  c.fillStyle = grey(base);
  c.fillRect(0, 0, size, size);
  for (const { x, y, r, q } of scatter(rand, 120)) {
    const w = 60 + 110 * r,
      h = 18 + 40 * q;
    for (const dx of [-size, 0, size])
      for (const dy of [-size, 0, size]) {
        c.save();
        c.translate(x + dx, y + dy);
        c.rotate((r - 0.5) * 0.9);
        const g = c.createRadialGradient(0, 0, 0, 0, 0, w);
        g.addColorStop(0, grey(base + spread * (q - 0.5), 0.34));
        g.addColorStop(1, grey(base + spread * (q - 0.5), 0));
        c.scale(1, h / w);
        c.fillStyle = g;
        c.fillRect(-w, -w, 2 * w, 2 * w);
        c.restore();
      }
  }
}
function scratches(c, rand, count, long, dark) {
  for (const { x, y, r, q } of scatter(rand, count)) {
    const a = (r - 0.5) * 1.6,
      far = long * (0.4 + q);
    for (const [drop, tone, alpha] of [
      [0, dark, 0.5],
      [2.4, 1, 0.42],
    ]) {
      c.strokeStyle = grey(tone, alpha);
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(x, y + drop);
      c.lineTo(x + far * Math.cos(a), y + drop + far * Math.sin(a));
      c.stroke();
    }
  }
}
// One plate of shell, from the root tucked under its neighbour (top) to the worn lip (bottom).
function shell(c, rand) {
  c.lineCap = 'round';
  daubed(c, rand, 0.66, 0.5);
  const g = c.createLinearGradient(0, 0, 0, size);
  for (const [at, tone, a] of [
    [0, 0.08, 0.75],
    [0.22, 0.2, 0.42],
    [0.5, 0.5, 0],
    [0.72, 1, 0.3],
    [0.86, 1, 0.12],
    [1, 0.3, 0.3],
  ])
    g.addColorStop(at, grey(tone, a));
  c.fillStyle = g;
  c.fillRect(0, 0, size, size);
  // Growth runs down the plate in tapering dabs, dark ones first.
  for (const { x, y, r, q } of scatter(rand, 70)) {
    const w = 9 + 24 * q,
      h = 50 + 90 * r;
    for (const dx of [-size, 0, size]) {
      c.save();
      c.translate(x + dx, y * 0.86 - 40);
      c.rotate((r - 0.5) * 0.24);
      leaf(c, w, h);
      c.fillStyle = q > 0.6 ? grey(1, 0.1) : grey(0.08, 0.13);
      c.fill();
      c.restore();
    }
  }
  // Dark clouds in the shell, as on a crab's back.
  for (const { x, y, r, q } of scatter(rand, 34)) {
    c.fillStyle = grey(q > 0.7 ? 0.95 : 0.05, 0.17);
    for (const dx of [-size, 0, size])
      for (const k of [1, 0.62]) {
        c.beginPath();
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * tau,
            far = (16 + 40 * r) * k * (0.6 + 0.8 * hashOf(i * 3.1 + x));
          c.lineTo(x + dx + far * 1.3 * Math.cos(a), y + far * 0.8 * Math.sin(a));
        }
        c.fill();
      }
  }
  // Two raised growth lines: a dark crease with a lit edge under it, chipped here and there.
  for (const [at, deep] of [
    [0.36, 0.4],
    [0.8, 0.72],
  ])
    for (const [drop, tone, wide] of [
      [0, 0.06, 9],
      [8, 1, 5],
    ]) {
      c.strokeStyle = grey(tone, deep);
      c.lineWidth = wide;
      c.beginPath();
      for (let x = 0; x <= size; x += 8)
        c.lineTo(
          x,
          at * size + drop + 5 * Math.sin(
            (x / size) * tau * 2 + at * 9
          ) + 7 * hashOf(Math.floor((x % size) / 24))
        );
      c.stroke();
    }
  for (const { x, y, r } of scatter(rand, 60)) {
    c.fillStyle = grey(0.08, 0.4);
    c.beginPath();
    c.ellipse(x, y, 2 + 4 * r, 1.6 + 3 * r, 0, 0, tau);
    c.fill();
    c.fillStyle = grey(1, 0.34);
    c.fillRect(x - 3, y + 2 + 3 * r, 6, 1.6);
  }
  scratches(c, rand, 16, 34, 0.2);
}
// Cut stone: chipped flakes with one lit edge, and a few long cracks.
function stone(c, rand) {
  c.lineCap = 'round';
  daubed(c, rand, 0.66, 0.7);
  for (const { x, y, r, q } of scatter(rand, 46)) {
    const w = 12 + 34 * r * r,
      turn = q * tau;
    for (const [grow, dx, tone, alpha] of [
      [1.12, 2.5, 1, 0.5],
      [1, 0, 0.36, 0.55],
      [0.8, 1.5, 0.56, 0.8],
    ]) {
      c.fillStyle = grey(tone, alpha);
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = turn + (i / 6) * tau,
          far = w * grow * (0.7 + 0.5 * Math.abs(Math.sin(i * 2.3 + r * 9)));
        c.lineTo(x + dx + far * Math.cos(a), y + dx + far * 0.7 * Math.sin(a));
      }
      c.fill();
    }
  }
  for (const { x, y, r, q } of scatter(rand, 9)) {
    let a = q * tau,
      [u, v] = [x, y];
    for (let i = 0; i < 7; i++) {
      const next = [u + 34 * Math.cos(a), v + 34 * Math.sin(a)];
      for (const [drop, tone, w] of [
        [2.5, 1, 1.8],
        [0, 0.14, 3.6 * (1 - i / 8)],
      ]) {
        c.strokeStyle = grey(tone, 0.6);
        c.lineWidth = w;
        c.beginPath();
        c.moveTo(u + drop, v + drop);
        c.lineTo(next[0] + drop, next[1] + drop);
        c.stroke();
      }
      [u, v] = next;
      a += (hashOf(i + r * 31) - 0.5) * 1.7;
    }
  }
  scratches(c, rand, 20, 40, 0.3);
}
// The crust on cooled lava: plates that fit together, each chipped and lit along its upper edge. The second
// picture says how near the next seam is, so that the shader can open the seams as wide as the heat there
// asks for.
function crust(c, rand) {
  c.lineCap = 'round';
  const cells = 6,
    room = size / cells,
    lay = rand();
  // One seed for each plate, with a row more on every side, so that the pattern closes on itself.
  const wide = cells + 4,
    seeds = Array.from({ length: cells * cells }, () => [0.12 + 0.76 * rand(), 0.12 + 0.76 * rand(), rand(), rand() * tau]),
    [px, py, tone, leanX, leanY] = Array.from({ length: 5 }, () => new Float32Array(wide * wide));
  for (let j = 0; j < wide; j++)
    for (let i = 0; i < wide; i++) {
      const [x, y, t, lean] = seeds[((i + cells - 2) % cells) + cells * ((j + cells - 2) % cells)],
        at = j * wide + i;
      px[at] = (i - 2 + x) * room;
      py[at] = (j - 2 + y) * room;
      tone[at] = t;
      leanX[at] = Math.cos(lean) / room;
      leanY[at] = Math.sin(lean) / room;
    }
  const image = c.createImageData(size, size),
    near = new Uint8ClampedArray(size * size);
  // Bend the straight borders, and splinter them a little.
  const wave = (a, b, n) => Math.sin((a / size) * tau * n + lay * 9 + b),
    bend = Float32Array.from({ length: size }, (_, y) => 9 * wave(y, 0, 2) + 5 * wave(y, 2, 5) + 2.4 * wave(y, 1, 13)),
    warp = Float32Array.from({ length: size }, (_, x) => 9 * wave(x, 4, 2) + 5 * wave(x, 1, 4) + 2.4 * wave(x, 3, 11));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = x + bend[y],
        v = y + warp[x],
        home = (Math.floor(v / room) + 1) * wide + Math.floor(u / room) + 1;
      let first = 1e9,
        next = 1e9,
        who = 0;
      for (let row = home; row < home + 3 * wide; row += wide)
        for (let at = row; at < row + 3; at++) {
          const ex = u - px[at],
            ey = v - py[at],
            d = ex * ex + ey * ey;
          if (d < first) {
            next = first;
            first = d;
            who = at;
          } else if (d < next) next = d;
        }
      const seam = (next - first) / (2 * Math.sqrt(next)),
        edge = smoothstep(seam, 1, 9),
        rim = smoothstep(seam, 16, 7) * edge,
        dx = u - px[who],
        dy = v - py[who];
      // The plate leans a little, and its upper lip catches the light.
      const slope = dx * leanX[who] + dy * leanY[who];
      const light = (0.5 + 0.2 * tone[who] + 0.22 * slope + (dy < 0 ? 0.24 : -0.16) * rim) * (0.3 + 0.7 * edge);
      const at = 4 * (y * size + x);
      image.data[at] = image.data[at + 1] = image.data[at + 2] = 255 * light;
      image.data[at + 3] = 255;
      near[y * size + x] = 255 * Math.exp(-seam / 11);
    }
  c.putImageData(image, 0, 0);
  // Flakes that have come off, and the scratches of a hard life.
  for (const { x, y, r, q } of scatter(rand, 80)) {
    const w = 5 + 15 * r * r;
    for (const [shift, tone, a] of [[1.8, 0.95, 0.24], [0, 0.2, 0.3]]) { // prettier-ignore
      c.fillStyle = grey(tone, a);
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const turn = q * tau + (i / 6) * tau,
          far = w * (0.6 + 0.7 * hashOf(i * 2.7 + x));
        c.lineTo(x + shift + far * Math.cos(turn), y + shift + far * 0.7 * Math.sin(turn));
      }
      c.fill();
    }
  }
  scratches(c, rand, 26, 30, 0.2);
  return () => {
    for (let i = 0; i < near.length; i++) image.data[i * 4] = near[i];
    c.putImageData(image, 0, 0);
  };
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
  shell,
  stone,
  crust,
};
// The tiles in their order, which is that of `pelt` in pelt.js.
export const layers = Object.keys(painters);
const coloured = new Set(['gilt', 'armour', 'rosette']);
// The bytes of one tile, with its brightness in alpha, where it polishes the raised parts. Grey tiles are
// balanced around one mid value so that a dye keeps its own lightness whichever tile carries it.
export function paintCoat(name) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d', { willReadFrequently: true }),
    relief = painters[name](c, random(layers.indexOf(name) * 97 + 11)),
    { data: rgb } = c.getImageData(0, 0, size, size);
  relief?.();
  const cut = relief && c.getImageData(0, 0, size, size).data;
  let sum = 0;
  for (let i = 0; i < rgb.length; i += 4) sum += (rgb[i] / 255) ** 2.2;
  const level = coloured.has(name) ? 1 : (0.4 / (sum / (size * size))) ** (1 / 2.2);
  for (let i = 0; i < rgb.length; i += 4) {
    const value = rgb[i] * 0.3 + rgb[i + 1] * 0.59 + rgb[i + 2] * 0.11;
    for (let k = 0; k < 3; k++) rgb[i + k] = Math.min(255, rgb[i + k] * level);
    rgb[i + 3] = cut ? cut[i] : value;
  }
  return rgb;
}
