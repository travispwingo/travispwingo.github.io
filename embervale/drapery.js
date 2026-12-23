import * as T from './lib/three.module.min.js';
import { bones } from './attire.js';

// HANGING CLOTH
//
// Robes, skirts and tabards belong to no limb. They hang from the belt on bones of their own, ten columns of
// four around a skirt and one column for each flap of a tabard. Every frame each column finds its way down
// over whatever the legs are doing: along a raised thigh, over the knee and straight down from there, with
// the cloth between two knees sagging into the gap. It never stretches along its length, and it never passes
// through a leg, a saddle or the ground.
const { sin, cos, abs, hypot, max, min, PI, sqrt, exp } = Math;
const { lerp, clamp, smoothstep } = T.MathUtils;

// Columns around a skirt as turns from the front toward the actor's left, and joints as shares of its length.
const turns = [0, 0.52, 1.08, 1.72, 2.44, PI, -2.44, -1.72, -1.08, -0.52];
const joints = [0.25, 0.5, 0.75, 1];
const N = turns.length,
  J = joints.length,
  slices = 15; // Steps in which the solver walks down a column.

// Weights for a point `t` of the way down a skirt whose place around it is `turn`.
export function skirtPins(t, turn) {
  let c = turns.findLastIndex((a, i) => i <= N / 2 && a <= abs(turn) + 1e-6);
  c = min(c, N / 2 - 1);
  const f = clamp((abs(turn) - turns[c]) / (turns[c + 1] - turns[c]), 0, 1),
    column = (i) => (turn < 0 ? (N - i) % N : i);
  return hung(t).flatMap(([row, w]) => {
    if (row < 0) return [[bones.hips, w]];
    return [
      [bones.skirt[column(c) * J + row], w * (1 - f)],
      [bones.skirt[column(c + 1) * J + row], w * f],
    ];
  });
}
// The same for a flap. `side` is 0 for the front one and 1 for the one behind.
export const flapPins = (t, side) =>
  hung(t).map(([row, w]) => [row < 0 ? bones.hips : bones.flap[side * J + row], w]);
// The belt holds the top, and every point below it lies between two joints.
function hung(t) {
  let i = 0;
  while (i < J - 1 && t > joints[i]) i++;
  const from = i ? joints[i - 1] : 0,
    f = clamp((t - from) / (joints[i] - from), 0, 1),
    // Loose just below the belt, so that a raised thigh does not drag the waist along.
    w = i ? f : f * f * (3 - 2 * f);
  return [
    [i - 1, 1 - w],
    [i, w],
  ].filter(([, w]) => w > 0);
}

// Describes the cloth of one outfit. `skirt(t)` and `flaps[side](t)` give its resting shape at shares of its
// length: [height, half width, half depth, forward] and [height, distance forward]. `cop` is how far a plate
// or a folded cuff stands off the knee, and `plate` off the thigh. The answer holds the place of every joint
// at rest, for the skeleton, and what the solver below needs.
export function pattern({ joints: j, girth: g }, { skirt, flaps = [], wide = 0.1, cop = 0, plate = 0 }) {
  const rest = [];
  const hips = j.hips,
    [high] = (skirt ?? flaps.find(Boolean))(0);
  // Everything is measured from the hips, and depth from the belt.
  const plan = {
    rest, flaps: [], skirt: null, wide, cop, plate, top: high - hips[1], ankle: j.foot[1], thick: g,
  };
  const local = ([x, y, z]) => [x - hips[0], y - hips[1], z - hips[2]];
  flaps.forEach((at, side) => {
    if (!at) return;
    const points = [0, ...joints].map((t) => {
      const [y, z] = at(t);
      return [0, y, z];
    });
    points.slice(1).forEach((p, i) => rest.push([bones.flap[side * J + i], p]));
    const flap = (plan.flaps[side] = strand(points.map(local), [[1, 0, 0]], side ? -1 : 1));
    // However the legs move it stays clear of the belly. Below that it hangs a little closer than it was cut.
    flap.free = Float32Array.from({ length: slices + 1 }, (_, s) => {
      const [y, z] = at(min(1, (s * 1.12) / slices));
      return y > hips[1] - 0.05 ? abs(z - hips[2]) : 0.92 * abs(flap.points[0][2]);
    });
  });
  if (skirt) {
    const columns = turns.map((turn) =>
      [0, ...joints].map((t) => {
        const [y, w, d, z] = skirt(t);
        return [w * sin(turn), y, z + d * cos(turn)];
      }),
    );
    columns.forEach((points, c) =>
      points.slice(1).forEach((p, i) => rest.push([bones.skirt[c * J + i], p])),
    );
    const here = columns.map((points) => points.map(local));
    const [, w, d] = skirt(0.6);
    plan.skirt = {
      columns: here.map((points, c) => {
        const [a, b] = [here[(c + 1) % N], here[(c + N - 1) % N]];
        return strand(points, points.map((_, i) => a[i].map((n, k) => n - b[i][k])), 1);
      }),
      // Which way each column lies from the middle, and how far out it hangs over nothing at all.
      ways: turns.map((turn) => {
        const [x, z] = [w * sin(turn), d * cos(turn)];
        return [x / hypot(x, z), z / hypot(x, z)];
      }),
      free: turns.map((turn) =>
        Float32Array.from({ length: slices + 1 }, (_, s) => {
          const t = (s * 1.12) / slices,
            [, w, d] = skirt(min(1, t));
          // Cloth with nothing inside it hangs closer than it was cut.
          return hypot(w * sin(turn), d * cos(turn)) * lerp(1, 0.8, smoothstep(t, 0, 0.5));
        }),
      ),
    };
  }
  return plan;
}
const minus = (a, b) => a.map((n, i) => n - b[i]);
// One column at rest: its points, the length of cloth down to each, and the way every joint faces.
function strand(points, sides, out) {
  const lengths = points.map(() => 0);
  for (let i = 1; i < points.length; i++)
    lengths[i] = lengths[i - 1] + hypot(...minus(points[i], points[i - 1]));
  const frames = points.map((_, i) => {
    const along = minus(points[min(points.length - 1, i + 1)], points[max(0, i - 1)]);
    return frame(new T.Matrix4(), along, sides[i] ?? sides[0], out).invert();
  });
  return { points, lengths, frames, out };
}
const [sx, sy, sz] = [0, 1, 2].map(() => new T.Vector3());
// Axes for cloth that runs `along` and spreads to its `side`.
function frame(matrix, along, side) {
  sy.set(...along).normalize();
  sx.set(...side);
  sx.addScaledVector(sy, -sx.dot(sy)).normalize();
  sz.crossVectors(sx, sy);
  return matrix.makeBasis(sx, sy, sz);
}

// ——— Solving ———
const gap = 0.022;
// Round pads along both legs, [across, ahead, down, radius] in the frame of the hanging cloth, and the horse.
// The last number is how far to either side the cloth leans on one.
const pads = Array.from({ length: 48 }, () => [0, 0, 0, 0, 1]);
let count = 0;
const down = new T.Vector3(),
  across = new T.Vector3(),
  ahead = new T.Vector3(),
  p = new T.Vector3(),
  q = new T.Vector3(),
  knee = new T.Vector3(),
  ankle = new T.Vector3(),
  sole = new T.Vector3(),
  turn = new T.Quaternion(),
  legTurn = new T.Quaternion(),
  back = new T.Quaternion(),
  m = new T.Matrix4();
const grid = Array.from({ length: N }, () => new Float32Array(slices + 1));
const [lane, tilt, left, right] = Array.from({ length: 4 }, () => new Float32Array(slices + 1));
const posed = Array.from({ length: N }, () => Array.from({ length: J + 1 }, () => [0, 0, 0]));

const start = new T.Vector3(); // Where the belt sits, which every pad is measured from.
const pad = (v, r, broad = 1) => {
  const to = pads[count++];
  v.sub(start);
  to[0] = v.dot(across);
  to[1] = v.dot(ahead);
  to[2] = v.dot(down);
  to[3] = r + gap;
  to[4] = broad;
};
const mean = (v, a, b, t) => v.copy(a).lerp(b, t);

// Call this after the legs are posed. `t` is the actor's clock.
export function drape(model, t, riding) {
  const { rig, body, fall = 0, state } = model.userData,
    plan = body.geometry.userData.cloth;
  if (!plan) return;
  const hips = rig[bones.hips],
    { thick } = plan;
  const memo = (model.userData.cloth ??= { t, down: new T.Vector3(0, -1, 0), out: null });
  const dt = t - memo.t,
    snap = !(dt >= 0 && dt < 0.25);
  memo.t = t;

  // It hangs by its weight, a little toward the feet, and trails behind a runner.
  back.copy(hips.quaternion).invert();
  p.set(0, -1, 0).applyQuaternion(back);
  q.set(0, 0, 0);
  const legs = [0, 1].map((k) => {
    const [a, b, c] = [bones.leg, bones.shin, bones.foot].map((pair) => rig[pair[k]]);
    return { a, b, c };
  });
  for (const { a, b, c } of legs) {
    turn.copy(a.quaternion);
    knee.copy(b.position).applyQuaternion(turn).add(a.position);
    turn.multiply(b.quaternion);
    q.add(ankle.copy(c.position).applyQuaternion(turn).add(knee));
  }
  q.normalize();
  const rush = riding ? 0 : clamp((state?.speed ?? 0) / 6, 0, 1.2) * (state?.weights?.go ?? 0);
  p.lerp(q, 0.3 + 0.7 * fall);
  p.z -= 0.16 * rush;
  p.normalize();
  memo.down.lerp(p, snap ? 1 : 1 - exp(-dt * 12)).normalize();
  down.copy(memo.down);
  across.set(1, 0, 0).addScaledVector(down, -down.x).normalize();
  ahead.crossVectors(down, across);

  count = 0;
  start.set(0, plan.top, 0);
  for (const { a, b, c } of legs) {
    turn.copy(a.quaternion);
    knee.copy(b.position).applyQuaternion(turn).add(a.position);
    turn.multiply(b.quaternion);
    ankle.copy(c.position).applyQuaternion(turn).add(knee);
    legTurn.copy(turn);
    turn.multiply(c.quaternion);
    // The front of the thigh stands out further than its bone.
    for (const f of [0.12, 0.32, 0.52, 0.72, 0.88])
      pad(
        mean(p, a.position, knee, f),
        lerp(thick.thigh * 1.14, thick.knee * 1.24, f * f) + plan.plate * min(1, f * 2),
        0.1,
      );
    pad(knee, thick.knee * 1.28 + plan.cop, 0.2);
    // The calf stands out behind.
    q.set(0, 0, -0.12 * thick.calf).applyQuaternion(legTurn);
    for (const f of [0.16, 0.36, 0.58, 0.82])
      pad(
        mean(p, knee, ankle, f).addScaledVector(q, 1 - f),
        lerp(thick.calf * 1.36, thick.ankle * 2.1, max(0, f - 0.25) / 0.75),
        1.25,
      );
    // The cuff, heel, instep and toe of the boot, as shares of its length and of the height of the ankle.
    const [half, long] = thick.foot,
      { ankle: high } = plan;
    for (const [z, y, r] of [
      [-0.06 * long, 0.3 * high, thick.ankle * 2.2],
      [-0.24 * long, -0.2 * high, half * 1.05],
      [-0.22 * long, -0.65 * high, half * 1.1],
      [0.12 * long, -0.5 * high, half * 1.1],
      [0.42 * long, -0.7 * high, half * 1.1],
    ])
      pad(sole.set(0, y, z).applyQuaternion(turn).add(ankle), r);
  }
  // The barrel of a horse, and the saddle on it.
  if (riding)
    for (let i = 0; i < 7; i++) {
      pad(p.set(0, -0.6, 0.38 - i * 0.2).applyQuaternion(back), 0.46);
      if (i < 5) pad(p.set(0, -0.2, 0.24 - i * 0.16).applyQuaternion(back), 0.33);
    }

  // The ground, for robes in a deep crouch and for the dead.
  const floor = (v) => p.copy(v).applyQuaternion(hips.quaternion).y + hips.position.y;
  if (plan.skirt) skirt(plan.skirt, rig, memo, { dt, snap, fall, riding, floor, thick });
  plan.flaps.forEach((flap, side) =>
    hangFlap(flap, side, plan, rig, memo, { dt, snap, fall, riding, floor }),
  );
}
// Raises `row` to how far out the legs reach along [x, z], at every slice. Cloth runs straight between
// columns and the columns fan apart, so each looks to both sides, and further the further out it is.
function push(row, step, x, z, beside) {
  for (let i = 0; i < count; i++) {
    const [a, b, c, r, broad] = pads[i],
      along = a * x + b * z,
      off = max(0, abs(a * z - b * x) - max(beside * broad, broad < 1 ? 0 : 0.36 * along));
    if (off >= r) continue;
    const rr = r * r - off * off,
      high = sqrt(rr);
    for (let s = max(1, Math.ceil((c - high) / step)); s <= min(slices, (c + high) / step); s++)
      row[s] = max(row[s], along + sqrt(max(0, rr - (s * step - c) ** 2)));
  }
}
// A leg can still cross the straight cloth between two columns. Push both ends of that span out, the nearer
// one further, until the leg fits behind it.
function widen(ways, step) {
  for (let i = 0; i < count; i++) {
    const pad = pads[i];
    if (pad[4] < 1) continue;
    const px = pad[0],
      pz = pad[1],
      deep = pad[2],
      r = 0.86 * (pad[3] - gap); // Pads are rounder than the leg inside them.
    for (let s = max(1, Math.ceil((deep - r) / step)); s <= min(slices, (deep + r) / step); s++) {
      const half = sqrt(max(0, r * r - (s * step - deep) ** 2));
      for (let c = 0; c < N; c++) {
        const e = (c + 1) % N,
          a = ways[c],
          b = ways[e];
        // From the first end to the second, and the way that faces out from between them.
        const x = a[0] * grid[c][s],
          z = a[1] * grid[c][s],
          ux = b[0] * grid[e][s] - x,
          uz = b[1] * grid[e][s] - z,
          long = ux * ux + uz * uz,
          t = ((px - x) * ux + (pz - z) * uz) / long;
        if (!(t > 0 && t < 1)) continue;
        const span = sqrt(long),
          nx = -uz / span,
          nz = ux / span,
          poke = (px - x) * nx + (pz - z) * nz + half;
        if (poke <= 0) continue;
        const share = min(poke, 0.2) / ((1 - t) ** 2 + t ** 2);
        grid[c][s] += (share * (1 - t)) / max(0.4, a[0] * nx + a[1] * nz);
        grid[e][s] += (share * t) / max(0.4, b[0] * nx + b[1] * nz);
      }
    }
  }
}
const here = new T.Vector3(),
  last = new T.Vector3(),
  marks = Array.from({ length: slices + 2 }, () => [0, 0, 0, 0]);
// Walk down a column and leave its joints in `out`, each as far along the cloth as it was sewn. `place` gives
// the point of any slice. Where the ground comes first the cloth gathers above it.
function follow(points, lengths, place, floor, out) {
  const whole = lengths[J];
  let long = 0,
    n = 0;
  const mark = (v) => {
    const to = marks[n++];
    [to[0], to[1], to[2], to[3]] = [long, v.x, v.y, v.z];
  };
  last.set(...points[0]);
  mark(last);
  for (let s = 1; s <= slices; s++) {
    place(here, s);
    const step = here.distanceTo(last);
    const high = floor(here);
    if (high < 0.035) {
      const was = floor(last),
        k = was > 0.035 ? (was - 0.035) / (was - high) : 0;
      here.lerpVectors(last, here, k);
      long += step * k;
      mark(here);
      break;
    }
    long += step;
    mark(here);
    last.copy(here);
    if (long > whole) break;
  }
  const squash = min(1, long / whole);
  let i = 1;
  for (let next = 1; next <= J; next++) {
    const want = lengths[next] * squash;
    while (i < n - 1 && marks[i][0] < want) i++;
    const [a, b] = [marks[i - 1], marks[i]],
      f = b[0] > a[0] ? (want - a[0]) / (b[0] - a[0]) : 1;
    for (let k = 0; k < 3; k++) out[next][k] = lerp(a[k + 1], b[k + 1], f);
  }
  for (let k = 0; k < 3; k++) out[0][k] = points[0][k];
}
const settle = (row, slope, tent) => {
  // Pulled straight between two high places, and falling steeply rather than tucking in below them.
  for (let pass = 0; pass < 2; pass++)
    for (let s = 1; s < slices; s++) row[s] = max(row[s], tent * 0.5 * (row[s - 1] + row[s + 1]));
  for (let s = 1; s <= slices; s++) row[s] = max(row[s], row[s - 1] - slope);
};
const place = (bone, at, along, side, rest) => {
  frame(m, along, side).multiply(rest);
  m.elements[12] = at[0];
  m.elements[13] = at[1];
  m.elements[14] = at[2];
  bone.matrix.copy(m);
  bone.position.set(...at);
  bone.matrixAutoUpdate = false;
  bone.matrixWorldNeedsUpdate = true;
};
const joined = (points, i) => minus(points[min(J, i + 1)], points[i - 1]);

function skirt({ columns, ways, free }, rig, memo, { dt, snap, fall, riding, floor, thick }) {
  const long = columns[0].lengths[J],
    wide = thick.thigh * 0.52,
    step = (long * 1.12) / slices;
  const fresh = !memo.out;
  memo.out ??= Array.from({ length: N }, () => new Float32Array(slices + 1));
  for (let c = 0; c < N; c++) {
    const [x, z] = ways[c],
      row = grid[c];
    row[0] = hypot(columns[c].points[0][0], columns[c].points[0][2]);
    for (let s = 1; s <= slices; s++) row[s] = free[c][s] * (1 - 0.35 * fall);
    push(row, step, x, z, wide);
    settle(row, step * (riding ? 0.2 : 0.62), 0.985);
  }
  // Neighbours pull on each other across every gap, and the cloth between them sags.
  for (let s = 1; s <= slices; s++) {
    for (let c = 0; c < N; c++) lane[c] = 0.5 * (grid[(c + 1) % N][s] + grid[(c + N - 1) % N][s]);
    for (let c = 0; c < N; c++) grid[c][s] = max(grid[c][s], lane[c] * (riding ? 0.95 : 0.3));
  }
  if (!riding) widen(ways, step);
  for (let c = 0; c < N; c++) {
    const [x, z] = ways[c],
      was = memo.out[c],
      row = grid[c];
    // Pushed aside at once, it takes a moment to fall back.
    for (let s = 0; s <= slices; s++) {
      if (snap || fresh || row[s] > was[s]) was[s] = row[s];
      else was[s] += (row[s] - was[s]) * (1 - exp(-dt * (9 - 3 * (s / slices))));
    }
    const { lengths, points } = columns[c];
    follow(
      points,
      lengths,
      (v, s) =>
        v
          .copy(start)
          .addScaledVector(down, s * step)
          .addScaledVector(across, x * was[s])
          .addScaledVector(ahead, z * was[s]),
      floor,
      posed[c],
    );
  }
  for (let c = 0; c < N; c++)
    for (let i = 1; i <= J; i++) {
      const side = minus(posed[(c + 1) % N][i], posed[(c + N - 1) % N][i]);
      place(rig[bones.skirt[c * J + i - 1]], posed[c][i], joined(posed[c], i), side, columns[c].frames[i]);
    }
}

const sheet = Array.from({ length: J + 1 }, () => [0, 0, 0]);
const flat = [0, 0, 0];
// A flap lies across both thighs and leans toward whichever is higher.
function hangFlap(flap, side, plan, rig, memo, { dt, snap, riding, floor }) {
  const { points, lengths, out, free } = flap,
    long = lengths[J],
    step = (long * 1.12) / slices,
    { wide } = plan;
  const key = side ? 'behind' : 'before';
  const fresh = !memo[key];
  const was = (memo[key] ??= [new Float32Array(slices + 1), new Float32Array(slices + 1)]);
  const [first] = points;
  lane[0] = out * first[2];
  tilt[0] = 0;
  const robed = plan.skirt && !side;
  if (!robed) {
    left.set(free);
    right.set(free);
    for (let i = 0; i < count; i++) {
      const [a, b, c] = pads[i],
        r = pads[i][3] + 0.02; // A flat sheet needs more room than a skirt that curves around the leg.
      for (let s = max(1, Math.ceil((c - r) / step)); s <= min(slices, (c + r) / step); s++) {
        const under = s * step - c;
        for (let k = -2; k <= 2; k++) {
          const x = (k / 2) * wide - a,
            rr = r * r - under * under - x * x;
          if (rr <= 0) continue;
          const z = out * b + sqrt(rr);
          if (k >= 0) left[s] = max(left[s], z);
          if (k <= 0) right[s] = max(right[s], z);
        }
      }
    }
    for (let s = 1; s <= slices; s++) {
      const lean = clamp(left[s] - right[s], -1.1 * wide, 1.1 * wide);
      lane[s] = max(left[s], right[s]) - abs(lean) / 2;
      tilt[s] = lean / (2 * wide);
    }
    settle(lane, step * (riding ? 0.1 : 0.5), 0.99);
  } else {
    // Over a robe it lies on the cloth.
    const under = memo.out,
      [x, z] = plan.skirt.ways[1];
    for (let s = 1; s <= slices; s++) {
      const near = under[0][s];
      const [l, r] = [under[1][s], under[N - 1][s]].map((far) =>
        lerp(near, far * z, min(1, wide / max(0.05, far * x))),
      );
      lane[s] = max(near, (l + r) / 2) + 0.012 + 0.02 * (s / slices);
      tilt[s] = (l - r) / (2 * wide);
    }
  }
  for (let s = 0; s <= slices; s++) {
    const still = snap || fresh;
    was[0][s] = still ? lane[s] : max(lane[s], lerp(was[0][s], lane[s], 1 - exp(-dt * (robed ? 16 : 8))));
    was[1][s] = still ? tilt[s] : lerp(was[1][s], tilt[s], 1 - exp(-dt * 14));
  }
  follow(
    points,
    lengths,
    (v, s) => v.copy(start).addScaledVector(down, s * step).addScaledVector(ahead, out * was[0][s]),
    floor,
    sheet,
  );
  for (let i = 1; i <= J; i++) {
    const lean = was[1][min(slices, Math.round(((lengths[i] / long) * slices) / 1.12))];
    for (let k = 0; k < 3; k++)
      flat[k] = across.getComponent(k) + ahead.getComponent(k) * out * lean;
    place(rig[bones.flap[side * J + i - 1]], sheet[i], joined(sheet, i), flat, flap.frames[i]);
  }
}
