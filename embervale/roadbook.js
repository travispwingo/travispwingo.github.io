// The way over kilometres, for whoever is led and for whoever runs: which roads he takes, where he is on
// them, and what still lies ahead. wayfinding.js finds it, guide.js says where it leads. Mixed into Realm.
import { byway } from './byways.js';
import { dist } from './realm.js';
import { wayfinder } from './wayfinding.js';

const { abs, hypot, max, min, ceil } = Math;
// Metres that the sign goes before him where the way winds round a ravine.
const PACES = [16, 12, 9, 7, 5, 3.6, 2.4, 1.2];
const NEAR = 110, // metres from the goal within which one simply goes there
  THERE = 30, // the same for somebody who is on a road already: he stays on it, for a slope may lie between
  STRAY = 34, // metres beside the road after which another way is looked for
  PATIENCE = 1.4; // seconds between two searches
const finders = new WeakMap();
export function finderOf(made) {
  if (!finders.has(made)) finders.set(made, wayfinder(made));
  return finders.get(made);
}
// How far it is, in words: 340 m, 1.2 km, 14 km.
export function farther(metres) {
  if (metres < 1000) return ceil(metres) + ' m';
  const km = metres / 1000;
  return (km < 9.95 ? km.toFixed(1) : Math.round(km)) + ' km';
}
const spot = ([x, z]) => ({ x, z });
const inHeart = ({ x, z }) => x >= -90 && x <= 450 && z >= -270 && z <= 90;

export const roadbook = {
  // The road from the hero to a place, kept up to date while he walks: { points, along, long, i, off }. `i`
  // is the piece he is on and `long` what is left. Null where he can simply go there: near by, and within the
  // six regions, whose small footpaths footpaths.js knows better.
  roadTo(goal, name = 'lead') {
    const { p, world } = this;
    if (!goal || !world?.open || this.dungeon || this.flight) return null;
    if (inHeart(p) && inHeart(goal)) return null;
    const far = dist(p, goal),
      roads = (this.roads ??= {}),
      same = (r) => r && hypot(r.goal.x - goal.x, r.goal.z - goal.z) <= 24;
    // A way for feet round a ravine is kept to its end, or until he goes elsewhere. Who walks and gets no
    // farther is wedged between two rocks: another way, from where he stands.
    const path = name === 'lead' && same(roads.lead) && roads.lead.ahead ? roads.lead : null;
    if (path && path.made === world.made && path.long > 3) {
      this.along(path);
      if (!this.moving || !path.from || dist(path.from, p) > 1) path.from = { x: p.x, z: p.z, at: this.time };
      if (path.off < 7 && this.time - path.from.at < 1.5) return path;
      if (!path.lost) this.scouted = null;
      path.lost = true;
      const next = this.detour(goal);
      return this.scout ? path : (roads.lead = next);
    }
    if (path) roads.lead = null;
    if (far < THERE) {
      const round = name === 'lead' && this.detour(goal);
      if (round) return (roads.lead = round);
      // From here he goes on alone, also when a wall sends him back a few steps.
      for (const key in roads) if (same(roads[key])) roads[key] = null;
      return null;
    }
    // Somebody else may go the same way already.
    let road = [roads[name], ...Object.values(roads)].find(same) ?? null;
    if (road && road.made !== world.made) road = null;
    if (road) this.along(road);
    if (far < NEAR && !(road?.long > THERE && road.off < STRAY)) {
      road = name === 'lead' ? this.detour(goal) : null;
      if (road) roads[name] = road;
      return road;
    }
    if (!road || (road.off > STRAY && this.time - road.at > PATIENCE)) road = this.search(goal);
    roads[name] = road;
    return road;
  },
  // Near by the pointer leads straight on, unless a ravine or a crag lies between: then the way goes round
  // it. Asked once for a goal, and again when he has come somewhere else or has walked about for a while. The
  // answer takes some moments, one look in each, so that no picture waits for it.
  detour(goal) {
    const { p, scouted, time } = this;
    if (scouted && dist(scouted, p) < 12 && hypot(scouted.goal.x - goal.x, scouted.goal.z - goal.z) < 8 &&
      !(this.moving && !this.scout && time - scouted.at > 5)) {
      if (!this.scout || scouted.looked === time) return null;
      scouted.looked = time;
      const { done, value } = this.scout.next();
      if (done) this.scout = null;
      return value ?? null;
    }
    const at = { x: p.x, z: p.z };
    this.scouted = { ...at, at: time, goal: { x: goal.x, z: goal.z } };
    this.scout = this.sheer(goal) ? this.ways(at, goal) : null;
    return null;
  },
  *ways(from, goal) {
    const foot = yield* this.onFoot(from, goal);
    if (foot) return this.laid(foot, goal, PACES[0]);
    // Too far round for that: along the road, and on foot to it and from it.
    const { points } = finderOf(this.world.made).find(from, goal);
    yield;
    const to = points.length > 2 && (yield* this.onFoot(from, spot(points[1]))),
      last = to && (yield* this.onFoot(spot(points.at(-2)), goal)),
      road = last && this.laid([...to, ...points.slice(2, -2), ...last], goal, PACES[0]);
    return road && road.long < 900 ? road : null;
  },
  // A way for feet from one place to another near by, round whatever nobody climbs, or null. byways.js sees
  // some thirty metres far, and so he looks again from wherever that has brought him.
  *onFoot(from, goal) {
    const { world, solids, height } = this,
      points = [[from.x, from.z]];
    for (let p = from, look = 0; look < 6; look++) {
      if (dist(p, goal) < 2.5) return [...points, [goal.x, goal.z]];
      const way = byway({ p, world, solids, height, swimming: false }, goal);
      if (!way?.length) return null;
      p = way.at(-1);
      points.push(...way.map(({ x, z }) => [x, z]));
      yield;
    }
    return null;
  },
  search(goal) {
    return this.laid(finderOf(this.world.made).find(this.p, goal).points, goal);
  },
  // How far before him the sign goes on such a way: to the farthest place that he can walk to without a bend,
  // for whoever follows a sign cuts every corner.
  reachOf(road) {
    if (abs(road.done - (road.seen ?? -9)) > 0.6 || this.time - road.when > 0.5) {
      Object.assign(road, { seen: road.done, when: this.time });
      road.ahead = PACES.find((m) => this.even(this.p, this.ahead(road, m))) ?? PACES.at(-1);
    }
    return road.ahead;
  },
  even(from, to) {
    const { solids, height } = this,
      far = dist(from, to),
      n = ceil(far / 0.7);
    let y = height(from.x, from.z);
    for (let i = 1; i <= n; i++) {
      const x = from.x + ((to.x - from.x) * i) / n,
        z = from.z + ((to.z - from.z) * i) / n,
        next = height(x, z);
      if (next - y > 0.8 || y - next > 1.1) return false;
      y = next;
      const stops = (s) => s.y === undefined || (s.y < y + 1.9 && s.y + s.h > y + 0.4);
      if (solids.near(x, z).some((s) => hypot(s.x - x, s.z - z) < s.r + 0.35 && stops(s))) return false;
    }
    return true;
  },
  // `ahead` is how far before him the sign goes, where that is not the same as everywhere.
  laid(points, goal, ahead) {
    const along = new Float64Array(points.length);
    for (let i = 1; i < points.length; i++)
      along[i] = along[i - 1] + hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    const road = { made: this.world.made, ahead, goal: { x: goal.x, z: goal.z }, points, along, i: 0,
      long: along.at(-1),
      off: 0, at: this.time, x: this.p.x, z: this.p.z };
    this.along(road);
    return road;
  },
  // Where on it he is now. He may take a corner short, but is never sent back to a place he has passed.
  along(road) {
    const { p } = this,
      { points, along } = road;
    let best = Infinity;
    const from = road.i;
    // The piece after his own always counts: across country one alone can be longer than ninety metres.
    for (let i = from; i < points.length - 1 && (i <= from + 1 || along[i] - along[from] < 90); i++) {
      const [ax, az] = points[i],
        [bx, bz] = points[i + 1],
        l = (bx - ax) ** 2 + (bz - az) ** 2 || 1,
        t = max(0, min(1, ((p.x - ax) * (bx - ax) + (p.z - az) * (bz - az)) / l)),
        [x, z] = [ax + (bx - ax) * t, az + (bz - az) * t],
        d = hypot(p.x - x, p.z - z);
      if (d >= best - 0.01) continue;
      best = d;
      Object.assign(road, { i, x, z, off: d, done: along[i] + t * Math.sqrt(l) });
    }
    road.long = along.at(-1) - road.done + road.off;
    return road;
  },
  // A place on the road some metres ahead of where he is.
  ahead(road, metres) {
    const { points, along, done } = road,
      to = min(along.at(-1), done + metres);
    let i = road.i;
    while (i < points.length - 2 && along[i + 1] < to) i++;
    const t = max(0, min(1, (to - along[i]) / (along[i + 1] - along[i] || 1)));
    return { x: points[i][0] + (points[i + 1][0] - points[i][0]) * t,
      z: points[i][1] + (points[i + 1][1] - points[i][1]) * t };
  },
  // For travel.js: the next step of somebody who runs to a place far away, or null when he can go straight to
  // it.
  onward(goal) {
    if (!goal) return null;
    const road = this.roadTo(goal, 'run');
    if (!road) return null;
    // The first piece leads from where he stood across country to the road, and the last one from the road to his
    // goal, through whatever stands there. In a village he aims at its end, or he would run after a point in a house.
    // Whoever stands on that end goes on, and does not wait there for ever.
    const { points, i } = road,
      { p, world } = this,
      end = spot(points[i + 1]);
    if ((!i || i === points.length - 2) && dist(p, end) > 1.5 &&
      world.made.lands.some(({ town: [x, z] }) => hypot(p.x - x, p.z - z) < 84))
      return end;
    // Back onto the road first, then along it, with an eye on the next bend.
    return this.ahead(road, road.off > 5 ? 3 : 7);
  },
  // Something holds him where the road should be free. He steps aside and tries again, three times in one
  // journey.
  astray(dest) {
    const road = this.roads?.run;
    if (!road || (dest.astray = (dest.astray || 0) + 1) > 6) return false;
    const next = this.ahead(road, 10),
      way = Math.atan2(next.x - this.p.x, next.z - this.p.z) + (dest.astray % 2 ? 1.2 : -1.2);
    this.step(this.p, this.p.x + Math.sin(way) * 1.6, this.p.z + Math.cos(way) * 1.6);
    dest.stall = 0;
    return true;
  },
};
