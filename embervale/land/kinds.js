// The kinds of land and how the hand that makes land finds them. The table itself stands with the other
// tables.
import { KINDS } from '../tables/kinds.js';

export { KINDS };
export const kindOf = (key) => KINDS.findIndex((k) => k.key === key);
// The four first lands are chosen by hand: a mild one in the west, pines, the violet dusk, and a fen in the
// east.
export const FIRST_KINDS = ['hearthvale', 'wolfpine', 'violet', 'mistfen'].map(kindOf);
// What else goes with the region beside them. The number of the world chooses, but the first story knows the land
// in the west.
export const BESIDE = [[], ['frost', 'cloudsteps', 'larkmoor'], ['blossom', 'cloudsteps'], ['oldwood', 'larkmoor']]
  .map((keys) => keys.map(kindOf));
