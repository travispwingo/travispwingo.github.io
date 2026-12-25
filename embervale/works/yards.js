// What lies between the houses of a village: gardens with what grows in them, the fences round them, and the
// lamps along the way. Every kind of land has its own fence and its own lamp, so that one knows where one is
// even at night. `b.ground(x, z)` is how high the ground lies, told from the foot of the thing.
import { post as streetlamp } from '../fittings.js';
import { FRUIT, VILLAGES } from '../tables/villages.js';
import { abs, bar, cos, floor, glow, ground, hypot, knob, lump, max, mix, plain, round, sin, sqrt, surface,
  tau,
  PI } from './kit.js';
import { block, blossom, dye, lantern, pole } from './things.js';
import { hurdle } from './dwellings.js';
import { paperLantern } from './abodes.js';

/* Fences */

const along = (b, [ax, az], [bx, bz]) => {
  const long = hypot(bx - ax, bz - az);
  return { long, yaw: Math.atan2(-(bz - az), bx - ax), at: (t, h = 0) => {
    const [x, z] = [mix(ax, bx, t), mix(az, bz, t)];
    return [x, ground(b, x, z) + h, z];
  } };
};
const posts = (long, apart) => max(1, round(long / apart));

export const fences = {
  // Two rails between posts with caps.
  rail(b, p, q) {
    const { long, at } = along(b, p, q),
      n = posts(long, 1.5);
    for (let k = 0; k <= n; k++) {
      bar(b, at(k / n, -0.25), at(k / n, 1), 0.15, dye(b, 'pale', 1.5, k + 1));
      const [x, y, z] = at(k / n, 1.05);
      b.drum(dye(b, 'pale', 2.3), x, z, [[y - 0.12, 0.06], [y, 0.12], [y + 0.15, 0.02]], { tile: surface.wood,
        sides: 6, across: 2, list: b.fittings });
    }
    for (const h of [0.4, 0.78]) for (let k = 0; k < n; k++)
      bar(b, at((k - 0.06) / n, h + 0.03 * (k % 2)), at((k + 1.06) / n, h + 0.03 * ((k + 1) % 2)), 0.1,
        dye(b, 'pale', 2 + 0.3 * (k % 2), k + 1));
  },
  hurdle: (b, p, q) => hurdle(b, { from: p, to: q, high: 0.85 }),
  // Split logs crossed over and over.
  log(b, p, q) {
    const { long, at } = along(b, p, q),
      n = posts(long, 1.7);
    for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) {
      const up = 0.12 + 0.3 * j + 0.15 * (k % 2);
      b.sweep([[...at((k - 0.12) / n, up), 0.095], [...at((k + 1.12) / n, up + 0.02), 0.08]],
        dye(b, 'bark', 1.6 + 0.4 * ((j + k) % 3), k * 3 + j + 1), { tile: surface.bark, sides: 5 });
    }
    for (let k = 0; k <= n; k++) for (const s of [-1, 1]) {
      const [x, y, z] = at(k / n);
      bar(b, [x + s * 0.12, y - 0.2, z + s * 0.12], [x - s * 0.1, y + 1.15, z - s * 0.1], 0.09, dye(b,
        'bark', 1.2));
    }
  },
  // Slender bars crosswise in a dark frame.
  lattice(b, p, q) {
    const { long, at } = along(b, p, q),
      n = posts(long, 1.25),
      dark = dye(b, 'wood', 0.8),
      fine = dye(b, 'pale', 1.7);
    for (let k = 0; k <= n; k++) {
      bar(b, at(k / n, -0.2), at(k / n, 1.05), 0.13, dark);
      knob(b, dye(b, 'gold', 2), ...at(k / n, 1.1), 0.16);
    }
    for (const h of [0.2, 0.92]) bar(b, at(0, h), at(1, h), 0.09, dark);
    for (let k = 0; k < n; k++) {
      bar(b, at(k / n, 0.22), at((k + 1) / n, 0.9), 0.045, fine);
      bar(b, at(k / n, 0.9), at((k + 1) / n, 0.22), 0.045, fine);
    }
  },
  // Stones laid dry, the round ones on top, between two short pillars.
  wall(b, p, q) {
    const { long, yaw, at } = along(b, p, q),
      stone = VILLAGES[b.land].stone ?? 1.9,
      n = posts(long, 0.6),
      off = ([x, y, z], w, up) => [x + sin(yaw) * w, y + up, z + cos(yaw) * w];
    b.sheet((u, v) => {
      const side = v < 0.5 ? 1 : -1,
        t = v < 0.5 ? v * 2 : 2 - v * 2;
      return off(at(u), side * (0.3 - 0.07 * t), -0.2 + 0.86 * t);
    }, dye(b, 'rock', stone), surface.wall, { across: max(1, round(long / 1.6)), rise: 2, sub: [2, 1] });
    // One stone beside the other, each a hump of its own.
    b.sheet((u, v) => {
      const k = u * n,
        hump = 0.55 + 0.45 * sqrt(abs(sin(k * PI))),
        tall = 0.2 + 0.05 * sin(floor(k) * 2.7);
      return off(at(u), -cos(v * PI) * 0.33 * hump, 0.6 + tall * hump * sin(v * PI));
    }, dye(b, 'rock', stone + 0.5), surface.rock, { across: max(1, round(long / 1.2)), rise: 1, sub: [4, 3],
      flip: true, tone: (u) => 0.62 + 0.42 * abs(sin(u * n * PI)) });
    for (const t of [0, 1]) {
      const [x, y, z] = at(t);
      b.at(x, y, z, yaw, () => {
        block(b, dye(b, 'rock', stone + 0.2), 0, -0.25, 0, 0.66, 1.1, 0.66, { tile: surface.wall,
          top: [0.56, 0.56] });
        b.rock(0, 0.92, 0, 0.78, 0.3, 0.76, t, dye(b, 'rock', stone + 0.6), true);
      });
    }
  },
  // Reeds woven round stakes, with a rolled rim.
  wicker(b, p, q) {
    const { long, yaw, at } = along(b, p, q),
      n = posts(long, 0.85);
    b.sheet((u, v) => {
      const [x, y, z] = at(u, 0.05 + 0.72 * v),
        out = 0.06 * sin(u * n * PI);
      return [x + sin(yaw) * out, y, z + cos(yaw) * out];
    }, dye(b, 'straw', 1.7), surface.hair, { across: 1, rise: 3, sub: [n * 2, 1], both: true,
      tone: (u, v) => 0.72 + 0.3 * abs(sin(v * 19)) });
    for (let k = 0; k <= n; k++) bar(b, at(k / n, -0.2), at(k / n, 1.0 + 0.1 * sin(k * 5)), 0.075, dye(b,
      'bark', 1.6));
    b.sweep(Array.from({ length: n + 1 }, (_, k) => [...at(k / n, 0.8 + 0.02 * (k % 2)), 0.07]), dye(b,
      'straw', 2.3),
      { tile: surface.hair, sides: 5 });
  },
  // Old net on driftwood, with its floats.
  net(b, p, q) {
    const { long, at } = along(b, p, q),
      n = posts(long, 1.6),
      rope = dye(b, 'rope', 2);
    for (let k = 0; k <= n; k++) {
      const [x, y, z] = at(k / n);
      pole(b, [[x, y - 0.3, z, 0.09], [x + 0.05 * sin(k * 3), y + 0.6, z, 0.075], [x + 0.1 * sin(k * 5), y
        + 1.15, z,
        0.05]], dye(b, 'pale', 2.2, k + 1));
    }
    for (let k = 0; k < n; k++) {
      const sag = (t, h) => at((k + t) / n, h - 0.2 * sin(PI * t) * h);
      for (const h of [0.35, 0.62, 0.95]) for (let j = 0; j < 3; j++)
        bar(b, sag(j / 3, h), sag((j + 1) / 3, h), h > 0.9 ? 0.05 : 0.028, rope, plain);
      for (let j = 1; j < 6; j++) bar(b, sag(j / 6, 0.95), sag(j / 6 + 0.03, 0.12), 0.026, rope, plain);
      knob(b, dye(b, k % 2 ? 'rust' : 'patina', 2.2), ...sag(0.5, 0.98), 0.24, plain);
    }
  },
  // Thorn boughs heaped against forked stakes.
  thorn(b, p, q) {
    const { long, yaw, at } = along(b, p, q),
      n = posts(long, 0.7);
    for (let k = 0; k < n; k++) for (let j = 0; j < 3; j++) {
      const [x, y, z] = at((k + 0.5) / n),
        lean = (j - 1) * 0.6 + 0.4 * sin(k * 2.3 + j),
        [dx, dz] = [cos(yaw) * lean, -sin(yaw) * lean],
        side = 0.18 * sin(k * 1.7 + j * 2);
      b.sweep([[x - dx, y - 0.1, z - dz + side, 0.05], [x, y + 0.42 + 0.1 * j, z - side, 0.04],
        [x + dx * 1.2, y + 0.95 + 0.14 * sin(k + j), z + dz * 1.2, 0.012]],
        dye(b, 'bark', 1.6 + 0.4 * j, k + j + 1), { tile: surface.bark, sides: 4 });
    }
    for (let k = 0; k <= n; k += 2) {
      const [x, y, z] = at(k / n);
      bar(b, [x, y - 0.2, z], [x, y + 1, z], 0.1, dye(b, 'bark', 1.2));
    }
  },
  // A low wall of clay with a rounded back, whitewashed above.
  clay(b, p, q) {
    const { long, yaw, at } = along(b, p, q),
      n = max(2, round(long / 1.1)),
      across = max(1, round(long / 2)),
      face = (from, to, w0, w1, color) => {
        for (const s of [-1, 1]) b.sheet((u, v) => {
          const [x, y, z] = at(s > 0 ? u : 1 - u, mix(from, to, v) + 0.05 * sin(u * 17)),
            w = s * mix(w0, w1, v);
          return [x + sin(yaw) * w, y, z + cos(yaw) * w];
        }, color, surface.plaster, { across, sub: [2, 1] });
      };
    face(-0.25, 0.68, 0.24, 0.2, dye(b, 'wall', 1.7));
    b.sweep(Array.from({ length: n + 1 }, (_, k) => [...at(k / n, 0.72), 0.24]), dye(b, 'linen', 2.4),
      { tile: surface.plaster, sides: 6 });
    for (const t of [0, 1]) b.at(...at(t, -0.25), yaw, () =>
      block(b, dye(b, 'wall', 1.9), 0, 0, 0, 0.56, 1.24, 0.56, { tile: surface.plaster, top: [0.46, 0.46] }));
    for (let k = 1; k < n; k += 2) b.at(...at(k / n, 0.9), yaw, () => {
      b.drum(dye(b, k % 4 === 1 ? 'roof' : 'accent', 1.8), 0, 0, [[0, 0.1], [0.16, 0.17], [0.3, 0.1], [0.36,
        0.13]],
        { sides: 7, across: 2, tile: surface.plaster });
    });
  },
  // Spears of iron between stumps of black stone.
  iron(b, p, q) {
    const { long, yaw, at } = along(b, p, q),
      n = posts(long, 2),
      iron = dye(b, 'iron', 1.5);
    for (let k = 0; k <= n; k++) {
      const [x, y, z] = at(k / n);
      b.at(x, y, z, yaw, () => {
        block(b, dye(b, 'rock', 1.4, k + 1), 0, -0.25, 0, 0.42, 1.15, 0.42, { tile: surface.wall,
          top: [0.32, 0.32] });
        knob(b, dye(b, 'brass', 1.8), 0, 0.98, 0, 0.2);
      });
    }
    for (const h of [0.28, 0.76]) bar(b, at(0, h), at(1, h), 0.06, iron, plain);
    const spears = max(3, round(long / 0.36));
    for (let k = 0; k < spears; k++) {
      const [x, y, z] = at((k + 0.5) / spears);
      b.drum(iron, x, z, [[y, 0.03], [y + 0.82, 0.03], [y + 0.86, 0.07], [y + 1.08, 0.002]],
        { sides: 4, across: 1, tile: plain });
    }
  },
  // Sharpened stakes, close together, bound with rope.
  stake(b, p, q) {
    const { long, at } = along(b, p, q),
      n = max(3, round(long / 0.34)),
      high = (k) => 0.95 + 0.16 * sin(k * 2.7);
    // From afar one jagged board stands for them all.
    b.sheet((u, v) => {
      const k = u * n + 0.5;
      return at((k - 0.5) / n, v * (high(floor(k)) + (k % 1 === 0 ? 0 : 0.2)));
    }, dye(b, 'bark', 1.8), surface.bark, { across: n, sub: [2, 1], both: true, list: b.distant });
    for (let k = 0; k <= n; k++) {
      const [x, y, z] = at(k / n),
        h = high(k);
      b.drum(dye(b, 'bark', 1.6 + 0.35 * (k % 3), k + 1), x, z, [[y - 0.2, 0.12], [y + h, 0.105], [y + h
        + 0.24, 0.005]],
        { sides: 5, across: 1, tile: surface.bark, list: b.fittings });
    }
    for (const h of [0.3, 0.72]) b.sweep(Array.from({ length: 6 }, (_, k) => [...at(k / 5, h), 0.055]),
      dye(b, 'rope', 2), { tile: surface.hair, sides: 5, squash: 2.6 });
  },
};

/* What grows in the beds */

const head = (b, color, x, y, z, w, h, n = 0) => lump(b, color, x, y, z, w, h, w,
  { tile: surface.leaves, sides: 7, rows: 3, yaw: n });
const blades = (b, x, y, z, count, long, up, color, wide = 0.2) => {
  for (let k = 0; k < count; k++) {
    const a = k * 2.4 + x * 3,
      [s, c] = [sin(a), cos(a)];
    b.sheet((u, v) => {
      const out = long * v,
        w = wide * sin(PI * (0.12 + 0.86 * v)) * (u - 0.5);
      return [x + s * out + c * w, y + up * sin(v * 2.3) - 0.04, z + c * out - s * w];
    }, color, plain, { sub: [1, 3], both: true, list: b.fittings, tone: (u, v) => 0.6 + 0.55 * v });
  }
};
const crops = {
  cabbage(b, x, y, z, n) {
    head(b, dye(b, 'moss', 1.5, n + 1), x, y + 0.08, z, 0.72, 0.26, n);
    head(b, dye(b, 'moss', 2.4, n + 2), x, y + 0.2, z, 0.42, 0.4, n * 2);
  },
  pumpkin(b, x, y, z, n) {
    const r = 0.27 + 0.09 * sin(n * 2.1);
    b.sheet((u, v) => {
      const a = u * tau,
        e = r * sin(PI * mix(0.06, 0.96, v)) * (1 - 0.13 * abs(sin(a * 4)));
      return [x + e * sin(a), y + r * 0.72 - r * 0.78 * cos(PI * mix(0.06, 0.96, v)), z + e * cos(a)];
    }, FRUIT.pumpkin, plain, { sub: [12, 4], tone: (u, v) => 0.72 + 0.4 * v });
    bar(b, [x, y + r * 1.4, z], [x + 0.06, y + r * 1.9, z], 0.07, dye(b, 'moss', 1.2), plain);
    blades(b, x, y + 0.05, z, 3, 0.55, 0.22, dye(b, 'moss', 1.6, n), 0.42);
  },
  sunflower(b, x, y, z, n) {
    const h = 1.35 + 0.25 * sin(n * 1.9);
    bar(b, [x, y - 0.05, z], [x + 0.05, y + h, z], 0.055, dye(b, 'moss', 1.4), plain);
    blades(b, x, y + 0.35, z, 3, 0.36, 0.2, dye(b, 'moss', 1.8, n), 0.3);
    blossom(b, x + 0.06, y + h, z + 0.06, 0.3, FRUIT.sunflower, FRUIT.seeds, [0.15, 0.55, 1], 9);
  },
  corn(b, x, y, z, n) {
    const h = 1.5 + 0.2 * sin(n * 1.7);
    bar(b, [x, y - 0.05, z], [x, y + h, z], 0.06, dye(b, 'moss', 1.8), plain);
    blades(b, x, y + 0.3, z, 3, 0.5, 0.5, dye(b, 'moss', 2.1, n), 0.18);
    blades(b, x, y + 0.8, z, 2, 0.42, 0.42, dye(b, 'moss', 2.4, n), 0.16);
    b.drum(FRUIT.corn, x + 0.08, z, [[y + 0.8, 0.05], [y + 0.98, 0.08], [y + 1.2, 0.02]], { sides: 5,
      across: 1,
      tile: plain });
    b.drum(dye(b, 'straw', 2.2), x, z, [[y + h, 0.07], [y + h + 0.24, 0.01]], { sides: 4, across: 1,
      tile: plain });
  },
  mushroom(b, x, y, z, n) {
    for (const [a, c, h] of [[0, 0, 0.42], [0.17, 0.1, 0.27]]) {
      b.drum(dye(b, 'linen', 2.4), x + a, z + c, [[y, h * 0.2], [y + h * 0.7, h * 0.14]], { sides: 6,
        across: 1,
        tile: plain });
      b.drum(dye(b, n % 3 ? 'accent' : 'petal', 1.8, n), x + a, z + c, [[y + h * 0.58, h * 0.56], [y
        + h * 0.82, h * 0.46],
        [y + h * 1.06, 0.004]], { sides: 8, across: 1, tile: plain, tone: (u, v) => 0.85 + 0.35 * v });
    }
  },
  glowcap(b, x, y, z, n) {
    const h = 0.42 + 0.14 * sin(n * 2.2);
    b.drum(dye(b, 'linen', 2.2), x, z, [[y, h * 0.16], [y + h * 0.7, h * 0.11]], { sides: 6, across: 1,
      tile: plain });
    b.drum(dye(b, 'magic', 2.2, n), x, z, [[y + h * 0.6, h * 0.6], [y + h * 0.86, h * 0.46], [y + h * 1.12,
      0.004]],
      { sides: 8, across: 1, tile: glow, tone: (u, v) => 0.5 + 0.45 * v });
  },
  herb(b, x, y, z, n) {
    head(b, dye(b, 'moss', 1.3 + 0.4 * (n % 3), n + 1), x, y + 0.12, z, 0.5, 0.36, n);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + n;
      b.drum(dye(b, ['accent', 'petal', 'gold'][(n >> 1) % 3], 2.2), x + 0.13 * sin(a), z + 0.13 * cos(a),
        [[y + 0.24, 0.05], [y + 0.38, 0.055], [y + 0.56, 0.005]], { sides: 5, across: 1, tile: plain });
    }
  },
  flower(b, x, y, z, n) {
    head(b, dye(b, 'moss', 1.5, n + 1), x, y + 0.1, z, 0.52, 0.3, n);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + n * 1.3;
      blossom(b, x + 0.15 * sin(a), y + 0.34 + 0.07 * k, z + 0.15 * cos(a), 0.15,
        dye(b, ['accent', 'petal', 'gold', 'accent'][n % 4], 2.2, n), dye(b, 'gold', 2.4), [sin(a), 1.4,
          cos(a)]);
    }
  },
  tea(b, x, y, z, n) {
    head(b, dye(b, 'moss', 1.4, n + 1), x, y + 0.2, z, 0.92, 0.62, n);
    head(b, dye(b, 'moss', 2.4, n + 2), x, y + 0.36, z, 0.66, 0.42, n * 2);
  },
  reed(b, x, y, z, n) {
    blades(b, x, y, z, 5, 0.26, 0.95, dye(b, 'moss', 1.7, n), 0.12);
    for (const s of [-1, 1]) {
      const h = 1.1 + 0.15 * sin(n + s);
      bar(b, [x + s * 0.05, y, z], [x + s * 0.12, y + h, z + 0.05], 0.028, dye(b, 'moss', 2), plain);
      b.drum(dye(b, 'bark', 1.4), x + s * 0.12, z + 0.05, [[y + h - 0.1, 0.03], [y + h - 0.05, 0.055], [y
        + h + 0.18, 0.05],
        [y + h + 0.24, 0.006]], { sides: 5, across: 1, tile: plain });
    }
  },
};
const apart = { cabbage: 0.82, tea: 0.95, pumpkin: 1.05, sunflower: 0.7, corn: 0.62, reed: 0.75 };

// A fenced bed: { w, d, sows, y, rim }, its gate on +z.
export function garden(b, plan, g, n) {
  const [w, d] = [g.w / 2, g.d / 2],
    [p, q, r, s] = g.rim ?? [g.y, g.y, g.y, g.y],
    fence = fences[VILLAGES[plan.kind].fence];
  b.ground = (x, z) => mix(mix(p, q, x / g.w + 0.5), mix(r, s, x / g.w + 0.5), z / g.d + 0.5) - g.y;
  for (const [from, to] of [[[-w, -d], [w, -d]], [[-w, d], [-w, -d]], [[w, -d], [w, d]], [[-w, d], [-0.65,
    d]],
    [[0.65, d], [w, d]]]) fence(b, from, to);
  const step = 1.05,
    rows = max(2, floor((g.w - 1.1) / step)),
    long = g.d - 1.1;
  for (let k = 0; k < rows; k++) {
    const x = (k - (rows - 1) / 2) * step;
    b.sheet((u, v) => {
      const z = (0.5 - v) * long,
        end = sin(PI * (0.04 + 0.92 * v)) ** 0.25,
        a = x + (u - 0.5) * step * 0.96;
      return [a, ground(b, a, z) - 0.05 + 0.24 * sin(PI * u) * end, z];
    }, dye(b, 'dirt', 1.4 + 0.2 * (k % 2), k + 1), surface.dirt, { rise: 3, sub: [4, 2],
      tone: (u) => 0.72 + 0.4 * sin(PI * u) });
    // One bed in three has a second fruit.
    const sows = crops[(k + n) % 3 === 2 ? VILLAGES[plan.kind].sows[(n + k) % 3] : g.sows] ? (k + n) % 3 === 2
        ? VILLAGES[plan.kind].sows[(n + k) % 3] : g.sows : 'cabbage',
      count = floor(long / (apart[sows] ?? 0.8));
    for (let i = 0; i < count; i++) {
      const z = ((i + 0.5) / count - 0.5) * long * 0.95;
      if ((i * 7 + k * 5 + n * 3) % 11 === 0) continue;
      crops[sows](b, x + 0.05 * sin(i * 3 + k), ground(b, x, z) + 0.17, z, i + k * 7 + n * 13);
    }
  }
  b.ground = null;
}

/* Lamps */

const iron = (b) => dye(b, 'iron', 1.5);
// A lamp that hangs from a hook at (x, y, z).
function hanging(b, x, y, z, size = 0.95) {
  bar(b, [x, y + 0.02, z], [x, y - 0.2, z], 0.03, iron(b), plain);
  b.at(x, y - 0.18, z, 0, () => lantern(b, { size }));
}
const lamps = {
  // A sapling that was asked to hold a light, and does.
  oldwood(b) {
    const bark = dye(b, 'bark', 1.8);
    pole(b, [[0, -0.3, 0, 0.2], [0.08, 0.9, 0, 0.12], [-0.08, 2, 0, 0.1], [0.05, 2.9, 0.1, 0.07], [0.1, 3.1,
      0.55, 0.045],
      [0.08, 2.95, 0.78, 0.02]], bark, { tile: surface.bark, sides: 7 });
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1;
      pole(b, [[0, 0.2, 0, 0.09], [0.35 * sin(a), 0, 0.35 * cos(a), 0.06], [0.6 * sin(a), -0.15,
        0.6 * cos(a), 0.02]],
        bark, { tile: surface.bark, sides: 5 });
    }
    lump(b, dye(b, 'leaf', 1.8), -0.05, 3.2, 0, 0.9, 0.55, 0.8, { tile: surface.leaves, sides: 8 });
    lump(b, dye(b, 'leaf', 2.4), 0.12, 3.38, -0.1, 0.6, 0.42, 0.55, { tile: surface.leaves, sides: 7 });
    hanging(b, 0.08, 2.95, 0.72, 0.95);
  },
  blossom(b, plan, n) {
    const dark = dye(b, 'accent', 1.1);
    block(b, dye(b, 'stone', 1.8), 0, -0.3, 0, 0.6, 0.55, 0.6, { tile: surface.rock });
    pole(b, [[0, 0.2, 0, 0.11], [0, 2.95, 0, 0.09]], dark);
    b.sweep([[0, 2.9, -0.75, 0.03], [0, 3.02, -0.45, 0.07], [0, 2.98, 0, 0.09], [0, 3.02, 0.45, 0.07],
      [0, 3.2, 0.85, 0.03]], dark, { tile: surface.wood });
    knob(b, dye(b, 'gold', 2.2), 0, 3.16, 0, 0.24);
    paperLantern(b, 0, 2.98, 0.52, 1.1, n % 2 ? 'accent' : 'roof');
    paperLantern(b, 0, 2.95, -0.5, 0.8, n % 2 ? 'roof' : 'accent');
  },
  // A lamp of stone, with a roof of its own.
  cloudsteps(b) {
    const pale = dye(b, 'stone', 2.4),
      gold = dye(b, 'gold', 2.2);
    b.drum(pale, 0, 0, [[-0.3, 0.46], [0.16, 0.44], [0.22, 0.26], [0.4, 0.17], [1.3, 0.15], [1.4, 0.2],
      [1.52, 0.38],
      [1.62, 0.4]], { sides: 8, across: 4, tile: surface.rock });
    b.drum(dye(b, 'lamp', 2.2), 0, 0, [[1.62, 0.2], [1.8, 0.24], [2.06, 0.2]], { sides: 8, across: 8,
      tile: glow,
      tone: (u, v) => 0.7 + 0.2 * sin(PI * v) });
    for (let k = 0; k < 4; k++) {
      const a = (k + 0.5) * (tau / 4);
      bar(b, [0.27 * sin(a), 1.6, 0.27 * cos(a)], [0.27 * sin(a), 2.1, 0.27 * cos(a)], 0.09, pale,
        surface.rock);
    }
    b.drum(dye(b, 'roof', 1.9), 0, 0, [[2.08, 0.5], [2.16, 0.52], [2.24, 0.36], [2.42, 0.14], [2.5, 0.05]],
      { sides: 8, across: 4, tile: surface.roof });
    knob(b, gold, 0, 2.58, 0, 0.2);
    b.light(0, 1.85, 0, dye(b, 'lamp', 2));
  },
  // A calabash with stars cut into it, in the fork of a branch.
  tawnyreach(b) {
    const bark = dye(b, 'bark', 2.2);
    pole(b, [[0, -0.3, 0, 0.12], [0.06, 1.2, 0, 0.09], [0, 2.3, 0, 0.08], [-0.28, 2.95, 0, 0.045]], bark,
      { tile: surface.bark });
    pole(b, [[0, 2.2, 0, 0.075], [0.3, 2.75, 0.05, 0.06], [0.5, 3.0, 0.1, 0.03]], bark,
      { tile: surface.bark });
    for (const h of [0.9, 1.5]) b.drum(dye(b, h < 1 ? 'accent' : 'linen', 2), 0.05, 0, [[h, 0.12], [h
      + 0.18, 0.115]],
      { sides: 7, across: 2, tile: plain });
    bar(b, [0.48, 2.98, 0.1], [0.48, 2.75, 0.1], 0.025, dye(b, 'rope', 2), plain);
    b.drum(dye(b, 'lamp', 1.9), 0.48, 0.1, [[2.05, 0.06], [2.16, 0.24], [2.34, 0.28], [2.52, 0.15], [2.64,
      0.13],
      [2.76, 0.05]], { sides: 9, across: 9, tile: glow, tone: (u, v) => 0.42
        + 0.3 * abs(sin(v * 9)) * abs(sin(u * 28)) });
    b.light(0.48, 2.3, 0.1, dye(b, 'lamp', 1.8));
  },
  // A pillar of clay, hollow at the top, where a fire looks through the holes.
  painted(b) {
    const clay = dye(b, 'wall', 2);
    b.drum(clay, 0, 0, [[-0.3, 0.42], [0.2, 0.36], [1.5, 0.24], [1.62, 0.34], [1.72, 0.36]],
      { sides: 9, across: 4, tile: surface.plaster });
    for (const [h, f] of [[0.5, 'accent'], [0.72, 'linen'], [0.94, 'roof']]) b.drum(dye(b, f, 1.9), 0, 0,
      [[h, 0.335 - 0.07 * h], [h + 0.14, 0.325 - 0.07 * h]], { sides: 9, across: 3, tile: plain });
    b.drum(dye(b, 'lamp', 1.9), 0, 0, [[1.7, 0.22], [2.05, 0.2]], { sides: 8, across: 8, tile: glow,
      tone: () => 0.8 });
    for (let k = 0; k < 5; k++) {
      const a = (k * tau) / 5;
      b.sweep([[0.3 * sin(a), 1.68, 0.3 * cos(a), 0.075], [0.31 * sin(a), 1.9, 0.31 * cos(a), 0.06],
        [0.24 * sin(a), 2.12, 0.24 * cos(a), 0.075]], clay, { tile: surface.plaster, sides: 5 });
    }
    b.drum(clay, 0, 0, [[2.08, 0.34], [2.18, 0.33], [2.4, 0.16], [2.5, 0.2], [2.52, 0.05]], { sides: 9,
      across: 3,
      tile: surface.plaster });
    b.light(0, 1.95, 0, dye(b, 'lamp', 1.8));
  },
  // Coals in an iron basket.
  ash(b) {
    const dark = iron(b);
    b.drum(dye(b, 'rock', 1.4), 0, 0, [[-0.3, 0.46], [0.2, 0.4], [0.36, 0.22]], { sides: 7, across: 3,
      tile: surface.wall });
    b.drum(dark, 0, 0, [[0.3, 0.09], [1.9, 0.07], [1.95, 0.2], [2.05, 0.3]], { sides: 7, across: 2,
      tile: plain });
    for (let k = 0; k < 6; k++) {
      const a = (k * tau) / 6;
      b.sweep([[0.28 * sin(a), 2, 0.28 * cos(a), 0.03], [0.4 * sin(a), 2.3, 0.4 * cos(a), 0.03],
        [0.44 * sin(a), 2.62,
        0.44 * cos(a), 0.012]], dark, { tile: plain });
    }
    b.drum(dye(b, 'lamp', 1.4), 0, 0, [[2.04, 0.28], [2.2, 0.3], [2.32, 0.1]], { sides: 7, across: 3,
      tile: glow,
      tone: () => 0.75 });
    for (const [h, r] of [[1.2, 0.14], [0.8, 0.15]]) b.drum(dye(b, 'brass', 1.8), 0, 0, [[h, r], [h + 0.1,
      r]],
      { sides: 7, across: 2, tile: surface.gold });
    b.fire(0, 2.2, 0, 0.5);
    b.light(0, 2.6, 0, dye(b, 'lamp', 1.4));
  },
  // The post of a ship's lamp, with a rope round it.
  gullmark(b) {
    const white = dye(b, 'linen', 2.4);
    pole(b, [[0, -0.3, 0, 0.17], [0, 2.9, 0, 0.12]], white);
    b.sweep(Array.from({ length: 15 }, (_, k) => [0.165 * sin(k * 1.57), 0.35 + k * 0.07,
      0.165 * cos(k * 1.57), 0.035]),
      dye(b, 'rope', 2), { tile: surface.hair, sides: 4 });
    b.drum(dye(b, 'roof', 1.8), 0, 0, [[1.7, 0.155], [2.1, 0.15]], { sides: 7, across: 2, tile: plain });
    pole(b, [[0, 2.6, -0.45, 0.04], [0, 2.75, 0, 0.055], [0, 2.75, 0.7, 0.04]], dye(b, 'wood', 1.6));
    knob(b, dye(b, 'brass', 2.2), 0, 3, 0, 0.26);
    hanging(b, 0, 2.74, 0.6, 1.1);
  },
  mistfen(b) {
    const bark = dye(b, 'bark', 1.7);
    pole(b, [[-0.1, -0.35, 0, 0.17], [0.1, 1, -0.06, 0.13], [-0.12, 2.1, 0, 0.11], [0.02, 3.05, 0.2, 0.08],
      [0.05, 3.25, 0.62, 0.055], [0.02, 3, 0.95, 0.025]], bark, { tile: surface.bark, sides: 7 });
    for (const [h, l] of [[3.18, 0.8], [3.2, 0.55]]) b.sweep([[0.04, h, 0.35 + l * 0.2, 0.03], [0.1, h
      - l * 0.5, 0.4 +
      l * 0.2, 0.025], [0.06, h - l, 0.4 + l * 0.2, 0.006]], dye(b, 'moss', 1.7), { tile: surface.hair });
    hanging(b, 0.03, 3.1, 0.88, 1.15);
  },
  // Horns hold the lamp of the hunters.
  wolfpine(b, plan) {
    const wood = dye(b, 'bark', 2),
      cloth = b.look.cloth;
    b.drum(wood, 0, 0, [[-0.3, 0.2], [2.3, 0.15], [2.55, 0.2], [2.9, 0.03]], { sides: 7, across: 2,
      tile: surface.wood });
    for (const h of [0.8, 1.7]) b.sweep(Array.from({ length: 9 }, (_, k) => [0.18 * sin(k * 0.8), h
      + 0.03 * (k % 2),
      0.18 * cos(k * 0.8), 0.045]), h > 1 ? cloth : dye(b, 'rope', 2), { tile: surface.fabric, sides: 4 });
    for (const s of [-1, 1]) pole(b, [[0, 2.35, 0.05, 0.075], [s * 0.35, 2.45, 0.2, 0.065], [s * 0.52, 2.8,
      0.3, 0.045],
      [s * 0.42, 3.1, 0.35, 0.01]], dye(b, 'bone', 2.2), { tile: plain });
    pole(b, [[0, 2.3, 0, 0.06], [0, 2.42, 0.6, 0.045]], wood);
    hanging(b, 0, 2.4, 0.52, 1.05);
  },
  // A splinter that shines by itself, held by a claw of gold.
  violet(b, plan, n) {
    const gold = dye(b, 'gold', 2),
      light = dye(b, 'magic', 2.2);
    b.drum(dye(b, 'stone', 2), 0, 0, [[-0.3, 0.4], [0.2, 0.36], [0.3, 0.2], [2, 0.12], [2.1, 0.2]],
      { sides: 6, across: 3, tile: surface.rock });
    b.drum(gold, 0, 0, [[2.05, 0.2], [2.16, 0.24], [2.2, 0.1]], { sides: 6, across: 3, tile: surface.gold });
    for (let k = 0; k < 3; k++) {
      const a = (k * tau) / 3 + n;
      b.sweep([[0.2 * sin(a), 2.12, 0.2 * cos(a), 0.05], [0.34 * sin(a), 2.45, 0.34 * cos(a), 0.04],
        [0.2 * sin(a), 2.8,
        0.2 * cos(a), 0.012]], gold, { tile: surface.gold });
    }
    b.drum(light, 0, 0, [[2.2, 0.03], [2.55, 0.19], [3.2, 0.01]], { sides: 6, across: 6, tile: glow,
      tone: (u, v) => 0.55 + 0.45 * v });
    b.light(0, 2.6, 0, light);
  },
};
lamps.frost = lamps.wolfpine;

// The n-th lamp of a village. Every third one carries the colours of the kingdom.
export function lamppost(b, plan, n) {
  const own = lamps[plan.kind];
  if (own) return own(b, plan, n);
  const c = b.look;
  streetlamp(b, 0, 0, { tint: c.glass, light: c.light, wood: c.wood, cloth: n % 3 === 0 && c.cloth });
}
