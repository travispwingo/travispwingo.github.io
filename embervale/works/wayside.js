// Where people have stopped for a night, a day or a trade, and what grows and freezes into the shape of a
// landmark by itself. The company of waymarks.js.
import {
  abs, bar, cos, crystalline, floor, frozen, glow, ground, knob, lump, max, min, mix, PI, plain, round, sin, smooth,
  splinter, sqrt, surface, tau,
} from './kit.js';
import { block, cask, dye, fruit, hat, hoop, jug, lantern, loaf, plank, pole, sack, stones,
    turf } from './things.js';
import { pointer } from './relics.js';

const cloth = surface.fabric;

// ——— For a night ———
// A pavilion with a striped skirt and a pennant. Its flap is tied back, and there is light inside.
export function tent(b, { r = 1.9, high = 3.4, stripes = ['cloth', 'linen'] } = {}) {
  const dyes = stripes.map((f) => dye(b, f, 2.1)),
    gold = dye(b, 'gold', 2.2),
    n = 12,
    wall = 1.55;
  for (let k = 0; k < n; k++) {
    const [a0, a1] = [((k - 0.5) / n) * tau, ((k + 0.5) / n) * tau],
      c = dyes[k % 2],
      at = (u, y, out) => {
        const a = mix(a0, a1, u),
          w = out * (1 - 0.05 * sin(PI * u));
        return [w * sin(a), y, w * cos(a)];
      };
    // The way in is the piece that looks to the road.
    if (k) b.sheet((u, v) => at(u, mix(-0.25, wall, v), r * (1.08 - 0.08 * v)), c, cloth, { sub: [3, 2],
        both: true,
      tone: (u, v) => (0.72 + 0.3 * v) * (0.9 + 0.14 * sin(PI * u)) });
    b.sheet((u, v) => at(u, mix(wall, high, v ** 0.8), mix(r * 1.12, 0.06, v)), c, cloth, { sub: [3, 4],
      tone: (u, v) => 0.84 + 0.26 * v });
    b.sheet((u, v) => at(u, wall - 0.34 * v * (0.6 + 0.4 * sin(PI * u)), r * 1.13), dyes[(k + 1) % 2], cloth,
      { sub: [4, 1], both: true });
  }
  for (const s of [-1, 1]) b.sheet((u, v) => {
    const a = s * mix(0.26, 0.5, u * (1 - 0.6 * v * v));
    return [r * 1.1 * sin(a), mix(wall, 0, v), r * 1.1 * cos(a) + 0.2 * sin(u * PI) * v];
  }, dyes[1], cloth, { sub: [3, 3], both: true });
  b.sheet((u, v) => [(u - 0.5) * 0.92, wall * v, r * 0.82], dye(b, 'lamp', 1.2), glow, { tone: (u, v) =>
      0.3 + 0.2 * v });
  pole(b, [[0, high - 0.1, 0, 0.06], [0, high + 0.9, 0, 0.04]], dye(b, 'wood', 1.8));
  knob(b, gold, 0, high + 0.05, 0, 0.32);
  b.sheet((u, v) => [1.1 * u, high + 0.84 - 0.24 * u + (v - 0.5) * 0.42 * (1 - u) + 0.07 * sin(u * 7), 0.12 *
      sin(u * 5)],
    dyes[0], plain, { sub: [6, 1], both: true });
  for (let k = 0; k < 6; k++) {
    const a = ((k + 0.5) / 6) * tau,
      [x, z] = [(r + 1.05) * sin(a), (r + 1.05) * cos(a)],
      y = ground(b, x, z);
    b.sweep([[r * 1.1 * sin(a), wall, r * 1.1 * cos(a), 0.02], [x, y + 0.1, z, 0.02]], dye(b, 'rope', 2),
        { tile: plain });
    bar(b, [x, y - 0.1, z], [x + 0.06 * sin(a), y + 0.26, z + 0.06 * cos(a)], 0.08, dye(b, 'wood', 1.6));
  }
  b.light(0, 1.1, r * 0.9);
}
// A fire in a ring of stones with a kettle over it.
export function campfire(b, { kettle = true } = {}) {
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * tau;
    b.rock(0.62 * sin(a), 0.08, 0.62 * cos(a), 0.36, 0.26, 0.3, a, dye(b, 'stone', 1.5 + 0.4 * (k % 3), k),
        true);
  }
  for (const a of [0.2, 1.4, 2.7]) b.sweep([[-0.4 * cos(a), 0.06, -0.4 * sin(a), 0.08], [0.36 * cos(a), 0.24,
      0.36 * sin(a),
    0.07]], dye(b, 'bark', 1), { tile: surface.bark, sides: 5 });
  b.fire(0, 0.12, 0, 0.9);
  b.light(0, 0.7, 0);
  b.smoke(0, 1.5, 0);
  if (!kettle) return;
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * tau + 0.5;
    pole(b, [[0.95 * sin(a), 0, 0.95 * cos(a), 0.045], [-0.05 * sin(a), 1.75, -0.05 * cos(a), 0.035]], dye(b,
        'wood', 1.6));
  }
  bar(b, [0, 1.68, 0], [0, 1.16, 0], 0.03, dye(b, 'iron', 1.8), plain);
  b.drum(dye(b, 'iron', 1.6), 0, 0, [[0.76, 0.12], [0.84, 0.25], [1.06, 0.27], [1.14, 0.22], [1.12, 0.2]],
      { tile: plain,
    sides: 9 });
}
export function banner(b, { high = 5.6, family = 'cloth', wide = 1.15, long = 2.7 } = {}) {
  const gold = dye(b, 'gold', 2.3);
  pole(b, [[0, -0.5, 0, 0.1], [0.04, high, 0, 0.065]], dye(b, 'wood', 1.8));
  b.drum(gold, 0.04, 0, [[high, 0.11], [high + 0.1, 0.16], [high + 0.2, 0.06], [high + 0.7, 0.01]],
      { tile: surface.gold,
    sides: 6 });
  bar(b, [-wide * 0.62, high - 0.25, 0.06], [wide * 0.62, high - 0.25, 0.06], 0.08, gold, plain);
  const at = (u, v, out) => [(u - 0.5) * wide * (1 - 0.06 * sin(PI * v)), high - 0.3 - v * long *
    (1 - 0.16 * (1 - abs(2 * u - 1)) * smooth(v, 0.7, 1)), out + 0.1 + 0.18 * sin(v * 4.2 + u * 1.6) * v];
  b.sheet((u, v) => at(u, v, 0), dye(b, family, 2), cloth, { sub: [6, 10], both: true, tone: (u, v) =>
    0.94 + 0.16 * sin(v * 4.2 + u * 1.6 + 1.2) });
  for (const [u0, u1] of [[0.02, 0.1], [0.9, 0.98]]) b.sheet((u, v) => at(mix(u0, u1, u), v, 0.015), gold,
      plain,
    { sub: [1, 10], both: true });
  // The sign on it: a sun over a tower.
  b.sheet((u, v) => {
    const p = at(0.5 + 0.23 * v * sin(u * tau), 0.36 + 0.105 * v * cos(u * tau), 0.03);
    return p;
  }, gold, plain, { sub: [12, 1], both: true });
  b.sheet((u, v) => at(0.5 + (u - 0.5) * (0.3 - 0.06 * v), mix(0.72, 0.52, v), 0.03), gold, plain, { sub: [2,
      2], both: true });
  stones(b, { list: [[0.34, 0.1, 0.5], [-0.3, 0.2, 0.44], [0, -0.36, 0.5]] });
}

// ——— For a day ———
export function hives(b) {
  const wood = dye(b, 'weathered', 1.8);
  plank(b, [-1.9, 0.62, 0], [1.9, 0.62, 0], 0.8, 0.1, wood);
  for (const x of [-1.6, 0, 1.6]) for (const z of [-0.28, 0.28]) bar(b, [x, -0.2, z], [x, 0.56, z], 0.13,
      wood);
  [[-1.25, 1], [0, 1.18], [1.25, 0.94]].forEach(([x, s], k) => b.at(x, 0.66, 0, k, () => {
    const straw = dye(b, 'straw', 2, k);
    for (let i = 0; i < 6; i++) {
      const r = 0.46 * sqrt(max(0.05, 1 - (i / 6.2) ** 2));
      b.drum(straw, 0, 0, [[i * 0.14, r * 0.96], [i * 0.14 + 0.07, r], [i * 0.14 + 0.15, r * 0.9]],
          { tile: surface.thatch, sides: 10, tone: (u, v) => 0.8 + 0.3 * v });
    }
    knob(b, dye(b, 'gold', 2.2), 0, 0.92, 0, 0.16);
    lump(b, dye(b, 'soot', 0.6), 0, 0.12, 0.44, 0.18, 0.14, 0.08, { sides: 6, rows: 3 });
  }, s));
  for (const s of [-1, 1]) pole(b, [[s * 2.1, -0.2, -0.4, 0.07], [s * 2.1, 2.3, -0.4, 0.06]], wood);
  for (const s of [-1, 1]) b.shingles((u, v) => [mix(-2.4, 2.4, s > 0 ? u : 1 - u), 2.2 + 0.55 * v, -0.4 +
      s * 0.95 * (1 - v)],
    dye(b, 'roof', 2), { cols: 12, rows: 4, thick: 0.08, tile: surface.wood, moss: dye(b, 'moss', 1.8),
        mossy: 0.2, open: dye(b, 'pale', 2.6) });
  for (let k = 0; k < 9; k++) knob(b, dye(b, 'gold', 2.4), 2 * sin(k * 2.1), 1.3 + 0.7 * sin(k * 3.3), 0.9 +
      0.5 * cos(k * 1.7),
    0.07, plain);
}
export function rick(b, { r = 1.7, high = 3.3 } = {}) {
  const straw = [1.6, 2.1, 2.5].map((s) => dye(b, 'straw', s));
  const skin = (a, v) => {
    const w = r * (v < 0.42 ? 0.86 + 0.34 * v : 1.0 * (1 - ((v - 0.42) / 0.58) ** 1.5)) * (1 + 0.05 * sin(5 *
        a) + 0.03 * sin(11 * a));
    return [w * sin(a), high * v - 0.08, w * cos(a)];
  };
  b.sheet((u, v) => skin(u * tau, v), straw[1], surface.grass, { across: 6, rise: 4, sub: [3, 2],
    tone: (u, v) => (v < 0.42 ? 0.62 + 0.6 * v : 1.05) });
  b.leaves((u, v) => skin(u * tau, 0.05 + v * 0.9), 120, { size: 0.4, tints: straw });
  pole(b, [[0, high - 0.6, 0, 0.07], [0.05, high + 0.6, 0, 0.05]], dye(b, 'wood', 1.7));
  b.at(0.02, high - 0.05, 0, 0, () => hoop(b, dye(b, 'cloth', 2), 0.1, 0.05, 0.2, 0.12));
  b.sweep([[r * 0.96, -0.05, 0.9, 0.04], [r * 0.5, 2.1, 0.5, 0.035]], dye(b, 'pale', 2),
      { tile: surface.wood });
}
// A stall with an awning, whose owner has only gone to drink.
export function stall(b, { goods = 'fruit' } = {}) {
  const wood = dye(b, 'wood', 1.8),
    dyes = [dye(b, 'cloth', 2.1), dye(b, 'linen', 2.4)];
  for (const x of [-1.6, 1.6]) {
    pole(b, [[x, -0.3, -0.7, 0.08], [x, 2.9, -0.7, 0.07]], wood);
    pole(b, [[x, -0.3, 0.8, 0.08], [x, 2.35, 0.8, 0.07]], wood);
  }
  block(b, dye(b, 'pale', 1.8), 0, 0.86, 0.25, 3.5, 0.12, 1.1);
  for (let k = 0; k < 6; k++) plank(b, [-1.7 + k * 0.6, 0.85 - 0.0, 0.76], [-1.7 + k * 0.6 + 0.5, 0.85,
      0.76], 0.06, 0.8,
    dye(b, 'pale', 1.4 + 0.3 * (k % 3)));
  for (let k = 0; k < 8; k++) {
    const at = (u, v) => {
      const x = mix(-1.95, 1.95, (k + u) / 8);
      return [x, mix(3, 2.32, v) - 0.13 * sin(PI * v), mix(-0.95, 1.25, v)];
    };
    b.sheet((u, v) => at(1 - u, v), dyes[k % 2], cloth, { sub: [1, 4], both: true, tone: (u, v) =>
        1.06 - 0.12 * v });
    b.sheet((u, v) => {
      const p = at(u, 1);
      return [p[0], p[1] - 0.34 * v * (0.4 + 0.6 * sin(PI * u)), p[2] + 0.02];
    }, dyes[k % 2], cloth, { sub: [4, 1], both: true });
  }
  b.at(0, 0.98, 0.25, 0, () => {
    if (goods === 'fruit') {
      fruit(b, { list: [[-1.2, 0, 0.36], [-0.8, 0.2, 0.3], [-1, -0.25, 0.32], [-0.5, -0.1, 0.34]] });
      fruit(b, { kind: 'apple', family: 'fruit', list: Array.from({ length: 11 }, (_, k) => [0.2 + 0.17 *
          (k % 4),
        0.2 - 0.17 * floor(k / 4), 0.17, k > 7 ? 0.14 : 0]) });
      for (const x of [1, 1.3]) b.at(x, 0, 0, x, () => loaf(b));
    } else {
      for (let k = 0; k < 4; k++) b.at(-1.2 + 0.42 * k, 0, 0.1 * sin(k * 3), k, () => jug(b, { size: 0.8 +
          0.15 * (k % 2),
        family: ['roof', 'cloth', 'plaster'][k % 3] }));
      for (let k = 0; k < 3; k++) b.sweep([[0.7, 0.08 + 0.16 * k, -0.3, 0.09], [0.7, 0.08 + 0.16 * k, 0.4,
          0.09]],
        dye(b, ['cloth', 'roof', 'gold'][k], 2), { tile: plain, sides: 7 });
      b.at(1.3, 0, 0.1, 0.5, () => hat(b, { family: 'roof' }));
    }
  });
  b.at(-1.5, 2.3, 0.95, 0, () => lantern(b, { size: 0.9 }));
  b.at(2.3, 0, 0.4, 0.3, () => cask(b));
  b.at(2.2, 0, -0.5, 0, () => sack(b, { size: 0.8 }));
}
export function woodpile(b) {
  const bark = dye(b, 'bark', 1.8),
    cut = dye(b, 'pale', 2.3);
  for (let j = 0; j < 4; j++) for (let k = 0; k < 6 - j; k++) {
    const x = (k - (5 - j) / 2) * 0.44,
      y = 0.2 + j * 0.37,
      r = 0.2 + 0.03 * sin(j * 5 + k * 3),
      z = 0.06 * sin(k * 7 + j);
    b.sweep([[x, y, z - 0.7, r], [x, y, z + 0.7, r]], bark, { tile: surface.bark, sides: 7 });
    for (const s of [-1, 1]) b.sheet((u, v) => [x + r * v * sin(u * tau), y + r * v * cos(u * tau), z + s *
        0.71], cut,
      surface.wood, { sub: [7, 1], flip: s > 0 });
  }
  for (const s of [-1, 1]) bar(b, [s * 1.45, -0.2, 0], [s * 1.5, 1.7, 0], 0.13, dye(b, 'wood', 1.6));
  turf(b, 0, 1.52, 0, 0.9, 0.24, 1.2);
  b.at(2.6, 0, 0.6, 0.4, () => {
    b.drum(bark, 0, 0, [[-0.2, 0.5], [0, 0.42], [0.6, 0.4]], { tile: surface.bark, sides: 9 });
    b.sheet((u, v) => [0.4 * v * sin(u * tau), 0.61, 0.4 * v * cos(u * tau)], cut, surface.wood, { sub: [9,
        1] });
    b.sweep([[0.05, 0.62, 0, 0.035], [0.5, 1.5, 0.12, 0.035]], dye(b, 'pale', 1.8), { tile: surface.wood });
    b.sheet((u, v) => [mix(-0.12, 0.16, u) - 0.1 * v, mix(0.52, 0.86, v), 0.02 + 0.05 * sin(PI * v)], dye(b,
        'iron', 2.6), plain,
      { sub: [2, 2], both: true });
  });
}
// Three painted houses for birds on one post, with small round doors.
export function birdhouses(b) {
  pole(b, [[0, -0.4, 0, 0.12], [0.08, 2, 0, 0.09], [0, 3.6, 0, 0.07]], dye(b, 'wood', 1.8));
  [[0, 3.55, 0, 0.2, 1.1, 'cloth'], [-0.62, 2.3, 0.05, -0.4, 0.95, 'roof'], [0.66, 1.75, 0, 0.6, 0.85,
      'accent']].forEach(
    ([x, y, z, a, s, family]) => b.at(x, y, z, a, () => {
      block(b, dye(b, family, 2), 0, 0, 0, 0.62, 0.62, 0.56);
      block(b, dye(b, 'pale', 2), 0, -0.07, 0.06, 0.8, 0.07, 0.8);
      for (const q of [-1, 1]) b.shingles((u, v) => [q * 0.52 * (1 - v), 0.52 + 0.46 * v, (u - 0.5) * 0.86 *
          -q],
        dye(b, 'straw', 2), { cols: 5, rows: 3, thick: 0.06, tile: surface.wood });
      b.sheet((u, v) => [0.13 * v * sin(u * tau), 0.32 + 0.13 * v * cos(u * tau), 0.292], dye(b, 'soot',
          0.5), plain,
        { sub: [9, 1], flip: true });
      bar(b, [0, 0.12, 0.28], [0, 0.12, 0.48], 0.05, dye(b, 'pale', 2.2));
      knob(b, dye(b, 'gold', 2.2), 0, 1.02, 0, 0.14);
    }, s));
  bar(b, [-0.62, 2.24, 0], [0, 2.02, 0], 0.09, dye(b, 'wood', 1.8));
  bar(b, [0.66, 1.7, 0], [0.06, 1.45, 0], 0.09, dye(b, 'wood', 1.8));
}
// A table of stone with a game on it that nobody has finished.
export function gameTable(b) {
  b.drum(dye(b, 'stone', 2), 0, 0, [[-0.2, 0.7], [0.1, 0.5], [0.25, 0.32], [0.75, 0.3], [0.88, 0.7]],
      { tile: surface.rock,
    sides: 10 });
  block(b, dye(b, 'stone', 2.5), 0, 0.86, 0, 1.7, 0.16, 1.7, { tile: surface.rock });
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++)
    b.sheet((u, v) => [(i + u - 3) * 0.24, 1.03, (3 - j - v) * 0.24], dye(b, (i + j) % 2 ? 'linen' : 'cloth',
        2), plain);
  for (const [k, [x, z, s]] of [[-0.6, -0.6, 1], [-0.12, -0.36, 0.7], [0.36, -0.6, 1.2], [0.12, 0.12, 0.7],
      [-0.36, 0.36, 1],
    [0.6, 0.36, 0.7], [0.36, 0.6, 1.2]].entries()) {
    const c = dye(b, k % 2 ? 'gold' : 'iron', 2);
    b.drum(c, x, z, [[1.03, 0.09 * s], [1.08, 0.08 * s], [1.14, 0.04 * s], [1.03 + 0.24 * s, 0.05 * s]],
        { tile: plain,
      sides: 7 });
    knob(b, c, x, 1.07 + 0.26 * s, z, 0.12 * s, plain);
  }
  for (const s of [-1, 1]) b.at(s * 1.35, 0, 0.1, 0, () => {
    b.drum(dye(b, 'stone', 1.9), 0, 0, [[-0.2, 0.42], [0.1, 0.34], [0.46, 0.4], [0.52, 0.38]],
        { tile: surface.rock, sides: 9 });
    b.sheet((u, v) => [0.38 * v * sin(u * tau), 0.525, 0.38 * v * cos(u * tau)], dye(b, 'moss', 1.8),
        surface.moss,
      { sub: [9, 1] });
  });
}
// A post with three arms that still point the right way, a small roof and a lamp.
export function fingerpost(b) {
  const wood = dye(b, 'wood', 1.8);
  pole(b, [[0, -0.5, 0, 0.17], [0.03, 1.8, 0, 0.14], [0, 3.7, 0, 0.11]], wood, { sides: 7 });
  for (const [y, a, long, seed] of [[3, 0.35, 1.5, 1], [2.5, 2.8, 1.35, 2], [2.05, -0.9, 1.2, 3]])
    b.at(0, y, 0, a, () => b.at(0.1, 0, 0.12, 0, () => pointer(b, { long, seed, letters: ['cloth', 'roof',
        'iron'][seed - 1] })));
  for (const s of [-1, 1]) b.shingles((u, v) => [s * 0.6 * (1 - v), 3.55 + 0.46 * v, (u - 0.5) * 1 * -s],
      dye(b, 'roof', 2.1),
    { cols: 5, rows: 3, thick: 0.07, tile: surface.wood });
  knob(b, dye(b, 'gold', 2.3), 0, 4.12, 0, 0.24);
  b.sweep([[0, 3.35, 0, 0.05], [-0.4, 3.45, 0.2, 0.04], [-0.62, 3.3, 0.3, 0.03]], dye(b, 'iron', 1.8),
      { tile: plain });
  b.at(-0.62, 3.28, 0.3, 0, () => lantern(b, { size: 0.9 }));
  stones(b, { list: [[0.45, 0.2, 0.7], [-0.4, 0.3, 0.6], [0.1, -0.5, 0.7]] });
}
// A carved trunk of the northern woods: bear, owl and, on top of all, the eagle.
export function totem(b, { high = 5 } = {}) {
  const wood = [1.5, 2, 2.4].map((s) => dye(b, 'pale', s)),
    red = dye(b, 'cloth', 2),
    blue = dye(b, 'roof', 2.2),
    gold = dye(b, 'gold', 2.3),
    dark = dye(b, 'soot', 0.8);
  b.drum(wood[0], 0, 0, [[-0.5, 0.62], [0.3, 0.5], [high * 0.5, 0.46], [high, 0.4]], { tile: surface.wood,
      sides: 10, across: 5 });
  for (const [k, y] of [0.7, high * 0.42, high * 0.72].entries()) {
    lump(b, wood[k], 0, y + 0.55, 0.1, 1.2 - 0.1 * k, 1.35, 1.1, { tile: surface.wood, sides: 10, rows: 6 });
    for (const s of [-1, 1]) {
      lump(b, k === 1 ? gold : red, s * 0.26, y + 0.78, 0.5, 0.36, 0.36, 0.26, { sides: 8 });
      lump(b, dark, s * 0.26, y + 0.78, 0.62, 0.17, 0.17, 0.12, { sides: 6 });
      b.sweep([[s * 0.08, y + 0.94, 0.62, 0.05], [s * 0.45, y + 1.12, 0.48, 0.07]], k ? blue : dark,
          { tile: plain });
      if (k < 2) lump(b, wood[k], s * 0.44, y + 1.2, 0.05, 0.32, 0.42, 0.24, { tile: surface.wood,
          sides: 7 });
    }
    b.sweep([[0, y + 0.72, 0.56, 0.12], [0, y + 0.56, 0.86 + 0.1 * k, 0.1], [0, y + 0.36, 0.84, 0.02]], gold,
        { tile: plain,
      sides: 6 });
    if (!k) for (const s of [-1, 0, 1]) bar(b, [s * 0.16, y + 0.24, 0.6], [s * 0.16, y + 0.1, 0.62], 0.08,
        dye(b, 'linen', 2.6), plain);
  }
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++)
    b.sheet((u, v) => {
      const a = 0.95 - k * 0.3;
      return [s * (0.35 + (1.9 - 0.16 * k) * v * cos(a - 0.35)), high * 0.72 + 0.55 + (1.7 - 0.16 * k) * v *
          sin(a - 0.2) +
        (u - 0.5) * 0.36 * sin(PI * (0.2 + 0.72 * v)), -0.06 * k - 0.1 * v];
    }, [red, gold, blue, wood[2], red][k], plain, { sub: [2, 3], both: true });
}

// ——— What the land makes itself ———
// A cap as high as a house, with a skirt of light under it, and its children round it.
export function greatCap(b, { list = [[0, 0, 4.2], [1.9, 0.9, 2.3], [-1.7, 1.3, 1.6], [-1.3, -1.7, 2.8],
    [2.6, -1.1, 1.2]],
  family = 'accent' } = {}) {
  for (const [k, [x, z, high]] of list.entries()) {
    const y = ground(b, x, z),
      r = high * 0.46,
      lean = 0.1 * high * sin(k * 2.7 + 1),
      skin = k % 2 ? 'petal' : family,
      // From the point down over the shoulder, and in again under a rim that hangs a little here and there. `out`
      // stands proud of it.
      cap = (a, v, out = 0) => {
        const q = min(v * 1.75, 1.75),
          w = (r + out) * sin(min(q, 1.62)) ** 0.85 * (1 + (0.03 * sin(6 * a + k) + 0.02 * sin(11 * a)) * v);
        return [x + lean + w * sin(a), y + high + out - high * 0.42 * (1 - cos(q)) * 0.92 -
            0.05 * r * v * v * (1 + sin(5 * a + k * 2)), z + w * cos(a)];
      };
    b.sweep([[x, y - 0.3, z, high * 0.12], [x + lean * 0.3, y + high * 0.3, z, high * 0.075], [x + lean, y +
        high * 0.74, z, high * 0.07]], dye(b, 'linen', 1.9), { tile: surface.plaster, sides: 9 });
    // The skirt round the stem that is left of the young cap.
    b.sheet((u, v) => {
      const a = u * tau,
        w = high * (0.08 + 0.07 * v);
      return [x + lean * 0.8 + w * sin(a), y + high * (0.56 - 0.05 * v ** 1.6 + 0.012 * sin(a * 5) * v),
        z + w * cos(a)];
    }, dye(b, 'linen', 2.1), surface.fabric, { across: 2, sub: [6, 2], both: true,
      tone: (u, v) => 0.78 + 0.24 * v });
    // The skin is deep and rich, lightest on the crown, and streaked down to the rim.
    b.sheet((u, v) => cap(-u * tau, v), dye(b, skin, 0.55, k), surface.leather, { across: 4, sub: [5, 7],
      tone: (u, v) => 1.5 - 0.95 * v * v + 0.12 * sin(u * tau * 9 + k) * v });
    // Gills run in from the rim, and the light that lives among them falls on every other one.
    b.sheet((u, v) => {
      const p = cap(u * tau, 1);
      return [mix(p[0], x + lean, v), p[1] + 0.1 * high * sin(v * PI * 0.5), mix(p[2], z, v)];
    }, dye(b, 'lamp', 2), glow, { sub: [36, 2], flip: true,
      tone: (u, v) => 0.5 - 0.2 * v + 0.15 * (round(u * 36) % 2) });
    // Flakes as big as plates, close together on the crown and rare near the rim.
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + k,
        at = 0.1 + 0.68 * sqrt((i + 0.4) / 11),
        size = 0.15 - 0.05 * at + 0.03 * sin(i * 5.1);
      b.sheet((p, q) => {
        const w = p * tau,
          // Not quite down to a point, for a point faces nowhere and would be black.
          o = size * (0.03 + 0.97 * q) * (1 + 0.16 * sin(w * 3 + i));
        return cap(a + (o * sin(w)) / max(0.3, sin(at * 1.6)), at + o * 0.6 * cos(w), 0.035 * r * (1 - q ** 4));
      }, dye(b, 'linen', 2.3), plain, { sub: [8, 2], list: b.loose, flip: true,
        tone: (p, q) => 1.04 - 0.24 * q ** 3 - 0.1 * sin(p * tau) });
    }
    if (high > 2) b.light(x + lean, y + high * 0.5, z);
  }
}
export function crystals(b, { high = 4.4, seed = 1 } = {}) {
  const ice = b.land === 'frost' || b.cold,
    dyes = [1.2, 1.8, 2.4].map((s) => dye(b, ice ? 'ice' : 'leaf', s)),
    light = dye(b, 'magic', 2.3);
  for (let k = 0; k < 11; k++) {
    const a = k * 2.4 + seed,
      r = k ? 0.5 + 0.2 * k : 0,
      h = high * (k ? 0.32 + 0.4 * sin(k * 1.7 + seed) ** 2 * (1 - k / 16) : 1),
      [x, z] = [r * sin(a), r * cos(a)],
      y = ground(b, x, z);
    splinter(b, [x, y - 0.3, z], [x + h * 0.36 * sin(a) * (k ? 1 : 0.3), y + h, z + h * 0.36 * cos(a) * (k ?
        1 : 0.3)],
      0.17 + h * 0.115, dyes[(k + 2) % 3], { tile: ice ? frozen : crystalline, sides: 6, waist: 0.5,
          facet: k * 3 });
  }
  for (let k = 0; k < 5; k++) {
    const a = k * 1.3 + seed,
      r = 1.5 + 0.7 * sin(k * 4) ** 2,
      y = 1.6 + 0.6 * k;
    b.drum(light, r * sin(a), r * cos(a), [[y - 0.2, 0.01], [y, 0.1], [y + 0.26, 0.01]], { tile: glow,
        sides: 4, across: 1 });
  }
  b.light(0, high * 0.5, 1, light);
}
// Somebody has given him a good hat.
export function snowman(b) {
  const snow = dye(b, 'snow', 2.6);
  lump(b, snow, 0, 0.6, 0, 1.8, 1.6, 1.7, { sides: 12, rows: 8 });
  lump(b, snow, 0.03, 1.72, 0.02, 1.25, 1.15, 1.2, { sides: 12, rows: 8 });
  lump(b, snow, 0, 2.55, 0.05, 0.86, 0.84, 0.84, { sides: 11, rows: 7 });
  b.sweep([[0, 2.55, 0.42, 0.09], [0.02, 2.5, 0.95, 0.01]], dye(b, 'gourd', 2.2), { tile: plain, sides: 6 });
  for (const s of [-1, 1]) {
    knob(b, dye(b, 'soot', 0.8), s * 0.16, 2.68, 0.4, 0.11, plain);
    b.sweep([[s * 0.5, 1.85, 0.05, 0.05], [s * 1.2, 2.2, 0.2, 0.035], [s * 1.6, 2.7, 0.1, 0.015]], dye(b,
        'bark', 1.4),
      { tile: surface.bark });
  }
  for (const y of [1.45, 1.75, 2.02]) knob(b, dye(b, 'cloth', 2), 0.02, y, 0.6 - 0.12 * abs(y - 1.75) * 3,
      0.13, plain);
  b.sweep(Array.from({ length: 11 }, (_, k) => [0.42 * sin((k / 10) * tau), 2.2 + 0.04 * sin(k), 0.04 +
      0.42 * cos((k / 10) * tau),
    0.1]), dye(b, 'cloth', 2.1), { tile: plain, sides: 5 });
  b.sheet((u, v) => [0.2 + 0.24 * u, 2.2 - 0.85 * v, 0.46 + 0.12 * v], dye(b, 'cloth', 1.9), plain,
      { sub: [2, 4], both: true });
  b.at(0, 2.86, 0.02, 0.3, () => hat(b, { family: 'roof', band: 'gold', size: 1.35 }), 1, 0, 0.12);
}
// A sled that somebody drags firewood on, with runners that curl up in front.
export function sled(b) {
  const red = dye(b, 'cloth', 2),
    wood = dye(b, 'pale', 1.9);
  for (const s of [-1, 1]) b.sweep([[-1.3, 0.1, s * 0.42, 0.05], [0.9, 0.08, s * 0.42, 0.05], [1.45, 0.34,
      s * 0.42, 0.05],
    [1.4, 0.78, s * 0.42, 0.045], [1.12, 0.7, s * 0.42, 0.03]], red, { tile: plain, sides: 6 });
  for (let k = 0; k < 4; k++) plank(b, [-1.2, 0.42, -0.36 + k * 0.24], [1.15, 0.42, -0.36 + k * 0.24], 0.2,
      0.06, wood, k);
  for (const x of [-0.9, 0.7]) for (const s of [-1, 1]) bar(b, [x, 0.1, s * 0.42], [x, 0.4, s * 0.36], 0.07,
      red, plain);
  for (let k = 0; k < 5; k++) b.sweep([[-0.9, 0.56 + (k > 2 ? 0.26 : 0), -0.3 + (k % 3) * 0.3 + (k > 2 ?
      0.15 : 0), 0.14],
    [0.6, 0.56 + (k > 2 ? 0.26 : 0), -0.3 + (k % 3) * 0.3 + (k > 2 ? 0.15 : 0), 0.13]], dye(b, 'bark', 1.6 +
        0.3 * (k % 2)),
  { tile: surface.bark, sides: 6 });
  b.sweep([[1.4, 0.7, 0.42, 0.025], [2.2, 0.2, 0.1, 0.025], [2.9, 0.12, 0.5, 0.025]], dye(b, 'rope', 2),
      { tile: plain });
}
