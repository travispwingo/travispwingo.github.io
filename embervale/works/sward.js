// What grows below the knee in the wild lands: turf, flowers in drifts, moor, ferns, corn and what stands at
// the water. Every piece is a patch or a plant that is drawn once and laid out many times. `drape` patches
// follow the fall of the ground. All of it is lit from the sky above the meadow, and takes the colour of its
// soil by `dye`.
import * as T from '../lib/three.module.min.js';
import { random } from '../realm.js';
import { prop } from '../models.js';
import { sprite } from '../foliage.js';
import { golden, tau, vec } from '../timber.js';
import { spray, stage, white } from '../leafcraft.js';
import { meadow } from '../undergrowth.js';
import { toadstool } from '../stones.js';
import { cut } from './herbal.js';

const hue = (r, g, b) => new T.Color(r, g, b);
// The leaf of a water lily: a round pad with one cut to its stalk and a rim that turns up a little, seen from
// above. Its veins are the light between darker fields.
const pad = (() => {
  const points = [0, 0, 0],
    light = [0.62, 0.62, 0.62],
    index = [],
    n = 15;
  for (let i = 0; i <= n; i++) {
    const a = 0.16 + (i / n) * (tau - 0.32),
      vein = i % 3 ? 0.86 : 1.12;
    points.push(Math.cos(a) * 0.8, -0.004, Math.sin(a) * 0.8, Math.cos(a), 0.03, Math.sin(a));
    light.push(vein, vein, vein * 0.94, 1.24, 1.16, 1);
    if (!i) continue;
    const at = i * 2 + 1;
    index.push(0, at, at - 2, at - 2, at, at - 1, at - 1, at, at + 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(light, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(
    Array.from({ length: points.length / 3 }, (_, i) => [0.5 + points[i * 3] / 2, 0.5 + points[i * 3 + 2] / 2]).flat(), 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
})();
// Its flower: two rings of pointed petals that open round a golden heart.
function waterlily(p, x, z, r, tone) {
  for (const [count, lift, long, off] of [[9, 0.42, 1, 0], [7, 0.86, 0.8, 0.4]])
    for (let i = 0; i < count; i++) {
      const a = off + (i / count) * tau,
        out = Math.cos(lift) * long * r * 0.5;
      // Tilted first, then turned: so the wide side of a petal lies across.
      p('leaf', tone, x + Math.cos(a) * out, 0.05 + Math.sin(lift) * long * r * 0.5, z - Math.sin(a) * out,
        r * 0.12, long * r, r * 0.44, 0, a, lift - Math.PI / 2, -1);
    }
  p('ball', 0xf2b83c, x, 0.06 + r * 0.3, z, r * 0.34, r * 0.24, r * 0.34, 0, 0, 0, -1);
}
const petal = hue(0.92, 0.88, 0.86);

// A few painted cards that lean out of one root. `stray` cards stand beside each other at any angle, so that
// a tuft is no star from above, and splayed ones open like a bouquet.
function tuft(s, rand, x, z, w, h, art,
  { tint = white, cards = 2, lean = 0.3, splay = 0, dye = 0, stray = 0, sink = 0.08, glow = 0,
  turn = rand() * tau, dark = 0.62, sway = 1 } = {}) {
  for (let i = 0; i < cards; i++) {
    const a = turn + (i * (splay ? tau : Math.PI)) / cards + (rand() - 0.5) * stray * 4,
      tip = splay + (rand() - 0.5) * lean,
      own = tint.clone().multiplyScalar(0.86 + rand() * 0.28);
    s.card(
      vec(x + (rand() - 0.5) * stray * w, -sink * h, z + (rand() - 0.5) * stray * w),
      vec(Math.cos(a) * w, 0, Math.sin(a) * w),
      vec(-Math.sin(a) * tip * h, h, Math.cos(a) * tip * h),
      art,
      {
        glow, dye,
        sway: [0, h * sway],
        flip: rand() < 0.5,
        normal: (n, q) => n.set((q.x - x) * 0.5, 1, (q.z - z) * 0.5).normalize(),
        shade: (q, n, t) => own.clone().multiplyScalar(dark + (1.12 - dark) * t),
      },
    );
  }
}
// Fill a round patch by the golden angle. `grow(x, z, d)` plants one thing, d runs from 0 in the middle to 1.
function round(count, radius, rand, grow) {
  for (let i = 0; i < count; i++) {
    const a = i * golden + rand() * 0.8,
      d = Math.sqrt((i + 0.4) / count);
    grow(Math.cos(a) * d * radius, Math.sin(a) * d * radius, d, i);
  }
}
function lying(s, rand, x, z, size, art, tint, dye = 0, up = 0.04) {
  const a = rand() * tau;
  s.card(vec(x - Math.cos(a) * size * 0.5, up + rand() * 0.02, z - Math.sin(a) * size * 0.5),
    vec(-Math.sin(a) * size, 0, Math.cos(a) * size), vec(Math.cos(a) * size, 0, Math.sin(a) * size), art, {
    dye, sway: [0, 0], normal: (n) => n.set(0, 1, 0), shade: () => tint,
  });
}
function fronds(s, rand, x, z, size, count) {
  for (let i = 0; i < count; i++) {
    const a = i * golden + rand() * 0.5,
      long = size * (0.8 + rand() * 0.35),
      out = vec(Math.cos(a), 0, Math.sin(a));
    s.card(vec(x, -0.03, z), vec(-out.z, 0, out.x).multiplyScalar(long * 0.62),
      out.clone().multiplyScalar(long * 0.82).setY(long * 0.95), sprite.fern, {
      steps: 3, sag: long * 0.72, dye: 0.5,
      sway: [0, 0.5 * size],
      normal: (n) => n.set(out.x * 0.35, 1, out.z * 0.35).normalize(),
      shade: (q, n, t) => new T.Color().setScalar(1 + 0.9 * t),
    });
  }
}

const made = (key, seed, sheet, draw, drape = true) => ({
  sheet,
  drape,
  *build() {
    return { leaves: spray('wild-' + key, (s) => draw(s, random(seed))) };
  },
});
// Corn is seen from afar, so it also has a light form of a few cards that takes over where the plants end.
const standing = (near, key, draw) => ({
  ...near,
  *build() {
    const { leaves } = yield* near.build();
    return { leaves, far: spray(`wild-${key}-far`, draw, stage.far) };
  },
});
const upright = (s, x, z, w, h, turn, art, foot, tint) =>
  s.card(vec(x, foot, z), vec(Math.cos(turn) * w, 0, Math.sin(turn) * w), vec(0, h, 0), art, {
    sway: [0, 0.1], normal: (n) => n.set(0.1, 1, 0.1).normalize(),
    shade: (q, n, t) => tint.clone().multiplyScalar(0.72 + 0.4 * t),
  });
const given = (mesh) => ({
  sheet: 'first',
  drape: true,
  *build() {
    return { leaves: mesh() };
  },
});
const home = { id: 0 };
// Flowers of one drift: loose bunches in a patch two and a half metres wide, some taller than the rest.
const drift = (key, seed, sheet, art,
  { count = 8, low = 0.32, high = 0.56, wide = 1.08, tint = petal, glow = 0 }) =>
  made(key, seed, sheet, (s, rand) =>
    round(count, 1.2, rand, (x, z, d) => {
      const h = (low + (high - low) * rand()) * (1.1 - 0.25 * d);
      tuft(s, rand, x, z, h * wide, h, art, { tint, lean: 0.24, splay: 0.2, glow });
    }),
  );
// Heather: low cushions, each a ring of sprays round a taller middle.
const cushion = (key, seed, art, tall, tint = white) =>
  made(key, seed, 'herbal', (s, rand) => {
    for (const [x, z, k] of [[0.05, 0, 1], [0.6, 0.34, 0.8], [-0.46, 0.5, 0.9], [-0.36, -0.52, 0.76],
      [0.4, -0.56, 0.86], [0.1, 0.78, 0.62], [-0.84, -0.06, 0.64]]) {
      tuft(s, rand, x, z, 1.16 * k, tall * k, art,
        { cards: 2, lean: 0.16, tint, sink: 0.06, sway: 0.25, dark: 0.66 });
      tuft(s, rand, x, z, 0.98 * k, tall * 0.82 * k, art,
        { cards: 3, splay: 0.52, lean: 0.2, tint, sink: 0.06, sway: 0.25, dark: 0.66 });
    }
  });

export const sward = {
  lawn: given(() => meadow(home, 0)),
  floor: given(() => meadow(home, 4)),
  // Tall grass that has gone to seed.
  hay: made('hay', 951, 'first', (s, rand) => {
    round(12, 1.9, rand, (x, z) =>
      tuft(s, rand, x, z, 0.98, 0.3, sprite.turf, { dye: 1, splay: 0.5, stray: 0.6 }));
    round(11, 1.8, rand, (x, z, d) =>
      tuft(s, rand, x, z, 1.05, (0.62 + 0.24 * rand()) * (1.1 - 0.3 * d), sprite.tuftB,
      { dye: 1, cards: 3, splay: 0.3, stray: 0.6 }));
    round(9, 1.7, rand, (x, z, d) =>
      tuft(s, rand, x, z, 1.15, (0.82 + 0.3 * rand()) * (1.1 - 0.3 * d), sprite.plume,
      { dye: 1, cards: 2, splay: 0.2, stray: 0.5 }));
    round(3, 1.3, rand, (x, z) =>
      tuft(s, rand, x, z, 0.7, 1.1, sprite.sedge, { dye: 1, cards: 2, splay: 0.12 }));
  }),
  // The turf of the mountains: shorter, with cushions of moss and a few stiff blades.
  sward: made('sward', 953, 'first', (s, rand) => {
    round(18, 1.95, rand, (x, z) =>
      tuft(s, rand, x, z, 0.95, 0.24 + 0.1 * rand(), sprite.turf, { dye: 1, splay: 0.5, stray: 0.6 }));
    round(10, 1.8, rand, (x, z) =>
      tuft(s, rand, x, z, 0.95, 0.34 + 0.2 * rand(), sprite.tuftB,
      { dye: 1, cards: 3, splay: 0.36, stray: 0.6 }));
    round(3, 1.4, rand, (x, z) =>
      tuft(s, rand, x, z, 0.5, 0.75, sprite.sedge, { dye: 1, cards: 2, splay: 0.12 }));
  }),
  // No flowers in it: this lies everywhere under pines, and flowers come in drifts.
  needles: made('needles', 957, 'herbal', (s, rand) => {
    for (const [x, z, size] of [[0.5, 0.4, 2.5], [-0.8, 0.2, 2.2], [0.1, -0.9, 2.1], [1, -0.6, 1.7]])
      lying(s, rand, x, z, size, cut.needlefall, white, 0.25);
    round(3, 1.5, rand, (x, z) =>
      tuft(s, rand, x, z, 0.9, 0.36, cut.moor, { dye: 0.5, splay: 0.4, stray: 0.4 }));
  }),
  moor: made('moor', 961, 'herbal', (s, rand) => {
    round(15, 1.85, rand, (x, z, d) =>
      tuft(s, rand, x, z, 1.24, (0.4 + 0.3 * rand()) * (1.1 - 0.3 * d), cut.moor,
      { dye: 0.45, splay: 0.42, stray: 0.6 }));
    round(5, 1.5, rand, (x, z) =>
      tuft(s, rand, x, z, 1.1, 0.82, cut.moor, { dye: 0.35, cards: 3, splay: 0.16, stray: 0.4 }));
  }),
  cotton: made('cotton', 967, 'herbal',
    (s, rand) => round(6, 1.2, rand,
    (x, z) => tuft(s, rand, x, z, 1.15, 0.5 + 0.2 * rand(), cut.cotton,
    { splay: 0.16, stray: 0.3, dark: 0.78 }))),
  heather: cushion('heather', 971, cut.heather, 0.6),
  ling: cushion('ling', 977, cut.ling, 0.5),
  bilberry: made('bilberry', 983, 'herbal', (s, rand) =>
    round(5, 0.85, rand, (x, z, d) =>
      tuft(s, rand, x, z, 1.1, 0.62 * (1.1 - 0.4 * d), cut.bilberry,
      { cards: 5, splay: 0.42, lean: 0.3, sway: 0.2, dark: 0.6, tint: hue(0.98, 0.92, 0.9) }))),
  daisies: drift('daisies', 1009, 'first', sprite.daisy, { count: 9 }),
  poppies: drift('poppies', 1013, 'first', sprite.poppy, { count: 7, low: 0.42, high: 0.66 }),
  bluebells: drift('bluebells', 1019, 'first', sprite.bell, { count: 9, low: 0.34, high: 0.54 }),
  goldcups: drift('goldcups', 1021, 'herbal', cut.goldcup, { count: 9, low: 0.3, high: 0.5 }),
  windstars: drift('windstars', 1031, 'herbal', cut.windstar, { count: 9, low: 0.24, high: 0.36, wide: 1.2 }),
  fern: made('fern', 12, 'first', (s, rand) => {
    fronds(s, rand, 0, 0, 0.86, 9);
    fronds(s, rand, 0.5, 0.35, 0.52, 6);
  }),
  foxglove: made('foxglove', 1033, 'first', (s, rand) => {
    for (const [x, z, h] of [[0, 0, 1.35], [0.3, 0.22, 1.05], [-0.26, 0.2, 0.86]])
      tuft(s, rand, x, z, h * 0.25, h, sprite.foxglove, { tint: petal, lean: 0.16, dark: 0.7 });
    tuft(s, rand, 0, 0, 0.62, 0.42, sprite.dock, { tint: petal, cards: 3, splay: 0.5 });
  }, false),
  honeybell: made('honeybell', 1039, 'herbal', (s, rand) => {
    for (const [x, z, h] of [[0, 0, 1.24], [0.42, 0.2, 0.96], [-0.26, 0.42, 0.84]])
      tuft(s, rand, x, z, h * 0.56, h, cut.honeybell,
        { tint: hue(1, 0.98, 0.94), lean: 0.14, splay: 0.08, glow: 0.05, dark: 0.72, sway: 0.5 });
  }, false),
  reed: made('reed', 1049, 'herbal',
    (s, rand) => round(5, 0.6, rand,
    (x, z, d) => tuft(s, rand, x, z, 0.8, 1.75 - 0.6 * d - 0.3 * rand(), cut.reed,
    { lean: 0.16, dark: 0.5, sway: 0.6 }))),
  flag: made('flag', 1051, 'herbal',
    (s, rand) => round(4, 0.45, rand,
    (x, z, d) => tuft(s, rand, x, z, 0.82, 0.86 - 0.24 * d, cut.flag,
    { lean: 0.2, splay: 0.1, dark: 0.6, sway: 0.4 }))),
  toadstools: {
    sheet: null,
    drape: false,
    *build() {
      return {
        solid: prop('wild-toadstools', (p) => {
          const rand = random(1061);
          for (const [x, z, h] of [[0, 0, 0.46], [0.26, 0.12, 0.3], [-0.2, 0.2, 0.24], [0.08, -0.26, 0.2],
            [-0.3, -0.12, 0.34]]) toadstool(p, x, 0, z, h, rand() < 0.75);
        }),
      };
    },
  },
  // A raft of water lilies. They lie on the water and never stir more than it does.
  lilies: {
    sheet: null,
    drape: false,
    *build() {
      return {
        solid: prop('wild-lilies', (p) => {
          const rand = random(1069);
          round(11, 1.9, rand, (x, z) => {
            const r = 0.26 + 0.26 * rand();
            p(pad, [0x346a40, 0x427c46, 0x5c8642, 0x7a6a42][Math.floor(rand() * 3.4)], x, 0.02 + 0.02 * rand(), z,
              r, 1, r, 0, rand() * tau, 0, -1);
          });
          waterlily(p, 0.3, -0.2, 0.3, 0xffe6ee);
          waterlily(p, -1, 0.7, 0.25, 0xffd0e2);
          waterlily(p, 0.7, 1.2, 0.17, 0xfff2ea);
        }),
      };
    },
  },
  // Bellwick Barley: two metres of standing corn. Its ears all nod the way of the wind.
  barley: standing(made('barley', 1063, 'herbal', (s, rand) => {
    const card = (x, z, w, h, turn, tip, dark) => {
      const own = hue(0.8, 0.76, 0.72).multiplyScalar(0.9 + rand() * 0.2);
      s.card(vec(x, -0.05, z), vec(Math.cos(turn) * w, 0, Math.sin(turn) * w), vec(0.12 * h, h, tip * h),
        cut.barley, {
        sway: [0, h * 0.7],
        normal: (n) => n.set(0.1, 1, 0.1).normalize(),
        shade: (q, n, t) => own.clone().multiplyScalar(dark + (1.12 - dark) * t),
      });
    };
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 2; i++)
        card(-0.52 + i * 1.04 + (rand() - 0.5) * 0.2, -0.72 + k * 0.48 + (rand() - 0.5) * 0.14, 1.24,
        1.16 + rand() * 0.2, (rand() - 0.5) * 0.5, (rand() - 0.5) * 0.12, 0.62);
    for (let k = 0; k < 4; k++)
      card(-0.8 + k * 0.54, (rand() - 0.5) * 0.5, 1.2, 1.12 + rand() * 0.16, Math.PI / 2 - 0.3 - rand() * 0.5,
      0, 0.6);
  }), 'barley', (s) => {
    for (const turn of [0.1, 1.5]) upright(s, 0, 0, 2.3, 1.3, turn, cut.barley, -0.05, hue(0.84, 0.8, 0.74));
  }),
  // The Sunwheel: taller than a man, and always looking to the sun.
  sunwheel: standing(made('sunwheel', 1069, 'herbal', (s, rand) => {
    for (const [x, z, high, wide] of [[0, 0, 2.2, 1.02], [0.52, -0.36, 1.66, 0.78]]) {
      const nod = 0.2;
      s.stem([[x, -0.1, z, 0.062, 0.6], [x + 0.03, high * 0.5, z + 0.02, 0.05, 0.9],
        [x, high * 0.94, z, 0.042, 1.1], [x, high, z + 0.1, 0.036, 1.1]], 4, cut.sunleaf,
        hue(1.05, 1.1, 0.8));
      for (let i = 0; i < 8; i++) {
        const a = i * golden + rand() * 0.4,
          y = high * (0.14 + 0.095 * i),
          long = (0.96 - 0.07 * i) * (0.9 + rand() * 0.3),
          out = vec(Math.cos(a), 0, Math.sin(a));
        s.card(vec(x + out.x * 0.02, y, z + out.z * 0.02), vec(-out.z, 0, out.x).multiplyScalar(long * 0.86),
          out.clone().multiplyScalar(long * 0.9).setY(long * 0.85), cut.sunleaf, {
          steps: 3, sag: long * 0.98, sway: [0, 0.16],
          normal: (n) => n.set(out.x * 0.3, 1, out.z * 0.3).normalize(),
          shade: (q, n, t) => new T.Color().setScalar(0.72 + 0.3 * t),
        });
      }
      // The disc, its green back a finger behind it, and between them a few cards that give it a body.
      for (const [back, art, size] of [[0, cut.sunwheel, 1], [0.05, cut.calyx, 0.94]]) {
        const w = wide * size;
        s.card(vec(x, high - w * 0.42 + nod * 0.4 * w, z + 0.16 - back + nod * w * 0.42), vec(w, 0, 0),
          vec(0, w * Math.cos(nod), -w * Math.sin(nod)), art, {
          sway: [0.1, 0.1], glow: back ? 0 : 0.03,
          normal: (n) => n.set(0, 0.5, back ? 0.2 : 0.9).normalize(),
          shade: () => white,
        });
      }
    }
  }, false), 'sunwheel', (s) => {
    for (const [x, z, high, wide] of [[0, 0, 2.2, 1.02], [0.52, -0.36, 1.66, 0.78]]) {
      upright(s, x, z, 0.8, high * 0.82, 0.3 + x, cut.sunleaf, 0, hue(0.8, 0.86, 0.66));
      upright(s, x, z + 0.16, wide, wide, 0, cut.sunwheel, high - wide * 0.4, white);
    }
  }),
};
