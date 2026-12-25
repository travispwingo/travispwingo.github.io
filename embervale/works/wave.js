// The Frozen Wave: the greatest breaker that ever ran at this coast, caught by the winter in the moment
// before it fell. 140 m to its crest, 240 m from its tail to its open end. It broke from one side to the
// other, so a traveller who comes from +z sees the hook of its section against the sky and looks up into the
// hollow. A raider's ship still hangs in its face, and the lamp at the stern has never gone out.
import { shade } from '../palette.js';
import { abs, bar, cos, floor, frozen, glow, ground, max, min, mix, PI, plain, round, sin, smooth, snowy,
  splinter, sqrt, surface, tau } from './kit.js';

const land = 'frost';
export const crest = 140;
// Half a cross section, for a height of 1: [z, y] from the foot in front, up the hollow, out along the lip.
const hollow = [[0.42, -0.02], [0.17, 0.03], [-0.05, 0.13], [-0.16, 0.29], [-0.19, 0.47], [-0.13, 0.65],
  [0.02, 0.8], [0.22, 0.895], [0.43, 0.9], [0.59, 0.83], [0.665, 0.72]];
const back = [[0.665, 0.72], [0.67, 0.84], [0.56, 0.96], [0.36, 1.02], [0.08, 0.98], [-0.24, 0.83],
  [-0.54, 0.55], [-0.84, 0.27], [-1.14, 0.06], [-1.34, -0.03]];
function along(points, t) {
  const f = min(points.length - 1.0001, max(0, t * (points.length - 1))),
    i = Math.floor(f),
    s = f - i,
    p = (k) => points[min(points.length - 1, max(0, k))];
  return [0, 1].map((k) => {
    const [a, b, c, d] = [p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k]];
    return b + 0.5 * s * (c - a + s * (2 * a - 5 * b + 4 * c - d + s * (3 * (b - c) + d - a)));
  });
}
// Height of the crest along the wave: a long tail, one steep climb, and an end that breaks off short.
const [tail, end, peak] = [-150, 74, 34];
const rise = (x) => {
  const t = (x - tail) / (peak - tail);
  return x < peak ? 9 + (crest - 9) * mix(t * t * 0.35, 1, smooth(t, 0.12, 1.02)) * min(1, t * 1.6)
    : crest * mix(1, 0.32, smooth(x, peak, end + 12) ** 1.5);
};
// Low water does not curl: there the section leans back into a plain swell.
const curl = (x) => smooth(rise(x), 22, 88);
// The foot of the ice lies on the land, however it falls: a wave that hovers is no wave. `lie` tells how high
// the land is under a point; 45 m up nothing is left of it.
const settled = (lie, [x, y, z]) => [x, y + (y < 45 ? lie(x, z) * (1 - smooth(y, 0, 45)) : 0), z];
const flat = () => 0;
const front = (x, t, lie) => {
  const h = rise(x),
    c = curl(x),
    [z, y] = along(hollow, t),
    upright = 0.34 * (1 - t) - 0.1;
  return settled(lie, [x + run(t) * h, h * mix(0.92 * t, y, mix(0.35, 1, c)),
    h * mix(upright, z, c) + 9 * sin(x * 0.02)]);
};
// The water still runs along the wave while it climbs: every stream leans towards the open end.
const run = (t) => 0.2 * t * t - 0.07 * sin(PI * t);
const rear = (x, t, lie) => {
  const h = rise(x),
    c = curl(x),
    [z, y] = along(back, t),
    tip = front(x, 1, flat);
  const p = [x + run(1 - t) * h, h * mix(0.92 * (1 - t) + 0.12 * sin(PI * t), y, mix(0.35, 1, c)),
    h * mix(-0.1 - 1.2 * t, z, c) + 9 * sin(x * 0.02)],
    near = 1 - smooth(t, 0, 0.18);
  return settled(lie, p.map((v, k) => mix(v, tip[k], near)));
};

const deep = shade(land, 'ice', 1.05),
  mid = shade(land, 'ice', 1.7),
  clear = shade(land, 'ice', 2.4),
  white = shade(land, 'snow', 2.9),
  snow = shade(land, 'snow', 2.4);
const turnedBy = -0.82;
export function* wave(b, fine = true) {
  // Turned so that the road, which lies at +z, meets it half from the open end.
  // The land is asked once in every eight metres, for the ice is made of ten thousand points.
  const memory = new Map(),
    [c, n] = [cos(turnedBy), sin(turnedBy)],
    corner = (i, j) => {
      const key = i * 1000 + j;
      if (!memory.has(key))
        memory.set(key, max(-80, ground(b, 24 + (i * c + j * n) * 8, (j * c - i * n) * 8)));
      return memory.get(key);
    },
    earth = (x, z) => {
      const [i, j] = [floor(x / 8), floor(z / 8)],
        [u, v] = [x / 8 - i, z / 8 - j];
      return mix(mix(corner(i, j), corner(i + 1, j), u), mix(corner(i, j + 1), corner(i + 1, j + 1), u), v);
    },
    // A ridge in its way does not lift the wave: it breaks over it. Only what is strewn about lies on top.
    lie = (x, z) => min(4, earth(x, z)),
    strewn = [foot, floes];
  let turn = 0;
  for (const part of [belly, belly, belly, hill, claws, foam, foot, ship, floes]) {
    b.at(24, 0, 0, turnedBy, () => part(b, fine, strewn.includes(part) ? earth : lie, turn++));
    yield;
  }
}
function belly(b, fine, lie, third) {
  // Streams of water ran up the hollow as it froze. Each is one long facet of ice, thick in the middle.
  const ribs = fine ? 46 : 20,
    up = fine ? 11 : 7;
  for (let k = round((ribs * third) / 3); k < round((ribs * (third + 1)) / 3); k++) {
    // Broad ones and narrow ones: never a comb.
    const edge = (i) => mix(tail, end, (i + 0.32 * sin(i * 2.7) * (i % ribs ? 1 : 0)) / ribs),
      [x0, x1] = [edge(k), edge(k + 1)],
      full = 1.6 + 1.5 * abs(sin(k * 1.9));
    b.sheet((u, v) => {
      const x = mix(x0, x1, u),
        p = front(x, v, lie),
        q = front(x, min(1, v + 0.02), lie),
        o = front(x, max(0, v - 0.02), lie),
        // Outward from the hollow, square to the stream.
        [dy, dz] = [q[1] - o[1], q[2] - o[2]],
        l = Math.hypot(dy, dz) || 1,
        s = full * sin(PI * u) * (0.35 + 0.65 * sin(PI * min(1, v * 1.02)));
      return [p[0], p[1] - (dz / l) * s, p[2] + (dy / l) * s];
    }, [deep, mid, mid, clear][(k * 5) % 4], frozen, {
      sub: [fine ? 3 : 1, up], crop: [k + 0.02, 0.05, k + 0.98, 0.86],
      // Night-blue in the belly of the wave, clear where the sky shines through the lip.
      // At the ground it is darkest, so that the wave has weight.
      tone: (u, v) => mix(0.6, 1.25, smooth(v, 0.42, 1)) * mix(1, 0.8, sin(PI * min(1, v * 2.4))) *
        mix(0.62, 1, smooth(v, 0, 0.14)),
    });
  }
}
function hill(b, fine, lie) {
  // The water that ran down the back has frozen in broad streams as well. Snow lies where the wind lets it:
  // from the crest it hangs down in long tongues, and at the foot it has drifted up, no two equally high.
  const ribbons = fine ? 27 : 13,
    steps = fine ? 8 : 6,
    edge = (i) => mix(tail, end, (i + (i % ribbons ? 0.34 * sin(i * 2.1) + (i % 3 === 2 ? -0.25 : 0) : 0)) /
      ribbons);
  for (let k = 0; k < ribbons; k++) {
    const [x0, x1] = [edge(k), edge(k + 1)],
      // How far a layer stands out from the hill, and up and away from it in equal parts.
      out = (x, v, full) => {
        const p = rear(x, v, lie);
        return [p[0], p[1] + full * 0.7, p[2] - full * 0.7];
      };
    b.sheet((u, v) => out(mix(x1, x0, u), v, 1.2 * sin(PI * u) * sin(PI * min(1, v + 0.04)) ** 0.5),
      [mid, deep, clear, mid, deep][(k * 3) % 5], frozen, { sub: [fine ? 2 : 1, steps], flip: true,
        crop: [k + 0.03, 0.92, k + 0.97, 0.1], tone: (u, v) => mix(1.2, 0.66, smooth(v, 0.1, 0.95)) });
    // The snow bends where the ice bends, or the one would show through the other.
    const wave = 0.5 + 0.5 * sin(k * 2.7) * cos(k * 0.9),
      layers = [[0, 0.4 + 0.22 * wave, 2.4, fine ? 5 : 4], [1, 0.9 - 0.24 * (1 - wave), 2.2, fine ? 4 : 2]];
    for (const [from, to, thick, down] of layers) {
      const middle = (x0 + x1) / 2,
        place = (t) => (from ? max(to, 1 - (t * down) / steps) : min(to, (t * down) / steps));
      b.sheet((u, t) => {
        const gone = (place(t) - from) / (to - from),
          wide = 1.06 * (1 - gone ** 2.4);
        return out(middle + (0.5 - u) * (x1 - x0) * wide, place(t),
          1 + thick * sin(PI * u) * (1 - 0.5 * gone));
      }, snow, snowy, { sub: [fine ? 3 : 1, down], flip: from === 0, crop: [0, 0, 1, 2],
        tone: (u, t) => 0.86 + 0.2 * (1 - t) - 0.3 * smooth(abs(u - 0.5), 0.3, 0.5) });
    }
  }
  // The open end: clean blue ice between hollow and back, as if cut with a wire.
  b.sheet((u, v) => front(end, v, lie).map((q, k) => mix(q, rear(end, 1 - v, lie)[k], u)), mid, frozen,
    { sub: [fine ? 4 : 1, fine ? 12 : 7], crop: [3.03, 0.1, 3.97, 0.9], tone: (u, v) => 0.8 + 0.35 * v });
}
function claws(b, fine, lie) {
  // Claws of spray: the crest breaks into fingers that all reach the same way.
  const count = fine ? 58 : 19;
  for (let i = 0; i < count; i++) {
    const x = mix(tail + 20, end - 1, (i + 0.4 * sin(i * 5.1)) / count),
      h = rise(x),
      c = curl(x);
    if (h < 14) continue;
    const root = front(x, 1, lie),
      long = h * (0.075 + 0.1 * abs(sin(i * 1.7)) + (i % 6 === 0 ? 0.07 : 0)) + 2,
      from = [root[0], root[1] + 0.03 * h, root[2] - 0.012 * h],
      tip = [root[0] + 1.5 * sin(i), root[1] - long * mix(0.1, 1, c), root[2] + long * mix(0.9, 0.12, c)];
    splinter(b, from, tip, (0.016 * h + 0.6) * (0.8 + 0.4 * abs(sin(i * 2.3))), i % 3 ? clear : white,
      { sides: fine ? 5 : 3, facet: i * 5, climb: [0.35, 1.02] });
  }
}
function foam(b, fine, lie) {
  // Foam, white and heavy, rolls along the crest in one long cloud with billows of three sizes.
  const billow = (u, a) => 1 + 0.26 * abs(sin(u * 23 + sin(a) * 0.9)) + 0.17 * abs(sin(u * 51 + a * 2)) +
    0.12 * cos(a * 3 + u * 40);
  const roll = fine ? [66, 7] : [16, 4];
  b.sheet((u, v) => {
    const x = mix(tail + 26, end + 1, u),
      h = rise(x),
      p = rear(x, 0.13, lie),
      a = v * tau,
      size = (0.06 * h + 1) * billow(u, a) * sqrt(max(0, min(1, u * 9, (1 - u) * 26)));
    return [p[0] + 0.35 * size * sin(u * 31), p[1] + size * sin(a) * 0.92, p[2] + size * 1.35 * cos(a)];
  }, white, snowy, { sub: roll, crop: [0, 0, 9, 1], tone: (u, v) => 0.78 + 0.3 * sin(v * tau) });
}
function foot(b, fine, lie) {
  // The foot: floes pushed up on edge where the undertow froze. They stand in heaps, one great one with
  // lesser ones leaning away from it, and the wind has laid snow round them.
  const heaps = fine ? 15 : 6;
  for (let i = 0; i < heaps; i++) {
    const x = mix(tail + 8, end + 4, (i + 0.55 * sin(i * 7.7)) / heaps),
      z = front(min(x, end), 0.02, flat)[2] + 4 + 5 * sin(i * 3.1),
      full = 4.5 + 8 * abs(sin(i * 2.9)) ** 2;
    for (let k = 0; k < (fine ? 4 : 1); k++) {
      const a = i * 2.3 + k * 1.37,
        out = k ? full * (0.3 + 0.16 * k) : 0,
        size = full * (k ? 0.62 - 0.1 * k : 1),
        [u, v] = [x + out * sin(a), z + out * cos(a) * 0.7],
        low = lie(u, v);
      splinter(b, [u, low - 1.6, v], [u + size * (0.5 * sin(a) + 0.12), low + size, v + size * 0.42 * cos(a)],
        0.7 + size * (0.16 + 0.05 * sin(i + k)), (i + k) % 3 ? mid : clear,
        { sides: fine ? 5 : 4, facet: i * 3 + k, climb: [0, 0.95] });
    }
    if (!fine) continue;
    // A drift, long in the wind and highest against the ice.
    const [wide, deepest] = [full * 1.5, full * 0.26];
    b.sheet((u, v) => {
      const a = v * tau,
        [p, q] = [x + wide * u * cos(a), z + 1.5 + wide * 0.62 * u * sin(a)];
      return [p, lie(p, q) + deepest * (1 - u * u) ** 1.5 * (1 + 0.2 * sin(a * 3 + i)) - 0.4 * u, q];
    }, snow, snowy, { sub: [3, 9], crop: [0, 0, 1, 2], both: true, tone: (u) => 1.04 - 0.16 * u });
  }
}
function floes(b, fine, lie) {
  if (!fine) return;
  for (let i = 0; i < 15; i++) {
    const a = -1.25 + (i / 14) * 2.5,
      r = 64 + 13 * sin(i * 4.1),
      s = 3.2 + 3.6 * abs(sin(i * 1.7));
    const [x, z] = [r * sin(a) * 1.5, r * cos(a) * 0.86],
      fall = max(abs(lie(x + 6, z) - lie(x - 6, z)), abs(lie(x, z + 6) - lie(x, z - 6)));
    // On a slope a slab of ice would have slid away.
    if (fall > 2.4) continue;
    b.at(x, lie(x, z) + 0.25, z, i * 2.2, () =>
      b.box(i % 3 ? mid : white, 0, -0.9, 0, s * 1.7, 1.7, s,
        { tile: i % 3 ? frozen : snowy, cell: 40, top: [s * 1.55, s * 0.85],
        crop: [i, 0.25, i + 0.96, 0.95] }), 1, 0.22 * sin(i * 3), 0.2 * cos(i * 5));
  }
}
// A dragon ship of thirty oars, bow out of the ice, forty metres above the road.
function ship(b, fine, lie) {
  const oak = shade(land, 'wood', 1.5),
    pale = shade('made', 'pale', 1.6),
    red = shade('made', 'cloth', 1.6),
    gold = shade('made', 'gold', 2),
    cream = shade('made', 'linen', 2.2);
  const x = 4,
    hold = front(x, 0.3, lie);
  b.at(hold[0] + 1, hold[1] + 4, hold[2] + 5, -0.3, () => {
    // Its keel runs along z. The stern is in the ice, the bow climbs into the air.
    const long = 21,
      beam = (t) => 3.9 * sin(PI * mix(0.32, 1, t)) ** 0.7,
      sheer = (t) => 3 + 4.4 * t ** 2.6;
    for (const s of [-1, 1]) {
      // Clinker planks run from stem to stern, the lowest in deep shade.
      b.sheet((u, v) => {
        const w = beam(v) * (0.94 * sin((u * PI) / 2) ** 1.15 + 0.06 * u);
        return [s * w, mix(-1.6 + 3 * v ** 3, sheer(v), u), mix(-9, long, v)];
      }, oak, surface.wood, { across: fine ? 2 : 1, rise: fine ? 3 : 2, sub: [fine ? 3 : 2, 3], flip: s < 0,
        both: true, tone: (u, v) => 0.5 + 0.62 * u });
      b.sweep([0, 0.35, 0.7, 1].map((t) => [s * beam(t), sheer(t), mix(-9, long, t), 0.32]), pale,
        { tile: surface.wood });
      if (fine)
        for (let i = 0; i < 6; i++) {
          const t = 0.16 + i * 0.12;
          b.at(s * (beam(t) + 0.16), sheer(t) - 0.55, mix(-9, long, t), (s * PI) / 2, () =>
            b.at(0, 0, 0, 0, () => {
              b.drum([red, cream, shade(land, 'roof', 1.6)][i % 3], 0, 0,
                [[0, 1.15], [0.18, 1.05], [0.22, 0.01]], { tile: surface.leather, sides: 10 });
              knob0(b, gold);
            }, 1, PI / 2));
        }
    }
    b.sheet((u, v) => [mix(-1, 1, u) * beam(v) * 0.95, sheer(v) - 1.3,
      mix(-9, long * 0.9, 1 - v) + (2 * v - 1) * 0], pale, surface.wood,
      { across: 1, rise: 3, flip: true, tone: () => 0.8 });
    // Neck and head of the dragon.
    b.sweep([[0, 5, long - 1.4, 0.75], [0, 9.4, long + 1.6, 0.72], [0, 12.4, long + 1.2, 0.62],
      [0, 13.6, long + 2.9, 0.72], [0, 13.1, long + 5, 0.3]], gold,
      { tile: surface.gold, sides: fine ? 6 : 4, hint: [1, 0, 0] });
    if (fine) for (const s of [-1, 1]) b.sweep([[s * 0.4, 13.8, long + 2.2, 0.22],
      [s * 0.9, 15.2, long + 1, 0.16], [s * 0.7, 16.2, long - 0.4, 0.02]], cream, { tile: plain });
    // The mast snapped; the striped sail hangs over the side as stiff as a board.
    b.sweep([[0, 1, 4, 0.5], [0.5, 10, 4.2, 0.44], [1, 14.5, 4, 0.3]], pale, { tile: surface.wood });
    b.sweep([[-6.5, 12.6, 4.6, 0.26], [0.4, 11, 4.6, 0.32], [7, 8.2, 4.6, 0.22]], oak,
      { tile: surface.wood });
    for (let i = 0; i < 6; i++)
      b.sheet((u, v) => {
        const s = (i + u) / 6,
          px = mix(-6, 6.6, s),
          up = mix(12.4, 8.4, s),
          low = up - 6.8 + 1.6 * abs(sin(s * 11));
        return [px, mix(low, up, v), 4.9 + 1.7 * sin(PI * v) + 0.4 * sin(s * 9)];
      }, i % 2 ? cream : red, surface.leather,
        { sub: fine ? [2, 3] : [1, 1], both: true, tone: (u, v) => 0.75 + 0.3 * v });
    // The lamp. Blue ice round it has turned to honey.
    b.box(shade('made', 'lamp', 2.4), 1.8, 5.6, -1.5, 1, 1.5, 1, { tile: glow, lid: false });
    if (!fine) return;
    bar(b, [1.8, 2, -1.5], [1.8, 5.6, -1.5], 0.3, oak);
    b.drum(shade('made', 'iron', 1.4), 1.8, -1.5, [[7.1, 0.9], [7.9, 0.1]], { tile: plain, sides: 5 });
    b.light(1.8, 6.4, -1.5, shade('made', 'lamp', 1.3));
  }, 1.45, -0.24, 0.2);
}
const knob0 = (b, gold) => b.drum(gold, 0, 0, [[0.2, 0.42], [0.45, 0.02]], { tile: surface.gold, sides: 6 });

const inPlace = ([x, , z]) => [24 + x * cos(turnedBy) + z * sin(turnedBy),
  -x * sin(turnedBy) + z * cos(turnedBy)];
export const waveShape = {
  name: 'The Frozen Wave', kind: 'wave', high: crest, r: 130,
  // Two rows of circles: the foot of the hollow, and the hill behind it.
  solids: Array.from({ length: 34 }, (_, i) => {
    const x = mix(tail + 5, end - 4, (i % 17) / 16),
      h = rise(x),
      p = front(x, 0.14, flat),
      behind = i > 16 ? 0.35 * h : 0;
    return [...inPlace([p[0], 0, p[2] - 7 - behind]), i > 16 ? 0.14 * h + 6 : 8.5, 0, h * 0.5];
  }),
  worn: [[10, 84, 4]],
  look: [0, 70, 10],
};
