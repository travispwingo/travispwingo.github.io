// Raises towns and wilderness sites one at a time, nearest first, so entering the world stays quick.
import { zones, settlements, sites } from './realm.js';
import { Yard } from './masonry.js';
import { houses, towers, gatehouse, palettes } from './buildings.js';
import { gnarledTree, archStump } from './framing.js';
import { leafMaterial } from './woodland.js';
import { post, fence, well, stall, smithy, trough, noticeboard, bench, hay } from './furniture.js';
import { camp, den, lair, facade, wayside, facing } from './sites.js';
import { ink } from './masonry.js';
import { surface } from './paint.js';
import { plaza } from './plaza.js';

// Which trade each house plies, by its place in the settlements table: nearest the innkeeper is the inn.
function trades(list) {
  const near = (x, z, taken) =>
    list.reduce(
      (best, h, i) =>
        i !== taken &&
        (best < 0 || Math.hypot(h[0] - x, h[1] - z) < Math.hypot(list[best][0] - x, list[best][1] - z))
          ? i
          : best,
      -1,
    );
  const inn = near(-8, 20);
  const stable = near(-14, 8, inn);
  return list.map((h, i) => (i === inn ? 'inn' : i === stable ? 'stable' : i === 1 ? 'supplies' : 'home'));
}
// One quarter of a town, so that whatever stands behind the camera costs nothing.
const quarterOf = (x, z) => (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0);
function buildings(y, zone, height, quarter) {
  const { houses: plots, towers: keeps } = settlements[zone.id];
  const kinds = trades(plots);
  plots.forEach(([x, z, yaw], i) => {
    if (quarterOf(x, z) === quarter)
      y.at(x, height(zone.x + x, zone.z + z), z, yaw, () => houses[zone.id](y, i, { kind: kinds[i] }));
  });
  keeps.forEach(([x, z, scale], i) => {
    if (quarterOf(x, z) === quarter)
      y.at(x, height(zone.x + x, zone.z + z) - 0.05, z, 0, () => towers[zone.id](y, i), scale);
  });
}
function square(y, zone, height) {
  const c = palettes[zone.id];
  const lamp = { tint: c.glass, light: c.light, wood: c.wood };
  y.at(0, height(zone.x, zone.z - 22) - 0.1, -22, 0, () => gatehouse(y, zone.id));
  for (const s of [-1, 1]) {
    post(y, s * 5, -8, { ...lamp, yaw: s > 0 ? Math.PI : 0, cloth: c.cloth });
    for (let i = 0; i < 4; i++)
      y.at(s * 5, height(zone.x + s * 5, zone.z - 12 - i * 3), -12 - i * 3, Math.PI / 2, () => fence(y));
  }
  post(y, -5.2, 10.4, { ...lamp });
  post(y, 5.4, 11.2, { ...lamp, yaw: Math.PI });
  y.at(-38, height(zone.x - 38, zone.z - 24), -24, 0, () => post(y, 0, 0, lamp));
  // A ruined pier and an ancient tree hold the lanterns that frame the square.
  const flame = { glass: c.glass, light: c.light };
  y.at(-8, 0, 4.6, 0.12, () => archStump(y, zone.id, { ...flame, wall: c.stone }));
  y.at(7.8, 0, 4.3, Math.PI + 0.2, () => gnarledTree(y, zone.id, flame));
  well(y, 7.6, -9.5);
  stall(y, 10.6, 10.7, -2.5, c.stripes);
  stall(y, 12.2, -6.2, -1.1, [...c.stripes].reverse(), 'herbs');
  smithy(y, 11.9, 1.3, -1.35);
  trough(y, -12.6, 11.4, 0.9);
  hay(y, -11.7, 0, 13, 0.4);
  noticeboard(y, -6.9, -9.2, 0.55, c.roof);
  bench(y, -8.4, -4.2, 1.1);
  bench(y, 9.9, 6.4, -2.1);
}

// A humped footbridge crosses the pond, and a jetty waits for the angler.
function waterside(y, zone, height) {
  const c = palettes[zone.id];
  const g = (x, z) => height(zone.x + x, zone.z + z);
  const span = 7.7,
    x0 = 29.4;
  const deck = (t) => 0.35 + 2.0 * Math.sin(t * Math.PI) ** 0.9;
  const z = (t) => 3 + (2 * t - 1) * span;
  const wooden = zone.id === 1 || zone.id === 2;
  const color = wooden ? c.wood : c.stone,
    tile = wooden ? surface.wood : surface.wall;
  y.sheet(
    (u, v) => [x0 + (0.5 - u) * 2.2, deck(v) + 0.04, z(v)],
    wooden ? 0x9b6a3d : 0xb7aca4,
    wooden ? surface.wood : surface.rock,
    { rise: 9, sub: [1, 2], flip: true },
  );
  for (const s of [-1, 1]) {
    // Spandrels follow the hump above and a true arch over the water.
    const arch = (v) => {
      const l = Math.abs(2 * v - 1);
      return l > 0.72 ? -1.8 : -0.5 + 2.1 * Math.sqrt(1 - (l / 0.72) ** 2);
    };
    y.sheet(
      (u, v) => {
        const low = arch(u);
        return [x0 + s * 1.12, low + (deck(u) + 0.1 - low) * v, z(s > 0 ? 1 - u : u)];
      },
      color,
      tile,
      { across: 9, sub: [3, 1], rise: 1, both: true },
    );
    const coping = [];
    for (let k = 0; k <= 10; k++)
      coping.push([x0 + s * 1.14, deck(k / 10) + (wooden ? 0.95 : 0.6), z(k / 10), 0.12]);
    y.sweep(coping, wooden ? c.wood : 0xb7aca4, {
      tile: wooden ? surface.wood : surface.rock,
      squash: 1.4,
      hint: [0, 1, 0],
    });
    if (wooden)
      for (let k = 0; k <= 10; k++)
        y.strut(
          [x0 + s * 1.14, deck(k / 10), z(k / 10)],
          [x0 + s * 1.14, deck(k / 10) + 0.95, z(k / 10)],
          0.13,
          0.13,
          c.wood,
        );
    else
      y.sheet((u, v) => [x0 + s * 1.14, deck(u) + 0.6 * v, z(s > 0 ? 1 - u : u)], color, tile, {
        across: 9,
        sub: [2, 1],
        both: true,
      });
    for (const e of [0, 1]) {
      const at = z(e) + (e ? 0.1 : -0.1);
      y.box(color, x0 + s * 1.2, g(x0 + s * 1.2, at) - 0.4, at, 0.7, 1.75, 0.7, { tile, top: [0.56, 0.56] });
      y.part(
        'ball',
        ink.brass,
        x0 + s * 1.2,
        g(x0 + s * 1.2, at) + 1.55,
        at,
        0.42,
        0.42,
        0.42,
        0,
        0,
        0,
        surface.gold,
      );
    }
  }
  y.at(23.5, 0, -4.1, 0, () => {
    y.box(0x9b6a3d, 0, 0.06, 0, 1.6, 0.12, 3.9, { tile: surface.wood, cell: 0.9 });
    for (const s of [-1, 1])
      for (const k of [-1.7, 0.1, 1.8]) y.strut([s * 0.85, -1.9, k], [s * 0.82, 0.75, k], 0.18, 0.18, c.wood);
    y.sheet(
      (u, v) => {
        const a = (v - 0.5) * 2.5,
          w = 0.62 * Math.sin(Math.PI * (0.05 + u * 0.9)) ** 0.55;
        return [
          1.75 + w * Math.sin(a),
          0.42 - 0.62 * Math.cos(a) + 0.22 * (2 * u - 1) ** 4,
          1.2 + (0.5 - u) * 3,
        ];
      },
      0x7a5135,
      surface.wood,
      { across: 3, rise: 2, sub: [3, 3], both: true },
    );
  });
  post(y, 22, -6.6, { tint: c.glass, light: c.light, wood: c.wood, yaw: -1.57 });
}

export function settle(scene, seed, height, material) {
  const hearths = { lights: [], fires: [], smokes: [] };
  const works = [];
  const plan = (x, z, reach, draw) => works.push({ x, z, reach, draw });
  for (const zone of zones) {
    for (let q = 0; q < 4; q++) plan(zone.x, zone.z, 150, (y) => buildings(y, zone, height, q));
    plan(zone.x, zone.z, 120, (y) => square(y, zone, height));
    plan(zone.x + 25, zone.z + 3, 90, (y) => y.at(-25, 0, -3, 0, () => waterside(y, zone, height)));
    const c = palettes[zone.id];
    for (let dir = 0; dir < 4; dir++) {
      const x = [0, 54, 0, -54][dir],
        z = [-54, 0, 54, 0][dir];
      plan(zone.x + x, zone.z + z, 118, (y) =>
        y.at(-x, 0, -z, 0, () =>
          wayside(y, zone, dir, (a, b) => height(zone.x + a, zone.z + b), { tint: c.glass, light: c.light }),
        ),
      );
    }
  }
  const kinds = { camp, den, lair, portal: facade };
  for (const s of sites)
    plan(s.x, s.z, 125, (y) => kinds[s.kind](y, s.zone, (x, z) => height(s.x + x, s.z + z), facing(s)));
  const clock = { value: 0 },
    sight = { value: 8 };
  const foliage = leafMaterial(clock, sight);
  function raise(work) {
    const y = new Yard(seed + work.x * 3 + work.z * 7 + work.reach);
    y.at(work.x, 0, work.z, 0, () => work.draw(y));
    work.mesh = y.mesh(material);
    if (y.canopy) work.mesh.add(y.canopy.mesh(foliage));
    scene.add(work.mesh);
    for (const key of ['lights', 'fires', 'smokes']) hearths[key].push(...y[key]);
  }
  const floors = plaza(scene, height);
  let wait = 0;
  return {
    hearths,
    update(camera, player, time) {
      clock.value = time;
      sight.value = camera.position.distanceTo(player);
      const range = (w) => Math.hypot(w.x - player.x, w.z - player.z);
      // Build whatever is in sight at once. Fill in the rest of the world between frames.
      const missing = works.filter((w) => !w.mesh);
      const urgent = missing.filter((w) => range(w) < 75);
      urgent.forEach(raise);
      if (missing.length > urgent.length && ++wait > 12) {
        wait = 0;
        raise(missing.filter((w) => !w.mesh).sort((a, b) => range(a) - range(b))[0]);
      }
      for (const w of works)
        if (w.mesh) {
          w.mesh.visible = Math.hypot(w.x - camera.position.x, w.z - camera.position.z) < w.reach;
          const { center, radius } = w.mesh.geometry.boundingSphere;
          w.mesh.userData.simplify(camera.position.distanceTo(center) - radius > 24);
        }
      for (const f of floors)
        f.visible = Math.hypot(f.position.x - camera.position.x, f.position.z - camera.position.z) < 90;
    },
  };
}
