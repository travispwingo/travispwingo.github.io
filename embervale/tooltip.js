// Tooltips for mouse, keyboard and touch. Any element can carry one: tip(element, () => node).
// What the cards say is written in cards.js.
import { $, make } from './ui.js';

const notes = new WeakMap();
let box, owner, press, pinned;
export function tip(el, content) {
  notes.set(el, content);
  return el;
}
export function hideTip() {
  clearTimeout(press);
  owner = pinned = null;
  box?.remove();
}
function show(el, stay = false) {
  const content = notes.get(el)?.();
  if (!content) return hideTip();
  owner = el;
  pinned = stay ? el : null;
  box ??= make('div.tip', { role: 'tooltip' });
  box.replaceChildren(content);
  // The game menu lives in the browser's top layer, so its tooltips must be inside it.
  ($('#panel').open ? $('#panel') : document.body).append(box);
  const r = el.getBoundingClientRect(),
    { offsetWidth: w, offsetHeight: h } = box;
  let x = r.right + 10,
    y = r.top - 6;
  if (x + w > innerWidth - 8) x = r.left - w - 10;
  if (x < 8 || r.top > innerHeight - 130) {
    x = r.left + r.width / 2 - w / 2;
    y = r.top - h - 10;
    if (y < 8) y = r.bottom + 10;
  }
  box.style.left = Math.max(8, Math.min(innerWidth - w - 8, x)) + 'px';
  box.style.top = Math.max(8, Math.min(innerHeight - h - 8, y)) + 'px';
}
function carrier(node) {
  while (node && !notes.has(node)) node = node.parentElement;
  return node;
}
// A page can change beneath a resting pointer. Only a hand that really moved is asking to read something.
let still = '',
  at = null;
const spot = (e) => e.clientX + ',' + e.clientY;
document.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType !== 'mouse' || spot(e) === still) return;
    still = spot(e);
    at = e;
    const el = e.buttons ? null : carrier(e.target);
    if (el === owner) return;
    if (el) show(el);
    else if (owner && !pinned) hideTip();
  },
  true,
);
document.addEventListener('pointerover', (e) => {
  if (owner && !pinned && e.pointerType === 'mouse' && carrier(e.target) !== owner) hideTip();
});
document.addEventListener('focusin', (e) => {
  const el = carrier(e.target);
  if (el && e.target.matches(':focus-visible')) show(el);
  else if (owner && !owner.contains(e.target)) hideTip();
});
// A window was drawn again while something in it was being read: go on with whatever took its place.
export function retip() {
  if (!owner || owner.isConnected) return;
  const el = at && carrier(document.elementFromPoint(at.clientX, at.clientY));
  if (el) show(el);
  else hideTip();
}
// A link in the chat keeps its card open until the next click, on touch as well as with a mouse.
export function pinTip(el) {
  if (pinned === el) hideTip();
  else show(el, true);
}
// Touch: hold for a moment to read, and lifting the finger afterwards does not press the button.
document.addEventListener(
  'pointerdown',
  (e) => {
    const el = carrier(e.target);
    if (!pinned || el !== pinned) hideTip();
    still = spot(e);
    if (e.pointerType === 'mouse') return;
    if (el) press = setTimeout(() => (press = show(el)), 420);
  },
  true,
);
for (const type of ['pointerup', 'pointercancel'])
  document.addEventListener(type, () => clearTimeout(press), true);
document.addEventListener(
  'click',
  (e) => {
    if (e.target.closest?.('.link')) return;
    if (e.pointerType === 'mouse' || !owner?.contains(e.target) || !e.detail) return hideTip();
    e.preventDefault();
    e.stopPropagation();
  },
  true,
);
document.addEventListener('contextmenu', (e) => {
  if (carrier(e.target)) e.preventDefault();
});
$('#panel').addEventListener('close', hideTip);
