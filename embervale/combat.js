// Harm and healing: auras, the roll behind every blow, damage given and taken, and what a kill brings.
// The hero's own abilities, casts and automatic blows are in casting.js.
import { stats, dist, clamp } from './realm.js';
import { abilities, schools } from './abilities.js';
import { species, ranks } from './bestiary.js';
import { strikeOdds, woundOdds, spellOdds, rollOn, share, spellCrit } from './odds.js';
import { guard } from './sheet.js';
import { LAST } from './tables/climb.js';

const words = { miss: 'Miss', dodge: 'Dodge', parry: 'Parry', resist: 'Resist' };
// Armour and shields only help against these.
const bodily = new Set(['steel', 'blood', 'arrow']);
const white = 0xffffff;
export const combat = {
  // One line for the combat log. The interface turns it into words.
  tell(kind, from, to, more) {
    this.events.blow?.({ kind, from, to, name: '', amount: 0, own: from === this.p, ...more });
  },
  // ——— Auras ———
  aurasOf(u) {
    return u === this.p ? this.auras : (u.auras ??= []);
  },
  affix(u, aura) {
    const list = this.aurasOf(u),
      i = list.findIndex((a) => a.id === aura.id);
    const next = { start: this.time, until: this.time + aura.time, ...aura };
    if (next.tick) next.tick = { ...next.tick, next: this.time + next.tick.every };
    if (i >= 0) list[i] = next;
    else {
      list.push(next);
      this.tell('gain', aura.by || null, u, { name: aura.name, good: !!aura.good, school: aura.school });
    }
    return next;
  },
  held(u, key) {
    return this.aurasOf(u).some((a) => a[key]);
  },
  mod(u, key) {
    let n = 1;
    for (const a of this.aurasOf(u)) if (a.mods?.[key]) n *= a.mods[key];
    return n;
  },
  break(u, key) {
    const list = this.aurasOf(u);
    for (let i = list.length; i--; ) if (list[i][key]) list.splice(i, 1);
  },
  tickAuras(u) {
    const list = this.aurasOf(u);
    if (!list.length) return;
    for (const a of [...list]) {
      while (a.tick && a.tick.next <= this.time && a.tick.next <= a.until + 0.001) {
        a.tick.next += a.tick.every;
        if (a.tick.dmg) {
          if (u.kind === 'enemy') this.hurt(u, a.tick.dmg, { by: a.by, school: a.school, tick: true, name: a.name });
          else this.wound(u, a.tick.dmg, { school: a.school, tick: true, name: a.name, from: a.by });
        }
        if (a.tick.pct) this.heal(u, a.tick.pct, { quiet: a.food, mana: a.food, name: a.name });
      }
      if (a.until <= this.time) {
        const i = list.indexOf(a);
        if (i >= 0) {
          list.splice(i, 1);
          this.tell('fade', null, u, { name: a.name, good: !!a.good });
        }
      }
    }
  },
  // ——— Measures ———
  maxOf(u) {
    return u === this.p ? stats(this.p).health : u.max;
  },
  get power() {
    return stats(this.p).power * this.mod(this.p, 'power');
  },
  get haste() {
    return (1 + stats(this.p).haste / 100) * this.mod(this.p, 'haste');
  },
  // What a body burns to use its abilities. Creatures that only claw and bite have none.
  gauge(u) {
    if (u === this.p) return { ...this.resource, value: this.p.mana, max: stats(this.p).mana };
    if (u?.kind === 'enemy' && u.mana !== undefined) return { name: 'Mana', color: '#2b61cb', value: u.mana, max: 100 };
    return null;
  },
  // Is `a` standing behind the back of `b`, who faces `yaw`?
  behind(a, b, yaw = b.yaw || 0) {
    const turn = Math.atan2(a.x - b.x, a.z - b.z) - yaw;
    return Math.cos(turn) < -0.25;
  },
  heal(u, part, { quiet = false, mana = false, name = '', by = this.p } = {}) {
    const max = this.maxOf(u);
    if (u === this.p && this.p.corpse) return;
    const amount = Math.round(Math.min(max - u.hp, max * part));
    u.hp = Math.min(max, u.hp + max * part);
    if (mana && u === this.p && this.p.job >= 2) {
      const m = stats(this.p).mana;
      this.p.mana = Math.min(m, this.p.mana + m * part);
    }
    if (quiet || amount <= 0) return;
    this.effect(u, '+' + amount, 0x80ffba, null, { kind: 'heal', school: 'life' });
    this.tell('heal', by, u, { name, amount });
  },
  threaten(e, who, amount) {
    e.threat ??= new Map();
    e.threat.set(who, (e.threat.get(who) || 0) + amount);
  },
  // ——— The hero, a pet or a companion strikes a creature ———
  // One roll decides between a miss, a dodge, a parry, a block, a glancing blow, a critical one and a plain hit.
  // Answers whether the blow landed, so that a stun or a poison knows if it may follow.
  assail(e, amount, { by = this.p, magic = false, plain = false, ranged = false, crit = 5, idle = false, ...rest } = {}) {
    if (!this.live(e)) return false;
    if (e.evading) {
      if (by === this.p) this.effect(e, 'Evade', white, null, { kind: 'text' });
      return false;
    }
    const gap = e.level - this.p.level,
      { type, shield } = species[e.species];
    // His own will to fight is what keeps a chase going (enemies.js).
    if (by === this.p && !(plain && this.runsFrom(e))) this.dared = this.time;
    const helpless = this.held(e, 'stun') || this.held(e, 'hex') || e.asleep;
    const odds = magic
      ? spellOdds({ gap, crit })
      : strikeOdds({ gap, type, shield, crit, plain, ranged, behind: helpless || this.behind(by, e) });
    let outcome = rollOn(odds);
    // A creature caught asleep never sees the first blow coming.
    if (e.asleep) outcome = 'crit';
    if (outcome === 'miss' && magic) outcome = 'resist';
    if (words[outcome]) {
      this.engage(e, by);
      this.threaten(e, by, 1);
      if (by === this.p || by === this.pet) this.lastHit = this.time;
      this.effect(e, words[outcome], white, by === this.p || by === this.pet ? by : null, {
        kind: 'text', outcome, by: by === this.p ? 'me' : 'pet', id: e.id,
      });
      this.sound(outcome === 'resist' ? 'miss' : outcome, by === this.p, { at: e });
      this.tell(outcome, by, e, { name: rest.name, school: rest.school });
      return false;
    }
    // A curse or a snare without any harm in it.
    if (idle) {
      this.engage(e, by);
      this.threaten(e, by, 1);
      return true;
    }
    const lucky = outcome === 'crit';
    this.hurt(e, amount * (lucky && magic ? spellCrit : share[outcome]), { by, crit: lucky, outcome, ...rest });
    return true;
  },
  // Harm that has already found its mark. `by` is the hero, the pet or a party member.
  hurt(e, amount, { by = this.p, school = 'steel', crit = false, tick = false, name = '', threat = 1, outcome = 'hit' } = {}) {
    if (!this.live(e) || e.evading) return;
    const mine = by === this.p;
    amount = Math.max(1, Math.round(amount * this.mod(e, 'taken')));
    e.hp = Math.max(0, e.hp - amount);
    this.break(e, 'hex');
    const own = mine && !tick && name !== abilities.charge.name;
    if (!tick) this.sound(outcome === 'block' ? 'block' : mine && crit ? 'crit' : 'impact', own, { at: e, school });
    this.engage(e, by);
    e.hurt = this.time;
    if (!tick) this.sound('wound', false, { at: e, kind: e.species });
    if (mine || by === this.pet) this.lastHit = this.time;
    this.threaten(e, by, amount * threat * (mine && this.p.job === 0 ? 1.7 : 1));
    const pet = by === this.pet,
      blocked = outcome === 'block';
    this.effect(
      e,
      (pet ? '✦ ' : '') + '−' + amount + (crit ? '!' : blocked ? ' blocked' : ''),
      pet ? 0x68efff : schools[school],
      tick ? null : mine || pet ? by : null,
      { kind: 'hit', school, crit, tick, name, outcome, by: mine ? 'me' : pet ? 'pet' : 'ally', src: tick ? null : { x: by.x, z: by.z, job: by.job }, id: e.id },
    );
    this.tell('hit', by, e, { name, amount, school, crit, tick, blocked, glance: outcome === 'glance' });
    if (e.hp <= 0) this.slay(e, own, by);
  },
  slay(e, own, by = this.p) {
    const p = this.p,
      s = species[e.species],
      rank = ranks[e.rank];
    // Out in the open land the road goes on, and whoever comes back soon should find it as he left it. A place that
    // somebody clears foe by foe stays cleared until he is done, and a while longer.
    const back = typeof e.id === 'string' ? Math.max(e.lair ? 900 : 240, rank.respawn) : rank.respawn;
    this.gone(e, this.time + (e.summoned ? 1e9 : back * (0.85 + Math.random() * 0.3)));
    e.fell = this.time;
    this.settle(e);
    this.sound('slay', own);
    this.sound('death', false, { at: e, kind: e.species });
    for (const m of this.around)
      if (m.summoned === e && this.live(m)) {
        m.until = 1e9;
        m.fell = this.time;
        this.settle(m);
      }
    this.orphan(e);
    const next = this.nearest((m) => m.kind === 'enemy' && m.engaged && m.threat?.has(p), this.range + 2);
    if (e === this.focus) {
      this.auto = false;
      this.focus = null;
      this.destination = null;
      if (this.casting?.target === e) this.casting = null;
      // Turn to whoever is still trying to kill us.
      if (next) {
        this.focus = next;
        this.auto = true;
      }
    }
    // With nobody left to fight, the hero can sit down to eat almost at once.
    if (!this.around.some((m) => m.engaged)) this.lastHit = this.time - 2.5;
    if (e.summoned) return this.tell('slay', by, e);
    p.tally.kills++;
    if (e.rank === 'rare') p.tally.rares++;
    if (e.species in p.tally) p.tally[e.species]++;
    this.advance('kill', e.species, e);
    this.advance('drop', e.species, e);
    const gap = p.level - e.level;
    // Whoever is far above the last level is worth no more than one who has it.
    const base = gap > 6 ? 2 : (26 + Math.min(LAST, e.level) * 8) * rank.xp * Math.max(0.2, 1 - Math.max(0, gap - 2) * 0.2);
    const earned = this.xp(base * (1 - this.party.length * 0.06), true);
    this.log(e.name + ' defeated' + (earned ? ' · +' + earned + ' XP' : ''));
    this.tell('slay', by, e, { xp: earned });
    if (earned) this.effect(p, '+' + earned + ' XP', 0xd9a2ff, null, { kind: 'xp' });
    // Talents: Headsman hands back rage on a Finishing Blow kill.
    if (p.job === 0 && p.talents.a4 && this.lastUsed === 'execute') p.mana = Math.min(100, p.mana + 10 * p.talents.a4);
    e.drops = this.spoils(e, s);
    this.save();
  },
  // ——— A creature strikes the hero, the pet or a companion ———
  // Marked ground and breath are dodged with the feet and never roll. Everything aimed at a body does.
  assault(e, u, amount, { school = 'steel', ranged = false, magic = !bodily.has(school), ...rest } = {}) {
    const me = u === this.p;
    if (u.down || (me && this.p.corpse)) return false;
    const gap = e.level - this.p.level,
      s = me ? stats(this.p) : { dodge: 5, parry: u.role === 'tank' ? 5 : 0, block: u.role === 'tank' ? 15 : 0 },
      back = this.behind(e, u, me ? this.playerYaw : u.yaw);
    const odds = magic ? { miss: clamp(3 - gap, 1, 6), crit: 5 } : woundOdds({ gap, s, ranged, behind: back || (me && !!this.casting) });
    let outcome = rollOn(odds);
    if (outcome === 'miss' && magic) outcome = 'resist';
    if (words[outcome]) {
      this.effect(u, words[outcome], white, null, { kind: 'text', outcome, me, src: { x: e.x, z: e.z, id: e.id } });
      this.sound(outcome === 'resist' ? 'miss' : outcome, me, { at: u });
      this.tell(outcome, e, u, { name: rest.name, school });
      if (me) this.lastHit = this.time;
      return false;
    }
    const crit = outcome === 'crit';
    this.wound(u, amount * (crit && magic ? spellCrit : share[outcome]), { from: e, school, crit, outcome, ...rest });
    // Turning your back on an enemy and running may cost you your footing, but only once on the way: else every
    // stumble would bring the next blow, and nobody would ever get away.
    const runs = me && back && !magic && this.moving && !this.p.corpse;
    if (runs && this.time > (this.sure ?? 0) && Math.random() < 0.35) {
      this.sure = this.time + 12;
      this.affix(this.p, {
        id: 'dazed', name: 'Stumbling', time: 2, slow: true, mods: { speed: 0.6 }, school: 'steel', by: e,
      });
      this.effect(u, 'Stumbling', 0xffb27a, null, { kind: 'text' });
    }
    return true;
  },
  // Harm the hero, the pet or a companion.
  wound(u, amount, { school = 'steel', tick = false, name = '', from = null, crit = false, outcome = 'hit' } = {}) {
    const me = u === this.p;
    if (me && (this.p.corpse || this.time < this.protection)) return;
    if (u.down) return;
    if (bodily.has(school)) {
      if (me) amount *= 1 - guard(stats(this.p).armor, from?.level ?? this.p.level);
      else amount *= u.role === 'tank' ? 0.5 : u === this.pet ? 0.6 : 0.8;
    } else if (!me) amount *= u.role === 'tank' ? 0.6 : 0.8;
    amount *= this.mod(u, 'taken');
    let absorbed = 0;
    for (const a of this.aurasOf(u))
      if (a.absorb && amount > 0) {
        const eaten = Math.min(a.absorb, amount);
        a.absorb -= eaten;
        amount -= eaten;
        absorbed += Math.round(eaten);
        if (a.absorb <= 0) a.until = this.time;
      }
    amount = Math.round(amount);
    if (amount <= 0) {
      this.tell('absorb', from, u, { name, school, absorbed });
      return this.effect(u, 'Absorbed', 0xbfe4ff, null, { kind: 'text', me });
    }
    u.hp -= amount;
    this.break(u, 'food');
    if (!me) u.hurt = this.time;
    if (me) {
      this.p.riding = false;
      this.lastHit = this.wounded = this.time;
      this.sound('hurt', undefined, { school });
      if (this.p.job === 0) this.p.mana = Math.min(100, this.p.mana + 5);
      if (!tick) {
        this.shake();
        this.scuff();
      }
    }
    this.effect(u, '−' + amount + (outcome === 'block' ? ' blocked' : ''), 0xff5848, null, {
      kind: 'wound', school, tick, name, crit, outcome, by: 'enemy', me, src: from && !tick ? { x: from.x, z: from.z, id: from.id } : null,
    });
    this.tell('hit', from, u, { name, amount, school, crit, tick, absorbed, blocked: outcome === 'block' });
    if (u.hp > 0) return;
    if (me) return this.die();
    u.hp = 0;
    u.down = this.time + (u === this.pet ? 25 : 1e9);
    this.log((u.name || 'Your pet') + ' has fallen!', 'yell');
    for (const e of this.around) e.threat?.delete(u);
  },
};
