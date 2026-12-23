// Trunks, roots and boughs. Everything wooden in the forest is one of two shapes: a bole, whose roots swell
// out of the trunk in a single skin, and a limb, a tube swept along a curve.
import * as T from './lib/three.module.min.js';
import { surface } from './paint.js';

export const tau = 2 * Math.PI;
export const golden = 2.39996;
export const vec = (x, y, z) => new T.Vector3(x, y, z);
const { clamp, lerp, smoothstep } = T.MathUtils;

// Stitch rows of points into a surface that closes on itself. `tone` darkens or lights each point.
function skin(rows, sides, wraps, stretch) {
  const position = [],
    uv = [],
    tone = [],
    index = [],
    run = new Float32Array(sides + 1);
  rows.forEach((row, k) => {
    for (let i = 0; i <= sides; i++) {
      const [x, y, z, shade] = row[i % sides];
      if (k) {
        // The grain is measured along the wood itself, so it flows from the trunk out along each root.
        const [a, b, c] = rows[k - 1][i % sides];
        run[i] += Math.hypot(x - a, y - b, z - c);
      }
      position.push(x, y, z);
      uv.push((i / sides) * wraps, run[i] / stretch);
      tone.push(shade);
      if (k && i) {
        const b = k * (sides + 1) + i,
          c = b - sides - 1;
        index.push(c - 1, b - 1, c, c, b - 1, b);
      }
    }
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  // The first and the last column are the same line of the wood, so they share a normal.
  const n = g.attributes.normal,
    p = vec(0, 0, 0),
    q = vec(0, 0, 0);
  for (let k = 0; k < rows.length; k++) {
    const a = k * (sides + 1),
      b = a + sides;
    p.fromBufferAttribute(n, a).add(q.fromBufferAttribute(n, b)).normalize();
    for (const i of [a, b]) n.setXYZ(i, p.x, p.y, p.z);
  }
  return g;
}
// An even number of mirrored tiles closes around the wood without a seam.
const wrapsFor = (radius) => Math.max(1, Math.round((radius * tau) / 3.4)) * 2;

// Sweep rings of [x, y, z, radius, tone] into a limb.
export function limb(path, sides) {
  const at = path.map(([x, y, z]) => vec(x, y, z)),
    along = vec(0, 0, 0),
    u = vec(0, 0, 0),
    v = vec(0, 0, 0),
    p = vec(0, 0, 0);
  const rows = path.map(([, , , radius, shade = 1], k) => {
    along.subVectors(at[Math.min(k + 1, at.length - 1)], at[Math.max(k - 1, 0)]).normalize();
    // Carry the frame along the curve, so a bough that turns upright does not twist its bark.
    if (k) u.addScaledVector(along, -u.dot(along)).normalize();
    else u.set(along.y, -along.x, 0);
    if (u.lengthSq() < 1e-4) u.set(1, 0, 0);
    u.normalize();
    v.crossVectors(along, u);
    return Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * tau;
      p.copy(at[k])
        .addScaledVector(u, Math.cos(a) * radius)
        .addScaledVector(v, Math.sin(a) * radius);
      return [p.x, p.y, p.z, shade * (0.88 + 0.16 * clamp((p.y - at[k].y) / (radius + 0.01), -1, 1))];
    });
  });
  return skin(rows, sides, wrapsFor(Math.max(...path.map((ring) => ring[3]))), 2.1);
}
const add = (p, geometry, tint) => p(geometry, tint, 0, 0, 0, 1, 1, 1, 0, 0, 0, surface.bark);

// A bough that leaves the wood in the direction it is growing and then turns towards its end. `knots` are the
// four points of a Bézier curve. The curve wanders a little, thins evenly and keeps the light on its upper
// side.
export function bough(knots, r0, r1, steps, rand, tones = [0.74, 1.05]) {
  const curve = new T.CubicBezierCurve3(...knots.map((k) => vec(...k))),
    length = curve.getLength(),
    turn = rand() * tau,
    sway = length * 0.035;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps,
      p = curve.getPoint(t),
      wave = Math.sin(t * Math.PI) * Math.sin(t * 7.5 + turn) * sway;
    return [
      p.x + Math.cos(turn) * wave,
      p.y + 0.6 * wave,
      p.z + Math.sin(turn) * wave,
      lerp(r0, r1, t ** 0.72) * (1 + 0.07 * Math.sin(t * 19 + turn)),
      lerp(...tones, t),
    ];
  });
}

// The wandering line of a trunk: a function from 0 at the ground to 1 at the fork, giving [x, y, z, radius].
export function spine(rand, { height, girth, lean = 0.4, twist = 0.35, taper = 0.6 }) {
  const turn = rand() * tau,
    phase = rand() * tau;
  return (t) => {
    const wander = Math.sin(t * 4.4 + phase) * twist * t;
    return [
      Math.cos(turn) * (lean * t * t + wander) + 0.1 * Math.sin(phase + 7 * t) * t,
      t * height,
      Math.sin(turn) * (lean * t * t - wander),
      girth * (1 - (1 - taper) * t ** 0.8),
    ];
  };
}

// The line of a trunk, the bearing and size of its roots, and how far they push the skin out at a bearing and
// a height.
function rootstock(rand, shape) {
  const { girth, height, roots = 5, flare = 1.15, flutes = 0.1 } = shape,
    along = spine(rand, shape),
    swirl = (rand() - 0.5) * 0.5;
  const toes = Array.from({ length: roots }, (_, i) => ({
    a: (i * tau) / roots + (rand() - 0.5) * (2.6 / roots),
    size: 0.74 + rand() * 0.5,
  }));
  const swell = (a, y) => {
    const spread = flare * Math.exp(-Math.max(0, y) / (girth * 1.05)) + flutes * clamp(1 - y / height, 0, 1);
    let sum = 0;
    for (const { a: at, size } of toes) {
      const near = Math.cos((a - at - (swirl * y) / height) / 2) ** 2;
      sum = Math.max(sum, size * near ** (roots * 2.6));
    }
    return { out: spread * sum, crest: sum };
  };
  return { along, toes, swell };
}
// The room a trunk takes up, as circles of [x, z, radius] that follow its bark. The first is the bole. A
// giant has one more for each root, because he who walks round it would otherwise end up inside the wood.
// They are measured at the hip of a hero, but the bole of a giant above his head, where the lens looks past.
export function stance(rand, shape) {
  const { girth, height, roots = 5 } = shape,
    { along, toes, swell } = rootstock(rand, shape),
    giant = girth > 1.2,
    [x, , z, r] = along(0.85 / height);
  const reach = (y) => toes.map(({ a }) => r * (1 + swell(a, y).out)),
    broad = reach(giant ? 1.7 : 0.85).reduce((sum, d) => sum + d, 0) / roots,
    bole = [x, z, 0.35 * r + 0.65 * broad];
  if (!giant) return [bole];
  const thick = girth * 0.5,
    out = reach(0.85);
  return [
    bole,
    ...toes.map(({ a }, i) => [
      x + Math.cos(a) * (out[i] - thick),
      z + Math.sin(a) * (out[i] - thick),
      thick,
    ]),
  ];
}

// The trunk of a tree. Each root is a swelling in the skin: broad and high where it leaves the trunk,
// narrower as it reaches out, with a dark fold on either side. Beyond the swelling it goes on as a limb of
// its own, which winds away and sinks into the earth. The foot reaches well below the ground, so that no
// slope can show a gap. Returns the point where the boughs divide: [x, y, z, radius].
export function trunk(p, rand, shape) {
  const {
    girth,
    height,
    tint,
    sides = 20,
    reach = 3.3,
    closed = true,
  } = shape,
    { along, toes, swell } = rootstock(rand, shape);
  const heights = [
    -0.7 - girth * 0.4,
    0,
    0.16,
    0.36,
    0.66,
    1.1,
    1.8,
  ].map((h, i) => (i ? h * girth * 1.5 : h));
  const top = heights.at(-1);
  for (const t of [0.3, 0.62, 1]) heights.push(top + (height - top) * t);
  const rows = heights.map((y) => {
    const [x, , z, r] = along(clamp(y / height, 0, 1)),
      light = 0.6 + 0.46 * smoothstep(y, -0.2, height * 0.55);
    return Array.from({ length: sides }, (_, i) => {
      const a = -(i / sides) * tau,
        { out, crest } = swell(a, y),
        d = r * (1 + out + 0.035 * Math.sin(a * 3 + y * 1.7));
      return [x + Math.cos(a) * d, y, z + Math.sin(a) * d, light * (0.7 + 0.42 * crest)];
    });
  });
  const [fx, fy, fz, fr] = along(1);
  // Round the top off, so nobody looks down into a pipe between the boughs.
  if (closed)
    rows.push(
      Array.from({ length: sides }, (_, i) => {
        const a = -(i / sides) * tau;
        return [fx + Math.cos(a) * fr * 0.5, fy + fr * 0.42, fz + Math.sin(a) * fr * 0.5, 0.9];
      }),
      Array.from({ length: sides }, () => [fx, fy + fr * 0.55, fz, 0.9]),
    );
  add(p, skin(rows, sides, wrapsFor(girth), girth > 1.2 ? 2.8 : 2.1), tint);
  for (const { a, size } of toes) {
    const curl = (rand() - 0.5) * 1.3,
      snake = rand() * tau,
      span = girth * reach * (0.74 + size * 0.36),
      thick = girth * 0.3 * size;
    const path = Array.from({ length: 8 }, (_, i) => {
      const t = i / 7,
        b = a + curl * t * t + 0.16 * Math.sin(snake + t * 6) * t,
        d = lerp(girth * 1.05, span, t);
      return [
        Math.cos(b) * d,
        lerp(
          girth * 0.42,
          -0.1,
          smoothstep(t, 0, 0.42),
        ) - 0.05 * girth * Math.sin(snake + t * 9) * t - 0.55 * t ** 4,
        Math.sin(b) * d,
        thick * (1 - 0.74 * t ** 0.9),
        0.98 - 0.26 * t,
      ];
    });
    add(p, limb(path, 7), tint);
  }
  return along(1);
}

// Divide the head of a trunk into boughs that reach for the middle of each clump of leaves. The first few
// leave the trunk itself, the others fork from whichever of those runs closest to them.
export function boughs(p, rand, { fork, targets, limbs = 4, tint, thick = 0.62, sides = 7 }) {
  const [x, y, z, r] = fork,
    stems = [];
  targets.forEach((to, i) => {
    const out = Math.atan2(to[2] - z, to[0] - x);
    if (i < limbs) {
      const d = Math.hypot(to[0] - x, to[2] - z),
        rise = to[1] - y;
      const knots = [
        [x + Math.cos(out) * r * 0.3, y - r * 0.6, z + Math.sin(out) * r * 0.3],
        [x + Math.cos(out) * (r * 0.5 + d * 0.16), y + rise * 0.34, z + Math.sin(out) * (r * 0.5 + d * 0.16)],
        [x + Math.cos(out) * d * 0.62, y + rise * 0.5, z + Math.sin(out) * d * 0.62],
        to,
      ];
      const path = bough(knots, r * thick, r * 0.1, 8, rand);
      stems.push({ out, path });
      add(p, limb(path, sides), tint);
      return;
    }
    const near = stems.reduce((best, s) => {
      const gap = Math.abs(Math.atan2(Math.sin(s.out - out), Math.cos(s.out - out)));
      return gap < best.gap ? { gap, path: s.path } : best;
    }, { gap: 9 });
    const k = 3 + (i % 3),
      from = near.path[k],
      ahead = near.path[k + 1];
    const grow = [0, 1, 2].map((n) => from[n] + (ahead[n] - from[n]) * 1.3);
    const knots = [
      from,
      grow,
      [(grow[0] + to[0]) / 2, (grow[1] + to[1]) / 2 + 0.35, (grow[2] + to[2]) / 2],
      to,
    ];
    add(p, limb(bough(knots.map((q) => q.slice(0, 3)), from[3] * 0.72, r * 0.07, 5, rand), sides - 2), tint);
  });
}
