// Every class skill is data. The simulation reads the effect fields; the interface reads name, text and icon.
//   cost/cool/cast/range   resource, seconds, seconds, metres (0 = on yourself)
//   dmg                    multiple of power          aoe/max    splash radius and target cap
//   dot/hot                spread over `time`         stun/root/hex/slow  crowd control
//   heal/shield            share of maximum health    buff       temporary stat multipliers
//   mark                   the foe takes so much more from everybody   leech   share of the harm that mends the hero
//   brittle                harm to a foe that cannot move, times this  fuel    share of mana that comes back
//   sky                    comes down from above      whole      heals the whole party
//   rise       what each rank after the first adds (see ranks)
import { LAST } from './tables/climb.js';
export const resources = [
  { name: 'Rage', color: '#c93a2c' },
  { name: 'Focus', color: '#d98b34' },
  { name: 'Mana', color: '#2b61cb' },
  { name: 'Mana', color: '#2b61cb' },
];
const all = [
  // Warrior: builds rage from blows given and taken.
  { job: 0, id: 'strike', name: 'Lionheart Blow', level: 1, cost: 15, cool: 3, range: 4, dmg: 1.5, school: 'steel', rise: ['dmg', 0.1], text: 'A heavy blow for {dmg} damage.' },
  { job: 0, id: 'charge', name: 'Charge', level: 2, cost: 0, cool: 12, range: 24, near: 6, dmg: 0.4, stun: 1.4, charge: true, gain: 20, school: 'steel', rise: ['cool', -1], text: 'Rush a distant foe, stunning it for 1.4 sec and building 20 rage.' },
  { job: 0, id: 'rend', name: 'Deep Cut', level: 3, cost: 10, cool: 6, range: 4, dmg: 0.3, dot: { coef: 1.6, time: 9, every: 1.5 }, school: 'blood', rise: ['dot', 0.1], text: 'Open a wound that bleeds for {dot} damage over 9 sec.' },
  { job: 0, id: 'wind', name: 'Catch Breath', level: 4, cost: 0, cool: 45, range: 0, hot: { pct: 0.36, time: 9, every: 1.5 }, school: 'life', rise: ['hot', 0.04], text: 'Recover {hot} of your health over 9 sec.' },
  { job: 0, id: 'thunder', name: 'Quaking Stomp', level: 6, cost: 20, cool: 8, range: 0, aoe: 7, max: 6, dmg: 0.9, slow: { m: 0.55, time: 6 }, school: 'storm', rise: ['dmg', 0.1], text: 'Strike the earth. Foes within 7 m take {dmg} damage and are slowed for 6 sec.' },
  { job: 0, id: 'bash', name: 'Boss Blow', level: 8, cost: 10, cool: 12, range: 4, dmg: 0.6, stun: 2, interrupt: true, school: 'steel', rise: ['cool', -1], text: 'Interrupt a spell and stun for 2 sec.' },
  { job: 0, id: 'wall', name: 'Unbroken Guard', level: 11, cost: 0, cool: 60, range: 0, buff: { taken: 0.35, time: 10 }, school: 'ward', rise: ['cool', -5], text: 'Take 65% less damage for 10 sec.' },
  { job: 0, id: 'execute', name: 'Finishing Blow', level: 14, cost: 20, cool: 5, range: 4, dmg: 3.6, below: 0.3, school: 'blood', rise: ['dmg', 0.1], text: 'Finish a foe below 30% health for {dmg} damage.' },
  { job: 0, id: 'sunder', name: 'Split Shield', level: 22, cost: 10, cool: 9, range: 4, dmg: 1.2, mark: { taken: 1.15, time: 12 }, school: 'steel', text: 'Break its guard for {dmg} damage. It takes 15% more damage from everybody for 12 sec.' },
  { job: 0, id: 'round', name: 'Harvest Round', level: 28, cost: 25, cool: 10, range: 0, aoe: 8, max: 8, dmg: 1.6, school: 'blood', text: 'One full turn with the blade. Foes within 8 m take {dmg} damage.' },
  { job: 0, id: 'colours', name: 'Lion Banner', level: 34, cost: 0, cool: 90, range: 0, party: true, buff: { power: 1.2, haste: 1.15, time: 20 }, school: 'steel', text: 'Plant your colours. You and your party deal 20% more damage and strike 15% faster for 20 sec.' },
  { job: 0, id: 'skysteel', name: 'Steel Lightning', level: 40, cost: 15, cool: 14, range: 24, dmg: 1.9, stun: 1.5, interrupt: true, school: 'storm', text: 'Throw lightning wrapped in iron: {dmg} damage from afar, a broken spell and a stun of 1.5 sec.' },
  { job: 0, id: 'oath', name: 'Hearth Oath', level: 46, cost: 0, cool: 120, range: 0, heal: 0.35, shield: 0.35, time: 12, school: 'ward', text: 'Remember whom you do this for. Recover {heal} of your health, and absorb as much again as {shield} of it for 12 sec.' },
  // Hunter: focus refills quickly.
  { job: 1, id: 'aimed', name: 'Hawk Shot', level: 1, cost: 30, cool: 3, cast: 1.2, range: 26, near: 5, dmg: 1.7, school: 'arrow', rise: ['dmg', 0.1], text: 'A drawn, careful shot for {dmg} damage.' },
  { job: 1, id: 'sting', name: 'Adder’s Bite', level: 2, cost: 20, cool: 4, range: 26, near: 5, dmg: 0.2, dot: { coef: 1.8, time: 12, every: 2 }, school: 'venom', rise: ['dot', 0.1], text: 'Venom deals {dot} damage over 12 sec.' },
  { job: 1, id: 'mend', name: 'Field Dressing', level: 3, cost: 30, cool: 20, range: 0, heal: 0.3, pet: 0.6, school: 'life', rise: ['heal', 0.04], text: 'Bind wounds: restore {heal} of your health and 60% of your pet’s.' },
  { job: 1, id: 'daze', name: 'Hobbling Shot', level: 5, cost: 15, cool: 8, range: 26, dmg: 0.5, slow: { m: 0.45, time: 6 }, school: 'arrow', rise: ['cool', -1], text: 'Slow a foe by 55% for 6 sec.' },
  { job: 1, id: 'multi', name: 'Twin Volley', level: 7, cost: 40, cool: 8, range: 26, near: 5, dmg: 0.95, aoe: 9, max: 4, school: 'arrow', rise: ['dmg', 0.1], text: 'Loose arrows at up to 4 clustered foes for {dmg} damage each.' },
  { job: 1, id: 'trap', name: 'Frost Snare', level: 9, cost: 20, cool: 20, range: 0, aoe: 7, max: 8, dmg: 0.3, root: 5, school: 'frost', rise: ['cool', -2], text: 'Freeze everything within 7 m in place for 5 sec.' },
  { job: 1, id: 'leap', name: 'Springback', level: 11, cost: 0, cool: 16, range: 0, leap: -11, school: 'wind', rise: ['cool', -1.5], text: 'Spring 11 m backward, out of reach.' },
  { job: 1, id: 'rapid', name: 'Quickdraw', level: 14, cost: 0, cool: 75, range: 0, buff: { haste: 1.6, time: 12 }, school: 'arrow', rise: ['cool', -7], text: 'Shoot and cast 60% faster for 12 sec.' },
  { job: 1, id: 'flight', name: 'True Flight', level: 22, cost: 35, cool: 8, range: 28, near: 5, dmg: 2, school: 'arrow', text: 'An arrow that finds the gap in any hide, at once, for {dmg} damage.' },
  { job: 1, id: 'whistle', name: 'Whistle the Pack', level: 28, cost: 0, cool: 60, range: 0, pet: 0.5, buff: { power: 1.1, pack: 1.6, time: 15 }, school: 'nature', text: 'Your companion recovers half its health and bites 60% harder for 15 sec. You deal 10% more damage.' },
  { job: 1, id: 'rain', name: 'Black Rain', level: 34, cost: 45, cool: 14, range: 26, aoe: 8, max: 10, dmg: 0.75, channel: 5, cast: 3, school: 'arrow', text: 'Empty the quiver into the sky. Five waves of arrows each deal {dmg} damage to foes within 8 m.' },
  { job: 1, id: 'quarry', name: 'Marked Quarry', level: 40, cost: 10, cool: 22, range: 30, dmg: 0.3, mark: { taken: 1.2, time: 15 }, school: 'arrow', text: 'Name your prey. It takes 20% more damage from everybody for 15 sec.' },
  { job: 1, id: 'thunderstring', name: 'Thunderstring', level: 46, cost: 40, cool: 20, cast: 1.5, range: 28, near: 5, dmg: 3, stun: 2, school: 'storm', text: 'Draw until the air crackles: {dmg} damage and a stun of 2 sec.' },
  // Mage: fragile, explosive, slippery.
  { job: 2, id: 'firebolt', name: 'Firebolt', level: 1, cost: 14, cool: 0, cast: 1.5, range: 26, dmg: 2.2, school: 'fire', rise: ['dmg', 0.08], text: 'Hurl fire for {dmg} damage.' },
  { job: 2, id: 'blast', name: 'Cinderburst', level: 2, cost: 20, cool: 7, range: 22, dmg: 1.7, dot: { coef: 0.8, time: 6, every: 2 }, school: 'fire', rise: ['dmg', 0.1], text: 'Ignite a foe instantly for {dmg} damage and a further {dot} over 6 sec.' },
  { job: 2, id: 'nova', name: 'Winter’s Ring', level: 4, cost: 25, cool: 18, range: 0, aoe: 8, max: 8, dmg: 0.6, root: 5, school: 'frost', rise: ['cool', -1.5], text: 'Freeze foes within 8 m for 5 sec.' },
  { job: 2, id: 'barrier', name: 'Star Barrier', level: 5, cost: 30, cool: 24, range: 0, shield: 0.4, time: 20, school: 'arcane', rise: ['shield', 0.04], text: 'Absorb damage equal to {shield} of your health.' },
  { job: 2, id: 'blink', name: 'Starstep', level: 7, cost: 15, cool: 14, range: 0, leap: 14, free: true, school: 'arcane', rise: ['cool', -1], text: 'Step 14 m through the air, breaking snares.' },
  { job: 2, id: 'counter', name: 'Hush', level: 9, cost: 10, cool: 18, range: 26, stun: 2, interrupt: true, dmg: 0.2, school: 'arcane', rise: ['cool', -1.5], text: 'Unravel a spell and silence its caster for 2 sec.' },
  { job: 2, id: 'starfall', name: 'Falling Stars', level: 11, cost: 45, cool: 12, range: 26, aoe: 7, max: 10, dmg: 0.85, channel: 5, cast: 3.5, school: 'arcane', rise: ['dmg', 0.1], text: 'Call five waves of falling stars, each dealing {dmg} damage to foes within 7 m.' },
  { job: 2, id: 'hex', name: 'Hex: Hare', level: 14, cost: 25, cool: 12, cast: 1.4, range: 24, hex: 14, school: 'arcane', rise: ['cool', -1], text: 'Turn a foe into a harmless hare for 14 sec. Damage breaks the hex. Bosses resist.' },
  { job: 2, id: 'lance', name: 'Rime Lance', level: 22, cost: 18, cool: 6, range: 26, dmg: 1.4, brittle: 2, slow: { m: 0.5, time: 5 }, school: 'frost', text: 'A spear of ice for {dmg} damage at once, and twice as much to a foe that is frozen in place.' },
  { job: 2, id: 'surge', name: 'Star Surge', level: 28, cost: 0, cool: 75, range: 0, buff: { haste: 1.4, power: 1.1, time: 12 }, school: 'arcane', text: 'Cast 40% faster and deal 10% more damage for 12 sec.' },
  { job: 2, id: 'creep', name: 'Creeping Flame', level: 34, cost: 32, cool: 12, range: 26, aoe: 7, max: 6, dmg: 0.6, dot: { coef: 2.4, time: 12, every: 2 }, sky: true, school: 'fire', text: 'Fire runs along the ground. Foes within 7 m take {dmg} damage and burn for {dot} over 12 sec.' },
  { job: 2, id: 'moonlight', name: 'Draught of Moonlight', level: 40, cost: 0, cool: 60, range: 0, hot: { pct: 0.4, time: 8, every: 1 }, fuel: 0.3, school: 'arcane', text: 'Drink what the night has left you: 30% of your mana at once and {hot} of your health over 8 sec.' },
  { job: 2, id: 'comet', name: 'Tail of the Comet', level: 46, cost: 50, cool: 18, cast: 2.2, range: 28, aoe: 8, max: 8, dmg: 3.1, stun: 1.5, sky: true, school: 'fire', text: 'Call down a burning star: {dmg} damage within 8 m, and a stun of 1.5 sec.' },
  // Cleric: durable light, best friend of any party.
  { job: 3, id: 'sunray', name: 'Sunray', level: 1, cost: 12, cool: 0, cast: 1.5, range: 24, dmg: 1.95, school: 'light', rise: ['dmg', 0.08], text: 'Sear a foe with dawnlight for {dmg} damage.' },
  { job: 3, id: 'restore', name: 'Mending', level: 1, cost: 26, cool: 4, cast: 1.8, range: 30, friend: true, heal: 0.42, school: 'light', rise: ['heal', 0.04], text: 'Heal an ally for {heal} of maximum health.' },
  { job: 3, id: 'word', name: 'Searing Word', level: 3, cost: 16, cool: 6, range: 24, dmg: 0.4, dot: { coef: 2.2, time: 12, every: 2 }, school: 'light', rise: ['dot', 0.1], text: 'Brand a foe for {dot} damage over 12 sec.' },
  { job: 3, id: 'ward', name: 'Sun Ward', level: 5, cost: 24, cool: 14, range: 30, friend: true, shield: 0.3, time: 20, school: 'ward', rise: ['shield', 0.03], text: 'Shield an ally for {shield} of maximum health.' },
  { job: 3, id: 'renew', name: 'Renewal', level: 7, cost: 18, cool: 6, range: 30, friend: true, hot: { pct: 0.4, time: 12, every: 2 }, school: 'life', rise: ['hot', 0.04], text: 'Heal an ally for {hot} of maximum health over 12 sec.' },
  { job: 3, id: 'hammer', name: 'Hammer of Dawn', level: 9, cost: 15, cool: 16, range: 14, dmg: 0.8, stun: 2.5, interrupt: true, school: 'light', rise: ['cool', -1.5], text: 'Interrupt and stun a foe for 2.5 sec.' },
  { job: 3, id: 'bless', name: 'Morning Blessing', level: 11, cost: 30, cool: 45, range: 0, party: true, buff: { power: 1.2, time: 20 }, school: 'light', rise: ['cool', -4], text: 'You and your party deal 20% more damage for 20 sec.' },
  { job: 3, id: 'hallow', name: 'Hallowed Ground', level: 14, cost: 40, cool: 14, range: 0, aoe: 8, max: 10, dmg: 0.6, channel: 5, cast: 4, mend: 0.05, school: 'light', rise: ['dmg', 0.1], text: 'Channel holy fire. Each of five waves deals {dmg} damage within 8 m and heals your party.' },
  { job: 3, id: 'answer', name: 'Morning’s Answer', level: 22, cost: 16, cool: 8, range: 24, dmg: 1.6, leech: 0.5, sky: true, school: 'light', text: 'Light strikes for {dmg} damage at once, and half of it mends you.' },
  { job: 3, id: 'choir', name: 'Dawn Choir', level: 28, cost: 36, cool: 18, cast: 1.5, range: 0, whole: true, heal: 0.3, school: 'light', text: 'Heal yourself and everybody in your party for {heal} of maximum health.' },
  { job: 3, id: 'wings', name: 'Wings of Morning', level: 34, cost: 0, cool: 75, range: 0, buff: { power: 1.2, speed: 1.3, taken: 0.8, time: 12 }, school: 'light', text: 'For 12 sec you deal 20% more damage, take 20% less and run 30% faster.' },
  { job: 3, id: 'noon', name: 'Noonfall', level: 40, cost: 34, cool: 14, range: 26, aoe: 6, max: 8, dmg: 1.7, root: 2.5, sky: true, school: 'light', text: 'High noon falls on them: {dmg} damage within 6 m, and nobody there moves for 2.5 sec.' },
  { job: 3, id: 'seconddawn', name: 'Second Dawn', level: 46, cost: 30, cool: 150, range: 30, friend: true, heal: 1, school: 'light', text: 'Restore an ally to full health at once.' },
];
export const abilities = Object.fromEntries(all.map((a) => [a.id, a]));
export const spellbook = [0, 1, 2, 3].map((job) => all.filter((a) => a.job === job));
// ——— Ranks ———
// From level 21 on every level brings something: five of them a new ability, and each of the others a higher rank of
// one of the first eight, in turn. Answers { ability, rank } for such a level, or null.
const fresh = [22, 28, 34, 40, 46],
  risen = Array.from({ length: LAST - 20 }, (_, i) => 21 + i).filter((level) => !fresh.includes(level));
export function rankAt(job, level) {
  const k = risen.indexOf(level);
  return k < 0 ? null : { ability: spellbook[job][k % 8], rank: 2 + (k >> 3) };
}
export function rankOf(id, level) {
  const k = spellbook[abilities[id].job].indexOf(abilities[id]);
  return k > 7 ? 1 : 1 + risen.filter((at, i) => at <= level && i % 8 === k).length;
}
export const roman = (n) => ['', 'I', 'II', 'III', 'IV', 'V'][n];
// What one more rank does, in words.
export function risesBy({ rise: [key, by] }) {
  if (key === 'cool') return 'ready ' + -by + ' sec sooner';
  if (key === 'shield') return 'absorbs ' + Math.round(by * 100) + '% more health';
  if (key === 'heal' || key === 'hot') return 'heals ' + Math.round(by * 100) + '% more health';
  return Math.round(by * 100) + '% more damage';
}
// Colours shared by effects, floating text and icons.
export const schools = {
  steel: 0xffcc66,
  blood: 0xff4d3d,
  life: 0x75fa8b,
  storm: 0xa9d4ff,
  ward: 0x7ccfff,
  arrow: 0xb9ff72,
  venom: 0x7be23a,
  frost: 0x7fe4ff,
  wind: 0xd9fff0,
  fire: 0xff6a24,
  arcane: 0xc885ff,
  light: 0xffee85,
  shadow: 0x9b5cff,
  nature: 0x79d14a,
};
// Three trees each. Each row opens after two more points are spent in the rows above it.
// `stat` adds to a character stat (percent for crit and haste, share for the rest); `on` tunes one ability field.
const T = (id, name, max, text, mod) => ({ id, name, max, text, ...mod });
export const talents = [
  [
    { name: 'Blade', icon: 0, list: [
      T('a1', 'Keen Edge', 3, '+2% critical chance per rank.', { stat: 'crit', add: 2 }),
      T('a2', 'Open Veins', 3, 'Deep Cut deals 15% more damage per rank.', { on: 'rend', key: 'dot', mul: 0.15 }),
      T('a3', 'Mighty Swing', 3, 'Lionheart Blow deals 10% more damage per rank.', { on: 'strike', key: 'dmg', mul: 0.1 }),
      T('a4', 'Headsman', 2, 'Finishing Blow works 5% earlier per rank and refunds rage on a kill.', { on: 'execute', key: 'below', add: 0.05 }),
      T('a5', 'Second Cut', 5, 'Split Shield deals 8% more damage per rank.', { on: 'sunder', key: 'dmg', mul: 0.08 }),
      T('a6', 'Cold Eye', 4, '+1.5% critical chance per rank.', { stat: 'crit', add: 1.5 }),
    ] },
    { name: 'Tempest', icon: 5, list: [
      T('f1', 'Red Mist', 3, '+3% attack speed per rank.', { stat: 'haste', add: 3 }),
      T('f2', 'Drumbeat', 3, 'Quaking Stomp deals 15% more damage per rank.', { on: 'thunder', key: 'dmg', mul: 0.15 }),
      T('f3', 'Long Stride', 2, 'Charge recovers 3 sec sooner per rank.', { on: 'charge', key: 'cool', add: -3 }),
      T('f4', 'Warmonger', 3, '+4% power per rank.', { stat: 'power', mul: 0.04 }),
      T('f5', 'Wide Swing', 5, 'Harvest Round deals 10% more damage per rank.', { on: 'round', key: 'dmg', mul: 0.1 }),
      T('f6', 'Drums and Colours', 4, 'Lion Banner recovers 8 sec sooner per rank.', { on: 'colours', key: 'cool', add: -8 }),
    ] },
    { name: 'Bulwark', icon: 4, list: [
      T('p1', 'Weathered', 3, '+8% armor per rank.', { stat: 'armor', mul: 0.08 }),
      T('p2', 'Unbent', 3, '+4% health per rank.', { stat: 'health', mul: 0.04 }),
      T('p3', 'Concussive Bash', 2, 'Boss Blow stuns 0.5 sec longer per rank.', { on: 'bash', key: 'stun', add: 0.5 }),
      T('p4', 'Hold the Line', 3, 'Unbroken Guard recovers 10 sec sooner per rank.', { on: 'wall', key: 'cool', add: -10 }),
      T('p5', 'Old Oak', 5, '+3% health per rank.', { stat: 'health', mul: 0.03 }),
      T('p6', 'Sworn', 4, 'Hearth Oath recovers 10 sec sooner per rank.', { on: 'oath', key: 'cool', add: -10 }),
    ] },
  ],
  [
    { name: 'Longbow', icon: 1, list: [
      T('m1', 'Sure Aim', 3, '+2% critical chance per rank.', { stat: 'crit', add: 2 }),
      T('m2', 'Steady Aim', 3, 'Hawk Shot deals 8% more damage per rank.', { on: 'aimed', key: 'dmg', mul: 0.08 }),
      T('m3', 'Hailfall', 3, 'Twin Volley deals 12% more damage per rank.', { on: 'multi', key: 'dmg', mul: 0.12 }),
      T('m4', 'Quickdraw', 2, 'Hawk Shot draws 0.25 sec faster per rank.', { on: 'aimed', key: 'cast', add: -0.25 }),
      T('m5', 'Barbed Points', 5, 'True Flight deals 8% more damage per rank.', { on: 'flight', key: 'dmg', mul: 0.08 }),
      T('m6', 'Storm Season', 4, 'Thunderstring deals 8% more damage per rank.', { on: 'thunderstring', key: 'dmg', mul: 0.08 }),
    ] },
    { name: 'Beastbond', icon: 7, list: [
      T('b1', 'Pack Leader', 3, 'Your pet deals 12% more damage per rank.', { on: 'pet', key: 'dmg', mul: 0.12 }),
      T('b2', 'Winter Coat', 3, 'Your pet has 15% more health per rank.', { on: 'pet', key: 'health', mul: 0.15 }),
      T('b3', 'One Heart', 2, 'Field Dressing recovers 4 sec sooner per rank.', { on: 'mend', key: 'cool', add: -4 }),
      T('b4', 'Wild Heart', 3, '+4% power per rank.', { stat: 'power', mul: 0.04 }),
      T('b5', 'Old Friends', 5, 'Your pet deals 8% more damage per rank.', { on: 'pet', key: 'dmg', mul: 0.08 }),
      T('b6', 'Two Fingers', 4, 'Whistle the Pack recovers 6 sec sooner per rank.', { on: 'whistle', key: 'cool', add: -6 }),
    ] },
    { name: 'Wayfarer', icon: 6, list: [
      T('s1', 'Toughened', 3, '+4% health per rank.', { stat: 'health', mul: 0.04 }),
      T('s2', 'Viper’s Kiss', 3, 'Adder’s Bite deals 12% more damage per rank.', { on: 'sting', key: 'dot', mul: 0.12 }),
      T('s3', 'Trapper', 2, 'Frost Snare holds 1 sec longer per rank.', { on: 'trap', key: 'root', add: 1 }),
      T('s4', 'Fleet of Foot', 2, 'Run 5% faster per rank.', { stat: 'speed', add: 5 }),
      T('s5', 'Weather Eye', 5, 'Black Rain deals 8% more damage per rank.', { on: 'rain', key: 'dmg', mul: 0.08 }),
      T('s6', 'Reader of Tracks', 4, 'Marked Quarry recovers 3 sec sooner per rank.', { on: 'quarry', key: 'cool', add: -3 }),
    ] },
  ],
  [
    { name: 'Ember', icon: 5, list: [
      T('i1', 'Kindling', 3, 'Firebolt deals 7% more damage per rank.', { on: 'firebolt', key: 'dmg', mul: 0.07 }),
      T('i2', 'Pyromancy', 3, '+2% critical chance per rank.', { stat: 'crit', add: 2 }),
      T('i3', 'Wildfire', 3, 'Cinderburst burns for 25% more per rank.', { on: 'blast', key: 'dot', mul: 0.25 }),
      T('i4', 'Tinderheart', 2, 'Cinderburst recovers 1 sec sooner per rank.', { on: 'blast', key: 'cool', add: -1 }),
      T('i5', 'Slow Burn', 5, 'Creeping Flame burns for 10% more per rank.', { on: 'creep', key: 'dot', mul: 0.1 }),
      T('i6', 'Long Tail', 4, 'Tail of the Comet deals 8% more damage per rank.', { on: 'comet', key: 'dmg', mul: 0.08 }),
    ] },
    { name: 'Rime', icon: 2, list: [
      T('r1', 'Ice Skin', 3, '+10% armor per rank.', { stat: 'armor', mul: 0.1 }),
      T('r2', 'Black Ice', 2, 'Winter’s Ring holds 1 sec longer per rank.', { on: 'nova', key: 'root', add: 1 }),
      T('r3', 'Sudden Frost', 3, 'Winter’s Ring recovers 2 sec sooner per rank.', { on: 'nova', key: 'cool', add: -2 }),
      T('r4', 'Glacial Heart', 3, '+4% health per rank.', { stat: 'health', mul: 0.04 }),
      T('r5', 'Splinters', 5, 'Rime Lance deals 8% more damage per rank.', { on: 'lance', key: 'dmg', mul: 0.08 }),
      T('r6', 'Winter Within', 4, '+3% health per rank.', { stat: 'health', mul: 0.03 }),
    ] },
    { name: 'Star', icon: 7, list: [
      T('n1', 'Deep Mind', 3, '+6% mana per rank.', { stat: 'mana', mul: 0.06 }),
      T('n2', 'Star Focus', 3, 'Falling Stars deal 10% more damage per rank.', { on: 'starfall', key: 'dmg', mul: 0.1 }),
      T('n3', 'Swift Thought', 3, '+3% casting speed per rank.', { stat: 'haste', add: 3 }),
      T('n4', 'Prismatic Shell', 3, 'Star Barrier absorbs 5% more of your health per rank.', { on: 'barrier', key: 'shield', add: 0.05 }),
      T('n5', 'Open Sky', 5, '+2% power per rank.', { stat: 'power', mul: 0.02 }),
      T('n6', 'Moonstruck', 4, 'Draught of Moonlight recovers 6 sec sooner per rank.', { on: 'moonlight', key: 'cool', add: -6 }),
    ] },
  ],
  [
    { name: 'Dawn', icon: 3, list: [
      T('d1', 'Radiance', 3, 'Sunray deals 7% more damage per rank.', { on: 'sunray', key: 'dmg', mul: 0.07 }),
      T('d2', 'Zeal', 3, '+2% critical chance per rank.', { stat: 'crit', add: 2 }),
      T('d3', 'Burning Creed', 3, 'Searing Word deals 12% more damage per rank.', { on: 'word', key: 'dot', mul: 0.12 }),
      T('d4', 'Daybreak', 3, '+4% power per rank.', { stat: 'power', mul: 0.04 }),
      T('d5', 'High Summer', 5, 'Noonfall deals 8% more damage per rank.', { on: 'noon', key: 'dmg', mul: 0.08 }),
      T('d6', 'First Light', 4, '+2% power per rank.', { stat: 'power', mul: 0.02 }),
    ] },
    { name: 'Mercy', icon: 6, list: [
      T('h1', 'Gentle Hands', 3, 'Mending heals 4% more health per rank.', { on: 'restore', key: 'heal', add: 0.04 }),
      T('h2', 'Still Water', 3, '+6% mana per rank.', { stat: 'mana', mul: 0.06 }),
      T('h3', 'Quick Prayer', 2, 'Mending is 0.3 sec faster per rank.', { on: 'restore', key: 'cast', add: -0.3 }),
      T('h4', 'Overflowing Life', 3, 'Renewal heals 6% more health per rank.', { on: 'renew', key: 'hot', mul: 0.15 }),
      T('h5', 'Full Voices', 5, 'Dawn Choir heals 2% more health per rank.', { on: 'choir', key: 'heal', add: 0.02 }),
      T('h6', 'Twice Given', 4, 'Second Dawn recovers 12 sec sooner per rank.', { on: 'seconddawn', key: 'cool', add: -12 }),
    ] },
    { name: 'Aegis', icon: 4, list: [
      T('w1', 'Blessed Mail', 3, '+8% armor per rank.', { stat: 'armor', mul: 0.08 }),
      T('w2', 'Sunforged', 3, 'Sun Ward absorbs 4% more health per rank.', { on: 'ward', key: 'shield', add: 0.04 }),
      T('w3', 'Righteous Weight', 2, 'Hammer of Dawn recovers 3 sec sooner per rank.', { on: 'hammer', key: 'cool', add: -3 }),
      T('w4', 'Steadfast', 3, '+4% health per rank.', { stat: 'health', mul: 0.04 }),
      T('w5', 'Answered', 5, 'Morning’s Answer returns 10% more of its harm as health per rank.', { on: 'answer', key: 'leech', add: 0.1 }),
      T('w6', 'Wider Wings', 4, 'Wings of Morning recovers 6 sec sooner per rank.', { on: 'wings', key: 'cool', add: -6 }),
    ] },
  ],
];
export const talentPoints = (level) => Math.max(0, level - 3);
export const spent = (p, tree) =>
  (tree ? [tree] : talents[p.job]).reduce(
    (n, t) => n + t.list.reduce((m, talent) => m + (p.talents[talent.id] || 0), 0),
    0,
  );
export function canLearn(p, tree, row) {
  const t = tree.list[row];
  if ((p.talents[t.id] || 0) >= t.max || spent(p) >= talentPoints(p.level)) return false;
  const above = tree.list.slice(0, row).reduce((n, x) => n + (p.talents[x.id] || 0), 0);
  return above >= row * 2;
}
export const talentList = talents.map((trees) => trees.flatMap((t) => t.list));
export function validTalents(p) {
  const known = new Map(talentList[p.job].map((t) => [t.id, t]));
  for (const [id, rank] of Object.entries(p.talents))
    if (!known.has(id) || !Number.isInteger(rank) || rank < 1 || rank > known.get(id).max) return false;
  if (spent(p) > talentPoints(p.level)) return false;
  return talents[p.job].every((tree) =>
    tree.list.every(
      (t, row) =>
        !p.talents[t.id] ||
        tree.list.slice(0, row).reduce((n, x) => n + (p.talents[x.id] || 0), 0) >= row * 2,
    ),
  );
}
// Read an ability with this hero's rank and talents applied.
export function tuned(p, id) {
  const a = { ...abilities[id] },
    more = rankOf(id, p.level) - 1;
  if (more > 0) {
    const [key, by] = a.rise;
    if (key === 'dot' || key === 'dmg') {
      if (a.dmg) a.dmg *= 1 + by * more;
      if (a.dot) a.dot = { ...a.dot, coef: a.dot.coef * (1 + by * more) };
    } else if (key === 'hot') a.hot = { ...a.hot, pct: a.hot.pct + by * more };
    else a[key] += by * more;
  }
  for (const t of talentList[p.job]) {
    const rank = p.talents[t.id];
    if (!rank || t.on !== id) continue;
    if (t.key === 'dot') a.dot = { ...a.dot, coef: a.dot.coef * (1 + t.mul * rank) };
    else if (t.key === 'hot') a.hot = { ...a.hot, pct: a.hot.pct * (1 + t.mul * rank) };
    else a[t.key] = (a[t.key] || 0) * (1 + (t.mul || 0) * rank) + (t.add || 0) * rank;
  }
  return a;
}
export const tuning = (p, on, key) =>
  talentList[p.job].reduce(
    (n, t) => (t.on === on && t.key === key ? n + t.mul * (p.talents[t.id] || 0) : n),
    1,
  );
const percent = (share = 0) => Math.round(share * 100) + '%';
export const describe = (a, power) =>
  a.text
    .replace('{dmg}', Math.round((a.dmg || 0) * power))
    .replace('{dot}', Math.round((a.dot?.coef || 0) * power))
    .replace('{hot}', percent(a.hot?.pct))
    .replace('{heal}', percent(a.heal))
    .replace('{shield}', percent(a.shield));
