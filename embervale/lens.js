import { Vector3 } from './lib/three.module.min.js';
import { Cover } from './cover.js';
import { Grid } from './travel.js';
import { clamp, waterDepth } from './realm.js';
import { roomAt } from './layout.js';

// The chase camera. It hangs behind the hero's head on a line that the player turns by hand. Whatever is solid
// cuts that line short: the lens moves in at once, and drifts out again when there is room.
const head = 1.66; // metres from the ground to the point it looks at
const skin = 0.24; // kept between the lens and whatever stopped it
const wide = 0.2; // half the size of the lens itself: a corner of the picture may not cut a wall either
const foresight = 0.24; // seconds. It starts to move before something comes in between
export const range = { near: 3.5, far: 18, low: -0.55, high: 1.25 };
const corners = [
  [0, 0],
  [wide, wide],
  [-wide, wide],
  [wide, -wide],
  [-wide, -wide],
];
const smooth = (n, a, b) => {
  const u = clamp((n - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
const wrap = (angle) => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));

export function chase(game, camera, scene) {
  const cover = new Cover(),
    trunks = new Grid(scene.userData.terrain.trunks);
  const pivot = new Vector3(),
    way = new Vector3(),
    ahead = new Vector3(),
    speed = new Vector3();
  let zoom = 8.6,
    tilt = 0.29,
    // What is on the screen now, each easing towards what is asked for.
    shown = zoom,
    wish = zoom,
    slope = tilt,
    lift = 0,
    over = 0,
    clear = 0,
    free = 9,
    behind = 0,
    spin = 0,
    looked = game.yaw,
    last = performance.now();

  // Towns are raised one by one while the hero wanders. One new wall a frame is sorted without a hitch.
  function gather() {
    for (const child of scene.children)
      for (const mesh of child.userData.walls ?? [child]) {
        if (mesh.isInstancedMesh || !mesh.material?.userData.blocks || cover.has(mesh)) continue;
        return cover.add(mesh);
      }
  }
  // The nearest trunk on the line from `from` towards `way`.
  function trunk(from, far) {
    const flat = Math.hypot(way.x, way.z);
    if (flat < 1e-3) return far;
    const [dx, dz] = [way.x / flat, way.z / flat];
    let best = far;
    const seen = new Set();
    for (let step = 0; step <= far * flat + 4; step += 4)
      for (const s of trunks.near(from.x + dx * step, from.z + dz * step)) {
        if (seen.has(s)) continue;
        seen.add(s);
        const x = s.x - from.x,
          z = s.z - from.z,
          along = x * dx + z * dz,
          aside = Math.abs(x * dz - z * dx),
          r = s.r + wide;
        if (along < 0 || aside >= r) continue;
        const at = Math.max(0, along - Math.sqrt(r * r - aside * aside)) / flat;
        if (at < best && from.y + way.y * at < game.height(s.x, s.z) + (s.h ?? 5)) best = at;
      }
    return best;
  }
  // The first place where the line comes closer than a hand's breadth to the ground, or to the water.
  function ground(from, far) {
    const steps = Math.ceil(far / 0.9);
    let before = 1;
    for (let i = 1; i <= steps; i++) {
      const at = (far * i) / steps,
        [x, z] = [from.x + way.x * at, from.z + way.z * at],
        over = from.y + way.y * at - game.height(x, z) - 0.4 - Math.max(0, waterDepth(x, z) - 0.25);
      if (over < 0) return at - ((far / steps) * -over) / Math.max(1e-3, before - over);
      before = over;
    }
    return far;
  }
  // How far the lens may stand from this point in this direction: before walls and hills, and before trunks.
  function room(from, yaw, angle, far) {
    const flat = Math.cos(angle),
      aim = [-Math.sin(yaw) * flat, Math.sin(angle), Math.cos(yaw) * flat],
      right = [Math.cos(yaw), 0, Math.sin(yaw)],
      up = [Math.sin(yaw) * Math.sin(angle), flat, -Math.cos(yaw) * Math.sin(angle)];
    let best = far;
    for (const [a, b] of corners) {
      way.set(...aim.map((n, i) => n * far + right[i] * a + up[i] * b));
      const length = way.length();
      way.divideScalar(length);
      best = Math.min(best, (cover.along(from, way, length + skin) - skin) * (far / length));
    }
    way.set(...aim);
    best = Math.max(0.25, ground(from, best));
    return { walls: best, trunks: game.dungeon ? best : Math.max(0.25, trunk(from, best + skin) - skin) };
  }
  // On a hillside the lens first climbs a little, and only then comes closer.
  function climb(yaw, angle, far) {
    if (game.dungeon) return 0;
    let need = 0;
    for (const u of [0.35, 0.65, 1]) {
      const back = u * far * Math.cos(angle),
        y = game.height(pivot.x - Math.sin(yaw) * back, pivot.z + Math.cos(yaw) * back) + 1.05;
      need = Math.max(need, Math.atan2(y - pivot.y, back) - angle);
    }
    // Whoever lowers the lens to look up at a tower wants it down there.
    return Math.min(need, 0.3) * smooth(angle, 0.06, 0.2);
  }
  // Something low that fights right behind the hero is hidden by his back. The lens then climbs until it looks over
  // his shoulder at it. `foe` is where it stands and how tall it is.
  function peer(foe, yaw, angle, far) {
    if (!foe) return 0;
    const dx = foe.x - pivot.x,
      dz = foe.z - pivot.z,
      away = Math.hypot(dx, dz) || 1,
      ahead = smooth((dx * Math.sin(yaw) - dz * Math.cos(yaw)) / away, 0.7, 0.92),
      crown = pivot.y + 0.3; // the top of his head, and of his shoulders
    const need = Math.atan((crown - foe.y - foe.tall * 0.24) / away) + 0.3 / far - angle;
    return clamp(need, 0, 0.26) * ahead * smooth(angle, 0.06, 0.2);
  }

  return {
    pivot,
    // Metres between the lens and the hero's head.
    get distance() {
      return shown;
    },
    tilt(dy) {
      tilt = clamp(tilt + dy, range.low, range.high);
    },
    zoom(n) {
      zoom = clamp(zoom + n, range.near, range.far);
    },
    // How solid a body may be shown: 1, or less while it stands between the lens and the hero.
    solidity({ x, z, yaw = 0 }, y, tall, long, broad) {
      const from = camera.position,
        dx = pivot.x - from.x,
        dz = pivot.z - from.z,
        flat = dx * dx + dz * dz || 1;
      let least = 1;
      for (const k of long > broad * 1.3 ? [-0.75, -0.4, 0, 0.4, 0.75] : [0]) {
        const X = x + Math.sin(yaw) * long * k,
          Z = z + Math.cos(yaw) * long * k,
          u = clamp(((X - from.x) * dx + (Z - from.z) * dz) / flat, 0, 1);
        // Beside the hero, or in front of him.
        if (u > 0.94) continue;
        const level = from.y + (pivot.y - from.y) * u;
        if (level > y + tall + 0.15) continue;
        const aside = Math.hypot(from.x + dx * u - X, from.z + dz * u - Z) - broad,
          close = Math.hypot(from.x - X, from.z - Z) - broad < 0.9;
        least = Math.min(least, smooth(aside, 0, 0.5) * (1 - (close ? 0.1 : 0.28)) + (close ? 0.1 : 0.28));
      }
      return least;
    },
    // Whether nothing solid hides this place from the lens.
    sees(x, y, z) {
      way.set(x, y, z).sub(camera.position);
      const far = way.length();
      return cover.along(camera.position, way.divideScalar(far || 1), far) > far - 0.6;
    },
    // `at` is where the hero's feet are drawn, `raise` whatever lifts the head (a saddle, half a leap),
    // `cruise` 0 to 1 through a flight, `foe` whom he fights.
    follow(at, raise, yaw, cruise, foe) {
      const moment = performance.now(),
        dt = clamp((moment - last) / 1000, 0.001, 0.1);
      last = moment;
      gather();
      const y = at.y + head + raise,
        // Magic moves the hero, and the lens is simply there.
        moved = Math.hypot(at.x - pivot.x, at.z - pivot.z) > 6;
      const ease = (rate) => (moved ? 1 : 1 - Math.exp(-dt * rate));
      if (moved) speed.set(0, 0, 0);
      else speed.set((at.x - pivot.x) / dt, 0, (at.z - pivot.z) / dt);
      // Small humps in the ground do not shake the picture.
      pivot.set(at.x, moved || cruise > 0 ? y : pivot.y + (y - pivot.y) * ease(13), at.z);
      spin += (clamp(wrap(yaw - looked) / dt, -4, 4) - spin) * ease(12);
      looked = yaw;
      const flying = cruise !== null;
      // Under a roof it keeps closer, and below the beams and the chandelier.
      const roof = !game.dungeon && roomAt(at.x, at.z),
        most = roof ? 4.6 : range.far;
      slope += ((flying ? 0.64 - 0.341 * cruise : tilt - (roof ? 0.13 : 0)) - slope) * ease(flying ? 2.2 : 16);
      wish += ((flying ? 13 - 2.6 * cruise : Math.min(zoom, most)) - wish) * ease(flying ? 2.2 : zoom > most ? 4 : 11);
      lift += (climb(yaw, slope, wish) - lift) * ease(3.5);
      const lean = peer(foe, yaw, slope + lift, wish);
      over += (lean - over) * ease(2.6);
      // A small step aside does the rest: he no longer stands in line with it.
      yaw -= over;
      const angle = slope + lift + over,
        now = room(pivot, yaw, angle, wish);
      let soon = now;
      if (speed.lengthSq() > 1 || Math.abs(spin) > 0.2) {
        ahead.copy(pivot).addScaledVector(speed, foresight);
        ahead.y += game.height(ahead.x, ahead.z) - game.height(pivot.x, pivot.z);
        soon = room(ahead, yaw + spin * foresight, angle, wish);
      }
      // A trunk that is gone again in a moment is not worth a jerk. Everything else is.
      behind = now.trunks < Math.min(now.walls, shown) - 0.05 ? behind + dt : Math.max(0, behind - dt);
      const stays = now === soon || behind > 0.12 || soon.trunks < now.trunks + 0.5;
      const goal = Math.min(now.walls, soon.walls, stays ? now.trunks : Infinity);
      clear = goal > shown + 0.02 ? clear + dt : 0;
      // How long nothing has been in the way at all. Then the wheel is obeyed at once.
      free = goal < wish - 0.05 ? 0 : free + dt;
      if (goal < shown) {
        shown += (goal - shown) * ease(14);
        // Already behind a wall: be out of there within a few frames.
        if (shown > now.walls) shown = Math.max(now.walls, shown - 48 * dt);
      } else if (moved) shown = goal;
      else if (clear > 0.25 || free > 1) shown += Math.min((goal - shown) * ease(free > 1 ? 14 : 3.6), 20 * dt);
      const flat = Math.cos(angle) * shown;
      camera.position.set(
        pivot.x - Math.sin(yaw) * flat,
        pivot.y + Math.sin(angle) * shown,
        pivot.z + Math.cos(yaw) * flat,
      );
      // Look along the line, not at the head: up close the two would part.
      way.set(Math.sin(yaw) * Math.cos(angle), -Math.sin(angle), -Math.cos(yaw) * Math.cos(angle));
      camera.lookAt(way.add(camera.position));
    },
  };
}
