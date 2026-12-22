// Creatures are data. `model` names a factory in creatures.js, or 'person' for a humanoid with race, job and look.
// hp/dmg multiply the level curve. `moves` are special attacks with a cooldown and, usually, a cast the player can read.
//   bolt    ranged spell at the target            slam    telegraphed circle, dodge by leaving it
//   heal    mends itself or a friend              dot     lingering wound or poison
//   summon  calls helpers                         rage    hits faster and harder for a while
//   pounce  leaps to a distant target             breath  telegraphed cone in front
const m = (name, kind, cast, cool, extra) => ({ name, kind, cast, cool, ...extra });
const claw = m('Rending Claw', 'dot', 0, 9, { dmg: 1.4, time: 6, school: 'blood' });
const venom = m('Venom Spit', 'dot', 1.2, 10, { dmg: 1.8, time: 8, range: 14, school: 'venom' });
const howl = m('Blood Howl', 'rage', 1, 18, { time: 7, school: 'blood' });
const mending = m('Dark Mending', 'heal', 2.2, 14, { pct: 0.3, school: 'shadow' });
const bolt = (name, school, dmg = 1.7) => m(name, 'bolt', 1.9, 6, { dmg, range: 20, school });
const slam = (name, school, r = 5, dmg = 2) => m(name, 'slam', 1.8, 11, { dmg, radius: r, school });
export const species = {
  // Hearthvale
  boar: { name: 'Boar', model: 'Boar', type: 'beast', hp: 1, dmg: 0.9, speed: 3.8, moves: [m('Gore', 'pounce', 0, 12, { dmg: 1.2, range: 14, school: 'steel' })], plural: 'boars' },
  spider: { name: 'Thicket Spider', model: 'Thicket spider', type: 'beast', hp: 0.85, dmg: 1, speed: 4.4, moves: [venom], plural: 'thicket spiders', trophy: 'Spider silk' },
  redcap: { name: 'Redhand Bandit', model: 'person', race: 0, job: 0, look: 'bandit', type: 'humanoid', hp: 1, dmg: 1, speed: 4.2, moves: [m('Gut Stab', 'dot', 0, 10, { dmg: 1.2, time: 6, school: 'blood' })], plural: 'Redhand bandits' },
  redcapper: { name: 'Redhand Poacher', model: 'person', race: 1, job: 1, look: 'bandit', type: 'humanoid', hp: 0.8, dmg: 0.9, speed: 4.2, reach: 18, moves: [bolt('Barbed Arrow', 'arrow', 1.4)], plural: 'Redhand poachers' },
  redhand: { name: 'Captain Redhand', model: 'person', race: 0, job: 0, look: 'warlord', type: 'humanoid', rank: 'elite', hp: 1, dmg: 1, speed: 4.3, scale: 1.16, moves: [slam('Crimson Sweep', 'blood', 5.5), howl], loot: ['redhand'] },
  bristleback: { name: 'Old Bristleback', model: 'Boar', type: 'beast', rank: 'rare', hp: 1, dmg: 1, speed: 4.6, scale: 1.65, tint: 0x9a6a55, moves: [m('Thundering Charge', 'pounce', 1, 9, { dmg: 2, range: 18, school: 'steel' }), slam('Tusk Quake', 'storm', 5)], loot: ['tusk'] },
  // Amberwood
  wolf: { name: 'Amber Wolf', model: 'Wolf', type: 'beast', hp: 0.95, dmg: 1.05, speed: 4.9, pack: true, moves: [claw], plural: 'amber wolves' },
  bear: { name: 'Honeyback Bear', model: 'Amber bear', type: 'beast', hp: 1.45, dmg: 1.1, speed: 3.9, moves: [slam('Maul', 'steel', 3.6, 1.6)], plural: 'honeyback bears', trophy: 'Bear marrow' },
  treant: { name: 'Withered Treant', model: 'Treant', type: 'elemental', hp: 1.5, dmg: 1.05, speed: 2.8, moves: [m('Root Grasp', 'root', 1.4, 13, { time: 3, range: 16, dmg: 0.6, school: 'nature' })], plural: 'withered treants' },
  poacher: { name: 'Timber Cutter', model: 'person', race: 3, job: 0, look: 'bandit', type: 'humanoid', hp: 1.1, dmg: 1, speed: 4, moves: [m('Chop', 'dot', 0, 9, { dmg: 1.3, time: 6, school: 'blood' })], plural: 'timber cutters' },
  trapper: { name: 'Timber Trapper', model: 'person', race: 1, job: 1, look: 'bandit', woman: false, type: 'humanoid', hp: 0.85, dmg: 1, speed: 4.2, reach: 18, moves: [bolt('Hunting Shot', 'arrow', 1.5)], plural: 'timber trappers' },
  sawbones: { name: 'Foreman Sawbones', model: 'person', race: 2, job: 0, look: 'warlord', type: 'humanoid', rank: 'elite', hp: 1, dmg: 1.05, speed: 4.2, scale: 1.16, moves: [slam('Timber!', 'nature', 6), howl], loot: ['barkhide'] },
  grimjaw: { name: 'Grimjaw', model: 'Wolf', type: 'beast', rank: 'rare', hp: 1, dmg: 1.1, speed: 5.4, scale: 1.5, tint: 0x5a4a66, moves: [m('Moonleap', 'pounce', 0.6, 8, { dmg: 1.8, range: 20, school: 'shadow' }), howl], loot: ['howl'] },
  // Mistfen
  mireling: { name: 'Mireling', model: 'Mireling', type: 'beast', hp: 1, dmg: 1, speed: 4, moves: [bolt('Bog Spit', 'nature', 1.4)], plural: 'mirelings' },
  crocolisk: { name: 'Marsh Snapjaw', model: 'Crocolisk', type: 'beast', hp: 1.35, dmg: 1.1, speed: 3.7, moves: [m('Death Roll', 'dot', 0.8, 11, { dmg: 2, time: 6, school: 'blood' })], plural: 'marsh snapjaws', trophy: 'Snapjaw scale' },
  wisp: { name: 'Drowned Wisp', model: 'Wisp', type: 'elemental', hp: 0.75, dmg: 1.05, speed: 4.6, reach: 16, moves: [bolt('Ghostlight', 'frost', 1.8)], plural: 'drowned wisps' },
  fenwitch: { name: 'Fen Witch', model: 'person', race: 1, job: 2, look: 'cultist', type: 'humanoid', hp: 0.85, dmg: 0.9, speed: 4, reach: 18, moves: [bolt('Hexbolt', 'shadow'), mending], plural: 'fen witches' },
  fenbrute: { name: 'Fen Bruiser', model: 'person', race: 2, job: 0, look: 'bandit', type: 'humanoid', hp: 1.2, dmg: 1.1, speed: 4, moves: [m('Skullcrack', 'stun', 0.9, 14, { time: 1.4, dmg: 1.1, school: 'steel' })], plural: 'fen bruisers' },
  fenmother: { name: 'The Fen Mother', model: 'person', race: 2, job: 2, look: 'cultist', woman: true, type: 'humanoid', rank: 'elite', hp: 1, dmg: 1, speed: 4, scale: 1.18, reach: 18, moves: [bolt('Wither', 'shadow', 2), mending, m('Call the Drowned', 'summon', 2, 26, { who: 'wisp', count: 2, school: 'frost' })], loot: ['witch'] },
  weedmaw: { name: 'Old Weedmaw', model: 'Crocolisk', type: 'beast', rank: 'rare', hp: 1.1, dmg: 1.1, speed: 4, scale: 1.7, tint: 0x5c8f5a, moves: [m('Death Roll', 'dot', 0.8, 9, { dmg: 2.4, time: 6, school: 'blood' }), slam('Tail Sweep', 'steel', 6)], loot: ['weed'] },
  // The Ash March
  scorpid: { name: 'Scorpid', model: 'Scorpid', type: 'beast', hp: 1.05, dmg: 1, speed: 4.2, moves: [m('Barbed Sting', 'dot', 0, 9, { dmg: 1.7, time: 8, school: 'venom' })], plural: 'scorpids' },
  imp: { name: 'Cinder Imp', model: 'Cinder imp', type: 'elemental', hp: 0.75, dmg: 1, speed: 5, reach: 16, moves: [bolt('Firespit', 'fire', 1.6)], plural: 'cinder imps', trophy: 'Smouldering horn' },
  elemental: { name: 'Living Flame', model: 'Fire elemental', type: 'elemental', hp: 1.3, dmg: 1.1, speed: 3.9, moves: [slam('Flame Burst', 'fire', 5)], plural: 'living flames' },
  raider: { name: 'Ash Raider', model: 'person', race: 2, job: 0, look: 'raider', type: 'humanoid', hp: 1.1, dmg: 1.05, speed: 4.4, moves: [howl], plural: 'ash raiders' },
  pyromancer: { name: 'Ash Pyromancer', model: 'person', race: 0, job: 2, look: 'raider', woman: true, type: 'humanoid', hp: 0.85, dmg: 0.95, speed: 4, reach: 18, moves: [bolt('Fireball', 'fire', 1.9)], plural: 'ash pyromancers' },
  warlord: { name: 'Warlord Gorrath', model: 'person', race: 2, job: 0, look: 'warlord', type: 'humanoid', rank: 'elite', hp: 1.1, dmg: 1.05, speed: 4.4, scale: 1.24, moves: [slam('Earthsplitter', 'fire', 6.5), howl, m('To Arms!', 'summon', 1.6, 30, { who: 'raider', count: 1, school: 'blood' })], loot: ['warlord'] },
  skarrax: { name: 'Skarrax the Red Sting', model: 'Scorpid', type: 'beast', rank: 'rare', hp: 1.1, dmg: 1.05, speed: 4.6, scale: 1.6, tint: 0xd8402c, moves: [m('Molten Venom', 'dot', 1.2, 8, { dmg: 2.6, time: 8, range: 16, school: 'fire' }), slam('Burrow Quake', 'storm', 6)], loot: ['stinger'] },
  // Violet Reach
  shade: { name: 'Shade', model: 'Shade', type: 'undead', hp: 0.95, dmg: 1.05, speed: 4.3, moves: [bolt('Shadow Lash', 'shadow', 1.5)], plural: 'shades' },
  golem: { name: 'Geode Golem', model: 'Crystal golem', type: 'elemental', hp: 1.6, dmg: 1.1, speed: 3, moves: [slam('Shatterfist', 'arcane', 5)], plural: 'geode golems', trophy: 'Resonant shard' },
  moth: { name: 'Gloom Moth', model: 'Moon moth', type: 'beast', hp: 0.8, dmg: 1, speed: 4.8, moves: [m('Lulling Dust', 'root', 1.4, 14, { time: 2.6, range: 14, dmg: 0.6, school: 'arcane' })], plural: 'gloom moths' },
  cultist: { name: 'Violet Cultist', model: 'person', race: 1, job: 2, look: 'cultist', type: 'humanoid', hp: 0.9, dmg: 0.95, speed: 4, reach: 18, moves: [bolt('Umbral Bolt', 'shadow'), mending], plural: 'violet cultists' },
  zealot: { name: 'Violet Zealot', model: 'person', race: 0, job: 3, look: 'cultist', type: 'humanoid', hp: 1.1, dmg: 1.05, speed: 4.3, moves: [m('Zeal', 'rage', 0.8, 16, { time: 7, school: 'arcane' })], plural: 'violet zealots' },
  prophet: { name: 'The Unblinking Prophet', model: 'person', race: 1, job: 3, look: 'cultist', woman: false, type: 'humanoid', rank: 'elite', hp: 1.05, dmg: 1.05, speed: 4, scale: 1.2, reach: 18, moves: [bolt('Gaze Beyond', 'arcane', 2.1), mending, slam('Eye Opens', 'shadow', 6.5)], loot: ['prophet'] },
  umbriel: { name: 'Umbriel', model: 'Shade', type: 'undead', rank: 'rare', hp: 1, dmg: 1.1, speed: 4.6, scale: 1.55, tint: 0xb088ff, moves: [bolt('Stolen Hour', 'shadow', 2), m('Night’s Embrace', 'root', 1.2, 12, { time: 3, range: 18, dmg: 1, school: 'shadow' })], loot: ['umbra'] },
  // Frostcrown
  giant: { name: 'Ice Giant', model: 'Ice giant', type: 'giant', hp: 1.45, dmg: 1.12, speed: 3.6, moves: [slam('Boulder Fist', 'frost', 5)], plural: 'ice giants' },
  leopard: { name: 'Snow Leopard', model: 'Snow leopard', type: 'beast', hp: 0.95, dmg: 1.12, speed: 5.2, moves: [m('Pounce', 'pounce', 0, 11, { dmg: 1.5, range: 18, school: 'steel' }), claw], plural: 'snow leopards', trophy: 'Winter pelt' },
  wraith: { name: 'Frost Wraith', model: 'Frost wraith', type: 'undead', hp: 0.9, dmg: 1.08, speed: 4.4, reach: 16, moves: [bolt('Chill Grasp', 'frost', 1.7)], plural: 'frost wraiths' },
  frostbound: { name: 'Frostbound Reaver', model: 'person', race: 3, job: 0, look: 'frost', type: 'humanoid', hp: 1.15, dmg: 1.08, speed: 4.3, moves: [howl], plural: 'frostbound reavers' },
  frostseer: { name: 'Frostbound Seer', model: 'person', race: 1, job: 2, look: 'frost', type: 'humanoid', hp: 0.88, dmg: 1, speed: 4, reach: 18, moves: [bolt('Ice Lance', 'frost', 1.9), mending], plural: 'frostbound seers' },
  thane: { name: 'Thane Isvald', model: 'person', race: 3, job: 0, look: 'frost', type: 'humanoid', rank: 'elite', hp: 1.1, dmg: 1.05, speed: 4.4, scale: 1.3, moves: [slam('Avalanche', 'frost', 6.5), howl, m('Rally', 'summon', 1.6, 30, { who: 'frostbound', count: 1, school: 'frost' })], loot: ['icevein'] },
  hrimgar: { name: 'Hrimgar', model: 'Ice giant', type: 'giant', rank: 'rare', hp: 1.15, dmg: 1.05, speed: 3.9, scale: 1.45, tint: 0x8fd0ff, moves: [slam('Glacier’s Fall', 'frost', 7), m('Boulder Toss', 'bolt', 1.6, 9, { dmg: 2.1, range: 24, school: 'frost' })], loot: ['rime'] },
  vyrnath: { name: 'Vyrnath the Winterwyrm', model: 'Dragon', type: 'dragon', rank: 'world', hp: 1, dmg: 1, speed: 4.6, scale: 2.2, moves: [m('Frost Breath', 'breath', 2.2, 11, { dmg: 2.8, radius: 15, arc: 0.55, school: 'frost' }), slam('Wing Buffet', 'wind', 9, 1.8), m('Brood Call', 'summon', 2, 34, { who: 'wraith', count: 2, school: 'frost' })], loot: ['wyrmscale', 'wyrmeye', 'wyrmweapon'] },
  // Hollow Barrow
  skeleton: { name: 'Barrow Guard', model: 'Skeleton', type: 'undead', hp: 1.05, dmg: 1, speed: 4, moves: [m('Bone Cleave', 'dot', 0, 9, { dmg: 1.2, time: 6, school: 'blood' })], plural: 'barrow guards' },
  boneseer: { name: 'Bone Seer', model: 'Bone mage', type: 'undead', hp: 0.8, dmg: 1, speed: 3.8, reach: 18, moves: [bolt('Grave Bolt', 'shadow'), mending], plural: 'bone seers' },
  ghoul: { name: 'Barrow Ghoul', model: 'Ghoul', type: 'undead', hp: 0.95, dmg: 1.1, speed: 5, moves: [claw], plural: 'barrow ghouls' },
  gravewarden: { name: 'Gravewarden Morth', model: 'Skeleton', type: 'undead', rank: 'boss', hp: 0.8, dmg: 0.95, speed: 4.1, scale: 1.55, moves: [slam('Tomb Slam', 'shadow', 6.5), m('Raise Dead', 'summon', 2, 26, { who: 'ghoul', count: 2, school: 'shadow' })], loot: ['gravewrap'], cry: 'The barrow keeps what it is given!' },
  mourner: { name: 'The Lantern Widow', model: 'Bone mage', type: 'undead', rank: 'boss', hp: 0.82, dmg: 0.95, speed: 4, scale: 1.45, reach: 18, moves: [bolt('Wailing Light', 'frost', 2), slam('Grief Unbound', 'shadow', 7), mending], loot: ['lantern'], cry: 'Have you seen my husband? He wore a crown.' },
  hollowking: { name: 'The Hollow King', model: 'Lich king', type: 'undead', rank: 'boss', hp: 1.15, dmg: 1, speed: 4.2, scale: 1.25, moves: [slam('Royal Decree', 'shadow', 8, 2.2), bolt('Crownfire', 'fire', 2), m('Court of Bones', 'summon', 2.2, 32, { who: 'skeleton', count: 2, school: 'shadow' }), m('Undying Wrath', 'rage', 1.2, 24, { time: 8, school: 'shadow' })], loot: ['bonecrown', 'kingsweapon'], cry: 'Kneel. All who rest here once refused.' },
  // The Ember Forge
  slagling: { name: 'Slagling', model: 'Cinder imp', type: 'elemental', hp: 0.85, dmg: 1, speed: 5, tint: 0x8a5a4a, reach: 14, moves: [bolt('Slag Toss', 'fire', 1.5)], plural: 'slaglings' },
  forgeguard: { name: 'Forge Sentinel', model: 'Crystal golem', type: 'elemental', hp: 1.3, dmg: 1.05, speed: 3.4, tint: 0xc05a2c, moves: [slam('Hammerfall', 'fire', 5)], plural: 'forge sentinels' },
  smith: { name: 'Bound Smith', model: 'person', race: 3, job: 0, look: 'raider', type: 'humanoid', hp: 1.1, dmg: 1.05, speed: 4.1, moves: [m('White-Hot Brand', 'dot', 0.6, 10, { dmg: 1.8, time: 8, school: 'fire' })], plural: 'bound smiths' },
  bellowsmaster: { name: 'Bellowsmaster Krull', model: 'person', race: 2, job: 0, look: 'warlord', type: 'humanoid', rank: 'boss', hp: 0.85, dmg: 0.95, speed: 4.3, scale: 1.5, moves: [m('Furnace Gust', 'breath', 1.9, 10, { dmg: 2.2, radius: 13, arc: 0.6, school: 'fire' }), howl], loot: ['bellows'], cry: 'More air! More fire! More YOU!' },
  slagheart: { name: 'Slagheart', model: 'Crystal golem', type: 'elemental', rank: 'boss', hp: 1, dmg: 0.95, speed: 3.4, scale: 1.7, tint: 0xe05a26, moves: [slam('Molten Core', 'fire', 8), m('Shed Slag', 'summon', 1.8, 24, { who: 'slagling', count: 3, school: 'fire' })], loot: ['slagstep'], cry: 'The mountain grinds its teeth.' },
  forgelord: { name: 'Vulkhar, Heart of the Forge', model: 'Fire elemental', type: 'elemental', rank: 'boss', hp: 1.2, dmg: 1, speed: 4.2, scale: 1.8, moves: [slam('Eruption', 'fire', 9, 2.2), m('Tongue of Flame', 'breath', 2, 13, { dmg: 2.4, radius: 14, arc: 0.55, school: 'fire' }), m('Overheat', 'rage', 1.2, 24, { time: 8, school: 'fire' })], loot: ['forgeheart', 'forgeweapon'], cry: 'I WAS OLD WHEN THE SUN WAS A SPARK.' },
  // The Pale Throne
  frozen: { name: 'Frozen Guard', model: 'Skeleton', type: 'undead', hp: 1.1, dmg: 1.05, speed: 4.1, tint: 0x9ad8ff, moves: [m('Frostbite', 'dot', 0, 9, { dmg: 1.4, time: 6, school: 'frost' })], plural: 'frozen guards' },
  icecaller: { name: 'Icecaller', model: 'Bone mage', type: 'undead', hp: 0.85, dmg: 1.02, speed: 3.9, tint: 0x9ad8ff, reach: 18, moves: [bolt('Ice Lance', 'frost'), mending], plural: 'icecallers' },
  gatekeeper: { name: 'Halvard the Gate', model: 'Ice giant', type: 'giant', rank: 'boss', hp: 0.9, dmg: 0.95, speed: 3.8, scale: 1.35, moves: [slam('Gatecrash', 'frost', 8), m('Boulder Toss', 'bolt', 1.6, 8, { dmg: 2, range: 26, school: 'frost' })], loot: ['icevein'], cry: 'None pass. None ever pass.' },
  aurora: { name: 'Aurelith', model: 'Frost wraith', type: 'undead', rank: 'boss', hp: 0.95, dmg: 0.97, speed: 4.5, scale: 1.7, reach: 18, moves: [bolt('Prism Ray', 'arcane', 2), m('Hall of Mirrors', 'summon', 2, 28, { who: 'wraith', count: 2, school: 'frost' }), slam('Shattering Light', 'arcane', 8)], loot: ['aurora'], cry: 'Look how the light bends for me.' },
  paleking: { name: 'The Pale King', model: 'Lich king', type: 'undead', rank: 'boss', hp: 1.2, dmg: 0.94, speed: 4.3, scale: 1.4, tint: 0x9fdcff, moves: [slam('Absolute Zero', 'frost', 9, 2.2), m('Winter’s Breath', 'breath', 2.1, 13, { dmg: 2.5, radius: 15, arc: 0.55, school: 'frost' }), m('Rise, My Guard', 'summon', 2.2, 36, { who: 'frozen', count: 2, school: 'frost' }), m('Long Night', 'rage', 1.2, 26, { time: 8, school: 'shadow' })], loot: ['frostking', 'wyrmweapon'], cry: 'I dreamed of summer once. I had it killed.' },
};
// Rank multipliers for health, damage and experience.
export const ranks = {
  normal: { hp: 1, dmg: 1, xp: 1, respawn: 40 },
  elite: { hp: 2.8, dmg: 1.45, xp: 3, respawn: 150 },
  rare: { hp: 3.2, dmg: 1.5, xp: 4, respawn: 420 },
  // Dungeon rank and file. Balanced for a party of three to five.
  guard: { hp: 1.7, dmg: 1.2, xp: 2, respawn: 1800 },
  boss: { hp: 9, dmg: 1.6, xp: 9, respawn: 1800 },
  world: { hp: 15, dmg: 2.4, xp: 16, respawn: 1200 },
};
// Residents of each zone: open country species, then the camp, its leader and the rare beast.
export const residents = [
  { wild: ['boar', 'boar', 'spider'], den: 'spider', camp: ['redcap', 'redcapper'], leader: 'redhand', rare: 'bristleback' },
  { wild: ['wolf', 'wolf', 'treant', 'bear'], den: 'bear', camp: ['poacher', 'trapper'], leader: 'sawbones', rare: 'grimjaw' },
  { wild: ['mireling', 'mireling', 'wisp', 'crocolisk'], den: 'crocolisk', camp: ['fenbrute', 'fenwitch'], leader: 'fenmother', rare: 'weedmaw' },
  { wild: ['scorpid', 'scorpid', 'elemental', 'imp'], den: 'imp', camp: ['raider', 'pyromancer'], leader: 'warlord', rare: 'skarrax' },
  { wild: ['shade', 'shade', 'moth', 'golem'], den: 'golem', camp: ['zealot', 'cultist'], leader: 'prophet', rare: 'umbriel' },
  { wild: ['giant', 'giant', 'wraith', 'leopard'], den: 'leopard', camp: ['frostbound', 'frostseer'], leader: 'thane', rare: 'hrimgar' },
];
export const health = (level, rank = 'normal') =>
  Math.round((62 + level * 36 + level * level * 6.2) * ranks[rank].hp);
export const blow = (level, rank = 'normal') => (5 + level * 3.6) * ranks[rank].dmg;
