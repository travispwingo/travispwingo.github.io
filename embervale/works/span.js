// The Painted Gate: two bows of banded rock that wind and water have left standing, one leaning on the other.
// On the crest stands a hut for whoever keeps the lamp, and a ladder of ropes hangs down from it that nobody
// remembers tying.
import { shade } from '../palette.js';
import { abs, bar, cos, crag, floor, glow, ground, knob, min, mix, pane, PI, plain, sin, smooth, surface,
  tau } from './kit.js';

// A bow is a line in space with a width: [x, height, z, half across the way, half thick].
const great = [[-45, -5, 2, 17, 14], [-41, 14, 1, 13, 11], [-35, 34, 0, 10.5, 9], [-24, 52, 0, 8.4, 7.4],
  [-7, 63, 1, 7, 5.6], [10, 65, 1, 6.4, 5], [25, 57, -1, 7.2, 6.4], [35, 41, -2, 8.6, 8], [40, 20, -2, 11,
      10.5],
  [43, -5, -1, 15.5, 14]];
const lesser = [[-37, 24, -4, 7, 6], [-46, 34, -12, 5.6, 5], [-58, 36, -19, 5, 4.4], [-69, 27, -24, 5.6, 5.2],
  [-74, 10, -27, 7.4, 7], [-76, -5, -28, 10, 9.4]];
function along(line, t) {
  const f = min(line.length - 1.0001, t * (line.length - 1)),
    i = floor(f),
    s = f - i,
    p = (k) => line[Math.max(0, min(line.length - 1, k))];
  return [0, 1, 2, 3, 4].map((k) => {
    const [a, b, c, d] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]];
    return b + 0.5 * s * (c - a + s * (2 * a - 5 * b + 4 * c - d + s * (3 * (b - c) + d - a)));
  });
}
function skin(line, t, a) {
  const [x, y, z, wide, thick] = along(line, t),
    [p, q] = [along(line, Math.max(0, t - 0.01)), along(line, min(1, t + 0.01))],
    [dx, dy] = [q[0] - p[0], q[1] - p[1]],
    l = Math.hypot(dx, dy) || 1,
    [c, s] = [cos(a), sin(a)],
    // Square with worn edges rather than round, and hard bands stand out further than soft ones.
    square = 1 / (abs(c) ** 4 + abs(s) ** 4) ** 0.25,
    rough = 1 + 0.09 * sin(3 * a + t * 9) + 0.06 * sin(7 * a - t * 23),
    at = [x - (dy / l) * c * thick * square * rough, y + (dx / l) * c * thick * square * rough,
      z + s * wide * square * rough],
    ledge = 0.055 * Math.sign(sin(at[1] * 0.93)) * smooth(abs(sin(at[1] * 0.93)), 0, 0.35)
      + 0.05 * sin(at[1] * 0.41 + 1);
  return at.map((v, k) => v + (v - [x, y, z][k]) * ledge * (k === 1 ? 0.2 : 1));
}
export function* span(b, fine = true) {
  const land = b.land ?? 'painted',
    // The bands, from the bottom up: rust, cream, violet shade, rose.
    bands = [[land, 'ground', 1.1], [land, 'wall', 1.9], [land, 'ground', 1.8], [land, 'wall', 2.6],
      [land, 'rock', 1], [land, 'ground', 2.3], [land, 'wall', 1.4]].map((s) => shade(...s)),
    band = (y) => bands[((floor((y + 60) / 7.2) * 5) % 7 + 7) % 7],
    // Every second band is soft stone without a crack in it, and those carry the colour.
    soft = (y) => (floor((y + 60) / 7.2) + 70) % 2 === 0,
    wood = shade('made', 'weathered', 1.6),
    lamp = shade('made', 'lamp', 2.4),
    rope = shade('made', 'rope', 2),
    teal = shade(land, 'accent', 1.8);
  for (const [line, long, round] of fine ? [[great, 38, 5], [lesser, 18, 4]] : [[great, 19, 3], [lesser, 8,
      3]]) {
    for (let k = 0; k < long; k++) {
      const [t0, t1] = [k / long, (k + 1) / long],
        y = along(line, (t0 + t1) / 2)[1];
      // Both legs of a bow have the same bands at the same height.
      b.sheet((u, v) => skin(line, mix(t0, t1, v), u * tau), band(y), soft(y) ? surface.plaster : surface.rock, {
        across: round, sub: [fine ? 4 : 3, 1], tone: (u, v) => {
          const p = skin(line, mix(t0, t1, v), u * tau);
          return mix(0.72, 1.12, smooth(p[1], -4, 22)) * (0.86 + 0.24 * sin(p[1] * 0.93)) *
            (cos(u * tau) < -0.3 ? 0.66 : 1);
        },
      });
      if (k % 13 === 12) yield;
    }
  }
  yield;
  // Blocks at the feet, as large as houses, in the colours from which they fell.
  const rubble = [[-30, 16, 8], [-55, 14, 6], [-24, 24, 4], [30, 16, 7], [52, 12, 6], [25, 26, 3.4], [-62,
      -10, 7],
    [55, -12, 8], [-20, -16, 5], [20, -14, 6], [-38, 26, 3], [40, 24, 3.6]];
  for (const [i, [x, z, s]] of rubble.entries())
    if (fine || s > 5) crag(b, bands[i % 6], x, ground(b, x, z) + s * 0.24, z, s * 1.7, s * 1.3, s * 1.4,
      { yaw: i * 1.3, seed: i, fine });
  // The hut on the crest, with a lamp in its window by day and night.
  const [hx, hy, hz] = [6, along(great, 0.545)[1] + 5, 1];
  b.at(hx, hy, hz, -0.1, () => {
    b.box(shade(land, 'wall', 2.4), 0, -1.6, 0, 8.4, 7.6, 6.6, { tile: surface.plaster, cell: 3.2,
      top: [7.4, 5.8], lid: false });
    b.sheet((u, v) => [mix(-5.4, 5.4, u), mix(5.4, 11.4, v) + 0.9 * abs(2 * u - 1) ** 2, mix(4.6, 0, v)],
        teal,
      surface.roof, { across: 2, rise: 1, sub: [4, 2], both: true });
    b.sheet((u, v) => [mix(5.4, -5.4, u), mix(5.4, 11.4, v) + 0.9 * abs(2 * u - 1) ** 2, mix(-4.6, 0, v)],
        teal,
      surface.roof, { across: 2, rise: 1, sub: [4, 2], both: true });
    for (const s of [-1, 1])
      b.sheet((u, v) => [s * 3.75, mix(5.8, mix(11, 5.8, abs(2 * u - 1)), v), s * mix(2.9, -2.9, u)],
        shade(land, 'wall', 2), surface.plaster, { sub: [2, 1] });
    b.at(-1.6, 1.2, 3.18, 0, () => pane(b, 1.5, 2.3, { light: lamp, frame: fine && wood }));
    b.at(2, 1.2, 3.18, 0, () => pane(b, 1.3, 2, { light: lamp, frame: fine && wood }));
    // A mast with a great lantern, and strings of ribbons down to the rock.
    bar(b, [-6, -2, 0], [-6, 15.5, 0], 0.55, wood);
    bar(b, [-6, 14.6, 0], [-8.6, 14, 1.2], 0.34, wood);
    b.drum(lamp, -8.6, 1.2, [[10.8, 0.4], [11.8, 1.25], [13.2, 0.9]], { tile: glow, sides: 6, across: 1 });
    b.drum(shade('made', 'iron', 1.8), -8.6, 1.2, [[13.1, 1.4], [13.9, 0.2]], { tile: plain, sides: 6,
        across: 1 });
    b.light(-8.6, 12, 1.4);
    b.light(-1.6, 2, 4.4);
  });
  if (!fine) return;
  yield;
  // Ribbons and small flags in four long bows from the mast to both shoulders.
  const dyes = [teal, shade('made', 'cloth', 2), shade('made', 'gold', 2.2), shade(land, 'wall', 3)];
  for (const [i, [x, y, z]] of [[-33, 45, 9], [-20, 58, -7], [28, 55, 7], [36, 40, -9]].entries()) {
    const [px, py] = [0, hy + 15],
      line = Array.from({ length: 15 }, (_, k) => {
        const t = k / 14;
        return [mix(px, x, t), mix(py, y, t) - 7 * sin(PI * t), mix(hz, z, t), 0.09];
      });
    b.sweep(line, rope, { tile: plain, sides: 3 });
    for (let k = 1; k < 14; k++) {
      const [p, q] = [line[k], line[k + 1] ?? line[k]];
      b.sheet((u, v) => [mix(p[0], q[0], 0.72 * u), mix(p[1], q[1], 0.72 * u) - 1.5 * v - 0.2 * sin(u * 5),
        mix(p[2], q[2], u) + 0.35 * v * sin(k + u * 3)], dyes[(k + i) % 4], plain,
      { sub: [2, 2], both: true, tone: (u, v) => 0.85 + 0.2 * sin(u * 6 + k) });
    }
  }
  // The ladder: from the crest to a stone in the middle of the gate.
  const foot = ground(b, 9, 9);
  for (let i = 0; i < 38; i++) {
    const y = mix(foot + 1.5, hy - 6, i / 37),
      x = 9 + 0.7 * sin(y * 0.11);
    bar(b, [x - 0.85, y, 8.6], [x + 0.85, y + 0.1 * sin(i * 3), 8.6], 0.16, wood);
  }
  for (const s of [-1, 1])
    b.sweep(Array.from({ length: 12 }, (_, i) => {
      const y = mix(foot + 1, hy - 3, i / 11);
      return [9 + 0.7 * sin(y * 0.11) + s * 0.8, y, 8.6 - 3 * smooth(y, hy - 9, hy - 3), 0.08];
    }), rope, { tile: plain, sides: 3 });
  // Under the bow a ring of lamps on poles, where travellers sleep.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * tau + 0.4,
      [x, z] = [-2 + 10 * sin(a), 6 + 8 * cos(a)],
      y = ground(b, x, z);
    bar(b, [x, y - 0.6, z], [x, y + 3.4, z], 0.24, wood);
    b.drum(lamp, x, z, [[y + 3.4, 0.14], [y + 3.8, 0.34], [y + 4.3, 0.2]], { tile: glow, sides: 6,
        across: 1 });
    knob(b, shade('made', 'iron', 1.8), x, y + 4.4, z, 0.5, plain);
    if (i % 2) b.light(x, y + 3.9, z);
  }
}
export const spanShape = {
  name: 'The Painted Gate', kind: 'span', high: 88, r: 40,
  solids: [[-43, 1.5, 15, -4, 24], [42, -1.5, 14, -4, 26], [-75, -27.5, 9, -4, 14], [-30, 16, 5, -2, 8],
    [30, 16, 4.5, -2, 7], [52, 12, 4, -2, 6]],
  worn: [[-2, 6, 6], [2, 20, 3], [3, 30, 2.4]],
  look: [0, 40, 0],
};
