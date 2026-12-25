// The quests as rows with a numbered pin, on the screen, in the book of quests and beside the map. A press on
// a pin follows the quest, another lets go of it.
import { zones } from './realm.js';
import { direction } from './simulation.js';
import { farther } from './roadbook.js';
import { aim, ripe, tally } from './goals.js';
import { options, setOption, capOf } from './settings.js';
import { make, threat } from './ui.js';
import { textTip } from './cards.js';
import { tip } from './tooltip.js';

// Somebody is waiting for him there, with a “?” over his head.
const ready = (g, q) => g.progress(q) >= q.need;
// The quests, each with the heading that stands above it: the land, or the tale it is a part of.
export function* chapters(journal) {
  let last;
  for (const q of journal) {
    const place = zones[q.zone] ?? zones[q.land],
      name = place?.name ?? 'Far away';
    yield [q, name === last ? null : name];
    last = name;
  }
}
// "Winter Stores · 2 of 5", for one step of a longer tale.
export const tale = (q) => q.tale && make('small.tale', null, q.tale + ' · ' + q.step + ' of ' + q.steps);
export const title = (g, q) =>
  make(
    'span.' + threat((q.level ?? zones[q.zone]?.level ?? g.p.level) - g.p.level),
    null,
    tale(q),
    q.name + (q.elite ? ' (Elite)' : ''),
  );
// Whoever asks to be led wants to see the way as well.
function follow(g, q) {
  const on = g.followed !== q;
  g.followQuest(on ? q : null);
  if (on && !options.guide) setOption('guide', true);
  g.sound('page');
}
export function pin(g, q, after) {
  const led = g.followed === q,
    b = make(
      'button.pin' + (led ? '.led' : '') + (ready(g, q) ? '.ready' : ''),
      {
        type: 'button',
        onclick(e) {
          e.stopPropagation();
          follow(g, q);
          after();
        },
      },
      ready(g, q) ? '?' : String(g.journal.indexOf(q) + 1),
    );
  b.dataset.at = 'pin:' + q.id;
  b.setAttribute('aria-pressed', led);
  b.setAttribute('aria-label', 'Follow ' + q.name);
  return tip(b, () => textTip(led ? 'Stop following' : 'Follow this quest', 'A sign shows the way.'));
}
// What can be done with a quest that is under way. Giving one up takes a second press.
export function choices(g, kit) {
  let asked = null;
  // The name after `at` is what the focus holds on to. “Keep it” takes the place of “Abandon”.
  const deed = (at, q, text, fn) => {
    const b = kit.small(text, fn);
    b.dataset.at = at + ':' + q.id;
    return b;
  };
  function deeds(q, again) {
    const led = g.followed === q,
      on = g.tracked(q),
      box = make('div.deeds');
    if (asked === q) {
      box.append(
        make('p', null, 'Give up “' + q.name + '”? What you have done for it is lost.'),
        deed('yes', q, 'Give it up', () => ((asked = null), g.abandon(q), again())),
        deed('drop', q, 'Keep it', () => ((asked = null), again())),
      );
      return box;
    }
    asked = null;
    box.append(
      deed('follow', q, led ? 'Stop following' : 'Follow', () => (follow(g, q), again())),
      deed('track', q, on ? 'Untrack' : 'Track', () => (g.trackQuest(q, !on), again())),
      deed('drop', q, 'Abandon', () => ((asked = q), again())),
    );
    return box;
  }
  // A window that is closed takes its question along.
  deeds.forget = () => (asked = null);
  return deeds;
}
// The list beside the map, with the switch that shows or hides the way.
export function ledger(g, kit) {
  const deeds = choices(g, kit);
  // Which quest is open: none yet, none any more (null), or this one.
  let chosen,
    far = null,
    back = null; // the same for the way home
  const way = (q) => {
    const goal = g.whereto(q);
    return direction(g.p, goal) + ' · ' + farther(g.distanceTo(goal, g.followed === q ? 'lead' : 'ask'));
  };
  const run = (go) => (g.flight ? null : make('button.run', { type: 'button', onclick: go }, 'Run there'));
  const wayHome = () => direction(g.p, g.homeInn) + ' · ' + farther(g.distanceTo(g.homeInn, 'lead'));
  // Whoever is led home sees that first, and can run there as he can for a quest.
  function hearthside() {
    back = null;
    if (!g.homeward || g.dungeon || g.p.corpse) return null;
    back = make('b', null, g.flight ? '' : wayHome());
    return make('div.entry.home', null, make('span.pin.led', { ariaHidden: 'true' }, '⌂'),
      make('strong.name', null, 'Home'),
      make('p', null, 'The inn of ' + g.homeInn.name + ' keeps a light for you.'),
      make('div.far', null, back, run(() => kit.go(g.homeInn))));
  }
  // Whoever has nothing to do learns where he is needed.
  function idle() {
    const note = make('p.note', null, 'You have no quest just now. A gold ! marks who has one.'),
      to = g.homeward ? null : g.calling;
    if (!to) return [note];
    const far = direction(g.p, to.to) + ' · ' + farther(g.distanceTo(to.to, 'ask'));
    return [note, make('div.entry.call', null, make('span.pin.led', { ariaHidden: 'true' }, '!'),
      make('p', null, to.words + '.'),
      make('div.far', null, make('b', null, g.flight ? '' : far), run(() => kit.go(to.to, to.to.kind === 'npc'))))];
  }
  return {
    choose: (q) => (chosen = q),
    forget() {
      deeds.forget();
      chosen = undefined;
    },
    watch: () => [g.p.follow.quest, g.p.follow.hidden, options.guide, !!g.homeward].join('|'),
    live() {
      if (far && chosen && g.p.quests[chosen.id] >= 0 && !g.flight) far.textContent = way(chosen);
      if (back && g.homeward && !g.flight) back.textContent = wayHome();
    },
    draw(again) {
      const { journal } = g,
        list = make('div.entries', null, hearthside()),
        box = make('input', { type: 'checkbox', checked: options.guide });
      box.onchange = () => (setOption('guide', box.checked), again());
      far = null;
      if (chosen !== null && !journal.includes(chosen)) chosen = g.followed ?? undefined;
      for (const [q, chapter] of chapters(journal)) {
        if (chapter) list.append(make('h4', null, chapter));
        const done = ripe(g, q),
          open = q === chosen,
          name = make(
            'button.name',
            { type: 'button', onclick: () => ((chosen = open ? null : q), again()) },
            title(g, q),
            make('em', null, tally(g, q)),
          );
        name.dataset.at = 'name:' + q.id;
        name.setAttribute('aria-expanded', open);
        const entry = make(
          'div.entry' + (done ? '.ready' : '') + (g.tracked(q) ? '' : '.untracked'),
          null,
          pin(g, q, () => ((chosen = q), again())),
          name,
        );
        if (open) {
          far = make('b', null, g.flight ? '' : way(q));
          entry.append(
            make('p', null, aim(g, q) + '.'),
            make('div.far', null, far, run(() => kit.go(...g.path(q)))),
            deeds(q, again),
          );
        }
        list.append(entry);
      }
      if (!journal.length) list.append(...idle());
      return make(
        'section.ledger',
        null,
        make('label.switch', null, make('span', null, 'Show the way',
          make('small', null, capOf('guide'))), box),
        list,
      );
    },
  };
}
