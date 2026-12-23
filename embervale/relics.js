import * as T from './lib/three.module.min.js';
import { surface } from './paint.js';
import { paint } from './wardrobe.js';
import { sculpt, sweep } from './tailor.js';

const gold = 0xefad40,
  stone = 0x86888f,
  slab = 0x70727c;
const glow = paint('glow'),
  gilt = paint('gilt'),
  masonry = paint('stone');

// Lean a part outward by `tilt`, then turn it to face `yaw`.
const lean = (tilt, yaw) => {
  const turn = new T.Quaternion().setFromEuler(new T.Euler(tilt, yaw, 0, 'YXZ'));
  return new T.Euler().setFromQuaternion(turn, 'XYZ').toArray().slice(0, 3);
};
// A vaulted lid on a chamfered wooden box. The ribs follow the same
// footprint as the chest so the gilt edge stays flush with the timber.
function vault(lid) {
  const g = sculpt(
    16,
    lid
      ? [
          [0.5, 0.898, 0.02],
          [0.418, 0.96, 0.491],
          [0.21, 0.978, 0.838],
          [-0.106, 1, 1],
          [-0.46, 1, 1],
          [-0.5, 0, 0],
        ]
      : [
          [0.5, 0, 0],
          [0.458, 1, 1],
          [-0.425, 0.968, 0.975],
          [-0.5, 0.927, 0.901, 0, 0, 0.667],
          [-0.5, 0, 0],
        ],
  );
  const v = g.attributes.position;
  const square = (x) => Math.sign(x) * 0.5 * Math.abs(2 * x) ** 0.29;
  for (let i = 0; i < v.count; i++) {
    const row = Math.floor(i / 17);
    v.setX(i, square(v.getX(i)));
    if (!lid || row >= 3) v.setZ(i, square(v.getZ(i)));
  }
  g.computeVertexNormals();
  return g;
}
const coffer = vault(false),
  lid = vault(true);
// A chipped block with bevelled corners, and a craggy boulder with flat facets.
function rough(source, amount) {
  const g = source.index ? source.toNonIndexed() : source,
    { position } = g.attributes;
  const tone = [];
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const n = Math.sin(x * 91.7 + y * 47.3 + z * 63.1),
      m = Math.sin(x * 33.1 - y * 71.9 + z * 21.7);
    position.setXYZ(i, x * (1 + amount * n), y * (1 + amount * m), z * (1 - amount * n));
    tone.push(0.82 + 0.3 * (y + 0.5) + 0.08 * n);
  }
  g.computeVertexNormals();
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  return g;
}
const boulder = rough(new T.IcosahedronGeometry(0.5, 1), 0.13);
const block = (() => {
  const g = new T.BoxGeometry(1, 1, 1, 2, 2, 2),
    v = g.attributes.position;
  for (let i = 0; i < v.count; i++) {
    const c = [v.getX(i), v.getY(i), v.getZ(i)],
      outer = c.filter((n) => Math.abs(n) > 0.4).length;
    const k = outer === 3 ? 0.88 : outer === 2 ? 0.95 : 1.02;
    v.setXYZ(i, ...c.map((n) => n * k));
  }
  return rough(g, 0.018);
})();
// A gem cut by hand: every facet has a shade of its own, is darker towards the root, and is framed by bright
// edges.
// The light is painted on, because these stones shine by themselves.
const cut = (() => {
  const position = [],
    uv = [],
    tone = [],
    light = new T.Vector3(-0.45, 0.62, 0.64).normalize(),
    sides = 6,
    ring = (r, y, k) => {
      const a = ((k + 0.16 * Math.sin(k * 2.3)) / sides) * Math.PI * 2;
      return new T.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
    };
  const facet = (corners, k) => {
    const middle = corners.reduce((sum, c) => sum.add(c), new T.Vector3()).divideScalar(corners.length),
      inner = corners.map((c) => c.clone().lerp(middle, 0.16)),
      facing = new T.Vector3()
        .crossVectors(corners[1].clone().sub(corners[0]), corners[2].clone().sub(corners[0]))
        .normalize(),
      lit = Math.max(0, 0.5 + 0.5 * facing.dot(light) + 0.16 * Math.sin(k * 5.1));
    const put = (list, shade) => {
      for (const p of list) {
        position.push(...p);
        uv.push(0.5, 0.5);
        tone.push(shade(p));
      }
    };
    const n = corners.length;
    for (let i = 1; i < n - 1; i++)
      put([inner[0], inner[i], inner[i + 1]], (p) => 0.16 + 1.15 * lit ** 1.6 * (0.45 + 0.9 * (p.y + 0.5)));
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      put([corners[i], corners[j], inner[j], corners[i], inner[j], inner[i]], () => 1.5 + 1.2 * lit);
    }
  };
  const [root, tip] = [new T.Vector3(0.03, -0.5, 0), new T.Vector3(-0.02, 0.5, 0.02)];
  for (let k = 0; k < sides; k++) {
    const [a, b, c, d] = [
      ring(0.42, -0.14, k), ring(0.42, -0.14, k + 1), ring(0.5, 0.16, k), ring(0.5, 0.16, k + 1),
    ];
    facet([root, b, a], k);
    facet([a, b, d, c], k + 7);
    facet([c, d, tip], k + 14);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  g.computeVertexNormals();
  return g;
})();
const steps = sculpt(8, [
  [0.5, 0, 0],
  [0.5, 0.84, 0.84],
  [0.18, 0.86, 0.86],
  [0.17, 0.98, 0.98],
  [-0.18, 1, 1],
  [-0.19, 1.12, 1.12],
  [-0.5, 1.15, 1.15],
]);
const pillar = sculpt(8, [
  [0.5, 0, 0],
  [0.5, 1.2, 1.2],
  [0.44, 1.26, 1.26],
  [0.4, 0.86, 0.86],
  [0, 0.9, 0.9],
  [-0.38, 1, 1],
  [-0.43, 1.32, 1.32],
  [-0.5, 1.4, 1.4],
]);

// Copper, amber iron, bog silver, cinder, violet steel and glacial ore.
const ores = [0xe08a4c, 0xffb63f, 0xb9dccb, 0xff6a2a, 0xb87bff, 0x8de6ff];
const petals = [0xffc64b, 0xff7436, 0xd6fff4, 0xff475c, 0xc77dff, 0x9fe2ff];
const themes = { 1: 0x7dff9a, 3: 0xff7a2a, 5: 0x74cfff };
const themeOf = (e) => themes[e.zone] ?? themes[e.to] ?? 0xb07cff;

export const relics = {
  herb: (e) => (p) => {
    const petal = petals[e.zone] ?? petals[0];
    const pale = new T.Color(petal).lerp(new T.Color(0xffffff), 0.45);
    // A rosette of cupped leaves with pale midribs.
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 6 - j; i++) {
        const a = i * (j ? 1.257 : 1.047) + j * 0.5,
          r = 0.25 - j * 0.1,
          tilt = 1.18 - j * 0.6;
        const x = r * Math.sin(a),
          z = r * Math.cos(a),
          y = 0.15 + j * 0.11;
        p('leaf', [0x2a8a4c, 0x4cae42][j], x, y, z, 0.22, 0.54, 0.07, ...lean(tilt, a), surface.fabric);
        p('rib', 0xa9e26a, x, y + 0.012, z, 0.028, 0.5, 0.075, ...lean(tilt, a), surface.fabric);
      }
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + 0.4,
        reach = i ? 0.26 : 0.03,
        h = i ? 0.56 + 0.1 * Math.sin(i * 5) : 0.86;
      const x = reach * Math.sin(a),
        z = reach * Math.cos(a);
      sweep(
        p,
        [
          [0, 0.05, 0],
          [x * 0.2, h * 0.5, z * 0.2],
          [x * 0.6, h * 0.8, z * 0.6],
          [x, h + 0.02, z],
        ],
        0.02,
        0.02,
        0x4a9c40,
        surface.fabric,
        4,
        4,
      );
      const size = i ? 0.85 : 1.25;
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < 6; k++) {
          const b = (k + j * 0.5) * 1.047,
            r = (0.1 - j * 0.04) * size;
          p(
            'rib',
            j ? pale : petal,
            x + r * Math.sin(b),
            h + 0.035 + j * 0.035,
            z + r * Math.cos(b),
            (0.13 - j * 0.03) * size,
            (0.24 - j * 0.07) * size,
            0.05,
            ...lean(1.15 - j * 0.5, b),
            surface.skin,
          );
        }
      p('gem', 0xffe27a, x, h + 0.075, z, 0.08 * size, 0.1 * size, 0.08 * size, 0, 0, 0, glow);
    }
  },
  ore: (e) => (p) => {
    const metal = ores[e.zone] ?? ores[0];
    const rocks = [
      [0, 0.36, 0, 1.25, 1.05, 1.05, 0.3],
      [-0.55, 0.22, 0.2, 0.8, 0.62, 0.75, 1.4],
      [0.58, 0.24, 0.12, 0.78, 0.7, 0.8, 2.3],
      [0.18, 0.16, 0.5, 0.7, 0.46, 0.5, 3.1],
      [-0.16, 0.2, -0.5, 0.9, 0.6, 0.6, 4],
      [0.12, 0.8, -0.06, 0.6, 0.5, 0.56, 5.2],
    ];
    for (const [x, y, z, w, h, d, r] of rocks)
      p(boulder, 0x6c6584, x, y, z, w, h, d, 0.2 * Math.sin(r * 3), r, 0.15 * Math.cos(r), surface.rock);
    // Seams of raw metal burst through the crust, each a stubby crystal lying along the surface normal.
    for (let i = 0; i < 34; i++) {
      const [cx, cy, cz, w, h, d] = rocks[i % rocks.length];
      const a = i * 2.4,
        up = 0.12 + 0.8 * ((i * 0.618) % 1);
      const flat = Math.sqrt(1 - up * up),
        [nx, nz] = [flat * Math.sin(a), flat * Math.cos(a)];
      const s = 0.13 + 0.06 * Math.sin(i * 7),
        burning = i % 4 === 0;
      p(
        'gem',
        burning ? new T.Color(metal).multiplyScalar(1.3) : metal,
        cx + nx * w * 0.47,
        cy + up * h * 0.47,
        cz + nz * d * 0.47,
        s,
        s * (burning ? 2.4 : 1.9),
        s,
        ...lean(Math.acos(up), a),
        burning ? glow : paint('forge'),
      );
    }
  },
  chest: () => (p) => {
    p(coffer, 0x6b3520, 0, 0.32, 0, 1.36, 0.53, 0.84, 0, 0, 0, surface.wood);
    p(lid, 0x7d3d20, 0, 0.77, 0, 1.37, 0.42, 0.845, 0, 0, 0, surface.wood);
    for (const y of [0.1, 0.56]) p(coffer, gold, 0, y, 0, 1.42, 0.075, 0.89, 0, 0, 0, gilt);
    for (const x of [-0.5, 0, 0.5]) {
      p(coffer, x ? 0xd18a34 : gold, x, 0.32, 0, 0.14, 0.54, 0.88, 0, 0, 0, gilt);
      p(lid, gold, x, 0.785, 0, 0.14, 0.43, 0.89, 0, 0, 0, gilt);
      for (const y of [0.2, 0.44, 0.7]) p('bead', 0xffde84, x, y, 0.45, 0.06, 0.06, 0.05, 0, 0, 0, gilt);
    }
    for (const side of [-1, 1]) {
      for (const z of [-1, 1]) {
        p('ball', gold, side * 0.62, 0.06, z * 0.36, 0.17, 0.14, 0.17, 0, 0, 0, gilt);
        p('crest', gold, side * 0.66, 0.36, z * 0.41, 0.1, 0.5, 0.1, 0, 0, 0, gilt);
      }
      // Drop handles at either end.
      sweep(
        p,
        [
          [side * 0.7, 0.46, -0.16],
          [side * 0.86, 0.26, -0.12],
          [side * 0.86, 0.26, 0.12],
          [side * 0.7, 0.46, 0.16],
        ],
        0.035,
        0.035,
        gold,
        gilt,
        8,
      );
      p('leaf', gold, side * 0.13, 0.6, 0.45, 0.13, 0.3, 0.06, 0, 0, -side * 1.15, gilt);
    }
    p('shield', gold, 0, 0.56, 0.46, 0.3, 0.38, 0.1, 0, 0, 0, gilt);
    p('gem', 0x61ddff, 0, 0.6, 0.515, 0.12, 0.17, 0.06, 0, 0, 0, glow);
    p('detail', 0x2a1720, 0, 0.47, 0.515, 0.045, 0.08, 0.03);
  },
  // Weathered steps carry two stone wings that cradle a drifting spirit crystal.
  shrine: () => (p) => {
    p(steps, slab, 0, 0.26, 0, 2.1, 0.52, 2.1, 0, Math.PI / 8, 0, masonry);
    p(pillar, stone, 0, 0.92, 0, 0.78, 0.9, 0.78, 0, Math.PI / 8, 0, masonry);
    p('drum', gold, 0, 1.33, 0, 1, 0.09, 1, 0, 0, 0, gilt);
    p('drum', gold, 0, 0.55, 0, 1.12, 0.06, 1.12, 0, 0, 0, gilt);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      p(cut, 0x2fb4ea, 0.4 * Math.sin(a), 0.95, 0.4 * Math.cos(a), 0.12, 0.42, 0.08, 0, a, 0, glow);
      p(
        'crest',
        gold,
        0.86 * Math.sin(a + 0.785),
        0.62,
        0.86 * Math.cos(a + 0.785),
        0.13,
        0.42,
        0.13,
        0,
        0,
        0,
        gilt,
      );
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const k = i / 4;
        sweep(
          p,
          [
            [side * 0.2, 1.3 + k * 0.12, -0.06],
            [side * (0.95 - k * 0.2), 1.35 + k * 0.32, -0.1],
            [side * (1.02 - k * 0.24), 1.9 + k * 0.42, -0.06],
            [side * (0.86 - k * 0.42), 2.15 + k * 0.78, 0],
          ],
          0.105,
          0.065,
          i % 2 ? 0xa6a5a8 : 0x909196,
          masonry,
          9,
        );
      }
      p('gem', gold, side * 0.3, 1.42, 0.1, 0.17, 0.26, 0.13, 0, 0, side * 0.4, gilt);
    }
  },
  shrineHeart: (p) => {
    p(cut, 0x2fb4ea, 0, 2.12, 0, 0.5, 1.02, 0.5, 0, 0, 0, glow);
    for (let i = 0; i < 4; i++) {
      const a = i * 1.571;
      p(
        cut,
        0x8cf0ff,
        0.42 * Math.sin(a),
        2.05 + 0.12 * (i % 2),
        0.42 * Math.cos(a),
        0.1,
        0.27,
        0.1,
        0,
        0,
        0,
        glow,
      );
    }
  },
  // A standing stone older than the towns, crowned with a brazier of amber light.
  beacon: () => (p) => {
    p(steps, slab, 0, 0.24, 0, 2.2, 0.48, 2.2, 0, Math.PI / 8, 0, masonry);
    p(pillar, stone, 0, 1.32, 0, 0.84, 1.75, 0.84, 0, Math.PI / 8, 0, masonry);
    for (const [y, w] of [
      [0.62, 1.2],
      [1.35, 0.86],
      [2.12, 1.14],
    ])
      p('drum', gold, 0, y, 0, w, 0.1, w, 0, 0, 0, gilt);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      p(cut, 0xff9a1c, 0.43 * Math.sin(a), 1.02, 0.43 * Math.cos(a), 0.13, 0.4, 0.07, 0, a, 0, glow);
      p('leaf', gold, 0.4 * Math.sin(a), 1.72, 0.4 * Math.cos(a), 0.2, 0.5, 0.1, 0, a, 0, gilt);
      const b = a + 0.785;
      p(boulder, stone, 0.98 * Math.sin(b), 0.46, 0.98 * Math.cos(b), 0.32, 0.62, 0.32, 0, b, 0, masonry);
      p(cut, 0xff9a1c, 0.98 * Math.sin(b), 0.88, 0.98 * Math.cos(b), 0.12, 0.26, 0.12, 0, 0, 0, glow);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3,
        at = (r, y) => [r * Math.sin(a), y, r * Math.cos(a)];
      sweep(p, [at(0.3, 2.12), at(0.72, 2.22), at(0.68, 2.65), at(0.4, 2.98)], 0.075, 0.06, gold, gilt, 8);
    }
    p('scallop', 0x5b3a2c, 0, 2.24, 0, 0.72, 0.18, 0.72, Math.PI, 0, 0, paint('forge'));
  },
  beaconHeart: (p) => {
    p(cut, 0xff9a1c, 0, 2.86, 0, 0.62, 1.16, 0.62, 0, 0, 0, glow);
    p(cut, 0xffd45a, 0, 2.86, 0, 0.3, 1.3, 0.3, 0, 0.7, 0, glow);
    for (let i = 0; i < 3; i++)
      p(
        cut,
        0xffb52e,
        0.55 * Math.sin(i * 2.09),
        2.72 + 0.14 * i,
        0.55 * Math.cos(i * 2.09),
        0.11,
        0.28,
        0.11,
        0,
        0,
        0,
        glow,
      );
  },
  // Two carved piers and an arch of rough blocks, five metres to the keystone.
  portal: (e) => (p) => {
    const light = themeOf(e);
    for (const [y, w, d] of [
      [0.1, 5.4, 2.5],
      [0.28, 4.9, 1.9],
    ])
      p(block, slab, 0, y, 0, w, 0.22, d, 0, 0, 0, masonry);
    for (const side of [-1, 1]) {
      p(block, stone, side * 1.86, 0.62, 0, 1.12, 0.5, 1.2, 0, 0, 0, masonry);
      for (let i = 0; i < 4; i++)
        p(
          block,
          i % 2 ? stone : 0x9a9a9e,
          side * 1.86,
          1.13 + i * 0.55,
          0,
          0.84 - 0.02 * (i % 2),
          0.56,
          0.92,
          0,
          i * 0.03,
          0,
          masonry,
        );
      p('drum', gold, side * 1.86, 0.9, 0, 1.02, 0.1, 1.1, 0, 0, 0, gilt);
      p(block, slab, side * 1.86, 3.16, 0, 1.06, 0.24, 1.1, 0, 0, 0, masonry);
      // Runes smoulder on both faces, beneath tusked finials.
      for (const z of [-1, 1])
        for (let i = 0; i < 3; i++)
          p(
            'gem',
            light,
            side * 1.86,
            1.38 + i * 0.55,
            z * 0.47,
            0.17 - 0.03 * (i % 2),
            0.3,
            0.06,
            0,
            0,
            i % 2 ? 0.8 : 0,
            glow,
          );
      for (const z of [-0.28, 0.28])
        sweep(
          p,
          [
            [side * 2.2, 3.2, z],
            [side * 2.85, 3.3, z * 1.2],
            [side * 2.9, 3.95, z * 1.1],
            [side * 2.45, 4.55, z * 0.8],
          ],
          0.17,
          0.14,
          0x9c9a9e,
          masonry,
          9,
        );
    }
    for (let i = 0; i < 9; i++) {
      const a = ((i - 4) / 4) * 1.42,
        r = 1.86;
      const key = i === 4;
      p(
        block,
        key ? 0xc0bdbd : i % 2 ? stone : 0x9a9a9e,
        r * Math.sin(a),
        3.08 + r * 0.9 * Math.cos(a),
        0,
        key ? 0.76 : 0.66,
        key ? 1.05 : 0.74,
        key ? 1.16 : 0.92,
        0,
        0,
        -a,
        masonry,
      );
      if (!key)
        for (const z of [-1, 1])
          p(
            'bead',
            gold,
            r * Math.sin(a),
            3.08 + r * 0.9 * Math.cos(a),
            z * 0.47,
            0.2,
            0.2,
            0.08,
            0,
            0,
            0,
            gilt,
          );
    }
    for (const z of [-1, 1]) {
      p('gem', gold, 0, 4.78, z * 0.6, 0.62, 0.84, 0.14, 0, 0, 0, gilt);
      p('gem', light, 0, 4.78, z * 0.67, 0.36, 0.54, 0.14, 0, 0, 0, glow);
    }
    for (let i = -1; i <= 1; i++)
      p(
        'crest',
        gold,
        i * 0.3,
        5.42 - Math.abs(i) * 0.13,
        0,
        0.16,
        0.6 - Math.abs(i) * 0.14,
        0.16,
        0,
        0,
        -i * 0.35,
        gilt,
      );
  },
};

// Light wound into a vortex. One material per theme, shared by every rift of that kind.
const veils = new Map();
export function rift(e) {
  const tint = themeOf(e);
  if (!veils.has(tint)) {
    const shape = new T.Shape();
    shape.moveTo(-1.46, 0.36);
    shape.lineTo(1.46, 0.36);
    shape.lineTo(1.46, 3.1);
    shape.absarc(0, 3.1, 1.46, 0, Math.PI);
    veils.set(
      tint,
      new T.Mesh(
        new T.ShapeGeometry(shape, 24),
        new T.ShaderMaterial({
          uniforms: { time: { value: 0 }, tint: { value: new T.Color(tint) } },
          transparent: true,
          side: T.DoubleSide,
          vertexShader: `
            varying vec2 spot;
            void main(){
              spot=(position.xy-vec2(0.,2.35))/vec2(1.5,2.15);
              gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }
          `,
          fragmentShader: `
            varying vec2 spot;
            uniform float time;
            uniform vec3 tint;
            float hash(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
            float noise(vec2 p){
              vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
              return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
            }
            void main(){
              float r=length(spot),a=atan(spot.y,spot.x);
              // Spiral arms tighten toward a bright eye and tear into wisps at the rim.
              float turn=a+2.6*log(r+.08)-time*.9;
              vec2 flow=vec2(cos(turn),sin(turn))*r*3.2;
              float smoke=noise(flow+time*.3)*.6+noise(flow*2.3-time*.5)*.4;
              float arms=pow(.5+.5*sin(turn*3.+smoke*4.),2.2);
              float eye=exp(-r*r*9.);
              float rim=smoothstep(.55,1.05,r);
              vec3 deep=tint*tint*.12+vec3(.012,.008,.05);
              vec3 color=mix(deep,tint*1.25,arms*(.35+.65*smoke)*(1.-.45*rim));
              color+=mix(tint,vec3(1.),.6)*eye*1.7+tint*rim*rim*(.5+smoke);
              float spark=step(.985,hash(floor(flow*9.)+floor(time*3.)));
              color+=spark*tint*1.6*(1.-rim);
              // Mixed by eye as display colour, then handed over as linear light.
              gl_FragColor=vec4(pow(color,vec3(2.2)),.9+.1*arms);
              #include <colorspace_fragment>
            }
          `,
        }),
      ),
    );
  }
  return veils.get(tint).clone();
}
