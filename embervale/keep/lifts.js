// How a hero is written down, and how heroes of every earlier version come into the present one: one small
// step each, 1 to 2 to 3, never two at once. Nothing here knows the page or the rules of the game.
//
// A hero of version 3 has every field of version 2 with the same name and the same meaning, except three:
//   x, z, corpse   are metres inside `space`: 'world', 'h:barrow', 'h:forge' or 'h:throne', later
//                  'g:<land>:<slot>'
//   chart          has become `map`, tiles of 540 m, and `found`, the numbers of the places with a story
// and beside them:
//   id             twelve signs, his identity for good; heroes from before version 3 are 'v2-' + seed
//   gen, lands     which generator made the land, and which continent it is
//   made, played   seconds since 1970, seconds of play
//   seen           milliseconds since 1970: when he was last saved
//   bound, ward    where the lantern leads, and the last safe spot on a road
//   known, gates   places visited, gates passed
//   where          [name, region]: the land he stands in and the region of the heart it is like, for the list
//                  of heroes; null as long as nobody has written it down
//   walked         what he has seen of the open land, one short text (discovery.js)
//   world          { pins: { land: card }, cells: { key: { g: { n: until }, o: [n], d: [place] } } }: only
//                  what has changed. Gone until (in seconds of play), opened, done. The key is the number
//                  of FOUNDATION.md
//   story, crafts, market, store, renown   as their own files read them
//   follow         { quest, hidden }: the number of the quest that leads the way, or -1, and those he keeps
//                  off his screen
//   aside          [[where, what], ...]: whatever this version could not read, kept word for word until one
//                  can
// A field that is not in this list is somebody else's: it stays where it is and is written back.
export const NOW = 3;
export const QUESTS = 66;

const zeroes = (words) => Object.fromEntries(words.split(' ').map((k) => [k, 0]));
const six = (word) => [0, 1, 2, 3, 4, 5].map((n) => word + n).join(' ');
// What a hero has who has done nothing yet, field by field. Functions, because no two heroes may share a
// list.
const second = {
  coin: () => 30,
  xp: () => 0,
  fish: () => 0,
  fishing: () => 0,
  potions: () => 3,
  mount: () => 0,
  stable: () => [0],
  riding: () => false,
  worn: () => Array(10).fill(null),
  bag: () => [],
  chests: () => [],
  quests: () => Array(QUESTS).fill(-1),
  pet: (p) => (p.job === 1 ? 0 : -1),
  pets: (p) => [p.job === 1 ? 1 : 0, 0, 0, 0, 0],
  command: () => 0,
  corpse: () => null,
  hearth: () => 0,
  talents: () => ({}),
  mats: () => zeroes(six('herb') + ' ' + six('ore') + ' hide cloth meat essence'),
  goods: () => ({ ...zeroes('mana bread feast fury stone swift'), bread: 3 }),
  skill: () => zeroes('herbalism mining alchemy smithing cooking'),
  tally: () => zeroes('kills fish crafted rares deaths party hollowking forgelord paleking vyrnath'),
  feats: () => [],
  rested: () => 0,
  weary: () => 0,
  seen: () => 0,
  hour: () => 9,
};
const third = {
  gen: () => 0,
  lands: () => 1,
  made: () => 0,
  played: () => 0,
  space: () => 'world',
  bound: () => 'h:0:inn',
  ward: () => null,
  known: () => ['h:0:town'],
  gates: () => [],
  where: () => null,
  walked: () => '',
  map: () => ({}),
  found: () => [],
  world: () => ({ pins: {}, cells: {} }),
  story: () => ({
    v: 1,
    day: 0,
    last: '',
    arcs: [],
    done: [],
    loose: [],
    seen: {},
    people: {},
    trouble: {},
    told: {},
    sides: {},
    main: {},
    open: {},
  }),
  crafts: () => ({ awake: ['smithing', 'alchemy'], known: [], best: {}, practised: {} }),
  market: () => [],
  store: () => [],
  renown: () => ({ hero: 0, trades: {} }),
  // An older hero is led to the first of his open quests.
  follow: (p) => ({ quest: Array.isArray(p.quests) ? p.quests.findIndex((n) => n >= 0) : -1, hidden: [] }),
  aside: () => [],
};
export const blank = (p) => {
  const all = {};
  for (const [k, make] of [...Object.entries(second), ...Object.entries(third)]) all[k] = make(p);
  return all;
};
// Fill in what is missing and leave everything else alone.
const fill = (p, fields) => {
  for (const [k, make] of Object.entries(fields)) if (p[k] === undefined) p[k] = make(p);
  return p;
};

// Twelve signs without vowels, so that they never spell a word.
const signs = '0123456789bcdfghjkmnpqrstvwxz';
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => signs[n % signs.length]).join('');

// ——— The chart ———
// A tile is a square of 540 m, cut into 30 rows of 30 squares, west to east and north to south. Six squares
// make one sign, the first square its lowest bit, so a tile is 150 signs. Tile '0:0' begins at the corner of
// the heart.
const WIDE = 30,
  TILE = WIDE * WIDE;
const digits = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const value = Object.fromEntries([...digits].map((c, n) => [c, n]));
export const validTile = (s) => typeof s === 'string' && /^[A-Za-z0-9+/]{150}$/.test(s);
export function tile(has) {
  let text = '';
  for (let n = 0; n < TILE; n += 6) {
    let six = 0;
    for (let k = 0; k < 6; k++) if (has(n + k)) six |= 1 << k;
    text += digits[six];
  }
  return text;
}
export const uncovered = (text, n) => !!((value[text?.[Math.floor(n / 6)]] >> (n % 6)) & 1);
export const joined = (a, b) => tile((n) => uncovered(a, n) || uncovered(b, n));
// The heart is the top 20 rows of tile '0:0'. Version 2 kept them as 150 digits of four squares each, and two
// more digits for the six places with a story.
const HEART = 600,
  STORIES = 6;
const bit = (chart, n) => (parseInt(chart[n >> 2] || '0', 16) >> (n & 3)) & 1;
function fromChart(chart) {
  if (!chart) return { map: {}, found: [] };
  return {
    map: { '0:0': tile((n) => n < HEART && bit(chart, n)) },
    found: Array.from({ length: STORIES }, (_, n) => n).filter((n) => bit(chart, HEART + n)),
  };
}
function toChart(text, found) {
  if (!text && !found.length) return '';
  let chart = '';
  const has = (n) => (n < HEART ? uncovered(text, n) : found.includes(n - HEART));
  for (let n = 0; n < HEART + (found.length ? 8 : 0); n += 4)
    chart += [0, 1, 2, 3].reduce((four, k) => four | (has(n + k) << k), 0).toString(16);
  return chart;
}

// ——— Places ———
// Version 2 laid the three dungeons far to the east of the land.
const halls = [
  ['h:barrow', 1000],
  ['h:forge', 1300],
  ['h:throne', 1600],
];
const settle = ({ x, z }) => {
  const [space, east] = x > 700 ? halls[x < 1150 ? 0 : x < 1450 ? 1 : 2] : ['world', 0];
  return { space, x: x - east, z };
};
const eastOf = (space) => halls.find(([name]) => name === space)?.[1] ?? 0;
const unsettle = ({ space, x, z }) => ({ space, x: x + eastOf(space), z });
// Whoever knows his space keeps it. Without one, everything far in the east is a hall.
const settled = (place) =>
  typeof place.space === 'string' ? { space: place.space, x: place.x - eastOf(place.space), z: place.z } : settle(place);
// The middles of the six towns, for the list of known places.
const towns = [
  [0, 0],
  [180, 0],
  [360, 0],
  [360, -180],
  [180, -180],
  [0, -180],
];
const square = ([x, z]) => Math.floor((z + 270) / 18) * WIDE + Math.floor((x + 90) / 18);

// The rules of the game still play with the chart and the hearth of version 2, and in a hall with its metres. They
// get a hero in that shape, with everything else of his untouched, and give him back the same way.
export function toHeart(hero) {
  const { map, found, ...p } = hero;
  p.chart = toChart(map['0:0'], found);
  Object.assign(p, unsettle(hero));
  p.corpse = hero.corpse && unsettle(hero.corpse);
  // Where the metres say it already, his body needs no word for the space it lies in.
  if (p.corpse && settle(p.corpse).space === p.corpse.space) delete p.corpse.space;
  // The rest of the map travels along under a name the old rules do not know.
  p.tiles = Object.fromEntries(Object.entries(map).filter(([k]) => k !== '0:0'));
  return p;
}
export function fromHeart(p) {
  const { chart, tiles, ...hero } = p;
  const old = fromChart(chart);
  hero.map = { ...old.map, ...tiles };
  hero.found = old.found;
  Object.assign(hero, settled(p));
  hero.corpse = p.corpse && settled(p.corpse);
  if (/^h:\d:inn$/.test(p.bound ?? 'h:0:inn')) hero.bound = 'h:' + p.hearth + ':inn';
  return hero;
}

// ——— The steps ———
// Version 1 stored an item as one number.
const recipe = (id) =>
  Number.isInteger(id) && id >= 0 ? { s: id % 4, l: 1 + Math.floor(id / 4), q: 1, a: 0 } : id;
const steps = {
  // Four slots, eighteen quests, no weapon, no talents, no crafts and no feats.
  1(p) {
    const list = (x) => (Array.isArray(x) ? x : []);
    p.worn = [...list(p.worn).slice(0, 4).map(recipe), ...Array(10).fill(null)].slice(0, 10);
    // A veteran gets a weapon worthy of his level.
    p.worn[4] = { s: 4, l: Math.max(1, Math.min(20, Math.floor(p.level) || 1)), q: 1, a: 0, w: p.job };
    p.bag = list(p.bag).map(recipe);
    p.quests = list(p.quests);
    while (p.quests.length < QUESTS) p.quests.push(-1);
    return fill(p, second);
  },
  2(p) {
    // Heroes from before there was a choice keep the body they had: elves were painted as women, others as
    // men.
    p.woman ??= p.race === 1;
    p.chart ??= '';
    fill(p, second);
    if (Array.isArray(p.quests)) while (p.quests.length < QUESTS) p.quests.push(-1);
    p.id ??= 'v2-' + p.seed;
    const chart = /^([0-9a-f]{150}([0-9a-f][0-3])?)?$/.test(p.chart) ? p.chart : '';
    const wrong = chart === p.chart ? [] : [['chart', p.chart]];
    const at = Number.isFinite(p.x) && Number.isFinite(p.z) ? p : { ...p, x: 0, z: 1 };
    const corpse = Number.isFinite(p.corpse?.x) && Number.isFinite(p.corpse?.z) ? p.corpse : null;
    const hero = fromHeart({ ...at, corpse, chart });
    hero.known = towns.flatMap(
      (spot, n) => (!n || uncovered(hero.map['0:0'], square(spot)) ? ['h:' + n + ':town'] : []),
    );
    hero.aside = wrong;
    return fill(hero, third);
  },
};
// The answer is { hero }, { newer: true } or { broken: why }. What was given is never changed.
export function lift(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { broken: 'nothing' };
  const { version } = raw;
  if (!Number.isInteger(version) || version < 1) return { broken: 'version' };
  if (version > NOW) return { newer: true };
  let hero;
  try {
    hero = structuredClone(raw);
    while (hero.version < NOW) {
      const next = hero.version + 1;
      hero = steps[hero.version](hero);
      hero.version = next;
    }
  } catch {
    return { broken: 'damaged' };
  }
  return { hero: fill(fill(hero, second), third) };
}

// ——— Two halves of one hero ———
const union = (a, b) => [...new Set([...(a ?? []), ...(b ?? [])])];
function joinedCell(a = {}, b = {}) {
  const cell = { ...a, ...b };
  if (a.g || b.g) {
    cell.g = { ...a.g };
    for (const [n, until] of Object.entries(b.g ?? {})) cell.g[n] = Math.max(until, cell.g[n] ?? 0);
  }
  for (const k of ['o', 'd']) if (a[k] || b[k]) cell[k] = union(a[k], b[k]);
  return cell;
}
// A large hero keeps the far parts of his map only in the second store. Put them under the near ones. What
// has been uncovered stays uncovered and what is open stays open, so the order does not matter.
export function rejoin(near, whole) {
  const hero = {
    ...near,
    map: { ...whole.map },
    world: { ...whole.world, ...near.world, cells: { ...whole.world?.cells } },
  };
  for (const [k, t] of Object.entries(near.map)) hero.map[k] = whole.map?.[k] ? joined(whole.map[k], t) : t;
  for (const [k, c] of Object.entries(near.world.cells))
    hero.world.cells[k] = joinedCell(whole.world?.cells?.[k], c);
  delete hero.far;
  return hero;
}
