// The judge of a continent. Every rule answers null or the reason why this land may not be played. A land
// that fails is made again from the next attempt; which attempt it was stands in the save.
import { FIRST, REACH, SEA, outside } from './stamp.js';
import { N, ALL, CELL, middle } from './grid.js';
import { REALMS } from './kingdoms.js';
import { nearest, near, PIECE } from './rivers.js';
import { heightAt } from './tile.js';
import { abs, floor, min, sqrt } from './numbers.js';

// What a land may be. baseline.json of the workshop holds the same numbers: whoever changes one here changes
// which worlds there are, and needs a decision.
export const LIMITS = {
  size: { least: 58, most: 98, ashore: 0.93 }, // km2, and the share of the land that hangs together
  lands: { least: 26, most: 42 },
  heights: { lowest: 10 }, // of dry ground above the sea, in steps of 2 cm
  slopes: { flat: 0.4, steep: 0.12 }, // the least share of the one and the greatest of the other
  towns: {},
  roads: { gates: FIRST },
  kinds: {},
  levels: { leap: 9 }, // levels between two lands that a road joins
  water: { climb: 0.001 },
  dryRoads: { above: 0.8 }, // metres over the water
  // metres within two, metres in 100 from one bend to the next, and how far into a river a road may reach
  footing: { rise: 0.7, climb: 18, wet: 0.5 },
  realms: { count: REALMS, lands: 2 },
};
export const LEAP = LIMITS.levels.leap;

const rules = {
  size(c) {
    let dry = 0;
    for (let i = 0; i < ALL; i++) if (!c.sea[i]) dry++;
    const km2 = (dry * CELL * CELL) / 1e6,
      main = c.lands.reduce((sum, l) => sum + l.km2, 0);
    const { least, most, ashore } = LIMITS.size;
    if (km2 < least || km2 > most) return 'the land measures ' + floor(km2) + ' km2';
    return main < km2 * ashore ? 'too much of the land lies off its shore' : null;
  },
  lands({ lands: { length } }) {
    return length < LIMITS.lands.least || length > LIMITS.lands.most ? length + ' lands' : null;
  },
  heights(c) {
    for (let i = 0; i < ALL; i++)
      if (!c.sea[i] && c.high[i] < LIMITS.heights.lowest && outside(...middle(i)) >= 40) return 'dry ground below the sea';
    return null;
  },
  slopes(c) {
    let flat = 0,
      steep = 0,
      all = 0;
    for (let i = N; i < ALL - N; i += 3) {
      if (c.sea[i]) continue;
      const a = (c.high[i + 1] - c.high[i - 1]) / (100 * CELL),
        b = (c.high[i + N] - c.high[i - N]) / (100 * CELL),
        s = sqrt(a * a + b * b);
      all++;
      if (s < 0.176) flat++;
      if (s > 0.839) steep++;
    }
    if (flat < all * LIMITS.slopes.flat) return 'too little level ground';
    return steep > all * LIMITS.slopes.steep ? 'too much steep ground' : null;
  },
  towns: (c) => (c.lands.some((l) => l.cell < 0) ? 'a land without a place for its town' : null),
  roads(c) {
    const group = c.lands.map((_, i) => i),
      root = (i) => (group[i] === i ? i : root(group[i])),
      gates = new Set();
    for (const { a, b } of c.ways) {
      if (a < 0) gates.add(b);
      else group[root(a)] = root(b);
    }
    if (gates.size < LIMITS.roads.gates) return 'a gate without a road';
    // The first land has no road over the Long Shoulder, so the heart itself joins it to the others.
    return new Set(c.lands.map((l) => root(l.id === 0 ? 0 : l.id))).size > 1
      && c.lands.some((l) => ![0, 1, 2, 3].some((g) => root(g) === root(l.id)))
      ? 'a land that no road reaches'
      : null;
  },
  kinds: (c) => (c.lands.some((l) => l.touch.some(([t]) => c.lands[t].kind === l.kind))
    ? 'neighbours of one kind' : null),
  levels: (c) =>
    c.ways.some(({ a, b }) => a >= 0 && abs(c.lands[a].low - c.lands[b].low) > LEAP)
      ? 'a road from an easy land into a far harder one' : null,
  water(c) {
    const p = c.rivers.parts;
    for (let o = 0; o < p.length; o += PIECE) {
      if (p[o + 6] > p[o + 2] + LIMITS.water.climb) return 'a river that runs uphill';
      if (outside(p[o], p[o + 1]) <= p[o + 3]) return 'a river under the heart';
    }
    return null;
  },
  dryRoads(c) {
    const p = c.roads.parts;
    for (let o = 0; o < p.length; o += PIECE) {
      if (p[o + 2] < SEA + LIMITS.dryRoads.above) return 'a road under the sea';
      if (nearest(c.rivers, p[o], p[o + 1]) && near.gap < 0 && p[o + 2] < near.level + LIMITS.dryRoads.above)
        return 'a road under a river';
    }
    return null;
  },
  // Walks every road. Where the land is led over into the heart, a road follows its old hills, and those are
  // not known here: there it only has to keep its feet dry.
  footing(c) {
    const p = c.roads.parts,
      { rise, climb, wet } = LIMITS.footing;
    let next = 0;
    for (let o = 0; o < p.length; o += PIECE) {
      const dx = p[o + 4] - p[o],
        dz = p[o + 5] - p[o + 1],
        long = sqrt(dx * dx + dz * dz),
        up = abs(p[o + 6] - p[o + 2]),
        b = c.roads.bridges[next], // they stand in the order of the roads
        bridge = b && abs(p[o] + dx / 2 - b.x) + abs(p[o + 1] + dz / 2 - b.z) < 0.1;
      if (bridge) next++;
      const unknown = outside(p[o], p[o + 1]) < REACH || outside(p[o + 4], p[o + 5]) < REACH;
      if (!unknown && up > 0.6 && up * 100 > long * climb) return 'a road too steep for a cart';
      if (bridge) continue;
      let last = heightAt(c, p[o], p[o + 1]);
      for (let d = min(2, long); long > 2; d = min(d + 2, long)) {
        const x = p[o] + (dx * d) / long,
          z = p[o + 1] + (dz * d) / long,
          h = unknown ? last : heightAt(c, x, z);
        if (nearest(c.rivers, x, z) && near.gap < -wet) return 'a road through a river';
        if (abs(h - last) > rise) return 'a step in the road';
        if (d === long) break;
        last = h;
      }
    }
    return null;
  },
  realms(c) {
    if (c.realms.length !== LIMITS.realms.count || c.lands.some((l) => l.realm < 0)) return 'a land without a lord';
    return min(...c.realms.map((r) => r.lands.length)) < LIMITS.realms.lands ? 'a kingdom of one land' : null;
  },
};
export const RULES = Object.keys(rules);
export function judge(c, by = RULES) {
  for (const name of by) {
    const fault = rules[name](c);
    if (fault) return name + ': ' + fault;
  }
  return null;
}
