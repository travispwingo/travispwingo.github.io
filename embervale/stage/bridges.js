// The bridges of the open country: each is one mesh of the shared scenery material, raised when the eye comes
// near and taken down again behind it. The plans come from the worker (land/marks.js), the shapes from
// works/bridges.js.
import * as T from '../lib/three.module.min.js';
import { compact } from '../foliage.js';
import { Yard } from '../masonry.js';
import { deckOf, deckUnder } from '../world.js';
import { bodies } from './lighter.js';

// Metres. Where a bridge is raised it is a few pixels high, and the ground there is already fine enough.
const raise = 640,
  leave = 760,
  small = compact ? 42 : 60;

export function makeBridges(scene, { list, build, material, chill = material, queue, cold = () => false,
  hearths = { lights: [], fires: [], smokes: [], sparks: [] } }) {
  const standing = new Map(),
    eye = new T.Vector3();
  let turn = 0;
  function* rise(card, one) {
    const yard = Object.assign(new Yard(900 + card.id), { land: card.land, cold: card.cold });
    for (const _ of build(yard, { ...card, rise: (t) => deckOf(card, t) })) {
      yield;
      // It may have been passed already while it was still being built.
      if (standing.get(card.id) !== one) return;
    }
    const mesh = yard.mesh(cold(card) ? chill : material);
    one.body = yield* bodies(mesh);
    if (standing.get(card.id) !== one) return one.body.dispose();
    one.mesh = mesh;
    mesh.position.set(card.x, card.water, card.z);
    mesh.rotation.y = Math.atan2(-card.s, card.c);
    mesh.name = 'bridge';
    mesh.userData.share = 'scenes';
    mesh.updateMatrixWorld();
    one.lamps = yard.lights.map(([a, b, d, tint]) =>
      [...new T.Vector3(a, b, d).applyMatrix4(mesh.matrixWorld).toArray(), tint]);
    hearths.lights.push(...one.lamps);
    // Seen from the next picture on, when it has been counted among the others.
    mesh.visible = false;
    scene.add(mesh);
  }
  function drop(id) {
    const one = standing.get(id);
    standing.delete(id);
    queue.cancel('bridge ' + id);
    if (!one.mesh) return;
    scene.remove(one.mesh);
    one.body.dispose();
    for (const lamp of one.lamps) hearths.lights.splice(hearths.lights.indexOf(lamp), 1);
  }
  // Only a few are looked after in each frame.
  function update(camera, all = false) {
    const { x, z } = camera.position;
    for (let k = all ? list.length : Math.min(4, list.length); k > 0; k--) {
      const card = list[turn++ % list.length],
        away = Math.hypot(card.x - x, card.z - z);
      if (away > leave && standing.has(card.id)) drop(card.id);
      else if (away < raise && !standing.has(card.id)) {
        const one = { mesh: null, body: null, lamps: [] };
        standing.set(card.id, one);
        queue.push(away < 200 ? 1 : 2, 'bridge ' + card.id, rise(card, one));
      }
    }
    for (const { mesh, body } of standing.values()) {
      if (!mesh) continue;
      const away = camera.position.distanceTo(mesh.position);
      mesh.visible = true;
      mesh.castShadow = away < small + 40;
      body.wear(away);
      mesh.userData.simplify(mesh.worldToLocal(eye.copy(camera.position)), small);
    }
  }
  // How high the deck lies under a place, or null where there is none.
  function deck(x, z) {
    for (const card of list) {
      const y = Math.abs(card.x - x) < 50 && Math.abs(card.z - z) < 50 ? deckUnder(card, x, z) : null;
      if (y !== null) return y;
    }
    return null;
  }
  return { update, deck, standing };
}
