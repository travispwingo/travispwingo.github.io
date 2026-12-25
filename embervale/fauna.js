// Life that nobody fights: hares, deer, squirrels, frogs, skinks, birds, geese and sheep. They have no part
// in the rules of the game and only exist near the hero. In the six regions every stretch of country has
// the same guests each time one comes by; out in the open land life/cells.js says who lives where.
// life/herds.js moves them all, and here they get their bodies.
import { animal, moulding } from './creatures.js';
import { zoneAt, inside, dist, waterAt, waterDepth } from './realm.js';
import { built } from './layout.js';
import { beasts } from './tables/beasts.js';
import { COARSE } from './distance.js';
import { herding } from './life/herds.js';

const stretch = 30, // metres of country with one party of guests at most
  sight = 47, // how near the hero must be before they are there at all
  most = 9; // guests at a time, for the six regions have many foes as well
// Who lives where in the six regions: [who, fewest, most, what they keep to, when they are about].
const homes = [
  [
    ['hare', 1, 2], ['robin', 3, 4, '', 'day'], ['dapple', 1, 2], ['squirrel', 1, 1, 'tree', 'day'],
      ['frog', 2, 3, 'water'],
    ['rabbit', 2, 3],
  ],
  [['squirrel', 1, 2, 'tree', 'day'], ['finch', 4, 6, '', 'day'], ['dapple', 2, 2], ['rabbit', 1, 2],
    ['tit', 3, 4, '', 'day']],
  [['frog', 2, 3, 'water'], ['crow', 2, 3, '', 'day'], ['rabbit', 1, 1]],
  [['skink', 1, 2], ['crow', 2, 3], ['skink', 1, 3]],
  [['duskhare', 2, 2], ['lilac', 3, 4, '', 'day'], ['squirrel', 1, 1, 'tree']],
  [['snowhare', 2, 3], ['bunting', 3, 4, '', 'day'], ['snowhare', 1, 2], ['dapple', 1, 2], ['crow', 1, 2]],
];
// One figure of every kind that lives in a zone, to be built before anybody needs it.
export const faunaOf = (id) => [...new Set((homes[id] ?? []).map(([who]) =>
  beasts[who].body))].map((name) => () => animal(name));

const chance = (x, z, n) => {
  const s = Math.sin(x * 127.1 + z * 311.7 + n * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
export function fauna(scene, game) {
  const { trunks } = scene.userData.terrain;
  const parties = new Map(), // guests by stretch of country
    left = new Set(), // stretches whose guests have been scared away
    resting = new Map(), // bodies nobody is using
    bodies = new Map(); // who is drawn, and with which body
  let looked = -9;

  // Dry, wild and with room for the body between the trunks and stones.
  const good = (x, z, room) =>
    inside({ x, z }) &&
    !built(x, z, 3) &&
    waterDepth(x, z) === 0 &&
    !game.solids.near(x, z).some((s) => Math.hypot(s.x - x, s.z - z) < (s.r ?? 0.8) + room);
  // Whether the shape of this kind is ready. A new one is made over a few pictures: whole, it takes fifteen
  // milliseconds and more.
  const shapes = new Map();
  function shaped(name) {
    if (!shapes.has(name)) shapes.set(name, moulding(name));
    const work = shapes.get(name),
      since = performance.now();
    while (shapes.get(name) && performance.now() - since < 4) if (work.next().done) shapes.set(name, null);
    return !shapes.get(name);
  }
  function embody(e) {
    const name = beasts[e.beast].body,
      mesh = resting.get(name)?.pop() ?? animal(name);
    if (!mesh.parent) scene.add(mesh);
    mesh.visible = true;
    bodies.set(e, { mesh, name });
    return bodies.get(e);
  }
  function dismiss(e) {
    const { mesh, name } = bodies.get(e);
    mesh.visible = false;
    if (!resting.has(name)) resting.set(name, []);
    resting.get(name).push(mesh);
    bodies.delete(e);
  }
  // Who waits in this stretch of country, and where exactly. Empty when it is no place for them.
  function invite(i, j) {
    const roll = (n) => chance(i, j, n);
    if (roll(0) > 0.62) return [];
    let x = (i + 0.2 + 0.6 * roll(1)) * stretch,
      z = (j + 0.2 + 0.6 * roll(2)) * stretch,
      tree = null;
    const choices = homes[zoneAt(x, z).id];
    if (!choices) return [];
    const [who, few, many, near, when] = choices[Math.floor(roll(3) * choices.length)];
    if (when === 'day' && game.dark) return [];
    if (near === 'tree') {
      tree = trunks.reduce(
        (best, s) => (Math.hypot(s.x - x, s.z - z) < Math.hypot(best.x - x, best.z - z) ? s : best)
      );
      if (Math.hypot(tree.x - x, tree.z - z) > 14) return [];
      x = tree.x + 2.4 * Math.sin(roll(4) * 6.28);
      z = tree.z + 2.4 * Math.cos(roll(4) * 6.28);
    } else if (near === 'water') {
      const water = waterAt(x, z, 16);
      if (!water || water.ice) return [];
      // Out of the water or down to it, until about a metre from the edge.
      for (let n = 0; n < 24; n++) {
        const gap = (u, v) => waterAt(x + u, z + v, 40)?.gap ?? 40,
          [here, east, south] = [gap(0, 0), gap(0.5, 0) - gap(-0.5, 0), gap(0, 0.5) - gap(0, -0.5)];
        if (Math.abs(here - 1) < 0.4) break;
        x += east * (1 - here) * 0.5;
        z += south * (1 - here) * 0.5;
      }
    }
    const guests = [],
      { rest, long, name } = beasts[who],
      count = few + Math.floor(roll(5) * (many - few + 1)),
      band = { id: 'h:' + i + ',' + j, x, z, r: 7, count, salt: i * 64 + j };
    for (let n = 0; n < count; n++) {
      const a = roll(6 + n) * 6.28,
        r = n ? 0.5 + 0.5 * roll(12 + n) * rest : 0,
        at = { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r };
      if (!good(at.x, at.z, 0.2 + 0.9 * long)) continue;
      guests.push(
        { kind: 'calm', beast: who, name, tree, ...at, home: { ...at }, yaw: roll(18 + n) * 6.28,
          phase: roll(24 + n) * 40, band, nth: n }
      );
    }
    return guests;
  }
  function look() {
    const { p } = game,
      [ci, cj] = [Math.floor(p.x / stretch), Math.floor(p.z / stretch)];
    const middle = (i, j) => Math.hypot((i + 0.5) * stretch - p.x, (j + 0.5) * stretch - p.z);
    for (const key of left) if (middle(...key.split(',').map(Number)) > 85) left.delete(key);
    for (const [key, guests] of parties) {
      // Whoever was chased off is gone for good; the others only fade out of sight.
      if (guests.some((g) => dist(g, p) < g.band.near)) left.add(key);
      const kept = guests.filter((g) => dist(g, p) < sight + 9 && !(g.herd?.climbs && g.herd.rise > 5.4));
      if (!kept.length) parties.delete(key);
      else parties.set(key, kept);
    }
    let count = [...parties.values()].flat().length;
    // Out of the six regions the open land has guests of its own.
    if (game.afield) return;
    for (let i = ci - 2; i <= ci + 2; i++)
      for (let j = cj - 2; j <= cj + 2; j++) {
        const key = i + ',' + j;
        if (count >= most || parties.has(key) || left.has(key) || middle(i, j) > sight - 6) continue;
        const guests = invite(i, j).slice(0, most - count);
        if (!guests.length || guests.some((g) => dist(g, p) < beasts[g.beast].shy * 1.5)) continue;
        guests[0].band.near = beasts[guests[0].beast].shy;
        parties.set(key, guests);
        count += guests.length;
      }
  }
  // Everybody who is about just now, those of the open land at their hour only.
  function* everybody() {
    for (const guests of parties.values()) yield* guests;
    if (!game.world.open || game.dungeon) return;
    const { p } = game,
      hour = game.dark ? 'night' : 'day';
    for (const e of game.around)
      if (e.kind === 'calm' && dist(e, p) < 74 && (!e.hours || e.hours === hour ||
        (bodies.has(e) && dist(e, p) < 40))) yield e;
  }
  function show(e, t) {
    const { mesh } = bodies.get(e) ?? embody(e),
      { herd: h, yaw, x, z } = e,
      user = mesh.userData;
    const [s, c] = [Math.sin(yaw) * 0.4, Math.cos(yaw) * 0.4],
      wet = e.beast === 'frog' ? waterDepth(x, z) : 0,
      slope = h.rise || h.swims ? 0 : Math.atan2(game.height(x + s, z + c) - game.height(x - s, z - c), 0.8);
    mesh.position.set(x, game.height(x, z) + h.rise + h.deep - 0.6 * wet, z);
    mesh.rotation.set(h.climbs ? -Math.PI / 2 : -slope, yaw, 0, 'YXZ');
    Object.assign(user, { alert: h.alert, look: h.look, graze: h.graze, flies: h.flies, swims: h.swims,
      climbs: h.climbs });
    (user.temper ??= { daze: 0, fear: 0, sting: 0, sleep: 0 }).sleep = h.swims ? 0 : h.sleeps;
    // Frogs that reach the water and squirrels in the crown are not seen again.
    mesh.visible = wet < 0.35 && !(h.climbs && h.rise > 5.4);
    user.single.castShadow = dist(e, game.p) < COARSE;
    if (mesh.visible) user.pose(t + (e.phase ?? 0), !!e.moving);
  }
  return function stir(t, dt) {
    if (game.dungeon || game.flight) {
      for (const e of [...bodies.keys()]) dismiss(e);
      parties.clear();
      return;
    }
    if (t - looked > 0.5 || t < looked) {
      looked = t;
      look();
    }
    const here = new Set();
    for (const e of everybody()) {
      herding.tend(game, e, dt);
      if (!bodies.has(e) && !shaped(beasts[e.beast].body)) continue;
      show(e, t);
      here.add(e);
    }
    for (const e of [...bodies.keys()]) if (!here.has(e)) dismiss(e);
  };
}
