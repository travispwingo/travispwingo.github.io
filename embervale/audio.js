import { contact } from './motion.js';
import { groundAt } from './relief.js';
import { usually } from './builds.js';
import { openChamber } from './chamber.js';
import { minstrels } from './minstrel.js';
import { surroundings, voiceOf, familiesOf } from './nearby.js';

// The mixing desk. Everything you hear is synthesized by the game itself: no recordings, no downloads. The
// chamber makes the sounds in a worker, minstrel.js decides who plays, nearby.js listens to the land, and here
// every sound gets its place: left or right of the lens, near or far, in the open or under a vault. Three sliders
// lead into one limiter, so that nothing can ever clip.
export const levels = { Music: 38, Effects: 60, Ambience: 60 };
for (const key in levels) {
  try {
    const saved = localStorage.getItem('embervale.volume.' + key);
    if (saved !== null) levels[key] = Math.min(100, Math.max(0, Number(saved) || 0));
  } catch {
    // A private window keeps the defaults.
  }
}
let ctx,
  ask,
  buses,
  vault,
  music,
  land,
  realm = null;
export function volume(key, value) {
  levels[key] = Number(value);
  try {
    localStorage.setItem('embervale.volume.' + key, value);
  } catch {
    // It still holds for this visit.
  }
  if (!ctx) return;
  for (const bus of [buses[key], buses[key].echo]) bus?.gain.setTargetAtTime(levels[key] / 100,
    ctx.currentTime, 0.04);
}

// ——— The shelf of finished sounds ———
// Sounds are made when they are first wanted, or a little before. The ones unheard for longest are put away.
const shelf = new Map();
let takes = {},
  weight = 0;
const most = 5.5e6; // samples, about 22 MB
function fetch(name, take, urgent, then) {
  const key = name + '/' + take,
    kept = shelf.get(key);
  if (kept) {
    if (kept.buffer) {
      shelf.delete(key);
      shelf.set(key, kept);
    } else if (then) kept.then = then;
    return kept.buffer;
  }
  shelf.set(key, { then });
  ask({ sound: name, take, urgent });
  return null;
}
function shelve({ sound: name, take, data }) {
  const entry = shelf.get(name + '/' + take);
  if (!entry) return;
  entry.buffer = ctx.createBuffer(1, data.length, ctx.sampleRate);
  entry.buffer.copyToChannel(data, 0);
  weight += data.length;
  entry.then?.(entry.buffer);
  entry.then = null;
  for (const [key, old] of shelf) {
    if (weight < most) break;
    // Rounds are playing all the time, and their loops hold on to them anyway.
    if (!old.buffer || old === entry || key.startsWith('round.')) continue;
    weight -= old.buffer.length;
    shelf.delete(key);
  }
}
const stock = (names) => names.forEach((name) => {
  for (let take = 0; take < takes[name]; take++) fetch(name, take);
});

// ——— Placing a sound ———
const { hypot, sin, cos, max, min, random } = Math;
// Where something is, seen from the lens: its side from -1 to 1, its strength, how the air has dulled it and how much
// of it is echo.
function place(at) {
  if (!realm || !at) return { pan: 0, gain: 1, dull: 0, ring: 0 };
  const x = at.x - realm.p.x,
    z = at.z - realm.p.z,
    d = hypot(x, z),
    side = x * cos(realm.yaw) + z * sin(realm.yaw);
  return {
    // What is close by stays near the middle: a duel should not jump from ear to ear.
    pan: (side / max(d, 1)) * 0.78 * min(1, d / 6),
    gain: d > 48 ? 0 : (1 / (1 + max(0, d - 2.5) / 8)) * min(1, (48 - d) / 12),
    // Air swallows the bright end first: a blow twelve metres off is still crisp, one across a field is a thud.
    dull: d < 12 ? 0 : max(900, 9000 * 2 ** ((12 - d) / 9)),
    // And the further away, the more of what arrives has been round the hills.
    ring: d < 8 ? 0 : min(0.75, (d - 8) * 0.026),
  };
}
let voicesNow = 0;
const lastTake = {};
// Play one of the versions of a sound, never the same twice in a row. Answers a handle that can end it early.
function play(name, options = {}) {
  const { at, level = 1, bus = buses.Effects, echo = 0.16, pan = 0, pitch = 1, wander = 0.04, wait = 0,
    dull = 0 } = options;
  const count = takes[name];
  if (!count || (voicesNow > 30 && level < 1)) return null;
  const spot = place(at);
  if (!spot.gain) return null;
  let take = Math.floor(random() * count);
  if (take === lastTake[name]) take = (take + 1) % count;
  lastTake[name] = take;
  const when = ctx.currentTime + wait,
    handle = {};
  const go = (buffer) => {
    // A sound that was made too late is better left out.
    if (handle.over || ctx.currentTime > when + 0.16) return;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      side = ctx.createStereoPanner();
    source.buffer = buffer;
    source.playbackRate.value = pitch * (1 + (random() * 2 - 1) * wander);
    gain.gain.value = level * spot.gain;
    side.pan.value = max(-1, min(1, spot.pan + pan));
    const air = dull || spot.dull;
    if (air) {
      const far = ctx.createBiquadFilter();
      far.type = 'lowpass';
      far.frequency.value = air;
      far.Q.value = 0.5;
      source.connect(far).connect(gain);
    } else source.connect(gain);
    gain.connect(side).connect(bus);
    const ring = ctx.createGain();
    ring.gain.value = echo + spot.ring;
    side.connect(ring).connect(bus.echo);
    voicesNow++;
    source.onended = () => {
      voicesNow--;
      side.disconnect();
      ring.disconnect();
    };
    source.start(max(when, ctx.currentTime));
    Object.assign(handle, { source, gain });
  };
  const ready = fetch(name, take, true, go);
  if (ready) go(ready);
  return handle;
}
function silence(handle, slow = 0.06) {
  if (!handle) return;
  handle.over = true;
  if (!handle.source) return;
  handle.gain.gain.setTargetAtTime(0, ctx.currentTime, slow);
  handle.source.stop(ctx.currentTime + slow * 6);
}

// ——— What the game calls ———
const schools = { heal: 'life', ward: 'light' };
const schoolOf = (info) => {
  const shown = realm?.time - realm?.shown?.at < 0.6 ? realm.shown.school : '';
  return info?.school || realm?.casting?.school || shown || (realm?.p.job >= 2 ? 'arcane' : 'steel');
};
const known = (moment, school) => {
  const name = moment + '.' + school;
  return takes[name] ? name : moment + '.' + (schools[school] || (moment === 'hit' ? 'steel' : 'arcane'));
};
const lately = {};
// Whether a sound may be heard again, `gap` seconds after the last of its kind.
function due(key, gap) {
  const t = ctx.currentTime;
  if (t - (lately[key] ?? -9) < gap) return false;
  lately[key] = t;
  return true;
}
function speak(kind, call, at, options = {}) {
  const voice = voiceOf(kind);
  if (!voice) return null;
  const pitch = voice.pitch * (options.pitch || 1);
  return play('voice.' + voice.family + '.' + call, { at, ...options, pitch });
}
function heroVoice(call, options) {
  const { race, woman = usually(race) } = realm.p;
  play((woman ? 'voice.woman.' : 'voice.man.') + call, { ...options, pitch: [1, 1.08, 0.84, 0.94][race] });
}
let chant = null;
const one = (name, options) => (info) => play(name, { at: info?.at, ...options });
const cues = {
  // `hand` is the time until the hero's hand lands. A blow of somebody else is heard at once, and softer.
  impact(info, own, hand) {
    const school = schoolOf(info);
    // Arrows, and the small bolts between two spells, must also be heard to leave the hand.
    const flies = school === 'arrow' || (realm?.p.job >= 2 && ctx.currentTime - (lately.release ?? -9) > 0.2);
    if (own && flies) play(known('release', school), { level: school === 'arrow' ? 0.9 : 0.5 });
    play(known('hit', school), { at: info?.at, wait: hand, level: own ? 1 : 0.62 });
  },
  crit(info, own, hand) {
    play(known('hit', schoolOf(info)), { at: info?.at, wait: hand, level: 1.1 });
    play('crit', { at: info?.at, wait: hand });
    lately.crit = ctx.currentTime;
  },
  hurt(info) {
    const school = info?.school;
    if (school && school !== 'steel') play(known('hit', school), { level: 0.8 });
    play('hurt', { level: school && school !== 'steel' ? 0.6 : 1 });
    if (due('ouch', 1.4) && random() < 0.6) heroVoice('wound', { level: 0.6, wait: 0.05 });
  },
  miss: (info, own, hand) => play('miss', { at: info?.at, wait: hand * 0.6, level: own ? 1 : 0.7 }),
  dodge: (info, own, hand) => play('dodge', { at: info?.at, wait: hand * 0.6, level: own ? 1 : 0.7 }),
  parry: (info, own, hand) => play('parry', { at: info?.at, wait: hand, level: own ? 1 : 0.7 }),
  block: (info, own, hand) => play('block', { at: info?.at, wait: hand, level: own ? 1 : 0.8 }),
  slam(info) {
    play('slam', { at: info?.at, echo: 0.4 });
    if (info?.school) play(known('hit', info.school), { at: info.at, level: 0.8 });
  },
  roar(info) {
    const voice = voiceOf(info?.kind);
    if (voice && !['man', 'woman', 'bones', 'king', 'ghost'].includes(voice.family))
      play('roar', { at: info.at, level: 0.8, pitch: voice.pitch, echo: 0.35 });
    speak(info?.kind, 'notice', info?.at, { level: 1.25, pitch: 0.92, echo: 0.35 });
  },
  // Creatures call when they see somebody, cry at some of the blows, and once more at the last.
  notice: (info) => speak(info?.kind, 'notice', info?.at),
  wound(info) {
    const family = voiceOf(info?.kind)?.family;
    const heavy = ctx.currentTime - (lately.crit ?? -9) < 0.03;
    if (!family || (!heavy && random() < 0.45) || !due('wound.' + family, 0.7)) return;
    speak(info.kind, 'wound', info.at, { level: 0.85, wait: contact[realm.p.job] + 0.03 });
  },
  death(info) {
    if (!info?.kind) {
      if (realm?.p.corpse) heroVoice('death', { level: 0.9 });
      return music.call('death');
    }
    speak(info.kind, 'death', info.at, { wait: contact[realm.p.job] + 0.06 });
    const { pitch } = voiceOf(info.kind) || { pitch: 1 };
    play('land', { at: info.at, wait: 1, level: 1.1 / pitch, pitch: min(1.2, 0.85 * pitch) });
  },
  cast(info, own) {
    if (!info && realm?.fishing) {
      // A line flies out and the float drops on the pond.
      play('miss', { pitch: 0.8 });
      return play('splash', { wait: 0.7, level: 0.35, pitch: 1.6 });
    }
    if (!own && info?.at) return play(known('cast', schoolOf(info)), { at: info.at, level: 0.8, echo: 0.3 });
    silence(chant);
    chant = play(known('cast', schoolOf(info)), { echo: 0.3 });
  },
  release(info, own) {
    if (own) silence(chant);
    play(known('release', schoolOf(info)), { at: info?.at, level: own ? 1 : 0.7, echo: 0.26 });
  },
  heal(info) {
    silence(chant);
    play(known('release', info?.school || 'life'), { at: info?.at, echo: 0.3 });
  },
  drink() {
    play('drink');
    play('release.life', { level: 0.4, echo: 0.3, wait: 0.5 });
  },
  portal: one('portal', { echo: 0.4 }),
  progress: one('progress'),
  bond: one('bond'),
  gather: one('gather'),
  mine: one('mine', { echo: 0.3 }),
  craft: one('craft', { echo: 0.2 }),
  equip: (info) => play(takes['equip.' + info?.kind] ? 'equip.' + info.kind : 'equip.metal'),
  accept() {
    play('quill');
    music.call('accept');
  },
  reward: () => music.call('quest'),
  level: () => music.call('level'),
  revive: () => music.call('revive'),
  click: one('click', { echo: 0 }),
};
// `own` marks what the hero's hand does: it is heard when the hand lands. `info` is { at, kind, school }. A name
// that nobody knows is met with silence.
export function sound(event, own, info) {
  if (ctx?.state !== 'running') return;
  const at = info?.at;
  // A blast that strikes six foes at once is one sound, not six.
  const key = event + (at && event !== 'impact' ? Math.round(at.x) : '');
  if (!due(key, { hurt: 0.16, notice: 0.3 }[event] || 0.055)) return;
  const cue = cues[event];
  if (cue) cue(info, own, own && realm ? contact[realm.p.job] : 0);
  else play(event, { at });
}

// A foot has landed on `ground`, `strength` 0 to 1, at a place or under the hero. More than 1 ends a jump.
export function footstep(ground, strength = 1, at) {
  if (ctx?.state !== 'running') return;
  const own = !at || at === realm?.p,
    level = strength * (own ? 0.72 : 0.5);
  const name = takes['step.' + ground] ? 'step.' + ground : ground === 'ice' ? 'step.stone' : 'step.dirt';
  const riding = own && realm?.p.riding;
  if (strength > 1) play('land', { at: own ? null : at, level: 0.8 });
  const from = { at: own ? null : at, pan: random() * 0.16 - 0.08 };
  play(name, { ...from, level: riding ? level * 0.6 : level, wander: 0.09, echo: 0.1 });
  if (riding && ground !== 'water') play('step.hoof', { level, wander: 0.08, echo: 0.1 });
}

// Some of the blows of a creature are heard as an effort of its own, and never two of a kind at once.
const cried = new WeakMap();
function efforts(g) {
  for (const e of g.around) {
    if (e.kind !== 'enemy' || !(g.time - e.struck < 0.25) || cried.get(e) === e.struck) continue;
    cried.set(e, e.struck);
    const family = voiceOf(e.species)?.family;
    if (family && random() < 0.45 && due('attack.' + family, 1.1)) speak(e.species, 'attack', e);
  }
}
// The feet of a pet and of companions, each at its own pace. The hero's are heard from where he is drawn.
const walked = new WeakMap();
function followers(g) {
  for (const u of g.petAlive ? [g.pet, ...g.party] : g.party) {
    const from = walked.get(u) || { x: u.x, z: u.z, left: 1 },
      gone = hypot(u.x - from.x, u.z - from.z);
    from.x = u.x;
    from.z = u.z;
    walked.set(u, from);
    // Whoever is called to the hero's side has not walked there.
    if (gone > 3 || u.down) continue;
    from.left -= gone;
    if (from.left > 0) continue;
    from.left = u === g.pet ? 0.9 : 1.55;
    footstep(groundAt(u.x, u.z), u === g.pet ? 0.35 : 0.55, u);
  }
}

// ——— Setting up ———
// A hall of two seconds: a few early walls, then a tail that loses its brightness as it fades.
function hall(rate) {
  const buffer = ctx.createBuffer(2, rate * 2.1, rate);
  for (let side = 0; side < 2; side++) {
    const wall = buffer.getChannelData(side);
    let soft = 0;
    for (let i = 0; i < wall.length; i++) {
      const t = i / rate;
      soft += ((random() * 2 - 1) * Math.exp(-t * 3.1) - soft) * (0.16 + 0.5 * Math.exp(-t * 4));
      wall[i] = soft * min(1, t * 40);
    }
    for (const [ms, share] of [[11, 0.5], [19, 0.4], [31, 0.33], [47, 0.22]])
      wall[Math.round((ms + side * 3.7) * rate * 0.001)] += share;
  }
  return buffer;
}
function open() {
  try {
    ctx = new AudioContext({ sampleRate: 44100 });
  } catch {
    ctx = new AudioContext();
  }
  const limiter = ctx.createDynamicsCompressor(),
    trim = ctx.createGain();
  limiter.threshold.value = -5;
  limiter.knee.value = 3;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.001;
  limiter.release.value = 0.14;
  // The limiter lifts everything by about 2.6 decibels of its own accord. This takes them off again.
  trim.gain.value = 0.74;
  limiter.connect(trim).connect(ctx.destination);
  const ring = ctx.createConvolver();
  ring.buffer = hall(ctx.sampleRate);
  vault = ctx.createGain();
  vault.gain.value = 0.3;
  ring.connect(vault).connect(limiter);
  const still = ctx.createConstantSource();
  still.offset.value = 0;
  still.start();
  buses = {};
  for (const key in levels) {
    const bus = (buses[key] = ctx.createGain());
    bus.gain.value = levels[key] / 100;
    bus.connect(limiter);
    // A silent guest keeps every bus awake. A browser lets a bus without any sound sleep through its slider.
    still.connect(bus);
    if (key === 'Music') continue;
    // What a sound sends into the hall goes through the same slider.
    bus.echo = ctx.createGain();
    bus.echo.gain.value = bus.gain.value;
    bus.echo.connect(ring);
  }
  ask = openChamber(ctx.sampleRate, ({ data }) => {
    if (data.takes) {
      takes = data.takes;
      stock(['click', 'hurt', 'crit', 'miss', 'dodge', 'loot', 'coin']);
      stock(['step.grass', 'step.road', 'step.stone']);
    } else if (data.sound) shelve(data);
    else music.hear(data);
  });
  music = minstrels({
    rate: ctx.sampleRate,
    now: () => ctx.currentTime,
    ask,
    gain(apart) {
      const gain = ctx.createGain();
      gain.connect(apart ? buses.Effects : buses.Music);
      return gain;
    },
    schedule(left, right, when, to) {
      const buffer = ctx.createBuffer(2, left.length, ctx.sampleRate),
        source = ctx.createBufferSource();
      buffer.copyToChannel(left, 0);
      buffer.copyToChannel(right, 1);
      source.buffer = buffer;
      source.connect(to);
      source.start(when);
    },
    indoors: () => land.indoors(),
  });
  const sound = (name) => (takes[name] ? fetch(name, 0) : null);
  land = surroundings({ ctx, out: buses.Ambience, sound, play, place });
  // The players are given their cue by a clock, not by the picture, so a slow frame cannot stop the music.
  setInterval(() => ctx.state === 'running' && music.tick(realm, levels.Music > 0), 120);
  // Nothing sounds and nothing is worked out behind a hidden tab.
  document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
}
export function unlock() {
  if (!window.AudioContext) return;
  if (!ctx) open();
  if (ctx.state !== 'running') ctx.resume();
}

// Called every frame with the running game, and with null when it ends.
const crafts = [
  ['steel', 'blood'],
  ['arrow', 'nature', 'venom'],
  ['fire', 'frost', 'arcane', 'storm'],
  ['light', 'life'],
];
let zone = null;
const visited = new Set();
export function ambience(g) {
  const left = realm && !g;
  if (g && g !== realm) visited.clear();
  realm = g;
  if (ctx?.state !== 'running') return;
  if (!g || !levels.Ambience) {
    if (left || (g && land.loud)) land.hush();
    if (!g) return void (zone = null);
  } else land.tick(g);
  if (!g.flight) followers(g);
  efforts(g);
  if (chant && !g.casting) {
    silence(chant, 0.09);
    chant = null;
  }
  if (g.zone !== zone && Object.keys(takes).length) {
    const walked = zone && !g.dungeon && !g.flight && !visited.has(g.zone);
    if (walked) music.call('discovery');
    zone = g.zone;
    visited.add(zone);
    const echo = { crypt: 0.85, forge: 0.7, ice: 0.8 }[g.dungeon?.theme] || 0.3;
    vault.gain.setTargetAtTime(echo, ctx.currentTime, 0.4);
    // The voices of this land and the schools of this hero are made ready while there is time.
    for (const family of familiesOf(g))
      stock(['notice', 'attack', 'wound', 'death'].map((call) => 'voice.' + family + '.' + call));
    for (const school of crafts[g.p.job])
      stock(['cast', 'release', 'hit'].map((moment) => moment + '.' + school));
  }
}
