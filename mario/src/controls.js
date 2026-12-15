// Page controls stay alive between scenes. Use pointer IDs so the run button
// can stay held while a second finger jumps or slides across the D-pad.
const pointers = new Map();
const moves = ['left', 'right', 'run', 'jump'];
export const touch = { left: false, right: false, run: false, jump: false };
let pressed = false;

function sync() {
    const held = new Set(pointers.values());
    if (held.has('both')) {
        held.add('run');
        held.add('jump');
    }
    if (held.has('jump') && !touch.jump) pressed = true;
    for (const action of moves) {
        touch[action] = held.has(action);
        document.getElementById(action).classList.toggle('held', touch[action]);
    }
}

export function consumeJump() {
    const value = pressed;
    pressed = false;
    return value;
}

export function release() {
    pointers.clear();
    sync();
    pressed = false;
}

export function setupControls(game) {
    const emit = action => game.events.emit('control', action);
    document.getElementById('game').onpointerdown = () => {
        if (document.body.dataset.mode === 'paused') emit('start');
    };
    const pad = document.getElementById('pad');
    for (const action of moves) {
        const button = document.getElementById(action);
        button.onpointerdown = e => {
            e.preventDefault();
            button.setPointerCapture(e.pointerId);
            pointers.set(e.pointerId, action);
            sync();
            emit(action);
        };
        button.onpointermove = e => {
            if (!pointers.has(e.pointerId)) return;
            // Roll a thumb from B onto A for a running leap without a third finger.
            if (action === 'run') {
                const rect = document.getElementById('jump').getBoundingClientRect();
                const overA = e.clientX >= rect.left && e.clientY <= rect.bottom;
                pointers.set(e.pointerId, overA ? 'both' : 'run');
                sync();
                return;
            }
            if (!pad.contains(button)) return;
            const rect = pad.getBoundingClientRect();
            const direction = e.clientX < rect.left + rect.width / 2 ? 'left' : 'right';
            if (pointers.get(e.pointerId) === direction) return;
            pointers.set(e.pointerId, direction);
            sync();
            emit(direction);
        };
        button.onlostpointercapture = button.onpointerup = button.onpointercancel = e => {
            pointers.delete(e.pointerId);
            sync();
        };
    }
    for (const button of document.querySelectorAll('[data-action]')) {
        button.onclick = () => {
            button.blur();
            emit(button.dataset.action);
        };
    }
    const commands = {
        Enter: 'start', KeyP: 'pause', Escape: 'pause', KeyM: 'mute',
        KeyR: 'restart', KeyL: 'menu', ArrowLeft: 'left', ArrowRight: 'right',
        KeyA: 'left', KeyD: 'right', KeyZ: 'jump', Space: 'jump',
    };
    window.addEventListener('keydown', e => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.('button,a')) return;
        const action = commands[e.code];
        if (action) {
            e.preventDefault();
            if (!e.repeat) emit(action);
        }
    });
    window.addEventListener('blur', () => { release(); emit('blur'); });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) { release(); emit('blur'); }
    });
}

export function status(mode, label) {
    document.body.dataset.mode = mode;
    document.getElementById('start').textContent = mode === 'playing' ? 'Pause'
        : mode === 'paused' ? 'Resume' : mode === 'end' ? 'Continue' : 'Start';
    document.getElementById('course').textContent = label;
}
