import * as T from './lib/three.module.min.js';
import { pelt } from './pelt.js';
import { Sculpt, hue } from './sculpt.js';
import { piece } from './moulds.js';

// The sculptor's bench for four-legged beasts. Bodies are carved from splines that follow the bones, so a back, a
// throat or a hock is drawn as a contour. The skin is one smooth sheet with normals taken from the form itself,
// and every point of it names a place on the beast's own scale of four dyes, from pale (0) to dark (3).
const { clamp, lerp, smoothstep } = T.MathUtils;
const flowing = 32,
  dyed = 64;
const vec = (v) => (Array.isArray(v) ? new T.Vector3().fromArray(v) : new T.Vector3(v.x, v.y, v.z));

// Rounded cubic through a list of number rows.
function spline(rows, steps) {
  const out = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const p = rows[Math.max(0, i - 1)],
      q = rows[i],
      r = rows[i + 1],
      s = rows[Math.min(rows.length - 1, i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      out.push(
        q.map((n, j) => {
          const v =
            n +
            0.5 *
              t *
              (r[j] - p[j] + t * (2 * p[j] - 5 * n + 4 * r[j] - s[j] + t * (3 * (n - r[j]) + s[j] - p[j])));
          return j > 2 ? Math.max(Math.min(n, r[j]) * 0.8, v) : v;
        }),
      );
    }
  }
  out.push(rows.at(-1));
  return out;
}
const share = (bone) => [].concat(bone).map((name, _, all) => [name, 1 / all.length]);

// A tapering oval swept along a curve, listed from the nose back or from the body down. Each ring is
// [x, y, z, half width, reach behind or above the curve, reach in front of or below it].
// `bone` is one name, or one entry for every ring; a pair of names shares the ring between them.
export function loft(bone, rings, { k = 0.07, steps = 3, carve = false } = {}) {
  const rows = spline(
    rings.map(([x, y, z, w, a = w, b = a]) => [x, y, z, w, a, b]),
    steps,
  );
  const holds = Array.isArray(bone) ? bone.map(share) : rings.map(() => share(bone));
  const count = rows.length - 1,
    seg = new Float64Array(count * 23);
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity];
  for (const [x, y, z, w, a, b] of rows) {
    const r = Math.max(a, b);
    [x - w, y - r, z - r].forEach((n, i) => (low[i] = Math.min(low[i], n)));
    [x + w, y + r, z + r].forEach((n, i) => (high[i] = Math.max(high[i], n)));
  }
  for (let i = 0; i < count; i++) {
    const p = rows[i],
      q = rows[i + 1];
    const d = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]),
      len = d.length() || 1e-6,
      along = d.clone().divideScalar(len);
    const side = new T.Vector3(1, 0, 0).addScaledVector(along, -along.x).normalize(),
      back = new T.Vector3().crossVectors(side, along);
    seg.set(
      [
        ...p.slice(0, 3),
        ...along.toArray(),
        len,
        ...side.toArray(),
        ...back.toArray(),
        ...p.slice(3),
        ...q.slice(3),
        // A ball around the whole piece, so that most of them can be passed over.
        (p[0] + q[0]) / 2,
        (p[1] + q[1]) / 2,
        (p[2] + q[2]) / 2,
        len / 2 + Math.max(...p.slice(3), ...q.slice(3)) * 1.25,
      ],
      i * 23,
    );
  }
  return {
    k,
    carve,
    low,
    high,
    spot: 0,
    last: 0,
    at(x, y, z) {
      let best = Infinity;
      // Start with the piece that was nearest last time: neighbours are usually measured one after another.
      const first = this.last;
      for (let n = -1; n < count; n++) {
        const i = n < 0 ? first : n,
          o = i * 23;
        if (n >= 0) {
          if (n === first) continue;
          const cx = x - seg[o + 19],
            cy = y - seg[o + 20],
            cz = z - seg[o + 21],
            reach = best + seg[o + 22];
          if (reach < 0 || cx * cx + cy * cy + cz * cz > reach * reach) continue;
        }
        const dx = x - seg[o],
          dy = y - seg[o + 1],
          dz = z - seg[o + 2],
          len = seg[o + 6];
        const run = dx * seg[o + 3] + dy * seg[o + 4] + dz * seg[o + 5],
          t = run < 0 ? 0 : run > len ? 1 : run / len,
          over = run - t * len;
        const u = dx * seg[o + 7] + dy * seg[o + 8] + dz * seg[o + 9],
          v = dx * seg[o + 10] + dy * seg[o + 11] + dz * seg[o + 12],
          j = v > 0 ? 14 : 15;
        const w = seg[o + 13] + (seg[o + 16] - seg[o + 13]) * t,
          h = seg[o + j] + (seg[o + j + 3] - seg[o + j]) * t,
          m = w < h ? w : h;
        const a = u / w,
          b = v / h,
          c = over / m,
          q = Math.sqrt(a * a + b * b + c * c);
        const d = q < 1e-5 ? -m : ((q - 1) * q) / Math.sqrt((a / w) ** 2 + (b / h) ** 2 + (c / m) ** 2);
        if (d < best) {
          best = d;
          this.last = i;
          this.spot = (i + t) / steps;
        }
      }
      return best;
    },
    // The bones that move the flesh nearest to the last point measured.
    hold(add, weight) {
      const i = Math.min(Math.floor(this.spot), holds.length - 1),
        f = this.spot - i;
      for (const [name, n] of holds[i]) add(name, weight * n * (1 - f));
      if (f > 0) for (const [name, n] of holds[i + 1]) add(name, weight * n * f);
    },
  };
}
// One muscle: an egg turned about x, then y, then z.
export function lump(
  bone,
  [x, y, z],
  [w, h, d],
  [rx = 0, ry = 0, rz = 0] = [],
  { k = 0.09, carve = false } = {},
) {
  const e = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, 'YXZ')).transpose().elements,
    r = Math.max(w, h, d);
  const holds = share(bone);
  return {
    k,
    carve,
    low: [x - r, y - r, z - r],
    high: [x + r, y + r, z + r],
    at(px, py, pz) {
      const dx = px - x,
        dy = py - y,
        dz = pz - z;
      const a = (e[0] * dx + e[4] * dy + e[8] * dz) / w,
        b = (e[1] * dx + e[5] * dy + e[9] * dz) / h,
        c = (e[2] * dx + e[6] * dy + e[10] * dz) / d,
        q = Math.sqrt(a * a + b * b + c * c);
      return q < 1e-5
        ? -Math.min(w, h, d)
        : ((q - 1) * q) / Math.sqrt((a / w) ** 2 + (b / h) ** 2 + (c / d) ** 2);
    },
    hold(add, weight) {
      for (const [name, n] of holds) add(name, weight * n);
    },
  };
}
const other = (bone) => (bone.endsWith('L') ? bone.slice(0, -1) + 'R' : bone);

export class Beast extends Sculpt {
  constructor(bones) {
    super(bones);
    this.tone = [];
    this.spots = [];
    this.creases = [];
  }
  at(x, y, z) {
    return new T.Vector3(x, y, z);
  }
  // Skip every volume that is too far off to matter.
  depth(x, y, z, volumes = this.volumes) {
    x = Math.abs(x);
    let d = 10;
    for (const v of volumes) {
      const { low, high, k } = v,
        far = (v.carve ? 0 : Math.max(d, 0)) + k;
      if (
        x > high[0] + far ||
        y < low[1] - far ||
        y > high[1] + far ||
        z < low[2] - far ||
        z > high[2] + far ||
        x < low[0] - far
      )
        continue;
      const n = v.carve ? -v.at(x, y, z) : v.at(x, y, z),
        m = Math.max(0, k - Math.abs(d - n)) / k;
      d = v.carve ? Math.max(d, n) + m * m * k * 0.25 : Math.min(d, n) - m * m * k * 0.25;
    }
    return d;
  }
  // The way out of the flesh, felt from four corners around a point.
  slope({ x, y, z }, n, volumes = this.volumes) {
    const e = 0.004,
      a = this.depth(x + e, y - e, z - e, volumes),
      b = this.depth(x - e, y - e, z + e, volumes),
      c = this.depth(x - e, y + e, z - e, volumes),
      d = this.depth(x + e, y + e, z + e, volumes);
    return n.set(a - b - c + d, -a - b + c + d, -a + b - c + d).normalize();
  }
  // Every bone pulls a point in proportion to how close its flesh lies.
  weigh(x, y, z, volumes = this.volumes, soft = 0.05) {
    const near = [],
      pad = 0.25;
    let least = Infinity;
    for (const v of volumes) {
      if (v.carve || !v.hold) continue;
      const { low, high } = v;
      if (y < low[1] - pad || y > high[1] + pad || z < low[2] - pad || z > high[2] + pad) continue;
      // Close to the middle, the limbs of both sides have a say.
      for (const right of [false, true]) {
        const at = right ? -x : x;
        if (at > high[0] + pad || at < Math.max(low[0] - pad, -0.14)) continue;
        const d = v.at(at, y, z);
        least = Math.min(least, d);
        near.push([v, d, v.spot, right]);
      }
    }
    const sum = new Map();
    for (const [v, d, spot, right] of near) {
      const w = Math.exp((least - d) / soft);
      if (w < 0.02) continue;
      v.spot = spot;
      v.hold((name, n) => {
        const i = this.index[right ? other(name) : name];
        sum.set(i, (sum.get(i) || 0) + n);
      }, w);
    }
    const top = [...sum].sort((p, q) => q[1] - p[1]).slice(0, 4);
    if (!top.length) top.push([0, 1]);
    const all = top.reduce((s, t) => s + t[1], 0);
    while (top.length < 4) top.push([0, 0]);
    return { skin: top.map((t) => t[0]), weight: top.map((t) => t[1] / all) };
  }
  patch(points, faces, colors, uv, { tones, tone = 2, ...rest } = {}) {
    super.patch(points, faces, colors, uv, rest);
    const count = this.position.length / 3 - this.tone.length;
    for (let i = 0; i < count; i++) this.tone.push(tones ? tones[i % points.length] : tone);
  }
  // Carve the union of `volumes` and dye it. `paint(x, y, z, n)` gives a place on the scale of dyes, or
  // [place, brightness, tint, [rosettes, spots, u, v]]. `closer` lists boxes [low corner, high corner, step] that
  // deserve a finer skin.
  hide(
    volumes,
    paint,
    { step = 0.045, closer = [], layer = pelt.coat, grain = 0.75, soft = 0.05, legs = 0.6 } = {},
  ) {
    this.volumes.push(...volumes);
    this.dye ??= paint;
    const low = [0, 1, 2].map((i) =>
        Math.min(...volumes.map((v) => (v.carve ? Infinity : v.low[i] - v.k * 0.3))),
      ),
      high = [0, 1, 2].map((i) =>
        Math.max(...volumes.map((v) => (v.carve ? -Infinity : v.high[i] + v.k * 0.3))),
      );
    const inside = (p, [a, b], pad) => a.every((n, i) => p[i] > n + pad && p[i] < b[i] - pad);
    this.net(volumes, low, high, step, (p) => !closer.some((box) => inside(p, box, step * 0.8)), paint, {
      layer,
      grain,
      soft,
      legs,
    });
    for (const [a, b, fine] of closer)
      this.net(
        volumes,
        a.map((n, i) => Math.max(n, low[i])),
        b.map((n, i) => Math.min(n, high[i])),
        fine,
        () => true,
        paint,
        { layer, grain, soft, legs },
        true,
      );
  }
  // One box of skin as a net of quads, drawn tight over the form and mirrored.
  net(volumes, low, high, step, wanted, paint, { layer, grain, soft, legs }, clipped = false) {
    const woven = piece(this.weave(volumes, low, high, step, wanted, paint, { soft, legs }, clipped));
    if (!woven) return;
    const { made, faces } = woven,
      code = layer + flowing + dyed;
    for (const s of [1, -1]) {
      const start = this.position.length / 3;
      for (const { p, n, mark, tone, tint, down, held } of made) {
        this.position.push(p.x * s, p.y, p.z);
        this.normal.push(n.x * s, n.y, n.z);
        this.color.push(tone * (tint?.r ?? 1), tone * (tint?.g ?? 1), tone * (tint?.b ?? 1));
        this.uv.push(grain, down, code);
        this.tone.push(mark[0]);
        if (mark[3]) this.spots[this.tone.length - 1] = mark[3];
        const side = s > 0 ? held : p.x === 0 ? held : this.mirrored(held);
        this.skin.push(...side.skin);
        this.weight.push(...held.weight);
      }
      for (let i = 0; i < faces.length; i += 3)
        this.faces.push(
          start + faces[i],
          start + faces[i + (s > 0 ? 1 : 2)],
          start + faces[i + (s > 0 ? 2 : 1)],
        );
    }
  }
  // The corners and faces of such a net, one side only, in steps.
  *weave(volumes, low, high, step, wanted, paint, { soft, legs }, clipped) {
    const pad = clipped ? 0 : 1.5;
    const whole = low[0] <= 0.001;
    const nx = Math.ceil((high[0] - (whole ? 0 : low[0])) / step + pad) + 1,
      ny = Math.ceil((high[1] - low[1]) / step + 2 * pad) + 1,
      nz = Math.ceil((high[2] - low[2]) / step + 2 * pad) + 1,
      plane = nx * ny;
    const X = (i) => (whole ? (i - 0.5) * step : low[0] + i * step),
      Y = (i) => low[1] + (i - pad) * step,
      Z = (i) => low[2] + (i - pad) * step;
    const field = new Float32Array(plane * nz);
    // Look at blocks first: most of the box is empty air or solid meat.
    const span = 4,
      reach = span * step * 1.35;
    for (let c = 0; c < nz; c += span) {
      for (let b = 0; b < ny; b += span)
        for (let a = 0; a < nx; a += span) {
          const mid = this.depth(X(a + 1.5), Y(b + 1.5), Z(c + 1.5), volumes),
            near = Math.abs(mid) < reach;
          for (let z = c; z < Math.min(nz, c + span); z++)
            for (let y = b; y < Math.min(ny, b + span); y++)
              for (let x = a; x < Math.min(nx, a + span); x++)
                field[x + y * nx + z * plane] = near ? this.depth(X(x), Y(y), Z(z), volumes) : mid;
        }
      yield;
    }
    const points = [],
      faces = [],
      lookup = new Int32Array(field.length).fill(-1),
      stride = [1, nx, plane];
    for (let z = 0; z < nz - 1; z++)
      for (let y = 0; y < ny - 1; y++)
        for (let x = 0; x < nx - 1; x++) {
          const i = x + y * nx + z * plane;
          let mask = 0;
          for (let j = 0; j < 8; j++)
            if (field[i + (j & 1) + ((j >> 1) & 1) * nx + (j >> 2) * plane] < 0) mask |= 1 << j;
          if (mask === 0 || mask === 255) continue;
          const at = [0, 0, 0];
          let count = 0;
          for (let dir = 0; dir < 3; dir++)
            for (let j = 0; j < 8; j++) {
              if (j & (1 << dir)) continue;
              const o = i + (j & 1) + ((j >> 1) & 1) * nx + (j >> 2) * plane,
                p = field[o],
                q = field[o + stride[dir]];
              if (p < 0 === q < 0) continue;
              for (let k = 0; k < 3; k++) at[k] += k === dir ? p / (p - q) : (j >> k) & 1;
              count++;
            }
          const p = [x, y, z].map((n, k) => n + at[k] / count);
          const place = new T.Vector3(whole && x === 0 ? 0 : X(p[0]), Y(p[1]), Z(p[2]));
          lookup[i] = points.length;
          points.push(place);
        }
    for (let z = 1; z < nz - 1; z++)
      for (let y = 1; y < ny - 1; y++)
        for (let x = 1; x < nx - 1; x++) {
          const i = x + y * nx + z * plane;
          for (let j = 0; j < 3; j++) {
            if (field[i] < 0 === field[i + stride[j]] < 0) continue;
            const u = stride[(j + 1) % 3],
              v = stride[(j + 2) % 3];
            const q = [lookup[i], lookup[i - u], lookup[i - u - v], lookup[i - v]];
            if (q.some((n) => n < 0 || n === undefined)) continue;
            const m = q.reduce((s, n) => s.map((c, k) => c + points[n].getComponent(k) / 4), [0, 0, 0]);
            if (!wanted(m)) continue;
            if (field[i] >= 0) q.reverse();
            // Split each quad along its shorter diagonal.
            if (points[q[0]].distanceToSquared(points[q[2]]) < points[q[1]].distanceToSquared(points[q[3]]))
              faces.push(q[0], q[1], q[2], q[2], q[3], q[0]);
            else faces.push(q[1], q[2], q[3], q[3], q[0], q[1]);
          }
        }
    yield;
    // Keep only the corners in use.
    const kept = new Map(),
      list = [];
    for (let i = 0; i < faces.length; i++) {
      if (!kept.has(faces[i])) {
        kept.set(faces[i], list.length);
        list.push(points[faces[i]]);
      }
      faces[i] = kept.get(faces[i]);
    }
    // Even out the net, then pull it back onto the form.
    const around = list.map(() => new Set()),
      edge = new Map();
    for (let i = 0; i < faces.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const p = faces[i + j],
          q = faces[i + ((j + 1) % 3)],
          key = p < q ? p * 65536 + q : q * 65536 + p;
        around[p].add(q);
        around[q].add(p);
        edge.set(key, (edge.get(key) || 0) + 1);
      }
    const rim = new Set();
    for (const [key, n] of edge) if (n === 1) rim.add(Math.floor(key / 65536)).add(key % 65536);
    const normals = list.map((p) => this.slope(p, new T.Vector3(), volumes)),
      mean = new T.Vector3();
    for (let pass = 0; pass < 2; pass++) {
      yield;
      const next = list.map((p, i) => {
        const middle = p.x === 0;
        if (rim.has(i) && !middle) return p.clone();
        mean.set(0, 0, 0);
        for (const j of around[i]) mean.add(list[j]);
        mean.divideScalar(around[i].size).sub(p);
        mean.addScaledVector(normals[i], -mean.dot(normals[i]));
        if (rim.has(i)) mean.multiplyScalar(0.3);
        if (middle) mean.x = 0;
        return p.clone().addScaledVector(mean, 0.5);
      });
      next.forEach((p, i) => {
        if (pass) this.slope(p, normals[i], volumes);
        p.addScaledVector(normals[i], -clamp(this.depth(p.x, p.y, p.z, volumes), -step, step) * 0.95);
        if (list[i].x === 0) p.x = 0;
        list[i].copy(p);
      });
    }
    const made = [];
    for (const [i, p] of list.entries()) {
      if (i % 200 === 0) yield;
      const n = normals[i];
      if (p.x === 0) n.setX(0).normalize();
      // Hollows darken, edges catch the light: the shading a painter would lay in by hand.
      let open = 1;
      for (const [far, part] of [
        [0.05, 0.3],
        [0.16, 0.45],
        [0.34, 0.25],
      ])
        open -=
          part *
          clamp(1 - this.depth(p.x + n.x * far, p.y + n.y * far, p.z + n.z * far, volumes) / far, 0, 1);
      const sunk = this.depth(p.x - n.x * 0.05, p.y - n.y * 0.05, p.z - n.z * 0.05, volumes) + 0.05;
      const mark = [].concat(paint(p.x, p.y, p.z, n)),
        tone = lerp(0.46, 1.04, smoothstep(open, 0.3, 1)) * (1 + clamp(sunk * 5, 0, 0.16)) * (mark[1] ?? 1);
      const down = clamp(legs - p.y, -0.12, 0.12) / 0.24 + 0.5;
      made.push({
        p,
        n,
        mark,
        tone,
        tint: mark[2] ? hue(mark[2]) : null,
        down,
        held: this.weigh(p.x, p.y, p.z, volumes, soft),
      });
    }
    return { made, faces };
  }
  mirrored({ skin, weight }) {
    return { skin: skin.map((i) => this.index[other(this.bones[i].name)]), weight };
  }
  // A flat card of fur: rooted along a line on the skin, combed along `flow`, and cut into ragged points.
  fringe(
    line,
    flow,
    length,
    {
      teeth = 6,
      rise = 0.16,
      sink = 0.02,
      curl = [0, 0, 0],
      tone,
      tip,
      shift = [0, -0.15],
      jag = 0.42,
      seed = 1,
      wide = 1.1,
      shade = [0.78, 1.04],
      pair = true,
      bone,
      layer = pelt.mane,
      tile = 1.6,
      clear = 0.012,
    } = {},
  ) {
    let roll = seed * 7.31;
    const rand = () => ((roll = (roll * 9301.7 + 49.297) % 233.28) / 233.28 + 1) % 1;
    const rows = spline(
        line.map((p) => (Array.isArray(p) ? p : p.toArray())),
        8,
      ),
      drop = vec(curl);
    const get = (v, u) => (typeof v === 'function' ? v(u) : v);
    const roots = Array.from({ length: teeth + 1 }, (_, i) => {
      const u = i / teeth,
        f = u * (rows.length - 1),
        j = Math.min(rows.length - 2, Math.floor(f));
      const near = rows[j].map((n, k) => lerp(n, rows[j + 1][k], f - j));
      const { p, n } = this.on(near),
        way = vec(get(flow, u)).normalize();
      way.addScaledVector(n, -way.dot(n)).normalize().addScaledVector(n, rise).normalize();
      // Unless told otherwise a lock keeps the dye of the skin it grows from.
      const own = [].concat(this.dye(p.x, p.y, p.z, n))[0];
      return {
        p,
        n,
        way,
        u,
        dyes: [tone, tip].map((v, k) => (v === undefined ? own + shift[k] : get(v, u))),
      };
    });
    const points = [],
      normals = [],
      tones = [],
      colors = [],
      uv = [],
      faces = [],
      from = [];
    const put = (root, at, t, u, i) => {
      const p = root.p
        .clone()
        .addScaledVector(root.n, -sink * (1 - t))
        .addScaledVector(root.way, at)
        .addScaledVector(drop, at * t);
      if (t > 0) {
        const d = this.depth(p.x, p.y, p.z);
        if (d < clear * t) p.addScaledVector(root.n, clear * t - d);
        p.y = Math.max(p.y, 0.015);
      }
      const v = lerp(shade[0], shade[1], t);
      points.push(p);
      const light = root.n.clone().addScaledVector(root.way, 0.25 * t);
      // Hair under the belly hangs in the light of the flank, not in the glow off the ground.
      if (light.y < -0.2) {
        light.x += -0.2 - light.y;
        light.y = -0.2;
      }
      normals.push(light.normalize());
      tones.push(lerp(root.dyes[0], root.dyes[1], t));
      colors.push(v, v, v);
      uv.push(u * tile, 0.06 + 0.92 * t);
      from.push(i);
      return points.length - 1;
    };
    const base = [],
      mid = [];
    roots.forEach((r, i) => {
      const long = get(length, r.u);
      base.push(put(r, 0, 0, r.u, i));
      mid.push(put(r, long * (1 - jag) * (0.86 + 0.28 * rand()), 0.55, r.u, i));
    });
    const face = (a, b, c) => {
      const ab = points[b].clone().sub(points[a]),
        ac = points[c].clone().sub(points[a]);
      if (ab.cross(ac).dot(normals[a]) < 0) faces.push(a, c, b);
      else faces.push(a, b, c);
    };
    for (let i = 0; i < teeth; i++) {
      const p = roots[i],
        q = roots[i + 1],
        u = (p.u + q.u) / 2 + ((rand() - 0.5) * 0.4) / teeth;
      const root = {
        p: p.p.clone().add(q.p).multiplyScalar(0.5),
        n: p.n.clone().add(q.n).normalize(),
        way: p.way.clone().add(q.way).normalize(),
        dyes: p.dyes.map((d, k) => (d + q.dyes[k]) / 2),
      };
      const end = put(root, get(length, u) * (0.82 + 0.36 * rand()) * wide, 1, u, i);
      face(base[i], base[i + 1], mid[i]);
      face(mid[i], base[i + 1], mid[i + 1]);
      face(mid[i], mid[i + 1], end);
    }
    const held = roots.map(({ p }) => this.weigh(p.x, p.y, p.z));
    const start = this.position.length / 3;
    this.patch(points, faces, colors, uv, { layer, coat: true, bone, pair, normals, tones });
    // Each lock moves with the skin at its root, on whichever side it grows.
    if (!bone)
      for (const s of pair ? [0, 1] : [0])
        from.forEach((r, i) => {
          const at = (start + s * points.length + i) * 4,
            { skin, weight } = s ? this.mirrored(held[r]) : held[r];
          for (let k = 0; k < 4; k++) {
            this.skin[at + k] = skin[k];
            this.weight[at + k] = weight[k];
          }
        });
  }
  // A mane, drawn as one solid sheet. It is rooted `past` the crest, folds over the top in the direction `over` and
  // lies against the skin, where its edge parts into a few broad locks. `line` runs along the crest.
  mantle(
    line,
    long,
    {
      over = [1, 0, 0],
      past = 0.05,
      flow = [0, -1, 0],
      locks = 7,
      fine = 4,
      rows = 7,
      thick = 0.045,
      jag = 0.4,
      sweep = 0.3,
      tone,
      tip,
      shade = [0.7, 1.08],
      seed = 1,
      tile = 1.4,
    } = {},
  ) {
    let roll = seed * 5.17;
    const rand = () => ((roll = (roll * 9301.7 + 49.297) % 233.28) / 233.28 + 1) % 1;
    const crest = spline(line, 8),
      cols = locks * fine,
      first = vec(over),
      down = vec(flow);
    const cuts = Array.from({ length: locks }, () => [0.84 + 0.32 * rand(), rand()]);
    const points = [],
      normals = [],
      tones = [],
      colors = [],
      uv = [],
      faces = [];
    for (let i = 0; i <= cols; i++) {
      const u = i / cols,
        f = u * (crest.length - 1),
        j = Math.min(crest.length - 2, Math.floor(f)),
        [x, y, z] = crest[j].map((n, k) => lerp(n, crest[j + 1][k], f - j));
      const k = Math.min(locks - 1, Math.floor(i / fine)),
        across = (i - k * fine) / fine,
        edge = Math.abs(2 * across - 1);
      // Neighbouring locks meet at the same height, so the sheet never tears.
      const reach = [cuts[k][0], cuts[Math.max(0, k - 1)][0], cuts[Math.min(locks - 1, k + 1)][0]],
        size = lerp(reach[0], (reach[0] + reach[across < 0.5 ? 1 : 2]) / 2, edge ** 2);
      const length = (typeof long === 'function' ? long(u) : long) * size * (1 - jag * edge ** 1.6);
      let at = this.on(new T.Vector3(x, y, z).addScaledVector(first, -past));
      const step = (length + past) / rows;
      for (let r = 0; r <= rows; r++) {
        const v = r / rows,
          { p, n } = at;
        const lift = thick * Math.min(1, v * 4 + 0.15) * (1 - 0.8 * v ** 3) * (1 - 0.35 * edge ** 3);
        points.push(p.clone().addScaledVector(n, 0.006 + lift));
        const lean = n.clone();
        lean.z -= (2 * across - 1) * 0.45;
        normals.push(lean.normalize());
        tones.push(lerp(tone, tip, clamp(v * 1.1 + 0.25 * (cuts[k][1] - 0.5), 0, 1)));
        // A band of light where the mane turns over the crest, and shade between the locks.
        const lit =
          lerp(shade[0], shade[1], smoothstep(v, 0, 0.3)) *
          (1 - 0.3 * edge ** 4) *
          (1 - 0.18 * smoothstep(v, 0.45, 1) + 0.12 * Math.exp(-(((v - 0.36) / 0.14) ** 2)));
        colors.push(lit, lit, lit);
        uv.push(u * tile, 0.04 + 0.9 * v);
        if (r < rows) {
          // Over the top first, then down and a little back, always held to the neck.
          const way = first.clone().lerp(down, smoothstep(r * step, past * 0.5, past * 2.2));
          way.z -= sweep * v * (0.6 + 0.8 * cuts[k][1]);
          way.addScaledVector(n, -way.dot(n)).normalize();
          at = this.on(p.clone().addScaledVector(way, step));
        }
        if (r < rows && i < cols) {
          const q = i * (rows + 1) + r,
            w = q + rows + 1;
          faces.push(q, w, q + 1, q + 1, w, w + 1);
        }
      }
    }
    this.patch(points, faces, colors, uv, { layer: pelt.mane, coat: true, normals, tones });
  }
  // A line drawn on bare skin (pelt.frost) from point to point, thin at both ends: a fold round a muscle on both
  // sides of the body, or a `scar` on one.
  crease(points, wide = 0.014, scar = false) {
    // Long stretches are halved, or they would run under the skin where the body is round.
    const way = points.flatMap((p, i) => {
      const next = points[i + 1];
      return next && Math.hypot(...p.map((n, k) => n - next[k])) > 0.17 ? [p, p.map((n, k) => (n + next[k]) / 2)] : [p];
    });
    const last = way.length - 1,
      sign = scar ? -1 : 1;
    const drawn = way.map(([x, y, z], i) => {
      const { p } = this.on([Math.abs(x), y, z]);
      return new T.Vector4(x < 0 ? -p.x : p.x, p.y, p.z, sign * wide * (i && i < last ? 1 : 0.2));
    });
    for (let i = 0; i < last; i++) this.creases.push(drawn[i], drawn[i + 1]);
  }
  finish() {
    const cast = super.finish();
    if (this.creases.length) cast.creases = { list: this.creases, name: cast.geometry.uuid };
    cast.geometry.setAttribute('tone', new T.Float32BufferAttribute(this.tone, 1));
    cast.bare?.setAttribute('tone', cast.geometry.attributes.tone);
    // Only a marked beast pays for markings. Everyone else reads zeros.
    if (this.spots.length) {
      const list = new Float32Array(this.tone.length * 4);
      this.spots.forEach((mark, i) => list.set(mark, i * 4));
      cast.geometry.setAttribute('spots', new T.BufferAttribute(list, 4));
      cast.bare?.setAttribute('spots', cast.geometry.attributes.spots);
    }
    return cast;
  }
}
// A place on the scale that slides from `a` to `b` as `n` runs between two levels.
export const slide = (a, b, from, to, n) =>
  a + (b - a) * (from < to ? smoothstep(n, from, to) : 1 - smoothstep(n, to, from));
// A small space of its own for a head or a saddle: `to` places a point drawn around the origin, tipped forward by
// `pitch` and enlarged by `size`; numbers after the first three are widths and only grow. `snub` pulls in a muzzle:
// everything further forward than its first number is brought closer by its second.
export function frame([ox, oy, oz], pitch = 0, size = 1, snub = [0, 1]) {
  const c = Math.cos(pitch),
    s = Math.sin(pitch),
    [from, by] = snub;
  const to = ([x, y, far, ...wide]) => {
    const z = far > from ? from + (far - from) * by : far;
    return [
      ox + x * size,
      oy + (y * c - z * s) * size,
      oz + (y * s + z * c) * size,
      ...wide.map((n) => n * size),
    ];
  };
  to.way = ([x, y, z]) => [x, y * c - z * s, y * s + z * c];
  to.home = (x, y, z) => {
    const b = (y - oy) / size,
      d = (z - oz) / size,
      far = d * c - b * s;
    return [(x - ox) / size, b * c + d * s, far > from ? from + (far - from) / by : far];
  };
  to.loft = (bone, rings, options = {}) =>
    loft(bone, rings.map(to), { ...options, k: (options.k ?? 0.05) * size });
  to.lump = (bone, at, [w, h, d], [rx = 0, ry = 0, rz = 0] = [], options = {}) =>
    lump(bone, to(at), [w * size, h * size, d * size], [rx + pitch, ry, rz], {
      ...options,
      k: (options.k ?? 0.05) * size,
    });
  to.size = size;
  to.pitch = pitch;
  return to;
}
