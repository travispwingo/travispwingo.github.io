// The hide and iron of the orc on the menu, as they lie on the sheet. bonehide.js cuts them to the body.
import { bleed } from './brushwork.js';
import { folio } from './forge.js';
import { lit } from './garments.js';
import { armour } from './tables/armour.js';

const { sin, cos, PI, abs, hypot, min, max, sign } = Math;
const { rich } = folio('orc');

// ——— Paint ———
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
// ——— The hero of the menu, unwrapped ———
// The red of old cloth. The game is lit more warmly than the painting, so it is mixed a little duller.
const { blood } = armour;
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

export {
  badge, swatches, grained, forged, chance, ironed, beaten, bevelled, veined, ridged, scarred, mottledHide,
  seamed, soiled, creased, lerp, blood, heroic,
};
