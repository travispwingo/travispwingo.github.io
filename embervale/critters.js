import { MathUtils } from './lib/three.module.min.js';
import { species } from './sculpt.js';
import { pelt } from './pelt.js';
import { Beast, frame, loft, lump, slide } from './anatomy.js';
import { ear, eye } from './features.js';

// The small and harmless: a rabbit, a squirrel, a frog, a skink and two sizes of songbird. Each is drawn about a
// metre long, where the clay is easy to work, and shrunk when it is set down in the grass.
export const critters = {};
const { lerp, clamp, smoothstep } = MathUtils;
const hill = (n, a, b) => (n > a && n < b ? Math.sin((Math.PI * (n - a)) / (b - a)) : 0);
// Follow a wish smoothly, whatever the frame rate.
const follow = () => {
  let last = null;
  const now = {};
  return (t, wishes) => {
    const dt = last === null ? 1 : clamp(t - last, 0, 0.1);
    last = t;
    for (const [name, [to, rate]] of Object.entries(wishes))
      now[name] = lerp(now[name] ?? to, to, 1 - Math.exp(-dt * rate));
    return now;
  };
};

function rabbit() {
  const at = frame([0, 0.68, 0.46], 0.1, 1);
  const s = new Beast([
    ['root', null, 0, 0.42, -0.22],
    ['chest', 'root', 0, 0.44, 0.14],
    ['head', 'chest', ...at([0, -0.04, -0.08])],
    ['earL', 'head', ...at([0.06, 0.13, -0.06])],
    ['foreL', 'chest', 0.1, 0.34, 0.26],
    ['hindL', 'root', 0.17, 0.32, -0.22],
    ['footL', 'hindL', 0.18, 0.08, -0.36],
  ]);
  s.hide(
    [
      loft(['chest', 'chest', 'root', 'root'], [
        [0, 0.46, 0.3, 0.14, 0.17, 0.14],
        [0, 0.46, 0.08, 0.2, 0.22, 0.2],
        [0, 0.44, -0.2, 0.25, 0.27, 0.25],
        [0, 0.36, -0.42, 0.16, 0.18, 0.12],
      ]),
      loft('chest', [[0, 0.62, 0.42, 0.13, 0.13], [0, 0.5, 0.26, 0.17, 0.18]]),
      at.lump('head', [0, 0.0, 0.02], [0.14, 0.135, 0.17]),
      at.lump('head', [0, -0.045, 0.16], [0.095, 0.075, 0.08]),
      lump('hindL', [0.18, 0.3, -0.22], [0.12, 0.2, 0.2], [0.2, 0, 0]),
      loft('footL', [[0.18, 0.09, -0.36, 0.08, 0.08], [0.19, 0.055, -0.04, 0.075, 0.06]]),
      loft(
        'foreL',
        [[0.1, 0.36, 0.26, 0.09, 0.1], [0.11, 0.18, 0.3, 0.07, 0.075], [0.11, 0.06, 0.38, 0.072, 0.065]]
      ),
    ],
    (x, y, z, n) => {
      const [a, b, c] = at.home(x, y, z);
      if (c > -0.1 && b > -0.16) return slide(
        slide(1.9, 0.5, -0.02, -0.09, b), 0.3, 0.07, 0.045, Math.hypot(a - 0.12, b - 0.03, (c - 0.07) * 0.8)
      );
      return slide(slide(1.8, 0.2, 0.0, -0.7, n.y), 2.4, 0.5, 0.95, n.y);
    },
    {
      step: 0.092,
      closer: [[[0, 0.5, 0.36], [0.3, 0.9, 0.8], 0.06], [[0.02, -0.05, -0.5], [0.34, 0.24, 0.5], 0.062]],
      legs: 0.2,
    },
  );
  eye(
    s, at([0.115, 0.03, 0.06]), at.way([1, 0.1, 0.35]), 0.066, 0x2a140c,
    { calm: true, slant: 0, hood: 0.16, deep: 0, tall: 0.9, spot: 0.7 }
  );
  ear(
    s, at([0.06, 0.12, -0.06]), at.way([0.2, 1, -0.32]), at.way([0.45, 0, 1]), 0.42, 0.13,
    { tone: 2, tip: 2.7, inner: 0.3, round: 1.3 }
  );
  s.tube(
    [[0, -0.02, 0.225, 0.034, 0.03], [0, -0.03, 0.245, 0]].map(at), 0xb87870,
    { sides: 5, layer: pelt.plain, bone: 'head' }
  );
  // The white scut, the last anybody sees of it.
  for (const [seed, up] of [[1, 0.3], [2, 1]]) // prettier-ignore
    s.fringe(
      [[0.0, 0.4, -0.5], [0.07, 0.44, -0.48], [0.04, 0.52, -0.45]], [0.1, up, -1], 0.16,
      { teeth: 5, seed, tone: 0, tip: 0, rise: 0.8, bone: 'root' }
    );
  return s;
}
const lope = (rig, group) => {
  const feel = follow();
  const { root, chest, head } = rig;
  return (t, moving, since = 9) => {
    const { go, up } = feel(t, { go: [Number(!!moving), 12], up: [group.userData.alert ? 1 : 0, 9] });
    const p = (t * 3.1) % 1,
      air = hill(p, 0.12, 0.72) * go,
      push = hill(p, -0.08, 0.32) * go,
      reach = hill(p, 0.4, 0.95) * go,
      nibble = (1 - up) * (1 - go) * smoothstep(Math.sin(t * 0.63), -0.2, 0.2);
    root.position.y = root.userData.rest.y + 0.42 * air + 0.05 * up;
    root.rotation.x = 0.3 * reach - 0.34 * push - 0.3 * up;
    chest.rotation.x = 0.35 * reach - 0.2 * push - 0.35 * up + 0.3 * nibble;
    head.rotation.set(
      0.2 * push - 0.3 * reach + 0.45 * up + 0.4 * nibble + 0.05 * nibble * Math.sin(t * 22),
      0.35 * Math.sin(t * 0.8) * up, 0
    );
    for (const [side, k] of [['L', 1], ['R', -1]]) { // prettier-ignore
      const twitch = 0.25 * Math.max(0, Math.sin(t * 1.3 + k)) ** 12;
      rig['ear' + side].rotation.set(-0.95 * go - 0.35 * nibble + 0.15 * up, 0, -k * (0.1 * up + twitch));
      rig['hind' + side].rotation.x = 1.15 * push - 1.0 * reach + 0.28 * up;
      rig['foot' + side].rotation.x = 1.0 * push + 0.35 * air;
      rig['fore' + side].rotation.x = -1.0 * push + 0.9 * reach + 0.1 * k * go - 0.35 * up - 0.3 * nibble;
    }
  };
};
critters.Rabbit = species(rabbit, lope, { scale: 0.42, dyes: [0xf4e8d4, 0xc09c70, 0x8a6644, 0x4a3628] });
critters['Snow hare'] = species(
  rabbit, lope, { scale: 0.46, dyes: [0xffffff, 0xeaf2fa, 0xc4d4e8, 0x4a5468] }
);
critters['Dusk hare'] = species(
  rabbit, lope, { scale: 0.42, dyes: [0xf0dcff, 0xb494d8, 0x7a5cac, 0x3a2a60] }
);

function squirrel() {
  const at = frame([0, 0.68, 0.3], 0.06, 1);
  const s = new Beast([
    ['root', null, 0, 0.34, -0.2],
    ['chest', 'root', 0, 0.46, 0.08],
    ['head', 'chest', ...at([0, -0.05, -0.05])],
    ['foreL', 'chest', 0.1, 0.42, 0.16],
    ['hindL', 'root', 0.13, 0.26, -0.16],
    ['tail1', 'root', 0, 0.26, -0.36],
    ['tail2', 'tail1', 0, 0.48, -0.56],
    ['tail3', 'tail2', 0, 0.82, -0.6],
  ]);
  s.hide(
    [
      loft(['chest', 'chest', 'root', 'root'], [
        [0, 0.52, 0.18, 0.12, 0.14, 0.11],
        [0, 0.44, 0.03, 0.15, 0.17, 0.16],
        [0, 0.34, -0.16, 0.18, 0.2, 0.18],
        [0, 0.27, -0.34, 0.1, 0.11, 0.1],
      ]),
      loft('chest', [[0, 0.64, 0.27, 0.1, 0.1], [0, 0.5, 0.14, 0.13, 0.14]]),
      at.lump('head', [0, 0, 0.03], [0.115, 0.11, 0.14]),
      at.lump('head', [0, -0.03, 0.15], [0.06, 0.05, 0.07]),
      lump('hindL', [0.14, 0.24, -0.16], [0.09, 0.16, 0.16], [0.2, 0, 0]),
      loft('hindL', [[0.15, 0.08, -0.26, 0.065, 0.065], [0.16, 0.05, 0.04, 0.062, 0.055]]),
      loft(
        'foreL',
        [[0.1, 0.44, 0.16, 0.07, 0.07], [0.1, 0.26, 0.24, 0.056, 0.06], [0.1, 0.07, 0.27, 0.058, 0.06]]
      ),
      loft(['tail1', 'tail1', 'tail2', 'tail3', 'tail3'], [
        [0, 0.26, -0.34, 0.06],
        [0, 0.36, -0.5, 0.11],
        [0, 0.62, -0.62, 0.155],
        [0, 0.92, -0.6, 0.15],
        [0, 1.08, -0.72, 0.07],
      ]),
    ],
    (x, y, z, n) => (
      z > -0.3 ? slide(
        slide(1.8, 0.1, -0.1, -0.55, n.y + 0.5 * Math.min(0, 0.1 - z)), 2.4, 0.5, 0.95, n.y
      ) : 1.5 + 0.7 * Math.sin(y * 16)
    ),
    {
      step: 0.085,
      closer: [[[0, 0.5, 0.22], [0.24, 0.86, 0.56], 0.055], [[0.02, -0.05, -0.36], [0.28, 0.36, 0.4], 0.055]],
      legs: 0.2,
    },
  );
  eye(
    s, at([0.09, 0.03, 0.08]), at.way([1, 0.1, 0.4]), 0.06, 0x1c100c,
    { calm: true, slant: 0, hood: 0.12, deep: 0, tall: 0.95, spot: 0.7 }
  );
  ear(
    s, at([0.06, 0.09, -0.01]), at.way([0.35, 1, -0.1]), at.way([0.4, 0, 1]), 0.15, 0.085,
    { tone: 2, tip: 3, inner: 0.6, bone: 'head' }
  );
  s.tube(
    [[0, 0.0, 0.205, 0.024], [0, -0.01, 0.222, 0]].map(at), 0x3a2420,
    { sides: 5, layer: pelt.plain, bone: 'head' }
  );
  // A tail as big as the squirrel.
  for (
    const [seed, x, way] of [
      [1, 0.02, [0.05, 0.6, -1]], [2, 0.1, [0.8, 0.5, -0.8]], [3, 0.09, [0.9, 0.5, 0.5]],
    ]
  )
    s.fringe(
      [[x, 0.34, -0.54], [x * 1.2, 0.56, -0.7], [x * 1.2, 0.84, -0.68], [x, 1.04, -0.74]], way, 0.2,
      { teeth: 7, seed, rise: 0.45, tone: 1.8, tip: 0.6 }
    );
  return s;
}
critters.Squirrel = species(
  squirrel,
  (rig, group) => {
    const feel = follow();
    const { root, chest, head, tail1, tail2, tail3 } = rig;
    return (t, moving) => {
      const climb = group.userData.climbs;
      const { go, up } = feel(
        t, { go: [Number(!!moving), 14], up: [group.userData.alert && !moving ? 1 : 0, 9] }
      );
      const p = (t * 3.9) % 1,
        air = hill(p, 0.1, 0.7) * go,
        push = hill(p, -0.08, 0.32) * go,
        reach = hill(p, 0.4, 0.95) * go,
        gnaw = (1 - go) * (1 - up);
      root.position.y = root.userData.rest.y + (climb ? 0.05 : 0.24) * air + 0.04 * up;
      root.rotation.x = 0.3 * reach - 0.3 * push - 0.35 * up - 0.12 * gnaw;
      chest.rotation.x = 0.3 * reach - 0.2 * push - 0.3 * up;
      // Quick little glances, held and then broken.
      const glance = Math.sign(Math.sin(t * 1.7)) * smoothstep(Math.abs(Math.sin(t * 1.7)), 0.05, 0.2);
      head.rotation.set(
        0.2 * push - 0.2 * reach + 0.5 * up + 0.2 * gnaw + 0.07 * gnaw * Math.sin(t * 26),
        0.4 * glance * (1 - go), 0
      );
      const flick = 0.3 * Math.max(0, Math.sin(t * 5.1)) ** 6 * (1 - go);
      tail1.rotation.x = -1.05 * go + 0.35 * air - flick;
      tail2.rotation.x = -0.45 * go + 0.3 * reach + flick + 0.06 * Math.sin(t * 2);
      tail3.rotation.x = 0.1 * go - 0.3 * push + flick + 0.08 * Math.sin(t * 2 - 1);
      for (const side of ['L', 'R']) {
        rig['hind' + side].rotation.x = 1.0 * push - 0.8 * reach + 0.35 * up;
        rig['fore' + side].rotation.x = -1.0 * push + 0.8 * reach - 0.9 * gnaw - 0.6 * up;
      }
    };
  },
  { scale: 0.32, dyes: [0xfff0dc, 0xe0843c, 0xa84c20, 0x5c2a18] },
);

function pondFrog() {
  const s = new Beast([
    ['root', null, 0, 0.3, -0.1],
    ['head', 'root', 0, 0.42, 0.2],
    ['foreL', 'root', 0.22, 0.24, 0.16],
    ['thighL', 'root', 0.2, 0.22, -0.28],
    ['shinL', 'thighL', 0.44, 0.2, -0.02],
    ['footL', 'shinL', 0.36, 0.05, -0.3],
  ]);
  s.hide(
    [
      loft(['head', 'root', 'root'], [
        [0, 0.38, 0.4, 0.15, 0.08, 0.1],
        [0, 0.38, 0.12, 0.25, 0.18, 0.2],
        [0, 0.26, -0.26, 0.17, 0.15, 0.16],
      ]),
      lump('head', [0.14, 0.52, 0.24], [0.075, 0.075, 0.075], [0, 0, 0], { k: 0.03 }),
      loft('foreL', [[0.2, 0.26, 0.16, 0.08], [0.3, 0.12, 0.2, 0.05], [0.28, 0.04, 0.32, 0.055, 0.04]]),
      loft(
        ['thighL', 'thighL', 'shinL', 'footL'],
        [
          [0.18, 0.22, -0.28, 0.1], [0.42, 0.22, -0.04, 0.08], [0.38, 0.07, -0.3, 0.05],
          [0.44, 0.04, 0.0, 0.07, 0.035],
        ]
      ),
    ],
    (x, y, z, n) => (
      n.y < -0.1 || (y < 0.3 && z > 0.2) ? 0 : 1.4 + 1.3 * smoothstep(
        Math.sin(x * 21) * Math.cos(z * 19), 0.25, 0.45
      )
    ),
    { step: 0.08, closer: [[[0, 0.3, 0.1], [0.32, 0.7, 0.6], 0.055]], layer: pelt.hide, grain: 1.6, legs: 0 },
  );
  eye(
    s, [0.19, 0.54, 0.28], [0.8, 0.3, 0.6], 0.1, 0xf0b428,
    { calm: true, slant: 0, hood: 0.2, deep: -0.1, tall: 0.85, shutter: null }
  );
  return s;
}
critters.Frog = species(
  pondFrog,
  (rig) => {
    const feel = follow(),
      { root, head } = rig;
    return (t, moving) => {
      const { go } = feel(t, { go: [Number(!!moving), 12] });
      const p = (t * 2) % 1,
        air = hill(p, 0.1, 0.8) * go,
        kick = (hill(p, 0.02, 0.4) + 0.6 * hill(p, 0.2, 0.9)) * go;
      root.position.y = root.userData.rest.y + 0.8 * air;
      root.rotation.x = -0.5 * hill(p, 0, 0.45) * go + 0.35 * hill(p, 0.5, 1) * go;
      head.scale.setScalar(1 + 0.03 * Math.sin(t * 9) * (1 - go));
      for (const [side, k] of [['L', 1], ['R', -1]]) { // prettier-ignore
        rig['thigh' + side].rotation.set(0.9 * kick, -k * 1.1 * kick, 0);
        rig['shin' + side].rotation.set(0.7 * kick, -k * 0.6 * kick, 0);
        rig['foot' + side].rotation.x = 1.4 * kick;
        rig['fore' + side].rotation.x = 1.2 * air;
      }
    };
  },
  { scale: 0.3, dyes: [0xf0e8b0, 0x8ab83c, 0x4c8430, 0x24401c] },
);

function skink() {
  const path = [[0, 0.16, -0.34], [0, 0.13, -0.62], [0, 0.09, -0.92], [0, 0.07, -1.2]]; // prettier-ignore
  const s = new Beast([
    ['root', null, 0, 0.2, -0.1],
    ['chest', 'root', 0, 0.21, 0.2],
    ['head', 'chest', 0, 0.23, 0.46],
    ...path.slice(0, 3).map((p, i) => ['tail' + (i + 1), i ? 'tail' + i : 'root', ...p]),
    ['foreL', 'chest', 0.13, 0.19, 0.24],
    ['hindL', 'root', 0.13, 0.18, -0.24],
  ]);
  s.hide(
    [
      loft(['head', 'head', 'chest', 'root', 'tail1', 'tail2', 'tail3', 'tail3'], [
        [0, 0.2, 0.74, 0.06, 0.045],
        [0, 0.24, 0.56, 0.12, 0.085],
        [0, 0.2, 0.24, 0.14, 0.11],
        [0, 0.2, -0.1, 0.16, 0.12],
        [0, 0.16, -0.36, 0.12, 0.1],
        [0, 0.12, -0.66, 0.075],
        [0, 0.08, -0.94, 0.05],
        [0, 0.06, -1.24, 0.02],
      ]),
      loft('foreL', [[0.12, 0.19, 0.24, 0.065], [0.3, 0.17, 0.28, 0.055], [0.35, 0.05, 0.38, 0.07, 0.05]]),
      loft('hindL', [[0.12, 0.18, -0.24, 0.07], [0.32, 0.17, -0.2, 0.06], [0.4, 0.05, -0.26, 0.07, 0.05]]),
    ],
    (x, y, z, n) => (n.y < -0.2 ? 0.4 : Math.sin(z * 17) > 0.45 || (z > 0.5 && y > 0.26) ? 1 : 2.9),
    { step: 0.066, layer: pelt.scales, grain: 1.8, legs: 0 },
  );
  eye(s, [0.09, 0.28, 0.58], [0.9, 0.35, 0.3], 0.05, 0xffd040, { calm: true, slant: 0, hood: 0.2, deep: 0 });
  return s;
}
critters.Skink = species(
  skink,
  (rig, group) => {
    const feel = follow();
    return (t, moving) => {
      const { go, up } = feel(t, { go: [Number(!!moving), 14], up: [group.userData.alert ? 1 : 0, 8] });
      const g = t * 21,
        wave = (late, wide) => wide * Math.sin(g - late) * go;
      rig.root.rotation.y = wave(0, 0.22);
      rig.chest.rotation.set(-0.3 * up, wave(-1.2, 0.3), 0);
      rig.head.rotation.set(
        0.1 * up + 0.05 * Math.sin(t * 7) * up, -wave(-1.2, 0.4) + 0.3 * Math.sin(t * 0.7) * (1 - go), 0
      );
      for (let i = 1; i < 4; i++) rig['tail' + i].rotation.y = wave(i * 1.1, 0.4) + 0.12 *
        Math.sin(t * 0.9 - i) * (1 - go);
      for (const [side, k] of [['L', 1], ['R', -1]]) { // prettier-ignore
        rig['fore' + side].rotation.set(
          0, k * wave(0, 0.7) * k, k * 0.25 * Math.max(0, Math.cos(g) * k) * go
        );
        rig['hind' + side].rotation.set(0, -wave(0, 0.7), k * 0.25 * Math.max(0, -Math.cos(g) * k) * go);
      }
    };
  },
  { scale: 0.34, dyes: [0xffe08a, 0xff8a24, 0x9a3a18, 0x2a1c20] },
);

function songbird(wing) {
  const at = frame([0, 0.66, 0.24], 0, 1);
  const s = new Beast([
    ['root', null, 0, 0.42, 0],
    ['head', 'root', ...at([0, -0.06, -0.04])],
    ['wing1L', 'root', 0.14, 0.52, 0.1],
    ['wing2L', 'wing1L', 0.46, 0.54, 0.12],
    ['tail1', 'root', 0, 0.4, -0.3],
    ['legL', 'root', 0.07, 0.26, 0.0],
  ]);
  s.hide(
    [
      loft(['root', 'root', 'root', 'tail1'], [
        [0, 0.54, 0.16, 0.13, 0.14, 0.13],
        [0, 0.44, 0.03, 0.18, 0.17, 0.18],
        [0, 0.38, -0.18, 0.12, 0.11, 0.12],
        [0, 0.38, -0.34, 0.06, 0.05, 0.05],
      ]),
      at.lump('head', [0, 0.03, 0.02], [0.145, 0.14, 0.15], [0, 0, 0], { k: 0.04 }),
    ],
    (x, y, z, n) => {
      const [a, b, c] = at.home(x, y, z);
      if (c > -0.12 && b > -0.04) return slide(
        3, b > 0.09 ? 2 : 1, 0.055, 0.075, Math.hypot(a - 0.12, b - 0.04, c - 0.08)
      );
      return n.y > 0 ? 2 : slide(0.9, 0, 0.42, 0.3, y);
    },
    {
      step: 0.09, closer: [[[0, 0.52, 0.1], [0.24, 0.92, 0.5], 0.058]], layer: pelt.sleek, grain: 1.4,
      legs: 0,
    },
  );
  s.tube(
    [[0, 0.015, 0.13, 0.08, 0.07], [0, 0.005, 0.22, 0.035, 0.035], [0, -0.01, 0.29, 0]].map(at),
    [0x5a4a3a, 0x2a2420], { sides: 5, layer: pelt.plain, bone: 'head' }
  );
  eye(
    s, at([0.13, 0.045, 0.08]), at.way([1, 0.1, 0.4]), 0.055, 0x1a1210,
    { calm: true, slant: 0, hood: 0.05, deep: 0, tall: 0.95, spot: 0.7 }
  );
  const vane = { steps: 2, coat: false, bow: 0.04, droop: 0.04 };
  for (const i of [0, 1])
    s.quill([0.02 * i, 0.42, -0.28], [0.12 * i, 0.02, -1], 0.42, 0.12, wing, { ...vane, bone: 'tail1' });
  // Three broad feathers to a joint are a wing at this size.
  for (let i = 0; i < 3; i++) {
    s.quill(
      [0.2 + 0.11 * i, 0.55, 0.14], [0.1 * i, 0, -1], 0.36 + 0.02 * i, 0.19, wing,
      { ...vane, bone: 'wing1L', pair: true }
    );
    s.quill(
      [0.5 + 0.09 * i, 0.55, 0.13 - 0.03 * i], [0.25 + 0.45 * i, 0, -1], 0.38, 0.17, wing,
      { ...vane, bone: 'wing2L', pair: true }
    );
  }
  s.tube(
    [[0.07, 0.3, 0.0, 0.03], [0.075, 0.1, 0.02, 0.022], [0.08, 0.02, 0.1, 0.02], [0.08, 0.015, 0.16, 0]],
    0x8a5a3a, { sides: 4, layer: pelt.plain, bone: 'legL', pair: true }
  );
  return s;
}
const flit = (rig, group) => {
  const feel = follow(),
    { root, head, tail1 } = rig;
  return (t, moving) => {
    const { go } = feel(t, { go: [group.userData.flies ? 1 : 0, 16] });
    const pick = (1 - go) * smoothstep(Math.sin(t * 1.9), 0.35, 0.6),
      hop = moving && !group.userData.flies ? Math.abs(Math.sin(t * 13)) : 0,
      beat = Math.sin(t * 44);
    root.position.y = root.userData.rest.y + 0.18 * hop;
    root.rotation.x = 0.75 * pick - 0.45 * go;
    head.rotation.set(
      0.35 * pick + 0.4 * go,
      (1 - go) * 0.5 * Math.sign(Math.sin(t * 2.3)) * smoothstep(Math.abs(Math.sin(t * 2.3)), 0.1, 0.3), 0
    );
    tail1.rotation.x = -0.12 * pick + 0.16 * Math.max(0, Math.sin(t * 6)) ** 4 * (1 - go);
    for (const [side, k] of [['L', 1], ['R', -1]]) { // prettier-ignore
      const wing = rig['wing1' + side];
      // Closed, the wing lies flat along the flank. A real one folds in three; this one is drawn in instead, and
      // nobody can tell at that size.
      wing.scale.set(lerp(0.3, 1, go), 1, lerp(1.1, 1, go));
      wing.position.copy(wing.userData.rest);
      wing.position.x -= k * 0.02 * (1 - go);
      wing.position.y += 0.02 * (1 - go);
      wing.rotation.set(lerp(0.06, 0, go), k * lerp(0.2, 0, go), k * lerp(-1.1, 0.15 + 0.95 * beat, go));
      rig['wing2' + side].rotation.set(0, 0, k * 0.45 * Math.sin(t * 44 - 0.9) * go);
      rig['leg' + side].rotation.x = 0.9 * go;
    }
  };
};
const bird = (scale, dyes, wing) => species(() => songbird(wing), flit, { scale, dyes });
critters.Robin = bird(0.3, [0xf4ece0, 0xe07030, 0x7a6248, 0x3a2c24], [0x8a6e50, 0x4a382c]);
critters.Tit = bird(0.28, [0xfff4b0, 0xf0f4f8, 0x4a86c4, 0x1c2c4c], [0x5a96d0, 0x2a4470]);
critters.Crow = bird(0.52, [0x3a3a4c, 0x2c2c3c, 0x24243a, 0x12121c], [0x34344e, 0x1a1a2a]);
critters.Lilac = bird(0.3, [0xffe8ff, 0xc88af0, 0x7a50c8, 0x38246c], [0x9a70e0, 0x4c3490]);
critters.Bunting = bird(0.32, [0xffffff, 0xf0f4fa, 0xa8b4c8, 0x343a4a], [0xe4eaf4, 0x4c5466]);
