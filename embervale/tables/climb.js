// The climb of a hero. The last level stands here and nowhere else: the rules, the windows, the keep and the lands
// all read it from this place.
export const LAST = 50;
// Gear goes two levels further than the heroes who wear it, and so do the hardest places.
export const FINEST = LAST + 2;
// How long a level should take, in minutes of play (decision 5): level 20 after 5.4 hours, 50 after 27.
export const minutes = (level) => 6 + 1.1 * level;
// What a minute of fighting teaches at a level, with the walk to the next foe. A level is so many minutes of that.
export const lesson = (level) => 60 + 18 * level;
// What an errand without a fight is worth next to one with a fight (story/steps.js): the time that the way takes and
// the hand needs for every thing, at a rate somewhat below that of a fight. Whoever may ride by now is thought to.
export const errandShare = (metres, things, level) =>
  Math.min(3, 0.1 + 0.03 * things + (0.0084 * metres) / (level < 10 ? 6 : level < 20 ? 9 : 12));
