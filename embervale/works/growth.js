// The trees, bushes and stones of the wild lands. Each is drawn once and planted many times. A tree has three
// parts: its wood and its leaves for him who stands beside it, and one light mesh of both with the same
// outline for all others. `sheet` tells which painted sheet its leaves come from: the first (foliage.js) or
// the herbal.
import * as T from '../lib/three.module.min.js';
import { random } from '../realm.js';
import { surface } from '../paint.js';
import { prop } from '../models.js';
import { crag } from '../crags.js';
import { sprite } from '../foliage.js';
import { bough, boughs, golden, limb, spine, tau, trunk, vec } from '../timber.js';
import { creeper, curtain, dome, fir, puff, shaded, spray, stage, sunlit, white } from '../leafcraft.js';
import { toadstool } from '../stones.js';
import { cut } from './herbal.js';

const { lerp } = T.MathUtils;
export const hue = (r, g, b) => new T.Color(r, g, b);
export const wood = (p, geometry, tint) => p(geometry, tint, 0, 0, 0, 1, 1, 1, 0, 0, 0, surface.bark);
// From afar a trunk is a painted strip, and near by it is carved wood. Both paintings are redder than the
// trees and differ in light, so the strips are brought to the colour that the wood has beside them: measured
// on every kind, in the same light.
const strips = (r, g, b) => (bark) => {
  const c = new T.Color(bark);
  return c.setRGB(r * c.r ** 0.53, g * c.g ** 0.65, b * c.b ** 0.95);
};
export const farBark = strips(1.65, 4.6, 21);
function farTrunk(s, along, bark, strip, sides = 6) {
  const tint = strip === cut.bark ? herbBark(bark) : farBark(bark);
  // An old trunk is furrowed deep, and its furrows are dark.
  if (along(0)[3] > 1.2) tint.multiplyScalar(0.72);
  const [x, y, z, r] = along(1),
    rings = [0, 0.1, 0.4, 0.75, 1].map((t) => {
      const [x, y, z, r] = along(t);
      return [x, t ? y : -0.6, z, r * (1 + 0.75 * (1 - t) ** 7), 0.62 + 0.4 * t];
    });
  s.stem([...rings, [x, y + r * 1.4, z, 0.02, 1.1]], sides, strip, tint);
}
const herbBark = strips(1.95, 5.2, 20);
const farBoughs = (s, [x, y, z, r], targets, bark, strip) => {
  const tint = strip === cut.bark ? herbBark(bark) : farBark(bark);
  for (const [a, b, c] of targets) {
    const elbow = [(x + a) / 2, y + (b - y) * 0.45, (z + c) / 2, r * 0.4, 0.8];
    s.stem([[x, y - 0.3, z, r * 0.6, 0.8], elbow, [a, b, c, r * 0.14, 0.8]], 3, strip, tint);
  }
};
// Four meshes from one plan: `timber(p, few)` builds the wood, once with all its sides and once with fewer
// for some steps further off; `leaves(s)` hangs the crown, near or far.
const all = (sides) => sides,
  half = (sides) => Math.max(4, Math.round(sides * 0.46)),
  // A bough for some steps further off has the same bends, with every second one left out.
  bends = (path, few) => (few === half ? path.filter((_, i) => i % 2 === 0) : path);
export function tree(key, sheet, plan) {
  return {
    sheet,
    *build() {
      const timber = prop('wild-' + key, (p) => plan.timber(p, all));
      yield;
      const plain = prop('wild-plain-' + key, (p) => plan.timber(p, half));
      yield;
      const near = spray('wild-near-' + key, plan.leaves, stage.near);
      yield;
      return { timber, plain, near, far: spray('wild-far-' + key, plan.leaves, stage.far) };
    },
  };
}

// Oaks, birches, willows: a trunk that divides into boughs, and a heap of leaf clumps on their ends.
export function crowned(key, seed, plan) {
  const { bark, low, top, spread, clump, rings = [6, 5, 3], strays, girth, fork, leaf, accent, tint = white,
    under } = plan,
    shape = { ...plan, height: fork, tint: bark },
    puffs = plan.puffs ?? dome(random(seed + 1), { low, top, spread, clump, rings, strays }),
    targets = puffs.filter((q, i) => i < rings[0] || q.stray).map((q) =>
      [q.x * 0.86, q.y - q.r * 0.3, q.z * 0.86]),
    strip = plan.sheet === 'herbal' ? cut.bark : sprite.bark;
  return tree(key, plan.sheet ?? 'first', {
    timber(p, few) {
      const end = trunk(p, random(seed), { ...shape, sides: few(shape.sides ?? 20) });
      boughs(p, random(seed + 2),
        { fork: end, targets, limbs: plan.limbs ?? 4, tint: bark, sides: few(girth > 1.2 ? 9 : 7) });
    },
    leaves(s) {
      const roll = random(seed + 3),
        along = spine(random(seed), shape),
        far = s.stage === stage.far,
        base = low - clump * 1.1;
      for (const q of puffs)
        puff(s, roll, {
          ...q, cut: leaf, tint, under, base, top,
          count: Math.round((q.stray ? 12 : 22) * (plan.lush ?? 1)),
          blend: accent,
        });
      if (plan.fringe)
        for (const q of puffs) if (!q.stray)
          curtain(s, roll, { ...plan.fringe, x: q.x, y: q.y, z: q.z, r: q.r, tint: plan.fringe.tint ?? tint,
          under });
      if (far) {
        farTrunk(s, along, bark, strip);
        farBoughs(s, along(1), targets.slice(0, 5), bark, strip);
      } else if (plan.ivy) creeper(s, roll, along, girth, plan.ivy);
    },
  });
}

// Firs, spruces and larches.
function spired(key, seed, plan) {
  const { height, base, girth = 0.4, bark = 0x5d4133, leaf = sprite.spruce } = plan,
    shape = { height: height * 0.97, girth, lean: 0.16, twist: 0.1, taper: 0.12, roots: 5, flare: 0.8,
      reach: 2.6, sides: 15, tint: bark };
  return tree(key, 'first', {
    timber: (p, few) => trunk(p, random(seed), { ...shape, sides: few(shape.sides) }),
    leaves(s) {
      if (s.stage === stage.far) farTrunk(s, spine(random(seed), shape), bark, sprite.bark);
      fir(s, random(seed + 5), { ...plan, base, cut: leaf, tint: plan.tint ?? white });
    },
  });
}

// ——— Pines ———
// A flat cloud of needles: painted sprays that lie like shingles, dark below and bright on their upper side.
function cloud(s, rand, { x, y, z, r, tint = white, base, top, count = 13, thick = 0.5 }) {
  const far = s.stage === stage.far,
    n = far ? Math.ceil(count * 0.5) : count,
    own = tint.clone().multiplyScalar(0.86 + rand() * 0.26),
    turn = rand() * tau;
  for (let i = 0; i < n; i++) {
    const a = turn + i * golden,
      d = r * 0.62 * Math.sqrt((i + 0.3) / n),
      size = r * (far ? 1.55 : 1.16) * (0.82 + rand() * 0.4),
      out = vec(Math.cos(a), 0, Math.sin(a)),
      // The rim hangs a little, the middle stands up.
      lie = lerp(0.95, 0.42, d / (r * 0.62)) + (rand() - 0.5) * 0.3,
      rise = out.clone().multiplyScalar(Math.cos(lie)).setY(Math.sin(lie)).multiplyScalar(size * 0.92),
      side = vec(-out.z, (rand() - 0.5) * 0.3, out.x).normalize().multiplyScalar(size * 1.08),
      foot = vec(x + out.x * d - rise.x * 0.42,
        y - thick * r * 0.34 + thick * r * 0.5 * (1 - d / r) - rise.y * 0.3, z + out.z * d - rise.z * 0.42);
    s.card(foot, side, rise, cut.pine, {
      sway: [0.1, 0.5],
      flip: i % 2,
      normal: (m, q) => m.set((q.x - x) / r, 0.75 + (q.y - y) / r, (q.z - z) / r).normalize(),
      shade: (q, m, t) => sunlit(0.14 + 0.26 * ((q.y - base) / (top - base)) + 0.32 *
        ((q.y - y) / (thick * r) + 0.5) + 0.16 * t, own, needleShade),
    });
  }
}
const needleShade = hue(0.34, 0.44, 0.52);
// Grey lichen that hangs from the underside of an old bough.
function beards(s, rand, [x, y, z], r, count, long) {
  for (let i = 0; i < count; i++) {
    const a = i * golden + rand(),
      d = r * (0.2 + 0.7 * rand()),
      h = long * (0.6 + rand() * 0.7),
      w = 0.2 + rand() * 0.24,
      b = rand() * tau;
    s.card(vec(x + Math.cos(a) * d, y - h, z + Math.sin(a) * d), vec(Math.cos(b) * w, 0, Math.sin(b) * w),
      vec(0, h, 0), cut.beard, {
      sway: [1.3, 0],
      normal: (m) => m.set(Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5).normalize(),
      shade: (q, m, t) => hue(0.56, 0.68, 0.46).multiplyScalar(0.62 + 0.34 * t),
    });
  }
}
// `tiers` lists the clouds of a pine: [share of its height, distance from the trunk, turn, radius].
function pine(key, seed, plan) {
  const { height, girth, bark, tiers, tint, old, moss = 0, splintered } = plan,
    shape = {
      height: height * (splintered ? 0.93 : 0.985), girth, lean: plan.lean ?? 0.6, twist: plan.twist ?? 0.35,
        taper: splintered ? 0.42 : 0.2,
      roots: old ? 8 : 5, flare: old ? 1.3 : 0.85, reach: old ? 3.6 : 2.8, flutes: old ? 0.2 : 0.06,
        sides: old ? 28 : 14, tint: bark,
    },
    along = spine(random(seed), shape),
    heads = tiers.map(([t, d, turn, r]) => {
      const [x, y, z] = along(Math.min(1, (t * height) / shape.height));
      return { x: x + Math.cos(turn) * d, y: t * height + d * 0.1, z: z + Math.sin(turn) * d, r,
        from: Math.max(0.2, t - 0.02 - d * 0.018), d };
    }),
    base = tiers.reduce((m, t) => Math.min(m, t[0]), 1) * height - 1.5;
  const armOf = (q, rand, steps) => {
    const [x, y, z, r] = along(Math.min(0.99, (q.from * height) / shape.height));
    return bough([[x, y, z], [lerp(x, q.x, 0.4), y - 0.05 * q.d, lerp(z, q.z, 0.4)],
      [lerp(x, q.x, 0.8), lerp(y, q.y, 0.55), lerp(z, q.z, 0.8)], [q.x, q.y - 0.1 * q.r, q.z]],
      Math.min(r * 0.62, 0.05 + q.d * 0.075), 0.035, steps, rand, [0.72, 0.9]);
  };
  // Dead stubs below the living crown, where the light no longer reaches.
  const stubs = Array.from({ length: plan.stubs ?? 6 },
    (_, i) => ({ t: 0.3 + 0.045 * i + (old ? 0 : 0.03), a: i * golden + seed,
    d: 0.7 + ((i * 7) % 5) * 0.3 }));
  return tree(key, 'herbal', {
    timber(p, few) {
      const [x, y, z, r] = trunk(p, random(seed), { ...shape, sides: few(shape.sides), closed: !splintered }),
        rand = random(seed + 2);
      if (splintered) {
        // Lightning took the top. Torn wood stands round a hollow heart, higher on one side.
        for (let i = 0; i < 9; i++) {
          const a = (i * tau) / 9 + 0.2,
            h = r * (0.8 + 2.6 * (0.5 + 0.5 * Math.cos(a - 1)) ** 2 + rand() * 0.7),
            at = (k, rise, thick, light) =>
              [x + Math.cos(a) * r * k, y + rise, z + Math.sin(a) * r * k, thick, light];
          wood(p, limb([at(0.8, -0.5, r * 0.36, 0.8), at(0.82, h * 0.4, r * 0.27, 1),
            at(0.92, h, 0.015, 1.2)], 5), 0xb08a68);
        }
        p('ball', 0x1c1218, x, y - r * 0.2, z, r * 1.7, r * 0.5, r * 1.7);
      }
      for (const q of heads) if (q.d > 0.4)
        wood(p, limb(bends(armOf(q, rand, 6), few), few(old ? 7 : 5)), bark);
      for (const { t, a, d } of stubs) {
        const [sx, sy, sz, sr] = along(t),
          long = d * (old ? 2.1 : 1);
        wood(p, limb(bends([[sx, sy, sz, sr * 0.3, 0.7],
          [sx + Math.cos(a) * (sr + long * 0.5), sy + 0.02, sz + Math.sin(a) * (sr + long * 0.5), sr * 0.17,
          0.8], [sx + Math.cos(a + 0.2) * (sr + long), sy + long * 0.3, sz + Math.sin(a + 0.2) * (sr + long),
          0.015, 0.95]], few), 4), bark);
      }
    },
    leaves(s) {
      const rand = random(seed + 3),
        far = s.stage === stage.far;
      for (const q of heads) {
        cloud(s, rand, { ...q, tint, base, top: height + 1, count: old ? 17 : 13 });
        // A second, smaller cloud rides on the first, so that no tier is a plate.
        cloud(s, rand, { x: q.x * 0.9 + (rand() - 0.5) * q.r * 0.8, y: q.y + q.r * 0.3,
          z: q.z * 0.9 + (rand() - 0.5) * q.r * 0.8, r: q.r * 0.62, tint, base, top: height + 1, count: 8 });
        if (moss) beards(s, rand, [q.x, q.y - q.r * 0.06, q.z], q.r * 0.8, far ? 2 : Math.round(moss * 7),
          old ? 2.1 : 1.3);
      }
      if (moss && !far)
        for (const { t, a, d } of stubs) {
          const [x, y, z] = along(t);
          beards(s, rand, [x + Math.cos(a) * d * 0.7, y + 0.06, z + Math.sin(a) * d * 0.7], 0.16, 2, 0.8);
        }
      if (far) {
        farTrunk(s, along, bark, cut.bark, old ? 8 : 5);
        for (const q of heads) if (q.d > 0.9) {
          const path = armOf(q, random(seed + 2), 2);
          s.stem(path, 3, cut.bark, herbBark(bark));
        }
      }
    },
  });
}

// ——— Bushes ———
// Painted heaps of leaves cross in the middle and lean out at the sides, so a bush is ragged from every side.
function bush(key, seed,
  { sheet = 'herbal', leaf, wide, high, tint = white, light = 0.16, around = 6, low }) {
  return {
    sheet,
    *build() {
      const leaves = spray('wild-' + key, (s) => {
        const rand = random(seed);
        const heap = (x, z, w, h, turn, tip, dark) => {
          const own = tint.clone().multiplyScalar(0.86 + rand() * 0.28);
          s.card(vec(x, -0.08 * h, z), vec(-Math.sin(turn) * w, 0, Math.cos(turn) * w),
            vec(Math.cos(turn) * tip * h, h, Math.sin(turn) * tip * h), leaf, {
            flip: rand() < 0.5,
            sway: [0, 0.5],
            normal: (n, q) => n.set((q.x * 1.4) / wide, 0.5 + (0.6 * q.y) / high,
              (q.z * 1.4) / wide).normalize(),
            shade: (q, n, t) => sunlit(dark + 0.54 * t, own, shaded),
          });
        };
        // No ball: one crown stands aside of the middle, a lower one leans on it, and the skirt runs out to one
        // side. As each bush is turned another way, no two of them have the same outline.
        for (let i = 0; i < 3; i++) heap(-0.14 * wide, 0, wide * 0.86, high, (i * Math.PI) / 3 + rand() * 0.3, 0, light);
        for (let i = 0; i < 2; i++) heap(0.36 * wide, 0.12 * wide, wide * 0.7, high * 0.66, i * 1.5 + rand() * 0.4, 0, light);
        for (let i = 0; i < around; i++) {
          const a = (i * tau) / around + rand() * 0.5,
            d = wide * (0.24 + rand() * 0.2),
            k = 0.36 + rand() * 0.42;
          heap(Math.cos(a) * d * 1.45 + 0.08 * wide, Math.sin(a) * d * 0.85, wide * k, high * k, a, low ? 0.6 : 0.36, light + 0.06);
        }
      }, stage.always);
      return { leaves };
    },
  };
}
// Three metres of field hedge: two leafy sides that lean together, ribs between them and a loose top.
const hedge = {
  sheet: 'herbal',
  *build() {
    const leaves = spray('wild-hedge', (s) => {
      const rand = random(77);
      const card = (x, z, w, h, turn, tip, dark, art = cut.hedge, lift = -0.12) =>
        s.card(vec(x, lift, z), vec(Math.cos(turn) * w, 0, Math.sin(turn) * w),
          vec(-Math.sin(turn) * tip * h, h, Math.cos(turn) * tip * h), art, {
          flip: rand() < 0.5,
          sway: [0, 0.25],
          normal: (n, q) => n.set(0, 0.45 + 0.4 * q.y, q.z * 1.5).normalize(),
          shade: (q, n, t) => sunlit(dark + 0.6 * t, white.clone().multiplyScalar(0.86 + rand() * 0.24),
            shaded),
        });
      for (const side of [-1, 1])
        for (let i = 0; i < 3; i++)
          card(-1.05 + i * 1.05 + (rand() - 0.5) * 0.3, side * (0.5 + rand() * 0.1), 1.7, 1.62 + rand() * 0.3,
          0.1 * (rand() - 0.5), -side * 0.16, 0.12);
      for (let i = 0; i < 4; i++)
        card(-1.2 + i * 0.8, 0, 1.45, 1.75 + rand() * 0.35, Math.PI / 2 + (rand() - 0.5) * 0.7, 0, 0.14);
      for (let i = 0; i < 4; i++)
        card(-1.1 + i * 0.75 + rand() * 0.2, (rand() - 0.5) * 0.4, 1.25, 1, rand() * 0.8 - 0.4,
        0.5 * (i % 2 ? 1 : -1), 0.5, i % 2 ? cut.hawthorn : cut.hedge, 0.9);
    }, stage.always);
    return { leaves };
  },
};

// ——— Wallfriend Ivy ———
// It grows on whatever stands still. Mats of leaves are laid flat on the faces of a shape, thick at its foot
// and thinner as it climbs, and single strands hang where the shape ends. `faces` are [x, y, z, nx, ny, nz].
export function wallfriend(s, seed, faces, size = 1) {
  const rand = random(seed);
  for (const [x, y, z, nx, ny, nz] of faces) {
    const out = vec(nx, ny, nz).normalize(),
      up = Math.abs(out.y) > 0.9 ? vec(1, 0, 0) : vec(0, 1, 0),
      right = vec(0, 0, 0).crossVectors(up, out).normalize(),
      rise = vec(0, 0, 0).crossVectors(out, right),
      roll = (rand() - 0.5) * 1.1,
      k = size * (0.86 + rand() * 0.5),
      own = white.clone().multiplyScalar(0.84 + rand() * 0.3),
      u = right.clone().multiplyScalar(Math.cos(roll) * k).addScaledVector(rise, Math.sin(roll) * k),
      v = rise.clone().multiplyScalar(Math.cos(roll) * k).addScaledVector(right, -Math.sin(roll) * k),
      foot = vec(x, y, z).addScaledVector(out, 0.05 + rand() * 0.04).addScaledVector(v, -0.5);
    s.card(foot, u, v, cut.ivy, {
      flip: rand() < 0.5,
      sway: [0.01, 0.04],
      normal: (n) => n.copy(out).setY(out.y + 0.35).normalize(),
      shade: (q, n) => sunlit(0.3 + 0.4 * (n.y * 0.5 + 0.5) + rand() * 0.1, own),
    });
    if (rand() < 0.3 && out.y < 0.75) {
      const w = 0.5 * k,
        h = 0.9 * k;
      s.card(foot.clone().addScaledVector(out, 0.1).setY(y - h * 0.7), right.clone().multiplyScalar(w),
        vec(out.x * 0.1, h, out.z * 0.1), cut.trail, {
        sway: [0.5, 0],
        normal: (n) => n.copy(out).setY(0.5).normalize(),
        shade: (q, n, t) => sunlit(0.34 + 0.3 * t, own),
      });
    }
  }
}
// Points on one side of a built mesh, as faces for the ivy: as evenly spread as its corners allow.
export function facesOf(mesh, seed, { side = 0, apart = 0.7, reach = 0.35, high = 1 }) {
  const p = mesh.geometry.attributes.position,
    n = mesh.geometry.attributes.normal,
    rand = random(seed),
    order = Array.from({ length: p.count }, (_, i) => [rand(), i]).sort((a, b) => a[0] - b[0]),
    out = [];
  mesh.geometry.computeBoundingBox();
  const top = mesh.geometry.boundingBox.max.y;
  for (const [, i] of order) {
    const [x, y, z, a, b, c] = [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)],
      face = a * Math.cos(side) + c * Math.sin(side),
      climb = y / top;
    if (y < 0.05 || b < -0.3 || climb > high * (0.55 + 0.45 * face) ||
      face < reach * (0.4 + climb) - (b > 0.7 ? 0.4 : 0)) continue;
    if (out.every((q) => (q[0] - x) ** 2 + (q[1] - y) ** 2 + (q[2] - z) ** 2 > apart * apart))
      out.push([x, y, z, a, b, c]);
  }
  return out;
}
const ivied = (kind, seed, options, size) => ({
  sheet: 'herbal',
  *build() {
    const { mesh } = crag(kind);
    yield;
    return { leaves: spray('wild-ivy-' + kind, (s) => wallfriend(s, seed, facesOf(mesh, seed, options), size),
      stage.always) };
  },
});
const stone = (kind) => ({
  *build() {
    return { solid: crag(kind).mesh };
  },
});

// ——— Dead wood ———
const log = {
  *build() {
    return {
      solid: prop('wild-log', (p) => {
        const rand = random(620),
          bark = 0x7a5038;
        wood(p, limb(Array.from({ length: 7 },
          (_, i) => [i * 0.56 - 1.7, 0.25 + 0.05 * Math.sin(i * 1.7), 0.14 * Math.sin(i * 0.9),
          0.38 - i * 0.026, 0.8 + 0.05 * i]), 11), bark);
        p('drum', 0xc79a63, -1.7, 0.25, 0, 0.74, 0.04, 0.74, 0, 0, Math.PI / 2, surface.wood);
        wood(p, limb(bough([[0.1, 0.3, 0], [0.2, 0.8, 0.2], [0.5, 0.9, 0.4], [0.6, 1.3, 0.8]], 0.14, 0.03, 5,
          rand), 6), bark);
        for (let i = 0; i < 6; i++)
          toadstool(p, rand() * 2.6 - 1.4, 0, (i % 2 ? 0.5 : -0.5) + rand() * 0.2, 0.16 + rand() * 0.2,
          i % 3 !== 0);
      }),
    };
  },
};
const stump = {
  *build() {
    return {
      solid: prop('wild-stump', (p) => {
        const rand = random(91),
          bark = 0x6e4a36;
        trunk(p, random(90), { height: 0.95, girth: 0.56, taper: 0.86, lean: 0.05, twist: 0.02, roots: 6,
          flare: 1.1, reach: 2.6, sides: 18, tint: bark, closed: false });
        p('drum', 0xd0a068, 0, 0.86, 0, 0.98, 0.08, 0.98, 0.06, 0, 0.05, surface.wood);
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05,
            h = 0.3 + rand() * 0.5;
          wood(p, limb([[Math.cos(a) * 0.44, 0.7, Math.sin(a) * 0.44, 0.13, 0.9],
            [Math.cos(a) * 0.46, 0.9 + h, Math.sin(a) * 0.46, 0.015, 1.15]], 4), 0xb98a5c);
        }
        for (let i = 0; i < 4; i++)
          toadstool(p, 0.7 * Math.cos(i * 1.7), 0, 0.7 * Math.sin(i * 1.7), 0.2 + rand() * 0.2, i % 2);
      }),
    };
  },
};
function snag(key, seed) {
  const bark = 0x8c7a70,
    shape = { height: 8.6, girth: 0.52, lean: 0.9, roots: 6, twist: 0.5, taper: 0.5, reach: 3.4, flutes: 0.2,
      sides: 14, tint: bark },
    along = spine(random(seed), shape),
    claws = Array.from({ length: 6 }, (_, i) => {
      const [x, y, z, r] = along(0.42 + 0.09 * i),
        a = i * golden + seed,
        d = 2.5 - i * 0.26;
      return bough([[x, y, z], [x + Math.cos(a) * d * 0.5, y - 0.1, z + Math.sin(a) * d * 0.5],
        [x + Math.cos(a + 0.3) * d, y + 0.3, z + Math.sin(a + 0.3) * d],
        [x + Math.cos(a) * d * 1.05, y + d * 0.55, z + Math.sin(a) * d * 1.05]], r * 0.6, 0.03, 6,
        random(seed + i), [0.86, 0.72]);
    });
  return tree(key, 'herbal', {
    timber(p, few) {
      const [x, y, z, r] = trunk(p, random(seed), { ...shape, sides: few(shape.sides), closed: false });
      for (let i = 0; i < 8; i++) {
        const a = (i * tau) / 8,
          h = r * (0.9 + 2.4 * (0.5 + 0.5 * Math.cos(a - 1)) ** 2);
        wood(p, limb([[x + Math.cos(a) * r * 0.8, y - 0.5, z + Math.sin(a) * r * 0.8, r * 0.36, 0.8],
          [x + Math.cos(a) * r * 0.9, y + h, z + Math.sin(a) * r * 0.9, 0.015, 1.15]], 4), 0xb49a80);
      }
      for (const path of claws) wood(p, limb(path, few(5)), bark);
    },
    leaves(s) {
      const rand = random(seed + 3);
      if (s.stage === stage.far) {
        farTrunk(s, along, bark, cut.bark, 5);
        for (const claw of claws) s.stem([0, 3, 6].map((k) => claw[k]), 3, cut.bark, herbBark(bark));
      }
      for (const path of claws) beards(s, rand, path[5], 0.5, s.stage === stage.far ? 1 : 3, 1.2);
    },
  });
}

// ——— The list ———
// Hawthorn that has stood in the west wind all its life: the whole crown streams away from it.
const blown = (() => {
  const rand = random(412),
    out = [];
  for (let i = 0; i < 17; i++) {
    const t = (i % 9) / 8,
      a = i * golden;
    out.push({
      x: 0.2 + 3.9 * t + 0.4 * Math.cos(a),
      y: 2.75 + 1.7 * Math.sin(t * 2.1 + 0.3) + (i > 8 ? 0.75 - 0.5 * t : 0) + (rand() - 0.5) * 0.4,
      z: Math.sin(a) * (1.45 - 0.75 * t),
      r: (1.24 - 0.5 * t) * (0.88 + rand() * 0.28),
      stray: i > 12,
    });
  }
  return out;
})();
const leafy = { russet: hue(0.62, 0.46, 0.4), birch: hue(0.5, 0.52, 0.28) };
const oakBark = 0x7a5038;
const pineBark = 0xa4603c;
export const growth = {
  oak: crowned('oak', 501,
    { bark: oakBark, low: 5.2, top: 11, spread: 3.4, clump: 2.05, girth: 0.78, fork: 4.3, leaf: sprite.oak,
    accent: [sprite.rust, 0.05], ivy: 0.36, lean: 0.5 }),
  hedgeOak: crowned('hedgeOak', 517,
    { bark: 0x6d4a36, low: 4.4, top: 8.8, spread: 3.7, clump: 1.95, rings: [7, 5, 2], strays: 7, girth: 0.7,
    fork: 3.2, lean: 0.9, roots: 6, leaf: sprite.oak, accent: [sprite.rust, 0.12],
    tint: hue(1.12, 1.06, 0.8) }),
  elder: crowned('elder', 533, {
    bark: 0x74503a, low: 10.2, top: 21, spread: 7.2, clump: 3.5, rings: [8, 7, 4], strays: 9, limbs: 6,
      girth: 1.65, fork: 7.6, roots: 8, flare: 1.35, reach: 3.5, flutes: 0.24,
    sides: 30, taper: 0.62, twist: 0.7, leaf: sprite.oak, accent: [sprite.rust, 0.04], ivy: 0.5, lush: 1.35,
  }),
  birch: crowned('birch', 549,
    { bark: 0xe6dccb, low: 4.8, top: 11.6, spread: 1.7, clump: 1.4, rings: [4, 5, 4, 3], strays: 8,
    girth: 0.27, fork: 5.4, roots: 4, flare: 0.7, limbs: 3, leaf: sprite.oak, accent: [sprite.birch, 0.12],
    tint: hue(1.36, 1.3, 0.78), under: leafy.birch }),
  sapling: crowned('sapling', 563,
    { bark: 0x8a6a4c, low: 1.8, top: 4.8, spread: 0.72, clump: 0.86, rings: [3, 3, 2], strays: 4, girth: 0.12,
    fork: 2, roots: 4, flare: 0.6, limbs: 3, lean: 0.2, twist: 0.1, leaf: sprite.oak,
    tint: hue(1.3, 1.22, 0.76) }),
  willow: crowned('willow', 577, {
    bark: 0x8a7458, low: 5, top: 9, spread: 3.1, clump: 1.8, rings: [7, 4], strays: 3, girth: 0.86, fork: 3.7,
      roots: 7, flare: 1.3, lean: 1, leaf: sprite.oak, tint: hue(1.12, 1.24, 0.84), under: leafy.birch,
    fringe: { cut: sprite.willow, length: 4.3, count: 5 },
  }),
  hawthorn: crowned('hawthorn', 1953, {
    sheet: 'herbal', bark: 0x7c6454, low: 2.6, top: 5.4, spread: 2.4, clump: 1.1, rings: [6, 0], puffs: blown,
      girth: 0.4, fork: 2, lean: 0.85, twist: 0.12, roots: 6, flare: 1.2, flutes: 0.3, limbs: 5,
      leaf: cut.hawthorn, lush: 0.8,
  }),
  russet: crowned('russet', 593,
    { bark: 0x6d4630, low: 4.7, top: 9.4, spread: 2.9, clump: 1.9, rings: [6, 5, 2], strays: 8, girth: 0.6,
    fork: 3.5, lean: 0.9, leaf: sprite.maple, accent: [sprite.oak, 0.4], tint: hue(0.96, 1.1, 0.72),
    under: leafy.russet }),
  spruce: spired('spruce', 607, { height: 15, base: 1.6, width: 3.2, girth: 0.44, tint: hue(1.12, 1, 0.74) }),
  larch: spired('larch', 621,
    { height: 14, base: 2.4, width: 2.7, girth: 0.36, bark: 0x7a563e, tint: hue(4.6, 1.5, 0.5),
    under: hue(0.6, 0.34, 0.2), droop: 0.5 }),
  youngpine: spired('youngpine', 635,
    { height: 4.6, base: 0.3, width: 1.55, girth: 0.11, bark: 0x6c4a38, tint: hue(1.05, 1.06, 0.95),
    droop: 0.4 }),
  wolfpine: pine('wolfpine', 649, {
    height: 18, girth: 0.46, bark: pineBark, tint: hue(0.96, 1, 0.92), moss: 0.5, stubs: 7,
    tiers: [[0.5, 1.9, 0.4, 1.6], [0.57, 2.2, 2.7, 1.8], [0.64, 1.9, 4.7, 1.8], [0.7, 1.9, 1.4, 1.9],
      [0.77, 1.5, 3.7, 1.9], [0.83, 1.3, 5.7, 1.7], [0.9, 0.8, 1.9, 1.6], [0.985, 0.1, 0, 1.35]],
  }),
  bentpine: pine('bentpine', 663, {
    height: 10.6, girth: 0.48, bark: 0xa86a46, tint: hue(1.08, 1.06, 0.84), lean: 2.4, twist: 0.9, stubs: 4,
    tiers: [[0.6, 2.6, 3.6, 1.7], [0.74, 2.5, 1.2, 2], [0.82, 2.7, 5.1, 2.1], [0.9, 1.9, 2.7, 2.2],
      [0.97, 1.5, 0.2, 2.1], [1.02, 0.2, 0, 1.7]],
  }),
  elderpine: pine('elderpine', 677, {
    height: 24, girth: 1.32, bark: 0x9a5a3c, tint: hue(0.92, 0.98, 0.9), old: true, splintered: true, moss: 1,
      lean: 1.2, twist: 0.8, stubs: 8,
    tiers: [[0.4, 5, 0.5, 2.7], [0.47, 5.4, 2.8, 3], [0.55, 5, 4.7, 3.1], [0.62, 4.6, 1.6, 3.1],
      [0.7, 4.4, 3.8, 3], [0.77, 3.6, 5.9, 2.9], [0.84, 3, 2.2, 2.7], [0.9, 2, 4.4, 2.3]],
  }),
  snag: snag('snag', 691),
  hazel: bush('hazel', 701,
    { sheet: 'first', leaf: sprite.bush, wide: 2.3, high: 1.5, tint: hue(0.56, 0.86, 0.5) }),
  thicket: bush('thicket', 713,
    { sheet: 'first', leaf: sprite.thicket, wide: 2, high: 2.05, tint: hue(0.68, 0.86, 0.44) }),
  bramble: bush('bramble', 727, { leaf: cut.bramble, wide: 2.3, high: 1.25, around: 7, low: true }),
  juniper: bush('juniper', 739, { leaf: cut.juniper, wide: 1.8, high: 1.6 }),
  hedge,
  tor: stone('tor'),
  ledge: stone('ledge'),
  boulder: stone('boulder'),
  fin: stone('fin'),
  pebbles: stone('pebbles'),
  ivyTor: ivied('tor', 811, { side: 0.6, apart: 0.62, high: 0.8 }, 1.15),
  ivyLedge: ivied('ledge', 823, { side: 1.2, apart: 0.6, high: 1 }, 1.05),
  ivyBoulder: ivied('boulder', 837, { side: 0.2, apart: 0.6, high: 0.9 }, 1),
  ivyFin: ivied('fin', 853, { side: 2, apart: 0.62, high: 0.62 }, 1.1),
  log,
  stump,
};
