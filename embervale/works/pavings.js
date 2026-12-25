// The floor of a village square: stones in rings round a dais, a rose let into them, a border, steps down to
// the
// grass, and six benches round whatever stands in the middle. What it is laid with stands in
// tables/pavings.js, and
// how high it lies in land/plaza.js. All of it is flat enough to throw no shadow, so it goes with the slim
// parts.
import { DAIS, PAVINGS } from '../tables/pavings.js';
import { cos, floor, glow, inlaid, lump, max, mix, round, sin, surface, tau } from './kit.js';
import { urn } from './festoons.js';
import { dye } from './things.js';

const RISE = 0.16, // metres from one step to the next
  JOINT = 0.028; // half a gap between two stones
// A throw of the dice for one stone, 0 to 1.
const roll = (a, b) => {
  const n = sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - floor(n);
};

export const paving = (b, plan) => b.sheltered(() => lay(b, plan));
function lay(b, plan) {
  const row = PAVINGS[plan.kind],
    { deck, falls, slope } = plan.square,
    simple = b.lean < 1,
    list = b.fittings,
    [first] = DAIS[DAIS.length - 1],
    tile = (dyes) => (dyes[2] ?? row.tile ? surface[dyes[2] ?? row.tile] : inlaid);
  // Stone number `n` of ring `m`, from angle to angle: [at its inner edge, at its outer edge] for either
  // side.
  function stone([a0, a1], [c0, c1], r0, r1, dyes, n, m, { high = 0, step = 0, seam = JOINT } = {}) {
    const wood = tile(dyes) === surface.wood,
      rough = row.rough * (wood ? 0.3 : 1),
      lift = high + rough * 0.03 * (roll(n, m) - 0.6),
      gap = (r) => (seam + rough * 0.02 * roll(n + 3, m)) / r,
      worn = (k) => rough * 0.05 * (roll(n * 4 + k, m + 9) - 0.5),
      left = [a0 + gap(r0) + worn(0) / r0, a1 + gap(r1) + worn(1) / r1],
      right = [c0 - gap(r0) + worn(2) / r0, c1 - gap(r1) + worn(3) / r1],
      near = r0 + seam + worn(4),
      far = r1 - seam + worn(5);
    // The boards of a ring run round, those between two rings outwards.
    slab((s, t) => {
      const r = mix(near, far, t),
        a = mix(mix(left[0], left[1], t), mix(right[0], right[1], t), s);
      return [r * sin(a), r * cos(a), lift];
    }, (c0 - a0) * r0, r1 - r0, dyes, n, m, { step, turn: wood && (c0 - a0) * r0 > r1 - r0 });
  }
  // One stone or board: `at(s, t)` tells where its top lies, [x, z, y], `deep` how far its outer edge goes
  // down.
  function slab(at, broad, long, dyes, n, m, { step = 0, turn = false } = {}) {
    const [family, light] = dyes,
      paint = tile(dyes),
      // Each stone shows another piece of the painted rock, and a board its own plank of four.
      q = floor(roll(n + 5, m) * 4) / 4,
      [e, f] = [0.56 * roll(n, m + 5), 0.56 * roll(n + 7, m)],
      crop = paint === surface.wood ? [q + 0.01, 0.02, q + 0.24, 0.98] : [0.04 + e, 0.04 + f, 0.4 + e,
        0.4 + f],
      tone = 0.86 + 0.28 * roll(n + 11, m + 2),
      color = dye(b, family, light + 0.14 * (roll(n, m + 1) - 0.5), n + m);
    if (simple) {
      b.sheet((u, v) => {
        const [x, z, y] = turn ? at(v, u) : at(u, 1 - v);
        return [x, y, z];
      }, color, paint, { crop, list, tone: () => tone });
      return;
    }
    // Its edges are worn round.
    const edge = 0.055,
      wide = max(0.3, broad),
      ease = (k, size) => (k < 1 / 3 ? k * 3 * (edge / size) : k > 2 / 3 ? 1 - (1 - k) * 3 * (edge / size)
        : mix(edge / size, 1 - edge / size, k * 3 - 1)),
      down = (k) => (k < 1 / 3 ? 1 - k * 3 : k > 2 / 3 ? k * 3 - 2 : 0),
      deep = 0.05 + step;
    b.sheet((u, v) => {
      const [s, t] = turn ? [v, u] : [u, 1 - v],
        [x, z, y] = at(ease(s, wide), ease(t, long)),
        low = max(down(s), down(t));
      return [x, y - low * (t > 2 / 3 ? deep : 0.05), z];
    }, color, paint, { crop, list, sub: [3, 3], tone: (u, v) => {
      const s = max(down(u), down(v));
      return tone * (1 - 0.32 * s);
    } });
  }

  /* What lies under it, and shows in the joints */

  b.sheet((u, v) => {
    const a = u * tau,
      r = mix(deck + 0.05, first - 0.3, v);
    return [r * sin(a), -0.06, r * cos(a)];
  }, dye(b, ...row.joint), row.glow ? glow : surface.dirt, { across: 12, sub: [3, 1], rise: 2, list,
    tone: (u, v) => (row.glow ? 0.1 + 0.3 * v * v : 0.9) });

  /* The rings, with the rose in them */

  const border = row.border[0],
    total = row.rings.reduce((sum, [wide]) => sum + wide, 0),
    stretch = (deck - border - first) / total,
    { star } = row,
    points = star?.points ?? 1,
    ends = star && row.rings.slice(0, star.over).reduce((sum, [wide]) => sum + wide * stretch, first);
  // Half of what one point of the rose covers so far out, as an angle.
  // Its tips are blunt, for a stone thinner than a hand would only be a shadow.
  const arm = (r) => {
    const wide = star && r < ends ? star.wide * tau * ((ends - r) / (ends - first)) ** 0.8 : 0;
    return wide * r > 0.14 ? wide : 0;
  };
  let r0 = first,
    n = 0;
  row.rings.forEach(([wide, long, ...dyes], m) => {
    const r1 = r0 + wide * stretch,
      share = tau / points,
      many = max(1, round((share * r1 - 2 * arm(r0) * r0) / long)),
      // A second row of stones never begins where the first one does.
      off = star ? 0 : (m * 0.37 * share) / many;
    for (let p = 0; p < points; p++) {
      const mid = p * share + off,
        i = arm(r0),
        o = i && (arm(r1) || 0.07 / r1);
      if (i > 0) for (const s of [-1, 1]) {
        const [q, w] = s < 0 ? [[mid - i, mid - o], [mid, mid]] : [[mid, mid], [mid + i, mid + o]];
        stone(q, w, r0, r1, star.dyes[s < 0 ? 0 : 1], ++n, m, { high: 0.012 });
      }
      for (let k = 0; k < many; k++) {
        const at = (t, w) => mid + w + ((share - 2 * w) * t) / many;
        stone([at(k, i), at(k, o)], [at(k + 1, i), at(k + 1, o)], r0, r1, dyes[(k + (many % 2 ? p
          : 0)) % dyes.length],
          ++n, m);
      }
    }
    r0 = r1;
  });
  band(deck - border, deck, row.border.slice(2), row.border[1], 20, { high: 0.035 });

  function band(from, to, dyes, long, m, how, seen = () => true) {
    const many = max(6, 2 * round((tau * to) / long / 2));
    for (let k = 0; k < many; k++) {
      const [a, c] = [k, k + 1].map((q) => ((q + 0.5 * (m % 2)) / many) * tau);
      if (seen((a + c) / 2)) stone([a, a], [c, c], from, to, dyes[k % dyes.length], ++n, m, how);
    }
  }

  /* Steps: down to the grass, as far as they can be seen, and up to the dais */

  const lowest = max(RISE, ...falls),
    fall = (a) => falls[round((a / tau) * falls.length) % falls.length] ?? 0.3;
  for (let k = 1; k <= lowest / RISE + 1; k++) band(deck + ((k - 1) * RISE) / slope,
    deck + (k * RISE) / slope, [row.steps],
    1.5, 30 + k, { high: -k * RISE, step: RISE }, (a) => fall(a) > (k - 1) * RISE - 0.06);
  DAIS.forEach(([r, high], k) => {
    const inner = DAIS[k - 1]?.[0] ?? 2.5;
    band(inner, r, k ? [row.dais] : [row.dais, row.dais, ['brass', 1.7]], k ? 1.3 : 1.05, 50 + k, { high,
      step: 0.2 });
  });
  const [[, top]] = DAIS;
  band(1.2, 2.5, [row.dais, row.rings[1][2]], 1.1, 60, { high: top });

  /* The last steps of every way that leads here, with a long point of the rose laid into them,
    or boards across */

  const flat = row.rings.filter(([wide]) => wide > 0.8),
    arrow = star?.dyes ?? row.border.slice(2),
    HALF = 2,
    EDGE = 0.42;
  for (const rows of plan.square.lanes ?? []) for (let k = 0; k + 1 < rows.length; k++) {
    const ends = [rows[k], rows[k + 1]],
      // Its point is widest at the steps and ends two rows before the way does.
      point = [k, k + 1].map((t) => 0.85 * max(0, 1 - t / (rows.length - 3)) ** 0.8),
      last = k + 2 === rows.length,
      dyes = flat[k % flat.length].slice(2),
      pick = (t) => dyes[(k + t) % dyes.length],
      // Between two lines, each told by its distance from the middle at either end of the row.
      tread = (from, to, paint, near = 0, off = 1) => {
        const wide = to[0] - from[0];
        slab((s, t) => {
          const [side, spot] = [mix(mix(from[0], from[1], t) + JOINT, mix(to[0], to[1], t) - JOINT, s),
            mix(near + 0.03, off - 0.03, t)],
            [x, z, y] = ends.map(([x, z, s, c, l, m, r]) => [x + c * side, z - s * side,
              side < 0 ? mix(m, l, -side / HALF) : mix(m, r, side / HALF)]).reduce((p, q) =>
              p.map((v, i) => mix(v, q[i], spot)));
          return [x, z, y + 0.06 + row.rough * 0.03 * (roll(n, k) - 0.6)];
        }, wide, off - near, paint, ++n, 70 + k, { step: last ? 0.15 : 0, turn: row.planks && wide > 1 });
      },
      far = [HALF - EDGE, HALF - EDGE],
      back = far.map((v) => -v),
      // One stone fills a narrow gap, two a wide one, and their joints never meet those of the next row.
      fill = (from, to, first) => {
        const cut = from.map((v, i) => mix(v, to[i], k % 2 ? 0.4 : 0.6));
        if (to[0] - from[0] < 0.95) return tread(from, to, pick(first));
        tread(from, cut, pick(first));
        tread(cut, to, pick(first + 1));
      };
    tread([-HALF, -HALF], back, row.border[2 + (k % 2)]);
    tread(far, [HALF, HALF], row.border[2 + (k % 2)]);
    if (last) tread(back, far, row.border[2]);
    else if (row.planks) for (const t of [0, 1, 2]) tread(back, far, pick(t), t / 3, (t + 1) / 3);
    else if (point[0] < 0.1) {
      fill(back, [0, 0], 0);
      fill([0, 0], far, 1);
    } else {
      const left = point.map((v) => -v);
      fill(back, left, 0);
      tread(left, [0, 0], arrow[0]);
      tread([0, 0], point, arrow[1]);
      fill(point, far, 1);
    }
    // Low lanterns lead the way in at night, left and right of it, over nobody's view.
    if (k % 3 === 1) for (const t of [-1, 1]) {
      const [x, z, s, c, l, , r] = ends[0],
        out = t * (HALF + 0.3);
      b.at(x + c * out, t < 0 ? l : r, z - s * out, 0, () => b.lightly(() => lantern(k)));
    }
  }
  // From some way off a phone keeps only the larger faces of what is slender, so its lanterns have few and
  // large ones.
  function lantern(k) {
    const [family, light, stuff] = row.border[2],
      how = { across: 1, ...(simple ? { sides: 4, list: b.fittings } : { sides: 8 }) },
      [foot, pane, hat] = simple
        ? [[[-0.36, 0.26], [0.12, 0.25]], [[0.12, 0.23], [0.62, 0.25]], [[0.59, 0.34], [0.88, 0.01]]]
        : [[[-0.25, 0.19], [0.1, 0.17], [0.16, 0.1]], [[0.15, 0.11], [0.28, 0.14], [0.42, 0.1]],
          [[0.4, 0.2], [0.47, 0.13], [0.55, 0.02]]];
    b.drum(dye(b, family, light, k), 0, 0, foot, { ...how, tile: surface[stuff ?? row.tile ?? 'rock'] });
    b.drum(dye(b, 'lamp', 1.9, k), 0, 0, pane, { ...how, tile: glow });
    b.drum(dye(b, 'roof', 1.7, k), 0, 0, hat, { ...how, tile: surface.rock });
    b.light(0, simple ? 0.37 : 0.3, 0, dye(b, 'lamp', 1.8, k));
  }

  /* Benches */

  const [family, light, stuff] = row.seat;
  for (let k = 0; k < 6; k++) {
    const mid = ((k + 0.5) / 6) * tau,
      half = 0.37,
      place = (a, r) => [r * sin(mid + a), r * cos(mid + a)],
      color = dye(b, family, light, k),
      paint = stuff ? surface.wood : surface.rock,
      seat = top + 0.45;
    // The seat is one rounded slab, a little hollow where people have always sat.
    const rim = [[2.66, seat - 0.12], [2.68, seat], [3, seat - 0.015], [3.3, seat], [3.34, seat - 0.05],
      [3.32, seat - 0.13]];
    for (let p = 0; p + 1 < rim.length; p++) b.sheet((u, v) => {
      const [r, y] = [0, 1].map((q) => mix(rim[p + 1][q], rim[p][q], v)),
        [x, z] = place(mix(-half, half, u), r);
      return [x, y, z];
    }, color, paint, { sub: [simple ? 2 : 4, 1], crop: stuff ? [0.03, 0.02 + p * 0.18, 0.97,
      0.18 + p * 0.18] : undefined,
      list: b.loose, tone: () => (p === 4 ? 0.8 : 1.06) });
    for (const s of [-1, 0, 1]) {
      const [x, z] = place(s * half * 0.8, 3);
      b.at(x, top, z, mid + s * half * 0.8, () => b.lightly(() => b.box(dye(b, stuff ? 'rock' : family,
        light - 0.4, k),
        0, -0.02, 0, 0.3, 0.36, 0.46, { tile: surface.rock, top: [0.24, 0.52], lid: false })));
    }
  }

  // Between them stand urns with whatever flowers here.
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * tau;
    b.at(3.5 * sin(a), top, 3.5 * cos(a), a, () => b.lightly(() => urn(b, k, 0.95)));
  }

  /* What grows in the joints */

  if (simple || row.sprout === 'none') return;
  const grass = row.sprout === 'grass';
  for (let k = 0; k < (grass ? 46 : 22); k++) {
    const a = roll(k, 70) * tau,
      r = mix(5.4, deck - 0.4, roll(k, 71) ** 0.7);
    if (grass && k % 3) {
      const [x, z] = [r * sin(a), r * cos(a)];
      for (let j = 0; j < 4; j++) b.sweep([[x + 0.05 * sin(j * 1.6), -0.03, z + 0.05 * cos(j * 1.6), 0.014],
        [x + 0.09 * sin(j * 1.6), 0.09 + 0.05 * roll(k, j), z + 0.09 * cos(j * 1.6), 0.011],
        [x + 0.16 * sin(j * 1.6), 0.15 + 0.07 * roll(k, j), z + 0.16 * cos(j * 1.6), 0.003]],
      dye(b, 'leaf', 2 + 0.6 * roll(j, k), k), { sides: 3, tile: surface.leaves });
    } else lump(b, dye(b, 'moss', 1.5 + roll(k, 3), k), r * sin(a), -0.01, r * cos(a), 0.3 + 0.35 * roll(k,
      4), 0.07,
      0.25 + 0.2 * roll(k, 5), { tile: surface.moss, sides: 7, rows: 3, yaw: a });
  }
}
