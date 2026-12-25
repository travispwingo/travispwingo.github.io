// What a hero reads about a quest that is under way: what is still to be done, or that it is done. For the list on the
// screen, the book of quests and the map, which all have to say the same.
import { zones } from './realm.js';

// Where a person lives: the name of the town or village, and '' for a place where nobody lives.
const homeOf = (g, who) => zones[who.zone]?.town ?? g.world?.card(who.land)?.town ?? '';

// Everything is counted. The rules know no more, and a visit has nothing to count.
const full = (g, q) => g.progress(q) >= q.need;
const asks = (q) => q.kind === 'visit' || q.kind === 'judge';
// Only what is counted and full, and leads back to whoever asked for it, is done: whoever has a sack to bring to
// somebody has not brought it yet.
export const ripe = (g, q) => full(g, q) && !asks(q) && q.receiver.kind !== 'spot' && q.receiver.id === q.giver.id;
// "Bring the sacks to Silas Mossop in Oat Thorpe", "Return to Cora Mossop", without a dot. The town is only named
// where the hero has to go to another one.
export function aim(g, q) {
  const { receiver: who, giver } = q,
    town = who.kind === 'spot' ? '' : homeOf(g, who),
    words = ripe(g, q) ? 'Return to ' + who.name
      : full(g, q) && !asks(q) ? (who.kind === 'spot' ? 'Look around' : 'Speak with ' + who.name)
      : q.task.replace(/\.$/, ''),
    there = town && !words.includes(town) && words.includes(who.name)
      && (town !== homeOf(g, giver) || (who.land ?? who.zone) !== g.zone.id);
  return words + (there ? ' in ' + town : '');
}
// "3/5" or "Done", and '' where there is nothing to count or nothing left of it.
export const tally = (g, q) => (ripe(g, q) ? 'Done' : full(g, q) || asks(q) ? '' : g.progress(q) + '/' + q.need);
