// Small scenes beside the way: a cart that lost its wheel, a grave with fresh flowers. The stage is handed
// the plans and the hands that draw them (works/scenes.js) and knows none by name. A scene is one mesh in the
// shared scenery material, so it costs one draw; its lamps, fires and smoke go into the lists that camp.js
// tends, and everything raised here can be dropped again without a trace.
import * as T from '../lib/three.module.min.js';
import { compact } from '../foliage.js';
import { Yard } from '../masonry.js';
import { bodies } from './lighter.js';

const empty = () => ({ lights: [], fires: [], smokes: [], sparks: [] });
// Metres: within `small` a scene casts a shadow and shows its trimmings, and beyond `gone`
// nothing of it is drawn. On a phone the trimmings are smaller than a point sooner.
const small = compact ? 34 : 48,
  gone = compact ? 230 : 280;

// height(x, z) is the land under foot. grow(id, rows) is asked for the trees and bushes of a scene, as rows
// of [kind, x, y, z, scale, yaw], and fell(id) takes them away.
// `chill` is the same material with snow on it, for places that are cold, and `winter` tells what grows there
// in place of a tree: { hazel: 'juniper' }.
export function makeScenes(scene,
  { material, chill = material, height, plans, drawn, winter = {}, grow, fell, hearths = empty() }) {
  const standing = new Map();
  // place = { id, plan, x, z, yaw, y?, level?, land, seed, cold?, more?, trees?, thrift? }: `land` is a kind of the
  // palette, `level` the water beside it, `cold` tells that snow lies here. What is `counted` among others (sparing)
  // is seen from the next update on. `more` are things that this one has besides those of its plan, and `trees`
  // stand in place of the trees of the plan. `thrift` is that of lighter.js.
  function* raise(place) {
    const plan = plans[place.plan];
    if (!plan || standing.has(place.id) || (plan.leans && !grow)) return;
    const { x, z, yaw = 0, land = 'hearthvale' } = place,
      y = place.y ?? height(x, z),
      [c, s] = [Math.cos(yaw), Math.sin(yaw)],
      out = (a, b) => [x + a * c + b * s, z + b * c - a * s],
      lie = (a, b) => height(...out(a, b)) - y,
      one = { place, mesh: null, body: null, kept: empty() },
      yard = new Yard(place.seed ?? 7);
    standing.set(place.id, one);
    Object.assign(yard, { land, cold: place.cold });
    // Every thing stands on the ground of its own spot, and knows the ground round it.
    for (const [kind, a, b, turn = 0, told = {}, how = {}] of [...plan.things, ...(place.more ?? [])]) {
      const { up = 0, pitch = 0, roll = 0, size = 1, wet } = how,
        foot = (wet ? (place.level ?? y) - y : lie(a, b)) + up,
        [p, q] = [Math.cos(turn), Math.sin(turn)];
      yard.ground = (m, n) => (lie(a + (m * p + n * q) * size, b + (n * p - m * q) * size) - foot) / size;
      yard.level = ((place.level ?? y) - y - foot) / size;
      // The lens looks past all of it: nothing out here makes it come closer but the circles of the rules.
      yard.at(a, foot, b, turn, () => yard.lightly(() => drawn[kind](yard, told)), size, pitch, roll);
      yield;
      // Somebody may have dropped the scene while it was still being built.
      if (standing.get(place.id) !== one) return;
    }
    const mesh = yard.mesh(place.cold ? chill : material);
    one.body = yield* bodies(mesh, place.thrift);
    if (standing.get(place.id) !== one) return one.body.dispose();
    one.mesh = mesh;
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    mesh.name = place.plan;
    mesh.userData.share = 'scenes';
    mesh.visible = !place.counted;
    mesh.updateMatrixWorld();
    const far = (p) => p.clone().applyMatrix4(mesh.matrixWorld);
    one.kept.lights = yard.lights.map(([a, b, d, tint]) => {
      const [m, n] = out(a, d);
      return [m, y + b, n, tint];
    });
    one.kept.fires = yard.fires.map((f) => {
      const [m, n] = out(f.x, f.z);
      return { ...f, x: m, y: y + f.y, z: n };
    });
    one.kept.smokes = yard.smokes.map(far);
    one.kept.sparks = yard.sparks.map(far);
    for (const key in one.kept) hearths[key]?.push(...one.kept[key]);
    scene.add(mesh);
    const trees = place.trees ?? plan.trees;
    if (grow && trees?.length)
      grow(place.id, trees.map(([kind, a, b, scale = 1, turn = 0]) => {
        const [m, n] = out(a, b);
        return [place.cold ? winter[kind] ?? kind : kind, m, height(m, n), n, scale, turn + yaw];
      }));
  }
  function drop(id) {
    const one = standing.get(id);
    if (!one) return;
    standing.delete(id);
    if (!one.mesh) return;
    scene.remove(one.mesh);
    one.body.dispose();
    for (const key in one.kept) {
      const list = hearths[key];
      for (const lamp of one.kept[key]) if (list?.includes(lamp)) list.splice(list.indexOf(lamp), 1);
    }
    fell?.(id);
  }
  const eye = new T.Vector3();
  function update(camera) {
    for (const { mesh, body } of standing.values()) {
      if (!mesh) continue;
      const away = camera.position.distanceTo(mesh.position);
      mesh.visible = away < gone;
      mesh.castShadow = away < small;
      body.wear(away);
      // A piece leaves out its trimmings by its own measure, seen from where it was carved.
      mesh.userData.simplify(mesh.worldToLocal(eye.copy(camera.position)), small);
    }
  }
  return { raise, drop, update, standing };
}

// Scenes and bridges share so many draws of a picture. Where there would be more, whatever looks smallest stays out of
// it, and a shadow counts as half as large as what throws it. `stands` are the lists of both.
const MOST = 10,
  view = new T.Frustum(),
  seen = new T.Matrix4(),
  shown = [];
export function sparing(camera, ...stands) {
  view.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  shown.length = 0;
  for (const standing of stands) for (const { mesh } of standing?.values() ?? []) if (mesh?.visible) {
    if (view.intersectsObject(mesh)) shown.push([mesh, 'visible']);
    if (mesh.castShadow) shown.push([mesh, 'castShadow']);
  }
  if (shown.length <= MOST) return;
  for (const one of shown) {
    const [mesh, part] = one;
    one.push(camera.position.distanceTo(mesh.position) / mesh.geometry.boundingSphere.radius
      * (part === 'visible' ? 1 : 2));
  }
  shown.sort((a, b) => a[2] - b[2]);
  for (const [mesh, part] of shown.splice(MOST)) mesh[part] = false;
}
