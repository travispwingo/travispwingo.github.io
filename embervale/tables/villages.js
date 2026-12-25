// The villages of the made lands, one row for each kind of land. Plain data: where things stand is worked out
// in land/settlement.js, what they look like in works/ and in the present house builders.
//   style   which of the six ways to build (0 to 5) stands behind this one
//   homes   the shapes of its houses, by name (works/abodes.js), the commonest first
//   cover   what lies on the roofs, a name of `surface` in paint.js, where it is not shingles
//   wall    how light the walls are, and `stone` the stones: steps of the palette
//   dry     no moss grows here
//   heart   what stands in the middle of its square                pride   the one work that no other kind
//           has
//   size    how large that is, so that whoever steps onto the square sees the top of it
//   fence   how it parts its gardens                               sows    what grows in them
//   trees   what the village has planted: [kind, share]
//           Trees go by the names of tables/plants.js or by the number of a coat (tables/coats.js).
//   grown   the tree that is the heart of the square: [kind, size, how high over the ground it is planted]
//   floor   what the square is laid with: stone or earth
//   barren  nobody ploughs there
//   outside what lies beyond the village, the third not in every land (land/hamlets.js)
export const VILLAGES = {
  hearthvale: { style: 0, outside: ['farm', 'mill', 'hamlet'], homes: ['cot', 'hearth', 'cot'],
    heart: 'wellHouse', size: 0.94, pride: 'mill', fence: 'rail',
    floor: 'stone',
    sows: ['cabbage', 'sunflower', 'pumpkin'], trees: [['hedgeOak', 2], ['cherry', 2], ['birch', 1]] },
  oldwood: { style: 0, outside: ['farm', 'watch', 'hamlet'], homes: ['hollow', 'hollow', 'cot'],
    heart: 'greatTree', pride: 'hollow',
    fence: 'hurdle',
    floor: 'earth',
    sows: ['mushroom', 'cabbage', 'herb'], trees: [[111, 3], ['oak', 1], ['birch', 1]], grown: [112, 0.62,
      0] },
  amberwood: { style: 1, outside: ['mill', 'farm', 'hamlet'], homes: ['amber'], heart: 'harvestpole', size: 0.78,
    pride: 'press', fence: 'log', floor: 'earth',
    sows: ['pumpkin', 'cabbage', 'corn'], trees: [[102, 3], [101, 2], [104, 1]] },
  blossom: { style: 4, outside: ['farm', 'watch', 'hamlet'], homes: ['teahouse'], heart: 'blossomTree',
    pride: 'lanternGate', fence: 'lattice',
    floor: 'stone', sows: ['tea', 'flower', 'herb'], trees: [[107, 3], [108, 2], ['bentpine', 1]],
      grown: [107, 1.5, 0] },
  larkmoor: { style: 5, outside: ['farm', 'watch', 'hamlet'], homes: ['turfhouse'], cover: 'grass',
    heart: 'henge', pride: 'dovecote',
    fence: 'wall', floor: 'earth',
    sows: ['cabbage', 'herb', 'cabbage'], trees: [['wind', 2], ['hawthorn', 2]] },
  mistfen: { style: 2, outside: ['hamlet', 'watch', 'farm'], homes: ['fen'], heart: 'heron',
    pride: 'eelweir', fence: 'wicker', floor: 'earth',
    sows: ['reed', 'herb', 'mushroom'], trees: [[110, 3], ['willow', 1], ['fen', 1]] },
  gullmark: { style: 2, outside: ['mill', 'hamlet', 'farm'], homes: ['hullhouse'], cover: 'wood', wall: 1.7,
    heart: 'ship', size: 0.8, pride: 'beacon',
    fence: 'net', floor: 'stone',
    sows: ['cabbage', 'flower', 'herb'], trees: [[131, 2], [128, 1]] },
  tawnyreach: { style: 1, outside: ['farm', 'mill', 'hamlet'], homes: ['rondel'], cover: 'thatch',
    dry: true, heart: 'shade', size: 0.88, pride: 'sunpole',
    fence: 'thorn', floor: 'earth',
    sows: ['corn', 'pumpkin', 'corn'], trees: [[113, 2], ['umbrella', 1]] },
  painted: { style: 3, outside: ['watch', 'hamlet', 'farm'], homes: ['clayhouse'], cover: 'wood', dry: true,
    heart: 'kiosk', pride: 'jarTower',
    fence: 'clay', floor: 'earth',
    sows: ['corn', 'herb', 'pumpkin'], trees: [[129, 2], [113, 1]] },
  ash: { style: 3, barren: true, outside: ['watch', 'hamlet', 'farm'], homes: ['ash'], dry: true,
    heart: 'furnace',
    pride: 'bellowsTower', fence: 'iron',
    floor: 'stone',
    sows: ['mushroom', 'herb', 'mushroom'], trees: [[125, 2], [127, 1], [124, 1]] },
  wolfpine: { style: 1, outside: ['farm', 'watch', 'hamlet'], homes: ['sharplodge'], heart: 'totem', size: 0.88,
    pride: 'totem', fence: 'stake',
    floor: 'earth',
    sows: ['cabbage', 'herb', 'mushroom'], trees: [['wolfpine', 3], ['youngpine', 2]] },
  cloudsteps: { style: 4, outside: ['farm', 'watch', 'hamlet'], homes: ['stairhouse'], heart: 'bellTower', size: 0.82,
    pride: 'flagmast', fence: 'wall',
    floor: 'stone', sows: ['tea', 'cabbage', 'flower'], trees: [['larch', 2], ['bentpine', 2]] },
  frost: { style: 5, barren: true, outside: ['watch', 'hamlet', 'farm'], homes: ['frost'],
    heart: 'tusks',
    pride: 'tuskArch', fence: 'stake', floor: 'stone',
    sows: ['cabbage', 'herb', 'cabbage'], trees: [[119, 2], [121, 1], [120, 1]] },
  violet: { style: 4, outside: ['farm', 'watch', 'hamlet'], homes: ['violet'], heart: 'starfall',
    pride: 'orrery', fence: 'lattice',
    floor: 'stone', sows: ['glowcap', 'flower', 'herb'], trees: [[117, 2], [116, 2], [114, 1]] },
};

// The colours in which a people flies its banners, and those of its stalls and trimmings.
export const CROWNS = {
  dale: { cloth: 0x2c55b4, second: 0xf0d592 },
  mill: { cloth: 0xb0421f, second: 0xf4dfae },
  reed: { cloth: 0x1c7a69, second: 0xe6dba4 },
  forge: { cloth: 0x94222a, second: 0xd9b27a },
  star: { cloth: 0x5a34a6, second: 0xe9d6ff },
  hall: { cloth: 0x276f9a, second: 0xf1f0e4 },
};

// What is ripe has the same colour everywhere.
export const FRUIT = {
  pumpkin: 0xe0701c, sunflower: 0xffc42e, seeds: 0x5a3218, corn: 0xf2c14a, cider: 0xf0a23a, spring: 0x8fdcf5,
};

// Six benches stand round whatever is in the middle of a square, each a sixth of the way from the next.
const BENCHES = [
  [1.03, 2.84, 0.36, 0.5], [1.94, 2.31, 0.36, 0.5], [2.97, 0.52, 0.36, 0.5], [2.97, -0.52, 0.36, 0.5],
  [1.94, -2.31, 0.36, 0.5], [1.03, -2.84, 0.36, 0.5], [-1.03, -2.84, 0.36, 0.5], [-1.94, -2.31, 0.36, 0.5],
  [-2.97, -0.52, 0.36, 0.5], [-2.97, 0.52, 0.36, 0.5], [-1.94, 2.31, 0.36, 0.5], [-1.03, 2.84, 0.36, 0.5],
];
// How much room everything new takes, in the words of tables/rooms.js: circles of [x, z, radius, height].
export const ROOM = {
  house: [[-1.8, -1.5, 2, 7], [1.8, -1.5, 2, 7], [-1.8, 1.7, 2.1, 7], [1.8, 1.7, 2.1, 7]],
  tower: [[0, 0, 2.3, 12]],
  heart: [[0, 0, 1.9, 4], ...BENCHES],
  pride: [[0, 0, 2.4, 9]],
  shrine: [[0, 0, 1.3, 3.4]],
  cellar: [[0, -0.7, 1.25, 1.3], [0, 0.4, 0.9, 0.8]],
  // A trough of flowers is lower than a knee: it stands before everybody and hides nothing.
  planter: [[-0.55, 0, 0.42, 0.6], [0.55, 0, 0.42, 0.6]],
  bed: [[-0.75, 0, 0.42, 0.5], [0, 0.05, 0.45, 0.5], [0.75, 0, 0.42, 0.5]],
  // Only in the first village of all (land/fallowmere.js).
  feast: [[-0.8, 0, 1, 1], [0.8, 0, 1, 1]],
  catnap: [[0, 0, 0.5, 0.6]],
  border: [[-0.75, 0, 0.42, 0.5], [0, 0.05, 0.45, 0.5], [0.75, 0, 0.42, 0.5]],
  hives: [[-0.8, 0, 0.6, 1.2], [0, 0, 0.6, 1.2], [0.8, 0, 0.6, 1.2]],
  swing: [[-1.5, 0, 0.8, 0.6], [0, 0, 0.8, 0.6], [1.5, 0, 0.8, 0.6]],
};
