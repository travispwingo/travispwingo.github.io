// Who the people of a village are beyond their name: the temper in which they speak, and what ties them to each
// other. Both come from the words of their place, so they are the same at every visit and nothing is saved.
import { dice, shuffled } from './words.js';

// A temper is a habit of speech. Dry says the serious thing sideways, gruff gives orders and explains afterwards,
// gentle talks about somebody else, grand announces, anxious counts things, plain says it in six words.
export const TEMPERS = ['dry', 'gruff', 'gentle', 'grand', 'anxious', 'plain'];
// What two people can be to each other: the word for a woman and for a man, as the other one says it.
const TIES = {
  sibling: ['sister', 'brother'],
  spouse: ['wife', 'husband'],
  teacher: ['old teacher', 'old teacher'],
  pupil: ['pupil', 'pupil'],
  rival: ['rival', 'rival'],
  neighbour: ['neighbour', 'neighbour'],
  cousin: ['cousin', 'cousin'],
  friend: ['oldest friend', 'oldest friend'],
};
const BACK = { teacher: 'pupil', pupil: 'teacher' };
const DEALT = ['sibling', 'spouse', 'teacher', 'rival', 'neighbour', 'cousin', 'friend'];
// Somebody behind a counter speaks as his guests expect it, as far as the two tempers go.
const LEANS = {
  Innkeeper: ['dry', 'gentle', 'plain'], Blacksmith: ['gruff', 'plain', 'dry'], Warden: ['plain', 'gruff', 'grand'],
  Quartermaster: ['anxious', 'dry', 'grand'], Herbalist: ['gentle', 'dry', 'anxious'],
};

const casts = new WeakMap();
// The people of a village, each with `first` (what friends say), `temper` and `tie` ({ to: its number, kind }).
export function castOf(plan) {
  if (casts.has(plan)) return casts.get(plan);
  const { id, folk } = plan,
    order = shuffled(TEMPERS, id, 'temper'),
    all = folk.map((f, n) => {
      const leans = LEANS[f.role];
      return { ...f, n, place: id, first: f.name.split(' ')[0],
        temper: leans ? leans[Math.floor(dice(id, 'lean', n) * leans.length)] : order[n % order.length] };
    });
  // Two and two belong together. Married people live as long as the story lasts, so a pair stays a pair.
  const pairs = shuffled(all, id, 'pair'),
    kinds = shuffled(DEALT, id, 'tie');
  for (let k = 0; k + 1 < pairs.length; k += 2) {
    const [a, b] = [pairs[k], pairs[k + 1]];
    let kind = kinds[(k / 2) % kinds.length];
    if (kind === 'spouse' && a.woman === b.woman) kind = 'sibling';
    a.tie = { to: b.n, kind };
    b.tie = { to: a.n, kind: BACK[kind] ?? kind };
  }
  casts.set(plan, all);
  return all;
}

// Everything a text may say about somebody, under the letter of his part: {b}, {b.full}, {b.he}, {b.sibling} ...
export function introduce(told, key, f) {
  const [he, him, his, self] = f.woman ? ['she', 'her', 'her', 'herself'] : ['he', 'him', 'his', 'himself'];
  Object.assign(told, {
    [key]: f.first ?? f.name, [key + '.full']: f.name, [key + '.he']: he, [key + '.him']: him, [key + '.his']: his,
    [key + '.self']: self, [key + '.role']: 'the ' + (f.role || 'stranger').toLowerCase(),
  });
  for (const [kind, words] of Object.entries(TIES)) told[key + '.' + kind] = words[f.woman ? 0 : 1];
  if (f.tie) told[key + '.tie'] = TIES[f.tie.kind][f.woman ? 0 : 1];
  return told;
}
