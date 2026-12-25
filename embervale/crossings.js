// Bridges that carry the roads over the streams. relief.js says where they lie and how their decks are
// humped, so what is drawn here is exactly what the hero walks on.
import { bridges, deckAt } from './relief.js';
import { Yard, ink } from './masonry.js';
import { finished } from './handover.js';
import { palettes } from './joinery.js';
import { surface } from './paint.js';
import { random } from './realm.js';

const { sin, cos, sqrt, abs, max, PI } = Math;

// Dressed stone with a true arch over the water and a parapet of coping stones.
function stoneArch(y, b, c, deck, land) {
  const half = b.length / 2,
    side = b.width / 2 + 0.16,
    snowy = b.zone === 5,
    trim = snowy ? 0xa9b6cc : 0xb7aca0;
  const along = (t) => (t - 0.5) * b.length;
  const floor = (u, v) => [along(v), deck(v) + 0.03, (u - 0.5) * (b.width + 0.1)];
  y.sheet(floor, snowy ? 0xb4c0d2 : 0xb0a493, surface.road, {
    across: 2,
    rise: 6,
    sub: [1, 2],
    crop: [0.02, 0.02, 0.98, 0.98],
  });
  // The arch springs from below the water and leaves room for the stream.
  const reach = 0.66,
    foot = land(0, 0) - 0.5,
    crown = deck(0.5) - 0.42;
  const arch = (t) => {
    const l = abs(2 * t - 1) / reach;
    return l >= 1 ? foot : foot + (crown - foot) * sqrt(1 - l * l);
  };
  for (const s of [-1, 1]) {
    y.sheet(
      (u, v) => {
        const t = s > 0 ? u : 1 - u,
          low = Math.min(arch(t), deck(t) - 0.2);
        return [along(t), low + (deck(t) + 0.12 - low) * v, s * side];
      },
      c.stone,
      surface.wall,
      { across: 8, sub: [4, 1], rise: 1 },
    );
    // Wedge stones around the arch stand a little proud of the wall.
    for (let k = 0; k < 11; k++) {
      const a = ((k + 0.5) / 11) * PI,
        x = -cos(a) * (half * reach + 0.12),
        h = foot + (crown - foot + 0.16) * sin(a);
      if (h > land(0, 0) + 0.2)
        y.part('beam', trim, x, h, s * (side + 0.04), 0.34, 0.62, 0.26, 0, 0, a - PI / 2, surface.wall);
    }
    const wall = (t) => deck(t) + 0.66 + 0.1 * abs(2 * t - 1) ** 3;
    for (const face of [1, -1])
      y.sheet(
        (u, v) => {
          const t = s * face > 0 ? u : 1 - u;
          return [along(t), deck(t) + 0.02 + (wall(t) - deck(t)) * v, s * (side + face * 0.13)];
        },
        c.stone,
        surface.wall,
        { across: 6, sub: [2, 1] },
      );
    const coping = [];
    for (let k = 0; k <= 12; k++) coping.push([along(k / 12), wall(k / 12) + 0.03, s * side, 0.19]);
    y.sweep(coping, trim, { tile: surface.rock, squash: 0.62, hint: [0, 1, 0] });
    for (const e of [0, 1]) {
      const x = along(e) + (e ? 0.25 : -0.25),
        low = land(x, s * side) - 0.8,
        top = deck(e) + 1.12;
      y.box(c.stone, x, low, s * side, 0.78, top - low, 0.78, { tile: surface.wall, top: [0.66, 0.66] });
      y.part('eaves', trim, x, top + 0.17, s * side, 0.92, 0.36, 0.92, 0, 0, 0, surface.rock);
      y.rock(x + (e ? 0.7 : -0.7), low + 0.75, s * (side + 0.7), 1.3, 1, 1.1, e + s, c.stone);
    }
  }
}
// A bridge of split logs on trestles, with rope-bound rails.
function timberSpan(y, b, c, deck, land) {
  const rand = random(b.x),
    side = b.width / 2 + 0.1,
    along = (t) => (t - 0.5) * b.length,
    planks = Math.round(b.length / 0.36);
  for (let k = 0; k < planks; k++) {
    const t = (k + 0.5) / planks,
      tilt = (deck(Math.min(1, t + 0.05)) - deck(max(0, t - 0.05))) / (0.1 * b.length);
    y.part(
      'beam',
      k % 3 ? 0x9b6a3d : 0x86592f,
      along(t),
      deck(t) - 0.04,
      (rand() - 0.5) * 0.12,
      b.length / planks - 0.025,
      0.13,
      b.width + 0.42 + rand() * 0.16,
      (rand() - 0.5) * 0.014,
      0,
      Math.atan(tilt),
      surface.wood,
    );
  }
  for (const s of [-1, 1]) {
    const beam = [],
      rail = [];
    for (let k = 0; k <= 10; k++) {
      beam.push([along(k / 10), deck(k / 10) - 0.27, s * (side - 0.3), 0.15]);
      rail.push([along(k / 10), deck(k / 10) + 0.98, s * side, 0.075]);
    }
    y.sweep(beam, c.wood, { tile: surface.wood, hint: [0, 1, 0] });
    y.sweep(rail, 0x8a5f38, { tile: surface.bark, sides: 7, hint: [0, 1, 0] });
    const posts = 6;
    for (let k = 0; k <= posts; k++) {
      const t = k / posts,
        x = along(t),
        end = k === 0 || k === posts,
        wide = end ? 0.3 : 0.2,
        top = deck(t) + (end ? 1.35 : 1.08);
      y.strut(
        [x, Math.min(deck(t) - 0.5, land(x, s * side) - 0.3), s * side],
        [x, top, s * side],
        wide,
        wide,
        c.wood,
      );
      if (end) y.part('eaves', 0x6b4327, x, top + 0.09, s * side, 0.42, 0.24, 0.42, 0, 0.78, 0, surface.wood);
      // Cord holds the rail to its posts.
      y.part('column', 0xc7a56a, x, deck(t) + 0.96, s * side, 0.27, 0.16, 0.27, 0, 0, 0, surface.thatch);
      if (k < posts) {
        const q = (k + 1) / posts;
        y.strut([x, deck(t) + 0.16, s * side], [along(q), deck(q) + 0.86, s * side], 0.09, 0.09, 0x7a5230);
      }
    }
  }
  for (const t of [0.24, 0.76]) {
    const x = along(t);
    for (const s of [-1, 1])
      y.strut(
        [x, land(x, 0) - 0.6, s * (side + 0.35)],
        [x, deck(t) - 0.2, s * (side - 0.4)],
        0.26,
        0.26,
        c.wood,
      );
    y.strut([x, deck(t) - 0.34, -side - 0.1], [x, deck(t) - 0.34, side + 0.1], 0.24, 0.24, c.wood);
  }
}

// One yard for each bridge, measured from its middle at height 0 and turned so that the road runs along x.
export function crossings(height, material, addPiece) {
  bridges.forEach((b, i) => {
    const y = new Yard(700 + i),
      { from, to } = height.decks[i],
      turned = b.along === 'z',
      land = (x, z) => (turned ? height.land(b.x - z, b.z + x) : height.land(b.x + x, b.z + z)),
      deck = (t) => deckAt(b, from, to, t);
    y.at(b.x, 0, b.z, turned ? -PI / 2 : 0, () =>
      (b.wood ? timberSpan : stoneArch)(y, b, palettes[b.zone], deck, land),
    );
    addPiece(finished(y, material));
  });
}
