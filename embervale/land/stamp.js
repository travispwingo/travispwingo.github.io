// The heart in the middle. The six hand-made regions stay as they are; made land is told here to leave them
// room, to keep the sea to their south and to meet their edge without a step.
import { SALT } from './salts.js';
import { floor, sqrt, abs, min, max, clamp, mix, smooth, chance, cosTurn, layers, noise } from './numbers.js';

export const HEART = { left: -90, top: -270, right: 450, bottom: 90 };
export const SEA = -1.2;
// The corner of a continent, chosen so that its 60 m squares and those of the heart are the same squares.
export const ORIGIN = [-5970, -6210];
// Where a road leaves the heart by land: the way outward, the first land behind it and the level that begins
// there.
export const GATES = [
  { id: 'west', x: -90, z: -0.9, way: [-1, 0], land: 0, low: 3, main: true },
  { id: 'north', x: -0.1, z: -270, way: [0, -1], land: 1, low: 20, main: true },
  { id: 'runes', x: 179.9, z: -270, way: [0, -1], land: 2, low: 15, main: true },
  { id: 'tree', x: 450, z: 1.9, way: [1, 0], land: 3, low: 9, main: true },
  { id: 'west slide', x: -90, z: -180.9, way: [-1, 0], land: 1, low: 20 },
  { id: 'chasm', x: 359.9, z: -270, way: [0, -1], land: 2, low: 15 },
  { id: 'east slide', x: 450, z: -178.1, way: [1, 0], land: 3, low: 9 },
];
export const FIRST = 4;

// Metres outside the heart, 0 within it.
export function outside(x, z) {
  const a = x < HEART.left ? HEART.left - x : x > HEART.right ? x - HEART.right : 0,
    b = z < HEART.top ? HEART.top - z : z > HEART.bottom ? z - HEART.bottom : 0;
  return a && b ? sqrt(a * a + b * b) : a + b;
}
// On which side of the line from a to b a place lies.
const side = (x, z, ax, az, bx, bz) => (bx - ax) * (z - az) - (bz - az) * (x - ax);

// How much of `land` is there: above 0 is dry. The middle is always land, and south of the heart lies Hearth
// Sound.
export function stampLand(x, z, land, salt) {
  const dx = x - 180,
    dz = z + 90,
    far = outside(x, z);
  land += 0.55 * (1 - smooth(1500, 3600, sqrt(dx * dx + dz * dz)));
  if (far < 200 && z < 90 && land < 0.12) land = 0.12;
  if (z <= 90) return land;
  const a = dx / 1250,
    b = (z - 1010) / 900,
    bent = 0.28 * layers(x / 700 + 3, z / 700, salt, 3) * smooth(250, 900, far),
    shore = (sqrt(a * a + b * b) + bent - 1) * 1.2 - (far < 330 && abs(dx) < 420 ? 0.3 : 0);
  return min(shore, narrows(x, z, salt), land);
}
// The Narrows: the Sound opens to the ocean through one long bent arm of water, to the south-east, south or
// south-west.
function narrows(x, z, salt) {
  if (z < 700) return 9;
  const turn = 0.36 + 0.28 * chance(0, 1, salt),
    ex = cosTurn(turn - 0.25),
    ez = cosTurn(turn - 0.5),
    t = (x - 180) * ex + (z - 1010) * ez;
  if (t < 0) return 9;
  const off = (x - 180) * ez - (z - 1010) * ex + 520 * noise(t / 1300, 4.5, salt + 5) * smooth(300, 1500, t),
    wide = 150 + 130 * noise(t / 600, 8.5, salt + 6) + t * 0.05;
  return (abs(off) - wide) / 700;
}
// Mountains keep their distance from the heart.
export const calm = (x, z) => 0.05 + 0.95 * smooth(120, 900, outside(x, z));
// The Long Shoulder: a ridge that parts the land of the west gate from that of the north gate.
export function shoulder(x, z) {
  const ax = -190,
    az = -110,
    ex = -1710,
    ez = -1190,
    t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez), 0, 1),
    px = x - ax - ex * t,
    pz = z - az - ez * t;
  return 0.16 * (1 - smooth(20, 140, sqrt(px * px + pz * pz))) * smooth(0, 0.12, t);
}
// Which of the four first lands a place belongs to, or -1.
export function firstLand(x, z, salt) {
  if (outside(x, z) > 1050 + 700 * layers(x / 1100, z / 1100, salt, 2)) return -1;
  const north = side(x, z, 90, -270, 200, -2200) < 0 ? 1 : 2;
  if (x < 180) return side(x, z, -190, -110, -1900, -1300) < 0 ? 0 : north;
  return side(x, z, 450, -230, 1800, -1300) > 0 ? 3 : north;
}

/* The rim: 1,200 heights along the edge of the heart, one every metre and a half,
clockwise from the north-west
   corner. They are read on the page from the landscape of today and sent to the worker. */

export const RIM = 1200;
const STEP = 1.5;
export function rimPoint(i) {
  if (i < 360) return [HEART.left + i * STEP, HEART.top];
  if (i < 600) return [HEART.right, HEART.top + (i - 360) * STEP];
  if (i < 960) return [HEART.right - (i - 600) * STEP, HEART.bottom];
  return [HEART.left, HEART.bottom - (i - 960) * STEP];
}
// The 1,200 heights, and after them how steeply the heart rises towards its edge at each, so that no crease
// is seen.
export function rimOf(land) {
  const out = new Float32Array(RIM * 2);
  for (let i = 0; i < RIM; i++) {
    const [x, z] = rimPoint(i),
      ix = clamp(x, HEART.left + 3, HEART.right - 3),
      iz = clamp(z, HEART.top + 3, HEART.bottom - 3),
      h = land(x, z);
    out[i] = h;
    out[RIM + i] = clamp((h - land(ix, iz)) / 3, -0.6, 0.6);
  }
  return out;
}
// The farther away, the less of the small shape of the rim is left. These are the rim and seven softer
// copies.
export function softened(rim) {
  const out = [rim.length >= RIM ? Float64Array.from(rim.subarray(0, RIM)) : new Float64Array(RIM).fill(3)];
  for (let k = 0, w = 1; k < 7; k++, w *= 2) {
    const a = out[k],
      b = new Float64Array(RIM);
    for (let i = 0; i < RIM; i++) b[i] = (a[(i + w) % RIM] + a[(i + RIM - w) % RIM]) / 4 + a[i] / 2;
    out.push(b);
  }
  const lean = new Float64Array(RIM);
  if (rim.length >= RIM * 2) lean.set(rim.subarray(RIM, RIM * 2));
  for (let k = 0; k < 2; k++) {
    const old = lean.slice();
    for (let i = 0; i < RIM; i++) lean[i] = (old[(i + 1) % RIM] + old[(i + RIM - 1) % RIM]) / 4 + old[i] / 2;
  }
  return { heights: out, lean };
}
// Where on the rim a place outside looks: a number from 0 to 1,200.
function along(x, z) {
  const a = clamp(x, HEART.left, HEART.right),
    b = clamp(z, HEART.top, HEART.bottom);
  if (z <= HEART.top) return (a - HEART.left) / STEP;
  if (x >= HEART.right) return 360 + (b - HEART.top) / STEP;
  if (z >= HEART.bottom) return 600 + (HEART.right - a) / STEP;
  return 960 + (HEART.bottom - b) / STEP;
}
const read = (list, s) => {
  const i = floor(s),
    t = s - i;
  return t ? list[i % RIM] * (1 - t) + list[(i + 1) % RIM] * t : list[i % RIM];
};
export const REACH = 180;
// The height of made land `h` at a place `d` metres outside the heart, led over into the rim.
export function meet(soft, x, z, d, h) {
  if (d >= REACH) return h;
  const s = along(x, z),
    { heights, lean } = soft;
  if (d <= 0) return read(heights[0], s);
  let k = 0,
    w = 3;
  while (k < 6 && d > w) {
    w *= 2;
    k++;
  }
  const t = k ? clamp((d - w / 2) / (w / 2), 0, 1) : d / w;
  let y = mix(read(heights[k], s), read(heights[k + 1], s), t) + read(lean, s) * d * (1 - smooth(0, 16, d));
  if (z > HEART.bottom) {
    // South of the heart a broken shore falls into the Sound within a few steps, where it always did.
    const b = z - HEART.bottom,
      a = max(0, HEART.left - x, x - HEART.right),
      out = b - a + 4.5 * noise(x / 22, 9.5, SALT.rim) + 2.5 * noise(x / 7, 2.5, SALT.rim);
    y = mix(y, SEA - 5, smooth(1, 13, out) * smooth(0, 1, (b - a) / 4));
  // a hollow at the edge does not become a pool
  } else if (y < SEA + 0.5) y = mix(y, SEA + 0.5, smooth(0, 12, d));
  return mix(y, h, smooth(0, REACH, d));
}

// Whether ground as low as this lies under the sea. The hand-made land has dry hollows that go deeper, some
// of them right at its gates; there, and as far as they reach out, the sea does not come in.
export const drowned = (x, z, ground) => ground < SEA && (z > HEART.bottom || outside(x, z) > 14);
