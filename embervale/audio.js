import { dist } from './realm.js';
import { contact } from './motion.js';

// Everything you hear is synthesized here: no recordings, no downloads. The score is original 6/8 music.
// Each bar carries a bass, a harp voicing and six eighths of melody (0 rests). Bars are scheduled from the
// audio clock, so animation frame rate does not set the tempo, and a change of mood waits for the next bar
// line while the last notes of the old one ring out underneath.
const scores = {
  // Towns and the title screen: a lullaby by the hearth, in F.
  town: [
    [41, 53, 57, 60, [72, 0, 69, 65, 0, 67]],
    [40, 52, 55, 60, [67, 0, 64, 60, 0, 64]],
    [38, 50, 57, 62, [65, 0, 69, 74, 0, 72]],
    [34, 53, 58, 62, [70, 0, 0, 69, 0, 67]],
    [33, 53, 57, 60, [69, 0, 72, 77, 0, 76]],
    [34, 50, 58, 65, [74, 0, 70, 0, 72, 74]],
    [31, 50, 55, 58, [70, 0, 67, 62, 0, 65]],
    [36, 52, 55, 60, [67, 0, 0, 0, 0, 0]],
    [38, 53, 57, 62, [74, 0, 77, 81, 0, 79]],
    [33, 52, 57, 60, [76, 0, 72, 69, 0, 0]],
    [34, 53, 58, 62, [74, 0, 77, 79, 0, 77]],
    [41, 53, 57, 60, [72, 0, 69, 65, 0, 0]],
    [31, 50, 55, 58, [67, 0, 70, 74, 0, 72]],
    [36, 52, 58, 60, [70, 0, 67, 64, 0, 67]],
    [41, 53, 57, 60, [65, 0, 0, 72, 0, 69]],
    [29, 53, 57, 60, [65, 0, 0, 0, 0, 0]],
  ],
  // The open road, in D minor.
  wild: [
    [38, 50, 57, 65, [69, 0, 72, 74, 0, 77]],
    [34, 53, 58, 62, [76, 74, 0, 72, 0, 69]],
    [41, 53, 57, 60, [65, 0, 69, 72, 74, 0]],
    [36, 48, 55, 64, [67, 0, 0, 0, 64, 65]],
    [31, 50, 55, 58, [67, 0, 69, 70, 0, 74]],
    [38, 53, 57, 62, [69, 0, 0, 65, 0, 62]],
    [34, 50, 53, 58, [65, 0, 67, 69, 70, 0]],
    [33, 52, 57, 61, [69, 0, 0, 0, 0, 0]],
    [38, 50, 57, 65, [74, 0, 76, 77, 0, 81]],
    [41, 53, 57, 60, [79, 77, 0, 76, 74, 72]],
    [36, 52, 55, 60, [76, 0, 0, 67, 0, 72]],
    [33, 52, 57, 60, [69, 0, 0, 0, 0, 65]],
    [34, 50, 53, 58, [70, 0, 69, 65, 0, 62]],
    [31, 50, 55, 58, [67, 0, 69, 70, 72, 0]],
    [33, 49, 52, 57, [69, 0, 65, 64, 0, 61]],
    [38, 50, 57, 62, [62, 0, 0, 0, 0, 0]],
  ],
  // Steel drawn: horns over running strings.
  battle: [
    [38, 50, 57, 62, [62, 0, 0, 65, 0, 69]],
    [38, 50, 57, 65, [74, 0, 72, 69, 0, 0]],
    [34, 50, 58, 65, [70, 0, 0, 69, 0, 65]],
    [36, 52, 55, 64, [67, 0, 0, 0, 64, 67]],
    [38, 53, 57, 62, [69, 0, 0, 74, 0, 77]],
    [31, 50, 58, 62, [79, 0, 77, 74, 0, 70]],
    [34, 53, 58, 65, [77, 0, 74, 70, 0, 65]],
    [33, 52, 57, 61, [69, 0, 0, 73, 0, 76]],
  ],
  // Below ground: a slow Phrygian drone with a bell that never quite resolves.
  deep: [
    [26, 45, 50, 57, [69, 0, 0, 0, 70, 0]],
    [27, 46, 51, 58, [0, 0, 67, 0, 0, 0]],
    [26, 45, 53, 57, [65, 0, 0, 63, 0, 0]],
    [24, 43, 51, 55, [0, 0, 62, 0, 0, 0]],
    [26, 45, 50, 53, [74, 0, 0, 0, 72, 70]],
    [22, 46, 50, 53, [0, 0, 0, 69, 0, 0]],
    [27, 43, 51, 58, [70, 0, 67, 0, 0, 63]],
    [26, 45, 50, 57, [62, 0, 0, 0, 0, 0]],
  ],
};
// Each land keeps the tune but gives it to another player, in another key.
const lands = [
  { shift: 0, lead: 'flute', echo: 'harp' },
  { shift: 2, lead: 'reed', echo: 'harp' },
  { shift: -2, lead: 'glass', echo: 'flute' },
  { shift: -5, lead: 'horn', echo: 'reed' },
  { shift: 3, lead: 'choir', echo: 'glass' },
  { shift: -3, lead: 'glass', echo: 'horn' },
  { shift: 0, lead: 'glass', echo: 'choir' },
  { shift: -2, lead: 'horn', echo: 'glass' },
  { shift: 2, lead: 'choir', echo: 'glass' },
];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
let ctx,
  music,
  effects,
  hall,
  noise,
  waves,
  beds,
  next = 0,
  bar = 0,
  mode = 'town',
  realm = null,
  place = null;
let step = 0,
  ambient = 0;
const lately = {};
export const levels = { Music: 38, Effects: 60 };
for (const key in levels) {
  try {
    const v = localStorage.getItem('embervale.volume.' + key);
    if (v !== null && Number(v) >= 0 && Number(v) <= 100) levels[key] = Number(v);
  } catch {}
}
export function volume(key, value) {
  levels[key] = Number(value);
  try {
    localStorage.setItem('embervale.volume.' + key, String(value));
  } catch {}
  if (ctx)
    (key === 'Music' ? music : effects).gain.setTargetAtTime(levels[key] / 100, ctx.currentTime, 0.025);
}

// ——— Instruments ———
// One pitched note. `voice` is an oscillator type or the name of a wave below.
function note(bus, f, start, length, gain, voice = 'sine', attack = 0.012, end = f, detune = 0) {
  // The highest partials of a bell pass beyond hearing, and beyond what the device can play.
  if (!(f > 0 && end > 0 && f < 16000 && end < 16000 && length > attack && gain > 0)) return;
  if (!Number.isFinite(start + length)) return;
  const osc = ctx.createOscillator(),
    env = ctx.createGain();
  if (waves[voice]) osc.setPeriodicWave(waves[voice]);
  else osc.type = voice;
  osc.detune.value = detune;
  osc.frequency.setValueAtTime(f, start);
  if (f !== end) osc.frequency.exponentialRampToValueAtTime(end, start + length);
  env.gain.setValueAtTime(0, start);
  env.gain.linearRampToValueAtTime(gain, start + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(env).connect(bus);
  osc.start(start);
  osc.stop(start + length + 0.01);
}
// A breath of filtered noise whose colour slides from `freq` to `end`.
function rustle(freq, length, gain, {
  start = ctx.currentTime,
  end = freq,
  q = 0.72,
  type = 'bandpass',
  attack = 0.14,
  bus = effects,
} = {}) {
  if (!(freq > 0 && end > 0 && length > 0 && gain > 0)) return;
  if (!Number.isFinite(start + freq + end + length)) return;
  const s = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    env = ctx.createGain();
  s.buffer = noise;
  filter.type = type;
  filter.frequency.setValueAtTime(freq, start);
  if (end !== freq) filter.frequency.exponentialRampToValueAtTime(end, start + length);
  filter.Q.value = q;
  env.gain.setValueAtTime(0, start);
  env.gain.linearRampToValueAtTime(gain, start + length * attack);
  env.gain.exponentialRampToValueAtTime(0.0001, start + length);
  s.connect(filter).connect(env).connect(bus);
  s.start(start, Math.random() * 2, length + 0.02);
}
// Struck metal and bells ring at uneven multiples of their pitch.
function bell(f, start, length, gain, bus = effects, partials = [1, 2.76, 5.4]) {
  partials.forEach(
    (m, i) => note(bus, f * m, start, length / (1 + i * 0.7), gain / (1 + i * 1.6), 'sine', 0.003),
  );
}
// A growl: two rough reeds beating against each other through a throat of noise.
function growl(f, start, length, gain, end = f * 0.6) {
  for (const spread of [-22, 19]) note(effects, f, start, length, gain, 'throat', length * 0.2, end, spread);
  rustle(f * 5, length, gain * 1.6, { start, end: f * 3, q: 1.4, attack: 0.2 });
}
const thud = (start, f, gain, length = 0.3) => note(
  effects,
  f,
  start,
  length,
  gain,
  'sine',
  0.005,
  Math.max(24, f * 0.3),
);
// A run of notes, `gap` seconds apart.
const run = (notes, start, gap, length, gain, voice = 'triangle', attack = 0.008) =>
  notes.forEach((n, i) => note(effects, hz(n), start + i * gap, length, gain, voice, attack));

// ——— Spells ———
// How each school sounds as it leaves the hand and as it lands.
const casts = {
  fire(t) {
    rustle(260, 0.75, 0.42, { end: 1900, type: 'lowpass', attack: 0.5 });
    for (let i = 0; i < 6; i++) rustle(2600 + Math.random() * 1800, 0.035, 0.2, {
      start: t + Math.random() * 0.55,
      q: 3,
    });
    note(effects, 92, t, 0.6, 0.15, 'triangle', 0.2, 170);
  },
  frost(t) {
    rustle(5200, 0.7, 0.16, { end: 8200, q: 2 });
    [86, 91, 95, 98].forEach((n, i) => bell(hz(n), t + i * 0.055, 0.9, 0.05));
  },
  arcane(t) {
    for (const d of [-9, 8]) note(effects, 290, t, 0.8, 0.075, 'glass', 0.18, 880, d);
    run([69, 76, 81, 88], t + 0.05, 0.085, 0.7, 0.055, 'glass');
    rustle(900, 0.7, 0.12, { end: 3800, q: 3, attack: 0.6 });
  },
  light(t) {
    [62, 69, 74, 78].forEach((n, i) => note(effects, hz(n), t + i * 0.03, 1.15, 0.055, 'choir', 0.24));
    bell(hz(90), t + 0.16, 1.1, 0.035);
  },
  life(t) {
    run([74, 78, 81, 86], t, 0.075, 0.95, 0.075, 'flute', 0.03);
  },
  shadow(t) {
    for (const d of [-18, 21]) note(effects, 210, t, 0.85, 0.075, 'throat', 0.24, 68, d);
    rustle(700, 0.8, 0.16, { end: 240, q: 2.6, attack: 0.5 });
  },
  storm(t) {
    rustle(3200, 0.24, 0.42, { end: 700, attack: 0.02, q: 0.4 });
    rustle(140, 1.3, 0.5, { start: t + 0.05, end: 60, type: 'lowpass', attack: 0.06 });
  },
  nature(t) {
    rustle(1500, 0.5, 0.2, { end: 3000, q: 1.2 });
    run([64, 67, 71], t, 0.07, 0.5, 0.07, 'harp');
  },
  venom(t) {
    rustle(2700, 0.4, 0.2, { end: 5200, q: 1.8 });
    note(effects, 330, t, 0.32, 0.08, 'triangle', 0.02, 130);
  },
  // A bowstring drawn tight.
  arrow(t) {
    note(effects, 118, t, 0.36, 0.06, 'throat', 0.2, 176);
    rustle(1200, 0.34, 0.09, { end: 2100, q: 4, attack: 0.6 });
  },
  wind(t) {
    rustle(420, 0.6, 0.4, { end: 2200, q: 0.9, attack: 0.3 });
  },
  ward(t) {
    [57, 64, 69].forEach((n) => note(effects, hz(n), t, 1, 0.075, 'choir', 0.08));
    bell(hz(81), t, 1.1, 0.06);
  },
  steel(t) {
    rustle(900, 0.24, 0.3, { end: 2800, attack: 0.4 });
    bell(1450, t + 0.02, 0.3, 0.045);
  },
};
const impacts = {
  steel(t) {
    rustle(3400, 0.09, 0.42, { end: 900, attack: 0.03 });
    bell(1180 + Math.random() * 380, t, 0.26, 0.075, effects, [1, 2.32, 4.25]);
    thud(t, 165, 0.32, 0.2);
  },
  blood(t) {
    rustle(1500, 0.16, 0.42, { end: 320, attack: 0.03 });
    thud(t, 135, 0.34, 0.2);
  },
  arrow(t) {
    note(effects, 196, t, 0.17, 0.13, 'harp', 0.003, 172);
    rustle(1900, 0.2, 0.2, { end: 4200, attack: 0.25, q: 1.5 });
    thud(t + 0.17, 190, 0.3, 0.13);
  },
  fire(t) {
    rustle(1500, 0.6, 0.5, { start: t + 0.13, end: 150, type: 'lowpass', attack: 0.03 });
    thud(t + 0.13, 105, 0.42, 0.42);
  },
  frost(t) {
    rustle(5200, 0.2, 0.3, { start: t + 0.1, attack: 0.02 });
    for (let i = 0; i < 4; i++) bell(2200 + Math.random() * 2600, t + 0.1 + i * 0.032, 0.32, 0.034);
  },
  arcane(t) {
    note(effects, 950, t + 0.1, 0.42, 0.12, 'glass', 0.004, 210);
    bell(hz(83), t + 0.12, 0.6, 0.05);
    thud(t + 0.12, 130, 0.22, 0.25);
  },
  light(t) {
    [74, 81, 86].forEach((n) => bell(hz(n), t + 0.12, 0.85, 0.04));
    rustle(4200, 0.32, 0.13, { start: t + 0.1 });
    thud(t + 0.12, 145, 0.2, 0.24);
  },
  storm: (t) => casts.storm(t),
  venom(t) {
    rustle(850, 0.2, 0.32, { start: t + 0.1, end: 2400, q: 2 });
    for (let i = 0; i < 3; i++) note(
      effects,
      280 + Math.random() * 190,
      t + 0.13 + i * 0.06,
      0.09,
      0.1,
      'sine',
      0.01,
      620,
    );
  },
};
impacts.shadow = (t) => {
  casts.shadow(t);
  thud(t + 0.1, 100, 0.32, 0.36);
};
impacts.nature = impacts.venom;
const brass = (notes, t, gain = 0.09, length = 1.2) =>
  notes.forEach(
    (n) => [-6, 6].forEach((d) => note(effects, hz(n), t, length, gain / 2, 'horn', 0.05, hz(n), d)),
  );
const cues = {
  crit(t, school) {
    (impacts[school] || impacts.steel)(t);
    thud(t, 88, 0.55, 0.42);
    rustle(4800, 0.16, 0.36, { end: 1600, attack: 0.02 });
    bell(1760, t + 0.02, 0.5, 0.06);
  },
  impact: (t, school) => (impacts[school] || impacts.steel)(t),
  cast: (t, school) => (casts[school] || casts.arcane)(t),
  hurt(t) {
    rustle(620, 0.2, 0.42, { end: 200, attack: 0.03 });
    thud(t, 150, 0.4, 0.23);
    note(effects, 205, t + 0.015, 0.2, 0.06, 'throat', 0.03, 128);
  },
  heal(t) {
    run([74, 78, 81, 86, 90], t, 0.07, 1.15, 0.06, 'flute', 0.03);
    [62, 69].forEach((n) => note(effects, hz(n), t, 1.4, 0.045, 'choir', 0.3));
  },
  slay(t) {
    growl(132, t, 0.5, 0.07, 48);
    thud(t + 0.26, 92, 0.42, 0.34);
    rustle(340, 0.34, 0.3, { start: t + 0.26, end: 120 });
  },
  roar(t) {
    growl(112, t, 1.35, 0.15, 58);
    growl(171, t + 0.05, 1.1, 0.07, 80);
    thud(t, 62, 0.36, 1.1);
  },
  slam(t) {
    const school = realm?.effects.at(-1)?.school;
    thud(t, 84, 0.8, 0.85);
    rustle(1100, 0.7, 0.55, { end: 90, type: 'lowpass', attack: 0.02 });
    for (let i = 0; i < 7; i++) rustle(500 + Math.random() * 1300, 0.06, 0.2, {
      start: t + 0.12 + Math.random() * 0.5,
      q: 4,
    });
    if (school !== 'steel' && school !== 'blood') (casts[school] || casts.storm)(t);
  },
  coin(t) {
    for (let i = 0; i < 4; i++) bell(
      2500 + Math.random() * 1100,
      t + i * 0.055 + Math.random() * 0.02,
      0.24,
      0.062,
      effects,
      [1, 1.51, 2.63],
    );
  },
  loot(t) {
    rustle(1100, 0.17, 0.2, { end: 2200 });
    run([81, 88], t + 0.05, 0.08, 0.55, 0.085, 'harp');
  },
  equip(t) {
    rustle(760, 0.24, 0.32, { end: 1500, attack: 0.3 });
    bell(1320, t + 0.15, 0.28, 0.08, effects, [1, 2.32, 4.25]);
    thud(t + 0.15, 175, 0.22, 0.12);
  },
  craft(t) {
    [0, 0.27, 0.54].forEach((at, i) => {
      bell(i === 2 ? 1240 : 1060, t + at, 0.72, 0.13, effects, [1, 2.71, 5.15, 8.4]);
      rustle(3600, 0.05, 0.32, { start: t + at, attack: 0.02 });
      thud(t + at, 200, 0.2, 0.1);
    });
  },
  mine(t) {
    [0, 0.42, 0.84].forEach((at) => {
      rustle(2300, 0.07, 0.42, { start: t + at, end: 700, attack: 0.02 });
      bell(880 + Math.random() * 130, t + at, 0.24, 0.09, effects, [1, 2.9, 4.7]);
      for (let i = 0; i < 3; i++) rustle(900 + Math.random() * 900, 0.04, 0.12, {
        start: t + at + 0.07 + i * 0.05,
        q: 5,
      });
    });
  },
  gather(t) {
    [0, 0.3, 0.64, 0.95].forEach(
      (at) => rustle(1900 + Math.random() * 1500, 0.2, 0.19, { start: t + at, end: 3600, q: 1.1 }),
    );
  },
  eat(t) {
    [0, 0.24, 0.5].forEach((at) => {
      rustle(1300, 0.08, 0.3, { start: t + at, end: 500, attack: 0.05 });
      rustle(800, 0.05, 0.16, { start: t + at + 0.09, q: 2 });
    });
  },
  portal(t) {
    for (const [f, end] of [[78, 312], [117, 470], [156, 622]]) note(
      effects,
      f,
      t,
      1.7,
      0.085,
      'choir',
      0.7,
      end,
    );
    rustle(240, 1.8, 0.42, { end: 2600, q: 2.2, attack: 0.6 });
    bell(hz(74), t + 1.1, 1.6, 0.06);
  },
  progress: (t) => run([74, 81], t, 0.09, 0.62, 0.095, 'harp'),
  accept(t) {
    // A quill, a parchment and a promise.
    rustle(3400, 0.22, 0.12, { end: 5200, q: 1.6, attack: 0.4 });
    thud(t + 0.1, 116, 0.24, 0.3);
    run([62, 69, 74], t + 0.1, 0.1, 0.95, 0.1, 'harp');
  },
  reward(t) {
    brass([62, 66, 69], t, 0.1, 0.42);
    brass([62, 69, 74, 78], t + 0.27, 0.12, 1.35);
    run([74, 78, 81, 86, 90, 93], t + 0.27, 0.055, 1, 0.055, 'harp');
  },
  level(t) {
    // A rising call answered by the whole company.
    brass([57, 62], t, 0.1, 0.36);
    brass([62, 66], t + 0.2, 0.11, 0.36);
    brass([66, 69], t + 0.4, 0.12, 0.5);
    brass([50, 57, 62, 69, 74, 78], t + 0.66, 0.15, 2.3);
    run([62, 66, 69, 74, 78, 81, 86, 90, 93, 98], t + 0.66, 0.05, 1.7, 0.06, 'harp');
    thud(t + 0.66, 72, 0.6, 0.95);
    rustle(6200, 1.9, 0.16, { start: t + 0.66, end: 3800, q: 0.5, attack: 0.05 });
    [86, 90, 93].forEach((n, i) => bell(hz(n), t + 0.72 + i * 0.11, 2, 0.05));
  },
  death(t) {
    run([57, 53, 49, 38], t, 0.27, 1.5, 0.11, 'choir', 0.1);
    thud(t, 66, 0.52, 0.9);
    thud(t + 0.85, 54, 0.36, 0.9);
  },
  revive(t) {
    run([50, 57, 62, 66, 69, 74, 78], t, 0.095, 1.7, 0.085, 'choir', 0.09);
    bell(hz(86), t + 0.72, 1.7, 0.065);
  },
  bond(t) {
    run([69, 74, 78, 81], t, 0.13, 1.15, 0.1, 'flute', 0.05);
    [0, 0.17].forEach((at) => note(effects, 520, t + 0.62 + at, 0.13, 0.075, 'reed', 0.03, 790));
  },
  ride(t) {
    // Four hooves and a creak of leather.
    [0, 0.1, 0.24, 0.34].forEach((at, i) => {
      thud(t + at, i % 2 ? 142 : 172, 0.3, 0.1);
      rustle(700, 0.05, 0.2, { start: t + at, q: 2 });
    });
    note(effects, 230, t + 0.1, 0.32, 0.03, 'throat', 0.1, 310);
  },
  flight(t) {
    [0, 0.42, 0.84].forEach((at) => rustle(280, 0.4, 0.5, { start: t + at, end: 780, attack: 0.4 }));
    run([62, 69, 74, 78, 81], t + 0.2, 0.15, 1.35, 0.085, 'horn', 0.05);
    note(effects, 900, t + 0.05, 0.5, 0.05, 'reed', 0.08, 1500);
  },
  splash(t) {
    rustle(900, 0.42, 0.42, { end: 2700, attack: 0.05 });
    for (let i = 0; i < 6; i++) note(
      effects,
      480 + Math.random() * 560,
      t + 0.05 + i * 0.055,
      0.1,
      0.07,
      'sine',
      0.008,
      1300,
    );
  },
  click(t) {
    thud(t, 330, 0.12, 0.06);
    rustle(2600, 0.03, 0.12, { q: 2, attack: 0.1 });
  },
};
// The simulation only names a cue. Its colour comes from the spell in hand or the last one thrown.
function schoolNow() {
  if (!realm) return 'arcane';
  const { casting, shown, time, p } = realm;
  if (casting?.start === time) return casting.school;
  if (shown && time - shown.at < 0.12) return shown.school;
  return ['steel', 'arrow', 'fire', 'light'][p.job];
}
export function sound(event, own) {
  if (!ctx || !levels.Effects || ctx.state !== 'running' || !cues[event]) return;
  const t = ctx.currentTime + (own ? contact[realm.p.job] : 0);
  // A blast that strikes six foes at once is one sound, not six.
  if (Math.abs(t - (lately[event] ?? -1)) < (event === 'hurt' ? 0.16 : 0.055)) return;
  lately[event] = t;
  cues[event](t, schoolNow());
}

// ——— Music ———
function pad(notes, start, length, gain, voice = 'strings') {
  for (const n of notes) for (const d of [-5, 6]) note(
    music,
    hz(n),
    start,
    length,
    gain / 2,
    voice,
    length * 0.2,
    hz(n),
    d,
  );
}
function drum(start, f, gain) {
  note(music, f, start, 0.42, gain, 'sine', 0.004, f * 0.42);
  rustle(f * 6, 0.09, gain * 0.5, { start, attack: 0.02, bus: music });
}
const players = {
  town(t, beat, [root, a, b, c, melody], land, shift, gentle) {
    pad([root + 12, b], t, beat * 8.5, 0.062);
    note(music, hz(root + shift), t, beat * 6, 0.1, 'harp', 0.01);
    [a, b, c, b + 12, c, b].forEach(
      (n, i) => note(music, hz(n + shift), t + i * beat, 2.1, i % 3 ? 0.055 : 0.085, 'harp', 0.006),
    );
    sing(melody, t, beat, shift, gentle ? 'glass' : 'flute', 0.1);
    // Every other phrase a second voice keeps the first company.
    if (bar % 16 > 7) sing(
      melody.map((n, i) => (n && i % 3 === 0 ? n - (bar % 2 ? 4 : 3) - 5 : 0)),
      t,
      beat,
      shift,
      'reed',
      0.035,
    );
  },
  wild(t, beat, [root, a, b, c, melody], land, shift, gentle) {
    pad([root, root + 7, b], t, beat * 9, 0.085);
    [a, b, c, b + 12, c, b].forEach((n, i) => {
      if (!gentle || i % 2 === 0) note(
        music,
        hz(n + shift),
        t + i * beat,
        1.95,
        i % 3 ? 0.055 : 0.095,
        'harp',
        0.006,
      );
    });
    sing(melody, t, beat, shift, land.lead, gentle ? 0.075 : 0.1);
    if (bar % 4 === 3) note(music, hz(c + 12 + shift), t + 4 * beat, 2.6, 0.03, land.echo, 0.1);
  },
  battle(t, beat, [root, a, b, c, melody], land, shift) {
    // Sixteenths under the bow, drums on the turn of the bar and horns above.
    for (let i = 0; i < 12; i++) {
      const n = [root + 12, root + 12, root + 19, root + 12, root + 24, root + 19][i % 6];
      note(music, hz(n + shift), t + (i * beat) / 2, beat * 0.55, i % 6 ? 0.058 : 0.095, 'strings', 0.012);
    }
    pad([root, root + 7], t, beat * 6.4, 0.07);
    [
      [0, 82, 0.4],
      [1.5, 104, 0.17],
      [2, 104, 0.2],
      [3, 82, 0.34],
      [4, 128, 0.17],
      [5, 104, 0.26],
      [5.5, 104, 0.17],
    ].forEach(([at, f, v]) => drum(t + at * beat, f, v));
    if (bar % 2 === 0) for (const n of [a, b, c]) note(
      music,
      hz(n + shift),
      t,
      beat * 1.7,
      0.034,
      'horn',
      0.03,
    );
    sing(melody, t, beat, shift, 'horn', 0.078);
  },
  deep(t, beat, [root, a, b, c, melody], land, shift) {
    pad([root, root + 12], t, beat * 8.5, 0.115, 'throat');
    pad([a, b], t, beat * 9, 0.045, 'choir');
    if (bar % 2) pad([c + 12], t + beat * 2, beat * 5, 0.022, 'choir');
    sing(melody, t, beat, shift, land.lead, 0.055);
    const { theme } = realm.dungeon;
    if (theme === 'forge') {
      // Somewhere below, a hammer keeps time for nobody.
      for (const at of [0, 3, 4]) bell(
        196 * (at === 4 ? 1.12 : 1),
        t + at * beat,
        1.1,
        0.045,
        music,
        [1, 2.71, 5.15],
      );
      drum(t, 58, 0.24);
    } else if (theme === 'ice') for (let i = 0; i < 6; i++) note(
      music,
      hz(c + 24 + [0, 7, 12, 7, 3, 12][i] + shift),
      t + i * beat,
      1.7,
      0.017,
      'glass',
      0.005,
    );
    else [0, 0.32].forEach((at) => drum(t + at, 50, at ? 0.13 : 0.2));
  },
  spirit(t, beat, [root, a, b, c, melody], land, shift) {
    pad([a, b, c], t, beat * 9, 0.05, 'choir');
    sing(melody.map((n, i) => (i % 3 ? 0 : n)), t, beat, shift, 'glass', 0.035);
  },
};
function sing(melody, start, beat, shift, voice, gain) {
  melody.forEach((n, i) => {
    if (!n) return;
    // Hold until the next note, or let the phrase breathe out.
    let rest = i + 1;
    while (rest < 6 && !melody[rest]) rest++;
    const length = beat * (rest - i) * 1.5 + 0.35,
      soft = voice === 'glass' || voice === 'harp' ? 0.008 : 0.075;
    note(music, hz(n + shift), start + i * beat, length, gain, voice, soft);
    note(music, hz(n + shift), start + (i + 1.5) * beat, length, gain * 0.2, voice, 0.12);
  });
}
function mood() {
  if (!realm) return 'town';
  if (realm.p.corpse) return 'spirit';
  if (realm.engaged > 0) return 'battle';
  if (realm.dungeon) return 'deep';
  return !realm.flight && dist(realm.p, realm.zone) < 26 ? 'town' : 'wild';
}
function schedule() {
  if (ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (next < now) next = now + 0.04;
  if (next > now + 0.3) return;
  const wanted = mood();
  if (wanted !== mode) {
    mode = wanted;
    // Pick the tune up from the top of a phrase.
    bar = 0;
  }
  const land = lands[realm?.zone.id || 0],
    gentle = !!realm?.night && !realm?.dungeon;
  const beat = {
    town: 0.37,
    wild: 0.355,
    battle: 0.232,
    deep: 0.62,
    spirit: 0.56,
  }[mode] * (gentle && mode !== 'battle' ? 1.1 : 1);
  const score = scores[mode === 'spirit' ? 'wild' : mode];
  const shift = land.shift + (mode === 'spirit' ? -12 : gentle && mode !== 'battle' ? -5 : 0);
  if (levels.Music) players[mode](next, beat, score[bar % score.length], land, shift, gentle);
  next += 6 * beat;
  bar++;
}

// ——— Setting up ———
export function unlock() {
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    const master = ctx.createDynamicsCompressor();
    master.threshold.value = -17;
    master.ratio.value = 5;
    master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    // Stone and distance: two seconds of decaying noise make a hall for everything to ring in.
    hall = ctx.createConvolver();
    const echo = ctx.createBuffer(2, ctx.sampleRate * 2.2, ctx.sampleRate);
    for (let side = 0; side < 2; side++) {
      const wall = echo.getChannelData(side);
      let soft = 0;
      for (let i = 0; i < wall.length; i++) {
        const u = i / wall.length;
        soft += ((Math.random() * 2 - 1) * (1 - u) ** 3.2 - soft) * (0.62 - 0.45 * u);
        wall[i] = soft;
      }
    }
    hall.buffer = echo;
    const wet = ctx.createGain();
    wet.gain.value = 0.32;
    hall.connect(wet).connect(master);
    music = ctx.createGain();
    effects = ctx.createGain();
    music.gain.value = levels.Music / 100;
    effects.gain.value = levels.Effects / 100;
    for (const bus of [music, effects]) {
      bus.connect(master);
      bus.connect(hall);
    }
    const wave = (partials) =>
      ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials));
    waves = {
      strings: wave([0, 1, 0.33, 0.19, 0.11, 0.055, 0.03]),
      flute: wave([0, 1, 0.17, 0.068, 0.018]),
      reed: wave([0, 1, 0.06, 0.34, 0.04, 0.16, 0.02, 0.06]),
      horn: wave([0, 1, 0.62, 0.38, 0.2, 0.1, 0.05, 0.02]),
      choir: wave([0, 1, 0.42, 0.1, 0.17, 0.05]),
      glass: wave([0, 1, 0.02, 0.13, 0, 0.05]),
      harp: wave([0, 1, 0.42, 0.2, 0.12, 0.07, 0.03]),
      throat: wave([0, 1, 0.8, 0.62, 0.5, 0.36, 0.28, 0.2, 0.15, 0.1, 0.07]),
    };
    // Two endless winds, one low and one airy. Each region tunes them.
    beds = ['lowpass', 'bandpass'].map((type, i) => {
      const source = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        gain = ctx.createGain();
      source.buffer = noise;
      source.loop = true;
      source.playbackRate.value = i ? 0.8 : 0.45;
      filter.type = type;
      filter.Q.value = i ? 0.8 : 0.3;
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(effects);
      source.start();
      return { filter, gain };
    });
    setInterval(schedule, 110);
    document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
  }
  if (ctx.state !== 'running') ctx.resume().then(schedule);
}

// ——— The sound of a place ———
const chirp = (t, f, end, length, gain) => note(effects, f, t, length, gain, 'sine', length * 0.25, end);
const birds = {
  // Finches by the hearth, a cuckoo in the amber woods.
  finch(t) {
    const f = 2300 + Math.random() * 900;
    for (let i = 0; i < 3 + Math.random() * 3; i++) chirp(
      t + i * 0.13,
      f,
      f * (i % 2 ? 1.3 : 0.78),
      0.1,
      0.02,
    );
  },
  cuckoo(t) {
    note(effects, 740, t, 0.22, 0.03, 'flute', 0.04);
    note(effects, 587, t + 0.32, 0.34, 0.03, 'flute', 0.04);
  },
  crow(t) {
    [0, 0.34].forEach((at) => note(effects, 560, t + at, 0.24, 0.016, 'throat', 0.03, 430));
  },
  owl(t) {
    [0, 0.42, 0.6].forEach((at) => note(effects, 392, t + at, 0.32, 0.028, 'flute', 0.07, 350));
  },
};
const crickets = (t) => {
  for (let i = 0; i < 4; i++) chirp(t + i * 0.085, 3650, 3900, 0.06, 0.011);
};
const frog = (t) => {
  const f = 170 + Math.random() * 120;
  for (let i = 0; i < 3; i++) note(effects, f, t + i * 0.17, 0.12, 0.034, 'throat', 0.02, f * 1.5);
};
const drip = (t) => {
  const f = 900 + Math.random() * 800;
  chirp(t, f, f * 1.7, 0.09, 0.06);
  chirp(t + 0.19, f * 1.1, f * 1.8, 0.07, 0.024);
};
const chime = (t) => {
  const scale = [74, 77, 81, 84, 88];
  for (let i = 0; i < 3; i++) bell(
    hz(scale[Math.floor(Math.random() * 5)] + 12),
    t + i * 0.22 * Math.random(),
    1.8,
    0.012,
  );
};
const crackle = (t) => {
  for (let i = 0; i < 5; i++) rustle(1500 + Math.random() * 2600, 0.03, 0.1, {
    start: t + Math.random() * 0.8,
    q: 5,
  });
};
const groan = (t) => {
  for (const d of [-14, 12]) note(effects, 74 + Math.random() * 20, t, 2.8, 0.045, 'throat', 1.2, 52, d);
};
const gust = (t) => rustle(380, 3.2, 0.15, { start: t, end: 900, q: 2.4, attack: 0.5 });
// low and air: [frequency, strength]. `day` and `night` hold what may be heard now and then.
const airs = [
  {
    low: [240, 0.05],
    air: [900, 0.018],
    day: [birds.finch, birds.finch, birds.cuckoo],
    night: [crickets, crickets, birds.owl],
  },
  {
    low: [260, 0.06],
    air: [1500, 0.03],
    day: [birds.cuckoo, birds.finch, gust],
    night: [crickets, birds.owl, gust],
  },
  {
    low: [170, 0.07],
    air: [560, 0.03],
    day: [frog, frog, drip, birds.crow],
    night: [frog, frog, crickets, drip],
  },
  {
    low: [120, 0.15],
    air: [330, 0.045],
    day: [crackle, birds.crow, groan],
    night: [crackle, crackle, groan],
  },
  { low: [200, 0.05], air: [1900, 0.02], day: [chime, chime, birds.finch], night: [chime, chime, birds.owl] },
  { low: [280, 0.09], air: [720, 0.07], day: [gust, chime, birds.crow], night: [gust, gust, chime] },
];
const caves = {
  crypt: { low: [95, 0.14], air: [260, 0.02], day: [drip, drip, groan, gust] },
  forge: { low: [80, 0.32], air: [420, 0.05], day: [crackle, crackle, groan] },
  ice: { low: [110, 0.12], air: [1300, 0.03], day: [chime, chime, gust, drip] },
};
const adrift = { low: [420, 0.24], air: [950, 0.14], day: [gust] };
const silence = { low: [120, 0], air: [500, 0], day: [] };
export function ambience(g) {
  realm = g;
  if (!ctx) return;
  const t = ctx.currentTime;
  let here = silence;
  if (g && levels.Effects) here = g.flight ? adrift : g.dungeon ? caves[g.dungeon.theme] : airs[g.zone.id];
  if (here !== place) {
    place = here;
    [here.low, here.air].forEach(([f, gain], i) => {
      beds[i].filter.frequency.setTargetAtTime(f, t, 1.1);
      beds[i].gain.gain.setTargetAtTime(gain, t, g ? 1.4 : 0.4);
    });
  }
  if (!g || !levels.Effects || ctx.state !== 'running') return;
  if (g.moving && !g.flight && t > step && !g.p.corpse) {
    step = t + (g.p.riding ? 0.19 : 0.31);
    const snow = g.zone.id === 5,
      stone = !!g.dungeon || dist(g.p, g.zone) < 16;
    // Grass brushes, stone taps and snow creaks.
    rustle(snow ? 2100 : stone ? 1500 : 640, snow ? 0.17 : 0.1, stone ? 0.1 : 0.13, {
      end: snow ? 900 : stone ? 700 : 420,
      q: snow ? 2 : 0.9,
    });
    thud(t, g.p.riding ? 150 : 105, g.p.riding ? 0.16 : 0.08, 0.09);
  }
  if (t > ambient) {
    ambient = t + 2.6 + Math.random() * 3.6;
    const choices = (g.night && here.night) || here.day;
    if (g.p.corpse || g.engaged || !choices.length) return;
    choices[Math.floor(Math.random() * choices.length)](t + 0.05);
  }
}
