// The boughs of firs. Only the right half of a bough is painted, twice as fine as anything else on the sheet,
// with its stem along the left edge. The tree mirrors it, so that the two halves hang from the stem like a
// roof.
import { fade, surfaceOf, wash } from './leafstamp.js';

const long = 1024;
// A sprig as long as a hand, lying along x. Its needles are laid in three tones, the lightest on the upper
// side.
function sprig([deep, mid, lit], rand) {
  const c = surfaceOf(200, 100);
  c.translate(14, 50);
  c.scale(2, 2);
  const needles = (tone, width, reach, step, from, lift) => {
    c.strokeStyle = tone;
    c.lineWidth = width;
    c.beginPath();
    for (let x = from; x < 72; x += step * (0.8 + rand() * 0.4))
      for (const s of [-1, 1]) {
        const t = x / 72,
          a = s * (0.86 - 0.5 * t + (rand() - 0.5) * 0.3),
          n = reach * (1 - 0.42 * t) * (0.76 + rand() * 0.42);
        c.moveTo(x, lift);
        c.quadraticCurveTo(
          x + Math.cos(a) * n * 0.6,
          lift + Math.sin(a) * n * 0.7,
          x + Math.cos(a * 0.7) * n,
          lift + Math.sin(a * 0.9) * n,
        );
      }
    c.stroke();
  };
  needles(deep, 2.1, 18, 1.9, 0, 0.8);
  c.strokeStyle = deep;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(70, 0);
  c.stroke();
  needles(mid, 1.35, 16, 2.5, 1, -0.3);
  needles(lit, 1.05, 13, 4.2, 10, -1);
  return c.canvas;
}
const greens = [
  ['#0c2422', '#143a30', '#1f5040'],
  ['#143a2f', '#26604a', '#3f8050'],
  ['#1f5140', '#3f8450', '#86b060'],
  ['#2c6848', '#5c9c54', '#b4cc74'],
];
const hoar = [
  ['#10283a', '#1c4454', '#2c5c68'],
  ['#1c4452', '#336a74', '#548c92'],
  ['#2a5c66', '#4c868a', '#8cb8b8'],
  ['#3a7078', '#6ca4a8', '#c0dede'],
];

// Snow lies on a shoot as one drift with a ragged edge: blue where it turns under, white on top.
function drift(c, along, from, to, broad, rand) {
  const steps = Math.max(5, Math.round((to - from) * 26));
  const edge = Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps,
      swell = Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.92)) ** 0.5;
    return [from + (to - from) * t, ...[0, 1].map(() => broad * swell * (0.5 + rand() * 0.62))];
  });
  for (const [tone, size, dx, dy] of [
    ['#6c93c4', 1.06, 2.5, 4.5],
    ['#b2cfec', 0.92, 0.6, 1],
    ['#f6fbff', 0.66, -1.6, -2.6],
  ]) {
    c.fillStyle = tone;
    c.beginPath();
    const at = ([t, a, b], s) => {
      const [x, y, turn] = along(t),
        w = (s > 0 ? a : b) * size * s;
      return [x - Math.sin(turn) * w + dx, y + Math.cos(turn) * w + dy];
    };
    const ring = [...edge.map((e) => at(e, 1)), ...edge.map((e) => at(e, -1)).reverse()];
    const middle = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    c.moveTo(...middle(ring.at(-1), ring[0]));
    ring.forEach((p, i) => c.quadraticCurveTo(...p, ...middle(p, ring[(i + 1) % ring.length])));
    c.fill();
  }
}

export function needles(c, rand, snow) {
  const stamps = (snow ? hoar : greens).map((tones) => [0, 1, 2].map(() => sprig(tones, rand)));
  const lay = (level, x, y, turn, length, wide = 1) => {
    c.save();
    c.translate(x, y);
    c.rotate(turn);
    c.scale(length / 144, (length / 144) * wide);
    c.drawImage(stamps[level][Math.floor(rand() * 3)], -14, -50);
    c.restore();
  };
  const stem = (t) => [7 + 3 * Math.sin(t * 5), long - 8 - t * 930];
  const count = 21;
  const shoots = Array.from({ length: count }, (_, i) => {
    const t = 0.05 + (i / (count - 1)) * 0.86,
      [x, y] = stem(t),
      lean = -0.3 - 0.74 * t + (rand() - 0.5) * 0.16,
      bend = -0.1 - rand() * 0.26,
      // Long and short ones take turns, and none runs out of the picture.
      length = Math.min(
        (452 - x) / Math.cos(lean + bend / 2),
        (y - 40) / Math.sin(-lean - bend / 2),
        500 * Math.sin(Math.PI * (0.22 + 0.72 * t)) ** 0.8 * [0.98, 0.66, 0.84][i % 3] * (0.9 + rand() * 0.2),
      );
    // A place along the shoot and the way it runs there.
    const along = (u) => {
      const turn = lean + bend * u;
      return [
        x + Math.cos(lean + (bend * u) / 2) * length * u,
        y + Math.sin(lean + (bend * u) / 2) * length * u,
        turn,
      ];
    };
    return { along, length, t };
  });
  // From the tip down to the foot, so that every shoot throws its shade on the one before it.
  for (const { along, length, t } of shoots.reverse()) {
    const twigs = [],
      pairs = Math.max(3, Math.round(length / 19));
    for (let k = 0; k < pairs; k++)
      for (const s of [-1, 1]) {
        const u = (k + 0.3 + (s > 0 ? 0.5 : 0)) / pairs,
          [x, y, turn] = along(u);
        twigs.push({
          x,
          y,
          s,
          u,
          turn: turn + s * (0.86 - 0.32 * u) + (rand() - 0.5) * 0.24,
          size: (24 + length * 0.066) * (1 - 0.4 * u) * (0.8 + rand() * 0.4),
        });
      }
    for (let k = 0; k < pairs; k++) {
      const u = k / pairs,
        [x, y, turn] = along(u);
      twigs.push({ x, y, s: 0, u, turn, size: 36 });
    }
    const [x, y, turn] = along(1);
    twigs.push({ x: x - Math.cos(turn) * 20, y: y - Math.sin(turn) * 20, s: 0, u: 1, turn, size: 42 });
    for (const q of twigs) lay(0, q.x + 2, q.y + 7, q.turn, q.size * 1.14, 1.15);
    c.strokeStyle = '#2c2a2c';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(...along(0));
    for (let k = 1; k <= 6; k++) c.lineTo(...along(k / 6.6));
    c.stroke();
    // The far side of each shoot stays in the shade, the near side and the tips come into the light.
    for (const q of twigs) if (q.s > 0) lay(q.u > 0.72 ? 2 : 1, q.x, q.y, q.turn, q.size);
    for (const q of twigs) if (q.s < 0) lay(q.u > 0.34 ? 2 : 1, q.x, q.y, q.turn, q.size);
    for (const q of twigs) if (!q.s) lay(q.u > 0.4 ? 3 : 2, q.x, q.y - 1, q.turn, q.size, 0.86);
    if (snow) {
      let u = 0.1 + rand() * 0.12;
      while (u < 0.94) {
        const to = Math.min(1.02, u + 0.24 + rand() * 0.34);
        drift(c, along, u, to, (9 + length * 0.018) * (1 - 0.3 * u), rand);
        u = to + 0.05 + rand() * 0.07;
      }
      for (const q of twigs)
        if (q.s && rand() < 0.42) {
          const reach = q.size * (0.34 + rand() * 0.3),
            line = (v) => [q.x + Math.cos(q.turn) * q.size * v, q.y + Math.sin(q.turn) * q.size * v, q.turn];
          drift(c, line, 0.16, 0.16 + reach / q.size, 4, rand);
        }
      // Needles pierce the drifts again here and there.
      for (const q of twigs) if (rand() < 0.2) lay(2, q.x, q.y, q.turn + 0.2, q.size * 0.62, 0.7);
    }
    // A bough lies deeper in the shade the closer it is to the trunk.
    if (t < 0.3) lay(0, ...along(0), 60);
  }
  c.strokeStyle = '#33292a';
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(4, long);
  for (let t = 0; t <= 1; t += 0.1) c.lineTo(...stem(t));
  c.stroke();
  const upright = (t) => [...stem(t), -Math.PI / 2];
  for (let k = 0; k < 15; k++) {
    const [x, y, turn] = upright(0.16 + k * 0.058);
    lay(k > 9 ? 3 : 1, x, y, turn + (rand() - 0.5) * 0.7, 74);
  }
  for (let k = 0; k < 6 && snow; k++) drift(c, upright, 0.2 + k * 0.13, 0.28 + k * 0.13, 11, rand);
  const dusk = snow ? '#21407a48' : '#08202a58';
  wash(c, 512, long, 'source-atop', 1, fade(c, long, ['#fff2c01c', '#fff2c000', dusk]));
}
