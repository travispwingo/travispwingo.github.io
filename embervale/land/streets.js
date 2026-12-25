// The streets of villages and hamlets, for whoever paints the ground.
//
//   streetsIn(c, x, z, size)   those in a square whose north-western corner is (x, z), { gap, paved }, or null.
//                              `gap(x, z)`: metres from a place to the nearest path or yard, less than nothing
//                              on it and 40 where there is none; `paved(x, z)`: how much of a place lies under
//                              flagstones, 0 to 1
import { hamletsNear } from './hamlets.js';
import { settlement } from './settlement.js';
import { sqrt, clamp, max, min, smooth } from './numbers.js';

const ROOM = 15, // from the edge of a village to the last of its paths, and some more
  WIDEST = 300; // metres of a square in which the yard of a farm is still to be seen

export function streetsIn(c, x, z, size) {
  const plans = [],
    // Metres from the square to the edge of a place.
    off = (p, r) => {
      const a = max(0, max(x - p.x, p.x - x - size)),
        b = max(0, max(z - p.z, p.z - z - size));
      return sqrt(a * a + b * b) - r;
    };
  c.pads.forEach((pad, id) => off(pad, 47 + ROOM) < 0 && plans.push(settlement(c, id)));
  if (size <= WIDEST) plans.push(...hamletsNear(c, x + size / 2, z + size / 2, size * 0.71 + ROOM));
  if (!plans.length) return null;
  const fromMiddle = ({ square: q }, a, b) => sqrt((a - q.x) * (a - q.x) + (b - q.z) * (b - q.z));
  return {
    gap(a, b) {
      let best = 40;
      for (const plan of plans) {
        best = min(best, fromMiddle(plan, a, b) - plan.square.r - (plan.square.apron ?? 0));
        for (const [ax, az, , half, bx, bz] of plan.paths) {
          const ex = bx - ax,
            ez = bz - az,
            t = clamp(((a - ax) * ex + (b - az) * ez) / (ex * ex + ez * ez + 1e-9), 0, 1),
            dx = a - ax - ex * t,
            dz = b - az - ez * t;
          best = min(best, sqrt(dx * dx + dz * dz) - half);
        }
      }
      return best;
    },
    paved(a, b) {
      let most = 0;
      for (const plan of plans) if (plan.square.floor === 'stone')
        most = max(most, 1 - smooth(plan.square.r + (plan.square.apron ?? 0) - 1, plan.square.r
          + (plan.square.apron ?? 0) + 1.6, fromMiddle(plan, a, b)));
      return most;
    },
  };
}
