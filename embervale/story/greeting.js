// What somebody says before there is talk of work. First what the hero has done for him, because that is what a person
// would mention; then what is wrong in his land, then his trade, his land and himself. Nobody says what the hero has
// heard among the last thirty sentences, from whomever it was, and nobody speaks of what cannot be seen.
import { landId, landNumber } from '../world.js';
import { CALM, KNOWN, TROUBLES } from '../tables/sayings.js';
import { LANDS, TRADES } from '../tables/talk.js';
import { castOf, introduce } from './cast.js';
import { village } from './ground.js';
import { hear, unheard } from './heard.js';
import { ending, storyOf, taleOf } from './offers.js';
import { tell } from './steps.js';
import { STAGES, troubleOf } from './trouble.js';
import { fill, mixWords, shuffled } from './words.js';

// Said by somebody of the towns or villages, or '' when he has nothing left to say. `calls` are the short things that
// are shouted in the towns of the heart.
export function hello(world, hero, { id, role, zone, hums }, calls = []) {
  const s = storyOf(hero),
    say = (lines) => {
      const line = unheard(s, lines);
      if (line) hear(s, line);
      return line;
    };
  // Whoever lives in a tale only hums to himself.
  if (hums) return say(hums);
  const n = String(id).startsWith('p:') ? landNumber(zone) : -1;
  // The people of the heart have a trade as well, but no trouble that the stories know of.
  if (n < 0 || !world.open) return say([...shuffled(calls, id, 'call', s.day), ...shuffled(TRADES[role] ?? TRADES.traveler, id, 'trade', s.day)]);
  const land = landId(n),
    cast = castOf(village(world, land)),
    me = cast.find((f) => f.id === id),
    { kind, stage } = troubleOf(world, land, s),
    lines = [];
  if (!me) return '';
  for (const [tale, k, count, choice] of [...s.done].reverse()) {
    const t = lines.length < 2 && taleOf(tale),
      T = t && (k === n || t.cast) && tell(world, landId(k), t, count);
    if (T && Object.values(T.who).some((f) => f.id === id)) lines.push(fill(ending(t, choice).later ?? '', T.told));
  }
  const sorrows = TROUBLES[kind][STAGES[stage]] ?? [],
    mix = (list, ...words) => shuffled(list ?? [], id, ...words);
  // The lines about the trouble are dealt out: every day others begin with one, each with his own, and the rest begin
  // with themselves. A whole village with the same sentence on its lips is no village.
  const rank = (cast.indexOf(me) + mixWords(land, 'trouble', s.day, stage)) % cast.length;
  if (rank < sorrows.length) lines.push(sorrows[rank]);
  if (s.people[id]) {
    const tie = me.tie && introduce({}, 'a', me)['a.tie'];
    lines.push(...mix(KNOWN.filter((x) => tie || !x.includes('{tie}')), 'known').slice(0, 1).map((x) => fill(x, { tie })));
  }
  // Then his trade, his land and his trouble take turns, and when all of that is told, the day.
  const rows = [mix(TRADES[role], 'trade'), mix(LANDS[world.card(land).kind], 'land'), mix(sorrows, 'more')],
    first = mixWords(id, s.day) % 2;
  for (let k = 0; k < 10; k++) for (let j = 0; j < 3; j++) lines.push(rows[j < 2 ? (j + first) % 2 : 2][k]);
  if (stage < 2) lines.push(...mix(CALM, 'calm'));
  return say(lines);
}
