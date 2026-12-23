import * as outfit from './outfit.js';
import { arsenal, board, disc, reflect } from './armoury.js';
import { bind, bones } from './attire.js';
import { arch, bleed, outline } from './brushwork.js';
import { flapPins, pattern, skirtPins } from './drapery.js';
import { footwear } from './footwear.js';
import { brushed, folio, furrier, stuff } from './forge.js';
import { lit } from './garments.js';
import { mount, relief, tracing } from './ornaments.js';
import { horn, peak, quill, saddle, scaled, shag } from './pauldrons.js';
import { cast, fringe, loft, slate, track } from './plating.js';
import { both, cap, lock, plait, ring, seat, setting } from './portraits.js';
import { ball } from './sculpt.js';
import {
  add,
  blade,
  bodice,
  cord,
  cross,
  curve,
  ease,
  fade,
  gown,
  hand,
  handFrame,
  legging,
  look,
  mix,
  panel,
  plaque,
  sleeve,
  unit,
  weave,
  within,
} from './tailor.js';
import { cell, paint } from './wardrobe.js';

const { sin, cos, PI, abs, hypot, min, max, sign } = Math;
const lerp = (a, b, t) => a + (b - a) * t;

// Heraldry, drawn from one half and mirrored.
const badge = {
  fill: [
    'M0 -52Q42 -54 50 -10Q50 18 28 28L22 54L10 42L0 56Z',
    'M44 -22Q94 -34 88 -88Q120 -30 82 10Q60 22 46 12Z',
    'M20 40Q52 58 44 112Q18 90 8 54Z',
  ],
  cut: ['M12 -12L38 -22Q38 4 18 6Z', 'M0 14L9 28L0 30Z'],
};

// ——— Paint ———
const { rich } = folio('orc');
// ——— The hero of the menu, unwrapped ———
// The red of old cloth. The game is lit more warmly than the painting, so it is mixed a little duller.
const blood = 0x74392e;
// Players and the captains of a town wear all of this. Enemies and working folk keep the common outfit.
const heroic = (kit) => kit.hero || (!kit.look && kit.style === 'plate');
// Points are in pixels of the picture. Bare iron counts as trim along every edge, by the share below, so that
// better gear can tint it.
const swatches = {
  iron: ['base', 'iron', [960, 628, 36, 34], { scale: 1.7 }],
  edge: ['trim', 'raw', [926, 186, 46, 9]],
  leather: ['base', 'leather', [1046, 248, 32, 12], { force: 0.7 }],
  strap: ['accent', 'leather', [1046, 248, 32, 12], { force: 0.7 }],
  hide: ['base', 'hide', [1079, 440, 12, 60], { force: 0.7 }],
  dark: ['accent', 'hide', [1079, 440, 12, 60], { force: 0.7 }],
  red: ['base', 'crimson', [1100, 524, 44, 50], { force: 0.6 }],
  skin: ['base', 'green', [948, 246, 32, 42], { force: 0.5 }],
};
const grained = (e, ...names) => {
  for (const name of names) e.grain(...swatches[name]);
};
// Iron keeps its painted colours in every tier. Better gear shows in the inlaid lines and the stones.
const forged = { dye: 'iron', trim: 0, gain: 1.02, pure: 0.1 };
const chance = (seed) => (i) => abs(sin(i * 12.9 + seed * 4.1) * 43.7) % 1;
// Where the painting shows bare iron and nothing else, as [x, y, width, height].
const sheets = [
  [955, 622, 40, 38], [1003, 620, 36, 40], [975, 118, 36, 32], [1212, 98, 28, 28], [1030, 455, 24, 26],
  [985, 384, 26, 28], [958, 726, 26, 20],
];
// Cover part of a cell with iron from the painting, one patch fading into the next.
const ironed = (e, [x, y, w, h], size, seed, options) => {
  const at = chance(seed),
    [n, m] = [w, h].map((long) => max(1, Math.round((long / size) * 1.35)));
  for (let i = 0; i < n * m; i++) {
    const [sx, sy, sw, sh] = sheets[Math.floor(at(i) * sheets.length)],
      spot = [
        x + ((w - size) * (i % n)) / max(1, n - 1), y + ((h - size) * Math.floor(i / n)) / max(1, m - 1),
      ];
    e.lay([[[sx, sy], [sx + sw, sy]], [[sx, sy + sh], [sx + sw, sy + sh]]], {
      ...forged,
      to: [...spot, size, size],
      even: 0.7,
      turned: at(i + 30) > 0.5,
      feather: [0, 1, 2, 3].map(() => size * 0.3),
      ...options,
    });
  }
};
// A loose polygon of about `r` around a spot: the face that one blow of the hammer left.
const facet = (at, i, x, y, r) => {
  const corners = [0, 1, 2, 3, 4].map((k) => {
    const turn = (k + 0.5 * at(i * 5 + k)) * 1.257,
      far = r * (0.6 + 0.6 * at(i * 7 + k * 3));
    return `${x + far * 1.3 * cos(turn)} ${y + far * sin(turn)}`;
  });
  return `M${corners.join('L')}Z`;
};
// Hammered iron: faces that catch the light one by one, scars with a bright lower lip, pits and rust.
const beaten = (e, seed, { box = [0, 0, e.w, e.h], size = 1, scars = 1, stains = 1 } = {}) => {
  const at = chance(seed),
    [x0, y0, w, h] = box,
    n = Math.round((w * h) / (900 * size * size)),
    spot = (i) => [x0 + w * at(i), y0 + h * at(i + 211)];
  for (let i = 0; i < n; i++) {
    const [x, y] = spot(i),
      r = (9 + 13 * at(i + 57)) * size,
      light = at(i + 23) > 0.52;
    e.soft(facet(at, i, x, y, r), light ? 0.86 : 0, { blur: 3, alpha: light ? 0.16 : 0.26 });
  }
  const patch = (k, m, r) => Array.from({ length: m }, (_, i) => {
    const [x, y] = spot(i * 3 + k);
    return facet(at, i + k, x, y, r * (0.6 + 0.7 * at(i + k)));
  }).join('');
  e.stain(patch(301, max(2, n * 0.1), 17 * size), 'rust', { blur: 12, alpha: 0.75 * stains });
  e.stain(patch(401, max(2, n * 0.08), 20 * size), 'sky', { blur: 16, alpha: 0.5 * stains });
  for (let i = 0; i < n * 0.34 * scars; i++) {
    const [x, y] = spot(i + 97),
      long = (5 + 17 * at(i + 90)) * size,
      half = long / 2,
      way = `M${x} ${y}l${half} ${long * (at(i + 11) - 0.5)}l${half} ${long * (at(i + 13) - 0.6)}`;
    e.line(way, 0.03, 1.9 * size, 0.75);
    e.within([0.5, 1.5 * size], () => e.line(way, 0.9, 1.1 * size, 0.6));
  }
  for (let i = 0; i < n * 0.2 * scars; i++) {
    const [x, y] = spot(i + 157),
      r = (1.4 + 1.8 * at(i + 71)) * size;
    e.line(`M${x} ${y}h0.1`, 0.02, 2 * r, 0.85);
    e.line(`M${x - r} ${y + r * 0.7}q${r} ${r} ${2 * r} 0`, 0.92, size, 0.7);
  }
};
// The border of a plate, `[top, right, bottom, left]` broad in pixels, 0 where it has none. It was hammered
// flat length by length and cracked between them. Its edges are worn bright, blows have bitten into them, and
// what it frames lies in its shadow.
const shades = { top: 0.8, right: 0.66, bottom: 0.6, left: 0.73 };
const bevelled = (e, wide, seed, { cover = 1, long = 34, size = 1, bites = 1 } = {}) => {
  const { w, h } = e,
    at = chance(seed),
    [top, right, bottom, left] = wide,
    [x0, x1] = [left || -9, right ? w - right : w + 9],
    [y0, y1] = [top || -9, bottom ? h - bottom : h + 9],
    [o0, o1] = [left ? 0 : -9, right ? w : w + 9],
    [p0, p1] = [top ? 0 : -9, bottom ? h : h + 9];
  const seam = `M${x0} ${y0}H${x1}V${y1}H${x0}Z`;
  e.clip(seam, () => {
    e.soft(seam, 0, { width: 15 * size, blur: 13 * size, alpha: 0.95 });
    e.line(seam, 0.02, 7 * size, 0.9);
  });
  // Every side has a point for its share `t` along it and `d` from its outer edge to its inner one.
  const runs = {
    top: top && ((t, d) => [lerp(lerp(o0, x0, d), lerp(o1, x1, d), t), lerp(p0, y0, d)]),
    bottom: bottom && ((t, d) => [lerp(lerp(o0, x0, d), lerp(o1, x1, d), t), lerp(p1, y1, d)]),
    left: left && ((t, d) => [lerp(o0, x0, d), lerp(lerp(p0, y0, d), lerp(p1, y1, d), t)]),
    right: right && ((t, d) => [lerp(o1, x1, d), lerp(lerp(p0, y0, d), lerp(p1, y1, d), t)]),
  };
  Object.entries(runs).forEach(([side, spot], s) => {
    if (!spot) return;
    const span = side === 'top' || side === 'bottom' ? w : h,
      n = max(2, Math.round(span / (long * size))),
      p = (t, d) => spot(t, d).map((v) => v.toFixed(1)).join(' '),
      cuts = Array.from({ length: n + 1 }, (_, i) => (i % n ? (i + 0.8 * at(i + s * 40) - 0.4) / n : i / n));
    cuts.slice(1).forEach((t, i) => {
      const from = cuts[i],
        face = `M${p(from, 0)}L${p(t, 0)}L${p(t, 1)}L${p(from, 1)}Z`,
        tone = shades[side] + 0.2 * (at(i + s * 17 + 5) - 0.5);
      if (cover === 1) e.fill(face, tone);
      else e.soft(face, tone, { blur: 1, alpha: cover });
      // Brushed from its worn outer edge down to the seam.
      e.soft(`M${p(from, 1)}L${p(t, 1)}`, 0, { width: 5 * size, blur: 7 * size, alpha: 0.6 });
      e.soft(`M${p(from, 0.3)}L${p(t, 0.3)}`, 1, { width: 4 * size, blur: 7 * size, alpha: 0.4 });
      const spill = facet(at, i + s * 9, ...spot(lerp(from, t, 0.2 + 0.5 * at(i + s * 31)), 0.55), 7 * size);
      e.soft(spill, at(i + s * 3) > 0.5 ? 0.95 : 0.1, { blur: 3, alpha: 0.28 });
      if (i === n - 1) return;
      const crack = `M${p(t, 0)}L${p(t + (0.35 * (at(i + s * 23) - 0.5)) / n, 0.55)}L${p(t, 1)}`;
      const deep = at(i + s * 71) > 0.35 ? 1 : 0.4;
      e.line(crack, 0.03, 1.7 * size, 0.85 * deep);
      e.within([1.5 * size, size], () => e.line(crack, 1, 1.1 * size, 0.6 * deep));
    });
    e.line(`M${p(0, 0.09)}L${p(1, 0.09)}`, 1, 2.2 * size, 0.85);
    e.line(`M${p(0, 1)}L${p(1, 1)}`, 0.92, 1.5 * size, 0.75);
    const m = Math.round(n * 0.45 * bites);
    for (let i = 0; i < m; i++) {
      const t = (i + at(i + s * 51)) / m,
        half = ((3 + 4 * at(i + s * 11)) * size) / span,
        deep = 0.14 + 0.16 * at(i + s * 37),
        [a, b] = [`${p(t - half * 0.3, deep)}L${p(t + half * 0.4, deep * 0.8)}`, p(t + half, -0.1)];
      e.fill(`M${p(t - half, -0.1)}L${a}L${b}Z`, 0.05);
      e.line(`M${a}L${b}`, 1, 1.3 * size, 0.9);
    }
  });
  // The corners were folded over one another.
  for (const [a, b, fold] of [
    [top, left, `M${o0} ${p0}L${x0} ${y0}`], [top, right, `M${o1} ${p0}L${x1} ${y0}`],
    [bottom, left, `M${o0} ${p1}L${x0} ${y1}`], [bottom, right, `M${o1} ${p1}L${x1} ${y1}`],
  ])
    if (a && b) {
      e.line(fold, 0.04, 2.4 * size, 0.8);
      e.within([-1.4 * size, -0.6 * size], () => e.line(fold, 1, 1.4 * size, 0.85));
    }
  e.stain(seam, 'rust', { width: 6 * size, blur: 10 * size, alpha: 0.5 });
  // The border is made of the second dye, which is iron on leather as well.
  const art = e.flush(),
    { width, height } = e.light.canvas;
  for (let i = 0; i < width * height; i++) {
    const [x, y] = [(i % width) - bleed, Math.floor(i / width) - bleed];
    if (x < x0 || x > x1 || y < y0 || y > y1) art[i * 4 + 3] = 0;
  }
};
// A line of inlay just inside a border. Better gear shows here.
const veined = (e, [top, right, bottom, left], far = 7) => {
  const [x0, y0] = [left ? left + far : -9, top ? top + far : -9],
    [x1, y1] = [right ? e.w - right - far : e.w + 9, bottom ? e.h - bottom - far : e.h + 9];
  e.line(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`, 0.5, 1.8, 1, 'trim');
};
// The sharp fold down the middle of a plate.
const ridged = (e, x, y0, y1, seed = 1) => {
  const at = chance(seed),
    bend = [0.3, 0.55, 0.8].map((t, i) => `L${x + 3 * (at(i) - 0.5)} ${lerp(y0, y1, t)}`).join(''),
    way = `M${x} ${y0}${bend}L${x} ${y1}`;
  e.within([-5, 0], () => e.soft(way, 0, { width: 7, blur: 9, alpha: 0.6 }));
  e.within([7, 0], () => e.soft(way, 1, { width: 10, blur: 12, alpha: 0.3 }));
  e.line(way, 1, 2.2, 0.95);
};
// Iron that has seen a hundred fights: rust, cold light, and scars with one bright lip.
const scarred = (e, seed, n = 12) => {
  const at = chance(seed),
    blots = (k, m, r) =>
      Array.from(
        { length: m },
        (_, i) => `M${e.w * at(i + k)} ${e.h * at(i + k + 9)}h${r}v${r * 0.7}h${-r}Z`,
      );
  e.stain(blots(3, 5, 22).join(''), 'rust', { blur: 26, alpha: 0.8 });
  e.stain(blots(40, 4, 26).join(''), 'sky', { blur: 30, alpha: 0.6 });
  for (let i = 0; i < n; i++) {
    const long = 8 + 24 * at(i + 90),
      way = `M${e.w * at(i + 50)} ${e.h * at(i + 70)}l${long} ${long * (at(i + 11) - 0.6)}`;
    e.line(way, 0.06, 2.2, 0.7);
    e.within([0.4, 1.6], () => e.line(way, 0.92, 1.2, 0.7));
  }
};
const mottledHide = (e, seed) => {
  const at = chance(seed);
  for (let i = 0; i < 16; i++) {
    const way = `M${e.w * at(i)} ${e.h * at(i + 20)}l${20 * at(i + 40) - 10} ${12 * at(i + 60)}`;
    e.line(way, i % 2 ? 0.1 : 0.85, 1.4, 0.4);
  }
};

// Bare muscle, olive green. A furrow has a soft shadow and a sharper core, and a muscle swells into the
// light, brightest on its upper side.
const bare = { dye: 'green', trim: 0 };
const furrow = (e, d, width = 6, deep = 1) => {
  e.soft(d, 0.08, { width, blur: width * 1.6, alpha: 0.6 * deep });
  e.soft(d, 0, { width: 2, blur: 3, alpha: 0.55 * deep });
};
const oval = (rx, ry, k, dy) => {
  const half = `${rx * k} ${ry * k} 0 1 0`;
  return `M${-rx * k} ${dy}a${half} ${2 * rx * k} 0a${half} ${-2 * rx * k} 0Z`;
};
const swell = (e, x, y, rx, ry, turn = 0, light = 0.5) => e.within([x, y, 1, 1, turn], () => {
  e.soft(oval(rx, ry, 0.82, 0), 0.76, { blur: ry * 0.6, alpha: light });
  e.soft(oval(rx, ry, 0.42, -ry * 0.32), 0.88, { blur: ry * 0.5, alpha: light * 0.8 });
});
// Warm blood shows through the skin, dark specks lie on it and old scars cross it.
const mottled = (e, seed) => {
  const at = chance(seed),
    spots = (k, m, r) => Array.from(
      { length: m },
      (_, i) => facet(at, i + k, e.w * at(i + k), e.h * at(i + k + 9), r * (0.6 + at(i + k + 5))),
    ).join(''),
    many = (e.w * e.h) / 5200;
  e.stain(spots(5, many, 7), 'skin', { blur: 12, alpha: 0.15 });
  e.stain(spots(61, many * 0.7, 5), 'crimson', { blur: 8, alpha: 0.18 });
  for (let i = 0; i < many * 5; i++)
    e.line(`M${e.w * at(i)} ${e.h * at(i + 80)}h0.1`, i % 3 ? 0.12 : 0.85, 1.2 + at(i + 50), 0.4);
};
const scar = (e, d) => {
  e.line(d, 0.1, 3, 0.7);
  e.within([0.8, 1.4], () => e.line(d, 0.9, 1.6, 0.8));
  e.stain(d, 'crimson', { width: 6, blur: 5, alpha: 0.6 });
};
// Two lengths of cloth sewn together: a sunken line with stitches along one side.
const seamed = (e, d) => {
  e.soft(d, 0, { width: 6, blur: 7, alpha: 0.7 });
  e.line(d, 0.03, 1.8, 0.75);
  e.within([1.8, 0], () => e.line(d, 0.95, 1.1, 0.5));
  e.within([-4.5, 0], () => e.stitches(d, 0.75));
};
// What cloth picks up on the road: dark blots with a pale rim, more of them the lower it hangs.
const soiled = (e, seed, n, stuffed = 'hide') => {
  const at = chance(seed);
  const blots = Array.from({ length: n }, (_, i) => {
    const [x, y, r] = [e.w * at(i), e.h * at(i + 31) ** 0.6, 7 + 15 * at(i + 57)];
    return `M${x - r} ${y}q${r * 0.3} ${-r} ${r} ${-r * 0.7}t${r} ${r * 0.8}`
      + `q${-r * 0.4} ${r} ${-r} ${r * 0.7}t${-r} ${-r * 0.8}Z`;
  }).join('');
  e.stain(blots, stuffed, { blur: 16, alpha: 0.5 });
  e.soft(blots, 0, { blur: 14, alpha: 0.22 });
};
// Folds drawn as the painting does them, [x, y, how far across, how far down, bow, width]: a furrow that
// thins toward both ends, with a lit lip along it.
const creased = (e, list, force = 1) => {
  const sliver = ([x, y, dx, dy, bow], from, to) => {
    const long = hypot(dx, dy),
      at = (out) => `${x + dx / 2 - (dy / long) * out * 2} ${y + dy / 2 + (dx / long) * out * 2}`;
    return `M${x} ${y}Q${at(bow + from)} ${x + dx} ${y + dy}Q${at(bow + to)} ${x} ${y}Z`;
  };
  for (const fold of list) {
    const w = fold[5];
    e.soft(sliver(fold, -0.3 * w, 0.45 * w), 0, { blur: w * 0.9, alpha: 0.85 * force });
    e.soft(sliver(fold, -1.05 * w, -0.4 * w), 1, { blur: w * 0.8, alpha: 0.55 * force });
  }
  const all = (from, to) => list.map((fold) => sliver(fold, from * fold[5], to * fold[5])).join(''),
    c = e.light;
  c.globalAlpha = 0.6 * force;
  e.fill(all(0, 0.2), 0.05, null);
  c.globalAlpha = 0.45 * force;
  e.fill(all(-0.32, -0.2), 0.97, null);
  c.globalAlpha = 1;
};
// A vein stands out from the muscle beneath.
const vein = (e, d) => {
  e.within([1.4, 1.2], () => e.line(d, 0.14, 2.2, 0.4));
  e.line(d, 0.78, 1.8, 0.5);
};
// The chest cell ends at the belt. Its middle is the front, and both sides meet along the spine.
rich('bone-chest', 512, 288, (e) => {
  grained(e, 'skin');
  e.wash('base', 0.58, 0.64, 0.64, 0.6);
  mottled(e, 2);
  e.halves(256, () => {
    // Two broad slabs of chest, and fingers of muscle that lace over the ribs.
    swell(e, 48, 88, 46, 44, -0.12, 0.6);
    swell(e, 74, 66, 26, 26, -0.4, 0.35);
    for (const [i, y] of [150, 172, 195, 218].entries()) swell(e, 92 - 5 * i, y, 19, 9, -0.7, 0.55);
    // The slanting muscle between the ribs and the hip.
    swell(e, 66, 246, 20, 30, 0.25, 0.4);
  });
  // The belly comes from the painting.
  e.lay(
    [
      [[1138.5, 229], [1150, 229], [1164, 233], [1180, 243]],
      [[1138.5, 249], [1152, 249], [1166, 252], [1183, 258]],
      [[1138.5, 262], [1152, 267], [1166, 273], [1184, 281]],
    ],
    {
      ...bare,
      to: [256, 140, 76, 76],
      vs: [0, 0.52, 1],
      mirror: 256,
      even: 0.2,
      gain: 1.05,
      pure: 0.3,
      feather: [0, 12, 26, 16],
    },
  );
  e.halves(256, () => {
    for (const y of [160, 196, 226, 256]) swell(e, 24, y, 21, 14, 0, 0.7);
    furrow(e, 'M0 60V292', 6);
    furrow(e, 'M2 130Q46 148 88 122Q104 106 108 74', 9);
    for (const [y, a] of [[179, 0.6], [212, 1], [241, 1]]) furrow(e, `M2 ${y}Q24 ${y + 6} 46 ${y - 5}`, 5, a);
    furrow(e, 'M50 142Q56 190 46 288', 6, 0.9);
    for (const [i, y] of [150, 172, 195, 218].entries())
      furrow(e, `M${72 - 4 * i} ${y + 17}Q${94 - 4 * i} ${y + 7} ${112 - 5 * i} ${y - 15}`, 5, 0.8);
    furrow(e, 'M112 96Q124 170 96 262', 9, 0.8);
  });
  // The back: a deep groove between two columns, the shoulder blades and the broad muscle below them.
  e.back(() => {
    swell(e, 46, 38, 38, 16, 0.3, 0.5);
    swell(e, 70, 92, 38, 26, 0.4, 0.55);
    swell(e, 104, 140, 22, 30, 0.3, 0.45);
    swell(e, 76, 196, 36, 52, 0.1, 0.5);
    for (const y of [124, 166, 208, 250]) swell(e, 20, y, 14, 24, 0, 0.5);
    furrow(e, 'M0 14V292', 12);
    furrow(e, 'M38 282Q42 198 48 148Q42 130 32 116', 7);
    furrow(e, 'M18 30Q48 60 100 54', 7);
    furrow(e, 'M36 118Q74 132 106 108Q124 86 106 56', 9);
    furrow(e, 'M122 116Q138 180 104 264', 9);
  });
  for (const d of ['M300 70l30 22', 'M176 96l16 34', 'M428 66l36 40', 'M196 206l20 18', 'M350 190l16 22'])
    scar(e, d);
});
// From the top of the shoulder to the wrist: inner seam, front, outer side and back.
rich('bone-arm', 256, 240, (e) => {
  grained(e, 'skin');
  e.wash('base', 0.46, 0.5, 0.48, 0.42);
  mottled(e, 5);
  // The cap of the shoulder, in three strands that meet halfway down the arm.
  swell(e, 128, 74, 50, 50, 0, 0.5);
  swell(e, 88, 80, 20, 44, -0.25, 0.4);
  swell(e, 168, 80, 20, 44, 0.25, 0.4);
  // Biceps in front, two heads behind, and the muscle that runs down into the forearm.
  swell(e, 62, 150, 34, 42, 0.05, 0.6);
  swell(e, 186, 146, 28, 42, 0, 0.5);
  swell(e, 226, 144, 20, 40, 0, 0.4);
  swell(e, 116, 176, 18, 34, 0.1, 0.4);
  e.lay(
    [
      [[944, 238], [958, 232], [974, 226], [990, 218], [1003, 212]],
      [[941, 256], [956, 253], [972, 250], [988, 246], [1003, 240]],
      [[938, 276], [954, 278], [972, 278], [988, 276], [1000, 270]],
    ],
    {
      ...bare,
      to: [16, 112, 96, 76],
      turned: true,
      even: 0.45,
      gain: 0.95,
      pure: 0.25,
      feather: [20, 20, 22, 20],
    },
  );
  furrow(e, 'M66 34Q74 92 112 128Q128 138 144 128Q182 92 190 34', 7);
  furrow(e, 'M106 40Q110 96 124 128M150 40Q146 96 132 128', 4, 0.5);
  furrow(e, 'M104 130Q106 176 92 206', 6);
  furrow(e, 'M150 130Q152 172 144 206', 7);
  furrow(e, 'M206 104Q210 150 204 190', 6);
  furrow(e, 'M22 108Q18 160 34 198', 6);
  furrow(e, 'M30 200Q62 212 98 202', 6, 0.8);
  furrow(e, 'M150 206Q186 196 226 204', 7, 0.8);
  vein(e, 'M54 108Q48 130 62 146T56 190Q60 206 74 222');
  vein(e, 'M62 146Q78 158 78 178');
  vein(e, 'M122 150Q112 170 118 196');
  vein(e, 'M88 60Q98 84 96 104');
  for (const d of ['M150 62l22 18', 'M176 152l14 24', 'M44 168l22 10']) scar(e, d);
});
rich('bone-thigh', 224, 176, (e) => {
  grained(e, 'skin');
  e.wash('base', 0.4, 0.52, 0.5, 0.3);
  mottled(e, 8);
  swell(e, 56, 56, 42, 40, 0, 0.5);
  swell(e, 116, 58, 24, 44, 0, 0.45);
  swell(e, 172, 60, 40, 44, 0, 0.45);
  e.lay(
    [
      [[988, 505], [1010, 503], [1035, 503], [1060, 505], [1078, 512]],
      [[986, 525], [1008, 527], [1032, 527], [1056, 530], [1078, 535]],
      [[990, 540], [1005, 540], [1022, 538], [1050, 555], [1074, 570]],
    ],
    {
      ...{ ...bare, to: [4, 26, 106, 66], turned: true },
      ...{ even: 0.4, pure: 0.2, gain: 0.95, feather: [22, 18, 22, 18] },
    },
  );
  furrow(e, 'M92 16Q104 60 88 100', 7);
  furrow(e, 'M136 16Q140 60 134 100', 7);
  furrow(e, 'M208 16Q206 60 212 100', 7, 0.8);
  // The calf is bound in leather straps.
  e.grain(...swatches.dark);
  e.fill('M-9 108H233V185H-9Z', 0.34, 'accent');
  for (const y of [118, 134, 150, 166]) {
    e.soft(`M-6 ${y + 13}H230`, 0, { width: 6, blur: 6, alpha: 0.9 });
    e.line(`M-6 ${y + 2}Q112 ${y - 5} 230 ${y + 2}`, 0.85, 2, 0.6, 'accent');
  }
});
// The back of a fist is above, four fingers and the thumb below. A finger is painted from its back to its
// palm.
rich('bone-fist', 250, 180, (e) => {
  grained(e, 'skin');
  e.wash('base', 0.48, 0.52, 0.48, 0.46);
  // Knuckles, with a hollow between each two and a faint cord behind each.
  e.soft('M-9 112H259', 0.06, { width: 8, blur: 10, alpha: 0.7 });
  for (let i = 0; i < 6; i++) {
    const x = 50 * i;
    e.soft(`M${x} 62V108`, 0.06, { width: 6, blur: 9, alpha: 0.7 });
    e.soft(`M${x + 25} 24Q${x + 23} 50 ${x + 25} 78`, 0.8, { width: 6, blur: 9, alpha: 0.45 });
    swell(e, x + 25, 92, 17, 12, 0, 0.7);
    for (const y of [87, 92, 97]) e.line(`M${x + 15} ${y}Q${x + 25} ${y + 3} ${x + 35} ${y}`, 0.1, 1.2, 0.3);
  }
  for (let i = 0; i < 5; i++)
    e.within([50 * i, 113.5], () => {
      e.fill('M0 0H50V74H0Z', { stops: [[0, 0.56], [1, 0.44]], y0: 0, y1: 66 });
      e.soft('M50 -4V74', 0.06, { width: 22, blur: 16, alpha: 0.7 });
      e.soft('M12 -4V74', 0.8, { width: 10, blur: 10, alpha: 0.35 });
      for (const y of [18, 40]) {
        for (const d of [-3, 0, 3]) e.line(`M-4 ${y + d}Q12 ${y + d + 2} 24 ${y + d - 1}`, 0.1, 1.2, 0.35);
        e.soft(`M-4 ${y - 9}H22`, 0.84, { width: 6, blur: 7, alpha: 0.5 });
      }
      // A thick pale nail.
      e.fill('M-9 50H9Q14 58 8 66H-9Z', 0.66);
      e.stain('M-9 50H9Q14 58 8 66H-9Z', 'fur', { blur: 2, alpha: 0.9 });
      e.line('M-9 50H9Q14 58 8 66', 0.08, 1.8, 0.8);
      e.line('M-9 53H8', 0.95, 1.4, 0.6);
    });
});

// Women lace on a bodice of hide, with plates of iron over the breast and fur along its upper edge.
rich('bone-bodice', 320, 128, (e) => {
  grained(e, 'iron', 'edge');
  e.grain(...swatches.strap);
  e.wash('accent', 0.44, 0.5, 0.4, 0.3);
  for (const x of [18, 54, 266, 302]) e.soft(`M${x} -6V134`, 0, { width: 5, blur: 7, alpha: 0.8 });
  const cup = 'M0 4Q42 -4 72 6Q86 34 72 64Q48 88 14 78L0 64Z';
  e.halves(160, () => {
    e.soft(cup, 0, { width: 10, blur: 10, alpha: 1 });
    e.fill(cup, lit(0.62, 0.46, 0.28, 0, 84), 'base');
    e.line(cup, 0.62, 7, 1, 'trim');
    e.line('M4 8Q42 1 68 10', 0.95, 2, 0.8, 'trim');
    for (const [x, y] of [[56, 15], [66, 40], [48, 68], [18, 68]]) e.rivet(x, y, 3.6);
  });
  for (let y = 84; y < 128; y += 14) {
    e.line(`M146 ${y}L174 ${y + 10}M174 ${y}L146 ${y + 10}`, 0.72, 3, 0.9, 'accent');
    e.rivet(142, y + 2, 2.6);
    e.rivet(178, y + 2, 2.6);
  }
});

// The scarf, the strap and the belt.
// Laid out around the neck from the spine, with its rolled edge above and its torn one below. In front every
// fold runs down to the lowest point, and on the shoulders they bunch together.
const drawn = (x, t) => {
  const near = (at, wide) => Math.exp(-(((x - at) / wide) ** 2)),
    wander = 0.045 * sin((x / 512) * 4 * PI + t * 9) + 0.03 * sin((x / 512) * 10 * PI + t * 21),
    y = t + wander + 0.2 * t * near(214, 70) - 0.12 * near(330, 60);
  return 160 * (0.5 + (y - 0.5) * (1 - 0.3 * near(124, 34) - 0.3 * near(392, 34)));
};
rich('bone-scarf', 512, 160, (e) => {
  grained(e, 'red');
  e.wash('base', 0.5, 0.74, 0.7, 0.62, 0.46);
  const cloth = { dye: 'crimson', trim: 0, even: 0.25, gain: 1.05, pure: 0.5 };
  e.lay(
    [
      [[1046, 128], [1060, 146], [1073, 156]],
      [[1047, 160], [1060, 172], [1074, 178]],
      [[1028, 186], [1048, 198], [1070, 200]],
      [[1040, 226], [1050, 234], [1066, 218]],
    ],
    { ...cloth, to: [150, 0, 104, 160], feather: [30, 0, 24, 20] },
  );
  e.lay(
    [
      [[1099, 163], [1118, 160], [1138, 150]],
      [[1099, 178], [1116, 172], [1134, 162]],
      [[1099, 196], [1112, 186], [1126, 174]],
    ],
    { ...cloth, to: [250, 0, 100, 130], feather: [24, 0, 30, 40] },
  );
  // The folds begin and end somewhere along the way, and what crosses the spine goes on at the other end.
  const at = chance(23);
  const bunched = Array.from({ length: 46 }).flatMap((_, i) => {
    const t = 0.04 + 0.86 * ((i % 13) / 12) + 0.06 * (at(i) - 0.5),
      from = 512 * at(i + 20),
      long = 60 + 130 * at(i + 60),
      [y0, y1, y2] = [0, 0.5, 1].map((k) => drawn((from + long * k) % 512, t));
    return (from + long > 512 ? [from, from - 512] : [from]).map(
      (x) => [x, y0, long, y2 - y0, y1 - (y0 + y2) / 2, 5 + 8 * at(i + 80)],
    );
  });
  creased(e, bunched);
  // Threadbare spots and loose threads.
  for (let i = 0; i < 60; i++)
    e.line(`M${512 * at(i + 3)} ${160 * at(i + 91)}l${9 * at(i) - 4} ${5 + 7 * at(i + 7)}`, i % 2, 1.2, 0.35);
  // The torn edge is worn thin: pale threads over a dark hem.
  e.soft('M-6 158H518', 0, { width: 26, blur: 18, alpha: 0.5 });
  let [dark, pale] = ['', ''];
  for (let i = 0; i < 90; i++) {
    const [x, y] = [512 * at(i + 7), 136 + 20 * at(i + 3)],
      way = `l${7 * at(i + 11) - 3.5} ${10 + 12 * at(i + 17)}`;
    if (i % 3) dark += `M${x} ${y}${way}`;
    else pale += `M${x} ${y}${way}`;
  }
  e.line(dark, 0.04, 1.8, 0.55);
  e.line(pale, 0.95, 1.5, 0.6);
});
// Dark leather between worn edges. A square stud sits in every other plate, and one length wears a buckle.
rich('bone-strap', 448, 80, (e) => {
  grained(e, 'leather', 'edge');
  e.wash('base', 0.86, 0.78, 0.64);
  const low = [
      [[1077, 231], [1060, 245], [1040, 263], [1024, 277]],
      [[1097, 252], [1082, 263], [1062, 281], [1044, 294]],
    ],
    paint = { dye: 'leather', trim: 0, even: 0.4, gain: 1.3 };
  for (const x of [0, 224])
    e.lay(low, { ...paint, to: [x, 0, 224, 80], feather: [16, 0, 16, 0], turned: x > 0 });
  const at = chance(31);
  for (let i = 0; i < 40; i++) {
    const [x, y] = [448 * at(i), 80 * at(i + 50)];
    e.line(`M${x} ${y}l${10 * at(i + 9) - 5} ${8 * at(i + 19) - 4}`, i % 2 ? 0.05 : 0.9, 1.4, 0.45);
  }
  // Both edges are thick and worn pale.
  for (const [y, s] of [[0, 1], [80, -1]]) e.within([0, y, 1, s], () => {
    e.soft('M-6 13H454', 0, { width: 5, blur: 5, alpha: 0.9 });
    e.fill('M-9 -9H457V9H-9Z', 0.5);
    let way = 'M-6 9';
    for (let x = 4; x < 460; x += 9 + 14 * at(x)) way += `L${x} ${8 + 3 * at(x + 5)}`;
    e.line(way, s > 0 ? 0.92 : 0.66, 2, 0.8);
    e.line('M-6 1.5H454', s > 0 ? 0.98 : 0.6, 2, 0.8);
  });
  const square = (x, r, metal) => {
    const d = `M${x - r} ${40 - r}h${2 * r}v${2 * r}h${-2 * r}Z`;
    e.soft(d, 0, { blur: 9, alpha: 1, dy: 3 });
    e.fill(d, metal, 'base');
    const half = [`M${x - r} ${40 + r}v${-2 * r}h${2 * r}`, `M${x - r} ${40 + r}h${2 * r}v${-2 * r}`];
    e.line(half[0], 0.98, 2.4, 0.9);
    e.line(half[1], 0.08, 2.6, 0.9);
    e.stain(d, 'rust', { blur: 6, alpha: 0.55 });
  };
  for (const x of [36, 148, 260, 372]) {
    square(x, 18, 0.7);
    // The stud rises to a point, so each of its four faces has a light of its own.
    for (const [d, v] of [
      [`M${x - 13} 27h26l-13 13Z`, 1], [`M${x - 13} 27v26l13 -13Z`, 0.86],
      [`M${x + 13} 27v26l-13 -13Z`, 0.5], [`M${x - 13} 53h26l-13 -13Z`, 0.34],
    ]) e.fill(d, v, 'accent');
  }
  for (const x of [92, 316, 428]) {
    e.line(`M${x} 11V69`, 0.03, 3, 0.9);
    e.line(`M${x + 2.6} 12V68`, 0.9, 1.6, 0.7);
    for (const y of [22, 58]) e.rivet(x + 12, y, 4);
  }
  const frame = 'M188 7H220V73H188Z';
  e.soft(frame, 0, { width: 14, blur: 8, alpha: 1, dy: 3 });
  e.line(frame, 0.08, 11);
  e.line(frame, 0.64, 7.5, 1, 'accent');
  e.within([-1.4, -1.8], () => e.line(frame, 1, 1.8, 0.9));
  e.line('M204 7V73', 0.86, 4, 1, 'accent');
});
// Old red leather above and a band of iron below.
rich('bone-belt', 384, 88, (e) => {
  grained(e, 'iron', 'edge');
  e.grain(...swatches.strap);
  e.wash('accent', 0.3, 0.46, 0.4);
  e.stain('M-6 -6H390V44H-6Z', 'crimson', { alpha: 0.5 });
  e.creases([
    [20, 16, 120, 8, 9],
    [150, 26, 90, -6, 9],
    [250, 14, 120, 8, 9],
  ]);
  e.soft('M-6 36H390', 0, { width: 10, blur: 10, alpha: 0.9 });
  e.fill('M-9 38H393V97H-9Z', lit(0.62, 0.5, 0.32, 38, 88));
  const plate = [
    [[1020, 334], [1038, 333], [1056, 338]],
    [[1008, 356], [1030, 357], [1050, 361]],
  ];
  for (let x = 0; x < 384; x += 96)
    e.lay(
      plate,
      { ...forged, to: [x, 38, 96, 50], even: 0.5, feather: [8, 0, 8, 0] },
    );
  for (let x = 48; x < 384; x += 96) {
    e.line(`M${x} 38V92`, 0.05, 3, 0.9);
    e.line(`M${x - 2.5} 40V86`, 0.86, 1.6, 0.7);
  }
  for (let x = 24; x < 384; x += 48) e.rivet(x, 62, 5);
});
rich('bone-skull', 128, 160, (e) =>
  e.lay([[[1098, 279], [1178, 279]], [[1098, 379], [1178, 379]]], {
    dye: 'fur',
    trim: 0,
    even: 0.25,
    pure: 0.4,
    gain: 1.12,
  }),
);
rich('bone-tusk', 40, 128, (e) =>
  e.lay(
    [
      [[1103, 339], [1111, 338], [1118, 340]],
      [[1103, 353], [1112, 353], [1120, 353]],
      [[1108, 370], [1114, 368], [1121, 368]],
      [[1119, 385], [1121, 384], [1122, 384]],
    ],
    { dye: 'fur', trim: 0, even: 0 },
  ),
);
rich('bone-crest', 160, 40, (e) =>
  e.lay(
    [
      [[1101, 279], [1119, 271], [1138, 263], [1158, 271], [1180, 284]],
      [[1103, 293], [1121, 284], [1138, 278], [1156, 285], [1176, 298]],
    ],
    { ...forged, even: 0.2 },
  ),
);
rich('bone-boss', 56, 64, (e) =>
  e.lay([[[1062, 337], [1097, 337]], [[1062, 376], [1097, 376]]], { ...forged, even: 0 }),
);

// Shoulder guards.
// Laid out from the crown down to the rim, and from the back over the outside to the front.
rich('bone-dome', 576, 256, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.54, 0.5, 0.42, 0.36);
  ironed(e, [0, 0, 576, 256], 170, 12, { gain: 0.9 });
  e.stain('M60 -9H520V150H60Z', 'sky', { blur: 70, alpha: 0.8 });
  beaten(e, 12, { size: 1.35, scars: 1.2 });
  const at = chance(12);
  // Holes, each with one torn bright lip.
  for (let i = 0; i < 9; i++) {
    const [x, y, r] = [40 + 500 * at(i + 5), 50 + 130 * at(i + 65), 5 + 4 * at(i)];
    e.fill(`M${x} ${y}l${r} ${-r * 0.6}l${r} ${r * 0.7}l${-r * 0.7} ${r}l${-r} ${-r * 0.3}Z`, 0.02);
    e.line(`M${x} ${y + 1.5}l${r * 0.4} ${r * 0.8}l${r} ${r * 0.2}l${r * 0.7} ${-r}`, 0.97, 1.8, 0.9);
  }
  // Rivets of copper follow the rim.
  for (let i = 0; i < 12; i++) {
    e.rivet(28 + 47.3 * i, 208 - 10 * (i % 2), 5.5, 'base');
    e.stain(`M${28 + 47.3 * i} ${208 - 10 * (i % 2)}v26`, 'rust', { width: 10, blur: 12, alpha: 0.9 });
  }
  // The shadow of the border lies on the plate.
  e.soft('M-9 -9H585V265H-9Z M6 -9V244H570V-9Z', 0, { blur: 14, alpha: 0.7 });
});
// The border around a guard: its outer wall above, the broad worn face, and the seam below.
rich('bone-rim', 1024, 48, (e) => {
  grained(e, 'edge', 'iron');
  e.wash('base', 0.62, 0.62);
  const face = [
    [
      [1019, 102], [1031, 113], [1040, 133], [1045, 156], [1042, 175], [1022, 167], [1004, 170], [991, 181],
      [986, 196], [984, 213], [966, 203], [942, 197], [919, 200],
    ],
    [
      [1003, 114], [1012, 125], [1019, 139], [1021, 153], [1021, 156], [1008, 156], [996, 161], [984, 169],
      [977, 178], [972, 188], [955, 184], [938, 182], [918, 187],
    ],
  ];
  for (const [i, x] of [0, 512].entries())
    e.lay(face, {
      ...forged,
      to: [x, 8, 512, 34],
      turned: i === 1,
      even: 0.75,
      us: [0, 0.09, 0.2, 0.32, 0.4, 0.47, 0.54, 0.61, 0.68, 0.76, 0.85, 0.94, 1],
    });
  // The wall under the worn edge is in shadow.
  e.soft('M-9 -9H1033V7H-9Z', 0.12, { blur: 4, alpha: 0.6 });
  const at = chance(5);
  let x = -10;
  for (let i = 0; x < 1024; i++) {
    x += 20 + 38 * at(i);
    const lean = 9 * (at(i + 40) - 0.5),
      way = `M${x} -4L${x + lean} 24L${x + lean * 0.4} 44`,
      face = `M${x} 10h${14 + 26 * at(i + 70)}v30h${-26 * at(i + 90) - 8}Z`;
    e.soft(face, at(i + 20) > 0.5 ? 1 : 0, { blur: 4, alpha: 0.2 });
    e.line(way, 0.02, 2, 0.9);
    e.within([1.7, 0.6], () => e.line(way, 1, 1.2, 0.7));
    // A blow has bitten into every other length.
    if (i % 2) {
      const [b, half] = [x + 14 * at(i + 9) + 8, 3 + 5 * at(i + 30)];
      e.fill(`M${b - half} 9L${b - half * 0.2} ${17 + 5 * at(i)}L${b + half * 0.6} 15L${b + half} 9Z`, 0.05);
      e.line(`M${b - half * 0.2} ${18 + 5 * at(i)}L${b + half * 0.6} 17L${b + half} 10`, 1, 1.5, 0.9);
    }
  }
  e.stain('M-9 34H1033V50H-9Z', 'rust', { blur: 10, alpha: 0.5 });
  // The line that is inlaid along it takes the colour of finer gear.
  e.line('M-9 33.4H1033', 0.03, 4.4, 0.7);
  e.line('M-9 33.4H1033', 0.6, 2, 1, 'trim');
  e.line('M-9 10.5H1033', 1, 2.4, 0.9);
  e.line('M-9 40H1033', 0.94, 1.6, 0.7);
  e.fill('M-9 42H1033V57H-9Z', 0.2, 'base');
});
// Ivory, drawn out in long ridges, dark at the root.
rich('bone-horn', 96, 192, (e) => {
  e.lay(
    [
      [[922, 156], [941, 151], [958, 133]],
      [[914, 130], [930, 127], [946, 121]],
      [[914, 108], [923, 108], [933, 106]],
      [[920, 92], [926, 91], [930, 91]],
      [[926, 83], [927, 83], [928, 83]],
    ],
    { dye: 'fur', trim: 0, even: 0.3 },
  );
  const at = chance(4);
  for (let i = 0; i < 15; i++) {
    const x = 5 + 6 * i,
      from = 60 * at(i),
      way = `M${x} ${from}Q${x + 7 * at(i + 20) - 3} ${from + 50} ${x + 2} ${from + 60 + 70 * at(i + 40)}`;
    e.line(way, 0.08, 1.7, 0.4);
    e.within([1.8, 0], () => e.line(way, 0.98, 1.4, 0.4));
  }
  // Rings of growth near the root.
  for (const y of [14, 25, 40]) e.soft(`M-6 ${y}Q48 ${y + 9} 102 ${y}`, 0, { width: 3, blur: 5, alpha: 0.6 });
  e.soft('M-6 -6H102V8H-6Z', 0, { blur: 30, alpha: 0.9 });
  e.soft('M-4 -6V198', 0, { width: 16, blur: 18, alpha: 0.7 });
  e.stain('M-6 -6H102V60H-6Z', 'rust', { blur: 40, alpha: 0.5 });
});
// A cone of iron, bright on one side.
rich('bone-spike', 48, 64, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.72, 0.82, 0.6, 0.4);
  e.soft('M30 -6H60V70H30Z', 0, { blur: 12, alpha: 0.75 });
  e.line('M17 -6V70', 1, 4, 0.8);
  e.line('M23 20l3 14M10 34l4 16', 0.1, 1.6, 0.6);
  e.stain('M-6 40H54V70H-6Z', 'rust', { blur: 14, alpha: 0.35 });
});
// The iron band that holds the root of a horn, its worn edge uppermost.
rich('bone-socket', 128, 40, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.56, 0.4, 0.26);
  ironed(e, [0, 0, 128, 40], 50, 5, { gain: 0.9 });
  e.soft('M-6 21H134', 0, { width: 5, blur: 5, alpha: 0.9 });
  e.line('M-6 4H134', 1, 3, 0.9);
  e.line('M-6 17H134', 0.92, 1.8, 0.7);
  e.line('M-6 21H134', 0.03, 2, 0.9);
  const at = chance(3);
  for (let i = 0; i < 7; i++) e.line(`M${10 + 18 * i} -4l${6 * at(i) - 3} 22`, 0.04, 1.7, 0.8);
  e.stain('M-6 24H134V46H-6Z', 'rust', { blur: 10, alpha: 0.8 });
});
// Torn cloth, its folds running down into the tears.
rich('bone-rag', 256, 112, (e) => {
  grained(e, 'red');
  e.wash('base', 0.24, 0.5, 0.62, 0.56);
  const at = chance(9);
  e.folds(Array.from({ length: 11 }, (_, i) => [
    24 * i + 14 * at(i), -6, 118, 16 * (at(i + 20) - 0.5), 12 + 8 * at(i + 40), 0.6 + 0.4 * at(i + 60),
  ]));
  for (let i = 0; i < 26; i++) {
    const [x, y] = [256 * at(i + 80), 112 * at(i + 110)];
    e.line(`M${x} ${y}l${8 * at(i) - 4} ${10 + 14 * at(i + 5)}`, i % 2 ? 0.1 : 0.9, 1.3, 0.35);
  }
  e.stain('M-6 84H262V118H-6Z', 'rust', { blur: 26, alpha: 0.5 });
});
// Iron is mixed a little warmer than it was painted, against the blue of the sky. The fur is a wolf's, dark
// at the roots and pale where it ends.
const iron = 0x80716a,
  wolf = 0x75665a;
const { tint, coat } = furrier({
  deep: [26, 20, 20],
  shade: [66, 54, 50],
  brown: [104, 82, 68],
  grey: [134, 118, 108],
  ash: [170, 153, 140],
  pale: [218, 203, 186],
  warm: [186, 148, 112],
});
const among = (list) => (t, dice) => list[Math.floor(dice * list.length * 0.999)];
// The hide from the neck down. It repeats to either side as its own reflection.
rich('bone-pelt', 224, 176, (e) =>
  brushed(e, wolf, (c) => {
    c.fillStyle = tint('shade', 1);
    c.fillRect(-9, -9, 250, 200);
    const hue = among(['shade', 'shade', 'brown', 'grey', 'grey', 'ash']);
    coat(c, [224, 176], 260, [46, 6.4], () => 0, hue, 4);
  }),
);
// Four locks side by side, tips down. Their hairs run together into two points.
rich('bone-fur', 256, 128, (e) =>
  brushed(e, wolf, (c) => {
    const ground = c.createLinearGradient(0, 0, 0, 128);
    for (const [name, t] of [['deep', 0], ['shade', 0.3], ['grey', 0.75], ['ash', 1]])
      ground.addColorStop(t, tint(name, 1));
    c.fillStyle = ground;
    c.fillRect(-9, -9, 280, 150);
    for (let j = 0; j < 4; j++) {
      c.save();
      c.beginPath();
      c.rect(64 * j - (j ? 0 : 9), -9, 64 + (j % 3 ? 0 : 9), 150);
      c.clip();
      c.translate(64 * j, 0);
      const flow = (x) => (x > 46 ? 55 - x : (32 - x) * 0.55),
        hue = (t, dice) => among(
          t < 0.4 ? ['deep', 'shade', 'shade', 'brown']
            : t < 0.75 ? ['shade', 'brown', 'grey', 'grey', 'ash']
              : j % 2 ? ['ash', 'pale', 'warm', 'grey'] : ['ash', 'pale', 'pale', 'grey'],
        )(t, dice);
      coat(c, [64, 128], 62, [46, 5.4], flow, hue, 11 + j);
      // It is round: deep along both sides.
      for (const [x, k] of [[0, 1], [64, -1]]) {
        const g = c.createLinearGradient(x, 0, x + k * 15, 0);
        g.addColorStop(0, tint('deep', 0.6));
        g.addColorStop(1, tint('deep', 0));
        c.fillStyle = g;
        c.fillRect(min(x, x + k * 15), -9, 15, 150);
      }
      c.restore();
    }
  }),
);

// Hips and hanging cloth.
// The mark of the horned skull, from its better half.
const marked = { dye: 'crimson', trim: 0, even: 0.15, gain: 1.2 };
// It keeps its pale gold on cloth of any colour, for it is the second dye that it is made of.
const gilded = { second: 'gold', other: (r, g) => ease(0.35, 0.55, g / max(0.01, r)) };
const mark = (e, [x, y, w, h]) =>
  e.lay([[[1138.5, 436], [1179, 436]], [[1138.5, 520], [1179, 520]]], {
    ...marked,
    ...gilded,
    pure: 0.7,
    even: 0,
    gain: 1.05,
    to: [x, y, w / 2, h],
    mirror: x,
    feather: [0, 10, 10, 10],
  });
rich('bone-tabard', 176, 384, (e) => {
  grained(e, 'red');
  e.wash('base', 0.4, 0.6, 0.6, 0.66);
  e.lay(
    [
      [[1097, 379], [1117, 379], [1138, 379], [1159, 379], [1178, 379]],
      [[1097, 440], [1117, 440], [1138, 440], [1159, 440], [1177, 440]],
      [[1098, 540], [1117, 540], [1138, 540], [1159, 540], [1176, 540]],
      [[1099, 600], [1117, 600], [1138, 600], [1156, 600], [1168, 590]],
      [[1112, 664], [1117, 664], [1133, 664], [1146, 640], [1152, 632]],
    ],
    { ...marked, ...gilded, vs: [0, 0.214, 0.565, 0.775, 1] },
  );
  // The cloth is wider than the painted one, so the skull is drawn taller to keep its own shape.
  mark(e, [89, 70, 174, 134]);
});
// Plates that hang over the thigh, with a border below and along the side toward the middle.
const lapped = [
  [
    [[1072, 462], [1059, 456], [1045, 453], [1028, 449]],
    [[1070, 484], [1055.5, 481], [1030, 481], [1005, 480]],
    [[1068, 498], [1056, 498], [1030, 497], [998, 497]],
  ],
  [
    [[1083, 420], [1074, 416], [1066, 413], [1056, 411]],
    [[1080, 445], [1067, 438.6], [1050, 436], [1036, 434]],
    [[1078, 461], [1066, 456], [1050, 451], [1032, 446]],
  ],
];
lapped.forEach((rows, kind) => rich('bone-tasset-' + kind, 256, 112, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.44, 0.36);
  ironed(e, [60, 0, 196, 112], 110, 41 + kind, { gain: 0.85 });
  e.lay(rows, {
    ...forged,
    to: [0, 0, 190, 112],
    us: [0, 0.2, 0.6, 1],
    vs: [0, 0.66, 1],
    even: 0.4,
    feather: [0, 0, 60, 0],
  });
  const wide = [0, 0, 38, 38];
  beaten(e, 17 + 5 * kind, { box: [38, 0, 218, 74], stains: 0.7 });
  bevelled(e, wide, 43 + 6 * kind, { cover: 0.5 });
  for (const x of [58, 150, 236]) e.rivet(x, 58, 4.6, 'base');
  veined(e, wide, 5);
  e.soft('M-9 -4H265', 0, { width: 26, blur: 16, alpha: 1 });
}));
// The broad ones over the hip are framed all around.
rich('bone-hip', 240, 160, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.44, 0.38, 0.32);
  ironed(e, [0, 0, 240, 160], 115, 61, { gain: 0.85 });
  const wide = [30, 31, 35, 36];
  beaten(e, 25, { box: [30, 26, 180, 106] });
  bevelled(e, wide, 53);
  for (const [x, y] of [[52, 46], [190, 46], [52, 108], [190, 108]]) e.rivet(x, y, 5, 'base');
  veined(e, wide);
});
// Hide with the hair on it, torn off below.
rich('bone-shred', 192, 160, (e) => {
  grained(e, 'hide');
  e.wash('base', 0.36, 0.5, 0.6, 0.66);
  for (const x of [0, 64, 128])
    e.lay(
      [
        [[1080, 424], [1090, 424]],
        [[1078, 480], [1091, 480]],
        [[1077, 528], [1091, 534]],
      ],
      { dye: 'hide', trim: 0, even: 0.4, to: [x, 0, 64, 160], turned: x === 64, feather: [10, 0, 10, 0] },
    );
  const at = chance(16);
  for (let i = 0; i < 90; i++) {
    const [x, y] = [192 * at(i), 175 * at(i + 90) - 15],
      lean = 7 * (at(i + 40) - 0.5);
    e.line(`M${x} ${y}q${lean} 9 ${lean * 0.4} ${13 + 12 * at(i + 7)}`, i % 2 ? 0.05 : 0.98, 1.5, 0.45);
  }
});

// Knees, greaves and boots.
// The plate above the knee has a border along its peak only.
rich('bone-cop', 224, 112, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.5, 0.4, 0.3);
  const rows = [
    [[985, 562], [1002, 552], [1018.5, 543], [1039, 556], [1057, 571]],
    [[987, 574], [1004, 564], [1016, 557], [1034, 568], [1050, 582]],
    [[988, 598], [1002, 592], [1012, 586], [1028, 600], [1040, 612]],
  ];
  e.lay(rows, { ...forged, vs: [0, 0.3, 1], even: 0.45 });
  bevelled(e, [34, 0, 0, 0], 11, { cover: 0.4 });
  ridged(e, 112, 0, 116, 3);
  beaten(e, 5, { box: [0, 38, 224, 74], stains: 0.4 });
  veined(e, [34, 0, 0, 0]);
  e.soft('M-9 118H233', 0, { width: 40, blur: 24, alpha: 0.8 });
});
// The knee plate, as it is painted: a peak above, pinched sides and an arch below.
rich('bone-knee', 256, 208, (e) => {
  const rows = [
    [[940, 632], [946, 627], [972, 609], [1008, 588], [1037, 616], [1062, 643], [1068, 651]],
    [[943, 639], [953, 633], [979, 617], [1004, 607], [1028, 626], [1052, 652], [1063, 661]],
    [[949, 657], [957, 653], [978, 640], [1000, 632], [1022, 648], [1044, 668], [1055, 676]],
    [[944, 685], [955, 671], [975, 661], [996, 656.5], [1018, 668], [1036, 682], [1048, 695]],
    [[937, 697], [948, 690], [967, 680], [995, 672.5], [1018, 682], [1038, 700], [1047, 711]],
  ];
  e.lay(rows, { ...forged, us: [0, 0.1, 0.3, 0.5, 0.7, 0.9, 1], vs: [0, 0.16, 0.5, 0.82, 1], even: 0.5 });
  const wide = [33, 26, 37, 26];
  bevelled(e, wide, 21, { cover: 0.42 });
  beaten(e, 8, { box: [30, 36, 196, 132], stains: 0.6 });
  ridged(e, 128, 0, 208, 5);
  // Cracks run from the ridge to both sides.
  for (const d of ['M128 122L104 132L88 154L70 162', 'M127 72L150 92L162 118', 'M129 126L152 140L176 138']) {
    e.line(d, 0.03, 2.4, 0.85);
    e.within([1, 1.6], () => e.line(d, 1, 1.3, 0.75));
  }
  veined(e, wide);
});
// A band around the shin: dark where it slips under the plate above, with a bright border below.
const banded = (e, rows, vs, border, seed) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.42);
  ironed(e, [0, 0, e.w, e.h], 90, seed, { gain: 0.8 });
  const middle = e.w / 2;
  e.lay(rows, {
    ...forged,
    to: [middle, 0, e.w * 0.24, e.h],
    mirror: middle,
    vs,
    even: 0.45,
    feather: [0, 0, 40, 0],
  });
  bevelled(e, [0, 0, border, 0], seed, { cover: 0.45, long: 30 });
  beaten(e, seed, { box: [0, 0, e.w, e.h - border], stains: 0.5 });
  ridged(e, middle, 0, e.h, seed);
  e.soft(`M-9 -4H${e.w + 9}`, 0, { width: 20, blur: 14, alpha: 1 });
  veined(e, [0, 0, border, 0], 6);
};
rich('bone-lames', 448, 88, (e) => banded(e, [
  [[986.5, 717], [1005, 728], [1025, 748]],
  [[985, 740], [1005, 751], [1024, 768]],
  [[990, 697], [1010, 710], [1030, 732]],
  [[988.5, 708], [1008, 723], [1026, 746]],
], [0, 0.5, 0.56, 1], 38, 4));
rich('bone-anklet', 448, 80, (e) => banded(e, [
  [[985, 738], [1004, 746], [1024, 766]],
  [[984.5, 744], [1004, 753], [1024, 774]],
  [[976, 768.5], [1004, 777], [1029, 800]],
], [0, 0.26, 1], 58, 7));
// Along the foot from heel to toe, and across it from one welt over the instep to the other.
// Worn brown leather, from the heel on the left to the toe and from the sole over the instep to the sole. The
// painted boot shows its outer side.
rich('bone-boot', 288, 160, (e) => {
  grained(e, 'leather', 'edge');
  e.wash('base', 0.34, 0.5, 0.58, 0.62, 0.58, 0.5, 0.34);
  const sides = [
    [[1166, 835], [1178, 837], [1192, 838], [1210, 842], [1230, 847], [1258, 849], [1286, 846]],
    [[1167, 818], [1178, 816], [1192, 822], [1208, 824], [1228, 830], [1258, 832], [1282, 832]],
    [[1169, 800], [1178, 797], [1190, 810], [1206, 806], [1226, 810], [1254, 815], [1272, 820]],
  ];
  const hide = { dye: 'leather', trim: 0, even: 0.55, gain: 1.35 };
  e.lay(sides, { ...hide, to: [0, 0, 288, 66], feather: [0, 0, 0, 26] });
  e.lay([...sides].reverse(), { ...hide, to: [0, 94, 288, 66], feather: [0, 26, 0, 0] });
  // Creases gather where the ankle bends, and run out over both sides.
  for (const [x, y, dx, dy, w] of [
    [84, 80, 34, -46, 9], [84, 80, 30, 48, 9], [104, 82, 34, -40, 10], [106, 78, 32, 40, 10],
    [128, 80, 30, -34, 9], [130, 80, 28, 32, 9], [152, 80, 22, -28, 7], [152, 80, 22, 28, 7],
  ]) {
    const way = `M${x} ${y}q${dx * 0.1} ${dy * 0.6} ${dx} ${dy}`;
    e.soft(way, 0, { width: w * 0.7, blur: w, alpha: 0.75 });
    e.line(way, 0.03, 1.8, 0.5);
    e.within([w * 0.7, 0], () => {
      e.soft(way, 1, { width: w * 0.5, blur: w * 0.6, alpha: 0.4 });
      e.line(way, 0.92, 1.2, 0.35);
    });
  }
  // A counter is sewn around the heel, and a band of hide lies over the instep.
  const seam = 'M42 -6Q66 34 60 80Q66 126 42 166';
  e.soft(seam, 0, { width: 9, blur: 8, alpha: 0.9 });
  e.line(seam, 0.03, 2.4, 0.9);
  e.within([-3, 0], () => e.line(seam, 0.95, 1.6, 0.6));
  e.within([-8, 0], () => e.stitches(seam, 0.8));
  const band = 'M168 -9H190Q184 80 190 169H168Q160 80 168 -9Z';
  e.soft(band, 0, { blur: 12, alpha: 0.9, dy: 2 });
  e.fill(band, lit(0.46, 0.62, 0.46, 0, 160));
  for (const x of [168, 189]) e.line(`M${x} -9Q${x - 7} 80 ${x} 169`, x < 180 ? 0.95 : 0.7, 2, 0.7);
  for (const y of [22, 50, 110, 138]) e.rivet(176, y, 4.4);
  beaten(e, 23, { stains: 0.6, scars: 1.2 });
  // It is dark along the sole, with mud splashed over it.
  for (const y of [0, 160]) e.soft(`M-6 ${y}H294`, 0, { width: 18, blur: 14, alpha: 0.8 });
});
// The iron cap over the toes, from its rim to the sole and from one side to the other.
rich('bone-toe', 224, 120, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.54, 0.6, 0.4);
  e.lay(
    [
      [[966, 813], [990, 820], [1010, 840]],
      [[965, 824], [988, 829], [1004, 842]],
      [[963, 848], [985, 848], [1008, 850]],
    ],
    { ...forged, pure: 0, gain: 0.8, to: [112, 0, 112, 120], mirror: 112, vs: [0, 0.3, 1], even: 0.6 },
  );
  ironed(e, [0, 30, 224, 90], 70, 8, { gain: 0.9 });
  beaten(e, 31, { box: [0, 30, 224, 90], stains: 0.35, scars: 0.8 });
  bevelled(e, [30, 0, 0, 0], 13, { cover: 0.7, long: 26 });
  ridged(e, 112, 30, 124, 9);
  e.soft('M-9 122H233', 0, { width: 18, blur: 14, alpha: 0.9 });
});
// The edge of a thick sole: nailed leather, trodden pale above, cracked and dark with mud below.
rich('bone-sole', 384, 40, (e) => {
  e.grain('base', 'leather', [962, 820, 38, 28], { force: 0.2 });
  e.wash('base', 0.66, 0.56, 0.42, 0.26, 0.16);
  const at = chance(19);
  for (let i = 0; i < 26; i++) {
    const x = 384 * at(i);
    e.soft(`M${x} 12h${16 + 30 * at(i + 9)}`, i % 2, { width: 9, blur: 6, alpha: 0.24 });
  }
  // Its upper edge is worn pale.
  e.line('M-9 11.4H393', 0.9, 1.8, 0.45);
  let worn = '';
  for (let x = -6; x < 390; x += 14 + 30 * at(x))
    worn += `M${x} ${11 + 2 * at(x + 5)}l${2 + 4 * at(x + 9)} 0.8`;
  e.line(worn, 0.98, 1.6, 0.6);
  for (let i = 0; i < 17; i++) {
    const x = 23 * i + 11 * at(i),
      way = `M${x} ${9 + 4 * at(i + 5)}l${5 * at(i + 40) - 2} ${9 + 14 * at(i + 60)}`;
    e.line(way, 0.03, 2, 0.8);
    e.within([1.7, 0.4], () => e.line(way, 0.95, 1, 0.5));
  }
  // Layer on layer of hide. The rest runs together under the foot, so it has only seams that go around.
  for (const y of [21.5, 26]) {
    e.line(`M-9 ${y}H393`, 0.03, 1.5, 0.85);
    e.line(`M-9 ${y + 1.4}H393`, 0.7, 0.9, 0.5);
  }
});
// Bracers. The iron plate runs from its front edge around the outside to the one behind.
rich('bone-guard', 256, 224, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.56, 0.5, 0.44);
  ironed(e, [0, 0, 256, 224], 130, 31, { gain: 0.95 });
  e.stain('M30 20H226V120H30Z', 'sky', { blur: 50, alpha: 0.6 });
  e.lay(
    [
      [[888, 307], [907, 311], [926, 321], [944, 331]],
      [[890, 332], [902, 336], [918, 345], [937, 353]],
      [[890, 368], [900, 370], [912, 373], [929, 378]],
      [[888, 397], [898, 393], [911, 389], [926, 399]],
      [[882, 420], [893, 412], [906, 405], [923, 400]],
    ],
    {
      ...forged,
      to: [0, 0, 138, 224],
      vs: [0, 0.2, 0.56, 0.84, 1],
      turned: true,
      mirror: 128,
      even: 0.45,
      gain: 1.25,
      feather: [50, 0, 0, 0],
    },
  );
  const wide = [28, 29, 32, 29];
  beaten(e, 14, { box: [29, 28, 198, 164] });
  bevelled(e, wide, 33, { cover: 0.75 });
  for (const [x, y] of [[48, 46], [208, 46], [48, 172], [208, 172]]) e.rivet(x, y, 5, 'base');
  veined(e, wide);
});
rich('bone-wrap', 224, 128, (e) => {
  e.lay(
    [
      [[947, 336], [962, 340], [978, 350], [988, 359]],
      [[938, 352], [955, 355], [968, 363], [977, 372]],
      [[931, 370], [945, 372], [957, 379], [965, 387]],
      [[929, 388], [941, 391], [951, 398], [957, 405]],
      [[929, 402], [940, 405], [949, 411], [953, 414]],
    ],
    { dye: 'leather', gilt: 'raw', trim: 0, to: [0, 0, 112, 128], turned: true, mirror: 112, even: 0.6 },
  );
  // Strap over strap.
  for (const y of [22, 50, 78, 104]) {
    e.soft(`M-6 ${y + 5}Q112 ${y + 13} 230 ${y + 5}`, 0, { width: 6, blur: 7, alpha: 0.9 });
    e.line(`M-6 ${y}Q112 ${y + 8} 230 ${y}`, 0.95, 1.8, 0.75);
    e.line(`M-6 ${y + 2.4}Q112 ${y + 10.4} 230 ${y + 2.4}`, 0.03, 1.8, 0.8);
  }
});
rich('bone-hand', 128, 96, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.5, 0.42);
  e.lay(
    [
      [[890, 413], [905, 408], [920, 407]],
      [[890, 431], [903, 428], [919, 430]],
      [[890, 450], [899, 446], [910, 442]],
    ],
    { ...forged, even: 0.6, turned: true },
  );
  beaten(e, 8);
  bevelled(e, [16, 14, 20, 14], 3, { cover: 0.6, long: 24, size: 0.8 });
});
rich('bone-armlet', 256, 40, (e) =>
  e.lay(
    [
      [[1214, 263], [1230, 250], [1249, 242], [1268, 239]],
      [[1216, 276], [1232, 266], [1251, 259], [1270, 255]],
    ],
    { dye: 'leather', trim: 0, to: [0, 0, 128, 40], mirror: 128, even: 0.5 },
  ),
);

// Black hair with a cold shine and sunlit ends, laid over the tail of the painted topknot.
rich('bone-hair', 128, 192, (e) => {
  e.grain('base', 'hide', [1100, 14, 14, 8], { force: 0.3 });
  e.wash('base', 0.5, 0.6, 0.5);
  e.lay(
    [
      [[1102, 24], [1111, 7]],
      [[1092, 29], [1088, 13]],
      [[1080, 40], [1072, 25]],
      [[1072, 50], [1061, 40]],
    ],
    { dye: 'hide', trim: 0, even: 0.7, gain: 1.9, to: [0, 0, 64, 192], mirror: 64 },
  );
  // Long strands, some of them in the sun.
  const at = chance(1);
  for (let i = 0; i < 84; i++) {
    const x = 132 * at(i) - 2,
      sway = 9 * (at(i + 60) - 0.5),
      long = 26 + 40 * at(i + 30),
      sunny = i % 5 === 0;
    e.line(
      `M${x} ${170 * at(i + 90) - 40}q${sway} ${long * 0.5} 0 ${long}t${sway} ${long * 0.9}`,
      sunny ? 0.96 : 0,
      1 + 1.4 * at(i + 9),
      sunny ? 0.6 : 0.7,
    );
  }
  e.stain('M-6 -6H134V60H-6Z', 'sky', { blur: 50, alpha: 0.6 });
  e.stain('M-6 120H134V200H-6Z', 'rust', { blur: 60, alpha: 0.5 });
});
// A braid of three strands: each crosses over the last.
rich('bone-braid', 48, 160, (e) => {
  e.grain('base', 'hide', [1100, 14, 14, 8], { force: 0.3 });
  e.wash('base', 0.3);
  for (let i = -1; i < 9; i++) {
    const y = 20 * i,
      side = i % 2 ? 1 : -1,
      strand = [
        `M${side * 26} ${y - 4}Q${side * 8} ${y + 2} ${-side * 14} ${y + 26}`,
        `Q${-side * 6} ${y + 40} ${side * 6} ${y + 34}Q${side * 24} ${y + 22} ${side * 28} ${y + 14}Z`,
      ].join('');
    e.within([24, 0], () => {
      e.soft(strand, 0, { width: 5, blur: 4, alpha: 1 });
      e.fill(strand, 0.6);
      e.clip(strand, () => {
        for (let k = 0; k < 6; k++) {
          const lift = 5 * k - 4;
          e.line(
            `M${side * 28} ${y + lift}Q${side * 8} ${y + 4 + lift} ${-side * 12} ${y + 28 + lift}`,
            k % 2 ? 0.02 : 0.95 - 0.08 * k,
            1.6,
            k % 2 ? 0.7 : 0.55,
          );
        }
      });
    });
  }
  e.stain('M-6 60H54V170H-6Z', 'rust', { blur: 50, alpha: 0.7 });
});
// Copper, steel and copper again.
rich('bone-bead', 48, 48, (e) =>
  e.lay([[[1082, 171], [1094, 171]], [[1082, 189], [1094, 189]]], { dye: 'hide', trim: 1, even: 0 }),
);

// ——— Hunters, mages and clerics ———
// Their badges, drawn from one half: a star with four long points and a sun with eight rays.
const callings = {
  star: {
    fill: ['M0 -110L15 -26L64 -64L26 -15L110 0L26 15L64 64L15 26L0 110Z'],
    cut: ['M0 -17L12 0L0 17Z'],
    set: true,
  },
  sun: {
    fill: [
      'M0 -44Q44 -44 44 0Q44 44 0 44Z',
      ...[0, 1, 2, 3, 4].map((i) => {
        const at = (turn, r) => `${max(0, r * sin(turn))} ${-r * cos(turn)}`,
          turn = (i * PI) / 4;
        return `M${at(turn, i % 2 ? 84 : 112)}L${at(turn + 0.24, 52)}L${at(turn - 0.24, 52)}Z`;
      }),
    ],
    cut: ['M0 -24Q24 -24 24 0Q24 24 0 24Z'],
    set: true,
  },
};
// Loose threads catch the light all over a weave, down to `low`.
const woven = (e, seed, n, low = e.h) => {
  const at = chance(seed),
    ways = ['', ''];
  for (let i = 0; i < n; i++)
    ways[i % 2] += `M${e.w * at(i)} ${low * at(i + 90)}l${5 * at(i + 3) - 2.5} ${8 + 13 * at(i + 7)}`;
  ways.forEach((d, i) => e.line(d, 0.06 + 0.88 * i, 1.3, 0.3));
};
// A line of gold thread.
const thread = (e, d, w = 3) => {
  e.line(d, 0.05, w + 2.6, 0.8);
  e.line(d, 0.62, w, 1, 'trim');
  e.within([-0.6, -0.8], () => e.line(d, 0.95, w * 0.34, 0.8));
};
const stitches = (from) => Array.from({ length: 29 }, (_, i) => `M-10 ${from + 9 * i}l140 46`).join('');
// Embroidery in heavy gold thread. The stitches lie across each shape, and its edge is corded. A stone is
// `set` into the opening of a star or a sun, and through any other the cloth shows.
const sewn = (e, { fill, cut = [], set }, at) => {
  const [shape, hole] = [fill.join(''), cut.join('')];
  e.within(at, () => {
    for (const s of [-1, 1]) e.within([s < 0 ? 0.5 : -0.5, 0, s, 1], () => {
      e.soft(shape, 0, { width: 16, blur: 12, alpha: 0.8, dy: 5 });
      e.fill(shape, lit(0.9, 0.66, 0.4, -100, 110), 'trim');
      e.clip(shape, () => {
        e.line(stitches(-140), 0.12, 3, 0.4);
        e.line(stitches(-136), 1, 2, 0.35);
      });
      e.line(shape, 0.05, 8, 0.9);
      e.within([-2, -3], () => e.line(shape, 0.98, 3, 0.7));
      if (hole) {
        e.fill(hole, set ? lit(0.4, 0.62, 0.9, -24, 24) : 0.2, 'accent');
        e.line(hole, 0.04, 5, 0.9);
      }
    });
    if (set) e.fill('M-13 -4Q-10 -15 2 -14Q-4 -6 -13 -4Z', 1, null);
  });
};
// A pair of tusks around a stone, which grows up from every hem.
const tusked = {
  fill: [
    'M3 4Q46 2 58 -40Q64 -78 40 -112Q44 -70 24 -50Q8 -38 3 -34Z',
    'M8 12Q58 22 92 -6Q104 -22 104 -50Q86 -14 56 -4Q30 2 8 0Z',
    'M0 -62L13 -84L0 -112Z',
  ],
};
// A row of fangs in thread between two lines, which borders everything they embroider.
const fanged = (e, y, h, step) => {
  let d = '';
  for (let x = -step; x < e.w + step; x += step) d += `M${x} ${y}L${x + step / 2} ${y + h}L${x + step} ${y}`;
  thread(e, d, 2.4);
  for (const at of [y - 5, y + h + 5]) thread(e, `M-6 ${at}H${e.w + 6}`, 3.4);
};
rich('bone-tooled', 224, 160, (e) => {
  grained(e, 'leather', 'edge');
  e.wash('base', 0.6, 0.5, 0.4, 0.3);
  // The skull is burnt into the hide, between knots that were cut with a knife.
  const burnt = (d, w) => {
    e.line(d, 0.08, w, 0.85);
    e.within([1, 1.4], () => e.line(d, 0.86, 1.2, 0.5));
  };
  e.halves(112, () => {
    e.within([0, 72, 0.5], () => {
      for (const d of badge.fill) e.fill(d, 0.14);
      for (const d of badge.fill) e.within([2, 3], () => e.line(d, 0.8, 2, 0.5));
      for (const d of badge.cut) e.fill(d, 0.6);
    });
    burnt('M58 30Q92 18 92 52Q88 78 68 66Q58 52 74 46', 4);
    burnt('M58 124Q92 136 92 102Q88 82 72 92Q62 104 76 110', 4);
    for (const [x, y] of [[100, 24], [100, 136], [40, 14], [40, 146]]) e.rivet(x, y, 5);
  });
  e.stitches('M8 8H216V152H8Z', 0.8);
  mottledHide(e, 7);
});
rich('bone-vest', 320, 192, (e) => {
  grained(e, 'red', 'edge');
  e.wash('base', 0.62, 0.56, 0.5, 0.38);
  woven(e, 12, 90);
  // It is pulled tight from the shoulders to the belt, and gathers under the arms and along the spine.
  e.halves(160, () => {
    seamed(e, 'M78 -9Q92 70 74 201');
    creased(e, [
      [62, 30, -46, 150, 8, 13], [92, 44, -44, 150, 9, 12], [108, 20, -14, 120, 7, 11],
      [70, 100, -48, 92, 6, 11], [122, 58, -30, 126, 8, 13], [142, 30, -18, 90, 6, 11],
      [104, 128, -30, 66, 4, 9], [150, 96, -26, 96, 7, 12], [40, 128, -30, 60, 4, 9],
    ]);
    sewn(e, tusked, [118, 150, 0.17, 0.2, -0.2]);
    sewn(e, callings.star, [140, 60, 0.14, 0.19]);
  });
  soiled(e, 3, 9);
  // The edge that folds over it lies in the painted shade.
  e.soft('M96 -9L160 136L224 -9', 0, { width: 26, blur: 16, alpha: 0.8 });
  e.halves(160, () => {
    thread(e, 'M0 122V200', 5);
    thread(e, 'M150 40Q110 46 92 84Q84 118 104 140Q92 112 110 92Q126 76 150 74', 2.6);
  });
  e.soft('M-6 190H326', 0, { width: 22, blur: 18, alpha: 0.7 });
});
// The turned-down edge of a robe, bordered with cord around a row of fangs.
rich('bone-lapel', 256, 48, (e) => {
  grained(e, 'red', 'edge');
  e.wash('base', 0.6, 0.66, 0.5);
  woven(e, 5, 30);
  fanged(e, 14, 20, 16);
  for (const y of [2, 46]) e.soft(`M-6 ${y}H262`, 0, { width: 6, blur: 6, alpha: 0.7 });
});
// A faceted stone, seen from three sides: a bright edge between two planes and a light that burns within.
rich('bone-stone', 64, 96, (e) => {
  e.wash('base', 0.5, 0.36, 0.2);
  for (const [d, v] of [
    ['M-9 -9H20L24 60L-9 105Z', 0.3], ['M20 -9H46L38 58L24 60Z', 0.86], ['M46 -9H73V105L38 58Z', 0.42],
    ['M24 60L38 58L73 105H-9Z', 0.16], ['M20 -9L28 22L46 -9Z', 1], ['M-9 20L22 34L24 60L-9 70Z', 0.44],
  ]) e.fill(d, v);
  e.soft('M31 16V70', 1, { width: 8, blur: 12, alpha: 0.7 });
  for (const d of ['M20 -9L28 22L24 60L-9 105', 'M46 -9L28 22', 'M38 58L73 105', 'M24 60L38 58L46 -9'])
    e.line(d, 1, 1.6, 0.85);
  e.stain('M24 10L38 10L36 56L25 56Z', 'sky', { blur: 10, alpha: 0.5 });
});
rich('bone-sleeve', 160, 160, (e) => {
  grained(e, 'red', 'edge');
  e.grain('accent', 'crimson', swatches.red[2], { force: 0.6 });
  e.wash('base', 0.72, 0.64, 0.54, 0.5);
  e.creases([
    [-10, 18, 90, 12, 14],
    [70, 30, 110, -10, 14],
    [-10, 44, 120, 14, 15],
    [50, 60, 120, -12, 15],
    [-10, 88, 110, 10, 13],
    [80, 100, 100, -8, 12],
  ]);
  woven(e, 21, 50, 108);
  // Cloth bunches in the crook of the arm and hangs from the shoulder.
  creased(e, [
    [-6, 22, 78, 14, 8, 10], [58, 48, 104, 2, 9, 11], [-6, 60, 96, 4, 7, 10], [88, 12, 80, 8, 8, 10],
    [34, -6, 8, 50, 5, 9], [112, -6, -6, 46, -5, 9], [70, 92, 92, -4, 6, 10], [-6, 96, 70, 6, 5, 9],
  ]);
  seamed(e, 'M4 -9V112');
  soiled(e, 9, 6);
  for (const [i, x] of [20, 60, 100, 140].entries())
    sewn(e, i % 2 ? callings.star : tusked, [x, i % 2 ? 48 : 56, 0.13, 0.17]);
  e.fill('M-9 110H169V169H-9Z', lit(0.56, 0.44, 0.32, 110, 160), 'accent');
  e.soft('M-6 107H166', 0, { width: 6, blur: 8, alpha: 0.9 });
  fanged(e, 120, 20, 20);
  // A braid of gold runs around the upper arm.
  fanged(e, 74, 12, 16);
});
for (const [name, mark] of Object.entries(callings)) {
  // Seen from the front in the middle, with its hem at the bottom. Other layers hang over the upper third.
  rich('bone-robe-' + name, 416, 240, (e) => {
    grained(e, 'red', 'edge');
    e.grain('accent', 'crimson', swatches.red[2], { force: 0.6 });
    e.wash('base', 0.5, 0.6, 0.62, 0.5);
    e.folds(
      [14, 48, 84, 120, 156, 176, 232, 252, 288, 324, 360, 394].map((x, i) => [
        x, 14 * (i % 3), 196, (x - 208) * 0.05, 20 + 6 * (i % 2), 0.7 + 0.3 * (i % 2),
      ]),
    );
    // Between the broad folds lie narrow ones, which begin under the belt and run out toward the hem.
    const at = chance(31);
    creased(e, Array.from({ length: 24 }, (_, i) => {
      const x = 416 * ((i + 0.5 * at(i)) / 24),
        y = 16 + 74 * at(i + 40);
      return [x, y, (x - 208) * 0.06, 70 + 60 * at(i + 70), 4 * at(i + 9) - 2, 7 + 6 * at(i + 20)];
    }));
    for (const x of [70, 192, 224, 346]) {
      const lean = 0.04 * (x - 208);
      seamed(e, `M${x} -9Q${x + lean} 90 ${x + 2 * lean} 184`);
    }
    woven(e, name.length, 120, 180);
    soiled(e, 5, 14);
    e.fill('M-9 184H425V249H-9Z', lit(0.62, 0.5, 0.34, 184, 240), 'accent');
    e.soft('M-6 180H422', 0, { width: 9, blur: 10, alpha: 0.9 });
    // Pairs of tusks stand in a row above the hem, with a star or a sun over every other one.
    for (const side of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const x = 208 + side * (13 + 30 * i);
        sewn(e, tusked, [x, 172, 0.135, i % 2 ? 0.34 : 0.24]);
        if (i % 2) sewn(e, mark, [x, i === 3 ? 82 : 108, 0.16, 0.24]);
        else for (const y of [98, 116]) e.within(
          [x, y, 0.05, 0.09],
          () => e.fill('M0 -60L44 0L0 60L-44 0Z', 0.9, 'trim'),
        );
      }
    fanged(e, 198, 20, 20);
    for (let x = 10; x < 416; x += 20) e.rivet(x, 203, 2.4, 'trim');
    e.stain('M-6 214H422V250H-6Z', 'hide', { blur: 24, alpha: 0.7 });
    e.soft('M-6 232H422', 0, { width: 14, blur: 14, alpha: 0.6 });
  });
  rich('bone-stole-' + name, 112, 288, (e) => {
    grained(e, 'red', 'edge');
    e.wash('base', 0.62, 0.72, 0.66, 0.5);
    e.folds([
      [36, 60, 290, -4, 16, 0.6],
      [76, 70, 290, 5, 16, 0.6],
    ]);
    woven(e, 3, 50);
    // It hangs a third longer than it is painted.
    sewn(e, mark, [56, 66, 0.36, 0.3]);
    sewn(e, tusked, [56, 136, 0.36, 0.28]);
    sewn(e, badge, [56, 200, 0.36, 0.3]);
    sewn(e, tusked, [56, 258, 0.36, 0.22]);
    for (const x of [8, 104]) {
      e.band(`M${x} -6V294`, 6);
      for (let y = 8; y < 288; y += 14) e.rivet(x, y, 2, 'accent');
    }
    e.band('M-6 276H118', 9);
  });
  rich('bone-mantle-' + name, 224, 112, (e) => {
    grained(e, 'red', 'edge');
    e.wash('base', 0.7, 0.62, 0.4);
    e.folds(
      [21, 61, 101, 131, 171, 206].map((x, i) => [x, -6, 118, (x - 112) * 0.12, 14, 0.6 + 0.2 * (i % 2)]),
    );
    woven(e, 8, 40);
    for (const [i, x] of [23, 67, 112, 157, 201].entries()) {
      sewn(e, tusked, [x, 91, 0.19, 0.24]);
      sewn(e, i % 2 ? badge : mark, [x, 36, 0.19, 0.19]);
    }
    thread(e, 'M-6 101H230', 2.6);
  });
  // A disc of gold with a stone in it, for buckles and pendants.
  rich('bone-disc-' + name, 88, 88, (e) => {
    grained(e, 'iron', 'edge');
    e.wash('base', 0.92, 0.7, 0.44);
    e.fill('M44 44m-32 0a32 32 0 1 0 64 0a32 32 0 1 0 -64 0', 0.2);
    sewn(e, mark, [44, 44, 0.27, 0.27]);
    for (let i = 0; i < 12; i++) e.rivet(44 + 38 * sin((i * PI) / 6), 44 + 38 * cos((i * PI) / 6), 2.6);
  });
}

rich('bone-cloak', 320, 288, (e) => {
  grained(e, 'red');
  e.wash('base', 0.42, 0.54, 0.5, 0.56);
  e.folds([
    [28, 10, 298, -12, 26],
    [84, 6, 298, -10, 28, 0.9],
    [136, 6, 298, 2, 24, 0.7],
    [186, 6, 298, 4, 26, 0.7],
    [242, 6, 298, 10, 28, 0.9],
    [292, 10, 298, 14, 26],
  ]);
  e.soft('M-6 262H326V298H-6Z', 0.05, { blur: 50, alpha: 0.7 });
  mark(e, [160, 116, 196, 108]);
});
const bevel = 'M44 -6L42 30L32 60L28 92L34 122L52 166';
rich('bone-shield', 224, 224, (e) => {
  grained(e, 'red', 'edge');
  e.grain(...swatches.dark);
  e.wash('base', 0.6, 0.52, 0.4);
  for (let x = 28; x < 224; x += 34) {
    e.line(`M${x} -6V230`, 0.04, 3, 0.8);
    e.line(`M${x + 2.5} -6V230`, 0.86, 1.4, 0.5);
  }
  
  e.line('M112 112m-104 0a104 104 0 1 0 208 0a104 104 0 1 0 -208 0', 0.05, 5, 0.8);
});
// The head of an axe, its edge to the left.
rich('bone-axe', 160, 160, (e) => {
  grained(e, 'iron', 'edge');
  e.wash('base', 0.5, 0.42, 0.34);
  scarred(e, 9, 16);
  // The ground edge is bright and full of notches.
  e.soft(bevel, 0, { width: 9, blur: 9, alpha: 1, dy: 0 });
  e.fill('M44 -9L42 30L32 60L28 92L34 122L52 170H-9V-9Z', lit(0.7, 0.86, 0.64, 0, 160));
  const at = chance(17);
  for (let i = 0; i < 26; i++) {
    const y = 160 * at(i);
    e.line(
      `M${2 + 18 * at(i + 40)} ${y}l${8 + 18 * at(i + 80)} ${5 * at(i + 9) - 2}`,
      i % 2 ? 0.95 : 0.2,
      1.5,
      0.6,
    );
  }
  e.line(bevel, 0.94, 3, 0.8, 'trim');
  for (const y of [62, 92]) e.rivet(106, y, 6);
});
// ——— Shoulder guards ———
// What gives every orc his outline: a round dome of iron with lames stepping out from under it, each with a
// thick scalloped border. A guard is part of a ball about the shoulder. Its crown leans toward the neck,
// `turn` runs around the crown from behind (negative) over the outside to the front, and `fall` down from it.
// Below the widest ring the iron hangs on, flaring a little over the arm.
const crown = { at: [0.062, 0.028, 0], size: [0.182, 0.186, 0.196], lean: 0.33 };
const onGuard = (fall, turn, grow = 1, flare = 0.3) => {
  const { at, size, lean } = crown,
    up = [-sin(lean), cos(lean), 0],
    out = [cos(turn) * cos(lean), cos(turn) * sin(lean), sin(turn)],
    past = max(0, fall - PI / 2),
    k = past ? 1 + flare * past : sin(fall),
    h = past ? -past : cos(fall);
  return at.map((n, i) => n + size[i] * grow * (up[i] * h + out[i] * k));
};
// Each plate lists where its scallops meet, in degrees around the crown, with how far down they reach there.
// In between the edge rises by `arch`. `from` is where it begins and `grow` how far it stands out.
const cuts = {
  dome: {
    tips: [[-122, 84], [-74, 108], [-26, 99], [24, 97], [72, 112], [122, 86]],
    from: 0,
    arch: 13,
    grow: [1, 1.03],
    rows: [0, 0.3, 0.56, 0.8, 1],
    wide: 0.054,
  },
  lame: {
    tips: [[-94, 134], [-48, 143], [0, 140], [48, 145], [94, 136]],
    from: 80,
    arch: 17,
    grow: [0.95, 1.02],
    rows: [0, 0.4, 0.7, 1],
    wide: 0.047,
  },
};
const degrees = PI / 180;
const shell = (s, name, region) => {
  const { tips, from, arch, grow, rows, wide } = cuts[name],
    last = tips.length - 1,
    cols = [0, ...tips.slice(1).flatMap((_, i) => [0.2, 0.5, 0.8, 1].map((f) => (i + f) / last))];
  const at = (s0, u) => {
    const i = min(last - 1, Math.floor(u * last + 1e-6)),
      f = u * last - i,
      [turn, low] = [0, 1].map((k) => lerp(tips[i][k], tips[i + 1][k], f)),
      fall = lerp(from, low - arch * sin(PI * f) ** 0.6, s0);
    return onGuard(fall * degrees, turn * degrees, lerp(...grow, s0)).map((n) => n * s);
  };
  return slate(at, {
    rows,
    cols,
    wide: wide * s,
    high: 0.028,
    region: cell(region),
    strip: cell('bone-rim'),
    tucked: name !== 'dome',
  });
};
const shelled = ({ face, frame }, role) => [
  [face, role],
  [frame, 'cast'],
];
// Part of a cell, by its left, top, width and height in shares.
const part = (name, x, y, w, h) => {
  const { x: x0, y: y0, w: wide, h: high } = cell(name);
  return { x: x0 + wide * x, y: y0 + high * y, w: wide * w, h: high * h };
};
// Cloth torn off below a line of points. `hang(t)` says which way and how far it falls at its longest, and
// `ragged` how much of that is left at each step along it.
const shreds = [0.72, 0.34, 0.9, 0.5, 1, 0.42, 0.66, 0.3, 0.84, 0.58, 0.96, 0.4, 0.78];
const tearing = (line, hang, region, { steps = 12, seed = 0 } = {}) => {
  const rim = line.map((p, i) => [i / (line.length - 1), ...p]);
  return panel(2, steps, region, (x, v, r, c) => {
    const t = c / steps,
      long = r === 2 ? shreds[(c + seed) % 13] : r ? 0.26 + 0.1 * (c % 2) : -0.1,
      wave = c % 2 ? 1 : -1;
    return [...add(look(rim, t), hang(t, wave * v), long), 0.8 + 0.3 * v + 0.1 * wave * v, max(0.02, long)];
  });
};
// Red cloth hangs out from under the lowest lame.
const torn = ({ line }, s, region = 'bone-rag') =>
  tearing(
    line.slice(0, 13).map(([x, y, z]) => [x - 0.03 * s, y + 0.03 * s, z * 0.93]),
    (t, wave) => [(0.045 + 0.02 * wave) * s * sin(PI * t), -0.15 * s, 0.03 * s * (2 * t - 1)],
    cell(region),
  );
// Horns from their roots along a curve, each with its thickness. A band of iron holds the root.
const spur = (path, r, { sides = 8, steps = 2, region = 'bone-horn', band = 0.34 } = {}) => {
  const way = curve(path, steps),
    along = unit(add(way[1], way[0], -1)),
    side = unit(abs(along[1]) > 0.9 ? [1, 0, 0] : [along[2], 0, -along[0]]),
    face = [
      along[1] * side[2] - along[2] * side[1], along[2] * side[0] - along[0] * side[2],
      along[0] * side[1] - along[1] * side[0],
    ];
  const hoops = [[1.0, 0.62], [1.24, 0.52], [1.3, -0.1], [1.42, -0.6]].map(([k, up]) =>
    Array.from({ length: sides + 1 }, (_, i) => {
      const turn = (-i / sides) * 2 * PI;
      const edge = add(add(way[0], side, cos(turn) * r * k), face, sin(turn) * r * k);
      return add(edge, along, 2 * r * up * band);
    }),
  );
  return {
    horn: cord(way, (t) => r * (1 - 0.96 * t ** 1.35) * (1 + 0.1 * sin(PI * t)), {
      sides,
      region: cell(region),
      span: [0.05, 0.95],
      caps: false,
    }),
    collar: loft(hoops, {
      t: (row, c) => within(cell('bone-socket'), c / sides, [0, 0.12, 0.45, 1][row]),
      s: (row) => [1.1, 1.1, 0.95, 0.5][row],
      sharp: (row) => row === 1,
    }),
  };
};
// A six-sided stone from root to tip, broadest a little below its point.
const crystal = ([from, to], r) =>
  cord([0, 0.62, 1].map((t) => mix(from, to, t)), (t) => r * [0.72, 1, 0.04][Math.round(t * 2)], {
    sides: 6,
    region: cell('bone-stone'),
    caps: false,
  });
// Where a horn stands on a guard: [fall, turn] of its root in degrees, then its way in from there.
const tower = [[50, 12], [0.082, 0.034, 0.004], [0.144, 0.094, 0.014], [0.152, 0.178, 0.034], 0.054],
  behind = [[26, -50], [0.012, 0.064, -0.016], [0.034, 0.128, -0.016], 0.034],
  outward = [[100, 4], [0.062, 0.026, 0.004], [0.1, 0.07, 0.012], [0.108, 0.12, 0.022], 0.034],
  before = [[64, 56], [0.032, 0.034, 0.03], [0.05, 0.096, 0.042], 0.034],
  aback = [[62, -78], [0.02, 0.02, -0.045], [0.04, 0.06, -0.08], 0.034],
  high = [[26, 60], [0.006, 0.05, 0.012], [0.004, 0.1, 0.008], 0.024];
const horned = (list, rank, s, region = 'bone-horn', role = 'tusk') =>
  list.flatMap(([[fall, turn], ...way]) => {
    const r = way.pop() * s * (0.92 + 0.04 * rank),
      root = onGuard(fall * degrees, turn * degrees, 0.985),
      path = [root, ...way.map((p) => add(root, p, 0.9 + 0.08 * rank))],
      fine = r > 0.04 * s ? { sides: 9, steps: 3 } : { sides: 6, region },
      { horn: point, collar } = spur(scaled(path, s), r, fine);
    return [
      [point, role],
      [collar, 'cast'],
    ];
  });
// Each lists [geometry, what it is made of] for one shoulder. `k` is 0 on the weapon side.
const guards = [
  // Warriors: dark iron, great horns and torn red cloth beneath.
  (rank, k, s) => {
    const [low, dome] = ['lame', 'dome'].map((name) => shell(s, name, 'bone-dome'));
    const own = k ? [tower, outward] : [tower, behind, outward];
    return [
      [torn(low, s), 'torn'],
      ...[low, dome].flatMap((part) => shelled(part, 'cast')),
      ...horned([...own, ...(rank > 1 ? [aback] : []), ...(rank > 2 && !k ? [high] : [])], rank, s),
      ...(k ? horned([before], rank, s, 'bone-spike', 'cast') : []),
    ];
  },
  // Hunters: burnt leather under a thick pelt. The skull of a beast looks out over the weapon arm, and its
  // claws are set along the other.
  (rank, k, s) => {
    const [low, dome] = ['lame', 'dome'].map((name) => shell(s, name, 'bone-dome'));
    // The hide lies over the guard, and locks stand out from it all the way down.
    const over = saddle(
      scaled(
        [
          [-0.12, 0.16, -0.12, -0.02, 0.15],
          [-0.075, 0.262, -0.1, -0.04, 0.185],
          [0.01, 0.282, -0.05, -0.06, 0.2],
          [0.1, 0.236, 0.01, -0.05, 0.2],
        ],
        s,
      ),
      { arch: 0.7 },
    );
    const mane = [
      slate(over, {
        rows: [0, 0.3, 0.65, 1],
        cols: [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1],
        wide: 0,
        region: cell('bone-pelt'),
        tone: (v) => 0.7 + 0.3 * v,
      }).face,
      shag(
        (v, u) => over(v, 1 - u),
        [
          [0.95, 10], [0.66, 8, 1.05, [0.05, 0.95]], [0.36, 7, 1.05, [0.1, 0.9]], [0.08, 5, 0.9, [0.2, 0.8]],
        ],
        {
          region: cell('bone-fur'),
          long: 0.13 * s,
          rise: 0.2,
          fall: (v) => 0.2 + 0.9 * v * v,
          seed: k,
          tone: (v) => 0.84 + 0.26 * v,
        },
      ),
    ];
    const trophy = () => {
      const { bone, iron } = beastSkull((0.0016 + 0.0001 * rank) * s),
        set = (g) => g.rotateX(-0.35).rotateY(0.5).translate(0.15 * s, 0.12 * s, 0.16 * s);
      return [...bone.map((g) => [set(g), 'tusk']), ...iron.slice(1, 3).map((g) => [set(g), 'cast'])];
    };
    return [
      [torn(low, s, 'bone-shred'), 'rough'],
      ...[low, dome].flatMap((part) => shelled(part, 'hide')),
      ...mane.map((g) => [g, 'pelt']),
      ...(k ? horned([before, outward, aback, tower].slice(0, 2 + rank), rank, s) : trophy()),
    ];
  },
  // Mages: stiff embroidered cloth, two great horns, and small crystals that grow at the root of the first.
  (rank, k, s) => {
    const [low, dome] = ['lame', 'dome'].map((name) => shell(s, name, 'bone-mantle-star'));
    const crystals = [[20, 80, 0.074], [34, 52, 0.056], [36, 100, 0.05], [30, 128, 0.044], [46, 76, 0.04]]
      .slice(0, 2 + rank)
      .map(([fall, turn, long]) => {
        const root = onGuard(fall * degrees, turn * degrees, 0.96),
          out = unit(add(add(root, crown.at, -1), [0, 0.08, 0]));
        return crystal(scaled([root, add(root, out, long)], s), 0.3 * long * s);
      });
    return [
      [torn(low, s), 'field'],
      ...shelled(low, 'sash'),
      ...shelled(dome, 'field'),
      ...horned([tower, behind, before].slice(0, rank > 1 ? 3 : 2), rank, s),
      ...crystals.map((g) => [g, 'jewel']),
    ];
  },
  // Clerics: bright cloth, with a golden sun rising behind it and its disc in front.
  (rank, k, s) => {
    const [low, dome] = ['lame', 'dome'].map((name) => shell(s, name, 'bone-mantle-sun')),
      n = 5 + 2 * (rank > 1);
    const rays = Array.from({ length: n }, (_, i) => {
      const a = lerp(-0.5, 1.2, i / (n - 1)),
        way = [sin(a), cos(a), -0.1],
        root = [0.03 * s, 0.13 * s, -0.05 * s];
      return quill(
        add(root, way, 0.07 * s),
        add(root, way, (i % 2 ? 0.19 + 0.02 * rank : 0.27 + 0.035 * rank) * s),
        (i % 2 ? 0.024 : 0.036) * s,
        [0, 0.1, 1],
        cell('bone-spike'),
        0.25,
      );
    });
    return [
      [torn(low, s), 'sash'],
      ...shelled(low, 'sash'),
      ...shelled(dome, 'field'),
      ...rays.map((g) => [g, 'cast']),
      ...horned([outward, before].slice(0, rank > 1 ? 2 : 1), rank, s),
      ...[
        [plaque(disc(0.066 * s, 10), 0.026, { bevel: 0.2, region: cell('bone-disc-sun') }), 'gilded'],
        [setting([0, 0, 0.024], (0.024 + 0.004 * rank) * s, (0.027 + 0.005 * rank) * s), 'gem'],
      ].map(([g, role]) => [g.rotateX(-0.3).rotateY(0.3).translate(0.09 * s, 0.09 * s, 0.19 * s), role]),
    ];
  },
];

// ——— Hair ———
const strands = 'bone-hair';
// A bead of copper and steel around a braid.
const bead = (at, along, r, tall) => ring(at, along, r, tall, { sides: 7, region: cell('bone-bead') });
// A braid that ends in a loose tail below its beads.
const braid = (path, r, links = 4) => {
  const [low, end] = path.slice(-2),
    way = unit(add(end, low, -1));
  return [
    plait(path.slice(0, -1), r, links, { strands: 'bone-braid', span: [0, 1] }),
    bead(add(low, way, 0.004), way, r * 0.92, 0.024),
    lock([low, mix(low, end, 0.5), end], r * 0.95, r * 0.95, { strands, sides: 5, steps: 2 }),
  ];
};
// The way out of the head from any point of its hair.
const outOf = (p) => unit(add(p, [0, 0.01, -0.02], -1));
// A thick plait that reads from every side: fat strands take turns to cross over the middle.
const plaited = (points, r, links) => {
  const way = curve(points, 4),
    at = (t) => {
      const s = min(way.length - 1.001, max(0, t) * (way.length - 1)),
        i = Math.floor(s);
      return mix(way[i], way[i + 1], s - i);
    };
  return Array.from({ length: links }, (_, i) => {
    const step = 1 / (links + 1.1),
      k = r * (1 - 0.35 * i * step),
      side = i % 2 ? 1 : -1;
    const spots = [[-0.15, 0.1], [0.5, 0.66], [1.3, 0.56], [2.1, -0.3]].map(([far, out]) => {
      const t = (i + far) * step,
        p = at(t),
        along = unit(add(at(t + 0.03), at(t - 0.03), -1));
      return add(p, unit(cross(along, outOf(p))), side * out * k);
    });
    return cord(spots, (t) => [0.36 + 1.5 * t * (1 - t), 0.5 + 1.8 * t * (1 - t)].map((n) => n * k), {
      sides: 6,
      up: (_, k) => outOf(spots[k]),
      region: cell(strands),
      span: [(0.31 * i) % 0.6, ((0.31 * i) % 0.6) + 0.4],
      tone: (t, z) => (0.62 + 1.7 * t * (1 - t)) * (0.88 + 0.16 * z),
      caps: false,
    });
  });
};
// Its unbound end below the bead, in three locks of uneven length.
const loose = ([x, y, z], long) =>
  [[-0.012, 0.8, 0.004], [0.012, 1, -0.006], [0.002, 0.62, -0.02]].map(([aside, far, out], i) =>
    lock(
      [
        [x + 0.4 * aside, y, z + 0.4 * out], [x + 1.7 * aside, y - 0.45 * long * far, z + 1.6 * out],
        [x + 1.1 * aside, y - long * far, z + out],
      ],
      0.026,
      0.022,
      {
        ...{ strands, sides: 5, steps: 1, span: [0.3 * i, 0.3 * i + 0.3] },
        shape: (t) => 0.8 + 0.9 * t - 1.6 * t * t,
      },
    ),
  );
// Loose hair that falls from the back of the head over the shoulders, lock over lock. `rows` lists [half its
// width, height, depth] from the head down and `locks` what `shag` takes.
const mane = (rows, locks, long) => {
  const table = rows.map((row, i) => [i / (rows.length - 1), ...row]),
    at = (v, u) => {
      const [wide, y, z] = look(table, v),
        x = 1 - 2 * u;
      return [wide * x, y - 0.05 * v * x * x, z + 0.07 * x * x * (0.4 + v)];
    };
  return [
    weave(rows.length - 1, 6, (v, u) => ({
      p: at(0.92 * v, u),
      t: within(cell(strands), u, 0.3 + 0.7 * v),
      s: 0.66 + 0.3 * v,
    })),
    shag(at, locks, { region: cell(strands), kinds: 2, long, rise: 0.16, sway: 0.24, tone: () => 1.1 }),
  ];
};
// Orc: a high topknot that falls behind one shoulder, two braids with beads and a short beard.
const his = (a) => ({
  hair: [
    cap(
      a,
      [
        ball('', 0, 0.056, -0.034, 0.086, 0.111, 0.126),
        ball('', 0, 0, -0.074, 0.098, 0.13, 0.078, { k: 0.05 }),
        // It grows down to a point over his brow.
        ball('', 0, 0.112, 0.062, 0.03, 0.022, 0.034, { k: 0.02 }),
      ],
      { ripple: 0.0015, strands, cols: 18 },
    ),
    ...braid(
      [
        [0.084, 0.07, -0.01],
        [0.112, 0.03, 0.022],
        [0.124, -0.04, 0.056],
        [0.126, -0.13, 0.094],
        [0.126, -0.215, 0.12],
        [0.122, -0.3, 0.125],
      ],
      0.022,
    ).flatMap(both),
    // One thick tail, bound at its root and plaited to its end. It lies over the shoulders behind the arm
    // that swings the axe.
    lock([[0, 0.12, -0.05], [-0.003, 0.18, -0.055], [-0.012, 0.235, -0.085]], 0.05, 0.046, {
      strands,
      sides: 7,
      steps: 2,
      shape: (t) => 1 - 0.36 * sin(PI * min(1, t * 1.3)),
    }),
    ...plaited(
      [
        [-0.006, 0.205, -0.06], [-0.024, 0.262, -0.128], [-0.058, 0.24, -0.24], [-0.088, 0.162, -0.362],
        [-0.102, 0.036, -0.472], [-0.104, -0.09, -0.52],
      ],
      0.064,
      11,
    ),
    bead([-0.104, -0.102, -0.522], [0, -1, -0.12], 0.036, 0.026),
    ...loose([-0.104, -0.102, -0.522], 0.17),
    ...mane(
      [[0.09, 0.13, -0.14], [0.13, 0.142, -0.25], [0.165, 0.12, -0.355], [0.18, 0.03, -0.44]],
      [[0.98, 6, 1.1], [0.7, 5], [0.42, 4, 0.9, [0.15, 0.85]]],
      0.17,
    ),
    bead([-0.003, 0.176, -0.054], [-0.05, 1, -0.05], 0.036, 0.034),
  ],
  // A short soft beard over the chin.
  beard: [
    panel(4, 8, cell(strands), (u, v) => {
      const x = u * look([[0, 0.042], [0.35, 0.06], [0.75, 0.05], [1, 0.03]], v)[0],
        [y, z] = look([[0, -0.112, 0.112], [0.3, -0.138, 0.13], [0.65, -0.172, 0.128], [1, -0.206, 0.1]], v);
      return [x, y + 9 * x * x * v + 0.006 * v * sin(u * 14), z - 9 * x * x, 1, 0.1 + 0.5 * v];
    }),
  ],
  gold: [],
  rich: 0x40322e,
});

// Women tie it higher and wear the braids in front of the ears.
const hers = (a) => ({
  hair: [
    cap(
      a,
      [
        // It covers the temples and falls behind the ears.
        ball('', 0, 0.054, -0.036, 0.1, 0.114, 0.124),
        ball('', 0, -0.02, -0.078, 0.1, 0.11, 0.06, { k: 0.05 }),
      ],
      { ripple: 0.002, waves: 6, strands, cols: 17 },
    ),
    ...braid(
      [
        [0.055, 0.115, 0.05],
        [0.096, 0.062, 0.062],
        [0.108, -0.02, 0.068],
        [0.11, -0.11, 0.084],
        [0.116, -0.2, 0.1],
        [0.112, -0.29, 0.1],
      ],
      0.019,
    ).flatMap(both),
    lock([[0, 0.13, -0.07], [0, 0.195, -0.095], [0, 0.236, -0.14]], 0.05, 0.044, {
      strands,
      sides: 7,
      steps: 2,
      shape: (t) => 1 - 0.36 * sin(PI * min(1, t * 1.3)),
    }),
    ...plaited(
      [
        [0, 0.215, -0.105], [0, 0.245, -0.17], [0.004, 0.18, -0.245], [0.01, 0.03, -0.276],
        [0.014, -0.14, -0.27], [0.012, -0.3, -0.268],
      ],
      0.058,
      10,
    ),
    bead([0.012, -0.305, -0.268], [0, -1, 0], 0.032, 0.026),
    ...loose([0.012, -0.305, -0.268], 0.18),
    ...mane(
      [[0.07, 0.03, -0.142], [0.09, -0.06, -0.165], [0.11, -0.14, -0.2]],
      [[0.98, 5, 1.1], [0.55, 4, 1, [0.1, 0.9]]],
      0.14,
    ),
    bead([0, 0.165, -0.085], [0, 1, -0.4], 0.042, 0.026),
  ],
  gold: [],
  rich: 0x40322e,
});

const tatters = [
  0.02, 0.17, 0.05, 0.2, 0.0, 0.12, 0.03, 0.22, 0.02, 0.15, 0.05, 0.24, 0.0, 0.13, 0.04, 0.19, 0.06,
];

// ——— The warrior ———
const px = 0.0026; // One pixel of the painted hero on a tall one of ours.
const around = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
// A flat strap along a way over the body. `path` lists [t, u, v] and `at` is trunkAt or a limb's. Its cell
// covers `long` metres and is laid back and forth along it.
function strapped(at, path, wide, lift, region, long, n = 18) {
  const spot = (t) => look(path, t),
    e = 0.004;
  // Even steps along its length.
  const fine = around(90),
    way = [0];
  fine.slice(1).forEach((t, i) => {
    const [p, q] = [fine[i], t].map((k) => at(spot(k)[1], spot(k)[0], lift));
    way.push(way[i] + hypot(...add(q, p, -1)));
  });
  const far = way.at(-1),
    laps = max(1, Math.round(far / long)),
    paced = way.map((d, i) => [d / far, fine[i]]);
  return cast(
    (s, u) => {
      const [t] = look(paced, u),
        [x0, y0] = spot(t),
        [a, b] = [spot(max(0, t - 0.03)), spot(min(1, t + 0.03))];
      const middle = at(y0, x0, lift),
        gu = hypot(...add(at(y0, x0 + e, lift), middle, -1)) / e,
        gv = hypot(...add(at(y0 + e, x0, lift), middle, -1)) / e;
      const [x, y] = [(b[0] - a[0]) * gu, (b[1] - a[1]) * gv],
        k = ((s - 0.5) * wide) / hypot(x, y);
      return at(y0 + (x * k) / gv, x0 - (y * k) / gu, lift);
    },
    {
      rows: [0, 1],
      cols: around(n * laps),
      thick: 0.016,
      region,
      fold: (u) => 1 - abs(1 - ((u * laps) % 2)),
      shut: ['left', 'right'],
    },
  );
}
// A rolled edge of fur around a limb, its tufts pointing along `way`.
function furred(at, v, n, lift, long, up) {
  const line = around(n).map((u) => at(v, u, lift)),
    middle = line.slice(1).reduce((sum, p) => add(sum, p, 1 / n), [0, 0, 0]);
  return fringe(line, (i) => {
    const p = line[Math.floor(i) % n],
      out = unit(add(p, middle, -1));
    return add(up.map((x) => x * long), out, 0.3 * long);
  }, cell('bone-fur'), { ups: (i) => unit(add(line[i], middle, -1)) });
}
// Fur that stands up from a line around the trunk.
const ruff = (line, long) =>
  fringe(line, () => [0, long, 0], cell('bone-fur'), { ups: (i) => unit([line[i][0], 0.2, line[i][2]]) });
// How far down each column of the tabard is torn, in pixels of the picture, from the wearer's right.
const ragged = [
  [1097, 604], [1101, 610], [1106, 590], [1111, 618], [1115, 650], [1120, 628], [1127, 636], [1134, 660],
  [1140, 638], [1146, 622], [1152, 630], [1157, 598], [1164, 596], [1170, 578], [1177, 592],
];
// The belt skull, traced from the painting. Each point has its height above the belt.
const brow = [
  [1138, 283, 10], [1149, 288, 10], [1160, 297, 8], [1168, 308, 6], [1171, 321, 5], [1168, 332, 5],
  [1160, 344, 5], [1158, 360, 4], [1155, 371, 6], [1138, 378, 10], [1122, 371, 6], [1119, 360, 4],
  [1117, 344, 5], [1108, 333, 5], [1104, 322, 5], [1108, 308, 6], [1116, 297, 8], [1127, 288, 10],
];
const carved = [
  [1138, 296, 24], [1124, 303, 21], [1152, 303, 21], [1115, 312, 17], [1161, 312, 17],
  [1123, 317, 11], [1153, 317, 11], [1138, 316, 30], [1131, 325, 30], [1146, 325, 30], [1112, 324, 18],
  [1164, 324, 18], [1138, 333, 33], [1126, 337, 27], [1150, 337, 27], [1138, 350, 27], [1128, 350, 23],
  [1147, 350, 23], [1138, 358, 8], [1127, 360, 8], [1149, 360, 8], [1138, 368, 20], [1127, 367, 14],
  [1149, 367, 14],
];
// Everything on the front of the belt, around the middle of the skull and facing forward.
function beastSkull(size, coarse = false) {
  const trace = tracing([1098, 279, 80, 100], cell('bone-skull'), [1138, 334], size, true),
    at = ([x, y, z]) => trace.at(x, y, z);
  const skull = relief(trace, brow, carved);
  const tusk = cord(
    curve([[1111, 331, 14], [1108, 350, 24], [1112, 370, 30], [1122, 388, 32]].map(at), coarse ? 1 : 2),
    (t) => size * (9.5 * (1 - 0.9 * t ** 1.6)),
    { sides: coarse ? 4 : 6, region: cell('bone-tusk') },
  );
  const { horn: spire, collar } = horn(
    [[1094, 326, 10], [1079, 308, 17], ...(coarse ? [] : [[1079, 294, 20]]), [1091, 270, 24]].map(at),
    11 * size,
    { sides: coarse ? 4 : 6, region: cell('bone-horn'), socket: cell('bone-socket') },
  );
  const crest = cast(
    (s, u) => {
      const c = 2 * u - 1;
      return at([1138 + 41 * c, 262 + 15 * s + 20 * abs(c), 8 + 8 * (1 - abs(c))]);
    },
    { rows: [0, 1], cols: [0, 0.25, 0.5, 0.75, 1], thick: 0.022, region: cell('bone-crest') },
  );
  const boss = plaque(
    [[0, 19], [15, 6], [12, -10], [0, -19], [-13, -9], [-15, 6]].map(([x, y]) => [x * size, y * size]),
    0.026,
    { bevel: 0.3, region: cell('bone-boss') },
  ).translate(...at([1080, 357, 0]));
  return { bone: [skull, ...both(tusk), ...both(spire)], iron: [crest, ...both(collar), ...both(boss)] };
}

// Hunters wear what warriors forge as boiled leather, bordered with the same bare iron.
const tan = 0x6b4a34,
  sole = 0x5f4c40;
const craft = ({ kit, hunts, dress }, slot) => [hunts ? tan : ore(kit), dress(slot)];
// Iron stays iron however fine the gear is, and a cleric's is gilded.
const ore = (kit) => (!heroic(kit) ? kit.alloy : kit.job === 3 ? stuff.gold : iron);
const violet = 0x43305c,
  ivory = 0xbfae8e;
const field = (job) => (job === 3 ? ivory : violet);
const glow = paint('glow');
// Stones tell how fine a piece of gear is: amber on common gear, and then green, blue and purple.
const stones = { verdant: 0x3fae62, sapphire: 0x4688f0, amethyst: 0xa352f0 };
const stone = (kit, slot) => stones[kit.trim(slot)] ?? 0xd07a2c;
// Needlework is gold however fine the gear is.
const gilt = () => paint('dress', 'gold');

// Warriors and hunters.
// Women wear a studded collar, which joins the neck to the chest.
function choke({ p, kit, j, g, weights, piece, put, dress }) {
  const choker = piece('bone-choker', () =>
    cast(
      (s, u) => {
        const turn = u * 2 * PI,
          r = 1.4 * g.neck + 0.012 + 0.012 * s;
        return [
          -sin(turn) * r,
          j.neck[1] + lerp(0.052, 0, s) + 0.03 * cos(turn),
          j.neck[2] - 0.016 - cos(turn) * r * 1.04,
        ];
      },
      {
        rows: [0, 1],
        cols: around(12),
        thick: 0.014,
        region: cell('bone-strap'),
        shut: ['left', 'right'],
      },
    ),
  );
  p.pin(weights.head);
  p.accent(ore(kit));
  put(choker, stuff.leather, dress(0));
}

// An orc carries his head in front of his chest, with the jaw lower than the neck. So the line between them
// leans: the jaw goes with the head, and the nape and the ends of the braids stay with the chest.
const jawed = ({ neck }) => (x, y, z) => {
  const at = y - neck[1] + 0.8 * (z - neck[2]),
    head = ease(0, 0.1, at),
    chest = 1 - ease(-0.1, 0, at);
  return bind([[bones.head, head], [bones.neck, 1 - head - chest], [bones.chest, chest]]);
};
// An iron band around the brow, with a peak in front.
const circlet = () =>
  cast(
    (s, u) => {
      const turn = u * 2 * PI,
        peak = max(0, -cos(turn)) ** 8;
      return [
        -sin(turn) * (0.102 + 0.006 * s),
        lerp(0.106 + 0.03 * peak, 0.066 - 0.012 * peak, s),
        -0.028 - cos(turn) * (0.14 + 0.006 * s),
      ];
    },
    { rows: [0, 1], cols: around(16), thick: 0.012, region: cell('bone-rim'), shut: ['left', 'right'] },
  );
// The bare trunk under everything they wear.
const bared = ({ p, kit, a, woman, weights, piece, put, dress }) => {
  const body = piece('bone-body', () =>
    bodice(
      a,
      [0, 0.08, 0.17, 0.26, 0.35, 0.44, 0.52, 0.61, 0.8, 1].map((v) => ({
        v,
        // It ends inside the neck.
        lift: v > 0.7 ? -0.01 : v ? 0.001 : -0.05,
        paint: () => v / 0.66,
        // He leans over his belly, which needs light of its own. Hair shades his nape.
        tone: (u) =>
          (woman || v > 0.05 ? 1 : 0.62) + 0.6 * max(0, -cos(u * 2 * PI)) * peak(v / 0.9, 0.6),
      })),
      20,
      cell('bone-chest'),
    ),
  );
  p.pin(weights.trunk);
  p.accent(stuff.hide);
  put(body, kit.skin, dress(0));
};
const savage = {
  // Bare skin, bound by a studded strap.
  trunk(fit) {
    const { p, kit, a, woman, piece, put, dress, trunkAt } = fit;
    const { strap, side, top, trim } = piece('bone-trunk', () => ({
      strap: strapped(
        trunkAt,
        [
          [0, 0.68, 0.14], [0.12, 0.585, 0.26], [0.24, 0.47, 0.4], [0.36, 0.35, 0.53], [0.48, 0.22, 0.6],
          [0.6, 0.08, 0.57], [0.74, -0.08, 0.42], [0.87, -0.2, 0.24], [1, -0.32, 0.14],
        ],
        0.14,
        0.05,
        cell('bone-strap'),
        0.72,
        10,
      ),
      // A second one comes over the other shoulder and runs down his ribs.
      side: strapped(
        trunkAt,
        [[0, 0.62, 0.04], [0.3, 0.665, 0.18], [0.6, 0.71, 0.34], [1, 0.75, 0.56]],
        0.11,
        0.024,
        cell('bone-strap'),
        0.72,
        8,
      ),
      ...(woman && {
        top: bodice(
          a,
          [[0.25, 0], [0.26, 0.022], [0.35, 0.03], [0.45, 0.028], [0.6, 0.02]].map(([v, lift]) => ({
            v: (u) => v - 0.04 * cos(u * 4 * PI) * fade(0.25, 0.5, v),
            lift,
            paint: () => (v - 0.25) / 0.35,
          })),
          16,
          cell('bone-bodice'),
        ),
        trim: ruff(around(16).map((u) => trunkAt(0.25 - 0.04 * cos(u * 4 * PI), u, 0.022)), 0.045),
      }),
    }));
    bared(fit);
    p.accent(stuff.leather);
    if (woman) {
      put(top, ...craft(fit, 0));
      put(trim, stuff.hide, dress(0));
    }
    p.accent(ore(kit));
    if (!woman) put(side, stuff.leather, dress(0));
    put(strap, stuff.leather, dress(0));
    if (woman) choke(fit);
  },
  // A blood-red scarf, torn along its lower edge and longest on the weapon side.
  collar({ p, hunts, woman, weights, piece, put, dress, trunkAt }) {
    if (hunts) {
      // Hunters wrap their neck in fur. It dips in front, below his heavy jaw or her collar.
      const dip = woman ? 0.14 : 0.18;
      const pelt = piece('bone-ruff', () =>
        shag(
          (v, u) => trunkAt(v + dip * max(0, -cos(u * 2 * PI)) ** 0.6, u, 0.03 + 0.02 * (1 - v / 0.14)),
          [[0.13, 17], [0.07, 14], [0.01, 11]],
          { region: cell('bone-fur'), long: woman ? 0.13 : 0.17, rise: 0.3, seed: 2, step: 0.03 },
        ),
      );
      p.pin(weights.trunk);
      put(pelt, wolf, dress(0));
      return;
    }
    const n = 32,
      folded = [
        [0, -0.03], [0.06, 0.038], [0.22, 0.054], [0.36, 0.032], [0.56, 0.05], [0.78, 0.028], [1, 0.03],
      ],
      hem = [
        [0, 0.18], [0.2, 0.18], [0.32, 0.22], [0.42, 0.37], [0.5, 0.26], [0.6, 0.23], [0.75, 0.18], [1, 0.18],
      ],
      front = (u) => max(0, -cos(u * 2 * PI)),
      under = (s) => (woman ? 0.05 * min(1, 2 * s) : 0);
    // It lies in two thick folds. A second layer in their shade closes the gaps along the torn edge.
    const scarf = piece('bone-scarf', () => [
      weave(6, n, (_, u, r, c) => {
        const [s, lift] = folded[r],
          [low] = look(hem, u),
          torn = c % n ? 0.085 * (shreds[(c * 5) % 13] - 0.55) * (0.5 + front(u)) : 0,
          v = lerp(0.02 + 0.125 * front(u) ** 0.7, low + torn * s ** 3, s),
          roll = r && r < 6 ? 0.009 * sin(u * 26 + r * 2.4) : 0;
        return {
          p: trunkAt(v, u, lift + roll + under(s)),
          t: within(cell('bone-scarf'), u, s),
          s: 0.94 + 0.35 * front(u) - 0.12 * s,
        };
      }),
      weave(1, 16, (s, x, r, c) => {
        const u = lerp(0.29, 0.71, x),
          [low] = look(hem, u);
        return {
          p: trunkAt(low + (s ? 0.05 + 0.06 * (shreds[(c * 7) % 13] - 0.5) : -0.08), u, 0.016 + under(1)),
          t: within(cell('bone-scarf'), u, 0.62 + 0.38 * s),
          s: 0.5 + 0.12 * s,
        };
      }),
    ]);
    p.pin(weights.trunk);
    for (const layer of scarf) put(layer, blood, dress(0));
  },
  trousers({ p, kit, a, hunts, piece, pair, dress }) {
    p.accent(hunts ? stuff.leather : stuff.hide);
    const legs = piece('bone-legs', () =>
      legging(
        a,
        [-0.1, 0.16, 0.36, 0.56, 0.8, 1.06, 1.38].map((v) => ({
          v,
          lift: 0.001,
          paint: (_, t) => (t + 0.1) / 1.48,
        })),
        12,
        cell('bone-thigh'),
      ),
    );
    pair(legs, kit.skin, dress(7), 'leg');
  },
  boots(fit) {
    const { p, kit, a, hunts, robed, piece, pair, dress, legAt, j } = fit,
      made = craft(fit, 1);
    const parts = piece('bone-boots', () => {
      const cop = cast(
        (s, u) => {
          const c = 2 * u - 1;
          return legAt(
            lerp(0.56 + 0.12 * abs(c), 0.94, s),
            0.25 + 0.23 * c,
            0.03 + 0.03 * (1 - abs(c)) + 0.016 * (1 - s),
          );
        },
        {
          rows: [0, 1],
          cols: [0, 0.25, 0.5, 0.75, 1],
          lip: 0.012,
          band: [0.3, 0, 0, 0],
          thick: 0.024,
          region: cell('bone-cop'),
          turned: true,
          shut: ['bottom'],
        },
      );
      // A peak above, pinched sides and an arch below.
      const knee = cast(
        (s, u) => {
          const c = 2 * u - 1,
            [wide, lift] = look(
              [[0, 1, 0.066], [0.17, 0.98, 0.058], [0.5, 0.86, 0.048], [0.82, 0.92, 0.056], [1, 1.02, 0.078]],
              s,
            );
          return legAt(
            lerp(0.68 + 0.4 * abs(c) ** 0.9, 1.3 + 0.28 * abs(c) ** 1.1, s),
            0.25 + 0.245 * c * wide,
            lift + 0.046 * (1 - abs(c)),
          );
        },
        {
          rows: [0, 0.5, 1],
          cols: [0, 0.25, 0.5, 0.75, 1],
          lip: 0.014,
          band: [0.16, 0.1, 0.18, 0.1],
          thick: 0.036,
          region: cell('bone-knee'),
          turned: true,
        },
      );
      // Bands step down the shin, each out from under the last, and the lowest flares over the boot.
      const lame = (from, to, lift, flare, region, border) =>
        cast(
          (s, u) => {
            const front = max(0, sin(u * 2 * PI));
            return legAt(
              lerp(from, to, s) - 0.08 * front ** 2,
              u,
              lift + flare * s * (1 + 0.35 * abs(cos(u * 2 * PI))) + 0.022 * front ** 6,
            );
          },
          {
            rows: [0, 1],
            cols: around(12),
            lip: 0.01,
            band: [0, 0, border, 0],
            thick: 0.022,
            region: cell(region),
            fold: (u) => (u + 0.25) % 1.0001,
            shut: ['left', 'right', 'top'],
          },
        );
      const { upper, sole } = footwear(a, 'leather', {
        toe: 0.34,
        bulk: 1.04,
        tall: 1.2,
        skin: 'bone-boot',
        tread: 'bone-sole',
        sole: 0.062,
      });
      const [half, long] = a.girth.foot,
        [ax, ay, az] = j.foot,
        [ahead, side] = [
          [sin(0.34), cos(0.34)],
          [cos(0.34), -sin(0.34)],
        ];
      // A round cap of iron over the toes. Two cones stand behind its rim.
      const toes = (s, u) => {
        const [along, wide, high] = look(
            [
              [-0.6, 0.18, 1.1, 1.36], [0, 0.34, 1.32, 1.22], [0.3, 0.45, 1.38, 1.18], [0.6, 0.6, 1.28, 1.04],
              [0.82, 0.71, 0.98, 0.8], [0.94, 0.76, 0.66, 0.58], [1, 0.77, 0.6, 0.4],
            ],
            s,
          ),
          turn = (u - 0.5) * PI,
          x = wide * half * sin(turn) * 1.02,
          y = 0.05 + (high * ay - 0.05) * cos(turn) ** 0.46;
        return [ax + ahead[0] * along * long + side[0] * x, y, az + ahead[1] * along * long + side[1] * x];
      };
      const cap = cast(toes, {
        rows: [0, 0.45, 0.65, 0.82, 0.94, 1],
        cols: around(10),
        lip: 0.016,
        band: [0.25, 0, 0, 0],
        thick: 0.03,
        region: cell('bone-toe'),
        shut: ['left', 'right', 'bottom'],
      });
      // An iron welt runs around the cap along the ground, in line with the sole.
      const [left, right] = [0, 1].map((u) => [0, 0.4, 0.66, 0.86, 1].map((v) => toes(v, u))),
        tip = add(mix(left[4], right[4], 0.5), [ahead[0], 0, ahead[1]], 0.05 * long),
        trail = [...left, tip, ...right.reverse()],
        far = [0];
      trail.slice(1).forEach(([x, , z], i) => far.push(far[i] + hypot(x - trail[i][0], z - trail[i][2])));
      const welt = cast(
        (s, u) => {
          const [x, , z] = trail[Math.round(u * 10)],
            out = 1.065 + 0.03 * sin(PI * s);
          return [lerp(ax, x, out), lerp(0.078, 0.004, s), lerp(az, z, out)];
        },
        {
          rows: [0, 1],
          cols: around(10),
          lip: 0.008,
          thick: 0.022,
          region: part('bone-sole', 0.1, 0.26, 0.7, 0.44),
          fold: (u) => far[Math.round(u * 10)] / far[10],
          shut: ['left', 'right', 'bottom'],
        },
      );
      const cones = [0.36, 0.64].map((u) => {
        const root = toes(0.02, u);
        return cord(
          [0, 0.5, 1].map((t) => add(root, [0.24 * (u - 0.5) * t, 0.15 * t - 0.012, 0.03 * t])),
          (t) => 0.05 * (1.02 - t),
          { sides: 8, region: cell('bone-spike'), caps: false },
        );
      });
      return {
        cop,
        knee,
        lames: [
          lame(1.24, 1.52, 0.036, 0.012, 'bone-lames', 0.43),
          lame(1.43, 1.71, 0.04, 0.016, 'bone-lames', 0.43),
          lame(1.62, 1.92, 0.046, 0.046, 'bone-anklet', 0.72),
        ],
        upper,
        sole,
        cap: [cap, ...cones],
        welt,
        // Fur shows behind the knee, where the plates are strapped on.
        cuff: furred(legAt, 1.3, 11, 0.06, 0.15, [0, -1, 0]),
      };
    });
    pair(parts.upper, stuff.leather, dress(1), 'leg');
    pair([parts.sole, parts.welt], sole, dress(1), 'leg');
    // A robe hides the rest.
    if (robed) return;
    p.accent(ore(kit));
    pair([...parts.lames, ...parts.cap], ...made, 'leg');
    pair(parts.knee, ...made, bones.shin.map((b) => [b, 1]));
    pair(parts.cop, ...made, bones.leg.map((leg, k) => [leg, 0.6, bones.shin[k], 0.4]));
    if (hunts) pair(parts.cuff, stuff.hide, dress(1), 'leg');
  },
  sleeves({ p, kit, a, hunts, weights, piece, put, pair, dress, armAt }) {
    const { arm, armlet } = piece('bone-arms', () => ({
      arm: sleeve(
        a,
        [-0.7, -0.32, 0, 0.3, 0.62, 0.88, 1.04, 1.26].map((v) => ({
          v,
          lift: v < -0.5 ? -0.03 : v < -0.25 ? -0.012 : 0.001,
          paint: (_, t) => (t + 0.7) / 1.96,
        })),
        12,
        cell('bone-arm'),
      ),
      armlet: cast((s, u) => armAt(0.56 + 0.15 * s, u, 0.014), {
        rows: [0, 1],
        cols: around(10),
        thick: 0.016,
        region: cell('bone-armlet'),
        shut: ['left', 'right'],
      }),
    }));
    p.accent(hunts ? stuff.hide : blood);
    pair(arm, kit.skin, dress(0), 'arm');
    // One strap, on the shield arm.
    p.pin(weights.arm[1]);
    put(armlet, stuff.leather, dress(0));
  },
  bracers(fit) {
    const { p, kit, j, hunts, robed, piece, pair, dress, armAt } = fit,
      made = robed ? [iron, dress(6)] : craft(fit, 6);
    const parts = piece('bone-bracers', () => {
      const wrap = cast(
        (s, u) => armAt(lerp(1.14, 1.96, s), u, look([[0, 0.05], [0.4, 0.026], [1, 0.03]], s)[0]),
        {
          rows: [0, 0.4, 1],
          cols: around(12),
          thick: 0.02,
          region: cell('bone-wrap'),
          shut: ['left', 'right', 'top'],
        },
      );
      const plate = cast(
        (s, u) => {
          const c = abs(2 * u - 1);
          return armAt(
            lerp(1.06 + 0.12 * c, 1.88 - 0.05 * c, s),
            lerp(0.2, 0.8, u),
            look([[0, 0.092], [0.3, 0.066], [0.8, 0.05], [1, 0.076]], s)[0] + 0.014 * (1 - c),
          );
        },
        {
          rows: [0, 0.3, 0.6, 1],
          cols: [0, 0.3, 0.5, 0.7, 1],
          lip: 0.012,
          band: [0.1, 0.1, 0.12, 0.1],
          thick: 0.034,
          region: cell('bone-guard'),
        },
      );
      const spikes = [
        [1.32, 0.5],
        [1.62, 0.5],
      ].map(([v, u]) =>
        horn([0.07, 0.14, 0.2].map((lift, i) => add(armAt(v, u, lift), [0, 0.016 * i * i, 0])), 0.036, {
          sides: 5,
          region: cell('bone-horn'),
          socket: cell('bone-socket'),
        }),
      );
      return {
        wrap,
        plate,
        fur: furred(armAt, 1.14, 12, 0.056, 0.1, unit(add(j.arm, j.fore, -1))),
        horns: spikes.map(({ horn }) => horn),
        sockets: spikes.map(({ collar }) => collar),
      };
    });
    pair(parts.fur, stuff.hide, dress(6), 'arm');
    pair(parts.wrap, stuff.leather, dress(6), 'arm');
    p.accent(ore(kit));
    pair(parts.plate, ...made, 'arm');
    if (hunts || robed) return;
    pair(parts.sockets, ...made, 'arm');
    pair(parts.horns, stuff.fur, dress(6), 'arm');
  },
  hands(fit) {
    const { p, kit, a, robed, piece, put, pair, dress } = fit;
    const { fists, guard } = piece('bone-fists', () => {
      const { at } = handFrame(a);
      return {
        fists: [1, 0.34].map((curl) => hand(a, curl, cell('bone-fist'), { bulk: 1.04, knuckles: true })),
        guard: cast(
          (s, u) => {
            const c = 2 * u - 1;
            return at([
              0.05 - 0.028 * c * c + 0.006 * s,
              lerp(-0.045, 0.066 + 0.02 * c, s),
              0.058 * c * (1 - 0.12 * s),
            ]);
          },
          {
            rows: [0, 0.5, 1],
            cols: [0, 0.3, 0.7, 1],
            thick: 0.018,
            region: cell('bone-hand'),
            turned: true,
          },
        ),
      };
    });
    for (const k of [0, 1]) {
      p.pin([bones.hand[k], 1]);
      // The weapon hand is always closed.
      for (const part of fists[k === 0 && kit.armed ? 0 : 1])
        put(k ? part : reflect(part), kit.skin, dress(6));
    }
    p.accent(ore(kit));
    if (!robed) pair(guard, ...craft(fit, 6), bones.hand.map((b) => [b, 1]));
  },
  tabard({ p, kit, a, g, hip, top, hw, hd, hz, piece, put, dress }) {
    const from = 379,
      size = (0.8 * hip) / 285,
      half = (t) => lerp(0.76, 0.86, t) * hw;
    // Where the cloth hangs at `t` of its longest way down.
    const fall = (back) => (t) => {
      const y = top - (back ? 0.92 : 1) * 285 * size * t,
        s = back ? -1 : 1;
      const out = max(
        lerp(hd + 0.045, hd + 0.13 + g.thigh * 0.3, ease(0, 0.4, t)),
        s * a.torso.leave([0, max(y, hip), hz], [0, 0, s], 0.05 + 0.03 * ease(0.1, 0.3, t)),
      );
      return [y, hz + s * out];
    };
    const falls = [fall(0), fall(1)];
    const flaps = piece('bone-tabard', () =>
      falls.map((fall, back) =>
        panel(back ? 5 : 7, ragged.length - 1, cell('bone-tabard'), (_, v, r, c) => {
          const [x, low] = ragged[c],
            u = (x - 1137) / 40.5,
            t = ((low - from) / 285) * v,
            s = back ? -1 : 1,
            [y, z] = fall(t),
            wave = 0.35 * sin(u * 7) + 0.65 * cos(u * 4.4);
          return [
            s * u * half(t),
            y,
            z + s * (0.022 * t * wave - 0.03 * u * u),
            1 - 0.1 * t + 0.16 * t * wave,
            t,
          ];
        }),
      ),
    );
    kit.hung = pattern(a, { flaps: falls, wide: half(0.6), cop: 0.12, plate: 0.05 });
    p.accent(stuff.gold);
    flaps.forEach((flap, back) => {
      const low = falls[back](1)[0];
      p.pin((x, y) => bind(flapPins((top - y) / (top - low), back)));
      put(flap, blood, dress(7));
    });
  },
  // Plates hang from the belt and overlap like tiles: three in front of the thigh, each broader than the
  // last, and two over the hip. Ragged hide shows below them, and a red cloth falls between them on the
  // weapon side.
  hips(fit) {
    const { p, j, g, top, hw, hd, hz, hunts, weights, piece, put, pair, dress, legAt } = fit;
    const parts = piece('bone-hips', () => {
      const low = lerp(j.leg[1], j.shin[1], 0.5),
        tall = top - low,
        out = legAt(0.45, 0.5, 0.06)[0],
        ahead = legAt(0.45, 0.25, 0.08)[2] - hz;
      // Around the hips: `turn` in degrees from the front past the side to the back, `t` down to mid thigh.
      const place = (t, turn, lift = 0) => {
        const a = turn * degrees,
          k = ease(-0.15, 0.75, t),
          behind = max(0, -cos(a));
        return [
          sin(a) ** 0.9 * (lerp(hw + 0.02, out, k) + lift),
          top - tall * t,
          hz + sign(cos(a)) * abs(cos(a)) ** 0.7 * (lerp(hd + 0.03, ahead, k) + lift) * (1 - 0.12 * behind),
        ];
      };
      const front = [
        [-0.06, 0.46, [15, 60], 0.05, 0],
        [0.26, 0.76, [16, 68], 0.044, 1],
        [0.56, 1.06, [18, 76], 0.05, 0],
      ].map(([from, to, [near, far], lift, kind]) =>
        cast(
          (s, u) => place(
            lerp(from, to, s) + 0.05 * (1 - u) * s,
            lerp(near + 6 * (1 - s), far, u),
            lift + 0.014 * s + 0.016 * sin(PI * u),
          ),
          {
            rows: [0, 1],
            cols: [0, 0.4, 0.7, 1],
            lip: 0.013,
            band: [0, 0, 0.34, 0.15],
            thick: 0.03,
            region: cell('bone-tasset-' + kind),
            shut: ['top'],
          },
        ),
      );
      const side = [
        [0.3, 0.86, [70, 158], 0.075],
        [-0.08, 0.5, [64, 166], 0.1],
      ].map(([from, to, [near, far], lift]) =>
        cast(
          (s, u) => {
            const bow = sin(PI * u);
            return place(
              lerp(from + 0.05 * (1 - bow), to + 0.07 * bow, s),
              lerp(near + 8 * s, far - 6 * s, u),
              lift + 0.055 * s + 0.02 * bow,
            );
          },
          {
            rows: [0, 0.5, 1],
            cols: [0, 0.33, 0.66, 1],
            lip: 0.014,
            band: [0.17, 0.12, 0.2, 0.14],
            thick: 0.034,
            region: cell('bone-hip'),
          },
        ),
      );
      // Ragged hide, longest beside the tabard.
      const rim = (t, near, far, lift, n = 8) =>
        around(n).map((u) => place(typeof t === 'function' ? t(u) : t, lerp(near, far, u), lift));
      const hide = [
        tearing(rim(0.86, 16, 172, 0.012, 14), () => [0, -0.13, 0], cell('bone-shred'), { steps: 18 }),
        tearing(rim(0.05, 11, 25, 0.01, 2), (t, wave) => [0.02, -1.24 * tall, 0.05 + 0.01 * wave],
          cell('bone-shred'), { steps: 3, seed: 2 }),
      ];
      // The cloth is caught under the belt, pulled over the hip, and hangs free behind the leg.
      const cloth = panel(7, 8, cell('bone-rag'), (x, v, r, c) => {
        const across = c / 8 - 0.5,
          torn = r === 7 ? 0.2 * shreds[(c * 3) % 13] : 0,
          t = lerp(-0.02, 1.42 + torn, v),
          turn = lerp(34, 112, ease(-0.1, 0.8, v)) + across * lerp(26, 44, v),
          edge = across < 0 && r && r < 7 ? 5 * (r % 2) : 0,
          fold = sin(c * 2.2 + r * 0.5);
        return [
          ...place(t - 0.16 * across * v, turn + edge, 0.108 - 0.02 * v + 0.012 * fold),
          0.95 + 0.14 * fold,
          0.1 + 0.9 * v,
        ];
      });
      return { front, side, hide, cloth };
    });
    const seat = [0, 1].map((k) => [bones.hips, 0.45, bones.leg[k], 0.55]);
    pair(parts.hide, stuff.hide, dress(7), 'leg');
    p.accent(ore(fit.kit));
    pair([...parts.front, ...parts.side], ...craft(fit, 7), seat);
    p.pin((x, y, z) => {
      const loose = 0.5 * fade(g.thigh + j.shin[1], top, y);
      return bind([[bones.hips, 0.45 + 0.1 * loose], [bones.leg[0], 0.55 - 0.1 * loose]]);
    });
    put(reflect(parts.cloth), hunts ? 0x5a4431 : blood, dress(7));
  },
  belt(fit) {
    const { p, kit, a, job, woman, weights, piece, put, dress, trunkAt } = fit;
    const parts = piece('bone-belt', () => {
      const band = bodice(
        a,
        [
          [0.55, 0.01, 0], [0.575, 0.042, 0.04], [0.655, 0.036, 0.41], [0.658, 0.062, 0.44],
          [0.765, 0.066, 0.94],
          [0.775, 0.02, 1],
        ].map(([v, lift, t]) => ({ v, lift, paint: () => t })),
        20,
        cell('bone-belt'),
      );
      const { bone, iron } = beastSkull(px * 1.24);
      const place = (part) => mount(part, trunkAt, 0.69, 0.5, 0.05);
      const line = around(16).map((u) => trunkAt(0.57, u, 0.036));
      return {
        band,
        bone: bone.map(place),
        iron: iron.map(place),
        disc: place(plaque(disc(0.1, 12), 0.04, { bevel: 0.2, region: cell('bone-disc-sun') })),
        fur: ruff(line, 0.055),
      };
    });
    p.pin(weights.trunk);
    p.accent(stuff.leather);
    put(parts.fur, stuff.hide, dress(0));
    put(parts.band, ...craft(fit, 0));
    const [x, y, z] = trunkAt(0.665, 0.5, 0);
    p.pin(weights.trunk(x, y, z));
    // Clerics carry the sun on their belt, and all others the skull of a beast.
    if (job === 3) {
      p.accent(stone(kit, 0));
      put(parts.disc, ore(kit), gilt());
    }
    // The bodice of a woman leaves no room for the crest above it.
    for (const part of parts.iron.slice(job === 3 ? 3 : +woman)) put(part, ore(kit), dress(0));
    if (job !== 3) for (const part of parts.bone) put(part, stuff.fur, dress(0));
  },
  cloak({ p, kit, a, j, job, weights, hip, piece, put, dress }) {
    const cape = piece('bone-cloak', () => {
      const [, nape] = j.cape,
        wide = j.arm[0],
        n = 16,
        back = (y) => -a.torso.leave([0, y, j.chest[2]], [0, 0, -1], 0.05) + j.chest[2],
        fall = [];
      return panel(9, n, cell('bone-cloak'), (u, v, r, c) => {
        const [half] = look([[0, 0.5], [0.12, 0.84], [0.4, 0.98], [0.7, 1.16], [1, 1.36]], v),
          fold = 1 - 2 * abs(sin(u * PI * 2.32 + 0.35)) ** 0.75,
          // It lies flat where the skull is, so that no fold bends it.
          flat = ease(0.62, 0.86, abs(u) + 0.9 * ease(0.62, 0.9, v)),
          deep = (0.012 + 0.066 * ease(0.2, 1, v)) * lerp(0.16, 1, flat),
          y =
            lerp(nape + 0.015 - 0.05 * u * u, 0.1, v ** 0.92) + tatters[c] * hip * 1.25 * ease(0.74, 1, v);
        fall[r] = min(fall[r - 1] ?? 1, back(max(y, hip)));
        return [
          -u * half * wide - 0.3 * deep * cos(u * PI * 4.64 + 0.7),
          y,
          fall[r] - 0.02 - 0.14 * v ** 2 + 0.12 * u * u * (1 - 0.5 * v) - deep * (0.5 + 0.5 * fold),
          0.8 + 0.32 * fold * ease(0, 0.35, v),
        ];
      });
    });
    p.pin(weights.cape);
    p.accent(stuff.gold);
    put(cape, [blood, 0x5a4431, violet, blood][job], dress(9));
  },
  // Arrows in a case of burnt leather, with fur around its mouth.
  quiver({ p, a, j, rib, hip, piece, put, dress }) {
    const parts = piece('bone-quiver', () => {
      const size = hip / 1.06,
        from = [0, rib - 0.02, j.chest[2]],
        back = from[2] - a.torso.leave(from, [0, 0, -1], 0.03);
      const set = (part) =>
        part
          .scale(size, size, size)
          .rotateZ(-0.52)
          .rotateX(-0.12)
          .translate(-j.arm[0] * 0.18, rib - 0.2 * size, back - 0.1 * size);
      const rim = around(8).map((u) => [0.092 * sin(u * 2 * PI), 0.47, 0.092 * cos(u * 2 * PI)]);
      const shafts = [[-0.04, 0.01, 0.12], [0.03, 0.034, 0.16], [0.01, -0.04, 0.09], [0.05, -0.02, 0.13]];
      return {
        hide: [
          set(
            cord([[0, -0.08, 0], [0, 0.1, 0.004], [0, 0.3, 0.004], [0, 0.48, 0]], (s) => 0.066 + 0.026 * s, {
              sides: 8,
              region: cell('bone-tooled'),
            }),
          ),
        ],
        fur: [
          set(
            fringe(
              rim,
              () => [0, -0.13, 0],
              cell('bone-fur'),
              { ups: (i) => unit([rim[i][0], 0, rim[i][2]]) },
            ),
          ),
        ],
        rings: [0.46, 0.02].map((y) =>
          set(ring([0, y, 0], [0, 1, 0], 0.076 + 0.02 * (y > 0.1), 0.03, { region: cell('bone-socket') })),
        ),
        vanes: shafts.flatMap(([x, z, y]) =>
          [0, 1].map((n) =>
            set(
              blade(
                [[0.09, 0, 0], [0.05, 0.028, 0.003], [-0.06, 0.028, 0.003], [-0.1, 0.004, 0.003]],
                cell('bone-rag'),
              )
                .rotateY(n * 1.57 + x * 9)
                .translate(x, 0.5 + y, z),
            ),
          ),
        ),
      };
    });
    p.pin([bones.chest, 1]);
    for (const part of parts.hide) put(part, tan, dress(4));
    for (const part of parts.fur) put(part, stuff.hide, dress(4));
    for (const part of parts.rings) put(part, stuff.iron, dress(4));
    parts.vanes.forEach((vane, i) => put(vane, i % 4 < 2 ? blood : stuff.fur, dress(4)));
  },
  // Better hoods, helms and crowns keep the topknot free and carry horns.
  head(fit) {
    const { p, kit, a, j, job, grade, weights, piece, dress } = fit,
      rank = grade[3],
      helmed = kit.hat === 'helm',
      hooded = kit.hat === 'hood';
    outfit.head({
      ...fit,
      kit: { ...kit, hat: '' },
      weights: { ...weights, head: jawed(j) },
    });
    if (!kit.hat) return;
    const { at, size } = seat(a),
      place = (part, color, tile) => p(part, color, ...at, ...size, 0, 0, 0, tile);
    const parts = piece('bone-hat' + [job, rank], () => {
      const grown = 0.8 + 0.12 * rank,
        root = helmed || hooded ? [0.098, 0.1, 0.01] : [0.1, 0.12, 0.0];
      const bow = [[0, 0, 0], [0.05, 0.03, 0], [0.105, 0.09, 0.02], [0.1, 0.19, 0.05]];
      const tip = horn(bow.map((d) => add(root, d, grown)), 0.034, {
        region: cell('bone-horn'),
        socket: cell('bone-socket'),
      });
      const { bone, iron } = beastSkull(0.00125, true),
        brow = (g) => g.rotateX(-0.3).translate(0, 0.106, helmed ? 0.112 : 0.118);
      const n = 5 + 2 * (rank > 1);
      return {
        tusk: [...both(tip.horn), ...(job < 2 ? bone.map(brow) : [])],
        cast: [
          ...both(tip.collar),
          ...(job < 2 ? iron.slice(1, 3).map(brow) : []),
          ...(helmed ? helm(a) : []),
          ...(job > 1 ? [circlet()] : []),
          // The sun rises over the brow of a cleric.
          ...(job === 3
            ? Array.from({ length: n }, (_, i) => {
                const turn = lerp(-1, 1, i / (n - 1)),
                  way = [sin(turn), cos(turn), -0.15];
                return quill(
                  add([0, 0.09, 0.09], way, 0.05),
                  add([0, 0.09, 0.09], way, i % 2 ? 0.14 : 0.19 + 0.015 * rank),
                  0.018,
                  [0, 0.15, 1],
                  cell('bone-spike'),
                  0.25,
                );
              })
            : []),
        ],
        pelt: hooded ? hood(a) : [],
        // Crystals grow from the brow of a mage.
        stone: job === 2
          ? [-2, -1, 0, 1, 2].map((i) => {
              const root = [0.03 * i, 0.1, 0.108 - 0.006 * i * i],
                tip = add(root, [0.014 * i, 0.09 - 0.017 * abs(i), 0.012]);
              return crystal([root, tip], 0.015 - 0.002 * abs(i));
            })
          : [],
      };
    });
    for (const part of parts.tusk) place(part, stuff.fur, dress(3));
    for (const part of parts.cast) place(part, ore(kit), dress(3));
    for (const part of parts.pelt) place(part, stuff.hide, dress(3));
    for (const part of parts.stone) place(part, stone(kit, 3), dress(3));
  },
};
const scalp = [
  ball('', 0, 0.062, -0.028, 0.092, 0.116, 0.134),
  ball('', 0, 0.02, -0.075, 0.1, 0.1, 0.078, { k: 0.05 }),
];
// The pelt of a beast, drawn over the head from the brow to the neck.
function hood(a) {
  const around = (from, to, n, y, wide) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const turn = lerp(from, to, i / n) * 2 * PI;
      return [0.12 * wide * sin(turn), y - 0.02 * cos(turn), 0.15 * wide * cos(turn) - 0.024];
    });
  return [
    cap(a, scalp, { ripple: 0.006, strands: 'bone-pelt', cols: 14 }),
    ruff(around(-0.14, 0.14, 5, 0.1, 1), -0.05),
    ruff(around(0.24, 0.76, 9, 0.08, 1.02), -0.2),
    ruff(around(0.28, 0.72, 8, 0.0, 1.06), -0.2),
  ];
}
// A cap of dark iron with a band around the brow and a plate over each cheek.
function helm(a) {
  const cheek = cast(
    (s, u) => {
      const x = lerp(0.118, 0.1 - 0.012 * u, s);
      return [x, lerp(0.05, -0.12 + 0.05 * (1 - u), s), lerp(-0.03, 0.062, u) + 0.012 * s];
    },
    {
      rows: [0, 0.6, 1],
      cols: [0, 0.5, 1],
      thick: 0.012,
      region: cell('bone-hand'),
      turned: true,
    },
  );
  const band = cast(
    (s, u) => {
      const turn = u * 2 * PI;
      return [0.118 * sin(turn), 0.05 + 0.045 * (1 - s) - 0.014 * cos(turn), 0.15 * cos(turn) - 0.024];
    },
    {
      rows: [0, 1],
      cols: around(14),
      thick: 0.016,
      region: cell('bone-rim'),
      shut: ['left', 'right'],
    },
  );
  return [
    cap(a, scalp, { ripple: 0, strands: 'bone-dome', cols: 14 }),
    band,
    ...both(cheek),
  ];
}

// Mages and clerics. Their robes are cut alike and differ in what is embroidered on them.
const mystic = {
  ...savage,
  // A wrapped robe that falls open over the chest, under a string of fangs. Its edge lies well below the
  // jaw, because he carries his head in front of his chest.
  trunk(fit) {
    const { p, kit, a, job, woman, weights, piece, put, dress, trunkAt } = fit;
    const { vest, lapel, fangs, string, disc: gold } = piece('bone-vest' + job, () => {
      const lace = (u) => {
          const front = -cos(u * 2 * PI);
          return trunkAt(0.05 + 0.23 * max(0, front) ** 1.5, u, 0.024 + 0.012 * front);
        },
        spots = [-3, -2, -1, 1, 2, 3],
        deep = woman ? 0.4 : 0.47,
        edge = (u) => look([[0, deep], [0.36, 0.17], [0.5, 0.1], [0.7, 0.05], [1, 0.03]], abs(2 * u - 1))[0];
      return {
        vest: bodice(
          a,
          [0, 0.1, 0.24, 0.4, 0.56, 0.72, 0.87, 1].map((s) => ({
            v: (u) => lerp(edge(u), 0.76, s),
            lift: s && s < 0.9 ? 0.02 : 0.012,
            paint: (_, v) => v / 0.76,
          })),
          20,
          cell('bone-vest'),
        ),
        lapel: track(
          trunkAt,
          around(28).map((u) => [edge(u) + 0.004, u]),
          0.022,
          0.062,
          0.016,
          { closed: true, region: cell('bone-lapel'), whole: 0.5, from: 0 },
        ),
        string: cord(
          around(18).slice(0, -1).map(lace),
          0.011,
          { sides: 4, closed: true, region: cell('bone-strap') },
        ),
        fangs: spots.map((i) => {
          const from = lace(0.5 + i * 0.05);
          const line = [from, add(from, [0, -0.045, 0.014]), add(from, [0, -0.1, 0.006])];
          return cord(line, (t) => 0.017 * (1.05 - t), {
            sides: 5,
            region: cell('bone-horn'),
            caps: false,
          });
        }),
        disc: mount(
          plaque(
            disc(0.062, 10),
            0.024,
            { bevel: 0.2, region: cell('bone-disc-' + (job === 3 ? 'sun' : 'star')) },
          ),
          trunkAt,
          0.31,
          0.5,
          0.03,
        ),
      };
    });
    bared(fit);
    put(vest, field(job), gilt());
    put(lapel, blood, gilt());
    put(string, stuff.leather, dress(0));
    for (const part of fangs) put(part, stuff.fur, dress(0));
    p.accent(stone(kit, 0));
    put(gold, ore(kit), gilt());
    if (woman) choke(fit);
  },
  collar() {},
  trousers() {},
  sleeves({ p, a, job, piece, pair }) {
    const sleeves = piece('bone-sleeves', () =>
      sleeve(
        a,
        [-0.7, -0.35, -0.05, 0.22, 0.5, 0.8, 1.05, 1.25].map((v) => ({
          v,
          lift: look([[-0.7, -0.03], [-0.05, 0.012], [0.5, 0.024], [1.05, 0.024], [1.25, 0.016]], v)[0],
          paint: (_, t) => (t / 1.25) * 0.62,
        })),
        12,
        cell('bone-sleeve'),
      ),
    );
    p.accent(blood);
    pair(sleeves, field(job), gilt(), 'arm');
  },
  // The same bracers as a warrior's, over the torn end of a red sleeve.
  bracers(fit) {
    const { j, piece, pair, armAt } = fit,
      way = add(j.fore, j.arm, -1);
    const sleeve = piece('bone-cuffs', () =>
      tearing(
        around(12).map((u) => armAt(0.74, u, 0.045)),
        (t, wave) => add(way.map((n) => 0.62 * n), armAt(0.74, t, 0.03 * wave), 0).map(
          (n, i) => n + 0.05 * (armAt(1, t, 1)[i] - armAt(1, t, 0)[i]),
        ),
        cell('bone-rag'),
        { steps: 16 },
      ),
    );
    pair(sleeve, blood, gilt(), 'arm');
    savage.bracers(fit);
  },
  robe(fit) {
    const { p, kit, a, j, g, job, top, piece, put, dress, hw, hd, hz } = fit;
    // Wide enough for the legs inside at every height, and no wider than the feet at the hem.
    const cut = (t) => {
      const snug = 0.94 + 0.06 * ease(0, 0.1, t),
        [wide] = look(
          [
            [0, (hw + 0.03) * 1.02],
            [0.22, (hw + 0.03) * 1.2],
            [0.52, max(j.shin[0] + g.knee * 1.5, hw * 1.4)],
            [1, max(j.foot[0] + g.foot[0] * 1.35, hw * 1.68)],
          ],
          t,
        );
      return [lerp(top, 0.1, t), wide * snug, (hd + 0.035) * (1.06 + 0.86 * t ** 0.8) * snug, hz];
    };
    const share = 0.86,
      across = (t) => hw * lerp(0.6, 0.78, t),
      before = (t) => {
        const [y, , d, z] = cut(t * share);
        return [y, z + d + 0.02];
      };
    const { skirt, over, stole } = piece('bone-robe' + job, () => {
      const skirt = gown(
        [0, 0.05, 0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.69, 0.78, 0.89, 1].map(cut),
        36,
        cell('bone-robe-' + (job === 3 ? 'sun' : 'star')),
        { folds: 9, deep: 0.085 },
      );
      // The hem is worn to tatters.
      const { position } = skirt.attributes;
      for (let i = 0; i < position.count; i++)
        if (position.getY(i) < 0.12) position.setY(i, 0.1 + 0.32 * tatters[(i * 5) % 17]);
      return {
        skirt,
        // Ragged hide hangs from the belt over a longer layer of torn red cloth.
        over: [[0.4, 0.05, 'bone-rag', 3], [0.2, 0.075, 'bone-shred', 0]].map(([long, lift, name, seed]) => {
          const at = (t, turn, out) => {
            const [y, w, d, z] = cut(t);
            return [(w + out) * sin(turn), y, z + (d + out) * cos(turn)];
          };
          return [0, 1, 2, 3].map((k) => {
            const turn = (u) => ((22 + 79 * (k % 2) + 79 * u) * (k < 2 ? 1 : -1) + 360) * degrees;
            return tearing(
              around(8).map((u) => at(0.01, turn(u), lift - 0.02)),
              (t, wave) => add(at(long, turn(t), lift + 0.02 * wave), at(0.01, turn(t), lift - 0.02), -1),
              cell(name),
              { steps: 11, seed: seed + 4 * k },
            );
          });
        }),
        stole: panel(10, 6, cell('bone-stole-' + (job === 3 ? 'sun' : 'star')), (u, v) => {
          const [y, z] = before(v);
          return [u * across(v), y - 0.09 * (1 - abs(u)) * v, z - 0.03 * u * u, 1.04 - 0.1 * v];
        }),
      };
    });
    kit.hung = pattern(a, { skirt: cut, flaps: [before], wide: across(0.6) });
    p.accent(blood);
    p.pin((x, y, z) => {
      const t = (top - y) / (top - 0.1),
        [, w, d, z0] = cut(min(1, max(0, t)));
      return bind(skirtPins(t, Math.atan2(x / w, (z - z0) / d)));
    });
    put(skirt, field(job), gilt());
    over.forEach((parts, i) => parts.forEach((part) => put(part, i ? stuff.hide : blood, dress(7))));
    p.pin((x, y) => bind(flapPins((top - y) / (top - before(1)[0]), 0)));
    put(stole, blood, gilt());
  },
  shoulderguards({ p, kit, pins, woman, job, grade, piece, dress }) {
    const rank = grade[5],
      made = [0, 1].map((k) =>
        piece('bone-guard' + [job, rank, k], () => {
          const s = (woman ? 1.24 : 1.98) * (0.95 + 0.03 * rank);
          return guards[job](rank, k, s).map(([g, role]) => [
            woman ? g.translate(0.03, 0, 0) : g.translate(0.085, -0.04, 0),
            role,
          ]);
        }),
      );
    const colours = { ...roles(kit, dress(5)), jewel: [stone(kit, 5), dress(5)], gem: [stone(kit, 5), glow] };
    p.accent(stone(kit, 5));
    for (const k of [0, 1]) {
      p.pin([bones.clavicle[k], 0.62, bones.arm[k], 0.38]);
      for (const [g, role] of made[k]) {
        const [color, tile] = colours[role];
        p(k ? g : reflect(g), color, ...pins[bones.arm[k]], 1, 1, 1, 0, 0, 0, tile);
      }
    }
  },
};

// What a warrior's own shoulder guards and arms are made of.
const roles = (kit, tile = kit.dress ?? paint('dress', kit.trim(5))) => ({
  cast: [ore(kit), tile],
  gilded: [ore(kit), gilt()],
  tusk: [stuff.fur, tile],
  torn: [blood, tile],
  jewel: [stone(kit, 4), tile],
  gem: [stone(kit, 4), glow],
  hide: [tan, tile],
  pelt: [wolf, tile],
  rough: [stuff.hide, tile],
  field: [field(kit.job), gilt()],
  sash: [blood, gilt()],
});
const arms = {
  // A bearded axe, with a spike of horn behind it. Better ones have two heads.
  axe(rank) {
    const trace = tracing([0, 0, 160, 160], cell('bone-axe'), [126, 76], 0.0046),
      heads = rank > 1 ? 2 : 1;
    const head = relief(
      trace,
      [
        [122, 50, 8], [98, 46, 8], [72, 32, 5], [38, 4], [20, 26], [8, 56], [13, 62], [5, 88], [9, 118],
        [24, 152], [46, 130], [62, 110], [84, 102, 5], [100, 104, 8], [122, 102, 8],
      ],
      [[42, 34, 7], [32, 62, 7], [28, 92, 7], [35, 120, 6], [66, 72, 7], [98, 76, 9]],
      { both: true },
    );
    const spike = (points, r) => horn(points, r, { region: cell('bone-horn'), socket: cell('bone-socket') });
    const spikes = [
      spike([[0, 0.92, 0], [0, 1.02, 0.01], [0, 1.16, 0.03]], 0.036),
      ...(heads > 1 ? [] : [spike([[0, 0.72, -0.05], [0, 0.74, -0.16], [0, 0.68, -0.28]], 0.05)]),
    ];
    const haft = (points, r, name) => cord(points, r, { sides: 7, region: cell(name) });
    return {
      cast: [
        ...[head, head.clone().rotateY(PI)].slice(0, heads).map((g) => g.translate(0, 0.72, 0)),
        ...spikes.map(({ collar }) => collar),
        ...[0.9, 0.5, -0.44].map(
          (y) => ring([0, y, 0], [0, 1, 0], 0.044, 0.05, { region: cell('bone-socket') }),
        ),
      ],
      tusk: spikes.map(({ horn }) => horn),
      grip: [haft([[0, -0.46, 0], [0, 0.2, 0], [0, 0.92, 0]], 0.028, 'bone-strap')],
      torn: [
        fringe(
          around(5).map((u) => [0.034 * cos(-u * 2 * PI), 0.47, 0.034 * sin(-u * 2 * PI)]),
          (i) => [0, -0.16 - 0.05 * sin(i * 3), 0.02],
          cell('bone-rag'),
          { ups: (i) => [cos(-((i + 0.5) / 5) * 2 * PI), 0, sin(-((i + 0.5) / 5) * 2 * PI)] },
        ),
      ],
    };
  },
  // Two great horns bound together make a bow.
  bow(rank) {
    const { bright, string, gem, arrow, point } = arsenal.bow(rank);
    const limb = [
      [0, 0.08, 0], [0, 0.24, 0.055], [0, 0.46, 0.05], [0, 0.68, -0.06], [0, 0.84, -0.2], [0, 0.94, -0.22],
      [0, 0.99, -0.16],
    ];
    const parts = [1, -1].map((k) => ({
      horn: cord(
        curve(limb.map(([x, y, z]) => [x, k * y, z]), 2),
        (t) => [0.034 + 0.012 * sin(PI * t) - 0.022 * t, 0.034 * (1 - 0.7 * t)],
        { sides: 6, up: [1, 0, 0], region: cell('bone-horn') },
      ),
      ring: ring([0, k * 0.13, 0.015], [0, 1, 0.3 * k], 0.05, 0.05, { region: cell('bone-socket') }),
      rag: fringe(
        around(4).map((u) => [0.04 * cos(u * 2 * PI), k * 0.17, 0.02 - 0.04 * sin(u * 2 * PI)]),
        (i) => [0, -0.13 - 0.05 * sin(i * 3), -0.02],
        cell('bone-rag'),
        { ups: (i) => [cos(((i + 0.5) / 4) * 2 * PI), 0, -sin(((i + 0.5) / 4) * 2 * PI)] },
      ),
      barb: horn(
        [[0, k * 0.5, 0.06], [0, k * 0.56, 0.12], [0, k * 0.66, 0.15 + 0.02 * rank]],
        0.022 + 0.003 * rank,
        { sides: 5, region: cell('bone-horn'), socket: cell('bone-socket') },
      ),
    }));
    return {
      tusk: parts.flatMap(({ horn, barb }) => [horn, barb.horn]),
      cast: parts.flatMap(({ ring, barb }) => [ring, barb.collar]),
      torn: parts.map(({ rag }) => rag),
      grip: [
        cord([[0, -0.13, 0], [0, 0, 0.008], [0, 0.13, 0]], 0.036, { sides: 7, region: cell('bone-strap') }),
      ],
      ...{ bright, string, gem, arrow, point },
    };
  },
  // A bone staff. The horns of a skull hold the crystal.
  staff(rank) {
    const shaft = [[0, -0.95, 0], [0.014, -0.4, 0], [-0.01, 0.3, 0.01], [0.008, 0.8, -0.006], [0, 1.14, 0]];
    const { bone, iron } = beastSkull(0.0027, true),
      at = (g) => g.translate(0, 1.1, 0.035);
    const arms = horn(
      [[0.06, 1.14, 0], [0.17, 1.2, 0], [0.21, 1.38, 0], [0.12, 1.56 + 0.03 * rank, 0]],
      0.044,
      { region: cell('bone-horn'), socket: cell('bone-socket') },
    );
    return {
      grip: [
        cord(curve(shaft, 2), (t) => 0.026 + 0.012 * t, {
          sides: 7,
          region: cell('bone-strap'),
        }),
      ],
      cast: [
        ...[-0.9, -0.12, 0.26, 0.86].map(
          (y) => ring([0, y, 0], [0, 1, 0], 0.044, 0.05, { region: cell('bone-socket') }),
        ),
        ...both(arms.collar),
        ...iron.slice(1, 3).map(at),
      ],
      tusk: [...both(arms.horn), ...bone.map(at)],
      torn: [
        fringe(
          around(5).map((u) => [0.046 * cos(-u * 2 * PI), 0.86, 0.046 * sin(-u * 2 * PI)]),
          (i) => [0, -0.2 - 0.06 * sin(i * 3), 0.02],
          cell('bone-rag'),
          { ups: (i) => [cos(-((i + 0.5) / 5) * 2 * PI), 0, sin(-((i + 0.5) / 5) * 2 * PI)] },
        ),
      ],
      jewel: [
        crystal([[0, 1.18, 0], [0, 1.6 + 0.03 * rank, 0]], 0.07),
        ...both(crystal([[0.02, 1.2, 0.03], [0.09, 1.38 + 0.02 * rank, 0.04]], 0.034)),
        crystal([[0, 1.2, -0.03], [-0.02, 1.4 + 0.02 * rank, -0.08]], 0.034),
      ],
    };
  },
  // A golden sun on a leather haft, with rays of iron and horn.
  mace(rank) {
    const rays = Array.from({ length: 8 }, (_, i) => {
      const turn = ((i + 0.5) * PI) / 4,
        way = [0, cos(turn), sin(turn)],
        from = [0, 0.72, 0];
      return quill(
        add(from, way, 0.1),
        add(from, way, (i % 2 ? 0.2 : 0.27) + 0.015 * rank),
        0.036,
        [1, 0, 0],
        cell('bone-spike'),
        0.25,
      );
    });
    const face = (turn) =>
      plaque(
        disc(0.14, 12),
        0.05,
        { bevel: 0.2, region: cell('bone-disc-sun') },
      ).rotateY(turn).translate(0, 0.72, 0);
    return {
      grip: [
        cord([[0, -0.42, 0], [0, 0.1, 0], [0, 0.6, 0]], 0.029, { sides: 7, region: cell('bone-strap') }),
      ],
      cast: [
        face(PI / 2),
        face(-PI / 2),
        ...rays,
        ...[-0.4, 0.1, 0.54].map(
          (y) => ring([0, y, 0], [0, 1, 0], 0.044, 0.05, { region: cell('bone-socket') }),
        ),
      ],
      torn: [
        fringe(
          around(5).map((u) => [0.04 * cos(-u * 2 * PI), 0.52, 0.04 * sin(-u * 2 * PI)]),
          (i) => [0, -0.18 - 0.05 * sin(i * 3), 0.02],
          cell('bone-rag'),
          { ups: (i) => [cos(-((i + 0.5) / 5) * 2 * PI), 0, sin(-((i + 0.5) / 5) * 2 * PI)] },
        ),
      ],
      gem: [PI / 2, -PI / 2].map((turn) =>
        setting([0, 0, 0.05], 0.04 + 0.004 * rank, 0.05 + 0.004 * rank).rotateY(turn).translate(0, 0.72, 0),
      ),
    };
  },
  // Red planks within an iron rim, and the horned skull in the middle.
  shield(rank) {
    const outline = disc(0.42, 14),
      { bone, iron } = beastSkull(0.0044, true);
    const spikes = Array.from({ length: 6 }, (_, i) => ((i + 0.5) / 6) * 2 * PI).map(
      (turn) =>
        horn(
          [0.41, 0.48, 0.55 + 0.03 * rank].map((r, i) => [r * cos(turn), r * sin(turn), 0.02 + 0.02 * i * i]),
          0.036,
          { sides: 5, region: cell('bone-horn'), socket: cell('bone-socket') },
        ),
    );
    return {
      torn: [board(outline, 0.1, cell('bone-shield'), 0)],
      back: [board(outline, 0.1, cell('leather'), 1)],
      cast: [
        cast(
          (s, u) => {
            const r = 0.385 + 0.075 * s,
              turn = -u * 2 * PI;
            return [r * sin(turn), r * cos(turn), 0.036 - 0.014 * s];
          },
          { rows: [0, 1], cols: around(16), thick: 0.05, region: cell('bone-rim'), shut: ['left', 'right'] },
        ),
        ...spikes.map(({ collar }) => collar),
        ...iron.slice(0, 3).map((g) => g.translate(0, 0, 0.09)),
      ],
      tusk: [...spikes.map(({ horn }) => horn), ...bone.map((g) => g.translate(0, 0, 0.09))],
    };
  },
};
const wear = Object.fromEntries(
  Object.keys(mystic).map((part) => [
    part,
    (fit) => ((heroic(fit.kit) && (fit.robed ? mystic : savage)[part]) || outfit[part])(fit),
  ]),
);
export const orc = {
  name: 'orc',
  metal: 'iron',
  ...wear,
  arms,
  roles,
  guard: (kit, k, s) => guards[kit.job](kit.grade[5], k, s),
  hair: [his, hers],
  nod: jawed,
  hem: (c) => tatters[c],
};
