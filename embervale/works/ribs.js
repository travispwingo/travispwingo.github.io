// The Worm's Rest: the bones of a beast that lay down here when the mountain burned. Its ribs stand over the
// road like the beams of a hall, wind has polished them, and in the hollows of its skull a glow has never
// quite gone out.
import { shade } from '../palette.js';
import { abs, cos, crag, glow, ground, lump, min, mix, plain, sin, smooth, surface, tau } from './kit.js';

// The backbone from the tail to the neck, along x: [x, height, z, thickness of a joint].
const back = [[-74, -2, 14, 0.8], [-66, 7, 9, 1.4], [-55, 19, 4, 2.2], [-41, 34, 0, 3], [-25, 47, -2, 3.7],
  [-8, 55, -2, 4.1], [9, 57, 0, 4.1], [24, 52, 3, 3.6], [36, 42, 7, 3], [45, 30, 12, 2.7], [52, 20, 18, 2.5]];
function spine(t) {
  const f = min(back.length - 1.0001, t * (back.length - 1)),
    i = Math.floor(f),
    s = f - i,
    p = (k) => back[Math.max(0, min(back.length - 1, k))];
  return [0, 1, 2, 3].map((k) => {
    const [a, b, c, d] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]];
    return b + 0.5 * s * (c - a + s * (2 * a - 5 * b + 4 * c - d + s * (3 * (b - c) + d - a)));
  });
}
// The ribs: how far along the back, how wide they stand at the ground, and what is left of them.
const pairs = [[0.3, 9, 1, 1], [0.375, 14, 1, 1], [0.45, 19, 1, 0.55], [0.525, 22, 1, 1], [0.6, 23.5, 1, 1],
  [0.67, 22, 0.42, 1], [0.735, 18, 1, 1], [0.795, 13, 1, 0.7]];

export function* ribs(b, fine = true) {
  const land = b.land ?? 'ash',
    bone = [1.1, 1.8, 2.4, 2.8].map((s) => shade('made', 'bone', s)),
    dark = shade(land, 'rock', 1.6),
    ember = shade('made', 'flame', 1.3),
    hot = shade('made', 'flame', 2.2);
  // Every joint of the back: a drum with a wing on either side and a thorn on top.
  const joints = fine ? 40 : 12;
  for (let i = 0; i < joints; i++) {
    const t = (i + 0.5) / joints,
      [x, y, z, r] = spine(t),
      [p, q] = [spine(Math.max(0, t - 0.01)), spine(min(1, t + 0.01))],
      d = [0, 1, 2].map((k) => q[k] - p[k]),
      l = Math.hypot(...d),
      n = d.map((v) => v / l),
      long = (150 / joints) * 0.47;
    b.sweep((fine ? [-1, -0.55, 0.55, 1] : [-1, 0, 1]).map((s) => [x + n[0] * long * s, y + n[1] * long * s,
        z + n[2] * long * s,
      r * (abs(s) > 0.9 ? 1.18 : 0.8)]), bone[1 + (i % 2)], { tile: surface.rock, sides: fine ? 7 : 4 });
    // The thorns are longest over the shoulders.
    const high = r * (1.6 + 5 * smooth(t, 0.2, 0.62) * smooth(t, 1.05, 0.72)),
      up = [-n[1], n[0]];
    b.sweep([[x + up[0] * r * 0.6, y + up[1] * r * 0.6, z, r * 0.52],
      [x + up[0] * high * 0.6 - high * 0.12, y + up[1] * high * 0.6, z + 0.4 * sin(i), r * 0.32],
      [x + up[0] * high - high * 0.42, y + up[1] * high, z + 0.6 * sin(i), 0.06]], bone[2],
      { tile: surface.rock, sides: fine ? 5 : 3, squash: 0.55 });
    if (i % 14 === 13) yield;
  }
  yield;
  for (const [i, [t, wide, left, right]] of pairs.entries()) {
    const [x, y, z, r] = spine(t);
    for (const [s, whole] of [[-1, left], [1, right]]) {
      const lean = -4 - 3 * sin(i * 2),
        // Out from the back, down in a great bow, and in again where they bite the earth.
        bow = [[0, 0.98, 0.06], [0.42, 1.0, 0.3], [0.86, 0.84, 0.75], [1.08, 0.56, 1], [1.04, 0.28, 0.94],
          [0.78, 0, 0.8]],
        foot = ground(b, x + lean, z + s * wide),
        path = bow.map(([o, h, back_], k) => [x + lean * back_, mix(foot - 3, y, h), z + s * o * wide * 1.02,
          mix(2.1, 1.25, k / 5) * (0.72 + 0.28 * (r / 4)) * (k === 5 ? 0.7 : 1)]).filter((_, k) => fine ||
              k !== 3),
        kept = whole === 1 ? path : path.slice(0, Math.round(2 + whole * 3));
      if (whole < 1) kept.push(kept.at(-1).map((v, k) => (k === 3 ? 0.15 : k === 1 ? v - 2.4 : v)));
      b.sweep(kept, bone[(i + (s > 0 ? 1 : 0)) % 3 + 1], { tile: surface.rock, sides: fine ? 8 : 3,
        squash: 0.72 });
      // The broken end lies where it fell.
      if (whole < 1 && fine) {
        const [a, c] = [x + 9, z + s * (wide + 8)];
        b.sweep([[a - 8, ground(b, a - 8, c) + 0.4, c - 2, 0.4], [a - 3, ground(b, a - 3, c) + 1, c, 1.3],
          [a + 6, ground(b, a + 6, c + 3) + 0.8, c + 3, 1.1], [a + 11, ground(b, a + 11, c + 1) - 0.6, c + 1,
              0.5]],
        bone[1], { tile: surface.rock, sides: 7 });
      }
    }
    if (i % 3 === 2) yield;
  }
  yield* skull(b, fine, bone, dark, ember, hot);
  if (!fine) return;
  yield;
  // Black rock has flowed round the feet and set, and its cracks still show where the heat is.
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      r = 14 + 26 * ((i * 0.37) % 1),
      [x, z] = [mix(-52, 40, (i * 0.618) % 1), (i % 2 ? 1 : -1) * r],
      s = 2 + 3.4 * sin(a) ** 2;
    crag(b, dark, x, ground(b, x, z) + s * 0.1, z, s * 2.1, s * 1.1, s * 1.6, { yaw: a, seed: i });
    if (i % 3 === 0) lump(b, ember, x + s * 0.5, ground(b, x, z) + 0.05, z + s * 0.6, s * 1.1, 0.3, s * 0.4,
      { tile: glow, sides: 7, rows: 3, yaw: a, tone: () => 0.75 });
  }
  // Somebody has hung lamps from the ribs, all the way through.
  for (const [t, drop] of [[0.33, 16], [0.45, 24], [0.56, 27], [0.68, 25], [0.78, 18]]) {
    const [x, y, z] = spine(t);
    b.sweep([[x, y - 3, z, 0.08], [x, y - drop, z, 0.08]], shade('made', 'rope', 1.6), { tile: plain,
        sides: 3 });
    b.drum(shade('made', 'lamp', 2.4), x, z, [[y - drop - 2.6, 0.3], [y - drop - 1.4, 0.95], [y - drop, 0.5]],
      { tile: glow, sides: 6, across: 1 });
    b.drum(shade('made', 'iron', 1.8), x, z, [[y - drop - 0.1, 1.1], [y - drop + 0.8, 0.1]], { tile: plain,
      sides: 6, across: 1 });
    b.light(x, y - drop - 1.4, z);
  }
}
function* skull(b, fine, bone, dark, ember, hot) {
  // It has laid its chin on the ground and looks to the road.
  b.at(57, ground(b, 57, 27) - 0.4, 27, 0.42, () => {
    // [z forward, half width, top, bottom]
    const plan = [[-9, 5, 15, 6], [-4, 9, 18.6, 4], [2, 9.8, 18, 4.4], [8, 7.6, 13.4, 5], [15, 5.6, 10.4, 5],
        [21, 5, 9.4, 4.4], [25, 2.6, 7.4, 4.6]],
      read = (t) => {
        const f = min(plan.length - 1.001, t * (plan.length - 1)),
          i = Math.floor(f);
        return [0, 1, 2, 3].map((k) => mix(plan[i][k], plan[i + 1][k], f - i));
      };
    b.sheet((u, v) => {
      const [z, w, top, low] = read(v),
        a = u * tau,
        c = cos(a);
      // Flat below, a ridge above, and a hollow at the cheeks.
      return [w * sin(a) * (1 - 0.16 * smooth(c, 0.2, -0.6)), c > 0 ? mix((top + low) / 2, top, c ** 0.8)
        : mix((top + low) / 2, low, -c), z];
    }, bone[2], surface.rock, { across: fine ? 6 : 3, rise: fine ? 4 : 2, sub: [fine ? 3 : 2, fine ? 2 : 1],
      flip: true, tone: (u, v) => mix(0.62, 1.08, smooth(cos(u * tau), -0.6, 0.7)) });
    b.sheet((u, v) => [5 * v * sin(u * tau), 10.5 + 4.6 * v * cos(u * tau), -9], dark, plain,
      { sub: [8, 1], tone: () => 0.4 });
    for (const s of [-1, 1]) {
      // The eye, under a brow like a roof.
      lump(b, dark, s * 7.4, 13.4, 4.8, 3.4, 4, 5.4, { sides: 8, tone: () => 0.35 });
      lump(b, ember, s * 8, 13.3, 5.4, 2.6, 2.3, 3, { tile: glow, sides: 6, rows: 4, tone: () => 0.95 });
      lump(b, hot, s * 8.7, 13.3, 5.9, 1.4, 1.2, 1.5, { tile: glow, sides: 5, rows: 3 });
      if (fine) b.light(s * 11, 13, 7);
      b.sweep([[s * 9.6, 15, -2, 1.4], [s * 9.4, 17, 4, 1.7], [s * 6.4, 15.2, 9.6, 1.2], [s * 4, 12, 14,
          0.4]],
        bone[3], { tile: surface.rock, sides: fine ? 7 : 4 });
      // Horns that sweep back over the neck, ringed by the years.
      b.sweep([[s * 6, 17, -3, 2.7], [s * 10.4, 22, -8, 2.3], [s * 14, 28, -15, 1.8], [s * 14.6, 35, -21,
          1.2],
        [s * 12, 41, -24, 0.12]], bone[0], { tile: surface.bark, sides: fine ? 8 : 4 });
      if (fine) b.sweep([[s * 9, 12, -4, 1.6], [s * 13.6, 13.6, -9, 1.2], [s * 17, 17, -12.6, 0.1]], bone[1],
        { tile: surface.bark, sides: 6 });
      lump(b, dark, s * 2, 8.8, 24, 1.3, 1.3, 1.8, { sides: 6, tone: () => 0.35 });
      // The lower jaw and its teeth.
      b.sweep([[s * 8.6, 8, -4, 2], [s * 8.4, 2.4, 2, 1.8], [s * 6.4, 0.6, 12, 1.5], [s * 3.6, 0.5, 22, 1.4],
        [0, 0.8, 25.4, 1.2]], bone[1], { tile: surface.rock, sides: fine ? 7 : 4 });
      const teeth = fine ? 9 : 2;
      for (let i = 0; i < teeth; i++) {
        const t = mix(0.52, 0.97, i / (teeth - 1)),
          [z, w, , low] = read(t),
          long = 2.6 + 2.4 * abs(sin(i * 2.2)) + (i === teeth - 2 ? 1.6 : 0);
        b.drum(bone[3], s * w * 0.86, z, [[low - long, 0.03], [low - long * 0.4, 0.42], [low + 0.6, 0.66]],
          { tile: plain, sides: fine ? 6 : 3, across: 1 });
        if (fine) b.drum(bone[3], s * (w * 0.8 + 0.3), z + 1.1, [[1.2, 0.6], [2 + long * 0.3, 0.36],
          [1.6 + long * 0.7, 0.03]], { tile: plain, sides: 5, across: 1 });
      }
    }
  });
}
export const ribsShape = {
  name: 'The Worm’s Rest', kind: 'ribs', high: 82, r: 44,
  solids: [[57, 27, 9, -1, 18], [63, 40, 6, -1, 10], ...pairs.flatMap(([t, wide, left, right]) => {
    const [x, , z] = spine(t);
    return [[-1, left], [1, right]].filter(([, w]) => w === 1).map(([s]) =>
      [x - 3.6, z + s * wide * 0.92, 2.2, -3, 14]);
  })],
  worn: [[0, 0, 4], [14, 2, 4], [28, 8, 3.4], [-16, 0, 3.4], [34, 30, 3]],
  look: [0, 40, 0],
};
