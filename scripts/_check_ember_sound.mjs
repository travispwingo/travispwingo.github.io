// Run with Node. The music, the calls and the small sounds of Embervale, read and made without a browser.
import assert from 'node:assert/strict';
import { resonance } from '../embervale/resonance.js';
import { orchestra } from '../embervale/orchestra.js';
import { notation } from '../embervale/notation.js';
import { airs } from '../embervale/airs.js';
import { rambles } from '../embervale/rambles.js';
import { hymns } from '../embervale/hymns.js';
import { fanfares } from '../embervale/fanfares.js';
import { minstrels, repertoire } from '../embervale/minstrel.js';
import { voices } from '../embervale/voices.js';
import { foley } from '../embervale/foley.js';
import { spellsong } from '../embervale/spellsong.js';
import { wildlife } from '../embervale/wildlife.js';
import { voiceOf } from '../embervale/nearby.js';
import { species } from '../embervale/bestiary.js';
import { zones } from '../embervale/realm.js';

const K = resonance(44100),
  { struck } = orchestra(K),
  { read } = notation({ ...K, isStruck: (desk) => desk in struck || desk === 'cymbal' });

// The share of a tune's time that lies a semitone away from a note that somebody else is holding.
function clash(score) {
  let sung = 0,
    sour = 0;
  for (let t = 0.5; t < score.length; t += 0.1) {
    const now = score.lines
      .map(({ part, notes }) => ({ part, n: notes.find((x) => x.t + 0.09 <= t && x.t + x.d >= t)?.n }))
      .filter((x) => x.n);
    const tune = now.filter((x) => x.part === 'solo'),
      held = now.filter((x) => x.part !== 'solo');
    if (!tune.length || !held.length) continue;
    sung++;
    if (tune.some((a) => held.some((b) => [1, 11].includes((((a.n - b.n) % 12) + 12) % 12)))) sour++;
  }
  return sour / Math.max(1, sung);
}
const places = [{ name: 'tavern' }, ...['spirit', 'crypt', 'forge', 'throne'].map((name) => ({ name }))];
for (const [i, name] of Object.keys(airs).filter((n) => !n.endsWith('Night')).entries())
  places.push({ name, zone: i }, { name: name + 'Night', zone: i }, { name: 'town', zone: i });
assert.equal(places.length, 5 + 18, 'Six lands, each with a day, a night and a town');
for (const place of places)
  for (const [title, make] of repertoire(place)) {
    const score = read(make()),
      share = clash(score);
    assert(score.length > 60, title + ' in ' + place.name + ' is over too soon');
    assert(share < 0.08, title + ' in ' + place.name + ' rubs against its own chords: ' + Math.round(share * 100) + '%');
  }
for (const land of Object.keys(airs)) if (!land.endsWith('Night')) assert(rambles[land + 'Road'], land + ' has one tune only');
console.log('Every piece of ' + places.length + ' places can be read, and no tune rubs against its chords');

// Two hours in one land, by day and by night, with a stage that only takes notes.
function evening(zone, { playing = true, hours = 1, then } = {}) {
  let t = 0;
  const begun = [],
    waiting = [],
    live = new Map(),
    gains = [];
  const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} };
  const stage = {
    rate: 100, now: () => t, indoors: () => false, schedule() {},
    gain: (apart) => (gains.push(!!apart), { gain: param, disconnect() {} }),
    ask(q) {
      if (q.piece) {
        const score = read(q.piece);
        live.set(q.play, { left: score.length });
        begun.push({ t, tunes: q.piece.tunes, apart: gains.at(-1) });
        waiting.push({ play: q.play, bar: score.bar });
      } else if (q.more !== undefined && live.has(q.more)) {
        const one = live.get(q.more);
        one.left -= q.seconds;
        const quiet = new Float32Array(Math.round(q.seconds * 100));
        waiting.push({ more: q.more, left: quiet, right: quiet, over: one.left <= 0 });
      } else if (q.stop) live.delete(q.stop);
    },
  };
  const band = minstrels(stage),
    g = { p: { x: zones[zone].x + 40, z: zones[zone].z - 45 }, zone: zones[zone], entities: [], night: false, time: 0 };
  for (; t < hours * 3600; t += 0.12) {
    g.night = t > hours * 1800;
    g.time = t;
    if (then?.at < t) {
      then.call(band);
      then = null;
    }
    band.tick(g, playing);
    while (waiting.length) band.hear(waiting.shift());
  }
  return begun;
}
for (const zone of [0, 1, 2, 3, 4, 5]) {
  const begun = evening(zone);
  assert(begun.length >= 10, 'The band of ' + zones[zone].name + ' went home');
  for (let i = 1; i < begun.length; i++)
    assert.notEqual(begun[i].tunes, begun[i - 1].tunes, 'The same tune twice running in ' + zones[zone].name);
  const tunes = new Set(begun.map((b) => b.tunes));
  assert(tunes.size >= 3, zones[zone].name + ' knows too few tunes');
}
console.log('No tune is played twice running in any land');

// Good news arrives even when the music is off. Everything else is silent then.
for (const name of ['level', 'quest', 'revive', 'accept']) {
  const begun = evening(0, { playing: false, hours: 0.01, then: { at: 5, call: (band) => band.call(name) } });
  assert.equal(begun.length, 1, 'Only the call is heard when the music is off');
  assert.equal(begun[0].tunes, fanfares[name].tunes);
  assert(begun[0].apart, name + ' has to be heard with the music off');
}
console.log('Calls for the hero are heard without music');

// Every creature can greet, strike, cry and die, and every small sound is whole.
const recipes = { ...voices(K), ...foley(K), ...spellsong(K), ...wildlife(K) };
const families = new Set(Object.keys(species).map((kind) => voiceOf(kind)?.family).filter(Boolean));
for (const family of families)
  for (const call of ['notice', 'attack', 'wound', 'death'])
    assert(recipes['voice.' + family + '.' + call]?.takes >= 3, family + ' has no ' + call);
for (const [name, { long, level, make, round }] of Object.entries(recipes)) {
  if (round) continue;
  const roll = K.chance(name.length * 7919),
    out = new Float32Array(Math.ceil((long + 0.05) * 44100));
  make(out, (low, high) => low + (high - low) * roll());
  const most = K.finish(out, level).reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  assert(most > 0.01 && most <= 1, name + ' is silent or too loud: ' + most);
}
console.log('Checked ' + Object.keys(recipes).length + ' sounds and the voices of ' + families.size + ' families');
