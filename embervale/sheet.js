// The character sheet: what a level, a class and the gear worn add up to.
import { gear } from './items.js';
import { talentList } from './abilities.js';

export const attributes = ['strength', 'agility', 'intellect', 'stamina', 'spirit'];
// What each class starts with, and what a level adds.
const growth = [
  { strength: [10, 2.2], agility: [6, 1], intellect: [4, 0.4], stamina: [8, 2], spirit: [5, 0.6] },
  { strength: [6, 0.8], agility: [10, 2.2], intellect: [5, 0.6], stamina: [7, 1.7], spirit: [6, 0.8] },
  { strength: [3, 0.3], agility: [4, 0.5], intellect: [10, 2.2], stamina: [6, 1.8], spirit: [9, 1.8] },
  { strength: [5, 0.7], agility: [4, 0.6], intellect: [10, 2.2], stamina: [6, 1.6], spirit: [10, 2] },
];
// The attribute that gives each class its power, and the one that finds the weak spot.
export const might = ['strength', 'agility', 'intellect', 'intellect'];
const keen = ['agility', 'agility', 'intellect', 'intellect'];
// The size of an ability leans mostly on this speed and a little on the weapon's own, so slow arms hit harder with
// abilities without leaving quick ones behind.
const pace = 2.2;
const unarmed = { damage: [1, 2], speed: 2, rate: 0.8, spell: 0 };

// The share of a physical blow that armour turns aside, against someone of the given level.
export const guard = (armor, level) => Math.min(0.75, armor / (armor + 34 + level * 9));

export function stats(p) {
  const s = { crit: 4, haste: 0, speed: 0, armor: 2 + p.level + (p.race === 3 ? 4 : 0) + (p.job === 0 ? 4 : 0) };
  for (const [name, [start, step]] of Object.entries(growth[p.job])) s[name] = Math.round(start + step * p.level);
  let arm = unarmed;
  for (const item of p.worn) {
    const it = item && gear(item);
    if (!it || it.broken) continue;
    if (it.slot === 4) arm = it;
    for (const [stat, n] of Object.entries(it.stats)) s[stat] += n;
  }
  // Ten minutes of weariness follow a bargain with the angel.
  if (p.weary) for (const name of attributes) s[name] = Math.round(s[name] * 0.75);
  const own = s[might[p.job]],
    soft = 4 + p.level / 2;
  s.health = 45 + p.level * 5 + s.stamina * 10 + (p.race === 0 ? 10 : 0);
  s.mana = p.job < 2 ? 100 : Math.round(80 + s.intellect * 3.6 + (p.race === 1 ? 15 : 0));
  s.crit += s[keen[p.job]] / soft;
  s.dodge = 3 + s.agility / soft;
  // Those who fight hand to hand turn blows aside with steel, and catch some on the shield.
  s.parry = p.job === 0 || p.job === 3 ? 5 : 0;
  s.block = p.job === 0 ? 12 : p.job === 3 ? 6 : 0;
  // Damage per second behind every plain blow, and the size of an ability with a strength of one.
  const brawn = (own * (p.job ? 1.05 : 1.25)) / pace,
    rate = p.job < 2 ? arm.rate + brawn : arm.rate;
  s.power = p.job < 2 ? (rate * (arm.speed + pace * 2)) / 3 : (arm.spell || 0) + own * 1.4;
  s.power = Math.round(s.power + (p.race === 2 ? 3 : 0));
  s.swing = arm.speed;
  const before = s.power;
  for (const t of talentList[p.job]) {
    const rank = p.talents?.[t.id];
    if (!rank || !t.stat) continue;
    s[t.stat] = t.mul ? Math.round(s[t.stat] * (1 + t.mul * rank)) : s[t.stat] + t.add * rank;
  }
  s.crit = Math.min(60, s.crit);
  s.haste = Math.min(60, s.haste);
  // One plain blow, from its weakest to its strongest.
  const muscle = p.job < 2 ? brawn * arm.speed : 0;
  s.damage = arm.damage.map((n) => Math.round(((n + muscle) * s.power) / before));
  return s;
}
