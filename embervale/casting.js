// The hero's hands: which key does what and why not, the one press that may wait its turn, casts that take time and can
// be pushed back, and the automatic blows and shots in between.
import { stats, dist } from './realm.js';
import { abilities, schools, tuned } from './abilities.js';
import { goods } from './crafts.js';
import { species } from './bestiary.js';

export const GCD = 1.5;
// A press this shortly before the hand is free again is kept, not lost.
const patience = 0.4;
// An archer needs room to draw. Any closer and the knife comes out.
export const closest = 5;
export const casting = {
  setCool(id, seconds) {
    this.cool[id] = this.time + seconds;
    this.span[id] = seconds;
  },
  // Seconds until this could be used again.
  wait(id) {
    return Math.max(0, Math.max(this.cool[id] || 0, abilities[id] ? this.gcd : 0) - this.time);
  },
  // What an action button needs to draw: seconds left, sweep fraction, and whether it could be used now.
  readiness(id) {
    const a = abilities[id];
    const until = Math.max(this.cool[id] || 0, a && this.gcd > this.time ? this.gcd : 0);
    const left = Math.max(0, until - this.time);
    const span = until === this.cool[id] ? this.span[id] : GCD;
    const p = this.p,
      queued = this.queued?.id === id;
    if (!a) return { left, share: left ? left / span : 0, known: true, afford: true, inRange: true, queued };
    const t = tuned(p, id);
    const target = this.focus?.kind === 'enemy' && this.live(this.focus) ? this.focus : null;
    return {
      left,
      share: left ? left / span : 0,
      known: p.level >= a.level,
      afford: p.mana >= t.cost && !(t.below && target && target.hp / target.max > t.below),
      inRange:
        !t.range || t.friend || !target || (dist(p, target) <= t.range + this.girth(target) && !(t.near && this.tooNear(target, t.near))),
      queued,
    };
  },
  tooNear(e, room = closest) {
    return dist(this.p, e) - this.girth(e) < room;
  },
  // Whom to strike: the one selected, else whoever is nearest and in sight.
  prey() {
    const e = this.focus;
    if (e?.kind === 'enemy' && this.live(e)) return e;
    return this.nearest((x) => x.kind === 'enemy' && !species[x.species].prey && dist(x, this.p) < 38 && this.sees(this.p, x), 38);
  },
  // Out of reach: walk there if the player likes to be walked, else say so and keep the weapon ready.
  approach(e, use) {
    if (this.walks !== false) {
      this.route(e, true);
      this.destination.use = use;
      return;
    }
    this.focus = e;
    this.auto = true;
    this.error(this.sees(this.p, e) ? 'Out of range.' : 'Your target is out of sight.');
  },
  attack(e = this.focus) {
    // Begin automatic attacks, approaching first if necessary.
    const p = this.p;
    if (this.flight || p.corpse) return;
    if (e?.kind !== 'enemy' || !this.live(e)) e = this.prey();
    if (!e) return this.error('There is nobody to fight here.');
    this.fishing = null;
    if (dist(p, e) > this.range + this.girth(e) || !this.sees(p, e)) return this.approach(e, 'attack');
    this.focus = e;
    this.auto = true;
    p.riding = false;
  },
  use(id) {
    const p = this.p,
      t = this.time;
    if (this.flight || p.corpse) return;
    if (id === 'attack') return this.attack();
    if (id === 'potion' || id === 'mount' || id === 'fish' || id === 'hearth') return this.utility(id);
    if (id in goods) return this.consume(id);
    const known = abilities[id];
    if (!known || known.job !== p.job) return;
    if (p.level < known.level) return this.error('You learn ' + known.name + ' at level ' + known.level + '.');
    const a = tuned(p, id);
    const hostile = a.range > 0 && !a.friend;
    if (hostile) {
      // An offensive skill always starts automatic attacks, even while it recovers.
      const e = this.prey();
      if (!e) return this.error('You have no target.');
      if (dist(p, e) > a.range + this.girth(e) || !this.sees(p, e)) return this.approach(e, id);
      if (a.near && this.tooNear(e, a.near)) {
        this.attack(e);
        return this.error(a.charge ? 'Too close to charge.' : 'Too close to shoot.');
      }
      this.destination = null;
      this.focus = e;
      this.auto = true;
      this.fishing = null;
      p.riding = false;
      this.playerYaw = Math.atan2(e.x - p.x, e.z - p.z);
    }
    // Busy hands: a press in the last moment waits its turn, an earlier one is told why.
    const busy = this.casting && !this.casting.gather ? this.casting.end - t : 0,
      left = this.wait(id);
    if (busy > 0 || left > 0) {
      if (Math.max(busy, left) <= patience) this.queued = { id, until: t + patience + 0.1 };
      else this.error(busy > 0 ? 'Another action is in progress.' : 'That is not ready yet.');
      return;
    }
    if (this.held(p, 'stun')) return this.error('You are stunned.');
    if (a.below && this.focus.hp / this.focus.max > a.below) return this.error('Your target is not weak enough yet.');
    if (p.mana < a.cost) return this.error('Not enough ' + this.resource.name.toLowerCase() + '.');
    if (a.cast && this.steering) return this.error('You cannot do that while moving.');
    this.queued = null;
    this.break(p, 'food');
    this.casting = null;
    const target = a.friend ? this.ally(a) : hostile ? this.focus : p;
    this.gcd = t + GCD / Math.min(1.5, this.haste);
    if (a.cast) {
      if (this.moving) this.destination = null;
      const time = a.channel ? a.cast : a.cast / this.haste;
      this.casting = { name: a.name, id, target, start: t, end: t + time, school: a.school, channel: a.channel || 0, waves: 0, pushed: 0 };
      if (a.channel) this.casting.gap = time / a.channel;
      this.sound('cast', true, { school: a.school });
      if (a.channel) this.pay(a);
      return;
    }
    this.pay(a);
    this.resolve(a, target);
  },
  // The press that was waiting, as soon as the hand is free.
  serveQueue() {
    const q = this.queued;
    if (!q || this.casting || this.wait(q.id) > 0) {
      if (q && this.time > q.until && !this.casting) this.queued = null;
      return;
    }
    this.queued = null;
    this.use(q.id);
  },
  pay(a) {
    this.p.mana = Math.max(0, this.p.mana - a.cost);
    this.spentAt = this.time;
    if (a.cool) this.setCool(a.id, a.cool);
  },
  // Friendly spells choose a selected party member, else whoever nearby is hurt the most.
  ally() {
    const chosen = this.party.find((m) => m === this.focus && !m.down);
    if (chosen) return chosen;
    let best = this.p,
      low = this.p.hp / this.maxOf(this.p);
    for (const m of [...this.party, ...(this.petAlive ? [this.pet] : [])]) {
      if (m.down || dist(m, this.p) > 30) continue;
      if (m.hp / m.max < low - 0.12) {
        best = m;
        low = m.hp / m.max;
      }
    }
    return best;
  },
  resolve(a, target) {
    const p = this.p;
    this.lastUsed = a.id;
    this.swing = this.time;
    this.shown = { id: a.id, school: a.school, at: this.time };
    if (p.job >= 2 || a.heal || a.hot || a.shield || a.buff)
      this.sound(a.heal || a.hot ? 'heal' : 'release', true, { school: a.school });
    if (a.level > 20 && !a.channel) this.sound('tune.' + a.id, true);
    if (a.range === 0 || a.friend)
      this.effect(target === p || !target ? p : target, a.dmg || a.aoe ? '' : a.name, schools[a.school], null, {
        kind: a.aoe ? 'burst' : a.leap ? 'leap' : 'buff',
        school: a.school,
        radius: a.aoe,
        name: a.name,
      });
    if (a.gain) p.mana = Math.min(100, p.mana + a.gain);
    if (a.free) {
      this.break(p, 'root');
      this.break(p, 'slow');
    }
    if (a.leap) {
      const way = Math.sign(a.leap);
      for (let i = 0; i < Math.abs(a.leap) * 2; i++)
        this.step(p, p.x + Math.sin(this.playerYaw) * 0.5 * way, p.z + Math.cos(this.playerYaw) * 0.5 * way);
      this.jump = a.free ? 0 : 0.78;
    }
    if (a.buff) {
      const { time, ...mods } = a.buff;
      const aura = { id: a.id, name: a.name, good: true, time, mods, school: a.school, by: p };
      for (const u of a.party ? [p, ...this.party] : [p]) this.affix(u, aura);
    }
    if (a.shield)
      this.affix(target, { id: 'shield', name: a.name, good: true, time: a.time, school: a.school, by: p, absorb: this.maxOf(target) * a.shield });
    if (a.whole) for (const u of [p, ...this.party.filter((m) => !m.down)]) this.mend(u, a.heal, a.name);
    else if (a.heal) this.mend(a.friend ? target : p, a.heal, a.name);
    if (a.fuel) p.mana = Math.min(stats(p).mana, p.mana + stats(p).mana * a.fuel);
    if (a.pet && this.petAlive) this.heal(this.pet, a.pet, { name: a.name });
    if (a.hot)
      this.affix(a.friend ? target : p, {
        id: a.id, name: a.name, good: true, time: a.hot.time, school: a.school, by: p,
        tick: { every: a.hot.every, pct: (a.hot.pct * a.hot.every) / a.hot.time },
      });
    if (a.charge) {
      this.dash = { to: target, a };
      return;
    }
    this.strike(a, target);
  },
  // Healing draws the eye of everybody who is trying to kill.
  mend(u, part, name) {
    const before = u.hp;
    this.heal(u, part, { name });
    for (const e of this.fighters || []) if (e.threat && this.live(e)) this.threaten(e, this.p, (u.hp - before) * 0.4);
  },
  // Apply the harmful half of an ability to its target and anything caught in the blast.
  strike(a, target) {
    const p = this.p;
    if (!a.dmg && !a.dot && !a.root && !a.hex) return;
    const centre = a.range === 0 ? p : target;
    const foes = a.aoe
      ? this.around
          .filter((e) => e.kind === 'enemy' && this.live(e) && dist(e, centre) < a.aoe + this.girth(e) && this.sees(centre, e))
          .sort((x, y) => dist(x, centre) - dist(y, centre))
          .slice(0, a.max)
      : [target];
    // What falls out of the sky is seen where it falls, once for all whom it strikes.
    if (a.sky && a.aoe && target.kind !== 'spot')
      this.effect(target, '', schools[a.school], null, { kind: 'burst', school: a.school, radius: a.aoe, name: a.name });
    const { crit } = stats(p),
      magic = p.job > 1 || a.school === 'frost';
    let landed = false;
    for (const e of foes) {
      if (!this.live(e)) continue;
      const boss = e.rank === 'boss' || e.rank === 'world',
        fast = a.brittle && (this.held(e, 'root') || this.held(e, 'stun')),
        harm = this.power * (a.dmg || 0) * (0.92 + Math.random() * 0.16) * (fast ? a.brittle : 1);
      const hit = this.assail(e, harm, {
        school: a.school, name: a.name, magic, crit, ranged: p.job > 0 || a.range > 9, threat: a.threat || 1, idle: !a.dmg,
      });
      if (!hit) continue;
      landed = true;
      if (a.leech) this.mend(p, (harm * a.leech) / this.maxOf(p), a.name);
      if (!this.live(e)) continue;
      const root = a.root && !boss,
        stun = a.stun && !boss;
      if (a.interrupt) this.hush(e, a.name);
      if (stun) this.affix(e, { id: 'stun', name: a.name, time: a.stun, stun: true, school: a.school, by: p });
      if (stun || (a.hex && !boss)) e.casting = null;
      if (a.slow) this.affix(e, { id: 'slow', name: a.name, time: a.slow.time, slow: true, mods: { speed: boss ? 0.85 : a.slow.m }, school: a.school, by: p });
      if (a.dot)
        this.affix(e, {
          id: a.id, name: a.name, time: a.dot.time, school: a.school, by: p,
          tick: { every: a.dot.every, dmg: (this.power * a.dot.coef * a.dot.every) / a.dot.time },
        });
      if (a.mark) {
        const { time, ...mods } = a.mark;
        this.affix(e, { id: a.id, name: a.name, time, mods, school: a.school, by: p });
      }
      if (root) this.affix(e, { id: 'root', name: a.name, time: a.root, root: true, school: a.school, by: p });
      if (a.hex) {
        if (boss) {
          this.effect(e, 'Immune', 0xffffff, null, { kind: 'text' });
          this.tell('immune', p, e, { name: a.name });
        } else {
          this.affix(e, { id: 'hex', name: a.name, time: a.hex, hex: true, school: a.school, by: p });
          this.effect(e, 'Hexed', schools.arcane, p, { kind: 'burst', school: 'arcane', radius: 1.5 });
          if (this.focus === e) this.auto = false;
        }
      }
    }
    // A blow that found nothing costs a warrior little of the anger behind it.
    if (!landed && p.job === 0 && foes.length) p.mana = Math.min(100, p.mana + a.cost * 0.8);
  },
  // Break a spell in the making. Its caster needs four seconds to find the words again.
  hush(e, name = '') {
    if (!e.casting) return;
    e.casting = null;
    e.hushed = this.time + 4;
    e.ready = e.ready?.map((n) => Math.max(n, this.time + 4));
    this.effect(e, 'Interrupted', 0xffffff, null, { kind: 'text' });
    this.tell('interrupt', this.p, e, { name });
  },
  interruptCast() {
    if (!this.casting) return;
    this.casting = null;
    this.events.interrupted?.();
  },
  // A blow on a caster costs half a second, three times at most. It ends anything done with calm hands.
  shake() {
    const c = this.casting;
    if (!c) return;
    if (c.gather) return this.interruptCast();
    if (c.pushed >= 3) return;
    c.pushed = (c.pushed || 0) + 1;
    if (c.channel) c.end = Math.max(this.time, c.end - 0.5);
    else {
      const late = Math.min(0.5, this.time - c.start);
      c.start += late;
      c.end += late;
    }
  },
  updateCast() {
    const c = this.casting,
      t = this.time;
    if (c.target?.kind === 'enemy' && !this.live(c.target) && !c.channel) {
      this.casting = null;
      return;
    }
    if (this.held(this.p, 'stun')) return this.interruptCast();
    if (c.channel) {
      const a = tuned(this.p, c.id);
      if (c.waves < c.channel && t >= c.start + c.gap * (c.waves + 0.6)) {
        c.waves++;
        const spot = c.target === this.p ? this.p : { x: c.target.x, z: c.target.z, kind: 'spot' };
        this.swing = t;
        if (a.level > 20) this.sound('tune.' + c.id, true);
        this.effect(spot, '', schools[a.school], null, { kind: 'burst', school: a.school, radius: a.aoe, name: a.name });
        this.strike({ ...a, id: c.id }, spot);
        if (a.mend) for (const u of [this.p, ...this.party]) if (!u.down) this.heal(u, a.mend, { name: a.name });
      }
      if (t >= c.end) this.casting = null;
      return;
    }
    if (t < c.end) return;
    this.casting = null;
    if (c.hearth) return this.home();
    if (c.gather) return this.gathered(c.gather);
    const a = tuned(this.p, c.id);
    if (this.p.mana < a.cost) return this.error('Not enough ' + this.resource.name.toLowerCase() + '.');
    if (c.target?.kind === 'enemy') {
      if (dist(this.p, c.target) > a.range + this.girth(c.target) + 6) return this.error('Out of range.');
      if (!this.sees(this.p, c.target)) return this.error('Your target is out of sight.');
    }
    this.pay(a);
    this.resolve(a, c.target);
  },
  // Plain blows and shots. Bows and staves need a steady stance: half a second after the last step.
  autoAttack() {
    const p = this.p,
      e = this.focus;
    if (!this.auto || !e || e.kind !== 'enemy' || !this.live(e) || p.corpse) return;
    if (this.casting || this.dash || this.nextSwing > this.time) return;
    if (this.held(p, 'stun') || dist(e, p) > this.range + this.girth(e) || !this.sees(p, e)) return;
    // Close up, archers use a knife and casters the heavy end of the staff.
    const near = p.job > 0 && this.tooNear(e, 3),
      ranged = p.job > 0 && !near;
    if (ranged && (this.time - this.steppedAt < 0.5 || (p.job === 1 && this.tooNear(e)))) return;
    const s = stats(p),
      [low, high] = s.damage;
    this.nextSwing = this.time + s.swing / this.haste;
    if (!this.moving) this.playerYaw = Math.atan2(e.x - p.x, e.z - p.z);
    this.swing = this.time;
    if (p.job === 0) p.mana = Math.min(100, p.mana + 12);
    this.assail(e, (low + Math.random() * (high - low)) * this.mod(p, 'power') * (near && p.job === 1 ? 0.6 : 1), {
      crit: s.crit,
      plain: true,
      ranged,
      magic: ranged && p.job > 1,
      school: ranged ? ['steel', 'arrow', 'fire', 'light'][p.job] : 'steel',
    });
  },
};
