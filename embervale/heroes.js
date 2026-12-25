// The heroes of this player, between the rules of the game and the keep. keep/ knows how heroes are written
// down and what can go wrong with that; this file tells it what the game knows today, and gives the six
// regions their heroes in the shape they play with. A quest, an item or a place that is not known here waits
// in the save until it is.
import { inside, stats, xpFor, zoneAt, zones, solids } from './realm.js';
import { validItem, gear } from './items.js';
import { validTalents } from './abilities.js';
import { materials, goods, skills, feats, tallyKeys } from './crafts.js';
import { questbook } from './questbook.js';
import { arrivals } from './layout.js';
import { toHeart, fromHeart } from './keep/lifts.js';
import { openStore, words } from './keep/store.js';
import { LAST } from './tables/climb.js';

// Out in the open land, as far as any continent reaches. Whether there is ground today the world says when it opens.
const abroad = (p) => p.space === 'world' && !inside(p) && Math.max(Math.abs(p.x), Math.abs(p.z)) < 9000;
// Whoever stands in a wall steps out of it, and whoever is off the map goes to the nearest town.
function stand(place) {
  if (abroad(place)) return null;
  const { x, z } = toHeart({ ...place, map: {}, found: [], corpse: null });
  if (!inside({ x, z }) || !['world', 'h:barrow', 'h:forge', 'h:throne'].includes(place.space)) {
    if (place.space !== 'world' && place.space.startsWith('h:')) return { space: place.space, x: 0, z: -3 };
    const at = (n, low, high) => Math.min(high, Math.max(low, Number.isFinite(n) ? n : 0));
    const town = zoneAt(at(x, -90, 450), at(z, -270, 90)),
      [dx, dz] = arrivals[town.id].start;
    return { space: 'world', x: town.x + dx, z: town.z + dz };
  }
  if (place.space !== 'world') return null;
  const free = (a, b) =>
    inside({ x: a, z: b }) && !solids.some((s) => Math.hypot(s.x - a, s.z - b) < s.r + 0.2);
  for (let k = 0; k < 400; k++) {
    const a = x + Math.cos(k * 2.4) * Math.sqrt(k) * 0.4,
      b = z + Math.sin(k * 2.4) * Math.sqrt(k) * 0.4;
    if (free(a, b)) return k ? { space: 'world', x: a, z: b } : null;
  }
  return null;
}
export const rules = {
  cap: LAST,
  need: xpFor,
  full: stats,
  item: (o) => (validItem(o) ? gear(o).slot : -1),
  // Treasure used to suit nobody in particular. Now it is made for whoever found it.
  mine: (o, p) => (o.u && o.j === undefined && gear(o).slot !== 4 ? { ...o, j: p.job } : o),
  quests: questbook(zones).map((q) => q.need),
  talents: validTalents,
  stand,
  mats: Object.keys(materials),
  goods: Object.keys(goods),
  skill: skills,
  tally: tallyKeys,
  feats: feats.map((f) => f.id),
};
let listener = () => {};
export const heroes = openStore({ rules, tell: (why) => listener(why) });
// Hear when saving fails, or works only in part. `why` is a key of `words`. Whoever comes late hears it too:
// a closed store is noticed before the page is ready to listen.
export function onTrouble(fn) {
  listener = fn;
  if (heroes.trouble) fn(heroes.trouble);
}
export { words };

// ——— As the six regions play them ———
export const roster = () => {
  heroes.refresh();
  return heroes.list().flatMap((e) => (e.hero ? [toHeart(e.hero)] : []));
};
// Those that cannot be read, or that come from a newer version: { id, name, state }.
export const unread = () => heroes.list().filter((e) => !e.hero);
export const heroOf = (id) => {
  const hero = heroes.hero(id);
  return hero && toHeart(hero);
};
// The region somebody stands in, before the land around him is there. For the open land it is the region that land is
// like, under the name of the land.
export const regionOf = (p) =>
  p.where && abroad(p) ? { ...zones[p.where[1]], name: p.where[0] } : zoneAt(p.x, p.z);
// The name of the land a record stands in.
export const landOf = (hero) => regionOf(toHeart(hero)).name;
// A hero whom newHero() has just made.
export const enlist = (p) => toHeart(heroes.create(p));
export async function hold(id, how) {
  const got = await heroes.hold(id, how);
  return { ...got, hero: got.hero && toHeart(got.hero) };
}
// `p` is the hero in play, `snapshot` how he should be written: in flight he is already where he will land.
// What one would hate to do again goes into the large store at once. The answer is whether he is safe.
let refusal = null,
  steps = '',
  asked = false;
export function save(p, { snapshot = p, important = false } = {}) {
  const now = [p.id, p.level, p.feats.length, p.quests.filter((n) => n === -2).length].join(),
    hero = fromHeart({ ...snapshot, played: Math.floor(p.played) }),
    done = heroes.save(hero, { important: important || now !== steps });
  steps = now;
  refusal = done.ok ? null : done.why;
  // From the second level on there is something to lose: ask the browser never to clean up here.
  if (p.level > 1 && !asked) heroes.persist();
  asked ||= p.level > 1;
  return done.ok;
}
export const saveWarning = () => words[refusal ?? heroes.trouble ?? 'full'][1];
export const saveAsAnother = (p) => heroes.saveAsAnother(fromHeart(p));
