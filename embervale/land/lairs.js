// Where people with bad intentions have settled: in every land an outpost near the way in, a camp farther on and
// a stronghold at the far end, and besides them the haunts of its two rare beasts. A place lies near a road, so
// that its smoke is seen, but not on it; on level ground, away from the village, the water and whatever else is
// to be found there. Who lives in it is dealt in life/camps.js, what stands there in stage/camps.js.
import { SALT } from './salts.js';
import { SEA, outside } from './stamp.js';
import { ALL, N, CELL, middle, cellAt } from './grid.js';
import { survey, landAt } from './tile.js';
import { lakeGap, near, nearest, squareAt } from './rivers.js';
import { floor, sqrt, abs, min, max, hash, saltOf, dirs } from './numbers.js';

// slot in 'g:<land>:<slot>', radius, metres from the road, wished depth in its land (0 to 7), and how much the
// ground may rise and fall over it.
const PLACES = [
  { slot: 11, kind: 'outpost', r: 14, near: 42, far: 105, deep: 1.5, rough: 2.4 },
  { slot: 12, kind: 'camp', r: 19, near: 58, far: 150, deep: 3.5, rough: 3.2 },
  { slot: 13, kind: 'stronghold', r: 26, near: 74, far: 210, deep: 6, rough: 4.4 },
  { slot: 21, kind: 'haunt', r: 12, near: 90, far: 420, deep: 3, rough: 3.4 },
  { slot: 22, kind: 'haunt', r: 12, near: 90, far: 420, deep: 6, rough: 3.4 },
];
const APART = 230, // metres between two of them
  VILLAGE = 210; // and to the edge of the village

// `taken` are the places of small scenes, as { x, z }. Answers { id, land, slot, kind, x, z, y, r, dx, dz, from,
// path, number }: dx, dz is the way in, which looks to the road, `from` the spot where the path leaves it, and
// `path` its pieces, as those of a road.
export function lairs(c, taken = []) {
  const { height } = survey(c),
    salt = saltOf(c.root, SALT.slot) + 40,
    out = [],
    marks = c.lands.map(() => []),
    cells = c.lands.map(() => []),
    p = c.roads.parts;
  // The roads of each land, a point every few metres.
  for (let o = 0; o < p.length; o += 8) {
    const i = cellAt(p[o], p[o + 1]);
    marks[c.own[i]]?.push(p[o], p[o + 1]);
  }
  const lies = (i) => c.high[i] / 50;
  for (let i = N + 1; i < ALL - N - 1; i++) {
    if (c.sea[i] || c.sea[i - 1] || c.sea[i + 1] || c.sea[i - N] || c.sea[i + N]) continue;
    // A first look on the coarse map: nothing on a hillside.
    if (max(abs(lies(i + 1) - lies(i - 1)), abs(lies(i + N) - lies(i - N))) > 0.42 * CELL * 2) continue;
    if (c.own[i - 2] === c.own[i] && c.own[i + 2] === c.own[i]) cells[c.own[i]]?.push(i);
  }
  const wet = (x, z, r) => {
    if (nearest(c.rivers, x, z) && near.gap < r) return true;
    const k = squareAt(x, z);
    for (let q = c.lakeBins.first[k]; q < c.lakeBins.first[k + 1]; q++)
      if (lakeGap(c.lakes[c.lakeBins.list[q]], x, z) < r) return true;
    return height(x, z) < SEA + 2;
  };
  const clear = (list, x, z, r) => {
    for (const s of list) {
      const d = r + (s.r ?? 9);
      if ((s.x - x) * (s.x - x) + (s.z - z) * (s.z - z) < d * d) return false;
    }
    return true;
  };
  // The difference between the highest and the lowest of seventeen places on it.
  const rough = (x, z, r) => {
    let low = height(x, z),
      high = low;
    for (let k = 0; k < 32; k += 4)
      for (const d of [r, r * 0.55]) {
        const y = height(x + dirs[k] * d, z + dirs[k + 1] * d);
        low = min(low, y);
        high = max(high, y);
      }
    return high - low;
  };
  // Every spot of a land that lies right beside a road or not too far from one: the number of its cell, the
  // place, the nearest point of a road and how far that is.
  const spots = (land) => {
    const road = marks[land.id],
      list = [];
    for (const i of cells[land.id]) {
      const h = hash(i, 1, salt),
        [mx, mz] = middle(i),
        x = mx + ((h & 255) / 255 - 0.5) * 24,
        z = mz + (((h >>> 8) & 255) / 255 - 0.5) * 24;
      if (outside(x, z) < 110) continue;
      let least = 1e18,
        at = 0;
      for (let o = 0; o < road.length; o += 2) {
        const a = road[o] - x,
          b = road[o + 1] - z,
          d = a * a + b * b;
        if (d < least) {
          least = d;
          at = o;
        }
      }
      const d = sqrt(least);
      if (d > 40 && d < 860) list.push([i, x, z, road[at], road[at + 1], d]);
    }
    return list;
  };
  for (const land of c.lands) {
    const own = [],
      list = marks[land.id].length ? spots(land) : [],
      flat = new Map();
    for (const want of PLACES) {
      // The wished depth counts most, then a spot not too far from the road, then chance.
      const tries = [];
      for (const s of list)
        if (s[5] >= want.near && s[5] <= want.far * 2)
          tries.push([3 - abs(c.depth[s[0]] - want.deep) * 0.55 - (s[5] - want.near) / (want.far - want.near)
            + (hash(s[0], want.slot, salt) >>> 16) / 54613, s]);
      tries.sort((a, b) => b[0] - a[0] || a[1][0] - b[1][0]);
      // Broken land has little level ground. Who finds none asks for less.
      const lair = settle(want, land, own, tries, flat, 1) ?? settle(want, land, own, tries, flat, 1.5)
        ?? settle(want, land, own, tries, flat, 2.2);
      if (!lair) continue;
      own.push(lair);
      out.push(lair);
    }
  }
  return out;

  function settle({ kind, slot, r, far, rough: most }, land, own, tries, flat, ease) {
    let left = 90;
    for (const [, [i, x, z, a, b, d]] of tries) {
      if (d > far * ease || !clear(own, x, z, (APART - 14) / ease) || !clear(c.pads, x, z, VILLAGE / sqrt(ease))
        || !clear(c.feet, x, z, r + 40 / ease) || !clear(taken, x, z, r + 6)) continue;
      if (left-- < 0) break;
      const key = i * 64 + r;
      if (!flat.has(key))
        flat.set(key, landAt(c, x, z).id !== land.id || wet(x, z, r + 5) ? 1e9 : rough(x, z, r));
      if (flat.get(key) > most * ease) continue;
      // Nobody has worn a way to the haunt of a beast, and to a place in the cliffs one has to find one's own.
      const way = kind === 'haunt' ? [] : path(a, b, x, z, d, r, hash(i, slot, salt + 1));
      if (!way && ease < 2) continue;
      let dx = (a - x) / d,
        dz = (b - z) / d;
      if (way?.length) {
        const [u, w] = way[way.length - 1],
          e = sqrt((u - x) * (u - x) + (w - z) * (w - z));
        dx = (u - x) / e;
        dz = (w - z) / e;
      }
      return { id: 'g:' + land.id + ':' + slot, land: land.id, slot, kind, x, z, y: height(x, z), r, dx, dz,
        from: [a, b], path: way ?? [], number: hash(i, slot, salt + 2) };
    }
    return null;
  }

  // The pieces of a trodden way from the road to the edge of a place, in one bow, or null where it would get
  // wet or climb a cliff.
  function path(a, b, x, z, d, r, h) {
    const bow = (((h >>> 12) & 15) / 15 - 0.5) * 0.4,
      n = floor(d / 7) + 2,
      way = [];
    let last = null;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * (1 - (r * 0.9) / d),
        w = 4 * t * (1 - t) * bow,
        qx = a + (x - a) * t - (z - b) * w,
        qz = b + (z - b) * t + (x - a) * w,
        y = height(qx, qz);
      if (i && wet(qx, qz, 1.4)) return null;
      if (last) {
        const e = sqrt((qx - last[0]) * (qx - last[0]) + (qz - last[1]) * (qz - last[1]));
        if (abs(y - last[2]) / e > 0.5) return null;
        way.push([last[0], last[1], last[2], 0.7, qx, qz, y, 0.7]);
      }
      last = [qx, qz, y];
    }
    return way;
  }
}
