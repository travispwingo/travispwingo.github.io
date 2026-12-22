import { chat } from './chat.js';
import { Realm, direction } from './simulation.js';
import { dist } from './realm.js';
import { store, saveWarning } from './save.js';
import { viewport } from './view.js';
import { menus } from './panels.js';
import { cartography } from './map.js';
import { heads } from './hud.js';
import { studio } from './studio.js';
import { dress } from './trim.js';
import { $, message } from './ui.js';
import { ambience, sound } from './audio.js';
import { lowerCurtain, liftCurtain } from './crossing.js';

export function play(p, api) {
  const abort = new AbortController(),
    signal = abort.signal;
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal });
  let warned = false;
  function save() {
    const ok = store(p, { snapshot: g.snapshot() });
    if (!ok && !warned) g.say(saveWarning(p));
    warned = !ok;
    return ok;
  }
  const g = new Realm(p, {
    // Finished quests, new levels and feats get a banner of their own.
    say: (text) => message(/^(Quest complete|Level \d|Feat earned)/.test(text) ? '' : text),
    sound,
    save,
    talk: (e) => menu.talk(e),
    portal: (e) => menu.portal(e),
    loot: (e) => frames.openLoot(e, cursor),
  });
  g.snapshot = () => (g.flight ? { ...p, ...g.flight.end } : p);
  try {
    // The older two-way switch still counts as a preference for night.
    const old = localStorage.getItem('embervale.night') === 'true' ? 'night' : 'auto';
    g.clock = localStorage.getItem('embervale.time') || old;
  } catch {}
  dress();
  const view = viewport(g, signal),
    draw = cartography(g),
    faces = studio(),
    menu = menus(g, api, { map: draw, studio: faces });
  const canvas = $('#view'),
    panel = $('#panel'),
    keys = new Set();
  const input = { forward: 0, side: 0 },
    stick = $('#stick'),
    touch = { forward: 0, side: 0 };
  const pointers = new Map();
  let pinch = 0,
    frameId,
    last = performance.now(),
    nextDraw = 0,
    nextSave = 3,
    zoneId = -1,
    delve = g.dungeon,
    // Time stands still behind the painted curtain until the new surroundings are drawing smoothly.
    arriving = { calm: 0, frames: 0, since: performance.now() },
    arrived,
    cursor = null;
  function cast(id) {
    g.use(id);
    hud();
  }
  const slots = [...g.spells.map((a) => a.id), 'potion', 'mana', 'mount', 'fish', 'hearth'];
  const keycaps = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'R', 'G', 'H'];
  const frames = heads(g, { studio: faces, menu, cast });
  Object.assign(g.events, frames.events);
  function interact() {
    if (!frames.loot('f')) g.interact();
    hud();
  }
  for (const btn of document.querySelectorAll('[data-panel]'))
    btn.onclick = () => menu.show(btn.dataset.panel);
  $('#interact').onclick = interact;
  $('#jump').onclick = jump;
  function jump() {
    if (!g.jump) g.jump = 0.68;
  }
  function release() {
    keys.clear();
    pointers.clear();
    pinch = 0;
    touch.forward = touch.side = 0;
    $('#stick i').style.transform = '';
  }
  const conversation = chat(g, menu, on, release);
  on(panel, 'close', release);
  on(window, 'blur', release);
  const windows = {
    m: 'World map',
    c: 'Character',
    l: 'Quests',
    b: 'Bag',
    k: 'Spells',
    n: 'Talents',
    o: 'Party',
    j: 'Crafting',
    escape: 'Game menu',
    p: p.job === 1 ? 'Pets' : null,
    '?': 'Controls',
  };
  on(window, 'keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const key = e.key.toLowerCase(),
      title = windows[key];
    if (panel.open) {
      // Turn straight from one window to another. Escape and typing keep their usual meaning.
      if (!title || key === 'escape' || e.repeat || e.target.matches('input[type=text]')) return;
      e.preventDefault();
      menu.key(title);
      return;
    }
    if (key === 'enter' || key === '/') {
      e.preventDefault();
      conversation.open(key);
      return;
    }
    if (key === 'tab' || key === ' ' || key.startsWith('arrow') || key === 'escape') e.preventDefault();
    if (e.repeat) return;
    keys.add(key);
    if (key === 'escape' && frames.loot('escape')) return;
    if (key === 'escape' && g.focus) {
      g.clear();
      return;
    }
    if (title) menu.show(title);
    if (key === 'tab') g.select(e.shiftKey);
    if (key === 't') g.attack();
    if (key === 'f') interact();
    if (key === ' ') jump();
    const i = keycaps.indexOf(key.toUpperCase());
    if (i >= 0) cast(slots[i]);
  });
  on(window, 'keyup', (e) => keys.delete(e.key.toLowerCase()));
  on(canvas, 'wheel', (e) => {
    if (!e.ctrlKey) view.zoom(e.deltaY * 0.009);
  });
  on(canvas, 'contextmenu', (e) => e.preventDefault());
  on(
    window,
    'pointermove',
    (e) => (cursor = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null),
  );
  on(canvas, 'pointerdown', (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, drag: false });
  });
  on(canvas, 'pointermove', (e) => {
    const point = pointers.get(e.pointerId);
    if (!point) return;
    const dx = e.clientX - point.x,
      dy = e.clientY - point.y;
    point.x = e.clientX;
    point.y = e.clientY;
    if (pointers.size > 1) {
      const [a, b] = pointers.values();
      a.drag = b.drag = true;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) view.zoom((pinch - d) * 0.039);
      pinch = d;
    } else {
      point.travel = (point.travel || 0) + Math.abs(dx) + Math.abs(dy);
      if (point.travel > 5) point.drag = true;
      if (point.drag) view.look(dx * 0.006, dy * 0.005);
    }
  });
  on(canvas, 'pointerup', (e) => {
    const pt = pointers.get(e.pointerId);
    if (pt && !pt.drag && !g.flight) view.pick(pt.x, pt.y);
    pointers.delete(e.pointerId);
    pinch = 0;
  });
  on(canvas, 'pointercancel', release);
  function steer(e) {
    const r = stick.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2;
    const a = Math.max(r.width * 0.34, Math.hypot(x, y));
    touch.forward = -y / a;
    touch.side = x / a;
    $('#stick i').style.transform =
      'translate(' + (x / a) * r.width * 0.31 + 'px,' + (y / a) * r.width * 0.31 + 'px)';
  }
  on(stick, 'pointerdown', (e) => {
    stick.setPointerCapture(e.pointerId);
    steer(e);
  });
  on(stick, 'pointermove', (e) => {
    if (stick.hasPointerCapture(e.pointerId)) steer(e);
  });
  on(stick, 'lostpointercapture', () => {
    touch.forward = touch.side = 0;
    $('#stick i').style.transform = '';
  });
  on(window, 'pagehide', () => g.save());
  on(document, 'visibilitychange', () => {
    release();
    if (document.hidden) g.save();
  });
  const verbs = {
    enemy: 'Attack ',
    wild: 'Tame ',
    player: 'Greet ',
    chest: 'Open ',
    npc: 'Talk to ',
    herb: 'Gather ',
    shrine: 'Visit ',
    lake: 'Fish at ',
    beacon: 'Light ',
    ore: 'Mine ',
    portal: 'Enter ',
  };
  function hint() {
    const e = g.nearby();
    if (p.corpse) return e ? 'Revive' : 'Return to body';
    if (g.fishing) return g.time > g.fishing.bite ? 'Splash! Reel in' : 'Waiting for a bite…';
    if (!e) return '';
    if (g.lootable(e)) return 'Loot ' + e.name;
    if (e.kind === 'enemy' && g.auto) return '';
    return (e.to < 6 ? 'Take the ' : verbs[e.kind]) + e.name.replace(/^Way/, 'way');
  }
  function hud() {
    const z = g.zone;
    if (zoneId !== z.id) {
      zoneId = z.id;
      $('#region').textContent = z.name + ' · ' + z.level + '–' + z.high;
      $('#zoneTitle').innerHTML = z.name + '<small>Level ' + z.level + '–' + z.high + '</small>';
      $('#zoneTitle')
        .getAnimations()
        .forEach((a) => a.cancel());
      $('#zoneTitle').animate(
        [
          { opacity: 0, filter: 'blur(5px)' },
          { opacity: 1, filter: 'none', offset: 0.18 },
          { opacity: 1, filter: 'none', offset: 0.84, easing: 'ease-in' },
          { opacity: 0, filter: 'blur(5px)' },
        ],
        { duration: 2600 },
      );
    }
    $('#play').classList.toggle('ghost', !!p.corpse);
    frames.update();
    draw($('#mini'));
    conversation.render();
    const hour = Math.floor(p.hour),
      minute = Math.floor((p.hour % 1) * 60);
    $('#clock').textContent = hour + ':' + String(minute).padStart(2, '0');
    $('#clock').classList.toggle('night', g.dark);
    const label = $('#interact'),
      words = hint();
    label.hidden = !words || !!g.flight;
    label.textContent = words + (navigator.maxTouchPoints ? '' : '  · F');
    const goal = p.corpse || g.routeTarget;
    $('#guidance').textContent = g.flight
      ? 'Flying to ' + g.flight.town
      : goal
        ? direction(p, goal) + ' · ' + Math.ceil(dist(p, goal)) + ' m'
        : p.riding
          ? 'Riding'
          : '';
  }
  const ready = new Promise((resolve) => (arrived = resolve));
  // Shaders compile while the first few frames are drawn. Wait for a short even run of them.
  function settle(gap) {
    arriving.frames++;
    arriving.calm = gap < 45 ? arriving.calm + 1 : 0;
    const waited = performance.now() - arriving.since;
    if ((arriving.calm < 5 || waited < arriving.least) && waited < 6000) return;
    arriving = null;
    arrived();
    liftCurtain();
  }
  function frame(now) {
    const gap = now - last;
    const dt = Math.max(0, Math.min(0.09, (now - last) / 1000));
    last = now;
    if (!panel.open && !document.hidden) {
      const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
      g.yaw += axis('arrowright', 'arrowleft') * dt * 2.1;
      input.forward = touch.forward + axis('w', 's') + axis('arrowup', 'arrowdown');
      input.side = touch.side + axis('d', 'a') + axis('e', 'q');
      if (!arriving || !arriving.frames) g.tick(dt, input);
      if (delve !== g.dungeon) {
        delve = g.dungeon;
        nextDraw = 0;
        arriving = { calm: 0, frames: 1, since: performance.now(), least: 900 };
        lowerCurtain(g.zone, p.race);
      }
      ambience(g);
      if (g.time >= nextDraw) {
        hud();
        nextDraw = g.time + 0.09;
      }
      if (g.time >= nextSave) {
        g.save();
        nextSave = g.time + 4;
      }
      frames.frame();
      view.render();
      if (arriving) settle(gap);
    }
    frameId = requestAnimationFrame(frame);
  }
  frameId = requestAnimationFrame(frame);
  return {
    hero: p,
    ready,
    save,
    warn(warning) {
      menu.show('Game menu', warning);
    },
    stop() {
      ambience(null);
      cancelAnimationFrame(frameId);
      abort.abort();
      frames.stop();
      menu.stop();
      faces.dispose();
      view.dispose();
      // A fresh canvas for the next journey lets the browser take back all of this one's graphics memory.
      canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.replaceWith(canvas.cloneNode());
    },
  };
}
