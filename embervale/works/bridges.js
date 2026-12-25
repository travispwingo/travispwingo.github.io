// The bridges of the open country. roads.js says where one lies and land/marks.js how the ground runs below
// it; here it is built: stone with true arches and lanterns on its corners, or timber on trestles where a
// land has more wood than masons. The frame lies along the way over it, x from -long/2 to long/2, and height 0
// is the level of the water.
import { shade } from '../palette.js';
import { abs, atan2, bar, cos, crag, floor, knob, max, min, mix, PI, plain, round, sin, smooth, sqrt,
    surface } from './kit.js';
import { lantern } from './things.js';

// Where the carpenters build and not the masons.
const timbered = ['wolfpine', 'mistfen', 'oldwood', 'gullmark', 'frost', 'tawnyreach'];
// A post of 20 cm or a swag of ivy is nothing seen from 300 metres; the arch and its railing are.
export function* bridge(b, card) {
  // `rise(t)`, 0 to 1 along the way, is the height of the deck.
  const { long, wide, bed, water, land, rise } = card,
    half = wide + 0.35,
    deck = (x) => rise(x / long + 0.5) - water,
    rows = 3,
    many = bed.length / rows,
    // Height of the ground below, in the frame of the bridge. `side` -1, 0 or 1 is a railing or the middle.
    ground = (x, side) => {
      const p = min(many - 1.001, max(0, ((x / long + 0.6) / 1.2) * (many - 1))),
        i = floor(p),
        o = (side + 1) * many;
      return mix(bed[o + i], bed[o + i + 1], p - i) - water;
    };
  const tall = deck(0) - ground(0, 0);
  yield* (timbered.includes(land) && tall < 14 ? timber : stone)(b, { ...card, half, deck, ground });
}

function* stone(b, { long, half, deck, ground, land, id }) {
  const wall = shade(land, 'wall', 1.7),
    trim = shade(land, 'wall', 2.6),
    dark = shade(land, 'rock', 1.3),
    gold = shade('made', 'gold', 2),
    roof = shade(land, 'roof', 1.7),
    moss = shade(land, 'moss', 1.6),
    // Arches of ten to sixteen metres, an odd number wherever that looks at ease.
    bays = max(1, round(long / (long > 30 ? 13 : 17))),
    pier = 1.7,
    side = half + 0.12,
    bay = (long - pier) / bays,
    joint = (k) => -long / 2 + pier / 2 + bay * k;
  // Cobbles, a little proud of the road that leads on to them.
  const lanes = 2,
    rows = max(3, round(long / 3));
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < lanes; i++) {
      // Every field of stones is laid another way round, or the eye would find the pattern.
      const [p, q, r, t] = [0.02, 0.02, 0.98, 0.98],
        crop = [[p, q, r, t], [r, q, p, t], [p, t, r, q], [r, t, p, q]][(j * 5 + i * 3 + id + (j >> 1)) % 4];
      b.sheet((u, v) => {
        const x = mix(-long / 2 - 1.2, long / 2 + 1.2, (j + v) / rows),
          a = (i + u) / lanes;
        return [x, deck(min(long / 2, max(-long / 2, x))) + 0.03 + 0.07 * sin(PI * a)
          - 0.25 * smooth(abs(x), long / 2 + 0.2, long / 2 + 1.2), mix(-half, half, a)];
      }, shade(land, 'wall', 2), surface.road, { sub: [2, 2], crop,
        tone: (u) => 0.84 + 0.2 * sin((PI * (i + u)) / lanes) });
    }
  const curve = (k) => {
    // One arch: a half circle where there is height for it, else a flat bow that springs from the water.
    const [x0, x1] = [joint(k) + pier / 2, joint(k + 1) - pier / 2],
      crown = min(deck(x0), deck((x0 + x1) / 2), deck(x1)) - 0.62,
      half_ = (x1 - x0) / 2,
      rise = min(half_, max(0.9, crown + 0.5)),
      spring = crown - rise;
    return { x0, x1, crown, rise, spring, at: (t) => {
      const c = 2 * t - 1;
      return spring + rise * sqrt(max(0, 1 - c * c));
    } };
  };
  for (let k = 0; k < bays; k++) {
    const { x0, x1, spring, at } = curve(k),
      // Steps crowd at the springing, where a bow is steepest.
      ease = (u) => (1 - cos(PI * u)) / 2;
    for (const s of [-1, 1]) {
      b.sheet((u, v) => {
        const t = ease(s > 0 ? u : 1 - u),
          x = mix(x0, x1, t),
          low = at(t);
        return [x, mix(low, deck(x) + 0.05, v), s * side];
      }, wall, surface.wall, { across: max(2, round(bay / 2.6)), sub: [3, 1],
        tone: (u, v) => 0.8 + 0.24 * v });
      // Wedge stones stand a little proud of the wall, and the last one, at the crown, is gilded.
      const stones = max(7, round(bay / 1.15) | 1);
      for (let i = 0; i < stones; i++) {
        const [a0, a1] = [(i + 0.04) / stones, (i + 0.96) / stones],
          key = i === (stones - 1) / 2,
          ring = (t, out) => {
            const a = PI * t,
              r = (x1 - x0) / 2,
              c = [-cos(a), sin(a)];
            return [(x0 + x1) / 2 + c[0] * (r + out * 0.9), spring + c[1] * ((x1 && at(0.5) - spring) + out)];
          },
          out = key ? 0.92 : 0.62,
          z = s * (side + (key ? 0.2 : 0.1));
        b.sheet((u, v) => [...ring(mix(a0, a1, s > 0 ? u : 1 - u), mix(-0.02, out, v)), z], key ? trim : trim,
          surface.wall, { tone: () => (key ? 1.12 : 0.88 + 0.16 * (i % 2)) });
        b.sheet((u, v) => {
          const [x, y] = ring(mix(a0, a1, s > 0 ? u : 1 - u), out);
          return [x, y, mix(z, z - s * 0.24, v)];
        }, trim, surface.wall, { tone: () => 1.15 });
        if (key) b.at(ring(0.5, 0.4)[0], ring(0.5, 0.4)[1], z + s * 0.05, s > 0 ? 0 : PI, () =>
          b.sheet((u, v) => {
            const a = u * PI * 2;
            return [0.27 * sin(a) * v, 0.34 * cos(a) * v, 0.1 * (1 - v)];
          }, gold, surface.gold, { sub: [6, 1], flip: false }));
      }
    }
    // The vault, dark below.
    b.sheet((u, v) => {
      const t = ease(1 - v);
      return [mix(x0, x1, t), at(t), mix(-side, side, u)];
    }, dark, surface.wall, { across: 2, rise: max(3, round(bay / 3)), sub: [1, 2], tone: () => 0.6 });
    yield;
  }
  // Piers. Those in the water have a sharp nose against the stream, and grow up into a bay of the railing.
  for (let k = 0; k <= bays; k++) {
    const x = joint(k),
      end = k === 0 || k === bays,
      spring = curve(min(k, bays - 1)).spring,
      foot = min(ground(x, -1), ground(x, 0), ground(x, 1), end ? 1e9 : -0.4) - 0.9,
      top = deck(x);
    b.box(wall, x, foot, 0, pier + 0.02, top - foot - 0.05, side * 2, { tile: surface.wall, cell: 2.2,
      lid: false, tone: (u, v) => 0.62 + 0.36 * v });
    for (const s of [-1, 1]) {
      const nose = end ? 0.5 : 1.35,
        high = end ? top - 0.1 : max(1.1, min(spring + 1.2, top - 1.4));
      // The nose: two faces that meet, under a little roof of slabs.
      for (const q of [-1, 1])
        b.sheet((u, v) => [x + q * (pier / 2 + 0.06) * (1 - (q > 0 ? u : 1 - u)), mix(foot, high, v),
          s * (side + nose * (q > 0 ? u : 1 - u))], wall, surface.wall,
        { rise: max(1, round((high - foot) / 2)), flip: s < 0, tone: (u, v) => 0.62 + 0.4 * v });
      if (!end)
        for (const q of [-1, 1])
          b.sheet((u, v) => [x + q * (pier / 2 + 0.16) * (1 - (q > 0 ? u : 1 - u)) * (1 - v),
            high + 0.95 * v, s * (side + (nose + 0.12) * (q > 0 ? u : 1 - u) * (1 - v))], trim, surface.wall,
          { flip: s < 0, tone: () => 1.12 });
      if (end) continue;
      // Above it the railing steps out, and there one can wait and look down.
      b.box(trim, x, top - 0.1, s * (side + 0.1), 1.05, 1.32, 0.62, { tile: surface.wall, tone: (u, v) =>
        0.85 + 0.2 * v });
      b.box(roof, x, top + 1.22, s * (side + 0.1), 1.28, 0.42, 0.84,
        { tile: surface.roof ?? surface.wall, top: [0.3, 0.1], lid: false });
      knob(b, gold, x, top + 1.72, s * (side + 0.1), 0.24);
    }
  }
  yield;
  // The railing: a low wall under a round coping, higher towards the ends.
  const wallTop = (x) => deck(x) + 0.72 + 0.18 * smooth(abs(x), long / 2 - 3, long / 2);
  for (const s of [-1, 1]) {
    for (const face of [1, -1])
      b.sheet((u, v) => {
        const x = mix(-long / 2, long / 2, s * face > 0 ? u : 1 - u);
        return [x, mix(deck(x) - 0.12, wallTop(x), v), s * (side + face * 0.15)];
      }, wall, surface.wall, { across: max(3, round(long / 2.3)), sub: [2, 1], tone: (u, v) => 0.8 + 0.2 *
          v });
    const coping = [];
    for (let k = 0; k <= max(8, long / 2); k++) {
      const x = mix(-long / 2, long / 2, k / max(8, floor(long / 2)));
      if (x <= long / 2 + 0.01) coping.push([x, wallTop(x) + 0.04, s * side, 0.23]);
    }
    b.sweep(coping, trim, { tile: surface.rock, squash: 0.6, sides: 5, hint: [0, 1, 0] });
  }
  yield;
  for (const e of [-1, 1])
    for (const s of [-1, 1]) {
      // A pillar on every corner, with a cap like the roofs of its land; two of the four carry a light.
      const x = e * (long / 2 + 0.35),
        z = s * (side + 0.12),
        top = deck((e * long) / 2) + 1.55,
        low = ground(x, s) - 1;
      b.box(wall, x, low, z, 1.12, top - low, 1.12, { tile: surface.wall, cell: 1.5, top: [1, 1],
        tone: (u, v) => 0.72 + 0.32 * v });
      b.box(trim, x, top - 0.02, z, 1.34, 0.24, 1.34, { tile: surface.wall, top: [1.3, 1.3] });
      if (e * s > 0) {
        b.box(roof, x, top + 0.2, z, 1.2, 0.66, 1.2, { tile: surface.roof ?? surface.wall, top: [0.16, 0.16],
          lid: false });
        knob(b, gold, x, top + 0.98, z, 0.3);
      } else {
        // A crook of iron, bent over the road.
        const iron = shade('made', 'iron', 1.7),
          hang = [x - e * 0.05, top + 1.55, z - s * 0.78];
        b.sweep([[x, top + 0.15, z, 0.06], [x, top + 1.5, z, 0.05], [x, top + 1.86, z - s * 0.3, 0.045],
          [x, top + 1.78, z - s * 0.7, 0.04], hang.concat(0.03)], iron, { tile: plain, sides: 5 });
        b.at(hang[0], hang[1], hang[2], 0, () => lantern(b, { size: 0.95 }));
      }
      // The wing: a wall that turns away from the water and sinks into the bank.
      const reach = min(6.5, 2.4 + max(0, deck((e * long) / 2) - ground((e * long) / 2, s)) * 0.9);
      const wing = (u) => [x + e * reach * 0.8 * u, z + s * reach * 0.62 * u * u + s * 0.35 * u];
      for (const face of [1, -1])
        b.sheet((u, v) => {
          const t = e * s * face > 0 ? 1 - u : u,
            [a, c] = wing(t),
            bottom = min(ground(max(-long * 0.6, min(long * 0.6, a)), s), deck((e * long) / 2)) - 1.2,
            y = mix(bottom, mix(top - 0.72, bottom + 1, t ** 1.3), v);
          return [a, y, c - s * face * 0.26];
        }, wall, surface.wall, { across: 2, rise: 2, sub: [2, 1], flip: false, tone: (u, v) => 0.66 + 0.34 *
            v });
      b.sheet((u, v) => {
        const t = e * s > 0 ? u : 1 - u,
          [a, c] = wing(t),
          bottom = min(ground(max(-long * 0.6, min(long * 0.6, a)), s), deck((e * long) / 2)) - 1.2;
        return [a, mix(top - 0.72, bottom + 1, t ** 1.3) + 0.05, c + (v - 0.5) * 0.66];
      }, trim, surface.wall, { across: 2, sub: [2, 1], tone: () => 1.1 });
    }
  // Ivy where the damp comes up, on one side more than on the other.
  const lush = !['painted', 'ash', 'frost', 'tawnyreach'].includes(land);
  if (lush) for (const s of [-1, 1]) {
    const from = s > 0 ? -long / 2 : long / 2 - long * 0.36;
    b.leaves((u, v) => {
      const x = from + u * long * 0.36;
      return [x, mix(wallTop(x) + 0.14, deck(x) - 1.3 - 0.5 * sin(x * 2.1 + id), v), s * (side + 0.2)];
    }, 70, { size: 0.24, tints: [0, 1, 2, 3].map((k) => shade(land, 'leaf', 0.8 + k * 0.5)) });
  }
  // Moss drawn out along the waterline.
  for (let k = 0; k <= bays; k++)
    b.box(moss, joint(k), -0.25, 0, pier + 0.1, 0.42, side * 2 + 0.1, { tile: surface.dirt ?? surface.wall,
      lid: true, top: [pier, side * 2], tone: () => 0.75 });
}

function* timber(b, { long, half, deck, ground, land, id }) {
  const oak = shade('made', 'wood', 1.5),
    pale = shade('made', 'pale', 1.3),
    bark = shade('made', 'bark', 2.2),
    rope = shade('made', 'rope', 2),
    accent = shade(land, 'roof', 1.8),
    boards = [0.9, 1.5, 2.1, 1.7].map((s, k) => shade('made', k % 2 ? 'pale' : 'wood', s)),
    side = half + 0.1,
    planks = round(long / 0.52),
    each = long / planks;
  for (let k = 0; k < planks; k++) {
    const x = -long / 2 + (k + 0.5) * each,
      lean = (deck(x + each / 2) - deck(x - each / 2)) / each;
    b.at(x, deck(x) + 0.05, 0.08 * sin(k * 2.3 + id), PI / 2, () =>
      b.board(0, 0, 0, (side + 0.18 + 0.07 * sin(k * 5.1)) * 2, each - 0.03, 0.13, boards), 1,
    -atan2(lean, 1));
    if (k % 24 === 23) yield;
  }
  yield;
  // A threshold of flat stones, so that no wheel has to climb the first plank.
  for (const e of [-1, 1])
    for (let k = 0; k < 4; k++)
      crag(b, shade(land, 'rock', 2.1), e * (long / 2 + 0.5 + 0.12 * sin(k * 5)), deck((e * long) / 2) - 0.11,
        mix(-half, half, (k + 0.5) / 4), 1.35, 0.44, (half / 2) * 1.12, { seed: k * 2.2 + id });
  // Beams below, and trestles every six metres or so, down to the bed.
  const legs = max(1, round(long / 7));
  for (const s of [-1, 0, 1]) {
    const beam = [];
    for (let k = 0; k <= 8; k++) {
      const x = mix(-long / 2 - 0.5, long / 2 + 0.5, k / 8);
      beam.push([x, deck(max(-long / 2, min(long / 2, x))) - 0.28, s * (side - 0.35), 0.17]);
    }
    b.sweep(beam, oak, { tile: surface.wood, hint: [0, 1, 0] });
  }
  for (let k = 0; k <= legs; k++) {
    const end = k === 0 || k === legs,
      x = mix(-long / 2 + 0.6, long / 2 - 0.6, k / legs),
      top = deck(x) - 0.4;
    for (const s of [-1, 1]) {
      const low = min(ground(x, s), ground(x, 0)) - 0.8;
      b.sweep([[x, low, s * (side + 0.12 + (top - low) * 0.13), 0.24], [x, (low + top) / 2, s * (side +
        (top - low) * 0.06), 0.21], [x, top + 0.1, s * (side - 0.25), 0.2]], bark, { tile: surface.bark,
        sides: 7 });
      if (!end) b.sweep([[x - 0.24, 0.1, s * (side + 0.12 + top * 0.12), 0.3], [x + 0.24, 0.1,
        s * (side + 0.12 + top * 0.12), 0.3]], rope, { tile: surface.thatch, sides: 6 });
    }
    b.sweep([[x, top, -side - 0.45, 0.19], [x, top + 0.05, 0, 0.2], [x, top, side + 0.45, 0.19]], oak,
      { tile: surface.wood, sides: 5 });
    // Braces cross where the legs are long enough.
    const low = max(0.25, min(ground(x, -1), ground(x, 1)));
    if (top - low > 1.6)
      for (const s of [-1, 1])
        bar(b, [x + 0.15 * s, low, s * (side + 0.25)], [x + 0.15 * s, top - 0.1, -s * (side - 0.2)], 0.17,
            oak);
  }
  yield;
  // Railings: carved posts, a round rail polished by hands, a rope that sags below it.
  const posts = max(2, round(long / 2.6));
  for (const s of [-1, 1]) {
    const rail = [];
    for (let k = 0; k <= posts; k++) {
      const x = mix(-long / 2, long / 2, k / posts),
        y = deck(x),
        next = mix(-long / 2, long / 2, (k + 0.5) / posts);
      if (k > 0 && k < posts) {
        b.box(oak, x, y - 0.5, s * side, 0.21, 1.62, 0.21, { tile: surface.wood, top: [0.17, 0.17] });
        b.box(accent, x, y + 0.62, s * side, 0.25, 0.12, 0.25, { tile: plain, lid: false });
        knob(b, pale, x, y + 1.16, s * side, 0.23, surface.wood);
      }
      rail.push([x, y + 0.96 + 0.03 * sin(k * 2.7), s * side, 0.085]);
      if (k < posts)
        b.sweep([[x, y + 0.72, s * side, 0.035], [next, deck(next) + 0.4, s * (side + 0.02), 0.035],
          [mix(-long / 2, long / 2, (k + 1) / posts), deck(mix(-long / 2, long / 2, (k + 1) / posts)) + 0.72,
            s * side, 0.035]], rope, { tile: plain, sides: 4 });
    }
    b.sweep(rail, pale, { tile: surface.wood, sides: 6, hint: [0, 1, 0] });
  }
  yield;
  // A gate of two leaning masts at each end, with a carved crossbeam and a lantern in it.
  for (const e of [-1, 1]) {
    const x = e * (long / 2 + 0.1),
      y = deck((e * long) / 2),
      high = 3.5;
    for (const s of [-1, 1]) {
      const low = ground(x, s) - 0.9;
      b.sweep([[x, low, s * (side + 0.32), 0.25], [x, y + 1.4, s * (side + 0.2), 0.2], [x, y + high, s *
        (side - 0.12), 0.17], [x + e * 0.1, y + high + 0.75, s * (side + 0.18), 0.1], [x + e * 0.2,
        y + high + 1.15, s * (side + 0.55), 0.03]], bark, { tile: surface.bark, sides: 7 });
      for (const h of [0.5, 2.7])
        b.drum(h > 1 ? accent : rope, x, s * (side + (h > 1 ? -0.02 : 0.26)), [[y + h, 0.26], [y + h + 0.1,
          0.29], [y + h + 0.34, 0.25]], { tile: h > 1 ? plain : surface.thatch, sides: 8, across: 2 });
      // A heap of stones holds each mast against the ice in spring.
      for (let k = 0; k < 4; k++) {
        const [a, c] = [x + e * (0.3 + 0.5 * k) - e * 0.9, s * (side + 0.7 + 0.3 * sin(k * 3 + id))];
        crag(b, shade(land, 'rock', 1.6), a, ground(a, s) + 0.14, c, 1 - 0.1 * k, 0.84, 0.9,
          { yaw: k * 2 + id, seed: k * 3 + id, fine: k < 2 });
      }
    }
    b.sweep([[x, y + high - 0.28, -side - 0.55, 0.12], [x, y + high + 0.06, 0, 0.17], [x, y + high - 0.28,
      side + 0.55, 0.12]], oak, { tile: surface.wood, sides: 6 });
    bar(b, [x, y + high - 0.9, -side + 0.1], [x, y + high - 0.1, -side * 0.35], 0.13, oak);
    bar(b, [x, y + high - 0.9, side - 0.1], [x, y + high - 0.1, side * 0.35], 0.13, oak);
    b.at(x, y + high - 0.12, 0, 0, () => lantern(b, { size: 1.05 }));
  }
}
