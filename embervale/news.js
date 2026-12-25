// What the world has to tell: warnings, celebrations, the names of places, and things that were found.
// They stack in one column below the top of the screen, so no line ever lies over another.
import { $, make, message, threat } from './ui.js';
import { art, itemArt, tile } from './icons.js';
import { gear } from './items.js';
import { mounts } from './realm.js';
import { rankAt, risesBy, roman, talentPoints } from './abilities.js';
import { steeds } from './tables/stable.js';
import { capOf } from './settings.js';
import { crowded } from './desk.js';

// What waits in a land, for a hero of a certain level.
const omens = {
  trivial: 'Little here can harm you',
  easy: 'A gentle land',
  even: 'A fair challenge',
  hard: 'A land of danger',
  deadly: 'Far beyond your strength',
};
const RESTED = 90; // seconds before a land he has just left is greeted again
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export function herald(g) {
  const { p } = g,
    banner = $('#banner'),
    toasts = $('#toasts');
  banner.replaceChildren();
  toasts.replaceChildren();
  const waiting = [];
  let playing = 0,
    showing,
    quiet = 0,
    refused = -9,
    zone;
  // Praise waits until the fight is over, its dust has settled and there is room to see it. Only the name of
  // a boss may not wait.
  function next() {
    if (g.fighting) quiet = g.time + 1;
    // A fight that breaks out clears the view. Whoever has hardly been praised hears it again afterwards.
    if (g.fighting && showing && showing.news.kind !== 'boss') {
      showing.el.remove();
      if (playing - performance.now() > 1900) waiting.unshift(showing.news);
      showing = null;
      playing = 0;
    }
    if (playing > performance.now()) return;
    const i = waiting.findIndex((x) => x.kind === 'boss' || (g.time > quiet && !crowded));
    if (i < 0) return;
    const [news] = waiting.splice(i, 1),
      { kind, over, title, lines = [], icon } = news;
    const el = make(
      'div.fanfare.' + kind,
      null,
      icon && make('div.medal', { html: tile(icon) }),
      make('small', null, over),
      make('strong', null, title),
      lines.map((x) => make('p', null, x)),
    );
    el.setAttribute('role', 'status');
    banner.replaceChildren(el);
    showing = { news, el };
    const time = kind === 'boss' || kind === 'zone' ? 2600 : 3800;
    playing = performance.now() + time + 150;
    if (!calm.matches)
      el.animate(
        [
          { opacity: 0, transform: 'scale(1.25)' },
          { opacity: 1, transform: 'scale(1)', offset: 0.08 },
          { opacity: 1, transform: 'scale(1)', offset: 0.85 },
          { opacity: 0, transform: 'translateY(-18px)' },
        ],
        { duration: time, easing: 'ease-out', fill: 'forwards' },
      );
    setTimeout(() => {
      el.remove();
      if (showing?.el === el) showing = null;
    }, time);
  }
  // The name of a land under that of its kingdom, and below it what waits there.
  const greeted = new Map();
  function welcome(land) {
    const gap = land.level - p.level,
      omen = threat(gap),
      { name } = land.kingdom ?? {};
    greeted.set(land.id, g.time);
    waiting.unshift({
      kind: 'zone.wide',
      over: [make('b', null, 'Level ' + land.level + '–' + land.high), make('i.' + omen, null, omens[omen])],
      title: land.name,
      lines: name ? ['In the realm of ' + name] : [],
    });
  }
  // Things that were found rise at the edge of the screen. The same thing twice is counted, not repeated.
  function toast(url, name, note, quality) {
    const same = [...toasts.children].find((x) => x.dataset.name === name);
    const n = same ? Number(same.dataset.n) + 1 : 1;
    same?.remove();
    const el = make(
      'div.toast.q' + quality,
      { html: tile(url) },
      make('span', null, make('small', null, note), make('b', null, name + (n > 1 ? ' ×' + n : ''))),
    );
    el.dataset.name = name;
    el.dataset.n = n;
    toasts.append(el);
    if (toasts.childElementCount > 4) toasts.firstChild.remove();
    setTimeout(() => el.remove(), quality >= 3 ? 6000 : 3600);
  }
  return {
    update() {
      const z = g.zone;
      if (z !== zone) {
        // Only the last border counts when a hero flies over several.
        for (let i = waiting.length; i--;) if (waiting[i].kind.startsWith('zone')) waiting.splice(i, 1);
        if (z.number === undefined)
          waiting.unshift({ kind: 'zone', over: 'Level ' + z.level + '–' + z.high, title: z.name });
        else if (!(g.time - greeted.get(z.id) < RESTED)) welcome(z);
        zone = z;
      }
      if (!g.flight) next();
    },
    stop: () => (waiting.length = 0),
    place({ name, tale }) {
      waiting.push({ kind: 'place', over: 'You have found', title: name, lines: [tale] });
      g.log(name + '. ' + tale);
    },
    events: {
      // A refusal: red, short, never in the chat, and no more than one a second.
      error(line) {
        if (g.time - refused < 1 && g.time >= refused) return;
        refused = g.time;
        message(line, 'refusal');
        g.sound('error');
      },
      item(item) {
        const it = gear(item),
          worn = p.worn[it.slot];
        const better = g.usable(item) && it.score > (worn ? gear(worn).score : 0);
        toast(itemArt(item), it.name, better ? 'New item · an upgrade' : 'New item', it.quality);
      },
      level(level) {
        const learned = g.spells.filter((a) => a.level === level),
          higher = rankAt(g.p.job, level),
          horse = steeds.findIndex((s) => s.level === level);
        waiting.push({
          kind: 'level',
          over: 'You have reached',
          title: 'Level ' + level,
          icon: learned[0] ? art(learned[0].id) : higher && art(higher.ability.id),
          lines: [
            ...learned.map((a) => 'New ability: ' + a.name),
            ...(higher ? [higher.ability.name + ' ' + roman(higher.rank) + ': ' + risesBy(higher.ability)] : []),
            ...(horse >= 0 && !g.p.stable.includes(horse) ? ['Stable masters sell you the ' + mounts[horse] + ' now'] : []),
            ...(talentPoints(level) > talentPoints(level - 1)
              ? ['A talent point awaits (' + capOf('Talents') + ')']
              : []),
          ],
        });
      },
      done: (q) =>
        waiting.push({
          kind: 'quest',
          over: 'Quest complete',
          title: q.name,
          lines: ['+' + q.xp + ' experience'],
        }),
      feat: (f) =>
        waiting.push({
          kind: 'feat',
          over: 'Feat earned',
          title: f.name,
          icon: art('feat'),
          lines: [f.text],
        }),
      boss: (e) =>
        waiting.push({ kind: 'boss', over: e.rank === 'world' ? 'World boss' : g.zone.name, title: e.name }),
    },
  };
}
