// Crystal and ice: broken stones with crooked facets that gather light towards their tips. The paint itself,
// dark roots, bright edges and cracks, is in paint.js.
import * as T from './lib/three.module.min.js';
import { random } from './realm.js';
import { crystalline, frozen, snowy } from './masonry.js';

const tau = Math.PI * 2;
// A stone one metre tall and one metre in radius, on its root or, with `both`, pointed at both ends. The
// paint reads which facet it is on and how far across from the first coordinate, and the height from the
// second.
function cut(seed, sides, both) {
  const rand = random(seed * 71 + sides),
    position = [],
    uv = [];
  const corners = Array.from({ length: sides }, (_, k) => ({
    a: ((k + (rand() - 0.5) * 0.5) * tau) / sides,
    r: 0.84 + rand() * 0.24,
    waist: both ? 0.4 + rand() * 0.06 : 0.22 + rand() * 0.16,
    shoulder: both ? 0.52 + rand() * 0.14 : 0.6 + rand() * 0.24,
  }));
  const at = ({ a, r }, y, wide) => [Math.sin(a) * r * wide, y, Math.cos(a) * r * wide];
  const tip = [(rand() - 0.5) * 0.5, 1, (rand() - 0.5) * 0.5],
    root = [0, 0, 0];
  let facet = seed * 40;
  const face = (points, across) => {
    for (let i = 2; i < points.length; i++)
      for (const k of [0, i - 1, i]) {
        position.push(...points[k]);
        uv.push(facet + across[k], points[k][1]);
      }
    facet += 1;
  };
  corners.forEach((p, k) => {
    const q = corners[(k + 1) % sides],
      foot = both ? null : [at(p, 0, 0.62), at(q, 0, 0.62)],
      [p1, q1, p2, q2] = [
        at(p, p.waist, 1), at(q, q.waist, 1), at(p, p.shoulder, 0.86), at(q, q.shoulder, 0.86),
      ],
      [p3, q3] = [p, q].map((c) => at(c, c.shoulder + 0.012, 0.82));
    if (both) face([root, q1, p1], [0.5, 0.98, 0.02]);
    else face([...foot, q1, p1], [0.02, 0.98, 0.98, 0.02]);
    face([p1, q1, q2, p2], [0.02, 0.98, 0.98, 0.02]);
    // The worn edge between shaft and tip.
    face([p2, q2, q3, p3], [0, 0, 0, 0]);
    face([p3, q3, tip], [0.02, 0.98, 0.5]);
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
const stones = new Map();
const local = new T.Matrix4();
// Each place always gets the same stone, and the yard's own dice stay untouched.
const dice = (y, salt) => random(
  Math.round(Math.abs(y.frame.elements[12] * 57 + y.frame.elements[14] * 91 + salt * 13))
);
function shard(y, tall, girth, color, tile, both = false, flat = 1) {
  const seed = Math.floor(dice(y, tall)() * 5),
    sides = tile === frozen ? 5 : 6,
    key = [seed, sides, both].join();
  if (!stones.has(key)) stones.set(key, cut(seed, sides, both));
  local.makeScale(girth, tall, girth * flat);
  y.pour(stones.get(key), color, local, tile, tall < 0.8 ? y.fittings : y.indices);
}

export function crystal(y, x, h, z, tall, color, tilt = 0, yaw = 0, girth = 0.2) {
  y.at(x, h, z, yaw, () => shard(y, tall, girth * tall, color, crystalline), 1, 0, tilt);
}
// A shard that hangs in the air, pointed at both ends.
export function floater(y, x, h, z, tall, color) {
  y.at(x, h - tall / 2, z, y.rand() * 6, () => shard(y, tall, tall * 0.24, color, crystalline, true));
}
// Blades of ice that burst out of the ground side by side, with snow drifted up against their feet.
export function iceSpike(y, tall, n = 4) {
  const rand = dice(y, tall);
  for (let k = 0; k < n; k++) {
    const a = k * 2.4 + rand(),
      far = k ? 0.17 * tall * (0.8 + 0.4 * rand()) : 0,
      h = tall * (k ? 0.34 + 0.36 * rand() : 1);
    y.at(
      far * Math.sin(a), -0.25, far * Math.cos(a), a,
      () => shard(
        y, h, h * (k ? 0.17 : 0.13), 0x8fcdf6, frozen, false, 0.72
      ), 1, k ? 0.16 + 0.24 * rand() : 0.05
    );
  }
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1 + rand(),
      wide = tall * (0.3 + 0.16 * rand());
    y.part(
      'drift', 0xffffff, 0.16 * tall * Math.sin(a), -0.08, 0.16 * tall * Math.cos(a), wide, wide * 0.42,
      wide * 0.8,
      0, a, 0, snowy
    );
  }
}
