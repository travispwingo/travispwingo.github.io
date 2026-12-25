// Small scenes, each a tiny story without words. Data like the plans of the camps:
//   near    where the land has to offer a place: town, fork, road, bank, wood, hilltop, quiet or rise. The road or
//           the water lies along +z, and so does the best view.
//   slope   the steepest ground it bears, rise over run        r  how far it reaches from its middle
//   wet     it reaches out over water                          once  never twice in one land
//   wide    the widest water it makes sense at, from shore to shore in metres
//   look    what the eye should come to rest on                 lands  only there (none: everywhere)
//   things  [kind, x, z, yaw, what it is told, how it lies]    how: up, pitch, roll, size, wet (on the water)
//   trees   [kind of plant, x, z, scale, yaw], drawn by the flora of the land
//   leans   it hangs from the first of its trees and cannot do without it
//   solids  [x, z, r, height]                                   worn   [x, z, r] trodden to the earth
//   bare    [x, z, r] where the grass stays as short as a lawn, so that nothing is hidden in it
// Whoever passes should want to stop, look, and guess what happened. No sign and no quest ever explains it.
import * as things from './things.js';
import * as dwellings from './dwellings.js';
import * as relics from './relics.js';
import * as waymarks from './waymarks.js';
import * as wayside from './wayside.js';
import * as summits from './summits.js';
import { aims, lay, wreath } from './aims.js';
import { verges } from './verges.js';
import { ways } from './ways.js';

export const drawn = { ...things, ...dwellings, ...relics, ...waymarks, ...wayside, ...summits };
// What grows beside a scene where snow lies, in place of its own trees.
export const winter = {
  hazel: 'juniper', hawthorn: 'larch', birch: 'youngpine', oak: 'wolfpine', willow: 'larch',
};
const { PI } = Math;
const green = ['hearthvale', 'oldwood', 'amberwood', 'blossom', 'larkmoor', 'mistfen', 'saltroot', 'gullmark',
  'verdant', 'tawnyreach', 'cloudsteps', 'violet'];

export const scenes = {
  ...ways,
  ...verges,
  ...aims,
  // The wheel went on alone, and the pumpkins after it. He left the lantern and went for help.
  cart: {
    near: ['road', 'fork'], slope: 0.16, r: 7, look: [1.2, 1.3, 0],
    things: [
      ['wagon', -0.6, -0.4, -PI / 2 + 0.32],
      ['wheel', 5.1, 1.9, 0.5, { r: 0.74, painted: 'gold' }, { up: 0.66, pitch: 1.18 }],
      ['stones', 0, 0, 0, { list: [[5.2, 1.25, 1.15], [1.85, 0.75, 0.5, 0.5], [6, 1.4, 0.5]] }],
      ['fruit', 0, 0, 0, { list: [[2.5, 1.7, 0.62], [3.3, 2.4, 0.5], [2.9, 0.5, 0.72], [4.1, 1.5, 0.44],
        [3.7, 3.2, 0.36], [1.8, 2.5, 0.4]] }],
      ['chest', 2.6, -0.8, 0.5, {}, { roll: 0.5, up: 0.16 }],
      ['sack', 1.9, -1.3, 0, { size: 0.74 }],
      ['lantern', 1.35, 1.75, 0.3, { size: 0.8 }, { up: 0.84 }],
      ['cask', -3.6, 1.1, 1.2, { lying: true }],
      ['hat', -1.2, 2.1, 0.4, {}, { up: 0.02 }],
      ['flowers', 0, 0, 0, { list: [[4.7, 0.6, 0.5], [5.6, 0.7, 0.42, 'petal'], [-3.3, 2.2, 0.4],
        [-3.7, 1.9, 0.5, 'petal']] }],
    ],
    trees: [['hazel', -5.4, -2.6, 1, 0.4]],
    solids: [[-1.8, -0.8, 1.4, 2.6], [0.8, 0.1, 1.4, 2.6], [5.2, 1.3, 0.8, 1]],
      worn: [[1, 1, 2.6], [4, 2, 1.4]], bare: [[-1.2, 2.1, 0.5], [-3.6, 1.1, 0.6]],
  },
  // They only went to look at the brook. The crows had been waiting.
  picnic: {
    near: ['quiet', 'hilltop', 'road'], slope: 0.14, r: 5, look: [0, 0.5, 0.2], lands: green,
    things: [
      ['blanket', 0, 0, 0.2, {}],
      ['basket', 0.75, -0.42, 0.9, { size: 1.25 }, { roll: 1.35, up: 0.36 }],
      ['fruit', 0.1, 0, 0, { kind: 'apple', family: 'fruit',
        list: [[0.18, -0.35, 0.2], [0.38, 0.12, 0.19], [0.02, 0.62, 0.2], [0.5, 0.42, 0.18],
        [-1.55, 1.1, 0.19]] }],
      ['loaf', -0.55, 0.1, 0.5, { size: 1.15 }, { up: 0.08 }],
      ['jug', -0.98, -0.62, 0, { size: 1.1 }, { up: 0.07 }],
      ['cup', -0.7, -0.75, 0, {}, { up: 0.07 }],
      ['cup', 0.72, 0.62, 0, {}, { up: 0.13, roll: 1.5 }],
      ['crow', -0.5, 0.72, PI - 0.1, { pose: 'peck', seed: 2 }, { up: 0.06 }],
      ['crow', -1.22, 0.2, 1.7, { pose: 'peck', seed: 3 }, { up: 0.05 }],
      ['crow', 1.5, 0.7, -2.2, { pose: 'call', seed: 4 }],
      ['crow', 0.96, -0.5, -0.6, { pose: 'stand', seed: 5 }, { up: 0.58 }],
      ['crow', 1.9, -1.1, 0.8, { pose: 'fly', seed: 6, prize: 'fruit', size: 1.4 },
        { up: 2.05, pitch: -0.2, roll: 0.25 }],
      ['hat', -2, -0.5, 0.3, { band: 'roof' }],
      ['lantern', -1.35, -1.05, 0.2, { size: 0.74 }, { up: 0.78 }],
      ['lute', -2.75, -1.55, 0.7, {}, { pitch: -0.32, up: 0.02, size: 1.15 }],
      ['flowers', 0, 0, 0, { list: [[1.9, 1.4, 0.42], [2.2, 1.1, 0.5, 'petal'], [2.5, 1.5, 0.36],
        [-2, 1.4, 0.4, 'petal'], [-2.3, 1.1, 0.46], [2.3, -0.4, 0.4, 'petal']] }],
    ],
    trees: [['oak', -3.4, -2.6, 0.95, 1]],
    solids: [], worn: [], bare: [[0, 0, 2], [-1.6, 1.1, 0.5]],
  },
  // Somebody comes every morning.
  grave: {
    near: ['hilltop', 'quiet', 'wood'], slope: 0.16, r: 4.5, look: [0, 0.9, -0.4],
    things: [
      ['headstone', 0, -1.15, 0.05, {}, { roll: 0.035 }],
      ['mound', 0, 0.25, 0, {}],
      ['helmet', 0.04, -1.15, 0.35, {}, { up: 1.53 }],
      ['bouquet', 0.12, 0.35, 0.4, { count: 9 }, { up: 0.33, size: 1.15 }],
      ['bouquet', -0.95, -0.7, -0.6, { dry: true, count: 5 }],
      ['bouquet', -1.12, -0.45, -1.1, { dry: true, count: 5 }],
      ['bouquet', -0.9, -0.2, -1.5, { dry: true, count: 5 }, { up: 0.1 }],
      ['crook', 0.95, -0.85, 1.6, { long: 1.35 }],
      ['lantern', 0.95, -0.62, 0, { size: 0.72 }, { up: 1.15 }],
      ['logSeat', 2.3, 0.75, -1.15, {}],
      ['flags', 0, 0, 0, { list: [[0.6, 2.1, 0.32], [0.95, 2.85, 0.36], [0.7, 3.65, 0.33]] }],
      ['flowers', 0, 0, 0, { size: 0.11, list: [[-0.85, 0.7, 0.24, 'petal'], [0.86, 0.35, 0.26, 'petal'],
        [-0.8, 1.05, 0.2]] }],
    ],
    trees: [['birch', -2.5, -2.2, 1, 0.6]],
    solids: [[0, -1.15, 0.55, 1.6], [2.3, 0.75, 0.7, 0.5]], worn: [[1.3, 1.1, 0.9], [0.8, 3, 0.7]],
      bare: [[0, 0.3, 1.5], [-0.95, -0.4, 0.7]],
  },
  // Of all the lamps of this road only one is still lit, and there is oil in the can.
  lamp: {
    near: ['road', 'fork'], slope: 0.18, r: 6, look: [0.4, 2.7, 0],
    things: [
      ['lampPost', 0, 0, 0.35, {}],
      ['ladder', -0.42, 0.5, -0.45, { long: 3.1, rungs: 8 }, { pitch: -0.24 }],
      ['oilCan', 0.95, 0.75, 0.6, {}, { size: 1.15 }],
      ['stool', 1.55, 0.35, 0.4, {}],
      ['cup', 1.6, 0.38, 0, {}, { up: 0.5, size: 1.3 }],
      ['candles', 0, 0, 0, { lit: false, list: [[0.3, 0.52, 0.16, 0.05], [-0.18, 0.52, 0.22, 0.08],
        [0.08, 0.52, 0.26, 0.03]] }],
      ['lampPost', -4.4, -1.3, 0.3, { lit: false }, { roll: 0.5, up: -0.2 }],
      ['stones', 0, 0, 0, { list: [[-4.1, -0.6, 0.8], [-5.5, -1.7, 0.6], [0.9, -0.7, 0.7],
        [-3.3, -1.5, 0.4]] }],
      ['flags', 0, 0, 0, { list: [[2.4, -0.3, 0.34], [3.15, -0.9, 0.3], [3.8, -1.7, 0.34],
        [4.6, -2.3, 0.3]] }],
      ['flowers', 0, 0, 0, { list: [[-0.9, -0.5, 0.6], [-1.15, -0.2, 0.46, 'petal'], [1.3, -0.8, 0.5],
        [-3.6, -0.3, 0.5, 'petal'], [-5.1, -0.8, 0.44]] }],
    ],
    solids: [[0, 0, 0.6, 4], [-4.6, -1.3, 0.6, 1.4]], worn: [[1, 0.6, 1.1]],
  },
  // One stone was loose. The boot is still there, and since then a lantern hangs on the post.
  ford: {
    near: ['bank'], slope: 0.43, r: 8, look: [0.2, 0.3, 4.5], wet: true, wide: 16,
    things: [
      ['flags', 0, 0, 0, { level: true, lift: 0, deep: 0.8,
        list: [[0, 1.3, 0.62], [0.35, 2.55, 0.58], [0.1, 3.75, 0.64], [-0.15, 6.4, 0.6], [0.2, 7.6, 0.62]] },
        { wet: true, up: 0.26 }],
      ['flags', 1.55, 5.2, 0.8, { level: true, deep: 0.5, list: [[0, 0, 0.6]] },
        { wet: true, up: 0.1, roll: -0.5, pitch: 0.24 }],
      ['boots', 0.12, 3.8, 1.3, { pair: 1 }, { wet: true, up: 0.3, size: 1.25 }],
      ['hat', 2.6, 4.7, 0.5, { band: 'cloth', size: 1.15 }, { wet: true, up: 0.02, roll: 0.12 }],
      ['crook', 1.95, 5.5, 0.9, { long: 1.7 }, { wet: true, up: 0.0, pitch: 1.3 }],
      ['ribbons', 0, 0, 0, { from: [-0.95, 0.5], to: [-0.6, 3.9], high: 1.05, count: 0, sag: 0.4,
        poles: false }],
      ['post', -0.95, 0.5, 0, { high: 1.5 }],
      ['post', 0.95, 0.4, 0, { high: 1.35 }, { roll: -0.12 }],
      ['post', -0.95, 8.6, 0, { high: 1.4 }, { roll: 0.1 }],
      ['lantern', -0.78, 0.62, 0, { size: 0.72 }, { up: 1.38 }],
      ['bracket', -0.95, 0.42, 0.7, {}, { up: 1.4 }],
      ['sack', 1.5, 0.35, 0, { size: 0.62, family: 'leather' }],
      ['pail', 2.1, 0.1, 0.4, { water: false }, { roll: 1.5, up: 0.24 }],
      ['stones', 0, 0, 0, { list: [[-1.6, 0.9, 0.9], [2.3, 1.1, 0.75], [-2.4, 0.3, 0.6], [-1.8, 8.3, 0.9],
        [1.7, 8.4, 0.7]] }],
      ['reeds', 0, 0, 0, { list: [[-2.6, 1.2, 1.1], [-3.1, 0.9, 1], [2.9, 1, 1.1], [2.2, 8, 1.2],
        [-2.6, 7.9, 1.1]] }],
    ],
    solids: [], worn: [[0, -0.2, 1.3]],
  },
  // Whoever sat here first is grown, and the doll has the swing to herself.
  swing: {
    near: ['wood', 'hilltop', 'quiet', 'road'], slope: 0.15, r: 7, look: [1.9, 1.6, 0.4], lands: green,
    things: [
      ['swing', -2.6, -0.9, 0.12, { high: 4.6, reach: 6.2, seat: 4.4 }],
      ['ball', 3.5, 1.3, 0.4, { size: 0.42 }],
      ['boots', 0.6, 0.95, 1.2, { family: 'cloth' }, { size: 0.72 }],
      ['logSeat', 4.9, -0.6, -0.8, { long: 1.5 }],
      ['flowers', 0, 0, 0, { list: [[0.3, 1.9, 0.36, 'petal'], [0.7, 2.1, 0.44], [1, 1.8, 0.34, 'petal'],
        [3.9, 1.8, 0.4], [4.3, 1.5, 0.46, 'petal'], [-1.2, 1.5, 0.4]] }],
    ],
    trees: [['elder', -2.9, -0.9, 0.82, 0.8]], leans: true,
    solids: [[4.9, -0.6, 0.6, 0.5]], worn: [[1.8, -0.6, 1.3]], bare: [[0.6, 0.95, 0.4], [3.5, 1.3, 0.35]],
  },
  // The kettle is on. The flock knows the way.
  hut: {
    near: ['quiet', 'hilltop', 'road'], slope: 0.14, r: 8, look: [0, 1.7, 0.6],
    things: [
      ['shepherdsHut', -0.4, -0.8, 0.5, {}],
      ['hurdle', 0, 0, 0, { from: [2.6, -2.2], to: [5.6, -1.3] }],
      ['hurdle', 0, 0, 0, { from: [5.7, -1.1], to: [6.3, 1.5] }],
      ['hurdle', 0, 0, 0, { from: [2.3, -1.9], to: [2, -0.4], broken: true }],
      ['sheep', 4.3, 0.1, -0.7, { pose: 'graze', seed: 2 }, { size: 1.12 }],
      ['sheep', 3.3, 1.9, 0.6, { pose: 'rest', seed: 3 }, { size: 1.08 }],
      ['sheep', 5, 2.6, -1.4, { pose: 'look', seed: 4 }, { size: 0.92 }],
      ['crook', 0.55, 1.85, -1.05, { long: 1.9 }, { pitch: -0.22, up: 0 }],
      ['stool', -1.3, 2.7, 0, {}],
      ['pail', -0.75, 2.95, 0.6, {}],
      ['cask', -2.6, 1, 0.3, {}],
      ['sack', -2.55, 1.75, 0, { family: 'linen', size: 0.85 }],
      ['flowers', 0, 0, 0, { list: [[-3.1, 1.4, 0.42], [-3.3, 1.8, 0.36, 'petal'], [1.9, 0.3, 0.4],
        [6.5, 1.9, 0.4, 'petal']] }],
    ],
    trees: [['birch', -4.4, -3.2, 1.05, 0.2]],
    solids: [[-0.9, -1.8, 1.4, 3.4], [0.1, 0, 1.5, 3.4], [4.1, -1.8, 1, 1], [6, 0.2, 0.9, 1]],
      worn: [[0.8, 1.8, 1.6]],
  },
  // It pointed to four towns. Now it points to the sky, and a child has done what it could, and left a light.
  signpost: {
    near: ['road', 'fork'], slope: 0.18, r: 5, look: [1, 0.8, 0.3],
    things: [
      ['fallenPost', -1.2, -0.3, 0.25, {}, { size: 1.15 }],
      ['newSign', 2.9, 0.7, -0.35, {}, { size: 1.15 }],
      ['stones', 0, 0, 0, { list: [[-1.6, -0.75, 0.62], [-1.75, 0.15, 0.55], [-0.8, -0.75, 0.42],
        [3.2, 0.4, 0.4], [2.55, 0.4, 0.36], [2.8, -1.7, 1.1]] }],
      ['crow', -1.15, -0.28, 0.9, { pose: 'call', seed: 2 }, { up: 0.98 }],
      ['patch', -1.2, -0.2, 0, { r: 0.95, high: 0.09 }],
      ['ball', 3.6, 1.3, 0, { size: 0.3 }],
      ['candles', 2.35, 0.95, 0, { list: [[0, 0.05, 0, 0.16], [0.17, 0.04, 0.06, 0.1]] }],
      ['flowers', 0, 0, 0, { list: [[-0.2, 0.9, 0.4, 'petal'], [0.1, 1.1, 0.34], [2.2, -1, 0.5],
        [2, -1.4, 0.44, 'petal'], [-2.2, 0.5, 0.42]] }],
    ],
    trees: [['hawthorn', -3.6, -2.8, 0.9, 2]],
    solids: [[-1.2, -0.3, 0.5, 1], [1, -0.4, 0.5, 0.5], [2.8, -1.7, 0.7, 0.8]],
      worn: [[-1, 0, 1.1], [2.9, 1, 0.7]],
  },
  // Somebody small lives here, and washes on Mondays.
  hollow: {
    near: ['wood', 'quiet'], slope: 0.16, r: 7, look: [0, 2.2, 1], lands: green,
    things: [
      ['hollowTree', 0, -1, 0.15, {}],
      ['flags', 0, 0, 0, { list: [[0.4, 1.75, 0.3], [0.75, 2.4, 0.26], [0.65, 3.1, 0.3], [1.05, 3.75, 0.25],
        [1.5, 4.35, 0.3]] }],
      ['toadstools', 0, 0, 0, { list: [[-1.5, 2, 0.75], [-1.95, 1.65, 0.5], [-1.15, 2.35, 0.36],
        [2.2, 1.3, 0.55], [2.5, 1.65, 0.34], [-2.9, 0.4, 0.45]] }],
      ['washing', 0, 0, 0, { from: [2.7, -0.6], to: [5.2, 0.9], high: 1.3 }],
      ['letterBox', 1.75, 3.3, 0.35, {}, { size: 1.15 }],
      ['stool', -0.95, 1.85, 0, {}, { size: 0.6 }],
      ['pail', 3.6, 1.1, 0.5, {}, { size: 0.8 }],
      ['stones', 0, 0, 0, { list: [[3.1, -1.6, 0.9], [-3.2, -1.2, 0.7]] }],
      ['flowers', 0, 0, 0, { list: [[-0.4, 2.7, 0.36], [-0.7, 3, 0.44, 'petal'], [-0.2, 3.3, 0.32, 'petal'],
        [2.1, 2.5, 0.4], [2.5, 2.7, 0.46, 'petal'], [-2.6, 1.4, 0.44]] }],
    ],
    trees: [['hazel', 3.9, -3.2, 1.1, 1], ['birch', -4.6, -2.6, 1.05, 0]],
    solids: [[0, -1, 1.75, 5]], worn: [[0.6, 1.9, 0.9]],
  },
  // The captain could not part with her. She has never bloomed so well.
  boat: {
    near: ['hilltop', 'quiet'], slope: 0.12, r: 6, look: [0, 1.1, 0], lands: green,
    things: [
      ['rowboat', 0, 0, 1.15, {}, { up: 0.12, roll: 0.05, size: 1.12 }],
      ['bed', 0, 0, 1.15, {}, { up: 0.12, size: 1.12 }],
      ['stones', 0, 0, 0, { list: [[-1.2, 0.35, 0.6], [1.4, -0.1, 0.62], [0.4, 0.95, 0.5],
        [-0.3, -0.9, 0.55]] }],
      ['oar', -2.7, -1, 0.2, { long: 2.9 }, { roll: -0.34, up: -0.1 }],
      ['oar', -1.75, -1, 0.2, { long: 2.9 }, { roll: 0.34, up: -0.1 }],
      ['mast', 2.9, -1.5, 0, {}],
      ['net', 0, 0, 0, { from: [-2.35, -1.15], to: [-4.7, -0.1], high: 1.6 }],
      ['post', -4.7, -0.1, 0, { high: 1.75 }],
      ['stool', 2.4, 1.15, 0, {}],
      ['jug', 2.42, 1.15, 0.5, {}, { up: 0.5, size: 0.8 }],
      ['pail', 1.9, 1.75, 0.3, {}],
    ],
    trees: [],
    solids: [[-0.9, -0.4, 0.95, 1.1], [0.9, 0.4, 0.95, 1.1], [2.9, -1.5, 0.25, 5]], worn: [[2.3, 1.2, 0.9]],
      bare: [[0, 0.6, 1]],
  },
  // Somebody climbed for it. One shoe stayed up there.
  kite: {
    near: ['hilltop', 'quiet', 'road'], slope: 0.18, r: 5, look: [0.6, 3.4, 0.6],
    things: [
      ['kiteTree', 0, 0, 0.1, {}, { size: 1.12 }],
      ['ladder', 0.55, 1.45, -0.2, { long: 2.9, rungs: 7, missing: 3 }, { pitch: -0.34 }],
      ['boots', -1.42, 0.95, 0.5, { pair: 1, family: 'cloth' }, { up: 3.28, size: 0.8, roll: 0.3 }],
      ['hat', 1.95, 1.35, 0.5, { family: 'roof', band: 'gold', size: 0.8 }],
      ['reel', 1.35, 1.95, 0.8, {}],
      ['lantern', -0.45, 1.75, 0.8, { size: 0.8 }, { up: 0.84 }],
      ['stones', 0, 0, 0, { list: [[-1.7, -0.6, 0.9], [1.6, -0.9, 0.7], [-2.2, 0.1, 0.45]] }],
      ['flowers', 0, 0, 0, { list: [[-1.6, 1.4, 0.4], [-1.9, 1.7, 0.34, 'petal'], [2.4, 0.2, 0.42, 'petal'],
        [2.6, 0.6, 0.36]] }],
    ],
    solids: [[0, 0, 0.75, 6]], worn: [[0.8, 1.5, 0.9]],
  },
  // His cape kept off dragons once. The crows ask how long ago.
  scarecrow: {
    near: ['quiet', 'road'], slope: 0.1, r: 6, look: [0, 1.7, 0], lands: green,
    things: [
      ['scarecrow', 0, 0.2, 0.12, {}, { size: 1.12, roll: 0.05 }],
      ['furrows', 0, -0.9, 0.08, { rows: 5, long: 5.4 }],
      ['crow', -1.18, 0.35, 0.5, { pose: 'stand', seed: 2 }, { up: 2.12 }],
      ['crow', 1.12, 0.05, -0.7, { pose: 'call', seed: 3 }, { up: 1.92 }],
      ['crow', 1.5, 2.1, -2.4, { pose: 'peck', seed: 4 }],
      ['fruit', 0, 0, 0, { list: [[-1.7, 2.2, 0.8], [-2.5, 1.9, 0.6], [-2.1, 2.7, 0.5], [2.6, 2.3, 0.66],
        [3.1, 1.6, 0.52], [-1.95, 2.15, 0.42, 0.7]] }],
      ['helmet', 3.25, 2.55, 0.5, {}, { up: 0.2, roll: 0.2, size: 1.05 }],
      ['gourdLantern', 1.95, 2.95, 0.25, { size: 0.72 }],
      ['hurdle', 0, 0, 0, { from: [-4, -3.6], to: [-0.6, -4] }],
      ['hurdle', 0, 0, 0, { from: [0.8, -4], to: [3.9, -3.5], broken: true }],
    ],
    trees: [],
    solids: [[0, 0.2, 0.4, 3], [-2.3, -3.8, 1.5, 1], [2.4, -3.8, 1.4, 1]], worn: [[0, -0.6, 2.7]],
      bare: [[1.95, 3.1, 0.75], [3.2, 2.7, 0.6]],
  },
  // It is almost done. Only the light has to come back once more.
  painter: {
    near: ['hilltop'], slope: 0.14, r: 4.5, look: [0, 1.4, 0], lands: green, view: [0, 1, -1],
    things: [
      ['easelStand', -0.75, 0.2, 0.25, {}, { size: 1.15 }],
      ['parasol', 1.6, -0.7, 0.3, {}, { roll: 0.12, pitch: 0.08, size: 1.05 }],
      ['stool', 0.6, 0.95, 0.5, {}],
      ['palette', 0.62, 0.95, 0.8, {}, { up: 0.51, size: 1.05 }],
      ['chest', 1.55, 0.55, -0.35, { w: 0.62, h: 0.42, d: 0.46 }],
      ['jug', 1.45, 0.5, 0, { size: 0.72 }, { up: 0.42 }],
      ['brushes', 1.45, 0.5, 0, {}, { up: 0.66 }],
      ['boots', -2.05, 1, 1.1, {}],
      ['hat', 1.72, 0.62, 0.3, { band: 'cloth', size: 0.85 }, { up: 0.42 }],
      ['basket', 2.4, 0.15, 0.4, {}],
      ['lantern', -0.15, 1.25, 0.8, { size: 0.74 }, { up: 0.78 }],
      ['flowers', 0, 0, 0, { list: [[-2, 0.3, 0.44], [-2.3, 0.1, 0.5, 'petal'], [-2.1, -0.3, 0.36, 'petal'],
        [2.6, 0.9, 0.4], [2.9, 0.6, 0.46, 'petal'], [-1.2, -1.3, 0.5]] }],
    ],
    trees: [],
    solids: [[-0.75, 0.2, 0.5, 2.1], [1.6, -0.7, 0.2, 2.6]], worn: [[0.4, 0.8, 1]],
      bare: [[1.6, 0.4, 1.1], [-2, 1, 0.6]],
  },
  // A ribbon for each one who set out, a second one for each who came home.
  shrine: {
    near: ['road', 'hilltop', 'fork', 'town'], slope: 0.18, r: 5, look: [0, 1.5, 0],
    things: [
      ['shrine', 0, -0.7, 0, {}],
      ['ribbons', 0, 0, 0, { from: [-3.7, 0.4], to: [-1.1, -0.9], high: 2.35, count: 12 }],
      ['ribbons', 0, 0, 0, { from: [1.1, -0.9], to: [3.8, 0.2], high: 2.35, count: 12 }],
      ['candles', 0, 0.35, 0, { list: [[-0.42, 0.2, -0.05, 0.18], [-0.24, 0.2, 0.08, 0.1],
        [0.4, 0.2, 0, 0.14], [0.58, 0.2, -0.12, 0.2], [-0.62, 0.2, -0.14, 0.24]] }],
      ['bouquet', 0.12, 0.3, 0.5, {}, { up: 0.2 }],
      ['loaf', -0.95, 0.6, 0.3, { size: 0.75 }],
      ['basket', 1.15, 0.6, 0.6, {}],
      ['fruit', 0, 0, 0, { kind: 'apple', family: 'fruit',
        list: [[1.05, 0.6, 0.19, 0.24], [1.24, 0.68, 0.18, 0.25], [1.2, 0.52, 0.18, 0.27],
        [1.55, 0.9, 0.18]] }],
      ['flags', 0, 0, 0, { list: [[0, 1.3, 0.42], [0.35, 2.15, 0.36], [-0.3, 2.35, 0.32],
        [0.05, 3.1, 0.4]] }],
      ['stones', 0, 0, 0, { list: [[-1.65, -1.2, 0.8], [1.75, -1.3, 0.7], [-3.9, 0.8, 0.5]] }],
      ['flowers', 0, 0, 0, { list: [[-1.5, 0.4, 0.4, 'petal'], [-1.75, 0.1, 0.5], [1.75, 0.2, 0.46, 'petal'],
        [2, 0, 0.4], [-1.9, 0.6, 0.36]] }],
    ],
    trees: [['hawthorn', -4.4, -2.7, 1, 1]],
    solids: [[0, -0.7, 1.15, 2.6]], worn: [[0, 1.6, 1.2], [0, 2.9, 0.7]],
      bare: [[1.2, 0.6, 0.6], [-0.95, 0.6, 0.5]],
  },
  // The best fisher of these shores has four paws.
  jetty: {
    near: ['bank'], slope: 0.43, r: 7, look: [0.2, 0.7, 3], wet: true,
    things: [
      ['jetty', 0, 0.2, 0, {}],
      ['rod', 0.5, 4.5, 0.5, { drop: 0.55 }, { wet: true, up: 0.55 }],
      ['pail', -0.32, 3.6, 0.3, { fish: 0 }, { wet: true, up: 0.62, roll: 1.42 }],
      ['cat', 0.32, 3.55, -0.5, {}, { wet: true, up: 0.52, size: 1.45 }],
      ['fishbone', -0.42, 4.35, 0.5, {}, { wet: true, up: 0.53, size: 1.4 }],
      ['fishbone', 0.02, 4.85, -0.7, {}, { wet: true, up: 0.53, size: 1.2 }],
      ['fishbone', -0.1, 2.75, 2, {}, { wet: true, up: 0.53, size: 1.3 }],
      ['stool', -0.3, 4.95, 0.2, {}, { wet: true, up: 0.51 }],
      ['lantern', -0.87, 5.25, 0, { size: 0.72 }, { wet: true, up: 1.42 }],
      ['bracket', -0.85, 5, 0, {}, { wet: true, up: 1.45 }],
      ['boots', 0.42, 1.35, -0.9, {}, { wet: true, up: 0.52 }],
      ['rowboat', 2.15, 3.1, 0.12, { family: 'cloth' }, { wet: true, up: -0.2, roll: 0.05, pitch: -0.03 }],
      ['stones', 0, 0, 0, { list: [[-1.5, 0.5, 0.9], [1.6, -0.3, 0.6], [-2.2, 0.9, 0.6]] }],
      ['reeds', 0, 0, 0, { list: [[-2.4, 1.3, 1.1], [-3, 1.6, 1], [3.7, 0.9, 1.1]] }],
      ['flowers', 0, 0, 0, { list: [[-1.3, -0.4, 0.4], [-1.6, -0.1, 0.46, 'petal'],
        [1.9, -0.7, 0.4, 'petal']] }],
    ],
    trees: [['willow', -4.6, -1.6, 0.95, 0]],
    solids: [], worn: [[0, -0.6, 1.2]],
  },
  // Nobody remembers his name. The swallows do not mind.
  hand: {
    near: ['hilltop', 'quiet', 'wood', 'road'], slope: 0.2, r: 6, look: [0, 2.2, 0], once: true,
    things: [
      ['kingsHand', -0.6, -0.4, 0.3, {}],
      ['crownPiece', 2.9, 0.5, -0.45, {}, { roll: 0.22, pitch: -0.2, up: -0.12, size: 1.05 }],
      ['lantern', 0.92, 0.72, 0, { size: 0.8 }, { up: 2.34 }],
      ['candles', 0.1, 1.05, 0,
        { list: [[0, 0.1, 0, 0.2], [0.22, 0.08, 0.1, 0.12], [-0.2, 0.08, 0.06, 0.15]] }],
      ['bouquet', -0.7, 1.15, 0.5, { count: 6 }],
      ['patch', -0.5, -0.3, 0, { r: 1.9, high: 0.3, family: 'moss', tile: 12, step: 1.9 }],
      ['stones', 0, 0, 0, { list: [[-2.6, 0.2, 1.1], [1.5, -1.7, 1], [-2.1, 1.3, 0.55], [4.3, -0.3, 0.7],
        [3.9, 1.3, 0.45]] }],
      ['flowers', 0, 0, 0, { list: [[-1.9, 1.7, 0.4], [-1.5, 1.9, 0.34, 'petal'], [1.9, 1.3, 0.4, 'petal'],
        [2.2, 1.6, 0.46], [4.1, 0.7, 0.4], [1.2, 1.6, 0.36]] }],
    ],
    trees: [['hawthorn', -4.2, -2.6, 0.95, 1.4]],
    solids: [[-0.6, -0.4, 1.15, 4.6], [2.9, 0.2, 0.9, 1.2], [-2.6, 0.2, 0.6, 0.7]], worn: [[0, 1.3, 0.9]],
      bare: [[-0.7, 1.1, 0.5]],
  },
};
// What stands on a place of the open land, and what grows round it there.
export const aimed = (place, land) => lay(scenes, place, land);
export { wreath };
// What stops a walker, in the frame of the world: x, z, r, low, high. `y` is the foot of the place.
export function solidsOf({ plan, x, z, yaw = 0 }, y) {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return scenes[plan].solids.map(([a, b, r, high]) => [x + a * c + b * s, z + b * c - a * s, r, y - 0.5,
    y + high]);
}
// Where feet have worn the turf away, or with 'bare' where only the high grass keeps
// off: x, z, r in the same frame.
export function wornOf({ plan, x, z, yaw = 0 }, what = 'worn') {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  return (scenes[plan][what] ?? []).map(([a, b, r]) => [x + a * c + b * s, z + b * c - a * s, r]);
}
