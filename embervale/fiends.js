import { Rootwalker, Wisp } from './elementals.js';
import { Imp, FireElemental } from './embers.js';
import { golems } from './golems.js';
import { dread } from './dread.js';
import { Skeleton, BoneMage } from './undead.js';
import { Ghoul } from './ghoul.js';
import { Wraith } from './wraith.js';
import { BarrowKing } from './lich.js';

// Sculptures for the undead, elementals and other unnatural things. Same contract as beasts.js.
// Set userData.fall between 0 and 1 to play a death: the body collapses, then burns away.
export const fiends = {
  Rootwalker,
  Wisp,
  'Cinder imp': Imp,
  'Fire elemental': FireElemental,
  ...golems,
  'Frost wraith': Wraith,
  Skeleton,
  'Bone mage': BoneMage,
  Ghoul,
  'Barrow king': BarrowKing,
  ...dread,
};
