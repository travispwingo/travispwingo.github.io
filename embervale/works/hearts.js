// What stands in the middle of a village square, for every kind of land its own (tables/villages.js): the great
// trees with what people have hung on them, the works of straw, iron and crystal, and those of works/middles.js.
// All face +z, towards the road that comes from Bellwick. Below the heads of people they stay within two metres of
// their axis, inside the ring of benches.
import { banner } from '../fittings.js';
import { sheaf } from '../centrepieces.js';
import { crystal } from '../shards.js';
import { abs, bar, cos, glow, knob, lump, mix, PI, plain, sin, surface, tau } from './kit.js';
import { blossom, candles, dye, fruit, hoop, jug, lantern, pole, toadstools } from './things.js';
import { wishes } from './cabins.js';
import { garland, paperLantern } from './abodes.js';
import { chain, circle, middles, turn } from './middles.js';

// Lanterns in the branches of a tree, high enough that nobody who comes sees one before the square.
const inBranches = (b, count, near, far, draw) => {
  for (let k = 0; k < count; k++) {
    const a = k * 2.4 + 0.4,
      r = mix(near, far, (k * 0.618) % 1);
    draw(r * sin(a), 3.5 + 0.55 * ((k * 0.382) % 1) * 3, r * cos(a), k);
  }
};
export const hearts = {
  ...middles,
  // ——— Old wood ——— The oak round which all of it was built, and it was old even then.
  greatTree(b) {
    // The tree itself is planted like any other (`grown` in tables/villages.js). This is what people have
    // brought to it: lights for the dead, ribbons for the living, and a small house for whoever lives inside.
    inBranches(b, 11, 2.2, 4.4, (x, y, z, k) => {
      bar(b, [x, y + 1.9, z], [x, y, z], 0.024, dye(b, 'rope', 2), plain);
      b.at(x, y - 0.4, z, k, () => lantern(b, { size: 0.85 + 0.25 * (k % 2) }));
    });
    for (let k = 0; k < 6; k++) {
      const a = (k * tau) / 6,
        next = a + tau / 6;
      wishes(b, [3.3 * sin(a), 4 + 0.3 * (k % 2), 3.3 * cos(a)], [3.3 * sin(next), 4.3 - 0.3 * (k % 2), 3.3 * cos(next)], 6, 0.6);
    }
    // A round door between the roots, with a lit window over it.
    b.at(0, 0, 1.62, 0, () => {
      hoopDoor(b);
      candles(b, { list: [[-0.72, 0.1, 0.2, 0.22], [-0.86, 0.1, 0.02, 0.3], [0.76, 0.1, 0.16, 0.17]] });
    });
    toadstools(b, { list: [[1.5, 0.9, 0.6], [1.75, 0.55, 0.36], [-1.45, 0.95, 0.52], [-1.75, 0.35, 0.34], [-0.9, -1.6, 0.55],
      [1.1, -1.5, 0.42]] });
    b.at(-1.15, 0, 1.45, 0, () => fruit(b, { list: [[0, 0.05, 0.2, 0.1], [0.3, 0.12, 0.16, 0.1]], family: 'fruit', kind: 'apple' }));
  },
  // ——— Amber wood ——— The pole of the harvest feast, with a wreath as wide as a cart.
  harvestpole(b) {
    const c = b.look,
      gold = dye(b, 'gold', 2.2),
      straw = dye(b, 'straw', 2.2),
      cloths = [c.cloth, gold, dye(b, 'accent', 1.9), dye(b, 'linen', 2.4)];
    b.drum(dye(b, 'rock', 2), 0, 0, [[-0.05, 1.5], [0.42, 1.38], [0.5, 1.44], [0.52, 0.3]], { sides: 14, across: 7,
      tile: surface.wall });
    pole(b, [[0, 0, 0, 0.24], [0.04, 4.4, 0, 0.19], [0, 9.6, 0, 0.1]], dye(b, 'pale', 2), { sides: 8 });
    b.sweep(Array.from({ length: 41 }, (_, k) => [0.25 * sin(k * 0.7), 0.6 + k * 0.2, 0.25 * cos(k * 0.7), 0.06]),
      c.cloth, { tile: surface.fabric, sides: 4, hint: [0, 1, 0] });
    for (const [h, r, count] of [[5.3, 2.2, 90], [7, 1.45, 60], [8.4, 0.8, 34]]) {
      b.sweep(circle(r, h, 0.2, 20), straw, { tile: surface.hair, sides: 7, hint: [0, 1, 0] });
      garland(b, (u) => [(r + 0.05) * sin(u * tau), h + 0.06, (r + 0.05) * cos(u * tau)], count, ['leaf', 'accent', 'leaf', 'gourd'], 0.3);
      for (let k = 0; k < 8; k++) turn(k, 8, () => {
        bar(b, [0, h + 1.1, 0.1], [0, h, r], 0.05, dye(b, 'rope', 2.2), plain);
        // Apples, bells and ribbons in turn.
        if (k % 2) {
          bar(b, [0, h - 0.1, r], [0, h - 0.5, r], 0.03, dye(b, 'rope', 2), plain);
          knob(b, dye(b, k % 4 === 1 ? 'fruit' : 'gold', 2), 0, h - 0.6, r, 0.27, plain);
        } else b.sheet((u, v) => [(u - 0.5) * 0.24 + 0.12 * sin(v * 5 + k), h - 0.1 - (0.9 + 0.3 * r) * v, r + 0.06 * sin(v * 4)],
          cloths[(k / 2) % 4], surface.fabric, { sub: [1, 5], both: true });
      }, b);
    }
    for (let k = 0; k < 4; k++) turn(k, 4, () => b.at(0, 5.12, 2.2, 0, () => {
      bar(b, [0, 0, 0], [0, -0.35, 0], 0.03, dye(b, 'iron', 1.6), plain);
      b.at(0, -0.36, 0, 0, () => lantern(b, { size: 1.05 }));
    }), b, 0.5);
    sheaf(b, 0, 9.2, 0, 1.6);
    // The first fruits of every field lie round its foot.
    for (let k = 0; k < 10; k++) {
      const a = k * 0.628 + 0.2,
        r = 1.05 + 0.12 * (k % 2);
      if (k % 3 === 1) sheaf(b, r * sin(a), 1, r * cos(a), 0.95);
      else lump(b, dye(b, k % 2 ? 'gourd' : 'fruit', 1.9, k), r * sin(a), 0.74, r * cos(a), 0.62 + 0.14 * (k % 4), 0.5, 0.62,
        { sides: 10, rows: 5, tone: (u) => 0.8 + 0.25 * abs(sin(u * tau * 4)) });
    }
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9 + 0.5;
      b.at(1.72 * sin(a), 0, 1.72 * cos(a), a, () => (k % 2 ? sheaf(b, 0, 0.45, 0, 0.85) : jug(b, { size: 0.9,
        family: k % 4 ? 'roof' : 'accent' })));
    }
  },
  // ——— Blossom vale ——— The oldest cherry tree, in a bed of raked gravel.
  blossomTree(b) {
    b.drum(dye(b, 'stone', 2.5), 0, 0, [[-0.05, 2.35], [0.24, 2.3], [0.26, 2.02], [0.14, 1.98]], { sides: 18, across: 9,
      tile: surface.wall });
    b.sheet((u, v) => [2 * v * sin(u * tau), 0.16 + 0.02 * sin(v * 22), 2 * v * cos(u * tau)], dye(b, 'linen', 2.3), surface.dirt,
      { sub: [16, 6] });
    // The cherry stands in the middle (`grown` in tables/villages.js) and wears lanterns, high enough that
    // whoever walks under them sees the square and no lantern.
    inBranches(b, 13, 1.8, 4.6, (x, y, z, k) => {
      bar(b, [x, y + 2.1, z], [x, y - 0.1, z], 0.024, dye(b, 'rope', 1.8), plain);
      paperLantern(b, x, y - 0.1, z, 0.85 + 0.3 * (k % 2), k % 3 ? 'accent' : 'cloth');
    });
    for (let k = 0; k < 6; k++) {
      const a = ((k + 0.5) * tau) / 6,
        next = a + tau / 6;
      wishes(b, [3.1 * sin(a), 4.2, 3.1 * cos(a)], [3.1 * sin(next), 4.2, 3.1 * cos(next)], 5, 0.55);
    }
    // Two small lamps of stone, and what has fallen today.
    for (const s of [-1, 1]) b.at(s * 1.25, 0.15, 1.45, 0, () => {
      const stone = dye(b, 'stone', 2.6);
      b.drum(stone, 0, 0, [[0, 0.26], [0.12, 0.16], [0.5, 0.13], [0.56, 0.27], [0.62, 0.27]], { sides: 6, across: 3, tile: surface.wall });
      b.drum(dye(b, 'lamp', 2), 0, 0, [[0.62, 0.17], [0.92, 0.17]], { sides: 6, across: 3, tile: glow });
      b.drum(stone, 0, 0, [[0.9, 0.42], [1, 0.36], [1.16, 0.12], [1.3, 0.07], [1.36, 0]], { sides: 6, across: 3, tile: surface.wall });
      b.light(0, 0.8, 0.2, dye(b, 'lamp', 1.7));
    });
    for (let k = 0; k < 60; k++) {
      const a = k * 2.4,
        r = 0.7 + 0.052 * k;
      b.part('gem', dye(b, 'petal', 2.2, k + 1), r * sin(a), r < 2 ? 0.2 : 0.03, r * cos(a), 0.13, 0.03, 0.09, 0, a, 0, plain);
    }
  },
  // ——— Ash ——— The great furnace: every hearth of the village takes its fire here.
  furnace(b) {
    const dark = dye(b, 'rock', 1.3),
      iron = dye(b, 'iron', 1.5),
      brass = dye(b, 'brass', 2),
      n = 4;
    b.drum(dark, 0, 0, [[-0.05, 2.05], [0.4, 1.95], [0.5, 1.72], [2.7, 1.5], [3.1, 1.62], [3.35, 1.62], [3.5, 1.32], [5.2, 0.92],
      [6.8, 0.72]], { sides: 16, across: 8, tile: surface.wall });
    for (const [y, r] of [[0.52, 1.8], [2.74, 1.58], [5.2, 0.98], [6.1, 0.86]]) hoop(b, y > 1 ? brass : iron, y, r - 0.12, r + 0.06, 0.16,
      { tile: y > 1 ? surface.gold : surface.armor, sides: 16 });
    // The crown of the chimney, open to the sky.
    b.drum(iron, 0, 0, [[6.6, 0.76], [6.85, 0.98], [7.05, 1.02], [7.3, 0.86], [7.32, 0.6]], { sides: 12, across: 6, tile: surface.armor });
    for (let k = 0; k < 8; k++) turn(k, 8, () => b.sweep([[0, 7, 0.95, 0.09], [0, 7.45, 1.16, 0.08], [0, 7.95, 1.08, 0.05],
      [0, 8.35, 0.82, 0.01]], k % 2 ? brass : iron, { tile: k % 2 ? surface.gold : surface.armor, sides: 6 }), b);
    b.drum(dye(b, 'flame', 2), 0, 0, [[7.2, 0.62], [7.34, 0.3], [7.36, 0]], { sides: 10, across: 3, tile: glow });
    b.fire(0, 7.2, 0, 1.5);
    b.smoke(0, 8.2, 0);
    for (let k = 0; k < n; k++) turn(k, n, () => {
      // A mouth full of fire, under a brow of iron with horns.
      b.sheet((u, v) => {
        const a = (u - 0.5) * 2;
        return [0.58 * a, 0.62 + 1.25 * v * (1 - 0.3 * a * a), 1.74 - 0.14 * v];
      }, dye(b, 'flame', 2.1), glow, { sub: [6, 4], tone: (u, v) => 1.15 - 0.6 * v - 0.35 * abs(u - 0.5) });
      b.sweep(Array.from({ length: 9 }, (_, i) => {
        const a = PI * (i / 8);
        return [0.68 * cos(a), 0.95 + 1 * sin(a), 1.78 - 0.1 * sin(a), 0.13];
      }), iron, { tile: surface.armor, hint: [0, 0, 1], sides: 6 });
      for (const s of [-1, 1]) {
        bar(b, [s * 0.68, 0.45, 1.84], [s * 0.68, 1, 1.79], 0.24, iron, surface.armor);
        b.sweep([[s * 0.4, 1.95, 1.7, 0.13], [s * 0.85, 2.25, 1.82, 0.12], [s * 1.12, 2.75, 1.92, 0.07], [s * 1.02, 3.1, 1.95, 0.01]],
          dye(b, 'iron', 1.9), { tile: surface.armor, sides: 7 });
        knob(b, brass, s * 0.7, 1.02, 1.92, 0.16);
      }
      b.sheet((u, v) => {
        const a = (u - 0.5) * 2,
          w = 0.42 * (v < 0.4 ? v / 0.4 : 1 - 0.25 * (v - 0.4));
        return [w * a, 1.98 + 0.78 * v, 1.72 - 0.08 * v - 0.05 * a * a];
      }, b.look.cloth, surface.crest, { sub: [4, 4], both: true });
      for (let j = -1; j < 2; j++) b.sweep([[0.3 * j, 0.5, 1.95, 0.045], [0.3 * j, 1.25, 1.8, 0.045]], iron, { tile: plain, sides: 5 });
      b.fire(0, 0.7, 1.55, 0.75);
      b.light(0, 1.2, 2.1, dye(b, 'flame', 1.9));
    }, b);
    // Four chains hold it, as if it might walk.
    for (let k = 0; k < n; k++) turn(k, n, () => {
      const wood = dye(b, 'iron', 1.7);
      b.box(dark, 0, -0.05, 1.86, 0.56, 0.62, 0.5, { tile: surface.wall, top: [0.44, 0.4] });
      b.sweep([[0, 0.5, 1.86, 0.1], [0, 3.6, 1.86, 0.08], [0, 4.3, 2.05, 0.07], [0, 4.42, 2.4, 0.05], [0, 4.15, 2.55, 0.015]], wood,
        { tile: surface.armor, sides: 7 });
      chain(b, [0, 4.3, 2], [0, 6.05, 0.9], iron, 9);
      bar(b, [0, 4.4, 2.4], [0, 4.05, 2.4], 0.035, iron, plain);
      b.at(0, 4.08, 2.4, 0, () => lantern(b, { size: 1.15 }));
      b.at(0, 0, 1.92, 0, () => banner(b, 0, 3.55, 0.06, 0.62, 1.75, b.look.cloth));
    }, b, 0.5);
  },
  // ——— Violet ——— What fell from the sky, caught in silver where it fell.
  starfall(b) {
    const silver = dye(b, 'iron', 2.7),
      gold = dye(b, 'gold', 2.2),
      bright = dye(b, 'magic', 2.2),
      cool = dye(b, 'ice', 2.2),
      n = 6;
    b.drum(dye(b, 'stone', 2.3), 0, 0, [[-0.05, 1.95], [0.3, 1.88], [0.36, 1.6], [0.9, 1.3], [1, 1.42], [1.12, 1.42], [1.14, 0.5]],
      { sides: 12, across: 8, tile: surface.wall });
    b.sweep(circle(1.44, 1.06, 0.05, 20), gold, { tile: surface.gold, hint: [0, 1, 0], sides: 5 });
    for (let k = 0; k < n; k++) turn(k, n, () => {
      // Silver claws, each with a star at its tip.
      b.sweep([[0, 0.2, 1.72, 0.17], [0, 1.1, 1.66, 0.15], [0, 2.3, 1.92, 0.12], [0, 3.6, 1.8, 0.1], [0, 4.7, 1.3, 0.06], [0, 5.2, 1.12,
        0.012]], silver, { tile: surface.armor, sides: 7 });
      for (const [y, z] of [[1.3, 1.68], [2.9, 1.9]]) b.at(0, y, z, 0, () => b.drum(gold, 0, 0, [[-0.07, 0.17], [0.07, 0.16]],
        { sides: 8, across: 2, tile: surface.gold }));
      crystal(b, 0, 5.05, 1.14, 0.5, k % 2 ? cool : bright, 0, 0, 0.2);
      // Its light runs down through the letters on the foot.
      for (let j = 0; j < 3; j++) b.sweep([[0.24 * (j - 1) - 0.07, 0.45, 1.6 - 0.02 * j, 0.022], [0.24 * (j - 1) + 0.05, 0.62, 1.53, 0.022],
        [0.24 * (j - 1) - 0.03, 0.76, 1.47, 0.022]], bright, { tile: glow, sides: 4 });
      crystal(b, 0.75, 0, 1.6, 0.55 + 0.3 * (k % 2), k % 2 ? cool : bright, k, 0.12, 0.15);
      b.at(0, 0, 0, PI / n, () => {
        b.light(0, 2.2, 1.6, bright);
        blossom(b, 0, 1.18, 1.3, 0.16, dye(b, 'petal', 2.2, k), gold, [0, 1, 0.3], 6);
      });
    }, b);
    b.moving(0, 4.3, 0, 0, (y) => {
      y.at(0, -1.95, 0, 0, () => crystal(y, 0, 0, 0, 5, bright, 0, 0, 0.2));
      y.at(0, -1.75, 0, 0, () => crystal(y, 0, 0, 0, 1.5, bright, PI, 0, 0.3));
    }, (o, t) => {
      o.position.y = 0.14 * sin(t * 0.7);
      o.rotation.y = -t * 0.12;
    });
    b.moving(0, 6.6, 0, 0, (y) => {
      y.sweep(circle(2.3, 0, 0.09, 30), silver, { tile: surface.armor, hint: [0, 1, 0], sides: 6 });
      y.sweep(circle(2.13, 0, 0.035, 30), bright, { tile: glow, hint: [0, 1, 0], sides: 4 });
      for (let k = 0; k < 8; k++) turn(k, 8, () => y.at(0, 0, 2.3, 0, () => {
        crystal(y, 0, 0.05, 0, k % 2 ? 0.55 : 0.95, k % 2 ? cool : bright, 0, 0, 0.2);
        crystal(y, 0, -0.05, 0, k % 2 ? 0.35 : 0.6, k % 2 ? cool : bright, PI, 0, 0.3);
        y.drum(gold, 0, 0, [[-0.1, 0.13], [0, 0.18], [0.1, 0.13]], { sides: 6, across: 2, tile: surface.gold });
      }), y);
    }, (o, t) => o.rotation.set(0.14 * sin(t * 0.4), t * 0.2, 0.14 * cos(t * 0.4)));
  },
};
// The door of whoever lives in the great tree.
function hoopDoor(b) {
  const wood = dye(b, 'pale', 1.6);
  b.sheet((u, v) => [0.46 * v * sin(u * tau), 0.72 + 0.52 * v * cos(u * tau), 0.06], dye(b, 'cloth', 1.9), surface.wood, { sub: [14, 1],
    flip: true });
  b.sweep(Array.from({ length: 15 }, (_, k) => [0.5 * sin((k * tau) / 14), 0.72 + 0.56 * cos((k * tau) / 14), 0.08, 0.075]), wood,
    { tile: surface.wood, sides: 6 });
  knob(b, dye(b, 'gold', 2.3), 0.28, 0.7, 0.12, 0.1);
  b.rock(0, 0.02, 0.35, 1.1, 0.24, 0.6, 0.1, dye(b, 'rock', 2.1), true);
  b.at(0, 1.9, 0, 0, () => {
    b.sheet((u, v) => [0.24 * v * sin(u * tau), 0.24 * v * cos(u * tau), 0.05], dye(b, 'lamp', 2), glow, { sub: [10, 1], flip: true });
    b.sweep(Array.from({ length: 11 }, (_, k) => [0.27 * sin((k * tau) / 10), 0.27 * cos((k * tau) / 10), 0.06, 0.05]), wood,
      { tile: surface.wood, sides: 5 });
    for (const [p, q] of [[[-0.24, 0, 0.08], [0.24, 0, 0.08]], [[0, -0.24, 0.08], [0, 0.24, 0.08]]]) bar(b, p, q, 0.04, wood);
    b.light(0, 0, 0.4, dye(b, 'lamp', 1.7));
  });
}
