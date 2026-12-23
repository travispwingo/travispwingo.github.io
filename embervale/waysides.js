// What travellers leave beside a road.
import { surface } from './paint.js';
import { siteOf, waterAt } from './realm.js';
import { plain } from './masonry.js';
import { ivy, lantern, post, sign } from './fittings.js';
import { barrel, cart, crate, menhir, signpost } from './furniture.js';
import { bands, column, ruinedArch } from './setpieces.js';
import { storied } from './haunts.js';
import { graveyards } from './plots.js';

function brokenWall(y, color, leaf) {
  const steps = [2.4, 1.9, 2.2, 1.2, 0.7];
  steps.forEach((h, k) =>
    y.box(color, (k - 2) * 1.15, -0.3, 0.06 * Math.sin(k * 3), 1.17, h + 0.3, 0.75, {
      tile: surface.wall,
      cell: 1.15,
      top: [1.17, 0.66],
    }),
  );
  y.rock(3, 0.1, 0.7, 0.9, 0.6, 0.8, 1, color, true);
  y.rock(2, 0.1, 1.1, 0.6, 0.45, 0.6, 2, color, true);
  ivy(y, -1.4, 0, 0.4, 2, 2.3, 0, leaf);
  y.leaves((u, v) => [(u - 0.5) * 5.6, 2.35 - Math.max(0, u - 0.45) * 2.7, (v - 0.5) * 0.7], 70, {
    size: 0.24,
    tints: leaf,
    spread: 2,
  });
}
function fallenColumn(y, color, leaf) {
  y.at(0, 0, 0, 0, () => column(y, 1.7, color, true, leaf));
  for (let k = 0; k < 3; k++)
    y.at(
      1.7 + k * 1.35,
      0.5,
      0.3 - k * 0.1,
      0,
      () =>
        y.drum(
          color,
          0,
          0,
          [
            [-0.55, 0],
            [-0.54, 0.54],
            [0.55, 0.53],
            [0.56, 0],
          ],
          { sides: 10, across: 5, tile: surface.wall },
        ),
      1,
      0.05,
      Math.PI / 2 + 0.06 * k,
    );
  y.leaves((u, v) => [1 + u * 4, 1.06, (v - 0.5) * 0.8], 40, { size: 0.24, tints: leaf, spread: 2 });
}
// A weathered guardian who still holds up a lamp.
function wayshrine(y, color, leaf, tint) {
  y.box(color, 0, -0.3, 0, 1.7, 0.8, 1.5, { tile: surface.rock });
  y.drum(
    color,
    0,
    0,
    [
      [0.45, 0.55],
      [1.2, 0.42],
      [2, 0.46],
      [2.35, 0.24],
      [2.45, 0.2],
      [2.75, 0.32],
      [3, 0.24],
      [3.15, 0],
    ],
    { sides: 9, across: 3, tile: surface.rock },
  );
  y.part('ball', 0x2a2028, 0, 2.7, 0.2, 0.36, 0.42, 0.26, 0, 0, 0, plain);
  for (const s of [-1, 1])
    y.sweep(
      [
        [s * 0.42, 2.05, 0, 0.17],
        [s * 0.5, 1.6, 0.35, 0.13],
        [s * 0.1, 1.55, 0.62, 0.11],
      ],
      color,
      { sides: 6, tile: surface.rock },
    );
  lantern(y, 0, 1.72, 0.7, 0.62, tint);
  y.leaves((u, v) => [(u - 0.5) * 1.8, 0.52, (v - 0.5) * 1.6], 40, { size: 0.22, tints: leaf, spread: 2 });
}
const roadside = [signpost, wayshrine, brokenWall, cart, menhir, ruinedArch, fallenColumn, post];
// One arm of a zone's crossroads. `dir` 0–3 runs north, east, south, west from the town.
export function wayside(y, zone, dir, ground, lamp) {
  const { leaf } = bands[zone.id];
  const wall = [0x9b9590, 0x9a8a78, 0x6f8580, 0x6a565e, 0xa99bc0, 0x9fb0c4][zone.id];
  const north = dir % 2 === 0,
    sign = dir === 0 || dir === 3 ? -1 : 1,
    yard = graveyards[zone.id];
  const blocked = [
    siteOf(zone.id, 'camp'),
    siteOf(zone.id, 'den'),
    siteOf(zone.id, 'lair'),
    siteOf(zone.id, 'portal'),
  ].filter(Boolean);
  for (let k = 0; k < 6; k++) {
    const along = sign * (dir === 1 && k === 0 ? 38 : 27 + k * 10.5);
    const side = (k + dir) % 2 ? 1 : -1;
    const off = side * (4.7 + 0.5 * (k % 3));
    const curve = north ? 2.1 * Math.sin((zone.z + along) * 0.07) : 2.25 * Math.sin((zone.x + along) * 0.1);
    const x = north ? curve + off : along,
      z = north ? along : curve + off;
    // Nothing may stand before a dungeon avenue, on either side of the road.
    const room = (s) => s.r + (s.kind === 'portal' ? 9 : 4);
    if (blocked.some((s) => Math.hypot(zone.x + x - s.x, zone.z + z - s.z) < room(s))) continue;
    if (waterAt(zone.x + x, zone.z + z, 2.4) || storied(zone.id, x, z, 2)) continue;
    if (Math.max(Math.abs(x - yard.x), Math.abs(z - yard.z)) < yard.half + 2.4) continue;
    // Face the travellers on the road.
    const yaw = north ? (side > 0 ? -Math.PI / 2 : Math.PI / 2) : side > 0 ? Math.PI : 0;
    const kind = k === 0 ? 0 : k === 3 ? 7 : 1 + ((k * 2 + dir * 3 + zone.id) % 6);
    const h = Math.min(
      ground(x, z),
      ground(x + 0.8, z),
      ground(x - 0.8, z),
      ground(x, z + 0.8),
      ground(x, z - 0.8),
    );
    y.at(x, h, z, yaw, () => y.lightly(() => {
      const draw = roadside[kind];
      if (draw === signpost) signpost(y);
      else if (draw === cart) {
        cart(y, 0, 0.05, 0, 1.2, { broken: true, load: zone.id % 2 ? 'goods' : null });
        crate(y, 1.6, 0, 0.8, 0.65, 0.5);
        barrel(y, 1.9, 0, -0.4, 0.85, true);
      } else if (draw === menhir) {
        menhir(y, 0, 0, 3.1, 0, lamp.light, wall, leaf);
        menhir(y, 1.7, -0.6, 2, 0.5, null, wall, leaf);
        menhir(y, -1.5, -0.7, 1.5, -0.5, null, wall, leaf);
      } else if (draw === post) post(y, 0, 0, { tint: lamp.tint, light: lamp.light, yaw: Math.PI / 2 });
      else if (draw === ruinedArch) y.at(0, 0, -1.4, 0.2, () => ruinedArch(y, wall, leaf, 0.65));
      else draw(y, wall, leaf, lamp.tint);
    }));
  }
}
