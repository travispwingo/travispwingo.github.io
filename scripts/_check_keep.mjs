// Nothing can be lost. How heroes are written down, read, lifted and packed.
//   node scripts/_check_keep.mjs                   everything, with stores that fail in every way
//   node scripts/_check_keep.mjs --old --import    only these sections
// The same in real browsers: _check_keep_pages.mjs.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { deflateRawSync, gzipSync } from 'node:zlib';
import { openSlots, seal, unseal, sum } from '../embervale/keep/slots.js';
import {
  lift,
  toHeart,
  fromHeart,
  rejoin,
  tile,
  uncovered,
  validTile,
  NOW,
} from '../embervale/keep/lifts.js';
import { check } from '../embervale/keep/check.js';
import { pack, unpack, inflate, fileName } from '../embervale/keep/file.js';
import { openVault } from '../embervale/keep/vault.js';
import { openStore, words, ROOM } from '../embervale/keep/store.js';
import { rules } from '../embervale/heroes.js';
import { newHero, restore } from '../embervale/save.js';
import { fromLegacy, gear, uniques } from '../embervale/items.js';
import { random } from '../embervale/realm.js';
import { LAST } from '../embervale/tables/climb.js';

const folder = new URL('./saves/', import.meta.url);
const files = readdirSync(folder)
  .filter((f) => f.endsWith('.json'))
  .map((name) => ({ name: name.slice(0, -5), text: readFileSync(new URL(name, folder), 'utf8') }));
const old = files.map((f) => ({ ...f, raw: JSON.parse(f.text) }));
const read = (raw) => {
  const up = lift(raw);
  assert(up.hero, 'cannot be lifted: ' + JSON.stringify(up));
  return check(up.hero, rules);
};
const sections = {};

// A store like the browser's, that can be full, cut its writes, keep nothing or refuse everything.
class Shelf {
  constructor(limit = 5e6) {
    this.rows = new Map();
    this.limit = limit;
  }
  get length() {
    return this.rows.size;
  }
  key(n) {
    return [...this.rows.keys()][n] ?? null;
  }
  getItem(k) {
    return this.rows.get(k) ?? null;
  }
  setItem(k, v) {
    if (this.cut !== undefined) return void this.rows.set(k, String(v).slice(0, this.cut));
    if (this.deaf) return;
    const size = [...this.rows].reduce(
      (n, [a, b]) => n + (a === k ? 0 : a.length + b.length),
      k.length + v.length,
    );
    if (size > this.limit) throw Object.assign(Error('full'), { name: 'QuotaExceededError' });
    this.rows.set(k, String(v));
  }
  removeItem(k) {
    this.rows.delete(k);
  }
}
// The large store as a list in memory, for everything that does not need a real browser.
function memory() {
  const heroes = new Map(),
    copies = [];
  let keys = 0;
  const row = (id) => heroes.get(id) ?? null;
  return {
    lost: null,
    rows: heroes,
    list: copies,
    heroes: async () => ({ ok: true, rows: [...heroes.values()] }),
    read: async (id) => ({ ok: true, row: row(id) }),
    async write(id, rev, body, at) {
      if (row(id)?.rev > rev) return { ok: false, why: 'another tab' };
      heroes.set(id, { id, rev, body, at });
      return { ok: true };
    },
    drop: async (id) => (heroes.delete(id), { ok: true }),
    async copy(kind, bodies, { at, old: list = null, saved = at }) {
      copies.unshift({ key: ++keys, kind, at, saved, bodies: structuredClone(bodies), old: list });
      return { ok: true, key: keys };
    },
    copies: async () => ({ ok: true, copies }),
    visit: async () => ({ ok: true }),
  };
}
const nowhere = () =>
  openVault({
    find() {
      throw Object.assign(Error('denied'), { name: 'SecurityError' });
    },
  });
const open = (shelf, vault = memory(), more = {}) =>
  openStore({ rules, area: () => shelf, vault, locks: null, Channel: null, ...more });
// Long enough for the large store to have finished.
const soon = () => new Promise((done) => setTimeout(done, 5));
const bare = ({ seen, ...hero }) => hero;

// ——— 1. Old files ———
sections.old = () => {
  assert.equal(old.length, 20);
  const kinds = new Set(old.map(({ raw }) => raw.race + ' ' + raw.job));
  assert.equal(kinds.size, 16, 'every race and every class');
  for (const { name, raw } of old) {
    const { hero, notes } = read(raw),
      p = toHeart(hero);
    const same = (field, a = raw[field], b = p[field]) => assert.deepEqual(b, a, name + ' · ' + field);
    assert.equal(hero.version, NOW);
    assert.deepEqual(hero.aside, [], name + ' · nothing is set aside');
    assert.deepEqual(notes.filter((n) => n.why !== 'moved'), [], name + ' · nothing is bent');
    const plain =
      'seed name race job level coin xp fish fishing potions mount stable riding chests pet pets ' +
      'command corpse hearth';
    plain.split(' ').forEach((field) => same(field));
    // He stands where he stood, or a step beside a wall that is there today.
    assert(Math.hypot(p.x - raw.x, p.z - raw.z) < 3, name + ' · place');
    if (raw.version === 1) {
      same('bag', raw.bag.map(fromLegacy));
      same('worn', [...raw.worn.map((n) => (n === null ? null : fromLegacy(n)))], p.worn.slice(0, 4));
      assert.deepEqual(p.worn[4], { s: 4, l: raw.level, q: 1, a: 0, w: raw.job }, 'a veteran gets a weapon');
      same('quests', raw.quests, p.quests.slice(0, 18));
      assert(p.quests.slice(18).every((n) => n === -1));
    } else {
      // Treasure is made for whoever found it; everything else is the same to the last mark of wear.
      const owned = (o) => (o?.u && o.j === undefined && uniques[o.u].s !== 4 ? { ...o, j: raw.job } : o);
      same('bag', raw.bag.map(owned));
      same('worn', raw.worn.map(owned));
      'quests talents mats goods skill tally feats rested hour'.split(' ').forEach((field) => same(field));
      same('chart', raw.chart ?? '');
      same('weary', raw.weary ?? 0);
    }
    same('woman', raw.woman ?? raw.race === 1);
    // Health was only ever lowered by a new balance of the game, never by reading.
    assert(p.hp === raw.hp || p.hp === rules.full(p).health, name + ' · health');
    // And the reader of the game as it stands says the same of every field it knows.
    const today = restore(raw);
    for (const field in today)
      if (!['version', 'x', 'z'].includes(field)) same(field + ' as read today', today[field], p[field]);
    // To the present shape and back, over and over, changes nothing.
    assert.deepEqual(fromHeart(toHeart(hero)), hero, name + ' · there and back');
    assert.deepEqual(read(JSON.parse(JSON.stringify(hero))).hero, hero, name + ' · read again');
  }
};

// ——— 2. Writes that are cut off ———
sections.cut = () => {
  let tries = 0;
  for (const { raw } of old) {
    const { hero } = read(raw),
      first = JSON.stringify(hero),
      second = JSON.stringify({ ...hero, coin: hero.coin + 1, played: 77 });
    const shelf = new Shelf(),
      slots = openSlots(shelf);
    for (const start of [1, 2]) {
      // Both slots take their turn at being the one that is cut.
      shelf.rows.clear();
      let rev = 0;
      for (let n = 0; n < start; n++) rev = slots.commit(hero.id, first, rev).rev;
      const before = new Map(shelf.rows),
        whole = seal(rev + 1, second).length;
      for (let n = 0; n <= whole; n++, tries++) {
        shelf.rows = new Map(before);
        shelf.cut = n;
        const done = slots.commit(hero.id, second, rev);
        shelf.cut = undefined;
        const left = slots.read(hero.id);
        assert.equal(left.body, n === whole ? second : first, 'cut after ' + n);
        assert.equal(done.ok, n === whole);
        // The next write goes over the wreck and not over the good one.
        if (n % 97 === 0) {
          assert(slots.commit(hero.id, second, left.rev).ok);
          assert.equal(slots.read(hero.id).body, second);
        }
      }
    }
  }
  // One wrong sign anywhere is noticed.
  const text = seal(7, JSON.stringify(old[0].raw));
  for (let n = 0; n < text.length; n++) {
    const hurt = text.slice(0, n) + (text[n] === '7' ? '8' : '7') + text.slice(n + 1);
    assert.equal(unseal(hurt), null, 'sign ' + n);
  }
  return tries + ' writes cut off';
};

// ——— 3. The one file ———
const blobOf = (text) => new Blob([text]);
const everyone = () => old.map(({ raw }) => read(raw).hero);
sections.file = async () => {
  const all = everyone(),
    settings = { options: '{"size":110}', 'volume.music': '40' };
  const blob = await pack(all, settings, new Date('2026-12-23T10:00:00Z')),
    head = JSON.parse(await blob.text());
  assert.equal(fileName(new Date(2026, 11, 3)), 'Embervale-2026-12-03.json');
  assert(head.gz && !head.plain && head.heroes.length === 20 && head.heroes[3].name === 'Brunhild Oath-Ax');
  const back = await unpack(blob);
  assert.deepEqual(back.rows, all);
  assert.deepEqual(back.settings, settings);
  // Where nothing can be packed the file is plain; where nothing can be unpacked it is opened by hand.
  const { CompressionStream: Press, DecompressionStream: Open } = globalThis;
  try {
    delete globalThis.CompressionStream;
    const plain = await pack(all, settings);
    assert(JSON.parse(await plain.text()).plain);
    assert.deepEqual((await unpack(plain)).rows, all);
    delete globalThis.DecompressionStream;
    assert.deepEqual((await unpack(blob)).rows, all, 'opened by hand');
    // A few bytes that would fill the memory are not opened to the end.
    const bomb = { ...head, gz: gzipSync(Buffer.alloc(40e6)).toString('base64') };
    assert.deepEqual(await unpack(blobOf(JSON.stringify(bomb))), { fault: 'big' });
    globalThis.DecompressionStream = Open;
    assert.deepEqual(await unpack(blobOf(JSON.stringify(bomb))), { fault: 'big' });
  } finally {
    Object.assign(globalThis, { CompressionStream: Press, DecompressionStream: Open });
  }
  const source = Buffer.from(JSON.stringify(all));
  for (const level of [0, 1, 6, 9])
    for (const strategy of [0, 2, 3, 4])
      assert.equal(
        Buffer.compare(Buffer.from(inflate(deflateRawSync(source, { level, strategy }))), source),
        0,
      );

  // Every file the game ever gave away, and the list as it lay in the browser.
  for (const { name, raw, text } of old) assert.deepEqual((await unpack(blobOf(text))).rows, [raw], name);
  assert.equal((await unpack(blobOf('\uFEFF' + old[0].text))).rows.length, 1);
  assert.equal((await unpack(blobOf(JSON.stringify(old.map((o) => o.raw))))).rows.length, 20);
  assert.equal((await unpack(blobOf(seal(4, old[6].text.trim())))).rows[0].name, 'Ushka');

  // What is not a save, is damaged or comes from tomorrow says so.
  const fault = async (text) => (await unpack(blobOf(text))).fault;
  assert.equal(await fault(''), 'empty');
  assert.equal(await fault('hello'), 'not a save');
  assert.equal(await fault('{"some":"thing"}'), 'not a save');
  assert.equal(await fault('[1,2]'), 'not a save');
  assert.equal(await fault('null'), 'not a save');
  assert.equal(await fault('x'.repeat(5000001)), 'big');
  assert.equal(await fault(JSON.stringify({ ...head, file: 2 })), 'newer');
  const packed = await blob.text();
  for (let n = 1; n < packed.length; n += 61)
    assert(
      ['damaged', 'not a save'].includes(await fault(packed.slice(0, n))),
      'a download that broke off at ' + n,
    );
  // A thousand single wrong bits: each is found, or it hit a part of the head that nobody needs.
  const bytes = Buffer.from(head.gz, 'base64'),
    dice = random(5);
  let found = 0;
  for (let n = 0; n < 1000; n++) {
    const hurt = Buffer.from(bytes),
      place = Math.floor(dice() * hurt.length);
    hurt[place] ^= 1 << Math.floor(dice() * 8);
    const got = await unpack(blobOf(JSON.stringify({ ...head, gz: hurt.toString('base64') })));
    if (got.fault) found++;
    else assert.deepEqual(got.rows, all, 'a wrong bit went through');
  }
  return found + ' of 1000 wrong bits found, the others harmless';
};

// ——— 4. Reading that forgives ———
sections.forgive = () => {
  const { raw } = old.find((o) => o.name.startsWith('18')),
    good = read(raw).hero;
  const relic = { c: 'kf83mz01qa', r: 2, d: 4 },
    ring = { u: 'moonring', j: 1 };
  const odd = structuredClone(good);
  odd.bag[3] = relic;
  odd.worn[8] = ring;
  odd.quests[70] = 3;
  odd.quests[2] = 'soon';
  odd.stable.push(7);
  odd.feats.push('sailor');
  odd.mats.starlily = 12;
  odd.goods.honey = 2;
  odd.skill.weaving = 41;
  odd.talents.z9 = 2;
  odd.map['4:-2'] = 'not a tile';
  odd.chests.push(44);
  odd.pets[5] = 3;
  odd.market = 'closed';
  odd.garden = { roses: 3 };
  odd.world.weather = 'rain';
  const first = read(odd);
  assert(first.hero, 'the hero is never refused');
  const { aside } = first.hero;
  const waits = Object.fromEntries(aside);
  assert.deepEqual(waits.bag, relic);
  assert.deepEqual(waits['worn.8'], ring);
  assert.equal(waits['quests.70'], 3);
  assert.equal(waits.stable, 7);
  assert.equal(waits['mats.starlily'], 12);
  assert.equal(waits['skill.weaving'], 41);
  assert.equal(waits['map.4:-2'], 'not a tile');
  assert.equal(waits.market, 'closed');
  assert.equal(first.hero.bag.length, 39);
  assert.deepEqual(first.hero.garden, { roses: 3 }, 'fields nobody knows stay where they are');
  assert.equal(first.hero.world.weather, 'rain');
  // What he had beside that is untouched.
  for (const k of ['coin', 'level', 'pet', 'stable', 'chests', 'map', 'found']) assert.deepEqual(
    first.hero[k],
    good[k],
    k,
  );
  // Saved and read again: the same things wait, nobody is told twice, and nothing doubles.
  const again = read(JSON.parse(JSON.stringify(first.hero)));
  assert.deepEqual(new Set(again.hero.aside.map(String)), new Set(aside.map(String)));
  assert.equal(again.hero.aside.length, aside.length);
  assert.deepEqual(again.notes, []);
  // A later version knows them, and everything is back in its place.
  const later = {
    ...rules,
    full: () => ({ health: 1e4, mana: 1e4 }),
    mounts: 8,
    chests: 60,
    companions: 6,
    item: (o) => (o.c ? 3 : o.u === 'moonring' ? 8 : rules.item(o)),
    mats: [...rules.mats, 'starlily'],
    goods: [...rules.goods, 'honey'],
    skill: [...rules.skill, 'weaving'],
    feats: [...rules.feats, 'sailor'],
    quests: [...rules.quests, ...Array(10).fill(5)],
    talents: (p) => !p.talents.z9 || p.talents.z9 === 2,
  };
  const home = check(lift(JSON.parse(JSON.stringify(first.hero))).hero, later).hero;
  assert(home.bag.some((o) => o.c === relic.c));
  assert.deepEqual(home.worn[8], ring);
  assert.equal(home.quests[70], 3);
  assert(home.stable.includes(7) && home.chests.includes(44) && home.feats.includes('sailor'));
  assert.equal(home.mats.starlily, 12);
  assert.equal(home.skill.weaving, 41);
  assert.equal(home.pets[5], 3);
  assert.equal(home.talents.z9, 2, 'talents came back together');
  assert.deepEqual(home.aside.map((x) => x[0]).sort(), ['map.4:-2', 'market', 'quests.2']);

  // A full bag loses nothing either: what has no room waits for it.
  const heavy = structuredClone(good);
  heavy.bag.push({ u: 'rime', j: 1 }, { u: 'witch', j: 1 });
  const packed = read(heavy).hero;
  assert.equal(packed.bag.length, 40);
  assert.equal(packed.aside.length, 2);
  packed.bag.length = 38;
  assert.equal(read(packed).hero.bag.length, 40);
  assert.equal(read(packed).hero.aside.length, 0);

  // Every field, each with every kind of nonsense: he always comes back, or says in one word why he cannot.
  const nonsense = [
    null,
    undefined,
    NaN,
    Infinity,
    -1,
    0.5,
    1e99,
    '',
    'x',
    [],
    [null],
    {},
    { a: 1 },
    true,
    [[[]]],
    '__proto__',
  ];
  let tried = 0;
  for (const field of [...Object.keys(good), '__proto__', 'constructor'])
    for (const bad of nonsense) {
      const hero = JSON.parse(JSON.stringify(good));
      hero[field] = bad;
      tried++;
      const up = lift(hero),
        got = up.hero ? check(up.hero, rules) : up;
      if (['name', 'race', 'job', 'version'].includes(field) && !got.hero) continue;
      assert(got.hero, field + ' = ' + String(bad));
      // Whatever came in, what comes out can be played by the rules of today.
      const { x, z, chart, ...p } = toHeart(got.hero);
      assert.doesNotThrow(() => restore({ ...p, x, z, chart, version: 2 }), field + ' = ' + String(bad));
      if (field !== 'bag') assert.equal(got.hero.bag.length, good.bag.length, field);
    }
  // Newer than this page: kindly refused, and not touched.
  assert.deepEqual(lift({ ...good, version: 4 }), { newer: true });
  for (const level of [LAST + 1, LAST + 7]) assert.deepEqual(check({ ...good, level }, rules), { newer: true });
  assert.deepEqual(check({ ...good, race: 5 }, rules), { newer: true });
  assert.deepEqual(lift('x'), { broken: 'nothing' });
  assert.deepEqual(lift({ name: 'A' }), { broken: 'version' });
  assert.equal(check({ ...good, name: '<b>x</b>' }, rules).broken, 'name');
  assert(validTile(tile(() => true)) && uncovered(tile((n) => n === 899), 899));
  return tried + ' fields with nonsense';
};

// ——— 5. The store, when all is well and when it is not ———
const KEY = 'embervale.heroes.1';
const young = (name, more = {}) => ({ ...newHero(name, 0, 0, 77), ...more });
// Write a list of version 2 the way the old game did.
const withOld = (rows, shelf = new Shelf()) => (shelf.setItem(KEY, JSON.stringify(rows)), shelf);
const names = (store) => store.list().map((e) => e.name + (e.state === 'ready' ? '' : ' (' + e.state + ')'));
const clear = (why) =>
  assert(words[why]?.length === 2 && words[why].every((w) => w.length > 5), 'no words for ' + why);

sections.upgrade = async () => {
  const rows = [...old.map((o) => o.raw), { ...old[7].raw, seed: 9001, race: 'troll' }],
    shelf = withOld(rows),
    before = shelf.getItem(KEY),
    vault = memory();
  // A slow machine: every look at the clock finds it a little later.
  let clock = Date.now();
  const store = open(shelf, vault, { now: () => (clock += 7) });
  // He can be seen at once, before the large store has answered.
  assert.equal(store.list().length, 21);
  assert.equal(names(store).at(-1), 'Odrin (broken)');
  await store.ready;
  // Those with a date come by date. The others stay in the order in which they were played last.
  const undated = rows.slice(0, 20).filter((r) => !r.seen).map((r) => r.name),
    shown = names(store).filter((n) => undated.includes(n));
  assert.deepEqual(shown, undated.filter((n) => shown.includes(n)), 'who was played last stands first');
  const { rows: raw } = await unpack(store.raw(store.list().at(-1).id).blob);
  assert.deepEqual(raw, [rows[20]], 'the raw save of a hero nobody can read');
  assert.equal(shelf.getItem(KEY), before, 'the old list is never written');
  assert.equal(vault.list.find((c) => c.kind === 'upgrade').old, before, 'and lies in the vault as it was');
  assert.equal(vault.rows.size, 20);
  // The next visit finds the same heroes, once each.
  const next = open(shelf, vault);
  await next.ready;
  assert.deepEqual(names(next).sort(), names(store).sort());
  for (const { raw } of old) assert.deepEqual(bare(next.hero('v2-' + raw.seed)), bare(read(raw).hero));
  // Somebody opens an old page and plays there: nothing is overwritten, both evenings are here.
  const p = next.hero('v2-206');
  next.save({ ...p, coin: 500 });
  const later = structuredClone(rows);
  later[5].coin = 9999;
  withOld(later, shelf);
  const third = open(shelf, vault);
  await third.ready;
  const two = third.list().filter((e) => e.name === 'Thalen').map((e) => e.hero.coin).sort();
  assert.deepEqual(two, [500, 9999]);
  assert.equal(open(shelf, vault).list().length, 22, 'and is not found a third time');
  // No large store at all: he comes over all the same.
  const alone = open(withOld(rows), nowhere());
  await alone.ready;
  assert.equal(alone.list().length, 21);
  assert(alone.save({ ...alone.hero('v2-206'), coin: 1 }).ok);
  return '20 heroes of old and one nobody can read';
};

sections.trouble = async () => {
  const told = [],
    tell = (why) => (clear(why), told.push(why));
  // A second window. The later one to write is refused, and both evenings can be kept.
  {
    const shelf = new Shelf(),
      vault = memory(),
      one = open(shelf, vault, { tell }),
      hero = one.create(young('Aldric'));
    await one.ready;
    assert(one.save(hero, { important: true }).ok);
    const two = open(shelf, vault, { tell });
    await two.ready;
    assert(one.save({ ...hero, coin: 111 }).ok);
    const refused = two.save({ ...hero, coin: 222 });
    assert.deepEqual([refused.ok, refused.why], [false, 'another tab']);
    assert.deepEqual(told.splice(0), ['another tab']);
    assert(two.saveAsAnother({ ...hero, coin: 222 }).ok);
    const after = open(shelf, vault);
    assert.deepEqual(after.list().map((e) => e.hero.coin).sort(), [111, 222]);
    assert(one.save({ ...hero, coin: 112 }).ok, 'the first window goes on');
  }
  // A full browser, with and without the large store.
  for (const vault of [memory(), nowhere()]) {
    const shelf = new Shelf(),
      store = open(shelf, vault, { tell }),
      hero = store.create(young('Aldric'));
    await store.ready;
    store.save({ ...hero, coin: 10 });
    shelf.limit = 0;
    let said;
    for (let n = 0; n < 3; n++) {
      said = store.save({ ...hero, coin: 20 + n, chests: [1, 2, 3] });
      await soon();
    }
    if (vault.rows) {
      assert(said.ok, 'the large store is enough');
      assert.equal(JSON.parse(vault.rows.get(hero.id).body).coin, 22);
      assert.deepEqual(told.splice(0), ['full, but kept']);
    } else {
      assert.deepEqual(said, { ok: false, why: 'full' });
      assert.deepEqual(told.splice(0), ['full']);
      assert.equal(open(shelf, vault).list()[0].hero.coin, 10, 'the last good save is untouched');
      // He is still whole in this window, and goes into the file.
      assert.equal((await unpack((await store.file()).blob)).rows[0].coin, 22);
    }
    shelf.limit = 5e6;
    assert(store.save({ ...hero, coin: 30 }).ok);
    await soon();
    assert.equal(open(shelf, vault).list()[0].hero.coin, 30, 'and works again when there is room');
    told.length = 0;
  }
  // No room in either store, and somebody looks at the older copies between two saves. That such a look works
  // does not mean that there is room again.
  {
    const shelf = new Shelf(),
      vault = memory(),
      store = open(shelf, vault, { tell }),
      hero = store.create(young('Aldric'));
    await store.ready;
    assert(store.save({ ...hero, coin: 10 }, { important: true }).ok);
    await soon();
    const { write } = vault;
    shelf.limit = 0;
    vault.write = async () => ({ ok: false, why: 'full' });
    store.save({ ...hero, coin: 20, chests: [1, 2, 3] });
    await soon();
    await store.copies();
    assert.deepEqual(store.save({ ...hero, coin: 21, chests: [1, 2, 3] }), { ok: false, why: 'full' });
    await soon();
    assert.deepEqual(told.splice(0), ['full'], 'and it is said once');
    vault.write = write;
    store.save({ ...hero, coin: 22, chests: [1, 2, 3] });
    await soon();
    assert(store.save({ ...hero, coin: 23, chests: [1, 2, 3] }).ok, 'the large store has room again');
    await soon();
    assert.equal(JSON.parse(vault.rows.get(hero.id).body).coin, 23);
    told.length = 0;
  }
  // A browser that takes every write and keeps none.
  {
    const shelf = new Shelf();
    shelf.deaf = true;
    const store = open(shelf, nowhere(), { tell });
    await store.ready;
    assert.deepEqual(store.save(store.create(young('Aldric'))), { ok: false, why: 'not kept' });
    await soon();
    assert.deepEqual(told.splice(0), ['not kept']);
  }
  // Storage forbidden altogether: one can play, and take the hero home as a file.
  {
    const denied = () => {
      throw Error('denied');
    };
    const store = openStore({ rules, area: denied, vault: nowhere(), locks: null, Channel: null, tell });
    await store.ready;
    assert.deepEqual(told.splice(0), ['blocked']);
    const hero = store.create(young('Aldric', { coin: 5 }));
    assert.deepEqual(store.save(hero), { ok: false, why: 'blocked' });
    assert.equal((await unpack((await store.file()).blob)).rows[0].coin, 5);
    // The large store alone still works.
    const vault = memory(),
      half = openStore({ rules, area: denied, vault, locks: null, Channel: null, tell });
    await half.ready;
    assert(half.save(hero).ok);
    await soon();
    assert.deepEqual(told.splice(0), ['blocked, but kept']);
    const again = openStore({ rules, area: denied, vault, locks: null, Channel: null });
    await again.ready;
    assert.equal(again.list()[0].hero.coin, 5);
  }
  // Somebody cleans the browser while the game is open: everybody is put back, also those who are not played.
  {
    const shelf = withOld(old.map((o) => o.raw)),
      store = open(shelf, nowhere());
    await store.ready;
    shelf.rows.clear();
    const hero = store.hero('v2-318');
    assert(store.save({ ...hero, coin: 1 }).ok);
    assert.equal(open(shelf, nowhere()).list().length, 20);
  }
  // The quick store was wiped between two visits; then the large one was.
  {
    const shelf = withOld(old.map((o) => o.raw)),
      vault = memory();
    const store = open(shelf, vault);
    await store.ready;
    shelf.rows.clear();
    const back = open(shelf, vault);
    assert.equal(back.list().length, 0);
    assert.deepEqual(await back.ready, { changed: true, vault: true, quick: true });
    assert.equal(back.list().length, 20);
    vault.rows.clear();
    const again = open(shelf, vault);
    await again.ready;
    assert.equal(again.list().length, 20);
    assert.equal(vault.rows.size, 20);
  }
  // One slot damaged: the other. Both damaged: the large store. Nothing left: grey, and the raw text can be
  // had.
  {
    const shelf = new Shelf(),
      vault = memory(),
      store = open(shelf, vault),
      hero = store.create(young('Aldric'));
    await store.ready;
    for (let n = 1; n < 5; n++) store.save({ ...hero, coin: n }, { important: true });
    await soon();
    const slot = (s) => 'embervale.hero.' + hero.id + '.' + s;
    shelf.rows.set(slot('b'), shelf.getItem(slot('b')).slice(0, -9));
    assert.equal(open(shelf, nowhere()).list()[0].hero.coin, 3);
    shelf.rows.set(slot('a'), 'mice');
    const grey = open(shelf, nowhere());
    await grey.ready;
    assert.equal(grey.list()[0].state, 'broken');
    const inside = JSON.parse(await grey.raw(hero.id).blob.text());
    assert.equal(inside.raw[slot('a')], 'mice');
    assert(inside.raw[slot('b')].includes('Aldric'));
    const whole = open(shelf, vault);
    await whole.ready;
    assert.equal(whole.list()[0].hero.coin, 4);
  }
  // A number that is not a number never reaches the store, and a hero of a later version is never written
  // over.
  {
    const shelf = new Shelf(),
      store = open(shelf),
      hero = store.create(young('Aldric', { coin: 250 }));
    await store.ready;
    store.save(hero);
    store.save({ ...hero, coin: NaN, x: Infinity, mats: { ...hero.mats, herb0: NaN }, potions: 9 });
    const back = open(shelf).list()[0].hero;
    assert.deepEqual([back.coin, back.x, back.mats.herb0, back.potions], [250, 0, 0, 9]);
    const slot = 'embervale.hero.' + hero.id + '.a',
      text = seal(50, JSON.stringify({ version: 4, name: 'Aldric', id: hero.id }));
    shelf.setItem(slot, text);
    const later = open(shelf);
    await later.ready;
    assert.deepEqual(names(later), ['Aldric (newer)']);
    assert.deepEqual(later.save(hero), { ok: false, why: 'newer' });
    assert.equal(shelf.getItem(slot), text);
    assert((await (await later.file()).blob.text()).length > 100, 'and he travels in the file as he is');
    assert.equal((await unpack((await later.file()).blob)).rows[0].version, 4);
  }
};

sections.import = async () => {
  const shelf = new Shelf(),
    vault = memory(),
    store = open(shelf, vault);
  await store.ready;
  const make = (name, more) => store.create(young(name, more));
  const a = { ...make('Aldric'), level: 5, played: 900 },
    b = { ...make('Berta'), level: 9, played: 5000 },
    c = make('Corwin');
  for (const h of [a, b, c]) store.save(h);
  const { blob } = await store.file();
  // Time passes: Aldric goes on, Berta is lost to a mistake, Corwin rests, Dora is new.
  store.save({ ...a, level: 6, played: 1900 });
  store.save({ ...b, level: 2, played: 100 });
  const d = make('Dora');
  store.save(d);
  const seen = await store.look(blob),
    fates = Object.fromEntries(seen.rows.map((r) => [r.name, r.fate + ' ' + r.choice]));
  assert.deepEqual(fates, { Aldric: 'behind leave', Berta: 'ahead replace', Corwin: 'same leave' });
  assert.equal(seen.rows[0].here.level, 6);
  const state = () => Object.fromEntries(store.list().map((e) => [e.id, bare(e.hero)])),
    before = state();
  // Aldric is wanted beside the one who is here.
  seen.rows.find((r) => r.name === 'Aldric').choice = 'both';
  const done = await store.take(seen);
  assert(done.ok && done.ids.length === 2);
  assert.deepEqual(
    store.list().map((e) => e.name + e.hero.level).sort(),
    ['Aldric5', 'Aldric6', 'Berta9', 'Corwin1', 'Dora1'],
  );
  assert.equal(vault.list[0].kind, 'file');
  const fresh = open(shelf, vault);
  await fresh.ready;
  assert.equal(fresh.list().length, 5, 'and it lasts');
  assert((await store.undo()).ok);
  assert.deepEqual(state(), before, 'undone to the last field');
  assert(!store.canUndo);
  const after = open(shelf, vault);
  await after.ready;
  assert.equal(after.list().length, 4, 'and that lasts too');
  // What was here before an undo can be had back like any file.
  const copies = await store.copies(),
    undone = store.lookAt(copies.find((x) => x.kind === 'undo'));
  assert.equal(undone.rows.filter((r) => r.fate === 'ahead' || r.fate === 'new').length, 2);
  assert((await store.take(undone)).ok);
  assert.equal(store.list().length, 5);
  // A game that still runs with a hero whose place was taken by a file cannot write its older self over him.
  const play = store.list().find((e) => e.name === 'Corwin').hero,
    earlier = await store.look(await pack([{ ...play, coin: 77, played: 900 }]));
  await store.hold(play.id);
  assert((await store.take(earlier)).ok);
  assert.deepEqual(store.save({ ...play, coin: 5, played: 901 }), { ok: false, why: 'taken' });
  assert.equal(store.hero(play.id).coin, 77);
  assert.equal((await store.hold(play.id)).hero.coin, 77);
  assert(
    store.save({ ...play, coin: 78, played: 902 }).ok,
    'and once he is taken up again, he can be written',
  );
  assert((await store.undo()).ids.includes(play.id));
  assert.equal(store.save({ ...play, coin: 6, played: 903 }).why, 'taken');
  assert.equal(store.hero(play.id).coin, play.coin);
  store.release();
  // No room, and no large store: nothing at all changes.
  const small = new Shelf(),
    poor = open(small, nowhere());
  await poor.ready;
  poor.save(poor.create(young('Edda')));
  const old1 = new Map(small.rows);
  small.limit = [...small.rows].join('').length + 9000;
  const all = await poor.look(await pack(everyone()));
  assert.equal(all.rows.length, 20);
  assert.deepEqual(await poor.take(all), { ok: false, why: 'no room' });
  assert.deepEqual(names(poor), ['Edda']);
  assert.deepEqual(
    [...small.rows].filter(([k]) => /hero\./.test(k)),
    [...old1].filter(([k]) => /hero\./.test(k)),
  );
  // A hero inside twice comes in as two; one nobody can read does not stand in the way of the others.
  const odd = await store.look(
    blobOf(JSON.stringify([old[2].raw, old[2].raw, { ...old[3].raw, name: 7 }, { version: 9, name: 'Zed' }])),
  );
  assert.deepEqual(odd.rows.map((r) => r.state), ['ready', 'ready', 'broken', 'newer']);
  assert.equal((await store.take(odd)).ids.length, 2);
  assert.equal(store.list().filter((e) => e.name === 'Gorrak').length, 2);
  assert.deepEqual(await store.look(blobOf('{"version":9,"name":"Zed"}')), { fault: 'newer' });
  // The settings of a file made by hand do not reach the heroes, the old list or anything that is not text.
  const sly = {
    'heroes.1': '[]',
    'hero.x.a': '1|1|{}',
    lifted: '{}',
    'filed': '{}',
    '../x': 'a',
    time: 5,
    options: '{"size":90}',
  };
  const trap = await store.look(
    blobOf(JSON.stringify({ game: 'embervale', file: 1, plain: { heroes: [old[4].raw], settings: sly } })),
  ),
    keys = new Set(shelf.rows.keys());
  assert((await store.take(trap, { withSettings: true })).ok);
  const fresher = [...shelf.rows.keys()].filter(
    (k) => !keys.has(k) && !k.includes('.hero.' + trap.rows[0].hero.id),
  );
  assert.deepEqual(fresher, ['embervale.options']);
  for (const fault of ['empty', 'big', 'not a save', 'damaged', 'newer']) clear(fault);
  // Reminders: on the first evening, then after five hours of play or five days.
  let time = 1e12;
  const clock = open(new Shelf(), memory(), { now: () => time }),
    h = clock.create(young('Ida'));
  await clock.ready;
  clock.save(h);
  assert.equal(clock.reminder(h), null);
  assert.equal(clock.reminder({ ...h, played: 1800 }), 'first');
  clock.save({ ...h, played: 1800 });
  clock.filed();
  assert.equal(clock.reminder({ ...h, played: 1900 }), null);
  assert.equal(clock.reminder({ ...h, played: 1800 + 5 * 3600 }), 'again');
  time += 6 * 864e5;
  assert.equal(clock.reminder({ ...h, played: 1900 }), 'again');
};

// ——— 6. A hundred hours ———
// A hero who has walked 200 tiles of the map, changed 500 cells, owns 175 things and has lived through 30
// stories.
function veteran(tiles = 200, cells = 500, things = 175) {
  const dice = random(41),
    n = (most) => Math.floor(dice() * most);
  const hero = structuredClone(read(old.find((o) => o.name.startsWith('18')).raw).hero);
  // He follows roads for some hundred metres each and sees 38 metres to every side.
  const seen = new Map();
  let x = 0,
    z = 0,
    yaw = 0;
  while (seen.size < tiles || n(4)) {
    if (!n(30)) yaw += (dice() - 0.5) * 2.4;
    if (!n(900)) [x, z, yaw] = [n(9000) - 4500, n(9000) - 4500, dice() * 6.3];
    x += Math.sin(yaw) * 9;
    z += Math.cos(yaw) * 9;
    for (let a = -2; a <= 2; a++)
      for (let b = -2; b <= 2; b++) {
        if (a * a + b * b > 5) continue;
        const i = Math.floor((x + 90) / 18) + a,
          j = Math.floor((z + 270) / 18) + b,
          k = Math.floor(i / 30) + ':' + Math.floor(j / 30);
        if (!seen.has(k)) {
          if (seen.size >= tiles) continue;
          seen.set(k, new Set());
        }
        seen.get(k).add(((j % 30) + 30) % 30 * 30 + (((i % 30) + 30) % 30));
      }
  }
  for (const [k, set] of seen) hero.map[k] = tile(
    (s) => set.has(s) || (k === '0:0' && uncovered(hero.map['0:0'], s)),
  );
  hero.level = 20;
  hero.played = 360000;
  for (let i = 0; i < cells; i++) {
    const key = (32768 + n(200) - 100) * 65536 + 32768 + n(200) - 100,
      cell = {};
    if (n(3)) cell.g = { [n(60)]: hero.played + n(4000), [n(60)]: hero.played + n(4000) };
    if (!n(3)) cell.o = [n(9)];
    if (!n(3) || !Object.keys(cell).length) cell.d = ['g:' + n(33) + ':' + n(12)];
    hero.world.cells[key] = cell;
  }
  while (hero.store.length < things - 50) hero.store.push(
    { c: Array.from({ length: 10 }, () => n(36).toString(36)).join(''), r: 1, d: n(99) + 1 },
  );
  hero.known = Array.from({ length: 400 }, (_, i) => 'g:' + Math.floor(i / 12) + ':' + (i % 12));
  hero.world.pins = Object.fromEntries(Array.from({ length: 33 }, (_, i) => [i, 1]));
  const frames = 'toll-ford dry-well the-rival lost-bell millers-debt two-graves salt-road'.split(' ');
  hero.story.done = Array.from({ length: 27 }, (_, i) => [frames[i % 7], n(33), n(5), n(3), i * 9]);
  hero.story.arcs = [1, 2, 3].map(
    (i) => ({
      f: frames[i],
      g: n(33),
      n: n(40),
      who: [n(400), n(400)],
      k: ['scout', 'slay', 'hear'],
      t: 0,
      i: 2,
      c: -1,
      p: 4,
      from: 7,
    }),
  );
  hero.story.seen = Object.fromEntries(
    Array.from({ length: 120 }, (_, i) => ['errand-' + i, [n(4), n(290)]]),
  );
  hero.story.people = Object.fromEntries(
    Array.from({ length: 200 }, (_, i) => [i * 7, [n(5), n(290), n(3)]]),
  );
  hero.crafts.known = Array.from({ length: 60 }, (_, i) => 'pattern-' + i);
  hero.market = Array.from(
    { length: 60 },
    (_, i) => ['g:' + n(33) + ':0', ['charcoal', 'linen', 'honey'][i % 3], n(40) - 20, n(290)],
  );
  return hero;
}
sections.hours = async () => {
  const hero = veteran();
  assert.equal(Object.keys(hero.map).length, 200);
  assert.equal(hero.worn.length + hero.bag.length + hero.store.length, 175);
  const shelf = new Shelf(),
    vault = memory(),
    store = open(shelf, vault);
  await store.ready;
  const read1 = check(lift(hero).hero, rules).hero;
  assert(store.save(read1, { important: true }).ok);
  await soon();
  const slot = shelf.getItem('embervale.hero.' + hero.id + '.a').length,
    file = (await store.file()).blob.size;
  assert(slot < 100000, slot + ' signs in the quick store');
  assert(file < 40 * 1024, file + ' bytes in the file');
  assert.deepEqual(bare(open(shelf, vault).hero(hero.id)), bare(read1));
  // Three times as far: the quick store stays small, the far parts lie in the large one, and he comes back
  // whole.
  const giant = check(lift(veteran(640, 1500)).hero, rules).hero;
  giant.id = 'giant';
  store.save(giant, { important: true });
  await soon();
  store.save({ ...giant, coin: 1 });
  const near = store.hero('giant');
  const small = shelf.getItem('embervale.hero.giant.b').length;
  assert(small <= ROOM + 100, small + ' signs of a giant');
  const back = open(shelf, vault);
  await back.ready;
  assert.deepEqual(bare(back.hero('giant')), bare(near));
  assert.equal(Object.keys(back.hero('giant').map).length, 640);
  // The large store does not answer today. He plays on with what is near, and tomorrow both halves are one
  // again.
  const today = open(shelf, nowhere());
  await today.ready;
  const half = today.hero('giant');
  assert(Object.keys(half.map).length < 640);
  half.map['0:0'] = tile(() => true);
  half.map['300:300'] = tile((n) => n < 9);
  assert(today.save({ ...half, coin: 777 }).ok);
  const tomorrow = open(shelf, vault);
  await tomorrow.ready;
  const whole = tomorrow.hero('giant');
  assert.equal(whole.coin, 777);
  assert.equal(Object.keys(whole.map).length, 641);
  assert(uncovered(whole.map['0:0'], 899));
  assert.deepEqual(Object.keys(whole.world.cells).length, Object.keys(giant.world.cells).length);
  assert(!whole.far);
  const packed = (file / 1024).toFixed(1);
  return Math.round(slot / 1000) + ',000 signs in the quick store, ' + packed + ' KB in the file';
};

// ——— Run ———
const wanted = process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => a.slice(2));
for (const [name, run] of Object.entries(sections)) {
  if (wanted.length && !wanted.includes(name)) continue;
  const from = performance.now(),
    said = await run();
  console.log(
    name.padEnd(9) + 'passed' + (said ? ' · ' + said : '') + ' · ' + Math.round(
      performance.now() - from,
    ) + ' ms',
  );
}
