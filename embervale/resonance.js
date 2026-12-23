// The workshop of everything that sounds: chance, waves, filters, struck bodies, throats and rooms, as plain
// arithmetic on blocks of numbers. It runs inside a worker that is started from its own source text, so nothing
// in here may use a name from outside this function.
export function resonance(rate) {
  const TAU = Math.PI * 2,
    SIZE = 2048;
  const hz = (n) => 440 * 2 ** ((n - 69) / 12);
  const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
  const smooth = (u) => u * u * (3 - 2 * u);
  // The same seed always gives the same row of numbers from 0 to 1.
  function chance(seed) {
    let n = (seed * 2654435761) >>> 0 || 1;
    return () => {
      n ^= n << 13;
      n ^= n >>> 17;
      n ^= n << 5;
      return (n >>> 0) / 4294967296;
    };
  }
  const hiss = new Float32Array(1 << 17);
  {
    const roll = chance(77);
    for (let i = 0; i < hiss.length; i++) hiss[i] = roll() * 2 - 1;
  }
  const sine = new Float32Array(SIZE + 1);
  for (let i = 0; i <= SIZE; i++) sine[i] = Math.sin((i / SIZE) * TAU);

  // One turn of a wave from the strengths of its partials, always equally strong as a whole. Scattered phases keep
  // several players from adding up to one hard edge.
  function wave(strengths, seed) {
    const table = new Float32Array(SIZE + 1),
      roll = chance(seed);
    let power = 0;
    for (let k = 1; k < strengths.length; k++) {
      const a = strengths[k];
      if (Math.abs(a) < 1e-5) continue;
      power += a * a;
      let at = Math.floor(roll() * SIZE);
      for (let i = 0; i < SIZE; i++) {
        table[i] += a * sine[at];
        at = (at + k) & (SIZE - 1);
      }
    }
    const scale = power ? 1 / Math.sqrt(power / 2) : 0;
    for (let i = 0; i < SIZE; i++) table[i] *= scale;
    table[SIZE] = table[0];
    return table;
  }

  // A two-pole filter after Simper: stable at any setting, and it can be moved while it sounds.
  function filter(kind, freq, q = 0.7) {
    let a1, a2, a3, k,
      z1 = 0,
      z2 = 0;
    const f = {
      tune(freq, q) {
        const g = Math.tan((Math.PI * clamp(freq, 10, rate * 0.45)) / rate);
        k = 1 / q;
        a1 = 1 / (1 + g * (g + k));
        a2 = g * a1;
        a3 = g * a2;
      },
      run(x) {
        const v3 = x - z2,
          v1 = a1 * z1 + a2 * v3,
          v2 = z2 + a2 * z1 + a3 * v3;
        z1 = 2 * v1 - z1;
        z2 = 2 * v2 - z2;
        return kind === 'low' ? v2 : kind === 'band' ? v1 * k : x - k * v1 - v2;
      },
      // Filter a whole stretch in place.
      over(buffer) {
        for (let i = 0; i < buffer.length; i++) buffer[i] = f.run(buffer[i]);
        return buffer;
      },
    };
    f.tune(freq, q);
    return f;
  }

  // ——— Pieces of sound, added into a buffer ———
  // `t` is seconds from the start of the buffer. A curve is a number, a pair [from, to], or points [[u, value], …].
  const curve = (c) => {
    if (typeof c === 'number') return () => c;
    if (typeof c[0] === 'number') return (u) => c[0] * (c[1] / c[0]) ** u;
    return (u) => {
      let i = 1;
      while (i < c.length - 1 && u > c[i][0]) i++;
      const [u0, a] = c[i - 1],
        [u1, b] = c[i];
      return a + (b - a) * smooth(clamp((u - u0) / (u1 - u0), 0, 1));
    };
  };
  // Swells in over `attack` seconds, then dies away. Both ends reach silence, so nothing clicks. A bend of 0 holds.
  const swell = (s, length, attack, bend = 5) => {
    if (s < attack) return smooth(s / attack);
    if (!bend) return s < length ? 1 : 0;
    const u = (s - attack) / Math.max(1e-6, length - attack);
    return u >= 1 ? 0 : (Math.exp(-bend * u) - Math.exp(-bend)) / (1 - Math.exp(-bend));
  };
  function tone(out, t, { f, length, gain, partials = [0, 1], attack = 0.004, bend = 5, wobble = 0, rate: speed = 5 }) {
    const from = Math.max(0, Math.round(t * rate)),
      n = Math.min(out.length - from, Math.round(length * rate)),
      pitch = curve(f),
      table = wave(partials, 9);
    let phase = 0,
      step = 0;
    for (let i = 0; i < n; i++) {
      if (i % 32 === 0) {
        const s = i / rate;
        step = (pitch(i / n) * (1 + wobble * Math.sin(TAU * speed * s)) * SIZE) / rate;
      }
      const at = phase | 0;
      out[from + i] += gain * swell(i / rate, length, attack, bend) * (table[at] + (table[at + 1] - table[at]) * (phase - at));
      phase += step;
      if (phase >= SIZE) phase -= SIZE;
    }
  }
  // A breath of noise whose colour moves along a curve.
  function breath(out, t, { f, q = 0.8, kind = 'band', length, gain, attack = 0.01, bend = 5, seed = 1, rough = 0, beat = 30 }) {
    const from = Math.max(0, Math.round(t * rate)),
      n = Math.min(out.length - from, Math.round(length * rate)),
      colour = curve(f),
      sieve = filter(kind, colour(0), q);
    let at = Math.floor(seed * 7919) % hiss.length;
    for (let i = 0; i < n; i++) {
      if (i % 32 === 0) sieve.tune(colour(i / n), q);
      const s = i / rate,
        shake = rough ? 1 - rough * (0.5 + 0.5 * Math.sin(TAU * beat * s + 2 * Math.sin(s * 37))) : 1;
      out[from + i] += gain * shake * swell(s, length, attack, bend) * sieve.run(hiss[(at + i) & 131071]);
    }
  }
  // A struck body: each partial [ratio, strength, seconds] rings and dies by itself.
  function strike(out, t, f, gain, partials, seed = 1) {
    const from = Math.max(0, Math.round(t * rate)),
      roll = chance(seed);
    for (const [ratio, strength, length] of partials) {
      const w = (TAU * f * ratio * (1 + (roll() - 0.5) * 0.004)) / rate;
      if (w > 2.8) continue;
      const n = Math.min(out.length - from, Math.round(length * rate)),
        r = 0.001 ** (1 / (length * rate)),
        c = 2 * Math.cos(w) * r,
        d = r * r;
      let y1 = 0,
        y2 = (-gain * strength * Math.sin(w)) / r;
      for (let i = 0; i < n; i++) {
        // The last hundredth of the ring is folded away, so that it ends at nothing.
        const end = n - i < 400 ? (n - i) / 400 : 1;
        out[from + i] += y1 * end;
        const y = c * y1 - d * y2;
        y2 = y1;
        y1 = y;
      }
    }
  }
  // Many small knocks of noise: gravel, sparks, dry leaves, coins in a purse.
  function grains(out, t, { count, spread, f, q = 4, length = 0.03, gain, seed = 1, bend = 6, kind = 'band' }) {
    const roll = chance(seed);
    for (let i = 0; i < count; i++) {
      const u = i / count,
        at = t + spread * (u + roll() / count);
      breath(out, at, {
        f: f[0] + (f[1] - f[0]) * roll(),
        q,
        kind,
        length: length * (0.6 + 0.8 * roll()),
        gain: gain * (0.35 + 0.65 * roll()) * (1 - u * 0.5),
        attack: 0.0015,
        bend,
        seed: seed + i * 3,
      });
    }
  }
  // A living throat: a pulse of breath through vocal folds, roughened, then shaped by a moving mouth.
  // `mouth` lists resonances [frequency curve, width as q, strength]; `rough` lets every other pulse fail.
  function throat(out, t, {
    f, length, gain, mouth, press = 6, rough = 0, flutter = 0, beat = 26, air = 0.1, drive = 1, attack = 0.03, bend = 2, seed = 1, shape,
  }) {
    const from = Math.max(0, Math.round(t * rate)),
      n = Math.min(out.length - from, Math.round(length * rate)),
      pitch = curve(f),
      loud = shape && curve(shape),
      roll = chance(seed);
    const tubes = mouth.map(([c, q, g]) => ({ at: curve(c), q, g, sieve: filter('band', 500, q) })),
      still = filter('high', 40, 0.7);
    let phase = 0,
      step = 0,
      pulse = 1,
      jitter = 0,
      drift = 0,
      noise = Math.floor(roll() * 131071);
    const floor = Math.exp(-2 * press);
    for (let i = 0; i < n; i++) {
      if (i % 32 === 0) {
        const u = i / n;
        drift += (roll() - 0.5) * 0.3 - drift * 0.12;
        step = (pitch(u) * (1 + 0.05 * drift * (0.3 + rough))) / rate;
        for (const tube of tubes) tube.sieve.tune(tube.at(u), tube.q);
      }
      phase += step * (1 + jitter);
      if (phase >= 1) {
        phase -= 1;
        // Rough voices lose strength on every other pulse and never keep time.
        pulse = pulse > 0.8 ? 1 - rough * (0.45 + 0.4 * roll()) : 1;
        jitter = (roll() - 0.5) * rough * 0.35;
      }
      const s = i / rate,
        open = Math.exp(press * (Math.cos(TAU * phase) - 1)) - floor,
        puff = air * hiss[noise++ & 131071] * (0.35 + open),
        source = still.run(open * pulse) + puff;
      let v = 0;
      for (const tube of tubes) v += tube.g * tube.sieve.run(source);
      const shake = flutter ? 1 - flutter * (0.5 + 0.5 * Math.sin(TAU * beat * s + 3 * drift)) : 1,
        body = loud ? loud(i / n) * swell(s, length, attack, 0.5) : swell(s, length, attack, bend);
      out[from + i] += gain * Math.tanh(v * drive * shake * body * 3) * 0.6;
    }
  }

  // Bring a finished sound to an even strength: `level` is how loud its strongest 0.4 seconds are, in decibels, as a
  // small loudspeaker plays them, so that a deep thump does not hide how quiet the rest is. `fade` closes it off.
  function finish(out, level, end = 0.012) {
    filter('high', 30, 0.7).over(out);
    const ear = filter('high', 150, 0.6),
      edge = filter('high', 1600, 0.6),
      window = Math.round(rate * 0.4);
    let sum = 0,
      most = 0;
    const power = new Float32Array(out.length);
    for (let i = 0; i < out.length; i++) {
      // Hearing is keenest above two thousand hertz.
      const x = ear.run(out[i]);
      power[i] = (x + 0.58 * edge.run(x)) ** 2;
      sum += power[i];
      if (i >= window) sum -= power[i - window];
      if (sum > most) most = sum;
    }
    if (!most) return out;
    const scale = 10 ** (level / 20) / Math.sqrt(most / window),
      fade = Math.min(out.length >> 2, Math.round(rate * end));
    for (let i = 0; i < out.length; i++) {
      const left = out.length - 1 - i,
        x = out[i] * scale * (left < fade ? left / fade : 1);
      // Peaks bend instead of breaking.
      out[i] = Math.abs(x) < 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((Math.abs(x) - 0.7) / 0.28));
    }
    return out;
  }
  // Fold the end of a recording into its beginning, so that it can go round for ever.
  function loop(out, seam) {
    const n = Math.round(seam * rate),
      round = out.slice(0, out.length - n);
    for (let i = 0; i < n; i++) {
      const u = i / n;
      round[i] = out[i] * Math.sqrt(u) + out[round.length + i] * Math.sqrt(1 - u);
    }
    return round;
  }

  // A room: twelve echoes that feed one another, darker with every turn. `tail` is the time to fall by 60 dB.
  function room({ tail = 2.2, dark = 0.4, size = 1, early = 0.5, wait = 0.018 }) {
    const lines = [1103, 1259, 1433, 1601, 1777, 1949, 2141, 2333, 2531, 2741, 2969, 3203].map((n, i) => {
      const long = Math.round(n * size * (rate / 44100));
      return {
        long,
        store: new Float32Array(long + 64),
        at: 0,
        soft: 0,
        keep: 10 ** ((-3 * long) / rate / tail),
        turn: i * 0.9,
      };
    });
    const nearL = new Float32Array(8192),
      nearR = new Float32Array(8192),
      hold = Math.round(wait * rate),
      thinL = filter('high', 140, 0.6),
      thinR = filter('high', 140, 0.6);
    // The first answers come from the walls themselves, crossing from one side to the other.
    const taps = [0.0113, 0.0191, 0.0277, 0.0359, 0.0443, 0.0571, 0.0689, 0.0811].map((s, i) => [
      Math.round(s * rate * Math.sqrt(size)),
      (early * (i % 3 ? 1 : -1)) / (1.6 + i * 0.55),
    ]);
    const taken = new Float32Array(12);
    let head = 0,
      clock = 0;
    // Adds the room's answer to left and right, for `n` samples of what was sent into it.
    return (sendL, sendR, outL, outR, n) => {
      clock += n / rate;
      for (const line of lines) line.sway = 14 + 9 * Math.sin(clock * 0.7 + line.turn);
      for (let i = 0; i < n; i++) {
        nearL[head & 8191] = thinL.run(sendL[i]);
        nearR[head & 8191] = thinR.run(sendR[i]);
        const inL = nearL[(head - hold) & 8191] * 0.4,
          inR = nearR[(head - hold) & 8191] * 0.4;
        let sum = 0;
        for (let k = 0; k < 12; k++) {
          const line = lines[k],
            size = line.store.length;
          let read = line.at - line.long - line.sway + 24;
          if (read < 0) read += size;
          const a = read | 0,
            b = a + 1 === size ? 0 : a + 1,
            v = line.store[a] + (line.store[b] - line.store[a]) * (read - a);
          line.soft += (v - line.soft) * (1 - dark);
          taken[k] = line.soft * line.keep;
          sum += taken[k];
        }
        sum /= 6;
        let left = 0,
          right = 0;
        for (let k = 0; k < 12; k++) {
          const line = lines[k];
          line.store[line.at] = taken[k] - sum + (k & 1 ? inR : inL);
          if (++line.at === line.store.length) line.at = 0;
          if (k & 1) right += k & 2 ? taken[k] : -taken[k];
          else left += k & 2 ? taken[k] : -taken[k];
        }
        for (let k = 0; k < 8; k++) {
          const [far, g] = taps[k];
          left += (k & 1 ? nearR : nearL)[(head - far) & 8191] * g;
          right += (k & 1 ? nearL : nearR)[(head - far - 37) & 8191] * g;
        }
        outL[i] += left;
        outR[i] += right;
        head++;
      }
    };
  }
  return { rate, TAU, SIZE, hz, clamp, smooth, chance, hiss, sine, wave, filter, curve, swell, tone, breath, strike, grains, throat, finish, loop, room };
}
