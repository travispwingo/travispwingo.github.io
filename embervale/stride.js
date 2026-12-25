import { MathUtils } from './lib/three.module.min.js';
import { chain } from './gait.js';
import { footing } from './ground.js';

// How four-legged beasts move. The body is posed first, from a handful of blended moods, and then each leg
// reaches for the spot where its foot belongs, so paws stay planted while the weight above them shifts.
const { lerp, clamp, smoothstep } = MathUtils;
const tau = Math.PI * 2;
const wrap = (n) => n - Math.floor(n);
const hill = (n, a, b) => (n > a && n < b ? Math.sin((Math.PI * (n - a)) / (b - a)) : 0);
const wave = (c, at = 0) => Math.cos(tau * (c - at));
const angle = (y, z) => Math.atan2(z, y);
const spin = ([y, z], a) => [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const plus = (a, b) => [a[0] + b[0], a[1] + b[1]];
const from = (a, b) => [b[0] - a[0], b[1] - a[1]];
const turn = (bone, x, y = 0, z = 0) => bone?.rotation.set(x, y, z);

// Turn two bones so that the end of the second lands on `goal`. Returns how far each has turned since rest.
function reachFor(hinge, goal, limb) {
  const d = from(hinge, goal),
    { a, b, bend } = limb;
  const span = clamp(Math.hypot(...d), Math.abs(a - b) + 0.01, (a + b) * 0.998);
  const lean = Math.acos(clamp((a * a + span * span - b * b) / (2 * a * span), -1, 1)) * bend;
  const upper = angle(...d) + lean;
  const joint = plus(hinge, [a * Math.cos(upper), a * Math.sin(upper)]);
  const lower = angle(
    ...from(joint, plus(hinge, [(d[0] * span) / Math.hypot(...d), (d[1] * span) / Math.hypot(...d)])),
  );
  return [near(upper - limb.upper), near(lower - limb.lower)];
}
const near = (a) => a - tau * Math.round(a / tau);

// How long and how far a foot has to stay down so that it does not slide over the ground: as fast as the
// ground passes, but never further than the leg can `reach`. The faster the run, the shorter the touch.
function planted(hold, pace, rate) {
  const duty = Math.min(hold.duty, (2 * hold.reach * rate) / Math.max(pace, 0.01));
  return { ...hold, duty, reach: (pace * duty) / (2 * rate), front: 1 };
}
// One foot through one stride: planted and drawn back for the first `duty` of it, then lifted, folded and
// swung forward. Returns height, place, the turn of the bone above the foot, and the turn of the foot
// itself.
function footfall(u, { duty, reach, lift, fold, rear, drag = 0 }) {
  if (u < duty) {
    const s = u / duty,
      push = smoothstep(s, 0.62, 1);
    return [
      0.02 * push,
      lerp(reach, -reach - drag, s),
      lerp(rear ? -0.16 : -0.3, rear ? 0.42 : 0.34, s) + 0.22 * push,
      0.35 * push,
    ];
  }
  const s = (u - duty) / (1 - duty),
    go = smoothstep(s, 0, 0.94),
    high = Math.sin(Math.PI * Math.min(1, s ** 0.8));
  const curl = Math.sin(Math.PI * clamp(s * 1.16, 0, 1));
  return [
    lift * high,
    lerp(-reach - drag, reach, go),
    lerp(rear ? 0.64 : 0.56, rear ? -0.16 : -0.3, go) + fold * curl,
    lerp(0.35, -0.12, go) + fold * 0.9 * curl,
  ];
}
const mix = (a, b, k) => a.map((n, i) => lerp(n, b[i], k));

const manners = {
  // Feet in the order front left, front right, rear left, rear right.
  walk: {
    beats: [0.25, 0.75, 0, 0.5],
    duty: 0.62,
    reach: 0.33,
    lift: 0.19,
    fold: 0.8,
    stride: 1.4,
    bob: 0.016,
    nod: 0.05,
    roll: 0.045,
    sway: 0.05,
  },
  run: {
    beats: [0.5, 0.59, 0.98, 0.06],
    duty: 0.3,
    reach: 0.5,
    lift: 0.26,
    fold: 1.05,
    rate: 1.62,
    bob: 0.12,
    pitch: 0.27,
    lean: 0,
    flex: 0.55,
    surge: 0.05,
    low: 0.01,
    neck: 0.22,
    head: -0.12,
    gape: 0.12,
  },
  // `plant` ties the feet to the ground that passes, `poise` adds a posture of its own (see at ease, below).
  plant: false,
  poise: null,
  hang: [0.5, -1.1, 0.5, 0.4],
  attack: { kind: 'bite', time: 0.8, lunge: 0.52, rise: 0.26, dip: 0.3, toss: 0.75 },
  stand: [0.05, -0.05, -0.06, 0.07],
  breath: 2.1,
  gape: 0,
  bite: 0.42,
  look: 0.3,
  roar: 0.7,
  lie: [0.2, 0.3],
  tail: { rest: 0, run: 0.82, straight: 0.24, wide: 0.12, speed: 1.6, wave: 0.7, lash: 0.42, sail: 0.8 },
};
export const manner = (over = {}) => {
  const all = { ...manners, ...over };
  if (over.bed) all.bed = { ...bedded, ...over.bed };
  for (const key of ['walk', 'run', 'attack', 'tail']) all[key] = { ...manners[key], ...over[key] };
  return all;
};

// What a posture can add: how far the body is moved and tipped, how neck, head and ears turn, and how far
// the forefeet have left the ground to `hang`. Asleep on the belly: where each link of a leg points,
// counted from straight down, forward below zero, and how far neck, crest and head are bowed and laid to
// the side. `sunk` is how much of the weight lies on the brisket and not on the folded legs, 0 to 1.
const bedded = { fore: [0.75, -1.5, 1.35, 1.4], hind: [-1.15, 1.2, -1.45, -1.2], neck: [0.5, 0.5],
  crest: [0.4, 0.5],
  head: [0.1, 0.3], sunk: 0.7 };
const atEase = { dy: 0, dz: 0, pitch: 0, flex: 0, neck: 0, crest: 0, head: 0, look: 0, ears: 0, paws: 0 };

export function roam(rig, group, over) {
  const m = manner(over);
  // Joint places at rest, as [height, distance forward].
  const rest = {};
  for (const [name, b] of Object.entries(rig)) {
    let y = 0,
      z = 0;
    for (let n = b; n?.isBone; n = n.parent) {
      y += n.userData.rest.y;
      z += n.userData.rest.z;
    }
    rest[name] = [y, z];
  }
  const limb = (p, q, r) => {
    const a = from(rest[p], rest[q]),
      b = from(rest[q], rest[r]),
      reach = from(rest[p], rest[r]);
    return {
      a: Math.hypot(...a),
      b: Math.hypot(...b),
      upper: angle(...a),
      lower: angle(...b),
      bend: Math.sign(near(angle(...a) - angle(...reach))) || 1,
    };
  };
  const foreLimb = limb('armL', 'foreL', 'pawL'),
    hindLimb = limb('hipL', 'shinL', 'hockL');
  // The turns that lead from standing to lying, link by link.
  const lying = Object.fromEntries(
    [['fore', ['arm', 'fore', 'paw', 'toe']], ['hind', ['hip', 'shin', 'hock', 'foot']]].map(([half,
      names]) => {
      const turns = m.bed?.[half].map((to, i) => {
        const next = names[i + 1];
        return i > 2 ? to : near(to - Math.PI - angle(...from(rest[names[i] + 'L'], rest[next + 'L'])));
      });
      return [half, turns?.map((a, i) => (i ? near(a - turns[i - 1]) : a))];
    }),
  );
  const tails = chain(rig, 'tail'),
    tall = rest.chest[0];
  const soil = footing(rig),
    trunk = ['root', 'loin', 'chest', 'bladeL', 'bladeR', 'hipL', 'hipR'].map((name) => rig[name]),
    face = [rig.head, rig.jaw, rig.earL, rig.earR],
    all = Object.values(rig);
  // How far a foot must rise when it is tipped by an angle, so that neither toe nor heel digs in.
  const clear = (foot, tip) => {
    let least = 0;
    for (const { y, z } of rig[foot].userData.touch ?? [])
      least = Math.min(least, rest[foot][0] + y * Math.cos(tip) - z * Math.sin(tip));
    return -least;
  };
  const state = { phase: null, go: 0, run: 1, wind: 0, speed: null, last: null, x: 0, z: 0 };
  // However low it crouches, a beast does not put its nose or its tail into the earth.
  function keepClear() {
    soil.place(rig.root);
    const head = [rig.crest, ...face];
    soil.lift(rig.neck, head, 0.03, 0.4);
    soil.lift(rig.crest, head, 0.03, 0.3);
    soil.lift(rig.head, face, 0.03, 0.5);
    for (const link of tails) soil.lift(link, [link], 0.02, 0.6);
  }
  // The dead lie on the ground: the trunk first, then every limb, link by link, comes to rest on top of it.
  function settleDown(roll) {
    soil.place(rig.root);
    const gap = 0.02 + soil.lowest(trunk);
    rig.root.position.y -= gap < 0 ? gap : gap * roll;
    soil.place(rig.root);
    const head = [rig.crest, ...face];
    soil.lift(rig.neck, [rig.neck, rig.crest], -0.02, 0.3);
    soil.lift(rig.crest, head, -0.02, 0.3);
    soil.lift(rig.head, face, -0.02, 0.9);
    soil.lift(rig.neck, head, -0.02, 0.5);
    tails.forEach((link, i) => soil.lift(link, tails.slice(i), 0, 0.8));
    for (const s of ['L', 'R'])
      for (const limb of [
        ['arm', 'fore', 'paw', 'toe'],
        ['hip', 'shin', 'hock', 'foot'],
      ])
        limb.forEach((name, i) => {
          soil.lift(rig[name + s], limb.slice(i).map((n) => rig[n + s]), -0.01, 0.5);
        });
    // Whatever cannot fold out of the way in time holds the body up for a moment.
    rig.root.position.y += Math.max(0, -0.03 - soil.lowest(all));
  }
  // Where a rider's hips belong right now, in the group's own parent space. `rest` is that height standing
  // still.
  if (m.seat) {
    const [y, z] = m.seat.map((v) => v * group.scale.y);
    group.userData.seat = { y, z, pitch: 0, rest: y };
  }

  return (t, moving, since = 9, casting = false) => {
    const first = state.last === null,
      dt = first ? 0 : clamp(t - state.last, 0, 0.1);
    state.last = t;
    // How fast is the ground passing? The view moves the figure, or whatever carries it, before each pose.
    let x = 0,
      z = 0;
    for (let n = group; n; n = n.parent) {
      x += n.position.x;
      z += n.position.z;
    }
    const step = Math.hypot(x - state.x, z - state.z);
    state.x = x;
    state.z = z;
    if (dt > 0 && step > 1e-5 && step < 3)
      state.speed = lerp(state.speed ?? step / dt, step / dt, 1 - Math.exp(-dt * 8));
    const pace = (state.speed ?? 9) / group.scale.y,
      ease = (rate) => (first ? 1 : 1 - Math.exp(-dt * rate));
    state.go = lerp(state.go, Number(!!moving), ease(8));
    state.wind = lerp(state.wind, Number(!!casting), ease(6));
    state.run = lerp(state.run, Number(pace > 2.6), ease(6));
    const fall = group.userData.fall || 0,
      alive = 1 - smoothstep(fall, 0, 0.3),
      sleep = m.bed ? smoothstep(group.userData.temper?.sleep ?? 0, 0, 1) * alive : 0;
    const go = state.go * alive,
      run = state.run,
      wind = state.wind * alive,
      still = 1 - go;
    const tread = clamp(pace / m.walk.stride, 0.55, 1.5),
      bound = m.run.rate * clamp(0.8 + pace * 0.03, 0.9, 1.12),
      rate = lerp(tread, bound, run),
      walking = m.plant ? planted(m.walk, pace, tread) : m.walk,
      running = m.plant ? planted(m.run, pace, bound) : m.run,
      q = m.poise ? { ...atEase, ...m.poise({ t, user: group.userData, go, run, still, alive,
        ease }) } : atEase;
    state.phase = state.phase === null ? t * rate : state.phase + dt * rate;
    const c = wrap(state.phase),
      w = go * (1 - run),
      g = go * run;

    // Breath, weight and wandering thoughts.
    const breath = Math.sin(t * m.breath) * alive,
      weight = Math.sin(t * 0.47) * still * alive;
    const muse = Math.sin(t * 0.31) + 0.6 * Math.sin(t * 0.53 + 1.3),
      glance =
        m.look *
        clamp(muse * 1.7, -1, 1) *
        smoothstep(Math.abs(muse), 0.35, 0.8) *
        still *
        alive *
        (1 - wind);

    // The strike: sink back, spring, snap, and settle.
    const n = since / m.attack.time,
      hot = n > 0 && n < 1 ? alive : 0;
    const coil = hot * hill(n, 0, 0.34),
      lash = hot * smoothstep(n, 0.18, 0.36) * (1 - smoothstep(n, 0.5, 1));
    const kind = m.attack.kind,
      rear = kind === 'swipe' ? 1 : 0,
      gore = kind === 'gore' ? 1 : 0;
    // A blow taken: `flinch` is the time since it landed.
    const sting = hill((group.userData.flinch ?? 9) / 0.42, 0, 1) * alive * (1 - hot);

    // Knees give way first, then the body rolls onto its side and settles.
    const buckle = smoothstep(fall, 0, 0.45),
      roll = smoothstep(fall, 0.22, 0.92),
      settle = fall > 0 ? 0.05 * hill(fall, 0.86, 1.3) : 0;

    const bounce = m.run;
    let dy =
        0.006 * breath * tall +
        w * m.walk.bob * wave(2 * c, 0.1) +
        g * (bounce.bob * wave(c, 0.94) - bounce.low) * tall -
        (0.1 + 0.05 * gore) * tall * coil +
        m.attack.rise * 0.4 * lash * (1 - gore) -
        0.05 * sting + q.dy,
      dz = q.dz + g * bounce.surge * wave(c,
        0.3) - 0.17 * coil + m.attack.lunge * lash - 0.09 * sting - 0.05 * wind;
    const pitch =
        -g * (bounce.pitch * wave(c, 0.24) + bounce.lean) +
        w * 0.018 * wave(2 * c, 0.3) +
        (rear ? -0.07 : 0.07 + 0.13 * gore) * coil -
        (rear ? 0.55 : gore ? -0.05 : 0.09) * lash * (m.attack.rise / 0.16) -
        0.05 * wind -
        0.06 * sting + q.pitch,
      flex =
        q.flex + g * bounce.flex * wave(c, 0.93) +
        0.3 * coil -
        0.25 * lash +
        0.015 * breath +
        0.25 * buckle * (1 - roll);
    const sway = w * m.walk.sway * wave(c, 0.12),
      tilt = w * m.walk.roll * wave(c, 0.3) + g * 0.03 * wave(c, 0.4) + 0.014 * weight;

    // Spine.
    const pr = lerp(pitch - flex * 0.55, -(m.lie[1] - m.lie[0]) / (rest.chest[1] - rest.root[1]), roll),
      pl = lerp(pitch, pr, roll),
      pc = lerp(pitch + flex * 0.45, pr - 0.05, roll);
    dy -= buckle * (1 - roll) * tall * 0.36;
    const loin = plus(rest.loin, [dy, dz]);
    let root = plus(loin, spin(from(rest.loin, rest.root), pr));
    root[0] = lerp(root[0], m.lie[0] + settle, roll);
    const chest = plus(
      plus(root, spin(from(rest.root, rest.loin), pr)),
      spin(from(rest.loin, rest.chest), pl),
    );
    rig.root.position.set(0.02 * weight - 0.42 * tall * roll, root[0], root[1]);
    turn(rig.root, pr, -sway * 0.8, 1.5 * roll + tilt);
    turn(rig.loin, pl - pr, sway * 0.7 + 0.05 * glance, 0.02 * weight - 0.4 * tilt);
    turn(rig.chest, pc - pl, sway * 0.7 + 0.1 * glance, -tilt * 0.5);

    // Neck and head keep the eyes level, reach into a bite and hang loose in death.
    const nod = w * m.walk.nod * wave(2 * c, 0.42) + g * 0.07 * wave(c, 0.12);
    const jawOpen =
      m.gape * (1 + 0.12 * breath) * alive +
      g * bounce.gape * (1 + 0.4 * wave(c, 0.6)) +
      m.bite * (hill(n, 0.06, 0.42) * hot * 1.5) +
      0.62 * wind +
      0.25 * sting +
      0.3 * fall;
    const drop = -0.62 * (pc - q.pitch) * (1 - roll);
    turn(
      rig.neck,
      q.neck + drop * 0.6 +
        nod +
        g * bounce.neck +
        0.02 * breath -
        (gore ? -m.attack.dip : 0.34) * coil +
        (gore ? -m.attack.toss : rear ? 0.5 : 0.34) * lash -
        m.roar * 0.7 * wind -
        0.2 * sting +
        0.22 * roll,
      glance * 0.55 + 0.4 * q.look - 0.24 * roll + 0.24 * sting,
      0.06 * roll,
    );
    turn(
      rig.crest,
      q.crest + drop * 0.4 + nod * 0.5 + g * bounce.neck * 0.3 + 0.1 * lash - m.roar * 0.45 * wind + 0.05 * roll,
      glance * 0.6 + 0.3 * q.look - 0.1 * roll,
      0,
    );
    turn(
      rig.head,
      q.head - nod * 0.9 +
        g * bounce.head -
        0.02 * breath +
        (gore ? 0.05 : -0.24) * coil -
        0.14 * lash -
        m.roar * 0.1 * wind -
        0.12 * roll,
      glance * 0.5 + 0.4 * q.look + 0.2 * sting,
      0.05 * Math.sin(t * 0.7) * still * alive + 0.12 * glance + (kind === 'bite' ? 0.22 * lash : 0),
    );
    turn(rig.jaw, jawOpen);

    // Ears turn on their own, and flatten in a rush or a rage.
    for (const [side, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const flick =
        0.42 * hill(wrap(t * 0.23 + (s > 0 ? 0 : 0.41)) * 9, 0, 1) +
        0.3 * hill(wrap(t * 0.17 + 0.3 * s) * 7, 0, 1);
      turn(
        rig['ear' + side],
        q.ears - 0.34 * g - 0.45 * Math.max(coil, lash, wind) - 0.3 * sting + 0.1 * flick * alive,
        s * flick * alive,
        s * -0.12 * g,
      );
    }

    // Tail: a slow swish at rest, a banner in a gallop. Each link repeats the last a moment later.
    const { tail } = m;
    tails.forEach((b, i) => {
      const late = i * tail.wave;
      turn(
        b,
        (i ? 0.25 : 1) * (tail.rest * still + 0.25 * tail.run * w) +
          g * (i ? tail.straight : tail.run) -
          (i ? 0 : pr * (0.5 + 0.5 * hot) * (1 - roll)) +
          // It is flung highest as the hindquarters leave the ground, and falls while the body is stretched.
          g * tail.lash * (i ? 0.35 : 1) * Math.sin(tau * c - 3.6 - i * 0.45) +
          0.03 * Math.sin(t * 1.3 - late) * alive +
          // A pounce throws it up and back to balance the raised paws. Behind a bite it streams out.
          tail.sail * (rear ? 1 : 0.6) * (i ? 0.3 : 1) * lash,
        (tail.wide * (0.7 + 0.35 * i) * Math.sin(t * tail.speed - late) * alive * (1 - 0.6 * g) +
          0.12 * weight) *
          (1 - roll) +
          (i ? 0.03 : 0.16) * roll,
        0,
      );
    });

    // Legs.
    for (let i = 0; i < 4; i++) {
      const hind = i > 1,
        s = i % 2 ? 'R' : 'L',
        left = i % 2 ? -1 : 1;
      const names = (hind ? ['hip', 'shin', 'hock', 'foot'] : ['arm', 'fore', 'paw', 'toe']).map(
        (name) => name + s,
      );
      const [top, mid, ankle, foot] = names;
      let goal = [0, m.stand[i], 0, 0];
      const amble = (hold) =>
        footfall(wrap(state.phase - hold.beats[i]), {
          ...hold,
          rear: hind,
          reach: hold.reach * (hind ? 1 : (hold.front ?? 1)),
          // A long heel folds away by itself.
          fold: hold.fold * (hind ? (hold.hind ?? 1) : 1),
        });
      if (go > 0.002) goal = mix(goal, mix(amble(walking), amble(running), run), go);
      // Whoever stands on his heels lifts them to go, and never presses them into the ground.
      if (hind && m.run.heel) goal[2] = clamp(goal[2] + go * lerp(m.walk.heel, m.run.heel, run), 0, 0.85);
      // Hind feet drive the lunge. Forefeet leave the ground to strike.
      if (hot) {
        const leap = hill(n, 0.2, 0.62);
        if (hind) goal[1] += m.attack.lunge * (0.34 * lash + (i === 2 ? 0.12 : -0.08) * hill(n, 0.2, 0.9));
        else if (rear) {
          const lead = i === (m.attack.paw ?? 0) ? 1 : 0;
          const raise = hill(n, 0.04, 0.46);
          goal[0] += (lead ? 0.95 : 0.36) * tall * 0.62 * raise;
          goal[1] += m.attack.lunge * lash + (lead ? 0.42 : 0.12) * tall * hill(n, 0.16, 0.6);
          goal[2] += (lead ? 0.9 : 0.5) * hill(n, 0, 0.3) - 0.5 * lead * lash;
          goal[3] = goal[2] - 0.35 * lead * lash;
        } else {
          goal[0] += m.attack.rise * (gore ? 0.4 : 1.2) * leap;
          goal[1] += m.attack.lunge * (0.96 * lash + 0.3 * leap);
          goal[2] += 0.5 * leap;
          goal[3] += 0.3 * leap;
        }
      }
      goal[1] += (dz - q.dz) * (hot ? 0 : 0.25) * (1 - go);
      goal[0] = Math.max(goal[0], clear(foot, goal[3]) - 0.012);
      const ground = plus(rest[foot], [goal[0], goal[1]]);
      const base = hind ? root : chest,
        tip = hind ? pr : pc,
        key = hind ? 'root' : 'chest';
      let hinge,
        blade = tip;
      if (hind) hinge = plus(base, spin(from(rest[key], rest[top]), tip));
      else {
        // The shoulder blade slides over the ribs and lends the foreleg its length.
        const slip = clamp(goal[1] * -0.55, -0.34, 0.3) * (1 - roll);
        blade = tip + slip + 0.1 * goal[0];
        const pivot = plus(chest, spin(from(rest.chest, rest['blade' + s]), pc));
        hinge = plus(pivot, spin(from(rest['blade' + s], rest[top]), blade));
      }
      const heel = plus(ground, spin(from(rest[foot], rest[ankle]), goal[2]));
      const [a, b] = reachFor(hinge, heel, hind ? hindLimb : foreLimb);
      // The dead do not stand: joints ease into a loose fold as the body rolls.
      const loose = smoothstep(fall, 0.3, 0.85),
        low = left < 0 ? 1 : 0;
      const slack = hind
        ? [-0.3 + 0.2 * low, 0.35 + 0.15 * low, -0.25, 0.3]
        : [0.3 - 0.3 * low, -0.1 + 0.35 * low, 0.5, 0.35];
      const bones = names.map((name) => rig[name]);
      if (!hind) turn(rig['blade' + s], lerp(blade - pc, 0.05, loose), 0, 0);
      const free = hind ? 0 : q.paws * (1 - loose);
      const splay = lerp(left * 0.02 * weight * (hind ? 1 : 0.6), low ? 0.04 : -0.34, loose);
      const bend = [near(a - (hind ? tip : blade)), near(b - a), near(goal[2] - b),
        near(goal[3] - goal[2])].map(
        (n, k) => lerp(lerp(lerp(n, m.hang[k], free), slack[k], loose), sleep &&
          lying[hind ? 'hind' : 'fore'][k], sleep),
      );
      turn(bones[0], bend[0], 0, splay + left * (hind ? 0.3 : 0.12) * sleep);
      turn(bones[1], bend[1], 0, loose * (low ? 0 : -0.1));
      turn(bones[2], bend[2]);
      turn(bones[3], bend[3]);
    }
    if (sleep) {
      const [neck, crest, head] = [m.bed.neck, m.bed.crest, m.bed.head].map((v) => v.map((a) => a * sleep));
      rig.neck.rotation.set(neck[0] + rig.neck.rotation.x * (1 - sleep), neck[1], 0);
      rig.crest.rotation.set(crest[0] + rig.crest.rotation.x * (1 - sleep), crest[1], 0);
      rig.head.rotation.set(head[0] + rig.head.rotation.x * (1 - sleep), head[1], 0);
      // The legs fold, and the body comes down with them until it rests on them or on its brisket.
      soil.place(rig.root);
      const { sunk } = m.bed,
        high = lerp(soil.lowest(all), soil.lowest(trunk), sunk);
      rig.root.position.y -= high - 0.004 * tall * Math.sin(t * 1.4) * sleep;
      keepClear();
    } else if (fall > 0) settleDown(roll);
    else if (hot || wind > 0.01 || q.neck > 0.05) keepClear();
    const seat = group.userData.seat;
    if (seat) {
      const p = plus(loin, spin(from(rest.loin, m.seat), pl));
      seat.y = p[0] * group.scale.y;
      seat.z = p[1] * group.scale.z;
      seat.pitch = pl;
    }
  };
}
