// The window of the map: the picture, which can be pushed, drawn closer and looked at from far away, and
// beside it the quests that lead somewhere (guidebook.js).
import { clamp } from './realm.js';
import { make, message, grip } from './ui.js';
import { setOption } from './settings.js';
import { ledger } from './guidebook.js';

const legend = [
  ['✦', 'Flight'],
  ['!', 'New quest'],
  ['?', 'Turn in'],
  ['◈', 'Dungeon'],
  ['☠', 'Danger'],
];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export function mapbook(g, kit, map) {
  const { p } = g,
    { wide } = map,
    book = ledger(g, kit);
  let atlas, side, shown, bar, home, frame;
  // Only the list and the marks change with a quest. The map stays where the finger has moved it.
  const state = () => book.watch() + !!g.homeward + g.journal.map((q) => q.id + ':' + g.progress(q)).join();
  function turn() {
    const back = grip(side),
      down = side.querySelector('.entries').scrollTop,
      next = book.draw(turn);
    side.replaceWith(next);
    side = next;
    shown = state();
    side.querySelector('.entries').scrollTop = down;
    back(side);
    homeward();
    map(atlas, true);
  }

  // ——— Near and far ———
  const steps = [['world', 'World'], ['land', 'Land'], ['heart', 'Embervale']];
  let here = null; // the land the middle button leads to: the last one he looked at
  function rail() {
    bar = make('div.mapbar', null);
    const views = make('div.segmented', { role: 'group' });
    views.setAttribute('aria-label', 'How far the map shows');
    for (const [step, name] of steps) {
      const b = make('button', { type: 'button', onclick: () => jump(step, here) }, name);
      b.dataset.step = step;
      views.append(b);
    }
    const nearer = (by, sign, name) => {
      const b = make('button.stud', { type: 'button', onclick: () => (wide.zoom(atlas, by), stir()) }, sign);
      b.setAttribute('aria-label', name);
      return b;
    };
    bar.append(views, nearer(1 / 1.6, '−', 'Look from further away'), nearer(1.6, '+', 'Look closer'));
    return bar;
  }
  function jump(step, land) {
    wide.jump(atlas, step, land);
    g.sound('page');
    if (calm.matches) while (wide.glide(1));
    stir();
  }
  // The buttons say what is seen.
  function name() {
    const { land } = wide;
    if (wide.step === 'land' && land !== null) here = land;
    here ??= wide.landAt(p.x, p.z) ?? (g.lead && wide.landAt(g.lead.x, g.lead.z)) ?? g.needy?.id ?? null;
    const card = here === null ? null : g.world.card('g:' + here);
    for (const b of bar.querySelectorAll('[data-step]')) {
      b.setAttribute('aria-pressed', b.dataset.step === wide.step);
      if (b.dataset.step !== 'land') continue;
      const words = card?.name ?? 'Land';
      if (b.textContent !== words) b.textContent = words;
      b.disabled = !card;
    }
  }
  // Draws as long as there is something to draw: the picture glides, or a sheet is still being painted.
  function stir() {
    if (frame) return;
    let last = performance.now();
    const go = (now) => {
      frame = null;
      if (!atlas.isConnected || !wide.open) return;
      const moves = wide.glide(Math.min(0.05, (now - last) / 1000 || 0.016)),
        paints = !moves && wide.busy && wide.work(9);
      last = now;
      if (moves || paints || go.once) map(atlas, true);
      go.once = false;
      name();
      if (moves || wide.busy) frame = requestAnimationFrame(go);
    };
    go.once = true;
    frame = requestAnimationFrame(go);
  }
  // One finger or the mouse pushes the map, two fingers or the wheel bring it closer. Says whether a press
  // was meant as one, not as a push.
  function handle(canvas) {
    const down = new Map();
    let moved = 0,
      apart = 0;
    const at = (e) => {
        const box = canvas.getBoundingClientRect(),
          k = canvas.width / box.width;
        return [(e.clientX - box.left) * k, (e.clientY - box.top) * k, k];
      },
      gap = () => {
        const [a, b] = [...down.values()];
        return [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      };
    canvas.addEventListener('wheel', (e) => {
      if (!wide.open) return;
      e.preventDefault();
      const [x, y] = at(e);
      wide.zoom(canvas, Math.exp(-clamp(e.deltaY * (e.deltaMode ? 24 : 1), -160, 160) * 0.0028), x, y);
      stir();
    }, { passive: false });
    canvas.onpointerdown = (e) => {
      if (!wide.open || e.button) return;
      if (!down.size) moved = 0;
      down.set(e.pointerId, at(e));
      canvas.setPointerCapture(e.pointerId);
      if (down.size === 2) [apart] = gap();
    };
    canvas.onpointermove = (e) => {
      if (!down.has(e.pointerId)) return;
      const was = down.get(e.pointerId),
        now = at(e),
        before = down.size === 2 && gap();
      down.set(e.pointerId, now);
      const [dx, dy] = [now[0] - was[0], now[1] - was[1]];
      moved += Math.hypot(dx, dy) / now[2];
      if (moved < 6) return down.set(e.pointerId, was);
      if (down.size === 2) {
        const [far, x, y] = gap();
        wide.pan(canvas, x - before[1], y - before[2]);
        if (apart > 0 && far > 0) wide.zoom(canvas, far / apart, x, y);
        apart = far;
      } else if (down.size === 1) wide.pan(canvas, dx, dy);
      stir();
    };
    canvas.onpointerup = canvas.onpointercancel = (e) => {
      down.delete(e.pointerId);
      apart = 0;
      // The second finger of a pinch must not count as a press.
      if (down.size) moved = 99;
    };
    return () => moved < 6;
  }
  function choose(spot) {
    if (!wide.open) return kit.go(g.dungeon
      ? spot : { x: clamp(spot.x, -88, 448), z: clamp(spot.z, -268, 88) });
    const land = wide.landAt(spot.x, spot.z),
      heart = spot.x > -90 && spot.x < 450 && spot.z > -270 && spot.z < 90;
    if (wide.step !== 'heart' && heart) return jump('heart');
    if (land === null && !heart) return message('There is nothing but water.', 'refusal');
    if (wide.step === 'world') {
      const { known, heard } = wide.ken;
      if (!known.has(land)
        && !heard.has(land)) return message('Nobody has told you about this land yet.', 'refusal');
      here = land;
      return jump('land', land);
    }
    kit.go(heart ? { x: clamp(spot.x, -88, 448), z: clamp(spot.z, -268, 88) } : spot);
  }
  function homeward() {
    if (!home) return;
    home.textContent = g.homeward ? 'Stop leading me home' : 'Lead me home';
    home.setAttribute('aria-pressed', !!g.homeward);
  }

  return {
    closed: book.forget,
    watch: () => (g.dungeon?.id ?? 'world') + !!p.corpse + wide.open,
    live() {
      if (shown !== state()) return turn();
      book.live();
      if (!frame) map(atlas, true);
    },
    draw(el) {
      atlas = make('canvas', { id: 'atlas', width: g.dungeon ? 1200 : 1620, height: g.dungeon ? 900 : 1080 });
      atlas.setAttribute('role', 'img');
      atlas.setAttribute('aria-label', 'Map. Choose a point to travel there.');
      const far = wide.open,
        spread = make('div.spread' + (far ? '.wide' : ''), null, atlas),
        page = make('div.mapside', null, far && rail(), spread);
      home = null;
      side = book.draw(turn);
      shown = state();
      el.append(make('div.mapbook', null, page, side));
      page.append(
        make(
          'p.note',
          null,
          (g.dungeon
            ? g.dungeon.name + ' · Choose a point to walk there.' : 'Choose a point to run there, ') +
            (g.dungeon ? '' : 'or a number to follow that quest.'),
        ),
      );
      if (!g.dungeon)
        page.append(
          make(
            'ul.legend',
            null,
            legend.map(([mark, what]) => make('li', null, make('b', null, mark), what)),
          ),
        );
      // Where the map is wider than the screen, it opens at the hero.
      const { x } = map.spot(atlas, p, far);
      spread.scrollLeft = x * atlas.clientWidth - spread.clientWidth / 2;
      if (far) {
        wide.begin(atlas);
        name();
        stir();
      }
      map(atlas, true);
      if (!far)
        requestAnimationFrame(() => {
          spread.scrollLeft = map.spot(atlas, p).x * atlas.clientWidth - spread.clientWidth / 2;
        });
      const pressed = handle(atlas);
      atlas.onclick = (e) => {
        if (!pressed()) return;
        const q = map.quest(atlas, e.clientX, e.clientY);
        if (q) {
          // A number at the edge opens the map of the land it points to.
          const goal = map.beyond(q);
          if (goal) jump(wide.landAt(goal.x, goal.z) === null ? 'heart' : 'land', (here = wide.landAt(goal.x, goal.z)));
          g.followQuest(q);
          setOption('guide', true);
          g.sound('page');
          book.choose(q);
          return turn();
        }
        const land = wide.open && wide.step !== 'heart' ? wide.named(atlas, e.clientX, e.clientY) : null;
        if (land !== null && wide.step === 'world') return jump('land', (here = land));
        // Seen from near, the name of a land means its village and not the grass below the letters.
        if (land !== null) return kit.go(g.world.place('g:' + land + ':0'));
        choose(map.place(atlas, e.clientX, e.clientY));
      };
      const foot = make('div.foot.ways');
      if (p.corpse) kit.button('Travel to your body', () => kit.go(p.corpse), true, page);
      else if (g.dungeon)
        kit.button('Leave ' + g.dungeon.name, () => (kit.close('World map'), g.leave()), false, page);
      else {
        page.append(foot);
        home = kit.button('Lead me home',
          () => (g.leadHome(!g.homeward), g.sound('page'), turn()), false, foot);
        homeward();
        kit.button(
          'Find nearest flight trainer',
          () => kit.go(g.pilot, true),
          false,
          foot,
        );
      }
    },
  };
}
