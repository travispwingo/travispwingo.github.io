// The Great Sweep of Fallowmere: a windmill of 95 m that once ground the corn of a whole kingdom. Three of
// its sails are gone. One leans, broken, against the wall; the last still points at the sky. A stair of stone
// climbs once round the foot to the gallery, a stair of wood from there to the balcony under the cap.
// Measured in metres from the middle of the foot; the door looks to +z.
import { shade } from '../palette.js';
import {
  abs, arch, bar, cos, curbed, ground, hypot, knob, min, mix, pane, PI, plain, radiusAt, ring, shaded, sin,
  skirt, smooth, stairway, stepUnder, storeys, surface, tau, tower, turned,
} from './kit.js';

const land = 'hearthvale';
const deck = 40,
  curb = 72,
  hub = [79.5, 10.4];
const foot = [[0, 12.6], [2.4, 11.9], [14, 10.9], [28, 9.5], [deck, 8.8]];
const smock = [[deck, 8.5], [58, 7.5], [curb, 7.1]];
const cap = [[curb - 0.4, 10], [75, 10.1], [79, 9.1], [84, 6.2], [88, 3], [91, 1.15]];
// It has settled to one side, as old towers do.
const axis = (y) => [2.9 * smooth(y, 6, 92) - 1.1 * sin((y / 92) * PI), -1.4 * sin((y / 80) * PI)];
const spot = tower(axis);
const degree = PI / 180;
// Each stair goes once round and never passes above itself: [angle, height] at both ends, width in metres.
export const stairs = [
  { spot, axis, from: [44 * degree, 0], to: [344 * degree, deck], wide: 3, wall: (y) => radiusAt(foot, y) },
  { spot, axis, from: [30 * degree, deck], to: [296 * degree, curb], wide: 2.1,
    wall: (y) => radiusAt(smock, y) },
];
// Posts with gilded caps along the outer edge, and the lamps of whoever keeps this place.
const railing = (b, s, color, tile, posts = 12) => (at, angle) => {
  const stony = s.wide > 2.5;
  for (let i = 0; i <= posts; i++) {
    const t = i / posts;
    b.at(...at(t, s.wide + 0.1, 0), angle(t), () => {
      const high = stony ? 2.1 : 1.5;
      b.box(color, 0, -0.3, 0, 0.75, high, 0.75, { tile, cell: 4, top: [0.6, 0.6] });
      if (stony) knob(b, shade(land, 'gold', 2), 0, high + 0.05, 0, 0.7);
      if (i % 4 === 1) lantern(b, 0, high + 0.2, 0);
    });
    if (i < posts && !stony)
      for (const h of [0.6, 1.2]) bar(b, at(t, s.wide + 0.1, h), at((i + 1) / posts, s.wide + 0.1, h), 0.14,
        color, tile);
  }
};
function lantern(b, x, y, z) {
  const iron = shade(land, 'iron', 1.6);
  b.box(iron, x, y, z, 0.62, 0.12, 0.62, { tile: plain });
  b.box(shade(land, 'lamp', 2.2), x, y + 0.12, z, 0.44, 0.7, 0.44, { tile: -2, lid: false });
  b.drum(iron, x, z, [[y + 0.8, 0.5], [y + 1.25, 0.06]], { tile: plain, sides: 4 });
  b.light(x, y + 0.5, z, shade(land, 'lamp', 1.4));
}

// One sail along +y from the hub. `torn(i)` answers how much of the cloth between two bars is left.
function sail(b, long, { from = 0, bars = 12, torn = () => 1, fine = true, wide = 9.6 } = {}) {
  const wood = shade(land, 'wood', 1.4),
    pale = shade(land, 'weathered', 1.8),
    cloth = shade(land, 'linen', 2.6),
    red = shade(land, 'accent', 1);
  const half = (t) => mix(0.95, 0.42, t);
  b.sweep([[0, from - 1, 0, half(0)], [0, long * 0.55, 0.25, half(0.55)], [0, long, 0, half(1)]], wood,
    { tile: surface.wood });
  if (!bars) return;
  const [low, high] = [long * 0.2, long * 0.97],
    y = (i) => mix(low, high, i / bars),
    // The sail is twisted like a propeller, so that light runs along it.
    at = (h, x, z = 0) => {
      const t = (h - low) / (high - low),
        turn = mix(0.42, 0.1, t);
      return [x * cos(turn), h, x * sin(turn) + z + 0.5];
    },
    edge = (t) => wide * mix(0.94, 1, t);
  for (let i = 0; i <= bars; i += fine ? 1 : 3) {
    const t = i / bars,
      left = torn(min(i, bars - 1));
    bar(b, at(y(i), -2.4), at(y(i), edge(t) * (left > 0.25 ? 1.02 : mix(0.5, 0.95, sin(i * 7) ** 2))),
      fine ? 0.34 : 0.5, pale, surface.wood);
  }
  for (const x of fine ? [-2.3, 0.5, 1] : [-2.3, 1]) {
    const f = (h) => (x < 0 ? x : x * edge((h - low) / (high - low)));
    b.sweep([low, mix(low, high, 0.5), high].map((h) => [...at(h, f(h), 0.05), fine ? 0.17 : 0.26]), pale,
      { tile: surface.wood });
  }
  for (let i = 0; i < bars; i++) {
    const left = torn(i);
    if (left <= 0) continue;
    // Cloth bellies between the bars. Where it tore, the lower hem hangs in points.
    const [y0, y1] = [y(i), y(i + 1)],
      own = i % 4 === 1 || i % 4 === 2 ? red : cloth;
    const hem = (u) => (left >= 1 ? 0 : (1 - left) * (0.55 + 0.45 * abs(sin(u * 9 + i * 2))));
    b.sheet((u, v) => {
      const x = mix(0.15, edge((y0 - low) / (high - low)), u),
        h = mix(mix(y0, y1, hem(u)), y1, v);
      return at(h, x, 0.3 + 0.75 * sin(PI * u) * (0.4 + 0.6 * sin(PI * v)));
    }, own, surface.leather, {
      sub: [fine ? (left < 1 ? 6 : 3) : 1, fine ? 2 : 1], both: true,
        tone: (u, v) => 0.8 + 0.3 * u - 0.16 * abs(v - 0.5),
    });
    b.sheet((u, v) => at(mix(y0, y1, v), mix(-2.2, -0.2, u), 0.1), pale, surface.wood,
      { both: true, tone: () => 0.85 });
  }
}
// What is left of the other three: beams split at the end, with the bars nearest the hub still on them.
function stump(b, long, bars, fine) {
  const wood = shade(land, 'wood', 1.2),
    pale = shade(land, 'weathered', 1.5);
  b.sweep([[0, 0, 0, 1.05], [0.15, long * 0.7, 0.1, 0.95], [0.3, long, 0.2, 0.62]], wood,
    { tile: surface.wood });
  for (const [x, l] of [[0.35, 2.6], [-0.3, 1.7], [0, 3.6]])
    b.sweep([[x, long - 0.6, 0.1, 0.32], [x * 2.6, long + l, 0.3, 0.02]], shade(land, 'pale', 1.8),
      { tile: surface.wood });
  const reach = (i) => [7.4, 5.2, 7.9, 3.4, 6.1][i % 5];
  // From afar the frame closes to one solid shape. Thin bars would vanish, and the cross with them.
  if (!fine) return void b.sheet((u, v) => [mix(-2.4, 7.6 - 2 * v, u), mix(5.5, 8 + bars * 3, v), 0.6], pale,
    surface.wood, { both: true });
  for (let i = 0; i < bars; i++) bar(b, [-2, 7 + i * 3, 0.4], [reach(i), 7.2 + i * 3, 0.9], fine ? 0.36 : 0.7,
    pale);
  if (bars < 2) return;
  // Some of the boards that filled the frame still hold.
  for (let i = 0; i + 1 < bars; i++)
    b.sheet((u, v) => [mix(-1.9, i % 2 ? 0.2 : min(reach(i), reach(i + 1)) * 0.8, u),
      mix(7.1, 10 - 0.8 * (i % 2), v) + i * 3, 0.55], pale, surface.wood,
      { both: true, tone: () => 0.8 + 0.12 * (i % 2) });
  bar(b, [-1.9, 6.4, 0.4], [-1.9, 7.4 + (bars - 1) * 3, 0.4], fine ? 0.3 : 0.6, pale);
  bar(b, [6.6, 6.6, 0.9], [reach(bars - 1), 7.6 + (bars - 1) * 3, 0.9], fine ? 0.3 : 0.6, pale);
  // A rag that nobody has climbed up to fetch.
  b.sheet((u, v) => [mix(0.5, reach(1) - 0.3, u), mix(7.3, 10.2 - 1.3 * abs(sin(u * 7)), v),
    0.9 + 0.8 * sin(PI * u) * v], shade(land, 'linen', 2.4), surface.leather,
    { sub: fine ? [5, 2] : [2, 1], both: true });
}

const roofOf = (b, fine) => {
  const blue = shade(land, 'roof', 1.7),
    fn = (u, v) => {
      const y = mix(cap[0][0], cap.at(-1)[0], v);
      return spot(y, u * tau, radiusAt(cap, y));
    };
  if (fine) b.shingles(fn, blue, { cols: 20, rows: 9, thick: 0.46, tile: surface.roof, wrap: true,
    taper: 0.72, mossy: 0.22, moss: shade(land, 'moss', 1.4), ragged: 0.6 });
  else b.sheet(fn, blue, surface.roof, { across: 6, rise: 3, sub: [2, 1],
    tone: (u, v, t) => 1.05 - 0.3 * t });
};

// Drawn in steps, so that the walk towards it never stutters.
export function* sweep(b, fine = true) {
  const stone = shade(land, 'stone', 2.6),
    under = shade(land, 'stone', 1.4),
    oak = shade(land, 'wood', 1.1),
    cream = shade(land, 'wall', 2.2),
    gold = shade(land, 'gold', 2),
    light = shade(land, 'lamp', 2);
  const door = fine ? 13 * degree : 0,
    paint = shaded(0, deck, { foot: 0.7 });
  // The foot, of stones as long as a man. The lowest courses leave a gap for the door.
  turned(b, spot, stone, [[7.6, radiusAt(foot, 7.6)], ...foot.slice(2)],
    { sides: fine ? 30 : 12, cell: fine ? 6 : 13, tone: paint });
  turned(b, spot, stone, [[-4, 13.3], [0, 12.6], [2.4, 11.9], [7.6, radiusAt(foot, 7.6)]], {
    from: door, to: tau - door, sides: fine ? 30 : 12, cell: fine ? 5.4 : 13, tone: paint,
  });
  for (const y of fine ? [8.4, 26] : [])
    curbed(b, spot, stone, [0, tau], [radiusAt(foot, y) - 0.3, radiusAt(foot, y) + 0.45], [y, y + 1.1],
      { parts: 14, cell: 1, tone: 1.12 });
  yield;
  const [first, second] = stairs,
    parts = fine ? 26 : 13;
  stairway(b, first, { stone, step: shade(land, 'stone', 2.5), fine, parts, rise: 0.42,
    rail: railing(b, first, stone, surface.wall) });
  yield;
  stairway(b, second, {
    stone: oak, step: shade(land, 'pale', 1.6), tile: surface.wood, band: [0.2, 0.75, 2.6], fine, parts,
      rise: 0.42,
    rail: railing(b, second, oak, surface.wood),
  });

  yield;
  // The gallery: a ring of planks on thick brackets, open where the stair comes up.
  const [open, shut] = [2 * degree, 312 * degree],
    r = 13.8;
  curbed(b, spot, shade(land, 'pale', 1.5), [open, shut], [8.2, r], [deck - 0.55, deck],
    { tile: surface.wood, parts: fine ? 26 : 9 });
  curbed(b, spot, oak, [open, shut], [r - 0.5, r + 0.35], [deck - 1.25, deck + 0.12],
    { tile: surface.wood, parts: fine ? 20 : 9 });
  const legs = fine ? 15 : 0;
  for (let i = 0; i < legs; i++) {
    const a = mix(open + 0.06, shut - 0.06, i / (legs - 1));
    b.sweep([[...spot(deck - 6.4, a, 8.9), 0.42], [...spot(deck - 3, a, 10), 0.5],
      [...spot(deck - 0.9, a, r - 0.4), 0.5]], oak, { tile: surface.wood, hint: [cos(a), 0, -sin(a)] });
    const [x, y, z] = spot(deck, a, r);
    bar(b, [x, y, z], [x, y + 1.9, z], 0.42, oak, surface.wood);
    knob(b, gold, x, y + 2.1, z, 0.8);
    if (i < legs - 1) {
      const q = mix(open + 0.06, shut - 0.06, (i + 1) / (legs - 1));
      for (const h of [0.75, 1.5]) bar(b, spot(deck + h, a, r), spot(deck + h, q, r), 0.2,
        shade(land, 'wood', 1.7), surface.wood);
    }
    if (i % 5 === 2) b.at(...spot(deck, a, r), a, () => lantern(b, 0, 2.3, 0));
  }

  yield;
  // The smock: eight walls of cream plaster in a frame of oak.
  const eaves = shaded(deck, curb, { foot: 0.86, reach: 7, deep: 0.55 });
  turned(b, spot, cream, smock, { tile: surface.plaster, sides: 8, cell: fine ? 6.2 : 12, flat: true,
    tone: (y) => eaves(y) });
  for (let i = 0; i < 8; i++) {
    const [a, q] = [(i / 8) * tau, ((i + 1) / 8) * tau],
      p = (y, t = 0) => spot(y, mix(a, q, t), radiusAt(smock, y) * (t % 1 ? cos(PI / 8) : 1) + 0.16);
    b.sweep([[...p(deck), 0.62], [...p(56), 0.54], [...p(curb), 0.5]], oak,
      { tile: surface.wood, hint: [sin(a), 0, cos(a)] });
    if (!fine) continue;
    for (const y of [deck + 0.6, 51, 61.5, curb - 0.7]) bar(b, p(y), p(y, 1), 0.7, oak, surface.wood);
    for (const [low, high, swap] of [[deck + 1, 50.6, i % 2], [62, curb - 1, !(i % 2)]])
      bar(b, p(low, swap ? 0.04 : 0.96), p(high, swap ? 0.96 : 0.04), 0.4, shade(land, 'wood', 1.5),
        surface.wood);
    // A lit window in every other wall. Somebody still lives up here.
    if (i % 2 === 0) {
      const mid = mix(a, q, 0.5);
      b.at(...spot(53.2, mid, radiusAt(smock, 53.2) * cos(PI / 8) - 0.05), mid,
        () => pane(b, 2.4, 5.6, { light, frame: oak, thick: 0.5 }), 1, -0.045);
    }
  }
  if (!fine) for (const [y, a] of [[55, 0.4], [55, 3.5], [30, 0]]) b.at(...spot(y, a,
    radiusAt(y > deck ? smock : foot, y) + 0.1), a, () => pane(b, 3, 6, { light }));

  yield;
  // The cap, its gilded rim and the wheel of brass from which the sails grew.
  roofOf(b, fine);
  yield;
  curbed(b, spot, gold, [0, tau], [7, 10.3], [curb - 1.1, curb - 0.2],
    { tile: fine ? surface.gold : plain, parts: fine ? 18 : 6, tone: fine ? 1 : 0.7 });
  const [tx, , tz] = spot(91, 0, 0);
  b.drum(gold, tx, tz, [[90.4, 1.7], [91.4, 1.3], [92, 0.5], [93.2, 1.05], [94, 0.4], [96.4, 0.05]],
    { tile: surface.gold, sides: fine ? 10 : 4 });
  const [hx, , hz] = spot(hub[0], 0, hub[1]);
  b.at(hx, hub[0], hz, 0.12, () => {
    b.at(0, 0, -5.4, 0, () => {
      b.at(0, 0, 0, 0, () => b.drum(oak, 0, 0, [[-1, 3.4], [2.6, 3.1], [3.2, 2.7]],
        { tile: surface.wood, sides: fine ? 12 : 6 }), 1, PI / 2);
      b.at(0, 0, 3.3, 0, () => fine && b.drum(gold, 0, 0, [[-0.2, 3.5], [0.3, 3.5], [0.4, 2.7]],
        { tile: surface.gold, sides: 14 }), 1, PI / 2);
    });
    b.at(0, 0, 0, 0, () => b.drum(shade(land, 'brass', 1.6), 0, 0,
      [[-3, 1.5], [0.4, 1.7], [1.1, 1.5], [1.9, 0.7], [2.5, 0.1]],
      { tile: surface.gold, sides: fine ? 12 : 6 }), 1, PI / 2);
    // The last sail points up and to the right. Its three brothers complete the cross that says "windmill".
    b.at(0, 0, 0.2, 0, () => {
      sail(b, 53, { fine, bars: fine ? 13 : 6,
        torn: (i) => (fine ? [1, 1, 0.55, 1, 1, 0, 0.7, 1, 1, 1, 0.45, 1, 1][i] : 1) });
      b.at(0, 0, 0, 0, () => stump(b, 25, 5, fine), 1, 0, PI);
      b.at(0, 0, 0, 0, () => stump(b, 16, 3, fine), 1, 0, PI / 2);
      b.at(0, 0, 0, 0, () => stump(b, 20, 4, fine), 1, 0, -PI / 2);
    }, 1, 0, -0.62);
  }, 1, -0.1);

  if (!fine) return;
  yield;
  doorway(b, stone, under, gold);
  yield;
  // Windows of the grain floors, and the green that has climbed to them.
  for (const [y, a] of [[15, 40], [22.5, 5], [30, -33], [29.5, 38]])
    b.at(...spot(y, a * degree, radiusAt(foot, y) - 0.1), a * degree, () => {
      arch(b, shade(land, 'stone', 2.7), 1.15, 2.6, { thick: 0.55, deep: 1, count: 7, legs: false });
      pane(b, 2.3, 3.75, { light, frame: oak, thick: 0.3 });
    }, 1, -0.07);
  for (const [a, y0, y1, wide, n] of [[-40, 1, 24, 0.36, 100], [-62, 0, 14, 0.4, 60], [150, 0, 26, 0.7, 70]])
    b.leaves((u, v) => {
      const y = mix(y0, y1, v * (0.4 + 0.6 * sin(PI * u)));
      return spot(y, a * degree + (u - 0.5) * wide * 2, radiusAt(foot, y) + 0.1);
    }, n, { size: 0.7, tints: [0.8, 1.4, 1.9, 2.5].map((step) => shade(land, 'leaf', step, a)) });
  yield;
  // The balcony below the cap, where the wooden stair ends and the whole land lies at one's feet.
  curbed(b, spot, shade(land, 'pale', 1.6), [292 * degree, 420 * degree], [6.8, 10.4],
    [curb - 2.4, curb - 1.9], { tile: surface.wood, parts: 9 });
  for (let i = 0; i <= 7; i++) {
    const a = mix(300, 419, i / 7) * degree,
      p = (y, out) => spot(y, a, out);
    bar(b, p(curb - 6, 7.2), p(curb - 2.4, 10.1), 0.42, oak, surface.wood);
    bar(b, p(curb - 1.9, 10.2), p(curb - 0.5, 10.2), 0.26, oak, surface.wood);
    if (i) bar(b, p(curb - 0.7, 10.2), spot(curb - 0.7, mix(300, 419, (i - 1) / 7) * degree, 10.2), 0.18, oak,
      surface.wood);
  }
  yield;
  // The sail that fell last leans against the tower. Its foot has ploughed a furrow into the field.
  b.at(-27, -1.4 + ground(b, -27, 9.5), 9.5, -0.35,
    () => b.at(0, 0, 0, 0, () => sail(b, 36,
    { bars: 9, wide: 7, torn: (i) => [0, 0.4, 0, 0.6, 1, 0.5, 0, 0.3, 0][i] }), 1, -0.12, -0.52));
  yield;
  rubble(b, stone);
  skirt(b, spot, shade(land, 'moss', 2), 12.2,
    { tile: surface.grass, seed: 4, from: 17 * degree, to: 343 * degree, high: 1.5 });
}

function doorway(b, stone, under, gold) {
  const [x, , z] = spot(0, 0, 11.4),
    oak = shade(land, 'wood', 1.3);
  b.at(x, 0, z, 0, () => {
    arch(b, shade(land, 'stone', 2.6), 2.5, 4.6, { thick: 1, deep: 2.6, count: 11, key: gold });
    // The wall between the arch and the courses above it.
    const w = 2.6;
    b.sheet((u, v) => {
      const a = PI * (1 - u),
        inner = [w * 1.4 * cos(a), 4.6 + w * 1.4 * sin(a)],
        outer = [mix(-3.4, 3.4, u), 8.4];
      return [mix(inner[0], outer[0], v), mix(inner[1], outer[1], v), mix(0.9, -0.1, v)];
    }, stone, surface.wall, { across: 2, sub: [5, 1], tone: () => 0.95 });
    for (const s of [-1, 1]) {
      b.box(stone, s * 5.1, -0.6, 1.6, 2.6, 6.2, 3.4, { tile: surface.wall, cell: 3.4, top: [1.9, 2.2] });
      b.drum(gold, s * 5.1, 1.6, [[5.6, 1.1], [6.1, 0.9], [6.6, 0.25], [7.6, 0.05]],
        { tile: surface.gold, sides: 6 });
      b.at(s * 3.9, 3.4, 2.4, 0, () => lantern(b, 0, 0, 0), 1.3);
    }
    for (let i = 0; i < 3; i++) b.box(shade(land, 'stone', 2.5), 0, -0.4, 2.6 + i * 0.7, 7.4 + i,
      0.95 - i * 0.28, 1.6, { tile: surface.wall, cell: 3 });
    // The sheaf of the millers above the key stone, as tall as two men.
    b.at(0, 9.9, 1.35, 0, () => {
      for (let i = -3; i <= 3; i++)
        b.sweep([[i * 0.12, -1.7, 0, 0.2], [i * 0.2, 0, 0.2, 0.17], [i * 0.62, 2 - 0.12 * i * i, 0.35, 0.26],
          [i * 0.8, 2.9 - 0.18 * i * i, 0.3, 0.05]], gold, { tile: surface.gold });
      b.drum(shade(land, 'accent', 1.2), 0, 0.1, [[-0.5, 0.62], [0.1, 0.66]],
        { tile: surface.leather, sides: 8 });
    });
  });
  // The mill room: one can go in. Two stones, the shaft that turned them, sacks nobody came for.
  const inside = shade(land, 'wall', 1.4);
  turned(b, spot, inside, [[0, 10.6], [7.6, 10.2]],
    { tile: surface.plaster, from: 13 * degree, to: 347 * degree, flip: true, cell: 5,
    tone: (y) => 0.5 + 0.05 * y });
  ring(b, spot, shade(land, 'pale', 1.2), 0.3, 0, 11.6, { tile: surface.wood, cell: 4 });
  ring(b, spot, oak, 7.6, 0, 11.6, { tile: surface.wood, cell: 4, down: true, tone: () => 0.6 });
  b.drum(shade(land, 'stone', 2), 0, -2, [[0.3, 4], [1.7, 4], [1.7, 0.01]],
    { tile: surface.rock, sides: 18 });
  b.drum(shade(land, 'stone', 2.6), 0, -2, [[1.9, 3.6], [3.1, 3.6], [3.1, 0.01]],
    { tile: surface.rock, sides: 18 });
  b.box(oak, 0, 3.1, -2, 1.1, 4.5, 1.1, { tile: surface.wood });
  for (const [sx, sz, s] of [[6.4, 2.6, 1.5], [7.6, 0.6, 1.8], [-7, 2, 1.7]])
    b.part('ball', shade(land, 'linen', 1.4), sx, 0.3 + s * 0.42, sz, s, s * 1.05, s * 0.9, 0, sx, 0,
      surface.leather);
  b.at(-3.4, 5, 4, 0, () => lantern(b, 0, 0, 0), 1.2);
}
// Middle shapes about the foot: a millstone as large as a pond, a cog, blocks from the parapet.
function rubble(b, stone) {
  const pale = shade(land, 'stone', 2.5);
  b.at(20, 0.2 + ground(b, 20, 13), 13, 0.4, () => {
    b.drum(pale, 0, 0, [[-1.6, 4.9], [0.6, 5], [0.9, 4.7], [0.9, 1.1], [0.2, 1.1]],
      { tile: surface.rock, sides: 18 });
    for (let i = 0; i < 6; i++)
      b.at(0, 0.93, 0, (i / 6) * tau, () => b.box(shade(land, 'stone', 1), 0, 0, 2.9, 0.22, 0.04, 3.2,
        { tile: plain }));
  }, 1, 0.16, -0.2);
  b.at(-15.5, 1.7 + ground(b, -15.5, 15), 15, 0.7, () => {
    b.drum(shade(land, 'wood', 1.5), 0, 0, [[-0.35, 2.7], [-0.35, 3.3], [0.35, 3.3], [0.35, 2.7]],
      { tile: surface.wood, sides: 16 });
    for (let i = 0; i < 12; i++)
      b.at(0, 0, 0, (i / 12) * tau, () => b.box(shade(land, 'pale', 1.6), 0, -0.3, 3.7, 0.5, 0.6, 1,
        { tile: surface.wood, cell: 3 }));
    for (const a of [0, PI / 2]) b.at(0, 0, 0, a,
      () => b.box(shade(land, 'wood', 1.2), 0, -0.25, 0, 0.6, 0.5, 5.6, { tile: surface.wood }));
  }, 1, 1.15, 0.2);
  for (const [x, z, s, a] of [[-21, 12, 2.6, 0.4], [-19, 6.4, 1.7, 1.3], [-24, 3.5, 2.1, 2],
    [17, 6, 1.6, 0.8], [24.5, 8, 2.2, 2.4]])
    b.rock(x, s * 0.16 + ground(b, x, z), z, s * 1.3, s, s, a, stone, true);
}

export const sweepShape = {
  name: 'The Great Sweep', kind: 'fallowmere', high: 95, r: 32,
  // Walls that stop a walker: x, z, r, from height, to height. The door stays open.
  solids: [
    ...Array.from({ length: 22 }, (_, i) => mix(20, 340, i / 21) * degree)
      .map((a) => [...pick(spot(0, a, 11.2)), 1.2, 0, 7]),
    ...storeys(axis, (y) => radiusAt(foot, y), 7, deck - 1, 5),
    ...storeys(axis, (y) => radiusAt(smock, y), deck, curb, 5),
    [0, -2, 4, 0, 4], [20, 13, 4.8, 0, 1.4], [-15.5, 15, 2.2, 0, 4], [-26, 9, 2.4, 0, 6],
  ],
  worn: [[0, 17, 5], [0, 25, 4], [12, 14, 4]],
  look: [0, 46, 0],
};
function pick([x, , z]) {
  return [x, z];
}
// The floor under a foot at (x, y, z) in the frame of the mill, or null: steps, then the gallery.
export function footing(x, y, z) {
  const step = stepUnder(stairs, x, y, z),
    [cx, cz] = axis(deck),
    out = hypot(x - cx, z - cz);
  return step ?? (abs(y - deck) < 1.2 && out > 8.2 && out < 13.8 ? deck : null);
}
