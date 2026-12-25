// What people at work hold in their hands. A tool with a handle goes with the right fist as a weapon does:
// its
// shaft runs along +y, and motion.js points it. Whatever takes both hands, a bowl, a book or a lute, hangs
// before
// the breast, just where the poses of `works` in moves.js bring the hands together.
import * as T from './lib/three.module.min.js';
import { bones } from './attire.js';
import { cell, paint } from './wardrobe.js';
import { cord, curve, plaque, weave } from './tailor.js';
import { WARES } from './tables/trades.js';

const { abs, sin, cos, PI, hypot } = Math;
const cloth = paint('dress', 'brass'),
  metal = paint('armour', 'iron'),
  gilt = paint('armour', 'brass'),
  glow = paint('glow');
const { wood, dark, pale, iron, gold } = WARES;

// A handle or a pole from one height to another.
const shaft = (from, to, r, color = wood, sides = 7) =>
  [cord([[0, from, 0], [0, (from + to) / 2, 0], [0, to, 0]], r, { sides, region: cell('strap') }), color,
    cloth];
const line = (points, r, color, tile = cloth, region = 'strap', sides = 6) =>
  [cord(points, r, { sides, region: cell(region) }), color, tile];
// Turned on a wheel or a lathe: rows of [radius, height], from the foot up and over the rim into the inside.
const turned = (rows, color, { region = 'tanned', tile = cloth, cols = 12, tone = () => 1 } = {}) => [
  weave(rows.length - 1, cols, (v, u, r) => {
    const [far, y] = rows[r],
      a = -u * 2 * PI,
      { x, y: top, w, h } = cell(region);
    return { p: [far * sin(a), y, far * cos(a)], t: [x + w * (0.1 + 0.8 * abs(u * 2 - 1)), top + h * v],
      s: tone(r) };
  }), color, tile,
];
const slab = (w, h, d, color, { region = 'strap', tile = cloth } = {}) => {
  const outline = [[-w, h], [w, h], [w, -h], [-w, -h]];
  return [[0, 1].map((k) => plaque(outline, d, { bevel: 0.14, region: cell(region) }).rotateY(k * PI)),
    color, tile];
};
const move = ([g, ...rest], x, y, z, turn) => {
  for (const one of [g].flat()) {
    if (turn) one.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...turn)));
    one.translate(x, y, z);
  }
  return [g, ...rest];
};
const ball = (x, y, z, r, color, tile = cloth, region = 'homespun') =>
  move(turned([[0.001, -r], [r * 0.75, -r * 0.65], [r, 0], [r * 0.75, r * 0.65], [0.001, r]], color, { tile,
    region, cols: 8 }),
    x, y, z);

// In the right fist.
const fist = {
  hammer: () => [shaft(-0.1, 0.3, 0.018), move(slab(0.05, 0.05, 0.12, iron, { region: 'scrap',
    tile: metal }), 0, 0.31, 0)],
  mallet: () => [shaft(-0.08, 0.2, 0.016), move(slab(0.045, 0.06, 0.09, pale), 0, 0.22, 0)],
  ladle: () => [shaft(-0.06, 0.3, 0.013, pale), ball(0, 0.32, 0.01, 0.04, pale)],
  pestle: () => [shaft(-0.06, 0.16, 0.017, WARES.stone), ball(0, 0.18, 0, 0.03, WARES.stone)],
  quill: () => [line([[0, -0.03, 0], [0.01, 0.1, 0], [0.05, 0.24, -0.02]],
    (t) => [0.004 + 0.028 * sin(PI * t), 0.004], WARES.feather,
    cloth, 'homespun')],
  needle: () => [line([[0, -0.03, 0], [0, 0.06, 0], [0, 0.16, 0]], 0.006, WARES.steel, metal, 'edging', 4)],
  mug: () => [
    turned([[0.001, -0.07], [0.056, -0.07], [0.06, 0], [0.056, 0.09], [0.044, 0.09], [0.042, 0.07], [0.001,
      0.07]], pale,
      { region: 'strap' }),
    ...[-0.04, 0.055].map((y) => turned([[0.05, y - 0.012], [0.064, y - 0.012], [0.064, y + 0.012], [0.05,
      y + 0.012]], gold,
      { tile: gilt, region: 'edging' })),
    ball(0, 0.075, 0, 0.04, WARES.foam),
  ].map((part) => move(part, 0, 0, 0.055)),
  // Twigs bound to a stick, a little fanned out.
  broom: () => [shaft(-0.5, 0.92, 0.017, pale), line([[0, 0.88, 0], [0, 0.94, 0], [0, 1, 0]], 0.042, dark),
    ...Array.from({ length: 9 }, (_, k) => {
      const a = k * 2.4,
        r = k ? 0.05 + 0.02 * (k % 3) : 0;
      return line([[0, 0.92, 0], [r * sin(a), 1.12, r * 0.6 * cos(a)], [r * 2.1 * sin(a), 1.36,
        r * 1.2 * cos(a)]],
        (t) => 0.026 * (1 - 0.5 * t), [WARES.straw, WARES.reed, WARES.stalk][k % 3], cloth, 'straw', 5);
    })],
  shovel: () => [shaft(-0.98, 0.42, 0.02, pale), move(shaft(-0.09, 0.09, 0.02, pale), 0, 0.42, 0, [0, 0,
    PI / 2]),
    [[0, 1].map((k) => plaque([[-0.11, 0.16], [0.11, 0.16], [0.12, -0.08], [0, -0.2], [-0.12, -0.08]], 0.012,
      { region: cell('scrap') }).rotateY(k * PI).translate(0, -1.02, 0)), iron, metal]],
  fork: () => [shaft(-0.98, 0.5, 0.019, pale), ...[-1, 0, 1].map((k) =>
    line(curve([[0, 0.48, 0], [0.09 * k, 0.56, 0], [0.1 * k, 0.7, 0.02], [0.1 * k, 0.86, 0.07]], 2),
      (t) => 0.014 * (1.2 - t),
      iron, metal, 'edging', 5))],
  // The hook of a shepherd is bent from the wood itself.
  crook: () => [line(curve([[0, -1, 0], [0, -0.2, 0], [0, 0.5, 0], [0, 0.66, 0], [0, 0.82, 0.08], [0, 0.84,
    0.2],
    [0, 0.72, 0.27], [0, 0.6, 0.22]], 3), 0.02, pale)],
  axe: () => [shaft(-0.88, 0.26, 0.021), [[0, 1].map((k) => plaque([[-0.05, 0.05], [0.13, 0.11], [0.15, 0],
    [0.12, -0.1],
    [-0.05, -0.05]], 0.02, { region: cell('scrap') }).rotateY(k * PI).scale(k ? -1 : 1, 1, 1).rotateY(-PI / 2)
    .translate(0, 0.2, 0)), iron, metal]],
  oar: () => [shaft(-1, 0.66, 0.021, pale), [[0, 1].map((k) => plaque([[-0.05, -0.2], [0.05, -0.2], [0.085,
    0.1], [0.075, 0.34],
    [0, 0.4], [-0.075, 0.34], [-0.085, 0.1]], 0.014, { region: cell('strap') }).rotateY(k * PI).translate(0,
      0.78, 0)),
  WARES.teal, cloth]],
  halberd: () => [shaft(-1.02, 0.94, 0.02, dark), line([[0, 0.92, 0], [0, 1.05, 0], [0, 1.3, 0]],
    (t) => [0.034 * (1 - t), 0.012],
    iron, metal, 'edging', 4), ...[1, -1].map((k) => [plaque([[0, 0.1], [0.17, 0.15], [0.2, 0], [0.16,
      -0.14], [0, -0.06]], 0.014,
    { region: cell('scrap') }).rotateY(k > 0 ? -PI / 2 : PI / 2).scale(1, 1, k > 0 ? 1 : -1).translate(0,
      0.92, 0), iron, metal]),
  line([[0, 0.8, 0], [0, 0.86, 0], [0, 0.9, 0]], 0.035, gold, gilt, 'edging')],
  // A pole with a light on its end, for lamps that hang high.
  lamp: () => [shaft(-1, 0.9, 0.019, dark), line(curve([[0, 0.88, 0], [0, 1.02, 0.03], [0, 1.03, 0.16], [0,
    0.96, 0.2]], 3), 0.014,
    gold, gilt, 'edging'), move(turned([[0.001, -0.17], [0.06, -0.16], [0.07, -0.14], [0.055, 0], [0.075,
      0.01], [0.001, 0.07]],
    gold, { tile: gilt, region: 'edging', cols: 6 }), 0, 0.88, 0.2), ball(0, 0.81, 0.2, 0.068, WARES.light,
      glow)],
  rod: () => [line(curve([[0, -0.3, 0], [0, 0.6, 0], [0, 1.5, 0.02], [0, 2.1, 0.12]], 3),
    (t) => 0.02 * (1 - 0.8 * t), pale),
    line([[0, -0.3, 0], [0, -0.1, 0], [0, 0.1, 0]], 0.026, dark), line([[0, 2.1, 0.12], [0, 1.6, 0.55], [0,
      0.95, 0.9]], 0.004,
      WARES.feather, cloth, 'homespun', 3), ball(0, 0.93, 0.9, 0.035, WARES.red)],
  // Molten glass at the end of an iron pipe.
  pipe: () => [line([[0, -0.45, 0], [0, 0.3, 0], [0, 0.95, 0]], 0.014, iron, metal, 'edging'), shaft(-0.3, 0,
    0.022, dark),
    ball(0, 1.05, 0, 0.12, WARES.molten, glow), ball(0, 1.18, 0, 0.07, WARES.spark, glow)],
  bucket: () => [line(curve([[-0.13, -0.24, 0], [-0.1, -0.07, 0], [0, 0, 0], [0.1, -0.07, 0], [0.13, -0.24,
    0]], 3), 0.009, iron,
    metal, 'edging', 5), move(turned([[0.001, 0], [0.1, 0], [0.135, 0.24], [0.115, 0.24], [0.11, 0.2],
      [0.001, 0.2]], pale,
    { region: 'strap' }), 0, -0.46, 0), ...[0.05, 0.18].map((y) => move(turned([[0.1, y - 0.014],
      [0.112 + y * 0.12, y - 0.014],
    [0.112 + y * 0.12, y + 0.014], [0.1, y + 0.014]], iron, { tile: metal, region: 'edging' }), 0, -0.46, 0)),
  move(turned([[0.108, 0], [0.05, 0.006], [0.001, 0.004]], WARES.water, { tile: metal, region: 'ringmail' }),
    0,
    -0.255, 0)],
};
const dish = (r, h, color, more) => turned([[0.001, 0], [r * 0.5, 0], [r * 0.86, h * 0.4], [r, h], [r * 0.9,
  h], [r * 0.76, h * 0.6],
  [0.001, h * 0.55]], color, more);
const pages = (color, w = 0.13, h = 0.1) => [
  // Two halves of an open book, leaning towards whoever reads.
  ...[-1, 1].flatMap((s) => [
    move(slab(w / 2 + 0.008, h + 0.01, 0.012, color, { region: 'tanned' }), s * (w / 2 + 0.004), 0, -0.012,
      [0, -0.22 * s, 0]),
    move(slab(w / 2, h, 0.016, WARES.page, { region: 'homespun' }), s * (w / 2 + 0.002), 0, 0.006, [0,
      -0.22 * s, 0]),
  ]),
].map((part) => move(part, 0, 0, 0, [-0.95, 0, 0]));
// Before the breast, told from where both hands meet.
const breast = {
  bowl: () => [dish(0.15, 0.12, pale, { region: 'strap' }), ball(0, 0.075, 0, 0.085, WARES.dough)],
  mortar: () => [dish(0.1, 0.13, WARES.mortar, { region: 'homespun' }), ball(0, 0.07, 0, 0.05, WARES.herb)],
  pot: () => [turned([[0.001, 0], [0.07, 0], [0.13, 0.1], [0.12, 0.2], [0.07, 0.27], [0.09, 0.32], [0.075,
    0.32], [0.055, 0.27],
    [0.001, 0.24]], WARES.clay, { region: 'homespun' }), turned([[0.128, 0.09], [0.138, 0.1], [0.138, 0.13],
      [0.128, 0.14]], WARES.glaze,
    { region: 'edging' })].map((part) => move(part, 0, -0.06, 0)),
  chisel: () => [move(slab(0.12, 0.09, 0.08, WARES.block, { region: 'homespun' }), 0, -0.02, 0), line([[0,
    0.06,
    0.02], [0.02, 0.14, 0],
    [0.04, 0.22, -0.02]], 0.012, iron, metal, 'edging')],
  shoe: () => [line(curve([[0, 0.12, -0.08], [0, 0.03, -0.07], [0, 0, 0.02], [0, 0, 0.12], [0, 0.03, 0.17]],
    3),
    (t) => [0.045 * (1 - 0.35 * t), 0.045 * (1 - 0.3 * t)], WARES.leather, cloth, 'tanned', 8)],
  // A horseshoe, still hot, in a pair of tongs.
  hammer: () => [line(Array.from({ length: 9 }, (_, k) => [0.075 * sin((k / 8 - 0.5) * 4.9), 0.03,
    0.05 + 0.085 * cos((k / 8 - 0.5) * 4.9)]),
    0.017, WARES.ember, glow, 'edging'), ...[-1, 1].map((s) => line([[0.02 * s, 0.03, 0.02], [-0.012 * s,
      0.02,
      -0.06], [0.03 * s, 0, -0.2]],
    0.01, iron, metal, 'edging', 5))],
  ledger: () => pages(WARES.maroon),
  book: () => pages(WARES.navy, 0.14, 0.11),
  // Linen stretched on a hoop, with a flower half finished.
  hoop: () => [move([cord(Array.from({ length: 14 }, (_, k) => [0.13 * sin((k * PI) / 7),
    0.13 * cos((k * PI) / 7), 0]), 0.012,
    { sides: 5, closed: true, region: cell('strap') }), pale, cloth], 0, 0.03, 0, [-0.8, 0, 0]),
      move(turned([[0.126, 0], [0.06, 0.002],
    [0.001, 0.002]], WARES.linen, { region: 'homespun' }), 0, 0.03, 0, [0.77, 0, 0]), ...[0, 1, 2, 3,
      4].map((k) => ball(0.045
    * sin(k * 1.26), 0.04 + 0.03 * cos(k * 1.26), 0.03 * cos(k * 1.26) + 0.012, 0.017, WARES.rose))],
  // A net that hangs over both hands.
  net: () => [...Array.from({ length: 7 }, (_, k) => line(curve([[(k - 3) * 0.075, 0.02, 0.02],
    [(k - 3) * 0.085, -0.14, 0.05],
    [(k - 3) * 0.08 + 0.04, -0.34, 0]], 2), 0.007, WARES.twine, cloth, 'straw', 3)), ...[0, 1, 2,
      3].map((r) =>
    line([-0.25, -0.12, 0, 0.12, 0.25].map((x) => [x, -0.02 - 0.1 * r - 0.03 * cos(x * 12), 0.05]), 0.007,
      WARES.cord, cloth, 'straw', 3)),
  ...[-0.2, 0, 0.2].map((x) => ball(x, -0.35, 0.02, 0.03, WARES.cork))],
  lute: () => {
    const outline = Array.from({ length: 14 }, (_, k) => {
      const a = (k / 14) * 2 * PI;
      return [0.13 * sin(a) * (1 - 0.18 * cos(a)), 0.17 * cos(a) - 0.02];
    });
    return [
      [plaque(outline, 0.03, { region: cell('strap'), bevel: 0.08 }), WARES.spruce, cloth],
      [plaque(outline, 0.1, { region: cell('tanned'), bevel: 0.45 }).rotateY(PI), WARES.rosewood, cloth],
      line([[0, 0.12, 0.02], [0, 0.3, 0.02], [0, 0.5, 0.015]], (t) => [0.024 - 0.006 * t, 0.014], dark),
      line([[0, 0.49, 0.015], [0, 0.54, -0.02], [0, 0.6, -0.07]], (t) => [0.03 - 0.006 * t, 0.012], dark),
      [plaque(Array.from({ length: 10 }, (_, k) => [0.04 * sin(k * 0.628), 0.04 * cos(k * 0.628)]), 0.006,
        { region: cell('edging') }).translate(0, 0.02, 0.03), WARES.hole, cloth],
      ...[-1, 0, 1].map((k) => line([[0.011 * k, -0.12, 0.042], [0.011 * k, 0.2, 0.044], [0.009 * k, 0.5,
        0.034]], 0.0022, WARES.feather,
        cloth, 'homespun', 3)),
    ].map((part) => move(part, 0.04, 0, 0.03, [0, 0.1, -1.05]));
  },
  // Wicker, with whatever was picked this morning.
  basket: () => [
    turned([[0.001, 0], [0.13, 0], [0.17, 0.08], [0.19, 0.17], [0.2, 0.18], [0.18, 0.18], [0.001, 0.13]],
      WARES.wicker, { region: 'straw' }),
    line(curve([[-0.18, 0.17, 0], [-0.13, 0.33, 0], [0, 0.39, 0], [0.13, 0.33, 0], [0.18, 0.17, 0]], 3),
      0.014, WARES.willow, cloth, 'straw'),
    ...Array.from({ length: 9 }, (_, k) => ball(0.055 * (k ? 1 + (k % 2) : 0) * sin(k * 0.79),
      0.17 + 0.03 * ((k * 5) % 3 === 0),
      0.055 * (k ? 1 + (k % 2) : 0) * cos(k * 0.79), 0.046, [WARES.red, WARES.pear, WARES.apple][k % 3])),
  ].map((part) => move(part, 0, -0.06, 0.04)),
};
// Which tool of the fist belongs to what they hold before them.
const also = { bowl: 'ladle', pot: 'ladle', mortar: 'pestle', chisel: 'mallet', shoe: 'mallet',
  ledger: 'quill', hoop: 'needle',
  net: 'needle' };

// Where the hands meet, in lengths of an arm below the shoulders and before them, and the palm is a little
// farther.
const MEET = [0, -0.54, 0.6];
const known = new Map();
const made = (list, name) => {
  const key = (list === fist ? 'f' : 'b') + name;
  if (!known.has(key)) known.set(key, list[name]());
  return known.get(key);
};
export function handiwork(p, { a, race, pins }, tool) {
  const big = [1.2, 1.16, 1.4, 1.16][race] * (a.woman ? 0.96 : 1),
    lay = (parts, [x, y, z]) => {
      for (const [g, color, tile] of parts) for (const one of [g].flat())
        p(one, color, x, y, z, big, big, big, 0, 0, 0, tile);
    },
    held = also[tool] ?? tool;
  p.accent(gold);
  if (fist[held]) {
    p.pin([bones.grip[0], 1]);
    lay(made(fist, held), pins[bones.grip[0]]);
  }
  if (!breast[tool]) return;
  const [x, y, z] = pins[bones.arm[1]],
    [u, v, w] = pins[bones.hand[1]],
    long = hypot(x - u, y - v, z - w);
  // The collarbone goes with the breast, and motion.js does not take it for a belly.
  p.pin([bones.clavicle[1], 1]);
  lay(made(breast, tool), [0, y + MEET[1] * long, z + MEET[2] * long + 0.13]);
}
