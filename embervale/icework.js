// What stands against the walls of the ice cavern: crystals, icicles, drifts and frozen guards.
import { paint, daub, dye } from './stonework.js';
import { brazier, banner, champion, brass, snow, clear, violet, frostlight, aurora } from './stagecraft.js';

// ——— The Unlit Hall ———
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
// Soot under frost, and how the logs of the last fire lie: middle, turn and half the length.
const cold = dye(paint.basalt, 0x8fa6c8),
  last = [
    [-0.3, 0.75, -0.45, 0.12, 1.5],
    [0.35, 0.8, 0.1, -0.2, 1.4],
    [0, 1.2, -0.2, 0.42, 1.25],
  ];
export const ice = {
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
  // The hearth that warmed the first Wardens. It went out, and the winter broke in behind it.
  throne(m, { deep, wide, tall }) {
    for (let i = 0; i < 5; i++)
      m.block(0, i * 0.32, deep / 2 - i * 0.42, 14 - i * 1.6, 0.34, deep - 1.2 - i * 0.7, paint.ice, {
        bevel: 0.1,
        tone: 0.95 + i * 0.07,
      });
    m.at(0, 1.6, 2.9, 0, 1, () => {
      m.block(0, 0, 0.4, 7.6, 0.4, 4.4, paint.slab, { bevel: 0.12, tone: 0.9 });
      // The dark mouth, with the logs of the last fire in it.
      m.block(0, 0.4, -1.5, 5.2, 5.2, 0.4, cold, { tone: 0.5 });
      drift(m, 0, 0.4, -0.3, 3.8, 1.7, 0.34);
      for (const [x, y, z, turn, long] of last)
        m.bar(
          [x - Math.cos(turn) * long, y, z - Math.sin(turn) * long],
          [x + Math.cos(turn) * long, y + 0.16, z + Math.sin(turn) * long],
          0.5,
          cold,
          { bevel: 0.14 },
        );
      for (const s of [-1, 1]) {
        m.block(s * 1.5, 0.4, 0.55, 0.2, 1.5, 0.2, brass, { bevel: 0.04 });
        m.ball(s * 1.5, 1.95, 0.55, 0.42, 0.42, 0.42, brass, { sides: 8, rings: 6 });
        m.block(s * 2.9, 0.4, 0, 1.7, 0.7, 2.9, paint.castle, { bevel: 0.14, tone: 0.95 });
        m.block(s * 2.9, 1.1, -0.05, 1.35, 3.7, 2.5, paint.castle, { bevel: 0.12, tone: 1.05 });
        m.block(s * 2.9, 4.8, 0.05, 1.8, 0.6, 3, paint.slab, { bevel: 0.14, tone: 1.1 });
        m.shard(s * 3.5, 5.9, 0.9, 0.36, 1.6, violet, { shine: -0.8 });
      }
      // The mantel. Snow lies where the cups of the Wardens stood.
      m.block(0, 5.4, 0.15, 8.4, 0.7, 3.4, paint.slab, { bevel: 0.18, tone: 1.15 });
      m.block(0, 5.98, 0.5, 8.5, 0.16, 2.9, dye(brass, 0x9fc4e6), { bevel: 0.05 });
      drift(m, -1.6, 6.1, 0.8, 3.4, 1.6, 0.26);
      drift(m, 2, 6.1, 0.7, 2.6, 1.5, 0.2);
      m.at(0, 3.45, 1.55, 0, 1, () => icicles(m, -2.1, 2.1, 1.95, 0, 2.4));
      m.block(0, 6.1, -0.5, 5.8, 2, 2, paint.castle, { bevel: 0.2 });
      m.block(0, 8.1, -0.7, 4.4, 2.2, 1.6, paint.castle, { bevel: 0.2, tone: 1.1 });
      m.facet(
        [
          [-1.05, 6.3, 0.54],
          [1.05, 6.3, 0.54],
          [1.05, 8, 0.54],
          [-1.05, 8, 0.54],
        ],
        paint.crest,
        1.1,
        {
          uv: [
            [0.04, 0.96],
            [0.96, 0.96],
            [0.96, 0.04],
            [0.04, 0.04],
          ],
        },
      );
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
