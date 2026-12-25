// The signs at the gates of the heart: each names the land that begins there and how strong one has to be for it.
// They are signposts like those of forks.js, and stand a few steps outside, beside the road.
import { GATES } from './stamp.js';
import { KINDS } from './kinds.js';
import { SPAN } from './levels.js';
import { near, nearest } from './rivers.js';
import { yawOf } from './plot.js';
import { survey, waterAt } from './tile.js';
import { abs, max, sqrt } from './numbers.js';

const known = new WeakMap();
export function welcomes(c, land) {
  if (!known.has(c)) known.set(c, GATES.map((g) => post(c, g)).filter(Boolean));
  return known.get(c).filter((s) => s.land === land);
}
function post(c, { id, x, z, way: [dx, dz], land }) {
  const { height } = survey(c),
    here = c.lands[land];
  let best = null;
  // Past the lamps and stones of the gate, on the side where the ground lies flat.
  for (let out = 19; out < 34; out += 1)
    for (let aside = -8; aside <= 8; aside += 0.5) {
      const X = x + dx * out - dz * aside,
        Z = z + dz * out + dx * aside,
        gap = nearest(c.roads, X, Z) ? near.gap : 9;
      if (gap < 0.9 || gap > 2.6 || waterAt(c, X, Z, 1.5)) continue;
      const y = height(X, Z),
        lean = max(abs(height(X + 0.8, Z) - y), abs(height(X, Z + 0.8) - y)),
        score = -lean * 3 - (out - 19) * 0.08 - abs(gap - 1.4) * 0.3;
      if (lean < 0.6 && (!best || score > best.score))
        best = { score, x: X, z: Z, y, side: aside < 0 ? -1 : 1, yaw: yawOf(dz * aside, -dx * aside) };
    }
  if (!best) return null;
  const { score, side, ...at } = best,
    { town: [tx, tz] } = here,
    // The board with the name is turned half across, for those who come out of the gate.
    [ax, az] = [0.62 * dx - 0.78 * side * dz, 0.62 * dz + 0.78 * side * dx];
  return { id: 'gate ' + id, ...at, r: 2, land, kind: KINDS[here.kind].key, town: null, from: [x, z],
    home: { dx: -dx, dz: -dz, metres: sqrt(at.x * at.x + at.z * at.z) * 1.12 },
    arms: [{ dx: ax, dz: az, land, name: here.name, low: here.low, risk: 0,
      metres: sqrt((at.x - tx) * (at.x - tx) + (at.z - tz) * (at.z - tz)) * 1.12,
      below: `Levels ${here.low} to ${here.low + SPAN}` }] };
}
