// Roofs of reed and straw. They are not laid piece by piece like shingles: thick courses go round the whole roof
// from the eaves up, each combed downwards, cut to an uneven edge, and resting on the one below.
import { mix, plain, sin, surface } from './kit.js';

const step = 0.01,
  minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
// The same slope and nearly the same words as b.shingles(): fn(u, v) climbs with v from the eaves to the ridge.
// `cols` is how many bundles lie side by side, `rows` how many courses, `ragged` how uneven their edges are.
export function thatching(b, fn, color, { cols = 24, rows = 4, thick = 0.2, ragged = 0.6, wrap = false,
  flip = false, tile = surface.hair } = {}) {
  const phase = b.rand() * 9,
    // Whatever goes round a cone has to meet itself.
    turn = (u, n) => sin(u * Math.PI * 2 * (wrap ? Math.round(n) : n) + phase * n),
    wave = (u, k) => 0.6 * turn(u, 2 + (k % 3)) + 0.4 * turn(u, 5 + (k % 2));
  const raised = (u, v, lift) => {
    const p = fn(u, v),
      e = minus(fn(u, Math.min(1, v + step)), fn(u, Math.max(0, v - step))),
      q = minus(fn(u + step, v), fn(u - step, v)),
      n = [q[1] * e[2] - q[2] * e[1], q[2] * e[0] - q[0] * e[2], q[0] * e[1] - q[1] * e[0]],
      long = (flip ? -1 : 1) * lift / (Math.hypot(...n) || 1);
    return [p[0] + n[0] * long, p[1] + n[1] * long, p[2] + n[2] * long];
  };
  // Boards below, for whoever looks up from the door, and one plain blanket that stands for it all from afar.
  b.sheet((u, v) => raised(u, v, -0.03), color, plain, { sub: [10, 4], flip, both: true, tone: () => 0.3,
    list: b.indices === b.loose ? b.loose : b.under });
  b.sheet((u, v) => raised(u, v, thick * (1 - v ** 6)), color, tile, { across: Math.max(2, Math.round(cols / 5)),
    rise: 2, sub: [2, 2], flip, both: b.still, list: b.distant, tone: (u, v, t) => 1.4 - 0.4 * t });
  const across = Math.max(2, Math.round(cols / 4)),
    fine = { across, flip, list: b.trimmings };
  for (let k = 0; k < rows; k++) {
    const lip = (u) => Math.max(0, (k - 0.12 - ragged * 0.22 * (1 + wave(u, k))) / rows),
      top = Math.min(1, (k + 1.22) / rows),
      high = (u) => thick * (1.05 + 0.3 * wave(u, k + 3));
    // Its face bulges over the edge and goes under the next course, where it lies in shade.
    b.sheet((u, t) => raised(u, mix(lip(u), top, t), high(u) * (1 - t) ** 0.8 * (t ? 1 : 0.86) + 0.02), color, tile,
      { ...fine, sub: [4, 3], tone: (u, t) => (1.72 - 0.86 * t) * (1 + 0.14 * wave(u, k + 5)) });
    // The cut edge.
    b.sheet((u, t) => raised(u, lip(u) + (1 - t) * 0.05 / rows, high(u) * 0.88 * t), color, tile,
      { ...fine, sub: [4, 1], tone: (u, t) => 0.5 + 0.6 * t });
  }
}
