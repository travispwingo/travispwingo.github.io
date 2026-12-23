import { dist } from './realm.js';

// The pointer shows what a click would do: a sword over an enemy, a bag over the fallen, a speech bubble over
// somebody with something to say. It turns grey while the place is out of reach.
const steel = ['#f6fbff', '#8ea2c4', '#3c4766'],
  gold = ['#fff3b8', '#e8a931', '#7c4310'],
  hide = ['#d99a5c', '#9a5a2c', '#4f2812'],
  leaf = ['#d8f59a', '#6bb23a', '#255a20'],
  cloth = ['#b9d6ff', '#4a78d6', '#1f2f78'],
  milk = ['#fffdf2', '#f0dfb4', '#b08d55'];
const ink = '#170c12';
// Each shape: its hot spot on a square of 64, then [colours or one colour, outline, path] from back to front.
const shapes = {
  glove: [6, 6, [
    [hide, 4, 'M27 40 L43 27 L58 45 Q60 57 49 60 Q39 61 32 53Z'],
    [steel, 4, 'M6 6 Q12 4 16 9 L29 22 Q33 17 38 20 Q43 17 46 22 Q51 21 52 27 L53 38 Q50 47 40 49 Q31 50 26 44 L14 33 Q11 28 16 26 Q20 25 25 30 L8 13 Q4 9 6 6Z'],
    [gold, 3, 'M28 45 L46 31 L51 37 L33 52Z'],
  ]],
  sword: [6, 6, [
    [hide, 4, 'M41 47 L47 41 L58 52 L52 58Z'],
    [steel, 4, 'M6 6 L17 9 L46 38 L38 46 L9 17Z'],
    ['#ffffff', 0, 'M9 9 L15 11 L41 38 L39 40Z'],
    [gold, 4, 'M31 50 Q29 46 33 44 L44 33 Q46 29 50 31 L52 34 L34 52Z'],
    [gold, 3, 'M51 57 a5 5 0 1 0 7 -7 a5 5 0 1 0 -7 7Z'],
  ]],
  bag: [20, 12, [
    [hide, 4, 'M22 22 Q8 36 9 48 Q11 60 33 60 Q55 60 57 48 Q57 35 43 22Z'],
    [hide, 4, 'M19 8 Q25 13 32 8 Q40 13 46 8 L43 23 L22 23Z'],
    [gold, 3, 'M19 20 Q32 26 46 20 L46 26 Q32 31 19 26Z'],
    [gold, 3, 'M25 42 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0Z'],
  ]],
  talk: [12, 54, [
    [milk, 4, 'M32 6 Q59 6 59 26 Q59 45 33 45 Q29 45 26 44 Q20 54 9 56 Q15 49 14 40 Q5 35 5 26 Q6 6 32 6Z'],
    [ink, 0, 'M18 26 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0Z M29 26 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0Z M40 26 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0Z'],
  ]],
  work: [32, 60, [
    [gold, 5, 'M24 4 L40 4 L36 39 L28 39Z'],
    [gold, 5, 'M25 52 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0Z'],
  ]],
  reward: [30, 60, [
    [gold, 5, 'M12 20 Q13 3 32 4 Q52 5 52 21 Q52 31 41 35 L38 41 L26 41 Q25 30 35 27 Q40 24 38 19 Q35 14 30 15 Q25 16 25 23Z'],
    [gold, 5, 'M25 54 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0Z'],
  ]],
  coins: [12, 12, [
    [gold, 4, 'M8 46 a17 9 0 1 0 34 0 a17 9 0 1 0 -34 0Z'],
    [gold, 4, 'M10 36 a17 9 0 1 0 34 0 a17 9 0 1 0 -34 0Z'],
    [gold, 4, 'M8 26 a17 9 0 1 0 34 0 a17 9 0 1 0 -34 0Z'],
    [gold, 4, 'M32 22 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0Z'],
  ]],
  use: [32, 32, [
    [gold, 4, 'M27 4 L37 4 L39 12 L46 15 L53 11 L59 19 L54 26 L55 32 L61 37 L57 47 L49 46 L44 51 L44 59 L34 61 L30 54 L23 53 L16 58 L8 51 L12 44 L9 37 L2 34 L4 24 L12 23 L16 17 L14 9 L22 6Z'],
    [ink, 0, 'M22 33 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0Z'],
  ]],
  pick: [10, 22, [
    [hide, 4, 'M27 22 L34 16 L58 53 L51 59Z'],
    [steel, 4, 'M4 26 Q14 8 34 6 Q49 5 60 17 Q46 14 38 18 L32 25 L24 26 Q14 22 4 26Z'],
  ]],
  leaf: [10, 10, [
    [leaf, 4, 'M8 8 Q41 3 53 24 Q60 42 46 50 Q29 58 17 42 Q9 30 8 8Z'],
    ['#f1ffd0', 0, 'M12 12 Q31 23 43 44 L40 47 Q29 27 12 12Z'],
    [hide, 3, 'M42 44 L47 41 L60 57 L55 60Z'],
  ]],
  hook: [32, 50, [
    [steel, 4, 'M28 4 L36 4 L36 38 Q37 48 27 49 Q17 49 16 38 L10 42 L15 26 L25 38 L22 38 Q23 43 26 43 Q29 42 28 37Z'],
    ['#e5432f', 3, 'M23 14 Q32 6 41 14 L41 22 L23 22Z'],
    [milk, 3, 'M23 22 L41 22 Q41 32 32 33 Q23 32 23 22Z'],
  ]],
  wing: [8, 20, [
    [cloth, 4, 'M5 18 Q24 3 60 8 Q56 16 48 18 Q55 20 58 19 Q53 29 42 30 Q48 33 51 32 Q42 44 28 41 Q31 45 34 46 Q19 53 10 40 Q4 30 5 18Z'],
    ['#ffffff', 0, 'M9 21 Q26 10 49 12 Q28 15 14 27Z'],
  ]],
};
const drawn = new Map();
function cursor(name, dim) {
  const key = name + dim;
  if (drawn.has(key)) return drawn.get(key);
  const [x, y, layers] = shapes[name];
  let defs = '',
    body = '';
  layers.forEach(([paint, line, path], i) => {
    let fill = paint;
    if (Array.isArray(paint)) {
      const stops = paint.map((c, k) => '<stop offset="' + k / 2 + '" stop-color="' + c + '"/>').join('');
      defs += '<linearGradient id="g' + i + '" x2=".75" y2="1">' + stops + '</linearGradient>';
      fill = 'url(#g' + i + ')';
    }
    const edge = line ? '" stroke="' + ink + '" stroke-width="' + line + '" stroke-linejoin="round' : '';
    body += '<path fill="' + fill + edge + '" paint-order="stroke" d="' + path + '"/>';
  });
  const grey = dim ? '<filter id="f"><feColorMatrix type="saturate" values=".12"/></filter>' : '';
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="-2 -2 68 68"><defs>' +
    defs + grey + '</defs><g' + (dim ? ' filter="url(#f)" opacity=".72"' : '') + '>' + body + '</g></svg>'; // prettier-ignore
  const css =
    'url("data:image/svg+xml,' + encodeURIComponent(svg) + '") ' + Math.round(x / 2 + 1) + ' ' + Math.round(y / 2 + 1) + ', auto';
  drawn.set(key, css);
  return css;
}
const trades = { 'Flight trainer': 'wing', Quartermaster: 'coins', Innkeeper: 'coins', Blacksmith: 'coins' };
const things = { herb: 'leaf', ore: 'pick', lake: 'hook', wild: 'use', chest: 'use', portal: 'use', shrine: 'use', beacon: 'use' }; // prettier-ignore

// The shape for whatever the pointer rests on, or for nothing.
export function pointerFor(game, e) {
  if (!e) return cursor('glove', false);
  const far = dist(game.p, e) > (e.kind === 'enemy' && game.live(e) ? game.range + game.girth(e) : game.reach(e));
  if (e.kind === 'enemy') return cursor(game.live(e) ? 'sword' : 'bag', far);
  if (e.kind === 'npc') {
    const mark = game.questMark(e);
    return cursor(mark === '!' ? 'work' : mark === '?' ? 'reward' : (trades[e.role] ?? 'talk'), far);
  }
  return cursor(things[e.kind] ?? 'talk', far);
}
