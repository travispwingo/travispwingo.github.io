// Everything that grows below the knee, and the bushes: turf, ferns, flowers, fallen leaves and fallen logs.
import * as T from './lib/three.module.min.js';
import { random, roadDistance } from './realm.js';
import { surface } from './paint.js';
import { prop } from './models.js';
import { sprite } from './foliage.js';
import { bough, golden, limb, tau, vec } from './timber.js';
import { shaded, spray, sunlit, white } from './leafcraft.js';
import { shelter } from './trees.js';
import { crystals, glowcap, halo, rock, toadstool } from './stones.js';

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
  // `stray` cards of grass stand beside each other at any angle, so that a tuft is no star from above.
  { cards = 2, lean = 0.3, splay = 0, glow = 0, sink = 0.08, dye = 0, stray = 0 } = {},
) {
  const turn = rand() * tau;
  for (let i = 0; i < cards; i++) {
    // Splayed cards open like a bouquet, so a steep camera sees petals instead of a star of edges.
    const a = turn + (i * (splay ? tau : Math.PI)) / cards + (rand() - 0.5) * stray * 4,
      tip = splay + (rand() - 0.5) * lean;
    const hue = tint.clone().multiplyScalar(0.86 + rand() * 0.28);
    s.card(
      vec(x + (rand() - 0.5) * stray * w, -sink * h, z + (rand() - 0.5) * stray * w),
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
  [0xa8c858, 0x78a052, 0xccc060],
  [0xb4a452, 0x8a8c50, 0xcc9a4c],
  [0x80b488, 0x4e9088, 0xb2bc6e],
  [0x9a8a64, 0x5c5a66, 0xc4b084],
  [0xa98cc8, 0x5a9ea6, 0xdcb49c],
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
  [2.4, 0.95, 0.5],
  [0.8, 1.05, 1.15],
  [1.7, 0.95, 0.8],
  [0.9, 0.95, 2],
  [2.6, 2.7, 3.6],
].map((c) => new T.Color(...c));
// Flowers of the open meadow, of the second drift, and of the shade.
const blossom = [
  ['daisy', 'poppy', 'bell'],
  ['poppy', 'daisy', 'berries'],
  ['lily', 'bell', 'clover'],
  ['thorn', 'thorn', 'thorn'],
  ['bell', 'lily', 'crystal'],
  ['lily', 'bell', 'lily'],
];
const petalTint = new T.Color(0.92, 0.88, 0.86);
// The painted leaves are red and gold. Each land dyes what has fallen.
const litterTint = [
  [0.62, 0.62, 0.4],
  [1, 0.86, 0.62],
  [0.42, 0.72, 0.5],
  [0.46, 0.4, 0.42],
  [0.6, 1, 12],
  [0.5, 0.6, 0.8],
].map((c) => new T.Color(...c));
// How tall and how thick the grass of each land stands. Snow and ash leave only a few tough clumps.
const lawn = [
  { tall: 1, thick: 1, seeded: 0.1 },
  { tall: 1.05, thick: 0.9, seeded: 0.3 },
  { tall: 1.08, thick: 1, seeded: 0.12 },
  { tall: 0.95, thick: 0.42, seeded: 0.5 },
  { tall: 1, thick: 0.9, seeded: 0.06 },
  { tall: 0.9, thick: 0.2, seeded: 0.3 },
];

// A patch of ground some four metres across. The same patches grow round the square and out across the hills.
// 0 is plain meadow, 1 and 2 carry the flowers of the two drifts, 3 is ferns, 4 is what lies in the shade of
// trees.
export function meadow(zone, kind = 0) {
  const land = zone.id,
    { tall, thick, seeded } = lawn[land],
    shade = kind === 4,
    // Hoar frost makes the grass of the snowfields almost as pale as the snow. In the Reach the ground
    // decides whether grass is violet or teal.
    blade = { 4: new T.Color(1.05, 0.9, 1.6), 5: new T.Color(1.7, 1.75, 1.95) }[land] ?? white;
  const mesh = spray('patch' + land + kind, (s) => {
    const rand = random(341 + land * 7 + kind);
    const grow = (count, cut, low, high, wide, options) => {
      for (let i = 0; i < count; i++) {
        const a = i * golden + rand() * 0.8,
          d = Math.sqrt((i + 0.4) / count) * 1.9;
        // Clumps shrink towards the rim, which feathers each patch into the soil.
        const h = (low + (high - low) * rand() ** 1.6) * tall * (1.12 - 0.34 * (d / 1.9) ** 2);
        const own = typeof cut === 'function' ? cut() : cut;
        sprig(s, Math.cos(a) * d, Math.sin(a) * d, 0.42 + h * wide, h, sprite[own], blade, rand, {
          splay: 0.34,
          stray: 0.6,
          dye: 1,
          ...options,
        });
      }
    };
    // Three storeys: a soft lawn close to the ground, tufts above it, and single plumes that nod over both.
    grow(Math.round((shade ? 9 : 17) * thick), 'turf', 0.2, 0.32, 2.2, { cards: 2, splay: 0.5 });
    grow(
      Math.round((shade ? 4 : 11) * thick),
      () => (rand() < seeded ? 'tuftB' : 'tuft'),
      0.3,
      0.52,
      1.5,
      { cards: 3 },
    );
    grow(Math.round((shade ? 1 : 4) * thick), 'plume', 0.46, 0.72, 1.25, { cards: 3 });
    const spot = (r = 1.4) => {
      const a = rand() * tau,
        d = Math.sqrt(rand()) * r;
      return [Math.cos(a) * d, Math.sin(a) * d];
    };
    const flowers = (count, cut, low, high) => {
      for (let i = 0; i < count; i++) {
        const h = low + rand() * (high - low);
        sprig(s, ...spot(1.6), h * 1.08, h, sprite[cut], petalTint, rand, {
          cards: 2,
          lean: 0.24,
          splay: 0.2,
          glow: { lily: 0.04, crystal: 0.1 }[cut] ?? 0,
        });
      }
    };
    const green = land < 3 || land === 4;
    if (kind === 1 || kind === 2) {
      flowers(green ? 8 : 3, blossom[land][kind - 1], 0.34, 0.58);
      if (kind === 1) grow(2, 'sedge', 0.8, 1.05, 0.72, { cards: 2, splay: 0.12 });
      else if (green) flowers(2, 'clover', 0.4, 0.5);
      if (kind === 2 && (land === 0 || land === 4))
        sprig(s, ...spot(1.1), 0.24, 0.72 + rand() * 0.3, sprite.foxglove, petalTint, rand, { lean: 0.2 });
    }
    if (kind === 3 && green) {
      frondRing(s, ...spot(0.5), 0.86, 9, rand);
      for (let i = 0; i < 2; i++) frondRing(s, ...spot(1.5), 0.5 + rand() * 0.2, 7, rand);
      flowers(2, blossom[land][2], 0.36, 0.5);
    }
    if (shade) {
      for (let i = 0; i < 3 && land !== 5; i++)
        scatterLeaves(s, ...spot(1.2), 1.1 + rand() * 0.5, litterTint[land], rand);
      if (green) {
        for (let i = 0; i < 3; i++) flowers(1, 'dock', 0.4, 0.6);
        flowers(land === 2 || land === 4 ? 0 : 2, 'toadstool', 0.2, 0.34);
        frondRing(s, ...spot(1.3), 0.55, 7, rand);
      }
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

// Bushes. Painted heaps of leaves cross in the middle and lean out at the sides, so a bush is ragged from
// every direction and open at the foot. The first of each pair is low and broad, the second tall and loose.
const shrubs = [
  { tints: [[0.52, 0.86, 0.5], [0.64, 0.84, 0.44]], accent: 'berries' },
  { tints: [[1.6, 0.6, 0.42], [1.6, 0.94, 0.4]], accent: 'berries' },
  { tints: [[0.5, 0.84, 0.62], [0.56, 0.86, 0.5]], accent: 'lily' },
  { tints: [null, null], accent: 'thorn' },
  { tints: [[0.85, 0.46, 4.6], [1.3, 0.5, 4.2]], accent: 'crystal', glow: 0.03 },
  { tints: [[1.3, 1.6, 4], [1.2, 1.5, 4]], accent: 'berries' },
];
function shrub(zone, tall) {
  const { tints, accent, glow = 0 } = shrubs[zone.id],
    tint = tints[+tall] && new T.Color(...tints[+tall]);
  return spray('shrub' + zone.id + tall, (s) => {
    const rand = random(51 + zone.id * 2 + +tall);
    const heap = (x, z, w, h, turn, tip, light) => {
      const a = turn + (rand() - 0.5) * 0.4,
        hue = tint.clone().multiplyScalar(0.84 + rand() * 0.3);
      s.card(
        vec(x, -0.06, z),
        vec(-Math.sin(a) * w, 0, Math.cos(a) * w),
        vec(Math.cos(a) * tip * h, h, Math.sin(a) * tip * h),
        sprite[tall ? 'thicket' : 'bush'],
        {
          glow,
          flip: rand() < 0.5,
          sway: [0, 0.7],
          normal: (n, q) => n.set(q.x * 0.8, 0.5 + q.y * 0.5, q.z * 0.8).normalize(),
          shade: (q, n, t) => sunlit(light + 0.52 * t, hue, shaded),
        },
      );
    };
    if (tint) {
      const [w, h] = tall ? [1.9, 1.9] : [2.1, 1.3];
      for (let i = 0; i < 3; i++) heap(0, 0, w, h, (i * Math.PI) / 3, 0, 0.12);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + rand() * 0.4,
          d = 0.42 + rand() * 0.24,
          k = 0.56 + rand() * 0.26;
        heap(Math.cos(a) * d, Math.sin(a) * d, w * k, h * k, a, 0.34, 0.2);
      }
      // Some lie across the middle, so that a bush seen from above is no ring of edges.
      for (let i = 0; i < 4; i++) {
        const a = i * (Math.PI / 2) + 0.5;
        heap(-0.42 * Math.cos(a), -0.42 * Math.sin(a), w * 0.72, h * 0.6, a, w / h, 0.26);
      }
    }
    for (let i = 0; i < (tint ? 3 : 6); i++) {
      const size = tint ? 0.62 : 0.9 + rand() * 0.6,
        a = i * golden,
        d = tint ? 0.95 : 0.55;
      sprig(
        s,
        Math.cos(a) * d,
        Math.sin(a) * d,
        size,
        size,
        sprite[accent],
        petalTint,
        rand,
        { cards: 3, glow },
      );
    }
  });
}
// Small finds for the forest floor: a fallen log and whatever has sprouted around it.
function curio(zone) {
  return prop('curio' + zone.id, (p) => {
    const rand = random(620 + zone.id);
    const bark = [0x7a5038, 0x8a5a3c, 0x6e6a58, 0x50444a, 0x5b4a78, 0x7a665c][zone.id];
    const add = (geometry) => p(geometry, bark, 0, 0, 0, 1, 1, 1, 0, 0, 0, surface.bark);
    const log = Array.from({ length: 7 }, (_, i) => [
      i * 0.56 - 1.7,
      0.25 + 0.05 * Math.sin(i * 1.7),
      0.14 * Math.sin(i * 0.9),
      0.38 - i * 0.026,
      0.8 + 0.05 * i,
    ]);
    add(limb(log, 11));
    p('drum', 0xc79a63, -1.7, 0.25, 0, 0.74, 0.04, 0.74, 0, 0, Math.PI / 2, surface.wood);
    add(limb(
      bough([[0.1, 0.3, 0], [0.2, 0.8, 0.2], [0.5, 0.9, 0.4], [0.6, 1.3, 0.8]], 0.14, 0.03, 5, rand),
      6,
    ));
    add(limb(
      bough([[0.9, 0.3, 0], [1, 0.6, -0.3], [1.4, 0.6, -0.5], [1.7, 0.9, -0.6]], 0.1, 0.02, 4, rand),
      5,
    ));
    if (zone.id === 4) crystals(p, 0.7, -0.1, -0.7, 0.9, rand);
    else if (zone.id !== 3 && zone.id !== 5)
      for (let i = 0; i < 8; i++) {
        const at = [rand() * 2.8 - 1.4, 0, (i % 2 ? 0.55 : -0.55) + rand() * 0.3, 0.16 + rand() * 0.24];
        if (zone.id === 2) glowcap(p, ...at);
        else toadstool(p, ...at, i % 3 !== 0);
      }
  });
}
const bed = () =>
  prop('crystal-bed', (p) => {
    const rand = random(88);
    crystals(p, 0, -0.2, 0, 1.7, rand, 8);
    crystals(p, 1.1, -0.15, 0.5, 0.7, rand, 5);
  });

// Carpet a zone with turf, thickets and curiosities. Everything draws from the decoration stream, so
// changing it never moves a tree, and the roads, square and pond stay clear.
export function* carpet(zone, rand, height, place, { cover, foliage, clear, dye }) {
  const kinds = [0, 1, 2, 3, 4].map((n) => meadow(zone, n)),
    bushes = [false, true].map((tall) => shrub(zone, tall)),
    log = curio(zone);
  for (let j = 0; j < 8200; j++) {
    if (j % 1100 === 0) yield;
    const a = rand() * 179 - 89.5,
      b = rand() * 179 - 89.5,
      roll = rand(),
      size = 0.78 + rand() * 0.42,
      yaw = rand() * tau;
    const x = zone.x + a,
      z = zone.z + b,
      verge = roadDistance(x, z, zone);
    if (Math.hypot(a, b) < 13.5 || verge < 3.5) continue;
    // Flowers grow in drifts, one colour here and another there, and leave the rest of the meadow green.
    const drift = Math.sin(a * 0.093 + zone.id) + Math.cos(b * 0.081 - a * 0.031),
      crown = shelter(zone, x, z);
    let kind = 0;
    if (crown > 0.3) kind = roll < 0.72 ? 4 : 3;
    else if (crown > 0) kind = roll < 0.3 ? 3 : 0;
    else if (Math.abs(drift) > 0.75) {
      const flowers = roll < 0.16 + 0.34 * (Math.abs(drift) - 0.75);
      kind = !flowers ? 0 : drift > 0 ? 1 : 2;
    } else if (roll > 0.95) kind = 3;
    place(kinds[kind], x, z, size * Math.min(1, 0.45 + (verge - 3.5) * 0.3), yaw, height(x, z), {
      ...cover,
      tint: dye(x, z),
    });
    if (verge < 5 && roll < 0.2) place(rock, x, z, 0.1 + rand() * 0.3, yaw, undefined, { max: 72 });
    if (verge < 6 || !clear(x, z)) continue;
    // Bushes keep to the edge of the trees, where they get light.
    if (j % 7 === 0 && roll < (crown > 0 && crown < 0.5 ? 0.9 : 0.2))
      place(
        bushes[+(yaw > 3.6)],
        x,
        z,
        0.7 + rand() * 0.6,
        yaw,
        height(x, z) - 0.05,
        { max: 78, material: foliage },
      );
    if (j % 190 === 0) place(log, x, z, 0.85 + rand() * 0.5, yaw, undefined, { max: 60 });
    if (zone.id === 4 && j % 170 === 1 && crown < 0.5) {
      const s = 0.6 + rand() * 0.8;
      place(bed(), x, z, s, yaw, undefined, { max: 106 });
      place(halo, x, z, s * 4.2, yaw, undefined, { max: 64, material: halo.material, shadow: false });
    }
  }
}
