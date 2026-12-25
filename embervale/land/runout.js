// The six hand-made regions do not end at their walls. Their woods, their meadow and their stone run out into the
// made land over 250 to 400 metres, in tongues, and so does the snow of Frostcrown: full at the wall, then only
// where the ground lies high or in the shade. Whoever paints, plants or lets it snow out there asks here, so they
// all agree.
import { HEART, outside } from './stamp.js';
import { KINDS, kindOf } from './kinds.js';
import { SALT } from './salts.js';
import { clamp, max, min, noise, saltOf, smooth } from './numbers.js';

export const RUNOUT = 400; // metres outside the heart where nothing of it is left
const REGIONS = ['hearthvale', 'amberwood', 'mistfen', 'ash', 'violet', 'frost'].map(kindOf);
// How much forest runs out with each. The burnt land keeps its dead trees closer there than a land of its kind
// has them, for they hide the first green and violet crowns behind it.
export const WOODS = [0.42, 0.6, 0.5, 0.62, 0.48, 0.48];
const PINES = kindOf('wolfpine'),
  BURNT = 3,
  DUSKY = 4,
  SNOWY = 5,
  WIDE = 180,
  SOFT = 24; // metres to either side of the line between two regions
const all = new WeakMap();
// The kinds of all lands by their number, and after them those of the six regions: whose() and worn() below
// count them as lands of their own. The last one is for the trees of Frostcrown where its snow has gone.
export function kindsOf(c) {
  if (!all.has(c)) all.set(c, [...c.lands.map((l) => l.kind), ...REGIONS, PINES]);
  return all.get(c);
}

const last = { x: NaN, z: NaN, root: 0, all: 0, crowns: 0, belt: 0, snow: 0, share: new Float64Array(6), kinds: REGIONS };
// How much of each region is there: `share` by its number, `all` of them together, `crowns` for the trees, which
// stay among themselves for longer than the meadow does, `belt` for the wood that closes the view out of the burnt
// land, and `snow` for the reach of the snow of Frostcrown, each 0 to 1. `kinds` tells which kind of land every
// region is. Always the same record, so read it before you ask again.
export function runout(c, x, z) {
  if (last.x === x && last.z === z && last.root === c.root) return last;
  const d = outside(x, z),
    { share } = last;
  Object.assign(last, { x, z, root: c.root, all: 0, crowns: 0, belt: 0, snow: 0 });
  if (d >= RUNOUT) return last;
  const salt = saltOf(c.root, SALT.runout),
    // Beyond the rim the lines between the regions go on, and wander. The burnt land pushes its own aside there: seen
    // from Kilnkeep nothing violet and nothing green may stand behind it.
    off = smooth(0, 60, d),
    wander = 34 * noise(x / 83, z / 83, salt + 3) * off,
    u = clamp(x + wander, HEART.left, HEART.right),
    line = -90 + (x > 180 ? 40 * off : 0),
    south = smooth(line - SOFT, line + SOFT, clamp(z + wander, HEART.top, HEART.bottom)),
    [first, second] = [HEART.left + WIDE, HEART.left + 2 * WIDE - 60 * off * (1 - south)],
    past = [smooth(first - SOFT, first + SOFT, u), smooth(second - SOFT, second + SOFT, u)];
  for (let k = 0; k < 3; k++) {
    const here = (k ? past[k - 1] : 1) * (k < 2 ? 1 - past[k] : 1);
    share[k] = here * south;
    share[5 - k] = here * (1 - south);
  }
  const burnt = share[BURNT],
    long = 345 + 40 * burnt + 55 * noise(x / 210, z / 210, salt),
    ragged = 50 * noise(x / 61, z / 61, salt + 1) + 20 * noise(x / 19, z / 19, salt + 2),
    // Right at the wall there is nothing else, whatever the tongues say. The burnt land holds out longest.
    hold = 0.16 + 0.24 * burnt,
    way = d + ragged * smooth(20, 90, d),
    own = d <= 0 ? 1 : 1 - smooth(hold * long, long, way);
  last.all = own * (1 - smooth(RUNOUT - 50, RUNOUT, d));
  last.crowns = smooth(0.02 - 0.02 * burnt, 0.5 - 0.36 * burnt, last.all);
  last.belt = burnt * smooth(50, 130, way) * (1 - smooth(330, 390, way));
  last.snow = last.all * share[SNOWY];
  return last;
}

const blend = { count: 0, land: new Uint16Array(10), share: new Float64Array(10) };
// Which lands have a say at a place, the regions of the heart among them. `here` is what open() has answered for it
// (see tile.js); its shares come back in the same shape.
export function worn(c, x, z, here) {
  const { all: own, share } = runout(c, x, z);
  if (own <= 0) return here;
  blend.count = 0;
  const add = (land, much) => {
    if (much <= 0.002) return;
    blend.land[blend.count] = land;
    blend.share[blend.count++] = much;
  };
  let sum = 0;
  for (let k = 0; k < here.count; k++) sum += here.share[k];
  for (let k = 0; k < here.count; k++) add(here.land[k], (here.share[k] / sum) * (1 - own));
  for (let k = 0; k < 6; k++) add(c.lands.length + k, share[k] * own);
  return blend;
}
// The same for one thing that has to belong to somebody: the number of the region whose dress a plant wears, or -1
// where it wears that of the land itself. `dice` from 0 to 1 decides.
export function borrowed(c, x, z, dice) {
  const { crowns: own, snow, share } = runout(c, x, z);
  if (dice >= own) return -1;
  dice /= own;
  for (let k = 0; k < 6; k++)
    if ((dice -= share[k]) < 0) return c.lands.length + (k === SNOWY && snow < 0.5 ? 6 : k);
  return c.lands.length + 5;
}

// Nobody ploughs in ash, under violet trees or in the snow as long as these regions still have the ground.
export function barren(c, x, z) {
  const { crowns, share } = runout(c, x, z);
  return crowns * (share[BURNT] + share[DUSKY] + share[SNOWY]) > 0.3;
}

// The snow at a place where `much` of it lies anyway, 0 to 1. `y` is the height of the ground above the sea and
// `south` how much it rises to the south, metre by metre: such a slope looks north, and keeps its snow.
export function snowAt(c, x, z, y, south, much) {
  const { snow } = runout(c, x, z);
  if (snow <= 0.02 || much >= 1) return much;
  const salt = saltOf(c.root, SALT.runout),
    lies = snow + 0.2 * noise(x / 37, z / 37, salt + 4) + 0.1 * noise(x / 11, z / 11, salt + 5)
      + 0.55 * clamp(south, -0.4, 0.4) + clamp((y - 9) * 0.011, -0.12, 0.2);
  return max(much, min(1, max(smooth(0.36, 0.62, lies), smooth(0.84, 0.97, snow))) * smooth(0.02, 0.12, snow));
}
export const keyAt = (c, number) => KINDS[kindsOf(c)[number]].key;
