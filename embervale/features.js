import * as T from './lib/three.module.min.js';
import { pelt } from './pelt.js';
import { hue } from './sculpt.js';

// Eyes, ears, teeth, claws and hooves for beasts carved in anatomy.js. Every part is drawn for the left side of the
// animal and mirrored.
const { lerp } = T.MathUtils;
const vec = (v) => new T.Vector3(...v);
export const bone = [0x8a6a44, 0xe9d3a0, 0xfff6dc];

// The skin that covers a closed eye. It lies just under the flattened eye, which is then its dark lash line, and
// takes its colour from the beast's own dyes: `tone` 0 is the palest, 3 the darkest.
function lash(s, p, [u, v, f], size, tall, tone, bone) {
  const points = [p.clone().addScaledVector(f, 0.33 * size)],
    faces = [],
    colors = [0.9, 0.9, 0.9],
    n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2,
      c = Math.sin(a) > 0 ? 0.62 : 0.5;
    points.push(
      p
        .clone()
        .addScaledVector(u, Math.cos(a) * 0.58 * size)
        .addScaledVector(v, Math.sin(a) * 0.58 * size * tall)
        .addScaledVector(f, 0.17 * size),
    );
    colors.push(c, c, c);
    faces.push(0, 1 + i, 1 + ((i + 1) % n));
  }
  const uv = points.flatMap((_, i) => [Math.cos(i) * 0.1, Math.sin(i) * 0.1]);
  s.patch(points, faces, colors, uv, { layer: pelt.hide, coat: true, tone, bone, pair: true });
}
// A long curved nail that leaves the toe level and hooks to the ground.
export function claw(s, bone, [x, y, z], size, tint, { out = 0, hook = 1 } = {}) {
  s.tube(
    [
      [x - out * 0.1 * size, y + 0.1 * size, z - 0.35 * size, size * 0.42, size * 0.5, 0.7],
      [x + out * 0.2 * size, y + 0.12 * size, z + 0.4 * size, size * 0.36, size * 0.44, 1.1],
      [x + out * 0.4 * size, y - 0.2 * size * hook, z + 0.95 * size, size * 0.2, size * 0.26, 1],
      [x + out * 0.45 * size, y - 0.62 * size * hook, z + 1.18 * size, 0, 0, 0.9],
    ],
    tint,
    { sides: 5, bone, pair: true, layer: pelt.plain },
  );
}
// Teeth stand along a line in the jaw. Each entry is [x, y, z, length, width].
export function teeth(s, bone, list, { down = true, tint = [0xcbb07c, 0xf6ecd0], lean = 0 } = {}) {
  for (const [x, y, z, long, wide = long * 0.4] of list) {
    const d = down ? -1 : 1;
    s.tube(
      [
        [x, y - d * wide * 0.5, z, wide * 1.05, wide * 1.2, 0.66],
        [x * 1.04, y + d * long * 0.4, z + lean * long * 0.6 + long * 0.05, wide * 0.72, wide * 0.8, 1],
        [x * 1.02, y + d * long, z + lean * long * 0.4 - long * 0.1, 0, 0, 1.1],
      ],
      tint,
      { sides: 4, bone, pair: true, layer: pelt.plain },
    );
  }
}
// A wet eye under a heavy lid. `look` is where it faces, `slant` how far its inner corner dips, `hood` how much
// of it the brow covers and `blaze` how brightly the iris burns.
export function eye(
  s,
  at,
  look,
  size,
  iris,
  {
    slit = 0,
    lid = 0x1a1210,
    slant = 0.35,
    deep = 0.35,
    tall = 0.62,
    bone = 'head',
    glow = false,
    calm = false,
    spot = 0.4,
    hood = 0.44,
    blaze = 1,
    shutter = 1.6,
  } = {},
) {
  const f = vec(look).normalize(),
    right = new T.Vector3(0, 1, 0).cross(f).normalize(),
    up = new T.Vector3().crossVectors(f, right);
  // Lean the whole eye towards the nose.
  const u = right.clone().multiplyScalar(Math.cos(slant)).addScaledVector(up, Math.sin(slant)),
    v = up.clone().multiplyScalar(Math.cos(slant)).addScaledVector(right, -Math.sin(slant));
  const { p } = s.on(at);
  p.addScaledVector(f, -deep * size * 0.5);
  // Nobody sees the lids of a hare or a toad.
  if (size > 0.07 && shutter !== null) lash(s, p, [u, v, f], size, tall, shutter, s.socket(bone, p, 'lid'));
  bone = s.socket(bone, p);
  const base = hue(iris),
    hot = base
      .clone()
      .lerp(new T.Color(0xffffff), 0.28 * blaze)
      .multiplyScalar(1 + 0.35 * blaze),
    dark = hue(0x070506),
    rim = hue(lid);
  const points = [],
    colors = [],
    uv = [],
    faces = [],
    n = 14;
  // Pupil, inner and outer iris, the dark ring around it, then the lids.
  const rings = [0, spot * 0.86, spot, 0.74, 0.86, 1.02, 1.34];
  rings.forEach((r, j) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      let x = Math.cos(a) * r,
        y = Math.sin(a) * r;
      if (slit && j < 3) x *= slit;
      // The brow cuts straight across the top.
      if (y > 0 && !calm && j < 6) y = Math.min(y, 1 - hood + [0, 0, 0, 0, 0.06, 0.24][j]);
      points.push(
        p
          .clone()
          .addScaledVector(u, x * size * 0.5)
          .addScaledVector(v, y * size * 0.5 * (j > 4 ? tall * 1.05 : lerp(1, tall, Math.min(1, r))))
          .addScaledVector(
            f,
            size * (j === 6 ? 0.1 : 0.36) * (1 - 0.55 * r * r) + (j === 5 ? size * 0.1 : 0),
          ),
      );
      const lit = y > 0 ? 0 : 1;
      const c =
        glow && j < 5
          ? base.clone().lerp(hot, 1 - j / 5)
          : j < 2
            ? dark
            : j < 4
              ? base
                  .clone()
                  .lerp(hot, lit)
                  .multiplyScalar((j === 3 ? 0.7 : 1) * (lit || calm ? 1 : 0.6))
              : j === 4
                ? dark
                : rim;
      colors.push(c.r, c.g, c.b);
      uv.push(0, 0);
      if (j < rings.length - 1) {
        const q = j * n + i,
          t = j * n + ((i + 1) % n);
        if (j) faces.push(q, q + n, t);
        faces.push(t, q + n, t + n);
      }
    }
  });
  s.patch(points, faces, colors, uv, { layer: glow ? pelt.glow : pelt.plain, bone, pair: true });
  // One small highlight makes it wet.
  if (glow) return;
  const g = p
      .clone()
      .addScaledVector(up, 0.13 * size)
      .addScaledVector(right, 0.1 * size)
      .addScaledVector(f, 0.375 * size),
    w = size * (calm ? 0.09 : 0.065);
  s.patch(
    [
      [-w, 0],
      [0, -w],
      [w, 0],
      [0, w],
    ].map(([a, b]) => g.clone().addScaledVector(right, a).addScaledVector(up, b)),
    [0, 1, 2, 2, 3, 0],
    Array(12).fill(1),
    Array(8).fill(0),
    { layer: pelt.glow, bone, pair: true },
  );
}
// One stroke of a marking, laid over the skin so that its edge stays clean at any distance. Each point is
// [x, y, z, width]; a width of nothing ends it in a tip.
export function stroke(s, line, { tone = 3, shade = 1, pair = true, lift = 0.007, steps = 3 } = {}) {
  const rows = [];
  for (let i = 0; i < line.length - 1; i++) {
    const [p, q, r, t] = [i - 1, i, i + 1, i + 2].map((k) => line[Math.min(line.length - 1, Math.max(0, k))]);
    for (let k = 0; k < steps + Number(i === line.length - 2); k++) {
      const u = k / steps;
      rows.push(
        q.map(
          (n, j) =>
            n +
            0.5 *
              u *
              (r[j] - p[j] + u * (2 * p[j] - 5 * n + 4 * r[j] - t[j] + u * (3 * (n - r[j]) + t[j] - p[j]))),
        ),
      );
    }
  }
  const middle = rows.map(([x, y, z]) => s.on([x, y, z]));
  const points = [],
    normals = [],
    faces = [];
  middle.forEach(({ p, n }, i) => {
    const along = middle[Math.min(rows.length - 1, i + 1)].p.clone().sub(middle[Math.max(0, i - 1)].p),
      side = along.cross(n).normalize(),
      half = Math.max(0, rows[i][3]) * 0.5;
    for (const k of [-1, 0, 1]) {
      const at = k ? s.on(p.clone().addScaledVector(side, k * half)) : { p, n };
      points.push(at.p.clone().addScaledVector(at.n, lift * (k ? 0.6 : 1)));
      normals.push(at.n);
    }
    if (i)
      for (const k of [0, 1]) {
        const q = i * 3 + k;
        faces.push(q - 3, q - 2, q, q, q - 2, q + 1);
      }
  });
  // Wind the faces the way the skin faces.
  const [a, b, c] = faces.slice(3, 6).map((i) => points[i]);
  if (b.clone().sub(a).cross(c.clone().sub(a)).dot(normals[faces[3]]) < 0)
    for (let i = 0; i < faces.length; i += 3) [faces[i], faces[i + 1]] = [faces[i + 1], faces[i]];
  s.patch(
    points,
    faces,
    points.flatMap(() => [shade, shade, shade]),
    points.flatMap((p) => [p.z * 0.6, p.y * 0.6]),
    { layer: pelt.mane, coat: true, pair, normals, tones: points.map(() => tone) },
  );
}
// A cupped ear. `up` runs from root to tip and `face` is where the opening looks.
export function ear(
  s,
  root,
  up,
  face,
  high,
  wide,
  { tone = 2, tip = tone, inner = 1, cup = 0.42, round = 1.5, bone = 'earL' } = {},
) {
  const v = vec(up).normalize(),
    f = vec(face).addScaledVector(v, -vec(face).dot(v)).normalize(),
    u = new T.Vector3().crossVectors(v, f).normalize();
  const rows = 5,
    cols = 6,
    start = vec(root);
  for (const side of [0, 1]) {
    const points = [],
      normals = [],
      tones = [],
      colors = [],
      uv = [],
      faces = [];
    for (let j = 0; j <= rows; j++) {
      // A round ear needs its rows close together near the top.
      const t = round > 2 ? Math.sin((j / rows) * Math.PI * 0.5) : j / rows,
        w = wide * 0.5 * (1 - t ** round) * (0.82 + 0.42 * Math.sin(Math.PI * Math.min(1, t * 1.25)));
      for (let i = 0; i <= cols; i++) {
        const a = (i / cols) * 2 - 1;
        const p = start
          .clone()
          .addScaledVector(v, t * high)
          .addScaledVector(u, a * w)
          .addScaledVector(
            f,
            -cup * w * (1 - a * a) * 1.5 -
              (side ? 0 : wide * 0.07 * (1 - a * a) + 0.004) +
              high * 0.1 * t * t,
          );
        points.push(p);
        const n = u
          .clone()
          .multiplyScalar(a * 0.8)
          .addScaledVector(f, -1 + 0.2 * a * a)
          .addScaledVector(v, 0.12)
          .normalize();
        normals.push(side ? n.multiplyScalar(-1) : n);
        tones.push(side ? lerp(inner, inner + 0.3, Math.abs(a)) : lerp(tone, tip, t));
        const c = side
          ? lerp(0.42, 1, Math.min(1, t * 1.5)) * lerp(0.7, 1.1, Math.abs(a))
          : lerp(0.78, 1.05, t);
        colors.push(c, c, c);
        uv.push((0.5 * i) / cols, 0.6 * t);
        if (j < rows && i < cols) {
          const q = j * (cols + 1) + i,
            r = q + cols + 1;
          if (side) faces.push(q, q + 1, r, r, q + 1, r + 1);
          else faces.push(q, r, q + 1, q + 1, r, r + 1);
        }
      }
    }
    s.patch(points, faces, colors, uv, { layer: pelt.mane, coat: true, bone, pair: true, normals, tones });
  }
}
// A single or cloven hoof: a cone that widens to a worn, brighter rim.
export function hoof(s, bone, [x, z], size, tint, { cloven = false, long = 1.12, tall = 1 } = {}) {
  const half = (at, w, turn) =>
    s.tube(
      [
        [at, size * 1.02 * tall, z - size * 0.16, w * 1.5, size * 1.62, 0.62],
        [at + turn * size * 0.24, size * 0.5 * tall, z + size * 0.02, w * 1.8, size * 1.98 * long, 0.95],
        [at + turn * size * 0.36, size * 0.12 * tall, z + size * 0.12, w * 2.04, size * 2.3 * long, 1.2],
        [at + turn * size * 0.36, 0.002, z + size * 0.14, w * 2.02, size * 2.28 * long, 0.8],
        [at + turn * size * 0.36, 0.002, z + size * 0.14, 0, 0, 0.6],
      ],
      tint,
      { sides: cloven ? 8 : 12, bone, pair: true, layer: pelt.plain },
    );
  if (cloven) for (const i of [-1, 1]) half(x + i * size * 0.5, size * 0.46, i);
  else half(x, size, 0);
}
