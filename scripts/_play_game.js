// Run playGame with Playwright's page.evaluate on a fresh /mario/ title
// screen in a disposable tab. The test drives Phaser's own clock and must
// not be run during a real session. Close the tab afterwards.
async function playGame() {
    const { touch } = await import('./src/controls.js');
    const { PHYSICS } = await import('./src/config.js');
    const game = window.game;
    if (document.body.dataset.mode !== 'title') throw Error('Wait for the title screen');
    game.loop.sleep();
    const scene = game.scene.keys.level;
    let now = performance.now();
    function step() {
        game.headlessStep(now += 1000 / 60, 1000 / 60);
        // Advance follow-camera bounds, used to activate nearby enemies.
        scene.cameras.main.preRender();
    }
    game.events.emit('control', 'start');
    step();

    function start(index) {
        scene.scene.restart({ index });
        step();
        const keys = { left: {}, right: {}, jump: {}, run: {} };
        scene.mergedKeys = () => keys;
        return keys;
    }

    // Run right continuously. Each number is a takeoff column, or a pair
    // [column, hold frames] for a shorter jump. Wait for ground contact.
    const routes = [
        [26,33,39,49,60.4,65,79,84,98,104,111,120,128,135,143,150,159,175,181,187,194],
        [5,12,20,25,33,40,47,54,64,78,87,97.5,105,118,125,132,139,146],
        [4,11,17,23,30,48,58,65,73,85,90,98,105,111,122,129,136,143,149,156],
        [3.8,14,22,32,41,52,58,64,75,82,95,101,107,113,119,125,131,138],
        [4,12,19,25,31,38,44,50,56,62,69,76,87,102,109,116,127,[138,4],144.6,154,161,168],
        [4,10,16,22,28,34,41,47,68,75,84,94,100,109,118,123,130,137,144,151,166,173,180,186],
    ];
    const clears = [];
    for (const [index, route] of routes.entries()) {
        const keys = start(index);
        keys.right.isDown = keys.run.isDown = true;
        const player = scene.player;
        let next = 0, last = -100, hold = 0;
        for (let frame = 0; frame < 2500 && !scene.dying && !scene.finishing; frame++) {
            const { body } = player;
            const grounded = body.blocked.down || (body.touching.down && body.velocity.y === 0);
            const target = route[next] ?? Infinity;
            if (grounded && player.x / 32 >= (target[0] ?? target) && frame - last > 5) {
                last = frame;
                hold = target[1] ?? 14;
                next++;
            }
            keys.jump = { isDown: frame - last < hold, pressed: frame === last };
            step();
        }
        if (!scene.finishing || !scene.checkpoint || scene.state.lives !== 3) {
            throw Error(scene.course.name + ' failed near column ' + player.x / 32);
        }
        clears.push(scene.course.name);
    }

    // Separate, isolated tests for reaching tempting ledges from rest.
    // [course, target column, target row, initial column, move right]
    const hops = [
        [0,29,8,28.6,1], [0,29,8,28,1], [0,29,8,27,1], [0,29,8,26.6,1],
        [0,35,8,34,1], [0,57,8,55,1], [0,123,8,121,1], [0,135,8,133,1],
        [1,14,9,15,0], [1,86,9,87,0], [2,12,10,11,1], [3,6,8,5,1],
        [4,7,8,6,1], [5,7,8,6,1],
    ];
    for (const size of ['small', 'big']) {
        for (const [index, edge, row, x, move] of hops) {
            const keys = start(index);
            const player = scene.player;
            player.applySize(size);
            player.body.reset(x * 32, 384);
            for (let i = 0; i < 5; i++) step();
            for (let i = 0; i < 60; i++) {
                keys.right.isDown = move && player.x / 32 < edge + 0.1;
                keys.jump = { isDown: i < 18, pressed: i === 0 };
                step();
            }
            if (Math.abs(player.y - row * 32) > 0.01 || player.body.velocity.y !== 0) {
                throw Error([size, scene.course.name, 'missed ledge at', edge].join(' '));
            }
        }
        // A center hit must still activate the question block.
        const keys = start(0);
        scene.player.applySize(size);
        scene.player.body.reset(29.5 * 32, 384);
        for (let i = 0; i < 45; i++) {
            keys.jump = { isDown: i >= 5, pressed: i === 5 };
            step();
        }
        if (scene.state.coins !== 1) throw Error('Expected one coin from a centered bump');
    }
    // Exercise the real input merge and collision handlers after the route tests.
    delete scene.mergedKeys;
    scene.scene.restart({ index: 0 });
    step();
    const { player } = scene;
    player.applySize('big');
    if (player.takeHit() !== 'shrink') throw Error('Failed to set damage protection');
    const enemy = scene.enemies.getChildren()[0];
    enemy.holdContact();
    const block = scene.blocks.getChildren().find(b => b.contents === 'mushroom');
    const mushroom = block.bump(player);
    scene.powerups.add(mushroom);
    game.events.emit('control', 'pause');
    step();
    const before = scene.playTime;
    for (let i = 0; i < 180; i++) step();
    if (scene.playTime !== before) throw Error('Paused clock advanced');
    game.events.emit('control', 'start');
    step();
    if (player.takeHit() !== 'ignored' || scene.playTime >= enemy.contactGraceUntil || !mushroom.emerging) {
        throw Error('Gameplay deadline expired while paused');
    }
    for (let i = 0; i < 30; i++) step();
    if (scene.playTime < enemy.contactGraceUntil || mushroom.emerging || scene.playTime >= player.invulnUntil) {
        throw Error('Deadlines did not resume at their original rate');
    }

    touch.jump = true;
    player.body.reset(enemy.x, enemy.body.top);
    player.body.setVelocityY(150);
    scene.onEnemyTouch(enemy);
    touch.jump = false;
    if (player.body.velocity.y !== PHYSICS.stompBounceHeld) throw Error('Short bounce with touch jump held');
    return { clears, standingJumps: hops.length * 2, blockHits: 2, pauseAndTouch: 'passed' };
}
