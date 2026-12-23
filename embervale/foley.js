// The small sounds of the world: feet, blows, cloth, metal, coins, paper, tools. Each recipe is [seconds, decibels,
// takes, maker]. Started from its source text in the sound worker; it uses only the workshop `K`.
export function foley(K) {
  const { tone, breath, strike, grains, throat } = K;
  const thud = (o, t, f, gain, length = 0.2) => tone(o, t,
    { f: [f, Math.max(28, f * 0.36)], length, gain: gain * 0.5, partials: [0, 1, 0.3, 0.14, 0.06],
    attack: 0.003, bend: 6 });
  const STEEL = [[1, 1, 0.42], [2.32, 0.6, 0.3], [4.25, 0.35, 0.2], [6.63, 0.2, 0.12]],
    COIN = [[1, 1, 0.3], [1.51, 0.7, 0.24], [2.63, 0.5, 0.16], [3.9, 0.25, 0.1]],
    IRON = [[1, 1, 0.75], [2.71, 0.7, 0.6], [5.15, 0.4, 0.4], [8.4, 0.22, 0.2]];
  const cloth = (o, t, length, gain, seed) => {
    breath(o, t, { f: [700, 1500], q: 0.7, length, gain, attack: length * 0.35, bend: 3, seed });
    breath(o, t + length * 0.2, { f: [2800, 3800], q: 0.8, length: length * 0.6, gain: gain * 0.35,
      attack: length * 0.2, bend: 3, seed: seed + 5 });
  };
  const mail = (o, t, count, spread, gain, seed) => {
    for (let i = 0; i < count; i++) strike(o, t + (spread * (i + ((seed * 7 + i * 13) % 10) / 10)) / count,
      2300 + ((seed * 131 + i * 419) % 2600), gain * (1 - i / count / 2),
      [[1, 1, 0.09], [1.73, 0.7, 0.07], [2.9, 0.4, 0.04]], seed + i);
  };
  const recipes = {
    // ——— Feet ———
    'step.grass': [0.24, -29, 5, (o, a) => {
      breath(o, 0, { f: [a(900, 1300), 600], q: 0.7, length: 0.13, gain: 0.8, attack: 0.02, seed: a(1, 99) });
      breath(o, 0.02, { f: [a(3000, 4200), 2400], q: 0.8, length: 0.15, gain: 0.32, attack: 0.03,
        seed: a(1, 99) });
      thud(o, 0.004, a(84, 104), 0.5, 0.1);
    }],
    'step.dirt': [0.22, -28.5, 5, (o, a) => {
      breath(o, 0, { f: [a(520, 720), 340], q: 0.8, length: 0.1, gain: 1, attack: 0.006, seed: a(1, 99) });
      grains(o, 0.015, { count: 4, spread: 0.08, f: [1300, 3200], q: 4, length: 0.014, gain: 0.4,
        seed: a(1, 99) | 0 });
      thud(o, 0, a(92, 112), 0.75, 0.11);
    }],
    'step.road': [0.22, -28, 5, (o, a) => {
      grains(o, 0, { count: 7, spread: 0.09, f: [1500, 4200], q: 4, length: 0.016, gain: 0.8,
        seed: a(1, 99) | 0 });
      breath(o, 0, { f: [a(900, 1200), 500], q: 0.9, length: 0.08, gain: 0.7, attack: 0.003,
        seed: a(1, 99) });
      thud(o, 0, a(108, 128), 0.6, 0.09);
    }],
    'step.stone': [0.22, -28, 5, (o, a) => {
      breath(o, 0, { f: [a(1700, 2300), 900], q: 1.4, length: 0.045, gain: 1, attack: 0.001,
        seed: a(1, 99) });
      strike(o, 0, a(620, 760), 0.24, [[1, 1, 0.05], [2.3, 0.5, 0.03]], 3);
      breath(o, 0.05, { f: [a(1200, 1600), 800], q: 0.8, length: 0.08, gain: 0.22, attack: 0.02,
        seed: a(1, 99) });
      thud(o, 0, a(130, 160), 0.45, 0.07);
    }],
    'step.wood': [0.26, -27.5, 5, (o, a) => {
      strike(o, 0, a(165, 215), 0.9, [[1, 1, 0.12], [2.1, 0.6, 0.08], [3.7, 0.35, 0.05], [5.2, 0.2, 0.03]],
        a(1, 99) | 0);
      breath(o, 0, { f: [a(1100, 1500), 600], q: 1, length: 0.05, gain: 0.45, attack: 0.001,
        seed: a(1, 99) });
    }],
    'step.sand': [0.26, -29, 4, (o, a) => breath(o, 0,
      { f: [a(1300, 1700), 800], q: 0.5, length: 0.2, gain: 1, attack: 0.04, seed: a(1, 99) })],
    'step.snow': [0.3, -27, 5, (o, a) => {
      // Snow creaks: it is many small breaks close together.
      grains(o, 0, { count: 16, spread: 0.17, f: [a(1300, 1700), 3400], q: 3, length: 0.02, gain: 1, bend: 4,
        seed: a(1, 99) | 0 });
      breath(o, 0, { f: [a(1900, 2400), 1100], q: 1.2, length: 0.2, gain: 0.5, attack: 0.05, bend: 3,
        seed: a(1, 99) });
      thud(o, 0.01, 88, 0.3, 0.1);
    }],
    'step.ash': [0.24, -29, 4, (o, a) => {
      breath(o, 0, { f: [a(700, 950), 480], q: 0.5, length: 0.17, gain: 1, attack: 0.02, seed: a(1, 99) });
      grains(o, 0.02, { count: 6, spread: 0.1, f: [2200, 5000], q: 5, length: 0.012, gain: 0.4,
        seed: a(1, 99) | 0 });
      thud(o, 0, 92, 0.4, 0.1);
    }],
    'step.water': [0.42, -25.5, 5, (o, a) => {
      breath(o, 0, { f: [a(800, 1100), 2400], q: 0.6, length: 0.26, gain: 0.8, attack: 0.02,
        seed: a(1, 99) });
      for (let i = 0; i < 4; i++) tone(o, 0.03 + i * a(0.03, 0.06),
        { f: [a(420, 700), a(900, 1400)], length: 0.06, gain: 0.28, attack: 0.008, bend: 4 });
    }],
    'step.hoof': [0.24, -26, 5, (o, a) => {
      strike(o, 0, a(300, 380), 0.7, [[1, 1, 0.07], [2.2, 0.7, 0.05], [3.9, 0.4, 0.03]], a(1, 99) | 0);
      thud(o, 0, a(125, 150), 0.9, 0.11);
      breath(o, 0, { f: [a(800, 1200), 420], q: 0.8, length: 0.09, gain: 0.5, attack: 0.003,
        seed: a(1, 99) });
    }],
    land: [0.4, -23, 3, (o, a) => {
      thud(o, 0, a(105, 125), 1, 0.22);
      breath(o, 0, { f: [900, 320], q: 0.7, length: 0.18, gain: 0.6, attack: 0.004, seed: a(1, 99) });
      cloth(o, 0.03, 0.24, 0.25, a(1, 99));
    }],
    jump: [0.3, -31, 3, (o, a) => cloth(o, 0, 0.26, 0.7, a(1, 99))],
    // ——— Blows ———
    'hit.steel': [0.6, -18.5, 5, (o, a) => {
      breath(o, 0, { f: [a(3000, 3800), 900], q: 0.8, length: 0.1, gain: 0.95, attack: 0.002,
        seed: a(1, 99) });
      strike(o, 0, a(1050, 1560), 0.26, STEEL, a(1, 99) | 0);
      thud(o, 0, a(150, 180), 1, 0.2);
    }],
    'hit.blood': [0.4, -18.5, 5, (o, a) => {
      breath(o, 0, { f: [a(1300, 1700), 320], q: 0.7, length: 0.17, gain: 1, attack: 0.003, seed: a(1, 99) });
      breath(o, 0.02, { f: [a(2600, 3400), 1500], q: 1.4, length: 0.09, gain: 0.4, attack: 0.004,
        seed: a(1, 99) });
      thud(o, 0, a(120, 150), 1, 0.2);
    }],
    'hit.arrow': [0.6, -19, 4, (o, a) => {
      breath(o, 0, { f: [a(1700, 2100), 4200], q: 1.5, length: 0.16, gain: 0.4, attack: 0.05,
        seed: a(1, 99) });
      strike(o, 0.15, a(210, 260), 0.6, [[1, 1, 0.1], [2.4, 0.6, 0.06], [4.1, 0.3, 0.04]], 2);
      breath(o, 0.15, { f: [2400, 700], q: 0.9, length: 0.08, gain: 0.7, attack: 0.001, seed: a(1, 99) });
      thud(o, 0.15, 170, 0.8, 0.14);
    }],
    // Laid over a blow that counts double.
    crit: [0.9, -15, 3, (o, a) => {
      thud(o, 0, a(78, 92), 1.1, 0.5);
      breath(o, 0, { f: [a(4400, 5200), 1300], q: 0.7, length: 0.2, gain: 0.9, attack: 0.002,
        seed: a(1, 99) });
      strike(o, 0.012, a(1660, 1880), 0.28, [[1, 1, 0.8], [2.76, 0.5, 0.5], [5.4, 0.3, 0.3]], 4);
    }],
    hurt: [0.4, -18.5, 4, (o, a) => {
      breath(o, 0, { f: [a(560, 700), 200], q: 0.7, length: 0.2, gain: 1, attack: 0.004, seed: a(1, 99) });
      thud(o, 0, a(130, 160), 1.2, 0.24);
      cloth(o, 0.02, 0.2, 0.2, a(1, 99));
    }],
    miss: [0.36, -24, 4, (o, a) => breath(o, 0, { f: [[0, a(500, 700)], [0.45, a(1700, 2300)], [1, 700]],
      q: 1.4, length: 0.3, gain: 1, attack: 0.12, bend: 3, seed: a(1, 99) })],
    dodge: [0.42, -24, 3, (o, a) => {
      breath(o, 0, { f: [[0, 600], [0.4, a(1500, 2000)], [1, 600]], q: 1.1, length: 0.26, gain: 0.8,
        attack: 0.1, bend: 3, seed: a(1, 99) });
      breath(o, 0.18, { f: [800, 420], q: 0.8, length: 0.14, gain: 0.6, attack: 0.01, seed: a(1, 99) });
    }],
    parry: [0.9, -19, 4, (o, a) => {
      const f = a(1500, 2100);
      strike(o, 0, f, 0.4, [[1, 1, 0.75], [1.48, 0.7, 0.6], [2.61, 0.6, 0.45], [4.3, 0.4, 0.25]],
        a(1, 99) | 0);
      strike(o, 0.018, f * 1.12, 0.26, [[1, 1, 0.5], [2.3, 0.6, 0.35]], 6);
      breath(o, 0, { f: [5200, 2600], q: 1, length: 0.12, gain: 0.7, attack: 0.001, seed: a(1, 99) });
    }],
    block: [0.55, -18.5, 4, (o, a) => {
      strike(o, 0, a(230, 290), 0.9, [[1, 1, 0.16], [1.9, 0.7, 0.11], [3.1, 0.4, 0.07]], a(1, 99) | 0);
      strike(o, 0.004, a(760, 930), 0.2, IRON.map(([r, g, s]) => [r, g, s * 0.5]), 8);
      thud(o, 0, 130, 1, 0.18);
      breath(o, 0, { f: [2200, 700], q: 0.8, length: 0.07, gain: 0.6, attack: 0.001, seed: a(1, 99) });
    }],
    // The ground jumps, then the gravel comes down again.
    slam: [1.5, -13, 3, (o, a) => {
      thud(o, 0, a(80, 92), 1.4, 0.85);
      breath(o, 0, { f: [1300, 90], q: 0.5, kind: 'low', length: 0.75, gain: 1.4, attack: 0.004,
        seed: a(1, 99) });
      grains(o, 0.12, { count: 16, spread: 0.85, f: [500, 2400], q: 4, length: 0.04, gain: 0.5,
        seed: a(1, 99) | 0 });
    }],
    // ——— Things ———
    coin: [0.6, -19.5, 5, (o, a) => {
      for (let i = 0, t = 0; i < 5; i++, t += a(0.035, 0.075)) strike(o, t, a(2400, 3700), 0.5 - i * 0.06,
        COIN, a(1, 99) | 0);
    }],
    loot: [0.6, -21, 3, (o, a) => {
      cloth(o, 0, 0.2, 0.7, a(1, 99));
      strike(o, 0.1, a(1500, 2200), 0.12, STEEL, 3);
      thud(o, 0.12, 190, 0.3, 0.1);
    }],
    'equip.cloth': [0.5, -22, 3, (o, a) => {
      cloth(o, 0, 0.26, 1, a(1, 99));
      cloth(o, 0.18, 0.24, 0.7, a(1, 99));
    }],
    'equip.leather': [0.6, -21, 3, (o, a) => {
      cloth(o, 0, 0.24, 0.6, a(1, 99));
      throat(o, 0.08, { f: [a(120, 160), a(190, 240)], length: 0.26, gain: 0.5, rough: 0.7, press: 24,
        air: 0.05, attack: 0.05, mouth: [[640, 7, 1], [1500, 7, 0.7]] });
      strike(o, 0.34, a(1700, 2100), 0.12, STEEL, 5);
      thud(o, 0.34, 210, 0.5, 0.08);
    }],
    'equip.metal': [0.8, -20, 3, (o, a) => {
      mail(o, 0, 9, 0.24, 0.3, a(1, 99) | 0);
      cloth(o, 0, 0.22, 0.4, a(1, 99));
      strike(o, 0.27, a(560, 700), 0.4, IRON.map(([r, g, s]) => [r, g, s * 0.45]), 4);
      thud(o, 0.27, 170, 0.8, 0.12);
    }],
    'equip.weapon': [0.9, -20, 3, (o, a) => {
      breath(o, 0, { f: [a(2600, 3200), 6400], q: 2.2, length: 0.3, gain: 0.8, attack: 0.18, bend: 3,
        seed: a(1, 99) });
      strike(o, 0.24, a(2100, 2500), 0.3, [[1, 1, 0.6], [1.49, 0.6, 0.5], [2.8, 0.4, 0.3]], 9);
      thud(o, 0.02, 200, 0.3, 0.08);
    }],
    unequip: [0.5, -22, 3, (o, a) => {
      strike(o, 0, a(1300, 1700), 0.1, STEEL, 2);
      cloth(o, 0.03, 0.3, 0.9, a(1, 99));
      thud(o, 0.26, 150, 0.4, 0.1);
    }],
    bag: [0.45, -23.5, 3, (o, a) => {
      cloth(o, 0, 0.26, 1, a(1, 99));
      strike(o, 0.16, a(1900, 2400), 0.12, STEEL.slice(0, 2), 2);
    }],
    unbag: [0.4, -24.5, 3, (o, a) => {
      cloth(o, 0, 0.18, 0.9, a(1, 99));
      thud(o, 0.13, 180, 0.5, 0.09);
    }],
    page: [0.5, -20, 4, (o, a) => {
      breath(o, 0, { f: [[0, a(2200, 2700)], [0.5, a(4200, 5200)], [1, 3000]], q: 0.8, length: 0.32, gain: 1,
        attack: 0.13, bend: 3, rough: 0.35, beat: a(24, 36), seed: a(1, 99) });
      breath(o, 0.27, { f: [1300, 700], q: 0.8, length: 0.1, gain: 0.5, attack: 0.005, seed: a(1, 99) });
    }],
    quill: [0.5, -22.5, 3, (o, a) => {
      for (const [t, l] of [[0, 0.1], [0.14, 0.07], [0.25, 0.16]]) breath(o, t,
        { f: [a(3200, 3900), a(4600, 5600)], q: 2, length: l, gain: 1, attack: 0.02, rough: 0.5, beat: 60,
        seed: a(1, 99) });
    }],
    drink: [1.05, -20.5, 3, (o, a) => {
      // The cork, then three swallows.
      tone(o, 0, { f: [a(420, 480), a(900, 1050)], length: 0.05, gain: 0.8, attack: 0.002, bend: 5 });
      breath(o, 0, { f: 2600, q: 1.5, length: 0.04, gain: 0.5, attack: 0.001 });
      for (let i = 0; i < 3; i++) {
        const t = 0.24 + i * a(0.2, 0.25);
        tone(o, t, { f: [[0, a(230, 280)], [0.5, a(420, 520)], [1, 210]], length: 0.13, gain: 0.7,
          partials: [0, 1, 0.4, 0.15], attack: 0.02, bend: 3 });
        breath(o, t, { f: [700, 1500], q: 1.4, length: 0.1, gain: 0.3, attack: 0.03, seed: i + 2 });
      }
    }],
    eat: [0.95, -21.5, 3, (o, a) => {
      for (let i = 0; i < 3; i++) {
        const t = i * a(0.23, 0.3);
        grains(o, t, { count: 7, spread: 0.1, f: [900, 3000], q: 2.5, length: 0.02, gain: 1,
          seed: a(1, 99) | 0 });
        breath(o, t, { f: [1200, 500], q: 0.8, length: 0.1, gain: 0.5, attack: 0.008, seed: a(1, 99) });
      }
    }],
    craft: [1.4, -18, 3, (o, a) => {
      for (const [i, t] of [0, 0.27, 0.54].entries()) {
        strike(o, t, i === 2 ? 1240 : a(1030, 1090), 0.4, IRON, i + 2);
        breath(o, t, { f: 3600, q: 0.9, length: 0.05, gain: 0.6, attack: 0.001, seed: i + 1 });
        thud(o, t, 200, 0.6, 0.1);
      }
    }],
    mine: [1.3, -18, 3, (o, a) => {
      for (const t of [0, 0.42, 0.84]) {
        breath(o, t, { f: [2300, 700], q: 0.8, length: 0.07, gain: 0.9, attack: 0.001, seed: a(1, 99) });
        strike(o, t, a(860, 1010), 0.32, [[1, 1, 0.24], [2.9, 0.6, 0.16], [4.7, 0.3, 0.1]], a(1, 99) | 0);
        thud(o, t, 160, 0.6, 0.1);
        grains(o, t + 0.07, { count: 5, spread: 0.2, f: [900, 2400], q: 5, length: 0.03, gain: 0.4,
          seed: a(1, 99) | 0 });
      }
    }],
    gather: [1.2, -21.5, 3, (o, a) => {
      for (const t of [0, 0.3, 0.64]) {
        breath(o, t, { f: [a(1800, 2600), 3600], q: 0.9, length: 0.22, gain: 0.8, attack: 0.06, rough: 0.4,
          beat: 34, seed: a(1, 99) });
        grains(o, t + 0.05, { count: 5, spread: 0.12, f: [1500, 4500], q: 5, length: 0.014, gain: 0.5,
          seed: a(1, 99) | 0 });
      }
      breath(o, 0.9, { f: [1500, 600], q: 2, length: 0.05, gain: 0.9, attack: 0.001 });
    }],
    // A flock takes off: twenty small wings, each beating for itself.
    flutter: [0.95, -24, 3, (o, a) => {
      for (let k = 0; k < 7; k++) {
        const beat = a(15, 24),
          from = a(0, 0.14);
        for (let i = 0; i < 9; i++) breath(o, from + i / beat,
          { f: [a(1300, 2300), 900], q: 0.9, length: 0.034, gain: 0.7 * (1 - i / 10), attack: 0.008 });
      }
    }],
    splash: [1, -19.5, 3, (o, a) => {
      breath(o, 0, { f: [[0, 700], [0.3, a(1900, 2500)], [1, 900]], q: 0.5, length: 0.7, gain: 0.8,
        attack: 0.03, seed: a(1, 99) });
      for (let i = 0; i < 8; i++) tone(o, 0.05 + i * a(0.04, 0.08),
        { f: [a(420, 820), a(1000, 1700)], length: 0.08, gain: 0.3, attack: 0.008, bend: 4 });
    }],
    // A hoof, a creak and a snort.
    ride: [1.3, -19, 3, (o, a) => {
      for (const [i, t] of [0, 0.11, 0.3, 0.41].entries()) thud(o, t, i % 2 ? 142 : 172, 0.8, 0.11);
      throat(o, 0.12, { f: [150, 230], length: 0.24, gain: 0.3, rough: 0.7, press: 24, air: 0.05,
        mouth: [[640, 7, 1], [1500, 7, 0.7]] });
      breath(o, 0.62, { f: [[0, 900], [0.3, 1700], [1, 500]], q: 0.8, length: 0.55, gain: 0.9, attack: 0.04,
        bend: 3, rough: 0.8, beat: a(24, 30), seed: a(1, 99) });
    }],
    flight: [2, -16.5, 2, (o, a) => {
      for (const t of [0, 0.45, 0.9]) breath(o, t,
        { f: [[0, 220], [0.5, a(620, 800)], [1, 240]], q: 0.7, length: 0.5, gain: 1, attack: 0.18, bend: 3,
        seed: a(1, 99) });
      throat(o, 0.3, { f: [[0, 900], [0.25, 1750], [1, 1050]], length: 0.8, gain: 0.35, rough: 0.25, press: 3,
        air: 0.2, attack: 0.05, mouth: [[1900, 3, 1], [3600, 4, 0.5]] });
    }],
    bond: [0.8, -20.5, 2, (o, a) => {
      for (const t of [0, 0.2]) throat(o, t, { f: [[0, 480], [0.4, a(760, 860)], [1, 640]], length: 0.16,
        gain: 1, rough: 0.12, press: 3, air: 0.15, attack: 0.02, mouth: [[1000, 3, 1], [2100, 4, 0.5]] });
      cloth(o, 0.35, 0.3, 0.3, a(1, 99));
    }],
    // ——— Hand and page ———
    click: [0.09, -24.5, 3, (o, a) => {
      strike(o, 0, a(900, 1050), 0.6, [[1, 1, 0.03], [2.3, 0.6, 0.02]], 2);
      thud(o, 0, 300, 0.6, 0.05);
      breath(o, 0, { f: 2800, q: 1.4, length: 0.02, gain: 0.3, attack: 0.001 });
    }],
    error: [0.26, -24, 2, (o) => {
      for (const t of [0, 0.085]) {
        tone(o, t, { f: [165, 140], length: 0.13, gain: 0.8, partials: [0, 1, 0.5, 0.35, 0.2],
          attack: 0.004 });
        breath(o, t, { f: 700, q: 1.2, length: 0.03, gain: 0.3, attack: 0.001 });
      }
    }],
  };
  return Object.fromEntries(Object.entries(recipes).map(([name, [long, level, takes, make]]) => [name,
    { long, level, takes, make }]));
}
