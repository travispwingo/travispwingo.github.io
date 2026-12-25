import { airs } from './airs.js';
import { rambles } from './rambles.js';
import { hymns } from './hymns.js';
import { fanfares } from './fanfares.js';

// Who plays what, and when. A piece is played once, and then the minstrels rest for a minute or two while the land is
// heard by itself. A new place brings its own music; a boar brings none. Every place has several pieces that take
// turns, so that nobody hears the same tune twice running.
const lands = ['hearthvale', 'amberwood', 'mistfen', 'ashmarch', 'violet', 'frostcrown'];
const depths = { crypt: 'crypt', forge: 'forge', ice: 'throne' };
// Every town has the same tune and other musicians: who sings, who answers, and how high they tune.
const bands = [
  { key: 5 },
  { key: 3, voices: { oboe: 'fiddle', lute: 'dulcimer' } },
  { key: 1, voices: { oboe: 'whistle', lute: 'harp' } },
  { key: 0, voices: { oboe: 'gamba', clarinet: 'anglais' }, low: true },
  { key: 7, voices: { oboe: 'flute', lute: 'harp', clarinet: 'oboe' } },
  { key: 2, voices: { oboe: 'horns', lute: 'dulcimer' }, low: true },
];
const all = { ...airs, ...hymns, ...fanfares };
// Hand the parts of a piece to other players. `change` may rewrite what somebody is asked to play.
function reseat(piece, voices = {}, change = (desk, words) => words) {
  const seat = ([desk, words]) => [voices[desk] || desk, change(desk, words)];
  const form = piece.form.map((section) => ({
    ...section,
    play: Object.fromEntries(Object.entries(section.play).map(seat)),
  }));
  return { ...piece, form };
}
export function arranged(zone) {
  const { key, voices, low } = bands[zone];
  // Deep instruments take the tune an octave down. Whoever went along below them now doubles them above.
  const deeper = (desk, words) =>
    desk === 'oboe'
      ? words.replace(/^(\w+)( 0)?/, '$1 -12')
      : desk === 'clarinet'
        ? words.replace(/^with (\w+) .*/, '$1 0 .45')
        : words;
  return { ...reseat(hymns.town, voices, low ? deeper : undefined), key };
}
// When a land's piece returns, neighbours in the band have changed chairs.
const chairs = { flute: 'whistle', whistle: 'flute', oboe: 'clarinet', clarinet: 'oboe' };
export const again = (name) => reseat(airs[name], chairs);
// What was walked to by day is remembered by night: the same tunes, slower and lower, for harp, one voice and a few
// bows.
export function nocturne(name) {
  const { key, time, bpm, scale, tunes, chords } = rambles[name],
    harp = time === 3 ? 'fig 024542 2 ' : 'fig 02454542 2 ',
    seldom = time === 3 ? 'fig 0.2... 2 ' : 'fig 0...4... 2 ';
  const form = [
    { chords: 'open', level: [0.26, 0.34], play: { harp: harp + '.8', hush: 'pad 2 .6', basses: 'long .5' } },
    { chords: 'a', level: [0.36, 0.44], play: { anglais: 'A -12 1', harp: harp + '.66', low: 'pad 2 .5' } },
    { chords: 'b', level: [0.42, 0.6], play: { violins: 'B 0 .9', hush: 'pad 3 .65', cellos: 'guide .7',
      harp: harp + '.66', basses: 'long .65' } },
    { chords: 'a', level: [0.54, 0.4], play: { gamba: 'A -12 1.1', hush: 'pad 2 .6', celesta: seldom + '.45',
      basses: 'long .6' } },
    { chords: 'open', level: [0.3, 0.14], slow: 0.6,
      play: { harp: harp + '.8', hush: 'pad 3 .65', celesta: seldom + '.5', basses: 'long .5' } },
  ];
  return { key: key - 2, time, bpm: bpm * 0.72, room: 'chapel', wet: 0.6, level: 0.5, scale, tunes, chords,
    form };
}
// At the inn they play whatever is sung outside, faster, and sitting closer together.
export function atTheInn(name) {
  const piece = rambles[name],
    seats = { oboe: 'whistle', violins: 'fiddle', violas: 'clarinet', cellos: 'gamba', flute: 'whistle',
      harp: 'dulcimer' };
  const form = piece.form.map(({ level, play, ...rest }) => {
    // Nobody brings horns, kettledrums or a string orchestra into a taproom.
    const few = Object.entries(play).filter(([desk]) => !'horns seconds strings basses timpani cymbal'.includes(desk));
    return { ...rest, level: 0.62, play: { frame: 'beat x..o.o.. 2 .5', ...Object.fromEntries(few) } };
  });
  return { ...reseat({ ...piece, form }, seats), key: piece.key + 5, bpm: piece.bpm * 1.12, room: 'tavern',
    wet: 0.4 };
}
// The pieces of a place in the order of their turns, each with the name of its tune.
export function repertoire({ name, zone }) {
  const road = (z, make) => ['road' + z, make];
  if (name === 'tavern') return [['tavern', () => hymns.tavern], road(0, () => atTheInn('hearthvaleRoad'))];
  if (zone === undefined) return [[name, () => all[name]]];
  const day = lands[zone] + 'Road';
  if (name === 'town') return [['town', () => arranged(zone)], road(zone, () => rambles[day])];
  const night = name.endsWith('Night'),
    other = road(zone, () => (night ? nocturne(day) : rambles[day]));
  return [[name, () => airs[name]], other, [name, () => again(name)], other];
}

// `stage` offers { rate, now(), ask(message), gain(apart), schedule(left, right, when, gain), indoors() }.
export function minstrels(stage) {
  const AHEAD = 4;
  let count = 0,
    current = null,
    place = '',
    since = 0,
    rest = 0,
    fight = null;
  const streams = new Map(),
    heard = new Map(), // when each place last had music
    turns = {}; // and whose turn it is there
  let tune = ''; // the last one that was played
  // Begin a piece. Its sound arrives in stretches that are laid end to end.
  function start(name, piece, { fade = 0.02, apart = false } = {}) {
    const id = ++count,
      stream = { id, name, apart, gain: stage.gain(apart), next: 0, waiting: 0, ends: Infinity, bar: 0 };
    stream.gain.gain.setValueAtTime(0, stage.now());
    stream.gain.gain.linearRampToValueAtTime(1, stage.now() + fade);
    streams.set(id, stream);
    stage.ask({ play: id, piece });
    // The first stretch is short, so that it comes at once.
    request(stream, 0.4);
    return stream;
  }
  function request(stream, seconds = 1) {
    stream.waiting++;
    stage.ask({ more: stream.id, seconds });
  }
  function end(stream, seconds) {
    if (!stream || stream.ends < Infinity) return;
    const t = stage.now();
    stream.ends = t + seconds;
    stream.gain.gain.cancelScheduledValues(t);
    stream.gain.gain.setTargetAtTime(0, t, seconds / 4);
    stage.ask({ stop: stream.id });
  }
  function hear(data) {
    const stream = streams.get(data.play ?? data.more);
    if (!stream) return;
    if (data.play) {
      stream.bar = data.bar;
      return;
    }
    stream.waiting--;
    if (stream.ends < Infinity) return;
    const t = stage.now();
    // Stretches start on whole samples, so that no seam can be heard.
    if (stream.next < t + 0.02) stream.next = Math.ceil((t + 0.05) * stage.rate) / stage.rate;
    stream.first ??= stream.next;
    stage.schedule(data.left, data.right, stream.next, stream.gain);
    stream.next += data.left.length / stage.rate;
    if (data.over) stream.ends = stream.next;
  }
  // Which piece belongs here? Names with a bar in front of them must be obeyed at once.
  function wish(g) {
    if (!g) return { name: 'town', key: 'title' };
    if (g.p.corpse) return { name: 'spirit', key: 'spirit', now: true };
    if (g.dungeon) return { name: depths[g.dungeon.theme], key: 'depth' + g.dungeon.id };
    const zone = g.zone.like,
      far = Math.hypot(g.p.x - g.zone.x, g.p.z - g.zone.z) - (g.zone.number === undefined ? 0 : 20);
    if (g.flight) return { name: lands[zone] + (g.night ? 'Night' : ''), key: 'sky', zone };
    if (stage.indoors(g)) return { name: 'tavern', key: 'tavern' };
    if (far < 27 && !g.night) return { name: 'town', key: 'town' + zone, zone };
    return { name: lands[zone] + (g.night ? 'Night' : ''), key: 'land' + zone, zone };
  }
  // Only champions, captains and worse have music of their own.
  function duel(g) {
    if (!g || g.p.corpse) return null;
    let found = null;
    for (const e of g.around) {
      if (e.kind !== 'enemy' || !e.engaged || e.hp <= 0) continue;
      if (e.rank === 'boss' || e.rank === 'world') return { name: 'boss', e };
      if (e.rank === 'elite' || e.rank === 'rare') found = { name: 'battle', e };
    }
    return found;
  }
  function tick(g, playing) {
    const t = stage.now();
    for (const [id, s] of streams) {
      if (t > s.ends + 0.1) {
        s.gain.disconnect();
        streams.delete(id);
        if (s === current) {
          current = null;
          // One to two minutes of wind and birds before anybody plays again.
          rest = t + (s.name === 'tavern' ? 12 : s.name === 'town' && !g ? 6 : 60 + Math.random() * 60);
        }
      } else if (s.ends === Infinity && s.next + s.waiting - t < AHEAD && s.waiting < 3) request(s);
    }
    if (!playing) {
      // Silence was asked for: leave the stage until it is wanted again.
      for (const s of streams.values()) if (!s.apart) end(s, 0.3);
      place = '';
      rest = 0;
      fight = null;
      return;
    }
    const foe = duel(g);
    if (foe && fight?.name !== 'boss' && fight?.name !== foe.name) {
      end(current, 1);
      if (fight) end(fight.stream, 1);
      fight = { ...foe, stream: start(foe.name, fanfares[foe.name], { fade: 0.4 }), calm: 0 };
      current = null;
      return;
    }
    if (fight) {
      if (foe) Object.assign(fight, { e: foe.e, calm: 0 });
      else fight.calm ||= t;
      // It is over when it has been over for a moment.
      if (!fight.calm || t - fight.calm < (g?.p.corpse ? 0.1 : 0.7)) return;
      // A champion who ran home was not beaten.
      const won = g && !g.p.corpse && fight.e.hp <= 0;
      finale(fight.stream, won);
      fight = null;
      rest = t + 14;
      place = '';
      since = t;
      return;
    }
    const want = wish(g);
    if (want.key !== place) {
      if (!since) since = t;
      // Crossing a border and coming straight back changes nothing.
      if (place && !want.now && t - since < 5) return;
      place = want.key;
      since = 0;
      if (current && current.name === want.name && current.zone === want.zone) return;
      end(current, want.now ? 1.5 : 3.5);
      const pause = current ? (want.now ? 1.2 : 2.6) : 0.6;
      current = null;
      // The land's piece begins on arrival, unless the same tune has just been heard.
      rest = Math.max(t + pause, heard.get(want.name) === undefined ? 0 : heard.get(want.name) + 40);
    } else since = 0;
    if (!current && t >= rest) {
      const book = repertoire(want),
        id = want.name + (want.zone ?? '');
      let turn = turns[id] || 0;
      // The tune that was heard last, here or next door, lets the others go first.
      while (book.length > 1 && book[turn % book.length][0] === tune) turn++;
      turns[id] = turn + 1;
      const [title, make] = book[turn % book.length];
      tune = title;
      current = start(want.name, make());
      current.zone = want.zone;
      heard.set(want.name, t);
    }
  }
  // The fight's last bar is finished before the closing chord answers it.
  function finale(stream, won) {
    const t = stage.now(),
      bar = stream.bar || 2,
      wait = won && stream.first ? bar - ((t - stream.first) % bar) : 0;
    if (!won) return end(stream, 2.5);
    stream.ends = t + wait + 0.9;
    stream.gain.gain.setTargetAtTime(0, t + wait, 0.16);
    stage.ask({ stop: stream.id });
    call('triumph', wait);
  }
  // A short call for a great moment. The land's music steps back while it sounds. News of the hero must arrive even
  // when the minstrels have been sent home, so those calls stand `apart` and belong to the effects.
  const news = ['level', 'quest', 'revive', 'accept'];
  function call(name, wait = 0) {
    const piece = fanfares[name];
    if (!piece) return;
    const stream = start(name, piece, { apart: news.includes(name) }),
      t = stage.now();
    if (wait) stream.next = t + wait;
    stream.gain.gain.cancelScheduledValues(t);
    stream.gain.gain.setValueAtTime(1, t);
    const other = current || fight?.stream;
    if (other && name !== 'accept') {
      other.gain.gain.cancelScheduledValues(t);
      other.gain.gain.setTargetAtTime(0.16, t, 0.09);
      other.gain.gain.setTargetAtTime(1, t + 60 / piece.bpm * piece.time * 2.6, 1.1);
    }
  }
  return { tick, hear, call, get playing() { return (fight?.stream || current)?.name || ''; } };
}
