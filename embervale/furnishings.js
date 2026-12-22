// Everything that stands against a dungeon wall. A bay is drawn facing +Z with the wall at z = 0 and the walkable
// floor starting at z = `deep`, so nothing here can stand in a fighter's way.
import { paint, daub, dye } from './stonework.js';

const bone = daub(0xd9c9a4),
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

// ——— Shared pieces ———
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
function skull(m, x, y, z, size = 1, turn = 0) {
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
function chain(m, x, top, bottom, z, link = 0.2) {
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
function banner(m, x, top, z, w, h, cloth, metal = brass) {
  m.bar([x - w * 0.6, top + 0.02, z], [x + w * 0.6, top + 0.02, z], 0.13, metal);
  for (const s of [-1, 1])
    m.ball(x + s * w * 0.62, top + 0.02, z, 0.24, 0.24, 0.24, metal, { sides: 6, rings: 4 });
  m.hanging(x, top, z, w, h, cloth, { sway: 0.1 });
}
// A standing champion about 2.5 m tall, leaning on a sword or hammer.
// Bronze, stone or ice depends on the materials passed in.
function champion(m, plate, robe, { crown, arms = 'sword', trim = brass, cloak } = {}) {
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
function plinth(m, x, z, w, h, stone, y = 0) {
  m.shade(x, z, w);
  m.block(x, y, z, w * 1.12, h * 0.3, w * 1.0, stone);
  m.block(x, y + h * 0.3, z, w * 0.92, h * 0.5, w * 0.82, stone);
  m.block(x, y + h * 0.8, z, w * 1.04, h * 0.2, w * 0.94, stone);
}

// ——— The Hollow Barrow ———
function coffin(m, x, y, z, turn = 0) {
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
function urn(m, x, y, z, size = 1) {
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
const crypt = {
  bay(m, { width, tall, n, deep, grand }) {
    const y = 0.35,
      kind = n % 3;
    if (kind === 0) {
      const size = grand ? 1.9 : 1.32;
      plinth(m, 0, 0.85, 1.75, 0.8, paint.carved, y);
      m.at(0, y + 0.8, 0.8, 0, size, () =>
        champion(m, marble, marble, { crown: true, trim: marble, cloak: marble }),
      );
      candles(m, -1.15, y, 1.25, 6);
      candles(m, 1.2, y, 1.15, 5);
      m.web(
        [-width / 2 + 0.6, tall - 0.4, 0.08],
        [-width / 2 + 2.2, tall - 0.4, 0.08],
        [-width / 2 + 0.6, tall - 2.2, 0.08],
      );
    } else if (kind === 1) {
      const high = Math.min(tall - 0.7, grand ? 7.6 : 5.2);
      banner(m, 0, high, 0.42, Math.min(2.3, width - 1.6), high - 1.7, paint.crest);
      coffin(m, 0, y, 1.08);
      if (width > 4) {
        candles(m, 1.72, y, 0.6, 7);
        urn(m, -1.8, y, 0.6, 1.1);
      }
    } else {
      bones(m, -0.5, y, 0.95, 1.25);
      brazier(m, Math.min(1.35, width / 2 - 1), y, 1.25, spirit, grand ? 1.35 : 1);
      if (width > 4.4) urn(m, -width / 2 + 1.25, y, 0.6, 1.25);
      m.web(
        [width / 2 - 0.5, tall - 0.3, 0.1],
        [width / 2 - 2.4, tall - 0.3, 0.1],
        [width / 2 - 0.5, tall - 2.6, 0.1],
      );
      m.web([0, y, 0.05], [1.5, y, 0.1], [0, y + 1.4, 0.05]);
    }
    if (deep > 2 && n % 2) bones(m, width / 2 - 1.3, y, 1.4, 0.7);
  },
  // Burial shelves are cut into the passage walls.
  nook(m, { width, n }) {
    const w = Math.min(2.3, width - 1);
    for (const y of [0.55, 1.62]) {
      m.facet(
        [
          [-w / 2, y, 0.02],
          [w / 2, y, 0.02],
          [w / 2, y + 0.78, 0.02],
          [-w / 2, y + 0.78, 0.02],
        ],
        pitch,
        1,
      );
      m.block(0, y - 0.13, 0.13, w + 0.3, 0.14, 0.34, paint.carved);
      if ((n + (y > 1)) % 3) {
        skull(m, -w * 0.36, y, 0.14, 0.9, 0.5);
        for (let i = 0; i < 3; i++)
          m.bar(
            [-w * 0.18, y + 0.05 + i * 0.03, 0.1 + i * 0.06],
            [w * 0.4, y + 0.05 + i * 0.04, 0.12 + i * 0.04],
            0.06,
            bone,
          );
      } else if (y > 1) candles(m, 0, y, 0.14, 5, 0.6);
      else m.web([-w / 2, y + 0.78, 0.2], [w * 0.2, y + 0.78, 0.2], [-w / 2, y, 0.2]);
    }
    m.block(0, 2.42, 0.1, w + 0.3, 0.18, 0.3, paint.carved);
  },
  // The Hollow King's seat, cut from his own tomb.
  throne(m, { deep, wide, tall }) {
    for (let i = 0; i < 4; i++)
      m.block(0, i * 0.32, deep / 2 - i * 0.42, 12.6 - i * 1.5, 0.34, deep - 1.2 - i * 0.7, paint.carved, {
        bevel: 0.09,
        tone: 0.9 + i * 0.06,
      });
    m.at(0, 1.28, 2.9, 0, 1.06, () => {
      m.block(0, 0, 0, 6.2, 0.55, 4.2, paint.castle);
      m.block(0, 0.55, 0.1, 5.2, 1.5, 3.2, paint.carved, { bevel: 0.13 });
      m.block(0, 0.72, 1.78, 5, 0.16, 0.14, brass, { bevel: 0.03 });
      m.block(0, 1.78, 1.78, 5, 0.16, 0.14, brass, { bevel: 0.03 });
      for (const x of [-1.55, 0, 1.55])
        m.block(x, 0.9, 1.7, 0.9, 0.86, 0.14, dye(paint.relief, 0xc9b8e6), {
          fit: true,
          bevel: 0.03,
          tone: 1.2,
        });
      m.block(0, 2.05, 0.2, 3.1, 0.22, 2.9, brass);
      m.block(0, 2.2, 0.3, 2.9, 0.24, 2.6, daub(0x24359a), { bevel: 0.1 });
      m.block(0, 1.6, -1.35, 4.7, 7.4, 1.1, paint.castle, { bevel: 0.16 });
      m.facet(
        [
          [-1.6, 3.1, -0.77],
          [1.6, 3.1, -0.77],
          [1.6, 7.6, -0.77],
          [-1.6, 7.6, -0.77],
        ],
        paint.crest,
        1.25,
        {
          uv: [
            [0.12, 0.93],
            [0.88, 0.93],
            [0.88, 0.02],
            [0.12, 0.02],
          ],
        },
      );
      for (const s of [-1, 1]) {
        m.block(s * 2.02, 1.6, -1.15, 0.72, 8.3, 1.25, paint.carved, { bevel: 0.12 });
        m.block(s * 1.58, 2.4, -0.72, 0.16, 6.2, 0.16, brass);
        m.at(s * 2.02, 9.9, -1.15, 0, 1, () =>
          m.lathe(
            [
              [0.55, 0],
              [0.62, 0.15],
              [0.42, 0.3],
              [0.3, 1.1],
              [0.02, 2.5],
            ],
            6,
            paint.carved,
          ),
        );
        // Two great armrests end in skulls.
        m.block(s * 2.05, 2, 0.5, 1, 1.35, 3.1, paint.carved, { bevel: 0.14 });
        m.block(s * 2.05, 3.35, 0.5, 1.14, 0.2, 3.24, brass);
        skull(m, s * 2.05, 3.3, 1.7, 2.7);
        candles(m, s * 2.05, 3.55, 0.5, 5, 0.36);
        // Ribs of some enormous beast sweep out behind the seat.
        for (let i = 0; i < 6; i++) {
          const lift = 1.6 + i * 1.45,
            out = 2.9 + i * 0.42;
          const path = Array.from({ length: 6 }, (_, k) => {
            const u = k / 5;
            return [s * (1.9 + out * Math.sin(u * 2.1)), lift + 3.1 * u * u + u, -1.7 + 2.1 * u * u];
          });
          m.tube(path, (v) => 0.33 * (1 - v * 0.93) + 0.02, bone, { smooth: 3 });
          m.ball(...path[0], 0.95, 0.95, 0.95, bone);
        }
      }
      m.block(0, 9, -1.3, 4.9, 0.4, 1.4, brass);
      skull(m, 0, 9.1, -0.85, 7.5);
      for (const s of [-1, 1]) m.flame(s * 0.52, 10.15, 0.25, 0.42, 1.1, spirit, 1.8);
      m.lamp(0, 9.9, 2.6, spirit, { power: 13, range: 15, bloom: 3.4, energy: 0.6 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 6 - 0.5) * 1.9;
        m.bar(
          [Math.sin(a) * 0.9, 10.8, -0.9],
          [Math.sin(a) * 1.75, 11.6 + Math.cos(a) * 1.5, -1.05],
          0.34,
          brass,
          { deep: 0.2 },
        );
      }
      m.lamp(0, 5.4, 2.6, spirit, { power: 11, range: 16, bloom: 3.6, energy: 0.34, haze: 0.05 });
    });
    for (const s of [-1, 1]) {
      m.at(s * (wide / 2 - 2.6), 0.35, 2.6, 0, 1, () => {
        plinth(m, 0, 0, 3.6, 1.8, paint.carved);
        m.at(0, 1.8, 0, -s * 0.35, 3.1, () =>
          champion(m, marble, marble, { crown: true, trim: brass, cloak: marble }),
        );
      });
      brazier(m, s * 7, 0.35, deep - 1.6, spirit, 1.9);
      banner(m, s * 5.6, tall - 0.6, 0.55, 2.7, 7.2, paint.crest);
      candles(m, s * 4.6, 0.64, deep - 1.5, 9, 0.8);
      candles(m, s * 3.4, 1.28, deep - 2.9, 8, 0.6);
      bones(m, s * 5.4, 0.35, deep - 2.8, 1.7);
    }
    m.veil(
      [
        [-3.4, 1, 3],
        [3.4, 1, 3],
        [1.5, 18, 2.4],
        [-1.5, 18, 2.4],
      ],
      spirit,
      0.2,
    );
  },
};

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
const forge = {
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

// ——— The Pale Throne ———
function cluster(m, x, y, z, size, count = 7, shine = -0.42) {
  m.shade(x, z, 1.4 * size, 0.4);
  for (let i = 0; i < count; i++) {
    const a = i * 2.4,
      r = 0.42 * size * Math.sqrt(i),
      h = size * (2.6 - i * 0.24) * (0.8 + m.roll() * 0.4);
    m.shard(
      x + Math.cos(a) * r,
      y - 0.1,
      z + Math.sin(a) * r * 0.6,
      size * (0.34 - i * 0.022),
      h,
      i % 4 === 2 ? violet : clear,
      {
        lean: 0.06 + r * 0.36,
        turn: Math.PI / 2 - a,
        shine,
      },
    );
  }
}
function drift(m, x, y, z, w, d, h = 0.5) {
  m.ball(x, y, z, w, h * 2, d, snow, { sides: 12, rings: 5 });
}
export function icicles(m, from, to, y, z, density = 1.7) {
  const n = Math.max(2, Math.round((to - from) * density));
  for (let i = 0; i < n; i++) {
    const h = 0.35 + m.roll() ** 2 * 1.9,
      r = 0.05 + h * 0.055;
    m.at(from + ((i + m.roll()) / n) * (to - from), y - h, z, 0, 1, () =>
      m.lathe(
        [
          [0.008, 0],
          [r * 0.4, h * 0.45],
          [r, h],
        ],
        5,
        { ...clear, tint: 0xd8f7ff, fade: 0x5fa8e6 },
        { tone: (v) => 1.5 - v * 0.7 },
      ),
    );
  }
}
function frozenGuard(m, x, y, z, size = 1) {
  m.shade(x, z, 1.5 * size, 0.4);
  m.at(x, y, z, 0, size, () => {
    m.at(0, 0.2, 0, (m.roll() - 0.5) * 0.5, 1, () =>
      champion(m, dye(paint.steel, 0xa8c8ff), daub(0x2b4fa8), { trim: brass, cloak: daub(0x24359a) }),
    );
    m.block(0, 0, 0, 1.9, 0.24, 1.5, paint.ice);
    const before = m.into;
    m.into = m.glass;
    m.shard(0, 0.05, 0, 1.22, 3.2, { ...clear, tint: 0x4a9ae6 }, { sides: 7, shoulder: 0.84 });
    m.into = before;
    m.lamp(0, 1.6, 1.3, frostlight, { power: 4.4, range: 8, bloom: 1.5, energy: 0.2, haze: 0.12 });
  });
}
const ice = {
  bay(m, { width, tall, n, grand }) {
    const y = 0.35,
      kind = n % 3;
    if (kind === 0) {
      frozenGuard(m, 0, y, 1, grand ? 1.7 : 1.3);
      drift(m, -1.5, y, 0.8, 2.2, 1.4);
      drift(m, 1.5, y, 0.6, 1.8, 1.2, 0.7);
    } else if (kind === 1) {
      const high = Math.min(tall - 0.8, 7);
      banner(m, 0, high, 0.42, Math.min(2.3, width - 1.6), high - 2, paint.frost, dye(brass, 0x9fc4e6));
      cluster(m, -width / 2 + 1.3, y, 0.8, 0.8, 6);
      brazier(m, 0.4, y, 1.15, frostlight, grand ? 1.3 : 1);
      drift(m, 1.5, y, 0.5, 2.6, 1.3, 0.6);
    } else {
      cluster(m, 0.1, y, 0.95, grand ? 2.1 : 1.45, 9);
      m.lamp(0.2, 2.2, 2, aurora, { power: 8, range: 12, bloom: 2.6, energy: 0.32 });
      drift(m, -0.6, y, 1.2, 3, 1.5, 0.35);
    }
    icicles(m, -width / 2 + 0.7, width / 2 - 0.7, tall - 0.3, 0.42);
  },
  nook(m, { width, n }) {
    if (n % 2) {
      cluster(m, 0, 0, 0.18, 0.62, 5);
      m.lamp(0, 1.2, 0.8, n % 4 === 1 ? frostlight : aurora, {
        power: 5.5,
        range: 9,
        bloom: 1.7,
        energy: 0.4,
      });
    } else {
      drift(m, 0, 0, 0, width * 0.8, 0.9, 0.5);
      icicles(m, -width / 2 + 0.4, width / 2 - 0.4, 2.7, 0.2, 2.2);
    }
  },
  // A frozen wave of spires, taller than the hall it broke into.
  throne(m, { deep, wide, tall }) {
    for (let i = 0; i < 5; i++)
      m.block(0, i * 0.32, deep / 2 - i * 0.42, 14 - i * 1.6, 0.34, deep - 1.2 - i * 0.7, paint.ice, {
        bevel: 0.1,
        tone: 0.95 + i * 0.07,
      });
    m.at(0, 1.6, 2.9, 0, 1, () => {
      m.block(0, 0, 0, 5.8, 0.7, 4, paint.ice, { bevel: 0.16 });
      m.block(0, 0.7, 0.1, 4.6, 1.3, 3, paint.ice, { bevel: 0.2, tone: 1.1 });
      m.block(0, 2, 0.2, 3, 0.2, 2.7, dye(paint.steel, 0xbfe2ff));
      m.block(0, 2.2, 0.3, 2.7, 0.2, 2.4, daub(0x26389f), { bevel: 0.08 });
      m.block(0, 1.6, -1.2, 3.9, 6.6, 0.9, paint.ice, { bevel: 0.2, tone: 1.1 });
      m.facet(
        [
          [-1.35, 2.9, -0.72],
          [1.35, 2.9, -0.72],
          [1.35, 6.9, -0.72],
          [-1.35, 6.9, -0.72],
        ],
        paint.frost,
        1.3,
        {
          uv: [
            [0.12, 0.66],
            [0.88, 0.66],
            [0.88, 0.02],
            [0.12, 0.02],
          ],
        },
      );
      for (const s of [-1, 1]) {
        m.block(s * 1.95, 2, 0.4, 0.95, 1.3, 2.9, paint.ice, { bevel: 0.18, tone: 1.15 });
        m.block(s * 1.95, 3.3, 0.4, 1.05, 0.16, 3, dye(paint.steel, 0xbfe2ff));
        m.shard(s * 1.95, 3.3, 1.55, 0.42, 1.7, violet, { shine: -0.8 });
      }
      for (let i = -7; i <= 7; i++) {
        const k = Math.abs(i),
          h = (15.5 - k * 1.25) * (0.88 + 0.12 * Math.cos(i * 5));
        m.shard(i * 0.62, 0.4, -1.9 - (k % 2) * 0.45, 0.95 - k * 0.03, h, k % 3 === 1 ? violet : clear, {
          turn: Math.PI / 2,
          lean: i * 0.1,
          shine: -0.4,
        });
      }
      for (let i = -4; i <= 4; i++)
        if (i)
          m.shard(
            i * 1.1 + Math.sign(i) * 1.8,
            -0.6,
            -0.4 + Math.abs(i) * 0.3,
            0.5,
            4.8 - Math.abs(i) * 0.55,
            clear,
            { turn: Math.PI / 2, lean: i * 0.14, shine: -0.4 },
          );
      m.lamp(0, 5, 2.7, frostlight, { power: 17, range: 18, bloom: 4, energy: 0.4, haze: 0.06 });
      m.lamp(0, 11, 1.2, aurora, { power: 20, range: 19, bloom: 5, energy: 0.4, haze: 0.08 });
    });
    for (const s of [-1, 1]) {
      frozenGuard(m, s * 8.6, 0.35, 5.2, 2.3);
      frozenGuard(m, s * (wide / 2 - 5.6), 0.35, 3, 3);
      brazier(m, s * 6.2, 0.35, deep - 1.3, frostlight, 1.8);
      cluster(m, s * (wide / 2 - 2), 0.35, 2.4, 3, 9);
      drift(m, s * 10, 0.35, 2.2, 7, 4, 0.9);
    }
    m.veil(
      [
        [-4.5, 1.5, 3.4],
        [4.5, 1.5, 3.4],
        [2, 21, 1.6],
        [-2, 21, 1.6],
      ],
      frostlight,
      0.26,
    );
  },
};
export const themes = { crypt, forge, ice };
