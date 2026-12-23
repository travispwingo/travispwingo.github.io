// The sign that shows the way to the quest the hero follows: over the goal while that is in the picture, and
// at the rim, with a point towards it, while it is not.
import { Vector3 } from './lib/three.module.min.js';
import { dist } from './realm.js';
import { $, make } from './ui.js';

const spot = new Vector3();
// How far above the ground the sign hangs, in metres, how many pixels more it keeps from the words over a
// head, and from how near the goal speaks for itself.
const over = { npc: [2.6, 92, 7], enemy: [2.2, 44, 9], portal: [5.8, 34, 9] },
  plain = [1.6, 30, 4];
// What it never covers.
const frames = [
  ...['#unit', '#surroundings', '#surroundings .stud', '#tracker', '#target', '#party', '#boss'],
  ...['#chat', '#dock', '#actions button', '#stick', '#interact', '#petbar'],
];

export function waymark(game, camera) {
  const point = make('i'),
    gem = make('b'),
    sign = make('em'),
    far = make('small'),
    el = make('div.waymark', { hidden: true }, point, gem, sign, far);
  $('#tags').append(el);
  let x = 0,
    y = 0,
    shown = false,
    looked = 0,
    boxes = [];
  // Where the frames, the lists and the chat are, looked up a few times a second.
  function measure(dt) {
    looked -= dt;
    if (looked > 0) return;
    looked = 0.4;
    boxes = frames
      .flatMap((sel) => [...document.querySelectorAll(sel)])
      .map((box) => box.getBoundingClientRect())
      .filter((r) => r.width && r.height);
  }
  const under = (r, x, y) => x + 26 > r.left && x - 26 < r.right && y + 44 > r.top && y - 26 < r.bottom;
  const free = (x, y) => !boxes.some((r) => under(r, x, y));
  // Out from under whatever lies there, by the shortest way.
  function step(x, y) {
    for (let round = 0; round < 4; round++)
      for (const r of boxes) {
        if (!under(r, x, y)) continue;
        const ways = [
          [r.left - 27 - x, 0],
          [r.right + 27 - x, 0],
          [0, r.top - 45 - y],
          [0, r.bottom + 27 - y],
        ].filter(([a, b]) => x + a > 26 && x + a < innerWidth - 26 && y + b > 26 && y + b < innerHeight - 44);
        const [best] = ways.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
        if (best) [x, y] = [x + best[0], y + best[1]];
      }
    if (free(x, y)) return [x, y];
    // Between many frames: the nearest free place there is.
    let spare = [x, y],
      least = Infinity;
    for (let a = 27; a < innerWidth - 26; a += 18)
      for (let b = 27; b < innerHeight - 44; b += 18) {
        const far = Math.hypot(a - x, b - y);
        if (far < least && free(a, b)) [spare, least] = [[a, b], far];
      }
    return spare;
  }
  // The rim is an oval around the hero.
  function rim(below) {
    const wide = innerWidth > 840;
    return [
      Math.max(80, innerWidth / 2 - (wide ? 262 : 58)),
      innerHeight * (!wide ? 0.2 : below ? 0.17 : 0.29),
    ];
  }
  // Where the sign belongs just now: [x, y, angle], without an angle over a goal that is in the picture, or null
  // where the goal speaks for itself.
  function place(goal, away, high, room) {
    spot.set(goal.x, game.height(goal.x, goal.z) + high, goal.z).applyMatrix4(camera.matrixWorldInverse);
    const zoom = innerHeight / 2 / Math.tan((camera.fov * Math.PI) / 360),
      depth = -spot.z,
      cx = innerWidth / 2,
      cy = innerHeight * (innerWidth > 840 ? 0.46 : 0.42);
    let dx, dy;
    if (depth > 0.5) {
      const px = cx + (spot.x / depth) * zoom,
        head = innerHeight / 2 - (spot.y / depth) * zoom,
        py = head - room,
        across = px > 30 && px < innerWidth - 30;
      if (across && py > 30 && py < innerHeight * 0.8 && free(px, py)) return [px, py];
      // Too high up for a sign above it: then a person with his own mark is close enough to be seen.
      if (goal.kind === 'npc' && away < 30 && across && head > 90 && head < innerHeight && free(px, head - 40))
        return null;
      [dx, dy] = [px - cx, py - cy];
    } else {
      // Behind the eye: down, and to the side it is on.
      const long = Math.hypot(spot.x, depth) || 1;
      [dx, dy] = [(spot.x / long) * 1e4, (-depth / long) * 1e4];
    }
    const [rx, ry] = rim(dy > 0),
      past = Math.max(1, Math.hypot(dx / rx, dy / ry));
    return [...step(cx + dx / past, cy + dy / past), Math.atan2(dy, dx)];
  }
  return {
    draw(dt) {
      const goal = game.lead,
        away = goal ? dist(goal, game.p) : 0,
        [high, room, near] = over[goal?.kind] ?? plain;
      if (goal) measure(dt);
      const at = goal && away > near ? place(goal, away, high, room) : null,
        fresh = !shown;
      shown = !!at;
      el.hidden = !shown;
      if (!shown) return;
      // From one side of a list to the other it jumps, so it never slides across the writing.
      const ease = fresh || Math.hypot(at[0] - x, at[1] - y) > 36 ? 1 : 1 - Math.exp(-dt * 16);
      x += (at[0] - x) * ease;
      y += (at[1] - y) * ease;
      el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)';
      el.classList.toggle('aside', at.length > 2);
      el.classList.toggle('busy', game.fighting);
      if (at.length > 2) point.style.transform = 'rotate(' + at[2].toFixed(3) + 'rad)';
      const q = game.followed,
        ready = game.progress(q) >= q.need,
        words = Math.round(away) + ' m';
      el.classList.toggle('ready', ready);
      if (!!sign.textContent !== ready) sign.textContent = ready ? '?' : '';
      if (far.textContent !== words) far.textContent = words;
    },
  };
}
