// What the stories leave in the land: a stall without goods while a village goes hungry, six nettles to cut, a lamp
// that somebody has lit again. The game tells what stands where (`game.scenery`, one list that stays the same until
// something changes), and the looks tell which things that is (story/looks.js). They are raised like the small scenes
// beside the way, and whatever stands close together is one piece, so that an errand costs one draw.
import * as T from '../lib/three.module.min.js';
import { blaze } from './giants.js';
import { makeScenes } from './scenes.js';

// Metres from the eye within which something is raised, and beyond which it is taken down. What is only as large as
// a pail is not seen from further away than `SMALL`.
const NEAR = 240,
  SMALL = 130,
  TALL = 900, // a tower on a hill
  WIDER = 1.2,
  CELL = 42,
  GROWS = 0.046; // a fire on a hill is never smaller than this share of the way there

// `kindOf(land)` names the dyes of a land, `cold(x, z)` tells where snow lies, `height(x, z)` how high the ground is.
export function makeLeavings(root, { looks, drawn, queue, height, kindOf, cold, ...paint }) {
  const own = makeScenes(root, { ...paint, height, plans: { group: { things: [] } }, drawn }),
    fires = new Map(), // the fires on hills (`far` in the looks) that are the way home, by where they burn
    held = new Map(); // what stands together -> { name, signed }, `before` is what stood there until now
  let told = null,
    at = [1e9, 1e9],
    count = 0;
  // The things of one errand belong together, and so do all signs within a square of the land.
  const keyOf = ({ id, x, z }) => (id.startsWith('q:') ? id.slice(0, id.lastIndexOf(':')) :
    Math.floor(x / CELL) + ' ' + Math.floor(z / CELL));
  // The plans of all that stand together, laid out round the first of them.
  const things = ([first, ...rest]) => [first, ...rest].flatMap(({ look, x, z, yaw = 0 }) => {
    const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
    return looks[look].things.map(([kind, a, b, turn = 0, ...how]) =>
      [kind, x - first.x + a * c + b * s, z - first.z + b * c - a * s, turn + yaw, ...how]);
  });
  // They burn from the hour in which they are lit, and as long as their tower stands on the list.
  function kindle(list) {
    const lit = new Map(list.filter((e) => looks[e.look]?.far).map((e) => [e.x + ' ' + e.z, e]));
    for (const [key, fire] of fires) if (!lit.has(key)) {
      fire.dispose();
      fires.delete(key);
    }
    for (const [key, { x, z, look }] of lit) if (!fires.has(key)) {
      const [high, size] = looks[look].far;
      fires.set(key, blaze(root, new T.Vector3(x, height(x, z) + high, z), size, GROWS));
    }
  }
  function follow(list, x, z) {
    if (list === told && Math.hypot(x - at[0], z - at[1]) < 12) return;
    if (list !== told) kindle(list);
    told = list;
    at = [x, z];
    const groups = new Map();
    for (const e of list) if (looks[e.look]) groups.set(keyOf(e), [...(groups.get(keyOf(e)) ?? []), e]);
    for (const [key, members] of groups) {
      const [first] = members,
        old = held.get(key),
        away = Math.hypot(first.x - x, first.z - z),
        tall = members.some((e) => looks[e.look].tall),
        reach = tall ? TALL : key.startsWith('q:') ? SMALL : NEAR,
        signed = members.map((e) => e.id + e.look).join();
      if (away > reach * (old ? WIDER : 1)) groups.delete(key);
      else if (old?.signed !== signed) {
        const name = 'left ' + key + ' ' + count++,
          place = { id: name, plan: 'group', x: first.x, z: first.z, land: kindOf(first.land),
            cold: cold(first.x, first.z), more: things(members) };
        queue.push(away < 60 ? 1 : 3, name, own.raise(place));
        held.set(key, { name, signed, tall, before: [...(old?.before ?? []), ...(old ? [old.name] : [])] });
      }
    }
    for (const [key, { name, before }] of held) if (!groups.has(key)) {
      for (const one of [name, ...before]) lower(one);
      held.delete(key);
    }
  }
  function lower(name) {
    queue.cancel(name);
    own.drop(name);
  }
  // `dark` is 0 at noon and 1 at night.
  function update(camera, list = [], dark = 0, time = 0) {
    for (const fire of fires.values()) fire.update(time, camera, dark);
    follow(list, camera.position.x, camera.position.z);
    // What has changed goes only when the new one stands, or a hole would blink in the picture.
    for (const one of held.values()) if (one.before.length && own.standing.get(one.name)?.mesh) one.before.splice(0).forEach(lower);
    own.update(camera);
    for (const { name, tall } of held.values()) {
      const mesh = tall && own.standing.get(name)?.mesh;
      if (mesh) mesh.visible = true;
    }
  }
  return { update, standing: own.standing };
}
