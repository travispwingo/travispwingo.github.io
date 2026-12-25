// Paints made land as an old map on parchment: washes for the kinds of land, ink along the coast, mountains
// and trees where they really stand, rivers, roads, villages and giants. One piece at a time and in small
// steps, so that nobody waits for it. Two sheets come of each: the blank one, with paper, sea and coast, that
// everybody may see, and the drawn one, of which a hero sees as much as he has walked. charts.js lays them
// over one another.
import { KINDS, SPAN, HEART, ORIGIN, survey, lakeGap, hash, chance, noise, layers, smooth, clamp,
  mix } from './world.js';
import { parchment as vellum } from './trim.js';
import { sepia, realms, dangers, shapes } from './tables/sepia.js';
import * as draw from './glyphs.js';
import { wonder } from './wonders.js';

const { rgba, blend, INK } = draw;
const { min, max, floor, hypot, ceil } = Math;
export const leaf = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
};
// Every three milliseconds the page may do something else.
const resting = () => {
  let since = performance.now();
  return function* () {
    if (performance.now() - since < 3) return;
    yield;
    since = performance.now();
  };
};
let paper;
const under = (x, z) => x > HEART.left - 30 && x < HEART.right + 30 && z > HEART.top - 30 && z < HEART.bottom;

// `x` and `z` are the corner in metres, `w` and `h` the size in points, `k` the points of a metre, and `u`
// says how large things are drawn. With `sea` the open water gets its title, compass, ships and beasts.
export function* parchment(made, { x: left, z: top, w, h, k, u, sea = false }) {
  const rest = resting(),
    blank = leaf(w, h),
    drawn = leaf(w, h),
    page = { made, left, top, w, h, k, u, rest, X: (x) => (x - left) * k, Y: (z) => (z - top) * k };
  const land = yield* washes(page, blank, drawn);
  yield* coast(page, land, [blank.getContext('2d'), drawn.getContext('2d')]);
  const g = drawn.getContext('2d');
  yield* waters(page, g);
  yield* ways(page, g);
  yield* scenery(page, g);
  const at = (x, y) => [x / k + left, y / k + top],
    open = sea ? yield* deep(page, land, blank.getContext('2d'), g) : { kept: [], seas: [] };
  return {
    blank, drawn, x0: left, z0: top, k, u, w, h,
    // In metres: what is drawn on the sea, as boxes, and where there is room for the names of the seas.
    kept: open.kept.map(([a, b, c, d]) => [...at(a, b), ...at(c, d)]),
    seas: open.seas.map(({ name, x, y }) => ({ name, x: at(x, y)[0], z: at(x, y)[1] })),
  };
}

/* Paper, sea and washes */

// Works on a field of half the size: how high the ground stands at each point, and how far the coast is.
function* washes({ made, left, top, w, h, k, u, rest }, blank, drawn) {
  const n = w >> 1,
    m = h >> 1,
    all = n * m,
    { n: N, cell: CELL, sea } = made,
    high = new Float32Array(all).fill(-20),
    tint = new Uint8ClampedArray(all * 3),
    lord = new Uint8Array(all).fill(9),
    owner = new Uint8Array(all).fill(255),
    { open } = survey(made),
    // Out on the sea nobody needs to ask.
    dry = (x, z) => {
      const i = floor((x - ORIGIN[0]) / CELL),
        j = floor((z - ORIGIN[1]) / CELL);
      if (i < 2 || j < 2 || i > N - 3 || j > N - 3) return false;
      for (let b = -2; b < 3; b += 2) for (let a = -2; a < 3; a += 2) if (!sea[(j + b) * N + i + a]) return true;
      return false;
    };
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < n; i++) {
      const x = (i * 2 + 1) / k + left,
        z = (j * 2 + 1) / k + top,
        o = j * n + i,
        within = under(x, z);
      if (!within && !dry(x, z)) continue;
      const b = open(x, z);
      high[o] = within ? 5 : b.h - 0.35;
      if (high[o] <= 0) continue;
      let r = 0,
        gr = 0,
        bl = 0,
        most = 0;
      for (let e = 0; e < b.count; e++) {
        const l = made.lands[b.land[e]],
          kind = KINDS[l.kind],
          s = b.share[e],
          wood = kind.wood * smooth(-0.3, 0.3, layers(x / 420, z / 420, 77, 2)),
          colour = blend(kind.ground, kind.leaf, wood * 0.75);
        r += s * (colour >> 16);
        gr += s * ((colour >> 8) & 255);
        bl += s * (colour & 255);
        if (s > most) {
          most = s;
          lord[o] = l.realm;
          owner[o] = l.id;
        }
      }
      // Light from the north-west, only a breath of it: the drawn mountains do the rest.
      const light = clamp(1 - (b.dx + b.dz) * 0.42, 0.72, 1.2) * 1.12;
      // Cooler than they are: the paper under them is warm.
      tint[o * 3] = r * light * 0.95;
      tint[o * 3 + 1] = gr * light * 1.04;
      tint[o * 3 + 2] = bl * light * 1.16;
    }
    yield* rest();
  }
  const page = { n, m, rest },
    shore = yield* distances(page, high, (a, b) => a > 0 !== b > 0),
    border = yield* distances(page, lord, (a, b) => a !== b && a < 9 && b < 9),
    fence = yield* distances(page, owner, (a, b) => a !== b && a < 255 && b < 255);
  // Both are laid over the paper like glass: what is white leaves it as it is. Under the sea the paper is
  // paler.
  const [wash, bare, tide] = [0, 1, 2].map(() => leaf(n, m)),
    [gw, gb, gt] = [wash, bare, tide].map((c) => c.getContext('2d')),
    [one, two, three] = [gw, gb, gt].map((c) => c.createImageData(n, 1)),
    brine = [sepia.brine >> 16, (sepia.brine >> 8) & 255, sepia.brine & 255];
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < n; i++) {
      const o = j * n + i,
        a = (i * 2 + 1 + left * k) / u,
        b = (j * 2 + 1 + top * k) / u,
        far = shore[o] / u;
      let R, G, B;
      if (high[o] > 0) {
        const near = smooth(26, 0, far) * 0.16,
          q = border[o] / u,
          // A band of its colour along the edge of a kingdom, a row of dots between two lands.
          line = lord[o] < 9 ? smooth(20, 3, q) * 0.62 : 0,
          dot = fence[o] / u < 1.6 && q > 3 && noise(a / 4.2, b / 4.2, 14) > -0.12 ? 0.62 : 1,
          colour = realms[lord[o]] ?? 0,
          grain = 0.94 + 0.1 * layers(a / 60, b / 60, 11, 3),
          by = (t, s) => 255 * mix(1, min(1, (t * grain) / 255), 0.78) * (1 - near) * mix(1,
            s / 255 + 0.12, line) * dot;
        R = by(tint[o * 3], colour >> 16);
        G = by(tint[o * 3 + 1], (colour >> 8) & 255);
        B = by(tint[o * 3 + 2], colour & 255);
        const pale = 255 * (1 - near);
        two.data.set([pale, pale, pale, 255], i * 4);
        three.data[i * 4 + 3] = 0;
      } else {
        // The sea is deep blue at the shore and pales outward, as painters of maps have always had it.
        const t = 0.46 + 0.5 * smooth(105, 0, far + 10 * layers(a / 45, b / 45, 12, 2)),
          wave = 1 + 0.035 * noise(a / 60, b / 7, 13);
        R = 255 * mix(1, 0.4, t) * wave;
        G = 255 * mix(1, 0.7, t) * wave;
        B = 255 * mix(1, 0.94, t) * wave;
        two.data.set([R, G, B, 255], i * 4);
        three.data.set([...brine, 140], i * 4);
      }
      one.data.set([R, G, B, 255], i * 4);
    }
    gw.putImageData(one, 0, j);
    gb.putImageData(two, 0, j);
    gt.putImageData(three, 0, j);
    yield* rest();
  }
  for (const [canvas, over] of [[drawn, wash], [blank, bare]]) {
    const g = canvas.getContext('2d');
    paper ??= vellum();
    g.fillStyle = g.createPattern(paper, 'repeat');
    g.fillRect(0, 0, w, h);
    // Paler than the leather it is made from, so that the washes shine.
    g.fillStyle = rgba(sepia.pale, 0.62);
    g.fillRect(0, 0, w, h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(tide, 0, 0, w, h);
    yield;
    g.globalCompositeOperation = 'multiply';
    g.drawImage(over, 0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    yield;
  }
  return { n, m, high, shore };
}
// The distance of each point of a field from the nearest place where `differ` holds between neighbours, in
// points of the map.
function* distances({ n, m, rest }, field, differ) {
  const out = new Float32Array(n * m).fill(1e6),
    D = 1.414;
  for (let j = 1; j < m - 1; j++) {
    for (let i = 1; i < n - 1; i++) {
      const o = j * n + i,
        f = field[o];
      if (differ(f, field[o + 1]) || differ(f, field[o + n]) || differ(f, field[o - 1])
        || differ(f, field[o - n]))
        out[o] = 0;
      else out[o] = min(out[o], out[o - 1] + 1, out[o - n] + 1, out[o - n - 1] + D, out[o - n + 1] + D);
    }
    yield* rest();
  }
  for (let j = m - 2; j > 0; j--) {
    for (let i = n - 2; i > 0; i--) {
      const o = j * n + i;
      out[o] = min(out[o], out[o + 1] + 1, out[o + n] + 1, out[o + n + 1] + D, out[o + n - 1] + D);
    }
    yield* rest();
  }
  for (let o = 0; o < out.length; o++) out[o] *= 2;
  return out;
}
// Ink along the coast, and four lighter lines that follow it out to sea.
function* coast({ u, rest }, { n, m, high, shore }, sheets) {
  const out = shore.map((v, o) => (high[o] > 0 ? -v : v));
  for (const [field, level, width, colour] of [
    ...[[7, 1.5, 0.5], [15, 1.2, 0.36], [25, 1, 0.24], [37, 0.8, 0.15]].map(([far, wide, a]) =>
      [out, far * u, wide, rgba(sepia.wave, a)]),
    [high, 0, 5.5, rgba(sepia.ink, 0.28)],
    [high, 0, 2.6, INK],
  ])
    for (let from = 1; from < m - 2; from += 40) {
      const line = new Path2D();
      contour(field, n, from, min(m - 2, from + 40), level, line);
      for (const g of sheets) {
        g.lineCap = g.lineJoin = 'round';
        g.strokeStyle = colour;
        g.lineWidth = width * u;
        g.stroke(line);
      }
      yield* rest();
    }
}
// The line along which a field has one value.
function contour(f, n, from, to, level, line) {
  for (let j = from; j < to; j++)
    for (let i = 1; i < n - 2; i++) {
      const o = j * n + i,
        a = f[o] - level,
        b = f[o + 1] - level,
        c = f[o + n + 1] - level,
        d = f[o + n] - level;
      if (a > 0 === b > 0 && b > 0 === c > 0 && c > 0 === d > 0) continue;
      const cut = [];
      if (a > 0 !== b > 0) cut.push([i + a / (a - b), j]);
      if (b > 0 !== c > 0) cut.push([i + 1, j + b / (b - c)]);
      if (c > 0 !== d > 0) cut.push([i + d / (d - c), j + 1]);
      if (d > 0 !== a > 0) cut.push([i, j + a / (a - d)]);
      for (let q = 0; q + 1 < cut.length; q += 2) {
        line.moveTo(cut[q][0] * 2 + 1, cut[q][1] * 2 + 1);
        line.lineTo(cut[q + 1][0] * 2 + 1, cut[q + 1][1] * 2 + 1);
      }
    }
}

/* Water and roads */

const beside = ({ X, Y, w, h }, x, z, reach) =>
  X(x) > -reach && Y(z) > -reach && X(x) < w + reach && Y(z) < h + reach;
function* waters(page, g) {
  const { made, X, Y, k, u, rest } = page,
    p = made.rivers.parts,
    real = k * 2, // on a map of one land a river is as wide as it is
    wet = (x, z) =>
      made.sea[floor((z - ORIGIN[1]) / made.cell) * made.n + floor((x - ORIGIN[0]) / made.cell)];
  for (const [grow, colour] of [[2.2, rgba(sepia.bank, 0.75)], [0.5, rgba(sepia.river)]]) {
    g.strokeStyle = colour;
    for (let o = 0; o < p.length; o += 8) {
      if (!beside(page, p[o], p[o + 1], 60) || wet(p[o + 4], p[o + 5]) || wet(p[o], p[o + 1])) continue;
      const wide = p[o + 3] + p[o + 7];
      g.lineWidth = max(wide * 0.2 * u, wide * 0.5 * real) + grow * u;
      g.beginPath();
      g.moveTo(X(p[o]), Y(p[o + 1]));
      g.lineTo(X(p[o + 4]), Y(p[o + 5]));
      g.stroke();
      yield* rest();
    }
  }
  for (const l of made.lakes) {
    if (!beside(page, l.x, l.z, l.a * 3 * k)) continue;
    g.beginPath();
    for (let e = 0; e < 72; e++) {
      const ex = Math.cos((e * Math.PI) / 36),
        ez = Math.sin((e * Math.PI) / 36);
      let r = l.a * 2.6;
      while (r > 4 && lakeGap(l, l.x + ex * r, l.z + ez * r) > 0) r -= 3;
      // A lake is drawn a little larger than it is.
      g.lineTo(X(l.x + ex * r * 1.08), Y(l.z + ez * r * 1.08));
    }
    g.closePath();
    const f = g.createRadialGradient(X(l.x), Y(l.z), 0, X(l.x), Y(l.z), l.a * k * 1.2);
    f.addColorStop(0, rgba(sepia.lake[0]));
    f.addColorStop(1, rgba(sepia.lake[1]));
    g.fillStyle = f;
    g.fill();
    g.strokeStyle = rgba(sepia.bank, 0.9);
    g.lineWidth = 1.7 * u;
    g.stroke();
    yield* rest();
  }
}
// The roads as lines from fork to fork: [[x, z], ...].
export function strands(made) {
  const p = made.roads.parts,
    out = [];
  for (let o = 0; o < p.length; o += 8) {
    const last = out.at(-1)?.at(-1);
    if (!last || last[0] !== p[o] || last[1] !== p[o + 1]) out.push([[p[o], p[o + 1]]]);
    out.at(-1).push([p[o + 4], p[o + 5]]);
  }
  return out;
}
function* ways(page, g) {
  const { made, X, Y, u, rest } = page;
  for (const [width, colour, dash] of [[6, rgba(sepia.verge, 0.7), []], [2.6, rgba(sepia.road), [9, 6]]]) {
    g.strokeStyle = colour;
    g.setLineDash(dash.map((v) => v * u));
    g.lineWidth = width * u;
    for (const line of strands(made)) {
      if (!line.some(([x, z]) => beside(page, x, z, 40))) continue;
      g.beginPath();
      for (const [x, z] of line) g.lineTo(X(x), Y(z));
      g.stroke();
      yield* rest();
    }
    g.setLineDash([]);
  }
}

/* What stands on the land */

export const hex = (n) => '#' + n.toString(16).padStart(6, '0');
// How large a village or the seat of a kingdom is drawn.
export const stature = (made, l) => (made.realms.some((r) => r.seat === l.id) ? 44 : 23);
// How far something tall reaches to either side at its foot, for each of its height, and how much of that at
// its top.
const shoulders = { mountain: [0.86, 0.1], volcano: [1, 0.2], mesa: [0.9, 0.8], pillar: [0.4, 0.9],
  hill: [1, 0.5] };
// Every drawing asks for room before it is made; giants and villages come first, then the highest mountains.
function* scenery(page, g) {
  const { made: c, X, Y, w, h: tall, k, u, rest } = page,
    { n: N, cell: CELL, high, sea, own } = c,
    list = [],
    spots = new Map(),
    square = 46 * u,
    clear = (x, y, r) => {
      const i = floor(x / square),
        j = floor(y / square);
      for (let a = -3; a <= 3; a++)
        for (let b = -3; b <= 3; b++)
          for (const s of spots.get((i + a) * 4096 + j + b) ?? [])
            if (hypot(s[0] - x, (s[1] - y) * 1.5) < (s[2] + r) * 0.5) return false;
      return true;
    },
    claim = (x, y, r) => {
      const key = floor(x / square) * 4096 + floor(y / square);
      if (!spots.has(key)) spots.set(key, []);
      spots.get(key).push([x, y, r]);
    },
    middle = (i) => [((i % N) + 0.5) * CELL + ORIGIN[0], (floor(i / N) + 0.5) * CELL + ORIGIN[1]],
    // Nothing is drawn over a road or a river.
    busy = new Uint8Array(N * N);
  for (const p of [c.roads.parts, c.rivers.parts])
    for (let o = 0; o < p.length; o += 8) {
      const i = floor((p[o + 1] - ORIGIN[1]) / CELL) * N + floor((p[o] - ORIGIN[0]) / CELL);
      busy[i] = busy[i + N] = 1;
    }
  const flood = (i) => {
    const [x, z] = middle(i);
    return c.lakes.some((l) => hypot(l.x - x, l.z - z) < l.a * 1.6 + 30 && lakeGap(l, x, z) < l.a * 0.1 + 12);
  };
  for (let i = 0; i < N * N; i++) if (!sea[i] && !busy[i] && c.lakes.length && flood(i)) busy[i] = 1;
  yield;
  // What has to be seen past everything tall: points along the roads, the villages with the room for their
  // names, and the giants. A mountain south of one of them would hide it with its height.
  const watched = new Map(),
    watch = (x, y) => {
      const key = floor(x / square) * 4096 + floor(y / square);
      if (!watched.has(key)) watched.set(key, []);
      watched.get(key).push([x, y]);
    },
    // Whether something `s` high and `wide` to either side at its foot, narrower towards its top, would stand
    // before one.
    hides = (x, y, s, wide, top) => {
      for (let i = floor((x - wide) / square); i <= floor((x + wide) / square); i++)
        for (let j = floor((y - s - 5 * u) / square); j <= floor((y + 7 * u) / square); j++)
          for (const [a, b] of watched.get(i * 4096 + j) ?? []) {
            const up = (y - b) / s;
            if (up < 1 + (4 * u) / s && b < y + 6 * u
              && Math.abs(a - x) < wide * (1 - clamp(up, 0, 1) * (1 - top)) + 4 * u)
              return true;
          }
      return false;
    };
  for (const line of strands(c))
    for (let n = 1; n < line.length; n++) {
      const [ax, ay, bx, by] = [X(line[n - 1][0]), Y(line[n - 1][1]), X(line[n][0]), Y(line[n][1])],
        steps = max(1, ceil(hypot(bx - ax, by - ay) / (9 * u)));
      if (max(ax, bx) < -99 * u || min(ax, bx) > w + 99 * u || max(ay, by) < -99 * u
        || min(ay, by) > tall + 99 * u) continue;
      for (let e = 0; e < steps; e++) watch(mix(ax, bx, e / steps), mix(ay, by, e / steps));
    }
  yield;
  for (const l of c.lands) {
    const [x, z] = l.town,
      s = stature(c, l) * u;
    if (!beside(page, x, z, 80 * u)) continue;
    list.push([Y(z) + 6 * u, X(x), s, 'town', l]);
    claim(X(x), Y(z), s * 1.5);
    for (const a of [-1.3, -0.65, 0, 0.65, 1.3]) for (const b of [-0.9, -0.3, 0.3, 0.9]) watch(X(x) + a * s,
      Y(z) + b * s);
  }
  for (const f of c.feet) {
    if (!f || !beside(page, f.x, f.z, 80 * u)) continue;
    list.push([Y(f.z), X(f.x), 40 * u, 'giant', f]);
    claim(X(f.x), Y(f.z), 52 * u);
    claim(X(f.x), Y(f.z) - 24 * u, 46 * u);
    for (const a of [-12, 0, 12]) for (const b of [0, -14, -28]) watch(X(f.x) + a * u, Y(f.z) + b * u);
  }
  const from = max(12, floor((page.top - ORIGIN[1]) / CELL)),
    to = min(N - 12, ceil((page.top + tall / k - ORIGIN[1]) / CELL)),
    left = max(3, floor((page.left - ORIGIN[0]) / CELL)),
    right = min(N - 3, ceil((page.left + w / k - ORIGIN[0]) / CELL)),
    cells = [];
  for (let j = from; j < to; j++) for (let i = left; i < right; i++) if (!sea[j * N + i]) cells.push(j * N + i);
  // Through all of them once, each time to somewhere else.
  let leap = floor(cells.length * 0.618) | 1;
  const shares = (a, b) => (b ? shares(b, a % b) : a);
  while (cells.length > 2 && shares(leap, cells.length) > 1) leap += 2;
  const order = function* () {
    for (let e = 0, at = 0; e < cells.length; e++, at = (at + leap) % cells.length) yield cells[at];
  };
  const h = (i) => high[i] / 50,
    soft = (i, r) => {
      let sum = 0;
      for (const e of [-r, r, -r * N, r * N, -r - r * N, r - r * N, r * N - r,
        r * N + r]) sum += h(i + e) || 0;
      return sum / 8;
    },
    kindAt = (i) => KINDS[c.lands[own[i]].kind],
    put = (i, s, kind) => {
      const [x, z] = middle(i),
        loose = max(9 * u, CELL * k * 0.9),
        px = X(x) + (chance(i, 1, 3) - 0.5) * loose,
        py = Y(z) + (chance(i, 2, 3) - 0.5) * loose,
        // The heart has a picture of its own, and mountains keep off it.
        gap = 14 * u + s * 0.6;
      if (px > X(HEART.left) - gap && px < X(HEART.right) + gap && py > Y(HEART.top) - 10 * u
        && py - s < Y(HEART.bottom) + 10 * u) return;
      // Nothing big stands with one foot in the sea.
      const foot = ceil((s * 0.8) / k / CELL);
      if (kind !== 'tree' && kind !== 'tuft'
        && (sea[i - foot] || sea[i + foot] || (kind === 'volcano' && sea[i + foot * N]))) return;
      // Beside a road and a village there is only room for something smaller, or for nothing.
      const wide = shoulders[kind];
      if (wide) {
        const least = kind === 'mountain' ? 20 * u : s * 0.7;
        while (hides(px, py, s, s * wide[0], wide[1])) if ((s *= 0.82) < least) return;
      }
      const r = s * (kind === 'mountain' ? 0.92 : kind === 'tree' ? 0.62 : 0.95);
      if (!clear(px, py, r)) return;
      claim(px, py, r);
      list.push([py, px, s, kind, i]);
    },
    peaks = [];
  // The highest first, so that every range gets its great peaks.
  for (const i of cells) if (h(i) > 95 && h(i) - soft(i, 6) > 4) peaks.push(i);
  yield;
  peaks.sort((a, b) => high[b] - high[a] || a - b);
  for (const i of peaks) {
    put(i, clamp(26 + (h(i) - 80) * 0.2, 26, 92) * u, 'mountain');
    yield* rest();
  }
  for (const i of order()) {
    if (busy[i]) continue;
    const l = c.lands[own[i]],
      up = h(i) - soft(i, 5);
    if (l.form === 'crater' && h(i) < 120 && chance(i, 5, 2) < 0.02) put(i, 58 * u, 'volcano');
    else if (l.form === 'mesas' && h(i) < 160 && chance(i, 5, 2) < 0.022) put(i,
      (26 + 18 * chance(i, 6, 2)) * u, 'mesa');
    else if (l.form === 'towers' && h(i) < 170 && chance(i, 5, 2) < 0.025)
      put(i, (24 + 14 * chance(i, 6, 2)) * u, 'pillar');
    else if (up > 5 && h(i) > 26 && h(i) < 130 && chance(i, 5, 2) < 0.2) put(i,
      clamp(12 + up * 0.7, 13, 26) * u, 'hill');
    yield* rest();
  }
  // A map of one land has as many trees for each of its squares as there is room for.
  const often = max(1, (CELL * k) / (14 * u)) ** 2;
  for (const i of order()) {
    if (busy[i] || h(i) > 150 || h(i) < 0.8) continue;
    const kind = kindAt(i),
      groves = 0.5 + 0.62 * layers((i % N) / 11, floor(i / N) / 11, 21, 2);
    if (chance(i, 7, 2) < smooth(1 - kind.wood - 0.22, 1 - kind.wood + 0.12, groves) * min(1, 0.85 * often))
      put(i, (12 + 6 * chance(i, 8, 2)) * u, 'tree');
    else if (chance(i, 9, 2) < 0.05 + kind.wet * 0.1) put(i, 9 * u, 'tuft');
    yield* rest();
  }
  list.sort((a, b) => a[0] - b[0]);
  for (const [y, x, s, kind, i] of list) {
    if (kind === 'town')
      (s > 30 * u ? draw.castle : draw.village)(g, x, y, s, hex(realms[i.realm]));
    else if (kind === 'giant') wonder(g, i.plan, x, y, s,
      KINDS.find((e) => e.key === i.land)?.leaf ?? sepia.wood);
    else {
      const land = kindAt(i),
        cold = c.warm[i] / 255;
      if (kind === 'mountain')
        draw.mountain(g, x, y, s, blend(land.ground, sepia.soil, 0.5),
          smooth(150, 330, h(i) + (0.5 - cold) * 190), i);
      else if (kind === 'volcano') draw.volcano(g, x, y, s, land.ground, i);
      else if (kind === 'mesa') draw.mesa(g, x, y, s, land.ground, i);
      else if (kind === 'pillar') draw.pillar(g, x, y, s, blend(land.ground, sepia.stone, 0.4), i);
      else if (kind === 'hill') draw.hill(g, x, y, s, land.ground, i);
      else if (kind === 'tuft') draw.tuft(g, x, y, s, land.leaf, land.wet > 0.7);
      else draw.tree(g, x, y, s, blend(land.leaf, land.ground, 0.3 * chance(i, 3, 3)),
        shapes[land.key] ?? 'round', i);
    }
    yield* rest();
  }
}

/* The open sea */

const across = (a, b) => max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0,
  min(a[3], b[3]) - max(a[1], b[1]));
function* deep({ made, X, Y, w, h, k, u, rest }, { n, m, high, shore }, ...sheets) {
  const used = [],
    // How much open water lies round a point.
    room = (x, y) => {
      const i = floor(x / 2),
        j = floor(y / 2);
      if (i < 2 || j < 2 || i > n - 3 || j > m - 3 || high[j * n + i] > 0) return 0;
      return min(shore[j * n + i], x, y, w - x, h - y);
    };
  // The best place for a thing of a given half width and height near (a, b), away from the land and from all
  // that is there already.
  function* find(wide, tall, a, b, still = 22) {
    let best = null;
    const [p, q, gap] = [wide * u, tall * u, still * u];
    for (let y = q + gap; y <= h - q - gap; y += 10 * u) {
      for (let x = p + gap; x <= w - p - gap; x += 10 * u) {
        const box = [x - p - 10 * u, y - q - 10 * u, x + p + 10 * u, y + q + 10 * u];
        if (used.some((o) => across(o, box))) continue;
        let clear = 1e9;
        for (let e = -2; e <= 2 && clear >= gap; e++)
          for (let f = -4; f <= 4; f++) clear = min(clear, room(x + (f * p) / 4, y + (e * q) / 2));
        if (clear < gap * 0.9) continue;
        const s = min(clear, 90 * u) - 0.3 * hypot(x - w * a, y - h * b);
        if (!best || s > best.s) best = { x, y, s, box };
      }
      yield* rest();
    }
    if (best) used.push(best.box);
    return best;
  }
  const both = (fn) => sheets.forEach((g) => (g.save(), fn(g), g.restore()));
  const title = yield* find(172, 84, 0.12, 0.12),
    star = (yield* find(96, 112, 0.92, 0.82)) ?? (yield* find(66, 78, 0.92, 0.82));
  if (star) {
    const rays = winds(star, { n, m, high }, w, h, u);
    both((g) => g.drawImage(rays, 0, 0));
    yield;
    both((g) => draw.compass(g, star.x, star.y + 10 * u, min(star.box[2] - star.x - 10 * u, 96 * u) * 0.86));
  }
  if (title) both((g) => cartouche(g, title.x, title.y, u, k));
  yield;
  const ship = yield* find(52, 58, 0.1, 0.86);
  if (ship) both((g) => draw.ship(g, ship.x, ship.y + 40 * u, 66 * u));
  const beast = yield* find(84, 46, 0.93, 0.1);
  if (beast) both((g) => draw.serpent(g, beast.x, beast.y + 34 * u, 68 * u));
  yield;
  // Room for the names of the seas. They are written by lettering.js, like all others.
  const kept = used.map((o) => [...o]),
    seas = [];
  for (const [n, name] of made.seas.entries()) {
    const at = yield* find(name.length * 8.5, 20, [0.05, 0.95, 0.5][n], [0.5, 0.45, 0.03][n]);
    if (at) seas.push({ name, x: at.x, y: at.y });
  }
  const second = yield* find(34, 38, 0.75, 0.95);
  if (second) both((g) => draw.ship(g, second.x, second.y + 25 * u, 42 * u));
  yield;
  // Small waves on the rest.
  for (let e = 0; e < 700; e++) {
    const x = chance(e, 1, 31) * w,
      y = chance(e, 2, 31) * h;
    if (room(x, y) < 40 * u || used.some((o) => x > o[0] && x < o[2] && y > o[1] && y < o[3])) continue;
    both((g) => {
      g.strokeStyle = rgba(sepia.wave, 0.42);
      g.lineWidth = 1.3 * u;
      g.beginPath();
      g.moveTo(x - 11 * u, y);
      g.quadraticCurveTo(x - 6 * u, y - 5 * u, x, y);
      g.quadraticCurveTo(x + 6 * u, y - 5 * u, x + 11 * u, y);
      g.stroke();
    });
    yield* rest();
  }
  return { kept, seas };
}

// A few words on the sea, on a gentle wave.
export function billow(g, text, x, y, px) {
  g.font = 'italic ' + px + 'px Georgia, serif';
  g.textAlign = 'center';
  const wide = [...text].map((ch) => g.measureText(ch).width + px * 0.16),
    long = wide.reduce((a, b) => a + b, 0),
    rise = (a) => Math.sin(((a - x) / long) * 6.2) * px * 0.22;
  for (const pass of [0, 1]) {
    let a = x - long / 2;
    [...text].forEach((ch, i) => {
      a += wide[i] / 2;
      g.save();
      g.translate(a, y + rise(a));
      g.rotate((rise(a + 4) - rise(a - 4)) / 8);
      if (pass) {
        g.fillStyle = rgba(sepia.deep);
        g.fillText(ch, 0, 0);
      } else {
        g.strokeStyle = rgba(sepia.halo, 0.6);
        g.lineWidth = px * 0.16;
        g.strokeText(ch, 0, 0);
      }
      g.restore();
      a += wide[i] / 2;
    });
  }
}
// Thirty-two lines of the winds, from the compass over all the sea and under all the land.
function winds({ x, y }, { n, m, high }, w, h, u) {
  const canvas = leaf(w, h),
    g = canvas.getContext('2d'),
    mask = leaf(n, m),
    c = mask.getContext('2d'),
    dots = c.createImageData(n, m);
  for (let k = 0; k < n * m; k++) dots.data[k * 4 + 3] = high[k] > 0 ? 0 : 255;
  c.putImageData(dots, 0, 0);
  for (let k = 0; k < 32; k++) {
    const a = (k * Math.PI) / 16;
    g.strokeStyle = rgba(sepia.wind, k % 8 ? (k % 4 ? (k % 2 ? 0.13 : 0.22) : 0.3) : 0.42);
    g.lineWidth = (k % 4 ? 0.9 : 1.3) * u;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * w * 1.5, y + Math.sin(a) * w * 1.5);
    g.stroke();
  }
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(mask, 0, 0, w, h);
  return canvas;
}
// A scroll with rolled ends: the title, and how long two kilometres are.
function cartouche(g, x, y, u, k) {
  const w = 150 * u,
    h = 74 * u;
  g.translate(x, y);
  g.strokeStyle = INK;
  for (const side of [-1, 1]) {
    const f = g.createLinearGradient(side * w * 0.88, 0, side * w * 1.12, 0);
    f.addColorStop(0, rgba(sepia.scroll[0]));
    f.addColorStop(0.5, rgba(sepia.scroll[1]));
    f.addColorStop(1, rgba(sepia.scroll[2]));
    g.fillStyle = f;
    g.lineWidth = 2.4 * u;
    g.beginPath();
    g.rect(side > 0 ? w * 0.9 : -w * 1.12, -h * 1.04, w * 0.22, h * 2.08);
    g.fill();
    g.stroke();
  }
  const f = g.createLinearGradient(0, -h, 0, h);
  f.addColorStop(0, rgba(sepia.scroll[3]));
  f.addColorStop(1, rgba(sepia.scroll[4]));
  g.fillStyle = f;
  g.beginPath();
  g.rect(-w * 0.95, -h * 0.9, w * 1.9, h * 1.8);
  g.fill();
  g.stroke();
  g.strokeStyle = rgba(sepia.scroll[5]);
  g.lineWidth = 1.4 * u;
  g.strokeRect(-w * 0.9, -h * 0.8, w * 1.8, h * 1.6);
  g.textAlign = 'center';
  g.fillStyle = rgba(sepia.title);
  g.font = '700 ' + 37 * u + 'px Cinzel, Georgia';
  g.fillText('EMBERVALE', 0, -h * 0.16);
  g.fillStyle = INK;
  g.font = 'italic ' + 17 * u + 'px Georgia, serif';
  g.fillText('and the wide land around it', 0, h * 0.14);
  const long = 2000 * k;
  g.strokeStyle = INK;
  g.lineWidth = u;
  for (let e = 0; e < 4; e++) {
    g.fillStyle = e % 2 ? rgba(sepia.scroll[1]) : INK;
    g.fillRect(-long / 2 + (e * long) / 4, h * 0.56, long / 4, 6 * u);
  }
  g.strokeRect(-long / 2, h * 0.56, long, 6 * u);
  g.fillStyle = INK;
  g.font = 'italic ' + 13 * u + 'px Georgia, serif';
  g.fillText('two kilometres', 0, h * 0.5);
}

/* Banners */

// The colour of danger of a land: green where it is gentle, violet where it is deadly.
export function dangerOf(low) {
  let k = 0;
  while (k < dangers.length - 2 && low > dangers[k + 1][0]) k++;
  return blend(dangers[k][1], dangers[k + 1][1], (low - dangers[k][0]) / (dangers[k + 1][0] - dangers[k][0]));
}
// A ribbon with the first and the last level of a land. `px` is the height of its letters. Says how wide it
// is.
export function ribbon(g, x, y, px, low, faint = false) {
  const text = low + ' \u2013 ' + (low + SPAN);
  g.font = '700 ' + px + 'px Cinzel, Georgia';
  const half = g.measureText(text).width / 2 + px * 0.55,
    h = px * 0.68;
  g.globalAlpha = faint ? 0.62 : 1;
  draw.path(g, [[x - half - h, y - h], [x + half + h, y - h], [x + half + h * 0.35, y], [x + half + h, y + h],
    [x - half - h, y + h], [x - half - h * 0.35, y]], true);
  g.fillStyle = hex(dangerOf(low));
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = max(1, px * 0.08);
  g.stroke();
  g.fillStyle = rgba(sepia.snow);
  g.fillText(text, x, y + px * 0.34);
  g.globalAlpha = 1;
  return (half + h) * 2;
}
