// The Drowned Bell: the tower of a city that the fen has swallowed. 80 m stand above the water, and in the
// open belfry hangs a bell as large as a house. It leans, and it is said to ring before a flood. y = 0 is the
// water. The landing with the boat lies on the side of +z.
import { shade } from '../palette.js';
import { abs, arch, bar, cos, glow, knob, lump, max, min, mix, pane, PI, plain, ring, sin, smooth,
  surface, tau } from './kit.js';

const land = 'mistfen';
const shaft = 24,
  loft = 55,
  lean = [0.04, 0.12];
const half = (y) => mix(10.4, 9, smooth(y, -8, shaft));

// One face of the tower is drawn at +z and turned four times.
const faces = (b, fn) => {
  for (let k = 0; k < 4; k++) b.at(0, 0, 0, (k * PI) / 2, () => fn(k));
};
// A pointed arch: how high it stands at x, for half width w, springing at height h.
const pointed = (x, w, h) => h + Math.sqrt(max(0, (1.7 * w) ** 2 - (abs(x) + 0.7 * w) ** 2));

const stone = shade(land, 'stone', 2.2),
  pale = shade(land, 'stone', 2.8),
  wet = shade(land, 'moss', 0.7),
  copper = shade('made', 'patina', 2),
  gold = shade('made', 'gold', 1.9);
// Wet and dark at the foot, and dark again under the cornice.
const stain = (y) => mix(0.5, 1.04, smooth(y, 1, 15)) * mix(0.62, 1, smooth(shaft - y, 0, 6));
export function* bell(b, fine = true) {
  // The tower leans, the drowned street round it does not.
  for (const part of [walls, piers, greatBell, spire]) {
    b.at(0, 0, 0, 0, () => part(b, fine), 1, lean[0], lean[1]);
    yield;
  }
  city(b, fine);
}
function walls(b, fine) {
  const ghost = shade(land, 'lamp', 2.2);
  faces(b, (k) => {
    // The shaft, with a green hem where the water has stood higher.
    for (const [y0, y1, dye] of [[-9, 0.8, wet], [0.8, 4, shade(land, 'moss', 1.3)], [4, 14, stone],
      [14, shaft, stone]])
      b.sheet((u, v) => {
        const y = mix(y0, y1, v),
          w = half(y);
        return [mix(-w, w, u), y, w];
      }, dye, y1 < 5 ? surface.rock : surface.wall,
        { across: fine ? 3 : 1, rise: y1 - y0 > 9 && fine ? 2 : 1, tone: (u, v) => stain(mix(y0, y1, v)) });
    // Blind windows, tall and narrow. Something pale and green still burns behind them.
    if (fine || !(k % 2))
      b.at(0, 8.4, half(8.4) + 0.12, 0, () => {
        if (fine) arch(b, pale, 1.9, 7, { thick: 0.9, deep: 1.5, count: 7, legs: true });
        pane(b, 3.8, 8.8, { light: ghost, frame: fine ? shade('made', 'iron', 1.2) : 0, thick: 0.4 });
      }, 1, -0.04);
    belfry(b, fine);
  });
}
function piers(b, fine) {
  // Corner piers climb the whole height and end in spires of copper.
  for (let k = 0; k < 4; k++)
    b.at(0, 0, 0, (k * PI) / 2 + PI / 4, () => {
      const out = (y) => half(min(y, shaft)) * 1.41 - 0.7;
      const steps = [[-9, 2.6], [3, 2.5], [3.4, 2.1], [16, 2], [16.6, 1.75], [shaft, 1.7],
        [loft + 1, 1.45]];
      if (!fine) steps[4][0] = -9;
      for (let i = fine ? 0 : 4; i + 1 < steps.length; i++) {
        const [y0, r0] = steps[i],
          [y1, r1] = steps[i + 1];
        b.sheet((u, v) => {
          const [y, a] = [mix(y0, y1, v), u * tau],
            r = mix(r0, r1, v);
          return [r * sin(a), y, out(y) + r * cos(a)];
        }, y1 < 4 ? wet : pale, surface.wall, { across: 2, rise: y1 - y0 > 12 && fine ? 2 : 1,
          sub: [fine ? 4 : 3, 1], flat: true, tone: (u, v) => stain(mix(y0, y1, v)) });
      }
      const z = out(shaft),
        // The spire over the landing has fallen. It lies in the water.
        whole = k !== 3;
      b.at(0, loft + 1, z, 0, () => {
        if (fine) b.drum(pale, 0, 0, [[-0.4, 2.3], [0.9, 2.3], [1.1, 1.8]],
          { tile: surface.wall, sides: 8 });
        if (whole) b.drum(copper, 0, 0, [[1, 2], [4.4, 1.15], [11.5, 0.12]],
          { tile: surface.roof, sides: fine ? 8 : 4, flat: true });
        if (whole && fine) knob(b, gold, 0, 12, 0, 1.3);
        else if (fine) for (const [x, h] of [[-0.7, 2.6], [0.8, 3.6]]) bar(b, [x, 0.8, 0],
          [x * 1.5, h, 0.3], 0.5, shade(land, 'wood', 1));
      });
    });
}
// One open side: two pointed bays would hide the bell, so there is one, as wide as the wall allows.
function belfry(b, fine) {
  const w = 7.2,
    spring = shaft + 16,
    front = half(shaft) + 0.2,
    full = half(shaft);
  b.box(pale, 0, shaft - 0.9, front - 0.7, full * 2, 1.9, 2.4,
    { tile: surface.wall, cell: fine ? 5 : 30, lid: fine });
  const deep = fine ? 2 : 0.01;
  for (const z of fine ? [0, -deep] : [0]) {
    b.sheet((u, v) => {
      const x = mix(-w, w, u);
      return [x, mix(pointed(x, w, spring), loft, v), front - 0.4 + z];
    }, stone, surface.wall, { across: 2, sub: [fine ? 5 : 3, 1], flip: z < 0, both: !fine,
      tone: (u, v) => 0.7 + 0.25 * v });
    for (const s of [-1, 1])
      b.sheet((u, v) => [s * mix(w, full, s > 0 ? u : 1 - u), mix(shaft + 1, loft, v), front - 0.4 + z],
        stone, surface.wall, { rise: fine ? 4 : 2, flip: z < 0, both: !fine, crop: [0.2, 0.36, 0.5, 0.9] });
  }
  if (fine) {
    for (const s of [-1, 1])
      b.sheet((u, v) => [s * w, mix(shaft + 1, spring, v), front - 0.4 - deep * (s > 0 ? 1 - u : u)], stone,
        surface.wall, { rise: 2, flip: true, tone: () => 0.6 });
    b.sheet((u, v) => {
      const x = mix(-w, w, u);
      return [x, pointed(x, w, spring), front - 0.4 - deep * (1 - v)];
    }, stone, surface.wall, { across: 2, sub: [5, 1], tone: () => 0.55 });
    // A raised rib follows the arch, with a gilded leaf at its point.
    const rib = Array.from({ length: 11 }, (_, i) => mix(-w, w, i / 10));
    b.sweep([[-w, shaft + 1, front, 0.42], ...rib.map((x) => [x, pointed(x, w, spring) + 0.1, front, 0.42]),
      [w, shaft + 1, front, 0.42]], pale, { tile: surface.wall });
    knob(b, gold, 0, pointed(0, w, spring) + 1.7, front + 0.3, 2.2);
  }
  b.box(pale, 0, loft - 0.4, front - 1, full * 2 + 0.8, 1.6, 3,
    { tile: surface.wall, cell: fine ? 5 : 30, lid: fine });
  if (fine) for (let i = -2; i <= 2; i++) b.box(pale, i * 3, loft + 1.2, front - 0.5, 1.7, 1.7, 1.2,
    { tile: surface.wall, cell: 3 });
}
function greatBell(b, fine) {
  const beam = shade(land, 'wood', 1),
    iron = shade('made', 'iron', 1.6),
    y = shaft + 5.6,
    sides = fine ? 24 : 10;
  bar(b, [-9, y + 18, 0], [9, y + 18, 0], 1.9, beam);
  if (fine) bar(b, [0, y + 19.2, -9], [0, y + 19.2, 9], 1.7, beam);
  // It hangs a little askew, as if it had only just stopped.
  b.at(0, y + 17.2, 0, 0.3, () => {
    const shape = [[-14, 5.7], [-13.2, 5.5], [-11, 4.5], [-7.4, 3.6], [-3.6, 3.15], [-1.8, 2.7], [-0.7, 1.5],
      [-0.4, 0.1]],
      bronze = shade('made', 'patina', 2.5);
    b.drum(bronze, 0, 0, shape, { tile: fine ? surface.leather : plain, sides, crop: [0.1, 0.1, 0.9, 0.9],
      tone: (u, v) => 0.85 + 0.3 * sin(u * tau * 2) });
    b.drum(shade('made', 'soot', 1.4), 0, 0,
      [[-14, 5.7], [-13.9, 5.2], [-7, 3.3], [-2, 2.2]].map(([h, r]) => [h, r]),
      { tile: plain, sides, tone: () => 0.8 });
    for (const [h, r, high] of !fine ? [[-13.4, 5.75, 0.9]] : [[-13.4, 5.75, 0.9], [-11.3, 4.72, 0.45],
      [-3.9, 3.35, 0.5], [-2.2, 3, 0.35]])
      b.drum(gold, 0, 0, [[h, r - 0.3], [h + 0.05, r], [h + high, r - 0.12], [h + high + 0.05, r - 0.45]],
        { tile: fine ? surface.gold : plain, sides, tone: fine ? undefined : () => 0.75 });
    if (fine) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * tau;
        b.sweep([[4.35 * sin(a), -10.2, 4.35 * cos(a), 0.2], [3.9 * sin(a), -7.4, 3.9 * cos(a), 0.36],
          [3.6 * sin(a), -5, 3.6 * cos(a), 0.05]], gold, { tile: surface.gold });
      }
      b.sweep([[0, -1, 0, 0.2], [0.8, -13.4, 0.4, 0.3]], iron, { tile: surface.armor });
    }
    lump(b, iron, 0.9, -14.6, 0.4, 2.3, 2.6, 2.3, { sides: 7, rows: 4 });
  }, 1.2, 0.1, -0.12);
}
// The great roof has lost its skin on two of eight sides, and one sees the ribs.
function spire(b, fine) {
  const foot = 9.8,
    tip = 80,
    at = (y, a) => {
      const t = (y - loft - 1) / (tip - loft - 1),
        r = foot * ((1 - t) ** 1.25 * 0.82 + 0.18 * (1 - t)) + 0.12;
      return [r * sin(a) + 1.6 * t * t, y, r * cos(a)];
    };
  for (let k = 0; k < 8; k++) {
    const [a, q] = [(k / 8) * tau, ((k + 1) / 8) * tau],
      bare = k === 1 || k === 4;
    const slope = (from, to) => (u, v) => {
      const y = mix(from, to, v),
        [p, s] = [at(y, a), at(y, q)];
      return p.map((c, i) => mix(c, s[i], u));
    };
    if (!bare) b.sheet(slope(loft + 1, tip), copper, surface.roof,
      { rise: fine ? 4 : 2, sub: [1, fine ? 2 : 1], both: true, tone: (u, v, t) => 1.1 - 0.35 * t });
    else if (fine) b.sheet(slope(loft + 1, loft + 6), copper, surface.roof,
      { rise: 1, both: true, tone: (u, v) => 0.9 - 0.4 * v });
    b.sweep([0, 0.33, 0.7, 1].map((t) => [...at(mix(loft + 1, tip, t), a), mix(0.5, 0.2, t)]),
      bare || k === 2 || k === 5 ? shade(land, 'wood', 1.1) : gold,
      { tile: bare || k === 2 || k === 5 ? surface.wood : fine ? surface.gold : plain });
    if (bare && fine) for (const t of [0.32, 0.5, 0.7]) bar(b, at(mix(loft + 1, tip, t), a),
      at(mix(loft + 1, tip, t), q), 0.4, shade(land, 'wood', 1.3));
  }
  // A moon of gold on the tip, bent by the same storm.
  b.at(1.6, tip, 0, 0.6, () => {
    knob(b, gold, 0, 0.3, 0, 1.6, fine ? surface.gold : plain);
    const n = fine ? 8 : 4;
    b.sweep(Array.from({ length: n + 1 }, (_, i) => {
      const a = -2.2 + (4.4 * i) / n;
      return [2 * sin(a), 3.3 - 2 * cos(a), 0, 0.03 + 0.42 * sin((PI * i) / n)];
    }), gold, { tile: fine ? surface.gold : plain });
  }, 1, 0, -0.18);
}
// What else looks out of the water: two roofs, a row of arches that leads nowhere, the landing and a boat.
function city(b, fine) {
  const roof = (x, z, yaw, long, wide, tall, sink) =>
    b.at(x, -sink, z, yaw, () => {
      for (const s of [-1, 1])
        b.sheet((u, v) => [s * mix(wide, 0, v), mix(0, tall, v), mix(-long, long, s > 0 ? 1 - u : u)], copper,
          surface.roof, { across: fine ? 3 : 1, rise: fine ? 2 : 1, sub: [2, 1], both: true,
          tone: (u, v) => 0.55 + 0.5 * v });
      for (const s of [-1, 1])
        b.sheet((u, v) => [mix(-wide, wide, u) * (1 - v), tall * v, s * long * 0.94],
          shade(land, 'wall', 1.6), surface.plaster, { flip: s < 0, both: true });
      b.sweep([[0, tall + 0.1, -long - 0.4, 0.4], [0, tall + 0.1, long + 0.4, 0.4]], shade(land, 'wood', 1),
        { tile: surface.wood });
    }, 1, 0.1, 0.12 * (x > 0 ? 1 : -1));
  roof(26, -9, 0.7, 8, 6, 8.5, 2.6);
  if (fine) roof(-24, -17, -0.5, 6.5, 5, 7, 3.4);
  for (const [i, whole] of [[0, 1], [1, 1], [2, 0], [3, 1]]) {
    const x = -17 - i * 9.4;
    b.at(x, 0, 6 + i * 1.7, 0.18, () => {
      if (whole && fine) arch(b, stone, 3, 1.2, { thick: 1.5, deep: 3, count: 9, legs: false });
      else if (whole) b.sweep([0, 1, 2, 3, 4].map((k) => [-3.8 * cos((k * PI) / 4),
        1 + 3.8 * sin((k * PI) / 4), 0, 0.8]), stone, { tile: surface.wall });
      b.box(stone, 4.7, -7, 0, 2.8, whole ? 9.8 : 8.6, 3.2,
        { tile: surface.wall, cell: fine ? 4 : 20, top: [2.4, 2.8] });
      if (whole) b.box(pale, 0, 5.5, 0, 8.6, 1.1, 3.4, { tile: surface.wall, cell: fine ? 4 : 20 });
    }, 1, 0, 0.03 * (i % 2 ? 1 : -1));
  }
  if (!fine) return;
  // The landing: rubble of the fallen spire, steps, a pale lamp on a post, and one warm one in the boat.
  for (const [x, z, s, a] of [[-6, 13.5, 4.2, 0.3], [7.6, 13, 5, 1.2], [12, 9.8, 3, 2], [-11.5, 11, 3.4, 2.8],
    [11.4, 17.5, 2.4, 0.9]])
    b.rock(x, s * 0.02 - 0.2, z, s * 1.4, s, s * 1.1, a, stone, true);
  for (let i = 0; i < 5; i++) b.box(pale, 0, -1.6 + i * 0.36, 15.6 - i * 1.15, 8.6 - i * 0.4, 1.5, 2.2,
    { tile: surface.wall, cell: 3 });
  b.at(-13.5, -2.4, 19, 0.6, () => {
    b.drum(copper, 0, 0, [[0, 2.6], [4.6, 1.4], [13, 0.12]], { tile: surface.roof, sides: 8, flat: true });
    knob(b, gold, 0, 13.4, 0, 1.4);
  }, 1, 0.75, 0.5);
  b.at(0, 0.1, 9.3, 0, () => {
    arch(b, pale, 1.9, 3.2, { thick: 0.9, deep: 1.6, count: 9, key: gold });
    b.sheet((u, v) => [mix(-1.9, 1.9, u), mix(0, 5, v), 0.25], shade('made', 'soot', 0.9), plain,
      { tone: (u, v) => 0.6 + 0.4 * v });
  }, 1, 0, 0);
  for (const [x, z, tint, high] of [[-3.6, 14.4, 'lamp', 4.2], [5.2, 15.4, 'lamp', 4.6]]) {
    bar(b, [x, -1.5, z], [x + 0.2, high, z], 0.36, shade(land, 'wood', 1.3));
    b.box(shade(land, tint, 2.4), x + 0.2, high, z, 0.7, 1, 0.7, { tile: glow });
    b.drum(shade('made', 'iron', 1.3), x + 0.2, z, [[high + 1, 0.8], [high + 1.7, 0.08]],
      { tile: plain, sides: 5 });
    b.light(x + 0.2, high + 0.5, z, shade(land, tint, 1.5));
  }
  boat(b, 3.2, 20.4);
  // Ropes of weed hang where bell ringers once pulled, and lilies ring the walls.
  for (let i = 0; i < 9; i++) {
    const a = i * 0.7 + 0.3,
      r = 7.2 + (i % 3) * 0.3,
      [x, z] = [r * sin(a), r * cos(a)];
    b.sweep([[x, shaft + 1, z, 0.16], [x * 1.26, shaft - 1.5, z * 1.26, 0.22],
      [x * 1.27, shaft - 8 - (i % 4) * 3, z * 1.27, 0.03]], shade(land, 'leaf', 1 + (i % 3) * 0.5),
      { tile: plain, sides: 3 });
  }
  for (let i = 0; i < 30; i++) {
    const a = i * 2.4,
      r = 15 + (i % 7) * 3.1,
      s = 1 + 0.6 * abs(sin(i * 1.9)),
      [x, z] = [r * sin(a) * 1.2, r * cos(a)];
    b.sheet((u, v) => {
      const q = 0.35 + u * 5.6 + a;
      return [x + s * v * sin(q), 0.07 + 0.05 * v, z + s * v * cos(q)];
    }, shade(land, 'leaf', 1.6 + (i % 3) * 0.4, i), plain, { sub: [6, 1], tone: (u, v) => 0.75 + 0.35 * v });
    if (i % 4 === 0) lump(b, shade(land, 'accent', 2.2), x, 0.35, z, 0.8, 0.7, 0.8, { sides: 6, rows: 3 });
  }
}
function boat(b, x, z) {
  const oak = shade(land, 'wood', 1.5);
  b.at(x, 0.1, z, 1.2, () => {
    for (const s of [-1, 1])
      b.sheet((u, v) => {
        const w = 1.15 * sin(PI * mix(0.04, 0.96, u)) ** 0.6;
        return [s * w * (0.55 + 0.45 * v), mix(-0.3, 0.62 + 0.9 * abs(2 * u - 1) ** 3, v), mix(-3.1, 3.1, u)];
      }, oak, surface.wood, { across: 2, sub: [3, 1], both: true, tone: (u, v) => 0.7 + 0.4 * v });
    b.sheet((u, v) => [mix(-0.8, 0.8, u), 0.06, mix(2.5, -2.5, v)], shade(land, 'wood', 1), surface.wood,
      { rise: 2 });
    for (const q of [-1.1, 1.2]) b.box(shade('made', 'pale', 1.5), 0, 0.35, q, 2, 0.12, 0.6,
      { tile: surface.wood });
    bar(b, [0, 0.2, -2.7], [0, 2.6, -3], 0.14, oak);
    b.box(shade('made', 'lamp', 2.4), 0, 2.1, -2.62, 0.34, 0.5, 0.34, { tile: glow });
    b.light(0, 2.3, -2.6, shade('made', 'lamp', 1.4));
  });
}

export const bellShape = {
  name: 'The Drowned Bell', kind: 'bell', high: 80, r: 48, water: true,
  solids: [[0, 0, 11.5, -9, 56], [26, -9, 7, -4, 6], [-24, -17, 6, -4, 4], [-6, 13.5, 2.4, -4, 2],
    [7.6, 13, 2.8, -4, 2], [-10, 22, 2.4, -4, 3]],
  worn: [],
  look: [0, 40, 0],
};
