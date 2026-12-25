// What grows and lies on the land, as plain numbers. A row in a cell names a plant by its number, so numbers
// are only added, never moved. `foot` is the circle that stops a walker, [radius, height], measured on the
// shape that stage/growth.js builds at size 1; `room` is how near anything smaller may stand.
export const PLANT = {
  oak: 1, hedgeOak: 2, elder: 3, birch: 4, sapling: 5, willow: 6, hawthorn: 7, russet: 8, spruce: 9,
  wolfpine: 10, bentpine: 11, elderpine: 12, larch: 13, snag: 14, youngpine: 15,
  umbrella: 16, cherry: 17, fen: 18, twin: 19, wind: 25, claw: 26,
  hazel: 20, thicket: 21, bramble: 22, hedge: 23, juniper: 24,
  tor: 30, ledge: 31, boulder: 32, pebbles: 33, fin: 34, crystal: 35, drift: 36,
  log: 40, stump: 41, toadstools: 42,
  fern: 50, foxglove: 51, honeybell: 52, sunwheel: 53, reed: 54, flag: 55, ivy: 56,
  lawn: 60, hay: 61, floor: 62, daisies: 63, poppies: 64, goldcups: 65, bluebells: 66, windstars: 67,
  heather: 68, ling: 69, moor: 70, cotton: 71, bilberry: 72, needles: 73, barley: 74, sward: 75, lilies: 76,
};
// `skirt` marks those whose boughs reach down to the ground.
export const TRUNK = {
  [PLANT.oak]: { foot: [1.25, 5], room: 2.4, crown: 5 },
  [PLANT.hedgeOak]: { foot: [1.05, 5], room: 2.2, crown: 4.6 },
  [PLANT.elder]: { foot: [2.6, 9], room: 4.6, crown: 10.5 },
  [PLANT.birch]: { foot: [0.42, 5], room: 1.3, crown: 3 },
  [PLANT.sapling]: { foot: [0.24, 4], room: 0.9, crown: 1.7 },
  [PLANT.willow]: { foot: [1.35, 5], room: 2.6, crown: 5.4 },
  [PLANT.hawthorn]: { foot: [0.62, 4], room: 1.6, crown: 3.2 },
  [PLANT.russet]: { foot: [0.95, 5], room: 2, crown: 4.3 },
  [PLANT.spruce]: { foot: [0.72, 5], room: 2.4, crown: 3.4, skirt: true },
  [PLANT.wolfpine]: { foot: [0.8, 6], room: 1.9, crown: 3.4 },
  [PLANT.bentpine]: { foot: [0.78, 5], room: 1.9, crown: 3.6 },
  [PLANT.elderpine]: { foot: [2.2, 9], room: 4, crown: 7.5 },
  [PLANT.larch]: { foot: [0.6, 5], room: 1.8, crown: 3, skirt: true },
  [PLANT.snag]: { foot: [0.8, 5], room: 1.7, crown: 1.6 },
  [PLANT.youngpine]: { foot: [0.24, 3], room: 1.2, crown: 1.8, skirt: true },
  [PLANT.umbrella]: { foot: [0.95, 5], room: 2.2, crown: 6 },
  [PLANT.cherry]: { foot: [1.05, 5], room: 2.2, crown: 5.4 },
  [PLANT.fen]: { foot: [1.5, 6], room: 2.4, crown: 3.6 },
  [PLANT.twin]: { foot: [0.6, 5], room: 1.6, crown: 3.4 },
  [PLANT.wind]: { foot: [0.5, 5], room: 1.6, crown: 3.4 },
  [PLANT.claw]: { foot: [0.8, 5], room: 1.8, crown: 3 },
};
// Stones and dead wood stop a walker as well. `spread` is how far the shape reaches at size 1.
export const STONE = {
  [PLANT.tor]: { foot: [2.1, 5], spread: 2.4, lie: 0.16 },
  [PLANT.ledge]: { foot: [1.7, 1.6], spread: 2.7, lie: 0.8 },
  [PLANT.boulder]: { foot: [1.35, 2.4], spread: 1.6, lie: 0.8 },
  [PLANT.fin]: { foot: [1.6, 6], spread: 1.7, lie: 0.16 },
  [PLANT.pebbles]: { foot: [0, 0.5], spread: 0.7, lie: 0.8 },
  [PLANT.crystal]: { foot: [0.8, 3], spread: 1.3, lie: 0.3 },
  [PLANT.drift]: { foot: [0, 0.5], spread: 1.3, lie: 1 },
  [PLANT.log]: { foot: [0, 0.7], spread: 1.9, lie: 0.8 },
  [PLANT.stump]: { foot: [0.8, 1], spread: 0.9, lie: 0.3 },
};

// Ivy climbs on these. Its row bears half a number more than its stone.
export const IVIED = [PLANT.tor, PLANT.ledge, PLANT.boulder, PLANT.fin];
