// Who raises the land around the six hand-made regions. No file of the game reads stage/ (decision 33): the
// page names somebody who can (stage/opening.js), and view.js takes what he brings, or null when there is
// nobody. Then the six regions stand alone (alone.js). What he brings:
//
//   seedbed({ seed, land })      what can be begun without a graphics card -> bed:
//                                { *read(shade), stop() }
//   *openCountry(scene, renderer, { bed, air, atlas, hearths, works, height, at })  -> country:
//     SIGHT { near, far }        how far the lens sees
//     meet(world)                the world of the rules, as soon as there is a game
//     update({ camera, hero, yaw, game, dt, hush })   once a frame, before the picture
//     *settling(x, z, reach)     until a place can be looked at, and what stands within `reach` metres
//     wake(draw, camera)         draws everything once that may ever be seen, before the first picture
//     footing(x, z, wide)        -> how high the ground lies around a place, a function or a promise of one
//     leadsOn(end)               whether one of the outer roads (relief.js) goes on into the land
//     dispose()
let bring = null,
  brought = null;
export const offer = (load) => (bring = load);
// A promise for the makers. Whatever failed on the way can be fetched again.
export function makers() {
  brought ??= bring ? bring() : Promise.resolve(null);
  brought.catch(() => (brought = null));
  return brought;
}
