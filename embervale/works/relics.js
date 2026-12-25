// The things of small scenes that somebody put up and others remember: a grave, a lamp that is still tended,
// a signpost, a swing, a scarecrow in a knight's cape, a shrine, the hand of a fallen king.
import { abs, arch, atan2, bar, cos, glow, ground, hypot, knob, lump, max, mix, PI, plain, sin, smooth, sqrt,
  surface, tau } from './kit.js';
import { shade } from '../palette.js';
import { block, dye, flowers, fruit, hat, crowns, lantern, pole, tablet, turf } from './things.js';

// A star of eight points, flat against z = 0: the sign of the crown on graves and shrines.
const star = (b, x, y, z, r, color, tile = surface.gold) => {
  for (let k = 0; k < 8; k++) {
    const a = (k * tau) / 8,
      far = r * (k % 2 ? 0.62 : 1),
      at = (q, d, h) => [x + d * sin(q), y + d * cos(q), z + h];
    for (const s of [-1, 1]) {
      const [p, q, t] = [at(a, far, 0), at(a + (s * tau) / 16, r * 0.36, 0), [x, y, z + r * 0.24]];
      b.sheet((u, v) => p.map((_, i) => mix(mix(p[i], q[i], u), t[i], v)), color, tile,
        { crop: [0.3, 0.3, 0.6, 0.6], flip: s > 0, tone: () => (s > 0 ? 0.86 : 1.2) });
    }
  }
};
// ——— Grave ———
export function headstone(b, { family = 'stone', high = 1.5 } = {}) {
  const half = (v) => (v < 0.66 ? 0.46 : 0.46 * sqrt(max(0, 1 - ((v - 0.66) / 0.34) ** 2)));
  b.at(0, -0.12, 0, 0, () => {
    tablet(b, half, high, 0.26, dye(b, family, 2.2),
      { rows: 12, edge: 0.05, tone: (u, v) => 0.72 + 0.36 * v });
    // A raised hem follows the edge, and the field inside is a shade darker.
    const hem = Array.from({ length: 13 }, (_, k) => {
      const v = k < 3 ? 0.2 + (k * 0.46) / 3 : k > 9 ? 0.2 + ((12 - k) * 0.46) / 3
        : 0.66 + 0.25 * sin(((k - 3) / 6) * PI),
        x = k < 3 ? -0.35 : k > 9 ? 0.35 : -0.35 * cos(((k - 3) / 6) * PI);
      return [x, v * high, 0.13, 0.035];
    });
    b.sweep(hem, dye(b, family, 2.9), { tile: surface.rock, hint: [0, 0, 1] });
    star(b, 0, high * 0.68, 0.135, 0.27, dye(b, 'gold', 2.8), plain);
    for (const [h, w] of [[0.42, 0.22], [0.34, 0.25], [0.26, 0.16]]) block(b, dye(b, family, 0.5), 0,
      high * h, 0.13, w * 2, 0.035, 0.02, { tile: plain });
    block(b, dye(b, family, 1.7), 0, 0, 0, 1.24, 0.24, 0.52, { tile: surface.rock });
    turf(b, -0.05, high - 0.05, 0, 0.26, 0.1, 0.3);
    turf(b, 0.52, 0.2, 0.05, 0.4, 0.2, 0.5);
  });
}
// The mound in front of the stone, kept short by somebody's hand, with a border of white pebbles.
export function mound(b, { long = 2, wide = 1.05 } = {}) {
  b.sheet((u, v) => {
    const a = u * tau,
      k = 1 - v,
      [x, z] = [(wide / 2) * 1.2 * k * sin(a) * (1 + 0.1 * abs(cos(a))), (long / 2) * 1.1 * k * cos(a)];
    return [x, ground(b, x, z) - 0.06 + 0.42 * (1 - k ** 2.6), z];
  }, dye(b, b.cold ? 'snow' : 'moss', 2.1), b.cold ? plain : surface.moss,
    { across: 3, sub: [5, 4], tone: (u, v) => 0.7 + 0.4 * v });
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * tau + 0.17,
      [x, z] = [wide * 0.72 * sin(a), long * 0.64 * cos(a)];
    if (cos(a) < -0.86) continue;
    lump(b, dye(b, 'stone', 2.8, k + 1), x, ground(b, x, z) + 0.05, z, 0.24, 0.17, 0.2,
      { sides: 6, rows: 3, yaw: a });
  }
}
// An open helmet with a crest that was once red.
export function helmet(b) {
  const steel = dye(b, 'iron', 2.8);
  b.drum(steel, 0, 0, [[-0.02, 0.2], [0.12, 0.215], [0.26, 0.17], [0.34, 0.08], [0.37, 0.001]],
    { tile: plain, sides: 12, across: 3, tone: (u, v) => 0.8 + 0.2 * v + 0.25 * cos(u * tau - 0.6) ** 8 });
  b.drum(dye(b, 'gold', 2), 0, 0, [[-0.03, 0.225], [0.03, 0.225]],
    { tile: surface.gold, sides: 10, across: 5 });
  b.sweep([[0, 0.03, 0.225, 0.03], [0, 0.18, 0.21, 0.03], [0, 0.34, 0.1, 0.03], [0, 0.4, -0.02, 0.03]],
    dye(b, 'gold', 2.2), { tile: surface.gold });
  for (const s of [-1, 1]) block(b, steel, s * 0.17, -0.17, 0.09, 0.05, 0.2, 0.17, { tile: plain });
  b.sheet((u, v) => {
    const a = 0.5 + u * 2.6;
    return [0.02 * sin(u * 9), 0.17 + (0.21 + 0.2 * v) * sin(a) - 0.1 * v * u * u,
      (0.2 + 0.16 * v) * cos(a) - 0.12 * u * v];
  }, dye(b, 'cloth', 1.8), surface.fur, { sub: [7, 1], both: true, tone: (u, v) => 0.8 + 0.3 * v });
}

// ——— The lamp that somebody still lights ———
// A post of wrought iron grown crooked, with a leaf at every joint and a lamp on its hook.
export function lampPost(b, { high = 3.5, lit = true } = {}) {
  const iron = dye(b, 'iron', 1.8);
  block(b, dye(b, 'stone', 1.8), 0, -0.3, 0, 0.92, 0.56, 0.92, { tile: surface.rock });
  block(b, dye(b, 'stone', 2.3), 0, 0.24, 0, 0.66, 0.26, 0.66, { tile: surface.rock });
  turf(b, 0.3, 0.27, 0.3, 0.42, 0.14);
  const path = Array.from({ length: 13 }, (_, k) => {
    const t = k / 12;
    if (t < 0.7) return [0.14 * sin(t * 5), 0.4 + (high * t) / 0.7, 0.05 * sin(t * 7), 0.085 - 0.035 * t];
    const a = ((t - 0.7) / 0.3) * PI * 1.12;
    return [-0.05 + 0.62 * (1 - cos(a)) * 0.9, 0.4 + high + 0.52 * sin(a), 0, 0.06 - 0.1 * (t - 0.7)];
  });
  b.sweep(path, iron, { tile: plain, sides: 6 });
  for (const t of [1, 4, 7]) {
    const [x, y, z] = path[t];
    b.drum(dye(b, 'gold', 2), x, z, [[y - 0.09, 0.07], [y, 0.13], [y + 0.09, 0.07]],
      { tile: surface.gold, sides: 7, across: 2 });
  }
  // Two curls of iron and three leaves of gold in the bend.
  b.sweep([[0.02, high - 0.35, 0, 0.035], [0.4, high - 0.1, 0, 0.03], [0.5, high + 0.3, 0, 0.026],
    [0.24, high + 0.36, 0, 0.022], [0.24, high + 0.16, 0, 0.014]], iron, { tile: plain });
  for (const [x, y, a] of [[0.36, high + 0.92, 0.6], [0.0, high + 0.76, 2.1], [0.93, high + 0.86, -0.5]])
    b.sheet((u, v) => [x + (u - 0.5) * 0.17 * sin(PI * v) * cos(a) - 0.32 * v * sin(a),
      y + 0.32 * v * cos(a) + (u - 0.5) * 0.17 * sin(PI * v) * sin(a), 0.02 + 0.06 * sin(PI * u)],
      dye(b, 'gold', 2.2), plain, { sub: [2, 3], both: true });
  const [x, y, z] = path[12];
  b.at(x, y + 0.02, z, 0, () => lantern(b, { size: 1.05, lit }));
}
export function oilCan(b) {
  b.drum(dye(b, 'brass', 1.9), 0, 0, [[0, 0.19], [0.22, 0.2], [0.34, 0.09], [0.42, 0.075], [0.43, 0.001]],
    { tile: surface.gold, sides: 9, across: 3 });
  b.sweep([[0.14, 0.12, 0, 0.032], [0.3, 0.24, 0, 0.026], [0.42, 0.46, 0, 0.016]], dye(b, 'brass', 1.7),
    { tile: surface.gold });
  b.sweep([[-0.08, 0.38, 0, 0.018], [-0.28, 0.36, 0, 0.02], [-0.27, 0.12, 0, 0.018], [-0.19, 0.08, 0, 0.016]],
    dye(b, 'iron', 1.7), { tile: plain });
}
export function stool(b, { family = 'pale' } = {}) {
  b.drum(dye(b, family, 2.1), 0, 0, [[0.4, 0.001], [0.41, 0.27], [0.49, 0.28], [0.5, 0.001]],
    { tile: surface.wood, sides: 9, across: 1 });
  for (let k = 0; k < 3; k++) bar(b, [0.27 * sin(k * 2.09), 0, 0.27 * cos(k * 2.09)],
    [0.15 * sin(k * 2.09), 0.43, 0.15 * cos(k * 2.09)], 0.065, dye(b, family, 1.5, k + 1));
}
// Half a log, worn smooth by sitting.
export function logSeat(b, { long = 1.7 } = {}) {
  b.sheet((u, v) => {
    const a = (u - 0.5) * PI;
    return [(v - 0.5) * long, 0.36 - 0.27 * cos(a) * 0.9 - 0.02 * sin(v * PI), 0.27 * sin(a)];
  }, dye(b, 'bark', 1.9), surface.bark, { across: 2, sub: [3, 1], flip: false });
  b.sheet((u, v) => [(u - 0.5) * long, 0.365 - 0.03 * sin(u * PI), (0.5 - v) * 0.54], dye(b, 'pale', 2.3),
    surface.wood, { sub: [3, 1] });
  for (const s of [-1, 1]) {
    b.sheet((u, v) => { const a = (u - 0.5) * PI * s;
      return [(s * long) / 2, 0.36 - 0.243 * cos(a) * v, 0.27 * sin(a) * (0.02 + 0.98 * v) * 1]; },
      dye(b, 'pale', 1.8), surface.wood, { sub: [6, 1], both: true });
    b.rock(s * long * 0.3, 0.04, 0, 0.42, 0.36, 0.5, s + 2, dye(b, 'stone', 1.8, s + 3), true);
  }
}

// ——— Signs ———
// A pointing board, its foot at x = 0 and its point at +x. Its letters are strokes of paint.
export function pointer(b, { long = 1.25, family = 'pale', letters = 'cloth', seed = 1 } = {}) {
  const [h, z] = [0.17, 0.05],
    half = (u) => (u > 0.8 ? h * 1.25 * (1 - (u - 0.8) / 0.2) : h * (0.94 + 0.08 * sin(u * 9 + seed))),
    color = dye(b, family, 2.2, seed);
  for (const s of [-1, 1]) b.sheet((u, v) => { const t = s > 0 ? u : 1 - u;
    return [t * long, (2 * v - 1) * half(t), s * z]; }, color, surface.wood,
    { sub: [5, 1], tone: (u, v) => 0.84 + 0.24 * v });
  for (const s of [-1, 1]) b.sheet((u, v) => [u * long, s * half(u), (0.5 - v) * 2 * z * s], color,
    surface.wood, { sub: [5, 1], tone: () => (s > 0 ? 1.2 : 0.55) });
  b.sheet((u, v) => [0, (v * 2 - 1) * half(0), (u - 0.5) * 2 * z], color, surface.wood, { tone: () => 0.7 });
  for (const s of [-1, 1])
    for (let k = 0; k < 6; k++) {
      const x = 0.2 + 0.105 * k,
        tall = [0.09, 0.055, 0.055, 0.1, 0.055, 0.085][(k * seed) % 6];
      b.sheet((u, v) => [x + (u - 0.5) * 0.062 * s + 0.02 * v, -0.05 + tall * 1.35 * v, s * (z + 0.006)],
        dye(b, letters, 1.4), plain, { list: b.trimmings });
      if (k % 2) b.sheet((u, v) => [x + (u - 0.2) * 0.1 * s, -0.055 + tall * (k % 3 ? 1.3 : 0.55) + 0.034 * v,
        s * (z + 0.007)], dye(b, letters, 1.4), plain, { list: b.trimmings });
    }
}
// The post of a signpost: standing with a splintered top, or lying, with its boards.
export function fallenPost(b) {
  const oak = dye(b, 'wood', 1.8);
  // The stump that is left, still wedged with stones.
  pole(b, [[0, -0.3, 0, 0.17], [0.02, 0.3, 0, 0.16], [0.05, 0.62, 0.01, 0.13]], oak, { sides: 7 });
  for (let k = 0; k < 5; k++) b.drum(dye(b, 'pale', 2.3, k), 0.05 + 0.08 * cos(k * 1.3), 0.08 * sin(k * 1.3),
    [[0.56, 0.055], [0.7 + 0.16 * abs(sin(k * 2)), 0.001]], { tile: plain, sides: 4, across: 1 });
  b.at(0.35, 0.17, 0.1, -0.32, () => {
    const at = (t) => [t * 3.1, ground(b, 0.35 + t * 3, 0.1 + t) * 0.9 * t + 0.02, 0];
    pole(b, [[...at(0.02), 0.1], [...at(0.1), 0.15], [...at(0.5), 0.15], [...at(0.97), 0.135]], oak,
      { sides: 7 });
    for (let k = 0; k < 4; k++) b.at(...at(0.05), 0,
      () => b.sweep([[0, 0.05 * cos(k * 1.6), 0.05 * sin(k * 1.6), 0.05],
      [-0.24 - 0.1 * (k % 2), 0.09 * cos(k * 1.6), 0.09 * sin(k * 1.6), 0.004]], dye(b, 'pale', 2.4, k + 1),
      { tile: surface.wood, sides: 4 }));
    // Its golden cap still points at where the sky used to be.
    b.at(...at(1), 0, () => b.at(0, 0, 0, 0, () => {
      b.drum(dye(b, 'gold', 2.1), 0, 0, [[-0.05, 0.16], [0.06, 0.19], [0.1, 0.1], [0.24, 0.13], [0.4, 0.001]],
        { tile: surface.gold, sides: 8, across: 2 });
    }, 1, 0, -PI / 2));
    // Two boards still hold on. One shows the way to the clouds, the other one straight into the earth.
    b.at(at(0.86)[0], at(0.86)[1] + 0.05, 0.1, 0.1, () => pointer(b, { long: 1.45, seed: 1 }), 1.1, -0.1,
      1.32);
    b.at(at(0.62)[0], at(0.62)[1] + 0.05, 0.12, -0.15,
      () => pointer(b, { long: 1.3, family: 'roof', letters: 'linen', seed: 2 }), 1.1, -0.1, 1.86);
  });
  b.at(1.35, ground(b, 1.35, 1.05) + 0.07, 1.05, 0.5,
    () => pointer(b, { long: 1.35, family: 'cloth', letters: 'linen', seed: 3 }), 1.1, -PI / 2 + 0.12, 0);
  b.at(0.5, ground(b, 0.5, -0.8) + 0.92, -0.8, -0.3, () => pointer(b, { long: 1.35, seed: 4 }), 1.1, 0.1,
    -1.05);
}
// What somebody has put up instead: a stick, a shingle and a chalked arrow that points both ways.
export function newSign(b) {
  pole(b, [[0, -0.2, 0, 0.055], [0.05, 0.7, 0, 0.05], [0, 1.42, 0.02, 0.04]], dye(b, 'bark', 2),
    { tile: surface.bark, sides: 6 });
  b.at(0.02, 1.12, 0.07, 0, () => {
    b.box(dye(b, 'pale', 2.5), 0, -0.19, 0, 0.94, 0.38, 0.06,
      { tile: surface.wood, cell: 3, top: [0.9, 0.06] });
    bar(b, [-0.3, 0, 0.045], [0.3, 0, 0.045], 0.045, dye(b, 'cloth', 1.3), plain);
    for (const s of [-1, 1]) for (const h of [-1, 1]) bar(b, [s * 0.34, 0, 0.045], [s * 0.2, h * 0.11, 0.045],
      0.045, dye(b, 'cloth', 1.3), plain);
    for (let k = 0; k < 4; k++) lump(b, dye(b, 'rope', 2), 0, -0.1 + 0.055 * k, 0.03, 0.15, 0.05, 0.13,
      { sides: 6, rows: 2 });
  }, 1, 0, 0.09);
}

// ——— Under the old tree ———
// A mighty bough that leaves the trunk at the origin along +x, with a swing for one and a half. The trunk
// itself is a tree of the land, so this scene is only raised where the stage can grow one.
export function swing(b, { high = 4.1, reach = 4.6, seat = 2.75, doll = true } = {}) {
  const bark = dye(b, 'bark', 1.9),
    path = [[-1.9, high - 2.5, -0.55, 0.85], [0, high - 1.3, 0, 0.62], [reach * 0.25, high - 0.35, 0.1, 0.45],
      [reach * 0.55, high + 0.06, 0, 0.34], [reach * 0.8, high + 0.02, -0.1, 0.27],
      [reach, high + 0.3, 0, 0.18], [reach + 0.9, high + 0.9, 0.2, 0.05]];
  b.sweep(path, bark, { tile: surface.bark, sides: 8 });
  b.sweep([[reach * 0.4, high - 0.05, 0, 0.22], [reach * 0.4 + 0.5, high + 0.8, 0.5, 0.13],
    [reach * 0.4 + 0.8, high + 1.5, 0.7, 0.04]], bark, { tile: surface.bark, sides: 6 });
  b.sweep([[reach * 0.74, high, 0, 0.17], [reach * 0.88, high - 0.25, -0.7, 0.1],
    [reach, high - 0.1, -1.2, 0.03]], bark, { tile: surface.bark, sides: 6 });
  turf(b, reach * 0.36, high + 0.18, 0.05, 1.5, 0.3, 0.7);
  turf(b, reach * 0.66, high + 0.3, 0, 0.9, 0.2, 0.44);
  // A lantern for whoever comes home late.
  b.at(reach * 0.4, high - 0.92, 0.36, 0, () => lantern(b, { size: 0.7 }));
  b.sweep([[reach * 0.4, high + 0.3, 0, 0.02], [reach * 0.4, high + 0.1, 0.38, 0.02],
    [reach * 0.4, high - 0.2, 0.36, 0.02]], dye(b, 'rope', 1.8), { tile: surface.hair, sides: 4 });
  // It still swings a little, as if somebody had only just jumped off.
  const [x, drop, push] = [seat, high - 0.75, 0.55];
  for (const s of [-1, 1]) {
    b.sweep([[x + s * 0.42, high + 0.04, 0, 0.05], [x + s * 0.4, high - drop * 0.5, push * 0.55, 0.045],
      [x + s * 0.38, high - drop + 0.02, push, 0.05]], dye(b, 'rope', 2.2), { tile: surface.hair, sides: 5 });
    b.at(x + s * 0.42, high + 0.05, 0, 0, () => b.drum(dye(b, 'rope', 2.4), 0, 0,
      [[-0.13, 0.28], [-0.1, 0.4], [0.1, 0.4], [0.13, 0.28]], { tile: surface.hair, sides: 9, across: 4 }), 1,
      0, PI / 2);
    b.at(x + s * 0.38, high - drop - 0.05, push, 0,
      () => knob(b, dye(b, 'rope', 1.9), 0, 0, 0, 0.13, surface.hair));
  }
  b.at(x, high - drop, push, 0, () => {
    b.box(dye(b, 'cloth', 2), 0, 0, 0, 1.06, 0.09, 0.42, { tile: surface.wood, cell: 2, top: [1, 0.38] });
    if (doll) b.at(0.12, 0.09, 0, -0.2, () => ragDoll(b));
  }, 1, -0.16);
}
// A doll of rags with buttons for eyes, sitting.
export function ragDoll(b) {
  b.drum(dye(b, 'roof', 2.2), 0, 0, [[0, 0.17], [0.16, 0.13], [0.3, 0.07], [0.31, 0.001]],
    { tile: surface.fabric, sides: 8, across: 2 });
  lump(b, dye(b, 'linen', 2.2), 0, 0.42, 0.01, 0.25, 0.25, 0.23, { sides: 8, rows: 5 });
  for (const s of [-1, 1]) {
    b.sweep([[s * 0.06, 0.05, 0.08, 0.045], [s * 0.08, 0.07, 0.26, 0.042], [s * 0.09, -0.08, 0.32, 0.045]],
      dye(b, 'cloth', 2.1), { tile: surface.fabric, sides: 5 });
    b.sweep([[s * 0.07, 0.27, 0.02, 0.035], [s * 0.2, 0.16, 0.06, 0.035], [s * 0.22, 0.05, 0.1, 0.04]],
      dye(b, 'linen', 2), { tile: surface.fabric, sides: 5 });
    b.part('gem', dye(b, 'soot', 0.4), s * 0.05, 0.44, 0.125, 0.045, 0.045, 0.025, 0, 0, 0, plain);
    b.sweep([[s * 0.1, 0.5, 0, 0.055], [s * 0.17, 0.4, 0.01, 0.045], [s * 0.18, 0.27, 0.04, 0.03]],
      dye(b, 'accent', 2), { tile: surface.hair, sides: 5 });
  }
  lump(b, dye(b, 'accent', 2), 0, 0.5, -0.025, 0.28, 0.17, 0.26, { tile: surface.hair, sides: 8, rows: 3 });
}

// ——— In the field ———
// A scarecrow who has come into the armour of somebody greater. The crows are not impressed.
export function scarecrow(b, { high = 2.5 } = {}) {
  const wood = dye(b, 'bark', 2),
    [hip, arm] = [high * 0.4, high * 0.72];
  pole(b, [[0, -0.3, 0, 0.09], [0.04, high * 0.5, 0, 0.085], [0, high * 0.86, 0.02, 0.07]], wood,
    { tile: surface.bark, sides: 6 });
  pole(b, [[-1.32, arm + 0.14, 0, 0.055], [0, arm, 0.02, 0.07], [1.32, arm - 0.1, 0, 0.05]], wood,
    { tile: surface.bark, sides: 6 });
  // Tunic stuffed with straw, a rope for a belt, and patches.
  b.drum(dye(b, 'hide', 2), 0, 0, [[hip - 0.32, 0.4], [hip + 0.1, 0.3], [arm - 0.12, 0.36], [arm + 0.13, 0.2],
    [arm + 0.18, 0.1]], { tile: surface.fabric, sides: 9, across: 3 });
  b.drum(dye(b, 'rope', 2.2), 0, 0, [[hip + 0.05, 0.33], [hip + 0.16, 0.33]],
    { tile: surface.hair, sides: 9, across: 3 });
  for (const [x, y, z, f] of [[0.12, hip + 0.42, 0.335, 'roof'],
    [-0.16, hip - 0.1, 0.35, 'cloth']]) b.sheet((u, v) => [x + (u - 0.5) * 0.22, y + (v - 0.5) * 0.22,
    z - 0.05 * (2 * u - 1) ** 2 * abs(x) * 4], dye(b, f, 2), surface.fabric);
  for (const s of [-1, 1]) b.sweep([[s * 0.24, arm + 0.02, 0, 0.17],
    [s * 0.7, arm + 0.02 - s * 0.04, 0, 0.14], [s * 1.02, arm - 0.06 - s * 0.06, 0, 0.18]],
    dye(b, 'hide', 2.2), { tile: surface.fabric, sides: 7 });
  // Straw bursts out of sleeves and hem.
  const straw = (x, y, z, dx, dy, n) => {
    for (let k = 0; k < n; k++) {
      const a = k * 2.4;
      bar(b, [x, y, z], [x + dx + 0.12 * sin(a), y + dy + 0.1 * cos(a * 1.7), z + 0.12 * cos(a)], 0.035,
        dye(b, 'straw', 1.8 + 0.3 * (k % 4), k + 1), plain);
    }
  };
  for (const s of [-1, 1]) straw(s * 1, arm - 0.07 - s * 0.07, 0, s * 0.3, -0.08, 9);
  for (let k = 0; k < 14; k++) straw(0.33 * sin(k * 0.45), hip - 0.28, 0.33 * cos(k * 0.45),
    0.05 * sin(k * 0.45), -0.26, 2);
  // Two great pauldrons with gold rims.
  for (const s of [-1, 1]) b.at(s * 0.42, arm + 0.12, 0, 0, () => {
    b.drum(dye(b, 'iron', 2.9), 0, 0, [[-0.16, 0.3], [0.02, 0.29], [0.15, 0.19], [0.21, 0.001]],
      { tile: plain, sides: 10, across: 2, tone: (u, v) => 0.85 + 0.2 * v });
    b.drum(dye(b, 'gold', 2.2), 0, 0, [[-0.21, 0.32], [-0.13, 0.325]],
      { tile: surface.gold, sides: 9, across: 3 });
    knob(b, dye(b, 'gold', 2.4), 0, 0.22, 0, 0.13);
  }, 1, 0, -s * 0.35);
  // The head is a sack with a smile sewn into it, under a straw hat. The helmet did not fit.
  b.at(0, arm + 0.4, 0.03, 0.1, () => {
    lump(b, dye(b, 'linen', 2), 0, 0, 0, 0.5, 0.54, 0.46, { tile: surface.fabric, sides: 9, rows: 6 });
    for (const s of [-1, 1]) for (const t of [-1, 1]) bar(b, [s * 0.1 - 0.045, 0.07 - 0.045 * t, 0.225],
      [s * 0.1 + 0.045, 0.07 + 0.045 * t, 0.225], 0.03, dye(b, 'soot', 0.5), plain);
    for (let k = 0; k < 6; k++) {
      const [p, q] = [k, k + 1].map((i) => (i / 6 - 0.5) * 1.9);
      bar(b, [0.16 * sin(p), -0.02 - 0.12 * cos(p), 0.225 - 0.05 * p * p],
        [0.16 * sin(q), -0.02 - 0.12 * cos(q), 0.225 - 0.05 * q * q], 0.024, dye(b, 'cloth', 1), plain);
    }
  });
  b.at(-0.02, arm + 0.56, 0, 0.2, () => hat(b, { size: 1.12, band: 'cloth' }), 1, -0.1, 0.16);
  // The cape of the guard, with the lion on it, blown to one side.
  b.sheet((u, v) => {
    const w = (u - 0.5) * (0.8 + 0.75 * v);
    return [-w + 0.42 * v * v, arm + 0.2 - 1.55 * v + 0.12 * v * v,
      -0.26 - 0.32 * v - 0.12 * sin(u * 9 + v * 2) * v];
  }, dye(b, 'roof', 2.3), surface.crest, { sub: [8, 5], flip: true, both: true, crop: [0, 0, 1, 1] });
  b.sweep([[-0.42, arm + 0.2, -0.16, 0.04], [0, arm + 0.24, -0.24, 0.045], [0.42, arm + 0.2, -0.16, 0.04]],
    dye(b, 'gold', 2.2), { tile: surface.gold });
}
// A furrowed corner of a field: ridges of earth with a row of green on each.
export function furrows(b, { rows = 4, long = 5, gap = 0.95, family = 'moss' } = {}) {
  for (let k = 0; k < rows; k++) {
    const x = (k - (rows - 1) / 2) * gap,
      reach = long * (0.9 + 0.1 * sin(k * 3));
    b.sheet((u, v) => {
      const z = (0.5 - v) * reach + 0.2 * sin(k * 2),
        end = smooth(v, 0, 0.08) * smooth(1 - v, 0, 0.08),
        px = x + (u - 0.5) * gap * 0.9;
      return [px, ground(b, px, z) - 0.06 + 0.24 * sin(PI * u) * end * (0.9 + 0.1 * sin(z * 5)), z];
    }, dye(b, 'dirt', 1.4 + 0.2 * (k % 2), k + 1), surface.dirt,
      { rise: 3, sub: [4, 2], tone: (u) => 0.7 + 0.4 * sin(PI * u) });
    for (let i = 0; i < 6; i++) {
      const z = ((i + 0.5) / 6 - 0.5) * reach * 0.86;
      if ((i * 5 + k * 3) % 7 === 0) continue;
      const y = ground(b, x, z) + 0.2,
        d = 0.44 + 0.1 * sin(i * 2 + k);
      lump(b, dye(b, family, 2.3, i + k + 1), x, y + d * 0.24, z, d, d * 0.8, d,
        { tile: surface.leaves, sides: 7, rows: 4, yaw: i + k });
      lump(b, dye(b, family, 1.4, i + k + 2), x, y, z, d * 1.5, d * 0.42, d * 1.5,
        { tile: surface.leaves, sides: 7, rows: 2, yaw: i });
    }
  }
}

// ——— On the hill ———
// A dead tree that has caught a paper dragon. Its tail winds down through the branches.
export function kiteTree(b, { high = 5.6 } = {}) {
  const bark = dye(b, 'bark', 2.3);
  b.sweep([[0, -0.4, 0, 0.62], [0, 0.5, 0, 0.4], [0.18, 1.9, 0.08, 0.32], [-0.1, 3.4, 0.05, 0.24],
    [0.22, 4.7, 0, 0.13], [0.1, high, 0.1, 0.03]], bark, { tile: surface.bark, sides: 8 });
  for (let k = 0; k < 5; k++) {
    const a = k * 1.26 + 0.4,
      [s, c] = [sin(a), cos(a)];
    b.sweep([[0.2 * s, 0.45, 0.2 * c, 0.24], [0.62 * s, 0.12, 0.62 * c, 0.17],
      [1.15 * s, ground(b, 1.15 * s, 1.15 * c) - 0.1, 1.15 * c, 0.05]], bark,
      { tile: surface.bark, sides: 6 });
  }
  const boughs = [[1.9, 1.5, 1.3, 2.3, 0.22], [2.7, -2.1, 1.6, 2.5, 0.2], [3.4, 0.35, 1.2, 1.9, 0.15],
    [4, 2.9, 1.05, 1.5, 0.12], [2.3, 3.4, 0.5, 1.7, 0.14]];
  for (const [y, a, up, out, r] of boughs) {
    const [s, c] = [sin(a), cos(a)];
    b.sweep([[0, y, 0, r * 1.2], [out * 0.4 * s, y + up * 0.24, out * 0.4 * c, r],
      [out * 0.75 * s, y + up * 0.72, out * 0.75 * c, r * 0.66], [out * s, y + up * 1.15, out * c, 0.02]],
      bark, { tile: surface.bark, sides: 6 });
    b.sweep([[out * 0.55 * s, y + up * 0.45, out * 0.55 * c, r * 0.6],
      [out * 0.9 * sin(a + 0.4), y + up * 0.5, out * 0.9 * cos(a + 0.4), r * 0.35],
      [out * 1.25 * sin(a + 0.5), y + up * 0.85, out * 1.25 * cos(a + 0.5), 0.015]], bark,
      { tile: surface.bark, sides: 5 });
  }
  // The dragon: a kite of two dyes with a painted face, horns and wings of ribbon.
  b.at(1.25, 4.2, 1.7, 0.42, () => {
    const [w, up, down] = [0.92, 0.72, 1.35],
      tips = [[0, up], [w, 0.06], [0, -down], [-w, 0.06]];
    tips.forEach((p, k) => {
      const q = tips[(k + 1) % 4];
      b.sheet((u, v) => [mix(p[0], q[0], u) * (1 - v), mix(p[1], q[1], u) * (1 - v), 0.13 * v],
        dye(b, k % 2 ? 'cloth' : 'accent', k % 2 ? 2 : 2.3), surface.fabric,
        { both: true, flip: true, sub: [2, 2], tone: (u, v) => 0.86 + 0.24 * v });
      bar(b, [...p, 0], [...q, 0], 0.05, dye(b, 'gold', 2.2), plain);
    });
    bar(b, [0, up, 0.02], [0, -down, 0.02], 0.04, dye(b, 'pale', 2), plain);
    for (const s of [-1, 1]) {
      b.drum(dye(b, 'linen', 2.9), s * 0.27, 0, [[-0.02, 0.17], [0.03, 0.001]],
        { tile: plain, sides: 8, across: 1 });
      b.at(s * 0.26, 0.17, 0.12, 0, () => {
        b.drum(dye(b, 'linen', 2.9), 0, 0, [[0, 0.17], [0.05, 0.001]], { tile: plain, sides: 9, across: 1 });
        b.drum(dye(b, 'soot', 0.2), 0.02 * s, 0, [[0.03, 0.085], [0.07, 0.001]],
          { tile: plain, sides: 7, across: 1 });
      }, 1, PI / 2);
      b.sweep([[s * 0.2, up * 0.72, 0.03, 0.06], [s * 0.42, up * 1.16, 0.02, 0.045],
        [s * 0.36, up * 1.5, 0, 0.01]], dye(b, 'gold', 2.4), { tile: plain, sides: 5 });
      for (let k = 0; k < 3; k++) b.sheet((u, v) => [s * (w + 0.5 * v),
        0.06 - 0.13 * k + (u - 0.5) * 0.11 - 0.2 * v * v, 0.12 * sin(v * 5 + k)],
        dye(b, ['roof', 'gold', 'cloth'][k], 2.2), plain, { sub: [1, 4], both: true });
    }
    // A wide grin with teeth.
    b.sheet((u, v) => { const x = (u - 0.5) * 0.7;
      return [x, -0.2 - 0.2 * (1 - v) * (1 - (2 * u - 1) ** 2) + 0.09 * (2 * u - 1) ** 2,
      0.12 - abs(x) * 0.1]; }, dye(b, 'soot', 0.4), plain, { sub: [6, 1] });
    for (let k = 0; k < 5; k++) b.sheet((u, v) => { const x = -0.22 + 0.11 * k + (u - 0.5) * 0.1 * (1 - v);
      return [x, -0.2 + 0.07 * (k - 2) ** 2 * 0.09 - 0.1 * v, 0.135 - abs(x) * 0.1]; }, dye(b, 'linen', 2.9),
      plain, { flip: true });
  }, 1, -0.18, -0.5);
  const tail = (t) => [0.62 - 1.75 * t + 0.35 * sin(t * 7), 3.1 - 2 * t + 0.2 * sin(t * 9),
    1.75 - 0.5 * t + 0.4 * sin(t * 5)];
  b.sweep(Array.from({ length: 13 }, (_, k) => [...tail(k / 12), 0.02]), dye(b, 'rope', 2.6),
    { tile: plain });
  for (let k = 0; k < 8; k++) {
    const p = tail((k + 0.6) / 8);
    for (const s of [-1, 1]) b.sheet((u, v) => [p[0] + s * 0.25 * v,
      p[1] + (u - 0.5) * 0.24 * (0.15 + v) - 0.05 * v, p[2] + 0.06 * sin(v * 3)],
      dye(b, ['accent', 'roof', 'gold', 'cloth'][k % 4], 2.3), plain, { sub: [1, 2], both: true });
  }
}
// A painter's stand. The picture on it shows a better day than any that ever was here.
export function easelStand(b) {
  const wood = (k) => dye(b, 'pale', 1.8, k);
  for (const s of [-1, 1]) bar(b, [s * 0.52, 0, 0.18], [s * 0.1, 1.95, -0.1], 0.07, wood(s + 2));
  bar(b, [0, 0, -0.75], [0, 1.85, -0.12], 0.07, wood(4));
  bar(b, [-0.56, 0.72, 0.13], [0.56, 0.72, 0.13], 0.1, wood(5));
  b.at(0, 0.8, 0.06, 0, () => {
    const [w, h] = [1.25, 0.95],
      hill = (u, k) => [0.42, 0.3, 0.17][k] + [0.16, 0.09, 0.05][k] *
        sin(u * [4.5, 6, 3.4][k] + [0.4, 2.4, 4][k]),
      at = (u, y, z) => [(u - 0.5) * w, y * h, z];
    b.box(dye(b, 'linen', 2.6), 0, 0, -0.04, w, h, 0.05, { tile: plain });
    b.sheet((u, v) => at(u, v, 0), dye(b, 'water', 2), plain,
      { sub: [3, 4], tone: (u, v) => 1.35 - 0.6 * v });
    b.sheet((u, v) => { const a = u * tau;
      return [0.24 + 0.13 * (1 - v) * sin(a), 0.72 + 0.13 * (1 - v) * -cos(a), 0.006]; }, dye(b, 'lamp', 2.8),
      plain, { sub: [10, 1], flip: false });
    ['rock', 'leaf', 'ground'].forEach((family,
      k) => b.sheet((u, v) => at(u, v * hill(u, k), 0.008 + 0.006 * k), dye(b, family, 1.7 + 0.4 * k), plain,
      { sub: [10, 1], tone: (u, v) => 0.8 + 0.35 * v }));
    // Somewhere on it stands a small red house.
    b.sheet((u, v) => at(0.2 + 0.1 * u, 0.22 + 0.08 * v, 0.028), dye(b, 'linen', 2.8), plain);
    b.sheet((u, v) => at(0.18 + 0.14 * mix(u, 0.5, v), 0.3 + 0.08 * v, 0.03), dye(b, 'cloth', 2.1), plain);
    for (const s of [-1, 1]) bar(b, [s * w * 0.51, -0.03, 0], [s * w * 0.51, h + 0.03, 0], 0.07,
      dye(b, 'gold', 2), surface.gold);
    for (const y of [0, h]) bar(b, [-w * 0.53, y, 0], [w * 0.53, y, 0], 0.07, dye(b, 'gold', 2.1),
      surface.gold);
  }, 1, -0.13);
}
export function parasol(b, { high = 2.5, r = 1.5, families = ['cloth', 'linen'] } = {}) {
  pole(b, [[0, -0.2, 0, 0.045], [0, high + 0.2, 0, 0.035]], dye(b, 'pale', 2.1), { sides: 6 });
  for (let k = 0; k < 10; k++) {
    const at = (u, v) => {
      const a = ((k + u) / 10) * tau,
        q = (1 - v) * r * (1 - 0.05 * sin(PI * u));
      return [q * sin(a), high - 0.62 * ((1 - v) ** 1.7) + 0.05 * sin(PI * u) * (v - 1), q * cos(a)];
    };
    b.sheet(at, dye(b, families[k % 2], 2.1), surface.fabric,
      { sub: [2, 3], both: true, tone: (u, v) => 0.85 + 0.25 * v });
    b.sheet((u, v) => { const p = at(u, 0); return [p[0], p[1] - 0.15 * v * (0.6 + 0.4 * sin(PI * u)), p[2]];
      }, dye(b, families[(k + 1) % 2], 2.2), plain, { sub: [2, 1], both: true, flip: true });
  }
  knob(b, dye(b, 'gold', 2.3), 0, high + 0.18, 0, 0.17);
}
export function palette(b) {
  b.sheet((u, v) => { const a = u * tau, k = (1 - v) * (1 - 0.35 * max(0, cos(a - 0.6)) ** 6);
    return [0.34 * k * sin(a), 0.03, 0.25 * k * cos(a)]; }, dye(b, 'pale', 2.3), surface.wood,
    { across: 2, sub: [6, 1], both: true });
  ['cloth', 'gold', 'leaf', 'water', 'linen', 'accent'].forEach((family, k) => lump(b, dye(b, family, 2.2),
    0.2 * cos(k * 0.8 + 1.4), 0.045, 0.15 * sin(k * 0.8 + 1.4), 0.095, 0.05, 0.085, { sides: 6, rows: 2 }));
}

// ——— By the road ———
// A shrine for travellers: a small house of stone round a bird of gold, with ribbons for every wish.
export function shrine(b) {
  const pale = dye(b, 'stone', 2.4),
    roof = dye(b, 'roof', 2.1);
  for (const [w, h, y] of [[2.3, 0.24, -0.08], [1.86, 0.22, 0.14]]) block(b, dye(b, 'stone', 1.9, w), 0, y, 0,
    w, h, w * 0.76, { tile: surface.rock, cell: 1 });
  for (const s of [-1, 1]) {
    b.at(s * 0.66, 0.34, 0.32, 0, () => {
      block(b, pale, 0, 0, 0, 0.34, 0.18, 0.34, { tile: surface.rock });
      b.drum(pale, 0, 0, [[0.16, 0.12], [1.05, 0.1]], { tile: surface.rock, sides: 8, across: 2 });
      block(b, pale, 0, 1.02, 0, 0.32, 0.17, 0.32, { tile: surface.rock, top: [0.38, 0.38] });
      b.drum(dye(b, 'gold', 2), 0, 0, [[0.98, 0.13], [1.04, 0.14]],
        { tile: surface.gold, sides: 8, across: 2 });
    });
  }
  block(b, dye(b, 'stone', 1.7), 0, 0.34, -0.36, 1.56, 1.2, 0.2, { tile: surface.wall, cell: 1.1 });
  // The niche is painted as an evening sky, so that the gold stands out from afar.
  b.sheet((u, v) => { const a = (u - 0.5) * PI;
    return [0.6 * sin(a), 0.36 + 1.06 * v, -0.24 + 0.2 * (1 - cos(a)) * 1.6]; }, shade('made', 'roof', 2.5),
    plain, { sub: [6, 3], tone: (u, v) => 1.25 - 0.5 * v });
  for (let k = 0; k < 7; k++) star(b, -0.4 + 0.135 * k, 0.86 + 0.42 * abs(sin(k * 2.4)),
    -0.15 + 0.1 * abs(k - 3) * 0.6, 0.05 + 0.02 * (k % 2), dye(b, 'gold', 2.8), plain);
  b.at(0, 0.34, 0.3, 0, () => arch(b, pale, 0.5, 0.72,
    { thick: 0.17, deep: 0.26, count: 9, tile: surface.rock, legs: false, key: dye(b, 'gold', 2) }));
  // Two slopes of shingle, and a gilded ridge that curls up at both ends.
  for (const s of [-1, 1]) {
    const slope = (u, v) => [s * (1.24 * (1 - v)), 1.42 + 0.92 * v ** 1.25 + 0.1 * (1 - v) ** 3,
      (u - 0.5) * 1.55 * -s];
    b.shingles(slope, roof, { cols: 8, rows: 6, thick: 0.1, tile: surface.wood, moss: dye(b, 'moss', 1.8),
      mossy: 0.18 });
    b.sweep([0, 1, 2, 3, 4].map((k) => [s * 1.27 * (1 - k / 4),
      1.4 + 0.95 * (k / 4) ** 1.25 + 0.1 * (1 - k / 4) ** 3, 0.78, 0.06]), dye(b, 'gold', 1.9),
      { tile: surface.gold });
  }
  b.sheet((u, v) => [(u - 0.5) * 2 * 0.95 * (1 - v), 1.5 + 0.76 * v, 0.62], dye(b, 'plaster', 2),
    surface.plaster, { sub: [1, 2] });
  star(b, 0, 1.78, 0.63, 0.29, dye(b, 'gold', 2.7), plain);
  b.sweep([[0, 2.6, 0.98, 0.04], [0, 2.4, 0.74, 0.07], [0, 2.36, 0, 0.08], [0, 2.4, -0.74, 0.07],
    [0, 2.6, -0.98, 0.04]], dye(b, 'gold', 2.1), { tile: surface.gold });
  // The bird spreads its wings over whatever is laid before it.
  b.at(0, 0.36, 0.06, 0, () => {
    const gold = dye(b, 'gold', 2.9);
    b.drum(dye(b, 'stone', 2.6), 0, 0, [[0, 0.2], [0.2, 0.13], [0.24, 0.17], [0.25, 0.001]],
      { tile: surface.rock, sides: 8, across: 2 });
    b.sweep([[0, 0.24, 0, 0.05], [0, 0.42, 0.02, 0.12], [0, 0.6, 0.03, 0.09], [0, 0.72, 0.08, 0.07],
      [0, 0.72, 0.17, 0.02]], gold, { tile: plain, sides: 7 });
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.sheet((u, v) => {
      const a = 0.35 + k * 0.42;
      return [s * (0.06 + (0.46 - 0.05 * k) * v * cos(a - 0.5)),
        0.5 + (0.44 - 0.03 * k) * v * sin(1.45 - a) + (u - 0.5) * 0.15 * sin(PI * (0.15 + 0.8 * v)),
        0.02 - 0.09 * v];
    }, k % 2 ? gold : dye(b, 'gold', 2.3), plain,
      { sub: [1, 2], both: true, flip: s < 0, tone: (u, v) => 0.8 + 0.4 * v });
  }, 1.12);
  turf(b, -0.7, 2.02, -0.2, 0.7, 0.24, 0.8);
}
// Ribbons on a cord between two poles: [x, z] to [x, z].
export function ribbons(b, { from, to, high = 2.2, count = 11, sag = 0.34,
    families = ['cloth', 'gold', 'roof', 'linen', 'accent'], poles = true }) {
  const at = (t) => {
    const [x, z] = [mix(from[0], to[0], t), mix(from[1], to[1], t)];
    return [x, mix(ground(b, ...from), ground(b, ...to), t) + high - sag * 4 * t * (1 - t), z];
  };
  b.sweep(Array.from({ length: 9 }, (_, k) => [...at(k / 8), 0.018]), dye(b, 'rope', 2), { tile: plain });
  if (poles) for (const [t, p] of [[0, from], [1, to]]) {
    const y = ground(b, ...p);
    pole(b, [[p[0], y - 0.3, p[1], 0.07], [p[0] + 0.05 - 0.1 * t, y + high + 0.3, p[1], 0.05]],
      dye(b, 'bark', 2, t + 1), { tile: surface.bark, sides: 6 });
    knob(b, dye(b, 'gold', 2.2), p[0] + 0.05 - 0.1 * t, y + high + 0.38, p[1], 0.16);
  }
  const l = hypot(to[0] - from[0], to[1] - from[1]),
    [cx, cz] = [(to[0] - from[0]) / l, (to[1] - from[1]) / l];
  for (let k = 0; k < count; k++) {
    const p = at((k + 0.7) / (count + 0.4)),
      long = 0.5 + 0.34 * abs(sin(k * 2.3)),
      blow = 0.24 * (0.7 + 0.3 * sin(k));
    b.sheet((u, v) => {
      const w = (u - 0.5) * 0.15 * (1 - 0.3 * v),
        f = blow * v * v + 0.05 * sin(v * 7 + k);
      return [p[0] + cx * w - cz * f, p[1] - long * v, p[2] + cz * w + cx * f];
    }, dye(b, families[k % families.length], 2 + 0.3 * (k % 2), k + 1), surface.fabric,
      { sub: [1, 4], both: true, flip: true });
  }
}
// Washing on a line, in sizes that fit nobody taller than a hare.
export function washing(b, { from, to, high = 1.25 }) {
  ribbons(b, { from, to, high, count: 0, sag: 0.16 });
  const l = hypot(to[0] - from[0], to[1] - from[1]),
    [cx, cz] = [(to[0] - from[0]) / l, (to[1] - from[1]) / l];
  [['shirt', 0.17, 'cloth'], ['sock', 0.34, 'linen'], ['sock', 0.42, 'linen'], ['shirt', 0.6, 'roof'],
      ['cloth', 0.82, 'accent']].forEach(([kind, t, family], n) => {
    const x = mix(from[0], to[0], t),
      z = mix(from[1], to[1], t);
    b.at(x, mix(ground(b, ...from), ground(b, ...to), t) + high - 0.16 * 4 * t * (1 - t), z, -atan2(cz, cx),
        () => {
      const o = { both: true, sub: [2, 2], tone: (u, v) => 0.82 + 0.25 * v },
        color = dye(b, family, 2.3, n + 1);
      if (kind === 'sock') {
        b.sheet((u, v) => [(u - 0.5) * 0.11, -0.3 * (1 - v), 0.03 * sin(v * 3)], color, surface.fabric, o);
        b.sheet((u, v) => [0.055 + 0.14 * u, -0.3 + 0.1 * v * (1 - 0.3 * u), 0.005], color, surface.fabric,
          o);
      } else {
        const w = kind === 'shirt' ? 0.34 : 0.5;
        b.sheet((u, v) => [(u - 0.5) * w * (1.2 - 0.2 * v), -0.46 * (1 - v), 0.05 * sin(u * 5 + n)], color,
          surface.fabric, o);
        if (kind === 'shirt') for (const s of [-1, 1]) b.sheet((u, v) => [s * (w / 2 + 0.2 * u),
          -0.16 + 0.15 * v - 0.14 * u, 0.03], color, surface.fabric, { ...o, flip: s < 0 });
      }
    });
  });
}

// ——— What is left of a king ———
// A hand of stone, taller than a man, open to the sky. Its wrist is lost in the turf.
export function kingsHand(b, { size = 1 } = {}) {
  b.at(0, 0, 0, 0, () => {
    const stone = (step, seed) => dye(b, 'stone', step, seed),
      soft = { tile: surface.plaster, sides: 11, rows: 7, tone: (u, v) => 0.62 + 0.42 * v },
      round = { tile: surface.plaster, sides: 9 };
    // The wrist, in what is left of a sleeve with a gilded hem.
    b.sweep([[0, -0.7, -0.35, 0.7], [0, 0.3, -0.24, 0.66], [0, 1.15, -0.06, 0.74]], stone(1.9),
      { ...round, squash: 0.74 });
    b.drum(stone(1.5), 0, -0.26, [[-0.5, 1.25], [0.16, 1], [0.42, 0.98], [0.44, 0.7]],
      { tile: surface.plaster, sides: 12, across: 4, tone: (u) => 0.8 + 0.28 * abs(sin(u * tau * 3)) });
    b.sweep(Array.from({ length: 13 }, (_, k) => [1.0 * sin((k / 12) * tau), 0.4,
      -0.26 + 1.0 * cos((k / 12) * tau), 0.105]), dye(b, 'gold', 1.9),
      { tile: surface.gold, sides: 5, hint: [0, 1, 0] });
    // A palm is a dish between cushions: the ball of the thumb, the edge of the hand,
    // four pads below the fingers.
    lump(b, stone(1.7), 0, 1.85, -0.04, 2.0, 2.05, 0.92, soft);
    lump(b, stone(1.9, 2), 0.56, 1.42, 0.24, 0.98, 1.3, 0.8, { ...soft, yaw: 0.2 });
    lump(b, stone(1.85, 3), -0.62, 1.5, 0.2, 0.76, 1.34, 0.72, soft);
    for (const [x, y] of [[-0.72, 2.4], [-0.25, 2.54], [0.25, 2.5], [0.69, 2.34]]) lump(b, stone(2, x + 4), x,
      y, 0.12, 0.66, 0.74, 0.66, { ...soft, sides: 9, rows: 5 });
    // Fingers bend at two joints, thinner between them, and end round.
    const finger = (x, y, r, long, curl, spread, n) => {
      const path = [];
      let [px, py, pz, a] = [x, y, 0.02, -0.05];
      const girth = [1.06, 1.04, 0.95, 1, 0.9, 0.93, 0.86, 0.64, 0.05],
        step = [0, 1, 1, 0.7, 1, 0.8, 0.8, 0.42, 0.2];
      for (let k = 0; k < 9; k++) {
        const d = (long / 6) * step[k];
        px += d * spread;
        py += d * cos(a);
        pz += d * sin(a);
        path.push([px, py, pz, r * girth[k]]);
        a += curl * [0.3, 0.6, 1.6, 0.6, 0.8, 1.7, 0.5, 0.2, 0][k];
      }
      b.sweep(path, stone(2, n + 1), round);
      const [tx, ty, tz] = path[6];
      b.at(tx, ty, tz, 0, () => lump(b, stone(2.9, n), 0, 0.03, -r * 0.62, r * 1.2, r * 1.5, r * 0.8,
        { sides: 8, rows: 5 }), 1, a);
      turf(b, path[1][0], path[1][1] + 0.05, path[1][2] - r * 0.8, r * 1.8, r * 1.8, r * 1);
    };
    finger(-0.78, 2.6, 0.27, 1.85, 0.24, -0.2, 1);
    finger(-0.26, 2.8, 0.29, 2.15, 0.2, -0.05, 2);
    finger(0.27, 2.76, 0.28, 2.0, 0.25, 0.09, 3);
    // The last finger broke off long ago, and the wound is still pale.
    b.sweep([[0.74, 2.5, 0.03, 0.26], [0.86, 2.9, 0.05, 0.27], [0.9, 3.05, 0.07, 0.24]], stone(2, 5), round);
    for (let k = 0; k < 5; k++) b.part('gem', stone(3, k + 1), 0.9 + 0.11 * cos(k * 1.3),
      3.08 + 0.03 * (k % 2), 0.07 + 0.11 * sin(k * 1.3), 0.17, 0.15 + 0.06 * (k % 3), 0.17, 0, k, 0,
      surface.plaster);
    b.sweep([[0.62, 1.2, 0.2, 0.36], [1.08, 1.55, 0.4, 0.34], [1.38, 1.98, 0.56, 0.31],
      [1.5, 2.4, 0.66, 0.31], [1.5, 2.78, 0.76, 0.27], [1.46, 2.98, 0.8, 0.16], [1.45, 3.06, 0.8, 0.03]],
      stone(2, 6), round);
    // A ring with a stone that has not gone out.
    b.at(-0.31, 3.36, 0.03, 0, () => {
      b.drum(dye(b, 'gold', 2.2), 0, 0, [[-0.11, 0.3], [0, 0.345], [0.11, 0.3]],
        { tile: surface.gold, sides: 10, across: 3 });
      b.part('gem', dye(b, 'cloth', 2.4), 0, 0.02, 0.38, 0.3, 0.3, 0.24, 0, 0, 0, plain);
    }, 1, 0.05, 0.05);
    turf(b, 0, 2.86, -0.26, 1.7, 0.34, 0.5);
    turf(b, 0.62, 0.52, 0.3, 0.8, 0.34, 0.7);
    // Swallows have built in the dish of the palm.
    b.at(-0.06, 1.52, 0.62, 0, () => {
      b.drum(dye(b, 'straw', 1.2), 0, 0, [[-0.26, 0.14], [-0.04, 0.42], [0.12, 0.5], [0.14, 0.4], [0.02, 0.3],
        [0.01, 0.001]], { tile: surface.hair, sides: 11, across: 5 });
      for (let k = 0; k < 9; k++) bar(b, [0.43 * sin(k * 0.7), 0.1, 0.43 * cos(k * 0.7)],
        [0.56 * sin(k * 0.7 + 0.3), 0.16 + 0.05 * (k % 3), 0.56 * cos(k * 0.7 + 0.3)], 0.03,
        dye(b, 'straw', 2.2, k + 1), plain);
      for (let k = 0; k < 3; k++) lump(b, dye(b, 'water', 2.9, k + 1), 0.15 * sin(k * 2.1), 0.13,
        0.15 * cos(k * 2.1), 0.2, 0.26, 0.2, { sides: 7, rows: 5 });
    }, 1, 0.42);
  }, size);
}
// A piece of the king's crown: two gilded points and a dull stone, half swallowed by the ground.
export function crownPiece(b) {
  const gold = dye(b, 'gold', 1.9),
    r = 1.15;
  const at = (a, y, d = 0) => [(r + d) * sin(a), y, (r + d) * cos(a) - r];
  for (const s of [0, 1]) b.sheet((u, v) => at(mix(-0.95, 0.95, s ? 1 - u : u), 0.58 * v, s ? -0.14 : 0.02),
    gold, surface.gold, { across: 4, sub: [2, 1], tone: () => (s ? 0.6 : 1) });
  for (const h of [0.06, 0.56]) b.sweep(Array.from({ length: 9 },
    (_, k) => [...at(mix(-0.95, 0.95, k / 8), h, 0.02), 0.075]), dye(b, 'gold', 2.5),
    { tile: surface.gold, hint: [0, 1, 0] });
  for (const [a, h] of [[-0.68, 0.7], [-0.06, 1.05], [0.6, 0.32]]) {
    for (const s of [0, 1]) b.sheet((u, v) => at(a + (s ? 0.5 - u : u - 0.5) * 0.56 * (1 - v ** 1.4),
      0.56 + h * v, s ? -0.12 * (1 - v) : 0), gold, surface.gold,
      { sub: [2, 4], tone: (u, v) => (s ? 0.6 : 0.9 + 0.25 * v) });
    if (h > 0.6) b.at(...at(a, 0.6 + h), 0, () => knob(b, dye(b, 'gold', 2.7), 0, 0, 0, 0.24));
  }
  for (const a of [-0.36, 0.3]) b.at(...at(a, 0.31, 0.06), a,
    () => b.part('gem', dye(b, a < 0 ? 'cloth' : 'roof', 2.1), 0, 0, 0, 0.32, 0.36, 0.2, 0, 0, 0, plain));
}
// ——— Between the others ———
export const post = (b, { high = 1.5 } = {}) => {
  pole(b, [[0, -0.6, 0, 0.13], [0.03, high * 0.6, 0, 0.12], [0, high, 0.02, 0.105]], dye(b, 'bark', 2),
    { tile: surface.bark, sides: 7 });
  b.drum(dye(b, 'rope', 2.2), 0.01, 0.01, [[high * 0.68, 0.15], [high * 0.8, 0.15]],
    { tile: surface.hair, sides: 7, across: 3 });
};
// A hook of iron on the side of a post.
export const bracket = (b) =>
  b.sweep([[0, -0.34, 0, 0.03], [0, -0.06, 0.02, 0.028], [-0.01, 0.03, 0.12, 0.026],
    [-0.02, 0.0, 0.25, 0.02]], dye(b, 'iron', 1.7), { tile: plain });
export const reeds = (b, { list }) =>
  list.forEach(([x, z, h], n) => {
    for (let k = 0; k < 7; k++) {
      const a = k * 2.4 + n,
        [px, pz, tall] = [x + 0.3 * sin(a) * ((k * 0.41) % 1), z + 0.3 * cos(a),
          h * (0.72 + 0.36 * ((k * 0.61) % 1))],
        lean = 0.22 * sin(a * 2);
      b.sheet((u, v) => [px + (u - 0.5) * 0.09 * (1 - v * v) * cos(a) + lean * v * v, -0.7 + (tall + 0.7) * v,
        pz + (u - 0.5) * 0.09 * (1 - v * v) * sin(a) + 0.1 * v * v],
        dye(b, 'leaf', 1.5 + 0.3 * (k % 3), k + n), plain,
        { sub: [1, 3], both: true, list: b.trimmings, tone: (u, v) => 0.6 + 0.6 * v });
      if (k % 3 === 0) b.sweep([[px + lean * 0.7, tall * 0.86, pz, 0.02],
        [px + lean * 0.8, tall * 0.92, pz, 0.05], [px + lean, tall * 1.1, pz, 0.05],
        [px + lean * 1.05, tall * 1.15, pz, 0.01]], dye(b, 'bark', 1.5), { tile: surface.fur, sides: 5 });
    }
  });
// The flag of a ship that is a garden now: a mast with a pennant and a brass bell.
export function mast(b, { high = 5 } = {}) {
  pole(b, [[0, -0.4, 0, 0.12], [0.02, high * 0.5, 0, 0.1], [0, high, 0, 0.06]], dye(b, 'pale', 1.8),
    { sides: 7 });
  pole(b, [[-0.75, high * 0.7, 0, 0.045], [0.75, high * 0.7, 0, 0.045]], dye(b, 'pale', 1.7), { sides: 5 });
  knob(b, dye(b, 'gold', 2.3), 0, high + 0.06, 0, 0.26);
  for (const s of [-1, 1]) bar(b, [s * 0.73, high * 0.7, 0], [0, high * 0.96, 0], 0.022, dye(b, 'rope', 2.2),
    plain);
  b.sheet((u, v) => {
    const h = (1 - u) ** 0.8;
    return [0.06 + 2 * u, high * 0.93 + (v - 0.5) * 0.74 * h - 0.25 * u * u + 0.09 * sin(u * 8),
      0.2 * sin(u * 6)];
  }, dye(b, 'cloth', 2.1), surface.fabric, { sub: [8, 2], both: true, tone: (u) => 0.88 + 0.2 * sin(u * 8) });
  b.sheet((u, v) => [0.06 + 1.5 * u, high * 0.93 + (v - 0.5) * 0.16 * (1 - u) - 0.14 * u * u +
    0.09 * sin(u * 6), 0.2 * sin(u * 4.5) + 0.012], dye(b, 'gold', 2.5), plain, { sub: [6, 1] });
  b.at(0.6, high * 0.7 - 0.04, 0, 0, () => lantern(b, { size: 0.8 }));
  b.at(-0.6, high * 0.7 - 0.05, 0, 0, () => b.drum(dye(b, 'brass', 2.2), 0, 0,
    [[-0.36, 0.19], [-0.3, 0.14], [-0.1, 0.1], [-0.02, 0.001]], { tile: surface.gold, sides: 9, across: 3 }));
}
// What grows in a boat: earth to the gunwale, and flowers in three heights that spill over the side.
export function bed(b, { long = 1.7, wide = 0.68, h = 0.7 } = {}) {
  const half = (t) => wide * (1 - t * t * 0.7);
  b.sheet((u, v) => { const t = 1 - 2 * v;
    return [(2 * u - 1) * half(t), h + 0.12 * sin(PI * u) + 0.03 * sin(t * 9), t * long]; },
    dye(b, 'dirt', 1.3), surface.dirt, { rise: 2, sub: [4, 3] });
  const spots = [];
  for (let k = 0; k < 15; k++) {
    const t = -0.92 + (1.84 * (k + 0.5)) / 15,
      s = ((k * 0.618) % 1) * 2 - 1;
    spots.push([s * half(t) * 0.94, t * long, 0.34 + 0.36 * (1 - abs(s)) + 0.12 * sin(k * 3),
      ['accent', 'petal', 'cloth', 'petal', 'fruit'][k % 5], 2 + 0.3 * (k % 3)]);
  }
  const own = b.ground;
  b.ground = () => h + 0.08;
  flowers(b, { list: spots, size: 0.15 });
  b.ground = own;
  // Creepers hang over the side.
  crowns(b, { list: [[1, 0.5, 0], [1, 0.42, 1], [1, -0.35, 0], [-1, 0.1, 0], [-1, 0.2, 1], [-1, -0.7, 0],
      [-1, -0.62, 1]].map(([s, t, low]) =>
    [s * (half(t) + 0.12 + 0.04 * low), h + 0.12 - 0.27 * low, t * long, 0.42 - 0.12 * low]), family: 'moss',
      step: 2 });
}
// A gourd with a face cut into it. Somebody has lit it, so that he need not stand in the dark alone.
export function gourdLantern(b, { size = 0.7 } = {}) {
  fruit(b, { list: [[0, 0, size]] });
  const lit = dye(b, 'flame', 2.2),
    y = size * 0.34,
    skin = (x, h) => sqrt(max(0, 1 - (x / (size * 0.5)) ** 2 - (h / (size * 0.4)) ** 2)) * size * 0.5 + 0.012,
    cut = (list) => list.forEach(([x0, h0, x1, h1, x2, h2]) => b.sheet((u, v) => {
      const x = mix(mix(x0, x1, u), x2, v) * size,
        h = mix(mix(h0, h1, u), h2, v) * size;
      return [x, y + h, skin(x, h)];
    }, lit, glow, { sub: [2, 2] }));
  cut([[-0.24, 0.03, -0.06, 0.03, -0.14, 0.18], [0.06, 0.03, 0.24, 0.03, 0.14, 0.18]]);
  for (let k = 0; k < 6; k++) {
    const [p, q] = [k, k + 1].map((i) => (i / 6 - 0.5) * 0.56),
      low = (x) => -0.21 + 0.75 * x * x;
    cut([[p, low(p), q, low(q), (p + q) / 2, low((p + q) / 2) + (k % 2 ? 0.15 : 0.1)]]);
  }
  b.light(0, y + 0.05, size * 0.7, dye(b, 'flame', 1.4));
}
// The spool of a kite, with its cord run out through the grass.
export function reel(b) {
  b.at(0, 0.11, 0, 0, () => {
    b.drum(dye(b, 'rope', 2.5), 0, 0, [[-0.12, 0.09], [0.12, 0.09]],
      { tile: surface.hair, sides: 8, across: 4 });
    for (const s of [-1, 1]) b.drum(dye(b, 'cloth', 2.1), 0, 0,
      [[s * 0.15 - 0.03, 0.001], [s * 0.15 - 0.029, 0.14], [s * 0.15 + 0.029, 0.14],
      [s * 0.15 + 0.03, 0.001]], { tile: surface.wood, sides: 8, across: 2 });
  }, 1, 0, PI / 2);
  b.sweep(Array.from({ length: 9 },
    (_, k) => { const t = k / 8, [x, z] = [0.1 - 1.6 * t + 0.14 * sin(t * 12),
    -0.05 - 1.2 * t + 0.16 * cos(t * 10)]; return [x, ground(b, x, z) + 0.03, z, 0.014]; }),
    dye(b, 'rope', 2.8), { tile: plain, sides: 3 });
}
export function brushes(b) {
  for (let k = 0; k < 4; k++) {
    const [s, c] = [0.09 * sin(k * 1.7), 0.09 * cos(k * 1.7)];
    bar(b, [s * 0.3, -0.12, c * 0.3], [s * 1.8, 0.24, c * 1.8], 0.026, dye(b, 'pale', 2.2, k + 1), plain);
    lump(b, dye(b, ['cloth', 'water', 'gold', 'leaf'][k], 2.1), s * 2, 0.27, c * 2, 0.05, 0.1, 0.05,
      { sides: 5, rows: 3 });
  }
}
