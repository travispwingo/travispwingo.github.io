// Windows that lie over a living world, docked as on a desk: people, spells and quests on the left, bags on
// the right, the map in the middle. A small screen has room for one, and there the world waits.
import { $, make } from './ui.js';
import { hideTip, retip } from './tooltip.js';
import { options, onOption } from './settings.js';

const panel = $('#panel'),
  desk = $('#desk'),
  thumbs = matchMedia('(pointer: coarse), (max-width: 840px)');
export const narrow = matchMedia('(max-width: 840px), (max-height: 540px)');
const gap = 10,
  edge = 12;
// Oldest first. Each has a name, its element, its content and the side it lies on.
let open = [],
  held = false,
  byKey = false,
  hush = () => {};
// The sounds of paper and buckles belong to the world, which tells the desk how to make them.
export const deskSound = (fn) => (hush = fn);

export const windowNamed = (name) => open.find((w) => w.name === name);
export function closeWindow(name, { silent = false } = {}) {
  const w = windowNamed(name);
  if (!w) return false;
  open = open.filter((x) => x !== w);
  const inside = w.el.contains(document.activeElement);
  w.el.remove();
  w.closed?.();
  if (inside) document.activeElement?.blur();
  hideTip();
  if (!silent) hush(w.side === 'right' ? 'unbag' : 'page');
  arrange();
  return true;
}
// Escape puts away the window that was opened last.
export const closeLast = () => open.length > 0 && closeWindow(open.at(-1).name);
export function clearDesk() {
  for (const w of [...open]) closeWindow(w.name, { silent: true });
}
// Open a window, or clear the one that is already open for new contents. `watch` returns a word that changes
// when the window should be drawn again, `live` is called all the time for what moves, and `near` ties the
// window to somebody the hero is standing beside.
export function openWindow(
  name,
  { title = name, kind = '', side = 'left', watch, near, draw, live, closed } = {},
) {
  let w = windowNamed(name);
  const fresh = !w;
  if (fresh) {
    const content = make('div.content'),
      heading = make('h2', null, title);
    const el = make(
      'section.window',
      { tabIndex: -1 },
      heading,
      make('button.shut', { onclick: () => closeWindow(name), 'aria-label': 'Close' }, '×'),
      content,
    );
    el.setAttribute('role', 'dialog');
    w = { name, el, content, heading };
    if (narrow.matches) for (const other of [...open]) closeWindow(other.name, { silent: true });
    open.push(w);
    desk.append(el);
    hush(side === 'right' ? 'bag' : 'page');
  } else {
    w.closed?.();
    w.content.replaceChildren();
  }
  Object.assign(w, { side, watch, near, draw, live, closed, seen: watch?.() });
  w.content.onscroll = () => hint(w);
  w.el.dataset.name = name;
  w.el.dataset.kind = kind;
  w.el.dataset.side = side;
  w.el.setAttribute('aria-label', title);
  w.heading.textContent = title;
  // A talk, or a window the world waits for, takes the keyboard at once. Beside any other window the keys stay with
  // the hero, so that Tab still finds the next enemy, and F6 steps into it.
  if (fresh && byKey && (near || narrow.matches) && !document.activeElement?.matches('input'))
    w.el.focus({ preventScroll: true });
  return w;
}
// Mark a window whose page goes on below its lower edge.
function hint({ el, content }) {
  el.toggleAttribute('data-more', content.scrollHeight - content.clientHeight - content.scrollTop > 8);
}
// Find a place for every window. When there is not enough room, the oldest gives way.
export function arrange() {
  const size = options.size / 100,
    room = innerWidth / size - 2 * edge;
  desk.dataset.count = open.length;
  if (!narrow.matches) {
    const docked = () => open.filter((w) => w.side !== 'middle');
    const width = () => docked().reduce((n, w) => n + w.el.offsetWidth + gap, -gap);
    while (docked().length > 1 && width() > room) {
      const [oldest] = docked();
      open = open.filter((w) => w !== oldest);
      oldest.el.remove();
      oldest.closed?.();
    }
  }
  // The portraits of the party stay in view as long as the windows find room beside them.
  const party = $('#party'),
    beside = party.offsetLeft + party.offsetWidth + gap,
    taken = open.reduce((n, w) => n + (w.side === 'middle' ? 0 : w.el.offsetWidth + gap), 0);
  let left = party.childElementCount && beside + taken <= room + edge ? beside : edge,
    right = edge;
  open.forEach((w, i) => {
    w.el.style.zIndex = i + 1;
    if (w.side === 'left') {
      w.el.style.left = left + 'px';
      left += w.el.offsetWidth + gap;
    } else if (w.side === 'right') {
      w.el.style.right = right + 'px';
      right += w.el.offsetWidth + gap;
    }
  });
  // News of finds and the like step aside for an open bag, and what is told in the middle of the screen moves to
  // the middle of what the windows leave free. With no room left, praise waits (news.js asks `crowded`).
  const small = narrow.matches,
    free = room + 2 * edge - left - right,
    map = open.some((w) => w.side === 'middle');
  open.forEach(hint);
  crowded = map || (!small && free < 250);
  desk.toggleAttribute('data-crowded', crowded);
  const { style } = $('#play');
  style.setProperty('--taken', (small ? 0 : right - edge) + 'px');
  const apart = open.length && !small && !map && free > 230;
  style.setProperty('--middle', apart ? left + free / 2 + 'px' : '50%');
  style.setProperty('--free', apart ? free - 16 + 'px' : '100vw');
}
export let crowded = false;
// Draw a window again without losing the place on the page or the button in hand.
export function redraw(w) {
  const top = w.content.scrollTop,
    all = 'button, input, select, a, [tabindex="0"]',
    at = [...w.content.querySelectorAll(all)].indexOf(document.activeElement);
  w.draw();
  w.content.scrollTop = top;
  if (at >= 0) w.content.querySelectorAll(all)[at]?.focus({ preventScroll: true });
  hint(w);
  retip();
}
// Called some ten times a second while the world runs.
export function updateDesk(away) {
  if (held) return;
  for (const w of [...open]) {
    if (w.near && away(w.near)) {
      closeWindow(w.name);
      continue;
    }
    w.live?.();
    const now = w.watch?.();
    if (now === w.seen) continue;
    w.seen = now;
    redraw(w);
  }
}
// Go round the open windows and the frames on the screen with one key.
export function stepInto() {
  const stops = [
    ...open.map((w) => w.el).reverse(),
    ...document.querySelectorAll('#play [data-stop]'),
  ].filter((el) => el.offsetParent && (el.matches('.window') || el.querySelector('button')));
  const at = stops.findIndex((el) => el.contains(document.activeElement)),
    next = stops[at + 1];
  if (!next) document.activeElement?.blur();
  else if (next.matches('.window')) next.focus({ preventScroll: true });
  else next.querySelector('button').focus();
}

// ——— Who gets a key press ———
const pageKeys = ['Tab', 'Enter', ' ', 'Home', 'End', 'PageUp', 'PageDown'];
Object.defineProperties(panel, {
  // The world stands still for the game menu, and on a small screen for every window.
  pauses: { get: () => panel.open || (narrow.matches && open.length > 0) },
  // Does a window, a button or a line of text want this key? The world must leave it alone then.
  takes: {
    value(e) {
      if (panel.open) return true;
      const el = e.target;
      if (!(el instanceof Element) || el === document.body) return false;
      if (el.matches('input, textarea, select')) return e.key !== 'Escape';
      if (!el.closest('.window, #play')) return false;
      if (pageKeys.includes(e.key) || e.key.startsWith('Arrow')) return true;
      if (e.key !== 'Escape' && e.key !== 'F6' && e.key !== 'Shift') el.blur();
      return false;
    },
  },
});
addEventListener('keydown', () => (byKey = true), true);
addEventListener('pointerdown', () => (byKey = false), true);
// The mouse presses buttons without leaving the keyboard's focus behind, so Space goes on jumping.
$('#play').addEventListener('mousedown', (e) => {
  if (e.target.closest('input, textarea, select')) return;
  e.preventDefault();
  if (document.activeElement !== document.body) document.activeElement?.blur();
});
desk.addEventListener('pointerdown', () => (held = true), true);
for (const type of ['pointerup', 'pointercancel'])
  addEventListener(type, () => setTimeout(() => (held = false)), true);
// The screen for thumbs (touch.css) is drawn for a page of 380 by 800, or of 800 by 380. On a smaller one
// everything shrinks a little, or it would lie on top of each other.
function measure() {
  const size = options.size / 100,
    [short, long] = [innerWidth, innerHeight].sort((a, b) => a - b),
    most = thumbs.matches ? Math.min(short / 380, long / 800) : size;
  document.documentElement.style.setProperty('--size', size);
  $('#play').style.setProperty('--fit', Math.max(0.6, Math.min(1, most / size)).toFixed(3));
  arrange();
}
addEventListener('resize', measure);
narrow.addEventListener('change', measure);
onOption((key) => key === 'size' && measure());
measure();
