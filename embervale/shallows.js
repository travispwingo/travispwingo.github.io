// What grows and lies in the water: reeds and lilies, lotus that glows at night, black glass in the hot
// pools, and blocks sawn out of the ice around the fishing hole of Highrest. Each land has its own.
import * as T from './lib/three.module.min.js';
import { random, waterAt, roadDistance, sites, bridges } from './realm.js';
import { built } from './layout.js';
import { falls, icehole } from './relief.js';
import { glow, plain } from './masonry.js';
import { finished } from './handover.js';
import { icefall } from './icefall.js';
import { surface } from './paint.js';
import { prop } from './models.js';

const { sin, cos, PI } = Math;

// A blade of reed, a thin wedge bent twice. Both sides take the light from above, as leaves do.
function blade(h, w, lean) {
  const points = [],
    index = [],
    tone = [];
  for (let k = 0; k <= 3; k++) {
    const t = k / 3,
      r = w * (1 - t * 0.94) * (0.75 + 0.5 * sin(t * PI)),
      out = lean * t * t;
    for (const [x, z] of [[-1, 0], [0, 0.6], [1, 0]]) {
      points.push(x * r, h * t * (1 - 0.12 * Math.abs(lean) * t), z * r + out);
      tone.push(0.5 + 0.75 * t);
    }
    if (k) for (const i of [0, 1]) {
      const a = (k - 1) * 3 + i;
      index.push(a, a + 1, a + 3, a + 3, a + 1, a + 4, a, a + 3, a + 1, a + 3, a + 4, a + 1);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2));
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  g.setAttribute('normal', new T.Float32BufferAttribute(points.map((_, i) => [0, 0.8, 0.6][i % 3]), 3));
  g.setIndex(index);
  return g;
}
// A floating leaf with a notch, its rim turned up a little.
function pad() {
  const points = [0, 0.012, 0],
    tone = [0.72],
    index = [],
    n = 13;
  for (let k = 0; k <= n; k++) {
    const a = 0.24 + (k / n) * (2 * PI - 0.48);
    points.push(0.6 * sin(a), 0.02, 0.6 * cos(a), sin(a), 0.055 + 0.02 * sin(a * 5), cos(a));
    tone.push(0.95 + 0.12 * (k % 2), 1.18);
    if (k) {
      const i = 1 + (k - 1) * 2;
      index.push(0, i, i + 2, i, i + 1, i + 2, i + 2, i + 1, i + 3);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(points.length / 3 * 2), 2));
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
const stem = new T.CylinderGeometry(1, 1, 1, 6),
  bud = new T.IcosahedronGeometry(0.5, 1),
  cube = new T.BoxGeometry(1, 1, 1),
  leaf = pad(),
  petal = blade(1, 0.5, 0.75);
// Petals are lit from within, or their tips would sink into the shade.
petal.attributes.tone.array.forEach((n, i, a) => (a[i] = 0.9 + n * 0.55));

// A stand of cattails. `dyes` are the leaves, `head` the cob, or null for bare reeds.
const reeds = (key, dyes, head, seed) =>
  prop(key, (p) => {
    const rand = random(seed);
    for (let k = 0; k < 15; k++) {
      const a = rand() * 6.28,
        r = 0.1 + 0.42 * rand();
      p(
        blade(1.1 + rand() * 0.95, 0.055 + rand() * 0.03, 0.25 + rand() * 0.5), dyes[k % dyes.length],
        r * sin(a), -0.55, r * cos(a), 1, 1, 1, 0, a + rand() - 0.5, 0, plain,
      );
    }
    if (!head) return;
    for (let k = 0; k < 4; k++) {
      const a = k * 1.7 + rand(),
        r = 0.12 + 0.24 * rand(),
        h = 1.35 + rand() * 0.55;
      p(stem, dyes[0], r * sin(a), h / 2 - 0.5, r * cos(a), 0.013, h, 0.013, 0, 0, 0, plain);
      p(stem, head, r * sin(a), h - 0.36, r * cos(a), 0.045, 0.3, 0.045, 0, 0, 0, plain);
      p(stem, dyes[1], r * sin(a), h - 0.1, r * cos(a), 0.008, 0.18, 0.008, 0, 0, 0, plain);
    }
  });
const lily = (key, dyes, flower, seed, shine = plain) =>
  prop(key, (p) => {
    const rand = random(seed);
    [
      [0, 0, 0.44], [0.72, 0.28, 0.33], [-0.42, 0.62, 0.36], [0.16, -0.72, 0.26], [-0.72, -0.22, 0.29],
    ].forEach(([x, z, s], k) =>
      p(leaf, dyes[k % dyes.length], x, 0.012 + 0.004 * k, z, s, s, s, 0, rand() * 6, 0, plain),
    );
    for (const [x, z, s] of [[0.1, 0.06, 0.26], [-0.44, 0.6, 0.17]]) {
      for (let ring = 0; ring < 2; ring++)
        for (let k = 0; k < 7; k++)
          p(
            petal, flower[ring], x, 0.05, z, s, s * (0.62 + ring * 0.42), s * (1 - ring * 0.55), 0,
            ((k + ring / 2) / 7) * 2 * PI, 0, ring ? shine : plain,
          );
      p(bud, flower[2], x, 0.1, z, s * 0.44, s * 0.36, s * 0.44, 0, 0, 0, shine);
    }
  });

const wares = [
  {
    reeds: () => reeds('reeds-hearth', [0x5f8a35, 0x7ba244, 0x4b7434], 0x6b3f22, 4),
    lily: () => lily('lily-hearth', [0x4b8a3c, 0x5c9a45, 0x3d7a3a], [0xf4d9e2, 0xffffff, 0xf2c14a], 5),
    much: [40, 12],
  },
  {
    reeds: () => reeds('reeds-amber', [0xa68a35, 0xc4a141, 0x8a7434], 0x6b3318, 6),
    lily: () => lily('lily-amber', [0x8a7c32, 0xa3742d, 0x6f7a36], [0xf3b04a, 0xffe08a, 0xc45f22], 7),
    much: [36, 10],
  },
  {
    reeds: () => reeds('reeds-fen', [0x4d7a3e, 0x6b9246, 0x3b6a45], 0x5a3a26, 8),
    lily: () => lily('lily-fen', [0x3f7f45, 0x4f8f3c, 0x2f6b48], [0xe58fc0, 0xffd3ea, 0xf6d25a], 9),
    much: [120, 74],
  },
  { reeds: () => reeds('reeds-ash', [0x4a3a33, 0x5e4635, 0x2f2829], 0xc4521a, 10), much: [16, 0] },
  {
    reeds: () => reeds('reeds-violet', [0x5a4ca0, 0x7a62c4, 0x46508f], 0xc9a6ff, 11),
    lily: () => lily(
      'lotus-violet',
      [0x3f4f9c, 0x5650b0, 0x34608f],
      [0xb48bff, 0xe0ccff, 0x9fe6ff],
      12,
      glow,
    ),
    much: [34, 30],
  },
];

// Blocks sawn from the ice, with snow on their tops.
const block = () =>
  prop('ice-block', (p) => {
    p(cube, 0x86bfdd, 0, 0.24, 0, 0.92, 0.5, 0.6, 0, 0, 0.03, surface.rock);
    p(cube, 0xeaf5ff, 0.02, 0.51, 0, 0.8, 0.08, 0.5, 0, 0, 0.03, plain);
    p(cube, 0xa8d6ec, 0.72, 0.13, 0.22, 0.46, 0.28, 0.36, 0, 0.6, 0, surface.rock);
  });

// Answers the circles that stop a walker.
export function shallows(zone, { place, height, seed, material, addPiece }) {
  const rand = random(seed + 6007 + zone.id * 77),
    ware = wares[zone.id],
    stops = [];
  if (ware) {
    const plants = [ware.reeds(), ware.lily?.()],
      left = [...ware.much];
    for (let j = 0; j < 14000 && left[0] + left[1] > 0; j++) {
      const x = zone.x + rand() * 178 - 89,
        z = zone.z + rand() * 178 - 89,
        scale = 0.75 + rand() * 0.6,
        yaw = rand() * 6.28,
        w = waterAt(x, z);
      if (!w || roadDistance(x, z, zone) < 3.6 || built(x, z, 0.6)) continue;
      if (bridges.some((b) => Math.hypot(b.x - x, b.z - z) < b.length / 2 + 1)) continue;
      if (
        falls.some((f) => Math.hypot(f.x - x, f.z - z) < 7) || sites.some(
          (s) => Math.hypot(s.x - x, s.z - z) < s.r - 2
        )
      )
        continue;
      // Reeds keep to the shallow rim, in clumps. Lilies like still water and leave the casting place free.
      const still = Math.hypot(w.dx, w.dz) < 0.1 || w.deep > 1.5;
      if (w.gap > -1.15 && left[0] && sin(x * 0.7) + sin(z * 0.6 + x * 0.2) > 0.1) {
        place(plants[0], x, z, scale, yaw, w.level, { max: 74, shadow: false });
        left[0]--;
      } else if (left[1]
        && still
        && w.gap < -1.2
        && w.gap > -5
        && Math.hypot(x - zone.x - 24.5, z - zone.z - 11) > 3.4) {
        place(plants[1], x, z, scale * 1.15, yaw, w.level + 0.02, { max: 74, shadow: false });
        left[1]--;
      }
    }
    return stops;
  }
  for (let k = 0; k < 8; k++) {
    const a = 0.5 + (k / 8) * 5,
      r = icehole.r + 0.85 + 0.55 * rand(),
      x = icehole.x + r * sin(a),
      z = icehole.z + r * cos(a);
    place(block(), x, z, 0.55 + rand() * 0.3, a + 1.57 + rand() * 0.4, undefined, { max: 74 });
  }
  stops.push({ x: icehole.x, z: icehole.z, r: icehole.r + 0.15, h: 0.4 });
  for (const f of falls) if (f.ice) addPiece(finished(icefall(f, height), material));
  return stops;
}
