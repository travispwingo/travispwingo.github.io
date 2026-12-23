// Everything on screen while the world runs. The parts have files of their own: frames.js, bars.js, news.js,
// loot.js and surroundings.js. Here they are put together, with the quest tracker and the bar of experience.
import { $, make, threat, grip } from './ui.js';
import { tip } from './tooltip.js';
import { textTip } from './cards.js';
import { materials } from './crafts.js';
import { xpFor, clamp, races, classes } from './realm.js';
import { unitFrames, fill, kindOf, standing } from './frames.js';
import { actionBars } from './bars.js';
import { herald } from './news.js';
import { lootWindow } from './loot.js';
import { surroundings } from './surroundings.js';
import { brushUp } from './icons.js';
import { stepInto } from './desk.js';
import { pin } from './guidebook.js';

export function heads(g, { studio, menu, cast }) {
  const { p } = g,
    life = new AbortController();
  $('#play').dataset.job = p.job;
  const frames = unitFrames(g, { studio, menu }),
    bars = actionBars(g, { menu, cast, signal: life.signal }),
    news = herald(g),
    loot = lootWindow(g),
    around = surroundings(g, menu.map, news.place),
    paint = brushUp([...p.bag, ...p.worn].filter(Boolean));
  // Escape puts away what lies on top before it reaches the windows.
  menu.onEscape(() => (loot.showing ? (loot.close(), true) : around.close()));

  // ——— Quests ———
  const tracker = $('#tracker');
  let tracked = '';
  function drawTracker() {
    // The one he follows comes first, then those of the land he is in.
    const rank = (q) => (q === g.followed ? 0 : q.zone === g.zone.id ? 1 : 2),
      list = p.corpse ? [] : g.journal.filter((q) => g.tracked(q)).sort((a, b) => rank(a) - rank(b));
    const numbers = g.journal.map((q) => q.id).join('.');
    const counts = list.map((q) => q.id + ':' + g.progress(q)).join(),
      state = p.corpse ? 'corpse' : counts && [counts, p.follow.quest, numbers].join(' ');
    // With nothing to do, a quiet line points at the closest person with work.
    const patron = state || g.flight ? null : g.nearest((e) => g.questMark(e) === '!', 60);
    const now = state || 'idle' + (patron?.name || '');
    if (now === tracked) return;
    tracked = now;
    const back = grip(tracker);
    tracker.replaceChildren();
    if (patron)
      tracker.append(
        make(
          'button.hint',
          { onclick: () => g.route(patron, true) },
          make('i', null, '!'),
          patron.name + ' has work for you',
        ),
      );
    if (!state) return;
    tracker.append(make('button.log', { onclick: () => menu.key('Quests') }, p.corpse ? 'Spirit' : 'Quests'));
    if (p.corpse)
      tracker.append(
        make(
          'button.goal',
          { onclick: () => g.route(p.corpse) },
          make('b', null, 'Find your body'),
          make('small', null, 'Tap to travel'),
        ),
      );
    for (const q of list.slice(0, 4)) {
      const n = g.progress(q),
        ready = n >= q.need;
      const words = make(
        'button.name',
        { 'data-at': 'name:' + q.id, onclick: () => g.route(...g.path(q)) },
        make('b', null, q.name),
        make('small', null, ready ? 'Return to ' + q.receiver.name : n + '/' + q.need + ' ' + short(q)),
      );
      tip(words, () => textTip(q.name, q.task, 'Click to travel there'));
      const off = make('button.off', { onclick: () => (g.trackQuest(q, false), drawTracker()) }, '×');
      off.setAttribute('aria-label', 'Untrack ' + q.name);
      tip(off, () => textTip('Untrack', 'It stays in your book of quests.'));
      const kind = (ready ? '.ready' : '') + (q === g.followed ? '.led' : '');
      tracker.append(make('div.goal' + kind, null, pin(g, q, drawTracker), words, off));
    }
    if (list.length > 4)
      tracker.append(
        make('button.log', { onclick: () => menu.key('Quests') }, '+' + (list.length - 4) + ' more'),
      );
    back(tracker);
  }

  // ——— Experience ———
  const xp = $('#experience');
  function drawExperience() {
    const need = xpFor(p.level),
      full = p.level === 20;
    fill(xp, full ? 1 : p.xp / need);
    xp.style.setProperty('--rest', (full ? 0 : clamp(((p.xp + p.rested) / need) * 100, 0, 100)) + '%');
  }
  tip(xp, () =>
    p.level === 20
      ? textTip('Level 20', 'There is nothing left to prove. There is plenty left to do.')
      : textTip(
          'Experience',
          p.xp + ' / ' + xpFor(p.level) + ' to level ' + (p.level + 1),
          p.rested
            ? 'Rested: the next ' + p.rested + ' XP from foes counts double.'
            : 'Spend time in town to feel rested.',
        ),
  );

  // ——— Whatever lies under the pointer ———
  const seen = $('#hovered');
  let under, words;
  function describe(e) {
    if (e.kind === 'enemy')
      return [
        threat(e.level - p.level),
        'Level ' + e.level + ' ' + (kindOf(e) || 'Creature'),
        standing[e.rank],
      ];
    if (e.kind === 'player')
      return [
        'friend',
        'Level ' + e.level + ' ' + races[e.race][0] + ' ' + classes[e.job][0],
        g.party.includes(e) && 'In your party',
      ];
    if (e.kind === 'npc') return ['friend', e.role];
    return ['thing', { herb: 'Herb', ore: 'Ore', chest: 'Treasure', wild: 'A beast to befriend' }[e.kind]];
  }
  function drawHovered() {
    const e = g.hover?.name ? g.hover : null,
      alive = e?.kind === 'enemy' && g.live(e),
      now = e && [e.id, e.level, alive, g.party.length].join();
    if (e !== under || now !== words) {
      under = e;
      words = now;
      seen.hidden = !e;
      if (!e) return;
      const [tone, kind, rank] = describe(e);
      seen.className = tone;
      seen.replaceChildren(
        ...[
          make('b', null, e.name),
          kind && make('small', null, kind),
          rank && make('small.rank', null, rank),
          e.kind === 'enemy' && (alive ? make('div.bar.life') : make('small', null, 'Dead')),
        ].filter(Boolean),
      );
    }
    if (alive) fill(seen.lastChild, e.hp / e.max);
  }

  // Names in the world never show through the frames, windows and words that lie on top of them.
  const covers = [
    '#tracker',
    '#surroundings',
    '#unit',
    '#target',
    '#targetOf',
    '#party',
    '#boss',
    '#notice p',
    '.fanfare',
    '.window',
    '#chat',
    '#dock',
  ];
  function clearNames() {
    const boxes = covers
      .flatMap((sel) => [...document.querySelectorAll(sel)])
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width && r.height);
    for (const name of $('#tags').children) {
      if (name.className.startsWith('waymark')) continue;
      const r = name.getBoundingClientRect();
      const behind = boxes.some(
        (b) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top,
      );
      name.style.visibility = behind ? 'hidden' : '';
    }
  }
  return {
    update() {
      frames.update();
      bars.update();
      drawTracker();
      drawExperience();
      drawHovered();
      clearNames();
      news.update();
      around.update();
      loot.update();
      menu.update();
      if (!g.fighting) paint();
    },
    frame: frames.casts,
    openLoot: loot.open,
    // A key that belongs to something on the screen. Says whether it was one.
    act(id) {
      if (id === 'interact' && loot.showing) loot.takeAll();
      else if (id === 'self') frames.choose(p);
      else if (id.startsWith('friend')) {
        const friend = g.party[id.at(-1) - 1];
        if (friend) frames.choose(friend);
      } else if (id === 'focus') stepInto();
      else return bars.act(id) || around.act(id);
      return true;
    },
    events: { ...news.events, interrupted: frames.interrupted },
    stop() {
      life.abort();
      news.stop();
      loot.close();
    },
  };
}
// A few words for the tracker: what is being counted.
function short(q) {
  if (q.trophy) return q.trophy;
  if (q.kind === 'visit') return 'Speak with ' + q.receiver.name;
  if (q.kind === 'beacon') return 'Beacon relit';
  if (q.kind === 'herb') return 'Plants gathered';
  if (q.kind === 'goods') return q.goods === 'fish' ? 'Silverfin' : materials[q.goods].name;
  return q.task
    .replace(/^Defeat (\d+ )?/, '')
    .replace(/ (in|outside) .*$/, '')
    .replace(/^./, (x) => x.toUpperCase());
}
