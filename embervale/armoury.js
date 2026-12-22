import { bones, brace } from './attire.js';
import { cell, paint } from './wardrobe.js';
import { blade, cord, curve, mirror, mix, plaque, weave, within } from './tailor.js';
import { pauldron } from './pauldrons.js';
import { ring } from './portraits.js';

// Weapons and shields, and the hands and shoulders that carry them.
const { sin, cos, PI, abs, max } = Math;
const gold = 0xefad40,
  glow = paint('glow'),
  forge = paint('forge'),
  cloth = paint('cloth');
const made = new Map();
const keep = (key, make) => {
  if (!made.has(key)) made.set(key, make());
  return made.get(key);
};
const gem = (w, h, d) =>
  plaque(
    [
      [0, h],
      [w, 0],
      [0, -h],
      [-w, 0],
    ],
    d,
    { bevel: 0.45 },
  );
// Shoulder guards ride on the collarbone and lean a little with the arm.
export function shoulders(p, kit, pins) {
  const { race, look, style, metal, plate, weave } = kit,
    greens = style === 'leather' ? [0x37431f, 0x4b5628, 0x5f6a30] : [0x1d4422, 0x2b5a2c, 0x437236],
    leafy = look ? [metal, metal, metal] : greens;
  const roles = {
    metal: [metal, plate],
    // Leather and cloth are bordered with the same forged metal as plate.
    brim: [gold, kit.brim],
    gild: [gold, kit.gild],
    moss: [leafy[0], plate],
    fern: [leafy[1], plate],
    shoot: [leafy[2], plate],
    steel: [look ? metal : 0x8f97a8, plate],
    ivory: [0xcbbf9f, plate],
    dyed: [kit.cloth, weave],
    accent: [kit.accent, weave],
    rags: [look ? kit.accent : 0x74211e, cloth],
    down: [0xcdbd9c, cloth],
    bone: [0xe2cda2, cloth],
    fur: [kit.fur, cloth],
    forge: [0xc9ccd6, forge],
    jewel: [kit.jewel, glow],
    lining: [style === 'robe' ? kit.cloth : kit.accent, cloth],
    ...kit.house.roles?.(kit),
  };
  for (const k of [0, 1]) {
    // One lopsided guard is all a bandit owns.
    if (look === 'bandit' && k) continue;
    p.pin([bones.clavicle[k], 0.62, bones.arm[k], 0.38]);
    for (const [g, role] of pauldron(kit, k)) {
      const [color, tile] = roles[role];
      p(k ? g : reflect(g), color, ...pins[bones.arm[k]], 1, 1, 1, 0, 0, 0, tile);
    }
  }
}
const twins = new WeakMap();
export const reflect = (g) => {
  if (!twins.has(g)) twins.set(g, mirror(g));
  return twins.get(g);
};

// ——— Weapons ———
const wood = (path, r, options) => cord(path, r, { sides: 7, region: cell('leather'), ...options });
const shaft = (from, to, r) =>
  wood(
    [
      [0, from, 0],
      [0, (from + to) / 2, 0],
      [0, to, 0],
    ],
    r,
  );
const collar = (y, r, tall = 0.03) => ring([0, y, 0], [0, 1, 0], r, tall);
// The profile of an axe head, seen from the side with its edge toward +x.
const axe = (reach, tall) => {
  const edge = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6 - 0.5;
    return [reach * (1 - 0.55 * t * t), tall * t * (1 + 0.1 * (t < 0))];
  });
  const back = [
    [reach * 0.62, tall * 0.34],
    [reach * 0.2, tall * 0.16],
    [0, tall * 0.17],
    [0, -tall * 0.17],
    [reach * 0.2, -tall * 0.17],
    [reach * 0.58, -tall * 0.4],
  ];
  return [...edge, ...back];
};
// A flat plate with a thickness that thins toward its outline, seen from both sides.
const slabOf = (outline, deep, options) => {
  const front = plaque(outline, deep, options);
  return [front, plaque(outline.map(([x, y]) => [-x, y]), deep, options).rotateY(PI)];
};
export const arsenal = {
  sword: (rank) => ({
    steel: [
      blade([
        [1.32, 0, 0],
        [1.14, 0.09, 0.014],
        [0.9, 0.106, 0.02],
        [0.5, 0.09, 0.023],
        [0.28, 0.094, 0.025],
        [0.2, 0.124, 0.024],
        [0.13, 0.064, 0.024],
      ]),
    ],
    bright: [
      blade([
        [1.08, 0, 0.012],
        [0.98, 0.02, 0.0245],
        [0.3, 0.025, 0.031],
        [0.18, 0.014, 0.028],
      ]),
    ],
    gold: [
      cord(
        curve(
          [
            [0, 0.17 + 0.03 * rank, -0.24 - 0.02 * rank],
            [0, 0.11, -0.17],
            [0, 0.095, 0],
            [0, 0.11, 0.17],
            [0, 0.17 + 0.03 * rank, 0.24 + 0.02 * rank],
          ],
          3,
        ),
        (t) => [0.036 * (1 - 1.1 * abs(t - 0.5)) + 0.006, 0.03 * (1 - 1.2 * abs(t - 0.5)) + 0.006],
        { sides: 6, up: [1, 0, 0] },
      ),
      collar(0.1, 0.045, 0.045),
      ...slabOf(
        [
          [0, 0.05],
          [0.045, 0.02],
          [0.045, -0.02],
          [0, -0.05],
          [-0.045, -0.02],
          [-0.045, 0.02],
        ],
        0.026,
      ).map((g) => g.rotateY(PI / 2).translate(0, -0.16, 0)),
    ],
    grip: [shaft(-0.13, 0.09, 0.022)],
    gem: [
      gem(0.026, 0.034, 0.052).rotateY(PI / 2).translate(-0.0, 0.1, 0),
      gem(0.026, 0.034, 0.052).rotateY(-PI / 2).translate(0, 0.1, 0),
    ],
  }),
  axe: (rank, heads) => {
    const sides = heads > 1 ? [0, PI] : [0];
    return {
      steel: [
        ...sides.flatMap((turn) =>
          slabOf(axe(0.38, 0.68), 0.04, { bevel: 0.2 }).map((g) =>
            g.rotateY(-PI / 2 + turn).translate(0, 0.72, 0),
          ),
        ),
        ...(heads > 1
          ? []
          : [
              cord(
                [
                  [0, 0.72, -0.02],
                  [0, 0.73, -0.14],
                  [0, 0.7, -0.25],
                ],
                (t) => 0.045 * (1 - t) + 0.001,
                { sides: 5 },
              ),
            ]),
        cord(
          [
            [0, 0.9, 0],
            [0, 1.0, 0],
            [0, 1.12, 0],
          ],
          (t) => 0.034 * (1 - t) + 0.001,
          { sides: 5 },
        ),
      ],
      bright: [],
      gold: [
        collar(0.86, 0.045, 0.028),
        collar(0.56, 0.045, 0.028),
        collar(0.2, 0.034, 0.02),
        collar(-0.42, 0.038, 0.04),
        ...sides.flatMap((turn) =>
          slabOf(
            [
              [0, 0.1],
              [0.15, 0.06],
              [0.19, 0],
              [0.15, -0.06],
              [0, -0.1],
            ],
            0.046,
          ).map((g) => g.rotateY(-PI / 2 + turn).translate(0, 0.72, 0)),
        ),
      ],
      grip: [shaft(-0.46, 0.92, 0.026)],
      gem: [0, PI].map((turn) => gem(0.032, 0.05, 0.058).rotateY(PI / 2 + turn).translate(0, 0.72, 0)),
    };
  },
  bow: (rank) => {
    const arm = [
      [0, 0.1, 0.0],
      [0, 0.24, 0.055],
      [0, 0.46, 0.05],
      [0, 0.68, -0.06],
      [0, 0.84, -0.2],
      [0, 0.94, -0.22],
      [0, 0.99, -0.16],
    ];
    const flip = (path) => path.map(([x, y, z]) => [x, -y, z]);
    const limb = (path) =>
      cord(curve(path, 3), (t) => [0.02 + 0.026 * sin(PI * (0.1 + 0.6 * t)), 0.024 * (1 - 0.62 * t)], {
        sides: 6,
        up: [1, 0, 0],
        region: cell('leather'),
      });
    const leaves = [
      [
        [0, 0.2, 0.05],
        [0, 0.34, 0.13],
        [0, 0.48, 0.13],
        [0, 0.62, 0.1],
      ],
      [
        [0, 0.52, 0.02],
        [0, 0.66, 0.05],
        [0, 0.78, 0.0],
        [0, 0.9, -0.05],
      ],
    ].slice(0, rank > 1 ? 2 : 1);
    return {
      wood: [limb(arm), limb(flip(arm))],
      gold: [
        ...leaves.flatMap((path) => [path, flip(path)]).map((path) =>
          cord(curve(path, 2), (t) => [0.036 * sin(PI * (0.12 + 0.88 * t)) + 0.001, 0.01], {
            sides: 4,
            up: [1, 0, 0],
          }),
        ),
        collar(0.12, 0.04, 0.026),
        collar(-0.12, 0.04, 0.026),
      ],
      grip: [shaft(-0.12, 0.12, 0.028)],
      bright: [],
      string: [
        cord(
          [
            [0, 0.97, -0.17],
            [0, 0, -brace],
            [0, -0.97, -0.17],
          ],
          0.006,
          { sides: 3, caps: false, region: cell('hair') },
        ),
      ],
      gem: [0.17, -0.17].map((y) => gem(0.024, 0.04, 0.03).translate(0, y, 0.02)),
      // An arrow of unit length, laid from the string toward the target.
      arrow: [
        cord(
          [
            [0, 0, 0],
            [0, 0, 0.94],
          ],
          0.012,
          { sides: 4, up: [0, 1, 0], region: cell('hair') },
        ),
        ...[0, PI / 2].map((turn) =>
          cord(
            [0.03, 0.07, 0.16, 0.2].map((z) => [0, 0, z]),
            (t) => [0.03 * sin(PI * (0.15 + 0.7 * t)), 0.003],
            { sides: 4, up: [sin(turn), cos(turn), 0] },
          ),
        ),
      ],
      point: [
        cord(
          [
            [0, 0, 0.92],
            [0, 0, 0.95],
            [0, 0, 1.03],
          ],
          (t) => [0.026 * (1 - t) + 0.002, 0.008],
          { sides: 4, up: [0, 1, 0] },
        ),
      ],
    };
  },
  staff: (rank) => ({
    gold: [
      ...[-0.66, -0.12, 0.2, 0.92].map((y) => collar(y, 0.036, 0.026)),
      collar(1.12, 0.055, 0.035),
      ...Array.from({ length: rank > 1 ? 4 : 3 }, (_, i) => {
        const turn = (i / (rank > 1 ? 4 : 3)) * 2 * PI;
        const path = [
          [0.03, 1.12],
          [0.15, 1.18],
          [0.2, 1.36],
          [0.14, 1.54],
          [0.06, 1.62],
        ].map(([r, y]) => [r * sin(turn), y, r * cos(turn)]);
        return cord(curve(path, 2), (t) => [0.03 * (1 - 0.86 * t), 0.02 * (1 - 0.8 * t)], {
          sides: 5,
          up: [cos(turn), 0, -sin(turn)],
        });
      }),
    ],
    wood: [
      cord(
        curve(
          [
            [0, -0.95, 0],
            [0.012, -0.4, 0],
            [-0.008, 0.3, 0.008],
            [0.006, 0.8, -0.006],
            [0, 1.14, 0],
          ],
          3,
        ),
        (t) => 0.024 + 0.008 * t,
        { sides: 7, region: cell('leather') },
      ),
    ],
    grip: [],
    bright: [],
    gem: [
      blade([
        [1.62, 0, 0],
        [1.46, 0.075, 0.075],
        [1.3, 0.07, 0.07],
        [1.14, 0, 0],
      ]),
      ...(rank > 1
        ? [0, 2.1, 4.2].map((turn) =>
            gem(0.022, 0.05, 0.022).translate(0.22 * sin(turn), 1.72, 0.22 * cos(turn)),
          )
        : []),
    ],
  }),
  mace: (rank) => ({
    gold: [
      ...[-0.3, 0.1, 0.5].map((y) => collar(y, 0.036, 0.024)),
      cord(
        [
          [0, 0.52, 0],
          [0, 0.6, 0],
          [0, 0.78, 0],
          [0, 0.88, 0],
        ],
        (t) => 0.05 + 0.062 * sin(PI * t),
        { sides: 8 },
      ),
      ...Array.from({ length: 6 }, (_, i) =>
        slabOf(
          [
            [0.02, 0.18],
            [0.12, 0.12 + 0.02 * rank],
            [0.185 + 0.012 * rank, 0.02],
            [0.13, -0.1],
            [0.02, -0.16],
          ],
          0.017,
        ).map((g) => g.rotateY((i * PI) / 3).translate(0, 0.7, 0)),
      ).flat(),
      cord(
        [
          [0, 0.86, 0],
          [0, 0.94, 0],
          [0, 1.06, 0],
        ],
        (t) => 0.045 * (1 - t) + 0.001,
        { sides: 6 },
      ),
      ...slabOf(
        [
          [0, 0.045],
          [0.038, 0],
          [0, -0.045],
          [-0.038, 0],
        ],
        0.03,
      ).map((g) => g.translate(0, -0.36, 0)),
    ],
    wood: [shaft(-0.34, 0.56, 0.025)],
    grip: [],
    bright: [],
    gem: Array.from({ length: 6 }, (_, i) =>
      gem(0.028, 0.046, 0.04).rotateX(-0.1).translate(0, 0.71, 0.085).rotateY(((i + 0.5) * PI) / 3),
    ),
  }),
};
export const heater = (n = 7) => {
  const right = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return [0.33 * (t < 0.4 ? 1 - 0.1 * t : cos(((t - 0.4) / 0.6) * 1.57) ** 0.7 * 0.96), 0.44 - 0.98 * t];
  });
  return [[0, 0.5], ...right, ...right.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
};
// Elven shields are cut like a broad leaf.
export const almond = (n = 7) => {
  const right = Array.from({ length: n }, (_, i) => {
    const t = (i + 0.7) / (n + 0.2);
    return [0.31 * sin(PI * t ** 0.8) ** 0.72, 0.52 - 1.12 * t];
  });
  return [[0, 0.62], ...right, [0, -0.64], ...right.reverse().map(([x, y]) => [-x, y])];
};
export const disc = (r, n = 16) =>
  Array.from({ length: n }, (_, i) => [r * cos((i / n) * 2 * PI), r * sin((i / n) * 2 * PI)]);
// The face of a shield bows outward, with its paint laid flat across it. The back is bare wood.
export const board = (outline, bow, region, back) => {
  const ring = back ? outline : [...outline].reverse(),
    n = ring.length;
  const [wide, tall] = [0, 1].map((k) => max(...outline.map((q) => abs(q[k]))));
  return weave(back ? 2 : 4, n, (v, u, r, c) => {
    const [x, y] = ring[(n - (c % n)) % n];
    const paint = [0.5 + (x * v) / wide / 2, 0.5 - (y * v) / tall / 2];
    return {
      p: [x * v, y * v, bow * (1 - v * v) - back * 0.03],
      t: within(region, ...paint),
      s: back ? 0.6 : 1,
    };
  });
};
const shields = {
  heater: (rank, leaf) => {
    const outline = leaf ? almond() : heater(),
      edge = curve(outline.map(([x, y]) => [x, y, 0.004]), 1, true);
    return {
      face: [board(outline, 0.1, cell(leaf ? 'shield-leaf' : 'shield-heater'), 0)],
      back: [board(outline, 0.1, cell('leather'), 1)],
      gold: [
        cord(edge, [0.026, 0.024], { sides: 5, up: [0, 0, 1], closed: true }),
        gem(0.075, 0.1, 0.05).translate(0, 0.06, 0.09),
        ...(rank > 1 && !leaf
          ? [-1, 1].map((x) =>
              cord(
                curve(
                  [
                    [x * 0.3, 0.42, 0.01],
                    [x * 0.36, 0.5, 0.02],
                    [x * 0.42, 0.62, 0],
                  ],
                  2,
                ),
                (t) => 0.034 * (1 - 0.95 * t),
                { sides: 5 },
              ),
            )
          : []),
      ],
      steel: [],
      gem: [gem(0.045, 0.062, 0.05).translate(0, 0.06, 0.118)],
    };
  },
  round: (rank) => {
    const outline = disc(0.4);
    return {
      face: [board(outline, 0.1, cell('shield-round'), 0)],
      back: [board(outline, 0.1, cell('leather'), 1)],
      steel: [
        cord(outline.map(([x, y]) => [x, y, 0.004]), [0.034, 0.026], {
          sides: 5,
          up: [0, 0, 1],
          closed: true,
        }),
        ...Array.from({ length: 6 }, (_, i) => i * (PI / 3)).map((turn) =>
          cord(
            [
              [0.37 * cos(turn), 0.37 * sin(turn), 0.02],
              [0.43 * cos(turn), 0.43 * sin(turn), 0.05],
              [0.49 * cos(turn), 0.49 * sin(turn), 0.06],
            ],
            (t) => 0.034 * (1 - 0.95 * t),
            { sides: 4 },
          ),
        ),
      ],
      gold: [
        cord(
          [
            [0, 0, 0.07],
            [0, 0, 0.1],
            [0, 0, 0.14],
            [0, 0, 0.165],
            [0, 0, 0.172],
          ],
          (t) => 0.13 * Math.sqrt(1 - 0.98 * t * t),
          { sides: 8, up: [0, 1, 0] },
        ),
      ],
      gem: rank > 1 ? [gem(0.04, 0.04, 0.03).translate(0, 0, 0.17)] : [],
    };
  },
};
export function arms(p, kit, pins) {
  const { a, race, job, look, jewel, gild } = kit,
    rank = kit.grade[4],
    big = [1, 0.96, 1.18, 0.95][race] * (a.woman ? 0.95 : 1) * (1 + rank * 0.03);
  const grip = pins[bones.grip[0]];
  const savage = job === 0 && (race >= 2 || look === 'raider' || look === 'warlord');
  const kind = savage ? 'axe' : ['sword', 'bow', 'staff', 'mace'][job];
  // A people's heroes may carry arms of their own, which name roles from their race file.
  const own = kit.hero && kit.house.arms?.[kind];
  const parts = keep([kind, rank, look === 'raider', own && race].join(), () =>
    own ? own(rank) : arsenal[kind](rank, look === 'raider' || rank < 2 ? 1 : 2),
  );
  const steel = look === 'frost' ? 0xbfe6ff : look === 'raider' ? 0x8a7f84 : race === 2 ? 0xaeb0bc : 0xd4deee;
  const hot = rank > 2;
  const colours = {
    steel: [steel, forge],
    bright: hot ? [jewel, glow] : [0xf4f8ff, forge],
    gold: [gold, gild],
    grip: [0x6b3a28, cloth],
    wood: [kind === 'bow' ? 0x8a4c26 : 0x6b4028, cloth],
    string: hot ? [jewel, glow] : [0xf1e2bd, cloth],
    arrow: [0xe8d8b0, cloth],
    point: [steel, forge],
    gem: [jewel, glow],
    ...kit.house.roles?.(kit),
  };
  const carry = [bones.grip[0], 1],
    drawn = [bones.nock, 1],
    // From the string at full draw to just past the bow.
    length = 1.18 * (a.joints.arm[1] - a.joints.hand[1]) + 0.24;
  for (const [name, list] of Object.entries(parts)) {
    const nocked = name === 'arrow' || name === 'point',
      [x, y, z] = nocked ? pins[bones.nock] : grip,
      size = nocked ? [1, 1, length] : [big, big, big];
    // The hand that draws takes the middle of the string along, and the arrow with it.
    p.pin(
      nocked ? drawn : name === 'string' ? (_, y) => (Math.abs(y - grip[1]) < 0.02 ? drawn : carry) : carry,
    );
    for (const g of list) p(g, colours[name][0], x, y, z, ...size, 0, 0, 0, colours[name][1]);
  }
  if (job !== 0 || look === 'warlord') return;
  // The shield rides on the forearm with its face outward.
  p.pin([bones.fore[1], 1]);
  const round = race >= 2 || !!look,
    leaf = race === 1,
      crest = kit.hero && kit.house.arms?.shield,
    shield = keep('shield' + [round, leaf, rank > 1, crest && race], () =>
      crest ? crest(rank) : shields[round ? 'round' : 'heater'](rank, leaf),
    );
  const [x, y, z] = mix(pins[bones.hand[1]], pins[bones.fore[1]], 0.32);
  const paints = {
    face: [kit.cloth, race === 3 || look ? kit.plate : kit.weave],
    back: [0x6b4028, cloth],
    gold: [gold, gild],
    steel: [steel, forge],
    gem: [jewel, glow],
    ...kit.house.roles?.(kit),
  };
  for (const [name, list] of Object.entries(shield))
    for (const g of list)
      p(
        g,
        paints[name][0],
        x + a.girth.fore + 0.05,
        y,
        z + 0.03,
        big,
        big,
        big,
        0,
        PI / 2 - 0.25,
        0,
        paints[name][1],
      );
}
