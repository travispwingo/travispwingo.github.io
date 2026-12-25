// Everything one can ask made land about a place: how high it lies, whose land it is, water, road, forest,
// rock. And one tile of it at a time. A place is a pure function of the continent and its two numbers; no
// tile asks a neighbour.
import { SALT } from './salts.js';
import { HEART, ORIGIN, SEA, REACH, drowned, outside, meet, softened } from './stamp.js';
import { N, CELL, cellAt } from './grid.js';
import { KINDS } from './kinds.js';
import { WOODS, kindsOf, runout, worn } from './runout.js';
import { FORMS, gullies, swells } from './forms.js';
import { MARGIN, near, nearest, squareAt, lakeGap } from './rivers.js';
import { SHOULDER } from './roads.js';
import { floor, sqrt, abs, min, max, clamp, mix, smooth, hash, chance, saltOf, dirs, noise,
  layers, sorted } from './numbers.js';
import { SOILS } from '../tables/soils.js';

// How far the fine shape of the land wanders off the grid of the map.
export const drift = (salt, x, z, k) => 11 * noise(x / 97, z / 97, salt + k);

// What the last question about the open country found out on its way.
const broad = { h: 0, dx: 0, dz: 0, room: 0, count: 0, land: new Uint8Array(4), share: new Float64Array(4) };

export function surveyor(c) {
  const { high, own, room, root } = c,
    salt = (name) => saltOf(root, SALT[name]),
    [bent, form, gully, rough, fine, cliff, swell] =
      ['shape', 'form', 'gully', 'rough', 'fine', 'cliff', 'swell'].map(salt),
    cut = swell + 20,
    lands = c.lands.map((l) => {
      const d = (hash(l.id, 3, form) >>> 28) * 2;
      return { shape: FORMS[l.form], way: [dirs[d], dirs[d + 1]], salt: hash(l.id, 5, form) | 0 };
    });
  let soft = softened(new Float32Array(0));
  const wx = new Float64Array(4),
    wz = new Float64Array(4);

  // The map itself, drawn smooth through its cells: height above the sea, slope, how much room there is for
  // hills, and which lands have a say.
  function open(x, z) {
    const u = (x + drift(bent, x, z, 71) - ORIGIN[0]) / CELL - 0.5,
      v = (z + drift(bent, x, z, 72) - ORIGIN[1]) / CELL - 0.5,
      i = clamp(floor(u), 1, N - 3),
      j = clamp(floor(v), 1, N - 3),
      a = clamp(u - i, 0, 1),
      b = clamp(v - j, 0, 1),
      p = 1 - a,
      q = 1 - b;
    wx[0] = (p * p * p) / 6;
    wx[1] = (3 * a * a * a - 6 * a * a + 4) / 6;
    wx[2] = (3 * p * p * p - 6 * p * p + 4) / 6;
    wx[3] = (a * a * a) / 6;
    wz[0] = (q * q * q) / 6;
    wz[1] = (3 * b * b * b - 6 * b * b + 4) / 6;
    wz[2] = (3 * q * q * q - 6 * q * q + 4) / 6;
    wz[3] = (b * b * b) / 6;
    const s0 = (-p * p) / 2,
      s1 = (3 * a * a - 4 * a) / 2,
      s2 = (-3 * a * a + 2 * a + 1) / 2,
      s3 = (a * a) / 2;
    let h = 0,
      dx = 0,
      dz = 0,
      free = 0;
    broad.count = 0;
    for (let k = 0; k < 4; k++) {
      const o = (j + k - 1) * N + i - 1,
        w = wz[k],
        row = wx[0] * high[o] + wx[1] * high[o + 1] + wx[2] * high[o + 2] + wx[3] * high[o + 3];
      h += w * row;
      dx += w * (s0 * high[o] + s1 * high[o + 1] + s2 * high[o + 2] + s3 * high[o + 3]);
      dz += (k === 0 ? (-q * q) / 2 : k === 1 ? (3 * b * b - 4 * b) / 2 : k === 2
        ? (-3 * b * b + 2 * b + 1) / 2 : (b * b) / 2) * row;
      free += w * (wx[0] * room[o] + wx[1] * room[o + 1] + wx[2] * room[o + 2] + wx[3] * room[o + 3]);
      for (let e = 0; e < 4; e++) {
        const id = own[o + e],
          share = w * wx[e];
        let t = 0;
        while (t < broad.count && broad.land[t] !== id) t++;
        if (t === broad.count) {
          if (t === 4) continue;
          broad.land[t] = id;
          broad.share[t] = 0;
          broad.count++;
        }
        broad.share[t] += share;
      }
    }
    broad.h = h / 50;
    broad.dx = dx / (50 * CELL);
    broad.dz = dz / (50 * CELL);
    broad.room = free / 255;
    return broad;
  }

  // The ground at a place beside the road or path that nearest() has just found.
  function bed(x, z, d, h, onFoot) {
    const { gap, wide } = near,
      level = led(x, z, d, near.level) - 0.1,
      bank = min(SHOULDER, 4 + wide + abs(h - level) * 1.35),
      // A road stands on its own ground, but never fills a river: there it has a bridge. Its bed holds up to
      // the edge of the water, or a road along a bank would fall towards it. Its slopes stay away.
      dry = mix(smooth(0.1, onFoot ? 2.8 : 0.6, shore), smooth(0.4, 3.4, shore), smooth(-wide * 0.6, 1, gap));
    // Who goes on foot has no bridge. He crosses on a bar of gravel that lies a hand below the water.
    if (onFoot && shore < 1) h = mix(max(h, flood - 0.26 - max(0, gap - 0.6) * 0.45), h, smooth(-1, 1,
      shore));
    return gap < bank ? mix(h, level, (1 - smooth(0, bank, gap)) * dry) : h;
  }

  // Land without water, roads and towns.
  function wild(x, z, d) {
    open(x, z);
    const { dx, dz } = broad,
      slope = sqrt(dx * dx + dz * dz);
    let h = broad.h;
    if (h < -1) return h;
    const calm = smooth(90, 620, d),
      free = calm * broad.room * smooth(1.2, 9, h);
    if (free > 0.001) {
      const before = h;
      let sum = 0,
        all = 0;
      for (let k = 0; k < broad.count; k++) {
        const s = broad.share[k];
        if (s < 0.02) continue;
        const l = lands[broad.land[k]];
        sum += s * l.shape(x, z, before, slope, free, l.way, l.salt);
        all += s;
      }
      h = sum / all + free * swells(x, z, slope, swell);
    }
    const dry = smooth(0, 6, h),
      steep = smooth(0.1, 0.5, slope),
      lively = 0.25 + 0.75 * calm;
    h += dry * lively * (gullies(x, z, dx, dz, gully, 170, 4) * (0.6 + 13 * steep)
      + noise(x / 11, z / 11, rough) * (0.35 + 0.5 * steep) + noise(x / 4.7, z / 4.7, fine) * 0.16);
    // Some coasts end in a cliff. Where a valley reaches the sea there is a cove instead.
    if (h > 0.2 && h < 60) {
      const some = smooth(-0.02, 0.22, noise(x / 880, z / 880, cliff)) * calm * broad.room;
      if (some > 0)
        h += some * 21 * smooth(0.8, 2, h + 0.55 * noise(x / 58, z / 58, cliff + 1)) * (1 - h / 60)
          * (1 - h / 60);
    }
    return broad.h > 0.3 ? max(h, 0.3) : h;
  }
  // Where those are that level the ground, by the squares of rivers.js. While a land is made they grow in
  // number.
  const binned = () => {
    let of = null,
      count = 0,
      bins = null;
    return (places) => {
      if (of !== places || count !== places.length) {
        [of, count] = [places, places.length];
        bins = sorted(count, (i) => {
          const { x, z, far } = places[i],
            X = x - ORIGIN[0],
            Z = z - ORIGIN[1];
          return [X - far, Z - far, X + far, Z + far];
        });
      }
      return bins;
    };
  };
  const padBins = binned(),
    footBins = binned();
  const levelled = (places, { first, list }, k, x, z, h) => {
    for (let q = first[k]; q < first[k + 1]; q++) {
      const s = places[list[q]],
        a = x - s.x,
        b = z - s.z,
        e = a * a + b * b;
      if (e >= s.far * s.far) continue;
      // A trace of the old relief stays, but even on a mountain no more than a man is high.
      const v = h - s.y;
      h = mix(s.y + (v * 0.12) / (1 + abs(v) * 0.075), h, smooth(s.r, s.far, sqrt(e)));
    }
    return h;
  };
  // The same with lakes, level ground for towns and giants, and the way it meets the heart: heights of the
  // world.
  // `under` keeps how much the place belongs to the bed of a lake.
  let under = 0;
  function bare(x, z) {
    const d = outside(x, z);
    let h = wild(x, z, d) + SEA;
    const k = squareAt(x, z);
    h = levelled(c.feet, footBins(c.feet), k, x, z, levelled(c.pads, padBins(c.pads), k, x, z, h));
    if (d < REACH) h = meet(soft, x, z, d, h);
    under = 0;
    for (let q = c.lakeBins.first[k]; q < c.lakeBins.first[k + 1]; q++) {
      const l = c.lakes[c.lakeBins.list[q]],
        gap = lakeGap(l, x, z);
      if (gap > MARGIN) continue;
      const top = l.level + SEA;
      under = max(under, smooth(0, 5, -gap));
      if (gap < 0) h = top + 0.3 - 0.45 * smooth(0, 1.5, -gap) - l.deep * smooth(0, l.b * 0.55, -gap);
      else h = mix(top + 0.3 + gap * 0.05, max(h, top + 0.35), smooth(1, MARGIN, gap));
    }
    return h;
  }
  // The same with the beds and banks of the rivers. `shore` keeps how far the nearest of them is.
  let shore = 1e9,
    flood = 0; // how high its water stands
  function banks(x, z) {
    let h = bare(x, z);
    shore = 1e9;
    if (!nearest(c.rivers, x, z) || near.gap >= MARGIN) return h;
    const { gap, level, wide } = near,
      bank = level + 0.3;
    [shore, flood] = [gap, level];
    if (gap >= 0) {
      // No river has cut its bed with a ruler. In one place it leaves a flat of gravel and in the next the
      // wall comes
      // down to the water; here the bank is steep and there it lies back, with spurs and gullies in it.
      const tall = abs(h - bank),
        broad = noise(x / 34, z / 34, cut),
        flat = 6 * smooth(0.05, 0.6, noise(x / 21, z / 21, cut + 1)),
        reach = (5 + tall * 1.5) * (1 + 0.65 * broad),
        t = smooth(flat, max(flat + 3, min(MARGIN, flat + reach)), gap),
        made = bank + (h - bank) * t + 4 * t * (1 - t) * min(3, 0.24 * tall) * noise(x / 13, z / 13, cut + 2);
      // In the sea and in a lake a river has no banks.
      return mix(h, made, min(1 - under, smooth(SEA - 1.2, SEA + 0.3, h)));
    }
    // Tongues of gravel reach into it, so that the edge of the water wanders.
    const deep = min(1, max(0, -gap - min(0.34 * wide, 2.6 * max(0, noise(x / 12, z / 12, cut + 3)))) / wide);
    return min(h, bank - (0.4 + 0.12 * wide) * deep * (2 - deep) - 0.3 * smooth(0, 0.3, deep));
  }
  // How high a road lies that was planned at `level`. Beside the heart everything is led over into its edge,
  // but a road that comes to a bridge stays above the river. Beyond its margin nobody knows which river is
  // the nearest, so by then nothing may be left of that.
  function led(x, z, d, level) {
    if (d >= REACH) return level;
    const y = meet(soft, x, z, d, level);
    if (!nearest(c.rivers, x, z)) return y;
    return y + max(0, min(level, near.level + 1.6) - y) * (1 - smooth(4, MARGIN, near.gap));
  }
  function height(x, z) {
    const d = outside(x, z);
    if (d <= 0) return bare(x, z);
    let h = banks(x, z);
    // The ways up to the giants are cut into the hill first, so that a road beside one keeps its own bed.
    if (c.climbs && nearest(c.climbs, x, z) && near.gap < SHOULDER) h = bed(x, z, d, h, true);
    if (nearest(c.roads, x, z) && near.gap < SHOULDER) h = bed(x, z, d, h);
    // Whatever was cut or filled, the first step outside the heart is the last step within it.
    return d < 9 ? mix(bare(x, z), h, smooth(0, 9, d)) : h;
  }
  return {
    // How much of the heart is still there past its walls (see runout.js).
    runout: (x, z) => runout(c, x, z),
    open,
    bare,
    banks,
    height,
    led: (x, z, level) => led(x, z, outside(x, z), level),
    setRim(rim) {
      soft = softened(rim);
    },
  };
}
const asked = new WeakMap();
export const survey = (c) => {
  if (!asked.has(c)) asked.set(c, surveyor(c));
  return asked.get(c);
};
// Tells a continent how high the edge of the heart lies (see rimOf in stamp.js). Without it the edge counts
// as 3 m high.
export const setRim = (c, rim) => survey(c).setRim(rim);

/* Questions */

// How many metres above the sea the snow begins in a kind of land.
export const snowline = (key) => SOILS[key].snow;

// The height of the ground in metres of the world, under every bridge and every water.
export const heightAt = (c, x, z) => survey(c).height(x, z);

// How high a road or the end of a bridge lies that was planned at `level`.
export const finished = (c, x, z, level) => survey(c).led(x, z, level);

// Which land a place belongs to, and what kind of country it is there. Near a border the second land has a
// share too.
export const landAt = (c, x, z) => lordOf(c, survey(c).open(x, z));
function lordOf(c, { count, land, share }) {
  let a = 0,
    b = -1;
  for (let k = 1; k < count; k++) if (share[k] > share[a]) a = k;
  for (let k = 0; k < count; k++) if (k !== a && (b < 0 || share[k] > share[b])) b = k;
  const l = c.lands[land[a]];
  return { id: l.id, kind: l.kind, share: share[a], other: b < 0 ? -1 : land[b],
    otherKind: b < 0 ? -1 : c.lands[land[b]].kind };
}
// The strongest beings at the edge of each region of the heart, by its number, and how many metres outside they
// still set the measure.
const EDGE = [3, 6, 9, 12, 15, 20],
  NEAR = 250;
// How strong what lives at a place is: the first level of its land, and more the deeper one goes.
export function levelAt(c, x, z) {
  const l = c.lands[landAt(c, x, z).id],
    own = l.low + c.depth[cellAt(x, z)],
    d = outside(x, z);
  if (d >= NEAR) return own;
  // Whoever steps out of a gate meets first what is about as strong as in the region he comes from.
  const { share } = runout(c, x, z);
  let left = 0;
  for (let k = 0; k < 6; k++) left += share[k] * EDGE[k];
  return floor(mix(left, own, smooth(60, NEAR, d)) + 0.5);
}
// The water at a place, or null when it is farther than `reach` metres away: { gap, level, depth, dx, dz,
// kind }. `gap` counts from the edge, below zero inside; dx, dz is the way it flows.
export function waterAt(c, x, z, reach = 0, ground = heightAt(c, x, z)) {
  let best = null;
  if (nearest(c.rivers, x, z) && near.gap <= reach) {
    const o = near.id * 8,
      p = c.rivers.parts,
      ex = p[o + 4] - p[o],
      ez = p[o + 5] - p[o + 1],
      e = sqrt(ex * ex + ez * ez) + 1e-9;
    best = { gap: near.gap, level: near.level, depth: near.gap < 0 ? max(0, near.level - ground) : 0,
      dx: ex / e, dz: ez / e, kind: 'river' };
  }
  const k = squareAt(x, z);
  for (let q = c.lakeBins.first[k]; q < c.lakeBins.first[k + 1]; q++) {
    const l = c.lakes[c.lakeBins.list[q]],
      gap = lakeGap(l, x, z);
    // Where a river has come into the lake, its water is that of the lake.
    if (gap <= reach && (!best || gap < 0 || gap < best.gap))
      best = { gap, level: l.level + SEA, depth: gap < 0 ? max(0, l.level + SEA - ground) : 0, dx: 0, dz: 0,
        kind: 'lake', id: l.id };
  }
  if ((!best || best.gap >= 0) && drowned(x, z, ground))
    return { gap: (ground - SEA) * 6, level: SEA, depth: SEA - ground, dx: 0, dz: 0, kind: 'sea' };
  return best;
}
// The nearest road within 28 m: metres to its edge (below zero on it), its height, half width and the way it
// runs.
export function roadAt(c, x, z) {
  if (!nearest(c.roads, x, z) || near.gap > SHOULDER) return null;
  const road = { ...near },
    o = road.id * 8,
    p = c.roads.parts,
    ex = p[o + 4] - p[o],
    ez = p[o + 5] - p[o + 1],
    e = sqrt(ex * ex + ez * ez) + 1e-9;
  return {
    gap: road.gap, level: finished(c, x, z, road.level), wide: road.wide, kind: road.wide > 2 ? 2 : 1,
    dx: ex / e, dz: ez / e, x: road.x, z: road.z,
  };
}
// How much forest, bare rock and wet ground there is, each 0 to 1. `slope` is the rise over the run, if it is
// known.
export function natureAt(c, x, z, slope = slopeAt(c, x, z), ground = heightAt(c, x, z), out = {}) {
  const here = survey(c).open(x, z),
    { room } = here,
    { count, land, share } = worn(c, x, z, here),
    kinds = kindsOf(c),
    salt = saltOf(c.root, SALT.wood);
  let wood = 0,
    rock = 0,
    wet = 0,
    burnt = 0,
    all = 0;
  for (let k = 0; k < count; k++) {
    const kind = KINDS[kinds[land[k]]],
      s = share[k];
    // The woods of the Ash March run out into its neighbours without such a rim (runout.js).
    if (land[k] < c.lands.length) burnt += SOILS[kind.key].char * s;
    wood += (WOODS[land[k] - c.lands.length] ?? kind.wood) * s;
    rock += kind.rock * s;
    wet += kind.wet * s;
    all += s;
  }
  wood = max(wood / all, 0.86 * runout(c, x, z).belt);
  rock /= all;
  wet /= all;
  burnt /= all;
  const h = ground - SEA,
    air = c.wet[cellAt(x, z)] / 255,
    groves = 0.5 + 0.62 * layers(x / 230, z / 230, salt, 3),
    grain = noise(x / 27, z / 27, salt + 90),
    river = nearest(c.rivers, x, z) ? near.gap : 99,
    track = nearest(c.roads, x, z) ? near.gap : 99;
  out.rock = clamp(smooth(0.55, 0.95, slope + 0.12 * grain)
    + 0.55 * rock * smooth(0.28, 0.6, slope + 0.2 * grain) + 0.3 * smooth(150, 230, h), 0, 1);
  out.wet = clamp(
    (1 - smooth(0, 14, river)) * 0.8 + (1 - room) * 0.3
      + wet * 0.55 * smooth(0.3, 0.75, air + 0.15 * grain) * (1 - smooth(0.15, 0.5, slope))
      + 0.6 * (1 - smooth(0.3, 2, h)), 0, 1);
  out.wood =
    smooth(1 - wood - 0.2, 1 - wood + 0.16, groves) * (0.55 + 0.45 * wood) * (1 - smooth(0.6, 0.95, slope))
      * (1 - smooth(165, 235, h)) *
    smooth(1.2, 3, h) * smooth(1, 7, track) * smooth(0, 4, river)
    // No wood grows up to the slag of a burnt land: a bare rim lies between them.
    * (1 - 0.94 * smooth(0.04, 0.22, burnt) * smooth(0.99, 0.8, burnt));
  out.road = 1 - smooth(-0.4, 0.9, track);
  return out;
}
// Rise over run of the ground, from three heights a metre and a half apart.
export function slopeAt(c, x, z) {
  const h = heightAt(c, x, z),
    a = (heightAt(c, x + 1.5, z) - h) / 1.5,
    b = (heightAt(c, x, z + 1.5) - h) / 1.5;
  return sqrt(a * a + b * b);
}
// Null when a hero can stand at a place outside the heart, else the nearest dry spot on a road: for one who
// comes back to a land that has changed under him.
export function stand(c, x, z) {
  const water = waterAt(c, x, z);
  if (slopeAt(c, x, z) < 1.1 && !(water && water.depth > 1)) return null;
  const p = c.roads.parts;
  let best = 1e18,
    spot = null;
  for (let o = 0; o < p.length; o += 8) {
    const dx = p[o] - x,
      dz = p[o + 1] - z,
      far = dx * dx + dz * dz;
    if (far >= best || waterAt(c, p[o], p[o + 1], 1)) continue;
    best = far;
    spot = { x: p[o], z: p[o + 1] };
  }
  return spot;
}

// One square tile. (x, z) is its north-west corner, `level` 0 to 5 its size (60 m, 120 m ... 1,920 m).
// `inner(x, z)`, if it is given, answers for the hand-made land. Answers the heights of its corners row by
// row from the north, and for each corner how the ground leans (rise per metre to the east and to the south,
// 127 = 2) and what lies on it.
export function tile(c, level, x, z, squares = 40, inner = null) {
  const step = (60 * (1 << level)) / squares,
    n = squares + 1,
    w = n + 2,
    { height } = survey(c),
    all = new Float32Array(w * w),
    heights = new Float32Array(n * n),
    leans = new Int8Array(n * n * 2),
    paints = new Uint8Array(n * n * 4), // forest, rock, wetness, road
    kinds = new Uint8Array(n * n * 4), // kind, second kind, share of the second, land
    nature = {};
  for (let j = 0; j < w; j++)
    for (let i = 0; i < w; i++) {
      const px = x + (i - 1) * step,
        pz = z + (j - 1) * step,
        within = inner && px >= HEART.left && px <= HEART.right && pz >= HEART.top && pz <= HEART.bottom;
      all[j * w + i] = within ? inner(px, pz) : height(px, pz);
    }
  let low = 1e9,
    high = -1e9;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const o = (j + 1) * w + i + 1,
        k = j * n + i,
        h = all[o],
        dx = (all[o + 1] - all[o - 1]) / (2 * step),
        dz = (all[o + w] - all[o - w]) / (2 * step),
        px = x + i * step,
        pz = z + j * step;
      heights[k] = h;
      low = min(low, h);
      high = max(high, h);
      leans[k * 2] = clamp(floor(dx * 63.5 + 0.5), -127, 127);
      leans[k * 2 + 1] = clamp(floor(dz * 63.5 + 0.5), -127, 127);
      natureAt(c, px, pz, sqrt(dx * dx + dz * dz), h, nature);
      paints[k * 4] = nature.wood * 255;
      paints[k * 4 + 1] = nature.rock * 255;
      paints[k * 4 + 2] = nature.wet * 255;
      paints[k * 4 + 3] = nature.road * 255;
      // natureAt has just asked for this place.
      const l = lordOf(c, broad);
      kinds[k * 4] = l.kind;
      kinds[k * 4 + 1] = l.otherKind < 0 ? l.kind : l.otherKind;
      kinds[k * 4 + 2] = (1 - l.share) * 255;
      kinds[k * 4 + 3] = l.id;
    }
  return { level, x, z, step, squares, heights, leans, paints, kinds, low, high };
}
