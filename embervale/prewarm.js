import * as T from './lib/three.module.min.js';
import { peltWork } from './pelt.js';
import { pigmentWork } from './monsterpaint.js';

// Mix paint and carve bodies before anyone walks into view. Work happens in the gaps between frames, one small job
// at a time. Everything is cached by the modules themselves, so a figure met early is simply finished on the spot.
const gap = () =>
  new Promise((resolve) => {
    if (globalThis.requestIdleCallback) requestIdleCallback(resolve, { timeout: 250 });
    else setTimeout(resolve, 30);
  });
// `bodies` is a list of functions that each build one figure, the most urgent first.
export async function prewarm(bodies, { renderer, camera, scene, signal }) {
  // The world is drawn into a texture, and shaders for that differ from those that draw straight to the page.
  const target = new T.WebGLRenderTarget(1, 1);
  const jobs = [
    ...peltWork(),
    ...pigmentWork(),
    ...bodies.map((build) => () => {
      const stand = new T.Group();
      stand.add(build());
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      const ready = renderer.compileAsync(stand, camera, scene);
      renderer.setRenderTarget(before);
      return ready;
    }),
  ];
  for (const job of jobs) {
    await gap();
    if (signal.aborted) break;
    await job();
  }
  target.dispose();
}
