// Raises the villages of the made lands from their plans (land/settlement.js), a piece at a time, and lets
// them go again without a trace.
//
//   const villages = makeVillages(scene, { material, chill, hearths, flora, means, height, cold });
//   yield* villages.raise(plan)            work for the queue of country.js, in slices of a few ms; `plan`
//                                          may also be a signpost of land/forks.js
//   yield* villages.sketch(plan)           for a phone: from afar only its simple body, without the houses,
//   comers.add(..., { make: villages.houses, tag })      which come and go by themselves around the hero
//   villages.drop(id)                      gone, card and all; also while it is still being raised
//   villages.update(camera, hero, time)    once a frame: `hero` is { x, z }, `time` in seconds
//
// `flora` plants its trees (add, drop), `hearths` are the lists of lamps, fires and smoke that camp.js tends,
// and `cold(x, z)` tells whether snow lies there.
//
// What a village costs: every lot (homesteads.js) is one mesh and throws one shadow, its cloth is one more
// and its leaves another, and from far away all of it is a single simple body. A lot has four bodies that
// share their corners: everything, all but the trimmings, and two plainer ones; a fifth throws the shadows.
import * as T from '../lib/three.module.min.js';
import { barnyard } from '../barnyard.js';
import { floorOf } from '../world.js';
import { Yard } from '../masonry.js';
import { hang, linenMaterial } from '../linen.js';
import { liquidMaterial, pour } from '../liquids.js';
import { lotsOf, treeLeaf } from '../homesteads.js';
import { PLANT } from '../tables/plants.js';
import { packLean, packTint } from '../world.js';
import { handOver, slim } from './lighter.js';
import { MEANS } from './means.js';
import { bodyOf, large, plainer } from './plainer.js';
import { LATER } from './queue.js';

// Metres: beyond GONE nothing is drawn. `ranges` are how near a lot is while it wears each of its first three
// bodies, beyond `afar` one simple body stands for the whole village. Only the `most` nearest wear the first
// of them, and of the nearest within `shade` as many as `dark` throw a shadow.
// `steps` are how far apart corners have to be in the third body, the fourth and the shadow, and `slender`
// how many square metres a face of a slender part needs to be kept in the third and the fourth. Where a dense
// village would still show more triangles than `purse`, shadows with them, its farthest lots make do with less, and
// where it would take more than `strokes` draws, the farthest of them throw no shadow.
// `tiny` is the same for all bodies of a phone, whose card has to hold every corner that is ever seen: two
// villages may lie within sight of each other. From `dim` metres on, its simple body shows only its lit panes and what is
// larger than `crude` square metres: there a beam is thinner than a point, and a camp may stand before the village.
const GONE = 640,
  LAPTOP = { ranges: [12, 25, 55], afar: 125, shade: 60, most: 3, dark: 9, steps: [0.12, 0.38, 0.2],
    slender: [0.04, 0.08], purse: 135e3, strokes: 38 },
  PHONE = { ranges: [0, 0, 13], afar: 80, shade: 26, most: 1, dark: 3, steps: [0.1, 0.38, 0.24],
    slender: [0.03, 0.08], tiny: 0.02, purse: 44e3, strokes: 18, dim: 230, crude: 0.25 };

export function makeVillages(scene, { material, chill = material, flora, means = MEANS.laptop,
  cold = () => false, height = () => 0, leaf = treeLeaf,
  hearths = { lights: [], fires: [], smokes: [], sparks: [] } }) {
  const standing = new Map(),
    close = new Set(), // the villages of a phone that are near enough to have houses
    clock = { value: 0 },
    sight = { value: 8 },
    paints = { leaves: leaf(clock, sight), cloth: linenMaterial(material, clock),
      water: liquidMaterial(clock) },
    { ranges, afar: beyond, slender, tiny, shade, steps, most, dark, purse, strokes, dim,
      crude } = means.plain
      ? PHONE : LAPTOP,
    eye = new T.Vector3(),
    view = new T.Frustum(),
    seen = new T.Matrix4(),
    shown = []; // the lots in this picture, the nearest of each village first
  // The hens and cats of the square where the hero is.
  const pets = barnyard(scene, (x, z) => {
    const { plan } = around({ x, z }) ?? {};
    return (plan && floorOf(plan.square, x, z)) ?? height(x, z);
  }, material, (hero) => around(hero)?.plan.pets);
  let sending = null;
  beads();

  function around({ x, z }) {
    for (const one of standing.values()) {
      const { square, pets: any } = one.plan;
      if (any && one.done && Math.hypot(x - square.x, z - square.z) < 46) return one;
    }
    return null;
  }

  // One speck of each paint, so that its shader is there before the curtain rises.
  function beads() {
    const speck = new T.PlaneGeometry(0.01, 0.01),
      n = speck.attributes.position.count,
      lists = { color: 3, paintUV: 3, slack: 1, flex: 2, flow: 4 };
    for (const [name, wide] of Object.entries(lists))
      speck.setAttribute(name, new T.BufferAttribute(new Float32Array(n * wide), wide));
    for (const paint of Object.values(paints)) {
      const mesh = new T.Mesh(speck, paint);
      mesh.visible = false;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
  }
  function begin(plan) {
    if (!plan || standing.has(plan.id)) return null;
    // `own` are the shapes that stay as long as the village stands, `ours` those that go with its houses.
    const one = { plan, root: new T.Group(), lots: [], own: [], ours: [], fresh: [], afar: null, hearths: {},
      done: false, whole: false };
    standing.set(plan.id, one);
    one.root.name = 'village ' + plan.id;
    scene.add(one.root);
    for (const key in hearths) one.hearths[key] = [];
    return one;
  }
  function* raise(plan) {
    const one = begin(plan);
    if (one) yield* build(one, true, true);
  }
  // The houses of a village are ten times as heavy as its simple body, and beyond `afar` nobody sees them. A phone
  // has no room for that, so it builds the body alone, and the houses when somebody comes near.
  function* sketch(plan) {
    const one = begin(plan);
    if (!one) return;
    yield* build(one, close.has(plan.id), true);
    // Meanwhile he may have come near, or turned round.
    if (one.done && one.whole && !close.has(plan.id)) strip(one);
    else if (one.done && !one.whole && close.has(plan.id)) yield* build(one, true, false);
  }
  const houses = {
    *raise({ id }) {
      close.add(id);
      const one = standing.get(id);
      // Whoever is still being raised looks for himself whether he is wanted whole.
      if (one?.done && !one.whole) yield* build(one, true, false);
    },
    drop(id) {
      close.delete(id);
      const one = standing.get(id);
      if (one?.done) strip(one);
    },
    update() {},
  };
  // With `full` the houses are built, and with `first` all that belongs to the village besides.
  function* build(one, full, first) {
    const { plan } = one,
      gone = () => standing.get(plan.id) !== one || (!first && !close.has(plan.id)),
      paint = cold(plan.x, plan.z) ? chill : material,
      shared = { cloth: [], leaves: [], water: [], plain: [] };
    let seed = plan.land * 31 + 7;
    for (const lot of lotsOf(plan)) {
      const y = Object.assign(new Yard(++seed), { land: plan.kind, cold: paint === chill, still: true,
        lean: means.plain ? 0.5 : 1 });
      for (const draw of lot.draw) {
        draw(y);
        yield;
        if (gone()) return;
      }
      const mesh = y.mesh(paint);
      yield;
      yield* weld(mesh.geometry);
      yield;
      if (gone()) return mesh.geometry.dispose();
      const plain = yield* bodies(mesh, full);
      if (first && !lot.inside) shared.plain.push([plain, lot]);
      if (gone()) return mesh.geometry.dispose();
      if (first) light(one, y, lot);
      if (!full) {
        mesh.geometry.dispose();
        continue;
      }
      one.ours.push(slim(mesh.geometry));
      mesh.position.set(lot.x, lot.y, lot.z);
      Object.assign(mesh.userData, { share: 'towns', lot });
      // Nobody has said yet which of its bodies it wears, so it waits for the next picture.
      mesh.visible = mesh.castShadow = false;
      mesh.updateMatrixWorld();
      one.lots.push(mesh);
      one.fresh.push(mesh);
      one.root.add(mesh);
      if (y.cloth) shared.cloth.push([hang(y.cloth, paints.cloth).geometry, lot]);
      if (y.canopy) shared.leaves.push([y.canopy.mesh(paints.leaves).geometry, lot]);
      if (y.liquids.length) shared.water.push([pour(y.liquids, paints.water).geometry, lot]);
      yield;
      // Never build faster than the card is fed (see send). Behind the curtain no picture is drawn and nothing
      // is sent, so the patience has an end.
      for (let k = 0; k < 3 && one.fresh.length > 2; k++) yield LATER;
      if (gone()) return;
    }
    for (const key of ['cloth', 'leaves', 'water']) {
      if (!shared[key].length) continue;
      const mesh = new T.Mesh(handOver(merged(shared[key], plan)), paints[key]);
      one.ours.push(mesh.geometry);
      mesh.position.set(plan.x, plan.y, plan.z);
      mesh.receiveShadow = true;
      if (key === 'water') mesh.renderOrder = 1;
      mesh.userData.share = 'towns';
      mesh.visible = false;
      one[key] = mesh;
      one.fresh.push(mesh);
      one.root.add(mesh);
      yield;
      if (gone()) return;
    }
    one.whole = full;
    if (!first) return;
    const simple = merged(shared.plain, plan),
      all = simple.index.array;
    one.ranges = [[0, all.length]];
    if (dim) {
      const few = yield* large(simple, 0, all.length, crude, true);
      if (gone()) return simple.dispose();
      one.ranges.push([all.length, few.length]);
      simple.setIndex([...all, ...few]);
    }
    const body = new T.Mesh(slim(simple), paint);
    one.own.push(body.geometry);
    body.position.set(plan.x, plan.y, plan.z);
    body.receiveShadow = true;
    body.visible = false;
    body.userData.share = 'towns';
    one.afar = body;
    one.root.add(body);
    yield;
    if (gone()) return;
    if (plan.trees) flora?.add('village ' + plan.id, new Float32Array(plan.trees.flatMap(([kind, x, z,
      scale, yaw, y]) =>
      [PLANT[kind] ?? kind, x, y, z, scale, yaw, packTint(1, 1, 1), packLean(0, 0)])));
    one.done = true;
  }
  // Lays the plainer bodies of a lot behind the faces it has, and answers the plainest as a shape of its own.
  // Without `full` nobody will wear the others, and the plainest is all that is made.
  function* bodies(mesh, full) {
    let g = mesh.geometry;
    const { fine, slim: thin, loose, under, walls, last } = mesh.userData.parts,
      body = fine + thin,
      roof = body + loose,
      end = roof + under + walls,
      whole = g.index.array,
      fourth = yield* plainer(g, steps[1], body, [roof, under]);
    if (!full) {
      fourth.push(...(yield* large(g, fine, body, slender[1])));
      yield;
      return bodyOf(g, fourth);
    }
    const third = yield* plainer(g, steps[0], body),
      // The boards of the roofs stay whole in what throws the shadow, or the sun would shine in at the ridge.
      cast = yield* plainer({ ...g, index: { array: whole.subarray(0, end) } }, steps[2], body, [roof,
        under]),
      beams = [];
    for (const size of slender) beams.push(yield* large(g, fine, body, size));
    for (let i = roof; i < roof + under; i++) cast.push(whole[i]);
    third.push(...beams[0]);
    fourth.push(...beams[1]);
    // A phone never comes to see the trimmings, and of slender parts what is large enough.
    const first = tiny ? [...(yield* large(g, fine, body, tiny)), ...whole.subarray(body)] : whole,
      lists = [first, third, fourth, cast],
      from = [0];
    for (const list of lists) from.push(from.at(-1) + list.length);
    const all = new Uint32Array(from.at(-1));
    for (let k = 0; k < lists.length; k++) all.set(lists[k], from[k]);
    yield;
    const plain = bodyOf(g, fourth);
    if (tiny) {
      g.dispose();
      g = mesh.geometry = bodyOf(g, all);
    } else g.setIndex(new T.BufferAttribute(all, 1));
    g.computeBoundingSphere();
    const some = tiny ? [0, first.length] : [fine, whole.length - fine],
      ranges = [tiny ? some : [0, end], some, [from[1], third.length], [from[2], fourth.length]];
    let worn = 0;
    const wear = (k) => g.setDrawRange(...ranges[(worn = k)]);
    Object.assign(mesh.userData, { wear, costs: ranges.map(([, count]) => count / 3),
      shadow: cast.length / 3 });
    // three.js calls this for the shadow alone.
    const shadow = [from[3], cast.length];
    mesh.onBeforeShadow = () => g.setDrawRange(...shadow);
    // What masonry.js hangs on the mesh still holds its first, great shape, and here nobody asks for it.
    delete mesh.userData.simplify;
    mesh.onAfterShadow = () => wear(worn);
    yield;
    return plain;
  }
  // Lamps, fires and smoke, in metres of the world.
  function light(one, y, { x, y: h, z }) {
    const move = (p) => p.clone().add(eye.set(x, h, z)),
      all = {
        lights: y.lights.map(([a, b, c, tint]) => [a + x, b + h, c + z, tint]),
        fires: y.fires.map((f) => ({ ...f, x: f.x + x, y: f.y + h, z: f.z + z })),
        smokes: y.smokes.map(move), sparks: y.sparks.map(move),
      };
    for (const key in all) {
      one.hearths[key]?.push(...all[key]);
      hearths[key]?.push(...all[key]);
    }
  }
  function drop(id) {
    const one = standing.get(id);
    if (!one) return;
    standing.delete(id);
    scene.remove(one.root);
    for (const geometry of [...one.own, ...one.ours]) geometry.dispose();
    for (const [key, list] of Object.entries(one.hearths)) {
      const gone = new Set(list),
        left = hearths[key].filter((q) => !gone.has(q));
      hearths[key].length = 0;
      for (const q of left) hearths[key].push(q);
    }
    if (one.done && one.plan.trees) flora?.drop('village ' + id);
  }
  // The houses go, and the simple body stays.
  function strip(one) {
    for (const mesh of [...one.lots, one.cloth, one.leaves, one.water]) if (mesh) one.root.remove(mesh);
    for (const geometry of one.ours) geometry.dispose();
    one.lots.length = one.ours.length = one.fresh.length = 0;
    one.cloth = one.leaves = one.water = null;
    one.whole = false;
  }
  // three.js sends a shape to the card when it is drawn for the first time. Until then a house that nobody has
  // come near would lie in the memory of the page, and all houses would be sent in one frame when somebody
  // rides in. So they go one after the other, each drawn once without a single face.
  const waits = ({ geometry }) => geometry.index.array.length > 0;
  function send() {
    for (const { root, fresh } of standing.values()) {
      while (fresh.length && !waits(fresh[0])) fresh.shift();
      const [mesh] = fresh;
      if (!mesh || !root.visible) continue;
      mesh.visible = true;
      mesh.frustumCulled = mesh.castShadow = false;
      mesh.geometry.setDrawRange(0, 0);
      sending = mesh;
      return;
    }
  }
  function update(camera, hero, time) {
    if (sending) {
      sending.frustumCulled = true;
      sending.geometry.setDrawRange(0, Infinity);
      sending = null;
    }
    clock.value = time;
    sight.value = Math.hypot(camera.position.x - hero.x, camera.position.z - hero.z) + 1;
    const { x, y, z } = camera.position;
    view.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    let much = 0,
      draws = 0;
    shown.length = 0;
    for (const one of standing.values()) {
      const { plan, afar } = one,
        away = Math.hypot(x - plan.x, z - plan.z),
        high = Math.max(0, y - plan.y),
        // As long as houses are missing, the simple body stands for them.
        simple = (afar && !one.whole) || Math.hypot(Math.max(0, away - plan.r), high) > beyond - plan.r;
      one.root.visible = away < GONE;
      if (!one.root.visible) continue;
      if (afar) {
        afar.visible = simple;
        afar.geometry.setDrawRange(...one.ranges[dim && away > dim ? 1 : 0]);
      }
      if (simple) draws++;
      for (const key of ['cloth', 'leaves', 'water']) if (one[key]) {
        one[key].visible = !simple;
        if (simple) continue;
        much += one[key].geometry.index.count / 3;
        draws++;
      }
      const { lots } = one;
      for (const { userData, position, geometry } of lots)
        userData.gap = eye.copy(geometry.boundingSphere.center).add(position).distanceTo(camera.position)
          - geometry.boundingSphere.radius;
      lots.sort((a, b) => a.userData.gap - b.userData.gap).forEach((mesh, k) => {
        const { lot, gap, wear } = mesh.userData,
          d = camera.position.distanceTo(mesh.position);
        mesh.visible = !simple && d < (lot.near ?? GONE);
        mesh.castShadow = !lot.inside && k < dark && d < shade;
        const body = ranges.findLastIndex((r) => gap > (lot.inside ? r / 3 : r)) + 1;
        mesh.userData.body = k < most || lot.inside ? body : Math.max(body, means.plain ? 2 : 1);
        wear(mesh.userData.body);
        if (!mesh.visible) return;
        if (mesh.castShadow) {
          much += mesh.userData.shadow;
          draws++;
        }
        if (!view.intersectsObject(mesh)) return;
        much += mesh.userData.costs[mesh.userData.body];
        shown.push(mesh);
      });
    }
    save(much, draws + shown.length);
    pets(hero, time);
    send();
  }
  // The farthest lots wear their plainest body, and then throw no shadow, until the picture is within its share.
  function save(much, draws) {
    if (much <= purse && draws <= strokes) return;
    shown.sort((a, b) => b.userData.gap - a.userData.gap);
    for (const { userData: u } of shown) for (; u.body < 3 && much > purse; u.wear(++u.body))
      much += u.costs[u.body + 1] - u.costs[u.body];
    for (const mesh of shown) if ((much > purse || draws > strokes) && mesh.castShadow) {
      mesh.castShadow = false;
      much -= mesh.userData.shadow;
      draws--;
    }
  }
  return { raise, sketch, houses, drop, update, standing };
}

// One corner in five of a yard is the very same as another: the tip of a leaf, the rim of a stone. Each is kept
// once.
function* weld(g) {
  const lists = Object.entries(g.attributes).map(([name, a]) => ({ name, a, wide: a.itemSize,
      bits: new Int32Array(a.array.buffer, a.array.byteOffset, a.array.length) })),
    { count } = g.attributes.position,
    // Found by a number made of all its parts, and then compared part by part.
    slots = new Int32Array(1 << (33 - Math.clz32(count))).fill(-1),
    own = new Uint32Array(count),
    from = new Uint32Array(count),
    same = (i, j) => lists.every(({ bits, wide }) => {
      for (let k = 0; k < wide; k++) if (bits[i * wide + k] !== bits[j * wide + k]) return false;
      return true;
    });
  let kept = 0;
  for (let i = 0; i < count; i++) {
    let slot = 0;
    for (const { bits, wide } of lists)
      for (let k = i * wide; k < (i + 1) * wide; k++)
        slot = Math.imul(slot ^ bits[k], 0x01000193) ^ (slot >>> 15);
    slot &= slots.length - 1;
    while (slots[slot] >= 0 && !same(from[slots[slot]], i)) slot = (slot + 1) & (slots.length - 1);
    if (slots[slot] < 0) {
      slots[slot] = kept;
      from[kept++] = i;
    }
    own[i] = slots[slot];
    if (i % 8192 === 8191) yield;
  }
  for (const { name, a, wide } of lists) {
    const list = new a.array.constructor(kept * wide);
    for (let i = 0; i < kept; i++) for (let k = 0; k < wide; k++) list[i * wide + k] = a.array[from[i] * wide + k];
    g.setAttribute(name, new T.BufferAttribute(list, wide));
  }
  const { array } = g.index;
  for (let i = 0; i < array.length; i++) array[i] = own[array[i]];
}
// Many shapes as one, each moved from its lot to the middle of the village.
function merged(parts, { x, y, z }) {
  const out = new T.BufferGeometry(),
    [first] = parts[0],
    total = parts.reduce((n, [g]) => n + g.attributes.position.count, 0),
    index = [];
  for (const [name, { itemSize }] of Object.entries(first.attributes)) {
    const list = new Float32Array(total * itemSize);
    let at = 0;
    for (const [g, lot] of parts) {
      const { array } = g.attributes[name];
      list.set(array, at);
      if (name === 'position') for (let i = at; i < at + array.length; i += 3) {
        list[i] += lot.x - x;
        list[i + 1] += lot.y - y;
        list[i + 2] += lot.z - z;
      }
      at += array.length;
    }
    out.setAttribute(name, new T.BufferAttribute(list, itemSize));
  }
  let from = 0;
  for (const [g] of parts) {
    for (const i of g.index.array) index.push(i + from);
    from += g.attributes.position.count;
  }
  out.setIndex(index);
  out.computeBoundingSphere();
  return out;
}
