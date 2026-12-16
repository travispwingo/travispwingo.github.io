// Node-only gameplay checks. No browser, network or local storage required.
import assert from 'node:assert/strict';
import { Realm } from '../embervale/simulation.js';
import { newHero, restore, roster, store, saveWarning } from '../embervale/save.js';
import { zones, dist, stats, createWorld } from '../embervale/realm.js';
const clone = (p) => restore(JSON.parse(JSON.stringify(p)));
const idle = { forward: 0, side: 0 };
function simulate(job = 1, seed = 1234) {
  const p = newHero('Astra', 1, job, seed);
  const g = new Realm(p, {
    talk() {},
    say() {},
    save() {
      clone(p);
    },
  });
  g.snapshot = () => p;
  const tick = (n) => {
    for (let i = 0; i < n * 20; i++) g.tick(0.05, idle);
  };
  const travel = (e, interact = false) => {
    g.route(e, interact);
    for (let i = 0; i < 3000 && g.destination; i++) g.tick(0.05, idle);
    assert(!g.destination, 'stuck on ' + e.name);
  };
  return { g, p, tick, travel };
}
{
  const { g, p, travel, tick } = simulate();
  const q = g.jobs[0];
  assert.equal(g.questMark(q.giver), '?');
  g.quest(q);
  assert.equal(g.questMark(q.giver), '');
  p.quests[q.id] = q.need;
  assert.equal(g.questMark(q.giver), '!');
  assert.deepEqual(
    g.entities.filter((e) => g.questMark(e) === '!'),
    [q.giver],
  );
  g.quest(q);
  assert.equal(g.questMark(q.giver), '');
  const traveler = g.nearest('player');
  g.route(traveler, true);
  traveler.x += 10;
  assert.equal(g.routeTarget, traveler);
  travel(
    g.nearest((e) => e.role === 'Fishing trainer'),
    true,
  );
  assert(g.nearest('lake', 10));
  p.fishing = 1;
  g.cast(5);
  assert(g.fishing);
  g.clear();
  travel(
    g.nearest((e) => e.role === 'Flight trainer'),
    true,
  );
  g.fly(5);
  tick(15);
  const hunt = g.jobs[15];
  travel(hunt.giver, true);
  g.quest(hunt);
  const giant = g.objective(hunt);
  travel(giant, true);
  assert(dist(p, g.zone) < 21);
  assert(giant.engaged);
  tick(8);
  assert(p.corpse, 'A low-level hunter must not kill giants from sanctuary without retaliation');
}
{
  const { g, p, tick } = simulate(0);
  const [first, second] = g.entities.filter((e) => e.kind === 'enemy');
  p.x = first.x;
  p.z = first.z;
  first.hp = 1;
  second.x = p.x + 2;
  second.z = p.z;
  g.interact(first);
  assert(!g.live(first));
  g.route(second, true);
  tick(0.2);
  assert(g.auto && g.focus === second);
  assert.equal(second.hp, second.max);
  tick(1);
  assert(second.hp < second.max);
}
console.log('Quest markers, moving targets, trainer range, sanctuary combat and queued attacks passed');
for (let seed = 1; seed <= 40; seed++) {
  const a = createWorld(seed),
    b = createWorld(seed);
  assert.deepEqual(a.entities, b.entities);
  assert.equal(a.entities.filter((e) => e.pet >= 2).length, 1);
  assert.equal(a.jobs.length, 18);
  for (const zone of zones) {
    assert.equal(a.entities.filter((e) => e.kind === 'npc' && e.zone === zone.id).length, 7);
    assert.equal(a.entities.filter((e) => e.zone === zone.id && e.kind === 'enemy').length, 34);
  }
}
for (let job = 0; job < 4; job++) {
  const { g, p, tick, travel } = simulate(job);
  const q = g.jobs[0];
  assert.equal(g.nearby(), q.giver);
  g.quest(q);
  for (let i = 1; i <= 3; i++) {
    g.cast(2);
    travel(g.objective(q), true);
    tick(3);
    assert.equal(p.quests[0], i, 'Hunt job ' + job + ' kill ' + i + ' hp ' + p.hp);
  }
  travel(q.giver);
  g.quest(q);
  assert.equal(p.quests[0], -2);
  assert(p.level >= 2);
  const before = stats(p).power;
  g.equip(p.bag.length - 1);
  assert(stats(p).power > before);
  const gather = g.jobs[1];
  travel(gather.giver);
  g.quest(gather);
  for (let i = 0; i < 4; i++) travel(g.objective(gather), true);
  travel(gather.giver);
  g.quest(gather);
  assert.equal(p.quests[1], -2);
  assert.deepEqual(p, clone(p));
  console.log('Class', job, 'hunt, gathering, gear, level and save roundtrip passed');
}
{
  const { p, g, tick, travel } = simulate();
  p.fishing = 1;
  travel(g.nearest('lake'), false);
  g.fish();
  assert(g.fishing);
  tick(g.fishing.bite - g.time + 0.3);
  g.fish();
  assert.equal(p.fish, 1);
  assert.equal(p.fishing, 2);
  const wild = g.nearest((e) => e.pet >= 2);
  p.x = wild.x;
  p.z = wild.z;
  g.collect(wild);
  assert.equal(p.pet, wild.pet);
  assert(!g.live(wild));
  assert.equal(p.fish, 0);
  assert.deepEqual(clone(p), p);
  p.x = -11;
  p.z = 1;
  g.fly(5);
  assert.equal(p.coin, 25);
  assert(g.flight);
  tick(15);
  assert(!g.flight);
  assert.equal(g.zone, zones[5]);
  const enemy = g.nearest('enemy');
  travel(enemy);
  tick(6);
  assert(p.corpse);
  assert.equal(p.z, g.zone.z + 13);
  assert.deepEqual(clone(p), p);
  g.revive();
  assert(p.corpse);
  travel(p.corpse);
  g.revive();
  assert(!p.corpse);
  assert.equal(p.hp, stats(p).health);
  tick(5);
  assert(!p.corpse);
  console.log('Fishing, spirit taming, air travel, death, corpse run and revival passed');
}
for (const bad of [
  { job: 11 },
  { name: '<img>' },
  { coin: -1 },
  { worn: [2, 3, 4, 5] },
  { pets: [] },
  { level: 0 },
  { x: -500 },
  { corpse: { x: 4, z: 990 } },
  { quests: null },
  { bag: [99] },
  { stable: [0, 0, 1] },
  { chests: Array(18).fill(0) },
  { chests: [0, 1, 0] },
]) {
  assert.throws(() => restore({ ...newHero('Astra', 1, 1, 42), ...bad }));
}
console.log('40 seeded worlds and corrupt save rejection passed');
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
