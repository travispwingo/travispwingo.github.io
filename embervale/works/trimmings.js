// Smaller things of the villages. Every village has a cellar and two stones beside the shrine. The rest makes
// the first village the finest of all (land/fallowmere.js says where it stands): gates of welcome under
// roses, little flags across the square, a table laid in the open, flowers along the walls, bees, a swing.
// Each is drawn round its own foot in the yard of its lot, its front to +z.
import { lineOf, write } from './signs.js';
import { bar, cos, glow, knob, lump, max, mix, PI, plain, sin, surface, tau } from './kit.js';
import { basket, block, blossom, candles, cat, dye, flowers, hoop, jug, lantern, loaf, plank, pole,
  stones, tablet } from './things.js';
import { table } from '../oddments.js';
import { festoons } from './festoons.js';

// Roses that climb along a line of [x, y, z]: a sleeve of leaves, `thick` across, and a blossom at every
// point of the line, on this side or on that one.
function roses(b, line, { thick = 0.34, seed = 1 } = {}) {
  const last = line.length - 1,
    tints = [1.2, 1.6, 2, 2.4].map((step, k) => dye(b, 'moss', step, k));
  b.leaves((u, v) => {
    const t = v * last,
      k = Math.min(last - 1, Math.floor(t)),
      [p, q] = [line[k], line[k + 1]],
      a = u * tau,
      r = thick * (0.52 + 0.14 * sin(v * 23 + seed)),
      // Round a post it lies flat on the ground's plane, round a beam it stands upright.
      up = Math.abs(q[1] - p[1]) > Math.abs(q[0] - p[0]);
    return [mix(p[0], q[0], t - k) + (up ? r * sin(a) : 0), mix(p[1], q[1], t - k) + (up ? 0 : r * sin(a)),
      mix(p[2], q[2], t - k) + r * cos(a)];
  }, 17 * last * (thick / 0.34), { size: 0.24, tints, spread: 1.7 });
  line.forEach(([x, y, z], k) => {
    const n = k + seed,
      size = 0.18 + 0.03 * sin(n * 5);
    for (const s of [-1, 1]) blossom(b, x + s * 0.13 * sin(n * 3), y + 0.05 * cos(n), z + s * thick * 0.84,
      size, dye(b, ['accent', 'petal', 'accent'][(n + s + 1) % 3], 2.2, n), dye(b, 'gold', 2.4),
        [0.3 * sin(n),
        0.35, s], 6);
  });
}

export const trimmings = {
  ...festoons,
  // Two leaves of oak in a mound of grass, between cheeks of stone, and steps that go down behind them.
  cellar(b) {
    const stone = dye(b, 'stone', 2),
      oak = dye(b, 'wood', 1.9),
      iron = dye(b, 'iron', 1.8),
      // How high the slope of the doors lies, from the sill in front to the lintel at the back.
      slope = (z) => mix(1.12, 0.2, (z + 0.85) / 1.75);
    b.sheet((u, v) => {
      const a = u * tau,
        r = 1 - v,
        x = 1.75 * r * sin(a) * (1 + 0.06 * sin(a * 3)),
        z = -1 + 1.5 * r * cos(a),
        top = -0.25 + 1.7 * (1 - r * r) ** 0.7;
      // The mound lies behind the doors and at their sides, never on them.
      return [x, Math.abs(x) < 1.3 && z > -1.05 ? Math.min(top, slope(z) - 0.15) : top, z];
    }, dye(b, b.cold ? 'snow' : 'moss', 1.8), b.cold ? plain : surface.moss, { sub: [20, 9],
      tone: (u, v) => 0.66 + 0.5 * v });
    for (const s of [-1, 1]) {
      // Four stones to a cheek, each a step lower.
      [-0.72, -0.24, 0.24, 0.72].forEach((z, k) => block(b, dye(b, 'stone', 1.8 + 0.16 * ((k + s + 1) % 3),
        k),
        s * 1.02, -0.3, z, 0.36, slope(z) + 0.42 - 0.03 * k, 0.5, { tile: surface.rock }));
      b.sheet((u, v) => {
        const z = mix(0.86, -0.82, v);
        return [s * (0.02 + 0.8 * (s > 0 ? u : 1 - u)), slope(z) + 0.05, z];
      }, oak, surface.wood, { sub: [2, 4], tone: (u, v) => 0.8 + 0.3 * v });
      for (const z of [-0.5, 0.45]) bar(b, [s * 0.8, slope(z) + 0.08, z], [s * 0.16, slope(z) + 0.08, z], 0.1,
        iron, plain);
      b.at(s * 0.14, slope(0.02) + 0.1, 0.02, 0, () => hoop(b, dye(b, 'brass', 2.2), 0, 0.075, 0.115, 0.04));
    }
    block(b, stone, 0, 0.98, -0.95, 2.5, 0.34, 0.42, { tile: surface.rock });
    block(b, stone, 0, -0.2, 0.96, 1.7, 0.36, 0.28, { tile: surface.rock });
    pole(b, [[1.3, -0.2, -0.75, 0.07], [1.32, 1.9, -0.75, 0.055], [1.2, 2.1, -0.66, 0.045], [1.04, 2.06,
      -0.58,
      0.04]], dye(b, 'bark', 1.9));
    b.at(1.04, 2.04, -0.58, 0, () => lantern(b, { size: 0.8 }));
    flowers(b, { list: [[-1.45, 0.05, 0.36, 'accent'], [1.5, 0.15, 0.34, 'petal']] });
  },
  // A stone for those who did not wake, a wreath on one and candles before the other.
  grave(b, n) {
    const stone = dye(b, 'stone', 2.2 + 0.2 * n, n);
    b.at(0, -0.06, -0.12, 0, () => tablet(b, (v) => 0.36 * (v < 0.62 ? 1 + 0.06 * v : Math.sqrt(max(0, 1 - ((v
      - 0.62) / 0.4) ** 2)) * 1.03), 1.16, 0.22, stone, { tone: (u, v) => 0.8 + 0.3 * v }), 1, -0.05, 0.03
      - 0.07 * n);
    block(b, dye(b, 'stone', 1.7), 0, -0.2, -0.1, 0.98, 0.32, 0.5, { tile: surface.rock });
    if (n) {
      // Round the head of the stone hangs what is in flower.
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * tau;
        lump(b, dye(b, 'moss', 1.4 + 0.3 * (k % 3), k), 0.2 * sin(a), 0.68 + 0.2 * cos(a), 0.05, 0.15, 0.13,
          0.11, { sides: 6, rows: 3 });
        if (k % 2 === 0) blossom(b, 0.2 * sin(a), 0.68 + 0.2 * cos(a), 0.12, 0.085, dye(b, 'petal', 2.3, k),
          dye(b, 'gold', 2.4), [0, 0.2, 1]);
      }
    } else candles(b, { list: [[-0.26, 0.1, 0.12, 0.2], [0, 0.1, 0.16, 0.28], [0.24, 0.1, 0.11, 0.15]] });
    flowers(b, { list: [[n ? -0.5 : 0.52, 0.14, 0.32, 'petal'], [n ? 0.48 : -0.5, 0.1, 0.28, 'accent']] });
  },
  // Over the road: two stout posts on stones, a curved beam with a roof of its own, the name of the village
  // to be read from both sides, lanterns, and the banner of the crown on either post.
  welcome(b, { half, name, feet }) {
    const timber = dye(b, 'bark', 2),
      gold = dye(b, 'gold', 2.2),
      tall = 4.7,
      rise = (u) => tall + 0.55 * sin(PI * u);
    [-1, 1].forEach((s, k) => {
      const x = s * half,
        y = feet[k];
      pole(b, [[x, y - 0.6, 0, 0.3], [x, y + 1, 0, 0.24], [x, tall * 0.7, 0, 0.21], [x, tall + 0.5, 0, 0.2]],
        timber, { sides: 8 });
      b.at(x, y, 0, 0, () => stones(b, { list: [[0.3, 0.25, 0.75], [-0.32, 0.2, 0.7], [0.05, -0.4, 0.8],
        [0, 0.5, 0.5]] }));
      for (const [h, r] of [[y + 0.75, 0.29], [tall - 0.25, 0.26]]) b.drum(gold, x, 0, [[h - 0.09, r - 0.03],
        [h - 0.04, r], [h + 0.04, r], [h + 0.09, r - 0.03]], { sides: 9, across: 3, tile: surface.gold,
        list: b.fittings });
      knob(b, gold, x, tall + 0.72, 0, 0.36);
      // A brace, the lantern on it, and roses up the post.
      pole(b, [[x, tall - 1.35, 0, 0.09], [x - s * 0.5, tall - 0.6, 0, 0.085], [x - s * 1.15, tall + 0.05, 0,
        0.08]], timber, { sides: 6 });
      b.at(x - s * 0.62, tall - 1.15, 0, 0, () => lantern(b, { size: 1.15 }));
      roses(b, Array.from({ length: 12 }, (_, n) => [x + 0.1 * sin(n * 1.3), mix(y + 0.2, tall - 0.3, n / 11),
        0.1 * cos(n * 1.3)]), { seed: k * 3 + 1, thick: 0.42 });
      b.sheet((u, v) => [x + s * (0.28 + 0.78 * u), mix(tall - 0.15, tall - 2.3 + 0.35 * Math.abs(2 * u - 1),
        v), 0.06 * sin(v * 5 + u * 3)], b.look.cloth, surface.crest, { sub: [4, 6], both: true, flip: s > 0,
        tone: (u, v) => 0.9 + 0.2 * cos(u * 6 + v * 2) });
      pole(b, [[x, tall - 0.12, 0, 0.045], [x + s * 1.16, tall - 0.12, 0, 0.04]], gold, { tile: plain });
    });
    for (const [h, r] of [[-0.02, 0.17], [-1.08, 0.1]]) pole(b, Array.from({ length: 9 }, (_, k) => [mix(-half
      - 0.3, half + 0.3, k / 8), rise(k / 8) + h, 0, r]), timber, { sides: 7 });
    // The board between the two beams.
    const long = Math.min(half * 1.62, lineOf(name, 0.56) + 0.9),
      high = 0.56 * Math.min(1, (long - 0.7) / lineOf(name, 0.56)),
      wood = dye(b, 'pale', 2.2);
    for (const s of [-1, 1]) {
      b.sheet((u, v) => {
        const x = s * (u - 0.5) * long;
        return [x, rise(x / (2 * half) + 0.5) - 0.6 + (v - 0.5) * 0.84, s * 0.07];
      }, wood, surface.wood, { sub: [8, 1], tone: (u, v) => 0.84 + 0.24 * v });
      b.at(0, rise(0.5) - 0.68, 0, s > 0 ? 0 : PI, () => b.at(0, 0, 0.085, 0, () =>
        write(b, name, -lineOf(name, high) / 2 + 0.06, -high * 0.42, high, dye(b, 'soot', 1), b.loose)));
    }
    // A little roof keeps the paint dry.
    for (const s of [-1, 1]) b.shingles((u, v) => {
      const t = s > 0 ? u : 1 - u;
      return [mix(-half - 0.7, half + 0.7, t), rise(t) + 0.12 + 0.5 * v + 0.32 * (2 * t - 1) ** 4,
        s * 0.62 * (1 - v)];
    }, b.look.roof, { cols: 16, rows: 3, thick: 0.07, open: dye(b, 'pale', 2.6) });
    roses(b, Array.from({ length: 13 }, (_, n) => [mix(-half * 0.94, half * 0.94, n / 12), rise(0.03
      + 0.0783 * n)
      + 0.2, 0.04 * sin(n * 2)]), { seed: 2, thick: 0.24 });
  },
  // A table in the open with bread and jugs, benches on both sides and a great cloth against the sun.
  feast(b) {
    b.at(0, 0, 0, 0, () => table(b, { long: 2.7, seats: 3, food: true }));
    b.at(-0.55, 0.88, 0.05, 0.6, () => jug(b, { size: 0.55 }));
    b.at(0.72, 0.88, -0.02, 0.3, () => loaf(b, { size: 0.8 }));
    for (const s of [-1, 1]) {
      plank(b, [-1.25, 0.47, s * 1.02], [1.25, 0.47, s * 1.02], 0.36, 0.09, dye(b, 'pale', 1.9), s + 2);
      for (const x of [-0.95, 0.95]) block(b, dye(b, 'bark', 1.8), x, -0.12, s * 1.02, 0.14, 0.52, 0.3);
    }
    pole(b, [[0, 0, 0, 0.06], [0.03, 2.7, 0, 0.05]], dye(b, 'bark', 2));
    b.drum(dye(b, 'gold', 2.2), 0.03, 0, [[2.72, 0.1], [2.82, 0.1], [3, 0.01]], { sides: 7, across: 2,
      tile: plain });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * tau;
      b.sheet((u, v) => {
        const w = a + (u * tau) / 8,
          r = 1.95 * v * (1 - 0.05 * sin(PI * u));
        return [0.03 + r * sin(w), 2.74 - 0.62 * v * v - (v > 0.9 ? 0.14 * (1 - 0.6 * sin(PI * u)) : 0), r
          * cos(w)];
      }, b.look.stripes[k % 2], surface.fabric, { sub: [2, 5], both: true, tone: (u, v) => 0.86 + 0.2 * v });
    }
  },
  // A cat asleep on a crate with a cushion, where the sun comes first.
  catnap(b) {
    block(b, dye(b, 'pale', 1.8), 0, 0, 0, 0.86, 0.46, 0.7);
    for (const y of [0.06, 0.36]) block(b, dye(b, 'bark', 1.8), 0, y, 0, 0.92, 0.09, 0.76);
    lump(b, b.look.cloth, 0, 0.5, 0, 0.84, 0.17, 0.68, { sides: 9, rows: 4, tile: surface.fabric });
    b.at(0.04, 0.55, 0, 0.5, () => cat(b), 0.92);
  },
  // Flowers against a wall, held by a row of stones, and hollyhocks behind them: a stalk set with blossoms on all
  // sides, smaller to the top.
  border(b, n) {
    const kinds = ['accent', 'petal', 'gold', 'petal'];
    festoons.bed(b, n);
    for (let k = 0; k < 4; k++) {
      const x = -0.84 + 0.55 * k + 0.08 * sin(n + k),
        z = -0.16 - 0.06 * (k % 2),
        h = 1.3 + 0.4 * sin(n * 1.3 + k * 2.1),
        lean = 0.06 * sin(n * 2 + k),
        color = dye(b, kinds[(n + k) % 4], 2.1, n + k);
      bar(b, [x, 0, z], [x + lean, h, z], 0.032, dye(b, 'moss', 1.5), plain);
      for (let q = 0; q < 7; q++) {
        const a = q * 2.4 + k,
          up = q / 6;
        blossom(b, x + lean * up + 0.07 * sin(a), mix(0.5, h, up), z + 0.07 * cos(a), 0.17 - 0.085 * up, color,
          dye(b, 'gold', 2.4), [sin(a), 0.2, cos(a)], 5);
      }
    }
  },
  // Three hives of plaited straw on a bench, under a board, with clover at their feet.
  hives(b) {
    const straw = dye(b, 'straw', 2.3);
    plank(b, [-1.35, 0.5, 0], [1.35, 0.5, 0], 0.62, 0.1, dye(b, 'pale', 1.8), 1);
    for (const x of [-1.05, 1.05]) block(b, dye(b, 'bark', 1.8), x, -0.12, 0, 0.18, 0.54, 0.5);
    [-0.86, 0, 0.86].forEach((x, k) => {
      const h = 0.72 + 0.1 * (k % 2);
      b.sheet((u, v) => {
        const a = u * tau,
          // Ring lies on ring, each a little narrower.
          r = 0.36 * Math.sqrt(max(0.0004, 1 - (v * 0.99) ** 2.6)) * (1 + 0.05 * Math.abs(sin(v * 18)));
        return [x + r * sin(a), 0.5 + h * v, r * cos(a)];
      }, straw, surface.thatch ?? plain, { sub: [12, 14], tone: (u, v) => 0.78
        + 0.34 * Math.abs(sin(v * 18)) });
      lump(b, dye(b, 'soot', 0.9), x, 0.6, 0.34, 0.15, 0.13, 0.08, { sides: 7, rows: 3 });
      b.at(x, 0.5 + h, 0, 0, () => hoop(b, dye(b, 'rope', 2), 0, 0.03, 0.09, 0.05));
      // Bees, as fat as they are welcome.
      for (let q = 0; q < 3; q++) {
        const a = q * 2.1 + k * 1.3;
        lump(b, dye(b, 'gold', 2.4), x + 0.5 * sin(a), 0.85 + 0.3 * sin(q + k), 0.45 + 0.25 * cos(a), 0.07,
          0.06, 0.09, { sides: 5, rows: 3, tile: glow });
      }
    });
    flowers(b, { list: [[-1.1, 0.62, 0.4, 'petal'], [-0.4, 0.72, 0.36, 'accent'], [0.35, 0.66, 0.42, 'petal'],
      [1.05, 0.6, 0.36, 'gold']] });
    b.at(1.75, 0, 0.35, 0.4, () => basket(b, { size: 0.9 }));
  },
  // A swing for two, on a frame as strong as a barn.
  swing(b) {
    const timber = dye(b, 'bark', 2);
    for (const s of [-1, 1]) for (const z of [-0.85, 0.85]) pole(b, [[s * 1.75, -0.3, z, 0.12], [s * 1.55,
      2.75,
      0, 0.09]], timber);
    pole(b, [[-1.85, 2.7, 0, 0.12], [0, 2.64, 0, 0.115], [1.85, 2.7, 0, 0.12]], timber, { sides: 7 });
    for (const [x, sway] of [[-0.72, 0.3], [0.72, -0.12]]) {
      for (const s of [-1, 1]) bar(b, [x + s * 0.27, 2.62, 0], [x + s * 0.27, 0.62, sway], 0.035,
        dye(b, 'rope', 2.1), plain);
      plank(b, [x - 0.36, 0.62, sway], [x + 0.36, 0.62, sway], 0.3, 0.07, dye(b, 'fruit', 1.6), 2);
    }
  },
};
