import { LAST } from './tables/climb.js';
// Gathered goods and what a pair of hands can make of them.
const herbs = ['Honeybell', 'Flameleaf', 'Star lily', 'Ember thorn', 'Moon orchid', 'Frost rose'];
const ores = ['Copper ore', 'Amber iron ore', 'Bog silver ore', 'Cinder ore', 'Violet steel ore', 'Glacial ore'];
export const materials = {
  ...Object.fromEntries(herbs.map((name, i) => ['herb' + i, { name, value: 2 + i }])),
  ...Object.fromEntries(ores.map((name, i) => ['ore' + i, { name, value: 2 + i }])),
  hide: { name: 'Raw hide', value: 2 },
  cloth: { name: 'Woven cloth', value: 2 },
  meat: { name: 'Fresh meat', value: 1 },
  essence: { name: 'Restless essence', value: 4 },
};
// Fish keep their own counter from older saves. Everybody by the pond has some, so they fetch little.
export const silverfin = { name: 'Silverfin', text: 'Good eating. Spirit animals agree.', value: 1 };
// Consumables other than health potions, which keep their own counter from older saves.
export const goods = {
  mana: { name: 'Clearwater Potion', text: 'Restore 50% of your mana, or build 40 rage or focus.', value: 3 },
  bread: { name: 'Hearth Bread', text: 'Eat out of combat: recover 60% health and mana over 10 sec.', value: 1 },
  feast: { name: 'Hunter’s Feast', text: 'Eat out of combat: recover fully over 10 sec, then gain 8% power for 15 min.', value: 6 },
  fury: { name: 'Elixir of Fury', text: '+12% power for 15 min.', value: 9 },
  stone: { name: 'Elixir of Stone', text: 'Take 12% less damage for 15 min.', value: 9 },
  swift: { name: 'Elixir of the Hare', text: 'Run 20% faster for 5 min.', value: 9 },
};
// Everything that lies in the pouch, by its key.
export const goodInfo = (key) =>
  key === 'potion'
    ? {
        name: 'Health Potion',
        text: 'Restore 40% of your health, also in a fight. All potions share one minute.',
      }
    : key === 'fish'
      ? silverfin
      : goods[key] || { text: 'Used in crafting and by villagers in need.', ...materials[key] };
// Fishing by land: the skill that its water asks for, and how far it can teach.
export const waters = [0, 15, 30, 45, 60, 75].map((needs) => ({ needs, teaches: needs + 25 }));
export const trades = {
  alchemy: { name: 'Alchemy', at: 'Herbalist' },
  smithing: { name: 'Smithing', at: 'Blacksmith' },
  cooking: { name: 'Cooking', at: 'Innkeeper' },
};
export const skills = ['herbalism', 'mining', 'alchemy', 'smithing', 'cooking'];
const recipe = (id, trade, skill, name, needs, makes, count = 1) => ({ id, trade, skill, name, needs, makes, count });
export const recipes = [
  recipe('potion1', 'alchemy', 0, 'Health Potion', { herb0: 2 }, 'potion'),
  recipe('mana1', 'alchemy', 5, 'Clearwater Potion', { herb0: 1, herb1: 1 }, 'mana'),
  recipe('potion2', 'alchemy', 15, 'Batch of Health Potions', { herb1: 2, herb2: 2 }, 'potion', 4),
  recipe('swift1', 'alchemy', 20, 'Elixir of the Hare', { herb2: 3, essence: 1 }, 'swift'),
  recipe('stone1', 'alchemy', 30, 'Elixir of Stone', { herb3: 3, ore3: 1 }, 'stone'),
  recipe('fury1', 'alchemy', 40, 'Elixir of Fury', { herb4: 2, essence: 2 }, 'fury'),
  recipe('fury2', 'alchemy', 60, 'Cask of Fury', { herb5: 4, essence: 4 }, 'fury', 3),
  recipe('bread1', 'cooking', 0, 'Campfire Roast', { meat: 1 }, 'bread', 2),
  recipe('feast1', 'cooking', 10, 'Silverfin Feast', { fish: 1, meat: 2 }, 'feast'),
  recipe('feast2', 'cooking', 35, 'Harvest Banquet', { fish: 3, meat: 4, herb2: 1 }, 'feast', 4),
  ...ores.flatMap((ore, i) => [
    recipe('arm' + i, 'smithing', i * 12, ore.replace(/ ore$/, '') + ' Weapon', { ['ore' + i]: 5, cloth: 2 }, { s: 4, l: 3 + i * 3 }),
    recipe('mail' + i, 'smithing', 4 + i * 12, ore.replace(/ ore$/, '') + ' Chestpiece', { ['ore' + i]: 5, hide: 4 }, { s: 0, l: 3 + i * 3 }),
    recipe('ring' + i, 'smithing', 8 + i * 12, ore.replace(/ ore$/, '') + ' Band', { ['ore' + i]: 4, essence: 2 }, { s: 8, l: 3 + i * 3 }),
  ]),
];
// Small permanent milestones. `test` reads the hero and running tally.
const feat = (id, name, text, test) => ({ id, name, text, test });
export const feats = [
  feat('blood', 'First Blood', 'Defeat a foe.', (p) => p.tally.kills >= 1),
  feat('hundred', 'Centurion', 'Defeat 100 foes.', (p) => p.tally.kills >= 100),
  feat('thousand', 'Scourge of the Wilds', 'Defeat 1000 foes.', (p) => p.tally.kills >= 1000),
  feat('ten', 'Seasoned', 'Reach level 10.', (p) => p.level >= 10),
  feat('twenty', 'Champion of Embervale', 'Reach level 20.', (p) => p.level >= 20),
  feat('thirty', 'Farther than the Songs', 'Reach level 30.', (p) => p.level >= 30),
  feat('forty', 'Known in Every Land', 'Reach level 40.', (p) => p.level >= 40),
  feat('fifty', 'Top of the Climb', 'Reach level 50.', (p) => p.level >= LAST),
  feat('angler', 'Patient Hands', 'Land 25 fish.', (p) => p.tally.fish >= 25),
  feat('maker', 'Made by Hand', 'Craft 10 things.', (p) => p.tally.crafted >= 10),
  feat('quests10', 'Helping Hand', 'Complete 10 quests.', (p) => p.quests.filter((q) => q === -2).length >= 10),
  feat('quests40', 'Hero of the Realm', 'Complete 40 quests.', (p) => p.quests.filter((q) => q === -2).length >= 40),
  feat('rares', 'Beast of Legend', 'Slay a rare beast.', (p) => p.tally.rares >= 1),
  feat('barrow', 'Kingbreaker', 'Defeat the Hollow King.', (p) => p.tally.hollowking >= 1),
  feat('forge', 'Fire Out', 'Defeat Vulkhar.', (p) => p.tally.forgelord >= 1),
  feat('throne', 'Thaw', 'Defeat the Unthawed King.', (p) => p.tally.paleking >= 1),
  feat('wyrm', 'Wyrmslayer', 'Bring down Vyrnath the Winterwyrm.', (p) => p.tally.vyrnath >= 1),
  feat('epic', 'Purple Prose', 'Wear an epic item.', (p, gear) => p.worn.some((i) => i && gear(i).quality === 4)),
  feat('dressed', 'Dressed for It', 'Fill every equipment slot.', (p) => p.worn.every(Boolean)),
  feat('rich', 'Deep Pockets', 'Carry 10 silver.', (p) => p.coin >= 1000),
  feat('friend', 'Good Company', 'Invite a full party.', (p) => p.tally.party >= 4),
];
export const tallyKeys = ['kills', 'fish', 'crafted', 'rares', 'deaths', 'party', 'hollowking', 'forgelord', 'paleking', 'vyrnath'];
