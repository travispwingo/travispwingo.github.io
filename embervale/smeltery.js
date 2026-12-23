// What stands against the walls of the forge: furnaces, falls of lava, gears and anvils.
import { paint, daub, dye } from './stonework.js';
import {
  bone, fire, brazier, chain, banner, champion, iron, soot, brass, leather, timber, molten,
} from './stagecraft.js';

// ——— The Ember Forge ———
function anvil(m, x, y, z, size = 1) {
  m.at(x, y, z, 0.3, size, () => {
    m.lathe(
      [
        [0.52, 0],
        [0.5, 0.5],
      ],
      9,
      timber,
    );
    m.lathe(
      [
        [0.53, 0.1],
        [0.55, 0.16],
        [0.53, 0.22],
      ],
      9,
      iron,
    );
    m.block(0, 0.5, 0, 0.72, 0.17, 0.5, soot);
    m.block(0, 0.67, 0, 0.42, 0.22, 0.32, soot);
    m.block(0, 0.88, 0, 1.1, 0.28, 0.44, iron, { bevel: 0.05 });
    m.bar([0.5, 1.03, 0], [1.02, 1.11, 0], 0.24, iron, { deep: 0.24 });
    m.block(-0.12, 1.15, 0, 0.62, 0.09, 0.13, { ...molten(0.02), metres: 9 }, { shine: 2.4, bevel: 0.01 });
    m.bar([-0.42, 1.2, 0.22], [-0.95, 1.36, 0.55], 0.07, timber);
    m.block(-0.36, 1.14, 0.18, 0.26, 0.18, 0.34, iron, { bevel: 0.04 });
    m.lamp(-0.1, 1.6, 0.25, fire, { power: 3.4, range: 7, bloom: 0.9, energy: 0.55, haze: 0.16 });
  });
}
function gear(m, x, y, z, r, teeth = 12, metal = iron) {
  m.at(x, y, z, 0, 1, () => {
    m.at(
      0,
      0,
      0,
      0,
      1,
      () => {
        m.lathe(
          [
            [r, 0],
            [r, 0.18],
            [r * 0.95, 0.24],
            [r * 0.62, 0.24],
            [r * 0.62, 0],
          ],
          24,
          metal,
        );
        m.lathe(
          [
            [r * 0.28, 0],
            [r * 0.28, 0.32],
            [r * 0.16, 0.42],
            [0.01, 0.42],
          ],
          10,
          brass,
        );
        for (let i = 0; i < teeth; i++) {
          const a = (i / teeth) * Math.PI * 2;
          m.block(Math.sin(a) * r * 1.06, 0, Math.cos(a) * r * 1.06, r * 0.26, 0.22, r * 0.24, metal, {
            turn: a,
            bevel: 0.04,
          });
          if (i % 2 === 0)
            m.bar(
              [Math.sin(a) * r * 0.2, 0.12, Math.cos(a) * r * 0.2],
              [Math.sin(a) * r * 0.7, 0.12, Math.cos(a) * r * 0.7],
              r * 0.13,
              metal,
            );
        }
      },
      Math.PI / 2,
    );
  });
}
function lavaFall(m, x, top, z, width, drop) {
  m.sheet(
    4,
    9,
    molten(0.2),
    (u, v) => {
      const y = top - v * drop;
      return [
        x + (0.5 - u) * width * (1 + v * 0.22),
        y,
        z + 0.3 + 0.2 * Math.sin(u * Math.PI) - 0.24 * (1 - v) ** 5,
      ];
    },
    { shine: 1.25, uv: (u, v) => [x + u * width * 0.52, (v * drop) / 13] },
  );
  m.halo(x, top - drop + 0.35, z + 0.7, width * 1.4, fire, 0.4);
  m.lamp(x, top - drop + 1.3, z + 1.3, fire, {
    power: 10,
    range: 14,
    bloom: 2.4,
    energy: 0.5,
    haze: 0.08,
    sparks: 1,
  });
  m.lamp(x, top - drop * 0.3, z + 1.2, fire, { power: 6, range: 9, bloom: 2.2, energy: 0.5, haze: 0.1 });
}
// An iron beast's head bolted to the wall, its jaws open over the fall.
function maw(m, x, y, z, size = 1) {
  m.at(x, y, z, 0, size, () => {
    m.block(0, 0.75, 0.3, 2.4, 0.62, 0.9, iron, { bevel: 0.16 });
    m.block(0, 1.3, 0.2, 1.8, 0.5, 0.7, iron, { bevel: 0.14 });
    m.block(0, 0.62, 0.72, 1, 0.5, 0.6, iron, { bevel: 0.13 });
    for (const s of [-1, 1]) {
      m.block(s * 1.08, -0.35, 0.3, 0.5, 1.3, 0.8, iron, { bevel: 0.12 });
      m.block(s * 0.62, 1.13, 0.64, 0.7, 0.17, 0.3, brass, { bank: s * 0.3, bevel: 0.04 });
      m.ball(s * 0.58, 1, 0.76, 0.36, 0.2, 0.16, molten(0.05), { shine: 1.9, sides: 6, rings: 3 });
      m.tube(
        [
          [s * 0.8, 1.45, 0.2],
          [s * 1.6, 1.75, 0.35],
          [s * 1.95, 2.5, 0.7],
          [s * 1.6, 3.1, 1.15],
        ],
        (v) => 0.3 * (1 - v) + 0.02,
        brass,
        { smooth: 3 },
      );
      for (let i = 0; i < 2; i++)
        m.bar([s * (0.3 + i * 0.4), 0.8, 0.85], [s * (0.3 + i * 0.4), 0.36, 0.9], 0.17, bone);
    }
  });
}
function bellows(m, x, y, z) {
  m.shade(x, z, 1.4);
  m.at(x, y, z, 0.12, 1, () => {
    for (const s of [-1, 1]) m.block(s * 0.75, 0, -0.1, 0.3, 2.5, 0.3, timber);
    m.block(0, 2.4, -0.1, 2.1, 0.28, 0.4, timber);
    m.at(0, 1.2, 0, 0, [1, 1, 0.62], () =>
      m.lathe(
        [
          [0.62, -0.75],
          [0.92, -0.55],
          [0.66, -0.35],
          [0.98, -0.12],
          [0.7, 0.1],
          [0.98, 0.34],
          [0.68, 0.56],
          [0.86, 0.74],
        ],
        12,
        leather,
      ),
    );
    for (const s of [0.42, 1.92]) m.block(0, s, 0, 1.9, 0.14, 1.24, timber);
    for (const s of [0.42, 1.92]) m.block(0, s + 0.02, 0, 1.98, 0.08, 1.3, brass, { bevel: 0.02 });
    m.bar([0, 0.5, 0.4], [0.9, 0.15, 1.05], 0.24, iron);
  });
}
function furnace(m, y, tall) {
  m.block(0, y, 0.55, 3.3, 0.6, 1.5, paint.basalt);
  for (const s of [-1, 1]) {
    m.block(s * 1.3, y + 0.6, 0.55, 0.72, 2.2, 1.3, paint.basalt);
    m.block(s * 1.3, y + 1.5, 0.6, 0.82, 0.16, 1.4, brass);
  }
  m.block(0, y + 2.7, 0.55, 3.5, 0.8, 1.42, paint.basalt);
  m.block(0, y + 2.86, 1.25, 1.1, 0.7, 0.16, dye(paint.steel, 0xd8b090), { fit: true });
  m.facet(
    [
      [-0.96, y + 0.6, 0.35],
      [0.96, y + 0.6, 0.35],
      [0.96, y + 2.7, 0.35],
      [-0.96, y + 2.7, 0.35],
    ],
    molten(0.12),
    1,
    {
      shine: 1.15,
      uv: [
        [0, 0.4],
        [0.4, 0.4],
        [0.4, 0],
        [0, 0],
      ],
    },
  );
  for (let i = 0; i < 5; i++) m.block(-0.72 + i * 0.36, y + 0.6, 1, 0.08, 2.1, 0.1, soot, { bevel: 0.02 });
  m.block(0, y + 1.5, 1.02, 1.9, 0.1, 0.1, soot, { bevel: 0.02 });
  m.at(0, y + 3.5, 0.55, 0, 1, () =>
    m.lathe(
      [
        [1.1, 0],
        [0.62, 0.8],
        [0.6, tall - 4.6],
        [0.72, tall - 4.5],
        [0.72, tall - 4.2],
      ],
      10,
      soot,
    ),
  );
  m.flame(-0.3, y + 0.6, 0.7, 0.6, 1.5, fire, 0.9);
  m.flame(0.35, y + 0.6, 0.7, 0.5, 1.2, fire, 0.9);
  m.lamp(0, y + 1.5, 1.7, fire, { power: 10, range: 14, bloom: 2, energy: 0.55, haze: 0.08, sparks: 1 });
}
function rack(m, x, y, z) {
  m.at(x, y, z, 0, 1, () => {
    for (const s of [-1, 1]) m.block(s * 0.85, 0, 0, 0.16, 1.7, 0.3, timber);
    for (const h of [0.45, 1.3]) m.block(0, h, 0.06, 1.8, 0.13, 0.16, timber);
    for (let i = 0; i < 4; i++) {
      const w = -0.57 + i * 0.38;
      m.block(w, 0.62, 0.24, 0.13, 1.35, 0.04, daub(0xb9b5c9, 0.7), {
        bank: 0.06 * (i % 2 ? 1 : -1),
        bevel: 0.03,
      });
      m.block(w, 0.55, 0.24, 0.36, 0.08, 0.1, brass, { bevel: 0.02 });
      m.block(w, 0.24, 0.24, 0.08, 0.32, 0.08, leather, { bevel: 0.02 });
    }
  });
}
export const forge = {
  bay(m, { width, tall, n, grand, moat }) {
    const kind = moat ? [0, 3, 0, 1, 2][n % 5] : n % 4,
      y = moat ? 0.15 : 0.35;
    // Piers carry tools across the lava.
    const pier = (x, w) => moat && m.block(x, -0.7, 1.05, w, 0.9, 1.6, paint.basalt);
    if (kind === 0) {
      const top = Math.min(tall - 1.4, grand ? 6.6 : 4.6);
      if (moat) {
        maw(m, 0, top - 0.7, 0.1, grand ? 1.35 : 1);
        lavaFall(m, 0, top - 0.1, 0.3, grand ? 2.1 : 1.45, top + 0.25);
      } else furnace(m, y, tall);
    } else if (kind === 1) {
      pier(0.2, 3.2);
      anvil(m, 0.75, y, 1.1, 1.1);
      rack(m, -0.8, y, 0.45);
      gear(m, 0.4, tall * 0.62, 0.1, 1.15);
      gear(m, -1.1, tall * 0.62 + 1.1, 0.1, 0.62, 8, brass);
    } else if (kind === 2) {
      pier(0, 3);
      bellows(m, -0.3, y, 1);
      brazier(m, 1.35, y, 1.2, fire, 0.85);
      banner(m, 0, Math.min(tall - 0.7, 6.6), 0.4, Math.min(2.1, width - 1.6), 2.9, paint.crimson, iron);
    } else {
      if (width > 3.6) {
        pier(0, 2);
        m.at(0, y, 0.75, 0, grand ? 1.75 : 1.3, () =>
          champion(m, soot, soot, { arms: 'hammer', trim: brass }),
        );
      }
      for (const s of [-1, 1]) chain(m, s * (width / 2 - 1.1), tall, 1.6 + m.roll() * 2, 0.6, 0.24);
      m.lamp(0, 0.7, 1.8, fire, { power: 6, range: 9, bloom: 2, energy: 0.35 });
    }
  },
  nook(m, { width, n }) {
    if (n % 2) {
      gear(m, 0, 1.75, 0.02, 0.85);
      gear(m, 1.05, 1, 0.02, 0.45, 8, brass);
      return;
    }
    const w = Math.min(1.7, width - 1.2);
    m.block(0, 0.4, 0.1, w + 0.5, 0.24, 0.42, iron);
    m.block(0, 1.95, 0.1, w + 0.5, 0.28, 0.42, iron);
    m.facet(
      [
        [-w / 2, 0.64, 0.06],
        [w / 2, 0.64, 0.06],
        [w / 2, 1.95, 0.06],
        [-w / 2, 1.95, 0.06],
      ],
      molten(0.09),
      1,
      {
        shine: 1,
        uv: [
          [0, 0.3],
          [0.34, 0.3],
          [0.34, 0],
          [0, 0],
        ],
      },
    );
    for (let i = 0; i < 5; i++) m.block((i / 4 - 0.5) * w, 0.6, 0.2, 0.09, 1.4, 0.1, soot, { bevel: 0.02 });
    m.lamp(0, 1.3, 0.8, fire, { power: 6, range: 9, bloom: 1.7, energy: 0.55 });
  },
  // A colossal furnace god. Its breath feeds every channel in the mountain.
  throne(m, { deep, wide, tall }) {
    m.sheet(10, 14, molten(0.16), (u, v) => [(u - 0.5) * 5.4, 2.4 - v * 2.55, 1.6 + v * (deep - 1.8)], {
      shine: 1.15,
      uv: (u, v) => [u * 1.05, v * 1.3],
    });
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++)
        m.block(s * (3.3 + i * 0.1), -0.7, deep - 0.8 - i * 1.25, 1.5, 1.5 + i * 0.66, 1.3, paint.basalt, {
          bevel: 0.13,
        });
    m.at(0, 2.6, 1.7, 0, 1.2, () => {
      // Jaw, cheeks, brow and a crown of exhaust stacks.
      m.block(0, 4.6, 0.3, 8.6, 1.5, 3.2, iron, { bevel: 0.34 });
      m.block(0, 6, 0.1, 7, 1.8, 2.7, soot, { bevel: 0.36 });
      m.block(0, 3.05, 1.2, 2.1, 2.3, 1.7, iron, { bevel: 0.36 });
      m.block(0, 5.5, 1.7, 1.2, 2.1, 0.7, brass, { bevel: 0.2 });
      m.facet(
        [
          [-2.7, -0.3, -0.2],
          [2.7, -0.3, -0.2],
          [2.7, 3.2, -0.2],
          [-2.7, 3.2, -0.2],
        ],
        molten(0.2),
        1,
        {
          shine: 1.5,
          uv: [
            [0, 0.7],
            [1.1, 0.7],
            [1.1, 0],
            [0, 0],
          ],
        },
      );
      for (const s of [-1, 1]) {
        m.block(s * 3.7, -0.8, 0.3, 2, 5.6, 3.1, iron, { bevel: 0.32 });
        m.block(s * 3.8, 0.8, 1.66, 1.7, 1.7, 0.4, dye(paint.steel, 0xd9a988), { fit: true, bevel: 0.1 });
        m.block(s * 2.15, 5.02, 1.75, 2.9, 0.42, 0.8, brass, { bank: s * 0.24, bevel: 0.13 });
        m.ball(s * 1.95, 4.42, 1.62, 1.5, 0.75, 0.7, molten(0.06), { shine: 2.1, sides: 9, rings: 5 });
        m.halo(s * 1.95, 4.42, 2.4, 1.9, fire, 0.5);
        for (let i = 0; i < 3; i++) {
          m.bar(
            [s * (0.75 + i * 0.75), 3.3, 1.1],
            [s * (0.75 + i * 0.75), 2.2 + i * 0.22, 1.25],
            0.42,
            bone,
            { bevel: 0.12 },
          );
          m.bar([s * (0.5 + i * 0.8), -0.4, 1.5], [s * (0.5 + i * 0.8), 0.7 - i * 0.12, 1.4], 0.4, bone, {
            bevel: 0.12,
          });
        }
        // Great ram's horns.
        const horn = Array.from({ length: 9 }, (_, k) => {
          const a = k * 0.5;
          return [
            s * (3.3 + (2.7 - k * 0.12) * Math.sin(a) + k * 0.12),
            6.4 + 2.3 * (1 - Math.cos(a)),
            0.1 + k * 0.28,
          ];
        });
        m.tube(horn, (v) => 0.85 * (1 - v) ** 0.8 + 0.03, brass, { sides: 9, smooth: 3 });
        for (let k = 1; k < 7; k += 1)
          m.ball(...horn[k], 1.75 - k * 0.24, 1.75 - k * 0.24, 1.75 - k * 0.24, iron, { sides: 9 });
        for (let i = 0; i < 2; i++)
          m.at(s * (0.9 + i * 1.5), 7.6, -0.5, 0, 1, () => {
            const h = 3.6 - i * 1.1;
            m.lathe(
              [
                [0.55, 0],
                [0.5, h],
                [0.68, h + 0.1],
                [0.68, h + 0.5],
                [0.4, h + 0.45],
              ],
              9,
              soot,
            );
            m.flame(0, h + 0.3, 0, 0.7, 1.9, fire, 0.9);
          });
      }
      m.flame(-1.1, 0, 0.9, 1.5, 3, fire, 0.7);
      m.flame(1.2, 0, 0.9, 1.3, 2.6, fire, 0.7);
      m.lamp(0, 2, 5, fire, { power: 26, range: 24, bloom: 6, energy: 0.8, sparks: 1 });
      m.lamp(0, 10.5, 2.8, fire, { power: 14, range: 16, bloom: 3, energy: 0.4 });
    });
    for (const s of [-1, 1]) {
      const x = s * (wide / 2 - 3.2);
      m.block(x, -0.7, 3.2, 4, 2.3, 3.8, paint.basalt, { bevel: 0.16 });
      m.at(x, 1.6, 3.1, -s * 0.4, 3.3, () => champion(m, iron, soot, { arms: 'hammer', trim: brass }));
      gear(m, s * 8.2, tall * 0.72, 0.2, 2.5, 16);
      lavaFall(m, s * (wide / 2 - 6.6), tall - 2.6, 0.4, 1.6, tall - 2.4);
      m.lamp(x + -s * 1.5, 2.4, 6.4, fire, { power: 10, range: 12, bloom: 2, energy: 0.2 });
    }
  },
};
