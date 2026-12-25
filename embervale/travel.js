// Getting about: collision, walking and steering, riding, flights, the lantern home, death and the way back.
import { zones, stats, dist, clamp, tooSteep } from './realm.js';
import { species } from './bestiary.js';
import { arrivals } from './layout.js';
import { schools, tuned } from './abilities.js';
import { money } from './items.js';
import { onFloor } from './dungeons.js';
import { landNumber } from './world.js';
import { opaque } from './sight.js';
import { byway } from './byways.js';
import { pony, steeds } from './tables/stable.js';

const PI = Math.PI;
export const degrees = (from, to) => Math.atan2(to.x - from.x, from.z - to.z);
// So many metres before a thing that looks somewhere.
const before = ({ x, z, yaw }, metres) => ({ x: x + Math.sin(yaw) * metres, z: z + Math.cos(yaw) * metres });
export function direction(from, to) {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(Math.round((degrees(from, to) * 4) / PI) + 8) % 8];
}
// Metres that a body needs between the ground and what is over it, and that one can step down from a floor.
const headroom = 1.9,
  drop = 2.2,
  railing = 1.1;
export const travel = {
  route(e, interact = false) {
    if (this.flight || !e) return;
    this.clear();
    // Whoever still sleeps in his village is chosen when he wakes, on the way there.
    const asleep = interact && typeof e.id === 'string' && !this.byId(e.id);
    this.destination = interact ? { entity: e, asleep } : { x: e.x, z: e.z };
    if (interact && !asleep) this.focus = e;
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
      if (!p.riding && !this.gallop)
        return this.error('You have no horse yet. ' + (p.level < steeds[0].level ? 'A stable master lends you a pony.'
          : 'A stable master has one for you.'));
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
      far = landNumber(p.bound) >= 0 && this.world.open ? this.world.place(p.bound) : null,
      inn = far && this.world.village(far.land)?.inn,
      { x, z } = inn ? before(inn, inn.d / 2 + 2.4) : (far ?? this.world.place('h:' + p.hearth + ':inn'));
    this.clear();
    this.arriveAt(x, z);
    this.yaw = 0;
    this.playerYaw = PI;
    this.gather();
    this.setCool('hearth', 60);
    this.effect(p, '', schools.arcane, null, { kind: 'leap', school: 'arcane' });
    this.save();
  },
  // The lantern is lit for the town or the village he is in.
  bind() {
    const { p, zone } = this;
    if (zone.number === undefined) {
      p.hearth = zone.id;
      p.bound = 'h:' + zone.id + ':inn';
    } else p.bound = zone.id + ':0';
    this.sound('fire');
    this.say('Your Homeward Lantern is lit for ' + zone.town);
    this.save();
  },
  // How fast whatever carries him is: his own horse, the pony he has borrowed, or nothing.
  get gallop() {
    const { mount, stable } = this.p;
    return stable.includes(mount) ? steeds[mount].pace : this.lent ? pony.pace : 0;
  },
  // A stable master sells a horse to whoever is grown and can pay. Answers what stands in the way, or nothing.
  buyMount(i) {
    const { p } = this,
      { level, price } = steeds[i];
    if (p.stable.includes(i)) return '';
    if (p.level < level) return 'It carries nobody below level ' + level + '.';
    if (p.coin < price) return 'You need ' + money(price - p.coin) + ' more.';
    p.coin -= price;
    p.stable.push(i);
    p.mount = i;
    this.lent = null;
    this.sound('coin');
    this.save();
    return '';
  },
  // A village lends a pony, and he sits on it at once.
  borrow() {
    const { p, zone } = this;
    if (p.stable.length || p.corpse) return;
    this.lent = { x: p.x, z: p.z, town: zone.town, until: this.time + pony.stays };
    p.mount = 0;
    this.say('The pony knows its way back. It carries you to the next village.');
    if (!p.riding) this.use('mount');
  },
  // Once in a while: does the pony go home?
  returnPony() {
    const { lent, p } = this;
    if (!lent) return;
    const there = this.haven && dist(this.haven, lent) > 150 && !this.moving;
    if (!there && this.time < lent.until && !p.corpse && !this.dungeon && !this.flight) return;
    this.lent = null;
    if (!p.stable.length) p.riding = false;
    this.say('The pony trots home to ' + lent.town + '.');
  },
  // Suddenly somewhere else under the open sky: whoever lives there wakes, and the old place falls asleep.
  arriveAt(x, z) {
    const { p } = this;
    p.space = 'world';
    p.x = x;
    p.z = z;
    this.stir(true);
    this.setDown();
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
    for (const e of this.awake.list) if (e.engaged) this.disengage(e);
  },
  // Where a gryphon can land: the six towns by the number of their region, and the villages 'g:<land>:0' the
  // hero has been to. Answers { town, x, z, zone, cost } or null.
  landing(id) {
    const zone = typeof id === 'number' ? (zones[id] ?? null) : zones['g:' + landNumber(id)];
    if (!zone) return null;
    if (zone.number === undefined) {
      const [x, z] = arrivals[zone.id].landing;
      return { town: zone.town, x: zone.x + x, z: zone.z + z, zone, cost: this.afield ? this.fare(zone) : 5 };
    }
    if (!this.p.known.includes(id)) return null;
    // Three steps before the roost, where nothing else stands.
    const { post } = this.world.village(zone.id) ?? {},
      { x, z } = post ? before(post, 3) : this.world.place(id);
    return { town: zone.town, x, z, zone, cost: this.fare(zone) };
  },
  // The nearest of all flight trainers: whoever is about, those of the six regions, and the one of the nearest village
  // out in the land that he has been to, who may still be asleep.
  get pilot() {
    const { p, world } = this,
      flies = (e) => e.role === 'Flight trainer',
      far = (e) => dist(p, e),
      nearer = (a, b) => far(a) - far(b),
      [place] = world.open ? p.known.filter((id) => id.startsWith('g:')).map(world.place).filter(Boolean).sort(nearer) : [],
      folk = (place && world.village(place.land)?.folk.filter(flies)) ?? [];
    return [this.nearest(flies), ...folk.map((e) => ({ ...e, kind: 'npc' }))].filter(Boolean).sort(nearer)[0];
  },
  fare(zone) {
    return 5 + Math.round(dist(this.zone, zone) / 120);
  },
  fly(id) {
    const p = this.p,
      start = this.zone,
      goal = this.landing(id);
    if (!goal || start === goal.zone || this.flight || p.corpse || !this.nearest((e) => e.role === 'Flight trainer', 5)) return;
    if (p.coin < goal.cost) return this.error('You need ' + money(goal.cost) + ' for that flight.');
    p.coin -= goal.cost;
    p.riding = false;
    this.clear();
    const { town: name, x, z, zone: end } = goal;
    this.flight = {
      town: name,
      from: { x: p.x, z: p.z },
      end: { x, z },
      start: this.time,
      duration: 5 + dist(start, end) / 56,
    };
    if (this.afield || end.number !== undefined) this.flight.over = this.airway(p, goal);
    this.sound('flight');
    this.playerYaw = PI - degrees(p, this.flight.end);
    this.say('Skywing bound for ' + name);
    this.save();
  },
  // How high the way through the air lies, every thirty metres: well over whatever stands up below it, and
  // calm. The bare ground will do: no floor of a house is as high as that, and asking for floors builds the villages.
  airway(from, to) {
    const n = Math.ceil(dist(from, to) / 30),
      at = (list, i) => list[clamp(i, 0, n)],
      near = [-4, -3, -2, -1, 0, 1, 2, 3, 4],
      below = Array.from({ length: n + 1 }, (_, i) =>
        this.world.land(from.x + ((to.x - from.x) * i) / n, from.z + ((to.z - from.z) * i) / n)),
      clear = below.map((_, i) => Math.max(...near.map((k) => at(below, i + k))) + 34);
    return clear.map((_, i) => near.reduce((sum, k) => sum + at(clear, i + k), 0) / near.length);
  },
  // The road of the air. Answers whether the hero is still on it.
  soar() {
    const f = this.flight,
      p = this.p,
      a = clamp((this.time - f.start) / f.duration, 0, 1);
    p.x = f.from.x + (f.end.x - f.from.x) * a;
    p.z = f.from.z + (f.end.z - f.from.z) * a;
    this.altitude = Math.sin(a * PI) * 36;
    if (f.over) {
      const at = a * (f.over.length - 1),
        i = Math.min(f.over.length - 2, Math.floor(at)),
        way = dist(f.from, f.end),
        edge = clamp((Math.min(a, 1 - a) * way) / 260, 0, 1),
        y = f.over[i] + (f.over[i + 1] - f.over[i]) * (at - i);
      this.altitude = Math.max(0, y - this.height(p.x, p.z)) * edge * edge * (3 - 2 * edge);
    }
    if (a < 1) return;
    this.flight = null;
    this.altitude = 0;
    this.arriveAt(f.end.x, f.end.z);
    this.gather();
    this.save();
  },
  // ——— Death and the way back ——— The spirit wakes in the graveyard outside town, or at the door of a
  // dungeon, and may walk back to its body.
  die() {
    const p = this.p,
      [x, z, village] = this.shrineOf(p);
    this.clear();
    this.auras = [];
    this.dash = this.queued = null;
    this.swimming = false;
    p.riding = false;
    p.tally.deaths++;
    p.corpse = this.world.open ? { space: p.space, x: p.x, z: p.z } : { x: p.x, z: p.z };
    // The cry of the hero is only heard once there is a body.
    this.sound('death', true);
    // A few steps from the shrine, whose angel can also bring back the dead.
    p.x = x;
    p.z = z + 6;
    this.stir();
    this.setDown();
    this.yaw = degrees(p, p.corpse);
    this.playerYaw = PI - this.yaw;
    p.hp = 1;
    this.wearDown(10);
    for (const e of this.awake.list) if (e.engaged) this.retreat(e);
    this.engaged = 0;
    // Whoever has woken at a shrine knows the village around it from then on.
    const found = village && !p.known.includes(village);
    if (found) p.known.push(village);
    // No angel waits under the earth.
    this.say('You have died. Walk back to your body' + (this.dungeon ? '.' : ', or ask the angel at the shrine for help.'));
    if (found) this.log(this.zone.town + ' is on your map now.', 'reward');
    this.save();
  },
  // Where a spirit wakes: at the door of the hall, in the graveyard of the region, and out in the open land at the
  // shrine of the nearest village or town, whether he has been there or not. A village is named by its number.
  shrineOf({ x, z }) {
    const { world, zone } = this;
    if (this.dungeon) return [zone.x, zone.z - 7];
    const heart = (id) => [zones[id].x + arrivals[id].spirit[0], zones[id].z + arrivals[id].spirit[1]];
    if (!this.afield) return heart(zone.id);
    const far = ([a, b]) => Math.hypot(a - x, b - z),
      near = (list) => list.sort((a, b) => far(a) - far(b));
    let [best] = near(zones.slice(0, 6).map((r) => heart(r.id)));
    // A shrine stands somewhere in its village. Whose middle is much farther off need not be asked.
    for (const [a, b, id] of near(world.lands.map((id) => [world.card(id).x, world.card(id).z, id]))) {
      if (far([a, b]) - 90 > far(best)) break;
      const s = world.village(id)?.shrine;
      if (s && far([s.x, s.z]) < far(best)) best = [s.x, s.z, id + ':0'];
    }
    return best;
  },
  // Rise where the spirit stands, anywhere near the body, so that nobody has to wake among the enemies who
  // killed him.
  revive() {
    const p = this.p;
    if (!p.corpse || dist(p, p.corpse) > this.beckon) return;
    this.rise(0.5);
    this.unnoticed = this.time + 4;
    this.say('You live again. Your gear has suffered.');
  },
  get beckon() {
    const { corpse, space } = this.p;
    // A body in a hall cannot be reached from the hill above it.
    if (this.world.open && corpse && (corpse.space ?? 'world') !== space) return -1;
    return this.dungeon ? 14 : 22;
  },
  beset(at) {
    return !this.dungeon && this.awake.list.some((e) => e.kind === 'enemy' && this.live(e) && !species[e.species].prey &&
      dist(e, at) < 16);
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
    if (this.dungeon) {
      if (onFloor(x, u.z)) u.x = x;
      if (onFloor(u.x, z)) u.z = z;
      return;
    }
    const { world, foot } = this,
      own = u === this.p;
    if (body && !this.p.corpse)
      for (const s of this.solids.near(x, z)) {
        // What stands on the ground below a stair, or on the floor above it, is in nobody's way.
        if (own && s.y !== undefined && (s.y > foot.y + headroom || s.y + s.h < foot.y + 0.4)) continue;
        const dx = x - s.x,
          dz = z - s.z,
          r = s.r + 0.45,
          d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d < 0.001) x += r;
        else {
          // A head-on walker drifts around the obstacle instead of stopping dead.
          const slip = 0.035 * (r - d < 0.2 ? 1 : 0),
            // Whoever comes down a slope on top of a rock slides off it instead of being thrown.
            to = own && s.y !== undefined ? Math.min(r, d + 0.25) : r;
          x = s.x + (dx / d) * to - (dz / d) * slip * r;
          z = s.z + (dz / d) * to + (dx / d) * slip * r;
        }
      }
    if (own && this.afield) this.under(x, z);
    // A person cannot walk up a cliff, nor over the edge of a floor high in the air. Slide along its foot
    // instead.
    const shut = (a, b) => tooSteep(this.tide, u.x, u.z, a, b) || (own && this.ledge(a, b));
    // Out in the open land a spirit floats up any slope: his body may lie where no road leads.
    if (body && !(this.p.corpse && this.afield) && shut(x, z)) {
      if (!shut(x, u.z)) z = u.z;
      else if (!shut(u.x, z)) x = u.x;
      else return;
    }
    // The edge of the world: that of the six regions as long as there is nothing around them, later the
    // ocean.
    if (!world.inside(x, z)) {
      if (world.open && !world.inside(u.x, u.z)) [x, z] = world.nearestRoad(u.x, u.z);
      else {
        if (world.inside(x, u.z)) z = u.z;
        else if (world.inside(u.x, z)) x = u.x;
        else return;
        if (own && this.afield) this.error('Nothing but the open sea lies ahead.');
      }
    }
    u.x = x;
    u.z = z;
    if (own) Object.assign(foot, { x, z, y: this.height(x, z) });
  },
  // Out in the open land a floor can lie over the head of the hero: he swims below a bridge and does not
  // climb it. It is spared from every question about the ground until he has come out again.
  under(x, z) {
    const { foot, world } = this;
    if (foot.under) {
      const { under } = foot;
      foot.under = null;
      if (under.deck(x, z) !== null) foot.under = under;
      return;
    }
    const over = world.floorAt(x, z)?.floor;
    if (!over?.bridge || over.deck(this.p.x, this.p.z) !== null) return;
    // From the side, with room for a head between it and the water or the grass.
    const head = this.swimming ? (world.water(this.p.x, this.p.z)?.level ?? foot.y) + 0.5 : foot.y + headroom;
    if (over.deck(x, z) > head) foot.under = over;
  },
  // Down from a gallery is no way at all, nor over the railing of a bridge.
  ledge(x, z) {
    const { foot, world } = this;
    if (!this.afield) return false;
    const { storeys, bridge } = world.floorAt(this.p.x, this.p.z)?.floor ?? {};
    return (storeys || bridge) && foot.y - this.height(x, z) > (bridge ? railing : drop);
  },
  // The ground as a pair of legs meets it. A swimmer does not feel the bed: he is carried up to the edge of a
  // bank.
  get tide() {
    if (!this.swimming || !this.afield) return this.height;
    const level = (this.world.water(this.p.x, this.p.z)?.level ?? -1e9) - 0.6;
    return (x, z) => Math.max(level, this.height(x, z));
  },
  walk(u, to, step) {
    const d = dist(u, to);
    if (d < 0.01) return;
    u.yaw = Math.atan2(to.x - u.x, to.z - u.z);
    const s = Math.min(d, step);
    let x = u.x + Math.sin(u.yaw) * s,
      z = u.z + Math.cos(u.yaw) * s;
    if (u !== this.p && !u.evading && !this.dungeon) [x, z] = this.round(u, x, z, s);
    this.step(u, x, z);
    u.moving = true;
  },
  // Friends, strangers and creatures go round a house or along a wall, always with the same hand to it.
  // Whoever finds no end of it after some metres walks through after all: nobody is held for ever, or out of
  // reach.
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
    const speed = p.corpse ? 7.5 : (p.riding ? this.gallop || steeds[0].pace : 6 * swift) * (this.swimming ? 0.67 : 1);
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
    const woken = dest.asleep && this.byId(dest.entity.id);
    if (woken) {
      this.focus = dest.entity = woken;
      dest.asleep = false;
    }
    const goal = this.routeTarget;
    if (dest.entity && !this.live(goal) && !this.lootable(goal)) {
      this.destination = null;
      return;
    }
    let close = dest.entity ? this.reach(goal) * 0.94 : 0.45;
    if (dest.use && dest.use !== 'attack') close = (tuned(p, dest.use).range + this.girth(goal)) * 0.94;
    if (!dest.looked) {
      dest.looked = true;
      if (this.sheer(goal)) this.chart(dest, goal);
    }
    const ahead = this.onward?.(goal) ?? goal,
      next = this.byway(dest, ahead) ?? this.led(ahead);
    // With foes around the body the spirit halts where it can just rise, out of their sight, and goes on only if
    // he wants it to.
    if (p.corpse && dist(p, p.corpse) < this.beckon - 2 && dist(goal, p.corpse) < 1 && this.beset(p.corpse)) {
      this.destination = null;
      return;
    }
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
    const way = Math.atan2(next.x - p.x, next.z - p.z);
    this.playerYaw = p.corpse || this.dungeon || dest.byway ? way : this.skirt(dest, way);
    const s = Math.min(dist(p, next), dt * speed);
    this.step(p, p.x + Math.sin(this.playerYaw) * s, p.z + Math.cos(this.playerYaw) * s);
    this.moving = true;
    this.steppedAt = this.time;
    // Give up politely if a wall or a trunk has held us in place for a while.
    dest.stall = dist(p, before) < s * 0.25 ? (dest.stall || 0) + dt : 0;
    if (dest.stall > 2.5 && !this.astray?.(dest)) {
      this.destination = null;
      return this.error('You cannot get there from here.');
    }
    // Something solid stands on the very place, like the well in the middle of a square: as near as this will
    // do.
    const left = dist(p, goal);
    if (left < (dest.least ?? Infinity) - 0.3) Object.assign(dest, { least: left, idle: 0 });
    else dest.idle = (dest.idle || 0) + dt;
    if (dest.idle > 3 && left < 5) this.destination = null;
    // His goal lies inside of a crag, or behind it.
    if (dest.vain > 3 || (dest.idle > 20 && this.afield && ahead === goal)) {
      this.destination = null;
      this.error('You cannot get there from here.');
    }
  },
  // The next step round whatever keeps him from getting on, or null while he gets on by himself. In the six
  // regions the footpaths may lead him away from his goal for a while, and only a trunk or a rock holds him up.
  byway(dest, ahead) {
    const { p } = this;
    if (this.dungeon) return null;
    const { byway: way, mark } = dest;
    if (!mark || dist(p, mark) > 2.5) dest.mark = { x: p.x, z: p.z, at: this.time };
    // Whoever has hardly moved for a second, or has run to and fro without a road.
    const lost = this.time - dest.mark.at > (way ? 1 : 0.7) ||
      (this.afield && !way && dest.idle > 2 && ahead === this.routeTarget);
    // Nothing solid holds a spirit: he goes round houses as long as that brings him on, and then through them.
    if (p.corpse) {
      if (lost) dest.pale = this.time + 3;
      return dest.pale > this.time ? ahead : null;
    }
    while (way?.length && dist(p, way[0]) < 0.9) way.shift();
    if (way?.length && !lost) return way[0];
    dest.byway = null;
    if (!lost || this.time < (dest.asked || 0) + 1) return null;
    dest.asked = dest.mark.at = this.time;
    // On a road he wants to stand well behind it, and not beside it.
    dest.byway = byway(this, ahead === this.routeTarget ? ahead : this.ahead(this.roads.run, 30));
    dest.vain = dest.byway ? 0 : (dest.vain || 0) + 1;
    if (dest.vain && ahead === this.routeTarget) this.chart(dest, ahead);
    return dest.byway?.[0] ?? null;
  },
  // To a place near by he goes straight, without a thought of the roads (roadbook.js). Is there something
  // between here and there that nobody walks over: the wall of a ravine, a crag, the edge of a hill with a
  // stronghold on it?
  sheer(goal) {
    const { p, height } = this,
      far = dist(p, goal);
    if (!this.afield || p.corpse || far < 12 || far > 160) return false;
    let y = height(p.x, p.z);
    for (let d = 1; d < far; d++) {
      const next = height(p.x + ((goal.x - p.x) * d) / far, p.z + ((goal.z - p.z) * d) / far);
      if (next - y > 1.2 || y - next > 2) return true;
      y = next;
    }
    return false;
  },
  // Then the road is the shorter way, once in a journey. The road book keeps to it from there on.
  chart(dest, goal) {
    if (dest.charted || !this.afield || !this.search) return;
    dest.charted = true;
    const road = this.search(goal);
    if (road.points.length > 2 && road.long < 900) (this.roads ??= {}).run = road;
  },
  // Straight ahead, or along the foot of a slope too steep to climb. Once round one side, always round that
  // side.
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
      depth = p.corpse || this.dungeon ? 0 : this.world.depth(p.x, p.z);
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
