// From written music to notes with times. A piece is a small table of texts, written in the white keys and then moved
// by `key` semitones. It runs in the sound worker, started from its source text, and uses nothing from outside.
//
// tunes   letters as in folk notation: C D E F G A B from middle C, c d e an octave up, c' and C, further out,
//         ^c sharp, _b flat, z rest. A number after a note gives its length in units (`unit` beats each): c3, d/2, e3/2.
//         A minus ties a note over the bar, a comma alone takes a breath. Bars end with | and are checked.
// chords  C Dm G7 Fmaj7 Bdim Esus4 Aadd9 C/E, one bar each; several chords in a bar share it evenly.
// form    the sections in order: { chords, bars?, level: [from, to], slow?, play: { desk: pattern } }
// Patterns for `play`; a list of patterns lets one desk do several things:
//   'A' or 'A 12 .8'      play tune A, an octave up, at eight tenths
//   'with A -3 .6'        go along with tune A about a third (or -5: a sixth) below, on notes of the chord and scale
//   'pad 4 .7'            strings, choir, horns: held chords in so many parts, each moving as little as it can
//   'long' 'pulse' 'fifths' 'walk'    ways for the bass
//   'guide'               one slow inner voice from chord to chord
//   'fig 0.24542 2 .6'    broken chords: digits climb the chord from its root, dots are rests, so many to a beat
//   'short 0010 2 .6'     the same with short bows, for driving rhythms
//   'beat x..o 2 .7'      drums: X hard, x normal, o soft, r a roll
//   'swell' 'crash' 'sweep' 'toll' for cymbal, harp and bells
export function notation(K) {
  const { clamp, chance } = K;
  const LETTERS = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const KINDS = {
    '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], sus2: [0, 2, 7],
    '7sus4': [0, 5, 7, 10], dim: [0, 3, 6], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], m9: [0, 3, 7, 10, 14], 6: [0, 4, 7, 9],
    m6: [0, 3, 7, 9], 5: [0, 7], '7b9': [0, 4, 7, 10, 13], maj9: [0, 4, 7, 11, 14], dim7: [0, 3, 6, 9], aug: [0, 4, 8],
  };
  const spelled = (letter, sign) => LETTERS[letter.toLowerCase()] + (sign === '#' || sign === '^' ? 1 : sign === 'b' || sign === '_' ? -1 : 0);
  function chord(text) {
    const [, letter, sign, kind, , low, flat] = /^([A-G])([#b]?)([^/]*)(\/([A-G])([#b]?))?$/.exec(text) || [];
    if (!letter || !KINDS[kind]) throw new Error('Unknown chord ' + text);
    const root = spelled(letter, sign);
    return { text, root, bass: low ? spelled(low, flat) : root, tones: KINDS[kind].map((n) => (root + n) % 12) };
  }
  function chords(text, beats) {
    const list = [];
    text.split('|').forEach((bar, i) => {
      const names = bar.trim().split(/\s+/).filter(Boolean);
      names.forEach((name, k) => list.push({ ...chord(name), b: (i + k / names.length) * beats, d: beats / names.length }));
    });
    return list;
  }
  function tune(text, unit, beats) {
    const notes = [];
    let b = 0,
      bar = 0,
      tied = false,
      breath = true;
    for (const [i, part] of text.split('|').entries()) {
      for (const word of part.trim().split(/\s+/).filter(Boolean)) {
        if (word === ',') {
          breath = true;
          continue;
        }
        const m = /^([\^_]?)([A-Ga-gz])([,']*)(\d*)(\/(\d*))?(-?)$/.exec(word);
        if (!m) throw new Error('Unknown note ' + word);
        const d = ((Number(m[4]) || 1) / (m[5] ? Number(m[6]) || 2 : 1)) * unit;
        if (m[2] === 'z') breath = true;
        else {
          let n = 60 + spelled(m[2], m[1]) + (m[2] >= 'a' ? 12 : 0);
          for (const mark of m[3]) n += mark === "'" ? 12 : -12;
          if (tied) notes.at(-1).d += d;
          else notes.push({ b, d, n, tie: !breath });
          breath = false;
        }
        tied = m[7] === '-';
        b += d;
      }
      // An up-beat may shorten the first bar only by being written with a rest.
      bar += beats;
      if (Math.abs(b - bar) > 0.01) throw new Error('Bar ' + (i + 1) + ' holds ' + (b - bar + beats) + ' beats: ' + part);
    }
    return { notes, beats: b };
  }
  // The octave each group of players likes best: [lowest, highest] of its parts, from the top part down.
  const seats = {
    strings: [['violins', 67, 84], ['seconds', 60, 76], ['violas', 52, 69], ['cellos', 43, 60]],
    low: [['violas', 50, 64], ['cellos', 43, 57], ['cellos', 38, 52]],
    choir: [['women', 65, 79], ['women', 60, 72], ['men', 52, 65], ['men', 45, 58]],
    women: [['women', 66, 80], ['women', 60, 73]],
    men: [['men', 52, 65], ['men', 45, 58]],
    trombones: [['trombones', 46, 60], ['trombones', 40, 55]],
    hush: [['hush', 64, 78], ['hush', 58, 71], ['hush', 50, 64]],
    horns: [['horns', 58, 70], ['horns', 53, 65], ['horns', 48, 60]],
    brass: [['horns', 58, 71], ['horns', 53, 66], ['trombones', 46, 60], ['trombones', 40, 55]],
    winds: [['oboe', 67, 81], ['clarinet', 60, 74], ['bassoon', 46, 62]],
    glass: [['glass', 74, 88], ['glass', 67, 81]],
    drone: [['drone', 48, 62], ['drone', 43, 57]],
  };
  // The nearest of `tones` to a pitch, never rubbing against one of `others` a semitone away.
  const near = (pitch, tones, low, high, others = []) => {
    let best = null;
    for (let n = low; n <= high; n++)
      if (tones.includes(((n % 12) + 12) % 12) && !others.some((o) => Math.abs(o - n) === 1))
        if (best === null || Math.abs(n - pitch) < Math.abs(best - pitch)) best = n;
    return best;
  };

  function read(piece) {
    const beats = piece.time,
      unit = piece.unit ?? 1,
      key = piece.key || 0,
      scale = (piece.scale || [0, 2, 4, 5, 7, 9, 11]).map((n) => n % 12),
      roll = chance(piece.seed || 41);
    const tunes = {};
    for (const name in piece.tunes) tunes[name] = tune(piece.tunes[name], unit, beats);
    const rows = new Map(),
      blows = [],
      marks = [];
    const row = (desk, part) => {
      const id = desk + part;
      if (!rows.has(id)) rows.set(id, { desk, gain: 1, notes: [], part });
      return rows.get(id).notes;
    };
    let time = 0;
    const last = {};
    for (const [s, section] of piece.form.entries()) {
      const harmony = chords(piece.chords[section.chords], beats),
        bars = section.bars || piece.chords[section.chords].split('|').length,
        whole = bars * beats,
        beat0 = 60 / ((section.bpm || piece.bpm) * 1),
        slow = section.slow || 0,
        [from, to] = Array.isArray(section.level) ? section.level : [section.level, section.level];
      // Time bends a little at the end of a section that asks to slow down.
      const clock = (b) => {
        const bend = Math.max(0, b - whole * 0.55) / (whole * 0.45);
        return time + beat0 * (b + slow * 0.5 * bend * bend * whole * 0.45);
      };
      const level = (b) => {
        // Every four bars are one breath: a little more in the middle, a little less at the end.
        const phrase = (b / (beats * 4)) % 1;
        return (from + (to - from) * clamp(b / whole, 0, 1)) * (0.93 + 0.11 * Math.sin(Math.PI * phrase));
      };
      const at = (b) => harmony.findLast((c) => c.b <= b + 0.001) || harmony[0];
      const put = (notes, b, d, n, v, tie, extra) => {
        const t = clock(b),
          human = tie ? 0 : (roll() - 0.5) * 0.014;
        notes.push({ t: Math.max(0, t + human), d: clock(b + d) - t, n: n + key, v: clamp(v, 0.04, 1), tie, ...extra });
      };
      const hit = (desk, b, n, v, gain = 1, extra) =>
        blows.push({ desk, t: Math.max(0, clock(b) + (roll() - 0.5) * 0.012), n: n + key, v: clamp(v * (0.92 + roll() * 0.16), 0.05, 1), gain, ...extra });
      // What is held already while each chord lasts, by the beat it begins on.
      const held = {};
      for (const [desk, wish] of Object.entries(section.play))
        for (const [w, words] of (Array.isArray(wish) ? wish : [wish]).entries()) {
          const [kind, ...rest] = words.split(' '),
            plucked = !!K.isStruck(desk);
          const parts = desk + ':' + w;
          if (tunes[kind] || kind === 'with') {
            const along = kind === 'with',
              t = tunes[along ? rest.shift() : kind],
              shift = Number(rest[0]) || 0,
              gain = Number(rest[1]) || 1;
            // A tune shorter than its section comes back; a longer one is cut at the end of the section.
            for (let start = 0; start < whole - 0.01; start += t.beats)
              t.notes.forEach((x, i) => {
                const b = start + x.b;
                if (b >= whole - 0.01) return;
                let n = x.n + (along ? 0 : shift);
                const c = at(b);
                if (along) {
                  // The companion keeps to the chord on the beat and to the scale between.
                  const wanted = x.n + shift,
                    strong = x.d >= 1 || Math.abs(b - Math.round(b)) < 0.01;
                  n = near(wanted, strong ? c.tones : scale, wanted - 4, wanted + 3) ?? wanted;
                  if (shift < 0 && n >= x.n) n -= 12;
                  if (shift > 0 && n <= x.n) n += 12;
                }
                const top = i && t.notes[i + 1] && x.n > t.notes[i - 1].n && x.n >= t.notes[i + 1].n ? 0.05 : 0,
                  v = level(b) * gain * (along ? 1 : 1.12) * (1 + top + (Math.abs(b % beats) < 0.01 ? 0.05 : 0));
                const d = Math.min(x.d, whole - b);
                if (plucked) hit(desk, b, n, v);
                else {
                  const rest = !t.notes[i + 1]?.tie;
                  put(row(desk, 'solo'), b, d * (rest ? 0.9 : 1), n, v, x.tie, d <= 0.34 ? { a: 0.03 } : null);
                }
              });
          } else if (kind === 'pad') {
            const seat = seats[desk] || [],
              many = Math.min(seat.length, Number(rest[0]) || seat.length),
              gain = Number(rest[1]) || 1;
            for (const c of harmony) {
              const v = level(c.b + c.d * 0.4) * gain,
                used = [],
                others = (held[c.b] ??= []);
              for (let i = 0; i < many; i++) {
                const [who, low, high] = seat[seat.length - 1 - i],
                  id = who + desk + i,
                  before = last[id];
                // Parts choose the nearest free note of the chord, so that common notes stay where they are.
                const free = c.tones.filter((x) => !used.includes(x) || used.length >= c.tones.length);
                const n =
                  near(before ?? (low + high) / 2, free.length ? free : c.tones, low, high, others) ??
                  near((low + high) / 2, c.tones, low - 6, high + 6, others);
                used.push(((n % 12) + 12) % 12);
                others.push(n);
                const notes = row(who, desk + i),
                  t = clock(c.b),
                  end = notes.at(-1);
                if (before === n && end && Math.abs(end.t + end.d - t) < 0.05 && end.d < 60 / piece.bpm * beats * 2.2) end.d = clock(c.b + c.d) - end.t;
                else put(notes, c.b, c.d, n, v * (i === 0 || i === many - 1 ? 1 : 0.88), before !== undefined && !!end && Math.abs(end.t + end.d - t) < 0.05);
                last[id] = n;
              }
            }
          } else if (kind === 'guide') {
            const gain = Number(rest[0]) || 1,
              home = { cellos: 55, violas: 60, seconds: 67, violins: 72, bassoon: 53, clarinet: 65, horns: 57, gamba: 57, women: 69, men: 55, anglais: 62, glass: 79 }[desk] || 60;
            harmony.forEach((c, i) => {
              const inner = c.tones.filter((_, k) => k),
                n = near(last[parts] ?? home, inner, home - 8, home + 8) ?? home,
                after = harmony[i + 1] && near(n, harmony[i + 1].tones.filter((_, k) => k), home - 8, home + 8),
                step = after && Math.abs(after - n) >= 3 && Math.abs(after - n) <= 5 && c.d >= 2 ? near((after + n) / 2, scale, Math.min(n, after) + 1, Math.max(n, after) - 1) : null;
              const v = level(c.b) * gain;
              put(row(desk, 'guide'), c.b, step ? c.d - 1 : c.d, n, v, i > 0);
              if (step) put(row(desk, 'guide'), c.b + c.d - 1, 1, step, v * 0.95, true);
              last[parts] = n;
            });
          } else if (['long', 'pulse', 'fifths', 'walk'].includes(kind)) {
            const gain = Number(rest[0]) || 1,
              lowest = { basses: 28, cellos: 36, bassoon: 36, trombones: 38, timpani: 40, harp: 31, lute: 40, men: 40 }[desk] || 31;
            for (const [i, c] of harmony.entries()) {
              const n = lowest + ((((c.bass - lowest) % 12) + 12) % 12),
                fifth = c.tones.includes((c.root + 7) % 12) ? c.root + 7 : c.root + 6,
                high = n + (((((fifth - n) % 12) + 12) % 12) || 12),
                steps = kind === 'long' ? [[0, c.d, n, 1]]
                  : kind === 'pulse' ? Array.from({ length: Math.round(c.d) }, (_, k) => [k, 1, n, k ? 0.8 : 1])
                  : kind === 'fifths' ? (beats % 3 === 0 && c.d >= 3 ? [[0, c.d * 2 / 3, n, 1], [c.d * 2 / 3, c.d / 3, high, 0.75]] : [[0, c.d / 2, n, 1], [c.d / 2, c.d / 2, high, 0.8]])
                  : [];
              if (kind === 'walk') {
                // Steps of the scale towards the next root.
                const goal = harmony[(i + 1) % harmony.length],
                  to = lowest + ((((goal.bass - lowest) % 12) + 12) % 12);
                let here = n;
                for (let k = 0; k < Math.round(c.d); k++) {
                  steps.push([k, 1, here, k ? 0.82 : 1]);
                  const left = Math.round(c.d) - k - 1,
                    aim = left ? here + (to - here) / left : to;
                  here = left === 1 ? near(to + (to > here ? -2 : 2), scale, lowest - 3, lowest + 16) : near(aim, k % 2 ? c.tones : scale, lowest - 3, lowest + 16);
                }
              }
              for (const [b, d, pitch, strength] of steps) {
                const v = level(c.b + b) * gain * strength;
                if (plucked) hit(desk, c.b + b, pitch, v);
                else put(row(desk, 'bass'), c.b + b, d * (kind === 'long' ? 1 : 0.86), pitch, v, kind === 'long' && i > 0, kind === 'long' ? null : { a: 0.07 });
              }
            }
          } else if (kind === 'fig' || kind === 'short') {
            const [figure, per, loud] = rest,
              step = 1 / Number(per),
              gain = Number(loud) || 1,
              low = { harp: 45, lute: 45, dulcimer: 55, celesta: 72, pizzicato: 40, violins: 62, seconds: 57, violas: 50, cellos: 38, basses: 28, glass: 72, bells: 55, anvil: 74, timpani: 41, trombones: 41, horns: 53 }[desk] || 48;
            const count = Math.round(whole / step);
            for (let i = 0; i < count; i++) {
              const digit = figure[i % figure.length];
              if (digit === '.') continue;
              const b = i * step,
                c = at(b),
                ladder = [];
              const root = low + ((((c.bass - low) % 12) + 12) % 12);
              for (let n = root; n < root + 40; n++) if (n === root || c.tones.includes(n % 12)) ladder.push(n);
              const n = ladder[parseInt(digit, 16)] ?? ladder.at(-1),
                v = level(b) * gain * (i % figure.length === 0 ? 1.08 : Math.abs(b - Math.round(b)) < 0.01 ? 0.96 : 0.86);
              if (plucked) hit(desk, b, n, v);
              else put(row(desk, 'fig' + w), b, step * (kind === 'short' ? 0.52 : 0.96), n, v, false, kind === 'short' ? { a: 0.028, r: 0.09 } : { a: 0.05 });
            }
          } else if (kind === 'beat') {
            const [figure, per, loud] = rest,
              step = 1 / Number(per),
              gain = Number(loud) || 1;
            for (let i = 0; i < Math.round(whole / step); i++) {
              const mark = figure[i % figure.length];
              if (mark === '.') continue;
              const b = i * step,
                c = at(b),
                n = desk === 'timpani' ? 41 + ((((c.bass - 41) % 12) + 12) % 12) : 60 - key,
                v = level(b) * gain * { X: 1.15, x: 0.92, o: 0.62, r: 0.5 }[mark];
              if (mark === 'r') for (let k = 0; k < 4; k++) hit(desk, b + (k * step) / 4, n, v * (0.8 + k * 0.12));
              else hit(desk, b, n, v);
            }
          } else if (kind === 'swell' || kind === 'crash') {
            const long = clock(whole) - clock(Math.max(0, whole - beats * 2)),
              v = (kind === 'swell' ? to : from) * (Number(rest[0]) || 1);
            blows.push(kind === 'swell' ? { desk, t: clock(whole) - long, d: long * 1.25, v, gain: 1, rise: 0.8 } : { desk, t: clock(0), d: 4.5, v, gain: 1.3, rise: 0.004 });
          } else if (kind === 'sweep') {
            // A hand drawn up the harp into the next section.
            const c = harmony.at(-1),
              gain = Number(rest[0]) || 0.7,
              run = [];
            for (let n = 48; n < 92; n++) if (c.tones.includes(n % 12)) run.push(n);
            run.forEach((n, i) => hit(desk, whole - beats * 0.75 * (1 - i / run.length), n, to * gain * (0.6 + (0.5 * i) / run.length)));
          } else if (kind === 'toll') {
            const gain = Number(rest[0]) || 1;
            for (const c of harmony) if (Math.abs(c.b % beats) < 0.01) hit(desk, c.b, 60 + ((c.root + 12) % 12), level(c.b) * gain);
          } else throw new Error('Unknown pattern ' + desk + ' ' + words);
        }
      marks.push({ t: time, name: section.name || String(s) });
      time = clock(whole);
    }
    const lines = [...rows.values()];
    for (const x of lines) {
      x.notes.sort((a, b) => a.t - b.t);
      // Nobody plays two notes at once: an earlier one gives way.
      x.notes.forEach((n, i) => {
        const after = x.notes[i + 1];
        if (after && n.t + n.d > after.t) n.d = Math.max(0.03, after.t - n.t);
      });
    }
    for (const { desk, gain } of piece.mix || []) for (const x of [...lines, ...blows]) if (x.desk === desk) x.gain *= gain;
    return {
      lines, blows, marks, length: time, room: piece.room, wet: piece.wet, level: piece.level,
      bar: (beats * 60) / piece.bpm, again: piece.again === undefined ? undefined : marks[piece.again].t,
    };
  }
  return { read, tune, chords };
}
