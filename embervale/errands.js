// Windows about what to do next and with whom: quests, crafting, the party, pets and the map of the world.
import { zones, classes, races, petKinds, dist, clamp } from './realm.js';
import { money } from './items.js';
import { direction } from './simulation.js';
import { $, make, message, threat } from './ui.js';
import { art, itemArt, tile } from './icons.js';
import { itemTip, goodTip, textTip } from './cards.js';
import { tip } from './tooltip.js';
import { recipes, trades } from './crafts.js';
import { roles } from './frames.js';

export function errands(g, kit, { map, studio }) {
  const { p } = g;

  // ——— Quests ———
  let chosen;
  const Quests = {
    watch: () => g.active.map((q) => q.id + ':' + g.progress(q)).join() + g.zone.id + p.level,
    draw(el, picked) {
      if (picked) chosen = picked;
      const again = kit.again('Quests'),
        list = make('div.questlist'),
        page = make('div.parchment');
      const active = g.active.slice().sort((a, b) => a.zone - b.zone);
      const q = active.includes(chosen) ? chosen : active.find((x) => x.zone === g.zone.id) || active[0];
      let zone = -1;
      for (const x of active) {
        if (x.zone !== zone) list.append(make('h4', null, zones[(zone = x.zone)].name));
        const ready = g.progress(x) >= x.need;
        const b = make(
          'button' + (ready ? '.ready' : ''),
          { onclick: () => ((chosen = x), again()) },
          make(
            'span.' + threat((x.level ?? zones[x.zone].level) - p.level),
            null,
            x.name + (x.elite ? ' (Elite)' : ''),
          ),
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
        kit.sheet(page, q, {
          text: ready ? 'Return to ' + q.receiver.name + ' in ' + zones[q.receiver.zone].town + '.' : q.brief,
        });
        const foot = make('div.pair');
        el.append(foot);
        kit.button(ready ? 'Return' : 'Go', () => kit.go(g.objective(q), true), true, foot);
        kit.button('Abandon', () => (g.abandon(q), again()), false, foot);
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
      if (nearby) kit.button('Find next quest · ' + nearby.name, () => kit.go(nearby, true), !q, page);
    },
  };

  // ——— Crafting ———
  let bench = Object.keys(trades)[0];
  const master = () => g.nearest((e) => e.role === trades[bench].at, 8);
  const Crafting = {
    watch: () =>
      [
        bench,
        master()?.id,
        p.skill[bench],
        p.bag.length,
        JSON.stringify(p.mats),
        JSON.stringify(p.goods),
        p.fish,
      ].join(),
    draw(el, only) {
      if (only) bench = only;
      const again = kit.again('Crafting'),
        names = Object.values(trades).map((t) => t.name);
      el.append(
        kit.tabs(names, trades[bench].name, (name) => {
          bench = Object.keys(trades).find((key) => trades[key].name === name);
          again();
        }),
      );
      const { at } = trades[bench],
        host = master();
      const head = make(
        'div.craftbar',
        null,
        kit.meter(p.skill[bench], 100),
        make(
          'small',
          null,
          host
            ? host.name + '’s workbench is yours to use.'
            : 'You need a ' + at.toLowerCase() + '’s workbench.',
        ),
      );
      if (!host)
        head.append(
          kit.small('Find one', () =>
            kit.go(
              g.nearest((e) => e.role === at),
              true,
            ),
          ),
        );
      el.append(head);
      const list = make('div.recipes');
      for (const r of recipes.filter((x) => x.trade === bench)) {
        const known = p.skill[bench] >= r.skill,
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
            ? kit.small(
                'Craft',
                () => {
                  const made = g.craft(r.id);
                  again();
                  if (made) message(r.name + ' is finished.');
                },
                !host || !g.craftable(r),
              )
            : make('small', null, 'Skill ' + r.skill),
        );
        list.append(line);
      }
      el.append(list);
    },
  };

  // ——— Party ———
  const around = () =>
    g.entities
      .filter((e) => e.kind === 'player' && !e.companion && dist(e, p) < 70)
      .sort((a, b) => dist(a, p) - dist(b, p))
      .slice(0, 6);
  const Party = {
    // People wander, so the list only changes with the party, never under the hand that is about to press.
    watch: () => g.party.map((m) => m.id).join() + p.level,
    draw(el) {
      const again = kit.again('Party'),
        cards = make('div.cardsrow');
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
            roles[m.role] + ' · ' + classes[m.job][0],
            kit.small('Dismiss', () => {
              g.dismiss(m);
              g.save();
              again();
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
      if (g.party.length < 4) kit.button('Gather a full party', () => (g.assemble(), again()), true, el);
      const near = around();
      if (near.length) el.append(make('h3', null, 'Travelers nearby'));
      const list = make('div');
      for (const e of near) {
        const line = kit.row(
            list,
            '',
            e.name,
            'Level ' + e.level + ' ' + races[e.race][0] + ' ' + classes[e.job][0],
            kit.small('Invite', () => (g.invite(e), again()), g.party.length >= 4),
          ),
          face = make('i.face');
        line.prepend(face);
        studio.hang(face, () => studio.portrait(e));
      }
      el.append(list);
    },
  };

  // ——— Pets ———
  const Pets = {
    watch: () => [p.pets, p.pet, p.command, p.fish, p.coin].join(),
    draw(el) {
      if (p.job !== 1) return el.append(make('p', null, 'Only hunters train companions.'));
      const again = kit.again('Pets');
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
        const line = kit.row(
          el,
          art('pet' + i),
          petKinds[i],
          'Rank ' + rank + ' / 10' + (i >= 2 ? ' · spirit, 15% fiercer' : ''),
          kit.small(out ? 'Dismiss' : 'Call', () => {
            p.pet = out ? -1 : i;
            g.refreshPet(true);
            g.save();
            again();
          }),
          rank < 10 &&
            kit.small('Train', () => {
              if (!p.fish) return message('Catch a silverfin first.', 'refusal');
              if (p.coin < 3) return message('You need ' + money(3 - p.coin) + ' more.', 'refusal');
              p.coin -= 3;
              p.fish--;
              p.pets[i]++;
              g.refreshPet();
              g.save();
              again();
            }),
        );
        line.classList.toggle('chosen', out);
      });
      el.append(make('h3', null, 'Stance'));
      const stances = make('div.segmented');
      for (const [i, [cmd, about]] of [
        ['Assist', 'Defends you and attacks what you attack.'],
        ['Attack', 'Charges whatever you select.'],
        ['Passive', 'Stays at your side.'],
      ].entries()) {
        const b = make('button', { onclick: () => ((p.command = i), g.save(), again()) }, cmd);
        b.setAttribute('aria-pressed', p.command === i);
        tip(b, () => textTip(cmd, about));
        stances.append(b);
      }
      el.append(stances);
      const spirit = g.nearest((e) => e.kind === 'wild' && e.pet >= 2),
        common = g.nearest((e) => e.kind === 'wild' && e.pet < 2);
      if (common) kit.button('Track a ' + common.name, () => kit.go(common, true), false, el);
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
        kit.button(
          'Follow spirit tracks',
          () => kit.go({ x: spirit.home.x + 10, z: spirit.home.z - 12 }),
          false,
          el,
        );
      } else el.append(make('p.note', null, 'The spirit of this realm has bonded with you.'));
    },
  };

  // ——— The map ———
  const legend = [
    ['✦', 'Flight'],
    ['!', 'Quest'],
    ['?', 'Turn in'],
    ['◈', 'Dungeon'],
    ['☠', 'Danger'],
  ];
  let atlas;
  const WorldMap = {
    watch: () => (g.dungeon?.id ?? 'world') + !!p.corpse,
    live: () => map(atlas, true),
    draw(el) {
      atlas = make('canvas', { id: 'atlas', width: g.dungeon ? 1200 : 1620, height: g.dungeon ? 900 : 1080 });
      atlas.setAttribute('role', 'img');
      atlas.setAttribute('aria-label', 'Map. Choose a point to travel there.');
      const spread = make('div.spread', null, atlas);
      el.append(
        spread,
        make(
          'p.note',
          null,
          g.dungeon ? g.dungeon.name + ' · Choose a point to walk there.' : 'Choose a point to run there.',
        ),
      );
      if (!g.dungeon)
        el.append(
          make(
            'ul.legend',
            null,
            legend.map(([mark, what]) => make('li', null, make('b', null, mark), what)),
          ),
        );
      map(atlas, true);
      // Where the map is wider than the screen, it opens at the hero.
      requestAnimationFrame(() => {
        spread.scrollLeft = map.spot(atlas, p).x * atlas.clientWidth - spread.clientWidth / 2;
      });
      atlas.onclick = (e) => {
        const spot = map.place(atlas, e.clientX, e.clientY);
        kit.go(g.dungeon ? spot : { x: clamp(spot.x, -88, 448), z: clamp(spot.z, -268, 88) });
      };
      if (p.corpse) kit.button('Travel to your body', () => kit.go(p.corpse), true, el);
      else if (g.dungeon)
        kit.button('Leave ' + g.dungeon.name, () => (kit.close('World map'), g.leave()), false, el);
      else
        kit.button(
          'Find nearest flight trainer',
          () =>
            kit.go(
              g.nearest((e) => e.role === 'Flight trainer'),
              true,
            ),
          false,
          el,
        );
    },
  };
  return { Quests, Crafting, Party, Pets, 'World map': WorldMap };
}
