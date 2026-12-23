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

export function waymark(game, camera) {
  const point = make('i'),
    gem = make('b'),
    sign = make('em'),
    far = make('small'),
    el = make('div.waymark', { hidden: true }, point, gem, sign, far);
  $('#tags').append(el);
  let x = 0,
    y = 0,
    shown = false;
  // The rim is an oval that keeps clear of the portraits, the list of quests, the chat and the bar of keys.
  function rim(below) {
    const wide = innerWidth > 840;
    return [
      Math.max(80, innerWidth / 2 - (wide ? 262 : 58)),
      innerHeight * (!wide ? 0.2 : below ? 0.17 : 0.29),
    ];
  }
  return {
    draw(dt) {
      const goal = game.lead,
        away = goal ? dist(goal, game.p) : 0,
        [high, room, near] = over[goal?.kind] ?? plain;
      const wasShown = shown;
      shown = !!goal && away > near;
      el.hidden = !shown;
      if (!shown) return;
      spot.set(goal.x, game.height(goal.x, goal.z) + high, goal.z).applyMatrix4(camera.matrixWorldInverse);
      const middle = innerHeight * (innerWidth > 840 ? 0.46 : 0.42),
        zoom = innerHeight / 2 / Math.tan((camera.fov * Math.PI) / 360),
        depth = -spot.z;
      let dx, dy;
      if (depth > 0.5) {
        dx = (spot.x / depth) * zoom;
        dy = innerHeight / 2 - (spot.y / depth) * zoom - room - middle;
      } else {
        // Behind the eye: down, and to the side it is on.
        const long = Math.hypot(spot.x, depth) || 1;
        dx = (spot.x / long) * 1e4;
        dy = (-depth / long) * 1e4;
      }
      const [rx, ry] = rim(dy > 0),
        past = Math.hypot(dx / rx, dy / ry),
        aside = past > 1;
      if (aside) [dx, dy] = [dx / past, dy / past];
      const ease = wasShown ? 1 - Math.exp(-dt * 16) : 1;
      x += (innerWidth / 2 + dx - x) * ease;
      y += (middle + dy - y) * ease;
      el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-50%)';
      el.classList.toggle('aside', aside);
      el.classList.toggle('busy', game.fighting);
      if (aside) point.style.transform = 'rotate(' + Math.atan2(dy, dx).toFixed(3) + 'rad)';
      const q = game.followed,
        ready = game.progress(q) >= q.need,
        words = Math.round(away) + ' m';
      el.classList.toggle('ready', ready);
      if (!!sign.textContent !== ready) sign.textContent = ready ? '?' : '';
      if (far.textContent !== words) far.textContent = words;
    },
  };
}
