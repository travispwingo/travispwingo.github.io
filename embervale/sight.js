// Who can see whom. Walls stop eyes, spells and arrows alike: the rooms of a dungeon, and outdoors whatever stands
// both tall and broad.
import { dungeonAt, sightline } from './dungeons.js';

const eye = 1.6; // metres above the ground, for looking and for being seen
// Houses, towers, tents and great rocks, and the pieces of a wall. Trunks, posts and stalls are in nobody's way.
export const opaque = (s) => !!s.wall || (s.h >= 3 && s.r >= 1.3);
export const sight = {
  sees(a, b) {
    if (dungeonAt(a.x)) return sightline(a, b);
    const long = Math.hypot(b.x - a.x, b.z - a.z);
    if (long < 0.5) return true;
    const dx = (b.x - a.x) / long,
      dz = (b.z - a.z) / long;
    for (let d = 1; d < long + 2; d += 2) {
      const at = Math.min(d, long);
      for (const s of this.solids.near(a.x + dx * at, a.z + dz * at))
        if (opaque(s) && this.hides(s, a, dx, dz, long, b)) return false;
    }
    return true;
  },
  // Does this circle stand in the line from `a` to `b`?
  hides(s, a, dx, dz, long, b) {
    const along = (s.x - a.x) * dx + (s.z - a.z) * dz,
      off = (s.x - a.x) * dz - (s.z - a.z) * dx,
      // One may look past the corner of a house, but not between two pieces of a wall.
      r = s.wall ? s.r : s.r - 0.2;
    if (Math.abs(off) >= r) return false;
    const half = Math.sqrt(r * r - off * off),
      from = Math.max(0, along - half),
      to = Math.min(long, along + half);
    if (from >= to) return false;
    // Creatures are not stopped by walls. Whoever is about to step out of one can be seen and struck.
    if ((along - half < 0 || along + half > long) && to - from < 2.2) return false;
    // From a hill the eye passes over a roof.
    const rise = this.height(a.x, a.z) + eye,
      fall = this.height(b.x, b.z) + eye,
      share = Math.min(1, Math.max(0, along / long));
    return rise + (fall - rise) * share < this.height(s.x, s.z) + s.h;
  },
};
