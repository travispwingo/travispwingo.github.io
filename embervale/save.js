import { inside, stats, xpFor, zones } from './realm.js';
import { fromLegacy, validItem, gear } from './items.js';
import { validTalents } from './abilities.js';
import { materials, goods, skills, feats, tallyKeys } from './crafts.js';
import { questbook } from './questbook.js';
import { validChart } from './discovery.js';
import { usually } from './builds.js';
const key = 'embervale.heroes.1';
const needs = questbook(zones).map((q) => q.need);
const zeroes = (keys) => Object.fromEntries(keys.map((k) => [k, 0]));
export const validName = (s) => typeof s === 'string' && /^[\p{L}][\p{L} ’'-]{1,15}$/u.test(s);
export function newHero(
  name,
  race,
  job,
  seed = crypto.getRandomValues(new Uint32Array(1))[0],
  woman = usually(race),
) {
  const p = {
    version: 2,
    seed,
    name,
    race,
    woman,
    job,
    level: 1,
    x: 0,
    z: 1,
    hp: 1,
    mana: 0,
    coin: 30,
    xp: 0,
    fish: 0,
    fishing: 0,
    potions: 3,
    mount: 0,
    stable: [0],
    riding: false,
    worn: Array(10).fill(null),
    bag: [{ s: 0, l: 1, q: 1, a: 0, j: job }],
    chests: [],
    quests: Array(needs.length).fill(-1),
    pet: job === 1 ? 0 : -1,
    pets: [job === 1 ? 1 : 0, 0, 0, 0, 0],
    command: 0,
    corpse: null,
    hearth: 0,
    talents: {},
    mats: zeroes(Object.keys(materials)),
    goods: { ...zeroes(Object.keys(goods)), bread: 3 },
    skill: zeroes(skills),
    tally: zeroes(tallyKeys),
    feats: [],
    rested: 0,
    weary: 0,
    chart: '',
    seen: 0,
    hour: 9,
  };
  p.worn[4] = { s: 4, l: 1, q: 0, a: 0, w: job };
  p.hp = stats(p).health;
  p.mana = job === 0 ? 0 : stats(p).mana;
  return p;
}
function verify(ok) {
  if (!ok) throw Error('Invalid Embervale save file. No progress was changed.');
}
// Version 1 had four gear slots, eighteen quests and no talents, crafts or feats.
function upgrade(old) {
  verify(Array.isArray(old.worn) && old.worn.length === 4 && Array.isArray(old.bag));
  verify(Array.isArray(old.quests) && old.quests.length === 18);
  const integer = (n) => Number.isInteger(n) && n >= 0 && n <= 79;
  verify(old.bag.every(integer) && old.worn.every((n, i) => n === null || (integer(n) && n % 4 === i)));
  verify(Number.isInteger(old.level) && Number.isInteger(old.job) && old.job >= 0 && old.job <= 3);
  const base = newHero(old.name, old.race, old.job, old.seed);
  const p = { ...base, ...old, version: 2 };
  p.worn = [...old.worn.map((n) => (n === null ? null : fromLegacy(n))), ...Array(6).fill(null)];
  // Give a veteran a weapon worthy of their level, since weapons did not exist before.
  p.worn[4] = { s: 4, l: Math.max(1, Math.min(20, old.level)), q: 1, a: 0, w: old.job };
  p.bag = old.bag.map(fromLegacy);
  p.quests = [...old.quests, ...Array(needs.length - 18).fill(-1)];
  // Maxima moved with the rebalance. Carry the same fraction of health across.
  const s = stats(p);
  verify(Number.isFinite(old.hp) && Number.isFinite(old.mana) && old.hp > 0 && old.mana >= 0);
  p.hp = Math.min(old.hp, s.health);
  p.mana = Math.min(old.mana, s.mana);
  // The heaviest hills were levelled for camps, but every old position is still on the map.
  return p;
}
export function restore(input) {
  verify(input && [1, 2].includes(input.version) && validName(input.name));
  const data = input.version === 1 ? upgrade(input) : input;
  const num = (value, max, min = 0) => Number.isInteger(value) && value >= min && value <= max;
  verify(num(data.race, 3) && num(data.job, 3));
  const p = newHero(data.name, data.race, data.job, data.seed);
  for (const [field, max] of Object.entries({
    seed: 4294967295,
    race: 3,
    job: 3,
    level: 20,
    coin: 1e9,
    xp: 10000,
    fish: 1e6,
    fishing: 100,
    potions: 1e6,
    mount: 2,
    command: 2,
    hearth: 5,
    rested: 1e5,
    seen: 1e13,
  })) {
    verify(num(data[field], max));
    p[field] = data[field];
  }
  verify(p.level >= 1 && p.xp < xpFor(p.level) && inside(data));
  p.x = data.x;
  p.z = data.z;
  verify(Number.isFinite(data.hour) && data.hour >= 0 && data.hour < 24);
  p.hour = data.hour;
  const list = (field, max, fn, exact = false) => {
    const items = data[field];
    verify(Array.isArray(items) && (exact ? items.length === max : items.length <= max) && items.every(fn));
    p[field] = structuredClone(items);
  };
  const book = (field, max) => {
    const value = data[field];
    verify(value && typeof value === 'object');
    // Unknown keys from a newer build are dropped. Missing ones start at zero.
    for (const k in p[field])
      if (k in value) {
        verify(num(value[k], max));
        p[field][k] = value[k];
      } else p[field][k] = 0;
  };
  list('stable', 3, (n) => num(n, 2));
  verify(new Set(p.stable).size === p.stable.length && p.stable.includes(p.mount));
  list('bag', 40, validItem);
  list('worn', 10, (item, i) => item === null || (validItem(item) && gear(item).slot === i), true);
  // Treasure used to suit nobody in particular. Now it is made for whoever found it.
  const owned = (item) => (item?.u && item.j === undefined && gear(item).slot !== 4 ? { ...item, j: p.job } : item);
  p.bag = p.bag.map(owned);
  p.worn = p.worn.map(owned);
  // Heroes from before there was a choice keep the body they had.
  p.woman = data.woman ?? usually(p.race);
  verify(typeof p.woman === 'boolean');
  // Seconds of weariness left after a bargain with the angel. Older saves know nothing of it.
  const weary = data.weary ?? 0;
  verify(num(weary, 600));
  p.weary = weary;
  // The lands uncovered so far. An empty chart is drawn again from level and quests.
  p.chart = data.chart ?? '';
  verify(validChart(p.chart));
  list('pets', 5, (n) => num(n, 10), true);
  // Quests are append-only, so an older save simply has a shorter list.
  verify(Array.isArray(data.quests) && data.quests.length >= 18 && data.quests.length <= needs.length);
  data.quests.forEach((n, i) => verify(num(n, needs[i], -2)));
  p.quests = needs.map((_, i) => data.quests[i] ?? -1);
  list('chests', 18, (n) => num(n, 17));
  verify(new Set(p.chests).size === p.chests.length);
  verify(num(data.pet, 4, -1) && (data.pet === -1 || (p.job === 1 && p.pets[data.pet] > 0)));
  p.pet = data.pet;
  verify(data.corpse === null || (data.corpse && inside(data.corpse)));
  if (data.corpse) p.corpse = { x: data.corpse.x, z: data.corpse.z };
  verify(data.talents && typeof data.talents === 'object' && !Array.isArray(data.talents));
  p.talents = { ...data.talents };
  verify(validTalents(p));
  book('mats', 1e6);
  book('goods', 1e6);
  book('skill', 100);
  book('tally', 1e9);
  const known = new Set(feats.map((f) => f.id));
  list('feats', 200, (id) => typeof id === 'string');
  p.feats = [...new Set(p.feats)].filter((id) => known.has(id));
  verify(typeof data.riding === 'boolean' && Number.isFinite(data.hp) && Number.isFinite(data.mana));
  const s = stats(p);
  verify(data.hp > 0 && data.hp <= 1e5 && data.mana >= 0 && data.mana <= 1e5);
  // Maxima move whenever the game is rebalanced. Nobody keeps more than today's.
  p.hp = Math.min(data.hp, s.health);
  p.mana = Math.min(data.mana, s.mana);
  p.riding = data.riding && !p.corpse;
  return p;
}
// Use the exact stored hero as its revision. This also covers older saves and
// avoids invalidating another tab just because an unchanged hero was autosaved.
// Track the session object, never the temporary landing position used in flight.
const revisions = new WeakMap();
const conflicts = new WeakSet();
function readRoster() {
  const rows = JSON.parse(localStorage.getItem(key) ?? '[]');
  verify(Array.isArray(rows));
  return rows;
}
export function roster() {
  try {
    return readRoster().flatMap((data) => {
      try {
        const hero = restore(data);
        revisions.set(hero, JSON.stringify(data));
        return [hero];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}
export const saveConflict = (hero) => conflicts.has(hero);
export function saveWarning(hero) {
  return saveConflict(hero)
    ? 'This hero changed in another tab. Export this session before reloading to keep both versions.'
    : 'Storage unavailable. Export your save before leaving.';
}
export function store(hero, { snapshot = hero, replacing = hero } = {}) {
  conflicts.delete(hero);
  try {
    const rows = readRoster();
    const current = rows.find((row) => row?.seed === hero.seed);
    // A confirmed import can replace only the revision shown in its prompt.
    if (JSON.stringify(current) !== revisions.get(replacing)) {
      conflicts.add(hero);
      return false;
    }
    const others = rows.filter((row) => row?.seed !== hero.seed);
    localStorage.setItem(key, JSON.stringify([snapshot, ...others]));
    revisions.set(hero, JSON.stringify(snapshot));
    return true;
  } catch {
    return false;
  }
}
export function download(p) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Embervale-' + p.name + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export async function upload(file) {
  verify(file && file.size > 0 && file.size < 100000);
  const data = await file.text();
  let parsed;
  try {
    parsed = JSON.parse(data);
  } catch {
    verify(false);
  }
  return restore(parsed);
}
