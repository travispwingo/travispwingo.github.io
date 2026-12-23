import * as T from './lib/three.module.min.js';
import { surface } from './paint.js';

// The workbench where people are dressed. Every builder returns plain geometry with positions, normals, paint
// coordinates and `tone`, light brushed straight onto the mesh. Limbs are always made for the side where x is
// positive, then reflected with `mirror`.
const { lerp, clamp, smoothstep } = T.MathUtils;
const { sin, cos, PI, abs, sign, hypot, max, min } = Math;

export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const minus = (a, b) => add(a, b, -1);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (a) => {
  const l = hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const mix = (a, b, t) => a.map((n, i) => lerp(n, b[i], t));
// `ease` rises from 0 at `lo` to 1 at `hi`, which must be the greater one. `fade` falls from 1 to 0.
export const ease = (lo, hi, v) => smoothstep(v, lo, hi);
export const fade = (lo, hi, v) => 1 - smoothstep(v, lo, hi);
// Read a table of [key, value, ...] rows at any key between them.
export function look(table, key) {
  let i = 0;
  while (i < table.length - 2 && key > table[i + 1][0]) i++;
  const [a, b] = [table[i], table[i + 1]];
  return mix(a, b, clamp((key - a[0]) / (b[0] - a[0]), 0, 1)).slice(1);
}
const of = (value, ...at) => (typeof value === 'function' ? value(...at) : value);
export const within = (region, u, v) =>
  region ? [region.x + region.w * clamp(u, 0, 1), region.y + region.h * clamp(v, 0, 1)] : [u, v];

// A grid of cloth. `draw(v, u, row, column)` places each knot: `p` its position, `t` its paint coordinates,
// `s` the light on it and `n` its normal, which is worked out when absent. Rows run down and columns run to
// the right as seen from outside.
export function weave(rows, cols, draw, { hard = false } = {}) {
  const position = [],
    normal = [],
    uv = [],
    tone = [],
    index = [];
  for (let r = 0; r <= rows; r++)
    for (let c = 0; c <= cols; c++) {
      const { p, n, t = [c / cols, r / rows], s = 1 } = draw(r / rows, c / cols, r, c);
      position.push(...p);
      uv.push(...t);
      tone.push(s);
      if (n) normal.push(...n);
      if (r === rows || c === cols) continue;
      const i = r * (cols + 1) + c,
        j = i + cols + 1;
      index.push(i, j, i + 1, i + 1, j, j + 1);
    }
  return assemble(position, uv, tone, index, normal.length ? normal : null, hard);
}
function assemble(position, uv, tone, index, normal, hard) {
  // Drop slivers where a row closes to a point.
  const at = (i, k) => position[i * 3 + k],
    same = (i, j) => abs(at(i, 0) - at(j, 0)) + abs(at(i, 1) - at(j, 1)) + abs(at(i, 2) - at(j, 2)) < 1e-5;
  const kept = [];
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
    if (!same(a, b) && !same(b, c) && !same(a, c)) kept.push(a, b, c);
  }
  let g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  g.setIndex(kept);
  if (hard) g = g.toNonIndexed();
  if (normal) g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  else g.computeVertexNormals();
  if (!hard && !normal) smooth(g);
  return g;
}
// Share one normal between all knots at the same place, so seams and tips never show.
function smooth(g) {
  const { position, normal } = g.attributes,
    sums = new Map(),
    keys = [];
  for (let i = 0; i < position.count; i++) {
    const key = [0, 1, 2].map((k) => Math.round(position.array[i * 3 + k] * 5000)).join();
    keys.push(key);
    const sum = sums.get(key) ?? [0, 0, 0];
    for (let k = 0; k < 3; k++) sum[k] += normal.array[i * 3 + k];
    sums.set(key, sum);
  }
  keys.forEach((key, i) => normal.setXYZ(i, ...unit(sums.get(key))));
}
// The same piece for the other side of the body.
export function mirror(g) {
  const out = g.clone();
  for (const name of ['position', 'normal']) {
    const { array } = out.attributes[name];
    for (let i = 0; i < array.length; i += 3) array[i] *= -1;
  }
  if (out.index) out.index.array.reverse();
  else
    for (const { array, itemSize: n } of Object.values(out.attributes))
      for (let i = 0; i < array.length; i += 3 * n)
        for (let k = 0; k < n; k++) [array[i + k], array[i + n + k]] = [array[i + n + k], array[i + k]];
  return out;
}

// ——— Clothes that follow the flesh ———
// Each row says where its rays start and how far above the skin the cloth hangs.
function wrap(flesh, rows, cols, region, ray) {
  return weave(rows.length - 1, cols, (_, u, r) => {
    const row = rows[r],
      v = of(row.v, u),
      { from, way } = ray(v, u),
      lift = of(row.lift ?? 0.006, u);
    const p = add(from, way, flesh.leave(from, way, lift));
    return {
      p,
      n: row.crisp ? undefined : flesh.facing(...p, 0.01),
      t: within(region, u, of(row.paint ?? v, u, v)),
      s: of(row.tone ?? 1, u),
    };
  });
}
// Heights on the trunk, matching how torsos are painted: 0 collar, .36 below the chest, .64 waist, 1 crotch.
function levels({ joints: j }) {
  const ribs = j.chest[1],
    tall = j.arm[1] - ribs,
    origin = ribs + tall * 0.6;
  return [
    [0, origin, 1.14],
    [0.07, origin, 0.92],
    [0.13, origin, 0.6],
    [0.19, origin, 0.28],
    [0.25, origin, 0],
    [0.36, ribs + tall * 0.14, 0],
    [0.46, ribs - (ribs - j.spine[1]) * 0.35, 0],
    [0.64, j.spine[1], 0],
    [0.8, lerp(j.spine[1], j.hips[1], 0.62), 0],
    [1, j.hips[1] - 0.09, 0],
    [1.2, j.hips[1] - 0.2, 0],
  ];
}
export const heightOf = (a, v) => look(levels(a), v)[0];
// The middle of the trunk at any height, and the way out of it. Turns run from the spine past the actor's
// right, front and left, and back.
function trunkRay(a) {
  const table = levels(a),
    { joints: j } = a;
  return (v, u) => {
    const [y, pitch] = look(table, v),
      turn = (u - 0.5) * 2 * PI;
    const deep = look(
      [
        [j.hips[1], j.hips[2]],
        [j.chest[1], j.chest[2]],
        [j.arm[1], j.chest[2] - 0.01],
        [j.neck[1], j.neck[2] - 0.01],
      ],
      y,
    )[0];
    return {
      from: [0, y, deep],
      way: [sin(turn) * cos(pitch), sin(pitch), cos(turn) * cos(pitch)],
    };
  };
}
export const bodice = (a, rows, cols, region) => wrap(a.torso, rows, cols, region, trunkRay(a));
// Limbs share one scheme: an axis through their joints, 0 at the first, 1 at the second and 2 at the third.
function limbRay(axis) {
  const spans = axis.slice(1).map((b, i) => unit(minus(b, axis[i])));
  return (t, u) => {
    const s = clamp(t + 1, 0, axis.length - 1.001),
      i = Math.floor(s),
      f = s - i;
    const from = mix(axis[i], axis[i + 1], f);
    // Turn the ring gradually while it passes a joint.
    const next = spans[min(i + 1, spans.length - 1)],
      last = spans[max(i - 1, 0)];
    const down = unit(
      f > 0.7
        ? mix(spans[i], next, (f - 0.7) / 0.6)
        : f < 0.3
          ? mix(spans[i], last, (0.3 - f) / 0.6)
          : spans[i],
    );
    const out = unit(add([1, 0, 0], down, -down[0])),
      front = cross(down, out),
      turn = u * 2 * PI;
    return { from, way: add(front.map((n) => n * sin(turn)), out, -cos(turn)) };
  };
}
function armRay(a) {
  const { arm: s, fore: e, hand: w } = a.joints,
    g = a.girth;
  // The axis dips all the way from the collarbone, so that no row of the shoulder twists against the next.
  return limbRay([[s[0] - g.delt * 0.95, s[1] + g.delt * 0.2, s[2]], s, e, w]);
}
function legRay(a) {
  const { leg: h, shin: k, foot: f } = a.joints;
  return limbRay([[h[0], h[1] + 0.12, h[2]], h, k, f]);
}
// Places anything on the body: how far along the limb, how far around it and how far above the skin.
const over = (flesh, ray) => (v, u, lift) => {
  const { from, way } = ray(v, u);
  return add(from, way, flesh.leave(from, way, lift));
};
export const onTrunk = (a) => over(a.torso, trunkRay(a));
export const onArm = (a) => over(a.arm, armRay(a));
export const onLeg = (a) => over(a.leg, legRay(a));
// Columns run from the inner seam over the front, the outer side and the back.
export function sleeve(a, rows, cols, region) {
  const paint = (u, v) => clamp(v / 2, 0, 1);
  return wrap(
    a.arm,
    rows.map((row) => ({ paint, ...row })),
    cols,
    region,
    armRay(a),
  );
}
export function legging(a, rows, cols, region) {
  const paint = (u, v) => clamp(v < 1 ? v * 0.45 : 0.45 + (v - 1) * 0.55, 0, 1);
  return wrap(
    a.leg,
    rows.map((row) => ({ paint, ...row })),
    cols,
    region,
    legRay(a),
  );
}

// ——— Free shapes ———
// Pull a smooth curve through a few points.
export function curve(points, steps = 4, closed = false) {
  const n = points.length,
    at = (i) => (closed ? points[(i + n) % n] : points[clamp(i, 0, n - 1)]);
  const out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++)
    for (let k = 0; k < steps; k++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)],
        t = k / steps;
      out.push(
        b.map(
          (_, m) =>
            0.5 *
            (2 * b[m] +
              (c[m] - a[m]) * t +
              (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t +
              (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3),
        ),
      );
    }
  if (!closed) out.push([...at(n - 1)]);
  return out;
}
// Anything long and round: trims, straps, horns, fingers and locks of hair. `size` is a radius or
// [width, depth] at 0 to 1 along the path, `up` points out of its flat face and `span` picks the strands.
export function cord(
  path,
  size,
  { sides = 6, up = [0, 0, 1], closed = false, caps = true, region, span = [0, 1], tone, round = 1 } = {},
) {
  const n = path.length,
    rings = [];
  for (let i = 0; i < n; i++) {
    const prev = closed ? path[(i - 1 + n) % n] : path[max(0, i - 1)],
      next = closed ? path[(i + 1) % n] : path[min(n - 1, i + 1)];
    const along = unit(minus(next, prev)),
      lead = of(up, i / (n - 1), i);
    const side = unit(cross(along, lead)),
      face = cross(side, along);
    const t = i / (closed ? n : n - 1);
    const s = of(size, t);
    rings.push({ at: path[i], side, face, wide: s[0] ?? s, deep: s[1] ?? s, t });
  }
  if (closed) rings.push({ ...rings[0], t: 1 });
  else if (caps) {
    rings.unshift({ ...rings[0], wide: 0, deep: 0 });
    rings.push({ ...rings.at(-1), wide: 0, deep: 0 });
  }
  const power = (n) => sign(n) * abs(n) ** round;
  return weave(rings.length - 1, sides, (_, u, r) => {
    const { at, side, face, wide, deep, t } = rings[r],
      turn = (0.5 - u) * 2 * PI,
      x = power(sin(turn)),
      z = power(cos(turn));
    return {
      p: add(add(at, side, x * wide), face, z * deep),
      t: within(region, lerp(span[0], span[1], abs(u * 2 - 1)), t),
      s: of(tone ?? 1, t, z),
    };
  });
}
// A bevelled plate cut from an outline of [x, y] corners, facing +z with its back at 0.
export function plaque(outline, deep, { bevel = 0.25, region, dome = 0 } = {}) {
  const n = outline.length,
    xs = outline.map(([x]) => x),
    ys = outline.map(([, y]) => y);
  const [x0, x1, y0, y1] = [min(...xs), max(...xs), min(...ys), max(...ys)],
    [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const area = outline.reduce((sum, [x, y], i) => {
    const [a, b] = outline[(i + 1) % n];
    return sum + x * b - a * y;
  }, 0);
  // Corners run clockwise as seen from the front, so that rows can run from the middle outward.
  const ring = area > 0 ? [...outline].reverse() : outline;
  const layers = [
    [0, deep + dome],
    [1 - bevel, deep],
    [1, deep * 0.45],
    [1, 0],
  ];
  return weave(
    layers.length - 1,
    n,
    (_, u, r, c) => {
      const [x, y] = ring[(n - (c % n)) % n],
        [k, z] = layers[r];
      const at = [cx + (x - cx) * k, cy + (y - cy) * k];
      return { p: [...at, z], t: within(region, (at[0] - x0) / (x1 - x0), (y1 - at[1]) / (y1 - y0)) };
    },
    { hard: true },
  );
}
// Hanging cloth: a skirt or robe around both legs. Rows are [height, half width, half depth, forward].
export function gown(
  rows,
  cols,
  region,
  { folds = 7, deep = 0.05, from = 0, to = 1, open = 0, broad = 1 } = {},
) {
  return weave(
    rows.length - 1,
    cols,
    (v, u, r) => {
      const [y, w, d, z = 0] = rows[r],
        turn = (u - 0.5) * (2 * PI - open);
      const wave = 0.65 * cos(turn * folds) + 0.35 * cos(turn * Math.round(folds * 1.7) + 1.3),
        swell = 1 + deep * v * wave;
      // The front panel takes up the middle fifth of the paint. On broad hips it covers fewer of the columns.
      const k = abs(u - 0.5),
        edge = 0.13 / broad,
        x = k < edge ? k * broad : lerp(0.13, 0.5, (k - edge) / (0.5 - edge));
      return {
        p: [w * swell * sin(turn), y, z + d * swell * cos(turn)],
        t: within(region, u < 0.5 ? 0.5 - x : 0.5 + x, lerp(from, to, v)),
        s: 0.94 + 0.2 * v * wave - 0.06 * v,
      };
    },
  );
}
// A panel hanging before or behind the legs, or a cloak. `draw(u, v)` places it, with u from -1 to 1 across.
// It lists the point, the light on it and how far down the picture it is.
export const panel = (rows, cols, region, draw) =>
  weave(rows, cols, (v, u, r, c) => {
    const [x, y, z, s, down = v] = draw(u * 2 - 1, v, r, c);
    return { p: [x, y, z], t: within(region, u, down), s };
  });

// One pointed plate, bowed along its spine. `path` runs from root to tip and `wide` is its half width.
export function frond(path, wide, up, region, { cup = 0.35, rows = 7 } = {}) {
  const line = curve(path, Math.ceil(rows / (path.length - 1))),
    n = line.length - 1;
  return panel(n, 4, region, (u, v) => {
    const i = Math.round(v * n),
      along = unit(add(line[Math.min(n, i + 1)], line[max(0, i - 1)], -1));
    const side = unit([
      along[1] * up[2] - along[2] * up[1],
      along[2] * up[0] - along[0] * up[2],
      along[0] * up[1] - along[1] * up[0],
    ]);
    const w = wide * sin(PI * (0.14 + 0.86 * v) ** 0.8) ** 0.75;
    const p = add(add(line[i], side, u * w), up, -cup * w * u * u);
    return [...p, 1];
  });
}

// ——— Hands ———
// A hand hanging from the wrist, palm toward the thigh. `curl` runs from an open hand at 0 to a fist at 1.
// Everything is measured from the wrist: outward, down and forward.
// The way of a finger in a fist, outward and down.
const clenched = [
  [-0.003, 0.062], [0.011, 0.09], [0.004, 0.109], [-0.022, 0.117], [-0.043, 0.107], [-0.048, 0.078],
];
// Places anything on it: [outward, down, forward] from the wrist.
export function handFrame(a) {
  const { hand: wrist, fore } = a.joints,
    k = a.girth.hand;
  const down = unit(minus(wrist, fore)),
    ahead = unit(add([0, 0, 1], down, -down[2])),
    out = cross(ahead, down);
  const at = ([o, d, f]) => add(add(add(wrist, out, o * k), down, d * k), ahead, f * k);
  return { at, out, down, ahead, k };
}
export function hand(a, curl, region, { bulk = 1, knuckles = false } = {}) {
  const { at, out, down, ahead, k } = handFrame(a),
    fist = knuckles && curl > 0.8;
  const plates = [
    [-0.03, 0.036, 0.034, 0],
    [0.015, 0.044, 0.037, 0.002],
    [0.055, 0.056, 0.037, 0.003],
    ...(fist
      ? [[0.08, 0.06, 0.035, 0.002], [0.094, 0.054, 0.026, 0], [0.098, 0, 0, 0]]
      : [[0.092, 0.06, 0.034, 0.002], [0.113, 0.054, 0.024, 0], [0.118, 0, 0, 0]]),
  ];
  const palm = [
    [-0.03, 0],
    [0.1, 0.5],
    [0.118, 0.59],
  ];
  // The back of the hand takes the upper part of the paint. Each finger and the thumb has a strip below it.
  const strip = (i) => ({
    x: region.x + (region.w * i) / 5,
    y: region.y + region.h * 0.63,
    w: region.w / 5,
    h: region.h * 0.36,
  });
  const parts = [
    weave(plates.length - 1, 10, (v, u, r) => {
      const [d, f, o, z] = plates[r],
        turn = u * 2 * PI,
        power = (n) => sign(n) * abs(n) ** 0.72;
      return {
        p: at([-power(cos(turn)) * o * bulk, d, z + power(sin(turn)) * f * bulk]),
        t: within(region, u, look(palm, d)[0]),
      };
    }),
  ];
  const fingers = [
    [0.0455, 0.0178, 0.098],
    [0.0152, 0.0185, 0.108],
    [-0.0152, 0.0176, 0.1],
    [-0.044, 0.0156, 0.082],
  ];
  fingers.forEach(([f, r, long], i) => {
    let bend = 0.1 + curl * 0.3;
    // In a fist the knuckles stand out over the end of the palm, and the last joint is hidden in it.
    const path = fist
      ? clenched.map(([o, d]) => [o, 0.1 + (d - 0.1) * 10 * long, f * 0.97])
      : [[0.006, 0.09, f]];
    (fist ? [] : [0.44, 0.33, 0.27]).forEach((share, n) => {
      bend += curl * [0.95, 1.5, 0.75][n] + (n ? 0 : i * 0.03);
      const [o, d, z] = path.at(-1);
      path.push([o - sin(bend) * long * share, d + cos(bend) * long * share, z * (1 - 0.06 * curl)]);
    });
    // The back of a finger turns with it.
    const back = (_, n) => {
      const [o, d] = add(path[min(n + 1, path.length - 1)], path[max(n - 1, 0)], -1);
      return add(out.map((x) => x * d), down, -o);
    };
    parts.push(
      cord(path.map(at), (t) => r * k * bulk * (1.04 - 0.3 * t * t), {
        sides: fist ? 5 : 6,
        up: back,
        region: strip(i),
        span: [0.03, fist ? 0.7 : 0.95],
      }),
    );
  });
  const thumb = mixPath(
    [
      [-0.002, 0.02, 0.034],
      [-0.012, 0.055, 0.076],
      [-0.02, 0.092, 0.088],
      [-0.026, 0.124, 0.082],
    ],
    [
      [-0.002, 0.02, 0.034],
      [-0.026, 0.052, 0.07],
      [-0.058, 0.082, 0.056],
      [-0.076, 0.1, 0.026],
    ],
    curl,
  );
  parts.push(
    cord(thumb.map(at), (t) => 0.0225 * k * bulk * (1.04 - 0.28 * t * t), {
      sides: 6,
      up: ahead,
      region: strip(4),
      span: [0.03, 0.95],
    }),
  );
  return parts;
}
const mixPath = (a, b, t) => a.map((p, i) => mix(p, b[i], t));

// ——— Turned shapes ———
// Cross sections run crown to base: [height, width, depth, x, z, tone]. The last three shift the centre and
// paint a band of shadow or highlight directly into the vertices.
export const sculpt = (sides, rings) =>
  weave(rings.length - 1, sides, (_, u, r) => {
    const [y, w, d, x = 0, z = 0, tone = 1] = rings[r],
      turn = (u - 0.5) * PI * 2;
    return {
      p: [x + (w / 2) * sin(turn), y, z + (d / 2) * cos(turn)],
      t: [u, 1 - r / (rings.length - 1)],
      s: tone,
    };
  });
// A straight blade with hard bevels: rows of [height, half width, half thickness] from tip to heel, its edges
// toward +z and -z.
export const blade = (rows, region) => {
  const shape = [
    [0, 1],
    [1, 0.5],
    [1, -0.5],
    [0, -1],
    [-1, -0.5],
    [-1, 0.5],
    [0, 1],
  ];
  return weave(rows.length - 1, 6, (v, u, r, c) => {
    const [y, w, t] = rows[r],
      [x, z] = shape[c];
    return { p: [x * t, y, z * w], t: within(region, 0.5 + z / 2, v), s: 1 };
  }, { hard: true });
};
// A tapering strand through four points, thickest near its root.
export const sweep = (p, points, width, depth, color, tile = surface.hair, segments = 6, sides = 5) =>
  p(
    cord(curve(points, Math.ceil(segments / (points.length - 1))), (t) => {
      const k = (0.55 + 0.45 * ease(0, 0.25, t)) * (1 - 0.95 * ease(0.4, 1, t));
      return [width * k, depth * k];
    }, { sides }),
    color, 0, 0, 0, 1, 1, 1, 0, 0, 0, tile,
  );
