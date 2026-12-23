// The person on the stage of the menu. Every race was painted once, as a man or as a woman. The other of the two is
// drawn from the same body that will walk the world, on the same spot, and turns under the mouse.
import { $ } from './ui.js';
import { usually } from './builds.js';

// Is this hero the one from the paintings?
export const painted = (p) => p.woman === usually(p.race);

// `load` fetches the code of the world and mixes the paint, and answers with the studio's module.
export function sitter(load) {
  const figure = $('#figure'),
    canvas = figure.querySelector('canvas'),
    wanted = new WeakMap();
  let faces, now, leave;
  // The model may take a moment to load. Whoever has been chosen by then is the one who counts.
  async function studio() {
    const make = await load();
    return (faces ??= make());
  }
  async function draw(p) {
    figure.classList.add('waiting');
    try {
      const stage = await studio();
      if (now !== p) return;
      figure.classList.replace('waiting', 'drawn');
      const sharp = Math.min(devicePixelRatio, 2);
      canvas.width = canvas.clientWidth * sharp;
      canvas.height = canvas.clientHeight * sharp;
      leave = stage.present(canvas, p, true);
    } catch {
      // Without the model the painting has to do.
      if (now === p) figure.classList.remove('waiting');
    }
  }
  return {
    pose(p) {
      if (now && ['race', 'job', 'woman', 'worn'].every((k) => String(now[k]) === String(p[k]))) return;
      now = p;
      leave?.();
      leave = null;
      figure.dataset.race = p.race;
      figure.style.setProperty('--offset', (p.race * 100) / 3 + '%');
      figure.classList.remove('drawn', 'waiting');
      if (!painted(p)) draw(p);
    },
    // The small round picture of somebody in a list.
    async portrait(el, p) {
      wanted.set(el, p);
      el.classList.toggle('drawn', !painted(p));
      el.style.backgroundImage = '';
      if (painted(p)) return;
      const stage = await studio().catch(() => null);
      // It is painted when its turn comes. By then somebody else may be wanted, or the menu may be gone.
      while (stage && stage === faces && wanted.get(el) === p && el.isConnected) {
        const url = stage.portrait(p);
        if (url) return void (el.style.backgroundImage = 'url(' + url + ')');
        await new Promise((resolve) => setTimeout(resolve, 80));
      }
    },
    // The world has a studio of its own.
    dismiss() {
      leave?.();
      faces?.dispose();
      faces = now = leave = null;
    },
  };
}
