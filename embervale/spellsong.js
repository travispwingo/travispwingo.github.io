// What magic sounds like. Each school has three moments: `cast` gathers while the hands move, `release` lets go and
// `hit` arrives. Started from its source text in the sound worker; it uses only the workshop `K`.
export function spellsong(K) {
  const { hz, tone, breath, strike, grains, throat } = K;
  const BELL = [[1, 1, 1.1], [2.76, 0.4, 0.6], [5.4, 0.2, 0.3]],
    CHOIR = [0, 1, 0.42, 0.1, 0.17, 0.05],
    GLASS = [0, 1, 0.02, 0.13, 0, 0.05],
    FLUTE = [0, 1, 0.17, 0.068, 0.018];
  const thud = (o, t, f, gain, length = 0.3) => tone(o, t,
    { f: [f, Math.max(26, f * 0.32)], length, gain: gain * 0.52, partials: [0, 1, 0.3, 0.14, 0.06],
    attack: 0.004, bend: 6 });
  const held = (o, t, notes, length, gain, partials, attack) => {
    for (const n of notes) for (const d of [0.9965, 1.0035]) tone(o, t,
      { f: hz(n) * d, length, gain: gain / 2, partials, attack, bend: 2.5, wobble: 0.004, rate: 5.3 });
  };
  const sparks = (o, t, count, spread, gain, seed) => grains(o, t,
    { count, spread, f: [2200, 5600], q: 4, length: 0.02, gain, seed: seed | 0 });
  const schools = {
    fire: {
      cast: [1.2, (o, a) => {
        breath(o, 0, { f: [[0, 180], [0.7, a(800, 1000)], [1, 420]], q: 0.7, kind: 'low', length: 1.15,
          gain: 1, attack: 0.5, bend: 2, rough: 0.4, beat: 17, seed: a(1, 99) });
        sparks(o, 0.1, 12, 0.95, 0.7, a(1, 99));
      }],
      release: [0.9, (o, a) => {
        breath(o, 0, { f: [[0, 300], [0.25, a(1700, 2200)], [1, 300]], q: 0.6, kind: 'low', length: 0.8,
          gain: 1.2, attack: 0.09, bend: 3, seed: a(1, 99) });
        tone(o, 0, { f: [92, 170], length: 0.5, gain: 0.35, partials: [0, 1, 0, 0.11], attack: 0.1 });
        sparks(o, 0.05, 6, 0.4, 0.6, a(1, 99));
      }],
      hit: [1, (o, a) => {
        breath(o, 0, { f: [a(1500, 1900), 140], q: 0.6, kind: 'low', length: 0.75, gain: 1.3, attack: 0.006,
          seed: a(1, 99) });
        thud(o, 0, a(98, 112), 1.1, 0.45);
        sparks(o, 0.06, 10, 0.6, 0.6, a(1, 99));
      }],
    },
    frost: {
      cast: [1.2, (o, a) => {
        breath(o, 0, { f: [a(4600, 5400), 7600], q: 2, length: 1.1, gain: 0.5, attack: 0.5, bend: 2,
          seed: a(1, 99) });
        for (let i = 0; i < 7; i++) strike(o, i * 0.13, hz(84 + [0, 5, 7, 12, 3, 10, 15][i]), 0.2, BELL,
          i + 1);
      }],
      release: [0.9, (o, a) => {
        breath(o, 0, { f: [2400, 7800], q: 1.4, length: 0.5, gain: 0.8, attack: 0.12, bend: 3,
          seed: a(1, 99) });
        for (const [i, n] of [86, 91, 95, 98].entries()) strike(o, i * 0.045, hz(n), 0.24, BELL, i + 1);
      }],
      hit: [0.9, (o, a) => {
        breath(o, 0, { f: [a(4800, 5600), 2200], q: 0.8, length: 0.2, gain: 0.8, attack: 0.002,
          seed: a(1, 99) });
        for (let i = 0; i < 6; i++) strike(o, i * a(0.02, 0.045), a(2100, 4600), 0.22,
          [[1, 1, 0.4], [2.76, 0.4, 0.2]], a(1, 99) | 0);
        thud(o, 0, 150, 0.7, 0.2);
      }],
    },
    arcane: {
      cast: [1.3, (o, a) => {
        for (const d of [0.992, 1.009, 1.503]) tone(o, 0,
          { f: [[0, 220 * d], [1, a(430, 470) * d]], length: 1.25, gain: 0.35, partials: GLASS, attack: 0.5,
          bend: 2, wobble: 0.02, rate: 7 });
        breath(o, 0, { f: [700, 2800], q: 4, length: 1.2, gain: 0.5, attack: 0.6, bend: 2, seed: a(1, 99) });
      }],
      release: [1, (o, a) => {
        for (const d of [0.995, 1.005]) tone(o, 0,
          { f: [290 * d, a(840, 920) * d], length: 0.6, gain: 0.4, partials: GLASS, attack: 0.05 });
        for (const [i, n] of [69, 76, 81, 88].entries()) tone(o, 0.03 + i * 0.06,
          { f: hz(n), length: 0.7, gain: 0.25, partials: GLASS, attack: 0.004 });
        breath(o, 0, { f: [900, 3800], q: 3, length: 0.5, gain: 0.5, attack: 0.2, seed: a(1, 99) });
      }],
      hit: [0.9, (o, a) => {
        tone(o, 0, { f: [a(900, 1050), 200], length: 0.42, gain: 0.7, partials: GLASS, attack: 0.003 });
        strike(o, 0.01, hz(83), 0.3, BELL, 3);
        thud(o, 0, 130, 0.9, 0.26);
        breath(o, 0, { f: [3200, 900], q: 1, length: 0.12, gain: 0.5, attack: 0.002, seed: a(1, 99) });
      }],
    },
    light: {
      cast: [1.4, (o, a) => {
        held(o, 0, [62, 69, 74], 1.35, 0.4, CHOIR, 0.5);
        breath(o, 0.1, { f: [3800, 6400], q: 2, length: 1.2, gain: 0.16, attack: 0.6, seed: a(1, 99) });
      }],
      release: [1.3, (o) => {
        held(o, 0, [62, 69, 74, 78], 1.2, 0.36, CHOIR, 0.07);
        for (const [i, n] of [86, 90, 93].entries()) strike(o, 0.03 + i * 0.05, hz(n), 0.2, BELL, i + 1);
      }],
      hit: [1, (o, a) => {
        for (const [i, n] of [74, 81, 86].entries()) strike(o, 0, hz(n), 0.3, BELL, i + 1);
        breath(o, 0, { f: [5200, 3000], q: 0.8, length: 0.3, gain: 0.4, attack: 0.003, seed: a(1, 99) });
        thud(o, 0, 145, 0.8, 0.24);
      }],
    },
    life: {
      cast: [1.3, (o, a) => {
        held(o, 0, [65, 69, 72], 1.25, 0.36, FLUTE, 0.5);
        breath(o, 0, { f: [1200, 2600], q: 1.4, length: 1.2, gain: 0.2, attack: 0.6, rough: 0.4, beat: 11,
          seed: a(1, 99) });
      }],
      release: [1.4, (o) => {
        for (const [i, n] of [74, 78, 81, 86, 90].entries()) tone(o, i * 0.065,
          { f: hz(n), length: 1, gain: 0.3, partials: FLUTE, attack: 0.02, wobble: 0.004 });
        held(o, 0, [62, 69], 1.3, 0.22, CHOIR, 0.2);
      }],
      hit: [1, (o) => { for (const [i, n] of [78, 81, 86].entries()) tone(o, i * 0.05,
        { f: hz(n), length: 0.8, gain: 0.34, partials: FLUTE, attack: 0.012 }); }],
    },
    shadow: {
      cast: [1.3, (o, a) => {
        for (const d of [1, 1.06]) throat(o, 0, { f: [[0, 74 * d], [0.6, a(104, 118) * d], [1, 82 * d]],
          length: 1.25, gain: 0.7, rough: 0.5, press: 6, air: 0.9, attack: 0.5, bend: 1.5,
          mouth: [[[320, 620], 4, 1], [1300, 6, 0.5]] });
        breath(o, 0, { f: [240, 900], q: 2.6, length: 1.2, gain: 0.7, attack: 0.6, bend: 2, seed: a(1, 99) });
      }],
      release: [0.95, (o, a) => {
        for (const d of [0.99, 1.012]) tone(o, 0, { f: [210 * d, 66 * d], length: 0.8, gain: 0.4,
          partials: [0, 1, 0.8, 0.62, 0.5, 0.36, 0.28, 0.2], attack: 0.05 });
        breath(o, 0, { f: [900, 220], q: 2.2, length: 0.8, gain: 0.7, attack: 0.08, seed: a(1, 99) });
      }],
      hit: [0.95, (o, a) => {
        tone(o, 0, { f: [180, 54], length: 0.7, gain: 0.5, partials: [0, 1, 0.8, 0.62, 0.5, 0.36, 0.28],
          attack: 0.004 });
        breath(o, 0, { f: [1500, 240], q: 1.4, length: 0.5, gain: 0.9, attack: 0.004, seed: a(1, 99) });
        thud(o, 0, 100, 1, 0.36);
      }],
    },
    storm: {
      cast: [1.2, (o, a) => {
        breath(o, 0, { f: [120, 340], q: 0.7, kind: 'low', length: 1.15, gain: 1, attack: 0.6, bend: 2,
          rough: 0.5, beat: 13, seed: a(1, 99) });
        grains(o, 0.1, { count: 16, spread: 1, f: [2600, 6800], q: 2, length: 0.012, gain: 0.5,
          seed: a(1, 99) | 0 });
      }],
      release: [1.3, (o, a) => {
        breath(o, 0, { f: [a(3200, 3900), 700], q: 0.4, length: 0.24, gain: 1.1, attack: 0.002,
          seed: a(1, 99) });
        breath(o, 0.04, { f: [160, 60], q: 0.7, kind: 'low', length: 1.2, gain: 1.4, attack: 0.03,
          seed: a(1, 99) });
      }],
      hit: [1.4, (o, a) => {
        breath(o, 0, { f: [a(3600, 4600), 600], q: 0.4, length: 0.26, gain: 1.2, attack: 0.001,
          seed: a(1, 99) });
        grains(o, 0.02, { count: 9, spread: 0.3, f: [1800, 5200], q: 1.4, length: 0.016, gain: 0.9,
          seed: a(1, 99) | 0 });
        breath(o, 0.05, { f: [190, 56], q: 0.7, kind: 'low', length: 1.3, gain: 1.6, attack: 0.03,
          rough: 0.35, beat: 9, seed: a(1, 99) });
      }],
    },
    nature: {
      cast: [1.2, (o, a) => {
        breath(o, 0, { f: [1300, 3000], q: 1, length: 1.15, gain: 0.8, attack: 0.55, bend: 2, rough: 0.55,
          beat: 14, seed: a(1, 99) });
        for (const [i, n] of [57, 64, 69].entries()) tone(o, i * 0.2,
          { f: hz(n), length: 0.8, gain: 0.3, partials: [0, 1, 0.42, 0.2, 0.12], attack: 0.01 });
      }],
      release: [0.8, (o, a) => {
        breath(o, 0, { f: [1400, 3200], q: 1.2, length: 0.45, gain: 0.8, attack: 0.1, seed: a(1, 99) });
        for (const [i, n] of [64, 67, 71].entries()) tone(o, i * 0.06,
          { f: hz(n), length: 0.6, gain: 0.35, partials: [0, 1, 0.42, 0.2, 0.12], attack: 0.004 });
      }],
      hit: [0.7, (o, a) => {
        grains(o, 0, { count: 9, spread: 0.24, f: [900, 3000], q: 4, length: 0.03, gain: 0.9,
          seed: a(1, 99) | 0 });
        breath(o, 0, { f: [900, 2400], q: 1.4, length: 0.24, gain: 0.7, attack: 0.02, seed: a(1, 99) });
        thud(o, 0, 135, 0.8, 0.2);
      }],
    },
    venom: {
      cast: [1, (o, a) => {
        breath(o, 0, { f: [2400, 3800], q: 1.2, length: 0.95, gain: 0.6, attack: 0.4, bend: 2,
          seed: a(1, 99) });
        for (let i = 0; i < 8; i++) tone(o, i * 0.11,
          { f: [a(240, 420), a(560, 800)], length: 0.09, gain: 0.35, attack: 0.012, bend: 4 });
      }],
      release: [0.55, (o, a) => {
        breath(o, 0, { f: [2700, 5200], q: 1.8, length: 0.35, gain: 0.8, attack: 0.02, seed: a(1, 99) });
        tone(o, 0, { f: [330, 130], length: 0.3, gain: 0.5, partials: [0, 1, 0, 0.11], attack: 0.01 });
      }],
      hit: [0.6, (o, a) => {
        breath(o, 0, { f: [850, 2400], q: 1.6, length: 0.22, gain: 1, attack: 0.004, seed: a(1, 99) });
        for (let i = 0; i < 5; i++) tone(o, 0.03 + i * 0.055,
          { f: [a(260, 460), a(560, 820)], length: 0.08, gain: 0.45, attack: 0.008, bend: 4 });
      }],
    },
    arrow: {
      // A bowstring drawn tight, then let go.
      cast: [0.6, (o, a) => {
        throat(o, 0, { f: [a(60, 76), a(120, 150)], length: 0.5, gain: 0.6, rough: 0.6, press: 26, air: 0.04,
          attack: 0.12, bend: 1.5, mouth: [[520, 6, 1], [1300, 7, 0.8], [2400, 7, 0.4]] });
        breath(o, 0, { f: [1200, 2100], q: 3, length: 0.45, gain: 0.35, attack: 0.25, bend: 2,
          seed: a(1, 99) });
      }],
      release: [0.5, (o, a) => {
        strike(o, 0, a(175, 205), 0.9, [[1, 1, 0.16], [2.02, 0.7, 0.12], [3.05, 0.5, 0.08], [4.1, 0.3, 0.05]],
          4);
        breath(o, 0.01, { f: [a(1700, 2200), 4600], q: 1.4, length: 0.24, gain: 0.8, attack: 0.05,
          seed: a(1, 99) });
      }],
    },
    wind: {
      cast: [1.2, (o, a) => breath(o, 0, { f: [[0, 300], [0.7, a(900, 1200)], [1, 600]], q: 1.4, length: 1.15,
        gain: 1, attack: 0.6, bend: 2, seed: a(1, 99) })],
      release: [0.9, (o, a) => breath(o, 0, { f: [[0, 420], [0.4, a(1900, 2400)], [1, 500]], q: 0.8,
        length: 0.8, gain: 1.1, attack: 0.2, bend: 3, seed: a(1, 99) })],
      hit: [0.8, (o, a) => {
        breath(o, 0, { f: [a(1500, 1900), 260], q: 0.6, length: 0.65, gain: 1.1, attack: 0.02,
          seed: a(1, 99) });
        thud(o, 0, 110, 0.8, 0.3);
      }],
    },
    ward: {
      cast: [1.2, (o) => held(o, 0, [57, 64, 69], 1.15, 0.4, CHOIR, 0.45)],
      release: [1.4, (o, a) => {
        held(o, 0, [57, 64, 69], 1.2, 0.42, CHOIR, 0.05);
        strike(o, 0, hz(81), 0.32, BELL, 2);
        breath(o, 0, { f: [1200, 3600], q: 2, length: 0.4, gain: 0.4, attack: 0.08, seed: a(1, 99) });
        thud(o, 0, 120, 0.5, 0.24);
      }],
    },
    steel: {
      cast: [0.5, (o, a) => breath(o, 0, { f: [2200, 5200], q: 2.4, length: 0.4, gain: 0.8, attack: 0.2,
        bend: 3, seed: a(1, 99) })],
      release: [0.55, (o, a) => {
        breath(o, 0, { f: [[0, 700], [0.45, a(2400, 3200)], [1, 900]], q: 1, length: 0.32, gain: 1,
          attack: 0.1, bend: 3, seed: a(1, 99) });
        strike(o, 0.03, a(1400, 1700), 0.12, [[1, 1, 0.3], [2.3, 0.5, 0.2]], 3);
      }],
    },
    blood: {
      cast: [0.6, (o, a) => throat(o, 0, { f: [90, 130], length: 0.5, gain: 0.8, rough: 0.8, press: 8,
        air: 0.5, attack: 0.15, mouth: [[500, 4, 1], [1200, 5, 0.6]] })],
      release: [0.5, (o, a) => breath(o, 0, { f: [[0, 600], [0.4, a(1700, 2200)], [1, 500]], q: 1,
        length: 0.36, gain: 1, attack: 0.1, bend: 3, seed: a(1, 99) })],
    },
  };
  const others = {
    portal: [2.6, -15, 1, (o) => {
      for (const [f, end] of [[78, 312], [117, 470], [156, 622]]) for (const d of [0.997, 1.004]) tone(o, 0,
        { f: [f * d, end * d], length: 2.3, gain: 0.35, partials: CHOIR, attack: 1, bend: 2.5 });
      breath(o, 0, { f: [240, 3000], q: 1.8, length: 2.3, gain: 0.9, attack: 1.3, bend: 3 });
      for (const [i, n] of [74, 81, 86].entries()) strike(o, 1.4 + i * 0.08, hz(n), 0.26, BELL, i + 1);
    }],
    progress: [1, -21, 1, (o) => { for (const [i, n] of [77, 84].entries()) strike(o, i * 0.1, hz(n), 0.6,
      [[1, 1, 0.9], [2.005, 0.3, 0.5], [3.01, 0.12, 0.3]], i + 1); }],
    // The blade of a hero's rage, and the roar that goes with a summons.
    roar: [1.7, -12.5, 3, (o, a) => throat(o, 0, { f: [[0, 74], [0.3, a(120, 140)], [1, 62]], length: 1.5,
      gain: 1, rough: 0.7, flutter: 0.25, beat: 23, press: 7, air: 0.3, drive: 2.6, attack: 0.09,
      mouth: [[[430, 700], 3, 1], [[900, 1300], 4, 0.8], [2400, 5, 0.35]],
      shape: [[0, 0.5], [0.3, 1], [1, 0.3]] })],
  };
  // The later abilities have a voice of their own over that of their school.
  const HORN = [0, 1, 0.75, 0.5, 0.36, 0.22, 0.12];
  const horn = (o, t, n, length, gain) => held(o, t, [n, n + 12], length, gain, HORN, 0.09);
  const bells = (o, t, notes, gap, gain) => { for (const [i, n] of notes.entries()) strike(o, t + i * gap, hz(n), gain, BELL,
    i + 1); };
  const tunes = {
    sunder: [0.9, (o, a) => {
      for (let i = 0; i < 4; i++) strike(o, 0.12 + i * 0.03, a(700, 1500), 0.4, [[1, 1, 0.3], [2.4, 0.6, 0.2], [4.1, 0.3, 0.1]], i + 1);
      thud(o, 0.1, 120, 1.1, 0.4);
    }],
    round: [1, (o, a) => { for (let i = 0; i < 3; i++) breath(o, i * 0.13, { f: [[0, 500], [0.4, a(1900, 2700)], [1, 400]], q: 0.9,
      length: 0.42, gain: 1, attack: 0.12, bend: 3, seed: a(1, 99) }); }],
    colours: [2.2, (o) => {
      horn(o, 0, 50, 0.5, 0.5);
      horn(o, 0.42, 57, 1.5, 0.6);
      thud(o, 0, 90, 1.1, 0.5);
      thud(o, 0.42, 80, 1.2, 0.6);
    }],
    skysteel: [0.9, (o, a) => breath(o, 0, { f: [[0, 400], [0.7, a(1800, 2300)], [1, 900]], q: 1.6, length: 0.5, gain: 0.9,
      attack: 0.2, bend: 2, rough: 0.7, beat: 19, seed: a(1, 99) })],
    oath: [2.2, (o) => {
      held(o, 0, [45, 52, 57], 2, 0.5, CHOIR, 0.2);
      bells(o, 0.05, [57, 64], 0.24, 0.5);
    }],
    flight: [0.7, (o, a) => tone(o, 0.02, { f: [a(2100, 2400), 900], length: 0.5, gain: 0.16, partials: FLUTE, attack: 0.02 })],
    whistle: [1.1, (o, a) => {
      tone(o, 0, { f: [[0, 1250], [0.3, 2300], [1, 2250]], length: 0.34, gain: 0.42, partials: [0, 1, 0.05], attack: 0.03, wobble: 0.01, rate: 24 });
      tone(o, 0.42, { f: [[0, 2300], [0.6, 2700], [1, 1500]], length: 0.5, gain: 0.42, partials: [0, 1, 0.05], attack: 0.03 });
      breath(o, 0, { f: [2300, 2600], q: 9, length: 0.9, gain: 0.2, attack: 0.05, seed: a(1, 99) });
    }],
    rain: [1.2, (o, a) => { for (let i = 0; i < 9; i++) breath(o, a(0, 0.75), { f: [a(2600, 4200), a(700, 1100)], q: 2.4,
      length: 0.2, gain: 0.5, attack: 0.1, bend: 2, seed: i + 1 }); }],
    quarry: [1.6, (o) => {
      horn(o, 0, 45, 1.3, 0.5);
      for (const t of [0, 0.22, 0.6]) thud(o, t, 76, 1.2, 0.4);
    }],
    thunderstring: [1.6, (o, a) => breath(o, 0.1, { f: [240, 48], q: 0.6, kind: 'low', length: 1.4, gain: 1.5, attack: 0.02,
      rough: 0.5, beat: 11, seed: a(1, 99) })],
    lance: [0.9, (o, a) => {
      breath(o, 0, { f: [7600, 1900], q: 1.8, length: 0.4, gain: 0.7, attack: 0.02, seed: a(1, 99) });
      bells(o, 0.16, [98, 91, 86, 79], 0.03, 0.3);
    }],
    surge: [1.6, (o) => {
      for (const d of [0.99, 1, 1.013]) tone(o, 0, { f: [110 * d, 880 * d], length: 1.2, gain: 0.3, partials: GLASS, attack: 0.5, bend: 3 });
      bells(o, 0.7, [81, 85, 88, 93], 0.06, 0.24);
    }],
    creep: [1.4, (o, a) => breath(o, 0, { f: [[0, 240], [0.5, a(900, 1200)], [1, 300]], q: 0.7, kind: 'low', length: 1.3, gain: 1.2,
      attack: 0.3, rough: 0.6, beat: 14, seed: a(1, 99) })],
    moonlight: [2.4, (o) => {
      held(o, 0, [69, 76, 81], 2.2, 0.24, GLASS, 0.4);
      bells(o, 0.1, [93, 88, 85, 81, 76], 0.17, 0.2);
    }],
    comet: [2.6, (o, a) => {
      tone(o, 0, { f: [1500, 180], length: 0.55, gain: 0.3, partials: GLASS, attack: 0.2 });
      breath(o, 0.42, { f: [a(1500, 1900), 70], q: 0.5, kind: 'low', length: 1.9, gain: 1.8, attack: 0.01, seed: a(1, 99) });
      thud(o, 0.42, 64, 2, 1);
    }],
    answer: [1.2, (o) => bells(o, 0, [74, 86, 93], 0.05, 0.34)],
    choir: [2.6, (o) => { for (const [t, notes] of [[0, [62, 66, 69]], [0.5, [62, 67, 71]], [1, [62, 66, 69, 74]]])
      held(o, t, notes, t < 1 ? 0.8 : 1.5, 0.34, CHOIR, 0.12); }],
    wings: [1.8, (o, a) => {
      for (const t of [0, 0.26]) breath(o, t, { f: [[0, 200], [0.4, a(700, 900)], [1, 240]], q: 0.7, length: 0.4, gain: 1.1,
        attack: 0.12, bend: 2, seed: a(1, 99) });
      held(o, 0.1, [69, 74, 78], 1.5, 0.22, CHOIR, 0.4);
    }],
    noon: [2.4, (o) => {
      strike(o, 0, hz(50), 0.8, [[1, 1, 2], [2.01, 0.6, 1.4], [2.76, 0.5, 1], [5.4, 0.2, 0.5]], 1);
      held(o, 0, [62, 69, 74], 1.8, 0.22, CHOIR, 0.3);
    }],
    seconddawn: [3.2, (o) => {
      held(o, 0, [50, 57, 62, 66], 1.4, 0.34, CHOIR, 0.4);
      held(o, 0.9, [50, 62, 66, 69, 74], 2.1, 0.36, CHOIR, 0.3);
      bells(o, 0.9, [86, 90, 93, 98], 0.09, 0.26);
    }],
  };
  for (const [id, [long, make]] of Object.entries(tunes)) others['tune.' + id] = [long, -20, 2, make];
  const force = { cast: -23, release: -19.5, hit: -18.5 };
  const recipes = Object.fromEntries(Object.entries(others).map(([name, [long, level, takes, make]]) => [name,
    { long, level, takes, make }]));
  for (const [school, moments] of Object.entries(schools))
    for (const [moment, [long, make]] of Object.entries(moments)) recipes[moment + '.' + school] = { long,
      make, level: force[moment], takes: moment === 'hit' ? 4 : 2 };
  return recipes;
}
