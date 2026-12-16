// Original 6/8 theme. Each bar carries a bass, a harp voicing and a flute phrase.
// Schedule from the audio clock so animation frame rate does not set the tempo.
const score = [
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
];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const cues = {
  accept: [62, 69],
  reward: [62, 66, 69, 74],
  loot: [84, 88],
  heal: [74, 81, 86],
  bond: [69, 74, 77, 81],
  cast: [57, 69],
  splash: [74, 82, 86],
  ride: [50, 57],
  flight: [62, 69, 74, 81],
  death: [57, 53, 49, 38],
  revive: [50, 57, 65, 69, 74],
  level: [62, 69, 74, 78, 81, 86],
  click: [64],
};
let ctx,
  music,
  effects,
  noise,
  strings,
  flute,
  next = 0,
  bar = 0,
  realm = null;
let step = 0,
  ambient = 0;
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
function note(bus, f, start, length, gain, voice = 'sine', attack = 0.012, end = f) {
  const osc = ctx.createOscillator(),
    env = ctx.createGain();
  if (typeof voice === 'string') osc.type = voice;
  else osc.setPeriodicWave(voice);
  osc.frequency.setValueAtTime(f, start);
  if (f !== end) osc.frequency.exponentialRampToValueAtTime(end, start + length);
  env.gain.setValueAtTime(0, start);
  env.gain.linearRampToValueAtTime(gain, start + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, start + length);
  osc.connect(env).connect(bus);
  osc.start(start);
  osc.stop(start + length + 0.01);
}
function rustle(freq, length, gain) {
  const t = ctx.currentTime,
    s = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    env = ctx.createGain();
  s.buffer = noise;
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.72;
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(gain, t + length * 0.14);
  env.gain.exponentialRampToValueAtTime(0.0001, t + length);
  s.connect(filter).connect(env).connect(effects);
  s.start(t, Math.random() * 0.35, length);
}
function schedule() {
  if (ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (next < now) next = now + 0.04;
  if (next > now + 0.3) return;
  const beat = realm?.fighting ? 0.246 : 0.355;
  const [root, a, b, c, melody] = score[bar % score.length];
  const shift = realm?.p.corpse ? -12 : (realm?.night ? -5 : 0) + [0, 2, -2, -5, 3, -3][realm?.zone.id || 0];
  if (levels.Music) {
    for (const n of [root, root + 7, b]) note(music, hz(n + shift), next, beat * 10, 0.093, strings, 0.48);
    [a, b, c, b + 12, c, b].forEach((n, i) =>
      note(music, hz(n + shift), next + i * beat, 1.95, i % 3 ? 0.065 : 0.11, 'triangle'),
    );
    melody.forEach((n, i) => {
      if (!n) return;
      const duration = melody[i + 1] ? beat * 1.6 : beat * 3.5;
      note(music, hz(n + shift), next + i * beat, duration, 0.108, flute, 0.077);
      note(music, hz(n + shift), next + (i + 1.5) * beat, duration, 0.023, flute, 0.13);
    });
  }
  next += 6 * beat;
  bar++;
}
export function unlock() {
  if (!window.AudioContext) return;
  if (!ctx) {
    ctx = new AudioContext();
    const master = ctx.createDynamicsCompressor();
    master.connect(ctx.destination);
    music = ctx.createGain();
    effects = ctx.createGain();
    music.gain.value = levels.Music / 100;
    effects.gain.value = levels.Effects / 100;
    music.connect(master);
    effects.connect(master);
    const wave = (partials) =>
      ctx.createPeriodicWave(new Float32Array(partials.length), new Float32Array(partials));
    strings = wave([0, 1, 0.33, 0.19, 0.11, 0.055, 0.03]);
    flute = wave([0, 1, 0.17, 0.068, 0.018]);
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    setInterval(schedule, 110);
    document.addEventListener('visibilitychange', () => (document.hidden ? ctx.suspend() : ctx.resume()));
  }
  if (ctx.state !== 'running') ctx.resume().then(schedule);
}
export function sound(event) {
  if (!ctx || !levels.Effects || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  if (event === 'impact' || event === 'hurt') {
    rustle(event === 'hurt' ? 430 : 1580, 0.24, 0.35);
    note(effects, 180, t, 0.23, 0.26, 'triangle', 0.009, 47);
    return;
  }
  if (event === 'cast' || event === 'splash') rustle(2300, 0.58, 0.29);
  if (event === 'flight' || event === 'ride') rustle(470, 1.6, 0.35);
  cues[event]?.forEach((n, i) =>
    note(effects, hz(n), t + i * 0.102, event === 'click' ? 0.15 : 0.83, 0.13, 'triangle'),
  );
}
export function ambience(g) {
  realm = g;
  if (!ctx || !g || !levels.Effects) return;
  const t = ctx.currentTime;
  if (g.moving && t > step && !g.p.corpse) {
    step = t + (g.p.riding ? 0.22 : 0.31);
    rustle(g.p.riding ? 260 : 610, 0.15, 0.14);
    if (g.p.riding) note(effects, 126, t, 0.095, 0.11, 'sine', 0.006, 70);
  }
  if (t > ambient) {
    ambient = t + 3.1 + Math.random() * 2.4;
    rustle(g.flight ? 390 : 180, 3.5, g.flight ? 0.32 : 0.115);
    if (g.night && !g.flight) {
      for (let i = 0; i < 3; i++) note(effects, 3590, t + i * 0.121, 0.072, 0.014, 'sine', 0.02, 3830);
    } else if (!g.flight && !g.p.corpse && !g.fighting && g.zone.id < 3) {
      note(effects, 1390, t, 0.21, 0.026, 'sine', 0.05, 2100);
      note(effects, 1950, t + 0.23, 0.14, 0.017, 'sine', 0.025, 1430);
    }
  }
}
