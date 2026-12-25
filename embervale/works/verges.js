// Small marks for the edge of a road, where a hillside, a bank or a cliff leaves no room for a larger scene.
// Each stands on one foot, so a slope does not trouble it, and has something lying beside it for whoever
// looks twice. In the words of scenes.js. No road goes on for long without anything to look at.
const { PI } = Math;
const few = (...spots) => ['flowers', 0, 0, 0, { list: spots.map(([x, z, h], k) => [x, z, h,
  ...(k % 2 ? ['petal'] : [])]) }];
const rocks = (...list) => ['stones', 0, 0, 0, { list }];
const verge = (look, things, solids, more = {}) => ({ near: ['verge'], slope: 1.05, r: 3, look: [0, look, 0],
  common: true, garnish: 2.1, things, solids, worn: [], ...more });

// These hold on to the shoulder of a ridge as well, where the road takes all the level ground there is.
const ridge = { slope: 1.35 };

export const verges = {
  // The lamplighter comes this far, and leaves his glove so that nobody doubts it.
  vergeLamp: verge(2.4, [['lampPost', 0, 0, 0.35, {}, { size: 1.15 }], rocks([0.6, -0.3, 0.8], [-0.5, -0.4,
    0.6], [0.2, 0.6, 0.4]),
    ['logSeat', 1.8, 0.2, 0.5, {}, { size: 0.9 }], rocks([-1.8, 0.1, 0.8], [-1.3, 0.6, 0.4]), ['jug', 0.7,
      0.5, 0.4, { size: 0.8 }], few([-0.7, 0.5, 0.46], [-1, 0.2, 0.4], [1.1, 0.2, 0.42], [0.3, 1,
      0.36])],
  [[0, 0, 0.4, 4]], ridge),
  // An old stone that knows the way, with a light for the next one who asks.
  vergeStone: verge(2, [['waystone', 0, 0, 0.1, { seed: 3 }, { size: 0.95 }], rocks([1, -0.2, 0.6], [-0.9,
    0.2, 0.5]),
    ['candles', 0, 0.95, 0, { list: [[-0.24, 0.03, 0, 0.18], [0.2, 0.03, 0.1, 0.12], [0.02, 0.03, 0.18,
      0.15]] }],
    few([-1.1, 0.8, 0.44], [1.2, 0.6, 0.4], [-0.7, 1.2, 0.34])], [[0, 0, 0.8, 4]], ridge),
  // Colours of a company that marched by. Its crow has stayed.
  vergeBanner: verge(3, [['banner', 0, 0, 0.2, { high: 5.2, family: 'roof' }],
    rocks([0.4, 0.2, 0.8], [-0.4, 0.1, 0.7], [0, -0.5, 0.9], [1, 0.6, 0.4], [1.9, -0.2, 0.9], [-1.9, 0.1,
      0.8]), ['crow', 1, 0.6, 0.6,
      { pose: 'stand', seed: 9 },
      { up: 0.3 }], ['sack', -1, 0.6, 0.5, { size: 0.6, seed: 4 }]], [[0, 0, 0.7, 5]], ridge),
  // Five small doors on one post, and all of them are let.
  vergeBirds: verge(2.6, [['birdhouses', 0, 0, 0.1, {}, { size: 1.25 }], rocks([0.5, -0.2, 0.6], [-0.4, -0.3,
    0.5]),
    ['loaf', 0.7, 0.7, 0.3, { size: 0.5 }], ['crow', -0.9, 0.7, 0.8, { pose: 'peck', seed: 6 }],
    rocks([1.8, -0.3, 0.8], [-1.8, -0.2, 0.9], [-1.4, 0.3, 0.5]), few([1.1, 0, 0.44], [-0.7, 0.3, 0.4], [0.2,
      1, 0.36])], [[0, 0, 0.35, 4]], ridge),
  // Everybody who passes adds a stone. The top one has been put there by somebody very tall.
  vergeCairn: verge(1.6, [['cairn', 0, 0, 0, {}, { size: 1.25 }], ['cairn', 1.4, 0.2, 2, { high: 4 },
    { size: 0.5 }],
    ['bouquet', 0.2, 1.1, 0.5, {}], rocks([-1.1, 0.3, 0.6], [-1.4, -0.2, 0.4])], [[0, 0, 0.9, 4]], ridge),
  // It rolled down here from somewhere, and its cart is still looking for it.
  vergeWheel: verge(1, [['wheel', 0, 0, 0.5, { r: 0.95, wide: 0.2 }, { up: 0.86, pitch: -0.28 }],
    rocks([0.1, -0.5, 1.5], [0.9, -0.6, 0.9], [-0.9, -0.5, 1], [1.3, 0.1, 0.5]), ['hat', 0.85, -0.6, 0.3, {},
      { up: 0.6 }],
    ['cask', -1.3, 0.4, 0.6, { lying: true }], few([1, 0.6, 0.46], [0.5, 0.9, 0.38], [-0.4, 0.9, 0.42])], [[0,
      -0.4, 0.9, 1.6]]),
  // So many miles to the crown. The moss has eaten the number.
  vergeMile: verge(1.2, [['milestone', 0, 0, 0, {}, { size: 1.5 }], ['boots', 0.9, 0.6, PI * 0.8, {}],
    rocks([1.3, -0.3, 0.8], [-1.1, -0.3, 0.7], [-1.5, 0.2, 0.4]), few([-0.9, 0.7, 0.5], [-0.5, 1, 0.4], [0.5,
      1, 0.42])],
  [[0, 0, 0.8, 3]], ridge),
  // A post for letters of those who live beyond the hill.
  vergePost: verge(1.6, [['letterBox', 0, 0, 0.2, {}, { size: 1.35 }], rocks([0.5, -0.3, 0.7], [-0.5, -0.2,
    0.6]),
    ['basket', 0.9, 0.5, 0.4, {}], ['toadstools', -0.8, 0.6, 0, { list: [[0, 0, 0.5], [0.35, 0.2, 0.34],
      [-0.25, 0.25, 0.28]] }],
    rocks([1.9, -0.1, 0.8], [-1.9, 0, 0.7]), few([0.2, 0.9, 0.4], [-1.2, 0.1, 0.42])], [[0, 0, 0.4, 3]]),
  // They came up in one night, and somebody has already slept under the tallest.
  vergeCaps: verge(1.8, [['greatCap', 0, 0, 0, { list: [[0, 0, 2.9], [1.2, 0.5, 1.6], [-1, 0.7, 1.1], [0.4,
    1.1, 0.7]] }],
    ['blanket', -0.4, 1.2, 0.6, { w: 1.3, d: 1, cells: 3 }], rocks([-0.9, -0.5, 0.7], [1, -0.6, 0.5])], [[0,
      0, 0.5, 2.6]],
  { lands: ['violet', 'mistfen', 'oldwood', 'wolfpine', 'cloudsteps', 'frost', 'hearthvale'] }),
  // A light that nobody has to fill with oil.
  vergeCrystal: verge(1.5, [['crystals', 0, 0, 0, { high: 2.6, seed: 5 }], ['crystals', 1.1, 0.4, 1.4,
    { high: 1.2, seed: 8 }],
    rocks([-1, 0.2, 0.7], [0.5, 1, 0.4]), ['pail', -0.8, 0.9, 0.3, { water: false }]], [[0, 0, 0.9, 2.6]],
  { lands: ['violet', 'frost', 'cloudsteps', 'ash', 'painted', 'mistfen', 'oldwood'] }),
  // He turned back here. His helmet did not.
  vergeHelm: verge(1.1, [['headstone', 0, -0.2, 0.05, {}, { roll: 0.05, size: 1.1 }], ['helmet', 0.05, -0.2,
    0.35, {}, { up: 1.66 }],
    ['bouquet', 0.3, 0.6, 0.4, { count: 7 }], rocks([1.8, -0.2, 0.9], [-1.9, 0, 0.8], [-1.1, 0.4, 0.5]),
    few([-0.7, 0.8, 0.42], [1.1, 0.6, 0.38])], [[0, -0.2, 0.7, 1.8]]),
  // Every ribbon is a wish. Two of them are about the same baker.
  vergeWishes: verge(1.8, [['ribbons', 0, 0, 0, { from: [-2.2, -0.2], to: [2.2, -0.2], high: 2.4,
    count: 11 }],
    ['candles', 0.2, 0.7, 0, { list: [[-0.3, 0.03, 0, 0.2], [0.1, 0.03, 0.1, 0.13], [0.4, 0.03, -0.05,
      0.17]] }],
    rocks([-2.2, -0.3, 0.6], [2.2, -0.3, 0.6], [0.7, 0.4, 0.4]), few([-1, 0.4, 0.46], [1.3, 0.3, 0.4], [-0.4,
      0.8, 0.36])],
  [[-2.2, -0.2, 0.3, 2.4], [2.2, -0.2, 0.3, 2.4]]),
  // The old sign points at the valley, the new one at the peak. The crow knows better.
  vergeSigns: verge(1.8, [['fingerpost', 0, 0, 0.2, {}, { size: 1.15 }], ['crow', -1.2, 0.5, 0.9,
    { pose: 'call', seed: 3 }],
    rocks([0.5, -0.3, 0.7], [-0.5, -0.2, 0.6], [1.9, 0, 0.8], [-1.9, 0.1, 0.6]), ['boots', 1.1, 0.6, 0.5, {}],
    few([0.3, 0.9, 0.4], [-0.7, 0.9, 0.36])], [[0, 0, 0.4, 3.4]]),
  // Whoever carves these does it by night, and gives every one the face of somebody in the next village.
  vergeFaces: verge(2, [['totem', 0, 0, 0, { high: 4 }, { size: 1.05 }], ['basket', 1.2, 0.6, 0.4, {}],
    rocks([-1.8, 0, 0.8], [1.9, -0.2, 0.7], [-0.9, 0.7, 0.4]), few([-1.2, 0.5, 0.44], [0.6, 1, 0.38])], [[0,
      0, 0.7, 4.4]],
  { lands: ['frost', 'wolfpine', 'cloudsteps', 'oldwood', 'larkmoor', 'tawnyreach', 'painted'] }),
  // A lantern for the last mile, cut from the best of the harvest.
  vergeGourds: verge(0.9, [['gourdLantern', 0, 0, 0.2, { size: 1.25 }], ['gourdLantern', 1.2, 0.3, -0.4,
    { size: 0.8 }],
    ['fruit', 0, 0, 0, { list: [[-1.1, 0.2, 0.9], [-1.6, 0.6, 0.6], [1.9, 0, 0.7], [0.6, 0.9, 0.46]] }],
      ['cask', -0.5, -0.7, 0.4, {}],
    few([-0.4, 0.9, 0.42], [1.5, 0.8, 0.38])], [[0, 0, 0.7, 1.2]],
  { lands: ['hearthvale', 'amberwood', 'tawnyreach', 'larkmoor', 'blossom', 'gullmark', 'oldwood'] }),
  // Set down for a moment, the summer before last.
  vergeLoad: verge(0.9, [['chest', 0, 0, 0.3, { w: 1.1 }], ['cask', -1.3, 0, 0.5, {}], ['cask', -1, 0.9, 1,
    { lying: true, size: 0.8 }],
    ['sack', 1.1, 0.2, 0, { size: 0.8 }], ['sack', 1.5, 0.7, 0.6, { size: 0.6, seed: 3 }], ['cat', 0, 0, -0.5,
      {}, { up: 0.72 }],
    rocks([-2, 0.4, 0.5], [2.1, 0.1, 0.6]), few([0.5, 1, 0.4], [-0.3, 1.1, 0.36])], [[0, 0, 0.7, 1], [-1.3, 0,
      0.5, 1]]),
  // The shrine of the pass. Bread for the way up, a flower for the way down.
  vergeShrine: verge(1.5, [['shrine', 0, -0.3, 0, {}, { size: 0.85 }], ['loaf', -0.8, 0.6, 0.3,
    { size: 0.6 }],
    ['bouquet', 0.8, 0.6, 0.5, {}], rocks([1.7, -0.1, 0.9], [-1.8, 0, 0.8]), few([-1.3, 0.7, 0.44], [1.3, 0.8,
      0.4])], [[0, -0.3, 0.9, 2.8]]),
  // It was the tallest snowman of the pass until the sun came round the corner.
  vergeSnowman: verge(1.3, [['snowman', 0, 0, 0.1, {}, { size: 1.05 }], ['ball', 1.3, 0.5, 0, { size: 0.3,
    families: ['plaster', 'plaster', 'plaster'] }],
    ['pail', -1.2, 0.5, 0.3, { water: false }], rocks([1.8, -0.2, 0.7], [-1.9, -0.1, 0.8])], [[0, 0, 0.8,
      2.6]],
  { lands: ['frost', 'wolfpine', 'cloudsteps'] }),
  // Its rider will be back at once, says the note. The ink has run.
  vergeStake: verge(2.2, [['banner', 0, -0.2, 0.1, { high: 3.6, long: 1.6, wide: 0.9 }], ['pail', 0.9, 0.3,
    0.3, {}],
    ['logSeat', -1.5, 0.3, 0.4, {}, { size: 0.9 }], ['hat', -1.4, 0.3, 0.6, {}, { up: 0.5 }], rocks([0.4,
      -0.2, 0.6], [-0.3, -0.4, 0.7], [1.9, 0, 0.7]),
    few([0.3, 0.8, 0.44], [1.3, 0.7, 0.36])], [[0, -0.2, 0.4, 3.6]]),
  // Songs are for the hard part of the way. The strings have not rusted.
  vergeSong: verge(1.2, [['logSeat', 0, 0, 0.2, { long: 2.2 }], ['lute', 0.3, 0.1, 0.4, {}, { up: 0.5 }],
    ['campfire', 0, 1, 0.2, { kettle: false }],
    ['lampPost', -1.6, -0.3, 0.3, { high: 2.6 }], rocks([1.8, 0, 0.7], [1.4, -0.5, 0.9]), few([-1.1, 0.7,
      0.42], [1.3, 0.8, 0.38])],
  [[0, 0, 0.7, 0.9], [-1.6, -0.3, 0.3, 2.6]]),
};
