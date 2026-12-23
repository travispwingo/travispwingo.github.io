import { MathUtils } from './lib/three.module.min.js';
import { species } from './sculpt.js';
import { pelt } from './pelt.js';
import { Beast, frame, loft, lump, slide } from './anatomy.js';
import { ear, eye } from './features.js';
import { footing } from './ground.js';
import { calm } from './lumber.js';

// Birds that fight on the wing: a hawk, an owl and a carrion vulture. They share the bones of a wing and the way
// they fly; the body, the head and every feather are their own.
export const fowl = {};
const { lerp, clamp, smoothstep } = MathUtils;
const smooth = (a, b, n) => slide(0, 1, a, b, n);
const hill = (n, a, b) => (n > a && n < b ? Math.sin((Math.PI * (n - a)) / (b - a)) : 0);

const kinds = {
  hawk: {
    dyes: [0xf3e4c4, 0xc08a4c, 0x7a4a2a, 0x2e1f1a],
    flight: [0xc8a070, 0x7a4a2a, 0x2a1b18],
    cover: [0x7a4a2a, 0xa06a3a, 0xc89858],
    beak: [0xf0b428, 0x5a5048, 0x201a1c],
    foot: 0xf0b428,
    iris: 0xffb020,
    broad: 0.21,
    slot: 1,
    tail: [0.62, 5, 0.12],
  },
  owl: {
    dyes: [0xf6efe0, 0xc4a884, 0x86694e, 0x37291f],
    flight: [0xd8c4a4, 0x8a6c50, 0x4a382c],
    cover: [0x7a5e46, 0xa08262, 0xcdb898],
    beak: [0x4a4038, 0x8a7a5c, 0x2a2422],
    foot: 0xd8c4a0,
    iris: 0xff8a1c,
    broad: 0.27,
    slot: 0.4,
    tail: [0.4, 5, 0.1],
  },
  vulture: {
    dyes: [0xe8d8c4, 0xb0584c, 0x4a3a40, 0x1e191f],
    flight: [0x5a4a4c, 0x32282e, 0x17131a],
    cover: [0x2c2329, 0x43363b, 0x5e4e4c],
    beak: [0xc8a088, 0xe8d4a8, 0x3a302c],
    foot: 0x9a8a80,
    iris: 0xe8e070,
    broad: 0.25,
    slot: 1.3,
    tail: [0.44, 5, 0.09],
  },
};
// The leading edge of the wing, from the shoulder over elbow and wrist.
const arm = [
  [0.13, 1.42, 0.2],
  [0.62, 1.47, 0.08],
  [1.12, 1.47, 0.3],
];
const along = (t) => {
  const i = Math.min(1, Math.floor(t)),
    f = t - i;
  return arm[i].map((n, k) => n + (arm[i + 1][k] - n) * f);
};
function bird(kind) {
  const look = kinds[kind],
    owl = kind === 'owl',
    bald = kind === 'vulture';
  const at = owl ? frame([0, 1.5, 0.4], 0.1, 1.25) : bald ? frame(
    [0, 1.42, 0.78], 0.34, 0.95
  ) : frame([0, 1.52, 0.5], 0.2, 1);
  const s = new Beast([
    ['root', null, 0, 1.3, -0.04],
    ['chest', 'root', 0, 1.34, 0.12],
    ['neck', 'chest', 0, 1.42, 0.3],
    ['head', 'neck', ...at([0, -0.03, -0.06])],
    ['jaw', 'head', ...at([0, -0.05, 0.08])],
    ['wing1L', 'chest', ...arm[0]],
    ['wing2L', 'wing1L', ...arm[1]],
    ['wing3L', 'wing2L', ...arm[2]],
    ['tail1', 'root', 0, 1.28, -0.4],
    ['legL', 'root', 0.11, 1.2, -0.04],
    ['toeL', 'legL', 0.12, 0.96, 0.0],
  ]);
  const fat = owl ? 1.18 : 1;
  const body = [
    loft(['chest', 'chest', 'chest', 'root', 'root', 'tail1'], [
      [0, 1.42, 0.38, 0.12 * fat, 0.12, 0.15],
      [0, 1.36, 0.2, 0.2 * fat, 0.17, 0.22],
      [0, 1.32, -0.02, 0.2 * fat, 0.16, 0.2],
      [0, 1.29, -0.24, 0.14 * fat, 0.12, 0.14],
      [0, 1.28, -0.4, 0.08, 0.06, 0.07],
      [0, 1.28, -0.5, 0.05, 0.05, 0.05],
    ]),
    loft('neck', bald
      ? [
        [0, 1.4, 0.72, 0.06, 0.06], [0, 1.36, 0.6, 0.065, 0.065], [0, 1.38, 0.44, 0.08, 0.08],
        [0, 1.4, 0.3, 0.12, 0.12],
      ]
      : [
        [0, 1.5, 0.44, 0.12 * fat, 0.12], [0, 1.44, 0.32, 0.15 * fat, 0.15], [0, 1.38, 0.2, 0.16 * fat, 0.16],
      ], { k: 0.08 }),
    loft(
      'legL',
      [[0.11, 1.24, -0.04, 0.09, 0.11], [0.115, 1.12, -0.04, 0.066, 0.08], [0.12, 1.0, -0.01, 0.034, 0.036]]
    ),
  ];
  const skull = owl
    ? [
        at.lump('head', [0, 0, 0], [0.2, 0.175, 0.165], [0, 0, 0], { k: 0.06 }),
        at.lump('head', [0.075, 0.0, 0.115], [0.09, 0.1, 0.05], [0, 0.3, 0], { k: 0.03 }),
      ]
    : [
        at.lump('head', [0, 0.01, 0], [0.095, 0.092, 0.125], [0.1, 0, 0], { k: 0.05 }),
        at.loft(
          'head',
          [
            [0.01, 0.055, 0.1, 0.03, 0.022], [0.06, 0.066, 0.06, 0.034, 0.024],
            [0.085, 0.06, -0.02, 0.026, 0.02],
          ],
          { k: 0.024 }
        ),
      ];
  const paint = (x, y, z, n) => {
    const [a, b, c] = at.home(x, y, z);
    // Dark back, pale breast with rows of dashes.
    let t = slide(0.35, 2.2, -0.45, 0.25, n.y);
    const dash = Math.sin(y * 62 + Math.sin(x * 40) * 1.2) * Math.cos(
      x * 48 + Math.floor((y * 62) / Math.PI) * 1.6
    );
    if (n.y < 0.2) t += 1.5 * smooth(0.45, 0.8, dash) * smooth(0.5, 0.3, z);
    if (bald) t = z > 0.42 ? 1 + 0.5 * smooth(
      0.4, 0.9, Math.sin(z * 90)
    ) - 0.5 * n.y * smooth(0.7, 0.8, z) : 2.6 - 0.4 * n.y;
    else if (owl && c > -0.05) {
      // Two pale discs, ringed with dark, that meet over the beak.
      const disc = Math.hypot(a - 0.078, b - 0.004);
      t = c > 0.02 ? slide(0.25, 3, 0.088, 0.104, disc) : 1.9;
      if (disc > 0.112) t = 1.8 - 0.5 * n.y;
      t = slide(t, 2.4, 0.05, 0.03, disc);
    } else if (!owl && c > -0.12) {
      t = slide(2.1, 0.4, -0.01, -0.035, b);
      t = slide(t, 3, 0.05, 0.03, Math.hypot(a - 0.08, (b - 0.0) * 0.8, (c - 0.04) * 0.6));
    }
    return clamp(t, 0, 3);
  };
  s.hide([...body, ...skull], paint, {
    step: 0.056,
    closer: [[at([0, -0.24, -0.2]).slice(0, 3), [0.3, at([0, 0.26, 0])[1], 1.2], 0.03]],
    grain: 1.5,
    legs: 0,
  });
  // Beak, with a dark hook that overhangs the lower half.
  const k = owl ? 0.72 : bald ? 1.35 : 1,
    z0 = owl ? 0.125 : 0.085;
  s.tube(
    [
      [0, 0.012, z0, 0.075 * k, 0.07 * k, 0.8], [0, 0.012, z0 + 0.055 * k, 0.066 * k, 0.066 * k, 1.1],
      [0, -0.008 * k, z0 + 0.115 * k, 0.046 * k, 0.05 * k, 1.1],
      [0, -0.05 * k, z0 + 0.145 * k, 0.026 * k, 0.03 * k, 1], [0, -0.088 * k, z0 + 0.13 * k, 0, 0, 1],
    ].map(at),
    look.beak, { sides: 8, smooth: 2, layer: pelt.plain, bone: 'head' }
  );
  s.tube(
    [
      [0, -0.03, z0 - 0.01, 0.06 * k, 0.03 * k, 0.8], [0, -0.036, z0 + 0.06 * k, 0.05 * k, 0.026 * k, 1],
      [0, -0.034, z0 + 0.1 * k, 0, 0, 1],
    ].map(at),
    look.beak.slice(0, 2), { sides: 6, layer: pelt.plain, bone: 'jaw' }
  );
  if (owl) {
    eye(
      s, at([0.078, 0.006, 0.15]), at.way([0.3, 0.02, 1]), 0.105, look.iris,
      { slant: 0.4, hood: 0.34, tall: 0.95, spot: 0.42, blaze: 0.8, deep: -0.1 }
    );
    ear(
      s, at([0.1, 0.13, 0.04]), at.way([0.5, 1, -0.3]), at.way([0.2, 0, 1]), 0.17, 0.08,
      { tone: 2, tip: 3, inner: 1.2, bone: 'head' }
    );
  } else
    eye(
      s, at([0.08, 0.02, 0.05]), at.way([0.85, 0.1, 0.55]), bald ? 0.06 : 0.066, look.iris,
      { slant: 0.4, hood: 0.55, blaze: 0.8, deep: 0 }
    );

  // Flight feathers: seven fingers on the hand, eight on the arm, four at the body, then two rows of coverts.
  const vane = { coat: false, pair: true, steps: 4 };
  for (let i = 0; i < 7; i++) {
    const f = i / 6;
    s.quill(
      [1.1 + 0.1 * f, 1.468, 0.24 + 0.05 * f], [0.12 + 1.2 * f, 0.05, -1 + 0.95 * f],
      0.72 + 0.26 * Math.sin(f * 2.4), look.broad * (1 - 0.18 * look.slot), look.flight,
      { ...vane, bone: 'wing3L', droop: 0.02, bow: 0.05, up: [-0.05, 1, 0] }
    );
  }
  for (let i = 0; i < 6; i++)
    s.quill(
      along(1.02 + i * 0.16), [0.03 * i, 0, -1], 0.6 + 0.025 * i, look.broad, look.flight,
      { ...vane, bone: 'wing2L', droop: 0.06, up: [-0.08, 1, 0] }
    );
  for (let i = 0; i < 4; i++)
    s.quill(
      along(0.2 + i * 0.22), [0, 0, -1], 0.5 + 0.03 * i, look.broad, look.flight,
      { ...vane, bone: 'wing1L', droop: 0.08, up: [-0.12, 1, 0] }
    );
  for (const [row, long] of [[0, 0.36], [1, 0.2]]) // prettier-ignore
    for (let i = 0; i < 9; i++) {
      const t = 0.12 + i * 0.235,
        hand = Math.max(0, t - 1.75) * 3.4,
        [x, y, z] = along(Math.min(1.98, t));
      s.quill(
        [x, y + 0.03 + 0.026 * row, z + 0.02], [0.05 + 1.1 * hand, 0.02, -1 + 0.6 * hand], long,
        look.broad * 1.05, look.cover,
        {
          ...vane, steps: 3, bone: t < 1 ? 'wing1L' : hand ? 'wing3L' : 'wing2L', droop: -0.12, bow: 0.04,
          up: [-0.08, 1, 0],
        }
      );
    }
  const [tail, count, fan] = look.tail;
  for (let i = -(count - 1) / 2; i <= (count - 1) / 2; i++)
    s.quill(
      [0.022 * i, 1.29 - 0.004 * Math.abs(i), -0.38], [fan * 1.6 * i, 0.02, -1], tail - 0.03 * Math.abs(i),
      0.17, look.flight, { coat: false, steps: 4, bone: 'tail1', droop: 0.05 }
    );
  // Shanks and talons.
  s.tube(
    [[0.12, 1.04, -0.01, 0.05], [0.12, 0.94, 0.0, 0.042], [0.12, 0.91, 0.01, 0.055]], look.foot,
    { sides: 5, layer: pelt.plain, bone: 'toeL', pair: true }
  );
  for (const [x, z] of [[-0.06, 0.1], [0, 0.13], [0.06, 0.1], [0, -0.09]]) // prettier-ignore
    s.tube(
      [
        [0.12, 0.92, 0.01, 0.04, 0.04, 1], [0.12 + x, 0.91, 0.01 + z, 0.036, 0.036, 1],
        [0.12 + x * 1.2, 0.85, 0.01 + z * 1.35, 0.024, 0.024, 0.3],
        [0.12 + x * 1.1, 0.8, 0.01 + z * 1.2, 0, 0, 0.3],
      ],
      look.foot, { sides: 4, layer: pelt.plain, bone: 'toeL', pair: true }
    );
  // Trousers, and for the vulture a ruff out of which the bare neck comes.
  s.fringe(
    [[0.12, 1.14, 0.05], [0.18, 1.12, -0.04], [0.11, 1.12, -0.12]], [0, -1, -0.2], 0.13,
    { teeth: 5, seed: 3, rise: 0.15, bone: 'legL' }
  );
  if (bald)
    for (const [z, long, seed, tone] of [[0.36, 0.2, 5, 0.9], [0.3, 0.24, 6, 1.9]]) // prettier-ignore
      s.fringe(
        [[0.02, 1.54, z - 0.04], [0.14, 1.46, z], [0.14, 1.32, z + 0.02], [0.02, 1.22, z + 0.04]],
        [0.6, 0.1, 0.6 - seed * 0.1], long,
        { teeth: 9, seed, rise: 0.7, tone, tip: tone > 1 ? 2.6 : 0, bone: 'chest' }
      );
  // The arm of the wing comes last: it needs flesh of its own to hang on, which nothing else may see.
  s.guide(
    [0, 1, 2].map(
      (i) => loft(
        'wing' + (i + 1) + 'L', [arm[i], arm[i + 1] ?? [1.5, 1.47, 0.2]].map((p) => [...p, 0.05, 0.05])
      )
    )
  );
  s.tube(
    arm.map(([x, y, z], i) => [x, y, z + 0.01, [0.12, 0.09, 0.05][i], [0.12, 0.08, 0.045][i]]), look.cover[0],
    { sides: 6, smooth: 2, layer: pelt.feather, pair: true, coat: false }
  );
  return s;
}

// Flying: a few strong beats and a glide. Standing still they tread the air upright; a blow is struck with the feet.
export function soar(rig, group, { rate = 2.1, deep = 0.62, glide = 0.45, high = 0, tuck = 1 } = {}) {
  const soil = footing(rig),
    trunk = [rig.root, rig.chest],
    wings = ['L', 'R'].map((side) => [1, 2, 3].map((i) => rig['wing' + i + side]));
  const state = { go: 0, wind: 0, last: null, phase: 0 };
  return (t, moving, since = 9, casting = false) => {
    const first = state.last === null,
      dt = first ? 0 : clamp(t - state.last, 0, 0.1),
      ease = (k) => (first ? 1 : 1 - Math.exp(-dt * k));
    state.last = t;
    state.go = lerp(state.go, Number(!!moving), ease(4));
    state.wind = lerp(state.wind, Number(!!casting), ease(6));
    const { daze, fear, sleep, sting } = group.userData.temper ?? calm;
    const fall = group.userData.fall || 0,
      alive = 1 - smoothstep(fall, 0, 0.25),
      go = state.go * alive,
      wind = state.wind * alive;
    const n = since / 0.85,
      hot = n > 0 && n < 1 ? alive : 0,
      rear = hot * smoothstep(n, 0, 0.22) * (1 - smoothstep(n, 0.3, 0.46)),
      strike = hot * smoothstep(n, 0.26, 0.42) * (1 - smoothstep(n, 0.58, 1));
    const hurt = (hill((group.userData.flinch ?? 9) / 0.4, 0, 1) + sting) * alive;
    // Work hard, then rest on the wing.
    const rest = go * glide * smoothstep(Math.sin(t * 0.9), 0.1, 0.6) * (1 - rear) * (1 - fear);
    const quick = rate * (1 + 0.25 * (1 - go) + 0.5 * wind + 0.8 * fear + 0.4 * hurt) * (1 - 0.35 * sleep);
    state.phase = first ? t * rate : state.phase + dt * quick;
    const turnOf = state.phase * Math.PI * 2,
      flap = (late) => {
        const w = Math.sin(turnOf - late);
        return (w > 0 ? w ** 0.8 : -((-w) ** 1.25)) * (1 - rest) * (1 - 0.45 * sleep);
      };
    const lift = -Math.cos(turnOf) * 0.07 * (1 - rest),
      sink = smoothstep(fall, 0.05, 0.75),
      spin = smoothstep(fall, 0, 0.8);
    const upright = (1 - go) * 0.62 * alive;
    const { rest: home } = rig.root.userData;
    rig.root.position.set(
      home.x + 0.05 * Math.sin(t * 1.3) * alive + 0.12 * daze * Math.sin(t * 3),
      lerp(
        home.y + high + lift + 0.05 * Math.sin(t * 0.8) + 0.24 * rear - 0.22 * strike - 0.45 * sleep, 0.24,
        sink
      ),
      home.z + 0.34 * strike - 0.2 * rear - 0.12 * hurt,
    );
    rig.root.rotation.set(
      -upright - 0.5 * rear + (0.14 - 0.55) * strike - 0.25 * wind - 0.2 * hurt + 0.1 * go + 0.25 * sleep +
        0.5 * hill(fall, 0, 0.8),
      0.1 * Math.sin(t * 0.7) * alive + 2.2 * spin,
      0.14 * Math.sin(t * 0.9) * go * (1 - rest) + 0.22 * rest * Math.sin(t * 0.45) + 0.25 * daze *
        Math.sin(t * 2.4) + 0.2 * hurt + 2.7 * spin,
    );
    rig.chest.rotation.set(0.04 * flap(0.4), 0, 0);
    rig.neck.rotation.set(
      0.5 * upright - 0.05 * flap(0.4) + 0.3 * rear + 0.1 * strike - 0.2 * wind + 0.4 * sleep,
      0.2 * Math.sin(t * 0.6) * alive * (1 - go), 0
    );
    rig.head.rotation.set(
      0.42 * upright + 0.24 * rear + 0.25 * strike - 0.1 * wind + 0.5 * sleep + 0.5 * fall,
      0.35 * Math.sin(t * 0.8) * (1 - go) * alive, 0.3 * daze * Math.sin(t * 2)
    );
    rig.jaw.rotation.x = 0.03 + 0.55 * wind + 0.5 * hill(n, 0.05, 0.6) * hot + 0.4 * hurt + 0.3 * fall;
    rig.tail1.rotation.set(
      0.1 * flap(1.2) + 0.45 * upright + 0.4 * rear - 0.1 * go, 0.1 * Math.sin(t * 0.9 + 1) * go, 0
    );
    for (const [side, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const raise = 0.55 * rear + 0.45 * wind + 0.3 * strike,
        // On its back, one wing under it and one flung out over the grass.
        limp = fall * (s > 0 ? -0.5 : 0.42),
        fold = 0.9 * sleep * 0.3;
      rig['wing1' + side].rotation.set(
        0.22 * flap(1.3) * (1 - go * 0.5), s * (0.12 * go + fold + 0.6 * spin),
        s * ((0.1 + deep * flap(0) + raise) * alive + 0.1 * rest - limp)
      );
      rig['wing2' + side].rotation.set(
        0, s * (0.1 * go - 0.18 * flap(1.1) + fold + 0.5 * spin),
        s * ((-0.12 + deep * 0.5 * flap(0.75) + 0.3 * raise) * alive - 0.5 * limp)
      );
      rig['wing3' + side].rotation.set(
        0, s * (0.15 * go - 0.2 * flap(1.2) + fold),
        s * ((-0.02 + deep * 0.55 * flap(1.35) + 0.2 * raise) * alive - 0.3 * limp)
      );
      rig['leg' + side].rotation.set(
        lerp(-0.1, 1.15 * tuck, go) * alive - 1.1 * strike * (1 + 0.2 * s) - 0.5 * rear + 0.06 * flap(1) +
          0.4 * fall,
        0, s * (0.1 + 0.15 * strike)
      );
      rig['toe' + side].rotation.x = lerp(0.2, 0.5, go) - 0.7 * strike + 0.5 * fall;
    }
    if (fall > 0.6) {
      const down = smoothstep(fall, 0.6, 0.85);
      soil.drop(rig.root, trunk, down);
      for (const wing of wings) soil.lay(wing, 0, 1.3 * down);
      soil.lay([rig.neck, rig.head], 0, 0.9 * down);
    }
  };
}
fowl.Hawk = species(
  () => bird('hawk'), (rig, group) => soar(rig, group, { rate: 2.2 }), { scale: 1.12, dyes: kinds.hawk.dyes }
);
fowl.Owl = species(
  () => bird('owl'), (rig, group) => soar(rig, group, { rate: 1.75, deep: 0.7, glide: 0.6 }),
  { scale: 1.18, dyes: kinds.owl.dyes }
);
fowl.Vulture = species(
  () => bird('vulture'), (rig, group) => soar(rig, group, { rate: 1.5, deep: 0.66, glide: 0.7 }),
  { scale: 1.35, dyes: kinds.vulture.dyes }
);
