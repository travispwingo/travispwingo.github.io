import { bones, brace } from './attire.js';
import { cell, paint } from './wardrobe.js';
import { blade, cord, curve, mirror, mix, plaque, weave, within } from './tailor.js';
import { pauldron } from './pauldrons.js';
import { ring } from './portraits.js';
import { hoard, plunder } from './plunder.js';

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
  const roles = kit.look ? hoard(kit) : { jewel: [kit.jewel, glow], ...kit.house.roles(kit) };
  for (const k of [0, 1]) {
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
const shaft = (from, to, r) => wood([[0, from, 0], [0, (from + to) / 2, 0], [0, to, 0]], r);
const collar = (y, r, tall = 0.03) => ring([0, y, 0], [0, 1, 0], r, tall);
// Two plaques back to back.
const slabOf = (outline, deep) => [
  plaque(outline, deep),
  plaque(outline.map(([x, y]) => [-x, y]), deep).rotateY(PI),
];
// Parts that the smiths of several peoples build into their own designs.
export const arsenal = {
  sword: (rank) => ({
    bright: [blade([[1.08, 0, 0.012], [0.98, 0.02, 0.0245], [0.3, 0.025, 0.031], [0.18, 0.014, 0.028]])],
    gold: [
      cord(
        curve(
          [
            [0, 0.17 + 0.03 * rank, -0.24 - 0.02 * rank], [0, 0.11, -0.17], [0, 0.095, 0], [0, 0.11, 0.17],
            [0, 0.17 + 0.03 * rank, 0.24 + 0.02 * rank],
          ],
          3,
        ),
        (t) => [0.036 * (1 - 1.1 * abs(t - 0.5)) + 0.006, 0.03 * (1 - 1.2 * abs(t - 0.5)) + 0.006],
        { sides: 6, up: [1, 0, 0] },
      ),
      collar(0.1, 0.045, 0.045),
      ...slabOf(
        [[0, 0.05], [0.045, 0.02], [0.045, -0.02], [0, -0.05], [-0.045, -0.02], [-0.045, 0.02]],
        0.026,
      ).map((g) => g.rotateY(PI / 2).translate(0, -0.16, 0)),
    ],
    grip: [shaft(-0.13, 0.09, 0.022)],
    gem: [1, -1].map((k) => gem(0.026, 0.034, 0.052).rotateY((k * PI) / 2).translate(0, 0.1, 0)),
  }),
  axe: () => ({
    gold: [
      collar(0.86, 0.045, 0.028),
      collar(0.56, 0.045, 0.028),
      collar(0.2, 0.034, 0.02),
      collar(-0.42, 0.038, 0.04),
    ],
    grip: [shaft(-0.46, 0.92, 0.026)],
  }),
  bow: () => ({
    grip: [shaft(-0.12, 0.12, 0.028)],
    bright: [],
    string: [
      cord([[0, 0.97, -0.17], [0, 0, -brace], [0, -0.97, -0.17]], 0.006, {
        ...{ sides: 3, caps: false, region: cell('hair') },
      }),
    ],
    gem: [0.17, -0.17].map((y) => gem(0.024, 0.04, 0.03).translate(0, y, 0.02)),
    // An arrow of unit length, laid from the string toward the target.
    arrow: [
      cord([[0, 0, 0], [0, 0, 0.94]], 0.012, { sides: 4, up: [0, 1, 0], region: cell('hair') }),
      ...[0, PI / 2].map((turn) =>
        cord(
          [0.03, 0.07, 0.16, 0.2].map((z) => [0, 0, z]),
          (t) => [0.03 * sin(PI * (0.15 + 0.7 * t)), 0.003],
          { sides: 4, up: [sin(turn), cos(turn), 0] },
        ),
      ),
    ],
    point: [
      cord([[0, 0, 0.92], [0, 0, 0.95], [0, 0, 1.03]], (t) => [0.026 * (1 - t) + 0.002, 0.008], {
        ...{ sides: 4, up: [0, 1, 0] },
      }),
    ],
  }),
  staff: (rank) => ({
    gem: [
      blade([[1.62, 0, 0], [1.46, 0.075, 0.075], [1.3, 0.07, 0.07], [1.14, 0, 0]]),
      ...(rank > 1
        ? [0, 2.1, 4.2].map((turn) =>
            gem(0.022, 0.05, 0.022).translate(0.22 * sin(turn), 1.72, 0.22 * cos(turn)),
          )
        : []),
    ],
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
// The arms of heroes come from their race file and those of enemies from plunder.js. Each part names what it
// is made of, for the race's `roles` or the enemies' `hoard` to colour.
export function arms(p, kit, pins) {
  const { a, race, job, look, jewel, house } = kit,
    rank = kit.grade[4],
    big = [1, 0.96, 1.18, 0.95][race] * (a.woman ? 0.95 : 1) * (1 + rank * 0.03);
  const grip = pins[bones.grip[0]];
  const savage = job === 0 && (race >= 2 || look === 'raider' || look === 'warlord');
  const kind = savage ? 'axe' : ['sword', 'bow', 'staff', 'mace'][job];
  const crafted = (kind) =>
    keep([kind, rank, look || race].join(), () => (look ? plunder[kind](look) : house.arms[kind](rank)));
  const steel = race === 2 ? 0xaeb0bc : 0xd4deee,
    hot = rank > 2;
  const colours = {
    back: [0x6b4028, cloth],
    bright: hot ? [jewel, glow] : [0xf4f8ff, forge],
    gold: [gold, kit.gild],
    grip: [0x6b3a28, cloth],
    string: hot ? [jewel, glow] : [0xf1e2bd, cloth],
    arrow: [0xe8d8b0, cloth],
    point: [steel, forge],
    gem: [jewel, glow],
    ...(look ? hoard(kit) : house.roles(kit)),
  };
  const carry = [bones.grip[0], 1],
    drawn = [bones.nock, 1],
    // From the string at full draw to just past the bow.
    length = 1.18 * (a.joints.arm[1] - a.joints.hand[1]) + 0.24;
  p.accent(look ? kit.garb.second : kit.lining);
  for (const [name, list] of Object.entries(crafted(kind))) {
    const nocked = name === 'arrow' || name === 'point',
      [x, y, z] = nocked ? pins[bones.nock] : grip,
      size = nocked ? [1, 1, length] : [big, big, big];
    // The hand that draws takes the middle of the string along, and the arrow with it.
    p.pin(
      nocked ? drawn : name === 'string' ? (_, y) => (abs(y - grip[1]) < 0.02 ? drawn : carry) : carry,
    );
    for (const g of list) p(g, colours[name][0], x, y, z, ...size, 0, 0, 0, colours[name][1]);
  }
  if (job !== 0 || look === 'warlord') return;
  // The shield rides on the forearm with its face outward.
  p.pin([bones.fore[1], 1]);
  if (look) p.accent(kit.garb.cloth);
  const [x, y, z] = mix(pins[bones.hand[1]], pins[bones.fore[1]], 0.32),
    out = x + a.girth.fore + 0.05;
  for (const [name, list] of Object.entries(crafted('shield')))
    for (const g of list)
      p(g, colours[name][0], out, y, z + 0.03, big, big, big, 0, PI / 2 - 0.25, 0, colours[name][1]);
}
