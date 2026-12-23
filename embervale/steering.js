import { options } from './settings.js';
import { $ } from './ui.js';

// Turns keys, mouse and touch into what the hero does. There are two directions: the way the body faces
// (`playerYaw`) and the way the player looks (`yaw`). Turning by key or with the right button moves both, the
// left button only the look, and nothing but the player's own hand ever swings the view about.
//
// yaw 0 looks north, and grows to the right. A body that faces the same way has playerYaw = π - yaw.
export const jumpTime = 0.78; // seconds in the air
export const jumpHeight = 1.5; // metres
const turnRate = Math.PI, // radians a second by key
  backing = 0.65, // share of the running speed while stepping backward
  drift = 0.45; // and while steering in the air after a jump from standing
const still = 5; // pixels a click may wander before it becomes a drag
const wrap = (angle) => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));

export function steering(g, view, { canvas, on, click, act }) {
  const held = new Set(),
    buttons = new Map(),
    fingers = new Map(),
    stick = $('#stick'),
    knob = $('#stick i'),
    thumb = { forward: 0, side: 0 };
  let pinch = 0,
    turning = 0,
    autorun = false,
    rest = 9, // seconds since the player last turned the view by hand
    flown = null; // which way the body went when it left the ground
  const down = (id) => Number(held.has(id));

  function look(dx, dy) {
    const pace = options.lookSpeed / 100;
    g.yaw += dx * 0.006 * pace;
    view.tilt(dy * 0.005 * pace * (options.invertLook ? -1 : 1));
    rest = 0;
  }
  function release() {
    held.clear();
    buttons.clear();
    fingers.clear();
    pinch = 0;
    autorun = false;
    letGo();
    drop();
  }

  // ——— Mouse ———
  // While the view is being turned the pointer is taken in, so that it never runs into the edge of the screen.
  const steered = () => buttons.get(2)?.drag || (buttons.has(0) && buttons.has(2));
  function drop() {
    canvas.classList.remove('turning');
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }
  on(canvas, 'mousedown', (e) => {
    if (e.button === 0 || e.button === 2) {
      buttons.set(e.button, { x: e.clientX, y: e.clientY, travel: 0 });
      if (buttons.size < 2) return;
      // Both together run ahead. Neither is a click any more.
      for (const b of buttons.values()) b.drag = true;
      autorun = false;
    } else {
      e.preventDefault();
      act(e);
    }
  });
  on(window, 'mousemove', (e) => {
    if (!buttons.size) return;
    // A button let go outside the window tells nobody.
    if (!e.buttons) {
      buttons.clear();
      return drop();
    }
    const list = [...buttons.values()],
      [b] = list,
      locked = document.pointerLockElement === canvas,
      dx = locked ? e.movementX : e.clientX - b.x,
      dy = locked ? e.movementY : e.clientY - b.y;
    for (const each of list) Object.assign(each, { x: e.clientX, y: e.clientY });
    b.travel += Math.abs(dx) + Math.abs(dy);
    if (!list.some((o) => o.drag)) {
      if (b.travel <= still) return;
      b.drag = true;
    }
    if (!canvas.classList.contains('turning')) {
      canvas.classList.add('turning');
      // Some browsers refuse. The view then turns as long as the pointer has room.
      canvas.requestPointerLock?.()?.catch?.(() => {});
    }
    look(dx, dy);
  });
  on(window, 'mouseup', (e) => {
    const b = buttons.get(e.button);
    if (!b) return;
    buttons.delete(e.button);
    if (!b.drag) click(e.clientX, e.clientY, e.button);
    if (!buttons.size) drop();
  });
  on(document, 'pointerlockchange', () => {
    // Escape hands the pointer back.
    if (document.pointerLockElement !== canvas) {
      canvas.classList.remove('turning');
      buttons.clear();
    }
  });
  on(canvas, 'contextmenu', (e) => e.preventDefault());
  on(canvas, 'wheel', (e) => {
    if (!e.ctrlKey) view.zoom(e.deltaY * 0.009);
  });

  // ——— Touch ———
  on(canvas, 'pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, travel: 0 });
  });
  on(canvas, 'pointermove', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const dx = e.clientX - f.x,
      dy = e.clientY - f.y;
    f.x = e.clientX;
    f.y = e.clientY;
    if (fingers.size > 1) {
      const [a, b] = fingers.values();
      a.drag = b.drag = true;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) view.zoom((pinch - d) * 0.039);
      pinch = d;
      return;
    }
    f.travel += Math.abs(dx) + Math.abs(dy);
    if (f.travel > still) f.drag = true;
    if (f.drag) look(dx, dy);
  });
  on(canvas, 'pointerup', (e) => {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    fingers.delete(e.pointerId);
    pinch = 0;
    if (!f.drag) click(f.x, f.y, 'tap');
  });
  on(canvas, 'pointercancel', release);
  function letGo() {
    thumb.forward = thumb.side = 0;
    knob.style.transform = '';
  }
  function push(e) {
    const r = stick.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2,
      far = Math.max(r.width * 0.34, Math.hypot(x, y));
    thumb.forward = -y / far;
    thumb.side = x / far;
    knob.style.transform =
      'translate(' + thumb.side * r.width * 0.31 + 'px,' + -thumb.forward * r.width * 0.31 + 'px)';
  }
  on(stick, 'pointerdown', (e) => {
    stick.setPointerCapture(e.pointerId);
    push(e);
  });
  on(stick, 'pointermove', (e) => {
    if (stick.hasPointerCapture(e.pointerId)) push(e);
  });
  on(stick, 'lostpointercapture', letGo);
  on(window, 'blur', release);

  // ——— Every frame ———
  // Whoever is in the air goes on the way they left the ground, however much they turn.
  function airborne(input) {
    if (!g.jump) flown = null;
    if (!flown) return input;
    const { forward, side, face } = input;
    if (flown.pace === 0) return { ...input, forward: forward * drift, side: side * drift };
    const turned = face - flown.way;
    return { forward: flown.pace * Math.cos(turned), side: flown.pace * Math.sin(turned), face };
  }
  function update(dt) {
    rest += dt;
    const flying = !!g.flight,
      dazed = g.held(g.p, 'stun') || g.held(g.p, 'hex'),
      right = buttons.has(2);
    let forward = down('forward') - down('back'),
      side = down('right') - down('left'),
      turn = down('turnRight') - down('turnLeft');
    // With the right button down the mouse does the turning, so these keys step aside.
    if (right) [side, turn] = [side + turn, 0];
    if (forward) autorun = false;
    if (autorun || (right && buttons.has(0))) forward = 1;
    turning += (turn * turnRate - turning) * (1 - Math.exp(-dt * 22));
    if (Math.abs(turning) < 0.01) turning = 0;
    if (flying) {
      g.yaw += turning * dt;
      if (rest > 0.4) swing(dt, 1.2);
      return { forward: 0, side: 0 };
    }
    let face = g.playerYaw;
    if (turning) {
      g.yaw += turning * dt;
      if (!dazed) face -= turning * dt;
    }
    if (steered() && !dazed) face = Math.PI - g.yaw;
    // The stick points where to go as the player sees it, and the body turns that way.
    const pushed = Math.min(1, Math.hypot(thumb.forward, thumb.side));
    if (pushed > 0.12) {
      face = Math.PI - g.yaw - Math.atan2(thumb.side, thumb.forward);
      [forward, side] = [pushed, 0];
    }
    face = wrap(face);
    const way = Math.hypot(forward, side);
    if (way > 1) [forward, side] = [forward / way, side / way];
    if (forward < 0) [forward, side] = [forward * backing, side * backing];
    if (way || turning || steered()) g.playerYaw = face;
    if (way || g.destination || g.jump || g.fighting || g.casting || g.p.riding || g.flight) g.seated = false;
    // The view comes round behind somebody who runs on without a hand on it.
    if (options.followView && !buttons.size && !fingers.size && !pushed && rest > 0.5 && (way || g.destination))
      swing(dt, 1.7);
    return airborne({ forward, side, face });
  }
  function swing(dt, most) {
    const off = wrap(Math.PI - g.playerYaw - g.yaw),
      step = Math.min(most, Math.abs(off) * 2.4) * dt;
    g.yaw += Math.sign(off) * Math.min(Math.abs(off), step);
  }

  return {
    held,
    release,
    update,
    get dragging() {
      return canvas.classList.contains('turning');
    },
    run() {
      autorun = !autorun;
    },
    sit() {
      g.seated = !g.seated && !g.swimming && !g.p.corpse;
    },
    jump(input) {
      if (g.jump || g.flight || g.swimming) return;
      g.jump = jumpTime;
      const pace = Math.min(1, Math.hypot(input.forward, input.side));
      flown = { pace, way: (input.face ?? g.playerYaw) - Math.atan2(input.side, input.forward) };
    },
  };
}
