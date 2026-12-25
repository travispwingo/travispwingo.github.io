// The Watcher: a king of stone who leans on his sword and looks down the road, as he has since the road was
// made. Blocks of two metres, a crown of gilded bronze that nobody has ever dared to climb for, and two fires
// at his feet that the wardens keep.
import { shade } from '../palette.js';
import { abs, bar, cos, crag, glow, ground, knob, lump, max, mix, PI, plain, radiusAt, ring, sin, skirt,
  smooth, surface, tau, tower } from './kit.js';

const flat = tower(() => [0, 0]);
// The robe: [height, half width, half depth, how deep the folds are].
const robe = [[2.6, 15.6, 12.6, 0.1], [9, 13.4, 11, 0.12], [22, 10.8, 8.8, 0.12], [36, 9.2, 7.2, 0.09],
  [43, 8.8, 6.8, 0.04], [47, 9.8, 7.2, 0.03], [55, 12.2, 7.8, 0.015], [60, 12.8, 7, 0], [63.4, 9.4, 5.6, 0],
  [65.6, 4.6, 4.2, 0]];
const read = (k, y) => radiusAt(robe.map((row) => [row[0], row[k]]), y);
const skin = (y, a, out = 0) => {
  const fold = 1 + read(3, y) * (0.62 * sin(9 * a + 0.5) + 0.38 * sin(17 * a - 1)) * (0.6 + 0.4 * cos(a));
  // He leans a little forward, on to the sword.
  return [(read(1, y) * fold + out) * sin(a), y, (read(2, y) * fold + out) * cos(a) + 1.9 * smooth(y, 20,
      62)];
};

export function* king(b, fine = true) {
  const land = b.land ?? 'wolfpine',
    stone = [1.2, 1.7, 2.2, 2.7].map((s) => shade(land, 'rock', s)),
    gold = shade('made', 'gold', 1.9),
    steel = shade('made', 'patina', 1.8),
    ember = shade('made', 'flame', 1.8),
    cloth = shade(land, 'roof', 1.9);
  // The plinth: three broad steps, the lowest half sunk.
  for (const [y, r, h] of fine ? [[-3, 25, 3.4], [0.3, 22, 1.2], [1.5, 19.6, 1.3]] : [[-3, 24, 4.4], [1.4, 20,
    1.4]])
    b.drum(stone[1], 0, 1, [[y, r + 0.3], [y + h, r], [y + h + 0.02, r - 3.4]],
      { tile: surface.wall, sides: fine ? 24 : 10, across: fine ? 12 : 5, tone: (u, v) => 0.7 + 0.35 * v });
  ring(b, flat, stone[2], 2.8, 0, 19.7, { sides: fine ? 24 : 12 });
  yield;
  const rows = [2.6, 9, 16, 22, 29, 36, 43, 47, 51, 55, 60, 63.4, 65.6],
    list = fine ? rows : [2.6, 14, 43, 55, 60, 65.6];
  for (let k = 0; k + 1 < list.length; k++)
    b.sheet((u, v) => skin(mix(list[k], list[k + 1], v), u * tau), stone[1 + (k % 2)], surface.wall, {
      across: fine ? 11 : 4, sub: [fine ? 5 : 4, 1],
      tone: (u, v) => {
        const y = mix(list[k], list[k + 1], v),
          a = u * tau;
        return mix(0.56, 1.04, smooth(y, 2, 40)) * (0.88 + 0.85 * read(3, y) * sin(9 * a + 0.5) * 1.6);
      },
    });
  yield;
  // The mantle falls from his shoulders and trails over the plinth behind him.
  b.sheet((u, v) => {
    const a = mix(PI * 0.42, PI * 1.58, u),
      y = mix(1.4, 62.6, v),
      p = skin(max(3, y), a, 0.9 + 4.6 * (1 - v) ** 1.4 * abs(cos(a))),
      wave = 0.9 * sin(u * 26) * (1 - v * 0.8);
    return [p[0] + wave * sin(a), y, p[2] + wave * cos(a)];
  }, cloth, surface.rock, { across: fine ? 7 : 3, rise: fine ? 6 : 3, sub: [fine ? 4 : 3, 1],
    tone: (u, v) => (0.72 + 0.3 * v) * (1 + 0.2 * sin(u * 26)) });
  // Its collar, and the chain that holds it.
  b.sweep(Array.from({ length: 13 }, (_, i) => {
    const a = mix(-2.5, 2.5, i / 12) + PI,
      p = skin(62.4, a, 0.7);
    return [p[0], p[1] + 1.2 * abs(sin((a - PI) * 0.6)), p[2], 1.35];
  }), stone[3], { tile: surface.rock, sides: fine ? 6 : 3 });
  b.sweep(Array.from({ length: 9 }, (_, i) => {
    const a = mix(-1.25, 1.25, i / 8),
      p = skin(58.6 - 3.6 * cos(a * 1.25), a, 0.5);
    return [...p, 0.62];
  }), gold, { tile: fine ? surface.gold : plain, sides: fine ? 6 : 3 });
  yield;
  // Arms in wide sleeves, and two hands one over the other on the pommel.
  for (const s of [-1, 1]) {
    b.sweep([[s * 10.6, 60, 1.9, 4.1], [s * 13, 53.5, 4.6, 3.9], [s * 11.2, 48.2, 9.2, 3.7], [s * 6.4, 48.4,
        13,
      3.1], [s * 3.6, 49.4, 14.2, 2.5]], stone[2], { tile: surface.wall, sides: fine ? 9 : 5 });
    if (fine) b.sweep([[s * 4.4, 49, 13.9, 2.75], [s * 3.5, 49.5, 14.3, 2.85]], gold, { tile: surface.gold,
      sides: 9 });
    lump(b, stone[3], s * 1.5, 50.6 + s * 0.6, 14.9, 4.6, 3, 3.8, { tile: surface.rock, sides: fine ? 9 : 5,
      rows: fine ? 5 : 3 });
    if (fine) for (let i = 0; i < 4; i++)
      b.sweep([[s * (2.9 - i * 0.95), 51.2 + s * 0.6, 16, 0.55], [s * (2.8 - i * 0.95), 50.2 + s * 0.6, 16.9,
        0.5], [s * (2.6 - i * 0.95), 49.1 + s * 0.6, 16.5, 0.42]], stone[3], { tile: surface.rock,
            sides: 5 });
  }
  // The sword. Rain has drawn green down from its hilt for a thousand years.
  const blade = [[2.2, 0.3], [6, 1.5], [12, 1.85], [40, 2.15], [43.6, 2.2]];
  for (const s of [1, -1])
    for (const q of [-1, 1])
      b.sheet((u, v) => {
        const y = mix(2.2, 43.6, v),
          w = radiusAt(blade, y);
        return [q * w * (q * s > 0 ? 1 - u : u), y, 14.9 + s * 0.85 * (q * s > 0 ? u : 1 - u)];
      }, steel, fine ? surface.armor : plain, { rise: fine ? 9 : 4, tone: (u, v) => mix(0.72, 1.18, v) * (q *
          s > 0 ? 1.12 : 0.82) });
  b.sweep([[-9.4, 45.6, 14.9, 0.7], [-7.6, 44, 14.9, 0.95], [0, 44.6, 14.9, 1.3], [7.6, 44, 14.9, 0.95],
    [9.4, 45.6, 14.9, 0.7]], gold, { tile: fine ? surface.gold : plain, sides: fine ? 6 : 3 });
  b.drum(stone[0], 0, 14.9, [[44.6, 0.9], [49, 0.8], [52, 0.85]], { tile: surface.wood, sides: fine ? 8 :
      4 });
  lump(b, gold, 0, 53.4, 14.9, 3, 3, 3, { tile: fine ? surface.gold : plain, sides: fine ? 8 : 5 });
  yield* head(b, fine, stone, gold, ember);
  if (!fine) {
    for (const s of [-1, 1]) lump(b, ember, s * 15, 7.4, 12, 3.4, 4.6, 3.4, { tile: glow, sides: 4,
        rows: 3 });
    return;
  }
  yield;
  // Two fires in bowls of bronze, held by stone beasts that the weather has made gentle.
  for (const s of [-1, 1]) {
    const [x, z] = [s * 15.4, 13.6];
    b.box(stone[1], x, -1, z, 4, 5, 4, { tile: surface.wall, top: [3, 3] });
    for (const q of [-1, 1]) b.rock(x + q * 1.5, 4.4, z + 0.8, 1.6, 2, 2.4, q, stone[2]);
    b.drum(shade('made', 'brass', 1.5), x, z, [[4, 0.8], [5, 1.4], [6.4, 2.9], [6.8, 3], [6.6, 2.6]],
      { tile: surface.gold, sides: 12 });
    b.fire(x, 6.5, z, 2.6);
    b.light(x, 9, z);
  }
  // Letters run round the plinth, and gold still sits in some of them.
  for (let i = 0; i < 26; i++) {
    const a = mix(-1.2, 1.2, i / 25),
      p = [19.75 * sin(a), 2.05, 1 + 19.75 * cos(a)];
    b.at(p[0], p[1], p[2], a, () => {
      bar(b, [-0.2, -0.32, 0.02], [0.2 * sin(i * 3), 0.34, 0.02], 0.14, i % 4 ? gold : stone[0], plain);
      bar(b, [0.24, 0.3 * cos(i * 2), 0.02], [-0.1, 0.34, 0.02], 0.12, i % 4 ? gold : stone[0], plain);
    });
  }
  // What has come down in a thousand winters.
  for (const [a, r, s] of [[1.9, 25, 4.4], [2.3, 29, 2.6], [4.4, 26, 3.6], [4.9, 30, 2.2], [5.4, 24, 3],
      [0.9, 27,
    2.4], [3.2, 27, 5]]) {
    const [x, z] = [r * sin(a), r * cos(a)];
    crag(b, stone[(a * 7) % 4 | 0], x, ground(b, x, z) + s * 0.2, z, s * 1.6, s * 1.4, s * 1.3, { yaw: a *
        5 });
  }
  // Ivy on the shady side as high as a mill, thinning out below the hands.
  b.leaves((u, v) => {
    const a = mix(1.4, 3.2, u),
      y = mix(2, 34, v * (0.55 + 0.45 * sin(u * 9) ** 2));
    return skin(max(2.7, y), a, 1.2);
  }, 420, { size: 0.62, tints: [0.4, 1, 1.6].map((s) => shade(land, 'leaf', s)) });
  skirt(b, flat, shade(land, 'moss', 1.5), 24.6, { tile: surface.grass, high: 1.8, wide: 4.4, seed: 3 });
}
function* head(b, fine, stone, gold, ember) {
  const z0 = 4.2,
    face = [[63, 4.4], [66, 4.7], [69, 5.1], [73, 5.3], [76, 5], [78.4, 4.2]],
    at = (y, a, out = 0) => {
      const r = radiusAt(face, y);
      return [(r + out) * 0.9 * sin(a), y, z0 + (r + out) * cos(a) * (1 + 0.05 * cos(a))];
    };
  b.sheet((u, v) => at(mix(63, 78.4, v), u * tau), stone[2], surface.rock, { across: fine ? 4 : 2,
    rise: fine ? 3 : 2, sub: [4, fine ? 2 : 1], tone: (u, v) => 0.82 + 0.2 * v });
  // Brow, nose and cheeks: a mask of planes that reads from half a mile.
  const brow = 73.4;
  b.sweep([[-4.4, brow - 0.8, z0 + 3, 0.9], [-2.4, brow + 0.35, z0 + 5, 1.05], [0, brow - 0.3, z0 + 5.7,
      0.95],
    [2.4, brow + 0.35, z0 + 5, 1.05], [4.4, brow - 0.8, z0 + 3, 0.9]], stone[3], { tile: surface.rock,
      sides: fine ? 6 : 3 });
  b.sweep([[0, brow, z0 + 5.4, 0.6], [0, 71.2, z0 + 6.4, 0.85], [0, 69.8, z0 + 6.5, 1]], stone[3],
    { tile: surface.rock, sides: 4 });
  for (const s of [-1, 1]) {
    lump(b, stone[2], s * 2.7, 70.2, z0 + 4.3, 3, 2.6, 2.4, { tile: surface.rock, sides: fine ? 8 : 5 });
    // Eyes deep in their shadow, with a spark of what still keeps him here.
    lump(b, ember, s * 1.9, 72.2, z0 + 4.55, 1.1, 0.5, 0.9, { tile: glow, sides: 5, rows: 3,
      tone: () => 0.62 });
    // Hair to the shoulders.
    b.sweep([[s * 3.6, 77, z0 - 0.5, 2.3], [s * 5, 72, z0 - 0.4, 2.4], [s * 5.7, 66, z0 + 0.2, 2.3],
      [s * 6.6, 61.6, z0 + 0.6, 1.1]], stone[1], { tile: surface.rock, sides: fine ? 7 : 4 });
  }
  yield;
  // The beard, combed into a dozen locks, as long as a barn.
  const locks = fine ? 11 : 3;
  for (let i = 0; i < locks; i++) {
    const t = (i + 0.5) / locks - 0.5,
      long = 13.5 - 15 * abs(t) - 0.9 * (i % 2);
    b.sweep([[t * 7.4, 69.2 - abs(t) * 1.2, z0 + 5.4 - 5 * t * t, 0.8], [t * 8.4, 66, z0 + 6.4 - 4 * t * t,
      1.05], [t * 6.4, 69 - long * 0.62, z0 + 6.4, 0.95], [t * 3.2, 69 - long, z0 + 5.9, 0.3]],
      stone[2 + (i % 2)], { tile: surface.rock, sides: fine ? 6 : 3 });
  }
  for (const s of [-1, 1])
    b.sweep([[0, 69.2, z0 + 6.6, 0.7], [s * 2.2, 68.6, z0 + 6.4, 0.8], [s * 4.4, 66.4, z0 + 5, 0.35]],
        stone[3],
      { tile: surface.rock, sides: fine ? 6 : 3 });
  // The crown: a band, nine tall points and a jewel that still finds the sun.
  b.drum(gold, 0, z0, [[76, 5.3], [77, 5.6], [79.4, 5.6], [79.8, 5.2]],
    { tile: fine ? surface.gold : plain, sides: fine ? 18 : 9, across: fine ? 9 : 3 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * tau,
      high = i % 3 ? 5 : 8.2,
      [x, z] = [5.4 * sin(a), z0 + 5.4 * cos(a)];
    b.drum(gold, x, z, [[79, 1.25], [79 + high * 0.45, 0.82], [79 + high, 0.03]],
      { tile: fine ? surface.gold : plain, sides: 4, across: 2 });
    if (fine && i % 3 === 0) knob(b, shade('made', 'cloth', 2), 5.95 * sin(a), 78.4, z0 + 5.95 * cos(a), 1.5,
        plain);
  }
}
export const kingShape = {
  name: 'The Watcher', kind: 'king', high: 88, r: 34,
  solids: [[0, 1, 19.5, -2, 2.8], [0, 1, 12, 2, 64], [-15.4, 13.6, 2.4, 0, 7], [15.4, 13.6, 2.4, 0, 7],
    [0, 14.9, 1.6, 0, 40]],
  worn: [[0, 24, 3], [0, 29, 2.4]],
  look: [0, 60, 4],
};
