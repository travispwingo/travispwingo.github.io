// All that can be told: the main story, lines of four to six steps, each with a turn and an answer that changes how it ends, and
// errands of one or two. New ones may be put in anywhere: a save knows a tale by its id (heard.js).
import { errands as peaceful } from '../tables/errands.js';
import { homelands } from '../tables/homelands.js';
import { hunts } from '../tables/hunts.js';
import { occasions } from '../tables/occasions.js';
import { ordeals } from '../tables/ordeals.js';
import { fires } from './fires.js';
import { byways } from './lines/byways.js';
import { hearth } from './lines/hearth.js';
import { neighbours } from './lines/neighbours.js';
import { roads } from './lines/roads.js';

export { fires };
export const lines = [...hearth, ...roads, ...neighbours, ...byways];
export const errands = [...peaceful, ...occasions, ...homelands, ...hunts, ...ordeals];
