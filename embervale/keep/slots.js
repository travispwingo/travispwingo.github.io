// Two slots for each hero in localStorage, written in turn: `number|checksum|body`. The last good copy is
// never touched, so a write that is cut off anywhere leaves the hero as he was a few seconds before.
const table = new Uint32Array(256).map((_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
// The checksum of a zip file, over bytes or over the UTF-8 of a text.
export function crc(what) {
  const bytes = typeof what === 'string' ? new TextEncoder().encode(what) : what;
  let c = ~0;
  for (let i = 0; i < bytes.length; i++) c = table[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}
export const sum = (text) => crc(text).toString(36);
export const seal = (rev, body) => rev + '|' + sum(rev + body) + '|' + body;
// What a slot holds, or null when it is empty, cut off or changed by something else than this game.
export function unseal(text) {
  if (typeof text !== 'string') return null;
  const one = text.indexOf('|'),
    two = text.indexOf('|', one + 1);
  if (one < 1 || two < 0) return null;
  const rev = Number(text.slice(0, one)),
    body = text.slice(two + 1);
  return Number.isSafeInteger(rev) && rev > 0 && sum(rev + body) === text.slice(one + 1, two)
    ? { rev, body }
    : null;
}

// `area` is localStorage or anything that behaves like it. `prefix` begins every key of a hero.
export function openSlots(area, prefix = 'embervale.hero.') {
  const key = (id, slot) => prefix + id + '.' + slot;
  function read(id) {
    const a = unseal(area.getItem(key(id, 'a'))),
      b = unseal(area.getItem(key(id, 'b')));
    if (!a && !b) return null;
    return !b || (a && a.rev >= b.rev) ? { ...a, slot: 'a' } : { ...b, slot: 'b' };
  }
  // The text of both slots as it stands, whole or not.
  const raw = (id) =>
    Object.fromEntries(
      ['a', 'b'].map((s) => [key(id, s), area.getItem(key(id, s))]).filter(([, text]) => text !== null),
    );
  return {
    read,
    raw,
    // Every hero with at least one slot, also those whose slots are both damaged.
    ids() {
      const found = new Set();
      for (let i = 0; i < area.length; i++) {
        const name = area.key(i);
        if (name?.startsWith(prefix) && /\.[ab]$/.test(name)) found.add(name.slice(prefix.length, -2));
      }
      return [...found];
    },
    // `seen` is the number this page read or wrote last, `rev` the number of the new copy. Another number in
    // the store means that somebody else has written since, and his work is not ours to overwrite.
    commit(id, body, seen, rev = seen + 1) {
      try {
        const now = read(id),
          text = seal(rev, body);
        if (now && now.rev !== seen) return { ok: false, why: 'another tab', rev: now.rev };
        const place = key(id, now?.slot === 'a' ? 'b' : 'a');
        try {
          area.setItem(place, text);
        } catch {
          return { ok: false, why: 'full' };
        }
        // Some browsers accept a write in silence and keep nothing.
        return area.getItem(place) === text ? { ok: true, rev, fresh: !now } : { ok: false, why: 'not kept' };
      } catch {
        return { ok: false, why: 'blocked' };
      }
    },
    drop(id) {
      for (const slot of ['a', 'b']) area.removeItem(key(id, slot));
    },
  };
}
