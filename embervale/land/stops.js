// The places where something small is to be seen: scenes beside the way, a mark at every fork and where the
// path to a giant begins, somebody's boat at the bank next to a bridge. They are found by walking all roads
// from one end to the other, because whoever travels meets the land from the road; a rarer sort lies off it,
// at the end of a path of its own, and the rarest in the wild where no road leads. The list is worked out
// once for a continent. What stands at a place is dealt by works/scenes.js.
import { SALT } from './salts.js';
import { KINDS } from './kinds.js';
import { SEA, outside } from './stamp.js';
import { N, middle } from './grid.js';
import { survey, natureAt, landAt, waterAt } from './tile.js';
import { climbTo, climbsOf } from './climbs.js';
import { borrowed, keyAt } from './runout.js';
import { lairs } from './lairs.js';
import { bins, lakeGap, near, nearest, squareAt } from './rivers.js';
import { floor, sqrt, abs, min, max, smooth, hash, chance, saltOf, dirs } from './numbers.js';

// Metres. Whatever is dealt stays within REACH of its place, and nothing wild grows there.
export const REACH = 7.5;
const STEP = 150, // no two places beside one road are closer than this
  LONGEST = 250, // and no further apart, where the ground allows it
  WILD = 760;

const found = new WeakMap(),
  span2 = (x, z) => x * x + z * z;
// Answers { list, paths, camps }: `list` of { id, kind, x, z, y, dx, dz, slope, wide, land, number, order,
// from }, where kind is fork, road, verge, bank, hilltop, quiet or wood, dx, dz the way it faces (the road,
// or out over the water), `wide` how far the other shore is, `land` the number of its land, `from` the spot
// on the road next to it and `sights` others from where it should be seen. `paths` holds the pieces of the
// trodden ways, as those of a road.
export function stops(c) {
  if (!found.has(c)) found.set(c, find(c));
  return found.get(c);
}
// Whoever has the answer from the worker already hands it over, and nobody finds it again: it takes half a
// second.
export const told = (c, marks) => found.set(c, marks);

function find(c) {
  const { height } = survey(c),
    salt = saltOf(c.root, SALT.stop),
    list = [],
    trails = [],
    p = c.roads.parts,
    spots = new Map(); // squares of 60 m -> places in them
  const wet = (x, z) => {
    let gap = nearest(c.rivers, x, z) ? near.gap : 99;
    const k = squareAt(x, z);
    for (let q = c.lakeBins.first[k]; q < c.lakeBins.first[k + 1]; q++)
      gap = min(gap, lakeGap(c.lakes[c.lakeBins.list[q]], x, z));
    const y = height(x, z);
    return y < SEA + 3 ? min(gap, (y - SEA - 0.3) * 4) : gap;
  };
  const roadGap = (x, z) =>
    min(nearest(c.roads, x, z) ? near.gap : 99, c.climbs && nearest(c.climbs, x, z) ? near.gap : 99);
  // Rise over run across a place of this size.
  const lean = (x, z, r) => {
    const e = height(x + r, z) - height(x - r, z),
      s = height(x, z + r) - height(x, z - r),
      y = height(x, z),
      // A step or a hollow within it counts as well.
      m = max(abs(height(x + r, z) + height(x - r, z) - 2 * y), abs(height(x, z + r) + height(x, z - r) - 2 *
          y));
    return max(sqrt(e * e + s * s) / (2 * r), m / r);
  };
  function apart(x, z, reach) {
    const n = floor(reach / 60) + 1,
      i0 = floor(x / 60),
      j0 = floor(z / 60);
    let least = 1e9;
    for (let j = j0 - n; j <= j0 + n; j++)
      for (let i = i0 - n; i <= i0 + n; i++)
        for (const s of spots.get(i * 4096 + j) ?? [])
          least = min(least, (s.x - x) * (s.x - x) + (s.z - z) * (s.z - z));
    return sqrt(least);
  }
  const free = (x, z, reach, gap = 4.5) => {
    if (outside(x, z) < 14 || abs(x) > 5900 || abs(z) > 6100) return false;
    if (roadGap(x, z) < gap) return false;
    for (const f of c.feet) if ((f.x - x) * (f.x - x) + (f.z - z) * (f.z - z) < (f.r + 12) * (f.r +
        12)) return false;
    return apart(x, z, reach) >= reach;
  };
  const inTown = (x, z, r = 50) => c.pads.some((t) => (t.x - x) * (t.x - x) + (t.z - z) * (t.z - z) < r * r);
  function put(kind, x, z, dx, dz, more = {}) {
    const d = sqrt(dx * dx + dz * dz) + 1e-9,
      // Before the gates of the heart people do what suits its region: nobody clips tea in the ash.
      region = borrowed(c, x, z, 0.5),
      s = { id: 's:' + list.length, kind, x, z, y: height(x, z), dx: dx / d, dz: dz / d,
        ...(region >= 0 && { kin: keyAt(c, region) }),
        // Beside water only the bank counts, not what lies below.
        slope: kind === 'bank' ? lean(x - (dx / d) * 3, z - (dz / d) * 3, 3) : lean(x, z, 4), wide: 0,
          land: landAt(c, x, z).id, number: hash(floor(x), floor(z), salt + 1),
        ...more },
      key = floor(x / 60) * 4096 + floor(z / 60);
    list.push(s);
    if (!spots.has(key)) spots.set(key, []);
    spots.get(key).push(s);
    return s;
  }

  // The bank next to a place: walks to the water's edge, and asks that it is deep enough there for a boat and
  // that the bank is no cliff. Answers { x, z, dx, dz, wide } or null.
  function bank(x, z, most = 60) {
    let gap = wet(x, z);
    for (let i = 0; i < 12 && abs(gap - 0.2) > 0.12; i++) {
      const dx = wet(x + 1, z) - wet(x - 1, z),
        dz = wet(x, z + 1) - wet(x, z - 1),
        d = sqrt(dx * dx + dz * dz);
      if (d < 0.2 || d > 9 || gap > most) return null;
      x -= (dx / d) * (gap - 0.2) * 0.8;
      z -= (dz / d) * (gap - 0.2) * 0.8;
      gap = wet(x, z);
    }
    if (abs(gap - 0.2) > 0.3) return null;
    const dx = wet(x - 1, z) - wet(x + 1, z),
      dz = wet(x, z - 1) - wet(x, z + 1),
      d = sqrt(dx * dx + dz * dz),
      out = (r) => waterAt(c, x + (dx / d) * r, z + (dz / d) * r);
    if (d < 0.2) return null;
    // Under the outer end of a jetty, and halfway to it.
    if ((out(4.6)?.depth ?? 0) < 0.45 || (out(2.8)?.depth ?? 0) < 0.25) return null;
    const { level } = out(4.6),
      y = height(x, z);
    if (y - level > 1.1 || height(x - (dx / d) * 4, z - (dz / d) * 4) - level > 2.4) return null;
    let wide = 5;
    while (wide < 40 && (out(wide)?.depth ?? 0) > 0) wide++;
    return { x, z, dx: dx / d, dz: dz / d, wide, level };
  }

  // ——— Forks ———
  const lines = [],
    knots = new Map(),
    knot = (o, x, z, line, end) => {
      const key = floor(p[o] + 0.5) + ',' + floor(p[o + 1] + 0.5);
      if (!knots.has(key)) knots.set(key, { x: p[o], z: p[o + 1], ways: [] });
      const d = sqrt((x - p[o]) * (x - p[o]) + (z - p[o + 1]) * (z - p[o + 1])) + 1e-9;
      knots.get(key).ways.push([(x - p[o]) / d, (z - p[o + 1]) / d]);
    };
  for (let o = 0; o < p.length; o += 8) {
    const goes = o && abs(p[o] - p[o - 4]) + abs(p[o + 1] - p[o - 3]) < 0.01;
    if (!goes) lines.push([]);
    lines[lines.length - 1].push(o);
  }
  for (const line of lines) {
    const first = line[0],
      last = line[line.length - 1];
    knot(first, p[first + 4], p[first + 5]);
    knot(last + 4, p[last], p[last + 1]);
  }
  for (const { x, z, ways } of knots.values()) {
    if (ways.length < 3 || inTown(x, z, 80)) continue;
    // In the widest corner between the ways, where everybody who comes sees it before he has to choose.
    let best = 1,
      turn = -1;
    for (let k = 0; k < 32; k += 2) {
      let most = -1;
      for (const [a, b] of ways) most = max(most, a * dirs[k] + b * dirs[k + 1]);
      if (most < best) {
        best = most;
        turn = k;
      }
    }
    for (const r of [8, 11, 15]) {
      const px = x + dirs[turn] * r,
        pz = z + dirs[turn + 1] * r;
      if (!free(px, pz, 60, 4) || wet(px, pz) < 5 || lean(px, pz, 4) > 0.26) continue;
      put('fork', px, pz, x - px, z - pz, { from: [x, z] });
      break;
    }
  }

  // The path to a giant begins at a mark, and before the last steps there is a place to stay and look at him.
  for (const f of c.feet) {
    const { first, count, foot } = climbTo(c, f.id),
      q = climbsOf(c).parts;
    if (!count) continue;
    const start = first * 8,
      ex = q[start + 12] - foot[0],
      ez = q[start + 13] - foot[1],
      e = sqrt(ex * ex + ez * ez) + 1e-9;
    corner: for (const r of [9, 12, 16])
      for (const side of [1, -1])
        for (const on of [0.75, 0.3, 1.2]) {
          const px = foot[0] + (ex / e) * r * on - (ez / e) * side * r * 0.8,
            pz = foot[1] + (ez / e) * r * on + (ex / e) * side * r * 0.8;
          if (!free(px, pz, 40, 4) || inTown(px, pz, 80) || wet(px, pz) < 5 || lean(px, pz,
            4) > 0.26) continue;
          put('fork', px, pz, foot[0] - px, foot[1] - pz, { from: foot });
          break corner;
        }
    let top = first + count - 1;
    while (top > first && span2(q[top * 8] - f.x, q[top * 8 + 1] - f.z) < (f.r + 20) * (f.r + 20)) top--;
    const [x, z] = [q[top * 8], q[top * 8 + 1]];
    rest: for (const r of [11, 14, 18])
      for (const side of [1, -1]) {
        const px = x - f.dz * side * r,
          pz = z + f.dx * side * r;
        if (!free(px, pz, 40, 4.5) || wet(px, pz) < 6 || lean(px, pz, 4.5) > 0.24) continue;
        put('hilltop', px, pz, x - px, z - pz, { from: [x, z] });
        break rest;
      }
  }

  // ——— Beside every bridge ———
  for (const b of c.roads.bridges) {
    let done = false;
    for (let k = 0; k < 8 && !done; k++) {
      const h = hash(floor(b.x), floor(b.z) * 8 + k, salt + 2),
        end = h & 1 ? 1 : -1,
        side = h & 2 ? 1 : -1,
        down = 17 + ((h >>> 8) & 15),
        x = b.x + b.c * end * b.long * 0.42 - b.s * side * down,
        z = b.z + b.s * end * b.long * 0.42 + b.c * side * down,
        at = bank(x, z);
      if (!at || !free(at.x, at.z, 90, 7) || lean(at.x - at.dx * 3, at.z - at.dz * 3, 3) > 0.42) continue;
      put('bank', at.x, at.z, at.dx, at.dz, { wide: at.wide, level: at.level, from: [b.x, b.z] });
      done = true;
    }
  }

  // ——— Along the roads ———
  // The paths up to the giants are walked as well.
  const runs = lines.map((line) => [p, line]);
  for (const { first, count } of climbsOf(c).of)
    if (count) runs.push([climbsOf(c).parts, Array.from({ length: count }, (_, k) => (first + k) * 8)]);
  for (const [q, line] of runs) {
    const marks = [];
    let long = 0,
      done = 0;
    for (const o of line) {
      const dx = q[o + 4] - q[o],
        dz = q[o + 5] - q[o + 1],
        l = sqrt(dx * dx + dz * dz);
      // A mark every ten metres.
      while (done < long + l) {
        const t = (done - long) / l;
        marks.push([q[o] + dx * t, q[o + 1] + dz * t, dx / l, dz / l, q[o + 2] + (q[o + 6] - q[o + 2]) * t]);
        done += 10;
      }
      long += l;
    }
    let at = 4,
      last = 0,
      since = 0;
    while (at < marks.length - 3) {
      // The best spot of the next hundred metres that lie far enough from the last one.
      let best = 0,
        where = null;
      const until = min(marks.length - 3, at + (LONGEST - STEP) / 10);
      for (let k = at; k < until; k++) {
        const [x, z, dx, dz, y] = marks[k];
        if (outside(x, z) < 10 || inTown(x, z, 84)) continue;
        const a = marks[max(0, k - 5)],
          b = marks[min(marks.length - 1, k + 5)],
          bend = a[2] * b[3] - a[3] * b[2],
          crest = smooth(0.8, 3, y - (a[4] + b[4]) / 2),
          h = hash(floor(x), floor(z), salt + 3);
        for (const side of [1, -1])
          for (const r of [11.5, 16, 22 + ((h >>> 4) & 7)]) {
            // Right of the road is -dz, dx. Who comes to a bend looks straight at its outer side.
            const px = x - dz * side * r,
              pz = z + dx * side * r,
              worth = 0.5 + 0.8 * min(1, abs(bend) * 1.6) * (bend * side < 0 ? 1 : 0.2) + 0.5 * crest +
                0.25 * (((h >>> (side + 1)) & 15) / 15) - (r > 20 ? 0.12 : 0);
            if (worth <= best || !free(px, pz, 78, 5.5) || wet(px, pz) < 8.5) continue;
            const slope = lean(px, pz, 4.5);
            if (slope > 0.2 || abs(height(px, pz) - y) > 3.4) continue;
            best = worth;
            where = [px, pz, x, z, k];
          }
      }
      if (!where) {
        // On a slope, along a bank or under a cliff there is room for a post or a stone all the same.
        const k = q === p && verge(marks, at);
        at = k ? k + 9 : at + 4;
        last = k || last;
        continue;
      }
      const [px, pz, x, z, k] = where;
      // One does not see as far as the next scene, least of all in a wood or over a crest, so there is something
      // between them.
      const half = (last + k) >> 1,
        close = natureAt(c, marks[half][0], marks[half][1], 0.1).wood > 0.15 ||
          marks[half][4] - (marks[last][4] + marks[k][4]) / 2 > 2.5;
      if (q === p && last && k - last > (close ? 12 : 17)) verge(marks, half);
      last = k;
      // Seen from fifty metres before it, on both sides.
      put('road', px, pz, x - px, z - pz,
        { from: [x, z], sights: [marks[max(0, k - 5)], marks[min(marks.length - 1, k + 5)]] });
      at = k + STEP / 10;
      since++;
      // Off every second one a path leads to a place that is worth it.
      if (since % 2 === 0) aside(marks, min(marks.length - 1, k + 8));
    }
  }
  // The best spot for something small beside the next sixty metres of a road; answers its mark, or 0.
  function verge(marks, at) {
    let best = -0.4,
      where = null;
    for (let k = max(1, at - 3); k < min(marks.length - 2, at + 4); k++) {
      const [x, z, dx, dz, y] = marks[k];
      if (outside(x, z) < 10 || inTown(x, z, 84)) continue;
      for (const side of [1, -1])
        for (const r of [6.2, 7.5, 9.5, 12]) {
          const px = x - dz * side * r,
            pz = z + dx * side * r;
          if (!free(px, pz, 62, 3.55) || wet(px, pz) < 3) continue;
          const slope = lean(px, pz, 1.4),
            off = height(px, pz) - y,
            worth = 2 - slope - 0.2 * abs(off - 0.6) - 0.04 * abs(k - at) + 0.3 * chance(floor(px), floor(pz),
              salt + 6);
          if (worth <= best || slope > 1.35) continue;
          best = worth;
          where = [px, pz, x, z, k];
        }
    }
    if (!where) return 0;
    const [px, pz, x, z, k] = where;
    put('verge', px, pz, x - px, z - pz, { slope: lean(px, pz, 1.4), from: [x, z] });
    return k;
  }
  function aside(marks, k) {
    const [x, z, dx, dz] = marks[k];
    if (outside(x, z) < 60 || inTown(x, z, 120)) return;
    let best = 0.4,
      where = null;
    for (let n = 0; n < 10; n++) {
      const h = hash(floor(x) + n, floor(z), salt + 4),
        side = n & 1 ? 1 : -1,
        r = 48 + (h & 63),
        on = ((h >>> 8) & 63) - 24;
      let px = x - dz * side * r + dx * on,
        pz = z + dx * side * r + dz * on,
        kind = 'quiet',
        worth = 0.45,
        shore = null;
      if (!free(px, pz, 100, 30)) continue;
      const gap = wet(px, pz);
      if (gap < 34 && (shore = bank(px, pz, 34)) && free(shore.x, shore.z, 100, 24)) {
        px = shore.x;
        pz = shore.z;
        kind = 'bank';
        worth = 1.1;
      } else if (gap < 9 || lean(px, pz, 5) > 0.17) continue;
      else {
        const y = height(px, pz),
          rise = y - (height(px + 28, pz) + height(px - 28, pz) + height(px, pz + 28) + height(px,
              pz - 28)) / 4,
          here = natureAt(c, px, pz, 0.1, y).wood,
          back = natureAt(c, px - dz * side * 16, pz + dx * side * 16, 0.1, y).wood;
        if (rise > 1.4) [kind, worth] = ['hilltop', 0.8 + 0.1 * min(4, rise)];
        else if (back > 0.3 && here < 0.5) [kind, worth] = ['wood', 0.95];
      }
      worth += 0.2 * ((h >>> 20) & 7) / 7;
      if (worth <= best) continue;
      const way = trail(x, z, px, pz, shore ? 3 : 5.5, h);
      if (!way) continue;
      best = worth;
      where = [kind, px, pz, shore, way];
    }
    if (!where) return;
    const [kind, px, pz, shore, way] = where;
    trails.push(...way);
    put(kind, px, pz, shore ? shore.dx : x - px, shore ? shore.dz : z - pz,
      { from: [x, z], path: true, ...(shore && { wide: shore.wide, level: shore.level }) });
  }
  // The pieces of a path in two gentle bends, or null where it would get wet or climb a cliff.
  function trail(x, z, px, pz, short, h) {
    const dx = px - x,
      dz = pz - z,
      l = sqrt(dx * dx + dz * dz),
      bow = (((h >>> 12) & 15) / 15 - 0.5) * 0.34,
      n = floor(l / 7) + 2,
      out = [];
    let last = null;
    for (let i = 0; i <= n; i++) {
      const t = (i / n) * (1 - short / l),
        w = 4 * t * (1 - t) * bow + 0.05 * (t > 0.5 ? 1 : -1) * 16 * t * (1 - t) * (t - 0.5) * (h & 1 ? 1 :
            -1),
        qx = x + dx * t - dz * w,
        qz = z + dz * t + dx * w,
        y = height(qx, qz);
      if (i && wet(qx, qz) < 1.4 && i < n - 1) return null;
      if (last) {
        const e = sqrt((qx - last[0]) * (qx - last[0]) + (qz - last[1]) * (qz - last[1]));
        if (abs(y - last[2]) / e > 0.5) return null;
        out.push([last[0], last[1], last[2], 0.62, qx, qz, y, 0.62]);
      }
      last = [qx, qz, y];
    }
    return out;
  }

  // ——— In the wild ———
  for (let j = floor(-6200 / WILD); j * WILD < 6100; j++)
    for (let i = floor(-6000 / WILD); i * WILD < 6300; i++)
      for (let n = 0; n < 5; n++) {
        const h = hash(i * 8 + n, j, salt + 5),
          x = (i + 0.1 + (0.8 * (h & 65535)) / 65536) * WILD,
          z = (j + 0.1 + (0.8 * (h >>> 16)) / 65536) * WILD;
        if (height(x, z) < SEA + 1.4 || !free(x, z, 200, 60) || wet(x, z) < 10 || lean(x, z,
            5) > 0.17) continue;
        const y = height(x, z),
          rise = y - (height(x + 28, z) + height(x - 28, z) + height(x, z + 28) + height(x, z - 28)) / 4,
          turn = (h & 15) * 2;
        put(rise > 1.4 ? 'hilltop' : natureAt(c, x, z, 0.1, y).wood > 0.3 ? 'wood' : 'quiet', x, z,
            dirs[turn],
          dirs[turn + 1], { wild: true });
        break;
      }
  // Where outlaws and rare beasts live, and the way that is worn to them.
  const camps = lairs(c, list);
  for (const { path, kind, x, z, y, r, dx, dz } of camps) {
    trails.push(...path);
    // In the middle of a camp the soil is trodden bare as before a door. Feet do that, not carts: many tracks
    // lie side by side, each as long as the yard is there, a little more or less.
    if (kind === 'haunt') continue;
    const wide = r * 0.47;
    for (let a = 2.2 - wide, k = 0; a < wide - 1; a += 3.6, k++) {
      const long = sqrt(max(1, wide * wide - a * a)),
        h = hash(k + floor(x), floor(z), salt),
        from = -long * (0.75 + (h & 63) / 180),
        to = long * (0.75 + ((h >> 6) & 63) / 180),
        [mx, mz] = [x + dx * a, z + dz * a];
      trails.push([mx - dz * from, mz + dx * from, y, 2.3, mx - dz * to, mz + dx * to, y, 2.3]);
    }
  }
  const paths = Float32Array.from([...trails.flat(), ...climbsOf(c).parts]);
  return { list, camps, paths: { parts: paths, bins: bins(paths, 8, 6, 3) }, spots };
}
