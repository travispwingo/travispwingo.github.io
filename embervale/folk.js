// Conversations: quest givers, shopkeepers, trainers, travelers, shrines and dungeon doors.
import { zones, gear, classes, races, stats, mounts, dungeons } from './realm.js';
import { money, resale } from './items.js';
import { make, message, threat } from './ui.js';
import { narrow, openWindow, closeWindow, windowNamed, arrange } from './desk.js';
import { art, itemArt, tile } from './icons.js';
import { tip } from './tooltip.js';
import { coins, itemTip, goodTip } from './cards.js';
import { goodInfo, materials, waters } from './crafts.js';
import { species } from './bestiary.js';
import { tale } from './guidebook.js';
import { flights } from './flights.js';
import { steeds } from './tables/stable.js';
import { TRADES } from './tables/talk.js';
import { aim, ripe } from './goals.js';

const hails = [
  'The path north has teeth. Travel with someone who has your back.',
  'I sold my good boots for a better map. Ask me how that went.',
  'They say a spirit beast walks these hills. I say it walks away from me.',
  'Is it me, or do the beacons look brighter lately?',
];
export function conversations(g, { studio, map, kit }) {
  const { p } = g,
    { show, go, row, small, button } = kit;
  // Whoever is spoken to has the first window on the left, for as long as the hero stays close.
  function open(e, title, kind = '') {
    const w = openWindow('npc', { title, kind: 'parley ' + kind, near: e, draw() {} });
    w.shop = kind.includes('shop');
    w.content.scrollTop = 0;
    // The page is written after this. Its place on the desk depends on how wide it turned out.
    queueMicrotask(arrange);
    return w.content;
  }
  const leave = () => closeWindow('npc');
  // One quest on parchment: words, objective and pay. Reward gear becomes a set of choices when `pick` is given.
  function sheet(page, q, { text, pick, chosen = 0, over = ripe(g, q) } = {}) {
    const n = Math.max(0, g.progress(q)),
      live = g.progress(q) >= 0,
      counted = q.need > 1 && !['visit', 'judge'].includes(q.kind);
    page.append(make('h3', null, tale(q), q.name, q.elite && make('small.elite', null, 'Bring allies')));
    for (const part of [].concat(text)) page.append(make('p.speech', null, part));
    page.append(
      make('h4', null, 'Objective'),
      make(
        'p.task' + (live && over ? '.done' : ''),
        null,
        (live && !over ? aim(g, q) + '.' : q.task) + (live && counted ? '  ' + n + '/' + q.need : ''),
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
        make('span', null, goodInfo(q.pack[0]).name + ' ×' + q.pack[1]),
      );
      tip(b, () => goodTip(q.pack[0], g.owned(q.pack[0])));
      pay.append(b);
    }
    page.append(pay, make('p.sum', null, coins(q.coin), make('b', null, q.xp + ' experience')));
  }
  // Somebody of a story wears what he is, without a trade on his plate.
  const sitter = (e) => (e.garb ? { ...e, role: e.garb } : e);
  // The speaker's portrait beside whatever they have to say.
  function scene(e, words, kind = '') {
    const el = open(e, e.name, kind),
      face = make('i.face');
    if (e.race !== undefined) studio.hang(face, () => studio.portrait(sitter(e)));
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
    else leave();
  };
  // `answer` is the number of what the hero has answered, where he was asked something.
  function questPage(e, { q, state }, chosen = 0, answer = -1) {
    const ready = state === 'ready';
    if (ready && q.answers && answer < 0) return question(e, q);
    const el = open(e, e.kind === 'spot' ? q.name : e.name),
      page = make('div.parchment');
    el.append(page);
    if (e.race !== undefined) {
      const face = make('i.face');
      page.append(face);
      studio.hang(face, () => studio.portrait(sitter(e)));
    }
    sheet(page, q, {
      text: ready ? (q.answers?.[answer].end ?? q.thanks) : state === 'active' && !q.land
        ? ['How does it go out there?', q.brief] : q.brief,
      chosen,
      over: ready || ripe(g, q),
      pick: ready && q.gift && ((i) => questPage(e, { q, state }, i, answer)),
    });
    const foot = make('div.pair');
    // A full bag is told before anybody presses, with the way to it, and where the eye is. As soon as there is
    // room the page is written anew.
    const full = ready && g.crowded(q);
    if (full) {
      page.querySelector('h4').before(
        make('p.task', null, make('b', null, 'Your bag is full. Make room for the reward first.')));
      button('Open the Bag', () => show('Bag'), true, foot);
      const w = windowNamed('npc');
      w.draw = () => questPage(e, { q, state }, chosen, answer);
      w.watch = () => g.crowded(q);
      w.seen = true;
    }
    el.append(foot);
    if (state === 'active') button('Show me the way', () => go(g.objective(q), true), true, foot);
    else if (!full)
      button(
        ready ? 'Complete Quest' : 'Accept Quest',
        () => {
          const before = g.progress(q),
            next = g.quest(q, chosen, answer);
          if (g.progress(q) === before) return;
          // What begins by itself is told at once.
          if (next?.brief) questPage(e, { q: next, state: 'active' });
          else after(e);
        },
        true,
        foot,
      );
    button(
      g.business(e).length > 1 || services[e.role] ? 'Back' : 'Farewell',
      () => (g.business(e).length > 1 || services[e.role] ? talk(e, true) : leave()),
      false,
      foot,
    );
  }
  // Somebody asks, and the hero decides. Under every answer stands what it will cost, so that nobody chooses blind. It
  // has a line of its own, also for whoever has the page read to him, and there it is called by its name.
  function question(e, q) {
    const el = scene(e, q.ask),
      list = make('div.options');
    q.answers.forEach(({ say, cost }, i) =>
      option(list, '❧', make('span', null, make('b.say', null, say), make('br'), make('small', null, cost)),
        () => questPage(e, { q, state: 'ready' }, 0, i)).setAttribute('aria-label', `${say} The price: ${cost}`));
    el.append(list);
    parting(el, 'I have to think about it');
  }
  // A step that ends where the work was: what is found is read on the spot, at his own feet.
  function found(q) {
    if (q && !p.corpse) questPage({ kind: 'spot', name: q.name, x: p.x, z: p.z }, { q, state: 'ready' });
  }
  // The way out of a conversation is its last row, and always in view.
  const parting = (el, words = 'Farewell') =>
    option(el.appendChild(make('div.options.parting')), '‹', words, leave);
  // A line of the conversation, led by a quest mark or a small painted icon.
  function option(list, mark, words, fn, style = '') {
    const lead = mark.length === 1 ? make('i', null, mark) : make('i', { html: tile(art(mark)) });
    const b = make('button.option' + style, { onclick: fn }, lead, words);
    list.append(b);
    return b;
  }
  function talk(somebody, stay = false) {
    // The way may have led to where somebody lives. By now he is awake.
    const e = g.byId(somebody.id) ?? somebody;
    if (e.kind === 'player') return meet(e);
    if (e.kind === 'shrine') return shrine(e);
    const jobs = g.business(e),
      serve = services[e.role];
    const fresh = jobs.filter((x) => x.state !== 'active');
    // Someone with a single thing to say gets straight to it.
    if (!stay && !serve && (fresh.length === 1 || jobs.length === 1))
      return questPage(e, fresh[0] || jobs[0]);
    const el = scene(e, g.greeting?.(e) || TRADES[e.role]?.[0] || 'Well met.', e.role === 'Flight trainer' ? 'flight' : '');
    // What he asks for or waits for comes before what he sells.
    const asks = make('div.options'),
      extra = make('div.service'),
      list = make('div.options');
    for (const job of jobs)
      option(asks, job.state === 'offer' ? '!' : '?', job.q.name, () => questPage(e, job), '.' + job.state);
    if (jobs.length) el.append(asks);
    el.append(extra, list);
    if (serve) serve(e, extra, list);
    if (!jobs.length && !serve)
      list.append(
        make('p.note', null, 'Nothing for now. Come back when you have a little more road behind you.'),
      );
    parting(el);
  }
  const act = (fn) => () => {
    leave();
    fn();
    g.save();
  };
  // The next window takes the place of the talk.
  const turn = (...args) => {
    leave();
    show(...args);
  };
  const trade = (key, what, icon) => (e, el, list) => option(list, icon, what, () => turn('Crafting', key));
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
      if (home()) list.append(make('p.note', null, 'Your Homeward Lantern is lit for this town.'));
      else
        option(
          list,
          'hearth',
          'Make this my home',
          act(() => g.bind()),
        );
      option(list, 'feast', 'Use the kitchen', () => turn('Crafting', 'cooking'));
    },
    Blacksmith(e, el, list) {
      const cost = g.repairCost;
      if (cost)
        option(list, 'hammer', 'Mend all my gear · ' + money(cost), () => {
          g.repair();
          talk(e, true);
        });
      else list.append(make('p.note', null, 'Your gear is in good repair.'));
      trade('smithing', 'Use the forge', 'anvil')(e, el, list);
    },
    Herbalist: trade('alchemy', 'Brew something', 'mortar'),
    Captain(e, el, list) {
      option(list, 'banner', g.party.length < 4 ? 'Find me a party' : 'Look over my party', () => {
        g.assemble();
        turn('Party');
      });
      const d = dungeons.find((x) => x.zone === g.zone.id);
      if (d)
        option(list, 'seal-arcane', 'Point me to ' + d.name, () =>
          go(g.residents('portal').find((x) => x.to === d.id)),
        );
    },
    'Flight trainer': flights({ g, map, option, act }),
    'Fishing trainer'(e, el, list) {
      if (!p.fishing)
        option(list, 'fish', 'Teach me to fish · ' + money(2), () => {
          if (p.coin < 2) return message('You need ' + money(2 - p.coin) + ' more.', 'refusal');
          p.coin -= 2;
          p.fishing = 1;
          leave();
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
      if (p.fishing) {
        const { needs, teaches } = waters[zones[e.zone].like];
        el.append(
          make(
            'p.note',
            null,
            p.fishing < needs
              ? 'The fish here are too clever for you. Come back with a fishing skill of ' + needs + '.'
              : p.fishing < teaches
                ? 'Your fishing skill is ' + p.fishing + '. This pond can take you to ' + teaches + '.'
                : p.fishing < 100
                  ? 'This pond has nothing left to teach you. Try the water of the next land.'
                  : 'No water has anything left to teach you.',
          ),
        );
      }
      if (p.fish)
        option(list, 'coin', 'Sell ' + p.fish + ' silverfin · ' + money(goodInfo('fish').value * p.fish), () => {
          g.sellGoods('fish', p.fish);
          talk(e, true);
        });
    },
    'Stable master'(e, el, list) {
      if (!p.stable.length) option(list, 'mount0', 'Lend me a pony for one trip', act(() => g.borrow()));
      mounts.forEach((name, i) => {
        const owned = p.stable.includes(i),
          { level, price, pace } = steeds[i],
          young = !owned && p.level < level;
        const line = row(
          el,
          art('mount' + i),
          name,
          pace + ' m/s' + (young ? ' · from level ' + level + ' on' : owned && p.mount === i ? ' · saddled' : ''),
        );
        if (!owned) line.append(coins(price));
        if (young || (owned && p.mount === i)) return;
        line.append(
          small(owned ? 'Saddle' : 'Buy', () => {
            const no = owned ? '' : g.buyMount(i);
            if (no) return message(no, 'refusal');
            p.mount = i;
            g.save();
            g.say(name + ' is saddled and ready.');
            talk(e, true);
          }),
        );
      });
    },
  };
  // What was sold in this place can be had back for the same price.
  let sold = [];
  function ware(url, name, quality, cost, note, buy) {
    const b = make(
      'button.ware.q' + quality + (p.coin < cost ? '.dear' : ''),
      { html: tile(url), onclick: buy },
      make('span', null, name, coins(cost)),
    );
    return tip(b, note);
  }
  function shop(e, page = 'Buy') {
    // With room for both, the shop opens the bag beside it, and a click in the bag sells.
    const el = open(e, e.name + '’s wares', 'shop'),
      again = kit.again('npc'),
      names = narrow.matches ? ['Buy', 'Sell', 'Buy back'] : ['Buy', 'Buy back'];
    if (!narrow.matches && !windowNamed('Bag')) show('Bag');
    if (!names.includes(page)) page = names[0];
    const w = windowNamed('npc');
    w.draw = () => shop(e, page);
    w.watch = () => [p.coin, p.bag.length, sold.length].join();
    w.seen = w.watch();
    el.append(kit.tabs(names, page, (name) => shop(e, name)));
    const list = make('div.wares');
    if (page === 'Buy')
      for (const w of g.wares) {
        const it = w.item && gear(w.item),
          name = it ? it.name : goodInfo(w.good).name;
        list.append(
          ware(
            it ? itemArt(w.item) : art(w.good),
            name,
            it ? it.quality : 1,
            w.cost,
            () =>
              it
                ? itemTip(w.item, p, { price: w.cost, hint: 'Click to buy' })
                : goodTip(w.good, g.owned(w.good), 'Click to buy'),
            () => {
              // Every piece on the shelf is one of its own, even when the next looks the same.
              if (g.buy(it ? { ...w, item: { ...w.item } } : w)) {
                message(name + ' bought.');
                again();
              }
            },
          ),
        );
      }
    else if (page === 'Buy back') {
      sold.forEach((item, i) => {
        const it = gear(item);
        list.append(
          ware(
            itemArt(item),
            it.name,
            it.quality,
            resale(item),
            () => itemTip(item, p, { price: resale(item), hint: 'Click to buy back' }),
            () => {
              if (!g.buy({ item, cost: resale(item) })) return;
              sold.splice(i, 1);
              again();
            },
          ),
        );
      });
      if (!sold.length) list.append(make('p.note', null, 'Nothing has changed hands yet.'));
    } else {
      p.bag.forEach((item) => {
        const it = gear(item);
        list.append(
          ware(
            itemArt(item),
            it.name,
            it.quality,
            resale(item),
            () => itemTip(item, p, { hint: 'Click to sell' }),
            () => {
              kit.sell(item);
              again();
            },
          ),
        );
      });
      const spare = Object.keys(materials).filter((key) => p.mats[key]);
      if (p.fish) spare.push('fish');
      for (const key of spare)
        list.append(
          ware(
            art(key),
            goodInfo(key).name + ' ×' + g.owned(key),
            1,
            goodInfo(key).value * g.owned(key),
            () => goodTip(key, g.owned(key), 'Click to sell them all'),
            () => {
              g.sellGoods(key, g.owned(key));
              again();
            },
          ),
        );
      if (!list.childElementCount) list.append(make('p.note', null, 'Your bag is empty.'));
    }
    el.append(list);
    const foot = make('div.foot', null, make('span', null, p.bag.length + ' / 40'), coins(p.coin));
    foot.append(
      small('Sell junk', () => {
        const before = [...p.bag];
        g.sellJunk();
        for (const item of before) if (!p.bag.includes(item)) remember(item);
        again();
      }),
      small('Back', () => talk(e, true)),
    );
    el.append(foot);
  }
  const remember = (item) => (sold = [item, ...sold].slice(0, 12));
  // Is the lantern lit for the place he is in?
  const home = () => [`h:${g.zone.id}:inn`, g.zone.id + ':0'].includes(p.bound ?? `h:${p.hearth}:inn`);
  function shrine(e) {
    const el = scene(e, 'Cool light turns slowly inside the crystal. It feels like being remembered.');
    el.querySelector('.face').style.backgroundImage = 'url(' + art('hearth') + ')';
    const list = make('div.options');
    el.append(list);
    if (home())
      list.append(make('p.note', null, 'Your Homeward Lantern is already lit for ' + g.zone.town + '.'));
    else option(list, 'hearth', 'Set hearth to ' + g.zone.town, act(() => g.bind()));
    parting(el, 'Step away');
  }
  // The angel asks a price, so the dead hear it before they agree.
  function spirit(e) {
    const el = scene(e, 'Return to life here? You need not walk to your body, but nothing is free.');
    el.querySelector('.face').style.backgroundImage = 'url(' + art('hearth') + ')';
    const list = make('div.options');
    el.append(
      make(
        'p.note',
        null,
        'All your gear wears by 15%.' +
          (p.level > 5 ? ' Weariness takes a quarter of your strength for ten minutes.' : ''),
      ),
      list,
    );
    option(list, 'hearth', 'Return to life', () => {
      leave();
      g.bargain();
    });
    parting(el, 'Look for my body');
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
    parting(el);
  }
  // The door to a dungeon.
  function portal(e) {
    const d = dungeons.find((x) => x.id === e.to),
      el = open(e, 'Dungeon', 'portal ' + d.theme),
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
  return {
    talk,
    found,
    portal,
    spirit,
    sheet,
    sold: remember,
  };
}
