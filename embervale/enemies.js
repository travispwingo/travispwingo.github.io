// What creatures do. Notice, call their friends, close in, stand where bodies meet and spread around their prey, use
// their moves, lose heart, run for help, and give up a chase that leads nowhere. How they pass a quiet hour is in idling.js.
import { zones, dist, clamp } from './realm.js';
import { graveyards } from './plots.js';
import { schools } from './abilities.js';
import { species, health, blow } from './bestiary.js';
import { herding } from './life/herds.js';
import { onFloor } from './dungeons.js';

const PI = Math.PI;
// Half the room a body wants for itself when several crowd around one enemy.
const elbow = (front) => 0.62 + (front - 1) * 0.3;
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Legs. Most creatures outrun a person, who does six metres a second. The heavy ones do not, and that is their weakness.
export const chase = (s) => (s.speed < 3.5 ? s.speed * 1.5 : 6.2 + s.speed * 0.15);
// Seconds that a boss puts up with a fight.
const patience = 200;
const caster = (s) => s.reach > 10 && s.job !== 1;
// How far a creature follows somebody who only runs, how far behind it loses him, and for how many seconds.
const leash = 36,
  lost = 32,
  breath = 12;
// Metres at which a friend under the open sky hears that somebody is in a fight.
const EARSHOT = 6,
  // and how far off a friend may be whom somebody runs to for help: in a camp, elsewhere and in the halls below.
  FETCH = [14, 24, 34];
export const enemies = {
  // Metres from the middle of a creature to where it meets somebody else.
  front(e) {
    return Math.max(1, species[e.species].long || 1);
  },
  // Large bodies can be struck from their edge rather than their centre.
  girth(e) {
    return e.kind === 'enemy' ? this.front(e) - 1.2 : 0;
  },
  // Where it stops, middle to middle, to trade blows. A beast is lower than the hero and keeps a little further off,
  // or he would hide it from the player.
  stand(e) {
    return this.front(e) + (species[e.species].type === 'beast' ? 1.6 : 0.9);
  },
  // ——— Beginning and end of a fight ———
  engage(e, who = this.p, called = false) {
    if (e.engaged || !this.live(e) || e.evading) return;
    const s = species[e.species];
    if (s.prey) return this.startle(e, 7);
    e.engaged = true;
    e.asleep = false;
    e.post = { x: e.x, z: e.z };
    e.since = e.chasedAt = this.time;
    e.wrath = 0;
    e.ready = s.moves.map((_, i) => this.time + 2 + i * 3 + Math.random() * 2);
    if (caster(s)) e.ready[0] = this.time + 0.4 + Math.random() * 0.6;
    this.threaten(e, who, 1);
    this.lastHit = this.time;
    this.sound('notice', false, { at: e, kind: e.species });
    if (e.rank === 'boss' || e.rank === 'world') {
      if (s.cry) this.log(e.name + ' yells: ' + s.cry, 'yell');
      this.events.boss?.(e);
      this.sound('roar', false, { at: e, kind: e.species });
    }
    if (!called) for (const m of this.callers(e)) this.engage(m, who, !this.dungeon);
  },
  // The one with the mark who rules a camp. He lets his people go first and answers no call.
  commands(m) {
    return !!m.leads && m.rank !== 'normal';
  },
  // Who comes along with somebody who is drawn into a fight. In the halls below, all of his pack do. Under the open sky
  // it is one, who has to stand within earshot, and the others keep their posts.
  callers(e) {
    const { pack } = species[e.species],
      hall = !!this.dungeon,
      friends = this.around.filter((m) => {
        if (m === e || m.kind !== 'enemy' || m.engaged || m.zone !== e.zone || !this.live(m)) return false;
        const own = e.pack && m.pack === e.pack,
          kin = pack && m.species === e.species;
        return hall ? own || (kin && dist(m, e) < 8) : (own || kin) && dist(m, e) < EARSHOT && !this.commands(m);
      });
    return hall ? friends : friends.sort((a, b) => dist(a, e) - dist(b, e)).slice(0, 1);
  },
  // Forget the fight, dead or alive.
  settle(e) {
    e.engaged = false;
    e.casting = e.threat = e.fleeing = e.hop = e.target = null;
    e.fled = false;
    e.auras = [];
    e.hushed = 0;
    if (e.mana !== undefined) e.mana = 100;
  },
  disengage(e) {
    this.settle(e);
    e.hp = e.max;
    if (e.summoned) {
      e.until = 1e9;
      e.gone = true;
    }
    for (const m of this.around)
      if (m.summoned === e) {
        m.until = 1e9;
        m.gone = true;
        m.engaged = false;
      }
  },
  // A pack that sees its leader fall loses heart: weaker blows for a while.
  orphan(e) {
    if (!e.leads) return;
    for (const m of this.around)
      if (m.pack === e.pack && m !== e && m.engaged && this.live(m)) {
        this.affix(m, { id: 'shaken', name: 'Shaken', time: 15, mods: { power: 0.7 }, school: 'shadow' });
        this.effect(m, 'Shaken', 0xffd0a0, null, { kind: 'text' });
      }
  },
  // ——— Warnings ———
  // Ground warnings for the renderer and for companions: circles, and cones that open along `yaw`.
  get hazards() {
    const list = [];
    for (const e of this.fighters || []) {
      const c = e.casting;
      if (!c || !c.radius) continue;
      list.push({ shape: c.move.kind === 'breath' ? 'cone' : 'circle', x: c.x, z: c.z, radius: c.radius, arc: c.move.arc, yaw: c.yaw, start: c.start, until: c.end, school: c.move.school, owner: e });
    }
    return list;
  },
  // ——— Beasts one hunts ———
  // They never fight. Whoever comes close or strikes one sets the whole herd running, away from him and not into
  // deep water; left alone, they wander back to where they graze.
  startle(e, time) {
    const until = this.time + time;
    if ((e.scared || 0) < this.time) {
      herding.startle(this, e);
      this.sound('notice', false, { at: e, kind: e.species });
    }
    e.scared = until;
  },
  // How a herd grazes, looks up and runs as one is in life/herds.js.
  bolt(e, dt) {
    if (this.held(e, 'stun') || this.held(e, 'root') || this.held(e, 'hex')) return;
    herding.tend(this, e, dt);
  },
  // ——— One creature, one moment ———
  updateEnemy(e, dt) {
    const p = this.p,
      t = this.time,
      s = species[e.species];
    this.tickAuras(e);
    if (!this.live(e)) return;
    if (s.prey) return this.bolt(e, dt);
    if (e.evading) {
      const far = dist(e, e.home);
      this.walk(e, e.home, dt * 9);
      // A corner in the way would hold it for ever, out of everybody's reach. After a second it finds its own way.
      e.lost = far - dist(e, e.home) < dt * 3 ? (e.lost || 0) + dt : 0;
      if (e.lost > 1) Object.assign(e, { x: e.home.x, z: e.home.z });
      e.hp = Math.min(e.max, e.hp + dt * e.max * 0.25);
      if (dist(e, e.home) < 0.6) {
        e.evading = false;
        e.hp = e.max;
      }
      return;
    }
    const units = [];
    const shielded = p.corpse || t < this.protection || this.flight;
    if (!shielded) units.push(p);
    if (this.petAlive) units.push(this.pet);
    for (const m of this.party) if (!m.down && !p.corpse) units.push(m);
    if (!e.engaged) {
      if (!shielded && this.notices(e, units)) return;
      return this.pass(e, dt);
    }
    if (!units.length) return this.retreat(e);
    if (this.weary(e)) return this.giveUp(e);
    const target = this.quarry(e, units);
    e.target = target;
    if (e.mana !== undefined) e.mana = Math.min(100, e.mana + dt * 2);
    if (this.held(e, 'stun') || this.held(e, 'hex')) return;
    if (e.fleeing) return this.flee(e, dt);
    if (e.casting) {
      if (t >= e.casting.end) this.finish(e);
      return;
    }
    if (this.panics(e, target)) return;
    if (e.rank === 'boss') this.tires(e);
    this.duel(e, target, dt);
  },
  // A boss who is not down after three minutes has had enough, and grows more dangerous with every breath.
  tires(e) {
    const t = this.time,
      over = t - e.since - patience;
    if (over < 0 || e.wrath > t) return;
    if (!e.wrath) {
      this.log(e.name + ' has lost all patience!', 'yell');
      this.sound('roar', false, { at: e, kind: e.species });
      this.effect(e, 'Wrath', 0xff6a4a, null, { kind: 'buff', school: 'blood' });
    }
    e.wrath = t + 10;
    const mods = { power: 1.3 + over * 0.02 };
    this.affix(e, { id: 'wrath', name: 'Wrath', good: true, time: 20, mods, school: 'blood', by: e });
  },
  // Does it see anyone worth fighting? Sleepers must almost be stepped on, and beasts leave a much greater hero alone.
  notices(e, units) {
    const p = this.p,
      s = species[e.species],
      above = p.level - e.level;
    // Nobody is attacked where people live, nor looked for in the first moments after he has risen.
    if (this.haven || this.time < this.unnoticed) return false;
    if (s.meek || (above >= 5 && s.type === 'beast' && e.rank === 'normal')) return false;
    let wary = Math.max(3, 7.5 - clamp(above, -5, 5) + (e.rank === 'normal' ? 0 : 1.5)) + this.girth(e);
    if (e.asleep) wary = Math.min(wary, 2 + this.front(e));
    if (p.riding) wary *= 0.6;
    // Where a whole camp could come, two at a time leave their posts. The rest wait until somebody walks into them.
    if (e.lair && this.fighters.reduce((n, f) => n + (f.lair === e.lair), 0) > 1) wary = Math.min(wary, 2.6 + this.girth(e));
    const near = units.find((u) => u !== this.pet && dist(u, e) < wary && this.sees(e, u));
    if (!near) return false;
    this.engage(e, near);
    return true;
  },
  // Five levels above the hero or more: a red skull on its plate.
  deadly(e) {
    return e.level - this.p.level > 4;
  },
  // Where a chase ends and none begins: towns, villages, farms and the shrines of the dead. The place the hero stands
  // in, or null. Asked anew four times a second.
  get haven() {
    if (!(this.havenUntil > this.time)) {
      this.havenUntil = this.time + 0.25;
      this.refuge = this.dungeon ? null : this.refugeAt(this.p);
    }
    return this.refuge;
  },
  refugeAt({ x, z }) {
    const near = (at, r) => (Math.hypot(at.x - x, at.z - z) < r ? { x: at.x, z: at.z, r } : null);
    if (this.afield) {
      const { zone, world } = this;
      return near(zone, 59) || world.farms(x, z, 0).map((farm) => near(farm, 24)).find(Boolean) || null;
    }
    for (const zone of zones) {
      const yard = graveyards[zone.id],
        found = near(zone, 24) || (yard && near({ x: zone.x + yard.x, z: zone.z + yard.z }, 9));
      if (found) return found;
    }
    return null;
  },
  // Does the hero turn his back on it and run? A swing over the shoulder is no fight.
  runsFrom(e) {
    const { p } = this;
    return this.moving && Math.cos(Math.atan2(e.x - p.x, e.z - p.z) - this.playerYaw) < 0.3;
  },
  // Seconds that the hero has done nothing but run. Only his own blows count, never those he takes: else whoever
  // is bitten on the way would never get rid of the wolf.
  get flown() {
    return this.time - Math.max(this.stood ?? 0, this.dared ?? 0);
  },
  // Has he turned to flight, and not struck since? An archer who steps back while his wolf holds the enemy has not.
  flees(e) {
    return (this.bolted ?? 0) > Math.max(this.dared ?? 0, e.chasedAt + 2);
  },
  // From 0 to 1: how much of its breath a pursuer has lost. After three seconds a running hero draws away from it.
  winded(e) {
    return this.dungeon ? 0 : clamp((Math.min(this.flown, this.time - e.chasedAt) - 1) / 2, 0, 1);
  },
  // A chase ends where people live, when the ground runs out, or when the hero only runs: far enough from where it
  // began, far enough ahead, or for long enough. Every blow of his draws it further.
  weary(e) {
    const far = dist(e, e.post || e.home),
      gap = dist(this.p, e),
      flees = this.flees(e),
      quiet = this.time - Math.max(e.chasedAt, this.dared ?? 0),
      calm = flees ? quiet : Math.min(quiet, this.time - (e.hurt || 0));
    if (this.dungeon) return far > 70;
    if (e.rank === 'world') return dist(e, e.home) > 34;
    if (this.haven && (flees || quiet > 5)) return true;
    return far > 85 || gap > 60 || (calm > 3 && (far > leash || gap > lost)) || Math.min(quiet, this.flown) > breath;
  },
  // It lets go of him, walks home and heals. One line for the whole pack.
  giveUp(e) {
    if (this.shaken !== this.time) this.log(e.name + ' gives up the chase.');
    this.shaken = this.time;
    this.retreat(e);
  },
  retreat(e) {
    this.disengage(e);
    e.evading = !e.gone;
  },
  // It fights whoever it hates most, and changes its mind only for a clear reason.
  quarry(e, units) {
    let best = null,
      top = -1;
    for (const [u, n] of e.threat || [])
      if (units.includes(u) && n > top) {
        top = n;
        best = u;
      }
    best ||= units.reduce((a, b) => (dist(a, e) < dist(b, e) ? a : b));
    const was = e.target;
    if (!was || was === best || !units.includes(was)) return best;
    const margin = dist(best, e) < this.stand(e) + 1 ? 1.1 : 1.3;
    return top > (e.threat?.get(was) || 0) * margin ? best : was;
  },
  // Out in the open land nobody has to die for a wrong turn: what is far too strong for the hero is a little slower
  // than his feet. And whoever only runs draws away from everything in the end.
  pace(e) {
    const legs = chase(species[e.species]);
    if (this.afield && e.target === this.p && this.deadly(e)) return Math.min(5.6, legs);
    return this.tired(e, legs * this.mod(e, 'speed') * (this.held(e, 'rage') ? 1.12 : 1));
  },
  tired(e, pace) {
    return pace - Math.max(0, pace - 5) * this.winded(e);
  },
  // Frightened people run for the nearest friend and come back with him. A slow, a snare or a last blow stops them.
  panics(e, target) {
    const s = species[e.species];
    if (e.fled || !s.runs || e.rank === 'boss' || e.rank === 'world' || e.hp > e.max * 0.2) return false;
    e.fled = true;
    if (Math.random() > s.runs || this.held(e, 'root')) return false;
    let friend = null,
      best = FETCH[this.dungeon ? 2 : e.lair ? 0 : 1];
    for (const m of this.around) {
      if (m.kind !== 'enemy' || m === e || m.engaged || m.evading || m.zone !== e.zone || !this.live(m)) continue;
      if (species[m.species].type !== s.type || ['boss', 'world'].includes(m.rank) || (!this.dungeon && this.commands(m))) continue;
      // Nobody runs past the very person he is running from.
      const ahead = Math.cos(angle(Math.atan2(m.x - e.x, m.z - e.z) - Math.atan2(target.x - e.x, target.z - e.z)));
      if (dist(m, e) < best && ahead < 0.75) {
        best = dist(m, e);
        friend = m;
      }
    }
    e.fleeing = { until: this.time + (friend ? 9 : 5), friend, from: target };
    this.log(e.name + (s.type === 'beast' ? ' scuttles off to fetch the others!' : ' turns and runs for help!'), 'yell');
    this.sound('notice', false, { at: e, kind: e.species });
    return true;
  },
  flee(e, dt) {
    const f = e.fleeing,
      { friend, from } = f;
    if (friend && this.live(friend) && !friend.engaged && dist(e, friend) < 5) {
      this.engage(friend, from, true);
      this.effect(friend, 'To arms!', 0xffd0a0, null, { kind: 'text' });
      f.until = 0;
    }
    if (this.time >= f.until) {
      e.fleeing = null;
      return;
    }
    if (this.held(e, 'root')) return;
    const away = friend && !friend.engaged ? friend : { x: e.x * 2 - from.x, z: e.z * 2 - from.z };
    this.walk(e, away, dt * 4.6 * this.mod(e, 'speed'));
  },
  // The fight itself: a move that is ready, a step to the right distance, or a plain blow.
  duel(e, target, dt) {
    const t = this.time,
      s = species[e.species],
      range = dist(e, target),
      girth = this.girth(e),
      stand = this.stand(e),
      seen = this.sees(e, target);
    const wise = caster(s),
      dry = wise && ((e.hushed || 0) > t || e.mana < 10);
    // Archers put distance between themselves and a blade now and then.
    if (e.hop) {
      if (t < e.hop.until && !this.held(e, 'root')) {
        const yaw = Math.atan2(e.x - target.x, e.z - target.z) + e.hop.lean;
        return this.walk(e, { x: e.x + Math.sin(yaw) * 4, z: e.z + Math.cos(yaw) * 4 }, dt * 6.4 * this.mod(e, 'speed'));
      }
      e.hop = null;
    }
    if (s.reach > 10 && !wise && range < 4.5 && !(e.rested > t) && !this.held(e, 'root')) {
      e.rested = t + 9 + Math.random() * 4;
      e.hop = { until: t + 1.7, lean: Math.random() - 0.5 };
      return;
    }
    // Out of breath it has no more tricks for somebody who runs.
    if (seen && this.winded(e) < 1 && this.tries(e, target, range, girth, dry)) return;
    const shoots = s.reach > 10 && !dry && (range > 4.5 || wise);
    const reach = shoots ? s.reach + girth : stand;
    // Closing in, with a little allowance for somebody who is running away.
    const slack = shoots ? 0 : target === this.p && this.moving ? 1.2 : 0.35;
    if (range > reach || !seen) {
      if (!this.held(e, 'root')) this.walk(e, seen ? target : this.scent(e, target), dt * this.pace(e));
      else e.yaw = Math.atan2(target.x - e.x, target.z - e.z);
      if (dist(e, target) > reach + slack || !seen) return;
    } else {
      e.yaw = Math.atan2(target.x - e.x, target.z - e.z);
      this.makeRoom(e, target, range, dt);
    }
    // Spell casters live by their spells and lift a hand only when those fail them.
    if (e.cool > t || (shoots && wise)) return;
    e.cool = t + (s.swing || (e.rank === 'normal' ? 2 : 2.2)) / (this.held(e, 'rage') ? 1.4 : 1);
    e.struck = t;
    this.assault(e, target, this.force(e) * (0.88 + Math.random() * 0.24) * (s.reach > 10 && !shoots ? 0.8 : 1), {
      school: shoots ? 'arrow' : 'steel',
      ranged: shoots,
    });
    if (target === this.p && !this.focus && !this.p.corpse) this.focus = e;
  },
  // Prey behind a corner is followed along the way it took: to the freshest footprint in sight.
  scent(e, target) {
    for (let i = this.trail.length; i--; ) if (this.sees(e, this.trail[i])) return this.trail[i];
    return target;
  },
  // Too close: ease back a step. Crowded: move round to where there is room, so that nobody stands inside a friend.
  makeRoom(e, target, range, dt) {
    if (this.held(e, 'root')) return;
    const stand = this.stand(e);
    let turn = 0;
    const mine = Math.atan2(e.x - target.x, e.z - target.z),
      wide = elbow(this.front(e));
    for (const m of this.fighters || []) {
      if (m === e || m.target !== target || !this.live(m)) continue;
      const gap = dist(m, target);
      if (gap > 6 + this.front(m)) continue;
      const need = 2 * Math.asin(Math.min(0.95, (wide + elbow(this.front(m))) / Math.max(1, range + gap)));
      let off = angle(mine - Math.atan2(m.x - target.x, m.z - target.z));
      if (Math.abs(off) >= need) continue;
      if (Math.abs(off) < 0.02) off = e.nr < m.nr ? -0.02 : 0.02;
      turn += Math.sign(off) * (need - Math.abs(off)) * 0.5;
    }
    const back = range < stand * 0.72 && !this.moving ? Math.min(stand * 0.85 - range, dt * 2.6) : 0;
    const round = clamp(turn, (-dt * 3) / range, (dt * 3) / range);
    if (Math.abs(round) < 0.0015 && back <= 0) return;
    const a = mine + round,
      r = range + Math.max(0, back);
    this.step(e, target.x + Math.sin(a) * r, target.z + Math.cos(a) * r);
    e.moving = true;
  },
  // Choose a special move when one is ready and makes sense from here. Bolts are a caster's bread, everything else comes first.
  tries(e, target, range, girth, dry) {
    const t = this.time,
      s = species[e.species],
      wise = caster(s),
      order = s.moves.map((m, i) => i).sort((a, b) => (s.moves[a].kind === 'bolt') - (s.moves[b].kind === 'bolt'));
    for (const i of order) {
      const m = s.moves[i];
      if (e.ready[i] > t) continue;
      if (m.cast && ((e.hushed || 0) > t || (wise && dry))) continue;
      if (m.kind === 'pounce' ? range < girth + 5 || range > m.range : m.kind === 'pull' ? range < girth + 7 : range > (m.range || (m.radius ? m.radius * 0.8 : 3) + girth)) continue;
      // What is far too strong does not leap after a hero who runs, nor drag him back: his lead would be gone.
      if (['pounce', 'pull'].includes(m.kind) && target === this.p && this.afield && this.deadly(e) && this.runsFrom(e)) continue;
      const hurt = m.kind === 'heal' && this.patient(e);
      if (m.kind === 'heal' && !hurt) continue;
      if (m.kind === 'rage' && e.hp > e.max * 0.75) continue;
      if (m.kind === 'guard' && e.hp > e.max * 0.85) continue;
      if (m.kind === 'summon' && this.around.filter((x) => x.summoned === e && this.live(x)).length) continue;
      const often = wise && m.kind === 'bolt' ? m.cast + 0.35 : m.cool;
      e.ready[i] = t + often * (0.95 + Math.random() * 0.15);
      if (e.mana !== undefined && m.cast) e.mana = Math.max(0, e.mana - (m.kind === 'bolt' ? 9 : 14));
      e.yaw = Math.atan2(target.x - e.x, target.z - e.z);
      // Ranged casters mark the ground under their target; brawlers mark their own feet.
      const spot = m.kind === 'slam' && s.reach > 10 ? target : e;
      e.casting = { move: m, name: m.name, school: m.school, start: t, end: t + m.cast, target, x: spot.x, z: spot.z, yaw: e.yaw, radius: m.radius ? m.radius + (m.kind === 'breath' ? girth : 0) : 0 };
      if (m.cast) {
        this.tell('cast', e, target, { name: m.name, school: m.school });
        this.sound('cast', false, { at: e, school: m.school });
      } else this.finish(e);
      return true;
    }
    return false;
  },
  // The friend most in need of mending, itself included.
  patient(e) {
    let worst = null,
      low = 0.65;
    for (const o of this.fighters || [e])
      if (this.live(o) && dist(o, e) < 20 && o.hp / o.max < low) {
        low = o.hp / o.max;
        worst = o;
      }
    return worst;
  },
  force(e) {
    const gap = e.level - this.p.level;
    return (
      blow(e.level, e.rank) * species[e.species].dmg * (e.mild ?? 1) * (this.held(e, 'rage') ? 1.35 : 1) * this.mod(e, 'power') * (e.summoned ? 0.65 : 1) * (1 + clamp(gap, -4, 6) * 0.06)
    );
  },
  finish(e) {
    const { move: m, target, x, z, yaw, radius } = e.casting,
      t = this.time;
    e.casting = null;
    e.struck = t;
    if (['bolt', 'dot', 'root', 'heal'].includes(m.kind)) this.sound('release', false, { at: e, school: m.school });
    // Someone who does nothing but cast puts less into every bolt than a brawler into his one trick.
    const power = this.force(e) * (m.dmg || 0) * (m.kind === 'bolt' && caster(species[e.species]) ? 0.7 : 1);
    const gone = target !== this.p && target !== this.pet && !this.party.includes(target);
    if (m.kind === 'slam' || m.kind === 'breath') {
      this.effect({ x, z }, '', schools[m.school], null, { kind: 'slam', school: m.school, radius, arc: m.arc, yaw, src: { x: e.x, z: e.z } });
      this.sound('slam', false, { at: { x, z }, school: m.school });
      for (const u of [this.p, this.pet, ...this.party]) {
        if (u.down || (u === this.p && this.p.corpse) || (u === this.pet && !this.petAlive)) continue;
        const d = dist(u, { x, z });
        if (d > radius) continue;
        if (m.kind === 'breath' && d > 1.5 && Math.abs(angle(Math.atan2(u.x - x, u.z - z) - yaw)) > m.arc) continue;
        this.wound(u, power * (u === this.p ? 1 : 0.5), { from: e, school: m.school, name: m.name });
      }
      return;
    }
    if (m.kind === 'heal') {
      const friend = this.patient(e) || e,
        amount = Math.round(Math.min(friend.max - friend.hp, friend.max * (e.rank === 'normal' || e.rank === 'guard' ? m.pct : m.pct * 0.35)));
      friend.hp += amount;
      this.tell('heal', e, friend, { name: m.name, amount });
      return this.effect(friend, m.name, 0x8dff9f, null, { kind: 'heal', school: m.school });
    }
    if (m.kind === 'rage' || m.kind === 'guard') {
      const aura = m.kind === 'rage' ? { id: 'rage', rage: true } : { id: 'guard', mods: { taken: 0.45 } };
      this.affix(e, { ...aura, name: m.name, good: true, time: m.time, school: m.school, by: e });
      this.sound(m.kind === 'rage' ? 'roar' : 'block', false, { at: e, kind: e.species });
      return this.effect(e, m.name, m.kind === 'rage' ? 0xff6a4a : 0xcfe2ff, null, { kind: 'buff', school: m.school });
    }
    if (m.kind === 'summon') {
      for (let i = 0; i < m.count; i++) this.summon(e, m.who, i);
      this.sound('roar', false, { at: e, kind: e.species });
      return this.effect(e, m.name, schools[m.school], null, { kind: 'buff', school: m.school });
    }
    if (gone || target.down || (target === this.p && this.p.corpse)) return;
    if (m.range && dist(e, target) > m.range + 8) return;
    if (m.kind === 'pounce') {
      const go = Math.max(0, dist(e, target) - this.stand(e));
      this.step(e, e.x + Math.sin(e.yaw) * go, e.z + Math.cos(e.yaw) * go);
    }
    if (m.kind === 'pull') {
      // Dragged across the ground to the feet of the one who called.
      const go = dist(e, target) - this.stand(e) - 1;
      for (let i = 0; i < go; i++) this.step(target, target.x + Math.sin(e.yaw + PI), target.z + Math.cos(e.yaw + PI));
      if (target === this.p) this.interruptCast();
      this.affix(target, { id: 'slow', name: m.name, time: m.time, slow: true, mods: { speed: 0.5 }, school: m.school, by: e });
    }
    if (m.kind === 'dot') {
      this.affix(target, {
        id: 'bad' + m.name, name: m.name, time: m.time, school: m.school, by: e,
        tick: { every: 2, dmg: (power * 2) / m.time },
      });
      return this.effect(target, m.name, schools[m.school], null, { kind: 'text', school: m.school, src: { x: e.x, z: e.z, id: e.id } });
    }
    if (!this.assault(e, target, power, { school: m.school, name: m.name, ranged: m.range > 10 && m.kind !== 'pounce' })) return;
    if (m.kind === 'root') this.affix(target, { id: 'root', name: m.name, time: m.time, root: true, school: m.school, by: e });
    if (m.kind === 'stun') this.affix(target, { id: 'stun', name: m.name, time: m.time, stun: true, school: m.school, by: e });
  },
  summon(owner, key, i) {
    const s = species[key];
    const a = owner.yaw + (i ? 1.2 : -1.2) + i;
    const spot = { x: owner.x + Math.sin(a) * 3, z: owner.z + Math.cos(a) * 3 };
    if (this.dungeon && !onFloor(spot.x, spot.z)) Object.assign(spot, { x: owner.x, z: owner.z });
    const max = Math.round(health(owner.level, 'normal') * s.hp * 0.8);
    const e = this.call(key);
    Object.assign(e, {
      kind: 'enemy', name: s.name, species: key, rank: 'normal', zone: owner.zone, level: owner.level,
      ...spot, home: spot, max, hp: max, cool: 0, yaw: owner.yaw, phase: i, until: 0, gone: false,
      summoned: owner, engaged: false, evading: false, drops: null, auras: [], threat: null, casting: null,
    });
    if (caster(s)) e.mana = 100;
    this.engage(e, owner.target || this.p);
  },
};
