import { chat } from './chat.js';
import { Realm, direction } from './simulation.js';
import { classes, stats, xpFor, dist, clamp } from './realm.js';
import { store, saveWarning } from './save.js';
import { viewport } from './view.js';
import { menus } from './panels.js';
import { cartography } from './map.js';
import { $, icon, face, message } from './ui.js';
import { ambience, sound } from './audio.js';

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
  const g = new Realm(p, { say: message, sound, save, talk: (e) => menu.talk(e) });
  g.snapshot = () => (g.flight ? { ...p, ...g.flight.end } : p);
  g.night = false;
  try {
    g.night = localStorage.getItem('embervale.night') === 'true';
  } catch {}
  const view = viewport(g, signal),
    draw = cartography(g),
    menu = menus(g, api, draw);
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
    lastText = '';
  const job = classes[p.job];
  $('#portrait').innerHTML = face(p.race);
  $('#info b').textContent = p.name;
  $('#actions').replaceChildren();
  $('#tools').replaceChildren();
  function add(parent, name, n, key, fn) {
    const b = document.createElement('button');
    b.title = name + ' (' + key + ')';
    b.setAttribute('aria-label', name);
    b.innerHTML = icon(n) + '<kbd>' + key + '</kbd><em></em>';
    b.onclick = fn;
    $(parent).append(b);
    return b;
  }
  function cast(i) {
    g.cast(i);
    hud();
  }
  function interact() {
    g.interact();
    hud();
  }
  const actions = [job[2], job[3], 'Mend', 'Health potion', 'Mount', 'Fish', 'Hearthstone'].map((name, i) =>
    add('#actions', name, [job[4], job[5], 6, 10, 8, 9, 11][i], ['1', '2', '3', '4', 'R', 'G', 'H'][i], () =>
      cast(i),
    ),
  );
  for (const [name, n, key] of [
    ['Character', 14, 'C'],
    ['Bag', 12, 'B'],
    ['Quests', 13, 'L'],
    ['Pets', 7, 'P'],
  ]) {
    if (name !== 'Pets' || p.job === 1) add('#tools', name, n, key, () => menu.show(name));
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
  on(window, 'keydown', (e) => {
    if (e.altKey || e.metaKey || e.ctrlKey) return;
    const key = e.key.toLowerCase();
    if (panel.open) return;
    if (key === 'enter' || key === '/') {
      e.preventDefault();
      conversation.open(key);
      return;
    }
    if (key === 'tab' || key === ' ' || key.startsWith('arrow') || key === 'escape') e.preventDefault();
    if (e.repeat) return;
    keys.add(key);
    const title = {
      m: 'World map',
      c: 'Character',
      l: 'Quests',
      b: 'Bag',
      escape: 'Game menu',
      p: p.job === 1 ? 'Pets' : null,
      '?': 'Controls',
    }[key];
    if (title) menu.show(title);
    if (key === 'tab') g.select();
    if (key === 'f') interact();
    if (key === ' ') jump();
    const i = ['1', '2', '3', '4', 'r', 'g', 'h'].indexOf(key);
    if (i >= 0) cast(i);
  });
  on(window, 'keyup', (e) => keys.delete(e.key.toLowerCase()));
  on(canvas, 'wheel', (e) => {
    if (!e.ctrlKey) view.zoom(e.deltaY * 0.009);
  });
  on(canvas, 'contextmenu', (e) => e.preventDefault());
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
  function bar(sel, val, max) {
    const el = $(sel);
    el.style.setProperty('--fill', clamp((val / max) * 100, 0, 100) + '%');
    el.textContent = Math.ceil(val) + ' / ' + max;
  }
  function hud() {
    const t = g.time,
      s = stats(p),
      z = g.zone;
    if (zoneId !== z.id) {
      zoneId = z.id;
      $('#region').textContent = z.name + ' · ' + z.level + '–' + z.high;
      $('#zoneTitle').innerHTML = z.name + '<small>Level ' + z.level + '–' + z.high + '</small>';
      $('#zoneTitle')
        .getAnimations()
        .forEach((a) => a.cancel());
      $('#zoneTitle').animate(
        [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.55 }, { opacity: 0 }],
        { duration: 3200 },
      );
    }
    $('#play').classList.toggle('ghost', !!p.corpse);
    $('#level').textContent = p.level;
    bar('#health', p.hp, s.health);
    bar('#mana', p.mana, s.mana);
    bar('#experience', p.xp, xpFor(p.level));
    const enemy = g.focus?.kind === 'enemy' && g.live(g.focus) && !p.corpse ? g.focus : null;
    $('#target').hidden = !enemy;
    if (enemy) {
      $('#target b').textContent = enemy.name + ' · ' + enemy.level;
      bar('#target .bar', enemy.hp, enemy.max);
    }
    draw($('#mini'));
    conversation.render();
    const active = g.active.slice(0, 3);
    const tracker = p.corpse
      ? 'Find your body'
      : active.length
        ? active.map((q) => q.name + '  ' + p.quests[q.id] + '/' + q.need).join('\n')
        : 'Quest log';
    if (lastText !== tracker) {
      lastText = tracker;
      $('#tracker').textContent = tracker;
    }
    const e = g.nearby(),
      label = $('#interact');
    let hint = '';
    if (p.corpse) hint = e ? 'Revive' : 'Return to body';
    else if (g.fishing) hint = g.time > g.fishing.bite ? 'Splash! Reel in' : 'Waiting for a bite…';
    else if (e) {
      hint =
        {
          enemy: 'Attack ',
          wild: 'Tame ',
          player: 'Greet ',
          chest: 'Open ',
          npc: 'Talk to ',
          herb: 'Gather ',
          shrine: 'Visit ',
          lake: 'Fish at ',
          beacon: 'Light ',
        }[e.kind] + e.name;
    }
    label.hidden = !hint || !!g.flight;
    label.textContent = hint + (navigator.maxTouchPoints ? '' : '  · F');
    const goal = p.corpse || g.routeTarget;
    $('#guidance').textContent = g.flight
      ? 'Flying to ' + g.flight.town
      : goal
        ? direction(p, goal) + ' · ' + Math.ceil(dist(p, goal)) + ' m'
        : p.riding
          ? 'Riding'
          : g.guard > t
            ? 'Shield wall'
            : '';
    actions.forEach((el, i) => {
      const remain = g.cool[i] - t;
      el.querySelector('em').textContent = remain > 0 ? Math.ceil(remain) : i === 3 ? p.potions : '';
      el.classList.toggle('cool', remain > 0);
      el.classList.toggle('active', (i === 0 && g.auto) || (i === 4 && p.riding) || (i === 5 && g.fishing));
      el.disabled = !!p.corpse || !!g.flight;
    });
  }
  function frame(now) {
    const dt = Math.max(0, Math.min(0.09, (now - last) / 1000));
    last = now;
    if (!panel.open && !document.hidden) {
      const axis = (a, b) => Number(keys.has(a)) - Number(keys.has(b));
      g.yaw += axis('arrowright', 'arrowleft') * dt * 2.1;
      input.forward = touch.forward + axis('w', 's') + axis('arrowup', 'arrowdown');
      input.side = touch.side + axis('d', 'a') + axis('e', 'q');
      g.tick(dt, input);
      ambience(g);
      if (g.time >= nextDraw) {
        hud();
        nextDraw = g.time + 0.09;
      }
      if (g.time >= nextSave) {
        g.save();
        nextSave = g.time + 4;
      }
      view.render();
    }
    frameId = requestAnimationFrame(frame);
  }
  frameId = requestAnimationFrame(frame);
  return {
    hero: p,
    save,
    warn(warning) {
      menu.show('Game menu', warning);
    },
    stop() {
      ambience(null);
      cancelAnimationFrame(frameId);
      abort.abort();
      view.dispose();
    },
  };
}
