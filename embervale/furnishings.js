// Everything that stands against a dungeon wall. A bay is drawn facing +Z with the wall at z = 0 and the
// walkable floor starting at z = `deep`, so nothing here can stand in a fighter's way.
import { paint, daub, dye } from './stonework.js';
import {
  bone, candles, brazier, skull, bones, banner, champion, plinth, coffin, urn, brass, marble, pitch, spirit,
} from './stagecraft.js';
import { forge } from './smeltery.js';
import { ice } from './icework.js';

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
export const themes = { crypt, forge, ice };
export { chandelier, fire } from './stagecraft.js';
export { icicles } from './icework.js';
