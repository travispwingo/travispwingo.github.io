// Equipment is stored as a small recipe, {s: slot, l: item level, q: quality, a: affix, w: weapon class},
// or as {u: id} for a named treasure. Everything else is derived, so saves stay compact and rebalancing is safe.
export const slots = [
  'Chest',
  'Boots',
  'Trinket',
  'Head',
  'Weapon',
  'Shoulders',
  'Hands',
  'Legs',
  'Ring',
  'Cloak',
];
export const qualities = [
  { name: 'Poor', color: '#9d9d9d' },
  { name: 'Common', color: '#ffffff' },
  { name: 'Uncommon', color: '#3fe03f' },
  { name: 'Rare', color: '#4d9dff' },
  { name: 'Epic', color: '#c46bff' },
];
const scale = [0.6, 1, 1.22, 1.5, 1.85];
// Share of an item's budget spent on each stat, before its affix.
const cuts = [
  { armor: 0.5, health: 3 },
  { armor: 0.25, health: 2 },
  { power: 0.7 },
  { armor: 0.3, mana: 1.6, health: 1.4 },
  { power: 1.3 },
  { armor: 0.3, health: 1.4, power: 0.2 },
  { armor: 0.25, power: 0.45 },
  { armor: 0.4, health: 2.6 },
  { power: 0.4, mana: 1.4 },
  { armor: 0.22, health: 1.2, mana: 0.8 },
];
export const affixes = [
  null,
  { name: 'of the Bear', health: 2.2, armor: 0.12 },
  { name: 'of the Eagle', mana: 2, power: 0.2 },
  { name: 'of the Tiger', power: 0.34, crit: 0.05 },
  { name: 'of the Falcon', crit: 0.09, haste: 0.09 },
  { name: 'of the Sage', mana: 1.5, haste: 0.12 },
  { name: 'of the Mountain', armor: 0.42, health: 1.2 },
];
const metals = ['Copper', 'Verdant', 'Runed', 'Cinder', 'Astral', 'Glacial', 'Royal'];
const nouns = [
  ['Hauberk', 'Jerkin', 'Robe', 'Vestment'],
  ['Greaves', 'Treads', 'Slippers', 'Sandals'],
  ['Charm', 'Charm', 'Charm', 'Charm'],
  ['Helm', 'Hood', 'Circlet', 'Crown'],
  ['Blade', 'Longbow', 'Staff', 'Scepter'],
  ['Pauldrons', 'Spaulders', 'Mantle', 'Shoulderguards'],
  ['Gauntlets', 'Grips', 'Gloves', 'Handwraps'],
  ['Legplates', 'Breeches', 'Leggings', 'Kilt'],
  ['Band', 'Band', 'Band', 'Band'],
  ['Cloak', 'Cloak', 'Cloak', 'Cloak'],
];
// Named treasure. `on` lists the affixes it carries at once; `w` restricts weapons to a class.
export const uniques = {
  tusk: { name: 'Bristleback’s Tusk', s: 2, l: 4, q: 3, on: [3], note: 'Still warm.' },
  redhand: { name: 'Redhand’s Signet', s: 8, l: 5, q: 3, on: [4], note: 'It has changed hands before.' },
  howl: { name: 'Cloak of the Long Howl', s: 9, l: 7, q: 3, on: [3], note: 'Wolves look away first.' },
  barkhide: { name: 'Heartwood Legguards', s: 7, l: 7, q: 3, on: [6], note: 'They creak before rain.' },
  bonecrown: { name: 'Crown of the Hollow King', s: 3, l: 8, q: 4, on: [1, 5], note: 'Heavy with an old promise.' },
  gravewrap: { name: 'Gravewarden’s Grips', s: 6, l: 7, q: 3, on: [4], note: 'Never let go.' },
  lantern: { name: 'Lantern of Mourning', s: 2, l: 8, q: 3, on: [2], note: 'It burns without oil.' },
  weed: { name: 'Weedmaw’s Gullet Stone', s: 2, l: 10, q: 3, on: [1], note: 'Do not ask.' },
  witch: { name: 'Mantle of the Fen Mother', s: 5, l: 10, q: 3, on: [5], note: 'The moss is alive.' },
  stinger: { name: 'Band of the Red Sting', s: 8, l: 13, q: 3, on: [3], note: 'A pinprick to remember.' },
  warlord: { name: 'Ash Warlord’s Belted Plate', s: 0, l: 13, q: 3, on: [6], note: 'Scorched on the inside.' },
  forgeheart: { name: 'Heart of the Ember Forge', s: 2, l: 14, q: 4, on: [3, 4], note: 'It beats when struck.' },
  slagstep: { name: 'Slagwalkers', s: 1, l: 13, q: 3, on: [1], note: 'Leave no print, only smoke.' },
  bellows: { name: 'Bellowsmaster’s Shoulders', s: 5, l: 14, q: 3, on: [6], note: 'They breathe with you.' },
  umbra: { name: 'Umbriel’s Veil', s: 9, l: 16, q: 3, on: [4], note: 'Woven from a missing hour.' },
  prophet: { name: 'Prophet’s Unblinking Eye', s: 3, l: 16, q: 3, on: [5], note: 'You feel watched.' },
  rime: { name: 'Hrimgar’s Knuckle', s: 8, l: 19, q: 3, on: [1], note: 'Worn as a ring by lesser folk.' },
  frostking: { name: 'Mantle of the Pale King', s: 5, l: 20, q: 4, on: [1, 3], note: 'Winter bows.' },
  icevein: { name: 'Iceveined Handguards', s: 6, l: 20, q: 3, on: [4], note: 'Steady as a glacier.' },
  aurora: { name: 'Aurora Legwraps', s: 7, l: 20, q: 3, on: [5], note: 'Light bends around them.' },
  wyrmscale: { name: 'Winterwyrm Cuirass', s: 0, l: 20, q: 4, on: [6, 3], note: 'One scale from each century.' },
  wyrmeye: { name: 'Vyrnath’s Frozen Tear', s: 2, l: 20, q: 4, on: [3, 5], note: 'It mourns, too.' },
  kingsblade: { name: 'Oathbreaker', s: 4, w: 0, l: 9, q: 4, on: [3], note: 'It has only failed one king.' },
  kingsbow: { name: 'Widow’s Whisper', s: 4, w: 1, l: 9, q: 4, on: [4], note: 'You will not hear it twice.' },
  kingsstaff: { name: 'Barrowlight', s: 4, w: 2, l: 9, q: 4, on: [5], note: 'The dead lean toward it.' },
  kingsmace: { name: 'Last Benediction', s: 4, w: 3, l: 9, q: 4, on: [2], note: 'Say the words.' },
  forgeblade: { name: 'Emberbrand', s: 4, w: 0, l: 15, q: 4, on: [3], note: 'Quenched in dragon’s breath.' },
  forgebow: { name: 'Cinderstring', s: 4, w: 1, l: 15, q: 4, on: [3], note: 'Each arrow arrives alight.' },
  forgestaff: { name: 'Pillar of the Deep Fire', s: 4, w: 2, l: 15, q: 4, on: [2], note: 'The stone remembers being lava.' },
  forgemace: { name: 'Anvil’s Verdict', s: 4, w: 3, l: 15, q: 4, on: [1], note: 'Guilty.' },
  wyrmblade: { name: 'Winter’s Answer', s: 4, w: 0, l: 21, q: 4, on: [3, 4], note: 'No crown required.' },
  wyrmbow: { name: 'Skyrender', s: 4, w: 1, l: 21, q: 4, on: [3, 4], note: 'Strung with a wyrm’s sinew.' },
  wyrmstaff: { name: 'Aurora’s Spine', s: 4, w: 2, l: 21, q: 4, on: [2, 4], note: 'Seven colours of cold.' },
  wyrmmace: { name: 'Dawn After Winter', s: 4, w: 3, l: 21, q: 4, on: [2, 5], note: 'It was always going to end.' },
};
// The four original slots kept their numbers. Old saves stored one integer for each item.
export const fromLegacy = (id) => ({ s: id % 4, l: 1 + Math.floor(id / 4), q: 1, a: 0 });
const cache = new Map();
export function gear(item) {
  if (typeof item === 'number') item = fromLegacy(item);
  const key = item.u || [item.s, item.l, item.q, item.a, item.w ?? '', item.j ?? ''].join();
  let it = cache.get(key);
  if (it) return it;
  const base = item.u ? uniques[item.u] : item;
  const { s: slot, l: tier, q: quality } = base;
  const on = item.u ? base.on : item.a ? [item.a] : [];
  const budget = (2 + tier) * scale[quality];
  const stats = {};
  const spend = (cut, k = 1) => {
    for (const [stat, share] of Object.entries(cut))
      if (typeof share === 'number') stats[stat] = (stats[stat] || 0) + share * budget * k;
  };
  spend(cuts[slot]);
  for (const a of on) spend(affixes[a]);
  for (const stat in stats) stats[stat] = Math.max(1, Math.round(stats[stat]));
  const make = item.w ?? base.w ?? item.j ?? 0;
  const name =
    base.name ||
    (quality ? '' : 'Worn ') +
      metals[Math.min(6, Math.floor((tier - 1) / 3))] +
      ' ' +
      nouns[slot][make] +
      (item.a ? ' ' + affixes[item.a].name : '');
  const [stat, bonus] = Object.entries(stats)[0];
  it = {
    slot,
    tier,
    quality,
    name,
    stats,
    stat,
    bonus,
    note: base.note || '',
    unique: item.u || null,
    job: slot === 4 ? (base.w ?? item.w ?? 0) : null,
    color: qualities[quality].color,
    score: Math.round(budget * (1 + on.length * 0.3)),
    value: Math.max(1, Math.round((1 + tier) * [0.5, 1, 2.2, 5, 12][quality])),
    icon: [14, 12, 11, 3, [0, 1, 2, 3][base.w ?? item.w ?? 0], 14, 14, 14, 11, 12][slot],
  };
  cache.set(key, it);
  return it;
}
export const sameItem = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export function validItem(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
  if ('u' in o) return typeof o.u === 'string' && Object.hasOwn(uniques, o.u) && Object.keys(o).length === 1;
  const num = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  return (
    num(o.s, 9) &&
    num(o.l, 22) &&
    o.l > 0 &&
    num(o.q, 3) &&
    num(o.a, 6) &&
    (o.s === 4 ? num(o.w, 3) : o.w === undefined) &&
    (o.j === undefined || num(o.j, 3)) &&
    Object.keys(o).every((k) => 'slqawj'.includes(k) && k.length === 1)
  );
}
// Roll equipment. Weapons and armour nouns usually suit the finder's own class.
export function roll(level, quality, job, { slot, rand = Math.random } = {}) {
  const s = slot ?? Math.floor(rand() * 10);
  const own = rand() < 0.8 ? job : Math.floor(rand() * 4);
  const item = { s, l: Math.max(1, Math.min(22, Math.round(level))), q: quality, a: 0 };
  if (quality >= 2) item.a = 1 + Math.floor(rand() * 6);
  if (s === 4) item.w = own;
  else item.j = job;
  return item;
}
// Coins are stored as one integer. A hundred copper make a silver, a hundred silver a gold.
export function money(n) {
  const g = Math.floor(n / 10000),
    s = Math.floor(n / 100) % 100,
    c = n % 100;
  return [g && g + 'g', s && s + 's', (c || !n) && c + 'c'].filter(Boolean).join(' ');
}
