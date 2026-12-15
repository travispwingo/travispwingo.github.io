import Phaser from '../../lib/phaser.esm.min.js';
import { VIEW_W, VIEW_H } from '../config.js';

export default class HudScene extends Phaser.Scene {
    constructor() {
        super({ key: 'hud', active: false });
    }

    create() {
        this.add.rectangle(0, 0, VIEW_W, 34, 0x13131c).setOrigin(0);
        const label = x => this.add.bitmapText(x, 9, 'smw', '', 14);
        this.scoreText = label(12);
        this.livesText = label(148);
        this.coinText = label(268);
        this.timeText = label(VIEW_W - 12).setOrigin(1, 0);
        this.message = this.add.bitmapText(VIEW_W / 2, 54, 'smw', '', 16)
            .setOrigin(0.5).setAlpha(0);
        this.pauseCard = this.add.container(VIEW_W / 2, VIEW_H / 2, [
            this.add.rectangle(0, 0, 320, 112, 0x13131c).setStrokeStyle(4, 0xffffff),
            this.add.bitmapText(0, -18, 'smw', 'PAUSED', 24).setOrigin(0.5),
            this.add.bitmapText(0, 22, 'smw', 'PRESS START', 14).setOrigin(0.5),
        ]).setVisible(false);
        this.flashMessage(this.level.checkpoint ? 'CHECKPOINT' : this.level.course.name.toUpperCase());
        if (!this.level.index && !this.level.checkpoint) {
            const mobile = document.getElementById('jump').offsetWidth > 0;
            this.time.delayedCall(1600, () => {
                if (!this.level.finishing && !this.level.dying) {
                    this.flashMessage(mobile ? 'HOLD A TO JUMP HIGHER' : 'HOLD Z TO JUMP HIGHER');
                }
            });
        }
    }

    bind(level) {
        this.level = level;
    }

    setPaused(paused) {
        this.pauseCard?.setVisible(paused);
    }

    flashMessage(text) {
        if (!this.message) return;
        this.message.setText(text).setAlpha(1);
        this.tweens.killTweensOf(this.message);
        this.tweens.add({ targets: this.message, alpha: 0, delay: 900, duration: 400 });
    }

    update() {
        const s = this.level.state;
        this.scoreText.setText(String(s.score).padStart(6, '0'));
        this.livesText.setText('LIFE ' + s.lives);
        this.coinText.setText('x' + String(s.coins).padStart(2, '0'));
        this.timeText.setText('TIME ' + String(s.time).padStart(3, '0'));
        this.timeText.setTint(s.time <= 60 ? 0xff6b6b : 0xffffff);
    }
}
