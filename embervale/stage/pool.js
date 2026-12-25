// Many copies of a few shapes, spread over squares of land that come and go. Each square keeps its own plain
// arrays, so to drop one is to forget it. Before a picture is drawn, whatever stands in view is copied
// together, and each shape goes to the graphics card once.
import * as T from '../lib/three.module.min.js';
import { outlineOf } from '../aside.js';
import { slim } from './lighter.js';

const ROW = 8;
// The two packed columns of a row, as land/plants.js writes them: light as three square roots of 8 bits, and
// the fall of the ground to the east and south in 12 bits each.
export function openTint(n, out, at = 0) {
  for (const [k, byte] of [n >> 16, (n >> 8) & 255, n & 255].entries()) out[at + k] = (2 * byte * byte)
    / 65025;
}
const openLean = (n) => [((n >> 12) / 4095) * 3 - 1.5, ((n & 4095) / 4095) * 3 - 1.5];

// One mesh that holds all copies of a shape that are in view. One that is only `shade` is counted when the
// shadows are drawn and is empty when the picture is.
class Batch {
  constructor(scene, { geometry, material, shade = false }) {
    Object.assign(this, { scene, geometry, material, shade, room: 0, count: 0, mesh: null });
    this.grow(64);
  }
  grow(room) {
    const old = this.mesh,
      mesh = new T.InstancedMesh(this.geometry, this.material, room);
    this.mesh = mesh;
    mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(room * 3), 3);
    for (const a of [mesh.instanceMatrix, mesh.instanceColor]) a.setUsage(T.DynamicDrawUsage);
    Object.assign(mesh, { castShadow: this.shade, receiveShadow: true, frustumCulled: false });
    Object.assign(mesh, { count: 0, visible: false });
    if (this.shade) {
      mesh.onBeforeShadow = () => (mesh.count = this.count);
      mesh.onAfterShadow = () => (mesh.count = 0);
    }
    if (old) {
      mesh.instanceMatrix.array.set(old.instanceMatrix.array);
      mesh.instanceColor.array.set(old.instanceColor.array);
      this.scene.remove(old);
      old.dispose();
    }
    this.scene.add(mesh);
    this.room = room;
  }
  put(group, i) {
    if (this.count === this.room) this.grow(this.room * 2);
    const to = this.count++,
      { array: matrix } = this.mesh.instanceMatrix,
      { array: colour } = this.mesh.instanceColor;
    for (let k = 0, a = to * 16, b = i * 16; k < 16; k++) matrix[a + k] = group.matrix[b + k];
    for (let k = 0, a = to * 3, b = i * 3; k < 3; k++) colour[a + k] = group.colour[b + k];
  }
  close() {
    const { mesh, count } = this;
    mesh.count = this.shade ? 0 : count;
    mesh.visible = count > 0;
    for (const a of [mesh.instanceMatrix, mesh.instanceColor]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, count * a.itemSize);
      a.needsUpdate = count > 0;
    }
  }
}

// `add` may be given a function (kind, light, at) that changes the light of a copy, as each brush wants it.
export function makePool(scene) {
  const cells = new Map(),
    shapes = new Map(), // kind -> [{ batch, from, to, r, up }]
    batches = [],
    planes = Array.from({ length: 6 }, () => new T.Vector4()),
    frustum = new T.Frustum(),
    matrix = new T.Matrix4(),
    eye = new T.Vector3(1e9, 0, 0),
    way = new T.Vector3(),
    look = new T.Vector3();
  let stale = true,
    most = 0,
    lens = 0;

  // `parts`: [{ geometry, material, from, to, shade, batch }]. A part is drawn from `from` to `to` metres off,
  // and may join the batch of another kind.
  function shape(kind, parts) {
    shapes.set(
      kind,
      parts.map(({ geometry, material, shade = false, from = 0, to, batch }) => {
        // How it stands in the way of the lens. Once it lies on the card nobody can measure it.
        const outline = shade || from ? null : outlineOf(geometry);
        if (!batch) {
          slim(geometry);
          batch = new Batch(scene, { geometry, material, shade });
          batches.push(batch);
        }
        const { center, radius } = batch.geometry.boundingSphere;
        most = Math.max(most, to);
        return { batch, from, to, r: radius, up: center.y, shade, outline, off: Math.hypot(center.x, center.z) };
      }),
    );
    stale = true;
  }
  // A kind that has the shape of another.
  function same(kind, as) {
    shapes.set(kind, shapes.get(as));
    stale = true;
  }
  // The rows of land/cell.js become matrices once, when the square arrives.
  function add(key, rows, tintOf) {
    const groups = new Map();
    let low = 1e9,
      high = -1e9,
      left = 1e9,
      right = -1e9,
      top = 1e9,
      bottom = -1e9;
    for (let i = 0; i < rows.length; i += ROW) groups.set(rows[i], (groups.get(rows[i]) ?? 0) + 1);
    for (const [kind, n] of groups)
      groups.set(kind, { kind, n: 0, matrix: new Float32Array(n * 16), colour: new Float32Array(n * 3) });
    for (let i = 0; i < rows.length; i += ROW) {
      const g = groups.get(rows[i]),
        [x, y, z, scale, yaw, tint, lean] = rows.subarray(i + 1, i + ROW),
        [gx, gz] = openLean(lean),
        c = Math.cos(yaw) * scale,
        s = Math.sin(yaw) * scale,
        a = g.n * 16,
        m = g.matrix;
      m[a] = c;
      m[a + 1] = gx * c - gz * s;
      m[a + 2] = -s;
      m[a + 5] = scale;
      m[a + 8] = s;
      m[a + 9] = gx * s + gz * c;
      m[a + 10] = c;
      m[a + 12] = x;
      m[a + 13] = y;
      m[a + 14] = z;
      m[a + 15] = 1;
      openTint(tint, g.colour, g.n * 3);
      tintOf?.(rows[i], g.colour, g.n * 3);
      g.n++;
      low = Math.min(low, y);
      high = Math.max(high, y);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, z);
      bottom = Math.max(bottom, z);
    }
    const x = (left + right) / 2,
      y = (low + high) / 2,
      z = (top + bottom) / 2;
    cells.set(key, { groups: [...groups.values()], x, y, z,
      r: Math.hypot(right - left, high - low, bottom - top) / 2 });
    stale = true;
  }
  function drop(key) {
    if (cells.delete(key)) stale = true;
  }

  const outside = (x, y, z, r) => {
    for (const p of planes) if (p.x * x + p.y * y + p.z * z + p.w < -r) return true;
    return false;
  };
  // Whether nothing of a ball and of the shadow it throws can be in view. A shadow reaches as far as the sun
  // stands low, and some way down a slope.
  const throwsAside = (x, y, z, r, sun) => {
    const long = Math.min(70, (r * 2 + 8) / Math.max(sun.y, 0.1));
    for (const p of planes) {
      const here = p.x * x + p.y * y + p.z * z + p.w,
        there = here - (p.x * sun.x + p.y * sun.y + p.z * sun.z) * long;
      if (here < -r && there < -r) return true;
    }
    return false;
  };
  // What is out of view within `keep` metres may still throw its shadow into the picture. `sun` is the way to
  // the light.
  function update(camera, { keep = 34, slack = 1.5, sun } = {}) {
    look.set(0, 0, -1).transformDirection(camera.matrixWorld);
    const { elements: e } = camera.projectionMatrix;
    if (!stale && eye.distanceToSquared(camera.position) < 0.09 && way.dot(look) > 0.9998 && lens === e[5])
      return false;
    eye.copy(camera.position);
    way.copy(look);
    lens = e[5];
    stale = false;
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,
      camera.matrixWorldInverse));
    frustum.planes.forEach(({ normal, constant }, i) =>
      planes[i].set(normal.x, normal.y, normal.z, constant + slack));
    for (const b of batches) b.count = 0;
    for (const cell of cells.values()) {
      const away = Math.hypot(cell.x - eye.x, cell.y - eye.y, cell.z - eye.z);
      if (away - cell.r > most) continue;
      if (away - cell.r > keep && outside(cell.x, cell.y, cell.z, cell.r + 26)) continue;
      for (const g of cell.groups) {
        const parts = shapes.get(g.kind);
        if (!parts) continue;
        for (const { batch, from, to, r, up, off, shade } of parts) {
          if (away - cell.r > to || away + cell.r < from) continue;
          for (let i = 0; i < g.n; i++) {
            const a = i * 16,
              x = g.matrix[a + 12],
              y = g.matrix[a + 13],
              z = g.matrix[a + 14],
              dx = x - eye.x,
              dy = y - eye.y,
              dz = z - eye.z,
              d = dx * dx + dy * dy + dz * dz;
            if (d > to * to || d < from * from) continue;
            const scale = g.matrix[a + 5];
            const wide = (r + off) * scale;
            if (shade ? throwsAside(x, y + up * scale, z, wide, sun) : outside(x, y + up * scale, z, wide))
              continue;
            batch.put(g, i);
          }
        }
      }
    }
    for (const b of batches) b.close();
    return true;
  }
  const stats = () => ({
    cells: cells.size,
    shapes: shapes.size,
    drawn: batches.filter((b) => b.count).length,
    copies: batches.reduce((n, b) => n + b.count, 0),
    triangles: batches.reduce((n, b) =>
      n + (b.count * (b.geometry.index?.count ?? b.geometry.attributes.position.count)) / 3, 0),
  });
  const each = () => batches.map((b) => [b, b.count]);
  return { shape, same, add, drop, update, stats, each, has: (kind) => shapes.has(kind), cells, shapes };
}
