import { Sculpt, species, ball, limb, ramp, sixfold } from './sculpt.js';
import { MathUtils } from './lib/three.module.min.js';
import { pelt } from './pelt.js';
import { mood, turn, shift, chain, scuttle } from './gait.js';
import { near, dyes } from './details.js';
import { footing } from './ground.js';

// Ashstings: low slabs of shell on eight legs, armed at both ends. Skarrax, the rare one, is black with a fire
// showing in his seams, and he has lost half of his right pincer.
export const ashstings = {};
const { lerp } = MathUtils;
const coats = {
  common: {
    meat: 0x2c1a18,
    belly: 0x9c6a42,
    seam: 0x241214,
    shell: [0x4a2030, 0x8a4028, 0xd08a40],
    limb: [0x3a1a22, 0x7e3c26, 0xb8703a],
    tip: 0x1a1012,
    horn: [0x4a2a20, 0xc08a50, 0xf0d09a],
    eye: 0xff8a1c,
    venom: 0xb8e04a,
  },
  skarrax: {
    meat: 0x5a120a,
    belly: 0xc2401c,
    seam: 0xff5a1c,
    shell: [0x0a0810, 0x17121c, 0x46303a],
    limb: [0x0a0810, 0x16111a, 0x3a2830],
    tip: 0xa02a18,
    horn: [0x1a1218, 0x8a2a1c, 0xff8a3c],
    eye: 0xff5a2a,
    venom: 0xff7a2a,
  },
};
// Hip, knee, ankle and claw of the four legs on the left.
const stances = [
  [
    [0.34, 0.42, 0.44],
    [0.8, 0.78, 0.66],
    [1.12, 0.32, 0.84],
    [1.26, 0, 0.94],
  ],
  [
    [0.4, 0.42, 0.18],
    [0.92, 0.84, 0.24],
    [1.28, 0.32, 0.3],
    [1.44, 0, 0.34],
  ],
  [
    [0.4, 0.42, -0.1],
    [0.92, 0.84, -0.2],
    [1.28, 0.32, -0.36],
    [1.44, 0, -0.46],
  ],
  [
    [0.32, 0.42, -0.36],
    [0.8, 0.82, -0.68],
    [1.1, 0.32, -1.0],
    [1.22, 0, -1.2],
  ],
];
// The tail climbs in an open spiral and hangs its sting over the head.
const arc = [
  [0, 0.56, -0.72],
  [0, 0.68, -1.08],
  [0, 1.0, -1.35],
  [0, 1.41, -1.4],
  [0, 1.78, -1.18],
  [0, 1.98, -0.8],
  [0, 1.97, -0.4],
  [0, 1.83, -0.08],
];
const along = (p, q, t) => p.map((n, k) => lerp(n, q[k], t));

function ashsting(look) {
  const c = coats[look],
    s = new Sculpt([
      ['root', null, 0, 0.5, 0],
      ['head', 'root', 0, 0.5, 0.6],
      ['jawL', 'head', 0.1, 0.42, 0.86],
      ...arc.slice(0, 7).map((p, i) => ['tail' + (i + 1), i ? 'tail' + i : 'root', ...p]),
      ['drop', 'tail7', 0, 1.3, 0.14],
      ['armL', 'root', 0.36, 0.48, 0.62],
      ['foreL', 'armL', 0.84, 0.56, 0.76],
      ['clawL', 'foreL', 0.92, 0.6, 1.14],
      ['nipL', 'clawL', 0.76, 0.6, 1.36],
      ...stances.flatMap(([hip, knee], i) => [
        ['leg' + (i + 1) + 'L', 'root', ...hip],
        ['knee' + (i + 1) + 'L', 'leg' + (i + 1) + 'L', ...knee],
      ]),
    ]);
  const { meat, belly, seam } = dyes({ meat: c.meat, belly: c.belly, seam: c.seam }),
    col = meat.clone(),
    hot = look === 'skarrax';
  // Soft flesh shows only between the plates and underneath.
  s.flesh(
    [ball('root', 0, 0.42, -0.06, 0.44, 0.18, 0.7), ball('head', 0, 0.44, 0.56, 0.4, 0.18, 0.34)],
    (x, y) => col.copy(hot ? seam : meat).lerp(belly, 0.8 * (1 - ramp(0.26, 0.4, y))),
    { step: 0.1, layer: hot ? pelt.glow : pelt.hide, grain: 0.7, coat: false },
  );
  // Fire shows wherever one of Skarrax's plates slides under the next.
  const glow = (from, to, w, h, bone, rest) =>
    s.husk(
      [[...from, w, h, 0.5], [...along(from, to, 0.5), w * 1.02, h * 1.02, 1], [...to, w, h, 0.35]],
      [0xff3a10, 0xff8a2a, 0xc01c08], { ...rest, bone, layer: pelt.glow, edges: false, belly: 1 }
    );
  // The back: six broad plates, each sliding under the one before it.
  const wide = [0.8, 1.02, 1.12, 1.08, 0.94, 0.72],
    flat = {
      section: [
        [-0.7, -0.9], [-1, -0.35], [-0.72, 0.42], [-0.26, 0.92], [0.26, 0.92], [0.72, 0.42], [1, -0.35],
        [0.7, -0.9],
      ],
    };
  wide.forEach((w, i) => {
    const z = 0.66 - i * 0.25,
      y = 0.5 + 0.06 * Math.sin((i / 5) * Math.PI),
      bone = i ? 'root' : 'head';
    s.scute([0, y, z], [0, y - 0.01, z - 0.29], [w * 0.94, 0.4], [w * 1.04, 0.42], c.shell, {
      ...flat,
      flare: 1.08,
      bone,
      coat: true,
    });
    if (hot) glow([0, y, z + 0.05], [0, y, z - 0.05], w * 0.93, 0.41, bone, flat);
    // A blunt thorn at each corner and a keel down the middle.
    s.husk(
      [
        [w * 0.42, y + 0.1, z - 0.1, 0.13, 0.12, 0.6],
        [w * 0.5, y + 0.2, z - 0.24, 0.1, 0.1, 0.95],
        [w * 0.56, y + 0.27, z - 0.4, 0, 0, 1.2],
      ],
      c.horn,
      { section: sixfold, bone, pair: true },
    );
    if (i)
      s.husk(
        [
          [0, y + 0.17, z - 0.02, 0.1, 0.06, 0.6],
          [0, y + 0.25, z - 0.17, 0.09, 0.12, 0.95],
          [0, y + 0.3, z - 0.34, 0, 0, 1.2],
        ],
        c.horn,
        { section: sixfold, bone },
      );
  });
  // The head plate juts over the eyes like the peak of a helmet.
  s.husk(
    [
      [0, 0.54, 0.6, 0.76, 0.34, 0.5],
      [0, 0.54, 0.74, 0.74, 0.32, 1],
      [0, 0.52, 0.9, 0.56, 0.24, 1.3],
      [0, 0.48, 0.96, 0.4, 0.12, 0.5],
    ],
    c.shell,
    { ...flat, bone: 'head', coat: true },
  );
  s.eye([0.13, 0.62, 0.78], [0.25, 0.68, 0.7], 0.12, 0.055, c.eye, { out: 0.085, tilt: -0.5, slit: true });
  s.eye([0.27, 0.58, 0.7], [0.6, 0.7, 0.4], 0.065, 0.04, c.eye, { out: 0.095, slit: true });
  // Two ridges of horn frown over the eyes.
  s.husk(
    [
      [0.03, 0.7, 0.92, 0.05, 0.05, 0.8],
      [0.12, 0.76, 0.87, 0.09, 0.07, 1.1],
      [0.24, 0.78, 0.76, 0.07, 0.06, 1.1],
      [0.36, 0.8, 0.6, 0, 0, 1.2],
    ],
    c.horn,
    { section: sixfold, bone: 'head', pair: true },
  );
  // Mouth hooks.
  s.husk(
    [
      [0.09, 0.42, 0.84, 0.13, 0.12, 0.7],
      [0.13, 0.36, 0.99, 0.11, 0.1, 1],
      [0.05, 0.31, 1.12, 0, 0, 1.2],
    ],
    [c.limb[1], c.tip],
    { section: sixfold, bone: 'jawL', pair: true },
  );
  // Legs: three angular lengths that swell and pinch, on black points.
  stances.forEach(([hip, knee, ankle, tip], i) => {
    const thigh = 'leg' + (i + 1) + 'L',
      shin = 'knee' + (i + 1) + 'L',
      out = [0, 1, 0];
    s.husk(
      [
        [...along(hip, knee, -0.1), 0.2, 0.2, 0.4], [...along(hip, knee, 0.16), 0.23, 0.26, 0.8],
        [...along(hip, knee, 0.55), 0.17, 0.22, 1], [...along(hip, knee, 0.92), 0.2, 0.22, 1.15],
        [...along(hip, knee, 1.04), 0.1, 0.1, 0.4],
      ],
      c.limb, { bone: thigh, pair: true, up: out, coat: true }
    );
    s.husk(
      [
        [...along(knee, ankle, -0.06), 0.13, 0.13, 0.35], [...along(knee, ankle, 0.14), 0.19, 0.21, 0.85],
        [...along(knee, ankle, 0.7), 0.11, 0.14, 1], [...along(knee, ankle, 0.96), 0.14, 0.16, 1.15],
        [...along(knee, ankle, 1.05), 0.07, 0.07, 0.4],
      ],
      c.limb, { bone: shin, pair: true, up: [1, 0.4, 0], coat: true }
    );
    s.husk(
      [
        [...along(ankle, tip, -0.12), 0.08, 0.08, 0.6], [...along(ankle, tip, 0.2), 0.11, 0.12, 1],
        [...along(ankle, tip, 1.02), 0, 0, 1.2],
      ],
      [c.limb[1], c.tip, c.tip], { section: sixfold, bone: shin, pair: true, up: [1, 0, 0] }
    );
    s.husk(
      [
        [knee[0] - 0.05, knee[1] + 0.03, knee[2], 0.09, 0.09, 0.6],
        [knee[0] + 0.02, knee[1] + 0.13, knee[2], 0.07, 0.07, 1],
        [knee[0] + 0.12, knee[1] + 0.24, knee[2] - 0.03, 0, 0, 1.2],
      ],
      c.horn, { section: sixfold, bone: thigh, pair: true, up: [1, 0, 0] }
    );
    s.guide([limb(thigh, [...hip, 0.05], [...knee, 0.05]), limb(shin, [...knee, 0.05], [...tip, 0.04])]);
  });
  // The tail: a chain of keeled rings, thickest at the root and never the same size twice.
  for (let i = 0; i < 7; i++) {
    const p = arc[i],
      q = arc[i + 1],
      w = [0.46, 0.42, 0.38, 0.35, 0.33, 0.31, 0.27][i],
      bone = 'tail' + (i + 1),
      sky = [0, -(q[2] - p[2]), q[1] - p[1]].map((n) => -n),
      out = [0, Math.abs(q[2] - p[2]) > 0.2 && q[2] < p[2] ? 1 : sky[1], sky[2]];
    s.tube(
      [[...along(p, q, -0.2), w * 0.62], [...along(p, q, 0.2), w * 0.62]], c.meat,
      { sides: 6, bone, layer: hot ? pelt.glow : pelt.plain }
    );
    s.scute(along(p, q, 0.02), along(p, q, 0.94), [w, w * 0.92], [w * 0.96, w * 0.96], c.shell, {
      up: out,
      flare: 1.14,
      bone,
      coat: true,
    });
    if (hot) glow(along(p, q, -0.08), along(p, q, 0.14), w * 0.97, w * 0.9, bone, { up: out });
    if (i < 6) {
      const n = Math.hypot(out[1], out[2]),
        [, u, v] = out.map((k) => k / n);
      for (const x of [-0.12, 0.12]) {
        const [, y0, z0] = along(p, q, 0.52),
          [, y1, z1] = along(p, q, 0.98);
        s.husk(
          [
            [x * w * 2.2, y0 + u * w * 0.36, z0 + v * w * 0.36, 0.1, 0.1, 0.6],
            [x * w * 2.6, y1 + u * w * 0.74, z1 + v * w * 0.74, 0, 0, 1.2],
          ],
          c.horn, { section: sixfold, bone, up: [1, 0, 0] }
        );
      }
    }
  }
  // The sting: a horn bulb that narrows into a black hook, with a wet line along it.
  s.husk(
    [
      [0, 1.86, -0.12, 0.2, 0.2, 0.4],
      [0, 1.82, -0.02, 0.36, 0.34, 0.9],
      [0, 1.72, 0.1, 0.38, 0.36, 1.05],
      [0, 1.58, 0.17, 0.26, 0.26, 1],
      [0, 1.42, 0.2, 0.15, 0.16, 1.1],
      [0, 1.26, 0.13, 0.08, 0.08, 1.2],
      [0, 1.14, 0.0, 0, 0, 1.3],
    ],
    hot ? [0x1a1016, 0x5a1c14, 0xd8501c, 0xffb45a] : [0x3a2018, 0x6a3a1c, 0x3a2016, 0x140c0e, 0x1c1214],
    { up: [0, 0.6, 1], bone: 'tail7', tile: [1, 0.6], lip: 1.7 },
  );
  // A bead of venom swells at the point only while the sting is about to be used.
  s.tube(
    [
      [0, 1.38, 0.12, 0],
      [0, 1.31, 0.13, 0.075],
      [0, 1.24, 0.13, 0.085],
      [0, 1.15, 0.1, 0.05],
      [0, 1.1, 0.08, 0],
    ],
    [c.venom, 0xffffff, c.venom],
    { sides: 6, smooth: 1, bone: 'drop', layer: pelt.glow },
  );
  // Pincers. The palm is a broad angular fist, and both jaws are lined with teeth.
  s.husk(
    [
      [0.3, 0.45, 0.6, 0.2, 0.18, 0.5], [0.52, 0.52, 0.66, 0.28, 0.28, 0.95],
      [0.74, 0.55, 0.74, 0.24, 0.26, 1.1], [0.86, 0.56, 0.78, 0.12, 0.12, 0.4],
    ],
    c.limb, { bone: 'armL', pair: true, coat: true }
  );
  s.husk(
    [
      [0.82, 0.56, 0.72, 0.18, 0.16, 0.4], [0.88, 0.58, 0.86, 0.34, 0.32, 0.95],
      [0.93, 0.6, 1.02, 0.3, 0.3, 1.15], [0.93, 0.6, 1.14, 0.14, 0.14, 0.35],
    ],
    c.limb, { bone: 'foreL', pair: true, coat: true }
  );
  const palm = [
      [0.92, 0.6, 1.08, 0.2, 0.2, 0.4],
      [0.94, 0.61, 1.2, 0.54, 0.36, 0.9],
      [0.95, 0.62, 1.4, 0.62, 0.42, 1.05],
      [1.01, 0.62, 1.58, 0.42, 0.34, 1.1],
    ],
    finger = [
      [1.09, 0.62, 1.76, 0.24, 0.26, 1.1],
      [1.09, 0.62, 1.96, 0.16, 0.18, 1.1],
      [0.98, 0.61, 2.14, 0.08, 0.1, 1.1],
      [0.84, 0.6, 2.22, 0, 0, 1.2],
    ],
    thumb = [
      [0.8, 0.6, 1.3, 0.2, 0.22, 0.6],
      [0.69, 0.6, 1.5, 0.22, 0.24, 1],
      [0.64, 0.6, 1.72, 0.16, 0.18, 1.1],
      [0.68, 0.59, 1.94, 0.08, 0.1, 1.1],
      [0.79, 0.59, 2.06, 0, 0, 1.2],
    ];
  const barbs = (list, bone, side) => {
    for (const [x, z, u] of list)
      s.husk(
        [[side * x, 0.61, z, 0.075, 0.1, 0.8], [side * (x + u), 0.61, z + 0.03, 0, 0, 1.3]],
        [c.horn[1], c.horn[2]], { section: sixfold, bone }
      );
  };
  for (const side of [1, -1]) {
    const broken = hot && side < 0,
      flip = (list) => list.map(([x, ...rest]) => [x * side, ...rest]),
      bone = side > 0 ? 'clawL' : 'clawR',
      nip = side > 0 ? 'nipL' : 'nipR';
    // Skarrax lost these fingers long ago. The stumps have healed jagged.
    const long = broken ? [...palm, [1.07, 0.62, 1.66, 0.24, 0.2, 0.5]] : [...palm, ...finger];
    s.husk(flip(long), [...c.shell, broken ? c.belly : c.tip], { bone, coat: true });
    s.husk(
      flip(broken ? [...thumb.slice(0, 2), [0.67, 0.6, 1.58, 0.12, 0.1, 0.5]] : thumb),
      [c.shell[0], c.shell[1], broken ? c.belly : c.tip], { bone: nip, coat: true }
    );
    if (broken) {
      barbs([[1.12, 1.6, 0.1], [0.98, 1.6, 0.06]], bone, side); // prettier-ignore
      continue;
    }
    barbs([[0.99, 1.7, -0.11], [1.0, 1.84, -0.11], [0.99, 1.97, -0.1]], bone, side); // prettier-ignore
    barbs([[0.76, 1.56, 0.11], [0.72, 1.7, 0.1], [0.71, 1.84, 0.09]], nip, side); // prettier-ignore
  }
  for (const [z, y] of [[1.26, 0.2], [1.46, 0.22]]) // prettier-ignore
    s.husk(
      [[1.02, 0.6 + y * 0.8, z, 0.12, 0.12, 0.6], [1.12, 0.6 + y * 1.9, z - 0.1, 0, 0, 1.2]], c.horn,
      { section: sixfold, bone: 'clawL', pair: true, up: [1, 0, 0] }
    );
  return s;
}

const perform = (rig, group) => {
  const feel = mood(group),
    step = scuttle(rig, 4, { reach: 0.3, rise: 0.28, curl: [-1.05, -1.0] }),
    tail = chain(rig, 'tail'),
    soil = footing(rig);
  return (t, moving, since = 9, casting = false) => {
    const { go, wind, hit, fall, alive } = feel(t, moving, since, casting);
    const snap = Math.max(0, hit),
      coil = Math.max(0, -hit) * 2.6 + 0.8 * wind,
      { daze, fear, sleep, sting } = group.userData.temper ?? calm;
    // On the run it holds its tail high and its claws out of the way.
    step(t * 2.4, go, fall, t);
    shift(
      rig.root,
      0.03 * daze * Math.sin(t * 2.3),
      (
        0.02 * Math.sin(t * 2) + 0.03 * go * Math.sin(t * 30)
      ) * alive - 0.06 * coil - 0.22 * sleep - 0.05 * sting,
      0.42 * snap - 0.16 * coil - 0.16 * sting,
    );
    turn(
      rig.root,
      0.1 * snap - 0.12 * coil - 0.12 * sting - 0.06 * fear,
      0.05 * go * Math.sin(t * 15) + 0.12 * daze * Math.sin(t * 1.9),
      0.05 * daze * Math.sin(t * 2.7),
    );
    turn(
      rig.head, 0.05 * Math.sin(t * 1.7) * alive + 0.2 * sleep, 0.1 * Math.sin(t * 0.8) * alive * (1 - go)
    );
    tail.forEach((bone, i) => {
      // The lash unrolls the spiral over the head. At rest it nods and sways, and asleep it lies down behind.
      const live = 0.05 * Math.sin(t * (1.9 + 3 * fear) - i * 0.5) * alive;
      turn(
        bone,
        live +
          (i > 1 ? 0.17 : 0.03) * snap -
          0.12 * coil -
          (i ? 0.2 : 0.1) * Math.max(fall, sleep * 0.9) -
          0.08 * sting +
          0.05 * go * Math.sin(t * 15 - i * 0.6),
        0,
        0.05 * Math.sin(t * 1.3 - i * 0.4) * alive + 0.16 * fall,
      );
    });
    tail[6].rotation.x -= 0.8 * snap;
    rig.drop.scale.setScalar(Math.max(0.001, Math.min(1, coil * 1.2) * alive));
    for (const [side, s] of [
      ['L', 1],
      ['R', -1],
    ]) {
      const open = 0.16 + 0.12 * Math.sin(t * 2.2 + s) + 0.5 * coil + 0.3 * fear - 0.3 * snap;
      turn(
        rig['arm' + side],
        -0.24 * coil + 0.4 * fall + 0.25 * sleep,
        s * (0.05 * Math.sin(t * 1.4) - 0.3 * coil + 0.34 * snap + 0.3 * go - 0.3 * sleep),
        s * (0.07 * Math.sin(t * 1.4 + s) * alive + 0.32 * coil + 0.2 * go + 0.3 * fear - 0.25 * fall),
      );
      // Asleep it settles between its knees.
      for (let i = 1; i < 5; i++) {
        rig['leg' + i + side].rotation.z += 0.2 * s * sleep;
        rig['knee' + i + side].rotation.z -= 0.44 * s * sleep;
      }
      turn(rig['fore' + side], 0, s * (-0.34 * coil + 0.4 * snap - 0.25 * go));
      turn(rig['nip' + side], 0, s * -open * alive * (1 - sleep));
      turn(rig['jaw' + side], 0, s * 0.16 * Math.sin(t * 7) * alive * (1 - sleep));
    }
    if (fall) {
      // It arches, topples onto its back and the legs curl in.
      const over = near(0, 1, 1 - fall);
      rig.root.rotation.z = 2.9 * over;
      rig.root.position.y = lerp(
        rig.root.position.y, 0.62, over
      ) + 0.35 * Math.sin(Math.PI * Math.min(1, fall));
      soil.drop(rig.root, [rig.root], near(0, 1, 2.4 - 2.4 * fall));
      // The tail unrolls over the ground, not into it.
      soil.lay(tail, 0, 1.2 * over);
    }
  };
};
export const calm = { daze: 0, fear: 0, sleep: 0, sting: 0 };
ashstings.Ashsting = species(() => ashsting('common'), perform, { scale: 0.98 });
ashstings.Skarrax = species(() => ashsting('skarrax'), perform, { scale: 0.98 });
