// What the page may ask the hand that makes the land: a continent, and squares of ground on it, ready for the
// card. The same code runs in a worker and, where there is none, on the page a little at a time.
// `answer(order)` is a generator; whatever it yields before the end is a share of the work done, or nothing.
import { bake } from './continent.js';
import { packContinent } from './pack.js';
import { N, CELL } from './grid.js';
import { KINDS } from './kinds.js';
import { GATES, HEART, SEA, outside, drowned as flooded } from './stamp.js';
import { survey, setRim, natureAt } from './tile.js';
import { near, nearest, squareAt, lakeGap } from './rivers.js';
import { grow } from './cell.js';
import { layOf, roomAt } from './lay.js';
import { stops } from './stops.js';
import { lairs } from './lairs.js';
import { hamlets } from './hamlets.js';
import { settlement } from './settlement.js';
import { signs } from './forks.js';
import { welcomes } from './welcome.js';
import { streetsIn } from './streets.js';
import { carried, patchOf, spans } from './marks.js';
import { dressAt, fieldsOf, growthAt, saltsOf, stain, GAP, HEATH, WOOD } from './plants.js';
import { borrowed, keyAt, kindsOf, snowAt, worn } from './runout.js';
import { SOILS } from '../tables/soils.js';
import { floor, sqrt, abs, min, max, clamp, mix, smooth, hash, noise, layers } from './numbers.js';

let land = null,
  heart = null,
  soils = null,
  // How plants see the land (see plants.js): their woods, moors and fields colour the ground as well.
  over = null,
  crops = null;

export function* answer(order) {
  // The land alone, as early as anybody can ask for it: the heart is still being read off meanwhile. The
  // page keeps a copy, by which its feet, maps and stories go.
  if (order.what === 'bake') {
    land = yield* bake(order.seed, order.gen);
    const pack = packContinent(land);
    return { pack, move: [pack] };
  }
  // What stands beside the roads takes as long as all the rest together. It only has to know how high the edge
  // of the heart lies, so it is found while the heart is still being read off.
  if (order.what === 'stops') {
    if (order.rim) setRim(land, order.rim);
    const marks = stops(land);
    // Camps and strongholds are settled between them, and the rules ask for both.
    return { stops: { ...marks, camps: lairs(land, marks.list) } };
  }
  if (order.what === 'begin') return yield* begin(order);
  if (order.what === 'square') return yield* square(order);
  if (order.what === 'probe') return yield* probe(order);
  if (order.what === 'footing') return footing(order);
  if (order.what === 'village') return { plan: settlement(land, order.land) };
  if (order.what === 'outside') {
    const posts = [...welcomes(land, order.land), ...signs(land, order.land)];
    return { signs: posts, hamlets: hamlets(land, order.land) };
  }
  if (order.what === 'cell') {
    const { plants: all, solids: stems, places } = yield* grow(land, order.cx, order.cz, order.part),
      plants = order.part === 'low' ? all : spared(all, 8, 1, 3),
      solids = spared(stems, 5, 0, 1);
    return { plants, solids, places: places.map(spotAt), move: [plants.buffer, solids.buffer] };
  }
  throw Error('Nobody knows the order ' + order.what);
}

// The thresholds of the heart (thresholds.js) want the room they stand in: nothing taller than grass grows
// there. `list` holds rows of `size` numbers, with a place at `x` and `z` in each.
const spared = (list, size, x, z) => {
  const keeps = [];
  for (let i = 0; i < list.length; i += size) if (!atGate(list[i + x], list[i + z])) keeps.push(i);
  if (keeps.length * size === list.length) return list;
  return Float32Array.from({ length: keeps.length * size }, (_, k) => list[keeps[floor(k / size)] + (k % size)]);
};
const atGate = (x, z) => GATES.some(({ x: gx, z: gz, way: [dx, dz] }) => {
  const out = (x - gx) * dx + (z - gz) * dz;
  return out > -8 && out < 17 && abs((x - gx) * dz - (z - gz) * dx) < 24;
});

function* begin({ seed, gen = 0, heart: from, rim }) {
  if (land?.seed !== seed || land.gen !== gen) land = yield* bake(seed, gen);
  heart = from;
  if (rim) setRim(land, rim);
  soils = kindsOf(land).map((kind, k) => {
    const row = SOILS[KINDS[kind].key],
      region = k - land.lands.length,
      paints = [...row.tones, row.rock, KINDS[kind].leaf].map(paint);
    if (!heart || region < 0 || region > 5) return { ...row, paints };
    // What runs out of the heart keeps the very colours its meadow and its rock have there.
    const seen = seenIn(region);
    for (let e = 0; e < 3; e++) {
      const much = seen[e] / (0.55 * paints[0][e] + 0.25 * paints[1][e] + 0.2 * paints[2][e]);
      for (let q = 0; q < 3; q++) paints[q][e] *= much;
      paints[3][e] = seen[e + 3];
    }
    return { ...row, bare: row.bare * 0.35, paints };
  });
  // Grass and ferns ask for the colour of the ground they grow out of.
  const tone = [0, 0, 0];
  land.turf = (x, z) => {
    meadow(x, z, worn(land, x, z, survey(land).open(x, z)), 0, 0, tone);
    const own = ownOf(x, z, outside(x, z));
    if (own > 0) coarse(x, z);
    for (let e = 0; own > 0 && e < 3; e++) tone[e] = mix(tone[e], read(heart.turf, 4, e), own);
    return tone;
  };
  // And whoever plants asks how much snow lies there, for that of the heart does not end at its edge either.
  land.snow = (x, z, much) => {
    const own = ownOf(x, z, outside(x, z));
    if (own <= 0) return much;
    coarse(x, z);
    return mix(much, read(heart.cover, 4, 1) / 255, own);
  };
  over = layOf(land);
  crops = fieldsOf(over);
  // Heights of the whole continent, for the shadows of its mountains.
  const card = Float32Array.from(land.high, (h, i) => (land.sea[i] ? SEA : h / 50 + SEA)),
    towns = land.lands.map((l) =>
      ({ kind: KINDS[l.kind].key, like: KINDS[l.kind].like, x: l.town[0], z: l.town[1] })),
    lakes = land.lakes.map(({ x, z, a, level }) => ({ x, z, wide: a, level: level + SEA })),
    // Places from where the land shows itself, and the way to look: x, z, dx, dz.
    sights = land.lands.flatMap((l) => l.views ?? []),
    // Which land of the heart lends its light, and 8 more where the nights have northern light.
    likes = Uint8Array.from(land.own, (l) => {
      const { like, key } = KINDS[land.lands[l].kind];
      return like + (key === 'frost' || key === 'violet' ? 8 : 0);
    }),
    // And which kind of land it is, for the sky over it.
    kinds = Uint8Array.from(land.own, (l) => land.lands[l].kind);
  land.over = carried(land);
  return { root: land.root, card, likes, kinds, towns, lakes, sights,
    giants: land.feet.map((f) => ({ ...f, patch: patchOf(land, f) })), bridges: spans(land),
    rivers: land.rivers.parts, roads: land.roads.parts, n: N, cell: CELL };
}

// A colour as the card stores it: the root of its light, so that dark tones keep their steps.
function paint(hex) {
  return [16, 8, 0].map((s) => {
    const c = ((hex >> s) & 255) / 255;
    return sqrt(c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878)) * 255;
  });
}
const root = (v) => (v < 0 ? -sqrt(-v) : sqrt(v));

/* The heart: what the page has read off the hand-made land, on two lattices (see stage/heart.js) */

const WIDE = 361,
  FINE = 721;
const within = (x, z) => x >= HEART.left && x <= HEART.right && z >= HEART.top && z <= HEART.bottom;
// The four corners around a place and their shares. `step` is the width of the lattice.
const spot = { a: 0, b: 0, c: 0, d: 0, u: 0, v: 0 };
function seek(x, z, step, wide, deep) {
  const p = clamp((x - HEART.left) / step, 0, wide - 1),
    q = clamp((z - HEART.top) / step, 0, deep - 1),
    i = min(floor(p), wide - 2),
    j = min(floor(q), deep - 2);
  spot.a = j * wide + i;
  spot.b = spot.a + 1;
  spot.c = spot.a + wide;
  spot.d = spot.c + 1;
  spot.u = p - i;
  spot.v = q - j;
}
const read = (list, size, k) =>
  mix(
    mix(list[spot.a * size + k], list[spot.b * size + k], spot.u),
    mix(list[spot.c * size + k], list[spot.d * size + k], spot.u),
    spot.v,
  );
const coarse = (x, z) => seek(x, z, 1.5, WIDE, 241);
// How much the hand-made land has to say at a place `d` metres outside. Its colours run out over the border in
// ragged tongues.
function ownOf(x, z, d) {
  if (!heart || d >= 170) return 0;
  return d <= 0 ? 1 : 1 - smooth(6, 120, d + 46 * noise(x / 31, z / 31, 77) + 14 * noise(x / 9, z / 9, 78));
}

// The mean colours of the meadow (three numbers) and of the rock (three more) in a region of the heart, a little
// way from its town.
function seenIn(region) {
  const x = 180 * (region < 3 ? region : 5 - region),
    z = region < 3 ? 0 : -180,
    seen = [0, 0, 0, 0, 0, 0];
  let n = 0;
  for (let a = -72; a <= 72; a += 6) for (let b = -72; b <= 72; b += 6) {
    if (a * a + b * b < 1600) continue;
    coarse(x + a, z + b);
    n++;
    for (let e = 0; e < 3; e++) {
      seen[e] += read(heart.turf, 4, e);
      seen[e + 3] += read(heart.stone, 4, e);
    }
  }
  return seen.map((v) => v / n);
}

function heightOf(height, x, z) {
  if (!heart || !within(x, z)) return height(x, z);
  coarse(x, z);
  // Along the two halves of a square, as the ground is drawn.
  const { a, b, c, d, u, v } = spot,
    h = heart.heights;
  return u + v < 1 ? h[a] * (1 - u - v) + h[b] * u + h[c] * v
    : h[d] * (u + v - 1) + h[c] * (1 - u) + h[b] * (1 - v);
}

/* Water and roads */

const DRY = -9999;
const wet = { gap: 40, level: DRY };
function water(x, z) {
  wet.gap = 40;
  wet.level = DRY;
  if (nearest(land.rivers, x, z) && near.gap < 40) {
    wet.gap = near.gap;
    wet.level = near.level;
  }
  const k = squareAt(x, z),
    { first, list } = land.lakeBins;
  for (let q = first[k]; q < first[k + 1]; q++) {
    const l = land.lakes[list[q]],
      gap = lakeGap(l, x, z);
    // Within a lake its own water covers that of the river which ends there.
    if (gap < wet.gap || gap < 0) {
      wet.gap = min(gap, wet.gap);
      wet.level = l.level + SEA;
    }
  }
}

/* Colour of the meadow */

// Sun-bleached and deep, shaded meadow lie in long drifts, as in the heart. `here` is what open() has
// answered, `wet` how damp the place is. Far off, on squares of a higher `level`, only the longest drifts are
// left, or a hill would look stained. Writes three roots of light, 0 to 255.
function meadow(x, z, { count, land: whose, share }, wet, level, out) {
  const salt = land.root,
    small = level < 2 ? 1 : level < 3 ? 0.55 : 0.2,
    sweep = 0.5 + (0.32 + 0.3 * small) * noise(x / 128, z / 128, salt + 41)
      + 0.2 * small * noise(x / 37, z / 37, salt + 42),
    drift = 0.5 + 0.5 * small * noise(x / 61, z / 61, salt + 43) + 0.3 * noise(x / 190, z / 190, salt + 44),
    hollow = 0.85 * smooth(0.35, 0.85, 1 - sweep + 0.3 * (drift - 0.5) + 0.4 * wet - 0.15),
    dry = 0.8 * smooth(0.62, 0.95, drift + 0.3 * (sweep - 0.5));
  out[0] = out[1] = out[2] = 0;
  let sum = 0;
  for (let q = 0; q < count; q++) {
    const { paints } = soils[whose[q]],
      s = share[q];
    sum += s;
    for (let e = 0; e < 3; e++) out[e] += s * mix(mix(paints[0][e], paints[1][e], hollow), paints[2][e], dry);
  }
  for (let e = 0; e < 3; e++) out[e] /= sum;
  return out;
}

// The woods and moors as they are planted, with glades that the map does not know. plants.js keeps them on a
// fine lattice, too dear for squares that are kilometres wide, so here each place is asked for alone.
const plan = new Float64Array(32),
  grown = { wood: 0, heath: 0 };
function planted(x, z, y, slope, nature) {
  const dress = dressAt(over, x, z, 0.5 + 0.5 * noise(x / 23, z / 23, saltsOf(land.root).glade + 1));
  growthAt(over, dress, x, z, y, slope, nature.wood, roomAt(over, x, z), grown);
  plan[WOOD] = grown.wood;
  plan[HEATH] = grown.heath;
  plan[GAP] = nearest(land.rivers, x, z) ? near.gap : 99;
  return dress;
}

// Heather and moor grass stand on the page only near by. Farther out the land itself wears their colours, in
// the same drifts: the ground of the moor made livelier, and bleached grass between.
function bloom(x, z, level, { heath, dry }, out) {
  const much = (level ? 0.85 : 0.5) * smooth(0.25, 0.6, plan[HEATH]);
  if (much <= 0) return;
  const salt = land.root,
    fine = level < 2 ? noise(x / 9, z / 9, salt + 48) : 0,
    drift = (level < 3 ? 0.7 * noise(x / 27, z / 27, salt + 49) : 0) + 0.4 * noise(x / 83, z / 83, salt + 50)
      + 0.6 * fine,
    pink = smooth(-0.22, 0.16, drift),
    grey = (heath[0] + heath[1] + heath[2]) / 3;
  for (let e = 0; e < 3; e++) {
    const flower = max(0.03, 1.3 * (grey + 1.7 * (heath[e] - grey)));
    out[e] = mix(out[e], mix(0.85 * dry[e], flower, pink), much);
  }
}

/* One square */

function* square({ level, x, z, squares: n }) {
  const size = 60 * (1 << level),
    step = size / n,
    half = step / 2,
    streets = streetsIn(land, x, z, size),
    { height, open } = survey(land),
    fine = n * 2 + 1,
    w = fine + 2,
    m = n + 1,
    all = new Float32Array(w * w);
  let low = 1e9,
    high = -1e9;
  for (let j = 0; j < w; j++) {
    for (let i = 0; i < w; i++) all[j * w + i] = heightOf(height, x + (i - 1) * half, z + (j - 1) * half);
    if (j % 16 === 15) yield;
  }
  const rise = new Float32Array(m * m * 2),
    skin = new Uint8Array(fine * fine * 4),
    cover = new Uint8Array(m * m * 4),
    turf = new Uint8Array(m * m * 4),
    stone = new Uint8Array(m * m * 4);
  let drowned = false;

  for (let j = 0; j < fine; j++) {
    for (let i = 0; i < fine; i++) {
      const o = (j + 1) * w + i + 1,
        px = x + i * half,
        pz = z + j * half,
        h = all[o],
        dx = (all[o + 1] - all[o - 1]) / step,
        dz = (all[o + w] - all[o - w]) / step,
        long = sqrt(dx * dx + dz * dz + 1),
        k = (j * fine + i) * 4;
      skin[k] = 127.5 - 127 * root(dx / long);
      skin[k + 1] = 127.5 - 127 * root(dz / long);
      let road = 8,
        gap = 40,
        top = DRY;
      if (heart && within(px, pz)) {
        seek(px, pz, 0.75, FINE, 481);
        road = (read(heart.lines, 2, 0) * 8) / 255;
        gap = (read(heart.lines, 2, 1) - 127.5) / 127;
        gap = gap * abs(gap) * 40;
        coarse(px, pz);
        top = heart.levels[spot.u + spot.v < 1 ? spot.a : spot.d];
      } else {
        // A bridge carries the road over, and below it the ground is left as it is.
        if (nearest(land.roads, px, pz) && !land.over[near.id]) road = clamp(near.gap + 3.1, 0, 8);
        // A path is as narrow as one who walks it.
        if (road > 0 && nearest(stops(land).paths, px, pz)) road = clamp(near.gap + 3.1, 0, road);
        if (road > 0 && streets) road = min(road, clamp(streets.gap(px, pz) + 3.1, 0, 8));
        water(px, pz);
        ({ gap, level: top } = wet);
      }
      // Beyond its bank there is no water, even where the ground lies lower than the river.
      if (gap > 0.6 && top > h) top = DRY;
      // The sea lies everywhere at one height. How far its edge is one reads off the slope. Only the hollows
      // at the gates of the heart are lower and yet dry.
      if (h < SEA + 6 && flooded(px, pz, SEA - 1)) {
        const shore = clamp((h - SEA) / max(0.05, long > 1.0002 ? sqrt(long * long - 1) : 0.02), -40, 40);
        // Whose level counts may not hang on the slope, for that is another one on every level of squares.
        const afloat = top === DRY || (h < SEA && gap > 0);
        if (afloat || (gap > 0 && shore < gap)) gap = shore;
        if (afloat) top = SEA;
      }
      skin[k + 2] = (road / 8) * 255 + 0.5;
      skin[k + 3] = 127.5 + 127 * clamp(root(gap / 40), -1, 1) + 0.5;
      if (i & 1 || j & 1) continue;
      const c = (j / 2) * m + i / 2;
      rise[c * 2] = h;
      rise[c * 2 + 1] = top;
      if (top > h) drowned = true;
      low = min(low, h);
      high = max(high, h, top);
    }
    if (j % 16 === 15) yield;
  }

  const nature = {},
    mixed = new Float64Array(6),
    tone = [0, 0, 0],
    light = [0, 0, 0],
    { root: salt } = land;
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < m; i++) {
      const px = x + i * step,
        pz = z + j * step,
        k = (j * m + i) * 4,
        o = (j * 2 + 1) * w + i * 2 + 1,
        h = all[o],
        d = outside(px, pz);
      const own = ownOf(px, pz, d);
      if (own < 1) {
        const dx = (all[o + 1] - all[o - 1]) / step,
          dz = (all[o + w] - all[o - w]) / step,
          // Far woods are raised by their crowns, so there all levels have to agree about them to the last
          // bit.
          slope = level < 2 ? sqrt(dx * dx + dz * dz) : steepness(height, px, pz, h);
        natureAt(land, px, pz, slope, h, nature);
        const dress = planted(px, pz, h, slope, nature),
          theirs = open(px, pz),
          white = snowOf(theirs, px, pz, h),
          here = worn(land, px, pz, theirs),
          { count, land: whose, share } = here;
        meadow(px, pz, here, nature.wet, level, tone);
        // From the third level on nobody sees trunks any more. The land wears the colour of its woods.
        const crowns = level < 3 ? 0 : 0.9 * smooth(0.25, 0.6, plan[WOOD]),
          speck = sqrt(0.86 + 0.28 * (0.5 + 0.5 * noise(px / 5, pz / 5, salt + 45)));
        for (let e = 0; e < 3; e++) light[e] = (tone[e] * tone[e]) / 65025;
        stain(over, dress, px, pz, plan, crops(px, pz), light);
        bloom(px, pz, level, dress.tint, light);
        for (let e = 0; e < 3; e++) tone[e] = sqrt(light[e]) * 255;
        let bare = 0,
          char = 0,
          sum = 0;
        mixed.fill(0);
        for (let q = 0; q < count; q++) {
          const { paints, bare: b, char: c } = soils[whose[q]],
            s = share[q];
          sum += s;
          bare += b * s;
          char += c * s;
          for (let e = 0; e < 3; e++) {
            mixed[e] += s * paints[4][e];
            mixed[e + 3] += s * paints[3][e] * speck;
          }
        }
        for (let e = 0; e < 3; e++) {
          turf[k + e] = mix(tone[e], mixed[e] / sum, crowns);
          stone[k + e] = min(255, mixed[e + 3] / sum);
        }
        turf[k + 3] = (255 * char) / sum;
        stone[k + 3] = streets ? 255 * streets.paved(px, pz) : 0;
        const afloat = bare / sum +
          0.55 * smooth(0.1, 0.5, layers(px / 70, pz / 70, salt + 47, 2)) * (0.3 + bare / sum);
        cover[k] = 255 * plan[WOOD];
        cover[k + 1] = 255 * snowAt(land, px, pz, h - SEA, dz, white);
        // Heather covers the soil, and so does the litter of a wood.
        const hidden = (1 - 0.8 * plan[HEATH]) * (1 - 0.67 * smooth(0.25, 0.6, plan[WOOD]));
        cover[k + 2] = 255 * clamp(afloat * (1 - 0.6 * nature.wet) * hidden, 0, 1);
        cover[k + 3] = 255 * nature.rock;
      }
      if (own > 0) {
        coarse(px, pz);
        for (let e = 0; e < 4; e++) {
          turf[k + e] = mix(turf[k + e], read(heart.turf, 4, e), own);
          const v = e < 3 || d <= 0 ? read(heart.stone, 4, e) : 0;
          stone[k + e] = mix(stone[k + e], v, own);
          cover[k + e] = mix(cover[k + e], e === 1 || d <= 0 ? read(heart.cover, 4, e) : cover[k + e], own);
        }
      }
    }
    if (j % 8 === 7) yield;
  }
  return {
    rise, skin, cover, turf, stone, low, high, drowned,
    move: [rise, skin, cover, turf, stone].map((a) => a.buffer),
  };
}

// How much snow the lands themselves have at a height, each above its own ragged line.
function snowOf({ count, land: whose, share }, x, z, h) {
  const high = h - SEA + 26 * noise(x / 75, z / 75, land.root + 46);
  let snow = 0,
    sum = 0;
  for (let q = 0; q < count; q++) {
    const { snow: line } = soils[whose[q]];
    snow += share[q] * smooth(line - 22, line + 26, high);
    sum += share[q];
  }
  return snow / sum;
}
// Rise over run, from places a metre and a half apart whatever the level.
function steepness(height, x, z, h) {
  const dx = (height(x + 1.5, z) - h) / 1.5,
    dz = (height(x, z + 1.5) - h) / 1.5;
  return sqrt(dx * dx + dz * dz);
}

/* Places for small scenes */

// What a scene has to know about the spot it is given: whose land it is, how the ground lies on the corners
// of the finest squares, and where the water stands beside it.
function spotAt(spot) {
  const { height } = survey(land),
    { x, z } = spot,
    around = 24,
    side = around + 1,
    left = (floor(x / 1.5) - around / 2) * 1.5,
    top = (floor(z / 1.5) - around / 2) * 1.5,
    high = new Float32Array(side * side),
    y = height(x, z),
    // Before the gates it is still the land of the heart, with its trees and its snow.
    region = borrowed(land, x, z, 0.5),
    key = region < 0 ? KINDS[land.lands[spot.land].kind].key : keyAt(land, region),
    white = y - SEA > SOILS[key].snow ? 1 : snowAt(land, x, z, y - SEA, (height(x, z + 5) - height(x, z - 5)) / 10, 0);
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) high[j * side + i] = height(left + i * 1.5, top + j * 1.5);
  return { id: spot.id, kind: spot.kind, x, z, dx: spot.dx, dz: spot.dz, slope: spot.slope, y, level: spot.level ?? y, land: key,
    seed: spot.number, cold: white > 0.5, patch: { left, top, side, step: 1.5, high } };
}

/* Single places: for each pair x, z of `at` its height, slope, forest, rock, metres to road and to water */

// Only how high the ground lies, on `side` by `side` corners.
function footing({ left, top, side, step }) {
  const { height } = survey(land),
    high = Float32Array.from({ length: side * side }, (_, i) =>
      heightOf(height, left + (i % side) * step, top + floor(i / side) * step));
  return { high, move: [high.buffer] };
}
function* probe({ at }) {
  const n = at.length / 2,
    out = new Float32Array(n * 6),
    { height } = survey(land),
    nature = {};
  for (let i = 0; i < n; i++) {
    const x = at[i * 2],
      z = at[i * 2 + 1],
      h = heightOf(height, x, z),
      slope = steepness((a, b) => heightOf(height, a, b), x, z, h);
    natureAt(land, x, z, slope, h, nature);
    const road = nearest(land.roads, x, z) ? near.gap : 99;
    water(x, z);
    out.set([h, slope, nature.wood, nature.rock, road, flooded(x, z, h) ? min(wet.gap, -1) : wet.gap], i * 6);
    if (i % 64 === 63) yield;
  }
  return { out, move: [out.buffer] };
}
