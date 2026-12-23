export const $ = (s) => document.querySelector(s);
export const icon = (n) =>
  '<i class="icon" style="--ix:' +
  ((n % 4) * 100) / 3 +
  '%;--iy:' +
  (Math.floor(n / 4) * 100) / 3 +
  '%"></i>';
export const face = (n) =>
  '<i class="portrait" style="--face:' +
  [8.05, 35.6, 63.8, 93.8][n] +
  '%;--top:' +
  [0, 0, 0, 18][n] +
  '%"></i>';
// Build an element: make('button.metal.small', { onclick }, 'Text', child, …). Strings become text, never markup.
export function make(spec, props, ...children) {
  const [tag, ...names] = spec.split('.'),
    el = document.createElement(tag || 'div');
  if (names.length) el.className = names.join(' ');
  for (const [key, value] of Object.entries(props || {}))
    if (key === 'html') el.innerHTML = value;
    else if (key.includes('-')) el.setAttribute(key, value);
    else el[key] = value;
  el.append(...children.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return el;
}
// Remember which button inside `root` has the focus, and give it back once everything has been drawn again: to
// the one with the same `data-at`, or without such a name to the one in the same place.
const reach = 'button, input, select, a, [tabindex="0"]';
export function grip(root) {
  const el = document.activeElement,
    n = [...root.querySelectorAll(reach)].indexOf(el),
    at = n >= 0 && el.dataset.at;
  return (fresh) => {
    const all = [...fresh.querySelectorAll(reach)];
    if (n >= 0) (at ? all.find((b) => b.dataset.at === at) ?? all[0] : all[n])?.focus({ preventScroll: true });
  };
}
// Lines of news, newest last: gold for what happened, red for what cannot be done now. The same words twice
// only stay longer, and a new refusal takes the place of the one before it.
export function message(text, kind = '') {
  if (!text) return;
  const notice = $('#notice'),
    panel = $('#panel'),
    play = $('#play');
  // A paused window covers the page, so its news has to appear inside it.
  const home = panel.open ? panel : play.hidden ? document.body : $('#news');
  if (notice.parentElement !== home) home.append(notice);
  let line = [...notice.children].find((x) => (kind && x.className === kind) || x.textContent === text);
  if (line) line.getAnimations().forEach((a) => a.cancel());
  else notice.append((line = make('p' + (kind && '.' + kind))));
  line.textContent = text;
  while (notice.childElementCount > 3) notice.firstChild.remove();
  line.animate([{ opacity: 1 }, { opacity: 1, offset: 0.86 }, { opacity: 0 }], 3400).onfinish = () =>
    line.remove();
}
export function closePanel() {
  $('#panel').close();
}
$('#close').onclick = closePanel;
$('#panel').addEventListener('close', () => {
  const notice = $('#notice');
  if ($('#panel').open) return;
  if ($('#panel').contains(notice)) notice.replaceChildren();
  // Buttons that stay behind would hold on to the whole world they belong to.
  $('#content').replaceChildren();
});
// The one window that stops the world: the game menu, settings and save files. Everything else is on the desk.
// `kind` picks a layout in the stylesheet.
export function openPanel(title, kind = '') {
  const panel = $('#panel');
  panel.dataset.kind = kind;
  $('#panel h2').textContent = title;
  const content = $('#content');
  content.replaceChildren();
  if (!panel.open) panel.showModal();
  content.scrollTop = 0;
  return content;
}
export function action(text, fn, style = 'metal', parent = $('#content')) {
  const b = make('button', { className: style, onclick: fn }, text);
  parent.append(b);
  return b;
}
// The classic warning colours for an enemy's level, by how far it is above the hero.
export const threat = (gap) =>
  gap >= 5 ? 'deadly' : gap >= 3 ? 'hard' : gap >= -2 ? 'even' : gap >= -6 ? 'easy' : 'trivial';
// Seconds as the shortest useful label.
export const clock = (s) => (s >= 90 ? Math.round(s / 60) + 'm' : Math.max(0, Math.ceil(s)) + 's');
