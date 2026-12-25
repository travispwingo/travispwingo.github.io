import { crawlers } from './crawlers.js';
import { ashstings } from './ashstings.js';
import { canines } from './canines.js';
import { dire } from './dire.js';
import { wildlings } from './wildlings.js';
import { steeds } from './steeds.js';
import { flyers } from './skywing.js';
import { fowl } from './fowl.js';
import { critters } from './critters.js';
import { hares } from './beasts/hares.js';
import { deer } from './beasts/deer.js';
import { sheep } from './beasts/sheep.js';
import { birds } from './beasts/birds.js';
import { frogs } from './frogs.js';
import { boars } from './boars.js';
import { snapjaws } from './snapjaws.js';
import { swarm } from './swarm.js';
import { brutes } from './brutes.js';
import { hulks } from './hulks.js';
import { shades } from './shades.js';
import { dragon } from './wyrm.js';

// Every creature that is drawn as a beast, by the name realm.js and bestiary.js know it by.
export const beasts = {
  ...canines,
  ...dire,
  ...wildlings,
  ...steeds,
  ...flyers,
  ...fowl,
  ...critters,
  ...hares,
  ...deer,
  ...sheep,
  ...birds,
  ...frogs,
  ...boars,
  ...snapjaws,
  ...swarm,
  ...crawlers,
  ...ashstings,
  ...brutes,
  ...hulks,
  ...shades,
  Dragon: dragon,
};
