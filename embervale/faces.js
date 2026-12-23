import { canvasOf } from './gallery.js';
import { bleed } from './brushwork.js';

// Faces come from the title painting and are laid over the sculpted heads in portraits.js. Heads have their
// own space: eyes at height 0, the face looking along +z, about a third of a metre from chin to crown.
const size = [288, 256],
  scale = 780, // Pixels per metre down the face.
  top = 0.115,
  half = 72;
const column = 443.5;
// Where each portrait keeps its features, in pixels of its own column of the painting. `eye` is the height of
// the pupils and `s` metres per pixel. `marks` are the heights of brow, nose, mouth and chin once scaled,
// `eyes` how far the pupils lie to either side and `reach` how far clean skin runs: [y, left, right].
const sitters = [
  {
    x: 230,
    eye: 60,
    s: 0.0033,
    half: [31, 26],
    reach: [
      [38, 9, 13],
      [44, 11, 16],
      [50, 16, 20],
      [60, 26, 23],
      [70, 29, 23],
      [80, 28, 21],
      [90, 27, 20],
      [97, 22, 19],
      [104, 15, 15],
      [109, 8, 9],
    ],
    eyes: [15.5, 12.2],
    marks: [0.02, -0.056, -0.086, -0.16],
  },
  {
    x: 223,
    eye: 72,
    s: 0.0036,
    half: [28, 25],
    reach: [
      [48, 12, 14],
      [56, 16, 17],
      [66, 19, 20],
      [72, 22, 21],
      [80, 25, 22],
      [90, 24, 19],
      [100, 21, 15],
      [108, 14, 11],
      [114, 6, 6],
    ],
    eyes: [14.4, 13],
    marks: [0.031, -0.051, -0.091, -0.156],
    // The corners of a wide mouth, which would stretch into the cheeks.
    mend: [
      [-11.4, 97.4, 2.8],
      [10.4, 97.4, 2.8],
    ],
  },
  {
    x: 233,
    eye: 73,
    s: 0.0033,
    half: [32, 27],
    reach: [
      [52, 15, 18],
      [60, 22, 21],
      [70, 27, 23],
      [80, 28, 25],
      [90, 29, 25],
      [100, 32, 27],
      [112, 31, 26],
      [120, 25, 22],
      [128, 14, 12],
    ],
    eyes: [14.6, 13],
    marks: [0.024, -0.056, -0.092, -0.17],
  },
  {
    x: 249,
    eye: 218,
    s: 0.0032,
    half: [35, 30],
    reach: [
      [206, 21, 20],
      [212, 28, 25],
      [220, 33, 27],
      [230, 34, 29],
      [238, 28, 27],
      [250, 28, 28],
      [262, 24, 24],
      [276, 14, 14],
    ],
    eyes: [16, 14.6],
    marks: [0.021, -0.056, -0.102, -0.16],
    // Stray whiskers to cover with plain skin.
    mend: [
      [-13, 234, 6],
      [8, 227, 5],
      [14, 234, 7],
    ],
  },
];
// Eight people, a man and a woman of each race. `marks` are the heights of brow, nose, mouth and chin, which
// the skulls in portraits.js share. `mix` blends sitters whose features have been lined up: [who, share of
// the upper face, share of the lower]. `skin` is whose complexion they have and its tint, and the rest is
// painted on top.
export const people = [
  {
    marks: [0.02, -0.056, -0.086, -0.16],
    mix: [[0, 1, 1]],
    skin: [0, 1, 1, 1],
    iris: ['#6a4420', 0.0098],
    beard: '#40281a',
    // Where the hair begins, from the middle of the forehead to before the ear.
    roots: ['#3a281c', [[0, 0.078], [0.03, 0.08], [0.056, 0.074], [0.072, 0.054], [0.082, 0.024], [0.09, -0.01]]],
  },
  {
    marks: [0.027, -0.05, -0.086, -0.146],
    mix: [
      [1, 0.84, 0.97],
      [0, 0.16, 0.03],
    ],
    skin: [1, 0.97, 0.95, 0.95],
    iris: ['#4a7fae', 0.0112],
    brow: ['#4a2010', 0.5, 0.0048, 0.004, 0],
    lips: ['#a8423c', 0.3],
    blush: ['#d0603c', 0.2],
    freckles: true,
    fair: 0.7,
    throat: 0.04,
    roots: ['#4a2616', [[0, 0.084], [0.03, 0.084], [0.056, 0.074], [0.072, 0.052], [0.082, 0.022], [0.09, -0.01]]],
  },
  {
    marks: [0.027, -0.058, -0.096, -0.172],
    mix: [
      [1, 0.6, 0.97],
      [0, 0.4, 0.03],
    ],
    skin: [0, 1.06, 1, 0.97],
    iris: ['#8fe0c0', 0.0102],
    brow: ['#80603a', 0.8, 0.0058, 0.006, 0.012],
    lips: ['#8e5c4a', 0.6],
    hollow: 0.14,
    fair: 0.45,
    throat: 0.04,
  },
  {
    marks: [0.031, -0.051, -0.091, -0.156],
    mix: [[1, 1, 1]],
    skin: [1, 1, 1, 1],
    iris: ['#62b85c', 0.0108],
    brow: ['#6e4320', 0.7, 0.0046, 0.006, 0.006],
    blush: ['#e46c58', 0.4],
    lips: ['#bc5a56', 0.45],
    // Full cheeks, and a throat as fair as the face.
    fair: 0.45,
    throat: 0.04,
  },
  {
    marks: [0.024, -0.056, -0.092, -0.17],
    mix: [[2, 1, 1]],
    skin: [2, 0.85, 0.87, 0.6],
    iris: ['#d8581e', 0.0082],
  },
  {
    marks: [0.026, -0.053, -0.092, -0.164],
    mix: [
      [2, 0.6, 0.42],
      [1, 0.4, 0.58],
    ],
    skin: [1, 0.68, 0.93, 0.46],
    iris: ['#e0902c', 0.0104],
    brow: ['#1c1510', 0.6, 0.0062, 0.012, 0],
    lips: ['#5a2f22', 0.55],
    hollow: 0.2,
    war: '#8c1c1a',
  },
  {
    marks: [0.021, -0.056, -0.102, -0.16],
    mix: [[3, 1, 1]],
    skin: [3, 1, 1, 1],
    iris: ['#6d86a6', 0.0092],
  },
  {
    marks: [0.026, -0.05, -0.083, -0.142],
    mix: [
      [3, 0.3, 0],
      [1, 0.7, 1],
    ],
    skin: [1, 1.05, 0.93, 0.88],
    iris: ['#7a4a22', 0.0112],
    brow: ['#8c3312', 0.8, 0.0068, 0.004, 0],
    lips: ['#b0463a', 0.35],
    blush: ['#d8502c', 0.24],
    freckles: true,
    fair: 0.9,
    throat: 0.05,
  },
];
// Paint coordinates for a point on the head, inside its cell. `wide` is how far the head reaches sideways at
// this height and `turn` the angle around it, 0 in front.
export function faceAt(x, y, turn, wide) {
  const a = Math.abs(turn),
    k = Math.min(1, (a < Math.PI / 2 ? Math.abs(x) : wide) / 0.098);
  const past = Math.max(0, (a - 0.95) / (Math.PI - 0.95));
  const u = half * k + half * past;
  return [
    0.5 + (Math.sign(x || turn) * u) / size[0],
    Math.min(0.992, Math.max(0.008, ((top - y) * scale) / size[1])),
  ];
}

const between = (list, y, side) => {
  let i = 0;
  while (i < list.length - 2 && y > list[i + 1][0]) i++;
  const [a, b] = [list[i], list[i + 1]],
    t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])));
  return a[side] + (b[side] - a[side]) * t;
};
const ease = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const zoom = 4,
  frame = [-48, -60, 96, 124];
const enlarged = new Map();
// The sitter's head at four times its painted size, smoothed by the canvas, with plain skin taken from
// forehead and cheek.
function enlarge(who) {
  if (!enlarged.has(who)) {
    const { x, eye, reach } = sitters[who],
      art = [column * who + x + frame[0], eye + frame[1], frame[2], frame[3]];
    const c = canvasOf(
      'heroes',
      [art[0] / 1774, art[1] / 887, art[2] / 1774, art[3] / 887],
      frame[2] * zoom,
      frame[3] * zoom,
    ).getContext('2d', { willReadFrequently: true });
    const { data, width, height } = c.getImageData(0, 0, frame[2] * zoom, frame[3] * zoom);
    const pick = (px, py, k) => {
      const u = Math.min(width - 1, Math.max(0, Math.round((px - frame[0]) * zoom))),
        v = Math.min(height - 1, Math.max(0, Math.round((py - eye - frame[1]) * zoom)));
      return data[(v * width + u) * 4 + k];
    };
    const skin = [0, 1, 2].map((k) => {
      let sum = 0;
      for (let i = -4; i <= 4; i++)
        sum += pick(i * 1.6, reach[0][0] + 5, k) + pick(i < 0 ? -20 + i : 17 + i * 0.6, eye + 12, k);
      return sum / 18;
    });
    enlarged.set(who, { pick, skin });
  }
  return enlarged.get(who);
}
// The same feature on another face: heights run evenly between one pair of marks and the next.
const alike = (y, from, to) => {
  const [a, b] = [from, to].map(([brow, nose, mouth, chin]) => [
    0.13,
    brow,
    0,
    nose,
    mouth,
    chin,
    chin - 0.1,
  ]);
  let i = 0;
  while (i < a.length - 2 && y < a[i + 1]) i++;
  return b[i] + ((y - a[i]) / (a[i + 1] - a[i])) * (b[i + 1] - b[i]);
};
const pupil = 0.0475;
function draw(index) {
  const person = people[index],
    { marks, mix, skin: whose } = person;
  const [base, ...tint] = whose,
    skin = enlarge(base).skin.map((n, k) => n * tint[k]);
  const canvas = document.createElement('canvas');
  canvas.width = size[0] + 2 * bleed;
  canvas.height = size[1] + 2 * bleed;
  const c = canvas.getContext('2d'),
    out = c.createImageData(canvas.width, canvas.height);
  const models = mix.map(([who, high, low]) => ({ ...sitters[who], ...enlarge(who), high, low }));
  for (let j = 0; j < canvas.height; j++) {
    const y = top - (j - bleed) / scale,
      lower = ease(-0.03, marks[1], y);
    const rows = models.map((m) => {
      const first = m.reach[0][0],
        last = m.reach.at(-1)[0],
        py = m.eye - alike(y, marks, m.marks) / m.s;
      return {
        row: Math.min(last - 1, Math.max(first, py)),
        end: ease(last - 2, last + 8, py),
        fade: Math.max(ease(last - 2, last + 8, py), ease(first + 2, first - 10, py) * 0.8),
        dark: ease(last - 4, last + 6, py),
        share: m.high + (m.low - m.high) * lower,
      };
    });
    for (let i = 0; i < canvas.width; i++) {
      const u = i - bleed - size[0] / 2,
        side = u < 0 ? 0 : 1,
        k = Math.abs(u) / half;
      const light = [0, 0, 0];
      let dark = 0;
      models.forEach((m, n) => {
        const { row, fade: end, dark: low, share } = rows[n];
        if (share <= 0) return;
        const limit = between(m.reach, row, side + 1),
          // Pupils meet at one distance from the nose, whoever was painted.
          want = (Math.min(k, 1.2) * 0.098 * m.eyes[side]) / pupil;
        const x = (side ? 1 : -1) * Math.min(want, limit);
        // Past the edge of the painted face the last good colour fades into plain skin.
        const fade = Math.max(
          ease(limit - 6, limit + 6, want),
          ease(1.0, 1.35, k),
          end,
          (person.fair ?? 0) * ease(0.5, 0.84, k) * ease(0, -0.024, y),
        );
        for (let q = 0; q < 3; q++) light[q] += share * ((m.pick(x, row, q) / m.skin[q]) * (1 - fade) + fade);
        dark += share * low;
      });
      const shade = 1 - 0.16 * ease(1.0, 2, k) - (person.throat ?? 0.22) * dark,
        q = (j * canvas.width + i) * 4;
      // A fair face keeps the glow of its skin where the hair and the chin throw their shade.
      const warm = (person.fair ?? 0) * Math.max(0.6 * dark, ease(0.5, 0.9, k) * ease(0, -0.03, y));
      for (let n = 0; n < 3; n++)
        out.data[q + n] = Math.min(255, light[n] * skin[n] * shade * (1 + warm * [0.24, 0.08, 0.02][n]));
      out.data[q + 3] = 255;
    }
  }
  c.putImageData(out, 0, 0);
  makeUp(c, person, models[0], skin);
  return canvas;
}
// Everything a brush adds afterwards, in the head's own metres with y up.
function makeUp(c, { marks, iris, brow, lips, blush, hollow, freckles, mark, war, beard, roots }, model, skin) {
  const [B, N, M, C] = marks;
  const X = (x) => bleed + size[0] / 2 + (x / 0.098) * half,
    Y = (y) => bleed + (top - y) * scale;
  const glow = (x, y, wide, high, color, alpha) => {
    c.save();
    c.translate(X(x), Y(y));
    c.scale(1, high / wide);
    const r = wide * scale,
      g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, color);
    g.addColorStop(0.45, color + 'b0');
    g.addColorStop(1, color + '00');
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.fillRect(-r, -r, 2 * r, 2 * r);
    c.restore();
  };
  // A stroke through three points that swells in the middle.
  const stroke = ([a, b, d], width, color, alpha, blur = 0) => {
    c.save();
    c.globalAlpha = alpha;
    c.fillStyle = color;
    if (blur) c.filter = `blur(${blur}px)`;
    c.beginPath();
    const edge = (k) => [b[0], b[1] + k * width];
    c.moveTo(X(a[0]), Y(a[1]));
    c.quadraticCurveTo(...at(edge(1)), ...at(d));
    c.quadraticCurveTo(...at(edge(-1)), ...at([a[0], a[1] - width * 0.6]));
    c.fill();
    c.restore();
  };
  const at = ([x, y]) => [X(x), Y(y)];
  const hex = (n) => Math.round(Math.min(255, n * 0.94)).toString(16).padStart(2, '0'),
    plain = '#' + skin.map(hex).join('');
  for (const [x, y, r] of model.mend ?? []) {
    const wide = r * model.s * 1.1,
      place = (x / model.eyes[x < 0 ? 0 : 1]) * pupil,
      high = alike((model.eye - y) * model.s, model.marks, marks);
    glow(place, high, wide, wide, plain, 1);
    glow(place, high, wide, wide, plain, 1);
  }
  // The hairline: shade under the hair above it, and single hairs that grow out of the skin.
  if (roots) {
    const [color, line] = roots,
      last = line.length - 1;
    const edge = (t) => {
      const i = Math.min(last - 1, Math.floor(t * last)),
        k = t * last - i;
      return [0, 1].map((n) => line[i][n] + (line[i + 1][n] - line[i][n]) * k);
    };
    for (const s of [-1, 1]) {
      c.save();
      c.fillStyle = color;
      c.filter = 'blur(5px)';
      c.beginPath();
      for (let i = 0; i <= 12; i++) {
        const [x, y] = edge(i / 12);
        c.lineTo(X(s * x), Y(y + 0.008));
      }
      c.lineTo(X(s * 0.2), Y(line[last][1]));
      c.lineTo(X(s * 0.2), 0);
      c.lineTo(X(-s * 0.004), 0);
      c.fill();
      c.restore();
      for (let i = 0; i < 90; i++) {
        const t = (i * 0.618) % 1,
          [x, y] = edge(t),
          low = 0.012 * ((i * 0.377) % 1) ** 2 - 0.004,
          lean = 0.004 + 0.012 * t;
        stroke(
          [[s * x, y - low], [s * (x + lean * 0.4), y + 0.012], [s * (x + lean), y + 0.03]],
          0.0011,
          color,
          0.7,
          0.4,
        );
      }
    }
  }
  for (const s of [-1, 1]) {
    // A short, full beard: from the hair before the ear down along the jaw, around the chin and up beside the
    // mouth. It thins out toward the cheek.
    if (beard) {
      const jaw = (t) => [0.094 * Math.cos(t * 1.5) ** 0.62, (C + 0.01) * t ** 0.72 - 0.004];
      for (let i = 0; i <= 22; i++) {
        const [x, y] = jaw(i / 22);
        glow(s * (x - 0.004), y + 0.004, 0.02, 0.019, beard, 0.5);
      }
      for (const [x, y, r] of [[0.03, 0.002, 0.011], [0.035, -0.018, 0.013], [0.032, -0.034, 0.016]])
        glow(s * x, M + y, r, r * 1.2, beard, 0.5);
      glow(0, M - 0.028, 0.013, 0.01, beard, 0.4);
      for (let i = 0; i < 230; i++) {
        const [x, y] = jaw(((i * 0.618) % 1) ** 0.8),
          deep = 0.034 * ((i * 0.377) % 1) ** 1.5,
          [bx, by] = [s * x * (1 - deep * 5), y + deep * 0.75],
          hair = [[bx, by], [bx - s * 0.001, by - 0.006], [bx - s * 0.003, by - 0.014]];
        stroke(hair, 0.0015, beard, 0.62, 0.35);
      }
    }
    if (blush) glow(s * 0.056, N * 0.62, 0.032, 0.024, blush[0], blush[1]);
    // Hollows under high cheekbones.
    if (hollow) glow(s * 0.066, (N + M) / 2, 0.03, 0.022, '#3a1a14', hollow);
    if (freckles)
      for (let i = 0; i < 11; i++)
        glow(
          s * (0.018 + 0.05 * ((i * 0.755) % 1) ** 1.3),
          N * (0.3 + 0.55 * ((i * 0.57) % 1)),
          0.0014 + 0.0011 * ((i * 0.43) % 1),
          0.0014 + 0.0009 * ((i * 0.43) % 1),
          '#7a3418',
          0.5,
        );
    if (war) {
      // Two smears of paint under each eye.
      stroke([[s * 0.03, -0.022], [s * 0.052, -0.032], [s * 0.082, -0.024]], 0.007, war, 0.8, 0.6);
      stroke([[s * 0.036, -0.036], [s * 0.056, -0.046], [s * 0.082, -0.04]], 0.006, war, 0.7, 0.6);
    }
    // Leaf shaped marks sweep from the eye to the temple.
    if (mark) {
      stroke([[s * 0.066, -0.006], [s * 0.078, 0.01], [s * 0.094, 0.034]], 0.0045, mark, 0.55, 0.8);
      stroke([[s * 0.07, -0.018], [s * 0.084, -0.008], [s * 0.098, 0.012]], 0.004, mark, 0.5, 0.8);
      stroke([[s * 0.069, -0.03], [s * 0.081, -0.026], [s * 0.094, -0.012]], 0.0035, mark, 0.42, 0.8);
    }
    if (brow) {
      const [color, alpha, width, rise, sweep] = brow;
      const line = [
        [s * 0.017, B - 0.004],
        [s * 0.046, B + 0.0035 + rise * 0.6],
        [s * (0.072 + sweep * 0.6), B - 0.004 + rise],
      ];
      stroke(line, width * 1.5, color, alpha * 0.5, 2);
      stroke(line, width, color, alpha, 0.6);
    }
    // Crisp irises, pupils and lights, which the painting only hints at.
    const [color, r] = iris,
      R = r * scale * 0.94,
      ex = X(s * pupil),
      ey = Y(0);
    c.save();
    c.beginPath();
    // A lid with its corner tilted up.
    c.ellipse(ex, ey, R * 1.9, R * 0.8, -s * 0.08, 0, 7);
    c.clip();
    c.globalAlpha = 0.88;
    const g = c.createRadialGradient(ex, ey + R * 0.35, R * 0.15, ex, ey - R * 0.12, R);
    g.addColorStop(0, '#fff2c8');
    g.addColorStop(0.4, color);
    g.addColorStop(0.8, color);
    g.addColorStop(1, '#0f080a');
    c.fillStyle = g;
    c.beginPath();
    c.arc(ex, ey - R * 0.12, R, 0, 7);
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = '#0b0608';
    c.beginPath();
    c.arc(ex, ey - R * 0.12, R * 0.42, 0, 7);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(ex - R * 0.34, ey - R * 0.4, R * 0.2, 0, 7);
    c.fill();
    c.restore();
    // The upper lashes keep an eye readable from across a field.
    const wide = (R * 1.75) / scale;
    stroke(
      [
        [s * (pupil - wide), -0.002],
        [s * pupil, (R * 1.02) / scale + 0.0022],
        [s * (pupil + wide * 1.12), 0.0015],
      ],
      0.0021,
      '#170b0a',
      0.85,
      0.5,
    );
  }
  if (lips) {
    const [color, alpha] = lips,
      wide = 0.021;
    for (const [y, high] of [
      [M + 0.0045, 0.0055],
      [M - 0.0065, 0.0075],
    ])
      stroke([[-wide, M], [0, y], [wide, M]], high, color, alpha, 1.2);
    stroke(
      [[-wide * 1.05, M + 0.001], [0, M - 0.001], [wide * 1.05, M + 0.001]],
      0.0014,
      '#2a0d0c',
      0.7,
      0.6,
    );
    glow(0, M - 0.0075, 0.008, 0.0035, '#ffe0d0', 0.3);
    glow(0, (M + C) / 2 - 0.004, 0.016, 0.006, '#3a1a14', 0.22);
  }
}
export const faces = Object.fromEntries(people.map((_, i) => ['face-' + i, { size, draw: () => draw(i) }]));
