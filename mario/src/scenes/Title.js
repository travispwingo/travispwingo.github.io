import Phaser from '../../lib/phaser.esm.min.js';
import { VIEW_W, VIEW_H } from '../config.js';
import { playSfx } from '../audio.js';
import { courses } from '../courses.js';
import { progress } from '../progress.js';
import { release, status } from '../controls.js';

export default class TitleScene extends Phaser.Scene {
    constructor() {
        super('title');
    }

    create(data) {
        this.index = data?.index ?? Math.min(progress.cleared, courses.length - 1);
        const cx = VIEW_W / 2;
        this.sky = this.add.tileSprite(0, 0, VIEW_W, VIEW_H, 'sky1').setOrigin(0);
        this.sky.setTileScale(0.54);
        const logo = this.add.image(cx, 110, 'atlas', 'title_logo');
        logo.setScale(Math.min(1, (VIEW_W - 70) / logo.width));
        this.tweens.add({ targets: logo, y: 104, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

        const label = (x, y, text, size = 16) =>
            this.add.bitmapText(x, y, 'smw', text, size).setOrigin(0.5);
        this.add.rectangle(cx, 270, 376, 106, 0x161622).setStrokeStyle(4, 0xfffada);
        this.nameLabel = label(cx, 245, '');
        this.nodes = courses.map((_, i) => {
            const x = cx + (i - (courses.length - 1) / 2) * 55;
            const box = this.add.rectangle(x, 287, 36, 32, 0x161622)
                .setInteractive({ useHandCursor: true });
            box.on('pointerdown', () => this.select(i));
            label(x, 287, String(i + 1));
            return box;
        });
        this.add.rectangle(cx, 366, 264, 46, 0x161622).setStrokeStyle(4, 0xfffada)
            .setInteractive({ useHandCursor: true }).on('pointerdown', () => this.start());
        this.prompt = label(cx, 366, '', 20);
        this.best = label(cx, 414, progress.best ? 'BEST ' + progress.best : 'SELECT COURSE', 12);
        this.select(this.index);
        const control = action => {
            if (action === 'left') this.select(this.index - 1);
            if (action === 'right' || action === 'menu') this.select(this.index + 1);
            if (action === 'jump' || action === 'start') this.start();
        };
        this.game.events.on('control', control);
        this.events.once('shutdown', () => this.game.events.off('control', control));
    }

    select(index) {
        this.index = (index + courses.length) % courses.length;
        const course = courses[this.index];
        this.sky.setTexture('sky' + course.sky);
        this.sky.tilePositionY = this.sky.texture.getSourceImage().height - VIEW_H / 0.54;
        this.nameLabel.setText(course.name.toUpperCase());
        this.nodes.forEach((box, i) => {
            box.setFillStyle(i === this.index ? 0x4080ff : 0x161622);
            box.setStrokeStyle(i === this.index ? 4 : 2, i <= progress.cleared ? 0xfffada : 0x686878);
        });
        const locked = this.index > progress.cleared;
        this.prompt.setText(locked ? 'LOCKED' : 'PRESS START');
        status('title', locked ? 'Clear course ' + this.index + ' to unlock' : 'Course ' + (this.index + 1) + ' of ' + courses.length);
    }

    start() {
        if (this.index > progress.cleared) {
            playSfx(this, 'bump');
            return;
        }
        release();
        playSfx(this, 'pause');
        this.scene.start('level', { index: this.index });
    }

    update(time) {
        this.sky.tilePositionX = time / 90;
    }
}
