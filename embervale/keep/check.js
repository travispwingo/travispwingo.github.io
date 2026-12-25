// Read a lifted hero forgivingly. Whatever this version of the game does not know, one item, one quest, one
// place, is set aside in `hero.aside` word for word and written back with him, and every later reading tries
// to put it back. A hero is refused only when his name, his race or his class cannot be read.
//
// Nothing here knows the game. It is told through `rules`, and what is not told is checked for its shape
// alone:
//   cap                   the highest level this version can play
//   need(level)           the experience of one level
//   full(hero)            { health, mana } at their best
//   item(o)               the slot an item belongs to, or -1 when it is not known
//   mine(o, hero)         an item as it is worn today, for things that older versions wrote down with less
//   quests                how far each of the numbered quests goes
//   talents(hero)         whether his talents can be learned at his level
//   stand(place)          null when one can stand there, or the nearest place where one can
//   mounts, companions, chests   how many there are
//   mats, goods, skill, tally, feats   the words that are known
//   lists                 { 'story.arcs': (x) => boolean, ... } for every list whose entries can be unknown
import { sum } from './slots.js';
import { blank, validTile, joined } from './lifts.js';
export const validName = (s) => typeof s === 'string' && /^[\p{L}][\p{L} ’'-]{1,15}$/u.test(s);
const ROOM = 40;
const plain = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
// Whether something is a list where a list belongs, and a block where a block belongs.
const alike = (x, empty) => (Array.isArray(empty) ? Array.isArray(x) : !plain(empty) || plain(x));
const whole = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
const between = (n, low, high) => Number.isFinite(n) && n >= low && n <= high;
const bounds = {
  seed: [0, 4294967295],
  coin: [0, 1e9],
  xp: [0, 1e9],
  fish: [0, 1e6],
  fishing: [0, 100],
  potions: [0, 1e6],
  command: [0, 2],
  hearth: [0, 5],
  rested: [0, 1e5],
  weary: [0, 600],
  seen: [0, 1e13],
  gen: [0, 1e6],
  lands: [1, 1e6],
  made: [0, 1e11],
  played: [0, 1e10],
};
// Read what stands at 'story.arcs' or 'bag'.
const at = (hero, path) => path.split('.').reduce((o, k) => o?.[k], hero);

export function check(lifted, rules = {}) {
  if (!validName(lifted.name)) return { broken: 'name' };
  for (const [field, many] of [
    ['race', rules.races ?? 4],
    ['job', rules.jobs ?? 4],
  ]) {
    if (!whole(lifted[field], 0, 99)) return { broken: field };
    if (lifted[field] >= many) return { newer: true };
  }
  const cap = rules.cap ?? 50;
  // Stronger than anybody can be here: he has played a later version, and is left as he is.
  if (whole(lifted.level, cap + 1, 99)) return { newer: true };

  const hero = structuredClone(lifted),
    base = blank(hero),
    notes = [],
    note = (where, why) => notes.push({ where, why });
  const waiting = Array.isArray(hero.aside)
    ? hero.aside.filter((x) => Array.isArray(x) && typeof x[0] === 'string')
    : [];
  hero.aside = [];
  const before = new Set(waiting.map((x) => JSON.stringify(x)));
  const aside = (where, what) => {
    hero.aside.push([where, what]);
    if (!before.has(JSON.stringify([where, what]))) note(where, 'aside');
  };
  const waitingAt = (where) => {
    const mine = waiting.filter((x) => x[0] === where || x[0].startsWith(where + '.'));
    for (const x of mine) waiting.splice(waiting.indexOf(x), 1);
    return mine;
  };
  const named = typeof hero.id === 'string' && /^[\w:-]{1,60}$/.test(hero.id);
  if (!named) hero.id = 'v3-' + sum(JSON.stringify(lifted));

  // ——— Plain numbers ———
  for (const [field, [low, high]] of Object.entries(bounds)) {
    const n = hero[field];
    if (whole(n, low, high)) continue;
    if (Number.isFinite(n)) {
      hero[field] = Math.round(Math.max(low, Math.min(high, n)));
      if (hero[field] !== Math.round(n)) note(field, 'bounds');
    } else {
      aside(field, n);
      hero[field] = field === 'seed' ? parseInt(sum(hero.id), 36) : (base[field] ?? low);
    }
  }
  if (typeof hero.woman !== 'boolean') hero.woman = hero.race === 1;
  if (!between(hero.hour, 0, 23.9999)) hero.hour = 9;
  // A list that is no list and a block that is no block wait as a whole.
  for (const [field, empty] of Object.entries(base)) {
    if (!alike(hero[field], empty)) {
      aside(field, hero[field]);
      hero[field] = empty;
    } else if (plain(empty))
      for (const [k, part] of Object.entries(empty))
        if (hero[field][k] === undefined) hero[field][k] = part;
        else if (!alike(hero[field][k], part)) {
          aside(field + '.' + k, hero[field][k]);
          hero[field][k] = part;
        }
  }

  // ——— What he wears and carries ———
  const slotOf = (o) => (plain(o) ? (rules.item?.(o) ?? (Number.isInteger(o.s) ? o.s : 0)) : -1);
  const mine = (o) => rules.mine?.(o, hero) ?? o;
  const carried = hero.bag,
    worn = hero.worn;
  hero.bag = [];
  hero.worn = base.worn;
  // One way for everything he owns: on the body, into the bag, or aside until there is room or knowledge.
  const own = (o, where, slot) => {
    const fits = slotOf(o);
    if (fits < 0) return aside(where, o);
    if (slot === fits && !hero.worn[slot]) hero.worn[slot] = mine(o);
    else if (hero.bag.length < ROOM) hero.bag.push(mine(o));
    else aside('bag', o);
  };
  carried.forEach((o) => own(o, 'bag'));
  worn.forEach((o, slot) => o === null || o === undefined || own(o, 'worn.' + slot, slot));
  for (const [where, o] of [...waitingAt('worn'), ...waitingAt('bag')])
    own(o, where, Number(where.split('.')[1]));

  // ——— Numbers in a row ———
  const row = (field, long, fits, mend) => {
    const old = hero[field],
      line = base[field].slice(0, long);
    while (line.length < long) line.push(field === 'quests' ? -1 : 0);
    const first = [...line];
    const place = (n, i) => {
      if (n === undefined || n === null) return;
      if (i < long && fits(n, i)) line[i] = n;
      else if (i < long && Number.isFinite(n)) {
        line[i] = mend(n, i);
        note(field + '.' + i, 'bounds');
      } else if (n !== (field === 'quests' ? -1 : 0)) aside(field + '.' + i, n);
    };
    old.forEach(place);
    for (const [where, n] of waitingAt(field)) {
      const i = Number(where.split('.')[1]);
      if (i >= long || line[i] === first[i]) place(n, i);
    }
    hero[field] = line;
  };
  const far = rules.quests;
  row(
    'quests',
    far?.length ?? Math.max(66, hero.quests.length),
    (n, i) => whole(n, -2, far?.[i] ?? 1e6),
    (n, i) => Math.max(-2, Math.min(Math.round(n), far?.[i] ?? 1e6)),
  );
  row('pets', rules.companions ?? 5, (n) => whole(n, 0, 10), (n) => Math.max(0, Math.min(10, Math.round(n))));

  // ——— Lists without order: each entry is known, or waits ———
  const list = (field, fits) => {
    const good = [];
    for (const x of [...hero[field], ...waitingAt(field).map((w) => w[1])])
      if (!fits(x)) aside(field, x);
      else if (!good.includes(x)) good.push(x);
    hero[field] = good;
  };
  list('stable', (n) => whole(n, 0, (rules.mounts ?? 3) - 1));
  list('chests', (n) => whole(n, 0, (rules.chests ?? 18) - 1));
  list('found', (n) => whole(n, 0, 5));
  list('feats', (x) => typeof x === 'string' && (!rules.feats || rules.feats.includes(x)));
  // Nobody loses a horse to a damaged file. Whoever never had one starts without.
  if (!hero.stable.length && !(Array.isArray(lifted.stable) && !lifted.stable.length)) hero.stable = [0];
  if (!hero.stable.includes(hero.mount)) hero.mount = hero.stable[0] ?? 0;

  // ——— Goods and skills by name ———
  for (const [field, most] of [
    ['mats', 1e6],
    ['goods', 1e6],
    ['skill', 100],
    ['tally', 1e9],
  ]) {
    const known = rules[field] ?? Object.keys(base[field]),
      book = Object.fromEntries(known.map((k) => [k, 0]));
    const take = (k, n) => {
      if (n === 0) return;
      if (!known.includes(k) || !Number.isFinite(n)) return aside(field + '.' + k, n);
      const sumOf = field === 'skill' ? Math.max(book[k], n) : book[k] + n;
      book[k] = Math.round(Math.max(0, Math.min(most, sumOf)));
      if (book[k] !== sumOf) note(field + '.' + k, 'bounds');
    };
    for (const [k, n] of Object.entries(hero[field])) take(k, n);
    for (const [where, n] of waitingAt(field)) take(where.slice(field.length + 1), n);
    hero[field] = book;
  }

  // ——— Level, experience, health ———
  if (!whole(hero.level, 1, cap)) {
    // He was about as strong as what he wears.
    const guess = Math.max(1, ...[...hero.worn, ...hero.bag].map((o) => o?.l || 1));
    aside('level', hero.level);
    hero.level = Math.min(cap, Number.isFinite(hero.level) ? Math.max(1, Math.round(hero.level)) : guess);
  }
  const need = rules.need?.(hero.level) ?? Infinity;
  if (hero.xp >= need) {
    hero.xp = need - 1;
    note('xp', 'bounds');
  }
  // Talents stand or fall together. Whoever loses them has his points back.
  const [chosen] = waitingAt('talents');
  if (chosen && !Object.keys(hero.talents).length) hero.talents = chosen[1];
  else if (chosen) waiting.push(chosen);
  if (!plain(hero.talents) || (rules.talents && !rules.talents(hero))) {
    aside('talents', hero.talents);
    hero.talents = {};
  }

  // ——— Where he is ———
  const spot = (place) => {
    const good =
      plain(place) &&
      Number.isFinite(place.x) &&
      Number.isFinite(place.z) &&
      typeof place.space === 'string';
    const here = good ? { space: place.space, x: place.x, z: place.z } : { space: 'world', x: 0, z: 1 };
    const better = good ? rules.stand?.(here) : here;
    return better ?? here;
  };
  const place = spot(hero);
  if (place.space !== hero.space || place.x !== hero.x || place.z !== hero.z) {
    if (typeof hero.space === 'string' && !['world', 'h:barrow', 'h:forge', 'h:throne'].includes(hero.space))
      aside('place', { space: hero.space, x: hero.x, z: hero.z });
    Object.assign(hero, place);
    note('place', 'moved');
  }
  if (hero.corpse) {
    const body = spot(hero.corpse);
    // A body nobody can reach lies at his feet.
    hero.corpse = body.space === hero.corpse.space ? { ...hero.corpse, ...body } : { ...place };
  } else hero.corpse = null;
  hero.riding = hero.riding === true && !hero.corpse;
  if (!(whole(hero.pet, 0, hero.pets.length - 1) && hero.job === 1 && hero.pets[hero.pet] > 0)) hero.pet = -1;
  const best = rules.full?.(hero) ?? { health: Infinity, mana: Infinity };
  hero.hp = between(hero.hp, 1e-9, 1e9) ? Math.min(hero.hp, best.health) : Math.min(best.health, 100);
  hero.mana = between(hero.mana, 0, 1e9) ? Math.min(hero.mana, best.mana) : 0;

  // ——— The wide land ———
  if (typeof hero.bound !== 'string') hero.bound = 'h:' + hero.hearth + ':inn';
  if (!Array.isArray(hero.ward) && !plain(hero.ward)) hero.ward = null;
  const map = {};
  for (const [k, t] of [...Object.entries(hero.map), ...waitingAt('map').map(([w, t]) => [w.slice(4), t])])
    if (/^-?\d{1,3}:-?\d{1,3}$/.test(k) && validTile(t)) map[k] = map[k] ? joined(map[k], t) : t;
    else aside('map.' + k, t);
  hero.map = map;
  const cells = {};
  for (const [k, c] of [
    ...Object.entries(hero.world.cells),
    ...waitingAt('world.cells').map(([w, c]) => [w.slice(12), c]),
  ])
    if (/^\d{1,10}$/.test(k) && plain(c) && !cells[k]) cells[k] = c;
    else aside('world.cells.' + k, c);
  hero.world.cells = cells;
  // Stories, orders, places: whoever knows them says which entries he can read.
  for (const [path, fits] of Object.entries(rules.lists ?? {})) {
    const all = at(hero, path);
    if (!Array.isArray(all)) continue;
    const good = [];
    for (const x of [...all, ...waitingAt(path).map((w) => w[1])])
      if (!fits(x)) aside(path, x);
      else if (typeof x !== 'string' || !good.includes(x)) good.push(x);
    all.splice(0, all.length, ...good);
  }
  // What nobody asked for goes on waiting.
  hero.aside.push(...waiting);
  return { hero, notes };
}
