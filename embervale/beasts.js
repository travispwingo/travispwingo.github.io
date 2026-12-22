import { crawlers } from './crawlers.js';
import { canines } from './canines.js';
import { wildlings } from './wildlings.js';
import { steeds } from './steeds.js';
import { flyers } from './skywing.js';
import { titans } from './titans.js';
import { dragon } from './wyrm.js';

// Every creature that is drawn as a beast, by the name realm.js and bestiary.js know it by.
export const beasts = {
  ...canines,
  ...wildlings,
  ...steeds,
  ...flyers,
  ...crawlers,
  ...titans,
  Dragon: dragon,
};
