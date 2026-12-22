import * as T from './lib/three.module.min.js';
import { bones } from './attire.js';

// CLOAKS
//
// A cloak is real cloth: a small net of weights that hangs from the shoulders, catches the wind and lies on
// whatever it meets, whether that is a hip, a kicked-up heel, the croup of a horse or the ground beneath the
// dead. `tailored` measures an outfit once: how its cloak hangs at rest, and how far belts, plates and thighs
// stand out beneath it. `flow` moves the net of one actor and then lays the painted cloth over it.
//
// Everything happens in the actor's own space, feet at the origin and facing +Z. The painted cloak follows
// one extra bone for each weight. They come last in the skeleton, and motion.js never poses them.
const cols = 5,
  rows = 7,
  count = cols * rows;
const { clamp, lerp, smoothstep } = T.MathUtils;
const { hypot, max, min, sqrt, abs, sin, cos, exp, ceil } = Math;

const gravity = 15,
  room = 0.03, // how far the cloth keeps from the body
  bent = 1 / 45, // the longest step that stays calm, in seconds
  passes = 7;
// Air takes hold of each row, from the collar to the hem. It is quieter close to the ground, so the hem
// droops.
const catches = [0, 0.7, 1.2, 1.3, 1.05, 0.68, 0.36];

// ——— Measuring ———
// Which parts of the body a cloak can touch, and how many slices each is measured in.
const solid = [
  [bones.chest, 5],
  [bones.spine, 3],
  [bones.hips, 5],
  [bones.leg[0], 5],
  [bones.leg[1], 5],
  [bones.shin[0], 5],
  [bones.shin[1], 5],
  [bones.foot[0], 3],
  [bones.foot[1], 3],
];
const hanging = new Set(bones.cape),
  legs = new Set([...bones.leg, ...bones.shin, ...bones.foot]);

// `main` lists the bone that moves each point the most, `rest` where every joint is at first, and `first` is
// the place of the net's own bones in the skeleton. The points of the cloak are handed over to the net, so
// call this after everything else has been measured.
export function tailored(geometry, main, rest, first) {
  const { position, skinIndex, skinWeight } = geometry.attributes,
    sheet = [];
  // The collar belongs to the shoulders, but always hangs together with the rest.
  for (let i = 0; i < position.count; i++) {
    let mine = false;
    for (let k = 0; k < 4; k++)
      mine ||= hanging.has(skinIndex.getComponent(i, k)) && skinWeight.getComponent(i, k) > 0;
    if (mine) sheet.push([position.getX(i), position.getY(i), position.getZ(i), i]);
  }
  if (!sheet.length) return null;
  const top = max(...sheet.map((p) => p[1])),
    low = min(...sheet.map((p) => p[1])),
    rise = (top - low) / (rows - 1);
  // Half the width of the cloth at each row of the net.
  const wide = Array.from({ length: rows }, (_, r) => {
    const y = top - r * rise;
    return max(0.05, ...sheet.filter((p) => abs(p[1] - y) < rise * 0.6).map((p) => abs(p[0])));
  });
  // Where a point lies on the net, in rows and columns.
  const place = (x, y) => {
    const r = clamp((top - y) / rise, 0, rows - 1 - 1e-6),
      half = lerp(wide[Math.floor(r)], wide[Math.floor(r) + 1], r % 1);
    return [r, clamp((x / half + 1) * 0.5 * (cols - 1), 0, cols - 1 - 1e-6)];
  };
  const corners = (x, y) => {
    const [r, c] = place(x, y),
      i = Math.floor(r) * cols + Math.floor(c),
      [f, g] = [r % 1, c % 1];
    return [i, (1 - f) * (1 - g), i + 1, (1 - f) * g, i + cols, f * (1 - g), i + cols + 1, f * g];
  };
  // The net itself is the inner face of the cloth, so its folds never reach the body.
  const net = Array.from({ length: count }, (_, i) => {
    const r = Math.floor(i / cols),
      c = i % cols;
    const x = ((c / (cols - 1)) * 2 - 1) * wide[r];
    return { x, y: top - r * rise, z: 0, sum: 0, w: 0, near: -9, far: 9, arm: 0 };
  });
  for (const [x, y, z, i] of sheet) {
    const spread = corners(x, y);
    let collar = [0, 0];
    for (let k = 0; k < 4; k++) {
      const at = bones.clavicle.indexOf(skinIndex.getComponent(i, k));
      if (at >= 0) collar[at] = skinWeight.getComponent(i, k);
    }
    for (let k = 0; k < 8; k += 2) {
      const n = net[spread[k]],
        w = spread[k + 1];
      n.sum += w * z;
      n.w += w;
      n.arm += w * (collar[1] - collar[0]);
      if (w < 0.2) continue;
      n.near = max(n.near, z);
      n.far = min(n.far, z);
    }
  }
  net.forEach((n) => {
    if (!n.w) return;
    n.z = lerp(n.sum / n.w, n.near < -8 ? n.sum / n.w : n.near, 0.8);
    n.deep = n.far > 8 ? 0.03 : n.z - n.far;
    n.arm /= n.w;
  });
  // A point of the net without any cloth beside it takes after the one above.
  net.forEach((n, i) => {
    if (n.w) return;
    Object.assign(n, { z: net[i - cols]?.z ?? 0, deep: 0.03, arm: 0 });
  });
  // How far out the cloth hangs at any place on the back, and at its nearest edge beyond that.
  const cover = (x, y, beyond) => {
    const [r] = place(x, y),
      past = y > top || y < low || abs(x) > lerp(wide[Math.floor(r)], wide[Math.floor(r) + 1], r % 1);
    if (past && !beyond) return null;
    const s = corners(x, y);
    return s[1] * net[s[0]].z + s[3] * net[s[2]].z + s[5] * net[s[4]].z + s[7] * net[s[6]].z;
  };
  const body = slices(position, main, rest, cover, new Set(sheet.map((p) => p[3])), geometry.userData.cloth);

  for (const [x, y, , i] of sheet) {
    const s = corners(x, y);
    for (let k = 0; k < 4; k++) {
      skinIndex.setComponent(i, k, first + s[k * 2]);
      skinWeight.setComponent(i, k, s[k * 2 + 1]);
    }
  }
  skinIndex.needsUpdate = skinWeight.needsUpdate = true;
  return {
    ...weave(net),
    net,
    body,
    under: lining(geometry.userData.cloth),
    // How soon the cloth comes free below a weapon on the back. Heavy cloaks may ask for less.
    loosen: geometry.userData.cloth?.loosen ?? 0.35,
    nape: rest[bones.chest],
    clavicles: bones.clavicle.map((b) => rest[b]),
  };
}
// Threads keep the weights apart: along the net and across it, with slack ones over two cells and over the
// whole width against creasing.
function weave(net) {
  const threads = [];
  const tie = (a, b, stiff) => {
    const [p, q] = [net[a], net[b]];
    // Whatever hangs lower gives way first.
    const upper = Math.floor(a / cols),
      lower = Math.floor(b / cols);
    const give = upper === 0 ? (lower === 0 ? 0 : 1) : upper === lower ? 0.5 : 0.68;
    if (lower) threads.push(a, b, hypot(p.x - q.x, p.y - q.y, p.z - q.z), stiff, give);
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (r < rows - 1) tie(i, i + cols, 1);
      if (c < cols - 1) tie(i, i + 1, 0.8);
      if (r < rows - 1 && c < cols - 1) {
        tie(i, i + cols + 1, 0.35);
        tie(i + 1, i + cols, 0.35);
      }
      if (r < rows - 2) tie(i, i + 2 * cols, 0.22);
      if (c < cols - 2) tie(i, i + 2, 0.3);
      if (!c) tie(i, i + cols - 1, 0.5);
    }
  // How the net faces at rest, to compare with later.
  const flat = new Float64Array(count * 3);
  net.forEach((n, i) => flat.set([n.x, n.y, n.z], i * 3));
  const frames = Array.from({ length: count }, (_, i) => face(flat, i, new T.Matrix4()).transpose());
  return { threads, frames };
}
// Every part of the body in level slices, each as wide and as deep as whatever is worn there. A slice is an
// oval: [height, middle x, middle z, half width, depth behind the middle].
function slices(position, main, rest, cover, sheet, cloth) {
  // A robe hides the legs altogether.
  const under = cloth?.skirt ? [...bones.leg, ...bones.shin] : [];
  return solid
    .filter(([bone]) => !under.includes(bone))
    .map(([bone, n]) => {
      const [jx, jy, jz] = rest[bone],
        points = [];
      const reach = bone === bones.chest ? rest[bones.arm[1]][0] * 0.92 : 9;
      for (let i = 0; i < position.count; i++) {
        if (main[i] !== bone || sheet.has(i)) continue;
        const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)],
          cloth = cover(x, y, bone === bones.chest);
        // A quiver lies over the cloak, not under it.
        if (abs(x) > reach || (cloth !== null && z < cloth - 0.015)) continue;
        points.push([x - jx, y - jy, z - jz]);
      }
      if (points.length < 6) return null;
      const lo = min(...points.map((p) => p[1])),
        hi = max(...points.map((p) => p[1])),
        gap = max(0.02, (hi - lo) / (n - 1));
      const rings = [];
      for (let k = 0; k < n; k++) {
        const y = lo + gap * k,
          near = points.filter((p) => abs(p[1] - y) < gap * 0.8);
        if (near.length < 3) continue;
        const x0 = min(...near.map((p) => p[0])),
          x1 = max(...near.map((p) => p[0])),
          z0 = min(...near.map((p) => p[2])),
          z1 = max(...near.map((p) => p[2]));
        const cx = (x0 + x1) / 2,
          half = max(0.03, (x1 - x0) / 2),
          cz = min((z0 + z1) / 2, z0 + 0.4),
          deep = max(0.03, cz - z0);
        const behind = near.filter((p) => p[2] < cz),
          snug = max(1, ...behind.map((p) => hypot((p[0] - cx) / half, (p[2] - cz) / deep)));
        rings.push([y, cx, cz, half * min(snug, 1.2), deep * min(snug, 1.25)]);
      }
      return rings.length ? { bone, rings } : null;
    })
    .filter(Boolean);
}
// Whatever drapery.js hangs behind the legs: the back of a robe, or the rear flap of a tabard. Each strand is
// [the bones down it, its place at the belt, how far it lies to the side of them, how far it bulges past
// them], from right to left.
function lining(cloth) {
  if (cloth?.skirt) {
    const { columns } = cloth.skirt,
      links = bones.skirt.length / columns.length,
      deep = (c) => columns[c].points[1][2],
      behind = columns.map((_, c) => c).filter((c) => deep(c) < deep(0) * 0.1);
    return behind
      .sort((a, b) => columns[a].points[1][0] - columns[b].points[1][0])
      .map((c) => [bones.skirt.slice(c * links, (c + 1) * links), columns[c].points[0], 0, 0.075]);
  }
  const rear = cloth?.flaps[1];
  if (!rear) return null;
  const links = bones.flap.slice(bones.flap.length / 2);
  return [-2, 2].map((side) => [links, rear.points[0], side * cloth.wide, 0.035]);
}

// ——— One actor's cloak ———
const X = new T.Vector3(),
  Y = new T.Vector3(),
  Z = new T.Vector3();
// Which way the net faces at one of its weights.
function face(p, i, out) {
  const r = Math.floor(i / cols),
    c = i % cols;
  const [a, b] = [r ? i - cols : i, r < rows - 1 ? i + cols : i],
    [d, e] = [c ? i - 1 : i, c < cols - 1 ? i + 1 : i];
  Y.set(p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]).normalize();
  X.set(p[e * 3] - p[d * 3], p[e * 3 + 1] - p[d * 3 + 1], p[e * 3 + 2] - p[d * 3 + 2]);
  Z.crossVectors(X, Y).normalize();
  return out.makeBasis(X.crossVectors(Y, Z), Y, Z);
}
// Carries the net's bones along with the actor.
class Loom extends T.Object3D {
  threads = Array.from({ length: count }, () => ({ matrix: new T.Matrix4(), matrixWorld: new T.Matrix4() }));
  updateMatrixWorld(force) {
    super.updateMatrixWorld(force);
    for (const { matrix, matrixWorld } of this.threads)
      matrixWorld.multiplyMatrices(this.matrixWorld, matrix);
  }
}
// Hang a cloak on somebody.
export function hangOn(body, group) {
  const { skeleton } = body,
    loom = new Loom();
  group.add(loom);
  // The bones move at rest as they lie, so their inverses are plain.
  skeleton.dispose();
  skeleton.bones.push(...loom.threads);
  skeleton.boneInverses.push(...loom.threads.map(() => new T.Matrix4()));
  skeleton.init();
  return {
    loom,
    at: new Float64Array(count * 3),
    pace: new Float64Array(count * 3),
    was: new Float64Array(count * 3),
    collar: new Float64Array(cols * 3),
    held: new Uint8Array(count),
  };
}

// Where a part of the body is: its turn as nine numbers and its place as three.
export const spot = () => ({ turn: new Float64Array(9), at: new Float64Array(3) });
export function put(place, { x, y, z, w }, at) {
  const { turn: m } = place;
  m[0] = 1 - 2 * (y * y + z * z);
  m[1] = 2 * (x * y - z * w);
  m[2] = 2 * (x * z + y * w);
  m[3] = 2 * (x * y + z * w);
  m[4] = 1 - 2 * (x * x + z * z);
  m[5] = 2 * (y * z - x * w);
  m[6] = 2 * (x * z - y * w);
  m[7] = 2 * (y * z + x * w);
  m[8] = 1 - 2 * (x * x + y * y);
  place.at[0] = at.x;
  place.at[1] = at.y;
  place.at[2] = at.z;
  return place;
}

// Push the net off one part of the body. It always leaves toward the back, however fast the limb came
// through.
function touch(net, { bone, rings }, place, extra) {
  const { turn: m, at: o } = place,
    { at, pace } = net,
    n = rings.length,
    lo = rings[0][0],
    hi = rings[n - 1][0],
    limb = bone !== bones.hips && bone !== bones.chest && bone !== bones.spine;
  for (let i = cols; i < count; i++) {
    const k = i * 3,
      dx = at[k] - o[0],
      dy = at[k + 1] - o[1],
      dz = at[k + 2] - o[2];
    const y = m[1] * dx + m[4] * dy + m[7] * dz,
      end = 0.06;
    if (y < lo - end || y > hi + end) continue;
    const x = m[0] * dx + m[3] * dy + m[6] * dz,
      z = m[2] * dx + m[5] * dy + m[8] * dz;
    let q = 0;
    while (q < n - 2 && y > rings[q + 1][0]) q++;
    const a = rings[q],
      b = rings[min(q + 1, n - 1)],
      u = b === a ? 0 : clamp((y - a[0]) / (b[0] - a[0]), 0, 1),
      past = max(lo - y, y - hi, 0) / end,
      round = sqrt(1 - min(1, past * past)),
      half = (lerp(a[3], b[3], u) + room + extra) * round,
      deep = (lerp(a[4], b[4], u) + room + extra) * round,
      cx = lerp(a[1], b[1], u),
      cz = lerp(a[2], b[2], u);
    const s = (x - cx) / half;
    if (abs(s) >= 1 || z > cz + (limb ? 0.3 : 0.5)) continue;
    const edge = cz - deep * sqrt(1 - s * s);
    if (z <= edge) continue;
    // Straight back out, or round the side where that is nearer.
    let mx = 0,
      mz = edge - z;
    const out = half - abs(s) * half;
    if (out < -mz * 0.6 && z < cz) [mx, mz] = [Math.sign(s) * out, 0];
    const most = 0.16,
      far = hypot(mx, mz),
      keep = far > most ? most / far : 1;
    mx *= keep;
    mz *= keep;
    at[k] += m[0] * mx + m[2] * mz;
    at[k + 1] += m[3] * mx + m[5] * mz;
    at[k + 2] += m[6] * mx + m[8] * mz;
    // Cloth that rests on something slides only slowly.
    net.held[i] = 1;
  }
}
// Robes and tabards were laid out one frame ago, so guess where they are by now. The answer is a table of how
// far back the cloth hangs, at a few heights below the belt, all as seen from the hips.
const levels = 10;
export function backing(net, { under }, rig, snap) {
  if (!under) return;
  const size = under.length * levels * 2;
  const table = (net.under ??= { now: new Float64Array(size), was: new Float64Array(size), top: 0, step: 1 }),
    { now, was } = table;
  const line = ([links, belt, side, thick]) => {
    const on = (i, beyond) => {
      const { x, y, z } = rig[i].position,
        e = rig[i].matrix.elements;
      return [0, 1, 2].map((n) => [x, y, z][n] + e[n] * side - e[4 + n] * beyond - e[8 + n] * thick);
    };
    // The trim reaches a little past the last joint.
    return [belt, ...links.map((i) => on(i, 0)), on(links.at(-1), 2 * thick)];
  };
  const lines = under.map(line);
  table.top = lines[0][0][1];
  table.step = max(0.02, (table.top - min(...lines.map((points) => points.at(-1)[1]))) / (levels - 1));
  lines.forEach((points, k) => {
    let q = 0;
    for (let n = 0; n < levels; n++) {
      const y = table.top - n * table.step,
        i = (k * levels + n) * 2;
      while (q < points.length - 2 && points[q + 1][1] > y) q++;
      const [a, b] = [points[q], points[q + 1]],
        f = clamp((a[1] - y) / max(1e-6, a[1] - b[1]), 0, 1),
        [x, z] = [lerp(a[0], b[0], f), lerp(a[2], b[2], f)];
      now[i] = snap ? x : x + (x - was[i]) * 0.9;
      now[i + 1] = snap ? z : z + clamp(z - was[i + 1], -0.08, 0.04) * 0.9;
      was[i] = x;
      was[i + 1] = z;
    }
    // The cloak is too stiff to follow a hem that flicks up, so it leaves the cloth a little sooner.
    for (let n = levels - 2; n >= 0; n--) {
      const i = (k * levels + n) * 2 + 1;
      now[i] = min(now[i], now[i + 2] + 0.8 * table.step);
    }
  });
}
function lie(net, { turn: m, at: o }) {
  const { at, under } = net,
    { now, top, step } = under,
    strands = now.length / levels / 2;
  for (let i = cols; i < count; i++) {
    const k = i * 3,
      dx = at[k] - o[0],
      dy = at[k + 1] - o[1],
      dz = at[k + 2] - o[2],
      y = m[1] * dx + m[4] * dy + m[7] * dz,
      // The net is coarse, so its next point below the hem has to give way as well.
      n = min((top - y) / step, levels - 1),
      beyond = top - y - step * (levels - 1);
    if (n < 0 || beyond > 0.28) continue;
    const x = m[0] * dx + m[3] * dy + m[6] * dz,
      z = m[2] * dx + m[5] * dy + m[8] * dz,
      q = clamp(Math.floor(n), 0, levels - 2),
      f = n - q;
    let [ax, az] = [0, 0];
    for (let s = 0; s < strands; s++) {
      const e = (s * levels + q) * 2,
        bx = lerp(now[e], now[e + 2], f),
        bz = lerp(now[e + 1], now[e + 3], f);
      if (s && x > ax && x <= bx) {
        const off = lerp(az, bz, (x - ax) / (bx - ax)) - room - z + 0.4 * max(0, beyond);
        if (off < 0 && z < 0.12) {
          const push = max(off, -0.16);
          at[k] += m[2] * push;
          at[k + 1] += m[5] * push;
          at[k + 2] += m[8] * push;
          net.held[i] = 1;
        }
        break;
      }
      [ax, az] = [bx, bz];
    }
  }
}
// A draught horse behind the rider's hips, as [how far back, height of its spine, half its width]. The rolled
// back of the saddle stands above it.
const croup = [
  [0.1, 0.02, 0.4],
  [0.6, 0.03, 0.44],
  [0.75, -0.06, 0.37],
  [0.9, -0.1, 0.31],
  [1.05, -0.15, 0.25],
  [1.2, -0.3, 0.16],
];
const barrel = 0.42,
  cantle = { back: 0.42, high: 0.07, wide: 0.33, tall: 0.18, thick: 0.13 };
// Where a rider's cloak is laid out to begin with: down the back, over the saddle and along the croup.
const bedding = [
  [0.29, -0.4],
  [0.08, -0.6],
  [0, -0.75],
  [-0.05, -0.92],
  [-0.12, -1.08],
  [-0.3, -1.24],
  [-1.4, -1.36],
];
function spread(net, pattern, { hip, tip }) {
  const { at } = net,
    [c, s] = [cos(tip), sin(tip)],
    line = bedding.map(([y, z]) => [hip + y * c - z * s, y * s + z * c]);
  for (let i = cols; i < count; i++) {
    const above = i - cols,
      far = hypot(pattern.net[i].y - pattern.net[above].y, pattern.net[i].z - pattern.net[above].z);
    let [y, z] = [at[above * 3 + 1], at[above * 3 + 2]],
      left = far;
    for (const [ny, nz] of line) {
      if (nz >= z - 1e-6) continue;
      const gap = hypot(ny - y, nz - z),
        go = min(left, gap);
      y += ((ny - y) / gap) * go;
      z += ((nz - z) / gap) * go;
      left -= go;
      if (left < 1e-6) break;
    }
    at.set([pattern.net[i].x, y, z], i * 3);
  }
}
function rest(net, pattern, { hip, tip }) {
  const { at } = net,
    [c, s] = [cos(tip), sin(tip)];
  for (let i = cols; i < count; i++) {
    const k = i * 3,
      x = at[k],
      dy = at[k + 1] - hip,
      y = dy * c + at[k + 2] * s,
      z = -dy * s + at[k + 2] * c;
    let [ny, nz, nx] = [y, z, x];
    if (abs(x) < cantle.wide) {
      const [u, v] = [(y - cantle.high) / cantle.tall, (z + cantle.back) / cantle.thick],
        far = hypot(u, v);
      if (far < 1) {
        // Always over the top or down the far side.
        const back = min(v, 0.2),
          up = max(u, 0.25),
          size = hypot(back, up);
        ny = cantle.high + (up / size) * cantle.tall;
        nz = -cantle.back + (back / size) * cantle.thick;
      }
    }
    const back = -nz;
    if (back > croup[0][0] && back < croup.at(-1)[0]) {
      let q = 0;
      while (back > croup[q + 1][0]) q++;
      const f = (back - croup[q][0]) / (croup[q + 1][0] - croup[q][0]),
        high = lerp(croup[q][1], croup[q + 1][1], f) + room,
        half = lerp(croup[q][2], croup[q + 1][2], f) + room,
        [u, v] = [nx / half, (ny - high + barrel) / barrel],
        far = hypot(u, v);
      if (far < 1 && v > -0.6) {
        const up = max(v, 0.05),
          size = hypot(u, up);
        nx = (u / size) * half;
        ny = high - barrel + (up / size) * barrel;
      }
    }
    if (nx === x && ny === y && nz === z) continue;
    // Spread evenly over the back, or it would slide off to one side.
    at[k] = lerp(nx, pattern.net[i].x, 0.1);
    at[k + 1] = hip + ny * c - nz * s;
    at[k + 2] = ny * s + nz * c;
    net.held[i] = 1;
  }
}
// However hard it is thrown, it never flies up past the shoulders. `hang` is how steeply it has to fall at
// least, for a back that is upright.
function drop(net, pattern, { turn: m, at: o }, hips, hang) {
  const { at } = net,
    steep = hang * clamp(m[4] * 1.35 - 0.35, 0, 1),
    high = max(at[7] + 0.05, hips.at[1] + 0.3),
    [, cy] = pattern.nape,
    top = pattern.net[0].y;
  for (let i = cols; i < count; i++) {
    const k = i * 3,
      long = top - pattern.net[i].y;
    at[k + 1] = min(at[k + 1], hang ? at[7] + 0.05 - steep * long : high);
    const y = m[1] * (at[k] - o[0]) + m[4] * (at[k + 1] - o[1]) + m[7] * (at[k + 2] - o[2]),
      most = top - cy - 0.42 * long;
    if (y <= most) continue;
    at[k] += m[1] * (most - y);
    at[k + 1] += m[4] * (most - y);
    at[k + 2] += m[7] * (most - y);
  }
}
// Whatever is slung on the back holds the cloth against it.
function press(net, pattern, { packs, stowed, saddle, last }, { turn: m, at: o }) {
  const { at } = net,
    [cx, cy, cz] = pattern.nape;
  for (const { at: spine, out, shaft, ends, wide, broad } of packs)
    for (let i = cols; i < count; i++) {
      const k = i * 3,
        dx = at[k] - o[0],
        dy = at[k + 1] - o[1],
        dz = at[k + 2] - o[2];
      const x = m[0] * dx + m[3] * dy + m[6] * dz - spine.x,
        y = m[1] * dx + m[4] * dy + m[7] * dz - spine.y,
        z = m[2] * dx + m[5] * dy + m[8] * dz - spine.z;
      const along = x * shaft.x + y * shaft.y + z * shaft.z,
        beyond = max(ends[0] - along, along - ends[1], 0),
        aside = max(0, sqrt(max(0, x * x + y * y + z * z - along * along)) - wide);
      const n = pattern.net[i],
        own = (n.x - cx - spine.x) * out.x + (n.y - cy - spine.y) * out.y + (n.z - cz - spine.z) * out.z;
      // Behind the saddle it lies on the mount instead, whatever sticks out down there.
      const seated = saddle ? 4 * max(0, saddle.hip + (broad ? 0.24 : 0.5) - at[k + 1]) : 0,
        // A weapon holds only the middle of the back, and below that the cloth flies as it likes. Nothing
        // gets past a shield, so close to its tip the cloth stays low as well.
        loose = broad ? (saddle ? 0 : last ? 0.08 : -0.03) : pattern.loosen * max(0, -0.1 - y),
        past = beyond * (last ? 2.5 : broad && !saddle ? 1.2 : 1.6),
        slack = aside * 1.1 + past + (1 - stowed) * 0.8 + seated + loose;
      const off = x * out.x + y * out.y + z * out.z - min(own, -0.02 - n.deep) - slack;
      if (off <= 0) continue;
      if (broad) {
        // Cloth that is caught beneath a shield stays there, instead of slipping out at one side.
        const slip = 0.5 * stowed * (n.x - cx - spine.x - x);
        for (let c = 0; c < 3; c++) at[k + c] += slip * m[c * 3];
      }
      const push = -min(off, 0.2);
      at[k] += push * (m[0] * out.x + m[1] * out.y + m[2] * out.z);
      at[k + 1] += push * (m[3] * out.x + m[4] * out.y + m[5] * out.z);
      at[k + 2] += push * (m[6] * out.x + m[7] * out.y + m[8] * out.z);
    }
}

// Move the net on by `dt` seconds. `places` says where each solid part of the body is, `wind` how the air
// moves past the actor in metres a second, and `spin` how far the actor has turned since the last time.
export function flow(net, pattern, scene) {
  const { dt, snap, places, clavicles, wind, spin, t, ground, saddle } = scene,
    { at, pace, was, collar, loom } = net,
    { threads, body } = pattern,
    chest = places[bones.chest],
    shields = scene.stowed > 0.02 && !saddle ? scene.packs.filter(({ broad }) => broad) : [];
  const hem = pattern.net;
  // The collar rides on the shoulders.
  const pin = (place, [jx, jy, jz], n, out, k, w) => {
    const [x, y, z] = [n.x - jx, n.y - jy, n.z - jz],
      { turn: m, at: o } = place;
    out[k] += w * (m[0] * x + m[1] * y + m[2] * z + o[0]);
    out[k + 1] += w * (m[3] * x + m[4] * y + m[5] * z + o[1]);
    out[k + 2] += w * (m[6] * x + m[7] * y + m[8] * z + o[2]);
  };
  const goal = scratch;
  goal.fill(0);
  for (let c = 0; c < cols; c++) {
    const n = hem[c],
      w = abs(n.arm),
      side = n.arm < 0 ? 0 : 1;
    pin(chest, pattern.nape, n, goal, c * 3, 1 - w);
    if (w > 0) pin(clavicles[side], pattern.clavicles[side], n, goal, c * 3, w);
  }
  if (snap) {
    at.fill(0);
    pace.fill(0);
    hem.forEach((n, i) => pin(chest, pattern.nape, n, at, i * 3, 1));
    at.set(goal);
    collar.set(goal);
    if (saddle) spread(net, pattern, saddle);
  }
  if (spin && !snap) {
    // The cloth stays behind a little when the body turns beneath it.
    const [c, s] = [cos(spin * 0.7), sin(spin * 0.7)];
    for (let i = cols; i < count; i++)
      for (const list of [at, pace]) {
        const [x, z] = [list[i * 3], list[i * 3 + 2]];
        list[i * 3] = x * c - z * s;
        list[i * 3 + 2] = x * s + z * c;
      }
  }
  const steps = snap ? 26 : clamp(ceil(dt / bent), dt > 0 ? 1 : 0, 5),
    h = snap ? 1 / 32 : dt / max(1, steps),
    speed = hypot(wind[0], wind[2]),
    haste = [0, 1, 2].map((n) => (snap || !dt ? 0 : clamp((goal[6 + n] - collar[6 + n]) / dt, -6, 6))),
    calm = exp(-(snap ? 5 : 3 + 2 * hypot(...haste)) * h),
    wave = snap ? 0 : 1.5 * speed + 0.35;
  for (let step = 1; step <= steps; step++) {
    const now = t - dt + (dt * step) / steps;
    for (let k = 0; k < cols * 3; k++) at[k] = collar[k] + ((goal[k] - collar[k]) * step) / steps;
    was.set(at);
    net.held.fill(0);
    for (let i = cols; i < count; i++) {
      const k = i * 3,
        r = Math.floor(i / cols),
        c = (i % cols) - 2,
        hold = 2.4 * catches[r];
      // Ripples run down the cloth, a little later at one edge than at the other.
      const m = loom.threads[i].matrix.elements,
        lift = wave * (r / (rows - 1)) * sin(now * (2.2 + speed * 1.55) - r * 1.3 + c * 0.45);
      for (let n = 0; n < 3; n++) {
        // It drags along the air around the shoulders, so that a mighty swing does not throw it over the
        // head.
        const push = hold * (wind[n] - pace[k + n]) - m[8 + n] * lift - (n === 1 ? gravity : 0);
        pace[k + n] = lerp(haste[n], pace[k + n] + push * h, calm);
        at[k + n] += pace[k + n] * h;
      }
    }
    for (let pass = 0; pass < passes; pass++) {
      for (let n = 0; n < threads.length; n += 5) {
        const a = threads[n] * 3,
          b = threads[n + 1] * 3,
          x = at[b] - at[a],
          y = at[b + 1] - at[a + 1],
          z = at[b + 2] - at[a + 2],
          far = sqrt(x * x + y * y + z * z) || 1e-6,
          off = ((far - threads[n + 2]) / far) * threads[n + 3],
          low = off * threads[n + 4],
          high = off - low;
        at[a] += x * high;
        at[a + 1] += y * high;
        at[a + 2] += z * high;
        at[b] -= x * low;
        at[b + 1] -= y * low;
        at[b + 2] -= z * low;
      }
      if (pass % 2 === 0 || pass === passes - 1) {
        if (scene.stowed > 0.02) press(net, pattern, scene, chest);
        drop(net, pattern, chest, places[bones.hips], scene.hang);
        // In the saddle the legs are out of the way, on either side of the mount.
        for (const part of body)
          if (!saddle || !legs.has(part.bone))
            touch(net, part, places[part.bone], pass === passes - 1 ? 0.004 : 0);
        if (saddle) rest(net, pattern, saddle);
        else if (net.under) lie(net, places[bones.hips]);
        // A thigh that swings back would lift the cloth over the tip of a shield. So the shield has the last
        // word, but only just: the cloth may touch it, and below the tip it makes way for the legs.
        if (shields.length && pass === passes - 1)
          press(net, pattern, { ...scene, packs: shields, last: true }, chest);
      }
    }
    for (let i = cols; i < count; i++) {
      const k = i * 3,
        // Folds stand out behind the net, so it lies that much higher when they are underneath.
        floor = ground + 0.012 + hem[i].deep * max(0, loom.threads[i].matrix.elements[9]);
      if (at[k + 1] < floor) {
        at[k + 1] = floor;
        net.held[i] = 1;
      }
      const slow = net.held[i] ? 0.45 : 1;
      for (let n = 0; n < 3; n++) pace[k + n] = clamp(((at[k + n] - was[k + n]) / h) * slow, -5, 5);
    }
  }
  collar.set(goal);
  // Lay the painted cloth over the net.
  for (let i = 0; i < count; i++) {
    const { matrix } = loom.threads[i],
      n = hem[i],
      e = matrix.elements;
    face(at, i, matrix).multiply(pattern.frames[i]);
    for (let k = 0; k < 3; k++) e[12 + k] = at[i * 3 + k] - (e[k] * n.x + e[4 + k] * n.y + e[8 + k] * n.z);
  }
}
const scratch = new Float64Array(cols * 3);
