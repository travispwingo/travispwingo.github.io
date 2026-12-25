// What gear is made of, in thirteen steps from the first level to the last. A step begins with this tier.
export const steps = [1, 4, 7, 10, 13, 16, 19, 22, 27, 32, 37, 42, 47];
// The word that stands before the name of a piece.
export const stuffs = {
  Plate: ['Copper', 'Bronze', 'Iron', 'Steel', 'Cindersteel', 'Frostforged', 'Royal',
    'Dawnbright', 'Stormblue', 'Deepvein', 'Skyfallen', 'Giantwrought', 'Lastlight'],
  Mail: ['Ringed', 'Riveted', 'Linked', 'Banded', 'Cinderlinked', 'Frostlinked', 'Sunlinked',
    'Dawnlinked', 'Rainlinked', 'Deeplinked', 'Cloudlinked', 'Giantlinked', 'Starlinked'],
  Leather: ['Rough Hide', 'Cured Hide', 'Boiled Leather', 'Studded Leather', 'Scorched Hide', 'Winterhide', 'Wyrmhide',
    'Dawnhide', 'Stormhide', 'Duskhide', 'Highland Hide', 'Gianthide', 'Lanternhide'],
  Cloth: ['Linen', 'Woollen', 'Dyed Wool', 'Silk', 'Emberweave', 'Moonweave', 'Starweave',
    'Dawnsilk', 'Rainsilk', 'Duskweave', 'Cloudweave', 'Giantloom', 'Lanternweave'],
  metal: ['Copper', 'Bronze', 'Iron', 'Steel', 'Cinder', 'Glacial', 'Royal',
    'Dawnlit', 'Stormcalled', 'Deepwrought', 'Skyborn', 'Giantborn', 'Everlit'],
  wood: ['Ash', 'Yew', 'Bogwood', 'Blackthorn', 'Emberwood', 'Moonwood', 'Frostpine',
    'Dawnwood', 'Stormoak', 'Duskwillow', 'Cloudpine', 'Elderwood', 'Lanternwood'],
};
// The jewel in its picture: the light of it and the paint (works/brush.js).
export const gems = [
  ['#d8843a', 'gold'], ['#46c04a', 'leaf'], ['#48a0ff', 'blue'], ['#ff6a2a', 'ember'], ['#b060ff', 'violet'],
  ['#8ae4ff', 'ice'], ['#ffd04a', 'light'], ['#ff8fa8', 'rose'], ['#5fe0d0', 'wind'], ['#8a5ae8', 'shadow'],
  ['#e8f4ff', 'cream'], ['#ff4a3c', 'blood'], ['#fff0a0', 'light'],
];
// How late armour looks when it is worn: its metal, and the dye that its cloth, its hide and its cloak take on.
export const late = {
  7: { metal: 0x9a5a44, dye: 0xa83a3c }, // the red of a morning
  8: { metal: 0x2f5f96, dye: 0x1c5a7c }, // rain over the sea
  9: { metal: 0x4a2f78, dye: 0x4a1f6a }, // ore from below everything
  10: { metal: 0x9db8cc, dye: 0xa8bccc }, // what the clouds leave behind
  11: { metal: 0x7a5a1c, dye: 0x7a4a10 }, // bronze as old as the giants
  12: { metal: 0xcfb878, dye: 0x10183a }, // pale gold before the night
};
