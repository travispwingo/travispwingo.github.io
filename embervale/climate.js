import * as T from './lib/three.module.min.js';

// Every mood of the sky and its light, as plain numbers. `cool` repaints the blue parts of the panorama and
// `warm` its clouds; `remap` says how far to move from the original brushwork. `zenith` deepens the top of
// the sky and `ember` glows above the horizon. Under a high sun the same painting is laid out again in
// daylight, by the share `noon`: `azure` at the top of the sky and `veil` above the horizon, with clouds that
// run from `cloud` in the sun to `under` in the shade. The finishing pass reads the rest: `shade` is mixed
// into the darks, and `dye` is the colour the land is steeped in, which `rein` holds back so that stone,
// cloth and skin keep a colour of their own.
const colours = [
  'cool',
  'warm',
  'zenith',
  'ember',
  'fog',
  'sun',
  'sky',
  'ground',
  'fill',
  'aurora',
  'shade',
  'dye',
  'azure',
  'veil',
  'cloud',
  'under',
];
const numbers = [
  'noon',
  'remap',
  'gain',
  'sunPower',
  'hemiPower',
  'fillPower',
  'density',
  'haze',
  'clouds',
  'stars',
  'curtains',
  'lamp',
  'rein',
];
const defaults = {
  dawn: {
    noon: 0.56,
    remap: 0,
    gain: 1,
    sunPower: 3.3,
    hemiPower: 1.85,
    fillPower: 1.25,
    density: 0.0088,
    haze: 0.3,
    clouds: 0.3,
    stars: 0,
    curtains: 0,
    lamp: 0,
    rein: 0.45,
  },
  day: {
    noon: 0.84,
    remap: 0,
    gain: 1,
    sunPower: 4.9,
    hemiPower: 1.5,
    fillPower: 1,
    density: 0.0054,
    haze: 0.16,
    clouds: 0.16,
    stars: 0,
    curtains: 0,
    lamp: 0,
    rein: 0.5,
  },
  gold: {
    noon: 0,
    remap: 0,
    gain: 1,
    sunPower: 4.3,
    hemiPower: 1.7,
    fillPower: 1.4,
    density: 0.0078,
    haze: 0.55,
    clouds: 0.35,
    stars: 0,
    curtains: 0,
    lamp: 0,
    rein: 0.5,
  },
  night: {
    noon: 0,
    remap: 0,
    gain: 1.05,
    sunPower: 1.75,
    hemiPower: 1.35,
    fillPower: 0.95,
    density: 0.0088,
    haze: 0.14,
    clouds: 0.25,
    stars: 1,
    curtains: 0,
    lamp: 3.6,
    rein: 0.25,
  },
};
const blank = {
  cool: 0xffffff,
  warm: 0xffffff,
  zenith: 0xffffff,
  ember: 0x000000,
  aurora: 0x3dffc0,
  shade: 0x3a4a90,
  dye: 0x808080,
  azure: 0x3378e6,
  veil: 0xb4dcf8,
  cloud: 0xfffdf6,
  under: 0x809cd0,
};
function look(phase, options) {
  const mood = { ...defaults[phase], ...blank, ...options };
  for (const key of colours) mood[key] = new T.Color(mood[key]);
  return Object.assign(mood, { pall: new T.Color(), cover: 0 });
}
// Day and dawn are painted over the evening sky, so both start from the dyes of `gold`. Dawn is the light of
// the day through a low, pale rose sun, with blue shadows and mist in the hollows.
const evening = ['cool', 'warm', 'remap', 'zenith', 'ember'];
const daylight = ['azure', 'veil', 'cloud', 'under'];
const pick = (from, keys) => Object.fromEntries(keys.filter((key) => key in from).map((key) => [
  key,
  from[key],
]));
const climate = (day, gold, night, dawn) => {
  const paint = pick(day, daylight),
    noon = look('day', { ...pick(gold, evening), ...day });
  return {
    dawn: look('dawn', {
      ...pick(gold, evening),
      ...paint,
      sun: 0xffd9cc,
      sky: 0x8cb0f0,
      ground: day.ground,
      fill: 0xf4e4f4,
      fog: day.fog,
      shade: 0x2c4c88,
      dye: day.dye,
      rein: noon.rein,
      sunPower: noon.sunPower * 0.78,
      hemiPower: noon.hemiPower * 0.94,
      density: noon.density * 1.4,
      curtains: noon.curtains,
      ...dawn,
    }),
    day: noon,
    gold: look('gold', { ...paint, ...gold }),
    night: look('night', { ...paint, ...night }),
  };
};

export const climates = [
  // Hearthvale: the menu painting itself. Royal blue and violet above, apricot low, teal in the valley.
  climate(
    {
      azure: 0x1c4cd8,
      veil: 0x86b8f6,
      cloud: 0xffeedc,
      under: 0x7078cc,
      fog: 0x6ca6cc,
      sun: 0xffe4b4,
      sky: 0x88a8f0,
      ground: 0x4a5440,
      fill: 0xffe6c8,
      shade: 0x20406c,
      dye: 0x58b020,
      rein: 0.4,
    },
    {
      cool: 0x5470dc,
      warm: 0xffb482,
      remap: 0.46,
      zenith: 0x7482dc,
      ember: 0x8a4414,
      fog: 0x4f97a4,
      sun: 0xffbc6c,
      sky: 0x6f8cf0,
      ground: 0x26485a,
      fill: 0xffcca4,
      shade: 0x164a72,
      dye: 0x58b020,
      rein: 0.3,
    },
    { fog: 0x1d4a78, sun: 0x9fc4ff, sky: 0x5c86ff, ground: 0x2c2f5c, fill: 0xa8b4f4 },
  ),
  // Amberwood: copper leaves over blue and violet shadows.
  climate(
    {
      azure: 0x2c50c8,
      veil: 0xa8bce6,
      cloud: 0xffeacc,
      under: 0x7a72b8,
      fog: 0x8c8cb4,
      sun: 0xffdca0,
      sky: 0x88a0ec,
      ground: 0x584454,
      fill: 0xffe4c8,
      rein: 0.12,
      shade: 0x2c4080,
      dye: 0xe07a28,
    },
    {
      cool: 0x5c7cd0,
      warm: 0xffb060,
      remap: 0.62,
      zenith: 0x8494dc,
      ember: 0x8c4c10,
      fog: 0x7c86ac,
      sun: 0xffc488,
      sky: 0x7c98dc,
      ground: 0x4c4458,
      fill: 0xffe0c0,
      hemiPower: 1.7,
      rein: 0.12,
      shade: 0x28488c,
      dye: 0xe07a28,
    },
    {
      cool: 0x5070d8,
      warm: 0xffb070,
      remap: 0.25,
      fog: 0x303f78,
      sun: 0xb4c4ff,
      sky: 0x6480f4,
      ground: 0x34305c,
      fill: 0xc0b4ec,
      dye: 0xe07a28,
    },
  ),
  // Mistfen: teal mist under a peach sky, with lantern gold on every edge that faces the light.
  climate(
    {
      azure: 0x2478b8,
      veil: 0x98d0d4,
      cloud: 0xffecd0,
      under: 0x5a84b0,
      fog: 0x529ca4,
      sun: 0xffe2ac,
      sky: 0x88b4e4,
      ground: 0x3c5458,
      fill: 0xffe0c0,
      sunPower: 4.7,
      density: 0.0078,
      rein: 0.6,
      shade: 0x14506c,
      dye: 0x3cb070,
    },
    {
      cool: 0x3c86a8,
      warm: 0xffbe92,
      remap: 0.74,
      zenith: 0x5c9cc0,
      ember: 0x8c4c28,
      fog: 0x559ca4,
      sun: 0xffc08a,
      sky: 0x80a8e4,
      ground: 0x3c4660,
      fill: 0xffd4b4,
      sunPower: 4.1,
      density: 0.0098,
      clouds: 0.6,
      rein: 0.6,
      shade: 0x144c64,
      dye: 0x3cb070,
    },
    {
      cool: 0x2c9cb0,
      warm: 0x7cf0d8,
      remap: 0.6,
      fog: 0x17585f,
      sun: 0x9cdcec,
      sky: 0x5498d0,
      ground: 0x243c50,
      fill: 0xd0c4b8,
      density: 0.0106,
      stars: 0.5,
      dye: 0x3cb070,
    },
  ),
  // The Ash March: ember light against slate-blue smoke.
  climate(
    {
      noon: 0.62,
      azure: 0x38407c,
      veil: 0xc8785c,
      cloud: 0xf4b48c,
      under: 0x544868,
      fog: 0x686884,
      sun: 0xffc486,
      sky: 0x8ca4dc,
      ground: 0x483e50,
      fill: 0xffe0cc,
      sunPower: 5.6,
      hemiPower: 1.7,
      density: 0.0068,
      clouds: 0.5,
      rein: 0.42,
      shade: 0x1c4468,
      dye: 0xe05038,
    },
    {
      cool: 0x46587c,
      warm: 0xff8648,
      remap: 0.88,
      zenith: 0x4c5c88,
      ember: 0xa03408,
      fog: 0x5c6c8c,
      sun: 0xffb27c,
      sky: 0x8cacd8,
      ground: 0x40505c,
      fill: 0xf4e4d8,
      hemiPower: 2.3,
      density: 0.0086,
      clouds: 0.8,
      rein: 0.42,
      shade: 0x1c4c64,
      dye: 0xe05038,
    },
    {
      cool: 0x46507c,
      warm: 0xff7840,
      remap: 0.7,
      gain: 1.25,
      fog: 0x28304c,
      sun: 0xb8c0ec,
      sky: 0x6c84dc,
      ground: 0x343c5c,
      fill: 0xe0b8b0,
      hemiPower: 1.7,
      density: 0.0094,
      stars: 0.35,
      rein: 0.45,
      dye: 0xe05038,
    },
  ),
  // Violet Reach: amethyst twilight, gold where the sun lands and teal where it does not.
  climate(
    {
      azure: 0x4438d4,
      veil: 0xbca4f6,
      cloud: 0xffe2e6,
      under: 0x7864c4,
      fog: 0x7484c4,
      sun: 0xffe0a4,
      sky: 0x98a8f0,
      ground: 0x385664,
      fill: 0xffe8cc,
      hemiPower: 1.75,
      fillPower: 1.2,
      curtains: 0.14,
      aurora: 0xff8cf0,
      rein: 0.5,
      shade: 0x104c70,
      dye: 0x9c40e0,
    },
    {
      cool: 0x5c48d4,
      warm: 0xffb08c,
      remap: 0.66,
      zenith: 0x7c74d4,
      ember: 0x8c4c18,
      fog: 0x6488b4,
      sun: 0xffcc80,
      sky: 0x70b4e0,
      ground: 0x24505c,
      fill: 0xffe8cc,
      curtains: 0.55,
      aurora: 0xc070ff,
      rein: 0.68,
      shade: 0x0c5064,
      dye: 0x9c40e0,
    },
    {
      cool: 0x7448f0,
      warm: 0xe888ff,
      remap: 0.6,
      fog: 0x2c3c80,
      sun: 0xd0ccff,
      sky: 0x6c98d0,
      ground: 0x2c4c5c,
      fill: 0xf4d0c0,
      curtains: 1.1,
      aurora: 0xb45cff,
      rein: 0.4,
      dye: 0x9c40e0,
    },
    // The blue shadows of other lands would make the violet meadows navy.
    { sky: 0xb89cec, shade: 0x46307c },
  ),
  // Frostcrown: glacier light, with the northern fires over the peaks.
  climate(
    {
      azure: 0x1854dc,
      veil: 0x98ccfa,
      cloud: 0xfff4ea,
      under: 0x7890dc,
      fog: 0x80b4e4,
      sun: 0xffecc6,
      sky: 0x78a8ff,
      ground: 0x5474a4,
      fill: 0xffe6d0,
      sunPower: 3.2,
      hemiPower: 1.2,
      density: 0.005,
      shade: 0x18489c,
    },
    {
      cool: 0x4478e0,
      warm: 0xffc8ac,
      remap: 0.58,
      zenith: 0x7498e4,
      ember: 0x84441c,
      fog: 0x6ca4c8,
      sun: 0xffc488,
      sky: 0x74a0ff,
      ground: 0x345488,
      fill: 0xf8dcd4,
      sunPower: 3.2,
      hemiPower: 1.4,
      fillPower: 1.1,
      density: 0.0066,
      curtains: 0.4,
      shade: 0x184888,
    },
    {
      cool: 0x3c88e8,
      warm: 0xa4e4ff,
      remap: 0.4,
      fog: 0x245888,
      sun: 0xb0dcff,
      sky: 0x68a8ff,
      ground: 0x28406c,
      fill: 0xb0c8ec,
      sunPower: 1.5,
      density: 0.0078,
      curtains: 1.2,
    },
  ),
];

// Dungeon ambience, keyed by zone id. There is no sky, so only fog, a high soft key and a lantern remain.
const interior = (options) =>
  look('night', {
    density: 0.017,
    haze: 0,
    clouds: 0,
    stars: 0,
    sunPower: 1.15,
    hemiPower: 1.5,
    fillPower: 0.6,
    lamp: 17,
    rein: 0,
    ...options,
  });
export const interiors = {
  6: interior({
    fog: 0x14283a,
    sun: 0xb4cce8,
    sky: 0x8098b4,
    ground: 0x4c4658,
    fill: 0xffdcb4,
    shade: 0x164a60,
    dye: 0x7050c0,
    rein: 0.4,
  }),
  7: interior({
    fog: 0x3c1812,
    sun: 0xffbc8c,
    sky: 0x8c98bc,
    ground: 0x4c4858,
    shade: 0x20406c,
    dye: 0xe05a28,
    rein: 0.3,
    fill: 0xffcca0,
    density: 0.014,
  }),
  8: interior({
    fog: 0x1c4868,
    sun: 0xd0e8ff,
    sky: 0x94acd0,
    ground: 0x585c7c,
    fill: 0xffe4d0,
    dye: 0x2860e0,
    rein: 0.35,
    density: 0.014,
    lamp: 12,
  }),
};

const mix = (a, b, u) => a + (b - a) * u;
const ease = T.MathUtils.smoothstep;

// ——— Weather ———
// What may blow over each land, as [kind, share of the spells, lightest, heaviest]. Whatever is left of the
// shares stays clear.
const spells = [
  [['rain', 0.38, 0.45, 0.95], ['fog', 0.14, 0.5, 0.8]],
  [['rain', 0.4, 0.4, 0.9], ['fog', 0.12, 0.45, 0.7]],
  [['rain', 0.38, 0.5, 1], ['fog', 0.3, 0.6, 1]],
  [['ash', 0.52, 0.5, 1]],
  [['petals', 0.52, 0.5, 1]],
  [['snow', 0.62, 0.35, 1]],
];
const watch = 420;
const chance = (a, b) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
// The weather over a land at a time in seconds: { kind, amount }. The same question always gets the same
// answer. Every seven minutes hold at most one spell. It swells for the better part of a minute and ebbs a
// little slower. The first seven minutes are always clear, so that a new hero sees the land at its best.
export function weatherAt(zoneId, seconds) {
  const n = Math.floor(seconds / watch);
  let roll = chance(n, zoneId + 1);
  const spell = n > 0 && spells[zoneId]?.find(([, share]) => (roll -= share) < 0);
  if (!spell) return { kind: 'clear', amount: 0 };
  const [kind, , light, heavy] = spell,
    length = 190 + 190 * chance(n, zoneId + 21),
    t = seconds - n * watch - (watch - length) * chance(n, zoneId + 41);
  const swell = ease(t, 0, 50) * (1 - ease(t, length - 70, length));
  if (swell <= 0) return { kind: 'clear', amount: 0 };
  return {
    kind,
    amount: mix(light, heavy, chance(n, zoneId + 61)) * swell * (0.92 + 0.08 * Math.sin(t * 0.07)),
  };
}
// The clock the weather runs on. A new hero starts under a clear sky, a returning one in the middle of
// things.
const began = new WeakMap();
export function weatherClock(game) {
  const { xp, level, hour } = game.p;
  if (!began.has(game)) began.set(game, xp ? Math.floor((level * 24 + hour) * 60 + xp) : 0);
  return began.get(game) + game.time;
}
// The air around the hero at this moment, from 0 to 1, soft across borders and still in a dungeon. They are
// uniforms, so a material may use them directly. `wet` is how wet the ground is: it fills within half a
// minute of rain and dries over two. `veil` is how much of the far distance the weather hides.
const kinds = ['rain', 'snow', 'ash', 'petals', 'fog'];
export const air = Object.fromEntries([...kinds, 'wet', 'veil'].map((key) => [key, { value: 0 }]));
// What a full spell of each kind does: the colour it lays over the sky and the light, how much of the sky it
// covers, how much sun and sky light is left, how much thicker the haze grows, and how much of the distance
// it hides.
const spell = {
  rain: { pall: 0x7f93a8, cover: 0.94, sun: 0.4, sky: 0.98, thick: 1.1, hide: 0.55 },
  snow: { pall: 0xbccbdd, cover: 0.86, sun: 0.55, sky: 1.05, thick: 1.8, hide: 0.72 },
  ash: { pall: 0x8c6450, cover: 0.88, sun: 0.5, sky: 0.95, thick: 1.5, hide: 0.7 },
  petals: { pall: 0xe0b4e4, cover: 0.16, sun: 1, sky: 1.04, thick: 0.25, hide: 0.12 },
  fog: { pall: 0xb2c4c4, cover: 0.62, sun: 0.5, sky: 1.08, thick: 2.7, hide: 0.88 },
};
for (const s of Object.values(spell)) s.pall = new T.Color(s.pall);
// Out in the made land the light of a region reaches farther than its snow lies. `like` is the region whose specks
// and leaves fill the air there, or null in the heart, and `white` how much of what falls comes as snow and not
// as rain.
export const aloft = { like: null, white: 1 };
export function breathe(game, weights, dt) {
  const seconds = weatherClock(game),
    near = Object.fromEntries(kinds.map((key) => [key, 0]));
  weights.forEach((w, id) => {
    if (w <= 0) return;
    const { kind, amount } = weatherAt(id, seconds);
    if (!amount) return;
    const frozen = kind === 'snow' ? aloft.white : 1;
    near[kind] += w * amount * frozen;
    near.rain += w * amount * (1 - frozen);
  });
  // A hero who steps out of a dungeon, or off a skywing, meets the new weather within a second or two.
  const quick = Math.min(1, dt * 1.6);
  let hidden = 0;
  for (const key of kinds) {
    air[key].value += (near[key] - air[key].value) * quick;
    hidden += air[key].value * spell[key].hide;
  }
  air.veil.value = Math.min(0.94, hidden);
  const rain = Math.min(1, near.rain * 2);
  air.wet.value += T.MathUtils.clamp(rain - air.wet.value, -dt / 120, dt / 28);
}
// Lay the weather over a mood. `overcast` says how much of the sky has closed.
const pall = new T.Color();
const dimmed = new T.Color();
export function overcast(mood, night) {
  let cover = 0;
  for (const key of kinds) {
    const a = air[key].value;
    if (a < 0.002) continue;
    const s = spell[key];
    // After dark the same cloud is a deep blue grey.
    pall.copy(s.pall).lerp(dimmed.copy(s.pall).multiply(moonGrey), night);
    mood.fog.lerp(pall, 0.62 * a * Math.min(1, s.thick));
    for (const part of ['sun', 'fill']) mood[part].lerp(s.pall, 0.5 * a * s.cover);
    mood.sky.lerp(s.pall, 0.4 * a * s.cover);
    mood.ember.multiplyScalar(1 - a * s.cover);
    mood.sunPower *= mix(1, s.sun, a);
    mood.hemiPower *= mix(1, s.sky, a);
    mood.density *= 1 + s.thick * a;
    for (const part of ['haze', 'stars', 'curtains']) mood[part] *= 1 - a * s.cover;
    mood.pall.lerp(pall, cover ? a / (a + cover) : 1);
    cover = Math.max(cover, a * s.cover);
  }
  mood.cover = cover;
}
const moonGrey = new T.Color(0x3c4c74);
// Split an hour from 0 to 24 into its share of dawn, day, golden light and night. The morning clears quickly
// and the evening is long on purpose: the low sun is when the valley looks its best.
export function phases(hour) {
  const night = 1 - ease(hour, 4.7, 6.3) * (1 - ease(hour, 18.8, 20.3)),
    morning = 1 - ease(hour, 6.4, 9.4),
    evening = ease(hour, 16.4, 18.4);
  return {
    night,
    dawn: morning * (1 - night),
    day: (1 - morning) * (1 - evening) * (1 - night),
    gold: evening * (1 - night),
  };
}

const whiteGold = new T.Color(0xffeab8);
// Add up the moods of neighbouring lands. The result object is reused every frame.
export const emptyMood = () => ({
  ...Object.fromEntries([...colours.map((key) => [key, new T.Color()]), ...numbers.map((key) => [key, 0])]),
  pall: new T.Color(),
  cover: 0,
});
export function blend(out, weights, hour) {
  const share = phases(hour);
  for (const key of colours) out[key].setRGB(0, 0, 0);
  for (const key of numbers) out[key] = 0;
  climates.forEach((land, i) => {
    for (const phase in share) {
      const w = weights[i] * share[phase];
      if (w > 0) add(out, land[phase], w);
    }
  });
  // The first hours after sunrise are white gold.
  const early = ease(hour, 6.8, 8.4) * (1 - ease(hour, 9.4, 11.4));
  out.sun.lerp(whiteGold, 0.7 * early);
  out.sunPower *= 1 + 0.08 * early;
  return share;
}
function add(out, mood, w) {
  for (const key of colours) {
    out[key].r += mood[key].r * w;
    out[key].g += mood[key].g * w;
    out[key].b += mood[key].b * w;
  }
  for (const key of numbers) out[key] += mood[key] * w;
}
