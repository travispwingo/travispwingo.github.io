// The one door between made land and everything else: whoever draws, plays or tells stories asks here and
// never looks into land/ itself. It opens the same way on the page and in node.
//
//   const world = openWorld(seed, { heart });    knows the six hand-made regions, with their old edge
//   world.join(pack, { gen, stops });            and from now on the continent around them
//
// `pack` is what the worker of the page has made (land/pack.js), or a continent. Without one it is made here
// and now, which takes half a second and is meant for node. `stops`, if the worker sends it along, is the
// answer of stops() for this continent. A world knows no hero, no hall under the earth and no three.js.
// Metres everywhere, x east, z south.
//
// Every place belongs to a region of the heart, 0 to 5, or to a land, 'g:<number>'. Both are ids for card().
import { bakeNow } from './land/continent.js';
import { unpackContinent } from './land/pack.js';
import { finished, landAt, levelAt, natureAt, roadAt, setRim, snowline, stand as footholdOf, survey,
  waterAt } from './land/tile.js';
import { HEART, SEA, outside, rimOf } from './land/stamp.js';
import { KINDS } from './land/kinds.js';
import { SPAN } from './land/levels.js';
import { deckUnder, frozen } from './land/marks.js';
import { cell } from './land/cell.js';
import { lairs } from './land/lairs.js';
import { stops, told as stopsTold } from './land/stops.js';
import { hamlets, told as farmsTold } from './land/hamlets.js';
import { signs } from './land/forks.js';
import { welcomes } from './land/welcome.js';
import { keyAt, worn } from './land/runout.js';
import { wayLength } from './land/kingdoms.js';
import { N } from './land/grid.js';
import { indoors, settlement } from './land/settlement.js';

export { HEART, ORIGIN, SEA, GATES, outside, rimOf } from './land/stamp.js';
export { answer } from './land/answer.js';
export { packContinent } from './land/pack.js';
export { packLean, packTint } from './land/plants.js';
export { deckOf, deckUnder } from './land/marks.js';
export { KINDS } from './land/kinds.js';
export { N, CELL, SIZE, middle, cellAt } from './land/grid.js';
export { SPAN } from './land/levels.js';
export { SALT } from './land/salts.js';
export { lakeGap, near, nearest } from './land/rivers.js';
export { natureAt, survey } from './land/tile.js';
export { stops, told as stopsTold } from './land/stops.js';
export { aimsIn } from './land/aims.js';
export { lairs } from './land/lairs.js';
export { deckOf as floorOf } from './land/settlement.js';
export { hash, saltOf, chance, noise, layers, smooth, clamp, mix, Heap } from './land/numbers.js';

// The squares of 60 m in which everything comes and goes (FOUNDATION.md). The heart is 0 to 8, 0 to 5.
export const SQUARE = 60;
export const cellOf = (x, z) =>
  [Math.floor((x - HEART.left) / SQUARE), Math.floor((z - HEART.top) / SQUARE)];
export const cellKey = (cx, cz) => (cx + 32768) * 65536 + (cz + 32768);
export const cellCorner = (cx, cz) => [HEART.left + cx * SQUARE, HEART.top + cz * SQUARE];
export const inHeart = (cx, cz) => cx >= 0 && cx < 9 && cz >= 0 && cz < 6;
// 'g:12' for land 12, and the number again, also from 'g:12:0'. -1 for a region of the heart.
export const landId = (n) => 'g:' + n;
export const landNumber = (id) =>
  typeof id === 'string' && id.startsWith('g:') ? parseInt(id.slice(2), 10) : -1;

const STEP = 1.5, // between two corners of the ground, the same as those that are drawn
  WIDE = 41,
  KEPT = 160, // squares whose corners are remembered
  EDGE = 5900, // metres from the middle of the continent, where the open ocean turns everybody back
  SHORE = 95; // the sea off the south of the heart up to here belongs to nobody
// Lands with more wood than masons build bridges of timber.
const timber = new Set(['wolfpine', 'mistfen', 'oldwood', 'gullmark', 'frost', 'tawnyreach']);
const none = new Float32Array(0);
// A frozen bay is a floor like any other.
const ICE = { ground: 'ice' };

// `heart` is what the hand-made regions answer about themselves: { cards, places, land, height, slope, water,
// depth, road, footing, region, level, inside, nearestRoad }. realm.js hands it in.
export function openWorld(seed, { gen = 0, heart }) {
  const cards = new Map(),
    tiles = new Map(),
    villages = new Map(),
    posted = new Map(), // the signposts of a land, once somebody has asked or a worker has told
    neighbours = new Map(),
    grown = new Map(),
    floors = new Map(), // key of a square -> what lies over the ground there
    farmed = new Set(), // the lands whose farms, mills and hamlets are known here
    winters = new Map(), // key of a square -> whether its water may be frozen
    furnished = new Map(), // key of a square -> what stops a walker there
    furnishers = [],
    listeners = [];
  let c = null,
    raised = null,
    taught = false, // somebody tells what stands in each land (learn)
    fed = false, // the page brings trunks and stones, nobody works them out here
    marks = null, // what stands beside the roads, and where bad company has settled
    dens = null,
    near = null, // the square asked last
    nearX = 1e9,
    nearZ = 1e9;
  const out = (x, z) => c && outside(x, z) > 0;

  function join(from, { gen: made = gen, stops: given = null } = {}) {
    fed = from instanceof ArrayBuffer || ArrayBuffer.isView(from);
    c = fed ? unpackContinent(from) : (from ?? bakeNow(seed, made));
    marks = given;
    // Farms and signposts ask for it by themselves, and would work it out again.
    if (given) stopsTold(c, given);
    dens = null;
    for (const map of [cards, tiles, villages, neighbours, grown, floors, furnished, winters, farmed,
      posted])
      map.clear();
    taught = false;
    near = null;
    nearX = nearZ = 1e9;
    world.gen = made;
    world.made = c;
    world.open = true;
    setRim(c, rimOf(heart.land));
    raised = survey(c).height;
    world.lands = c.lands.map((l) => landId(l.id));
    world.giants = c.feet;
    bridge();
    for (const fn of listeners) fn(world);
  }

  /* The ground, read off the very corners between which it is drawn */

  function corner(t, i, j) {
    const k = j * WIDE + i;
    let h = t.high[k];
    if (h !== h) {
      const x = t.x + i * STEP,
        z = t.z + j * STEP;
      h = t.high[k] = outside(x, z) > 0 ? raised(x, z) : heart.land(x, z);
    }
    return h;
  }
  function tileOf(x, z) {
    const cx = Math.floor((x - HEART.left) / SQUARE),
      cz = Math.floor((z - HEART.top) / SQUARE);
    if (cx === nearX && cz === nearZ) return near;
    const key = cellKey(cx, cz);
    let t = tiles.get(key);
    if (!t) {
      // The older half goes. Its corners are worked out again when somebody comes back.
      if (tiles.size >= KEPT) for (const old of [...tiles.keys()].slice(0, KEPT / 2)) tiles.delete(old);
      const [left, top] = cellCorner(cx, cz);
      t = { x: left, z: top, high: new Float32Array(WIDE * WIDE).fill(NaN) };
      tiles.set(key, t);
    }
    nearX = cx;
    nearZ = cz;
    return (near = t);
  }
  function land(x, z) {
    if (!out(x, z)) return heart.land(x, z);
    const t = tileOf(x, z),
      u = (x - t.x) / STEP,
      v = (z - t.z) / STEP,
      i = Math.min(WIDE - 2, Math.floor(u)),
      j = Math.min(WIDE - 2, Math.floor(v)),
      a = u - i,
      b = v - j;
    return a + b < 1
      ? corner(t, i, j) * (1 - a - b) + corner(t, i + 1, j) * a + corner(t, i, j + 1) * b
      : corner(t, i + 1, j + 1) * (a + b - 1) + corner(t, i, j + 1) * (1 - a) + corner(t, i + 1, j) * (1 - b);
  }

  /* Bridges and floors over it, and what stands there */

  // A floor is { deck(x, z) -> metres or null, ground: what it sounds like under a boot }.
  function lay(floor, x, z, r) {
    const [i0, j0] = cellOf(x - r, z - r),
      [i1, j1] = cellOf(x + r, z + r);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        const key = cellKey(i, j);
        if (!floors.has(key)) floors.set(key, []);
        floors.get(key).push(floor);
      }
  }
  function bridge() {
    for (const [n, b] of c.roads.bridges.entries()) {
      const end = (t, y) => finished(c, b.x + b.c * b.long * t, b.z + b.s * b.long * t, y),
        card = { ...b, id: n, from: end(-0.5, b.from), to: end(0.5, b.to), bridge: true };
      card.deck = (x, z) => deckUnder(card, x, z);
      card.ground = timber.has(KINDS[c.lands[landAt(c, b.x, b.z).id].kind].key) ? 'wood' : 'stone';
      lay(card, b.x, b.z, b.long / 2 + b.wide + 1);
    }
  }
  // Whoever builds in the land says so with builder(): every fn(cx, cz) is asked once for each square before
  // anybody stands on it or walks into it. It lays its floors and answers what stops a walker, or nothing.
  function furnish(cx, cz) {
    const key = cellKey(cx, cz);
    if (!furnished.has(key)) {
      furnished.set(key, []);
      furnished.set(key, furnishers.flatMap((fn) => fn(cx, cz) ?? []));
    }
    return furnished.get(key);
  }
  // The highest floor over a place, or null. `foot` is where the hero stands, { x, z, y, under }, once the
  // rules have set it: a floor he is passing underneath does not count, and stairs ask him how high he is.
  // Whether still water of a square can lie as high as the snow, for hardly any does, and every step asks.
  function wintry(cx, cz) {
    const key = cellKey(cx, cz);
    if (winters.has(key)) return winters.get(key);
    const [x0, z0] = cellCorner(cx, cz);
    let cold = false;
    for (let k = 0; !cold && k < 16; k++) {
      const x = x0 + (k & 3) * 20,
        z = z0 + (k >> 2) * 20,
        w = waterAt(c, x, z, 24, land(x, z));
      if (!w || w.kind === 'river') continue;
      const { count, land: whose } = survey(c).open(x, z);
      for (let i = 0; i < count; i++)
        cold ||= w.level - SEA > snowline(KINDS[c.lands[whose[i]].kind].key) - 60;
    }
    if (winters.size > 4000) winters.clear();
    winters.set(key, cold);
    return cold;
  }
  function floorAt(x, z) {
    if (!out(x, z)) return null;
    const [cx, cz] = cellOf(x, z);
    furnish(cx, cz);
    // The lowest steps of a house may lie under the grass of a slope.
    let best = null,
      top = land(x, z);
    for (const f of floors.get(cellKey(cx, cz)) ?? none) {
      const y = f === world.foot?.under ? null : f.deck(x, z);
      if (y !== null && y > top) [best, top] = [f, y];
    }
    if (best) return { floor: best, y: top };
    if (!wintry(cx, cz)) return null;
    const w = waterAt(c, x, z, 0, top);
    return w?.depth > 0 && frozen(c, w, x, z, top) ? { floor: ICE, y: w.level } : null;
  }
  const height = (x, z) => (out(x, z) ? (floorAt(x, z)?.y ?? land(x, z)) : heart.height(x, z));

  /* Water, roads and what lies under the feet */

  // { gap, level, depth, ice, dx, dz, kind } or null when it is further than `reach` metres away. `gap`
  // counts from the edge, below zero inside. Also under a bridge.
  function water(x, z, reach = 0) {
    if (!out(x, z)) return heart.water(x, z, reach);
    const w = waterAt(c, x, z, reach, land(x, z));
    if (w) w.ice = frozen(c, w, x, z);
    return w;
  }
  // How deep one stands in it: nothing on a bridge or a floor.
  const depth = (x, z) =>
    !out(x, z) ? heart.depth(x, z) : floorAt(x, z) ? 0 : (waterAt(c, x, z, 0, land(x, z))?.depth ?? 0);
  // { d, gap, wide, kind, level, x, z, dx, dz }: metres to its middle and to its edge, half its width, 1 a
  // path and 2 a main road, the nearest point of it and the way it runs. Null when none is within 28 m.
  function road(x, z) {
    if (!out(x, z)) return heart.road(x, z);
    const r = roadAt(c, x, z);
    if (r) r.d = Math.max(0, r.gap + r.wide);
    return r;
  }
  function footing(x, z) {
    if (!out(x, z)) return heart.footing(x, z);
    const f = floorAt(x, z);
    if (f) return f.floor.ground ?? 'wood';
    const ground = land(x, z),
      w = waterAt(c, x, z, 1.4, ground);
    if (w?.gap < 0) return 'water';
    const r = roadAt(c, x, z);
    if (r?.gap < 0) return r.kind === 2 ? 'road' : 'dirt';
    const { key } = KINDS[c.lands[landAt(c, x, z).id].kind];
    if (ground - SEA > snowline(key)) return 'snow';
    if (w) return 'sand';
    const { rock, wood } = natureAt(c, x, z, slope(x, z), ground);
    if (rock > 0.5) return 'stone';
    if (key === 'ash') return 'ash';
    return wood > 0.55 ? 'dirt' : 'grass';
  }
  // Rise over run of the bare ground.
  function slope(x, z) {
    const e = land(x + 0.75, z) - land(x - 0.75, z),
      s = land(x, z + 0.75) - land(x, z - 0.75);
    return Math.hypot(e, s) / 1.5;
  }

  /* Whose land it is */

  const whose = (x, z) => (out(x, z) ? landId(landAt(c, x, z).id) : heart.region(x, z));
  // Lands flow into each other where they meet, and the heart runs out over its walls: the kinds that have a say at
  // a place, each as [its key, or the number of a region, its share].
  function mixture(x, z) {
    if (!out(x, z)) return [[heart.region(x, z), 1]];
    const { count, land, share } = worn(c, x, z, survey(c).open(x, z));
    return Array.from({ length: count }, (_, k) => [keyAt(c, land[k]), share[k]]);
  }
  // What there is to know about a region or a land. A card has all that the regions of the heart have (name,
  // town, x, z, level, high and so on), so that whoever knew only those reads it like one of them. `like` is
  // the region whose creatures, plants and light stand in for it: tables with six rows are read by `like`.
  function card(id) {
    if (typeof id === 'number') return heart.cards[id] ?? null;
    if (cards.has(id)) return cards.get(id);
    const l = c?.lands[landNumber(id)];
    if (!l) return null;
    const kind = KINDS[l.kind],
      made = {
        ...heart.cards[kind.like],
        id: landId(l.id),
        number: l.id,
        kind: kind.key,
        like: kind.like,
        name: l.name,
        town: l.hub,
        x: l.town[0],
        z: l.town[1],
        leaf: kind.leaf,
        low: l.low,
        level: l.low,
        high: l.low + SPAN,
        giant: l.giant,
        trouble: l.trouble,
        kingdom: c.realms[l.realm],
        views: l.views ?? [],
      };
    cards.set(id, made);
    return made;
  }
  // The village of a land with its houses and people (land/settlement.js), or null.
  function village(id) {
    const n = typeof id === 'number' ? id : landNumber(id);
    if (!c?.lands[n]) return null;
    if (!villages.has(n)) villages.set(n, settlement(world, landId(n)));
    return villages.get(n);
  }
  // What a worker has laid out of a land, so that nobody works it out again: the { plan } of its village or
  // its { hamlets }. Whoever first hands over `ask` says with it that such news will come, that squares may wait
  // for it, and whom to ask for what lies outside the village of a land.
  function learn(land, told, ask) {
    taught = ask ?? taught;
    if (told?.plan) villages.set(land, villages.get(land) ?? told.plan);
    if (told?.signs) posted.set(land, told.signs);
    if (!told?.hamlets || !c) return;
    farmsTold(c, land, told.hamlets);
    farmed.add(land);
  }
  // The posts at the forks of a land and before the gates of the heart, as land/answer.js tells them.
  function signsOf(id) {
    const n = landNumber(id);
    if (!c?.lands[n]) return [];
    if (!posted.has(n)) posted.set(n, [...welcomes(c, n), ...signs(c, n)]);
    return posted.get(n);
  }
  // The lands that a circle reaches into, by their numbers.
  const landsBy = (x, z, r) =>
    new Set([[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => landAt(c, x + a, z + b).id));
  function farms(x, z, r = 0) {
    if (!c) return [];
    return [...landsBy(x, z, r)].flatMap((n) => {
      farmed.add(n);
      return hamlets(c, n);
    }).filter((p) => Math.hypot(p.x - x, p.z - z) < p.r + r);
  }
  // The inn whose room holds a place, or null.
  function roomAt(x, z) {
    if (!out(x, z)) return null;
    const { id } = landAt(c, x, z),
      pad = c.pads[id];
    if (Math.abs(pad.x - x) > 70 || Math.abs(pad.z - z) > 70) return null;
    const plan = village(id);
    return plan && indoors(plan, x, z) ? plan.inn : null;
  }
  // The lands one can walk to from another: [[id, metres by road], ...], the nearest first.
  function next(id) {
    const n = typeof id === 'number' ? id : landNumber(id);
    if (!c?.lands[n]) return [];
    if (!neighbours.has(n))
      neighbours.set(n, c.ways.filter((w) => (w.a === n && w.b >= 0) || (w.b === n && w.a >= 0))
        .map((w) => [landId(w.a === n ? w.b : w.a), Math.round(wayLength(w.cells, N))])
        .sort((a, b) => a[1] - b[1]));
    return neighbours.get(n);
  }
  // Where people live and lanterns are lit, awake or not: { id, name, x, z, land } for 'h:<n>:town',
  // 'h:<n>:inn' and 'g:<land>:0', or null.
  function place(id) {
    if (heart.places[id]) return heart.places[id];
    const l = c?.lands[landNumber(id)];
    if (!l) return null;
    const v = village(l.id);
    return { id: landId(l.id) + ':0', name: v?.name ?? l.hub, land: landId(l.id), x: v?.x ?? l.town[0],
      z: v?.z ?? l.town[1] };
  }

  /* Where one can be */

  // The open ocean turns everybody back, and so does the Sound at the south of the heart.
  const inside = (x, z) =>
    Number.isFinite(x) && Number.isFinite(z) &&
    (!c ? heart.inside(x, z) : outside(x, z) <= 0 ? z <= HEART.bottom - 2 :
      Math.abs(x - 174) < EDGE && Math.abs(z + 66) < EDGE &&
      !(z > HEART.bottom - 2 && z < SHORE && x >= HEART.left && x <= HEART.right));
  // The nearest dry spot on a road, however far.
  function nearestRoad(x, z) {
    if (!c) return heart.nearestRoad(x, z);
    const p = c.roads.parts;
    let best = 1e18,
      spot = [0, 1];
    for (let o = 0; o < p.length; o += 8) {
      const d = (p[o] - x) ** 2 + (p[o + 1] - z) ** 2;
      if (d >= best || outside(p[o], p[o + 1]) <= 1 || waterAt(c, p[o], p[o + 1], 1)) continue;
      best = d;
      spot = [p[o], p[o + 1]];
    }
    return spot;
  }

  /* Trunks and stones */

  // Of one square of open land: { solids: rows of x, z, radius, foot and top, places: its small scenes }.
  // Null while the page is still waiting for them.
  function growth(cx, cz) {
    if (!c || inHeart(cx, cz)) return { solids: none, places: [] };
    const key = cellKey(cx, cz);
    if (!grown.has(key) && !fed) {
      if (grown.size > KEPT) for (const old of [...grown.keys()].slice(0, KEPT / 2)) grown.delete(old);
      grown.set(key, cell(c, cx, cz, 'tall'));
    }
    const here = grown.get(key) ?? null;
    if (!here || !taught) return here;
    const [x, z] = cellCorner(cx, cz);
    // Those who live in a square mind the farms of the next lands too, some way off.
    const lacks = [...landsBy(x + SQUARE / 2, z + SQUARE / 2, SQUARE * 4)].filter((n) => !farmed.has(n));
    lacks.forEach(taught);
    return lacks.length ? null : here;
  }
  const world = {
    seed, gen, join, foot: null,
    // The continent as it was made, for whoever deals in land by the piece, and whether it is there.
    made: null,
    open: false,
    lands: [], // the ids of all lands, the four at the gates first
    giants: [], // { id, plan, x, z, y, r, dx, dz }, in the order of the lands
    land, height, slope, water, depth, road, footing, card, village, near: next, place, inside, nearestRoad,
    landAt: whose, mixture, roomAt, floorAt, lay, growth, furnish,
    // Small scenes, marks and wells beside the ways, { list, paths, spots } (land/stops.js), and camps and
    // strongholds, [{ id: 'g:<land>:<slot>', kind, land, x, z, y, r, dx, dz }, ...] (land/lairs.js).
    get stops() {
      return (marks ??= c ? stops(c) : { list: [], paths: [], spots: new Map() });
    },
    get lairs() {
      return (dens ??= c ? (world.stops.camps ?? lairs(c, world.stops.list)) : []);
    },
    // The farms, mills and hamlets that reach into a circle, plans like those of the villages
    // (land/hamlets.js).
    farms, learn, signs: signsOf,
    // How strong what lives at a place is.
    level: (x, z) => (out(x, z) ? levelAt(c, x, z) : heart.level(x, z)),
    // How the land lies at a place: { wood, rock, wet, road }, each 0 to 1. Null in the heart.
    nature: (x, z) => (out(x, z) ? natureAt(c, x, z, slope(x, z), land(x, z)) : null),
    // The way to the square of Bellwick: a yaw as the camera counts it, 0 to the north, and metres.
    bearingHome: (x, z) => ({ yaw: Math.atan2(-x, z), metres: Math.hypot(x, z) }),
    // Null when one can stand at a place, else [x, z] of the nearest one on a road.
    stand(x, z) {
      if (!inside(x, z)) return nearestRoad(Number.isFinite(x) ? x : 0, Number.isFinite(z) ? z : 1);
      return out(x, z) && !floorAt(x, z) && footholdOf(c, x, z) ? nearestRoad(x, z) : null;
    },
    // What the worker of the page has made of a square: called when it is there, and when it goes.
    rooted: (key, solids, places = []) => grown.set(key, { solids, places }),
    uprooted: (key) => grown.delete(key),
    // Whether everything solid around a place is there. The ground itself always is, once the land is made.
    ready(x, z) {
      if (outside(x, z) <= 0) return true;
      if (!c) return false;
      const [i0, j0] = cellOf(x - 20, z - 20),
        [i1, j1] = cellOf(x + 20, z + 20);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (fed && !growth(i, j)) return false;
      return true;
    },
    // Hear of the continent when it comes, or at once if it is there.
    whenOpen(fn) {
      listeners.push(fn);
      if (c) fn(world);
    },
    builder: (fn) => furnishers.push(fn),
  };
  return world;
}
