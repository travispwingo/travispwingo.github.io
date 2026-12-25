// Where a story can take place: spots in and around the village of a land on which a hero can stand and to which he
// can walk. Everything is asked of the one door to the land (world.js), so the page and the checks see the same.
//
// Every road leads out of the village and is walked by the judge of the land, so a place is only taken when the
// straight way to it from a road is free: no water, nothing steeper than a hero climbs.
import { GATES, landNumber, middle } from '../world.js';
import { dice, mixWords } from './words.js';

const { hypot, sin, cos, atan2, round, min, PI } = Math;
export const home = (land) => `g:${landNumber(land) < 0 ? land : landNumber(land)}:0`;
export const village = (world, land) => world.village?.(landNumber(land) < 0 ? land : landNumber(land)) ?? null;

const LONGEST = 760, // metres of road from the village to the last place
  SOONEST = 70, // and to the first
  STEEP = 0.62,
  ASIDE = [15, 30, 52, 82], // metres from the road
  STRIDES = [1009, 1013, 1019, 1021]; // primes, so that going round the list meets every spot
const dry = (world, x, z, gap = 1.8) => !world.water(x, z, gap);
const level = (world, x, z) => world.slope(x, z) < STEEP;
const good = (world, x, z) => world.inside(x, z) && dry(world, x, z) && level(world, x, z);
// Room for a group of things: the ground lies well all round it.
function roomy(world, x, z, r = 7) {
  if (!good(world, x, z)) return false;
  for (let k = 0; k < 6; k++)
    if (!good(world, x + sin((k * PI) / 3) * r, z + cos((k * PI) / 3) * r)) return false;
  return true;
}
// A farm, a mill or a hamlet stands here (land/hamlets.js), and nobody's hut or lost bag lies in its yard.
const farmed = (world, x, z, r) => world.farms?.(x, z, r).length > 0;
// Can one walk straight from here to there?
export function walks(world, a, b) {
  const far = hypot(b.x - a.x, b.z - a.z),
    n = Math.ceil(far / 2.5);
  for (let k = 1; k <= n; k++) {
    const x = a.x + ((b.x - a.x) * k) / n,
      z = a.z + ((b.z - a.z) * k) / n;
    if (!dry(world, x, z, 0.6) || world.slope(x, z) > 0.8) return false;
  }
  return true;
}
const WINDS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const wind = (from, to) => WINDS[(round(atan2(to.x - from.x, from.z - to.z) / (PI / 4)) + 8) % 8];

const lands = new WeakMap();
// What is known about the surroundings of a village: its roads, a point every thirty metres, and all spots beside
// them, looked at only when somebody asks for them.
function around(world, land) {
  if (!lands.has(world)) lands.set(world, new Map());
  const kept = lands.get(world),
    n = landNumber(land);
  if (kept.has(n)) return kept.get(n);
  const place = village(world, land),
    c = world.made,
    id = 'g:' + n,
    roads = [],
    spots = [];
  for (const w of c.ways) {
    if (w.a !== n && w.b !== n) continue;
    const to = w.a === n ? w.b : w.a,
      cells = w.a === n ? w.cells : [...w.cells].reverse(),
      road = { to, points: [] };
    let far = 0,
      last = null;
    for (const cell of cells) {
      const [x, z] = middle(cell),
        r = world.road(x, z);
      if (!r) continue;
      if (last) far += hypot(r.x - last.x, r.z - last.z);
      last = { x: r.x, z: r.z, dx: r.dx, dz: r.dz, wide: r.wide, far, to };
      if (world.landAt(r.x, r.z) !== id || far > LONGEST) break;
      road.points.push(last);
    }
    // The first cell of a way may be the far end of it.
    if (road.points.length && hypot(road.points[0].x - place.x, road.points[0].z - place.z) < 200) roads.push(road);
  }
  for (const { points } of roads)
    for (const p of points) {
      if (p.far < SOONEST) continue;
      for (const side of [1, -1])
        for (const off of ASIDE)
          spots.push({ x: p.x - p.dz * side * off, z: p.z + p.dx * side * off, road: p, off, land: n, kind: null });
    }
  const known = { id, n, world, place, roads, spots, scenes: null, views: null };
  kept.set(n, known);
  return known;
}
// What kind of place a spot is, or 'none' when nobody should be sent there.
function kindOf(L, s) {
  if (s.kind) return s.kind;
  const { world, place, id } = L,
    { x, z } = s;
  s.kind = 'none';
  if (hypot(x - place.x, z - place.z) < place.r + 18 || world.landAt(x, z) !== id) return s.kind;
  const way = world.road(x, z);
  if (way && way.gap < 6) return s.kind;
  if (world.lairs?.some((q) => hypot(q.x - x, q.z - z) < q.r + 40)) return s.kind;
  if (world.giants?.some((q) => q && hypot(q.x - x, q.z - z) < q.r + 14)) return s.kind;
  L.scenes ??= (world.stops?.list ?? []).filter((q) => q.land === L.n);
  if (L.scenes.some((q) => hypot(q.x - x, q.z - z) < 17)) return s.kind;
  if (!roomy(world, x, z) || !walks(world, s.road, s) || farmed(world, x, z, 10)) return s.kind;
  const wet = world.water(x, z, 24),
    { wood } = world.nature(x, z);
  return (s.kind = wet ? 'shore' : wood > 0.36 ? 'wood' : 'meadow');
}
// The road by which a hero reaches this village first: the one whose other end lies nearest to the old gate.
function homeward({ world, roads }) {
  const [gate] = GATES,
    from = ({ to }) => {
      const c = to < 0 ? gate : world.card('g:' + to);
      return hypot(c.x - gate.x, c.z - gate.z);
    };
  return [...roads].sort((a, b) => from(a) - from(b))[0]?.to;
}
// Whoever comes along the road sees what stands here: no wood and no rise of the ground between.
function shown(world, s) {
  if (s.off > ASIDE[1]) return false;
  const { x, z } = s.road,
    from = world.land(x, z) + 1.7,
    rise = world.land(s.x, s.z) + 1.2 - from;
  return [0.35, 0.65, 0.95].every((t) => {
    const a = x + (s.x - x) * t,
      b = z + (s.z - z) * t;
    return world.nature(a, b).wood < 0.34 && (t > 0.9 || world.land(a, b) < from + rise * t);
  });
}
const NOUN = {
  tawnyreach: 'the tall grass', frost: 'the snow', ash: 'the cinders', painted: 'the red sand', larkmoor: 'the heather',
  violet: 'the glades', mistfen: 'the reeds', gullmark: 'the sea grass', cloudsteps: 'the high grass',
  wolfpine: 'the clearings', blossom: 'the terraces',
};
// How people of the place would say where it is, as it stands after a verb.
function phrase(L, s, kind) {
  const { world, place } = L,
    dir = wind(place, s),
    road = roadName(world, s.road.to);
  if (kind === 'shore') {
    const name = waterName(world, s.x, s.z);
    return name ? `on the bank of ${name}` : `by the water ${dir} of ${place.name}`;
  }
  if (s.off <= ASIDE[0]) return `beside ${road}`;
  if (kind === 'wood') return `in the wood ${dir} of ${place.name}`;
  const noun = NOUN[world.card(L.id).kind];
  return noun ? `in ${noun} ${dir} of ${place.name}` : `in the meadow ${dir} of ${place.name}`;
}
// A road is called after the place it leads to.
export function roadName(world, to) {
  if (to < 0) return to === -1 ? 'the road to Bellwick' : 'the road to the old gate';
  return 'the ' + world.card('g:' + to).town + ' road';
}
// The river or the lake at a place, by its name on the map: 'the Oriel', 'Bell Mere'.
function waterName(world, x, z) {
  const { courses = [], lakes = [] } = world.made;
  for (const l of lakes) if (hypot(l.x - x, l.z - z) < Math.max(l.a ?? 0, l.b ?? 0) + 30) return l.name;
  for (const { name, cells } of courses)
    for (const cell of cells) {
      const [a, b] = middle(cell);
      if (hypot(a - x, b - z) < 45) return name.replace(/^The /, 'the ');
    }
  return '';
}

// Is anything of the village standing here?
function free(plan, x, z, room = 0.9) {
  const { solids, folk } = plan;
  if (solids)
    for (let k = 0; k < solids.length; k += 5)
      if (hypot(solids[k] - x, solids[k + 1] - z) < solids[k + 2] + room) return false;
  return folk.every((f) => hypot(f.x - x, f.z - z) > room + 0.7);
}
// The free spot nearest to a wish, inside a village.
function within(world, plan, x, z, room = 0.9) {
  for (let k = 0; k < 90; k++) {
    const a = k * 2.4,
      r = 0.75 * Math.sqrt(k),
      at = { x: x + sin(a) * r, z: z + cos(a) * r };
    if (free(plan, at.x, at.z, room) && good(world, at.x, at.z)) return at;
  }
  return null;
}
const before = (p, far) => ({ x: p.x + sin(p.yaw) * far, z: p.z + cos(p.yaw) * far });

/* Candle Tor */

const hills = new WeakMap(); // world -> its places by name (ON_HILL), or null when the first land has no such hill
// The hill of the first chapter (story/fires.js): high, alone, and one that a hero can walk up from a road round the
// first village. A generator, because half the land has to be looked at.
export function* seekHill(world) {
  if (hills.has(world)) return;
  // The land is looked at in a wide net. Where none of its knots lies on a hill that will do, the net is laid again a
  // few steps further on.
  for (const [east, south] of [[0, 0], [12, -12], [-12, 12], [12, 12], [-12, -12]]) {
    yield* seekFrom(world, east, south);
    if (hills.get(world)) return;
  }
}
function* seekFrom(world, east, south) {
  const { place, id, n } = around(world, 'g:0'),
    tops = [];
  yield;
  for (let r = 180; r <= 900; r += 36) {
    for (let k = 0; k < 40; k++) {
      const x = place.x + east + sin((k * PI) / 20) * r,
        z = place.z + south + cos((k * PI) / 20) * r;
      if (k % 5 === 4) yield;
      if (world.landAt(x, z) !== id) continue;
      const y = world.land(x, z);
      if (y < 14 || !good(world, x, z)) continue;
      let ring = 0;
      for (let a = 0; a < 8; a++) ring += world.land(x + sin((a * PI) / 4) * 160, z + cos((a * PI) / 4) * 160) / 8;
      tops.push({ x, z, y, worth: 2.5 * y - 1.5 * ring - 0.02 * r });
    }
  }
  const busy = (p) => world.landAt(p.x, p.z) !== id || world.lairs?.some((q) => hypot(q.x - p.x, q.z - p.z) < q.r + 60) ||
    world.giants?.some((q) => q && hypot(q.x - p.x, q.z - p.z) < q.r + 40) ||
    world.stops?.list?.some((q) => q.land === n && hypot(q.x - p.x, q.z - p.z) < 24) || farmed(world, p.x, p.z, 8);
  hills.set(world, null);
  // Of the highest, the one that rises furthest above the road at which its path begins, in a part of the land
  // that is safe enough for the first chapter. Where no path goes up from the nearest road, one begins further off.
  tops.sort((a, b) => b.worth - a.worth);
  for (const wide of [0, 210, 420]) {
    const climbs = [];
    for (const peak of tops.slice(0, 160)) {
      for (let k = 0; k < (wide ? 6 : 1); k++) {
        const [x, z] = world.nearestRoad(peak.x + wide * sin((k * PI) / 3), peak.z + wide * cos((k * PI) / 3)),
          off = hypot(peak.x - x, peak.z - z),
          up = peak.y - world.land(x, z);
        if (off > 90 && off < 420 + wide / 2 && up > 12)
          climbs.push({ peak, x, z, worth: peak.worth * 0.4 + 2 * min(up, 70) - 9 * world.level(peak.x, peak.z) +
            (shines(world, peak) ? 60 : 0) });
      }
      if (climbs.length % 4 === 3) yield;
    }
    for (const { peak, x, z } of climbs.sort((a, b) => b.worth - a.worth)) {
      yield;
      const hill = yield* climb(world, peak, { x, z }, busy);
      if (hill) return void hills.set(world, hill);
    }
  }
}
// Whether its fire can be seen from the wall of Bellwick: no hill stands in between.
function shines(world, peak) {
  const { x, z } = GATES[0],
    from = world.land(x, z) + 6,
    far = hypot(peak.x - x, peak.z - z);
  for (let k = 0.02; k < 0.98; k += 9 / far)
    if (world.land(x + (peak.x - x) * k, z + (peak.z - z) * k) > from + (peak.y + 8 - from) * k) return false;
  return true;
}
// The path from a road to a peak, and what stands beside it and on top: null where something is in the way.
function* climb(world, peak, start, busy) {
  const { x, z } = start;
  let top = null;
  // The very highest point may be a crag. A few steps beside it there is room for a tower.
  for (let k = 0; k < 17 && !top; k++) {
    const far = k ? (k < 9 ? 8 : 16) : 0,
      at = { x: peak.x + sin((k * PI) / 4) * far, z: peak.z + cos((k * PI) / 4) * far };
    at.y = world.land(at.x, at.z);
    if (at.y > peak.y - 5 && roomy(world, at.x, at.z, 6) && !busy(at) && walks(world, start, at)) top = at;
  }
  if (!top) return null;
  const off = hypot(top.x - x, top.z - z),
    along = (far) => ({ x: x + ((top.x - x) * far) / off, z: z + ((top.z - z) * far) / off }),
    by = (p, yaw, a, b) => ({ x: p.x + a * cos(yaw) + b * sin(yaw), z: p.z + b * cos(yaw) - a * sin(yaw), yaw });
  // The hut stands beside the path and looks at it, or it would be in the way.
  let yard = null,
    hut = null;
  for (let far = 17; !hut && far < off * 0.45; far += 6) {
    yard = along(far);
    const up = atan2(top.x - x, top.z - z);
    hut = [1, -1].map((s) => ({ ...by(yard, up, 6.4 * s, 0), yaw: up - (s * PI) / 2 }))
      .find((h) => roomy(world, yard.x, yard.z, 5) && roomy(world, h.x, h.z, 4) && !busy(h) && !busy(yard));
  }
  if (!hut) return null;
  yield;
  const slope = along(hypot(yard.x - x, yard.z - z) * 0.4 + off * 0.6);
  if (busy(slope) || near(world, slope, 7, 11.5).length < 7) return null;
  // The tower looks towards Bellwick.
  const yaw = atan2(-top.x, -top.z);
  // `from` is where one walks up to it from.
  const above = (a, b) => ({ ...by(top, yaw, a, b), from: top }),
    below = (a, b) => ({ ...by(hut, hut.yaw, a, b), from: yard });
  return {
    tor: { ...top, yaw, from: start }, door: above(0.3, 3.6), rest: above(-4.7, 1.6), watch: above(3, 4.8),
    foot: { ...hut, from: yard }, porch: below(1.2, 3.9), basket: below(-3.4, 4.3), slope: { ...slope, from: start },
    yard: { ...yard, from: start, clear: { ...hut, r: 4.4 } },
  };
}
// `now` answers null as long as nobody has looked for it. Whoever comes back in the middle of the chapter needs it at
// once.
export function hillOf(world, now = false) {
  if (!now) for (const seek = seekHill(world); !seek.next().done;);
  return hills.get(world) ?? null;
}
const TOP = 'the top of Candle Tor',
  HUT = 'the hut at the foot of Candle Tor',
  ON_HILL = { tor: [TOP, 9], door: [TOP, 4], rest: [TOP, 4], watch: [TOP, 4], slope: ['the path up Candle Tor', 14],
    foot: [HUT, 5], yard: [HUT, 9], porch: [HUT, 4], basket: [HUT, 4] };

// One place for a tale: { x, z, r, at, dir, kind, road }, where `at` is what people call it. `wish` says what it
// has to be, `far` how many metres of road away, `to` whose road it is, `of` the number of a house, `words` make it
// this tale's own. Null when the land has none.
export function placeFor(world, land, { in: wish, far = [80, LONGEST], to, of }, ...words) {
  const L = around(world, land),
    { place } = L,
    say = (p, at, r = 5, kind = wish) => ({ x: p.x, z: p.z, r, at, dir: wind(place, p), kind, land: L.id });
  const spot = (p, at, ahead = 1.6, beside = p && before(p, ahead)) => {
    const free = p && within(world, place, beside.x, beside.z);
    return free && say(free, at);
  };
  switch (wish) {
    case 'cellar': return spot(place.cellar, `the cellar in ${place.name}`);
    case 'board': return spot(place.board, `the board in ${place.name}`);
    case 'shrine': return spot(place.shrine, `the shrine in ${place.name}`, 2.4);
    case 'post': return spot(place.post, `the flight post in ${place.name}`, 3);
    case 'inn': return spot(place.inn && { ...place.inn, yaw: place.inn.yaw }, `the inn in ${place.name}`,
      (place.inn?.d ?? 8) / 2 + 3);
    case 'tor': case 'door': case 'watch': case 'slope': case 'yard': case 'porch': case 'basket': {
      const p = hillOf(world)?.[wish];
      return p ? { ...say(p, ...ON_HILL[wish]), clear: p.clear, from: p.from } : null;
    }
    case 'square': {
      const a = dice(...words) * 2 * PI;
      const p = within(world, place, place.square.x + sin(a) * 8, place.square.z + cos(a) * 8);
      return p && say(p, `${place.name} square`);
    }
    case 'house': {
      const homes = place.houses.filter((h) => h[3] === 'home'),
        h = place.houses[of] ?? (homes.length && homes[mixWords(...words) % homes.length]);
      return h ? spot({ x: h[0], z: h[1], yaw: h[2] },
        `the house in the ${wind(place.square, { x: h[0], z: h[1] })} of ${place.name}`, 5) : null;
    }
    // The last gardens: outside the houses, but where the peace of the village still holds.
    case 'edge': {
      const a = dice(...words) * 2 * PI;
      for (let k = 0; k < 60; k++) {
        const turn = a + k * 2.4,
          r = place.r * 0.72 + 6 + (k % 12),
          at = { x: place.x + sin(turn) * r, z: place.z + cos(turn) * r };
        if (free(place, at.x, at.z, 4.5) && good(world, at.x, at.z) && !(world.road(at.x, at.z)?.gap < 3)
          && walks(world, { x: place.square.x, z: place.square.z }, at))
          return say(at, `the last houses ${wind(place, at)} of the square`, 6);
      }
      return null;
    }
    // A place with a wide view beside a road.
    case 'view': {
      L.views ??= (world.card(L.id).views ?? []).filter(([x, z]) => {
        const [a, b] = world.nearestRoad(x, z);
        return hypot(x - place.x, z - place.z) < 1300 && good(world, x, z) && walks(world, { x: a, z: b }, { x, z });
      });
      if (!L.views.length) return null;
      const [x, z] = L.views[mixWords(...words) % L.views.length];
      return say({ x, z }, `the lookout ${wind(place, { x, z })} of ${place.name}`, 9);
    }
    // Before the eyes of whoever comes from Bellwick for the first time, or at least of somebody.
    case 'open': {
      const first = homeward(L);
      for (const [kind, road] of [['shown', first], ['road', first], ['shown'], ['road']]) {
        const p = placeFor(world, land, { in: kind, far, to: road }, ...words);
        if (p) return p;
      }
      return null;
    }
    // Where bad company has settled nearest to the village.
    case 'camp': {
      const q = (world.lairs ?? []).filter((s) => s.land === L.n && s.kind === 'outpost')[0];
      return q ? { ...say(q, `the camp ${wind(place, q)} of ${place.name}`, q.r), lair: q.id } : null;
    }
    default: break;
  }
  // Out in the country: the first spot that suits, in an order of its own.
  const { spots } = L,
    step = STRIDES[mixWords(...words, 'step') % STRIDES.length],
    start = mixWords(...words, 'start');
  for (let k = 0; k < spots.length; k++) {
    const s = spots[(start + k * step) % spots.length];
    if (s.road.far < far[0] || s.road.far > far[1] || (to !== undefined && s.road.to !== to)) continue;
    if (wish === 'road' && s.off !== ASIDE[0]) continue;
    if (wish !== 'road' && wish !== 'shown' && s.off === ASIDE[0]) continue;
    const kind = kindOf(L, s);
    if (kind === 'none' || (wish === 'shown' && !shown(world, s))) continue;
    if (wish === kind || wish === 'field' || wish === 'road' || wish === 'shown') return { ...say(s, phrase(L, s, kind), 14, kind),
      road: s.road };
  }
  return null;
}
// One of the two nearest villages that one can walk to, { id, metres }, or null. `t` from 0 to 1 says which.
export function neighbour(world, land, t) {
  const near = world.near(land).filter(([id, metres]) => metres < 3600 && village(world, id)?.folk.length).slice(0, 2);
  if (!near.length) return null;
  const [id, metres] = near[Math.floor(t * near.length)];
  return { id, metres };
}
// `count` places about `apart` metres from each other around a spot, where one can stand. What belongs on a square stays
// on the square, closer together where stalls and benches leave little room.
export function near(world, at, count, apart, land) {
  const out = [],
    plan = land && village(world, land),
    inside = plan && hypot(at.x - plan.x, at.z - plan.z) < plan.r + 20,
    yard = inside && plan.square,
    from = (x, z) => (yard ? hypot(x - yard.x, z - yard.z) : 0),
    edge = yard && from(at.x, at.z) < yard.r ? yard.r - 0.6 : 0;
  for (const [gap, wide] of edge ? [[1, edge], [0.6, edge], [1, Infinity]] : [[1, Infinity]])
    for (let k = 0; out.length < count && k < 140; k++) {
      const a = k * 2.4 + (at.turn ?? 0),
        r = apart * gap * Math.sqrt(k + 0.35),
        x = at.x + sin(a) * r,
        z = at.z + cos(a) * r;
      if (from(x, z) > wide || !good(world, x, z) || (world.road(x, z)?.gap ?? 9) < 1.4) continue;
      if (inside && !free(plan, x, z)) continue;
      if (out.some((p) => hypot(p.x - x, p.z - z) <= apart * gap * 0.8)) continue;
      if (at.clear && hypot(at.clear.x - x, at.clear.z - z) < at.clear.r) continue;
      if (inside || walks(world, at, { x, z })) out.push({ x, z, yaw: atan2(at.x - x, at.z - z) });
    }
  return out;
}
export const apart = (a, b) => hypot(a.x - b.x, a.z - b.z);
