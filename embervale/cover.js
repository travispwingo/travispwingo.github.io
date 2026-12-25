// What can stand between the hero and the lens. Everything solid that has been built is sorted into squares on
// the ground, so that a line from the hero's head outwards only has to ask the few squares it crosses.
const side = 2; // metres along one square

// The triangles of one mesh, listed square by square: those of square n are tris[starts[n]] to tris[starts[n + 1]].
function sorted(mesh) {
  const { geometry } = mesh,
    { position, index } = { position: geometry.attributes.position, index: geometry.index };
  // Whatever is big enough to cast a shadow is big enough to stop the lens. Studs, ropes and slim posts are not.
  mesh.onBeforeShadow?.();
  const { start, count } = geometry.drawRange,
    first = start,
    last = Math.min(index.count, start + count);
  mesh.onAfterShadow?.();
  mesh.updateWorldMatrix(true, false);
  const m = mesh.matrixWorld.elements,
    from = position.array,
    // A house is drawn where it stands, and its own corners will do.
    still = m.every((v, i) => v === (i % 5 ? 0 : 1)),
    points = still ? from : new Float32Array(from.length);
  let left = Infinity,
    top = Infinity,
    right = -Infinity,
    bottom = -Infinity;
  for (let i = 0; i < from.length && !still; i += 3) {
    const [x, y, z] = [from[i], from[i + 1], from[i + 2]];
    points[i] = m[0] * x + m[4] * y + m[8] * z + m[12];
    points[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    points[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
  }
  for (let i = first; i < last; i++) {
    const v = index.array[i] * 3;
    left = Math.min(left, points[v]);
    right = Math.max(right, points[v]);
    top = Math.min(top, points[v + 2]);
    bottom = Math.max(bottom, points[v + 2]);
  }
  const wide = Math.max(1, Math.ceil((right - left) / side) || 1),
    deep = Math.max(1, Math.ceil((bottom - top) / side) || 1);
  const starts = new Uint32Array(wide * deep + 1);
  const square = (n, most) => Math.min(most - 1, Math.max(0, Math.floor(n / side)));
  const each = (visit) => {
    for (let i = first; i < last; i += 3) {
      const [a, b, c] = [index.array[i] * 3, index.array[i + 1] * 3, index.array[i + 2] * 3];
      const x0 = square(Math.min(points[a], points[b], points[c]) - left, wide),
        x1 = square(Math.max(points[a], points[b], points[c]) - left, wide),
        z0 = square(Math.min(points[a + 2], points[b + 2], points[c + 2]) - top, deep),
        z1 = square(Math.max(points[a + 2], points[b + 2], points[c + 2]) - top, deep);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) visit(z * wide + x, i);
    }
  };
  each((n) => starts[n + 1]++);
  for (let n = 0; n < wide * deep; n++) starts[n + 1] += starts[n];
  const tris = new Uint32Array(starts[wide * deep]),
    filled = starts.slice();
  each((n, i) => (tris[filled[n]++] = i));
  return { points, index: index.array, left, top, right, bottom, wide, deep, starts, tris };
}

// How far along a line the first triangle of this part lies, or `far`.
function meet(part, ox, oy, oz, dx, dy, dz, far) {
  const { points, index, left, top, right, bottom, wide, deep, starts, tris } = part;
  // Clip the line to the ground this part covers.
  let near = 0,
    end = far;
  for (const [o, d, low, high] of [
    [ox, dx, left, right],
    [oz, dz, top, bottom],
  ]) {
    if (Math.abs(d) < 1e-9) {
      if (o < low || o > high) return far;
      continue;
    }
    const a = (low - o) / d,
      b = (high - o) / d;
    near = Math.max(near, Math.min(a, b));
    end = Math.min(end, Math.max(a, b));
  }
  if (near > end) return far;
  let best = far,
    x = Math.min(wide - 1, Math.max(0, Math.floor((ox + dx * near - left) / side))),
    z = Math.min(deep - 1, Math.max(0, Math.floor((oz + dz * near - top) / side)));
  const sx = Math.sign(dx) || 1,
    sz = Math.sign(dz) || 1,
    gapX = Math.abs(dx) < 1e-9 ? Infinity : side / Math.abs(dx),
    gapZ = Math.abs(dz) < 1e-9 ? Infinity : side / Math.abs(dz);
  let nextX = gapX === Infinity ? Infinity : (left + (x + (sx > 0)) * side - ox) / dx,
    nextZ = gapZ === Infinity ? Infinity : (top + (z + (sz > 0)) * side - oz) / dz;
  while (x >= 0 && z >= 0 && x < wide && z < deep) {
    const n = z * wide + x;
    for (let k = starts[n]; k < starts[n + 1]; k++) {
      const i = tris[k],
        a = index[i] * 3,
        b = index[i + 1] * 3,
        c = index[i + 2] * 3;
      const ax = points[a],
        ay = points[a + 1],
        az = points[a + 2],
        ex = points[b] - ax,
        ey = points[b + 1] - ay,
        ez = points[b + 2] - az,
        fx = points[c] - ax,
        fy = points[c + 1] - ay,
        fz = points[c + 2] - az;
      const px = dy * fz - dz * fy,
        py = dz * fx - dx * fz,
        pz = dx * fy - dy * fx,
        det = ex * px + ey * py + ez * pz;
      if (det > -1e-10 && det < 1e-10) continue;
      const tx = ox - ax,
        ty = oy - ay,
        tz = oz - az,
        u = (tx * px + ty * py + tz * pz) / det;
      if (u < 0 || u > 1) continue;
      const qx = ty * ez - tz * ey,
        qy = tz * ex - tx * ez,
        qz = tx * ey - ty * ex,
        v = (dx * qx + dy * qy + dz * qz) / det;
      if (v < 0 || u + v > 1) continue;
      const t = (fx * qx + fy * qy + fz * qz) / det;
      if (t > 0 && t < best) best = t;
    }
    // Nothing further along can be nearer than what this square has already given.
    const leave = Math.min(nextX, nextZ);
    if (best <= leave || leave > end) break;
    if (nextX < nextZ) {
      x += sx;
      nextX += gapX;
    } else {
      z += sz;
      nextZ += gapZ;
    }
  }
  return best;
}

export class Cover {
  constructor() {
    this.parts = new Map();
  }
  add(mesh) {
    if (!this.parts.has(mesh)) this.parts.set(mesh, sorted(mesh));
  }
  has(mesh) {
    return this.parts.has(mesh);
  }
  // Metres along the line until something solid, at most `far`. `way` has length one.
  along(from, way, far) {
    let best = far;
    for (const part of this.parts.values()) {
      // Most of the world is nowhere near.
      if (from.x + far < part.left || from.x - far > part.right) continue;
      if (from.z + far < part.top || from.z - far > part.bottom) continue;
      best = meet(part, from.x, from.y, from.z, way.x, way.y, way.z, best);
    }
    return best;
  }
}
