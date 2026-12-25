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
import { pin, tale } from './guidebook.js';
import { LAST } from './tables/climb.js';
import { aim, ripe, tally } from './goals.js';
import { farther } from './roadbook.js';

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
  const tracker = $('#tracker'),
    ways = new Map(); // quest -> { el, metres, at, x, z }: how far it is, measured from where the hero was then
  let tracked = '',
    measured = 0;
  // The way to a goal is looked for along the roads, so there is one search at a time, and none for whoever stands still.
  function drawWays() {
    if (g.time - measured < 0.5 && g.time >= measured) return;
    const stale = [...ways].filter(([q, way]) => q === g.followed || !way.at || Math.hypot(p.x - way.x, p.z - way.z) > 25);
    const [next] = stale.sort(([a, v], [b, w]) => (b === g.followed) - (a === g.followed) || v.at - w.at);
    if (!next) return;
    const [q, way] = next;
    measured = g.time;
    Object.assign(way, { at: g.time, x: p.x, z: p.z });
    const goal = g.flight ? null : g.whereto(q),
      metres = goal ? g.distanceTo(goal, q === g.followed ? 'lead' : 'track') : 0,
      words = metres > 40 ? ' · ' + farther(Math.ceil(metres / 10) * 10) : '';
    if (way.el.textContent !== words) way.el.textContent = words;
  }
  function drawTracker() {
    // The one he follows comes first, then those of the land he is in.
    const rank = (q) => (q === g.followed ? 0 : q.zone === g.zone.id || q.land === g.zone.id ? 1 : 2),
      list = p.corpse ? [] : g.journal.filter((q) => g.tracked(q)).sort((a, b) => rank(a) - rank(b));
    const numbers = g.journal.map((q) => q.id).join('.');
    const counts = list.map((q) => q.id + ':' + g.progress(q)).join(),
      state = p.corpse ? 'corpse' : counts && [counts, p.follow.quest, numbers].join(' ');
    // With nothing to do, a quiet line points at the closest person with work, or at a land that has some.
    const call = state || g.flight ? null : g.calling;
    const now = state || 'idle' + (call?.words || '');
    if (now === tracked) return;
    tracked = now;
    const back = grip(tracker);
    tracker.replaceChildren();
    ways.clear();
    if (call)
      tracker.append(
        make('button.hint', { onclick: () => g.route(call.to, call.to.kind === 'npc') }, make('i', null, '!'),
          call.words),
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
      const ready = ripe(g, q),
        count = tally(g, q),
        far = make('span');
      ways.set(q, { el: far, at: 0 });
      const words = make(
        'button.name',
        { 'data-at': 'name:' + q.id, onclick: () => g.route(...g.path(q)) },
        // One step of a longer tale says which.
        tale(q),
        make('b', null, q.name),
        make('small', null, ready || !count ? aim(g, q) : count + ' ' + short(q), far),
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
      full = p.level >= LAST;
    fill(xp, full ? 1 : p.xp / need);
    xp.style.setProperty('--rest', (full ? 0 : clamp(((p.xp + p.rested) / need) * 100, 0, 100)) + '%');
  }
  tip(xp, () =>
    p.level >= LAST
      ? textTip('Level ' + LAST, 'There is nothing left to prove. There is plenty left to do.')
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
      drawWays();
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
  if (q.short) return q.short;
  if (q.trophy) return q.trophy;
  if (q.kind === 'beacon') return 'Beacon relit';
  if (q.kind === 'herb') return 'Plants gathered';
  if (q.kind === 'goods') return q.goods === 'fish' ? 'Silverfin' : materials[q.goods].name;
  return q.task
    .replace(/^Defeat (\d+ )?/, '')
    .replace(/ (in|outside) .*$/, '')
    .replace(/^./, (x) => x.toUpperCase());
}
