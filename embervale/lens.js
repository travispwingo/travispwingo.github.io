import { Vector3 } from './lib/three.module.min.js';
import { Cover } from './cover.js';
import { Grid } from './grid.js';
import { clamp, waterDepth } from './realm.js';
import { roomAt } from './layout.js';
import { makeway } from './makeway.js';
import { parley } from './parley.js';

// The chase camera. It hangs behind the hero's head on a line that the player turns by hand. Where something
// comes in between, the lens first steps aside or climbs, softly. Whatever is solid cuts the line short: the lens
// moves in at once, and drifts out again when there is room. What still hides the hero then steps aside itself
// (makeway.js).
const head = 1.66; // metres from the ground to the point it looks at
const skin = 0.24; // kept between the lens and whatever stopped it
const wide = 0.2; // half the size of the lens itself: a corner of the picture may not cut a wall either
const EAVES = { out: 1.6, down: 1.2 }; // metres that a roof reaches out over its walls, and how far below their top
const foresight = 0.24; // seconds. It starts to move before something comes in between
export const range = { near: 3.5, far: 18, low: -0.55, high: 1.25 };
// Where else the lens may stand, as [to the side, higher] in radians, and what it costs to go there. The first is
// where the player has put it. Nobody likes to look down on a hero's hat: that is dear.
const STANDS = [
  [0, 0], [0.24, 0.03], [-0.24, 0.03], [0, 0.17], [0, -0.17], [0.45, 0.08], [-0.45, 0.08], [0.26, 0.24],
  [-0.26, 0.24], [0, 0.4], [0.8, 0.12], [-0.8, 0.12], [0.55, 0.42], [-0.55, 0.42], [0, 0.75], [1.2, 0.3],
  [-1.2, 0.3], [0.7, 0.85], [-0.7, 0.85],
].map(([side, up]) => ({ side, up, cost: Math.abs(side) * 0.9 + Math.abs(up) * 0.75
  + Math.max(0, up - 0.5) * 1.4 }));
const AMPLE = 3.3; // metres that the lens keeps from his head, if the player does not come nearer himself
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

export function chase(game, camera, scene, country) {
  const cover = new Cover(),
    gates = makeway(game, scene, country),
    trunks = new Grid(scene.userData.terrain.trunks);
  const pivot = new Vector3(),
    way = new Vector3(),
    ahead = new Vector3(),
    spot = new Vector3(),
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
    gap = zoom,
    spin = 0,
    looked = game.yaw,
    last = performance.now();
  // The stand it is on its way to, how far it has come and how fast it goes, and how long another has been better.
  const stands = STANDS.map((s) => ({ ...s, score: 0, free: 9 }));
  let stand = stands[0],
    turn = 0,
    better = 0,
    // Seconds since he came here by magic, on a skywing or into the world.
    here = 0;
  const off = { side: 0, up: 0, dside: 0, dup: 0 };

  // Towns are raised one by one while the hero wanders. One new wall a frame is sorted without a hitch.
  function gather() {
    for (const child of scene.children)
      for (const mesh of child.userData.walls ?? [child]) {
        if (mesh.isInstancedMesh || !mesh.material?.userData.blocks || cover.has(mesh)) continue;
        return cover.add(mesh);
      }
  }
  // The nearest trunk on the line from `from` towards `way`, and the nearest wall. In the open land the rules know
  // everything that stops a walker, houses as well, and so nothing there is sorted for the lens.
  function trunk(from, far) {
    const flat = Math.hypot(way.x, way.z),
      found = { trunks: far, walls: far },
      standing = game.afield ? game.solids : trunks;
    if (flat < 1e-3) return found;
    const [dx, dz] = [way.x / flat, way.z / flat];
    const seen = new Set();
    for (let step = 0; step <= far * flat + 4; step += 4)
      for (const s of standing.near(from.x + dx * step, from.z + dz * step)) {
        if (seen.has(s)) continue;
        seen.add(s);
        const x = s.x - from.x,
          z = s.z - from.z,
          along = x * dx + z * dz,
          aside = Math.abs(x * dz - z * dx),
          r = s.r + wide,
          rim = s.roof ? r + EAVES.out : r;
        if (along < 0 || aside >= rim || s.light || gates.yields(s)) continue;
        const foot = s.y ?? game.height(s.x, s.z),
          half = Math.sqrt(rim * rim - aside * aside),
          // A trunk as thick as a tower is not passed in a moment.
          kind = s.wall || s.roof || s.r > 1 ? 'walls' : 'trunks';
        let at = aside < r ? Math.max(0, along - Math.sqrt(r * r - aside * aside)) / flat : far;
        if (s.roof) {
          // The line meets the eaves where it has climbed as high as they hang.
          const rise = foot + s.h - EAVES.down - from.y,
            meets = Math.max(0, (along - half) / flat, rise <= 0 ? 0 : way.y > 0 ? rise / way.y : far);
          if (meets * flat < along + half) at = Math.min(at, meets);
        }
        if (at >= found[kind]) continue;
        const y = from.y + way.y * at;
        if (y < foot + (s.roof ?? s.h ?? 5) && y > foot - 0.5) found[kind] = at;
      }
    return found;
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
  // Where the line comes in under the roof of an inn. In the open land its walls are circles with a gap for the door.
  // Through the door the lens may stand in the room. Over it, it would slip in and look out of the gable.
  function eaves(from, far) {
    if (!game.afield || roomAt(from.x, from.z)) return far;
    // Metres above the floor of the room at this place, or a very large number outside.
    const over = (at) => {
      const [x, z] = [from.x + way.x * at, from.z + way.z * at];
      return roomAt(x, z) ? from.y + way.y * at - game.height(x, z) : 99;
    };
    let out = 0,
      inside = false;
    for (let at = Math.min(0.9, far); ; at = Math.min(at + 0.9, far)) {
      const high = over(at);
      if (inside && high < 99 && high > 3.3) return out;
      if (!inside && high < 6.4) {
        for (let k = 0, step = (at - out) / 2; k < 5; k++, step /= 2) if (over(out + step) === 99) out += step;
        if (over(out + 0.1) > 2.5) return Math.max(0, out - 0.7); // the wall itself, and the boards before it
        inside = true;
      }
      if (at >= far) return far;
      out = at;
    }
  }
  // Whether the line from a head to where the lens would stand is free of walls and trunks.
  function open(head, place) {
    way.subVectors(place, head);
    const far = way.length();
    way.divideScalar(far || 1);
    const standing = trunk(head, far);
    return Math.min(cover.along(head, way, far), ground(head, far), eaves(head, far), standing.walls,
      standing.trunks) > far - 0.15;
  }
  const talk = parley(game, { open, weigh: (place, head, but) => gates.weigh(place, head, true, but) });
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
    const open = best,
      soil = ground(from, best);
    best = eaves(from, soil);
    const standing = game.dungeon ? null : trunk(from, best + skin);
    if (standing) best = Math.min(best, standing.walls - skin);
    best = Math.max(0.25, best);
    return { walls: best, trunks: standing ? Math.max(0.25, Math.min(best, standing.trunks - skin)) : best,
      lies: soil < open && best > soil - 0.01 };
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

  // How bad a stand would be: what hides him there, and how close the lens would have to come.
  function judge(one, from, yaw, angle, far, least, slow) {
    const tall = Math.min(range.high, angle + one.up),
      { walls, trunks, lies } = room(from, yaw + one.side, tall, far),
      // Whoever lays the lens on the ground to look up at the sky wants it there. A thin trunk counts as soon as he
      // stands still in front of it.
      free = lies && angle < 0.1 ? far : slow ? trunks : walls,
      flat = Math.cos(tall) * walls;
    way.set(from.x - Math.sin(yaw + one.side) * flat, from.y + Math.sin(tall) * walls,
      from.z + Math.cos(yaw + one.side) * flat);
    one.score = one.cost + gates.weigh(spot.copy(way), from, slow) + Math.max(0, least - free) * 1.6 +
      Math.max(0, Math.min(far, 6) - free) * 0.15;
    one.free = free;
  }
  // Two of the stands are judged in each picture, more where it is tight, and all where the hero has just arrived.
  // The lens goes only where it is much better, and comes back when it has been good there for a while.
  function choose(from, yaw, angle, far, dt, { now, slow, roof }) {
    const least = Math.min(far, roof ? 2.4 : AMPLE),
      held = stand.free;
    if (!now) judge(stand, from, yaw, angle, far, least, slow);
    // The houses round somebody who has just arrived may come a moment after him, and one of them right behind
    // his back. Then the lens is simply elsewhere, as if it had known.
    now ||= here < 2 && held - stand.free > 1 && stand.free < least - 0.2;
    if (now) for (const one of stands) judge(one, from, yaw, angle, far, least, slow);
    else {
      for (let k = stand.free < least - 0.2 ? 4 : 1; k; k--)
        judge(stands[turn = (turn + 1) % stands.length], from, yaw, angle, far, least, slow);
    }
    let best = stand;
    for (const one of stands) if (one.score < best.score - (one.cost < stand.cost ? 0.1 : 0.4)) best = one;
    better = best === stand ? 0 : better + dt;
    const tight = stand.free < least - 0.2;
    if (now || better > (tight ? 0.05 : best.cost < stand.cost ? 1.1 : slow ? 0.25 : 0.6)) {
      stand = best;
      better = 0;
    }
    if (now) Object.assign(off, { side: stand.side, up: stand.up, dside: 0, dup: 0 });
    // As if on a soft spring, so that it neither starts nor ends with a jerk.
    const pull = tight ? 70 : 14;
    for (const [at, pace] of [['side', 'dside'], ['up', 'dup']]) {
      off[pace] += ((stand[at] - off[at]) * pull - off[pace] * 2 * Math.sqrt(pull)) * dt;
      off[at] += off[pace] * dt;
    }
    return now;
  }

  return {
    pivot,
    // Metres between the lens and the hero's head.
    get distance() {
      return gap;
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
          // Nobody wants to look into a head from within.
          gap = Math.hypot(from.x - X, from.z - Z) - broad,
          dim = 0.28 * smooth(gap, 0.5, 1.1);
        least = Math.min(least, smooth(aside, 0, 0.5) * (gap < 0.5 ? 0 : 1 - dim) + dim);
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
      // Whoever arrives and looks elsewhere has not turned round.
      spin = moved ? 0 : spin + (clamp(wrap(yaw - looked) / dt, -4, 4) - spin) * ease(12);
      here = moved ? 0 : here + dt;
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
      gates.gather(pivot);
      const roams = !game.dungeon && !flying;
      let anew = moved;
      if (roams) {
        ahead.copy(pivot).addScaledVector(speed, 0.5);
        ahead.y += game.height(ahead.x, ahead.z) - game.height(pivot.x, pivot.z);
        anew = choose(ahead, yaw, slope + lift + over, wish, dt, { now: moved, slow: speed.lengthSq() < 4, roof });
      } else {
        stand = stands[0];
        off.side -= off.side * ease(4);
        off.up -= off.up * ease(4);
      }
      yaw += off.side;
      const plain = slope + lift + over,
        angle = clamp(plain + off.up, range.low, Math.max(range.high, plain)),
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
      // What lies ahead draws the lens in early, but never all the way: a wall that is only passed is no wall yet.
      const goal = Math.min(now.walls, Math.max(soon.walls, Math.min(now.walls, AMPLE)), stays ? now.trunks : Infinity);
      clear = goal > shown + 0.02 ? clear + dt : 0;
      // How long nothing has been in the way at all. Then the wheel is obeyed at once.
      free = goal < wish - 0.05 ? 0 : free + dt;
      if (goal < shown && !anew) {
        shown += (goal - shown) * ease(14);
        // Already behind a wall: be out of there within a few frames.
        if (shown > now.walls) shown = Math.max(now.walls, shown - 48 * dt);
      } else if (anew) shown = goal;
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
      const other = talk.look(camera, at, yaw, dt);
      gap = other ? camera.position.distanceTo(pivot) : shown;
      gates.clear(camera, other ? [pivot, other] : [pivot], dt, moved);
    },
  };
}
