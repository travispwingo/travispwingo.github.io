// The palette. shade(kind, family, step, seed) is the only way to a colour in new code: a land is one chord
// of three colours and an accent, and a painter who picks beside it is heard at once. Imports nothing, so
// that the page, the worker, the judge and the map all read the same numbers.
//
// A family is one stroke of paint, from its shade to its light:
//   [lightness in shade, in light, chroma, hue in shade, hue in light]      lightness and chroma of OKLab
// Shade leans to blue and violet, light leans to gold. That one habit is most of what the menu painting is.

const { min, max, round, floor, cos, sin, hypot, cbrt, atan2, PI } = Math;

// What all peoples make things of. A land that has its own says so below.
const made = {
  wood: [0.27, 0.56, 0.072, 40, 66],
  pale: [0.42, 0.72, 0.078, 56, 80],
  weathered: [0.36, 0.68, 0.034, 70, 92],
  bark: [0.24, 0.5, 0.05, 36, 62],
  leaf: [0.3, 0.6, 0.105, 152, 118],
  petal: [0.6, 0.9, 0.05, 60, 92],
  stone: [0.34, 0.7, 0.026, 292, 78],
  rock: [0.32, 0.66, 0.03, 288, 84],
  slate: [0.28, 0.54, 0.05, 268, 244],
  iron: [0.2, 0.44, 0.026, 290, 268],
  brass: [0.4, 0.76, 0.112, 58, 84],
  gold: [0.46, 0.86, 0.138, 62, 90],
  bone: [0.52, 0.9, 0.042, 66, 92],
  leather: [0.27, 0.54, 0.07, 36, 58],
  hide: [0.36, 0.66, 0.058, 48, 74],
  linen: [0.52, 0.9, 0.034, 70, 90],
  cloth: [0.3, 0.6, 0.14, 20, 36],
  plaster: [0.52, 0.88, 0.052, 54, 86],
  thatch: [0.38, 0.74, 0.092, 58, 86],
  roof: [0.28, 0.54, 0.086, 264, 238],
  wall: [0.52, 0.86, 0.05, 54, 86],
  rope: [0.42, 0.72, 0.06, 64, 84],
  rust: [0.32, 0.58, 0.11, 32, 52],
  patina: [0.36, 0.7, 0.072, 196, 168],
  soot: [0.17, 0.36, 0.022, 300, 60],
  dirt: [0.36, 0.62, 0.026, 60, 82],
  moss: [0.32, 0.62, 0.1, 142, 116],
  snow: [0.62, 0.97, 0.03, 262, 230],
  ice: [0.42, 0.93, 0.082, 256, 212],
  water: [0.28, 0.68, 0.075, 246, 200],
  straw: [0.52, 0.84, 0.1, 72, 94],
  fruit: [0.42, 0.66, 0.16, 22, 42],
  gourd: [0.46, 0.76, 0.15, 42, 66],
  bread: [0.5, 0.78, 0.09, 58, 78],
  feather: [0.17, 0.4, 0.03, 284, 262],
  ghost: [0.6, 0.94, 0.07, 212, 190],
  // What carries its own light. Only these, magic, blossoms and banners may be this loud.
  flame: [0.6, 0.92, 0.18, 40, 92],
  lamp: [0.66, 0.92, 0.14, 62, 90],
  magic: [0.6, 0.94, 0.13, 224, 192],
};
const loud = new Set(['flame', 'lamp', 'magic', 'accent', 'petal', 'cloth', 'fruit', 'gourd']);

// Twenty kinds of land and the deep. ground, leaf and rock are the three colours of the chord, `accent` the
// fourth, that stands on a twentieth of the picture. Any other family gives way to the common one above.
const lands = {
  hearthvale: {
    ground: [0.4, 0.76, 0.115, 130, 106], leaf: [0.32, 0.62, 0.11, 148, 120],
    rock: [0.38, 0.72, 0.034, 282, 82], accent: [0.48, 0.68, 0.2, 24, 40], roof: [0.28, 0.54, 0.09, 266, 242],
    wall: [0.58, 0.9, 0.056, 60, 88], petal: [0.68, 0.94, 0.05, 84, 100], water: [0.3, 0.7, 0.08, 244, 200],
  },
  oldwood: {
    ground: [0.32, 0.6, 0.096, 132, 112], leaf: [0.24, 0.5, 0.082, 164, 142],
    rock: [0.3, 0.58, 0.056, 60, 86], accent: [0.7, 0.88, 0.1, 88, 98], bark: [0.22, 0.46, 0.056, 34, 60],
    roof: [0.28, 0.5, 0.08, 140, 118], wall: [0.34, 0.6, 0.06, 48, 72],
  },
  amberwood: {
    ground: [0.36, 0.68, 0.106, 72, 88], leaf: [0.42, 0.72, 0.142, 40, 74], rock: [0.32, 0.6, 0.082, 26, 48],
    accent: [0.5, 0.74, 0.092, 210, 192], water: [0.32, 0.68, 0.09, 222, 190],
    roof: [0.36, 0.6, 0.12, 28, 48], wall: [0.44, 0.7, 0.07, 50, 74], bark: [0.28, 0.52, 0.066, 24, 46],
  },
  blossom: {
    ground: [0.38, 0.72, 0.086, 146, 122], leaf: [0.62, 0.88, 0.096, 352, 14],
    rock: [0.3, 0.6, 0.032, 262, 244], accent: [0.6, 0.78, 0.15, 6, 22], petal: [0.72, 0.94, 0.076, 354, 10],
    roof: [0.26, 0.48, 0.04, 262, 236], wall: [0.64, 0.92, 0.03, 60, 92],
  },
  larkmoor: {
    ground: [0.34, 0.6, 0.09, 326, 314], leaf: [0.34, 0.62, 0.09, 150, 122],
    rock: [0.46, 0.8, 0.018, 262, 110], accent: [0.74, 0.9, 0.13, 92, 102],
    roof: [0.34, 0.56, 0.088, 140, 116], wall: [0.44, 0.74, 0.02, 270, 90],
  },
  mistfen: {
    ground: [0.34, 0.6, 0.086, 134, 110], leaf: [0.26, 0.54, 0.084, 176, 148],
    rock: [0.18, 0.42, 0.03, 246, 178], accent: [0.84, 0.95, 0.032, 130, 104],
    water: [0.2, 0.52, 0.056, 196, 152], roof: [0.34, 0.6, 0.074, 96, 104], wall: [0.36, 0.6, 0.05, 160, 110],
    lamp: [0.68, 0.92, 0.13, 148, 122],
  },
  saltroot: {
    ground: [0.46, 0.76, 0.02, 270, 100], leaf: [0.34, 0.62, 0.084, 126, 110],
    rock: [0.32, 0.6, 0.082, 306, 318], accent: [0.66, 0.82, 0.14, 40, 56],
    water: [0.34, 0.72, 0.062, 296, 214], roof: [0.42, 0.68, 0.07, 72, 92],
  },
  gullmark: {
    ground: [0.42, 0.7, 0.07, 138, 114], leaf: [0.32, 0.58, 0.074, 186, 160],
    rock: [0.3, 0.6, 0.036, 262, 240], accent: [0.86, 0.97, 0.018, 90, 96],
    water: [0.3, 0.72, 0.082, 210, 178], roof: [0.24, 0.46, 0.04, 262, 244],
    wall: [0.26, 0.48, 0.034, 50, 70],
  },
  sunmere: {
    ground: [0.62, 0.92, 0.054, 74, 92], leaf: [0.4, 0.7, 0.108, 142, 116], rock: [0.66, 0.96, 0.02, 262, 92],
    accent: [0.54, 0.74, 0.138, 36, 52], water: [0.46, 0.84, 0.112, 224, 188],
    roof: [0.5, 0.74, 0.12, 36, 54], wall: [0.72, 0.97, 0.016, 268, 92],
  },
  verdant: {
    ground: [0.26, 0.48, 0.07, 88, 112], leaf: [0.32, 0.64, 0.135, 158, 134],
    rock: [0.3, 0.56, 0.05, 250, 190], accent: [0.62, 0.8, 0.17, 44, 62], water: [0.26, 0.6, 0.112, 262, 226],
    roof: [0.38, 0.64, 0.09, 80, 104],
  },
  tawnyreach: {
    ground: [0.48, 0.8, 0.106, 66, 88], leaf: [0.4, 0.66, 0.084, 126, 110],
    rock: [0.44, 0.7, 0.054, 262, 246], accent: [0.5, 0.68, 0.16, 28, 44], wall: [0.48, 0.74, 0.08, 44, 66],
    roof: [0.5, 0.78, 0.084, 66, 86],
  },
  painted: {
    ground: [0.42, 0.7, 0.12, 30, 50], leaf: [0.42, 0.68, 0.06, 130, 108], rock: [0.46, 0.92, 0.062, 312, 76],
    accent: [0.5, 0.7, 0.11, 214, 192], wall: [0.5, 0.82, 0.088, 38, 66],
  },
  sighing: {
    ground: [0.52, 0.86, 0.086, 44, 76], leaf: [0.46, 0.7, 0.07, 128, 108],
    rock: [0.4, 0.66, 0.066, 272, 256], accent: [0.32, 0.5, 0.13, 282, 272], wall: [0.6, 0.86, 0.066, 52, 78],
    roof: [0.42, 0.62, 0.12, 280, 262],
  },
  mirror: {
    ground: [0.72, 0.97, 0.014, 280, 60], leaf: [0.5, 0.74, 0.06, 30, 60], rock: [0.66, 0.88, 0.06, 352, 20],
    accent: [0.5, 0.74, 0.11, 256, 236], water: [0.6, 0.9, 0.062, 262, 236],
    wall: [0.7, 0.95, 0.024, 340, 60],
  },
  ash: {
    ground: [0.22, 0.46, 0.026, 306, 52], leaf: [0.38, 0.64, 0.088, 60, 100],
    rock: [0.17, 0.36, 0.026, 292, 330], accent: [0.56, 0.8, 0.18, 34, 62], petal: [0.7, 0.88, 0.14, 88, 104],
    roof: [0.2, 0.4, 0.036, 296, 20], wall: [0.28, 0.54, 0.03, 290, 50],
  },
  wolfpine: {
    ground: [0.38, 0.68, 0.066, 146, 116], leaf: [0.27, 0.52, 0.068, 204, 174],
    rock: [0.4, 0.72, 0.026, 270, 84], accent: [0.66, 0.84, 0.15, 52, 74], wall: [0.34, 0.6, 0.068, 44, 68],
    roof: [0.3, 0.52, 0.05, 210, 170],
  },
  cloudsteps: {
    ground: [0.46, 0.78, 0.094, 152, 124], leaf: [0.36, 0.64, 0.096, 178, 156],
    rock: [0.52, 0.9, 0.02, 262, 88], accent: [0.36, 0.56, 0.13, 266, 254], roof: [0.36, 0.6, 0.1, 262, 246],
    wall: [0.7, 0.95, 0.02, 268, 86], cloth: [0.42, 0.68, 0.15, 24, 44],
  },
  frost: {
    ground: [0.62, 0.96, 0.034, 262, 232], leaf: [0.32, 0.56, 0.054, 224, 188],
    rock: [0.38, 0.72, 0.046, 262, 240], accent: [0.72, 0.88, 0.082, 8, 34],
    bark: [0.28, 0.5, 0.036, 300, 48], roof: [0.38, 0.64, 0.05, 254, 236], wall: [0.36, 0.62, 0.066, 42, 66],
  },
  violet: {
    ground: [0.32, 0.56, 0.082, 286, 300], leaf: [0.4, 0.72, 0.118, 304, 326],
    rock: [0.42, 0.78, 0.034, 288, 268], accent: [0.72, 0.92, 0.11, 168, 142],
    petal: [0.7, 0.92, 0.092, 322, 340], roof: [0.3, 0.52, 0.074, 292, 278], wall: [0.5, 0.82, 0.04, 292, 70],
    lamp: [0.68, 0.92, 0.12, 322, 344],
  },
  titan: {
    ground: [0.42, 0.7, 0.062, 92, 102], leaf: [0.36, 0.6, 0.05, 236, 200], rock: [0.54, 0.92, 0.044, 58, 90],
    accent: [0.42, 0.7, 0.084, 192, 168], water: [0.32, 0.6, 0.034, 256, 232],
    wall: [0.54, 0.86, 0.042, 60, 88],
  },
  glowdeep: {
    ground: [0.24, 0.46, 0.046, 276, 250], leaf: [0.5, 0.82, 0.12, 200, 172],
    rock: [0.26, 0.52, 0.056, 292, 262], accent: [0.68, 0.9, 0.15, 332, 346],
    petal: [0.6, 0.86, 0.13, 326, 340], water: [0.26, 0.66, 0.1, 258, 204],
  },
};
export const kinds = Object.keys(lands);
export const families = [...new Set([...Object.keys(made), ...Object.values(lands).flatMap(Object.keys)])];

// OKLab and back. Distances in it are the distances an eye sees.
const curve = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const uncurve = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const light = Array.from({ length: 256 }, (_, i) => curve(i / 255));
export function oklab(color, out = []) {
  const [r, g, b] = [light[(color >> 16) & 255], light[(color >> 8) & 255], light[color & 255]],
    l = cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  out[0] = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  out[1] = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  out[2] = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return out;
}
function screen(L, C, hue) {
  // A colour that no screen can show gives up chroma, never its lightness or its hue.
  const [x, y] = [cos((hue * PI) / 180), sin((hue * PI) / 180)];
  for (let c = C; ; c -= 0.004) {
    const [a, b] = [max(0, c) * x, max(0, c) * y],
      l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
      m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
      s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3,
      rgb = [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
      ];
    if (c > 0 && rgb.some((v) => v < -0.0005 || v > 1.0005)) continue;
    return rgb.reduce((n, v) => n * 256 + round(255 * uncurve(min(1, max(0, v)))), 0);
  }
}
export const apart = (a, b) => {
  const [p, q] = [oklab(a), oklab(b)];
  return hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};

// Three dice from one seed, each from -1 to 1. No seed, no change.
const dice = (seed, n) => {
  if (!seed) return 0;
  let k = Math.imul(floor(seed * 8191) ^ (n * 0x9e3779b1), 0x85ebca6b);
  k = Math.imul(k ^ (k >>> 13), 0xc2b2ae35);
  return ((k ^ (k >>> 16)) >>> 0) / 2147483648 - 1;
};
// kind: a name of `kinds` or its number, or 'made'. step: 0 deep shade, 1 shade, 2 light, 3 the lit edge, and
// anything between. seed: neighbours of one family differ a little, never by more than 4 degrees of hue and
// 0.03 of lightness.
export function shade(kind, family, step = 1.5, seed = 0) {
  const land = kind === 'made' ? made : lands[typeof kind === 'number' ? kinds[kind] : kind],
    stroke = land?.[family] ?? made[family];
  if (!land || !stroke) throw new Error(`No colour is called ${kind} ${family}`);
  const [l0, l1, chroma, h0, h1] = stroke,
    t = min(1, max(0, step / 3)),
    // Straight across the wheel, as pigments mix: stone passes through grey on its way from blue to gold.
    [p, q] = [(h0 * PI) / 180, (h1 * PI) / 180],
    x = cos(p) + (cos(q) - cos(p)) * t,
    y = sin(p) + (sin(q) - sin(p)) * t;
  return screen(
    l0 + (l1 - l0) * t + 0.03 * dice(seed, 1),
    // The middle of a stroke is its fullest part. Light bleaches it, shade greys it.
    hypot(x, y) * chroma * (0.84 + 0.64 * t * (1 - t)) * (1 + 0.08 * dice(seed, 2)),
    (atan2(y, x) * 180) / PI + 4 * dice(seed, 3),
  );
}
// Several of one family at once, for leaves, boards and shingles that must not all look alike.
export const shades = (kind, family, seed = 1, steps = [0.6, 1.2, 1.8, 2.4]) =>
  steps.map((step, i) => shade(kind, family, step, seed + i));
// The three colours of a land and its accent.
export const chord = (kind) => ['ground', 'leaf', 'rock', 'accent'].map((family) => shade(kind, family, 1.8));
export const quiet = (family) => !loud.has(family);
