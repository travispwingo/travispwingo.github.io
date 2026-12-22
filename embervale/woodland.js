import * as T from './lib/three.module.min.js';
import { random, roadDistance } from './realm.js';
import { surface } from './paint.js';
import { prop } from './models.js';
import { foliageSheet, sprite, spriteUV, side, compact } from './foliage.js';

const tau = 2 * Math.PI;
const golden = 2.39996;
// Negative paint indices carry their own light in the scenery material.
const luminous = -2;
// How far each layer of the woods is drawn, in metres. Trees swap to their light version at `near`.
export const reach = { near: 40, far: 168, cover: 50 };

/* Carved timber */

// Sweep rings of [x, y, z, radius, tone] into a limb. Extra rings near the ground may splay into root toes.
function limb(path, sides, toes) {
  const at = path.map(([x, y, z]) => new T.Vector3(x, y, z));
  const position = [],
    uv = [],
    tone = [],
    index = [];
  const along = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3(),
    p = new T.Vector3();
  const girth = Math.max(...path.map((ring) => ring[3])) * tau;
  // An even number of mirrored tiles closes around the trunk without a seam.
  const wraps = Math.max(1, Math.round(girth / 3.4)) * 2;
  let run = 0;
  path.forEach(([, , , radius, shade = 1], k) => {
    along.subVectors(at[Math.min(k + 1, at.length - 1)], at[Math.max(k - 1, 0)]).normalize();
    u.set(along.y, -along.x, 0);
    if (u.lengthSq() < 1e-4) u.set(1, 0, 0);
    u.normalize();
    v.crossVectors(along, u);
    if (k) run += at[k].distanceTo(at[k - 1]);
    for (let i = 0; i <= sides; i++) {
      const a = (i / sides) * tau,
        splay = toes ? toes(a, k) : 1;
      p.copy(at[k])
        .addScaledVector(u, Math.cos(a) * radius * splay)
        .addScaledVector(v, Math.sin(a) * radius * splay);
      position.push(p.x, p.y, p.z);
      uv.push((i / sides) * wraps, run / 2.1);
      tone.push(shade * (splay > 1 ? 0.8 + 0.2 * splay : 1));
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
  const n = g.attributes.normal;
  for (let k = 0; k < path.length; k++) {
    const a = k * (sides + 1),
      b = a + sides;
    p.fromBufferAttribute(n, a).add(u.fromBufferAttribute(n, b)).normalize();
    for (const i of [a, b]) n.setXYZ(i, p.x, p.y, p.z);
  }
  return g;
}
const add = (p, geometry, tint, tile = surface.bark) => p(geometry, tint, 0, 0, 0, 1, 1, 1, 0, 0, 0, tile);

// A bent path from one point to another. `rise` lifts the middle like a shouldered bough.
function bend(from, to, r0, r1, rise, steps, rand, tone = [0.8, 1.05]) {
  const jog = [(rand() - 0.5) * 0.5, (rand() - 0.5) * 0.5];
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps,
      arch = Math.sin(t * Math.PI);
    return [
      from[0] + (to[0] - from[0]) * t + jog[0] * arch,
      from[1] + (to[1] - from[1]) * t + rise * arch,
      from[2] + (to[2] - from[2]) * t + jog[1] * arch,
      r0 + (r1 - r0) * t ** 0.8,
      tone[0] + (tone[1] - tone[0]) * t,
    ];
  });
}

// The wandering line of a trunk: a function from 0 at the ground to 1 at the fork, giving [x, y, z, radius].
function spine(rand, { height, girth, lean = 0.4, twist = 0.35, taper = 0.52 }) {
  const turn = rand() * tau,
    phase = rand() * tau;
  return (t) => {
    const wander = Math.sin(t * 4.4 + phase) * twist * t;
    return [
      Math.cos(turn) * (lean * t * t + wander) + 0.1 * Math.sin(phase + 7 * t) * t,
      -0.35 + t * (height + 0.35),
      Math.sin(turn) * (lean * t * t - wander),
      girth * (1 - (1 - taper) * t ** 0.7) * (1 + 0.5 * Math.exp(-t * 15)),
    ];
  };
}
// Trunk with flared, grasping roots. Returns the point where the boughs divide.
function trunk(p, rand, shape, far) {
  const { girth, tint, roots = 6 } = shape,
    along = spine(rand, shape);
  const rows = far ? [0, 0.16, 0.55, 1] : [0, 0.05, 0.13, 0.24, 0.42, 0.62, 0.82, 1];
  const path = rows.map((t) => [...along(t), 0.62 + 0.5 * Math.min(1, t * 1.7)]);
  const splay = (a, k) =>
    1 + 0.3 * Math.exp(-rows[k] * 11) * Math.cos(a * roots) + 0.07 * Math.sin(a * 3 + k);
  add(p, limb(path, far ? 6 : 11, far ? undefined : splay), tint);
  for (let i = 0; i < roots; i += far ? 2 : 1) {
    const a = (i * tau) / roots + (rand() - 0.5) * 0.5,
      out = girth * (2.2 + rand() * 1.5),
      curl = (rand() - 0.5) * 0.9;
    const root = [
      [0.35, girth * 1.35, 0.46],
      [0.95, girth * 0.72, 0.42],
      [1.5, girth * 0.3, 0.33],
      [out / girth, -0.24, 0.13],
    ];
    const at = far ? [root[0], root[3]] : root;
    const ring = at.map(([d, y, r], k) => {
      const b = a + curl * (k / at.length) ** 2;
      return [Math.cos(b) * d * girth, y, Math.sin(b) * d * girth, r * girth, 0.95 - k * 0.12];
    });
    add(p, limb(ring, far ? 3 : 5), tint);
  }
  return path.at(-1);
}

/* Leaf cards */

const vec = (x, y, z) => new T.Vector3(x, y, z);
const up = vec(0, 1, 0);
// Collects alpha-cut quads. Normals point out of the clump they belong to, never out of the card itself, so
// hundreds of flat sprays shade together as one soft volume. Every corner also knows the middle of its card,
// so a card that comes too close to the lens can shrink away whole.
class Spray {
  constructor() {
    this.data = { position: [], normal: [], color: [], uv: [], flex: [], pivot: [] };
    this.index = [];
    this.count = 0;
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
    const q = vec(),
      n = vec(),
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
        flex.push(sway[0] + (sway[1] - sway[0]) * t, glow, dye);
        pivot.push(middle.x, middle.y, middle.z);
      }
    for (let j = 0; j < steps; j++) {
      const a = this.count + j * 2;
      this.index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
    this.count += (steps + 1) * 2;
  }
  mesh() {
    const g = new T.BufferGeometry();
    for (const [key, list] of Object.entries(this.data))
      g.setAttribute(key, new T.Float32BufferAttribute(list, key === 'uv' ? 2 : 3));
    g.setIndex(this.index);
    return new T.Mesh(g);
  }
}
const sprays = new Map();
// Like prop(), but for cards. Instances share one buffer per key.
function spray(key, draw) {
  if (!sprays.has(key)) {
    const s = new Spray();
    draw(s);
    sprays.set(key, s.mesh());
  }
  return sprays.get(key);
}

const cool = new T.Color(0.17, 0.33, 0.44),
  open = new T.Color(0.78, 0.84, 0.72),
  gold = new T.Color(1.6, 1.24, 0.74);
// Three clear values: undersides in blue-green shade, a calm middle, and a golden rim where the crown
// catches the sun.
function sunlit(level, tint, out = new T.Color()) {
  return out
    .copy(cool)
    .lerp(open, T.MathUtils.smoothstep(level, 0.2, 0.62))
    .lerp(gold, T.MathUtils.smoothstep(level, 0.68, 1))
    .multiply(tint);
}

// One rounded clump of leaves. `top` and `base` bound the whole crown, which grades its light.
// Sprays of a second leaf may be mixed in, for trees that are only starting to turn.
function puff(s, rand, { x, y, z, r, cut, tint, base, top, glow, blend, count = 22 }, far) {
  const middle = vec(x, y, z),
    heart = vec(0, (base + top) / 2, 0),
    n = far ? 9 : count;
  const dir = vec(),
    right = vec(),
    rise = vec(),
    foot = vec(),
    away = vec();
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
    return sunlit(light, hue);
  };
  for (let i = 0; i < n; i++) {
    const h = 1 - (2 * (i + 0.5)) / n,
      a = i * golden + rand() * 0.5,
      flat = Math.sqrt(1 - h * h);
    dir.set(Math.cos(a) * flat, h, Math.sin(a) * flat);
    // Tip the cards at odd angles, so no view ever finds the whole clump edge-on.
    away.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.9);
    const face = dir.clone().add(away).normalize();
    right.crossVectors(Math.abs(face.y) > 0.95 ? vec(1, 0, 0) : up, face).normalize();
    rise.crossVectors(face, right);
    const roll = (rand() - 0.5) * 1.5,
      size = r * (far ? 1.95 : 1.36) * (0.8 + rand() * 0.45);
    const u = right.clone().multiplyScalar(Math.cos(roll)).addScaledVector(rise, Math.sin(roll));
    const v = rise.clone().multiplyScalar(Math.cos(roll)).addScaledVector(right, -Math.sin(roll));
    foot
      .copy(middle)
      .addScaledVector(dir, r * (far ? 0.4 : 0.56) * (0.8 + rand() * 0.35))
      .addScaledVector(v, -size / 2);
    s.card(
      foot,
      u.multiplyScalar(size),
      v.multiplyScalar(size),
      blend && rand() < blend[1] ? blend[0] : cut,
      {
        normal,
        shade,
        glow,
        sway: [0.6, 1],
        flip: i % 2,
      },
    );
  }
}

// Whorls of drooping boughs stacked into a storybook fir. Each bough is one slender branch with two
// shorter ones forking from it, so even a tree beside the camera is made of small sprigs.
function fir(s, rand, { height, base, width, cuts, tint, tiers = 15 }, far) {
  const rows = far ? Math.ceil(tiers * 0.75) : tiers;
  for (let k = 0; k < rows; k++) {
    const t = k / (rows - 1),
      y = base + (height - base) * t ** 0.92,
      span = width * (1 - t) ** 0.82 + 0.42;
    const count = Math.max(4, Math.round((far ? 7 : 10) * (1 - t * 0.5)));
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count + k * 1.1 + rand() * 0.3,
        length = span * (0.84 + rand() * 0.32),
        hue = tint.clone().multiplyScalar(0.74 + rand() * 0.44);
      const branch = (turn, from, share, wide) => {
        const b = a + turn,
          out = vec(Math.cos(b), 0, Math.sin(b)),
          size = length * share;
        const foot = vec(Math.cos(a) * from, y + from * (0.1 + t * 0.7) - 0.4 * from * (from / length), 0);
        foot.z = Math.sin(a) * from;
        const right = vec(-out.z, (rand() - 0.5) * 0.7, out.x).normalize().multiplyScalar(wide);
        const rise = out.clone().multiplyScalar(size);
        rise.y = size * (0.1 + t * 0.9);
        s.card(foot, right, rise, cuts[(i + k + (turn > 0)) % 2], {
          steps: far || share < 0.8 ? 1 : 3,
          sag: size * (0.6 - t * 0.2),
          sway: [0.05 + from * 0.1, 0.55],
          normal: (n, q, v) => n.set(out.x * 0.75, 0.55 + 0.3 * v, out.z * 0.75).normalize(),
          shade: (q, n, v) => sunlit(0.02 + 0.5 * v * share + 0.5 * from * 0.2 + 0.4 * t, hue),
        });
      };
      branch(0, 0.04, 1, length * (far ? 1.15 : 0.62) + 0.2);
      if (far || length < 0.8) continue;
      for (const side of [-1, 1])
        branch(side * (0.62 + rand() * 0.24), length * (0.2 + rand() * 0.14), 0.62, length * 0.42 + 0.12);
    }
  }
  // A last upright spire closes the tip.
  for (const a of [0, Math.PI / 2])
    s.card(
      vec(0, height - 0.5, 0),
      vec(Math.cos(a) * 0.8, 0, Math.sin(a) * 0.8),
      vec(0, 1.7, 0),
      cuts[0],
      {
        sway: [0.2, 0.6],
        normal: (n) => n.set(0, 1, 0.2).normalize(),
        shade: () => sunlit(0.85, tint),
      },
    );
}

// Curtains of strands falling around the crown.
function curtain(s, rand, { x, y, z, r, length, cut, tint, count, glow }, far) {
  const n = far ? count : Math.ceil(count * 1.7);
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n + rand() * 0.6,
      d = r * (0.5 + rand() * 0.42),
      w = r * (far ? 0.95 : 0.62) * (0.8 + rand() * 0.4),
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
      shade: (q, m, t) => sunlit(0.3 + 0.62 * t, hue),
    });
  }
}

// Ivy climbs a trunk in narrow cards that keep to its bends.
function creeper(s, rand, along, girth) {
  const start = rand() * tau;
  for (let i = 0; i < 7; i++) {
    const a = start + i * 0.86,
      out = vec(Math.cos(a), 0, Math.sin(a)),
      top = 0.3 + rand() * 0.36;
    const [, height] = along(top);
    s.card(vec(0, 0, 0), vec(-out.z, 0, out.x).multiplyScalar(girth * 0.98), vec(0, height, 0), sprite.ivy, {
      steps: 4,
      flip: i % 2,
      sway: [0, 0.04],
      follow(q, t) {
        const [x, , z, r] = along(t * top + 0.04);
        q.x += x + out.x * r * 1.06;
        q.z += z + out.z * r * 1.06;
      },
      normal: (n) => n.set(out.x, 0.35, out.z).normalize(),
      shade: (q, n, t) => sunlit(0.2 + 0.36 * t, white),
    });
  }
}

/* Species */

const white = new T.Color(1, 1, 1);
// Dark leafy masses fill the middle of each clump, so the sky never shows through its heart.
const heart = new T.IcosahedronGeometry(0.54, 0);

// Spread clumps on the tips of a few boughs, with a fuller dome of them above.
function dome(rand, { low, top, spread, clump, rings = [6, 5, 3] }) {
  const puffs = [];
  rings.forEach((count, k) => {
    const t = k / Math.max(1, rings.length - 1);
    for (let i = 0; i < count; i++) {
      const a = (i * tau) / count + k * 0.7 + (rand() - 0.5) * 0.5,
        d = spread * (1 - t * 0.72) * (0.86 + rand() * 0.3);
      const y = low + (top - low) * (0.12 + t * 0.66) + (rand() - 0.5) * 0.9;
      puffs.push({
        x: Math.cos(a) * d,
        y,
        z: Math.sin(a) * d,
        r: clump * (0.86 + rand() * 0.34) * (1 - t * 0.12),
      });
    }
  });
  puffs.push({ x: 0, y: top - clump * 0.7, z: 0, r: clump * 1.12 });
  return puffs;
}

function broadleaf(options) {
  const {
    bark,
    girth = 0.72,
    fork = 3.4,
    cut,
    accent,
    spread,
    lean,
    roots,
    twist,
    tint = white,
    core = 0x12332e,
  } = options;
  return (rand) => {
    const puffs = dome(rand, options);
    const base = Math.min(...puffs.map((b) => b.y - b.r)),
      top = Math.max(...puffs.map((b) => b.y + b.r));
    const seed = rand() * 1e6;
    return {
      timber(p, far) {
        const roll = random(seed);
        const [tx, ty, tz, tr] = trunk(p, roll, { height: fork, girth, tint: bark, lean, roots, twist }, far);
        puffs.forEach(({ x, y, z, r }, i) => {
          if (i < 7 && (!far || i % 2 === 0))
            add(
              p,
              limb(
                bend([tx, ty - 0.25, tz], [x, y - r * 0.3, z], tr * 0.74, 0.07, 0.35, far ? 2 : 4, roll),
                far ? 3 : 5,
              ),
              bark,
            );
          const deep = r * (far ? 0.7 : 0.86);
          p(heart, core, x, y - r * 0.05, z, deep, deep * 0.86, deep, 0, i, 0, surface.leaves);
        });
      },
      leaves(s, far) {
        const roll = random(seed + 9);
        // Colour turns from one side of the crown, so accents drift through it instead of dotting it.
        for (const site of puffs) {
          const share = accent ? accent[1] * (0.5 + site.x / (2 * spread)) : 0;
          const blend = accent && [sprite[accent[0]], share];
          puff(s, roll, { ...site, base, top, cut: sprite[cut], tint, blend, glow: options.glow }, far);
        }
        if (options.ivy && !far)
          creeper(s, roll, spine(random(seed), { height: fork, girth, lean, twist }), girth);
        if (options.fringe)
          for (const site of puffs.slice(0, options.rings?.[0] ?? 6))
            curtain(s, roll, { ...site, base, top, tint, ...options.fringe }, far);
      },
    };
  };
}

function conifer({
  height,
  base,
  width,
  cut,
  bark = 0x4a3028,
  tint = white,
  girth = 0.42,
  tiers,
  core = 0x0c2a30,
}) {
  return (rand) => {
    const seed = rand() * 1e6;
    return {
      timber(p, far) {
        const roll = random(seed);
        trunk(
          p,
          roll,
          { height: height * 0.86, girth, tint: bark, lean: 0, roots: 5, twist: 0.06, taper: 0.12 },
          far,
        );
        const rows = far ? 3 : 5;
        for (let i = 0; i < rows; i++) {
          const t = i / rows,
            w = width * (far ? 0.95 : 0.7) * (1 - t) ** 0.82;
          p(
            cone,
            core,
            0,
            base + (height - base) * (t + 0.08),
            0,
            w,
            (height - base) * (0.62 / rows + 0.1),
            w,
            0,
            i,
            0,
            surface.leaves,
          );
        }
      },
      leaves(s, far) {
        const cuts = [sprite[cut], sprite[cut + 'B']];
        fir(s, random(seed + 5), { height, base, width, cuts, tint, tiers }, far);
      },
    };
  };
}
const cone = new T.ConeGeometry(0.5, 1, 7, 1, true);

// Burnt giants with clawing bare boughs. Fire still breathes in the cracks of the bark, painted by coat().
function snag({ height, girth, boughs, bark = 0x4c444c }) {
  return (rand) => {
    const seed = rand() * 1e6;
    const tips = Array.from({ length: boughs }, (_, i) => {
      const a = i * golden + rand(),
        d = 1.5 + rand() * 1.9,
        t = 0.52 + (0.46 * i) / boughs;
      return { from: t, to: [Math.cos(a) * d, height * t + 1.1 + rand() * 1.7, Math.sin(a) * d] };
    });
    return {
      timber(p, far) {
        const roll = random(seed);
        trunk(p, roll, { height, girth, tint: bark, lean: 0.8, roots: 7, twist: 0.5, taper: 0.2 }, far);
        for (const { from, to } of tips)
          add(
            p,
            limb(
              bend([0.1, height * from, 0], to, girth * 0.42, 0.045, 0.3, far ? 2 : 5, roll, [0.8, 0.7]),
              far ? 3 : 6,
            ),
            bark,
          );
      },
      leaves(s, far) {
        const roll = random(seed + 3);
        for (const { to } of tips)
          for (let i = 0; i < (far ? 2 : 4); i++) {
            const a = Math.atan2(to[2], to[0]) + (roll() - 0.5) * 1.6,
              size = 1.7 + roll() * 1.1;
            const foot = vec(to[0] * 0.72, to[1] - 0.55, to[2] * 0.72);
            const rise = vec(Math.cos(a), 0.9 + roll() * 0.6, Math.sin(a))
              .normalize()
              .multiplyScalar(size);
            const b = a + Math.PI / 2 + (i * Math.PI) / 3;
            s.card(foot, vec(Math.cos(b) * size, 0, Math.sin(b) * size), rise, sprite.twigs, {
              sway: [0, 0.3],
              normal: (n) => n.set(Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4).normalize(),
              shade: () => new T.Color(1.5, 1.36, 1.3),
            });
          }
        // A few leaves still smoulder on the highest boughs.
        const lit = 2;
        for (const { to } of tips.slice(-lit))
          puff(
            s,
            roll,
            {
              x: to[0],
              y: to[1],
              z: to[2],
              r: 0.72,
              cut: sprite.rust,
              tint: new T.Color(0.8, 0.52, 0.42),
              base: 0,
              top: height + 2,
              glow: 0.08,
            },
            true,
          );
      },
    };
  };
}

// Pillars of amethyst grow through the wood of the Reach.
function crystals(p, x, y, z, size, rand, count = 5) {
  for (let i = 0; i < count; i++) {
    const a = i * golden + rand(),
      d = i ? size * (0.2 + rand() * 0.24) : 0,
      h = size * (i ? 0.45 + rand() * 0.5 : 1.25);
    const tilt = i ? 0.35 + rand() * 0.3 : 0.06;
    p(
      shard,
      i % 3 === 0 ? 0x7a5ad8 : i % 3 === 1 ? 0x3a3ab0 : 0x2f9ab8,
      x + Math.cos(a) * d,
      y + h * 0.42,
      z + Math.sin(a) * d,
      h * 0.27,
      h,
      h * 0.27,
      Math.sin(a) * tilt,
      a,
      -Math.cos(a) * tilt,
      luminous,
    );
  }
}
const shard = new T.CylinderGeometry(0.32, 0.5, 0.7, 6, 1);
{
  // Cap the prism with a long point and give each facet its own value.
  const tip = new T.ConeGeometry(0.32, 0.42, 6, 1);
  tip.translate(0, 0.56, 0);
  const parts = [shard, tip].map((g) => g.toNonIndexed());
  const merged = {};
  for (const key of ['position', 'uv', 'normal'])
    merged[key] = parts.flatMap((g) => Array.from(g.attributes[key].array));
  shard.setIndex(null);
  for (const key of Object.keys(merged))
    shard.setAttribute(key, new T.Float32BufferAttribute(merged[key], key === 'uv' ? 2 : 3));
  const tone = [],
    { position } = shard.attributes;
  for (let i = 0; i < position.count; i += 3) {
    const m = [0, 1, 2].reduce((sum, k) => sum + Math.atan2(position.getZ(i + k), position.getX(i + k)), 0);
    const facet = 0.12 + 0.3 * Math.abs(Math.sin(m));
    for (let k = 0; k < 3; k++) tone.push(facet + 0.3 * (position.getY(i + k) + 0.35));
  }
  shard.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
}

const mistMoss = { cut: sprite.moss, length: 2.4, count: 5 };
const species = [
  // Hearthvale: blue-green firs under great oaks, some already turning.
  [
    conifer({ height: 12.4, base: 2.2, width: 2.7, cut: 'spruce', tint: new T.Color(0.72, 0.9, 0.95) }),
    broadleaf({
      bark: 0x7a5038,
      low: 4.7,
      top: 10.4,
      spread: 3,
      clump: 1.9,
      girth: 0.86,
      fork: 4.2,
      cut: 'oak',
      accent: ['rust', 0.12],
      ivy: true,
    }),
    broadleaf({
      bark: 0x6d4630,
      low: 4.3,
      top: 9,
      spread: 2.6,
      fork: 3.9,
      clump: 1.75,
      girth: 0.7,
      lean: 1,
      cut: 'oak',
      accent: ['rust', 0.85],
    }),
  ],
  // Amberwood: slim gold birches between blazing maples.
  [
    broadleaf({
      bark: 0xe6dccb,
      low: 5,
      top: 11,
      spread: 1.8,
      clump: 1.45,
      girth: 0.36,
      fork: 5,
      roots: 4,
      rings: [5, 5, 4],
      cut: 'birch',
      tint: new T.Color(1.12, 1.1, 1),
      core: 0x4a3a20,
    }),
    broadleaf({
      bark: 0x6a4434,
      low: 4.8,
      top: 10.4,
      spread: 3,
      fork: 4.2,
      clump: 1.95,
      girth: 0.84,
      cut: 'maple',
      accent: ['rust', 0.8],
      core: 0x3a1a1c,
    }),
    broadleaf({
      bark: 0x5c3a30,
      low: 4.5,
      top: 8.8,
      spread: 2.7,
      fork: 4,
      clump: 1.7,
      girth: 0.72,
      lean: 1.2,
      twist: 0.6,
      cut: 'rust',
      accent: ['maple', 0.7],
      tint: new T.Color(1, 0.94, 0.86),
      ivy: true,
      core: 0x2e1c1e,
    }),
  ],
  // Mistfen: weeping willows, and drowned oaks bearded with moss.
  [
    broadleaf({
      bark: 0x96805f,
      low: 5,
      top: 9,
      spread: 2.7,
      clump: 1.7,
      girth: 0.92,
      roots: 8,
      cut: 'oak',
      tint: new T.Color(0.92, 1.04, 0.86),
      fringe: { cut: sprite.willow, length: 4, count: 7 },
      core: 0x0d3a38,
    }),
    broadleaf({
      bark: 0x8a7458,
      low: 5.6,
      top: 9.8,
      spread: 2.1,
      clump: 1.45,
      girth: 0.68,
      lean: 1.1,
      cut: 'birch',
      tint: new T.Color(0.62, 0.98, 1.02),
      fringe: { cut: sprite.willow, length: 4.5, count: 6 },
      core: 0x0d3a38,
    }),
    broadleaf({
      bark: 0x7d705e,
      low: 4.6,
      top: 8.2,
      spread: 3.2,
      clump: 1.5,
      girth: 1.02,
      roots: 8,
      twist: 0.7,
      rings: [6, 4],
      cut: 'oak',
      ivy: true,
      tint: new T.Color(0.62, 0.86, 0.94),
      fringe: { ...mistMoss, tint: new T.Color(0.62, 0.95, 0.9) },
      core: 0x0c3034,
    }),
  ],
  // The Ash March: nothing green survives.
  [
    snag({ height: 7.6, girth: 0.72, boughs: 7 }),
    snag({ height: 5.4, girth: 0.95, boughs: 6 }),
    snag({ height: 8.8, girth: 0.5, boughs: 8 }),
  ],
  // Violet Reach: luminous crowns, and wisteria hung with lights.
  [
    broadleaf({
      bark: 0x5b4a78,
      low: 4.7,
      top: 10.4,
      fork: 4.1,
      spread: 2.9,
      clump: 1.85,
      girth: 0.74,
      twist: 0.7,
      cut: 'violet',
      tint: new T.Color(0.84, 0.76, 1.3),
      glow: 0.08,
      core: 0x1a1a44,
    }),
    broadleaf({
      bark: 0x4a3c6c,
      low: 5,
      top: 8.8,
      spread: 2.8,
      clump: 1.55,
      girth: 0.8,
      lean: 1.1,
      rings: [6, 4],
      cut: 'violet',
      tint: new T.Color(0.5, 0.84, 1.08),
      glow: 0.07,
      fringe: { cut: sprite.wisteria, length: 3.4, count: 7, tint: new T.Color(1.15, 0.92, 1.1), glow: 0.1 },
      core: 0x14243f,
    }),
    broadleaf({
      bark: 0x51466e,
      low: 4.2,
      top: 8,
      fork: 3.8,
      spread: 2.2,
      clump: 1.4,
      girth: 0.6,
      lean: 1.3,
      twist: 0.9,
      rings: [5, 3],
      cut: 'birch',
      // Gold leaf under a blue dye turns to silvered teal.
      tint: new T.Color(0.36, 0.86, 2.1),
      glow: 0.08,
      core: 0x103440,
    }),
  ],
  // Frostcrown: pines bowed under snow.
  [
    conifer({ height: 12.4, base: 1.5, width: 3.1, cut: 'snowbough', core: 0x10283a }),
    conifer({ height: 9.4, base: 1.1, width: 3, cut: 'snowbough', core: 0x10283a, tiers: 11 }),
    conifer({
      height: 13.6,
      base: 2.6,
      width: 2.5,
      cut: 'spruce',
      core: 0x0c2432,
      tint: new T.Color(0.62, 0.86, 1.1),
    }),
  ],
];
// Each trunk keeps a little local dressing: glowcaps in the fen, crystals in the Reach, moss on old roots.
function dressing(p, zone, n, rand) {
  if (zone.id === 2 && n !== 1)
    for (let i = 0; i < 5; i++) {
      const a = rand() * tau;
      mushroom(
        p,
        Math.cos(a) * (1.5 + rand() * 0.5),
        -0.05,
        Math.sin(a) * (1.5 + rand() * 0.5),
        0.22 + rand() * 0.34,
        true,
      );
    }
  if (zone.id === 4) {
    const a = rand() * tau;
    crystals(p, Math.cos(a) * 1.5, -0.1, Math.sin(a) * 1.5, 1 + rand() * 0.7, rand);
    if (n !== 1) crystals(p, Math.cos(a + 2.4) * 1.35, -0.1, Math.sin(a + 2.4) * 1.35, 0.6, rand, 4);
  }
}
export function grove(zone, n) {
  const plan = species[zone.id][n](random(199 + zone.id * 91 + n * 17));
  const timber = (far) =>
    prop('grove' + [zone.id, n, far].join(), (p) => {
      plan.timber(p, far);
      if (!far) dressing(p, zone, n, random(77 + zone.id * 5 + n));
    });
  const leaves = (far) => spray('leaves' + [zone.id, n, far].join(), (s) => plan.leaves(s, far));
  return { near: timber(false), far: timber(true), cards: leaves(false), fringe: leaves(true) };
}

/* Stone and woodland floor */

// Slice a boulder with random planes. The cuts leave broad, chiselled facets like the painted cliffs.
function boulder(detail, seed, cuts) {
  const g = new T.IcosahedronGeometry(0.5, detail),
    v = g.attributes.position,
    rand = random(seed);
  const planes = Array.from({ length: cuts }, (_, i) => {
    const h = 1 - (2 * (i + 0.5)) / cuts,
      a = i * golden + rand(),
      f = Math.sqrt(1 - h * h);
    return [Math.cos(a) * f, h + (rand() - 0.5) * 0.3, Math.sin(a) * f, 0.36 + rand() * 0.13];
  });
  const d = vec();
  for (let i = 0; i < v.count; i++) {
    d.fromBufferAttribute(v, i).normalize();
    let r = 0.56;
    for (const [x, y, z, h] of planes) {
      const facing = d.x * x + d.y * y + d.z * z;
      if (facing > 0.1) r = Math.min(r, h / facing);
    }
    v.setXYZ(i, d.x * r, d.y * r, d.z * r);
  }
  g.computeVertexNormals();
  const n = g.attributes.normal,
    uv = g.attributes.uv,
    tone = [];
  // Lean every facet towards its neighbours, so the arrises look worn instead of folded from paper.
  const shared = new Map(),
    key = (i) => [v.getX(i), v.getY(i), v.getZ(i)].map((q) => q.toFixed(3)).join();
  for (let i = 0; i < v.count; i++) {
    const k = key(i);
    if (!shared.has(k)) shared.set(k, vec());
    shared.get(k).add(d.fromBufferAttribute(n, i));
  }
  const worn = Array.from({ length: v.count }, (_, i) =>
    vec()
      .fromBufferAttribute(n, i)
      .multiplyScalar(0.4)
      .add(shared.get(key(i)).clone().normalize())
      .normalize(),
  );
  for (let i = 0; i < v.count; i++) {
    // Project the paint along the widest axis of every facet.
    const [x, y, z] = [v.getX(i), v.getY(i), v.getZ(i)],
      [a, b, c] = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs);
    if (b > a && b > c) uv.setXY(i, x * 0.9 + 0.5, z * 0.9 + 0.5);
    else if (a > c) uv.setXY(i, z * 0.9 + 0.5, y * 0.9 + 0.5);
    else uv.setXY(i, x * 0.9 + 0.5, y * 0.9 + 0.5);
    tone.push(0.56 + 0.74 * (y + 0.5) + 0.12 * worn[i].x);
  }
  worn.forEach((q, i) => n.setXYZ(i, q.x, q.y, q.z));
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  return g;
}
const crag = boulder(2, 8, 15),
  shelf = boulder(1, 31, 11);
export const rock = prop('weathered-rock', (p) => {
  p(crag, 0x9a9498, 0, 0.4, 0, 2, 1.55, 1.55, 0.12, 0.14, -0.13, surface.rock);
  p(shelf, 0x8d8a92, 0.86, 0.16, 0.5, 1.1, 0.78, 0.92, 0.2, 2.45, 0.1, surface.rock);
  p(shelf, 0xa39a96, -0.72, 0.1, -0.66, 0.86, 0.6, 0.9, 0.3, 1, 0.3, surface.rock);
});

const cap = new T.SphereGeometry(0.5, 9, 4, 0, tau, 0, Math.PI * 0.56);
cap.setAttribute(
  'tone',
  new T.Float32BufferAttribute(
    Array.from(
      { length: cap.attributes.position.count },
      (_, i) => 0.55 + 1.1 * Math.max(0, cap.attributes.position.getY(i)),
    ),
    1,
  ),
);
const stalk = new T.CylinderGeometry(0.34, 0.5, 1, 6, 1, true);
function mushroom(p, x, y, z, h, glowing, red) {
  const tile = glowing ? luminous : -1;
  p(stalk, glowing ? 0x24505a : 0xe9d9bd, x, y + h * 0.42, z, h * 0.26, h * 0.9, h * 0.26, 0, x, 0.08, -1);
  p(
    cap,
    glowing ? 0x0b6d78 : red ? 0xc8322c : 0xc98a4e,
    x,
    y + h * 0.8,
    z,
    h,
    h * 0.78,
    h,
    0.1,
    0,
    -0.08,
    tile,
  );
  for (let i = 0; i < 5; i++) {
    const a = i * golden,
      d = h * 0.3 * (0.4 + (i % 3) * 0.28),
      top = Math.sqrt(Math.max(0, 0.25 - (d / h) ** 2)) * h * 0.76;
    const dot = glowing ? 0x3fc4b2 : 0xfff1d6;
    const at = [x + Math.cos(a) * d, y + h * 0.79 + top, z + Math.sin(a) * d];
    p(heart, dot, ...at, h * 0.13, h * 0.06, h * 0.13, 0, 0, 0, tile);
  }
}

// Low plants lean out of a shared root and take their light from the sky above the meadow.
function sprig(
  s,
  x,
  z,
  w,
  h,
  cut,
  tint,
  rand,
  { cards = 2, lean = 0.3, splay = 0, glow = 0, sink = 0.08, dye = 0 } = {},
) {
  const turn = rand() * tau;
  for (let i = 0; i < cards; i++) {
    // Splayed cards open like a bouquet, so a steep camera sees petals instead of a star of edges.
    const a = turn + (i * (splay ? tau : Math.PI)) / cards,
      tip = splay + (rand() - 0.5) * lean;
    const hue = tint.clone().multiplyScalar(0.86 + rand() * 0.28);
    s.card(
      vec(x, -sink * h, z),
      vec(Math.cos(a) * w, 0, Math.sin(a) * w),
      vec(-Math.sin(a) * tip * h, h, Math.cos(a) * tip * h),
      cut,
      {
        glow,
        dye,
        sway: [0, h],
        flip: rand() < 0.5,
        normal: (n, q, t) => n.set((q.x - x) * 0.5, 1, (q.z - z) * 0.5).normalize(),
        shade: (q, n, t) => hue.clone().multiplyScalar(0.62 + 0.5 * t),
      },
    );
  }
}
function frondRing(s, x, z, size, count, rand) {
  for (let i = 0; i < count; i++) {
    const a = i * golden + rand() * 0.5,
      length = size * (0.8 + rand() * 0.35);
    const out = vec(Math.cos(a), 0, Math.sin(a));
    s.card(
      vec(x, -0.03, z),
      vec(-out.z, 0, out.x).multiplyScalar(length * 0.62),
      out
        .clone()
        .multiplyScalar(length * 0.82)
        .setY(length * 0.95),
      sprite.fern,
      {
        steps: 3,
        sag: length * 0.72,
        sway: [0, 0.5 * size],
        dye: 0.5,
        normal: (n) => n.set(out.x * 0.35, 1, out.z * 0.35).normalize(),
        shade: (q, n, t) => new T.Color().setScalar(1 + 0.9 * t),
      },
    );
  }
}
function scatterLeaves(s, x, z, size, tint, rand) {
  const a = rand() * tau;
  s.card(
    vec(x - Math.cos(a) * size * 0.5, 0.045 + rand() * 0.02, z - Math.sin(a) * size * 0.5),
    vec(-Math.sin(a) * size, 0, Math.cos(a) * size),
    vec(Math.cos(a) * size, 0, Math.sin(a) * size),
    sprite.litter,
    { sway: [0, 0], normal: (n) => n.set(0, 1, 0), shade: () => tint },
  );
}

// Three pigments for the open ground of every zone: sunlit meadow, cool hollow, and a drier accent. Soil and
// turf mix them with the same function, so tufts always grow out of ground of their own colour.
const dyes = [
  [0xa6cc58, 0x5c9c5e, 0xccc060],
  [0x949c50, 0x5c7e58, 0xb08c46],
  [0x80b488, 0x4e9088, 0xb2bc6e],
  [0x9a8a64, 0x5c5a66, 0xc4b084],
  [0x9a94d2, 0x6498bc, 0xc0a0dc],
  [0xc4d8e4, 0x9abccc, 0xd8dcd8],
].map((tones) => tones.map((c) => new T.Color(c)));
export function groundDye(zone, x, z, out) {
  const [field, hollow, dry] = dyes[zone.id];
  const sweep = 0.5 + 0.5 * Math.sin(x * 0.071 + 1.3 * Math.sin(z * 0.043)) * Math.cos(z * 0.063),
    drift = 0.5 + 0.5 * Math.sin(x * 0.21 + 2.1 * Math.sin(z * 0.13)) * Math.sin(z * 0.19 - x * 0.06);
  return out
    .copy(field)
    .lerp(hollow, 0.85 * T.MathUtils.smoothstep(1 - sweep + 0.3 * (drift - 0.5), 0.35, 0.85))
    .lerp(dry, 0.8 * T.MathUtils.smoothstep(drift + 0.3 * (sweep - 0.5), 0.62, 0.95));
}
// Ferns are painted green. Each zone turns them towards its own late season.
export const fernDye = [
  [1, 1, 1],
  [2.1, 1.05, 0.7],
  [0.8, 1.05, 1.15],
  [1.7, 0.95, 0.8],
  [0.9, 0.95, 2],
  [1.1, 1.15, 1.7],
].map((c) => new T.Color(...c));
// Two pairs of flowers for each zone: one for open meadow, one for the shade among the ferns.
const blossom = [
  ['bell', 'daisy', 'poppy', 'bell'],
  ['daisy', 'berries', 'poppy', 'berries'],
  ['bell', 'clover', 'lily', 'bell'],
  ['thorn', 'thorn', 'thorn', 'thorn'],
  ['bell', 'lily', 'crystal', 'daisy'],
  ['bell', 'lily', 'lily', 'bell'],
];
const petalTint = new T.Color(0.86, 0.82, 0.8);
const litterTint = [new T.Color(0.4, 0.34, 0.22), new T.Color(0.8, 0.66, 0.46)];
const litterCount = [1, 5, 0, 0, 0, 0];

// A clump of storybook turf. The same patch grows round the square and out across the hills. Kind 1 adds
// flowers and seeding grass, kind 2 ferns and the flowers that like shade.
export function meadow(zone, kind = 0) {
  const mesh = spray('patch' + zone.id + kind, (s) => {
    const rand = random(341 + zone.id * 7 + kind);
    // Snow and ash leave only a few tough clumps standing.
    const tufts = [19, 16, 19, 9, 17, 7][zone.id] - kind,
      tall = [1, 1.06, 1, 0.95, 1, 0.62][zone.id];
    for (let i = 0; i < tufts; i++) {
      const a = i * golden + rand(),
        d = Math.sqrt((i + 0.4) / tufts) * 1.85;
      // Clumps sink and shrink towards the rim, which feathers each patch into the soil.
      const h = (0.3 + rand() * 0.3) * tall * (1.12 - 0.34 * (d / 1.85) ** 2),
        seeded = rand() < [0.1, 0.3, 0.12, 0.5, 0.06, 0.2][zone.id];
      sprig(
        s,
        Math.cos(a) * d,
        Math.sin(a) * d,
        0.46 + h * 1.5,
        h,
        seeded ? sprite.tuftB : sprite.tuft,
        white,
        rand,
        { cards: i % 3 ? 2 : 3, splay: 0.3, dye: 1 },
      );
    }
    const spot = (r = 1.4) => [(rand() - 0.5) * 2 * r, (rand() - 0.5) * 2 * r];
    for (let i = 0; i < litterCount[zone.id]; i++)
      scatterLeaves(s, ...spot(), 0.9 + rand() * 0.4, litterTint[zone.id], rand);
    if (!kind) return;
    if (kind === 1) {
      for (let i = 0; i < 3; i++)
        sprig(s, ...spot(), 0.72, 0.86 + rand() * 0.3, sprite.sedge, white, rand, { lean: 0.4, dye: 1 });
      if (zone.id < 3)
        for (let i = 0; i < 2; i++) sprig(s, ...spot(), 0.6, 0.5, sprite.clover, petalTint, rand);
    } else if (zone.id !== 3 && zone.id !== 5)
      for (let i = 0; i < 2; i++) frondRing(s, ...spot(1.1), 0.6 + rand() * 0.25, 7, rand);
    for (let i = 0; i < (zone.id === 3 ? 2 : 4); i++) {
      const h = 0.38 + rand() * 0.24,
        flower = blossom[zone.id][(kind - 1) * 2 + (i % 2)];
      sprig(s, ...spot(1.2), h * 1.1, h, sprite[flower], petalTint, rand, {
        lean: 0.24,
        splay: 0.16,
        glow: { lily: 0.05, crystal: 0.12 }[flower],
      });
    }
  });
  mesh.userData.drape = true;
  return mesh;
}
export const fern = spray('fern', (s) => {
  const rand = random(12);
  frondRing(s, 0, 0, 0.8, 9, rand);
  frondRing(s, 0.45, 0.3, 0.5, 6, rand);
});
fern.userData.drape = true;

const shrubs = [
  { cuts: ['oak', 'oak', 'maple'], tint: white, sprig: 'berries' },
  { cuts: ['rust', 'maple', 'birch'], tint: white, sprig: 'berries' },
  { cuts: ['oak', 'birch', 'oak'], tint: new T.Color(0.42, 0.85, 0.72), sprig: 'lily' },
  { cuts: [], tint: white, sprig: 'thorn' },
  { cuts: ['violet', 'violet', 'violet'], tint: new T.Color(0.48, 0.84, 1.04), sprig: 'crystal' },
  { cuts: [], tint: white, sprig: 'berries' },
];
function shrub(zone) {
  const { cuts, tint, sprig: accent } = shrubs[zone.id];
  return spray('shrub' + zone.id, (s) => {
    const rand = random(51 + zone.id);
    cuts.forEach((cut, i) => {
      const a = i * 2.2;
      const site = {
        x: Math.cos(a) * 0.62 * i,
        y: 0.42 + 0.12 * i,
        z: Math.sin(a) * 0.5 * i,
        r: 0.78 - i * 0.1,
      };
      puff(s, rand, {
        ...site,
        cut: sprite[cut],
        tint,
        base: -0.3,
        top: 1.6,
        count: 16,
        glow: zone.id === 4 ? 0.05 : 0,
      });
    });
    if (zone.id === 5)
      fir(
        s,
        rand,
        {
          height: 1.9,
          base: 0.1,
          width: 1.05,
          cuts: [sprite.snowbough, sprite.snowboughB],
          tint,
          tiers: 6,
        },
        true,
      );
    else
      for (let i = 0; i < 4; i++) {
        const size = zone.id === 3 ? 1.15 : 0.75;
        sprig(s, rand() * 1.7 - 0.85, rand() * 1.7 - 0.85, size, size, sprite[accent], petalTint, rand, {
          cards: 3,
          glow: [0, 0, 0.05, 0, 0.1][zone.id],
        });
      }
  });
}
// Small finds for the forest floor: a fallen log and whatever has sprouted around it.
function curio(zone) {
  return prop('curio' + zone.id, (p) => {
    const rand = random(620 + zone.id);
    const bark = [0x7a5038, 0x8a5a3c, 0x56584a, 0x3a2c31, 0x5b4a78, 0x6a5044][zone.id];
    const log = Array.from({ length: 6 }, (_, i) => [
      i * 0.62 - 1.6,
      0.25 + 0.05 * Math.sin(i * 1.7),
      0.12 * Math.sin(i * 1.1),
      0.36 - i * 0.022,
    ]);
    add(p, limb(log, 9), bark);
    p('drum', 0xc79a63, -1.6, 0.25, 0, 0.7, 0.04, 0.7, 0, 0, Math.PI / 2, surface.wood);
    add(p, limb(bend([0.1, 0.4, 0], [0.5, 1, 0.5], 0.13, 0.04, 0.05, 3, rand), 5), bark);
    if (zone.id === 4) crystals(p, 0.7, 0, -0.7, 0.9, rand);
    else if (zone.id !== 3 && zone.id !== 5)
      for (let i = 0; i < 7; i++) {
        const h = 0.2 + rand() * 0.26;
        mushroom(
          p,
          rand() * 2.8 - 1.4,
          0,
          (i % 2 ? 0.55 : -0.55) + rand() * 0.3,
          h,
          zone.id === 2,
          i % 3 !== 0,
        );
      }
  });
}

// Carpet a zone with turf, thickets and curiosities. Everything draws from the decoration stream, so
// changing it never moves a tree, and the roads, square and pond stay clear.
export function carpet(zone, rand, height, place, { cover, foliage, clear, dye }) {
  const kinds = [0, 1, 2].map((n) => meadow(zone, n));
  const bush = shrub(zone),
    log = curio(zone);
  for (let j = 0; j < 7600; j++) {
    const a = rand() * 179 - 89.5,
      b = rand() * 179 - 89.5,
      roll = rand(),
      size = 0.78 + rand() * 0.42,
      yaw = rand() * tau;
    const x = zone.x + a,
      z = zone.z + b,
      verge = roadDistance(x, z, zone);
    if (Math.hypot(a, b) < 13.5 || Math.hypot(a - 25, b - 3) < 9.6 || verge < 3.5) continue;
    // Drifts of flowers and ferns gather together rather than peppering the whole hill.
    const drift = Math.sin(a * 0.093 + zone.id) + Math.cos(b * 0.081 - a * 0.031);
    const kind =
      roll < 0.05 + 0.13 * Math.max(0, drift) ? 1 : roll > 0.93 + 0.12 * Math.min(0, drift) ? 2 : 0;
    place(kinds[kind], x, z, size * Math.min(1, 0.45 + (verge - 3.5) * 0.3), yaw, height(x, z), {
      ...cover,
      tint: dye(x, z),
    });
    if (verge < 5 && roll < 0.2) place(rock, x, z, 0.1 + rand() * 0.3, yaw, undefined, { max: 72 });
    if (verge < 6 || !clear(x, z)) continue;
    if (j % 21 === 0)
      place(bush, x, z, 0.8 + rand() * 0.75, yaw, height(x, z) - 0.05, { max: 78, material: foliage });
    if (j % 190 === 0) place(log, x, z, 0.85 + rand() * 0.5, yaw, undefined, { max: 60 });
  }
}

/* Materials */

const softNormal = `
  vec3 normal=normalize(vNormal);
  vec3 nonPerturbedNormal=normal;
`;
// Coverage for the multisampled edge. Close up, the soft rim of a leaf spans many pixels and is tightened
// to about one. Far away the mip already holds the share of the pixel that is leaf, so it passes almost
// unchanged.
const keepLeaves = `
  vec4 leafPaint=texture2D(map,vMapUv);
  diffuseColor*=leafPaint;
  vec2 leafX=dFdx(vMapUv)*${side}.,leafY=dFdy(vMapUv)*${side}.;
  float footprint=sqrt(max(dot(leafX,leafX),dot(leafY,leafY)));
  // Cards seen along their own plane smear into streaks. Let them go.
  vec3 cardFace=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
  float facing=abs(dot(cardFace,normalize(vViewPosition)));
  float kept=smoothstep(.05,.24,facing);
  diffuseColor.a=clamp((leafPaint.a*kept-.5)/clamp(footprint*.9,.12,.8)+.5,0.,1.);
  if(diffuseColor.a<${compact ? '.5' : '.06'}) discard;
`;
function sprayMaterial(clock, vertex, shade, uniforms) {
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    map: foliageSheet(),
    // The cut is only for the shadow map. In the picture, coverage does the work.
    alphaTest: 0.42,
    alphaToCoverage: true,
    side: T.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { time: clock });
    shader.vertexShader =
      'uniform float time,sight; attribute vec3 flex,pivot; varying float ember;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      ember=flex.y;
      vec3 root=vec3(0.);
      #ifdef USE_INSTANCING
        root=instanceMatrix[3].xyz;
      #endif
      #ifdef USE_INSTANCING_COLOR
        // Turf drinks the colour of its soil. Petals only darken with it.
        float lit=min(1.,.35+1.9*dot(instanceColor,vec3(.33)));
        vColor.rgb=color*mix(vec3(lit),instanceColor,flex.z);
      #endif
      // A slow gust crosses the land while each leaf shivers on its own.
      float gust=sin(time*.9+root.x*.13+root.z*.09)+.5*sin(time*1.7+root.z*.21);
      float shiver=sin(time*2.6+dot(position,vec3(1.9,2.3,2.7))+root.x);
      ${vertex}
    `,
      );
    shader.fragmentShader =
      'varying float ember;\n' +
      shader.fragmentShader
        .replace('#include <map_fragment>', keepLeaves + shade)
        .replace('#include <alphatest_fragment>', '')
        .replace('#include <normal_fragment_begin>', softNormal)
        .replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*ember*2.2;
        #if NUM_DIR_LIGHTS > 0
          // Sun shining through the leaves towards the camera.
          float through=pow(max(0.,dot(normalize(vViewPosition),-directionalLights[0].direction)),2.);
          vec3 backlight=directionalLights[0].color*vec3(1.1,.95,.6);
          totalEmissiveRadiance+=diffuseColor.rgb*backlight*(.03+.34*through);
        #endif
      `,
        );
  };
  return material;
}
// Tree crowns. Sprays that would hide the hero, or press against the lens, fold up one by one.
export function leafMaterial(clock, sight) {
  return sprayMaterial(
    clock,
    `
      vec4 middle=vec4(pivot,1.);
      #ifdef USE_INSTANCING
        middle=instanceMatrix*middle;
      #endif
      middle=modelViewMatrix*middle;
      float nearHero=1.-smoothstep(sight,sight+.6,-middle.z);
      float centre=1.-smoothstep(3.2,3.9,length(middle.xy));
      float lens=1.-smoothstep(3.8,4.7,length(middle.xyz));
      transformed=mix(transformed,pivot,max(nearHero*centre,lens));
      transformed+=flex.x*vec3(.06*gust+.022*shiver,.016*shiver,.035*gust);
    `,
    // Leaves in the shade drift towards violet and teal, never towards brown.
    `
      float hush=1.-smoothstep(.12,.62,max(vColor.r,vColor.g));
      vec3 dusk=vColor*dot(leafPaint.rgb,vec3(.4,.5,.1))*vec3(1.,1.15,1.4);
      diffuseColor.rgb=mix(diffuseColor.rgb,dusk,hush*.35);
    `,
    { sight },
  );
}
// Turf, ferns and flowers. Plants sink into the ground at the limit of their range instead of popping, and
// bow out of the way of a camera that skims the meadow.
export function coverMaterial(clock) {
  return sprayMaterial(
    clock,
    `
      vec4 middle=vec4(pivot,1.);
      #ifdef USE_INSTANCING
        middle=instanceMatrix*middle;
      #endif
      float lens=1.-smoothstep(1.4,3.2,length((modelViewMatrix*middle).xyz));
      transformed=mix(transformed,vec3(pivot.x,0.,pivot.z),lens);
      float away=distance(cameraPosition,root);
      transformed*=1.-smoothstep(${(reach.cover * 0.66).toFixed(1)},${reach.cover.toFixed(1)},away);
      transformed.xz+=flex.x*vec2(.085*gust+.03*shiver,.05*gust);
    `,
    '',
    { sight: { value: 0 } },
  );
}
