import * as T from './lib/three.module.min.js';
import { cell, paint } from './wardrobe.js';
import { stuff } from './forge.js';
import { blade, cord, curve, mirror } from './tailor.js';
import { fringe } from './plating.js';
import { relief, tracing } from './ornaments.js';
import { ring } from './portraits.js';
import { arsenal, board, disc } from './armoury.js';
import { crescent, gem, horn, quill } from './pauldrons.js';

// WHAT ENEMIES FIGHT WITH
//
// Arms made in a camp: chopped out of plate, bound with hide and set with whatever horn, stone or ice was at
// hand. Each lists its parts by what they are made of, under the names in `hoard`.
const { sin, cos, PI } = Math;
const around = (n) => Array.from({ length: n + 1 }, (_, i) => i / n);
const both = (g) => [g, mirror(g)];
export const hoard = ({ garb, stone }) => {
  const [woven, forged] = ['dress', 'armour'].map((kind) => paint(kind, garb.rim)),
    shade = (dye, k) => new T.Color(dye).multiplyScalar(k),
    pelt = garb.pelt ?? 0x6a5a48;
  return {
    iron: [garb.iron, forged],
    // What is struck with is ground bright.
    edge: [new T.Color(garb.iron).lerp(new T.Color(0xc8c4c4), 0.5), forged],
    gilt: [stuff.gold, forged],
    wood: [0x70503a, woven],
    hide: [garb.hide, woven],
    cloth: [garb.cloth, woven],
    second: [garb.second, woven],
    pelt: [pelt, woven],
    rag: [shade(garb.cloth, 0.8), woven],
    horn: [garb.horns ?? 0xb8a078, paint('cloth')],
    ice: [garb.ice, paint('gem')],
    gem: [stone, paint('gem')],
    string: [0xf1e2bd, paint('cloth')],
    arrow: [0xe8d8b0, paint('cloth')],
  };
};
const haft = (points, r) => cord(curve(points, 2), r, { sides: 7, region: cell('haft') });
const bands = (heights, r = 0.042) =>
  heights.map((y) => ring([0, y, 0], [0, 1, 0], r, 0.05, { region: cell('edging') }));
const spike = (points, r) => horn(points, r, { sides: 5, region: cell('horn'), socket: cell('edging') });
const shard = (root, tip, r) => quill(root, tip, r, [0.2, 0, 1], cell('ice'), 0.32);
// Rags tied around a haft.
const rags = (y, r, long, n = 5) =>
  fringe(
    around(n).map((u) => [r * cos(-u * 2 * PI), y, r * sin(-u * 2 * PI)]),
    (i) => [0, -long * (1 + 0.3 * sin(i * 3)), 0.02],
    cell('fell'),
    { ups: (i) => [cos(-((i + 0.5) / n) * 2 * PI), 0, sin(-((i + 0.5) / n) * 2 * PI)] },
  );

export const plunder = {
  axe(look) {
    const trace = tracing([0, 0, 160, 160], cell('axehead'), [130, 76], 0.0046),
      pair = look === 'warlord' ? 2 : 1;
    const head = relief(
      trace,
      [
        [134, 52, 8], [106, 48, 7], [72, 30, 5], [44, 6], [22, 22], [10, 48], [4, 80], [8, 116], [22, 150],
        [46, 134],
        [68, 108, 5], [102, 100, 7], [134, 100, 8],
      ],
      [[48, 40, 6], [32, 72, 6], [32, 102, 6], [44, 124, 5], [76, 72, 7], [106, 76, 9]],
      { both: true },
    );
    const spikes = [
      spike([[0, 0.92, 0], [0, 1.03, 0.01], [0, 1.18, 0.03]], 0.036),
      ...(pair > 1 ? [] : [spike([[0, 0.72, -0.04], [0, 0.75, -0.16], [0, 0.68, -0.3]], 0.048)]),
    ];
    return {
      edge: [head, head.clone().rotateY(PI)].slice(0, pair).map((g) => g.translate(0, 0.72, 0)),
      iron: [
        ...spikes.map(({ collar }) => collar),
        ...bands([0.9, 0.52, -0.44]),
      ],
      horn: spikes.map(({ horn }) => horn),
      wood: [haft([[0, -0.46, 0], [0, 0.2, 0.006], [0, 0.92, 0]], 0.028)],
      rag: [rags(0.5, 0.036, 0.16)],
    };
  },
  sword() {
    const trace = tracing([0, 0, 96, 320], cell('falchion'), [50, 288], 0.0042);
    const steel = relief(
      trace,
      [
        [34, 262, 4], [33, 190, 4], [30, 120, 4], [25, 64, 3], [33, 16], [58, 4], [72, 26], [76, 70],
        [70, 110], [74, 118],
        [68, 170], [70, 178], [64, 262, 3],
      ],
      [[47, 232, 6], [47, 170, 6], [45, 110, 6], [46, 60, 4.5], [60, 150, 4], [60, 60, 3]],
      { both: true },
    );
    const guard = spike([[0, 0.1, 0.02], [0, 0.12, 0.11], [0, 0.17, 0.19]], 0.03),
      back = spike([[0, 0.1, -0.02], [0, 0.11, -0.09], [0, 0.08, -0.16]], 0.028);
    return {
      edge: [steel],
      iron: [guard.collar, back.collar, ...bands([0.1, -0.15], 0.036)],
      horn: [guard.horn, back.horn],
      wood: [haft([[0, -0.14, 0], [0, 0, 0], [0, 0.11, 0]], 0.024)],
      rag: [rags(-0.15, 0.03, 0.13, 4)],
    };
  },
  bow() {
    const { string, arrow, point } = arsenal.bow(1);
    const limb = [
      [0, 0.02, 0.0], [0, 0.24, 0.055], [0, 0.46, 0.05], [0, 0.68, -0.06], [0, 0.84, -0.2], [0, 0.94, -0.22],
      [0, 0.99, -0.16],
    ];
    const limbs = [1, -1].map((k) =>
      cord(curve(limb.map(([x, y, z]) => [x, k * y, z]), 2), (t) => [
        0.03 + 0.014 * sin(PI * t) - 0.014 * t, 0.034 * (1 - 0.6 * t),
      ], {
        sides: 6,
        up: [1, 0, 0],
        region: cell('haft'),
      }),
    );
    const barbs = [1, -1].map(
      (k) => spike([[0, k * 0.5, 0.06], [0, k * 0.57, 0.12], [0, k * 0.67, 0.15]], 0.024),
    );
    return {
      wood: limbs,
      hide: [0.13, 0.42, -0.13, -0.42].map((y) =>
        ring([0, y, y ** 2 < 0.1 ? 0.03 : 0.05], [0, 1, 0], 0.045, 0.07, { region: cell('strap') }),
      ),
      iron: barbs.map(({ collar }) => collar),
      horn: barbs.map(({ horn }) => horn),
      rag: [rags(-0.16, 0.05, 0.14, 4)],
      ...{ string, arrow, point },
    };
  },
  // What crowns a staff tells whom its bearer serves.
  staff(look) {
    const shaft = haft(
      [[0, -0.95, 0], [0.014, -0.4, 0], [-0.01, 0.3, 0.01], [0.008, 0.8, -0.006], [0, 1.16, 0]],
      0.03,
    );
    const common = { wood: [shaft], rag: [rags(0.92, 0.044, 0.2)] };
    const metal = bands([-0.9, -0.1, 0.3, 0.92, 1.14], 0.044);
    const heart = (y, r) => blade(
      [[y + r * 2.2, 0, 0], [y + r * 0.6, r, r], [y - r * 0.4, r * 0.9, r * 0.9], [y - r * 2, 0, 0]],
      cell('ice'),
    );
    if (look === 'frost') {
      const shards = [
        ...[0, 1, 2, 3, 4].map((i) => {
          const turn = i * 1.257,
            [x, z] = [sin(turn), cos(turn)];
          return shard(
            [0.03 * x, 1.08, 0.03 * z],
            [(0.12 + 0.05 * (i % 2)) * x, 1.4 + 0.1 * (i % 3), (0.12 + 0.05 * (i % 2)) * z],
            0.04,
          );
        }),
        heart(1.36, 0.075),
      ];
      return { ...common, iron: metal, ice: shards };
    }
    if (look === 'cultist') {
      const moon = crescent(0.19, 0.06, cell('edging')).translate(0, 1.42, 0),
        rays = [-0.75, -0.25, 0.25, 0.75].map((turn) =>
          quill(
            [0.2 * sin(turn + PI), 1.42 + 0.2 * cos(turn + PI), 0],
            [0.32 * sin(turn + PI), 1.42 + 0.32 * cos(turn + PI), 0],
            0.022,
            [0, 0, 1],
            cell('scrap'),
            0.2,
          ),
        );
      // The stone stands in a cup on the inner edge of the moon, between four claws that close over it.
      const eye = gem(0.075, 0.1, 0.045, cell('ice'));
      const cup = cord([[0, 1.26, 0], [0, 1.31, 0], [0, 1.36, 0], [0, 1.375, 0]], (t) => 0.022 + 0.026 * t, {
        sides: 8,
        up: [0, 0, 1],
        region: cell('edging'),
      });
      const claws = [[0.066, 0], [-0.066, 0], [0, 0.05], [0, -0.05]].map(([x, z]) =>
        cord(
          [[0.4, 1.33], [1.1, 1.37], [1.24, 1.44], [0.62, 1.52]].map(([k, y]) => [k * x, y, k * z]),
          (t) => 0.015 * (1 - 0.8 * t),
          { sides: 5, up: [0.3, 0, 1], region: cell('edging') },
        ),
      );
      return {
        ...common,
        gilt: [...metal, ...[moon, ...rays, cup, ...claws].map((g) => g.rotateY(PI / 2))],
        gem: [eye, eye.clone().rotateY(PI)].map((g) => g.rotateY(PI / 2).translate(0, 1.44, 0)),
      };
    }
    // Horns that hold a burning coal.
    const claws = [0, 1, 2].map((i) => {
      const turn = (i * 2 * PI) / 3 + 0.5,
        [x, z] = [sin(turn), cos(turn)];
      return spike(
        [[0.05, 1.12], [0.17, 1.2], [0.19, 1.38], [0.09, 1.58]].map(([r, y]) => [r * x, y, r * z]),
        0.04,
      );
    });
    return {
      ...common,
      iron: [...metal, ...claws.map(({ collar }) => collar)],
      horn: claws.map(({ horn }) => horn),
      gem: [heart(1.36, 0.085)],
    };
  },
  // A star of iron thorns around an eye.
  mace(look) {
    const cult = look === 'cultist';
    const thorns = Array.from({ length: 8 }, (_, i) => {
      const turn = (i * PI) / 4,
        way = [0, cos(turn), sin(turn)],
        out = (r) => way.map((n, k) => n * r + (k === 1 ? 0.74 : 0));
      return quill(out(0.09), out(i % 2 ? 0.21 : 0.29), 0.042, [1, 0, 0], cell('scrap'), 0.25);
    });
    const face = ring([0, 0.74, 0], [1, 0, 0], 0.13, 0.085, { region: cell('edging') });
    const eye = gem(0.07, 0.09, 0.05, cell('ice'));
    return {
      wood: [haft([[0, -0.4, 0], [0, 0.1, 0.004], [0, 0.66, 0]], 0.028)],
      [cult ? 'gilt' : 'iron']: [face, ...thorns, ...bands([-0.38, 0.12, 0.54])],
      gem: [PI / 2, -PI / 2].map((turn) => eye.clone().rotateY(turn).translate(0, 0.74, 0)),
      rag: [rags(0.52, 0.04, 0.17)],
    };
  },
  shield(look) {
    const outline = disc(0.41, 14),
      studs = look === 'frost' ? 0 : 6;
    const spikes = Array.from({ length: studs }, (_, i) => ((i + 0.5) / 6) * 2 * PI).map((turn) =>
      spike([0.4, 0.47, 0.55].map((r, i) => [r * cos(turn), r * sin(turn), 0.02 + 0.02 * i * i]), 0.034),
    );
    const boss = cord([
      [0, 0, 0.05], [0, 0, 0.1], [0, 0, 0.14], [0, 0, 0.17],
    ], (t) => 0.13 * Math.sqrt(1 - 0.94 * t * t), {
      sides: 10,
      up: [0, 1, 0],
      region: cell('scrap'),
    });
    const thorn = spike([[0, 0, 0.15], [0, 0.005, 0.2], [0, 0.02, 0.28]], 0.036);
    return {
      wood: [board(outline, 0.1, cell('roundel'), 0)],
      back: [board(outline, 0.1, cell('haft'), 1)],
      iron: [
        cord(outline.map(([x, y]) => [x, y, 0.004]), [0.034, 0.028], {
          sides: 5, up: [0, 0, 1], closed: true, region: cell('edging'),
        }),
        boss,
        ...(studs ? [thorn.collar] : []),
        ...spikes.map(({ collar }) => collar),
      ],
      horn: [...(studs ? [thorn.horn] : []), ...spikes.map(({ horn }) => horn)],
      ...(studs
        ? {}
        : {
            ice: Array.from({ length: 7 }, (_, i) => (i / 7) * 2 * PI + 0.3).map((turn, i) =>
              shard(
                [0.38 * cos(turn), 0.38 * sin(turn), 0.02],
                [(0.5 + 0.05 * (i % 3)) * cos(turn), (0.5 + 0.05 * (i % 3)) * sin(turn), 0.07],
                0.034,
              ),
            ),
          }),
    };
  },
};
