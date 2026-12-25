// The small scenes of the open country: a cart beside the road, a picnic on a hill. The worker knows where
// there is room for one and how the land lies there (land/stops.js, and spotAt in land/answer.js), the works
// know what fits (works/deal.js), and here it is raised, a step at a time, and taken down with its square.
import * as T from '../lib/three.module.min.js';
import { PLANT } from '../tables/plants.js';
import { packLean, packTint } from '../world.js';
import { compact } from '../foliage.js';
import { makeScenes } from './scenes.js';

// A phone does not see the smallest corners of a thing, and has no room for them (see lighter.js).
const thrift = compact ? [0.07, 0.5, 0.45, 0.1] : null,
  // Metres from where it is raised at all, and to where it is kept. A laptop raises whatever comes with its square.
  RAISED = compact ? [235, 300] : [1e9, 1e9];

// `places` are all places of the continent and `kindOf(number of a land)` tells what kind of land it is.
// `material` and `chill` are wood and stone of the wild lands, the second with snow on it (see solid.js).
export function makeSpots(scene, { places, kindOf, works, material, chill, flora, queue, hearths }) {
  const { scenes: plans, drawn, winter, deal, aimed, garnish, wreath } = works,
    held = new Map(), // key of a square -> its spots
    // Heights round every spot that stands, on the corners of the finest ground: from afar the ground on the
    // card is coarser, and a scene set down on that would float when one comes near.
    patches = new Map();
  function height(x, z) {
    for (const { left, top, side, step, high } of patches.values()) {
      const u = (x - left) / step,
        v = (z - top) / step,
        i = Math.floor(u),
        j = Math.floor(v);
      if (i < 0 || j < 0 || i >= side - 1 || j >= side - 1) continue;
      const a = u - i,
        b = v - j,
        o = j * side + i;
      if (a + b <= 1) return high[o] * (1 - a - b) + high[o + 1] * a + high[o + side] * b;
      return high[o + side + 1] * (a + b - 1) + high[o + side] * (1 - a) + high[o + 1] * (1 - b);
    }
    return 0;
  }
  const own = makeScenes(scene, {
    material, chill, height, plans, drawn, winter, hearths,
    grow: (id, rows) => flora.add('spot ' + id, new Float32Array(rows.flatMap(([kind, ...where]) =>
      [PLANT[kind] ?? kind, ...where, packTint(1, 1, 1), packLean(0, 0)]))),
    fell: (id) => flora.drop('spot ' + id),
  });
  // Everything is dealt at once for the whole land, so that nothing comes twice in one walk.
  const dealt = deal(places, kindOf);
  const eye = new T.Vector3(),
    building = new Set();
  let ages = 0;
  function raise({ id, kind, x, z, dx, dz, land, seed, level, cold, patch, ...spot }) {
    const afield = kind === 'rise',
      card = afield ? aimed({ id, ...spot }, land) : dealt.get(id);
    building.add(id);
    if (!card) return;
    patches.set(id, patch);
    const extra = garnish(card.plan, card.variant, { number: seed, land });
    if (afield) extra.trees.push(...wreath(plans[card.plan], { number: seed, land }));
    queue.push(2, id, own.raise({ id, plan: card.plan, x, z, yaw: Math.atan2(dx, dz), land, seed, level,
      cold, thrift, counted: true, ...extra }));
  }
  function fell({ id }) {
    queue.cancel(id);
    own.drop(id);
    patches.delete(id);
    building.delete(id);
  }
  function add(key, spots) {
    held.set(key, spots);
    // Far from where the eye was last somebody has just arrived, and wants to see all of it.
    for (const s of spots) {
      const far = Math.hypot(s.x - eye.x, s.z - eye.z);
      if (far < RAISED[0] || far > 600) raise(s);
    }
  }
  function drop(key) {
    held.get(key)?.forEach(fell);
    held.delete(key);
  }
  function update(camera) {
    eye.copy(camera.position);
    if (compact && ages++ % 20 === 0)
      for (const spots of held.values()) for (const s of spots) {
        const far = Math.hypot(s.x - eye.x, s.z - eye.z);
        if (far < RAISED[0] && !building.has(s.id)) raise(s);
        else if (far > RAISED[1] && building.has(s.id)) fell(s);
      }
    own.update(camera);
  }
  return { add, drop, update, standing: own.standing, dealt };
}
