import * as T from './lib/three.module.min.js';
import { cell } from './wardrobe.js';
import { add, cross, dot, unit, within } from './tailor.js';

// THE SMITHY
//
// Armour is beaten into smooth curves and only creases where its borders begin. A slate is a bent plate
// inside a broad raised border. A hoop is a flat band around a limb. Each is lit twice: once by its normals
// and once by `tone`, which paints a bright worn edge, a middle and a dark seam onto every bevel.
const { hypot, max, min } = Math;
const minus = (a, b) => add(a, b, -1);
const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
export const normalOf = ([a, b, c, d]) => {
  // Corners run down the left side and back up the right one, as seen from outside.
  const n = d ? cross(minus(c, a), minus(d, b)) : cross(minus(b, a), minus(c, a));
  return hypot(...n) < 1e-9 ? [0, 1, 0] : unit(n);
};

// Flat facets of three or four corners, each { p, t, s, n }: places, paint coordinates, light and an optional
// normal for each corner.
export function facets(list) {
  const position = [],
    normal = [],
    uv = [],
    tone = [],
    index = [];
  for (const { p, t, s, n } of list) {
    const flat = normalOf(p),
      i = position.length / 3;
    p.forEach((at, k) => {
      position.push(...at);
      normal.push(...(n ? n[k] : flat));
      uv.push(...t[k]);
      tone.push(s[k]);
    });
    // Where two corners meet there is nothing to draw.
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]])
      if (p[c] && min(far(p[a], p[b]), far(p[b], p[c]), far(p[c], p[a])) > 1e-5)
        index.push(i + a, i + b, i + c);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  g.setIndex(index);
  return g;
}

const brim = cell('brim');
// Four short lengths of border are painted side by side, each with a rivet in the middle.
const brimAt = (i, along, across) => [
  brim.x + brim.w * (((i * 7) % 4) + 0.5 + max(-0.5, min(0.5, along))) * 0.25,
  brim.y + brim.h * across,
];
// The profile of a border from its outer edge inward: [share of its width, share of its height, paint,
// light].
const moulding = [
  [0, -0.6, 0.02, 0.62],
  [0.17, 1, 0.22, 1.3],
  [0.8, 0.94, 0.86, 0.92],
  [1, -0.15, 1, 0.42],
];
// How far along such a strip each corner of a ring lies: out on one side and back on the other.
function alongStrip(line, ring) {
  const n = line.length,
    inner = ring.flatMap(([r], i) => (r ? [] : [i])),
    start = inner[inner.length >> 1],
    at = Array(n);
  let d = 0;
  for (let k = 0; k < n; k++) {
    const i = (start + k) % n;
    at[i] = d;
    d += far(line[i], line[(i + 1) % n]);
  }
  return at.map((v) => 1 - Math.abs(1 - (2 * v) / d));
}
// A raised border along a ring of points. `ups` faces outward there and `into` leads toward the middle. It
// bends smoothly with the plate and turns sharply only at real corners. `strip` is a cell with a border of
// its own, painted along its length from the middle of the inner edge to the middle of the rim. Without one
// the common border repeats.
function frame(line, ups, into, wide, high, hidden, ring, strip) {
  const n = line.length,
    list = [],
    at = (k, [w, h]) => add(add(line[k], into[k], w * wide), ups[k], h * high);
  const sides = line.map((_, i) => {
    const j = (i + 1) % n;
    if (far(line[i], line[j]) < 0.002 || (hidden && hidden(ring[i]) && hidden(ring[j]))) return null;
    const strips = moulding.slice(1).map((b, m) => {
      const a = moulding[m];
      return normalOf([at(i, a), at(i, b), at(j, b), at(j, a)]);
    });
    return { i, j, along: unit(minus(line[j], line[i])), strips };
  });
  const run = strip && alongStrip(line, ring);
  // The corner `k` of the length that begins at corner `i`.
  const paint = (i, k, half, across) =>
    strip ? within(strip, run[k], across) : brimAt(i, k === i ? -half : half, across);
  const blend = (here, there, m) =>
    there && dot(here.along, there.along) > 0.72
      ? unit(add(here.strips[m], there.strips[m]))
      : here.strips[m];
  sides.forEach((side, i) => {
    if (!side) return;
    const { j } = side,
      half = (0.5 * far(line[i], line[j])) / wide / 2.7;
    for (let m = 0; m < moulding.length - 1; m++) {
      const [a, b] = [moulding[m], moulding[m + 1]],
        [first, last] = [blend(side, sides[(i + n - 1) % n], m), blend(side, sides[j], m)];
      list.push({
        p: [at(i, a), at(i, b), at(j, b), at(j, a)],
        n: [first, first, last, last],
        t: [
          paint(i, i, half, a[2]),
          paint(i, i, half, b[2]),
          paint(i, j, half, b[2]),
          paint(i, j, half, a[2]),
        ],
        // The flat of the border darkens toward its seam. Its bevel catches the sky.
        s: [a[3], b[3], b[3], a[3]],
      });
    }
  });
  return facets(list);
}

const over = ([a, b, c, d]) => [a, d, c, b];
// A bent plate. `at(s, u)` places its outer face: s runs from the inner edge to the rim, u from back to front
// on the actor's left. `rows` and `cols` list where it is bent. `tucked` leaves out the border along an inner
// edge that lies under another plate, and `lined` closes the inside.
export function slate(
  at,
  {
    rows = [0, 0.5, 1],
    cols = [0, 0.3, 0.7, 1],
    wide = 0.045,
    high = 0.016,
    region,
    tone,
    tucked = false,
    lined = 0,
    strip,
  } = {},
) {
  const points = rows.map((s) => cols.map((u) => at(s, u))),
    R = rows.length - 1,
    C = cols.length - 1;
  const quad = (r, c) => [points[r][c + 1], points[r + 1][c + 1], points[r + 1][c], points[r][c]];
  const flat = rows.slice(1).map((_, r) => cols.slice(1).map((_, c) => normalOf(quad(r, c))));
  const round = points.map((row, r) =>
    row.map((_, c) => {
      let sum = [0, 0, 0];
      for (const i of [r - 1, r]) for (const j of [c - 1, c]) if (flat[i]?.[j]) sum = add(sum, flat[i][j]);
      return unit(sum);
    }),
  );
  // The painted seam around a plate should show just inside its border, so the picture is drawn a little
  // small.
  const length = (line) => line.slice(1).reduce((sum, p, i) => sum + far(p, line[i]), 0),
    tight = (long) => 1 / max(0.6, 1 - (1.7 * wide) / max(long, 1e-3));
  const [kx, ky] = [length(points[R >> 1]), length(points.map((row) => row[C >> 1]))].map(tight);
  const paint = (r, c) => {
    let x = 0.5 + (0.5 - cols[c]) * kx,
      y = 0.5 + (rows[r] - 0.5) * ky;
    // A cell with a border of its own has other pictures right beside it.
    if (strip) [x, y] = [x, y].map((v) => min(1, max(0, v)));
    return region ? [region.x + region.w * x, region.y + region.h * y] : [x, y];
  };
  const list = [];
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      const corners = [
        [r, c + 1],
        [r + 1, c + 1],
        [r + 1, c],
        [r, c],
      ];
      list.push({
        p: corners.map(([i, j]) => points[i][j]),
        n: corners.map(([i, j]) => round[i][j]),
        t: corners.map(([i, j]) => paint(i, j)),
        s: corners.map(([i, j]) => tone?.(rows[i], cols[j]) ?? 1),
      });
    }
  const inside =
    lined &&
    facets(
      list.map(({ p, n, t }) => ({
        // Turned over about the same diagonal, so that a warped facet and its lining never cross.
        p: over(p.map((at, k) => add(at, n[k], -lined))),
        n: over(n.map((v) => v.map((x) => -x))),
        t: over(t),
        s: [1.15, 0.9, 0.9, 1.15],
      })),
    );
  // Walk once around the outside: along the rim, up the front, back along the inner edge and down.
  const ring = [
    ...cols.map((_, c) => [R, c]),
    ...rows.slice(1, -1).map((_, i) => [R - 1 - i, C]),
    ...cols.map((_, c) => [0, C - c]),
    ...rows.slice(1, -1).map((_, i) => [i + 1, 0]),
  ].filter(([r, c], i, all) => {
    // Rows that close to a point would leave borders without length.
    const [q, d] = all[(i + 1) % all.length];
    return far(points[r][c], points[q][d]) > 0.004;
  });
  const line = ring.map(([r, c]) => points[r][c]),
    ups = ring.map(([r, c]) => round[r][c]),
    n = line.length;
  const into = line.map((p, i) => {
    const before = unit(minus(p, line[(i + n - 1) % n])),
      after = unit(minus(line[(i + 1) % n], p));
    const [a, b] = [before, after].map((d) => unit(cross(d, ups[i])));
    // Mitred corners reach further in, up to a limit.
    const k = 1 / max(0.45, 1 + dot(a, b));
    return add(a, b).map((v) => v * k);
  });
  return {
    face: facets(list),
    frame: wide ? frame(line, ups, into, wide, high, tucked && (([r]) => r === 0), ring, strip) : null,
    inside,
    line,
    ups,
  };
}

// Skin stretched over rows of points, smooth along every row. Rows run down and columns to the right as seen
// from outside. `sharp(r)` marks the rows that keep a hard edge, and `closed` joins the last column to the
// first.
export function loft(grid, { t, s = () => 1, sharp = () => true, closed = true } = {}) {
  const rows = grid.length - 1,
    cols = grid[0].length - 1;
  const flat = Array.from({ length: rows }, (_, r) =>
    Array.from(
      { length: cols },
      (_, c) => normalOf([grid[r][c], grid[r + 1][c], grid[r + 1][c + 1], grid[r][c + 1]]),
    ),
  );
  const along = (r, c) => {
    const [a, b] = closed ? [(c + cols - 1) % cols, c % cols] : [max(0, c - 1), min(cols - 1, c)];
    return add(flat[r][a], flat[r][b]);
  };
  const facing = (r, c, strip) => {
    const other = r === strip ? strip - 1 : strip + 1;
    return unit(sharp(r) || !flat[other] ? along(strip, c) : add(along(strip, c), along(other, c)));
  };
  const list = [];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const corners = [
        [r, c],
        [r + 1, c],
        [r + 1, c + 1],
        [r, c + 1],
      ];
      list.push({
        p: corners.map(([i, k]) => grid[i][k]),
        n: corners.map(([i, k]) => facing(i, k, r)),
        t: corners.map(([i, k]) => t(i, k, c)),
        s: corners.map(([i, k]) => s(i, k)),
      });
    }
  return facets(list);
}

// A flat band around a limb or trunk, between two rows of `at(v, u, lift)`. Heights may vary with u. With a
// `bevel`, a share of its width, it swells there.
export function hoop(at, v0, v1, { cols = 12, lift = 0.02, high = 0.014, bevel, region, times = 0 } = {}) {
  const of = (v, u) => (typeof v === 'function' ? v(u) : v);
  // Along the band's width, its height, its paint and the light on it.
  const rows = [
    [0, 0, 0, 0.55],
    [0.03, 1, 0.12, 1.25],
    ...(bevel ? [[bevel, 1.12, 0.28, 1.2]] : []),
    [0.9, 1.05, 0.9, 0.72],
    [1, 0, 1, 0.4],
  ];
  const grid = rows.map(([k, h]) =>
    Array.from({ length: cols + 1 }, (_, c) => {
      const u = c / cols,
        a = of(v0, u);
      return at(a + (of(v1, u) - a) * k, u, of(lift, u) + h * high - 0.004);
    }),
  );
  const scale = far(grid[1][0], grid.at(-2)[0]) * 2.7 || 0.1;
  return loft(grid, {
    t: (r, c, from) => {
      // Painted cells go around once, or `times` over, back and forth.
      if (region) {
        const round = times ? 1 - Math.abs(1 - (((c / cols) * times) % 2)) : c / cols;
        return within(region, round, rows[r][2]);
      }
      const half = (0.5 * far(grid[1][from], grid[1][from + 1])) / scale;
      return brimAt(from, c === from ? -half : half, rows[r][2]);
    },
    s: (r) => rows[r][3],
  });
}

// A raised band of metal or a strap along a path. `out` lists the way that faces away from the body at every
// point. Its paint runs along `region` once every `whole` metres and back again, so that no seam ever shows.
export function ribbon(path, out, wide, high, { region, closed = false, from = 0, whole = 1 } = {}) {
  const n = path.length - 1,
    at = (i) => (closed ? path[(i + n) % n] : path[min(n, max(0, i))]);
  const down = path.map((_, i) => unit(cross(minus(at(i + 1), at(i - 1)), out[i])));
  const rows = [
    [-0.5, -0.4, 0, 0.6],
    [-0.42, 1, 0.12, 1.12],
    [0.42, 1, 0.88, 0.96],
    [0.5, -0.4, 1, 0.5],
  ];
  const grid = rows.map(([w, h]) => path.map((p, i) => add(add(p, down[i], w * wide), out[i], h * high)));
  const along = [from];
  for (let i = 1; i <= n; i++) along[i] = along[i - 1] + far(path[i], path[i - 1]) / whole;
  return loft(grid, {
    closed,
    t: (r, c) => within(region, 1 - Math.abs(1 - (along[c] % 2)), rows[r][2]),
    s: (r) => rows[r][3],
  });
}
// The same along points [v, u] of the body. `at` is trunkAt, armAt or legAt.
export const track = (at, points, lift, wide, high, options) =>
  ribbon(
    points.map(([v, u]) => at(v, u, lift)),
    points.map(([v, u]) => unit(minus(at(v, u, lift + 0.02), at(v, u, lift)))),
    wide,
    high,
    options,
  );

// A combed fringe along a line: broad pointed locks side by side, joined at the root like the edge of a hide.
// `way(i)` is where one points and how far, and `ups(i)` faces out of it. Four locks are painted in `region`.
export function fringe(line, way, region, { seed = 0, ups } = {}) {
  const list = [],
    n = line.length - 1,
    wave = (i) => Math.sin(i * 7.3 + seed * 3.1);
  const outward = (i) => ups?.(i) ?? unit(cross(minus(line[i + 1], line[i]), way(i + 0.5)));
  // The notch between two locks.
  const notch = (i) => add(line[i], way(i), 0.5 + 0.12 * wave(i * 1.7 + 2));
  for (let i = 0; i < n; i++) {
    const w = wave(i),
      [a, b] = [line[i], line[i + 1]],
      side = minus(b, a),
      hang = way(i + 0.5),
      long = hypot(...hang),
      out = outward(i);
    const [ra, rb] = [a, b].map((p) => add(p, hang, -0.16)),
      ridge = add(add(add(a, side, 0.5 + 0.12 * w), hang, 0.38), out, 0.13 * long),
      tip = add(add(a, side, 0.5 + 0.42 * w), hang, 1 + 0.26 * wave(i + 5));
    // Each lock is round: it faces a little to either side along its edges.
    const lean = (k) => unit(add(out, unit(side), 0.55 * k)),
      x = (((i * 3 + seed) % 4) + 4) % 4,
      uv = (u, v) => [region.x + (region.w * (x + u)) / 4, region.y + region.h * v];
    const knots = {
      ra: [ra, uv(0.04, 0), 0.5, lean(-1)],
      rb: [rb, uv(0.96, 0), 0.5, lean(1)],
      na: [notch(i), uv(0.04, 0.5), 0.8, lean(-1)],
      nb: [notch(i + 1), uv(0.96, 0.5), 0.74, lean(1)],
      ridge: [ridge, uv(0.5, 0.42), 1.02, out],
      tip: [tip, uv(0.5, 1), 1.2, out],
    };
    for (const names of [
      ['ra', 'na', 'ridge'],
      ['na', 'tip', 'ridge'],
      ['tip', 'nb', 'ridge'],
      ['nb', 'rb', 'ridge'],
      ['rb', 'ra', 'ridge'],
    ]) {
      const corners = names.map((name) => knots[name]);
      if (dot(normalOf(corners.map(([p]) => p)), out) < 0) corners.reverse();
      list.push({
        p: corners.map(([p]) => p),
        t: corners.map(([, t]) => t),
        s: corners.map(([, , s]) => s),
        n: corners.map(([, , , v]) => v),
      });
    }
  }
  return facets(list);
}

// A plate cast in one piece, for paint that already shows its border, its light and its wear. `at(s, u)`
// places the outer face as for a slate, but `region` is painted from edge to edge, its left at u = 0 unless
// `turned`. `lip` raises the borders by that much and `band` tells how broad they are painted, as shares of
// the plate at its top, right, bottom and left. `thick` is the height of the wall around it, `fold(u)` where
// on the picture a column lies and `shut` lists sides without a wall: 'top', 'right', 'bottom' or 'left'.
export function cast(
  at,
  {
    rows = [0, 0.5, 1],
    cols = [0, 0.5, 1],
    lip = 0,
    band = [0, 0, 0, 0],
    thick = 0.02,
    region,
    turned = false,
    fold = (u) => u,
    tone = () => 1,
    shut = [],
    crease = 0.78,
  } = {},
) {
  // Every raised border needs two more lines: its crest and the foot of its inner slope.
  const [top, right, bottom, left] = band,
    lines = (marks, near, far) =>
      [
        ...(near ? [0, near * 0.72, near * 1.06] : []),
        ...(far ? [1 - far * 1.06, 1 - far * 0.72, 1] : []),
        ...marks.filter((m) => m >= (near && near * 1.3) && m <= 1 - (far && far * 1.3)),
      ].sort((a, b) => a - b);
  const vs = lines(rows, top, bottom),
    us = lines(cols, left, right),
    R = vs.length - 1,
    C = us.length - 1;
  const raised = (v, u) =>
    (top && v < top * 0.9) ||
    (bottom && v > 1 - bottom * 0.9) ||
    (left && u < left * 0.9) ||
    (right && u > 1 - right * 0.9);
  const flat = vs.map((v) => us.map((u) => at(v, u)));
  const facing = (r, c) =>
    normalOf([
      flat[max(0, r - 1)][max(0, c - 1)],
      flat[min(R, r + 1)][max(0, c - 1)],
      flat[min(R, r + 1)][min(C, c + 1)],
      flat[max(0, r - 1)][min(C, c + 1)],
    ]);
  const ups = flat.map((row, r) => row.map((_, c) => facing(r, c))),
    points = flat.map((row, r) =>
      row.map((p, c) => (lip && raised(vs[r], us[c]) ? add(p, ups[r][c], lip) : p)),
    );
  const paint = (r, c) => within(region, turned ? 1 - fold(us[c]) : fold(us[c]), vs[r]);
  const faces = [];
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      const ids = [
        [r, c],
        [r + 1, c],
        [r + 1, c + 1],
        [r, c + 1],
      ];
      faces.push({ ids, p: ids.map(([i, k]) => points[i][k]) });
    }
  for (const face of faces) face.n = normalOf(face.p);
  // Facets share their light wherever the plate only bends, and part where it is creased.
  const around = new Map();
  for (const face of faces)
    for (const id of face.ids) {
      const key = id.join();
      around.set(key, [...(around.get(key) ?? []), face.n]);
    }
  const list = faces.map(({ ids, p, n }) => ({
    p,
    n: ids.map(
      (id) => unit(
        around.get(id.join()).reduce((sum, m) => (dot(m, n) > crease ? add(sum, m) : sum), [0, 0, 0]),
      ),
    ),
    t: ids.map(([r, c]) => paint(r, c)),
    s: ids.map(([r, c]) => tone(vs[r], us[c])),
  }));
  // The wall, once around the outside, as seen from there.
  const along = (n, place) => Array.from({ length: n + 1 }, (_, i) => place(i)),
    walls = {
      top: along(C, (c) => [0, C - c]),
      left: along(R, (r) => [r, 0]),
      bottom: along(C, (c) => [R, c]),
      right: along(R, (r) => [R - r, C]),
    };
  if (thick)
    for (const [side, ring] of Object.entries(walls)) {
      if (shut.includes(side)) continue;
      for (let i = 0; i < ring.length - 1; i++) {
        const [a, b] = [ring[i], ring[i + 1]],
          [A, B] = [a, b].map(([r, c]) => points[r][c]);
        if (far(A, B) < 0.002) continue;
        const [a2, b2] = [a, b].map(([r, c]) => add(points[r][c], ups[r][c], -thick - lip));
        list.push({
          p: [A, a2, b2, B],
          t: [paint(...a), paint(...a), paint(...b), paint(...b)],
          s: [0.8, 0.3, 0.3, 0.8],
        });
      }
    }
  return facets(list);
}
