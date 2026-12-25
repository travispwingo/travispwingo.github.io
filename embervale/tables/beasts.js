// The animals nobody fights. `body` names a factory in creatures.js. Metres and metres a second: how close
// one may come before they are off (`shy`), how fast they run and stroll, how long the body is, and how far
// a group spreads while it grazes (`rest`). `way` is what they do when they are startled: hook (zigzag),
// run, wing, wade, climb, or keep, for those who only make room.
export const beasts = {
  rabbit: {
    name: 'Rabbit', body: 'Rabbit', way: 'hook',
    shy: 7, run: 8, walk: 0.9, long: 0.4, rest: 2.4,
  },
  squirrel: {
    name: 'Squirrel', body: 'Squirrel', way: 'climb',
    shy: 7, run: 6.5, walk: 1.1, long: 0.3, rest: 1.6,
  },
  robin: {
    name: 'Robin', body: 'Robin', way: 'wing',
    shy: 7, run: 8, walk: 0.5, long: 0.2, rest: 2.2,
  },
  dapple: {
    name: 'Dapple Doe', body: 'Dapple doe', way: 'run',
    shy: 13, run: 9.6, walk: 0.8, long: 1.5, rest: 5,
  },
  hare: {
    name: 'Meadow Hare', body: 'Meadow hare', way: 'hook',
    shy: 6, run: 9, walk: 0.9, long: 0.5, rest: 6,
  },
  snowhare: {
    name: 'Snow Hare', body: 'Snow hare', way: 'hook',
    shy: 6, run: 9, walk: 0.9, long: 0.5, rest: 5,
  },
  duskhare: {
    name: 'Dusk Hare', body: 'Dusk hare', way: 'hook',
    shy: 6, run: 9, walk: 0.9, long: 0.5, rest: 5,
  },
  finch: {
    name: 'Hedge Finch', body: 'Hedge finch', way: 'wing',
    shy: 7, run: 8, walk: 0.5, long: 0.2, rest: 2.2,
  },
  tit: {
    name: 'Amber Tit', body: 'Tit', way: 'wing',
    shy: 7, run: 8, walk: 0.5, long: 0.2, rest: 2.4,
  },
  bunting: {
    name: 'Snow Bunting', body: 'Bunting', way: 'wing',
    shy: 7, run: 8, walk: 0.5, long: 0.2, rest: 2.4,
  },
  lilac: {
    name: 'Lilac Finch', body: 'Lilac', way: 'wing',
    shy: 7, run: 8, walk: 0.5, long: 0.2, rest: 2.4,
  },
  crow: {
    name: 'Barrow Crow', body: 'Barrow crow', way: 'wing',
    shy: 5, run: 7, walk: 0.6, long: 0.5, rest: 3,
  },
  goose: {
    name: 'Moor Goose', body: 'Moor goose', way: 'wing',
    shy: 6, run: 9, walk: 0.7, long: 0.9, rest: 7,
  },
  sheep: {
    name: 'Woolback Sheep', body: 'Woolback sheep', way: 'keep',
    shy: 2.6, run: 4, walk: 0.6, long: 1.2, rest: 9,
  },
  frog: {
    name: 'Pond Frog', body: 'Frog', way: 'wade',
    shy: 4, run: 3.4, walk: 0.6, long: 0.3, rest: 2.5,
  },
  skink: {
    name: 'Ember Skink', body: 'Skink', way: 'run',
    shy: 5, run: 5.5, walk: 0.8, long: 0.4, rest: 2.5,
  },
};
