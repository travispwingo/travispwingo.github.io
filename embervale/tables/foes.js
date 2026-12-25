// Creatures are data. `model` names a factory in creatures.js, or 'person' for a humanoid with race, job and
// look. hp and dmg multiply the level curve. `moves` are special attacks with a cooldown and, usually, a cast
// that the player can read.
//   bolt    ranged spell at the target            slam    telegraphed circle, dodge by leaving it
//   heal    mends itself or a friend              dot     lingering wound or poison
//   summon  calls helpers                         rage    hits faster and harder for a while
//   pounce  leaps to a distant target             breath  telegraphed cone in front
//   guard   hides behind a shield for a moment    pull    drags a distant target to its feet
// `runs` is the chance that it flees for help when badly hurt, `shield` lets it block what comes from the
// front. A `meek` one never begins a fight, and `prey` never fights at all.
const m = (name, kind, cast, cool, extra) => ({ name, kind, cast, cool, ...extra });
const claw = m('Rending Claw', 'dot', 0, 9, { dmg: 1.4, time: 6, school: 'blood' });
const venom = m('Venom Spit', 'dot', 1.2, 10, { dmg: 1.8, time: 8, range: 14, school: 'venom' });
const howl = m('Blood Howl', 'rage', 1, 18, { time: 7, school: 'blood' });
const wall = m('Closed Ranks', 'guard', 0, 20, { time: 5, school: 'steel' });
const mending = m('Dark Mending', 'heal', 2.2, 14, { pct: 0.3, school: 'shadow' });
const bolt = (name, school, dmg = 1.7) => m(name, 'bolt', 1.9, 6, { dmg, range: 20, school });
// A wider blast takes longer to gather, so that a quick pair of feet always has time to leave it.
const slam = (name, school, r = 5, dmg = 2) => m(name, 'slam', 1.1 + r * 0.2, 11, { dmg, radius: r, school });
export const species = {
  // Hearthvale
  boar: {
    name: 'Boar', model: 'Boar', type: 'beast', meek: true, hp: 1, dmg: 0.9, speed: 3.8, long: 1.8,
    moves: [m('Gore', 'pounce', 0, 12, { dmg: 1.2, range: 14, school: 'steel' })], plural: 'boars',
  },
  spider: {
    name: 'Thicket Spider', model: 'Thicket spider', type: 'beast', hp: 0.85, dmg: 1, speed: 4.4, long: 1.4,
    moves: [venom], plural: 'thicket spiders', trophy: 'Spider silk',
  },
  stag: {
    name: 'Vale Stag', model: 'Red stag', type: 'beast', meek: true, hp: 1.05, dmg: 0.9, speed: 5, long: 1.9,
    moves: [m('Antler Charge', 'pounce', 0, 13, { dmg: 1.2, range: 14, school: 'steel' })],
    plural: 'vale stags', voice: 'boar',
  },
  hawk: {
    name: 'Thistle Hawk', model: 'Hawk', type: 'beast', hp: 0.75, dmg: 0.95, speed: 5.2, long: 0.64,
    moves: [m('Stoop', 'pounce', 0, 10, { dmg: 1.2, range: 18, school: 'steel' })], plural: 'thistle hawks',
    voice: 'hawk',
  },
  redcap: {
    name: 'Redhand Bandit', model: 'person', race: 0, job: 0, look: 'bandit', type: 'humanoid', runs: 0.7,
    hp: 1, dmg: 1, speed: 4.2, long: 0.4,
    moves: [m('Gut Stab', 'dot', 0, 10, { dmg: 1.2, time: 6, school: 'blood' })], plural: 'Redhand bandits',
  },
  redcapper: {
    name: 'Redhand Poacher', model: 'person', race: 1, job: 1, look: 'bandit', type: 'humanoid', runs: 0.6,
    hp: 0.8, dmg: 0.9, speed: 4.2, long: 0.4, reach: 18, moves: [bolt('Barbed Arrow', 'arrow', 1.4)],
    plural: 'Redhand poachers',
  },
  redhand: {
    name: 'Captain Redhand', model: 'person', race: 0, job: 0, look: 'warlord', type: 'humanoid',
    rank: 'elite', hp: 1, dmg: 1, speed: 4.3, long: 0.4, scale: 1.16,
    moves: [slam('Crimson Sweep', 'blood', 5.5), howl], loot: ['redhand'],
  },
  hedgebreaker: {
    name: 'Old Hedgebreaker', model: 'Hedgebreaker', type: 'beast', rank: 'rare', hp: 1, dmg: 1, speed: 4.6,
    long: 2.9, scale: 1.65,
    moves: [
      m('Thundering Charge', 'pounce', 1, 9, { dmg: 2, range: 18, school: 'steel' }),
      slam('Tusk Quake', 'storm', 5),
    ],
    loot: ['tusk'], voice: 'boar',
  },
  // Amberwood
  wolf: {
    name: 'Amber Wolf', model: 'Wolf', type: 'beast', hp: 0.95, dmg: 1.05, speed: 4.9, long: 1.4, pack: true,
    moves: [claw], plural: 'amber wolves',
  },
  bear: {
    name: 'Honeyback Bear', model: 'Amber bear', type: 'beast', hp: 1.45, dmg: 1.1, speed: 3.9, long: 1.7,
    moves: [slam('Maul', 'steel', 3.6, 1.6)], plural: 'honeyback bears', trophy: 'Bear marrow',
  },
  rootwalker: {
    name: 'Withered Rootwalker', model: 'Rootwalker', type: 'elemental', hp: 1.5, dmg: 1.05, speed: 2.8,
    long: 1, moves: [m('Root Grasp', 'root', 1.4, 13, { time: 3, range: 16, dmg: 0.6, school: 'nature' })],
    plural: 'withered rootwalkers',
  },
  owl: {
    name: 'Duskwing Owl', model: 'Owl', type: 'beast', hp: 0.85, dmg: 1, speed: 4.8, long: 0.64,
    moves: [m('Silent Talons', 'pounce', 0, 11, { dmg: 1.3, range: 16, school: 'steel' })],
    plural: 'duskwing owls', voice: 'owl',
  },
  wasp: {
    name: 'Amber Wasp', model: 'Wasp', type: 'beast', hp: 0.75, dmg: 1, speed: 5, long: 0.91,
    moves: [m('Hot Sting', 'dot', 0, 9, { dmg: 1.4, time: 6, school: 'venom' })], plural: 'amber wasps',
    voice: 'wasp',
  },
  poacher: {
    name: 'Timber Cutter', model: 'person', race: 3, job: 0, look: 'bandit', type: 'humanoid', runs: 0.7,
    hp: 1.1, dmg: 1, speed: 4, long: 0.4,
    moves: [m('Chop', 'dot', 0, 9, { dmg: 1.3, time: 6, school: 'blood' })], plural: 'timber cutters',
  },
  trapper: {
    name: 'Timber Trapper', model: 'person', race: 1, job: 1, look: 'bandit', woman: false, type: 'humanoid',
    runs: 0.6, hp: 0.85, dmg: 1, speed: 4.2, long: 0.4, reach: 18,
    moves: [bolt('Hunting Shot', 'arrow', 1.5)], plural: 'timber trappers',
  },
  sawbones: {
    name: 'Foreman Sawbones', model: 'person', race: 2, job: 0, look: 'warlord', type: 'humanoid',
    rank: 'elite', hp: 1, dmg: 1.05, speed: 4.2, long: 0.73, scale: 1.16,
    moves: [slam('Timber!', 'nature', 6), howl], loot: ['barkhide'],
  },
  grimjaw: {
    name: 'Grimjaw', model: 'Grimjaw', type: 'beast', rank: 'rare', hp: 1, dmg: 1.1, speed: 5.4, long: 2.2,
    scale: 1.5, moves: [m('Moonleap', 'pounce', 0.6, 8, { dmg: 1.8, range: 20, school: 'shadow' }), howl],
    loot: ['howl'], voice: 'wolf',
  },
  // Mistfen
  mireling: {
    name: 'Mireling', model: 'Mireling', type: 'beast', runs: 0.8, hp: 1, dmg: 1, speed: 4, long: 1.1,
    moves: [bolt('Bog Spit', 'nature', 1.4)], plural: 'mirelings',
  },
  snapjaw: {
    name: 'Marsh Snapjaw', model: 'Snapjaw', type: 'beast', hp: 1.35, dmg: 1.1, speed: 3.7, long: 2.8,
    moves: [m('Death Roll', 'dot', 0.8, 11, { dmg: 2, time: 6, school: 'blood' })], plural: 'marsh snapjaws',
    trophy: 'Snapjaw scale',
  },
  wisp: {
    name: 'Drowned Wisp', model: 'Wisp', type: 'elemental', hp: 0.75, dmg: 1.05, speed: 4.6, long: 0.69,
    reach: 16, moves: [bolt('Ghostlight', 'frost', 1.8)], plural: 'drowned wisps',
  },
  frog: {
    name: 'Murk Frog', model: 'Murk frog', type: 'beast', hp: 1, dmg: 0.95, speed: 4, long: 0.9,
    moves: [m('Tongue Lash', 'pull', 0.6, 13, { range: 15, time: 1, dmg: 0.7, school: 'nature' })],
    plural: 'murk frogs', voice: 'mire',
  },
  peathulk: {
    name: 'Peat Hulk', model: 'Bog beast', type: 'elemental', hp: 1.45, dmg: 1.05, speed: 3, long: 0.84,
    moves: [slam('Sodden Fists', 'nature', 4.5, 1.7)], plural: 'peat hulks', voice: 'wood',
  },
  fenwitch: {
    name: 'Fen Witch', model: 'person', race: 1, job: 2, look: 'cultist', type: 'humanoid', runs: 0.5,
    hp: 0.85, dmg: 0.9, speed: 4, long: 0.4, reach: 18, moves: [bolt('Hexbolt', 'shadow'), mending],
    plural: 'fen witches',
  },
  fenbrute: {
    name: 'Fen Bruiser', model: 'person', race: 2, job: 0, look: 'bandit', type: 'humanoid', shield: true,
    runs: 0.4, hp: 1.2, dmg: 1.1, speed: 4, long: 0.6,
    moves: [m('Skullcrack', 'stun', 0.9, 14, { time: 1.4, dmg: 1.1, school: 'steel' })],
    plural: 'fen bruisers',
  },
  fenmother: {
    name: 'The Fen Mother', model: 'person', race: 2, job: 2, look: 'cultist', woman: true, type: 'humanoid',
    rank: 'elite', hp: 1, dmg: 1, speed: 4, long: 0.45, scale: 1.18, reach: 18,
    moves: [
      bolt('Wither', 'shadow', 2), mending,
      m('Call the Drowned', 'summon', 2, 30, { who: 'wisp', count: 1, school: 'frost' }),
    ],
    loot: ['witch'],
  },
  weedmaw: {
    name: 'Old Weedmaw', model: 'Weedmaw', type: 'beast', rank: 'rare', hp: 1.1, dmg: 1.1, speed: 4,
    long: 4.8, scale: 1.7,
    moves: [
      m('Death Roll', 'dot', 0.8, 9, { dmg: 2.4, time: 6, school: 'blood' }), slam('Tail Sweep', 'steel', 6),
    ],
    loot: ['weed'], voice: 'croc',
  },
  // The Ash March
  ashsting: {
    name: 'Ashsting', model: 'Ashsting', type: 'beast', hp: 1.05, dmg: 1, speed: 4.2, long: 2.2,
    moves: [m('Barbed Sting', 'dot', 0, 9, { dmg: 1.7, time: 8, school: 'venom' })], plural: 'ashstings',
  },
  imp: {
    name: 'Cinder Imp', model: 'Cinder imp', type: 'elemental', hp: 0.75, dmg: 1, speed: 5, long: 0.6,
    reach: 16, moves: [bolt('Firespit', 'fire', 1.6)], plural: 'cinder imps', trophy: 'Smouldering horn',
  },
  elemental: {
    name: 'Living Flame', model: 'Fire elemental', type: 'elemental', hp: 1.3, dmg: 1.1, speed: 3.9,
    long: 0.68, moves: [slam('Flame Burst', 'fire', 5)], plural: 'living flames',
  },
  hound: {
    name: 'Cinder Hound', model: 'Fire hound', type: 'elemental', hp: 1, dmg: 1.05, speed: 5.1, long: 1.4,
    moves: [m('Cinder Breath', 'breath', 1.4, 12, { dmg: 1.6, radius: 7, arc: 0.6, school: 'fire' })],
    plural: 'cinder hounds', voice: 'wolf',
  },
  vulture: {
    name: 'Ash Vulture', model: 'Vulture', type: 'beast', hp: 0.85, dmg: 1, speed: 4.9, long: 1.2,
    moves: [m('Carrion Hook', 'dot', 0, 9, { dmg: 1.5, time: 6, school: 'blood' })], plural: 'ash vultures',
    voice: 'hawk',
  },
  raider: {
    name: 'Ash Raider', model: 'person', race: 2, job: 0, look: 'raider', type: 'humanoid', shield: true,
    runs: 0.4, hp: 1.1, dmg: 1.05, speed: 4.4, long: 0.6, moves: [howl, wall], plural: 'ash raiders',
  },
  pyromancer: {
    name: 'Ash Pyromancer', model: 'person', race: 0, job: 2, look: 'raider', woman: true, type: 'humanoid',
    runs: 0.5, hp: 0.85, dmg: 0.95, speed: 4, long: 0.4, reach: 18, moves: [bolt('Fireball', 'fire', 1.9)],
    plural: 'ash pyromancers',
  },
  warlord: {
    name: 'Warlord Gorrath', model: 'person', race: 2, job: 0, look: 'warlord', type: 'humanoid',
    rank: 'elite', hp: 1.1, dmg: 1.05, speed: 4.4, long: 0.78, scale: 1.24,
    moves: [
      slam('Earthsplitter', 'fire', 6.5), howl,
      m('To Arms!', 'summon', 1.6, 30, { who: 'raider', count: 1, school: 'blood' }),
    ],
    loot: ['warlord'],
  },
  skarrax: {
    name: 'Skarrax the Red Sting', model: 'Skarrax', type: 'beast', rank: 'rare', hp: 1.1, dmg: 1.05,
    speed: 4.6, long: 3.5, scale: 1.6,
    moves: [
      m('Molten Venom', 'dot', 1.2, 8, { dmg: 2.6, time: 8, range: 16, school: 'fire' }),
      slam('Burrow Quake', 'storm', 6),
    ],
    loot: ['stinger'], voice: 'crawler',
  },
  // Violet Reach
  shade: {
    name: 'Shade', model: 'Shade', type: 'undead', hp: 0.95, dmg: 1.05, speed: 4.3, long: 0.38,
    moves: [bolt('Shadow Lash', 'shadow', 1.5)], plural: 'shades',
  },
  golem: {
    name: 'Geode Golem', model: 'Crystal golem', type: 'elemental', hp: 1.6, dmg: 1.1, speed: 3, long: 0.76,
    moves: [slam('Shatterfist', 'arcane', 5)], plural: 'geode golems', trophy: 'Resonant shard',
  },
  moth: {
    name: 'Gloom Moth', model: 'Moon moth', type: 'beast', hp: 0.8, dmg: 1, speed: 4.8, long: 1.2,
    moves: [m('Lulling Dust', 'root', 1.4, 14, { time: 2.6, range: 14, dmg: 0.6, school: 'arcane' })],
    plural: 'gloom moths',
  },
  shardback: {
    name: 'Shardback', model: 'Crystal spider', type: 'elemental', hp: 0.9, dmg: 1, speed: 4.3, long: 1.6,
    moves: [bolt('Splinter Spray', 'arcane', 1.5)], plural: 'shardbacks', voice: 'crawler',
  },
  gargoyle: {
    name: 'Reach Gargoyle', model: 'Gargoyle', type: 'elemental', hp: 1, dmg: 1.05, speed: 4.2, long: 0.74,
    moves: [m('Stone Dive', 'pounce', 0.6, 11, { dmg: 1.5, range: 18, school: 'steel' })],
    plural: 'gargoyles', voice: 'stone',
  },
  cultist: {
    name: 'Violet Cultist', model: 'person', race: 1, job: 2, look: 'cultist', type: 'humanoid', runs: 0.4,
    hp: 0.9, dmg: 0.95, speed: 4, long: 0.4, reach: 18, moves: [bolt('Umbral Bolt', 'shadow'), mending],
    plural: 'violet cultists',
  },
  zealot: {
    name: 'Violet Zealot', model: 'person', race: 0, job: 3, look: 'cultist', type: 'humanoid', hp: 1.1,
    dmg: 1.05, speed: 4.3, long: 0.4, moves: [m('Zeal', 'rage', 0.8, 16, { time: 7, school: 'arcane' })],
    plural: 'violet zealots',
  },
  prophet: {
    name: 'The Unblinking Prophet', model: 'person', race: 1, job: 3, look: 'cultist', woman: false,
    type: 'humanoid', rank: 'elite', hp: 1.05, dmg: 1.05, speed: 4, long: 0.4, scale: 1.2, reach: 18,
    moves: [bolt('Gaze Beyond', 'arcane', 2.1), mending, slam('Eye Opens', 'shadow', 6.5)],
    loot: ['prophet'],
  },
  umbriel: {
    name: 'Umbriel', model: 'Umbriel', type: 'undead', rank: 'rare', hp: 1, dmg: 1.1, speed: 4.6, long: 0.88,
    scale: 1.55,
    moves: [
      bolt('Stolen Hour', 'shadow', 2),
      m('Night’s Embrace', 'root', 1.2, 12, { time: 3, range: 18, dmg: 1, school: 'shadow' }),
    ],
    loot: ['umbra'], voice: 'ghost',
  },
  // Frostcrown
  giant: {
    name: 'Ice Giant', model: 'Ice giant', type: 'giant', hp: 1.45, dmg: 1.12, speed: 3.6, long: 0.87,
    moves: [slam('Boulder Fist', 'frost', 5)], plural: 'ice giants',
  },
  leopard: {
    name: 'Snow Leopard', model: 'Snow leopard', type: 'beast', hp: 0.95, dmg: 1.12, speed: 5.2, long: 1.6,
    moves: [m('Pounce', 'pounce', 0, 11, { dmg: 1.5, range: 18, school: 'steel' }), claw],
    plural: 'snow leopards', trophy: 'Winter pelt',
  },
  yeti: {
    name: 'Hoarfrost Yeti', model: 'Yeti', type: 'beast', hp: 1.35, dmg: 1.1, speed: 3.9, long: 0.82,
    moves: [slam('Snowslide', 'frost', 5, 1.8)], plural: 'hoarfrost yetis', voice: 'bear',
  },
  rimewolf: {
    name: 'Rime Wolf', model: 'Frost wolf', type: 'beast', hp: 0.95, dmg: 1.1, speed: 5.2, long: 1.5,
    pack: true, moves: [m('Rime Bite', 'dot', 0, 9, { dmg: 1.5, time: 6, school: 'frost' })],
    plural: 'rime wolves', voice: 'wolf',
  },
  wraith: {
    name: 'Frost Wraith', model: 'Frost wraith', type: 'undead', hp: 0.9, dmg: 1.08, speed: 4.4, long: 0.62,
    reach: 16, moves: [bolt('Chill Grasp', 'frost', 1.7)], plural: 'frost wraiths',
  },
  frostbound: {
    name: 'Frostbound Reaver', model: 'person', race: 3, job: 0, look: 'frost', type: 'humanoid',
    shield: true, runs: 0.3, hp: 1.15, dmg: 1.08, speed: 4.3, long: 0.4, moves: [howl, wall],
    plural: 'frostbound reavers',
  },
  frostseer: {
    name: 'Frostbound Seer', model: 'person', race: 1, job: 2, look: 'frost', type: 'humanoid', runs: 0.4,
    hp: 0.88, dmg: 1, speed: 4, long: 0.4, reach: 18, moves: [bolt('Rime Spear', 'frost', 1.9), mending],
    plural: 'frostbound seers',
  },
  thane: {
    name: 'Thane Isvald', model: 'person', race: 3, job: 0, look: 'frost', type: 'humanoid', rank: 'elite',
    hp: 1.1, dmg: 1.05, speed: 4.4, long: 0.5, scale: 1.3,
    moves: [
      slam('Avalanche', 'frost', 6.5), howl,
      m('Rally', 'summon', 1.6, 30, { who: 'frostbound', count: 1, school: 'frost' }),
    ],
    loot: ['icevein'],
  },
  hrimgar: {
    name: 'Hrimgar', model: 'Hrimgar', type: 'giant', rank: 'rare', hp: 1.15, dmg: 1.05, speed: 3.9,
    long: 1.3, scale: 1.45,
    moves: [
      slam('Glacier’s Fall', 'frost', 7),
      m('Boulder Toss', 'bolt', 1.6, 9, { dmg: 2.1, range: 24, school: 'frost' }),
    ],
    loot: ['rime'], voice: 'giant',
  },
  vyrnath: {
    name: 'Vyrnath the Winterwyrm', model: 'Dragon', type: 'dragon', rank: 'world', hp: 1, dmg: 1,
    speed: 4.6, long: 8.2, scale: 2.2,
    moves: [
      m('Winter’s Grip', 'pull', 1, 9, { range: 42, time: 4, dmg: 0.8, school: 'frost' }),
      m('Frost Breath', 'breath', 2.2, 11, { dmg: 2.8, radius: 15, arc: 0.55, school: 'frost' }),
      slam('Wing Buffet', 'wind', 9, 1.8),
      m('Brood Call', 'summon', 2, 34, { who: 'wraith', count: 2, school: 'frost' }),
    ],
    loot: ['wyrmscale', 'wyrmeye', 'wyrmweapon'],
  },
  // Hollow Barrow
  skeleton: {
    name: 'Barrow Guard', model: 'Skeleton', type: 'undead', shield: true, hp: 1.05, dmg: 1, speed: 4,
    long: 1, moves: [m('Bone Cleave', 'dot', 0, 9, { dmg: 1.2, time: 6, school: 'blood' })],
    plural: 'barrow guards',
  },
  boneseer: {
    name: 'Bone Seer', model: 'Bone mage', type: 'undead', hp: 0.8, dmg: 1, speed: 3.8, long: 0.87,
    reach: 18, moves: [bolt('Grave Bolt', 'shadow'), mending], plural: 'bone seers',
  },
  ghoul: {
    name: 'Barrow Ghoul', model: 'Ghoul', type: 'undead', hp: 0.95, dmg: 1.1, speed: 5, long: 0.87,
    moves: [claw], plural: 'barrow ghouls',
  },
  gravewarden: {
    name: 'Gravewarden Morth', model: 'Morth', type: 'undead', rank: 'boss', hp: 0.8, dmg: 0.95, speed: 4.1,
    long: 1.5, scale: 1.55,
    moves: [
      slam('Tomb Slam', 'shadow', 6.5),
      m('Raise Dead', 'summon', 2, 26, { who: 'ghoul', count: 2, school: 'shadow' }),
    ],
    loot: ['gravewrap'], cry: 'The barrow keeps what it is given!', voice: 'bones',
  },
  mourner: {
    name: 'The Lantern Widow', model: 'Lantern Widow', type: 'undead', rank: 'boss', hp: 0.82, dmg: 0.95,
    speed: 4, long: 1.3, scale: 1.45, reach: 18,
    moves: [bolt('Wailing Light', 'frost', 2), slam('Grief Unbound', 'shadow', 7), mending],
    loot: ['lantern'], cry: 'Have you seen my husband? He wore a crown.', voice: 'ghost',
  },
  hollowking: {
    name: 'The Hollow King', model: 'Barrow king', type: 'undead', rank: 'boss', hp: 1.05, dmg: 1,
    speed: 4.2, long: 0.84, scale: 1.25,
    moves: [
      slam('Royal Decree', 'shadow', 8, 2.2), bolt('Crownfire', 'fire', 2),
      m('Court of Bones', 'summon', 2.2, 32, { who: 'skeleton', count: 2, school: 'shadow' }),
      m('Undying Wrath', 'rage', 1.2, 24, { time: 8, school: 'shadow' }),
    ],
    loot: ['bonecrown', 'kingsweapon'], cry: 'Kneel. All who rest here once refused.',
  },
  // The Ember Forge
  slagling: {
    name: 'Slagling', model: 'Cinder imp', type: 'elemental', hp: 0.85, dmg: 1, speed: 5, long: 0.6,
    tint: 0x8a5a4a, reach: 14, moves: [bolt('Slag Toss', 'fire', 1.5)], plural: 'slaglings',
  },
  forgeguard: {
    name: 'Forge Sentinel', model: 'Forge golem', type: 'elemental', hp: 1.3, dmg: 1.05, speed: 3.4,
    long: 0.76, moves: [slam('Hammerfall', 'fire', 5)], plural: 'forge sentinels', voice: 'stone',
  },
  smith: {
    name: 'Bound Smith', model: 'person', race: 3, job: 0, look: 'raider', type: 'humanoid', hp: 1.1,
    dmg: 1.05, speed: 4.1, long: 0.4,
    moves: [m('White-Hot Brand', 'dot', 0.6, 10, { dmg: 1.8, time: 8, school: 'fire' })],
    plural: 'bound smiths',
  },
  bellowsmaster: {
    name: 'Bellowsmaster Krull', model: 'person', race: 2, job: 0, look: 'warlord', type: 'humanoid',
    rank: 'boss', hp: 0.85, dmg: 0.95, speed: 4.3, long: 0.95, scale: 1.5,
    moves: [m('Furnace Gust', 'breath', 1.9, 10, { dmg: 2.2, radius: 13, arc: 0.6, school: 'fire' }), howl],
    loot: ['bellows'], cry: 'More air! More fire! More YOU!',
  },
  slagheart: {
    name: 'Slagheart', model: 'Slagheart', type: 'elemental', rank: 'boss', hp: 0.88, dmg: 0.95, speed: 3.4,
    long: 1.3, scale: 1.7,
    moves: [
      slam('Heart of Slag', 'fire', 8),
      m('Shed Slag', 'summon', 1.8, 24, { who: 'slagling', count: 3, school: 'fire' }),
    ],
    loot: ['slagstep'], cry: 'The mountain grinds its teeth.', voice: 'stone',
  },
  forgelord: {
    name: 'Vulkhar, Heart of the Forge', model: 'Vulkhar', type: 'elemental', rank: 'boss', hp: 1.05, dmg: 1,
    speed: 4.2, long: 1.2, scale: 1.8,
    moves: [
      slam('Eruption', 'fire', 9, 2.2),
      m('Tongue of Flame', 'breath', 2, 13, { dmg: 2.4, radius: 14, arc: 0.55, school: 'fire' }),
      m('Overheat', 'rage', 1.2, 24, { time: 8, school: 'fire' }),
    ],
    loot: ['forgeheart', 'forgeweapon'], cry: 'I WAS OLD WHEN THE SUN WAS A SPARK.', voice: 'flame',
  },
  // The Unlit Hall
  frozen: {
    name: 'Frozen Guard', model: 'Skeleton', type: 'undead', shield: true, hp: 1.1, dmg: 1.05, speed: 4.1,
    long: 1, tint: 0x9ad8ff, moves: [m('Frostbite', 'dot', 0, 9, { dmg: 1.4, time: 6, school: 'frost' })],
    plural: 'frozen guards',
  },
  icecaller: {
    name: 'Icecaller', model: 'Bone mage', type: 'undead', hp: 0.85, dmg: 1.02, speed: 3.9, long: 0.87,
    tint: 0x9ad8ff, reach: 18, moves: [bolt('Rime Spear', 'frost'), mending], plural: 'icecallers',
  },
  gatekeeper: {
    name: 'Halvard the Gate', model: 'Halvard', type: 'giant', rank: 'boss', hp: 0.9, dmg: 0.95, speed: 3.8,
    long: 1.4, scale: 1.35,
    moves: [
      slam('Gatecrash', 'frost', 8),
      m('Boulder Toss', 'bolt', 1.6, 8, { dmg: 2, range: 26, school: 'frost' }),
    ],
    loot: ['icevein'], cry: 'None pass. None ever pass.', voice: 'giant',
  },
  aurora: {
    name: 'Aurelith', model: 'Aurelith', type: 'undead', rank: 'boss', hp: 0.66, dmg: 0.97, speed: 4.5,
    long: 1.1, scale: 1.7, reach: 18,
    moves: [
      bolt('Prism Ray', 'arcane', 2),
      m('Hall of Mirrors', 'summon', 2, 28, { who: 'wraith', count: 2, school: 'frost' }),
      slam('Shattering Light', 'arcane', 8),
    ],
    loot: ['aurora'], cry: 'Look how the light bends for me.', voice: 'ghost',
  },
  paleking: {
    name: 'The Unthawed King', model: 'Unthawed king', type: 'undead', rank: 'boss', hp: 0.68, dmg: 0.94,
    speed: 4.3, long: 0.83, scale: 1.4,
    moves: [
      slam('Absolute Zero', 'frost', 9, 2.2),
      m('Winter’s Breath', 'breath', 2.1, 13, { dmg: 2.5, radius: 15, arc: 0.55, school: 'frost' }),
      m('Rise, My Guard', 'summon', 2.2, 36, { who: 'frozen', count: 2, school: 'frost' }),
      m('Long Night', 'rage', 1.2, 26, { time: 8, school: 'shadow' }),
    ],
    loot: ['frostking', 'wyrmweapon'], cry: 'I dreamed of summer once. I had it killed.', voice: 'king',
  },
};
// The same bodies in the coats of other lands. Each is a species of its own, so that quests, loot and voices
// know
// it by its key. A tint of four colours, from pale to dark, is the whole coat; a single one dyes it.
const kin = (of, name, plural, more) => ({ ...species[of], name, plural, loot: undefined, ...more });
Object.assign(species, {
  greyrun: kin('wolf', 'Greyrun Wolf', 'greyrun wolves',
    { tint: [0xece6da, 0x9a9da4, 0x5c626e, 0x2b303c], scale: 1.06 }),
  jackal: kin('wolf', 'Straw Jackal', 'straw jackals',
    { tint: [0xf6e6bc, 0xd2a45c, 0x96683a, 0x3e2c26], scale: 0.86, hp: 0.85 }),
  mossback: kin('boar', 'Mossback Boar', 'mossback boars', { tint: 0x8c9a5c, scale: 1.12, hp: 1.15 }),
  thornback: kin('boar', 'Thornback Boar', 'thornback boars', { tint: 0xc07a48, scale: 0.94 }),
  weaver: kin('spider', 'Moor Weaver', 'moor weavers', { tint: 0x9a92a8, scale: 0.94 }),
  petalweaver: kin('spider', 'Blossom Weaver', 'blossom weavers', { tint: 0xe2a0a8, scale: 0.88 }),
  cliffhawk: kin('hawk', 'Stairwind Hawk', 'stairwind hawks', { tint: 0xdfe4ea, scale: 1.14 }),
  mesahawk: kin('hawk', 'Mesa Hawk', 'mesa hawks', { tint: 0xd8895a, scale: 1.08 }),
  snowowl: kin('owl', 'Rimewing Owl', 'rimewing owls', { tint: 0xe8f0fa, scale: 1.06 }),
  darkbear: kin('bear', 'Pinebarrow Bear', 'pinebarrow bears', { tint: 0x5c4a48, scale: 1.1, hp: 1.55 }),
  floebear: kin('bear', 'Floe Bear', 'floe bears', { tint: 0xf4f0e4, scale: 1.18, hp: 1.6 }),
  goldcat: kin('leopard', 'Tawny Stalker', 'tawny stalkers', { tint: 0xe8a84e, trophy: undefined }),
  redcat: kin('leopard', 'Mesa Stalker', 'mesa stalkers', { tint: 0xc4683e, scale: 0.94, trophy: undefined }),
  claysting: kin('ashsting', 'Clay Sting', 'clay stings', { tint: 0xc8784c, scale: 0.88 }),
  skerryjaw: kin('snapjaw', 'Skerry Snapjaw', 'skerry snapjaws', { tint: 0x7c94a6, scale: 0.94 }),
  croaker: kin('frog', 'Rill Croaker', 'rill croakers', { tint: 0x86b04a, scale: 0.86, hp: 0.85 }),
  tideling: kin('mireling', 'Tideling', 'tidelings', { tint: 0x4e9cb0 }),
  mosshulk: kin('peathulk', 'Moss Hulk', 'moss hulks', { tint: 0x8fae54, scale: 1.08 }),
  rimeroot: kin('rootwalker', 'Rimeroot', 'rimeroots', { tint: 0xa8c4d4 }),
  petalroot: kin('rootwalker', 'Blossom Walker', 'blossom walkers', { tint: 0xe8a4b4 }),
  petalmoth: kin('moth', 'Blossom Moth', 'blossom moths', { tint: 0xf2b2c4, scale: 0.9 }),
  bonewheel: kin('vulture', 'Bonewheel', 'bonewheels', { tint: 0xd8c0a0, scale: 1.06 }),
  mesagolem: kin('golem', 'Mesa Golem', 'mesa golems', { tint: 0xd08a5a, trophy: undefined }),
  barrowling: kin('ghoul', 'Barrowling', 'barrowlings', { tint: 0xa8b09a }),
  // Beasts one hunts. They never fight; the herd runs, and keeps together. See life/herds.js. A few good shots
  // are enough, for nobody wants to follow them over half the land.
  doe: {
    name: 'Dapple Doe', model: 'Dapple doe', type: 'beast', meek: true, prey: true, hp: 0.24, dmg: 0.4,
      speed: 6,
    long: 1.1, moves: [], plural: 'dapple deer', voice: 'stag',
  },
  buck: {
    name: 'Dapple Stag', model: 'Dapple stag', type: 'beast', meek: true, prey: true, hp: 0.38, dmg: 0.6,
      speed: 6,
    long: 1.3, moves: [], plural: 'dapple deer', voice: 'stag',
  },
  // Those who command an outpost, a camp or a stronghold of made land. Each is given a name of his own.
  roadreeve: kin('redhand', 'Road Reeve', 'road reeves'),
  timberboss: kin('sawbones', 'Timber Boss', 'timber bosses'),
  fenmatron: kin('fenmother', 'Fen Matron', 'fen matrons'),
  ashcaptain: kin('warlord', 'Ash Captain', 'ash captains'),
  duskprior: kin('prophet', 'Dusk Prior', 'dusk priors'),
  frostjarl: kin('thane', 'Frost Jarl', 'frost jarls'),
  // Rare beasts: one body for many names.
  elderboar: kin('hedgebreaker', 'Elder Boar', 'elder boars'),
  elderwolf: kin('grimjaw', 'Elder Wolf', 'elder wolves'),
  eldersnapjaw: kin('weedmaw', 'Elder Snapjaw', 'elder snapjaws'),
  eldersting: kin('skarrax', 'Elder Sting', 'elder stings'),
  eldershade: kin('umbriel', 'Elder Shade', 'elder shades'),
  eldergiant: kin('hrimgar', 'Elder Giant', 'elder giants'),
  elderbear: kin('bear', 'Elder Bear', 'elder bears', { rank: 'rare', scale: 1.5, long: 2.5 }),
  eldercat: kin('leopard', 'Elder Cat', 'elder cats', { rank: 'rare', scale: 1.4, long: 2.2 }),
});
// Rank multipliers for health, damage and experience.
export const ranks = {
  normal: { hp: 1, dmg: 1, xp: 1, respawn: 40 },
  elite: { hp: 2.3, dmg: 1.35, xp: 2.5, respawn: 150 },
  rare: { hp: 3.2, dmg: 1.5, xp: 4, respawn: 420 },
  // Dungeon rank and file. Balanced for a party of three to five.
  guard: { hp: 1.7, dmg: 1.2, xp: 2, respawn: 1800 },
  boss: { hp: 10.2, dmg: 1.6, xp: 9, respawn: 1800 },
  world: { hp: 20, dmg: 2.4, xp: 16, respawn: 1200 },
};
// Residents of each zone: open country species, then the camp, its leader and the rare beast.
export const residents = [
  {
    wild: ['boar', 'boar', 'spider', 'stag', 'hawk'], den: 'spider',
    camp: ['redcap', 'redcapper'], leader: 'redhand', rare: 'hedgebreaker',
  },
  {
    wild: ['wolf', 'wolf', 'rootwalker', 'bear', 'owl', 'wasp'], den: 'bear',
    camp: ['poacher', 'trapper'], leader: 'sawbones', rare: 'grimjaw',
  },
  {
    wild: ['mireling', 'mireling', 'wisp', 'snapjaw', 'frog', 'peathulk'], den: 'snapjaw',
    camp: ['fenbrute', 'fenwitch'], leader: 'fenmother', rare: 'weedmaw',
  },
  {
    wild: ['ashsting', 'ashsting', 'elemental', 'imp', 'hound', 'vulture'], den: 'imp',
    camp: ['raider', 'pyromancer'], leader: 'warlord', rare: 'skarrax',
  },
  {
    wild: ['shade', 'shade', 'moth', 'golem', 'shardback', 'gargoyle'], den: 'golem',
    camp: ['zealot', 'cultist'], leader: 'prophet', rare: 'umbriel',
  },
  {
    wild: ['giant', 'giant', 'wraith', 'leopard', 'yeti', 'rimewolf'], den: 'leopard',
    camp: ['frostbound', 'frostseer'], leader: 'thane', rare: 'hrimgar',
  },
];
export const health = (level, rank = 'normal') =>
  Math.round((80 + level * 90 + level * level * 3.65) * ranks[rank].hp);
export const blow = (level, rank = 'normal') => (5 + level * 3.6) * ranks[rank].dmg;
