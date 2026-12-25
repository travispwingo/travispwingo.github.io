// Who lives in one square of 60 metres of made land: foes, animals, herbs, ore, chests. Everything is
// worked out from the number of the world and the place alone, so a square has the same beings in whatever
// order the squares are visited, and nothing about them has to be saved but what is gone.
//
// The land is dealt out in grounds of 90 metres. Some of them belong to a pack of foes, others to a herd or
// to small life, and some to nobody, because quiet belongs to a walk as well. A ground is worked out by
// every square it reaches into, and each square keeps those whose home lies in it.
import { HEART, SALT, chance, hash, landNumber, middle, outside, saltOf } from '../world.js';
import { habitats, herbNames, oreNames } from '../tables/habitats.js';
import { HOUSES, NAMES } from '../tables/people.js';
import { beasts } from '../tables/beasts.js';
import { species, health } from '../tables/foes.js';
import { garrison } from './camps.js';

const CELL = 60,
  GROUND = 90,
  RIM = 1.4, // nobody lives closer to the edge of a square, for the trunks beyond it are not known here
  SPREAD = 13, // metres from the middle of a pack to the last of it
  APART = 104, // between two packs
  ROADSIDE = 236, // between two packs beside a road: never two fights in a row
  HERDS = 215, // between two herds
  WAYSIDE = 128, // and between two herds beside a road
  PEACE = 62, // metres round a village where no foe lives
  LOOKOUT = 90; // and round a place with a view
// How large a share of the grounds that could have one get small life, a find guarded by crows, a friend.
const SMALL = 0.62,
  TAME = 0.045;

const herd = (kind) => species[kind]?.prey || beasts[kind].way === 'keep' || kind === 'goose';
const worlds = new WeakMap();
// What has been worked out about a world. It is only a memory: everything comes out the same without it.
function lore(world) {
  if (!worlds.has(world)) {
    const c = world.made,
      salt = saltOf(c.root, SALT.spawn);
    worlds.set(world, { world, salt, grounds: new Map(), towns: c.pads, feet: c.feet,
      views: world.lands.flatMap((id) => world.card(id).views), wild: new Map() });
  }
  return worlds.get(world);
}
const far = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
// Metres to the edge of the nearest village, or of a farm or hamlet no more than 30 metres away.
function village({ world, towns }, x, z, farms = world.farms(x, z, 30)) {
  let best = 1e9;
  for (const list of [towns, farms])
    for (const t of list) best = Math.min(best, far(x, z, t.x, t.z) - t.r);
  return best;
}
// One of [who, share, ...] by its share.
function draw(list, t) {
  let all = 0;
  for (const row of list) all += row[1];
  t *= all;
  for (const row of list) if ((t -= row[1]) < 0) return row;
  return list[list.length - 1];
}

// ——— Grounds ———
// A road is where the land is seen from. So a ground that reaches a road lies beside it, on the side it was
// on already: near enough to be looked at and far enough to be left alone. `verge` is where the small ones
// live, who are lost to the eye at thirty metres.
const about = [[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30], [21, 21], [-21, 21], [21, -21], [-21, -21]];
function wayside(world, x, z, t) {
  let way = null;
  for (const [a, b] of about) if ((way = world.road(x + a, z + b))) break;
  if (!way) return { x, z };
  const side = (x - way.x) * way.dz - (z - way.z) * way.dx < 0 ? -1 : 1,
    // Whoever comes along the road, from here or from there, looks from the height of the camera.
    eyes = [38, -38].map((d) => [way.x + way.dx * d, way.z + way.dz * d]).map(([a, b]) =>
      [a, world.land(a, b) + 3.6, b]);
  const at = (gap) => ({ x: way.x + way.dz * side * (way.wide + gap),
    z: way.z - way.dx * side * (way.wide + gap) });
  // How many of the two would see somebody there and not a hill.
  const shown = ({ x, z }) => {
    const y = world.land(x, z) + 0.7;
    return eyes.filter(([a, h, b]) => [0.4, 0.6, 0.8].every((k) =>
      world.land(a + (x - a) * k, b + (z - b) * k) < h + (y - h) * k)).length;
  };
  let best = null,
    most = -1;
  for (const k of [t, (t + 0.4) % 1, (t + 0.7) % 1]) {
    const place = at(12 + 20 * k),
      n = most < 2 ? shown(place) : 0;
    if (n > most) [best, most] = [place, n];
  }
  return { ...best, verge: at(2.5 + 7 * t) };
}
// What the ground (i, j) is by itself, before it looks at its neighbours: { x, z, place, level, kind, rank,
// foes, verge, herds }, or null where nobody can live.
function candidate(L, i, j) {
  const { world, salt } = L;
  for (let k = 0; k < 4; k++) {
    const h = hash(i * 4 + k, j, salt),
      { x, z, verge } = wayside(world, HEART.left + (i + 0.15 + (0.7 * (h & 65535)) / 65536) * GROUND,
        HEART.top + (j + 0.15 + (0.7 * (h >>> 16)) / 65536) * GROUND, chance(i * 4 + k, j, salt + 4));
    if (outside(x, z) < 26 || !world.inside(x, z) || world.slope(x, z) > 0.6) continue;
    const water = world.water(x, z, 26);
    if (water && water.gap < 5) continue;
    const town = village(L, x, z),
      way = world.road(x, z);
    if (town < 8 || (way && way.gap < 7)) continue;
    const card = world.card(world.landAt(x, z)),
      { wood, rock, wet } = world.nature(x, z),
      ruin = chance(i, j, salt + 2) < 0.1,
      place = ruin ? 'ruin' : water ? 'shore' : wood > 0.4 ? 'wood' : rock > 0.42 ? 'heights'
        : wet > 0.62 ? 'fen' : 'meadow',
      lives = habitats[card.kind],
      { x: gx, z: gz } = { x, z };
    const near = (list, r) => list.some((s) => far(s.x, s.z, gx, gz) < s.r + r),
      quiet = L.views.some(([a, b]) => far(a, b, x, z) < LOOKOUT);
    if (near(L.feet, 10)) continue;
    const camp = world.lairs.some((s) => far(s.x, s.z, x, z) < s.r + 55);
    return { i, j, x, z, place, land: card.id, lives, verge, wild: !camp, bare: wood < 0.18,
      foes: town > PEACE + SPREAD && !quiet && !camp && (!way || way.gap > 22),
      rank: hash(i, j, salt + 1), herds: town > -4 && !camp };
  }
  return null;
}
// Rows without an hour are always about. Whoever comes only by day or by night shares his ground with
// another.
const shifts = (rows, t, u) => {
  const one = draw(rows, t);
  if (!one[4]) return [one];
  const others = rows.filter((row) => row !== one && row[4] !== one[4]);
  return others.length ? [one, [...draw(others, u).slice(0, 4), one[4] === 'day' ? 'night' : 'day']] : [one];
};
const table = (list, place) => list[place] ?? list.meadow;
function ground(L, i, j) {
  const key = i * 65536 + j;
  if (!L.grounds.has(key)) {
    if (L.grounds.size > 6000) L.grounds.clear();
    L.grounds.set(key, candidate(L, i, j));
  }
  return L.grounds.get(key);
}
// Of all grounds that want the same thing, the one with the highest number gets it, and those too near go
// without. Numbers only rise on the way, so this always comes to an end.
function wins(L, g, want, apart) {
  if (g[want.name] !== undefined) return g[want.name];
  g[want.name] = false; // nobody waits for himself
  const n = Math.ceil((apart(g, g) + GROUND * 0.7) / GROUND);
  let first = want.fits(L, g);
  for (let b = -n; first && b <= n; b++)
    for (let a = -n; first && a <= n; a++) {
      const o = (a || b) && ground(L, g.i + a, g.j + b);
      if (!o || o.rank < g.rank || !want.fits(L, o)) continue;
      if (far(o.x, o.z, g.x, g.z) < apart(g, o) && wins(L, o, want, apart)) first = false;
    }
  return (g[want.name] = first);
}
const PACK = { name: 'pack', fits: (L, g) => g.foes };
const HERD = {
  name: 'herd',
  fits: (L, g) => {
    if (!g.herds || pack(L, g)) return false;
    // Nobody drives his sheep into the wood.
    g.flock ??= table(g.lives.calm, g.place).filter(([who]) => herd(who) && (g.bare || who !== 'sheep'));
    return g.flock.length > 0;
  },
};
const pack = (L, g) => wins(L, g, PACK, (a, b) => (a.verge && b.verge ? ROADSIDE : APART));
const flock = (L, g) => wins(L, g, HERD, (a, b) => (a.verge && b.verge ? WAYSIDE : HERDS));

// ——— One square ———
export function beingsOf(world, cx, cz) {
  const left = HEART.left + cx * CELL,
    top = HEART.top + cz * CELL,
    list = [];
  if (!world.open || (cx >= 0 && cx < 9 && cz >= 0 && cz < 6)) return list;
  const L = lore(world),
    { salt } = L,
    key = (cx + 32768) * 65536 + (cz + 32768),
    { solids, places } = world.growth(cx, cz),
    farms = world.farms(left + CELL / 2, top + CELL / 2, CELL * 0.75);
  const mine = (x, z) => x >= left && x < left + CELL && z >= top && z < top + CELL;
  // May somebody stand here who needs this much room, this far from a road?
  const free = (x, z, room, road) => {
    if (x < left + RIM || x > left + CELL - RIM || z < top + RIM || z > top + CELL - RIM) return false;
    if (outside(x, z) < 12 || world.slope(x, z) > 0.75) return false;
    const water = world.water(x, z, 1.6),
      way = world.road(x, z);
    if (water || (way && way.gap < road)) return false;
    for (let k = 0; k < solids.length; k += 5)
      if (far(solids[k], solids[k + 1], x, z) < solids[k + 2] + room) return false;
    return !places.some((s) => far(s.x, s.z, x, z) < 5.5 + room) && village(L, x, z, farms) > 3 &&
      !L.feet.some((f) => far(f.x, f.z, x, z) < f.r + 1) &&
      !world.lairs.some((s) => far(s.x, s.z, x, z) < s.r + 1);
  };
  // The free spot nearest to a wish, or null.
  const spot = (x, z, room, road = 1.5, tries = 16) => {
    for (let k = 0; k < tries; k++) {
      const r = 1.5 * Math.sqrt(k),
        a = x + r * Math.cos(k * 2.4),
        b = z + r * Math.sin(k * 2.4);
      if (free(a, b, room, road)) return { x: a, z: b };
    }
    return null;
  };
  const add = (n, kind, name, at, more) => {
    const d = hash(key, n, salt + 9);
    const e = { id: 'c:' + key + ':' + n, kind, name, zone: world.landAt(at.x, at.z), x: at.x, z: at.z,
      home: { x: at.x, z: at.z }, yaw: (d & 1023) / 163, phase: ((d >>> 10) & 1023) / 163, ...more };
    list.push(e);
    return e;
  };
  function foe(n, who, at, level, more = {}) {
    const s = species[who],
      rank = more.rank ?? s.rank ?? 'normal',
      max = Math.round(health(level, rank) * s.hp);
    return add(n, 'enemy', s.name, at, { species: who, rank, level, max, hp: max, cool: 0, ...more });
  }
  // A group round the middle of a ground: `count` of them, spread over `wide` metres.
  function group(g, first, salted, count, wide, room, road, put) {
    for (let k = 0; k < count; k++) {
      const h = hash(g.i * 32 + k, g.j, salt + salted),
        x = g.x + ((h & 65535) / 32768 - 1) * wide * 0.8 * (k ? 1 : 0.2),
        z = g.z + ((h >>> 16) / 32768 - 1) * wide * 0.8 * (k ? 1 : 0.2);
      if (!mine(x, z) || world.landAt(x, z) !== g.land) continue;
      const at = spot(x, z, room, road);
      if (at) put(first + k, at, k);
    }
  }
  const i0 = Math.floor((cx * CELL) / GROUND),
    j0 = Math.floor((cz * CELL) / GROUND);
  for (let b = -1; b <= 1; b++)
    for (let a = -1; a <= 1; a++) {
      const g = ground(L, i0 + a, j0 + b);
      if (!g) continue;
      const reach = g.verge ? 47 : 26;
      if (g.x < left - reach || g.x > left + CELL + reach || g.z < top - reach ||
        g.z > top + CELL + reach) continue;
      const base = 100 + ((b + 1) * 3 + a + 1) * 100,
        dice = (n) => chance(g.i * 8 + n, g.j, salt + 3),
        level = world.level(g.x, g.z);
      if (pack(L, g)) {
        const name = 'c:' + g.i + ',' + g.j;
        for (const [turn, [who, , few, many, hours]] of shifts(table(g.lives.foes, g.place), dice(0), dice(1))
          .entries()) {
          const count = few + Math.floor(dice(2 + turn) * (many - few + 1));
          group(g, base + turn * 20, 4 + turn, count, SPREAD, 0.4 + 0.5 * (species[who].long ?? 1), 10,
            (n, at, k) => foe(n, who, at, level + ((g.rank >> k) & 1),
              { pack: species[who].pack ? name + turn : undefined, leads: species[who].pack && !k,
                ...(hours && { hours }) }));
        }
        // Where danger is, more grows, and somebody has lost a thing or two.
        group(g, base + 40, 6, 2, 17, 0.6, 2, (n, at, k) => find(n, g, at, dice(5 + k) < 0.5));
        continue;
      }
      if (flock(L, g)) {
        const [who, , few, many, hours] = draw(g.flock, dice(0)),
          count = few + Math.floor(dice(1) * (many - few + 1)),
          s = beasts[who],
          band = { id: 'c:' + g.i + ',' + g.j, x: g.x, z: g.z, r: 22, count, salt: hash(g.i, g.j, salt + 7) };
        group(g, base + 50, 8, count, s?.rest ?? 9, 0.8, 3, (n, at, k) =>
          s ? add(n, 'calm', s.name, at, { beast: who, band, nth: k, ...(hours && { hours }) })
            : foe(n, who === 'doe' && !k ? 'buck' : who, at, level, { band, nth: k }));
        if (who === 'sheep') shepherd(base + 70, g, dice(8) * 7);
        continue;
      }
      const small = table(g.lives.calm, g.place).filter(([who]) => !herd(who));
      if (small.length && dice(4) < SMALL) {
        // Where birds are by day, somebody else is out by night.
        const here = { ...g, ...g.verge };
        for (const [turn, [who, , few, many, hours]] of shifts(small, dice(0), dice(1)).entries()) {
          const count = few + Math.floor(dice(2 + turn) * (many - few + 1)),
            band = { id: 'c:' + g.i + ',' + g.j + (turn ? ':night' : ''), x: here.x, z: here.z, r: 10, count,
              salt: hash(g.i, g.j, salt + 7 + turn * 8) };
          group(here, base + 50 + turn * 20, 8 + turn * 7, count, beasts[who].rest, 0.4, 2, (n, at, k) =>
            add(n, 'calm', beasts[who].name, at, { beast: who, band, nth: k, ...(hours && { hours }) }));
          // Crows sit on what matters.
          if (who === 'crow')
            group(here, base + 45, 6, 1, 1, 0.7, 4, (n, at) =>
              dice(6) < 0.4 ? chest(n, g, at, level) : find(n, g, at, dice(5) < 0.5));
        }
      } else if (g.wild && dice(7) < TAME / (1 - SMALL)) {
        const pet = g.lives.tame[Math.floor(dice(5) * g.lives.tame.length)];
        group(g, base + 48, 6, 1, 1, 0.8, 4, (n, at) =>
          add(n, 'wild', ['Timber wolf', 'Red fox', 'Spirit stag', 'Spirit fox', 'Spirit wolf'][pet], at,
            { pet, ...(pet > 1 && { hours: 'night' }) }));
      }
    }

  // Sheep have somebody who counts them, from the edge of the flock by day and sitting down by night.
  function shepherd(n, g, a) {
    const x = g.x + 12 * Math.sin(a),
      z = g.z + 12 * Math.cos(a),
      at = mine(x, z) && spot(x, z, 0.8, 4);
    if (!at) return;
    const h = hash(g.i, g.j, salt + 13),
      woman = !!(h & 1),
      people = Object.keys(NAMES)[world.card(g.land).kingdom?.people ?? 0],
      one = (list, k) => list[(h >>> k) % list.length],
      yaw = Math.atan2(g.x - at.x, g.z - at.z);
    add(n, 'npc', one(NAMES[people][woman ? 'women' : 'men'], 3) + ' ' + one(HOUSES[people], 11), at,
      { role: woman ? 'Shepherdess' : 'Shepherd', woman, race: (h >>> 19) & 3, job: 1, yaw,
        home: { ...at, yaw }, rest: { ...at, yaw, sit: true } });
  }
  function find(n, g, at, plant) {
    const list = plant ? g.lives.herb : g.lives.ore,
      nth = list[chance(n, key, salt + 10) < 0.7 ? 0 : list.length - 1];
    add(n, plant ? 'herb' : 'ore', (plant ? herbNames : oreNames)[nth], at,
      { good: (plant ? 'herb' : 'ore') + nth });
  }
  function chest(n, g, at, level) {
    const id = 'c:' + key + ':' + n;
    add(n, 'chest', 'Lost strongbox', at, { key: id, level });
  }
  // What can be picked and dug stands everywhere, one thing or two to a square.
  const { kind } = world.card(world.landAt(left + 30, top + 30));
  for (let n = 0; n < 3; n++) {
    const h = hash(key, n, salt + 11),
      x = left + 4 + ((h & 65535) / 65536) * (CELL - 8),
      z = top + 4 + ((h >>> 16) / 65536) * (CELL - 8),
      t = chance(n, key, salt + 12);
    if (t > [0.27, 0.1, 0.17][n] || !world.inside(x, z)) continue;
    const at = spot(x, z, 0.6, 2.5, 8);
    if (at) find(n, { lives: habitats[kind] }, at, n < 2);
  }
  garrison(world, { left, top, wide: CELL, mine, foe, solids,
    chest: (n, at, level, name) => add(n, 'chest', name, at, { key: 'c:' + key + ':' + n, level }) });
  return list;
}

// ——— For those who tell stories ———
// Where beasts are at home in a land, without waking anybody: [{ species, x, z, r, count, level, hours },
// ...]. `count` is how many live there at least. The first question for a land costs some 20 ms.
export function beastsOf(world, land) {
  const n = landNumber(land);
  if (!world.open || n < 0) return [];
  const L = lore(world);
  if (L.wild.has(n)) return L.wild.get(n);
  const list = [],
    asked = new Set(),
    { own } = world.made;
  for (let i = 0; i < own.length; i++) {
    if (own[i] !== n) continue;
    const [x, z] = middle(i),
      a = Math.floor((x - HEART.left) / GROUND),
      b = Math.floor((z - HEART.top) / GROUND),
      key = a * 65536 + b;
    if (asked.has(key)) continue;
    asked.add(key);
    const g = ground(L, a, b);
    if (!g || g.land !== land) continue;
    const level = world.level(g.x, g.z),
      dice = (k) => chance(g.i * 8 + k, g.j, L.salt + 3);
    if (pack(L, g))
      for (const [turn, [who, , few, many, hours]] of shifts(table(g.lives.foes, g.place), dice(0), dice(1))
        .entries())
        list.push({ species: who, x: g.x, z: g.z, r: SPREAD + 4, level, hours,
          count: few + Math.floor(dice(2 + turn) * (many - few + 1)) });
    else if (flock(L, g)) {
      const [who, , few, many] = draw(g.flock, dice(0));
      if (species[who]) list.push({ species: who, x: g.x, z: g.z, r: 22, level,
        count: few + Math.floor(dice(1) * (many - few + 1)) });
    }
  }
  L.wild.set(n, list);
  return list;
}
