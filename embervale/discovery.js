// What a hero has seen of the world. The map is cut into squares of eighteen metres, one bit for each, and the
// save file keeps them as hexadecimal digits. Two more digits may follow, for the places with a story he has come
// upon. This file knows nothing of the page, so the rules can be tested.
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
