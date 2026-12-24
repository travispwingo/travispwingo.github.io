// The living world. Realm keeps the state, the clock and the hero's attention. Each subject has a file of its own:
// combat, casting, enemies, idling, company, escort, sight, trade, travel, delving and quests are mixed into
// Realm below.
import { chatter } from './chat.js';
import { zoneAt, createWorld, stats, classes, xpFor, dist, solids } from './realm.js';
import { spellbook, resources } from './abilities.js';
import { combat } from './combat.js';
import { casting } from './casting.js';
import { enemies } from './enemies.js';
import { idling } from './idling.js';
import { company } from './company.js';
import { trade } from './trade.js';
import { delving } from './delving.js';
import { quests } from './quests.js';
import { travel, Grid } from './travel.js';
import { sight } from './sight.js';
import { escort } from './escort.js';
import { guiding } from './guide.js';
export { degrees, direction } from './travel.js';

const PI = Math.PI;
function visible(e, p, t) {
  if (!e || (e.until || 0) > t) return false;
  if (e.kind === 'wild') return p.job === 1 && !p.pets[e.pet];
  if (e.kind === 'chest') return !p.chests.includes(e.key);
  if (e.kind === 'beacon') return p.quests[e.zone * 3 + 2] === 0;
  return true;
}
export class Realm {
  constructor(p, events) {
    this.p = p;
    this.events = events;
    Object.assign(this, createWorld(p.seed));
    this.solids = new Grid(solids);
    this.time = 0;
    this.yaw = 0;
    this.cool = {};
    this.span = {};
    this.gcd = 0;
    this.nextSwing = 0;
    this.auras = [];
    this.casting = this.queued = null;
    // When the hero last paid for a spell, last took a step and may be told off again.
    this.spentAt = this.steppedAt = -20;
    this.quietUntil = 0;
    // Whether a click or an ability may send the hero walking.
    this.walks = true;
    this.swimming = this.wading = this.steering = false;
    this.fighters = [];
    this.lastHit = this.wounded = -20;
    // When the hero's hand last did something, and when it was last quiet all around.
    this.swing = this.peaceAt = -20;
    this.engaged = 0;
    this.party = [];
    this.pet = { kind: 'pet', name: '', x: p.x + 1.5, z: p.z + 1, hp: 1, max: 1, auras: [], down: 0, order: 'follow' };
    this.nextPet = 0;
    this.destination = null;
    this.focus = null;
    // Which quest leads the way, which ones are off the screen (guide.js), and where each led a moment ago.
    p.follow ??= { quest: -1, hidden: [] };
    this.leads = new Map();
    this.playerYaw = PI;
    this.jump = 0;
    this.moving = false;
    this.flight = null;
    this.fishing = null;
    this.dash = null;
    this.trail = [];
    this.messages = [];
    this.effects = [];
    this.nextChat = 2;
    this.nextPulse = 0;
    this.chatTurn = this.localTurn = this.worldTurn = 0;
    this.clock = 'auto';
    this.refreshPet(true);
    this.log('Welcome to ' + this.zone.town + ', ' + p.name + '.');
    this.log('Look for a gold ! to begin a quest.');
  }
  get zone() {
    return zoneAt(this.p.x, this.p.z);
  }
  get range() {
    return classes[this.p.job][6];
  }
  get fighting() {
    return this.time - this.lastHit < 4 || this.engaged > 0;
  }
  get resource() {
    return resources[this.p.job];
  }
  get spells() {
    return spellbook[this.p.job];
  }
  get dark() {
    return this.p.hour < 5.6 || this.p.hour > 19.4;
  }
  log(line, channel = 'system') {
    this.messages.push({ line, channel });
    if (this.messages.length > 80) this.messages.shift();
  }
  say(line) {
    this.events.say(line);
    this.log(line);
  }
  // Why something cannot be done now: short, in red, never in the chat, and at most once a second.
  error(line) {
    if (this.time < this.quietUntil) return;
    this.quietUntil = this.time + 1;
    this.sound('error', true);
    (this.events.error || this.events.say)(line);
  }
  // `own` marks what the hero's hand does. Those are heard when the hand lands. `info` says where, who and of what school.
  sound(name, own, info) {
    this.events.sound?.(name, own, info);
  }
  save() {
    return this.events.save();
  }
  live(e) {
    return visible(e, this.p, this.time);
  }
  nearest(type, limit = Infinity, point = this.p) {
    let best;
    for (const e of this.entities) {
      if (!(typeof type === 'string' ? type === e.kind : type(e)) || !this.live(e)) continue;
      const d = dist(e, point);
      if (d < limit) {
        best = e;
        limit = d;
      }
    }
    return best;
  }
  // What the one key for everything would do here. A fallen enemy comes first, even in the middle of a fight.
  nearby() {
    const p = this.p;
    if (p.corpse) {
      if (dist(p, p.corpse) <= this.beckon) return p.corpse;
      return this.nearest('shrine', 4) || null;
    }
    let spoils,
      limit = 5;
    for (const e of this.entities)
      if (e.drops && this.lootable(e) && dist(e, p) < limit) {
        spoils = e;
        limit = dist(e, p);
      }
    if (spoils) return spoils;
    if (this.focus && this.live(this.focus) && dist(this.focus, p) < this.reach(this.focus)) return this.focus;
    const handy = ['npc', 'herb', 'ore', 'chest', 'shrine', 'beacon', 'wild', 'portal'];
    // Whoever has a quest or waits for one comes before the flowers around him, and anybody else before a flower
    // that is about as near. What was at hand a moment ago stays so until something else is clearly nearer: the
    // button must not change its mind under a finger.
    let best = null,
      least = Infinity;
    for (const e of this.entities) {
      if (!handy.includes(e.kind) || dist(e, p) >= 5 || !this.live(e)) continue;
      const word = e.kind !== 'npc' ? 0 : this.questMark(e) ? 3 : 1,
        far = dist(e, p) - word - (e === this.hand ? 0.5 : 0);
      if (far < least) [best, least] = [e, far];
    }
    this.hand = best;
    return best || this.nearest('lake', 10) || this.foeAtHand;
  }
  // The enemy that the key would attack when none is selected: one at arm's length, or one who is already fighting.
  // Whatever strolls further off is chosen with Tab or the mouse, never by accident.
  get foeAtHand() {
    const p = this.p;
    return this.nearest(
      (e) =>
        e.kind === 'enemy' && dist(e, p) < (e.engaged ? this.range : 6) + this.girth(e) && this.sees(p, e),
      this.range + 6,
    );
  }
  reach(e) {
    // Reed stands eight metres from the pond. Stop within casting range from every approach.
    if (e.role === 'Fishing trainer') return 2;
    if (e.kind === 'enemy' && !this.live(e)) return 4;
    if (e.kind === 'enemy') return this.range + this.girth(e);
    return e.kind === 'lake' ? 10 : e.kind === 'player' ? 4 : 5;
  }
  clear() {
    this.focus = null;
    this.destination = null;
    this.auto = false;
    this.fishing = null;
    this.casting = null;
  }
  // `from` draws a strike from the hero or pet. `src` is the origin of any other attack.
  effect(obj, text, color, from, extra = {}) {
    this.effects.push({
      x: obj.x,
      z: obj.z,
      text,
      color,
      at: this.time,
      from: from ? { x: from.x, z: from.z } : null,
      ...extra,
    });
  }
  select(back = false) {
    const targets = this.entities
      .filter((e) => e.kind === 'enemy' && dist(e, this.p) < 40 && this.live(e) && this.sees(this.p, e))
      .sort((a, b) => Number(!!b.engaged) - Number(!!a.engaged) || dist(a, this.p) - dist(b, this.p));
    const idx = targets.indexOf(this.focus);
    this.destination = null;
    this.fishing = null;
    const next = targets[(idx + (back ? targets.length - 1 : 1)) % targets.length];
    if (!next) {
      this.focus = null;
      return this.error('No enemies nearby.');
    }
    if (next !== this.focus) this.auto = false;
    this.focus = next;
  }
  // Select somebody and do nothing else.
  pick(e) {
    if (e !== this.focus) this.auto = false;
    this.focus = e;
  }
  // The key for everything (no argument), or a click on somebody.
  // `clicked` says that somebody pointed at it from afar; the key only ever means what is at hand.
  interact(e, clicked = !!e) {
    const p = this.p;
    e ??= this.nearby();
    if (this.flight) return;
    if (this.fishing) return this.fish();
    if (p.corpse) {
      if (dist(p, p.corpse) <= this.beckon) this.revive();
      // The angel of the shrine offers a shorter way back, at a price.
      else if (e?.kind === 'shrine' && dist(p, e) < 6) return this.events.spirit ? this.events.spirit(e) : this.bargain();
      else this.route(p.corpse);
      return;
    }
    const far = (limit) => dist(p, e) > limit,
      stay = clicked && this.walks === false;
    if (e && this.lootable(e)) {
      if (far(5)) return stay ? this.error('You are too far away.') : this.route(e, true);
      // Looting never makes the hero drop his guard.
      this.destination = null;
      return this.events.loot ? this.events.loot(e) : this.take(e);
    }
    if (!e || !this.live(e)) return this.error('There is nothing here to use.');
    if (far(this.reach(e))) {
      if (!stay) return this.route(e, true);
      if (e.kind === 'enemy') return this.approach(e, 'attack');
      return this.error('You are too far away.');
    }
    if (e.kind === 'enemy') return this.attack(e);
    if (e.kind === 'lake') return this.fish();
    this.clear();
    if (e.kind === 'portal') {
      if (e.to < 6) return this.leave();
      return this.events.portal ? this.events.portal(e) : this.enter(e.to);
    }
    if (['npc', 'player', 'shrine'].includes(e.kind)) this.events.talk(e);
    else this.collect(e);
  }
  // Health and mana come back by themselves: slowly, and faster for a strong spirit. Whoever keeps casting gets little
  // mana back until five seconds after the last spell. Rage fades in peace, and focus always returns.
  recover(dt) {
    const p = this.p,
      s = stats(p),
      calm = !this.fighting;
    if (calm) p.hp = Math.min(s.health, p.hp + dt * (s.health * 0.009 + s.spirit * 0.25));
    if (p.job === 0) p.mana = calm ? Math.max(0, p.mana - dt * 2) : p.mana;
    else if (p.job === 1) p.mana = Math.min(s.mana, p.mana + dt * 9);
    else {
      const rested = this.time - this.spentAt > 5 ? s.spirit * (calm ? 0.35 : 0.2) : 0;
      p.mana = Math.min(s.mana, p.mana + dt * (s.mana * 0.018 + rested));
    }
  }
  // One frame of the world.
  tick(dt, input) {
    const p = this.p;
    this.time += dt;
    const t = this.time;
    p.hour = this.clock === 'auto' ? (p.hour + dt / 60) % 24 : this.clock === 'night' ? 23 : 12;
    this.night = this.dark;
    this.effects = this.effects.filter((f) => t - f.at < (f.kind === 'level' ? 2.4 : f.kind === 'slam' ? 1.1 : 0.78));
    this.jump = Math.max(0, this.jump - dt);
    this.moving = false;
    if (this.flight) return this.soar();
    this.travel(dt, input);
    if (!this.moving) this.stood = t;
    else if (this.flown > 2) this.bolted = t;
    if (this.casting) this.updateCast();
    this.serveQueue();
    if (this.fishing && t >= this.fishing.bite && t - dt < this.fishing.bite) this.sound('splash');
    if (this.fishing && t > this.fishing.bite + 3) {
      this.fishing = null;
      this.say('The fish escaped.');
    }
    chatter(this);
    this.tickAuras(p);
    this.autoAttack();
    if (!p.corpse) this.recover(dt);
    const fighters = [];
    this.engaged = 0;
    for (const e of [...this.entities]) {
      if (e.until && e.until <= t) {
        e.until = 0;
        e.drops = null;
        if (e.kind === 'enemy') {
          e.hp = e.max;
          e.x = e.home.x;
          e.z = e.home.z;
        }
      }
      if (e.companion) continue;
      if (e.until || dist(p, e) > 108) {
        if (e.engaged) this.disengage(e);
        continue;
      }
      e.moving = false;
      if (e.kind === 'player') this.updateBot(e, dt);
      else if (e.kind === 'wild') {
        e.x = e.home.x + Math.sin(t * 0.46 + e.phase) * 3;
        e.z = e.home.z + Math.cos(t * 0.46) * 2;
        e.yaw = t * 0.46 + PI / 2;
        e.moving = true;
      } else if (e.kind === 'enemy') {
        this.updateEnemy(e, dt);
        if (e.engaged) {
          this.engaged++;
          fighters.push(e);
        }
        if (p.corpse && this.engaged) this.engaged = 0;
      }
    }
    this.fighters = fighters;
    if (!this.fighting) this.peaceAt = t;
    this.updatePet(dt);
    this.party.forEach((m, i) => this.updateCompanion(m, i, dt));
    if (t >= this.nextPulse) {
      this.nextPulse = t + 1;
      this.checkFeats();
      if (p.weary) p.weary--;
      // Rest accrues near the hearth: enough for half a level in ten minutes.
      if (!this.dungeon && !p.corpse && p.level < 20 && dist(p, this.zone) < 21)
        p.rested = Math.min(Math.round(xpFor(p.level) * 1.5), p.rested + Math.ceil(xpFor(p.level) / 1200));
    }
  }
}
for (const part of [combat, casting, enemies, idling, company, escort, sight, trade, travel, delving, quests, guiding])
  Object.defineProperties(Realm.prototype, Object.getOwnPropertyDescriptors(part));
