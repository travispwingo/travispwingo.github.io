import {
  tube,
  shell,
  piping,
  carve,
  ball,
  limb,
  meld,
  gouge,
  ease,
  mix,
  hash,
  rock,
} from './carving.js';
import { paint } from './monsterpaint.js';
import { effigy, beat, stride, spike, longBone, skull, talons, pauldron, rag, bead } from './effigy.js';

const { gold, bone, cloth, banner, ice, rust, leather } = paint;
const soul = 0x3fb6ff,
  grave = 0x4dffd0;

// Joints shared by everyone who used to be a person.
export const frame = {
  root: [null, 0, 0, 0],
  hips: ['root', 0, 1.06, 0],
  chest: ['hips', 0, 1.28, -0.03],
  head: ['chest', 0, 1.84, 0.05],
  jaw: ['head', 0, 1.99, 0.06],
  'arm+': ['chest', 0.42, 1.72, -0.03],
  'fore+': ['arm+', 0.53, 1.33, -0.05],
  'hand+': ['fore+', 0.57, 0.97, 0.03],
  'arm-': ['chest', -0.42, 1.72, -0.03],
  'fore-': ['arm-', -0.53, 1.33, -0.05],
  'hand-': ['fore-', -0.57, 0.97, 0.03],
};
export const legs = {
  'thigh+': ['hips', 0.18, 1.02, 0],
  'shin+': ['thigh+', 0.21, 0.58, 0.04],
  'foot+': ['shin+', 0.22, 0.12, -0.03],
  'thigh-': ['hips', -0.18, 1.02, 0],
  'shin-': ['thigh-', -0.21, 0.58, 0.04],
  'foot-': ['shin-', -0.22, 0.12, -0.03],
};

export function ribcage(
  c,
  { at = [0, 1.28, -0.03], size = 1, pairs = 5, tint = 0xffffff, on = 'chest', base = 'hips' } = {},
) {
  const put = { at, size, tile: bone, c: tint };
  // Spine: stacked knuckles that lean back between the ribs.
  for (let i = 0; i < 8; i++) {
    const y = -0.2 + i * 0.098,
      z = -0.1 - 0.07 * Math.sin((i / 7) * Math.PI);
    c.add(rock(i + 3, [0.062, 0.046, 0.066], { detail: 0, cuts: 6 }), {
      ...put,
      tri: 2,
      bone: i < 3 ? base : on,
      at: [at[0], at[1] + y * size, at[2] + z * size],
    });
    c.add(spike([0, y, z - 0.04], [0, y - 0.03, z - 0.15], 0.026, { sides: 4 }), {
      ...put,
      bone: i < 3 ? base : on,
    });
  }
  c.add(
    tube(
      [
        [0, 0.1, 0.17, 0.03, 0.02],
        [0, 0.22, 0.2, 0.05, 0.025],
        [0, 0.42, 0.15, 0.065, 0.025],
      ],
      { sides: 6 },
    ),
    { ...put, bone: on },
  );
  c.both((side) => {
    for (let i = 0; i < pairs; i++) {
      const y = 0.08 + i * (0.36 / (pairs - 1)),
        w = 0.255 + 0.05 * Math.sin(((i + 0.6) / pairs) * 3) - (i === pairs - 1 ? 0.06 : 0),
        d = 0.18;
      c.add(
        tube(
          [
            [0.02, y + 0.07, -0.13, 0.024, 0.02],
            [w * 0.72, y + 0.08, -0.13, 0.03, 0.022],
            [w, y + 0.02, 0.0, 0.034, 0.02],
            [w * 0.78, y - 0.05, d * 0.8, 0.03, 0.02],
            [i ? 0.05 : w * 0.45, y - 0.06 + 0.03 * i, d + 0.02, 0.024, 0.018],
          ],
          { sides: 4, smooth: 1, ref: [0, 1, 0] },
        ),
        { ...put, bone: on, side },
      );
    }
    c.add(longBone([0.05, 0.46, 0.12], [0.38, 0.47, -0.03], 0.026, 6), { ...put, bone: on, side });
  });
}
export function pelvis(c, tint = 0xffffff) {
  c.add(
    () => carve(
      meld(
        0.05,
        ball(0, 0, -0.06, 0.09, 0.08, 0.07),
        ball(0.13, 0.03, -0.02, 0.1, 0.11, 0.05),
        limb(0.14, -0.06, 0.03, 0.03, -0.09, 0.09, 0.034),
      ),
      0.045,
      [0.26, -0.15, 0.17, -0.16, 0.15],
    ),
    { tile: bone, tri: 1.6, c: tint, bone: 'hips', at: [0, 1.06, 0] },
  );
}

export function skeletonWarrior(c) {
  pelvis(c);
  ribcage(c);
  c.add(
    tube(
      [
        [0, 1.72, -0.12, 0.05],
        [0, 1.86, -0.07, 0.055],
      ],
      { sides: 6 },
    ),
    { tile: bone, bone: 'chest' },
  );
  skull(c, { at: [0, 2.1, 0.09], size: 1.12, eye: soul });
  // A dented war helm: domed skull cap, brow band, nose guard, cheek plates and one surviving horn crest.
  const helm = { tile: rust, bone: 'head', at: [0, 2.15, 0.045] };
  const dome = (u, v) => {
    const a = u * Math.PI,
      polar = 0.03 + v * 1.62,
      k = 1 + 0.03 * Math.cos(a * 4);
    return [
      Math.sin(polar) * Math.sin(a) * 0.285 * k,
      0.03 + Math.cos(polar) * 0.33,
      Math.sin(polar) * Math.cos(a) * 0.325 * k,
    ];
  };
  c.add(shell(dome, { nu: 12, nv: 4, repeat: [4, 1] }), helm);
  const brow = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return [Math.sin(a) * 0.295, 0.02 + 0.03 * Math.max(0, Math.cos(a)), Math.cos(a) * 0.335, 0.034, 0.05];
  });
  c.add(tube(brow, { sides: 5, ref: [0, 1, 0] }), { ...helm, tile: gold, c: 0xc9b08a });
  c.add(
    tube(
      [
        [0, 0.05, 0.345, 0.03, 0.022],
        [0, -0.08, 0.35, 0.026, 0.016],
        [0, -0.2, 0.33, 0.045, 0.012],
      ],
      { sides: 4 },
    ),
    helm,
  );
  c.add(
    tube(
      [
        [0, 0.02, 0.33, 0.03, 0.02],
        [0, 0.25, 0.27, 0.035, 0.04],
        [0, 0.385, 0.02, 0.035, 0.05],
        [0, 0.26, -0.24, 0.035, 0.045],
        [0, 0.02, -0.32, 0.03, 0.02],
      ],
      { sides: 6, smooth: 2 },
    ),
    { ...helm, tile: gold, c: 0xc9b08a },
  );
  c.both((side) => {
    const cheek = (u, v) => [0.285 - 0.07 * v * v, 0 - 0.31 * v, 0.02 + 0.15 * u * (1 - 0.4 * v) + 0.13 * v];
    c.add(shell(cheek, { nu: 4, nv: 4, thick: 0.02 }), { ...helm, side });
    c.add(piping(cheek, 0.013, { nu: 4, nv: 4 }), { ...helm, side, tile: gold, c: 0xb29a7c });
    // One horn snapped off long ago.
    const horn =
      side > 0
        ? [
            [0.27, 0.1, 0, 0.075],
            [0.45, 0.16, -0.02, 0.066],
            [0.6, 0.34, 0.02, 0.046],
            [0.63, 0.58, 0.1, 0],
          ]
        : [
            [0.27, 0.1, 0, 0.075],
            [0.42, 0.14, -0.02, 0.068],
            [0.5, 0.22, 0, 0.045],
          ];
    c.add(tube(horn, { sides: 7, smooth: 2, open: true }), { ...helm, side, tile: bone, c: 0xb09a86 });
    c.add(
      tube(
        [
          [0.25, 0.095, 0, 0.09],
          [0.32, 0.115, 0, 0.088],
        ],
        { sides: 7 },
      ),
      { ...helm, side, tile: gold, c: 0xc9b08a },
    );
  });
  c.both((side) => {
    c.add(longBone([0.42, 1.72, -0.03], [0.53, 1.33, -0.05], 0.045), { tile: bone, bone: 'arm+', side });
    c.add(longBone([0.51, 1.33, -0.04], [0.55, 1.0, 0.03], 0.032), { tile: bone, bone: 'fore+', side });
    c.add(longBone([0.56, 1.33, -0.07], [0.6, 1.0, 0.02], 0.028), { tile: bone, bone: 'fore+', side });
    talons(c, { side, bone: 'hand+', at: [0.58, 0.95, 0.04], size: 0.95, curl: 0.92 });
    // Tattered sleeve band and a buckled vambrace.
    const cuff = (u, v) => {
      const a = u * Math.PI,
        r = 0.105 - 0.025 * v;
      return [0.53 + 0.05 * v + Math.sin(a) * r, 1.31 - 0.24 * v, -0.045 + 0.05 * v + Math.cos(a) * r];
    };
    c.add(shell(cuff, { nu: 10, nv: 3 }), { tile: rust, bone: 'fore+', side });
    c.add(piping(cuff, 0.014, { nu: 10, hem: true }), { tile: gold, c: 0xb29a7c, bone: 'fore+', side });
    c.add(longBone([0.18, 1.04, 0], [0.21, 0.58, 0.04], 0.052), { tile: bone, bone: 'thigh+', side });
    c.add(longBone([0.21, 0.56, 0.03], [0.22, 0.13, -0.02], 0.04), { tile: bone, bone: 'shin+', side });
    const greave = (u, v) => {
      const a = u * 1.9,
        r = 0.1 - 0.02 * v + 0.03 * Math.sin(v * 3);
      return [
        0.215 + Math.sin(a) * r,
        0.6 - 0.4 * v + 0.07 * (1 - Math.abs(u)) * (1 - v),
        0.03 - 0.04 * v + Math.cos(a) * r * 1.1,
      ];
    };
    c.add(shell(greave, { nu: 8, nv: 4, thick: 0.014 }), { tile: rust, bone: 'shin+', side });
    c.add(piping(greave, 0.013, { nu: 8, nv: 4 }), { tile: gold, c: 0xb29a7c, bone: 'shin+', side });
    // Foot: a wedge of small bones with three clawed toes.
    c.add(
      tube(
        [
          [0.22, 0.09, -0.12, 0.045, 0.05],
          [0.22, 0.11, -0.02, 0.065, 0.06],
          [0.23, 0.07, 0.12, 0.085, 0.035],
        ],
        { sides: 6, ref: [0, 1, 0] },
      ),
      { tile: bone, bone: 'foot+', side },
    );
    for (let i = -1; i < 2; i++)
      c.add(
        spike([0.23 + i * 0.055, 0.06, 0.1], [0.235 + i * 0.09, 0.02, 0.3 - 0.03 * Math.abs(i)], 0.03, {
          sides: 5,
        }),
        { tile: bone, bone: 'foot+', side },
      );
  });
  pauldron(c, {
    side: 1,
    bone: ['chest', 'arm+'],
    at: [0.4, 1.74, -0.03],
    r: 0.27,
    tile: rust,
    trim: 0xc9b08a,
    tilt: -0.25,
  });
  for (const [x, y, z] of [
    [0.52, 2.02, -0.03],
    [0.62, 1.94, 0.13],
    [0.62, 1.94, -0.19],
  ])
    c.add(spike([x - 0.1, y - 0.08, z * 0.8], [x + 0.06, y + 0.13, z * 1.3], 0.05), {
      tile: bone,
      c: 0xb09a86,
      bone: ['chest', 'arm+'],
    });
  pauldron(c, {
    side: -1,
    bone: ['chest', 'arm+'],
    at: [0.41, 1.71, -0.03],
    r: 0.2,
    lames: 2,
    tile: rust,
    trim: 0xb29a7c,
    tilt: -0.2,
  });
  // Baldric, belt and a faded royal loincloth.
  c.add(
    tube(
      [
        [-0.36, 1.77, 0.02, 0.05, 0.018],
        [-0.16, 1.62, 0.21, 0.055, 0.018],
        [0.1, 1.36, 0.24, 0.055, 0.018],
        [0.27, 1.14, 0.08, 0.05, 0.018],
      ],
      { sides: 4, smooth: 3 },
    ),
    { tile: leather, bone: ['chest'] },
  );
  const belt = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return [Math.sin(a) * 0.265, 1.12, Math.cos(a) * 0.19 - 0.01, 0.022, 0.06];
  });
  c.add(tube(belt, { sides: 5, ref: [0, 1, 0] }), { tile: leather, bone: 'hips' });
  c.add(rock(5, [0.085, 0.085, 0.04], { detail: 2, cuts: 7 }), {
    tile: gold,
    tri: 3,
    bone: 'hips',
    at: [0, 1.12, 0.2],
  });
  for (const [front, w, seed] of [
    [1, 0.17, 2],
    [-1, 0.22, 6],
  ]) {
    const flap = (u, v) => [
      u * (w + 0.05 * v),
      1.1 - v * (0.62 - 0.26 * rag(u, 4, seed)),
      front * (0.2 + 0.05 * v + 0.022 * Math.cos(u * 7) * v),
    ];
    c.add(shell(flap, { nu: 16, nv: 5 }), {
      tile: cloth,
      c: 0x4656b8,
      bone: 'hips',
      sway: (p) => 0.05 * Math.max(0, 1.05 - p.y),
    });
    c.add(
      piping((u, v) => [flap(u, 0)[0], 1.09 - 0.05 * v, flap(u, 0)[2] + 0.012 * front], 0.016, {
        nu: 8,
        hem: true,
      }),
      { tile: gold, c: 0xc9b08a, bone: 'hips' },
    );
  }
}
function swordAndBoard(c) {
  // Notched broadsword pointing forward from the right fist.
  blade(c, {
    bone: 'hand-',
    at: [-0.555, 0.8, 0.09],
    length: 1.18,
    width: 0.095,
    tile: rust,
    notch: 0.35,
    hilt: 0xc9b08a,
  });
  // Round shield on the left forearm: planks, iron rim, a boss and a claw gouge of missing wood.
  const board = (u, v) => {
    const a = u * Math.PI,
      r = 0.47 * v * (u > 0.12 && u < 0.4 ? 1 - 0.16 * rag((u - 0.12) / 0.14 - 1, 2, 3) * v : 1);
    return [0.12 * (1 - v * v) + 0.02, Math.cos(a) * r, -Math.sin(a) * r];
  };
  const held = { bone: 'fore+', at: [0.68, 1.14, 0.05], turn: [0, -0.35, 0] };
  c.add(shell(board, { nu: 16, nv: 3, thick: 0.035 }), {
    ...held,
    tile: banner,
    c: 0xc9b6c8,
    map: (x, y, z) => [0.5 - z * 0.92, 0.53 + y * 0.92],
  });
  c.add(piping(board, 0.032, { nu: 16, nv: 4, hem: true, sides: 4 }), { ...held, tile: rust });
  c.add(rock(9, [0.07, 0.085, 0.085], { detail: 1, cuts: 8 }), {
    ...held,
    at: [0.81, 1.14, 0.1],
    tile: gold,
    c: 0xc9b08a,
    tri: 3,
  });
  for (let i = 0; i < 10; i++) {
    const a = i * 0.6283;
    c.add(bead(0.032).translate(0.035, Math.cos(a) * 0.47, Math.sin(a) * 0.47), {
      ...held,
      tile: gold,
      c: 0xc9b08a,
    });
  }
}
// A flat sword along +z from the hand, with bevels meeting at the edge.
export function blade(c, { bone: on, at, length, width, tile, hilt = 0xffffff, notch = 0, glow }) {
  const face = (u, v) => {
    const nick = 1 - notch * Math.max(0, Math.sin(v * 41) * Math.sin(v * 17 + 1) - 0.35),
      taper = v > 0.8 ? 1 - ((v - 0.8) / 0.2) ** 1.5 : 1,
      w = width * (0.86 + 0.28 * v) * taper * (Math.abs(u) > 0.6 ? nick : 1);
    return [0.026 * (1 - u * u) * taper + 0.002, u * w, 0.12 + v * length];
  };
  for (const side of [1, -1])
    c.add(shell(face, { nu: 4, nv: 13 }), { bone: on, at, tile, size: [-side, 1, 1], glow: glow || 0 });
  c.add(
    tube(
      [
        [0, 0, -0.2, 0.026],
        [0, 0, 0.1, 0.03],
      ],
      { sides: 6, ref: [0, 1, 0] },
    ),
    { bone: on, at, tile: leather },
  );
  c.add(rock(4, [0.05, 0.05, 0.05], { detail: 1, cuts: 6 }), {
    bone: on,
    at: [at[0], at[1], at[2] - 0.23],
    tile: gold,
    c: hilt,
    tri: 3,
  });
  c.add(
    tube(
      [
        [0, -0.19, 0.16, 0.02, 0.014],
        [0, -0.1, 0.11, 0.034, 0.03],
        [0, 0, 0.1, 0.045, 0.045],
        [0, 0.1, 0.11, 0.034, 0.03],
        [0, 0.19, 0.16, 0.02, 0.014],
      ],
      { sides: 6, smooth: 1 },
    ),
    { bone: on, at, tile: gold, c: hilt },
  );
}

// Death for the bony: knees go, the torso drops and the skull rolls off.
export function crumble(b, fall, hip) {
  const k = ease(fall / 0.62);
  b.root.position.y -= hip * 0.86 * k;
  b.root.rotation.z += 0.35 * k;
  b.chest.rotation.x += 0.9 * k;
  b.head.position.y -= 0.35 * k;
  b.head.position.z += 0.34 * k;
  b.head.rotation.x += 0.8 * k;
  b.head.rotation.z += 0.9 * k;
  b.jaw.rotation.x += 0.7 * k;
  for (const [side, s] of [
    ['+', 1],
    ['-', -1],
  ]) {
    b['arm' + side].rotation.z += 1.1 * s * k;
    b['arm' + side].rotation.x += 0.5 * k;
    if (!b['thigh' + side]) continue;
    b['thigh' + side].rotation.x -= 1.5 * k;
    b['thigh' + side].rotation.z += 0.4 * s * k;
    b['shin' + side].rotation.x += 2.2 * k;
  }
}

// What each is made of. The named dead of dread.js start from the same plans.
export const warrior = {
  height: 2.6,
  joints: { ...frame, ...legs },
  act({ b, t, walk, cast, since, fall, still }) {
    const g = stride(b, t, walk),
      breath = Math.sin(t * 2.1);
    const chop = beat(since, [0.11, 1], [0.21, -1], [0.3, -0.9], [0.52, 0]);
    b.root.position.y = -0.05 + 0.035 * Math.abs(Math.cos(g)) * walk;
    b.hips.rotation.y = 0.16 * Math.sin(g) * walk - 0.3 * chop;
    b.chest.rotation.set(
      0.2 + 0.02 * breath + 0.1 * walk - 0.3 * chop - 0.25 * cast,
      -0.25 * still - 0.25 * Math.sin(g) * walk - 0.35 * chop,
      0.03 * breath,
    );
    b.head.rotation.set(
      -0.12 - 0.02 * breath,
      0.25 * still + 0.12 * Math.sin(t * 0.8) * still,
      0.07 * Math.sin(t * 1.3),
    );
    b.jaw.rotation.x =
      0.09 + 0.07 * Math.max(0, Math.sin(t * 9)) * still + 0.5 * Math.abs(chop) + 0.45 * cast;
    for (const s of ['+', '-']) b['thigh' + s].rotation.z += (s === '+' ? 0.13 : -0.13) * still;
    b['thigh+'].rotation.x -= 0.28 * still;
    b['shin+'].rotation.x += 0.3 * still;
    b['shin-'].rotation.x += 0.16 * still;
    b['arm-'].rotation.set(
      -0.25 + 0.45 * Math.sin(g) * walk - 1.9 * Math.max(0, chop) - 1.1 * Math.max(0, -chop) - 1.5 * cast,
      0,
      -0.25 - 0.2 * Math.abs(chop),
    );
    b['fore-'].rotation.x = -0.85 - 0.5 * Math.max(0, chop) + 0.7 * Math.max(0, -chop) + 0.04 * breath;
    b['hand-'].rotation.x = 0.45 - 0.5 * Math.max(0, chop) + 0.5 * Math.max(0, -chop) - 0.3 * cast;
    b['arm+'].rotation.set(
      -0.5 - 0.2 * Math.sin(g) * walk - 0.3 * cast + 0.4 * chop,
      -0.5,
      0.16 + 0.02 * breath,
    );
    b['fore+'].rotation.set(-0.95, -0.35, 0);
    if (fall) crumble(b, fall, 1.06);
  },
};
export const Skeleton = effigy({
  ...warrior,
  sculpt(c) {
    skeletonWarrior(c);
    swordAndBoard(c);
  },
});

// A closed skirt of heavy folds; `flare(v)` gives its radius and the hem is torn to ribbons.
export function robe(
  c,
  {
    top,
    low,
    flare,
    folds = 9,
    depth = 0.09,
    tatter = 0.3,
    points = 14,
    on,
    soft = 0.3,
    tint,
    nu = 42,
    nv = 8,
    open = 0,
    deepen = 0.88,
    seed = 1,
    tile = cloth,
    uv = [5, 1.6],
    lean = 0,
    trim,
    hem,
  },
) {
  const at = (u, v) => {
    const a = Math.PI + u * (Math.PI - open) + Math.PI,
      r = flare(v) * (1 + depth * v * Math.cos(a * folds + 2 * Math.sin(a * 2)));
    return [
      Math.sin(a) * r,
      mix(top, low, v) + v * v * tatter * rag(u, points, seed),
      Math.cos(a) * r * deepen - lean * v * v,
    ];
  };
  c.add(shell(at, { nu, nv }), {
    tile,
    uv,
    c: tint,
    bone: on,
    soft,
    sway: (p) => 0.07 * ((top - p.y) / (top - low)) ** 2,
    glow: hem ? (p) => 0.42 * ease((top - p.y) / (top - low)) : 0,
    // Deep folds keep the dye; the crests between them bleach.
    dye: (col, x, y, z) => {
      const a = Math.atan2(x, z),
        v = (top - y) / (top - low);
      col.multiplyScalar((0.78 + 0.42 * Math.cos(a * folds + 2 * Math.sin(a * 2))) * mix(1.05, 0.55, v));
      if (hem) col.lerp(col.clone().setHex(hem), 0.85 * ease((v - 0.25) / 0.75));
    },
  });
  if (trim)
    c.add(
      piping((u) => at(u, trim[0]), trim[1], { nu, hem: true }),
      { tile: gold, c: trim[2] ?? 0xffffff, bone: on, soft, sway: 0.07 * trim[0] ** 2 },
    );
}
// A peaked hood that frames a dark hollow.
export function hood(c, { at, size = 1, tint, on = 'head', trim = 0xffffff, metal = gold, back = 0.25 }) {
  const cowl = (u, v) => {
    const a = u * 2.2,
      polar = 0.02 + v * (2.1 + 0.36 * Math.cos(a)),
      peak = Math.max(0, Math.cos(polar)) ** 3;
    const r = Math.sin(polar) * (1 + 0.1 * v),
      x = Math.sin(a + Math.PI) * r * 0.36,
      z = Math.cos(a + Math.PI) * r * 0.42;
    // The brow of the hood reaches forward past the face and droops to a point at the back.
    return [
      x * (1 - 0.1 * peak),
      Math.cos(polar) * 0.42 + 0.02,
      z - back * peak * 0.5 + 0.13 * (1 - Math.cos(a)) * 0.5 * Math.sin(polar),
    ];
  };
  c.add(shell(cowl, { nu: 16, nv: 7, thick: 0.03, repeat: [3, 2] }), {
    tile: cloth,
    c: tint,
    bone: on,
    at,
    size,
  });
  const lip = Array.from({ length: 19 }, (_, i) => {
    const v = i < 10 ? 1 - i / 9 : (i - 9) / 9;
    return [...cowl(i < 10 ? -1 : 1, v), 0.024, 0.024];
  });
  c.add(tube(lip, { sides: 5 }), { tile: metal, c: trim, bone: on, at, size });
}
export function sleeve(c, { side, tint, trim, metal = gold, wide = 0.21, drop = 0.24, soft = 0.12 }) {
  const j = c.joints,
    [a, e, h] = [j['arm+'], j['fore+'], j['hand+']].map((q) => q.slice(1));
  const arm = (u, v) => {
    const k = v * 2,
      p = k < 1 ? a.map((n, i) => mix(n, e[i], k)) : e.map((n, i) => mix(n, h[i], (k - 1) * 0.86)),
      ang = u * Math.PI,
      r = mix(0.15, wide, v ** 1.6) * (1 + 0.07 * Math.cos(ang * 5) * v),
      hang = Math.max(0, -Math.cos(ang)) * drop * v ** 3;
    return [
      p[0] + Math.sin(ang) * r,
      p[1] + 0.05 * (1 - v) - hang * (0.7 + 0.3 * rag(u, 9, 2)),
      p[2] + Math.cos(ang) * r - hang * 0.5,
    ];
  };
  c.add(shell(arm, { nu: 14, nv: 6, repeat: [3, 2] }), {
    side,
    tile: cloth,
    c: tint,
    bone: ['arm+', 'fore+'],
    soft,
    sway: 0.008,
  });
  c.add(piping(arm, 0.018, { nu: 14, hem: true }), { side, tile: metal, c: trim, bone: 'fore+' });
}

export function boneMage(c, { violet = 0x7a45c4, dark = 0x4a2a86, bright = 0x9a62e0, light = grave } = {}) {
  pelvis(c);
  ribcage(c, { pairs: 4 });
  c.add(
    tube(
      [
        [0, 1.72, -0.12, 0.05],
        [0, 1.86, -0.07, 0.055],
      ],
      { sides: 6 },
    ),
    { tile: bone, bone: 'chest' },
  );
  skull(c, { at: [0, 2.07, 0.12], size: 1.05, eye: light });
  hood(c, { at: [0, 2.1, 0.0], size: 0.98, tint: violet, trim: 0xffd08a });
  robe(c, {
    top: 1.2,
    low: 0.03,
    flare: (v) => 0.23 + 0.3 * v ** 0.8 + 0.1 * v ** 4,
    on: ['hips', 'skirt', 'hem'],
    tint: violet,
    trim: [0.62, 0.017],
  });
  // An open coat over bare ribs, crossed by a sash with a hanging banner.
  const coat = (u, v) => {
    const a = Math.PI + u * 2.42,
      r = mix(0.36, 0.25, v) * (1 + 0.03 * Math.cos(a * 8));
    return [Math.sin(a) * r, 1.76 - 0.6 * v, Math.cos(a) * r * 0.78 - 0.02];
  };
  c.add(shell(coat, { nu: 18, nv: 5, repeat: [4, 1], thick: 0.02 }), {
    tile: cloth,
    c: dark,
    bone: ['hips', 'chest'],
  });
  c.add(piping(coat, 0.02, { nu: 18, nv: 5 }), { tile: gold, bone: ['hips', 'chest'] });
  const belt = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return [Math.sin(a) * 0.265, 1.17 - 0.03 * Math.cos(a), Math.cos(a) * 0.225 - 0.01, 0.024, 0.055];
  });
  c.add(tube(belt, { sides: 5, ref: [0, 1, 0] }), { tile: gold, c: 0xd8b48a, bone: 'hips' });
  const stole = (u, v) => [
    u * (0.12 + 0.05 * v),
    1.17 - 0.86 * v + 0.12 * (Math.abs(u) - 1) * v ** 3,
    0.22 + 0.27 * v ** 0.8 + 0.012 * Math.cos(u * 8),
  ];
  c.add(shell(stole, { nu: 6, nv: 7 }), {
    tile: banner,
    bone: ['hips', 'skirt', 'hem'],
    soft: 0.3,
    sway: (p) => 0.05 * (1.17 - p.y) ** 2,
    c: 0xffffff,
  });
  c.add(piping(stole, 0.016, { nu: 6, nv: 7 }), {
    tile: gold,
    bone: ['hips', 'skirt', 'hem'],
    soft: 0.3,
    sway: (p) => 0.05 * (1.17 - p.y) ** 2,
  });
  c.both((side) => {
    // Layered mantle feathers of violet cloth, each tipped with gold.
    for (let i = 0; i < 5; i++) {
      const a = Math.PI / 2 + (i - 2) * 0.58;
      const lobe = (u, v) => {
        const w = 0.13 * Math.sin(Math.PI * (0.16 + 0.8 * v)) + 0.02,
          r = 0.12 + 0.3 * v;
        return [
          0.2 + Math.sin(a) * r + Math.cos(a) * u * w,
          1.84 - 0.02 * i - 0.3 * v * v - 0.03 * u * u,
          -0.03 + Math.cos(a) * r - Math.sin(a) * u * w,
        ];
      };
      c.add(shell(lobe, { nu: 2, nv: 5 }), {
        side,
        tile: cloth,
        c: i % 2 ? violet : bright,
        bone: ['chest', 'arm+'],
      });
      c.add(piping(lobe, 0.013, { nu: 2, nv: 5, sides: 3 }), { side, tile: gold, bone: ['chest', 'arm+'] });
    }
    sleeve(c, { side, tint: violet, trim: 0xffffff });
    c.add(longBone([0.53, 1.33, -0.05], [0.57, 0.99, 0.03], 0.035), { tile: bone, bone: 'fore+', side });
    talons(c, { side, bone: 'hand+', at: [0.58, 0.93, 0.04], size: 1.12, curl: side < 0 ? 0.9 : 0.25 });
  });
  // A second flame gathers in the open hand while she casts.
  for (let i = 0; i < 6; i++)
    c.spark(1, 'spell', [0.55 + (hash(i) - 0.5) * 0.12, 0.72, 0.12], 0.2, light, {
      rise: 0.35,
      rate: 1.4,
      seed: i + 20,
    });
  c.spark(0, 'spell', [0.55, 0.74, 0.12], 0.55, light);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26;
    c.spark(2, 'hem', [Math.sin(a) * 0.45, 0.16, Math.cos(a) * 0.42], 0.34, 0x4a3b9a, {
      rise: 0.16,
      rate: 0.25,
      seed: i + 50,
    });
  }
}
function skullStaff(c) {
  // Staff: a gnarled shaft crowned by a horned skull holding a cold flame, with a widow's lantern on a chain.
  const grip = { bone: 'hand-' },
    x = -0.545,
    z = 0.15;
  c.add(
    tube(
      [
        [x, -0.05, z, 0.02],
        [x + 0.01, 0.4, z, 0.032],
        [x - 0.012, 0.95, z, 0.03],
        [x + 0.012, 1.5, z, 0.034],
        [x, 2.17, z, 0.045],
      ],
      { sides: 7, smooth: 3 },
    ),
    { ...grip, tile: paint.bark, c: 0xc8a2b8 },
  );
  for (const y of [0.7, 1.22, 1.96])
    c.add(
      tube(
        [
          [x, y - 0.04, z, 0.045],
          [x, y, z, 0.06],
          [x, y + 0.04, z, 0.045],
        ],
        { sides: 7 },
      ),
      { ...grip, tile: gold },
    );
  skull(c, { at: [x, 2.24, z + 0.02], size: 0.56, bone: 'hand-', jaw: null, eye: grave, halo: 0.2 });
  for (const s of [1, -1]) {
    c.add(
      tube(
        [
          [x + s * 0.1, 2.28, z, 0.035],
          [x + s * 0.24, 2.34, z, 0.034],
          [x + s * 0.3, 2.52, z + 0.01, 0.024],
          [x + s * 0.2, 2.7, z + 0.03, 0],
        ],
        { sides: 6, smooth: 3 },
      ),
      { ...grip, tile: bone, c: 0xc0a890 },
    );
    c.add(
      tube(
        [
          [x + s * 0.03, 2.1, z - 0.02, 0.02],
          [x + s * 0.16, 2.12, z - 0.03, 0.022],
          [x + s * 0.19, 2.02, z - 0.03, 0],
        ],
        { sides: 5, smooth: 2 },
      ),
      { ...grip, tile: gold },
    );
  }
  for (let i = 0; i < 7; i++)
    c.spark(1, 'hand-', [x + (hash(i) - 0.5) * 0.1, 2.42, z + 0.02], 0.14 + 0.05 * hash(i + 4), grave, {
      rise: 0.42,
      rate: 0.9,
      seed: i,
    });
  c.spark(0, 'hand-', [x, 2.5, z], 0.62, 0x1c8f86);
  for (let i = 0; i < 4; i++)
    c.add(
      tube(
        [
          [x - 0.18, 2.0 - i * 0.05, z - 0.03, 0.008, 0.016],
          [x - 0.18, 1.965 - i * 0.05, z - 0.03, 0.008, 0.016],
        ],
        { sides: 4 },
      ),
      { ...grip, tile: gold },
    );
  lantern(c, 'hand-', [x - 0.18, 1.68, z - 0.03], 0.11, grave);
}
export function lantern(c, on, [x, y, z], r, light) {
  c.add(
    tube(
      [
        [x, y + r * 1.9, z, 0.004],
        [x, y + r * 1.55, z, r * 0.3],
        [x, y + r * 0.95, z, r * 1.05],
        [x, y + r * 0.8, z, r * 0.8],
      ],
      { sides: 6 },
    ),
    { bone: on, tile: gold },
  );
  c.add(
    tube(
      [
        [x, y - r * 0.85, z, r * 0.78],
        [x, y - r * 1.05, z, r * 0.95],
        [x, y - r * 1.3, z, r * 0.3],
        [x, y - r * 1.6, z, 0],
      ],
      { sides: 6 },
    ),
    { bone: on, tile: gold },
  );
  c.add(
    tube(
      [
        [x, y - r * 0.9, z, r * 0.6],
        [x, y, z, r * 0.72],
        [x, y + r * 0.85, z, r * 0.55],
      ],
      { sides: 6 },
    ),
    { bone: on, tile: ice, c: light, glow: 1.1 },
  );
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    c.add(
      tube(
        [
          [x + Math.cos(a) * r * 0.85, y - r * 0.95, z + Math.sin(a) * r * 0.85, r * 0.1],
          [x + Math.cos(a) * r * 0.9, y + r * 0.9, z + Math.sin(a) * r * 0.9, r * 0.1],
        ],
        { sides: 4 },
      ),
      { bone: on, tile: gold },
    );
  }
  c.spark(0, on, [x, y, z], r * 4, light);
}
export const mage = {
  height: 2.9,
  joints: {
    ...frame,
    skirt: ['hips', 0, 0.75, 0],
    hem: ['skirt', 0, 0.36, 0],
    spell: ['hand+', 0.55, 0.74, 0.12],
  },
  act({ b, t, walk, cast, since, fall, still }) {
    const sway = Math.sin(t * 1.7),
      g = t * 7.5;
    const push = beat(since, [0.1, 1], [0.24, 0.9], [0.5, 0]);
    b.root.position.y = 0.03 * Math.abs(Math.sin(g)) * walk;
    b.hips.rotation.y = 0.1 * Math.sin(g) * walk;
    b.skirt.rotation.set(0.06 * walk + 0.02 * sway, 0, 0.05 * Math.sin(g) * walk);
    b.hem.rotation.set(
      0.22 * walk + 0.05 * Math.sin(g * 2) * walk + 0.03 * sway,
      0,
      0.09 * Math.sin(g - 0.7) * walk,
    );
    b.chest.rotation.set(
      0.16 + 0.02 * sway - 0.3 * cast + 0.25 * push,
      0.12 * still - 0.35 * push,
      0.02 * sway,
    );
    b.head.rotation.set(0.04 + 0.22 * cast - 0.1 * push, 0.14 * Math.sin(t * 0.7) * still, 0.06 * sway);
    b.jaw.rotation.x = 0.06 + 0.42 * cast * (0.7 + 0.3 * Math.sin(t * 14)) + 0.4 * push;
    b['arm-'].rotation.set(-0.55 - 0.12 * Math.sin(g) * walk - 0.5 * cast - 0.7 * push, 0, -0.18);
    b['fore-'].rotation.x = -0.55 + 0.02 * sway - 0.1 * cast + 0.3 * push;
    // Counter the bent arm so the staff stands upright.
    b['hand-'].rotation.x = 1.02 + 0.52 * cast + 0.85 * push + 0.1 * walk;
    b['hand-'].rotation.z = 0.16;
    b['arm+'].rotation.set(-0.42 + 0.3 * Math.sin(g) * walk - 1.5 * cast - 1.1 * push, 0, 0.18 + 0.2 * cast);
    b['fore+'].rotation.set(-0.75 + 0.05 * sway - 0.35 * cast + 0.5 * push, 0, -0.15);
    b['hand+'].rotation.x = -0.5 * cast - 0.8 * push;
    b.spell.scale.setScalar(Math.max(0.001, cast, push));
    if (fall) {
      crumble(b, fall, 1.0);
      b.skirt.scale.y = b.hem.scale.y = 1 - 0.7 * ease(fall / 0.6);
      b['hand-'].rotation.x += 0.9 * fall;
    }
  },
};
export const BoneMage = effigy({
  ...mage,
  sculpt(c) {
    boneMage(c);
    skullStaff(c);
  },
});
