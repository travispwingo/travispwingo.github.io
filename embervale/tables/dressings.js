// What the people of a village have put round their square, one row for each kind of land. Colours are [family, step]
// of palette.js. land/plaza.js says where all of it stands, works/festoons.js draws it.
//   pot      what troughs and urns are made of, and the name of its `surface` in paint.js
//   grows    what stands in them: flower, cap (toadstools), thorn (fat leaves of dry lands), berry or ember
//   blooms   the families of its colours in turn         green     the family of its leaves
//   string   what hangs on the lines between the masts: flags, lamps, leaves or charms
//   top      what a mast wears: ball, sun, gull, horns or shard
//   rig      where the lines come together over the middle: [metres over the dais, metres from its axis]
export const DRESSINGS = {
  hearthvale: { pot: ['stone', 2.4, 'wall'], grows: 'flower', blooms: ['accent', 'petal', 'gold', 'linen'], green: 'moss',
    string: 'flags', top: 'ball', rig: [6.3, 1.2] },
  oldwood: { pot: ['bark', 2, 'bark'], grows: 'cap', blooms: ['fruit', 'gourd', 'petal'], green: 'moss',
    string: 'leaves', top: 'ball', rig: [5.9, 2.6] },
  amberwood: { pot: ['pale', 1.8, 'wood'], grows: 'flower', blooms: ['gourd', 'fruit', 'gold'], green: 'moss',
    string: 'flags', top: 'ball', rig: [5.7, 1.2] },
  blossom: { pot: ['cloth', 1.6, 'rock'], grows: 'flower', blooms: ['petal', 'linen', 'accent'], green: 'moss',
    string: 'lamps', top: 'ball', rig: [6.2, 2.6] },
  larkmoor: { pot: ['rock', 2.2, 'wall'], grows: 'flower', blooms: ['petal', 'gold', 'accent'], green: 'moss',
    string: 'leaves', top: 'horns', rig: [6, 1.6] },
  mistfen: { pot: ['straw', 1.7, 'hair'], grows: 'cap', blooms: ['petal', 'lamp', 'accent'], green: 'leaf',
    string: 'lamps', top: 'ball', rig: [5.6, 0.7] },
  gullmark: { pot: ['weathered', 2, 'wood'], grows: 'flower', blooms: ['accent', 'linen', 'gold'], green: 'moss',
    string: 'flags', top: 'gull', rig: [5.7, 0.3] },
  tawnyreach: { pot: ['rust', 2.4, 'rock'], grows: 'thorn', blooms: ['fruit', 'gold', 'accent'], green: 'moss',
    string: 'charms', top: 'sun', rig: [5.6, 0.3] },
  painted: { pot: ['patina', 2, 'rock'], grows: 'thorn', blooms: ['accent', 'fruit', 'gold'], green: 'moss',
    string: 'flags', top: 'sun', rig: [5.9, 1.7] },
  ash: { pot: ['iron', 1.6, 'armor'], grows: 'ember', blooms: ['flame', 'fruit'], green: 'moss',
    string: 'charms', top: 'horns', rig: [6.2, 0.9] },
  wolfpine: { pot: ['bark', 2, 'bark'], grows: 'berry', blooms: ['fruit', 'linen'], green: 'moss',
    string: 'charms', top: 'horns', rig: [6.3, 0.5] },
  cloudsteps: { pot: ['roof', 2.3, 'rock'], grows: 'flower', blooms: ['accent', 'linen', 'petal'], green: 'moss',
    string: 'wishes', top: 'ball', rig: [5.6, 1.1] },
  frost: { pot: ['wood', 2, 'wood'], grows: 'berry', blooms: ['fruit', 'ice'], green: 'leaf',
    string: 'charms', top: 'horns', rig: [5.9, 0.8] },
  violet: { pot: ['stone', 2.7, 'wall'], grows: 'cap', blooms: ['magic', 'petal', 'accent'], green: 'leaf',
    string: 'lamps', top: 'shard', rig: [5.6, 1.4] },
};
