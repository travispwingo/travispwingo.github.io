// What all birds share: a wing that lies folded on the flank and one that opens for flight, shanks and
// toes, and the way they stand, step, hop, swim and fly. A bird on the ground shows the folded wing and
// hides the open one; in the air it is the other way round.
import { MathUtils } from '../lib/three.module.min.js';
import { pelt } from '../pelt.js';

const { lerp, clamp, smoothstep } = MathUtils;
const tau = Math.PI * 2;
const hill = (n, a, b) => (n > a && n < b ? Math.sin((Math.PI * (n - a)) / (b - a)) : 0);
const wrap = (n) => n - Math.floor(n);

// The folded wing: `from` is the shoulder, `to` the tip over the tail, `deep` how far down the flank it
// reaches. `rows` are its feathers from the lowest to the uppermost, each [how many, length, width, tints].
// Every row covers the roots of the one below, and the tips lie on a line from the flank to the back.
export function folded(s, { from, to, deep, rows, bone = 'foldL', out = 0.03 }) {
  const long = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  rows.forEach(([count, length, width, tint, start = 0, spread = 1], row) => {
    for (let i = 0; i < count; i++) {
      const u = count > 1 ? i / (count - 1) : 0.5,
        t = start + 0.045 * i * spread,
        drop = deep * (1 - u) * (1 - 0.35 * t);
      const root = from.map((n, k) => lerp(n, to[k], t));
      root[0] += out * (1 + row * 0.42) + 0.03 * Math.sin(u * Math.PI);
      root[1] -= drop;
      s.quill(root, [to[0] - from[0] - 0.02, to[1] - from[1] + drop * 0.75, to[2] - from[2]],
        long * length, width, tint, {
        up: [0.86, 0.5, 0], steps: 3, droop: 0.02, bow: 0.05, cup: 0.18, coat: false, bone, pair: true,
      });
    }
  });
}
// The open wing: an arm of two bones and a fan of feathers behind it, with a row of coverts above.
export function open(s, { arm, hand, tip, broad, long, flight, cover, fingers = 5, inner = 4 }) {
  const vane = { coat: false, pair: true, steps: 3, droop: 0.05, bow: 0.05 };
  for (let i = 0; i < fingers; i++) {
    const f = i / (fingers - 1);
    s.quill(hand.map((n, k) => lerp(n, tip[k], 0.12 + 0.8 * f)), [0.12 + 1.15 * f, 0.02, -1 + 0.75 * f],
      long * (1 + 0.24 * Math.sin(f * 2.6)), broad * (1 - 0.2 * f), flight, {
      ...vane, bone: 'wing2L',
    });
  }
  for (let i = 0; i < inner; i++) {
    const f = (i + 0.4) / inner;
    s.quill(arm.map((n, k) => lerp(n, hand[k], f)), [0.06 * i - 0.05, 0, -1], long * (0.84 + 0.05 * i),
      broad * 1.1, flight, {
      ...vane, bone: 'wing1L',
    });
  }
  const count = fingers + inner - 2;
  for (let i = 0; i < count; i++) {
    const f = i / (count - 1),
      far = f > 0.5,
      at = far ? hand.map((n, k) => lerp(n, tip[k], f * 1.6 - 0.8)) : arm.map((n, k) =>
        lerp(n, hand[k], f * 2));
    s.quill([at[0], at[1] + 0.035, at[2] + 0.03], [far ? f : 0.05, 0, -1], long * 0.5, broad * 1.2, cover, {
      ...vane, steps: 2, bone: far ? 'wing2L' : 'wing1L',
    });
  }
}
// Shank and toes. `web` spans skin between them.
export function foot(s, [knee, ankle, sole], thick, tint, { reach = 0.13, web = false } = {}) {
  const horn = { layer: pelt.plain, pair: true };
  s.tube([[...knee, thick * 1.7], [...ankle, thick * 1.35]], tint, { sides: 5, bone: 'legL', ...horn });
  s.tube(
    [[...ankle, thick * 1.35], [lerp(ankle[0], sole[0], 0.5), lerp(ankle[1], sole[1], 0.5),
      lerp(ankle[2], sole[2], 0.5), thick], [...sole, thick * 1.2]],
    tint, { sides: 5, bone: 'shankL', ...horn },
  );
  const [x, , z] = sole;
  for (const [a, far] of [[-0.5, 0.92], [0, 1], [0.5, 0.92], [Math.PI, 0.6]]) // prettier-ignore
    s.tube(
      [[x, 0.022, z, thick * 1.1], [x + Math.sin(a) * reach * far * 0.6, 0.02,
        z + Math.cos(a) * reach * far * 0.6, thick], [x + Math.sin(a) * reach * far, 0.006,
          z + Math.cos(a) * reach * far, 0]],
      tint, { sides: 4, bone: 'toeL', ...horn },
    );
  if (!web) return;
  const ray = (a, far) => ({ x: x + Math.sin(a) * reach * far, y: 0.016, z: z + Math.cos(a) * reach * far });
  s.sheet([[x, 0.022, z], [x, 0.022, z], [x, 0.022, z], ray(-0.5, 0.86), ray(0, 0.9),
    ray(0.5, 0.86)].map((p) => (Array.isArray(p) ? p : [p.x, p.y, p.z])), 3, [].concat(tint)[0], {
    bone: 'toeL', pair: true, layer: pelt.plain,
  });
}

// `m`: hop or step, metres of a stride (`stride`), beats a second (`beat`), how high the wing goes
// (`deep`), a bout of beats and a rest between them (`bout`), how far the neck bends down to the ground
// (`peck`), how far one who walks bends his knees and steps under himself (`crouch`, `under`) and so on.
const plain = { hop: 0, crouch: 0, under: 0, sink: 0, roll: 0, stoop: 0, tuck: 0, fan: 0, nip: 9, high: [0, 0, 0] };
export function perch(rig, group, look) {
  const m = { ...plain, ...look };
  const user = group.userData,
    now = { go: 0, fly: 0, up: 0, low: 0, float: 0, phase: 0, beat: 0 },
    necks = [1, 2, 3].map((i) => rig['neck' + i]).filter(Boolean),
    sides = [['L', 1], ['R', -1]]; // prettier-ignore
  let last = null,
    seen = null;
  const { rest } = rig.root.userData;
  const at = (name) => {
    let y = 0,
      z = 0;
    for (let b = rig[name]; b?.isBone; b = b.parent) {
      y += b.userData.rest.y;
      z += b.userData.rest.z;
    }
    return [y, z];
  };
  const [hip, ankle, toe] = ['legL', 'shankL', 'toeL'].map(at),
    limb = [Math.hypot(ankle[0] - hip[0], ankle[1] - hip[1]),
      Math.hypot(toe[0] - ankle[0], toe[1] - ankle[1])],
    way = [Math.atan2(ankle[1] - hip[1], ankle[0] - hip[0]), Math.atan2(toe[1] - ankle[1],
      toe[0] - ankle[0])];
  const near = (a) => a - tau * Math.round(a / tau);
  // The heel of a bird bends backwards: hip, heel and toes lie in one upright plane.
  function reach(side, lift, ahead, drop, tip) {
    const y = toe[0] + lift - (hip[0] - drop),
      z = toe[1] + ahead - hip[1],
      far = clamp(Math.hypot(y, z), Math.abs(limb[0] - limb[1]) + 0.01, (limb[0] + limb[1]) * 0.998),
      aim = Math.atan2(z, y),
      open = Math.acos(clamp((limb[0] ** 2 + far * far - limb[1] ** 2) / (2 * limb[0] * far), -1, 1));
    const upper = aim + open,
      knee = [limb[0] * Math.cos(upper), limb[0] * Math.sin(upper)],
      lower = Math.atan2(far * Math.sin(aim) - knee[1], far * Math.cos(aim) - knee[0]);
    const a = near(upper - way[0]),
      b = near(lower - way[1]);
    return [a - tip, b - a, -b];
  }
  return (t, moving) => {
    const dt = last === null ? 0 : clamp(t - last, 0, 0.1),
      ease = (name, to, rate) => (now[name] = last === null ? to : lerp(now[name], to,
        1 - Math.exp(-dt * rate)));
    last = t;
    // The ground passes as fast as the view moves the bird.
    let x = 0,
      z = 0;
    for (let n = group; n; n = n.parent) {
      x += n.position.x;
      z += n.position.z;
    }
    const pace = seen && dt > 0 ? Math.min(20, Math.hypot(x - seen[0], z - seen[1]) / dt) / group.scale.y : 0;
    seen = [x, z];
    const fly = ease('fly', user.flies ? 1 : 0, 9),
      float = ease('float', user.swims && !user.flies ? 1 : 0, 6),
      go = ease('go', moving && !user.flies ? 1 : 0, 10),
      up = ease('up', user.alert ? 1 : 0, 8),
      wish = user.graze ?? smoothstep(Math.sin(t * m.idle), 0.1, 0.4),
      low = ease('low', (moving || user.alert || user.flies ? 0 : 1) * wish, m.nip);
    now.phase += (dt * pace) / m.stride;
    const p = wrap(now.phase),
      land = 1 - fly;
    // Beats come in bouts, with a moment of gliding or falling between them.
    const work = m.bout ? smoothstep(Math.sin(t * m.bout), -0.75, -0.35) : 1;
    now.beat += dt * m.beat * tau * (0.35 + 0.65 * work);
    const flap = (late) => Math.sin(now.beat - late) * work;

    // A hop is a leap from both feet: while they stand the body does not move over the ground.
    const down = 0.42,
      hop = m.hop ? go * land : 0,
      still = p < down ? 0.5 - p / down : (p - down) / (1 - down) - 0.5;
    const nibble = low * m.dab * Math.max(0, Math.sin(t * m.dabs)) * land,
      waddle = Math.sin(p * tau) * go * land * (1 - float) * m.roll,
      bobbing = float * 0.02 * Math.sin(t * 1.7);
    // Short legs reach the ground only right below: who walks bends his knees and steps under himself.
    const drop = (low * m.stoop + (go - (m.hop ? go : 0)) * (1 - float) * m.crouch) * land;
    rig.root.position.set(
      rest.x + waddle * 0.25,
      rest.y + hop * m.hop * hill(p,
        down, 1) - drop - float * m.sink + bobbing + fly * (0.06 - 0.05 * Math.cos(now.beat) * work),
      rest.z + hop * still * m.stride * down,
    );
    const pitch = m.bow * low * land - 0.16 * up * land - 0.3 * hop * hill(p, down - 0.1,
      down + 0.3) + fly * m.lie;
    rig.root.rotation.set(pitch, 0.05 * Math.sin(t * 0.8) * float, waddle);
    // Neck and head: quick glances, held for a moment and then broken.
    const glance = Math.sign(Math.sin(t * m.quick)) * smoothstep(Math.abs(Math.sin(t * m.quick)), 0.1,
      0.3) * (1 - low) * land,
      nod = go * land * (1 - hop) * Math.sin(p * tau * 2);
    necks.forEach((neck, i) =>
      neck.rotation.set(
        m.neck[i] * low * land * (1 - float * 0.35) + m.out[i] * fly - m.high[i] * up + 0.05 * nod + 0.03 * Math.sin(t * 0.9 - i) * land + nibble * 0.3,
        glance * 0.12 + 0.12 * (user.look ?? 0) * up, 0,
      ),
    );
    rig.head.rotation.set(
      m.face * low * land - pitch * 0.7 * land + nibble + m.level * fly + 0.12 * nod - 0.05 * up,
      glance * 0.5 * (1 - fly) + (user.look ?? 0) * 0.5 * up, 0.08 * glance,
    );
    if (rig.jaw) rig.jaw.rotation.x = 0.32 * Math.max(0,
      Math.sin(t * 9)) * smoothstep(Math.sin(t * 0.7 + 2), 0.93, 0.97);
    rig.tail1.rotation.set(
      -0.1 * low + 0.2 * Math.max(0, Math.sin(t * 4.3)) ** 8 * land + 0.08 * flap(1.2) * fly - m.fan * fly,
        0.1 * Math.sin(t * 1.1) * float, 0,
    );
    // Wings. Shut, they give a shrug now and then.
    const shrug = 0.12 * Math.max(0, Math.sin(t * 0.61 + 1)) ** 40;
    for (const [side, k] of sides) {
      const shut = 1 - smoothstep(fly, 0.15, 0.45),
        wide = smoothstep(fly, 0.1, 0.6);
      rig['fold' + side].scale.setScalar(Math.max(0.001, shut));
      rig['fold' + side].rotation.z = k * (shrug + 0.5 * fly);
      const wing = rig['wing1' + side],
        out = rig['wing2' + side];
      wing.scale.set(Math.max(0.001, lerp(0.2, 1, wide)), wide > 0.02 ? 1 : 0.001, Math.max(0.001, wide));
      wing.rotation.set(0.16 * flap(1.3), k * (0.1 + 0.5 * (1 - work) * m.tuck),
        k * (m.rise + m.deep * flap(0)));
      out.rotation.set(0, -k * (0.16 * flap(1.1) - 0.1 - 1.4 * (1 - work) * m.tuck),
        k * (0.7 * m.deep * flap(0.8) - 0.1));
      // Legs: planted while the body passes over them, tucked away in the air, paddling on the water.
      const turnOf = wrap(p + (k > 0 ? 0 : 0.5)),
        duty = 0.6,
        half = (m.stride * duty) / 2,
        swing = (turnOf - duty) / (1 - duty);
      const walk = (1 - hop / Math.max(go, 0.001)) * go * land;
      let lift = 0,
        ahead = 0,
        curl = 0;
      if (walk > 0.01) {
        if (turnOf < duty) ahead = lerp(half, -half, turnOf / duty);
        else {
          ahead = lerp(-half, half, smoothstep(swing, 0, 1));
          lift = m.lift * Math.sin(Math.PI * swing);
          curl = 0.5 * Math.sin(Math.PI * swing);
        }
        ahead += m.under;
      }
      const paddle = float * (0.35 + 0.65 * go) * Math.sin(t * (4 + 5 * go) + (k > 0 ? 0 : Math.PI));
      const [a, b, c] = reach(side, lift * walk, ahead * walk,
        rest.y - rig.root.position.y + hop * m.hop * hill(p, down, 1), pitch);
      const leap = hop * hill(p, down, 1);
      rig['leg' + side].rotation.x = lerp(lerp(a, 0.5 + 0.5 * paddle, float), 1.05, fly) + 0.5 * leap;
      rig['shank' + side].rotation.x = lerp(lerp(b, -0.1 + 0.3 * paddle, float), 0.85, fly) - 0.4 * leap;
      rig['toe' + side].rotation.x = lerp(lerp(c + curl * walk, 0.6 + 0.6 * paddle, float), 0.35,
        fly) + 0.4 * leap;
      rig['leg' + side].rotation.z = -waddle;
    }
  };
}
