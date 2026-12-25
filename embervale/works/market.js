// What the stalls of a village wear and sell, on top of the stall in furniture.js: a cloth with a golden hem over
// its front in the colours of the crown, and bread, or jugs, rolls of cloth and carpets on its counter. The counter
// lies at 0.98 m and its front edge at z 0.76.
import { bar, knob, lump, plain, PI, sin, surface } from './kit.js';
import { basket, dye, jug, loaf } from './things.js';

const COUNTER = 0.98;

export function market(b, sells) {
  const gold = dye(b, 'gold', 2.2),
    // Its hem hangs in five waves.
    low = (u) => COUNTER - 0.42 - 0.13 * Math.abs(sin(u * PI * 5)),
    hung = (u, out = 0) => [(u - 0.5) * 2.42, low(u), 0.78 + out];
  b.sheet((u, v) => [(u - 0.5) * 2.42, v * COUNTER + (1 - v) * low(u) + 0.005, 0.765 + 0.03 * sin(v * PI)], b.look.cloth,
    surface.fabric, { sub: [15, 2], both: true, tone: (u, v) => 0.8 + 0.3 * v + 0.12 * sin(u * 40) });
  b.sweep(Array.from({ length: 16 }, (_, k) => [...hung(k / 15, 0.01), 0.024]), gold,
    { tile: surface.gold, sides: 4, hint: [0, 0, 1] });
  for (const k of [1, 3, 5, 7, 9]) knob(b, gold, ...hung(k / 10, 0.02), 0.06);
  if (sells === 'bread') {
    for (const [x, turn] of [[-0.85, 0.3], [0.05, -0.4]]) b.at(x, COUNTER, 0.42, turn, () => {
      basket(b, { size: 0.85 });
      for (const [a, c, yaw] of [[-0.1, 0.05, 0.4], [0.12, -0.06, 1.7], [0.02, 0.1, 2.6]])
        b.at(a, 0.2, c, yaw, () => loaf(b, { size: 0.62 }));
    });
    for (let k = 0; k < 4; k++) b.at(-0.42 + 0.3 * k + (k > 1 ? 0.35 : 0), COUNTER, 0.32 + 0.24 * (k % 2), 0.5 + k, () =>
      loaf(b, { size: 0.7 }));
    // Rings of bread on a rail under the awning.
    bar(b, [-1.15, 1.98, 0.62], [1.15, 1.98, 0.62], 0.05, dye(b, 'pale', 1.6));
    for (let k = 0; k < 5; k++) b.sweep(Array.from({ length: 11 }, (_, i) => [-0.9 + 0.45 * k + 0.12 * sin(i * PI / 5),
      1.84 + 0.12 * Math.cos(i * PI / 5), 0.62, 0.042]), dye(b, 'bread', 1.6 + 0.3 * (k % 2)), { tile: plain, sides: 6 });
    return;
  }
  if (sells !== 'wares') return;
  for (let k = 0; k < 3; k++) b.at(-0.95 + 0.34 * k, COUNTER, 0.36 + 0.14 * (k % 2), k, () =>
    jug(b, { size: 0.75 + 0.2 * (k % 2), family: ['roof', 'cloth', 'plaster'][k] }));
  // Rolls of cloth lie in a heap, a carpet hangs over the edge, and bells hang under the awning.
  [['accent', 0.32, 0], ['petal', 0.52, 0], ['leaf', 0.42, 0.15], ['gold', 0.72, 0]].forEach(([family, x, up], k) => b.sweep(
    [[x, COUNTER + 0.1 + up, 0.08, 0.095], [x + 0.03, COUNTER + 0.1 + up, 0.7, 0.095]], dye(b, family, 1.9, k),
    { tile: surface.fabric, sides: 8 }));
  b.sheet((u, v) => [0.92 + (u - 0.5) * 0.36, v > 0.5 ? COUNTER + 0.02 : COUNTER + 0.02 - (0.5 - v) * 1.3,
    v > 0.5 ? 0.8 - (v - 0.5) * 1.1 : 0.82], dye(b, 'fruit', 1.7), surface.fabric, { sub: [2, 4], both: true });
  bar(b, [-1.15, 1.98, 0.62], [1.15, 1.98, 0.62], 0.05, dye(b, 'pale', 1.6));
  for (let k = 0; k < 6; k++) {
    const x = -0.95 + 0.38 * k,
      y = 1.72 + 0.06 * sin(k * 2);
    bar(b, [x, 1.98, 0.62], [x, y, 0.62], 0.016, dye(b, 'rope', 2), plain);
    b.at(0, 0, 0, 0, () => b.drum(k % 2 ? gold : dye(b, 'rust', 2.2), x, 0.62, [[y - 0.13, 0.085], [y - 0.05, 0.06],
      [y + 0.01, 0.02]], { tile: surface.gold, sides: 7 }));
    if (k % 2) lump(b, dye(b, 'gold', 1.4), x, y - 0.14, 0.62, 0.05, 0.05, 0.05, { sides: 5, rows: 3, tile: plain });
  }
}
