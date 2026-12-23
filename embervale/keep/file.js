// One file with every hero in it. A small head that anybody can read says who is inside; the body is packed
// where the browser can do that, and plain where it cannot:
//   { game: 'embervale', file: 1, made, heroes: [{ name, level, ... }], sum, size, gz: '...' }
// or `plain: { ... }` in place of `gz`.
// Reading takes this form everywhere, also where nothing can be unpacked, and every file the game has ever
// given away: single heroes of all versions, the list as it once lay in the browser, and the raw slots of a
// damaged hero.
import { crc, sum, unseal } from './slots.js';
export const FORM = 1;
const MOST = 5e6,
  MOST_OPEN = 32e6;
const word = (n) => n.toString(36);

function toBase64(bytes) {
  let text = '';
  for (let i = 0; i < bytes.length; i += 0x8000)
    text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}
const fromBase64 = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

async function through(bytes, stream, most = Infinity) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader(),
    parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    // A few bytes can unpack into more than a phone can hold.
    if (size > most) {
      reader.cancel().catch(() => {});
      throw Error('too big');
    }
    parts.push(value);
  }
  const all = new Uint8Array(size);
  let from = 0;
  for (const part of parts) {
    all.set(part, from);
    from += part.length;
  }
  return all;
}

// ——— Unpacking by hand ———
// For browsers without DecompressionStream, so that a file made on one device opens on every other.
// How many further bits belong to each code for a length and for a way back, and where each of them begins.
const counted = (first, more) => more.map((bits) => (first += 1 << bits) - (1 << bits)),
  moreLength = [...Array.from({ length: 28 }, (_, i) => Math.max(0, (i - 4) >> 2)), 0],
  moreWay = Array.from({ length: 30 }, (_, i) => Math.max(0, (i - 2) >> 1)),
  lengths = [...counted(3, moreLength.slice(0, 28)), 258],
  ways = counted(1, moreWay),
  order = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
// How many codes there are of each length, and the symbols in the order of their codes.
function codes(sizes) {
  const count = new Uint16Array(16),
    start = new Uint16Array(16),
    symbols = new Uint16Array(sizes.length);
  for (const n of sizes) count[n]++;
  count[0] = 0;
  for (let n = 1; n < 16; n++) start[n] = start[n - 1] + count[n - 1];
  sizes.forEach((n, symbol) => n && (symbols[start[n]++] = symbol));
  return { count, symbols };
}
export function inflate(bytes, from = 0, most = MOST_OPEN) {
  let out = new Uint8Array(Math.max(1024, bytes.length * 6)),
    size = 0,
    hold = 0,
    held = 0;
  const bits = (n) => {
    while (held < n) {
      if (from >= bytes.length) throw Error('cut off');
      hold |= bytes[from++] << held;
      held += 8;
    }
    const got = hold & ((1 << n) - 1);
    hold >>>= n;
    held -= n;
    return got;
  };
  const symbol = ({ count, symbols }) => {
    let code = 0,
      first = 0,
      index = 0;
    for (let n = 1; n < 16; n++) {
      code |= bits(1);
      if (code - first < count[n]) return symbols[index + code - first];
      index += count[n];
      first = (first + count[n]) << 1;
      code <<= 1;
    }
    throw Error('damaged');
  };
  const room = (n) => {
    if (size + n > most) throw Error('too big');
    if (size + n <= out.length) return;
    const wider = new Uint8Array(Math.max(out.length * 2, size + n));
    wider.set(out);
    out = wider;
  };
  for (let last = 0; !last; ) {
    last = bits(1);
    const kind = bits(2);
    if (kind === 3) throw Error('damaged');
    if (kind === 0) {
      hold = held = 0;
      const n = bytes[from] | (bytes[from + 1] << 8);
      from += 4;
      if (!(from + n <= bytes.length)) throw Error('cut off');
      room(n);
      out.set(bytes.subarray(from, from + n), size);
      from += n;
      size += n;
      continue;
    }
    let letters, distances;
    if (kind === 1) {
      letters = codes(Array.from({ length: 288 }, (_, n) => (n < 144 ? 8 : n < 256 ? 9 : n < 280 ? 7 : 8)));
      distances = codes(Array(30).fill(5));
    } else {
      const many = [bits(5) + 257, bits(5) + 1],
        short = Array(19).fill(0);
      for (let n = 0, all = bits(4) + 4; n < all; n++) short[order[n]] = bits(3);
      const table = codes(short),
        sizes = [];
      while (sizes.length < many[0] + many[1]) {
        const s = symbol(table);
        if (s < 16) sizes.push(s);
        else {
          const again = s === 16 ? sizes.at(-1) : 0;
          const times = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7);
          for (let n = 0; n < times; n++) sizes.push(again);
        }
      }
      letters = codes(sizes.slice(0, many[0]));
      distances = codes(sizes.slice(many[0]));
    }
    for (;;) {
      const s = symbol(letters);
      if (s === 256) break;
      if (s < 256) {
        room(1);
        out[size++] = s;
        continue;
      }
      if (s > 285) throw Error('damaged');
      const n = lengths[s - 257] + bits(moreLength[s - 257]),
        d = symbol(distances);
      if (d > 29) throw Error('damaged');
      const back = ways[d] + bits(moreWay[d]);
      if (back > size) throw Error('damaged');
      room(n);
      for (let k = 0; k < n; k++, size++) out[size] = out[size - back];
    }
  }
  return out.subarray(0, size);
}
function gunzip(bytes) {
  const flags = bytes[3];
  if (bytes[0] !== 31 || bytes[1] !== 139 || bytes[2] !== 8) throw Error('damaged');
  let from = 10;
  if (flags & 4) from += 2 + (bytes[from] | (bytes[from + 1] << 8));
  for (const flag of [8, 16]) if (flags & flag) while (bytes[from++]);
  if (flags & 2) from += 2;
  const open = inflate(bytes, from);
  const end = bytes.length - 8,
    said = (bytes[end] | (bytes[end + 1] << 8) | (bytes[end + 2] << 16) | (bytes[end + 3] << 24)) >>> 0;
  if (crc(open) !== said) throw Error('damaged');
  return open;
}

// ——— Writing ———
// `heroes` are whole heroes of the present version, `settings` whatever else should travel with them, and
// `raw` the slots of those who cannot be read here.
export async function pack(heroes, settings = {}, made = new Date(), raw = {}) {
  const body = { heroes, settings, ...(Object.keys(raw).length ? { raw } : {}) },
    text = JSON.stringify(body),
    bytes = new TextEncoder().encode(text);
  const head = {
    game: 'embervale',
    file: FORM,
    made: made.toISOString(),
    heroes: heroes.map(({ name, race, job, level, played }) => ({ name, race, job, level, played })),
    sum: word(crc(bytes)),
    size: bytes.length,
  };
  let gz = null;
  try {
    gz = toBase64(await through(bytes, new CompressionStream('gzip')));
  } catch {}
  const whole = JSON.stringify(gz ? { ...head, gz } : { ...head, plain: body });
  return new Blob([whole], { type: 'application/json' });
}
// The day is the player's own, not that of Greenwich.
export function fileName(made = new Date()) {
  const two = (n) => String(n).padStart(2, '0');
  const day = [made.getFullYear(), two(made.getMonth() + 1), two(made.getDate())];
  return 'Embervale-' + day.join('-') + '.json';
}
// What could not be read, exactly as it lies in the browser. A later version can take it as a file.
export const packRaw = (raw) =>
  new Blob([JSON.stringify({ game: 'embervale', raw }, null, 1)], { type: 'application/json' });

// ——— Reading ———
async function open(all) {
  if (all.plain) return { body: all.plain, whole: sum(JSON.stringify(all.plain)) === all.sum };
  const bytes = fromBase64(all.gz);
  let text;
  try {
    text = await through(bytes, new DecompressionStream('gzip'), MOST_OPEN);
  } catch (error) {
    if (error.message === 'too big') throw error;
    text = gunzip(bytes);
  }
  if (word(crc(text)) !== all.sum) throw Error('damaged');
  return { body: JSON.parse(new TextDecoder().decode(text)), whole: true };
}
// One entry of the raw slots: a sealed text, a hero, or a list of heroes. A broken one stays a text.
function loosen(text) {
  try {
    return [JSON.parse(unseal(text)?.body ?? text)].flat();
  } catch {
    return [text];
  }
}
// Both slots of one hero say nearly the same. The newer whole one is enough, unless none is whole.
function unravel(raw) {
  const best = new Map();
  for (const [key, slot] of Object.entries(raw)) {
    const id = key.replace(/\.[ab]$/, ''),
      rev = unseal(slot)?.rev ?? 0;
    if (!best.has(id) || rev > best.get(id).rev) best.set(id, { rev, slot });
  }
  return [...best.values()].flatMap(({ slot }) => loosen(slot));
}
// The answer is { rows, settings, made, whole } with one raw hero in each row, or { fault }: 'empty', 'big',
// 'not a save', 'damaged' or 'newer'. Nothing is changed by reading.
export async function unpack(blob) {
  if (!blob?.size) return { fault: 'empty' };
  if (blob.size > MOST) return { fault: 'big' };
  const text = (await blob.text()).replace(/^\uFEFF/, '').trim();
  let all;
  try {
    all = JSON.parse(text);
  } catch {
    const slot = unseal(text);
    if (slot) return { rows: loosen(text), settings: {}, made: null, whole: true };
    // It begins like one of ours and ends too early.
    return { fault: /^[[{]/.test(text) && /"version"|"embervale"/.test(text) ? 'damaged' : 'not a save' };
  }
  const as = (rows, more) => ({ rows, settings: {}, made: null, whole: true, ...more });
  if (Array.isArray(all)) return all.some((x) => x?.version && x?.name) ? as(all) : { fault: 'not a save' };
  if (!all || typeof all !== 'object') return { fault: 'not a save' };
  if (all.game !== 'embervale')
    return Number.isInteger(all.version) && 'name' in all ? as([all]) : { fault: 'not a save' };
  if (all.raw) return as(unravel(all.raw));
  if (!Number.isInteger(all.file)) return { fault: 'not a save' };
  if (all.file > FORM) return { fault: 'newer' };
  try {
    const { body, whole } = await open(all);
    if (!Array.isArray(body?.heroes)) return { fault: 'damaged' };
    const settings = body.settings && typeof body.settings === 'object' ? body.settings : {};
    return as([...body.heroes, ...unravel(body.raw ?? {})], { settings, made: all.made ?? null, whole });
  } catch (error) {
    return { fault: error.message === 'too big' ? 'big' : 'damaged' };
  }
}
