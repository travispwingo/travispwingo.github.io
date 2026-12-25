// Everything below the knee: turf in the colour of its ground, drifts of flowers, moor, ferns, corn and
// reeds. It is drawn round the hero only and sinks into the ground at the end of its reach, where the painted
// soil takes over.
import * as T from '../lib/three.module.min.js';
import { PLANT } from '../tables/plants.js';
import { compact } from '../foliage.js';
import { reach } from '../leafpaint.js';
import { lighter, thinned } from './lighter.js';
import { makePool } from './pool.js';

// How far a field of corn is seen as corn. Beyond it the ground wears its colour.
const FIELDS = 130,
  // From THIN on, where the patches have begun to sink, every second leaf of those with MANY faces is enough. At
  // LAST so little of them is left that nobody sees them go.
  THIN = reach.cover * 0.7,
  LAST = reach.cover * 0.94,
  MANY = 100,
  // In a meadow with more triangles than this they go sooner, but never nearer than SOON.
  PURSE = 58e3,
  SOON = THIN * 0.7;

// The makers remember their shapes beyond this land, the pool writes what it gets in short numbers, and
// lighter() reads only the long ones. So the pool is given a shape of its own with the same corners, or the
// stones of a second hero in the same page would be made from numbers that mean something else.
export function own({ attributes, index }) {
  const out = new T.BufferGeometry();
  for (const [name, a] of Object.entries(attributes)) out.setAttribute(name, a);
  return out.setIndex(index);
}

export function makeGrass(scene, { works, clock, sight, solid }) {
  const pool = makePool(scene),
    { sward } = works,
    byKind = new Map(Object.entries(PLANT).filter(([key]) => key in sward).map(([key, kind]) =>
      [kind, sward[key]]));
  const halved = []; // the parts of each rich kind: all its leaves, and every second one
  let materials = null,
    far = null,
    thin = THIN;
  function* shape(kind) {
    materials ??= works.covers(clock);
    far ??= works.leaves(clock, sight).herbal;
    const { sheet, build } = byKind.get(kind),
      { leaves, solid: body, far: light } = yield* build(),
      parts = [],
      rich = leaves?.geometry.index.count / 3 >= MANY;
    if (leaves) {
      const material = materials[sheet];
      const { geometry } = leaves;
      parts.push({ geometry, material, to: rich ? THIN : LAST });
      if (rich) parts.push({ geometry: thinned(geometry), material, from: THIN, to: LAST });
    }
    if (light) parts.push({ geometry: light.geometry, material: far, from: reach.soft, to: FIELDS });
    // Toadstools are as high as a hand, and lilies lie flat. From a few steps off their gills, spots and petals are
    // smaller than a point.
    if (body) {
      parts.push({ geometry: own(body.geometry), material: solid, to: 11 });
      if (!compact) parts.push({ geometry: lighter(body.geometry, 0.045), material: solid, from: 11, to: 19 });
      parts.push({ geometry: lighter(body.geometry, 0.14), material: solid, from: compact ? 11 : 19, to: 40 });
    }
    pool.shape(kind, parts);
    if (rich) halved.push(pool.shapes.get(kind).slice(0, 2));
  }
  // The border moves by a hand's breadth in each picture, so nobody sees it move.
  function update(camera) {
    for (const [all, half] of halved) all.to = half.from = thin;
    if (!pool.update(camera, { keep: 0 })) return;
    const { triangles } = pool.stats();
    if (triangles > PURSE) thin = Math.max(SOON, thin - 0.4);
    else if (triangles < PURSE * 0.85) thin = Math.min(THIN, thin + 0.1);
  }
  return { ...pool, shape, update, knows: (kind) => byKind.has(kind) };
}
