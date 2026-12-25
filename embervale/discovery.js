// What a hero has seen of the world. The map is cut into squares of eighteen metres, one bit for each, and
// the save file keeps them as hexadecimal digits. Two more digits may follow, for the places with a story he
// has come upon. This file knows nothing of the page, so the rules can be tested. The wide land around the
// six regions is written in another way, for it is three hundred times as large: uncovered.js.
import { HEART, ORIGIN } from './world.js';
import { openField, SIGHT as SIGHTS } from './uncovered.js';
import { campsOf, raresOf } from './life/camps.js';

const SIDE = 18,
  WIDE = 30,
  TALL = 20,
  LEFT = -90,
  TOP = -270,
  DIGITS = (WIDE * TALL) / 4,
  // How far a traveller sees.
  SIGHT = 38;
export const grid = { side: SIDE, wide: WIDE, tall: TALL, left: LEFT, top: TOP };
const shape = new RegExp('^([0-9a-f]{' + DIGITS + '}([0-9a-f][0-3])?)?$');
export const validChart = (s) => typeof s === 'string' && shape.test(s);

const middle = (n) => ({ x: LEFT + ((n % WIDE) + 0.5) * SIDE, z: TOP + (Math.floor(n / WIDE) + 0.5) * SIDE });
const has = (chart, n) => (parseInt(chart[n >> 2] || '0', 16) >> (n & 3)) & 1;

// The squares that a walker at x, z can see, added to a chart. The same chart comes back when nothing is new.
export function uncover(chart, x, z, sight = SIGHT) {
  let digits;
  for (let n = 0; n < WIDE * TALL; n++) {
    const m = middle(n);
    if (Math.abs(m.x - x) > sight || Math.hypot(m.x - x, m.z - z) > sight || has(chart, n)) continue;
    digits ??= [...(chart || '0'.repeat(DIGITS))].map((d) => parseInt(d, 16));
    digits[n >> 2] |= 1 << (n & 3);
  }
  return digits ? digits.map((d) => d.toString(16)).join('') : chart;
}
export function seen(chart, x, z) {
  const a = Math.floor((x - LEFT) / SIDE),
    b = Math.floor((z - TOP) / SIDE);
  return a >= 0 && b >= 0 && a < WIDE && b < TALL && !!has(chart, b * WIDE + a);
}
// The places with a story, by their number in haunts.js.
const FIRST = WIDE * TALL;
export const found = (chart, n) => !!has(chart, FIRST + n);
export function find(chart, n) {
  const digits = [...(chart || '').padEnd(DIGITS + 2, '0')],
    i = (FIRST + n) >> 2;
  digits[i] = (parseInt(digits[i], 16) | (1 << (n & 3))).toString(16);
  return digits.join('');
}
// The share of the whole world that has been seen.
export const explored = (chart) => {
  let count = 0;
  for (let n = 0; n < WIDE * TALL; n++) count += has(chart, n);
  return count / (WIDE * TALL);
};
// Heroes from before there was a chart have been about: they know every land they were strong enough for, and
// wherever they took on work.
export function memory(p, zones, quests) {
  let chart = '';
  for (const z of zones)
    if (z.level < p.level || quests.some((q, i) => q.zone === z.id && p.quests[i] !== -1))
      chart = uncover(chart, z.x, z.z, 96);
  return chart;
}

// ——— The wide land ———
// The squares outside the heart, from the text in the save, once for each hero.
const fields = new WeakMap();
export function fieldOf(p) {
  if (!fields.has(p)) fields.set(p, openField(p.walked ?? ''));
  return fields.get(p);
}
export const beheld = (p, x, z) =>
  x >= HEART.left && x < HEART.right && z >= HEART.top && z < HEART.bottom
    ? seen(p.chart, x, z) : fieldOf(p).has(x, z);
// What he sees from where he stands goes onto the map: the country on both sides of the way, the whole of a
// village, and much more from a hill with a view. Says whether any of it is new.
export function behold(p, x, z, world) {
  const field = fieldOf(p),
    card = world.card(world.landAt(x, z)),
    near = (a, b, r) => Math.hypot(a - x, b - z) < r;
  let far = SIGHTS.way;
  if (card?.number !== undefined) {
    if (near(card.x, card.z, 70)) far = SIGHTS.village;
    else if (card.views.some(([a, b]) => near(a, b, 16))) far = SIGHTS.view;
  }
  if (!field.uncover(x, z, far)) return false;
  p.walked = field.text();
  return true;
}
// What stands in a land outside its village, and what of it he has seen, for the map: { sort, name, x, z }. The sort
// is outpost, camp, stronghold, haunt, farm, mill, watch or hamlet.
const standing = new WeakMap();
const sights = new WeakMap();
function standsIn(world, land) {
  const { made } = world,
    lands = standing.get(made) ?? standing.set(made, new Map()).get(made),
    id = 'g:' + land,
    card = world.card(id),
    brief = (sort) => ({ name, x, z, ...e }) => ({ sort: sort ?? e.sort ?? e.kind, name, x, z });
  if (!lands.has(land))
    lands.set(land, [...campsOf(world, id).map(brief()), ...raresOf(world, id).map(brief('haunt')),
      // Farms and mills lie up to a mile from their village.
      ...world.farms(card.x, card.z, 1600).filter((e) => e.id.startsWith(id + ':')).map(brief())]);
  return lands.get(land);
}
export function sightsIn(p, world, land) {
  const field = fieldOf(p);
  let mine = sights.get(p);
  if (mine?.changes !== field.changes || mine.world !== world)
    sights.set(p, (mine = { changes: field.changes, world, lands: new Map() }));
  if (!mine.lands.has(land)) mine.lands.set(land, standsIn(world, land).filter((e) => field.has(e.x, e.z)));
  return mine.lands.get(land);
}
// Which lands he knows, for he has walked in them, and which he has only heard of: a road leads there from
// one that he knows. Both are sets of numbers. A few squares seen from over the border are not enough.
const ENOUGH = 60;
const kens = new WeakMap();
export function kenOf(p, world) {
  const field = fieldOf(p),
    old = kens.get(p);
  if (old && old.changes === field.changes && old.world === world) return old;
  const { made } = world,
    many = new Uint16Array(made.lands.length),
    known = new Set(),
    heard = new Set();
  field.each((x, z) => {
    const i = Math.floor((z - ORIGIN[1]) / made.cell) * made.n + Math.floor((x - ORIGIN[0]) / made.cell);
    if (i >= 0 && i < made.sea.length && !made.sea[i]) many[made.own[i]]++;
  });
  for (const [id, n] of many.entries()) if (n >= ENOUGH) known.add(id);
  for (const id of p.known ?? []) if (id.startsWith('g:')) known.add(parseInt(id.slice(2), 10));
  for (const { a, b } of made.ways) {
    // At the gates of the heart the signposts name the first lands.
    if ((a < 0 || known.has(a)) && b >= 0 && !known.has(b)) heard.add(b);
    if (a >= 0 && known.has(b) && !known.has(a)) heard.add(a);
  }
  const ken = { changes: field.changes, world, known, heard,
    stamp: [...known].join() + '|' + [...heard].join() };
  kens.set(p, ken);
  return ken;
}
