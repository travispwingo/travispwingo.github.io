// How each kind of land is dressed: what grows there, how thick, and in which light. Lengths are metres, shares
// run from 0 to 1. Everything that tells two lands apart stands here and nowhere else.
import { PLANT } from './plants.js';
import { SOILS } from './soils.js';

const P = PLANT;
// The lights of a land follow from its paints: meadow, hollow and dry turf as they stand in soils.js, the floor
// of its woods a shade darker, and stone as light as the painted rock wants it. The rest is said by the land.
function lights(key, more = {}) {
  const { tones, rock } = SOILS[key],
    open = (n, k = 1) => [n >> 16, (n >> 8) & 255, n & 255].map((v) => ((v * v) / 65025) * k),
    [field, hollow, dry] = tones.map((n) => open(n)),
    stone = open(rock),
    bright = 3.85 / (stone[0] + stone[1] + stone[2]);
  return { field, hollow, dry, wood: hollow.map((v) => v * 0.72), heath: [0.33, 0.2, 0.27],
    crop: [0.92, 0.68, 0.14], rock: stone.map((v) => v * bright), crystal: [0.3, 0.5, 0.9], ...more };
}
export const DRESS = {
  // Rolling green hills: round copses with an old oak in each, brooks under willows, flowers in drifts,
  // barley and hedges round the villages, and a purple moor where the ground climbs out of the shelter of the
  // valleys.
  vale: {
    wood: { glade: 0.44, gap: 6.1, moor: 0.12 },
    old: { square: 38, share: 0.8, kind: P.elder, size: [0.8, 1.12] },
    // [kind, share, age it likes best, size from, to]. The kinds of one stand keep to themselves. A sixth
    // number sends a kind into groves: above 0 to one sort of place, below 0 to the opposite.
    trees: [
      [P.oak, 4, 0.62, 0.82, 1.24], [P.russet, 1, 0.45, 0.8, 1.15], [P.hedgeOak, 2, 0.7, 0.85, 1.2],
      [P.birch, 0.9, 0.15, 0.8, 1.15], [P.twin, 1, 0.2, 0.85, 1.2], [P.spruce, 1.8, 0.85, 0.7, 1.15],
    ],
    edge: [[P.hedgeOak, 3, 0.5, 0.78], [P.twin, 1.4, 0.65, 0.95], [P.birch, 0.8, 0.65, 0.95],
      [P.sapling, 0.8, 0.8, 1.3], [P.hawthorn, 1.8, 0.8, 1.1], [P.oak, 1.6, 0.5, 0.72]],
    snow: [119, 119, 120],
    lone: { kind: P.elder, size: [0.72, 0.95], share: 0.85 },
    copse: { square: 80, share: 0.55, moor: 0.6, leads: [P.oak, P.hedgeOak, P.twin, P.hawthorn, P.spruce],
      many: [3, 6] },
    water: { tree: P.willow, share: 0.62, gap: 13 },
    shrubs: [[P.hazel, 4], [P.thicket, 3], [P.bramble, 3]],
    rocks: { square: 25, share: 0.05, steep: 0.8, bank: 0.42, leads: [P.ledge, P.boulder, P.boulder, P.tor],
      size: [0.45, 1] },
    tors: { square: 74, share: 0.75, wild: 0, leads: [P.tor, P.tor, P.fin] },
    dead: { square: 31, share: 0.55, kinds: [P.log, P.log, P.stump] },
    // Heather begins above this height and above this share of its land, and is thick `climb` metres higher.
    heath: { from: 24, climb: 17, above: 0.68, plants: [P.heather, P.heather, P.ling], grass: P.moor },
    meadow: { grass: P.lawn, tall: P.hay, floor: P.floor,
      drifts: [P.daisies, P.poppies, P.goldcups, P.bluebells], wood: [P.bluebells, P.windstars],
      drift: 0.22 },
    fern: 0.72,
    herbs: { flag: 0.6, reed: 0.75, foxglove: 0.5, honeybell: 0.34, sunwheel: 0.4 },
    tint: {
      field: [0.392, 0.578, 0.098], hollow: [0.205, 0.325, 0.095], dry: [0.604, 0.527, 0.117],
        wood: [0.165, 0.28, 0.075],
      heath: [0.33, 0.2, 0.27], crop: [0.92, 0.68, 0.14], rock: [1.62, 1.31, 0.92],
    },
  },
  // A mountain land of dark spires: tall pines that stand close and straight, pale boulders and blades of
  // granite, golden larches like single flames, blue juniper, and red bilberry where the light falls in.
  pinewood: {
    wood: { glade: 0.31, gap: 5.6, moor: 0.7 },
    old: { square: 46, share: 0.7, kind: P.elderpine, size: [0.8, 1.15] },
    trees: [
      [P.wolfpine, 6, 0.6, 0.72, 1.25], [P.bentpine, 2, 0.75, 0.75, 1.15], [P.spruce, 2, 0.4, 0.75, 1.3],
      [P.larch, 7, 0.2, 0.8, 1.2, 0.12], [P.snag, 2.6, 0.9, 0.7, 1.2, -0.28],
    ],
    edge: [[P.youngpine, 5, 0.7, 1.4], [P.larch, 6, 0.6, 0.9, 0.12], [P.twin, 0.9, 0.6, 0.9]],
    snow: [119, 121, 120],
    lone: { kind: P.bentpine, size: [1, 1.35], share: 0.8 },
    copse: { square: 80, share: 0.42, moor: 0.8, leads: [P.wolfpine, P.wolfpine, P.larch, P.bentpine],
      many: [3, 6] },
    water: { tree: P.twin, share: 0.4, gap: 10 },
    shrubs: [[P.juniper, 5], [P.bilberry, 2]],
    rocks: { square: 21, share: 0.24, steep: 0.85, bank: 0.7, leads: [P.boulder, P.ledge, P.boulder],
      size: [0.6, 1.45] },
    tors: { square: 58, share: 0.8, wild: 0.3, leads: [P.fin, P.tor, P.fin] },
    dead: { square: 27, share: 0.6, kinds: [P.log, P.stump, P.log] },
    heath: { from: 90, climb: 40, above: 0.8, plants: [P.bilberry, P.ling, P.bilberry], grass: P.moor },
    meadow: { grass: P.sward, tall: P.moor, floor: P.needles,
      drifts: [P.cotton, P.bilberry, P.windstars, P.bilberry], wood: [P.bilberry, P.windstars], drift: 0.24 },
    fern: 0.55,
    herbs: { flag: 0, reed: 0.3, foxglove: 0.3, honeybell: 0.12, sunwheel: 0 },
    tint: {
      field: [0.262, 0.352, 0.158], hollow: [0.12, 0.236, 0.138], dry: [0.5, 0.44, 0.196],
        wood: [0.16, 0.122, 0.062],
      heath: [0.36, 0.17, 0.11], crop: [0.86, 0.66, 0.2], rock: [1.24, 1.28, 1.4],
    },
  },
};
// Green hills whose moor comes down into the valleys.
DRESS.highmoor = {
  ...DRESS.vale,
  growth: 'lichen',
  heath: { ...DRESS.vale.heath, from: 8, above: 0.3 },
  // Up there stands a thorn on its hill, bent by the wind, or two or three rowans like a fire in the heather.
  copse: { square: 76, share: 0.6, moor: 0.15, leads: [P.russet, P.twin, P.russet, P.hawthorn],
    many: [2, 5] },
  meadow: { ...DRESS.vale.meadow, drift: 0.18 },
  rocks: { ...DRESS.vale.rocks, leads: [P.ledge, P.boulder, P.boulder] },
  lone: { kind: P.hawthorn, size: [0.85, 1.25], share: 0.9, moor: 2 },
};
// A wood that was old before anybody came: few mighty trees with moss up to their boughs, ferns to the hip.
DRESS.oldwood = {
  ...DRESS.vale,
  wood: { glade: 0.4, gap: 6.6, moor: 0.12 },
  old: { square: 34, share: 1.1, kind: 112, size: [1, 1.4] },
  trees: [[111, 5, 0.6, 0.95, 1.4], [P.oak, 2, 0.4, 0.9, 1.3], [130, 1.6, 0.15, 0.85, 1.25],
    [P.spruce, 1.6, 0.85, 0.9, 1.35], [P.snag, 0.9, 0.95, 0.8, 1.2]],
  edge: [[111, 3, 0.55, 0.8], [130, 2, 0.7, 1], [P.hawthorn, 1.4, 0.8, 1.2], [P.hedgeOak, 2, 0.6, 0.85]],
  lone: { kind: 112, size: [0.85, 1.15], share: 1 },
  copse: { square: 80, share: 0.6, moor: 0.8, leads: [111, 111, 130, P.spruce], many: [3, 6] },
  water: { tree: 110, share: 0.7, gap: 12 },
  shrubs: [[148, 3], [P.thicket, 2], [P.bramble, 3]],
  dead: { square: 23, share: 0.85, kinds: [P.log, P.stump, P.log] },
  meadow: { ...DRESS.vale.meadow, drifts: [P.bluebells, P.windstars, P.daisies, P.bluebells], drift: 0.24 },
  fern: 0.95,
  herbs: { flag: 0.6, reed: 0.75, foxglove: 0.85, honeybell: 0.7, sunwheel: 0 },
  tint: lights('oldwood'),
};
// October for ever: every crown a fire of its own, dark firs between them, gold on the ground.
DRESS.amber = {
  ...DRESS.vale,
  growth: 'lichen',
  wood: { glade: 0.42, gap: 6, moor: 0.3 },
  old: { square: 40, share: 0.85, kind: [105, 106], size: [0.8, 1.15] },
  trees: [[101, 3.4, 0.6, 0.82, 1.25], [102, 3, 0.45, 0.8, 1.2], [P.russet, 1.4, 0.4, 0.8, 1.15],
    [104, 1.6, 0.15, 0.85, 1.25], [P.spruce, 1.8, 0.9, 0.8, 1.25]],
  edge: [[P.russet, 2, 0.55, 0.8], [103, 1.8, 0.7, 1], [104, 1.4, 0.7, 1], [101, 2, 0.5, 0.75],
    [P.hawthorn, 0.8, 0.8, 1.1]],
  lone: { kind: [106, 105], size: [0.72, 0.98], share: 0.9 },
  copse: { square: 84, share: 0.55, moor: 0.6, leads: [102, 101, 104, P.russet, P.spruce], many: [3, 6] },
  water: { tree: 104, share: 0.6, gap: 11 },
  shrubs: [[140, 4], [146, 2], [141, 2]],
  heath: { from: 34, climb: 20, above: 0.72, plants: [P.bilberry, P.ling, P.bilberry], grass: P.moor },
  meadow: { ...DRESS.vale.meadow, floor: P.needles, drifts: [P.goldcups, P.bilberry, P.daisies, P.poppies],
    wood: [P.bilberry, P.windstars], drift: 0.22 },
  tint: lights('amberwood', { heath: [0.42, 0.2, 0.1], wood: [0.36, 0.2, 0.07] }),
};
// Terraces under cherry trees that never stop flowering.
DRESS.orchard = {
  ...DRESS.vale,
  wood: { glade: 0.46, gap: 6.8, moor: 0.3 },
  old: { square: 44, share: 0.8, kind: [107, P.elder], size: [1.05, 1.3] },
  trees: [[107, 5, 0.5, 0.75, 1.2], [108, 2.6, 0.3, 0.7, 1.1], [P.oak, 1.2, 0.8, 0.8, 1.15],
    [P.spruce, 0.8, 0.9, 0.7, 1.1], [P.twin, 0.8, 0.1, 0.8, 1.1]],
  edge: [[107, 2, 0.5, 0.75], [108, 2.4, 0.5, 0.75], [P.hawthorn, 1.4, 0.8, 1.1], [P.hedgeOak, 1, 0.55, 0.8]],
  lone: { kind: 107, size: [1.15, 1.5], share: 0.95 },
  copse: { square: 76, share: 0.6, moor: 0.6, leads: [107, 108, 107, P.oak], many: [2, 5] },
  water: { tree: 109, share: 0.6, gap: 13 },
  shrubs: [[143, 3], [P.hazel, 2], [P.thicket, 1]],
  meadow: { ...DRESS.vale.meadow, drifts: [P.daisies, P.windstars, P.poppies, P.bluebells], drift: 0.22 },
  tint: lights('blossom'),
};
// Black water, trees on stilts with beards of moss, reeds higher than a rider.
DRESS.fen = {
  ...DRESS.vale,
  growth: 'slime',
  wood: { glade: 0.4, gap: 6.6, moor: 0.6 },
  old: { square: 42, share: 0.85, kind: P.fen, size: [1.25, 1.6] },
  trees: [[P.fen, 5, 0.6, 0.75, 1.25], [110, 2.4, 0.45, 0.8, 1.2], [130, 2.4, 0.2, 0.85, 1.25],
    [P.snag, 1, 0.95, 0.7, 1.1]],
  edge: [[130, 3, 0.6, 0.95], [P.fen, 2, 0.5, 0.75], [P.hawthorn, 1, 0.8, 1.1], [110, 1.4, 0.55, 0.8]],
  lone: { kind: [110, P.fen], size: [1, 1.3], share: 0.9 },
  copse: { square: 70, share: 0.6, moor: 0.6, leads: [P.fen, 130, 110], many: [3, 6] },
  water: { tree: P.fen, share: 0.85, gap: 9 },
  shrubs: [[148, 2], [P.bramble, 2], [P.hazel, 2]],
  dead: { square: 24, share: 0.8, kinds: [P.log, P.stump, P.log] },
  heath: { from: 46, climb: 20, above: 0.85, plants: [P.ling, P.heather, P.ling], grass: P.moor },
  meadow: { ...DRESS.vale.meadow, tall: P.moor, drifts: [P.goldcups, P.windstars, P.cotton, P.bluebells],
    wood: [P.windstars, P.bluebells], drift: 0.17 },
  fern: 0.9,
  herbs: { flag: 0.9, reed: 1, foxglove: 0.3, honeybell: 0.7, sunwheel: 0 },
  tint: lights('mistfen'),
};
// The coast: everything that grows leans away from the sea.
DRESS.coast = {
  ...DRESS.vale,
  growth: 'lichen',
  wood: { glade: 0.46, gap: 6.4, moor: 0.5 },
  old: { square: 46, share: 0.7, kind: 128, size: [1.25, 1.6] },
  trees: [[128, 4.4, 0.6, 0.8, 1.25], [131, 2.4, 0.2, 0.8, 1.2], [P.hawthorn, 1.6, 0.4, 0.9, 1.3],
    [P.spruce, 1, 0.9, 0.7, 1.1]],
  edge: [[P.hawthorn, 3, 0.8, 1.2], [131, 2, 0.6, 0.95], [128, 2, 0.55, 0.8]],
  lone: { kind: [P.hawthorn, 128], size: [1.1, 1.45], share: 0.95 },
  copse: { square: 60, share: 0.72, moor: 0.2, leads: [128, 131, P.hawthorn], many: [2, 6] },
  water: { tree: 131, share: 0.4, gap: 12 },
  shrubs: [[P.juniper, 3], [P.hazel, 2], [P.bramble, 1]],
  rocks: { square: 23, share: 0.12, steep: 0.85, bank: 0.7, leads: [P.ledge, P.boulder, P.boulder, P.fin],
    size: [0.55, 1.3] },
  heath: { from: 14, climb: 18, above: 0.5, plants: [P.ling, P.heather, P.ling], grass: P.moor },
  meadow: { ...DRESS.vale.meadow, tall: P.moor, drifts: [P.daisies, P.ling, P.goldcups, P.cotton],
      drift: 0.18 },
  tint: lights('gullmark', { heath: [0.52, 0.3, 0.36] }),
};
// Golden grass to the horizon, and trees that hold their shade over it like a hand.
DRESS.savanna = {
  ...DRESS.vale,
  growth: 'lichen',
  wood: { glade: 0.5, gap: 8.2, moor: 0.6 },
  old: { square: 56, share: 0.7, kind: 113, size: [1.25, 1.6] },
  trees: [[113, 5, 0.5, 0.8, 1.2], [P.umbrella, 3, 0.7, 0.8, 1.15], [129, 1.2, 0.2, 0.8, 1.1]],
  edge: [[113, 2, 0.5, 0.8], [P.umbrella, 2, 0.5, 0.8], [P.hawthorn, 0.6, 0.8, 1]],
  lone: { kind: 113, size: [1.15, 1.6], share: 1 },
  copse: { square: 54, share: 0.85, moor: 0.6, leads: [113, P.umbrella, 113], many: [2, 7] },
  water: { tree: P.willow, share: 0.7, gap: 11 },
  shrubs: [[146, 4], [P.juniper, 1], [140, 1]],
  rocks: { square: 24, share: 0.1, steep: 1.1, bank: 0.4, leads: [P.ledge, P.boulder, P.tor, P.ledge], size: [0.5,
      1.5] },
  heath: { from: 60, climb: 30, above: 0.42, plants: [P.ling, P.heather, P.ling], grass: P.moor },
  meadow: { grass: P.hay, tall: P.moor, floor: P.hay,
    drifts: [P.poppies, P.goldcups, P.poppies, P.daisies], wood: [P.goldcups, P.daisies], drift: 0.2 },
  fern: 0,
  herbs: { flag: 0.4, reed: 0.9, foxglove: 0, honeybell: 0, sunwheel: 0.8 },
  tint: lights('tawnyreach', { heath: [0.5, 0.26, 0.2] }),
};
// Red steps, thin pines on their edges, thorns below.
DRESS.mesa = {
  ...DRESS.savanna,
  growth: 'lichen',
  wood: { glade: 0.48, gap: 7.4, moor: 0.6 },
  old: { square: 52, share: 0.6, kind: 129, size: [1.25, 1.6] },
  trees: [[129, 5, 0.5, 0.75, 1.25], [P.claw, 1.6, 0.8, 0.8, 1.2], [P.umbrella, 1.4, 0.2, 0.55, 0.8]],
  edge: [[129, 3, 0.55, 0.85], [P.claw, 1, 0.6, 0.9], [P.umbrella, 1, 0.45, 0.65]],
  lone: { kind: [129, P.claw], size: [1.05, 1.45], share: 1 },
  copse: { square: 54, share: 0.85, moor: 0.6, leads: [129, 129, P.claw, P.umbrella], many: [2, 6] },
  water: { tree: 129, share: 0.5, gap: 10 },
  shrubs: [[P.juniper, 3], [146, 3], [145, 1]],
  rocks: { square: 20, share: 0.26, steep: 0.9, bank: 0.6, leads: [P.ledge, P.boulder, P.fin, P.ledge],
    size: [0.6, 1.5] },
  tors: { square: 60, share: 0.85, wild: 0.35, leads: [P.fin, P.tor, P.fin] },
  meadow: { ...DRESS.savanna.meadow, grass: P.moor, tall: P.hay, floor: P.moor, drift: 0.2 },
  tint: lights('painted', { heath: [0.52, 0.24, 0.16] }),
};
// The Ash March: what stood here burnt, and what came after has leaves like coals.
DRESS.burnt = {
  ...DRESS.savanna,
  growth: 'ash',
  wood: { glade: 0.42, gap: 6.6, moor: 0.6 },
  old: { square: 48, share: 0.75, kind: 127, size: [1.2, 1.6] },
  trees: [[125, 4, 0.6, 0.8, 1.4], [124, 3, 0.3, 0.7, 1.15], [126, 2.4, 0.8, 0.8, 1.3], [127, 2, 0.1, 0.7,
      1.1]],
  edge: [[125, 3, 0.6, 1], [126, 2, 0.6, 1], [127, 1.4, 0.5, 0.8]],
  lone: { kind: [127, 125], size: [1.1, 1.5], share: 1 },
  copse: { square: 50, share: 0.85, moor: 0.6, leads: [125, 127, 124, 126], many: [2, 6] },
  water: { tree: 126, share: 0.4, gap: 10 },
  shrubs: [[145, 5], [141, 1]],
  rocks: { square: 20, share: 0.3, steep: 0.9, bank: 0.6, leads: [P.fin, P.boulder, P.crystal, P.ledge],
    size: [0.6, 1.5] },
  tors: { square: 56, share: 0.9, wild: 0.4, leads: [P.fin, P.fin, P.crystal, P.tor] },
  dead: { square: 24, share: 0.9, kinds: [P.log, P.stump, P.log] },
  meadow: { grass: P.lawn, tall: P.hay, floor: P.needles, drifts: [P.goldcups, P.ling, P.windstars, P.goldcups],
    wood: [P.poppies, P.ling], drift: 0.26 },
  herbs: { flag: 0, reed: 0.4, foxglove: 0, honeybell: 0, sunwheel: 0 },
  tint: lights('ash', { field: [0.62, 0.2, 0.08], dry: [0.86, 0.4, 0.1], heath: [0.5, 0.15, 0.1],
    crystal: [1.2, 0.26, 0.07] }),
};
// High meadows between towers of rock: blue firs, larches like flames, white birches in the wind.
DRESS.alp = {
  ...DRESS.pinewood,
  wood: { glade: 0.4, gap: 6, moor: 0.7 },
  trees: [[123, 5, 0.6, 0.75, 1.3], [P.larch, 3, 0.2, 0.8, 1.2, 0.08], [P.wind, 2, 0.15, 0.8, 1.2],
    [P.bentpine, 2, 0.8, 0.8, 1.2]],
  edge: [[P.wind, 2, 0.6, 0.95], [P.youngpine, 3, 0.7, 1.4], [P.larch, 2, 0.6, 0.9], [P.twin, 1.4, 0.6,
      0.95]],
  snow: [119, 119, 120, 121],
  copse: { square: 62, share: 0.75, moor: 0.8, leads: [123, P.larch, P.wind, 123], many: [3, 6] },
  water: { tree: P.wind, share: 0.45, gap: 10 },
  rocks: { ...DRESS.pinewood.rocks, leads: [P.boulder, P.ledge, P.fin] },
  heath: { from: 100, climb: 40, above: 0.8, plants: [P.ling, P.heather, P.bilberry], grass: P.moor },
  meadow: { grass: P.lawn, tall: P.hay, floor: P.needles,
    drifts: [P.windstars, P.bluebells, P.goldcups, P.daisies], wood: [P.windstars, P.bilberry], drift: 0.2 },
  tint: lights('cloudsteps', { heath: [0.36, 0.2, 0.3], wood: [0.19, 0.2, 0.1] }),
};
// Snow lies here all year, so whatever grows was made for it. `cold` keeps woods and copses thick in the snow.
DRESS.winter = {
  ...DRESS.pinewood,
  cold: true,
  wood: { glade: 0.4, gap: 6.2, moor: 0.9 },
  old: { square: 48, share: 0.7, kind: 119, size: [1.45, 1.8] },
  trees: [[119, 6, 0.5, 0.75, 1.35], [121, 2.4, 0.7, 0.75, 1.15], [122, 1.2, 0.9, 0.8, 1.2],
    [120, 1.4, 0.1, 0.9, 1.6]],
  edge: [[120, 4, 0.8, 1.6], [119, 2.4, 0.5, 0.8], [122, 1, 0.6, 1]],
  snow: [119, 119, 120, 121],
  lone: { kind: [122, 119], size: [1.1, 1.5], share: 1 },
  copse: { square: 58, share: 0.85, moor: 0.9, leads: [119, 119, 121, 122], many: [3, 7] },
  water: { tree: 122, share: 0.4, gap: 11 },
  shrubs: [[144, 4]],
  rocks: { square: 21, share: 0.26, steep: 0.9, bank: 0.8, leads: [P.boulder, P.ledge, P.crystal, P.boulder],
    size: [0.6, 1.5] },
  tors: { square: 54, share: 0.9, wild: 0.4, leads: [P.fin, P.tor, P.crystal, P.fin] },
  tint: lights('frost', { rock: [1.1, 1.22, 1.44], crystal: [0.26, 0.56, 0.92] }),
};
// The Reach: meadows deep as the sea, and all that is violet hangs above them or shines out of the ground.
DRESS.reach = {
  ...DRESS.vale,
  growth: 'dusk',
  wood: { glade: 0.44, gap: 6.6, moor: 0.4 },
  old: { square: 42, share: 0.85, kind: 118, size: [0.82, 1.2] },
  trees: [[114, 4.4, 0.6, 0.82, 1.25], [117, 2.2, 0.4, 0.8, 1.2], [116, 2.6, 0.15, 0.85, 1.25],
    [123, 1.6, 0.9, 0.8, 1.25]],
  edge: [[116, 2.4, 0.65, 1], [117, 2, 0.5, 0.8], [114, 2, 0.5, 0.78]],
  lone: { kind: [118, 117], size: [0.8, 1.1], share: 1 },
  copse: { square: 70, share: 0.7, moor: 0.6, leads: [114, 116, 117], many: [3, 5] },
  water: { tree: 115, share: 0.7, gap: 12 },
  shrubs: [[142, 4], [147, 3]],
  rocks: { square: 21, share: 0.28, steep: 0.85, bank: 0.55, leads: [P.crystal, P.crystal, P.ledge,
      P.crystal],
    size: [0.6, 1.3] },
  tors: { square: 62, share: 0.9, wild: 0.3, leads: [P.crystal, P.fin, P.crystal, P.tor] },
  heath: { from: 40, climb: 20, above: 0.72, plants: [P.heather, P.heather, P.ling], grass: P.moor },
  meadow: { ...DRESS.vale.meadow, floor: P.lawn, drifts: [P.bluebells, P.ling, P.windstars, P.heather],
    wood: [P.windstars, P.ling], drift: 0.26 },
  fern: 0.8,
  herbs: { flag: 0.4, reed: 0.7, foxglove: 0.9, honeybell: 0.4, sunwheel: 0 },
  tint: lights('violet', { crystal: [0.4, 0.24, 1.05], wood: [0.2, 0.23, 0.44] }),
};
// Which dress a kind of land wears. No two wear the same.
export const DRESS_OF = { hearthvale: 'vale', oldwood: 'oldwood', amberwood: 'amber', blossom: 'orchard',
  larkmoor: 'highmoor', mistfen: 'fen', gullmark: 'coast', tawnyreach: 'savanna', painted: 'mesa',
  ash: 'burnt', wolfpine: 'pinewood', cloudsteps: 'alp', frost: 'winter', violet: 'reach' };
