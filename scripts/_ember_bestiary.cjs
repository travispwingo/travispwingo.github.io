// Contact sheet of actual in-game meshes under identical light. Uses the live local build.
const { chromium } = require('playwright');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const assert = require('node:assert/strict');
async function render(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto((process.env.BASE_URL || 'http://127.0.0.1:4012') + '/embervale/');
  const drawn = await page.evaluate(async () => {
    const T = await import('./lib/three.module.min.js');
    const { animal } = await import('./creatures.js');
    const { animate, blob } = await import('./models.js');
    const { mounts, petKinds, zones } = await import('./realm.js');
    const names = [...zones.map((z) => z.beast), ...petKinds, ...mounts, 'Skywing'];
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.setSize(512, 416);
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 40);
    const sheet = document.createElement('section');
    sheet.style.cssText =
      'position:fixed;inset:0;z-index:500;display:grid;grid-template-columns:repeat(5,1fr);background:#1b243a;gap:1px';
    document.body.append(sheet);
    for (const n of names) {
      const scene = new T.Scene();
      scene.background = new T.Color(0x111929);
      const sun = new T.DirectionalLight(0xffdbab, 3.4);
      sun.position.set(2, 6, 3);
      const rim = new T.DirectionalLight(0x74baff, 3.8);
      rim.position.set(-4, 3, -4);
      const creature = animal(n);
      scene.add(creature, sun, rim, new T.HemisphereLight(0xfff4df, 0x826ba4, 1.48), blob(2));
      animate(creature, 0.1, false);
      const bounds = new T.Box3().setFromObject(creature, true),
        size = bounds.getSize(new T.Vector3()),
        center = bounds.getCenter(new T.Vector3());
      const span = Math.max(size.y * 1.24, size.z * 0.91, size.x * 0.86);
      if (!Number.isFinite(span) || span <= 0) throw Error('Invalid bounds for ' + n);
      camera.zoom = 2 / span;
      camera.left = -512 / 416;
      camera.right = -camera.left;
      camera.position.set(6, center.y + 2.35, 4.8);
      camera.lookAt(center);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      const box = document.createElement('div');
      box.style.cssText =
        'display:grid;place-items:center;background:#111929;font:17px Cinzel;color:#ffe0a2;padding-bottom:14px';
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 416;
      canvas.style.width = '100%';
      canvas.getContext('2d').drawImage(renderer.domElement, 0, 0);
      box.append(canvas, n);
      sheet.append(box);
    }
    return names.length;
  });
  assert.equal(drawn, 15);
  assert.deepEqual(errors, []);
  const path = join(tmpdir(), 'ember-bestiary.png');
  await page.screenshot({ path });
  console.log('Rendered', drawn, 'creatures to', path);
}
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    await render(await browser.newPage({ viewport: { width: 1400, height: 826 } }));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
