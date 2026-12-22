// Tooltips for mouse, keyboard and touch. Any element can carry one: tip(element, () => node).
import { $, make, clock } from './ui.js';
import { gear, slots, money, qualities } from './items.js';
import { abilities, describe, resources, tuned } from './abilities.js';
import { classes, stats } from './realm.js';
import { goods, materials } from './crafts.js';

const notes = new WeakMap();
let box, owner, press;
export function tip(el, content) {
  notes.set(el, content);
  return el;
}
export function hideTip() {
  clearTimeout(press);
  owner = null;
  box?.remove();
}
function show(el) {
  const content = notes.get(el)?.();
  if (!content) return hideTip();
  owner = el;
  box ??= make('div.tip', { role: 'tooltip' });
  box.replaceChildren(content);
  // Windows live in the browser's top layer, so their tooltips must be inside them.
  ($('#panel').open ? $('#panel') : document.body).append(box);
  const r = el.getBoundingClientRect(),
    { offsetWidth: w, offsetHeight: h } = box;
  let x = r.right + 10,
    y = r.top - 6;
  if (x + w > innerWidth - 8) x = r.left - w - 10;
  if (x < 8 || r.top > innerHeight - 130) {
    x = r.left + r.width / 2 - w / 2;
    y = r.top - h - 10;
    if (y < 8) y = r.bottom + 10;
  }
  box.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px';
  box.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + 'px';
}
function carrier(node) {
  while (node && !notes.has(node)) node = node.parentElement;
  return node;
}
// A page can change beneath a resting pointer. Only a hand that really moved is asking to read something.
let still = '';
const spot = (e) => e.clientX + ',' + e.clientY;
document.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType !== 'mouse' || spot(e) === still) return;
    still = spot(e);
    const el = e.buttons ? null : carrier(e.target);
    if (el === owner) return;
    if (el) show(el);
    else if (owner) hideTip();
  },
  true,
);
document.addEventListener('pointerover', (e) => {
  if (owner && e.pointerType === 'mouse' && carrier(e.target) !== owner) hideTip();
});
document.addEventListener('focusin', (e) => {
  const el = carrier(e.target);
  if (el && e.target.matches(':focus-visible')) show(el);
  else if (owner && !owner.contains(e.target)) hideTip();
});
// Touch: hold for a moment to read, and lifting the finger afterwards does not press the button.
document.addEventListener(
  'pointerdown',
  (e) => {
    const el = carrier(e.target);
    hideTip();
    still = spot(e);
    if (e.pointerType === 'mouse') return;
    if (el) press = setTimeout(() => (press = show(el)), 420);
  },
  true,
);
for (const type of ['pointerup', 'pointercancel'])
  document.addEventListener(type, () => clearTimeout(press), true);
document.addEventListener(
  'click',
  (e) => {
    if (e.pointerType === 'mouse' || !owner?.contains(e.target) || !e.detail) return hideTip();
    e.preventDefault();
    e.stopPropagation();
  },
  true,
);
document.addEventListener('contextmenu', (e) => {
  if (carrier(e.target)) e.preventDefault();
});
$('#panel').addEventListener('close', hideTip);

// ——— What tooltips say ———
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
  health: 'Health',
  mana: 'Mana',
  power: 'Power',
  armor: 'Armor',
  crit: 'Critical chance',
  haste: 'Haste',
  speed: 'Run speed',
};
const unit = (stat) => (stat === 'crit' || stat === 'haste' || stat === 'speed' ? '%' : '');
const weapons = ['Sword', 'Bow', 'Staff', 'Scepter'];
const line = (text, style = '') => make('p' + (style && '.' + style), null, text);
function itemLines(item, p, heading) {
  const it = gear(item);
  const wrong = it.job !== null && it.job !== p.job;
  return make(
    'div.card.q' + it.quality,
    null,
    heading && line(heading, 'dim'),
    make('h4', null, it.name),
    make(
      'p.split',
      null,
      make('span', null, slots[it.slot]),
      make('span', null, it.slot === 4 ? weapons[it.job] : qualities[it.quality].name),
    ),
    Object.entries(it.stats).map(([stat, n]) => line('+' + n + unit(stat) + ' ' + statNames[stat], 'stat')),
    wrong && line('Classes: ' + classes[it.job][0], 'bad'),
    line('Item level ' + it.tier, 'dim'),
    it.note && line('“' + it.note + '”', 'lore'),
  );
}
// Full item card, with the piece it would replace and the difference between them.
export function itemTip(item, p, { price, hint, worn = false } = {}) {
  const it = gear(item),
    old = p.worn[it.slot];
  const card = itemLines(item, p);
  if (price !== undefined) card.append(make('p.split', null, make('span', null, 'Price'), coins(price)));
  else card.append(make('p.split', null, make('span', null, 'Sells for'), coins(it.value)));
  if (!worn && (it.job === null || it.job === p.job)) {
    const was = old ? gear(old).stats : {};
    const change = make('div.change');
    for (const stat of Object.keys({ ...it.stats, ...was })) {
      const n = (it.stats[stat] || 0) - (was[stat] || 0);
      if (n)
        change.append(
          line(
            (n > 0 ? '+' : '−') + Math.abs(n) + unit(stat) + ' ' + statNames[stat],
            n > 0 ? 'good' : 'bad',
          ),
        );
    }
    if (change.childElementCount)
      card.append(line(old ? 'Compared with what you wear' : 'If you wear this', 'dim'), change);
  }
  if (hint) card.append(line(hint, 'hint'));
  return make('div.cards', null, card, !worn && old && itemLines(old, p, 'Currently worn'));
}
export function goodTip(key, count, hint) {
  const info =
    key === 'potion'
      ? { name: 'Health Potion', text: 'Restore 55% of your health. Works in combat.' }
      : key === 'fish'
        ? { name: 'Silverfin', text: 'Good eating. Spirit animals agree.', value: 3 }
        : goods[key] || { ...materials[key], text: 'Used in crafting and by villagers in need.' };
  return make(
    'div.card.q1',
    null,
    make('h4', null, info.name),
    line(info.text, 'use'),
    count !== undefined && line('You have ' + count, 'dim'),
    materials[key] && make('p.split', null, make('span', null, 'Sells for'), coins(materials[key].value)),
    hint && line(hint, 'hint'),
  );
}
export function spellTip(id, p, power, hint) {
  const a = tuned(p, id),
    cast = a.channel
      ? 'Channeled ' + a.cast + ' sec'
      : a.cast
        ? a.cast.toFixed(1).replace('.0', '') + ' sec cast'
        : 'Instant';
  return make(
    'div.card.spell',
    null,
    make('h4', null, a.name),
    make(
      'p.split',
      null,
      make(
        'span',
        null,
        a.cost
          ? a.cost + ' ' + resources[p.job].name.toLowerCase()
          : a.gain
            ? 'Builds ' + a.gain + ' ' + resources[p.job].name.toLowerCase()
            : 'No cost',
      ),
      make('span', null, a.range ? a.range + ' m range' : 'Self'),
    ),
    make(
      'p.split',
      null,
      make('span', null, cast),
      make('span', null, a.cool ? Math.round(a.cool * 10) / 10 + ' sec cooldown' : ''),
    ),
    line(describe(a, power), 'use'),
    p.level < abilities[id].level && line('Unlocks at level ' + abilities[id].level, 'bad'),
    hint && line(hint, 'hint'),
  );
}
const effects = { power: 'power', haste: 'haste', speed: 'run speed', taken: 'damage taken' };
export function auraTip(a, now) {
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
    line(parts.join('. ') + '.', 'use'),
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
