// Hard things on the forest floor: weathered rocks, crystals and mushrooms.
import * as T from './lib/three.module.min.js';
import { random } from './realm.js';
import { surface } from './paint.js';
import { prop } from './models.js';
import { golden, tau, vec } from './timber.js';

// Negative paint indices carry their own light in the scenery material.
const luminous = -2;
const { lerp, smoothstep } = T.MathUtils;

// Slice a boulder with random planes. The cuts leave broad, chiselled facets like the painted cliffs.
function boulder(detail, seed, cuts) {
  const g = new T.IcosahedronGeometry(0.5, detail),
    v = g.attributes.position,
    rand = random(seed);
  const planes = Array.from({ length: cuts }, (_, i) => {
    const h = 1 - (2 * (i + 0.5)) / cuts,
      a = i * golden + rand(),
      f = Math.sqrt(1 - h * h);
    return [Math.cos(a) * f, h + (rand() - 0.5) * 0.3, Math.sin(a) * f, 0.36 + rand() * 0.13];
  });
  const d = vec();
  for (let i = 0; i < v.count; i++) {
    d.fromBufferAttribute(v, i).normalize();
    let r = 0.56;
    for (const [x, y, z, h] of planes) {
      const facing = d.x * x + d.y * y + d.z * z;
      if (facing > 0.1) r = Math.min(r, h / facing);
    }
    v.setXYZ(i, d.x * r, d.y * r, d.z * r);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal,
    uv = g.attributes.uv,
    tone = [];
  // Lean every facet towards its neighbours, so the arrises look worn instead of folded from paper.
  const shared = new Map(),
    key = (i) => [v.getX(i), v.getY(i), v.getZ(i)].map((q) => q.toFixed(3)).join();
  for (let i = 0; i < v.count; i++) {
    const k = key(i);
    if (!shared.has(k)) shared.set(k, vec());
    shared.get(k).add(d.fromBufferAttribute(n, i));
  }
  const worn = Array.from({ length: v.count }, (_, i) =>
    vec()
      .fromBufferAttribute(n, i)
      .multiplyScalar(0.4)
      .add(shared.get(key(i)).clone().normalize())
      .normalize(),
  );
  for (let i = 0; i < v.count; i++) {
    // Project the paint along the widest axis of every facet.
    const [x, y, z] = [v.getX(i), v.getY(i), v.getZ(i)],
      [a, b, c] = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs);
    if (b > a && b > c) uv.setXY(i, x * 0.9 + 0.5, z * 0.9 + 0.5);
    else if (a > c) uv.setXY(i, z * 0.9 + 0.5, y * 0.9 + 0.5);
    else uv.setXY(i, x * 0.9 + 0.5, y * 0.9 + 0.5);
    tone.push(0.56 + 0.74 * (y + 0.5) + 0.12 * worn[i].x);
  }
  worn.forEach((q, i) => n.setXYZ(i, q.x, q.y, q.z));
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  return g;
}
const crag = boulder(2, 8, 15),
  shelf = boulder(1, 31, 11);
export const rock = prop('weathered-rock', (p) => {
  p(crag, 0x9a9498, 0, 0.4, 0, 2, 1.55, 1.55, 0.12, 0.14, -0.13, surface.rock);
  p(shelf, 0x8d8a92, 0.86, 0.16, 0.5, 1.1, 0.78, 0.92, 0.2, 2.45, 0.1, surface.rock);
  p(shelf, 0xa39a96, -0.72, 0.1, -0.66, 0.86, 0.6, 0.9, 0.3, 1, 0.3, surface.rock);
});

/* Crystals */

// Dark root, body and light tip of each stone.
const veins = [
  [0x160a3c, 0x5a2fc4, 0xc9a2ff],
  [0x0a1448, 0x2a52cc, 0x9ce4ff],
  [0x2a0a44, 0x9a3cc0, 0xffc4f2],
].map((tones) => tones.map((c) => new T.Color(c)));
// One stone, a metre high and about half as wide. Its sides are uneven, each has a value of its own, and
// every arris is ground down to a thin line that catches the light. Some have lost their points.
function gem(seed, [root, body, tip], broken) {
  const rand = random(seed),
    sides = 5 + (seed % 3),
    position = [],
    color = [],
    c = new T.Color();
  const corners = Array.from({ length: sides }, (_, i) => ({
    a: ((i + (rand() - 0.5) * 0.44) * tau) / sides,
    r: 0.2 + rand() * 0.07,
    shoulder: broken ? 0.62 + rand() * 0.3 : 0.66 + rand() * 0.16,
  }));
  const point = [(rand() - 0.5) * 0.12, broken ? 0.7 : 1, (rand() - 0.5) * 0.12];
  const paint = (y, tone) => {
    c.copy(root).lerp(body, smoothstep(y, 0, 0.5)).lerp(tip, 0.92 * smoothstep(y, 0.5, 1.02));
    color.push(c.r * tone, c.g * tone, c.b * tone);
  };
  const face = (points, tone) => {
    for (let i = 2; i < points.length; i++)
      for (const q of [points[0], points[i - 1], points[i]]) {
        position.push(...q);
        paint(q[1], tone);
      }
  };
  const on = ({ a, r, shoulder }, k, turn = 0) => {
    const y = k * shoulder,
      w = r * lerp(1.06, 0.8, k);
    return [Math.cos(a + turn) * w, y, Math.sin(a + turn) * w];
  };
  const edge = 0.075;
  for (let i = 0; i < sides; i++) {
    const p = corners[i],
      q = corners[(i + 1) % sides],
      tone = 0.5 + 0.75 * rand();
    for (let k = 0; k < 3; k++) {
      const [lo, hi] = [k / 3, (k + 1) / 3];
      face([on(p, lo, edge), on(p, hi, edge), on(q, hi, -edge), on(q, lo, -edge)], tone);
      face([on(p, lo, -edge), on(p, hi, -edge), on(p, hi, edge), on(p, lo, edge)], 1.75);
    }
    const top = [on(p, 1, edge), point, on(q, 1, -edge)];
    face(top, broken ? 1.5 - 0.5 * tone : tone * 1.3);
    face([on(p, 1, -edge), point, on(p, 1, edge)], 1.9);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((position.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
}
const gems = veins.map((tones, v) => [0, 1, 2, 3].map((n) => gem(31 + v * 10 + n, tones, n === 3)));

// A cluster: one or two great stones, their children leaning away from them, and a collar of splinters. The
// stones of one cluster are of one kind, with a few of its neighbour.
export function crystals(p, x, y, z, size, rand, count = 6) {
  const vein = Math.floor(rand() * 3),
    start = rand() * tau;
  const stand = (a, d, h, w, tilt, kin) =>
    p(
      gems[(vein + kin) % 3][Math.floor(rand() * 4)],
      0xffffff,
      x + Math.cos(a) * d,
      y,
      z + Math.sin(a) * d,
      h * w,
      h,
      h * w,
      Math.sin(a) * tilt,
      rand() * tau,
      -Math.cos(a) * tilt,
      luminous,
    );
  stand(start, 0, size * 1.35, 0.92, 0.07, 0);
  for (let i = 1; i < count; i++) {
    const t = i / count;
    stand(
      start + i * golden,
      size * (0.2 + 0.26 * t),
      size * (1.05 - 0.6 * t) * (0.8 + rand() * 0.4),
      0.6 + rand() * 0.75,
      0.22 + 0.42 * t + rand() * 0.12,
      i % 4 === 3 ? 1 : 0,
    );
  }
  for (let i = 0; i < 5; i++)
    stand(
      start + i * 1.3 + rand() * 0.5,
      size * (0.46 + rand() * 0.2),
      size * (0.16 + rand() * 0.16),
      1.1,
      0.7,
      0,
    );
}
// Light that a cluster throws on the ground: a round sheet that fades to nothing at its rim.
export const halo = (() => {
  const g = new T.CircleGeometry(1, 20);
  g.rotateX(-Math.PI / 2);
  const v = g.attributes.position,
    color = [];
  for (let i = 0; i < v.count; i++) {
    const bright = i ? 0 : 1;
    color.push(0.3 * bright, 0.14 * bright, 0.62 * bright);
    v.setY(i, 0.1);
  }
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  const mesh = new T.Mesh(
    g,
    new T.MeshBasicMaterial({
      vertexColors: true,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  mesh.userData.drape = true;
  return mesh;
})();

/* Mushrooms */

const cap = new T.SphereGeometry(0.5, 9, 4, 0, tau, 0, Math.PI * 0.56);
cap.setAttribute(
  'tone',
  new T.Float32BufferAttribute(
    Array.from(
      { length: cap.attributes.position.count },
      (_, i) => 0.55 + 1.1 * Math.max(0, cap.attributes.position.getY(i)),
    ),
    1,
  ),
);
const stalk = new T.CylinderGeometry(0.34, 0.5, 1, 6, 1, true),
  fleck = new T.IcosahedronGeometry(0.54, 0);
function mushroom(p, x, y, z, h, { stem, crown, dot, tile }) {
  p(stalk, stem, x, y + h * 0.42, z, h * 0.26, h * 0.9, h * 0.26, 0, x, 0.08, -1);
  p(cap, crown, x, y + h * 0.8, z, h, h * 0.78, h, 0.1, 0, -0.08, tile);
  for (let i = 0; i < 5; i++) {
    const a = i * golden,
      d = h * 0.3 * (0.4 + (i % 3) * 0.28),
      top = Math.sqrt(Math.max(0, 0.25 - (d / h) ** 2)) * h * 0.76;
    p(
      fleck,
      dot,
      x + Math.cos(a) * d,
      y + h * 0.79 + top,
      z + Math.sin(a) * d,
      h * 0.13,
      h * 0.06,
      h * 0.13,
      0,
      0,
      0,
      tile,
    );
  }
}
export const glowcap = (p, x, y, z, h) =>
  mushroom(p, x, y, z, h, { stem: 0x24505a, crown: 0x0b6d78, dot: 0x3fc4b2, tile: luminous });
export const toadstool = (p, x, y, z, h, red) =>
  mushroom(p, x, y, z, h, { stem: 0xe9d9bd, crown: red ? 0xc8322c : 0xc98a4e, dot: 0xfff1d6, tile: -1 });
