// Where friends stand. On the way they keep to the hero's shoulders, a little behind him, so that he and the way
// ahead stay in the picture. In a fight nobody stands inside a friend or between the hero and his enemy.
import { dist } from './realm.js';
import { onFloor } from './dungeons.js';

const { sin, cos, hypot, max, min } = Math;
// Places as [turn from straight behind, metres from the hero]. The first four are the open fan, one for each friend.
// The rest are for halls and corners where the fan finds no room: at his side, then behind him, and only at last so
// far back that they would stand before the lens.
const fan = [
  [0.75, 2.8], [-0.75, 2.8], [1.25, 4], [-1.25, 4],
  [1.7, 2.6], [-1.7, 2.6], [0.38, 4.6], [-0.38, 4.6], [2.4, 3], [-2.4, 3], [0, 3.2], [0.3, 6.3], [-0.3, 6.3], [0, 8],
];
const room = 1.5; // metres that two friends leave between them
export const escort = {
  // The way the party faces. It turns with the hero's steps and not with his head: while he looks round, nobody runs.
  get heading() {
    if (this.moving || this.headed === undefined) this.headed = this.playerYaw;
    return this.headed;
  },
  // Can somebody stand here, and walk straight to the hero?
  vacant(spot) {
    if (this.dungeon) return onFloor(spot.x, spot.z) && this.sees(this.p, spot);
    return !this.solids.near(spot.x, spot.z).some((s) => dist(s, spot) < s.r + 0.5) && this.sees(this.p, spot);
  },
  // The first free place in the ranks for the friend with this number. Those before him have chosen already.
  placeOf(e, i) {
    const { p, heading } = this;
    for (const [turn, far] of [fan[i], ...fan]) {
      const spot = { x: p.x - sin(heading + turn) * far, z: p.z - cos(heading + turn) * far };
      if (this.party.some((m, k) => k < i && m.place && dist(m.place, spot) < room)) continue;
      if (this.vacant(spot)) return (e.place = spot);
    }
    // No room anywhere, as on a narrow stair: one behind the other in the hero's footsteps.
    const { x, z } = this.trail[max(0, this.trail.length - 2 - i)] || p;
    return (e.place = { x, z });
  },
  fallIn(e) {
    Object.assign(e, this.placeOf(e, this.party.indexOf(e)));
    e.yaw = this.heading;
  },
  // To one's place in the ranks. Whoever has lost sight of the hero takes the way he took, round every corner.
  follow(e, place, dt) {
    const { p } = this,
      gap = dist(e, place);
    e.keeping = gap > (e.keeping ? 0.25 : this.moving ? 0.5 : 1);
    if (!e.keeping) {
      e.astray = 0;
      if (!this.moving) e.yaw = this.heading;
      return;
    }
    // Far behind and out of sight for some seconds: nobody is left alone in the dark.
    e.astray = dist(e, p) > 14 && !this.sees(e, p) ? (e.astray || 0) + dt : 0;
    if (e.astray > 4) return this.fallIn(e);
    const pace = min(18, max(p.riding ? 13 : 6.2, dist(e, p) * 0.9));
    this.walk(e, this.sees(e, place) ? place : this.scent(e, place), dt * pace);
  },
  // Whoever is too close to a friend, or stands in the hero's line to `foe`, takes a step aside.
  // The hero never moves.
  makeSpace(e, i, dt, foe) {
    const { p } = this;
    let x = 0,
      z = 0;
    const away = (dx, dz, want) => {
      const d = hypot(dx, dz);
      if (d >= want) return;
      // Two in the very same place part in different directions.
      const [a, b] = d > 0.02 ? [dx / d, dz / d] : [sin(i * 1.9), cos(i * 1.9)];
      x += a * (want - d);
      z += b * (want - d);
    };
    for (const u of [p, ...this.party, ...(this.petAlive ? [this.pet] : [])])
      if (u !== e && !u.down) away(e.x - u.x, e.z - u.z, room);
    if (foe) {
      const long = dist(p, foe) || 1,
        dx = (foe.x - p.x) / long,
        dz = (foe.z - p.z) / long,
        along = (e.x - p.x) * dx + (e.z - p.z) * dz;
      if (along > 0.5 && along < long) away(e.x - p.x - dx * along, e.z - p.z - dz * along, 1.2);
    }
    const push = hypot(x, z);
    if (push < 0.05) return;
    const step = min(push, dt * (push > 0.8 ? 5 : 3));
    this.step(e, e.x + (x / push) * step, e.z + (z / push) * step);
    e.moving = true;
  },
};
