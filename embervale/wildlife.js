// What a place says by itself: birds, frogs, insects, drips, embers and thunder as single calls, and water, fire,
// leaves, rain and talk as rounds that never end. Started from its source text in the sound worker; it uses only `K`.
export function wildlife(K) {
  const { rate, tone, breath, strike, grains, throat, hz, loop, chance } = K;
  const REED = [0, 1, 0.3, 0.12, 0.05];
  const whistle = (o, t, points, length, gain, wobble = 0, speed = 20) => tone(o, t,
    { f: points, length, gain, partials: [0, 1, 0.05, 0.015], attack: Math.min(0.02, length * 0.25),
    bend: 2.5, wobble, rate: speed });
  const calls = {
    // ——— By day ———
    finch: [1.3, 6, (o, a) => {
      const f = a(2900, 3900);
      let t = 0;
      for (let i = 0; i < 4 + a(0, 4); i++) {
        whistle(o, t, [[0, f * a(0.9, 1.1)], [0.5, f * a(1.1, 1.35)], [1, f * a(0.75, 0.95)]], a(0.06, 0.12),
          0.8);
        t += a(0.1, 0.17);
      }
    }],
    // A thrush says everything twice.
    thrush: [2.2, 6, (o, a) => {
      let t = 0;
      for (let k = 0; k < 3; k++) {
        const f = a(1900, 3000),
          g = f * a(0.7, 1.4),
          l = a(0.12, 0.2);
        for (let i = 0; i < 2; i++) {
          whistle(o, t, [[0, f], [0.5, g], [1, f * 0.95]], l, 0.8, a(0, 0.05), a(18, 40));
          t += l + 0.06;
        }
        t += a(0.12, 0.25);
      }
    }],
    warbler: [1.6, 5, (o, a) => {
      const f = a(3400, 4600);
      for (let i = 0; i < 16; i++) whistle(o, i * 0.075,
        [[0, f * (1 + 0.012 * i)], [1, f * (0.72 + 0.01 * i)]], 0.055, 0.35 + 0.03 * i);
    }],
    cuckoo: [1, 2, (o, a) => {
      const n = a(74, 76.5);
      tone(o, 0, { f: hz(n), length: 0.24, gain: 1, partials: [0, 1, 0.16, 0.05], attack: 0.04, bend: 1.5 });
      tone(o, 0.36, { f: hz(n - 4), length: 0.36, gain: 0.95, partials: [0, 1, 0.16, 0.05], attack: 0.04,
        bend: 1.5 });
    }],
    woodpecker: [1, 3, (o, a) => {
      for (let i = 0; i < 13; i++) strike(o, i * 0.052 * (1 - i * 0.012), a(980, 1150),
        0.5 + 0.3 * Math.sin(i / 4), [[1, 1, 0.04], [2.3, 0.5, 0.03]], i + 1);
    }],
    crow: [1.1, 4, (o, a) => {
      for (const t of a(0, 1) > 0.5 ? [0, 0.36] : [0, 0.3, 0.6]) throat(o, t,
        { f: [[0, a(430, 480)], [0.3, 520], [1, 390]], length: 0.24, gain: 1, rough: 0.75, press: 7, air: 0.3,
        drive: 1.8, attack: 0.02, mouth: [[1250, 3, 1], [2300, 4, 0.7], [3600, 5, 0.25]] });
    }],
    hawk: [1.6, 3, (o, a) => throat(o, 0, { f: [[0, 2100], [0.12, a(2900, 3200)], [1, 1750]], length: 1.35,
      gain: 1, rough: 0.35, press: 2, air: 0.25, attack: 0.03, bend: 1.6,
      mouth: [[2700, 2, 1], [5000, 3, 0.4]] })],
    // ——— By night ———
    owl: [2.6, 4, (o, a) => {
      const f = a(330, 390);
      for (const [t, l] of [[0, 0.42], [0.9, 0.16], [1.14, 0.16], [1.4, 0.75]]) tone(o, t,
        { f: [[0, f * 0.96], [0.3, f], [1, f * 0.93]], length: l, gain: 1, partials: [0, 1, 0.12, 0.03],
        attack: 0.05, bend: 1.4, wobble: 0.008, rate: 7 });
    }],
    cricket: [1.4, 6, (o, a) => {
      const f = a(3900, 4900),
        gap = a(0.28, 0.4);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) whistle(o, k * gap + i * 0.034, [f, f * 0.985],
        0.028, 1);
    }],
    katydid: [2, 3, (o, a) => {
      const f = a(5200, 6200);
      breath(o, 0, { f, q: 9, length: 1.9, gain: 1, attack: 0.3, bend: 1.5, rough: 0.95, beat: a(17, 24) });
    }],
    frog: [0.9, 6, (o, a) => {
      const f = a(120, 200);
      for (let i = 0; i < 2 + a(0, 2); i++) throat(o, i * a(0.2, 0.26),
        { f: [[0, f], [0.5, f * 1.5], [1, f * 1.15]], length: 0.17, gain: 1, rough: 0.5, flutter: 0.5,
        beat: 48, press: 7, air: 0.05, drive: 1.5, attack: 0.012,
        mouth: [[a(620, 900), 4, 1], [1900, 5, 0.5]] });
    }],
    peeper: [1.4, 4, (o, a) => {
      const f = a(2500, 3100);
      for (let i = 0; i < 4; i++) whistle(o, i * a(0.28, 0.33), [f * 0.93, f * 1.06], 0.09, 1);
    }],
    // ——— Stone, ice and fire ———
    drip: [0.8, 6, (o, a) => {
      const f = a(850, 1700);
      tone(o, 0, { f: [f, f * 1.75], length: 0.07, gain: 1, attack: 0.004, bend: 4 });
      tone(o, a(0.12, 0.2), { f: [f * 1.1, f * 1.9], length: 0.055, gain: 0.35, attack: 0.004, bend: 4 });
      breath(o, 0, { f: 3600, q: 2, length: 0.02, gain: 0.25, attack: 0.001 });
    }],
    chime: [2.6, 5, (o, a) => {
      const scale = [84, 87, 89, 91, 94, 96, 99];
      for (let i = 0; i < 4; i++) strike(o, i * a(0.12, 0.3), hz(scale[Math.floor(a(0, 7))]), 0.5 - i * 0.08,
        [[1, 1, 1.9], [2.76, 0.25, 0.9], [5.4, 0.08, 0.4]], i + 1);
    }],
    creak: [2.2, 4, (o, a) => {
      throat(o, 0, { f: [[0, a(40, 60)], [0.5, a(80, 130)], [1, 34]], length: a(1, 1.7), gain: 1, rough: 0.8,
        press: 26, air: 0.04, attack: 0.3, bend: 1.5,
        mouth: [[a(500, 700), 9, 1], [a(1500, 1900), 10, 0.8], [3100, 9, 0.4]] });
      strike(o, a(1, 1.6), a(1500, 2300), 0.4, [[1, 1, 0.5], [2.1, 0.5, 0.3], [3.4, 0.3, 0.2]], 2);
    }],
    spark: [1.2, 5, (o, a) => grains(o, 0, { count: 9, spread: 0.9, f: [1400, 5200], q: 5, length: 0.02,
      gain: 1, seed: a(1, 99) | 0 })],
    bubble: [1.6, 5, (o, a) => {
      for (let i = 0, t = 0; i < 4; i++, t += a(0.15, 0.45)) {
        const f = a(70, 150);
        tone(o, t, { f: [f, f * 2.6], length: a(0.12, 0.2), gain: 1, partials: [0, 1, 0.3], attack: 0.03,
          bend: 3 });
        breath(o, t + 0.09, { f: [900, 300], q: 0.8, length: 0.12, gain: 0.35, attack: 0.004, seed: i + 1 });
      }
    }],
    rumble: [4.5, 3, (o, a) => {
      breath(o, 0, { f: [[0, 60], [0.4, a(100, 140)], [1, 50]], q: 0.8, kind: 'low', length: 4.3, gain: 1.4,
        attack: 1.4, bend: 2, rough: 0.5, beat: 6, seed: a(1, 99) });
      throat(o, 0.5, { f: [34, 28], length: 3.2, gain: 0.4, rough: 1, press: 14, air: 0.3, attack: 1,
        mouth: [[110, 2, 1], [260, 3, 0.5]] });
    }],
    moan: [3.4, 3, (o, a) => {
      for (const d of [1, 1.018]) throat(o, 0, { f: [[0, 92 * d], [0.5, a(118, 134) * d], [1, 84 * d]],
        length: 3.2, gain: 0.7, press: 3, air: 0.9, rough: 0.2, attack: 1, bend: 1.3,
        mouth: [[[330, 520], 5, 1], [[850, 1050], 6, 0.5], [2400, 6, 0.2]] });
    }],
    hammer: [1, 4, (o, a) => {
      strike(o, 0, a(1010, 1120), 0.6, [[1, 1, 0.9], [2.71, 0.7, 0.6], [5.15, 0.45, 0.4], [8.4, 0.25, 0.2]],
        a(1, 99) | 0);
      breath(o, 0, { f: 3600, q: 0.9, length: 0.04, gain: 0.7, attack: 0.001, seed: a(1, 99) });
      tone(o, 0, { f: [190, 80], length: 0.1, gain: 0.6, attack: 0.002 });
    }],
    laugh: [1.5, 5, (o, a) => {
      const f = a(130, 230);
      for (let i = 0, t = 0; i < 5; i++, t += a(0.15, 0.19)) throat(o, t,
        { f: [f * (1.3 - i * 0.07), f * (1 - i * 0.05)], length: 0.12, gain: 1 - i * 0.12, press: 5,
        air: 0.35, rough: 0.15, attack: 0.02, mouth: [[a(620, 760), 5, 1], [1200, 6, 0.6],
        [2600, 7, 0.25]] });
    }],
    clink: [0.6, 4, (o, a) => {
      for (const t of [0, a(0.05, 0.12)]) strike(o, t, a(1900, 2900), 0.6,
        [[1, 1, 0.3], [2.32, 0.4, 0.2], [4.1, 0.2, 0.1]], a(1, 99) | 0);
      tone(o, 0, { f: [330, 210], length: 0.08, gain: 0.5, attack: 0.002 });
    }],
    // ——— In the streets and at lonely places ———
    cluck: [1.5, 6, (o, a) => {
      const f = a(410, 500),
        proud = a(0, 1) > 0.65;
      let t = 0;
      for (let i = 0; i < 3 + a(0, 3); i++, t += a(0.14, 0.27))
        throat(o, t, { f: [[0, f * a(0.9, 1)], [0.3, f * a(1.1, 1.25)], [1, f * 0.8]], length: 0.085,
          gain: a(0.5, 0.8), rough: 0.35, press: 5, air: 0.15, attack: 0.008,
          mouth: [[1050, 4, 1], [2300, 5, 0.6]] });
      if (proud) throat(o, t, { f: [[0, f], [0.35, f * 1.75], [1, f * 1.2]], length: 0.36, gain: 1,
        rough: 0.4, press: 5, air: 0.15, attack: 0.03, mouth: [[1200, 3, 1], [2500, 4, 0.7]] });
    }],
    quack: [1.3, 5, (o, a) => {
      const f = a(215, 265);
      for (let i = 0, t = 0; i < 2 + a(0, 3); i++, t += a(0.2, 0.27))
        throat(o, t, { f: [[0, f * 1.08], [0.3, f * 1.12], [1, f * 0.84]], length: 0.16, gain: 1 - i * 0.14,
          rough: 0.5, press: 8, air: 0.15, drive: 1.6, attack: 0.012,
          mouth: [[1150, 5, 1], [2150, 6, 0.8], [3300, 6, 0.35]] });
    }],
    mew: [0.95, 4, (o, a) => {
      const f = a(470, 600);
      throat(o, 0, { f: [[0, f], [0.35, f * a(1.35, 1.55)], [1, f * 0.92]], length: a(0.5, 0.75), gain: 1,
        rough: 0.06, press: 3.4, air: 0.12, attack: 0.07,
        mouth: [[[620, 1150], 4, 1], [[2500, 1700], 5, 0.6], [3600, 6, 0.25]],
        shape: [[0, 0.3], [0.4, 1], [1, 0.1]] });
    }],
    // Wet linen or an old sail that the wind takes hold of and lets go.
    flap: [1.3, 5, (o, a) => {
      for (let i = 0, t = 0; i < 2 + a(0, 3); i++, t += a(0.13, 0.3)) {
        breath(o, t, { f: [a(420, 700), 170], q: 0.7, length: 0.17, gain: a(0.6, 1), attack: 0.012, bend: 3,
          seed: a(1, 99) });
        breath(o, t, { f: a(1700, 2600), q: 0.9, length: 0.05, gain: 0.3, attack: 0.004, seed: a(1, 99) });
      }
    }],
    // The bell of the drowned chapel, moved by nobody.
    bell: [5, 2, (o, a) => strike(o, 0, a(292, 296), 0.8,
      [[0.5, 0.5, 4.2], [1, 1, 3], [1.19, 0.6, 2.4], [1.5, 0.35, 1.8], [2, 0.5, 1.5], [2.74, 0.25, 0.9],
      [4.1, 0.12, 0.5]], 7)],
    // A kettle that has been left on: the lid knocks, and now and then it begins to sing.
    kettle: [2.4, 4, (o, a) => {
      breath(o, 0, { f: 2600, q: 1.2, length: 2.2, gain: 0.35, attack: 0.5, bend: 1.5, rough: 0.7, beat: 13,
        seed: a(1, 99) });
      for (let i = 0; i < 6; i++) strike(o, i * a(0.2, 0.3), a(1500, 1900), a(0.1, 0.3),
        [[1, 1, 0.05], [2.6, 0.5, 0.03]], i + 1);
      tone(o, 0.7, { f: [a(1750, 1900), a(2150, 2300)], length: 1.3, gain: 0.16, partials: [0, 1, 0.1],
        attack: 0.5, bend: 1.5, wobble: 0.01, speed: 9 });
    }],
    // Thunder: a tear if it is near, and then the long roll from hill to hill.
    thunder: [7, 4, (o, a) => {
      breath(o, 0.1, { f: [a(500, 900), 90], q: 0.6, kind: 'low', length: 1.6, gain: 1, attack: 0.08, bend: 3,
        rough: 0.5, beat: 11, seed: a(1, 99) });
      for (let i = 0, t = 0.5; i < 5; i++, t += a(0.5, 1.1)) breath(o, t,
        { f: [a(130, 200), 50], q: 0.7, kind: 'low', length: a(1.4, 2.4), gain: 1.3 - i * 0.18, attack: 0.4,
        bend: 2.5, rough: 0.4, beat: a(5, 9), seed: a(1, 99) });
    }],
  };
  // ——— Rounds without an end ———
  const noise = (o, f, q, gain, seed, kind) => breath(o, 0,
    { f, q, kind, length: o.length / rate + 9, gain, attack: 0.001, bend: 0, seed });
  const rounds = {
    // The moving air itself, to be coloured by filters where it is heard.
    air: [8.7, (o) => {
      let deep = 0;
      const roll = chance(5);
      for (let i = 0; i < o.length; i++) {
        deep += (roll() * 2 - 1 - deep) * 0.09;
        o[i] = deep + (roll() * 2 - 1) * 0.09;
      }
    }],
    leaves: [9.3, (o, a) => {
      noise(o, 4200, 0.5, 0.16, 3);
      for (let i = 0; i < 420; i++) {
        const t = a(0, 9.1);
        breath(o, t, { f: a(2200, 7600), q: 2.2, length: a(0.02, 0.09),
          gain: a(0.1, 0.7) * (0.55 + 0.45 * Math.sin(t * 1.35)), attack: 0.008, bend: 3, seed: i });
      }
    }],
    water: [8.4, (o, a) => {
      noise(o, 620, 0.5, 0.36, 9);
      noise(o, 1700, 0.6, 0.24, 23);
      noise(o, 4200, 0.6, 0.12, 41);
      // Many small drops and a few large ones.
      for (let i = 0; i < 420; i++) {
        const small = a(0, 1),
          f = 340 + 2300 * small ** 1.8;
        tone(o, a(0, 8.2), { f: [f, f * a(1.12, 1.7)], length: a(0.022, 0.09),
          gain: 0.05 + 0.3 * a(0, 1) ** 3, attack: 0.006, bend: 3 });
      }
    }],
    lapping: [9.8, (o, a) => {
      noise(o, 520, 0.5, 0.1, 13);
      noise(o, 1500, 0.6, 0.035, 29);
      for (let i = 0; i < 9; i++) {
        const t = i * 1.02 + a(0, 0.7);
        breath(o, t, { f: [[0, 420], [0.4, a(800, 1100)], [1, 380]], q: 0.7, length: 1.15, gain: a(0.3, 0.6),
          attack: 0.4, bend: 2, seed: i + 2 });
        for (let k = 0; k < 5; k++) tone(o, t + 0.25 + k * a(0.05, 0.12),
          { f: [a(380, 640), a(700, 1100)], length: 0.07, gain: a(0.1, 0.35), attack: 0.012, bend: 3 });
      }
    }],
    fire: [8.2, (o, a) => {
      noise(o, 210, 0.7, 0.5, 11, 'low');
      noise(o, 900, 0.5, 0.09, 31);
      for (let i = 0; i < 95; i++) {
        const loud = a(0, 1) ** 3;
        breath(o, a(0, 8), { f: a(900, 5200), q: a(1.5, 5), length: a(0.006, 0.035), gain: 0.25 + 1.5 * loud,
          attack: 0.001, seed: i * 3 });
      }
    }],
    // A furnace breathes with its bellows.
    furnace: [9.6, (o, a) => {
      noise(o, 150, 0.8, 0.7, 13, 'low');
      for (let i = 0; i < 4; i++) breath(o, i * 2.4 + 0.1,
        { f: [[0, 260], [0.45, a(620, 760)], [1, 280]], q: 0.7, length: 2, gain: 0.8, attack: 0.8, bend: 2,
        seed: i + 4 });
      for (let i = 0; i < 50; i++) breath(o, a(0, 9.4),
        { f: a(1200, 4800), q: 3, length: a(0.008, 0.03), gain: a(0.1, 0.8), attack: 0.001, seed: i * 5 });
    }],
    rain: [7.6, (o, a) => {
      noise(o, 5200, 0.4, 0.3, 17);
      noise(o, 1100, 0.5, 0.12, 41);
      for (let i = 0; i < 640; i++) breath(o, a(0, 7.5),
        { f: a(1800, 7000), q: 4, length: a(0.004, 0.014), gain: a(0.1, 1) ** 2, attack: 0.001,
        seed: i * 7 });
    }],
    crickets: [7.2, (o, a) => {
      // Six singers, each with a pitch and a pace of its own.
      for (let s = 0; s < 6; s++) {
        const f = a(3700, 5100),
          gap = a(0.42, 0.8),
          g = a(0.15, 0.6);
        for (let t = a(0, 0.5); t < 7; t += gap) for (let i = 0; i < 3; i++) whistle(o, t + i * 0.033,
          [f, f * 0.987], 0.027, g);
      }
      breath(o, 0, { f: 6100, q: 6, length: 16, gain: 0.16, attack: 0.001, bend: 0, rough: 0.8, beat: 21 });
    }],
    murmur: [11, (o, a) => {
      // Six people talking at three tables. No word can be made out, only that they are enjoying themselves.
      for (let s = 0; s < 6; s++) {
        const f = s % 3 === 1 ? a(190, 240) : a(98, 145),
          g = a(0.4, 0.9);
        for (let t = a(0, 0.5); t < 10.6; ) {
          for (let k = 0, words = 3 + a(0, 9); k < words && t < 10.6; k++) {
            const l = a(0.09, 0.2),
              rise = 1 + 0.18 * Math.sin(k * 1.7 + s);
            throat(o, t, { f: [f * rise, f * rise * a(0.85, 1.1)], length: l * 1.25, gain: g, press: 5,
              air: 0.12, attack: 0.03, bend: 1.5, mouth: [[a(320, 740), 5, 1], [a(900, 2000), 7, 0.45],
              [2600, 7, 0.1]] });
            t += l * 1.1;
          }
          t += a(0.4, 2.2);
        }
      }
    }],
    // A dozen bees at a hive, each at its own pitch, coming and going.
    bees: [7.8, (o, a) => {
      for (let i = 0; i < 17; i++) {
        const f = a(185, 265);
        throat(o, a(0, 6.6), { f: [[0, f * 0.96], [0.5, f * a(1, 1.12)], [1, f * 0.93]], length: a(0.8, 2),
          gain: a(0.2, 0.7), rough: 0.12, press: 6, air: 0.05, attack: 0.3, bend: 1.4,
          mouth: [[a(420, 640), 2, 1], [1500, 3, 0.4]] });
      }
    }],
    hum: [7.4, (o, a) => {
      for (const [f, g] of [[73.4, 0.5], [110, 0.4], [146.8, 0.3], [220.5, 0.16],
        [293, 0.1]]) for (const d of [0.996, 1.005]) tone(o, 0,
        { f: f * d, length: 26, gain: g / 2, partials: REED, attack: 0.001, bend: 0, wobble: 0.003,
        rate: a(0.3, 0.8) });
      breath(o, 0, { f: 1500, q: 5, length: 16, gain: 0.14, attack: 0.001, bend: 0, rough: 0.8, beat: 1.4 });
    }],
  };
  const recipes = {};
  for (const [name, [long, takes, make]] of Object.entries(calls)) recipes['call.' + name] = { long, takes,
    make, level: -18 };
  for (const [name, [long, make]] of Object.entries(rounds))
    recipes['round.' + name] = { long, takes: 1, level: -20, make, round: (o) => loop(o, 0.9) };
  return recipes;
}
