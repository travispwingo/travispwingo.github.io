// Where something is written on the screen or can be pressed: the frames, the lists, the chat, the news. The sign that
// leads the way and the names over the heads keep clear of all of it, so that nobody reads two things in one place.
import { $ } from './ui.js';

// What stays where it is, and what comes and goes in the middle.
const fixed = [
    ...['#unit', '#surroundings', '#surroundings .stud', '#tracker', '#target', '#targetOf', '#party', '#boss'],
    ...['#chat', '#dock', '#actions button', '#stick', '#jump', '#more', '#interact', '#guidance', '#petbar', '#casting'],
    ...['#auras .aura', '#loot', '#desk .window', '.toast'],
  ].join(),
  passing = '#notice p',
  CREST = 50; // the sun that stands on top of praise
const here = { fixed: [], passing: [], sign: null };
let looked = -1e4,
  told = 0;

const boxes = (sel) =>
  [...document.querySelectorAll(sel)]
    .filter((box) => box.checkVisibility({ visibilityProperty: true }))
    .map((box) => box.getBoundingClientRect())
    .filter((r) => r.width && r.height);

// Looked up a few times a second, and at once when there is news.
export function margins() {
  const now = performance.now(),
    count = $('#notice').childElementCount + 9 * $('#banner').childElementCount + 99 * $('#toasts').childElementCount;
  if (now - looked < 400 && count === told) return here;
  looked = now;
  told = count;
  const praise = boxes('.fanfare').map((r) => new DOMRect(r.x, r.y - CREST, r.width, r.height + CREST));
  here.fixed = [...boxes(fixed), ...praise];
  here.passing = boxes(passing);
  return here;
}
