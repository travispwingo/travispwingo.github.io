// The frozen fall behind Highrest. The water froze in tiers: pillars that wear one skirt of ice over the
// other, deep blue where a skirt comes out from under the last one and white with frost at its hem.
import * as T from './lib/three.module.min.js';
import { Yard, frozen, snowy } from './masonry.js';
import { broken } from './rubble.js';

const tau = Math.PI * 2;
const { sin, cos, round } = Math;
// paint.js gives each facet a shade of its own. Neighbours on a pillar may differ, but not like night and
// day.
const calm = Array.from({ length: 260 }, (_, k) => k + 1).filter((k) => {
  const dice = sin(k * 12.9898 + 4.1) * 43758.5453,
    shade = dice - Math.floor(dice);
  return shade > 0.42 && shade < 0.86;
});
const still = new T.Matrix4();

// A pillar along `path`, whose rings are [x, y, z, radius, frost, ragged]. Frost runs from 0, clear and deep,
// to 1, white. A ragged ring hangs lower at some corners than at others, by that many metres.
function pillar(y, path, color, salt, sides = 7) {
  const position = [],
    uv = [];
  const corner = (k, [x, h, z, r, , ragged = 0]) => {
    const a = ((k % sides) / sides) * tau + salt,
      wide = r * (1 + 0.13 * sin((k % sides) * 2.7 + salt * 3));
    return [x + wide * sin(a), h + ragged * sin((k % sides) * 2.4 + salt * 5 + h), z + wide * cos(a)];
  };
  for (let i = 0; i + 1 < path.length; i++)
    for (let k = 0; k < sides; k++) {
      const [p, q] = [path[i], path[i + 1]],
        facet = calm[(k * 5 + salt * 17 + round(i / 3) * 3) % calm.length | 0];
      const quad = [[k, p, 0.02], [k, q, 0.02], [k + 1, q, 0.98], [k + 1, p, 0.98]];
      for (const j of q[3] < 0.02 ? [0, 1, 3] : [0, 1, 2, 0, 2, 3]) {
        const [side, spot, across] = quad[j];
        position.push(...corner(side, spot));
        uv.push(facet + across, spot[4]);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  y.pour(g, color, still, frozen);
}
// From the lip to the foot, or only part of the way. No two skirts of a pillar are equally long.
function skirts(y, { x, z, top, foot, r, tiers, color, salt, hang = false }) {
  const path = [],
    drop = top - foot,
    cuts = Array.from({ length: tiers + 1 }, (_, i) =>
      i % tiers ? (i + 0.6 * (y.rand() - 0.5)) / tiers : i / tiers);
  for (let i = 0; i < tiers; i++)
    for (const s of [0, 0.55, 1]) {
      const t = cuts[i] + s * (cuts[i + 1] - cuts[i]),
        // The ice comes over the lip in a bow, and the lower it is the further it stands out.
        bow = 1 - (1 - Math.min(1, t * 6)) ** 2,
        thin = hang ? 1 - 0.92 * t : 1 - 0.3 * sin(t * Math.PI) + 0.4 * t * t,
        // A skirt comes out from high up under the last one.
        tuck = i && !s ? 0.5 : 0;
      path.push([
        x + 0.14 * sin(t * 7 + salt), top - drop * t + tuck, z + 1.1 * (bow - 1) + 0.75 * t,
        r * thin * (0.86 + 0.2 * s ** 1.4), i || s ? 0.16 + 0.7 * s ** 1.7 : 0.9,
        s === 1 && t < 0.99 ? 0.3 : 0,
      ]);
    }
  if (hang) path.push([path.at(-1)[0], foot - 0.5, path.at(-1)[2], 0, 1]);
  pillar(y, path, color, salt);
  return path;
}
const icicle = (y, x, h, z, long, r, salt) =>
  pillar(
    y, [[x, h + 0.1, z, r, 0.35], [x, h - long * 0.45, z, r * 0.62, 0.6], [x, h - long, z, 0, 1]], 0xb6e4fb,
    salt, 5
  );

export function icefall(f, height) {
  const y = new Yard(77),
    half = f.w + 1.2,
    foot = f.foot - 0.5;
  y.at(f.x, 0, f.z, 0, () => {
    // Old ice behind, dark and grown together, and the thick pillars in front of it.
    for (let k = 0; k < 13; k++)
      skirts(y, {
        x: ((k + 0.5) / 13 - 0.5) * 2 * half, z: -0.9 - 0.2 * (k % 2), top: f.top + 0.05 * (k % 3), foot,
        r: 0.78 + 0.14 * y.rand(), tiers: 1 + (k % 3), color: 0x5aaade, salt: k * 1.7 + 0.4,
      });
    const hems = [];
    for (let k = 0; k < 7; k++) {
      const x = ((k + 0.25 + 0.5 * y.rand()) / 7 - 0.5) * 2 * (half - 0.35);
      hems.push(...skirts(y, {
        x, z: -0.3 + 0.3 * y.rand(), top: f.top + 0.12, foot, r: 0.5 + 0.4 * y.rand(), tiers: 2 + (k * 2) % 3,
        color: [0x86cdf4, 0x74bdec, 0x9bd8f7][k % 3], salt: k * 2.3 + 1.1,
      }).filter((p) => p[5]));
    }
    // What the pillars have not reached yet: ice hangs from the lip and grows up from below.
    for (let k = 0; k < 9; k++) {
      const x = ((k + 0.2 + 0.6 * y.rand()) / 9 - 0.5) * 2 * (half - 0.2),
        long = 1.4 + 3 * y.rand() ** 1.6;
      skirts(y, {
        x, z: 0.35 + 0.35 * y.rand(), top: f.top + 0.1, foot: f.top - long, r: 0.2 + 0.07 * long,
        tiers: 2 + (long > 2.6), color: 0xa9defa, salt: k * 3.1 + 0.7, hang: true,
      });
    }
    // Fine icicles hang from the lip and from the hem of every skirt.
    for (let k = 0; k < 24; k++)
      icicle(
        y, (
          (k + y.rand()) / 24 - 0.5
        ) * 2 * half, f.top - 1 - 0.4 * y.rand(), 0.1 + 0.2 * y.rand(), 0.5 + 0.9 * y.rand(), 0.07, k * 1.3
      );
    for (const [i, [x, h, z, r]] of hems.entries())
      for (const a of [-0.95, -0.35, 0.2, 0.85])
        icicle(y, x + r * 0.9 * sin(a), h + 0.1, z + r * 0.9 * cos(a), 0.4 + 0.8 * y.rand(), 0.075, i + a);
    // Broken ice at the foot, half under the snow, and young pillars that grow out of it.
    const ground = (x, z) => height.land(f.x + x, f.z + z),
      size = new T.Matrix4();
    for (let k = 0; k < 8; k++) {
      const x = ((k + y.rand()) / 8 - 0.5) * 2 * (half + 0.2),
        z = 1 + 0.5 * y.rand(),
        tall = 0.7 + 1.7 * y.rand() ** 1.5,
        h = ground(x, z) - 0.25;
      pillar(
        y, [
          [x, h, z, 0.2 + 0.17 * tall, 0.2], [x, h + tall * 0.5, z, 0.09 + 0.13 * tall, 0.66],
          [x, h + tall, z, 0, 1],
        ],
        0xa4dcf8, k * 2.9, 6
      );
    }
    for (let k = 0; k < 15; k++) {
      const x = ((k + y.rand()) / 15 - 0.5) * 2 * (half + 1),
        z = 1.4 + 1.5 * y.rand(),
        s = k % 3 ? 0.4 + 0.35 * y.rand() : 0.85 + 0.4 * y.rand();
      y.at(x, ground(x, z) + 0.12 * s, z, k * 2.1, () => {
        y.pour(broken(k % 3 ? 'stone' : 'block', k, true), 0x4a8fc4, size.makeScale(s, s, s), frozen);
        if (k % 3 !== 1) y.part(
          'drift', 0xffffff, 0, 0.24 * s, -0.1 * s, 1.12 * s, 0.42 * s, 0.95 * s, 0, k, 0, snowy
        );
      }, 1, 0.24 * sin(k * 3), 0.2 * cos(k * 5));
    }
    for (let k = 0; k < 9; k++) {
      const x = ((k + 0.5) / 9 - 0.5) * 2 * (half + 0.7),
        z = 1.5 + 0.5 * sin(k * 2.2);
      y.part(
        'drift', 0xffffff, x, ground(x, z) - 0.05, z, 1.5 + 0.4 * sin(k), 0.55 + 0.2 * cos(k * 3), 1.2, 0, k,
        0, snowy
      );
    }
    // New snow lies on the lip and bulges over it.
    for (const [z, wide] of [[-0.42, 0.5], [-1.05, 0.62]])
      y.sweep(
        Array.from({ length: 23 }, (_, i) => {
          const u = i / 11 - 1;
          return [
            u * (half + 0.6), f.top + 0.05 + 0.1 * sin(i * 1.9) - 0.3 * u ** 6, z + 0.12 * sin(i * 1.3),
            wide * (1 + 0.22 * sin(i * 2.6 + z)) * (1 - 0.6 * u ** 8),
          ];
        }),
        0xffffff, { sides: 9, tile: snowy, hint: [0, 1, 0] }
      );
  });
  return y;
}
