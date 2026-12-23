// The players and their instruments. Everything held (bows, winds, brass, voices) is played as a line: a row of
// notes that one desk of players carries without stopping, gliding and swelling as people do. Everything struck or
// plucked (harp, lute, bells, drums) rings by itself. `K` is the workshop from resonance.js; like that file this one
// is started from its source text and may use nothing else.
export function orchestra(K) {
  const { rate, TAU, SIZE, hz, clamp, smooth, chance, hiss, wave, filter } = K;

  // ——— The colour of each instrument ———
  // A wooden body answers some pitches more than others. `seed` picks the instrument, `at` moves it up or down.
  const grain = (f, seed) => {
    const x = Math.log2(f / 100);
    return Math.sin(x * 9.1 + seed) * 0.5 + Math.sin(x * 21.7 + seed * 2.3) * 0.35 + Math.sin(x * 47.3 + seed * 4.1) * 0.25;
  };
  const hill = (f, at, wide, tall) => tall * Math.exp(-(((Math.log2(f / at)) / wide) ** 2));
  const bowed = (scale, seed) => (f, k, loud) => {
    const g = f / scale,
      body = hill(g, 285, 0.3, 0.9) + hill(g, 480, 0.42, 1) + hill(g, 1100, 0.7, 0.55) + hill(g, 2500, 0.55,
        0.62) + 0.3;
    return (body * 2 ** (grain(f,
      seed) * 0.8)) / k ** 0.92 / (1 + (g / (loud ? 6200 : 2600)) ** (loud ? 2 : 1.7));
  };
  const mouths = {
    ah: [[700, 0.5, 1], [1130, 0.36, 0.62], [2850, 0.22, 0.26], [3500, 0.2, 0.14]],
    oh: [[460, 0.55, 1], [860, 0.36, 0.5], [2700, 0.2, 0.1], [3300, 0.2, 0.06]],
    oo: [[330, 0.7, 1], [720, 0.4, 0.26], [2500, 0.2, 0.04]],
  };
  const sung = (soft, open, scale) => (f, k, loud) => {
    let g = 0.03 / (1 + f / 2500);
    for (const [at, wide, tall] of mouths[loud ? open : soft]) g += hill(f, at * scale, wide, tall);
    // High singers open the mouth until its first resonance carries the note itself.
    return (g + (k === 1 ? 0.55 : 0)) / k ** 0.55;
  };
  const colours = {
    violin: bowed(1, 1.3),
    viola: bowed(0.74, 4.1),
    cello: bowed(0.42, 2.2),
    bass: bowed(0.24, 5.7),
    horn: (f, k, loud) => (0.35 + hill(f, 430, 1.1,
      1)) / k ** 0.35 / (1 + (f / (loud ? 2100 : 820)) ** (loud ? 2.4 : 2.7)),
    trombone: (f, k, loud) => (0.4 + hill(f, 520, 1.2, 1) + hill(f, 1500, 0.7,
      0.3)) / k ** 0.3 / (1 + (f / (loud ? 2300 : 700)) ** 2.7),
    flute: (f, k, loud) => [0, 1, loud ? 0.42 : 0.2, loud ? 0.2 : 0.07, 0.05, 0.022, 0.01][k] || 0,
    whistle: (f, k, loud) => [0, 1, loud ? 0.2 : 0.09, 0.06, 0.018][k] || 0,
    oboe: (f, k, loud) => (0.2 + hill(f, 1250, 0.6, 1) + hill(f, 2900, 0.42,
      loud ? 0.62 : 0.32)) / k ** 0.12 / (1 + (f / 4600) ** 3),
    anglais: (f, k, loud) => (0.24 + hill(f, 760, 0.6, 1) + hill(f, 2000, 0.35,
      loud ? 0.26 : 0.1)) / k ** 0.35 / (1 + (f / 3000) ** 3),
    clarinet: (f, k, loud) => ((k % 2 ? 1 : 0.06 + f / 9000) / k ** (loud ? 0.85 : 1.25)) * (1 / (1 + (f / 2600) ** 3)),
    bassoon: (f, k, loud) => (0.2 + hill(f, 470, 0.5, 1) + hill(f, 1180, 0.4,
      loud ? 0.35 : 0.16)) / k ** 0.3 / (1 + (f / 2400) ** 3),
    women: sung('oo', 'ah', 1.12),
    men: sung('oh', 'ah', 0.94),
    hush: sung('oo', 'oo', 1.1),
    glass: (f, k, loud) => [0, 1, 0.03, loud ? 0.12 : 0.04, 0, 0.03][k] || 0,
    drone: (f, k) => (0.4 + hill(f, 900, 0.9, 0.7)) / k ** 0.75 / (1 + (f / 2600) ** 2),
  };
  const tables = new Map();
  function table(colour, n, loud, seat) {
    const name = colour + n + (loud ? 'f' : 'p') + seat;
    let t = tables.get(name);
    if (!t) {
      const f = hz(n),
        top = Math.min(110, Math.floor(Math.min(13500, rate * 0.42) / f)),
        strengths = [0];
      for (let k = 1; k <= Math.max(1, top); k++) strengths.push(colours[colour](f * k, k, loud));
      // Every pitch starts its partials alike, so that a slur glides through without a hole.
      t = wave(strengths, seat * 131 + 3);
      tables.set(name, t);
    }
    return t;
  }

  // Where everybody sits and how they play. pan −1 to 1, `wide` the breadth of the desk, `far` how deep in the hall.
  // `shiver` is vibrato [turns a second, cents]; `rise` and `fall` are seconds to speak and to fade; `air` is the noise
  // of bow or breath [centre in Hz or, below 20, times the pitch, how narrow, strength]. `silk` is the topmost part of
  // it: rosin on the string, air at the lips, spit in the brass. Nobody hears it alone, but without it a player
  // sits behind a curtain.
  const bow = { rise: 0.17, fall: 0.24, slur: 0.055, tune: 7, wander: 1, silk: 0.095 };
  const desks = {
    violins: { ...bow, colour: 'violin', players: 6, pan: -0.42, wide: 0.42, far: 0.42, shiver: [5.5, 13],
      air: [4300, 0.6, 0.038], gain: 0.8 },
    seconds: { ...bow, colour: 'violin', players: 5, pan: -0.1, wide: 0.4, far: 0.5, shiver: [5.3, 12],
      air: [3900, 0.6, 0.034], gain: 0.72 },
    violas: { ...bow, colour: 'viola', players: 4, pan: 0.2, wide: 0.34, far: 0.5, shiver: [5.1, 12],
      air: [3000, 0.6, 0.034], gain: 0.78 },
    cellos: { ...bow, colour: 'cello', players: 4, pan: 0.42, wide: 0.3, far: 0.44, shiver: [5, 13],
      air: [2100, 0.6, 0.036], gain: 0.92 },
    basses: { ...bow, colour: 'bass', players: 3, pan: 0.5, wide: 0.22, far: 0.5, rise: 0.2, shiver: [4.6, 7],
      air: [1100, 0.6, 0.034], gain: 1 },
    fiddle: { ...bow, colour: 'violin', players: 1, pan: -0.22, wide: 0, far: 0.16, rise: 0.05, fall: 0.12,
      slur: 0.03, shiver: [5.8, 17], air: [3600, 0.6, 0.075], silk: 0.11, gain: 0.62 },
    gamba: { ...bow, colour: 'cello', players: 1, pan: 0.2, wide: 0, far: 0.25, rise: 0.09, fall: 0.2,
      slur: 0.06, shiver: [5.2, 17], air: [1900, 0.6, 0.06], silk: 0.07, gain: 0.85 },
    flute: { colour: 'flute', players: 1, pan: -0.12, wide: 0, far: 0.32, rise: 0.06, fall: 0.13, slur: 0.028,
      tune: 0, wander: 0.4, shiver: [4.9, 9], air: [2, 1.1, 0.1], silk: 0.14, gain: 0.62 },
    whistle: { colour: 'whistle', players: 1, pan: 0.14, wide: 0, far: 0.4, rise: 0.05, fall: 0.12,
      slur: 0.022, tune: 0, wander: 0.6, shiver: [5.2, 12], air: [2.6, 0.9, 0.12], silk: 0.13, gain: 0.55 },
    oboe: { colour: 'oboe', players: 1, pan: 0.1, wide: 0, far: 0.34, rise: 0.045, fall: 0.11, slur: 0.022,
      tune: 0, wander: 0.4, shiver: [5.2, 10], air: [3000, 0.8, 0.014], silk: 0.05, gain: 0.5 },
    anglais: { colour: 'anglais', players: 1, pan: 0.16, wide: 0, far: 0.36, rise: 0.06, fall: 0.14,
      slur: 0.028, tune: 0, wander: 0.4, shiver: [4.9, 11], air: [2400, 0.8, 0.016], silk: 0.045, gain: 0.6 },
    clarinet: { colour: 'clarinet', players: 1, pan: 0.04, wide: 0, far: 0.34, rise: 0.06, fall: 0.13,
      slur: 0.022, tune: 0, wander: 0.4, shiver: [4.8, 3], air: [2600, 0.8, 0.014], silk: 0.04, gain: 0.62 },
    bassoon: { colour: 'bassoon', players: 1, pan: 0.24, wide: 0, far: 0.36, rise: 0.05, fall: 0.12,
      slur: 0.024, tune: 0, wander: 0.4, shiver: [4.9, 8], air: [1800, 0.8, 0.014], silk: 0.035, gain: 0.68 },
    horns: { colour: 'horn', players: 3, pan: -0.3, wide: 0.3, far: 0.62, rise: 0.075, fall: 0.2, slur: 0.05,
      tune: 4, wander: 0.6, scoop: 32, shiver: [4.6, 3], air: [900, 0.7, 0.01], silk: 0.03, gain: 0.95 },
    trombones: { colour: 'trombone', players: 3, pan: 0.36, wide: 0.24, far: 0.58, rise: 0.06, fall: 0.17,
      slur: 0.06, tune: 4, wander: 0.5, scoop: 22, shiver: [4.6, 3], air: [1200, 0.7, 0.01], silk: 0.05,
      gain: 0.85 },
    women: { colour: 'women', players: 5, pan: -0.18, wide: 0.8, far: 0.72, rise: 0.26, fall: 0.4, slur: 0.09,
      tune: 11, wander: 1.4, shiver: [5.1, 21], air: [2900, 0.8, 0.028], silk: 0.1, gain: 0.72 },
    men: { colour: 'men', players: 5, pan: 0.18, wide: 0.8, far: 0.74, rise: 0.26, fall: 0.4, slur: 0.09,
      tune: 11, wander: 1.4, shiver: [4.9, 18], air: [2300, 0.8, 0.024], silk: 0.07, gain: 0.85 },
    hush: { colour: 'hush', players: 5, pan: 0, wide: 0.9, far: 0.8, rise: 0.4, fall: 0.6, slur: 0.11,
      tune: 12, wander: 1.5, shiver: [4.9, 17], air: [2100, 0.7, 0.04], silk: 0.12, gain: 0.72 },
    glass: { colour: 'glass', players: 3, pan: 0.05, wide: 0.7, far: 0.66, rise: 0.3, fall: 0.7, slur: 0.07,
      tune: 5, wander: 0.5, shiver: [3.6, 5], air: [5200, 0.7, 0.012], silk: 0.05, gain: 0.42 },
    drone: { colour: 'drone', players: 3, pan: 0.1, wide: 0.5, far: 0.3, rise: 0.4, fall: 0.5, slur: 0.05,
      tune: 5, wander: 0.4, shiver: [2.1, 2], air: [2600, 0.8, 0.014], silk: 0.04, gain: 0.5 },
  };

  // ——— Held notes ———
  // notes: { t start, d length, n pitch, v strength 0 to 1, tie: carried over from the last one, a: seconds to speak }
  function line(name, notes, gain, seed, lean) {
    const desk = desks[name],
      roll = chance(seed),
      count = lean ? Math.ceil(desk.players / 2) : desk.players,
      // The leader is heard a little above the rest, which keeps their beating from tearing holes in the sound.
      middle = count >> 1,
      weight = (i) => (count > 1 && i === middle ? 1.9 : 0.86) / Math.sqrt(count > 1 ? 1.9 ** 2 + (count - 1) * 0.86 ** 2 : 0.86 ** 2),
      [turns, cents] = desk.shiver;
    const people = Array.from({ length: count }, (_, i) => {
      const place = clamp(desk.pan + desk.wide * (count > 1 ? i / (count - 1) - 0.5 : 0), -1, 1),
        angle = ((place + 1) * Math.PI) / 4;
      return {
        phase: roll() * SIZE,
        turn: roll() * TAU,
        speed: turns * (0.93 + roll() * 0.14),
        // The leader sits on the pitch and the others around it.
        off: count > 1 && i !== middle ? (((i * 2) / (count - 1) - 1) * 0.6 + (roll() - 0.5) * 0.8) * desk.tune : 0,
        left: Math.cos(angle) * weight(i) * desk.gain * gain,
        right: Math.sin(angle) * weight(i) * desk.gain * gain,
        slow: 0.75 + roll() * 0.5,
        amp: 0,
        drift: 0,
        sway: 0,
        seat: i & 1,
      };
    });
    const sieve = filter('band', 1000, desk.air[1]),
      gauze = filter('high', 6200, 0.6),
      dry = 1 - desk.far * 0.42,
      send = 0.16 + desk.far * 0.62;
    let next = 0,
      note = null,
      from = 0,
      moved = 0,
      ready = 0,
      noise = Math.floor(roll() * 131071),
      hush = 0,
      old = null,
      now = null;
    const self = {
      over: false,
      // Lift the bow: whatever sounds now fades, and nothing follows.
      lift(t) {
        if (note) note = { ...note, t: t - 9, d: 0 };
        else self.over = true;
        next = notes.length;
      },
      render(t, n, L, R, sL, sR) {
        const dt = n / rate;
        while (next < notes.length && notes[next].t <= t + dt * 0.5) {
          const last = note;
          note = notes[next++];
          const carried = last && note.tie && people[0].amp > 1e-4;
          from = carried ? last.n : note.n;
          moved = note.t;
          if (!carried) ready = note.t;
          old = carried ? now : null;
          now = people.map((p) => [table(desk.colour, note.n, 0, p.seat),
            table(desk.colour, note.n, 1, p.seat)]);
          sieve.tune(desk.air[0] < 20 ? hz(note.n) * desk.air[0] : desk.air[0], desk.air[1]);
        }
        if (!note) return;
        const age = t - note.t,
          sounding = age < note.d;
        if (!sounding && people[0].amp < 2e-5 && people[count - 1].amp < 2e-5) {
          for (const p of people) p.amp = 0;
          if (next >= notes.length) self.over = true;
          return;
        }
        // A long note leans in and out again, and a new bow or a new syllable makes a small gap.
        const u = clamp(age / note.d, 0, 1),
          lean = note.d > 0.9 ? 0.9 + 0.16 * Math.sin(Math.PI * Math.min(1, u * 1.1)) : 1,
          dip = age < 0.05 && !note.tie ? 0.72 : 1,
          want = sounding ? note.v ** 1.3 * lean * dip : 0,
          glide = smooth(clamp((t - moved) / desk.slur, 0, 1)),
          // Vibrato wakes a moment after the note has spoken.
          warm = smooth(clamp((t - ready - 0.12) / 0.55, 0, 1)) * (note.d < 0.22 ? 0.35 : 1),
          scoop = desk.scoop && !note.tie ? -desk.scoop * Math.exp(-age / 0.035) : 0,
          pitch = from + (note.n - from) * glide,
          rise = (note.a ?? desk.rise) / 2.2,
          fall = (note.r ?? desk.fall) / 2.2;
        for (let i = 0; i < count; i++) {
          const p = people[i],
            tau = (want > p.amp ? rise : fall) * p.slow,
            before = p.amp;
          p.amp += (want - p.amp) * (1 - Math.exp(-dt / tau));
          p.turn += TAU * p.speed * dt;
          p.drift += (roll() - 0.5) * 0.9 * dt * 60 * 0.12 - p.drift * dt * 2.4;
          p.sway += (roll() - 0.5) * 0.14 - p.sway * dt * 3;
          const shiver = Math.sin(p.turn),
            tune = pitch + (p.off + scoop + shiver * cents * warm + p.drift * 5 * desk.wander) / 100,
            step = (hz(tune) * SIZE) / rate,
            hold = 1 + shiver * 0.07 * warm + p.sway * 0.4,
            // Louder is also brighter.
            shine0 = clamp(before ** 0.85, 0, 1),
            shine1 = clamp(p.amp ** 0.85, 0, 1);
          const add = (pair, g) => {
            const [soft, loud] = pair;
            let phase = p.phase,
              a = before * hold * g,
              b = shine0;
            const da = (p.amp * hold * g - a) / n,
              db = (shine1 - shine0) / n;
            for (let k = 0; k < n; k++) {
              const at = phase | 0,
                f = phase - at,
                s = soft[at] + (soft[at + 1] - soft[at]) * f,
                v = (s + (loud[at] + (loud[at + 1] - loud[at]) * f - s) * b) * a,
                l = v * p.left,
                r = v * p.right;
              L[k] += l * dry;
              R[k] += r * dry;
              sL[k] += l * send;
              sR[k] += r * send;
              a += da;
              b += db;
              phase += step;
              if (phase >= SIZE) phase -= SIZE;
            }
            return phase;
          };
          let end;
          if (old && glide < 1) {
            end = add(old[i], 1 - glide);
            add(now[i], glide);
          } else {
            end = add(now[i], 1);
          }
          p.phase = end;
        }
        if (glide >= 1) old = null;
        // The rosin or the breath, strongest while the note begins.
        const bite = desk.air[2] * people[0].amp * (1 + (note.tie ? 0.6 : 3.5) * Math.exp(-age / 0.06)) * desk.gain * gain,
          step = (bite - hush) / n,
          silk = desk.silk / desk.air[2],
          centre = ((desk.pan + 1) * Math.PI) / 4,
          l = Math.cos(centre),
          r = Math.sin(centre);
        for (let k = 0; k < n; k++) {
          hush += step;
          const puff = hiss[noise++ & 131071],
            v = (sieve.run(puff) * 2.4 + gauze.run(puff) * silk) * hush;
          L[k] += v * l * dry;
          R[k] += v * r * dry;
          sL[k] += v * l * send;
          sR[k] += v * r * send;
        }
      },
    };
    return self;
  }

  // ——— Struck and plucked notes ———
  // Each answers (pitch, strength) with its partials [Hz, strength, seconds to fall silent] and a knock of noise
  // [colour, narrowness, seconds, strength]. `nail` is the bright tick of a finger or a hammer, [seconds, strength].
  function strings(n, v, { long, pluck, hard, stiff = 0, twin = 0, top = 12000 }) {
    const f = hz(n),
      out = [],
      cut = hard[0] + hard[1] * v;
    for (let k = 1; k <= 26 && k * f < top; k++) {
      const at = k * f * Math.sqrt(1 + stiff * k * k),
        a = (Math.abs(Math.sin(k * Math.PI * pluck)) + 0.03) / k ** 1.12 / (1 + (at / cut) ** 2),
        s = long(f) / (1 + (k - 1) * 0.16 + (at / 2600) ** 1.4 * 0.55);
      out.push([at, a, s]);
      if (twin && k < 9) out.push([at * (1 + twin), a * 0.75, s * 0.92]);
    }
    return out;
  }
  const metal = (n, set) => set.map(([ratio, a, s]) => [hz(n) * ratio, a, s]);
  const struck = {
    harp: {
      pan: -0.34, far: 0.36, gain: 0.62,
      body: (n, v) => strings(n, v, { long: (f) => clamp(5.2 * (196 / f) ** 0.5, 1, 6.5), pluck: 0.31,
        hard: [900, 3000] }),
      knock: [900, 0.8, 0.012, 0.05],
      nail: [0.007, 0.2],
      wide: 0.5,
    },
    lute: {
      pan: 0.22, far: 0.16, gain: 0.6,
      body: (n, v) => strings(n, v, { long: (f) => clamp(2.3 * (196 / f) ** 0.6, 0.5, 3.2), pluck: 0.16,
        hard: [1800, 4400], twin: 0.0012 }),
      knock: [420, 1.4, 0.03, 0.16],
      nail: [0.006, 0.34],
    },
    dulcimer: {
      pan: -0.3, far: 0.2, gain: 0.45,
      body: (n, v) => strings(n, v, { long: (f) => clamp(2.8 * (262 / f) ** 0.6, 0.6, 3.4), pluck: 0.11,
        hard: [2700, 5600], twin: 0.0019, stiff: 0.00006 }),
      knock: [1500, 1.2, 0.014, 0.16],
      nail: [0.005, 0.36],
    },
    // A bass fiddle or a cello plucked with the finger.
    pizzicato: {
      pan: 0.4, far: 0.36, gain: 0.95,
      body: (n, v) => strings(n, v, { long: (f) => clamp(1.15 * (98 / f) ** 0.5, 0.28, 1.5), pluck: 0.24,
        hard: [500, 1500], top: 5000 }),
      knock: [300, 1.2, 0.03, 0.14],
      nail: [0.006, 0.12],
    },
    celesta: {
      pan: 0.26, far: 0.46, gain: 0.42,
      body: (n) => metal(n, [[1, 1, 2.6], [2.005, 0.12, 1.5], [3.01, 0.05, 0.9], [4.02, 0.16, 0.6],
        [6.3, 0.03, 0.2]]),
      knock: [2400, 1.6, 0.01, 0.05],
      nail: [0.005, 0.2],
    },
    bells: {
      pan: 0.12, far: 0.75, gain: 0.42,
      body: (n) =>
        metal(n, [[0.5, 0.42, 8], [1, 0.9, 6.5], [1.19, 0.5, 4.8], [1.5, 0.3, 4.2], [2, 0.85, 4],
          [2.52, 0.28, 2.6], [3.01, 0.24, 2.2], [4.12, 0.16, 1.5], [5.4, 0.1, 1], [6.8, 0.05, 0.7]]),
      knock: [2600, 1, 0.02, 0.1],
    },
    anvil: {
      pan: 0.42, far: 0.62, gain: 0.3,
      body: (n) => metal(n, [[1, 0.9, 1.6], [2.71, 0.7, 1.3], [5.15, 0.42, 0.9], [8.43, 0.25, 0.5],
        [12.2, 0.12, 0.3]]),
      knock: [3800, 0.9, 0.02, 0.5],
    },
    timpani: {
      pan: 0.1, far: 0.66, gain: 1.5,
      body: (n, v) =>
        [[1, 1, 2.4], [1.504, 0.62, 1.7], [1.742, 0.16, 0.7], [2, 0.34, 1.3], [2.494, 0.2, 1],
          [2.98, 0.11, 0.8]].map(
          ([r, a, s], i) => [hz(n) * r, a * (i ? 0.5 + 0.7 * v : 1), s],
        ),
      knock: [190, 0.8, 0.07, 0.55],
    },
    tambourine: {
      pan: -0.34, far: 0.24, gain: 0.2,
      body: () => [[6100, 0.12, 0.16], [7350, 0.1, 0.2], [8420, 0.1, 0.14], [9650, 0.08, 0.12]],
      knock: [7200, 0.9, 0.11, 0.7],
    },
  };
  // Drums bend downwards as the skin relaxes: [Hz at the blow, Hz at rest, seconds, how much slap].
  const drums = {
    taiko: { pan: 0, far: 0.62, gain: 1.55, skin: [92, 54, 1.1, 0.42], slap: [320, 0.6, 0.06] },
    field: { pan: -0.2, far: 0.6, gain: 1.1, skin: [142, 88, 0.55, 0.5], slap: [620, 0.7, 0.05] },
    frame: { pan: 0.1, far: 0.24, gain: 0.95, skin: [118, 78, 0.42, 0.34], slap: [520, 0.8, 0.035] },
    rim: { pan: 0.16, far: 0.24, gain: 0.5, skin: [310, 240, 0.11, 0.9], slap: [1700, 0.8, 0.03] },
  };
  // One blow that has begun to sound. It is given to the hall in blocks, like the lines.
  function blow(name, note, gain, seed) {
    const d = struck[name] || drums[name],
      v = clamp(note.v, 0, 1),
      loud = v ** 1.25 * d.gain * gain,
      // Low strings of a harp stand on one side, high ones on the other.
      place = clamp(d.pan + (d.wide ? (d.wide * (note.n - 64)) / 48 : 0), -1, 1),
      angle = ((place + 1) * Math.PI) / 4,
      left = Math.cos(angle),
      right = Math.sin(angle),
      dry = 1 - d.far * 0.42,
      send = 0.16 + d.far * 0.62;
    const bodies = [];
    let life = 0;
    if (struck[name])
      for (const [f, a, s] of d.body(note.n, v)) {
        const w = (TAU * f) / rate;
        if (w > 2.7 || a < 0.0015) continue;
        const r = 0.001 ** (1 / (s * rate));
        bodies.push({ c: 2 * Math.cos(w) * r, d: r * r, y1: 0, y2: (-a * loud * Math.sin(w)) / r,
          left: Math.round(s * rate * 1.25) });
        life = Math.max(life, s * 1.25);
      }
    const [colour, q, long, hit] = d.knock || [d.slap[0], d.slap[1], d.slap[2], d.skin[3]],
      sieve = filter('band', colour * (0.7 + 0.6 * v), q),
      [quick, bright] = d.nail || [0.004, 0],
      gauze = filter('high', 5600, 0.7),
      ends = 0.001 ** (1 / (quick * rate * 1.6)),
      thump = Math.round(long * rate * 3),
      fade = 0.001 ** (1 / (long * rate * 1.4));
    let edge = hit * loud * 2.2,
      tick = bright * loud * (0.4 + v),
      noise = seed * 977,
      done = 0,
      phase = 0,
      skin = loud;
    if (drums[name]) life = d.skin[2] * 1.3;
    const total = Math.round(Math.max(life, long * 3) * rate),
      mono = new Float32Array(128);
    const self = {
      over: false,
      render(skip, n, L, R, sL, sR) {
        mono.fill(0);
        const from = done ? 0 : skip;
        for (const b of bodies) {
          if (b.left <= 0) continue;
          let { y1, y2 } = b;
          const { c, d } = b;
          for (let k = from; k < n; k++) {
            mono[k] += y1;
            const y = c * y1 - d * y2;
            y2 = y1;
            y1 = y;
          }
          b.y1 = y1;
          b.y2 = y2;
          b.left -= n - from;
        }
        if (d.skin) {
          const [high, low, s] = d.skin,
            slack = 0.001 ** (1 / (s * rate));
          for (let k = from; k < n; k++) {
            const age = (done + k - from) / rate;
            phase += (low + (high - low) * Math.exp(-age * 26)) / rate;
            skin *= slack;
            mono[k] += (Math.sin(TAU * phase) + 0.35 * Math.sin(TAU * phase * 1.59) * Math.exp(-age * 9)) * skin * smooth(Math.min(1, age * 500));
          }
        }
        if (done < thump)
          for (let k = from; k < n; k++) {
            const grit = hiss[noise++ & 131071];
            mono[k] += sieve.run(grit) * edge + gauze.run(grit) * tick;
            edge *= fade;
            tick *= ends;
          }
        done += n - from;
        for (let k = from; k < n; k++) {
          const l = mono[k] * left,
            r = mono[k] * right;
          L[k] += l * dry;
          R[k] += r * dry;
          sL[k] += l * send;
          sR[k] += r * send;
        }
        if (done > total) self.over = true;
      },
    };
    return self;
  }
  // A cymbal stroked into a wave, or crashed: { t, d, v, rise } where `rise` is the part of its life spent growing.
  function wash(note, gain, seed) {
    const high = filter('high', 6000, 0.6),
      band = filter('band', 5200, 0.5),
      n0 = Math.round(note.d * rate),
      loud = note.v ** 1.3 * gain * 0.2;
    let done = 0,
      at = seed * 3571,
      level = 0;
    const self = {
      over: false,
      render(skip, n, L, R, sL, sR) {
        const u = done / n0,
          want = u < note.rise ? (u / note.rise) ** 2.6 : Math.exp((-5.5 * (u - note.rise)) / Math.max(0.05,
            1 - note.rise)),
          step = (want * loud - level) / n;
        band.tune(4200 + 3600 * want, 0.5);
        for (let k = 0; k < n; k++) {
          level += step;
          const v = (high.run(hiss[at & 131071]) * 0.8 + band.run(hiss[(at + 40000) & 131071])) * level,
            w = hiss[(at + 900) & 131071] * level * 0.1;
          at++;
          L[k] += (v + w) * 0.42;
          R[k] += (v - w) * 0.42;
          sL[k] += (v + w) * 0.5;
          sR[k] += (v - w) * 0.5;
        }
        done += n;
        if (done > n0 * 1.2) self.over = true;
      },
    };
    return self;
  }

  // ——— A concert ———
  // `score` holds lines [{ desk, gain, notes }], blows [{ desk, t, n, v, gain }], its length in seconds, its room, and
  // `again`: the second to go back to when the end is reached, for pieces that must last as long as a fight.
  function concert(score) {
    const rooms = {
      hall: { tail: 2.3, dark: 0.36, size: 1.05, early: 0.4 },
      chapel: { tail: 4, dark: 0.42, size: 1.35, early: 0.32, wait: 0.03 },
      open: { tail: 1.7, dark: 0.5, size: 1.2, early: 0.22, wait: 0.03 },
      tavern: { tail: 0.75, dark: 0.55, size: 0.5, early: 0.7, wait: 0.006 },
      cave: { tail: 5, dark: 0.55, size: 1.5, early: 0.45, wait: 0.045 },
    };
    const B = 128,
      hall = K.room(rooms[score.room] || rooms.hall),
      L = new Float32Array(B),
      R = new Float32Array(B),
      sL = new Float32Array(B),
      sR = new Float32Array(B),
      // Air: the top of the sound is lifted a little, as a good hall does near the stage.
      lift = 1 - Math.exp((-TAU * 2600) / rate),
      shine = 1 - Math.exp((-TAU * 7000) / rate);
    let bodyL = 0,
      bodyR = 0,
      dullL = 0,
      dullR = 0;
    // A hand on the fader: soft openings come forward and great climaxes step back, slowly enough that nobody
    // notices, so that a piece can be heard over wind and footsteps from its first bar. Short calls need no hand.
    const plain = 0.12,
      steady = score.length > 12,
      up = 1 - Math.exp(-B / rate / 0.9),
      down = 1 - Math.exp(-B / rate / 2.8),
      deep = 1 - Math.exp((-TAU * 160) / rate);
    let strong = 0.0036,
      fader = 1,
      low = 0;
    const wet = score.wet ?? 0.5,
      level = (score.level ?? 1) * 0.22,
      blows = [...score.blows].sort((a, b) => a.t - b.t);
    let turns = 0,
      base = 0,
      time = 0,
      next = 0,
      seed = 5,
      ringing = [];
    const seat = (from) =>
      score.lines
        .map(({ desk, gain, notes }, i) => ({ notes: from ? notes.filter((x) => x.t >= from - 0.01) : notes,
          desk, gain, i }))
        .filter((x) => x.notes.length)
        .map((x) => line(x.desk, x.notes, x.gain, 11 + x.i * 17 + turns, score.lean));
    let lines = seat(0);
    return {
      over: false,
      // Fill two buffers with the next stretch.
      play(outL, outR) {
        for (let at = 0; at < outL.length; at += B) {
          const n = Math.min(B, outL.length - at),
            t = time - base;
          for (const x of [L, R, sL, sR]) x.fill(0);
          for (const x of lines) if (!x.over) x.render(t, n, L, R, sL, sR);
          while (next < blows.length && blows[next].t < t + n / rate) {
            const x = blows[next++],
              sound = x.desk === 'cymbal' ? wash(x, x.gain, seed++) : blow(x.desk, x, x.gain, seed++);
            sound.skip = clamp(Math.round((x.t - t) * rate), 0, n - 1);
            ringing.push(sound);
          }
          for (const x of ringing) {
            x.render(x.skip, n, L, R, sL, sR);
            x.skip = 0;
          }
          if (ringing.some((x) => x.over)) ringing = ringing.filter((x) => !x.over);
          const l = outL.subarray(at, at + n),
            r = outR.subarray(at, at + n);
          for (let k = 0; k < n; k++) {
            sL[k] *= wet;
            sR[k] *= wet;
          }
          hall(sL, sR, l, r, n);
          let power = 0;
          for (let k = 0; k < n; k++) {
            const x = (l[k] + L[k]) * level * fader,
              y = (r[k] + R[k]) * level * fader;
            const both = (x + y) / (2 * fader);
            low += (both - low) * deep;
            power += (both - low) ** 2;
            bodyL += (x - bodyL) * lift;
            bodyR += (y - bodyR) * lift;
            dullL += (x - dullL) * shine;
            dullR += (y - dullR) * shine;
            l[k] = bodyL + (x - bodyL) * 2.2 + (x - dullL) * 0.9;
            r[k] = bodyR + (y - bodyR) * 2.2 + (y - dullR) * 0.9;
          }
          if (steady && t < score.length) {
            power /= n;
            strong += (power - strong) * (power > strong ? up : down);
            fader = Math.min(4.5, (plain / Math.sqrt(strong + 1e-7)) ** 0.45);
          }
          time += n / rate;
          if (score.again !== undefined && time - base >= score.length) {
            base = time - score.again;
            turns++;
            lines = lines.filter((x) => !x.over);
            for (const x of lines) x.lift(score.again);
            lines.push(...seat(score.again));
            next = blows.findIndex((x) => x.t >= score.again - 0.005);
          }
        }
        // The last note may ring out in the room.
        if (score.again === undefined && time > score.length + 5) this.over = true;
      },
    };
  }
  return { concert, desks, struck: { ...struck, ...drums } };
}
