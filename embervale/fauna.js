import { MathUtils } from './lib/three.module.min.js';
import { animal } from './creatures.js';
import { zoneAt, inside, dist, waterAt, waterDepth, tooSteep } from './realm.js';
import { built } from './layout.js';

// Life that nobody fights: rabbits, squirrels, does, frogs, skinks and songbirds. They have no part in the rules of
// the game and only exist near the hero. Every stretch of country has the same guests each time one comes by.
const { clamp, lerp, smoothstep } = MathUtils;
const stretch = 30, // metres of country with one party of guests at most
  sight = 47, // how near the hero must be before they are there at all
  most = 7;
// Who lives where: [name, fewest, most, what they keep to, when they are about].
const homes = [
  [
    ['Rabbit', 2, 3], ['Robin', 3, 4, '', 'day'], ['Doe', 1, 2], ['Squirrel', 1, 1, 'tree', 'day'],
    ['Frog', 2, 3, 'water'],
  ],
  [['Squirrel', 1, 2, 'tree', 'day'], ['Tit', 3, 4, '', 'day'], ['Doe', 2, 2], ['Rabbit', 1, 2]],
  [['Frog', 2, 3, 'water'], ['Crow', 2, 3, '', 'day'], ['Rabbit', 1, 1]],
  [['Skink', 1, 2], ['Crow', 2, 3], ['Skink', 1, 3]],
  [['Dusk hare', 2, 2], ['Lilac', 3, 4, '', 'day'], ['Squirrel', 1, 1, 'tree']],
  [['Snow hare', 2, 3], ['Bunting', 3, 4, '', 'day'], ['Snow hare', 1, 2], ['Doe', 1, 2], ['Crow', 1, 2]],
];
// How close one may come, how fast they run and stroll, and how long the body is.
const ways = {
  Rabbit: { shy: 7, run: 8.5, walk: 0.9, long: 0.4 },
  Doe: { shy: 13, run: 9.5, walk: 0.8, long: 1.5 },
  Squirrel: { shy: 7, run: 6.5, walk: 1.1, long: 0.3 },
  Frog: { shy: 4, run: 3.4, walk: 0.8, long: 0.3 },
  Skink: { shy: 5, run: 5.5, walk: 0.8, long: 0.4 },
  Robin: { shy: 7.5, run: 7, walk: 0.5, long: 0.3, wings: true },
};
ways['Snow hare'] = ways['Dusk hare'] = ways.Rabbit;
ways.Tit = ways.Lilac = ways.Bunting = ways.Robin;
ways.Crow = { ...ways.Robin, shy: 9, run: 6.5 };

// One figure of every kind that lives in a zone, to be built before anybody needs it.
export const faunaOf = (id) => [
  ...new Set((homes[id] ?? []).map(([name]) => name))
].map((name) => () => animal(name));

const chance = (x, z, n) => {
  const s = Math.sin(x * 127.1 + z * 311.7 + n * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const turnTo = (from, to, by) => from + clamp(Math.atan2(Math.sin(to - from), Math.cos(to - from)), -by, by);

export function fauna(scene, game) {
  const { trunks } = scene.userData.terrain;
  const parties = new Map(), // guests by stretch of country
    left = new Set(), // stretches whose guests have been scared away
    resting = new Map(); // bodies nobody is using
  let looked = -9;

  // Dry, wild and with room for the body between the trunks and stones.
  const good = (x, z, room) =>
    inside({ x, z }) &&
    !built(x, z, 3) &&
    waterDepth(x, z) === 0 &&
    !game.solids.near(x, z).some((s) => Math.hypot(s.x - x, s.z - z) < (s.r ?? 0.8) + room);
  function body(name) {
    const mesh = resting.get(name)?.pop() ?? animal(name);
    if (!mesh.parent) scene.add(mesh);
    mesh.visible = true;
    Object.assign(mesh.userData, { alert: false, flies: false, climbs: false });
    return mesh;
  }
  function dismiss(guest) {
    guest.mesh.visible = false;
    if (!resting.has(guest.name)) resting.set(guest.name, []);
    resting.get(guest.name).push(guest.mesh);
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
    const [name, few, many, near, when] = choices[Math.floor(roll(3) * choices.length)];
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
    const guests = [];
    for (let n = 0; n < few + Math.floor(roll(5) * (many - few + 1)); n++) {
      const a = roll(6 + n) * 6.28,
        r = n ? 0.8 + 1.4 * roll(12 + n) * (name === 'Doe' ? 2.4 : 1) : 0,
        at = { x: x + Math.sin(a) * r, z: z + Math.cos(a) * r };
      if (!good(at.x, at.z, 0.2 + 0.9 * ways[name].long)) continue;
      guests.push(
        {
          name, tree, ...ways[name], ...at, home: { ...at }, y: 0, yaw: roll(18 + n) * 6.28,
          seed: roll(24 + n) * 40, goal: null, idle: 2 + 5 * roll(30 + n), flight: 0,
          wait: 0.35 * roll(36 + n),
        }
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
      const kept = guests.filter((g) => {
        const far = dist(g, p);
        // Whoever was chased off is gone for good; the others only fade out of sight.
        if (far < sight + 9 && !(g.flight > 9 && far > 26)) return true;
        dismiss(g);
        return false;
      });
      if (!kept.length) parties.delete(key);
      else parties.set(key, kept);
    }
    let count = [...parties.values()].flat().length;
    for (let i = ci - 2; i <= ci + 2; i++)
      for (let j = cj - 2; j <= cj + 2; j++) {
        const key = i + ',' + j;
        if (count >= most || parties.has(key) || left.has(key) || middle(i, j) > sight - 6) continue;
        const guests = invite(i, j).slice(0, most - count);
        if (!guests.length || guests.some((g) => dist(g, p) < g.shy * 1.5)) continue;
        for (const g of guests) g.mesh = body(g.name);
        parties.set(key, guests);
        count += guests.length;
      }
  }
  // One step ahead, or to whichever side is free, never into water and never up a cliff.
  function step(g, speed, dt) {
    const reach = 1.2 + g.long;
    for (const bend of [0, 0.7, -0.7, 1.4, -1.4, 2.4]) {
      const yaw = g.yaw + bend,
        [x, z] = [g.x + Math.sin(yaw) * reach, g.z + Math.cos(yaw) * reach];
      const shut = g.name === 'Frog' ? !inside({ x, z }) : !good(x, z, 0.1 + 0.4 * g.long);
      if (shut || tooSteep(game.height, g.x, g.z, x, z)) continue;
      g.yaw = turnTo(g.yaw, yaw, dt * 9);
      g.x += Math.sin(g.yaw) * speed * dt;
      g.z += Math.cos(g.yaw) * speed * dt;
      return;
    }
    g.yaw += dt * 4;
  }
  function stroll(g, dt, t) {
    if (g.goal) {
      g.yaw = turnTo(g.yaw, Math.atan2(g.goal.x - g.x, g.goal.z - g.z), dt * 5);
      step(g, g.walk, dt);
      if (dist(g, g.goal) < 0.25 || t > g.tired) g.goal = null;
      return true;
    }
    g.idle -= dt;
    if (g.idle < 0) {
      const a = chance(g.seed, t, 1) * 6.28,
        r = (0.5 + chance(g.seed, t, 2)) * (g.long > 1 ? 3 : 1.1);
      g.goal = { x: g.home.x + Math.sin(a) * r, z: g.home.z + Math.cos(a) * r };
      g.idle = 2.5 + 6 * chance(g.seed, t, 3);
      g.tired = t + 4;
    }
    return false;
  }
  function escape(g, dt) {
    const { p } = game,
      user = g.mesh.userData,
      away = Math.atan2(g.x - p.x, g.z - p.z);
    g.flight += dt;
    if (g.wings) {
      // Up and away in a shallow curve, each on a line of its own.
      user.flies = true;
      g.yaw = turnTo(g.yaw, away + 0.9 * Math.sin(g.seed), dt * 5);
      g.x += Math.sin(g.yaw) * g.run * dt * smoothstep(g.flight, 0, 0.7);
      g.z += Math.cos(g.yaw) * g.run * dt * smoothstep(g.flight, 0, 0.7);
      g.y += (2.6 + Math.sin(g.seed * 3) * 0.7) * dt * smoothstep(g.flight, 0, 0.4);
      return;
    }
    if (g.tree) {
      const side = Math.atan2(g.tree.x - p.x, g.tree.z - p.z),
        foot = { x: g.tree.x + Math.sin(side) * g.tree.r, z: g.tree.z + Math.cos(side) * g.tree.r };
      if (user.climbs || dist(g, foot) < 0.45) {
        // Up the far side of the trunk.
        user.climbs = true;
        g.x = lerp(g.x, foot.x, 1 - Math.exp(-dt * 8));
        g.z = lerp(g.z, foot.z, 1 - Math.exp(-dt * 8));
        g.yaw = side + Math.PI;
        g.y = Math.min(5.5, g.y + 3.4 * dt);
        return;
      }
      g.yaw = turnTo(g.yaw, Math.atan2(foot.x - g.x, foot.z - g.z), dt * 12);
      g.x += Math.sin(g.yaw) * g.run * dt;
      g.z += Math.cos(g.yaw) * g.run * dt;
      return;
    }
    // Rabbits double back, does run straight.
    const dodge = g.long > 1 ? 0.3 * Math.sin(g.seed) : 0.75 * Math.sign(Math.sin(g.flight * 4.2 + g.seed));
    g.yaw = turnTo(g.yaw, away + dodge, dt * (g.long > 1 ? 4 : 10));
    step(g, g.run * smoothstep(g.flight, -0.1, 0.4), dt);
  }
  return function stir(t, dt) {
    if (game.dungeon || game.flight) {
      for (const guests of parties.values()) guests.forEach(dismiss);
      parties.clear();
      return;
    }
    if (t - looked > 0.5 || t < looked) {
      looked = t;
      look();
    }
    const { p } = game;
    for (const [key, guests] of parties) {
      const near = Math.min(...guests.map((g) => dist(g, p)));
      const scare = !p.corpse && near < guests[0].shy;
      if (scare && !left.has(key)) {
        left.add(key);
        if (guests[0].wings) game.sound('flutter', false, { at: guests[0] });
      }
      for (const g of guests) {
        const user = g.mesh.userData;
        let moving;
        if (left.has(key) && (g.wait -= dt) < 0) {
          escape(g, dt);
          moving = true;
          user.alert = false;
        } else {
          // Heads up and quite still, when somebody is almost too near.
          user.alert = !p.corpse && near < g.shy * 1.7;
          moving = !user.alert && stroll(g, dt, t);
        }
        const ground = game.height(g.x, g.z) - (g.name === 'Frog' ? 0.6 * waterDepth(g.x, g.z) : 0);
        g.mesh.position.set(g.x, ground + g.y, g.z);
        const [s, c] = [Math.sin(g.yaw) * 0.4, Math.cos(g.yaw) * 0.4];
        const slope = Math.atan2(game.height(g.x + s, g.z + c) - game.height(g.x - s, g.z - c), 0.8);
        g.mesh.rotation.set(user.climbs ? -Math.PI / 2 : g.y ? 0 : -slope, g.yaw, 0, 'YXZ');
        user.speed = left.has(key) ? g.run : g.walk;
        // Frogs that reach the water and squirrels in the crown are not seen again.
        g.mesh.visible = !(g.name === 'Frog' && waterDepth(g.x, g.z) > 0.35) && !(user.climbs && g.y > 5.4);
        const shade = dist(g, p) < 18;
        if (user.shade !== shade) {
          user.shade = shade;
          g.mesh.traverse((o) => o.isMesh && (o.castShadow = shade));
        }
        if (g.mesh.visible) user.pose(t + g.seed, moving);
      }
    }
  };
}
