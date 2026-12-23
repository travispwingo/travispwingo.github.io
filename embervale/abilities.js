// Every class skill is data. The simulation reads the effect fields; the interface reads name, text and icon.
//   cost/cool/cast/range   resource, seconds, seconds, metres (0 = on yourself)
//   dmg                    multiple of power          aoe/max    splash radius and target cap
//   dot/hot                spread over `time`         stun/root/hex/slow  crowd control
//   heal/shield            share of maximum health    buff       temporary stat multipliers
export const resources = [
  { name: 'Rage', color: '#c93a2c' },
  { name: 'Focus', color: '#d98b34' },
  { name: 'Mana', color: '#2b61cb' },
  { name: 'Mana', color: '#2b61cb' },
];
const all = [
  // Warrior: builds rage from blows given and taken.
  { job: 0, id: 'strike', name: 'Lionheart Blow', level: 1, cost: 15, cool: 3, range: 4, dmg: 1.5, school: 'steel', text: 'A heavy blow for {dmg} damage.' },
  { job: 0, id: 'charge', name: 'Charge', level: 2, cost: 0, cool: 12, range: 24, near: 6, dmg: 0.4, stun: 1.4, charge: true, gain: 20, school: 'steel', text: 'Rush a distant foe, stunning it for 1.4 sec and building 20 rage.' },
  { job: 0, id: 'rend', name: 'Deep Cut', level: 3, cost: 10, cool: 6, range: 4, dmg: 0.3, dot: { coef: 1.6, time: 9, every: 1.5 }, school: 'blood', text: 'Open a wound that bleeds for {dot} damage over 9 sec.' },
  { job: 0, id: 'wind', name: 'Second Wind', level: 4, cost: 0, cool: 45, range: 0, hot: { pct: 0.36, time: 9, every: 1.5 }, school: 'life', text: 'Recover 36% of your health over 9 sec.' },
  { job: 0, id: 'thunder', name: 'Quaking Stomp', level: 6, cost: 20, cool: 8, range: 0, aoe: 7, max: 6, dmg: 0.9, slow: { m: 0.55, time: 6 }, school: 'storm', text: 'Strike the earth. Foes within 7 m take {dmg} damage and are slowed for 6 sec.' },
  { job: 0, id: 'bash', name: 'Shield Bash', level: 8, cost: 10, cool: 12, range: 4, dmg: 0.6, stun: 2, interrupt: true, school: 'steel', text: 'Interrupt a spell and stun for 2 sec.' },
  { job: 0, id: 'wall', name: 'Unbroken Guard', level: 11, cost: 0, cool: 60, range: 0, buff: { taken: 0.35, time: 10 }, school: 'ward', text: 'Take 65% less damage for 10 sec.' },
  { job: 0, id: 'execute', name: 'Finishing Blow', level: 14, cost: 20, cool: 5, range: 4, dmg: 3.6, below: 0.3, school: 'blood', text: 'Finish a foe below 30% health for {dmg} damage.' },
  // Hunter: focus refills quickly.
  { job: 1, id: 'aimed', name: 'Hawk Shot', level: 1, cost: 30, cool: 3, cast: 1.2, range: 26, near: 5, dmg: 1.7, school: 'arrow', text: 'A drawn, careful shot for {dmg} damage.' },
  { job: 1, id: 'sting', name: 'Adder’s Bite', level: 2, cost: 20, cool: 4, range: 26, near: 5, dmg: 0.2, dot: { coef: 1.8, time: 12, every: 2 }, school: 'venom', text: 'Venom deals {dot} damage over 12 sec.' },
  { job: 1, id: 'mend', name: 'Field Dressing', level: 3, cost: 30, cool: 20, range: 0, heal: 0.3, pet: 0.6, school: 'life', text: 'Bind wounds: restore 30% of your health and 60% of your pet’s.' },
  { job: 1, id: 'daze', name: 'Hobbling Shot', level: 5, cost: 15, cool: 8, range: 26, dmg: 0.5, slow: { m: 0.45, time: 6 }, school: 'arrow', text: 'Slow a foe by 55% for 6 sec.' },
  { job: 1, id: 'multi', name: 'Twin Volley', level: 7, cost: 40, cool: 8, range: 26, near: 5, dmg: 0.95, aoe: 9, max: 4, school: 'arrow', text: 'Loose arrows at up to 4 clustered foes for {dmg} damage each.' },
  { job: 1, id: 'trap', name: 'Frost Snare', level: 9, cost: 20, cool: 20, range: 0, aoe: 7, max: 8, dmg: 0.3, root: 5, school: 'frost', text: 'Freeze everything within 7 m in place for 5 sec.' },
  { job: 1, id: 'leap', name: 'Springback', level: 11, cost: 0, cool: 16, range: 0, leap: -11, school: 'wind', text: 'Spring 11 m backward, out of reach.' },
  { job: 1, id: 'rapid', name: 'Quickdraw', level: 14, cost: 0, cool: 75, range: 0, buff: { haste: 1.6, time: 12 }, school: 'arrow', text: 'Shoot and cast 60% faster for 12 sec.' },
  // Mage: fragile, explosive, slippery.
  { job: 2, id: 'firebolt', name: 'Firebolt', level: 1, cost: 14, cool: 0, cast: 1.5, range: 26, dmg: 2.2, school: 'fire', text: 'Hurl fire for {dmg} damage.' },
  { job: 2, id: 'blast', name: 'Cinderburst', level: 2, cost: 20, cool: 7, range: 22, dmg: 1.7, dot: { coef: 0.8, time: 6, every: 2 }, school: 'fire', text: 'Ignite a foe instantly for {dmg} damage and a further {dot} over 6 sec.' },
  { job: 2, id: 'nova', name: 'Winter’s Ring', level: 4, cost: 25, cool: 18, range: 0, aoe: 8, max: 8, dmg: 0.6, root: 5, school: 'frost', text: 'Freeze foes within 8 m for 5 sec.' },
  { job: 2, id: 'barrier', name: 'Star Barrier', level: 5, cost: 30, cool: 24, range: 0, shield: 0.4, time: 20, school: 'arcane', text: 'Absorb damage equal to 40% of your health.' },
  { job: 2, id: 'blink', name: 'Starstep', level: 7, cost: 15, cool: 14, range: 0, leap: 14, free: true, school: 'arcane', text: 'Step 14 m through the air, breaking snares.' },
  { job: 2, id: 'counter', name: 'Hush', level: 9, cost: 10, cool: 18, range: 26, stun: 2, interrupt: true, dmg: 0.2, school: 'arcane', text: 'Unravel a spell and silence its caster for 2 sec.' },
  { job: 2, id: 'starfall', name: 'Starfall', level: 11, cost: 45, cool: 12, range: 26, aoe: 7, max: 10, dmg: 0.85, channel: 5, cast: 3.5, school: 'arcane', text: 'Call five waves of falling stars, each dealing {dmg} damage to foes within 7 m.' },
  { job: 2, id: 'hex', name: 'Hex: Hare', level: 14, cost: 25, cool: 12, cast: 1.4, range: 24, hex: 14, school: 'arcane', text: 'Turn a foe into a harmless hare for 14 sec. Damage breaks the hex. Bosses resist.' },
  // Cleric: durable light, best friend of any party.
  { job: 3, id: 'sunray', name: 'Sunray', level: 1, cost: 12, cool: 0, cast: 1.5, range: 24, dmg: 1.95, school: 'light', text: 'Sear a foe with dawnlight for {dmg} damage.' },
  { job: 3, id: 'restore', name: 'Restoration', level: 1, cost: 26, cool: 4, cast: 1.8, range: 30, friend: true, heal: 0.42, school: 'light', text: 'Heal an ally for 42% of maximum health.' },
  { job: 3, id: 'word', name: 'Searing Word', level: 3, cost: 16, cool: 6, range: 24, dmg: 0.4, dot: { coef: 2.2, time: 12, every: 2 }, school: 'light', text: 'Brand a foe for {dot} damage over 12 sec.' },
  { job: 3, id: 'ward', name: 'Sun Ward', level: 5, cost: 24, cool: 14, range: 30, friend: true, shield: 0.3, time: 20, school: 'ward', text: 'Shield an ally for 30% of maximum health.' },
  { job: 3, id: 'renew', name: 'Renewal', level: 7, cost: 18, cool: 6, range: 30, friend: true, hot: { pct: 0.4, time: 12, every: 2 }, school: 'life', text: 'Heal an ally for 40% of maximum health over 12 sec.' },
  { job: 3, id: 'hammer', name: 'Hammer of Dawn', level: 9, cost: 15, cool: 16, range: 14, dmg: 0.8, stun: 2.5, interrupt: true, school: 'light', text: 'Interrupt and stun a foe for 2.5 sec.' },
  { job: 3, id: 'bless', name: 'Morning Blessing', level: 11, cost: 30, cool: 45, range: 0, party: true, buff: { power: 1.2, time: 20 }, school: 'light', text: 'You and your party deal 20% more damage for 20 sec.' },
  { job: 3, id: 'hallow', name: 'Hallowed Ground', level: 14, cost: 40, cool: 14, range: 0, aoe: 8, max: 10, dmg: 0.6, channel: 5, cast: 4, mend: 0.05, school: 'light', text: 'Channel holy fire. Each of five waves deals {dmg} damage within 8 m and heals your party.' },
];
export const abilities = Object.fromEntries(all.map((a) => [a.id, a]));
export const spellbook = [0, 1, 2, 3].map((job) => all.filter((a) => a.job === job));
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
    { name: 'Arms', icon: 0, list: [
      T('a1', 'Keen Edge', 3, '+2% critical chance per rank.', { stat: 'crit', add: 2 }),
      T('a2', 'Open Veins', 3, 'Deep Cut deals 15% more damage per rank.', { on: 'rend', key: 'dot', mul: 0.15 }),
      T('a3', 'Mighty Swing', 3, 'Lionheart Blow deals 10% more damage per rank.', { on: 'strike', key: 'dmg', mul: 0.1 }),
      T('a4', 'Headsman', 2, 'Finishing Blow works 5% earlier per rank and refunds rage on a kill.', { on: 'execute', key: 'below', add: 0.05 }),
    ] },
    { name: 'Fury', icon: 5, list: [
      T('f1', 'Bloodlust', 3, '+3% attack speed per rank.', { stat: 'haste', add: 3 }),
      T('f2', 'Rolling Thunder', 3, 'Quaking Stomp deals 15% more damage per rank.', { on: 'thunder', key: 'dmg', mul: 0.15 }),
      T('f3', 'Long Stride', 2, 'Charge recovers 3 sec sooner per rank.', { on: 'charge', key: 'cool', add: -3 }),
      T('f4', 'Warmonger', 3, '+4% power per rank.', { stat: 'power', mul: 0.04 }),
    ] },
    { name: 'Bulwark', icon: 4, list: [
      T('p1', 'Toughness', 3, '+8% armor per rank.', { stat: 'armor', mul: 0.08 }),
      T('p2', 'Iron Will', 3, '+4% health per rank.', { stat: 'health', mul: 0.04 }),
      T('p3', 'Concussive Bash', 2, 'Shield Bash stuns 0.5 sec longer per rank.', { on: 'bash', key: 'stun', add: 0.5 }),
      T('p4', 'Hold the Line', 3, 'Unbroken Guard recovers 10 sec sooner per rank.', { on: 'wall', key: 'cool', add: -10 }),
    ] },
  ],
  [
    { name: 'Marksman', icon: 1, list: [
      T('m1', 'Lethal Shots', 3, '+2% critical chance per rank.', { stat: 'crit', add: 2 }),
      T('m2', 'Steady Aim', 3, 'Hawk Shot deals 8% more damage per rank.', { on: 'aimed', key: 'dmg', mul: 0.08 }),
      T('m3', 'Barrage', 3, 'Twin Volley deals 12% more damage per rank.', { on: 'multi', key: 'dmg', mul: 0.12 }),
      T('m4', 'Quickdraw', 2, 'Hawk Shot draws 0.25 sec faster per rank.', { on: 'aimed', key: 'cast', add: -0.25 }),
    ] },
    { name: 'Beastbond', icon: 7, list: [
      T('b1', 'Pack Leader', 3, 'Your pet deals 12% more damage per rank.', { on: 'pet', key: 'dmg', mul: 0.12 }),
      T('b2', 'Thick Hide', 3, 'Your pet has 15% more health per rank.', { on: 'pet', key: 'health', mul: 0.15 }),
      T('b3', 'Kindred Spirit', 2, 'Field Dressing recovers 4 sec sooner per rank.', { on: 'mend', key: 'cool', add: -4 }),
      T('b4', 'Wild Heart', 3, '+4% power per rank.', { stat: 'power', mul: 0.04 }),
    ] },
    { name: 'Survival', icon: 6, list: [
      T('s1', 'Toughened', 3, '+4% health per rank.', { stat: 'health', mul: 0.04 }),
      T('s2', 'Viper’s Kiss', 3, 'Adder’s Bite deals 12% more damage per rank.', { on: 'sting', key: 'dot', mul: 0.12 }),
      T('s3', 'Trapper', 2, 'Frost Snare holds 1 sec longer per rank.', { on: 'trap', key: 'root', add: 1 }),
      T('s4', 'Fleet of Foot', 2, 'Run 5% faster per rank.', { stat: 'speed', add: 5 }),
    ] },
  ],
  [
    { name: 'Fire', icon: 5, list: [
      T('i1', 'Kindling', 3, 'Firebolt deals 7% more damage per rank.', { on: 'firebolt', key: 'dmg', mul: 0.07 }),
      T('i2', 'Pyromancy', 3, '+2% critical chance per rank.', { stat: 'crit', add: 2 }),
      T('i3', 'Wildfire', 3, 'Cinderburst burns for 25% more per rank.', { on: 'blast', key: 'dot', mul: 0.25 }),
      T('i4', 'Combustion', 2, 'Cinderburst recovers 1 sec sooner per rank.', { on: 'blast', key: 'cool', add: -1 }),
    ] },
    { name: 'Frost', icon: 2, list: [
      T('r1', 'Ice Skin', 3, '+10% armor per rank.', { stat: 'armor', mul: 0.1 }),
      T('r2', 'Deep Freeze', 2, 'Winter’s Ring holds 1 sec longer per rank.', { on: 'nova', key: 'root', add: 1 }),
      T('r3', 'Sudden Frost', 3, 'Winter’s Ring recovers 2 sec sooner per rank.', { on: 'nova', key: 'cool', add: -2 }),
      T('r4', 'Glacial Heart', 3, '+4% health per rank.', { stat: 'health', mul: 0.04 }),
    ] },
    { name: 'Arcane', icon: 7, list: [
      T('n1', 'Deep Mind', 3, '+6% mana per rank.', { stat: 'mana', mul: 0.06 }),
      T('n2', 'Star Focus', 3, 'Starfall deals 10% more damage per rank.', { on: 'starfall', key: 'dmg', mul: 0.1 }),
      T('n3', 'Swift Thought', 3, '+3% casting speed per rank.', { stat: 'haste', add: 3 }),
      T('n4', 'Prismatic Shell', 3, 'Star Barrier absorbs 5% more of your health per rank.', { on: 'barrier', key: 'shield', add: 0.05 }),
    ] },
  ],
  [
    { name: 'Dawn', icon: 3, list: [
      T('d1', 'Radiance', 3, 'Sunray deals 7% more damage per rank.', { on: 'sunray', key: 'dmg', mul: 0.07 }),
      T('d2', 'Zeal', 3, '+2% critical chance per rank.', { stat: 'crit', add: 2 }),
      T('d3', 'Burning Creed', 3, 'Searing Word deals 12% more damage per rank.', { on: 'word', key: 'dot', mul: 0.12 }),
      T('d4', 'Daybreak', 3, '+4% power per rank.', { stat: 'power', mul: 0.04 }),
    ] },
    { name: 'Mercy', icon: 6, list: [
      T('h1', 'Gentle Hands', 3, 'Restoration heals 4% more health per rank.', { on: 'restore', key: 'heal', add: 0.04 }),
      T('h2', 'Meditation', 3, '+6% mana per rank.', { stat: 'mana', mul: 0.06 }),
      T('h3', 'Quick Prayer', 2, 'Restoration is 0.3 sec faster per rank.', { on: 'restore', key: 'cast', add: -0.3 }),
      T('h4', 'Overflowing Life', 3, 'Renewal heals 6% more health per rank.', { on: 'renew', key: 'hot', mul: 0.15 }),
    ] },
    { name: 'Aegis', icon: 4, list: [
      T('w1', 'Blessed Mail', 3, '+8% armor per rank.', { stat: 'armor', mul: 0.08 }),
      T('w2', 'Sunforged', 3, 'Sun Ward absorbs 4% more health per rank.', { on: 'ward', key: 'shield', add: 0.04 }),
      T('w3', 'Righteous Weight', 2, 'Hammer of Dawn recovers 3 sec sooner per rank.', { on: 'hammer', key: 'cool', add: -3 }),
      T('w4', 'Steadfast', 3, '+4% health per rank.', { stat: 'health', mul: 0.04 }),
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
// Read an ability with this hero's talents applied.
export function tuned(p, id) {
  const a = { ...abilities[id] };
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
export const describe = (a, power) =>
  a.text
    .replace('{dmg}', Math.round((a.dmg || 0) * power))
    .replace('{dot}', Math.round((a.dot?.coef || 0) * power));
