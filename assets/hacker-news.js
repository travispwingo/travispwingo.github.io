const controls = document.querySelector('.hn-controls');
const search = controls.querySelector('input');
const buttons = controls.querySelectorAll('button');
const count = document.querySelector('#hn-count');
const more = document.querySelector('#hn-more');
const items = Array.from(document.querySelectorAll('#hn-activity article'), element => ({
  element,
  kind: element.dataset.kind,
  text: [...element.querySelectorAll('.hn-title, .hn-text')].map(node => node.textContent).join(' ').toLowerCase()
}));

const pageSize = 20;
let kind = 'all';
let limit = pageSize;

function update() {
  const query = search.value.trim().toLowerCase();
  let matches = 0;
  for (const item of items) {
    const match = (kind === 'all' || item.kind === kind) && item.text.includes(query);
    item.element.hidden = !match || matches >= limit;
    if (match) matches++;
  }
  count.textContent = matches ? `Showing ${Math.min(matches, limit)} of ${matches}` : 'No matching activity.';
  more.hidden = matches <= limit;
}

buttons.forEach(button => button.addEventListener('click', () => {
  kind = button.dataset.kind;
  buttons.forEach(option => option.setAttribute('aria-pressed', option === button));
  limit = pageSize;
  update();
}));
search.addEventListener('input', () => {
  limit = pageSize;
  update();
});
more.addEventListener('click', () => {
  const previous = limit;
  limit += pageSize;
  update();
  document.querySelectorAll('#hn-activity article:not([hidden])')[previous]?.querySelector('a').focus();
});

// A saved link may point beyond the first 20 entries.
function revealLinkedItem() {
  const index = items.findIndex(item => '#' + item.element.id === location.hash);
  if (index < 0) return;
  search.value = '';
  kind = 'all';
  buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.kind === kind));
  limit = Math.ceil((index + 1) / pageSize) * pageSize;
  update();
  items[index].element.scrollIntoView();
}
controls.hidden = false;
update();
window.addEventListener('hashchange', revealLinkedItem);
revealLinkedItem();
