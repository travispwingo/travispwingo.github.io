// How the old saves beside this file were made: by the real code of the game that shipped them, playing.
//   node scripts/saves/_make.mjs <a checkout of the old game> <v1 | v2 | v2c>
// Every hero is created, walks, fights, loots, learns and dies through the rules of his own day, and is
// written by their own download button. The files never change again; when a new version ships, it adds a few
// of its own.
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [folder, wave] = process.argv.slice(2);
const old = (name) => import(pathToFileURL(resolve(folder, 'embervale', name)).href);

// A page just large enough for the old store and the old download button.
const shelf = new Map();
globalThis.localStorage = {
  getItem: (k) => shelf.get(k) ?? null,
  setItem: (k, v) => void shelf.set(k, String(v)),
};
let written = null;
globalThis.document = { createElement: () => ({ click() {} }) };
URL.createObjectURL = (blob) => ((written = blob), 'blob:');
const later = globalThis.setTimeout;
globalThis.setTimeout = (fn, ms) => (ms < 1000 ? later(fn, ms) : 0);

const { newHero, store, roster, download } = await old('save.js');
const { Realm } = await old('simulation.js');
const { zones, xpFor } = await old('realm.js');
// The same dice in every run.
let dice = 20;
Math.random = () => ((dice = (Math.imul(dice, 1664525) + 1013904223) >>> 0), dice / 4294967296);

function play(name, race, job, seed, woman) {
  const p = newHero(name, race, job, seed, ...(woman === undefined ? [] : [woman])),
    save = () => store(p, { snapshot: g.snapshot() }),
    g = new Realm(p, { talk() {}, say() {}, error() {}, blow() {}, sound() {}, save });
  g.snapshot = () => (g.flight ? { ...p, ...g.flight.end } : p);
  const wait = (seconds) => {
    g.protection = g.time + 90;
    for (let i = 0; i < seconds * 20; i++) g.tick(0.05, { forward: 0, side: 0 });
  };
  const at = (e, dx = 1.5) => Object.assign(p, { x: e.x + dx, z: e.z });
  const act = {
    g,
    p,
    wait,
    // Experience as quests and foes would give it, one level after the other.
    grow(level, share = 0.4) {
      while (p.level < level) g.xp(xpFor(p.level) - p.xp);
      if (level < 20) g.xp(Math.floor(xpFor(level) * share));
    },
    // Take on, finish and hand in the quests of these lands.
    quests(...lands) {
      for (let round = 0; round < 6; round++)
        for (const q of g.jobs) {
          if (!lands.includes(q.zone) || p.quests[q.id] === -2) continue;
          if (p.quests[q.id] === -1) (at(q.giver), g.quest(q));
          if (p.quests[q.id] < 0) continue;
          if (q.kind === 'goods') q.goods === 'fish' ? (p.fish += q.need) : (p.mats[q.goods] += q.need);
          else p.quests[q.id] = q.need;
          if (p.bag.length > 34) p.bag.splice(4, 6);
          at(q.receiver ?? q.giver);
          g.quest(q);
        }
    },
    begin: (id, have) => (at(g.jobs[id].giver), g.quest(g.jobs[id]), have && (p.quests[id] = have)),
    // Walk up to things and use them.
    collect(kind, many, land) {
      for (const e of g.entities.filter(
        (e) => e.kind === kind && e.zone === land && g.live(e),
      ).slice(0, many)) {
        g.clear();
        at(e, 1);
        g.collect(e);
        wait(1.6);
      }
    },
    bond(pet) {
      // Not every land has every spirit.
      const e = g.entities.find((x) => x.kind === 'wild' && x.pet === pet);
      if (!e) return;
      p.fish++;
      at(e);
      g.collect(e);
    },
    dress(list) {
      for (const item of list) {
        g.loot(item);
        g.equip(p.bag.length - 1);
      }
    },
    learn(rows) {
      for (const [tree, row, times] of rows) for (let n = 0; n < times; n++) g.learn(tree, row);
    },
    fill(make) {
      while (p.bag.length < 40) g.loot(make(p.bag.length));
    },
    stand: (land, dx = 3, dz = 4) => Object.assign(p, { x: zones[land].x + dx, z: zones[land].z + dz }),
    walk(points) {
      for (const [x, z] of points) (Object.assign(p, { x, z }), wait(0.2));
    },
    fall() {
      g.die();
      p.hp = 1;
    },
  };
  return act;
}
// One suit of gear: s slot, l level, q quality, a affix.
const suit = (l, q, job, a = 3) =>
  Array.from(
    { length: 10 },
    (_, s) => ({ s, l, q, a: q > 1 ? a : 0, ...(s === 4 ? { w: job } : { j: job }) }),
  );
const bare = (l, q, job, a = 3) => suit(l, q, job, a).map(({ j, ...item }) => item);
const named = (...ids) => ids.map((u) => ({ u }));

const waves = {
  v1: {
    '01-human-warrior-beginner': () => play('Rowan', 0, 0, 101).p,
    '02-elf-hunter-ochre-mill'() {
      const a = play('Sylwyn', 1, 1, 102);
      a.quests(0);
      a.collect('chest', 2, 0);
      a.grow(8);
      a.bond(2);
      a.begin(3, 2);
      a.g.equip(a.p.bag.findIndex((n) => n % 4 === 1));
      a.stand(1);
      return a.p;
    },
    '03-orc-mage-dead'() {
      const a = play('Gorrak', 2, 2, 103);
      a.quests(0, 1);
      a.grow(11, 0.8);
      a.stand(3, 40, -30);
      a.fall();
      return a.p;
    },
    '04-dwarf-cleric-master'() {
      const a = play('Brunhild Oath-Ax', 3, 3, 104);
      a.quests(0, 1, 2, 3, 4, 5);
      for (const land of [0, 1, 2, 3, 4, 5]) a.collect('chest', 3, land);
      a.grow(20);
      for (const n of [76, 77, 78, 79]) (a.g.loot(n), a.g.equip(a.p.bag.length - 1));
      a.fill((n) => n * 2 - 1);
      Object.assign(
        a.p,
        { coin: 250000, fishing: 100, fish: 312, potions: 48, stable: [0, 1, 2], mount: 2, hearth: 5 },
      );
      a.stand(5);
      return a.p;
    },
    '05-human-mage-riding'() {
      const a = play("Ael D'or", 0, 2, 105);
      a.quests(0, 1);
      a.grow(9, 0.95);
      Object.assign(a.p, { hearth: 2, stable: [0, 1], mount: 1 });
      a.stand(2, -30, 2);
      a.g.cast(4);
      return a.p;
    },
  },
  v2: {
    '06-elf-warrior-beginner': () => play('Thalen', 1, 0, 206).p,
    '07-orc-hunter-barrow'() {
      const a = play('Ushka', 2, 1, 207);
      a.quests(0);
      a.grow(8);
      a.dress(bare(7, 2, 1));
      a.bond(1);
      a.learn([[0, 0, 3], [0, 1, 2]]);
      a.g.enter(6);
      a.wait(1);
      return a.p;
    },
    '08-dwarf-mage-forge'() {
      const a = play('Odrin', 3, 2, 208);
      a.quests(0, 1, 2);
      a.grow(14, 0.2);
      a.dress([...bare(12, 3, 2, 5), ...named('barkhide', 'lantern')]);
      a.learn([[1, 0, 3], [1, 1, 3], [0, 0, 2]]);
      a.collect('ore', 3, 2);
      a.g.enter(7);
      return a.p;
    },
    '09-human-cleric-throne'() {
      const a = play('Marla', 0, 3, 209);
      a.quests(0, 1, 2, 3, 4);
      a.grow(20);
      a.dress([...bare(19, 3, 3, 2), ...named('rime', 'icevein', 'aurora', 'wyrmmace')]);
      a.learn([[1, 0, 3], [1, 1, 3], [1, 2, 3], [0, 0, 3], [0, 1, 2]]);
      a.g.enter(8);
      a.walk([[1600, -20], [1600, -44]]);
      return a.p;
    },
    '10-orc-cleric-dead-below'() {
      const a = play('Zugra', 2, 3, 210);
      a.quests(0);
      a.grow(7);
      a.dress(bare(6, 1, 3));
      a.g.enter(6);
      a.walk([[1000, -30], [1004, -40]]);
      a.fall();
      return a.p;
    },
    '11-human-hunter-rich'() {
      const a = play('Corwyn', 0, 1, 211);
      a.quests(0, 1, 2, 3, 4, 5);
      for (const land of [0, 1, 2, 3, 4, 5]) a.collect('chest', 3, land);
      a.grow(20);
      for (const pet of [1, 2, 3, 4]) a.bond(pet);
      a.dress([...bare(20, 3, 1), ...named('wyrmeye', 'wyrmbow', 'umbra')]);
      a.learn([[0, 0, 3], [0, 1, 3], [0, 2, 3], [0, 3, 3]]);
      a.fill((n) => ({ s: n % 10, l: 20, q: n % 4, a: n % 7, ...(n % 10 === 4 ? { w: n % 4 } : {}) }));
      Object.assign(a.p, { coin: 123456789, stable: [0, 1, 2], mount: 1, rested: 900 });
      Object.assign(
        a.p.tally,
        { kills: 4821, rares: 9, hollowking: 3, forgelord: 2, paleking: 1, vyrnath: 1, party: 12 },
      );
      a.stand(4);
      a.g.checkFeats();
      return a.p;
    },
    '12-dwarf-warrior-maker'() {
      const a = play('Dagny', 3, 0, 212);
      a.quests(0, 1);
      a.grow(12);
      for (const k in a.p.mats) a.p.mats[k] = 60;
      Object.assign(a.p.skill, { smithing: 60, alchemy: 60, cooking: 34, mining: 71, herbalism: 55 });
      for (const [role, ids] of [
        ['Blacksmith', ['arm3', 'mail3', 'ring3', 'arm4']],
        ['Herbalist', ['stone1', 'fury1', 'fury2']],
        ['Innkeeper', ['bread1', 'feast1']],
      ]) {
        a.p.fish += 4;
        const e = a.g.entities.find((x) => x.role === role);
        Object.assign(a.p, { x: e.x + 1, z: e.z });
        for (const id of ids) a.g.craft(id);
      }
      a.g.equip(a.p.bag.length - 1);
      a.g.checkFeats();
      return a.p;
    },
    '13-elf-mage-highrest'() {
      const a = play('Merriel', 1, 2, 213);
      a.quests(0, 1, 2, 3);
      a.grow(16);
      a.dress(bare(15, 2, 2, 5));
      a.collect('herb', 4, 5);
      Object.assign(a.p, { hearth: 5, hour: 22.25 });
      a.stand(5, 6, 3);
      return a.p;
    },
    '14-orc-warrior-reedwatch'() {
      const a = play('Kragh', 2, 0, 214);
      a.quests(0, 1);
      a.grow(9);
      a.dress(bare(8, 2, 0, 1));
      a.begin(6, 1);
      a.stand(2);
      a.g.fishing = null;
      return a.p;
    },
  },
  // Version 2 as it was after heroes could be of either sex and the chart, wear and weariness had come.
  v2c: {
    '15-human-warrior-beginner': () => play('Astrid', 0, 0, 315, true).p,
    '16-elf-cleric-ash-march'() {
      const a = play('Aelric', 1, 3, 316, false);
      a.quests(0, 1, 2);
      a.grow(12);
      a.dress(suit(11, 2, 3, 2));
      a.p.worn[0].d = 37;
      a.p.worn[4].d = 100;
      a.p.chart = chart(
        [[0, 0], [60, 0], [120, 4], [180, 0], [270, 0], [360, 0], [360, -90], [360, -180]],
        [0, 3],
      );
      Object.assign(a.p, { weary: 412, hearth: 3 });
      a.stand(3);
      return a.p;
    },
    '17-orc-mage-forge'() {
      const a = play('Yazga', 2, 2, 317, true);
      a.quests(0, 1, 2);
      a.grow(13, 0.7);
      a.dress([...suit(12, 3, 2, 5), { u: 'slagstep', j: 2 }]);
      a.p.chart = chart([[0, 0], [90, 0], [180, 0], [270, 0], [360, 0], [360, -90]], [5]);
      a.g.enter(7);
      return a.p;
    },
    '18-dwarf-hunter-master'() {
      const a = play('Hilda', 3, 1, 318, true);
      a.quests(0, 1, 2, 3, 4, 5);
      for (const land of [0, 1, 2, 3, 4, 5]) a.collect('chest', 3, land);
      a.grow(20);
      for (const pet of [1, 2, 3, 4]) a.bond(pet);
      a.dress([...suit(20, 3, 1), { u: 'wyrmbow' }, { u: 'umbra', j: 1 }]);
      a.learn([[0, 0, 3], [0, 1, 3], [0, 2, 3], [0, 3, 2]]);
      a.fill(
        (n) => ({ s: n % 10, l: 22, q: 3, a: 1 + (n % 6), ...(n % 10 === 4 ? { w: 1 } : { j: n % 4 }) }),
      );
      a.p.pets = [10, 4, 10, 1, 7];
      const all = [];
      for (let x = -80; x < 450; x += 30) for (let z = -260; z < 90; z += 30) all.push([x, z]);
      a.p.chart = chart(all, [0, 1, 2, 3, 4, 5]);
      for (const k in a.p.mats) a.p.mats[k] = 200;
      Object.assign(a.p, { coin: 5230017, stable: [0, 2], mount: 2, hearth: 4, hour: 5.5 });
      Object.assign(
        a.p.tally,
        { kills: 12044, rares: 31, hollowking: 8, forgelord: 6, paleking: 5, vyrnath: 2, party: 40 },
      );
      a.stand(4);
      a.g.checkFeats();
      return a.p;
    },
    '19-elf-hunter-in-flight'() {
      const a = play('Ivo', 1, 1, 319, false);
      a.quests(0);
      a.grow(6);
      a.p.chart = chart([[0, 0], [90, 0], [180, 0]], []);
      const e = a.g.entities.find((x) => x.role === 'Flight trainer' && x.zone === 0);
      Object.assign(a.p, { x: e.x + 1, z: e.z });
      a.g.fly(1);
      a.wait(2);
      return a.g.snapshot();
    },
    '20-human-cleric-dead'() {
      const a = play('Wenna', 0, 3, 320, true);
      a.quests(0, 1);
      a.grow(6, 0.1);
      a.dress(suit(5, 2, 3, 1));
      a.p.chart = chart([[0, 0], [40, 40], [120, 0], [180, 0]], []);
      a.stand(1, 50, 40);
      a.fall();
      return a.p;
    },
  },
};
const { uncover, find } = wave === 'v2c' ? await old('discovery.js') : {};
const chart = (walked, tales) => tales.reduce(find, walked.reduce((c, [x, z]) => uncover(c, x, z), ''));

for (const [name, make] of Object.entries(waves[wave])) {
  shelf.clear();
  const p = make();
  // Once through the old store, as every four seconds of the old game, and out through the old button.
  store(p);
  if (roster().length !== 1) throw Error(name + ' would not have loaded in his own day');
  download(JSON.parse(shelf.get('embervale.heroes.1')).find((x) => x.seed === p.seed) ?? p);
  const text = await written.text();
  writeFileSync(new URL('./' + name + '.json', import.meta.url), text + '\n');
  const done = p.quests.filter((q) => q === -2).length;
  console.log(name.padEnd(30), 'version', p.version, 'level', p.level, p.corpse ? 'dead' : '');
  console.log('  at', Math.round(p.x), Math.round(p.z), 'bag', p.bag.length, 'quests', done);
}
