import { Treant, Wisp, Imp, FireElemental, Golem } from './elementals.js';
import { Skeleton, BoneMage, Ghoul, Wraith, LichKing } from './undead.js';

// Sculptures for the undead, elementals and other unnatural things. Same contract as beasts.js.
// Set userData.fall between 0 and 1 to play a death: the body collapses, then burns away.
export const fiends = {
  Treant,
  Wisp,
  'Cinder imp': Imp,
  'Fire elemental': FireElemental,
  'Crystal golem': Golem,
  'Frost wraith': Wraith,
  Skeleton,
  'Bone mage': BoneMage,
  Ghoul,
  'Lich king': LichKing,
};
