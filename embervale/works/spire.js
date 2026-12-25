// The Star that Stayed: a needle of violet crystal, ninety metres long, driven slantwise into the hills. The
// old people of this land built a hoop of silver round it to read its light, and pieces of the hoop still
// turn on their hooks. Smaller stars came down with it and stand about like a forest of glass.
import { shade } from '../palette.js';
import { bar, cos, crag, crystalline, glow, ground, knob, mix, plain, sin, smooth, splinter, surface,
    tau } from './kit.js';

const tip = [13, 90, -6],
  root = [-4, -8, 2];
const at = (t) => [0, 1, 2].map((k) => mix(root[k], tip[k], t));

export function* spire(b, fine = true) {
  const land = b.land ?? 'violet',
    dye = [0.7, 1.3, 1.9, 2.5].map((s) => shade(land, 'leaf', s)),
    clear = shade(land, 'lamp', 2.3),
    mint = shade(land, 'accent', 2.2),
    stone = [1.2, 1.8, 2.4].map((s) => shade(land, 'rock', s)),
    silver = shade('made', 'bone', 2.7),
    gold = shade('made', 'gold', 2);
  // The needle itself has seven sides, each a tone of its own: dark at the root, and clear as wine at the tip.
  const sides = 7,
    d = at(1).map((v, k) => v - root[k]),
    long = Math.hypot(...d),
    n = d.map((v) => v / long),
    i_ = [n[1], -n[0], 0].map((v) => v / Math.hypot(n[0], n[1])),
    j_ = [n[1] * i_[2] - n[2] * i_[1], n[2] * i_[0] - n[0] * i_[2], n[0] * i_[1] - n[1] * i_[0]],
    girth = [[0, 6.6], [0.16, 8.6], [0.34, 9.4], [0.6, 8], [0.8, 5.8], [1, 0.05]],
    around = (t, a, more = 0) => {
      let k = 0;
      while (k + 2 < girth.length && t > girth[k + 1][0]) k++;
      const r = mix(girth[k][1], girth[k + 1][1], (t - girth[k][0]) / (girth[k + 1][0] - girth[k][0])) + more,
        c = at(t);
      return [0, 1, 2].map((e) => c[e] + r * (i_[e] * cos(a) + j_[e] * sin(a)));
    };
  for (let s = 0; s < sides; s++) {
    const [a0, a1] = [(s / sides) * tau, ((s + 1) / sides) * tau + (s % 2 ? 0 : 0)],
      cut = 0.76 + 0.07 * sin(s * 2.6);
    for (const [t0, t1] of [[0, 0.34], [0.34, cut], [cut, 1]])
      b.sheet((u, v) => around(mix(t0, t1, v), mix(a0, a1, u)), dye[[1, 2, 0, 3, 1, 2, 3][s]], crystalline, {
        rise: fine ? 2 : 1, sub: [1, 2], crop: [s + 0.03, mix(0.1, 1, t0), s + 0.97, mix(0.1, 1, t1)],
        flip: true, tone: (u, v) => mix(0.62, 1.42, smooth(mix(t0, t1, v), 0.05, 0.95)),
      });
    // A vein of light runs up every second edge.
    if (s % 2 === 0) b.sweep([0.1, 0.34, 0.6, 0.8, 0.97].map((t) => [...around(t, a0, 0.05),
      0.34 * (1 - t * 0.7)]), clear, { tile: glow, sides: 3 });
  }
  yield;
  // Those that came down with it lean away from it in all directions, tall ones close by.
  const lesser = [[0.5, 14, 40, 4.6, 0.3], [1.35, 17, 27, 3.8, 0.5], [2.2, 13, 46, 4.8, 0.24], [2.9, 20, 22,
      3.4,
      0.6], [3.6, 15, 34, 4.2, 0.36], [4.3, 21, 19, 3.2, 0.62], [4.95, 14, 38, 4.4, 0.3], [5.7, 19, 25, 3.6,
          0.5],
    [0.95, 24, 13, 2.4, 0.7], [1.8, 25, 15, 2.6, 0.6], [3.2, 27, 12, 2.2, 0.75], [4.6, 27, 11, 2.2, 0.7],
    [5.4, 27, 14, 2.4, 0.6], [6.1, 25, 12, 2.2, 0.72], [2.55, 28, 9, 1.8, 0.8], [3.95, 29, 8, 1.7, 0.85]];
  for (const [k, [a, r, high, thick, lean]] of lesser.slice(0, fine ? 16 : 9).entries()) {
    const [x, z] = [r * sin(a), r * cos(a)],
      y = ground(b, x, z) - 2.5;
    splinter(b, [x, y, z], [x + high * lean * sin(a), y + high, z + high * lean * cos(a)], thick,
      k % 5 === 3 ? mint : dye[1 + (k % 3)], { tile: crystalline, sides: fine ? 6 : 4, waist: 0.42,
          facet: k * 6 });
    if (fine) for (let i = 0; i < 4; i++) {
      const q = a + 1.6 * (i - 1.5),
        [m, l] = [x + thick * 1.2 * sin(q), z + thick * 1.2 * cos(q)],
        h = high * (0.2 + 0.12 * sin(i * 3 + k));
      splinter(b, [m, y + 1, l], [m + h * 0.5 * sin(q), y + 1 + h, l + h * 0.5 * cos(q)], thick * 0.42,
        dye[(k + i) % 4], { tile: crystalline, sides: 5, waist: 0.4, facet: k + i * 5 });
    }
    if (k % 6 === 5) yield;
  }
  yield;
  // The hoop: silver, engraved with gold, tilted against the needle. Two pieces are missing.
  const hub = at(0.52),
    tilt = [0.42, 0.25],
    hoop = (a, r, h) => {
      const [x, y, z] = [r * sin(a), h, r * cos(a)],
        y1 = y * cos(tilt[0]) - z * sin(tilt[0]),
        z1 = y * sin(tilt[0]) + z * cos(tilt[0]);
      return [hub[0] + x * cos(tilt[1]) - y1 * sin(tilt[1]), hub[1] + x * sin(tilt[1]) + y1 * cos(tilt[1]),
        hub[2] + z1];
    };
  for (const [from, to] of [[0.35, 2.35], [2.75, 4.7], [5, 6.2]]) {
    const parts = Math.round((to - from) * (fine ? 7 : 3)),
      at_ = (u) => mix(from, to, u);
    for (const s of [1, -1]) {
      b.sheet((u, v) => hoop(at_(s > 0 ? u : 1 - u), 23 + s * 0.7, mix(-1.7, 1.7, v)), silver,
        fine ? surface.wall : plain, { across: parts, sub: [2, 1], tone: () => (s > 0 ? 1.05 : 0.75) });
      b.sheet((u, v) => hoop(at_(s > 0 ? u : 1 - u), mix(23.7, 22.3, v), s * 1.7), silver,
        plain, { across: parts, sub: [2, 1], tone: () => 1.12 });
      if (fine) b.sheet((u, v) => hoop(at_(s > 0 ? u : 1 - u), 23 + s * 0.78, mix(-0.5, 0.5, v)), gold,
        surface.gold, { across: parts * 2, sub: [2, 1] });
    }
    // Signs on it, and a small star caught in every one.
    const marks = Math.round((to - from) * 2.4);
    for (let i = 0; i <= marks; i++) {
      const a = at_(i / marks),
        p = hoop(a, 24.9, 0);
      b.drum(gold, p[0], p[2], [[p[1] - 1.7, 0.05], [p[1], 1.05], [p[1] + 1.7, 0.05]], { tile: fine ?
          surface.gold
        : plain, sides: 4, across: 2 });
      const q = hoop(a, 21, 0);
      if (fine || i % 2) b.drum(i % 3 ? clear : mint, q[0], q[2], [[q[1] - 1.5, 0.03], [q[1], 0.72], [q[1] +
          1.5,
        0.03]], { tile: glow, sides: 4, across: 1 });
    }
  }
  // Four arms hold it to the crystal.
  for (const a of [0.9, 2.1, 3.7, 5.5]) {
    const p = hoop(a, 22.4, 0),
      q = at(0.52 + 0.1 * cos(a));
    bar(b, [mix(q[0], p[0], 0.3), mix(q[1], p[1], 0.3), mix(q[2], p[2], 0.3)], p, 0.75, silver,
      fine ? surface.armor : plain);
  }
  yield;
  // Splinters that never fell: they hang where they broke off, and turn a little, or so people say.
  for (let i = 0; i < (fine ? 14 : 6); i++) {
    const a = i * 2.1,
      r = 13 + 6 * sin(i * 1.7) ** 2,
      c = at(0.72 + 0.022 * i),
      p = [c[0] + r * sin(a), c[1] - 6 + 9 * sin(i * 3.3), c[2] + r * cos(a)],
      s = 1.6 + 2.6 * sin(i * 5) ** 2;
    b.drum(i % 4 ? dye[2 + (i % 2)] : clear, p[0], p[2], [[p[1] - s * 1.5, 0.03], [p[1], s * 0.62], [p[1] +
        s * 2,
      0.03]], { tile: i % 4 ? crystalline : glow, sides: 5, across: 5, crop: [i + 0.05, 0.3, i + 0.95, 1] });
  }
  // The rock it struck stands up round it in broken slabs.
  const slabs = fine ? 15 : 7;
  for (let i = 0; i < slabs; i++) {
    const a = (i / slabs) * tau,
      r = 11.5 + 2 * sin(i * 3),
      s = 6 + 3 * sin(i * 2.1) ** 2,
      [x, z] = [root[0] * 0.6 + r * sin(a), r * cos(a)];
    b.at(x, ground(b, x, z), z, a, () => crag(b, stone[i % 3], 0, s * 0.18, 0, s * 1.5, s * 1.7, s * 0.9,
      { yaw: i, seed: i, fine }), 1, 0.42, 0.1 * sin(i * 4));
  }
  if (!fine) return;
  yield;
  // A walk of white slabs, lamps of crystal on slender posts, and a reading desk for whoever measures the star.
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const [x, z] = [s * (3.4 + 0.3 * i), 16.5 + i * 5],
        y = ground(b, x, z);
      b.drum(stone[2], x, z, [[y - 0.6, 0.7], [y + 0.4, 0.55], [y + 0.6, 0.2], [y + 3.4, 0.14], [y + 3.6,
          0.4]],
        { tile: surface.wall, sides: 6, across: 2 });
      b.drum(clear, x, z, [[y + 3.5, 0.05], [y + 4.3, 0.44], [y + 5.5, 0.03]], { tile: glow, sides: 5,
          across: 1 });
      b.light(x, y + 4.3, z, clear);
    }
  for (let i = 0; i < 9; i++) {
    const z = 13.5 + i * 2.5,
      x = 0.5 * sin(i * 2);
    b.box(stone[2], x, ground(b, x, z) - 0.3, z, 3.6, 0.42, 2.1, { tile: surface.wall, cell: 2.2 });
  }
  b.at(-7.5, ground(b, -7.5, 21), 21, 0.8, () => {
    b.box(stone[1], 0, -0.4, 0, 1.6, 1.9, 1.2, { tile: surface.wall, top: [1.2, 0.9] });
    b.box(gold, 0, 1.5, 0, 1.9, 0.12, 1.4, { tile: surface.gold, slant: [0, -0.35] });
    knob(b, clear, 1.1, 2.1, 0, 0.5, glow);
  });
}
export const spireShape = {
  name: 'The Star that Stayed', kind: 'spire', high: 90, r: 34,
  solids: [[-2.4, 0, 11.5, -2, 30], [6, 0, 9, 24, 70], [6.7, 12.3, 4.6, -1, 20], [10.5, -7.7, 4.6, -1, 20],
    [-6.6, -13.4, 4.4, -1, 18], [-13.6, 3.3, 4.4, -1, 18], [16.6, 3.7, 3.8, -1, 14], [-10.4, 15.9, 3.6, -1,
        12]],
  worn: [[0, 18, 2.4], [0, 25, 2.2], [0, 31, 2]],
  look: [4, 44, 0],
};
