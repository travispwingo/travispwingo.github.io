// What grows and lies on the land, as the page sees it: trees, bushes, stones and grass of the squares that
// land/cell.js has worked out. `add` and `drop` a square, `update` before each picture. Nothing here knows
// why a plant stands where it stands.
import { PLANT, TRUNK } from '../tables/plants.js';
import { texture } from '../paint.js';
import { reach } from '../leafpaint.js';
import { compact } from '../foliage.js';
import { letGo } from './lesser.js';
import { lighter, stout } from './lighter.js';
import { makePool } from './pool.js';
import { makeGrass, own } from './grass.js';
import { makeCards, portraits } from './cards.js';
import { formOf, wear, wearLeaves, wearSolid, wearers } from './coats.js';
import { solidMaterial } from './solid.js';

// From where a tree is only a card, and between which distances the cards give way to the colour of the
// ground.
export const CARDS = compact ? 58 : 70,
  FADE = [700, 840];
// Nothing further off than this casts a shadow, stones are drawn in a simpler form from SIMPLE on, and the
// wood of trees without roots and twigs from BARE on. Every form of a kind that is in view is a draw of its
// own, so there are no more of them than one can see.
const SHADE = compact ? 42 : 52,
  MOST = 33, // draws of a phone for all that is no grass
  SIMPLE = 48,
  BARE = 18;
// How far the other things are drawn.
const REACH = { hazel: 92, thicket: 92, bramble: 80, juniper: 92, hedge: 230, tor: 300, fin: 300, ledge: 180,
  boulder: 112, pebbles: 52, log: 66, stump: 60, crystal: 260, drift: 70 },
  IVY = 90;
const TREES = Object.entries(PLANT).filter(([, kind]) => kind in TRUNK);
const FIRS = [PLANT.spruce, PLANT.larch, PLANT.youngpine];
// These throw the shadow of one that is like them, and so both are one draw.
const SHADOW = { larch: 'spruce', hazel: 'thicket', bramble: 'juniper' };
const nameOf = new Map(Object.entries(PLANT).map(([key, kind]) => [kind, key]));
const IVIED = { [PLANT.tor]: 'ivyTor', [PLANT.ledge]: 'ivyLedge', [PLANT.boulder]: 'ivyBoulder',
  [PLANT.fin]: 'ivyFin' };

// `works` is works/wilds.js: the shapes and brushes of the plants. The stage does not go and fetch them
// itself.
export function makeFlora(scene,
  { works, renderer, clock, sight, light, atlas = texture('materials'), solid = wearSolid(solidMaterial(atlas, sight)) }) {
  const pool = makePool(scene),
    { growth } = works,
    grass = makeGrass(scene, { works, clock, sight, solid }),
    shapes = new Map(),
    waiting = new Map();
  let cards = null,
    leaves = null;

  // Leaves take only their light from a tree, never its colour. The brush of leafpaint.js reads it from here.
  const asLight = (out, at) => {
    const k = (Math.min(1, 0.4 + 0.6 * out[at + 1]) - 0.35) / 1.9;
    out[at] = out[at + 1] = out[at + 2] = k;
  };
  const leafy = (kind) => kind in TRUNK || (kind >= PLANT.hazel && kind <= PLANT.juniper);

  // Build one kind in small steps. The pictures of the far woods need all trees, so they are made at the end.
  function* shape(kind) {
    if (shapes.has(kind)) return;
    if (!leaves) {
      letGo(yield* works.prepare());
      if (!leaves) {
        leaves = works.leaves(clock, sight);
        for (const [name, material] of Object.entries(leaves)) wearLeaves(material, name === 'first');
      }
    }
    if (grass.knows(kind)) {
      yield* grass.shape(kind);
      shapes.set(kind, true);
      return;
    }
    const name = nameOf.get(kind),
      other = PLANT[SHADOW[name]];
    if (other) yield* shape(other);
    const batch = pool.shapes.get(other)?.find((p) => p.shade).batch,
      plan = growth[name],
      made = yield* plan.build(),
      parts = [];
    // Near by a tree is its wood and its leaves. Its light form stands for it further off, and casts its
    // shadow.
    if (made.far) {
      const leaf = leaves[plan.sheet],
        { geometry } = made.far;
      parts.push({ geometry: made.timber.geometry, material: solid, to: BARE });
      parts.push({ geometry: stout(made.plain.geometry), material: solid, from: BARE, to: reach.near });
      parts.push({ geometry: made.near.geometry, material: leaf, to: reach.near });
      parts.push({ geometry, material: leaf, from: reach.soft, to: CARDS + 1 });
      parts.push({ geometry, material: leaf, to: SHADE, shade: true, batch });
    }
    if (made.solid) {
      const geometry = own(made.solid.geometry);
      geometry.computeBoundingSphere();
      const simple = lighter(geometry, 0.29 * geometry.boundingSphere.radius),
        to = REACH[name],
        near = to < SIMPLE * 1.5 ? to : SIMPLE;
      parts.push({ geometry, material: solid, to: near });
      if (to > near) parts.push({ geometry: simple, material: solid, from: near, to });
      // On a phone the shadow of a pebble is no larger than a point, and would be a draw of its own.
      if (!compact || name !== 'pebbles')
        parts.push({ geometry: simple, material: solid, to: Math.min(to, SHADE), shade: true });
    }
    if (made.leaves) {
      const { geometry } = made.leaves;
      parts.push({ geometry, material: leaves[plan.sheet], to: REACH[name] });
      parts.push({ geometry, material: leaves[plan.sheet], to: SHADE, shade: true, batch });
    }
    pool.shape(kind, parts);
    for (const coat of wearers(kind)) pool.same(coat, kind);
    // Half a number above a stone is the ivy on it, see land/cell.js.
    if (kind in IVIED) {
      const ivy = yield* growth[IVIED[kind]].build();
      pool.shape(kind + 0.5, [{ geometry: ivy.leaves.geometry, material: leaves.herbal, to: IVY }]);
    }
    shapes.set(kind, made.far ? { geometry: made.far.geometry, sheet: plan.sheet === 'herbal' ? 1 : 0 } :
      true);
  }
  function* woods() {
    for (const [, kind] of TREES) yield* shape(kind);
    // A fir looks the same from all sides.
    const meshes = TREES.map(([, kind]) => ({ ...shapes.get(kind), views: FIRS.includes(kind) ? 2 : 3 }));
    yield;
    const { texture: map, sizes } = yield* portraits(renderer, meshes, works);
    cards = makeCards(scene,
      { texture: map, sizes, kinds: TREES.map((t) => t[1]), near: CARDS, fade: FADE, light,
      room: compact ? 14000 : 26000 });
    for (const [key, rows] of waiting) cards.add(key, rows);
    waiting.clear();
  }
  // Everything there is, for a page that wants it all before the curtain rises.
  function* all() {
    yield* woods();
    for (const kind of nameOf.keys()) if (kind !== PLANT.ivy) yield* shape(kind);
  }

  function add(key, rows) {
    const low = [],
      tall = [];
    for (let i = 0; i < rows.length; i += 8) {
      const row = rows.subarray(i, i + 8);
      if (grass.knows(row[0])) low.push(...row);
      else tall.push(...row);
    }
    if (low.length) grass.add(key, new Float32Array(low));
    if (!tall.length) return;
    const all = new Float32Array(tall);
    pool.add(key, all, (kind, out, at) => {
      if (kind % 1) out[at] = out[at + 1] = out[at + 2] = 0.34;
      else if (leafy(formOf(kind))) asLight(out, at);
      wear(kind, out, at);
    });
    if (cards) cards.add(key, rows);
    else waiting.set(key, rows);
  }
  function drop(key) {
    pool.drop(key);
    grass.drop(key);
    cards?.drop(key);
    waiting.delete(key);
  }
  // Where many kinds grow side by side a phone would have too many draws. Whatever fills least of the picture then
  // stays out of it: a lonely shrub far off, the shadow of a stump.
  function spare(eye) {
    const drawn = pool.each().filter(([, count]) => count);
    if (drawn.length <= MOST) return;
    const size = ([{ mesh, geometry, shade }, count]) => {
      const { array: m } = mesh.instanceMatrix,
        { radius } = geometry.boundingSphere;
      let sum = 0;
      for (let i = 0; i < count * 16; i += 16)
        sum += m[i + 5] ** 2 / (1 + (m[i + 12] - eye.x) ** 2 + (m[i + 13] - eye.y) ** 2 + (m[i + 14] - eye.z) ** 2);
      return sum * radius * radius * (shade ? 0.4 : 1);
    };
    const least = drawn.map((one) => [size(one), one[0].mesh]).sort((a, b) => a[0] - b[0]);
    for (const [, mesh] of least.slice(0, drawn.length - MOST)) mesh.visible = false;
  }
  // `sun` is the way to the light that throws the shadows.
  function update(camera, sun) {
    if (pool.update(camera, { sun }) && compact) spare(camera.position);
    grass.update(camera);
    cards?.update(camera);
  }
  return { shape, woods, all, add, drop, update,
    stats: () => ({ tall: pool.stats(), low: grass.stats(), ...cards?.stats() }),
    parts: { pool, grass, get cards() { return cards; } } };
}
