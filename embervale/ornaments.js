import { Matrix4, Vector3 } from './lib/three.module.min.js';
import { facets, normalOf } from './plating.js';
import { add, cross, dot, frond, unit, within } from './tailor.js';

// ORNAMENTS
//
// Sculpted pieces that armour carries: heads of beasts, locks of a mane, skulls, leaves and studs. What the
// painting shows is traced there, in pixels of the picture, and given a depth.
const { sin, hypot } = Math;

// Points traced from the painting, turned into a place on a piece and in its cell. `box` is the rectangle
// [x, y, w, h] that was unwrapped into `region`, `origin` the pixel that lands on zero and `scale` the size of
// one pixel. A piece seen from the side faces +z where the picture's left was, and its depth becomes x. One
// seen from the `front` keeps the picture upright, with its depth along z.
export const tracing = (box, region, origin, scale, front = false) => ({
  at(x, y, deep = 0) {
    const [across, up] = [(x - origin[0]) * scale, (origin[1] - y) * scale];
    return front ? [across, up, deep * scale] : [deep * scale, up, -across];
  },
  paint: (x, y) => within(region, (x - box[0]) / box[2], (y - box[1]) / box[3]),
});

// Triangles between points, none of them thinner than it must be (Bowyer and Watson).
function meshed(points) {
  const n = points.length,
    all = [...points, [-1e4, -1e4], [1e4, -1e4], [0, 2e4]];
  const circle = (ids) => {
    const [[ax, ay], [bx, by], [cx, cy]] = ids.map((i) => all[i]),
      d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)),
      [a, b, c] = [ax * ax + ay * ay, bx * bx + by * by, cx * cx + cy * cy];
    const x = (a * (by - cy) + b * (cy - ay) + c * (ay - by)) / d,
      y = (a * (cx - bx) + b * (ax - cx) + c * (bx - ax)) / d;
    return { ids, x, y, r: hypot(ax - x, ay - y) };
  };
  let list = [circle([n, n + 1, n + 2])];
  for (let i = 0; i < n; i++) {
    const [x, y] = all[i],
      hit = list.filter((t) => hypot(x - t.x, y - t.y) < t.r);
    // The edges that only one of the triangles has are the outline of the gap.
    const edges = hit.flatMap(({ ids: [a, b, c] }) => [[a, b], [b, c], [c, a]]),
      rim = edges.filter(([a, b]) => !edges.some(([c, d]) => a === d && b === c));
    list = list.filter((t) => !hit.includes(t)).concat(rim.map(([a, b]) => circle([a, b, i])));
  }
  return list.map((t) => t.ids).filter((ids) => ids.every((i) => i < n));
}
const inside = ([x, y], ring) => {
  let odd = false;
  ring.forEach(([ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length];
    if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) odd = !odd;
  });
  return odd;
};
// A sculpture lifted out of the painting. `outline` runs once around the shape and `inner` lists the points that
// matter within it: tops of a cheek or a lock, bottoms of a mouth. Each is [x, y, height] in pixels, and a point
// of the outline without a height lies on the ground. `both` adds its reflection behind, which makes a solid
// that looks right from either side. `tone(x, y, height)` shades it.
export function relief(trace, outline, inner, { both = false, tone = () => 1, crisp = 0.2 } = {}) {
  const ring = outline.map(([x, y, h = 0]) => [x, y, h]),
    points = [...ring, ...inner];
  let faces;
  // Wherever a long edge of the outline was skipped, a point in its middle brings it back.
  for (let round = 0; round < 6; round++) {
    faces = meshed(points);
    const known = new Set(faces.flatMap(([a, b, c]) => [[a, b], [b, c], [c, a]].map((e) => e.sort().join())));
    const lost = ring.findIndex((p, i) => {
      const ids = [p, ring[(i + 1) % ring.length]].map((q) => points.indexOf(q));
      return !known.has(ids.sort().join());
    });
    if (lost < 0) break;
    const middle = add([0, 0, 0], add(ring[lost], ring[(lost + 1) % ring.length]), 0.5);
    ring.splice(lost + 1, 0, middle);
    points.push(middle);
  }
  faces = faces.filter((ids) =>
    inside([0, 1].map((k) => ids.reduce((sum, i) => sum + points[i][k], 0) / 3), ring),
  );
  const quads = (both ? [1, -1] : [1]).flatMap((side) => {
    const at = ([x, y, h]) => trace.at(x, y, side * h),
      flat = ([x, y]) => trace.at(x, y),
      out = add(trace.at(0, 0, side), trace.at(0, 0), -1);
    return faces.map(([a, b, c]) => {
      // Counter-clockwise as seen from outside.
      const seen = dot(normalOf([a, b, c].map((i) => flat(points[i]))), out) > 0,
        ids = seen ? [a, b, c] : [a, c, b];
      return {
        keys: ids.map((i) => (points[i][2] ? side * (i + 1) : i + 1)),
        p: ids.map((i) => at(points[i])),
        t: ids.map((i) => trace.paint(...points[i])),
        s: ids.map((i) => tone(...points[i])),
      };
    });
  });
  // Where the outline has a height of its own, a wall joins it to the reflection or runs down to the ground.
  ring.forEach((from, i) => {
    const to = ring[(i + 1) % ring.length];
    if (!from[2] && !to[2]) return;
    const middle = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2],
      [dx, dy] = [(from[1] - to[1]) * 1e-3, (to[0] - from[0]) * 1e-3],
      sign = inside([middle[0] + dx, middle[1] + dy], ring) ? -1 : 1;
    const outward = ([x, y], k) => [x + (sign * dx * k) / hypot(dx, dy), y + (sign * dy * k) / hypot(dx, dy)],
      out = add(trace.at(...outward(middle, 1)), trace.at(...middle), -1);
    // From one edge over a low crest to the other. The paint runs on from the edge inward and back again.
    const rows = (both ? [1, 0, -1] : [1, 0]).map((k) => [from, to].map(([x, y, h]) => {
      const swell = k ? 0 : 0.3 * h;
      return {
        p: trace.at(...outward([x, y], both ? swell : 0), k * h),
        t: trace.paint(...outward([x, y], k ? 0 : -h)),
      };
    }));
    rows.slice(1).forEach((row, k) => {
      const [a, b, c, d] = [rows[k][0], row[0], row[1], rows[k][1]],
        seen = dot(normalOf([a, b, c, d].map(({ p }) => p)), out) > 0,
        turn = seen ? [a, b, c, d] : [d, c, b, a];
      quads.push({ p: turn.map(({ p }) => p), t: turn.map(({ t }) => t), s: [0.95, 0.95, 0.95, 0.95] });
    });
  });
  // Facets share their light unless they meet at a sharp crease.
  const light = new Map();
  for (const f of quads) {
    f.n = normalOf(f.p);
    f.keys?.forEach((key) => light.set(key, [...(light.get(key) ?? []), f.n]));
  }
  return facets(
    quads.map(({ keys, p, t, s, n }) => ({
      p,
      t,
      s,
      n: keys?.map((key) =>
        unit(light.get(key).reduce((sum, m) => (dot(m, n) > crisp ? add(sum, m) : sum), [0, 0, 0])),
      ),
    })),
  );
}

// Leaves, feathers, scales or flames of a mane in rows, each row lying over the roots of the one below it.
// `at(v, u)` is the surface that carries them, v running the way they point, and `rows` lists for each row
// where its roots are, how many it has and [from, to] across. `region` shows one of them, tip down. `size(v, u)`
// makes some larger than others. Every one is keeled, `cup` deep, and lifts its tip by `rise`.
export function scales(at, rows, region, { long, wide, cup = 0.4, rise = 0.25, size = () => 1, steps = 3 }) {
  const step = 0.04;
  return [...rows].reverse().flatMap(([v, count, [from, to] = [0, 1]], row) =>
    Array.from({ length: count }, (_, i) => {
      const u = from + ((to - from) * (i + 0.5)) / count,
        k = size(v, u),
        root = at(v, u),
        down = unit(add(at(v + step, u), at(v - step, u), -1)),
        side = unit(add(at(v, u + step), at(v, u - step), -1)),
        out = unit(cross(side, down)).map((n) => -n);
      const spot = (along, lift) => add(add(root, down, along * long * k), out, lift * long * k);
      return frond(
        // Neighbours lie a hair apart, so that none of them flickers.
        [spot(-0.1, 0.02 * (i % 2)), spot(0.5, 0.6 * rise + 0.02 * (i % 2)), spot(1, rise)],
        wide * k * (1 + 0.06 * sin(i * 5.3 + row)),
        out,
        region,
        { cup, rows: steps },
      );
    }),
  );
}
// A buckle, a stone or a badge that faces +z, laid on a limb or the trunk at (v, u). `lift` is how far it stands
// off the skin. `at` is trunkAt, armAt, legAt or anything else that takes (v, u, lift).
export function mount(piece, at, v, u, lift) {
  const step = 0.015,
    right = unit(add(at(v, u + step, lift), at(v, u - step, lift), -1)),
    out = unit(cross(right, add(at(v - step, u, lift), at(v + step, u, lift), -1))),
    up = cross(out, right);
  return piece.applyMatrix4(
    new Matrix4().makeBasis(...[right, up, out].map((n) => new Vector3(...n))).setPosition(...at(v, u, lift)),
  );
}
