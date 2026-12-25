// What stands on Candle Tor, the first of the dark beacons, and at its foot: the tower without its fire and with it,
// the iron basket that blew down, the keeper's hut, and the keeper himself, who never left. Hands like those of
// oddments.js, for the main story alone (story/fires.js). `front` of the tower is where its shutters stand open.
import {
  abs, arch, bar, cos, floor, glow, ground, knob, lump, mix, PI, plain, ring, sin, surface, tau, tower, turned,
} from './works/kit.js';
import { block, candles, dye, pole, stones, turf } from './works/things.js';

// An iron basket round a fire, on its own feet at height y. A mended one carries a plate where the hole was.
function cresset(b, y, r, { fuel = 'none', plate = false, torn = false } = {}) {
  const iron = dye(b, 'iron', 1.7),
    ribs = 12,
    rib = (a, out = 1) => [[0.42 * r, 0], [0.8 * r, 0.32 * r], [r, 0.8 * r], [0.94 * r, 1.15 * r],
      [1.14 * r * out, 1.5 * r]]
      .map(([d, h], k) => [d * sin(a), y + h, d * cos(a), r * (k === 4 ? 0.014 : 0.05)]);
  for (let k = 0; k < ribs; k++) {
    if (torn && k > 0 && k < 4) continue;
    b.sweep(rib((k / ribs) * tau, torn && k > 6 ? 0.8 : 1), dye(b, 'iron', 1.6 + 0.25 * (k % 3), k), { tile: plain });
  }
  for (const [h, d] of [[0.3, 0.8], [0.8, 1.01], [1.14, 0.96]]) {
    const from = torn ? 0.95 * PI / 2 + 0.3 : 0,
      to = torn ? tau + 0.2 : tau;
    b.sweep(Array.from({ length: 17 }, (_, k) => {
      const a = mix(from, to, k / 16);
      return [d * r * sin(a), y + h * r, d * r * cos(a), 0.045 * r];
    }), iron, { tile: plain });
  }
  b.drum(iron, 0, 0, [[y - 0.03, 0.001], [y - 0.02, 0.46 * r], [y + 0.05, 0.48 * r], [y + 0.06, 0.001]],
    { tile: plain, sides: 10, across: 2 });
  // The plate and its rivets. Uglier than before.
  if (plate) {
    b.sheet((u, v) => {
      const a = mix(0.32, 1.72, u) + 0.08 * (v - 0.5);
      return [1.06 * r * sin(a) * mix(0.84, 1, v), y + r * mix(0.36, 1.06, v), 1.06 * r * cos(a) * mix(0.84, 1, v)];
    }, dye(b, 'rust', 1.9), plain, { sub: [6, 3], both: true, tone: (u, v) => 0.75 + 0.4 * v });
    for (let k = 0; k < 6; k++) {
      const a = 0.4 + 0.25 * k;
      for (const [h, d] of [[0.42, 0.9], [1, 1.07]]) knob(b, dye(b, 'iron', 2.5), d * r * sin(a), y + h * r,
        d * r * cos(a), 0.09 * r);
    }
  }
  if (fuel === 'none') return;
  const size = fuel === 'lit' ? 0.34 : 0.22;
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4;
    b.sweep([[0.5 * r * sin(a), y + 0.16 * r, 0.5 * r * cos(a), 0.12 * r],
      [0.2 * r * sin(a + 2.6), y + (0.7 + 0.08 * k) * r,
      0.2 * r * cos(a + 2.6), 0.1 * r]], dye(b, fuel === 'lit' && k % 3 ? 'soot' : 'bark', 1.5, k),
        { tile: surface.bark });
  }
  for (let k = 0; k < 5; k++) lump(b, dye(b, fuel === 'lit' ? 'flame' : 'gourd', fuel === 'lit' ? 1.9 : 1.3, k),
    0.5 * r * sin(k * 2.4 + 1),
    y + 0.5 * r, 0.5 * r * cos(k * 2.4 + 1), size * r, 0.8 * size * r, size * r,
      { sides: 7, rows: 4, tile: fuel === 'lit' ? glow : plain });
}
export function fireBasket(b, { torn = false, fuel = 'none' } = {}) {
  if (torn) return b.at(0, 0.5, 0, 0.5, () => cresset(b, -0.3, 0.62, { torn }), 1, 1.25, 0.2);
  for (const [x, z] of [[-0.36, 0.2], [0.36, 0.2], [0, -0.4]]) b.rock(x, ground(b, x, z) + 0.02, z, 0.42, 0.34, 0.42,
    x + z, dye(b, 'stone', 2),
    true);
  cresset(b, 0.18, 0.62, { plate: true, fuel });
}

// The tower: a round of old stones on the bare rock, worn steps, a niche in which the keeper kept his flint, and a
// crown of iron. `fire` is 'gone' (the basket blew down), 'ready' or 'lit', and `shut` puts shutters round it.
const HIGH = 6.3, // the walk of the keeper
  RIM = 1.74;
export function candleTower(b, { fire = 'gone', shut = false } = {}) {
  const stone = dye(b, 'stone', 2.1),
    pale = dye(b, 'stone', 2.6),
    dark = dye(b, 'stone', 1.4),
    gold = dye(b, 'gold', 1.9),
    spot = tower((y) => [0.06 * sin(y * 0.5), 0.05 * sin(y * 0.7)]),
    foot = Math.min(...[0, 1, 2, 3, 4, 5].map((k) => ground(b, 2.4 * sin(k), 2.4 * cos(k)))) - 0.5;
  // The bones of the hill come through round it.
  for (const [a, d, w, h] of [[2.4, 2.5, 2.2, 2.1], [3.3, 2.7, 2.6, 1.4], [4.2, 2.6, 1.9, 2.4], [5.2, 2.9, 1.5, 0.9],
    [1.3, 2.8, 1.4, 1]]) {
    const [x, z] = [d * sin(a), d * cos(a)],
      y = ground(b, x, z);
    b.rock(x, y + h * 0.2, z, w, h, w * 0.86, a * 3, dye(b, 'stone', 1.7, floor(a * 9)));
  }
  turned(b, spot, dye(b, 'stone', 1.8), [[foot, 2.12], [0.34, 2.02]], { cell: 1.5, sides: 20 });
  ring(b, spot, pale, 0.34, 1.6, 2.06, { sides: 20, cell: 1.4 });
  turned(b, spot, stone, [[0.3, 1.68], [0.74, 1.62]], { cell: 1.4, sides: 20 });
  ring(b, spot, pale, 0.74, 1.2, 1.64, { sides: 20, cell: 1.4 });
  turned(b, spot, stone, [[0.7, 1.42], [2.4, 1.18], [4.6, 1.02], [HIGH - 0.2, 1.06]], { cell: 1.25, sides: 20,
    tone: (y) => 0.72 + 0.055 * y });
  // Two bands that were gilded once, and the ledge that carries the walk.
  for (const [y, r] of [[2.5, 1.18], [5.3, 1.05]]) turned(b, spot, gold,
    [[y - 0.1, r + 0.02], [y, r + 0.06], [y + 0.1, r + 0.02]],
    { cell: 1.2, sides: 20, tile: surface.gold });
  const top = (a, d) => spot(HIGH, a, d);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * tau,
      [x, , z] = top(a, 1.24);
    b.at(x, 0, z, a, () => {
      b.box(dye(b, 'stone', 2, k), 0, HIGH - 0.7, -0.06, 0.3, 0.36, 0.34,
        { tile: surface.wall, cell: 5, lid: false, tone: () => 0.8 });
      b.box(dye(b, 'stone', 2.2, k), 0, HIGH - 0.4, 0.05, 0.34, 0.3, 0.6, { tile: surface.wall, cell: 5, lid: false });
    });
  }
  turned(b, spot, pale, [[HIGH - 0.14, RIM - 0.04], [HIGH + 0.12, RIM]], { cell: 1.2, sides: 20 });
  ring(b, spot, pale, HIGH + 0.12, 0.3, RIM, { sides: 20, cell: 1.4 });
  ring(b, spot, dark, HIGH - 0.14, 1, RIM - 0.04, { sides: 20, cell: 1.4, down: true });
  for (let k = 0; k < 9; k++) {
    if (k === 6) continue; // that one the wind has taken
    const a = (k / 9) * tau + 0.35,
      [x, , z] = top(a, RIM - 0.2);
    b.at(x, 0, z, a, () => b.box(dye(b, 'stone', 2.3, k), 0, HIGH + 0.1, 0, 0.62, 0.46 + 0.07 * sin(k * 5), 0.34,
      { tile: surface.wall, cell: 5,
      top: [0.54, 0.28], bulge: 0.02 }));
  }
  // The niche in front, with a shelf, and steps that one man has worn hollow.
  b.at(0, 0.74, 1.3, 0, () => {
    b.sheet((u, v) => {
      const y = 1.24 * v,
        w = y < 0.86 ? 0.41 : 0.41 * Math.sqrt(Math.max(0, 1 - ((y - 0.86) / 0.4) ** 2));
      return [(2 * u - 1) * w, y, 0.18];
    }, dye(b, 'soot', 1), plain, { sub: [2, 8], tone: (u, v) => 0.5 + 0.3 * v });
    arch(b, pale, 0.4, 0.86, { thick: 0.22, deep: 0.62, count: 7, key: dye(b, 'gold', 2) });
    block(b, dye(b, 'wood', 1.9), 0, 0.4, 0.27, 0.8, 0.07, 0.22);
    lump(b, dye(b, 'iron', 2), -0.2, 0.52, 0.26, 0.16, 0.1, 0.12, { sides: 6, rows: 3, tile: plain });
    if (fire !== 'gone') b.at(0.18, 0.47, 0.28, 0, () => candles(b, { list: [[0, 0, 0, 0.17]] }));
  });
  for (let k = 0; k < 3; k++) {
    const y = 0.52 - 0.24 * k,
      z = 1.92 + 0.4 * k;
    b.sheet((u, v) => [(u - 0.5) * 1.5, y - 0.07 * sin(PI * u) ** 2, z + 0.42 * v - 0.2], dye(b, 'stone', 2.5, k),
      surface.wall,
      { sub: [6, 1], flip: true });
    b.box(dye(b, 'stone', 2, k), 0, foot, z, 1.5, y - 0.04 - foot, 0.42, { tile: surface.wall, cell: 1.4, lid: false });
  }
  // Rungs up the side.
  for (let k = 0; k < 17; k++) {
    const y = 1 + k * 0.32,
      r = y < 2.4 ? mix(1.4, 1.18, (y - 0.7) / 1.7) : mix(1.18, 1.03, Math.min(1, (y - 2.4) / 2.2)),
      at = (a, d) => [...spot(y, a, d), 0.026];
    b.sweep([at(1.15, r), at(1.17, r + 0.17), at(1.5, r + 0.17), at(1.52, r)], dye(b, 'rust', 1.8, k), { tile: plain });
  }
  // A banner with a candle on it. After twenty winters only a rag is left, until his daughter brings a new one.
  const old = fire !== 'lit',
    long = old ? 1.5 : 2.5,
    cloth = dye(b, old ? 'weathered' : 'roof', old ? 1.6 : 1.9);
  bar(b, [-0.56, HIGH - 0.98, 1.36], [0.56, HIGH - 0.98, 1.36], 0.07, dye(b, 'wood', 1.6));
  const hang = (u, v, out = 0) => [(u - 0.5) * 0.96,
    HIGH - 0.98 - v * long * (old ? 1 - 0.3 * abs(sin(u * 11)) : 1 - 0.16 * abs(2 * u - 1)),
    1.36 + 0.07 * sin(u * 9 + v * 4) * v + out];
  b.sheet((u, v) => hang(u, 1 - v), cloth, surface.fabric, { sub: [10, 6], both: true,
    tone: (u, v) => 0.72 + 0.34 * v + 0.12 * sin(u * 9 + 2) });
  if (!old) {
    for (const s of [0.05, 0.95]) b.sweep([0, 0.25, 0.5, 0.75, 1].map((v) => [...hang(s, v, 0.02), 0.026]), gold,
      { tile: surface.gold });
    b.sweep([0.05, 0.27, 0.5, 0.72, 0.95].map((u) => [...hang(u, 0.98, 0.02), 0.028]), gold, { tile: surface.gold });
    for (const [y, w, h, dyed] of [[0.62, 0.15, 0.7, dye(b, 'linen', 2.6)], [0.4, 0.17, 0.34, dye(b, 'gold', 2.5)]])
      lump(b, dyed, 0, HIGH - 1.02 - y * long, 1.42, w, h, 0.06, { sides: 8, rows: 5, tile: plain });
  }
  // The crown.
  for (let k = 0; k < 4; k++) {
    const a = k * 1.571 + 0.78;
    b.sweep([[1.05, 0.06], [0.66, 0.52], [0.46, 0.9]].map(([d, h], n) => [d * sin(a), HIGH + h, d * cos(a),
      0.075 - 0.007 * n]),
      dye(b, 'iron', 1.6), { tile: plain });
  }
  if (fire === 'gone') {
    // Crows have made use of it.
    for (let k = 0; k < 26; k++) {
      const a = k * 2.4,
        d = 0.34 + 0.18 * (k % 3);
      pole(b, [[d * sin(a), HIGH + 0.84 + 0.05 * (k % 4), d * cos(a), 0.026],
        [d * 1.2 * sin(a + 1.5), HIGH + 0.95 + 0.04 * (k % 5),
        d * 1.2 * cos(a + 1.5), 0.012]], dye(b, 'bark', 1.6 + 0.3 * (k % 3), k), { sides: 4 });
    }
    return;
  }
  cresset(b, HIGH + 0.84, 1, { plate: true, fuel: fire });
  // Three plates of iron on the sides that look away from home.
  if (shut) for (const a of [1.6, 3.14, 4.68]) {
    b.sheet((u, v) => {
      const at = a + mix(-0.7, 0.7, u);
      return [1.42 * sin(at), HIGH + 0.62 + 2 * v, 1.42 * cos(at)];
    }, dye(b, 'iron', 1.9), plain, { sub: [6, 2], both: true, tone: (u, v) => 0.7 + 0.4 * v + 0.1 * abs(2 * u - 1) });
    for (const s of [-0.7, 0.7]) b.sweep([[1.44 * sin(a + s), HIGH, 1.44 * cos(a + s), 0.045],
      [1.44 * sin(a + s), HIGH + 2.7, 1.44 * cos(a + s), 0.045]], dye(b, 'iron', 1.5), { tile: plain });
  }
  if (fire !== 'lit') return;
  b.light(0, HIGH + 2.2, 0);
}

// He sits with his back to a stone and to the wind, his hat drawn down, his collar up, and holds nothing any more.
export function keeper(b) {
  const cloth = dye(b, 'roof', 1.1),
    fold = dye(b, 'roof', 1.35),
    felt = dye(b, 'soot', 2.4),
    skirts = (u) => 0.05 * sin(u * 29);
  b.rock(0, 0.34, -0.72, 1.7, 1.5, 0.9, 0.3, dye(b, 'stone', 2));
  // The coat, from the shoulders down over his knees and out on the grass.
  b.sheet((u, v) => {
    const a = mix(-PI, PI, u),
      w = mix(0.4, 0.2, v ** 1.4) + skirts(u) * (1 - v);
    return [w * 1.1 * sin(a), 0.02 + 0.98 * v, -0.2 + w * 0.8 * cos(a) - 0.1 * v];
  }, cloth, surface.fabric, { sub: [18, 6], tone: (u, v) => 0.62 + 0.5 * v });
  for (const s of [-1, 1]) {
    b.sweep([[0.17 * s, 0.24, -0.1, 0.17], [0.23 * s, 0.5, 0.3, 0.15], [0.22 * s, 0.16, 0.56, 0.12],
      [0.22 * s, 0.05, 0.62, 0.09]], cloth,
      { tile: surface.fabric, sides: 8 });
    b.sweep([[0.27 * s, 0.94, -0.28, 0.11], [0.42 * s, 0.66, -0.08, 0.1], [0.3 * s, 0.55, 0.24, 0.08]], fold,
      { tile: surface.fabric, sides: 8 });
    lump(b, dye(b, 'leather', 1.8), 0.27 * s, 0.55, 0.32, 0.15, 0.12, 0.2, { sides: 7, rows: 4, tile: plain });
    b.sweep([[0.23 * s, 0.09, 0.56, 0.095], [0.25 * s, 0.07, 0.84, 0.07]], dye(b, 'leather', 1.2),
      { tile: plain, sides: 7 });
    lump(b, dye(b, 'leather', 1.3), 0.23 * s, 0.17, 0.6, 0.2, 0.32, 0.22, { sides: 8, rows: 4, tile: plain });
  }
  for (let k = 0; k < 4; k++) knob(b, dye(b, 'gold', 2.6), 0.03, 0.86 - 0.17 * k, 0.03 + 0.05 * k, 0.055);
  // Collar, scarf, and the hat, which hides his face.
  b.drum(fold, 0, -0.27, [[0.92, 0.25], [1.04, 0.21], [1.17, 0.22], [1.2, 0.16]],
    { tile: surface.fabric, sides: 10, across: 3 });
  b.sweep([[-0.18, 1.06, -0.12, 0.07], [0, 1.02, -0.02, 0.085], [0.18, 1.06, -0.12, 0.07]], dye(b, 'cloth', 2.1),
    { tile: surface.fabric,
    sides: 7 });
  b.sweep([[0.08, 1.02, -0.02, 0.07], [0.12, 0.8, 0.06, 0.06], [0.1, 0.62, 0.08, 0.05]], dye(b, 'cloth', 1.9),
    { tile: surface.fabric, sides: 6 });
  b.at(0, 1.2, -0.2, 0, () => {
    lump(b, dye(b, 'plaster', 1.5), 0, -0.02, -0.03, 0.27, 0.28, 0.28, { sides: 9, rows: 5, tile: plain });
    b.drum(felt, 0, 0, [[0.03, 0.001], [0.02, 0.36], [0.06, 0.37], [0.09, 0.2], [0.2, 0.19], [0.27, 0.14], [0.28, 0.001]],
      { tile: surface.fabric, sides: 12, across: 4 });
    b.drum(dye(b, 'gold', 1.9), 0, 0, [[0.08, 0.202], [0.14, 0.2]], { tile: plain, sides: 12, across: 3 });
  }, 1, 0.42, 0.06);
  if (b.cold) turf(b, 0, 1.42, -0.18, 0.4, 0.12);
}

// What there is round the hut of a keeper: his empty cans on their shelf, the full ones gone.
export function canShelf(b) {
  const wood = dye(b, 'wood', 1.8);
  for (const x of [-0.9, 0.9]) {
    pole(b, [[x, ground(b, x, 0) - 0.3, 0, 0.07], [x, 1.5, -0.05, 0.06]], wood);
    bar(b, [x, 1.42, -0.05], [x, 1.42, 0.4], 0.07, wood);
  }
  for (const y of [0.42, 0.98]) block(b, dye(b, 'weathered', 1.9, y * 9), 0, y, 0.08, 2.1, 0.06, 0.42);
  b.shingles((u, v) => [mix(-1.2, 1.2, u), 1.42 + 0.26 * v, mix(0.5, -0.3, v)], dye(b, 'thatch', 1.8),
    { cols: 7, rows: 3, thick: 0.07, open: dye(b, 'pale', 2.6),
    tile: surface.wood, moss: dye(b, 'moss', 1.8), mossy: 0.3 });
  const hook = dye(b, 'iron', 1.6);
  b.sweep([[0.6, 1.4, 0.4, 0.015], [0.6, 1.26, 0.42, 0.015]], hook, { tile: plain });
  stones(b, { list: [[-1.1, 0.24, 0.36], [1.12, 0.2, 0.42]] });
}
