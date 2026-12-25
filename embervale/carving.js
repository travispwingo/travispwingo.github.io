import * as T from './lib/three.module.min.js';
import { hash } from './rulers.js';
import { atOnce } from './steps.js';

export { hash };

// Clay for the bestiary: small geometry makers that all return indexed, smooth-shaded buffers in metres.
export const clamp01 = (n) => Math.min(1, Math.max(0, n));
export const ease = (n) => ((n = clamp01(n)), n * n * (3 - 2 * n));
export const mix = (a, b, k) => a + (b - a) * k;
const wobble = (n) => hash(n) * 2 - 1;

function bake(points, uv, faces, normals, tones) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  if (tones) g.setAttribute('tone', new T.Float32BufferAttribute(tones, 1));
  g.setIndex(faces);
  if (normals) g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  else g.computeVertexNormals();
  return g;
}

// A limb swept along [x, y, z, radius across, radius deep, tone]. `smooth` adds spline rings between the
// given ones and `open` leaves out the first cap when it is buried in something else.
export function tube(rings, { sides = 8, smooth = 0, ref = [0, 0, 1], grain = 2, open = false } = {}) {
  let path = rings.map(([x, y, z, w, d = w, tone = 1]) => [x, y, z, w, d, tone]);
  if (smooth) {
    const fine = [];
    for (let i = 0; i < path.length - 1; i++)
      for (let k = 0; k <= smooth; k++) {
        if (k === smooth && i < path.length - 2) continue;
        const u = k / smooth,
          [p, a, b, q] = [
            path[Math.max(0, i - 1)],
            path[i],
            path[i + 1],
            path[Math.min(path.length - 1, i + 2)],
          ];
        fine.push(
          a.map((_, n) => {
            const value =
              a[n] +
              0.5 *
                u *
                (b[n] -
                  p[n] +
                  u * (2 * p[n] - 5 * a[n] + 4 * b[n] - q[n] + u * (3 * (a[n] - b[n]) + q[n] - p[n])));
            return n === 3 || n === 4 ? Math.max(0, value) : value;
          }),
        );
      }
    path = fine;
  }
  if (path[0][3] > 0.001 && !open) path.unshift([...path[0].slice(0, 3), 0, 0, path[0][5]]);
  const end = path[path.length - 1];
  if (end[3] > 0.001) path.push([...end.slice(0, 3), 0, 0, end[5]]);
  const centres = path.map((r) => new T.Vector3(...r));
  const dir = new T.Vector3(0, 1, 0),
    deep = new T.Vector3(...ref),
    across = new T.Vector3();
  const points = [],
    uv = [],
    faces = [],
    tones = [];
  // Unroll at a constant density and fold the paint back at the far side, so there is no visible seam.
  const girth = Math.PI * Math.max(...path.map((r) => Math.max(r[3], r[4]))) * grain;
  let run = 0;
  path.forEach(([, , , w, d, tone], i) => {
    const step = new T.Vector3().subVectors(
      centres[Math.min(i + 1, path.length - 1)],
      centres[Math.max(0, i - 1)],
    );
    if (step.lengthSq() > 1e-10) dir.copy(step).normalize();
    if (i) run += centres[i].distanceTo(centres[i - 1]);
    // Carry the previous frame forward, which avoids twists where the limb runs parallel to the reference.
    const next = deep.clone().addScaledVector(dir, -deep.dot(dir));
    if (next.lengthSq() < 0.01) next.set(0, 1, 0).addScaledVector(dir, -dir.y);
    deep.copy(next.normalize());
    across.crossVectors(dir, deep);
    for (let j = 0; j <= sides; j++) {
      const a = (j / sides) * Math.PI * 2,
        c = Math.cos(a) * w,
        s = Math.sin(a) * d;
      points.push(
        centres[i].x + across.x * c + deep.x * s,
        centres[i].y + across.y * c + deep.y * s,
        centres[i].z + across.z * c + deep.z * s,
      );
      uv.push(girth * (1 - Math.abs((2 * j) / sides - 1)), run * grain);
      tones.push(tone);
    }
  });
  const row = sides + 1;
  for (let i = 0; i < path.length - 1; i++)
    for (let j = 0; j < sides; j++) {
      const a = i * row + j,
        b = a + row;
      if (path[i + 1][3] > 0.001 || path[i + 1][4] > 0.001) faces.push(a, b, b + 1);
      if (path[i][3] > 0.001 || path[i][4] > 0.001) faces.push(a, b + 1, a + 1);
    }
  const g = bake(points, uv, faces, null, tones);
  // The two vertices on the seam must share one normal.
  const n = g.attributes.normal,
    a = new T.Vector3(),
    b = new T.Vector3();
  for (let i = 0; i < path.length; i++) {
    a.fromBufferAttribute(n, i * row)
      .add(b.fromBufferAttribute(n, i * row + sides))
      .normalize();
    n.setXYZ(i * row, a.x, a.y, a.z);
    n.setXYZ(i * row + sides, a.x, a.y, a.z);
  }
  return g;
}

// A bent plate of armour or a hanging cloth: `at(u, v)` places the surface, u from -1 to 1 and v from 0 to 1.
// Thick plates get a hard rim turned inwards, which reads as solid metal without a second face.
export function shell(at, { nu = 8, nv = 6, thick = 0, repeat = [1, 1] } = {}) {
  const points = [],
    uv = [],
    faces = [],
    normals = [];
  const p = new T.Vector3(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    n = new T.Vector3();
  const grid = [];
  const read = (u, v, target) => target.set(...at(Math.max(-1, Math.min(1, u)), clamp01(v)));
  for (let i = 0; i <= nv; i++)
    for (let j = 0; j <= nu; j++) {
      const u = (2 * j) / nu - 1,
        v = i / nv;
      read(u, v, p);
      read(u + 0.02, v, a).sub(read(u - 0.02, v, b));
      n.copy(a);
      read(u, v + 0.02, a).sub(read(u, v - 0.02, b));
      n.cross(a).negate().normalize();
      if (!Number.isFinite(n.x) || n.lengthSq() < 0.5) n.set(0, 0, 1);
      grid.push([p.clone(), n.clone(), (u + 1) / 2, 1 - v]);
    }
  for (const [q, m, s, t] of grid) {
    points.push(q.x, q.y, q.z);
    normals.push(m.x, m.y, m.z);
    uv.push(s * repeat[0], t * repeat[1]);
  }
  for (let i = 0; i < nv; i++)
    for (let j = 0; j < nu; j++) {
      const k = i * (nu + 1) + j,
        l = k + nu + 1;
      faces.push(k, l, l + 1, k, l + 1, k + 1);
    }
  if (thick) {
    const edge = rim(nu, nv);
    edge.forEach((k, i) => {
      const [q, m, s, t] = grid[k],
        [r, o] = grid[edge[(i + 1) % edge.length]];
      a.subVectors(r, q);
      n.crossVectors(m, a).normalize();
      if (!Number.isFinite(n.x)) return;
      const base = points.length / 3;
      for (const [x, y, lift] of [
        [q, m, 0],
        [r, o, 0],
        [q, m, -thick],
        [r, o, -thick],
      ]) {
        points.push(x.x + y.x * lift, x.y + y.y * lift, x.z + y.z * lift);
        normals.push(n.x, n.y, n.z);
        uv.push(s * repeat[0], t * repeat[1]);
      }
      faces.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    });
  }
  return bake(points, uv, faces, normals);
}
function rim(nu, nv) {
  const loop = [];
  for (let j = 0; j < nu; j++) loop.push(j);
  for (let i = 0; i < nv; i++) loop.push(i * (nu + 1) + nu);
  for (let j = nu; j > 0; j--) loop.push(nv * (nu + 1) + j);
  for (let i = nv; i > 0; i--) loop.push(i * (nu + 1));
  return loop;
}
// The gilded moulding that runs around the border of a shell, or along just its lower edge.
export function piping(at, r, { nu = 8, nv = 6, hem = false, sides = 4 } = {}) {
  const spots = hem
    ? Array.from({ length: nu + 1 }, (_, j) => [(2 * j) / nu - 1, 1])
    : rim(nu, nv).map((k) => [(2 * (k % (nu + 1))) / nu - 1, Math.floor(k / (nu + 1)) / nv]);
  if (!hem) spots.push(spots[0]);
  const path = spots.map(([u, v]) => [...at(u, v), r, r]);
  return tube(path, { sides });
}

// A boulder: a dense sphere planed flat by random cuts, so its facets stay crisp and its edges catch light.
export function rock(seed, [w, h, d], { cuts = 11, detail = 3, deep = 0.68 } = {}) {
  const ball = new T.IcosahedronGeometry(1, detail),
    { position } = ball.attributes;
  const lookup = new Map(),
    points = [],
    faces = [],
    uv = [],
    p = new T.Vector3(),
    n = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    const key = [p.x, p.y, p.z].map((v) => Math.round(v * 1e4)).join();
    if (!lookup.has(key)) {
      lookup.set(key, points.length / 3);
      for (let k = 0; k < cuts; k++) {
        const y = 1 - (2 * (k + 0.5)) / cuts + 0.3 * wobble(seed + k * 7.3),
          a = k * 2.4 + seed + wobble(seed * 3 + k) * 0.6;
        n.set(
          Math.cos(a) * Math.sqrt(Math.max(0, 1 - y * y)),
          y,
          Math.sin(a) * Math.sqrt(Math.max(0, 1 - y * y)),
        );
        n.normalize();
        p.addScaledVector(n, -Math.max(0, p.dot(n) - (deep + 0.22 * hash(seed + k * 3.1))));
      }
      points.push(p.x * w, p.y * h, p.z * d);
      uv.push(0, 0);
    }
    faces.push(lookup.get(key));
  }
  return bake(points, uv, faces);
}

// A faceted crystal growing up from the origin, with a pale tip and one flat colour per face.
export function shard(seed, r, h, sides = 6) {
  const points = [],
    faces = [],
    uv = [],
    tones = [];
  const rings = [
    [0, 0.72, 0.42],
    [0.36, 1, 0.8],
    [0.74, 0.74, 1.12],
    [1, 0.02, 1.7],
  ];
  const lean = [wobble(seed) * 0.12 * h, wobble(seed + 5) * 0.12 * h];
  const at = (i, j) => {
    const [y, w] = rings[i],
      a = ((j % sides) / sides) * Math.PI * 2,
      k = w * r * (0.86 + 0.28 * hash(seed + (j % sides)));
    return [
      Math.cos(a) * k + lean[0] * y,
      (y - (i === 2 ? 0.1 * hash(seed + j + 40) : 0)) * h,
      Math.sin(a) * k + lean[1] * y,
    ];
  };
  for (let j = 0; j < sides; j++) {
    const face = 0.62 + 0.62 * hash(seed + j * 3.7);
    for (let i = 0; i < 3; i++) {
      const base = points.length / 3;
      for (const [m, k] of [
        [i, j],
        [i, j + 1],
        [i + 1, j],
        [i + 1, j + 1],
      ]) {
        points.push(...at(m, k));
        uv.push(hash(j) + (k - j) * 0.4, rings[m][0]);
        tones.push(face * rings[m][2]);
      }
      faces.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }
  return bake(points, uv, faces, null, tones);
}

// Distance fields for flesh, bark and skulls. Shapes melt together or bite holes in one another.
export const ball =
  (x, y, z, w, h = w, d = w) =>
  (a, b, c) => {
    const p = (a - x) / w,
      q = (b - y) / h,
      r = (c - z) / d,
      k = Math.sqrt(p * p + q * q + r * r);
    return (k - 1) * Math.min(w, h, d) * (k > 1 ? 1.15 : 1);
  };
export const limb = (ax, ay, az, bx, by, bz, r, s = r) => {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az,
    inv = 1 / (dx * dx + dy * dy + dz * dz);
  return (x, y, z) => {
    const u = clamp01(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) * inv);
    return Math.hypot(x - ax - dx * u, y - ay - dy * u, z - az - dz * u) - r - (s - r) * u;
  };
};
export const meld =
  (k, ...shapes) =>
  (x, y, z) => {
    let d = shapes[0](x, y, z);
    for (let i = 1; i < shapes.length; i++) {
      const e = shapes[i](x, y, z),
        m = Math.max(0, k - Math.abs(d - e)) / k;
      d = Math.min(d, e) - m * m * k * 0.25;
    }
    return d;
  };
export const gouge = (k, body, ...tools) => {
  const tool = meld(k, ...tools);
  return (x, y, z) => {
    const d = body(x, y, z),
      e = -tool(x, y, z),
      m = Math.max(0, k - Math.abs(d - e)) / k;
    return Math.max(d, e) + m * m * k * 0.25;
  };
};
// Surface nets over the field. Forms are mirrored about x = 0 unless `mirror` is false.
export function carve(field, step, [w, low, high, back, front], { mirror = true } = {}) {
  const f = mirror ? (x, y, z) => field(Math.abs(x), y, z) : field;
  const nx = 2 * Math.ceil(w / step) + 3,
    ny = Math.ceil((high - low) / step) + 3,
    nz = Math.ceil((front - back) / step) + 3;
  const ox = (-(nx - 1) / 2) * step,
    oy = low - step,
    oz = back - step,
    layer = nx * ny;
  const values = new Float32Array(layer * nz);
  for (let k = 0, i = 0; k < nz; k++)
    for (let j = 0; j < ny; j++)
      for (let l = 0; l < nx; l++) values[i++] = f(ox + l * step, oy + j * step, oz + k * step);
  const lookup = new Int32Array(values.length).fill(-1),
    corner = [0, 1, nx, nx + 1, layer, layer + 1, layer + nx, layer + nx + 1],
    axis = [1, nx, layer];
  const points = [],
    normals = [],
    faces = [],
    uv = [],
    n = new T.Vector3(),
    e = step * 0.35;
  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const i = x + y * nx + z * layer;
        let mask = 0;
        for (let j = 0; j < 8; j++) if (values[i + corner[j]] < 0) mask |= 1 << j;
        if (!mask || mask === 255) continue;
        const sum = [0, 0, 0];
        let count = 0;
        for (let dir = 0; dir < 3; dir++)
          for (let j = 0; j < 8; j++) {
            if (j & (1 << dir)) continue;
            const a = values[i + corner[j]],
              b = values[i + corner[j | (1 << dir)]];
            if (a < 0 === b < 0) continue;
            for (let q = 0; q < 3; q++) sum[q] += q === dir ? a / (a - b) : (j >> q) & 1;
            count++;
          }
        const px = ox + step * (x + sum[0] / count),
          py = oy + step * (y + sum[1] / count),
          pz = oz + step * (z + sum[2] / count);
        lookup[i] = points.length / 3;
        points.push(px, py, pz);
        uv.push(0, 0);
        n.set(
          f(px + e, py, pz) - f(px - e, py, pz),
          f(px, py + e, pz) - f(px, py - e, pz),
          f(px, py, pz + e) - f(px, py, pz - e),
        ).normalize();
        normals.push(n.x, n.y, n.z);
        for (let j = 0; j < 3; j++) {
          if (values[i] < 0 === values[i + axis[j]] < 0) continue;
          const b = axis[(j + 1) % 3],
            c = axis[(j + 2) % 3],
            q = [lookup[i], lookup[i - b], lookup[i - b - c], lookup[i - c]];
          if (q.some((v) => v === undefined || v < 0)) continue;
          if (mask & 1) faces.push(q[0], q[1], q[2], q[2], q[3], q[0]);
          else faces.push(q[0], q[3], q[2], q[2], q[1], q[0]);
        }
      }
  return bake(points, uv, faces, normals);
}

// Joints are [parent, x, y, z] in the standing pose. Everything is modelled in that pose, then bound to the
// joints.
export class Carving {
  constructor(joints) {
    this.joints = joints;
    this.names = Object.keys(joints);
    this.points = [];
    this.normals = [];
    this.colors = [];
    this.brush = [];
    this.fire = [];
    this.bones = [];
    this.weights = [];
    this.faces = [];
    this.sprites = { points: [], corners: [], sparks: [], colors: [], bones: [], weights: [], faces: [] };
    this.waiting = null; // parts that are laid on one after the other, for whoever has time
  }
  // As `sculpt` and then finish(), in steps.
  *shaped(sculpt, how) {
    const parts = (this.waiting = []);
    sculpt(this);
    this.waiting = null;
    yield;
    for (const [g, how] of parts) {
      const form = typeof g === 'function' ? g() : g;
      yield;
      this.lay(form, how);
      yield;
    }
    return yield* this.finishing(how);
  }
  // How strongly each joint of a chain moves a point: a soft hinge at every joint after the first.
  influence(chain, p, soft, out) {
    let rest = 1;
    for (let i = 0; i < chain.length; i++) {
      let next = 0;
      if (i < chain.length - 1) {
        const a = this.joints[chain[i]],
          b = this.joints[chain[i + 1]],
          c = this.joints[chain[i + 2]] || [0, 2 * b[1] - a[1], 2 * b[2] - a[2], 2 * b[3] - a[3]];
        const dx = c[1] - a[1],
          dy = c[2] - a[2],
          dz = c[3] - a[3];
        const along = ((p.x - b[1]) * dx + (p.y - b[2]) * dy + (p.z - b[3]) * dz) / Math.hypot(dx, dy, dz);
        next = ease(0.5 + along / (2 * soft));
      }
      out.push([this.names.indexOf(chain[i]), rest * (1 - next)]);
      rest *= next;
    }
  }
  bind(chain, p, soft, bones, weights) {
    const pull = [];
    this.influence(chain, p, soft, pull);
    pull.sort((a, b) => b[1] - a[1]);
    const total = pull.slice(0, 4).reduce((sum, [, w]) => sum + w, 0);
    for (let i = 0; i < 4; i++) {
      bones.push(pull[i]?.[0] ?? 0);
      weights.push((pull[i]?.[1] ?? 0) / total);
    }
  }
  // tile: a painted material. bone: a joint or chain of joints. side: -1 mirrors a part modelled on the left,
  // swapping joints named with a trailing + for their twins. tri: metres-to-texture scale for unwrapped
  // forms. map: project the paint straight on from local coordinates. dye: alter the colour of single points.
  // `g` may be a function that carves it, so that this too can wait its turn.
  add(g, how) {
    if (this.waiting) this.waiting.push([g, how]);
    else this.lay(typeof g === 'function' ? g() : g, how);
  }
  lay(
    g,
    {
      tile,
      c = 0xffffff,
      bone = this.names[0],
      at = [0, 0, 0],
      turn = [0, 0, 0],
      size = 1,
      side = 1,
      glow = 0,
      sway = 0,
      soft = 0.09,
      tri = 0,
      uv = [1, 1],
      map: chart,
      dye,
    },
  ) {
    const chain = (Array.isArray(bone) ? bone : [bone]).map((b) => (side < 0 ? b.replace('+', '-') : b));
    const scale = Array.isArray(size) ? new T.Vector3(...size) : new T.Vector3(size, size, size);
    const m = new T.Matrix4().compose(
      new T.Vector3(...at),
      new T.Quaternion().setFromEuler(new T.Euler(...turn)),
      scale,
    );
    if (side < 0) m.premultiply(new T.Matrix4().makeScale(-1, 1, 1));
    const nm = new T.Matrix3().getNormalMatrix(m),
      flip = m.determinant() < 0,
      base = this.points.length / 3;
    const { position, normal, uv: map, tone } = g.attributes;
    const p = new T.Vector3(),
      n = new T.Vector3(),
      paint = new T.Color(c),
      col = new T.Color();
    const worn = edges(g);
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i);
      col.copy(paint);
      const flat = chart?.(p.x, p.y, p.z);
      if (dye) dye(col, p.x, p.y, p.z);
      p.applyMatrix4(m);
      n.fromBufferAttribute(normal, i).applyMatrix3(nm).normalize();
      col.multiplyScalar((tone?.getX(i) ?? 1) * worn[i]);
      this.points.push(p.x, p.y, p.z);
      this.normals.push(n.x, n.y, n.z);
      this.colors.push(col.r, col.g, col.b);
      if (tri) this.brush.push(tri, 0, tile + 100);
      else if (flat) this.brush.push(...flat, tile);
      else this.brush.push(map.getX(i) * uv[0], map.getY(i) * uv[1], tile);
      this.fire.push(
        typeof glow === 'function' ? glow(p) : glow,
        typeof sway === 'function' ? sway(p) : sway,
      );
      this.bind(chain, p, soft, this.bones, this.weights);
    }
    const { index } = g;
    for (let i = 0; i < index.count; i += 3) {
      const a = base + index.getX(i),
        b = base + index.getX(i + 1),
        d = base + index.getX(i + 2);
      if (flip) this.faces.push(a, d, b);
      else this.faces.push(a, b, d);
    }
  }
  both(draw) {
    for (const side of [1, -1]) draw(side);
  }
  // Glowing sprites. kind: 0 halo, 1 flame, 2 mist, 4 spark. rise is metres climbed in one life.
  spark(kind, bone, [x, y, z], r, c, { rise = 0, rate = 1, seed = this.sprites.points.length } = {}) {
    const s = this.sprites,
      base = s.points.length / 3,
      col = new T.Color(c),
      p = new T.Vector3(x, y, z);
    for (const [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      s.points.push(x, y, z);
      s.corners.push(u, v, rise, rate);
      s.sparks.push(kind, hash(seed), r);
      s.colors.push(col.r, col.g, col.b);
      this.bind([bone], p, 0.1, s.bones, s.weights);
    }
    s.faces.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  // A translucent streamer that fades towards its hem.
  veil(at, bone, c, { nu = 4, nv = 9, soft = 0.2, seed = 0, sway = 0.1 } = {}) {
    const g = shell(at, { nu, nv }),
      s = this.sprites,
      base = s.points.length / 3,
      col = new T.Color(c),
      p = new T.Vector3();
    for (let i = 0; i < g.attributes.position.count; i++) {
      p.fromBufferAttribute(g.attributes.position, i);
      s.points.push(p.x, p.y, p.z);
      s.corners.push(g.attributes.uv.getX(i) * 2 - 1, 1 - g.attributes.uv.getY(i), sway, 1);
      s.sparks.push(3, hash(seed), 0);
      s.colors.push(col.r, col.g, col.b);
      this.bind(Array.isArray(bone) ? bone : [bone], p, soft, s.bones, s.weights);
    }
    for (let i = 0; i < g.index.count; i++) s.faces.push(base + g.index.getX(i));
  }
  // Bake contact shadow and a sky-to-ground wash into the colours, then hand over finished buffers.
  finish(how) {
    return atOnce(this.finishing(how));
  }
  *finishing({ ground = 0.6, height = 2.4 } = {}) {
    const { points, normals, colors, fire } = this,
      shade = yield* occlusion(points, normals, this.faces);
    for (let i = 0; i < shade.length; i++) {
      const lit = fire[i * 2] > 0.4 ? 1 : shade[i],
        up = 0.5 + 0.5 * normals[i * 3 + 1],
        wash = fire[i * 2] > 0.4 ? 1 : mix(ground, 1.1, ease(points[i * 3 + 1] / (height * 0.8)));
      // Shadows lean to violet and lit planes to amber, as in the title painting.
      const tint = fire[i * 2] > 0.4 ? [1, 1, 1] : [0.66 + 0.46 * up, 0.66 + 0.4 * up, 0.9 + 0.12 * up];
      for (let k = 0; k < 3; k++) colors[i * 3 + k] *= tint[k] * wash * mix([0.13, 0.1, 0.24][k], 1, lit);
    }
    const solid = new T.BufferGeometry();
    solid.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    solid.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    solid.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    solid.setAttribute('paintUV', new T.Float32BufferAttribute(this.brush, 3));
    solid.setAttribute('fire', new T.Float32BufferAttribute(fire, 2));
    solid.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.bones, 4));
    solid.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weights, 4));
    solid.setIndex(this.faces);
    const s = this.sprites;
    if (!s.points.length) return { solid };
    const aura = new T.BufferGeometry();
    aura.setAttribute('position', new T.Float32BufferAttribute(s.points, 3));
    aura.setAttribute('color', new T.Float32BufferAttribute(s.colors, 3));
    aura.setAttribute('corner', new T.Float32BufferAttribute(s.corners, 4));
    aura.setAttribute('spark', new T.Float32BufferAttribute(s.sparks, 3));
    aura.setAttribute('skinIndex', new T.Uint16BufferAttribute(s.bones, 4));
    aura.setAttribute('skinWeight', new T.Float32BufferAttribute(s.weights, 4));
    aura.setIndex(s.faces);
    return { solid, aura };
  }
}

// Convex edges wear pale and creases hold grime, the way a miniature painter dry-brushes a figure.
function edges(g) {
  const { position, normal } = g.attributes,
    { index } = g,
    bend = new Float32Array(position.count),
    count = new Float32Array(position.count);
  const p = new T.Vector3(),
    q = new T.Vector3(),
    n = new T.Vector3();
  const visit = (a, b) => {
    p.fromBufferAttribute(position, a);
    q.fromBufferAttribute(position, b).sub(p);
    const length = q.length();
    if (length < 1e-6) return;
    bend[a] -= n.fromBufferAttribute(normal, a).dot(q) / length;
    count[a]++;
  };
  for (let i = 0; i < index.count; i += 3)
    for (let k = 0; k < 3; k++) {
      visit(index.getX(i + k), index.getX(i + ((k + 1) % 3)));
      visit(index.getX(i + ((k + 1) % 3)), index.getX(i + k));
    }
  return bend.map((b, i) => (count[i] ? Math.min(1.5, Math.max(0.55, 0.93 + (1.25 * b) / count[i])) : 1));
}

// Ambient occlusion from a coarse voxel cast of the whole figure.
function* occlusion(points, normals, faces) {
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i++) {
    low[i % 3] = Math.min(low[i % 3], points[i]);
    high[i % 3] = Math.max(high[i % 3], points[i]);
  }
  const cell = Math.max(...high.map((v, k) => v - low[k])) / 58,
    size = high.map((v, k) => Math.ceil((v - low[k]) / cell) + 3);
  const cast = new Uint8Array(size[0] * size[1] * size[2]);
  const slot = (x, y, z) => {
    const i = Math.floor((x - low[0]) / cell) + 1,
      j = Math.floor((y - low[1]) / cell) + 1,
      k = Math.floor((z - low[2]) / cell) + 1;
    return i < 0 || j < 0 || k < 0 || i >= size[0] || j >= size[1] || k >= size[2]
      ? -1
      : i + size[0] * (j + size[1] * k);
  };
  const at = (i, k) => points[i * 3 + k];
  for (let f = 0; f < faces.length; f += 3) {
    if (f % 6000 === 5997) yield;
    const [a, b, c] = [faces[f], faces[f + 1], faces[f + 2]];
    const reach = Math.max(
      ...[0, 1, 2].map(
        (k) => Math.max(at(a, k), at(b, k), at(c, k)) - Math.min(at(a, k), at(b, k), at(c, k)),
      ),
    );
    const n = Math.min(12, Math.ceil(reach / cell));
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= n - i; j++) {
        const u = n ? i / n : 0,
          v = n ? j / n : 0,
          w = 1 - u - v;
        cast[slot(...[0, 1, 2].map((k) => at(a, k) * w + at(b, k) * u + at(c, k) * v))] = 1;
      }
  }
  const rays = Array.from({ length: 16 }, (_, i) => {
    const y = 1 - (2 * i + 1) / 16,
      r = Math.sqrt(1 - y * y);
    return [Math.cos(i * 2.4) * r, y, Math.sin(i * 2.4) * r];
  });
  yield;
  const shade = new Float32Array(points.length / 3);
  for (let i = 0; i < shade.length; i++) {
    if (i % 1000 === 999) yield;
    const [nx, ny, nz] = [normals[i * 3], normals[i * 3 + 1], normals[i * 3 + 2]];
    let open = 0,
      total = 0;
    for (const [x, y, z] of rays) {
      const facing = x * nx + y * ny + z * nz;
      if (facing < 0.12) continue;
      total += facing;
      let seen = 1;
      for (let s = 2; s <= 7; s++) {
        const k = slot(
          at(i, 0) + (nx * 0.8 + x * s) * cell,
          at(i, 1) + (ny * 0.8 + y * s) * cell,
          at(i, 2) + (nz * 0.8 + z * s) * cell,
        );
        if (k >= 0 && cast[k]) {
          seen = ((s - 2) / 6) * 0.8;
          break;
        }
      }
      open += facing * seen;
    }
    shade[i] = total ? ease(0.12 + (0.95 * open) / total) : 1;
  }
  return shade;
}
