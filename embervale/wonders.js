// The giants of the lands as small drawings for the map, one for each plan of works/giants.js. (0, 0) is the
// middle of the foot, y grows downwards, and a giant is about one unit high.
import { sepia } from './tables/sepia.js';
import { rgba, blend, path, INK } from './glyphs.js';

const { sin, cos, PI } = Math;
// A shape with a wash that is lit from the left.
function wash(g, points, colour, depth = 0.45) {
  path(g, points, true);
  const xs = points.map((p) => p[0]),
    f = g.createLinearGradient(Math.min(...xs), 0, Math.max(...xs), 0);
  f.addColorStop(0, rgba(blend(colour, sepia.sun, 0.55)));
  f.addColorStop(0.5, rgba(colour));
  f.addColorStop(1, rgba(blend(colour, sepia.dark, depth)));
  g.fillStyle = f;
  g.fill();
  g.stroke();
}
const line = (g, points) => (path(g, points), g.stroke());
const bent = (n, fn) => Array.from({ length: n + 1 }, (_, k) => fn(k / n));
function shine(g, x, y, r, colour) {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, rgba(colour, 0.95));
  f.addColorStop(1, rgba(colour, 0));
  g.fillStyle = f;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}
// The ground it stands on, so that it does not float.
function foot(g, w = 0.4) {
  g.fillStyle = rgba(sepia.dark, 0.28);
  g.beginPath();
  g.ellipse(0.04, 0.01, w, w * 0.2, 0, 0, 7);
  g.fill();
}

const plans = {
  sweep(g) {
    foot(g);
    wash(g, [[-0.2, 0], [-0.13, -0.56], [0.13, -0.56], [0.2, 0]], sepia.cream);
    wash(g, [[-0.16, -0.54], [0, -0.76], [0.16, -0.54]], sepia.wine);
    line(g, [[-0.19, -0.2], [0.19, -0.2]]);
    g.save();
    g.translate(0, -0.56);
    for (const [turn, whole] of [[-0.5, 1], [1.07, 0.35], [2.64, 0.6], [4.21, 0.3]]) {
      g.save();
      g.rotate(turn);
      line(g, [[0, 0], [0, -0.52 * whole]]);
      if (whole > 0.5)
        wash(g, [[0, -0.1], [0.12, -0.12], [0.12, -0.5 * whole], [0, -0.52 * whole]], sepia.sail[1], 0.2);
      g.restore();
    }
    g.restore();
  },
  candle(g) {
    foot(g, 0.42);
    shine(g, 0, -0.95, 0.42, sepia.glow);
    wash(g, [[-0.36, 0], [-0.3, -0.1], [0.3, -0.1], [0.36, 0]], sepia.stone);
    wash(g, [[-0.17, -0.08], [-0.15, -0.72], [-0.09, -0.78], [0.1, -0.76], [0.15, -0.7],
      [0.17, -0.08]], sepia.halo);
    // What has run down it.
    for (const [x, y] of [[-0.14, -0.4], [-0.06, -0.55], [0.09, -0.34]]) line(g, [[x, -0.72], [x + 0.01, y]]);
    wash(g, bent(10, (t) => [0.085 * sin(t * 2 * PI) * (1 - 0.35 * cos(t * 2 * PI)),
      -0.9 + 0.13 * cos(t * 2 * PI)]),
      sepia.lava[1], 0.2);
  },
  elder(g, leaf) {
    foot(g, 0.5);
    wash(g, [[-0.22, 0], [-0.08, -0.12], [-0.09, -0.4], [-0.28, -0.6], [0, -0.52],
      [0.26, -0.62], [0.09, -0.4],
      [0.09, -0.12], [0.24, 0], [0.04, -0.04]], sepia.wood);
    for (const [x, y, r] of [[-0.34, -0.62, 0.2], [0.34, -0.62, 0.2], [-0.16, -0.76, 0.24],
      [0.18, -0.78, 0.23],
      [0, -0.62, 0.2]])
      wash(g, bent(14, (t) => [x + r * cos(t * 2 * PI) * (1 + 0.07 * cos(t * 44)),
        y + r * 0.8 * sin(t * 2 * PI) * (1 + 0.07 * cos(t * 44))]), leaf, 0.35);
    for (const [x, y] of [[-0.3, -0.52], [0.02, -0.52], [0.28, -0.54]]) shine(g, x, y, 0.09, sepia.glow);
  },
  king(g) {
    foot(g, 0.34);
    wash(g, [[-0.26, 0], [-0.24, -0.1], [0.24, -0.1], [0.26, 0]], sepia.stone);
    wash(g, [[-0.2, -0.1], [-0.19, -0.52], [-0.24, -0.66], [-0.1, -0.74], [0.1, -0.74], [0.24, -0.66],
      [0.19, -0.52],
      [0.2, -0.1]], sepia.stone);
    wash(g, bent(10, (t) => [0.085 * cos(t * 2 * PI), -0.82 + 0.1 * sin(t * 2 * PI)]), sepia.stone);
    wash(g, [[-0.09, -0.88], [-0.11, -1.02], [-0.045, -0.95], [0, -1.05], [0.045, -0.95], [0.11, -1.02],
      [0.09, -0.88]],
      sepia.brass);
    // The sword on which he leans.
    wash(g, [[-0.028, -0.52], [-0.028, -0.16], [0, -0.09], [0.028, -0.16], [0.028, -0.52]], sepia.silver);
    line(g, [[-0.1, -0.52], [0.1, -0.52]]);
    line(g, [[0, -0.52], [0, -0.6]]);
  },
  ring(g) {
    foot(g, 0.36);
    const round = (r, a, b) => bent(22, (t) => [r * cos(a + (b - a) * t), -0.5 + r * sin(a + (b - a) * t)]),
      [a, b] = [-0.75, 4.9];
    wash(g, [...round(0.48, a, b), ...round(0.33, a, b).reverse()], sepia.stone);
    for (let k = 0; k < 11; k++) {
      const t = a + ((k + 0.5) * (b - a)) / 11;
      line(g, [[0.33 * cos(t), -0.5 + 0.33 * sin(t)], [0.48 * cos(t), -0.5 + 0.48 * sin(t)]]);
    }
    wash(g, [[0.46, 0], [0.44, -0.12], [0.58, -0.16], [0.64, 0]], sepia.stone);
  },
  span(g) {
    foot(g, 0.6);
    wash(g, [[-0.6, 0], [-0.5, -0.5], [-0.2, -0.74], [0.14, -0.6], [0.24, 0], [0.1, 0], [0.02, -0.38],
      [-0.16, -0.5],
      [-0.33, -0.32], [-0.4, 0]], sepia.hull[0]);
    wash(g, [[0.02, 0], [0.14, -0.4], [0.36, -0.52], [0.56, -0.36], [0.62, 0], [0.48, 0],
      [0.42, -0.24], [0.3, -0.3],
      [0.18, 0]], sepia.hull[0]);
    line(g, [[-0.5, -0.3], [-0.37, -0.28]]);
    line(g, [[-0.46, -0.48], [-0.2, -0.62], [0.1, -0.5]]);
    wash(g, [[-0.26, -0.72], [-0.26, -0.82], [-0.19, -0.9], [-0.12, -0.82], [-0.12, -0.7]], sepia.wine);
  },
  ribs(g) {
    foot(g, 0.62);
    g.save();
    g.lineCap = 'round';
    const w = g.lineWidth;
    // Ink first and bone over it.
    for (const [wide, tint] of [[0.085, INK], [0.052, rgba(sepia.bone)]]) {
      g.strokeStyle = tint;
      g.lineWidth = wide;
      line(g, bent(12, (t) => [-0.62 + 1.12 * t, -0.42 - 0.28 * sin(t * PI) + 0.1 * t]));
      for (const [x, y, h] of [[-0.36, -0.52, 0.5], [-0.18, -0.62, 0.62], [0, -0.66, 0.66],
        [0.18, -0.62, 0.62]]) {
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 0.2, y + 0.12, x + 0.06, y + h);
        g.stroke();
      }
    }
    g.restore();
    g.lineWidth = w;
    wash(g, [[0.4, -0.46], [0.56, -0.56], [0.74, -0.4], [0.84, -0.18], [0.62, -0.22],
      [0.46, -0.28]], sepia.bone);
    shine(g, 0.6, -0.4, 0.09, sepia.lava[1]);
  },
  viaduct(g) {
    foot(g, 0.62);
    wash(g, [[-0.62, 0], [-0.62, -0.62], [0.4, -0.62], [0.46, -0.5], [0.36, -0.46], [0.34, 0],
      [0.22, 0], [0.22, -0.3],
      ...bent(8, (t) => [0.07 + 0.15 * cos(t * PI), -0.3 - 0.16 * sin(t * PI)]), [-0.08, 0],
        [-0.2, 0], [-0.2, -0.3],
      ...bent(8, (t) => [-0.35 + 0.15 * cos(t * PI), -0.3 - 0.16 * sin(t * PI)]), [-0.5, 0]], sepia.stone);
    line(g, [[-0.62, -0.54], [0.4, -0.54]]);
    g.strokeStyle = rgba(sepia.river);
    line(g, [[0.46, -0.56], [0.54, -0.4], [0.57, 0]]);
    g.strokeStyle = INK;
    wash(g, [[0.12, -0.62], [0.12, -0.82], [0.22, -1.02], [0.32, -0.82], [0.32, -0.62]], sepia.slate);
  },
  spire(g) {
    foot(g, 0.4);
    shine(g, 0.06, -0.6, 0.5, sepia.crystal);
    wash(g, [[-0.16, 0], [0.02, -0.7], [0.18, -1.06], [0.2, -0.66], [0.14, 0]], sepia.crystal);
    line(g, [[0.18, -1.06], [0.04, 0]]);
    wash(g, [[-0.34, 0], [-0.32, -0.26], [-0.26, -0.36], [-0.22, 0]], sepia.crystal);
    wash(g, [[0.24, 0], [0.32, -0.3], [0.38, -0.2], [0.36, 0]], sepia.crystal);
    g.save();
    g.strokeStyle = rgba(sepia.silver);
    g.lineWidth *= 2;
    for (const [a, b] of [[-0.5, 1.3], [1.8, 3.4]]) {
      g.beginPath();
      g.ellipse(0.08, -0.56, 0.42, 0.14, -0.2, a, b);
      g.stroke();
    }
    g.restore();
  },
  wave(g) {
    wash(g, [[-0.66, 0], [-0.4, -0.34], [-0.12, -0.78], [0.2, -0.96], [0.5, -0.86], [0.62, -0.62],
      [0.42, -0.72],
      [0.24, -0.62], [0.2, -0.36], [0.34, 0]], sepia.ice);
    for (const [a, b] of [[-0.3, 0.05], [-0.1, 0.14]]) line(g,
      bent(6, (t) => [a + 0.42 * t, -0.08 - (0.62 + b) * t ** 0.7]));
    wash(g, [[0.5, -0.86], [0.55, -0.6], [0.6, -0.64], [0.64, -0.46], [0.66, -0.64]], sepia.snow);
    g.strokeStyle = rgba(sepia.swell, 0.75);
    line(g, [[-0.7, 0.06], [-0.4, 0.03], [-0.1, 0.07], [0.2, 0.03], [0.5, 0.06]]);
    g.strokeStyle = INK;
  },
  bell(g) {
    g.save();
    g.rotate(0.12);
    wash(g, [[-0.18, 0.02], [-0.16, -0.62], [0.16, -0.62], [0.18, 0.02]], sepia.stone);
    wash(g, [[-0.21, -0.6], [0, -0.98], [0.21, -0.6]], sepia.bronze);
    g.fillStyle = rgba(sepia.night, 0.8);
    g.beginPath();
    g.moveTo(-0.1, -0.24);
    g.lineTo(-0.1, -0.46);
    g.arc(0, -0.46, 0.1, PI, 0);
    g.lineTo(0.1, -0.24);
    g.fill();
    wash(g, [[-0.07, -0.28], [-0.045, -0.44], [0.045, -0.44], [0.07, -0.28]], sepia.brass);
    g.restore();
    g.strokeStyle = rgba(sepia.swell, 0.85);
    for (const y of [0, 0.07]) line(g, bent(10, (t) => [-0.44 + 0.88 * t, y + 0.02 * sin(t * 19)]));
    g.strokeStyle = INK;
  },
};
// (x, y) is the middle of its foot, `s` its height, `leaf` the colour of its woods. What a hero has only
// heard of is drawn faintly.
export function wonder(g, plan, x, y, s, leaf, heard = false) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.lineJoin = g.lineCap = 'round';
  g.strokeStyle = INK;
  g.lineWidth = Math.max(0.022, 1 / s);
  if (heard) g.globalAlpha *= 0.4;
  plans[plan]?.(g, leaf);
  g.restore();
}
