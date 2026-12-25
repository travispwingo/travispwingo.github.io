// What stands beside the way and is seen from the last bend: stones that count the miles, wells, broken gates,
// a stone lady with a lamp, tents, banners, caps as high as houses. One of these is the subject of its place,
// three to eight metres high and with an outline of its own; the small things of things.js lie round it.
import { abs, arch, bar, cos, crag, crystalline, floor, frozen, glow, ground, knob, lump, max, min, mix, PI,
  plain, radiusAt, ring, sin, smooth, splinter, sqrt, surface, tau, tower, turned } from './kit.js';
import { block, dye, flowers, hoop, lantern, plank, pole, tablet, turf } from './things.js';
import { pointer } from './relics.js';

const flat = tower(() => [0, 0]);
// Steps of worn stone, broad below: the foot of most of what follows.
const steps = (b, sizes, family = 'stone') => {
  let y = -0.35;
  sizes.forEach(([w, h], k) => {
    block(b, dye(b, family, 1.7 + 0.25 * k, k), 0, y, 0, w, h + (k ? 0 : 0.35), w, { tile: surface.wall,
        cell: 1.4,
      top: [w * 0.95, w * 0.95] });
    y += h + (k ? 0 : 0.35);
  });
  return y;
};
const ivy = (b, spot, count, size = 0.42) => b.leaves(spot, count, { size, tints: b.cold
  ? [2, 2.6].map((s) => dye(b, 'snow', s)) : [0.6, 1.2, 1.9].map((s) => dye(b, 'leaf', s)) });

// ——— Stones that say something ———
export function milestone(b, { high = 1.9, count = 3 } = {}) {
  const pale = dye(b, 'stone', 2.5),
    gold = dye(b, 'gold', 2.3),
    y = steps(b, [[1.5, 0.2], [1.1, 0.2]]);
  b.at(0, y, 0, 0, () => {
    tablet(b, (v) => 0.42 - 0.07 * v - 0.28 * smooth(v, 0.8, 1) ** 2, high, 0.4, pale, { rows: 9,
        edge: 0.07 });
    b.box(dye(b, 'stone', 1.9), 0, -0.02, 0, 1, 0.24, 0.58, { tile: surface.wall, cell: 9, top: [0.9, 0.5] });
    // A crown above the strokes that count the miles.
    b.sweep([-2, -1, 0, 1, 2].map((k) => [k * 0.09, high * 0.72 + (k % 2 ? 0 : 0.13), 0.22, 0.03]), gold,
      { tile: plain });
    bar(b, [-0.19, high * 0.69, 0.21], [0.19, high * 0.69, 0.21], 0.05, gold, plain);
    for (let k = 0; k < count; k++) {
      const x = (k - (count - 1) / 2) * 0.15;
      bar(b, [x, high * 0.34, 0.215], [x, high * 0.6, 0.215], 0.06, gold, plain);
    }
    knob(b, gold, 0, high + 0.1, 0, 0.3);
  });
  turf(b, 0.4, y - 0.06, -0.3, 0.6, 0.2);
  turf(b, -0.5, y - 0.2, 0.36, 0.5, 0.18);
}
// A stone twice as high as a man that leans and shines from within along its old signs.
export function waystone(b, { high = 4.4, seed = 1 } = {}) {
  const rock = [1.5, 2, 2.5].map((s) => dye(b, 'rock', s)),
    light = dye(b, ['violet', 'frost', 'wolfpine', 'cloudsteps', 'mistfen'].includes(b.land) ? 'magic' :
        'lamp', 2.2),
    gold = dye(b, 'gold', 2.2),
    lean = (y) => [0.16 * sin(y * 0.9 + seed), -0.05 * y],
    wide = (y) => 0.92 * (1 - 0.45 * (max(0, y) / high) ** 1.5) * (1 + 0.08 * sin(y * 2.2 + seed)) + 0.08,
    skin = (u, y, out = 0) => {
      const a = u * tau,
        [c, s] = [cos(a), sin(a)],
        // Four faces with worn edges.
        k = (wide(y) + out) / (abs(c) ** 5 + abs(s) ** 5) ** 0.2,
        [x, z] = lean(y);
      return [x + k * s, y, z + k * c * 0.62];
    };
  b.sheet((u, v) => skin(u, mix(-0.5, high, v)), rock[1], surface.rock, { across: 4, rise: 3, sub: [4, 2],
    tone: (u, v) => 0.66 + 0.42 * v });
  b.sheet((u, v) => {
    const p = skin(u, high);
    return [mix(p[0], lean(high)[0], v), high + 0.42 * sin(v * PI * 0.5), mix(p[2], lean(high)[1], v)];
  }, rock[2], surface.rock, { across: 2, sub: [8, 2] });
  // The signs: a stroke, a bow and a point, never twice in the same order.
  const face = (x, y) => [lean(y)[0] + x, y, lean(y)[1] + wide(y) * 0.62 + 0.035];
  for (let k = 0; k < 6; k++) {
    const y = 0.8 + (high - 1.5) * (k / 5),
      s = 0.24 - 0.018 * k,
      e = floor(4 * abs(sin(seed * 2.7 + k * 1.9)));
    const draw = (list) => b.sweep(list.map(([x, h]) => [...face(x * s, y + h * s), 0.045]), light,
        { tile: glow });
    draw([[-0.8, -0.8], [0, 0.9]]);
    if (e % 2) draw([[0, 0.9], [0.8, -0.8]]);
    else draw([[0, 0.9], [0.9, 0.3], [0.1, -0.5]]);
    if (e > 1) draw([[-0.5, -1], [0.6, -1]]);
  }
  const [tx, tz] = lean(high);
  for (const s of [0, 1, 2, 3]) {
    const a = (s / 4 + 0.125) * tau;
    b.sweep([[tx + 0.42 * sin(a), high + 0.1, tz + 0.42 * cos(a), 0.06], [tx + 0.5 * sin(a), high + 0.55,
      tz + 0.5 * cos(a), 0.05], [tx + 0.2 * sin(a), high + 0.95, tz + 0.2 * cos(a), 0.03]], gold,
          { tile: plain });
  }
  b.drum(light, tx, tz, [[high + 0.35, 0.03], [high + 0.85, 0.27], [high + 1.6, 0.02]], { tile: glow,
      sides: 5,
    across: 1 });
  b.light(tx, high + 0.9, tz + 0.1, light);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * tau + 0.4,
      s = 0.7 + 0.5 * sin(k * 3 + seed) ** 2,
      [x, z] = [2.3 * sin(a), 2.1 * cos(a)];
    crag(b, rock[k % 3], x, ground(b, x, z) + s * 0.2, z, s, s * 1.5, s * 0.8, { yaw: a, seed: k + seed,
        fine: false });
  }
  turf(b, 0.5, 0.2, 0.7, 1.1, 0.5);
}
export function cairn(b, { high = 7 } = {}) {
  let y = -0.15;
  for (let k = 0; k < high; k++) {
    const w = 1.7 * 0.83 ** k,
      h = w * (0.4 + 0.12 * sin(k * 3));
    b.rock(0.08 * sin(k * 5), y + h * 0.5, 0.08 * cos(k * 3), w, h * 1.1, w * 0.86, k * 2, dye(b, 'rock',
        1.5 + (k % 3) * 0.5,
      k), true);
    y += h * 0.86;
  }
  pole(b, [[0, y - 0.2, 0, 0.05], [0.06, y + 1.7, 0, 0.035]], dye(b, 'weathered', 1.6));
  for (const [k, family] of ['cloth', 'gold', 'roof'].entries())
    b.sheet((u, v) => [0.06 + 1.1 * u * (1 - 0.1 * k), y + 1.6 - 0.34 * k - 0.24 * v - 0.12 * sin(u * 5 + k),
      0.24 * sin(u * 4 + k)], dye(b, family, 2.1), plain, { sub: [6, 1], both: true });
}
// The lady of the ways: a cloak in deep folds, a hood, and a lamp held out over the road.
export function lady(b) {
  const pale = dye(b, 'stone', 2.6),
    shade = dye(b, 'stone', 1.9),
    gold = dye(b, 'gold', 2.4),
    y0 = steps(b, [[2.6, 0.3], [2, 0.3], [1.4, 0.7]]),
    robe = [[0, 0.95], [0.5, 0.78], [1.5, 0.55], [2.2, 0.44], [2.7, 0.5], [3.02, 0.4], [3.16, 0.2]];
  b.at(0, y0, 0, 0, () => {
    const at = (y, a, out = 0) => {
      const r = radiusAt(robe, y) * (1 + 0.13 * sin(7 * a) * (1 - y / 4)) + out;
      return [r * sin(a), y, r * 0.84 * cos(a)];
    };
    b.sheet((u, v) => at(mix(0, 3.16, v), u * tau), pale, surface.rock, { across: 4, rise: 3, sub: [7, 2],
      tone: (u, v) => 0.62 + 0.42 * v + 0.14 * sin(7 * u * tau) });
    // Hood and face.
    b.sweep([[0, 3, -0.06, 0.26], [0, 3.35, -0.05, 0.37], [0, 3.72, -0.02, 0.33], [0, 3.98, -0.16, 0.08]],
        pale,
      { tile: surface.rock, sides: 9 });
    lump(b, shade, 0, 3.42, 0.21, 0.42, 0.52, 0.3, { tile: plain, sides: 8, rows: 6, tone: () => 1.15 });
    b.sweep([[-0.3, 3.16, 0.2, 0.08], [-0.33, 3.5, 0.2, 0.09], [0, 3.82, 0.22, 0.1], [0.33, 3.5, 0.2, 0.09],
      [0.3, 3.16, 0.2, 0.08]], pale, { tile: surface.rock, sides: 5 });
    // One arm holds the cloak together, the other the lamp.
    b.sweep([[-0.42, 2.72, 0, 0.2], [-0.56, 2.2, 0.26, 0.19], [-0.1, 2.12, 0.52, 0.13]], pale,
        { tile: surface.rock,
      sides: 7 });
    b.sweep([[0.4, 2.76, 0, 0.21], [0.72, 2.5, 0.4, 0.24], [0.86, 2.74, 0.92, 0.12]], pale,
        { tile: surface.rock,
      sides: 7 });
    b.sheet((u, v) => [mix(0.62, 0.9, u), mix(2.66, 1.7 + 0.4 * u, v), mix(0.3, 0.86, u) + 0.05 * sin(v *
        6)], shade,
      surface.rock, { sub: [3, 3], both: true });
    b.at(0.88, 2.82, 1.02, 0.3, () => lantern(b, { size: 1.2 }));
    // A crown of stars.
    for (let k = -2; k <= 2; k++) knob(b, gold, 0.3 * sin(k * 0.62), 3.9 + 0.1 * cos(k * 0.62), 0.3 * cos(k *
        0.62) - 0.05,
      0.16, plain);
    b.sweep([0, 1, 2, 3, 4, 5, 6].map((k) => [...at(0.16, (k / 6 - 0.5) * 2.6, 0.04), 0.05]), gold,
        { tile: plain });
    turf(b, -0.24, 3.98, -0.14, 0.4, 0.16);
  });
  turf(b, -0.7, y0 - 0.62, 0.6, 0.9, 0.22);
}

// ——— What is left of greater days ———
// The gate of a hall that is gone: two piers, the bow between them, and a stretch of wall with half a window.
export function brokenGate(b, { half = 1.7, high = 3.4 } = {}) {
  const wall = dye(b, 'stone', 1.9),
    pale = dye(b, 'stone', 2.5),
    gold = dye(b, 'gold', 2);
  arch(b, pale, half, high, { thick: 0.75, deep: 1.05, count: 11, key: gold });
  for (const s of [-1, 1]) {
    block(b, wall, s * (half + 0.55), -0.5, 0, 1.6, 0.9, 1.6, { tile: surface.wall, cell: 1.2 });
    block(b, pale, s * (half + 0.55), high - 0.1, 0, 1.35, 0.3, 1.35, { tile: surface.wall, cell: 1.4 });
  }
  // The wall beside it sinks in steps towards its end.
  const tops = [5.6, 4.7, 4.9, 3.2, 2.1, 1.1];
  tops.forEach((top, k) => {
    const x = half + 1.45 + k * 0.82;
    b.box(k % 2 ? wall : dye(b, 'stone', 2.1), x, -0.5, 0, 0.84, top + 0.5, 0.86, { tile: surface.wall,
        cell: 1.1,
      top: [0.84, 0.8], slant: [0.25 * sin(k * 4), 0] });
    if (k > 1) turf(b, x, top, 0, 0.8, 0.28);
  });
  b.at(half + 1.9, 1.5, 0.45, 0, () => b.sheet((u, v) => {
    const x = (u - 0.5) * 0.9;
    return [x, v * (1.1 + sqrt(max(0, 0.2 - x * x))), 0];
  }, dye(b, 'stone', 0.3), plain, { sub: [6, 1], tone: () => 0.6 }));
  // Over the bow a gable that has kept its point, with a round eye in it.
  b.sheet((u, v) => {
    const x = mix(-half - 0.7, half + 0.7, u),
      low = high + sqrt(max(0, (half + 0.7) ** 2 - x * x)) * 0.96,
      ridge = max(low, high + 3.5 - abs(x) * 1.35 - 0.3 * abs(sin(x * 6)));
    return [x, mix(low, ridge, v), 0.42];
  }, wall, surface.wall, { across: 3, sub: [5, 2] });
  b.sheet((u, v) => {
    const x = mix(half + 0.7, -half - 0.7, u),
      low = high + sqrt(max(0, (half + 0.7) ** 2 - x * x)) * 0.96,
      ridge = max(low, high + 3.5 - abs(x) * 1.35 - 0.3 * abs(sin(x * 6)));
    return [x, mix(low, ridge, v), -0.42];
  }, wall, surface.wall, { across: 3, sub: [5, 2], tone: () => 0.8 });
  b.at(0, high + 2.75, 0.45, 0, () => b.sheet((u, v) => [0.26 * v * sin(u * tau), 0.26 * v * cos(u * tau),
      0.02], gold,
    surface.gold, { sub: [8, 1], flip: true }));
  ivy(b, (u, v) => [mix(-half - 1.4, -half + 0.1, u), mix(0, high + 1.6, v * (0.6 + 0.4 * sin(u * 8) ** 2)),
      0.62], 130);
  ivy(b, (u, v) => [mix(half + 0.4, half + 5, u), mix(0.1, 4.6 - 3.6 * u, v), 0.5], 110);
}
// A watch tower that has lost its upper half, and a young tree that has moved in.
export function stumpTower(b, { high = 7.4, r = 2.5 } = {}) {
  const wall = [1.7, 2.1, 2.4].map((s, k) => dye(b, 'stone', s, k)),
    pale = dye(b, 'stone', 2.7),
    top = (a) => high * (0.62 + 0.26 * cos(a - 2.6) + 0.1 * sin(a * 3) + 0.04 * sin(a * 9)),
    rows = 6;
  for (let k = 0; k < rows; k++)
    b.sheet((u, v) => {
      const a = u * tau,
        // Level courses, cut off where the wall broke.
        y = min(top(a), mix(-0.6, high, (k + v) / rows)),
        w = r * (1.12 - 0.12 * smooth(y, 0, 2.4));
      return [w * sin(a), y, w * cos(a)];
    }, wall[k % 3], surface.wall, { across: 9, sub: [3, 1], tone: (u, v) => 0.7 + 0.36 * smooth((k +
        v) / rows, 0, 0.6) });
  b.sheet((u, v) => {
    const a = u * tau;
    return [mix(r, r - 0.6, v) * sin(a), top(a) + 0.05, mix(r, r - 0.6, v) * cos(a)];
  }, pale, surface.wall, { across: 9, sub: [3, 1] });
  b.sheet((u, v) => {
    const a = u * tau;
    return [(r - 0.6) * sin(a), mix(top(a) + 0.05, 0.4, v), (r - 0.6) * cos(a)];
  }, wall[0], surface.wall, { across: 6, rise: 2, sub: [3, 1], tone: (u, v) => 0.62 - 0.4 * v });
  ring(b, flat, dye(b, 'moss', 1.4), 2.4, 0, r - 0.5, { tile: surface.moss, sides: 14 });
  // The door stands open, and it is dark behind it.
  b.at(0, -0.1, r + 0.02, 0, () => {
    arch(b, pale, 0.62, 1.5, { thick: 0.36, deep: 0.55, count: 7, key: dye(b, 'gold', 2) });
    b.sheet((u, v) => {
      const x = (u - 0.5) * 1.24;
      return [x, v * (1.5 + sqrt(max(0, 0.385 - x * x))), 0.06];
    }, dye(b, 'stone', 0.2), plain, { sub: [6, 1], tone: () => 0.4 });
  });
  for (const [a, y] of [[-1, 2.6], [2.2, 4], [0.9, 3.1]]) b.at(r * 1.01 * sin(a), y, r * 1.01 * cos(a), a,
      () => {
    b.sheet((u, v) => [(u - 0.5) * 0.3, v * 1.1, 0.03], dye(b, 'stone', 0.3), plain, { tone: () => 0.5 });
    b.box(pale, 0, -0.16, 0.06, 0.62, 0.16, 0.2, { tile: surface.wall });
  });
  ivy(b, (u, v) => {
    const a = mix(1, 3.4, u);
    return [(r + 0.12) * sin(a), mix(0, top(a), v * (0.5 + 0.5 * sin(u * 11) ** 2)), (r + 0.12) * cos(a)];
  }, 220, 0.46);
  for (let k = 0; k < 6; k++) {
    const a = 1.9 + k * 0.42,
      d = r + 1 + 1.1 * sin(k * 3) ** 2,
      s = 0.7 + 0.6 * sin(k * 5) ** 2,
      [x, z] = [d * sin(a), d * cos(a)];
    crag(b, wall[k % 3], x, ground(b, x, z) + s * 0.2, z, s * 1.3, s, s, { yaw: k, seed: k, fine: false });
  }
}
// Pillars of a floor under the open sky: [x, z, height, what lies on it].
export function pillars(b, { list = [[-2.4, -1.6, 4.2, true], [0, -2.4, 4.6, true], [2.4, -1.6, 2.1], [-2.9,
    1, 1.2],
  [2.9, 1, 3.4]] } = {}) {
  const pale = dye(b, 'stone', 2.6),
    dark = dye(b, 'stone', 1.9);
  ring(b, (y, a, r) => {
    const p = [r * sin(a), 0, r * cos(a)];
    p[1] = ground(b, p[0], p[2]) + y;
    return p;
  }, dark, 0.07, 0, 3.7, { sides: 18, cell: 2 });
  for (const [k, [x, z, high, whole]] of list.entries()) {
    const y = ground(b, x, z);
    block(b, dark, x, y - 0.3, z, 1.15, 0.6, 1.15, { tile: surface.wall });
    b.drum(pale, x, z, [[y + 0.3, 0.48], [y + 0.42, 0.5], [y + 0.5, 0.4], [y + high * 0.6, 0.39], [y + high,
        0.34]],
      { tile: surface.rock, sides: 10, across: 5, tone: (u, v) => 0.8 + 0.2 * v + 0.12 * sin(u * tau * 5) });
    if (whole) {
      b.drum(pale, x, z, [[y + high, 0.35], [y + high + 0.2, 0.58], [y + high + 0.3, 0.6]],
          { tile: surface.rock,
        sides: 10, across: 5 });
      block(b, pale, x, y + high + 0.28, z, 1.2, 0.24, 1.2, { tile: surface.wall });
      b.drum(dye(b, 'gold', 2), x, z, [[y + high - 0.12, 0.37], [y + high, 0.37]], { tile: surface.gold,
          sides: 10 });
    } else turf(b, x, y + high, z, 0.7, 0.24);
    if (k === 0) ivy(b, (u, v) => [x + 0.46 * sin(u * tau), y + v * high * 0.8, z + 0.46 * cos(u * tau)], 60,
        0.36);
  }
  const [[ax, az, ah], [cx, cz, ch]] = list;
  if (list[0][3] && list[1][3]) {
    const y = (ground(b, ax, az) + ah + ground(b, cx, cz) + ch) / 2 + 0.7;
    b.sweep([[ax - 0.4, y - 0.2, az, 0.34], [cx + 0.4, y + 0.2, cz, 0.34]], pale, { tile: surface.wall,
        hint: [0, 1, 0] });
  }
  // One drum has rolled away.
  b.sweep([[1.2, ground(b, 1.2, 2.6) + 0.3, 2.6, 0.38], [2.3, ground(b, 2.3, 3.3) + 0.3, 3.3, 0.38]], pale,
    { tile: surface.rock, sides: 9 });
}
// A beast that was larger than a wagon lay down here long ago.
export function beastBones(b, { glowing = false } = {}) {
  const bone = [1.7, 2.3, 2.8].map((s) => dye(b, 'bone', s)),
    dark = dye(b, 'soot', 0.6);
  b.at(-1.4, ground(b, -1.4, 1.7), 1.7, 0.5, () => {
    b.sweep([[0, 1.1, -1.5, 0.75], [0, 1.25, -0.6, 0.98], [0, 1.05, 0.5, 0.72], [0, 0.72, 1.7, 0.5], [0, 0.6,
        2.2, 0.3]],
      bone[1], { tile: surface.rock, sides: 9, squash: 0.86 });
    for (const s of [-1, 1]) {
      lump(b, dark, s * 0.66, 1.32, 0.05, 0.4, 0.46, 0.6, { sides: 7, tone: () => 0.6 });
      if (glowing) knob(b, dye(b, 'flame', 2), s * 0.74, 1.3, 0.12, 0.22, glow);
      lump(b, dark, s * 0.2, 0.92, 2.1, 0.16, 0.2, 0.3, { sides: 6, tone: () => 0.6 });
      b.sweep([[s * 0.7, 1.7, -0.9, 0.3], [s * 1.5, 2.1, -1.2, 0.24], [s * 2, 2.9, -0.8, 0.16], [s * 1.9,
          3.5, -0.1, 0.02]],
        bone[0], { tile: surface.bark, sides: 7 });
      for (let k = 0; k < 4; k++) b.drum(bone[2], s * (0.52 - 0.07 * k), 0.8 + k * 0.38,
        [[0.12, 0.01], [0.6, 0.1]], { tile: plain, sides: 5, across: 1 });
    }
  });
  for (let k = 0; k < 5; k++) {
    const z = -0.4 - k * 1.05,
      wide = 1.7 - 0.2 * abs(k - 1.5),
      high = 3 - 0.36 * k,
      x = 0.8 + 0.12 * k * k,
      y = ground(b, x, z);
    lump(b, bone[k % 2], x, y + high + 0.1, z, 0.55, 0.55, 0.8, { sides: 6 });
    for (const s of [-1, 1]) if (k !== 3 || s > 0)
      b.sweep([[x, y + high, z, 0.17], [x + s * wide * 0.9, y + high * 0.86, z - 0.1, 0.16],
        [x + s * wide * 1.1, y + high * 0.42, z - 0.24, 0.13], [x + s * wide * 0.8, y - 0.2, z - 0.3, 0.07]],
            bone[(k + 1) % 3],
        { tile: surface.rock, sides: 6 });
  }
}
// The frame of a ship that will not sail again, with her lady still at the bow.
export function wreck(b) {
  const wood = [1, 1.5, 2].map((s) => dye(b, 'weathered', s)),
    at = (t, a) => {
      // t from stern to bow, a from the keel up.
      const w = 1.75 * sin(PI * min(1, 0.16 + t * 0.92)) ** 0.6,
        x = mix(-4.4, 4.4, t);
      return [x, 0.15 + 2.5 * a ** 1.6 + 1.5 * smooth(t, 0.7, 1) * (0.4 + 0.6 * a), w * sin(a * PI * 0.5)];
    };
  b.at(0, ground(b, 0, 0) - 0.35, 0, 0, () => {
    b.sweep([0, 0.25, 0.5, 0.75, 0.94, 1.04].map((t) => [...at(min(1, t), 0.02), 0.2]).concat([[4.9, 4.2, 0,
        0.16]]), wood[0],
      { tile: surface.wood });
    for (let k = 0; k < 8; k++) for (const s of [-1, 1]) {
      const t = 0.06 + k * 0.12,
        until = [1, 0.8, 1, 0.55, 1, 0.9, 0.7, 1][(k + (s > 0 ? 3 : 0)) % 8];
      b.sweep([0, 0.3, 0.6, 1].map((a) => {
        const p = at(t, a * until);
        return [p[0], p[1], s * p[2], 0.13 - 0.05 * a];
      }), wood[k % 3], { tile: surface.wood });
    }
    for (const [s, a, t0, t1] of [[1, 0.35, 0.05, 0.9], [1, 0.52, 0.1, 0.62], [1, 0.7, 0.3, 0.96], [-1, 0.4,
        0.05, 0.95],
      [-1, 0.6, 0.35, 0.94], [-1, 0.8, 0.5, 0.96]])
      b.sheet((u, v) => {
        const p = at(mix(t0, t1, u), a + (v - 0.5) * 0.15);
        return [p[0], p[1], s * (p[2] + 0.1)];
      }, wood[(t0 * 20) % 3 | 0], surface.wood, { across: 3, sub: [3, 1], both: true });
    b.sweep([[-0.8, 0.2, 0, 0.2], [-1.3, 3.4, 0.2, 0.15], [-1.9, 5.6, 0.5, 0.1]], wood[1],
        { tile: surface.wood, sides: 6 });
    b.sweep([[-2.5, 4.5, -1.1, 0.07], [-1.7, 4.7, 0.3, 0.08], [-0.8, 4.4, 1.7, 0.06]], wood[1],
        { tile: surface.wood });
    b.sheet((u, v) => [mix(-2.4, -0.9, u), mix(4.5, 2.6 + 0.8 * sin(u * 7) ** 2, v), mix(-1, 1.5, u) + 0.3 *
        sin(v * 3)],
      dye(b, 'linen', 1.9), surface.fabric, { sub: [7, 3], both: true });
    b.at(4.75, 3.6, 0, PI / 2, () => {
      const gold = dye(b, 'gold', 2.3);
      b.sweep([[0, -0.9, -0.1, 0.1], [0, -0.2, 0.15, 0.24], [0, 0.35, 0.35, 0.2], [0, 0.6, 0.42, 0.1]], gold,
        { tile: surface.gold, sides: 7 });
      lump(b, gold, 0, 0.82, 0.5, 0.34, 0.42, 0.36, { sides: 7 });
      for (const s of [-1, 1]) b.sweep([[s * 0.2, 0.4, 0.3, 0.1], [s * 0.7, 0.5, -0.1, 0.12], [s * 1.1, 0.9,
          -0.7, 0.02]], gold,
        { tile: surface.gold });
    });
    b.at(-0.9, 3.6, 0.4, 0, () => lantern(b, { size: 1.1 }));
  });
}

// ——— Water, bells and light ———
export function well(b) {
  const pale = dye(b, 'stone', 2.4),
    wood = dye(b, 'wood', 1.8),
    roof = dye(b, 'roof', 2.1),
    gold = dye(b, 'gold', 2.2);
  turned(b, flat, dye(b, 'stone', 2), [[-0.5, 1.28], [0.1, 1.2], [0.86, 1.1]], { cell: 1.1, sides: 18 });
  hoop(b, pale, 0.92, 0.78, 1.26, 0.2, { tile: surface.wall, sides: 18 });
  b.sheet((u, v) => [0.8 * v * sin(u * tau), 0.42, 0.8 * v * cos(u * tau)], dye(b, 'water', 1.6), plain,
    { sub: [14, 1], tone: (u, v) => 1.15 - 0.6 * v });
  for (const s of [-1, 1]) {
    pole(b, [[s * 1.06, 0.2, 0, 0.11], [s * 1.1, 2.9, 0, 0.09]], wood);
    b.sweep([[s * 1.08, 2.1, 0, 0.06], [s * 0.9, 2.6, 0, 0.06], [s * 0.5, 2.86, 0, 0.05]], wood,
        { tile: surface.wood });
  }
  pole(b, [[-1.3, 2.02, 0, 0.09], [1.3, 2.02, 0, 0.09]], dye(b, 'pale', 1.6));
  b.sweep([[1.3, 2.02, 0, 0.04], [1.5, 2.02, 0, 0.04], [1.5, 1.72, 0, 0.04], [1.72, 1.72, 0, 0.04]], dye(b,
      'iron', 1.8),
    { tile: plain });
  bar(b, [0.1, 2, 0.05], [0.1, 1.35, 0.05], 0.05, dye(b, 'rope', 2), plain);
  b.drum(dye(b, 'pale', 2), 0.1, 0.05, [[1, 0.17], [1.34, 0.23]], { tile: surface.wood, sides: 9 });
  // The roof turns up at its corners and wears a gilded ball.
  for (const s of [-1, 1]) {
    b.shingles((u, v) => [s * 1.62 * (1 - v), 2.68 + 1.15 * v ** 1.2 + 0.22 * (1 - v) ** 3 + 0.12 * (2 *
        u - 1) ** 2,
      (u - 0.5) * 2.5 * -s], roof, { cols: 9, rows: 6, thick: 0.1, tile: surface.wood, moss: dye(b, 'moss',
          1.8),
      mossy: 0.15, open: dye(b, 'pale', 2.6) });
  }
  b.sweep([[0, 4.1, 1.36, 0.05], [0, 3.92, 1, 0.08], [0, 3.86, 0, 0.09], [0, 3.92, -1, 0.08], [0, 4.1, -1.36,
      0.05]], gold,
    { tile: surface.gold });
  knob(b, gold, 0, 4.12, 0, 0.36);
  b.at(-0.7, 2.62, 0.5, 0, () => lantern(b, { size: 0.8 }));
  turf(b, 1.1, 0.3, 0.8, 0.7, 0.4);
}
// Water that runs from the mouth of a stone lion into a basin.
export function spring(b) {
  const pale = dye(b, 'stone', 2.4),
    dark = dye(b, 'stone', 1.8),
    water = dye(b, 'water', 2.6);
  b.at(0, 0, -0.7, 0, () => {
    tablet(b, (v) => 1.5 - 0.2 * v - 1.15 * smooth(v, 0.62, 1) ** 1.6, 3.1, 0.7, pale, { tile: surface.wall,
        rows: 10,
      edge: 0.12 });
    b.at(0, 1.45, 0.4, 0, () => {
      for (let k = 0; k < 9; k++) {
        const a = (k / 9) * tau;
        lump(b, dye(b, 'gold', 1.7 + (k % 2) * 0.5), 0.42 * sin(a), 0.42 * cos(a), 0, 0.36, 0.36, 0.26,
            { sides: 6,
          rows: 3 });
      }
      lump(b, dye(b, 'gold', 2.3), 0, 0, 0.12, 0.66, 0.7, 0.5, { sides: 9, rows: 5, tile: surface.gold });
      lump(b, dye(b, 'gold', 2.6), 0, -0.08, 0.36, 0.32, 0.26, 0.3, { sides: 7 });
      for (const s of [-1, 1]) knob(b, dye(b, 'soot', 0.6), s * 0.16, 0.12, 0.34, 0.1, plain);
    });
    b.sheet((u, v) => [(u - 0.5) * (0.16 + 0.1 * v), 1.3 - 0.9 * v ** 1.7, 0.78 + 0.5 * v ** 0.6], water,
        frozen,
      { sub: [2, 6], both: true, tone: () => 1.25 });
  });
  turned(b, flat, dark, [[-0.4, 1.75], [0.36, 1.7], [0.56, 1.78]], { cell: 1.2, sides: 20 });
  hoop(b, pale, 0.6, 1.46, 1.86, 0.14, { tile: surface.wall, sides: 20 });
  b.sheet((u, v) => [1.48 * v * sin(u * tau), 0.5, 1.48 * v * cos(u * tau)], water, frozen, { sub: [18, 2],
    tone: (u, v) => 1.2 - 0.4 * v });
  for (const s of [-1, 1]) b.at(s * 1.9, 0, -0.5, 0, () => {
    block(b, dark, 0, -0.3, 0, 0.7, 1.3, 0.7, { tile: surface.wall });
    b.at(0, 2.05, 0, 0, () => lantern(b, { size: 1 }));
  });
  ivy(b, (u, v) => [mix(-1.4, -0.4, u), mix(0.4, 2.7, v), -0.28], 60, 0.34);
}
export function bellFrame(b) {
  const wood = dye(b, 'wood', 1.7),
    gold = dye(b, 'gold', 2.2);
  for (const s of [-1, 1]) {
    pole(b, [[s * 1.5, -0.3, 0, 0.17], [s * 1.3, 3.5, 0, 0.14]], wood);
    b.sweep([[s * 2.1, -0.2, 0.5, 0.1], [s * 1.35, 2.4, 0, 0.09]], wood, { tile: surface.wood });
    block(b, dye(b, 'stone', 2), s * 1.5, -0.35, 0, 0.8, 0.6, 0.8, { tile: surface.rock });
  }
  b.sweep([[-2.3, 3.75, 0, 0.12], [-1.3, 3.5, 0, 0.17], [1.3, 3.5, 0, 0.17], [2.3, 3.75, 0, 0.12]], wood,
    { tile: surface.wood });
  b.sweep([[-1.7, 2.95, 0, 0.1], [1.7, 2.95, 0, 0.1]], wood, { tile: surface.wood });
  b.drum(gold, 0, 0, [[1.3, 0.82], [1.36, 0.86], [1.5, 0.74], [2.1, 0.56], [2.5, 0.46], [2.68, 0.2], [2.72,
      0.02]],
    { tile: surface.gold, sides: 14, across: 7 });
  for (const y of [1.62, 2.34]) b.drum(dye(b, 'brass', 1.4), 0, 0, [[y - 0.05, y < 2 ? 0.74 : 0.53], [y +
      0.05, y < 2 ? 0.72
    : 0.52]], { tile: plain, sides: 14 });
  bar(b, [0, 2.7, 0], [0, 3, 0], 0.16, dye(b, 'iron', 1.8), plain);
  b.sweep([[0.9, 3.3, 0.5, 0.05], [0.6, 1.6, 0.9, 0.05]], dye(b, 'rope', 2), { tile: plain });
  b.sweep([[0.35, 1.5, 1.15, 0.12], [0.95, 1.72, 0.7, 0.12]], dye(b, 'pale', 2), { tile: surface.wood,
      sides: 6 });
  for (const s of [-1, 1]) b.shingles((u, v) => [mix(-2, 2, s > 0 ? u : 1 - u), 3.66 + 0.6 * v + 0.14 *
      (1 - v) ** 3,
    s * 0.95 * (1 - v)], dye(b, 'roof', 2.1), { cols: 11, rows: 4, thick: 0.09, tile: surface.wood,
      open: dye(b, 'pale', 2.6) });
  b.sweep([[-2.3, 4.5, 0, 0.05], [-1.9, 4.32, 0, 0.08], [1.9, 4.32, 0, 0.08], [2.3, 4.5, 0, 0.05]], gold,
    { tile: surface.gold });
}
// Fire in an iron basket on a stone foot: a light that is seen from the next hill.
export function beacon(b, { high = 3.6 } = {}) {
  const iron = dye(b, 'iron', 1.8),
    y = steps(b, [[2.6, 0.35], [1.9, 0.35], [1.2, 0.5]]);
  b.drum(dye(b, 'stone', 2.4), 0, 0, [[y, 0.42], [y + 0.2, 0.3], [high - 0.5, 0.24], [high - 0.3, 0.42]],
    { tile: surface.rock, sides: 8, across: 4 });
  b.drum(dye(b, 'gold', 2), 0, 0, [[high - 0.36, 0.44], [high - 0.22, 0.46]], { tile: surface.gold,
      sides: 8 });
  b.drum(iron, 0, 0, [[high - 0.3, 0.3], [high, 0.55]], { tile: plain, sides: 9 });
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * tau;
    b.sweep([[0.52 * sin(a), high - 0.05, 0.52 * cos(a), 0.035], [0.8 * sin(a), high + 0.5, 0.8 * cos(a),
        0.035],
      [0.72 * sin(a), high + 0.85, 0.72 * cos(a), 0.035], [0.9 * sin(a), high + 1.05, 0.9 * cos(a), 0.012]],
          iron,
      { tile: plain });
  }
  hoopAt(b, iron, high + 0.5, 0.8);
  for (const [x, z, q] of [[-0.2, 0, 0.6], [0.2, 0.1, -0.5], [0, -0.2, 1.7]])
    b.sweep([[x - 0.4 * cos(q), high + 0.1, z - 0.4 * sin(q), 0.1], [x + 0.4 * cos(q), high + 0.42, z + 0.4 *
        sin(q), 0.09]],
      dye(b, 'bark', 1), { tile: surface.bark });
  b.fire(0, high + 0.25, 0, 1.5);
  b.light(0, high + 1, 0);
}
const hoopAt = (b, color, y, r) => b.sweep(Array.from({ length: 13 }, (_, k) => [r * sin((k / 12) * tau), y,
  r * cos((k / 12) * tau), 0.04]), color, { tile: plain });
// A small bare tree full of lamps. Whoever goes home late hangs up his own.
export function lampTree(b, { count = 9 } = {}) {
  const bark = dye(b, 'bark', 1.7);
  b.sweep([[0, -0.4, 0, 0.42], [0.12, 0.7, 0.05, 0.3], [-0.12, 1.9, 0.1, 0.25], [0.1, 2.9, 0, 0.2]], bark,
    { tile: surface.bark, sides: 8 });
  for (let k = 0; k < 5; k++) {
    const a = k * 1.4;
    b.sweep([[0.3 * sin(a), 0.2, 0.3 * cos(a), 0.16], [0.9 * sin(a), ground(b, 0.9 * sin(a), 0.9 *
        cos(a)) - 0.1, 0.9 * cos(a),
      0.05]], bark, { tile: surface.bark, sides: 5 });
  }
  for (let k = 0; k < count; k++) {
    const a = k * 2.4,
      r = 1.5 + 0.9 * sin(k * 2.1) ** 2,
      y = 3.5 + 1.5 * sin(k * 1.3) ** 2,
      [x, z] = [r * sin(a), r * cos(a)];
    b.sweep([[0.05, 2.3 + 0.1 * k, 0.05, 0.13], [x * 0.45, y - 0.3, z * 0.45, 0.1], [x * 0.8, y + 0.35, z *
        0.8, 0.07],
      [x, y, z, 0.03]], bark, { tile: surface.bark, sides: 5 });
    b.at(x, y, z, a, () => {
      bar(b, [0, 0.03, 0], [0, -0.5, 0], 0.03, dye(b, 'iron', 1.6), plain);
      b.at(0, -0.48, 0, 0, () => lantern(b, { size: 0.72 + 0.2 * (k % 3 === 0) }));
    });
  }
}
// Lamps on a cord between poles: [x, z] to [x, z].
export function lampLine(b, { from, to, high = 2.9, count = 6 }) {
  const y0 = ground(b, ...from) + high,
    y1 = ground(b, ...to) + high,
    at = (t) => [mix(from[0], to[0], t), mix(y0, y1, t) - 0.7 * sin(PI * t), mix(from[1], to[1], t)];
  for (const [[x, z], y] of [[from, y0], [to, y1]]) {
    pole(b, [[x, y - high - 0.4, z, 0.1], [x + 0.05, y + 0.12, z, 0.07]], dye(b, 'wood', 1.8));
    knob(b, dye(b, 'gold', 2.1), x + 0.05, y + 0.2, z, 0.2);
  }
  b.sweep(Array.from({ length: 9 }, (_, k) => [...at(k / 8), 0.025]), dye(b, 'rope', 2), { tile: plain });
  for (let k = 0; k < count; k++) {
    const [x, y, z] = at((k + 0.5) / count),
      paper = dye(b, k % 3 === 1 ? 'accent' : 'lamp', 2.4);
    b.drum(paper, x, z, [[y - 0.56, 0.1], [y - 0.42, 0.21], [y - 0.24, 0.24], [y - 0.08, 0.12]],
        { tile: glow, sides: 8,
      across: 2, tone: (u, v) => 0.7 + 0.4 * sin(PI * v) });
    if (k % 2) b.light(x, y - 0.3, z, paper);
  }
}
