// What a hero has heard already, small enough for his save: which tales were told to him and in the how-manieth village
// of his way, and the last sentences that somebody has said to him in passing. A tale is written as three letters that
// come from its id, a digit for how often, and the number of the village; a sentence as four letters.
import { errands, lines } from './tales.js';
import { mixWords } from './words.js';

// Villages on the way of a hero before a tale may come back to him, and sentences before one may be said again.
export const AWAY = 6,
  LAST = 30;
export const mark = (words, long) => (mixWords(words) % 36 ** long).toString(36).padStart(long, '0');
const byMark = new Map([...lines, ...errands].map((t) => [mark(t.id, 3), t.id])),
  read = new WeakMap(); // the last reading of a story, by the story

// Which tales he knows, as id -> [how often, in which village of his way it was told last].
export function toldOf(s) {
  const old = read.get(s);
  if (old && old.text === s.heard) return old.told;
  const told = new Map();
  // Saves of the first days counted what had been brought home.
  for (const [id, [times]] of Object.entries(s.seen ?? {})) told.set(id, [times, 0]);
  for (const x of (s.heard ?? '').split(' ').filter(Boolean))
    if (byMark.has(x.slice(0, 3))) told.set(byMark.get(x.slice(0, 3)), [parseInt(x[3], 36), parseInt(x.slice(4), 36)]);
  read.set(s, { text: s.heard, told });
  return told;
}
// A tale is told in the village where he is now. `more` is 0 when it was only brought to its end.
export function tellOnce(s, id, more = 1) {
  const told = toldOf(s);
  told.set(id, [Math.min(35, (told.get(id)?.[0] ?? 0) + more), s.way]);
  s.seen = {};
  s.heard = [...told].map(([one, [times, way]]) => mark(one, 3) + times.toString(36) + way.toString(36)).join(' ');
  read.set(s, { text: s.heard, told });
}

// The first of these sentences that nobody has said to him lately, or '' when he knows them all by heart.
export function unheard(s, sentences) {
  const known = (s.lines ?? '').split(' ');
  return sentences.find((x) => x && !known.includes(mark(x, 4))) ?? '';
}
export function hear(s, sentence) {
  s.lines = [...(s.lines ?? '').split(' ').filter(Boolean), mark(sentence, 4)].slice(-LAST).join(' ');
}
