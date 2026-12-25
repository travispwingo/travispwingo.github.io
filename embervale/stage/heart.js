// The hand-made land, read off once and handed to the hand that makes the rest. Squares of ground that reach
// into it, near or far, are then made like all others, and the paint knows no border.
import * as T from '../lib/three.module.min.js';
import { zones, landscape, roadDistance, waterAt, trodden, dist } from '../realm.js';
import { regionWeight } from '../atmosphere.js';
import { groundDye } from '../woodland.js';
import { bedrock, cast, roads } from '../groundwork.js';
import { cobbles } from '../layout.js';
import { HEART, chance, rimOf } from '../world.js';

const WIDE = 361,
  DEEP = 241,
  FINE = 721,
  LONG = 481;
const byte = (v) => Math.min(255, Math.max(0, Math.round(v * 255)));

// How high its edge lies, which is all that the shape of the land asks of it.
export const readRim = (seed, height = landscape(seed).land) => rimOf(height);

// A generator, to be run a little at a time. `shade` tells how deep a place lies under the crowns, and `height`
// how high the ground is, if somebody has worked it out already.
export function* readHeart(seed, shade = () => 0, height = landscape(seed).land) {
  const heights = new Float32Array(WIDE * DEEP),
    levels = new Float32Array(WIDE * DEEP).fill(-9999),
    turf = new Uint8Array(WIDE * DEEP * 4),
    stone = new Uint8Array(WIDE * DEEP * 4),
    cover = new Uint8Array(WIDE * DEEP * 4),
    lines = new Uint8Array(FINE * LONG * 2),
    gaps = new Float32Array(WIDE * DEEP),
    c = new T.Color(),
    s = new T.Color(),
    tint = new T.Color();
  // Whether water may lie within nine metres of a corner: asked once for four by four of them.
  const wet = new Uint8Array(Math.ceil(WIDE / 4) * Math.ceil(DEEP / 4)),
    across = Math.ceil(WIDE / 4);
  for (let k = 0; k < wet.length; k++)
    wet[k] = waterAt(HEART.left + (k % across) * 6 + 2.25, HEART.top + ((k / across) | 0) * 6 + 2.25, 14) ? 1 : 0;
  for (let j = 0; j < DEEP; j++) {
    for (let i = 0; i < WIDE; i++) {
      const x = HEART.left + i * 1.5,
        z = HEART.top + j * 1.5,
        n = j * WIDE + i,
        k = n * 4,
        water = wet[(j >> 2) * across + (i >> 2)] ? waterAt(x, z, 9) : null,
        zone = zones.reduce((best, q) => (dist(q, { x, z }) < dist(best, { x, z }) ? q : best));
      heights[n] = height(x, z);
      gaps[n] = water?.gap ?? 40;
      if (water) levels[n] = water.level;
      // Under roads and squares the ground has the colour of trodden earth, or they would look mossy.
      const middle = dist(zone, { x, z }),
        worn = T.MathUtils.clamp(
          Math.max(cobbles[zone.id] - middle, 3.15 - roadDistance(x, z, zone)) + 0.7 * chance(i, j, 1), 0, 1),
        bright = 0.77 + 0.12 * Math.sin(x * 0.38 + z * 0.1) + 0.24 * chance(i, j, 2);
      c.setScalar(0);
      s.setScalar(0);
      for (const region of zones) {
        const share = regionWeight(region, x, z, 16);
        if (share <= 0) continue;
        c.add(groundDye(region, x, z, tint).multiplyScalar(bright).lerp(roads[region.id], worn).multiplyScalar(share));
        s.add(tint.copy(bedrock[region.id]).multiplyScalar(share * (0.86 + 0.28 * chance(i, j, 2))));
      }
      cast(c, shade(x, z));
      turf.set([c.r, c.g, c.b].map((v) => byte(Math.sqrt(v))), k);
      stone.set([s.r, s.g, s.b].map((v) => byte(Math.sqrt(v))), k);
      turf[k + 3] = byte(regionWeight(zones[3], x, z, 16));
      // Around the middle of each town the soil is trodden bare in an uneven patch: half the way to flagstones
      // (see strokes.js).
      const ragged = Math.sin(x * 0.61 + 1.7 * Math.sin(z * 0.23)) + Math.sin(z * 0.53 + 1.3 * Math.sin(x * 0.31));
      stone[k + 3] = byte(0.5 * T.MathUtils.clamp((16 - middle) * 0.4 + 0.8 * ragged + 0.5, 0, 1));
      cover[k + 1] = byte(regionWeight(zones[5], x, z, 16));
      cover[k + 2] = byte(T.MathUtils.clamp(trodden(x, z) * 0.45 + 0.72, 0, 1));
    }
    if (j % 6 === 5) yield;
  }
  for (let j = 0; j < LONG; j++) {
    for (let i = 0; i < FINE; i++) {
      const n = (j * FINE + i) * 2,
        a = Math.min(WIDE - 2, i >> 1),
        b = Math.min(DEEP - 2, j >> 1),
        u = i / 2 - a,
        v = j / 2 - b,
        o = b * WIDE + a,
        gap =
          (gaps[o] * (1 - u) + gaps[o + 1] * u) * (1 - v) +
            (gaps[o + WIDE] * (1 - u) + gaps[o + WIDE + 1] * u) * v,
        r = Math.sign(gap) * Math.sqrt(Math.min(1, Math.abs(gap) / 40));
      lines[n] = byte(Math.min(8, roadDistance(HEART.left + i * 0.75, HEART.top + j * 0.75)) / 8);
      lines[n + 1] = Math.round(127.5 + 127 * r);
    }
    if (j % 24 === 23) yield;
  }
  return { heart: { heights, levels, turf, stone, cover, lines }, rim: rimOf(height) };
}
