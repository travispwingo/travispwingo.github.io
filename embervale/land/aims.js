// Something worth a walk in every piece of open land: one place for each hundred and fifty metres, on the
// best rise there is and where it can be seen from the nearest road. The places beside the ways themselves
// are those of stops.js, and these keep clear of them. A piece is worked out when somebody comes near it and
// asks no other piece.
import { climbsOf } from './climbs.js';
import { hamletsNear } from './hamlets.js';
import { abs, dirs, floor, hash, max, min, saltOf, sqrt } from './numbers.js';
import { lakeGap, near, nearest, squareAt } from './rivers.js';
import { SALT } from './salts.js';
import { SEA, outside } from './stamp.js';
import { stops } from './stops.js';
import { landAt, natureAt, survey } from './tile.js';

export const PIECE = 150;
const TRIES = 16,
  FAR = 260; // metres from which a road still counts as near

const known = new WeakMap();
// The place of the piece (i, j), or null where there is no room: { id, kind: 'rise', x, z, y, dx, dz, slope,
// land, number }, dx, dz the way it faces, as those of stops.js.
export function aimOf(c, i, j) {
  if (!known.has(c)) known.set(c, { find: finder(c), pieces: new Map() });
  const { find, pieces } = known.get(c),
    key = i * 4096 + j;
  if (!pieces.has(key)) pieces.set(key, find(i, j));
  return pieces.get(key);
}
export function aimsIn(c, left, top, right, bottom) {
  const out = [];
  for (let j = floor(top / PIECE); j * PIECE < bottom; j++)
    for (let i = floor(left / PIECE); i * PIECE < right; i++) {
      const a = aimOf(c, i, j);
      if (a && a.x >= left && a.x < right && a.z >= top && a.z < bottom) out.push(a);
    }
  return out;
}

function finder(c) {
  const { height } = survey(c),
    salt = saltOf(c.root, SALT.stop) + 7,
    { spots, camps, paths } = stops(c),
    p = c.roads.parts,
    ways = new Map(), // the pieces of the roads by the square of land in which they begin
    nature = {};
  const within = (list, x, z, more) => {
    for (const s of list) {
      const d = s.r + more;
      if ((s.x - x) * (s.x - x) + (s.z - z) * (s.z - z) < d * d) return true;
    }
    return false;
  };
  const besideStop = (x, z) => {
    for (let j = floor(z / 60) - 1; j <= floor(z / 60) + 1; j++)
      for (let i = floor(x / 60) - 1; i <= floor(x / 60) + 1; i++)
        for (const s of spots.get(i * 4096 + j) ?? [])
          if ((s.x - x) * (s.x - x) + (s.z - z) * (s.z - z) < 58 * 58) return true;
    return false;
  };
  const wet = (x, z, y) => {
    if (y < SEA + 1.6 || (nearest(c.rivers, x, z) && near.gap < 11)) return true;
    const k = squareAt(x, z);
    for (let q = c.lakeBins.first[k]; q < c.lakeBins.first[k + 1]; q++)
      if (lakeGap(c.lakes[c.lakeBins.list[q]], x, z) < 11) return true;
    return false;
  };
  const onWay = (x, z) => (nearest(c.roads, x, z) && near.gap < 13) || (nearest(paths, x, z) && near.gap < 11)
    || (nearest(climbsOf(c), x, z) && near.gap < 12);
  for (let o = 0; o < p.length; o += 8) {
    const key = floor(p[o] / PIECE) * 4096 + floor(p[o + 1] / PIECE);
    if (!ways.has(key)) ways.set(key, []);
    ways.get(key).push(o);
  }
  // All pieces of road round the square (i, j), and the nearest spot of them, { x, z, d }, or null.
  function around(i, j) {
    const out = [];
    for (let a = i - 2; a <= i + 2; a++) for (let b = j - 2; b <= j + 2; b++) out.push(...(ways.get(a
      * 4096 + b) ?? []));
    return out;
  }
  function road(list, x, z) {
    let best = FAR * FAR,
      at = null;
    for (const o of list) {
      const ex = p[o + 4] - p[o],
        ez = p[o + 5] - p[o + 1],
        t = min(1, max(0, ((x - p[o]) * ex + (z - p[o + 1]) * ez) / (ex * ex + ez * ez + 1e-9))),
        dx = p[o] + ex * t - x,
        dz = p[o + 1] + ez * t - z,
        d = dx * dx + dz * dz;
      if (d < best) [best, at] = [d, [x + dx, z + dz]];
    }
    return at && { x: at[0], z: at[1], d: sqrt(best) };
  }
  // Whether somebody on the road sees what stands there: no hill between his eye and three metres of it.
  function seen(way, x, z, y) {
    const eye = height(way.x, way.z) + 2.4;
    for (let s = 14; s < way.d - 10; s += 14)
      if (height(way.x + ((x - way.x) * s) / way.d, way.z + ((z - way.z) * s) / way.d) > eye
        + ((y + 3 - eye) * s) / way.d)
        return false;
    return true;
  }
  return (i, j) => {
    const beside = around(i, j);
    let best = -1,
      found = null;
    for (let n = 0; n < TRIES; n++) {
      const h = hash(i * 16 + n, j, salt),
        x = (i + 0.1 + (0.8 * (h & 65535)) / 65536) * PIECE,
        z = (j + 0.1 + (0.8 * (h >>> 16)) / 65536) * PIECE;
      if (outside(x, z) < 30 || abs(x) > 5900 || abs(z) > 6100 || onWay(x, z) || besideStop(x, z)) continue;
      if (within(c.feet, x, z, 34) || within(camps, x, z, 24) || c.pads.some((t) => (t.x - x) * (t.x - x)
        + (t.z - z) * (t.z - z) < 100 * 100)) continue;
      const y = height(x, z);
      if (wet(x, z, y)) continue;
      const [e, w, s, m] = [height(x + 5, z), height(x - 5, z), height(x, z + 5), height(x, z - 5)],
        slope = max(sqrt((e - w) * (e - w) + (s - m) * (s - m)) / 10, max(abs(e + w - 2 * y),
          abs(s + m - 2 * y)) / 5);
      if (slope > 0.24) continue;
      let round = 0;
      for (let k = 0; k < 32; k += 4) round += height(x + dirs[k] * 26, z + dirs[k + 1] * 26) / 8;
      const { wood } = natureAt(c, x, z, slope, y, nature),
        way = road(beside, x, z);
      // Height above its own surroundings counts most, then open ground, and that somebody on the road can
      // see it.
      let worth = 1.3 * min(3.2, max(-2, y - round)) - 1.6 * wood - 3 * slope + ((h >>> 9) & 255) / 255 + 2;
      if (way) worth += 1.2 * (1 - way.d / FAR) + (worth + 1.5 > best && seen(way, x, z, y) ? 1.5 : 0);
      if (worth <= best) continue;
      best = worth;
      found = { x, z, y, slope, way, h };
    }
    if (!found || hamletsNear(c, found.x, found.z, 30).length) return null;
    const { x, z, y, slope, way, h } = found;
    let [dx, dz] = way ? [way.x - x, way.z - z] : [dirs[(h & 15) * 2], dirs[(h & 15) * 2 + 1]];
    const d = sqrt(dx * dx + dz * dz) + 1e-9;
    return { id: `a:${i}:${j}`, kind: 'rise', x, z, y, dx: dx / d, dz: dz / d, slope, wide: 0, wild: true,
      land: landAt(c, x, z).id, number: hash(i, j, salt + 1), from: way && way.d < 90 ? [way.x,
        way.z] : null };
  };
}
