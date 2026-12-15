// Map brightness to the same four LCD shades in both Phaser renderers.
// Applying the palette inside the game avoids SVG filters on mobile canvases.
const shades = [0x122b24, 0x385c42, 0x8ca35c, 0xccdb8a];
const weights = [0.48, 0.46, 0.06];

function tintCanvas(renderer) {
    const ctx = renderer.gameContext;
    const frame = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
    const pixels = frame.data;
    const [r, g, b] = weights;
    for (let i = 0; i < pixels.length; i += 4) {
        const brightness = r * pixels[i] + g * pixels[i + 1] + b * pixels[i + 2];
        const shade = shades[Math.min(3, Math.floor(brightness * 4 / 255))];
        pixels[i] = shade >> 16;
        pixels[i + 1] = (shade >> 8) & 255;
        pixels[i + 2] = shade & 255;
    }
    ctx.putImageData(frame, 0, 0);
}

export function setupPalette(game) {
    const button = document.getElementById('display');
    let mono = false;
    try { mono = localStorage.getItem('mario.palette') === 'lcd'; } catch { /* session only */ }

    if (game.renderer.gl) {
        // Each scene gets a fresh camera on restart. Share the ramp texture
        // across cameras, including the separately rendered HUD.
        let ramp = shades.map(colorStart => ({ colorStart, size: 0.25 }));
        for (const scene of game.scene.scenes) {
            scene.events.on('create', () => {
                const filter = scene.cameras.main.filters.internal.addGradientMap({
                    ramp, colorFactor: weights, unpremultiply: false,
                });
                ramp = filter.ramp;
                filter.active = mono;
                game.events.on('palette', filter.setActive, filter);
                scene.events.once('shutdown', () => game.events.off('palette', filter.setActive, filter));
            });
        }
    } else {
        game.events.on('postrender', renderer => {
            if (mono && renderer) tintCanvas(renderer);
        });
    }

    function update() {
        button.textContent = mono ? 'Mono' : 'Color';
        button.setAttribute('aria-pressed', mono);
        game.events.emit('palette', mono);
    }
    update();
    game.events.on('control', action => {
        if (action !== 'display') return;
        mono = !mono;
        update();
        try { localStorage.setItem('mario.palette', mono ? 'lcd' : 'color'); } catch { /* session only */ }
    });
}
