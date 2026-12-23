// The quests as rows with a numbered pin, on the screen, in the book of quests and beside the map. A press on
// a pin follows the quest, another lets go of it.
import { zones, dist } from './realm.js';
import { direction } from './simulation.js';
import { options, setOption, capOf } from './settings.js';
import { make, threat } from './ui.js';
import { textTip } from './cards.js';
import { tip } from './tooltip.js';

export const ready = (g, q) => g.progress(q) >= q.need;
export const title = (g, q) =>
  make(
    'span.' + threat((q.level ?? zones[q.zone].level) - g.p.level),
    null,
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
    far = null;
  const way = (q) => {
    const goal = g.whereto(q);
    return direction(g.p, goal) + ' · ' + Math.ceil(dist(g.p, goal)) + ' m';
  };
  return {
    choose: (q) => (chosen = q),
    forget() {
      deeds.forget();
      chosen = undefined;
    },
    watch: () => [g.p.follow.quest, g.p.follow.hidden, options.guide].join('|'),
    live() {
      if (far && chosen && g.p.quests[chosen.id] >= 0 && !g.flight) far.textContent = way(chosen);
    },
    draw(again) {
      const { journal } = g,
        list = make('div.entries'),
        box = make('input', { type: 'checkbox', checked: options.guide });
      box.onchange = () => (setOption('guide', box.checked), again());
      far = null;
      if (chosen !== null && !journal.includes(chosen)) chosen = g.followed ?? undefined;
      let zone = -1;
      for (const q of journal) {
        if (q.zone !== zone) list.append(make('h4', null, zones[(zone = q.zone)].name));
        const done = ready(g, q),
          open = q === chosen,
          name = make(
            'button.name',
            { type: 'button', onclick: () => ((chosen = open ? null : q), again()) },
            title(g, q),
            make('em', null, done ? 'Done' : g.progress(q) + '/' + q.need),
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
          const run = make('button.run', { type: 'button', onclick: () => kit.go(...g.path(q)) }, 'Run there');
          entry.append(
            make('p', null, done ? 'Return to ' + q.receiver.name + '. ' : q.task),
            make('div.far', null, far, g.flight ? null : run),
            deeds(q, again),
          );
        }
        list.append(entry);
      }
      if (!journal.length) list.append(make('p.note', null, 'No quests yet. A gold ! marks who has one.'));
      return make(
        'section.ledger',
        null,
        make('label.switch', null, make('span', null, 'Show the way', make('small', null, capOf('guide'))), box),
        list,
      );
    },
  };
}
