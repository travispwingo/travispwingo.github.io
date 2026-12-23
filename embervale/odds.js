// One roll decides every blow. The outcomes are laid end to end on a line of a hundred, in the order of the list, and
// whatever they leave over is a plain hit. An outcome late in the list is pushed off the end when the others need the room.
export const outcomes = ['miss', 'dodge', 'parry', 'block', 'glance', 'crit', 'crush'];

// A blow misses more often the higher the other one stands: gently for two levels, steeply beyond.
export const missChance = (gap) => (gap <= 2 ? Math.max(1, 5 + gap) : 7 + (gap - 2) * 4);
// Magic never misses its mark, but a stronger will resists it.
export const resistChance = (gap) => (gap <= 2 ? Math.max(1, 4 + gap) : 6 + (gap - 2) * 5);

// What creatures do about a blow that comes from the front.
const wits = { beast: [5, 0], humanoid: [5, 5], undead: [3, 3], elemental: [2, 0], giant: [1, 4], dragon: [1, 0] };

// The hero, a pet or a companion strikes a creature `gap` levels above. `plain` is an ordinary swing, which glances off
// hide it is not used to; abilities never glance. `behind` takes away dodge, parry and shield.
export function strikeOdds({ gap, type, shield = false, crit, plain = false, behind = false, ranged = false }) {
  const [dodge, parry] = wits[type] || wits.beast,
    more = Math.max(0, gap) * 0.5;
  return {
    miss: missChance(gap),
    dodge: behind ? 0 : dodge + more,
    parry: behind || ranged || !parry ? 0 : parry + more,
    block: behind || !shield ? 0 : 22,
    glance: plain && !ranged ? Math.max(0, gap) * 10 : 0,
    crit: Math.max(0, crit - Math.max(0, gap)),
    crush: 0,
  };
}
// A creature `gap` levels above strikes somebody who wears `s`, the stats of the hero, or anyone else's few defences.
export function woundOdds({ gap, s, behind = false, ranged = false }) {
  const less = Math.max(0, gap) * 0.4;
  return {
    miss: Math.max(1, 5 - Math.max(0, gap) + Math.max(0, -gap)),
    dodge: behind || ranged ? 0 : Math.max(0, (s.dodge || 0) - less),
    parry: behind || ranged ? 0 : Math.max(0, (s.parry || 0) - less),
    block: behind ? 0 : Math.max(0, (s.block || 0) - less),
    glance: 0,
    crit: 5,
    crush: gap > 2 ? (gap - 2) * 10 : 0,
  };
}
export const spellOdds = ({ gap, crit }) => ({ miss: resistChance(gap), crit });

export function rollOn(table, die = Math.random() * 100) {
  for (const name of outcomes) {
    die -= table[name] || 0;
    if (die < 0) return name;
  }
  return 'hit';
}
// How much of the damage each outcome lets through. A spell's critical blow is gentler than a blade's.
export const share = { miss: 0, dodge: 0, parry: 0, block: 0.6, glance: 0.75, hit: 1, crit: 2, crush: 1.5 };
export const spellCrit = 1.5;
