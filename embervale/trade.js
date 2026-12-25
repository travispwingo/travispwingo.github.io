// Belongings and what they are worth: spoils, the bag, vendors, crafting, food, gathering and fishing.
import { zones, stats, gear, dist, classes } from './realm.js';
import { roll, money, kinds, mending, resale } from './items.js';
import { LAST } from './tables/climb.js';
import { goodInfo, materials, goods, recipes, trades, waters } from './crafts.js';

// How a thing sounds in the hand.
const feel = (it) =>
  it.slot === 4 ? 'weapon' : it.kind === 'Mail' || it.kind === 'Plate' ? 'metal' : it.kind === 'Leather' ? 'leather' : 'cloth';
export const trade = {
  lootable(e) {
    return !!e?.drops && this.time < e.fell + 75;
  },
  loot(item) {
    const it = gear(item);
    if (this.p.bag.length >= 40) {
      this.p.coin += resale(item);
      this.log('Bag full · ' + it.name + ' sold for ' + money(resale(item)) + '.');
      return;
    }
    this.p.bag.push(item);
    this.sound(it.quality >= 3 ? 'reward' : 'loot');
    this.messages.push({ line: 'Loot · ' + it.name, channel: 'loot', color: it.color, item });
    this.events.item?.(item);
  },
  gain(key, n = 1) {
    const p = this.p;
    if (key === 'potion') p.potions += n;
    else if (key === 'fish') p.fish += n;
    else if (key in p.goods) p.goods[key] += n;
    else p.mats[key] += n;
    this.log('Received · ' + goodInfo(key).name + (n > 1 ? ' ×' + n : ''), 'loot');
  },
  usable(item) {
    return !this.unfit(item);
  },
  // Why this cannot be worn, or '' when it can. Armour of a lighter kind than one's own is always allowed.
  unfit(item) {
    const it = gear(item),
      { job, level } = this.p;
    if (it.job !== null && it.job !== job) return 'Only a ' + classes[it.job][0].toLowerCase() + ' can wield that.';
    const order = ['Cloth', 'Leather', 'Mail', 'Plate'];
    if (order.indexOf(it.kind) > order.indexOf(kinds[job])) return 'You cannot wear ' + it.kind.toLowerCase() + '.';
    return level < it.needs ? 'You need level ' + it.needs + ' for that.' : '';
  },
  equip(i) {
    const p = this.p,
      item = p.bag[i];
    if (item === undefined || p.corpse) return;
    if (this.unfit(item)) return this.error(this.unfit(item));
    const { slot } = gear(item),
      old = p.worn[slot];
    p.worn[slot] = item;
    p.bag.splice(i, 1);
    if (old) p.bag.push(old);
    this.sound('equip', true, { kind: feel(gear(item)) });
    this.trim();
    this.save();
  },
  remove(slot) {
    const p = this.p;
    if (!p.worn[slot] || p.bag.length >= 40) return;
    p.bag.push(p.worn[slot]);
    p.worn[slot] = null;
    this.sound('unequip', true);
    this.trim();
    this.save();
  },
  // ——— Wear and repair ———
  // Death wears everything by `n` percent. A fight wears one piece at a time, very slowly.
  wearDown(n) {
    const { worn } = this.p;
    worn.forEach((item, slot) => {
      if (item && gear(item).kind) worn[slot] = { ...item, d: Math.min(100, (item.d || 0) + n) };
    });
    this.trim();
  },
  scuff() {
    if (Math.random() > 0.05) return;
    const { worn } = this.p,
      slot = Math.floor(Math.random() * worn.length),
      item = worn[slot];
    if (!item || !gear(item).kind) return;
    worn[slot] = { ...item, d: Math.min(100, (item.d || 0) + 1) };
    if (worn[slot].d === 100) this.say(gear(item).name + ' is broken. A blacksmith can mend it.');
  },
  get repairCost() {
    return [...this.p.worn, ...this.p.bag].reduce((n, item) => n + mending(item), 0);
  },
  repair() {
    const p = this.p,
      cost = this.repairCost;
    if (!cost) return this.error('Nothing needs mending.');
    if (!this.nearest((e) => e.role === 'Blacksmith', 8)) return this.error('Find a blacksmith to do that.');
    if (p.coin < cost) return this.error('You need ' + money(cost - p.coin) + ' more.');
    p.coin -= cost;
    const whole = (item) => {
      if (!item?.d) return item;
      const { d: _, ...rest } = item;
      return rest;
    };
    p.worn = p.worn.map(whole);
    p.bag = p.bag.map(whole);
    this.sound('craft');
    this.say('All your gear is as good as new.');
    this.save();
    return true;
  },
  sell(i) {
    const [item] = this.p.bag.splice(i, 1);
    if (!item) return;
    this.p.coin += resale(item);
    this.sound('coin');
    this.save();
  },
  sellJunk() {
    // Anything of common quality or below that would not improve what is worn.
    const p = this.p;
    let total = 0;
    p.bag = p.bag.filter((item) => {
      const it = gear(item);
      const worn = p.worn[it.slot];
      if (it.quality > 1 || ((it.job ?? p.job) === p.job && it.score > (worn ? gear(worn).score : 0))) return true;
      total += resale(item);
      return false;
    });
    p.coin += total;
    if (total) {
      this.sound('coin');
      this.say('Sold spare gear for ' + money(total) + '.');
    }
    this.save();
    return total;
  },
  sellGoods(key, n = 1) {
    const p = this.p;
    n = Math.min(n, key === 'fish' ? p.fish : p.mats[key]);
    if (n <= 0) return;
    if (key === 'fish') p.fish -= n;
    else p.mats[key] -= n;
    p.coin += n * goodInfo(key).value;
    this.sound('coin');
    this.save();
  },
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
  },
  buy(ware) {
    const p = this.p;
    if (p.coin < ware.cost) return this.error('You need ' + money(ware.cost - p.coin) + ' more.');
    if (ware.item && p.bag.length >= 40) return this.error('Your bag is full.');
    p.coin -= ware.cost;
    this.sound('coin');
    if (ware.item) this.loot(ware.item);
    else this.gain(ware.good);
    this.save();
    return true;
  },
  owned(key) {
    return key === 'fish' ? this.p.fish : key === 'potion' ? this.p.potions : (this.p.mats[key] ?? this.p.goods[key]);
  },
  craftable(r) {
    return this.p.skill[r.trade] >= r.skill && Object.entries(r.needs).every(([k, n]) => this.owned(k) >= n);
  },
  craft(id) {
    const p = this.p,
      r = recipes.find((x) => x.id === id);
    if (!r || !this.craftable(r)) return false;
    if (!this.nearest((e) => e.role === trades[r.trade].at, 8)) {
      this.error('Find a ' + trades[r.trade].at.toLowerCase() + ' to do that.');
      return false;
    }
    const make = typeof r.makes === 'object';
    if (make && p.bag.length >= 40) {
      this.error('Your bag is full.');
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
  },
  consume(key) {
    const p = this.p,
      s = stats(p);
    if (p.corpse || this.flight || !p.goods[key]) return;
    if (this.cool['good' + key] > this.time) return this.error('That is not ready yet.');
    const eat = key === 'bread' || key === 'feast';
    if (eat && this.fighting) return this.error('You are too busy to eat.');
    p.goods[key]--;
    if (key === 'mana') {
      p.mana = Math.min(s.mana, p.mana + (p.job < 2 ? 40 : s.mana * 0.5));
      this.drank();
      this.sound('drink');
      this.effect(p, 'Refreshed', 0x68b8ff, null, { kind: 'heal', school: 'arcane' });
    } else if (eat) {
      p.riding = false;
      this.casting = null;
      const rate = key === 'feast' ? 0.1 : 0.06;
      this.affix(p, { id: 'food', name: 'Eating', good: true, time: 10, food: true, tick: { every: 1, pct: rate } });
      if (key === 'feast')
        this.affix(p, { id: 'fed', name: 'Full Belly', good: true, time: 910, mods: { power: 1.08 } });
      this.sound('eat');
    } else {
      const mods = { fury: { power: 1.12 }, stone: { taken: 0.88 }, swift: { speed: 1.2 } }[key];
      this.affix(p, { id: 'elixir' + key, name: goods[key].name, good: true, time: key === 'swift' ? 300 : 900, mods });
      this.sound('drink');
      this.effect(p, goods[key].name, 0xffd36b, null, { kind: 'buff', school: 'light' });
    }
    this.save();
  },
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
    if (e.pet >= 2 && p.fish < 1) return this.error('Offer one fresh fish to bond with this spirit.');
    if (e.pet >= 2) p.fish--;
    p.pets[e.pet] = 1;
    p.pet = e.pet;
    this.sound('bond');
    p.command = 0;
    this.refreshPet(true);
    this.say(e.name + ' joins you. Train your companion in Pets.');
    this.save();
  },
  gathered(e) {
    const p = this.p;
    if (!this.live(e)) return;
    if (e.kind === 'chest') {
      if (typeof e.key === 'number') p.chests.push(e.key);
      else this.unlock(e);
      const level = e.level ?? zones[e.zone].level;
      this.loot(roll(level + 2, Math.random() < 0.3 ? 3 : 2, p.job));
      p.coin += 6 + level * 3;
      this.say('You found gear and ' + money(6 + level * 3) + '.');
    } else if (e.kind === 'beacon') {
      this.gone(e, this.time + 24);
      this.advance('beacon', e.zone);
      this.xp(20);
      this.effect(e, 'The beacon burns!', 0xffb13f, null, { kind: 'buff', school: 'fire' });
    } else {
      // What grows in the open land says itself which of the six sorts it gives.
      const trade = e.kind === 'herb' ? 'herbalism' : 'mining',
        good = e.good ?? e.kind + e.zone,
        sort = Number(good.slice(-1)),
        abroad = e.good ? this.world.level(e.x, e.z) : 0;
      this.gone(e, this.time + (abroad ? 240 : 60));
      this.gain(good, Math.random() < 0.2 + p.skill[trade] / 200 ? 2 : 1);
      if (p.skill[trade] < Math.min(100, 20 + sort * 18) && Math.random() < 0.75) {
        p.skill[trade]++;
        this.log((trade === 'herbalism' ? 'Herbalism' : 'Mining') + ' increased to ' + p.skill[trade] + '.');
      }
      if (e.kind === 'herb') this.advance('herb', e.zone);
      this.xp(6 + (abroad || zones[e.zone].level) * 2);
    }
    this.save();
  },
  spoils(e, s) {
    const p = this.p,
      list = [];
    // Nobody can wear more than the last level gives, so nothing pays more.
    const chance = Math.random,
      level = Math.min(LAST, e.level),
      big = ['boss', 'world'].includes(e.rank);
    const beast = s.type === 'beast' || s.type === 'giant' || s.type === 'dragon';
    let coin = Math.round((1 + level * 0.9) * (s.type === 'humanoid' ? 2.2 : 0.8) * (0.7 + chance() * 0.6));
    if (e.rank !== 'normal') coin *= big ? 14 : 3;
    if (beast && chance() < 0.5) list.push({ good: 'meat', n: 1 });
    if (beast && chance() < 0.5) list.push({ good: 'hide', n: 1 });
    if (s.type === 'humanoid' && chance() < 0.65) list.push({ good: 'cloth', n: 1 + Math.floor(chance() * 2) });
    if ((s.type === 'undead' || s.type === 'elemental') && chance() < 0.5) list.push({ good: 'essence', n: 1 });
    if (chance() < 0.12) list.push({ good: 'potion', n: 1 });
    if (chance() < 0.06) list.push({ good: 'mana', n: 1 });
    const drop = (q, l = level) => list.push({ item: roll(l, q, p.job) });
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
      drop(chance() < 0.4 ? 3 : 2, level + 1);
      if (big) drop(3, level + 1);
    }
    if (s.loot && (big || e.rank === 'rare' || chance() < 0.7)) {
      const named = (id) =>
        id.endsWith('weapon') ? id.slice(0, -6) + ['blade', 'bow', 'staff', 'mace'][p.job] : id;
      const pool = [...s.loot];
      for (let i = 0; i < (e.rank === 'world' ? 2 : 1); i++)
        list.unshift({ item: { u: named(pool.splice(Math.floor(chance() * pool.length), 1)[0]), j: p.job } });
    }
    return { coin, list };
  },
  // Empty every body within reach in one go.
  takeAll() {
    for (const e of this.around) if (this.lootable(e) && dist(e, this.p) <= 6) this.take(e);
  },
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
        this.error('Your bag is full.');
        break;
      }
      if (d.item) this.loot(d.item);
      else this.gain(d.good, d.n);
    }
    if (!drops.list.length) e.drops = null;
    this.save();
  },
  fish() {
    const p = this.p;
    if (!p.fishing)
      return this.error(this.afield ? 'The fishing trainer of a village has to teach you first.' : 'Learn fishing from Reed beside a village pond.');
    const lake = this.nearest('lake', 10) || this.bank;
    if (!lake) return this.error(this.afield ? 'Stand at the water’s edge.' : 'Stand by the blue pond east of town.');
    if (this.fighting) return this.error('You cannot fish in a fight.');
    const zone = zones[lake.zone],
      // The rivers of the open land ask for as much as its beasts.
      { needs, teaches } = waters[zone.number === undefined ? zone.id : Math.min(5, Math.floor((zone.level - 1) / 3.4))];
    if (p.fishing < needs) return this.error('The fish of ' + zone.name + ' ask for a fishing skill of ' + needs + '.');
    if (!this.fishing) {
      this.clear();
      p.riding = false;
      this.fishing = { bite: this.time + 8 + Math.random() * 12 };
      this.sound('cast');
      this.say('Cast! Wait for the splash…');
    } else {
      const dt = this.time - this.fishing.bite;
      this.fishing = null;
      if (dt < 0 || dt > 3) return this.say('The fish got away. Cast again.');
      // A practised hand sometimes lands two at once.
      const n = Math.random() < (p.fishing - 10) / 180 ? 2 : 1;
      p.fish += n;
      p.tally.fish += n;
      // Every water has only so much to teach, and the last lessons take longest. Only a lesson learned is worth
      // experience, and none to a hero who has outgrown the land.
      const learned = p.fishing < teaches && Math.random() < 1 - (0.6 * (p.fishing - needs)) / (teaches - needs);
      if (learned) {
        p.fishing++;
        if (p.level <= zone.high) this.xp(14 + zone.level * 4);
      }
      this.say((n > 1 ? 'Caught two silverfin' : 'Caught a silverfin') + (learned ? ' · Fishing ' + p.fishing : '.'));
      this.save();
    }
  },
};
