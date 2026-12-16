import { inside, stats, xpFor } from './realm.js';
const key = 'embervale.heroes.1';
export const validName = (s) => typeof s === 'string' && /^[\p{L}][\p{L} ’'-]{1,15}$/u.test(s);
export function newHero(name, race, job, seed = crypto.getRandomValues(new Uint32Array(1))[0]) {
  const p = {
    version: 1,
    seed,
    name,
    race,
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
    worn: [null, null, null, null],
    bag: [0],
    chests: [],
    quests: Array(18).fill(-1),
    pet: job === 1 ? 0 : -1,
    pets: [job === 1 ? 1 : 0, 0, 0, 0, 0],
    command: 0,
    corpse: null,
    hearth: 0,
  };
  p.hp = stats(p).health;
  p.mana = stats(p).mana;
  return p;
}
function verify(ok) {
  if (!ok) throw Error('Invalid Embervale save file. No progress was changed.');
}
export function restore(data) {
  verify(data && data.version === 1 && validName(data.name));
  const num = (value, max, min = 0) => Number.isInteger(value) && value >= min && value <= max;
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
  })) {
    verify(num(data[field], max));
    p[field] = data[field];
  }
  verify(p.level >= 1 && p.xp < xpFor(p.level) && inside(data));
  p.x = data.x;
  p.z = data.z;
  const list = (field, max, fn, exact = false) => {
    const items = data[field];
    verify(Array.isArray(items) && (exact ? items.length === max : items.length <= max) && items.every(fn));
    p[field] = items.slice();
  };
  list('stable', 3, (n) => num(n, 2));
  verify(new Set(p.stable).size === p.stable.length && p.stable.includes(p.mount));
  list('bag', 40, (n) => num(n, 79));
  list('worn', 4, (n, i) => n === null || (num(n, 79) && n % 4 === i), true);
  list('pets', 5, (n) => num(n, 10), true);
  list('quests', 18, (n, i) => num(n, [3, 4, 1][i % 3], -2), true);
  list('chests', 18, (n) => num(n, 17));
  verify(new Set(p.chests).size === p.chests.length);
  verify(num(data.pet, 4, -1) && (data.pet === -1 || (p.job === 1 && p.pets[data.pet] > 0)));
  p.pet = data.pet;
  verify(data.corpse === null || (data.corpse && inside(data.corpse)));
  if (data.corpse) p.corpse = { x: data.corpse.x, z: data.corpse.z };
  verify(typeof data.riding === 'boolean' && Number.isFinite(data.hp) && Number.isFinite(data.mana));
  const s = stats(p);
  verify(data.hp > 0 && data.hp <= s.health && data.mana >= 0 && data.mana <= s.mana);
  p.hp = data.hp;
  p.mana = data.mana;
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
