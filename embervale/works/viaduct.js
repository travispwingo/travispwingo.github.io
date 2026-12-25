// The Road that Ended: three bows of a bridge that once ran from peak to peak. The fourth has fallen, and the
// spring that was led across it now pours into the air. On the last pier stands the chapel of its builders,
// with a blue roof, and somebody still rings for evening there.
import { shade } from '../palette.js';
import { abs, cos, crag, frozen, glow, ground, knob, max, min, mix, pane, PI, plain, sin, smooth, sqrt,
  surface, tau } from './kit.js';

// The piers along x, how high the way lies, and half the width of it.
const piers = [-46, -18, 10, 38],
  top = 58,
  half = 5.2,
  waist = 3.6;
const wide = (y) => mix(5.6, waist, smooth(y, -4, 34));

export function* viaduct(b, fine = true) {
  const land = b.land ?? 'cloudsteps',
    stone = [1.5, 2, 2.5, 2.8].map((s) => shade(land, 'wall', s)),
    trim = shade(land, 'wall', 3),
    dark = shade(land, 'rock', 0.9),
    roof = shade(land, 'roof', 1.7),
    gold = shade('made', 'gold', 2.2),
    lamp = shade('made', 'lamp', 2.4),
    water = shade('made', 'water', 2.9),
    foam = shade('made', 'snow', 2.8),
    // From afar one painted stone covers a whole wall.
    cell = (n) => (fine ? n : 40),
    leaf = [0.6, 1.2, 1.8].map((s) => shade(land, 'leaf', s));
  const spring = 41,
    bow = (x0, x1, t) => spring + (top - 4.6 - spring) * sqrt(max(0, 1 - (2 * t - 1) ** 2));
  for (const [k, x] of piers.entries()) {
    // A pier: broad at the foot, narrow under the bow, with a band of carving every third of the way.
    const low = min(0, ground(b, x, 0), ground(b, x, 8), ground(b, x, -8)) - 3,
      rows = fine ? [low, 4, 14, 24, 34, spring + 1] : [low, spring + 1];
    for (let i = 0; i + 1 < rows.length; i++) {
      const [y0, y1] = [rows[i], rows[i + 1]];
      for (let s = 0; s < 4; s++) {
        const c = [[0, 1], [1, 0], [0, -1], [-1, 0]][s];
        b.sheet((u, v) => {
          const y = mix(y0, y1, v),
            w = wide(y),
            d = w * 1.34,
            e = (2 * u - 1);
          return c[1] ? [x + e * w * c[1], y, d * c[1]] : [x + w * c[0], y, -e * d * c[0]];
        }, stone[(i + k) % 3], surface.wall, { across: fine ? 2 : 1, rise: fine ? 2 : 2,
          tone: (u, v) => mix(0.6, 1.02, smooth(mix(y0, y1, v), 0, 30)) });
      }
      if (i > 0) b.box(trim, x, y0 - 0.5, 0, wide(y0) * 2 + 1.1, 1.1, wide(y0) * 2.68 + 1.1,
        { tile: surface.wall, cell: cell(4), lid: fine });
    }
    b.box(trim, x, spring - 0.2, 0, waist * 2 + 2.2, 1.7, waist * 2.7 + 2.4, { tile: surface.wall,
        cell: cell(4), lid: fine,
      top: [waist * 2 + 2.8, waist * 2.7 + 3] });
    // The wall between two bows, as wide as the way itself.
    for (const s of [-1, 1])
      b.sheet((u, v) => [x + (s > 0 ? 2 * u - 1 : 1 - 2 * u) * (waist + 0.05), mix(spring, top, v), s * half],
        stone[k % 3], surface.wall, { across: 2, rise: fine ? 4 : 2, tone: (u, v) => 0.8 + 0.24 * v });
    b.box(trim, x, spring + 6, 0, 2.2, 1, half * 2 + 1.6, { tile: surface.wall, cell: cell(4), lid: fine });
  }
  yield;
  // The bows. The last one breaks off a third of the way, blocks hanging in the air as if they had not heard.
  const ends = [...piers, 66];
  for (let k = 0; k < 4; k++) {
    const [x0, x1] = [ends[k] + waist, ends[k + 1] - waist],
      until = k === 3 ? 0.36 : 1,
      cells = k === 3 ? (fine ? 4 : 2) : fine ? 9 : 4;
    for (let i = 0; i < cells; i++) {
      const [t0, t1] = [(i / cells) * until, ((i + 1) / cells) * until],
        rag = k === 3 && i === cells - 1 ? 0.06 : 0;
      for (const s of [-1, 1])
        b.sheet((u, v) => {
          const t = mix(t0, t1 - rag * sin(v * 9) ** 2, s > 0 ? u : 1 - u);
          return [mix(x0, x1, t), mix(bow(x0, x1, t), top, v), s * half];
        }, stone[(i + k) % 3], surface.wall, { across: 1, rise: 2, sub: [2, 1],
          tone: (u, v) => 0.8 + 0.24 * v });
      b.sheet((u, v) => {
        const t = mix(t1, t0, v);
        return [mix(x0, x1, t), bow(x0, x1, t), mix(-half, half, u)];
      }, dark, surface.wall, { across: 2, rise: 1, sub: [1, 2], tone: () => 0.62 });
      if (fine) for (const s of [-1, 1]) {
        // Wedge stones along the bow.
        b.sheet((u, v) => {
          const t = mix(t0 + 0.006, t1 - 0.006, s > 0 ? u : 1 - u);
          return [mix(x0, x1, t), bow(x0, x1, t) + 1.9 * v, s * (half + 0.35)];
        }, trim, surface.wall, { sub: [2, 1], tone: () => 0.94 + 0.12 * (i % 2) });
      }
    }
    if (k === 3) {
      const t = until,
        x = mix(x0, x1, t);
      b.sheet((u, v) => [x + 0.8 * sin(u * 9 + v * 5), mix(bow(x0, x1, t), top, v), mix(half, -half, u)],
          dark,
        surface.rock, { across: 2, rise: 2, tone: () => 0.7 });
    }
    yield;
  }
  const end = mix(38 + waist, 66 - waist, 0.36),
    start = -46 - waist - 3;
  // The way on top: a channel for the water in the middle of it, and a railing with a post over every pier.
  b.sheet((u, v) => [mix(start, end, v), top + 0.02, mix(-half - 0.6, half + 0.6, u)], stone[2], surface.road,
    { across: 2, rise: fine ? 14 : 6 });
  b.sheet((u, v) => [mix(start + 4, end + 0.3, v), top + 0.5, mix(-1.7, 1.7, u)], water, frozen,
    { rise: fine ? 9 : 4, tone: () => 1.05 });
  for (const s of [-1, 1]) {
    for (const face of [1, -1])
      b.sheet((u, v) => {
        const x = mix(start, end, s * face > 0 ? u : 1 - u);
        return [x, mix(top - 1.4, top + 2, v), s * (half + 0.45 + face * 0.42)];
      }, stone[1], surface.wall, { across: fine ? 13 : 5, tone: (u, v) => 0.8 + 0.24 * v });
    b.sheet((u, v) => [mix(start, end, s > 0 ? u : 1 - u), top + 2.1, s * (half + 0.45) + s * mix(0.6, -0.6,
        v)],
      trim, surface.wall, { across: fine ? 13 : 5, tone: () => 1.12 });
    for (const x of piers) {
      b.box(trim, x, top - 1.6, s * (half + 0.5), 2.2, 5.4, 2.2, { tile: surface.wall, cell: cell(2.6),
        top: [1.8, 1.8] });
      if (fine) {
        b.box(roof, x, top + 3.7, s * (half + 0.5), 2.5, 1.5, 2.5, { tile: surface.roof, top: [0.2, 0.2],
          lid: false });
        knob(b, gold, x, top + 5.6, s * (half + 0.5), 0.8);
      }
    }
  }
  yield;
  // The fall: three veils of water that come apart on their way down, and the mist at their foot.
  for (const [i, [z, w, out]] of [[0, 1.8, 3.4], [-0.9, 0.9, 5], [1, 0.8, 2.6]].entries()) {
    const at = (u, v) => {
      const t = v ** 0.62;
      return [end + 0.2 + out * t + 0.5 * sin(v * 9 + i * 2), mix(top + 0.5, ground(b, end + out, z) - 0.4,
          v ** 1.5),
        z + (u - 0.5) * 2 * w * (1 + 1.2 * v) + 0.4 * sin(v * 6 + i)];
    };
    b.sheet((u, v) => at(1 - u, v), i ? foam : water, plain, { rise: 1, sub: [fine ? 3 : 1, fine ? 12 : 5],
      both: true, flip: true, tone: (u, v) => 0.96 + 0.16 * sin(u * 9 + v * 21 + i) });
  }
  const pool = [end + 4, 0],
    base = ground(b, ...pool);
  b.sheet((u, v) => [pool[0] + 7.5 * v * sin(u * tau), base + 0.34, 8.5 * v * cos(u * tau)], water, frozen,
    { sub: [fine ? 16 : 8, 2], tone: (u, v) => 1.1 - 0.35 * v });
  for (let i = 0; i < (fine ? 13 : 6); i++) {
    const a = (i / (fine ? 13 : 6)) * tau,
      s = 2.2 + 1.8 * sin(i * 3) ** 2;
    crag(b, stone[i % 3], pool[0] + 8.4 * sin(a), base + 0.2, 9.4 * cos(a), s * 1.6, s * 1.4, s * 1.4,
      { yaw: i, seed: i, fine: fine && s > 2.6 });
  }
  yield;
  yield* chapel(b, fine, { stone, trim, roof, gold, lamp, dark, cell });
  // The fallen bow, and grass that has begun to cover it.
  for (const [x, z, s] of [[62, 6, 9], [70, -7, 7], [56, -13, 5], [76, 5, 5], [58, 15, 4], [83, -3, 4]])
    if (fine || s > 6) b.at(x, ground(b, x, z) + s * 0.12, z, x, () =>
      b.box(stone[x % 3], 0, -s * 0.4, 0, s * 1.3, s, s, { tile: surface.wall, cell: cell(2.8), top: [s *
          1.2, s * 0.9] }),
    1, 0.2, 0.3);
  if (!fine) return;
  // Gardens hang from the ledges.
  for (const [x, s] of [[-46, 1], [-18, 1], [10, 1], [38, 1], [-18, -1], [38, -1]]) {
    b.leaves((u, v) => {
      const q = (u - 0.5) * 17;
      // Over a bow there is little wall to climb on, before a pier there is much.
      return [x + q, top + 1.9 - v * (4 + 9 * sin(u * 7 + x) ** 2 * smooth(abs(q), 6, 3)), s * (half + 1.1)];
    }, 120, { size: 0.6, tints: leaf });
    b.leaves((u, v) => [x + (u - 0.5) * 11, mix(0.4, 9, v * v), s * (wide(4) * 1.34 + 0.6)], 60, { size: 0.6,
      tints: leaf });
  }
}
function* chapel(b, fine, { stone, trim, roof, gold, lamp, dark, cell }) {
  const y0 = top + 0.2;
  b.at(-46, y0, 0, 0, () => {
    // It stands across the way, and the way goes through its door.
    b.box(stone[2], 0, 0, 0, 10.4, 11, 10.4, { tile: surface.wall, cell: cell(3.4), lid: false,
      tone: (u, v) => 0.8 + 0.22 * v });
    for (const s of [-1, 1]) {
      b.at(s * 5.3, 0.3, 0, (s * PI) / 2, () => b.sheet((u, v) => {
        const x = (u - 0.5) * 4.4;
        return [x, v * (3.4 + sqrt(max(0, 4.84 - x * x))), 0];
      }, dark, plain, { sub: [8, 1], tone: () => 0.45 }));
      b.at(0, 3.2, s * 5.3, s > 0 ? 0 : PI, () => pane(b, 2.6, 5.6, { light: lamp, frame: fine && trim }));
    }
    for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      b.box(trim, a * 5.1, 0, c * 5.1, 1.7, 13, 1.7, { tile: surface.wall, cell: cell(1.7), top: [1.3,
          1.3] });
      b.box(roof, a * 5.1, 13, c * 5.1, 1.9, 4, 1.9, { tile: surface.roof, top: [0.05, 0.05], lid: false });
      if (fine) knob(b, gold, a * 5.1, 17.2, c * 5.1, 0.6);
    }
    b.box(trim, 0, 10.6, 0, 11.6, 1, 11.6, { tile: surface.wall, cell: cell(4), lid: fine });
  });
  yield;
  // The bell tower on its roof, with open sides, and a needle of slate that swings out at the eaves.
  b.at(-46, y0 + 11.6, 0, 0, () => {
    for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
      b.box(stone[2], a * 3, 0, c * 3, 1.5, 7, 1.5, { tile: surface.wall, cell: cell(1.7), lid: fine });
    b.box(trim, 0, 6.8, 0, 8.6, 0.9, 8.6, { tile: surface.wall, cell: cell(4), lid: fine });
    b.drum(gold, 0, 0, [[2, 1.7], [2.6, 1.5], [4.6, 1], [5.2, 0.2]], { tile: fine ? surface.gold : plain,
      sides: fine ? 12 : 6 });
    for (const [k, [a0, a1]] of [0, 1, 2, 3].map((k) => [k, [(k / 4 + 0.125) * tau, ((k + 1) / 4 + 0.125) *
        tau]]))
      b.sheet((u, v) => {
        const r = 6.9 * (1 - v) ** 1.35 + 0.05,
          p = [mix(sin(a0), sin(a1), u), mix(cos(a0), cos(a1), u)];
        return [p[0] * r, 7.5 + 17.5 * v, p[1] * r];
      }, roof, surface.roof, { across: 2, rise: fine ? 3 : 1, sub: [1, fine ? 2 : 3],
        tone: (u, v) => 0.86 + 0.24 * v + 0.05 * k });
    knob(b, gold, 0, 25.6, 0, 1.5, fine ? surface.gold : plain);
    b.drum(gold, 0, 0, [[25.8, 0.24], [30, 0.03]], { tile: plain, sides: 4, across: 1 });
    b.light(0, 4, 0);
    if (fine) for (const s of [-1, 1]) knob(b, lamp, 0, 1.2, s * 3.6, 0.9, glow);
  });
}
export const viaductShape = {
  name: 'The Road that Ended', kind: 'viaduct', high: 100, r: 40,
  solids: [...piers.flatMap((x) => [[x, 0, 6, -4, 56], [x, 5, 4, -4, 40], [x, -5, 4, -4, 40]]),
    [62, 6, 6, -2, 7], [70, -7, 5, -2, 6], [56, -13, 4, -2, 5]],
  worn: [[-4, 6, 4], [-4, 18, 3], [-3, 30, 2.4]],
  look: [0, 44, 0],
};
