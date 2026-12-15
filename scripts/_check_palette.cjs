// With Playwright and WebKit installed, run node scripts/_check_palette.cjs.
// Serve the working tree directly to a disposable browser without a local server.
const assert = require('node:assert/strict');
const path = require('node:path');
const { webkit } = require('playwright');

async function check(browser, webgl) {
    const page = await browser.newPage({
        viewport: { width: 402, height: 874 }, isMobile: true, hasTouch: true,
    });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    if (!webgl) await page.addInitScript(() => {
        const getContext = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type, ...args) {
            return type.includes('webgl') ? null : getContext.call(this, type, ...args);
        };
    });
    await page.route('https://game.test/mario/**', route => {
        const file = new URL(route.request().url()).pathname.slice('/mario/'.length);
        return route.fulfill({ path: path.join(__dirname, '../mario', file || 'index.html') });
    });
    const display = page.locator('#display');
    const waitFor = mode => page.waitForSelector('body[data-mode="' + mode + '"]');
    async function verify(mono) {
        assert.equal(await display.textContent(), mono ? 'Mono' : 'Color');
        assert.equal(await display.getAttribute('aria-pressed'), String(mono));
        // Inspect the composited screen so the test catches a working button
        // paired with a display filter that the browser silently ignores.
        const png = await page.locator('#game canvas').screenshot();
        const coverage = await page.evaluate(async data => {
            const image = new Image();
            image.src = 'data:image/png;base64,' + data;
            await image.decode();
            const canvas = document.createElement('canvas');
            canvas.width = image.width;
            canvas.height = image.height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(image, 0, 0);
            const pixels = ctx.getImageData(0, 0, image.width, image.height).data;
            const palette = new Map([0x122b24, 0x385c42, 0x8ca35c, 0xccdb8a].map(rgb => [rgb, 0]));
            for (let i = 0; i < pixels.length; i += 4) {
                const rgb = pixels[i] << 16 | pixels[i + 1] << 8 | pixels[i + 2];
                if (palette.has(rgb)) palette.set(rgb, palette.get(rgb) + 1);
            }
            return Array.from(palette.values(), n => n / (pixels.length / 4));
        }, png.toString('base64'));
        const fraction = coverage.reduce((a, b) => a + b);
        assert.ok(mono ? fraction > 0.98 && coverage.every(n => n > 0) : fraction < 0.1,
            'Unexpected LCD shade coverage ' + coverage);
    }
    await page.goto('https://game.test/mario/');
    await waitFor('title');
    assert.equal(await page.evaluate(() => !!game.renderer.gl), webgl);
    await verify(false);
    await display.tap();
    await verify(true);
    await page.reload();
    await waitFor('title');
    await verify(true);
    await page.tap('#start');
    await waitFor('playing');
    await page.setViewportSize({ width: 874, height: 402 });
    await verify(true);
    await display.tap();
    await verify(false);
    await page.tap('#start');
    await waitFor('paused');
    await display.tap();
    await verify(true);
    await page.tap('#menu');
    await waitFor('title');
    await verify(true);
    await display.tap();
    await verify(false);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(webgl ? 'WebGL' : 'Canvas', 'palette passed');
}

async function run() {
    const browser = await webkit.launch();
    try {
        await check(browser, true);
        await check(browser, false);
    } finally {
        await browser.close();
    }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
