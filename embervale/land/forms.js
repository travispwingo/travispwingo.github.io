// The shape of single countries, finer than the cells of the map: ridges with one steep face, terraces, table
// hills, pillars, grave mounds, tors, fens. Every land has one of them, strongly. Each form takes a place,
// the height that the map gives it, how steep the land is there, and answers a new height. None of them asks
// a neighbour.
import { imul, floor, sqrt, abs, min, max, clamp, mix, smooth, hash, noise, layers, crests,
  cosTurn } from './numbers.js';

// Steps in the height itself: treads that lie nearly flat and faces between them. `face` is the share of a
// rung that climbs, `keep` how much of the old slope the treads hold.
function stepped(h, rung, face, keep, shift) {
  const t = h / rung + shift,
    k = floor(t),
    f = t - k,
    climb = smooth(0.5 - face, 0.5 + face, f);
  return (mix(k + climb, t, keep) - shift) * rung;
}
// A crowd of scattered things, one in some of the squares of `size` metres. `each` answers how high one of
// them lifts a place that lies (dx, dz) from its middle; `r` is a number of its own. The highest wins, so
// that two may lean on one another. Nothing may reach farther than five sixths of a square.
function crowd(x, z, size, share, salt, each) {
  const i = floor(x / size - 0.5),
    j = floor(z / size - 0.5);
  let most = 0;
  for (let b = 0; b <= 1; b++)
    for (let a = 0; a <= 1; a++) {
      const r = hash(i + a, j + b, salt);
      if ((r & 255) >= share * 256) continue;
      const dx = x - (i + a + 0.35 + (((r >>> 8) & 1023) / 1023) * 0.3) * size,
        dz = z - (j + b + 0.35 + (((r >>> 18) & 1023) / 1023) * 0.3) * size,
        up = each(dx, dz, hash(i + a, j + b, salt + 1));
      if (up > most) most = up;
    }
  return most;
}

// `m` is the open country here, 0 beside water and near the heart, 1 where a form may show itself fully.
// `way` holds the direction in which the ridges of this land run.
export const FORMS = {
  // Long soft hills.
  downs(x, z, h, slope, m, way, salt) {
    const u = x * way[0] + z * way[1],
      v = z * way[0] - x * way[1],
      a = noise(u / 420, v / 190, salt),
      b = noise(x / 130 + 5, z / 130, salt + 1);
    return h + m * (9 * (a + 0.35) * (1 - 0.5 * smooth(0.2, 0.6, slope)) + 1.8 * b);
  },
  // Hills that rise gently for a long way and break off in a face of rock: good roads on one side, a view on
  // the other.
  scarp(x, z, h, slope, m, way, salt) {
    const u = x * way[0] + z * way[1],
      v = z * way[0] - x * way[1],
      bent = v / 430 + 0.42 * noise(u / 700, v / 900, salt) + 0.05 * noise(u / 90, v / 90, salt + 1),
      k = floor(bent),
      f = bent - k,
      high = 25 * smooth(-0.28, 0.22, noise(u / 560 + k * 7.7, k * 3.1, salt + 2)),
      face = 0.045,
      ramp = f < 1 - face ? (f / (1 - face)) * (0.55 + (0.45 * f) / (1 - face)) : 1 - smooth(1 - face, 1, f);
    let lift = ramp * high;
    if (f >= 1 - face) lift = mix(lift, stepped(lift, 8, 0.2, 0.15, 0.3), 0.8);
    return h + m * lift;
  },
  // Stairs of meadow with stone faces, following the hill.
  terraces(x, z, h, slope, m, way, salt) {
    const shift = 0.55 * noise(x / 170, z / 170, salt),
      rung = 4.6,
      some = m * smooth(-0.3, 0.05, noise(x / 380, z / 380, salt + 1)) * smooth(0.02, 0.07, slope);
    return mix(h, stepped(h, rung, 0.09, 0.14, shift), some * (1 - smooth(0.55, 0.85, slope)));
  },
  // Table hills with two bands in their walls and a skirt of fallen stone, and flat floors between them.
  mesas(x, z, h, slope, m, way, salt) {
    const n = layers(x / 520, z / 520, salt, 3) * 1.25 + 0.1 * noise(x / 60, z / 60, salt + 4),
      foot = smooth(-0.1, 0.1, n),
      one = smooth(0.1, 0.125, n),
      two = smooth(0.2, 0.222, n),
      three = smooth(0.42, 0.445, n);
    return h + m * (6 * foot + 14 * one + 17 * two + 13 * three);
  },
  // Groves of stone pillars, broken and flat on top, on a skirt of fallen rock.
  towers(x, z, h, slope, m, way, salt) {
    const many = smooth(-0.08, 0.22, noise(x / 460, z / 460, salt + 2)),
      base = h + m * 7 * noise(x / 190, z / 190, salt + 3);
    if (!many) return base;
    const rag = 0.2 * noise(x / 21, z / 21, salt + 4) + 0.1 * noise(x / 8, z / 8, salt + 5);
    return (
      base +
      m *
        crowd(x, z, 150, 0.7, salt, (dx, dz, r) => {
          const w = 24 + ((r & 31) * 3) / 4,
            u = dx * 0.85 + dz * ((((r >>> 5) & 7) - 3.5) * 0.14),
            d = sqrt(u * u + dz * dz) / w + rag;
          if (d > 1.7) return 0;
          const tall = (24 + ((r >>> 8) & 31)) * many,
            skirt = max(0, 1.7 - d) / 1.7;
          return skirt * skirt * 9 + tall * (0.6 * smooth(0.86, 0.68, d) + 0.4 * smooth(0.55, 0.4, d + rag))
            - 2 * d;
        })
    );
  },
  // Long low mounds that all lie the same way, in swarms.
  barrows(x, z, h, slope, m, way, salt) {
    const u = x * way[0] + z * way[1],
      v = z * way[0] - x * way[1],
      swell = 9 * noise(u / 420, v / 260, salt + 3),
      many = smooth(-0.2, 0.15, noise(x / 460, z / 460, salt + 2));
    if (!many) return h + m * swell;
    return (
      h +
      m *
        (swell +
          many *
            crowd(u * 0.42, v, 84, 0.8, salt, (dx, dz, r) => {
              const w = 24 + (r & 15),
                t = 1 - (dx * dx + dz * dz) / (w * w);
              return t > 0 ? t * sqrt(t) * (6 + ((r >>> 4) & 5)) : 0;
            }))
    );
  },
  // Rounded heights crowned with piles of great stones.
  tors(x, z, h, slope, m, way, salt) {
    const base = h + m * 11 * (noise(x / 330, z / 330, salt + 3) + 0.2),
      rag = 0.16 * noise(x / 24, z / 24, salt + 4);
    return (
      base +
      m *
        crowd(x, z, 260, 0.75, salt, (dx, dz, r) => {
          const d = sqrt(dx * dx + dz * dz) / (100 + (r & 63) * 0.6),
            hill = max(0, 1 - d * d);
          return hill * hill * (13 + ((r >>> 6) & 15)) + 5.5 * smooth(0.27, 0.2, d + rag)
            + 5 * smooth(0.15, 0.09, d + rag * 0.7);
        })
    );
  },
  // Broken crests and buttresses, with bands of rock where the face is steep. On level ground long backs of
  // rock, all lying one way, each with a broken crown.
  crags(x, z, h, slope, m, way, salt) {
    const steep = smooth(0.12, 0.55, slope),
      back = noise((x * way[0] + z * way[1]) / 260, (z * way[0] - x * way[1]) / 105, salt + 8),
      crown = smooth(0.25, 0.3, back + 0.07 * noise(x / 23, z / 23, salt + 9)),
      up =
        h + 30 * steep * (crests(x / 340, z / 340, salt, 3) - 0.35) +
        (1 - steep) * (7 * noise(x / 240, z / 240, salt + 6) + 10 * smooth(0.02, 0.36, back) + 5.5 * crown),
      some = steep * smooth(0, 0.3, noise(x / 330, z / 330, salt + 7));
    return mix(h, mix(up, stepped(up, 34, 0.15, 0.4, 0.5 * noise(x / 260, z / 260, salt + 5)), some), m);
  },
  // A ring of black walls round a sunken floor, with ribs running down from it, and small cones about.
  crater(x, z, h, slope, m, way, salt) {
    const base = h + m * 8 * layers(x / 300, z / 300, salt + 3, 2),
      rag = 0.1 * noise(x / 60, z / 60, salt + 4),
      ribs = 0.8 + 0.2 * crests(x / 60, z / 60, salt + 5, 2);
    return (
      base +
      m *
        crowd(x, z, 760, 0.6, salt, (dx, dz, r) => {
          const w = 110 + (r & 63) * 1.6,
            q = sqrt(dx * dx + dz * dz) / w + rag,
            high = 34 + ((r >>> 6) & 31),
            out = max(0, 1 - (q - 1) / 1.1);
          if (q > 1) return out * out * high * ribs;
          return stepped(high * mix(0.12, 1, smooth(0.55, 1, q)), 12, 0.16, 0.2, 0.1);
        })
    );
  },
  // Wet flats: low humps and sunken places, never much above the water.
  fen(x, z, h, slope, m, way, salt) {
    const flat = mix(h, h * 0.55 + 0.8, m * (1 - smooth(0.05, 0.2, slope)) * (1 - smooth(14, 40, h)));
    return flat + m * (1.5 * noise(x / 46, z / 46, salt) + 0.7 * noise(x / 15, z / 15, salt + 1));
  },
};

// Level ground breathes: long waves, two to four metres from trough to crest, that hide what lies behind the
// next one and lift something into sight. Where the land climbs of itself there are none.
export function swells(x, z, slope, salt) {
  const still = 1 - smooth(0.08, 0.22, slope);
  if (still <= 0) return 0;
  const bend = 40 * noise(x / 190, z / 190, salt + 2);
  return still * (5.4 * noise((x + bend) / 108, (z - bend) / 108, salt) + 2 * noise(x / 41, z / 41, salt + 1));
}

// The nine points around a place that the gullies start from, x and z of each. Whoever asks for a whole square of
// land asks for the same ones hundreds of times, so the last few thousand are kept.
const KEPT = 4096,
  starts = new Float64Array(KEPT * 18),
  whose = new Int32Array(KEPT * 3).fill(0x7fffffff);
function startsAt(i, j, salt) {
  const slot = (imul(i, 73856093) ^ imul(j, 19349663) ^ imul(salt, 83492791)) & (KEPT - 1),
    o = slot * 18,
    w = slot * 3;
  if (whose[w] === i && whose[w + 1] === j && whose[w + 2] === salt) return o;
  whose[w] = i;
  whose[w + 1] = j;
  whose[w + 2] = salt;
  let n = o;
  for (let b = -1; b <= 1; b++)
    for (let a = -1; a <= 1; a++) {
      const r = hash(i + a, j + b, salt);
      starts[n++] = i + a + 0.5 + ((r & 65535) / 65536 - 0.5) * 0.8;
      starts[n++] = j + b + 0.5 + ((r >>> 16) / 65536 - 0.5) * 0.8;
    }
  return o;
}
// Water runs down every steep face and cuts it: stripes down the slope, each finer set steered by the one
// before.
export function gullies(x, z, dx, dz, salt, size, n) {
  let h = 0,
    amp = 1;
  for (let k = 0; k < n; k++) {
    const px = x / size,
      pz = z / size,
      i = floor(px),
      j = floor(pz),
      len = sqrt(dx * dx + dz * dz) + 1e-6,
      ux = dz / len,
      uz = -dx / len;
    let c = 0,
      s = 0,
      w = 0;
    for (let o = startsAt(i, j, (salt + k) | 0), end = o + 18; o < end; o += 2) {
      const qx = starts[o] - px,
        qz = starts[o + 1] - pz,
        d = qx * qx + qz * qz;
      if (d >= 1.6) continue;
      const f = (1 - d / 1.6) * (1 - d / 1.6),
        t = (qx * ux + qz * uz) * 1.7;
      c += f * cosTurn(t);
      s += f * cosTurn(t - 0.25);
      w += f;
    }
    const steep = len / (len + 0.35),
      turn = (s / w) * amp * steep * 0.9;
    h += amp * (c / w) * steep;
    dx += ux * turn;
    dz += uz * turn;
    amp *= 0.42;
    size *= 0.45;
  }
  return h;
}
