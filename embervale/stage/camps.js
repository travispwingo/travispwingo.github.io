// Raises the outposts, camps and strongholds of made land and the beds of its rare beasts, from the plans in
// tables/camps.js, and lets them go again behind the hero.
//
//   const camps = makeCamps(scene, { material, chill, hearths, height, cold, kindOf });
//   comers.add(stops.camps, { near: camps.near, far: camps.far, make: camps })
//
// `height(x, z)` is the ground as it is drawn, `cold(x, z)` tells where snow lies, and `kindOf(land)` is the key
// of its kind in KINDS.
//
// Each place is one mesh in the shared scenery material (scenes.js), so it costs one draw. The small things
// are those of the camps and dens in the heart, the great ones stand in strongholds.js.
import { furnish as campware } from '../camps.js';
import { furnish as denware } from '../dens.js';
import { bones } from '../furniture.js';
import { palisade } from '../setpieces.js';
import { STYLE, planOf } from '../tables/camps.js';
import { habitats } from '../tables/habitats.js';
import { compact } from '../foliage.js';
import { makeScenes } from './scenes.js';
import { chief, gate, gatetower, hall, mast, rampart, standard } from './strongholds.js';
import { Mesh, Vector3 } from '../lib/three.module.min.js';

// What the lens may not look through. Everything else dissolves where it comes between it and the hero.
const massive = new Set(['floor', 'walls', 'roof', 'gatetower', 'cave', 'boulder', 'slab']);
// Metres from the rim of a place: within `sharp` it casts shadows and shows its trimmings.
const sharp = compact ? 16 : 30,
  near = compact ? 190 : 260,
  far = compact ? 240 : 330,
  thrift = compact ? [0.13, 0.7, 0.5, 0.12] : null;

const wares = Array.from({ length: 6 }, (_, id) => ({
  ...denware(id), ...campware(id),
  ...Object.fromEntries(Object.entries({ ...hall, chief, gate, gatetower, mast, standard })
    .map(([name, draw]) => [name, (y) => draw(y, id)])),
}));
// A stronghold is as heavy as a village. For a phone it stands in five pieces, its middle and its four sides, so that what
// lies behind the lens is not drawn.
const MIDDLE = 7, // metres
  sideOf = ([kind, a, b, , told]) => {
    const way = kind === 'fence' ? (told.from + told.to) / 2 : Math.atan2(a, b);
    if (kind !== 'fence' && Math.hypot(a, b) < MIDDLE) return 0;
    return 1 + (((Math.round(way / (Math.PI / 2)) % 4) + 4) % 4);
  },
  piecesOf = (things) => [0, 1, 2, 3, 4].map((k) => things.filter((thing) => sideOf(thing) === k));
// The hall is too much work for one frame.
const partsOf = (thing) => (thing[0] === 'hall'
  ? Object.keys(hall).map((part) => [part, ...thing.slice(1)]) : [thing]);
const drawn = {
  thing(y, { kind, id, detail }) {
    const put = () => wares[id][kind](y, detail);
    if (massive.has(kind)) put();
    else y.lightly(put);
  },
  fence(y, { id, ring, from, to, walls }) {
    (walls ? rampart : palisade)(y, ring, from, to, y.ground, id);
  },
  litter: (y) => bones(y, 0, 0, 5),
};

export function makeCamps(scene, { material, chill, hearths, height, kindOf, cold = () => false }) {
  const plans = {},
    parts = new Map(), // the names of the pieces in which a place stands
    scenes = makeScenes(scene, { material, chill, height, plans, drawn, hearths });
  // `lair` is one of those of land/lairs.js. Work for the queue of country.js.
  function* raise(lair) {
    const { id, kind, x, z, dx, dz, number } = lair,
      key = kindOf(lair.land),
      style = STYLE[habitats[key].folk[0]],
      { things, fences, ring, walls } = planOf(lair, style);
    const all = [
        ...things.flatMap(partsOf).map(([what, a, b, yaw = 0, detail]) =>
          ['thing', a, b, yaw, { kind: what, id: style, detail }]),
        // A long wall is drawn in pieces, for nobody should wait for it.
        ...fences.flatMap(([from, to]) => {
          const n = Math.ceil(((to - from) * ring) / 12);
          return Array.from({ length: n }, (_, k) => ['fence', 0, 0, 0, { id: style, ring, walls,
            from: from + ((to - from) * k) / n, to: from + ((to - from) * (k + 1)) / n }]);
        }),
        ...(kind === 'haunt' ? [] : [['litter', -3, 3.4]]),
      ],
      pieces = compact && kind === 'stronghold' ? piecesOf(all) : [all],
      snowed = cold(x, z),
      names = pieces.map((_, k) => (k ? id + '/' + k : id));
    parts.set(id, names);
    for (const [k, name] of names.entries()) {
      plans[name] = { things: pieces[k] };
      yield* scenes.raise({ id: name, plan: name, x, z, yaw: Math.atan2(dx, dz), land: key, seed: number & 65535,
        cold: snowed, thrift });
      // Somebody may have dropped the place while it was still being built.
      if (parts.get(id) !== names) return;
      const { mesh } = scenes.standing.get(name) ?? {};
      if (!mesh) continue;
      mesh.name = 'camp ' + name;
      mesh.userData.share = 'towns';
      mesh.userData.reach = lair.r;
      // Nobody has said yet which of its bodies it wears, so it waits for the next picture.
      mesh.visible = false;
    }
  }
  function drop(id) {
    for (const name of parts.get(id) ?? []) {
      scenes.drop(name);
      delete plans[name];
    }
    parts.delete(id);
  }
  // three.js sends a shape to the card when it is drawn for the first time. Until then a stronghold that
  // nobody looks at would keep 6 MB in the memory of the page. So a porter carries one shape in a frame over
  // there, drawn without a single face.
  const porter = new Mesh(undefined, material);
  porter.name = 'camp porter';
  porter.frustumCulled = porter.visible = false;
  // The place itself may wear the same shape in the same picture, so it is without faces for this moment only.
  let faces = null;
  porter.onBeforeRender = () => {
    faces = { ...porter.geometry.drawRange };
    porter.geometry.setDrawRange(0, 0);
  };
  porter.onAfterRender = () => porter.geometry.setDrawRange(faces.start, faces.count);
  scene.add(porter);
  function send() {
    for (const { mesh } of scenes.standing.values())
      for (const shape of mesh?.userData.bodies ?? []) {
        if (!shape.index.array.length) continue;
        porter.geometry = shape;
        porter.visible = true;
        return;
      }
  }
  const eye = new Vector3();
  function update(camera) {
    porter.visible = false;
    for (const { mesh, body } of scenes.standing.values()) {
      if (!mesh) continue;
      mesh.visible = true;
      const away = camera.position.distanceTo(mesh.position) - mesh.userData.reach;
      mesh.castShadow = away < sharp;
      body.wear(away + 40);
      mesh.userData.simplify(mesh.worldToLocal(eye.copy(camera.position)), sharp);
    }
    send();
  }
  return { raise, drop, update, near, far, standing: scenes.standing };
}
