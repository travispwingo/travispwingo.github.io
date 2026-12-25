// Crowns. Every tree, fir, creeper and hanging strand is built from flat painted sprays, and only a few tones
// of vertex colour turn a heap of cards into one lit mass.
import * as T from './lib/three.module.min.js';
import { sprite, spriteUV } from './foliage.js';
import { golden, tau, vec } from './timber.js';

export const white = new T.Color(1, 1, 1);
const up = vec(0, 1, 0);
const { lerp, smoothstep } = T.MathUtils;

// Which trees a mesh belongs to: those beside the hero, those far away, or neither. The two cross-fade.
export const stage = { always: 1, near: 2, far: 3 };

// Collects alpha-cut quads. Normals point out of the clump they belong to, never out of the card itself, so
// hundreds of flat sprays shade together as one soft volume. Every corner also knows the middle of its card,
// so a card that comes too close to the lens can shrink away whole.
class Spray {
  constructor(at = stage.always) {
    this.data = { position: [], normal: [], color: [], uv: [], flex: [], pivot: [] };
    this.index = [];
    this.count = 0;
    this.stage = at;
  }
  // `right` and `rise` span the quad from its foot. `shade` returns the colour and `normal` the soft normal
  // of each corner. `sag` drops the far end to curl fronds and boughs, and `follow` bends a card round a
  // trunk.
  card(
    foot,
    right,
    rise,
    cut,
    { shade, normal, sway = [0, 1], glow = 0, dye = 0, sag = 0, steps = 1, flip, follow },
  ) {
    const q = vec(0, 0, 0),
      n = vec(0, 0, 0),
      { position, normal: normals, color, uv, flex, pivot } = this.data;
    const middle = foot.clone().addScaledVector(rise, 0.5);
    middle.y -= sag * 0.25;
    for (let j = 0; j <= steps; j++)
      for (let i = 0; i < 2; i++) {
        const t = j / steps;
        q.copy(foot)
          .addScaledVector(right, i - 0.5)
          .addScaledVector(rise, t);
        q.y -= sag * t * t;
        follow?.(q, t);
        normal(n, q, t);
        const c = shade(q, n, t);
        position.push(q.x, q.y, q.z);
        normals.push(n.x, n.y, n.z);
        color.push(c.r, c.g, c.b);
        uv.push(...spriteUV(cut, flip ? 1 - i : i, t));
        flex.push(sway[0] + (sway[1] - sway[0]) * t, glow, dye, this.stage);
        pivot.push(middle.x, middle.y, middle.z);
      }
    for (let j = 0; j < steps; j++) {
      const a = this.count + j * 2;
      this.index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
    this.count += (steps + 1) * 2;
  }
  // A fir bough: two mirrored halves that hang from their stem like a roof. `right` is the full width, and
  // `fold` says how far the outer edges drop, as a share of it. A single half fills a gap.
  bough(foot, right, rise, cut, { shade, normal, sway, sag, steps, fold, halves = [-1, 1] }) {
    const q = vec(0, 0, 0),
      n = vec(0, 0, 0),
      { position, normal: normals, color, uv, flex, pivot } = this.data,
      wide = right.length(),
      rows = halves.length + 1,
      middle = foot.clone().addScaledVector(rise, 0.5);
    middle.y -= sag * 0.25;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      for (const s of halves.length > 1 ? [-1, 0, 1] : [0, halves[0]]) {
        q.copy(foot)
          .addScaledVector(rise, t)
          .addScaledVector(right, s / 2);
        q.y -= sag * t * t + Math.abs(s) * fold * wide * (0.35 + 0.65 * t);
        normal(n, q, t);
        n.addScaledVector(right, (s * 0.3) / wide).normalize();
        const c = shade(q, n, t);
        position.push(q.x, q.y, q.z);
        normals.push(n.x, n.y, n.z);
        color.push(c.r, c.g, c.b);
        uv.push(...spriteUV(cut, Math.abs(s), t));
        flex.push(sway[0] + (sway[1] - sway[0]) * t, 0, 0, this.stage);
        pivot.push(middle.x, middle.y, middle.z);
      }
    }
    for (let j = 0; j < steps; j++)
      for (let k = 0; k + 1 < rows; k++) {
        const a = this.count + j * rows + k;
        this.index.push(a, a + 1, a + rows, a + rows, a + 1, a + rows + 1);
      }
    this.count += (steps + 1) * rows;
  }
  // A tube of painted bark. Far trees carry their wood in the same mesh as their leaves, which saves a draw
  // each.
  stem(path, sides, cut, tint) {
    const { position, normal, color, uv, flex, pivot } = this.data;
    path.forEach(([x, y, z, r, light = 1], k) => {
      for (let i = 0; i <= sides; i++) {
        const a = (i / sides) * tau;
        position.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
        normal.push(Math.cos(a), 0.15, Math.sin(a));
        color.push(tint.r * light, tint.g * light, tint.b * light);
        uv.push(...spriteUV(cut, i / sides, k / (path.length - 1)));
        flex.push(0, 0, 0, this.stage);
        pivot.push(x, y, z);
        if (k && i) {
          const b = this.count + k * (sides + 1) + i,
            c = b - sides - 1;
          this.index.push(c - 1, b - 1, c, c, b - 1, b);
        }
      }
    });
    this.count += path.length * (sides + 1);
  }
  mesh() {
    const g = new T.BufferGeometry();
    for (const [key, list] of Object.entries(this.data))
      g.setAttribute(key, new T.Float32BufferAttribute(list, { uv: 2, flex: 4 }[key] ?? 3));
    g.setIndex(this.index);
    return new T.Mesh(g);
  }
}
const sprays = new Map();
// The open land lets the numbers of a shape go as soon as they lie on the card (stage/lighter.js). That card is
// gone when the next hero sets out in the same page, and so the shape has to be made again for him.
export const spent = (mesh) => !mesh.geometry.attributes.position.array.length;
// Like prop(), but for cards. Instances share one buffer per key.
export function spray(key, draw, at) {
  if (!sprays.has(key) || spent(sprays.get(key))) {
    const s = new Spray(at);
    draw(s);
    sprays.set(key, s.mesh());
  }
  return sprays.get(key);
}

const open = new T.Color(0.84, 0.88, 0.76),
  gold = new T.Color(1.55, 1.25, 0.8);
// Three clear values: a shaded underside in a darker tone of the same leaf, a calm middle, and a golden rim
// where the crown catches the sun.
export const shaded = new T.Color(0.5, 0.48, 0.3);
export function sunlit(level, tint, under = shaded, out = new T.Color()) {
  return out
    .copy(under)
    .lerp(open, smoothstep(level, 0.16, 0.6))
    .lerp(gold, smoothstep(level, 0.66, 1))
    .multiply(tint);
}

// One rounded clump of leaves. `top` and `base` bound the whole crown, which grades its light.
// Sprays of a second leaf may be mixed in, for trees that are only starting to turn.
export function puff(
  s,
  rand,
  { x, y, z, r, cut, tint, under, base, top, glow, blend, count = 22, flat = 0.84 },
) {
  const far = s.stage === stage.far,
    middle = vec(x, y, z),
    heart = vec(0, (base + top) / 2, 0),
    n = far ? Math.ceil(count * 0.42) : count;
  const dir = vec(0, 0, 0),
    right = vec(0, 0, 0),
    rise = vec(0, 0, 0),
    foot = vec(0, 0, 0),
    away = vec(0, 0, 0);
  const hue = tint.clone().multiplyScalar(0.86 + rand() * 0.28);
  const normal = (out, q) => {
    away.subVectors(q, heart).normalize();
    out.subVectors(q, middle).divideScalar(r).multiplyScalar(0.62).add(away.multiplyScalar(0.62));
    out.y += 0.24;
    out.normalize();
  };
  const shade = (q, m) => {
    const crown = (q.y - base) / (top - base);
    const light =
      0.5 * crown + 0.42 * (m.y * 0.5 + 0.5) + 0.16 * Math.min(1, q.distanceTo(middle) / r) - 0.06;
    return sunlit(light, hue, under);
  };
  for (let i = 0; i < n; i++) {
    const h = 1 - (2 * (i + 0.5)) / n,
      a = i * golden + rand() * 0.5,
      span = Math.sqrt(1 - h * h);
    dir.set(Math.cos(a) * span, h * flat, Math.sin(a) * span);
    // Tip the cards at odd angles, so no view ever finds the whole clump edge-on.
    away.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.9);
    const face = dir.clone().add(away).normalize();
    right.crossVectors(Math.abs(face.y) > 0.95 ? vec(1, 0, 0) : up, face).normalize();
    rise.crossVectors(face, right);
    const roll = (rand() - 0.5) * 1.5,
      size = r * (far ? 1.9 : 1.36) * (0.8 + rand() * 0.45);
    const u = right.clone().multiplyScalar(Math.cos(roll)).addScaledVector(rise, Math.sin(roll));
    const v = rise.clone().multiplyScalar(Math.cos(roll)).addScaledVector(right, -Math.sin(roll));
    foot
      .copy(middle)
      .addScaledVector(dir, r * (far ? 0.42 : 0.56) * (0.8 + rand() * 0.35))
      .addScaledVector(v, -size / 2);
    s.card(
      foot,
      u.multiplyScalar(size),
      v.multiplyScalar(size),
      blend && rand() < blend[1] ? blend[0] : cut,
      { normal, shade, glow, sway: [0.6, 1], flip: i % 2 },
    );
  }
}

// A fir. Every bough leaves the trunk almost level, bends over and hangs, and is long enough to cover the
// feet of the boughs below it. Behind them a second, steeper row closes the way in to the trunk with darker
// green. From far off the same rings are drawn with fewer and broader boughs, which keeps the outline.
export function fir(s, rand, { height, base, width, cut, tint, under, droop = 0.78, close = 1 }) {
  const far = s.stage === stage.far;
  const hang = (a, from, y, length, wide, rise, sag, level, gain, steps, halves) => {
    const out = vec(Math.cos(a), 0, Math.sin(a)),
      hue = tint.clone().multiplyScalar(0.84 + rand() * 0.3);
    const right = vec(-out.z, (rand() - 0.5) * 0.36, out.x).normalize().multiplyScalar(wide),
      foot = vec(out.x * from, y, out.z * from);
    s.bough(foot, right, vec(out.x * length, length * rise, out.z * length), cut, {
      steps,
      halves,
      fold: 0.16 + rand() * 0.12,
      sag: length * sag,
      sway: [0.03, 0.5],
      normal: (n, q, v) => n.set(out.x * (0.55 + 0.3 * v), 0.72, out.z * (0.55 + 0.3 * v)).normalize(),
      // The part near the trunk lies in the shade of the ring above.
      shade: (q, n, v) => sunlit(level + gain * v ** 0.8, hue, under),
    });
  };
  // Rings stand close together where the boughs are short.
  let y = base;
  for (let k = 0; y < height - 0.7; k++) {
    const t = (y - base) / (height - base),
      span = width * (1 - t) ** 0.86 + 0.34;
    const count = Math.max(5, Math.round((far ? 6 : 8) * (1 - t * 0.36)));
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count + k * 1.17 + rand() * 0.34,
        length = span * (0.86 + rand() * 0.34),
        wide = length * (far ? 1.2 : 0.86) + 0.2;
      hang(a, 0.06, y, length, wide, 0.2 + 0.4 * t, droop, 0.08 + 0.26 * t, 0.62, far ? 1 : 3);
      // The inner row, and in every gap a shorter half bough that breaks the edge of the ring.
      const b = a + Math.PI / count;
      if (i % 2) hang(b, 0.08, y + 0.1, span * 0.52, span * (far ? 1.1 : 0.86) + 0.2, -0.5, 0.7, 0, 0.3, 1);
      if (!far && length > 0.9)
        hang(
          b,
          0.1,
          y - 0.2,
          length * 0.76,
          length * 0.8,
          0.16,
          droop,
          0.04 + 0.2 * t,
          0.62,
          2,
          [i % 2 ? 1 : -1],
        );
    }
    y += (0.27 * span + 0.2) * (far ? 1.6 : 1) * close;
  }
  // A last upright spire closes the tip.
  for (const a of [0, Math.PI / 2])
    s.bough(vec(0, height - 1, 0), vec(Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1), vec(0, 1.7, 0), cut, {
      steps: 1,
      sag: 0,
      fold: 0,
      sway: [0.2, 0.6],
      normal: (n) => n.set(0, 1, 0.2).normalize(),
      shade: (q, n, v) => sunlit(0.5 + 0.35 * v, tint, under),
    });
}

// Curtains of strands falling around the crown.
export function curtain(s, rand, { x, y, z, r, length, cut, tint, under, count, glow }) {
  const far = s.stage === stage.far,
    n = far ? count : Math.ceil(count * 1.7);
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n + rand() * 0.6,
      d = r * (0.5 + rand() * 0.42),
      w = Math.min(1.7, r) * (far ? 0.95 : 0.62) * (0.8 + rand() * 0.4),
      h = length * (0.68 + rand() * 0.5);
    const out = vec(Math.cos(a), 0, Math.sin(a));
    const hue = tint.clone().multiplyScalar(0.78 + rand() * 0.4);
    const foot = vec(x + out.x * d * 1.1, y + r * 0.25 - h, z + out.z * d * 1.1);
    const rise = vec(-out.x * 0.3, h, -out.z * 0.3);
    s.card(foot, vec(-out.z * w, 0, out.x * w), rise, cut, {
      sway: [2.2, 0.1],
      glow,
      flip: i % 2,
      normal: (m) => m.set(out.x, 0.42, out.z).normalize(),
      shade: (q, m, t) => sunlit(0.3 + 0.62 * t, hue, under),
    });
  }
}

// Ivy climbs a trunk in narrow cards that keep to its bends.
export function creeper(s, rand, along, girth, rise = 0.36) {
  const start = rand() * tau;
  for (let i = 0; i < 7; i++) {
    const a = start + i * 0.86,
      out = vec(Math.cos(a), 0, Math.sin(a)),
      top = 0.3 + rand() * rise;
    const [, height] = along(top);
    s.card(vec(0, 0, 0), vec(-out.z, 0, out.x).multiplyScalar(girth * 1.02), vec(0, height, 0), sprite.ivy, {
      steps: 6,
      flip: i % 2,
      sway: [0, 0.04],
      follow(q, t) {
        const [x, , z, r] = along(t * top),
          swell = 1.12 + 0.75 * Math.exp(-(t * height) / girth);
        q.x += x + out.x * r * swell;
        q.z += z + out.z * r * swell;
      },
      normal: (n) => n.set(out.x, 0.35, out.z).normalize(),
      shade: (q, n, t) => sunlit(0.24 + 0.36 * t, white),
    });
  }
}

// Bare twigs at the end of a dead bough.
export function brush(s, rand, [x, y, z], tint, count = 4) {
  for (let i = 0; i < count; i++) {
    const a = Math.atan2(z, x) + (rand() - 0.5) * 1.6,
      b = a + Math.PI / 2 + (i * Math.PI) / 3,
      size = 1.7 + rand() * 1.1;
    const rise = vec(Math.cos(a), 0.9 + rand() * 0.6, Math.sin(a)).normalize().multiplyScalar(size);
    s.card(
      vec(x * 0.8, y - 0.5, z * 0.8),
      vec(Math.cos(b) * size, 0, Math.sin(b) * size),
      rise,
      sprite.twigs,
      {
        sway: [0, 0.3],
        normal: (n) => n.set(Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4).normalize(),
        shade: () => tint,
      },
    );
  }
}

// Spread clumps on the tips of a few boughs, with a fuller dome of them above. Small ones stand out between
// the large ones, so that a crown is a pile of clouds and never a set of balls.
export function dome(rand, { low, top, spread, clump, rings = [6, 5, 3], strays = 5 }) {
  const puffs = [];
  rings.forEach((count, k) => {
    const t = k / Math.max(1, rings.length - 1);
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count + k * 0.7 + (rand() - 0.5) * 0.5,
        d = spread * (1 - t * 0.72) * (0.84 + rand() * 0.34);
      puffs.push({
        x: Math.cos(a) * d,
        y: low + (top - low) * (0.12 + t * 0.66) + (rand() - 0.5) * 0.9,
        z: Math.sin(a) * d,
        r: clump * (0.8 + rand() * 0.42) * (1 - t * 0.12),
      });
    }
  });
  puffs.push({ x: 0, y: top - clump * 0.7, z: 0, r: clump * 1.12 });
  for (let i = 0; i < strays; i++) {
    const a = i * golden + rand(),
      t = rand();
    puffs.push({
      x: Math.cos(a) * spread * (1.34 - 0.6 * t),
      y: lerp(low - clump * 0.2, top - clump * 0.4, t),
      z: Math.sin(a) * spread * (1.34 - 0.6 * t),
      r: clump * (0.46 + rand() * 0.16),
      stray: true,
    });
  }
  return puffs;
}
