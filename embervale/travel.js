// Getting about: collision, walking and steering, riding, flights, the lantern home, death and the way back.
import { zones, stats, dist, clamp, bounds, waterDepth, tooSteep } from './realm.js';
import { arrivals, detour } from './layout.js';
import { schools, tuned } from './abilities.js';
import { onFloor, dungeonAt } from './dungeons.js';
import { opaque } from './sight.js';

const PI = Math.PI;
export const degrees = (from, to) => Math.atan2(to.x - from.x, from.z - to.z);
export function direction(from, to) {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(Math.round((degrees(from, to) * 4) / PI) + 8) % 8];
}
// Uniform buckets keep the collision test to a handful of circles.
export class Grid {
  constructor(list) {
    this.cells = new Map();
    this.add(list);
  }
  add(list) {
    for (const s of list) {
      const r = s.r + 1;
      for (let x = Math.floor((s.x - r) / 8); x <= Math.floor((s.x + r) / 8); x++)
        for (let z = Math.floor((s.z - r) / 8); z <= Math.floor((s.z + r) / 8); z++) {
          const key = x * 1000 + z;
          if (!this.cells.has(key)) this.cells.set(key, []);
          this.cells.get(key).push(s);
        }
    }
  }
  near(x, z) {
    return this.cells.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8)) || [];
  }
}
export const travel = {
  route(e, interact = false) {
    if (this.flight || !e) return;
    this.clear();
    this.destination = interact ? { entity: e } : { x: e.x, z: e.z };
    if (interact) this.focus = e;
  },
  get routeTarget() {
    return this.destination?.entity ?? this.destination;
  },
  utility(id) {
    const p = this.p,
      s = stats(p);
    if (this.cool[id] > this.time) return this.error('That is not ready yet.');
    if (id === 'mount') {
      if (!p.riding && this.fighting) return this.error('You cannot mount in a fight.');
      if (!p.riding && this.dungeon) return this.error('You cannot ride in here.');
      if (!p.riding && this.swimming) return this.error('You cannot mount in the water.');
      const keep = this.destination;
      this.clear();
      this.destination = keep;
      p.riding = !p.riding;
      this.sound('ride');
      return this.save();
    }
    if (id === 'fish') return this.fish();
    if (id === 'hearth') {
      if (this.fighting) return this.error('You cannot do that in a fight.');
      this.clear();
      p.riding = false;
      this.casting = { name: 'Homeward Lantern', hearth: true, start: this.time, end: this.time + 2.4, school: 'arcane' };
      this.sound('cast');
      return;
    }
    if (!p.potions) return this.error('You have no potions left.');
    p.potions--;
    this.sound('drink');
    this.heal(p, 0.4, { name: 'Health Potion' });
    this.drank();
    this.save();
  },
  // Potions of every kind share one wait.
  drank() {
    this.setCool('potion', 60);
    this.setCool('goodmana', 60);
  },
  home() {
    const p = this.p,
      village = zones[p.hearth],
      [x, z] = arrivals[p.hearth].hearth;
    this.clear();
    p.x = village.x + x;
    p.z = village.z + z;
    this.yaw = 0;
    this.playerYaw = PI;
    this.gather();
    this.setCool('hearth', 60);
    this.effect(p, '', schools.arcane, null, { kind: 'leap', school: 'arcane' });
    this.save();
  },
  // Bring pet and party to the hero after any sudden journey.
  gather() {
    const p = this.p;
    this.trail = [];
    this.headed = this.playerYaw;
    Object.assign(this.pet, this.besides);
    for (const m of this.party) {
      this.fallIn(m);
      m.home = { x: m.x, z: m.z };
    }
    for (const e of this.entities) if (e.engaged) this.disengage(e);
  },
  fly(id) {
    const p = this.p,
      start = this.zone,
      end = zones[id];
    if (!end || start === end || this.flight || p.corpse || !this.nearest((e) => e.role === 'Flight trainer', 5)) return;
    if (p.coin < 5) return this.error('You need 5c for that flight.');
    p.coin -= 5;
    p.riding = false;
    this.clear();
    const [x, z] = arrivals[id].landing;
    this.flight = {
      town: end.town,
      from: { x: p.x, z: p.z },
      end: { x: end.x + x, z: end.z + z },
      start: this.time,
      duration: 5 + dist(start, end) / 56,
    };
    this.sound('flight');
    this.playerYaw = PI - degrees(p, this.flight.end);
    this.say('Skywing bound for ' + end.town);
    this.save();
  },
  // The road of the air. Answers whether the hero is still on it.
  soar() {
    const f = this.flight,
      p = this.p,
      a = clamp((this.time - f.start) / f.duration, 0, 1);
    p.x = f.from.x + (f.end.x - f.from.x) * a;
    p.z = f.from.z + (f.end.z - f.from.z) * a;
    this.altitude = Math.sin(a * PI) * 36;
    if (a < 1) return;
    this.flight = null;
    this.altitude = 0;
    this.gather();
    this.save();
  },
  // ——— Death and the way back ———
  // The spirit wakes in the graveyard outside town, or at the door of a dungeon, and may walk back to its body.
  die() {
    const p = this.p,
      home = this.zone;
    this.clear();
    this.auras = [];
    this.dash = this.queued = null;
    this.swimming = false;
    p.riding = false;
    p.tally.deaths++;
    p.corpse = { x: p.x, z: p.z };
    // The cry of the hero is only heard once there is a body.
    this.sound('death', true);
    // A few steps from the shrine, whose angel can also bring back the dead.
    const [x, z] = home.id > 5 ? [0, -7] : arrivals[home.id].spirit;
    p.x = home.x + x;
    p.z = home.z + z + 6;
    this.yaw = degrees(p, p.corpse);
    this.playerYaw = PI - this.yaw;
    p.hp = 1;
    this.wearDown(10);
    for (const e of this.entities) if (e.engaged) this.retreat(e);
    this.engaged = 0;
    // No angel waits under the earth.
    this.say('You have died. Walk back to your body' + (this.dungeon ? '.' : ', or ask the angel at the shrine for help.'));
    this.save();
  },
  // Rise where the spirit stands, anywhere near the body, so that nobody has to wake among the enemies who killed him.
  revive() {
    const p = this.p;
    if (!p.corpse || dist(p, p.corpse) > this.beckon) return;
    this.rise(0.5);
    this.say('You live again. Your gear has suffered.');
  },
  get beckon() {
    return this.dungeon ? 14 : 22;
  },
  // The angel asks no walk, but takes her price in gear and strength.
  bargain() {
    const p = this.p;
    if (!p.corpse || !this.nearest('shrine', 8)) return;
    this.wearDown(15);
    if (p.level > 5) p.weary = 600;
    this.rise(1);
    this.say('You live again' + (p.weary ? ', but weariness will hold you for ten minutes.' : '.'));
  },
  rise(part) {
    const p = this.p;
    p.corpse = null;
    this.sound('revive');
    const s = stats(p);
    p.hp = Math.round(s.health * part);
    p.mana = p.job === 0 ? 0 : Math.round(s.mana * part);
    this.refreshPet(true);
    this.clear();
    this.effect(p, 'Revived', 0xfff0a0, null, { kind: 'level', school: 'light' });
    this.save();
  },
  // Move a body, sliding along dungeon walls and around buildings and trees.
  step(u, x, z, body = u === this.p) {
    if (dungeonAt(u.x)) {
      if (onFloor(x, u.z)) u.x = x;
      if (onFloor(u.x, z)) u.z = z;
      return;
    }
    if (body && !this.p.corpse)
      for (const s of this.solids.near(x, z)) {
        const dx = x - s.x,
          dz = z - s.z,
          r = s.r + 0.45,
          d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d < 0.001) x += r;
        else {
          // A head-on walker drifts around the obstacle instead of stopping dead.
          const slip = 0.035 * (r - d < 0.2 ? 1 : 0);
          x = s.x + (dx / d) * r - (dz / d) * slip * r;
          z = s.z + (dz / d) * r + (dx / d) * slip * r;
        }
      }
    // A person cannot walk up a cliff. Slide along its foot instead.
    if (body && tooSteep(this.height, u.x, u.z, x, z)) {
      if (!tooSteep(this.height, u.x, u.z, x, u.z)) z = u.z;
      else if (!tooSteep(this.height, u.x, u.z, u.x, z)) x = u.x;
      else return;
    }
    u.x = clamp(x, bounds.left, bounds.right);
    u.z = clamp(z, bounds.top, bounds.bottom);
  },
  walk(u, to, step) {
    const d = dist(u, to);
    if (d < 0.01) return;
    u.yaw = Math.atan2(to.x - u.x, to.z - u.z);
    const s = Math.min(d, step);
    let x = u.x + Math.sin(u.yaw) * s,
      z = u.z + Math.cos(u.yaw) * s;
    if (u !== this.p && !u.evading && !dungeonAt(u.x)) [x, z] = this.round(u, x, z, s);
    this.step(u, x, z);
    u.moving = true;
  },
  // Friends, strangers and creatures go round a house or along a wall, always with the same hand to it. Whoever
  // finds no end of it after some metres walks through after all: nobody is held for ever, or out of reach.
  round(u, x, z, step) {
    const tall = this.solids.near(x, z).filter(opaque),
      clear = 0.3,
      ahead = () => tall.find((s) => Math.hypot(x - s.x, z - s.z) < s.r + clear);
    let s = ahead();
    if (!s || tall.some((t) => dist(t, u) < t.r)) {
      // Along a wall every other step is free, so the metres are forgotten only away from it.
      const beside = tall.some((t) => dist(t, u) < t.r + 1);
      u.detour = beside ? Math.max(0, (u.detour || 0) - step / 4) : 0;
      return [x, z];
    }
    if (u.detour > 12) return [x, z];
    if (!u.detour) u.hand = (x - u.x) * (s.z - u.z) - (z - u.z) * (s.x - u.x) > 0 ? 1 : -1;
    u.detour = (u.detour || 0) + step;
    for (let tries = 0; s && tries < 3; tries++, s = ahead()) {
      const r = s.r + clear + 0.01,
        a = Math.atan2(u.x - s.x, u.z - s.z) + (u.hand * step) / r;
      x = s.x + Math.sin(a) * r;
      z = s.z + Math.cos(a) * r;
    }
    if (s) return [u.x, u.z];
    u.yaw = Math.atan2(x - u.x, z - u.z);
    return [x, z];
  },
  travel(dt, input) {
    const p = this.p;
    const last = this.trail.at(-1);
    if (!last || dist(last, p) > 1.6) {
      this.trail.push({ x: p.x, z: p.z });
      if (this.trail.length > 24) this.trail.shift();
    }
    if (this.dash) {
      const { to, a } = this.dash;
      if (!this.live(to) || (this.dash.for = (this.dash.for || 0) + dt) > 1.4) this.dash = null;
      else if (dist(p, to) > this.stand(to) + 0.2) {
        this.walk(p, to, dt * 26);
        this.playerYaw = p.yaw;
        delete p.yaw;
        delete p.moving;
        this.moving = true;
        return;
      } else {
        this.dash = null;
        this.strike(a, to);
      }
    }
    this.wade();
    const stuck = !p.corpse && (this.held(p, 'root') || this.held(p, 'stun'));
    const swift = (1 + stats(p).speed / 100) * this.mod(p, 'speed');
    const speed = p.corpse ? 7.5 : (p.riding ? [12, 14, 16][p.mount] : 6 * swift) * (this.swimming ? 0.67 : 1);
    const steering = (this.steering = !!(input.forward || input.side));
    if (steering) {
      this.destination = null;
      this.fishing = null;
      if (!stuck) this.interruptCast();
      this.break(p, 'food');
    }
    if (stuck) return;
    if (steering) {
      // `face` is where the body looks. It keeps looking there while it sidesteps or backs away.
      const way = (input.face ?? PI - this.yaw) - Math.atan2(input.side, input.forward);
      const step = speed * dt * Math.min(1, Math.hypot(input.side, input.forward));
      this.step(p, p.x + Math.sin(way) * step, p.z + Math.cos(way) * step);
      this.playerYaw = input.face ?? way;
      this.moving = true;
      this.steppedAt = this.time;
      return;
    }
    const dest = this.destination;
    if (!dest) return;
    const goal = this.routeTarget;
    if (dest.entity && !this.live(goal) && !this.lootable(goal)) {
      this.destination = null;
      return;
    }
    let close = dest.entity ? this.reach(goal) * 0.94 : 0.45;
    if (dest.use && dest.use !== 'attack') close = (tuned(p, dest.use).range + this.girth(goal)) * 0.94;
    const next = this.dungeon ? goal : detour(p, goal);
    // Only a fight, or a wall under the earth, asks for more than being near.
    const plain = !this.dungeon && !(goal.kind === 'enemy' && this.live(goal));
    if (next === goal && dist(p, goal) < close && (plain || this.sees(p, goal))) {
      this.destination = null;
      if (dest.use) this.use(dest.use);
      else if (dest.entity) this.interact(goal);
      return;
    }
    this.interruptCast();
    this.break(p, 'food');
    const before = { x: p.x, z: p.z };
    const ahead = Math.atan2(next.x - p.x, next.z - p.z);
    this.playerYaw = p.corpse || this.dungeon ? ahead : this.skirt(dest, ahead);
    const s = Math.min(dist(p, next), dt * speed);
    this.step(p, p.x + Math.sin(this.playerYaw) * s, p.z + Math.cos(this.playerYaw) * s);
    this.moving = true;
    this.steppedAt = this.time;
    // Give up politely if a wall or a trunk has held us in place for a while.
    dest.stall = dist(p, before) < s * 0.25 ? (dest.stall || 0) + dt : 0;
    if (dest.stall > 2.5) {
      this.destination = null;
      this.error('You cannot get there from here.');
    }
  },
  // Straight ahead, or along the foot of a slope too steep to climb. Once round one side, always round that side.
  skirt(dest, ahead) {
    const p = this.p;
    const open = (yaw) =>
      [0, 0.8].every((r) => {
        const x = p.x + Math.sin(yaw) * r,
          z = p.z + Math.cos(yaw) * r;
        return !tooSteep(this.height, x, z, x + Math.sin(yaw) * 0.7, z + Math.cos(yaw) * 0.7);
      });
    if (!(dest.wary > this.time) && open(ahead)) return ahead;
    for (const side of dest.side ? [dest.side, -dest.side] : [1, -1])
      for (let turn = dest.wary > this.time ? 0.25 : 0.4; turn < 2.7; turn += 0.35)
        if (open(ahead + side * turn)) {
          dest.side = side;
          dest.wary = this.time + 0.4;
          return ahead + side * turn;
        }
    return ahead;
  },
  // Deep water carries the hero, shallow water only wets the boots. Nobody rides through a pond.
  wade() {
    const p = this.p,
      depth = p.corpse ? 0 : waterDepth(p.x, p.z);
    const was = this.swimming;
    this.wading = depth > 0.15;
    // A little slack between going under and finding the ground again, so that the edge does not flicker.
    this.swimming = depth > (was ? 1.05 : 1.25);
    if (this.swimming === was) return;
    if (this.swimming) {
      p.riding = false;
      this.sound('splash', true);
    }
  },
};
