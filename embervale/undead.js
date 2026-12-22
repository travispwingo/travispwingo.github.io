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
  shard,
} from './carving.js';
import { paint } from './monsterpaint.js';
import { effigy, beat, stride, spike, longBone, skull, talons, pauldron, rag, bead } from './effigy.js';

const { plate, steel, gold, bone, cloth, banner, fur, ice, hide, rust, rune, leather } = paint;
const soul = 0x3fb6ff,
  grave = 0x4dffd0;

// Joints shared by everyone who used to be a person.
const frame = {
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
const legs = {
  'thigh+': ['hips', 0.18, 1.02, 0],
  'shin+': ['thigh+', 0.21, 0.58, 0.04],
  'foot+': ['shin+', 0.22, 0.12, -0.03],
  'thigh-': ['hips', -0.18, 1.02, 0],
  'shin-': ['thigh-', -0.21, 0.58, 0.04],
  'foot-': ['shin-', -0.22, 0.12, -0.03],
};

function ribcage(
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
function pelvis(c, tint = 0xffffff) {
  c.add(
    carve(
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

function skeletonWarrior(c) {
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
function blade(c, { bone: on, at, length, width, tile, hilt = 0xffffff, notch = 0, glow }) {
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
function crumble(b, fall, hip) {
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

export const Skeleton = effigy({
  height: 2.6,
  joints: { ...frame, ...legs },
  sculpt: skeletonWarrior,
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
});

// A closed skirt of heavy folds; `flare(v)` gives its radius and the hem is torn to ribbons.
function robe(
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
function hood(c, { at, size = 1, tint, on = 'head', trim = 0xffffff, metal = gold, back = 0.25 }) {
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
function sleeve(c, { side, tint, trim, metal = gold, wide = 0.21, drop = 0.24, soft = 0.12 }) {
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

function boneMage(c) {
  const violet = 0x7a45c4,
    dark = 0x4a2a86;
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
  skull(c, { at: [0, 2.07, 0.12], size: 1.05, eye: grave });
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
        c: i % 2 ? violet : 0x9a62e0,
        bone: ['chest', 'arm+'],
      });
      c.add(piping(lobe, 0.013, { nu: 2, nv: 5, sides: 3 }), { side, tile: gold, bone: ['chest', 'arm+'] });
    }
    sleeve(c, { side, tint: violet, trim: 0xffffff });
    c.add(longBone([0.53, 1.33, -0.05], [0.57, 0.99, 0.03], 0.035), { tile: bone, bone: 'fore+', side });
    talons(c, { side, bone: 'hand+', at: [0.58, 0.93, 0.04], size: 1.12, curl: side < 0 ? 0.9 : 0.25 });
  });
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
  // A second flame gathers in the open hand while she casts.
  for (let i = 0; i < 6; i++)
    c.spark(1, 'spell', [0.55 + (hash(i) - 0.5) * 0.12, 0.72, 0.12], 0.2, grave, {
      rise: 0.35,
      rate: 1.4,
      seed: i + 20,
    });
  c.spark(0, 'spell', [0.55, 0.74, 0.12], 0.55, 0x2fbfa8);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26;
    c.spark(2, 'hem', [Math.sin(a) * 0.45, 0.16, Math.cos(a) * 0.42], 0.34, 0x4a3b9a, {
      rise: 0.16,
      rate: 0.25,
      seed: i + 50,
    });
  }
}
function lantern(c, on, [x, y, z], r, light) {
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
export const BoneMage = effigy({
  height: 2.9,
  joints: {
    ...frame,
    skirt: ['hips', 0, 0.75, 0],
    hem: ['skirt', 0, 0.36, 0],
    spell: ['hand+', 0.55, 0.74, 0.12],
  },
  sculpt: boneMage,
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
});

function ghoul(c) {
  const flesh = 0xa6bd7c,
    raw = 0x8f2f3c;
  // One hunched body, hollowed under the ribs where the skin has gone.
  const trunk = gouge(
    0.05,
    meld(
      0.13,
      ball(0, 0.92, -0.1, 0.23, 0.2, 0.19),
      limb(0, 0.98, -0.12, 0, 1.4, -0.06, 0.14, 0.2),
      ball(0, 1.44, 0.02, 0.33, 0.3, 0.32),
      ball(0.24, 1.6, 0.06, 0.18, 0.15, 0.19),
      limb(0, 1.6, 0.12, 0, 1.68, 0.36, 0.13, 0.1),
      ball(0.13, 1.66, -0.14, 0.13, 0.12, 0.16),
    ),
    ball(0.0, 1.24, 0.24, 0.17, 0.17, 0.16),
    ball(0.16, 1.4, 0.32, 0.13, 0.14, 0.09),
  );
  c.add(carve(trunk, 0.062, [0.46, 0.68, 1.95, -0.42, 0.52]), {
    tile: hide,
    tri: 1.1,
    c: flesh,
    bone: ['hips', 'chest'],
    soft: 0.2,
    dye: (col, x, y, z) => {
      const wound = Math.max(ease(1 - Math.hypot(x / 0.2, (y - 1.24) / 0.2, (z - 0.14) / 0.17)), 0);
      if (z > 0.02 && y > 1.04 && y < 1.56) col.lerp(col.clone().setHex(raw), Math.min(1, wound * 2.2));
      // Bruised violet down the spine.
      col.lerp(col.clone().setHex(0x5c4a7c), 0.75 * ease((-z - 0.05) / 0.25));
      col.multiplyScalar(0.86 + 0.24 * Math.sin(y * 34 + x * 9) * (z < 0 ? 1 : 0.3));
    },
  });
  // Ribs over the wound, and a ridge of vertebrae breaking through the back.
  c.both((side) => {
    for (let i = 0; i < 5; i++) {
      const y = 1.17 + i * 0.09;
      c.add(
        tube(
          [
            [0.27, y + 0.09, 0.0, 0.024, 0.02],
            [0.3, y + 0.03, 0.16, 0.03, 0.024],
            [0.2, y - 0.03, 0.31, 0.028, 0.022],
            [0.05, y, 0.36 - 0.01 * i, 0.022, 0.018],
          ],
          { sides: 5, smooth: 2, ref: [0, 1, 0] },
        ),
        { side, tile: bone, bone: 'chest' },
      );
    }
  });
  for (let i = 0; i < 9; i++) {
    const k = i / 8,
      y = 0.95 + 0.85 * k,
      z = -0.27 - 0.13 * Math.sin(k * 3.1) + (k > 0.75 ? (k - 0.75) * 1.0 : 0);
    c.add(spike([0, y, z + 0.09], [0, y + 0.06, z - 0.17 - 0.06 * Math.sin(k * 3.1)], 0.06), {
      tile: bone,
      c: 0xd8c4a8,
      bone: i < 3 ? 'hips' : 'chest',
    });
  }
  // The head juts forward on a long neck: bald, snub-nosed, torn ears, and a jaw too wide for it.
  const face = gouge(
    0.025,
    meld(
      0.05,
      ball(0, 0.08, -0.05, 0.19, 0.18, 0.24),
      limb(0, 0.05, 0.16, 0.16, 0.09, 0.09, 0.045, 0.036),
      ball(0, -0.06, 0.12, 0.15, 0.09, 0.15),
      ball(0.15, -0.03, 0.04, 0.05, 0.06, 0.1),
      limb(0.17, 0.04, -0.05, 0.36, 0.2, -0.16, 0.045, 0.006),
    ),
    ball(0.085, 0.01, 0.2, 0.052, 0.036, 0.09),
    ball(0.02, -0.035, 0.28, 0.018, 0.028, 0.05),
  );
  c.add(carve(face, 0.032, [0.42, -0.2, 0.3, -0.33, 0.33]), {
    tile: hide,
    tri: 1.6,
    c: 0xb4c090,
    bone: 'head',
    at: [0, 1.74, 0.5],
    size: 1.1,
    dye: (col, x, y, z) => {
      const socket = Math.hypot((Math.abs(x) - 0.085) / 1.35, y - 0.01, (z - 0.19) * 0.35);
      col.multiplyScalar(mix(0.06, 1, ease((socket - 0.038) / 0.03)));
      if (y < -0.09) col.lerp(col.clone().setHex(raw), 0.75);
    },
  });
  c.add(
    carve(
      meld(
        0.04,
        limb(0.15, 0.02, -0.04, 0.13, -0.07, 0.1, 0.04, 0.04),
        limb(0.13, -0.07, 0.1, 0, -0.1, 0.24, 0.042, 0.05),
        ball(0, -0.07, 0.1, 0.12, 0.028, 0.13),
      ),
      0.034,
      [0.22, -0.17, 0.08, -0.1, 0.32],
    ),
    {
      tile: hide,
      tri: 1.6,
      c: 0x9fac7c,
      bone: 'jaw',
      at: [0, 1.62, 0.52],
      size: 1.1,
      dye: (col, x, y, z) => y > -0.055 && Math.hypot(x, z - 0.1) < 0.12 && col.setHex(raw),
    },
  );
  c.both((side) => {
    for (let i = 0; i < 5; i++) {
      const a = 0.16 + i * 0.3,
        x = Math.sin(a) * 0.15,
        z = 0.5 + Math.cos(a) * 0.21 + 0.03;
      c.add(
        spike([x, 1.655, z], [x * 1.03, 1.655 - 0.085 - 0.05 * (i === 1), z + 0.02], 0.021, { sides: 4 }),
        { side, tile: bone, bone: 'head' },
      );
      c.add(spike([x * 0.96, 1.53, z + 0.06], [x, 1.62 + 0.05 * (i === 2), z + 0.08], 0.022, { sides: 4 }), {
        side,
        tile: bone,
        bone: 'jaw',
      });
    }
    c.add(bead(0.022), { side, tile: bone, c: 0xffd23c, glow: 2, bone: 'head', at: [0.094, 1.752, 0.665] });
    c.spark(0, 'head', [side * 0.094, 1.752, 0.74], 0.1, 0xffa51a);
    // Arms long enough to knuckle the ground.
    c.add(
      tube(
        [
          [0.3, 1.62, 0.06, 0.13, 0.14],
          [0.4, 1.5, 0.05, 0.135, 0.14],
          [0.49, 1.25, 0.03, 0.085, 0.09],
          [0.55, 1.05, 0, 0.075, 0.08],
          [0.58, 0.88, 0.06, 0.1, 0.105],
          [0.6, 0.65, 0.14, 0.075, 0.08],
          [0.6, 0.5, 0.18, 0.055, 0.06],
        ],
        { sides: 9, smooth: 2 },
      ),
      { side, tile: hide, uv: [1, 1.4], c: flesh, bone: ['chest', 'arm+', 'fore+', 'hand+'], soft: 0.1 },
    );
    c.add(spike([0.56, 1.05, -0.05], [0.62, 1.12, -0.24], 0.05), { side, tile: bone, bone: 'fore+' });
    talons(c, {
      side,
      bone: 'hand+',
      at: [0.6, 0.47, 0.19],
      size: 1.5,
      curl: 0.3,
      tile: hide,
      tint: 0x8a966c,
      nail: 0x2d2430,
      thick: 1.3,
    });
    // Rag bindings on the forearms.
    for (let i = 0; i < 3; i++)
      c.add(
        tube(
          [
            [0.585 + i * 0.005, 0.8 - i * 0.075, 0.09 + i * 0.022, 0.1],
            [0.59 + i * 0.005, 0.75 - i * 0.075, 0.105 + i * 0.022, 0.098],
          ],
          { sides: 8 },
        ),
        { side, tile: cloth, c: i % 2 ? 0x8a7a6a : 0xb09c84, bone: 'fore+' },
      );
    c.add(
      tube(
        [
          [0.16, 0.98, -0.1, 0.13, 0.15],
          [0.24, 0.78, 0.04, 0.125, 0.14],
          [0.28, 0.55, 0.14, 0.08, 0.085],
          [0.28, 0.4, 0.05, 0.075, 0.085],
          [0.28, 0.2, -0.08, 0.05, 0.055],
          [0.28, 0.08, -0.08, 0.055, 0.06],
        ],
        { sides: 8, smooth: 2 },
      ),
      { side, tile: hide, c: flesh, bone: ['hips', 'thigh+', 'shin+', 'foot+'], soft: 0.09 },
    );
    c.add(
      tube(
        [
          [0.28, 0.08, -0.14, 0.04, 0.045],
          [0.28, 0.08, 0, 0.075, 0.055],
          [0.29, 0.045, 0.14, 0.1, 0.035],
        ],
        { sides: 7, ref: [0, 1, 0] },
      ),
      { side, tile: hide, c: 0x8a966c, bone: 'foot+' },
    );
    for (let i = -1; i < 2; i++)
      c.add(spike([0.29 + i * 0.07, 0.05, 0.12], [0.295 + i * 0.1, 0.015, 0.32], 0.036, { sides: 5 }), {
        side,
        tile: bone,
        c: 0x40313a,
        bone: 'foot+',
      });
  });
  // Grave-cloth breeches and a snapped shackle on one wrist.
  robe(c, {
    top: 1.02,
    low: 0.52,
    flare: (v) => 0.25 + 0.09 * v,
    tint: 0x6d4a3c,
    on: 'hips',
    tatter: 0.24,
    points: 11,
    nu: 33,
    nv: 4,
    lean: 0,
  });
  c.add(
    tube(
      Array.from({ length: 13 }, (_, i) => [
        Math.sin(i * 0.5236) * 0.26,
        1.01,
        -0.02 + Math.cos(i * 0.5236) * 0.235,
        0.024,
        0.03,
      ]),
      { sides: 5, ref: [0, 1, 0] },
    ),
    { tile: leather, bone: 'hips' },
  );
  c.add(
    tube(
      [
        [0.585, 0.6, 0.135, 0.095],
        [0.6, 0.52, 0.16, 0.095],
      ],
      { sides: 8 },
    ),
    { side: -1, tile: rust, bone: 'fore+' },
  );
  for (let i = 0; i < 4; i++)
    c.add(
      tube(
        [
          [0.66, 0.53 - i * 0.075, 0.13, 0.012 + 0.012 * (i % 2)],
          [0.66, 0.46 - i * 0.075, 0.13, 0.012 + 0.012 * (i % 2)],
        ],
        { sides: 5 },
      ),
      { side: -1, tile: rust, bone: 'fore+' },
    );
}
export const Ghoul = effigy({
  height: 2,
  joints: {
    root: [null, 0, 0, 0],
    hips: ['root', 0, 0.95, -0.1],
    chest: ['hips', 0, 1.15, -0.1],
    head: ['chest', 0, 1.68, 0.32],
    jaw: ['head', 0, 1.64, 0.5],
    'arm+': ['chest', 0.34, 1.6, 0.06],
    'fore+': ['arm+', 0.55, 1.05, 0],
    'hand+': ['fore+', 0.6, 0.52, 0.17],
    'arm-': ['chest', -0.34, 1.6, 0.06],
    'fore-': ['arm-', -0.55, 1.05, 0],
    'hand-': ['fore-', -0.6, 0.52, 0.17],
    'thigh+': ['hips', 0.18, 0.92, -0.06],
    'shin+': ['thigh+', 0.28, 0.5, 0.14],
    'foot+': ['shin+', 0.28, 0.12, -0.08],
    'thigh-': ['hips', -0.18, 0.92, -0.06],
    'shin-': ['thigh-', -0.28, 0.5, 0.14],
    'foot-': ['shin-', -0.28, 0.12, -0.08],
  },
  sculpt: ghoul,
  act({ b, t, walk, cast, since, fall, still }) {
    const g = stride(b, t, walk, { pace: 11, long: 0.7 }),
      pant = Math.sin(t * 5),
      rake = beat(since, [0.1, -0.7], [0.2, 1], [0.32, 0.8], [0.5, 0]),
      other = beat(since - 0.1, [0.1, -0.6], [0.2, 1], [0.4, 0]);
    b.root.position.y = -0.04 + 0.05 * Math.abs(Math.sin(g)) * walk;
    b.root.position.z = 0.16 * Math.max(0, rake);
    b.chest.rotation.set(
      0.12 + 0.03 * pant + 0.28 * walk + 0.2 * rake - 0.35 * cast,
      0.2 * Math.sin(g) * walk + 0.35 * (other - rake),
      0.05 * Math.sin(t * 1.3) * still,
    );
    b.head.rotation.set(
      -0.1 - 0.02 * pant - 0.3 * walk + 0.1 * cast,
      0.3 * Math.sin(t * 0.9) * still,
      0.16 * Math.sin(t * 1.7) * still,
    );
    b.jaw.rotation.x = 0.16 + 0.07 * pant + 0.4 * Math.max(0, rake) + 0.5 * cast;
    for (const [side, s, swipe] of [
      ['+', 1, other],
      ['-', -1, rake],
    ]) {
      b['arm' + side].rotation.set(
        -0.18 +
          0.55 * Math.sin(g) * s * walk -
          1.5 * Math.max(0, -swipe) * 1.3 -
          1.0 * Math.max(0, swipe) -
          1.1 * cast,
        0,
        s * (0.12 + 0.03 * pant + 0.8 * Math.max(0, -swipe) - 0.45 * Math.max(0, swipe) + 0.7 * cast),
      );
      b['fore' + side].rotation.x = -0.35 - 0.3 * walk - 0.5 * Math.max(0, -swipe) - 0.7 * cast;
      b['hand' + side].rotation.x = -0.2 + 0.1 * Math.sin(t * 3 + s) - 0.4 * Math.max(0, -swipe);
      b['thigh' + side].rotation.z += s * 0.1;
    }
    if (fall) {
      const k = ease(fall / 0.5);
      b.root.position.y -= 0.72 * k;
      b.root.rotation.x += 0.25 * k;
      b.hips.rotation.x += 0.75 * k;
      b.head.rotation.x -= 0.5 * k;
      for (const [side, s] of [
        ['+', 1],
        ['-', -1],
      ]) {
        b['arm' + side].rotation.x -= 1.2 * k;
        b['arm' + side].rotation.z += 0.7 * s * k;
        b['thigh' + side].rotation.z += 0.9 * s * k;
        b['thigh' + side].rotation.x += 0.6 * k;
        b['shin' + side].rotation.x += 0.4 * k;
      }
    }
  },
});

function frostWraith(c) {
  const night = 0x86acf8,
    pale = 0x9fdcff,
    frost = 0x9fe6ff;
  // The face is only a cold gleam in an empty hood.
  skull(c, { at: [0, 2.12, 0.07], size: 0.88, eye: 0x8ff4ff, tint: 0x24407c, halo: 0.2, glow: 2.2 });
  hood(c, { at: [0, 2.12, 0], size: 1.12, tint: night, trim: 0xeaf6ff, metal: steel, back: 0.5 });
  robe(c, {
    top: 1.86,
    low: 0.95,
    flare: (v) => 0.17 + 0.2 * Math.sin(Math.min(1, v * 1.5) * 1.57) - 0.03 * v,
    on: ['chest', 'hips'],
    tint: 0x7aa0f0,
    folds: 7,
    tatter: 0.02,
    nv: 6,
    depth: 0.05,
  });
  robe(c, {
    top: 1.22,
    low: 0.28,
    flare: (v) => 0.3 + 0.24 * v,
    on: ['hips', 'skirt', 'hem'],
    tint: night,
    folds: 8,
    tatter: 0.62,
    points: 12,
    depth: 0.14,
    nv: 9,
    hem: frost,
  });
  robe(c, {
    top: 1.18,
    low: 0.5,
    flare: (v) => 0.36 + 0.24 * v,
    on: ['hips', 'skirt'],
    tint: 0x6f98e6,
    folds: 6,
    tatter: 0.5,
    points: 9,
    depth: 0.12,
    nv: 6,
    open: 0.5,
    seed: 8,
    hem: 0xd4f6ff,
  });
  // Silver girdle, chest clasp and chains.
  c.add(
    tube(
      Array.from({ length: 17 }, (_, i) => [
        Math.sin(i * 0.3927) * 0.37,
        1.2 - 0.09 * Math.max(0, Math.cos(i * 0.3927)),
        Math.cos(i * 0.3927) * 0.33,
        0.022,
        0.05,
      ]),
      { sides: 6, ref: [0, 1, 0] },
    ),
    { tile: steel, c: 0xcfe6ff, bone: 'hips' },
  );
  c.add(rock(12, [0.12, 0.14, 0.05], { cuts: 7, detail: 2 }), {
    tile: steel,
    c: 0xcfe6ff,
    tri: 3,
    bone: 'hips',
    at: [0, 1.12, 0.35],
  });
  c.add(shard(4, 0.06, 0.2), { tile: ice, c: pale, glow: 1.2, bone: 'hips', at: [0, 1.02, 0.4] });
  c.both((side) => {
    sleeve(c, { side, tint: night, trim: 0xeaf6ff, metal: steel, wide: 0.25, drop: 0.55 });
    talons(c, {
      side,
      bone: 'hand+',
      at: [0.66, 1.05, 0.12],
      size: 1.55,
      curl: 0.18,
      tile: ice,
      tint: 0xa8dcf6,
      nail: 0xf4ffff,
    });
    c.add(longBone([0.6, 1.36, 0], [0.66, 1.08, 0.12], 0.042), {
      side,
      tile: ice,
      c: 0xa8dcf6,
      bone: 'fore+',
    });
    // Ice has grown through the shoulders like a crown of thorns.
    const thorns = [
      [0.36, 1.88, 0.0, -0.45, 0.66],
      [0.46, 1.82, 0.08, -0.85, 0.5],
      [0.3, 1.88, -0.16, -0.25, 0.86],
      [0.48, 1.8, -0.12, -1.05, 0.46],
      [0.4, 1.86, 0.14, -0.6, 0.38],
    ];
    thorns.forEach(([x, y, z, tilt, h], i) =>
      c.add(shard(i * 7 + 3, 0.095, h, 5), {
        side,
        tile: ice,
        c: 0x8fdcff,
        glow: 0.35,
        bone: ['chest', 'arm+'],
        at: [x, y - 0.06, z],
        turn: [z * 2.4, 0, tilt],
      }),
    );
    const cape = (u, v) => [
      0.16 + 0.24 * v + 0.13 * u * (1 - 0.5 * v),
      1.86 - 0.34 * v + 0.06 * rag(u, 3, 5) * v - 0.1 * u * u,
      0.02 + 0.05 * v + Math.cos(u * 1.6) * 0.17 - 0.02,
    ];
    c.add(shell(cape, { nu: 8, nv: 4 }), { side, tile: cloth, c: 0x6f98e6, bone: ['chest', 'arm+'] });
    for (let i = 0; i < 4; i++)
      c.spark(1, 'spell' + '+-'[side > 0 ? 0 : 1], [side * 0.62, 0.72, 0.2], 0.2, 0x5fd8ff, {
        rise: 0.4,
        rate: 1.3,
        seed: i * 3 + side,
      });
    c.spark(0, 'spell' + '+-'[side > 0 ? 0 : 1], [side * 0.62, 0.74, 0.2], 0.62, 0x2f9fe0);
    c.spark(0, 'hand' + '+-'[side > 0 ? 0 : 1], [side * 0.66, 0.8, 0.16], 0.36, 0x1b5f96);
  });
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + 0.4,
      [sx, cz] = [Math.sin(a), Math.cos(a)];
    c.veil(
      (u, v) => [
        sx * (0.3 + 0.22 * v) + cz * u * 0.13,
        0.95 - 0.95 * v,
        cz * (0.28 + 0.2 * v) - 0.22 * v * v - sx * u * 0.13,
      ],
      ['hips', 'skirt', 'hem'],
      0x58b8ff,
      { seed: i, sway: 0.16, nv: 7 },
    );
  }
  for (let i = 0; i < 9; i++)
    c.spark(
      2,
      'hem',
      [Math.sin(i * 2.4) * 0.34, 0.35 + 0.2 * hash(i), Math.cos(i * 2.4) * 0.32 - 0.1],
      0.4,
      0x5aa6ee,
      { rise: -0.4, rate: 0.28, seed: i + 9 },
    );
  for (let i = 0; i < 8; i++)
    c.spark(
      4,
      'chest',
      [Math.sin(i * 2.4) * 0.55, 1.1 + hash(i) * 0.7, Math.cos(i * 2.4) * 0.45],
      0.035,
      0xbdf4ff,
      { rise: -0.8, rate: 0.3, seed: i + 31 },
    );
}
export const Wraith = effigy({
  height: 2.75,
  joints: {
    ...frame,
    'arm+': ['chest', 0.36, 1.76, -0.02],
    'fore+': ['arm+', 0.54, 1.42, -0.04],
    'hand+': ['fore+', 0.66, 1.08, 0.12],
    'arm-': ['chest', -0.36, 1.76, -0.02],
    'fore-': ['arm-', -0.54, 1.42, -0.04],
    'hand-': ['fore-', -0.66, 1.08, 0.12],
    skirt: ['hips', 0, 0.85, 0],
    hem: ['skirt', 0, 0.5, 0],
    'spell+': ['hand+', 0.62, 0.74, 0.2],
    'spell-': ['hand-', -0.62, 0.74, 0.2],
  },
  sculpt: frostWraith,
  act({ b, t, walk, cast, since, fall }) {
    const drift = Math.sin(t * 1.6),
      grasp = beat(since, [0.09, -0.6], [0.2, 1], [0.32, 0.9], [0.52, 0]);
    b.root.position.y = 0.2 + 0.09 * drift + 0.1 * cast;
    b.root.position.z = 0.25 * Math.max(0, grasp);
    b.root.rotation.x = 0.26 * walk;
    b.root.rotation.z = 0.04 * Math.sin(t * 1.1);
    b.chest.rotation.set(0.16 + 0.3 * grasp - 0.28 * cast, 0.08 * Math.sin(t * 0.9), 0);
    b.head.rotation.set(0.1 - 0.2 * walk + 0.12 * cast, 0.12 * Math.sin(t * 0.7), 0.08 * Math.sin(t * 1.2));
    b.jaw.rotation.x = 0.12 + 0.5 * cast + 0.5 * Math.max(0, grasp);
    b.skirt.rotation.set(0.14 + 0.35 * walk + 0.06 * Math.sin(t * 2.1), 0, 0.07 * Math.sin(t * 1.7));
    b.hem.rotation.set(
      0.24 + 0.45 * walk + 0.12 * Math.sin(t * 2.1 - 0.9),
      0,
      0.12 * Math.sin(t * 1.7 - 0.9),
    );
    for (const [side, s] of [
      ['+', 1],
      ['-', -1],
    ]) {
      const lag = Math.sin(t * 1.6 + s);
      b['arm' + side].rotation.set(
        -0.42 - 0.06 * lag - 1.2 * Math.max(0, grasp) + 0.5 * Math.min(0, grasp) - 1.5 * cast,
        0,
        s * (0.3 + 0.05 * lag + 0.45 * cast - 0.35 * Math.max(0, grasp)),
      );
      b['fore' + side].rotation.set(
        -0.75 - 0.08 * lag - 0.25 * cast + 0.45 * Math.max(0, grasp),
        0,
        -0.2 * s,
      );
      b['hand' + side].rotation.x = 0.35 + 0.16 * lag - 0.7 * cast - 0.5 * Math.max(0, grasp);
      b['spell' + side].scale.setScalar(Math.max(0.001, cast, grasp));
    }
    if (fall) {
      const k = ease(fall);
      // The robe empties and settles flat on the ground.
      b.root.position.y = mix(b.root.position.y, -0.72, k);
      b.hips.scale.set(1 + 0.15 * k, 1 - 0.62 * k, 1 + 0.15 * k);
      b.chest.rotation.x -= 0.5 * k;
      b.head.rotation.x -= 0.6 * k;
    }
  },
});

// The monarch. Taller than a doorway, built around an open ribcage where a cold hearth still burns.
function lichKing(c) {
  const iron = 0xb9bbdc,
    flame = 0x22b8ff;
  const wide = ['chest', 'arm+'];
  // Legs: stacked plate, flared knees and clawed sabatons.
  c.both((side) => {
    c.add(
      tube(
        [
          [0.25, 1.44, -0.02, 0.2, 0.22],
          [0.29, 1.15, 0.03, 0.18, 0.19],
          [0.3, 0.86, 0.05, 0.125, 0.13],
        ],
        { sides: 10, smooth: 2 },
      ),
      { side, tile: steel, c: 0x5d5f86, bone: ['hips', 'thigh+'] },
    );
    c.add(
      tube(
        [
          [0.3, 0.84, 0.03, 0.12, 0.13],
          [0.31, 0.6, -0.02, 0.15, 0.17],
          [0.31, 0.25, -0.03, 0.105, 0.115],
        ],
        { sides: 10, smooth: 2 },
      ),
      { side, tile: steel, c: 0x5d5f86, bone: ['thigh+', 'shin+'] },
    );
    const cuisse = (u, v) => {
      const a = 0.35 + u * 1.5,
        r = 0.225 - 0.03 * v;
      return [
        0.27 + 0.03 * v + Math.sin(a) * r,
        1.42 - 0.44 * v - 0.08 * (1 - u * u) * v,
        0.02 + Math.cos(a) * r * 1.05,
      ];
    };
    const greave = (u, v) => {
      const a = u * 2,
        r = 0.165 - 0.035 * v + 0.05 * (1 - v) ** 3;
      return [
        0.31 + Math.sin(a) * r,
        0.86 - 0.62 * v + 0.12 * (1 - Math.abs(u)) * (1 - v) ** 2,
        0.02 - 0.03 * v + Math.cos(a) * r * 1.12,
      ];
    };
    for (const [form, on] of [
      [cuisse, 'thigh+'],
      [greave, 'shin+'],
    ]) {
      c.add(shell(form, { nu: 10, nv: 6, thick: 0.02 }), { side, tile: plate, c: iron, bone: on });
      c.add(piping(form, 0.018, { nu: 10, nv: 6 }), { side, tile: gold, bone: on });
    }
    c.add(rock(21, [0.12, 0.15, 0.09], { cuts: 7, detail: 2 }), {
      side,
      tile: gold,
      tri: 2,
      bone: 'shin+',
      at: [0.31, 0.93, 0.2],
    });
    c.add(spike([0.31, 0.95, 0.24], [0.33, 1.12, 0.42], 0.055), { side, tile: bone, bone: 'shin+' });
    for (let i = 0; i < 4; i++) {
      const z = -0.1 + i * 0.12;
      const lame = (u, v) => [
        0.31 + Math.sin(u * 1.75) * (0.125 + 0.012 * i - 0.02 * (i === 3)),
        0.02 + Math.cos(u * 1.75) * (0.2 - 0.034 * i) + 0.03,
        z + v * 0.17 - 0.03 * u * u,
      ];
      c.add(shell(lame, { nu: 8, nv: 2, thick: 0.015 }), { side, tile: steel, c: 0x9496b8, bone: 'foot+' });
      c.add(piping(lame, 0.012, { nu: 8, hem: true }), { side, tile: gold, bone: 'foot+' });
    }
    for (let i = -1; i < 2; i++)
      c.add(spike([0.31 + i * 0.075, 0.07, 0.36], [0.31 + i * 0.1, 0.02, 0.6 - 0.04 * Math.abs(i)], 0.05), {
        side,
        tile: bone,
        bone: 'foot+',
      });
    // Tassets hang over the hips like the petals of a black flower.
    for (let i = 0; i < 3; i++) {
      const a = 0.55 + i * 0.82;
      const petal = (u, v) => {
        const r = 0.33 + 0.16 * v + 0.012 * i,
          w = (0.2 + 0.05 * v) * (v > 0.7 ? 1 - ((v - 0.7) / 0.3) ** 2 * 0.75 : 1);
        return [
          Math.sin(a) * r + Math.cos(a) * u * w,
          1.6 - 0.56 * v,
          Math.cos(a) * r * 0.86 - Math.sin(a) * u * w - 0.05 * u * u,
        ];
      };
      c.add(shell(petal, { nu: 6, nv: 7, thick: 0.022 }), { side, tile: plate, c: iron, bone: 'hips' });
      c.add(piping(petal, 0.018, { nu: 6, nv: 7 }), { side, tile: gold, bone: 'hips' });
    }
  });
  // Long war skirt behind the plates, and the crowned skull of a kingdom nobody remembers.
  robe(c, {
    top: 1.56,
    low: 0.2,
    flare: (v) => 0.3 + 0.24 * v,
    on: ['hips', 'skirt', 'hem'],
    tint: 0x54308f,
    folds: 9,
    points: 13,
    tatter: 0.42,
    open: 0.55,
    depth: 0.12,
  });
  const tabard = (u, v) => [
    u * (0.17 + 0.07 * v),
    1.52 - 1.12 * v + 0.2 * (Math.abs(u) - 1) * v ** 4 + 0.1 * v * rag(u, 5, 3),
    0.33 + 0.14 * v + 0.02 * Math.cos(u * 7) * v,
  ];
  const flutter = (p) => 0.045 * Math.max(0, 1.5 - p.y) ** 2;
  c.add(shell(tabard, { nu: 10, nv: 9 }), {
    tile: banner,
    bone: ['hips', 'skirt', 'hem'],
    soft: 0.3,
    sway: flutter,
  });
  c.add(
    piping((u, v) => tabard(u < 0 ? -1 : 1, v), 0.02, { nu: 1, nv: 9 }),
    { tile: gold, bone: ['hips', 'skirt', 'hem'], soft: 0.3, sway: flutter },
  );
  c.add(
    tube(
      Array.from({ length: 21 }, (_, i) => [
        Math.sin(i * 0.31416) * 0.36,
        1.58,
        Math.cos(i * 0.31416) * 0.3,
        0.035,
        0.085,
      ]),
      { sides: 6, ref: [0, 1, 0] },
    ),
    { tile: leather, bone: 'hips' },
  );
  c.add(
    tube(
      Array.from({ length: 21 }, (_, i) => [
        Math.sin(i * 0.31416) * 0.375,
        1.66,
        Math.cos(i * 0.31416) * 0.315,
        0.022,
      ]),
      { sides: 5, ref: [0, 1, 0] },
    ),
    { tile: gold, bone: 'hips' },
  );
  c.add(rock(8, [0.17, 0.16, 0.07], { cuts: 9, detail: 2 }), {
    tile: gold,
    tri: 2,
    bone: 'hips',
    at: [0, 1.57, 0.33],
  });
  skull(c, { at: [0, 1.6, 0.35], size: 0.44, bone: 'hips', jaw: null, tint: 0xffe2a8, teeth: false });
  // Ribs, and the hearth caged inside them.
  ribcage(c, { at: [0, 1.72, 0.0], size: 1.42, pairs: 5 });
  c.add(shard(3, 0.13, 0.42), { tile: ice, c: flame, glow: 1.7, bone: 'chest', at: [0, 1.86, 0.0] });
  c.add(shard(9, 0.08, 0.26), {
    tile: ice,
    c: flame,
    glow: 1.5,
    bone: 'chest',
    at: [0.09, 1.84, 0.03],
    turn: [0.2, 0, -0.5],
  });
  c.add(shard(14, 0.08, 0.24), {
    tile: ice,
    c: flame,
    glow: 1.5,
    bone: 'chest',
    at: [-0.09, 1.84, 0.03],
    turn: [0.2, 0, 0.5],
  });
  c.spark(0, 'chest', [0, 2.03, 0.02], 0.42, 0x135c8c);
  for (let i = 0; i < 6; i++)
    c.spark(1, 'chest', [(hash(i) - 0.5) * 0.2, 1.98, 0.1], 0.2, flame, {
      rise: 0.55,
      rate: 0.8,
      seed: i + 60,
    });
  c.both((side) => {
    // Two halves of a breastplate, forced apart by what grew between them.
    const breast = (u, v) => {
      const a = 1.2 + u * 0.88,
        r = mix(0.52, 0.4, v) + 0.05 * Math.sin(v * 3.1);
      return [Math.sin(a) * r, 2.42 - 0.72 * v - 0.12 * Math.cos(a) * v, Math.cos(a) * r * 0.86 + 0.02];
    };
    c.add(shell(breast, { nu: 9, nv: 7, thick: 0.035 }), { side, tile: plate, c: 0xffffff, bone: 'chest' });
    c.add(piping(breast, 0.028, { nu: 9, nv: 7 }), { side, tile: gold, bone: 'chest' });
    const back = (u, v) => {
      const a = 2.6 + u * 0.56,
        r = mix(0.5, 0.38, v);
      return [Math.sin(a) * r, 2.42 - 0.75 * v, Math.cos(a) * r * 0.8];
    };
    c.add(shell(back, { nu: 5, nv: 5 }), { side, tile: plate, c: iron, bone: 'chest' });
    // Arms: mail over bone, then flared gauntlets.
    c.add(
      tube(
        [
          [0.64, 2.4, -0.04, 0.15],
          [0.74, 2.12, -0.05, 0.135],
          [0.83, 1.84, -0.05, 0.105],
          [0.86, 1.6, 0, 0.1],
          [0.9, 1.36, 0.06, 0.075],
        ],
        { sides: 9, smooth: 2 },
      ),
      { side, tile: steel, c: 0x5d5f86, bone: ['arm+', 'fore+'] },
    );
    const gauntlet = (u, v) => {
      const a = Math.PI / 2 + u * 2.5,
        r = mix(0.2, 0.115, v) + 0.03 * (1 - v) ** 4;
      return [
        0.835 + 0.06 * v + Math.sin(a) * r,
        1.92 - 0.54 * v + 0.13 * (1 - Math.abs(u)) * (1 - v) ** 2,
        -0.03 + 0.09 * v + Math.cos(a) * r,
      ];
    };
    c.add(shell(gauntlet, { nu: 12, nv: 6, thick: 0.02 }), { side, tile: plate, c: iron, bone: 'fore+' });
    c.add(piping(gauntlet, 0.018, { nu: 12, nv: 6 }), { side, tile: gold, bone: 'fore+' });
    for (let i = 0; i < 3; i++)
      c.add(
        spike(
          [1.0 - i * 0.02, 1.82 - i * 0.16, -0.05 + i * 0.03],
          [1.24 - i * 0.05, 1.96 - i * 0.16, -0.12 + i * 0.03],
          0.05,
        ),
        { side, tile: bone, bone: 'fore+' },
      );
    talons(c, {
      side,
      bone: 'hand+',
      at: [0.9, 1.31, 0.09],
      size: 1.45,
      curl: side < 0 ? 0.92 : 0.3,
      nail: 0x2a2436,
    });
    pauldron(c, {
      side,
      bone: wide,
      at: [0.63, 2.46, -0.03],
      r: 0.47,
      lames: 4,
      tint: 0xffffff,
      tilt: -0.22,
      pipe: 0.026,
      flare: 0.16,
    });
    // A golden mask on each shoulder, horned like a crescent moon.
    skull(c, {
      at: [side * 0.86, 2.76, 0.16],
      size: 0.55,
      bone: side > 0 ? 'arm+' : 'arm-',
      jaw: null,
      tint: 0xffd98c,
      eye: flame,
      halo: 0.2,
      teeth: false,
    });
    for (const [z, h, w] of [
      [0.14, 0.62, 0.075],
      [-0.12, 0.8, 0.085],
      [-0.34, 0.56, 0.07],
    ])
      c.add(
        tube(
          [
            [0.86, 2.76, z, w],
            [1.1, 2.86, z * 1.25, w * 0.95],
            [1.27, 2.86 + h * 0.5, z * 1.4, w * 0.66],
            [1.18, 2.86 + h, z * 1.3, 0],
          ],
          { sides: 7, smooth: 3 },
        ),
        { side, tile: bone, c: 0xcbb79c, bone: wide },
      );
    // Tall wing collar behind the skull.
    const collar = (u, v) => {
      const a = 2.35 + u * 0.72,
        r = 0.3 + 0.2 * (1 - v);
      return [
        Math.sin(a) * r,
        2.42 + 0.62 * (1 - v) * (0.72 + 0.28 * Math.cos(u * 6.2)),
        Math.cos(a) * r * 0.9 - 0.06,
      ];
    };
    c.add(shell(collar, { nu: 8, nv: 4, thick: 0.024 }), { side, tile: plate, c: iron, bone: 'chest' });
    c.add(piping(collar, 0.02, { nu: 8, nv: 4 }), { side, tile: gold, bone: 'chest' });
  });
  c.add(
    tube(
      [
        [0, 2.36, -0.14, 0.075],
        [0, 2.62, -0.04, 0.08],
      ],
      { sides: 7 },
    ),
    { tile: bone, bone: ['chest', 'head'] },
  );
  // Ruff of winter fur over the shoulders, then the cape.
  for (let i = 0; i < 44; i++) {
    const ring = i % 2,
      a = Math.PI + ((i / 43) * 2 - 1) * 2.35 + 0.09 * (hash(i + 7) - 0.5),
      r = 0.36 + 0.17 * ring + 0.05 * hash(i + 3),
      [s, k] = [Math.sin(a), Math.cos(a)],
      len = 0.28 + 0.26 * hash(i);
    c.add(
      tube(
        [
          [s * r * 1.15, 2.5 - ring * 0.08, k * r * 0.86 - 0.03, 0.1, 0.055, 0.45],
          [s * (r + 0.13) * 1.15, 2.49 - ring * 0.1, k * (r + 0.13) * 0.86 - 0.03, 0.12, 0.06, 1],
          [
            s * (r + 0.2) * 1.15,
            2.44 - ring * 0.08 - len * 0.62,
            k * (r + 0.2) * 0.86 - 0.04,
            0.075,
            0.035,
            1.05,
          ],
          [s * (r + 0.16) * 1.15, 2.42 - ring * 0.08 - len, k * (r + 0.16) * 0.86 - 0.05, 0, 0, 1.3],
        ],
        { sides: 6, smooth: 1, ref: [s, 0.2, k] },
      ),
      { tile: fur, c: i % 3 ? 0xe6e2f2 : 0xb7b0cf, bone: 'chest', uv: [0.7, 2.2] },
    );
  }
  const cape = (u, v) => {
    const w = 0.5 + 0.62 * v ** 0.8,
      fold = 0.075 * v * Math.cos(u * 13);
    return [
      -u * w,
      2.42 - 2.3 * v + 0.42 * v ** 3 * rag(u, 9, 4),
      -0.36 - 0.42 * v - 0.12 * Math.cos(u * 1.5) * (0.4 + v) + fold,
    ];
  };
  const billow = (p) => 0.06 * Math.max(0, (2.3 - p.y) / 2) ** 2;
  const capeBones = ['chest', 'cape', 'train'];
  c.add(shell(cape, { nu: 30, nv: 13 }), {
    tile: banner,
    c: 0xf0e4ff,
    bone: capeBones,
    soft: 0.45,
    sway: billow,
  });
  c.both((side) =>
    c.add(
      piping((u, v) => cape(side * (0.985 + 0.015 * u), v), 0.026, { nu: 1, nv: 13 }),
      { tile: gold, bone: capeBones, soft: 0.45, sway: billow },
    ),
  );
  // The head: a long-dead face, white hair and a crown like a cathedral on fire.
  skull(c, { at: [0, 2.92, 0.06], size: 1.18, eye: flame, halo: 0.2, glow: 2.4, fine: 0.036 });
  for (let i = 0; i < 13; i++) {
    const a = Math.PI + (i - 6) * 0.29,
      [s, k] = [Math.sin(a), Math.cos(a)];
    c.add(
      tube(
        [
          [s * 0.2, 3.02, k * 0.22 + 0.02, 0.055, 0.03],
          [s * 0.3, 2.86, k * 0.3, 0.06, 0.03],
          [s * 0.36, 2.5, k * 0.36 + 0.03, 0.05, 0.022],
          [s * 0.34 + 0.05 * Math.sin(i * 3), 2.12 + 0.13 * hash(i), k * 0.42 + 0.05, 0, 0],
        ],
        { sides: 5, smooth: 2, ref: [s, 0, k] },
      ),
      { tile: fur, c: 0xe4ecff, bone: ['head'], uv: [0.6, 1.6], sway: (p) => 0.02 * Math.max(0, 2.9 - p.y) },
    );
  }
  const band = Array.from({ length: 21 }, (_, i) => [
    Math.sin(i * 0.31416) * 0.275,
    3.09 + 0.05 * Math.cos(i * 0.31416),
    Math.cos(i * 0.31416) * 0.315 + 0.02,
    0.03,
    0.075,
  ]);
  c.add(tube(band, { sides: 6, ref: [0, 1, 0] }), { tile: gold, bone: 'head' });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2,
      [s, k] = [Math.sin(a), Math.cos(a)],
      tall = i % 2 ? 0.36 : i === 0 ? 0.98 : 0.72 - 0.16 * (k < -0.4),
      y = 3.12 + 0.05 * k,
      r = i % 2 ? 0.045 : 0.066;
    const p = (up, out, w) => [s * (0.275 + out), y + up * tall, k * (0.315 + out) + 0.02, w, w];
    // Each spire has a flared base, a collar and a needle.
    c.add(
      tube(
        [
          p(0, 0, r * 1.3),
          p(0.18, 0.015, r * 0.85),
          p(0.4, 0.035, r * 0.75),
          p(0.44, 0.038, r * 1.35),
          p(0.5, 0.042, r * 1.2),
          p(0.62, 0.06, r * 0.6),
          p(1, 0.12, 0),
        ],
        { sides: 6 },
      ),
      { tile: gold, bone: 'head' },
    );
    if (i % 2 === 0) {
      c.add(bead(0.04), {
        tile: ice,
        c: flame,
        glow: 1.6,
        bone: 'head',
        at: [s * 0.31, y + 0.01, k * 0.35 + 0.02],
      });
      c.spark(1, 'head', [s * 0.2, y + 0.12, k * 0.23], 0.2, flame, { rise: 0.6, rate: 0.75, seed: i + 80 });
      c.spark(1, 'head', [s * 0.1, y + 0.12, k * 0.1], 0.26, flame, { rise: 0.75, rate: 0.7, seed: i + 95 });
    }
  }
  c.spark(0, 'head', [0, 3.4, 0], 0.85, 0x17608f);
  // Greatsword: a slab of black iron lettered in cold fire, winged guard, skull pommel.
  const [x, y, z] = [-0.86, 1.13, 0.16];
  const sword = { bone: 'hand-', at: [x, y, z] };
  const edge = (u, v) => {
    const barb = v > 0.06 && v < 0.2 ? 0.55 * (1 - Math.abs((v - 0.13) / 0.07)) : 0,
      tip = v > 0.84 ? 1 - ((v - 0.84) / 0.16) ** 1.4 : 1;
    return [
      0.05 * (1 - u * u) * (0.3 + 0.7 * tip) + 0.003,
      u * 0.21 * (1 + barb + 0.12 * Math.sin(v * 9)) * tip,
      0.26 + v * 2.15,
    ];
  };
  for (const s of [1, -1]) c.add(shell(edge, { nu: 6, nv: 24 }), { ...sword, tile: rune, size: [-s, 1, 1] });
  c.add(
    tube(
      [
        [0, 0, -0.42, 0.034],
        [0, 0, -0.3, 0.042],
        [0, 0, 0.2, 0.038],
      ],
      { sides: 7, ref: [0, 1, 0] },
    ),
    { ...sword, tile: leather },
  );
  c.both((s) => {
    c.add(
      tube(
        [
          [0, 0, 0.2, 0.06, 0.07],
          [0, s * 0.18, 0.2, 0.05, 0.062],
          [0, s * 0.36, 0.3, 0.036, 0.05],
          [0, s * 0.42, 0.5, 0, 0],
        ],
        { sides: 6, smooth: 2, ref: [1, 0, 0] },
      ),
      { ...sword, tile: gold },
    );
    c.add(
      tube(
        [
          [0, s * 0.1, 0.22, 0.03],
          [0, s * 0.24, 0.36, 0.028],
          [0, s * 0.23, 0.56, 0],
        ],
        { sides: 5, smooth: 2, ref: [1, 0, 0] },
      ),
      { ...sword, tile: gold },
    );
  });
  c.add(bead(0.075), { ...sword, at: [x, y, z + 0.24], tile: ice, c: flame, glow: 1.6 });
  skull(c, { at: [x, y, z - 0.5], size: 0.36, bone: 'hand-', jaw: null, tint: 0xffd98c, teeth: false });
  for (let i = 0; i < 7; i++)
    c.spark(2, 'hand-', [x, y, z + 0.5 + i * 0.28], 0.28, 0x2f9fd8, {
      rise: -0.35,
      rate: 0.35,
      seed: i + 120,
    });
  c.spark(0, 'hand-', [x, y, z + 0.24], 0.4, 0x1f8fc8);
  // Crownfire gathers in the free hand.
  for (let i = 0; i < 6; i++)
    c.spark(1, 'spell', [0.86 + (hash(i) - 0.5) * 0.18, 1.0, 0.2], 0.26, flame, {
      rise: 0.6,
      rate: 1.3,
      seed: i + 140,
    });
  c.spark(0, 'spell', [0.86, 1.05, 0.2], 0.7, 0x2f9fd8);
  for (let i = 0; i < 9; i++)
    c.spark(2, 'root', [Math.sin(i * 2.4) * 0.7, 0.12, Math.cos(i * 2.4) * 0.6 - 0.2], 0.6, 0x3a6cc0, {
      rise: 0.14,
      rate: 0.2,
      seed: i + 170,
    });
}
export const LichKing = effigy({
  height: 4.05,
  // The Hollow King burns grave-green, the Pale King a colder blue.
  accent: (tint) => (tint === undefined ? 0x2ff0b0 : 0x45b8ff),
  finish: { ground: 0.66 },
  joints: {
    root: [null, 0, 0, 0],
    hips: ['root', 0, 1.5, 0],
    chest: ['hips', 0, 1.76, -0.02],
    head: ['chest', 0, 2.62, 0],
    jaw: ['head', 0, 2.84, 0.06],
    'arm+': ['chest', 0.64, 2.42, -0.04],
    'fore+': ['arm+', 0.83, 1.86, -0.05],
    'hand+': ['fore+', 0.9, 1.34, 0.08],
    'arm-': ['chest', -0.64, 2.42, -0.04],
    'fore-': ['arm-', -0.83, 1.86, -0.05],
    'hand-': ['fore-', -0.9, 1.34, 0.08],
    'thigh+': ['hips', 0.26, 1.44, 0],
    'shin+': ['thigh+', 0.3, 0.86, 0.04],
    'foot+': ['shin+', 0.31, 0.18, -0.02],
    'thigh-': ['hips', -0.26, 1.44, 0],
    'shin-': ['thigh-', -0.3, 0.86, 0.04],
    'foot-': ['shin-', -0.31, 0.18, -0.02],
    skirt: ['hips', 0, 1.05, 0],
    hem: ['skirt', 0, 0.6, 0],
    cape: ['chest', 0, 1.7, -0.5],
    train: ['cape', 0, 0.95, -0.65],
    spell: ['hand+', 0.86, 1.02, 0.2],
  },
  sculpt: lichKing,
  act({ b, t, walk, cast, since, fall, still }) {
    const g = stride(b, t, walk, { pace: 6.2, long: 0.46 }),
      breath = Math.sin(t * 1.35);
    const lift = beat(since, [0.13, 1], [0.24, 0], [0.5, 0]),
      sweep = beat(since - 0.1, [0.13, 1], [0.25, 0.9], [0.46, 0]);
    b.root.position.y = 0.045 * Math.abs(Math.cos(g)) * walk;
    b.hips.rotation.y = 0.1 * Math.sin(g) * walk - 0.18 * lift + 0.28 * sweep;
    b.chest.rotation.set(
      0.05 + 0.018 * breath + 0.06 * walk - 0.2 * lift + 0.32 * sweep - 0.16 * cast,
      0.12 * still - 0.12 * Math.sin(g) * walk - 0.35 * lift + 0.45 * sweep,
      0.012 * breath,
    );
    b.head.rotation.set(
      0.06 - 0.02 * breath + 0.1 * cast - 0.15 * sweep,
      -0.12 * still + 0.12 * Math.sin(t * 0.5) * still,
      0.04 * Math.sin(t * 0.8),
    );
    b.jaw.rotation.x = 0.05 + 0.35 * cast * (0.8 + 0.2 * Math.sin(t * 11)) + 0.45 * sweep;
    b['thigh+'].rotation.x -= 0.14 * still;
    b['shin+'].rotation.x += 0.12 * still;
    b['thigh+'].rotation.z += 0.12;
    b['thigh-'].rotation.z -= 0.12;
    // The sword rests low and outward, climbs overhead, then falls through the target.
    b['arm-'].rotation.set(
      -0.2 + 0.14 * Math.sin(g) * walk - 2.5 * lift - 1.0 * sweep - 0.35 * cast,
      -0.15 + 0.5 * sweep,
      -0.34 - 0.25 * lift,
    );
    b['fore-'].rotation.set(-0.45 - 0.02 * breath - 0.5 * lift + 0.25 * sweep, 0, 0.1);
    b['hand-'].rotation.set(
      0.98 - 0.9 * lift - 0.1 * sweep - 0.1 * walk,
      0.35 * still,
      1.05 * (1 - Math.max(lift, sweep)),
    );
    b['arm+'].rotation.set(
      -0.1 - 0.2 * Math.sin(g) * walk - 1.35 * cast - 0.2 * sweep,
      0,
      0.4 + 0.02 * breath + 0.12 * cast,
    );
    b['fore+'].rotation.set(-0.62 - 0.03 * breath - 0.45 * cast, 0, -0.35);
    b['hand+'].rotation.set(0.1 - 0.9 * cast, 0, 0.05 * Math.sin(t * 1.9));
    b.spell.scale.setScalar(Math.max(0.001, cast));
    b.skirt.rotation.x = 0.1 * walk;
    b.hem.rotation.set(0.12 * walk + 0.03 * breath, 0, 0.05 * Math.sin(g) * walk);
    b.cape.rotation.set(
      0.05 + 0.03 * Math.sin(t * 1.2) + 0.24 * walk - 0.1 * sweep,
      0,
      0.02 * Math.sin(t * 0.9) + 0.03 * Math.sin(g) * walk,
    );
    b.train.rotation.set(
      0.06 * Math.sin(t * 1.2 - 0.8) + 0.2 * walk + 0.2 * sweep,
      0,
      0.04 * Math.sin(t * 0.9 - 0.8),
    );
    if (fall) {
      // A king kneels before he burns.
      const k = ease(fall / 0.55),
        end = ease((fall - 0.45) / 0.55);
      b.root.position.y -= 0.74 * k + 0.4 * end;
      b['thigh+'].rotation.x -= 1.35 * k;
      b['shin+'].rotation.x += 1.4 * k;
      b['thigh-'].rotation.x += 0.3 * k;
      b['shin-'].rotation.x += 1.5 * k;
      b.chest.rotation.x += 0.45 * k + 0.3 * end;
      b.head.rotation.x += 0.4 * k;
      b['arm-'].rotation.x -= 0.4 * k;
      b['arm+'].rotation.x += 0.2 * k;
      b.cape.rotation.x += 0.3 * k;
    }
  },
});
