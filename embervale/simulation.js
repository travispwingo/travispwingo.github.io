import { chatter } from './chat.js';
import { zones, zoneAt, createWorld, stats, classes, xpFor, gear, dist, clamp, bounds } from './realm.js';

const PI = Math.PI;
export function walk(a, b, step) {
  const distance = dist(a, b);
  if (distance < 0.01) return;
  a.yaw = Math.atan2(b.x - a.x, b.z - a.z);
  a.x = clamp(a.x + Math.sin(a.yaw) * Math.min(distance, step), bounds.left, bounds.right);
  a.z = clamp(a.z + Math.cos(a.yaw) * Math.min(distance, step), bounds.top, bounds.bottom);
  a.moving = true;
}
export const degrees = (from, to) => Math.atan2(to.x - from.x, from.z - to.z);
export function direction(from, to) {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(Math.round((degrees(from, to) * 4) / PI) + 8) % 8];
}
export function visible(e, p, t) {
  if (!e || (e.until || 0) > t) return false;
  if (e.kind === 'wild') return p.job === 1 && !p.pets[e.pet];
  if (e.kind === 'chest') return !p.chests.includes(e.key);
  if (e.kind === 'beacon') return p.quests[e.zone * 3 + 2] === 0;
  if (e.kind === 'herb') return p.quests[e.zone * 3 + 1] >= 0 && p.quests[e.zone * 3 + 1] < 4;
  return true;
}
export class Realm {
  constructor(p, events) {
    this.p = p;
    this.events = events;
    Object.assign(this, createWorld(p.seed));
    this.time = 0;
    this.yaw = 0;
    this.cool = [0, 0, 0, 0, 0, 0, 0, 0];
    this.lastHit = -20;
    this.guard = 0;
    this.nextPet = 0;
    this.pet = { x: p.x + 1.5, z: p.z + 1 };
    this.destination = null;
    this.focus = null;
    this.playerYaw = PI;
    this.jump = 0;
    this.moving = false;
    this.flight = null;
    this.fishing = null;
    this.messages = [];
    this.effects = [];
    this.nextChat = 2;
    this.chatTurn = this.localTurn = this.worldTurn = 0;

    this.log('Welcome to ' + this.zone.town + ', ' + p.name + '.');
    this.log('Look for a gold ? to begin a quest.');
  }
  get zone() {
    return zoneAt(this.p.x, this.p.z);
  }
  get range() {
    return classes[this.p.job][6];
  }
  get active() {
    return this.jobs.filter((q) => this.p.quests[q.id] >= 0);
  }
  get fighting() {
    return this.time - this.lastHit < 4;
  }
  log(line, channel = 'system') {
    this.messages.push({ line, channel });
    if (this.messages.length > 80) this.messages.shift();
  }
  say(line) {
    this.events.say(line);
    this.log(line);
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
  nearby() {
    if (this.p.corpse) return dist(this.p, this.p.corpse) < 5 ? this.p.corpse : null;
    if (this.focus && this.live(this.focus) && dist(this.focus, this.p) < this.reach(this.focus))
      return this.focus;
    return (
      this.nearest((e) => ['npc', 'herb', 'chest', 'shrine', 'beacon', 'wild'].includes(e.kind), 5) ||
      this.nearest('lake', 10) ||
      this.nearest('enemy', this.range)
    );
  }
  reach(e) {
    // Reed stands eight metres from the pond. Stop within casting range from every approach.
    if (e.role === 'Fishing trainer') return 2;
    return e.kind === 'lake' ? 10 : e.kind === 'enemy' ? this.range : e.kind === 'player' ? 4 : 5;
  }
  clear() {
    this.focus = null;
    this.destination = null;
    this.auto = false;
    this.fishing = null;
  }
  route(e, interact = false) {
    if (this.flight || !e) return;
    this.clear();
    this.destination = interact ? { entity: e } : { x: e.x, z: e.z };
    if (interact) this.focus = e;
    this.yaw = degrees(this.p, e);
  }
  get routeTarget() {
    return this.destination?.entity ?? this.destination;
  }
  questMark(e) {
    const quest = this.jobs[e.quest];
    if (!quest) return '';
    const count = this.p.quests[quest.id];
    return count === -1 ? '?' : count === quest.need ? '!' : '';
  }
  objective(q) {
    if (this.p.quests[q.id] >= q.need) return q.giver;
    return this.nearest((e) => e.zone === q.zone && e.kind === q.kind);
  }
  quest(q) {
    const p = this.p;
    if (p.corpse || dist(p, q.giver) > 5) return;
    if (p.quests[q.id] === -1) {
      p.quests[q.id] = 0;
      this.events.sound?.('accept');
      this.say('Quest accepted · ' + q.name);
    } else if (p.quests[q.id] === q.need) {
      if (p.bag.length >= 40) return this.say('Sell an item before claiming your reward.');
      p.quests[q.id] = -2;
      this.events.sound?.('reward');
      p.coin += q.coin;
      this.loot(q.gear);
      this.xp(q.xp);
      this.say('Quest complete · ' + q.name);
    }
    this.save();
  }
  xp(amount) {
    const p = this.p;
    if (p.level === 20) return;
    p.xp += amount;
    while (p.level < 20 && p.xp >= xpFor(p.level)) {
      p.xp -= xpFor(p.level);
      p.level++;
      this.events.sound?.('level');
      p.hp = stats(p).health;
      p.mana = stats(p).mana;
      this.say('Level ' + p.level + '! Health and mana restored.');
      this.effect(p, 'Level ' + p.level, 0xffc64e);
    }
    if (p.level === 20) p.xp = 0;
  }
  loot(id) {
    if (this.p.bag.length >= 40) {
      this.p.coin += gear(id).tier;
      this.log('Bag full · spare gear sold.');
      return;
    }
    this.p.bag.push(id);
    this.events.sound?.('loot');
    this.log('Loot · ' + gear(id).name + ' +' + gear(id).tier);
  }
  equip(i) {
    const p = this.p,
      id = p.bag[i];
    if (id === undefined || p.corpse) return;
    const { slot } = gear(id),
      old = p.worn[slot];
    p.worn[slot] = id;
    p.bag.splice(i, 1);
    if (old !== null) p.bag.push(old);
    const s = stats(p);
    p.hp = Math.min(s.health, p.hp);
    p.mana = Math.min(s.mana, p.mana);
    this.save();
  }
  collect(e) {
    const p = this.p;
    if (!this.live(e) || p.corpse || dist(e, p) > 5) return;
    this.focus = null;
    if (e.kind === 'chest') {
      p.chests.push(e.key);
      this.loot((zones[e.zone].level - 1) * 4 + (e.key % 4));
      p.coin += 6;
      this.say('Found gear and 6 coins. Open your bag to equip it.');
    } else if (e.kind === 'wild') {
      if (e.pet >= 2 && p.fish < 1) return this.say('Offer one fresh fish to bond with this spirit.');
      if (e.pet >= 2) p.fish--;
      p.pets[e.pet] = 1;
      p.pet = e.pet;
      this.events.sound?.('bond');
      p.command = 0;
      this.say(e.name + ' joins you. Train your companion in Pets.');
    } else if (e.kind === 'beacon' || e.kind === 'herb') {
      const q = this.jobs[e.zone * 3 + (e.kind === 'beacon' ? 2 : 1)];
      p.quests[q.id]++;
      e.until = this.time + 24;
      this.xp(8);
      this.say(q.name + ' · ' + p.quests[q.id] + ' / ' + q.need);
    }
    this.save();
  }
  effect(obj, text, color, from) {
    this.effects.push({
      x: obj.x,
      z: obj.z,
      text,
      color,
      at: this.time,
      from: from ? { x: from.x, z: from.z } : null,
    });
  }
  hit(e, damage, source = '') {
    if (!this.live(e)) return;
    e.hp = Math.max(0, e.hp - damage);
    this.events.sound?.('impact');
    e.engaged = true;
    e.provoked = e.hp > 0;
    e.hurt = this.time;
    this.lastHit = this.time;
    this.effect(
      e,
      source + '−' + damage,
      source ? 0x68efff : [0xffcc66, 0x91ff72, 0xff6a24, 0xffee85][this.p.job],
      source ? this.pet : this.p,
    );
    if (e.hp) return;
    const p = this.p;
    e.until = this.time + 22;
    e.engaged = false;
    const q = this.jobs[e.zone * 3];
    if (p.quests[q.id] >= 0 && p.quests[q.id] < q.need) p.quests[q.id]++;
    const xp = Math.max(4, 26 + e.level * 6 - Math.max(0, p.level - e.level - 2) * 6);
    p.coin += 2 + Math.floor(e.level / 3);
    this.log(e.name + ' defeated · +' + xp + ' XP');
    this.xp(xp);
    if (Math.random() < 0.5 || p.quests[q.id] === 1)
      this.loot((e.level - 1) * 4 + Math.floor(Math.random() * 4));
    if (Math.random() < 0.22) p.potions++;
    if (e === this.focus) {
      this.auto = false;
      this.focus = null;
      this.destination = null;
    }
    this.save();
  }
  select() {
    const targets = this.entities
      .filter((e) => e.kind === 'enemy' && dist(e, this.p) < 40 && this.live(e))
      .sort((a, b) => dist(a, this.p) - dist(b, this.p));
    const idx = targets.indexOf(this.focus);
    this.clear();
    this.focus = targets[(idx + 1) % targets.length];
    if (!this.focus) return this.say('No enemies nearby.');
    this.yaw = degrees(this.p, this.focus);
  }
  cast(slot) {
    const p = this.p,
      s = stats(p);
    if (this.flight || p.corpse) return;
    // A basic attack starts auto-combat immediately, even between swings.
    if (slot !== 0 && this.cool[slot] > this.time) return;
    if (slot === 4) {
      if (!p.riding && this.fighting) return this.say('Leave combat to mount.');
      this.clear();
      p.riding = !p.riding;
      this.events.sound?.('ride');
      this.save();
      return;
    }
    if (slot === 5) return this.fish();
    if (slot === 6) {
      if (this.fighting) return this.say('Leave combat to return home.');
      const village = zones[p.hearth];
      this.clear();
      p.x = village.x;
      p.z = village.z + 2;
      this.yaw = 0;
      this.cool[slot] = this.time + 20;
      this.save();
      return;
    }
    if (slot === 3) {
      if (!p.potions) return this.say('Buy more potions from a quartermaster.');
      p.potions--;
      this.events.sound?.('heal');
      p.hp = Math.min(s.health, p.hp + s.health * 0.55);
      this.cool[3] = this.time + 12;
      this.effect(p, 'Potion', 0x75fa8b);
      this.save();
      return;
    }
    const cost = slot === 0 ? 0 : slot === 1 ? 20 : 28;
    if (p.mana < cost) return this.say('Not enough mana.');
    if (slot === 2 || (slot === 1 && (p.job === 0 || p.job === 3))) {
      this.events.sound?.('heal');
      if (slot === 1 && p.job === 0) {
        this.guard = this.time + 6;
        this.effect(p, 'Guard', 0x7ccfff);
      } else {
        p.hp = Math.min(s.health, p.hp + s.health * (slot === 2 ? 0.32 : 0.59));
        this.effect(p, 'Heal', 0x80ffba);
      }
      p.riding = false;
      p.mana -= cost;
      this.cool[slot] = this.time + (slot === 2 ? 9 : 12);
      return;
    }
    let e = this.focus;
    if (e?.kind !== 'enemy' || !this.live(e)) e = this.nearest('enemy', 38);
    if (!e) return this.say('No target within 38 m.');
    if (dist(p, e) > this.range) {
      this.route(e, true);
      this.destination.slot = slot;
      return;
    }
    this.destination = null;
    this.focus = e;
    p.riding = false;
    this.fishing = null;
    this.auto = true;
    if (this.cool[slot] > this.time) return;
    this.playerYaw = Math.atan2(e.x - p.x, e.z - p.z);
    this.swing = this.time;
    if (p.job >= 2) this.events.sound?.('cast');
    p.mana -= cost;
    this.cool[slot] = this.time + (slot ? 5 : 1.06);
    const dmg = Math.round(s.power * (slot ? 2.15 : 1) * (0.9 + Math.random() * 0.24));
    this.hit(e, dmg);
    if (p.job === 2 && slot === 1) {
      for (const m of this.entities)
        if (m !== e && m.kind === 'enemy' && this.live(m) && dist(e, m) < 6)
          this.hit(m, Math.round(dmg * 0.66));
    }
  }
  fish() {
    const p = this.p;
    if (!p.fishing) return this.say('Learn fishing from Reed beside a village pond.');
    if (!this.nearest('lake', 10)) return this.say('Stand by the blue pond east of town.');
    if (this.fighting) return this.say('Leave combat to fish.');
    if (!this.fishing) {
      this.clear();
      p.riding = false;
      this.fishing = { bite: this.time + 2 + Math.random() * 2 };
      this.events.sound?.('cast');
      this.say('Cast! Wait for the splash…');
    } else {
      const dt = this.time - this.fishing.bite;
      this.fishing = null;
      if (dt < 0 || dt > 3) return this.say('The fish got away. Cast again.');
      p.fishing = Math.min(100, p.fishing + 1);
      p.fish += p.fishing >= 10 ? 2 : 1;
      this.xp(18);
      this.say('Caught a silverfin · Fishing ' + p.fishing);
      this.save();
    }
  }
  fly(id) {
    const p = this.p,
      start = this.zone,
      end = zones[id];
    if (
      !end ||
      start === end ||
      this.flight ||
      p.corpse ||
      !this.nearest((e) => e.role === 'Flight trainer', 5)
    )
      return;
    if (p.coin < 5) return this.say('You need 5 coins.');
    p.coin -= 5;
    p.riding = false;
    this.clear();
    this.flight = {
      town: end.town,
      from: { x: p.x, z: p.z },
      end: { x: end.x - 9, z: end.z + 2 },
      start: this.time,
      duration: 5 + dist(start, end) / 56,
    };
    this.yaw = degrees(p, this.flight.end);
    this.events.sound?.('flight');
    this.playerYaw = PI - this.yaw;
    this.say('Skywing bound for ' + end.town);
    this.save();
  }
  die() {
    this.events.sound?.('death');
    const p = this.p;
    this.clear();
    p.riding = false;
    p.corpse = { x: p.x, z: p.z };
    const home = this.zone;
    p.x = home.x + 1;
    p.z = home.z + 13;
    this.yaw = degrees(p, p.corpse);
    p.hp = 1;
    for (const e of this.entities) e.engaged = e.provoked = false;
    this.say('You are a spirit. Find your body to revive.');
    this.save();
  }
  revive() {
    const p = this.p;
    if (!p.corpse || dist(p, p.corpse) > 5) return;
    p.corpse = null;
    this.events.sound?.('revive');
    p.hp = stats(p).health;
    this.protection = this.time + 10;
    this.clear();
    this.say('Revived · protected for 10 seconds');
    this.save();
  }
  interact(e = this.nearby()) {
    const p = this.p;
    if (this.flight) return;
    if (this.fishing) return this.fish();
    if (p.corpse) {
      if (dist(p, p.corpse) < 5) this.revive();
      else this.route(p.corpse);
      return;
    }
    if (!e || !this.live(e)) return this.say('Move closer to interact.');
    if (dist(p, e) > this.reach(e)) return this.route(e, true);
    if (e.kind === 'enemy') {
      this.focus = e;
      this.cast(0);
      return;
    }
    if (e.kind === 'lake') return this.fish();
    this.clear();
    if (['npc', 'player', 'shrine'].includes(e.kind)) this.events.talk(e);
    else this.collect(e);
  }
  updateBot(e, dt) {
    if (e.delay > 0) {
      e.delay -= dt;
      return;
    }
    if (!e.goal) {
      const choices = this.entities.filter(
        (a) => a.zone === e.zone && a.kind === ['npc', 'enemy', 'herb'][e.stage],
      );
      e.goal = choices[Math.floor(Math.random() * choices.length)];
    }
    // Speak from the side so waiting visitors don't stand in front of the quest giver.
    const approach = e.stage === 0 ? { x: e.goal.x + (e.id % 2 ? 2 : -2), z: e.goal.z - 0.72 } : e.goal;
    if (dist(e, approach) > (e.stage === 0 ? 0.36 : 1.9)) walk(e, approach, dt * 3.7);
    else {
      if (e.stage === 0) e.yaw = Math.atan2(e.goal.x - e.x, e.goal.z - e.z);
      if (e.stage === 1) this.effect(e.goal, '✦', 0xffda77);
      if (e.stage === 0 && Math.random() < 0.26) {
        e.speech = 'Safe travels!';
        e.speaking = this.time + 3;
      }
      e.delay = 1 + Math.random() * 4;
      e.stage = (e.stage + 1) % 3;
      e.goal = null;
    }
  }
  tick(dt, input) {
    const p = this.p;
    this.time += dt;
    const t = this.time;
    this.effects = this.effects.filter((f) => t - f.at < 0.78);
    this.jump = Math.max(0, this.jump - dt);
    this.moving = false;
    if (this.flight) {
      const f = this.flight,
        a = clamp((t - f.start) / f.duration, 0, 1);
      p.x = f.from.x + (f.end.x - f.from.x) * a;
      p.z = f.from.z + (f.end.z - f.from.z) * a;
      this.altitude = Math.sin(a * PI) * 36;
      if (a >= 1) {
        this.flight = null;
        this.altitude = 0;
        this.yaw = 0;
        this.save();
      }
      return;
    }
    let dest = this.destination;
    const speed = p.corpse ? 12 : p.riding ? [12, 14, 16][p.mount] : 6;
    const origin = { x: p.x, z: p.z };
    if (input.forward || input.side) {
      this.destination = null;
      this.fishing = null;
      const angle = this.yaw + Math.atan2(input.side, input.forward);
      const step = speed * dt * Math.min(1, Math.hypot(input.side, input.forward));
      p.x = clamp(p.x + Math.sin(angle) * step, bounds.left, bounds.right);
      p.z = clamp(p.z - Math.cos(angle) * step, bounds.top, bounds.bottom);
      this.playerYaw = PI - angle;
      this.moving = true;
    } else if (dest) {
      const goal = this.routeTarget;
      if (!this.live(goal)) this.destination = null;
      else if (dist(p, goal) < (dest.entity ? this.reach(goal) * 0.94 : 0.45)) {
        this.destination = null;
        if (dest.slot !== undefined) this.cast(dest.slot);
        else if (dest.entity) this.interact(goal);
      } else {
        const stepper = { ...origin };
        walk(stepper, goal, dt * speed);
        p.x = stepper.x;
        p.z = stepper.z;
        this.playerYaw = stepper.yaw;
        this.moving = true;
      }
    }
    if (this.fishing && t >= this.fishing.bite && t - dt < this.fishing.bite) this.events.sound?.('splash');
    if (this.fishing && t > this.fishing.bite + 3) {
      this.fishing = null;
      this.say('The fish escaped.');
    }
    chatter(this);
    if (
      this.auto &&
      this.cool[0] <= t &&
      this.focus &&
      this.live(this.focus) &&
      dist(this.focus, p) <= this.range
    )
      this.cast(0);
    const s = stats(p);
    if (!p.corpse) {
      if (!this.fighting) p.hp = Math.min(s.health, p.hp + dt * s.health * 0.045);
      p.mana = Math.min(s.mana, p.mana + dt * (this.fighting ? 3 : 9));
    }
    for (const e of this.entities) {
      if (e.until && e.until <= t) {
        e.until = 0;
        if (e.kind === 'enemy') {
          e.hp = e.max;
          e.x = e.home.x;
          e.z = e.home.z;
        }
      }
      if (e.until || dist(p, e) > 108) continue;
      e.moving = false;
      if (e.kind === 'player') {
        this.updateBot(e, dt);
        continue;
      }
      if (e.kind === 'wild') {
        e.x = e.home.x + Math.sin(t * 0.46 + e.phase) * 3;
        e.z = e.home.z + Math.cos(t * 0.46) * 2;
        e.yaw = t * 0.46 + PI / 2;
        e.moving = true;
      }
      if (e.kind !== 'enemy') continue;
      const d = dist(p, e);
      // Villages deter unprovoked attacks. Enemies hit by a hero or pet can fight back.
      const safe = p.corpse || t < this.protection || (!e.provoked && dist(p, this.zone) < 21);
      if (safe || dist(e, e.home) > 32 || d > 39) {
        e.engaged = e.provoked = false;
      } else if (d < (e.level > p.level + 2 ? 11 : 7)) e.engaged = true;
      if (e.engaged) {
        if (d > 2.05) walk(e, p, dt * (3.6 + e.level * 0.12));
        else if (e.cool < t) {
          const dmg = Math.max(
            3,
            Math.round(
              (6 + e.level * 4 + Math.max(0, e.level - p.level) * 4 - s.armor) * (this.guard > t ? 0.25 : 1),
            ),
          );
          p.riding = false;
          p.hp -= dmg;
          this.events.sound?.('hurt');
          this.lastHit = t;
          e.cool = t + 1.57;
          this.effect(p, '−' + dmg, 0xff5848);
          if (!this.focus) this.focus = e;
          if (p.hp <= 0) {
            this.die();
            return;
          }
        }
      } else {
        const a = t * 0.28 + e.phase;
        const goal = { x: e.home.x + Math.sin(a) * 2.2, z: e.home.z + Math.cos(a) * 2.2 };
        if (dist(e, goal) > 0.23) walk(e, goal, dt * 1.45);
        if (t - e.hurt > 12) e.hp = e.max;
      }
    }
    const pet = this.pet;
    pet.moving = false;
    if (p.pet >= 0 && !p.corpse) {
      const marked =
        this.focus?.kind === 'enemy' &&
        this.live(this.focus) &&
        (this.auto || p.command === 1) &&
        dist(p, this.focus) < 26
          ? this.focus
          : null;
      const target =
        p.command === 2 ? null : marked || this.nearest((e) => e.kind === 'enemy' && e.engaged, 11);
      const goal = target || { x: p.x + 1.58 * Math.cos(this.yaw), z: p.z + 1.58 * Math.sin(this.yaw) };
      if (dist(pet, p) > 32) {
        pet.x = p.x;
        pet.z = p.z;
      }
      if (dist(pet, goal) > (target ? 1.7 : 0.55)) walk(pet, goal, dt * 15);
      else if (target && t >= this.nextPet) {
        this.nextPet = t + 1.46;
        this.hit(
          target,
          4 + p.level * 2 + p.pets[p.pet] * 2 + (p.pet >= 2 ? 6 : 0) + (p.command === 1 ? 3 : 0),
          '✦ ',
        );
      }
    }
  }
}
