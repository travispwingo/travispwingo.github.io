// The character window: the hero among his gear, what he is made of, his trades, horses and feats.
import { mounts, classes, races, stats, slots, gear, xpFor } from './realm.js';
import { guard, might, attributes } from './sheet.js';
import { make, message } from './ui.js';
import { art, itemArt, tile } from './icons.js';
import { itemTip, textTip, statNames, coins, powerOf } from './cards.js';
import { tip } from './tooltip.js';
import { resources } from './abilities.js';
import { trades, skills, feats } from './crafts.js';
import { LAST } from './tables/climb.js';
import { steeds } from './tables/stable.js';

const spellOut = (n) => n.replace(/^./, (x) => x.toUpperCase());
const tenth = (n) => Math.round(n * 10) / 10;
export function mirror(g, kit) {
  const { p } = g;
  const melee = p.job === 0 || p.job === 3;
  // What each attribute does for this class, in a sentence.
  function about(name, s) {
    const n = s[name],
      own = might[p.job] === name,
      words = [];
    if (own)
      words.push(
        p.job < 2
          ? 'Your main attribute. Every point makes your blows and shots stronger.'
          : 'Your main attribute. Every point makes your spells stronger.',
      );
    if (name === 'strength' && !own) words.push('The strength of warriors. It does little for you.');
    if (name === 'agility')
      words.push(
        'You dodge ' +
          tenth(s.dodge) +
          '% of the blows of an equal foe.' +
          (p.job < 2 ? ' It also helps you find the weak spot.' : ''),
      );
    if (name === 'intellect')
      words.push(
        p.job < 2
          ? 'The gift of casters. It does little for you.'
          : 'It fills your well of mana, ' + s.mana + ' in all, and helps spells find the weak spot.',
      );
    if (name === 'stamina') words.push('Ten health for each point: ' + n * 10 + ' of your ' + s.health + '.');
    if (name === 'spirit') words.push('Health and mana come back faster when you catch your breath.');
    return words.join(' ');
  }
  function facts(s) {
    const turned = Math.round(guard(s.armor, p.level) * 100);
    const left = attributes.map((name) => [statNames[name], s[name], about(name, s)]);
    const right = [
      [
        'Armor',
        s.armor,
        'Turns aside ' + turned + '% of the damage of physical blows from foes of your level.',
      ],
      [
        'Damage',
        s.damage.join('–'),
        'One plain ' +
          (p.job === 1 ? 'shot' : 'blow') +
          ' every ' +
          tenth(s.swing / (1 + s.haste / 100)) +
          ' seconds.',
      ],
      ['Power', Math.round(powerOf(g)), 'Every ability grows with your power.'],
      [
        'Critical',
        tenth(s.crit) + '%',
        'The chance to strike for twice the damage.' +
          (s.haste ? ' Your haste is ' + tenth(s.haste) + '%.' : ''),
      ],
      [
        'Dodge',
        tenth(s.dodge) + '%',
        'The chance to step out of the way of a blow.' +
          (melee ? ' You parry ' + s.parry + '% and block ' + s.block + '%.' : ''),
      ],
    ];
    return [left, right];
  }
  function sheet(el) {
    const s = stats(p),
      doll = make('div.doll'),
      stage = make('div.stage'),
      canvas = make('canvas', { width: 520, height: 640 });
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'Your hero. Drag to turn.');
    stage.append(canvas);
    const again = kit.again('Character');
    const side = (list) =>
      make(
        'div.side',
        null,
        list.map((slot) => {
          const item = p.worn[slot];
          if (!item) {
            const b = kit.slotOf(
              itemArt({ s: slot, l: 1, q: 1, a: 0, ...(slot === 4 ? { w: p.job } : { j: p.job }) }),
              0,
              slots[slot] + ', empty',
              0,
              () => kit.show('Bag'),
              () => textTip(slots[slot], 'Nothing worn here yet.'),
            );
            b.classList.add('bare');
            return b;
          }
          const it = gear(item);
          const b = kit.slotOf(
            itemArt(item),
            it.quality,
            slots[slot] + ': ' + it.name,
            0,
            (e) => {
              if (e.shiftKey) return kit.mention(item);
              if (p.bag.length >= 40) return message('Your bag is full.', 'refusal');
              g.remove(slot);
              again();
            },
            () => itemTip(item, p, { worn: true, hint: 'Click to take off' }),
          );
          if (it.broken) b.classList.add('broken');
          return b;
        }),
      );
    doll.append(side([3, 5, 9, 0, 6]), stage, side([7, 1, 2, 8, 4]));
    const list = make('div.stats');
    for (const part of facts(s)) {
      const dl = make('dl');
      for (const [name, value, words] of part) {
        const line = make('div', { tabIndex: 0 }, make('dt', null, name), make('dd', null, String(value)));
        tip(line, () => textTip(name + ' ' + value, words));
        dl.append(line);
      }
      list.append(dl);
    }
    el.append(
      make('p.title', null, 'Level ' + p.level + ' ' + races[p.race][0] + ' ' + classes[p.job][0]),
      doll,
      list,
      make(
        'p.note',
        null,
        p.level >= LAST
          ? 'Level ' + LAST + '. The summit.'
          : p.xp + ' / ' + xpFor(p.level) + ' experience' + (p.rested ? ' · rested' : ''),
        ' · ' +
          s.health +
          ' health · ' +
          s.mana +
          ' ' +
          (p.job < 2 ? resources[p.job].name.toLowerCase() : 'mana'),
      ),
    );
    return canvas;
  }
  function professions(el) {
    const icons = {
      herbalism: 'herb0',
      mining: 'pick',
      alchemy: 'mortar',
      smithing: 'anvil',
      cooking: 'feast',
    };
    for (const skill of skills)
      kit.row(
        el,
        art(icons[skill]),
        spellOut(skill),
        trades[skill]
          ? 'Work beside a ' + trades[skill].at.toLowerCase()
          : skill === 'mining'
            ? 'Veins glint in the hills'
            : 'Blossoms grow in every meadow',
        kit.meter(p.skill[skill], 100),
      );
    kit.row(
      el,
      art('fish'),
      'Fishing',
      p.fishing ? p.fish + ' silverfin in the basket' : 'Reed teaches beside every pond',
      p.fishing
        ? kit.meter(p.fishing, 100)
        : kit.small('Trainer', () =>
            kit.go(
              g.nearest((e) => e.role === 'Fishing trainer'),
              true,
            ),
          ),
    );
    kit.button('Open crafting', () => kit.show('Crafting'), false, el);
  }
  function stable(el) {
    for (const i of p.stable)
      kit.row(
        el,
        art('mount' + i),
        mounts[i],
        steeds[i].pace + ' m/s' + (i === p.mount ? ' · saddled' : ''),
        kit.small(i === p.mount ? 'Ride' : 'Saddle', () => {
          if (p.mount === i) {
            if (!p.riding) g.use('mount');
            return;
          }
          p.mount = i;
          g.save();
          kit.again('Character')();
        }),
      );
    const next = steeds.findIndex((_, i) => !p.stable.includes(i));
    if (next >= 0)
      el.append(make('p.note', null, (p.stable.length ? 'Stable masters keep faster horses: the ' + mounts[next]
        : 'You have no horse yet. Stable masters lend a pony and sell the first') + ' from level ' + steeds[next].level + ' on.'));
  }
  function honours(el) {
    el.append(
      make(
        'p.note',
        null,
        p.feats.length +
          ' of ' +
          feats.length +
          ' feats earned · ' +
          p.tally.kills +
          ' foes · ' +
          p.tally.deaths +
          ' deaths',
      ),
    );
    const list = make('div.feats');
    for (const f of feats)
      list.append(
        make(
          'div.row' + (p.feats.includes(f.id) ? '' : '.undone'),
          { html: tile(art('feat')) },
          make('span', null, f.name, make('small', null, f.text)),
        ),
      );
    el.append(list, make('p.note', null, coins(p.coin)));
  }
  const pages = { Gear: sheet, Trades: professions, Mounts: stable, Feats: honours };
  let page = 'Gear',
    stopShow;
  const rest = () => {
    stopShow?.();
    stopShow = null;
  };
  return {
    title: () => p.name,
    watch: () =>
      JSON.stringify([
        page,
        p.worn,
        p.level,
        p.skill,
        p.fishing,
        p.stable,
        p.mount,
        p.feats.length,
        stats(p),
        Math.round(powerOf(g)),
        page === 'Gear' && p.xp,
      ]),
    closed: rest,
    draw(el) {
      rest();
      const canvas = pages[page](el);
      if (canvas) stopShow = kit.studio.present(canvas, p);
      el.append(
        kit.tabs(Object.keys(pages), page, (name) => ((page = name), kit.again('Character')()), 'below'),
      );
    },
  };
}
