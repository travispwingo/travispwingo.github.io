// What can be made of a world before there is a graphics card to show it on: the continent, in the hands of
// the worker, and the hand-made heart, read off for it. The menu begins with it for whoever will probably be
// played, and the stage goes on from there (view.js, country.js).
import { makeQueue } from './queue.js';
import { startHand } from './worker.js';
import { readHeart, readRim } from './heart.js';

// `land` tells how high the ground of the heart lies, if somebody knows it already. `alone` keeps all work on
// the page. `told(share)` hears how far the land has come, 0 to 1.
export function seedbed({ seed, gen = 0, land, alone, told }) {
  const queue = makeQueue(),
    hand = startHand({ alone, queue, told }),
    baked = hand.ask({ what: 'bake', rank: -2, seed, gen }),
    stops = hand.ask({ what: 'stops', rank: -2, rim: readRim(seed, land) }).then((told) => told.stops);
  // Whoever waits for it hears what went wrong. Nobody may wait at all, when the menu changes its mind.
  baked.catch(() => {});
  stops.catch(() => {});
  let made = null;
  return {
    seed,
    gen,
    queue,
    hand,
    // The continent as a block of bytes, for the page: { pack }.
    baked,
    // What stands beside its roads (land/stops.js), a promise. Scenes are dealt by this list. How the ground
    // lies there comes with each square (spotAt in land/answer.js).
    stops,
    // Reads the heart off and orders the rest. `shade` says how deep a place there lies under the crowns.
    *read(shade) {
      made = hand.ask({ what: 'begin', rank: -1, seed, gen, ...(yield* readHeart(seed, shade, land)) });
      made.catch(() => {});
    },
    // The answer to 'begin' (land/answer.js), a promise.
    get made() {
      return made;
    },
    // Waits for an answer and works on whatever lies in the queue meanwhile. For generators that inSteps()
    // of steps.js runs. When only the worker is busy the page sleeps until it answers.
    *until(promise) {
      let answer = null;
      promise.then((value) => (answer = { value }), (wrong) => (answer = { wrong }));
      // It may be there already, and is heard after a breath.
      yield Promise.resolve();
      while (!answer) {
        queue.run(24);
        yield queue.length ? undefined : hand.news();
      }
      if (answer.wrong) throw answer.wrong;
      return answer.value;
    },
    stop: hand.stop,
  };
}
