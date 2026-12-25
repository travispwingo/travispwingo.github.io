// The Sun Ring: a hoop of stone eighty metres high that stands on its rim in the grass. On the longest day
// the sun goes through it. A piece has broken out of its shoulder and lies at its foot, and small stones
// stand round it like people who are still waiting.
import { shade } from '../palette.js';
import { cos, crag, ground, knob, max, min, mix, PI, plain, sin, skirt, surface, tau, tower } from './kit.js';

const [mid, out, inner, deep] = [36.5, 42.5, 31.5, 4.6];
// The gap: from here to there no block is left.
const [broken, whole] = [0.62, 1.02];
const place = (a, r, z) => [r * sin(a), mid + r * cos(a), z];

export function* ring(b, fine = true) {
  const land = b.land ?? 'tawnyreach',
    stone = [1.5, 2, 2.4, 1.8].map((s, k) => shade(land, 'wall', s, k + 1)),
    dark = shade(land, 'rock', 1.1),
    gold = shade('made', 'gold', 2.2),
    red = shade(land, 'accent', 1.8);
  // Thirty blocks, each a little out of line with the next, so that light finds every joint.
  const count = 30,
    gap = (k) => (k + 0.5) / count * tau;
  for (let k = 0; k < count; k++) {
    const middle = gap(k);
    if (middle > broken && middle < whole) continue;
    const [a0, a1] = [k / count * tau, (k + 1) / count * tau],
      odd = k % 2,
      thick = deep + (odd ? 0.55 : 0) + 0.2 * sin(k * 4),
      [r0, r1] = [inner - (odd ? 0.5 : 0) + 0.25 * sin(k * 3), out + (odd ? 1.3 : 0) + 0.3 * sin(k * 5)],
      dye = stone[(k * 3) % 4],
      sub = [fine ? 3 : 2, 1],
      // Rain has washed the upper half pale; below, the earth has climbed into the stone.
      tone = (y) => mix(0.62, 1.08, min(1, max(0, y / 34)));
    for (const s of [-1, 1]) {
      b.sheet((u, v) => place(mix(a0, a1, s > 0 ? u : 1 - u), mix(r0, r1, v), s * thick), dye, surface.wall,
        { across: fine ? 2 : 1, rise: 2, sub: [2, 1], tone: (u, v) => tone(mid + out * cos(middle)) * (u % 1 ? 1.04 : 0.6) });
      if (!fine) {
        if (odd) b.sheet((u, v) => place(mix(a0, a1, s > 0 ? u : 1 - u), mix(34.6, 39.4, v), s * (thick +
            0.2)),
          gold, plain, { tone: () => 0.95 });
        continue;
      }
      // On every second block a sunray inlaid with gold, on the others a sunken disc.
      const face = s * (thick + 0.16),
        mark = (list, color, tile) => b.sheet((u, v) => {
          const [p, q, r] = list,
            e = s > 0 ? u : 1 - u;
          return place(mix(middle - mix(p, q, v), middle + mix(p, q, v), e), mix(...r, v), face);
        }, color, tile, { sub: [2, 1], tone: () => 1.15 });
      if (odd) {
        mark([0.075, 0.004, [32.6, 41]], gold, surface.gold);
        mark([0.03, 0.002, [33.2, 37.4]], red, plain);
      } else {
        const [x, y] = place(middle, 37, 0);
        b.at(x, y, face, s > 0 ? 0 : PI, () => {
          b.sheet((u, v) => [2.3 * sin(u * tau) * v, 2.3 * cos(u * tau) * v, 0.1 - 0.5 * (1 - v)], dark,
            surface.rock, { sub: [9, 1], flip: true, tone: () => 0.7 });
          b.sheet((u, v) => [mix(2.3, 2.75, v) * sin(u * tau), mix(2.3, 2.75, v) * cos(u * tau), 0.14], gold,
            surface.gold, { across: 3, sub: [3, 1], flip: true });
        });
      }
    }
    b.sheet((u, v) => place(mix(a0, a1, u), r1, mix(thick, -thick, v)), dye, surface.wall,
      { across: fine ? 2 : 1, rise: fine ? 2 : 1, sub: [2, 1], tone: () => tone(mid + out * cos(middle)) *
          1.1 });
    b.sheet((u, v) => place(mix(a0, a1, u), r0, mix(-thick, thick, v)), dark, surface.wall,
      { across: fine ? 2 : 1, rise: fine ? 2 : 1, sub: [2, 1], tone: () => 0.62 });
    // The joint: each block closes itself, or one could look into it from the side.
    if (fine) for (const [a, turn] of [[a0, false], [a1, true]])
      b.sheet((u, v) => place(a, mix(r0, r1, u), mix(-thick, thick, v)), dark, surface.wall,
        { across: 2, rise: 2, flip: turn, tone: () => 0.55 });
    if (k % 8 === 7) yield;
  }
  // Where it broke: two rough ends.
  for (const [a, way] of [[broken, -1], [whole, 1]])
    for (let i = 0; i < (fine ? 7 : 2); i++) {
      const [x, y] = place(a + way * (0.03 + 0.04 * sin(i * 3) ** 2), mix(inner + 1, out, (i + 0.5) / (fine ?
          7 :
        3)), 0);
      crag(b, stone[i % 4], x, y, 2 * sin(i * 5), 5 - i % 2, 4.4, 8.4, { yaw: i, fine });
    }
  // Rays of gilded stone stand on the rim, long ones and short ones.
  for (let k = 0; k < 15; k++) {
    const a = ((k * 2 + 1.5) / count) * tau,
      long = k % 2 ? 4.5 : 8.6;
    if ((a > broken - 0.1 && a < whole + 0.1) || cos(a) < -0.62) continue;
    b.sheet((u, v) => {
      const q = u * tau,
        w = (1 - v) * 2.1 + 0.04;
      const r = out + 1 + long * v,
        side = (w * sin(q)) / r;
      return place(a + side, r, 1.9 * (1 - v) * cos(q));
    }, gold, fine ? surface.gold : plain, { across: 2, sub: [2, 1], rise: fine ? 2 : 1,
      tone: (u, v) => 0.8 + 0.3 * v });
  }
  yield;
  // Two shoulders of rock hold it where it stands, and the earth has grown up round them.
  const wedge = fine ? 9 : 4;
  for (const s of [-1, 1])
    for (let i = 0; i < wedge; i++) {
      const x = s * (4 + i * (fine ? 2.7 : 5.6)),
        size = 9 - i * (fine ? 0.62 : 1.2);
      crag(b, stone[i % 4], x, ground(b, x, 0) + size * 0.2, (i % 2 ? 1 : -1) * (6.2 + sin(i * 4)), size *
          1.3,
        size * 1.2, size, { yaw: i * 1.7, seed: i * s + 2, fine });
    }
  // The lost piece, half sunk, with its gold still on it.
  b.at(26, ground(b, 26, 15) + 1.4, 15, 0.7, () => {
    b.box(stone[2], 0, -3, 0, 13, 10.4, 8.6, { tile: surface.wall, cell: 3.4, top: [12, 8.2] });
    for (const q of fine ? [-3, 1.4] : []) b.box(gold, q, 1.6, 4.4, 1.4, 4.4, 0.3, { tile: surface.gold,
      top: [0.1, 0.3] });
  }, 1, 0.18, 0.34);
  crag(b, stone[0], 35, ground(b, 35, 9) + 1, 9, 7, 5.6, 6, { yaw: 2, fine });
  if (!fine) return;
  yield;
  // The waiting stones: eighteen in a ring, one of them fallen, each with its cap of moss.
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * tau + 0.17,
      [x, z] = [32 * sin(a), 24 * cos(a) + 4],
      high = 5.4 + 2.2 * sin(i * 2.7),
      down = i === 5;
    if (x > 17 && z > 5 && z < 24) continue;
    b.at(x, ground(b, x, z) - (down ? 0.2 : 1), z, a, () => {
      b.sheet((u, v) => {
        const q = u * tau,
          w = 1.35 * (1 - 0.42 * v ** 2) * (1 + 0.1 * sin(3 * q + i));
        return [w * 1.1 * sin(q), (high + 1) * v, w * 0.72 * cos(q)];
      }, stone[i % 4], surface.rock, { across: 2, rise: 1, sub: [3, 2], tone: (u, v) => 0.66 + 0.42 * v });
      crag(b, shade(land, 'moss', 1.6), 0, high + 0.9, 0, 2.4, 0.9, 1.9, { yaw: i, seed: i, fine: false });
      if (i % 3 === 0) b.sheet((u, v) => [0.5 * sin(u * tau) * v, high * 0.66 + 0.5 * cos(u * tau) * v, 1.02],
        gold, surface.gold, { sub: [10, 1], flip: true });
    }, 1, down ? 1.35 : 0.05 * sin(i * 3), down ? 0 : 0.06 * sin(i * 5));
  }
  // In the middle a table of stone, and what people have left on it: lamps, always.
  b.at(0, ground(b, 0, 14), 15, 0, () => {
    b.box(stone[1], 0, -0.6, 0, 5.4, 1.9, 2.8, { tile: surface.wall, top: [5, 2.5] });
    b.box(red, 0, 1.26, 0, 1.6, 0.05, 2.7, { tile: plain });
    for (let i = 0; i < 7; i++) {
      const x = -2 + i * 0.66;
      b.drum(shade('made', 'linen', 2.4), x, 0.3 * sin(i * 4), [[1.28, 0.12], [1.5 + 0.2 * sin(i) ** 2, 0.1]],
        { tile: plain, sides: 5, across: 1 });
      knob(b, shade('made', 'lamp', 2.6), x, 1.66 + 0.2 * sin(i) ** 2, 0.3 * sin(i * 4), 0.16, -2);
    }
    b.light(0, 2, 0.4);
  });
  skirt(b, tower(() => [0, 0]), shade(land, 'ground', 1.4), 12, { tile: surface.grass, high: 2, wide: 7,
    seed: 5 });
}
export const ringShape = {
  name: 'The Sun Ring', kind: 'ring', high: 88, r: 34,
  solids: [[0, 0, 8.5, -2, 9], [-11, 0, 8, -2, 10], [11, 0, 8, -2, 10], [-20, 0, 7.5, -2, 14],
    [20, 0, 7.5, -2, 14], [26, 15, 7, -2, 9], [35, 9, 3, -1, 4], [0, 15, 2.2, 0, 1.4]],
  worn: [[0, 19, 3], [0, 26, 2.6], [1, 33, 2]],
  look: [0, 38, 0],
};
