import * as T from './lib/three.module.min.js';
import { peltWork } from './pelt.js';
import { pigmentWork } from './monsterpaint.js';
import { foliageWork } from './foliage.js';
import { materialWork } from './paint.js';
import { dressed } from './veil.js';
import { createWorld } from './realm.js';
import { crowd, foresee } from './view.js';
import { dressing } from './trim.js';
import { screenIcons } from './bars.js';
import { art } from './icons.js';

// Mix paint and carve bodies before anyone walks into view. Work happens in the gaps between frames, one small job
// at a time. Everything is cached by the modules themselves, so a figure met early is simply finished on the spot.
const gap = () =>
  new Promise((resolve) => {
    if (globalThis.requestIdleCallback) requestIdleCallback(resolve, { timeout: 250 });
    else setTimeout(resolve, 30);
  });
function* each(jobs) {
  for (const job of jobs) {
    job();
    yield;
  }
}
// The coats of tame and wild animals, and the skins of monsters.
export const coats = () => each(peltWork());
export const skins = () => each(pigmentWork());
// The pictures around the screen of this hero.
export function* interfaceWork(p) {
  yield* dressing();
  yield* each(screenIcons(p).map((id) => () => art(id)));
}
// Paint that every journey needs, the land of this hero and the bodies of those who stand where he is. All of
// it can be made while the player is still in the menu.
export function* rehearsal(p) {
  yield* interfaceWork(p);
  yield* materialWork();
  yield* foliageWork();
  yield* coats();
  yield* skins();
  yield* foresee(p);
  yield* each(crowd(p, createWorld(p.seed).entities).slice(0, 24));
}
// Three.js has a wait of its own, but that one goes on asking a renderer that has been thrown away.
async function linked(renderer, materials, signal) {
  const busy = (m) => renderer.properties.get(m).currentProgram?.isReady() === false;
  while (!signal.aborted && [...materials].some(busy)) await new Promise((resolve) => setTimeout(resolve, 10));
}
// Make the shaders of everything in the scene and of `more`, off to the side, without holding up the page.
export async function compiled(more, { renderer, camera, scene, signal }) {
  // The world is drawn into a texture, and shaders for that differ from those that draw straight to the page.
  const target = new T.WebGLRenderTarget(1, 1),
    before = renderer.getRenderTarget();
  scene.add(more);
  renderer.setRenderTarget(target);
  const materials = renderer.compile(scene, camera);
  renderer.setRenderTarget(before);
  more.removeFromParent();
  await linked(renderer, materials, signal);
  target.dispose();
}
// `bodies` is a list of functions that each build one figure, the most urgent first. `remember` hears of each
// part, because whatever the renderer has seen it holds on to until somebody disposes of it.
export async function prewarm(bodies, { renderer, camera, scene, signal, remember }) {
  const target = new T.WebGLRenderTarget(1, 1);
  for (const _ of skins()) await gap();
  for (const build of bodies) {
    await gap();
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
