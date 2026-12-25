// How the lens looks on while two people talk: over the hero's left shoulder, over his right one, or from the
// side, whichever shows both heads, and with the two of them in that part of the picture that the window leaves
// free. As soon as the player turns the lens himself, it is his again.
import { Vector3 } from './lib/three.module.min.js';
import { clamp } from './realm.js';
import { windowNamed } from './desk.js';

// [radians from the line between the two, metres beyond the hero, metres of height above the heads, cost]
const POSES = [
  [0.72, 3.3, 0.5, 0], [-0.72, 3.3, 0.5, 0], [1.3, 3.3, 0.35, 0.3], [-1.3, 3.3, 0.35, 0.3], [0.9, 3.2, 0.9, 0.35],
  [-0.9, 3.2, 0.9, 0.35], [0.72, 2.2, 0.45, 0.4], [-0.72, 2.2, 0.45, 0.4], [1.9, 3.2, 0.7, 0.7],
  [-1.9, 3.2, 0.7, 0.7],
];
const HEAD = 1.62, // metres from the ground to the eyes of somebody who stands
  SOON = 0.7, // seconds from one view to the other
  AGAIN = 0.8; // and between two looks whether both heads are still free
const wrap = (angle) => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));

// `open(from, to)` tells whether nothing solid lies between two places, `weigh(p, head, but)` how much else does.
export function parley(game, { open, weigh }) {
  const his = new Vector3(),
    other = new Vector3(),
    middle = new Vector3(),
    place = new Vector3(),
    best = new Vector3(),
    at = new Vector3(),
    aim = new Vector3();
  let who = null,
    held = null, // the talk in which the player has taken the lens
    looked = 0,
    share = 0,
    asked = 0,
    fresh = false;
  function choose(yaw) {
    const line = Math.atan2(other.x - his.x, his.z - other.z),
      apart = Math.hypot(other.x - his.x, other.z - his.z);
    middle.lerpVectors(his, other, 0.5);
    let least = Infinity;
    for (const [side, back, up, cost] of POSES) {
      const turn = line + side,
        far = back + (apart / 2) * Math.abs(Math.cos(side));
      place.set(middle.x - Math.sin(turn) * far, middle.y + up, middle.z + Math.cos(turn) * far);
      place.y = Math.max(place.y, game.height(place.x, place.z) + 0.7);
      let score = cost + Math.abs(wrap(turn - yaw)) * 0.25 + (best.distanceTo(place) < 0.4 ? -0.4 : 0);
      for (const head of [his, other]) score += (open(head, place) ? 0 : 6) + 1.5 * weigh(place, head, who);
      if (score >= least) continue;
      least = score;
      aim.copy(place);
    }
    best.copy(aim);
    return least < 6;
  }
  return {
    // Moves the camera from where it hangs towards the view of the talk. `foot` is where the hero stands. Answers
    // the other head, or null when nobody talks.
    look(camera, foot, yaw, dt) {
      const near = game.flight || game.dungeon || game.moving ? null : windowNamed('npc')?.near,
        talking = near && near.race !== undefined && near !== held ? near : null;
      if (!windowNamed('npc')) held = null;
      if (talking && talking !== who && share < 0.05) {
        who = talking;
        fresh = true;
        looked = yaw;
        asked = 0;
      }
      if (talking && Math.abs(wrap(yaw - looked)) > 0.03) held = near;
      const on = talking && talking === who && held !== near;
      if (!who) return null;
      if (on) {
        his.set(foot.x, foot.y + HEAD, foot.z);
        other.set(who.x, game.height(who.x, who.z) + HEAD, who.z);
        if ((asked -= dt) <= 0) {
          asked = AGAIN;
          if (!choose(yaw)) held = near;
        }
        if (fresh) at.copy(best);
        else at.lerp(best, 1 - Math.exp(-dt * 4));
        fresh = false;
      }
      share = clamp(share + (on ? dt : -dt) / SOON, 0, 1);
      if (!share) {
        who = null;
        return null;
      }
      show(camera, share * share * (3 - 2 * share));
      return other;
    },
  };
  function show(camera, part) {
    const from = camera.quaternion.clone();
    middle.lerpVectors(his, other, 0.5);
    camera.position.lerp(at, part);
    camera.lookAt(middle.x, middle.y - 0.12, middle.z);
    // The window lies on the left. What is told in the middle of the screen has the same middle (desk.js).
    const free = parseFloat(document.querySelector('#play').style.getPropertyValue('--middle')),
      off = free > 100 ? (free / innerWidth - 0.5) * 0.85 : 0;
    camera.rotateY(Math.atan(2 * off * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect));
    camera.quaternion.slerpQuaternions(from, camera.quaternion.clone(), part);
  }
}
