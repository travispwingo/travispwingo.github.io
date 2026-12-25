// The page begins here with the wide land: it tells the game who can raise it. Nothing is fetched before the
// game asks (raising.js), save for the worker: once the menu stands he reads what he has to know, so that he can
// begin with the first word. Whoever has to save on data is spared that.
import { offer } from '../raising.js';

const idle = globalThis.requestIdleCallback ?? ((fn) => setTimeout(fn, 200));
if (!navigator.connection?.saveData)
  addEventListener('load', () => idle(async () => (await import('./worker.js')).rest()), { once: true });

offer(async () => {
  const [{ SIGHT }, { seedbed }, { openCountry }, { MEANS }, { compact }] = await Promise.all([
      import('./far.js'), import('./seedbed.js'), import('./country.js'), import('./means.js'),
      import('../foliage.js'),
    ]),
    means = compact ? MEANS.phone : MEANS.laptop;
  return {
    seedbed,
    *openCountry(scene, renderer, tools) {
      return { ...(yield* openCountry(scene, renderer, { ...tools, means })), SIGHT };
    },
  };
});
