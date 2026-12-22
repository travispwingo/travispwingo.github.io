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
let timer;
export function message(text) {
  const notice = $('#notice'),
    panel = $('#panel');
  // An open window covers the page, so its notices have to live inside it.
  const home = panel.open ? panel : document.body;
  if (notice.parentElement !== home) home.append(notice);
  clearTimeout(timer);
  notice.textContent = text;
  timer = setTimeout(() => (notice.textContent = ''), 3200);
}
export function closePanel() {
  $('#panel').close();
}
$('#close').onclick = closePanel;
$('#panel').addEventListener('close', () => {
  if (!$('#panel').open) document.body.append($('#notice'));
});
// `kind` picks a layout in the stylesheet: wide windows, parchment and so on.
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
