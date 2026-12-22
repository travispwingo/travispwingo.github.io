import { chatter } from './chat.js';
import {
  zones,
  zoneAt,
  createWorld,
  stats,
  classes,
  xpFor,
  gear,
  dist,
  clamp,
  bounds,
  dungeons,
  siteOf,
  solids,
} from './realm.js';
import { roll, money } from './items.js';
import { abilities, spellbook, schools, tuned, tuning, resources, talentPoints, spent, canLearn, talents } from './abilities.js';
import { species, ranks, health, blow } from './bestiary.js';
import { onFloor, sightline, dungeonAt } from './dungeons.js';
import { materials, goods, recipes, trades, feats } from './crafts.js';

const PI = Math.PI;
const GCD = 1;
export const degrees = (from, to) => Math.atan2(to.x - from.x, from.z - to.z);
export function direction(from, to) {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(Math.round((degrees(from, to) * 4) / PI) + 8) % 8];
}
export function visible(e, p, t) {
  if (!e || (e.until || 0) > t) return false;
  if (e.kind === 'wild') return p.job === 1 && !p.pets[e.pet];
  if (e.kind === 'chest') return !p.chests.includes(e.key);
  if (e.kind === 'beacon') return p.quests[e.zone * 3 + 2] === 0;
  return true;
}
// Uniform buckets keep the collision test to a handful of circles.
class Grid {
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
    this.casting = null;
    this.lastHit = this.wounded = -20;
    this.engaged = 0;
    this.party = [];
    this.pet = { kind: 'pet', name: '', x: p.x + 1.5, z: p.z + 1, hp: 1, max: 1, auras: [], down: 0 };
    this.nextPet = 0;
    this.destination = null;
    this.focus = null;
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
  get dungeon() {
    return dungeonAt(this.p.x);
  }
  get active() {
    return this.jobs.filter((q) => this.p.quests[q.id] >= 0);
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
  // `own` marks what the hero's hand does. Those are heard when the hand lands.
  sound(name, own) {
    this.events.sound?.(name, own);
  }
  save() {
    return this.events.save();
  }
  live(e) {
    return visible(e, this.p, this.time);
  }
  // ——— Finding things ———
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
  lootable(e) {
    return !!e?.drops && this.time < e.fell + 75;
  }
  nearby() {
    if (this.p.corpse) return dist(this.p, this.p.corpse) < 5 ? this.p.corpse : null;
    if (this.focus && this.live(this.focus) && dist(this.focus, this.p) < this.reach(this.focus))
      return this.focus;
    let spoils,
      limit = 5;
    for (const e of this.entities)
      if (e.drops && this.lootable(e) && dist(e, this.p) < limit) {
        spoils = e;
        limit = dist(e, this.p);
      }
    if (spoils && !this.fighting) return spoils;
    const handy = ['npc', 'herb', 'ore', 'chest', 'shrine', 'beacon', 'wild', 'portal'];
    return (
      this.nearest((e) => handy.includes(e.kind), 5) ||
      this.nearest('lake', 10) ||
      this.nearest('enemy', this.range)
    );
  }
  reach(e) {
    // Reed stands eight metres from the pond. Stop within casting range from every approach.
    if (e.role === 'Fishing trainer') return 2;
    if (e.kind === 'enemy' && !this.live(e)) return 4;
    if (e.kind === 'enemy') return this.range + this.girth(e);
    return e.kind === 'lake' ? 10 : e.kind === 'player' ? 4 : 5;
  }
  // Large bodies can be struck from their edge rather than their centre.
  girth(e) {
    if (e.kind !== 'enemy') return 0;
    return e.species === 'vyrnath' ? 4 : ((species[e.species].scale || 1) - 1) * 1.6;
  }
  clear() {
    this.focus = null;
    this.destination = null;
    this.auto = false;
    this.fishing = null;
    this.casting = null;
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
  // ——— Quests ———
  quested(q) {
    const p = this.p;
    if (q.after !== null && p.quests[q.after] !== -2) return false;
    return p.level >= zones[q.zone].level - 2;
  }
  progress(q) {
    const count = this.p.quests[q.id];
    if (q.kind !== 'goods' || count < 0) return count;
    return Math.min(q.need, q.goods === 'fish' ? this.p.fish : this.p.mats[q.goods]);
  }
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
  }
  // Classic convention: ! offers a quest, ? waits for its return.
  questMark(e) {
    if (!e.gives && !e.hears) return '';
    const [first] = this.business(e);
    return first?.state === 'ready' ? '?' : first?.state === 'offer' ? '!' : '';
  }
  wants(e) {
    return this.active.some(
      (q) =>
        this.progress(q) < q.need &&
        (q.targets?.includes(e.species) || (q.kind === 'herb' && e.kind === 'herb' && e.zone === q.zone)),
    );
  }
  objective(q) {
    if (this.progress(q) >= q.need) return q.receiver;
    if (q.kind === 'kill' || q.kind === 'drop') {
      if (q.dungeon && this.zone.id !== q.dungeon)
        return this.entities.find((e) => e.kind === 'portal' && e.to === q.dungeon);
      const prey = (e) => q.targets.includes(e.species);
      return this.nearest(prey) || this.entities.find(prey)?.home;
    }
    if (q.kind === 'visit') return q.receiver;
    if (q.kind === 'goods') {
      if (q.goods === 'fish') return this.nearest((e) => e.zone === q.zone && e.role === 'Fishing trainer');
      if (q.goods.startsWith('ore')) return this.nearest((e) => e.zone === q.zone && e.kind === 'ore');
      const from = { meat: ['beast'], hide: ['beast'], cloth: ['humanoid'], essence: ['undead', 'elemental'] }[q.goods];
      return this.nearest(
        (e) => e.zone === q.zone && e.kind === 'enemy' && e.rank === 'normal' && from.includes(species[e.species].type),
      );
    }
    return this.nearest((e) => e.zone === q.zone && e.kind === q.kind);
  }
  reward(q, i = 0) {
    const gift = q.gift?.[i];
    return gift ? { ...gift, ...(gift.s === 4 ? { w: this.p.job } : { j: this.p.job }) } : null;
  }
  quest(q, choice = 0) {
    const p = this.p,
      ready = p.quests[q.id] >= 0 && this.progress(q) >= q.need;
    if (p.corpse || dist(p, ready ? q.receiver : q.giver) > 6) return;
    if (p.quests[q.id] === -1) {
      if (!this.quested(q)) return;
      p.quests[q.id] = q.kind === 'visit' ? 1 : 0;
      this.sound('accept');
      this.say('Quest accepted · ' + q.name);
    } else if (ready) {
      const item = this.reward(q, choice);
      if (item && p.bag.length >= 40) return this.say('Sell an item before claiming your reward.');
      if (q.kind === 'goods') {
        if (q.goods === 'fish') p.fish -= q.need;
        else p.mats[q.goods] -= q.need;
      }
      p.quests[q.id] = -2;
      this.sound('reward');
      p.coin += q.coin;
      if (item) this.loot(item);
      if (q.pack) this.gain(q.pack[0], q.pack[1]);
      this.xp(q.xp);
      this.say('Quest complete · ' + q.name);
      this.events.done?.(q);
    }
    this.save();
  }
  abandon(q) {
    if (this.p.quests[q.id] < 0) return;
    this.p.quests[q.id] = -1;
    this.say('Quest abandoned · ' + q.name);
    this.save();
  }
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
  }
  // ——— Growth ———
  xp(amount, kill = false) {
    const p = this.p;
    if (p.level === 20) return 0;
    amount = Math.round(amount);
    if (kill && p.rested > 0) {
      const extra = Math.min(p.rested, amount);
      p.rested -= extra;
      amount += extra;
    }
    p.xp += amount;
    while (p.level < 20 && p.xp >= xpFor(p.level)) {
      p.xp -= xpFor(p.level);
      p.level++;
      this.sound('level');
      p.hp = stats(p).health;
      if (p.job) p.mana = stats(p).mana;
      this.refreshPet(true);
      this.say('Level ' + p.level + '! You feel stronger.');
      for (const a of this.spells)
        if (a.level === p.level) this.log('New ability · ' + a.name, 'reward');
      if (p.level >= 4) this.log('You have a talent point to spend.', 'reward');
      this.effect(p, 'Level ' + p.level, 0xffc64e, null, { kind: 'level' });
      this.events.level?.(p.level);
    }
    if (p.level === 20) p.xp = 0;
    return amount;
  }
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
  }
  forget() {
    const cost = 20 + this.p.level * 10;
    if (this.p.coin < cost) return this.say('You need ' + money(cost) + ' to forget your talents.');
    this.p.coin -= cost;
    this.p.talents = {};
    this.trim();
    this.save();
  }
  get freePoints() {
    return talentPoints(this.p.level) - spent(this.p);
  }
  trim() {
    const s = stats(this.p);
    this.p.hp = Math.min(this.p.hp, s.health);
    this.p.mana = Math.min(this.p.mana, s.mana);
  }
  checkFeats() {
    for (const f of feats)
      if (!this.p.feats.includes(f.id) && f.test(this.p, gear)) {
        this.p.feats.push(f.id);
        this.sound('reward');
        this.say('Feat earned · ' + f.name);
        this.events.feat?.(f);
      }
  }
  // ——— Belongings ———
  loot(item) {
    const it = gear(item);
    if (this.p.bag.length >= 40) {
      this.p.coin += it.value;
      this.log('Bag full · ' + it.name + ' sold for ' + money(it.value) + '.');
      return;
    }
    this.p.bag.push(item);
    this.sound(it.quality >= 3 ? 'reward' : 'loot');
    this.messages.push({ line: 'Loot · ' + it.name, channel: 'loot', color: it.color });
    this.events.item?.(item);
  }
  gain(key, n = 1) {
    const p = this.p;
    if (key === 'potion') p.potions += n;
    else if (key === 'fish') p.fish += n;
    else if (key in p.goods) p.goods[key] += n;
    else p.mats[key] += n;
    const name = key === 'potion' ? 'Health Potion' : key === 'fish' ? 'Silverfin' : (goods[key] || materials[key]).name;
    this.log('Received · ' + name + (n > 1 ? ' ×' + n : ''), 'loot');
  }
  usable(item) {
    const it = gear(item);
    return it.job === null || it.job === this.p.job;
  }
  equip(i) {
    const p = this.p,
      item = p.bag[i];
    if (item === undefined || p.corpse) return;
    if (!this.usable(item)) return this.say('Your class cannot wield that.');
    const { slot } = gear(item),
      old = p.worn[slot];
    p.worn[slot] = item;
    p.bag.splice(i, 1);
    if (old) p.bag.push(old);
    this.sound('equip');
    this.trim();
    this.save();
  }
  remove(slot) {
    const p = this.p;
    if (!p.worn[slot] || p.bag.length >= 40) return;
    p.bag.push(p.worn[slot]);
    p.worn[slot] = null;
    this.trim();
    this.save();
  }
  sell(i) {
    const [item] = this.p.bag.splice(i, 1);
    if (!item) return;
    this.p.coin += gear(item).value;
    this.sound('coin');
    this.save();
  }
  sellJunk() {
    // Anything of common quality or below that would not improve what is worn.
    const p = this.p;
    let total = 0;
    p.bag = p.bag.filter((item) => {
      const it = gear(item);
      const worn = p.worn[it.slot];
      if (it.quality > 1 || (this.usable(item) && it.score > (worn ? gear(worn).score : 0))) return true;
      total += it.value;
      return false;
    });
    p.coin += total;
    if (total) {
      this.sound('coin');
      this.say('Sold spare gear for ' + money(total) + '.');
    }
    this.save();
    return total;
  }
  sellGoods(key, n = 1) {
    const p = this.p;
    n = Math.min(n, key === 'fish' ? p.fish : p.mats[key]);
    if (n <= 0) return;
    if (key === 'fish') p.fish -= n;
    else p.mats[key] -= n;
    p.coin += n * (key === 'fish' ? 3 : materials[key].value);
    this.sound('coin');
    this.save();
  }
  // Stock for the quartermaster. It changes with the zone rather than with every visit.
  get wares() {
    const z = this.zone,
      w = this.p.job;
    const list = [
      { good: 'potion', cost: 5 },
      { good: 'mana', cost: 6 },
      { good: 'bread', cost: 2 },
    ];
    for (let s = 0; s < 10; s++) {
      const item = { s, l: z.level + 1, q: s % 3 === z.id % 3 ? 2 : 1, a: 0, ...(s === 4 ? { w } : { j: w }) };
      if (item.q === 2) item.a = 1 + ((s + z.id) % 6);
      list.push({ item, cost: gear(item).value * 4 });
    }
    return list;
  }
  buy(ware) {
    const p = this.p;
    if (p.coin < ware.cost) return this.say('You need ' + money(ware.cost - p.coin) + ' more.');
    if (ware.item && p.bag.length >= 40) return this.say('Your bag is full.');
    p.coin -= ware.cost;
    this.sound('coin');
    if (ware.item) this.loot(ware.item);
    else this.gain(ware.good);
    this.save();
    return true;
  }
  owned(key) {
    return key === 'fish' ? this.p.fish : key === 'potion' ? this.p.potions : (this.p.mats[key] ?? this.p.goods[key]);
  }
  craftable(r) {
    return this.p.skill[r.trade] >= r.skill && Object.entries(r.needs).every(([k, n]) => this.owned(k) >= n);
  }
  craft(id) {
    const p = this.p,
      r = recipes.find((x) => x.id === id);
    if (!r || !this.craftable(r)) return false;
    if (!this.nearest((e) => e.role === trades[r.trade].at, 8)) {
      this.say('Find a ' + trades[r.trade].at.toLowerCase() + ' to do that.');
      return false;
    }
    const make = typeof r.makes === 'object';
    if (make && p.bag.length >= 40) {
      this.say('Your bag is full.');
      return false;
    }
    for (const [k, n] of Object.entries(r.needs))
      if (k === 'fish') p.fish -= n;
      else p.mats[k] -= n;
    if (make) {
      // Practised hands turn out better work.
      const q = Math.random() < 0.12 + (p.skill.smithing - r.skill) * 0.006 ? 3 : 2;
      const own = r.makes.s === 4 ? { w: p.job } : { j: p.job };
      this.loot({ ...r.makes, q, a: 1 + Math.floor(Math.random() * 6), ...own });
    } else this.gain(r.makes, r.count);
    if (p.skill[r.trade] < Math.min(100, r.skill + 30)) p.skill[r.trade]++;
    p.tally.crafted++;
    this.sound('craft');
    this.save();
    return true;
  }
  consume(key) {
    const p = this.p,
      s = stats(p);
    if (p.corpse || this.flight || !p.goods[key]) return;
    if (this.cool['good' + key] > this.time) return;
    const eat = key === 'bread' || key === 'feast';
    if (eat && this.fighting) return this.say('You are too busy to eat.');
    p.goods[key]--;
    if (key === 'mana') {
      p.mana = Math.min(s.mana, p.mana + (p.job < 2 ? 40 : s.mana * 0.5));
      this.setCool('goodmana', 20);
      this.sound('heal');
      this.effect(p, 'Refreshed', 0x68b8ff, null, { kind: 'heal', school: 'arcane' });
    } else if (eat) {
      p.riding = false;
      this.casting = null;
      const rate = key === 'feast' ? 0.1 : 0.06;
      this.affix(p, { id: 'food', name: 'Eating', good: true, time: 10, food: true, tick: { every: 1, pct: rate } });
      if (key === 'feast')
        this.affix(p, { id: 'fed', name: 'Well Fed', good: true, time: 910, mods: { power: 1.08 } });
      this.sound('eat');
    } else {
      const mods = { fury: { power: 1.12 }, stone: { taken: 0.88 }, swift: { speed: 1.2 } }[key];
      this.affix(p, { id: 'elixir' + key, name: goods[key].name, good: true, time: key === 'swift' ? 300 : 900, mods });
      this.sound('heal');
      this.effect(p, goods[key].name, 0xffd36b, null, { kind: 'buff', school: 'light' });
    }
    this.save();
  }
  // ——— Gathering ———
  collect(e) {
    const p = this.p;
    if (!this.live(e) || p.corpse || dist(e, p) > 5.4) return;
    if (e.kind === 'herb' || e.kind === 'ore' || e.kind === 'beacon' || e.kind === 'chest') {
      if (this.casting?.gather === e) return;
      p.riding = false;
      this.focus = null;
      this.playerYaw = Math.atan2(e.x - p.x, e.z - p.z);
      const name = { herb: 'Gathering', ore: 'Mining', beacon: 'Lighting the beacon', chest: 'Opening' }[e.kind];
      this.casting = { name, gather: e, start: this.time, end: this.time + 1.3, school: 'nature' };
      this.sound(e.kind === 'ore' ? 'mine' : 'gather');
      return;
    }
    if (e.kind !== 'wild') return;
    this.focus = null;
    if (e.pet >= 2 && p.fish < 1) return this.say('Offer one fresh fish to bond with this spirit.');
    if (e.pet >= 2) p.fish--;
    p.pets[e.pet] = 1;
    p.pet = e.pet;
    this.sound('bond');
    p.command = 0;
    this.refreshPet(true);
    this.say(e.name + ' joins you. Train your companion in Pets.');
    this.save();
  }
  gathered(e) {
    const p = this.p;
    if (!this.live(e)) return;
    if (e.kind === 'chest') {
      p.chests.push(e.key);
      const { level } = zones[e.zone];
      this.loot(roll(level + 2, Math.random() < 0.3 ? 3 : 2, p.job));
      p.coin += 6 + level * 3;
      this.say('You found gear and ' + money(6 + level * 3) + '.');
    } else if (e.kind === 'beacon') {
      e.until = this.time + 24;
      this.advance('beacon', e.zone);
      this.xp(20);
      this.effect(e, 'The beacon burns!', 0xffb13f, null, { kind: 'buff', school: 'fire' });
    } else {
      const trade = e.kind === 'herb' ? 'herbalism' : 'mining';
      e.until = this.time + 60;
      this.gain((e.kind === 'herb' ? 'herb' : 'ore') + e.zone, Math.random() < 0.2 + p.skill[trade] / 200 ? 2 : 1);
      if (p.skill[trade] < Math.min(100, 20 + e.zone * 18) && Math.random() < 0.75) {
        p.skill[trade]++;
        this.log((trade === 'herbalism' ? 'Herbalism' : 'Mining') + ' increased to ' + p.skill[trade] + '.');
      }
      if (e.kind === 'herb') this.advance('herb', e.zone);
      this.xp(6 + zones[e.zone].level * 2);
    }
    this.save();
  }
  // ——— Effects shown by the renderer ———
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
  // ——— Auras ———
  aurasOf(u) {
    return u === this.p ? this.auras : (u.auras ??= []);
  }
  affix(u, aura) {
    const list = this.aurasOf(u),
      i = list.findIndex((a) => a.id === aura.id);
    const next = { start: this.time, until: this.time + aura.time, ...aura };
    if (next.tick) next.tick = { ...next.tick, next: this.time + next.tick.every };
    if (i >= 0) list[i] = next;
    else list.push(next);
    return next;
  }
  held(u, key) {
    return this.aurasOf(u).some((a) => a[key]);
  }
  mod(u, key) {
    let n = 1;
    for (const a of this.aurasOf(u)) if (a.mods?.[key]) n *= a.mods[key];
    return n;
  }
  break(u, key) {
    const list = this.aurasOf(u);
    for (let i = list.length; i--; ) if (list[i][key]) list.splice(i, 1);
  }
  tickAuras(u) {
    const list = this.aurasOf(u);
    if (!list.length) return;
    for (const a of [...list]) {
      while (a.tick && a.tick.next <= this.time && a.tick.next <= a.until + 0.001) {
        a.tick.next += a.tick.every;
        if (a.tick.dmg) {
          if (u.kind === 'enemy') this.hurt(u, a.tick.dmg, { by: a.by, school: a.school, tick: true, name: a.name });
          else this.wound(u, a.tick.dmg, { school: a.school, tick: true, name: a.name });
        }
        if (a.tick.pct) this.heal(u, a.tick.pct, { quiet: a.food, mana: a.food });
      }
      if (a.until <= this.time) {
        const i = list.indexOf(a);
        if (i >= 0) list.splice(i, 1);
      }
    }
  }
  // ——— Combat ———
  maxOf(u) {
    return u === this.p ? stats(this.p).health : u.max;
  }
  get power() {
    return stats(this.p).power * this.mod(this.p, 'power');
  }
  get haste() {
    return (1 + stats(this.p).haste / 100) * this.mod(this.p, 'haste');
  }
  heal(u, share, { quiet = false, mana = false } = {}) {
    const max = this.maxOf(u);
    if (u === this.p && this.p.corpse) return;
    const amount = Math.round(Math.min(max - u.hp, max * share));
    u.hp = Math.min(max, u.hp + max * share);
    if (mana && u === this.p && this.p.job >= 2) {
      const m = stats(this.p).mana;
      this.p.mana = Math.min(m, this.p.mana + m * share);
    }
    if (!quiet && amount > 0) this.effect(u, '+' + amount, 0x80ffba, null, { kind: 'heal', school: 'life' });
  }
  threaten(e, who, amount) {
    e.threat ??= new Map();
    e.threat.set(who, (e.threat.get(who) || 0) + amount);
  }
  engage(e, who = this.p) {
    if (e.engaged || !this.live(e) || e.evading) return;
    e.engaged = true;
    e.ready = species[e.species].moves.map((_, i) => this.time + 2 + i * 3 + Math.random() * 2);
    this.threaten(e, who, 1);
    this.lastHit = this.time;
    if (e.rank === 'boss' || e.rank === 'world') {
      const { cry } = species[e.species];
      if (cry) this.log(e.name + ' yells: ' + cry, 'yell');
      this.events.boss?.(e);
      this.sound('roar');
    }
    const friendly = species[e.species].pack;
    for (const m of this.entities) {
      if (m === e || m.kind !== 'enemy' || m.engaged || m.zone !== e.zone || !this.live(m)) continue;
      if ((e.pack && m.pack === e.pack) || (friendly && m.species === e.species && dist(m, e) < 8))
        this.engage(m, who);
    }
  }
  // Harm an enemy. `by` is the hero, 'pet' or a party member.
  hurt(e, amount, { by = this.p, school = 'steel', crit = false, tick = false, name = '', threat = 1 } = {}) {
    if (!this.live(e) || e.evading) return;
    const mine = by === this.p;
    amount = Math.max(1, Math.round(amount * this.mod(e, 'taken')));
    e.hp = Math.max(0, e.hp - amount);
    this.break(e, 'hex');
    const own = mine && !tick && name !== abilities.charge.name;
    if (!tick) this.sound(mine && crit ? 'crit' : 'impact', own);
    this.engage(e, by);
    e.hurt = this.time;
    if (mine || by === this.pet) this.lastHit = this.time;
    this.threaten(e, by, amount * threat * (mine && this.p.job === 0 ? 1.7 : 1));
    const pet = by === this.pet;
    this.effect(
      e,
      (pet ? '✦ ' : '') + '−' + amount + (crit ? '!' : ''),
      pet ? 0x68efff : schools[school],
      tick ? null : mine || pet ? by : null,
      { kind: 'hit', school, crit, tick, name, by: mine ? 'me' : pet ? 'pet' : 'ally', src: tick ? null : { x: by.x, z: by.z, job: by.job }, id: e.id },
    );
    if (e.hp <= 0) this.slay(e, own);
  }
  slay(e, own) {
    const p = this.p,
      s = species[e.species],
      rank = ranks[e.rank];
    e.until = this.time + (e.summoned ? 1e9 : rank.respawn * (0.85 + Math.random() * 0.3));
    e.fell = this.time;
    e.engaged = false;
    e.casting = null;
    e.threat = null;
    e.auras = [];
    this.sound('slay', own);
    for (const m of this.entities)
      if (m.summoned === e && this.live(m)) {
        m.until = 1e9;
        m.fell = this.time;
        m.engaged = false;
        m.casting = null;
      }
    if (e === this.focus) {
      this.auto = false;
      this.focus = null;
      this.destination = null;
      if (this.casting?.target === e) this.casting = null;
      // Turn to whoever is still trying to kill us.
      const next = this.nearest((m) => m.kind === 'enemy' && m.engaged && m.threat?.has(p), this.range + 2);
      if (next) {
        this.focus = next;
        this.auto = true;
      }
    }
    if (e.summoned) return;
    p.tally.kills++;
    if (e.rank === 'rare') p.tally.rares++;
    if (e.species in p.tally) p.tally[e.species]++;
    this.advance('kill', e.species);
    this.advance('drop', e.species);
    const gap = p.level - e.level;
    const base = gap > 6 ? 2 : (26 + e.level * 8) * rank.xp * Math.max(0.2, 1 - Math.max(0, gap - 2) * 0.2);
    const earned = this.xp(base * (1 - this.party.length * 0.06), true);
    this.log(e.name + ' defeated' + (earned ? ' · +' + earned + ' XP' : ''));
    if (earned) this.effect(p, '+' + earned + ' XP', 0xd9a2ff, null, { kind: 'xp' });
    // Talents: Headsman hands back rage on a Finishing Blow kill.
    if (p.job === 0 && p.talents.a4 && this.lastUsed === 'execute') p.mana = Math.min(100, p.mana + 10 * p.talents.a4);
    e.drops = this.spoils(e, s);
    this.save();
  }
  spoils(e, s) {
    const p = this.p,
      list = [];
    const chance = Math.random,
      big = ['boss', 'world'].includes(e.rank);
    const beast = s.type === 'beast' || s.type === 'giant' || s.type === 'dragon';
    let coin = Math.round((1 + e.level * 0.9) * (s.type === 'humanoid' ? 2.2 : 0.8) * (0.7 + chance() * 0.6));
    if (e.rank !== 'normal') coin *= big ? 14 : 3;
    if (beast && chance() < 0.5) list.push({ good: 'meat', n: 1 });
    if (beast && chance() < 0.5) list.push({ good: 'hide', n: 1 });
    if (s.type === 'humanoid' && chance() < 0.65) list.push({ good: 'cloth', n: 1 + Math.floor(chance() * 2) });
    if ((s.type === 'undead' || s.type === 'elemental') && chance() < 0.5) list.push({ good: 'essence', n: 1 });
    if (chance() < 0.12) list.push({ good: 'potion', n: 1 });
    if (chance() < 0.06) list.push({ good: 'mana', n: 1 });
    const drop = (q, l = e.level) => list.push({ item: roll(l, q, p.job) });
    if (e.rank === 'normal') {
      const n = chance();
      if (n < 0.012) drop(3);
      else if (n < 0.1) drop(2);
      else if (n < 0.22) drop(1);
      else if (n < 0.36) drop(0);
    } else if (e.rank === 'guard') {
      const n = chance();
      if (n < 0.05) drop(3);
      else if (n < 0.4) drop(2);
    } else {
      drop(chance() < 0.4 ? 3 : 2, e.level + 1);
      if (big) drop(3, e.level + 1);
    }
    if (s.loot && (big || e.rank === 'rare' || chance() < 0.7)) {
      const named = (id) =>
        id.endsWith('weapon') ? id.slice(0, -6) + ['blade', 'bow', 'staff', 'mace'][p.job] : id;
      const pool = [...s.loot];
      for (let i = 0; i < (e.rank === 'world' ? 2 : 1); i++)
        list.unshift({ item: { u: named(pool.splice(Math.floor(chance() * pool.length), 1)[0]) } });
    }
    return { coin, list };
  }
  // Take one thing, or everything, from a fallen enemy.
  take(e, index) {
    const p = this.p;
    if (!this.lootable(e) || dist(e, p) > 6) return;
    const { drops } = e;
    if (drops.coin) {
      p.coin += drops.coin;
      this.log('You loot ' + money(drops.coin) + '.', 'loot');
      drops.coin = 0;
      this.sound('coin');
    }
    const picked = index === undefined ? drops.list.splice(0) : drops.list.splice(index, 1);
    for (const d of picked) {
      if (d.item && p.bag.length >= 40) {
        drops.list.push(...picked.slice(picked.indexOf(d)));
        this.say('Your bag is full.');
        break;
      }
      if (d.item) this.loot(d.item);
      else this.gain(d.good, d.n);
    }
    if (!drops.list.length) e.drops = null;
    this.save();
  }
  select(back = false) {
    const targets = this.entities
      .filter((e) => e.kind === 'enemy' && dist(e, this.p) < 40 && this.live(e) && sightline(this.p, e))
      .sort((a, b) => Number(!!b.engaged) - Number(!!a.engaged) || dist(a, this.p) - dist(b, this.p));
    const idx = targets.indexOf(this.focus);
    this.destination = null;
    this.fishing = null;
    const next = targets[(idx + (back ? targets.length - 1 : 1)) % targets.length];
    if (!next) {
      this.focus = null;
      return this.say('No enemies nearby.');
    }
    if (next !== this.focus) this.auto = false;
    this.focus = next;
  }
  attack(e = this.focus) {
    // Begin automatic attacks, approaching first if necessary.
    const p = this.p;
    if (this.flight || p.corpse) return;
    if (e?.kind !== 'enemy' || !this.live(e)) e = this.nearest((x) => x.kind === 'enemy' && sightline(p, x), 38);
    if (!e) return this.say('No target within 38 m.');
    this.fishing = null;
    if (dist(p, e) > this.range + this.girth(e) || !sightline(p, e)) {
      this.route(e, true);
      this.destination.use = 'attack';
      return;
    }
    this.focus = e;
    this.auto = true;
    p.riding = false;
  }
  setCool(id, seconds) {
    this.cool[id] = this.time + seconds;
    this.span[id] = seconds;
  }
  // What an action button needs to draw: seconds left, sweep fraction, and whether it could be used now.
  readiness(id) {
    const a = abilities[id];
    const until = Math.max(this.cool[id] || 0, a && this.gcd > this.time ? this.gcd : 0);
    const left = Math.max(0, until - this.time);
    const span = until === this.cool[id] ? this.span[id] : GCD;
    const p = this.p;
    if (!a) return { left, share: left ? left / span : 0, known: true, afford: true, inRange: true };
    const t = tuned(p, id);
    const target = this.focus?.kind === 'enemy' && this.live(this.focus) ? this.focus : null;
    return {
      left,
      share: left ? left / span : 0,
      known: p.level >= a.level,
      afford: p.mana >= t.cost && !(t.below && target && target.hp / target.max > t.below),
      inRange: !t.range || t.friend || !target || dist(p, target) <= t.range + this.girth(target),
    };
  }
  use(id) {
    const p = this.p,
      t = this.time;
    if (this.flight || p.corpse) return;
    if (id === 'attack') return this.attack();
    if (id === 'potion' || id === 'mount' || id === 'fish' || id === 'hearth') return this.utility(id);
    if (id in goods) return this.consume(id);
    const known = abilities[id];
    if (!known || known.job !== p.job) return;
    if (p.level < known.level) return this.say(known.name + ' unlocks at level ' + known.level + '.');
    const a = tuned(p, id);
    const hostile = a.range > 0 && !a.friend;
    if (hostile) {
      // An offensive skill always starts automatic attacks, even while it recovers.
      let e = this.focus;
      if (e?.kind !== 'enemy' || !this.live(e)) e = this.nearest((x) => x.kind === 'enemy' && sightline(p, x), 38);
      if (!e) return this.say('No target within 38 m.');
      if (dist(p, e) > a.range + this.girth(e) || !sightline(p, e)) {
        this.route(e, true);
        this.destination.use = id;
        return;
      }
      if (a.near && dist(p, e) < a.near) {
        this.attack(e);
        return this.say('Too close to charge.');
      }
      this.destination = null;
      this.focus = e;
      this.auto = true;
      this.fishing = null;
      p.riding = false;
      this.playerYaw = Math.atan2(e.x - p.x, e.z - p.z);
    }
    if (this.casting && !this.casting.gather) return;
    if (this.cool[id] > t || this.gcd > t) return;
    if (this.held(p, 'stun')) return this.say('You are stunned.');
    if (a.below && this.focus.hp / this.focus.max > a.below)
      return this.say('Your target is not weak enough yet.');
    if (p.mana < a.cost) return this.say('Not enough ' + this.resource.name.toLowerCase() + '.');
    this.break(p, 'food');
    this.casting = null;
    const target = a.friend ? this.ally(a) : hostile ? this.focus : p;
    this.gcd = t + GCD / Math.min(1.5, this.haste);
    if (a.cast) {
      if (this.moving && !a.instant) this.destination = null;
      const time = a.channel ? a.cast : a.cast / this.haste;
      this.casting = { name: a.name, id, target, start: t, end: t + time, school: a.school, channel: a.channel || 0, waves: 0 };
      this.sound('cast');
      if (a.channel) this.pay(a);
      return;
    }
    this.pay(a);
    this.resolve(a, target);
  }
  pay(a) {
    this.p.mana = Math.max(0, this.p.mana - a.cost);
    if (a.cool) this.setCool(a.id, a.cool);
  }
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
  }
  resolve(a, target) {
    const p = this.p;
    this.lastUsed = a.id;
    this.swing = this.time;
    this.shown = { id: a.id, school: a.school, at: this.time };
    if (p.job >= 2 || a.heal || a.hot || a.shield || a.buff) this.sound(a.heal || a.hot ? 'heal' : 'cast');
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
      this.jump = a.free ? 0 : 0.68;
    }
    if (a.buff) {
      const { time, ...mods } = a.buff;
      const aura = { id: a.id, name: a.name, good: true, time, mods, school: a.school };
      for (const u of a.party ? [p, ...this.party] : [p]) this.affix(u, aura);
    }
    if (a.shield)
      this.affix(target, { id: 'shield', name: a.name, good: true, time: a.time, school: a.school, absorb: this.maxOf(target) * a.shield });
    if (a.heal) this.heal(a.friend ? target : p, a.heal);
    if (a.pet && this.petAlive) this.heal(this.pet, a.pet);
    if (a.hot)
      this.affix(a.friend ? target : p, {
        id: a.id, name: a.name, good: true, time: a.hot.time, school: a.school,
        tick: { every: a.hot.every, pct: (a.hot.pct * a.hot.every) / a.hot.time },
      });
    if (a.charge) {
      this.dash = { to: target, a };
      return;
    }
    this.strike(a, target);
  }
  // Apply the harmful half of an ability to its target and anything caught in the blast.
  strike(a, target) {
    const p = this.p;
    if (!a.dmg && !a.dot && !a.root && !a.hex) return;
    const centre = a.range === 0 ? p : target;
    const foes = a.aoe
      ? this.entities
          .filter((e) => e.kind === 'enemy' && this.live(e) && dist(e, centre) < a.aoe + this.girth(e) && sightline(centre, e))
          .sort((x, y) => dist(x, centre) - dist(y, centre))
          .slice(0, a.max)
      : [target];
    const { crit } = stats(p);
    for (const e of foes) {
      if (!this.live(e)) continue;
      const boss = e.rank === 'boss' || e.rank === 'world';
      if (a.interrupt && e.casting) {
        e.casting = null;
        e.ready = e.ready?.map((n) => Math.max(n, this.time + 4));
        this.effect(e, 'Interrupted', 0xffffff, null, { kind: 'text' });
      }
      const root = a.root && !boss,
        stun = a.stun && !boss;
      if (stun) this.affix(e, { id: 'stun', name: a.name, time: a.stun, stun: true, school: a.school });
      if (stun || (a.hex && !boss)) e.casting = null;
      if (a.slow) this.affix(e, { id: 'slow', name: a.name, time: a.slow.time, slow: true, mods: { speed: boss ? 0.85 : a.slow.m }, school: a.school });
      if (a.dot)
        this.affix(e, {
          id: a.id, name: a.name, time: a.dot.time, school: a.school, by: p,
          tick: { every: a.dot.every, dmg: (this.power * a.dot.coef * a.dot.every) / a.dot.time },
        });
      if (a.dmg) {
        const lucky = Math.random() * 100 < crit;
        this.hurt(e, this.power * a.dmg * (0.92 + Math.random() * 0.16) * (lucky ? 1.8 : 1), {
          school: a.school,
          crit: lucky,
          name: a.name,
        });
      } else this.engage(e);
      if (!this.live(e)) continue;
      if (root) this.affix(e, { id: 'root', name: a.name, time: a.root, root: true, school: a.school });
      if (a.hex) {
        if (boss) this.effect(e, 'Immune', 0xffffff, null, { kind: 'text' });
        else {
          this.affix(e, { id: 'hex', name: a.name, time: a.hex, hex: true, school: a.school });
          this.effect(e, 'Hexed', schools.arcane, p, { kind: 'burst', school: 'arcane', radius: 1.5 });
          if (this.focus === e) this.auto = false;
        }
      }
    }
  }
  utility(id) {
    const p = this.p,
      s = stats(p);
    if (this.cool[id] > this.time) return;
    if (id === 'mount') {
      if (!p.riding && this.fighting) return this.say('Leave combat to mount.');
      if (!p.riding && this.dungeon) return this.say('You cannot ride in here.');
      const keep = this.destination;
      this.clear();
      this.destination = keep;
      p.riding = !p.riding;
      this.sound('ride');
      return this.save();
    }
    if (id === 'fish') return this.fish();
    if (id === 'hearth') {
      if (this.fighting) return this.say('Leave combat to return home.');
      this.clear();
      p.riding = false;
      this.casting = { name: 'Hearthstone', hearth: true, start: this.time, end: this.time + 2.4, school: 'arcane' };
      this.sound('cast');
      return;
    }
    if (!p.potions) return this.say('Buy more potions from a quartermaster.');
    p.potions--;
    this.sound('heal');
    this.heal(p, 0.55);
    this.setCool('potion', 20);
    this.save();
  }
  home() {
    const p = this.p,
      village = zones[p.hearth];
    this.clear();
    p.x = village.x;
    p.z = village.z + 2;
    this.yaw = 0;
    this.playerYaw = PI;
    this.gather();
    this.setCool('hearth', 60);
    this.effect(p, '', schools.arcane, null, { kind: 'leap', school: 'arcane' });
    this.save();
  }
  // Bring pet and party to the hero after any sudden journey.
  gather() {
    const p = this.p;
    this.trail = [];
    [this.pet, ...this.party].forEach((u, i) => {
      u.x = p.x + (i % 2 ? 1.6 : -1.6);
      u.z = p.z + 1 + Math.floor(i / 2);
      if (u.home) u.home = { x: u.x, z: u.z };
    });
    for (const e of this.entities) if (e.engaged) this.disengage(e);
  }
  // Harm the hero, the pet or a companion.
  wound(u, amount, { school = 'steel', tick = false, name = '', from = null } = {}) {
    const me = u === this.p;
    if (me && (this.p.corpse || this.time < this.protection)) return;
    if (u.down) return;
    const s = me ? stats(this.p) : null;
    const plated = ['steel', 'blood', 'arrow'].includes(school);
    if (me && !tick && plated && Math.random() < 0.05)
      return this.effect(u, 'Dodge', 0xffffff, null, { kind: 'text' });
    if (me) amount *= 1 - (s.armor / (s.armor + 34 + this.p.level * 9)) * (plated ? 1 : 0.5);
    else if (u.role === 'tank') amount *= 0.5;
    else if (u === this.pet) amount *= 0.6;
    amount *= this.mod(u, 'taken');
    const list = this.aurasOf(u);
    for (const a of list)
      if (a.absorb && amount > 0) {
        const eaten = Math.min(a.absorb, amount);
        a.absorb -= eaten;
        amount -= eaten;
        if (a.absorb <= 0) a.until = this.time;
      }
    amount = Math.round(amount);
    if (amount <= 0) return this.effect(u, 'Absorbed', 0xbfe4ff, null, { kind: 'text' });
    u.hp -= amount;
    this.break(u, 'food');
    if (!me) u.hurt = this.time;
    if (me) {
      this.p.riding = false;
      this.lastHit = this.wounded = this.time;
      this.sound('hurt');
      if (this.p.job === 0) this.p.mana = Math.min(100, this.p.mana + 5);
    }
    this.effect(u, '−' + amount, 0xff5848, null, {
      kind: 'wound', school, tick, name, by: 'enemy', me, src: from && !tick ? { x: from.x, z: from.z, id: from.id } : null,
    });
    if (u.hp > 0) return;
    if (me) return this.die();
    u.hp = 0;
    u.down = this.time + (u === this.pet ? 25 : 1e9);
    this.log((u.name || 'Your pet') + ' has fallen!', 'yell');
    for (const e of this.entities) e.threat?.delete(u);
  }
  disengage(e) {
    e.engaged = false;
    e.casting = null;
    e.threat = null;
    e.auras = [];
    e.hp = e.max;
    if (e.summoned) {
      e.until = 1e9;
      e.gone = true;
    }
    for (const m of this.entities)
      if (m.summoned === e) {
        m.until = 1e9;
        m.gone = true;
        m.engaged = false;
      }
  }
  // ——— Pets and companions ———
  get petAlive() {
    return this.p.pet >= 0 && !this.pet.down && !this.p.corpse;
  }
  refreshPet(full = false) {
    const p = this.p;
    if (p.pet < 0) return;
    const { pet } = this;
    pet.max = Math.round((70 + p.level * 24) * (1 + p.pets[p.pet] * 0.05) * tuning(p, 'pet', 'health'));
    pet.hp = full ? pet.max : Math.min(pet.max, pet.hp);
    if (full) pet.down = 0;
  }
  // Travelers who agree to come along. They keep their class: warriors guard, clerics mend, the rest deal damage.
  invite(e) {
    if (e.kind !== 'player' || this.party.includes(e)) return false;
    if (this.party.length >= 4) {
      this.say('Your party is full.');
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
  }
  dismiss(e) {
    const i = this.party.indexOf(e);
    if (i < 0) return;
    this.party.splice(i, 1);
    this.release(e);
    this.log(e.name + ' leaves your party.', 'party');
  }
  release(e) {
    e.companion = false;
    e.role = undefined;
    e.down = 0;
    e.goal = null;
    e.stage = 0;
    for (const m of this.entities) m.threat?.delete(e);
    if (e.zone < 6) {
      const z = zones[e.zone];
      e.x = z.x + (Math.random() - 0.5) * 14;
      e.z = z.z + 6 + Math.random() * 3;
    }
  }
  // Fill the empty places with whoever this party is missing.
  assemble() {
    const pool = this.entities.filter((e) => e.kind === 'player' && !e.companion);
    const near = (e) => dist(e, this.p);
    pool.sort((a, b) => near(a) - near(b));
    const roles = [this.p.job, ...this.party.map((m) => m.job)];
    for (const job of [0, 3, 2, 1, 2, 1]) {
      if (this.party.length >= 4) break;
      if ((job === 0 || job === 3) && roles.includes(job)) continue;
      const e = pool.find((x) => x.job === job && !x.companion);
      if (!e) continue;
      e.x = this.p.x + (Math.random() - 0.5) * 5;
      e.z = this.p.z + 2 + Math.random() * 2;
      this.invite(e);
      roles.push(job);
    }
    return this.party.length;
  }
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
    const far = dist(e, p);
    if (far > 45 || (this.flight && far > 6)) {
      e.x = p.x + 1.5;
      e.z = p.z + 1.5;
    }
    if (p.corpse) return;
    // Everyone steps out of a telegraphed blast except, sometimes, the one it was meant for.
    const danger = this.hazards.find((h) => h.shape === 'circle' && dist(h, e) < h.radius + 0.5 && h.until - t < 1.3);
    if (danger && e.role !== 'tank') {
      const a = Math.atan2(e.x - danger.x, e.z - danger.z) || i;
      this.walk(e, { x: danger.x + Math.sin(a) * (danger.radius + 2), z: danger.z + Math.cos(a) * (danger.radius + 2) }, dt * 6.6);
      return;
    }
    const haste = this.mod(e, 'haste');
    const base = (16 + e.level * 6.5) * this.mod(e, 'power');
    if (e.role === 'healer' && e.cool <= t) {
      const hurt = [p, ...this.party.filter((m) => !m.down), ...(this.petAlive ? [this.pet] : [])]
        .map((u) => ({ u, share: u.hp / this.maxOf(u) }))
        .filter((x) => x.share < 0.8 && dist(x.u, e) < 32)
        .sort((a, b) => a.share - b.share)[0];
      if (hurt) {
        e.cool = t + 2.3 / haste;
        e.cast = t;
        this.heal(hurt.u, 0.26);
        for (const m of this.entities) if (m.engaged && m.threat) this.threaten(m, e, base * 0.3);
        return;
      }
    }
    let foe = null,
      best = 34;
    const mine = this.focus?.kind === 'enemy' && this.focus.engaged && this.live(this.focus) ? this.focus : null;
    for (const m of this.entities) {
      if (m.kind !== 'enemy' || !m.engaged || !this.live(m) || this.held(m, 'hex')) continue;
      let d = dist(m, e);
      // The tank peels loose enemies. Others finish what the hero started, unless their healer is in trouble.
      if (e.role === 'tank' ? m.target !== e : m === mine) d -= 20;
      if (e.role === 'damage' && m.rank !== 'boss' && (m.target?.role === 'healer' || (p.job === 3 && m.target === p))) d -= 30;
      if (d < best) {
        best = d;
        foe = m;
      }
    }
    if (foe) {
      const reach = (e.job === 0 ? 2.4 : 17) + this.girth(foe);
      if (dist(e, foe) > reach || !sightline(e, foe)) this.walk(e, foe, dt * 6.6);
      else {
        // A tank who has lost an enemy calls it back.
        if (e.role === 'tank' && foe.target !== e && !((e.taunt || 0) > t)) {
          e.taunt = t + 5;
          this.threaten(foe, e, Math.max(0, ...foe.threat.values()) * 1.25 - (foe.threat.get(e) || 0));
          this.effect(foe, 'Taunted', 0xffc06a, null, { kind: 'text' });
        }
        e.yaw = Math.atan2(foe.x - e.x, foe.z - e.z);
        if (e.cool <= t) {
          e.cool = t + 1.8 / haste;
          e.cast = t;
          const lucky = Math.random() < 0.12;
          const coef = { tank: 0.7, damage: 1.15, healer: 0.55 }[e.role];
          this.hurt(foe, base * coef * (0.9 + Math.random() * 0.2) * (lucky ? 1.8 : 1), {
            by: e, crit: lucky, school: ['steel', 'arrow', 'fire', 'light'][e.job], threat: e.role === 'tank' ? 8 : 0.8,
          });
        }
      }
      return;
    }
    // Follow in the hero's own footsteps, so nobody is left behind a corner.
    const spot = this.trail[Math.max(0, this.trail.length - 2 - i)] || p;
    const target = this.dungeon ? spot : { x: p.x - Math.sin(this.playerYaw + (i - 1.5) * 0.7) * (2.6 + (i % 2)), z: p.z - Math.cos(this.playerYaw + (i - 1.5) * 0.7) * (2.6 + (i % 2)) };
    if (dist(e, target) > 1) this.walk(e, target, dt * Math.min(18, Math.max(p.riding ? 13 : 6.2, far * 0.9)));
    else if (!this.moving) e.yaw = this.playerYaw;
  }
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
    const f = this.focus;
    const marked =
      f?.kind === 'enemy' && this.live(f) && !this.held(f, 'hex') && (this.auto || p.command === 1) && dist(p, f) < 32 ? f : null;
    const target =
      p.command === 2 ? null : marked || this.nearest((e) => e.kind === 'enemy' && e.engaged && !this.held(e, 'hex'), 13);
    const goal = target || { x: p.x + 1.58 * Math.cos(this.yaw), z: p.z + 1.58 * Math.sin(this.yaw) };
    if (dist(pet, p) > 40) {
      pet.x = p.x;
      pet.z = p.z;
    }
    if (dist(pet, goal) > (target ? 1.7 + this.girth(target) : 0.55)) this.walk(pet, goal, dt * 15);
    else if (target && t >= this.nextPet) {
      this.nextPet = t + 1.6 / this.haste;
      pet.yaw = Math.atan2(target.x - pet.x, target.z - pet.z);
      pet.strike = t;
      const rank = p.pets[p.pet];
      const dmg = this.power * 0.34 * (1 + rank * 0.05 + (p.pet >= 2 ? 0.15 : 0) + (p.command === 1 ? 0.08 : 0)) * tuning(p, 'pet', 'dmg');
      this.hurt(target, dmg * (0.9 + Math.random() * 0.2), { by: pet, school: 'blood', threat: 4 });
    }
  }
  // ——— Dungeons ———
  enter(id) {
    const p = this.p,
      d = dungeons.find((x) => x.id === id);
    if (!d || p.corpse || this.flight) return;
    if (this.fighting) return this.say('Leave combat first.');
    this.clear();
    // A cleared or long abandoned dungeon fills up again.
    const residents = this.entities.filter((e) => e.kind === 'enemy' && e.zone === id);
    const king = residents.filter((e) => e.rank === 'boss').at(-1);
    if (!this.live(king) || this.time - (this.lastDelve || -1e9) > 600)
      for (const e of residents) {
        this.disengage(e);
        e.until = e.summoned ? 1e9 : 0;
        e.drops = null;
        e.x = e.home.x;
        e.z = e.home.z;
      }
    this.lastDelve = this.time;
    p.riding = false;
    p.x = d.x;
    p.z = d.z + 1;
    this.yaw = 0;
    this.playerYaw = PI;
    this.gather();
    this.sound('portal');
    this.log(d.lore, 'yell');
    this.save();
  }
  leave() {
    const p = this.p,
      d = this.dungeon;
    if (!d) return;
    if (this.fighting && !p.corpse) return this.say('Leave combat first.');
    const s = siteOf(d.zone, 'portal');
    this.lastDelve = this.time;
    this.clear();
    p.x = s.x;
    p.z = s.z + 6;
    this.yaw = PI;
    this.playerYaw = 0;
    this.gather();
    this.sound('portal');
    this.save();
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
      this.sound('cast');
      this.say('Cast! Wait for the splash…');
    } else {
      const dt = this.time - this.fishing.bite;
      this.fishing = null;
      if (dt < 0 || dt > 3) return this.say('The fish got away. Cast again.');
      p.fishing = Math.min(100, p.fishing + 1);
      const n = p.fishing >= 10 ? 2 : 1;
      p.fish += n;
      p.tally.fish += n;
      this.xp(14 + this.zone.level * 4);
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
    if (p.coin < 5) return this.say('You need 5c.');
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
    this.sound('flight');
    this.playerYaw = PI - this.yaw;
    this.say('Skywing bound for ' + end.town);
    this.save();
  }
  die() {
    this.sound('death');
    const p = this.p,
      home = this.zone;
    this.clear();
    this.auras = [];
    this.dash = null;
    p.riding = false;
    p.tally.deaths++;
    p.corpse = { x: p.x, z: p.z };
    const inside = home.id > 5;
    p.x = home.x + (inside ? 0 : 1);
    p.z = home.z + (inside ? 1 : 13);
    this.yaw = degrees(p, p.corpse);
    p.hp = 1;
    for (const e of this.entities) if (e.engaged) this.disengage(e);
    this.engaged = 0;
    this.say('You are a spirit. Find your body to revive.');
    this.save();
  }
  revive() {
    const p = this.p;
    if (!p.corpse || dist(p, p.corpse) > 5) return;
    p.corpse = null;
    this.sound('revive');
    p.hp = stats(p).health;
    this.refreshPet(true);
    this.protection = this.time + 10;
    this.clear();
    this.effect(p, 'Revived', 0xfff0a0, null, { kind: 'level', school: 'light' });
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
    if (e && this.lootable(e)) {
      if (dist(p, e) > 5) return this.route(e, true);
      this.clear();
      return this.events.loot ? this.events.loot(e) : this.take(e);
    }
    if (!e || !this.live(e)) return this.say('Move closer to interact.');
    if (dist(p, e) > this.reach(e)) return this.route(e, true);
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
  // ——— Movement ———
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
    u.x = clamp(x, bounds.left, bounds.right);
    u.z = clamp(z, bounds.top, bounds.bottom);
  }
  walk(u, to, step) {
    const d = dist(u, to);
    if (d < 0.01) return;
    u.yaw = Math.atan2(to.x - u.x, to.z - u.z);
    const s = Math.min(d, step);
    this.step(u, u.x + Math.sin(u.yaw) * s, u.z + Math.cos(u.yaw) * s);
    u.moving = true;
  }
  updateBot(e, dt) {
    if (e.delay > 0) {
      e.delay -= dt;
      return;
    }
    if (!e.goal) {
      const choices = this.entities.filter(
        (a) =>
          a.zone === e.zone &&
          a.kind === ['npc', 'enemy', 'herb'][e.stage] &&
          (e.stage !== 1 || (a.rank === 'normal' && !a.pack && dist(a.home, zones[e.zone]) < 60)),
      );
      e.goal = choices[Math.floor(Math.random() * choices.length)];
    }
    // Speak from the side so waiting visitors don't stand in front of the quest giver.
    const approach = e.stage === 0 ? { x: e.goal.x + (e.id % 2 ? 2 : -2), z: e.goal.z - 0.72 } : e.goal;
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
  }
  // ——— Enemies ———
  // Ground warnings for the renderer and for companions: circles, and cones that open along `yaw`.
  get hazards() {
    const list = [];
    for (const e of this.fighters || []) {
      const c = e.casting;
      if (!c || !c.radius) continue;
      list.push({ shape: c.move.kind === 'breath' ? 'cone' : 'circle', x: c.x, z: c.z, radius: c.radius, arc: c.move.arc, yaw: c.yaw, start: c.start, until: c.end, school: c.move.school, owner: e });
    }
    return list;
  }
  updateEnemy(e, dt) {
    const p = this.p,
      t = this.time,
      s = species[e.species];
    this.tickAuras(e);
    if (!this.live(e)) return;
    const d = dist(p, e);
    if (e.evading) {
      this.walk(e, e.home, dt * s.speed * 2.2);
      if (dist(e, e.home) < 0.6) e.evading = false;
      return;
    }
    const units = [];
    const shielded = p.corpse || t < this.protection || this.flight;
    if (!shielded) units.push(p);
    if (this.petAlive) units.push(this.pet);
    for (const m of this.party) if (!m.down && !p.corpse) units.push(m);
    if (!e.engaged) {
      // Villages deter unprovoked attacks.
      const haven = !this.dungeon && dist(p, this.zone) < 21;
      const wary = 7 + clamp(e.level - p.level, -4, 4) + (e.rank === 'normal' ? 0 : 2) + this.girth(e);
      if (!haven && !shielded && (!p.riding || d < wary * 0.6)) {
        const near = units.find((u) => u !== this.pet && dist(u, e) < wary && sightline(e, u));
        if (near) this.engage(e, near);
      }
      if (e.engaged) return;
      const a = t * 0.28 + e.phase;
      const still = e.rank === 'boss' || e.rank === 'world';
      const goal = still ? e.home : { x: e.home.x + Math.sin(a) * 2.2, z: e.home.z + Math.cos(a) * 2.2 };
      if (dist(e, goal) > 0.23) this.walk(e, goal, dt * 1.45);
      if (t - (e.hurt || 0) > 8) e.hp = e.max;
      return;
    }
    // A chase ends when nobody is left to fight or the ground runs out.
    const leash = this.dungeon ? 70 : e.rank === 'world' ? 34 : 42;
    if (!units.length || dist(e, e.home) > leash || d > 60) {
      this.disengage(e);
      e.evading = true;
      return;
    }
    let target = null,
      top = -1;
    for (const [u, n] of e.threat || [])
      if (units.includes(u) && n > top) {
        top = n;
        target = u;
      }
    target ||= units.reduce((a, b) => (dist(a, e) < dist(b, e) ? a : b));
    e.target = target;
    if (this.held(e, 'stun') || this.held(e, 'hex')) return;
    if (e.casting) {
      if (t >= e.casting.end) this.finish(e);
      return;
    }
    const range = dist(e, target),
      girth = this.girth(e);
    const reach = (s.reach || 2.1) + girth;
    const seen = sightline(e, target);
    // Choose a special move when one is ready and makes sense from here.
    for (let i = 0; i < s.moves.length; i++) {
      const m = s.moves[i];
      if (e.ready[i] > t || !seen) continue;
      if (m.kind === 'pounce' ? range < 5 || range > m.range : range > (m.range || (m.radius ? m.radius * 0.8 : 3) + girth)) continue;
      if (m.kind === 'heal' && e.hp > e.max * 0.55) continue;
      if (m.kind === 'rage' && e.hp > e.max * 0.75) continue;
      if (m.kind === 'summon' && this.entities.filter((x) => x.summoned === e && this.live(x)).length) continue;
      e.ready[i] = t + m.cool * (0.9 + Math.random() * 0.25);
      e.yaw = Math.atan2(target.x - e.x, target.z - e.z);
      // Ranged casters mark the ground under their target; brawlers mark their own feet.
      const spot = m.kind === 'slam' && s.reach > 10 ? target : e;
      e.casting = { move: m, name: m.name, school: m.school, start: t, end: t + m.cast, target, x: spot.x, z: spot.z, yaw: e.yaw, radius: m.radius ? m.radius + (m.kind === 'breath' ? girth : 0) : 0 };
      if (!m.cast) this.finish(e);
      return;
    }
    const pace = s.speed * this.mod(e, 'speed') * (this.held(e, 'rage') ? 1.15 : 1);
    if (range > reach || !seen) {
      if (!this.held(e, 'root')) this.walk(e, target, dt * pace);
      return;
    }
    e.yaw = Math.atan2(target.x - e.x, target.z - e.z);
    if (e.cool > t) return;
    e.cool = t + (e.rank === 'normal' ? 2 : 2.2) / (this.held(e, 'rage') ? 1.4 : 1);
    e.struck = t;
    this.wound(target, this.force(e) * (0.88 + Math.random() * 0.24), { from: e, school: s.reach > 10 ? s.moves[0].school : 'steel' });
    if (target === p && !this.focus && !p.corpse) this.focus = e;
  }
  force(e) {
    const gap = e.level - this.p.level;
    return blow(e.level, e.rank) * species[e.species].dmg * (this.held(e, 'rage') ? 1.35 : 1) * (1 + clamp(gap, -4, 6) * 0.06);
  }
  finish(e) {
    const { move: m, target, x, z, yaw, radius } = e.casting,
      t = this.time;
    e.casting = null;
    e.struck = t;
    const power = this.force(e) * (m.dmg || 0);
    const gone = target !== this.p && target !== this.pet && !this.party.includes(target);
    if (m.kind === 'slam' || m.kind === 'breath') {
      this.effect({ x, z }, '', schools[m.school], null, { kind: 'slam', school: m.school, radius, arc: m.arc, yaw, src: { x: e.x, z: e.z } });
      this.sound('slam');
      for (const u of [this.p, this.pet, ...this.party]) {
        if (u.down || (u === this.p && this.p.corpse) || (u === this.pet && !this.petAlive)) continue;
        const d = dist(u, { x, z });
        if (d > radius) continue;
        if (m.kind === 'breath' && d > 1.5) {
          let a = Math.atan2(u.x - x, u.z - z) - yaw;
          a = Math.atan2(Math.sin(a), Math.cos(a));
          if (Math.abs(a) > m.arc) continue;
        }
        this.wound(u, power * (u === this.p ? 1 : 0.5), { from: e, school: m.school, name: m.name });
      }
      return;
    }
    if (m.kind === 'heal') {
      const friend = this.entities
        .filter((o) => o.kind === 'enemy' && o.engaged && this.live(o) && dist(o, e) < 18)
        .sort((a, b) => a.hp / a.max - b.hp / b.max)[0] || e;
      friend.hp = Math.min(friend.max, friend.hp + friend.max * (e.rank === 'normal' || e.rank === 'guard' ? m.pct : m.pct * 0.35));
      return this.effect(friend, m.name, 0x8dff9f, null, { kind: 'heal', school: m.school });
    }
    if (m.kind === 'rage') {
      this.affix(e, { id: 'rage', name: m.name, good: true, time: m.time, rage: true, school: m.school });
      this.sound('roar');
      return this.effect(e, m.name, 0xff6a4a, null, { kind: 'buff', school: m.school });
    }
    if (m.kind === 'summon') {
      for (let i = 0; i < m.count; i++) this.summon(e, m.who, i);
      this.sound('roar');
      return this.effect(e, m.name, schools[m.school], null, { kind: 'buff', school: m.school });
    }
    if (gone || target.down || (target === this.p && this.p.corpse)) return;
    if (m.range && dist(e, target) > m.range + 8) return;
    if (m.kind === 'pounce') {
      const d = dist(e, target),
        stop = Math.max(0, d - 1.8);
      this.step(e, e.x + Math.sin(e.yaw) * stop, e.z + Math.cos(e.yaw) * stop);
    }
    if (m.kind === 'dot') {
      this.affix(target, {
        id: 'bad' + m.name, name: m.name, time: m.time, school: m.school,
        tick: { every: 2, dmg: (power * 2) / m.time },
      });
      return this.effect(target, m.name, schools[m.school], null, { kind: 'text', school: m.school, src: { x: e.x, z: e.z, id: e.id } });
    }
    this.wound(target, power, { from: e, school: m.school, name: m.name });
    if (m.kind === 'root') this.affix(target, { id: 'root', name: m.name, time: m.time, root: true, school: m.school });
    if (m.kind === 'stun') this.affix(target, { id: 'stun', name: m.name, time: m.time, stun: true, school: m.school });
  }
  summon(owner, key, i) {
    const s = species[key];
    const spare = this.entities.find((x) => x.reserve && !this.live(x) && x.species === key);
    const a = owner.yaw + (i ? 1.2 : -1.2) + i;
    const spot = { x: owner.x + Math.sin(a) * 3, z: owner.z + Math.cos(a) * 3 };
    if (dungeonAt(owner.x) && !onFloor(spot.x, spot.z)) Object.assign(spot, { x: owner.x, z: owner.z });
    const max = Math.round(health(owner.level, 'normal') * s.hp * 0.8);
    const e = spare || { id: this.entities.length, reserve: true };
    Object.assign(e, {
      kind: 'enemy', name: s.name, species: key, rank: 'normal', zone: owner.zone, level: owner.level,
      ...spot, home: spot, max, hp: max, cool: 0, yaw: owner.yaw, phase: i, until: 0, gone: false,
      summoned: owner, engaged: false, evading: false, drops: null, auras: [], threat: null, casting: null,
    });
    if (!spare) this.entities.push(e);
    this.engage(e, owner.target || this.p);
  }
  // ——— One frame ———
  tick(dt, input) {
    const p = this.p;
    this.time += dt;
    const t = this.time;
    p.hour = this.clock === 'auto' ? (p.hour + dt / 60) % 24 : this.clock === 'night' ? 23 : 12;
    this.night = this.dark;
    this.effects = this.effects.filter((f) => t - f.at < (f.kind === 'level' ? 2.4 : f.kind === 'slam' ? 1.1 : 0.78));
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
        this.gather();
        this.save();
      }
      return;
    }
    this.travel(dt, input);
    if (this.casting) this.updateCast();
    if (this.fishing && t >= this.fishing.bite && t - dt < this.fishing.bite) this.sound('splash');
    if (this.fishing && t > this.fishing.bite + 3) {
      this.fishing = null;
      this.say('The fish escaped.');
    }
    chatter(this);
    this.tickAuras(p);
    this.autoAttack();
    const s = stats(p),
      calm = !this.fighting;
    if (!p.corpse) {
      if (calm) p.hp = Math.min(s.health, p.hp + dt * s.health * 0.022);
      if (p.job === 0) p.mana = calm ? Math.max(0, p.mana - dt * 2) : p.mana;
      else if (p.job === 1) p.mana = Math.min(s.mana, p.mana + dt * 9);
      else p.mana = Math.min(s.mana, p.mana + dt * s.mana * (calm ? 0.07 : 0.034));
    }
    this.fighters = [];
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
          this.fighters.push(e);
        }
        if (p.corpse && this.engaged) this.engaged = 0;
      }
    }
    this.updatePet(dt);
    this.party.forEach((m, i) => this.updateCompanion(m, i, dt));
    if (t >= this.nextPulse) {
      this.nextPulse = t + 1;
      this.checkFeats();
      // Rest accrues near the hearth: enough for half a level in ten minutes.
      if (!this.dungeon && !p.corpse && p.level < 20 && dist(p, this.zone) < 21)
        p.rested = Math.min(Math.round(xpFor(p.level) * 1.5), p.rested + Math.ceil(xpFor(p.level) / 1200));
    }
  }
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
      else if (dist(p, to) > 2.2 + this.girth(to)) {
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
    const stuck = !p.corpse && (this.held(p, 'root') || this.held(p, 'stun'));
    const swift = (1 + stats(p).speed / 100) * this.mod(p, 'speed');
    const speed = p.corpse ? 12 : p.riding ? [12, 14, 16][p.mount] : 6 * swift;
    const steering = input.forward || input.side;
    if (steering) {
      this.destination = null;
      this.fishing = null;
      if (!stuck) this.interruptCast();
      this.break(p, 'food');
    }
    if (stuck) return;
    if (steering) {
      const angle = this.yaw + Math.atan2(input.side, input.forward);
      const step = speed * dt * Math.min(1, Math.hypot(input.side, input.forward));
      this.step(p, p.x + Math.sin(angle) * step, p.z - Math.cos(angle) * step);
      this.playerYaw = PI - angle;
      this.moving = true;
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
    if (dist(p, goal) < close && sightline(p, goal)) {
      this.destination = null;
      if (dest.use) this.use(dest.use);
      else if (dest.entity) this.interact(goal);
      return;
    }
    this.interruptCast();
    this.break(p, 'food');
    const before = { x: p.x, z: p.z };
    const d = dist(p, goal);
    this.playerYaw = Math.atan2(goal.x - p.x, goal.z - p.z);
    const s = Math.min(d, dt * speed);
    this.step(p, p.x + Math.sin(this.playerYaw) * s, p.z + Math.cos(this.playerYaw) * s);
    this.moving = true;
    // Give up politely if a wall or a trunk has held us in place for a while.
    dest.stall = dist(p, before) < s * 0.25 ? (dest.stall || 0) + dt : 0;
    if (dest.stall > 2.5) {
      this.destination = null;
      this.say('You cannot get there from here.');
    }
  }
  interruptCast() {
    if (!this.casting) return;
    this.casting = null;
    this.events.interrupted?.();
  }
  updateCast() {
    const c = this.casting,
      t = this.time;
    if (c.target?.kind === 'enemy' && !this.live(c.target) && !c.channel) {
      this.casting = null;
      return;
    }
    if (this.held(this.p, 'stun')) return this.interruptCast();
    if (c.channel) {
      const a = tuned(this.p, c.id),
        gap = (c.end - c.start) / c.channel;
      if (c.waves < c.channel && t >= c.start + gap * (c.waves + 0.6)) {
        c.waves++;
        const spot = c.target === this.p ? this.p : { x: c.target.x, z: c.target.z, kind: 'spot' };
        this.swing = t;
        this.effect(spot, '', schools[a.school], null, { kind: 'burst', school: a.school, radius: a.aoe, name: a.name });
        this.strike({ ...a, id: c.id }, spot);
        if (a.mend) for (const u of [this.p, ...this.party]) if (!u.down) this.heal(u, a.mend);
      }
      if (t >= c.end) this.casting = null;
      return;
    }
    if (t < c.end) return;
    this.casting = null;
    if (c.hearth) return this.home();
    if (c.gather) return this.gathered(c.gather);
    const a = tuned(this.p, c.id);
    if (this.p.mana < a.cost) return;
    if (c.target?.kind === 'enemy' && dist(this.p, c.target) > a.range + 8) return this.say('Out of range.');
    this.pay(a);
    this.resolve(a, c.target);
  }
  autoAttack() {
    const p = this.p,
      e = this.focus;
    if (!this.auto || !e || e.kind !== 'enemy' || !this.live(e) || p.corpse) return;
    if (this.casting || this.dash || this.nextSwing > this.time) return;
    if (this.held(p, 'stun') || dist(e, p) > this.range + this.girth(e) || !sightline(p, e)) return;
    this.nextSwing = this.time + [2.1, 1.9, 1.8, 1.8][p.job] / this.haste;
    if (!this.moving) this.playerYaw = Math.atan2(e.x - p.x, e.z - p.z);
    this.swing = this.time;
    const lucky = Math.random() * 100 < stats(p).crit;
    if (p.job === 0) p.mana = Math.min(100, p.mana + 12);
    this.hurt(e, this.power * [1, 0.95, 0.5, 0.6][p.job] * (0.9 + Math.random() * 0.2) * (lucky ? 1.8 : 1), {
      crit: lucky,
      school: ['steel', 'arrow', 'fire', 'light'][p.job],
    });
  }
}
