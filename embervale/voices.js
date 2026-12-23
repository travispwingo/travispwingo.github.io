// The voices of the creatures: what each family says when it notices you, strikes, is wounded and dies. Every call is built
// from a throat (see resonance.js), breath and small knocks, and is made in several takes so that none repeats.
// Started from its source text in the sound worker; it uses only the workshop `K`.
export function voices(K) {
  const { throat, breath, grains, strike, tone } = K;
  const thud = (out, t, f, gain, length = 0.35) => tone(out, t,
    { f: [f, Math.max(28, f * 0.4)], length, gain: gain * 0.5, partials: [0, 1, 0.3, 0.14, 0.06],
    attack: 0.004, bend: 6 });
  // A body that meets the ground.
  const fall = (out, t, weight = 1) => {
    thud(out, t, 95 / weight ** 0.4, 0.7 * weight, 0.3 + 0.12 * weight);
    breath(out, t, { f: [900, 220], q: 0.6, length: 0.26, gain: 0.35, attack: 0.004 });
    breath(out, t + 0.09, { f: [600, 200], q: 0.6, length: 0.22, gain: 0.16, attack: 0.02 });
  };
  // `v` is 0, 1, 2 …: the take. `a(low, high)` draws a number for this take.
  const families = {
    boar: {
      notice: [0.95, (o, a) => {
        for (const t of [0, a(0.24, 0.32)]) throat(o, t,
          { f: [[0, a(95, 120)], [0.4, 135], [1, 78]], length: a(0.2, 0.28), gain: 1, rough: 0.9, press: 7,
          air: 0.25, drive: 1.6, mouth: [[[520, 380], 4, 1], [1150, 5, 0.6], [2300, 5, 0.3]] });
        throat(o, 0.52, { f: [[0, 260], [0.3, a(520, 700)], [1, 330]], length: 0.36, gain: 0.7, rough: 0.55,
          press: 4, air: 0.2, drive: 1.5, mouth: [[950, 4, 1], [2100, 5, 0.8], [3300, 6, 0.4]] });
      }],
      attack: [0.4, (o, a) => throat(o, 0, { f: [[0, a(150, 185)], [0.3, a(250, 310)], [1, 120]],
        length: a(0.2, 0.3), gain: 1, rough: 0.9, press: 7, air: 0.35, drive: 1.9, attack: 0.012,
        mouth: [[[480, 760], 4, 1], [1400, 5, 0.7], [2600, 5, 0.35]] })],
      wound: [0.42, (o, a) => throat(o, 0, { f: [[0, a(420, 560)], [0.25, a(900, 1150)], [1, 480]],
        length: a(0.26, 0.38), gain: 1, rough: 0.4, press: 3.4, air: 0.18, drive: 1.7, attack: 0.015,
        mouth: [[1250, 3, 1], [2500, 4, 0.9], [3800, 5, 0.4]] })],
      death: [1.35, (o, a) => {
        throat(o, 0, { f: [[0, 620], [0.12, a(1000, 1250)], [0.5, 760], [1, 230]], length: a(0.75, 0.95),
          gain: 1, rough: 0.55, press: 3.4, air: 0.2, drive: 1.7, attack: 0.02,
          mouth: [[1200, 3, 1], [[2600, 1700], 4, 0.8], [3700, 5, 0.3]] });
        fall(o, 0.82, 1.1);
        throat(o, 0.95, { f: [110, 62], length: 0.35, gain: 0.45, rough: 0.9, air: 0.4,
          mouth: [[420, 3, 1], [900, 4, 0.4]] });
      }],
    },
    wolf: {
      notice: [1.15, (o, a) => {
        throat(o, 0, { f: [[0, 82], [0.5, a(96, 112)], [1, 88]], length: 0.72, gain: 0.75, rough: 0.95,
          flutter: 0.55, beat: a(24, 31), press: 9, air: 0.3, drive: 2, attack: 0.16,
          mouth: [[430, 3, 1], [1050, 4, 0.7], [2400, 5, 0.35]] });
        throat(o, 0.76, { f: [[0, 230], [0.25, a(360, 430)], [1, 160]], length: 0.2, gain: 1.1, rough: 0.6,
          press: 7, air: 0.35, drive: 2, attack: 0.012,
          mouth: [[[620, 900], 3, 1], [1700, 4, 0.7], [2900, 5, 0.35]] });
      }],
      attack: [0.42, (o, a) => throat(o, 0, { f: [[0, 150], [0.25, a(290, 350)], [1, 130]],
        length: a(0.22, 0.32), gain: 1, rough: 0.85, flutter: 0.35, beat: 34, press: 7, air: 0.4, drive: 2.2,
        attack: 0.012, mouth: [[[560, 980], 3, 1], [1650, 4, 0.8], [2900, 5, 0.4]] })],
      wound: [0.36, (o, a) => throat(o, 0, { f: [[0, 480], [0.3, a(880, 1150)], [1, 560]],
        length: a(0.2, 0.3), gain: 1, rough: 0.12, press: 3, air: 0.12, drive: 1.2, attack: 0.012,
        mouth: [[1000, 3, 1], [2050, 4, 0.7], [3100, 5, 0.25]] })],
      death: [1.35, (o, a) => {
        throat(o, 0, { f: [[0, 560], [0.12, a(900, 1080)], [0.55, 640], [1, 300]], length: 0.8, gain: 1,
          rough: 0.16, press: 3, air: 0.14, attack: 0.02,
          mouth: [[950, 3, 1], [1900, 4, 0.6], [2900, 5, 0.2]] });
        fall(o, 0.78, 0.8);
        breath(o, 0.86, { f: [700, 380], q: 1.6, length: 0.42, gain: 0.3, attack: 0.08 });
      }],
      howl: [3, (o, a) => {
        const top = a(440, 540);
        throat(o, 0, { f: [[0, 210], [0.18, top], [0.62, top * 0.97], [1, 250]], length: 2.8, gain: 1,
          rough: 0.03, press: 2.4, air: 0.06, attack: 0.35, bend: 1,
          mouth: [[[480, 620], 2, 1], [1150, 4, 0.35], [2500, 5, 0.08]],
          shape: [[0, 0.5], [0.3, 1], [0.7, 0.9], [1, 0.1]] });
      }],
    },
    bear: {
      notice: [1.5, (o, a) => throat(o, 0, { f: [[0, 66], [0.3, a(98, 118)], [1, 58]], length: a(1.15, 1.4),
        gain: 1, rough: 0.95, flutter: 0.35, beat: 21, press: 9, air: 0.35, drive: 2.4, attack: 0.12,
        mouth: [[[330, 620], 2.4, 1], [[800, 1250], 3, 0.7], [2300, 4, 0.3]],
        shape: [[0, 0.4], [0.35, 1], [1, 0.3]] })],
      attack: [0.62, (o, a) => throat(o, 0, { f: [[0, 90], [0.3, a(135, 165)], [1, 70]],
        length: a(0.42, 0.55), gain: 1, rough: 0.95, flutter: 0.3, beat: 25, press: 8, air: 0.4, drive: 2.5,
        attack: 0.025, mouth: [[[380, 760], 2.4, 1], [1250, 3, 0.7], [2400, 4, 0.35]] })],
      wound: [0.55, (o, a) => throat(o, 0, { f: [[0, 120], [0.3, a(150, 190)], [1, 85]], length: a(0.36, 0.5),
        gain: 1, rough: 0.8, press: 7, air: 0.3, drive: 2, attack: 0.02,
        mouth: [[520, 3, 1], [1100, 4, 0.6], [2200, 4, 0.25]] })],
      death: [1.9, (o, a) => {
        throat(o, 0, { f: [[0, 125], [0.2, a(140, 170)], [1, 48]], length: 1.25, gain: 1, rough: 0.9,
          flutter: 0.25, beat: 17, press: 8, air: 0.35, drive: 2.2, attack: 0.05,
          mouth: [[[620, 300], 2.4, 1], [[1200, 700], 3, 0.6], [2100, 4, 0.2]] });
        fall(o, 1.15, 1.7);
      }],
    },
    cat: {
      notice: [1.25, (o, a) => {
        breath(o, 0, { f: [4200, 5600], q: 0.8, length: 0.45, gain: 0.5, attack: 0.06, bend: 3 });
        throat(o, 0.22, { f: [[0, 150], [0.35, a(300, 380)], [1, 120]], length: 0.9, gain: 1, rough: 0.7,
          flutter: 0.4, beat: 33, press: 5.5, air: 0.3, drive: 1.9, attack: 0.09,
          mouth: [[[700, 1050], 2.6, 1], [[1500, 2100], 3.5, 0.8], [3400, 4, 0.35]] });
      }],
      attack: [0.46, (o, a) => {
        throat(o, 0, { f: [[0, 260], [0.25, a(430, 520)], [1, 220]], length: a(0.26, 0.36), gain: 1,
          rough: 0.75, flutter: 0.4, beat: 37, press: 5, air: 0.45, drive: 2, attack: 0.012,
          mouth: [[[850, 1300], 3, 1], [2200, 4, 0.8], [3700, 4, 0.4]] });
        breath(o, 0, { f: [5400, 3600], q: 0.8, length: 0.24, gain: 0.35, attack: 0.02 });
      }],
      wound: [0.45, (o, a) => throat(o, 0, { f: [[0, 430], [0.2, a(720, 880)], [1, 380]],
        length: a(0.25, 0.38), gain: 1, rough: 0.45, press: 4, air: 0.25, drive: 1.8, attack: 0.012,
        mouth: [[1150, 3, 1], [2300, 4, 0.8], [3700, 5, 0.35]] })],
      death: [1.45, (o, a) => {
        throat(o, 0, { f: [[0, 520], [0.18, a(700, 840)], [0.6, 430], [1, 160]], length: 0.95, gain: 1,
          rough: 0.5, press: 4, air: 0.3, drive: 1.6, attack: 0.03,
          mouth: [[[1100, 700], 3, 1], [2200, 4, 0.6], [3300, 5, 0.2]] });
        fall(o, 0.9, 0.8);
      }],
    },
    // Many legs: a dry chatter of plates over a thin hiss.
    crawler: {
      notice: [0.95, (o, a) => {
        const f = a(2300, 3100);
        for (let i = 0, t = 0; i < 15; i++, t += a(0.026, 0.052)) breath(o, t,
          { f, q: 7, length: 0.022, gain: 0.9 * (0.5 + 0.5 * Math.sin(i * 1.3) ** 2), attack: 0.001,
          seed: i + 3 });
        breath(o, 0.1, { f: [5200, 3000], q: 1.2, length: 0.75, gain: 0.45, attack: 0.18, bend: 3 });
        throat(o, 0.16, { f: [190, 140], length: 0.55, gain: 0.25, rough: 1, press: 14, air: 0.1,
          mouth: [[1900, 6, 1], [3400, 6, 0.8]] });
      }],
      attack: [0.32, (o, a) => {
        breath(o, 0, { f: [a(4300, 5200), 2300], q: 1.6, length: 0.18, gain: 0.8, attack: 0.012 });
        for (const t of [0.06, a(0.1, 0.14)]) strike(o, t, a(1700, 2300), 0.5,
          [[1, 1, 0.025], [2.4, 0.6, 0.016]], a(1, 99) | 0);
      }],
      wound: [0.36, (o, a) => {
        breath(o, 0, { f: [a(3600, 4600), 1900], q: 2.4, length: 0.24, gain: 0.8, attack: 0.008 });
        throat(o, 0, { f: [[0, 700], [0.2, a(1300, 1700)], [1, 820]], length: 0.2, gain: 0.5, rough: 0.7,
          press: 6, mouth: [[2600, 5, 1], [4200, 6, 0.6]] });
        grains(o, 0.02, { count: 5, spread: 0.16, f: [1500, 2900], gain: 0.7, q: 6, length: 0.02,
          seed: a(1, 50) | 0 });
      }],
      death: [1.4, (o, a) => {
        throat(o, 0, { f: [[0, 1100], [0.15, a(1500, 1900)], [1, 420]], length: 0.6, gain: 0.5, rough: 0.8,
          press: 6, air: 0.4, mouth: [[2500, 5, 1], [4200, 6, 0.6], [1400, 4, 0.4]] });
        breath(o, 0.05, { f: [4600, 900], q: 1.3, length: 0.9, gain: 0.55, attack: 0.05, bend: 3 });
        // The legs fold up, one after another.
        for (let i = 0, t = 0.5; i < 9; i++, t += 0.03 + i * 0.012) breath(o, t,
          { f: 1500 - i * 70, q: 7, length: 0.03, gain: 0.7 - i * 0.05, attack: 0.001, seed: i * 5 + 2 });
        thud(o, 0.62, 120, 0.3, 0.2);
      }],
    },
    mire: {
      notice: [1, (o, a) => {
        // Water in the throat: the pitch hops with every bubble.
        for (let i = 0, t = 0; i < 6; i++, t += a(0.075, 0.12)) throat(o, t,
          { f: [[0, a(150, 210)], [0.6, a(260, 380)], [1, 170]], length: 0.13, gain: 0.9 - i * 0.05,
          rough: 0.4, press: 5, air: 0.12, drive: 1.5, attack: 0.012,
          mouth: [[[380, 900], 4, 1], [[1100, 1900], 5, 0.6]] });
      }],
      attack: [0.34, (o, a) => throat(o, 0, { f: [[0, 130], [0.5, a(280, 360)], [1, 150]],
        length: a(0.2, 0.28), gain: 1, rough: 0.6, flutter: 0.5, beat: 31, press: 6, air: 0.2, drive: 1.8,
        attack: 0.012, mouth: [[[360, 1050], 4, 1], [1800, 5, 0.6]] })],
      wound: [0.34, (o, a) => throat(o, 0, { f: [[0, 240], [0.4, a(460, 580)], [1, 260]],
        length: a(0.18, 0.28), gain: 1, rough: 0.5, flutter: 0.7, beat: 40, press: 5, air: 0.15, drive: 1.7,
        attack: 0.01, mouth: [[[600, 1300], 4, 1], [2200, 5, 0.5]] })],
      death: [1.5, (o, a) => {
        for (let i = 0, t = 0; i < 10; i++, t += 0.06 + i * 0.013) throat(o, t,
          { f: [[0, 380 - i * 24], [0.5, a(420, 500) - i * 26], [1, 190 - i * 9]], length: 0.14,
          gain: 1 - i * 0.075, rough: 0.5, press: 5, air: 0.2, drive: 1.5, attack: 0.01,
          mouth: [[[500, 1000], 4, 1], [1800, 5, 0.4]] });
        breath(o, 0.8, { f: [700, 1700], q: 1, length: 0.45, gain: 0.35, attack: 0.02 });
        thud(o, 0.8, 100, 0.45);
      }],
    },
    croc: {
      notice: [1.35, (o, a) => {
        breath(o, 0, { f: [2600, 1500], q: 0.9, length: 0.7, gain: 0.55, attack: 0.12, bend: 2 });
        throat(o, 0.2, { f: [[0, 42], [0.4, a(52, 64)], [1, 38]], length: 1.05, gain: 1, rough: 0.8,
          flutter: 0.6, beat: 15, press: 12, air: 0.3, drive: 2.4, attack: 0.16,
          mouth: [[260, 2.5, 1], [620, 3, 0.7], [1400, 4, 0.3]] });
      }],
      attack: [0.5, (o, a) => {
        throat(o, 0, { f: [a(78, 96), 52], length: 0.32, gain: 0.9, rough: 0.9, press: 10, air: 0.6,
          drive: 2.3, attack: 0.02, mouth: [[380, 3, 1], [900, 4, 0.6], [2400, 3, 0.4]] });
        // The jaws meet.
        strike(o, 0.17, a(520, 640), 1, [[1, 1, 0.05], [2.3, 0.7, 0.03], [4.1, 0.4, 0.02]], a(1, 99) | 0);
        thud(o, 0.17, 150, 0.6, 0.12);
      }],
      wound: [0.5, (o, a) => {
        throat(o, 0, { f: [a(105, 130), 62], length: 0.38, gain: 1, rough: 0.9, press: 9, air: 0.5, drive: 2,
          attack: 0.015, mouth: [[430, 3, 1], [1000, 4, 0.6], [2600, 3, 0.4]] });
        breath(o, 0, { f: [3000, 1300], q: 0.8, length: 0.3, gain: 0.5, attack: 0.02 });
      }],
      death: [1.9, (o, a) => {
        throat(o, 0, { f: [[0, a(88, 104)], [0.3, 74], [1, 34]], length: 1.35, gain: 1, rough: 0.9,
          flutter: 0.6, beat: 13, press: 11, air: 0.4, drive: 2.2, attack: 0.05,
          mouth: [[[520, 240], 2.5, 1], [900, 3, 0.5], [2000, 3, 0.25]] });
        fall(o, 1.15, 1.5);
      }],
    },
    // Whatever has no body moans through an empty mouth, out of tune with itself.
    ghost: {
      notice: [1.7, (o, a) => {
        const f = a(230, 290);
        for (const d of [1, 1.035, 1.498]) throat(o, d === 1 ? 0 : 0.06,
          { f: [[0, f * d * 0.8], [0.45, f * d * 1.22], [1, f * d * 0.7]], length: 1.55, gain: 0.55,
          press: 2.2, air: 0.7, attack: 0.45, bend: 1.5,
          mouth: [[[360, 760], 5, 1], [[900, 1300], 6, 0.6], [2700, 6, 0.35]] });
        breath(o, 0.1, { f: [900, 2400], q: 3, length: 1.4, gain: 0.35, attack: 0.6, bend: 2 });
      }],
      attack: [0.62, (o, a) => {
        breath(o, 0, { f: [[0, 700], [0.4, a(2100, 2700)], [1, 800]], q: 2.2, length: 0.52, gain: 0.8,
          attack: 0.1 });
        throat(o, 0, { f: [[0, 260], [0.4, a(420, 500)], [1, 240]], length: 0.5, gain: 0.6, press: 2.4,
          air: 1, attack: 0.08, mouth: [[700, 4, 1], [1400, 6, 0.6], [2900, 6, 0.4]] });
      }],
      wound: [0.7, (o, a) => {
        throat(o, 0, { f: [[0, 420], [0.25, a(620, 760)], [1, 300]], length: 0.55, gain: 0.8, press: 2.4,
          air: 0.9, attack: 0.05, mouth: [[800, 4, 1], [1500, 6, 0.6], [3100, 6, 0.4]] });
        breath(o, 0, { f: [3200, 1100], q: 2.4, length: 0.5, gain: 0.5, attack: 0.03 });
      }],
      death: [2.2, (o, a) => {
        const f = a(540, 640);
        for (const d of [1, 0.94, 1.41]) throat(o, 0,
          { f: [[0, f * d], [0.2, f * d * 1.2], [1, f * d * 0.24]], length: 1.9, gain: 0.5, press: 2.3,
          air: 0.9, attack: 0.08, bend: 2.4, mouth: [[[950, 320], 4, 1], [[1700, 700], 5, 0.6],
          [3000, 6, 0.3]] });
        breath(o, 0.1, { f: [2600, 280], q: 2, length: 1.9, gain: 0.5, attack: 0.1, bend: 2 });
      }],
    },
    wisp: {
      notice: [1, (o, a) => {
        const f = a(880, 1060);
        for (const [t, k] of [[0, 1], [0.12, 1.335], [0.26, 1.2]]) tone(o, t,
          { f: [[0, f * k], [0.5, f * k * 1.06], [1, f * k * 0.97]], length: 0.6, gain: 0.5,
          partials: [0, 1, 0.1, 0.16], attack: 0.05, wobble: 0.012, rate: 9 });
        breath(o, 0, { f: [2800, 5200], q: 3, length: 0.8, gain: 0.3, attack: 0.25 });
      }],
      attack: [0.4, (o, a) => {
        tone(o, 0, { f: [a(900, 1050), a(1900, 2200)], length: 0.24, gain: 0.7, partials: [0, 1, 0.1, 0.2],
          attack: 0.006, wobble: 0.03, rate: 26, bend: 3 });
        grains(o, 0.08, { count: 5, spread: 0.2, f: [3200, 7000], q: 8, length: 0.03, gain: 0.5,
          seed: a(1, 90) | 0 });
      }],
      wound: [0.5, (o, a) => {
        tone(o, 0, { f: [a(1500, 1800), 900], length: 0.35, gain: 0.7, partials: [0, 1, 0.1, 0.2],
          attack: 0.006, wobble: 0.04, rate: 22 });
        breath(o, 0, { f: [5200, 2400], q: 2, length: 0.3, gain: 0.35, attack: 0.01 });
      }],
      death: [1.5, (o, a) => {
        const f = a(1500, 1750);
        for (const k of [1, 1.19, 1.5]) tone(o, 0.04 * k,
          { f: [f * k, f * k * 0.28], length: 1.2, gain: 0.4, partials: [0, 1, 0.1, 0.18], attack: 0.01,
          wobble: 0.03, rate: 11, bend: 3 });
        grains(o, 0.4, { count: 8, spread: 0.7, f: [3000, 7000], q: 9, length: 0.05, gain: 0.5, seed: 9 });
      }],
    },
    imp: {
      notice: [0.95, (o, a) => {
        // A cackle: five short barks, each a little higher or lower.
        for (let i = 0, t = 0; i < 5; i++, t += a(0.105, 0.14)) throat(o, t,
          { f: [[0, 420 + 70 * Math.sin(i * 2.1)], [0.4, a(560, 660)], [1, 340]], length: 0.11,
          gain: 1 - i * 0.08, rough: 0.5, press: 5, air: 0.25, drive: 1.8, attack: 0.008,
          mouth: [[1000, 4, 1], [2300, 5, 0.8], [3600, 5, 0.4]] });
      }],
      attack: [0.34, (o, a) => throat(o, 0, { f: [[0, 520], [0.35, a(760, 920)], [1, 430]],
        length: a(0.18, 0.26), gain: 1, rough: 0.65, press: 5, air: 0.3, drive: 2, attack: 0.008,
        mouth: [[1250, 4, 1], [2600, 5, 0.8], [3900, 5, 0.4]] })],
      wound: [0.34, (o, a) => throat(o, 0, { f: [[0, 700], [0.3, a(1000, 1300)], [1, 600]], length: 0.24,
        gain: 1, rough: 0.55, press: 4, air: 0.2, drive: 1.8, attack: 0.008,
        mouth: [[1500, 4, 1], [2900, 5, 0.8]] })],
      death: [1.1, (o, a) => {
        throat(o, 0, { f: [[0, 900], [0.15, a(1150, 1400)], [1, 210]], length: 0.7, gain: 1, rough: 0.6,
          press: 4, air: 0.3, drive: 1.6, attack: 0.01, mouth: [[1500, 3, 1], [2700, 4, 0.6]] });
        breath(o, 0.35, { f: [4200, 600], q: 0.8, length: 0.6, gain: 0.5, attack: 0.03 });
      }],
    },
    flame: {
      notice: [1.4, (o, a) => {
        breath(o, 0, { f: [[0, 160], [0.4, a(700, 950)], [1, 200]], q: 0.6, kind: 'low', length: 1.25,
          gain: 1.4, attack: 0.3, bend: 2.5, rough: 0.6, beat: 19 });
        throat(o, 0.1, { f: [62, 48], length: 1, gain: 0.5, rough: 1, flutter: 0.6, beat: 23, press: 10,
          air: 0.8, attack: 0.25, mouth: [[300, 2, 1], [760, 3, 0.7]] });
        grains(o, 0.1, { count: 14, spread: 1, f: [1800, 5200], q: 4, length: 0.02, gain: 0.7,
          seed: a(1, 90) | 0 });
      }],
      attack: [0.55, (o, a) => {
        breath(o, 0, { f: [[0, 300], [0.3, a(1300, 1700)], [1, 260]], q: 0.6, kind: 'low', length: 0.46,
          gain: 1.2, attack: 0.05, rough: 0.5, beat: 31 });
        grains(o, 0.05, { count: 7, spread: 0.3, f: [1800, 5200], q: 4, length: 0.018, gain: 0.7,
          seed: a(1, 90) | 0 });
      }],
      wound: [0.6, (o, a) => {
        breath(o, 0, { f: [a(1500, 2100), 300], q: 0.5, length: 0.5, gain: 1, attack: 0.015, rough: 0.5,
          beat: 27 });
        grains(o, 0, { count: 8, spread: 0.35, f: [2000, 6000], q: 4, length: 0.018, gain: 0.8,
          seed: a(1, 90) | 0 });
      }],
      death: [2, (o, a) => {
        breath(o, 0, { f: [[0, 1700], [0.2, a(1100, 1400)], [1, 110]], q: 0.6, kind: 'low', length: 1.8,
          gain: 1.4, attack: 0.04, bend: 3, rough: 0.45, beat: 14 });
        throat(o, 0, { f: [110, 40], length: 1.3, gain: 0.5, rough: 1, press: 9, air: 0.8, attack: 0.05,
          mouth: [[420, 2, 1], [900, 3, 0.6]] });
        grains(o, 0.3, { count: 22, spread: 1.5, f: [1200, 5200], q: 4, length: 0.022, gain: 0.7, seed: 7 });
      }],
    },
    // Stone and crystal grind, then ring.
    stone: {
      notice: [1.4, (o, a) => {
        breath(o, 0, { f: [a(230, 290), 420], q: 2, length: 1.2, gain: 1.5, attack: 0.25, bend: 2,
          rough: 0.85, beat: 17 });
        breath(o, 0.05, { f: [1100, 700], q: 2.4, length: 1, gain: 0.9, attack: 0.3, rough: 0.9, beat: 26,
          seed: 4 });
        grains(o, 0.1, { count: 12, spread: 0.9, f: [500, 1800], q: 7, length: 0.04, gain: 0.8,
          seed: a(1, 90) | 0 });
        thud(o, 0.95, 92, 0.5, 0.35);
      }],
      attack: [0.6, (o, a) => {
        breath(o, 0, { f: [a(300, 380), 210], q: 2, length: 0.4, gain: 1.3, attack: 0.05, rough: 0.9,
          beat: 23, seed: a(1, 99) });
        grains(o, 0.05, { count: 6, spread: 0.3, f: [500, 1900], q: 6, length: 0.04, gain: 0.8,
          seed: a(1, 90) | 0 });
        thud(o, 0.2, 125, 0.22, 0.2);
      }],
      wound: [0.6, (o, a) => {
        strike(o, 0, a(900, 1250), 0.35, [[1, 1, 0.35], [2.32, 0.6, 0.25], [3.9, 0.4, 0.16]], a(1, 90) | 0);
        grains(o, 0, { count: 9, spread: 0.3, f: [700, 2600], q: 6, length: 0.035, gain: 1,
          seed: a(1, 90) | 0 });
        thud(o, 0, 130, 0.6, 0.2);
      }],
      death: [2.1, (o, a) => {
        thud(o, 0, 105, 0.6, 0.4);
        // It comes apart: big pieces first, then the small ones roll away.
        for (let i = 0, t = 0; i < 9; i++, t += 0.07 + i * 0.022) {
          breath(o, t, { f: a(180, 700) + i * 90, q: 3, length: 0.14, gain: 1 - i * 0.08, attack: 0.002,
            seed: i * 7 + 1 });
          strike(o, t, a(600, 2200), 0.14 * (1 - i * 0.08), [[1, 1, 0.3], [2.7, 0.5, 0.16]], i + 1);
        }
        grains(o, 0.5, { count: 20, spread: 1.4, f: [900, 3600], q: 7, length: 0.03, gain: 0.5, seed: 5 });
      }],
    },
    wood: {
      notice: [1.6, (o, a) => {
        // A trunk bends: slip and catch, slower and slower.
        throat(o, 0, { f: [[0, a(34, 44)], [0.5, a(62, 80)], [1, 26]], length: 1.35, gain: 1, rough: 0.8,
          press: 26, air: 0.05, drive: 1.6, attack: 0.2, bend: 1.4,
          mouth: [[330, 7, 1], [760, 8, 0.9], [1500, 8, 0.5]] });
        breath(o, 0.2, { f: [2600, 4200], q: 0.7, length: 1.2, gain: 0.35, attack: 0.5, bend: 2, rough: 0.5,
          beat: 9 });
      }],
      attack: [0.6, (o, a) => {
        throat(o, 0, { f: [[0, 44], [0.4, a(90, 120)], [1, 52]], length: 0.46, gain: 0.9, rough: 0.8,
          press: 22, air: 0.05, drive: 1.6, attack: 0.04,
          mouth: [[390, 6, 1], [880, 7, 0.9], [1700, 7, 0.45]] });
        breath(o, 0.08, { f: [3400, 1900], q: 0.7, length: 0.34, gain: 0.4, attack: 0.06 });
      }],
      wound: [0.5, (o, a) => {
        breath(o, 0, { f: [a(1300, 1800), 500], q: 2.4, length: 0.09, gain: 1.2, attack: 0.001 });
        throat(o, 0.02, { f: [a(90, 130), 48], length: 0.36, gain: 0.8, rough: 0.8, press: 22, air: 0.05,
          attack: 0.01, mouth: [[420, 6, 1], [980, 7, 0.8], [1900, 7, 0.4]] });
      }],
      death: [2.2, (o, a) => {
        for (let i = 0, t = 0; i < 7; i++, t += a(0.05, 0.12)) breath(o, t,
          { f: a(900, 2400), q: 3, length: 0.05, gain: 0.8, attack: 0.001, seed: i * 3 + 1 });
        throat(o, 0.1, { f: [[0, 95], [0.4, 60], [1, 22]], length: 1.3, gain: 0.9, rough: 0.8, press: 26,
          air: 0.05, attack: 0.1, bend: 1.5, mouth: [[300, 6, 1], [720, 7, 0.8], [1500, 7, 0.4]] });
        fall(o, 1.3, 1.6);
        breath(o, 1.25, { f: [3000, 1500], q: 0.5, length: 0.8, gain: 0.55, attack: 0.03 });
      }],
    },
    moth: {
      notice: [0.95, (o, a) => {
        breath(o, 0, { f: [a(700, 900), 1100], q: 1, length: 0.85, gain: 1.2, attack: 0.15, bend: 2,
          rough: 0.95, beat: a(22, 28) });
        throat(o, 0.15, { f: [[0, 1900], [0.5, a(2500, 2900)], [1, 2000]], length: 0.5, gain: 0.3,
          flutter: 0.9, beat: 38, press: 2, mouth: [[2600, 4, 1], [4800, 5, 0.4]] });
      }],
      attack: [0.34, (o, a) => {
        breath(o, 0, { f: [900, 600], q: 0.9, length: 0.3, gain: 1.1, attack: 0.02, rough: 0.95,
          beat: a(26, 34) });
        throat(o, 0, { f: [2100, a(2500, 2900)], length: 0.16, gain: 0.35, flutter: 0.7, beat: 50, press: 2,
          attack: 0.01, mouth: [[2700, 3, 1], [5000, 4, 0.4]] });
      }],
      wound: [0.32, (o, a) => throat(o, 0, { f: [[0, 2100], [0.3, a(2900, 3400)], [1, 1900]], length: 0.22,
        gain: 1, rough: 0.3, flutter: 0.6, beat: 55, press: 2, attack: 0.008,
        mouth: [[2800, 3, 1], [5200, 4, 0.5]] })],
      death: [1.2, (o, a) => {
        throat(o, 0, { f: [[0, 2900], [0.2, a(3100, 3500)], [1, 700]], length: 0.6, gain: 0.7, flutter: 0.7,
          beat: 44, press: 2, mouth: [[2400, 2, 1], [4600, 4, 0.4]] });
        breath(o, 0.2, { f: [900, 400], q: 0.9, length: 0.85, gain: 0.9, attack: 0.05, rough: 0.95,
          beat: 15 });
      }],
    },
    // A thin scream that falls away; the wings follow.
    hawk: {
      notice: [1.25, (o, a) => {
        throat(o, 0, { f: [[0, 1900], [0.1, a(2500, 2800)], [1, 1500]], length: 0.95, gain: 1, rough: 0.45,
          press: 2, air: 0.3, attack: 0.02, bend: 1.5, mouth: [[2500, 2, 1], [4700, 3, 0.45]] });
        breath(o, 0.1, { f: [500, 380], q: 0.8, length: 1, gain: 0.5, attack: 0.1, rough: 0.9,
          beat: a(8, 10) });
      }],
      attack: [0.4, (o, a) => {
        throat(o, 0, { f: [[0, 1500], [0.2, a(2200, 2500)], [1, 1700]], length: 0.2, gain: 0.9, rough: 0.6,
          press: 2, air: 0.35, attack: 0.01, mouth: [[2400, 2, 1], [4600, 3, 0.45]] });
        breath(o, 0.06, { f: [620, 360], q: 0.8, length: 0.28, gain: 0.8, attack: 0.03 });
      }],
      wound: [0.4, (o, a) => throat(o, 0, { f: [[0, 1700], [0.2, a(2700, 3100)], [1, 1900]], length: 0.28,
        gain: 1, rough: 0.6, press: 2, air: 0.3, attack: 0.008, mouth: [[2600, 2, 1], [4900, 3, 0.4]] })],
      death: [1.3, (o, a) => {
        throat(o, 0, { f: [[0, a(2600, 3000)], [0.4, 2100], [1, 900]], length: 0.7, gain: 0.9, rough: 0.6,
          flutter: 0.4, beat: 19, press: 2, air: 0.35, attack: 0.01, mouth: [[2300, 2, 1], [4300, 3, 0.4]] });
        breath(o, 0.15, { f: [620, 300], q: 0.8, length: 0.75, gain: 0.8, attack: 0.05, rough: 0.95,
          beat: 13 });
        thud(o, 0.92, 130, 0.4, 0.16);
      }],
    },
    // An angry owl does not hoot. It hisses and claps its beak.
    owl: {
      notice: [1.15, (o, a) => {
        breath(o, 0, { f: [[0, 1600], [0.4, a(2600, 3100)], [1, 1900]], q: 1.1, length: 0.8, gain: 1.1,
          attack: 0.12, bend: 1.2 });
        for (const t of [0.8, 0.8 + a(0.09, 0.13)]) strike(o, t, a(1500, 1800), 0.9,
          [[1, 1, 0.03], [1.72, 0.7, 0.02], [2.9, 0.4, 0.014]], a(1, 99) | 0);
      }],
      attack: [0.36, (o, a) => {
        breath(o, 0, { f: [2900, 1700], q: 1.1, length: 0.26, gain: 1, attack: 0.015 });
        strike(o, a(0.12, 0.17), a(1500, 1800), 0.9, [[1, 1, 0.03], [1.72, 0.7, 0.02], [2.9, 0.4, 0.014]],
          a(1, 99) | 0);
      }],
      wound: [0.4, (o, a) => throat(o, 0, { f: [[0, 900], [0.25, a(1300, 1600)], [1, 800]], length: 0.3,
        gain: 1, rough: 0.7, press: 3, air: 0.6, attack: 0.008, mouth: [[1700, 2.4, 1], [3300, 3, 0.7]] })],
      death: [1.3, (o, a) => {
        throat(o, 0, { f: [[0, a(1300, 1500)], [0.35, 1050], [1, 420]], length: 0.75, gain: 0.8, rough: 0.6,
          press: 3, air: 0.6, attack: 0.015, mouth: [[1500, 2.4, 1], [3100, 3, 0.5]] });
        breath(o, 0.2, { f: [520, 280], q: 0.8, length: 0.65, gain: 0.8, attack: 0.05, rough: 0.9,
          beat: 11 });
        thud(o, 0.9, 120, 0.4, 0.16);
      }],
    },
    wasp: {
      notice: [1.1, (o, a) => throat(o, 0, { f: [[0, 170], [0.25, a(235, 265)], [0.7, 228], [1, 190]],
        length: 1, gain: 1, rough: 0.16, flutter: 0.25, beat: 31, press: 9, drive: 2.2, air: 0.06,
        attack: 0.1, bend: 1, mouth: [[720, 2, 1], [1900, 2, 1.1], [3600, 2, 0.9]] })],
      attack: [0.36, (o, a) => throat(o, 0, { f: [[0, 230], [0.5, a(330, 400)], [1, 280]], length: 0.3,
        gain: 1, rough: 0.2, flutter: 0.3, beat: 43, press: 9, drive: 2.4, attack: 0.015,
        mouth: [[900, 2, 1], [2200, 2, 1.1], [3900, 2, 0.7]] })],
      wound: [0.36, (o, a) => throat(o, 0, { f: [[0, 260], [0.2, a(390, 470)], [1, 250]], length: 0.28,
        gain: 1, rough: 0.3, flutter: 0.6, beat: 47, press: 9, drive: 2.2, attack: 0.008,
        mouth: [[1100, 2, 1], [2600, 2, 1.1]] })],
      death: [1.2, (o, a) => {
        throat(o, 0, { f: [[0, a(330, 380)], [0.3, 240], [1, 58]], length: 0.95, gain: 1, rough: 0.5,
          flutter: 0.7, beat: 17, press: 9, drive: 2.2, attack: 0.01,
          mouth: [[900, 2, 1], [2200, 3, 0.8], [3900, 3, 0.3]] });
        strike(o, 0.93, 900, 0.7, [[1, 1, 0.03], [2.3, 0.5, 0.02]], 5);
      }],
    },
    // A stag blows through his nose and barks.
    stag: {
      notice: [1.1, (o, a) => {
        breath(o, 0, { f: [1500, 700], q: 0.9, length: 0.3, gain: 0.9, attack: 0.01 });
        throat(o, 0.42, { f: [[0, 190], [0.2, a(280, 330)], [1, 150]], length: 0.5, gain: 1, rough: 0.5,
          press: 5, air: 0.4, drive: 1.6, attack: 0.02,
          mouth: [[[540, 760], 3, 1], [1250, 4, 0.7], [2500, 5, 0.3]] });
      }],
      attack: [0.36, (o, a) => {
        breath(o, 0, { f: [1900, 800], q: 0.8, length: 0.24, gain: 1, attack: 0.008 });
        throat(o, 0.02, { f: [a(170, 210), 120], length: 0.22, gain: 0.6, rough: 0.7, press: 6, air: 0.7,
          drive: 1.6, attack: 0.012, mouth: [[600, 3, 1], [1350, 4, 0.7], [2500, 5, 0.3]] });
      }],
      wound: [0.45, (o, a) => throat(o, 0, { f: [[0, 300], [0.25, a(430, 520)], [1, 260]], length: 0.34,
        gain: 1, rough: 0.35, press: 4, air: 0.3, attack: 0.015,
        mouth: [[800, 3, 1], [1700, 4, 0.8], [2900, 5, 0.3]] })],
      death: [1.7, (o, a) => {
        throat(o, 0, { f: [[0, a(420, 480)], [0.3, 390], [1, 130]], length: 0.95, gain: 1, rough: 0.5,
          press: 4, air: 0.45, attack: 0.02, mouth: [[[820, 480], 3, 1], [1500, 4, 0.6], [2700, 5, 0.25]] });
        fall(o, 1, 1.4);
      }],
    },
    frog: {
      notice: [0.9, (o, a) => {
        for (const t of [0, 0.38]) throat(o, t, { f: [[0, 84], [1, a(108, 124)]], length: 0.3, gain: 1,
          rough: 0.1, flutter: 0.8, beat: a(26, 32), press: 6, attack: 0.02,
          mouth: [[[360, 620], 3, 1], [1500, 4, 0.6], [2700, 5, 0.25]] });
      }],
      attack: [0.32, (o, a) => throat(o, 0, { f: [[0, 95], [0.5, a(190, 240)], [1, 120]], length: 0.22,
        gain: 1, rough: 0.35, flutter: 0.5, beat: 37, press: 6, attack: 0.01,
        mouth: [[[420, 820], 3, 1], [1600, 4, 0.7]] })],
      wound: [0.36, (o, a) => throat(o, 0, { f: [[0, 160], [0.3, a(260, 320)], [1, 140]], length: 0.24,
        gain: 1, rough: 0.4, press: 5, attack: 0.008, mouth: [[700, 3, 1], [1700, 4, 0.7]] })],
      death: [1.2, (o, a) => {
        throat(o, 0, { f: [[0, a(230, 280)], [1, 62]], length: 0.8, gain: 1, rough: 0.4, flutter: 0.8,
          beat: 18, press: 6, attack: 0.015, mouth: [[[720, 330], 3, 1], [1500, 4, 0.5]] });
        breath(o, 0.72, { f: [500, 240], q: 0.8, length: 0.3, gain: 0.5, attack: 0.01 });
      }],
    },
    giant: {
      notice: [1.9, (o, a) => throat(o, 0, { f: [[0, 62], [0.25, a(84, 98)], [0.7, 74], [1, 44]], length: 1.7,
        gain: 1, rough: 0.55, press: 7, air: 0.25, drive: 2.4, attack: 0.12,
        mouth: [[[420, 640], 3, 1], [[800, 1150], 4, 0.8], [2300, 5, 0.3], [180, 2, 0.4]],
        shape: [[0, 0.5], [0.3, 1], [1, 0.35]] })],
      attack: [0.72, (o, a) => throat(o, 0, { f: [[0, 78], [0.25, a(110, 128)], [1, 58]],
        length: a(0.5, 0.62), gain: 1, rough: 0.65, press: 7, air: 0.35, drive: 2.5, attack: 0.03,
        mouth: [[[480, 700], 3, 1], [1000, 4, 0.8], [2300, 5, 0.3]] })],
      wound: [0.65, (o, a) => throat(o, 0, { f: [[0, a(92, 108)], [0.3, 118], [1, 60]], length: 0.5, gain: 1,
        rough: 0.6, press: 6, air: 0.25, drive: 2.2, attack: 0.02,
        mouth: [[560, 3, 1], [950, 4, 0.7], [2200, 5, 0.25]] })],
      death: [2.6, (o, a) => {
        throat(o, 0, { f: [[0, 108], [0.2, a(112, 124)], [1, 36]], length: 1.7, gain: 1, rough: 0.7, press: 7,
          air: 0.3, drive: 2.2, attack: 0.05, mouth: [[[680, 330], 3, 1], [[1100, 700], 4, 0.7],
          [2200, 5, 0.2]] });
        fall(o, 1.55, 2.6);
      }],
    },
    wyrm: {
      notice: [2.9, (o, a) => {
        for (const d of [1, 1.31]) throat(o, d === 1 ? 0 : 0.05,
          { f: [[0, 58 * d], [0.25, a(128, 150) * d], [0.6, 104 * d], [1, 46 * d]], length: 2.6, gain: 0.8,
          rough: 0.8, flutter: 0.3, beat: 24, press: 7, air: 0.5, drive: 2.8, attack: 0.18,
          mouth: [[[330, 780], 2.4, 1], [[900, 1700], 3, 0.8], [[2400, 3300], 4, 0.45]],
          shape: [[0, 0.3], [0.3, 1], [0.65, 0.9], [1, 0.15]] });
        breath(o, 0.2, { f: [[0, 900], [0.4, 2600], [1, 500]], q: 0.6, length: 2.5, gain: 0.5, attack: 0.5,
          bend: 2 });
      }],
      attack: [1, (o, a) => throat(o, 0, { f: [[0, 90], [0.3, a(180, 215)], [1, 80]], length: 0.85, gain: 1,
        rough: 0.8, flutter: 0.25, beat: 27, press: 7, air: 0.6, drive: 2.7, attack: 0.05,
        mouth: [[[420, 900], 2.4, 1], [1700, 3, 0.8], [3000, 4, 0.45]] })],
      wound: [0.95, (o, a) => throat(o, 0, { f: [[0, 190], [0.25, a(270, 320)], [1, 105]], length: 0.8,
        gain: 1, rough: 0.7, press: 6, air: 0.4, drive: 2.4, attack: 0.03,
        mouth: [[700, 2.6, 1], [1600, 3, 0.8], [3000, 4, 0.4]] })],
      death: [4, (o, a) => {
        throat(o, 0, { f: [[0, 230], [0.15, a(280, 320)], [0.5, 150], [1, 32]], length: 3, gain: 1,
          rough: 0.8, flutter: 0.3, beat: 15, press: 6, air: 0.5, drive: 2.6, attack: 0.06,
          mouth: [[[850, 300], 2.4, 1], [[1800, 700], 3, 0.7], [3000, 4, 0.3]] });
        fall(o, 2.8, 3.2);
      }],
    },
    bones: {
      notice: [1.1, (o, a) => {
        for (let i = 0, t = 0; i < 9; i++, t += a(0.05, 0.11)) strike(o, t, a(700, 1500), 0.4,
          [[1, 1, 0.07], [2.4, 0.6, 0.05], [3.8, 0.3, 0.03]], i + 1);
        throat(o, 0.2, { f: [a(88, 104), 66], length: 0.8, gain: 0.7, rough: 0.6, press: 9, air: 1.2,
          drive: 1.3, attack: 0.2, bend: 1.5, mouth: [[520, 7, 1], [1350, 8, 0.9], [2700, 7, 0.6]] });
      }],
      attack: [0.42, (o, a) => {
        throat(o, 0, { f: [a(120, 140), 80], length: 0.32, gain: 0.8, rough: 0.7, press: 8, air: 1.4,
          drive: 1.4, attack: 0.02, mouth: [[560, 7, 1], [1450, 8, 0.9], [2800, 7, 0.6]] });
        for (const t of [0, a(0.05, 0.09)]) strike(o, t, a(800, 1500), 0.35, [[1, 1, 0.06], [2.4, 0.6, 0.04]],
          a(1, 99) | 0);
      }],
      wound: [0.4, (o, a) => {
        for (let i = 0, t = 0; i < 4; i++, t += a(0.02, 0.05)) strike(o, t, a(800, 1900), 0.6 - i * 0.1,
          [[1, 1, 0.08], [2.4, 0.6, 0.05], [3.8, 0.3, 0.03]], i + 1);
        breath(o, 0, { f: [1800, 800], q: 2, length: 0.16, gain: 0.5, attack: 0.002 });
      }],
      death: [1.7, (o, a) => {
        throat(o, 0, { f: [150, 60], length: 0.6, gain: 0.6, rough: 0.6, press: 8, air: 1.4, attack: 0.03,
          mouth: [[600, 6, 1], [1500, 7, 0.8], [2800, 7, 0.5]] });
        // Everything that held it up lets go at once.
        for (let i = 0, t = 0.25; i < 22; i++, t += a(0.012, 0.03) + i * 0.0035) strike(o, t, a(480, 1700),
          0.5 - i * 0.018, [[1, 1, 0.1], [2.4, 0.5, 0.06], [3.8, 0.25, 0.03]], i + 1);
        thud(o, 0.4, 110, 0.3, 0.2);
      }],
    },
    ghoul: {
      notice: [1.15, (o, a) => throat(o, 0, { f: [[0, 130], [0.3, a(190, 240)], [0.6, 150], [1, 95]],
        length: 1, gain: 1, rough: 1, flutter: 0.5, beat: 19, press: 8, air: 0.9, drive: 1.9, attack: 0.09,
        mouth: [[[480, 900], 4, 1], [1700, 5, 0.8], [3000, 5, 0.5]] })],
      attack: [0.46, (o, a) => throat(o, 0, { f: [[0, 170], [0.3, a(270, 330)], [1, 140]],
        length: a(0.28, 0.38), gain: 1, rough: 1, flutter: 0.4, beat: 26, press: 8, air: 1, drive: 2,
        attack: 0.015, mouth: [[[620, 1000], 4, 1], [1800, 5, 0.8], [3000, 5, 0.5]] })],
      wound: [0.42, (o, a) => throat(o, 0, { f: [a(280, 340), 150], length: 0.3, gain: 1, rough: 0.9,
        press: 7, air: 0.8, drive: 1.9, attack: 0.012,
        mouth: [[850, 4, 1], [1900, 5, 0.7], [3100, 5, 0.4]] })],
      death: [1.5, (o, a) => {
        throat(o, 0, { f: [[0, a(260, 320)], [0.2, 330], [1, 62]], length: 1.05, gain: 1, rough: 1,
          flutter: 0.5, beat: 12, press: 8, air: 1.1, drive: 1.6, attack: 0.03,
          mouth: [[[950, 400], 4, 1], [1800, 5, 0.6], [2900, 5, 0.3]] });
        fall(o, 0.95, 0.9);
      }],
    },
    // A dead king speaks from the bottom of a well.
    king: {
      notice: [2.4, (o, a) => {
        for (const d of [1, 0.502, 1.012]) throat(o, 0,
          { f: [[0, 96 * d], [0.2, 118 * d], [0.5, a(92, 104) * d], [1, 70 * d]], length: 2.2, gain: 0.6,
          rough: 0.25, press: 6, air: 0.5, drive: 1.6, attack: 0.15, bend: 1.4,
          mouth: [[[620, 420], 5, 1], [[1050, 800], 6, 0.8], [2500, 6, 0.4]],
          shape: [[0, 0.8], [0.25, 1], [0.45, 0.55], [0.6, 1], [1, 0.25]] });
      }],
      attack: [0.8, (o, a) => {
        for (const d of [1, 0.503]) throat(o, 0, { f: [[0, 112 * d], [0.3, a(138, 156) * d], [1, 84 * d]],
          length: 0.62, gain: 0.7, rough: 0.35, press: 6, air: 0.6, drive: 1.7, attack: 0.025,
          mouth: [[[700, 460], 5, 1], [1050, 6, 0.8], [2500, 6, 0.4]] });
      }],
      wound: [0.7, (o, a) => {
        for (const d of [1, 0.505]) throat(o, 0, { f: [a(130, 150) * d, 84 * d], length: 0.55, gain: 0.7,
          rough: 0.35, press: 6, air: 0.6, drive: 1.6, attack: 0.02,
          mouth: [[620, 5, 1], [1100, 6, 0.7], [2500, 6, 0.35]] });
      }],
      death: [3.6, (o, a) => {
        for (const d of [1, 0.502, 1.5]) throat(o, 0,
          { f: [[0, 170 * d], [0.15, a(180, 200) * d], [1, 40 * d]], length: 3, gain: 0.55, rough: 0.35,
          press: 5, air: 0.8, drive: 1.6, attack: 0.06, bend: 2,
          mouth: [[[850, 320], 4, 1], [[1400, 700], 5, 0.7], [2600, 6, 0.3]] });
        breath(o, 0.6, { f: [2400, 200], q: 1.4, length: 2.8, gain: 0.45, attack: 0.5, bend: 2 });
        for (let i = 0, t = 2; i < 14; i++, t += 0.03 + i * 0.006) strike(o, t, a(480, 1500), 0.3 - i * 0.016,
          [[1, 1, 0.1], [2.4, 0.5, 0.06]], i + 1);
      }],
    },
    man: {
      notice: [0.62, (o, a) => throat(o, 0, { f: [[0, a(128, 146)], [0.3, a(178, 215)], [1, 122]],
        length: a(0.34, 0.48), gain: 1, rough: 0.3, press: 6, air: 0.18, drive: 1.6, attack: 0.018,
        mouth: [[[600, 720], 5, 1], [1150, 6, 0.75], [2550, 7, 0.4], [3500, 7, 0.2]] })],
      attack: [0.36, (o, a) => throat(o, 0, { f: [[0, a(140, 165)], [0.3, a(185, 215)], [1, 120]],
        length: a(0.17, 0.26), gain: 1, rough: 0.45, press: 6, air: 0.45, drive: 1.7, attack: 0.012,
        mouth: [[a(560, 740), 5, 1], [a(1050, 1300), 6, 0.75], [2550, 7, 0.4]] })],
      wound: [0.36, (o, a) => throat(o, 0, { f: [a(165, 200), 112], length: a(0.18, 0.28), gain: 1,
        rough: 0.4, press: 6, air: 0.35, drive: 1.4, attack: 0.01,
        mouth: [[a(480, 640), 5, 1], [a(950, 1250), 6, 0.7], [2500, 7, 0.35]] })],
      death: [1.35, (o, a) => {
        throat(o, 0, { f: [[0, a(205, 240)], [0.15, 225], [1, 82]], length: 0.82, gain: 1, rough: 0.4,
          press: 5.5, air: 0.4, drive: 1.3, attack: 0.02, bend: 2.4,
          mouth: [[[720, 450], 5, 1], [[1200, 850], 6, 0.7], [2550, 7, 0.3]] });
        fall(o, 0.78, 1);
        grains(o, 0.8, { count: 6, spread: 0.3, f: [1800, 4200], q: 5, length: 0.03, gain: 0.4, seed: 3 });
      }],
    },
    woman: {
      notice: [0.6, (o, a) => throat(o, 0, { f: [[0, a(225, 255)], [0.3, a(330, 390)], [1, 230]],
        length: a(0.32, 0.45), gain: 1, rough: 0.18, press: 4.5, air: 0.2, drive: 1.4, attack: 0.018,
        mouth: [[[720, 880], 5, 1], [1380, 6, 0.75], [2900, 7, 0.4], [3900, 7, 0.2]] })],
      attack: [0.34, (o, a) => throat(o, 0, { f: [[0, a(250, 290)], [0.3, a(330, 390)], [1, 220]],
        length: a(0.16, 0.24), gain: 1, rough: 0.25, press: 4.5, air: 0.45, drive: 1.5, attack: 0.012,
        mouth: [[a(700, 880), 5, 1], [a(1350, 1600), 6, 0.75], [2900, 7, 0.4]] })],
      wound: [0.34, (o, a) => throat(o, 0, { f: [a(320, 390), 230], length: a(0.16, 0.26), gain: 1,
        rough: 0.22, press: 4.5, air: 0.35, drive: 1.3, attack: 0.01,
        mouth: [[a(620, 820), 5, 1], [a(1250, 1550), 6, 0.7], [2850, 7, 0.35]] })],
      death: [1.3, (o, a) => {
        throat(o, 0, { f: [[0, a(400, 460)], [0.15, 430], [1, 175]], length: 0.78, gain: 1, rough: 0.2,
          press: 4.5, air: 0.45, drive: 1.2, attack: 0.02, bend: 2.4,
          mouth: [[[880, 560], 5, 1], [[1450, 1100], 6, 0.65], [2850, 7, 0.3]] });
        fall(o, 0.76, 0.85);
      }],
    },
  };
  // How loud each kind of call is, in decibels (see finish in resonance.js).
  const force = { notice: -18.5, attack: -21.5, wound: -20, death: -17.5, howl: -20 };
  const recipes = {};
  for (const [family, calls] of Object.entries(families))
    for (const [call, [long, make]] of Object.entries(calls))
      // What is heard in every fight has the most versions.
      recipes['voice.' + family + '.' + call] = { long, make, level: force[call],
        takes: { attack: 5, wound: 5, notice: 4 }[call] || 3 };
  return recipes;
}
