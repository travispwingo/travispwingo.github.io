// More houses of the made lands, those of the steppe, the canyons, the wild pines, the high steps and the old
// wood. The same rules as in abodes.js: the front looks along +z, the doorstep lies at 4.7.
import { gable, pediment, chimney, logwall, footings, spire } from '../joinery.js';
import { casement, door } from '../fittings.js';
import { arch, bar, knob, lump, mix, pane, plain, glow, sin, cos, abs, PI, surface, tau } from './kit.js';
import { cask, dye, jug, ladder, pole } from './things.js';
import { garland, hipped, hung, lit, steps } from './abodes.js';
import { hollowTree } from './dwellings.js';
import { thatching } from './straw.js';

const wood = { tile: surface.wood };
// An awning of striped cloth from a wall out to two poles.
function awning(b, x, y, z, w, reach, drop, dyes) {
  const n = 5;
  for (let k = 0; k < n; k++) {
    const at = (u, v) => [x + (mix(k, k + 1, u) / n - 0.5) * w, y - drop * v - 0.16 * sin(PI * v), z
      + reach * v];
    b.sheet((u, v) => at(1 - u, v), dyes[k % 2], surface.fabric, { sub: [1, 4], both: true,
      tone: (u, v) => 1.05 - 0.14 * v });
    b.sheet((u, v) => {
      const p = at(u, 1);
      return [p[0], p[1] - 0.3 * v * (0.35 + 0.65 * sin(PI * u)), p[2] + 0.02];
    }, dyes[k % 2], surface.fabric, { sub: [4, 1], both: true });
  }
}

// ——— Tawny reach: round walls painted for the feast, under a great hat of grass ———
export const rondel = (b, n) => b.sheltered(() => rondelOf(b, n));
function rondelOf(b, n) {
  const c = b.look,
    [r, h] = [2.55, 2.25],
    dark = dye(b, 'wood', 1),
    round = (r0, y0, r1, y1, color, tile, o) => b.drum(color, 0, 0, [[y0, r0], [y1, r1]],
      { sides: 18, across: 9, tile, ...o });
  round(r + 0.62, -0.5, r + 0.5, 0.2, dye(b, 'rock', 2), surface.wall);
  round(r + 0.5, 0.2, 0, 0.21, dye(b, 'dirt', 2.4), surface.dirt);
  b.drum(c.plaster, 0, 0, [[0.1, r + 0.06], [h * 0.5, r + 0.1], [h + 0.25, r - 0.04]],
    { sides: 18, across: 9, tile: surface.plaster });
  // A painted belt: teeth of colour between two lines, as every house here has its own.
  const belt = [dye(b, 'accent', 1.6), dye(b, 'linen', 2.5), c.cloth, dye(b, 'linen', 2.5)];
  for (const y of [0.42, 1.0]) b.drum(dye(b, 'soot', 1.4), 0, 0, [[y, r + 0.12], [y + 0.07, r + 0.12]],
    { sides: 18, across: 6, tile: plain });
  for (let k = 0; k < 26; k++) {
    const a = ((k + 0.5) * tau) / 26,
      up = k % 2;
    if (abs(a) < 0.3 || abs(a - tau) < 0.3) continue;
    b.at(0, 0, 0, a, () => b.sheet((u, v) => [(u - 0.5) * 0.62 * (up ? 1 - v : v), 0.5 + 0.49 * v, r + 0.13],
      belt[(k + n) % 4], plain, { tone: () => 0.9 }));
  }
  // Forked poles carry the eaves.
  for (let k = 0; k < 9; k++) {
    const a = ((k + 0.5) * tau) / 9,
      [s, q] = [sin(a), cos(a)];
    pole(b, [[(r + 0.95) * s, -0.3, (r + 0.95) * q, 0.12], [(r + 0.88) * s, 1.1, (r + 0.88) * q, 0.09],
      [(r + 0.9) * s, 2.1, (r + 0.9) * q, 0.11]], dye(b, 'bark', 2, k + 1), { tile: surface.bark, sides: 7 });
  }
  const wide = r + 1.45,
    fn = (u, v) => {
      const q = wide * (0.72 * Math.max(0, 1 - v) ** 1.12 + 0.28 * (1 - v)) + 0.03;
      return [q * sin(u * tau), 1.85 + 4.05 * v, q * cos(u * tau)];
    };
  thatching(b, fn, dye(b, 'roof', 2, n + 1), { cols: 28, rows: 4, thick: 0.25, ragged: 0.8, wrap: true });
  b.drum(dye(b, 'wood', 1), 0, 0, [[1.73, wide * 0.6], [1.79, wide * 0.99]], { sides: 24, ...wood, tone: () => 0.6 });
  for (const v of [0.3, 0.6]) b.sweep(Array.from({ length: 17 }, (_, k) => {
    const p = fn(k / 16, v);
    return [p[0] * 1.08, p[1] + 0.14, p[2] * 1.08, 0.07];
  }), dye(b, 'rope', 1.4), { tile: surface.hair, hint: [0, 1, 0], sides: 5 });
  // Horns and a disc of brass over the smoke hole.
  for (const s of [-1, 1]) pole(b, [[0, 5.8, 0, 0.11], [s * 0.5, 6.15, 0, 0.09], [s * 0.72, 6.75, 0, 0.05],
    [s * 0.6, 7.15, 0, 0.012]], dye(b, 'bone', 2.2), { tile: plain, sides: 6 });
  b.at(0, 6.25, 0.04, 0, () => b.sheet((u, v) => [0.3 * v * sin(-u * tau), 0.3 * v * cos(u * tau),
    0.06 * (1 - v)],
    dye(b, 'gold', 2.2), surface.gold, { sub: [10, 1], both: true }));
  b.at(0, 0, r + 0.02, 0, () => {
    arch(b, dye(b, 'linen', 2.2), 0.62, 1.3, { thick: 0.22, deep: 0.36, count: 7, tile: surface.plaster });
    b.sheet((u, v) => [(u - 0.5) * 1.24, v * (1.3 + 0.6 * sin(PI * u) ** 0.6), 0.02], lit(b, 0.8), glow,
      { sub: [6, 1], tone: () => 0.35 });
    // A curtain for a door, drawn half aside.
    for (let k = 0; k < 4; k++) b.sheet((u, v) => [0.6 - (k + u) * 0.2, 1.62 - 1.5 * v, 0.1 + 0.04 * sin((k
      + u) * 5)],
      k % 2 ? c.cloth : dye(b, 'gold', 1.8), surface.fabric, { sub: [2, 2], both: true });
  });
  for (const a of [-0.95, 0.95, PI]) b.at(0, 0, 0, a, () => b.at(0, 1.25, r + 0.03, 0,
    () => pane(b, 0.5, 0.62, { light: lit(b, 1.9), frame: dye(b, 'linen', 2.2), thick: 0.14,
      tile: surface.plaster })));
  awning(b, 0, 2.3, r + 0.5, 2.5, 1.4, 0.25, [c.cloth, dye(b, 'linen', 2.4)]);
  for (const s of [-1, 1]) pole(b, [[s * 1.2, -0.1, r + 1.8, 0.07], [s * 1.2, 2.1, r + 1.8, 0.05]], dark);
  // The larder of the house stands on legs, out of reach of mice.
  const s = n % 2 ? 1 : -1;
  b.at(s * 2.75, 0, 2.1, 0, () => {
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
      pole(b, [[x * 0.42, -0.2, z * 0.42, 0.07], [x * 0.34, 0.8, z * 0.34, 0.06]], dark);
    b.drum(c.plaster, 0, 0, [[0.72, 0.42], [1.15, 0.62], [1.75, 0.5]], { sides: 10, across: 5,
      tile: surface.plaster });
    b.drum(dye(b, 'roof', 1.7), 0, 0, [[1.55, 0.92], [1.68, 0.84], [2.45, 0.12], [2.62, 0.02]],
      { sides: 12, across: 6, tile: surface.thatch });
  });
  for (const [x, z, size, family] of [[-s * 1.75, 2.75, 1.5, 'roof'], [-s * 2.25, 2.35, 1.1, 'accent']])
    b.at(x, 0, z, x, () => jug(b, { size, family }));
  hung(b, -s * 0.98, 2.0, r + 0.5, 0.56);
}

// ——— Painted canyons: rooms of clay stacked like loaves ———
export const clayhouse = (b, n) => b.sheltered(() => clayhouseOf(b, n));
function clayhouseOf(b, n) {
  const c = b.look,
    s = n % 2 ? 1 : -1,
    trim = dye(b, 'linen', 2.5),
    blue = dye(b, 'accent', 1.7),
    beam = dye(b, 'wood', 1.6),
    walls = (step) => dye(b, 'wall', step, n + 3);
  // A room of clay with soft corners, and the band that is whitewashed afresh every spring.
  const room = (x, y, z, w, h, d, step, belt = true) => b.at(x, y, z, 0, () => {
    b.box(walls(step), 0, 0, 0, w, h, d, { tile: surface.plaster, cell: 1.9, bulge: 0.06, top: [w - 0.35, d
      - 0.35] });
    for (let k = 0; k < 4; k++) {
      const [a, q] = [k < 2 ? -1 : 1, k % 2 ? -1 : 1];
      lump(b, walls(step + 0.3), a * (w / 2 - 0.32), h + 0.02, q * (d / 2 - 0.32), 0.62, 0.62, 0.62,
        { tile: surface.plaster, sides: 7, rows: 3 });
    }
    for (const [yaw, long, far] of [[0, w, d], [PI / 2, d, w], [PI, w, d], [-PI / 2, d, w]]) b.at(0, 0, 0,
      yaw, () => {
      b.sweep([[-long / 2 + 0.3, h, far / 2 - 0.22, 0.17], [0, h - 0.07, far / 2 - 0.2, 0.15],
        [long / 2 - 0.3, h, far / 2 - 0.22, 0.17]], walls(step + 0.4), { tile: surface.plaster, sides: 6,
        hint: [0, 1, 0] });
      if (belt) for (let k = 0; k * 0.5 < long - 0.9; k++) b.sheet((u, v) => {
        const t = -long / 2 + 0.5 + (k + u) * 0.5;
        return [t, h - 0.62 + 0.24 * v * (k % 2 ? 1 : 0.55), far / 2 - 0.11 - 0.04 * v];
      }, k % 2 ? trim : blue, plain, { tone: () => 0.86 });
    });
  });
  // Ends of the beams that carry the roofs.
  const ends = (x, y, z, w, count) => {
    for (let k = 0; k < count; k++) {
      const q = x + ((k + 0.5) / count - 0.5) * w;
      pole(b, [[q, y, z - 0.2, 0.09], [q, y - 0.02, z + 0.42, 0.085]], beam, { hint: [0, 1, 0] });
    }
  };
  b.box(dye(b, 'rock', 1.8), 0, -0.5, 0, 6.3, 0.8, 5, { tile: surface.wall, top: [6, 4.7], cell: 1.3 });
  room(0, 0.1, 0, 5.8, 2.55, 4.5, 2);
  room(s * 1.05, 2.6, -0.45, 3.3, 2.1, 3.2, 2.35);
  room(-s * 1.7, 2.6, -1.1, 1.8, 0.95, 1.9, 1.8, false);
  room(s * 1.5, 4.65, -0.75, 1.6, 0.9, 1.7, 2.6, false);
  ends(0, 2.02, 2.15, 5, 6);
  ends(s * 1.05, 4.2, 1.05, 2.7, 4);
  door(b, 0, 0.16, 2.22, 1.15, 1.62, { color: blue, frame: trim, frameTile: surface.plaster });
  for (const [x, y, z, w] of [[-1.9, 1.1, 2.24, 0.62], [1.9, 1.1, 2.24, 0.62], [s * 1.5, 3.3, 1.1, 0.7]])
    b.at(x, y, z, 0, () => pane(b, w, 0.86, { light: lit(b, 1.9), frame: trim, thick: 0.17,
      tile: surface.plaster }));
  door(b, s * 0.35, 2.62, 1.16, 0.85, 1.25, { color: blue, frame: trim, frameTile: surface.plaster });
  for (const k of [-1, 1]) b.at(0, 0, 0, (k * PI) / 2, () => b.at(0.3, 1.15, 2.84, 0,
    () => pane(b, 0.6, 0.8, { light: lit(b, 1.8), frame: trim, thick: 0.16, tile: surface.plaster })));
  // Up the ladder one sits in the shade.
  b.at(-s * 2.2, 0, 2.95, 0, () => ladder(b, { long: 3.4, rungs: 9 }), 1, -0.28);
  b.at(s * 2.3, 2.6, 1.55, s * 0.2, () => ladder(b, { long: 2.7, rungs: 7 }), 1, -0.3);
  awning(b, -s * 1.35, 4.1, -0.3, 2.3, 2.1, 0.5, [c.cloth, dye(b, 'linen', 2.4)]);
  for (const x of [-1, 1]) pole(b, [[-s * 1.35 + x * 1.1, 2.6, 1.75, 0.05], [-s * 1.35 + x * 1.1, 3.55,
    1.75, 0.04]], beam);
  // Peppers dry in strings, and water keeps cool in jars.
  for (const [x, y, z] of [[-0.95, 2.05, 2.62], [0.95, 2.05, 2.62], [s * 2.3, 2.05,
    2.62]]) for (let k = 0; k < 7; k++)
    lump(b, dye(b, 'fruit', 1.7, k + 1), x + 0.05 * sin(k * 2.4), y - 0.13 - 0.13 * k, z, 0.17, 0.2, 0.15,
      { sides: 5, rows: 2 });
  for (const [x, y, z, size] of [[-s * 1.4, 0, 2.85, 1.5], [-s * 0.95, 0, 3.2, 1.05], [s * 2.2, 2.62, 1.6,
    1]])
    b.at(x, y, z, x, () => jug(b, { size, family: 'roof' }));
  steps(b, 2.6, 0.2, 1.7, 'rock');
  hung(b, 0.98, 2.5, 2.7, 0.6);
  b.smoke(s * 1.5, 5.9, -0.75);
}

// ——— Wild pines: a roof that throws off the snow, down to the ground ———
export function sharplodge(b, n) {
  const c = b.look,
    [w, d] = [4.2, 4.8],
    dark = dye(b, 'bark', 1.6),
    bone = dye(b, 'bone', 2.3);
  b.box(c.stone, 0, -0.5, 0, 6.2, 0.95, d + 0.6, { tile: surface.wall, top: [5.7, d + 0.2], cell: 1.2 });
  footings(b, 6.5, d + 0.9, 14);
  for (const s of [-1, 1]) logwall(b, w, 2.5, 0.42, d / 2 - 0.1, s > 0 ? 0 : PI, dark);
  const top = 7.7,
    roof = gable(b, { half: 3.25, len: d + 1.7, eave: 0.72, ridge: top, color: c.roof, trim: dye(b, 'wood',
      1.3),
      cols: 13, rows: 12, sway: 0.3, kick: 0.5, prow: 0.1, bare: true, moss: dye(b, 'moss', 1.6),
        mossy: 0.2 }),
    face = d / 2 + 0.02;
  for (const s of [-1, 1]) pediment(b, roof, s * face, s, 0.6, dye(b, 'wood', 1.9), surface.wood, 0.42);
  // Two wolves look out from the ridge, one to each side of the village.
  for (const e of [-1, 1]) for (const s of [-1, 1]) {
    const z = e * (d / 2 + 1.05);
    b.sweep([[-s * 1.2, top - 2.3, z, 0.15], [0, top - 0.05, z + e * 0.1, 0.15], [s * 0.55, top + 0.75, z
      + e * 0.16, 0.16],
      [s * 0.95, top + 1.12, z + e * 0.2, 0.14], [s * 1.4, top + 1.02, z + e * 0.24, 0.1],
      [s * 1.66, top + 0.92, z + e * 0.26, 0.045]], dye(b, 'wood', 1.8), { tile: surface.wood, sides: 6 });
    b.sweep([[s * 0.86, top + 1.2, z + e * 0.2, 0.09], [s * 0.7, top + 1.62, z + e * 0.2, 0.012]],
      dye(b, 'wood', 1.5), { tile: surface.wood, sides: 5 });
    knob(b, dye(b, 'gold', 2.4), s * 1.12, top + 1.12, z + e * 0.34, 0.1);
  }
  // The front: door, a carved beam, a window up under the roof, shields.
  door(b, 0, 0.42, face + 0.12, 1.25, 1.62, { color: dye(b, 'wood', 1.7), frame: dye(b, 'wood', 0.9) });
  b.box(dye(b, 'wood', 1.6), 0, 2.72, face + 0.1, 3.3, 0.4, 0.34, { tile: surface.wood, cell: 1.6 });
  for (let k = 0; k < 7; k++) b.sweep([[-1.35 + k * 0.45 - 0.14, 2.8, face + 0.29, 0.03],
    [-1.35 + k * 0.45, 3.02, face + 0.3, 0.035], [-1.35 + k * 0.45 + 0.14, 2.8, face + 0.29, 0.03]],
    k % 2 ? dye(b, 'accent', 1.9) : c.cloth, { tile: plain });
  b.at(0, 3.5, face + 0.06, 0, () => pane(b, 0.95, 1.25, { light: lit(b, 1.9), frame: dye(b, 'wood', 1),
    thick: 0.2,
    bars: 3 }));
  for (const s of [-1, 1]) {
    b.at(s * 1.35, 3.6, face + 0.12, 0, () => {
      b.sheet((u, v) => [0.42 * v * sin(-u * tau), 0.42 * v * cos(u * tau), 0.12 * (1 - v * v)],
        s > 0 ? c.cloth : dye(b, 'accent', 1.5), surface.wood, { sub: [10, 2] });
      b.sweep(Array.from({ length: 11 }, (_, k) => [0.42 * sin((k * tau) / 10), 0.42 * cos((k * tau) / 10),
        0.03, 0.05]),
        dye(b, 'iron', 2.4), { tile: surface.armor });
      knob(b, dye(b, 'gold', 2), 0, 0, 0.13, 0.16);
    });
    casement(b, s * 1.42, 1.15, face + 0.1, 0.62, 0.72, { frame: dye(b, 'wood', 1) });
    // Porch posts, each carved as a beast that stands upright.
    pole(b, [[s * 1.05, 0, face + 1.15, 0.2], [s * 1.05, 0.9, face + 1.15, 0.17], [s * 1.05, 1.35, face
      + 1.2, 0.23],
      [s * 1.05, 1.75, face + 1.15, 0.16], [s * 1.05, 2.5, face + 1.1, 0.15]], dye(b, 'bark', 2.1),
      { tile: surface.bark, sides: 7 });
    b.sweep([[s * 1.05, 1.42, face + 1.35, 0.12], [s * 1.05, 1.33, face + 1.58, 0.06]], dye(b, 'bark', 1.6),
      { tile: surface.wood, sides: 5 });
    for (const q of [-1, 1]) knob(b, dye(b, 'gold', 2.4), s * 1.05 + q * 0.1, 1.5, face + 1.4, 0.08);
    const flap = (u, v) => [s * 1.55 * (1 - v), 2.5 + 0.95 * v, face - 0.15 + 1.6 * u];
    b.shingles(flap, c.roof, { cols: 4, rows: 3, thick: 0.1, flip: s > 0 });
    b.sheet((u, v) => { const p = flap(u, v); return [p[0], p[1] - 0.08, p[2]]; }, dark, surface.wood,
      { flip: s < 0, tone: () => 0.6 });
  }
  // Antlers over the door: whoever has eaten here has seen them.
  b.at(0, 3.45, face + 1.5, 0, () => {
    lump(b, bone, 0, -0.1, 0, 0.24, 0.4, 0.2, { sides: 7, rows: 3 });
    for (const s of [-1, 1]) {
      b.sweep([[s * 0.06, 0.05, 0, 0.05], [s * 0.4, 0.26, 0, 0.045], [s * 0.66, 0.66, 0.04, 0.03],
        [s * 0.62, 0.95, 0.06,
        0.01]], bone, { tile: plain, sides: 5 });
      for (const [x, y, u, v] of [[0.4, 0.26, 0.3, 0.6], [0.58, 0.5, 0.86, 0.66]])
        b.sweep([[s * x, y, 0, 0.035], [s * u, v, 0.1, 0.008]], bone, { tile: plain, sides: 4 });
    }
  });
  steps(b, face + 1.3, 0.42, 1.9);
  chimney(b, (n % 2 ? -1 : 1) * 1.15, -0.9, 3.6, top + 0.6, c.stone, n % 2 ? 0.04 : -0.04);
  hung(b, 0, 2.62, face + 1.35, 0.66);
  b.at((n % 2 ? 1 : -1) * 2.45, 0, face + 0.55, 0.3, () => cask(b, { size: 1 }));
}

// ——— Cloud steps: white towers with blue brims, and wishes on every line ———
export function stairhouse(b, n) {
  const c = b.look,
    gold = dye(b, 'gold', 2.2),
    white = c.plaster,
    blue = dye(b, 'accent', 1.7),
    red = c.cloth;
  b.box(c.stone, 0, -0.6, 0, 6, 1.5, 5.4, { tile: surface.wall, top: [5.5, 4.9], cell: 1.25 });
  b.box(white, 0, 0.85, 0, 4.7, 3.7, 4.1, { tile: surface.plaster, cell: 1.9, top: [4.1, 3.5], lid: false });
  // A dark red frieze with suns of gold runs under the roof, as on all houses that are lived in with care.
  b.box(red, 0, 4.1, 0, 4.36, 0.62, 3.76, { tile: surface.plaster, cell: 2, top: [4.4, 3.8] });
  for (let k = 0; k < 4; k++) {
    const [run, out] = k % 2 ? [3.7, 2.2] : [4.3, 1.9];
    b.at(0, 0, 0, (k * PI) / 2, () => {
      bar(b, [-run / 2, 4.1, out + 0.02], [run / 2, 4.1, out + 0.02], 0.12, dye(b, 'linen', 2.5));
      for (let j = 0; j < 5; j++) b.at((j / 4 - 0.5) * run * 0.8, 4.42, out + 0.03, 0, () =>
        b.sheet((u, v) => [0.17 * v * sin(-u * tau), 0.17 * v * cos(u * tau), 0.05 * (1 - v)], gold,
          surface.gold,
          { sub: [8, 1] }));
    });
  }
  // Tall windows that widen downwards, black and blue in the white wall.
  const tallWindow = (x, y, z, w, h) => b.at(x, y, z, 0, () => {
    b.sheet((u, v) => [(2 * u - 1) * mix(w * 0.72, w * 0.56, v), -0.12 + (h + 0.24) * v, 0.02], dye(b,
      'soot', 1.4),
      plain);
    pane(b, w * 0.86, h, { light: lit(b, 2), frame: blue, thick: 0.13, round: false });
    b.box(blue, 0, h + 0.06, 0.14, w * 1.4, 0.13, 0.34, { tile: surface.wood, cell: 2 });
    for (let k = 0; k < 4; k++) b.sheet((u, v) => [(k + u - 2) * w * 0.33, h + 0.08 - 0.2 * v, 0.3], [red,
      gold][k % 2],
      surface.fabric, { both: true });
  });
  for (const s of [-1, 1]) {
    tallWindow(s * 1.35, 1.75, 1.99, 0.62, 1.15);
    b.at(0, 0, 0, (s * PI) / 2, () => { tallWindow(-0.75, 2.2, 2.25, 0.6, 1.1); tallWindow(0.75, 2.2, 2.25,
      0.6, 1.1); });
  }
  door(b, 0, 0.92, 2.02, 1.15, 1.7, { color: red, frame: blue, trim: gold });
  // The balcony over the door.
  b.box(dye(b, 'wood', 1.8), 0, 3.02, 2.3, 2.2, 0.16, 0.95, { tile: surface.wood, cell: 1.2 });
  for (let k = 0; k <= 6; k++) bar(b, [-1.05 + k * 0.35, 3.1, 2.72], [-1.05 + k * 0.35, 3.62, 2.72], 0.07,
    blue);
  bar(b, [-1.12, 3.64, 2.72], [1.12, 3.64, 2.72], 0.12, red);
  b.at(0, 3.15, 1.86, 0, () => pane(b, 0.85, 0.85, { light: lit(b, 2.1), frame: blue, thick: 0.12,
    round: false }));
  hipped(b, { a: 3, r: 2.75, a1: 0.95, r1: 0.85, eave: 4.85, top: 6.2, color: c.roof, trim: dye(b, 'wood',
    1.2),
    lift: 0.6, cols: 11, rows: 5, gilt: gold });
  b.box(white, 0, 5.9, 0, 1.75, 0.95, 1.55, { tile: surface.plaster, cell: 1.6, lid: false });
  for (let k = 0; k < 4; k++) b.at(0, 0, 0, (k * PI) / 2, () => b.at(0, 6.12, k % 2 ? 0.88 : 0.78, 0,
    () => pane(b, 0.62, 0.45, { light: lit(b, 2.3), frame: blue, thick: 0.1, round: false })));
  hipped(b, { a: 1.4, r: 1.3, a1: 0.05, r1: 0.05, eave: 6.85, top: 7.9, color: c.roof, trim: dye(b, 'wood',
    1.2),
    lift: 0.4, cols: 6, rows: 4, gilt: gold });
  b.drum(gold, 0, 0, [[7.7, 0.14], [7.95, 0.3], [8.15, 0.12], [8.35, 0.2], [8.9, 0]], { sides: 8,
    tile: surface.gold });
  // Wishes flutter from the peak to a pole on the terrace.
  const s = n % 2 ? 1 : -1;
  pole(b, [[s * 3.05, -0.2, 2.6, 0.09], [s * 3.1, 3.5, 2.65, 0.05]], dye(b, 'pale', 2));
  wishes(b, [0.1 * s, 8.2, 0.1], [s * 3.1, 3.4, 2.65], 13, 0.7);
  steps(b, 2.5, 0.88, 2);
  for (const q of [-1, 1]) b.at(q * 1.35, 0.9, 2.42, 0, () => {
    b.drum(gold, 0, 0, [[0, 0.17], [0.12, 0.2], [0.75, 0.2], [0.87, 0.17], [0.88, 0]], { sides: 10, across: 5,
      tile: surface.gold });
  });
  chimney(b, -s * 1.5, -1.2, 4.9, 6.9, c.stone, 0.02);
}
// A line of small flags in five colours between two places.
export function wishes(b, from, to, count, sag = 0.6) {
  const at = (t) => [0, 1, 2].map((k) => mix(from[k], to[k], t) - (k === 1 ? sag * sin(PI * t) : 0)),
    dyes = [dye(b, 'accent', 2), dye(b, 'linen', 2.6), dye(b, 'fruit', 1.8), dye(b, 'moss', 2.2), dye(b,
      'gold', 2.4)],
    far = Math.hypot(to[0] - from[0], to[2] - from[2]) || 1,
    [x, z] = [(to[0] - from[0]) / far, (to[2] - from[2]) / far];
  b.sweep(Array.from({ length: 9 }, (_, k) => [...at(k / 8), 0.018]), dye(b, 'rope', 2), { tile: plain });
  for (let k = 0; k < count; k++) {
    const p = at((k + 0.6) / (count + 0.3)),
      blow = 0.12 * sin(k * 2.3);
    b.sheet((u, v) => [p[0] + x * (u - 0.5) * 0.34 - z * blow * v, p[1] - 0.02 - 0.42 * v,
      p[2] + z * (u - 0.5) * 0.34 + x * blow * v], dyes[k % 5], surface.fabric, { sub: [1, 2], both: true });
  }
}

// ——— Old wood: whoever may, lives in a tree that has grown tired of growing ———
export function hollow(b, n) {
  const high = 4.2 + 0.25 * (n % 3);
  b.at(0, 0, -0.5, 0.06 * (n % 3) - 0.06, () => {
    hollowTree(b, { high });
    // Real leaves over the crowns of its last bough.
    const green = [0, 1, 2].map((k) => dye(b, 'leaf', 2 + 0.4 * k, k));
    for (const [x, y, z, r] of [[-2.95, 0.7, 0.6, 1.05], [-3.5, -0.1, 1.05, 0.82], [-2.3, 0.3, 0.25, 0.72],
      [-2.5, 1.3, 0.8, 0.7]])
      b.leaves((u, v) => {
        const a = u * tau,
          e = (v - 0.36) * 2.4;
        return [x + r * cos(e) * sin(a), high + y + r * 0.8 * sin(e), z + r * cos(e) * cos(a)];
      }, 34 * r, { size: 0.4, tints: green, spread: 2 });
  }, 1.34);
  const s = n % 2 ? 1 : -1;
  steps(b, 2.6, 0.1, 1.5, 'rock');
  // A room was added when the children came: bark walls and a roof of moss.
  b.at(s * 2.55, 0, -0.35, 0, () => {
    b.box(dye(b, 'wall', 1.6), 0, -0.4, 0, 2.1, 2.2, 2.5, { tile: surface.wood, cell: 1.2, top: [2, 2.4],
      lid: false });
    for (const q of [-1, 1]) for (const z of [-1, 1])
      pole(b, [[q * 1.02, -0.3, z * 1.22, 0.13], [q * 1, 1.95, z * 1.2, 0.11]], dye(b, 'bark', 1.8),
        { tile: surface.bark, sides: 6 });
    const flap = (q) => (u, v) => [q * 1.55 * (1 - v), 1.5 + 1.35 * (0.6 * v + 0.4 * v * v), 1.75 - 3.5 * u];
    for (const q of [-1, 1]) b.shingles(flap(q), b.look.roof, { cols: 7, rows: 5, thick: 0.12, flip: q < 0,
      tile: surface.wood, moss: dye(b, 'moss', 1.9), mossy: 0.5 });
    b.sweep([[0, 2.95, 1.85, 0.12], [0, 2.88, 0, 0.13], [0, 2.95, -1.85, 0.12]], dye(b, 'bark', 1.5),
      { tile: surface.bark, sides: 6 });
    b.sheet((u, v) => [(2 * u - 1) * 1.05 * (1 - v), 1.75 + 1 * v, 1.22], dye(b, 'wall', 2), surface.wood);
    b.at(0, 0.75, 1.24, 0, () => pane(b, 0.7, 0.8, { light: lit(b, 1.9), frame: dye(b, 'pale', 1.7),
      thick: 0.14 }));
  });
  garland(b, (u) => [s * (1.4 + 2.4 * u), 2.1 + 0.5 * sin(u * 3), 1.5], 26, ['leaf', 'accent'], 0.24);
}
