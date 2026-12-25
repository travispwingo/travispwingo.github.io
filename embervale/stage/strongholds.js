// The great pieces of a stronghold, for each of the six peoples who hold one: the hall where the chief sits,
// the gate between its two towers, the wall around it all and the masts that show from afar whose land one
// is walking on. Drawn with the builder's yard of masonry.js, +z to the front, metres.
import { banner, lantern, pennant } from '../fittings.js';
import { compact } from '../foliage.js';
import { brazier, skull } from '../furniture.js';
import { gable, icicles, logwall, spire, tusk } from '../joinery.js';
import { glow, ink, plain, snowy } from '../masonry.js';
import { surface } from '../paint.js';
import { tent } from '../setpieces.js';
import { crystal } from '../shards.js';
import { HOLDS, HOLD_INKS as inks } from '../tables/camps.js';

const { sin, cos, PI, abs } = Math;
const tau = PI * 2;
const { bone, iron, brass } = ink;
const sides = [-1, 1];

// A carved beam: thick at the foot, bound with metal in three places.
function pillar(y, x, z, tall, c, r = 0.32) {
  y.sweep(
    [[x, -0.9, z, r * 1.25], [x, 0.4, z, r * 1.1], [x, tall * 0.6, z, r], [x, tall, z, r * 0.86]], c.post,
    { sides: 8, tile: surface.bark },
  );
  for (const h of [0.5, tall * 0.48, tall * 0.86])
    y.drum(c.trim, x, z, [[h - 0.09, r * 1.16], [h, r * 1.3], [h + 0.09, r * 1.16]],
      { sides: 8, tile: surface.gold });
}
// A round shield with a boss, leaning on whatever is behind it. Faces +z.
function shield(y, x, h, z, r, color, trim, yaw = 0) {
  y.at(x, h, z, yaw, () => {
    y.drum(color, 0, 0, [[0, r], [0.05, r * 0.96], [0.13, r * 0.3], [0.2, r * 0.26], [0.27, 0]],
      { sides: 12, across: 2, tile: surface.wood });
    y.drum(trim, 0, 0, [[0.0, r * 1.05], [0.08, r * 1.05], [0.08, r * 0.9]],
      { sides: 12, tile: surface.gold });
    y.drum(trim, 0, 0, [[0.12, r * 0.32], [0.24, r * 0.26], [0.33, 0]], { sides: 8, tile: surface.gold });
  }, 1, PI / 2);
}
// The head of a beast at the end of a beam, reaching up and forward: a dragon for the north, a boar for the
// raiders. `s` is its size.
function prow(y, x, h, z, s, c, horned) {
  y.at(x, h, z, 0, () => {
    y.sweep(
      [[0, -0.6, -1.1, 0.34], [0, 0.15, -0.2, 0.36], [0, 1.1, 0.5, 0.33], [0, 2, 0.62, 0.3],
        [0, 2.5, 0.95, 0.31], [0, 2.52, 1.45, 0.22], [0, 2.3, 1.95, 0.13]],
      c.post, { sides: 8, tile: surface.wood, hint: [1, 0, 0] },
    );
    // The lower jaw hangs open, and a comb of gold runs down the neck.
    y.sweep([[0, 2.2, 1, 0.17], [0, 1.95, 1.45, 0.13], [0, 1.9, 1.8, 0.05]], c.post,
      { sides: 6, tile: surface.wood, hint: [1, 0, 0] });
    for (let k = 0; k < 6; k++)
      y.part('gem', c.trim, 0, 0.25 + k * 0.43, -0.5 + k * 0.22 + 0.1 * sin(k), 0.13, 0.52, 0.42, -0.5, 0, 0,
        surface.gold);
    for (const a of sides) {
      y.part('gem', c.light, a * 0.25, 2.62, 1.12, 0.14, 0.16, 0.2, 0, 0, 0, glow);
      y.part('gem', bone, a * 0.13, 2.18, 1.72, 0.07, 0.24, 0.08, 0, 0, 0, plain);
      y.sweep(
        horned
          ? [[a * 0.18, 2.1, 1.3, 0.09], [a * 0.5, 2.1, 1.7, 0.08], [a * 0.55, 2.6, 1.95, 0.01]]
          : [[a * 0.2, 2.65, 0.85, 0.12], [a * 0.42, 3.05, 0.45, 0.08], [a * 0.36, 3.6, 0.35, 0.01]],
        horned ? bone : c.trim, { sides: 6, tile: horned ? plain : surface.gold },
      );
    }
  }, s);
}
// The sign of each people, sewn on its cloth with broad strokes: [from x, y, to x, y, width there, width
// here]. Crossed blades, an axe, the foot of a toad, tusks round a flame, the open eye and the star of the
// north.
const lash = (s, k) => {
  const at = (t) => [-1 + 2 * t, s * 0.62 * sin(t * PI)];
  return [...at(k / 6), ...at((k + 1) / 6), 0.13, 0.13];
};
const signs = [
  [[-0.8, -0.9, 0.75, 0.95, 0.17, 0.03], [0.8, -0.9, -0.75, 0.95, 0.17, 0.03],
    [-0.85, -0.35, -0.3, -0.8, 0.12, 0.12],
    [0.85, -0.35, 0.3, -0.8, 0.12, 0.12]],
  [[0, -1, 0, 1, 0.14, 0.14], [0.05, 0.5, 0.8, 0.5, 0.25, 1.05], [-0.05, 0.5, -0.8, 0.5, 0.25, 1.05]],
  [[0, -0.95, 0, 0, 0.2, 0.26], [0, -0.05, -0.75, 0.6, 0.2, 0.1], [0, -0.05, 0, 0.9, 0.2, 0.1],
    [0, -0.05, 0.75, 0.6, 0.2, 0.1], [-0.88, 0.7, -0.62, 0.5, 0.28, 0.28],
      [-0.14, 0.95, 0.14, 0.95, 0.3, 0.3],
    [0.88, 0.7, 0.62, 0.5, 0.28, 0.28]],
  [[-0.15, -0.8, -0.75, -0.35, 0.16, 0.3], [-0.75, -0.4, -0.55, 0.9, 0.3, 0.02],
    [0.15, -0.8, 0.75, -0.35, 0.16, 0.3],
    [0.75, -0.4, 0.55, 0.9, 0.3, 0.02], [0, -0.35, 0.04, 0.75, 0.5, 0.02]],
  [...[0, 1, 2, 3, 4, 5].flatMap((k) => [lash(1, k), lash(-1, k)]), [0, -0.4, 0, 0, 0.03, 0.34],
    [0, 0.4, 0, 0, 0.03, 0.34]],
  [0, 1, 2, 3, 4, 5].flatMap((k) => {
    const [a, b] = [sin((k * PI) / 3), cos((k * PI) / 3)],
      [m, n] = [sin((k * PI) / 3 + 0.42), cos((k * PI) / 3 + 0.42)],
      [o, q] = [sin((k * PI) / 3 - 0.42), cos((k * PI) / 3 - 0.42)];
    return [[0, 0, a, b, 0.15, 0.1], [a * 0.5, b * 0.5, m * 0.85, n * 0.85, 0.1, 0.06],
      [a * 0.5, b * 0.5, o * 0.85, q * 0.85, 0.1, 0.06]];
  }),
];
// A banner in the colour of its people, with their sign on it. It hangs the way that of fittings.js does.
export function colours(y, id, x, h, z, w, drop) {
  const c = HOLDS[id];
  banner(y, x, h, z, w, drop, c.cloth, surface.fabric);
  const on = (a, b) => {
    const t = 0.4 - (b * 0.36 * w) / drop,
      u = 0.5 + a * 0.36;
    return [x + a * 0.36 * w, h - t * drop, z + 0.05 * sin(u * 9 + t * 3) * t + 0.12 * t * (1 - t) + 0.025];
  };
  for (const [a, b, m, n, from, to] of signs[id]) {
    const long = Math.hypot(m - a, n - b),
      [p, q] = [(n - b) / long, (a - m) / long];
    y.sheet((u, v) => {
      const wide = (u - 0.5) * 1.6 * (from + (to - from) * v);
      return on(a + (m - a) * v + p * wide, b + (n - b) * v + q * wide);
    }, c.trim, surface.gold, { both: true, sub: [1, 2], list: y.fittings });
  }
  for (const s of sides) for (const [k, l] of [[0, 0.5], [0.5, 1]])
    y.sheet((u, v) => {
      const t = 0.02 + (k + (l - k) * (1 - v)) * 0.74,
        a = s * (1.2 + 0.09 * (u - 0.5) * 2);
      return [x + a * 0.36 * w,
        h - t * drop, z + 0.05 * sin((0.5 + a * 0.36) * 9 + t * 3) * t + 0.12 * t * (1 - t) + 0.02];
    }, c.trim, surface.gold, { both: true, sub: [1, 3], list: y.fittings });
}
// The standard before a tent, and the tent of a chief.
export function standard(y, id, tall = 5) {
  const c = HOLDS[id];
  y.sweep([[0, -0.4, 0, 0.1], [0.05, tall, 0, 0.07]], c.post, { sides: 6, tile: surface.wood });
  y.strut([-0.8, tall - 0.35, 0], [0.85, tall - 0.3, 0], 0.1, 0.1, c.post);
  colours(y, id, 0.02, tall - 0.45, 0.08, 1.4, 2.9);
  if (id === 4) crystal(y, 0.05, tall, 0, 0.8, c.light, 0, 1, 0.3);
  else skull(y, 0.03, tall - 0.12, 0.05, 0.85, 0, true);
}
export function chief(y, id) {
  const c = HOLDS[id];
  tent(y, 2.9, 4.9, id);
  skull(y, 0, 3.55, 1.2, 1.5, 0, true);
  for (const s of sides) {
    tusk(y, s * 2.2, 0, 2.6, s * 0.5, 0.4, 4.2, id === 3 ? iron : bone);
    lantern(y, s * 1.5, 2.3, 2.75, 0.7, c.light, c.light);
  }
  colours(y, id, 0, 5.4, 0.25, 1.1, 1.7);
}
const eyeOf = (y, c, w) => {
  const lid = (s) => (u, v) => [(u - 0.5) * w * 2, s * w * (0.06 + 0.6 * sin(u * PI) * v), 0.1 * v];
  for (const s of sides) y.sheet(lid(s), c.cloth, surface.crest, { sub: [9, 2], both: true });
  y.part('ball', inks.ball, 0, 0, 0.04, w * 1.1, w * 0.86, w * 0.3, 0, 0, 0, plain);
  y.part('gem', c.light, 0, 0, w * 0.22, w * 0.44, w * 0.7, w * 0.16, 0, 0, 0, glow);
};

// ——— The hall, eight metres by eleven, open to the front ———
// Its walls stand where tables/camps.js puts the circles that stop a walker.
export const hall = { floor, walls, roof, front };
function floor(y, id) {
  const c = HOLDS[id],
    reed = id === 2,
    stone = id === 4;
  // Boards underfoot, dark towards the back, a carpet down the middle and the seat of the chief at its end.
  y.sheltered(() => {
    for (let k = 0; k < 9; k++)
      y.sheet((u, v) => [(u - 0.5) * 8, 0.07, -5.4 + (k + 1 - v) * 1.18], stone ? c.wall : inks.board,
        stone ? surface.rock : surface.wood,
          { across: 5, tone: (u) => 0.55 + 0.04 * k + 0.1 * sin(u * 31 + k) });
    y.sheet((u, v) => [(u - 0.5) * (1.9 + 0.06 * sin(v * 40)), 0.13, 5.4 - v * 9.4], c.cloth, surface.crest,
      { rise: 5, sub: [2, 2], tone: (u) => 0.75 + 0.45 * sin(u * PI) });
    for (const s of sides)
      y.sheet((u, v) => [s * 0.98 + (u - 0.5) * 0.14, 0.14, 5.4 - v * 9.4], c.trim, surface.gold,
        { rise: 6 });
    throne(y, c, id);
  });
  // Six carved pillars in the hall, and two great ones before it.
  for (const s of sides) {
    for (const z of [-3.6, 0, 3.4]) pillar(y, s * 3.5, z, 3.9, c, 0.22);
    pillar(y, s * 3.75, 5.5, reed ? 4.4 : 4.9, c, 0.4);
    brazier(y, s * 2.6, 0.08, -3.4, 1, c.light === HOLDS[0].light ? undefined : c.light);
    colours(y, id, s * 2.2, 4.3, -5.0, 1.25, 2.9);
    lantern(y, s * 1.9, 3.7, 4.2, 0.85, c.light, c.light);
    shield(y, s * 3.95, 1.7, 1.6, 0.52, c.cloth, c.trim, -s * PI / 2);
    shield(y, s * 3.95, 1.7, -1.8, 0.52, c.post, c.trim, -s * PI / 2);
  }
  for (const z of [5.5, 0, -4.8])
    y.sweep([[-4.5, 4.05, z, 0.2], [0, 4.45, z, 0.22], [4.5, 4.05, z, 0.2]], c.post,
      { sides: 6, tile: surface.wood, hint: [0, 1, 0] });
  y.light(0, 2.4, -2.6, c.light);
  y.light(0, 2.6, 2.6, c.light);
}
function throne(y, c, id) {
  y.box(c.post, 0, 0, -4.5, 3.4, 0.34, 1.7, { tile: surface.wood });
  y.box(c.post, 0, 0.34, -4.6, 1.5, 0.55, 1.0, { tile: surface.wood, top: [1.42, 0.92] });
  y.box(c.cloth, 0, 0.88, -4.55, 1.2, 0.14, 0.86, { tile: surface.fur });
  y.box(c.post, 0, 0.5, -5.1, 1.6, 2.6, 0.26, { tile: surface.wood, top: [1.1, 0.2] });
  y.sheet((u, v) => [(u - 0.5) * (1.16 - 0.3 * v), 1.0 + 1.9 * v, -4.95], c.cloth, surface.crest, {});
  for (const s of sides) {
    y.sweep([[s * 0.72, 0.35, -4.9, 0.12], [s * 0.76, 1.35, -4.6, 0.11], [s * 0.76, 1.42, -4.05, 0.12]],
      c.post,
      { sides: 6, tile: surface.wood });
    y.part('gem', c.trim, s * 0.76, 1.5, -4.0, 0.26, 0.26, 0.26, 0, 0, 0, surface.gold);
    tusk(y, s * 0.7, 2.7, -5.05, s * 0.5, 0.2, 1.3, id === 4 ? c.trim : bone);
  }
  skull(y, 0, 3.05, -5.0, 1.0, 0, id !== 1);
}
function walls(y, id) {
  const c = HOLDS[id];
  if (id === 1 || id === 5) {
    for (const s of sides) logwall(y, 10.2, 3.1, -0.15, 4.25, s * PI / 2, c.wall);
    logwall(y, 8.3, 4, -0.15, -5.55, 0, c.wall);
    for (const s of sides) for (const z of [-4.9, 5])
      y.sweep([[s * 4.3, -0.8, z, 0.36], [s * 4.3, 3.3, z, 0.32]], c.post, { sides: 7, tile: surface.bark });
  } else if (id === 2) {
    // Bundles of reed between bent roots.
    for (const s of sides)
      y.sheet((u, v) => [s * (4.15 + 0.35 * sin(v * PI)), -0.3 + 3.4 * v, s * (0.5 - u) * 10.4], c.wall,
        surface.hair, { across: 9, sub: [2, 3], both: true, tone: (u, v) =>
          0.6 + 0.35 * v + 0.12 * sin(u * 80) });
    y.sheet((u, v) => [(u - 0.5) * 8.6, -0.3 + 4.6 * v, -5.6 - 0.3 * sin(v * PI)], c.wall, surface.hair,
      { across: 7, sub: [2, 3], both: true, tone: (u, v) => 0.5 + 0.3 * v });
    for (const s of sides) for (let k = 0; k < 6; k++) {
      const z = -5.2 + k * 2.05;
      y.sweep([[s * 5.2, -0.7, z + 0.2, 0.2], [s * 4.75, 0.9, z, 0.19], [s * 4.5, 2.4, z + 0.1, 0.17],
        [s * 4.2, 3.5, z, 0.14]], c.post, { sides: 6, tile: surface.bark });
    }
  } else if (id === 4) {
    // Ribs of stone, and long cloths between them in place of a wall.
    for (const s of sides) for (let k = 0; k < 5; k++) {
      const z = -5 + k * 2.5;
      y.sweep([[s * 5.1, -0.6, z, 0.42], [s * 4.8, 1.8, z, 0.34], [s * 4.3, 4, z, 0.26]], c.post,
        { sides: 6, tile: surface.rock });
      if (k < 4) {
        y.box(c.wall, s * 4.5, -0.3, z + 1.25, 0.7, 1.1, 1.9, { tile: surface.rock });
        y.at(s * 4.3, 0, z + 1.25, s * PI / 2, () => banner(y, 0, 3.9, 0, 1.7, 2.8,
          k % 2 ? c.cloth : c.roof, surface.fabric));
      }
    }
    y.box(c.wall, 0, -0.3, -5.7, 8.8, 4.6, 0.6, { tile: surface.rock });
  } else {
    // Upright planks of many heights, held by two beams.
    const plank = (x, z, yaw, k) => {
      const h = 3.1 + 0.3 * sin(k * 5.1);
      y.at(x, 0, z, yaw, () => y.box(k % 4 === 1 ? c.post : c.wall, 0, -0.4, 0, 0.6, h + 0.4, 0.16,
        { tile: surface.wood, cell: 3, top: [0.5, 0.12], tone: () => 0.86 + 0.2 * sin(k * 3.3) }));
    };
    for (const s of sides) {
      for (let k = 0; k < 17; k++) plank(s * 4.25, -5.2 + k * 0.63, s * PI / 2, k);
      for (const h of [0.7, 2.4])
        y.strut([s * 4.42, h, -5.5], [s * 4.42, h + 0.05, 5.3], 0.16, 0.22, c.post, surface.wood);
    }
    for (let k = 0; k < 14; k++) plank(-4.1 + k * 0.63, -5.55, PI, k + 3);
    y.sheet((u, v) => [(u - 0.5) * 8.4 * (1 - v), 2.8 + 4.4 * v, -5.5], c.dark, plain,
      { sub: [1, 1], both: true });
    if (id === 3) for (const s of sides) for (const z of [-4, -1.2, 1.6, 4.4])
      tusk(y, s * 4.5, 0.1, z, s * 0.9, 0, 2.3, iron);
  }
}
function roof(y, id) {
  const c = HOLDS[id];
  // The smoke of its hearth stands over it and shows from afar where somebody lives.
  y.smoke(0, id === 3 ? 8.4 : 8.8, -2.6);
  if (id === 3) return hides(y, c);
  const reed = id === 2;
  gable(y, {
    half: 5.5, len: 13, z: 0.1, eave: reed ? 2.7 : 3, ridge: reed ? 8.9 : 8.3, color: c.roof, trim: c.post,
    sway: 0.75, kick: reed ? 0.5 : 0.95, prow: 0.13, cols: reed ? 20 : 15, rows: reed ? 6 : 10,
    tile: reed ? surface.hair : id === 1 ? surface.bark : id === 0 ? surface.wood : undefined,
    moss: id === 4 ? c.light : undefined, mossy: [0.1, 0.24, 0.3, 0, 0.03, 0][id], snow: y.cold ? 0.3 : 0,
      bare: id === 5,
  });
  if (y.cold) icicles(y, (t) => [(t < 0.5 ? -1 : 1) * 5.15, 3.0, -5 + ((t * 2) % 1) * 10], 26, 0.7);
  // The gable behind the front: a dark triangle with a window of light in it.
  y.sheet((u, v) => [(u - 0.5) * 9.4 * (1 - v), 3.6 + 4.2 * v, 5.0], c.dark, surface.wood,
    { across: 4, sub: [2, 4], both: true, tone: () => 0.7 });
  if (id === 0) {
    // Whatever cloth could be found covers the holes.
    for (const [u, v, w, s] of [[0.3, 0.45, 1.5, 1], [0.7, 0.3, 1.8, 1], [0.35, 0.35, 1.7, -1],
      [0.75, 0.6, 1.3, -1]]) {
      const x = s * 5.5 * (1 - v), h = 3 + 5.3 * (0.6 * v + 0.4 * v ** 2.1) - 0.35;
      y.sheet((a, b) => [x - s * (b - 0.5) * w, h + (b - 0.5) * w * 0.95 + 0.25,
        13 * (u - 0.5) + s * (0.5 - a) * w],
        c.cloth, surface.fabric, { sub: [3, 3], both: true, tone: (a, b) => 0.7 + 0.4 * b });
    }
  }
}
// The raiders stretch the hides of great beasts over tusks and beams of iron.
function hides(y, c) {
  const top = (u, v, up = 0) => {
    const l = 2 * u - 1,
      fall = 0.25 * abs(sin(u * 5 * PI));
    return [5.6 * (1 - v) ** 0.86,
      2.7 + up + 5.4 * v ** 1.15 + fall * (1 - v) + 0.9 * l ** 4 - 0.5 * (1 - l * l) * v,
      l * 6.6 * (1 + 0.13 * v)];
  };
  for (const s of sides) {
    y.sheet((u, v) => {
      const p = top(u, v);
      return [s * p[0], p[1], p[2]];
    }, c.roof, surface.leather, { across: 5, rise: 3, sub: [4, 2], both: true,
      tone: (u, v) => 0.6 + 0.45 * abs(sin(u * 5 * PI)) + 0.1 * v });
    for (let k = 0; k <= 5; k++) {
      const at = (v) => {
        const p = top(k / 5, v, 0.12);
        return [s * p[0], p[1], p[2], 0.17 - 0.06 * v];
      };
      const foot = at(0);
      y.sweep([[foot[0] + s * 0.5, foot[1] - 0.5, foot[2], 0.05], foot, at(0.33), at(0.66), at(1),
        [-s * 0.55, 8.9, foot[2] * 1.13, 0.02]], k % 5 ? bone : c.post,
          { sides: 6, tile: k % 5 ? plain : surface.bark });
    }
    for (const [u, v, w] of [[0.3, 0.4, 0.12], [0.62, 0.6, 0.1], [0.8, 0.25, 0.09]])
      y.sheet((a, b) => {
        const p = top(u + (a - 0.5) * w, v + (b - 0.5) * 0.3, 0.07);
        return [s * p[0] * 1.02, p[1], p[2]];
      }, c.cloth, surface.leather, { sub: [3, 2], both: true });
  }
  for (const s of sides)
    y.sheet((u, v) => [s * 4.4 * (1 - v) * u, 3 + 4.6 * v, -5.6], c.dark, plain, { both: true });
}
// What every people puts over its door.
function front(y, id) {
  const c = HOLDS[id],
    z = 6.4;
  if (id === 5) {
    prow(y, 0, 7.4, 6.7, 1.15, c, false);
    for (const s of sides) shield(y, s * 2.1, 5.1, 5.15, 0.62, c.cloth, c.trim);
    shield(y, 0, 6, 5.15, 0.8, c.post, c.trim);
  } else if (id === 3) {
    prow(y, 0, 6.9, 6.6, 1.25, c, true);
    for (const s of sides) {
      tusk(y, s * 4.6, 0.2, z, s * 1.2, 0.6, 5.6, bone);
      brazier(y, s * 4.9, 0, 8, 1.4, c.light);
    }
    skull(y, 0, 5.1, 5.6, 3, 0, true);
  } else if (id === 0) {
    // The sign of the forty: two crossed blades over a crown they never gave back.
    for (const s of sides) y.at(0, 5.4, 5.3, 0, () => y.box(inks.steel, 0, -1.2, 0.04 * s, 0.24, 3.2, 0.06,
      { tile: surface.armor, top: [0.06, 0.03] }), 1, 0, s * 0.75);
    y.at(0, 5.5, 5.5, 0, () => {
      y.drum(c.trim, 0, 0, [[0, 0.62], [0.3, 0.68], [0.34, 0.6]], { sides: 12, tile: surface.gold });
      for (let k = 0; k < 8; k++) {
        const a = (k * tau) / 8;
        y.sweep([[0.64 * sin(a), 0.2, 0.64 * cos(a), 0.12], [0.74 * sin(a), 0.85, 0.74 * cos(a), 0.01]],
          c.trim,
          { sides: 5, tile: surface.gold });
        y.part('gem', k % 2 ? c.cloth : c.light, 0.68 * sin(a), 0.2, 0.68 * cos(a), 0.13, 0.17, 0.1, 0, 0, 0,
          k % 2 ? plain : glow);
      }
    }, 1.2);
    for (const s of sides) colours(y, id, s * 2.4, 4.3, 5.85, 1.3, 2.6);
  } else if (id === 1) {
    // An axe as long as a man is tall, and another across it.
    for (const s of sides) y.at(0, 5.35, 5.3, 0, () => {
      y.strut([0, -1.6, 0], [0, 1.6, 0], 0.13, 0.13, c.post, surface.wood);
      for (const e of sides)
        y.sheet((u, v) => [e * (0.08 + v * (0.62 + 0.16 * cos((u - 0.5) * 3))),
          1.1 + (u - 0.5) * (0.5 + 1.1 * v), 0.05],
          inks.edge, surface.armor, { sub: [4, 2], both: true });
    }, 1, 0, s * 0.62);
    y.leaves((u, v) => [(u - 0.5) * 8, 4.3 + 0.25 * cos(u * 9) - 0.5 * v, 5.75], 70,
      { size: 0.36, tints: inks.autumn, spread: 1.9 });
  } else if (id === 2) {
    // A roof with two crooked hats, and herbs and small bones that knock together in the wind.
    for (const [x, zz, r, h] of [[-2.2, -2.4, 1.5, 4.2], [2.4, 1.6, 1.2, 3.4]]) y.at(x, 5.6, zz, 0.4,
      () => spire(y, { from: 0.6, to: h, r, color: c.roof, sides: 12, rows: 4, bell: 1.2, tile: surface.hair,
        thick: 0.16, ragged: 1.4, moss: c.cloth, mossy: 0.4 }), 1, 0.1, x * 0.07);
    for (let k = 0; k < 9; k++) {
      const x = -3.4 + k * 0.85,
        l = 0.7 + 0.5 * abs(sin(k * 2.3));
      y.sweep([[x, 4.35, 5.7, 0.016], [x, 4.35 - l, 5.72, 0.012]], bone, { tile: plain });
      if (k % 3 === 1) skull(y, x, 4.1 - l, 5.74, 0.5);
      else if (k % 3) y.leaves((u, v) => [x + (u - 0.5) * 0.3, 4.35 - l - v * 0.4, 5.72 + 0.1 * u], 9,
        { size: 0.2, tints: inks.herbs, spread: 1.6 });
      else y.part('gem', c.light, x, 4.25 - l, 5.72, 0.2, 0.32, 0.2, 0, 0, 0, glow);
    }
    skull(y, 0, 5.2, 5.6, 2.2, 0, true);
  } else {
    // The eye that never closes looks down the way.
    y.at(0, 5.9, 5.5, 0, () => eyeOf(y, c, 1.55));
    y.light(0, 5.9, 6.4, c.light);
    for (const s of sides) {
      y.sweep([[s * 4.6, -0.6, z, 0.5], [s * 5.3, 3, z, 0.42], [s * 4.4, 6.4, z, 0.3],
        [s * 2.2, 8.9, z, 0.18],
        [s * 0.6, 9.6, z, 0.03]], c.post, { sides: 6, tile: surface.rock });
      crystal(y, s * 5.4, 0, z + 0.9, 2.6, c.light, s * 0.15, 1, 0.24);
      crystal(y, s * 6.1, 0, z + 0.4, 1.5, c.cloth, s * 0.4, 2, 0.24);
    }
    crystal(y, 0, 9.4, z, 1.8, c.light, 0, 1, 0.3);
  }
}

// ——— The gate and its towers ———
export function gatetower(y, id) {
  const c = HOLDS[id],
    stone = id === 4;
  for (const a of sides) for (const b of sides)
    y.sweep([[a * 1.5, -1, b * 1.5, 0.3], [a * 1.25, 2.6, b * 1.25, 0.26], [a * 1.12, 7.4, b * 1.12, 0.2]],
      c.post,
      { sides: 7, tile: stone ? surface.rock : surface.bark });
  // The foot is closed all round; higher up one sees through the braces.
  y.box(c.wall, 0, -0.5, 0, 2.8, 3.6, 2.8, { tile: stone ? surface.rock : surface.wood, top: [2.4, 2.4],
    cell: 1.4 });
  y.sheet((u, v) => [(u - 0.5) * 0.24, 1.4 + 1.1 * v, 1.36 - 0.06 * v], c.light, glow, { tone: () => 0.8 });
  for (let k = 0; k < 4; k++) y.at(0, 0, 0, (k * PI) / 2, () => {
    for (const s of sides) y.strut([s * -1.1, 3.2, 1.2], [s * 1.1, 5.2, 1.14], 0.13, 0.13, c.post,
      surface.wood);
    // The breastwork: boards of all lengths, and shields hung over them.
    for (let j = 0; j < 6; j++) y.box(j % 2 ? c.wall : c.post, -1.5 + j * 0.6, 5.3, 1.72, 0.56,
      1.05 + 0.2 * sin(j * 4 + k),
      0.12, { tile: surface.wood, cell: 2, top: [0.34, 0.1] });
    if (k !== 2) shield(y, 0, 5.85, 1.84, 0.5, k ? c.post : c.cloth, c.trim);
  });
  y.box(c.post, 0, 5.05, 0, 3.6, 0.24, 3.6, { tile: surface.wood, cell: 1 });
  y.fire(0, 5.7, 0, 0.8, id === 2 || id === 4 ? c.light : undefined);
  y.drum(iron, 0, 0, [[5.3, 0.2], [5.55, 0.5], [5.72, 0.55]], { sides: 9, tile: plain, tone: () => 1.3 });
  if (id === 3) for (const a of sides) for (const b of sides) tusk(y, a * 1.2, 7, b * 1.2, -a * 0.3,
    -b * 0.3, 2.2, bone);
  else y.at(0, 0, 0, PI / 8, () => spire(y, { from: 7.2, to: id === 2 ? 11.4 : 10.4, r: 2.6, color: c.roof,
    sides: 14,
    rows: 5, bell: id === 4 ? 1.8 : 1.25, thick: 0.15, snow: y.cold, ragged: 0.8,
      mossy: id === 2 ? 0.35 : 0.08,
    tile: id === 2 ? surface.hair : id === 1 ? surface.bark : id === 0 ? surface.wood : undefined }));
  colours(y, id, 0, 4.9, 1.62, 1.5, 3.4);
  for (const s of sides) lantern(y, s * 1.28, 4.5, 1.8, 0.6, c.light, c.light);
}
// The beam from tower to tower, with the leaves of the gate thrown open on the inside.
export function gate(y, id) {
  const c = HOLDS[id];
  y.sweep([[-4.4, 5.3, 0, 0.34], [0, 5.75, 0, 0.36], [4.4, 5.3, 0, 0.34]], c.post,
    { sides: 8, tile: surface.bark, hint: [0, 1, 0] });
  y.sweep([[-4.2, 4.5, 0, 0.2], [0, 4.75, 0, 0.2], [4.2, 4.5, 0, 0.2]], c.post,
    { sides: 6, tile: surface.wood, hint: [0, 1, 0] });
  for (let k = 0; k < 9; k++) {
    const x = -3.4 + k * 0.85;
    y.sweep([[x, 4.6, 0, 0.12], [x, 6.5 + 0.35 * sin(k * 2.2), 0.12, 0.1],
      [x, 7.2 + 0.35 * sin(k * 2.2), 0.2, 0.01]],
      k % 2 ? c.wall : c.post, { sides: 6, tile: surface.bark });
  }
  if (id === 4) y.at(0, 5.6, 0.5, 0, () => eyeOf(y, c, 0.95));
  else skull(y, 0, 5.0, 0.42, 2.5, 0, id !== 1);
  for (const s of sides) {
    colours(y, id, s * 2.2, 5.2, 0.4, 1.15, 2.1);
    // One leaf, on three bands of iron.
    y.at(s * 3.6, 0, -0.5, s * 1.15, () => {
      for (let j = 0; j < 5; j++) y.box(j % 2 ? c.wall : c.post, -s * (0.3 + j * 0.56), 0.05, 0, 0.54,
        3.7 + 0.2 * sin(j * 3), 0.2,
        { tile: surface.wood, cell: 2, top: [0.4, 0.16] });
      for (const h of [0.7, 1.9, 3.1]) y.box(iron, -s * 1.42, h, 0, 2.8, 0.2, 0.3,
        { tile: plain, tone: () => 1.35 });
      for (let j = 0; j < 4; j++) for (const h of [0.8, 2, 3.2])
        y.part('gem', c.trim, -s * (0.5 + j * 0.62), h, 0.17, 0.13, 0.13, 0.1, 0, 0, 0, surface.gold);
    });
    y.sweep([[s * 1.3, 5.2, 0, 0.035], [s * 1.5, 4.2, 0.1, 0.035], [s * 3.2, 3.2, -0.9, 0.035]], iron,
      { tile: plain });
  }
  if (y.cold) y.part('drift', inks.snow, 0, 5.95, 0, 5.4, 0.4, 0.7, 0, 0, 0, snowy);
}
// A mast one sees above the trees.
export function mast(y, id) {
  const c = HOLDS[id];
  y.sweep([[0, -1, 0, 0.4], [0.05, 5, 0, 0.3], [0, 10, 0.05, 0.2], [0.02, 13, 0, 0.09]], c.post,
    { sides: 8, tile: surface.bark });
  for (const h of [1.2, 4.6, 8.4]) y.drum(c.trim, 0, 0, [[h - 0.1, 0.42], [h, 0.48], [h + 0.1, 0.4]],
    { sides: 8, tile: surface.gold });
  y.strut([-1.5, 11.4, 0.1], [1.5, 11.5, 0.1], 0.16, 0.16, c.post, surface.wood);
  colours(y, id, 0, 11.3, 0.3, 2.4, 6.4);
  pennant(y, 0, 13.1, 0, 2.8, c.cloth);
  // Ropes hold it from the sides and from behind, so that none runs across the cloth.
  for (const a of [PI * 0.5, PI * 0.86, PI * 1.14, PI * 1.5]) {
    y.sweep([[0.2 * sin(a), 9.8, 0.2 * cos(a), 0.035], [1.7 * sin(a), 4.2, 1.7 * cos(a), 0.035],
      [3.1 * sin(a), -0.1, 3.1 * cos(a), 0.035]], inks.rope, { tile: plain });
    y.sweep([[3 * sin(a), 0.5, 3 * cos(a), 0.09], [3.2 * sin(a), -0.5, 3.2 * cos(a), 0.05]], c.post,
      { sides: 5 });
  }
  if (id === 4) crystal(y, 0, 12.8, 0, 1.4, c.light, 0, 1, 0.3);
  else skull(y, 0, 11.6, 0.35, 1.7, 0, true);
  for (const s of sides) lantern(y, s * 1.35, 11, 0.1, 0.8, c.light, c.light);
}
// The wall of a stronghold: whole trunks, twice as tall as a man, on a bank of earth, with a shield here
// and a torch there. `ground(x, z)` is the land in the frame of the place.
export function rampart(y, r, from, to, ground, id) {
  const c = HOLDS[id],
    n = Math.round(((to - from) * r) / (compact ? 0.7 : 0.62)),
    snow = compact ? 4 : 2; // on every how many posts
  for (let k = 0; k <= n; k++) {
    const a = from + ((to - from) * k) / n,
      [s, t] = [sin(a), cos(a)],
      g = ground(r * s, r * t),
      h = 3 + 0.35 * y.rand() + 0.35 * (k % 7 === 3),
      lean = 0.16 + 0.12 * y.rand();
    y.sweep([[r * s, g - 0.6, r * t, compact ? 0.37 : 0.33],
      ...(compact ? [] : [[(r + lean * 0.5) * s, g + h * 0.7, (r + lean * 0.5) * t, 0.29]]),
      [(r + lean) * s, g + h, (r + lean) * t, compact ? 0.29 : 0.2], [(r + lean) * s, g + h + 0.6, (r + lean) * t, 0.012]],
      k % 5 === 2 ? c.wall : c.post, { sides: compact ? 5 : 6, tile: id === 4 ? surface.rock : surface.bark });
    if (y.cold && k % snow === 1) y.part('drift', inks.snow, (r + 0.1) * s, g + h * 0.96, (r + 0.1) * t, 0.62,
      0.4, 0.62, 0, 0, 0,
      snowy);
    if (k % 9 === 5) y.at((r - 0.32) * s, g, (r - 0.32) * t, a + PI, () => shield(y, 0, 1.9, 0, 0.58,
      k % 2 ? c.cloth : c.roof, c.trim));
    if (k % 9 === 0) y.at((r + 0.42) * s, g, (r + 0.42) * t, a, () => shield(y, 0, 2.1, 0, 0.62,
      k % 2 ? c.cloth : c.roof, c.trim));
    if (k % 13 === 9) y.at((r - 0.4) * s, g + 2.3, (r - 0.4) * t, a + PI, () =>
      lantern(y, 0, 0.6, 0.1, 0.8, c.light, c.light));
  }
  // Two bands of rope run round the inside, one metre and two metres up.
  const m = Math.ceil(((to - from) * r) / 2.4);
  for (const h of [1, 2.2]) y.sweep(Array.from({ length: m + 1 }, (_, k) => {
    const a = from + ((to - from) * k) / m,
      [s, t] = [(r - 0.3) * sin(a), (r - 0.3) * cos(a)];
    return [s, ground(s, t) + h, t, 0.09];
  }), inks.cord, { sides: 5, tile: surface.leather, hint: [0, 1, 0] });
}
