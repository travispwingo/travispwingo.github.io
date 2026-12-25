// What carries a hero, in the order of `mounts` in realm.js: from which level on it is sold, for how many coins, and how
// many metres it makes in a second. The first costs about an hour of what somebody of its level earns.
export const steeds = [
  { level: 8, price: 1400, pace: 11 },
  { level: 14, price: 3200, pace: 14 },
  { level: 20, price: 7500, pace: 16 },
];
// Whoever has none of his own may borrow a pony in any village, for one trip: it goes home from the next village, or
// after so many seconds.
export const pony = { pace: 8.5, stays: 900 };
