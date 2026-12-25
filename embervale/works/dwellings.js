// The large things of small scenes that somebody lived in or went with: a merchant's wagon, a shepherd's hut,
// a hollow tree with a door, a boat, a jetty. Drawn round their own foot in the colours of the land.
import { abs, arch, bar, cos, floor, glow, ground, hypot, knob, lump, max, mix, pane, PI, plain, round, sin,
  sqrt, smooth, surface, tau } from './kit.js';
import { block, crowns, dye, lantern, plank, pole, turf, wheel } from './things.js';

// A wagon with a round hood of striped linen, front along +z. `lost` names the corner without a wheel: that
// corner sinks and rests on its axle.
export function wagon(b, { lost = true, stripe = 'cloth' } = {}) {
  const wood = (step, seed) => dye(b, 'wood', step, seed),
    trim = dye(b, 'gold', 2.1),
    [half, long, bed] = [0.85, 1.7, 0.92];
  b.at(0, 0, 0, 0, () => {
    // The bed: two beams, cross planks, and side boards that lean out and rise in a wave.
    for (const s of [-1, 1]) block(b, wood(1.2), s * 0.5, bed - 0.22, 0, 0.16, 0.2, long * 2.05);
    b.box(wood(1.7), 0, bed - 0.04, 0, half * 2, 0.1, long * 2, { tile: surface.wood, cell: 1.2 });
    for (const s of [-1, 1]) {
      const top = (z) => 0.62 + 0.13 * cos(z * 1.85),
        side = (u, v, out = 0) => {
          const z = (u - 0.5) * long * 2 * s * -1;
          return [s * (half + 0.2 * v + out), bed + top(z) * v, z];
        };
      b.sheet((u, v) => side(u, v, 0.05), dye(b, 'roof', 2), surface.wood,
        { across: 3, sub: [3, 1], tone: (u, v) => 0.82 + 0.3 * v });
      b.sheet((u, v) => side(1 - u, v, -0.02), wood(1), surface.wood,
        { across: 3, sub: [3, 1], tone: () => 0.7 });
      b.sweep(Array.from({ length: 10 }, (_, k) => [...side(k / 9, 1.02, 0.015), 0.055]), trim,
        { tile: surface.gold, hint: [0, 1, 0] });
      b.sweep([0, 1].map((k) => [...side(k, 0.1, 0.05), 0.05]), trim,
        { tile: surface.gold, hint: [0, 1, 0] });
      for (const u of [0.02, 0.35, 0.65, 0.98]) bar(b, side(u, -0.16, 0.08), side(u, 1.12, 0.07), 0.1,
        wood(1.5, u * 9 + 1));
      // A gold sun on the middle panel.
      b.at(...side(0.5, 0.5, 0.1), (s * PI) / 2, () => {
        b.drum(trim, 0, 0, [[0, 0.14], [0.05, 0.1], [0.06, 0.001]],
          { tile: surface.gold, sides: 8, across: 2 });
        for (let k = 0; k < 8; k++) b.sheet((u, v) => [(0.15 + 0.13 * v) * cos((k * tau) / 8) -
          (u - 0.5) * 0.09 * (1 - v) * sin((k * tau) / 8), 0, -(0.15 + 0.13 * v) * sin((k * tau) / 8) -
          (u - 0.5) * 0.09 * (1 - v) * cos((k * tau) / 8)], trim, plain, { both: true });
      }, 1, PI / 2);
    }
    b.sheet((u, v) => [(u - 0.5) * 2 * (half + 0.18 * v), bed + 0.5 * v, -long - 0.02], dye(b, 'roof', 1.7),
      surface.wood, { flip: true, both: true });
    // The hood hangs between its hoops, and the hindmost stripe has torn loose.
    const hood = (u, z, sag = 0) => {
      const a = (u - 0.5) * PI * 1.12,
        r = 1 - sag * 0.06;
      return [(half + 0.24) * sin(a) * r, bed + 0.72 + 1.14 * (cos(a) - cos(PI * 0.56)) * r * 0.83, z];
    };
    const stripes = 5;
    for (let k = 0; k < stripes; k++) {
      const [z0, z1] = [k, k + 1].map((i) => mix(-long * 1.03, long * 0.86, i / stripes));
      b.sheet((u, v) => hood(u, mix(z1, z0, v), sin(PI * v)),
          dye(b, k % 2 ? stripe : 'linen', k % 2 ? 1.9 : 2.3, k + 1), surface.fabric, {
        across: 2, sub: [5, 2], both: true, tone: (u, v) => 0.78 + 0.3 * sin(PI * u) - 0.1 * sin(PI * v),
      });
    }
    for (const z of [-long * 1.04, long * 0.87]) b.sweep(Array.from({ length: 11 },
      (_, k) => [...hood(k / 10, z), 0.05]), dye(b, 'linen', 2.8), { tile: surface.fabric });
    if (b.cold) for (const z of [-1.2, -0.3, 0.7]) turf(b, 0.1 * z, hood(0.5, z)[1] - 0.02, z, 1.25, 0.26,
      1.15);
    // Shafts for a horse that is no longer here.
    for (const s of [-1, 1]) pole(b, [[s * 0.5, bed - 0.1, long, 0.055], [s * 0.52, 0.62, long + 1, 0.055],
      [s * 0.42, 0.2, long + 2.3, 0.045]], wood(1.8, s + 2));
    bar(b, [-0.62, 0.4, long + 1.62], [0.62, 0.4, long + 1.62], 0.08, wood(1.4));
    for (const z of [-1.05, 1.05]) {
      bar(b, [-half - 0.3, 0.72, z], [half + 0.3, 0.72, z], 0.13, wood(1));
      for (const s of [-1, 1]) if (!(lost && s === 1 && z < 0)) b.at(s * (half + 0.22), 0.72, z, 0,
        () => wheel(b, { r: 0.74, painted: 'gold' }), 1, 0, (-s * PI) / 2);
    }
    b.at(-half - 0.12, bed + 1.02, long * 0.92, 0, () => lantern(b, { size: 0.7 }));
  }, 1, lost ? 0.13 : 0, lost ? -0.23 : 0);
}

// A house on four iron wheels, as wide as a bed is long. The door is on +z.
export function shepherdsHut(b, { wall = 'wall' } = {}) {
  const [w, l, foot, eaves] = [1.25, 1.95, 0.78, 2.6],
    oak = (step, seed) => dye(b, 'wood', step, seed);
  for (const z of [-1.25, 1.25]) {
    bar(b, [-w - 0.18, 0.42, z], [w + 0.18, 0.42, z], 0.14, dye(b, 'iron', 1.5), plain);
    for (const s of [-1, 1]) b.at(s * (w + 0.14), 0.42, z, 0,
      () => wheel(b, { r: 0.46, wide: 0.12, spokes: 6, family: 'rust', painted: 'rust' }), 1, 0,
      (-s * PI) / 2);
  }
  block(b, oak(1), 0, foot - 0.22, 0, w * 2 + 0.1, 0.24, l * 2 + 0.1, { cell: 1.6 });
  b.box(dye(b, wall, 2.1), 0, foot, 0, w * 2, eaves - foot, l * 2,
    { tile: surface.wood, cell: 1.25, top: [w * 2 + 0.3, l * 2 + 0.16], tone: (u, v) => 0.74 + 0.34 * v });
  for (const s of [-1, 1]) for (const z of [-l, l]) pole(b,
    [[s * w, foot - 0.1, z, 0.1], [s * (w + 0.06), 1.7, z * 1.02, 0.085],
    [s * (w + 0.17), eaves + 0.06, z * 1.045, 0.1]], oak(1.6, s + z + 5));
  // The round roof: shingles over a hoop of wood that ends in a curl.
  const roof = (side) => (u, v) => {
    const a = side * (1 - v) * PI * 0.4;
    return [((w + 0.42) * sin(a)) / sin(PI * 0.4), eaves - 0.12 + 1.02 * (cos(a) - cos(PI * 0.4)),
      (u - 0.5) * (l * 2 + 0.75) * -side];
  };
  for (const side of [-1, 1]) b.shingles(roof(side), dye(b, 'roof', 2.1),
    { cols: 9, rows: 6, thick: 0.1, tile: surface.wood, moss: dye(b, 'moss', 1.8), mossy: 0.2 });
  b.sweep([[0, eaves + 0.66, -l - 0.5, 0.09], [0, eaves + 0.68, 0, 0.09], [0, eaves + 0.66, l + 0.5, 0.09]],
    oak(1.3), { tile: surface.wood });
  for (const z of [-1, 1]) {
    b.sheet((u, v) => {
      const a = (u - 0.5) * PI * 0.8 * z;
      return [(w + 0.16) * sin(a) / sin(PI * 0.4), eaves - 0.05 + 0.86 * (cos(a) - cos(PI * 0.4)) * v,
        z * (l + 0.1)];
    }, dye(b, wall, 1.8), surface.wood, { sub: [8, 1] });
    b.sweep(Array.from({ length: 11 }, (_, k) => {
      const a = (k / 10 - 0.5) * PI * 0.86;
      return [(w + 0.4) * sin(a) / sin(PI * 0.4), eaves - 0.13 + 1.04 * (cos(a) - cos(PI * 0.4)),
        z * (l + 0.4), 0.075];
    }), dye(b, 'gold', 1.6), { tile: surface.wood });
    knob(b, dye(b, 'gold', 2.2), 0, eaves + 0.98, z * (l + 0.42), 0.26);
  }
  if (b.cold) for (const z of [-1.7, -0.6, 0.6, 1.7]) turf(b, 0.12 * sin(z * 4), eaves + 0.62, z, 1.9, 0.34,
    1.5);
  // Half a door stands open, and light falls out of the upper half.
  b.at(0, foot, l + 0.03, 0, () => {
    b.sheet((u, v) => [(u - 0.5) * 0.86, 1.68 * v, 0.045], dye(b, 'lamp', 1.7), glow,
      { sub: [1, 3], tone: (u, v) => 0.34 + 0.3 * v });
    b.box(dye(b, 'cloth', 1.7), 0, 0, 0.09, 0.88, 0.84, 0.09, { tile: surface.wood, cell: 0.9 });
    b.at(-0.46, 0.9, 0.1, -1.15, () => b.box(dye(b, 'cloth', 1.9), 0.43, 0, 0, 0.86, 0.8, 0.08,
      { tile: surface.wood, cell: 0.9 }));
    for (const s of [-1, 1]) bar(b, [s * 0.5, -0.02, 0.08], [s * 0.5, 1.76, 0.08], 0.13, oak(1.8, s + 3));
    bar(b, [-0.62, 1.76, 0.08], [0.62, 1.76, 0.08], 0.15, oak(1.8));
    knob(b, dye(b, 'gold', 2.2), 0.32, 0.46, 0.18, 0.1);
  });
  for (let k = 0; k < 3; k++) block(b, oak(1.9, k + 1), 0, ground(b, 0, l + 1.1) * (1 - k / 3) + 0.04 +
    0.23 * k, l + 1.12 - 0.32 * k, 1.05, 0.09, 0.36);
  for (const s of [-1, 1]) bar(b, [s * 0.5, ground(b, 0, l + 1.2) - 0.05, l + 1.25], [s * 0.5, foot, l + 0.1],
    0.09, oak(1.2));
  for (const s of [-1, 1]) b.at(s * (w + 0.1), 1.42, -0.25, (s * PI) / 2, () => {
    pane(b, 0.66, 0.74, { light: dye(b, 'lamp', 1.9), frame: oak(1.7), thick: 0.14, round: true });
    block(b, oak(1.4), 0, -0.3, 0.2, 0.9, 0.2, 0.26);
    for (let k = 0; k < 7; k++) lump(b, dye(b, k % 3 ? 'accent' : 'leaf', 2 + 0.3 * (k % 2), k),
      -0.36 + 0.12 * k, -0.06 + 0.04 * (k % 2), 0.22, 0.17, 0.17, 0.17, { sides: 5, rows: 3 });
  });
  // The stove pipe smokes: somebody is only out for a while.
  b.drum(dye(b, 'iron', 1.4), 0.62, -1.1, [[eaves + 0.4, 0.1], [eaves + 1.42, 0.1], [eaves + 1.43, 0.19],
    [eaves + 1.52, 0.18], [eaves + 1.68, 0.03]], { tile: plain, sides: 7, across: 2 });
  b.smoke(0.62, eaves + 1.85, -1.1);
  b.light(0, foot + 1.3, l + 0.7, dye(b, 'lamp', 1.6));
  b.at(0.72, 2.42, l + 0.36, 0, () => lantern(b, { size: 0.5 }));
}
// Hurdles of woven willow, from [x, z] to [x, z].
export function hurdle(b, { from, to, high = 0.95, broken = false }) {
  const [dx, dz] = [to[0] - from[0], to[1] - from[1]],
    long = hypot(dx, dz),
    at = (t, h, out = 0) => {
      const [x, z] = [from[0] + dx * t + (dz / long) * out, from[1] + dz * t - (dx / long) * out];
      return [x, ground(b, x, z) + h, z];
    },
    posts = max(2, floor(long / 0.52));
  for (let k = 0; k <= posts; k++) {
    const t = k / posts;
    bar(b, at(t, -0.15), at(t, high * (1.08 + 0.1 * sin(k * 4 + long))), 0.085, dye(b, 'bark', 2, k + 1));
  }
  for (let j = 0; j < 6; j++) {
    const h = high * (0.1 + 0.155 * j);
    if (broken && j > 2 && j < 5) continue;
    b.sweep(Array.from({ length: posts + 1 },
      (_, k) => [...at((k + (k ? (k === posts ? 0.18 : 0) : -0.18)) / posts, h + 0.02 * sin(k * 2 + j),
      0.06 * ((k + j) % 2 ? 1 : -1)), 0.05]), dye(b, 'bark', 2.6 - 0.2 * (j % 3), j + 1),
      { tile: surface.wood, hint: [0, 1, 0] });
  }
}

// An old tree that broke long ago, and somebody small has moved in. The door is on +z.
export function hollowTree(b, { high = 4.4 } = {}) {
  const bark = (step, seed) => dye(b, 'bark', step, seed),
    lean = (y) => [0.16 * sin(y * 0.7), -0.05 * y],
    wide = (y, a) => {
      const flare = 1.05 * smooth(1.3 - y, 0, 1.6) ** 1.6;
      return (1.42 - 0.1 * y + flare * (0.62 + 0.38 * cos(a * 5 + 0.6))) *
        (1 + 0.05 * sin(a * 8) + 0.05 * sin(a * 3 + y));
    },
    rim = (a) => high + 0.55 * sin(a * 3 + 1) * abs(sin(a * 2 + 0.4)) + 0.35 * sin(a * 7),
    skin = (a, v, out = 0) => {
      const y = mix(-0.35, rim(a), v),
        [x, z] = lean(y),
        r = wide(max(0, y), a) + out;
      return [x + r * sin(a), y + (v < 0.1 ? ground(b, r * sin(a), r * cos(a)) : 0), z + r * cos(a)];
    };
  b.sheet((u, v) => skin(u * tau, v), bark(2), surface.bark,
    { across: 7, rise: 2, sub: [4, 4], tone: (u, v) => 0.62 + 0.5 * smooth(v, 0, 0.5) });
  b.sheet((u, v) => skin(-u * tau, 1 - 0.3 * v, -0.17 - 0.1 * v), bark(0.6), surface.bark,
    { across: 6, sub: [4, 1], tone: (u, v) => 0.8 - 0.5 * v });
  b.sheet((u, v) => { const p = skin(u * tau, 1); const q = skin(u * tau, 1, -0.17);
    return p.map((k, i) => mix(k, q[i], v)); }, bark(2.9), surface.wood, { across: 7, sub: [4, 1] });
  // Roots grip the earth.
  for (let k = 0; k < 6; k++) {
    const a = 0.75 + k * 0.96,
      far = 2.9 + 0.5 * sin(k * 2.1),
      spot = (r, h, t) => [r * sin(a + t), ground(b, r * sin(a + t), r * cos(a + t)) + h, r * cos(a + t)];
    b.sweep([[...spot(1.5, 0.75, 0), 0.4], [...spot(2.05, 0.24, 0.06), 0.3],
      [...spot(far * 0.86, 0.04, 0.16), 0.2], [...spot(far + 0.4, -0.22, 0.2), 0.08]], bark(1.8, k + 1),
      { tile: surface.bark, sides: 7, hint: [0, 1, 0] });
  }
  // The roof is a pointed hat, a little too large and worn over one ear.
  b.at(0.12, high - 0.62, -0.28, 0.4, () => {
    const cone = (u, v) => {
      const a = u * tau,
        r = mix(2.16, 0.06, v ** 0.84) * (1 + 0.03 * sin(a * 5));
      return [r * sin(a) + 0.5 * v * v, 2.3 * v - 0.24 * (1 - v) ** 3, r * cos(a) - 0.12 * v * v];
    };
    b.shingles(cone, dye(b, 'roof', 2.1), { cols: 17, rows: 8, thick: 0.12, tile: surface.wood, wrap: true,
      taper: 0.72, moss: dye(b, 'moss', 2), mossy: 0.24 });
    knob(b, dye(b, 'gold', 2.2), 0.52, 2.42, -0.12, 0.34);
    b.sweep([[0.52, 2.5, -0.12, 0.03], [0.5, 2.95, -0.12, 0.02]], dye(b, 'gold', 2), { tile: surface.gold });
  }, 1, -0.06, -0.1);
  // One bough still lives.
  b.sweep([[-0.9, high - 1.5, 0.2, 0.3], [-2, high - 0.9, 0.5, 0.21], [-2.7, high - 0.1, 0.4, 0.13],
    [-2.9, high + 0.6, 0.6, 0.05]], bark(1.9), { tile: surface.bark, sides: 7 });
  b.sweep([[-2.1, high - 0.85, 0.5, 0.12], [-2.8, high - 0.75, 0.9, 0.08], [-3.4, high - 0.3, 1.1, 0.03]],
    bark(1.9), { tile: surface.bark, sides: 6 });
  crowns(b, { list: [[-2.95, high + 0.7, 0.6, 1.9], [-3.5, high - 0.1, 1.05, 1.5],
    [-2.3, high + 0.3, 0.25, 1.3], [-2.5, high + 1.3, 0.8, 1.25]] });
  // The round door in its ring of stones, a lamp, a window under the eaves.
  b.at(0, 0, 1.78, 0, () => {
    b.at(0, 0.08, 0.16, 0, () => {
      arch(b, dye(b, 'stone', 2), 0.52, 0.86, { thick: 0.24, deep: 0.5, count: 7, tile: surface.rock,
        key: dye(b, 'gold', 1.8) });
      b.sheet((u, v) => {
        const x = (u - 0.5) * 1.04;
        return [x, v * (0.86 + sqrt(max(0, 0.27 - x * x))), 0.12];
      }, dye(b, 'cloth', 1.8), surface.wood, { sub: [8, 1], tone: (u) => 0.9 + 0.2 * (floor(u * 5) % 2) });
      for (const h of [0.34, 0.92]) bar(b, [-0.5, h, 0.15], [0.26, h, 0.15], 0.075, dye(b, 'iron', 1.8),
        plain);
      knob(b, dye(b, 'gold', 2.3), 0.34, 0.62, 0.22, 0.14);
      b.at(0, 1.02, 0.145, 0, () => pane(b, 0.26, 0.26, { light: dye(b, 'lamp', 2.1) }));
    });
    b.at(0.98, 1.72, 0.26, 0, () => {
      pole(b, [[-0.1, 0.05, -0.5, 0.045], [0, 0.12, -0.1, 0.035], [0, 0.02, 0.06, 0.025]],
        dye(b, 'iron', 1.6), { tile: plain, sides: 4 });
      b.at(0, 0.02, 0.06, 0, () => lantern(b, { size: 0.55 }));
    });
  });
  const sill = (a, y) => { const [x, z] = lean(y), r = wide(y, a) - 0.05;
    return [x + r * sin(a), y, z + r * cos(a), a]; };
  b.at(...sill(-0.42, 2.42),
    () => pane(b, 0.5, 0.62, { light: dye(b, 'lamp', 1.9), frame: dye(b, 'pale', 1.8), thick: 0.12 }));
  b.at(...sill(1.1, 2.7), () => pane(b, 0.4, 0.5,
    { light: dye(b, 'lamp', 1.9), frame: dye(b, 'pale', 1.8), thick: 0.11 }));
  // A crooked chimney made of a pot.
  b.at(1.05, high + 0.1, -0.7, 0, () => b.drum(dye(b, 'stone', 1.9), 0, 0,
    [[-0.5, 0.24], [0.72, 0.2], [0.74, 0.29], [0.94, 0.27], [0.95, 0.12], [0.7, 0.1]],
    { tile: surface.rock, sides: 8, across: 4 }), 1, 0, -0.12);
  b.smoke(1.18, high + 1.2, -0.7);
  for (const [a, y, s] of [[-1.3, 0.7, 0.9], [2.2, 1.1, 1.1], [-2.4, 1.9, 0.7]]) {
    // Shelves of tree fungus.
    const [x, z] = lean(y),
      r = wide(y, a);
    b.at(x + r * sin(a), y, z + r * cos(a), a, () => {
      for (let k = 0; k < 3; k++) lump(b, dye(b, 'accent', 1.8 + 0.3 * k), 0.12 * (k - 1), 0.24 * k, 0.08,
        0.66 * s - 0.1 * k, 0.12, 0.5 * s, { sides: 8, rows: 3 });
    });
  }
}

// A rowing boat, bow on +z. `sail` gives it a gull at the bow.
export function rowboat(b, { family = 'roof' } = {}) {
  const [l, w, h] = [1.95, 0.78, 0.74],
    beam = (t) => w * (t < 0 ? 1 - 0.32 * t * t : 1 - t ** 2.6) + 0.02,
    sheer = (t) => h + 0.22 * t * t + (t > 0 ? 0.24 * t ** 4 : 0),
    keel = (t) => 0.02 + (t > 0 ? 0.32 * t ** 4 : 0.08 * t * t),
    hull = (s, u, t, inn = 0) => [s * max(0.01, beam(t) - inn) * (0.4 + 0.6 * sin((u * PI) / 2) ** 0.8),
      mix(keel(t) + inn, sheer(t), u), t * (l - inn)];
  for (const s of [-1, 1]) {
    b.sheet((u, v) => hull(s, v, (2 * u - 1) * -s), dye(b, family, 2.1), surface.wood,
      { across: 3, sub: [3, 3], tone: (u, v) => 0.62 + 0.24 * (floor(v * 3.01) % 2) + 0.26 * v });
    b.sheet((u, v) => hull(s, v, (2 * u - 1) * s, 0.06), dye(b, 'pale', 1.3), surface.wood,
      { across: 3, sub: [3, 2], tone: (u, v) => 0.5 + 0.4 * v });
    b.sweep(Array.from({ length: 11 }, (_, k) => [...hull(s, 1.02, k / 5 - 1), 0.055]), dye(b, 'gold', 1.8),
      { tile: surface.wood, hint: [0, 1, 0] });
  }
  b.sheet((u, v) => { const p = hull(1, v, -1); return [p[0] * (1 - 2 * u), p[1], p[2]]; },
    dye(b, family, 1.7), surface.wood, { sub: [2, 3], both: true });
  for (const t of [-0.55, 0.12]) plank(b, [-beam(t) * 0.96, 0.52, t * l], [beam(t) * 0.96, 0.52, t * l], 0.28,
    0.07, dye(b, 'pale', 2.1, 3 + t));
  // A gull's head looks out over the bow.
  b.at(0, sheer(1) - 0.06, l - 0.05, 0, () => {
    b.sweep([[0, -0.1, 0.02, 0.09], [0, 0.18, 0.1, 0.075], [0, 0.38, 0.09, 0.085], [0, 0.5, 0.17, 0.09],
      [0, 0.5, 0.28, 0.05]], dye(b, 'linen', 2.5), { tile: plain, sides: 7 });
    b.sweep([[0, 0.49, 0.26, 0.05], [0, 0.45, 0.42, 0.035], [0, 0.38, 0.46, 0.01]], dye(b, 'gold', 2),
      { tile: plain, sides: 5 });
    for (const s of [-1, 1]) lump(b, dye(b, 'soot', 0.6), s * 0.075, 0.53, 0.21, 0.04, 0.05, 0.05,
      { sides: 5, rows: 2 });
  });
}
export function oar(b, { long = 2.5 } = {}) {
  pole(b, [[0, 0, 0, 0.035], [0, long * 0.7, 0, 0.032]], dye(b, 'pale', 2.1), { sides: 5 });
  b.box(dye(b, 'cloth', 1.9), 0, long * 0.68, 0, 0.13, long * 0.3, 0.04,
    { tile: surface.wood, cell: 2, top: [0.22, 0.03] });
}
// A landing stage that walks out into the water along +z. `level` is the water, told by the yard.
export function jetty(b, { long = 5.2, wide = 1.5, up = 0.5, broken = [6] } = {}) {
  const top = (b.level ?? 0) + up,
    count = round(long / 0.36);
  for (let k = 0; k < count; k++) {
    if (broken.includes(k)) continue;
    const z = (k + 0.5) * (long / count),
      off = 0.07 * sin(k * 5);
    plank(b, [-wide / 2 + off, top + 0.02 * sin(k * 3), z],
      [wide / 2 + off, top + 0.02 * cos(k * 2), z + 0.03 * sin(k)], 0.31, 0.08,
      dye(b, 'weathered', 1.9 + 0.3 * sin(k * 2.7), k + 1), k);
  }
  for (const s of [-1, 1]) {
    bar(b, [s * wide * 0.42, top - 0.12, 0], [s * wide * 0.42, top - 0.12, long], 0.13, dye(b, 'wood', 1.4));
    for (let k = 0; k < 3; k++) {
      const z = 0.4 + (k * (long - 0.7)) / 2,
        high = k === 2 ? 0.95 : 0.34 + 0.12 * s;
      pole(b, [[s * (wide / 2 + 0.05), -1.6, z, 0.13], [s * (wide / 2 + 0.1), top + high, z, 0.115]],
        dye(b, 'bark', 1.8, k + s + 2), { tile: surface.bark, sides: 7 });
      b.drum(dye(b, 'rope', 2), s * (wide / 2 + 0.1), z,
        [[top + high * 0.4, 0.15], [top + high * 0.4 + 0.18, 0.15]],
        { tile: surface.hair, sides: 7, across: 3 });
      if (b.cold) turf(b, s * (wide / 2 + 0.1), top + high, z, 0.32, 0.16);
    }
  }
}
