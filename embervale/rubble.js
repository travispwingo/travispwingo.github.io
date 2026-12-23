// Freshly broken stone: flat faces, worn bright edges, no two alike. Rockslides, ruins and heaps of ice are
// piled up from it.
import * as T from './lib/three.module.min.js';
import { random } from './realm.js';

// What is left of a block after a few planes have cut it: the corners, and for each face its corners in
// order.
function hew(rand, cuts) {
  const planes = [];
  for (const axis of [0, 1, 2])
    for (const s of [-1, 1]) {
      const n = [0, 0, 0].map(() => (rand() - 0.5) * 0.5);
      n[axis] = s;
      planes.push({ n: new T.Vector3(...n).normalize(), d: 0.4 + rand() * 0.1 });
    }
  for (let k = 0; k < cuts; k++)
    planes.push({
      n: new T.Vector3(rand() - 0.5, rand() - 0.42, rand() - 0.5).normalize(), d: 0.4 + rand() * 0.14
    });
  let faces = [];
  const spot = new T.Vector3();
  planes.forEach(({ n, d }, k) => {
    // Every plane begins as a wide sheet, and each of the others cuts a piece off.
    const u = new T.Vector3(n.y, n.z, n.x).cross(n).normalize(),
      v = new T.Vector3().crossVectors(n, u);
    let ring = [[-3, -3], [3, -3], [3, 3], [-3, 3]].map(([a, b]) =>
      n.clone().multiplyScalar(d).addScaledVector(u, a).addScaledVector(v, b));
    planes.forEach((o, j) => {
      if (j === k) return;
      const next = [];
      ring.forEach((p, i) => {
        const q = ring[(i + 1) % ring.length],
          a = p.dot(o.n) - o.d,
          b = q.dot(o.n) - o.d;
        if (a <= 0) next.push(p);
        if (a * b < 0) next.push(spot.lerpVectors(p, q, a / (a - b)).clone());
      });
      ring = next;
    });
    if (ring.length > 2) faces.push({ n, ring });
  });
  // Corners that fall together become one.
  const corners = [];
  faces = faces.map(({ n, ring }) => {
    const ids = [];
    for (const p of ring) {
      let id = corners.findIndex((c) => c.distanceToSquared(p) < 1e-5);
      if (id < 0) id = corners.push(p) - 1;
      if (!ids.includes(id)) ids.push(id);
    }
    return { n, ids };
  });
  return { corners, faces: faces.filter((f) => f.ids.length > 2) };
}

// `worn` is the width of the rounded edges. With `ice` the coordinates are those that paint.js expects of cut
// ice.
function carve(seed, [w, h, d], { cuts = 7, worn = 0.05, ice = false } = {}) {
  const rand = random(seed),
    { corners, faces } = hew(rand, cuts),
    size = new T.Vector3(w, h, d),
    position = [],
    normal = [],
    uv = [],
    tone = [];
  const inset = faces.map(({ ids }) => {
    const middle = ids.reduce((sum, id) => sum.add(corners[id]), new T.Vector3()).divideScalar(ids.length);
    return new Map(ids.map((id) => {
      const p = corners[id].clone(),
        far = p.distanceTo(middle);
      return [id, p.lerp(middle, Math.min(0.5, worn / far))];
    }));
  });
  const flats = faces.map(({ n }) => n.clone().divide(size).normalize());
  const point = (f, id, light, face) => {
    const p = (worn ? inset[f].get(id) : corners[id]).clone().multiply(size),
      n = flats[f],
      [a, b, c] = [n.x, n.y, n.z].map(Math.abs),
      up = p.y / h + 0.5;
    position.push(p.x, p.y, p.z);
    normal.push(n.x, n.y, n.z);
    // The paint lies along the widest side of each face, three metres to a tile.
    const [s, t] = b > a && b > c ? [p.x, p.z] : a > c ? [p.z, p.y] : [p.x, p.y];
    uv.push(
      ...(ice ? [face < 0 ? 0 : seed * 9 + face + 0.5, up] : [s * 0.33 + face * 0.37, t * 0.33 + seed * 0.2])
    );
    tone.push(light * (0.62 + 0.42 * up + 0.14 * n.y));
  };
  const fan = (list, light, face) => {
    for (let i = 2; i < list.length; i++) for (const k of [0, i - 1, i]) point(...list[k], light, face);
  };
  faces.forEach(({ ids }, f) => fan(ids.map((id) => [f, id]), 0.78 + rand() * 0.42, f));
  if (worn) {
    const seams = new Map();
    faces.forEach(({ ids }, f) => ids.forEach((id, i) => {
      seams.set(`${id},${ids[(i + 1) % ids.length]}`, f);
    }));
    for (const [key, f] of seams) {
      const [p, q] = key.split(',').map(Number),
        g = seams.get(`${q},${p}`);
      if (g > f) fan([[f, q], [f, p], [g, p], [g, q]], 1.5, -1);
    }
    corners.forEach((c, id) => {
      // Around a corner each face hands over to the one that shares its next edge.
      const touching = faces.flatMap((f, k) => (f.ids.includes(id) ? [k] : []));
      if (touching.length < 3) return;
      const ring = [touching[0]];
      while (ring.length < touching.length) {
        const { ids } = faces[ring.at(-1)],
          before = ids[(ids.indexOf(id) + ids.length - 1) % ids.length],
          next = seams.get(`${id},${before}`);
        if (next === undefined || ring.includes(next)) return;
        ring.push(next);
      }
      fan(ring.map((f) => [f, id]), 1.6, -1);
    });
  }
  const g = new T.BufferGeometry();
  for (const [name, list, wide] of [
    ['position', position, 3], ['normal', normal, 3], ['uv', uv, 2], ['tone', tone, 1],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(list, wide));
  return g;
}

// Three sizes: great blocks, stones that a man could roll, and chips. Each about one metre wide.
const grades = {
  block: [[1, 0.8, 0.9], { cuts: 9, worn: 0.045 }],
  stone: [[1, 0.72, 0.85], { cuts: 7, worn: 0.06 }],
  chip: [[1, 0.62, 0.8], { cuts: 4, worn: 0 }],
};
const shapes = new Map();
export function broken(grade, k, ice = false) {
  const key = [grade, k % 5, ice].join();
  if (!shapes.has(key)) {
    const [size, o] = grades[grade];
    shapes.set(key, carve((k % 5) * 31 + grade.length * 7 + 3, size, { ...o, ice }));
  }
  return shapes.get(key);
}
