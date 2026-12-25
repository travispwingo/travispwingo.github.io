// What people have built outside the village of a land: a farm where its fields end, a mill or a watch, and
// often a hamlet further on. All of them lie beside a road, on ground that nobody has levelled, and well away
// from outlaws, giants and whatever else is to be found there.
//
//   hamlets(c, land)   those of one land, always the same: plans like those of land/settlement.js, small ones
//                      without an inn, a board or a shrine. `id` is 'g:<land>:<slot>' with slot 1 to 3,
//                      `sort` is farm, mill, watch or hamlet, `name` what the neighbours call it, and
//                      `fields` how far from it people plough (0: nobody does). Broken land may have none
import { CALLINGS, HOUSES, NAMES } from '../tables/people.js';
import { bulk } from '../tables/rooms.js';
import { ROOM, VILLAGES } from '../tables/villages.js';
import { KINDS } from './kinds.js';
import { PEOPLES } from './names.js';
import { Site, hands, out, solidsOf, span, yawOf } from './plot.js';
import { SALT } from './salts.js';
import { settlement } from './settlement.js';
import { stops } from './stops.js';
import { outside } from './stamp.js';
import { landAt, survey, waterAt } from './tile.js';
import { bodyOf } from './villagers.js';
import { abs, chance, dirs, floor, hash, max, min, saltOf, sqrt } from './numbers.js';

const REACH = 21, // metres from the middle of such a place within which everything stands
  APART = 175; // metres between two of them
// How many metres it is to the village: the least, the best and the most.
const FARTHEST = 1500;
const SORTS = {
  farm: { near: 130, best: 280, far: 700, green: 4.6, homes: 2, fields: REACH + 62 },
  mill: { near: 170, best: 400, far: 1000, green: 4.4, homes: 1, fields: REACH + 40 },
  watch: { near: 230, best: 600, far: 1300, green: 4.4, homes: 1, fields: 0 },
  hamlet: { near: 300, best: 650, far: 1500, green: 5, homes: 4, fields: REACH + 34 },
};

const known = new WeakMap();
const keep = (c) => known.get(c) ?? known.set(c, { find: null, lists: new Map() }).get(c);
export function hamlets(c, land) {
  const one = keep(c);
  if (!one.lists.has(land)) one.lists.set(land, (one.find ??= finder(c))(c.lands[land]));
  return one.lists.get(land);
}
// Whoever has the list of a land from the worker already hands it over, and nobody works it out again: that takes
// ten milliseconds, just when somebody crosses the border.
export const told = (c, land, list) => keep(c).lists.set(land, list);
export function hamletsNear(c, x, z, r) {
  const round = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]],
    lands = new Set(round.map(([a, b]) => landAt(c, x + a, z + b).id));
  return [...lands].flatMap((land) => hamlets(c, land)).filter((p) => span(p.x, p.z, x, z) < p.r + r);
}

function finder(c) {
  const salt = saltOf(c.root, SALT.village + 3),
    { height } = survey(c),
    { list: scenes, camps } = stops(c),
    p = c.roads.parts;
  // Metres to the nearest thing that lies there already.
  const gap = (list, x, z, own) => {
    let best = 1e9;
    for (const s of list) best = min(best, span(x, z, s.x, s.z) - (s.r ?? own));
    return best;
  };
  // Between the highest and the lowest of thirteen places on it, or anything above `most`.
  const rough = (x, z, most) => {
    let low = height(x, z),
      high = low;
    for (const r of [17, 8]) for (let k = 0; k < 32 && high - low <= most; k += r > 8 ? 4 : 8) {
      const y = height(x + dirs[k] * r, z + dirs[k + 1] * r);
      [low, high] = [min(low, y), max(high, y)];
    }
    return high - low;
  };
  // Far enough from the border, so that the neighbours may build as well.
  const own = (l, x, z) => [[0, 0], [32, 0], [-32, 0], [0, 32], [0, -32]].every(([a, b]) =>
    landAt(c, x + a, z + b).id === l.id);
  // A mark every ten metres of road around the village of a land.
  const marksOf = ({ x: px, z: pz }) => {
    const marks = [];
    for (let o = 0; o < p.length; o += 8) {
      const [ax, az, , , bx, bz] = p.subarray(o, o + 8);
      if (span(ax, az, px, pz) > FARTHEST) continue;
      const long = span(ax, az, bx, bz),
        n = max(1, floor(long / 10));
      for (let k = 0; k < n; k++) {
        const x = ax + ((bx - ax) * k) / n,
          z = az + ((bz - az) * k) / n;
        if (outside(x, z) > 120) marks.push([x, z, (bx - ax) / long, (bz - az) / long, max(p[o + 3],
          p[o + 7])]);
      }
    }
    return marks;
  };
  return (l) => {
    const look = VILLAGES[KINDS[l.kind].key],
      pad = c.pads[l.id],
      marks = marksOf(pad),
      // What lies elsewhere is of no concern.
      nearby = (list) => list.filter((s) => span(s.x, s.z, pad.x, pad.z) < FARTHEST + 200),
      [here, bad, giants] = [scenes, camps, c.feet].map(nearby),
      plans = [];
    look.outside.forEach((sort, k) => {
      if (l.id && k > 1 && chance(l.id, 9, salt) > 0.65) return;
      const want = SORTS[sort],
        tries = [];
      marks.forEach(([x, z, dx, dz, wide], n) => {
        const far = span(x, z, pad.x, pad.z);
        if (far < want.near || far > want.far) return;
        for (const side of [-1, 1]) {
          const d = wide + want.green + 1.6;
          tries.push([-abs(far - want.best) / want.best + 0.9 * chance(hash(n, side + 1, salt), k, salt), x
            - dz * side * d, z + dx * side * d]);
        }
      });
      tries.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
      const free = tries.filter(([, x, z]) => gap(plans, x, z) > APART - REACH && gap(here, x, z, 5) > REACH
        && gap(bad, x, z) > REACH + 60 && gap(giants, x, z) > REACH + 50);
      // Level ground first, and where there is none, ground that asks for higher footings.
      for (const steep of [1.7, 2.6, 3.6, 5]) {
        let left = 60;
        for (const [, x, z] of free) {
          if (left-- < 0) break;
          if (rough(x, z, steep) > steep || !own(l, x, z) || waterAt(c, x, z, REACH)) continue;
          const plan = layOut(c, l, k + 1, sort, { x, z });
          if (plan) return void plans.push(plan);
        }
      }
    });
    return plans;
  };
}

function layOut(c, l, slot, sort, spot) {
  const site = new Site(c, l, spot, REACH, slot),
    { dice } = site,
    kind = KINDS[l.kind].key,
    look = VILLAGES[kind],
    realm = c.realms[l.realm],
    people = PEOPLES[realm ? realm.people : 0],
    { green, homes: many, fields } = SORTS[sort],
    road = site.onRoad(spot.x, spot.z),
    a = span(spot.x, spot.z, road.x, road.z),
    middle = { ...spot, s: (spot.x - road.x) / a, c: (spot.z - road.z) / a, r: green },
    y = site.height(spot.x, spot.z);
  const plan = {
    id: `g:${l.id}:${slot}`, land: l.id, sort, name: '', kind, style: look.style, people: people.key,
    realm: realm ? { id: realm.id, name: realm.name, seat: false } : null,
    x: spot.x, z: spot.z, y, yaw: yawOf(-middle.s, -middle.c),
    r: REACH, fields: look.barren ? 0 : fields,
    square: { x: spot.x, z: spot.z, r: green, floor: look.floor },
    houses: [], towers: [], inn: null, folk: [], board: null, post: null, shrine: null, cellar: null,
    things: [], gardens: [], trees: [], lamps: [], paths: site.paths, solids: null,
  };
  site.take(middle, [[0, 0, green]], 'square');
  const { around, beside, thing, set, house, by, homes: standing, gardens, lamp, trees } =
      hands(site, plan, middle, look),
    inside = [],
    // Turned from the way back to the road, `far` metres from the middle.
    within = (s, n, far, face = 1) => {
      const x = middle.s * n + middle.c * s,
        z = middle.c * n - middle.s * s;
      return { x: spot.x + x * far, z: spot.z + z * far, s: x * face, c: z * face };
    },
    lay = (name, p, detail) => {
      inside.push([p, bulk[name] ?? ROOM[name], name]);
      return thing(name, p, detail);
    };
  // What it lives from stands on the green.
  const front = { x: spot.x, z: spot.z, s: -middle.s, c: -middle.c };
  if (sort === 'mill') lay('mill', front);
  else if (sort === 'watch') {
    const p = within(0, 1, 1.2);
    inside.push([p, ROOM.tower]);
    plan.towers.push([p.x, p.z, 0.95, y, 1]);
    lay('fire', within(-0.8, -0.6, 3.6));
  } else if (sort === 'hamlet') {
    lay('well', front);
    lay('bench', within(0.7, 0.7, 3.7, -1));
  } else {
    lay('trough', within(0.5, -0.8, 2.6));
    lay('rick', within(-0.6, 0.8, 1.6));
  }

  const behind = (s, n) => -(s * middle.s + n * middle.c);
  for (let k = 0; k < many + (many > 2 && dice(51) < 0.5 ? 1 : 0); k++)
    house('home', [...around(6.2, behind, 60 + k * 4), ...around(9.5, (s, n) => behind(s, n) - 0.4, 62 + k
      * 4), ...beside(6.3, () => 0.2, 63 + k * 4)], { gap: 0.8 });
  // Without a roof it is no place to live.
  if (plan.houses.length < min(many, 2)) return null;
  const homes = standing();
  gardens(homes, sort === 'hamlet' ? 2 : 1);
  if (sort === 'farm') set('wagon', [...around(2, () => 0, 70), ...beside(2.8, () => 0, 71, 5)], { gap: 0.3 },
    'hay');
  for (const h of homes) {
    set('woodpile', by(h, [[4.9, -0.8, 1], [-4.9, -0.8, 3], [1.6, -4.6, 2]]), { gap: -0.05, verge: 0.3 });
    if (sort === 'farm') set('hay', by(h, [[4.9, 1.8], [-4.9, 1.8], [4.9, 3.4]]), { gap: 0 });
    else if (sort === 'watch') set('rack', by(h, [[2.9, 4.4], [-2.9, 4.4], [5.2, 2]]), { gap: 0 });
    else if (sort === 'mill') set('crates', by(h, [[3.4, 5.3], [-3.4, 5.3], [5.4, 1]]), { gap: 0.05 });
    else if (dice(130, h.n) < 0.4)
      set('washing', by(h, [[0, -6], [6.4, 1, 1], [-6.4, 1, 1]]), { gap: 0.2, room: [[0, 0, 2.2]] });
  }
  for (let k = 0; k < 2; k++) lamp(beside(0.9, (d, x, z) =>
    (plan.lamps.every(([m, n]) => span(m, n, x, z) > 12) ? 0 : -9) - abs(d - 9) * 0.3, 140 + k, 5)
    .filter((q) => q.score > -4));

  plan.folk = residents();
  const name = plan.folk[0].name.split(' ')[1];
  plan.name = sort === 'farm' ? name + ' Farm' : sort === 'mill' ? name + '’s Mill'
    : sort === 'watch' ? ['North', 'Old', 'High', 'Long'][floor(dice(80) * 4)] + ' Watch'
      : ['Little', 'Nether', 'Over', 'Far'][floor(dice(80) * 4)] + ' ' + l.hub;
  trees(sort === 'watch' ? 2 : 5, 10, REACH);
  plan.solids = solidsOf(plan, site, inside);
  return plan;

  // One family has a farm or a mill. Nobody is called like somebody of the village.
  function residents() {
    const folk = [],
      // Very rarely a land has no room for a village at all.
      taken = new Set((settlement(c, l.id)?.folk ?? []).flatMap((f) => f.name.split(' '))),
      deal = (list, k) => list.filter((n) => !taken.has(n))
        .sort((m, n) => hash(l.id * 4 + slot, list.indexOf(m), site.salt + k)
          - hash(l.id * 4 + slot, list.indexOf(n), site.salt + k)),
      women = deal(NAMES[people.key].women, 1),
      men = deal(NAMES[people.key].men, 2).filter((n) => !women.includes(n)),
      families = deal(HOUSES[people.key], 3);
    const live = (role, places, woman = dice(1, folk.length) < 0.5) => {
      for (const q of places)
        if (site.stand(q.x, q.z, 0.45) && site.road(q.x, q.z) > 0.5
          && inside.every(([t, circles]) => circles.every(([u, v, r]) => {
            const [x, z] = out(t, u, v);
            return span(x, z, q.x, q.z) > r + 0.5;
          }))) {
          const n = folk.length,
            family = families[sort === 'farm' || sort === 'mill' ? 0 : n];
          site.take(q, [[0, 0, 0.45]], 'folk');
          folk.push({ id: `p:${plan.id}:${n}`, role, name: (woman ? women : men)[n] + ' ' + family, woman,
            x: q.x, z: q.z, yaw: yawOf(q.s, q.c), race: bodyOf(people.key, dice(2, n)),
            house: homes[n % homes.length].n, rest: { x: q.x, z: q.z, yaw: yawOf(q.s, q.c), sit: false } });
          return;
        }
    };
    const onGreen = [within(0.8, -0.6, 3.2, 1), within(-0.8, -0.6, 3.2, 1), within(1, 0, 3.6, 1),
        within(-1, 0, 3.6, 1)],
      atDoor = (h) => by(h, [[1.5, 5.3], [-1.5, 5.3], [2.6, 4.9], [-2.6, 4.9]]),
      callings = CALLINGS.filter(({ lands }) => !lands.length || lands.includes(kind))
        .sort((m, n) => dice(10, CALLINGS.indexOf(m)) - dice(10, CALLINGS.indexOf(n)));
    if (sort === 'mill') live('Miller', onGreen);
    if (sort === 'farm') live('Farmer', onGreen);
    if (sort === 'watch') live('Warden', onGreen);
    homes.forEach((h, k) => {
      const calling = callings[k % callings.length],
        her = dice(1, folk.length) < 0.5;
      live(sort === 'farm' ? 'Farmer' : sort === 'watch' ? 'Pathfinder' : her ? calling.woman : calling.man,
        [...atDoor(h), ...onGreen], her);
    });
    return folk;
  }
}
