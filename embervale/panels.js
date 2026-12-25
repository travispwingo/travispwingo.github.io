// All windows of a hero, and the keys that open them. What is written in them has files of its own:
// mirror.js, satchel.js, learning.js, errands.js, folk.js for conversations, and options.js for the menu.
import { dist, gear } from './realm.js';
import { $, make, action, openPanel, closePanel, message } from './ui.js';
import { actionOf } from './settings.js';
import { tile } from './icons.js';
import { itemTip } from './cards.js';
import { tip, pinTip } from './tooltip.js';
import {
  narrow,
  openWindow,
  closeWindow,
  closeLast,
  clearDesk,
  windowNamed,
  redraw,
  updateDesk,
  arrange,
  deskSound,
} from './desk.js';
import { mirror } from './mirror.js';
import { satchel } from './satchel.js';
import { spellBook, talentTrees } from './learning.js';
import { errands } from './errands.js';
import { optionPages } from './options.js';
import { conversations } from './folk.js';

// Which windows a ghost may open.
const ghostly = ['World map', 'Quests', 'Spells', 'Character'];
export function menus(g, api, { map, studio }) {
  const { p } = g,
    ladder = [];
  let mention = () => {};
  deskSound((name) => g.sound(name));

  // ——— What the pages are built from ———
  const small = (text, fn, off = false) => make('button.metal.small', { onclick: fn, disabled: off }, text);
  const kit = {
    studio,
    small,
    button: (text, fn, primary = false, parent) => action(text, fn, primary ? 'primary' : 'metal', parent),
    show: (title, ...args) => show(title, ...args),
    close: closeWindow,
    // Draw a window again after something in it was pressed.
    again: (name) => () => {
      const w = windowNamed(name);
      if (!w) return;
      redraw(w);
      w.seen = w.watch?.();
    },
    go(e, interact = false) {
      if (narrow.matches) clearDesk();
      else for (const name of ['World map', 'npc']) closeWindow(name);
      if (e) g.route(e, interact);
      else g.say('Nothing like that is nearby. Try again soon.');
    },
    tabs(names, now, pick, style = '') {
      const bar = make('div.tabs' + (style && '.' + style), { role: 'tablist' });
      for (const name of names) {
        const turn = () => {
          if (name !== now) g.sound('page');
          pick(name);
        };
        const b = make('button', { role: 'tab', onclick: turn }, name);
        b.setAttribute('aria-selected', name === now);
        bar.append(b);
      }
      return bar;
    },
    row(parent, url, title, detail, ...rest) {
      const el = make('div.row', url ? { html: tile(url) } : null);
      el.append(make('span', null, title, make('small', null, detail)), ...rest.filter(Boolean));
      parent.append(el);
      return el;
    },
    // A square in the bag, on the paper doll or in a shop.
    slotOf(url, quality, name, count, fn, note) {
      const b = make('button.slot.q' + quality, { html: tile(url), onclick: fn });
      b.setAttribute('aria-label', name);
      if (count) b.append(make('em', null, String(count)));
      if (note) tip(b, note);
      return b;
    },
    meter(value, max) {
      const m = make('span.meter', null, value + ' / ' + max);
      m.style.setProperty('--fill', (value / max) * 100 + '%');
      return m;
    },
    mention: (item) => mention(item),
    // An open shop turns the bag into its counter.
    selling: () => !!windowNamed('npc')?.shop,
    sell(item) {
      const i = p.bag.indexOf(item);
      if (i < 0) return;
      talkers.sold(item);
      g.sell(i);
    },
    sheet: (...args) => talkers.sheet(...args),
  };

  // ——— The windows ———
  const views = {
    Character: { kind: 'hero', ...mirror(g, kit) },
    Bag: { kind: 'bag', side: 'right', ...satchel(g, kit) },
    Spells: { kind: 'spells', ...spellBook(g, kit) },
    Talents: { kind: 'talents', ...talentTrees(g, kit) },
    ...errands(g, kit, { map, studio }),
  };
  Object.assign(views['World map'], { kind: 'map', side: 'middle' });
  Object.assign(views.Quests, { kind: 'quests' });
  const pages = optionPages(g, api, kit),
    layouts = { Settings: 'medium', Keys: 'wide', Controls: 'wide' };
  const talkers = conversations(g, { studio, map, kit });

  function show(title, ...args) {
    if (title in pages) {
      pages.stop();
      const el = openPanel(title, layouts[title] || '');
      pages[title](el, ...args);
      return;
    }
    if (p.corpse && !ghostly.includes(title)) return message('Recover your body first.', 'refusal');
    const view = views[title];
    const w = openWindow(title, {
      ...view,
      title: view.title?.() ?? title,
      draw: () => {
        w.content.replaceChildren();
        view.draw(w.content);
      },
    });
    view.draw(w.content, ...args);
    w.seen = view.watch?.();
    w.content.scrollTop = 0;
    arrange();
  }
  // Window keys toggle: the same key closes what it opened.
  function key(title) {
    if (!closeWindow(title)) show(title);
  }
  function escape() {
    if (ladder.some((fn) => fn()) || closeLast()) return;
    if (g.casting && !p.corpse) g.interruptCast();
    else if (g.focus || g.fishing) g.clear();
    else show('Game menu');
  }
  // The key that opened the help closes it as well.
  const panel = $('#panel');
  panel.onkeydown = (e) => {
    if (actionOf(e) !== 'Controls' || panel.querySelector('h2').textContent !== 'Controls') return;
    // The press ends here. Further out it would open the page again.
    e.stopPropagation();
    closePanel();
  };
  // At a shrine the dead may strike a bargain.
  g.events.spirit = talkers.spirit;
  // And whatever a story has to say where nobody stands to say it.
  g.events.tale = talkers.found;
  return {
    map,
    show,
    key,
    talk: talkers.talk,
    portal: talkers.portal,
    // A key was pressed that may open or close something. Says whether it did.
    act(id) {
      if (id === 'menu') escape();
      else if (id === 'Controls') show(id);
      else if (id in views) {
        if (id !== 'Pets' || p.job === 1) key(id);
      } else return false;
      return true;
    },
    onEscape: (fn) => ladder.push(fn),
    // The name of a thing, in its colour, for the chat: a click opens its card, with Shift it is spoken of.
    link(item) {
      const it = gear(item),
        b = make('button.link.q' + it.quality, { type: 'button' }, '[' + it.name + ']');
      b.onclick = (e) => (e.shiftKey ? mention(item) : pinTip(b));
      return tip(b, () => itemTip(item, p));
    },
    onMention: (fn) => (mention = fn),
    update: () => updateDesk((near) => (p.corpse && near.kind !== 'shrine') || g.flight || dist(near, p) > 9),
    stop() {
      pages.stop();
      clearDesk();
      if (panel.open) closePanel();
    },
  };
}
