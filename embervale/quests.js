// Quests and growth: offers, objectives, rewards, levels, talents and feats.
import { zones, stats, xpFor, gear, dist } from './realm.js';
import { money } from './items.js';
import { talentPoints, spent, canLearn, talents, rankAt, risesBy, roman } from './abilities.js';
import { species } from './bestiary.js';
import { feats } from './crafts.js';
import { LAST } from './tables/climb.js';

export const quests = {
  get active() {
    return this.jobs.filter((q) => this.p.quests[q.id] >= 0);
  },
  quested(q) {
    const p = this.p;
    if (q.after !== null && p.quests[q.after] !== -2) return false;
    return p.level >= zones[q.zone].level - 2;
  },
  progress(q) {
    const count = this.p.quests[q.id];
    if (q.kind !== 'goods' || count < 0) return count;
    return Math.min(q.need, q.goods === 'fish' ? this.p.fish : this.p.mats[q.goods]);
  },
  // Everything one person has to say: finished work first, then new work, then reminders.
  business(e) {
    const list = [];
    for (const id of e.hears || []) {
      const q = this.jobs[id];
      if (this.p.quests[id] >= 0 && this.progress(q) >= q.need) list.push({ q, state: 'ready' });
    }
    for (const id of e.gives || []) {
      const q = this.jobs[id];
      if (this.p.quests[id] === -1 && this.quested(q)) list.push({ q, state: 'offer' });
    }
    for (const id of e.gives || []) {
      const q = this.jobs[id];
      if (this.p.quests[id] >= 0 && !list.some((x) => x.q === q)) list.push({ q, state: 'active' });
    }
    return list;
  },
  // Classic convention: ! offers a quest, ? waits for its return.
  questMark(e) {
    if (!e.gives && !e.hears) return '';
    const [first] = this.business(e);
    return first?.state === 'ready' ? '?' : first?.state === 'offer' ? '!' : '';
  },
  wants(e) {
    return this.active.some(
      (q) =>
        this.progress(q) < q.need &&
        (q.targets?.includes(e.species) || (q.kind === 'herb' && e.kind === 'herb' && e.zone === q.zone)),
    );
  },
  objective(q) {
    if (this.progress(q) >= q.need) return q.receiver;
    if (q.kind === 'kill' || q.kind === 'drop') {
      if (q.dungeon && this.zone.id !== q.dungeon)
        return this.residents('portal').find((e) => e.to === q.dungeon);
      const prey = q.targets.flatMap((species) => this.residents(species));
      return this.nearest(() => true, Infinity, this.p, prey) || prey[0]?.home;
    }
    if (q.kind === 'visit') return q.receiver;
    if (q.kind === 'goods') {
      if (q.goods === 'fish') return this.residents('npc', q.zone).find((e) => e.role === 'Fishing trainer');
      if (q.goods.startsWith('ore')) return this.nearest('ore', Infinity, this.p, this.residents('ore', q.zone));
      const from = { meat: ['beast'], hide: ['beast'], cloth: ['humanoid'], essence: ['undead', 'elemental'] }[q.goods];
      const fits = (e) => e.rank === 'normal' && from.includes(species[e.species].type);
      return this.nearest(fits, Infinity, this.p, this.residents('enemy', q.zone));
    }
    return this.nearest(q.kind, Infinity, this.p, this.residents(q.kind, q.zone));
  },
  reward(q, i = 0) {
    const gift = q.gift?.[i];
    return gift ? { ...gift, ...(gift.s === 4 ? { w: this.p.job } : { j: this.p.job }) } : null;
  },
  // Is there no room in the bag for what this quest gives? The page of the quest says so before anybody presses.
  crowded(q) {
    return !!q.gift && this.p.bag.length >= 40;
  },
  quest(q, choice = 0) {
    const p = this.p,
      ready = p.quests[q.id] >= 0 && this.progress(q) >= q.need;
    if (p.corpse || dist(p, ready ? q.receiver : q.giver) > 6) return;
    if (p.quests[q.id] === -1) {
      if (!this.quested(q)) return;
      p.quests[q.id] = q.kind === 'visit' ? 1 : 0;
      this.taken(q);
      this.sound('accept');
      this.say('Quest accepted · ' + q.name);
    } else if (ready) {
      const item = this.reward(q, choice);
      if (this.crowded(q)) return this.error('Make room in your bag for the reward first.');
      if (q.kind === 'goods') {
        if (q.goods === 'fish') p.fish -= q.need;
        else p.mats[q.goods] -= q.need;
      }
      p.quests[q.id] = -2;
      this.settled(q);
      this.sound('reward');
      p.coin += q.coin;
      if (item) this.loot(item);
      if (q.pack) this.gain(q.pack[0], q.pack[1]);
      this.xp(q.xp);
      this.say('Quest complete · ' + q.name);
      this.events.done?.(q);
    }
    this.save();
  },
  abandon(q) {
    if (this.p.quests[q.id] < 0) return;
    this.p.quests[q.id] = -1;
    this.letGo(q);
    this.say('Quest abandoned · ' + q.name);
    this.save();
  },
  advance(kind, key) {
    const p = this.p;
    for (const q of this.jobs) {
      const n = p.quests[q.id];
      if (n < 0 || n >= q.need || q.kind !== kind) continue;
      if (kind === 'herb' || kind === 'beacon' ? q.zone !== key : !q.targets.includes(key)) continue;
      if (kind === 'drop' && Math.random() > 0.65) continue;
      p.quests[q.id]++;
      this.sound('progress');
      const line = (q.trophy || q.name) + ' · ' + p.quests[q.id] + ' / ' + q.need;
      this.say(line + (p.quests[q.id] === q.need ? ' (Complete)' : ''));
    }
  },
  xp(amount, kill = false) {
    const p = this.p;
    if (p.level >= LAST) return 0;
    amount = Math.round(amount);
    if (kill && p.rested > 0) {
      const extra = Math.min(p.rested, amount);
      p.rested -= extra;
      amount += extra;
    }
    p.xp += amount;
    while (p.level < LAST && p.xp >= xpFor(p.level)) {
      p.xp -= xpFor(p.level);
      p.level++;
      this.sound('level');
      p.hp = stats(p).health;
      if (p.job) p.mana = stats(p).mana;
      this.refreshPet(true);
      this.say('Level ' + p.level + '! You feel stronger.');
      for (const a of this.spells)
        if (a.level === p.level) this.log('New ability · ' + a.name, 'reward');
      const risen = rankAt(p.job, p.level);
      if (risen)
        this.log(risen.ability.name + ' ' + roman(risen.rank) + ' · ' + risesBy(risen.ability) + '.', 'reward');
      if (p.level >= 4) this.log('You have a talent point to spend.', 'reward');
      this.effect(p, 'Level ' + p.level, 0xffc64e, null, { kind: 'level' });
      this.events.level?.(p.level);
    }
    if (p.level >= LAST) p.xp = 0;
    return amount;
  },
  learn(treeIndex, row) {
    const p = this.p,
      tree = talents[p.job][treeIndex];
    if (!tree || !canLearn(p, tree, row)) return false;
    const { id } = tree.list[row];
    p.talents[id] = (p.talents[id] || 0) + 1;
    this.sound('accept');
    this.refreshPet();
    this.save();
    return true;
  },
  forget() {
    const cost = 20 + this.p.level * 10;
    if (this.p.coin < cost) return this.error('You need ' + money(cost) + ' to forget your talents.');
    this.p.coin -= cost;
    this.p.talents = {};
    this.trim();
    this.save();
  },
  get freePoints() {
    return talentPoints(this.p.level) - spent(this.p);
  },
  trim() {
    const s = stats(this.p);
    this.p.hp = Math.min(this.p.hp, s.health);
    this.p.mana = Math.min(this.p.mana, s.mana);
  },
  checkFeats() {
    for (const f of feats)
      if (!this.p.feats.includes(f.id) && f.test(this.p, gear)) {
        this.p.feats.push(f.id);
        this.sound('reward');
        this.say('Feat earned · ' + f.name);
        this.events.feat?.(f);
      }
  },
};
