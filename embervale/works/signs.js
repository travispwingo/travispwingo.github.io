// Signposts of the made lands: a post with an arm for every way, lettered in the plain hand of whoever had a
// brush and some paint, and on its head a sign of the land. `signpost(b, sign)` takes one of land/forks.js.
import { bar, cos, glow, knob, lump, max, mix, PI, plain, round, sin, snowy, surface, tau } from './kit.js';
import { dye, lantern, pole, stones, toadstools } from './things.js';
import { FRUIT } from '../tables/villages.js';

// The hand: strokes on a net four wide and six high, each a row of points "xy". A stroke ends at a blank.
const HAND = {
  A: '002640 1232', B: '0006364533 033342413000', C: '4536160501103041', D: '00062644422000',
    E: '46060040 0333',
  F: '460600 0333', G: '45361605011030414323', H: '0600 4640 0343', I: '1610', J: '3631201001',
  K: '0600 4602 1340', L: '060040', M: '0006234640', N: '00064046', O: '160501103041453616',
  P: '00063645443303', Q: '160501103041453616 2240', R: '00063645443303 2340', S: '453616050413334241301001',
  T: '0646 2620', U: '060110304146', V: '062046', W: '0610233046', X: '0640 4600', Y: '062346 2320',
  Z: '06460040', 0: '160501103041453616', 1: '051610', 2: '05163645440040', 3: '05163645443313 334241301001',
  4: '360242 3430', 5: '460603334241301001', 6: '4536160501103041423303', 7: '064610',
  8: '160504133344453616 130201103041423313', 9: '0110304145361605041343', '-': '0333', "'": '0605',
  '.': '0001', '!': '0602 0100', ',': '1101',
};
const wide = (char) => (HAND[char] ? max(...HAND[char].split(' ').join('').split('').filter((_,
  i) => i % 2 === 0)
  .map(Number)) : 1.6);
// How much room a letter takes. Those of a single stroke want more than they are wide.
const room = (char) => max(2.2, wide(char)) + 2;
// How long a line gets at this height of its capitals. Small letters are capitals too, a little lower.
const steps = (text, high) => [...text].map((c) => {
  const low = c !== c.toUpperCase(),
    size = (low ? 0.78 : 1) * high;
  return { char: c.toUpperCase(), size, step: (room(c.toUpperCase()) / 6) * size };
});
export const lineOf = (text, high) => steps(text, high).reduce((sum, { step }) => sum + step, 0);

// Writes a line on the plane z = 0, from `x` to the right, with its foot at `y`. What stands in `list` is
// left out for whoever is far away or can draw little.
export function write(b, text, x, y, high, color, list = b.trimmings) {
  const thick = high * 0.098;
  for (const { char, size, step } of steps(text, high)) {
    for (const stroke of HAND[char]?.split(' ') ?? []) {
      const at = [];
      for (let i = 0; i < stroke.length; i += 2) at.push([x + (stroke[i] / 6) * size, y + (stroke[i
        + 1] / 6) * size]);
      for (let i = 1; i < at.length; i++) {
        const [p, q] = [at[i - 1], at[i]],
          long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
          [dx, dy] = [((q[0] - p[0]) / long) * thick, ((q[1] - p[1]) / long) * thick];
        // A brush leaves more paint where it sets down.
        b.sheet((u, v) => {
          const t = 2 * u - 1,
            w = (2 * v - 1) * (1.12 - 0.24 * u);
          return [mix(p[0], q[0], u) + dx * t - dy * w, mix(p[1], q[1], u) + dy * t + dx * w, 0];
        }, color, plain, { list });
      }
    }
    x += step;
  }
}

// Nobody measures a long way to the metre.
export const metres = (m) => `${m < 950 ? round(m / 10) * 10 : round(m / 50) * 50} metres`;
const WARNS = ['', 'Go in company', 'Turn back!'];

// One arm that points along +x, written on from both sides.
function arm(b, { name, below, warns, seed }) {
  const high = 0.25,
    small = 0.135,
    long = max(lineOf(name, high), lineOf(below, small)) + 0.74,
    half = 0.34,
    color = dye(b, 'pale', 2.1 + 0.2 * (seed % 2), seed),
    ink = dye(b, 'soot', 1),
    edge = (u) => (u > 0.86 ? half * (1.22 - ((u - 0.86) / 0.14) * 1.2) : half * (0.95 + 0.06 * sin(u * 11
      + seed)));
  for (const s of [-1, 1]) {
    b.sheet((u, v) => [(s > 0 ? u : 1 - u) * long, (2 * v - 1) * edge(s > 0 ? u : 1 - u), s * 0.04], color,
      surface.wood, { sub: [7, 1], tone: (u, v) => 0.82 + 0.26 * v });
    b.sheet((u, v) => [u * long, s * edge(u), (0.5 - v) * 0.08 * s], color, surface.wood,
      { sub: [7, 1], tone: () => (s > 0 ? 1.2 : 0.5) });
    b.at(0, 0, 0, s > 0 ? 0 : PI, () => {
      const from = s > 0 ? 0.24 : -long + 0.44;
      b.at(0, 0, 0.046, 0, () => {
        write(b, name, from, 0.0, high, ink);
        write(b, below, from, -0.225, small, ink);
      });
    });
  }
  if (warns) {
    // Red paint, and a skull of a sheep for those who cannot read.
    const w = lineOf(WARNS[warns], 0.15) + 0.3;
    b.at(0.2, -0.52, 0, 0, () => {
      for (const s of [-1, 1]) b.sheet((u, v) => [(s > 0 ? u : 1 - u) * w, (v - 0.5) * 0.29, s * 0.03],
        dye(b, 'fruit', 0.7), surface.wood, { tone: (u, v) => 0.85 + 0.2 * v });
      for (const s of [-1, 1]) b.at(0, 0, 0, s > 0 ? 0 : PI, () => b.at(0, 0, 0.035, 0, () =>
        write(b, WARNS[warns], s > 0 ? 0.15 : -w + 0.15, -0.075, 0.15, dye(b, 'linen', 2.6))));
      for (const x of [0.2, w - 0.2]) b.sweep([[x, 0.12, 0, 0.016], [x, 0.26, 0, 0.016]], dye(b, 'rope', 1.8),
        { tile: plain });
    });
  }
  return long;
}

// What the people of a land put on the head of a post.
const HEADS = {
  hearthvale(b) {
    for (const s of [-1, 1]) b.shingles((u, v) => [s * 0.5 * (1 - v), 0.05 + 0.36 * v, (u - 0.5) * 0.9 * -s],
      dye(b, 'roof', 2), { cols: 5, rows: 3, thick: 0.06 });
    knob(b, dye(b, 'gold', 2.3), 0, 0.5, 0, 0.2);
  },
  oldwood: (b) => toadstools(b, { list: [[0, 0, 0.95]] }),
  amberwood(b) {
    b.sheet((u, v) => {
      const a = u * tau,
        e = (v - 0.5) * PI,
        k = 0.3 * (1 - 0.08 * (0.5 + 0.5 * cos(7 * a))) * cos(e);
      return [k * sin(a), 0.26 + 0.24 * sin(e), k * cos(a)];
    }, FRUIT.pumpkin, plain, { sub: [14, 5], tone: (u, v) => 0.6 + 0.5 * v });
    for (const s of [-1, 1]) lump(b, FRUIT.seeds, s * 0.1, 0.32, 0.26, 0.09, 0.11, 0.06, { sides: 6,
      rows: 3 });
    b.sweep([[0, 0.48, 0, 0.04], [0.05, 0.62, 0.02, 0.025]], dye(b, 'moss', 1.4), { tile: plain });
  },
  blossom(b) {
    for (const h of [0.1, 0.34]) b.sweep([[-0.62 + h * 0.4, h + 0.12, 0, 0.03], [-0.3, h, 0, 0.05], [0.3, h,
      0, 0.05],
      [0.62 - h * 0.4, h + 0.12, 0, 0.03]], dye(b, 'accent', 1.7), { tile: surface.wood, sides: 5 });
    knob(b, dye(b, 'gold', 2.3), 0, 0.46, 0, 0.18);
  },
  larkmoor: (b) => stones(b, { list: [[0, 0, 0.6, 0.4], [0.02, 0.02, 0.4, 0.75]] }),
  mistfen: (b) => reeds(b),
  gullmark(b) {
    // A gull of wood that turns with the wind.
    lump(b, dye(b, 'linen', 2.6), 0, 0.3, 0, 0.2, 0.2, 0.5, { sides: 8, rows: 4 });
    lump(b, dye(b, 'linen', 2.7), 0, 0.42, 0.24, 0.16, 0.16, 0.2, { sides: 7, rows: 4 });
    b.sweep([[0, 0.41, 0.33, 0.03], [0, 0.39, 0.46, 0.008]], dye(b, 'gold', 2), { tile: plain, sides: 5 });
    for (const s of [-1, 1]) b.sheet((u, v) => [s * (0.06 + 0.62 * v), 0.34 + 0.22 * sin(v * 2.6), (0.12
      - 0.3 * v)
      + (u - 0.5) * 0.26 * (1 - 0.75 * v)], dye(b, 'linen', 2.2), plain, { sub: [1, 4], both: true });
  },
  tawnyreach: (b) => horns(b, 'pale', 0.8),
  painted(b) {
    b.drum(dye(b, 'roof', 2), 0, 0, [[0.02, 0.12], [0.14, 0.24], [0.3, 0.22], [0.42, 0.1], [0.52, 0.14]],
      { sides: 9, across: 3, tile: plain });
    b.drum(dye(b, 'patina', 2.2), 0, 0, [[0.18, 0.245], [0.26, 0.238]], { sides: 9, across: 3, tile: plain });
  },
  ash(b) {
    b.drum(dye(b, 'iron', 1.6), 0, 0, [[0, 0.1], [0.12, 0.26], [0.22, 0.3]], { sides: 8, across: 2,
      tile: surface.armor });
    for (let k = 0; k < 4; k++) lump(b, dye(b, 'flame', 1), 0.12 * sin(k * 1.6), 0.24,
      0.12 * cos(k * 1.6), 0.18, 0.14,
      0.18, { tile: glow, sides: 6, rows: 3 });
    b.fire(0, 0.26, 0, 0.35);
  },
  wolfpine: (b) => horns(b, 'pale', 0.62),
  cloudsteps(b) {
    // A small bell under a roof of its own.
    const gold = dye(b, 'gold', 1.9),
      post = dye(b, 'cloth', 1.7);
    b.drum(gold, 0, 0, [[0.14, 0.17], [0.2, 0.15], [0.38, 0.11], [0.45, 0.02]], { sides: 9, across: 3,
      tile: surface.gold });
    for (const s of [-1, 1]) bar(b, [s * 0.25, -0.02, 0], [s * 0.25, 0.56, 0], 0.05, post, plain);
    bar(b, [-0.32, 0.5, 0], [0.32, 0.5, 0], 0.05, post, plain);
    b.drum(dye(b, 'roof', 1.9), 0, 0, [[0.56, 0.5], [0.52, 0.47], [0.6, 0.34], [0.72, 0.16], [0.84, 0.03]],
      { sides: 8, across: 4 });
    knob(b, gold, 0, 0.87, 0, 0.1);
  },
  frost(b) {
    b.part('drift', dye(b, 'snow', 2.8), 0, 0.06, 0, 0.6, 0.34, 0.6, 0, 0, 0, snowy);
    horns(b, 'bone', 0.7);
  },
  violet(b) {
    for (const [a, h, r] of [[0, 0.75, 0.12], [1.2, 0.46, 0.08], [3.4, 0.4, 0.08]])
      b.drum(dye(b, 'magic', 2.2), 0.1 * sin(a) * (h < 0.7 ? 1.4 : 0), 0.1 * cos(a) * (h < 0.7 ? 1.4 : 0),
        [[-0.05, r * 0.6], [h * 0.55, r], [h, 0.005]], { sides: 5, across: 1,
          tile: surface.crystal ?? glow });
    b.light(0, 0.5, 0, dye(b, 'magic', 2));
  },
};
// The skull of a great beast looks down the road.
const horns = (b, family, long) => {
  const bone = dye(b, family, 2.4),
    dark = dye(b, 'bark', 0.8);
  lump(b, bone, 0, 0.2, 0, 0.32, 0.3, 0.3, { sides: 8, rows: 4 });
  b.sweep([[0, 0.17, 0.08, 0.12], [0, 0.05, 0.22, 0.085], [0, -0.06, 0.32, 0.055]], bone, { tile: plain,
    sides: 7 });
  for (const s of [-1, 1]) {
    lump(b, dark, s * 0.09, 0.19, 0.14, 0.08, 0.08, 0.05, { sides: 6, rows: 3 });
    b.sweep([[s * 0.1, 0.25, -0.02, 0.07], [s * 0.42 * long, 0.27, -0.04, 0.062], [s * 0.7 * long, 0.46, 0,
      0.045], [s * 0.72 * long, 0.64, 0.05, 0.028], [s * 0.62 * long, 0.8, 0.1, 0.006]], dye(b, family, 2.1),
      { tile: plain, sides: 6 });
  }
};
const reeds = (b) => {
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4,
      r = 0.05 + 0.02 * k,
      h = 0.7 + 0.16 * sin(k * 2);
    b.sweep([[r * sin(a), -0.35, r * cos(a), 0.018], [r * 2.2 * sin(a), h, r * 2.2 * cos(a), 0.01]],
      dye(b, 'straw', 1.8), { tile: plain, sides: 4 });
    b.sweep([[r * 2.2 * sin(a), h - 0.05, r * 2.2 * cos(a), 0.03], [r * 2.3 * sin(a), h + 0.17,
      r * 2.3 * cos(a), 0.03]],
      dye(b, 'bark', 1.6), { tile: plain, sides: 5 });
  }
};

// The whole post at the foot of the yard. The arms point in the ways of the world, so nothing turns it.
export function signpost(b, sign) {
  const { arms, home } = sign,
    boards = [...arms.map((a) => ({ ...a, below: a.below ?? metres(a.metres), warns: a.risk })),
      ...(home ? [{ dx: home.dx, dz: home.dz, name: 'Bellwick', below: metres(home.metres), warns: 0 }] : [])]
      .sort((p, q) => q.name.length - p.name.length),
    drop = (k) => boards.slice(0, k).reduce((sum, p) => sum + 0.76 + (p.warns ? 0.36 : 0), 0),
    tall = 1.85 + drop(boards.length),
    [kx, kz] = [0.03 * sin(sign.x), 0.03 * cos(sign.z)],
    timber = dye(b, 'bark', 2);
  pole(b, [[0, -0.6, 0, 0.24], [kx, 0.5, kz, 0.19], [kx, tall * 0.5, kz, 0.165], [0, tall, 0, 0.15]],
    timber, { sides: 7,
    tile: surface.wood });
  boards.forEach((p, k) => {
    const y = tall - 0.42 - drop(k);
    b.at(0, y, 0, Math.atan2(-p.dz, p.dx), () => {
      b.at(0.02, 0, 0.17, 0, () => arm(b, { ...p, seed: k + 1 }));
      for (const s of [-1, 1]) lump(b, dye(b, 'iron', 2.2), 0.09, 0.16 * s, 0.22, 0.08, 0.08, 0.05,
        { sides: 6, rows: 3 });
    }, 1, 0, 0.03 * sin(k * 5 + sign.x));
  });
  // Bands of iron, and a collar of brass beneath the sign of the land.
  for (const [y, r, h, family] of [[0.5, 0.215, 0.12, 'iron'], [tall - 0.07, 0.2, 0.14, 'brass']])
    b.drum(dye(b, family, 2), 0, 0, [[y - h / 2, r - 0.03], [y - h / 4, r], [y + h / 4, r], [y + h / 2, r
      - 0.03]],
      { sides: 9, across: 3, tile: family === 'brass' ? surface.gold : surface.armor, list: b.fittings });
  b.at(0, tall, 0, 0, () => HEADS[b.land]?.(b), 1.45);
  // The lamp hangs on the side of the road, for those who are out late.
  b.at(0, tall - 0.12, 0, sign.yaw + 0.8, () => {
    b.sweep([[0, 0, 0.08, 0.035], [0, 0.16, 0.36, 0.03], [0, 0.1, 0.56, 0.025]], dye(b, 'iron', 1.7),
      { tile: plain, sides: 5 });
    b.at(0, -0.5, 0.56, 0, () => lantern(b, { size: 0.9 }));
  });
  stones(b, { list: [[0.34, 0.12, 0.55], [-0.28, 0.22, 0.5], [0.02, -0.36, 0.6], [-0.3, -0.2, 0.4]] });
}
