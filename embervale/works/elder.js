// The Lantern Tree: older than the names of the towns. A hundred metres of twisted wood under a crown as wide
// as a village, and in its boughs a lamp for everybody who was born in its shadow. A stair winds up to the
// first fork. It wears the leaves of its land: deep green in an old wood, copper in autumn, pink in spring.
import { Color, Vector3 } from '../lib/three.module.min.js';
import { Canopy } from '../canopy.js';
import { sprite } from '../foliage.js';
import { shade } from '../palette.js';
import { arch, bar, cos, floor, glow, ground, hypot, knob, lump, max, min, mix, pane, PI, plain, radiusAt,
  ring, sin, smooth, stairway, stepUnder, storeys, surface, tau, tower } from './kit.js';

const fork = 44;
const UP = new Vector3(0, 1, 0);
const axis = (y) => [5.5 * sin(y * 0.07) - 3 * smooth(y, 10, 60), 4 * sin(y * 0.055 + 2) - 3.6];
const spot = tower(axis);
const girth = [[-4, 13.5], [1, 11.6], [5, 9.4], [12, 7.6], [24, 6.3], [36, 6.4], [fork, 7.8]];
// Strands of wood wind round one another, as in a rope.
const strands = (y, a) => 1 + 0.13 * sin(5 * a + y * 0.16) + 0.06 * sin(9 * a - y * 0.23 + 1);
const wall = (y) => radiusAt(girth, y) * 1.1;
export const stairs = [{ spot, axis, wall, from: [0.5, 0], to: [0.5 + 6.4, fork - 1], wide: 2.1 }];
// The heaps of the crown: [x, y, z, half width, half height].
const heaps = [[0, 88, -4, 19, 13], [-19, 80, 6, 17, 12], [20, 82, 2, 17, 12], [2, 78, 18, 18, 12],
  [-8, 80, -22, 18, 12], [-36, 69, -4, 15, 10], [38, 70, -8, 15, 10], [22, 67, 24, 15, 10],
  [-23, 66, 26, 15, 10], [19, 71, -28, 16, 11], [-29, 68, -27, 14, 9.5], [47, 60, 12, 10, 7],
  [-46, 59, 13, 10, 7], [4, 60, 38, 10.5, 7]];

// The sprays of each land, and the light that is laid on them, from the shade inside to the sun on top.
const sprays = {
  oldwood: [['oak', [0.5, 0.86, 0.5]], ['oak', [0.72, 1.12, 0.52]], ['birch', [0.86, 1.2, 0.5]]],
  amberwood: [['maple', [0.62, 0.5, 0.5]], ['rust', [1.05, 0.92, 0.8]], ['maple', [1.3, 1.25, 0.9]]],
  blossom: [['violet', [1.6, 0.86, 0.92]], ['violet', [2.3, 1.5, 1.2]], ['violet', [2.7, 2.3, 1.7]]],
};
// Sprays three times as wide as a man is high, standing out from a heap like feathers. Golden steps strew
// them evenly.
function foliage(b, skin, land, count, sunny) {
  b.canopy ??= new Canopy();
  for (let i = 0; i < count; i++) {
    const e = Math.asin(mix(-0.8, 1, (i + 0.5) / count)),
      a = i * 2.39996,
      [root, out] = [skin(a, e, 0.8), skin(a, e, 1.2)].map((p) => new Vector3(...p)),
      away = out.sub(root).normalize(),
      size = 5.6 + 2.4 * sin(i * 7.3) ** 2,
      [cut, tint] = sprays[land][floor(2.999 * mix(sin(i * 3.7) ** 2, smooth(e, -0.7, 1), 0.55))],
      // The spray leans along the heap, turned a little further from one to the next.
      side = new Vector3().crossVectors(away, UP).normalize().applyAxisAngle(away, 0.9 * sin(i * 5.1)),
      rise = new Vector3().crossVectors(side, away).addScaledVector(away, 0.75).normalize(),
      light = sunny * mix(0.42, 1.12, smooth(e, -0.7, 0.9));
    root.addScaledVector(rise, -0.3 * size).addScaledVector(away, 0.06 * size);
    b.canopy.card(root, side.multiplyScalar(size), rise.multiplyScalar(size), sprite[cut],
      away.lerp(UP, 0.25).normalize(), [0.62, 1].map((k) => new Color(...tint).multiplyScalar(k * light)),
      [0.2, 0.7], 0);
  }
}

export function* elder(b, fine = true) {
  const land = b.land ?? 'oldwood',
    bark = [0.7, 1.2, 1.7].map((s) => shade(land, 'bark', s)),
    leaf = [0.5, 1.1, 1.7, 2.3, 2.8].map((s) => shade(land, 'leaf', s)),
    gold = shade('made', 'gold', 2.1),
    lamp = shade('made', 'lamp', 2.4),
    wood = shade('made', 'pale', 1.5);
  // The trunk, in one piece from the roots to the fork.
  const cuts = fine ? 7 : 4,
    around = fine ? 8 : 4;
  for (let k = 0; k < cuts; k++) {
    const [y0, y1] = [mix(-4, fork, (k / cuts) ** 1.2), mix(-4, fork, ((k + 1) / cuts) ** 1.2)];
    b.sheet((u, v) => {
      const y = mix(y0, y1, v),
        a = u * tau;
      return spot(y, a, radiusAt(girth, y) * strands(y, a));
    }, bark[1], surface.bark, { across: around, sub: [fine ? 4 : 3, fine ? 2 : 1],
      tone: (u, v) => mix(0.55, 1, smooth(mix(y0, y1, v), 0, 16)) *
        (0.72 + 2.3 * (strands(mix(y0, y1, v), u * tau) - 0.88)) });
  }
  yield;
  // Roots like the backs of whales, twisted of the same strands as the trunk. Moss lies on the backs of most
  // of them and leaves the furrows bare; some have been polished by everybody who climbs over them.
  const roots = fine ? 11 : 6;
  for (let i = 0; i < roots; i++) {
    const a = (i / roots) * tau + 0.3 + 0.22 * sin(i * 3.1),
      long = 17 + 9 * sin(i * 2.3) ** 2,
      turn = 0.3 * sin(i * 1.7),
      // How far out, how high above the ground and how thick, from the trunk to where the root goes under.
      line = [[3, 12, 1.4], [6.5, 8.6, 2.6], [9, 5.2, 2.6], [12, 2.9, 2.2],
        [15, 1.3 + 1.4 * sin(i * 4) ** 2, 1.8],
        [long * 0.86, 0.6, 1.25], [long + 3, -1.2, 0.4]],
      last = line.length - 1,
      along = (t) => {
        const k = min(last - 1, floor(t * last)),
          e = t * last - k,
          [p, q, r, s] = [line[max(0, k - 1)], line[k], line[k + 1], line[min(last, k + 2)]];
        return q.map((w, n) => w + 0.5 * e * (r[n] - p[n] + e * (2 * p[n] - 5 * w + 4 * r[n] - s[n]
          + e * (3 * (w - r[n]) + s[n] - p[n]))));
      },
      middle = (t) => {
        const [r, lift] = along(t),
          q = a + turn * ((r - 9) / 14) + 0.05 * sin(r * 0.7 + i),
          [x, z] = [axis(0)[0] + r * sin(q), axis(0)[1] + r * cos(q)];
        return [x, ground(b, x, z) + lift, z];
      },
      skin = (u, v) => {
        const [x, y, z] = middle(v),
          [x0, y0, z0] = middle(max(0, v - 0.02)),
          [x1, y1, z1] = middle(min(1, v + 0.02)),
          [dx, dy, dz] = [x1 - x0, y1 - y0, z1 - z0],
          flat = hypot(dx, dz) || 1,
          far = hypot(flat, dy),
          turned = u * tau,
          ridge = fine ? 0.13 * sin(4 * turned + v * 5 + i) + 0.07 * sin(7 * turned - v * 8) : 0,
          thick = along(v)[2] * (1 + ridge),
          [c, h] = [thick * cos(turned), 1.12 * thick * sin(turned)];
        return [x - (dz / flat) * c - (dy / far) * (dx / flat) * h, y + (flat / far) * h,
          z + (dx / flat) * c - (dy / far) * (dz / flat) * h];
      },
      wood = () => b.sheet(skin, bark[i % 2], surface.bark, { across: fine ? 4 : 2, rise: fine ? 4 : 3,
        sub: fine ? [3, 2] : [2, 1], flip: true,
        tone: (u, v) => 0.86 + 0.34 * sin(4 * u * tau + v * 5 + i) * (1 - 0.5 * v) });
    if (i % 3 === 1) b.sheltered(wood);
    else wood();
  }
  // Boughs to every heap of leaves, bent as they were by the weight of snow.
  for (const [i, [x, y, z, r]] of heaps.entries()) {
    const [fx, fz] = axis(fork),
      reach = i < 5 ? 0.55 : 0.8;
    b.sweep([[fx + 0.06 * x, fork - 4, fz + 0.06 * z, i < 5 ? 3.4 : 2.5],
      [mix(fx, x, 0.34), mix(fork, y, i < 5 ? 0.42 : 0.3), mix(fz, z, 0.34), i < 5 ? 2.4 : 1.8],
      [mix(fx, x, 0.68) + 2 * sin(i * 2), mix(fork, y, i < 5 ? 0.7 : 0.55), mix(fz, z, 0.68), 1.4],
      [mix(fx, x, 0.96), y - r * 0.2, mix(fz, z, 0.96), 0.6 * reach]], bark[(i + 1) % 2],
      { tile: surface.bark, sides: fine ? 6 : 3 });
  }
  yield;
  // The crown: dark heaps with a light side, and all over them real sprays, bright where the sun is.
  // Blossom lets the light through, green does not.
  const deep = land === 'blossom' ? 0.72 : 0.36,
    [m, n] = fine ? [12, 6] : [6, 4];
  for (const [i, [x, y, z, r, h]] of heaps.entries()) {
    const skin = (a, e, out = 1) => {
      const k = out * (1 + 0.12 * sin(3 * a + i) * cos(e) + 0.09 * sin(5 * a - 2 * i + 3 * e)),
        low = e < 0 ? 0.62 : 1;
      return [x + r * k * cos(e) * sin(a), y + h * k * low * sin(e), z + r * k * cos(e) * cos(a)];
    };
    b.sheet((u, v) => skin(u * tau, (v - 0.5) * PI, fine ? 0.9 : 1), leaf[1 + (i % 3)], surface.leaves,
      { across: fine ? 4 : 2, rise: 2, sub: [m / (fine ? 4 : 2), Math.ceil(n / 2)],
        tone: (u, v) => mix(deep, 1.18, smooth(v, 0.18, 0.86)) * mix(0.8, 1.06, smooth(y, 56, 86)) });
    if (!fine) continue;
    foliage(b, skin, land, Math.round(r * 4.6), mix(0.8, 1.1, smooth(y, 56, 86)));
    if (i % 4 === 3) yield;
  }
  // Lamps on long cords. From afar they are the stars of this land.
  const lamps = fine ? 34 : 14;
  for (let i = 0; i < lamps; i++) {
    const [x, y, z, r, h] = heaps[i % heaps.length],
      a = i * 2.4,
      d = r * (0.35 + 0.5 * sin(i * 1.3) ** 2),
      [px, pz] = [x + d * sin(a), z + d * cos(a)],
      top = y - h * 0.42,
      low = top - 5 - 9 * sin(i * 3.7) ** 2,
      size = fine ? 1.5 : 2.3;
    if (fine) bar(b, [px, top, pz], [px, low + size * 0.6, pz], 0.1, bark[0], plain);
    b.drum(lamp, px, pz, [[low - size * 0.62, 0.02], [low, size * 0.44], [low + size * 0.6, 0.12]],
      { tile: glow, sides: fine ? 5 : 3, across: 1 });
    if (fine) {
      b.drum(gold, px, pz, [[low + size * 0.5, size * 0.3], [low + size * 0.76, 0.05]],
        { tile: plain, sides: 6, across: 1 });
      if (i % 4 === 0) b.light(px, low, pz);
    }
  }
  yield;
  if (!fine) {
    b.sheet((u, v) => {
      const y = mix(0, fork - 1, v);
      return spot(mix(y - 0.8, y + 0.9, u), mix(stairs[0].from[0], stairs[0].to[0], v), wall(y) + 2);
    }, wood, surface.wood, { rise: 7, both: true });
    return;
  }
  // Steps let into the bark, with a rope for the hand and a lamp at every turn.
  stairway(b, stairs[0], { stone: bark[1], step: wood, tile: surface.wood, band: [0.12, 0.5, 1.3], parts: 26,
    rail(at, turnOf) {
      const rope = [];
      for (let i = 0; i <= 46; i++) {
        const t = i / 46,
          p = at(t, 2.05, 0);
        if (i % 2 === 0) bar(b, p, [p[0], p[1] + 1.25, p[2]], 0.2, wood);
        rope.push([p[0], p[1] + (i % 2 ? 0.92 : 1.16), p[2], 0.06]);
        if (i % 9 === 4) {
          knob(b, lamp, p[0], p[1] + 1.6, p[2], 0.5, glow);
          b.light(p[0], p[1] + 1.6, p[2]);
        }
      }
      b.sweep(rope, shade('made', 'rope', 2), { tile: plain, sides: 4 });
    } });
  yield;
  // Someone lives in it: a round door between two roots, and windows where the light is best.
  const front = [axis(1)[0], axis(1)[1]];
  b.at(front[0] - 0.4, 0, front[1] + 10.1, -0.04, () => {
    arch(b, wood, 1.35, 1.7, { thick: 0.5, deep: 1.1, count: 7, tile: surface.wood });
    b.sheet((u, v) => {
      const x = (u - 0.5) * 2.7;
      return [x, v * (1.7 + Math.sqrt(max(0, 1.35 * 1.35 - x * x))), 0.12];
    }, shade(land, 'roof', 1.6), surface.wood, { across: 1, sub: [8, 2] });
    knob(b, gold, 0.8, 1.5, 0.3, 0.3);
    knob(b, lamp, 0, 3.75, 0.9, 0.7, glow);
    b.light(0, 3.6, 1);
  });
  for (const [y, a, size] of [[9, 0.35, 1.6], [16, -0.5, 1.4], [22, 0.75, 1.5], [30, -0.15, 1.7], [37, 0.5,
      1.4],
    [20, 2.9, 1.5], [33, 2.4, 1.5]]) {
    const [x, , z] = spot(y, a, radiusAt(girth, y) * strands(y, a) + 0.12);
    b.at(x, y, z, a, () => pane(b, size, size * 1.35, { light: lamp, frame: wood }));
  }
  // A lodge on the first fork, with a roof of bark and a balcony all round.
  const [cx, cz] = axis(fork + 1);
  b.drum(wood, cx, cz, [[fork - 1.6, 7.2], [fork - 0.9, 10.4], [fork - 0.5, 10.4]],
    { tile: surface.wood, sides: 16, across: 8 });
  ring(b, tower(() => [cx, cz]), wood, fork - 0.5, 0, 10.4, { tile: surface.wood, sides: 16 });
  for (let i = 0; i < 16; i++) {
    const [a, q] = [(i / 16) * tau, ((i + 1) / 16) * tau],
      at = (t, y) => [cx + 10 * sin(t), fork + y, cz + 10 * cos(t)];
    bar(b, at(a, -0.5), at(a, 1), 0.26, wood);
    bar(b, at(a, 0.9), at(q, 0.9), 0.22, wood);
  }
  // Mushrooms as broad as tables climb the shady side.
  for (const [y, a, r] of [[7, 3.6, 2.6], [9.6, 3.9, 2], [11.4, 3.5, 1.5], [15, 1.9, 1.8], [17, 2.1, 1.3]]) {
    const [x, , z] = spot(y, a, radiusAt(girth, y));
    lump(b, shade(land, 'accent', 1.7), x, y, z, r * 2, r * 0.55, r * 2, { sides: 10, rows: 5 });
  }
}
export const footing = (x, y, z) => {
  const [cx, cz] = axis(fork + 1),
    d = Math.hypot(x - cx, z - cz);
  if (y > fork - 1.6 && d < 10.2) return fork - 0.5;
  return stepUnder(stairs, x, y, z);
};
export const elderShape = {
  name: 'The Lantern Tree', kind: 'elder', high: 101, r: 34,
  solids: storeys(axis, (y) => wall(max(0, y)), 0, fork - 2, 6),
  worn: [[0, 13, 3], [3, 18, 2.2], [5, 24, 2]],
  look: [0, 60, 0],
};
