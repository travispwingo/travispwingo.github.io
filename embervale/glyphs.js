// The small drawings on a parchment map: mountains, hills, trees, towns, a ship, a compass. Each is drawn in
// sepia ink with a wash of colour, light from the upper left, and every one a little different.
import { sepia } from './tables/sepia.js';

export const rgba = (n, a = 1) => `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
export const blend = (a, b, t) => {
  const c = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t);
  return (c(16) << 16) | (c(8) << 8) | c(0);
};
export const INK = rgba(sepia.ink);
// A small stream of chance for one drawing.
export const dice = (seed) => {
  let n = seed >>> 0 || 1;
  return () => {
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    return (n >>> 0) / 4294967296;
  };
};
export const path = (g, points, close) => {
  g.beginPath();
  points.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
  if (close) g.closePath();
};
// A line drawn by hand: from a to b in small uneven steps.
function ragged(r, ax, ay, bx, by, n, off) {
  const out = [];
  for (let k = 0; k <= n; k++) {
    const t = k / n,
      w = k && k < n ? off : 0;
    out.push([ax + (bx - ax) * t + (r() - 0.5) * w, ay + (by - ay) * t + (r() - 0.5) * w]);
  }
  return out;
}

// A peak with a lit and a dark side. (x, y) is the middle of its foot, `s` its height.
export function mountain(g, x, y, s, colour, snow, seed) {
  const r = dice(seed),
    w = s * (0.72 + r() * 0.2),
    lean = (r() - 0.5) * s * 0.22,
    top = [x + lean, y - s],
    knee = [x + lean * 0.3 + s * (0.04 + 0.1 * r()), y - s * (0.42 + 0.1 * r())],
    foot = [x + s * (0.02 + 0.16 * r()), y + s * 0.06],
    left = ragged(r, x - w, y, top[0], top[1], 7, s * 0.1),
    right = ragged(r, top[0], top[1], x + w, y, 7, s * 0.1),
    ridge = [...ragged(r, top[0], top[1], knee[0], knee[1], 3, s * 0.09),
      ...ragged(r, knee[0], knee[1], foot[0], foot[1], 3, s * 0.08).slice(1)];
  // Colour runs out towards the foot, so that mountains stand in one another's mist.
  const wash = (near, far) => {
    const f = g.createLinearGradient(0, y - s, 0, y + s * 0.06);
    f.addColorStop(0, near);
    f.addColorStop(0.72, far);
    f.addColorStop(1, far.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = f;
    g.fill();
  };
  path(g, [...left, ...right.slice(1), [x, y + s * 0.07]], true);
  wash(rgba(blend(colour, sepia.sun, 0.62)), rgba(blend(colour, sepia.sun, 0.35), 0.96));
  path(g, [...ridge, [x + w, y], ...[...right].reverse()], true);
  wash(rgba(blend(colour, sepia.dark, 0.52)), rgba(blend(colour, sepia.dark, 0.3), 0.8));
  if (snow > 0) {
    const d = snow * 0.52,
      on = (line, t) => {
        const k = t * (line.length - 1),
          i = Math.min(line.length - 2, Math.floor(k));
        return [line[i][0] + (line[i + 1][0] - line[i][0]) * (k - i),
          line[i][1] + (line[i + 1][1] - line[i][1]) * (k - i)];
      },
      a = on(left, 1 - d),
      b = on(right, d),
      hem = [a];
    for (let k = 1; k < 8; k++)
      hem.push([a[0] + ((b[0] - a[0]) * k) / 8,
        (a[1] + b[1]) / 2 + (k % 2 ? s * 0.1 : -s * 0.05) + (r() - 0.5) * s * 0.05]);
    hem.push(b);
    path(g, [...hem, ...right.filter((p) => p[1] < b[1]).reverse(),
      ...left.filter((p) => p[1] < a[1]).reverse()], true);
    g.fillStyle = rgba(sepia.snow, 0.95);
    g.fill();
    g.save();
    g.clip();
    path(g, [...ridge, [x + w, y], ...[...right].reverse()], true);
    g.fillStyle = rgba(sepia.chill, 0.55);
    g.fill();
    g.restore();
  }
  g.strokeStyle = INK;
  g.lineJoin = g.lineCap = 'round';
  g.lineWidth = Math.max(0.9, s * 0.028);
  path(g, left);
  g.stroke();
  g.lineWidth = Math.max(1.2, s * 0.04);
  path(g, right);
  g.stroke();
  g.lineWidth = Math.max(0.6, s * 0.018);
  path(g, ridge);
  g.stroke();
  // Strokes that run down the dark side.
  g.globalAlpha = 0.6;
  for (let k = 1; k < 7; k++) {
    const p = right[Math.min(6, k)],
      q = ridge[Math.min(ridge.length - 1, k)],
      t = 0.25 + 0.5 * r(),
      a = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(a[0] + s * 0.07, a[1] + s * (0.1 + 0.12 * r()));
    g.stroke();
  }
  g.globalAlpha = 1;
}
export function hill(g, x, y, s, colour, seed) {
  const r = dice(seed),
    w = s * (1.05 + r() * 0.4);
  g.beginPath();
  g.moveTo(x - w, y);
  g.bezierCurveTo(x - w * 0.55, y - s * 0.95, x + w * 0.35, y - s * (0.95 + 0.2 * r()), x + w, y);
  const f = g.createLinearGradient(x - w, y - s, x + w, y);
  f.addColorStop(0, rgba(blend(colour, sepia.sun, 0.55), 0.95));
  f.addColorStop(0.55, rgba(colour, 0.75));
  f.addColorStop(1, rgba(blend(colour, sepia.dark, 0.4), 0.7));
  g.fillStyle = f;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = Math.max(0.8, s * 0.05);
  g.stroke();
  g.lineWidth *= 0.6;
  g.globalAlpha = 0.5;
  for (let k = 0; k < 3; k++) {
    const a = x + w * (0.3 + 0.17 * k);
    g.beginPath();
    g.moveTo(a, y - s * (0.5 - 0.14 * k));
    g.lineTo(a + s * 0.1, y - s * (0.24 - 0.07 * k));
    g.stroke();
  }
  g.globalAlpha = 1;
}
// A table hill with two bands in its wall.
export function mesa(g, x, y, s, colour, seed) {
  const r = dice(seed),
    w = s * (0.8 + r() * 0.4),
    t = w * (0.62 + r() * 0.15),
    h = s * (0.62 + r() * 0.2);
  path(g, [[x - w, y], [x - t - s * 0.06, y - h * 0.55], [x - t, y - h], [x + t * 0.8, y - h * 1.04],
    [x + t, y - h * 0.5], [x + w, y]], true);
  const f = g.createLinearGradient(x - w, 0, x + w, 0);
  f.addColorStop(0, rgba(blend(colour, sepia.sun, 0.5)));
  f.addColorStop(0.5, rgba(colour));
  f.addColorStop(1, rgba(blend(colour, sepia.dark, 0.5)));
  g.fillStyle = f;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = Math.max(0.9, s * 0.045);
  g.stroke();
  g.lineWidth *= 0.7;
  g.globalAlpha = 0.65;
  for (const k of [0.36, 0.7]) {
    path(g, ragged(r, x - t - s * 0.05 * (1 - k), y - h * k, x + t * 0.95, y - h * k * 0.98, 5, s * 0.05));
    g.stroke();
  }
  g.globalAlpha = 1;
}
export function pillar(g, x, y, s, colour, seed) {
  const r = dice(seed);
  for (const [dx, k] of [[-0.3, 0.62], [0.32, 0.72], [0, 1]]) {
    const w = s * (0.13 + 0.05 * r()),
      h = s * k * (0.85 + 0.25 * r()),
      a = x + dx * s;
    path(g, [[a - w * 1.25, y], [a - w * 0.8, y - h * 0.5], [a - w, y - h], [a + w * 0.7, y - h * 1.05],
      [a + w * 0.9, y - h * 0.45], [a + w * 1.4, y]], true);
    const f = g.createLinearGradient(a - w, 0, a + w, 0);
    f.addColorStop(0, rgba(blend(colour, sepia.sun, 0.6)));
    f.addColorStop(1, rgba(blend(colour, sepia.dark, 0.45)));
    g.fillStyle = f;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = Math.max(0.8, s * 0.035);
    g.stroke();
  }
}
export function volcano(g, x, y, s, colour, seed) {
  const r = dice(seed),
    w = s * 0.82,
    t = s * 0.2;
  // Smoke first, behind the rim.
  for (let k = 0; k < 6; k++) {
    g.beginPath();
    g.arc(x + s * (0.02 + 0.07 * k), y - s * (0.92 + 0.11 * k), s * (0.09 + 0.024 * k), 0, 7);
    g.fillStyle = rgba(sepia.smoke, 0.4 - 0.05 * k);
    g.fill();
  }
  const left = ragged(r, x - w, y, x - t, y - s * 0.86, 6, s * 0.05),
    right = ragged(r, x + t, y - s * 0.86, x + w, y, 6, s * 0.05);
  path(g, [...left, [x - t * 0.4, y - s * 0.78], [x + t * 0.3, y - s * 0.8], ...right], true);
  const f = g.createLinearGradient(x - w, 0, x + w, 0);
  f.addColorStop(0, rgba(blend(colour, sepia.sun, 0.4)));
  f.addColorStop(0.5, rgba(colour));
  f.addColorStop(1, rgba(blend(colour, sepia.night, 0.6)));
  g.fillStyle = f;
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = Math.max(1, s * 0.035);
  g.stroke();
  // Furrows down its sides, and two streams of fire.
  g.lineWidth = Math.max(0.6, s * 0.016);
  g.globalAlpha = 0.55;
  for (let k = 0; k < 9; k++) {
    const a = -1 + (k + 0.5) / 4.5;
    path(g, ragged(r, x + a * t * 1.1, y - s * 0.7, x + a * w * (0.6 + 0.2 * r()), y - s * (0.1 + 0.15 * r()),
      4, s * 0.04));
    g.stroke();
  }
  g.globalAlpha = 1;
  for (const [a, b, c, d] of [[0, 0.16, 0.18, 0.055], [-0.1, -0.3, 0.42, 0.035]])
    for (const [colour, k] of [[sepia.lava[0], 1], [sepia.lava[1], 0.42]]) {
      const q = dice(seed + 5);
      g.strokeStyle = rgba(colour);
      g.lineWidth = Math.max(1, s * d * k);
      path(g, ragged(q, x + a * s, y - s * 0.78, x + b * s, y - s * c, 5, s * 0.1));
      g.stroke();
    }
}
// Trees: round, pointed, drooping, bare or in blossom.
export function tree(g, x, y, s, colour, shape, seed) {
  const r = dice(seed);
  g.strokeStyle = INK;
  g.lineWidth = Math.max(0.6, s * 0.07);
  if (shape === 'pine') {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y - s * 0.2);
    g.stroke();
    const w = s * (0.3 + 0.07 * r());
    path(g, [[x - w, y - s * 0.14], [x - w * 0.42, y - s * 0.52], [x - w * 0.62, y - s * 0.5],
      [x, y - s * 1.1], [x + w * 0.62, y - s * 0.5], [x + w * 0.42, y - s * 0.52], [x + w, y - s * 0.14]],
      true);
    const f = g.createLinearGradient(x - w, 0, x + w, 0);
    f.addColorStop(0, rgba(blend(colour, sepia.sun, 0.3)));
    f.addColorStop(0.55, rgba(colour));
    f.addColorStop(1, rgba(blend(colour, sepia.night, 0.45)));
    g.fillStyle = f;
    g.fill();
    g.lineWidth = Math.max(0.5, s * 0.05);
    g.stroke();
    return;
  }
  if (shape === 'bare') {
    for (const [a, b, c] of [[0, 0, 1], [-0.3, 0.45, 0.85], [0.32, 0.4, 0.9], [-0.15, 0.7, 1.05]]) {
      g.beginPath();
      g.moveTo(x, y - s * b * 0.6);
      g.quadraticCurveTo(x + a * s * 0.4, y - s * (b + c) * 0.4, x + a * s, y - s * c);
      g.stroke();
    }
    return;
  }
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, y - s * 0.35);
  g.stroke();
  const w = s * (0.36 + 0.08 * r()),
    c = y - s * 0.62;
  g.beginPath();
  g.ellipse(x, c, w, s * 0.4, 0, 0, 7);
  const f = g.createRadialGradient(x - w * 0.4, c - s * 0.2, s * 0.05, x, c, s * 0.52);
  f.addColorStop(0, rgba(blend(colour, sepia.sun, 0.5)));
  f.addColorStop(0.55, rgba(colour));
  f.addColorStop(1, rgba(blend(colour, sepia.night, 0.42)));
  g.fillStyle = f;
  g.fill();
  g.lineWidth = Math.max(0.5, s * 0.05);
  g.beginPath();
  g.ellipse(x, c, w, s * 0.4, 0, -0.9, 2.6);
  g.stroke();
}
export function tuft(g, x, y, s, colour, reeds) {
  g.strokeStyle = rgba(blend(colour, sepia.night, 0.45), 0.85);
  g.lineWidth = Math.max(0.6, s * 0.07);
  for (let k = -2; k <= 2; k++) {
    g.beginPath();
    g.moveTo(x + k * s * 0.13, y);
    g.quadraticCurveTo(x + k * s * 0.16, y - s * 0.4, x + k * s * (reeds ? 0.2 : 0.34),
      y - s * (reeds ? 0.95 - 0.1 * Math.abs(k) : 0.55));
    g.stroke();
  }
  if (!reeds) return;
  g.strokeStyle = rgba(sepia.swell, 0.7);
  for (const [a, b] of [[-0.6, 0.1], [0.2, 0.2]]) {
    g.beginPath();
    g.moveTo(x + a * s, y + b * s);
    g.lineTo(x + (a + 0.6) * s, y + b * s);
    g.stroke();
  }
}

/* Towns */

const roof = (g, x, y, w, h, colour) => {
  g.fillStyle = rgba(sepia.cream);
  g.fillRect(x - w / 2, y - h * 0.55, w, h * 0.55);
  g.strokeRect(x - w / 2, y - h * 0.55, w, h * 0.55);
  path(g, [[x - w * 0.66, y - h * 0.5], [x, y - h * 1.15], [x + w * 0.66, y - h * 0.5]], true);
  g.fillStyle = colour;
  g.fill();
  g.stroke();
};
export function village(g, x, y, s, colour) {
  g.strokeStyle = INK;
  g.lineJoin = 'round';
  g.lineWidth = Math.max(0.9, s * 0.05);
  roof(g, x - s * 0.5, y - s * 0.08, s * 0.46, s * 0.5, colour);
  roof(g, x + s * 0.5, y - s * 0.04, s * 0.42, s * 0.46, colour);
  // The church between them.
  g.fillStyle = rgba(sepia.cream);
  g.fillRect(x - s * 0.13, y - s * 0.72, s * 0.26, s * 0.78);
  g.strokeRect(x - s * 0.13, y - s * 0.72, s * 0.26, s * 0.78);
  path(g, [[x - s * 0.2, y - s * 0.7], [x, y - s * 1.35], [x + s * 0.2, y - s * 0.7]], true);
  g.fillStyle = colour;
  g.fill();
  g.stroke();
  roof(g, x + s * 0.02, y + s * 0.2, s * 0.56, s * 0.5, colour);
}
export function castle(g, x, y, s, colour) {
  g.strokeStyle = INK;
  g.lineJoin = 'round';
  g.lineWidth = Math.max(1.1, s * 0.035);
  const tower = (dx, w, h, tip) => {
    const f = g.createLinearGradient(x + dx - w, 0, x + dx + w, 0);
    f.addColorStop(0, rgba(sepia.halo));
    f.addColorStop(1, rgba(sepia.scale[0]));
    g.fillStyle = f;
    g.fillRect(x + dx - w / 2, y - h, w, h);
    g.strokeRect(x + dx - w / 2, y - h, w, h);
    path(g, [[x + dx - w * 0.72, y - h], [x + dx, y - h - tip], [x + dx + w * 0.72, y - h]], true);
    g.fillStyle = colour;
    g.fill();
    g.stroke();
  };
  tower(0, s * 0.3, s * 1.0, s * 0.52);
  tower(-s * 0.3, s * 0.22, s * 0.74, s * 0.4);
  tower(s * 0.3, s * 0.22, s * 0.74, s * 0.4);
  g.fillStyle = rgba(sepia.cream);
  g.beginPath();
  g.moveTo(x - s * 0.62, y);
  for (let k = 0; k <= 8; k++) {
    const a = x - s * 0.62 + (s * 1.24 * k) / 8.5;
    g.lineTo(a, y - s * (k % 2 ? 0.32 : 0.42));
    g.lineTo(a + (s * 1.24) / 8.5, y - s * (k % 2 ? 0.32 : 0.42));
  }
  g.lineTo(x + s * 0.62, y);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = INK;
  g.beginPath();
  g.moveTo(x - s * 0.1, y);
  g.lineTo(x - s * 0.1, y - s * 0.14);
  g.arc(x, y - s * 0.14, s * 0.1, Math.PI, 0);
  g.lineTo(x + s * 0.1, y);
  g.fill();
  tower(-s * 0.58, s * 0.2, s * 0.56, s * 0.34);
  tower(s * 0.58, s * 0.2, s * 0.56, s * 0.34);
  // A banner on the highest tower.
  g.beginPath();
  g.moveTo(x, y - s * 1.5);
  g.lineTo(x, y - s * 1.8);
  g.stroke();
  path(g, [[x, y - s * 1.8], [x + s * 0.34, y - s * 1.72], [x + s * 0.22, y - s * 1.66],
    [x + s * 0.34, y - s * 1.58], [x, y - s * 1.56]], true);
  g.fillStyle = colour;
  g.fill();
  g.stroke();
}

/* What lies outside the villages: `s` is half as wide as the drawing */

const tent = (g, x, y, s) => {
  path(g, [[x - s, y], [x, y - s * 1.35], [x + s, y]], true);
  g.fillStyle = rgba(sepia.wine);
  g.fill();
  g.stroke();
  path(g, [[x - s * 0.3, y], [x, y - s * 1.35], [x + s * 0.3, y]], true);
  g.fillStyle = rgba(sepia.dark);
  g.fill();
};
const tower = (g, x, y, foot, top, h) => {
  path(g, [[x - foot, y], [x - top, y - h], [x + top, y - h], [x + foot, y]], true);
  g.fillStyle = rgba(sepia.cream);
  g.fill();
  g.stroke();
};
const signs = {
  outpost: (g, x, y, s) => tent(g, x, y + s * 0.6, s * 0.85),
  camp(g, x, y, s) {
    tent(g, x + s * 0.55, y + s * 0.3, s * 0.62);
    tent(g, x - s * 0.3, y + s * 0.65, s * 0.8);
  },
  // A row of sharpened logs with a gate in it, and a flag above.
  stronghold(g, x, y, s) {
    path(g, [[x, y - s * 0.4], [x, y - s * 1.35], [x + s * 0.8, y - s * 1.1], [x, y - s * 0.85]]);
    g.fillStyle = rgba(sepia.wine);
    g.fill();
    g.stroke();
    g.fillStyle = rgba(sepia.wood);
    for (const a of [-1, -0.62, 0.24, 0.62]) {
      const l = x + a * s,
        r = l + s * 0.38;
      path(g, [[l, y + s * 0.7], [l, y - s * 0.3], [(l + r) / 2, y - s * 0.65], [r, y - s * 0.3],
        [r, y + s * 0.7]], true);
      g.fill();
      g.stroke();
    }
    g.fillStyle = rgba(sepia.dark);
    g.fillRect(x - s * 0.24, y - s * 0.05, s * 0.48, s * 0.75);
  },
  farm(g, x, y, s) {
    roof(g, x - s * 0.2, y + s * 0.3, s * 1.2, s * 1.1, rgba(sepia.grain));
    for (const k of [0, 0.6, 1.2]) {
      path(g, [[x + (k - 1) * s, y + s * 0.75], [x + (k - 0.5) * s, y + s * 0.42]]);
      g.stroke();
    }
  },
  hamlet(g, x, y, s) {
    roof(g, x + s * 0.5, y + s * 0.15, s * 0.8, s * 0.9, rgba(sepia.soil));
    roof(g, x - s * 0.35, y + s * 0.65, s * 0.95, s, rgba(sepia.soil));
  },
  mill(g, x, y, s) {
    tower(g, x, y + s * 0.8, s * 0.5, s * 0.32, s * 1.3);
    path(g, [[x - s * 0.42, y - s * 0.5], [x, y - s * 0.95], [x + s * 0.42, y - s * 0.5]], true);
    g.fillStyle = rgba(sepia.wood);
    g.fill();
    g.stroke();
    for (let k = 0; k < 4; k++) {
      const [c, d] = [Math.cos(0.5 + (k * Math.PI) / 2) * s, Math.sin(0.5 + (k * Math.PI) / 2) * s],
        o = y - s * 0.4;
      path(g, [[x, o], [x + c, o + d], [x + c - d * 0.28, o + d + c * 0.28], [x - d * 0.28, o + c * 0.28]], true);
      g.fillStyle = rgba(sepia.sail[0]);
      g.fill();
      g.stroke();
    }
  },
  watch(g, x, y, s) {
    tower(g, x, y + s * 0.8, s * 0.42, s * 0.34, s * 1.5);
    g.fillStyle = rgba(sepia.stone);
    g.fillRect(x - s * 0.52, y - s, s * 1.04, s * 0.34);
    g.strokeRect(x - s * 0.52, y - s, s * 1.04, s * 0.34);
  },
  // The track of the beast that lives there.
  haunt(g, x, y, s) {
    g.fillStyle = INK;
    for (const [a, b, r] of [[0, 0.35, 0.46], [-0.62, -0.15, 0.2], [-0.24, -0.5, 0.22], [0.24, -0.5, 0.22],
      [0.62, -0.15, 0.2]]) {
      g.beginPath();
      g.ellipse(x + a * s, y + b * s, r * s, r * s * 1.12, 0, 0, 7);
      g.fill();
    }
  },
};
export function sign(g, sort, x, y, s) {
  g.strokeStyle = INK;
  g.lineJoin = 'round';
  g.lineWidth = Math.max(0.9, s * 0.1);
  signs[sort](g, x, y, s);
}

/* The sea and the margins */

export function ship(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = INK;
  g.lineJoin = 'round';
  g.lineWidth = Math.max(1, s * 0.022);
  g.beginPath();
  g.moveTo(-s * 0.62, -s * 0.2);
  g.quadraticCurveTo(-s * 0.5, s * 0.16, -s * 0.2, s * 0.16);
  g.lineTo(s * 0.28, s * 0.16);
  g.quadraticCurveTo(s * 0.56, s * 0.1, s * 0.68, -s * 0.28);
  g.quadraticCurveTo(s * 0.4, -s * 0.06, s * 0.1, -s * 0.06);
  g.quadraticCurveTo(-s * 0.3, -s * 0.06, -s * 0.4, -s * 0.22);
  g.closePath();
  const f = g.createLinearGradient(0, -s * 0.2, 0, s * 0.2);
  f.addColorStop(0, rgba(sepia.hull[0]));
  f.addColorStop(1, rgba(sepia.hull[1]));
  g.fillStyle = f;
  g.fill();
  g.stroke();
  for (const [a, h, w] of [[-0.24, 0.72, 0.3], [0.1, 0.98, 0.4], [0.42, 0.66, 0.26]]) {
    g.beginPath();
    g.moveTo(a * s, 0);
    g.lineTo(a * s, -h * s);
    g.stroke();
    // Two sails, full of wind.
    for (const [down, k] of [[0.42, 1], [0, 0.74]]) {
      const top = (down - 1) * h * s,
        ww = w * s * k * 0.5,
        hh = h * s * 0.34;
      g.beginPath();
      g.moveTo(a * s - ww * 0.8, top);
      g.lineTo(a * s + ww * 0.8, top);
      g.quadraticCurveTo(a * s + ww * 1.5, top + hh * 0.6, a * s + ww, top + hh);
      g.quadraticCurveTo(a * s + ww * 0.3, top + hh * 0.86, a * s - ww, top + hh);
      g.closePath();
      g.fillStyle = rgba(sepia.sail[k === 1 ? 0 : 1]);
      g.fill();
      g.stroke();
    }
    path(g, [[a * s, -h * s], [a * s, -h * s - s * 0.12], [a * s + s * 0.16, -h * s - s * 0.08],
      [a * s, -h * s - s * 0.03]], true);
    g.fillStyle = rgba(sepia.wine);
    g.fill();
    g.stroke();
  }
  g.strokeStyle = rgba(sepia.swell, 0.75);
  for (let k = 0; k < 4; k++) {
    g.beginPath();
    g.moveTo(-s * (0.8 - k * 0.1), s * (0.2 + k * 0.07));
    for (let i = 0; i < 6; i++)
      g.quadraticCurveTo(-s * (0.7 - k * 0.1 - i * 0.26), s * (0.14 + k * 0.07),
        -s * (0.8 - k * 0.1 - (i + 1) * 0.24), s * (0.2 + k * 0.07));
    g.stroke();
  }
  g.restore();
}
// A beast of the deep, in four loops.
export function serpent(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.lineJoin = 'round';
  const loop = (a, w, h) => {
    g.beginPath();
    g.moveTo((a - w) * s, 0);
    g.bezierCurveTo((a - w) * s, -h * 1.35 * s, (a + w) * s, -h * 1.35 * s, (a + w) * s, 0);
    g.lineTo((a + w * 0.5) * s, 0);
    g.bezierCurveTo((a + w * 0.45) * s, -h * 0.72 * s, (a - w * 0.45) * s, -h * 0.72 * s, (a - w * 0.5) * s,
      0);
    g.closePath();
    const f = g.createLinearGradient(0, -h * s, 0, 0);
    f.addColorStop(0, rgba(sepia.hide[0]));
    f.addColorStop(1, rgba(sepia.hide[1]));
    g.fillStyle = f;
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = Math.max(1, s * 0.02);
    g.stroke();
  };
  loop(0.95, 0.13, 0.2);
  loop(0.52, 0.2, 0.34);
  loop(0, 0.26, 0.46);
  // Neck and head.
  g.beginPath();
  g.moveTo(-s * 0.66, 0);
  g.bezierCurveTo(-s * 0.7, -s * 0.5, -s * 0.36, -s * 0.62, -s * 0.5, -s * 0.86);
  g.bezierCurveTo(-s * 0.6, -s * 1.04, -s * 0.86, -s * 0.98, -s * 1.02, -s * 0.8);
  g.lineTo(-s * 0.84, -s * 0.8);
  g.lineTo(-s * 0.96, -s * 0.68);
  g.bezierCurveTo(-s * 0.74, -s * 0.66, -s * 0.68, -s * 0.72, -s * 0.66, -s * 0.66);
  g.bezierCurveTo(-s * 0.74, -s * 0.5, -s * 1.0, -s * 0.4, -s * 0.94, 0);
  g.closePath();
  const f = g.createLinearGradient(0, -s, 0, 0);
  f.addColorStop(0, rgba(sepia.hide[0]));
  f.addColorStop(1, rgba(sepia.hide[1]));
  g.fillStyle = f;
  g.fill();
  g.stroke();
  g.fillStyle = INK;
  g.beginPath();
  g.arc(-s * 0.74, -s * 0.87, s * 0.028, 0, 7);
  g.fill();
  g.strokeStyle = rgba(sepia.swell, 0.75);
  for (const [a, w] of [[-0.8, 0.3], [0, 0.42], [0.55, 0.34], [0.98, 0.26]])
    for (let k = 0; k < 2; k++) {
      g.beginPath();
      g.moveTo((a - w) * s, (0.03 + k * 0.06) * s);
      g.quadraticCurveTo(a * s, (-0.04 + k * 0.06) * s, (a + w) * s, (0.03 + k * 0.06) * s);
      g.stroke();
    }
  g.restore();
}
export function compass(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.strokeStyle = INK;
  g.lineWidth = Math.max(1, s * 0.014);
  for (const [r, w] of [[1, 1.6], [0.93, 0.8], [0.62, 1.1], [0.58, 0.6]]) {
    g.lineWidth = Math.max(0.8, s * 0.012 * w);
    g.beginPath();
    g.arc(0, 0, s * r, 0, 7);
    g.stroke();
  }
  for (let k = 0; k < 72; k++) {
    const a = (k * Math.PI) / 36,
      r = k % 6 ? 0.96 : 0.9;
    g.beginPath();
    g.moveTo(Math.sin(a) * s * r, -Math.cos(a) * s * r);
    g.lineTo(Math.sin(a) * s, -Math.cos(a) * s);
    g.stroke();
  }
  const point = (turn, long, wide, light, dark) => {
    g.save();
    g.rotate(turn);
    for (const [side, c] of [[-1, light], [1, dark]]) {
      path(g, [[0, -s * long], [side * s * wide, -s * wide], [0, 0]], true);
      g.fillStyle = c;
      g.fill();
      g.stroke();
    }
    g.restore();
  };
  g.lineWidth = Math.max(0.8, s * 0.012);
  for (let k = 0; k < 8; k++) point(((k + 0.5) * Math.PI) / 4, 0.55, 0.06, rgba(sepia.star[2]),
    rgba(sepia.star[3]));
  for (let k = 0; k < 4; k++) point(((k + 0.5) * Math.PI) / 2, 0.74, 0.12, rgba(sepia.star[4]),
    rgba(sepia.star[5]));
  for (let k = 0; k < 4; k++) point((k * Math.PI) / 2, 1.1, 0.16, rgba(sepia.star[0]),
    rgba(k ? sepia.star[1] : sepia.wine));
  g.beginPath();
  g.arc(0, 0, s * 0.09, 0, 7);
  g.fillStyle = rgba(sepia.star[6]);
  g.fill();
  g.stroke();
  g.fillStyle = INK;
  g.font = '700 ' + Math.round(s * 0.3) + 'px Cinzel';
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.fillText('N', 0, -s * 1.17);
  g.restore();
}
