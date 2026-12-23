import * as T from './lib/three.module.min.js';
import { pelt, peltMaterial } from './pelt.js';
import { recede } from './distance.js';
import { extremes } from './ground.js';

// A clay table for creatures. A sculpture is a set of named bones, soft volumes that melt into one another, and
// hard details such as tusks, plates and tufts. Everything ends up in one skinned mesh, so an animal of any
// complexity costs a single draw call and its shoulders bend without seams.
const { smoothstep, lerp, clamp } = T.MathUtils;
export const ramp = (a, b, n) => (a < b ? smoothstep(n, a, b) : 1 - smoothstep(n, b, a));
export const hue = (hex) => new T.Color(hex);
const other = (bone) => (bone.endsWith('L') ? bone.slice(0, -1) + 'R' : bone);
const flowing = 32,
  dyed = 64;

// Volumes are described for the animal's left side (x > 0) and reflected. Bones ending in L have a twin.
export const ball = (bone, x, y, z, w, h, d, { pitch = 0, k = 0.09, carve = false } = {}) => {
  const cs = Math.cos(pitch),
    sn = Math.sin(pitch),
    r = Math.max(h, d);
  return {
    bone,
    k,
    carve,
    low: [x - w, y - r, z - r],
    high: [x + w, y + r, z + r],
    at(px, py, pz) {
      const dx = px - x,
        a = py - y,
        b = pz - z;
      const dy = a * cs + b * sn,
        dz = b * cs - a * sn;
      const near = Math.sqrt((dx / w) ** 2 + (dy / h) ** 2 + (dz / d) ** 2);
      const slope = Math.sqrt((dx / (w * w)) ** 2 + (dy / (h * h)) ** 2 + (dz / (d * d)) ** 2);
      return slope < 1e-6 ? -Math.min(w, h, d) : (near * (near - 1)) / slope;
    },
  };
};
// A tapered capsule from one joint to the next. `wide` stretches it sideways.
export const limb = (
  bone,
  [ax, ay, az, ra],
  [bx, by, bz, rb],
  { k = 0.07, wide = 1, carve = false } = {},
) => {
  const ux = bx - ax,
    uy = by - ay,
    uz = bz - az,
    len = ux * ux + uy * uy + uz * uz;
  const r = Math.max(ra, rb);
  return {
    bone,
    k,
    carve,
    low: [Math.min(ax, bx) - r * wide, Math.min(ay, by) - r, Math.min(az, bz) - r],
    high: [Math.max(ax, bx) + r * wide, Math.max(ay, by) + r, Math.max(az, bz) + r],
    at(px, py, pz) {
      const t = clamp(((px - ax) * ux + (py - ay) * uy + (pz - az) * uz) / len, 0, 1);
      const dx = (px - ax - ux * t) / wide,
        dy = py - ay - uy * t,
        dz = pz - az - uz * t;
      return Math.sqrt(dx * dx + dy * dy + dz * dz) - ra - (rb - ra) * t;
    },
  };
};

const a = new T.Vector3(),
  b = new T.Vector3(),
  c = new T.Vector3();
const vec = (v) => (Array.isArray(v) ? new T.Vector3().fromArray(v) : new T.Vector3(v.x, v.y, v.z));

// A point where only folded faces meet, such as the tip of a horn, has no direction of its own and would be lit at
// random. It borrows that of its neighbours.
function settle(normal, faces) {
  const lone = (i) => Math.hypot(normal.getX(i), normal.getY(i), normal.getZ(i)) < 0.5;
  for (let i = 0; i < normal.count; i++) {
    if (!lone(i)) continue;
    const sum = new T.Vector3();
    for (let f = 0; f < faces.length; f += 3) {
      const three = [faces[f], faces[f + 1], faces[f + 2]];
      if (three.includes(i))
        for (const j of three) sum.add(new T.Vector3(normal.getX(j), normal.getY(j), normal.getZ(j)));
    }
    if (sum.lengthSq() < 1e-6) sum.set(0, 1, 0);
    sum.normalize();
    normal.setXYZ(i, sum.x, sum.y, sum.z);
  }
}
export class Sculpt {
  // bones: [name, parent, x, y, z] at rest, in the animal's own space with its feet on y = 0.
  constructor(bones) {
    this.bones = [];
    this.index = {};
    for (const bone of bones) this.joint(...bone);
    this.volumes = [];
    this.position = [];
    this.normal = [];
    this.color = [];
    this.uv = [];
    this.skin = [];
    this.weight = [];
    this.faces = [];
    this.spares = [];
  }
  joint(name, parent, x, y, z) {
    for (const [n, up, s] of name.endsWith('L')
      ? [
          [name, parent, 1],
          [other(name), other(parent), -1],
        ]
      : [[name, parent, 1]]) {
      this.index[n] = this.bones.length;
      this.bones.push({ name: n, parent: up && this.index[up], at: new T.Vector3(s * x, y, z) });
    }
  }
  // Every pair of eyes rides on bones of its own, which sleep can press flat until only the lash line is left.
  // A `lid` is a bone that does the opposite: it spreads as the eye closes.
  socket(bone, { x, y, z }, kind = 'eye') {
    const name = kind + this.bones.length + 'L';
    this.joint(name, bone, x, y, z);
    return name;
  }
  // Whatever `draw` adds can be left off later: a saddle and its blanket, when the rider's robe covers them.
  spare(draw) {
    const from = this.faces.length;
    draw();
    this.spares.push([from, this.faces.length]);
  }
  // Signed distance to everything sculpted so far.
  depth(x, y, z, volumes = this.volumes) {
    x = Math.abs(x);
    let d = 10;
    for (const v of volumes) {
      const n = v.carve ? -v.at(x, y, z) : v.at(x, y, z);
      if (v.carve) {
        const m = Math.max(0, v.k - Math.abs(d - n)) / v.k;
        d = Math.max(d, n) + m * m * v.k * 0.25;
      } else {
        const m = Math.max(0, v.k - Math.abs(d - n)) / v.k;
        d = Math.min(d, n) - m * m * v.k * 0.25;
      }
    }
    return d;
  }
  // The nearest point of the skin, with its outward direction.
  on(point, volumes = this.volumes) {
    const p = vec(point),
      n = new T.Vector3(),
      e = 0.004;
    for (let i = 0; i < 9; i++) {
      const d = this.depth(p.x, p.y, p.z, volumes);
      n.set(
        this.depth(p.x + e, p.y, p.z, volumes) - this.depth(p.x - e, p.y, p.z, volumes),
        this.depth(p.x, p.y + e, p.z, volumes) - this.depth(p.x, p.y - e, p.z, volumes),
        this.depth(p.x, p.y, p.z + e, volumes) - this.depth(p.x, p.y, p.z - e, volumes),
      ).normalize();
      p.addScaledVector(n, -0.9 * d);
    }
    return { p, n };
  }
  // Bones share a vertex in proportion to how close their flesh lies to it.
  weigh(x, y, z, volumes = this.volumes, soft = 0.055) {
    const side = x < 0,
      near = new Map();
    let least = Infinity;
    const found = volumes
      .filter((v) => !v.carve)
      .map((v) => {
        const d = v.at(Math.abs(x), y, z);
        least = Math.min(least, d);
        return [v.bone, d];
      });
    for (const [bone, d] of found) {
      const w = Math.exp((least - d) / soft),
        i = this.index[side ? other(bone) : bone];
      if (w > 0.02) near.set(i, Math.max(near.get(i) || 0, w));
    }
    const top = [...near].sort((p, q) => q[1] - p[1]).slice(0, 4),
      sum = top.reduce((s, t) => s + t[1], 0);
    while (top.length < 4) top.push([0, 0]);
    return { skin: top.map((t) => t[0]), weight: top.map((t) => t[1] / sum) };
  }
  shares(list, side) {
    const all = [...list, ...Array(4 - list.length).fill([this.bones[0].name, 0])];
    return { skin: all.map(([n]) => this.index[side > 0 ? n : other(n)]), weight: all.map(([, w]) => w) };
  }
  rigid(bone) {
    return { skin: [this.index[bone], 0, 0, 0], weight: [1, 0, 0, 0] };
  }
  // Append a finished patch: points, faces, colours and brush coordinates. `pair` adds its mirror image.
  // `bone` fixes it to one bone; `anchor` lets it ride with the flesh at one point; otherwise each vertex follows
  // the flesh beside it, or the bones that `blend(i)` lists as [name, share] pairs.
  patch(
    points,
    faces,
    colors,
    uv,
    { layer = pelt.plain, coat = false, bone, anchor, pair = false, normals, blend } = {},
  ) {
    const code = layer + (coat ? dyed : 0);
    const g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        points.flatMap((p) => [p.x, p.y, p.z]),
        3,
      ),
    );
    g.setIndex(faces);
    g.computeVertexNormals();
    const n = g.attributes.normal;
    settle(n, faces);
    for (const s of pair ? [1, -1] : [1]) {
      const start = this.position.length / 3;
      const held = bone
        ? this.rigid(s > 0 ? bone : other(bone))
        : anchor && this.weigh(anchor.x * s, anchor.y, anchor.z);
      points.forEach((p, i) => {
        this.position.push(p.x * s, p.y, p.z);
        const m = normals?.[i];
        this.normal.push((m ? m.x : n.getX(i)) * s, m ? m.y : n.getY(i), m ? m.z : n.getZ(i));
        this.color.push(colors[i * 3], colors[i * 3 + 1], colors[i * 3 + 2]);
        this.uv.push(uv[i * 2], uv[i * 2 + 1], code);
        const { skin, weight } = held || (blend ? this.shares(blend(i), s) : this.weigh(p.x * s, p.y, p.z));
        this.skin.push(...skin);
        this.weight.push(...weight);
      });
      for (let i = 0; i < faces.length; i += 3)
        this.faces.push(
          start + faces[i],
          start + faces[i + (s > 0 ? 1 : 2)],
          start + faces[i + (s > 0 ? 2 : 1)],
        );
    }
  }
  // Skin a union of volumes with surface nets, shade its hollows, and paint it.
  // `fine` lists [axis, from, to, step] slabs that need a closer mesh, such as a face or a paw.
  flesh(
    volumes,
    paint,
    { step = 0.06, fine = [], layer = pelt.fur, grain = 1.1, lie = 1, coat = true, soft } = {},
  ) {
    this.volumes.push(...volumes);
    const low = [0, 0, 0],
      high = [0, 0, 0];
    for (let i = 0; i < 3; i++) {
      low[i] = Math.min(...volumes.map((v) => (v.carve ? Infinity : v.low[i] - v.k * 0.3)));
      high[i] = Math.max(...volumes.map((v) => (v.carve ? -Infinity : v.high[i] + v.k * 0.3)));
    }
    const axis = (i) => {
      const at = [];
      const pace = (n) =>
        fine.reduce((s, [k, from, to, f]) => (k === i && n >= from && n <= to ? Math.min(s, f) : s), step);
      if (i === 0) {
        // Keep the middle of the grid on x = 0 so that both halves of the animal match.
        for (let n = pace(0) / 2; n < high[0] + step * 2; n += pace(n)) at.push(n);
        return [...at.map((n) => -n).reverse(), ...at];
      }
      for (let n = low[i] - step; n < high[i] + step * 2; n += pace(n)) at.push(n);
      return at;
    };
    const xs = axis(0),
      ys = axis(1),
      zs = axis(2);
    const nx = xs.length,
      ny = ys.length,
      nz = zs.length,
      plane = nx * ny,
      half = nx / 2;
    const field = new Float32Array(plane * nz).fill(10);
    const span = (list, from, to) => {
      let i = 0,
        j = list.length;
      while (i < j && list[i] < from) i++;
      while (j > i && list[j - 1] > to) j--;
      return [i, j];
    };
    for (const v of volumes) {
      const pad = v.k + step * 2;
      const [z0, z1] = span(zs, v.low[2] - pad, v.high[2] + pad),
        [y0, y1] = span(ys, v.low[1] - pad, v.high[1] + pad),
        [x0, x1] = span(xs, Math.max(0, v.low[0] - pad), v.high[0] + pad);
      for (let z = z0; z < z1; z++)
        for (let y = y0; y < y1; y++)
          for (let x = Math.max(half, x0); x < x1; x++) {
            const i = x + y * nx + z * plane,
              old = field[i];
            const d = v.carve ? -v.at(xs[x], ys[y], zs[z]) : v.at(xs[x], ys[y], zs[z]);
            const m = Math.max(0, v.k - Math.abs(old - d)) / v.k,
              ease = m * m * v.k * 0.25;
            field[i] = v.carve ? Math.max(old, d) + ease : Math.min(old, d) - ease;
          }
    }
    for (let i = 0; i < field.length; i += nx)
      for (let x = 0; x < half; x++) field[i + x] = field[i + nx - 1 - x];

    const points = [],
      faces = [],
      lookup = new Int32Array(field.length),
      stride = [1, nx, plane];
    const corner = [0, 1, nx, nx + 1, plane, plane + 1, plane + nx, plane + nx + 1];
    for (let z = 0; z < nz - 1; z++)
      for (let y = 0; y < ny - 1; y++)
        for (let x = 0; x < nx - 1; x++) {
          const i = x + y * nx + z * plane;
          let mask = 0;
          for (let j = 0; j < 8; j++) if (field[i + corner[j]] < 0) mask |= 1 << j;
          if (mask === 0 || mask === 255) continue;
          const at = [0, 0, 0];
          let count = 0;
          for (let dir = 0; dir < 3; dir++)
            for (let j = 0; j < 8; j++) {
              if (j & (1 << dir)) continue;
              const p = field[i + corner[j]],
                q = field[i + corner[j | (1 << dir)]];
              if (p < 0 === q < 0) continue;
              for (let k = 0; k < 3; k++) at[k] += k === dir ? p / (p - q) : (j >> k) & 1;
              count++;
            }
          const v = (lookup[i] = points.length);
          points.push(
            new T.Vector3(
              lerp(xs[x], xs[x + 1], at[0] / count),
              lerp(ys[y], ys[y + 1], at[1] / count),
              lerp(zs[z], zs[z + 1], at[2] / count),
            ),
          );
          for (let j = 0; j < 3; j++) {
            if (field[i] < 0 === field[i + stride[j]] < 0) continue;
            const l = lookup[i - stride[(j + 1) % 3]],
              r = lookup[i - stride[(j + 2) % 3]],
              q = lookup[i - stride[(j + 1) % 3] - stride[(j + 2) % 3]];
            if (mask & 1) faces.push(v, l, q, q, r, v);
            else faces.push(v, r, q, q, l, v);
          }
        }
    // Ridges stand out from the average of their neighbours, creases sink below it.
    const drift = points.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < faces.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const d = drift[faces[i + j]];
        for (const k of [1, 2]) {
          const q = points[faces[i + ((j + k) % 3)]];
          d[0] += q.x;
          d[1] += q.y;
          d[2] += q.z;
          d[3]++;
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        points.flatMap((p) => [p.x, p.y, p.z]),
        3,
      ),
    );
    g.setIndex(faces);
    g.computeVertexNormals();
    const colors = [],
      uv = [],
      normals = [],
      skins = [];
    points.forEach((p, i) => {
      const n = new T.Vector3().fromBufferAttribute(g.attributes.normal, i);
      normals.push(n);
      const [x, y, z, count] = drift[i];
      const ridge = clamp(
        ((p.x - x / count) * n.x + (p.y - y / count) * n.y + (p.z - z / count) * n.z) / step,
        -0.3,
        0.3,
      );
      // How open is the sky above this point? Two steps out are enough for armpits, throats and brows.
      let open = 1;
      for (const [reach, share] of [
        [0.09, 0.5],
        [0.24, 0.5],
      ]) {
        const d = this.depth(p.x + n.x * reach, p.y + n.y * reach, p.z + n.z * reach, volumes);
        open -= share * clamp(1 - d / reach, 0, 1);
      }
      const tone = lerp(0.34, 1, clamp(open * 1.15, 0, 1)) * (1 + 1.1 * ridge);
      const col = paint(Math.abs(p.x), p.y, p.z, n);
      colors.push(col.r * tone, col.g * tone, col.b * tone);
      uv.push(grain, lie);
      skins.push(this.weigh(p.x, p.y, p.z, volumes, soft));
    });
    const start = this.position.length / 3,
      code = layer + flowing + (coat ? dyed : 0);
    points.forEach((p, i) => {
      this.position.push(p.x, p.y, p.z);
      this.normal.push(normals[i].x, normals[i].y, normals[i].z);
      this.uv.push(uv[i * 2], uv[i * 2 + 1], code);
      this.skin.push(...skins[i].skin);
      this.weight.push(...skins[i].weight);
    });
    for (const n of colors) this.color.push(n);
    for (const f of faces) this.faces.push(start + f);
  }
  // Sweep an oval along a spine of [x, y, z, width, depth, tone] rings. `tint` may be a list blended root to tip.
  tube(
    rings,
    tint,
    { sides = 6, smooth = 0, axis = [1, 0, 0], tile = [1, 1], twist = 0, edge = 1, ...rest } = {},
  ) {
    if (smooth) rings = refine(rings, smooth);
    const points = [],
      colors = [],
      uv = [],
      faces = [],
      tints = [].concat(tint).map(hue);
    const centre = rings.map((r) => new T.Vector3(r[0], r[1], r[2]));
    const last = rings.length - 1;
    rings.forEach((r, i) => {
      const [, , , w, d = w, tone = 1] = r;
      a.subVectors(centre[Math.min(i + 1, last)], centre[Math.max(i - 1, 0)]).normalize();
      b.fromArray(axis).addScaledVector(a, -a.dot(b));
      if (b.lengthSq() < 0.02) b.set(0, 0, 1).addScaledVector(a, -a.z);
      b.normalize();
      c.crossVectors(a, b);
      const t = i / last,
        at = t * (tints.length - 1),
        k = Math.min(Math.floor(at), tints.length - 2);
      const col = tints.length > 1 ? tints[k].clone().lerp(tints[k + 1], at - k) : tints[0];
      for (let j = 0; j <= sides; j++) {
        const turn = (j / sides) * Math.PI * 2 + twist * t,
          u = Math.sin(turn),
          v = Math.cos(turn);
        points.push(
          centre[i]
            .clone()
            .addScaledVector(b, u * w * 0.5)
            .addScaledVector(c, v * d * 0.5),
        );
        const lit = tone * (edge === 1 ? 1 : lerp(1, edge, Math.abs(u)));
        colors.push(col.r * lit, col.g * lit, col.b * lit);
        uv.push((j / sides) * tile[0], t * tile[1]);
        if (i < last && j < sides) {
          const q = i * (sides + 1) + j,
            s = q + sides + 1;
          faces.push(q, q + 1, s, s, q + 1, s + 1);
        }
      }
    });
    this.patch(points, outward(points, faces), colors, uv, rest);
  }
  // A lock of fur: broad and dark at the root, bright at a point that bends with `droop`.
  tuft(
    root,
    dir,
    length,
    width,
    tint,
    { droop = [0, -0.4, 0], tip, flat = 0.36, sides = 4, steps = 4, ...rest } = {},
  ) {
    const start = vec(root),
      along = vec(dir).normalize(),
      fall = vec(droop);
    const profile = [0.62, 1, 0.86, 0.5, 0];
    const rings = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      a.copy(start)
        .addScaledVector(along, length * t)
        .addScaledVector(fall, length * t * t);
      const w = width * (steps === 4 ? profile[i] : lerp(1, 0, t * t) * (0.7 + 0.3 * Math.sin(Math.PI * t)));
      return [a.x, a.y, a.z, w, w * flat, 0.62 + 0.5 * t];
    });
    b.copy(along).add(fall);
    const axis =
      rest.axis || (Math.abs(start.x) < 0.04 ? [1, 0, 0] : [-start.x * 0.2 - b.z, 0.1, b.x + start.x * 0.4]);
    this.tube(rings, tip === undefined ? tint : [tint, tint, tip], {
      layer: pelt.hair,
      coat: true,
      tile: [0.7, 1],
      anchor: start,
      ...rest,
      sides,
      axis,
    });
  }
  // The same, rooted in the skin and combed along a flow direction.
  lock(near, flow, length, width, tint, { rise = 0.5, sink = 0.03, ...rest } = {}) {
    const { p, n } = this.on(near);
    c.copy(n);
    const dir = vec(flow).normalize().addScaledVector(c, rise);
    // Lay the broad face of the lock against the body.
    const axis = new T.Vector3().crossVectors(dir, c);
    this.tuft(p.addScaledVector(c, -sink), dir, length, width, tint, { axis: axis.toArray(), ...rest });
  }
  spike(from, to, width, tint, { sides = 5, bend = [0, 0, 0], steps = 3, ...rest } = {}) {
    const p = vec(from),
      q = vec(to),
      m = vec(bend);
    const rings = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      a.lerpVectors(p, q, t).addScaledVector(m, Math.sin(Math.PI * t));
      return [a.x, a.y, a.z, width * (1 - t ** 1.4), width * (1 - t ** 1.4), 0.6 + 0.6 * t];
    });
    this.tube(rings, tint, { sides, layer: pelt.horn, ...rest });
  }
  // A bevelled plate. Its outline is a list of [u, v] around the middle; the centre is raised to make a keel.
  plate(
    at,
    size,
    [rx, ry, rz],
    tint,
    { outline = kite, rise = 0.32, rim, uv: spread = 1, bend = 0, ...rest } = {},
  ) {
    const turn = new T.Euler(rx, ry, rz, 'YXZ'),
      place = vec(at);
    const n = outline.length,
      points = [],
      colors = [],
      uv = [],
      faces = [];
    const base = hue(tint),
      edge = hue(rim ?? tint);
    const put = (u, v, h, col, tone) => {
      points.push(
        new T.Vector3(u * size[0], v * size[1], (h - bend * u * u) * size[0]).applyEuler(turn).add(place),
      );
      colors.push(col.r * tone, col.g * tone, col.b * tone);
      uv.push(0.5 + u * spread, 0.5 - v * spread);
    };
    for (const [k, h, col, tone] of [
      [1, -0.06, edge, 0.42],
      [1, 0.06, edge, 1.1],
      [0.8, rise * 0.55, rim === undefined ? base : edge, 1.2],
      [0.72, rise * 0.5, base, 0.6],
      [0.3, rise, base, 1.05],
    ])
      for (const [u, v] of outline) put(u * k, v * k, h, col, tone);
    put(0, 0, rise * 1.04, base, 1.2);
    for (let r = 0; r < 4; r++)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        faces.push(r * n + i, r * n + j, (r + 1) * n + i, (r + 1) * n + i, r * n + j, (r + 1) * n + j);
      }
    for (let i = 0; i < n; i++) faces.push(4 * n + i, 4 * n + ((i + 1) % n), 5 * n);
    this.patch(points, faces, colors, uv, { layer: pelt.chitin, anchor: place, ...rest });
  }
  // A deep-set eye: dark lid, burning iris, slit or round pupil and one bright glint. Calm eyes are mostly pupil.
  eye(
    near,
    facing,
    w,
    h,
    iris,
    { slit = false, calm = false, tilt = 0, out = 0.012, lid = 0x140c14, bone = 'head' } = {},
  ) {
    const { p } = this.on(near);
    bone = this.socket(bone, p);
    const f = vec(facing).normalize();
    const right = new T.Vector3(0, 1, 0).cross(f).normalize(),
      up = new T.Vector3().crossVectors(f, right);
    const points = [],
      colors = [],
      uv = [],
      faces = [];
    const shade = hue(lid),
      core = hue(iris),
      hot = core.clone().multiplyScalar(1.7),
      dark = hue(0x0a0508);
    const rings = calm ? [0, 0.42, 0.56, 0.84, 0.94, 1.12] : [0, 0.24, 0.36, 0.7, 0.84, 1.2],
      n = 12;
    rings.forEach((r, j) => {
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2;
        let u = r * Math.cos(t),
          v = r * Math.sin(t);
        if (slit && j < 3) u *= 0.36;
        else if (slit && j === 3) u *= 0.86;
        if (v > 0) v *= 1 - 0.35 * Math.min(1, r);
        const x = u * w * 0.5 * Math.cos(tilt) - v * h * 0.5 * Math.sin(tilt),
          y = u * w * 0.5 * Math.sin(tilt) + v * h * 0.5 * Math.cos(tilt);
        points.push(
          p
            .clone()
            .addScaledVector(right, x)
            .addScaledVector(up, y)
            .addScaledVector(f, out + 0.24 * w * (1 - r * r)),
        );
        const col =
          j < 2
            ? dark
            : j < 4
              ? core
                  .clone()
                  .lerp(hot, v > 0 ? 0 : 1)
                  .multiplyScalar(j === 3 ? 0.62 : 1)
              : shade;
        colors.push(col.r, col.g, col.b);
        uv.push(0, 0);
        if (j < rings.length - 1) {
          const q = j * n + i,
            s = j * n + ((i + 1) % n);
          faces.push(q, q + n, s, s, q + n, s + n);
        }
      }
    });
    this.patch(points, faces, colors, uv, { layer: pelt.glow, bone, pair: true });
    const glint = p
      .clone()
      .addScaledVector(right, -0.12 * w)
      .addScaledVector(up, 0.13 * h)
      .addScaledVector(f, out + 0.27 * w);
    const s = w * 0.07;
    const quad = [
      [-s, 0],
      [0, -s],
      [s, 0],
      [0, s],
    ].map(([x, y]) => glint.clone().addScaledVector(right, x).addScaledVector(up, y));
    this.patch(quad, [0, 1, 2, 2, 3, 0], Array(12).fill(1), Array(8).fill(0), {
      layer: pelt.glow,
      bone,
      pair: true,
    });
  }
  // One flight feather: a folded vane with a raised shaft, dark or bright towards its tip. `up` faces the sky.
  quill(
    root,
    dir,
    length,
    width,
    tint,
    { up = [0, 1, 0], droop = 0.12, bow = 0.1, steps = 5, cup = 0.12, ...rest } = {},
  ) {
    const start = vec(root),
      along = vec(dir).normalize(),
      sky = vec(up),
      side = new T.Vector3().crossVectors(sky, along).normalize();
    const points = [],
      colors = [],
      uv = [],
      faces = [],
      tints = [].concat(tint).map(hue);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        w =
          width *
          0.5 *
          [0.42, 1][Number(t > 0)] *
          (t > 0.7 ? Math.sqrt(Math.max(0, 1 - ((t - 0.7) / 0.3) ** 2)) : 1);
      const centre = start
        .clone()
        .addScaledVector(along, length * t)
        .addScaledVector(sky, length * (bow * Math.sin(Math.PI * t) - droop * t * t));
      const at = t * (tints.length - 1),
        k = Math.min(Math.floor(at), Math.max(0, tints.length - 2));
      const col = tints.length > 1 ? tints[k].clone().lerp(tints[k + 1], at - k) : tints[0];
      for (const j of [-1, 0, 1]) {
        points.push(
          centre
            .clone()
            .addScaledVector(side, j * w)
            .addScaledVector(sky, j ? -cup * width : 0),
        );
        const tone = (0.6 + 0.5 * t) * (j < 0 ? 0.86 : 1.05);
        colors.push(col.r * tone, col.g * tone, col.b * tone);
        uv.push(0.5 + j * 0.5, t);
        if (i < steps && j < 1) {
          const q = i * 3 + j + 1;
          faces.push(q, q + 3, q + 1, q + 1, q + 3, q + 4);
        }
      }
    }
    this.patch(points, faces, colors, uv, { layer: pelt.feather, coat: true, anchor: start, ...rest });
  }
  // Loose cloth: rows of `across` points.
  sheet(points, across, tint, { tile = [1, 1], ...rest } = {}) {
    const rows = points.length / across,
      base = hue(tint),
      faces = [],
      uv = [];
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < across; i++) {
        uv.push((i / (across - 1)) * tile[0], (j / (rows - 1)) * tile[1]);
        if (i < across - 1 && j < rows - 1) {
          const q = j * across + i;
          faces.push(q, q + across, q + 1, q + 1, q + across, q + across + 1);
        }
      }
    this.patch(
      points.map(vec),
      faces,
      points.flatMap(() => [base.r, base.g, base.b]),
      uv,
      { layer: pelt.cloth, ...rest },
    );
  }
  // Hard shell: an angular section swept along a spine. Every face is flat across, and every upper edge carries
  // the light line a painter would give it. `section` lists the corners as [across, up] and rings are
  // [x, y, z, width, height, tone]; `up` is the way the first section stands.
  husk(
    rings,
    tint,
    {
      section = keeled,
      up = [0, 1, 0],
      lip = 1.55,
      belly = 0.46,
      tile = [1, 1],
      layer = pelt.shell,
      edges = section !== sixfold,
      ...rest
    } = {},
  ) {
    const tints = [].concat(tint).map(hue),
      last = rings.length - 1,
      sides = section.length,
      points = [],
      colors = [],
      uv = [],
      faces = [],
      sky = vec(up);
    const centre = rings.map((r) => new T.Vector3(r[0], r[1], r[2]));
    // Each face is a strip of its own: a light edge, the plain middle, and the next edge.
    const across = edges ? [0, 0.1, 0.9, 1] : [0, 1],
      wide = across.length;
    rings.forEach(([, , , w, h = w, tone = 1], i) => {
      a.subVectors(centre[Math.min(i + 1, last)], centre[Math.max(i - 1, 0)]).normalize();
      sky.addScaledVector(a, -sky.dot(a)).normalize();
      b.crossVectors(sky, a);
      const at = (i / last) * (tints.length - 1),
        k = Math.min(Math.floor(at), Math.max(0, tints.length - 2));
      const col = tints.length > 1 ? tints[k].clone().lerp(tints[k + 1], at - k) : tints[0];
      for (let j = 0; j < sides; j++) {
        const from = section[j],
          to = section[(j + 1) % sides];
        across.forEach((f, n) => {
          const u = lerp(from[0], to[0], f),
            v = lerp(from[1], to[1], f);
          points.push(
            centre[i]
              .clone()
              .addScaledVector(b, u * w * 0.5)
              .addScaledVector(sky, v * h * 0.5),
          );
          const high = smoothstep(v, -0.9, 0.7),
            edge = edges && n % 3 === 0 ? lerp(1, lip, high) : 1;
          const lit = tone * lerp(belly, 1.08, high) * edge;
          colors.push(col.r * lit, col.g * lit, col.b * lit);
          uv.push(((j + f) / sides) * 2 * tile[0], (i / last) * tile[1]);
          if (i < last && n < wide - 1) {
            const q = (i * sides + j) * wide + n,
              s = q + sides * wide;
            faces.push(q, q + 1, s, s, q + 1, s + 1);
          }
        });
      }
    });
    this.patch(points, outward(points, faces), colors, uv, { layer, ...rest });
  }
  // One ring of armour on a tail, a leg or a back: tucked dark under the plate before it, flaring to a bright lip.
  scute(from, to, [w0, h0 = w0], [w1, h1 = w1], tint, { flare = 1.1, tuck = 0.16, ...rest } = {}) {
    const p = vec(from),
      q = vec(to);
    const rings = [
      [-tuck, 0.82, 0.25],
      [0.12, 0.96, 0.7],
      [0.86, (1 + flare) / 2, 1.05],
      [0.95, flare, 1.6],
      [1, flare * 0.95, 0.4],
      [0.96, flare * 0.7, 0.12],
    ].map(([t, k, tone]) => {
      a.lerpVectors(p, q, t);
      const u = clamp(t, 0, 1);
      return [a.x, a.y, a.z, lerp(w0, w1, u) * k, lerp(h0, h1, u) * k, tone];
    });
    this.husk(rings, tint, rest);
  }
  // Volumes that only steer the skinning of hard parts laid along them.
  guide(volumes) {
    this.volumes.push(...volumes);
  }
  // A piped edge along a list of points.
  cord(points, width, tint, rest = {}) {
    this.tube(
      points.map((p) => [p.x, p.y, p.z, width]),
      tint,
      { sides: 5, layer: pelt.gilt, tile: [0.5, points.length / 4], ...rest },
    );
  }
  finish() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.position, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normal, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.color, 3));
    g.setAttribute('paintUV', new T.Float32BufferAttribute(this.uv, 3));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.skin, 4));
    g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weight, 4));
    g.setIndex(this.faces);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    const reach = g.boundingSphere.clone();
    reach.radius *= 1.3;
    const inverses = this.bones.map(({ at }) => new T.Matrix4().makeTranslation(-at.x, -at.y, -at.z));
    // The same skin without its spare parts.
    let bare;
    if (this.spares.length) {
      bare = new T.BufferGeometry();
      for (const [name, list] of Object.entries(g.attributes)) bare.setAttribute(name, list);
      bare.setIndex(this.faces.filter((_, i) => !this.spares.some(([from, to]) => i >= from && i < to)));
      bare.boundingSphere = g.boundingSphere;
    }
    const touch = extremes(this.bones, this.position, this.skin, this.weight);
    return { geometry: g, bare, reach, inverses, touch, bones: this.bones };
  }
}
// Sections for husk: a flat-bottomed keel, and a plain six-sided one for limbs, claws and crystals.
export const keeled = [
  [-0.62, -0.8],
  [-1, -0.1],
  [-0.6, 0.72],
  [0, 1],
  [0.6, 0.72],
  [1, -0.1],
  [0.62, -0.8],
];
export const sixfold = [
  [-0.5, -0.87],
  [-1, 0],
  [-0.5, 0.87],
  [0.5, 0.87],
  [1, 0],
  [0.5, -0.87],
];
export const kite = [
  [0, -1],
  [0.62, -0.42],
  [0.72, 0.3],
  [0.3, 0.86],
  [-0.3, 0.86],
  [-0.72, 0.3],
  [-0.62, -0.42],
].map(([x, y]) => [x, y]);
export const disc = Array.from({ length: 10 }, (_, i) => [
  Math.sin((i / 10) * Math.PI * 2),
  Math.cos((i / 10) * Math.PI * 2),
]);
// Turn a closed skin right side out.
function outward(points, faces) {
  let volume = 0;
  for (let i = 0; i < faces.length; i += 3)
    volume += points[faces[i]].dot(a.copy(points[faces[i + 1]]).cross(points[faces[i + 2]]));
  if (volume < 0)
    for (let i = 0; i < faces.length; i += 3) [faces[i], faces[i + 1]] = [faces[i + 1], faces[i]];
  return faces;
}
// Catmull-Rom between rings, so that a horn needs only a few hand-placed sections.
function refine(rings, steps) {
  const out = [];
  const full = rings.map(([x, y, z, w, d = w, tone = 1]) => [x, y, z, w, d, tone]);
  for (let i = 0; i < full.length - 1; i++) {
    const [p, q, r, s] = [
      full[Math.max(0, i - 1)],
      full[i],
      full[i + 1],
      full[Math.min(full.length - 1, i + 2)],
    ];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      out.push(
        q.map((n, j) => {
          const v =
            0.5 *
            (2 * n +
              (r[j] - p[j]) * t +
              (2 * p[j] - 5 * n + 4 * r[j] - s[j]) * t * t +
              (3 * n - p[j] - 3 * r[j] + s[j]) * t * t * t);
          return j > 2 ? Math.max(0, v) : v;
        }),
      );
    }
  }
  out.push(full.at(-1));
  return out;
}

// One geometry per species, however many are on screen. Each call returns a fresh group with its own skeleton.
// `perform(rig, group)` returns the pose function.
export function species(draw, perform, { spirit = false, scale = 1, dyes = null } = {}) {
  let cast;
  return (tint) => {
    cast ??= draw().finish();
    const group = new T.Group(),
      rig = {};
    const bones = cast.bones.map(({ name, parent, at }, i) => {
      const bone = new T.Bone();
      bone.name = name;
      const up = parent === null || parent === undefined ? null : cast.bones[parent];
      bone.userData.rest = up ? at.clone().sub(up.at) : at.clone();
      bone.userData.touch = cast.touch[i];
      bone.position.copy(bone.userData.rest);
      rig[name] = bone;
      return bone;
    });
    cast.bones.forEach(({ parent }, i) =>
      (parent === null || parent === undefined ? group : bones[parent]).add(bones[i]),
    );
    const mesh = new T.SkinnedMesh(cast.geometry, peltMaterial(tint, spirit, dyes, cast.creases));
    mesh.boundingSphere = cast.reach.clone();
    mesh.castShadow = true;
    recede(mesh);
    mesh.bind(new T.Skeleton(bones, cast.inverses), new T.Matrix4());
    group.add(mesh);
    group.scale.setScalar(scale);
    // Names hang just over the head, however tall it is.
    group.userData.height = cast.geometry.boundingBox.max.y * scale;
    const pose = perform(rig, group);
    // A mount sheds its saddle and blanket under a robe, which would only poke through the skirt.
    group.userData.pose = !cast.bare
      ? pose
      : (...now) => {
          const robed = group.parent?.children.some((o) => o.userData.body?.geometry.userData.cloth?.skirt);
          mesh.geometry = robed ? cast.bare : cast.geometry;
          pose(...now);
        };
    return group;
  };
}
