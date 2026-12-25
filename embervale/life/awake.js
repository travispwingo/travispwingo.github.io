// Who is awake. Everybody in the world belongs to a group, one square of 60 m, one village or one hall, and
// only the groups near the hero are here. This list is the only thing the rules may go through.
//
// Whoever is `kept` stays although his group has gone: the hero's target, his friends, the fallen that are
// still to be looted and all who fight. He goes as soon as nothing holds him any more.
//
// What a story leaves standing about is no being: a broken fence neither walks nor has a name over it, and is
// drawn elsewhere. Such things are known by their id as well, but have a list of their own.
const LIFELESS = new Set(['spot', 'sign']);
export function makeAwake(kept = () => false, left = () => {}) {
  const list = [],
    things = [],
    of = (e) => (LIFELESS.has(e.kind) ? things : list),
    known = new Map(), // id -> being
    groups = new Map(), // key -> its beings
    strays = new Set();
  function enter(e) {
    // One who had stayed is the same as before, with his wounds and his anger.
    const old = known.get(e.id);
    if (old) {
      strays.delete(old);
      return old;
    }
    known.set(e.id, e);
    of(e).push(e);
    return e;
  }
  function leave(e) {
    if (known.get(e.id) !== e) return;
    known.delete(e.id);
    strays.delete(e);
    of(e).splice(of(e).indexOf(e), 1);
    left(e);
  }
  return {
    list,
    things,
    // The keys of the groups that are here.
    groups,
    wake(key, beings) {
      if (!groups.has(key)) groups.set(key, beings.map(enter));
      return groups.get(key);
    },
    sleep(key) {
      const beings = groups.get(key);
      groups.delete(key);
      for (const e of beings ?? [])
        if (kept(e)) strays.add(e);
        else leave(e);
    },
    // Somebody without a group: a helper who was called in a fight. He is a stray from the start.
    join(e) {
      strays.add(enter(e));
      return e;
    },
    leave,
    // Now and then: who has stayed only for a while may go.
    tidy() {
      for (const e of strays) if (!kept(e)) leave(e);
    },
    clear() {
      list.length = things.length = 0;
      known.clear();
      groups.clear();
      strays.clear();
    },
    byId: (id) => known.get(id),
    near(x, z, r, out = []) {
      out.length = 0;
      for (const e of list) if ((e.x - x) * (e.x - x) + (e.z - z) * (e.z - z) <= r * r) out.push(e);
      return out;
    },
  };
}

// What has changed in the world, as it is written down in the save (keep/lifts.js): for every square who is
// gone and until when, in seconds of play, and what has been opened for good. A square where nothing has
// changed is not in the book.
export function makeBook(cells) {
  const of = (key) => (cells[key] ??= {});
  return {
    gone: (key, n) => cells[key]?.g?.[n] ?? 0,
    mark: (key, n, until) => void ((of(key).g ??= {})[n] = Math.ceil(until)),
    opened: (key, n) => !!cells[key]?.o?.includes(n),
    open(key, n) {
      const list = (of(key).o ??= []);
      if (!list.includes(n)) list.push(n);
    },
    // Forget who is back by now.
    tidy(now) {
      for (const [key, cell] of Object.entries(cells)) {
        for (const [n, until] of Object.entries(cell.g ?? {})) if (until <= now) delete cell.g[n];
        if (cell.g && !Object.keys(cell.g).length) delete cell.g;
        if (!Object.keys(cell).length) delete cells[key];
      }
    },
  };
}
