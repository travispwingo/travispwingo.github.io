// Equipment is stored as a small recipe, {s: slot, l: item level, q: quality, a: affix, w: weapon class, j: armour class},
// or as {u: id, j} for a named treasure, which suits whoever found it. Either may carry d, the percent worn away.
// Everything else is derived, so saves stay compact and rebalancing is safe.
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
  { name: 'Poor', color: '#a39a8c' },
  { name: 'Common', color: '#ffffff' },
  { name: 'Uncommon', color: '#3fe03f' },
  { name: 'Rare', color: '#4d9dff' },
  { name: 'Epic', color: '#c46bff' },
];
// What quality adds: to the attributes, and to the plain worth of a blade or a breastplate.
const lift = [0, 0.4, 1, 1.3, 1.65];
const worth = [0.8, 1, 1.12, 1.24, 1.38];
// Share of an item's level spent on each stat, before its affix. `might` is what its class fights with, `mind` what
// supports it. Weapons carry damage on top of this, and armour is worth more the heavier its kind.
const cuts = [
  { armor: 0.5, stamina: 0.3, might: 0.1 },
  { armor: 0.25, stamina: 0.2 },
  { might: 0.4 },
  { armor: 0.3, stamina: 0.16, mind: 0.12 },
  { might: 0.35 },
  { armor: 0.3, stamina: 0.14, might: 0.1 },
  { armor: 0.25, might: 0.22 },
  { armor: 0.4, stamina: 0.26, might: 0.06 },
  { might: 0.22, mind: 0.12 },
  { armor: 0.22, stamina: 0.12, mind: 0.08 },
];
const mights = ['strength', 'agility', 'intellect', 'intellect'];
const minds = ['agility', 'stamina', 'spirit', 'spirit'];
export const affixes = [
  null,
  { name: 'of the Old Hill', stamina: 0.24, armor: 0.12 },
  { name: 'of the Lantern', mind: 0.2, might: 0.1 },
  { name: 'of the Hunt', might: 0.14, crit: 0.035 },
  { name: 'of Nine Winds', crit: 0.06, haste: 0.06 },
  { name: 'of the Sage', mind: 0.16, haste: 0.08 },
  { name: 'of the Mountain', armor: 0.4, stamina: 0.12 },
];
// Each class wears its own kind. Lighter kinds can be borrowed, heavier ones cannot.
export const kinds = ['Plate', 'Leather', 'Cloth', 'Mail'];
const weight = { Cloth: 0.35, Leather: 0.9, Mail: 1.5, Plate: 2.1 };
const stuffs = {
  Plate: ['Copper', 'Bronze', 'Iron', 'Steel', 'Cindersteel', 'Frostforged', 'Royal'],
  Mail: ['Ringed', 'Riveted', 'Linked', 'Banded', 'Cinderlinked', 'Frostlinked', 'Sunlinked'],
  Leather: ['Rough Hide', 'Cured Hide', 'Boiled Leather', 'Studded Leather', 'Scorched Hide', 'Winterhide', 'Wyrmhide'],
  Cloth: ['Linen', 'Woollen', 'Dyed Wool', 'Silk', 'Emberweave', 'Moonweave', 'Starweave'],
};
const metals = ['Copper', 'Bronze', 'Iron', 'Steel', 'Cinder', 'Glacial', 'Royal'];
const woods = ['Ash', 'Yew', 'Bogwood', 'Blackthorn', 'Emberwood', 'Moonwood', 'Frostpine'];
const nouns = {
  0: ['Breastplate', 'Jerkin', 'Robe', 'Hauberk'],
  1: ['Greaves', 'Treads', 'Slippers', 'Boots'],
  2: ['Charm', 'Charm', 'Charm', 'Charm'],
  3: ['Helm', 'Hood', 'Circlet', 'Coif'],
  5: ['Pauldrons', 'Spaulders', 'Mantle', 'Shoulderguards'],
  6: ['Gauntlets', 'Grips', 'Gloves', 'Handguards'],
  7: ['Legplates', 'Breeches', 'Leggings', 'Chausses'],
  8: ['Band', 'Band', 'Band', 'Band'],
  9: ['Cloak', 'Cloak', 'Cloak', 'Cloak'],
};
// Three weights of every weapon. A quick one strikes, builds and interrupts more often; a slow one makes each
// ability that uses it land harder. Damage per second is the same.
export const arms = [
  { kind: 'One-hand Sword', names: ['Shortsword', 'Longsword', 'Broadsword'], speeds: [1.9, 2.3, 2.8] },
  { kind: 'Bow', names: ['Shortbow', 'Recurve Bow', 'Longbow'], speeds: [2, 2.4, 2.9] },
  { kind: 'Staff', names: ['Wand Staff', 'Staff', 'Greatstaff'], speeds: [1.7, 2.1, 2.6] },
  { kind: 'One-hand Mace', names: ['Mace', 'Scepter', 'Flanged Mace'], speeds: [1.8, 2.2, 2.7] },
];
export const weaponRate = (level) => 2.6 + 1.5 * level;
// Named treasure. `on` lists the affixes it carries at once; `w` restricts weapons to a class.
export const uniques = {
  tusk: { name: 'Hedgebreaker’s Tusk', s: 2, l: 4, q: 3, on: [3], note: 'Still warm.' },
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
  frostking: { name: 'Mantle of the Unthawed King', s: 5, l: 20, q: 4, on: [1, 3], note: 'Winter bows.' },
  icevein: { name: 'Iceveined Handguards', s: 6, l: 20, q: 3, on: [4], note: 'Steady as a glacier.' },
  aurora: { name: 'Aurora Legwraps', s: 7, l: 20, q: 3, on: [5], note: 'Light bends around them.' },
  wyrmscale: { name: 'Winterwyrm Cuirass', s: 0, l: 20, q: 4, on: [6, 3], note: 'One scale from each century.' },
  wyrmeye: { name: 'Vyrnath’s Frozen Tear', s: 2, l: 20, q: 4, on: [3, 5], note: 'It mourns, too.' },
  kingsblade: { name: 'Oathbreaker', s: 4, w: 0, l: 9, q: 4, on: [3], note: 'It has only failed one king.' },
  kingsbow: { name: 'Widow’s Whisper', s: 4, w: 1, l: 9, q: 4, on: [4], note: 'You will not hear it twice.' },
  kingsstaff: { name: 'Barrowlight', s: 4, w: 2, l: 9, q: 4, on: [5], note: 'The dead lean toward it.' },
  kingsmace: { name: 'Last Blessing', s: 4, w: 3, l: 9, q: 4, on: [2], note: 'Say the words.' },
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
// What a recipe amounts to:
//   slot tier quality name color note value icon score unique
//   kind     'Cloth' 'Leather' 'Mail' 'Plate', or the kind of weapon, or null
//   stats    strength agility intellect stamina spirit armor crit haste, whole numbers
//   damage   [low, high] of one blow, with speed in seconds and rate a second. Only weapons have these.
//   spell    what a staff or a mace adds to spells        needs  the level at which it can be worn
//   wear     percent worn away. A piece at 100 is broken: it counts for nothing until a smith has seen it.
export function gear(item) {
  if (typeof item === 'number') item = fromLegacy(item);
  const key = [item.u || [item.s, item.l, item.q, item.a, item.w ?? ''].join(), item.j ?? '', item.d || 0].join('|');
  let it = cache.get(key);
  if (it) return it;
  const base = item.u ? uniques[item.u] : item;
  const { s: slot, l: tier, q: quality } = base;
  const on = item.u ? base.on : item.a ? [item.a] : [];
  const wielder = slot === 4 ? (base.w ?? item.w ?? 0) : null;
  const make = wielder ?? item.j ?? null;
  const budget = 2 + tier,
    broken = item.d >= 100;
  const armour = slot !== 4 && cuts[slot].armor > 0 && slot !== 9,
    kind = slot === 4 ? arms[wielder].kind : armour && make !== null ? kinds[make] : null;
  const stats = {};
  const spend = (cut, k) => {
    for (const [stat, share] of Object.entries(cut)) {
      if (typeof share !== 'number') continue;
      const own = stat === 'might' ? mights[make ?? 0] : stat === 'mind' ? minds[make ?? 0] : stat;
      const plain = stat === 'armor' ? worth[quality] * (kind ? weight[kind] ?? 1 : 1) : k;
      stats[own] = (stats[own] || 0) + share * budget * plain;
    }
  };
  spend(cuts[slot], lift[quality]);
  for (const a of on) spend(affixes[a], lift[quality]);
  // An affix that promises critical blows or haste always gives at least one percent.
  for (const stat in stats) {
    stats[stat] = Math.round(stats[stat]) || Number(stat === 'crit' || stat === 'haste');
    if (!stats[stat]) delete stats[stat];
  }
  // A plain charm or ring still does a little something.
  if (!Object.keys(stats).length && slot !== 4) stats[slot === 9 ? 'armor' : 'stamina'] = 1;
  const heft = slot === 4 ? (tier + (on[0] || 0)) % 3 : 0,
    tierName = Math.min(6, Math.floor((tier - 1) / 3));
  const stuff = kind && stuffs[kind] ? stuffs[kind] : slot === 4 && (wielder === 1 || wielder === 2) ? woods : metals;
  const name =
    base.name ||
    (quality ? '' : 'Worn ') +
      stuff[tierName] +
      ' ' +
      (slot === 4 ? arms[wielder].names[heft] : nouns[slot][make ?? 0]) +
      (item.a ? ' ' + affixes[item.a].name : '');
  it = {
    slot,
    tier,
    quality,
    name,
    kind,
    stats,
    needs: Math.max(1, Math.min(20, tier - 2)),
    wear: item.d || 0,
    broken,
    note: base.note || '',
    unique: item.u || null,
    job: wielder,
    color: qualities[quality].color,
    score: Math.round((budget * (slot === 4 || armour ? worth[quality] : 1) + budget * lift[quality]) * (1 + on.length * 0.15) * 0.6),
    value: Math.max(1, Math.round((1 + tier) * [0.5, 1, 2.2, 5, 12][quality])),
    icon: [14, 12, 11, 3, [0, 1, 2, 3][wielder ?? 0], 14, 14, 14, 11, 12][slot],
  };
  if (slot === 4) {
    const speed = arms[wielder].speeds[heft],
      rate = weaponRate(tier) * worth[quality],
      mean = rate * speed * (wielder > 1 ? 0.55 : 1);
    it.speed = speed;
    it.damage = [Math.max(1, Math.round(mean * 0.8)), Math.max(2, Math.round(mean * 1.2))];
    it.rate = Math.round((mean / speed) * 10) / 10;
    if (wielder > 1) it.spell = Math.round(rate * 2.2);
  }
  cache.set(key, it);
  return it;
}
// What a smith asks to make one piece new again.
export const mending = (item) => (item?.d ? Math.max(1, Math.round((gear(item).value * item.d) / 100)) : 0);
// What a merchant pays for one piece. Wear comes off the price, wherever and however it is sold.
export const resale = (item) => Math.max(1, gear(item).value - mending(item));
export function validItem(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return false;
  const num = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  if ('d' in o && (!num(o.d, 100) || !o.d)) return false;
  if ('u' in o)
    return (
      typeof o.u === 'string' &&
      Object.hasOwn(uniques, o.u) &&
      (o.j === undefined || num(o.j, 3)) &&
      Object.keys(o).every((k) => 'udj'.includes(k) && k.length === 1)
    );
  return (
    num(o.s, 9) &&
    num(o.l, 22) &&
    o.l > 0 &&
    num(o.q, 3) &&
    num(o.a, 6) &&
    (o.s === 4 ? num(o.w, 3) : o.w === undefined) &&
    (o.j === undefined || num(o.j, 3)) &&
    Object.keys(o).every((k) => 'slqawjd'.includes(k) && k.length === 1)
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
