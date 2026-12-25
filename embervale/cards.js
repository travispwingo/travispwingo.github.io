// What tooltips say: cards for gear, goods, abilities, auras and plain words.
import { make, clock } from './ui.js';
import { gear, slots, money, qualities, kinds, resale } from './items.js';
import { abilities, describe, rankOf, rankAt, resources, risesBy, roman, tuned } from './abilities.js';
import { LAST } from './tables/climb.js';
import { classes, stats } from './realm.js';
import { goodInfo, materials } from './crafts.js';

export const coins = (n) =>
  make(
    'span.coins',
    { 'aria-label': money(n) },
    money(n)
      .split(' ')
      .map((part) =>
        make('b.' + { g: 'gold', s: 'silver', c: 'copper' }[part.at(-1)], null, part.slice(0, -1)),
      ),
  );
export const statNames = {
  strength: 'Strength',
  agility: 'Agility',
  intellect: 'Intellect',
  stamina: 'Stamina',
  spirit: 'Spirit',
  health: 'Health',
  mana: 'Mana',
  power: 'Power',
  armor: 'Armor',
  crit: 'Critical chance',
  haste: 'Haste',
  speed: 'Run speed',
};
const unit = (stat) => (stat === 'crit' || stat === 'haste' || stat === 'speed' ? '%' : '');
const line = (text, style = '') => make('p' + (style && '.' + style), null, text);
const split = (left, right, style = '') =>
  make('p.split' + (style && '.' + style), null, make('span', null, left), make('span', null, right));
const tenth = (n) => (Math.round(n * 10) / 10).toFixed(1);

// Lighter kinds can be borrowed, heavier ones cannot.
const heavier = ['Cloth', 'Leather', 'Mail', 'Plate'];
export function whyNot(item, p) {
  const it = gear(item);
  if (it.job !== null && it.job !== p.job) return 'class';
  if (heavier.indexOf(it.kind) > heavier.indexOf(kinds[p.job])) return 'kind';
  return it.needs > p.level ? 'level' : '';
}
function itemLines(item, p, heading) {
  const it = gear(item),
    wrong = whyNot(item, p),
    { armor, ...rest } = it.stats;
  const kind = make('span' + (wrong === 'kind' ? '.bad' : ''), null, it.kind || '');
  return make(
    'div.card.q' + it.quality,
    null,
    heading && line(heading, 'dim'),
    make('h4', null, it.name),
    make('p.split', null, make('span', null, slots[it.slot]), kind),
    it.damage && [
      split(it.damage.join('–') + ' Damage', 'Speed ' + it.speed.toFixed(2)),
      line('(' + tenth(it.rate) + ' damage per second)'),
    ],
    armor && line(armor + ' Armor'),
    Object.entries(rest).map(([stat, n]) => line('+' + n + unit(stat) + ' ' + statNames[stat], 'stat')),
    it.spell && line('+' + it.spell + ' damage and healing of spells', 'good'),
    it.wear > 0 &&
      line(
        'Durability ' + (100 - it.wear) + '%' + (it.broken ? ' · broken' : ''),
        it.wear > 79 ? 'bad' : 'dim',
      ),
    it.job !== null && line('Classes: ' + classes[it.job][0], wrong === 'class' ? 'bad' : 'dim'),
    it.needs > 1 && line('Requires level ' + it.needs, wrong === 'level' ? 'bad' : ''),
    line(qualities[it.quality].name + ' · item level ' + it.tier, 'dim'),
    it.note && line('“' + it.note + '”', 'lore'),
  );
}
// What would change if this took the place of what is worn.
function changes(it, old) {
  const list = make('div.change'),
    was = old?.stats || {};
  const say = (n, words) => {
    if (Math.abs(n) >= 0.1)
      list.append(line((n > 0 ? '+' : '−') + words(Math.abs(n)), n > 0 ? 'good' : 'bad'));
  };
  if (it.rate) say(it.rate - (old?.rate || 0), (n) => tenth(n) + ' damage per second');
  if (it.spell || old?.spell)
    say((it.spell || 0) - (old?.spell || 0), (n) => n + ' spell damage and healing');
  for (const stat of Object.keys({ ...it.stats, ...was }))
    say((it.stats[stat] || 0) - (was[stat] || 0), (n) => n + unit(stat) + ' ' + statNames[stat]);
  return list;
}
// Full item card, with the piece it would replace and the difference between them.
export function itemTip(item, p, { price, hint, worn = false } = {}) {
  const it = gear(item),
    old = p.worn[it.slot],
    card = itemLines(item, p);
  card.append(
    make(
      'p.split',
      null,
      make('span', null, price === undefined ? 'Sells for' : 'Price'),
      coins(price ?? resale(item)),
    ),
  );
  const fits = !worn && !['class', 'kind'].includes(whyNot(item, p));
  if (fits) {
    const change = changes(it, old && gear(old));
    if (change.childElementCount)
      card.append(line(old ? 'Compared with what you wear' : 'If you wear this', 'dim'), change);
  }
  if (hint) card.append(line(hint, 'hint'));
  return make('div.cards', null, card, fits && old && itemLines(old, p, 'Currently worn'));
}
export function goodTip(key, count, hint) {
  const info = goodInfo(key);
  return make(
    'div.card.q1',
    null,
    make('h4', null, info.name),
    line(info.text, 'use'),
    count !== undefined && line('You have ' + count, 'dim'),
    (materials[key] || key === 'fish') &&
      make('p.split', null, make('span', null, 'Sells for'), coins(info.value)),
    hint && line(hint, 'hint'),
  );
}
// The dry facts of an ability: what it costs, how far it reaches, how long it takes.
export function spellFacts(id, p) {
  const a = tuned(p, id),
    fuel = resources[p.job].name.toLowerCase();
  return {
    a,
    cost: a.cost ? a.cost + ' ' + fuel : a.gain ? 'Builds ' + a.gain + ' ' + fuel : 'No cost',
    range: a.range ? a.range + ' m range' : 'Self',
    cast: a.channel
      ? 'Channeled ' + a.cast + ' sec'
      : a.cast
        ? Math.round(a.cast * 100) / 100 + ' sec cast'
        : 'Instant',
    cool: a.cool ? Math.round(a.cool * 10) / 10 + ' sec cooldown' : '',
  };
}
// Its name with the rank it has reached, once there is more than one.
export function rankName(id, p) {
  const rank = rankOf(id, p.level);
  return abilities[id].name + (rank > 1 ? ' ' + roman(rank) : '');
}
// The level at which it grows again, and what that brings.
function growth(id, p) {
  for (let l = Math.max(21, p.level + 1); l <= LAST; l++) {
    const next = rankAt(p.job, l);
    if (next?.ability.id === id) return 'Rank ' + roman(next.rank) + ' at level ' + l + ': ' + risesBy(next.ability);
  }
  return '';
}
export function spellTip(id, p, power, hint) {
  const { a, cost, range, cast, cool } = spellFacts(id, p),
    grows = p.level >= 18 && growth(id, p);
  return make(
    'div.card.spell',
    null,
    make('h4', null, rankName(id, p)),
    split(cost, range),
    split(cast, cool),
    line(describe(a, power), 'use'),
    grows && line(grows, 'dim'),
    p.level < abilities[id].level && line('Unlocks at level ' + abilities[id].level, 'bad'),
    hint && line(hint, 'hint'),
  );
}
const effects = {
  power: 'power',
  haste: 'haste',
  speed: 'run speed',
  taken: 'damage taken',
  pack: 'damage of your pet',
};
export function auraTip(a, now) {
  if (a.about) return textTip(a.name, a.about, clock(a.until - now) + ' left');
  const parts = Object.entries(a.mods || {}).map(
    ([k, m]) => (m > 1 ? '+' : '−') + Math.round(Math.abs(m - 1) * 100) + '% ' + effects[k],
  );
  if (a.stun) parts.push('Cannot act');
  if (a.root) parts.push('Cannot move');
  if (a.hex) parts.push('A harmless hare');
  if (a.rage) parts.push('Strikes harder and faster');
  if (a.absorb) parts.push('Absorbs ' + Math.round(a.absorb) + ' damage');
  if (a.tick?.dmg) parts.push(Math.round(a.tick.dmg) + ' damage every ' + a.tick.every + ' sec');
  if (a.tick?.pct)
    parts.push('Restores ' + Math.round(a.tick.pct * 100) + '% every ' + a.tick.every + ' sec');
  return make(
    'div.card.spell',
    null,
    make('h4', null, a.name),
    parts.length && line(parts.join('. ') + '.', 'use'),
    line(clock(a.until - now) + ' left', 'dim'),
  );
}
export const textTip = (title, text, hint) =>
  make(
    'div.card.spell',
    null,
    make('h4', null, title),
    text && line(text, 'use'),
    hint && line(hint, 'hint'),
  );
export const powerOf = (g) => stats(g.p).power * g.mod(g.p, 'power');
