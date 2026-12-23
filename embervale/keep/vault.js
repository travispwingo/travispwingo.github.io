// The second store: IndexedDB, with room for whole worlds. It holds every hero in two slots and copies of all
// of them from earlier: the start of this visit, yesterday, last week, before a file was read, before an
// upgrade.
//
// Browsers may refuse it, lose the connection or never answer at all. Then every call says so within a few
// seconds and nothing here ever throws: the first store goes on alone.
import { sum } from './slots.js';
const DAY = 864e5;
// How many copies of a kind are held. The oldest goes first.
const held = { start: 2, yesterday: 1, week: 2, file: 6, undo: 2, upgrade: 4 };
const asked = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
const sound = (row) => !!row && row.sum === sum(row.rev + row.body);
const latest = (a, b) => b.at - a.at || b.key - a.key;
const newest = (rows) => rows.filter(sound).sort((a, b) => b.rev - a.rev)[0] ?? null;

// `find` answers with the browser's IndexedDB: even looking at it may be forbidden.
export function openVault({
  name = 'embervale-vault',
  find = () => globalThis.indexedDB,
  patience = 4000,
} = {}) {
  let opening = null,
    open = null,
    lost = null;
  function connect() {
    opening ??= new Promise((resolve, reject) => {
      const late = setTimeout(() => reject(Error('silent')), patience);
      const request = find().open(name, 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore('heroes', { keyPath: ['id', 'slot'] });
        request.result.createObjectStore('copies', { keyPath: 'key', autoIncrement: true });
      };
      request.onerror = () => (clearTimeout(late), reject(request.error));
      request.onsuccess = () => {
        clearTimeout(late);
        open = request.result;
        // Another window may need a newer shape of the store, and some browsers close it on their own.
        open.onversionchange = () => open?.close();
        open.onclose = () => (open = opening = null);
        resolve(open);
      };
    }).catch((error) => {
      opening = null;
      throw error;
    });
    return opening;
  }
  // One piece of work inside one transaction. A lost connection is opened again once.
  async function work(stores, mode, job, again = true) {
    const db = await connect();
    let deal;
    try {
      deal = db.transaction(stores, mode, mode === 'readwrite' ? { durability: 'strict' } : undefined);
    } catch (error) {
      open = opening = null;
      if (again) return work(stores, mode, job, false);
      throw error;
    }
    const over = new Promise((resolve, reject) => {
      const late = setTimeout(() => reject(Error('silent')), patience);
      deal.oncomplete = () => (clearTimeout(late), resolve());
      deal.onabort = deal.onerror = () => (clearTimeout(late), reject(deal.error ?? Error('aborted')));
    });
    // Whoever fails first is heard; the other must not go unheard either.
    over.catch(() => {});
    const answer = await job(...stores.map((s) => deal.objectStore(s)));
    await over;
    return answer;
  }
  async function guarded(stores, mode, job) {
    try {
      const answer = await work(stores, mode, job);
      lost = null;
      return { ok: true, ...answer };
    } catch (error) {
      lost = error?.name === 'QuotaExceededError' ? 'full' : 'blocked';
      return { ok: false, why: lost };
    }
  }
  return {
    // Null while all is well, or why the last call failed.
    get lost() {
      return lost;
    },
    heroes: () =>
      guarded(['heroes'], 'readonly', async (store) => {
        const byId = new Map();
        for (const row of await asked(store.getAll())) byId.set(row.id, [...(byId.get(row.id) ?? []), row]);
        const rows = [...byId.values()].map(newest).filter(Boolean);
        return { rows, damaged: byId.size - rows.length };
      }),
    read: (id) =>
      guarded(['heroes'], 'readonly', async (store) => ({
        row: newest([await asked(store.get([id, 'a'])), await asked(store.get([id, 'b']))]),
      })),
    // Only a later number may take the place of an earlier one.
    write: (id, rev, body, at = Date.now()) =>
      guarded(['heroes'], 'readwrite', async (store) => {
        const a = await asked(store.get([id, 'a'])),
          b = await asked(store.get([id, 'b'])),
          now = newest([a, b]);
        const late = now && (now.rev > rev || (now.rev === rev && now.body !== body));
        if (late) return { ok: false, why: 'another tab' };
        if (now?.rev === rev) return {};
        await asked(
          store.put({ id, slot: now?.slot === 'a' ? 'b' : 'a', rev, at, body, sum: sum(rev + body) }),
        );
        return {};
      }),
    drop: (id) =>
      guarded(['heroes'], 'readwrite', async (store) => {
        await asked(store.delete([id, 'a']));
        await asked(store.delete([id, 'b']));
      }),
    // ——— Copies of everything ———
    // `bodies` is a list of [id, body]. `old` can hold the list of version 2 as it lay in the browser.
    copy: (kind, bodies, { at = Date.now(), old = null, saved = at } = {}) =>
      guarded(['copies'], 'readwrite', async (store) => {
        const key = await asked(
          store.add({ kind, at, saved, bodies, old, sum: sum(JSON.stringify(bodies)) }),
        );
        const mine = (await asked(store.getAll())).filter((c) => c.kind === kind).sort(latest);
        for (const c of mine.slice(held[kind] ?? 2)) await asked(store.delete(c.key));
        return { key };
      }),
    copies: () =>
      guarded(['copies'], 'readonly', async (store) => ({
        copies: (await asked(store.getAll()))
          .filter((c) => c.sum === sum(JSON.stringify(c.bodies)))
          .sort(latest),
      })),
    // The first thing in every visit. `saved` is when these heroes were last written.
    async visit(bodies, saved, now = Date.now()) {
      if (!bodies.length) return { ok: true };
      const seen = await this.copies();
      if (!seen.ok) return seen;
      const of = (kind) => seen.copies.filter((c) => c.kind === kind),
        day = (t) => new Date(t).toDateString(),
        last = seen.copies[0];
      const same = (c) => c && JSON.stringify(c.bodies) === JSON.stringify(bodies);
      // What was left on an earlier day is yesterday's copy, and one a week keeps for a week longer.
      const when = { at: now, saved },
        [week] = of('week');
      if (day(saved) !== day(now) && !same(of('yesterday')[0])) await this.copy('yesterday', bodies, when);
      if (!week || now - week.at >= 7 * DAY) await this.copy('week', bodies, when);
      if (same(last)) return { ok: true };
      return this.copy('start', bodies, { at: now, saved });
    },
    close() {
      open?.close();
      open = opening = null;
    },
  };
}
