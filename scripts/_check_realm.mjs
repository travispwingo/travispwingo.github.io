// Node-only gameplay checks. No browser, network or local storage required.
import assert from 'node:assert/strict';
import { Realm, degrees } from '../embervale/simulation.js';
import { newHero, restore, roster, store, saveWarning } from '../embervale/save.js';
import { zones, dist, stats, createWorld, dungeons, xpFor, inside } from '../embervale/realm.js';
import { gear, roll, uniques, validItem } from '../embervale/items.js';
import { abilities, spellbook, talents, canLearn, talentPoints, spent } from '../embervale/abilities.js';
import { species } from '../embervale/bestiary.js';
import { onFloor } from '../embervale/dungeons.js';
import { recipes, materials, goods } from '../embervale/crafts.js';
const clone = (p) => restore(JSON.parse(JSON.stringify(p)));
const idle = { forward: 0, side: 0 };
function simulate(job = 1, level = 1, seed = 1234) {
  const p = newHero('Astra', 1, job, seed);
  p.level = level;
  if (level > 1)
    for (let s = 0; s < 10; s++) if (level > 3 || s === 0 || s === 4) p.worn[s] = { s, l: level, q: 2, a: 3, ...(s === 4 ? { w: job } : { j: job }) };
  p.hp = stats(p).health;
  const g = new Realm(p, { talk() {}, say() {}, save: () => !!clone(p) });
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
      // Step out of a marked blast: straight out of a circle, sideways out of a cone.
      const blast = g.hazards.find((h) => dist(h, p) < h.radius + 0.6 && h.until - g.time < 1.4);
      if (blast) {
        const a = blast.shape === 'cone' ? blast.yaw + 1.7 : Math.atan2(p.x - blast.x, p.z - blast.z);
        g.yaw = degrees(p, { x: p.x + Math.sin(a), z: p.z + Math.cos(a) });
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
        if (a.near && dist(p, g.focus) < a.near) continue;
        g.use(a.id);
        break;
      }
      if (!g.auto && !g.destination) g.attack(e);
      g.tick(0.05, idle);
    }
    return { won: !g.live(e), time: g.time - start };
  };
  return { g, p, tick, travel, fight };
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
  assert.equal(p.z, g.zone.z + 13);
  assert.deepEqual(clone(p), p);
  g.route(p.corpse);
  for (let i = 0; i < 2000 && g.destination; i++) g.tick(0.05, idle);
  g.revive();
  assert(!p.corpse);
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
const report = [];
for (let job = 0; job < 4; job++)
  for (const level of [2, 8, 14, 20]) {
    let wins = 0,
      time = 0,
      left = 0;
    for (let n = 0; n < 6; n++) {
      const { g, p, fight } = simulate(job, level, 100 + n);
      const prey = g.entities
        .filter((x) => x.kind === 'enemy' && x.rank === 'normal' && !x.pack && x.zone < 6)
        .sort((a, b) => Math.abs(a.level - level) - Math.abs(b.level - level) || a.id - b.id);
      const e = prey[n];
      p.x = e.x + 12;
      p.z = e.z;
      for (const m of g.entities) if (m !== e && m.kind === 'enemy' && dist(m, e) < 40) m.until = 1e9;
      const r = fight(e);
      wins += r.won;
      time += r.time / 6;
      left += p.hp / stats(p).health / 6;
    }
    report.push([job, level, wins, time.toFixed(1), left.toFixed(2)].join(' '));
    assert(wins >= 5, 'class ' + job + ' level ' + level + ' won ' + wins + '/6');
  }
console.log('Duels: class, level, wins of 6, seconds, health left\n  ' + report.join('\n  '));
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
        tick(12);
      }
      assert(!g.live(e), d.name + ': ' + e.name + ' survived');
    }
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
