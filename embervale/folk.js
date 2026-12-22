// Conversations: quest givers, shopkeepers, trainers, travelers, shrines and dungeon doors.
import { zones, gear, classes, races, stats, mounts, dungeons } from './realm.js';
import { money } from './items.js';
import { make, openPanel, closePanel, message, threat } from './ui.js';
import { art, itemArt, tile } from './icons.js';
import { tip, coins, itemTip, goodTip } from './tooltip.js';
import { goods, materials } from './crafts.js';
import { species } from './bestiary.js';

const greetings = {
  Warden: 'Every light in the window is someone I promised to keep safe. What news from the road?',
  Herbalist: 'Mind the drying racks. Half of them cure you, and I have lost track of which half.',
  Pathfinder: 'You walked all the way out here? Then you are either lost or useful.',
  Captain: 'My sentries can hold a wall. I need someone who can leave it.',
  'Flight trainer':
    'Skywings know the way. You only have to hold on, and not look down until it is worth it.',
  'Fishing trainer':
    'Cast, wait for the splash, then reel within three breaths. The rest is patience and socks.',
  'Stable master': 'They can tell if you are nervous. They can also tell if you have an apple.',
  Quartermaster: 'If it is on the shelf, it is for sale. If it is on you, I might buy it.',
  Innkeeper: 'Sit anywhere that is not on fire. The soup is hot and nobody here will ask your business.',
  Blacksmith: 'Bring me good ore and stand back. The first one is always for practice.',
};
const hails = [
  'The path north has teeth. Travel with someone who has your back.',
  'I sold my good boots for a better map. Ask me how that went.',
  'They say a spirit beast walks these hills. I say it walks away from me.',
  'Is it me, or do the beacons look brighter lately?',
];
export function conversations(g, { studio, map, show, go, row, small, bagGrid, button }) {
  const { p } = g;
  // One quest on parchment: words, objective and pay. Reward gear becomes a set of choices when `pick` is given.
  function sheet(page, q, { text, pick, chosen = 0 } = {}) {
    const n = Math.max(0, g.progress(q)),
      live = p.quests[q.id] >= 0;
    page.append(make('h3', null, q.name, q.elite && make('small.elite', null, 'Bring allies')));
    for (const part of [].concat(text)) page.append(make('p.speech', null, part));
    page.append(
      make('h4', null, 'Objective'),
      make(
        'p.task' + (live && n >= q.need ? '.done' : ''),
        null,
        q.task + (live && q.kind !== 'visit' ? '  ' + n + '/' + q.need : ''),
      ),
    );
    page.append(make('h4', null, pick ? 'Choose your reward' : 'Reward'));
    const pay = make('div.pay');
    q.gift?.forEach((_, i) => {
      const item = g.reward(q, i),
        it = gear(item);
      const b = make(
        pick ? 'button.prize.q' + it.quality : 'div.prize.q' + it.quality,
        { html: tile(itemArt(item)), tabIndex: 0 },
        make('span', null, it.name),
      );
      if (pick) {
        b.setAttribute('aria-pressed', i === chosen);
        b.onclick = () => pick(i);
      }
      tip(b, () => itemTip(item, p));
      pay.append(b);
    });
    if (q.pack) {
      const b = make(
        'div.prize.q1',
        { html: tile(art(q.pack[0])), tabIndex: 0 },
        make('span', null, (goods[q.pack[0]] || materials[q.pack[0]]).name + ' ×' + q.pack[1]),
      );
      tip(b, () => goodTip(q.pack[0], g.owned(q.pack[0])));
      pay.append(b);
    }
    page.append(pay, make('p.sum', null, coins(q.coin), make('b', null, q.xp + ' experience')));
  }
  // The speaker's portrait beside whatever they have to say.
  function scene(e, words, kind = '') {
    const el = openPanel(e.name, 'parley ' + kind),
      face = make('i.face');
    if (e.race !== undefined) studio.hang(face, () => studio.portrait(e));
    const head = make(
      'header',
      null,
      face,
      make(
        'p',
        null,
        make(
          'small',
          null,
          e.role ||
            (e.kind === 'player'
              ? 'Level ' + e.level + ' ' + races[e.race][0] + ' ' + classes[e.job][0]
              : g.zone.town),
        ),
        words,
      ),
    );
    el.append(head);
    return el;
  }
  const after = (e) => {
    // Stay in the conversation while there is still news to hear.
    if (g.business(e).some((x) => x.state !== 'active')) talk(e);
    else closePanel();
  };
  function questPage(e, { q, state }, chosen = 0) {
    const el = openPanel(e.name, 'parley'),
      page = make('div.parchment');
    el.append(page);
    const ready = state === 'ready',
      face = make('i.face');
    page.append(face);
    studio.hang(face, () => studio.portrait(e));
    sheet(page, q, {
      text: ready ? q.thanks : state === 'offer' ? q.brief : ['How does it go out there?', q.brief],
      chosen,
      pick: ready && q.gift && ((i) => questPage(e, { q, state }, i)),
    });
    const foot = make('div.pair');
    el.append(foot);
    if (state === 'active') button('Show me the way', () => go(g.objective(q), true), true, foot);
    else
      button(
        ready ? 'Complete Quest' : 'Accept Quest',
        () => {
          const before = p.quests[q.id];
          g.quest(q, chosen);
          if (p.quests[q.id] !== before) after(e);
        },
        true,
        foot,
      );
    button(
      g.business(e).length > 1 || services[e.role] ? 'Back' : 'Farewell',
      () => (g.business(e).length > 1 || services[e.role] ? talk(e, true) : closePanel()),
      false,
      foot,
    );
  }
  // A line of the conversation, led by a quest mark or a small painted icon.
  function option(list, mark, words, fn, style = '') {
    const lead = mark.length === 1 ? make('i', null, mark) : make('i', { html: tile(art(mark)) });
    const b = make('button.option' + style, { onclick: fn }, lead, words);
    list.append(b);
    return b;
  }
  function talk(e, stay = false) {
    if (e.kind === 'player') return meet(e);
    if (e.kind === 'shrine') return shrine(e);
    const jobs = g.business(e),
      serve = services[e.role];
    const fresh = jobs.filter((x) => x.state !== 'active');
    // Someone with a single thing to say gets straight to it.
    if (!stay && !serve && (fresh.length === 1 || jobs.length === 1))
      return questPage(e, fresh[0] || jobs[0]);
    const el = scene(e, greetings[e.role] || 'Well met.', e.role === 'Flight trainer' ? 'flight' : '');
    const list = make('div.options');
    for (const job of jobs)
      option(list, job.state === 'offer' ? '!' : '?', job.q.name, () => questPage(e, job), '.' + job.state);
    const extra = make('div');
    el.append(extra, list);
    if (serve) serve(e, extra, list);
    if (!jobs.length && !serve)
      list.append(
        make('p.note', null, 'Nothing for now. Come back when you have a little more road behind you.'),
      );
    option(list, '‹', 'Farewell', closePanel);
  }
  const act = (fn) => () => {
    closePanel();
    fn();
    g.save();
  };
  const trade = (key, what, icon) => (e, el, list) => option(list, icon, what, () => show('Crafting', key));
  const services = {
    Quartermaster(e, el, list) {
      option(list, 'potion', 'Browse your goods', () => shop(e));
      option(list, 'coin', 'Sell what I carry', () => shop(e, 'Sell'));
    },
    Innkeeper(e, el, list) {
      option(
        list,
        'camp',
        'Rest by the fire',
        act(() => {
          const s = stats(p);
          p.hp = s.health;
          if (p.job) p.mana = s.mana;
          // A night's sleep ends at dawn, a nap at dusk.
          p.hour = g.dark ? 7 : 19.6;
          g.refreshPet(true);
          g.say(g.dark ? 'You doze until the lamps are lit.' : 'You wake to birdsong, rested and whole.');
        }),
      );
      option(list, 'bread', 'A loaf for the road · ' + money(2), () => {
        if (g.buy({ good: 'bread', cost: 2 })) message('Hearth Bread · you have ' + p.goods.bread);
      });
      if (p.hearth === g.zone.id) list.append(make('p.note', null, 'Your hearthstone is bound here.'));
      else
        option(
          list,
          'hearth',
          'Make this my home',
          act(() => bind()),
        );
      option(list, 'feast', 'Use the kitchen', () => show('Crafting', 'cooking'));
    },
    Blacksmith: trade('smithing', 'Use the forge', 'anvil'),
    Herbalist: trade('alchemy', 'Brew something', 'mortar'),
    Captain(e, el, list) {
      option(list, 'banner', g.party.length < 4 ? 'Find me a party' : 'Look over my party', () => {
        g.assemble();
        show('Party');
      });
      const d = dungeons.find((x) => x.zone === g.zone.id);
      if (d)
        option(list, 'seal-arcane', 'Point me to ' + d.name, () =>
          go(g.entities.find((x) => x.kind === 'portal' && x.to === d.id)),
        );
    },
    'Flight trainer'(e, el) {
      const chart = make('canvas', { id: 'atlas', width: 1080, height: 720 });
      const wrap = make('div.flights', null, chart);
      map(chart, true, true);
      for (const z of zones) {
        const here = z === g.zone;
        const b = make(
          'button' + (here ? '.here' : ''),
          {
            disabled: here,
            onclick: act(() => g.fly(z.id)),
            style: 'left:' + ((z.x + 90) / 5.4).toFixed(1) + '%;top:' + ((z.z + 270) / 3.6).toFixed(1) + '%',
          },
          make('b', null, z.town),
          make(
            'small.' + threat(z.level - p.level),
            null,
            here ? 'You are here' : 'Level ' + z.level + '–' + z.high,
          ),
        );
        wrap.append(b);
      }
      el.append(wrap, make('p.note', null, 'Any landing costs ' + money(5) + '. You have ', coins(p.coin)));
    },
    'Fishing trainer'(e, el, list) {
      if (!p.fishing)
        option(list, 'fish', 'Teach me to fish · ' + money(2), () => {
          if (p.coin < 2) return message('You need ' + money(2 - p.coin) + ' more.');
          p.coin -= 2;
          p.fishing = 1;
          closePanel();
          g.sound('accept');
          g.say('Fishing learned · cast beside the pond.');
          g.save();
        });
      else
        option(
          list,
          'fish',
          'Cast a line',
          act(() => g.use('fish')),
        );
      if (p.fish)
        option(list, 'coin', 'Sell ' + p.fish + ' silverfin · ' + money(3 * p.fish), () => {
          g.sellGoods('fish', p.fish);
          talk(e, true);
        });
    },
    'Stable master'(e, el) {
      mounts.forEach((name, i) => {
        const owned = p.stable.includes(i),
          cost = i * 38;
        const line = row(
          el,
          art('mount' + i),
          name,
          12 + 2 * i + ' m/s' + (p.mount === i ? ' · saddled' : ''),
        );
        if (!owned) line.append(coins(cost));
        if (p.mount !== i)
          line.append(
            small(owned ? 'Saddle' : 'Buy', () => {
              if (!owned) {
                if (p.coin < cost) return message('You need ' + money(cost - p.coin) + ' more.');
                p.coin -= cost;
                p.stable.push(i);
                g.sound('coin');
              }
              p.mount = i;
              g.save();
              g.say(name + ' is saddled and ready.');
              talk(e, true);
            }),
          );
      });
    },
  };
  function shop(e, page = 'Buy') {
    const el = openPanel(e.name + '’s wares', 'bag shop'),
      again = () => shop(e, page);
    const bar = make('div.tabs', { role: 'tablist' });
    for (const name of ['Buy', 'Sell']) {
      const b = make('button', { role: 'tab', onclick: () => shop(e, name) }, name);
      b.setAttribute('aria-selected', name === page);
      bar.append(b);
    }
    el.append(bar);
    if (page === 'Buy') {
      const list = make('div.wares');
      for (const ware of g.wares) {
        const it = ware.item && gear(ware.item),
          name = it ? it.name : ware.good === 'potion' ? 'Health Potion' : goods[ware.good].name;
        const b = make(
          'button.ware.q' + (it ? it.quality : 1) + (p.coin < ware.cost ? '.dear' : ''),
          {
            html: tile(it ? itemArt(ware.item) : art(ware.good)),
            onclick() {
              if (g.buy(ware)) {
                message(name + ' bought.');
                again();
              }
            },
          },
          make('span', null, name, coins(ware.cost)),
        );
        tip(b, () =>
          it
            ? itemTip(ware.item, p, { price: ware.cost, hint: 'Click to buy' })
            : goodTip(ware.good, g.owned(ware.good), 'Click to buy'),
        );
        list.append(b);
      }
      el.append(list);
    } else {
      el.append(
        bagGrid('Click to sell', (i) => {
          g.sell(i);
          again();
        }),
      );
      const spare = Object.keys(materials).filter((key) => p.mats[key]);
      if (p.fish) spare.push('fish');
      if (spare.length) {
        el.append(make('h3', null, 'Gathered goods'));
        const grid = make('div.grid.supplies');
        for (const key of spare) {
          const b = make(
            'button.slot.q1',
            { html: tile(art(key)), onclick: () => (g.sellGoods(key, 1), again()) },
            make('em', null, String(g.owned(key))),
          );
          b.setAttribute('aria-label', 'Sell ' + (materials[key]?.name || 'Silverfin'));
          tip(b, () => goodTip(key, g.owned(key), 'Click to sell one'));
          grid.append(b);
        }
        el.append(grid);
      }
    }
    const foot = make('div.foot', null, make('span', null, p.bag.length + ' / 40'), coins(p.coin));
    if (page === 'Sell') foot.append(small('Sell junk', () => (g.sellJunk(), again())));
    foot.append(small('Back', () => talk(e, true)));
    el.append(foot);
  }
  function bind() {
    p.hearth = g.zone.id;
    g.sound('bond');
    g.say('Hearthstone bound to ' + g.zone.town);
  }
  function shrine(e) {
    const el = scene(e, 'Cool light turns slowly inside the crystal. It feels like being remembered.');
    el.querySelector('.face').style.backgroundImage = 'url(' + art('hearth') + ')';
    const list = make('div.options');
    el.append(list);
    if (p.hearth === g.zone.id)
      list.append(make('p.note', null, 'Your hearthstone already answers to ' + g.zone.town + '.'));
    else option(list, 'hearth', 'Set hearth to ' + g.zone.town, act(bind));
    option(list, '‹', 'Step away', closePanel);
  }
  function meet(e) {
    const el = scene(e, hails[e.id % hails.length]),
      list = make('div.options');
    el.append(list);
    option(
      list,
      'restore',
      'Wave',
      act(() => {
        e.speech = 'Well met, ' + p.name + '!';
        e.speaking = g.time + 5;
        g.log(p.name + ' waves at ' + e.name + '.', 'emote');
        g.log('[' + e.name + '] Safe travels!', 'traveler');
      }),
    );
    if (g.party.includes(e))
      option(
        list,
        'banner',
        'Part ways',
        act(() => g.dismiss(e)),
      );
    else
      option(
        list,
        'banner',
        g.party.length < 4 ? 'Invite to party' : 'Your party is full',
        act(() => g.invite(e)),
      );
    option(list, '‹', 'Farewell', closePanel);
  }
  // The door to a dungeon.
  function portal(e) {
    const d = dungeons.find((x) => x.id === e.to),
      el = openPanel('Dungeon', 'portal ' + d.theme),
      gap = d.level - p.level;
    const hero = make(
      'div.vista',
      null,
      make('strong', null, d.name),
      make('small.' + threat(gap), null, 'Levels ' + d.level + '–' + d.high),
    );
    el.append(hero, make('p.lore', null, d.lore));
    const bosses = make('div.cardsrow');
    for (const [key] of d.bosses) {
      const face = make('i.face');
      bosses.append(make('div.comrade', null, face, make('b', null, species[key].name)));
      studio.hang(face, () => studio.creature(key));
    }
    el.append(bosses);
    const ready = g.party.length;
    el.append(
      make(
        'p.note',
        null,
        ready === 4
          ? 'Your party of five is ready.'
          : ready
            ? ready +
              (ready === 1 ? ' companion walks' : ' companions walk') +
              ' with you. There is room for ' +
              (4 - ready) +
              ' more.'
            : 'You are alone. Few return from here alone.',
      ),
    );
    if (gap > 1) el.append(make('p.error', null, 'You are ' + gap + ' levels below what waits inside.'));
    const foot = make('div.pair');
    el.append(foot);
    if (ready < 4)
      button(
        'Assemble party',
        () => {
          g.assemble();
          portal(e);
        },
        ready === 0,
        foot,
      );
    button(
      'Enter',
      act(() => g.enter(d.id)),
      ready > 0,
      foot,
    );
  }
  return { talk, portal, sheet };
}
