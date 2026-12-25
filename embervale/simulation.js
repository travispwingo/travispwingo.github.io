// The living world. Realm keeps the state, the clock and the hero's attention. Each subject has a file of its own:
// combat, casting, enemies, idling, company, escort, sight, trade, travel, delving, quests, the open land and the
// stories told in it are mixed into Realm below.
import { chatter } from './chat.js';
import { createWorld, stats, classes, xpFor, dist } from './realm.js';
import { spellbook, resources } from './abilities.js';
import { species } from './bestiary.js';
import { combat } from './combat.js';
import { casting } from './casting.js';
import { enemies } from './enemies.js';
import { idling } from './idling.js';
import { company } from './company.js';
import { trade } from './trade.js';
import { delving } from './delving.js';
import { quests } from './quests.js';
import { travel } from './travel.js';
import { openland, LIVELY } from './openland.js';
import { sight } from './sight.js';
import { escort } from './escort.js';
import { guiding } from './guide.js';
import { telling } from './story/telling.js';
import { LAST } from './tables/climb.js';
export { degrees, direction } from './travel.js';

const PI = Math.PI;
// Up to here the six regions have always lived, metres from the hero.
const REACH = 108;
export class Realm {
  constructor(p, events) {
    this.p = p;
    this.events = events;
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
    this.crowd = [];
    this.lastHit = this.wounded = -20;
    // When the hero's hand last did something, and when it was last quiet all around.
    this.swing = this.peaceAt = -20;
    this.engaged = 0;
    this.party = [];
    // The pony that a village has lent him, until it goes home (travel.js).
    this.lent = null;
    if (p.riding && !this.gallop) p.riding = false;
    this.pet = { kind: 'pet', name: '', x: p.x + 1.5, z: p.z + 1, hp: 1, max: 1, auras: [], down: 0, order: 'follow' };
    this.settleIn(createWorld(p.seed, p.gen));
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
    this.log('Welcome to ' + (this.afield && p.where ? p.where[0] : this.zone.town) + ', ' + p.name + '.');
    this.log('Look for a gold ! to begin a quest.');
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
    const { p } = this;
    if (!e || (e.until || 0) > this.time || e.away) return false;
    if (e.kind === 'wild') return p.job === 1 && !p.pets[e.pet];
    if (e.kind === 'chest') return typeof e.key === 'number' ? !p.chests.includes(e.key) : !this.opened(e);
    if (e.kind === 'beacon') return p.quests[e.zone * 3 + 2] === 0;
    return true;
  }
  // The nearest of a kind, or of those that pass a test, within `limit` metres. Whoever asks without a limit also hears
  // of those in the six regions who are asleep, if nobody here will do; a list of its own finds one of them at once.
  nearest(type, limit = Infinity, point = this.p, list = null) {
    let best;
    for (const e of list ?? this.around) {
      if (!(typeof type === 'string' ? type === e.kind : type(e)) || !this.live(e)) continue;
      const d = dist(e, point);
      if (d < limit) {
        best = e;
        limit = d;
      }
    }
    if (best || list || limit < Infinity) return best;
    return this.nearest(type, limit, point, typeof type === 'string' ? this.residents(type) : this.everybody);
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
    for (const e of this.around)
      if (e.drops && this.lootable(e) && dist(e, p) < limit) {
        spoils = e;
        limit = dist(e, p);
      }
    if (spoils) return spoils;
    if (this.focus && this.live(this.focus) && dist(this.focus, p) < this.reach(this.focus)) return this.focus;
    const handy = ['npc', 'herb', 'ore', 'chest', 'shrine', 'beacon', 'wild', 'portal', 'spot'],
      { things } = this.awake;
    // Whoever waits for the hero and what a quest asks for come first, then whoever has a quest to give, and anybody
    // else still before a flower that is about as near. What was at hand a moment ago stays so until something
    // else is clearly nearer: the button must not change its mind under a finger.
    let best = null,
      least = Infinity;
    for (const e of things.length ? [...this.around, ...things] : this.around) {
      if (!handy.includes(e.kind) || dist(e, p) >= 5 || !this.live(e)) continue;
      const mark = e.kind === 'npc' && this.questMark(e),
        word = e.kind === 'spot' ? 4 : e.kind !== 'npc' ? 0 : mark === '?' ? 4 : mark ? 3 : 1,
        far = dist(e, p) - word - (e === this.hand ? 0.5 : 0);
      if (far < least) [best, least] = [e, far];
    }
    this.hand = best;
    return best || this.nearest('lake', 10) || (!p.riding && !this.moving && this.bank) || this.foeAtHand;
  }
  // The enemy that the key would attack when none is selected: one at arm's length, or one who is already fighting.
  // Whatever strolls further off is chosen with Tab or the mouse, never by accident.
  get foeAtHand() {
    const p = this.p;
    return this.nearest(
      (e) =>
        e.kind === 'enemy' && !species[e.species].prey && dist(e, p) < (e.engaged ? this.range : 6) + this.girth(e) && this.sees(p, e),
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
    const targets = this.around
      .filter((e) => e.kind === 'enemy' && !species[e.species].prey && dist(e, this.p) < 40 && this.live(e) && this.sees(this.p, e))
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
    // Whoever presses again while his hands are at it does not begin anew.
    if (this.casting?.gather === e) return;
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
    this.stir();
    this.rouse();
    this.narrate();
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
    this.beat++;
    // The list changes while it is gone through: helpers are called, others are left behind.
    const here = this.crowd;
    here.length = 0;
    for (const e of this.around) here.push(e);
    for (const e of here) {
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
      const far = dist(p, e);
      if (far > 45 && !e.engaged) this.turnIn(e);
      if (e.until || e.away || far > REACH) {
        if (e.engaged) this.disengage(e);
        continue;
      }
      // Whoever is further off than a fight can be moves in every fourth moment, four times as far.
      let span = dt;
      if (far > LIVELY && !e.engaged && !e.evading) {
        if ((e.nr + this.beat) & 3) continue;
        span = dt * 4;
      }
      e.moving = false;
      if (e.seated && this.questMark(e)) this.getUp(e, span);
      else if (e.kind === 'player') this.updateBot(e, span);
      else if (e.kind === 'wild') {
        e.x = e.home.x + Math.sin(t * 0.46 + e.phase) * 3;
        e.z = e.home.z + Math.cos(t * 0.46) * 2;
        e.yaw = t * 0.46 + PI / 2;
        e.moving = true;
      } else if (e.kind === 'enemy') {
        this.updateEnemy(e, span);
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
      this.passing();
      this.returnPony();
      if (Math.floor(t) % 60 === 0) this.recall();
      if (p.weary) p.weary--;
      // Rest accrues near the hearth: enough for half a level in ten minutes.
      if (!this.dungeon && !p.corpse && p.level < LAST && dist(p, this.zone) < 21)
        p.rested = Math.min(Math.round(xpFor(p.level) * 1.5), p.rested + Math.ceil(xpFor(p.level) / 1200));
    }
  }
}
for (const part of [combat, casting, enemies, idling, company, escort, sight, trade, travel, delving, quests, guiding, openland,
  telling(quests, trade)])
  Object.defineProperties(Realm.prototype, Object.getOwnPropertyDescriptors(part));
