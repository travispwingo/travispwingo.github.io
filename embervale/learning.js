// The spell book and the talent trees.
import { classes } from './realm.js';
import { make, message } from './ui.js';
import { art, talentArt, tile } from './icons.js';
import { spellTip, spellFacts, rankName, textTip, powerOf } from './cards.js';
import { tip } from './tooltip.js';
import { money } from './items.js';
import { talents, talentPoints, canLearn, spent, describe } from './abilities.js';
import { capOf } from './settings.js';

export function spellBook(g, kit) {
  const { p } = g;
  return {
    watch: () =>
      p.level +
      ',' +
      Math.round(powerOf(g)) +
      ',' +
      JSON.stringify(p.talents) +
      g.spells.map((_, i) => capOf('slot' + (i + 1))),
    draw(el) {
      const power = powerOf(g),
        book = make('div.book.parchment');
      book.append(make('h3', null, 'The ' + classes[p.job][0]));
      g.spells.forEach((base, i) => {
        const known = p.level >= base.level,
          { a, cost, range, cast, cool } = spellFacts(base.id, p),
          cap = capOf('slot' + (i + 1));
        const icon = kit.slotOf(
          art(base.id),
          known ? 1 : 0,
          base.name,
          0,
          () => g.use(base.id),
          () => spellTip(base.id, p, power, known ? 'Click to use' : ''),
        );
        if (cap) icon.append(make('kbd', null, cap));
        book.append(
          make(
            'article' + (known ? '' : '.unknown'),
            null,
            icon,
            make(
              'div',
              null,
              make('h4', null, rankName(base.id, p)),
              make(
                'small',
                null,
                (known ? [cost, cast, range, cool] : ['You learn this at level ' + base.level])
                  .filter(Boolean)
                  .map((x) => make('span', null, x)),
              ),
              make('p', null, describe(a, power)),
            ),
          ),
        );
      });
      el.append(
        book,
        make('p.note', null, 'Every ability grows with your power, now ' + Math.round(power) + '.'),
      );
    },
  };
}
export function talentTrees(g, kit) {
  const { p } = g;
  function node(tree, t, talent, r, again) {
    const rank = p.talents[talent.id] || 0,
      can = canLearn(p, tree, r),
      full = rank === talent.max,
      open = spent(p, tree) >= r * 2;
    const b = make('button.talent.slot' + (full ? '.full' : can ? '.open' : rank ? '.some' : '.sealed'), {
      html: tile(talentArt(talent)),
      onclick() {
        if (g.learn(t, r)) {
          g.sound('quill');
          return again();
        }
        message(
          full
            ? talent.name + ' is complete.'
            : g.freePoints <= 0
              ? 'You have no talent points.'
              : 'Spend ' + r * 2 + ' points above it first.',
          'refusal',
        );
      },
    });
    b.setAttribute('aria-label', talent.name + ', rank ' + rank + ' of ' + talent.max);
    b.append(make('em', null, rank + '/' + talent.max));
    tip(b, () =>
      textTip(
        talent.name + ' · rank ' + rank + ' of ' + talent.max,
        talent.text,
        can
          ? 'Click to learn'
          : full
            ? 'Complete'
            : open
              ? 'Needs a talent point'
              : 'Needs ' + r * 2 + ' points in the rows above',
      ),
    );
    return make('div.node' + (open ? '.reached' : ''), null, b, make('span', null, talent.name));
  }
  return {
    watch: () => p.level + JSON.stringify(p.talents),
    draw(el) {
      const again = kit.again('Talents'),
        free = g.freePoints,
        trees = make('div.trees');
      talents[p.job].forEach((tree, t) => {
        const col = make(
          'section.tree',
          null,
          make(
            'h3',
            { html: tile(talentArt(tree.list[0])) },
            make('span', null, tree.name),
            make('b', null, String(spent(p, tree))),
          ),
          tree.list.map((talent, r) => node(tree, t, talent, r, again)),
        );
        col.dataset.tree = t;
        // Each tree has its own country behind it, and the emblem of its finest talent.
        col.style.setProperty(
          '--emblem',
          'url(' + art(tree.list.map((x) => x.on).find((on) => on && on !== 'pet') || 'paw') + ')',
        );
        trees.append(col);
      });
      const foot = make('div.foot');
      foot.append(
        make(
          'span.free' + (free > 0 ? '.some' : ''),
          null,
          free > 0
            ? free + (free === 1 ? ' point' : ' points') + ' to spend'
            : p.level < 4
              ? 'Your first talent point arrives at level 4.'
              : 'All ' + talentPoints(p.level) + ' points are spent.',
        ),
      );
      if (spent(p))
        foot.append(
          kit.small('Forget all · ' + money(20 + p.level * 10), () => {
            g.forget();
            again();
          }),
        );
      el.append(trees, foot);
    },
  };
}
