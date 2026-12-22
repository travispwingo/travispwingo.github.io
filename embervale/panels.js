// The windows a hero opens for themselves. Conversations and services live in folk.js.
import { zones, gear, classes, races, stats, slots, mounts, petKinds, dist, clamp, xpFor } from './realm.js';
import { download, saveWarning } from './save.js';
import { money } from './items.js';
import { direction } from './simulation.js';
import { $, make, action, openPanel, closePanel, message } from './ui.js';
import { art, itemArt, talentArt, tile } from './icons.js';
import { tip, coins, itemTip, goodTip, textTip, statNames, powerOf } from './tooltip.js';
import { talents, talentPoints, canLearn, spent, describe, tuned, resources } from './abilities.js';
import { goods, materials, recipes, trades, skills, feats } from './crafts.js';
import { levels, volume } from './audio.js';
import { conversations } from './folk.js';

const spellOut = (n) => n.replace(/^./, (x) => x.toUpperCase());
export function menus(g, api, { map, studio }) {
  const { p } = g;
  let stopShow = null,
    current = '';
  const tab = {};
  const cleanup = () => {
    // The news of a closed window can arrive after the next one has already opened.
    if ($('#panel').open) return;
    stopShow?.();
    stopShow = null;
    current = '';
  };
  $('#panel').addEventListener('close', cleanup);
  const button = (text, fn, primary = false, parent) =>
    action(text, fn, primary ? 'primary' : 'metal', parent);
  function go(e, interact = false) {
    closePanel();
    if (e) g.route(e, interact);
    else g.say('Nothing like that is nearby. Try again soon.');
  }
  // Rows of choices along the top of a window.
  function tabs(el, title, names, args) {
    const bar = make('div.tabs', { role: 'tablist' });
    if (!names.includes(tab[title])) tab[title] = names[0];
    for (const name of names) {
      const b = make(
        'button',
        { role: 'tab', onclick: () => ((tab[title] = name), show(title, ...args)) },
        name,
      );
      b.setAttribute('aria-selected', name === tab[title]);
      bar.append(b);
    }
    el.append(bar);
    return tab[title];
  }
  function row(parent, url, title, detail, ...rest) {
    const el = make('div.row', url ? { html: tile(url) } : null);
    el.append(make('span', null, title, make('small', null, detail)), ...rest);
    parent.append(el);
    return el;
  }
  const small = (text, fn, off = false) => make('button.metal.small', { onclick: fn, disabled: off }, text);
  // A square in the bag, on the paper doll or in a shop.
  function slotOf(url, quality, name, count, fn, note) {
    const b = make('button.slot.q' + quality, { html: tile(url), onclick: fn });
    b.setAttribute('aria-label', name);
    if (count) b.append(make('em', null, String(count)));
    if (note) tip(b, note);
    return b;
  }
  const better = (item) => {
    const it = gear(item),
      old = p.worn[it.slot];
    return g.usable(item) && it.score > (old ? gear(old).score : 0);
  };
  // The bag itself, shared by the bag window and by shops.
  function bagGrid(verb, press) {
    const grid = make('div.grid');
    p.bag.forEach((item, i) => {
      const it = gear(item);
      const b = slotOf(
        itemArt(item),
        it.quality,
        it.name,
        0,
        () => press(i),
        () => itemTip(item, p, { hint: verb }),
      );
      b.oncontextmenu = (e) => {
        e.preventDefault();
        press(i);
      };
      if (!g.usable(item)) b.classList.add('wrong');
      else if (better(item)) b.append(make('u', { title: 'Upgrade' }, '▲'));
      grid.append(b);
    });
    for (let i = p.bag.length; i < 40; i++) grid.append(make('span.slot.void'));
    return grid;
  }

  const views = {
    Character(el, title) {
      const doll = make('div.doll'),
        stage = make('div.stage'),
        canvas = make('canvas', { width: 520, height: 680 });
      canvas.setAttribute('aria-label', 'Your hero. Drag to turn.');
      stage.append(
        canvas,
        make(
          'p',
          null,
          make('b', null, p.name),
          'Level ' + p.level + ' ' + races[p.race][0] + ' ' + classes[p.job][0],
        ),
      );
      const side = (list) =>
        make(
          'div.side',
          null,
          list.map((slot) => {
            const item = p.worn[slot];
            if (!item) {
              const b = slotOf(
                itemArt({ s: slot, l: 1, q: 1, a: 0, ...(slot === 4 ? { w: p.job } : { j: p.job }) }),
                0,
                slots[slot] + ', empty',
                0,
                () => show('Bag'),
                () => textTip(slots[slot], 'Nothing worn here yet.'),
              );
              b.classList.add('bare');
              return b;
            }
            const it = gear(item);
            return slotOf(
              itemArt(item),
              it.quality,
              slots[slot] + ': ' + it.name,
              0,
              () => {
                if (p.bag.length >= 40) return message('Your bag is full.');
                g.remove(slot);
                show(title);
              },
              () => itemTip(item, p, { worn: true, hint: 'Click to take off' }),
            );
          }),
        );
      doll.append(side([3, 5, 9, 0, 6]), stage, side([4, 7, 1, 8, 2]));
      const info = make('div.info');
      el.append(doll, info);
      stopShow?.();
      stopShow = studio.present(canvas, p);
      const page = tabs(info, title, ['Attributes', 'Professions', 'Mounts', 'Feats'], []);
      if (page === 'Attributes') {
        const s = stats(p);
        const list = make('dl.stats');
        const facts = [
          ['health', s.health, 'health', 'How much harm you can take.'],
          [
            'mana',
            s.mana,
            'mind',
            p.job < 2 ? resources[p.job].name + ' fuels your abilities.' : 'Fuel for spells.',
            p.job < 2 ? resources[p.job].name : 'Mana',
          ],
          ['power', Math.round(powerOf(g)), 'power', 'Every blow, shot and spell scales with power.'],
          [
            'armor',
            s.armor,
            'armor',
            'Turns aside ' +
              Math.round((s.armor / (s.armor + 34 + p.level * 9)) * 100) +
              '% of physical damage and half as much magic.',
          ],
          ['crit', Math.round(s.crit) + '%', 'crit', 'The chance to strike for 80% more.'],
          ['haste', Math.round(s.haste) + '%', 'haste', 'Attack and cast this much faster.'],
          ['speed', 100 + Math.round(s.speed) + '%', 'speed', 'How fast you run.'],
        ];
        for (const [key, value, icon, about, name] of facts) {
          const line = make(
            'div',
            { html: tile(art(icon)), tabIndex: 0 },
            make('dt', null, name || statNames[key]),
            make('dd', null, String(value)),
          );
          tip(line, () => textTip(name || statNames[key], about));
          list.append(line);
        }
        info.append(list);
        const need = xpFor(p.level);
        info.append(
          make(
            'p.note',
            null,
            p.level === 20
              ? 'Level 20. The summit.'
              : p.xp + ' / ' + need + ' experience' + (p.rested ? ' · rested' : ''),
          ),
          make(
            'p.note',
            null,
            coins(p.coin),
            ' · ' + p.tally.kills + ' foes · ' + p.tally.deaths + ' deaths',
          ),
        );
        const more = make('div.pair');
        info.append(more);
        button('Bag', () => show('Bag'), false, more);
        button('Talents', () => show('Talents'), g.freePoints > 0, more);
      } else if (page === 'Professions') {
        const icons = {
          herbalism: 'herb0',
          mining: 'pick',
          alchemy: 'mortar',
          smithing: 'anvil',
          cooking: 'feast',
        };
        for (const skill of skills) {
          const line = row(
            info,
            art(icons[skill]),
            spellOut(skill),
            trades[skill]
              ? 'Work beside a ' + trades[skill].at.toLowerCase()
              : skill === 'mining'
                ? 'Veins glint in the hills'
                : 'Blossoms grow in every meadow',
          );
          line.append(meter(p.skill[skill], 100));
        }
        const line = row(
          info,
          art('fish'),
          'Fishing',
          p.fishing ? p.fish + ' silverfin in the basket' : 'Reed teaches beside every pond',
        );
        if (p.fishing) line.append(meter(p.fishing, 100));
        else
          line.append(
            small('Trainer', () =>
              go(
                g.nearest((e) => e.role === 'Fishing trainer'),
                true,
              ),
            ),
          );
        button('Open crafting', () => show('Crafting'), false, info);
      } else if (page === 'Mounts') {
        for (const i of p.stable)
          row(
            info,
            art('mount' + i),
            mounts[i],
            12 + 2 * i + ' m/s' + (i === p.mount ? ' · saddled' : ''),
            small(i === p.mount ? 'Ride' : 'Saddle', () => {
              if (p.mount === i) {
                closePanel();
                if (!p.riding) g.use('mount');
              } else {
                p.mount = i;
                g.save();
                show(title);
              }
            }),
          );
        if (p.stable.length < 3) info.append(make('p.note', null, 'Stable masters keep faster horses.'));
      } else {
        info.append(make('p.note', null, p.feats.length + ' of ' + feats.length + ' feats earned'));
        const list = make('div.feats');
        for (const f of feats) {
          const done = p.feats.includes(f.id);
          list.append(
            make(
              'div.row' + (done ? '' : '.undone'),
              { html: tile(art('feat')) },
              make('span', null, f.name, make('small', null, f.text)),
            ),
          );
        }
        info.append(list);
      }
    },
    Bag(el, title) {
      el.append(
        bagGrid('Click to equip', (i) => {
          g.equip(i);
          show(title);
        }),
      );
      el.append(make('h3', null, 'Supplies'));
      const grid = make('div.grid.supplies');
      const add = (key, n, fn, hint) =>
        grid.append(
          slotOf(
            art(key),
            1,
            (goods[key] || materials[key] || { name: key === 'fish' ? 'Silverfin' : 'Health Potion' }).name,
            n,
            fn,
            () => goodTip(key, n, hint),
          ),
        );
      if (p.potions) add('potion', p.potions, () => use('potion'), 'Click to drink');
      for (const key in goods) if (p.goods[key]) add(key, p.goods[key], () => use(key), 'Click to use');
      if (p.fish) add('fish', p.fish);
      for (const key in materials) if (p.mats[key]) add(key, p.mats[key]);
      function use(key) {
        closePanel();
        g.use(key);
      }
      if (!grid.childElementCount)
        grid.append(make('p.note', null, 'Potions, food and gathered goods appear here.'));
      const foot = make('div.foot', null, make('span', null, p.bag.length + ' / 40'), coins(p.coin));
      foot.append(
        small('Sort', () => {
          p.bag.sort(
            (a, b) =>
              gear(b).quality - gear(a).quality ||
              gear(a).slot - gear(b).slot ||
              gear(b).score - gear(a).score,
          );
          g.save();
          show(title);
        }),
        small('Character', () => show('Character')),
      );
      el.append(grid, foot);
    },
    Spells(el) {
      const power = powerOf(g);
      el.append(
        make(
          'p.note',
          null,
          classes[p.job][0] + ' · abilities grow with your power (' + Math.round(power) + ')',
        ),
      );
      const book = make('div.book');
      g.spells.forEach((base, i) => {
        const a = tuned(p, base.id),
          known = p.level >= base.level;
        const facts = [
          a.cost ? a.cost + ' ' + resources[p.job].name.toLowerCase() : 'No cost',
          a.channel
            ? 'Channeled ' + a.cast + ' sec'
            : a.cast
              ? Math.round(a.cast * 100) / 100 + ' sec cast'
              : 'Instant',
          a.cool && Math.round(a.cool * 10) / 10 + ' sec cooldown',
          a.range && a.range + ' m',
        ].filter(Boolean);
        book.append(
          make(
            'article' + (known ? '' : '.unknown'),
            { html: '<div class="slot q' + (known ? 2 : 0) + '">' + tile(art(base.id)) + '</div>' },
            make(
              'div',
              null,
              make('h4', null, a.name, make('kbd', null, known ? String(i + 1) : 'Level ' + base.level)),
              make('small', null, facts.join(' · ')),
              make('p', null, describe(a, power)),
            ),
          ),
        );
      });
      el.append(book);
    },
    Talents(el, title) {
      const free = g.freePoints;
      el.append(
        make(
          'p.note',
          null,
          free > 0
            ? 'You have ' + free + (free === 1 ? ' point' : ' points') + ' to spend.'
            : p.level < 4
              ? 'Your first talent point arrives at level 4.'
              : 'All ' + talentPoints(p.level) + ' points are spent. Another comes with every level.',
        ),
      );
      const trees = make('div.trees');
      talents[p.job].forEach((tree, t) => {
        const col = make(
          'section.tree',
          null,
          make('h3', null, tree.name, make('small', null, String(spent(p, tree)))),
        );
        col.dataset.tree = t;
        tree.list.forEach((talent, r) => {
          const rank = p.talents[talent.id] || 0,
            can = canLearn(p, tree, r);
          const b = make(
            'button.talent.slot' + (rank === talent.max ? '.full' : can ? '.open' : rank ? '.some' : '.shut'),
            {
              html: tile(talentArt(talent)),
              onclick() {
                if (g.learn(t, r)) show(title);
                else
                  message(
                    rank === talent.max
                      ? talent.name + ' is complete.'
                      : free <= 0
                        ? 'You have no talent points.'
                        : 'Spend ' + r * 2 + ' points above it first.',
                  );
              },
            },
          );
          b.setAttribute('aria-label', talent.name + ', rank ' + rank + ' of ' + talent.max);
          b.append(make('em', null, rank + '/' + talent.max));
          tip(b, () =>
            textTip(
              talent.name + ' · ' + rank + '/' + talent.max,
              talent.text,
              can
                ? 'Click to learn'
                : rank === talent.max
                  ? 'Complete'
                  : r
                    ? 'Needs ' + r * 2 + ' points in the rows above'
                    : 'Needs a talent point',
            ),
          );
          col.append(make('div.node', null, b, make('span', null, talent.name)));
        });
        trees.append(col);
      });
      el.append(trees);
      const cost = 20 + p.level * 10;
      if (spent(p))
        button('Forget all talents · ' + money(cost), () => {
          g.forget();
          show(title);
        });
    },
    Quests(el, title, chosen) {
      const list = make('div.questlist'),
        page = make('div.parchment');
      const active = g.active.slice().sort((a, b) => a.zone - b.zone);
      const q = active.includes(chosen) ? chosen : active.find((x) => x.zone === g.zone.id) || active[0];
      let zone = -1;
      for (const x of active) {
        if (x.zone !== zone) list.append(make('h4', null, zones[(zone = x.zone)].name));
        const ready = g.progress(x) >= x.need;
        const b = make(
          'button' + (ready ? '.ready' : ''),
          { onclick: () => show(title, x) },
          make('span', null, x.name + (x.elite ? ' (Elite)' : '')),
          make('em', null, ready ? 'Done' : g.progress(x) + '/' + x.need),
        );
        b.setAttribute('aria-current', x === q);
        list.append(b);
      }
      const nearby = g.nearest((e) => g.questMark(e) === '!');
      if (!active.length)
        list.append(make('p.note', null, 'No quests yet. Look for a gold ! over someone’s head.'));
      list.append(
        make('p.note', null, p.quests.filter((n) => n === -2).length + ' of ' + g.jobs.length + ' completed'),
      );
      el.append(list, page);
      if (q) {
        const ready = g.progress(q) >= q.need;
        talkers.sheet(page, q, {
          text: ready ? 'Return to ' + q.receiver.name + ' in ' + zones[q.receiver.zone].town + '.' : q.brief,
        });
        const foot = make('div.pair');
        page.append(foot);
        button(ready ? 'Return' : 'Go', () => go(g.objective(q), true), true, foot);
        button(
          'Abandon',
          () => {
            g.abandon(q);
            show(title);
          },
          false,
          foot,
        );
      } else {
        page.append(
          make('h3', null, 'A quiet moment'),
          make(
            'p',
            null,
            'Wardens, captains, herbalists and innkeepers all need a hand. A pathfinder camps northwest of every settlement.',
          ),
        );
      }
      if (nearby) button('Find next quest · ' + nearby.name, () => go(nearby, true), !q, page);
    },
    Crafting(el, title, only) {
      const names = Object.values(trades).map((t) => t.name);
      if (only) tab[title] = trades[only].name;
      const page = tabs(el, title, names, []);
      const [trade, info] = Object.entries(trades).find(([, t]) => t.name === page);
      const master = g.nearest((e) => e.role === info.at, 8);
      const head = make(
        'div.craftbar',
        null,
        meter(p.skill[trade], 100),
        make(
          'small',
          null,
          master
            ? master.name + '’s workbench is yours to use.'
            : 'You need a ' + info.at.toLowerCase() + '’s workbench.',
        ),
      );
      if (!master)
        head.append(
          small('Find one', () =>
            go(
              g.nearest((e) => e.role === info.at),
              true,
            ),
          ),
        );
      el.append(head);
      const list = make('div.recipes');
      for (const r of recipes.filter((x) => x.trade === trade)) {
        const known = p.skill[trade] >= r.skill,
          item = typeof r.makes === 'object' && {
            ...r.makes,
            q: 2,
            a: 0,
            ...(r.makes.s === 4 ? { w: p.job } : { j: p.job }),
          };
        const line = make('div.recipe' + (known ? '' : '.unknown'));
        const icon = make('div.slot.q' + (item ? 2 : 1), {
          html: tile(item ? itemArt(item) : art(r.makes)),
          tabIndex: 0,
        });
        if (r.count > 1) icon.append(make('em', null, String(r.count)));
        tip(icon, () =>
          item
            ? itemTip(item, p, {
                hint: 'A random quality enchantment is added. Fine work is sometimes Rare.',
              })
            : goodTip(r.makes, g.owned(r.makes)),
        );
        const needs = make('div.needs');
        for (const [key, n] of Object.entries(r.needs)) {
          const have = g.owned(key),
            need = make(
              'span' + (have >= n ? '.met' : ''),
              { html: tile(art(key)), tabIndex: 0 },
              have + '/' + n,
            );
          tip(need, () => goodTip(key, have));
          needs.append(need);
        }
        line.append(
          icon,
          make('span', null, r.name, needs),
          known
            ? small(
                'Craft',
                () => {
                  const made = g.craft(r.id);
                  show(title);
                  if (made) message(r.name + ' is finished.');
                },
                !master || !g.craftable(r),
              )
            : make('small', null, 'Skill ' + r.skill),
        );
        list.append(line);
      }
      el.append(list);
    },
    Party(el, title) {
      const cards = make('div.cardsrow');
      const card = (portrait, name, role, extra) => {
        const face = make('i.face');
        if (portrait) studio.hang(face, portrait);
        return make('div.comrade', null, face, make('b', null, name), make('small', null, role), extra);
      };
      cards.append(card(() => $('#portrait img').src, p.name, 'You · ' + classes[p.job][0]));
      for (const m of g.party)
        cards.append(
          card(
            () => studio.portrait(m),
            m.name,
            { tank: 'Guardian', healer: 'Healer', damage: 'Fighter' }[m.role] + ' · ' + classes[m.job][0],
            small('Dismiss', () => {
              g.dismiss(m);
              g.save();
              show(title);
            }),
          ),
        );
      for (let i = g.party.length; i < 4; i++) cards.append(card(null, 'Empty place', ''));
      el.append(
        make(
          'p.note',
          null,
          'Companions fight, heal and guard. They match your level and never ask for loot.',
        ),
        cards,
      );
      if (g.party.length < 4)
        button(
          'Gather a full party',
          () => {
            g.assemble();
            show(title);
          },
          true,
        );
      const near = g.entities
        .filter((e) => e.kind === 'player' && !e.companion && dist(e, p) < 70)
        .sort((a, b) => dist(a, p) - dist(b, p))
        .slice(0, 8);
      if (near.length) el.append(make('h3', null, 'Travelers nearby'));
      const list = make('div.columns');
      for (const e of near) {
        const invite = small(
          'Invite',
          () => {
            g.invite(e);
            show(title);
          },
          g.party.length >= 4,
        );
        const line = row(
            list,
            '',
            e.name,
            'Level ' + e.level + ' ' + races[e.race][0] + ' ' + classes[e.job][0],
            invite,
          ),
          face = make('i.face');
        line.prepend(face);
        studio.hang(face, () => studio.portrait(e));
      }
      el.append(list);
    },
    'World map'(el) {
      const atlas = make('canvas', {
        id: 'atlas',
        width: g.dungeon ? 1200 : 1620,
        height: g.dungeon ? 900 : 1080,
      });
      atlas.setAttribute('aria-label', 'Map. Choose a point to travel there.');
      el.append(
        atlas,
        make(
          'p.note',
          null,
          g.dungeon
            ? g.dungeon.name + ' · Choose a point to walk there.'
            : 'Choose a point to run there. ✦ Flight  ! Quest  ? Turn in  ◈ Dungeon  ☠ Danger',
        ),
      );
      map(atlas, true);
      atlas.onclick = (e) => {
        const spot = map.place(atlas, e.clientX, e.clientY);
        go(g.dungeon ? spot : { x: clamp(spot.x, -88, 448), z: clamp(spot.z, -268, 88) });
      };
      if (p.corpse) button('Travel to your body', () => go(p.corpse), true);
      else if (g.dungeon) button('Leave ' + g.dungeon.name, () => (closePanel(), g.leave()));
      else
        button('Find nearest flight trainer', () =>
          go(
            g.nearest((e) => e.role === 'Flight trainer'),
            true,
          ),
        );
    },
    Pets(el, title) {
      if (p.job !== 1) return el.append(make('p', null, 'Only hunters train companions.'));
      el.append(
        make(
          'p.note',
          null,
          'Training takes one silverfin and ' +
            money(3) +
            '. Each rank makes a companion 5% stronger. You have ' +
            p.fish +
            ' silverfin.',
        ),
      );
      p.pets.forEach((rank, i) => {
        if (!rank) return;
        const out = i === p.pet;
        const line = row(
          el,
          art('pet' + i),
          petKinds[i],
          'Rank ' + rank + ' / 10' + (i >= 2 ? ' · spirit, 15% fiercer' : ''),
          small(out ? 'Dismiss' : 'Call', () => {
            p.pet = out ? -1 : i;
            g.refreshPet(true);
            g.save();
            show(title);
          }),
          rank < 10 &&
            small('Train', () => {
              if (!p.fish) return message('Catch a silverfin first.');
              if (p.coin < 3) return message('You need ' + money(3 - p.coin) + ' more.');
              p.coin -= 3;
              p.fish--;
              p.pets[i]++;
              g.refreshPet();
              g.save();
              show(title);
            }),
        );
        line.classList.toggle('chosen', out);
      });
      el.append(make('h3', null, 'Orders'));
      const orders = make('div.segmented');
      for (const [i, [cmd, about]] of [
        ['Assist', 'Defends you and attacks what you attack.'],
        ['Attack', 'Charges whatever you select.'],
        ['Passive', 'Stays at your side.'],
      ].entries()) {
        const b = make('button', { onclick: () => ((p.command = i), g.save(), show(title)) }, cmd);
        b.setAttribute('aria-pressed', p.command === i);
        tip(b, () => textTip(cmd, about));
        orders.append(b);
      }
      el.append(orders);
      const spirit = g.nearest((e) => e.kind === 'wild' && e.pet >= 2),
        common = g.nearest((e) => e.kind === 'wild' && e.pet < 2);
      if (common) button('Track a ' + common.name, () => go(common, true));
      if (spirit) {
        el.append(
          make(
            'p.note',
            null,
            'A rare spirit stirs in ' +
              zones[spirit.zone].name +
              ', ' +
              direction(p, spirit) +
              ' of here. Bring a fish.',
          ),
        );
        button('Follow spirit tracks', () => go({ x: spirit.home.x + 10, z: spirit.home.z - 12 }));
      } else el.append(make('p.note', null, 'The spirit of this realm has bonded with you.'));
    },
    'Game menu'(el, title, warning) {
      el.append(
        make(
          'p' + (warning ? '.error' : '.note'),
          null,
          warning || p.name + ' · Level ' + p.level + ' ' + classes[p.job][0] + ' · ' + g.zone.name,
        ),
      );
      button('Resume', closePanel, true);
      button('Controls & help', () => show('Controls'));
      const sky = make('div.setting', null, make('span', null, 'Time of day')),
        choice = make('div.segmented');
      for (const [value, name] of [
        ['auto', 'Natural'],
        ['day', 'Day'],
        ['night', 'Night'],
      ]) {
        const b = make(
          'button',
          {
            onclick() {
              g.clock = value;
              try {
                localStorage.setItem('embervale.time', value);
              } catch {}
              show(title);
            },
          },
          name,
        );
        b.setAttribute('aria-pressed', g.clock === value);
        choice.append(b);
      }
      sky.append(choice);
      el.append(sky);
      for (const key of Object.keys(levels)) {
        const slider = make('input', {
          type: 'range',
          min: 0,
          max: 100,
          value: levels[key],
          oninput: () => volume(key, slider.value),
        });
        el.append(make('label.setting', null, key, slider));
      }
      const files = make('div.pair');
      el.append(files);
      button('Export Save File', () => download(g.snapshot()), false, files);
      button('Import Save File', api.chooseFile, false, files);
      button('Return to Main Menu', () => {
        if (g.save()) api.leave();
        else show(title, saveWarning(p));
      });
      el.append(make('a', { href: $('#creator nav a').href }, '‹ Back to Projects'));
    },
    Controls(el) {
      const list = (name, rows) =>
        make(
          'section',
          null,
          make('h3', null, name),
          rows.map(([keys, what]) =>
            make(
              'p.key',
              null,
              make(
                'span',
                null,
                keys.split(' ').map((k) => make('kbd', null, k)),
              ),
              what,
            ),
          ),
        );
      el.append(
        make(
          'div.help',
          null,
          list('Moving', [
            ['W A S D', 'Walk. Arrow keys turn.'],
            ['Click', 'Walk there, attack or talk'],
            ['Drag', 'Look around'],
            ['Wheel', 'Zoom, or pinch'],
            ['Space', 'Jump'],
            ['R', 'Mount up'],
            ['H', 'Return home'],
          ]),
          list('Fighting', [
            ['Tab', 'Next enemy'],
            ['1 – 8', 'Abilities. Any of them starts your attack.'],
            ['T', 'Attack without an ability'],
            ['9', 'Health potion'],
            ['0', 'Clearwater potion'],
            ['F', 'Interact, loot, attack'],
          ]),
          list('Windows', [
            ['C B', 'Character, bag'],
            ['K N', 'Spells, talents'],
            ['L M', 'Quests, map'],
            ['J O', 'Crafting, party'],
            ...(p.job === 1 ? [['P', 'Pets']] : []),
            ['G', 'Fish'],
            ['Enter', 'Chat. /help lists commands.'],
            ['Esc', 'Game menu'],
          ]),
        ),
        make(
          'p.note',
          null,
          'A gold ! offers a quest. A gold ? is ready to turn in. Touch a quest on screen to travel there, and hold any button to read about it.',
        ),
        make(
          'p.note',
          null,
          'Travelers and villagers are simulated on this device, where the game also saves. Export a copy before clearing browser data.',
        ),
      );
      button('Back', () => show('Game menu'));
    },
  };
  const layouts = {
    Character: 'wide hero',
    Bag: 'bag',
    Spells: 'wide',
    Talents: 'wide',
    Quests: 'wide quests',
    Crafting: 'medium',
    Party: 'medium',
    'World map': 'map',
    Controls: 'wide',
  };
  function meter(value, max) {
    const m = make('span.meter', null, value + ' / ' + max);
    m.style.setProperty('--fill', (value / max) * 100 + '%');
    return m;
  }
  function show(title, ...args) {
    if (p.corpse && !['Game menu', 'Controls', 'World map', 'Quests', 'Spells'].includes(title)) {
      message('Recover your body first.');
      return;
    }
    const again = current === title,
      top = again ? $('#content').scrollTop : 0;
    stopShow?.();
    stopShow = null;
    const el = openPanel(title, layouts[title] || '');
    current = title;
    views[title](el, title, ...args);
    el.scrollTop = top;
  }
  const talkers = conversations(g, { studio, map, show, go, row, small, bagGrid, slotOf, button });
  const conversation =
    (fn) =>
    (...args) => {
      stopShow?.();
      stopShow = null;
      current = '';
      fn(...args);
    };
  return {
    show,
    talk: conversation(talkers.talk),
    portal: conversation(talkers.portal),
    // Window keys toggle: the same key closes, a different one turns the page.
    key(title) {
      if (current === title) closePanel();
      else show(title);
    },
    stop() {
      stopShow?.();
      $('#panel').removeEventListener('close', cleanup);
    },
  };
}
