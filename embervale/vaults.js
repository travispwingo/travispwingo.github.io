// A small stonemason's kit. Shapes are appended to shared buffers in room space, then lit once:
// every fire in a dungeon paints its glow into the vertices, so hundreds of lamps cost nothing to draw.
import * as T from './lib/three.module.min.js';
import { random } from './realm.js';

const point = new T.Vector3(),
  facing = new T.Vector3(),
  hue = new T.Color(),
  second = new T.Color();
const buffers = () => ({ position: [], normal: [], color: [], paint: [], self: [], plane: [], index: [] });
const anywhere = [0, 1, 0, -1e4];

export class Mason {
  constructor(seed) {
    this.roll = random(seed);
    this.solid = buffers();
    this.glass = buffers();
    this.cloth = buffers();
    this.light = { position: [], reach: [], tint: [], kind: [], plane: [], index: [] };
    this.lamps = [];
    this.dark = [];
    this.into = this.solid;
    this.plane = anywhere;
    this.use(new T.Matrix4());
  }
  use(matrix) {
    this.matrix = matrix;
    this.turn = new T.Matrix3().getNormalMatrix(matrix);
  }
  // Draw something in its own space: a position, a heading and a scale (one number or three).
  at(x, y, z, heading, scale, draw, pitch = 0, bank = 0) {
    const before = this.matrix;
    const size = typeof scale === 'number' ? new T.Vector3(scale, scale, scale) : new T.Vector3(...scale);
    const spin = new T.Quaternion().setFromEuler(new T.Euler(pitch, heading, bank, 'YXZ'));
    this.use(before.clone().multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), spin, size)));
    draw();
    this.use(before);
  }
  // Whatever is fixed to a wall or vault disappears with it when the camera looks from behind.
  // The point and inward normal are in the current space. Without a point the work is free-standing.
  against(at, normal, draw) {
    const before = this.plane;
    if (at) {
      facing
        .set(...normal)
        .applyMatrix3(this.turn)
        .normalize();
      this.plane = [facing.x, facing.y, facing.z, facing.dot(this.place(...at)) - 0.02];
    } else this.plane = anywhere;
    draw();
    this.plane = before;
  }
  place(x, y, z) {
    return point.set(x, y, z).applyMatrix4(this.matrix);
  }
  // `shine` is light the surface gives off itself. Below zero it adds to the firelight, as in crystal.
  // Lava reads the same numbers as its flow speed (gloss) and heat (shine).
  vertex(x, y, z, nx, ny, nz, u, v, material, tone = 1, shine = 0, blend) {
    const b = this.into;
    this.place(x, y, z);
    b.position.push(point.x, point.y, point.z);
    facing.set(nx, ny, nz).applyMatrix3(this.turn).normalize();
    b.normal.push(facing.x, facing.y, facing.z);
    hue.set(material.tint);
    if (blend !== undefined && material.fade !== undefined) hue.lerp(second.set(material.fade), blend);
    b.color.push(hue.r * tone, hue.g * tone, hue.b * tone);
    b.paint.push(u, v, material.layer, material.gloss);
    b.self.push(shine);
    b.plane.push(...this.plane);
    return b.position.length / 3 - 1;
  }
  // A curved or flat sheet. The function maps 0..1 across and up to a position; the lit side is across × up.
  sheet(across, up, material, shape, { uv, tone, shine = 0 } = {}) {
    const b = this.into,
      first = b.position.length / 3,
      e = 0.002;
    for (let j = 0; j <= up; j++)
      for (let i = 0; i <= across; i++) {
        const u = i / across,
          v = j / up,
          p = shape(u, v);
        const u0 = Math.max(0, u - e),
          v0 = Math.max(0, v - e);
        const a = shape(u0 + e, v),
          c = shape(u0, v),
          d = shape(u, v0 + e),
          f = shape(u, v0);
        const s = [a[0] - c[0], a[1] - c[1], a[2] - c[2]],
          t = [d[0] - f[0], d[1] - f[1], d[2] - f[2]];
        const at = uv ? uv(u, v, p) : [u, 1 - v];
        this.vertex(
          ...p,
          s[1] * t[2] - s[2] * t[1],
          s[2] * t[0] - s[0] * t[2],
          s[0] * t[1] - s[1] * t[0],
          at[0],
          at[1],
          material,
          tone ? tone(u, v, p) : 1,
          shine,
          v,
        );
      }
    for (let j = 0; j < up; j++)
      for (let i = 0; i < across; i++) {
        const k = first + j * (across + 1) + i;
        b.index.push(k, k + 1, k + across + 2, k, k + across + 2, k + across + 1);
      }
  }
  // A flat polygon fan with one normal.
  facet(points, material, tone = 1, { uv, shine = 0, blends } = {}) {
    const [a, b, c] = points;
    const s = b.map((n, i) => n - a[i]),
      t = c.map((n, i) => n - a[i]);
    const n = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
    const first = this.into.position.length / 3,
      m = material.metres;
    points.forEach((p, i) => {
      const at = uv ? uv[i] : [(p[0] + p[2]) / m, (p[2] * 0.6 - p[1]) / m];
      this.vertex(...p, ...n, ...at, material, Array.isArray(tone) ? tone[i] : tone, shine, blends?.[i]);
    });
    for (let i = 2; i < points.length; i++) this.into.index.push(first, first + i - 1, first + i);
  }
  // A chiselled block standing on y. Its worn, brighter edges are real bevels.
  block(
    x,
    y,
    z,
    w,
    h,
    d,
    material,
    { turn = 0, tilt = 0, bank = 0, bevel = 0.07, tone = 1, shine = 0, fit } = {},
  ) {
    const half = [w / 2, h / 2, d / 2],
      cut = Math.min(bevel, w * 0.24, h * 0.24, d * 0.24),
      m = material.metres;
    const ou = this.roll(),
      ov = this.roll();
    const draw = () => {
      for (let a = 0; a < 3; a++) {
        const b = (a + 1) % 3,
          c = (a + 2) % 3;
        for (const s of [-1, 1]) {
          const ids = [];
          for (const [i, j] of [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ]) {
            const p = [0, 0, 0],
              n = [0, 0, 0];
            p[a] = s * half[a];
            p[b] = i * (half[b] - cut);
            p[c] = j * (half[c] - cut);
            n[a] = s;
            // Faces read upright: y always runs up the painting.
            const q = a === 0 ? [-p[2] * s, p[1]] : a === 1 ? [p[0], -p[2]] : [p[0] * s, p[1]];
            const uv = fit
              ? [q[0] / w + 0.5, 0.5 - q[1] / (a === 1 ? d : h)]
              : [ou + q[0] / m, ov - q[1] / m];
            const lit = tone * (a === 1 ? (s > 0 ? 1.14 : 0.62) : 0.92 + 0.1 * (p[1] / half[1]));
            ids.push(this.vertex(...p, ...n, ...uv, material, lit, shine));
          }
          this.quad(ids, s > 0);
          if (cut <= 0.012 || s < 0) continue;
          // The four bevels that run along this axis.
          for (const sb of [-1, 1])
            for (const sc of [-1, 1]) {
              const edge = [];
              for (const [k, onB] of [
                [-1, true],
                [1, true],
                [1, false],
                [-1, false],
              ]) {
                const p = [0, 0, 0],
                  n = [0, 0, 0];
                p[a] = k * (half[a] - cut);
                p[b] = sb * (half[b] - (onB ? 0 : cut));
                p[c] = sc * (half[c] - (onB ? cut : 0));
                n[b] = sb;
                n[c] = sc;
                const down = (b === 1 && sb < 0) || (c === 1 && sc < 0);
                edge.push(
                  this.vertex(
                    ...p,
                    ...n,
                    ou + p[a] / m,
                    ov + (onB ? 0 : cut / m),
                    material,
                    tone * (down ? 0.7 : 1.5),
                    shine,
                  ),
                );
              }
              this.quad(edge, sb * sc < 0);
            }
        }
      }
    };
    this.at(x, y + h / 2, z, turn, 1, draw, tilt, bank);
  }
  quad([a, b, c, d], front) {
    if (front) this.into.index.push(a, b, c, a, c, d);
    else this.into.index.push(a, c, b, a, d, c);
  }
  // Turned work: columns, bowls, candles, skulls. The profile lists [radius, height] from the bottom up.
  lathe(profile, sides, material, { smooth = false, tone, shine = 0, from = 0, sweep = Math.PI * 2 } = {}) {
    const widest = Math.max(...profile.map((p) => p[0])),
      wrap = Math.max(1, Math.round((sweep * widest) / material.metres));
    const low = profile[0][1],
      tall = profile.at(-1)[1] - low || 1;
    let run = this.roll();
    for (let k = 1; k < profile.length; k++) {
      const [r0, y0] = profile[k - 1],
        [r1, y1] = profile[k];
      const length = Math.hypot(r1 - r0, y1 - y0);
      if (!length) continue;
      const first = this.into.position.length / 3,
        slope = (r0 - r1) / length,
        out = (y1 - y0) / length;
      for (let i = 0; i <= sides; i++) {
        const a = from + (i / sides) * sweep;
        for (const [r, y, v] of [
          [r0, y0, run],
          [r1, y1, run + length / material.metres],
        ]) {
          // Smooth shapes blend toward a radial normal, others keep crisp turned rings.
          const ny = smooth ? slope * 0.5 + ((y - low) / tall - 0.5) : slope;
          const t = (tone ? tone((y - low) / tall) : 1) * (slope > 0.6 ? 1.2 : slope < -0.6 ? 0.7 : 1);
          this.vertex(
            Math.sin(a) * r,
            y,
            Math.cos(a) * r,
            Math.sin(a) * out,
            ny,
            Math.cos(a) * out,
            (i / sides) * wrap,
            -v,
            material,
            t,
            shine,
            (y - low) / tall,
          );
        }
      }
      for (let i = 0; i < sides; i++) {
        const j = first + i * 2;
        this.into.index.push(j, j + 2, j + 3, j, j + 3, j + 1);
      }
      run += length / material.metres;
    }
  }
  ball(x, y, z, w, h, d, material, { sides = 8, rings = 5, ...rest } = {}) {
    const profile = Array.from({ length: rings + 1 }, (_, i) => {
      const a = (i / rings - 0.5) * Math.PI;
      return [Math.max(0.001, Math.cos(a) * 0.5), Math.sin(a) * 0.5];
    });
    this.at(x, y, z, 0, [w, h, d], () => this.lathe(profile, sides, material, { smooth: true, ...rest }));
  }
  // A bar between two points: ribs, chains, swords and bones.
  bar(from, to, thick, material, { deep = thick, bevel = 0.03, tone = 1, shine = 0 } = {}) {
    const [dx, dy, dz] = to.map((n, i) => n - from[i]);
    const flat = Math.hypot(dx, dz),
      length = Math.hypot(flat, dy);
    this.at(
      ...from,
      flat > 0.0001 ? Math.atan2(dx, dz) : 0,
      1,
      () => this.block(0, 0, 0, thick, length, deep, material, { bevel, tone, shine }),
      Math.atan2(flat, dy),
    );
  }
  // A tapering limb swept along a path: horns, ribs and folded cloth.
  tube(path, radius, material, { sides = 7, smooth = 2, tone = 1, shine = 0 } = {}) {
    const curve = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p))),
      steps = (path.length - 1) * smooth;
    const frames = curve.computeFrenetFrames(steps, false),
      points = curve.getPoints(steps);
    this.sheet(
      sides,
      steps,
      material,
      (u, v) => {
        const k = Math.min(steps, v * steps),
          i = Math.min(steps - 1, Math.floor(k)),
          f = k - i,
          a = u * Math.PI * 2;
        const mix = (list) => list[i].clone().lerp(list[i + 1], f);
        const r = radius(v),
          p = mix(points);
        p.addScaledVector(mix(frames.normals), Math.cos(a) * r).addScaledVector(
          mix(frames.binormals),
          Math.sin(a) * r,
        );
        return [p.x, p.y, p.z];
      },
      { uv: (u, v) => [u, v * steps * 0.4], tone: (u, v) => tone * (0.8 + 0.4 * v), shine },
    );
  }
  // A six-sided crystal, darker at its root and bright toward its tip.
  shard(x, y, z, r, h, material, { lean = 0, turn = 0, sides = 6, shine = 0, shoulder = 0.7 } = {}) {
    this.at(
      x,
      y,
      z,
      turn,
      1,
      () => {
        const spin = this.roll() * 6,
          cap = [(this.roll() - 0.5) * r * 0.7, h, (this.roll() - 0.5) * r * 0.7];
        const ring = (radius, up) =>
          Array.from({ length: sides }, (_, i) => {
            const a = spin - (i * Math.PI * 2) / sides;
            const wobble = 0.86 + 0.28 * Math.abs(Math.sin(i * 2.3 + spin));
            return [
              Math.cos(a) * radius * wobble,
              up * (0.9 + 0.2 * Math.abs(Math.sin(i * 1.7))),
              Math.sin(a) * radius * wobble,
            ];
          });
        const base = ring(r, 0),
          top = ring(r * 0.78, h * shoulder);
        for (let i = 0; i < sides; i++) {
          const j = (i + 1) % sides,
            tone = 0.72 + 0.62 * this.roll();
          this.facet(
            [base[i], base[j], top[j], top[i]],
            material,
            [tone * 0.7, tone * 0.7, tone * 1.1, tone * 1.1],
            { shine, blends: [0, 0, 0.7, 0.7] },
          );
          this.facet([top[i], top[j], cap], material, tone * 1.35, { shine, blends: [0.7, 0.7, 1] });
        }
      },
      lean,
    );
  }
  // Loose cloth or web hanging from its top edge, one tile across the whole sheet.
  hanging(x, y, z, w, h, material, { sway = 0.07, turn = 0, sag = 0.1, tone = 1 } = {}) {
    const into = this.into;
    this.into = this.cloth;
    this.at(x, y, z, turn, 1, () =>
      this.sheet(
        6,
        8,
        { ...material, gloss: 0 },
        (u, v) => [(u - 0.5) * w, (v - 1) * h, sag * Math.sin(u * Math.PI * 3) * (1 - v * 0.6)],
        { tone: (u, v) => tone * (0.72 + 0.4 * Math.abs(Math.cos(u * Math.PI * 3)) + 0.1 * v) },
      ),
    );
    // Only the free end moves.
    const p = this.cloth.paint;
    for (let j = 0; j <= 8; j++)
      for (let i = 0; i <= 6; i++) p[p.length - 63 * 4 + (j * 7 + i) * 4 + 3] = sway * (1 - j / 8);
    this.into = into;
  }
  web(corner, a, b) {
    const into = this.into;
    this.into = this.cloth;
    this.facet([corner, a, a.map((n, i) => n + b[i] - corner[i]), b], webbing, 1, {
      uv: [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
    });
    this.into = into;
  }
  glow(corners, tint, kind, phase = this.roll() * 20) {
    const l = this.light,
      first = l.position.length / 3;
    hue.set(tint.colour).multiplyScalar(tint.power);
    for (const { at, reach } of corners) {
      this.place(...at);
      l.position.push(point.x, point.y, point.z);
      l.reach.push(...reach);
      l.tint.push(hue.r, hue.g, hue.b);
      l.kind.push(kind, phase);
      l.plane.push(...this.plane);
    }
    l.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  flame(x, y, z, w, h, colour, power = 1) {
    const corner = (cx, cy) => ({ at: [x, y, z], reach: [cx, cy, w, h] });
    this.glow([corner(-1, -0.05), corner(1, -0.05), corner(1, 1.05), corner(-1, 1.05)], { colour, power }, 0);
  }
  halo(x, y, z, r, colour, power = 0.3) {
    const corner = (cx, cy) => ({ at: [x, y, z], reach: [cx, cy, r, r] });
    this.glow([corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], { colour, power }, 1);
  }
  // Four corners from bottom left, anticlockwise. Kind 2 is a shaft of light, 3 a curtain of aurora.
  veil(points, colour, power, kind = 2) {
    const reach =
      kind === 2
        ? [
            [-1, 0],
            [1, 0],
            [1, 1],
            [-1, 1],
          ]
        : [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ];
    this.glow(
      points.map((at, i) => ({ at, reach: [...reach[i], 0, 0] })),
      { colour, power },
      kind,
    );
  }
  // Something bright. It lights the masonry, seeds the bloom pass and can carry a moving lamp.
  lamp(x, y, z, colour, { power = 6, range = 13, bloom = 1.8, energy = 0.5, sparks = 0, haze = 0.16 } = {}) {
    this.place(x, y, z);
    this.lamps.push({ x: point.x, y: point.y, z: point.z, colour, power, range, bloom, energy, sparks });
    if (haze) this.halo(x, y, z, bloom * 1.25, colour, haze);
  }
  // Contact shadow painted into the floor below a prop.
  shade(x, z, r, depth = 0.6) {
    this.place(x, 0, z);
    this.dark.push([point.x, point.z, r, depth]);
  }
}
const webbing = { layer: 13, metres: 1, tint: 0xcfd8ff, gloss: 0 };

// Let the lamps fall on finished buffers. `reaching` lists the fires that can see a patch of ground.
export function kindle(buffer, reaching, dark, ambient) {
  const { position, normal, self } = buffer,
    out = new Float32Array(position.length);
  for (let i = 0; i < position.length; i += 3) {
    const x = position[i],
      y = position[i + 1],
      z = position[i + 2],
      nx = normal[i],
      ny = normal[i + 1],
      nz = normal[i + 2];
    if (self[i / 3] > 0) {
      out[i] = out[i + 1] = out[i + 2] = self[i / 3];
      continue;
    }
    const base = ambient(y, ny),
      inner = -self[i / 3];
    let r = base[0] + inner,
      g = base[1] + inner,
      b = base[2] + inner;
    for (const l of reaching(x, z)) {
      const dx = l.x - x,
        dy = l.y - y,
        dz = l.z - z,
        d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > l.range * l.range) continue;
      const d = Math.sqrt(d2) + 0.001,
        edge = 1 - d2 / (l.range * l.range),
        wrap = Math.max(0, ((dx * nx + dy * ny + dz * nz) / d) * 0.8 + 0.2);
      const k = (l.power * edge * edge * wrap) / (1 + 0.42 * d2);
      r += l.r * k;
      g += l.g * k;
      b += l.b * k;
    }
    if (y < 0.05)
      for (const [sx, sz, radius, depth] of dark) {
        const d = Math.hypot(sx - x, sz - z) / radius;
        if (d < 1) {
          const k = 1 - depth * (1 - d * d);
          r *= k;
          g *= k;
          b *= k;
        }
      }
    // Roll off the hottest spots so stone beside a flame keeps its colour.
    out[i] = 2.7 * (1 - Math.exp(-r / 2.7));
    out[i + 1] = 2.7 * (1 - Math.exp(-g / 2.7));
    out[i + 2] = 2.7 * (1 - Math.exp(-b / 2.7));
  }
  return out;
}
export function build(buffer, material, bake) {
  if (!buffer.index.length) return null;
  const g = new T.BufferGeometry();
  const put = (name, array, n) => g.setAttribute(name, new T.Float32BufferAttribute(array, n));
  put('position', buffer.position, 3);
  put('plane', buffer.plane, 4);
  if (bake) {
    put('normal', buffer.normal, 3);
    put('color', buffer.color, 3);
    put('paint', buffer.paint, 4);
    put('bake', bake, 3);
  } else {
    put('reach', buffer.reach, 4);
    put('tint', buffer.tint, 3);
    put('kind', buffer.kind, 2);
  }
  g.setIndex(buffer.index);
  g.computeBoundingSphere();
  if (!bake) g.boundingSphere.radius += 3;
  const mesh = new T.Mesh(g, material);
  mesh.receiveShadow = !!bake;
  return mesh;
}
