// Pieces and dyes that the dungeons share: lights, statues, bones, banners and coffins.
import { paint, daub, dye } from './stonework.js';

export const bone = daub(0xd9c9a4),
  wax = daub(0xf4dfb0),
  iron = daub(0x6a6478, 0.45),
  soot = daub(0x39323f, 0.3),
  brass = daub(0xc98f35, 0.6),
  leather = daub(0x6b3a22),
  snow = daub(0xdcf1ff, 0.15),
  marble = daub(0x5c5684),
  pitch = daub(0x0b0912),
  timber = dye(paint.timber, 0xb09a8c),
  clear = { ...daub(0x0d46c2, 1, 5), fade: 0x86ecff },
  violet = { ...daub(0x3a20b4, 1, 5), fade: 0xd38dff },
  molten = (pace) => ({ ...paint.lava, gloss: pace });
export const fire = 0xff7a22,
  amber = 0xffa448,
  spirit = 0x27e0cc,
  frostlight = 0x3aa8ff,
  aurora = 0xb46bff;

export function candles(m, x, y, z, count, spread = 0.5) {
  m.at(x, y, z, 0, 1, () => {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        r = spread * Math.sqrt(i / count),
        h = 0.16 + m.roll() * 0.42 * (1 - i / count / 2),
        w = 0.045 + m.roll() * 0.035;
      const cx = Math.cos(a) * r,
        cz = Math.sin(a) * r * 0.6;
      m.at(cx, 0, cz, 0, 1, () =>
        m.lathe(
          [
            [w * 2, 0],
            [w * 1.3, 0.03],
            [w, 0.07],
            [w, h],
            [0.01, h + 0.01],
          ],
          6,
          wax,
          { tone: (v) => 0.65 + v * 1.1 },
        ),
      );
      m.flame(cx, h, cz, 0.1, 0.27, amber, 1.5);
    }
    m.lamp(0, 0.75, 0.2, amber, { power: 2.5, range: 8, bloom: 1.1, energy: 0.4, haze: 0.2 });
  });
}
export function brazier(m, x, y, z, colour, size = 1) {
  m.shade(x, z, 1.1 * size);
  m.at(x, y, z, 0, size, () => {
    m.lathe(
      [
        [0.42, 0],
        [0.42, 0.1],
        [0.16, 0.18],
        [0.12, 0.7],
        [0.2, 0.78],
        [0.12, 0.86],
        [0.3, 0.95],
      ],
      8,
      iron,
    );
    m.lathe(
      [
        [0.24, 0.92],
        [0.55, 1.1],
        [0.66, 1.36],
        [0.72, 1.38],
        [0.7, 1.46],
        [0.55, 1.42],
        [0.1, 1.3],
      ],
      10,
      iron,
    );
    m.lathe(
      [
        [0.68, 1.24],
        [0.73, 1.27],
        [0.68, 1.31],
      ],
      10,
      brass,
    );
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.78;
      m.bar(
        [Math.sin(a) * 0.58, 1.2, Math.cos(a) * 0.58],
        [Math.sin(a) * 0.86, 1.78, Math.cos(a) * 0.86],
        0.1,
        brass,
      );
    }
    m.flame(0, 1.32, 0, 0.62 * size, 1.7 * size, colour, 1.05);
    m.flame(0.16, 1.32, 0.05, 0.36 * size, 1.15 * size, colour, 0.8);
    m.lamp(0, 2.1, 0.3, colour, {
      power: 9.5 * size,
      range: 12 + 3 * size,
      bloom: 2.6 * size,
      energy: 0.75,
      sparks: 1,
    });
  });
}
export function skull(m, x, y, z, size = 1, turn = 0) {
  m.at(x, y, z, turn, size, () => {
    m.ball(0, 0.17, -0.02, 0.3, 0.29, 0.35, bone, { sides: 7, rings: 5 });
    m.block(0, 0.01, 0.09, 0.17, 0.11, 0.16, bone, { bevel: 0.03 });
    for (const s of [-1, 1]) m.ball(s * 0.07, 0.165, 0.135, 0.085, 0.09, 0.06, pitch, { sides: 5, rings: 3 });
  });
}
export function bones(m, x, y, z, size = 1) {
  m.shade(x, z, 1.1 * size, 0.45);
  m.at(x, y, z, m.roll() * 6, size, () => {
    m.ball(0, 0, 0, 1.5, 0.42, 1.2, daub(0x8c7d68), { sides: 9, rings: 4 });
    for (let i = 0; i < 9; i++) {
      const a = m.roll() * 6.3,
        r = m.roll() * 0.55,
        w = 0.3 + m.roll() * 0.2,
        px = Math.cos(a) * r,
        pz = Math.sin(a) * r,
        q = m.roll() * 3.1;
      const from = [px - Math.cos(q) * w, 0.16 + m.roll() * 0.12, pz - Math.sin(q) * w],
        to = [px + Math.cos(q) * w, 0.17 + m.roll() * 0.14, pz + Math.sin(q) * w];
      m.bar(from, to, 0.07, bone, { bevel: 0.025 });
      for (const e of [from, to]) m.ball(...e, 0.14, 0.11, 0.12, bone, { sides: 5, rings: 3 });
    }
    for (let i = 0; i < 4; i++)
      skull(m, (m.roll() - 0.5) * 0.9, 0.16 + (i % 2) * 0.13, (m.roll() - 0.5) * 0.7, 0.95, m.roll() * 6);
  });
}
export function chain(m, x, top, bottom, z, link = 0.2) {
  for (let y = bottom, i = 0; y < top; y += link * 1.35, i++)
    m.block(x, y, z, i % 2 ? link * 0.7 : link * 0.24, link * 1.7, i % 2 ? link * 0.24 : link * 0.7, soot, {
      bevel: 0.03,
      tone: 1.2,
    });
}
export function chandelier(m, theme, x, y, z, top, size = 1) {
  m.at(x, y, z, 0, 1, () => {
    chain(m, 0, top - y, 1 * size, 0, 0.3);
    if (theme === 'ice') {
      for (let i = 0; i < 9; i++) {
        const a = i * 0.7,
          r = i ? 0.7 * size : 0;
        m.shard(
          Math.cos(a) * r,
          0.9 * size,
          Math.sin(a) * r,
          0.22 * size,
          (i ? 1.5 : 2.7) * size,
          i % 3 ? clear : violet,
          { lean: Math.PI - 0.2, turn: Math.PI / 2 - a, shine: -0.7 },
        );
      }
      m.lathe(
        [
          [0.95 * size, 0.7 * size],
          [1.04 * size, 0.8 * size],
          [0.95 * size, 0.95 * size],
        ],
        12,
        dye(paint.steel, 0xa9d9ff),
      );
      m.lamp(0, -0.6, 0, frostlight, { power: 11, range: 17, bloom: 2.6, energy: 0.5 });
      return;
    }
    if (theme === 'forge') {
      // A crucible of molten metal on its way to the moulds.
      m.lathe(
        [
          [0.3, -0.9],
          [0.8, -0.72],
          [1.05, -0.1],
          [1.1, 0.35],
          [1.24, 0.4],
          [1.2, 0.56],
          [0.98, 0.5],
        ].map((p) => p.map((n) => n * size)),
        12,
        soot,
      );
      m.lathe(
        [
          [1.12 * size, 0.05],
          [1.18 * size, 0.12],
          [1.12 * size, 0.2],
        ],
        12,
        brass,
      );
      m.lathe(
        [
          [1.02 * size, 0.42 * size],
          [0.01, 0.5 * size],
        ],
        12,
        molten(0.05),
        { shine: 1.1 },
      );
      for (let i = 0; i < 3; i++) {
        const a = i * 2.09;
        m.bar(
          [Math.sin(a) * 1.1 * size, 0.5 * size, Math.cos(a) * 1.1 * size],
          [0, 1.9 * size, 0],
          0.1,
          iron,
        );
      }
      m.flame(0, 0.4 * size, 0, 0.8 * size, 1 * size, fire, 0.5);
      m.lamp(0, -1.2, 0, fire, { power: 9, range: 16, bloom: 2.2, energy: 0.4, haze: 0.06, sparks: 1 });
      return;
    }
    const n = 10,
      r = 1.35 * size;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        b = ((i + 1) / n) * Math.PI * 2;
      const from = [Math.cos(a) * r, 0, Math.sin(a) * r],
        to = [Math.cos(b) * r, 0, Math.sin(b) * r];
      m.bar(from, to, 0.13, iron, { deep: 0.22 });
      if (i % 2) continue;
      m.bar(from, [0, 1.5 * size, 0], 0.05, soot);
      m.lathe(
        [
          [0.16, 0],
          [0.2, 0.09],
        ],
        6,
        brass,
      );
      m.at(from[0], 0.08, from[2], 0, 1, () => {
        m.lathe(
          [
            [0.17, 0],
            [0.2, 0.08],
            [0.07, 0.09],
            [0.065, 0.42],
            [0.01, 0.43],
          ],
          6,
          wax,
          { tone: (v) => 0.6 + v },
        );
        m.flame(0, 0.42, 0, 0.14, 0.38, amber, 1.5);
      });
    }
    m.lamp(0, 0, 0, amber, { power: 8.5, range: 15, bloom: 2.4, energy: 0.42 });
  });
}
export function banner(m, x, top, z, w, h, cloth, metal = brass) {
  m.bar([x - w * 0.6, top + 0.02, z], [x + w * 0.6, top + 0.02, z], 0.13, metal);
  for (const s of [-1, 1])
    m.ball(x + s * w * 0.62, top + 0.02, z, 0.24, 0.24, 0.24, metal, { sides: 6, rings: 4 });
  m.hanging(x, top, z, w, h, cloth, { sway: 0.1 });
}
// A standing champion about 2.5 m tall, leaning on a sword or hammer.
// Bronze, stone or ice depends on the materials passed in.
export function champion(m, plate, robe, { crown, arms = 'sword', trim = brass, cloak } = {}) {
  for (const s of [-1, 1]) {
    m.block(s * 0.24, 0, 0.1, 0.3, 0.2, 0.58, plate, { bevel: 0.08 });
    m.at(s * 0.23, 0.16, 0, 0, 1, () => {
      m.lathe(
        [
          [0.16, 0],
          [0.12, 0.18],
          [0.19, 0.42],
          [0.15, 0.56],
          [0.22, 0.62],
          [0.2, 0.74],
          [0.24, 1],
        ],
        8,
        plate,
      );
      m.lathe(
        [
          [0.17, 0.02],
          [0.2, 0.05],
          [0.17, 0.08],
        ],
        8,
        trim,
      );
    });
    // Layered pauldrons slope away from the neck.
    m.at(
      s * 0.5,
      1.72,
      0,
      0,
      1,
      () => {
        // Three lames, each a shallow cap with a turned rim.
        for (let i = 0; i < 3; i++)
          m.at(s * i * 0.045, 0.02 - i * 0.12, 0, 0, [1 - i * 0.12, 1, 1.12 - i * 0.12], () => {
            m.lathe(
              [
                [0.27, -0.09],
                [0.28, -0.05],
                [0.24, 0.06],
                [0.13, 0.16],
                [0.01, 0.19],
              ],
              9,
              plate,
              { tone: (v) => 0.72 + v * 0.5 - i * 0.08 },
            );
            m.lathe(
              [
                [0.27, -0.1],
                [0.3, -0.08],
                [0.27, -0.05],
              ],
              9,
              trim,
            );
          });
      },
      0,
      -s * 0.38,
    );
    const elbow = [s * 0.64, 1.22, 0.02],
      hand = [s * 0.09, 1.08, 0.47];
    m.tube([[s * 0.54, 1.6, 0], elbow, [s * 0.4, 1.1, 0.34], hand], (v) => 0.095 - 0.03 * v, plate, {
      sides: 7,
    });
    m.shard(elbow[0], elbow[1] - 0.09, elbow[2] - 0.05, 0.12, 0.2, plate, { sides: 5 });
    m.ball(hand[0], hand[1] + (s > 0 ? 0.09 : -0.03), hand[2], 0.2, 0.17, 0.19, plate, { sides: 7 });
  }
  // A long tabard hangs in folds from a drawn-in waist.
  m.sheet(
    18,
    5,
    robe,
    (u, v) => {
      const a = (0.5 - u) * Math.PI * -2,
        fold = 1 + 0.09 * Math.sin(a * 9) * (1 - v),
        r = (0.47 - 0.17 * v ** 0.7) * fold;
      return [Math.sin(a) * r, 0.34 + v * 0.85, Math.cos(a) * r * 0.78];
    },
    {
      uv: (u, v) => [u * 1.6, -v * 0.6],
      tone: (u, v) => 0.75 + 0.35 * v + 0.2 * Math.sin((0.5 - u) * Math.PI * -18),
    },
  );
  m.at(0, 1.12, 0, 0, [1, 1, 0.74], () =>
    m.lathe(
      [
        [0.31, 0],
        [0.34, 0.12],
        [0.47, 0.42],
        [0.46, 0.62],
        [0.27, 0.76],
        [0.14, 0.82],
      ],
      10,
      plate,
      { smooth: true },
    ),
  );
  m.at(0, 1.12, 0, 0, [1, 1, 0.78], () =>
    m.lathe(
      [
        [0.32, -0.04],
        [0.37, 0.02],
        [0.32, 0.1],
      ],
      10,
      trim,
    ),
  );
  m.block(0, 1.44, 0.3, 0.42, 0.3, 0.14, plate, { bevel: 0.1, tone: 1.1 });
  m.shard(0, 1.52, 0.36, 0.07, 0.16, trim, { sides: 4 });
  if (cloak)
    m.sheet(
      14,
      6,
      cloak,
      (u, v) => {
        const x = (0.5 - u) * (1.45 - 0.45 * v),
          fold = Math.sin(u * 34) * 0.06 * (1.1 - v);
        return [x, 0.05 + v * 1.75, -0.24 - 0.34 * (1 - v) ** 1.5 + fold + 0.28 * Math.abs(u - 0.5)];
      },
      { uv: (u, v) => [u, -v * 1.4], tone: (u, v) => 0.75 + 0.3 * v + 0.2 * Math.sin(u * 34) },
    );
  if (cloak)
    m.sheet(
      14,
      6,
      cloak,
      (u, v) => {
        const x = (u - 0.5) * (1.45 - 0.45 * v),
          fold = Math.sin((1 - u) * 34) * 0.06 * (1.1 - v);
        return [x, 0.05 + v * 1.75, -0.22 - 0.34 * (1 - v) ** 1.5 + fold + 0.28 * Math.abs(u - 0.5)];
      },
      { uv: (u, v) => [u, -v * 1.4], tone: (u, v) => 0.55 + 0.3 * v },
    );
  // The face is a dark slit below a heavy brow.
  m.at(0, 1.93, 0.03, 0, 1, () => {
    m.lathe(
      [
        [0.15, 0],
        [0.2, 0.08],
        [0.23, 0.24],
        [0.2, 0.38],
        [0.12, 0.46],
        [0.01, 0.49],
      ],
      10,
      plate,
      { smooth: true },
    );
    for (const s of [-1, 1]) {
      m.block(s * 0.09, 0.19, 0.185, 0.13, 0.05, 0.09, pitch, { bank: s * 0.2, bevel: 0.01 });
      m.block(s * 0.14, 0, 0.14, 0.1, 0.18, 0.15, plate, { turn: s * 0.5, bevel: 0.03, tone: 1.1 });
    }
    m.block(0, 0.03, 0.22, 0.05, 0.28, 0.08, trim, { bevel: 0.02 });
    m.at(0, 0.23, 0, 0, 1, () =>
      m.lathe(
        [
          [0.235, 0],
          [0.265, 0.04],
          [0.235, 0.09],
        ],
        10,
        trim,
      ),
    );
    if (crown)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        m.at(
          Math.sin(a) * 0.235,
          0.28,
          Math.cos(a) * 0.235,
          a,
          1,
          () =>
            m.lathe(
              [
                [0.06, 0],
                [0.045, 0.12],
                [0.004, i % 3 ? 0.28 : 0.42],
              ],
              4,
              trim,
            ),
          0.16,
        );
      }
    else
      m.tube(
        [
          [0, 0.34, 0.2],
          [0, 0.56, 0.08],
          [0, 0.56, -0.14],
          [0, 0.3, -0.27],
        ],
        (v) => 0.035 + 0.05 * Math.sin(v * 3),
        trim,
        { sides: 5 },
      );
  });
  if (arms === 'sword') {
    m.block(0, 0.02, 0.5, 0.17, 0.96, 0.05, plate, { bevel: 0.03, tone: 1.35 });
    m.block(0, 0.93, 0.5, 0.58, 0.09, 0.12, trim);
    m.block(0, 1.0, 0.5, 0.08, 0.3, 0.08, leather);
    m.ball(0, 1.35, 0.5, 0.15, 0.15, 0.15, trim, { sides: 7 });
  } else {
    m.bar([0, 0.5, 0.5], [0, 1.4, 0.5], 0.1, timber);
    m.block(0, 0, 0.52, 0.96, 0.52, 0.5, plate, { bevel: 0.1 });
    for (const s of [-1, 1]) m.block(s * 0.34, -0.01, 0.52, 0.1, 0.55, 0.55, trim, { bevel: 0.03 });
  }
}
export function plinth(m, x, z, w, h, stone, y = 0) {
  m.shade(x, z, w);
  m.block(x, y, z, w * 1.12, h * 0.3, w * 1.0, stone);
  m.block(x, y + h * 0.3, z, w * 0.92, h * 0.5, w * 0.82, stone);
  m.block(x, y + h * 0.8, z, w * 1.04, h * 0.2, w * 0.94, stone);
}
// ——— The Hollow Barrow ———
export function coffin(m, x, y, z, turn = 0) {
  m.shade(x, z, 1.7);
  m.at(x, y, z, turn, 1, () => {
    m.block(0, 0, 0, 2.7, 0.2, 1.24, paint.carved);
    m.block(0, 0.2, 0, 2.36, 0.66, 0.96, paint.castle, { bevel: 0.05 });
    for (const s of [-1, 1]) m.block(s * 1.16, 0.2, 0, 0.22, 0.7, 1.12, paint.carved);
    m.facet(
      [
        [-0.42, 0.24, 0.5],
        [0.42, 0.24, 0.5],
        [0.42, 0.84, 0.5],
        [-0.42, 0.84, 0.5],
      ],
      dye(paint.relief, 0xa79bc8),
      1.2,
      {
        uv: [
          [0, 1],
          [1, 1],
          [1, 0],
          [0, 0],
        ],
      },
    );
    m.block(0, 0.88, 0, 2.66, 0.17, 1.18, marble);
    m.block(0, 1.02, 0, 2.5, 0.035, 1.02, brass, { bevel: 0.01 });
    // The dead knight sleeps in relief on the lid.
    m.ball(-0.86, 1.18, 0, 0.36, 0.3, 0.32, marble, { sides: 7 });
    m.ball(-0.32, 1.1, 0, 0.86, 0.4, 0.62, marble, { sides: 8 });
    m.ball(0.5, 1.06, 0, 1.3, 0.28, 0.44, marble, { sides: 8 });
    m.bar([-0.5, 1.29, 0], [0.62, 1.22, 0], 0.09, brass, { deep: 0.04 });
    m.block(-0.36, 1.25, 0, 0.06, 0.06, 0.36, brass, { bevel: 0.015 });
  });
}
export function urn(m, x, y, z, size = 1) {
  m.shade(x, z, 0.6 * size);
  m.at(x, y, z, 0, size, () => {
    m.lathe(
      [
        [0.17, 0],
        [0.2, 0.05],
        [0.13, 0.12],
        [0.33, 0.42],
        [0.34, 0.6],
        [0.16, 0.8],
        [0.22, 0.86],
        [0.03, 0.98],
      ],
      9,
      dye(paint.carved, 0x4d6f86),
    );
    m.lathe(
      [
        [0.34, 0.5],
        [0.36, 0.54],
        [0.34, 0.58],
      ],
      9,
      brass,
    );
  });
}
