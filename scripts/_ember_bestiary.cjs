// Contact sheet of actual in-game meshes under identical light. Uses the live local build.
const { chromium } = require('playwright');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const assert = require('node:assert/strict');
const lineup = process.argv.includes('--lineup');
const heroes = lineup || process.argv.includes('--heroes');
async function render(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto((process.env.BASE_URL || 'http://127.0.0.1:4012') + '/embervale/');
  const drawn = await page.evaluate(
    async ([heroes, lineup]) => {
      const T = await import('./lib/three.module.min.js');
      // Coats sample the gallery, which the game opens at its menu.
      await (await import('./gallery.js')).openGallery();
      const { animal, kinds } = await import('./creatures.js');
      const { animate, blob, person } = await import('./models.js');
      const { races, classes } = await import('./realm.js');
      const names = lineup
        ? races.flatMap(([name]) => classes.map(([job]) => name + ' · ' + job))
        : heroes
          ? races.map((r) => r[0])
          : kinds;
      const renderer = new T.WebGLRenderer({ antialias: true });
      renderer.toneMapping = T.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.13;
      const [width, height] = heroes ? [640, 1060] : [512, 416];
      renderer.setSize(width, height);
      const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 40);
      const sheet = document.createElement('section');
      sheet.style.cssText =
        'position:fixed;inset:0;z-index:500;display:grid;grid-template-columns:repeat(6,1fr);background:#1b243a;gap:1px';
      document.body.append(sheet);
      if (heroes) sheet.style.gridTemplateColumns = 'repeat(4,1fr)';
      for (const n of names) {
        const scene = new T.Scene();
        scene.background = new T.Color(0x111929);
        const sun = new T.DirectionalLight(0xffdbab, 3.4);
        sun.position.set(2, 6, 3);
        const rim = new T.DirectionalLight(0x74baff, 3.8);
        rim.position.set(-4, 3, -4);
        const index = names.indexOf(n),
          race = lineup ? Math.floor(index / classes.length) : index;
        const creature = heroes
          ? person(race, lineup ? index % classes.length : [0, 1, 0, 3][race])
          : animal(n);
        scene.add(creature, sun, rim, new T.HemisphereLight(0xfff4df, 0x826ba4, 1.48), blob(2));
        animate(creature, 0.1, false);
        // A pose is only measured rightly once every bone knows where it stands.
        creature.updateMatrixWorld(true);
        const bounds = new T.Box3().setFromObject(creature, true),
          size = bounds.getSize(new T.Vector3()),
          center = bounds.getCenter(new T.Vector3());
        const span = heroes
          ? Math.max(size.y * 1.12, ((size.x * height) / width) * 1.05)
          : Math.max(size.y * 1.24, ((size.x * 0.63 + size.z * 0.79) * height * 1.06) / width);
        if (!Number.isFinite(span) || span <= 0) throw Error('Invalid bounds for ' + n);
        camera.zoom = 2 / span;
        camera.left = -width / height;
        camera.right = -camera.left;
        if (heroes) camera.position.set(-1.4, center.y + 0.38, 8);
        else camera.position.set(6, center.y + 2.35, 4.8);
        camera.lookAt(center);
        camera.updateProjectionMatrix();
        renderer.render(scene, camera);
        const box = document.createElement('div');
        box.style.cssText =
          'display:grid;place-items:center;background:#111929;font:17px Cinzel;color:#ffe0a2;padding-bottom:14px';
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        canvas.style.width = '100%';
        canvas.getContext('2d').drawImage(renderer.domElement, 0, 0);
        box.append(canvas, n);
        sheet.append(box);
      }
      return names.length;
    },
    [heroes, lineup],
  );
  assert.equal(drawn, lineup ? 16 : heroes ? 4 : 31);
  assert.deepEqual(errors, []);
  const path = join(
    tmpdir(),
    lineup ? 'ember-lineup.png' : heroes ? 'ember-heroes.png' : 'ember-bestiary.png',
  );
  await page.screenshot({ path });
  console.log('Rendered', drawn, 'models to', path);
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    await render(
      await browser.newPage({
        viewport: lineup ? { width: 940, height: 1720 } : { width: 1400, height: heroes ? 647 : 1362 },
      }),
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
