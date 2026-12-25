// The bars along the bottom: abilities, supplies, orders for a pet and the doors to every window.
import { $, make, clock } from './ui.js';
import { art, tile } from './icons.js';
import { tip } from './tooltip.js';
import { spellTip, goodTip, textTip, powerOf } from './cards.js';
import { abilities, spellbook } from './abilities.js';
import { text } from './frames.js';
import { trackIcons } from './surroundings.js';
import { capOf, onOption } from './settings.js';
import { steeds } from './tables/stable.js';

const helps = {
  mount: 'Ride your mount. You cannot ride in combat or underground.',
  onFoot: 'You have no horse yet. Stable masters lend you a pony for one trip, and sell you a horse from '
    + `level ${steeds[0].level} on.`,
  fish: 'Cast a line beside a village pond, then press again when it splashes.',
  hearth: 'Return to the settlement your Homeward Lantern is lit for.',
};
const orders = [
  ['petAttack', 'attack', 'Attack', 'fury', 'Send your pet at the enemy you have selected.'],
  ['petFollow', 'follow', 'Follow', 'speed', 'Call your pet back to your side.'],
  ['petStay', 'stay', 'Stay', 'wall', 'Your pet waits here and only defends itself.'],
  ['petGrowl', 'growl', 'Bristle', 'howl', 'Your pet draws the enemy’s anger onto itself.'],
];
// The doors to every window.
const doorsFor = (p) => [
  ['Character', 'plate', 'Your equipment, attributes and deeds.'],
  ['Bag', 'bag', 'Everything you carry.'],
  ['Spells', 'book', 'What your class can do.'],
  ['Talents', 'tree', 'Shape your class from level 4.'],
  ['Quests', 'scroll', 'Promises made and kept.'],
  ['Crafting', 'anvil', 'Turn gathered goods into something better.'],
  ['Party', 'banner', 'Travel with friends.'],
  ['World map', 'map', 'See the realm.'],
  ...(p.job === 1 ? [['Pets', 'paw', 'Call, train and command companions.']] : []),
  ['Game menu', 'cog', 'Settings, saving and help.'],
];
// Every picture that is always on the screen of this hero (prewarm.js paints them ahead of time).
export const screenIcons = (p) => [
  ...['potion', 'mana', 'mount' + p.mount, 'fish', 'hearth'],
  ...[...spellbook[p.job].map((a) => a.id), ...orders.map(([, , , icon]) => icon)],
  ...[...doorsFor(p).map(([, icon]) => icon), ...trackIcons],
];
export function actionBars(g, { menu, cast, signal }) {
  const { p } = g,
    actions = $('#actions'),
    tools = $('#tools'),
    petbar = $('#petbar');
  for (const el of [actions, tools, petbar]) el.replaceChildren();
  // Every cap shows the key of the moment, and changes when the player changes it.
  const caps = [];
  function cap(id) {
    const el = make('kbd', null, short(capOf(id)));
    caps.push([el, id]);
    return el;
  }
  onOption((key) => {
    if (key === 'keys') for (const [el, id] of caps) el.textContent = short(capOf(id));
  }, signal);

  function key(parent, id, name, action, url, content) {
    const b = make(
      'button',
      { onclick: () => cast(id), html: tile(url) + '<s></s>' },
      cap(action),
      make('em'),
    );
    b.setAttribute('aria-label', name);
    b.dataset.id = id;
    tip(b, content);
    parent.append(b);
    return { id, action, b, count: b.querySelector('em'), was: '' };
  }
  // What a hero learns after his first eight abilities has a row of its own above them, from the day the first of it
  // is near.
  const first = 8,
    spells = make('div.spells'),
    late = make('div.spells', { id: 'later' }),
    kit = make('div.kit');
  actions.append(late, spells, kit);
  const supply = (id) => () => (helps[id] ? null : goodTip(id, g.owned(id)));
  const keys = [
    ...g.spells.map((a, i) =>
      key(i < first ? spells : late, a.id, a.name, 'slot' + (i + 1), art(a.id), () => spellTip(a.id, p, powerOf(g))),
    ),
    key(kit, 'potion', 'Health Potion', 'potion', art('potion'), supply('potion')),
    key(kit, 'mana', 'Clearwater Potion', 'mana', art('mana'), supply('mana')),
    ...[
      ['mount', 'Mount', 'mount' + p.mount],
      ['fish', 'Fish', 'fish'],
      ['hearth', 'Hearth', 'hearth'],
    ].map(([id, name, icon]) => key(kit, id, name, id, art(icon),
      () => textTip(name, helps[id === 'mount' && !g.gallop ? 'onFoot' : id]))),
  ];
  let mount = p.mount;

  // ——— Orders for a pet ———
  const commands = orders.map(([action, order, name, icon, about]) => {
    const b = make(
      'button',
      { onclick: () => command(order), html: tile(art(icon)) + '<s></s>' },
      cap(action),
    );
    b.setAttribute('aria-label', 'Pet: ' + name.toLowerCase());
    tip(b, () => textTip(name, about));
    petbar.append(b);
    return { b, order };
  });
  function command(order) {
    if (g.petAlive) g.order(order);
  }

  const micro = {};
  for (const [name, icon, about] of doorsFor(p)) {
    const b = make(
      'button',
      { onclick: () => menu.key(name), html: tile(art(icon)) },
      make('span', null, name),
    );
    b.setAttribute('aria-label', name);
    tip(b, () => textTip(name + ' (' + (capOf(name) || 'Esc') + ')', about));
    tools.append(b);
    micro[name] = b;
  }
  const more = $('#more');
  function drawer(open) {
    tools.classList.toggle('open', open);
    more.setAttribute('aria-expanded', open);
  }
  more.onclick = () => drawer(!tools.classList.contains('open'));
  // A choice from the drawer closes it, and so does a touch on anything else.
  addEventListener('click', (e) => !more.contains(e.target) && drawer(false), { signal });
  drawer(false);

  const slots = Object.fromEntries(keys.map((k) => [k.action, k.id]));
  const calls = Object.fromEntries(orders.map(([action, order]) => [action, order]));
  return {
    // A key of these bars was pressed. Says whether it was one of theirs.
    act(id) {
      if (id in slots) cast(slots[id]);
      else if (id in calls) command(calls[id]);
      else return false;
      return true;
    },
    update() {
      late.hidden = !(p.level >= g.spells[first]?.level - 2);
      if (mount !== p.mount) {
        mount = p.mount;
        keys.find((k) => k.id === 'mount').b.firstChild.style.backgroundImage =
          'url(' + art('mount' + mount) + ')';
      }
      for (const k of keys) {
        const { left, share, known, afford, inRange } = g.readiness(k.id === 'mana' ? 'goodmana' : k.id);
        const count = k.id === 'potion' ? p.potions : k.id === 'mana' ? p.goods.mana : null;
        const busy =
          k.id === 'mount'
            ? p.riding
            : k.id === 'fish'
              ? g.fishing
              : k.id === 'hearth'
                ? g.casting?.hearth
                : g.casting?.id === k.id;
        const state = [
          !known && 'locked',
          left > 0 && 'cool',
          known && !afford && 'dry',
          known && !inRange && 'far',
          busy && 'active',
          g.queued?.id === k.id && 'next',
          count === 0 && 'empty',
        ]
          .filter(Boolean)
          .join(' ');
        if (k.was !== state) k.b.className = k.was = state;
        k.b.style.setProperty('--share', share.toFixed(3));
        text(
          k.count,
          !known
            ? 'Lv ' + abilities[k.id].level
            : left > 1.05
              ? clock(left).replace('s', '')
              : count === null
                ? ''
                : String(count),
        );
        k.b.disabled = !!p.corpse || !!g.flight;
      }
      micro.Talents.classList.toggle('ready', g.freePoints > 0);
      const pet = g.petAlive && !!g.order;
      petbar.hidden = !pet;
      if (pet)
        for (const { b, order } of commands) {
          b.setAttribute('aria-pressed', g.pet.order === order);
          const { share } = order === 'growl' ? g.readiness('growl') : { share: 0 };
          b.classList.toggle('cool', share > 0);
          b.style.setProperty('--share', share.toFixed(3));
        }
    },
  };
}
// Caps on small buttons have little room: 'Shift T' becomes '⇧T'.
const short = (cap) => cap.replace('Shift ', '⇧').replace(' button', '').slice(0, 5);
