// The way to a quest: which one is followed, where it leads, and what is left of it in a save. No browser.
import assert from 'node:assert/strict';
import { Realm } from '../embervale/simulation.js';
import { newHero } from '../embervale/save.js';
import { zones, dungeons, dist, inside, random } from '../embervale/realm.js';
import { dungeonAt } from '../embervale/dungeons.js';
import { options } from '../embervale/settings.js';
import { lift, toHeart, fromHeart } from '../embervale/keep/lifts.js';

Math.random = random(7);
const start = (state = {}) => {
  const p = { ...newHero('Astra', 0, 0, 1234), level: 20, ...state },
    g = new Realm(p, { talk() {}, say() {}, error() {}, save: () => true });
  return { p, g, jobs: g.jobs };
};
const stand = (p, e, off = 1) => Object.assign(p, { x: e.x + off, z: e.z + off });

{
  // The first quest leads the way, the next one waits, and what is dropped leads nowhere.
  const { p, g, jobs } = start();
  assert.equal(g.lead, null);
  const [first, second] = jobs.filter((q) => q.after === null && q.giver === jobs[0].giver).concat(jobs.filter((q) => q.after === null && q.giver !== jobs[0].giver));
  for (const q of [first, second]) (stand(p, q.giver), g.quest(q));
  assert.equal(g.followed, first);
  assert.deepEqual(g.journal, [first, second].sort((a, b) => a.zone - b.zone || a.id - b.id));
  g.followQuest(second);
  assert.equal(g.followed, second);
  g.trackQuest(second, false);
  assert.equal(g.followed, null, 'An untracked quest leads nowhere');
  assert(!g.tracked(second) && g.tracked(first) && p.quests[second.id] === 0, 'Untracked is not abandoned');
  g.followQuest(second);
  assert(g.tracked(second), 'Whoever follows a quest sees it again');
  g.abandon(second);
  assert.equal(p.quests[second.id], -1);
  assert.deepEqual(p.follow, { quest: -1, hidden: [] });
  stand(p, second.giver);
  g.quest(second);
  assert.equal(g.followed, second, 'With nothing to follow, a new quest leads the way');
  g.followQuest(null);
  assert.equal(g.lead, null);
}
{
  // Out to the work, back to whoever wants to hear of it, and on to the next.
  const { p, g, jobs } = start(),
    [hunt, herbs] = jobs;
  for (const q of [hunt, herbs]) (stand(p, q.giver), g.quest(q));
  g.followQuest(hunt);
  assert(hunt.targets.includes(g.lead.species), 'First to the beasts');
  p.quests[hunt.id] = hunt.need;
  assert.equal(g.lead, hunt.receiver, 'Then back, without waiting for the next look around');
  options.guide = false;
  assert.equal(g.lead, null);
  assert.equal(g.followed, hunt, 'Hidden is not forgotten');
  options.guide = true;
  p.corpse = { x: 0, z: 0 };
  assert.equal(g.lead, null, 'The dead look for their body');
  p.corpse = null;
  stand(p, hunt.receiver);
  g.quest(hunt);
  assert.equal(p.quests[hunt.id], -2);
  assert.equal(g.followed, herbs);
  assert.equal(g.lead.kind, 'herb');
  // A story goes on where it was followed.
  const next = jobs.find((q) => q.after !== null && jobs[q.after].after === null),
    before = jobs[next.after];
  p.quests[before.id] = before.need;
  g.followQuest(before);
  stand(p, before.receiver);
  g.quest(before);
  assert.equal(g.followed, herbs);
  stand(p, next.giver);
  g.quest(next);
  assert.equal(g.followed, next);
}
{
  // Every quest leads somewhere from everywhere, at its beginning and at its end, and never through a wall
  // between two places: from the land to a dungeon through its door, and out again the same way.
  const { p, g, jobs } = start();
  let asked = 0;
  const places = [...zones.map((z) => ({ x: z.x + 3, z: z.z + 9 })), ...dungeons.map((d) => ({ x: d.x, z: d.z }))];
  for (const place of places) {
    Object.assign(p, place);
    const here = dungeonAt(p.x)?.id;
    for (const q of jobs)
      for (const n of [0, q.need]) {
        p.quests.fill(-1);
        p.quests[q.id] = n;
        if (q.kind === 'goods') q.goods === 'fish' ? (p.fish = n) : (p.mats[q.goods] = n);
        g.leads.clear();
        g.followQuest(q);
        const goal = g.lead,
          what = q.name + ' ' + n + ' from ' + g.zone.name;
        assert(goal && Number.isFinite(goal.x) && inside(goal), what);
        assert.equal(dungeonAt(goal.x)?.id, here, what + ' leads through a wall');
        if (q.dungeon && !n) assert(here === q.dungeon ? goal.kind !== 'portal' : goal.kind === 'portal', what);
        asked++;
      }
  }
  // With every herb of the land picked, the way still leads to where they grow.
  Object.assign(p, places[0]);
  const herbs = jobs.find((q) => q.kind === 'herb');
  p.quests.fill(-1);
  p.quests[herbs.id] = 0;
  g.followQuest(herbs);
  for (const e of g.entities) if (e.kind === 'herb') e.until = g.time + 60;
  g.leads.clear();
  assert.equal(g.lead.kind, 'herb');
  assert.equal(g.lead.zone, herbs.zone);
  console.log(asked + ' ways from nine places lead somewhere');
}
{
  // The sign does not jump between two beasts that are about as near.
  const { p, g, jobs } = start(),
    [hunt] = jobs;
  p.quests[0] = 0;
  g.followQuest(hunt);
  const first = g.lead,
    other = g.entities.find((e) => e !== first && hunt.targets.includes(e.species));
  Object.assign(other, { x: p.x + (first.x - p.x) * 0.9, z: p.z + (first.z - p.z) * 0.9 });
  g.time += 1;
  assert.equal(g.lead, first);
  Object.assign(other, { x: p.x + 1, z: p.z });
  Object.assign(first, { x: p.x + 40, z: p.z });
  g.time += 1;
  assert.equal(g.lead, other, 'But it turns to one that is much nearer');
  first.x = p.x + 2;
  other.until = g.time + 30;
  g.time += 1;
  assert.equal(g.lead, first, 'And away from one that is gone');
}
{
  // On foot, by nothing but the sign: every first quest of a town is found and brought home.
  for (const zone of zones) {
    const { p, g, jobs } = start(),
      q = jobs.find((x) => x.zone === zone.id && x.kind === 'herb');
    for (const e of g.entities) if (e.kind === 'enemy') e.until = Infinity;
    stand(p, q.giver);
    g.quest(q);
    g.followQuest(q);
    for (let step = 0; step < 24000 && p.quests[q.id] !== -2; step++) {
      const goal = g.lead;
      if (!goal) break;
      if (!g.casting && dist(p, goal) < 3) goal === q.receiver ? g.quest(q) : g.interact(goal);
      else if (!g.casting && !g.destination) g.route(goal);
      g.tick(0.05, { forward: 0, side: 0 });
    }
    assert.equal(p.quests[q.id], -2, q.name + ' was not brought home');
  }
  console.log('Six quests were done by following the sign alone');
}
{
  // It is written down with the hero. One from before is led to the first of his open quests.
  const { p, g } = start({ version: 2 });
  p.quests[3] = 0;
  g.followQuest(g.jobs[3]);
  g.trackQuest(g.jobs[1], false);
  const back = toHeart(JSON.parse(JSON.stringify(fromHeart(p))));
  assert.deepEqual(back.follow, { quest: 3, hidden: [1] });
  const old = newHero('Bran', 0, 0, 5);
  old.quests[4] = 1;
  delete old.follow;
  assert.deepEqual(lift(JSON.parse(JSON.stringify(old))).hero.follow, { quest: 4, hidden: [] });
  // Nonsense in a file does no harm.
  for (const follow of [{ quest: 900, hidden: ['x', null, 1e9] }, { quest: null, hidden: [] }, { quest: 'a', hidden: [{}] }]) {
    const { g } = start({ follow });
    assert.equal(g.lead, null);
    assert.equal(g.journal.length, 0);
  }
  console.log('Following, untracking, giving up and saving passed');
}
{
  // The key for the way came late. Whoever had given it to something else keeps it there.
  const kept = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const store = { getItem: (k) => (k === 'embervale.keys' ? '{"interact":["y",""]}' : null), setItem() {} };
  Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true });
  const { actionOf, keysOf } = await import('../embervale/settings.js?own');
  Object.defineProperty(globalThis, 'localStorage', kept);
  assert.equal(actionOf({ type: 'keydown', key: 'y' }), 'interact');
  assert.deepEqual(keysOf('guide'), ['', '']);
  assert.deepEqual(keysOf('attack'), ['t', ''], 'All others stay');
  // Where everything has been gathered he still sets out.
  const { p, g, jobs } = start(),
    q = jobs.find((x) => x.kind === 'herb');
  p.quests[q.id] = 0;
  for (const e of g.entities) if (e.kind === 'herb') e.until = g.time + 60;
  g.route(...g.path(q));
  assert(g.destination && !g.destination.entity, 'He goes and looks');
  console.log('Own keys and empty fields passed');
}
{
  // What the one key means: a person with a quest first, others before flowers that are about as near, and no
  // change of mind for a step.
  const { p, g } = start(),
    herb = g.entities.find((e) => e.kind === 'herb'),
    [mara, other] = [true, false].map((mark) => g.entities.find((e) => e.kind === 'npc' && !!g.questMark(e) === mark));
  const at = (who, n, h) => {
    g.entities = [who, herb];
    Object.assign(who, { x: p.x + n, z: p.z });
    Object.assign(herb, { x: p.x, z: p.z + h });
    return g.nearby();
  };
  assert.equal(at(mara, 4.4, 2.2), mara, 'The first quest of a hero is not hidden behind a flower');
  assert.equal(at(mara, 4.4, 0.5), herb, 'But a flower at his feet can be picked');
  assert.equal(at(other, 4.4, 4), other);
  assert.equal(at(other, 4.4, 2.6), herb);
  assert.equal(at(other, 3.9, 3.3), herb, 'It stays while the other comes a little nearer');
  assert.equal(at(other, 3.5, 3.3), other);
  assert.equal(at(other, 4.6, 3.3), other);
  assert.equal(at(other, 5.1, 4.9), herb, 'Out of reach is out of mind');
  console.log('The key for everything keeps its word');
}
