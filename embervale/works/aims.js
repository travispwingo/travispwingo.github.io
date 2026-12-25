// What is worth a walk across the open land, in the same words as scenes.js. The eye finds the large thing
// from the road; the small one, which somebody has left, lost or hidden there, only who has gone up to it.
// Every piece of 150 metres holds one (land/aims.js).
import { DRESS, DRESS_OF } from '../tables/dress.js';

const { sin, cos, imul, PI } = Math;
const few = (...spots) => ['flowers', 0, 0, 0, { list: spots.map(([x, z, h], k) => [x, z, h,
  ...(k % 2 ? ['petal'] : [])]) }];
const rocks = (...list) => ['stones', 0, 0, 0, { list }];
const near = ['rise'];

export const aims = {
  // Whoever comes to this land comes to this tree first, and hangs up what he does not want to carry on.
  oneTree: {
    near, slope: 0.24, r: 7, look: [0, 3, 0], leans: true, garnish: 4.4,
    things: [rocks([-2.2, 1, 1.5], [-2.9, 0, 1.1], [2.3, -0.9, 1.7], [1.8, 0.4, 0.9], [0.5, -2.4, 1.3], [-1.3,
      2.1, 0.8]),
      ['lantern', 1.2, 1.9, 0, { size: 1 }, { up: 0.96 }], ['logSeat', 0.4, 2.8, 0.2, { long: 2 }],
      ['lute', -1.8, 1.9, 0.7, {}, { pitch: -0.4, up: 0.05, size: 1.2 }], ['hat', 0.9, 2.8, 0.4,
        { band: 'cloth' }, { up: 0.42 }],
      ['ribbons', 0, 0, 0, { from: [-3.9, 1.6], to: [-0.7, 0.4], high: 2.5, count: 11 }],
      few([-0.6, 2, 0.5], [2.6, 1.4, 0.44], [3, 0.9, 0.5], [-3.4, 1.8, 0.4], [3.4, -0.4, 0.46])],
    trees: [['elder', 0, -0.6, 0.86, 1]],
    solids: [[2.3, -0.9, 0.9, 1.2], [-2.4, 0.7, 0.9, 1]], worn: [[0.4, 2.2, 1.4]],
  },
  // The table is laid for one in what was the hall.
  lastCorner: {
    near, slope: 0.22, r: 8, look: [0, 3, -1], garnish: 5.2,
    things: [['lastCorner', 0, 0, 0, {}], ['flags', 0, 0, 0, { list: [[-1.6, -0.6, 0.6], [-0.5, 0.2, 0.66],
      [0.7, -0.7, 0.6],
      [1.8, 0.4, 0.5], [-0.2, 1.7, 0.6], [0.4, 3, 0.5]] }], ['chest', -1.1, 0.3, 0.2, { w: 0.9, h: 0.56,
        d: 0.7 }],
      ['candles', -1.1, 0.3, 0, { list: [[-0.2, 0.58, 0, 0.24], [-0.05, 0.58, 0.12, 0.13]] }],
      ['cup', -0.9, 0.36, 0, {}, { up: 0.58, size: 1.3 }], ['stool', -0.2, 0.9, 0.3, {}], ['ragDoll', -0.2,
        0.9, 0.4, {},
        { up: 0.5 }], few([-2.4, 1.2, 0.5], [-2.8, 1.6, 0.4], [2.6, -1.2, 0.5], [3.2, -0.8, 0.44], [1.3, 1.8,
          0.4])],
    solids: [[-3.4, -2.2, 0.7, 6], [-2.5, -2.2, 0.6, 6], [-1.6, -2.2, 0.6, 1.2], [-0.6, -2.2, 0.7, 1.2], [0.4,
      -2.2, 0.6, 1.2],
      [1.3, -2.2, 0.6, 5], [2.2, -2.2, 0.6, 4], [3.1, -2.2, 0.6, 2], [-3.5, -0.9, 0.7, 5], [-3.5, 0.4, 0.7,
        3]],
    worn: [[-0.3, 0.6, 1.9], [0.3, 2.8, 1]],
  },
  // It is not on any map, and it is never the same depth twice.
  tarn: {
    near, slope: 0.12, r: 7, look: [0, 0.8, 0], garnish: 5.6,
    things: [['mere', 0, 0, 0, {}], ['reeds', 0, 0, 0, { list: [[-3.2, -1.2, 1.5], [-2.8, -2, 1.7], [-3.6,
      -0.4, 1.3], [2.6, -2.2, 1.6],
      [3.2, -1.5, 1.4], [0.4, -3.4, 1.6], [-0.4, -3.5, 1.4]] }], ['rod', 1.4, 2.9, 2.9, { drop: 0.4,
        long: 2.6, far: 2 }],
      ['stool', 1.9, 3.7, 0.4, {}], ['cat', 0.6, 3.8, 3, {}, { size: 1.4 }], ['fishbone', 0.2, 4.1, 0.6, {},
        { up: 0.05, size: 1.5 }],
      ['lantern', -2.6, 2.8, 0, {}, { up: 1.42 }], ['post', -2.6, 2.7, 0, { high: 1.5 }],
      few([-3.6, 1.8, 0.5], [-3.9, 1.2, 0.44], [3.8, 0.8, 0.5], [4, 0.2, 0.42], [2.8, 2.9, 0.4])],
    trees: [['willow', -4.8, -3.2, 0.9, 0]],
    solids: [[0, 0, 2.6, 0.7]], worn: [[1.4, 3.8, 1.1]], bare: [[0, 0, 3.6]],
  },
  needle: {
    near, slope: 0.24, r: 6, look: [0, 4, 0], garnish: 3.8,
    things: [['needle', 0, 0, 0.3, {}], ['bouquet', 0.4, 1.9, 0.5, {}], ['bouquet', -0.4, 2, -0.6,
      { dry: true }],
      ['oilCan', 1.7, 1.3, 0.4, {}], ['candles', 0, 1.65, 0, { list: [[-0.2, 0.03, 0, 0.2], [0.05, 0.03, 0.08,
        0.13]] }],
      few([-1.9, 1.3, 0.5], [-2.2, 0.8, 0.4], [2.1, 0.7, 0.5], [2, -1.6, 0.44])],
    solids: [[0, 0, 1.7, 8]], worn: [[0, 2.4, 1.3]],
  },
  // A shepherd sleeps here when it rains, and says that it breathes.
  ribs: {
    near, slope: 0.2, r: 8, look: [0, 2.6, 0], garnish: 5.6,
    things: [['ribs', 0, 0, 0.12, {}], ['blanket', 0.7, -0.6, 1.4, { w: 1.9, d: 1.2 }], ['sack', 0.8, -1.5, 0,
      { family: 'linen', size: 0.7 }],
      ['crook', -1.1, 0.4, 0.6, { long: 1.8 }], ['campfire', 0, 1.7, 0, { kettle: false }], ['sheep', 3.9,
        2.6, -1, { pose: 'graze', seed: 3 }],
      few([-3.4, 1.8, 0.5], [-3.7, 1.2, 0.42], [3.4, -1.4, 0.5], [3.7, -1.8, 0.4])],
    solids: [[-2.3, 3.5, 0.4, 4], [2.3, 3.5, 0.4, 4], [-2.6, 2.1, 0.4, 4], [2.6, 2.1, 0.4, 4], [-2.6, 0.6,
      0.4, 4], [2.6, 0.6, 0.4, 4],
      [-2.3, -0.9, 0.4, 4], [-1.9, -2.4, 0.4, 3], [1.9, -2.4, 0.4, 3]], worn: [[0, 1.4, 1.7], [0, 4, 1.2]],
  },
  // Nobody could draw it. The names of those who tried are cut into the bark of the log.
  greatSword: {
    near, slope: 0.26, r: 6, look: [0, 4, 0], garnish: 4,
    things: [['greatSword', 0, -0.4, 0, {}], ['logSeat', 2.9, 1.6, 2.2, {}], ['boots', 1.2, 2.2, 0.4, {}],
      ['helmet', -1.9, 1.9, 0.4, {},
      { up: 0.24 }], ['bouquet', -0.3, 2, 0.4, { count: 8 }], few([-2.3, 1.2, 0.5], [-2.6, 0.8, 0.4], [2.4,
        -1.2, 0.5], [2, 1.3, 0.4])],
    solids: [[0, -0.4, 1.9, 7]], worn: [[0.4, 2.2, 1.4]],
  },
  // The watch has gone home. Its supper is still warm.
  lookout: {
    near, slope: 0.18, r: 6, look: [0, 4, 0], garnish: 4.2,
    things: [['lookout', 0, 0, 0, {}], ['campfire', 2.9, 1.9, 0, {}], ['stool', 3.6, 2.7, 0.4, {}], ['loaf',
      3.6, 2.7, 0.3, {}, { up: 0.52 }],
      ['woodpile', -2.9, -0.8, 0.4, {}, { size: 0.7 }], ['cask', -2.5, 1.2, 0.3, {}], ['cup', -2.5, 1.2, 0,
        {}, { up: 0.87, size: 1.4 }]],
    solids: [[-1.7, -1.7, 0.35, 6], [1.7, -1.7, 0.35, 6], [1.7, 1.7, 0.35, 6], [-1.7, 1.7, 0.35, 6], [-2.9,
      -0.8, 0.9, 1]],
    worn: [[0.6, 2.9, 1.5]],
  },
  burrow: {
    near, slope: 0.2, r: 8, look: [0, 1.4, 1], garnish: 6.2,
    things: [['burrow', 0, -1, 0, {}], ['flags', 0, 0, 0, { list: [[0, 1.5, 0.5], [0.3, 2.5, 0.46], [-0.1,
      3.5, 0.5], [0.4, 4.6, 0.44]] }],
      ['letterBox', 1.5, 4, 0.2, {}, { size: 1.2 }], ['washing', 0, 0, 0, { from: [-5, 1.2], to: [-2.7, 2.6],
        high: 1.5 }],
      ['stool', -1.5, 1.6, 0.4, {}], ['boots', 1, 1.3, 0.2, {}, { size: 0.8 }], ['gourdLantern', 2.6, 2.4,
        -0.3, { size: 0.5 }],
      few([-1, 2.6, 0.4], [-1.3, 3.1, 0.46], [1.2, 3, 0.4], [3.4, 1.8, 0.5], [3.9, 1.4, 0.42], [-3.8, 2.2,
        0.4])],
    solids: [[0, -2.4, 3.4, 3], [-2.4, -1, 1.7, 3], [2.4, -1, 1.7, 3]], worn: [[0, 2.2, 1.6]], bare: [[0, 2.6,
      2.4]],
  },
  // The cart came up the hill to see the view, and grew roots.
  gardenCart: {
    near, slope: 0.18, r: 7, look: [0, 1.6, 0], garnish: 4.8,
    things: [['wagon', 0, -0.3, -1.3, { lost: true }, { size: 1.15 }], ['flowers', 0, 0, 0, { size: 0.17,
      list: [[-0.7, 1.5, 0.7], [0, 1.8, 0.6,
      'petal'], [0.8, 1.6, 0.74], [1.6, 1.3, 0.6, 'cloth'], [-1.5, 1.4, 0.6, 'petal'], [2.2, 0.8, 0.66],
        [-2.2, 1, 0.6, 'cloth'], [0.4, 2.4, 0.5]] }],
      ['wheel', 3.6, 1.9, 0.5, { r: 0.78, painted: 'gold' }, { up: 0.3, pitch: 0.24 }], ['crow', 3.6, 1.8,
        0.6, { pose: 'call', seed: 3 },
        { up: 0.5 }], ['fruit', 0, 0, 0, { list: [[-3, 1.6, 0.7], [-3.7, 1, 0.5], [-3.2, 0.7, 0.44]] }],
          ['chest', 2.8, -1.1, 0.6, {}, { roll: 0.3 }],
      ['ball', 1.4, 2.7, 0, { size: 0.36 }]],
    trees: [['hazel', -4.4, -2.2, 1, 0]],
    solids: [[-1, -0.4, 1.5, 2.6], [1.1, -0.2, 1.4, 2.6]], worn: [[1.2, 2.3, 1.1]],
  },
  stoneRing: {
    near, slope: 0.18, r: 8, look: [0, 2, 0], garnish: 6.2,
    things: [['stoneRing', 0, 0, 0, {}], ['candles', 0, 0, 0, { list: [[-0.7, 1.02, 0.1, 0.24], [-0.5, 1.02,
      0.3, 0.15], [0.6, 1.02, 0.1, 0.2]] }],
      ['bouquet', 0.1, 0.1, 0.5, {}, { up: 1.04 }], ['lute', 1.5, 0.9, 0.8, {}, { pitch: -0.3 }], few([-1.4,
        1.2, 0.5], [-1.8, 0.7, 0.4],
        [1.7, -1.1, 0.5], [0.8, 2.6, 0.4], [-0.9, -1.8, 0.5], [2.6, 0.6, 0.44])],
    solids: Array.from({ length: 9 }, (_, k) => [4.4 * Math.sin(((k + 0.5) / 9) * 2 * PI),
      4.4 * Math.cos(((k + 0.5) / 9) * 2 * PI), 0.7, 3.4])
      .concat([[0, 0, 0.9, 1]]), worn: [[0, 1.6, 1.4], [0, 4.4, 1]],
  },
  windWheel: {
    near, slope: 0.18, r: 6, look: [0, 4, 0], garnish: 4.2,
    things: [['windWheel', 0, 0, 0, {}], ['pail', 1.7, 2.3, 0.4, {}], ['pail', -1.6, 2.7, 0, { water: false },
      { roll: 1.4, up: 0.2 }],
      ['sheep', 0.3, 3.4, 2.9, { pose: 'graze', seed: 2 }], ['sheep', -3, 1.9, 1, { pose: 'rest', seed: 5 }],
        ['cask', 2.3, -0.8, 0, {}],
      few([-2, -0.8, 0.5], [-2.3, -0.3, 0.42], [2.7, 0.6, 0.46])],
    solids: [[-0.8, -0.8, 0.4, 5], [0.8, -0.8, 0.4, 5], [0.8, 0.8, 0.4, 5], [-0.8, 0.8, 0.4, 5], [-0.6, 1.9,
      0.6, 0.8], [0.6, 1.9, 0.6, 0.8]],
    worn: [[0, 3, 1.6]],
  },
  // He says that it was his grandmother's hat.
  giantHelm: {
    near, slope: 0.2, r: 7, look: [0, 2, 1], garnish: 4.8, once: true,
    things: [['giantHelm', 0, -0.8, 0.1, {}], ['washing', 0, 0, 0, { from: [2.9, 1.4], to: [5, 0.2],
      high: 1.5 }], ['stool', -1.6, 2.6, 0.3, {}],
      ['jug', -1.6, 2.6, 0.2, {}, { up: 0.5, size: 0.8 }], ['letterBox', 1.6, 3.4, -0.2, {}], ['toadstools',
        0, 0, 0, { list: [[-3, 1.2, 0.6],
        [-3.3, 0.7, 0.4], [-2.7, 1.6, 0.36]] }], few([0.7, 3, 0.4], [-0.6, 2.9, 0.44], [3, 2.2, 0.5], [-2.2,
          1.9, 0.4])],
    solids: [[0, -0.8, 2.4, 4]], worn: [[0, 2.7, 1.4]],
  },
  greatNest: {
    near, slope: 0.24, r: 6, look: [0, 3, 0], garnish: 4.2,
    things: [['greatNest', 0, -0.4, 0, {}], ['ladder', 0.5, 2, -0.1, { long: 3.2, missing: 4 },
      { pitch: -0.34 }], ['basket', -1.4, 2.2, 0.3, {}],
      ['boots', 1.6, 2.4, 0.4, { pair: 1 }], ['hat', 2.4, 1.6, 0.8, {}], few([-2.4, 1.4, 0.5], [-2.7, 0.9,
        0.4], [2.7, 0.4, 0.5])],
    solids: [[0, -0.4, 1.9, 3.6], [1.7, -1, 0.9, 2]], worn: [[0.4, 2.6, 1.2]],
  },
  // It still knows the hour. It is only not our hour.
  armillary: {
    near, slope: 0.18, r: 6, look: [0, 3.4, 0], garnish: 3.8,
    things: [['armillary', 0, 0, 0, {}], ['flags', 0, 0, 0, { list: [[0, 2.4, 0.6], [2.3, 0.6, 0.54], [-2.3,
      0.6, 0.54], [1.5, -1.9, 0.5],
      [-1.5, -1.9, 0.5]] }], ['easelStand', -2.3, 1.7, 0.7, {}], ['stool', -1.5, 2.6, 0, {}], ['lantern', 2.4,
        1.3, 0, { size: 0.9 }, { up: 0.88 }],
      few([1.6, 2.2, 0.4], [2.7, -0.4, 0.5], [-2.8, -0.2, 0.44], [0.9, 3, 0.4])],
    solids: [[0, 0, 1.7, 5]], worn: [[-0.8, 2.6, 1.3]],
  },
  stairToNowhere: {
    near, slope: 0.18, r: 7, look: [0.4, 3.4, 0], garnish: 5,
    things: [['stairToNowhere', 0, -0.4, 0, {}], ['boots', -4.9, 1.2, 0.5, { family: 'cloth' }], ['cat', 3.2,
      -0.2, 0.4, {}, { up: 4.6, size: 1.4 }],
      ['stool', 1, 2.2, 0.2, {}], few([-1.4, 1.4, 0.5], [-0.9, 1.7, 0.4], [2, 1.4, 0.5], [2.5, 1.7, 0.4],
        [-3.4, 1.4, 0.44])],
    solids: [[-2.9, -0.4, 0.95, 0.8], [-1.8, -0.4, 0.95, 1.4], [-0.7, -0.4, 0.95, 2.2], [0.4, -0.4, 0.95,
      2.9], [1.5, -0.4, 0.95, 3.6],
      [2.6, -0.4, 0.95, 4.2], [3.7, -0.4, 1, 7]], worn: [[-4.6, 0.4, 1.3], [0.8, 1.8, 1.3]],
  },
  // Nine held the hill. Nine helmets, and one of them is a child's.
  lastStand: {
    near, slope: 0.26, r: 6, look: [0, 2.6, 0], garnish: 4.2,
    things: [['cairn', 0, 0, 0, { high: 8 }, { size: 1.5 }], ['banner', -2, -0.6, 0.24, { high: 5.4 }],
      ['banner', 2.1, -0.9, -0.3, { high: 4.4,
      family: 'roof', long: 2 }, { roll: -0.16 }], ['helmet', 1.2, 1.5, 0.4, {}, { up: 0.24 }], ['helmet',
        -1.1, 1.7, -0.4, {}, { up: 0.24, roll: 0.3 }],
      ['helmet', 0.2, 1.9, 0.1, {}, { up: 0.18, size: 0.7 }], ['bouquet', 0.6, 2.2, 0.4, {}], ['candles',
        -0.4, 2.1, 0, { list: [[0, 0.03, 0, 0.2],
        [0.16, 0.03, 0.08, 0.12]] }], rocks([2.7, 0.8, 1], [-2.9, 0.6, 0.8]), few([-1.8, 1.4, 0.44], [1.9,
          1.3, 0.5], [-2.3, 0.9, 0.4])],
    solids: [[0, 0, 1.4, 4], [-2, -0.6, 0.35, 5], [2.1, -0.9, 0.35, 4]], worn: [[0.1, 2.3, 1.4]],
  },
  lostArches: {
    near, slope: 0.2, r: 8, look: [0, 4, 0], garnish: 5.4,
    things: [['lostArches', 0, -0.4, 0.06, {}], ['blanket', -1.4, 1.6, 0.3, { w: 1.8, d: 1.4 }], ['basket',
      -0.8, 1.2, 0.4, {}], ['loaf', -1.8, 1.7,
      0.2, {}, { up: 0.05 }], ['jug', -1.2, 2.1, 0, {}], ['kingsHand', 4.6, 1.8, -0.6, {}, { size: 0.34 }],
      few([-3.4, 1.5, 0.5], [-3.8, 1, 0.42], [1.4, 1.6, 0.5], [1.8, 1.2, 0.4], [3, 1.7, 0.44])],
    solids: [[-3.2, -0.4, 1, 6], [0.4, -0.4, 1, 6], [4, -0.4, 1, 3]], worn: [[-1.4, 1.2, 1.6]],
  },
  // The heir has only gone to find a chair for his mother.
  hillThrone: {
    near, slope: 0.18, r: 7, look: [0, 2.6, 0], garnish: 4.8,
    things: [['hillThrone', 0, -0.6, 0, {}], ['flags', 0, 0, 0, { list: [[0, 2.3, 0.6], [0.1, 3.4, 0.54],
      [-0.1, 4.5, 0.5]] }],
      ['banner', -3.4, -0.4, 0.3, { high: 5 }], ['banner', 3.4, -0.4, -0.3, { high: 5 }], ['stool', 1.7, 2.3,
        0.3, {}], ['ball', -1.6, 2.7, 0,
        { size: 0.36 }], few([-2.3, 1.7, 0.5], [-2.7, 1.2, 0.4], [2.5, 1.3, 0.5], [2.8, 0.8, 0.42])],
    solids: [[0, -0.8, 1.9, 5], [-3.4, -0.4, 0.35, 5], [3.4, -0.4, 0.35, 5]], worn: [[0, 2.8, 1.5]],
  },
};
// The order in which they are laid over the land, see aimed() in deal.js. Neighbours in this list become
// neighbours out there, and so do the first and the thirteenth. Where one line holds several, those that suit
// the land take turns.
export const LAID = [
  ['oneTree', 'swing'], ['lastCorner'], ['tarn'], ['needle'], ['ribs', 'beast'], ['hives', 'cairn',
    'woodcutter'], ['greatSword'],
  ['lookout'], ['burrow', 'hollow'], ['gardenCart', 'cart'], ['stoneRing'], ['windWheel', 'scarecrow'],
    ['tents'],
  ['giantHelm', 'hand'], ['lady', 'shrine'], ['greatNest'], ['beacon', 'game'], ['wreck', 'boat', 'pillars'],
    ['armillary'],
  ['stumpTower'], ['totem', 'greatCap', 'spring'], ['stairToNowhere'], ['lastStand', 'grave'], ['hut',
    'ricks'],
  ['lostArches'], ['crystals', 'kite', 'waystone'], ['hillThrone'], ['lampTree', 'bellFrame'], ['brokenGate'],
];

// A number out of two, the same for ever.
export const number = (a, b) => {
  let h = imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h = imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
};
// What stands on a place of the open land (land/aims.js, { id: 'a:<i>:<j>', slope }), answered as by deal().
// Every piece of land has a line of the list of its own, laid out like a carpet of knight's moves: the same
// line comes again five pieces further on at the soonest, some seven hundred metres. `plans` are all scenes.
export function lay(plans, { id, slope }, land) {
  const [, i, j] = id.split(':').map(Number),
    n = LAID.length,
    dice = number(i * 4096 + j, 77),
    here = LAID[(((i + j * 12) % n) + n) % n].filter((name) => !plans[name].lands
      || plans[name].lands.includes(land)),
    firm = here.filter((name) => slope <= plans[name].slope),
    fit = firm.length ? firm : here;
  return fit.length ? { plan: fit[dice % fit.length], variant: (dice >>> 9) % 4 } : null;
}
// What the open land lays round such a place, beyond what garnish() of deal.js adds: two crescents of
// flowers, bushes at its back, and for every second one a great tree that is seen from afar. Rows of plants
// as garnish() answers them.
export function wreath({ r, leans, trees = [] }, { number: seed = 1, land }) {
  const { shrubs, lone, meadow } = DRESS[DRESS_OF[land] ?? 'vale'],
    dice = (k) => (number(seed, k) & 1023) / 1023,
    out = [];
  const [first, second] = [0, 1].map((k) => meadow.drifts[number(seed, 40 + k) % meadow.drifts.length]);
  for (let k = 0; k < 16; k++) {
    const left = k % 2 ? 1 : -1,
      a = left * (0.62 + 1.9 * dice(50 + k)),
      d = r * 0.7 + 3.4 * dice(70 + k);
    out.push([k % 5 ? first : second, d * sin(a), d * cos(a), 0.9 + 0.5 * dice(90 + k),
      6.28 * dice(110 + k)]);
  }
  for (let k = 0; k < 4; k++) {
    const a = PI + (dice(130 + k) - 0.5) * 2.6,
      d = r + 0.4 + 2.4 * dice(140 + k);
    out.push([shrubs[k % shrubs.length][0], d * sin(a), d * cos(a), 0.8 + 0.5 * dice(150 + k),
      6.28 * dice(160 + k)]);
  }
  if (!leans && !trees.some(([kind]) => kind === 'willow') && seed % 2) {
    const a = PI + (seed % 4 > 1 ? 0.85 : -0.85),
      kind = lone.kind.length ? lone.kind[seed % lone.kind.length] : lone.kind;
    out.push([kind, (r + 2) * sin(a), (r + 2) * cos(a), lone.size[0] + (lone.size[1] - lone.size[0])
      * dice(170), 6.28 * dice(171)]);
  }
  return out;
}
