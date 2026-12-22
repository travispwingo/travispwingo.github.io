import * as T from './lib/three.module.min.js';

// Every mood of the sky and its light, as plain numbers. `cool` repaints the blue parts of the
// panorama and `warm` its clouds; `remap` says how far to move from the original brushwork. `zenith`
// deepens the top of the sky and `ember` glows above the horizon.
// The finishing pass reads the rest: `shade` is mixed into the darks, and `dye` is the colour the land is
// steeped in, which `rein` holds back so that stone, cloth and skin keep a colour of their own.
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
];
const numbers = [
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
  day: {
    remap: 0.88,
    gain: 1.12,
    sunPower: 4.1,
    hemiPower: 1.85,
    fillPower: 1.3,
    density: 0.0066,
    haze: 0.2,
    clouds: 0.5,
    stars: 0,
    curtains: 0,
    lamp: 0,
    rein: 0.5,
  },
  gold: {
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
};
function look(phase, options) {
  const mood = { ...defaults[phase], ...blank, ...options };
  for (const key of colours) mood[key] = new T.Color(mood[key]);
  return mood;
}
const climate = (day, gold, night) => ({
  day: look('day', day),
  gold: look('gold', gold),
  night: look('night', night),
});

export const climates = [
  // Hearthvale: the menu painting itself. Royal blue and violet above, apricot low, teal in the valley.
  climate(
    {
      cool: 0x3f86f4,
      warm: 0xffecd2,
      zenith: 0x86a4f0,
      ember: 0x54301c,
      fog: 0x62b0bc,
      sun: 0xffd9a0,
      sky: 0x7ca6f4,
      ground: 0x2f4a58,
      fill: 0xffdcb8,
      shade: 0x1e4a78,
      dye: 0x58b020,
      rein: 0.3,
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
      cool: 0x4f8ce0,
      warm: 0xffe0b4,
      zenith: 0x7f9cec,
      ember: 0x5c3418,
      fog: 0x8c98bc,
      sun: 0xffdcaa,
      sky: 0x8ca8e0,
      ground: 0x4c4858,
      fill: 0xf4e4e0,
      rein: 0.12,
      shade: 0x2c4890,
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
      cool: 0x4aa8c4,
      warm: 0xffe8cc,
      zenith: 0x7cb8d8,
      ember: 0x5c3c24,
      fog: 0x68aeb0,
      sun: 0xffe2b8,
      sky: 0x86b8e0,
      ground: 0x3c4a5c,
      fill: 0xffe0c4,
      sunPower: 3.7,
      density: 0.0096,
      clouds: 0.8,
      shade: 0x145060,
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
      cool: 0x5a6c94,
      warm: 0xffb888,
      remap: 0.88,
      gain: 1,
      zenith: 0x6c7ca8,
      ember: 0x70301a,
      fog: 0x76829c,
      sun: 0xffd4ac,
      sky: 0x94b0dc,
      ground: 0x3c4a68,
      fill: 0xe4e4f0,
      hemiPower: 2.2,
      density: 0.0084,
      clouds: 0.9,
      rein: 0.4,
      shade: 0x224c64,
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
      cool: 0x6a6cec,
      warm: 0xffe0d0,
      remap: 0.8,
      zenith: 0x7c7cec,
      ember: 0x5c3420,
      fog: 0x7ca4c4,
      sun: 0xffe4b4,
      sky: 0x84c0e4,
      ground: 0x2c5460,
      fill: 0xfff0d8,
      curtains: 0.3,
      aurora: 0xff8cf0,
      rein: 0.6,
      shade: 0x105468,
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
  ),
  // Frostcrown: glacier light, with the northern fires over the peaks.
  climate(
    {
      cool: 0x4c9cec,
      warm: 0xfff0e4,
      remap: 0.82,
      gain: 1.1,
      zenith: 0x78a8f4,
      ember: 0x402818,
      fog: 0x90c4dc,
      sun: 0xffecc8,
      sky: 0x84b8ff,
      ground: 0x40608c,
      fill: 0xffeee0,
      sunPower: 3,
      hemiPower: 1.5,
      density: 0.006,
      curtains: 0.2,
      shade: 0x1c4c8c,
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
// Split an hour from 0 to 24 into its share of day, golden light and night. Mornings and evenings are
// long on purpose: the low sun is when the valley looks its best.
export function phases(hour) {
  const night = 1 - ease(hour, 4.7, 6.3) * (1 - ease(hour, 18.8, 20.3));
  const day = ease(hour, 8.2, 12) * (1 - ease(hour, 13, 17));
  return { night, day: day * (1 - night), gold: (1 - day) * (1 - night) };
}

// Add up the moods of neighbouring lands. The result object is reused every frame.
export const emptyMood = () =>
  Object.fromEntries([...colours.map((key) => [key, new T.Color()]), ...numbers.map((key) => [key, 0])]);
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
  // Dawn is the same painting a little rosier and fresher than dusk.
  const dawn = share.gold * (1 - ease(hour, 9, 12));
  out.sun.b = mix(out.sun.b, out.sun.b * 1.35, dawn);
  out.fog.r = mix(out.fog.r, out.fog.r * 1.12, dawn);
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
