// What stands on the rises of the open land, to be seen from the road and worth the walk: the last corner of
// a house, a door in a hill, ribs one can walk through, a sword that nobody has pulled out. One of these is
// the subject of its place, three to eight metres high, with an outline that nothing else has. The company of
// waymarks.js and wayside.js.
import { abs, arch, bar, cos, crag, floor, glow, ground, hypot, knob, lump, max, min, mix, pane, PI, plain,
  radiusAt,
  ring, sin, smooth, sqrt, surface, tau, tower, turned } from './kit.js';
import { block, dye, flowers, hoop, lantern, plank, pole, stones, turf } from './things.js';

const flat = tower(() => [0, 0]);
const ivy = (b, spot, count, size = 0.42) => b.leaves(spot, count, { size, tints: b.cold
  ? [2, 2.6].map((s) => dye(b, 'snow', s)) : [0.6, 1.2, 1.9].map((s) => dye(b, 'leaf', s)) });
// A ring of metal in any plane: `at(a)` answers where its line runs at the angle a.
const loop = (b, at, thick, color, tile = surface.gold, parts = 22) =>
  b.sweep(Array.from({ length: parts + 1 }, (_, k) => [...at((k / parts) * tau), thick]), color, { tile,
    sides: 5 });
// Blocks that have fallen from something, round it on the side of the angle `from`.
const rubble = (b, count, from, near, far, colors) => {
  for (let k = 0; k < count; k++) {
    const a = from + (k - count / 2) * 0.42,
      d = mix(near, far, sin(k * 3.1 + from) ** 2),
      s = 0.6 + 0.6 * sin(k * 5.3 + 1) ** 2,
      [x, z] = [d * sin(a), d * cos(a)];
    crag(b, colors[k % colors.length], x, ground(b, x, z) + s * 0.2, z, s * 1.35, s, s, { yaw: k,
      seed: k + from,
      fine: false });
    if (k % 2) turf(b, x, ground(b, x, z) + s * 0.62, z, s * 0.8, s * 0.3);
  }
};

// ——— Houses that are gone, and one that is not ———
// Two walls of a hall and the great window between them: the sky looks through it.
export function lastCorner(b) {
  const wall = [1.8, 2.1].map((s, k) => dye(b, 'stone', s, k)),
    pale = dye(b, 'stone', 2.6),
    y0 = min(ground(b, -3, -2), ground(b, 3, -2), 0) - 0.4,
    course = (x, z, w, d, low, high, k, slant = [0, 0]) => b.box(wall[k % 2], x, low, z, w, high - low, d,
      { tile: surface.wall, cell: 1.15, top: [w * 0.98, d * 0.9], slant, tone: (u, v) => 0.74 + 0.3 * v });
  // The long wall, broken down in steps, with the window in its middle.
  const tops = [6.4, 6, 0, 0, 0, 5.1, 3.7, 2.2, 1.1];
  tops.forEach((top, k) => {
    const x = -3.4 + k * 0.92;
    if (top) course(x, -2.2, 0.94, 0.8, y0, top, k, [0.3 * sin(k * 3), 0]);
    else course(x, -2.2, 0.94, 0.8, y0, 1.1, k);
    if (top && k > 4) turf(b, x, top, -2.2, 0.9, 0.34);
  });
  b.at(-0.64, 1.1, -2.2, 0, () => {
    arch(b, pale, 1.02, 2.5, { thick: 0.42, deep: 1, count: 9, key: dye(b, 'gold', 2) });
    b.box(pale, 0, -0.08, 0, 3, 0.2, 1.1, { tile: surface.wall });
    // What is left of its tracery.
    pole(b, [[0, 0, 0, 0.09], [0, 2.4, 0, 0.08]], pale, { tile: surface.rock });
    for (const s of [-1, 1]) b.sweep([[0, 2.3, 0, 0.07], [s * 0.5, 2.95, 0, 0.07], [s * 0.98, 2.5, 0, 0.07]],
      pale,
      { tile: surface.rock });
    // One pane has stayed in it.
    b.sheet((u, v) => [mix(-0.98, -0.06, u), mix(0.12, 1.2, v), 0], dye(b, 'lamp', 1.6), glow, { both: true,
      sub: [2, 2],
      tone: (u, v) => 0.4 + 0.3 * (floor(u * 2.99) + floor(v * 2.99)) % 2 });
  });
  // The short wall, with the hearth in it.
  for (const [k, top] of [6.2, 4.9, 3.4, 1.6].entries()) course(-3.5, -1.4 + k * 0.92, 0.8, 0.94, y0, top, k,
    [0, 0.3 * sin(k * 2 + 1)]);
  turf(b, -3.5, 3.4, 0.44, 0.9, 0.34);
  b.at(-3.08, 0, -0.5, PI / 2, () => {
    arch(b, pale, 0.5, 0.7, { thick: 0.26, deep: 0.5, count: 7 });
    b.sheet((u, v) => [(u - 0.5) * 1, v * 1.1, 0.03], dye(b, 'soot', 0.6), plain, { tone: () => 0.5 });
  });
  ivy(b, (u, v) => [mix(-3.9, -2, u), mix(0.2, 6, v * (0.6 + 0.4 * sin(u * 9) ** 2)), -1.76], 110);
  ivy(b, (u, v) => [mix(1.2, 4.2, u), mix(0, 4.6 - 3.4 * u, v), -1.76], 70);
  rubble(b, 6, 0.9, 3.4, 4.6, [...wall, pale]);
}
// Somebody has moved into the hill: a round door, a window, and a chimney that smokes.
export function burrow(b) {
  const pale = dye(b, 'stone', 2.4),
    wood = dye(b, 'wood', 1.9),
    red = dye(b, ['frost', 'ash', 'painted'].includes(b.land) ? 'roof' : 'accent', 1.9),
    gold = dye(b, 'gold', 2.3),
    grass = b.cold ? [dye(b, 'snow', 2.5), plain] : [dye(b, 'moss', 1.9), surface.moss],
    front = 1.5,
    // The hill itself, cut off in front.
    hill = (a, v) => {
      const r = 4.4 * sin((v * PI) / 2) * (1 + 0.06 * sin(3 * a + 1)),
        [x, z] = [r * 1.12 * sin(a), r * cos(a) - 1.2];
      return [x, z > front ? mix(z, front, smooth(v, 0.1, 0.5) * 0 + 1) : z,
        2.95 * cos((v * PI) / 2) ** 0.8 * (1 + 0.05 * sin(5 * a))];
    };
  b.sheet((u, v) => {
    const [x, z, h] = hill(-u * tau, v);
    return [x, ground(b, x, z) * smooth(v, 0.4, 1) + h - 0.3 * smooth(v, 0.9, 1), z];
  }, ...grass, { across: 6, rise: 3, sub: [4, 3], tone: (u, v) => 1.12 - 0.36 * v });
  // The wall in front, under a lip of turf.
  b.sheet((u, v) => {
    const x = mix(-3.4, 3.4, u);
    return [x, mix(-0.5, 2.62 * sqrt(max(0, 1 - (x / 3.7) ** 2)), v), front + 0.05];
  }, dye(b, 'plaster', 2), surface.plaster, { across: 3, sub: [6, 2], tone: (u, v) => 0.76 + 0.3 * v });
  b.sweep(Array.from({ length: 13 }, (_, k) => {
    const x = mix(-3.6, 3.6, k / 12);
    return [x, 2.72 * sqrt(max(0, 1 - (x / 3.75) ** 2)) + 0.06, front + 0.16, 0.24 + 0.05 * sin(k * 2.3)];
  }), grass[0], { tile: grass[1], sides: 7 });
  stones(b, { list: Array.from({ length: 11 }, (_, k) => [mix(-3.3, 3.3, k / 10), front + 0.24,
    0.62 + 0.16 * sin(k * 4)])
    .filter(([x]) => abs(x) > 1.2) });
  // The door is as round as a cheese, and stands ajar.
  b.at(0, 1.06, front + 0.12, 0, () => {
    loop(b, (a) => [1.16 * sin(a), 1.16 * cos(a), 0], 0.15, pale, surface.wall, 18);
    b.sheet((u, v) => [1.04 * v * sin(u * tau), 1.04 * v * cos(u * tau), -0.02], dye(b, 'lamp', 1.8), glow,
      { sub: [16, 1], flip: true, tone: (u, v) => 0.6 - 0.24 * v });
    b.at(-1.02, 0, 0.04, -0.62, () => b.at(1.02, 0, 0, 0, () => {
      for (const [side, z] of [[true, 0.06], [false, -0.04]])
        b.sheet((u, v) => [v * sin(u * tau), v * cos(u * tau), z], red, surface.wood, { sub: [16, 1],
          flip: side,
          tone: (u, v) => 1.12 - 0.2 * v });
      loop(b, (a) => [sin(a), cos(a), 0], 0.07, wood, surface.wood, 16);
      for (const y of [-0.42, 0.42]) bar(b, [-0.88, y, 0.08], [0.6, y, 0.08], 0.1, dye(b, 'iron', 1.7),
        plain);
      knob(b, gold, 0.4, 0, 0.14, 0.24);
    }));
  });
  for (const s of [-1, 1]) b.at(s * 2.24, 0.98, front + 0.1, 0, () => {
    loop(b, (a) => [0.44 * sin(a), 0.44 * cos(a), 0.03], 0.085, wood, surface.wood, 12);
    b.sheet((u, v) => [0.42 * v * sin(u * tau), 0.42 * v * cos(u * tau), 0.02], dye(b, 'lamp', 2), glow,
      { sub: [12, 1], flip: true, tone: (u, v) => 0.7 - 0.2 * v });
    bar(b, [-0.42, 0, 0.05], [0.42, 0, 0.05], 0.06, wood);
    bar(b, [0, -0.42, 0.05], [0, 0.42, 0.05], 0.06, wood);
    b.box(wood, 0, -0.78, 0.2, 1, 0.24, 0.36, { tile: surface.wood });
    b.at(0, -0.56, 0.2, 0, () => {
      const own = b.ground;
      b.ground = () => 0;
      flowers(b, { list: [[-0.32, 0, 0.3], [0, 0.04, 0.34, 'petal'], [0.32, 0, 0.3, 'cloth']], size: 0.12 });
      b.ground = own;
    });
  });
  // The chimney has been built by somebody who is no mason.
  b.at(1.9, 1.9, -1.8, 0.3, () => {
    b.drum(pale, 0, 0, [[-0.6, 0.5], [0.6, 0.4], [1.3, 0.36], [1.36, 0.48], [1.56, 0.48]],
      { tile: surface.wall, sides: 9 });
    b.drum(dye(b, 'roof', 2), 0, 0, [[1.56, 0.26], [2.05, 0.2]], { tile: surface.wall, sides: 8 });
    b.smoke(0, 2.2, 0);
  }, 1, 0, 0.08);
  b.at(1.32, 2.3, front + 0.5, 0, () => lantern(b, { size: 0.9 }));
  b.sweep([[1.32, 2.5, front, 0.05], [1.32, 2.5, front + 0.3, 0.05], [1.32, 2.32, front + 0.5, 0.04]],
    dye(b, 'iron', 1.8), { tile: plain });
  b.light(0, 1.1, front + 0.7);
}
// A stair that led to a hall in the air. Only its last door has stayed, and it is not locked.
export function stairToNowhere(b) {
  const wall = [1.8, 2.15].map((s, k) => dye(b, 'stone', s, k)),
    pale = dye(b, 'stone', 2.6),
    n = 13,
    y0 = min(ground(b, -4, 0), ground(b, 3, 0), 0) - 0.4;
  for (let k = 0; k < n; k++) {
    const x = -4.4 + k * 0.56,
      top = 0.34 * (k + 1),
      // Under the upper steps a bow stands open.
      low = k < 6 ? y0 : k > 10 ? y0 : top - 0.8 - 0.5 * abs(k - 8);
    b.box(wall[k % 2], x, min(low, top - 0.4), 0, 0.57, top - min(low, top - 0.4), 1.9, { tile: surface.wall,
      cell: 1.2,
      top: [0.57, 1.9], tone: (u, v) => 0.72 + 0.3 * v });
    block(b, pale, x - 0.04, top, 0, 0.66, 0.13, 2.06, { tile: surface.wall });
    if (k % 4 === 1) turf(b, x, top + 0.1, 0.7 * (k % 8 > 4 ? -1 : 1), 0.7, 0.22);
  }
  // The landing, and the door on it.
  const [x, y] = [3.6, 0.34 * n];
  b.box(wall[0], x, y0, 0, 1.9, y - y0, 2, { tile: surface.wall, cell: 1.2, tone: (u, v) => 0.72 + 0.3 * v });
  block(b, pale, x, y, 0, 2.2, 0.18, 2.3, { tile: surface.wall });
  b.at(x + 0.2, y + 0.18, 0, -PI / 2, () => {
    arch(b, pale, 0.66, 1.7, { thick: 0.34, deep: 0.5, count: 7, key: dye(b, 'gold', 2.2) });
    b.at(-0.6, 0, 0, -0.9, () => {
      for (let k = 0; k < 4; k++) plank(b, [0.16 + k * 0.3, 0.02, 0.05], [0.16 + k * 0.3,
        1.86 + 0.24 * sin((k + 0.5) * 0.78),
        0.051], 0.3, 0.09, dye(b, 'cloth', 1.8, k), k);
      for (const h of [0.45, 1.5]) bar(b, [0, h, 0.12], [1.1, h, 0.12], 0.1, dye(b, 'iron', 1.8), plain);
      knob(b, dye(b, 'gold', 2.4), 1.06, 1, 0.16, 0.18);
    });
    b.at(0, 2.5, 0.5, 0, () => lantern(b, { size: 0.9 }));
  });
  ivy(b, (u, v) => [mix(2.6, 4.6, u), mix(0, y, v * (0.55 + 0.45 * sin(u * 8) ** 2)), 1.06], 100);
  ivy(b, (u, v) => [mix(-3, 0, u), mix(0, 0.5 + 1.6 * u, v), 1.02], 40, 0.36);
  rubble(b, 6, 2.2, 3.6, 5, [...wall, pale]);
}
// Three bows of a water bridge. It carried a brook over the valley once, and swallows since.
export function lostArches(b) {
  const wall = dye(b, 'stone', 1.9),
    pale = dye(b, 'stone', 2.4);
  [[-3.2, 4.6, 1], [0.4, 4.6, 1], [4, 2.2, 0]].forEach(([x, high, bow], k) => {
    const y = ground(b, x, 0) - 0.5;
    b.box(wall, x, y, 0, 1.3, high - y, 1.5, { tile: surface.wall, cell: 1.2, top: [1.1, 1.3],
      tone: (u, v) => 0.7 + 0.34 * v });
    block(b, pale, x, y, 0, 1.8, 0.9, 2, { tile: surface.wall });
    if (bow) block(b, pale, x, high, 0, 1.4, 0.26, 1.6, { tile: surface.wall });
    else turf(b, x, high, 0, 1.2, 0.5, 1.3);
    if (k === 1) return;
  });
  b.at(-1.4, 4.7, 0, 0, () => arch(b, pale, 1.22, 0.01, { thick: 0.62, deep: 1.3, count: 9, legs: false,
    key: dye(b, 'gold', 2) }));
  // The second bow broke in the middle.
  for (let k = 0; k < 4; k++) {
    const [p, q] = [k, k + 0.96].map((v) => PI * (1 - v / 9)),
      at = (a, m, z) => [2.2 + m * cos(a), 4.7 + m * sin(a), z];
    for (const s of [-1, 1]) b.sheet((u, v) => at(mix(p, q, u), mix(1.22, 1.86, v), s * 0.65), pale,
      surface.wall,
      { flip: s > 0, tone: () => 0.95 });
    b.sheet((u, v) => at(mix(p, q, u), 1.86, mix(-0.65, 0.65, v)), pale, surface.wall, { tone: () => 1.05 });
    b.sheet((u, v) => at(mix(p, q, u), 1.22, mix(0.65, -0.65, v)), pale, surface.wall, { tone: () => 0.6 });
  }
  // The channel on top, with grass in it.
  for (let k = 0; k < 7; k++) {
    const x = -3.7 + k * 0.72,
      h = [0.7, 1, 0.9, 1.05, 0.8, 0.9, 0.4][k];
    b.box(k % 2 ? wall : pale, x, 6.5 - (abs(x + 1.4) > 1.05 ? 1.75 : 0.05), 0, 0.73,
      h + (abs(x + 1.4) > 1.05 ? 1.75 : 0.05), 1.4,
      { tile: surface.wall, cell: 1.2, slant: [0.2 * sin(k * 3), 0] });
    if (k % 2) turf(b, x, 6.5 + h, 0, 0.9, 0.36, 1.1);
  }
  ivy(b, (u, v) => [mix(-4, -2.4, u), mix(0, 6.8, v * (0.6 + 0.4 * sin(u * 9) ** 2)), 0.82], 120);
  ivy(b, (u, v) => [mix(-0.4, 1.2, u), mix(1.5, 7, v), 0.8], 70);
  rubble(b, 6, 1.2, 2.6, 4.4, [wall, pale]);
}

// ——— Of beasts and giants ———
// The ribs of something that lay down here before there were roads. One walks through them upright.
export function ribs(b) {
  const bone = [1.8, 2.3, 2.7].map((s) => dye(b, 'bone', s)),
    n = 6;
  for (let k = 0; k < n; k++) {
    const z = 3.4 - k * 1.5,
      size = [0.86, 1, 1, 0.92, 0.78, 0.6][k],
      high = 4.9 * size,
      wide = 2.7 * size,
      y = ground(b, 0, z);
    lump(b, bone[k % 2], 0, y + high + 0.12, z, 0.72, 0.66, 1.2, { tile: surface.rock, sides: 8, rows: 5 });
    b.sweep([[0, y + high + 0.2, z, 0.2], [0, y + high + 0.86 * size + 0.3, z - 0.3, 0.06]], bone[2],
      { tile: surface.rock,
      sides: 5 });
    for (const s of [-1, 1]) {
      // One has broken off half way.
      const until = k === 3 && s > 0 ? 4 : 7,
        foot = ground(b, s * wide * 0.72, z);
      b.sweep([[0.1 * s, y + high, z, 0.24], [s * wide * 0.5, y + high * 1.02, z, 0.24], [s * wide * 0.92,
        y + high * 0.82,
        z + 0.05, 0.22], [s * wide * 1.08, y + high * 0.55, z + 0.12, 0.2], [s * wide * 1.02, y + high * 0.3,
          z + 0.2, 0.17],
      [s * wide * 0.86, foot + 0.4, z + 0.28, 0.14], [s * wide * 0.7, foot - 0.4, z + 0.34, 0.1]].slice(0,
        until),
      bone[(k + 1) % 3], { tile: surface.rock, sides: 7 });
      if (k % 2 === 0) turf(b, s * wide * 0.8, foot + 0.02, z + 0.3, 0.8, 0.4);
    }
  }
  for (let k = 0; k < 4; k++) {
    const [x, z] = [0.3 * k * k * 0.4, -5.3 - k * 0.66];
    lump(b, bone[k % 3], x, ground(b, x, z) + 1.5 - 0.42 * k, z, 0.6 - 0.08 * k, 0.5, 0.66,
      { tile: surface.rock, sides: 7 });
  }
  b.at(-0.7, ground(b, 0, 1.9) + 4.62, 1.9, 0, () => lantern(b, { size: 1 }));
  ivy(b, (u, v) => [-2.6 * sin(0.4 + v * 1.4), 4.9 * cos(v * 1.5) ** 0.8, 3.4 + 0.3 * sin(u * 9)], 46, 0.34);
}
// The helmet of a giant, half sunk. There is light behind the visor, and somebody has hung up his washing.
export function giantHelm(b) {
  const steel = dye(b, 'iron', 2.3),
    dark = dye(b, 'iron', 1.6),
    gold = dye(b, 'gold', 2.1),
    dome = [[-0.6, 2.34], [0.7, 2.4], [1.7, 2.26], [2.6, 1.86], [3.3, 1.2], [3.7, 0.5], [3.82, 0.02]];
  b.at(0, 0.1, 0, 0, () => {
    turned(b, flat, steel, dome, { tile: plain, cell: 2.2, sides: 24, tone: (y,
      a) => 0.62 + 0.14 * y + 0.12 * sin(a * 2 + 1) });
    // A hem, two bands over the crown and the nose guard.
    for (const [y, t] of [[0.62, 0.17], [1.86, 0.1]]) hoop(b, gold, y, radiusAt(dome, y) - 0.05,
      radiusAt(dome, y) + t, 0.34,
      { tile: surface.gold, sides: 24, inside: false });
    for (const a of [0, PI / 2]) b.sweep(Array.from({ length: 13 }, (_, k) => {
      const t = mix(-1, 1, k / 12) * 1.18,
        y = 0.8 + 3.06 * cos(t),
        r = radiusAt(dome, y) * sin(t) / max(0.2, abs(sin(t))) * smooth(abs(t), 0, 0.2);
      return [r * cos(a), y, r * sin(a), 0.14];
    }), gold, { tile: surface.gold });
    b.sweep([[0, 2, 2.2, 0.2], [0, 1.1, 2.62, 0.24], [0, 0.1, 2.72, 0.16]], gold, { tile: surface.gold,
      squash: 0.7 });
    // Two eyes that look over the land. Whoever lives in there has lit his lamp.
    for (const s of [-1, 1]) {
      b.sheet((u, v) => {
        const a = s * mix(0.14, 0.86, s > 0 ? u : 1 - u),
          y = 1.18 + (v - 0.5) * 0.56 * sin(PI * mix(0.12, 0.9, u)) + 0.12 * u,
          r = radiusAt(dome, y) + 0.03;
        return [r * sin(a), y, r * cos(a)];
      }, dye(b, 'lamp', 2), glow, { sub: [8, 2], tone: (u, v) => 0.5 + 0.3 * sin(PI * v) });
      // Horns, one of them broken.
      b.sweep([[s * 2.1, 2, 0, 0.42], [s * 2.9, 2.3, 0.1, 0.36], [s * 3.4, 3, 0.2, 0.26], ...(s > 0
        ? [] : [[-3.4, 3.8, 0.2, 0.15], [-3.1, 4.5, 0.1, 0.02]])], dye(b, 'bone', 2.3), { tile: surface.bark,
          sides: 9 });
      loop(b, (a) => [s * 2.12, 2 + 0.46 * sin(a), 0.46 * cos(a)], 0.1, gold, surface.gold, 12);
    }
    b.sheet((u, v) => [0.7 * (u - 0.5) * 2, 1.5 * v * sin(PI * mix(0.2, 0.8, u)) ** 0.5 - 0.3, -2.42], dark,
      plain,
      { sub: [6, 1], flip: true, tone: () => 0.5 });
    // Its plume still stands up in the wind.
    for (let k = 0; k < 6; k++) b.sheet((u, v) => [(u - 0.5) * 0.7 * sin(PI
      * (0.15 + 0.8 * v)) + 0.1 * sin(k),
      3.7 + 1.9 * sin(v * 2) * (1 - 0.08 * k), -0.2 - 0.28 * k * v - 1.7 * v * v], dye(b, 'cloth',
        1.6 + 0.2 * k), surface.hair,
    { sub: [2, 6], both: true, tone: (u, v) => 0.8 + 0.3 * v });
    b.light(0, 1.2, 3.1);
  }, 1, 0.1, 0.12);
  turf(b, 1.7, 0.2, 1.7, 1.7, 0.7);
  turf(b, -2, 0.1, 1.1, 1.3, 0.6);
  turf(b, 0.4, 3.9, 0.3, 0.9, 0.24);
}
// A sword as long as a ship's mast, up to a third of its blade in the rock. Every spring a new ribbon is on
// it.
export function greatSword(b) {
  const steel = dye(b, 'ice', 1.7),
    gold = dye(b, 'gold', 2.2),
    rock = [1.5, 2, 2.4].map((s, k) => dye(b, 'rock', s, k));
  for (const [k, [x, z, w, h]] of [[0, 0, 3, 1.7], [1.6, 0.5, 1.8, 1.1], [-1.5, 0.7, 1.9, 1], [-0.4, -1.5, 2,
    1.2], [1.2, -1.3,
    1.5, 0.9], [0.6, 1.5, 1.2, 0.6]].entries())
    crag(b, rock[k % 3], x, ground(b, x, z) + h * 0.24, z, w, h * 1.7, w * 0.85, { yaw: k * 1.7,
      seed: k * 2 + 1 });
  turf(b, 0.8, 1.1, 0.5, 1.2, 0.4);
  turf(b, -1.4, 0.86, 0.6, 1.1, 0.36);
  b.at(0, 0.7, 0, 0.35, () => {
    const half = (y) => 0.5 - 0.035 * y;
    // Four faces that meet in the ridge and in two edges.
    for (const s of [-1, 1]) for (const z of [-1, 1]) b.sheet((u, v) => {
      const y = 5 * v;
      return [s * mix(0.02, half(5 - y) + 0.08, u), y, z * 0.13 * (1 - u)];
    }, steel, plain, { sub: [2, 6], flip: s * z < 0, tone: (u, v) => (z * s > 0 ? 1.16 : 0.86) - 0.1
      * v + 0.16 * smooth(u, 0.7, 1) });
    // Old signs along the ridge shine a little.
    for (let k = 0; k < 5; k++) b.sheet((u, v) => [(u - 0.5) * 0.16 * (1 - v), 1.5 + k * 0.62 + v * 0.36,
      0.145],
      dye(b, 'magic', 2.2), glow, { both: true, tone: () => 0.66 });
    // The guard, its two ends curled, the grip and the stone in the pommel.
    b.sweep([[-1.6, 5.32, 0, 0.1], [-1.46, 5, 0, 0.16], [-0.8, 5.06, 0, 0.2], [0, 5.16, 0, 0.26], [0.8, 5.06,
      0, 0.2], [1.46, 5,
      0, 0.16], [1.6, 5.32, 0, 0.1]], gold, { tile: surface.gold, sides: 6 });
    lump(b, dye(b, 'cloth', 2), 0, 5.16, 0.2, 0.36, 0.36, 0.24, { sides: 8, rows: 5, tone: (u,
      v) => 0.8 + 0.6 * v });
    b.drum(dye(b, 'leather', 1.6), 0, 0, [[5.3, 0.17], [6.3, 0.15], [7, 0.17]], { tile: surface.hair,
      sides: 8 });
    for (const y of [5.5, 6.1, 6.7]) b.drum(gold, 0, 0, [[y, 0.18], [y + 0.07, 0.21], [y + 0.14, 0.18]],
      { tile: surface.gold,
      sides: 8 });
    lump(b, gold, 0, 7.24, 0, 0.6, 0.6, 0.6, { tile: surface.gold, sides: 10, rows: 6 });
    // Ribbons, tied below the guard.
    for (const [k, family] of ['cloth', 'roof', 'gold'].entries()) b.sheet((u,
      v) => [0.3 + 0.2 * k + (2.2 - 0.4 * k) * v,
      4.7 - 0.3 * k - 0.6 * v * v + (u - 0.5) * 0.24, 0.16 + 0.3 * sin(v * 6 + k) * v], dye(b, family, 2.1),
        surface.fabric,
    { sub: [1, 8], both: true, tone: (u, v) => 0.95 + 0.16 * sin(v * 6 + k) });
  }, 1, 0.05, -0.13);
}
// A nest of whole boughs on a pillar of rock, with three eggs in it that nobody has come back for yet.
export function greatNest(b) {
  const rock = [1.5, 1.9, 2.3].map((s, k) => dye(b, 'rock', s, k)),
    wood = [0.9, 1.4, 1.9].map((s, k) => dye(b, 'bark', s, k));
  for (const [k, [x, z, w, h]] of [[0, 0, 3.4, 5], [1.7, -0.6, 1.9, 2.6], [-1.6, 0.7, 2, 1.9], [0.7, 1.7, 1.5,
    1]].entries())
    crag(b, rock[k % 3], x, ground(b, x, z) + h * 0.32, z, w, h, w * 0.92, { yaw: k * 2.1, seed: k * 3 + 2 });
  const top = 2.7;
  for (let k = 0; k < 30; k++) {
    const a = k * 2.4,
      row = floor(k / 10),
      r = 1.5 + 0.28 * row + 0.1 * sin(k * 5),
      y = top + 0.14 + row * 0.24,
      way = 0.62 + 0.1 * sin(k * 3);
    b.sweep([[r * sin(a - way), y - 0.1, r * cos(a - way), 0.05], [r * 1.12 * sin(a), y + 0.1 * sin(k * 7),
      r * 1.12 * cos(a), 0.1],
      [(r + 0.24) * sin(a + way), y + 0.16, (r + 0.24) * cos(a + way), 0.03]], wood[k % 3],
        { tile: surface.bark, sides: 5 });
  }
  b.sheet((u, v) => [1.6 * v * sin(u * tau), top + 0.06 + 0.5 * v * v, 1.6 * v * cos(u * tau)], dye(b,
    'straw', 1.7),
    surface.thatch, { across: 4, sub: [3, 3], tone: (u, v) => 0.7 + 0.3 * v });
  for (const [k, [x, z, turn]] of [[0.5, 0.35, 0.3], [-0.5, 0.4, -0.35], [0.02, -0.5, 0.1]].entries())
    b.at(x, top + 1.06, z, k, () => {
      const shell = dye(b, ['water', 'petal', 'gold'][k], 2.3);
      b.drum(shell, 0, 0, [[-0.62, 0.05], [-0.5, 0.32], [-0.2, 0.5], [0.12, 0.48], [0.48, 0.3], [0.72, 0.1],
        [0.76, 0.01]],
        { tile: plain, sides: 12, tone: (u, v) => 0.94 + 0.16 * sin(u * tau) });
      for (let i = 0; i < 7; i++) lump(b, dye(b, ['roof', 'accent', 'cloth'][k], 1.8), 0.43 * sin(i * 2.4),
        -0.2 + 0.11 * i,
        0.43 * cos(i * 2.4), 0.2, 0.16, 0.2, { sides: 6, rows: 3 });
    }, 1, 0.2 * cos(k * 2), turn);
  for (let k = 0; k < 4; k++) b.sheet((u, v) => [2.1 * sin(k * 1.7) + (u - 0.5)
    * 0.3 * sin(PI * (0.1 + 0.85 * v)),
    top + 0.6 + 1.5 * v, 2.1 * cos(k * 1.7) + 0.5 * v * v], dye(b, ['roof', 'cloth'][k % 2], 2), plain,
      { sub: [2, 5], both: true,
    tone: (u, v) => 0.75 + 0.4 * v });
  ivy(b, (u, v) => [1.7 * sin(u * 2.6 - 0.6), mix(0, 2.4, v), 1.62 * cos(u * 2.6 - 0.6)], 70);
}

// ——— What people put up ———
// Eight stones in a ring, older than the oldest song. Two still carry their lintel.
export function stoneRing(b) {
  const rock = [1.5, 1.95, 2.4].map((s, k) => dye(b, 'rock', s, k)),
    light = dye(b, ['violet', 'frost', 'wolfpine', 'cloudsteps', 'mistfen'].includes(b.land) ? 'magic'
      : 'lamp', 2.1),
    n = 9,
    r = 4.4,
    place = (k) => [r * sin((k + 0.5) / n * tau), r * cos((k + 0.5) / n * tau)];
  const tops = [];
  for (let k = 0; k < n; k++) {
    const [x, z] = place(k),
      a = ((k + 0.5) / n) * tau,
      y = ground(b, x, z),
      // The one that lies on its side lies where one comes in.
      fallen = k === 7,
      high = [3, 3.9, 3.9, 2.6, 3.5, 3.6, 2.9, 0, 3.2][k];
    if (fallen) {
      crag(b, rock[1], x * 1.05, y + 0.4, z, 3.2, 1.05, 1.2, { yaw: a + 0.7, seed: 5 });
      turf(b, x, y + 0.86, z, 1.5, 0.3);
      continue;
    }
    b.at(x, y - 0.4, z, a, () => {
      const w = 1.05 + 0.2 * sin(k * 4);
      b.box(rock[k % 3], 0, 0, 0, w, high + 0.4, 0.62, { tile: surface.rock, cell: 2.4, top: [w * 0.74, 0.44],
        bulge: 0.06,
        slant: [0.24 * sin(k * 3), 0], tone: (u, v) => 0.7 + 0.36 * v });
      if (k % 3 === 1) for (let i = 0; i < 3; i++) b.sheet((u, v) => {
        const q = u * tau * (i ? 0.8 : 1);
        return [(0.16 + 0.05 * v) * sin(q), 1.5 + i * 0.56 + (0.16 + 0.05 * v) * cos(q), -0.32];
      }, light, glow, { sub: [10, 1], flip: false, both: true, tone: () => 0.6 });
    }, 1, 0.05 * sin(k * 5), 0.06 * sin(k * 2));
    turf(b, x + 0.3, y + 0.02, z, 1.3, 0.5);
    tops[k] = y + high;
  }
  for (const [p, q] of [[1, 2]]) {
    const [[x0, z0], [x1, z1]] = [place(p), place(q)],
      y = max(tops[p], tops[q]) - 0.02,
      long = hypot(x1 - x0, z1 - z0) + 1.2;
    b.at((x0 + x1) / 2, y, (z0 + z1) / 2, ((p + q + 1) / 2 / n) * tau, () => {
      b.box(rock[2], 0, 0, 0, long, 0.62, 0.86, { tile: surface.rock, cell: 2.4, top: [long * 0.95, 0.7] });
      turf(b, 0.5, 0.6, 0, 1.5, 0.3);
    });
  }
  // The table in the middle.
  block(b, rock[0], 0, -0.4, 0, 1, 1.1, 0.8, { tile: surface.rock });
  crag(b, rock[2], 0, 0.86, 0, 2.3, 0.5, 1.5, { seed: 3 });
}
// Golden rings that turn about a small sun. Whoever built it knew the hour of every star.
export function armillary(b) {
  const pale = dye(b, 'stone', 2.5),
    gold = dye(b, 'gold', 2.2),
    blue = dye(b, 'roof', 2.2);
  let y = -0.35;
  for (const [w, h] of [[3.4, 0.55], [2.6, 0.26], [1.9, 0.26]]) {
    b.drum(pale, 0, 0, [[y, w / 2], [y + h, w / 2 - 0.04]], { tile: surface.wall, sides: 16 });
    ring(b, flat, pale, y + h, 0, w / 2 - 0.04, { sides: 16, cell: 1.6 });
    y += h;
  }
  b.drum(dye(b, 'stone', 2.1), 0, 0, [[y, 0.62], [y + 0.2, 0.44], [y + 0.9, 0.32], [y + 1.3, 0.4], [y + 1.44,
    0.56]],
    { tile: surface.rock, sides: 10 });
  for (const s of [-1, 1]) b.sweep([[s * 0.3, y + 1.4, 0, 0.13], [s * 1.2, y + 1.7, 0, 0.12], [s * 1.86,
    y + 2.6, 0, 0.1],
    [s * 1.96, y + 3.3, 0, 0.12]], gold, { tile: surface.gold, sides: 6 });
  b.at(0, y + 3.3, 0, 0.4, () => {
    const lean = 0.42;
    loop(b, (a) => [1.96 * cos(a), 1.96 * sin(a), 0], 0.11, gold, surface.gold, 28);
    loop(b, (a) => [1.76 * cos(a), 1.76 * sin(a) * sin(lean), 1.76 * sin(a) * cos(lean)], 0.09, blue,
      surface.gold, 26);
    loop(b, (a) => [1.76 * cos(a) * sin(0.7), 1.76 * sin(a), 1.76 * cos(a) * cos(0.7)], 0.08, gold,
      surface.gold, 26);
    loop(b, (a) => [1.1 * cos(a), 1.1 * sin(a) * cos(1), -1.1 * sin(a) * sin(1)], 0.06, dye(b, 'gold', 2.7),
      surface.gold, 22);
    bar(b, [-0.9, -2.3, 0], [0.9, 2.3, 0], 0.08, gold, surface.gold);
    knob(b, gold, 0.92, 2.4, 0, 0.34);
    lump(b, dye(b, 'lamp', 2.4), 0, 0, 0, 0.84, 0.84, 0.84, { tile: glow, sides: 12, rows: 8, tone: (u,
      v) => 0.6 + 0.3 * v });
    for (const [r, a, s, family] of [[1.1, 0.7, 0.3, 'water'], [1.76, 2.6, 0.36, 'cloth'], [1.76, 5, 0.26,
      'leaf']])
      lump(b, dye(b, family, 2.2), r * cos(a), r * sin(a) * (r > 1.5 ? sin(lean) : cos(1)),
        r * sin(a) * (r > 1.5 ? cos(lean)
        : -sin(1)), s, s, s, { sides: 9, rows: 6 });
    b.light(0, 0, 0.8);
  });
  turf(b, 1.3, 0.2, 0.8, 0.8, 0.3);
}
// A pole with six sails that turns towards the wind and draws water for whoever comes by.
export function windWheel(b) {
  const wood = dye(b, 'pale', 1.9),
    dark = dye(b, 'wood', 1.7),
    gold = dye(b, 'gold', 2.2),
    high = 5.6;
  for (let k = 0; k < 4; k++) {
    const a = PI / 4 + (k * PI) / 2,
      [x, z] = [1.15 * sin(a), 1.15 * cos(a)];
    b.sweep([[x, ground(b, x, z) - 0.4, z, 0.13], [x * 0.18, high, z * 0.18, 0.1]], dark,
      { tile: surface.wood });
    for (const h of [0.34, 0.66]) {
      const c = PI / 4 + ((k + 1) * PI) / 2,
        q = 1.15 * (1 - 0.82 * h);
      bar(b, [q * sin(a), high * h, q * cos(a)], [q * sin(c), high * h, q * cos(c)], 0.12, wood);
    }
  }
  b.box(wood, 0, high - 0.1, -0.1, 0.6, 0.6, 1.3, { tile: surface.wood });
  b.shingles((u, v) => [0.52 * (1 - v), high + 0.5 + 0.44 * v, mix(0.7, -0.9, u)], dye(b, 'roof', 2),
    { cols: 6, rows: 3,
    thick: 0.07, tile: surface.wood, open: wood });
  b.shingles((u, v) => [-0.52 * (1 - v), high + 0.5 + 0.44 * v, mix(-0.9, 0.7, u)], dye(b, 'roof', 2),
    { cols: 6, rows: 3,
    thick: 0.07, tile: surface.wood, open: wood });
  b.at(0, high + 0.2, 0.72, 0, () => {
    lump(b, gold, 0, 0, 0.12, 0.5, 0.5, 0.36, { tile: surface.gold, sides: 9 });
    for (let k = 0; k < 6; k++) b.at(0, 0, 0, 0, () => {
      bar(b, [0, 0, 0], [0, 2.3, 0], 0.1, wood);
      b.sheet((u, v) => [mix(0.05, 0.78, u) * (0.45 + 0.55 * v), mix(0.5, 2.24, v), 0.1 + 0.22 * u], dye(b,
        ['cloth', 'linen']
        [k % 2], 2.1), surface.fabric, { sub: [3, 4], both: true, tone: (u,
          v) => 0.86 + 0.18 * sin(PI * u) });
      bar(b, [0.04, 2.24, 0.1], [0.8, 2.24, 0.32], 0.06, wood);
    }, 1, 0, (k * tau) / 6 + 0.26);
  });
  // The tail that keeps it in the wind.
  bar(b, [0, high + 0.2, -0.7], [0, high + 0.4, -2.2], 0.1, wood);
  b.sheet((u, v) => [0, high + 0.4 + (v - 0.5) * (0.5 + 0.8 * u), -1.7 - 1.3 * u], dye(b, 'cloth', 1.9),
    surface.fabric,
    { sub: [3, 2], both: true });
  // The trough.
  bar(b, [0, high, 0], [0, 0.5, 0], 0.08, dye(b, 'iron', 1.8), plain);
  b.at(0, 0, 1.9, 0, () => {
    for (const s of [-1, 1]) plank(b, [-1.1, 0.66, s * 0.36], [1.1, 0.66, s * 0.36], 0.12, 0.6, wood, 1);
    for (const s of [-1, 1]) block(b, wood, s * 1.1, 0, 0, 0.14, 0.7, 0.84);
    b.sheet((u, v) => [mix(-1.06, 1.06, u), 0.56, mix(0.34, -0.34, v)], dye(b, 'water', 2.2), plain,
      { sub: [4, 1],
      tone: (u, v) => 0.94 + 0.24 * sin(u * 9 + v * 3) });
  });
}
// Four legs, a floor and a roof: from up there one sees who comes.
export function lookout(b) {
  const wood = [1.6, 2].map((s, k) => dye(b, 'wood', s, k)),
    pale = dye(b, 'pale', 2),
    gold = dye(b, 'gold', 2.2),
    y = 3.9;
  for (const [k, [s, t]] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].entries()) {
    const foot = ground(b, s * 1.75, t * 1.75) - 0.4;
    b.sweep([[s * 1.75, foot, t * 1.75, 0.17], [s * 1.2, y, t * 1.2, 0.14], [s * 1.2, y + 2.3, t * 1.2,
      0.11]], wood[k % 2],
      { tile: surface.bark, sides: 7 });
    const [p, q] = [[1, -1], [1, 1], [-1, 1], [-1, -1]][k];
    bar(b, [s * 1.62, 1, t * 1.62], [p * 1.3, 3, q * 1.3], 0.13, wood[1]);
    for (const h of [0.5, 0.96]) bar(b, [s * 1.3, y + h, t * 1.3], [p * 1.3, y + h, q * 1.3], 0.1, pale);
  }
  for (let k = 0; k < 6; k++) plank(b, [-1.55, y + 0.1, -1.3 + k * 0.52], [1.55, y + 0.1, -1.3 + k * 0.52],
    0.5, 0.12, pale, k);
  // A roof that turns up at its corners.
  for (let k = 0; k < 4; k++) b.at(0, 0, 0, (k * PI) / 2, () => b.shingles((u, v) => {
    const w = 2 * (1 - v);
    return [mix(-w, w, u), y + 2.2 + 1.5 * v ** 1.25 + 0.34 * (2 * u - 1) ** 2 * (1 - v) ** 2, w];
  }, dye(b, 'roof', 1.9), { cols: 9, rows: 6, thick: 0.1, tile: surface.wood, moss: dye(b, 'moss', 1.8),
    mossy: 0.12,
    open: pale }));
  knob(b, gold, 0, y + 3.8, 0, 0.5);
  b.sheet((u, v) => [0.05 + 1.5 * u, y + 4.5 - 0.2 * u + (v - 0.5) * 0.5 * (1 - u) + 0.08 * sin(u * 7),
    0.14 * sin(u * 5)],
    dye(b, 'cloth', 2.1), plain, { sub: [6, 1], both: true });
  pole(b, [[0, y + 3.6, 0, 0.05], [0, y + 4.8, 0, 0.035]], pale);
  b.at(0, y + 2.2, 0, 0, () => lantern(b, { size: 1.2 }));
  b.at(1.3, y + 0.96, 1.3, 0.8, () => b.sheet((u, v) => [(u - 0.5) * 0.9, -1.7 * v, 0.1 + 0.1 * sin(v * 4)],
    dye(b, 'cloth', 2),
    surface.fabric, { sub: [3, 6], both: true }));
  // The ladder.
  for (const s of [-1, 1]) bar(b, [s * 0.3, -0.2, 2.6], [s * 0.3, y + 0.8, 1.5], 0.1, pale);
  for (let k = 0; k < 9; k++) bar(b, [-0.34, 0.3 + k * 0.44, 2.6 - (k + 1.1) * 0.098], [0.34, 0.3 + k * 0.44,
    2.6 - (k + 1.1) * 0.098],
    0.075, wood[1]);
}
// A seat cut from one stone for somebody twice as tall as a man. He has left his crown on it.
export function hillThrone(b) {
  const pale = [2, 2.4].map((s, k) => dye(b, 'stone', s, k)),
    gold = dye(b, 'gold', 2.2),
    y = 0.7;
  for (const [w, d, low, high] of [[4.4, 4, -0.5, 0.25], [3.6, 3.2, 0.25, 0.5], [2.9, 2.5, 0.5, y]])
    b.box(pale[1], 0, low, 0.2, w, high - low, d, { tile: surface.wall, cell: 1.3 });
  b.box(pale[0], 0, y, -0.1, 2, 1, 1.5, { tile: surface.wall, cell: 1.1 });
  b.box(dye(b, 'cloth', 1.9), 0, y + 1, 0, 1.6, 0.2, 1.2, { tile: surface.fabric, top: [1.4, 1] });
  // The back rises to a sun.
  b.at(0, y, -0.95, 0, () => {
    b.box(pale[0], 0, 0, 0, 2.5, 3.6, 0.6, { tile: surface.wall, cell: 1.2, top: [2, 0.5] });
    lump(b, gold, 0, 4, 0.05, 1.3, 1.3, 0.4, { tile: surface.gold, sides: 14, rows: 6 });
    for (let k = 0; k < 11; k++) {
      const a = (k / 10 - 0.5) * 3.6;
      b.sheet((u, v) => {
        const w = (1 - v) * 0.17 * (2 * u - 1),
          r = 0.62 + (0.62 + 0.26 * (k % 2)) * v;
        return [r * sin(a) + w * cos(a), 4 + r * cos(a) - w * sin(a), 0.06];
      }, gold, surface.gold, { sub: [1, 2], both: true });
    }
    for (const s of [-1, 1]) {
      b.drum(pale[1], s * 1.24, 0, [[0, 0.24], [3.5, 0.2], [3.6, 0.32], [3.8, 0.32]], { tile: surface.rock,
        sides: 8 });
      knob(b, gold, s * 1.24, 4, 0, 0.5);
    }
    b.sheet((u, v) => [(u - 0.5) * 1.3, 3.3 - 1.9 * v, 0.34 + 0.04 * sin(u * 9)], dye(b, 'cloth', 2),
      surface.fabric,
      { sub: [5, 3], tone: (u) => 0.9 + 0.14 * sin(u * 9) });
  });
  for (const s of [-1, 1]) {
    b.box(pale[1], s * 1.15, y, 0.1, 0.46, 1.7, 1.5, { tile: surface.wall, cell: 1.2, top: [0.5, 1.6] });
    lump(b, pale[1], s * 1.15, y + 1.84, 0.76, 0.6, 0.56, 0.6, { tile: surface.rock, sides: 9 });
  }
  // The crown on the cushion.
  b.at(0.2, y + 1.24, 0.2, 0.4, () => {
    hoop(b, gold, 0.1, 0.26, 0.32, 0.2, { tile: surface.gold, sides: 12 });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * tau;
      b.sweep([[0.29 * sin(a), 0.16, 0.29 * cos(a), 0.06], [0.33 * sin(a), 0.42, 0.33 * cos(a), 0.015]], gold,
        { tile: surface.gold });
      knob(b, dye(b, k % 2 ? 'roof' : 'cloth', 2.2), 0.33 * sin(a), 0.1, 0.33 * cos(a), 0.1, plain);
    }
  }, 1, 0.12, 0.2);
  ivy(b, (u, v) => [mix(-1.4, -0.5, u), y + mix(0, 3.4, v), -0.62], 60);
  turf(b, 1.5, 0.3, 1.5, 1, 0.3);
}
// A needle of stone with a gilded point, taller than any house of the land, and a little out of true.
export function needle(b) {
  const pale = [2.1, 2.5].map((s, k) => dye(b, 'stone', s, k)),
    gold = dye(b, 'gold', 2.2),
    high = 7.2;
  b.box(pale[0], 0, -0.6, 0, 3, 0.9, 3, { tile: surface.wall, cell: 1.4, top: [2.9, 2.9] });
  b.box(pale[1], 0, 0.3, 0, 2.2, 0.6, 2.2, { tile: surface.wall, cell: 1.4, top: [2, 2] });
  b.at(0, 0.9, 0, 0, () => {
    b.box(pale[0], 0, 0, 0, 1.36, high, 1.36, { tile: surface.wall, cell: 1.5, top: [0.82, 0.82], lid: false,
      tone: (u, v) => 0.76 + 0.32 * v });
    b.box(gold, 0, high, 0, 0.84, 1, 0.84, { tile: surface.gold, top: [0.02, 0.02], lid: false });
    for (const y of [1.2, 4.6]) {
      const w = mix(1.36, 0.82, y / high) + 0.12;
      b.box(gold, 0, y, 0, w, 0.26, w, { tile: surface.gold });
    }
    // The signs on its four sides, a bird, a sun, a hand and a wave, are only strokes by now.
    for (let k = 0; k < 4; k++) b.at(0, 0, 0, (k * PI) / 2, () => {
      const z = (y) => mix(0.68, 0.41, y / high) + 0.015;
      b.sheet((u, v) => [0.24 * v * sin(u * tau), 3.7 + 0.24 * v * cos(u * tau), z(3.7)], gold, surface.gold,
        { sub: [10, 1],
        flip: true });
      for (let i = 0; i < 4; i++) {
        const y = 1.9 + i * 0.36;
        bar(b, [-0.26, y + 0.1 * sin(i * 3 + k), z(y)], [0.26, y - 0.1 * sin(i * 3 + k), z(y)], 0.07, dye(b,
          'stone', 1.1), plain);
      }
    });
  }, 1, 0.02, 0.07);
  ivy(b, (u, v) => [mix(-0.8, 0.5, u), mix(0.8, 3.6, v * (0.4 + 0.6 * sin(u * 7) ** 2)), 0.76], 60, 0.36);
  rubble(b, 4, 2.4, 2.2, 3, pale);
}
// A pool no larger than a room, clear to its ground, with cushions of leaves on it.
export function mere(b, { r = 3.2 } = {}) {
  const y = max(ground(b, 0, 0), ...[0, 1.6, 3.1, 4.7].map((a) => ground(b, r * 0.7 * sin(a),
    r * 0.7 * cos(a)))) - 0.02,
    edge = (a) => r * (1 + 0.1 * sin(3 * a + 1) + 0.06 * sin(5 * a)),
    cold = b.cold;
  b.sheet((u, v) => [edge(u * tau) * v * sin(u * tau), y + 0.1, edge(u * tau) * v * cos(u * tau)],
    dye(b, cold ? 'ice' : 'water', 2.1), cold ? plain : plain, { across: 4, sub: [5, 4],
      tone: (u, v) => 0.66 + 0.5 * v * v + 0.08 * sin(u * 40) * v });
  // The bank runs out into the grass, for one side always lies lower than the other.
  b.sheet((u, v) => {
    const a = u * tau,
      d = edge(a) - 0.1 + 1.5 * v,
      [x, z] = [d * sin(a), d * cos(a)];
    return [x, mix(y + 0.24, min(y + 0.1, ground(b, x, z) - 0.12), v), z];
  }, dye(b, cold ? 'snow' : 'moss', 1.7), cold ? plain : surface.moss, { across: 7, sub: [3, 2], tone: (u,
    v) => 0.8 + 0.2 * v });
  // Light lies on it in two long strokes.
  for (const [x, z, long] of [[-0.7, -0.6, 2.2], [0.6, 0.7, 1.6], [0.9, -1.4, 0.9]]) b.sheet((u,
    v) => [x + (u - 0.5) * long,
    y + 0.115, z + (v - 0.5) * 0.12 * sin(PI * u)], dye(b, cold ? 'snow' : 'ice', 2.8), plain, { sub: [5, 1],
      flip: true });
  // Stones and turf round it, open towards whoever comes.
  for (let k = 0; k < 17; k++) {
    const a = (k / 17) * tau + 0.2,
      s = 0.6 + 0.5 * sin(k * 3.7) ** 2,
      [x, z] = [(edge(a) + 0.2) * sin(a), (edge(a) + 0.2) * cos(a)];
    crag(b, dye(b, 'stone', 1.7 + 0.4 * (k % 3), k), x, max(y, ground(b, x, z)) + s * 0.12, z, s * 1.3,
      s * 0.9, s, { yaw: k,
      seed: k, fine: false });
    if (k % 2) turf(b, x * 1.1, max(y, ground(b, x, z)) + s * 0.3, z * 1.1, s * 1.4, s * 0.6);
  }
  if (cold) return;
  for (let k = 0; k < 9; k++) {
    const a = k * 2.4,
      d = r * (0.36 + 0.42 * ((k * 0.37) % 1)),
      [x, z, w] = [d * sin(a), d * cos(a), 0.3 + 0.12 * sin(k * 5)];
    b.sheet((u, v) => {
      const q = 0.3 + u * (tau - 0.6) + k;
      return [x + w * v * sin(q), y + 0.13 + 0.03 * v, z + w * v * cos(q)];
    }, dye(b, 'leaf', 1.7 + 0.3 * (k % 2), k), plain, { sub: [9, 1], flip: false, tone: (u,
      v) => 0.8 + 0.3 * v });
    if (k % 3 === 0) for (let i = 0; i < 6; i++) b.sheet((u, v) => {
      const q = (i * tau) / 6 + (u - 0.5) * 0.9 * (1 - v);
      return [x + (0.04 + 0.2 * v) * sin(q), y + 0.17 + 0.17 * v, z + (0.04 + 0.2 * v) * cos(q)];
    }, dye(b, 'petal', 2.4, k), plain, { sub: [2, 2], both: true, tone: (u, v) => 0.86 + 0.24 * v });
  }
}
