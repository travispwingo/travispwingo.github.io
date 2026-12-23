import { MathUtils } from './lib/three.module.min.js';
import { footing } from './ground.js';

// How heavy things on two legs move: giants, yetis, bog beasts and gargoyles. The hips are carried from foot to foot,
// each leg reaches for the spot where its foot is planted, and the shoulders turn against the hips.
const { lerp, clamp, smoothstep } = MathUtils;
const tau = Math.PI * 2;
const wrap = (n) => n - Math.floor(n);
const hill = (n, a, b) => (n > a && n < b ? Math.sin((Math.PI * (n - a)) / (b - a)) : 0);
const near = (a) => a - tau * Math.round(a / tau);
const angle = (y, z) => Math.atan2(z, y);
const spin = ([y, z], a) => [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const turn = (bone, x, y = 0, z = 0) => bone?.rotation.set(x, y, z);
export const calm = { daze: 0, fear: 0, sleep: 0, sting: 0 };

const manner = {
  reach: 0.4, // half a step at a walk, in metres
  lift: 0.2,
  bob: 0.045,
  sway: 0.08,
  lean: 0.08,
  swing: 0.42, // of the arms
  hang: [-0.08, 0.1, -0.3], // upper arm forward, upper arm out, bend of the elbow
  hold: null, // the same for a right arm that carries something
  guard: null, // and for a left arm behind a shield
  attack: 'slam', // both fists from above, or 'swipe': one hand after the other
  time: 1,
  breath: 1.6,
  gape: 0.05,
  crouch: 0,
  back: true, // dead on its back, or on its face
};
export function lumber(rig, group, over) {
  const how = { ...manner, ...over };
  const soil = footing(rig),
    all = Object.values(rig),
    trunk = ['root', 'chest', 'hipL', 'hipR', 'handL', 'handR'].map((name) => rig[name]);
  const rest = (name) => rig[name].userData.rest;
  const flat = (v) => [v.y, v.z],
    thigh = flat(rest('shinL')),
    shank = flat(rest('footL')),
    a = Math.hypot(...thigh),
    b = Math.hypot(...shank),
    tilt = [angle(...thigh), angle(...shank)];
  const hips = rest('root'),
    hip = rest('hipL'),
    ankle = [hips.y + hip.y + thigh[0] + shank[0], hips.z + hip.z + thigh[1] + shank[1]];
  const state = { phase: null, go: 0, wind: 0, speed: null, last: null, x: 0, z: 0, since: 9, hand: 0 };
  return (t, moving, since = 9, casting = false) => {
    const first = state.last === null,
      dt = first ? 0 : clamp(t - state.last, 0, 0.1);
    state.last = t;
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
    const { daze, fear, sleep, sting } = group.userData.temper ?? calm;
    const pace = (state.speed ?? 3) / group.scale.y,
      ease = (rate) => (first ? 1 : 1 - Math.exp(-dt * rate));
    state.go = lerp(state.go, Number(!!moving), ease(8));
    state.wind = lerp(state.wind, Number(!!casting), ease(5));
    // Every new blow comes from the other hand.
    if (since < state.since - 0.05) state.hand = 1 - state.hand;
    state.since = since;
    const fall = group.userData.fall || 0,
      alive = 1 - smoothstep(fall, 0, 0.35);
    const go = state.go * alive,
      wind = state.wind * alive,
      still = 1 - go,
      brisk = smoothstep(pace, 1.2, 3.6);
    // Longer steps rather than quicker ones: that is what makes it look heavy.
    const reach = how.reach * lerp(0.85, 1.5, brisk),
      duty = lerp(0.64, 0.52, brisk);
    const rate = clamp((pace * duty) / (2 * reach), 0.45, 1.5);
    state.phase = state.phase === null ? t * rate : state.phase + dt * rate;
    const c = wrap(state.phase),
      beat = Math.cos(tau * c),
      late = Math.sin(tau * c);

    const n = since / how.time,
      hot = n > 0 && n < 1 ? alive : 0;
    // Up and back, a moment at the top, then down in a tenth of a second and slowly out of it.
    const coil = hot * smoothstep(n, 0, 0.24) * (1 - smoothstep(n, 0.27, 0.38)),
      blow = hot * smoothstep(n, 0.27, 0.39) * (1 - smoothstep(n, 0.55, 1));
    const slam = how.attack === 'slam' ? 1 : 0,
      hand = state.hand ? 1 : -1;
    const hurt = (hill((group.userData.flinch ?? 9) / 0.45, 0, 1) * (1 - hot) + sting) * alive;
    const breath = Math.sin(t * how.breath) * alive * (1 + 0.6 * sleep),
      weight = Math.sin(t * 0.55) * still * alive * (1 - sleep),
      shiver = fear * Math.sin(t * 27) * 0.03,
      reel = daze * Math.sin(t * 2.3);
    const muse = Math.sin(t * 0.37) + 0.6 * Math.sin(t * 0.61 + 1.1),
      glance =
        0.4 * clamp(muse * 1.6, -1, 1) * smoothstep(
          Math.abs(muse), 0.4, 0.8
        ) * still * alive * (1 - wind) * (1 - sleep);

    const buckle = smoothstep(fall, 0, 0.42),
      roll = smoothstep(fall, 0.3, 0.95);
    const stoop =
        0.04 * weight * weight +
        0.12 * blow * (slam + 0.4) +
        how.crouch +
        0.07 * hurt +
        0.12 * fear +
        0.42 * sleep +
        0.5 * buckle * (1 - roll) +
        0.06 * daze,
      dx = how.sway * late * go + 0.05 * weight + 0.06 * reel,
      dy = -how.bob * Math.cos(2 * tau * c) * go * (1 + 0.6 * brisk) + 0.008 * breath - stoop * hips.y * 0.6,
      dz = 0.05 * go * brisk + 0.16 * blow - 0.12 * coil - 0.12 * hurt - 0.1 * fear;
    const pitch =
        how.lean * go * (0.6 + brisk) +
        0.24 * blow * slam +
        0.08 * blow -
        0.12 * coil -
        0.1 * wind -
        0.12 * hurt +
        0.1 * sleep +
        (how.back ? -0.25 : 0.35) * buckle * (1 - roll) +
        (how.back ? -1.5 : 1.5) * roll,
      lean = 0.05 * late * go + 0.03 * weight + 0.06 * reel,
      yaw = -0.16 * beat * go;
    const root = [hips.y + dy, hips.z + dz];
    rig.root.position.set(hips.x + dx + shiver, root[0], root[1]);
    turn(rig.root, pitch, yaw + 0.25 * hand * (1 - slam) * (coil - blow), lean);
    turn(
      rig.chest,
      0.03 * breath + 0.34 * blow * slam + 0.1 * blow - 0.22 * coil - 0.24 * wind + 0.2 * fear + 0.4 * sleep -
        0.1 * hurt - 0.5 * pitch * (1 - roll),
      -yaw * 1.9 + 0.4 * hand * (1 - slam) * (coil - blow) + 0.3 * glance + 0.18 * hurt,
      -lean * 1.5 + 0.08 * reel,
    );
    turn(
      rig.neck,
      -0.35 * pitch * (1 - roll) + 0.12 * coil - 0.16 * blow - 0.12 * wind + 0.25 * sleep + 0.1 * fear +
        0.15 * reel,
      yaw * 0.6 + 0.35 * glance - 0.2 * hurt,
      0.12 * reel,
    );
    turn(
      rig.head,
      -0.02 * breath - 0.22 * wind - 0.1 * blow + 0.35 * sleep + 0.2 * fear + 0.12 * daze - 0.12 * hurt +
        0.3 * roll,
      0.35 * glance,
      0.1 * glance + 0.12 * reel,
    );
    turn(
      rig.jaw,
      how.gape * alive + 0.03 * breath + 0.5 * wind + 0.5 * hot * hill(n, 0.16, 0.7) + 0.35 * hurt + 0.2 *
        daze + 0.35 * fall,
    );
    turn(
      rig.loin,
      -pitch * (1 - roll) - 0.1 * go - 0.14 * Math.abs(late) * go + 0.03 * Math.sin(t * 1.9) * alive, 0,
      -lean + 0.03 * Math.sin(t * 1.3) * alive
    );
    turn(rig.pelt, 0.04 * Math.sin(t * 2.1) * alive + 0.16 * go * brisk - 0.1 * blow, 0, 0);

    for (const [side, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const [fore, out, bend] = (s < 0 ? how.hold : how.guard) ?? how.hang,
        own = slam ? 1 : hand === s ? 1 : 0.25,
        steady = (s < 0 ? how.hold : how.guard) ? 0.45 : 1;
      const raise = own * coil * (slam ? 1 : 0.75) + 0.92 * wind * (s < 0 || !how.guard ? 1 : 0.3),
        chop = own * blow;
      // Terror throws the arms over the head; sleep lets them hang.
      turn(
        rig['arm' + side],
        lerp(
          fore + s * beat * how.swing * go * steady * (0.65 + 0.3 * brisk) + 0.04 * breath - 2.55 * raise -
            (slam ? 0.95 : 1.15) * chop - 1.7 * fear + 0.3 * hurt + 0.25 * sleep,
          how.back ? 0.22 : -0.25,
          roll,
        ),
        s * (slam ? 0 : 0.5 * own * (blow - coil * 0.6)),
        s * (
          out + 0.03 * breath + 0.3 * raise - 0.22 * chop + 0.12 * hurt + 0.2 * daze - 0.25 * fear + 0.75 *
            roll
        ),
      );
      turn(
        rig['fore' + side],
        lerp(
          bend - 0.3 * go * brisk * steady - 0.75 * raise + 0.1 * chop - 1.1 * fear - 0.4 *
            Math.max(0, -s * beat) * go * steady,
          -0.15, roll
        ),
        0,
        0,
      );
      turn(rig['hand' + side], 0.05 * breath + 0.25 * raise - 0.2 * chop, 0, 0);

      // Legs. Heel first, then flat, then off the toes.
      const u = wrap(state.phase + (s > 0 ? 0 : 0.5));
      let [gy, gz, tip] = [0, 0, 0];
      if (u < duty) {
        const k = u / duty;
        gz = lerp(reach, -reach, k);
        tip = -0.22 * (1 - smoothstep(k, 0, 0.18)) + 0.5 * smoothstep(k, 0.72, 1);
        gy = 0.07 * smoothstep(k, 0.72, 1);
      } else {
        const k = (u - duty) / (1 - duty);
        gz = lerp(-reach, reach, smoothstep(k, 0, 0.96));
        gy = 0.07 * (1 - k) + how.lift * (0.8 + 0.6 * brisk) * Math.sin(Math.PI * k ** 0.85);
        tip = lerp(0.5, -0.22, smoothstep(k, 0.1, 1)) + 0.25 * Math.sin(Math.PI * k);
      }
      const stand = s > 0 ? 0.07 : -0.07,
        lunge = blow * (hand === -s ? 0.3 : -0.08) * (slam ? 0.5 : 1);
      gz = lerp(stand + lunge, gz, go);
      gy *= go;
      tip *= go;
      // A stamp while it gathers itself.
      gy += 0.12 * hill(n, 0.08, 0.4) * hot * (s === hand ? 1 : 0);
      const turned = rig.root.rotation.y,
        top = spin(flat(hip), pitch),
        hinge = [
          root[0] + top[0] + s * hip.x * Math.sin(lean), root[1] + top[1] - s * hip.x * Math.sin(turned),
        ];
      const d = [ankle[0] + gy - hinge[0], ankle[1] + gz - hinge[1]],
        far = Math.hypot(...d),
        span = clamp(far, Math.abs(a - b) + 0.02, (a + b) * 0.998);
      const upper = angle(...d) - Math.acos(clamp((a * a + span * span - b * b) / (2 * a * span), -1, 1)),
        knee = [a * Math.cos(upper), a * Math.sin(upper)],
        lower = angle((d[0] * span) / far - knee[0], (d[1] * span) / far - knee[1]);
      const p = near(upper - tilt[0]),
        q = near(lower - tilt[1]),
        loose = smoothstep(fall, 0.35, 0.9);
      turn(
        rig['hip' + side], lerp(near(p - pitch), s > 0 ? -0.35 : -0.12, loose), 0,
        lerp(-lean - dx / (a + b), s * 0.16, loose)
      );
      turn(rig['shin' + side], lerp(near(q - p), s > 0 ? 0.6 : 0.22, loose));
      turn(rig['foot' + side], lerp(near(tip - q), 0.35, loose));
    }
    if (fall > 0) {
      // Whatever touches the ground first carries the rest.
      soil.place(rig.root);
      // Horns and ice may sink in, or the body would lie on their points.
      const gap = soil.lowest(roll > 0.4 ? trunk : all) + (roll > 0.4 ? 0.1 : 0.03);
      rig.root.position.y -= gap < 0 ? gap : gap * roll;
    }
    over?.also?.(t, { go, wind, coil, blow, hurt, fall, alive, sleep, fear, breath, brisk, c });
  };
}
