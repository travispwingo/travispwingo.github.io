// One shape, many plants: the same oak stands green in the vale, red in the amber woods and violet in the
// Reach. A coat has a number like any plant. `of` is the shape under it, `leaf` how far its painted leaf lies
// from that of the shape on the sheet of leaves, in cells to the right and down, `tint` the light its leaves
// are multiplied with, and `bark` what its wood looks like. Numbers are only added, never moved.
import { PLANT as P, STONE, TRUNK } from './plants.js';

// How wood and stone are dyed: as they are, burnt, silver, green with moss, red, under snow, bleached by the
// wind; then stone with the slime of the fen on it, with golden lichen, with ash. A bush (0) has none. The last
// two are the silver wood and the stone of the Violet Reach, whose moss is violet as well.
export const BARK = [[1, 1, 1], [1, 1, 1], [0.3, 0.25, 0.27], [1.45, 1.42, 1.75], [0.72, 0.98, 0.62],
  [1.25, 0.86, 0.72], [0.86, 0.92, 1.1], [1.5, 1.34, 1.16],
  [1, 1, 1], [1, 1, 1], [1, 1, 1], [1.45, 1.42, 1.75], [1, 1, 1]];
// What lies on it: 0 moss, 0.5 violet moss, 1 snow, 2 ash and embers, 3 slime, 4 lichen; 5 says that there is no wood.
export const LIES = [5, 0, 2, 0, 0, 0, 1, 0, 3, 4, 2, 0.5, 0.5];
const none = 0,
  plain = 1,
  burnt = 2,
  silver = 3,
  mossy = 4,
  red = 5,
  snowy = 6,
  bleached = 7,
  dusky = 11;
const same = [0, 0],
  rust = [1, 0],
  maple = [2, 0],
  gold = [3, 0],
  violet = [3, 1];
// The mean light of each painted leaf on the first sheet, by its cell, as it tells in a crown far away.
export const LEAF = { '0,0': [0.074, 0.131, 0.044], '1,0': [0.17, 0.1, 0.041], '2,0': [0.211, 0.059, 0.034],
  '3,0': [0.212, 0.147, 0.052], '0,1': [0.061, 0.175, 0.074], '1,1': [0.26, 0.37, 0.7],
  '3,1': [0.107, 0.115, 0.29] };
const row = (of, leaf, tint, bark = plain) => ({ of, leaf, tint, bark });

export const COAT = {
  // Amber woods.
  100: row(P.birch, gold, [1.3, 1.1, 0.72], silver),
  101: row(P.oak, rust, [1.3, 1.02, 0.72]),
  102: row(P.oak, maple, [1.1, 1.05, 0.9]),
  103: row(P.twin, maple, [1.15, 1.16, 0.9], silver),
  104: row(P.twin, gold, [1.4, 1.14, 0.7], silver),
  105: row(P.elder, rust, [1.36, 1.06, 0.7]),
  106: row(P.elder, maple, [1.12, 1.02, 0.86]),
  // Blossom.
  107: row(P.cherry, violet, [3.3, 1.32, 1.3], red),
  108: row(P.cherry, violet, [3.3, 2.75, 1.75], red),
  109: row(P.willow, violet, [2.5, 1.1, 1.32], red),
  // Fen and old wood.
  110: row(P.willow, same, [0.66, 0.98, 0.92], mossy),
  111: row(P.oak, same, [0.62, 0.84, 0.74], mossy),
  112: row(P.elder, same, [0.66, 0.88, 0.74], mossy),
  130: row(P.twin, same, [0.62, 0.86, 0.66], mossy),
  // Dry lands.
  113: row(P.umbrella, same, [1.75, 1.22, 0.62], red),
  129: row(P.bentpine, same, [1.25, 1.06, 0.62], red),
  // The Violet Reach.
  114: row(P.oak, violet, [1.08, 0.84, 1.75], dusky),
  115: row(P.willow, violet, [1.05, 0.95, 1.7], dusky),
  116: row(P.twin, violet, [1.75, 2.4, 2.9], dusky),
  117: row(P.cherry, violet, [2.1, 0.86, 1.9], dusky),
  118: row(P.elder, violet, [1.05, 0.86, 1.8], dusky),
  // Snow.
  119: row(P.spruce, rust, [0.74, 1.02, 1.75], snowy),
  120: row(P.youngpine, rust, [0.74, 1.02, 1.75], snowy),
  121: row(P.wolfpine, same, [3.2, 2.1, 7], snowy),
  122: row(P.claw, same, [11, 14, 18], snowy),
  123: row(P.spruce, same, [0.66, 0.78, 1.7]),
  // Ash.
  124: row(P.wolfpine, same, [0.72, 0.3, 0.3], burnt),
  125: row(P.claw, same, [0.75, 0.55, 0.6], burnt),
  126: row(P.snag, same, [0.6, 0.5, 0.5], burnt),
  127: row(P.umbrella, maple, [1.25, 0.78, 0.62], burnt),
  // The coast.
  128: row(P.bentpine, same, [0.8, 1.04, 0.98], bleached),
  131: row(P.wind, same, [0.84, 1, 0.92], bleached),
  // Bushes.
  140: row(P.hazel, same, [1.9, 0.92, 0.42], none),
  141: row(P.thicket, same, [2.1, 0.66, 0.36], none),
  142: row(P.thicket, same, [0.8, 0.44, 7], none),
  143: row(P.hazel, same, [1.7, 0.92, 1.5], none),
  144: row(P.juniper, same, [2.1, 2.2, 5.2], none),
  145: row(P.bramble, same, [0.72, 0.42, 0.44], none),
  146: row(P.hazel, same, [1.6, 1.16, 0.44], none),
  147: row(P.thicket, same, [0.34, 0.56, 3.4], none),
  148: row(P.thicket, same, [0.42, 0.7, 2.1], none),
};
// The bush under snow.
export const FROSTED = 144;
// Stones and dead wood wear what grows in their land: `STONY[land's growth][stone]` is the coat of a stone.
export const STONY = { snow: {}, slime: {}, lichen: {}, ash: {}, dusk: {} };
const lying = [P.tor, P.ledge, P.boulder, P.pebbles, P.fin, P.log, P.stump];
for (const [k, [name, bark]] of [['snow', snowy], ['slime', 8], ['lichen', 9], ['ash', 10], ['dusk', 12]].entries())
  for (const [i, of] of lying.entries()) {
    COAT[150 + k * 10 + i] = row(of, same, [1, 1, 1], bark);
    STONY[name][of] = 150 + k * 10 + i;
  }
// Whatever stands in the way of a walker does so under every coat.
for (const [number, { of }] of Object.entries(COAT)) {
  if (TRUNK[of]) TRUNK[number] = TRUNK[of];
  if (STONE[of]) STONE[number] = STONE[of];
}
