import { chat } from './chat.js';
import { Realm, direction } from './simulation.js';
import { dist } from './realm.js';
import { save as keep } from './heroes.js';
import { viewport, foresee, foreseen } from './view.js';
import { menus } from './panels.js';
import { cartography } from './map.js';
import { heads } from './hud.js';
import { windowNamed } from './desk.js';
import { studio } from './studio.js';
import { $, message } from './ui.js';
import { ambience, sound } from './audio.js';
import { lowerCurtain, liftCurtain, fillCurtain, curtainSays } from './crossing.js';
import { inSteps, pastime } from './steps.js';
import { interfaceWork } from './prewarm.js';
import { wardrobeWork } from './wardrobe.js';
import { farther } from './roadbook.js';
import { steering } from './steering.js';
import { pointerFor } from './pointers.js';
import { actionOf, options, setOption } from './settings.js';

const steps = 540; // how many there are to a world, more or less, for the bar on the curtain
export async function play(p, api) {
  const abort = new AbortController(),
    signal = abort.signal;
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal });
  // Whether he is safe. What to say when he is not is decided in main.js.
  const save = (important = false) => keep(p, { snapshot: g.snapshot(), important });
  const g = new Realm(p, {
    // Finished quests, new levels and feats get a banner of their own.
    say: (text) => message(/^(Quest complete|Level \d|Feat earned)/.test(text) ? '' : text),
    sound,
    save: () => save(),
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
  foresee(p);
  // Paint, icons and the map are made while the land is on its way from the worker.
  let draw;
  const chores = pastime((function* () {
    yield* wardrobeWork();
    yield* interfaceWork(p);
    draw = yield* cartography(g);
  })());
  const left = Math.max(40, steps - foreseen(p)),
    view = await inSteps(viewport(g, signal), (n) => fillCurtain(0.2 + 0.65 * Math.min(1, n / left)), 30, chores);
  await inSteps(chores.rest());
  const faces = studio(),
    menu = menus(g, api, { map: draw, studio: faces });
  const canvas = $('#view'),
    panel = $('#panel');
  let input = { forward: 0, side: 0 },
    frameId,
    last = performance.now(),
    nextDraw = 0,
    nextSave = 3,
    reminded = false,
    zoneId = -1,
    delve = g.dungeon,
    // Time stands still behind the painted curtain until the new surroundings are drawing smoothly.
    arriving = { calm: 0, frames: 0, since: performance.now() },
    arrived,
    blind = false,
    cursor = null;
  function cast(id) {
    g.use(id);
    hud();
  }
  const frames = heads(g, { studio: faces, menu, cast });
  Object.assign(g.events, frames.events);
  // The key and the button do what the button says, even when something else has come nearer since.
  let offered = null;
  function interact() {
    const there = offered && g.live(offered) && dist(offered, p) < 6;
    if (!frames.act('interact')) g.interact(there ? offered : undefined, false);
    hud();
  }
  for (const btn of document.querySelectorAll('[data-panel]'))
    btn.onclick = () => menu.key(btn.dataset.panel);
  $('#interact').onclick = interact;
  $('#jump').onclick = () => hand.jump(input);
  const conversation = chat(g, menu, on, () => hand.release());
  menu.onMention(conversation.mention);
  // What a press on the world means. The left button chooses, the right one acts, and a finger does both.
  function click(x, y, button) {
    if (g.flight) return;
    const e = view.under(x, y),
      acts = button !== 0,
      walks = button === 'tap' || options.clickMove;
    // Things cannot be chosen, only used.
    const thing = e && !['enemy', 'npc', 'player'].includes(e.kind);
    if (e && (acts || thing)) g.interact(e);
    else if (e) g.pick(e);
    else if (walks) g.route(view.spot(x, y));
    else if (!g.fighting) g.focus = null;
    hud();
  }
  // Everything that keys and spare mouse buttons ask for, by the names in settings.js.
  function act(e) {
    const id = actionOf(e);
    if (!id) return false;
    if (e.repeat || menu.act(id) || frames.act(id)) return true;
    if (id === 'jump') hand.jump(input);
    else if (id === 'autorun') hand.run();
    else if (id === 'sit') hand.sit();
    else if (id === 'interact') interact();
    else if (id === 'attack') g.attack();
    else if (id === 'next' || id === 'previous') g.select(id === 'previous');
    else if (id === 'zoomIn' || id === 'zoomOut') view.zoom(id === 'zoomIn' ? -1.4 : 1.4);
    else if (id === 'guide') {
      setOption('guide', !options.guide);
      const none = options.guide && !g.followed ? ' Choose a quest on your map.' : '';
      message((options.guide ? 'The way is shown.' : 'The way is hidden.') + none);
    }
    else if (id === 'plates') setOption('plates', !options.plates);
    else if (id === 'chat' || id === 'command') conversation.open(id === 'command' ? '/' : '');
    else hand.held.add(id);
    return true;
  }
  const hand = steering(g, view, { canvas, on, click, act });
  on(window, 'keydown', (e) => {
    if (panel.takes(e) || !act(e)) return;
    e.preventDefault();
  });
  // A key that changed its meaning while it was down (Shift, a window) still lets go.
  on(window, 'keyup', (e) => hand.held.delete(actionOf(e)));
  on(panel, 'close', () => hand.held.clear());
  on(
    window,
    'pointermove',
    (e) => (cursor = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY, over: e.target === canvas } : null),
  );
  // Look for whatever lies under the pointer a few times a second: people walk past it as well.
  function hover() {
    const idle = cursor?.over && !hand.dragging && !g.flight;
    g.hover = idle ? view.under(cursor.x, cursor.y) : null;
    canvas.style.cursor = pointerFor(g, g.hover);
  }
  on(window, 'pagehide', () => save(true));
  on(document, 'visibilitychange', () => {
    hand.release();
    if (document.hidden) save(true);
  });
  // The system may take the graphics card away at any time: a laptop sleeps, a driver restarts. The hero is saved
  // and waits behind the curtain. As soon as the card is back, the world is built afresh around him.
  on(canvas, 'webglcontextlost', (e) => {
    e.preventDefault();
    blind = true;
    save(true);
    hand.release();
    ambience(null);
    lowerCurtain(g.zone, p.race);
    curtainSays('The picture went out for a moment. ' + p.name + ' is safe, please wait…');
    setTimeout(() => {
      if (!blind || signal.aborted) return;
      curtainSays('Your graphics card is still away. Click here to load the page again.', true);
    }, 5000);
  });
  on(canvas, 'webglcontextrestored', () => {
    curtainSays('The picture is back. One moment…');
    api.again(Object.assign(p, g.snapshot()));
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
    const e = (offered = g.nearby());
    // Whoever is already spoken to needs no button for it.
    if (e && windowNamed('npc')?.near === e) return '';
    if (p.corpse) return !e ? 'Return to body' : e.kind === 'shrine' ? 'Speak with the angel' : 'Revive';
    if (g.fishing) return g.time > g.fishing.bite ? 'Splash! Reel in' : 'Waiting for a bite…';
    if (!e) return '';
    if (g.lootable(e)) return 'Loot ' + e.name;
    if (e.kind === 'enemy' && g.auto) return '';
    if (e.label) return e.label;
    return (e.to < 6 ? 'Take the ' : verbs[e.kind]) + e.name.replace(/^Way/, 'way');
  }
  function hud() {
    const z = g.zone;
    if (zoneId !== z.id) {
      zoneId = z.id;
      $('#region').textContent = z.name + ' · ' + z.level + '–' + z.high;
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
        ? direction(p, goal) + ' · ' + farther(g.distanceTo(goal, 'run'))
        : p.riding
          ? 'Riding'
          : '';
  }
  const ready = new Promise((resolve) => (arrived = resolve));
  // Shaders compile while the first few frames are drawn. Wait for a short even run of them.
  function settle(gap) {
    arriving.frames++;
    arriving.calm = gap < 45 && !view.crowded ? arriving.calm + 1 : 0;
    fillCurtain(0.86 + 0.025 * arriving.calm);
    const waited = performance.now() - arriving.since;
    if ((arriving.calm < 5 || waited < arriving.least) && waited < 6000) return;
    arriving = null;
    arrived();
    liftCurtain();
  }
  function frame(now) {
    // Asked for first, so that a mistake in one frame is only that, and does not stop the world for good.
    frameId = requestAnimationFrame(frame);
    const gap = now - last;
    const dt = Math.max(0, Math.min(0.09, (now - last) / 1000));
    last = now;
    if (!panel.pauses && !document.hidden && !blind) {
      g.walks = options.clickMove;
      input = hand.update(dt);
      // Before the world moves: whoever left among foes may be struck in the very first moment, and that is heard.
      ambience(g);
      if (!arriving || !arriving.frames) {
        g.tick(dt, input);
        p.played += dt;
      }
      if (delve !== g.dungeon) {
        delve = g.dungeon;
        nextDraw = 0;
        arriving = { calm: 0, frames: 1, since: performance.now(), least: 900 };
        lowerCurtain(g.zone, p.race);
      }
      if (g.time >= nextDraw) {
        hover();
        hud();
        nextDraw = g.time + 0.09;
      }
      if (g.time >= nextSave) {
        g.save();
        nextSave = g.time + 4;
        // Nobody is asked for anything in the first minutes after coming in.
        if (!reminded && g.time > 150 && !g.fighting && !g.flight) reminded = api.remind(p);
      }
      frames.frame();
      view.render();
      if (arriving) settle(gap);
    }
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
      // The page's own buttons would remember the whole journey until the next one starts.
      for (const btn of document.querySelectorAll('[data-panel], #interact, #jump')) btn.onclick = null;
    },
  };
}
