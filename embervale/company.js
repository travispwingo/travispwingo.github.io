// Those who walk beside the hero: the pet, the party, and the travellers who might join it.
// Where the party stands is in escort.js.
import { zones, dist } from './realm.js';
import { tuning } from './abilities.js';

export const company = {
  get petAlive() {
    return this.p.pet >= 0 && !this.pet.down && !this.p.corpse;
  },
  refreshPet(full = false) {
    const p = this.p;
    if (p.pet < 0) return;
    const { pet } = this;
    pet.max = Math.round((70 + p.level * 24) * (1 + p.pets[p.pet] * 0.05) * tuning(p, 'pet', 'health'));
    pet.hp = full ? pet.max : Math.min(pet.max, pet.hp);
    if (full) pet.down = 0;
  },
  // Travelers who agree to come along. They keep their class: warriors guard, clerics mend, the rest deal damage.
  invite(e) {
    if (e.kind !== 'player' || this.party.includes(e)) return false;
    if (this.party.length >= 4) {
      this.error('Your party is full.');
      return false;
    }
    e.companion = true;
    e.role = ['tank', 'damage', 'damage', 'healer'][e.job];
    e.level = this.p.level;
    e.max = Math.round((95 + e.level * 27) * (e.role === 'tank' ? 1.7 : 1));
    e.hp = e.max;
    e.auras = [];
    e.down = 0;
    e.cool = 0;
    e.goal = null;
    e.speech = 'Lead the way!';
    e.speaking = this.time + 4;
    this.party.push(e);
    this.p.tally.party = Math.max(this.p.tally.party, this.party.length);
    this.log(e.name + ' joins your party.', 'party');
    this.sound('accept');
    return true;
  },
  dismiss(e) {
    const i = this.party.indexOf(e);
    if (i < 0) return;
    this.party.splice(i, 1);
    this.release(e);
    this.log(e.name + ' leaves your party.', 'party');
  },
  release(e) {
    e.companion = false;
    e.role = undefined;
    e.down = 0;
    e.goal = null;
    e.stage = 0;
    for (const m of this.around) m.threat?.delete(e);
    if (e.zone < 6) {
      const z = zones[e.zone];
      e.x = z.x + (Math.random() - 0.5) * 14;
      e.z = z.z + 6 + Math.random() * 3;
    }
  },
  // Fill the empty places with whoever this party is missing.
  assemble() {
    const pool = this.residents('player').filter((e) => !e.companion);
    const near = (e) => dist(e, this.p);
    pool.sort((a, b) => near(a) - near(b));
    const roles = [this.p.job, ...this.party.map((m) => m.job)];
    for (const job of [0, 3, 2, 1, 2, 1]) {
      if (this.party.length >= 4) break;
      if ((job === 0 || job === 3) && roles.includes(job)) continue;
      const e = pool.find((x) => x.job === job && !x.companion);
      if (!e) continue;
      if (this.invite(e)) this.fallIn(e);
      roles.push(job);
    }
    return this.party.length;
  },
  // Friends help somebody who fights. Ten seconds of a fight without a blow, a shot or a spell from the hero,
  // and they lose heart: their own blows and prayers do only part of what they could.
  get forsaken() {
    return this.fighting && this.time - Math.max(this.swing, this.casting?.start || 0, this.peaceAt) > 10;
  },
  updateCompanion(e, i, dt) {
    const p = this.p,
      t = this.time;
    this.tickAuras(e);
    e.moving = false;
    if (e.down) {
      if (!this.fighting && t > this.lastHit + 5) {
        e.down = 0;
        e.hp = e.max * 0.5;
        this.effect(e, 'Revived', 0xfff0a0, null, { kind: 'buff', school: 'light' });
      }
      return;
    }
    if (!this.fighting) e.hp = Math.min(e.max, e.hp + dt * e.max * 0.08);
    const place = this.placeOf(e, i);
    if (dist(e, p) > (this.flight ? 6 : 45)) Object.assign(e, place);
    if (p.corpse) return;
    // Everyone steps out of a telegraphed blast: away from a circle, and round to the side of a breath.
    const turn = (h) => Math.atan2(Math.sin(Math.atan2(e.x - h.x, e.z - h.z) - h.yaw), Math.cos(Math.atan2(e.x - h.x, e.z - h.z) - h.yaw));
    const danger = this.hazards.find(
      (h) => dist(h, e) < h.radius + 0.5 && (h.shape === 'circle' ? h.until - t < 1.3 : Math.abs(turn(h)) < h.arc + 0.25),
    );
    if (danger?.shape === 'cone') {
      const a = danger.yaw + Math.sign(turn(danger) || 1) * 1.6;
      return this.walk(e, { x: e.x + Math.sin(a) * 3, z: e.z + Math.cos(a) * 3 }, dt * 6.6);
    }
    if (danger && e.role !== 'tank') {
      const a = Math.atan2(e.x - danger.x, e.z - danger.z) || i;
      this.walk(e, { x: danger.x + Math.sin(a) * (danger.radius + 2), z: danger.z + Math.cos(a) * (danger.radius + 2) }, dt * 6.6);
      return;
    }
    const haste = this.mod(e, 'haste');
    const heart = this.forsaken ? 0.45 : 1,
      base = (16 + e.level * 6.5) * this.mod(e, 'power') * heart;
    if (heart < 1 && !(this.pleaded > t)) {
      this.pleaded = t + 25;
      e.speech = p.name + ', we need you!';
      e.speaking = t + 5;
      this.log('[Party] ' + e.name + ': ' + e.speech, 'party');
    }
    if (e.role === 'healer' && e.cool <= t) {
      const hurt = [p, ...this.party.filter((m) => !m.down), ...(this.petAlive ? [this.pet] : [])]
        .map((u) => ({ u, share: u.hp / this.maxOf(u) }))
        .filter((x) => x.share < 0.8 && dist(x.u, e) < 32)
        .sort((a, b) => a.share - b.share)[0];
      if (hurt) {
        e.cool = t + 2.3 / haste;
        e.cast = t;
        this.heal(hurt.u, 0.22 * (0.4 + 0.6 * heart), { by: e });
        for (const m of this.around) if (m.engaged && m.threat) this.threaten(m, e, base * 0.3);
        return;
      }
    }
    let foe = null,
      best = 34;
    const mine = this.focus?.kind === 'enemy' && this.focus.engaged && this.live(this.focus) ? this.focus : null;
    for (const m of this.around) {
      if (m.kind !== 'enemy' || !m.engaged || !this.live(m) || this.held(m, 'hex')) continue;
      let d = dist(m, e);
      // The tank peels loose enemies. Others finish what the hero started, unless their healer is in trouble.
      if (e.role === 'tank' ? m.target !== e : m === mine) d -= 20;
      // Helpers called by a boss die first: they do more harm than he does and fall in seconds.
      if (e.role === 'damage' && m.summoned) d -= 24;
      if (e.role === 'damage' && m.rank !== 'boss' && (m.target?.role === 'healer' || (p.job === 3 && m.target === p))) d -= 30;
      if (d < best) {
        best = d;
        foe = m;
      }
    }
    if (foe) {
      const reach = e.job === 0 ? this.stand(foe) + 0.2 : 17 + this.girth(foe);
      // A tank who has lost an enemy calls it back from across the room.
      if (e.role === 'tank' && foe.target && foe.target !== e && !((e.taunt || 0) > t) && dist(e, foe) < 16) {
        e.taunt = t + 4;
        this.threaten(foe, e, Math.max(0, ...foe.threat.values()) * 1.35 - (foe.threat.get(e) || 0));
        this.effect(foe, 'Taunted', 0xffc06a, null, { kind: 'text' });
      }
      this.makeSpace(e, i, dt, e.role === 'tank' ? null : foe);
      if (dist(e, foe) > reach || !this.sees(e, foe)) this.walk(e, foe, dt * 6.6);
      else {
        e.yaw = Math.atan2(foe.x - e.x, foe.z - e.z);
        if (e.cool <= t) {
          e.cool = t + 1.8 / haste;
          e.cast = t;
          const coef = { tank: 0.5, damage: 0.8, healer: 0.35 }[e.role];
          this.assail(foe, base * coef * (0.9 + Math.random() * 0.2), {
            by: e, crit: 8, plain: e.job === 0, ranged: e.job > 0, magic: e.job > 1,
            school: ['steel', 'arrow', 'fire', 'light'][e.job], threat: e.role === 'tank' ? 9 : 0.8,
          });
        }
      }
      return;
    }
    this.follow(e, place, dt);
    this.makeSpace(e, i, dt);
  },
  // The pet trots at the hero's right hand, or at his left where a wall is in the way.
  get besides() {
    const { x, z } = this.p,
      side = (r) => ({ x: x - r * Math.cos(this.playerYaw), z: z + r * Math.sin(this.playerYaw) });
    return [side(1.58), side(-1.58)].find((spot) => this.vacant(spot)) || (this.afield && this.trail.at(-2)) || side(1.58);
  },
  updatePet(dt) {
    const p = this.p,
      { pet } = this,
      t = this.time;
    pet.moving = false;
    if (p.pet < 0 || p.corpse) return;
    pet.name = ['Timber wolf', 'Red fox', 'Spirit stag', 'Spirit fox', 'Spirit wolf'][p.pet];
    this.tickAuras(pet);
    if (pet.down) {
      if (t >= pet.down && !this.fighting) {
        pet.down = 0;
        pet.hp = pet.max;
        pet.x = p.x + 1;
        pet.z = p.z + 1;
      }
      return;
    }
    if (!this.fighting) pet.hp = Math.min(pet.max, pet.hp + dt * pet.max * 0.1);
    const f = this.focus,
      told = pet.order === 'attack';
    // Told to stay, it holds its ground and bites whatever comes close. Told to attack, it goes whatever its mood.
    const marked =
      f?.kind === 'enemy' && this.live(f) && !this.held(f, 'hex') && (told || this.auto || p.command === 1) && dist(p, f) < 32 ? f : null;
    if (told && !marked) pet.order = 'follow';
    const waiting = pet.order === 'stay';
    const target =
      p.command === 2 && !told
        ? null
        : (waiting ? null : marked) ||
          this.nearest((e) => e.kind === 'enemy' && e.engaged && !this.held(e, 'hex'), waiting ? 6 : 13, waiting ? pet : p);
    const goal = target || (waiting ? pet : this.besides);
    if (dist(pet, p) > (waiting ? 60 : 40)) {
      pet.order = 'follow';
      pet.x = p.x;
      pet.z = p.z;
    }
    if (!target) {
      if (dist(pet, goal) > 0.55)
        this.walk(pet, !this.afield || this.walkable(pet, goal) ? goal : this.track(pet, goal), dt * Math.min(15, 6.5 + dist(pet, goal)));
      return;
    }
    const range = dist(pet, target);
    if (range > this.stand(target) + 0.2) return this.walk(pet, target, dt * 11);
    pet.yaw = Math.atan2(target.x - pet.x, target.z - pet.z);
    // A growl of its own every few seconds keeps the enemy's eyes on the pet, unless its master is too eager.
    if (p.command !== 2 && !(this.cool.growl > t) && target.target !== pet && target.target) this.growl(target);
    if (t < this.nextPet) return;
    this.nextPet = t + 1.8 / this.haste;
    pet.strike = t;
    const rank = p.pets[p.pet];
    const dmg = this.power * 0.2 * (1 + rank * 0.05 + (p.pet >= 2 ? 0.15 : 0) + (p.command === 1 ? 0.08 : 0)) * tuning(p, 'pet', 'dmg') *
      this.mod(p, 'pack');
    this.assail(target, dmg * (0.9 + Math.random() * 0.2), { by: pet, school: 'blood', crit: 5, plain: true, threat: 2.5 });
  },
  growl(e) {
    if (this.cool.growl > this.time) return;
    this.setCool('growl', 5);
    const top = Math.max(1, ...(e.threat?.values() || []));
    this.threaten(e, this.pet, top * 0.5 + this.power * 0.6);
    this.effect(e, 'Bristle', 0xffc06a, null, { kind: 'text' });
    this.sound('roar', false, { at: this.pet, kind: 'wolf' });
  },
  // Orders from the hunter: attack, follow, stay, growl.
  order(what) {
    const { pet } = this,
      f = this.focus;
    if (!this.petAlive) return this.error('Your companion cannot hear you.');
    if (what === 'growl') {
      if (this.cool.growl > this.time) return this.error('That is not ready yet.');
      if (f?.kind !== 'enemy' || !this.live(f)) return this.error('You have no target.');
      if (dist(pet, f) > 10) return this.error('Your companion is too far away.');
      this.engage(f, pet);
      return this.growl(f);
    }
    if (what === 'attack' && (f?.kind !== 'enemy' || !this.live(f))) return this.error('You have no target.');
    pet.order = what;
    if (what === 'follow') {
      this.auto = false;
      for (const e of this.around) if (e.threat?.has(pet)) e.threat.set(pet, 0);
    }
  },
  updateBot(e, dt) {
    if (e.delay > 0) {
      e.delay -= dt;
      return;
    }
    if (!e.goal) {
      const all = this.residents(['npc', 'enemy', 'herb'][e.stage], e.zone);
      const choices =
        e.stage !== 1 ? all : all.filter((a) => a.rank === 'normal' && !a.pack && dist(a.home, zones[e.zone]) < 60);
      e.goal = choices[Math.floor(Math.random() * choices.length)];
    }
    // Speak from the side so waiting visitors don't stand in front of the quest giver.
    const approach = e.stage === 0 ? { x: e.goal.x + (e.nr % 2 ? 2 : -2), z: e.goal.z - 0.72 } : e.goal;
    if (dist(e, approach) > (e.stage === 0 ? 0.36 : 1.9)) this.walk(e, approach, dt * 3.7);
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
  },
};
