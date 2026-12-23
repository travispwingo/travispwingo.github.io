// Node-only gameplay checks. No browser, network or local storage required.
import { uncover } from '../embervale/discovery.js';
import assert from 'node:assert/strict';
import { Realm, degrees } from '../embervale/simulation.js';
import { newHero, restore, roster, store, saveWarning } from '../embervale/save.js';
import { zones, dist, stats, createWorld, dungeons, xpFor, inside, random, ponds, waterDepth, solids, settlements } from '../embervale/realm.js';
import { gear, roll, uniques, validItem, mending } from '../embervale/items.js';
import { abilities, spellbook, talents, canLearn, talentPoints, spent } from '../embervale/abilities.js';
import { species } from '../embervale/bestiary.js';
import { onFloor } from '../embervale/dungeons.js';
import { recipes, materials, goods, silverfin, waters } from '../embervale/crafts.js';
import { opaque } from '../embervale/sight.js';
import { arrivals } from '../embervale/layout.js';
import { outcomes, strikeOdds, woundOdds, spellOdds, rollOn, share } from '../embervale/odds.js';
import { guard } from '../embervale/sheet.js';
const clone = (p) => restore(JSON.parse(JSON.stringify(p)));
const idle = { forward: 0, side: 0 };
// The same dice in every run, so that a failure can be looked at twice.
Math.random = random(20);
function simulate(job = 1, level = 1, seed = 1234, plain = false) {
  const p = newHero('Astra', 1, job, seed);
  p.level = level;
  if (level > 1)
    for (let s = 0; s < 10; s++) if (level > 3 || s === 0 || s === 4) p.worn[s] = { s, l: level, q: plain ? 1 : 2, a: plain ? 0 : 3, ...(s === 4 ? { w: job } : { j: job }) };
  p.hp = stats(p).health;
  if (job > 0) p.mana = stats(p).mana;
  const told = [],
    blows = [];
  const g = new Realm(p, { talk() {}, say() {}, error: (t) => told.push(t), blow: (b) => blows.push(b), save: () => !!clone(p) });
  const tick = (n) => {
    for (let i = 0; i < n * 20; i++) g.tick(0.05, idle);
  };
  const travel = (e, interact = false) => {
    g.route(e, interact);
    for (let i = 0; i < 4000 && g.destination; i++) g.tick(0.05, idle);
    assert(!g.destination, 'stuck on ' + e.name);
  };
  // Fight the way a person would: every ready skill, a potion when low.
  const fight = (e, limit = 90) => {
    const start = g.time;
    g.focus = e;
    g.attack(e);
    while (g.live(e) && g.time - start < limit && !p.corpse) {
      if (g.focus?.kind !== 'enemy') g.focus = e;
      // Step out of a marked blast after half a second of surprise: straight out of a circle, sideways out of a cone.
      const blast = g.hazards.find((h) => dist(h, p) < h.radius + 0.6 && g.time - h.start > 0.5);
      if (blast) {
        const a = blast.shape === 'cone' ? blast.yaw + 1.7 : Math.atan2(p.x - blast.x, p.z - blast.z);
        g.yaw = degrees(p, { x: p.x + Math.sin(a), z: p.z + Math.cos(a) });
        g.tick(0.05, { forward: 1, side: 0 });
        continue;
      }
      // An archer steps back to draw again while his pet has the enemy's eye.
      if (p.job === 1 && !g.casting && g.tooNear(g.focus) && g.focus.target === g.pet && !p.corpse) {
        g.yaw = degrees(p, { x: p.x * 2 - g.focus.x, z: p.z * 2 - g.focus.z });
        g.tick(0.05, { forward: 1, side: 0 });
        continue;
      }
      if (p.hp < stats(p).health * 0.4) g.use('potion');
      // A cleric keeps the others standing before anything else.
      const weak = [p, ...g.party.filter((m) => !m.down)].some((u) => u.hp < g.maxOf(u) * 0.7);
      const aid = weak && g.spells.find((a) => a.friend && a.level <= p.level && !g.casting && !g.readiness(a.id).left && g.readiness(a.id).afford);
      if (aid) g.use(aid.id);
      for (const a of [...g.spells].reverse()) {
        if (a.level > p.level || g.casting || a.leap || a.hex || a.friend) continue;
        if (g.readiness(a.id).left || !g.readiness(a.id).afford || !g.readiness(a.id).inRange) continue;
        if (!a.range && !a.aoe && p.hp > stats(p).health * 0.6) continue;
        if (a.near && g.tooNear(g.focus, a.near)) continue;
        g.use(a.id);
        break;
      }
      if (!g.auto && !g.destination) g.attack(e);
      g.tick(0.05, idle);
    }
    return { won: !g.live(e), time: g.time - start };
  };
  // Put one creature (or several) in front of the hero and send all others away.
  const meet = (list, away = 12) => {
    for (const m of g.entities) if (m.kind === 'enemy' && !list.includes(m)) m.until = 1e9;
    list.forEach((e, i) => {
      e.until = 0;
      e.pack = e.patrol = undefined;
      e.asleep = false;
      e.sleeper = '';
      if (i) e.home = { x: list[0].home.x - 1.5 * i, z: list[0].home.z + 1.5 * i };
      e.x = e.home.x;
      e.z = e.home.z;
    });
    p.x = list[0].x + away;
    p.z = list[0].z;
    g.trail = [];
    return list[0];
  };
  const of = (key) => g.entities.find((e) => e.species === key && e.rank === 'normal' && Math.hypot(e.x - zones[e.zone]?.x, e.z - zones[e.zone]?.z) > 45);
  return { g, p, tick, travel, fight, meet, of, told, blows };
}
{
  const { g, p, tick } = simulate();
  const q = g.jobs[0];
  assert.equal(g.questMark(q.giver), '!');
  g.quest(q);
  p.quests[q.id] = q.need;
  assert.equal(g.questMark(q.giver), '?');
  g.quest(q, 1);
  assert.equal(p.quests[0], -2);
  assert.equal(gear(p.bag.at(-1)).quality, 2);
  // The road to Ochre Mill opens after the first hunt and ends with another Warden.
  const road = g.jobs.find((j) => j.kind === 'visit');
  assert.equal(road.after, 0);
  g.quest(road);
  assert.equal(g.questMark(road.receiver), '?');
  p.x = 180;
  g.quest(road);
  assert.equal(p.quests[road.id], -2);
  tick(1);
}
{
  const { g, p, tick } = simulate();
  p.x = -11;
  p.z = 1;
  g.fly(5);
  assert(g.flight);
  tick(15);
  assert(!g.flight);
  assert.equal(g.zone, zones[5]);
  const giant = g.nearest((e) => e.kind === 'enemy');
  p.x = giant.x + 3;
  p.z = giant.z;
  tick(40);
  assert(p.corpse, 'A new hunter should not outlive an ice giant');
  const spirit = arrivals[5].spirit;
  assert(dist(p, { x: g.zone.x + spirit[0], z: g.zone.z + spirit[1] }) < 8, 'A spirit wakes beside the shrine');
  assert(p.worn.every((item) => !item || !gear(item).kind || item.d === 10), 'Death wears all gear by a tenth');
  assert.match(g.messages.at(-1).line, /You have died.*angel/);
  assert.deepEqual(clone(p), p);
  g.revive();
  assert(p.corpse, 'Nobody rises far from his body');
  g.interact();
  for (let i = 0; i < 6000 && dist(p, p.corpse) > g.beckon; i++) g.tick(0.05, idle);
  assert(dist(p, p.corpse) > 15, 'A spirit may choose where to rise');
  g.revive();
  assert(!p.corpse);
  assert.equal(p.hp, Math.round(stats(p).health / 2));
  assert(!(g.protection > g.time), 'No shield protects the risen');
  console.log('Quest marks, story road, flight, death and revival passed');
}
for (let seed = 1; seed <= 25; seed++) {
  const a = createWorld(seed),
    b = createWorld(seed);
  const plain = (w) => w.entities.map(({ x, z, name, kind, level }) => ({ x, z, name, kind, level }));
  assert.deepEqual(plain(a), plain(b));
  assert.equal(a.entities.filter((e) => e.pet >= 2).length, 1);
  for (const e of a.entities) assert(inside(e), e.name + ' stands outside the world at ' + e.x + ',' + e.z);
  for (const q of a.jobs) {
    assert(q.giver && q.receiver && q.task && q.brief && q.thanks, q.name);
    if (q.after !== null) assert(q.after < a.jobs.length && q.after !== q.id);
    for (const t of q.targets || [])
      assert(a.entities.filter((e) => e.species === t).length > 0, q.name + ' has no ' + t);
    for (const item of q.gift || []) assert(gear({ ...item, ...(item.s === 4 ? { w: 0 } : {}) }).name);
  }
}
for (const [key, s] of Object.entries(species)) {
  for (const m of s.moves) if (m.who) assert(species[m.who], key);
  for (const id of s.loot || []) if (!id.endsWith('weapon')) assert(uniques[id], id);
}
for (const r of recipes) for (const k in r.needs) assert(k === 'fish' || materials[k], r.id);
for (let i = 0; i < 4000; i++) assert(validItem(roll(1 + (i % 20), i % 4, i % 4)));
for (const id in uniques) assert(validItem({ u: id }) && gear({ u: id }).name);
for (const d of dungeons)
  for (const [, x, z] of [...d.packs.flat(), ...d.bosses]) assert(onFloor(d.x + x, d.z + z), d.name + ' ' + x + ',' + z);
console.log('25 worlds, 66 quests, bestiary, recipes, loot tables and dungeon floors are consistent');
for (let job = 0; job < 4; job++) {
  const { g, p, tick, travel, fight } = simulate(job);
  const q = g.jobs[0];
  g.quest(q);
  for (let i = 1; i <= 3; i++) {
    const prey = g.objective(q);
    const r = fight(prey);
    assert(r.won, 'Class ' + job + ' lost to a boar with ' + p.hp + ' health');
    assert(r.time < 30, 'Class ' + job + ' took ' + r.time);
    travel(prey, true);
    assert(!prey.drops);
    tick(8);
    // A person sits down to eat before the next one.
    for (let n = 0; n < 60 && p.hp < stats(p).health * 0.8; n++) g.fighting && g.focus?.kind === 'enemy' ? fight(g.focus) : tick(1);
    assert(!p.corpse, 'Class ' + job + ' fell to the first boars');
  }
  assert.equal(p.quests[0], 3);
  travel(q.giver);
  g.quest(q);
  assert.equal(p.quests[0], -2);
  const gather = g.jobs[1];
  travel(gather.giver);
  g.quest(gather);
  for (let i = 0; i < 40 && p.quests[1] < 4 && !p.corpse; i++) {
    travel(g.objective(gather), true);
    tick(2);
    if (g.focus?.kind === 'enemy') fight(g.focus);
  }
  assert.equal(p.quests[1], 4, 'gathering, class ' + job);
  assert(p.mats.herb0 >= 4);
  assert.deepEqual(clone(p), p);
  console.log('Class', job, 'hunt, looting, gathering and save roundtrip passed at level', p.level);
}
// Even-level balance through the whole game: winnable alone, neither instant nor endless.
const report = [],
  rounds = 8;
for (let job = 0; job < 4; job++)
  for (const level of [1, 5, 10, 15, 20]) {
    let wins = 0,
      time = 0,
      left = 0;
    for (let n = 0; n < rounds; n++) {
      const { g, p, fight } = simulate(job, level, 100 + n, true);
      p.potions = 0;
      const prey = g.entities
        .filter((x) => x.kind === 'enemy' && x.rank === 'normal' && !x.pack && x.zone < 6)
        .sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level) || a.id - b.id);
      const e = prey[n];
      p.x = e.x + 12;
      p.z = e.z;
      for (const m of g.entities) if (m !== e && m.kind === 'enemy' && dist(m, e) < 40) m.until = 1e9;
      const r = fight(e);
      wins += r.won;
      time += r.time / rounds;
      left += Math.max(0, p.hp) / stats(p).health / rounds;
    }
    const line = [job, level, wins, time.toFixed(1), left.toFixed(2)].join(' ');
    report.push(line);
    assert(wins >= rounds - 1, 'One enemy of the same level is a fair fight: ' + line);
    // The first levels go quickly. From the fifth on a fight lasts long enough to use every key.
    if (level < 5) assert(time < 12, line);
    else assert(time > 8 && time < 32, line);
    if (level >= 10) assert(left < 0.92, 'Even a won fight costs something: ' + line);
  }
console.log('Duels in common gear: class, level, wins of ' + rounds + ', seconds, health left\n  ' + report.join('\n  '));
// Three at once are more than anybody can take from the tenth level on.
for (let job = 0; job < 4; job++) {
  let wins = 0;
  for (let n = 0; n < 5; n++) {
    const { g, p, fight, meet } = simulate(job, 10, 300 + n, true);
    p.potions = 0;
    const foes = g.entities.filter((e) => e.kind === 'enemy' && e.rank === 'normal' && !e.pack && e.zone === 3).slice(n, n + 3);
    meet(foes);
    foes.forEach((e) => g.engage(e));
    for (const e of foes) if (!p.corpse) fight(e);
    wins += !p.corpse && foes.every((e) => !g.live(e));
  }
  assert(wins <= 1, 'Class ' + job + ' beat three at once ' + wins + ' times of 5');
}
// Clear every dungeon with an assembled party.
for (const [i, d] of dungeons.entries())
  for (const job of [0, 2]) {
    const { g, p, tick, fight } = simulate(job, d.level + 1, 77 + i);
    const portal = g.entities.find((e) => e.kind === 'portal' && e.to === d.id);
    p.x = portal.x;
    p.z = portal.z;
    p.potions = 30;
    assert.equal(g.assemble(), 4);
    g.enter(d.id);
    assert.equal(g.zone, d);
    assert(onFloor(p.x, p.z));
    let deaths = 0;
    const foes = g.entities
      .filter((e) => e.kind === 'enemy' && e.zone === d.id)
      .sort((a, b) => (a.rank === 'boss') - (b.rank === 'boss'));
    for (const e of foes) {
      for (let tries = 0; tries < 4 && g.live(e); tries++) {
        // Stand nearby: this test is about combat, not pathfinding.
        p.x = e.x;
        p.z = e.z;
        for (const [dx, dz] of [[0, 5], [5, 0], [-5, 0], [0, -5]])
          if (onFloor(e.x + dx, e.z + dz)) {
            p.x = e.x + dx;
            p.z = e.z + dz;
            break;
          }
        g.trail = [];
        for (const m of g.party) Object.assign(m, { x: p.x, z: p.z });
        fight(e, 240);
        if (p.corpse) {
          deaths++;
          p.x = p.corpse.x;
          p.z = p.corpse.z;
          g.revive();
        }
        // Nobody walks into the next hall half dead: rest and eat by the door.
        p.x = d.x;
        p.z = d.z - 3;
        g.trail = [];
        for (const m of g.party) Object.assign(m, { x: p.x, z: p.z });
        tick(6);
        p.goods.bread = 5;
        if (p.hp < stats(p).health * 0.9) g.use('bread');
        for (let i = 0; i < 40 && p.hp < stats(p).health * 0.9; i++) tick(1);
      }
      assert(!g.live(e), d.name + ': ' + e.name + ' survived');
    }
    tick(5);
    assert(!g.fighting, 'Peace returns once everybody has fallen: ' + g.fighters.map((e) => e.name));
    g.leave();
    assert(g.zone.id < 6 && inside(p));
    assert.deepEqual(clone(p), p);
    console.log('  ' + d.name + ' cleared by class ' + job + ' with ' + deaths + ' deaths');
  }
{
  // Talents, crafting, consumables and selling.
  const { g, p, tick } = simulate(2, 12);
  assert.equal(g.freePoints, talentPoints(12));
  assert(!g.learn(0, 1));
  while (g.freePoints) if (![0, 1, 2, 3].some((row) => g.learn(0, row) || g.learn(2, row))) break;
  assert(spent(p) <= talentPoints(12) && canLearn(p, talents[2][0], 0) === false);
  assert.deepEqual(clone(p), p);
  p.mats.herb0 = 4;
  const herbalist = g.nearest((e) => e.role === 'Herbalist');
  assert(!g.craft('mana1'));
  p.x = herbalist.x;
  p.z = herbalist.z;
  const before = p.potions;
  assert(g.craft('potion1'));
  assert.equal(p.potions, before + 1);
  p.goods.fury = 1;
  const power = g.power;
  g.use('fury');
  assert(g.power > power);
  p.hp = 10;
  g.use('bread');
  tick(11);
  assert(p.hp > stats(p).health * 0.6);
  p.bag = [roll(1, 0, 2), { u: 'bonecrown' }];
  g.sellJunk();
  assert.deepEqual(p.bag, [{ u: 'bonecrown' }]);
  // Broken gear brings the same few coins by hand, with the rest of the junk and out of a full bag.
  const broken = { s: 1, l: 15, q: 1, a: 0, j: 2, d: 100 },
    earned = (sale) => {
      p.bag = [{ ...broken }];
      p.coin = 0;
      sale();
      return p.coin;
    };
  p.worn[1] = { s: 1, l: 20, q: 2, a: 3, j: 2 };
  assert(gear(broken).value - mending(broken) < 1);
  assert.equal(earned(() => g.sell(0)), 1);
  assert.equal(earned(() => g.sellJunk()), 1);
  assert.equal(earned(() => ((p.bag = Array(40).fill(broken)), g.loot({ ...broken }))), 1);
  delete broken.d;
  assert.equal(earned(() => g.sellJunk()), gear(broken).value, 'Whole gear keeps its price');
  console.log('Talents, crafting, elixirs, food and vendor passed');
}
{
  const { p, g, tick, travel } = simulate();
  p.fishing = 1;
  travel(g.nearest('lake'), false);
  g.fish();
  tick(g.fishing.bite - g.time + 0.3);
  g.fish();
  assert.equal(p.fish, 1);
  const wild = g.nearest((e) => e.pet >= 2);
  p.x = wild.x;
  p.z = wild.z;
  g.collect(wild);
  assert.equal(p.pet, wild.pet);
  assert(!g.live(wild));
  assert.deepEqual(clone(p), p);
  // An hour by the pond feeds a hero. It does not raise him: every water has only so much to teach.
  const angler = simulate(2, 1, 77),
    q = angler.p;
  const pond = angler.g.nearest('lake');
  Object.assign(q, { x: pond.x - 5, z: pond.z, fishing: 1, coin: 0 });
  const bites = [],
    end = angler.g.time + 3600;
  while (angler.g.time < end) {
    const { fishing, level, xp } = q;
    if (!angler.g.fishing) {
      angler.g.fish();
      bites.push(angler.g.fishing.bite - angler.g.time);
    } else if (angler.g.time > angler.g.fishing.bite + 0.5) {
      angler.g.fish();
      if (q.fishing === fishing) assert(q.level === level && q.xp === xp, 'Only a lesson learned is worth experience');
    }
    angler.g.tick(0.1, idle);
  }
  assert(Math.min(...bites) >= 8 && Math.max(...bites) <= 20 && Math.max(...bites) - Math.min(...bites) > 9);
  assert(q.level <= 3, 'An hour of fishing made a hero of level ' + q.level);
  assert.equal(q.fishing, waters[0].teaches);
  assert(q.fish > 150 && q.fish * silverfin.value < 400, q.fish + ' fish in an hour');
  q.coin = 0;
  const caught = q.fish;
  angler.g.sellGoods('fish', caught);
  assert.equal(q.coin, caught);
  // The waters of later lands turn a beginner away.
  const far = angler.g.entities.find((e) => e.kind === 'lake' && e.zone === 5);
  Object.assign(q, { x: far.x - 5, z: far.z });
  angler.g.fishing = null;
  angler.told.length = 0;
  angler.g.fish();
  assert(!angler.g.fishing);
  assert.match(angler.told[0], /Frostcrown.*75/);
  q.fishing = 75;
  angler.g.fish();
  assert(angler.g.fishing);
  // Houses stop heroes but never trap them.
  p.x = -11;
  p.z = -30;
  travel({ x: -11, z: 6 });
  console.log('Fishing, spirit taming and collision passed');
}
for (const bad of [
  { job: 11 }, { name: '<img>' }, { coin: -1 }, { worn: [2, 3, 4, 5] }, { pets: [] }, { level: 0 }, { x: -500 },
  { x: 900, z: 0 }, { corpse: { x: 4, z: 990 } }, { quests: null }, { quests: Array(99).fill(-1) },
  { bag: [99] }, { bag: [{ u: 'nope' }] }, { bag: [{ s: 4, l: 3, q: 4, a: 0, w: 1 }] }, { stable: [0, 0, 1] },
  { chests: Array(18).fill(0) }, { talents: { a1: 3 } }, { talents: { zz: 1 } }, { mats: { hide: -1 } }, { hour: 25 },
])
  assert.throws(() => restore({ ...newHero('Astra', 1, 1, 42), ...bad }), undefined, JSON.stringify(bad));
{
  const old = {
    version: 1, seed: 5, name: 'Veteran', race: 1, job: 0, level: 7, x: 1, z: 1, hp: 100, mana: 10, coin: 30, xp: 50,
    fish: 2, fishing: 4, potions: 3, mount: 0, stable: [0], riding: false, worn: [0, 25, null, null], bag: [4, 79],
    chests: [1], quests: [-2, 3, 1, ...Array(15).fill(-1)], pet: -1, pets: [0, 0, 0, 0, 0], command: 0, corpse: null, hearth: 1,
  };
  const p = restore(old);
  assert.equal(p.version, 2);
  assert.equal(p.quests[0], -2);
  assert.equal(p.quests[1], 3);
  assert.equal(gear(p.worn[1]).slot, 1);
  assert.equal(gear(p.worn[1]).tier, 7);
  assert.equal(p.bag.length, 2);
  assert.deepEqual(clone(p), p);
  assert.throws(() => restore({ ...old, worn: [1, 0, null, null] }));
  console.log('Corrupt saves rejected, version 1 heroes upgraded');
}
{
  const storage = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key) => storage.get(key) ?? null,
      setItem: (key, value) => storage.set(key, value),
    },
  });
  const hero = newHero('Astra', 1, 1, 123);
  hero.stable = [2, 0, 1];
  hero.chests = Array.from({ length: 17 }, (_, i) => i);
  assert(store(hero));
  const [older] = roster();
  const [newer] = roster();
  assert(store(older));
  newer.chests.push(17);
  newer.level++;
  newer.quests[0] = -2;
  assert(store(newer));
  assert(!store(older));
  assert.match(saveWarning(older), /another tab/);
  assert.deepEqual(roster(), [newer]);
  const other = newHero('Torin', 0, 0, 456);
  assert(store(other));
  const landing = { ...newer, x: 171, z: 2 };
  assert(store(newer, { snapshot: landing }));
  assert.deepEqual(roster(), [landing, other]);
  Object.assign(newer, landing);
  newer.coin++;
  assert(store(newer));
  const backup = clone(older);
  assert(!store(backup, { replacing: older }));
  assert(store(backup, { replacing: newer }));
  assert(!store(newer));
  assert.deepEqual(roster(), [backup, other]);
  storage.clear();
  assert(!store(backup));
  assert(store(clone(backup)));
  delete globalThis.localStorage;
  console.log('Independent revisions, stale tabs, in-flight saves and confirmed replacement passed');
}
{
  // One table of outcomes for every blow.
  const plain = strikeOdds({ gap: 0, type: 'humanoid', crit: 10, plain: true, shield: true });
  assert.deepEqual([plain.miss, plain.dodge, plain.parry, plain.block, plain.glance], [5, 5, 5, 22, 0]);
  const hard = strikeOdds({ gap: 3, type: 'humanoid', crit: 10, plain: true });
  assert(hard.miss > plain.miss && hard.glance === 30 && hard.crit === 7);
  const back = strikeOdds({ gap: 0, type: 'humanoid', crit: 10, plain: true, shield: true, behind: true });
  assert.equal(back.dodge + back.parry + back.block, 0, 'Nobody parries with his back');
  assert(woundOdds({ gap: 4, s: {} }).crush > 0 && !woundOdds({ gap: 0, s: {} }).crush);
  assert(spellOdds({ gap: 5, crit: 5 }).miss > spellOdds({ gap: 0, crit: 5 }).miss);
  const seen = {};
  for (let i = 0; i < 1000; i++) (seen[rollOn({ ...plain, glance: 10 }, i / 10)] ??= 0), seen[rollOn({ ...plain, glance: 10 }, i / 10)]++;
  assert.deepEqual(seen, { miss: 50, dodge: 50, parry: 50, block: 220, glance: 100, crit: 100, hit: 430 });
  assert(outcomes.every((name) => name in share));
  assert(Math.abs(guard(100, 10) - 100 / 224) < 1e-9 && guard(1e6, 1) === 0.75);
  console.log('Odds of every blow passed');
}
{
  // Presses: one may wait its turn, an early one is told why, and one error a second is enough.
  const { g, p, tick, meet, of, told } = simulate(0, 10, 7, true);
  const e = meet([of('scorpid')], 2.5);
  e.max = e.hp = 1e6;
  p.hp = 1e5;
  p.mana = 100;
  g.focus = e;
  g.use('rend');
  assert(g.gcd > g.time);
  g.use('strike');
  assert.equal(g.queued, null);
  assert.equal(told.at(-1), 'That is not ready yet.');
  while (g.gcd - g.time > 0.3) g.tick(0.05, idle);
  g.use('strike');
  assert(g.readiness('strike').queued, 'A press just before the hand is free waits');
  p.mana = 100;
  while (g.gcd > g.time + 0.001) g.tick(0.05, idle);
  g.tick(0.05, idle);
  assert.equal(g.lastUsed, 'strike');
  assert(!g.queued);
  tick(2);
  p.mana = 0;
  g.cool = {};
  told.length = 0;
  g.auto = false;
  for (let i = 0; i < 5; i++) g.use('strike');
  assert.deepEqual(told, ['Not enough rage.']);
  // With click to walk turned off nobody is sent walking.
  tick(2);
  g.walks = false;
  p.x = e.x + 20;
  p.z = e.z;
  told.length = 0;
  g.attack(e);
  assert(!g.destination && g.auto && told[0] === 'Out of range.');
  console.log('Ability queue and errors passed');
}
{
  // Casts are pushed back by blows, three times at most. Plain shots need a steady stance, bows need room.
  const { g, p, tick, meet, of, told, blows } = simulate(2, 10, 8, true);
  const e = meet([of('scorpid')], 1e3);
  p.x = e.x + 15;
  g.focus = e;
  g.use('firebolt');
  tick(0.5);
  const due = g.casting.end;
  for (let i = 0; i < 5 && g.casting; i++) {
    p.hp = 300;
    g.wound(p, 1, { from: e });
    tick(0.5);
  }
  assert(g.casting.pushed === 3 && g.casting.end > due + 1.2 && g.casting.end <= due + 1.51, 'A cast loses up to a second and a half');
  g.interruptCast();
  const archer = simulate(1, 10, 9, true);
  const foe = archer.meet([archer.of('scorpid')], 15);
  archer.p.pet = -1;
  foe.max = foe.hp = 1e6;
  archer.g.focus = foe;
  archer.g.auto = true;
  archer.g.affix(foe, { id: 'root', name: 'Held', time: 60, root: true });
  const shots = () => archer.blows.filter((b) => b.from === archer.p).length;
  for (let i = 0; i < 80; i++) archer.g.tick(0.05, { forward: i % 2 ? 1 : -1, side: 0 });
  assert.equal(shots(), 0, 'Nobody shoots on the run');
  archer.tick(4);
  assert(shots() > 0);
  archer.p.x = foe.x + foe.x * 0 + 2.4;
  archer.p.z = foe.z;
  archer.tick(1);
  archer.told.length = 0;
  archer.g.use('aimed');
  assert.deepEqual(archer.told, ['Too close to shoot.']);
  assert(!archer.g.casting && archer.g.auto, 'The knife comes out instead');
  assert(blows.some((b) => b.kind === 'hit' && b.to === p && b.from === e));
  assert(!told.length);
  console.log('Pushed back casts, steady shots and room for the bow passed');
}
{
  // Bodies: a creature stops where fronts meet, several spread out, a runner is caught, a heavy one falls behind.
  const { g, p, tick, meet, of } = simulate(0, 10, 11, true);
  const wolves = g.entities.filter((e) => e.species === 'crocolisk' && e.rank === 'normal').slice(0, 3);
  meet(wolves, 8);
  p.hp = 1e6;
  for (const e of wolves) e.hp = e.max = 1e6;
  wolves.forEach((e) => g.engage(e));
  for (let i = 0; i < 200; i++) {
    p.hp = 1e6;
    g.tick(0.05, idle);
  }
  for (const e of wolves) {
    const d = dist(e, p);
    assert(d > species.crocolisk.long + 0.2 && d < species.crocolisk.long + 1.6, 'A snapjaw stands ' + d.toFixed(2) + ' m away');
    for (const m of wolves) if (m !== e) assert(dist(m, e) > 1.1, 'Two snapjaws share one place: ' + dist(m, e).toFixed(2));
  }
  const run = (key, seconds) => {
    const e = meet([of(key)], 7);
    p.hp = 1e6;
    g.auras.length = 0;
    e.hp = e.max = 1e6;
    g.engage(e);
    let struck = 0;
    g.yaw = degrees(p, { x: p.x + 1, z: p.z });
    for (let i = 0; i < seconds * 20; i++) {
      p.hp = 1e6;
      const last = g.wounded;
      g.tick(0.05, { forward: 1, side: 0 });
      if (g.wounded !== last) struck++;
    }
    return struck;
  };
  assert(run('wolf', 12) >= 2, 'A wolf brings down a runner');
  assert.equal(run('giant', 12), 0, 'An ice giant is too heavy to catch anybody');
  console.log('Standing room and the chase passed');
}
{
  // Temper: a frightened bandit fetches a friend, sleepers and beasts far below leave the hero alone.
  let ran = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const { g, p, meet } = simulate(0, 4, seed, true);
    const [a, b] = g.entities.filter((e) => e.species === 'redcap' && e.rank === 'normal');
    meet([a, b], 2);
    b.home = { x: a.x - 16, z: a.z };
    Object.assign(b, b.home);
    g.engage(a);
    a.hp = a.max * 0.15;
    for (let i = 0; i < 160; i++) {
      p.hp = 500;
      g.tick(0.05, idle);
    }
    if (a.fled && b.engaged) ran++;
  }
  // Seven in ten lose their nerve.
  assert(ran >= 16 && ran < 40, 'Frightened bandits brought help ' + ran + ' times of 40');
  const { g, p, tick, meet, of } = simulate(0, 12, 5, true);
  const spider = meet([of('spider')], 4);
  tick(5);
  assert(!spider.engaged, 'A spider does not bother a hero ten levels above');
  p.level = 2;
  p.x = spider.x + 3;
  p.z = spider.z;
  tick(2);
  assert(spider.engaged, 'It does bother one of its own level');
  const boar = meet([of('boar')], 3);
  tick(4);
  assert(!boar.engaged, 'A boar begins no fight');
  p.level = 12;
  const dozer = meet([g.entities.find((e) => e.species === 'crocolisk' && e.sleeper)], 6);
  dozer.sleeper = 'always';
  dozer.asleep = true;
  p.level = 8;
  tick(4);
  assert(dozer.asleep && !dozer.engaged, 'Sleepers must be stepped on');
  p.x = dozer.x + 1.2;
  p.z = dozer.z;
  tick(1);
  assert(dozer.engaged && !dozer.asleep);
  // A chase goes on while blows are traded and ends soon after the last one.
  p.x = dozer.x + 60;
  tick(1);
  g.hurt(dozer, 1);
  dozer.threat.set(p, 5);
  tick(1);
  assert(dozer.engaged);
  p.x += 40;
  tick(5);
  assert(!dozer.engaged);
  const patrols = g.entities.filter((e) => e.patrol);
  assert.equal(new Set(patrols.map((e) => e.patrol.lead)).size, 6);
  assert(patrols.every((e) => e.patrol.path.length === 4));
  // Whoever gives up a chase always gets home, also round the corners of a dungeon.
  const lost = g.entities.find((e) => e.species === 'slagheart');
  p.x = dungeons[1].x;
  p.z = dungeons[1].z;
  Object.assign(lost, { x: p.x, z: p.z - 20, until: 0, evading: true });
  tick(20);
  assert(!lost.evading && dist(lost, lost.home) < 1, 'Slagheart is still on his way home');
  // Nobody shakes off a pursuer by stepping round a corner.
  Object.assign(lost, { x: p.x, z: p.z - 14 });
  lost.home = { x: lost.x, z: lost.z };
  p.z -= 24;
  g.trail = [];
  g.engage(lost);
  const speed = species.slagheart.speed;
  species.slagheart.speed = 5;
  for (const spot of [{ x: p.x, z: dungeons[1].z - 38 }, { x: dungeons[1].x - 22, z: dungeons[1].z - 38 }])
    for (let i = 0; i < 200 && dist(p, spot) > 0.5; i++) {
      p.hp = 1e6;
      g.yaw = degrees(p, spot);
      g.tick(0.05, { forward: 1, side: 0 });
    }
  for (let i = 0; i < 100; i++) {
    p.hp = 1e6;
    g.tick(0.05, idle);
  }
  species.slagheart.speed = speed;
  assert(lost.engaged && dist(lost, p) < 4, 'Slagheart lost his prey, ' + dist(lost, p).toFixed(1) + ' m away');
  console.log('Flight for help, sleepers, leash and patrols passed');
}
{
  // Loot at once, wear and repair, and what may be worn.
  const { g, p, tick, meet, of, told } = simulate(0, 5, 21, true);
  const [a, b] = g.entities.filter((e) => e.species === 'boar');
  meet([a, b], 2);
  g.engage(a);
  g.engage(b);
  g.hurt(a, 1e6);
  assert(b.engaged && g.fighting);
  assert.equal(g.nearby(), a, 'The fallen can be searched in the middle of a fight');
  const coin = p.coin;
  g.takeAll();
  assert(!a.drops && p.coin > coin);
  const find = { s: 1, l: 5, q: 2, a: 3, j: 0 };
  g.loot(find);
  assert.equal(g.messages.at(-1).item, find, 'The chat can show what was found');
  g.hurt(b, 1e6);
  p.worn[0] = { s: 0, l: 5, q: 1, a: 0, j: 0, d: 100 };
  const whole = stats({ ...p, worn: p.worn.map((x, i) => (i ? x : { ...x, d: 0 })) });
  assert(stats(p).armor < whole.armor, 'Broken armour protects nobody');
  p.coin = 0;
  const smith = g.nearest((e) => e.role === 'Blacksmith');
  p.x = smith.x;
  p.z = smith.z;
  assert(g.repairCost > 0 && !g.repair());
  tick(2);
  p.coin = 500;
  const cost = g.repairCost;
  assert(g.repair());
  assert.equal(p.coin, 500 - cost);
  assert.equal(p.worn[0].d, undefined);
  assert.deepEqual(clone(p), p);
  assert.match(g.unfit({ s: 0, l: 20, q: 1, a: 0, j: 0 }), /level 18/);
  assert.match(g.unfit({ s: 4, l: 5, q: 1, a: 0, w: 2 }), /mage/);
  assert.equal(g.unfit({ s: 0, l: 5, q: 1, a: 0, j: 2 }), '', 'Lighter armour may be worn');
  p.job = 2;
  assert.match(g.unfit({ s: 0, l: 5, q: 1, a: 0, j: 0 }), /plate/);
  // The angel asks a price in gear and strength.
  p.job = 0;
  p.level = 8;
  const strong = stats(p).strength;
  p.hp = 1;
  g.die();
  const shrine = g.nearest('shrine');
  p.x = shrine.x;
  p.z = shrine.z;
  g.bargain();
  assert(!p.corpse && p.weary === 600 && stats(p).strength < strong);
  assert.equal(p.worn[1].d, 25);
  assert.deepEqual(clone(p), p);
  tick(3);
  assert.equal(p.weary, 597);
  assert(!told.includes('undefined'));
  console.log('Looting in a fight, wear, repair and the bargain passed');
}
{
  // Heroes saved under the old rules keep what they had.
  const p = newHero('Astra', 1, 0, 42);
  p.hp = 4000;
  p.bag = [{ u: 'bonecrown' }];
  delete p.weary;
  delete p.chart;
  const back = restore(JSON.parse(JSON.stringify(p)));
  assert.equal(back.hp, stats(back).health);
  assert.equal(back.weary, 0);
  assert.equal(back.chart, '');
  back.chart = uncover('', 0, 1);
  assert(back.chart && restore(JSON.parse(JSON.stringify(back))).chart === back.chart, 'Uncovered land stays uncovered');
  assert.equal(back.bag[0].j, 0);
  for (const bad of [{ weary: -1 }, { weary: 700 }, { chart: 'ff' }, { chart: 7 }, { bag: [{ s: 0, l: 3, q: 1, a: 0, j: 0, d: 101 }] }, { bag: [{ u: 'bonecrown', j: 9 }] }])
    assert.throws(() => restore({ ...newHero('Astra', 1, 1, 42), ...bad }), undefined, JSON.stringify(bad));
  // Deep water carries a hero, slowly, and nobody rides through it.
  const { g, p: q } = simulate(1, 5, 3);
  const pond = ponds.find((w) => waterDepth(w.x, w.z) > 1.4);
  q.x = pond.x;
  q.z = pond.z;
  q.riding = true;
  g.tick(0.05, idle);
  assert(g.swimming && !q.riding);
  const x = q.x;
  g.yaw = Math.PI / 2;
  for (let i = 0; i < 10; i++) g.tick(0.05, { forward: 1, side: 0 });
  assert(Math.abs(q.x - x) > 1.5 && Math.abs(q.x - x) < 2.6);
  // The way into a dungeon: the hall ahead, the door behind, nobody near.
  for (const d of dungeons) {
    q.x = 0;
    q.z = 0;
    g.enter(d.id);
    const out = g.nearest('portal');
    assert(out.z > q.z + 8 && dist(out, q) < 11);
    assert(g.nearest('enemy', 12) === undefined, d.name + ' greets nobody at the door');
    g.leave();
  }
  console.log('Old heroes, swimming and the way into dungeons passed');
}
{
  // Friends keep their distance: at rest, on the way and in a fight nobody stands inside anybody.
  for (const [i, d] of dungeons.entries()) {
    const { g, p, fight } = simulate([3, 1, 0][i], d.level + 1, 7 + i);
    p.potions = 30;
    g.assemble();
    g.enter(d.id);
    const near = () => {
      const all = [p, ...g.party.filter((m) => !m.down)];
      return Math.min(...all.flatMap((a, n) => all.slice(n + 1).map((b) => dist(a, b))));
    };
    assert(near() > 1.5, 'Two friends arrive in one place');
    const foes = g.entities.filter((e) => e.kind === 'enemy' && e.zone === d.id);
    const first = foes.filter((e) => e.pack && e.pack.endsWith('0'));
    for (const e of foes) if (!first.includes(e)) e.until = 1e9;
    const gaps = [],
      tick = g.tick;
    let share = 0;
    g.tick = function (...args) {
      tick.apply(g, args);
      gaps.push(near());
    };
    for (const e of first) if (g.live(e)) fight(e);
    assert(!p.corpse && first.every((e) => !g.live(e)), d.name + ' stopped the party at the door');
    share = gaps.filter((n) => n < 0.9).length / gaps.length;
    assert(share < 0.05, d.name + ': two friends stood in one place for ' + Math.round(share * 100) + '% of a fight');
    // Down the first hall, along the passage and back again.
    gaps.length = 0;
    for (const { x, z } of [0, 1, 2, 1, 0].map((n) => ({ x: d.x + d.rooms[n][0], z: d.z + d.rooms[n][1] }))) {
      for (let n = 0; n < 400 && dist(p, { x, z }) > 0.6; n++) {
        g.yaw = degrees(p, { x, z });
        g.tick(0.05, { forward: 1, side: 0 });
        for (const m of g.party) assert(onFloor(m.x, m.z, 0.4) && dist(m, p) < 14, m.name + ' was left behind');
      }
      for (let n = 0; n < 60; n++) g.tick(0.05, idle);
      assert(near() > 1.2, d.name + ': at rest two friends stand ' + near().toFixed(2) + ' m apart');
    }
    share = gaps.filter((n) => n < 0.9).length / gaps.length;
    assert(share < 0.05, d.name + ': two friends walked in one place for ' + Math.round(share * 100) + '% of the way');
    // While the hero only looks round, nobody runs.
    const at = g.party.map(({ x, z }) => ({ x, z }));
    for (let n = 0; n < 40; n++) {
      g.playerYaw += 0.15;
      g.tick(0.05, idle);
    }
    g.party.forEach((m, n) => assert(dist(m, at[n]) < 0.3, m.name + ' runs in circles'));
    // Under the earth there is no angel to ask.
    p.hp = 1;
    g.wound(p, 1e4, { school: 'fire' });
    assert(p.corpse);
    assert.equal(g.messages.at(-1).line, 'You have died. Walk back to your body.');
  }
  console.log('Standing room for friends passed');
}
{
  // What walls hide. Houses, towers and the walls of an inn stop every shot; trunks, stalls and doorways do not.
  const { g, p, tick, meet, of, told, blows } = simulate(2, 5, 5, true);
  const house = solids.find((s) => s.r === 3.5),
    boar = meet([of('boar')], 2);
  const around = (s, gap) => [
    { x: s.x - s.r - gap, z: s.z },
    { x: s.x + s.r + gap, z: s.z },
  ];
  const [here, there] = around(house, 3);
  g.walks = false;
  Object.assign(p, here);
  Object.assign(boar, there, { home: there, stroll: { rest: 1e9 } });
  g.focus = boar;
  g.use('firebolt');
  tick(3);
  assert.equal(boar.hp, boar.max, 'A firebolt went through a house');
  assert.equal(told[0], 'Your target is out of sight.');
  assert(!blows.some((b) => b.to === boar));
  Object.assign(p, { x: there.x + 10, z: there.z });
  g.use('firebolt');
  tick(3);
  assert(blows.some((b) => b.to === boar), 'Nothing stands in the way from here');
  // An archer on the far side has to come round.
  const archer = meet([of('redcapper') ?? g.entities.find((e) => e.species === 'redcapper')], 2);
  Object.assign(p, here, { hp: 1e6 });
  Object.assign(archer, there, { home: there });
  blows.length = 0;
  g.engage(archer);
  for (let i = 0; i < 100; i++) {
    const before = g.sees(archer, p);
    g.tick(0.05, idle);
    p.hp = 1e6;
    assert(before || g.sees(archer, p) || !blows.some((b) => b.from === archer && b.kind !== 'cast'), 'An arrow came through a house');
  }
  const trunk = { x: 30, z: -70, r: 0.9, h: 5 };
  g.solids.add([trunk]);
  assert(g.sees(...around(trunk, 4)), 'A trunk hides nobody');
  const stall = solids.find((s) => s.h === 2.4);
  assert(g.sees(...around(stall, 3)), 'Nor does a market stall');
  settlements.forEach(({ inn }, id) => {
    const spot = (a, b) => ({
      x: zones[id].x + inn.x + a * Math.cos(inn.yaw) + b * Math.sin(inn.yaw),
      z: zones[id].z + inn.z - a * Math.sin(inn.yaw) + b * Math.cos(inn.yaw),
    });
    for (let a = -inn.w / 2 + 0.6; a < inn.w / 2 - 0.5; a += 0.13)
      assert(!g.sees(spot(a, -inn.d / 2 - 2), spot(a, -inn.d / 2 + 1)), 'A gap in the wall of ' + zones[id].town);
    assert(g.sees(spot(0, inn.d / 2 + 3), spot(0, inn.d / 2 - 2)), 'The door of ' + zones[id].town + ' is open');
  });
  // Walls stop creatures too, and yet nobody is safe behind one: the boar comes round, or in the end through.
  const tall = solids.filter(opaque);
  let chases = 0;
  for (const s of tall.filter((_, i) => i % 29 === 0)) {
    const chased = simulate(1, 20, 5),
      [from, start] = around(s, 2);
    if (tall.some((q) => dist(q, from) < q.r + 0.5 || dist(q, start) < q.r + 0.5)) continue;
    const foe = chased.meet([chased.of('boar')], 2);
    Object.assign(foe, start, { home: { ...start } });
    chased.p.command = 2;
    chased.g.engage(foe, chased.p);
    let through = 0,
      bitten = false;
    for (let i = 0; i < 400 && !bitten; i++) {
      Object.assign(chased.p, from, { hp: 1e6 });
      chased.g.auto = false;
      chased.g.tick(0.05, idle);
      bitten = chased.p.hp < 1e6;
      through += tall.some((q) => q.r > 1.2 && dist(q, foe) < q.r - 0.2);
    }
    assert(bitten, 'Safe from a boar behind the wall at ' + s.x.toFixed(0) + ', ' + s.z.toFixed(0));
    if (s.r > 1.2) assert(through < 10, 'A boar ran through a house');
    chases++;
  }
  assert(chases > 8);
  // The one key for everything never picks a fight with somebody far away.
  for (const zone of zones) {
    const walker = simulate(1, zone.level, 5);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * 6.28,
        r = 3 + (i % 5) * 3.4;
      Object.assign(walker.p, { x: zone.x + Math.cos(a) * r, z: zone.z + Math.sin(a) * r });
      assert(walker.g.nearby()?.kind !== 'enemy', 'F attacks from the square of ' + zone.town);
    }
  }
  const prey = meet([of('boar')], 5);
  g.focus = null;
  assert.equal(g.nearby(), prey, 'One at arm’s length may be attacked');
  p.x = prey.x + 15;
  assert.equal(g.nearby(), undefined);
  g.focus = prey;
  assert.equal(g.nearby(), prey, 'So may the one who was chosen');
  g.focus = null;
  g.engage(prey);
  assert.equal(g.nearby(), prey, 'And one who is already fighting');
  console.log('Lines of sight and the key for everything passed');
}
{
  // A hero who only watches does not win a dungeon, and a boss does not fight for ever.
  const { g, p, tick } = simulate(1, 13, 77, true);
  g.assemble();
  g.enter(7);
  const [krull, slagheart] = ['bellowsmaster', 'slagheart'].map((s) => g.entities.find((e) => e.species === s));
  for (const e of g.entities) if (e.kind === 'enemy' && e !== krull && e !== slagheart) e.until = 1e9;
  Object.assign(p, { x: krull.x, z: krull.z + 6 });
  g.trail = [];
  for (const m of g.party) g.fallIn(m);
  // Damage a second while the hero shoots, and while he looks on.
  const rate = (seconds, busy) => {
    let done = 0;
    for (let i = 0; i < seconds * 20; i++) {
      krull.hp = krull.max;
      krull.casting = null;
      p.hp = 1e6;
      for (const m of g.party) m.hp = m.max;
      if (busy) g.swing = g.time;
      g.tick(0.05, idle);
      g.auto = false;
      done += krull.max - krull.hp;
    }
    return done / seconds;
  };
  g.engage(krull);
  const eager = rate(20, true);
  rate(11, false);
  assert(g.forsaken);
  assert(g.messages.some((m) => m.line.includes('we need you')));
  const alone = rate(20, false);
  assert(alone < eager * 0.65, 'Friends did ' + alone.toFixed(0) + ' a second alone, ' + eager.toFixed(0) + ' beside a hero who fights');
  g.swing = g.time;
  assert(!g.forsaken, 'One blow is enough to give them heart');
  assert(!g.held(krull, 'wrath') && !krull.auras.some((a) => a.id === 'wrath'));
  const calm = g.force(krull);
  rate(160, true);
  assert(krull.auras.some((a) => a.id === 'wrath') && g.force(krull) > calm * 1.25, 'After more than three minutes Krull loses his patience');
  g.disengage(krull);
  g.engage(krull);
  tick(1);
  assert(!krull.auras.some((a) => a.id === 'wrath'), 'A new fight begins calmly');
  krull.until = 1e9;
  // The whole fight against the second boss of the Forge, without touching a key.
  let fell = 0;
  for (let n = 0; n < 3; n++) {
    Object.assign(p, { corpse: null, hp: stats(p).health, x: slagheart.home.x, z: slagheart.home.z + 6 });
    Object.assign(slagheart, slagheart.home, { evading: false });
    g.trail = [];
    g.refreshPet(true);
    for (const m of g.party) {
      Object.assign(m, { down: 0, hp: m.max });
      g.fallIn(m);
    }
    g.engage(slagheart);
    for (let i = 0; i < 6000 && g.live(slagheart) && !p.corpse; i++) {
      g.auto = false;
      g.focus = null;
      g.tick(0.05, idle);
    }
    fell += !g.live(slagheart);
    if (fell) break;
  }
  assert.equal(fell, 0, 'Slagheart fell to a party whose hero only watched');
  console.log('Friends need the hero, and bosses lose their patience');
}

// Work in steps: begun in the menu, gone on with behind the curtain, or done at once. It is only ever done once.
{
  const { once, atOnce, inSteps } = await import('../embervale/steps.js');
  let begun = 0;
  const work = once(function* () {
    begun++;
    for (let i = 0; i < 6; i++) yield;
    return { made: begun };
  });
  const early = work.steps();
  for (let i = 0; i < 3; i++) early.next();
  assert.equal(work.taken, 3);
  const made = atOnce(work.steps());
  assert.deepEqual(made, { made: 1 });
  assert.equal(work.now(), made, 'The same work was done twice');
  assert.equal(atOnce(early), made, 'Whoever began it has to find it finished');
  // A step may hand back something to wait for.
  const told = [];
  let waited = false;
  function* slow() {
    yield;
    yield new Promise((resolve) => setTimeout(() => resolve((waited = true)), 20));
    return waited;
  }
  assert.equal(await inSteps(slow(), (n) => told.push(n)), true, 'Nobody waited for the shaders');
  assert.deepEqual(told, [1, 2]);
  console.log('Work in steps is done once and in order');
}
