// Where heroes are kept, and the only door to them. The quick store (localStorage, two slots each) is written
// every few seconds, the large one (IndexedDB) every minute and whenever something important happened, and
// one file holds all of it when the player asks. Each of them can fail alone, and then the others go on and
// the player is told.
//
// Heroes come in and go out as records of the present version; lifts.js says what is in them. Nothing here
// touches the page, and everything that belongs to a browser can be handed in, so each failure can be tried
// in a test.
import { sum, openSlots } from './slots.js';
import { openVault } from './vault.js';
import { lift, rejoin, newId } from './lifts.js';
import { check } from './check.js';
import { pack, packRaw, unpack, fileName } from './file.js';

const MINUTE = 6e4,
  HOUR = 36e5,
  DAY = 864e5;
// The most signs one hero may take in the quick store. The far parts of a larger map stay in the large one.
export const ROOM = 95000;

// What the player reads when something goes wrong: what happened, what is safe, what to do.
export const words = {
  full: [
    'This browser is full',
    'Your hero could not be saved here. Download a copy now, then free some space.',
  ],
  'full, but kept': [
    'Little room left',
    'This browser is nearly full. Your hero is still safe, but download a copy soon.',
  ],
  'not kept': [
    'Nothing was kept',
    'This browser threw the save away. Download a copy now, so that nothing is lost.',
  ],
  blocked: [
    'No saving here',
    'It does not let the game save. You can play, but download a copy before you leave.',
  ],
  'blocked, but kept': [
    'One store is closed',
    'Your hero is saved, but only in one place. Download a copy now and then.',
  ],
  'another tab': [
    'Changed elsewhere',
    'This hero went on in another window. Nothing you did here is lost: keep both, or download a copy.',
  ],
  playing: ['Already playing', 'You are playing this hero in another window.'],
  taken: ['Now played elsewhere', 'You went on in another window. This window saved your hero and stopped.'],
  empty: ['Nothing inside', 'This file is empty. Nothing here was changed.'],
  big: ['Too large', 'This file is far too large for a save. Nothing here was changed.'],
  'not a save': ['Not one of ours', 'This is not a save of Embervale. Nothing here was changed.'],
  damaged: [
    'The file is damaged',
    'A part of it is missing or broken. Try the download again, or an older file. Nothing here was changed.',
  ],
  newer: [
    'From a newer version',
    'Reload the page to get the newest Embervale, then try again. Nothing here was changed.',
  ],
  'no room': [
    'No room for them',
    'This browser is full, so nothing was changed. Free some space and try again.',
  ],
};
const summary = ({ name, race, job, level, played, woman, space, x, z }) => ({
  name,
  race,
  job,
  level,
  played,
  woman,
  space,
  x,
  z,
});
// Who has come further? More than 0 when a has.
function further(a, b) {
  const done = (p) => p.quests.filter((n) => n === -2).length;
  for (const of of [(p) => p.played, (p) => p.level, (p) => p.xp, done, (p) => p.seen])
    if (of(a) !== of(b)) return of(a) - of(b);
  return 0;
}
// The same hero, whenever he was saved.
const same = (a, b) => JSON.stringify({ ...a, seen: 0 }) === JSON.stringify({ ...b, seen: 0 });

export function openStore({
  rules = {},
  prefix = 'embervale',
  area = () => globalThis.localStorage,
  vault = openVault({ name: prefix + '-vault' }),
  locks = globalThis.navigator?.locks,
  Channel = globalThis.BroadcastChannel,
  now = Date.now,
  // Called with a key of `words` when something goes wrong, once until it is well again.
  tell = () => {},
} = {}) {
  const old = prefix + '.heroes.1',
    entries = new Map(),
    // Heroes whom a game on this page may not write any more: another window has them, or a file took their
    // place.
    gone = new Set();
  let quick = null,
    slots = null,
    trouble = null,
    // What the last file changed, for as long as it can be undone.
    last = null;
  try {
    quick = area();
    // Some browsers hand out a store that refuses the first question.
    quick.getItem(old);
    slots = openSlots(quick, prefix + '.hero.');
  } catch {
    quick = null;
  }
  const readNote = (name) => {
    try {
      return JSON.parse(quick.getItem(prefix + '.' + name)) ?? {};
    } catch {
      return {};
    }
  };
  const writeNote = (name, value) => {
    try {
      quick.setItem(prefix + '.' + name, JSON.stringify(value));
    } catch {}
  };
  function report(kind) {
    if (kind === trouble) return;
    trouble = kind;
    if (kind) tell(kind);
  }

  // ——— Reading ———
  function judge(raw) {
    const up = lift(raw);
    return up.hero ? check(up.hero, rules) : up;
  }
  // `raw` is what a player can download when a hero cannot be read.
  function entry(id, data, raw, rev, from) {
    const got = judge(data),
      state = got.hero ? 'ready' : got.newer ? 'newer' : 'broken';
    if (got.hero) got.hero.id = id;
    return {
      id,
      state,
      raw,
      // His latest number, and the number this page last read from the quick store or wrote there.
      rev,
      seen: from === 'quick' ? rev : 0,
      from,
      name: typeof data?.name === 'string' ? data.name.slice(0, 16) : '',
      body: got.hero ? JSON.stringify(got.hero) : null,
      far: !!got.hero?.far,
      notes: got.notes ?? [],
      // When the large store was last written, and with what.
      kept: 0,
      safe: null,
    };
  }
  const parsed = (text) => {
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  };
  function readQuick(id) {
    const got = slots.read(id),
      e = entry(id, got && parsed(got.body), slots.raw(id), got?.rev ?? 0, 'quick');
    if (got) e.near = got.body;
    return e;
  }
  // The list of version 2 is read and never written. A hero from it is the hero of that number here, unless
  // he was played on in an old page since he came over: then both are shown, because both are somebody's
  // evening.
  function readOld() {
    let text = null;
    try {
      text = quick.getItem(old);
    } catch {}
    if (!text) return [];
    const rows = parsed(text);
    if (!Array.isArray(rows)) return [entry('old', null, { [old]: text }, 0, 'old')];
    const lifted = readNote('lifted');
    return rows.flatMap((row, n) => {
      const mark = sum(JSON.stringify(row)),
        id = 'v2-' + (row?.seed ?? 'row' + n);
      let as = id;
      if (entries.has(id)) {
        if (!lifted[id] || lifted[id] === mark) return [];
        as = id + '-' + mark;
        if (lifted[as] || entries.has(as)) return [];
      } else if (lifted[id] === mark) return [];
      const e = entry(as, row, { [old]: JSON.stringify([row]) }, 0, 'old');
      return [Object.assign(e, { mark })];
    });
  }
  function readAll() {
    if (!quick) return;
    try {
      for (const id of slots.ids()) {
        const has = entries.get(id);
        if (!has || has.near !== slots.read(id)?.body) entries.set(id, { ...has, ...readQuick(id) });
      }
      for (const e of readOld()) entries.set(e.id, e);
    } catch {
      quick = null;
    }
  }
  readAll();

  // ——— Writing ———
  // One number that is not a number must never reach a store. The last good one stands in for it.
  const lame = (n) => typeof n === 'number' && !Number.isFinite(n);
  function mend(hero, before) {
    const whole = { ...hero };
    for (const [k, v] of Object.entries(whole))
      if (lame(v)) whole[k] = before?.[k];
      else if (v && typeof v === 'object' && Object.values(v).some(lame)) {
        whole[k] = Array.isArray(v) ? [...v] : { ...v };
        for (const i in v) if (lame(v[i])) whole[k][i] = before?.[k]?.[i] ?? 0;
      }
    return whole;
  }
  // Whatever has come back since is no longer a change of the world.
  function tidy(hero) {
    const cells = {};
    for (const [k, cell] of Object.entries(hero.world.cells)) {
      const { g, ...rest } = cell,
        gone = Object.entries(g ?? {}).filter(([, until]) => until > hero.played);
      if (gone.length) rest.g = gone.length === Object.keys(g).length ? g : Object.fromEntries(gone);
      if (Object.keys(rest).length) cells[k] = rest;
    }
    return { ...hero, world: { ...hero.world, cells } };
  }
  // What goes into the quick store: all of him, or without the far tiles and cells that the large one surely
  // has.
  function near(e, hero, body) {
    if (body.length <= ROOM || !e.safe) return body;
    const safe = JSON.parse(e.safe),
      thin = {
        ...hero,
        far: true,
        map: { ...hero.map },
        world: { ...hero.world, cells: { ...hero.world.cells } },
      };
    const away = (x, z) => Math.hypot(x - hero.x, z - hero.z);
    const spare = [
      ...Object.keys(hero.map)
        .filter((k) => safe.map[k] === hero.map[k])
        .map((k) => {
          const [tx, tz] = k.split(':').map(Number);
          return [away(tx * 540 + 180, tz * 540), k.length + 156, thin.map, k];
        }),
      ...Object.entries(hero.world.cells)
        .map(([k, c]) => [k, JSON.stringify(c)])
        .filter(([k, c]) => c === JSON.stringify(safe.world.cells[k]))
        .map(([k, c]) => {
          const cx = Math.floor(k / 65536) - 32768,
            cz = (k % 65536) - 32768;
          return [away(cx * 60 - 60, cz * 60 - 240), k.length + c.length + 4, thin.world.cells, k];
        }),
    ].sort((a, b) => b[0] - a[0]);
    let over = body.length + 20 - ROOM;
    for (const [, size, from, k] of spare) {
      if (over <= 0) break;
      delete from[k];
      over -= size;
    }
    return JSON.stringify(thin);
  }
  // Into the large store, one after another. Whoever waits behind a running write is replaced by his newer
  // self.
  async function keepSafe(e) {
    if (e.writing) return (e.again = true), e.writing;
    e.kept = now();
    e.writing = (async () => {
      const { rev } = e;
      let { body } = e;
      if (e.far) {
        // The far half was not here when he was read. Never write over it.
        const got = await vault.read(e.id);
        if (got.ok && got.row) body = JSON.stringify(rejoin(JSON.parse(body), JSON.parse(got.row.body)));
      }
      const done = await vault.write(e.id, rev, body, now());
      if (done.ok) e.safe = body;
      e.unsafe = !done.ok;
      return done;
    })();
    const done = await e.writing;
    e.writing = null;
    if (e.again) {
      e.again = false;
      return keepSafe(e);
    }
    if (!done.ok && done.why === 'another tab') report(e.quick ? trouble : done.why);
    else if (!done.ok) report(e.quick ? 'blocked, but kept' : e.why);
    else if (done.ok && !e.quick) report(e.why === 'blocked' ? 'blocked, but kept' : 'full, but kept');
    else if (done.ok) report(null);
    return done;
  }
  // Everything vanished under our hands: the player cleaned his browser while the game was open. Put it all
  // back.
  function putBack() {
    for (const e of entries.values())
      if (e.state === 'ready' && !gone.has(e.id) && !slots.read(e.id)) {
        if (slots.commit(e.id, e.body, 0, e.rev).ok) Object.assign(e, { near: e.body, seen: e.rev });
        keepSafe(e);
      }
  }
  function write(e, hero, important) {
    const rev = Math.max(e.rev, e.seen, e.vaultRev ?? 0) + 1,
      body = JSON.stringify(hero);
    const known = e.seen > 0;
    let done = { ok: false, why: 'blocked' };
    if (quick) {
      const part = near(e, hero, body);
      done = slots.commit(e.id, part, e.seen, rev);
      if (done.ok) Object.assign(e, { near: part, seen: rev });
    }
    if (done.why === 'another tab') {
      report('another tab');
      return { ok: false, why: 'another tab' };
    }
    Object.assign(e, { rev, body, state: 'ready', quick: done.ok, why: done.why });
    if (done.ok) e.from = 'quick';
    if (done.fresh && known) putBack();
    if (important || !done.ok || now() - e.kept >= MINUTE) keepSafe(e);
    // The large store alone will do, as long as it has not failed as well.
    return done.ok || !(vault.lost || e.unsafe) ? { ok: true } : { ok: false, why: done.why };
  }

  // Version 2 did not write down when a hero was saved. Then it is now, when he comes to this browser, and
  // who stood further up in the list is a little later: the last one played stays the first.
  const dated = (hero, time) => ({ ...hero, seen: hero.seen || time });

  // ——— The start of a visit ———
  async function begin() {
    const got = await vault.heroes();
    let changed = false;
    if (got.ok)
      for (const row of got.rows) {
        const e = entries.get(row.id),
          other = entry(row.id, parsed(row.body), { [row.id]: row.body }, row.rev, 'vault');
        if (e?.state === 'newer') continue;
        if (other.state === 'broken' && e?.state === 'ready') continue;
        if (!e || e.state === 'broken' || row.rev > e.rev) {
          // The quick store was wiped or is behind.
          entries.set(
            row.id,
            Object.assign(other, { safe: row.body, vaultRev: row.rev, seen: e?.seen ?? 0 }),
          );
          if (quick && other.state === 'ready') {
            const part = near(other, JSON.parse(other.body), other.body);
            if (slots.commit(row.id, part, other.seen, row.rev).ok)
              Object.assign(other, { near: part, seen: row.rev, quick: true, from: 'quick' });
          }
          changed = true;
        } else {
          e.vaultRev = row.rev;
          e.safe = row.body;
          if (e.far && e.state === 'ready') {
            e.body = JSON.stringify(rejoin(JSON.parse(e.body), JSON.parse(row.body)));
            e.far = false;
            changed = true;
          }
        }
      }
    // Heroes from before version 3 come over, and the list they came from is copied as it lies.
    const fresh = [...entries.values()].filter((e) => e.from === 'old' && e.state === 'ready');
    if (fresh.length && got.ok) await vault.copy('upgrade', [], { at: now(), old: quick.getItem(old) });
    const lifted = readNote('lifted'),
      time = now();
    for (const [n, e] of fresh.entries()) {
      if (e.rev) continue;
      const done = write(e, dated(JSON.parse(e.body), time - n), false);
      if (!e.quick && !(await keepSafe(e)).ok) continue;
      if (done.ok) lifted[e.id] = e.mark;
      // Which row of the old list he was, also when he stands here as a second hero.
      const first = e.id.split('-').slice(0, 2).join('-');
      if (!lifted[first]) lifted[first] = e.mark;
    }
    if (fresh.length) writeNote('lifted', lifted);
    if (got.ok) {
      const ready = [...entries.values()].filter((e) => e.state === 'ready');
      for (const e of ready) if ((e.vaultRev ?? 0) < e.rev && !e.writing) keepSafe(e);
      await vault.visit(
        ready.map((e) => [e.id, e.body]),
        Math.max(0, ...ready.map((e) => JSON.parse(e.body).seen)) || now(),
        now(),
      );
    } else if (!quick) report('blocked');
    return { changed, vault: got.ok, quick: !!quick };
  }
  const ready = begin();

  // ——— One hero, one window ———
  const line = prefix + '.windows';
  let letGo = null,
    radio = null,
    saveNow = null;
  try {
    radio = new Channel(line);
    radio.onmessage = ({ data }) => {
      if (data?.please && data.please === letGo?.id) {
        saveNow?.();
        radio.postMessage({ saved: data.please });
      }
    };
    // Node waits for open channels, browsers do not.
    radio.unref?.();
  } catch {}
  const askToSave = (id) =>
    new Promise((resolve) => {
      if (!radio) return resolve();
      const heard = ({ data }) => data?.saved === id && end();
      const end = () => (clearTimeout(late), radio.removeEventListener('message', heard), resolve());
      const late = setTimeout(end, 700);
      radio.addEventListener('message', heard);
      radio.postMessage({ please: id });
    });
  function release() {
    letGo?.free();
    letGo = null;
  }

  // ——— Files and copies ———
  const wholeHeroes = () =>
    [...entries.values()].filter((e) => e.state === 'ready').map((e) => JSON.parse(e.body));
  const bodies = () => [...entries.values()].filter((e) => e.state === 'ready').map((e) => [e.id, e.body]);
  // Everything of this game that is not a hero. Asked on the way out and on the way in: a file that somebody
  // made by hand must not reach the heroes, or the old list, through its settings.
  const isSetting = (word) => /^[\w.]{1,40}$/.test(word) && !/^(hero|heroes|lifted|filed)(\.|$)/.test(word);
  function settings() {
    const own = {};
    try {
      for (let i = 0; i < quick.length; i++) {
        const k = quick.key(i),
          word = k.startsWith(prefix + '.') ? k.slice(prefix.length + 1) : '';
        if (isSetting(word)) own[word] = quick.getItem(k);
      }
    } catch {}
    return own;
  }
  // Compare what somebody holds in his hand with what is here, before anything changes.
  function compare(rows, more = {}) {
    const all = rows.map((raw) => {
      const got = judge(raw);
      if (!got.hero) {
        const name = typeof raw?.name === 'string' ? raw.name.slice(0, 16) : '';
        return { state: got.newer ? 'newer' : 'broken', name, raw, choice: 'leave', choices: [] };
      }
      const { hero, notes } = got,
        e = entries.get(hero.id),
        here = e?.state === 'ready' ? JSON.parse(e.body) : null;
      const step = here && further(hero, here),
        fate = !e ? 'new' : !here ? 'mends' : same(hero, here) ? 'same' : step > 0 ? 'ahead' : 'behind';
      const choices = { new: ['add', 'leave'], mends: ['replace', 'leave'], same: ['leave'] }[fate] ?? [
        'replace',
        'both',
        'leave',
      ];
      return {
        state: 'ready',
        name: hero.name,
        hero,
        notes,
        here: here && summary(here),
        hereSeen: here?.seen ?? 0,
        fate,
        choices,
        choice: fate === 'behind' ? 'leave' : choices[0],
      };
    });
    return { rows: all, ...more };
  }
  async function busyElsewhere(id) {
    try {
      const { held } = await locks.query();
      return letGo?.id !== id && held.some((l) => l.name === prefix + '.play.' + id);
    } catch {
      return false;
    }
  }
  // Write one hero over whatever is here, and make sure that he is really there.
  async function force(id, body) {
    const e = entries.get(id) ?? entry(id, JSON.parse(body), {}, 0, 'new');
    entries.set(id, e);
    if (quick) e.seen = slots.read(id)?.rev ?? 0;
    e.rev = Math.max(e.rev, e.seen);
    write(e, JSON.parse(body), true);
    const safe = await keepSafe(e);
    return e.quick || safe.ok;
  }
  async function forget(id) {
    entries.delete(id);
    try {
      slots?.drop(id);
    } catch {}
    await vault.drop(id);
  }

  const store = {
    words,
    // Resolves when the large store has been looked at: { changed, vault, quick }.
    ready,
    get trouble() {
      return trouble;
    },
    // Every hero, last played first. Those that cannot be read stand at the end.
    list() {
      const filed = readNote('filed');
      return [...entries.values()]
        .map((e) => {
          const hero = e.body && JSON.parse(e.body);
          return {
            id: e.id,
            state: e.state,
            name: hero?.name ?? e.name,
            hero,
            saved: hero?.seen ?? 0,
            filed: filed[e.id]?.[0] ?? 0,
            notes: e.notes,
            waiting: hero?.aside.length ?? 0,
          };
        })
        .sort((a, b) => (b.state === 'ready') - (a.state === 'ready') || b.saved - a.saved);
    },
    hero(id) {
      const e = entries.get(id);
      return e?.body ? JSON.parse(e.body) : null;
    },
    // Look again: another window may have written since.
    refresh() {
      if (letGo) return;
      readAll();
    },
    // A new hero comes as the rules made him.
    create(made) {
      const { hero } = judge(made);
      hero.id = newId();
      hero.made = Math.floor(now() / 1000);
      hero.seen = 0;
      return hero;
    },
    // Called every few seconds with the hero as he is. `important` is a level, a finished quest, a rare find
    // or a page about to close. The answer is { ok: true }, or { ok: false, why } with a key of `words`.
    save(hero, { important = false } = {}) {
      if (gone.has(hero.id)) return { ok: false, why: 'taken' };
      let e = entries.get(hero.id);
      const before = e?.body ? JSON.parse(e.body) : null,
        whole = tidy(mend(hero, before));
      if (e?.state === 'newer') return { ok: false, why: 'newer' };
      const lies = before && e.rev && e.from !== 'old' && (e.quick ?? e.from === 'quick');
      if (lies && same(whole, before)) return { ok: true };
      whole.seen = now();
      if (!e) entries.set(hero.id, (e = entry(hero.id, whole, {}, 0, 'new')));
      if (e.far) whole.far = true;
      return write(e, whole, important);
    },
    // Two windows went their own ways with one hero. This one goes on as a hero of his own.
    saveAsAnother(hero) {
      const id = newId();
      report(null);
      return { ...this.save({ ...hero, id }, { important: true }), id };
    },
    // One hero is played in one window. { ok: false, why: 'playing' } when another has him; with `steal` that
    // one saves, stops and is told through its own `onLost`. Afterwards `hero` is the newest there is.
    async hold(id, { onLost, onSave, steal = false } = {}) {
      release();
      const fresh = async () => {
        await ready;
        if (quick && slots.read(id) && slots.read(id).body !== entries.get(id)?.near) {
          entries.set(id, readQuick(id));
          if (entries.get(id).far) await joinFar(entries.get(id));
        }
        gone.delete(id);
        saveNow = onSave;
        // Without locks he is still the one in play here.
        letGo ??= { id, free() {} };
        return { ok: true, hero: store.hero(id) };
      };
      if (!locks) return fresh();
      if (steal) await askToSave(id);
      return new Promise((resolve) => {
        let mine = false;
        locks
          .request(prefix + '.play.' + id, steal ? { steal: true } : { ifAvailable: true }, async (lock) => {
            if (!lock) return resolve({ ok: false, why: 'playing' });
            mine = true;
            const free = new Promise((done) => (letGo = { id, free: done }));
            resolve(await fresh());
            await free;
          })
          .catch(() => {
            // No locks in this browser, or another window has taken him.
            if (!mine) return resolve(fresh());
            gone.add(id);
            letGo = null;
            onLost?.();
          });
      });
    },
    release,
    // Ask the browser not to clean up here. A wish: some ask the player, others decide alone.
    persist: () => globalThis.navigator?.storage?.persist?.().catch(() => false) ?? Promise.resolve(false),

    // ——— The file ———
    // Every hero, also the ones that nobody can read at the moment, and the settings of this device.
    async file() {
      await ready;
      const made = new Date(now()),
        lost = [...entries.values()].filter((e) => e.state !== 'ready'),
        raw = Object.assign({}, ...lost.map((e) => e.raw));
      const blob = await pack(wholeHeroes(), settings(), made, raw);
      return { blob, name: fileName(made) };
    },
    // The player has a file now. Remember when, and how long each had played.
    filed() {
      const note = readNote('filed');
      for (const e of entries.values()) if (e.body) note[e.id] = [now(), JSON.parse(e.body).played];
      writeNote('filed', note);
    },
    raw(id) {
      const e = entries.get(id);
      const word = e.name.replace(/[^\p{L}-]/gu, '') || 'hero';
      return { blob: packRaw(e.raw), name: 'Embervale-raw-' + word + '.json' };
    },
    // Who is inside, and what would happen. Nothing is changed. { fault } is a key of `words`.
    async look(blob) {
      const got = await unpack(blob).catch(() => ({ fault: 'damaged' }));
      if (got.fault) return got;
      await ready;
      const { rows, whole, settings } = got,
        seen = compare(rows, { made: got.made && Date.parse(got.made), whole, settings });
      // A file full of newer heroes is a newer file.
      return seen.rows.length && seen.rows.every((r) => r.state === 'newer') ? { fault: 'newer' } : seen;
    },
    // Do what was chosen. First a copy of everything as it is, then each hero, read back at once; if one
    // cannot be written, all are as before.
    async take(seen, { withSettings = false, kind = 'file' } = {}) {
      await ready;
      const wanted = seen.rows.filter((r) => r.state === 'ready' && r.choice !== 'leave');
      for (const r of wanted)
        if (r.choice === 'replace' && (await busyElsewhere(r.hero.id))) return { ok: false, why: 'playing' };
      const before = bodies(),
        ids = [];
      // One file can hold the same hero twice, for example once whole and once raw.
      for (const { choice, hero } of wanted) {
        const own = choice === 'replace' || (choice === 'add' && !entries.has(hero.id));
        ids.push(own && !ids.includes(hero.id) ? hero.id : newId());
      }
      // A game that still runs with one of them must not write its older self over him, not even between two
      // steps.
      const mine = ids.includes(letGo?.id) && !gone.has(letGo.id) ? letGo.id : null;
      if (mine) gone.add(mine);
      const added = ids.filter((id) => entries.get(id)?.state !== 'ready');
      const copy = await vault.copy(kind, before, { at: now(), added });
      const undo = { before: before.filter(([id]) => ids.includes(id)), added, key: copy.key, at: now() };
      for (const [n, r] of wanted.entries())
        if (!(await force(ids[n], JSON.stringify(dated({ ...r.hero, id: ids[n] }, undo.at - n))))) {
          await this.undo(undo, false);
          gone.delete(mine);
          return { ok: false, why: 'no room' };
        }
      if (withSettings)
        for (const [k, v] of Object.entries(seen.settings ?? {})) {
          try {
            if (isSetting(k) && typeof v === 'string') quick.setItem(prefix + '.' + k, v);
          } catch {}
        }
      last = undo;
      return { ok: true, ids };
    },
    // Whether older states are kept at all. Some private windows have no large store.
    get keepsCopies() {
      return !vault.lost;
    },
    get canUndo() {
      return !!last;
    },
    // Everything as it was before the last file. What was played since stands among the copies.
    async undo(what = last, copy = true) {
      if (!what) return { ok: false };
      const ids = [...what.before.map(([id]) => id), ...what.added];
      if (ids.includes(letGo?.id)) gone.add(letGo.id);
      if (copy) await vault.copy('undo', bodies(), { at: now() });
      let ok = true;
      for (const [id, body] of what.before) ok = (await force(id, body)) && ok;
      for (const id of what.added) await forget(id);
      if (what === last) last = null;
      readAll();
      return { ok, ids };
    },
    // Older states of all heroes: { key, kind, at, saved, heroes }, newest first.
    async copies() {
      const got = await vault.copies();
      if (!got.ok) return [];
      return got.copies
        .map((c) => ({ key: c.key, kind: c.kind, at: c.at, saved: c.saved, rows: rowsOf(c) }))
        .map((c) => ({ ...c, heroes: c.rows.map(judge).flatMap((g) => (g.hero ? [summary(g.hero)] : [])) }))
        .filter((c) => c.heroes.length);
    },
    // A copy is looked at like a file, taken like a file and undone like a file.
    lookAt: (copy) => compare(copy.rows, { made: copy.saved, whole: true, settings: {} }),

    // A gentle word when the last file is old: 'first' on the first evening, 'again' after five hours of play
    // or five days. Null when there is nothing to say.
    reminder(hero) {
      const [at, played] = readNote('filed')[hero.id] ?? [0, 0];
      if (!at) return hero.played * 1000 >= HOUR / 2 || hero.level >= 4 ? 'first' : null;
      return (hero.played - played) * 1000 >= 5 * HOUR || now() - at >= 5 * DAY ? 'again' : null;
    },
  };
  async function joinFar(e) {
    const got = await vault.read(e.id);
    if (!got.ok || !got.row) return;
    e.body = JSON.stringify(rejoin(JSON.parse(e.body), JSON.parse(got.row.body)));
    e.far = false;
  }
  const rowsOf = (c) =>
    (c.old ? [parsed(c.old)].flat().filter(Boolean) : c.bodies.map(([, body]) => parsed(body)));
  return store;
}
