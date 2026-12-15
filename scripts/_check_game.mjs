// Run with node scripts/_check_game.mjs. Check course geometry without a renderer.
import assert from 'node:assert/strict';
import { PHYSICS, TILE } from '../mario/src/config.js';
import { courses, buildCourse } from '../mario/src/courses.js';
import { ROWS } from '../mario/src/level1.js';

// Independent module instances model tabs sharing a single storage area.
const storage = new Map();
Object.defineProperty(globalThis, 'localStorage', { value: {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
} });
const first = await import('../mario/src/progress.js?first');
const second = await import('../mario/src/progress.js?second');
first.recordClear(1, 30000);
second.recordClear(0, 10000);
assert.deepEqual(second.progress, { cleared: 2, best: 30000 });
second.recordClear(0, 35000);
first.recordClear(2, 20000);
const reload = await import('../mario/src/progress.js?reload');
assert.deepEqual(reload.progress, { cleared: 3, best: 35000 });
console.log('Stale saves preserve both unlocks and high scores');

// Estimate running jump range for landings at each elevation, in tiles.
// Reserve half a tile for takeoff/landing error. This tests geometry only,
// assuming good timing on lifts and no enemies in the way.
const range = new Map();
let height = 0, speed = PHYSICS.jumpVelocity;
for (let frame = 1; frame < 90; frame++) {
    const lift = frame / 60 < PHYSICS.jumpHoldMs / 1000 ? PHYSICS.jumpHoldForce : 0;
    speed = Math.min(speed + (PHYSICS.gravity + lift) / 60, PHYSICS.maxFall);
    const previous = height;
    height += speed / (60 * TILE);
    for (let row = Math.ceil(previous); row <= height; row++) {
        range.set(row, frame * PHYSICS.runSpeed / (60 * TILE) - 0.5);
    }
}

for (const [index, course] of courses.entries()) {
    const { grid, spawns, width } = buildCourse(index);
    assert.equal(grid.length, ROWS);
    assert(grid.every(row => row.length === width));
    const marker = ch => {
        const matches = spawns.filter(item => item.ch === ch);
        assert.equal(matches.length, 1, course.name + ' needs one ' + ch);
        return matches[0].x;
    };
    const start = marker('@'), goal = marker('F');
    assert(start < course.checkpoint && course.checkpoint < goal && goal < marker('C'));
    const cells = new Set();
    for (const { x, y, ch } of spawns) {
        const cell = [x, y].join(',');
        assert(!cells.has(cell), course.name + ' duplicate item at ' + cell);
        cells.add(cell);
        assert.equal(grid[y][x], -1);
        if (ch === 'p') {
            assert.equal(grid[y + 2][x], 1);
            assert.equal(grid[y + 2][x + 1], 1);
        }
    }
    const floor = grid.at(-2);
    assert(floor.slice(course.checkpoint - 2, course.checkpoint + 3).every(tile => tile === 1));
    const surfaces = [];
    grid.forEach((row, y) => row.forEach((tile, x) => {
        if (tile > 0 && grid[y - 1][x] < 0) surfaces.push({ x, y });
    }));
    for (const [left, y, travel] of course.lifts ?? []) {
        for (let x = left; x < left + travel + 3; x++) {
            assert.equal(grid[y][x], -1);
            surfaces.push({ x, y });
        }
    }
    surfaces.sort((a, b) => a.x - b.x);
    for (const from of [start, course.checkpoint]) {
        const reached = [];
        for (const point of surfaces) {
            if (point.x < from) continue;
            if (point.x === from || reached.some(({ x, y }) =>
                point.x > x && point.x - x <= range.get(point.y - y))) reached.push(point);
        }
        assert(reached.some(p => p.x === goal), course.name + ' gap after column ' + reached.at(-1)?.x);
    }
    console.log(course.name, width, 'columns, checkpoint', course.checkpoint, 'OK');
}
