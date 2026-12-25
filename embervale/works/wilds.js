// All that is made for the wild lands, in one hand: the page gives it to stage/flora.js, which only shows it.
import { growth } from './growth.js';
import { groves } from './groves.js';
import { herbCover, herbLeaf, herbalSheet, leafTexture, paintHerbal, treeCover, treeLeaf,
  treeSheet } from './herbal.js';
import { sward } from './sward.js';

export const wilds = {
  growth: { ...growth, ...groves },
  sward,
  leafTexture,
  // Must have run before the materials are asked for, or they wait for it in one long step.
  prepare: paintHerbal,
  sheets: () => [treeSheet(), herbalSheet()],
  leaves: (clock, sight) => ({ first: treeLeaf(clock, sight), herbal: herbLeaf(clock, sight) }),
  covers: (clock) => ({ first: treeCover(clock), herbal: herbCover(clock) }),
};
