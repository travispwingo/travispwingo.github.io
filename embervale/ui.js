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
let timer;
export function message(text) {
  clearTimeout(timer);
  $('#notice').textContent = text;
  timer = setTimeout(() => ($('#notice').textContent = ''), 3200);
}
export function closePanel() {
  $('#panel').close();
}
$('#close').onclick = closePanel;
export function openPanel(title) {
  const panel = $('#panel');
  $('#panel h2').textContent = title;
  const content = $('#content');
  content.replaceChildren();
  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
  return content;
}
export function action(text, fn, style = 'metal', parent = $('#content')) {
  const b = document.createElement('button');
  b.className = style;
  b.textContent = text;
  b.onclick = fn;
  parent.append(b);
  return b;
}
