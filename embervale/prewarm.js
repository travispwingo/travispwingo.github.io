import * as T from './lib/three.module.min.js';
import { beginPelts, peltWork } from './pelt.js';
import { beginWardrobe } from './wardrobe.js';
import { beginSkins, skinWork } from './monsterhide.js';
import { foliageWork } from './foliage.js';
import { materialWork } from './paint.js';
import { dressed } from './veil.js';
import { foresee, company } from './view.js';
import { dressing } from './trim.js';
import { screenIcons } from './bars.js';
import { art } from './icons.js';
import { atLeisure, gap, lull } from './steps.js';

// Mix paint and carve bodies before anyone walks into view. Work happens in the gaps between frames, one small job
// at a time. Everything is cached by the modules themselves, so a figure met early is simply finished on the spot.
function* each(jobs) {
  for (const job of jobs) {
    job();
    yield;
  }
}
// The painters begin at the first word. What nobody wears in a town comes last.
export function mix() {
  beginWardrobe();
  beginPelts();
  beginSkins();
}
// The coats of tame and wild animals, and the skins of monsters.
export const coats = peltWork;
export const skins = skinWork;
// The pictures around the screen of this hero.
export function* interfaceWork(p) {
  yield* dressing();
  yield* each(screenIcons(p).map((id) => () => art(id)));
}
// Paint that every journey needs, the land of this hero and the bodies of those who stand where he is. All of
// it can be made while the player is still in the menu.
export function* rehearsal(p) {
  // His land is begun first, for most of it is made beside the page.
  foresee(p);
  yield* interfaceWork(p);
  yield* materialWork();
  yield* foliageWork();
  yield* coats();
  yield* skins();
  yield* foresee(p);
  yield* company(p);
}
// Three.js has a wait of its own, but that one goes on asking a renderer that has been thrown away. All are asked
// each time: an answer comes one turn after its question, and one by one they would take a second.
async function linked(renderer, materials, signal) {
  const busy = (m) => renderer.properties.get(m).currentProgram?.isReady() === false;
  let left = [...materials].filter(busy);
  while (!signal.aborted && left.length) {
    await new Promise((resolve) => setTimeout(resolve, 4));
    left = left.filter(busy);
  }
}
// Make the shaders of everything in the scene and of `more`, off to the side, without holding up the page.
export async function compiled(more, { renderer, camera, scene, signal }) {
  scene.add(more);
  const materials = begin(renderer, scene, camera);
  more.removeFromParent();
  await linked(renderer, materials, signal);
}
// The same without waiting. Answers the materials.
export function begin(renderer, scene, camera) {
  // The world is drawn into a texture, and shaders for that differ from those that draw straight to the page.
  const target = new T.WebGLRenderTarget(1, 1),
    before = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  const materials = renderer.compile(scene, camera);
  renderer.setRenderTarget(before);
  target.dispose();
  return materials;
}
// The card needs a shader for every way of throwing a shadow: alone, as one of many or on bones; from the backs of the
// faces or from both sides; bare, painted or with holes in the paint. three.js looks for one only where the next in
// line is of another kind than the last, so here they stand in a row, one corner each, and none comes late. Their
// place is behind the lens, where the sun sees them and nobody else.
export function shades(at) {
  const row = new T.Group(),
    corner = new T.BufferGeometry(),
    map = new T.DataTexture(new Uint8Array(4), 1, 1),
    skeleton = new T.Skeleton([new T.Bone()]);
  corner.setAttribute('position', new T.BufferAttribute(new Float32Array(9), 3));
  corner.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(12), 4));
  corner.setAttribute('skinWeight', new T.BufferAttribute(new Float32Array(12).map((_, i) => Number(i % 4 === 0)), 4));
  for (const [side, paint = null, alphaTest = 0] of [
    [T.FrontSide], [T.DoubleSide], [T.FrontSide, map], [T.DoubleSide, map], [T.DoubleSide, map, 0.5],
  ]) {
    const stuff = new T.MeshBasicMaterial({ side, map: paint, alphaTest }),
      many = new T.InstancedMesh(corner, stuff, 1),
      boned = new T.SkinnedMesh(corner, stuff);
    many.setMatrixAt(0, new T.Matrix4());
    boned.bind(skeleton, new T.Matrix4().setPosition(at));
    row.add(new T.Mesh(corner, stuff), many, boned);
  }
  for (const mesh of row.children) Object.assign(mesh, { castShadow: true, userData: { shade: true } });
  row.position.copy(at);
  return row;
}
// `bodies` is a list of functions that each build one figure, the most urgent first. `remember` hears of each
// part, because whatever the renderer has seen it holds on to until somebody disposes of it.
export async function prewarm(bodies, { renderer, camera, scene, signal, remember }) {
  const target = new T.WebGLRenderTarget(1, 1);
  for (const wait of skins()) await (wait ?? gap());
  for (const build of bodies) {
    if (build.steps) await atLeisure(build.steps(), () => !signal.aborted, 2);
    await lull();
    if (signal.aborted) break;
    const stand = new T.Group(),
      body = build();
    await gap();
    if (signal.aborted) break;
    // Once as they are, and once as glass, for when they get in the way of the lens.
    stand.add(body, dressed(body));
    stand.traverse(remember);
    const before = renderer.getRenderTarget();
    renderer.setRenderTarget(target);
    const materials = renderer.compile(stand, camera, scene);
    renderer.setRenderTarget(before);
    await linked(renderer, materials, signal);
  }
  target.dispose();
}
