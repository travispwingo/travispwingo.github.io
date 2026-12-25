// Chance and language for stories. Chance is drawn from words and not from numbers, so that a new tale or a new
// person never changes what another one says (FOUNDATION.md).

export function mixWords(...parts) {
  let h = 0x9e3779b9;
  for (const c of parts.join('|')) {
    h = Math.imul(h ^ c.charCodeAt(0), 0x85ebca6b);
    h ^= h >>> 13;
  }
  h = Math.imul(h ^ (h >>> 16), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
export const dice = (...parts) => mixWords(...parts) / 4294967296;
export const pick = (list, ...parts) => list[mixWords(...parts) % list.length];
// The same list in an order that belongs to these words.
export const shuffled = (list, ...parts) =>
  list.map((x, n) => [mixWords(...parts, n), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

const small = 'no one two three four five six seven eight nine ten eleven twelve'.split(' ');
export const spelt = (n) => small[n] ?? String(n);
export const capital = (text) => text[0].toUpperCase() + text.slice(1);
export const withA = (word) => (/^[aeiou]/i.test(word) ? 'an ' : 'a ') + word;
// Fills the gaps of a text: {a} the name of the one who asks, {b.his} a word for somebody else, {wood} where it
// is. A capital on the tag is a capital in the text. A gap that nobody fills is a mistake and says so at once.
export const fill = (text, told) =>
  text.replace(/\s+/g, ' ').replace(/\{([^}]*)\}/g, (_, tag) => {
    const lower = tag[0].toLowerCase() + tag.slice(1),
      word = told[tag] ?? told[lower];
    if (word === undefined || word === null) throw Error('Nobody knows {' + tag + '} in: ' + text);
    return told[tag] === undefined ? capital(String(word)) : String(word);
  });
