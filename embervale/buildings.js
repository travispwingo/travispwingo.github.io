// Six towns, six building traditions. Every house faces +Z and fits the collision circle in realm.js.
import { surface } from './paint.js';
import { ink, plain, glow, snowy } from './masonry.js';
import { palettes, footings, spire } from './joinery.js';
import { lantern, bracket, banner, pennant, ivy } from './fittings.js';
import { brazier } from './furniture.js';
import { hearthHouse, hearthTower, amberHouse, windmill, lookout } from './cottages.js';
import { fenHouse, fenTower, ashHouse, ashTower } from './strongholds.js';
import { violetHouse, violetTower, frostHouse, frostTower } from './spires.js';

const tau = Math.PI * 2;
const { iron, brass } = ink;

export const houses = [hearthHouse, amberHouse, fenHouse, ashHouse, violetHouse, frostHouse];
export const towers = [
  hearthTower,
  (y, n) => (n ? lookout(y) : windmill(y)),
  fenTower,
  ashTower,
  violetTower,
  frostTower,
];
// The town gate stands on the two round footings at x = ±4.1.
export function gatehouse(y, id) {
  const c = y.look ?? palettes[id];
  for (const s of [-1, 1])
    y.at(s * 4.1, 0, 0, 0, () => {
      y.box(c.stone, 0, -0.3, 0, 2.3, 1.5, 2.6, { tile: surface.wall, top: [1.75, 2.05], cell: 1.3 });
      y.box(c.stone, 0, 1.2, 0, 1.65, 4.5, 1.95, { tile: surface.wall, top: [1.5, 1.8], cell: 1.5 });
      y.box(0xb7aca4, 0, 1.1, 0, 1.95, 0.24, 2.25, { tile: surface.rock });
      for (const q of [-1, 1])
        for (const e of [-1, 1])
          y.box(c.stone, q * 0.72, 5.2, e * 0.86, 0.34, 0.55, 0.34, {
            tile: surface.rock,
            top: [0.62, 0.62],
          });
      y.box(0xb7aca4, 0, 5.7, 0, 2.3, 0.3, 2.6, { tile: surface.rock });
      for (const e of [-1, 1])
        y.at(0, 0, 0, e < 0 ? Math.PI : 0, () => banner(y, 0, 5.1, 1.04, 1.15, 3, c.cloth));
      if (id === 3) {
        for (const q of [-1, 1])
          for (const e of [-1, 1])
            y.sweep(
              [
                [q * 0.85, 5.9, e * 1, 0.2],
                [q * 1.05, 6.8, e * 1.2, 0.13],
                [q * 0.8, 7.7, e * 1, 0.01],
              ],
              iron,
              { sides: 6, tile: plain },
            );
        brazier(y, 0, 5.95, 0, 1.25);
      } else {
        y.at(0, 0, 0, Math.PI / 4, () =>
          spire(y, {
            from: 5.85,
            to: id === 5 ? 8.6 : 9.6,
            r: 1.95,
            color: c.roof,
            sides: id === 2 ? 24 : 12,
            rows: 8,
            snow: id === 5,
            tile: id === 2 ? surface.hair : surface.roof,
          }),
        );
        const mast = id === 5 ? 9.7 : 10.7;
        pennant(y, 0.03, mast + 0.6, 0, 1.6, c.cloth);
        y.sweep(
          [
            [0, mast, 0, 0.035],
            [0, mast + 0.7, 0, 0.03],
          ],
          brass,
          { tile: plain },
        );
      }
      if (id !== 3)
        ivy(
          y,
          s * 0.2,
          0,
          1.12,
          1.5,
          3.6,
          0,
          id === 1 ? [0xc9561f, 0xe08a2a, 0x9c3a1c] : id === 5 ? [0xdcecff, 0xb9d5f0, 0xcfe2ee] : undefined,
        );
      footings(y, 2.6, 2.9, 11);
    });
  // Wedge-shaped stones spring from pier to pier.
  const n = 11;
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.5) / n - 0.5) * Math.PI * 0.96;
    const key = k === (n - 1) / 2;
    y.at(
      3.3 * Math.sin(a),
      3.6 + 2.35 * Math.cos(a),
      0,
      0,
      () => {
        y.box(key ? 0xb7aca4 : c.stone, 0, -0.45, 0, key ? 0.8 : 0.72, key ? 1.35 : 1.02, key ? 1.75 : 1.45, {
          tile: surface.rock,
          cell: 2,
          top: [key ? 1.1 : 0.98, key ? 1.75 : 1.45],
        });
      },
      1,
      0,
      -a,
    );
  }
  for (const s of [-1, 1]) {
    y.sweep(
      [
        [s * 3.2, 5.62, 0, 0.2],
        [s * 1.7, 6.5, 0, 0.2],
        [0, 6.95, 0, 0.2],
      ],
      id === 5 ? 0xffffff : c.roof,
      { tile: id === 5 ? snowy : surface.roof, squash: 3.4 },
    );
    for (const e of [-1, 1]) {
      y.at(0, 0, 0, e < 0 ? Math.PI : 0, () => {
        bracket(y, s * 2.72, 4.35, 0.55, 0.62);
        lantern(y, s * 2.72, 4.35, 1.14, 1.05, c.glass, c.light);
      });
    }
  }
  // A gilded sun marks the keystone on both faces.
  for (const e of [-1, 1])
    y.at(0, 6.05, e * 0.9, e < 0 ? Math.PI : 0, () => {
      y.sheet(
        (u, v) => [0.78 * v * Math.sin(-u * tau), 0.78 * v * Math.cos(-u * tau), 0.06],
        c.cloth,
        surface.fabric,
        { sub: [14, 1], flip: true },
      );
      const rim = [];
      for (let k = 0; k <= 14; k++)
        rim.push([0.8 * Math.cos((k * tau) / 14), 0.8 * Math.sin((k * tau) / 14), 0.06, 0.08]);
      y.sweep(rim, brass, { tile: surface.gold });
      for (let k = 0; k < 8; k++) {
        const a = (k * tau) / 8;
        y.part(
          'gem',
          brass,
          0.44 * Math.sin(a),
          0.44 * Math.cos(a),
          0.1,
          0.13,
          k % 2 ? 0.34 : 0.5,
          0.1,
          0,
          0,
          -a,
          surface.gold,
        );
      }
      y.part('gem', c.glass, 0, 0, 0.12, 0.36, 0.44, 0.24, 0, 0, 0, glow);
    });
}
