// One work in every village that no other kind of land has: its mill, its lighthouse, its press. Seen from
// the road before the first roof. All stand on y = 0, look along +z and keep within ROOM.pride of
// tables/villages.js.
import { windmill } from '../cottages.js';
import { banner, casement, door } from '../fittings.js';
import { gable, pediment, spire } from '../joinery.js';
import { FRUIT } from '../tables/villages.js';
import { props } from '../squares.js';
import { bar, cos, glow, knob, lump, mix, pane, PI, plain, sin, surface, tau, abs, sqrt, max,
  round, arch } from './kit.js';
import { block, cask, dye, fruit, jug, ladder, lantern, pole, toadstools,
  wheel } from './things.js';
import { hipped, hung, lit, paperLantern } from './abodes.js';
import { wishes } from './cabins.js';
import { totem } from './wayside.js';

const wood = { tile: surface.wood };
// A round wall in courses, with bands of colour: [[y0, r0], [y1, r1]].
const tube = (b, color, profile, o = {}) => b.drum(color, 0, 0, profile, { sides: 16, across: 8,
  tile: surface.wall,
  ...o });

// A lantern that hangs down from a place overhead.
function lanternAt(b, x, y, z, size) {
  bar(b, [x, y + 0.05, z], [x, y - 0.35, z], 0.03, dye(b, 'rope', 1.8), plain);
  b.at(x, y - 0.35 - 0.62 * size, z, 0, () => lantern(b, { size }));
}

export const prides = {
  // ——— Green hills ——— The mill.
  mill: (b) => b.at(0, 0, 0, 0, () => windmill(b, [1, 1.6, 2.2].map((step) => dye(b, 'moss', step))), 0.96),
  // ——— Old wood ——— A house under a red cap, so old that nobody knows who first knocked at its stem.
  hollow(b) {
    const lean = (y) => [0.05 * y * y * 0.35, -0.02 * y * y * 0.5],
      at = (a, y, r) => {
        const [x, z] = lean(y);
        return [x + r * sin(a), y, z + r * cos(a)];
      },
      stem = (y) => 1.12 + 0.6 * max(0, 1 - y / 1.7) ** 1.5 + 0.22 * max(0, (y - 2.6) / 1.6) ** 2,
      pale = dye(b, 'linen', 2.1),
      red = dye(b, 'fruit', 1.7);
    b.sheet((u, v) => at(u * tau, -0.3 + 4.7 * v, stem(4.4 * v) * (1 + 0.03 * sin(u * tau * 7))), pale,
      surface.plaster, { across: 5, rise: 3, sub: [4, 3], tone: (u, v) => 0.62 + 0.4 * v
        + 0.1 * sin(u * 130) });
    // The cap: over the shoulder and down to a rolled brim.
    const cap = (a, v, out = 0) => {
        const q = v * 1.62,
          wave = 1 + 0.035 * sin(3 * a + 1) * v + 0.02 * sin(7 * a) * v,
          r = (3.15 * sin(q) ** 0.9 + out * sin(q)) * wave;
        return at(a, 3.75 + (3.15 + out) * cos(q) * (1 + 0.1 * (1 - v)) + 0.1 * sin(5 * a) * v * v, max(r,
          0.01));
      },
      rows = 6;
    b.sheet((u, v) => cap(-u * tau, v), red, surface.leather, { across: 7, rise: 2, sub: [4, rows],
      tone: (u, v) => 1.28 - 0.62 * v * v + 0.06 * sin(u * 40 + v * 9) });
    // Gills run in from the brim, and what light there is in the house falls on them.
    b.sheet((u, v) => {
      const p = cap(u * tau, 1),
        q = at(u * tau, 4.35, 1.2);
      return [mix(p[0], q[0], v), mix(p[1], q[1], v ** 0.6) + 0.05 * sin(v * PI), mix(p[2], q[2], v)];
    }, dye(b, 'lamp', 2.2), glow, { across: 1, sub: [60, 3], flip: true,
      tone: (u, v) => 0.3 + 0.24 * v + 0.13 * (round(u * 60) % 2) });
    b.sheet((u, v) => at(u * tau, 3.55 - 0.42 * v ** 1.6 + 0.07 * sin(u * tau * 9) * v, 1.22 + 0.62 * v),
      pale,
      surface.fabric, { across: 4, sub: [9, 2], both: true, tone: (u, v) => 0.8 + 0.25 * v });
    // Spots as big as plates, each a flake that stands a little proud.
    for (let k = 0; k < 17; k++) {
      const a = k * 2.4 + 0.3,
        v = 0.16 + 0.75 * sqrt((k + 0.4) / 17),
        size = 0.15 + 0.07 * sin(k * 5.1);
      b.sheet((p, q) => {
        const w = p * tau,
          // Not quite down to a point, for a point faces nowhere and would be black.
          r = size * (0.03 + 0.97 * q) * (1 + 0.16 * sin(w * 3 + k));
        return cap(a + (r * sin(w)) / max(0.3, sin(v * 1.6)), v + r * 0.62 * cos(w), 0.09 * (1 - q ** 4));
      }, dye(b, 'linen', 2.5), plain, { sub: [11, 2], list: b.loose, flip: true,
        tone: (p, q) => 1.05 - 0.22 * q ** 3 - 0.1 * sin(p * tau) });
    }
    // Somebody lives here: a door, round windows up the stair of brackets, a crooked pipe.
    const timber = dye(b, 'wood', 1.4),
      set = (a, y, fn) => {
        const [x, , z] = at(a, y, stem(y) - 0.06);
        b.at(x, y, z, a, fn);
      };
    set(0, 0.12, () => {
      door(b, 0, 0, 0.12, 0.95, 1.35, { color: dye(b, 'moss', 1.5), frame: timber, trim: dye(b, 'gold',
        1.8) });
      b.sheltered(() => block(b, dye(b, 'rock', 2.2), 0, -0.4, 0.55, 1.5, 0.42, 0.8, { tile: surface.wall }));
      lanternAt(b, 0.85, 1.9, 0.35, 0.8);
    });
    for (const [a, y, w] of [[1.15, 1.15, 0.6], [-0.95, 2.35, 0.55], [0.55, 2.75, 0.5], [2.6, 2.1, 0.6]])
      set(a, y, () => casement(b, 0, 0, 0.06, w, w * 0.7, { arch: w * 0.42, frame: timber,
        tint: b.look.glass }));
    for (let k = 0; k < 8; k++) {
      const a = -2.9 + k * 0.29,
        y = 0.3 + 0.27 * k,
        round = (u, r, low) => [0.56 * r * sin((u - 0.5) * PI), low, 0.68 * r * cos((u - 0.5) * PI)];
      set(a, y, () => {
        // A bracket of the stem's own flesh: flat above, and rounded back to the wall below.
        const flesh = dye(b, 'pale', 2 + 0.3 * (k % 2), k + 1);
        b.sheet((u, v) => round(u, v, 0.03 * v), flesh, plain, { sub: [7, 2], flip: true,
          tone: (u, v) => 1 - 0.3 * v * v * (0.7 + 0.3 * sin(u * 30)) });
        b.sheet((u, v) => round(u, 1 - 0.75 * v, 0.03 - 0.26 * v ** 0.7), red, plain, { sub: [7, 2],
          flip: true, tone: (u, v) => 0.95 - 0.5 * v });
      });
    }
    b.sweep([[...cap(2.5, 0.42, -0.3), 0.2], [...cap(2.5, 0.42, 0.55), 0.19], [...cap(2.35, 0.36, 1.05),
      0.17]],
      dye(b, 'iron', 1.8), { tile: surface.armor, sides: 8 });
    b.smoke(...cap(2.35, 0.36, 1.25));
    lanternAt(b, ...cap(0.62, 0.97), 1.25);
    toadstools(b, { list: [[2.1, 0.9, 1.5], [2.5, 0.1, 0.9], [-1.9, 1.2, 1.1], [-2.35, 0.5, 0.65], [1.75,
      1.75, 0.6]] });
  },
  // ——— Amber wood ——— The press. In autumn the whole village smells of it.
  press(b) {
    const oak = dye(b, 'wood', 1.6),
      c = b.look;
    b.box(dye(b, 'rock', 2), 0, -0.5, 0, 4.4, 0.75, 3.8, { tile: surface.wall, top: [4.2, 3.6], cell: 1.3 });
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      bar(b, [x * 1.85, 0.2, z * 1.5], [x * 1.85, 3, z * 1.5], 0.26, oak);
      b.sweep([[x * 1.85, 2.2, z * 1.5, 0.08], [x * 1.4, 2.75, z * 1.5, 0.08], [x * 1, 2.95, z * 1.5,
        0.07]], oak, wood);
    }
    const roof = gable(b, { half: 2.4, len: 4.4, eave: 2.85, ridge: 4.9, color: c.roof, trim: oak, cols: 9,
      rows: 6,
      sway: 0.2, kick: 0.35, moss: dye(b, 'moss', 1.7), mossy: 0.12 });
    for (const s of [-1, 1]) pediment(b, roof, s * 1.55, s, 2.95, dye(b, 'pale', 1.7), surface.wood, 0.2);
    // The basket under the great screw.
    b.at(0, 0.25, 0.2, 0, () => {
      block(b, dye(b, 'stone', 2.2), 0, 0, 0, 2.3, 0.35, 2, { tile: surface.rock });
      for (let k = 0; k < 16; k++) {
        const a = (k * tau) / 16;
        bar(b, [0.72 * sin(a), 0.32, 0.72 * cos(a)], [0.74 * sin(a), 1.35, 0.74 * cos(a)], 0.17, dye(b,
          'pale', 1.8 +
          0.3 * (k % 2), k + 1));
      }
      for (const h of [0.5, 1.15]) b.drum(dye(b, 'iron', 1.8), 0, 0, [[h, 0.85], [h + 0.11, 0.85]],
        { sides: 14,
        across: 4, tile: surface.armor });
      b.drum(dye(b, 'fruit', 1.8), 0, 0, [[1.2, 0.66], [1.42, 0.5], [1.5, 0]], { sides: 10, across: 4,
        tile: surface.leaves });
      b.drum(oak, 0, 0, [[1.5, 0.62], [1.7, 0.6], [1.72, 0.1]], { sides: 12, across: 3, ...wood });
      b.drum(dye(b, 'iron', 2), 0, 0, Array.from({ length: 9 }, (_, k) => [1.7 + k * 0.13, k % 2 ? 0.15
        : 0.1]),
        { sides: 8, tile: plain });
      bar(b, [-1.7, 2.35, 0], [1.7, 2.35, 0], 0.16, dye(b, 'pale', 2));
      for (const s of [-1, 1]) knob(b, dye(b, 'gold', 2), s * 1.72, 2.35, 0, 0.26);
      b.liquid((u, v) => [(u - 0.5) * 0.16, 0.32 - 0.34 * v * v, 1.02 + 0.2 * v], 'fall',
        { color: FRUIT.cider,
        wide: 0.2,
        long: 0.5, sub: [1, 3] });
    });
    // The stone that rolls in its trough, and a heap of apples.
    for (const [x, z, l] of [[-1.7, 2.35, 0.4], [-1.05, 2.5, 0.35]]) b.at(x, 0, z, l, () => cask(b,
      { size: 1.2 }));
    b.at(-1.4, 0.95, 2.35, 0.2, () => cask(b, { size: 1.05, lying: true }));
    b.at(1.55, 0, 2.3, 0, () => fruit(b, { kind: 'apple', family: 'fruit', list: Array.from({ length: 16 },
      (_, k) => {
      const r = 0.12 * sqrt(k) * 1.5;
      return [r * sin(k * 2.4), r * cos(k * 2.4), 0.3 + 0.06 * (k % 3)];
    }) }));
    wheel(b, { r: 0.7, painted: 'gold' });
    hung(b, -1.85, 2.5, 1.95, 0.8);
  },
  // ——— Blossom vale ——— Whoever goes through it with a light leaves his troubles on the other side.
  lanternGate(b) {
    const red = dye(b, 'accent', 1.2),
      dark = dye(b, 'wood', 0.7),
      gold = dye(b, 'gold', 2.2);
    for (const s of [-1, 1]) {
      b.drum(dye(b, 'stone', 2), s * 1.75, 0, [[-0.3, 0.55], [0.35, 0.48], [0.4, 0.34]], { sides: 8,
        across: 4,
        tile: surface.rock });
      pole(b, [[s * 1.75, 0.3, 0, 0.25], [s * 1.68, 5.1, 0, 0.21]], red, { sides: 9 });
      for (const z of [-1, 1]) b.sweep([[s * 1.75, -0.1, z * 0.95, 0.13], [s * 1.73, 1.9, z * 0.2, 0.1]],
        red, wood);
      for (const h of [1.95, 4.6]) b.drum(gold, s * (1.73 - 0.01 * h), 0, [[h, 0.27], [h + 0.16, 0.27]],
        { sides: 9,
        across: 3, tile: surface.gold });
    }
    b.sweep([[-2.35, 4.02, 0, 0.13], [0, 3.95, 0, 0.16], [2.35, 4.02, 0, 0.13]], red, { ...wood,
      squash: 1.2 });
    b.box(dark, 0, 4.12, 0, 1.15, 0.85, 0.22, { ...wood, cell: 2 });
    b.sheet((u, v) => [(u - 0.5) * 0.95, 4.2 + 0.68 * v, 0.13], b.look.cloth, surface.crest, { crop: [0.12,
      0.12, 0.88, 0.9] });
    b.at(0, 0, 0, 0, () => hipped(b, { a: 3, r: 1.5, a1: 2.1, r1: 0.05, eave: 5.1, top: 6.35,
      color: b.look.roof, trim: dark,
      lift: 0.75, cols: 11, rows: 4, gilt: gold }));
    b.sweep([[-2.75, 6.85, 0, 0.03], [-2.35, 6.5, 0, 0.12], [0, 6.38, 0, 0.15], [2.35, 6.5, 0, 0.12], [2.75,
      6.85, 0, 0.03]],
      b.look.roof, { tile: surface.roof, sides: 6 });
    for (const [x, size] of [[-1.05, 1.1], [0, 1.6], [1.05, 1.1]]) paperLantern(b, x, 3.85, 0, size, x
      ? 'cloth' : 'accent');
    // A sleeping stone fox on either side.
    for (const s of [-1, 1]) b.at(s * 2.25, 0, 0.9, -s * 0.3, () => {
      const pale = dye(b, 'stone', 2.6);
      block(b, dye(b, 'stone', 1.8), 0, -0.2, 0, 0.75, 0.6, 0.9, { tile: surface.rock });
      lump(b, pale, 0, 0.75, -0.08, 0.5, 0.75, 0.62, { tile: surface.rock, sides: 9, rows: 5 });
      b.sweep([[0, 0.95, 0, 0.2], [0, 1.28, 0.08, 0.19], [0, 1.3, 0.26, 0.11], [0, 1.25, 0.42, 0.035]], pale,
        { tile: surface.rock, sides: 7 });
      for (const q of [-1, 1]) b.sweep([[q * 0.1, 1.36, 0.06, 0.07], [q * 0.13, 1.64, 0.03, 0.008]], pale,
        { tile: plain });
      b.sweep([[0, 0.5, -0.3, 0.08], [s * 0.35, 0.7, -0.45, 0.15], [s * 0.42, 1.15, -0.4, 0.13], [s * 0.3,
        1.5, -0.35, 0.02]],
        pale, { tile: surface.rock, sides: 7 });
      b.sheet((u, v) => [0.21 * sin((u - 0.5) * 5), 1.02 - 0.16 * v, 0.16 + 0.1 * cos((u - 0.5) * 5)
        + 0.05 * v], red,
        surface.fabric, { sub: [8, 1], both: true });
    });
  },
  // ——— Lark moor ——— Doves live better here than most people.
  dovecote(b) {
    const stone = b.look.stone,
      white = dye(b, 'linen', 2.6);
    tube(b, stone, [[-0.4, 2.1], [0.4, 1.95], [2.6, 1.68], [4.7, 1.55]]);
    for (const h of [2.5, 4.55]) tube(b, dye(b, 'rock', 2.6), [[h, 1.72 - 0.03 * h], [h + 0.05, 1.92
      - 0.03 * h],
      [h + 0.22, 1.92 - 0.03 * h], [h + 0.24, 1.6]], { tile: surface.rock });
    // Doors for two hundred, in three rows.
    for (let j = 0; j < 3; j++) for (let k = 0; k < 11; k++) {
      const a = ((k + 0.5 * (j % 2)) * tau) / 11;
      b.at(0, 2.95 + 0.52 * j, 0, a, () => {
        const r = 1.655 - 0.022 * j;
        b.sheet((u, v) => [(u - 0.5) * 0.27, 0.27 * v * (0.75 + 0.25 * sin(PI * u)) * 1.3, r], dye(b,
          'soot', 0.8), plain,
          { sub: [4, 1] });
        bar(b, [-0.2, -0.03, r + 0.08], [0.2, -0.03, r + 0.08], 0.075, dye(b, 'pale', 2));
      });
    }
    spire(b, { from: 4.75, to: 7.1, r: 2.05, color: dye(b, 'thatch', 1.9), sides: 26, rows: 5, bell: 1.12,
      tile: surface.hair, thick: 0.17, moss: dye(b, 'moss', 1.7), mossy: 0.2 });
    b.at(0, 7, 0, 0, () => {
      b.drum(white, 0, 0, [[0, 0.42], [0.7, 0.4]], { sides: 8, across: 8, tile: surface.wood });
      for (let k = 0; k < 4; k++) b.at(0, 0.12, 0, (k * tau) / 4, () => b.sheet((u, v) => [(u - 0.5) * 0.3,
        0.42 * v *
        (0.7 + 0.3 * sin(PI * u)), 0.41], dye(b, 'soot', 0.8), plain, { sub: [4, 1] }));
      spire(b, { from: 0.68, to: 1.6, r: 0.68, color: b.look.roof, sides: 12, rows: 3, thick: 0.07,
        tile: surface.wood });
      knob(b, dye(b, 'gold', 2.3), 0, 1.72, 0, 0.26);
    });
    door(b, 0, 0.12, 1.98, 0.95, 1.5, { color: b.look.cloth, frame: dye(b, 'rock', 2.6),
      frameTile: surface.rock });
    // Doves on the ledge, on the roof and in the air.
    const dove = (x, y, z, yaw, fly = 0) => b.at(x, y, z, yaw, () => {
      b.sweep([[0, 0.02, -0.34, 0.02], [0, 0.08, -0.16, 0.08], [0, 0.13, 0, 0.11], [0, 0.22, 0.12, 0.07],
        [0, 0.29, 0.17, 0.065],
        [0, 0.28, 0.25, 0.012]], white, { tile: plain, sides: 6 });
      for (const s of [-1, 1]) b.sheet((u, v) => [s * (0.06 + (fly ? 0.5 * v : 0.05)), 0.16 + (fly
        ? 0.32 * v : -0.05 * v),
        0.08 - 0.3 * u - (fly ? 0.05 : 0.12) * v], dye(b, 'linen', fly ? 2.8 : 2), plain, { sub: [2, 2],
          both: true });
    });
    for (let k = 0; k < 7; k++) dove(1.98 * sin(k * 1.1), 4.78, 1.98 * cos(k * 1.1), k * 2.3);
    for (let k = 0; k < 4; k++) dove(1.4 * sin(k * 1.7 + 0.4), 0.02, 2.5 + 0.35 * cos(k * 2), k * 1.9);
    for (let k = 0; k < 5; k++) dove(3 * sin(k * 1.3 + 0.5), 6.4 + 0.5 * k, 2.6 * cos(k * 1.3 + 0.5),
      k * 1.3 + 2, 1);
  },
  // ——— Mist fen ——— The house of the eel wardens stands in a cage of its own baskets.
  eelweir(b) {
    const pile = dye(b, 'bark', 1.5);
    for (let k = 0; k < 6; k++) {
      const a = (k * tau) / 6 + 0.5;
      pole(b, [[2.05 * sin(a), -0.5, 2.05 * cos(a), 0.17], [1.75 * sin(a + 0.1), 2, 1.75 * cos(a + 0.1),
        0.15],
        [1.55 * sin(a), 4.4, 1.55 * cos(a), 0.11]], pile, { tile: surface.bark, sides: 7 });
    }
    b.drum(dye(b, 'wood', 1.7), 0, 0, [[1.95, 1.4], [2.02, 2.25], [2.14, 2.25], [2.15, 0]], { sides: 12,
      across: 5, ...wood });
    b.drum(dye(b, 'straw', 1.5), 0, 0, [[2.1, 1.5], [3, 1.62], [3.95, 1.5]], { sides: 14, across: 7,
      tile: surface.hair,
      tone: (u, v) => 0.75 + 0.3 * abs(sin(v * 16)) });
    b.at(0, 2.18, 1.56, 0, () => pane(b, 0.85, 1.35, { light: lit(b, 1.9), frame: pile, thick: 0.15,
      tile: surface.bark }));
    spire(b, { from: 3.75, to: 7.3, r: 2.4, color: dye(b, 'thatch', 1.6), sides: 26, rows: 5, bell: 1.05,
      tile: surface.hair,
      thick: 0.2, ragged: 1, moss: dye(b, 'moss', 1.8), mossy: 0.35 });
    b.at(0.9, 0, 2.55, 0, () => ladder(b, { long: 2.4, rungs: 7 }), 1, -0.22);
    // Baskets as long as a man hang to dry, and one lies open on the ground.
    const trap = (x, y, z, lean, yaw) => b.at(x, y, z, yaw, () => {
      const straw = dye(b, 'straw', 2, yaw * 3 + 5);
      b.drum(straw, 0, 0, [[-1.6, 0.02], [-1.5, 0.12], [-0.9, 0.3], [-0.3, 0.24], [0, 0.36]], { sides: 9,
        across: 4,
        tile: surface.hair, tone: (u, v) => 0.75 + 0.3 * abs(sin(v * 9)) });
      for (const [h, r] of [[-0.9, 0.31], [-0.3, 0.25], [0, 0.37]]) b.sweep(Array.from({ length: 9 }, (_,
        k) => [r *
        sin((k * tau) / 8), h, r * cos((k * tau) / 8), 0.035]), dye(b, 'bark', 1.8), { tile: plain,
          sides: 4 });
    }, 1, lean);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.26 + 1;
      trap(2.3 * sin(a), 2, 2.3 * cos(a), 0, k);
    }
    trap(-1.5, 0.32, 2.4, 1.5, 0.6);
    for (let k = 0; k < 6; k++) b.sweep([[1.7 * sin(k + 0.3), 0.05, 1.7 * cos(k + 0.3), 0.05], [2 * sin(k
      + 0.3), 0.7, 2 *
      cos(k + 0.3), 0.045], [1.9 * sin(k + 0.4), 1.5 + 0.2 * (k % 2), 1.9 * cos(k + 0.4), 0.01]], dye(b,
        'leaf', 1.8, k + 1),
      { tile: plain, sides: 4 });
    b.at(0, 1.85, 0.4, 0, () => lantern(b, { size: 1.3 }));
    hung(b, -0.95, 3.35, 2, 1);
  },
  // ——— Gull coast ——— The light that brings them home.
  beacon(b) {
    const white = dye(b, 'linen', 2.6),
      band = b.look.cloth,
      brass = dye(b, 'brass', 2.1);
    b.drum(dye(b, 'rock', 2.1), 0, 0, [[-0.5, 2.7], [0.5, 2.45], [0.55, 1.9]], { sides: 11, across: 8,
      tile: surface.wall });
    const r = (y) => 1.75 - 0.075 * y - 0.35 * Math.max(0, 1 - y) ** 2 * -0.4;
    for (let k = 0; k < 6; k++) {
      const [p, q] = [0.5 + k * 1.2, 0.5 + (k + 1) * 1.2];
      tube(b, k % 2 ? band : white, [[p, r(p)], [q, r(q)]], { tile: surface.plaster,
        tone: () => (k % 2 ? 0.4 : 0.88) });
    }
    const top = 7.7;
    b.drum(dye(b, 'wood', 1.5), 0, 0, [[top - 0.35, 1.15], [top, 1.75], [top + 0.14, 1.78], [top + 0.15,
      0]], { sides: 14,
      across: 7, ...wood });
    for (let k = 0; k < 14; k++) {
      const a = (k * tau) / 14;
      bar(b, [1.66 * sin(a), top + 0.1, 1.66 * cos(a)], [1.66 * sin(a), top + 0.75, 1.66 * cos(a)], 0.06,
        white, plain);
    }
    b.sweep(Array.from({ length: 15 }, (_, k) => [1.66 * sin((k * tau) / 14), top + 0.78,
      1.66 * cos((k * tau) / 14), 0.05]),
      white, { tile: plain });
    b.drum(dye(b, 'lamp', 2.4), 0, 0, [[top + 0.1, 0.78], [top + 1.35, 0.78]], { sides: 10, across: 10,
      tile: glow,
      tone: (u, v) => 0.7 + 0.35 * sin(PI * v) });
    for (let k = 0; k < 10; k++) {
      const a = ((k + 0.5) * tau) / 10;
      bar(b, [0.82 * sin(a), top + 0.1, 0.82 * cos(a)], [0.82 * sin(a), top + 1.4, 0.82 * cos(a)], 0.08,
        brass, surface.gold);
    }
    spire(b, { from: top + 1.35, to: top + 2.75, r: 1.15, color: dye(b, 'patina', 1.7), sides: 12, rows: 4,
      bell: 1.3,
      thick: 0.05, tile: surface.wood });
    knob(b, brass, 0, top + 2.85, 0, 0.4);
    b.light(0, top + 0.8, 0, dye(b, 'lamp', 2.2));
    door(b, 0, 0.55, r(1) + 0.02, 1, 1.6, { color: band, frame: dye(b, 'rock', 2.4),
      frameTile: surface.rock });
    for (const [a, y] of [[0.5, 3.1], [-0.6, 4.6], [0.35, 6]]) b.at(0, 0, 0, a, () => b.at(0, y, r(y)
      - 0.02, 0,
      () => pane(b, 0.45, 0.7, { light: lit(b, 1.9), frame: brass, thick: 0.1, tile: surface.gold })));
    for (let k = 0; k < 4; k++) block(b, dye(b, 'stone', 2.2, k + 1), 0, -0.3, 2.95 - 0.28 * k - 0.1, 1.5,
      0.42 + 0.14 * k, 0.4,
      { tile: surface.wall });
    // Gulls.
    for (const [x, y, z] of [[1.45, top + 0.86, 0.8], [-1.2, 0.6, 2.05], [-1.62, top + 0.86, -0.3]]) b.at(x,
      y, z, x * 2, () => {
      b.sweep([[0, 0.12, -0.36, 0.02], [0, 0.14, -0.1, 0.11], [0, 0.18, 0.08, 0.13], [0, 0.34, 0.2, 0.075],
        [0, 0.36, 0.28, 0.05],
        [0, 0.33, 0.42, 0.01]], white, { tile: plain, sides: 6 });
      for (const s of [-1, 1]) b.sheet((u, v) => [s * (0.1 + 0.02 * u), 0.26 - 0.13 * v, 0.1 - 0.5 * u],
        dye(b, 'stone', 2),
        plain, { sub: [2, 1], both: true });
    });
  },
  // ——— Tawny reach ——— The pole that tells the hour with its shadow, and the feast with its horns.
  sunpole(b) {
    const c = b.look,
      gold = dye(b, 'gold', 2.2);
    b.drum(dye(b, 'rock', 2.2), 0, 0, [[-0.3, 1.9], [0.3, 1.8], [0.32, 1.45], [0.62, 1.4], [0.64, 0.3]],
      { sides: 12,
      across: 8, tile: surface.wall });
    const bands = [dye(b, 'accent', 1.6), dye(b, 'linen', 2.5), c.cloth, dye(b, 'gold', 2), dye(b, 'soot',
      1.6)];
    for (let k = 0; k < 14; k++) b.drum(k % 3 === 2 ? dye(b, 'bark', 2) : bands[k % 5], 0, 0,
      [[0.5 + k * 0.42, 0.34 - 0.012 * k], [0.92 + k * 0.42, 0.33 - 0.012 * k]], { sides: 9, across: 3,
        tile: k % 3 === 2 ? surface.bark : plain, tone: () => 0.92 });
    // The sun with sixteen rays, seen from both sides.
    b.at(0, 7.4, 0, 0, () => {
      for (const s of [0, PI]) b.at(0, 0, 0, s, () => {
        b.sheet((u, v) => [0.85 * v * sin(-u * tau), 0.85 * v * cos(u * tau), 0.05 + 0.2 * (1 - v * v)],
          gold, surface.gold,
          { sub: [18, 3] });
        for (const q of [-1, 1]) b.sweep([[q * 0.5, 0.2, 0.17, 0.03], [q * 0.28, 0.3, 0.22, 0.05],
          [q * 0.12, 0.16, 0.24, 0.02]],
          dye(b, 'bark', 1), { tile: plain });
        b.sweep([[-0.3, -0.24, 0.2, 0.02], [0, -0.38, 0.2, 0.045], [0.3, -0.24, 0.2, 0.02]], dye(b, 'bark',
          1), { tile: plain });
      });
      for (let k = 0; k < 16; k++) {
        const a = (k * tau) / 16,
          l = k % 2 ? 1.25 : 1.62;
        b.sheet((u, v) => {
          const w = (u - 0.5) * 0.3 * (1 - v),
            r = mix(0.8, l, v);
          return [r * sin(a) + w * cos(a), r * cos(a) - w * sin(a), 0];
        }, k % 2 ? dye(b, 'accent', 1.8) : gold, surface.gold, { both: true });
      }
    });
    for (const s of [-1, 1]) pole(b, [[0, 5.2, 0, 0.14], [s * 0.7, 5.35, 0, 0.13], [s * 1.25, 5.9, 0, 0.09],
      [s * 1.2, 6.7, 0,
      0.015]], dye(b, 'bone', 2.3), { tile: plain, sides: 7 });
    // Streamers run down to stones.
    for (let k = 0; k < 8; k++) {
      const a = ((k + 0.5) * tau) / 8,
        [x, z] = [2.3 * sin(a), 2.3 * cos(a)];
      b.sheet((u, v) => {
        const w = (u - 0.5) * 0.24,
          r = 0.3 + 2 * v;
        return [r * sin(a) + w * cos(a), 5.1 - 4.75 * v - 0.5 * sin(PI * v), r * cos(a) - w * sin(a)];
      }, bands[k % 4], surface.fabric, { sub: [1, 8], both: true });
      b.rock(x, 0.18, z, 0.55, 0.5, 0.5, k, dye(b, 'rock', 2.4, k + 1), true);
    }
    for (const [x, z, s] of [[-1.1, 1.25, 1.3], [1.15, 1.2, 1.1]]) b.at(x, 0.3, z, x, () => jug(b,
      { size: s, family: 'accent' }));
  },
  // ——— Painted canyons ——— Every family has set a jar on it when a child was born.
  jarTower(b) {
    b.drum(dye(b, 'wall', 1.8), 0, 0, [[-0.4, 2.15], [0.5, 2], [0.62, 2.04], [0.7, 1.6]], { sides: 12,
      across: 7,
      tile: surface.plaster });
    const dyes = ['roof', 'accent', 'linen', 'gold', 'cloth', 'patina'];
    let y = 0.62;
    [[1.28, 1.75], [1.02, 1.45], [0.8, 1.25], [0.62, 1.05], [0.46, 0.9], [0.32, 0.75]].forEach(([r, h],
      k) => {
      const color = dye(b, dyes[k], 1.9, k + 1);
      b.drum(color, 0, 0, [[y, r * 0.62], [y + h * 0.25, r * 0.95], [y + h * 0.55, r], [y + h * 0.82,
        r * 0.62], [y + h * 0.9,
        r * 0.5], [y + h, r * 0.66]], { sides: 14, across: 7, tile: surface.plaster });
      // Each has its own pattern: teeth, waves or suns.
      const n = 10 - k,
        light = dye(b, k % 2 ? 'linen' : 'gold', 2.4);
      for (let j = 0; j < n; j++) b.at(0, y + h * 0.36, 0, (j * tau) / n, () => {
        if (k % 3 === 0) b.sheet((u, v) => [(u - 0.5) * r * 0.55 * (1 - v), h * 0.26 * v, r * 1.012], light,
          plain);
        else if (k % 3 === 1) b.sheet((u, v) => [(u - 0.5) * r * 0.36 * sin(PI * v), h * 0.24 * v,
          r * 1.015], light, plain,
          { sub: [1, 4] });
        else b.sheet((u, v) => [0.11 * v * sin(-u * tau) * r * 1.6, h * 0.12
          + 0.11 * v * cos(u * tau) * r * 1.6, r * 1.02],
          light, plain, { sub: [8, 1] });
      });
      for (const s of [-1, 1]) if (k < 4) b.sweep([[s * r * 0.55, y + h * 0.92, 0, 0.05], [s * r * 1.05, y
        + h * 0.95, 0, 0.055],
        [s * r * 1.02, y + h * 0.66, 0, 0.05]], color, { tile: surface.plaster, sides: 5 });
      y += h * 0.97;
    });
    b.fire(0, y + 0.05, 0, 0.55);
    b.light(0, y + 0.5, 0, dye(b, 'lamp', 1.7));
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9 + 0.2;
      b.at(1.72 * sin(a), 0.62, 1.72 * cos(a), a, () => jug(b, { size: 0.8 + 0.25 * (k % 3),
        family: dyes[(k * 2) % 6] }));
    }
    for (const s of [-1, 1]) b.at(s * 1.3, 0.62, 1.5, 0, () => ladder(b, { long: 2, rungs: 5 }), 1, -0.3);
  },
  // ——— Ash ——— It breathes. All night one hears it breathe.
  bellowsTower(b) {
    const dark = b.look.stone,
      iron = dye(b, 'iron', 1.6),
      brass = dye(b, 'brass', 1.9);
    b.box(dark, 0, -0.5, 0, 4, 3.4, 3.6, { tile: surface.wall, top: [3.1, 2.8], cell: 1.4, bulge: 0.06 });
    b.box(dark, 0, 2.85, 0, 2.4, 5.2, 2.2, { tile: surface.wall, top: [1.35, 1.25], cell: 1.3 });
    for (const [h, w, d] of [[2.75, 3.3, 3], [5.2, 2.15, 2], [7.75, 1.75, 1.65]]) b.box(iron, 0, h, 0, w,
      0.26, d,
      { tile: surface.armor, cell: 1.2 });
    b.fire(0, 7.95, 0, 1.1, undefined);
    b.smoke(0, 8.6, 0);
    b.bellows(0, 8.1, 0);
    // The mouth, with teeth.
    b.at(0, 0.25, 1.72, 0, () => {
      arch(b, dye(b, 'rock', 2.2), 0.8, 0.75, { thick: 0.34, deep: 0.6, count: 9, tile: surface.rock,
        key: brass });
      b.sheet((u, v) => [(u - 0.5) * 1.6, v * (0.75 + 0.8 * sin(PI * u)), -0.1], dye(b, 'lamp', 1.1), glow,
        { sub: [8, 2],
        tone: (u, v) => 0.95 - 0.45 * v });
      for (let k = 0; k < 5; k++) bar(b, [-0.64 + k * 0.32, 0, 0.18], [-0.64 + k * 0.32, 0.7
        + 0.5 * sin(PI * (k + 0.5) / 5), 0.18],
        0.07, iron, plain);
      b.light(0, 0.9, 0.8, dye(b, 'lamp', 1.2));
    });
    // Two bellows as large as boats, one full and one empty.
    for (const s of [-1, 1]) b.at(s * 2.1, 0.75, 0.1, 0, () => {
      const open = s > 0 ? 0.85 : 0.4;
      for (const q of [0, 1]) b.sheet((u, v) => {
        const w = 0.62 * sin(PI * (0.12 + 0.75 * v)) ** 0.7;
        return [(2 * u - 1) * w * 0.8, q * open * (1 - v) + 0.12 * v, 1.05 - 2.1 * v];
      }, dye(b, 'wood', 1.8), surface.wood, { sub: [2, 5], both: true });
      b.sheet((u, v) => {
        const a = u * 2 - 1,
          t = abs(a),
          side = a < 0 ? -1 : 1,
          w = 0.62 * sin(PI * (0.12 + 0.75 * t)) ** 0.7,
          fold = 0.07 * sin(v * PI * 5);
        return [side * (w * 0.8 + fold), v * (open * (1 - t) + 0.12 * t), 1.05 - 2.1 * t];
      }, dye(b, 'accent', 1.1), surface.leather, { sub: [14, 8], both: true });
      b.sweep([[0, 0.06, -1.05, 0.1], [-s * 0.4, 0.1, -1.4, 0.12], [-s * 0.95, 0.2, -1.3, 0.12]], brass,
        { tile: surface.gold });
      block(b, dye(b, 'rock', 1.6), 0, -1, 0, 0.9, 0.98, 1.3, { tile: surface.wall });
      bar(b, [0, open, 1], [0, open + 0.5, 1.7], 0.1, dye(b, 'wood', 1.3));
    });
    for (const s of [-1, 1]) b.sweep([[s * 1.25, 2.2, 1.35, 0.12], [s * 1.3, 3.6, 1.1, 0.12], [s * 0.8, 4.4,
      0.95, 0.12],
      [s * 0.75, 5.3, 0.9, 0.12]], brass, { tile: surface.gold, sides: 7 });
    b.at(0, 4.9, 1.02, 0, () => banner(b, 0, 0, 0.05, 1, 1.7, b.look.cloth));
  },
  // ——— Wild pines ——— Bear, raven and wolf, who found the place.
  totem(b) {
    for (let k = 0; k < 9; k++) b.rock(1.45 * sin(k * 0.7), 0.1, 1.45 * cos(k * 0.7), 0.8, 0.62, 0.7, k,
      dye(b, 'rock', 2, k + 1),
      true);
    b.at(0, 0, 0, 0, () => totem(b, { high: 7.6 }), 1.06);
    for (const s of [-1, 1]) b.at(s * 1.75, 0, 0.7, s * 0.2, () => {
      pole(b, [[0, -0.3, 0, 0.12], [0, 3.1, 0, 0.08]], dye(b, 'bark', 1.9), { tile: surface.bark });
      banner(b, 0, 2.9, 0.06, 0.72, 1.7, b.look.cloth);
      bar(b, [-0.5, 2.92, 0.04], [0.5, 2.92, 0.04], 0.09, dye(b, 'bark', 1.6));
      for (const q of [-1, 1]) b.sweep([[q * 0.05, 3.05, 0, 0.06], [q * 0.3, 3.25, 0, 0.05], [q * 0.36,
        3.65, 0, 0.01]],
        dye(b, 'bone', 2.2), { tile: plain });
    });
  },
  // ——— Cloud steps ——— Wishes go up here, five colours to a line.
  flagmast(b) {
    const white = dye(b, 'linen', 2.6),
      gold = dye(b, 'gold', 2.2),
      top = 8.2;
    for (const [w, y, h] of [[4.4, -0.4, 0.85], [3.6, 0.45, 0.4], [2.9, 0.85, 0.36]]) b.box(white, 0, y, 0,
      w, h, w,
      { tile: surface.plaster, cell: 1.4, top: [w - 0.12, w - 0.12] });
    for (let k = 0; k < 4; k++) b.at(0, 0, 0, (k * tau) / 4, () => bar(b, [-1.85, 0.8, 1.78], [1.85, 0.8,
      1.78], 0.13,
      dye(b, 'cloth', 1.6)));
    // A white dome with eyes that see all four ways, and thirteen rings of gold.
    b.drum(white, 0, 0, [[1.18, 1.32], [1.5, 1.42], [2.2, 1.36], [2.8, 1], [3.15, 0.55]], { sides: 18,
      across: 6,
      tile: surface.plaster });
    b.box(gold, 0, 3.08, 0, 1.05, 0.8, 1.05, { tile: surface.gold, cell: 2 });
    for (let k = 0; k < 4; k++) b.at(0, 3.45, 0, (k * tau) / 4, () => {
      for (const s of [-1, 1]) {
        lump(b, white, s * 0.22, 0.02, 0.53, 0.3, 0.16, 0.05, { sides: 8, rows: 3 });
        lump(b, dye(b, 'accent', 1.4), s * 0.22, 0.01, 0.56, 0.11, 0.12, 0.04, { sides: 7, rows: 3 });
        b.sweep([[s * 0.06, 0.12, 0.55, 0.018], [s * 0.24, 0.19, 0.55, 0.03], [s * 0.42, 0.1, 0.55, 0.014]],
          dye(b, 'soot', 1),
          { tile: plain });
      }
      b.sweep([[0, -0.05, 0.55, 0.02], [0.04, -0.17, 0.56, 0.022], [-0.03, -0.24, 0.55, 0.016]], dye(b,
        'cloth', 1.6), { tile:
        plain });
    });
    for (let k = 0; k < 9; k++) b.drum(k % 2 ? gold : dye(b, 'brass', 1.7), 0, 0, [[3.86 + k * 0.24, 0.5
      - 0.046 * k], [4.08 + k *
      0.24, 0.45 - 0.046 * k]], { sides: 10, across: 3, tile: surface.gold });
    b.drum(gold, 0, 0, [[6, 0.12], [6.1, 0.42], [6.18, 0.4], [6.3, 0.08], [top, 0.03]], { sides: 10,
      tile: surface.gold });
    knob(b, gold, 0, top, 0, 0.34);
    for (let k = 0; k < 6; k++) {
      const a = ((k + 0.5) * tau) / 6,
        [x, z] = [2.6 * sin(a), 2.6 * cos(a)];
      pole(b, [[x, -0.3, z, 0.07], [x * 1.02, 2.5, z * 1.02, 0.045]], dye(b, 'pale', 2));
      wishes(b, [0, top - 0.5, 0], [x * 1.02, 2.4, z * 1.02], 11, 0.55);
    }
  },
  // ——— Frost ——— Whoever comes home under it may put down his spear.
  tuskArch(b) {
    const bone = dye(b, 'bone', 2.3),
      rope = dye(b, 'rope', 1.8);
    for (const s of [-1, 1]) {
      b.box(dye(b, 'rock', 2), s * 1.85, -0.4, 0, 1.15, 1.35, 1.25, { tile: surface.wall, top: [0.85, 0.9],
        cell: 1.2 });
      b.sweep([[s * 1.8, 0.5, 0, 0.34], [s * 2.2, 2, 0, 0.32], [s * 2, 3.8, 0, 0.27], [s * 1.25, 5.4, 0,
        0.2], [s * 0.2, 6.4, 0,
        0.12], [-s * 0.55, 6.75, s * 0.12, 0.02]], bone, { tile: surface.wood, sides: 10 });
      for (const [x, y, r] of [[2.02, 1.3, 0.4], [2.15, 2.9, 0.36], [1.62, 4.7, 0.29]]) b.at(s * x, y, 0, 0,
        () => {
        b.drum(dye(b, 'iron', 1.7), 0, 0, [[-0.14, r], [0.14, r]], { sides: 10, across: 3,
          tile: surface.armor });
        for (let k = 0; k < 5; k++) knob(b, dye(b, 'gold', 2), (r + 0.03) * sin(k * 1.26), 0, (r
          + 0.03) * cos(k * 1.26), 0.13);
      }, 1, 0, s * (y > 4 ? 0.55 : y > 2 ? 0.05 : -0.2));
      b.sweep(Array.from({ length: 14 }, (_, k) => [s * 2.12 + 0.36 * sin(k * 0.9), 2.2 + 0.03 * k,
        0.36 * cos(k * 0.9), 0.045]),
        rope, { tile: surface.hair, sides: 4 });
      banner(b, s * 2.05, 4.1, 0.36, 0.8, 1.6, b.look.cloth);
    }
    // The skull of the beast hangs in the middle, with a lamp between its teeth.
    b.at(0, 5.5, 0.1, 0, () => {
      lump(b, bone, 0, 0, 0, 1.2, 0.95, 0.9, { tile: plain, sides: 10, rows: 6 });
      b.sweep([[0, -0.15, 0.2, 0.42], [0, -0.6, 0.45, 0.32], [0, -1, 0.5, 0.2]], bone, { tile: plain,
        sides: 8 });
      for (const s of [-1, 1]) {
        lump(b, dye(b, 'soot', 0.8), s * 0.3, 0, 0.38, 0.3, 0.27, 0.2, { sides: 8, rows: 4 });
        knob(b, dye(b, 'magic', 2.3), s * 0.3, 0, 0.47, 0.13, glow);
        b.sweep([[s * 0.35, -0.5, 0.45, 0.09], [s * 0.6, -0.85, 0.75, 0.07], [s * 0.5, -1.2, 1, 0.012]],
          bone, { tile: plain });
      }
      bar(b, [0, -0.95, 0.5], [0, -1.35, 0.5], 0.04, dye(b, 'iron', 1.5), plain);
      b.at(0, -1.3, 0.5, 0, () => lantern(b, { size: 1.5 }));
    });
    for (let k = 0; k < 6; k++) {
      const t = (k + 0.5) / 6,
        x = mix(-1.3, 1.3, t);
      bar(b, [x, 5.35 + 0.5 * sin(PI * t), 0], [x, 4.8 - 0.25 * (k % 2) + 0.4 * sin(PI * t), 0], 0.02, rope,
        plain);
      b.sweep([[x, 4.8 - 0.25 * (k % 2) + 0.4 * sin(PI * t), 0, 0.055], [x + 0.03, 4.45 - 0.25 * (k % 2)
        + 0.4 * sin(PI * t), 0,
        0.008]], bone, { tile: plain });
    }
  },
  // ——— Violet ——— The sky as it was on the night when the stone fell.
  orrery: (b, plan) => props.orrery(b, plan.style, b.look),
};
