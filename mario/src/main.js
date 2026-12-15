import Phaser from '../lib/phaser.esm.min.js';

import { VIEW_W, VIEW_H, PHYSICS } from './config.js';
import { setupControls } from './controls.js';
import { applyStoredMute, toggleMute, isMuted } from './audio.js';
import BootScene from './scenes/Boot.js';
import TitleScene from './scenes/Title.js';
import LevelScene from './scenes/Level.js';
import HudScene from './scenes/Hud.js';

const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: VIEW_W,
    height: VIEW_H,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: '#6ec0f8',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: PHYSICS.gravity },
            debug: false,
        },
    },
    scene: [BootScene, TitleScene, LevelScene, HudScene],
});

setupControls(game);
const display = document.getElementById('display');
const sound = document.getElementById('sound');
const full = document.getElementById('full');
full.hidden = !document.fullscreenEnabled;

function palette(lcd) {
    document.body.classList.toggle('lcd', lcd);
    display.textContent = lcd ? 'Mono' : 'Color';
    display.setAttribute('aria-pressed', lcd);
}

let lcd = false;
try { lcd = localStorage.getItem('mario.palette') === 'lcd'; } catch { /* session only */ }
palette(lcd);

function refreshSound() {
    sound.textContent = isMuted() ? 'Sound off' : 'Sound on';
    sound.setAttribute('aria-pressed', !isMuted());
}

game.events.once('ready', () => {
    // Some embedded browser panes load assets but withhold animation frames
    // until focused. Use Phaser's timer loop until the first frame arrives.
    const fallback = window.setTimeout(() => {
        const { raf } = game.loop;
        if (game.loop.frame || !raf.isRunning || document.hidden) return;
        raf.stop();
        raf.start(raf.callback, true, raf.delay);
    }, 800);
    requestAnimationFrame(() => {
        window.clearTimeout(fallback);
        const { raf } = game.loop;
        if (raf.isRunning && raf.isSetTimeOut) {
            raf.stop();
            raf.start(raf.callback, false, raf.delay);
        }
    });
    applyStoredMute(game);
    refreshSound();
    game.events.on('control', action => {
        if (action === 'mute') {
            game.events.emit('mute-changed', toggleMute(game));
            refreshSound();
        }
        if (action === 'display') {
            lcd = !lcd;
            palette(lcd);
            try { localStorage.setItem('mario.palette', lcd ? 'lcd' : 'color'); } catch { /* session only */ }
        }
        if (action === 'full') {
            if (document.fullscreenElement) document.exitFullscreen();
            else document.documentElement.requestFullscreen();
        }
    });
});

// Handy while iterating; harmless in production.
window.game = game;

export default game;
