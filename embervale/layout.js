// The floors and waters of the towns, and what stands under a walker's feet. The tables of houses, props and
// people are in plots.js, the way round them in footpaths.js.
import { towns, origins, bulk, graveyards, into, townAt, roomAt as roomOf } from './plots.js';
import { storied } from './haunts.js';
import { outside } from './world.js';
export { arrivals } from './plots.js';
export { detour } from './footpaths.js';
const { hypot, min, max, abs } = Math;
// The land around these six regions, once there is one (world.js). A question about a place out there goes on to it.
let around = null;
export const surround = (world) => void (around = world);
export const beyond = (x, z) => (around?.open && outside(x, z) > 0 ? around : null);
// The room that holds a point, an inn, or null.
export const roomAt = (x, z) => (beyond(x, z) ? around.roomAt(x, z) : roomOf(x, z));
const clamp01 = (n) => min(1, max(0, n));
const ease = (n) => ((n = clamp01(n)), n * n * (3 - 2 * n));

// Heights here count from the level of the town square.
export const floorLevel = 0.3; // of a room
// Boardwalks of Reedwatch, as [x0, z0, x1, z1, half width], and its round landings. The lagoon lies under
// them.
export const boardwalks = [
  [0, 0, -1.8, -18.6, 1.9], [0, 0, 2, 18.6, 1.9], [0, 0.4, -19.6, 0.4, 2.3], [0, 0.8, 19.6, 2.2, 1.9],
  [
    1.5, 13.4, -9.6, 13.4, 1.5,
  ], [-1, -10, -8.4, -9.2, 1.2], [-1, -10.6, 8.6, -9.6, 1.2], [2, 12.2, 8.6, 11, 1.2],
  [16.6, 2, 18.8, 10, 1.4],
];
export const landings = [[0, 0, 7.4], [12.8, 0.2, 4.2], [-13, 0.3, 4]];
export const boards = 0.24;
export const lagoon = { zone: 2, x: 360, z: 0, a: 17, b: 16.4, deep: 0.66 };
// A plank jetty waits beside every pond: [x, z, half length, half width].
export const jetty = [21.4, 10, 2.3, 0.85];
export const wharf = 0.12;
// Steps lead down into the forge pit of Kilnkeep, from the rim to the furnace floor, and up the dais of
// Moonspire.
export const pit = { zone: 3, x: 0, z: -6.9, rim: 9.2, rings: [7.4, 6.5, 5.6, 4.7], drop: 0.36 };
export const dais = { zone: 4, x: 0, z: -5.2, rings: [6.6, 5.9, 5.2], rise: 0.17 };
export const paving = 0.03;
// How far the stones of the roads widen around the middle of each town. Two squares have none.
export const cobbles = [12, 0, 0, 12, 12, 0];

// How far a point lies from the nearest boardwalk, below zero on it.
function plank(X, Z) {
  let best = Infinity;
  for (const [x, z, r] of landings) best = min(best, hypot(X - x, Z - z) - r);
  for (const [x0, z0, x1, z1, half] of boardwalks) {
    const dx = x1 - x0,
      dz = z1 - z0,
      l = hypot(dx, dz),
      along = ((X - x0) * dx + (Z - z0) * dz) / l,
      off = abs((X - x0) * dz - (Z - z0) * dx) / l - half,
      past = max(-along, along - l, 0);
    best = min(best, past ? hypot(max(0, off), past) : off);
  }
  return best;
}
// A point told from the middle of its town, or null out in the country.
const local = (x, z) => {
  const id = townAt(x, z);
  if (id < 0) return null;
  const X = x - origins[id][0],
    Z = z - origins[id][1];
  return hypot(X, Z) > 40 ? null : { id, X, Z };
};
// Metres that a town digs out of the land. The soil keeps a hand's width below whatever is built over it.
export function hollow(x, z) {
  const r = hypot(x - origins[pit.zone][0] - pit.x, z - origins[pit.zone][1] - pit.z);
  return r > 9 ? 0 : (pit.rings.length * pit.drop + 0.35) * ease((8.8 - r) / 3);
}
// The deepest that water may lie at a place. It is ankle deep beside a boardwalk, so that whoever falls in
// can step up again.
export function shallow(x, z) {
  const at = local(x, z);
  if (at?.id !== lagoon.zone) return Infinity;
  const gap = plank(at.X, at.Z);
  return gap > 4 ? Infinity : 0.16 + 0.5 * ease((gap - 0.9) / 2.4);
}
// Flights of steps blend into short slopes, so a walker climbs instead of hopping.
function stair(r, rings, rise) {
  let h = 0;
  for (const edge of rings) h += rise * clamp01((edge + 0.12 - r) / 0.24);
  return h;
}
// The height of a floor under somebody's feet, or null on bare ground.
export function deck(x, z) {
  const at = local(x, z);
  if (!at) return null;
  const { id, X, Z } = at,
    { inn } = towns[id],
    [a, b] = into(inn, X, Z),
    front = b - inn.d / 2;
  if (abs(a) < inn.w / 2 + 0.3 && b > -inn.d / 2 - 0.3 && front < 0.3) return floorLevel;
  if (id === lagoon.zone && plank(X, Z) <= 0) {
    // Ramps run down to the banks where the roads come in.
    const shore = max(abs(X) - 18.2, abs(Z) - 17.2, 0);
    return X > 15 && Z > 3.6 ? boards : boards - 0.2 * shore;
  }
  // A broad step leads up to every inn.
  if (abs(a) < 1.9 && front >= 0.3 && front < 1.5)
    return floorLevel - (floorLevel - paving) * clamp01((front - 0.5) / 0.9);
  if (abs(X - jetty[0]) < jetty[2] && abs(Z - jetty[1]) < jetty[3]) return wharf;
  if (id === pit.zone) {
    const r = hypot(X - pit.x, Z - pit.z);
    if (r < pit.rim) return paving - stair(r, pit.rings, pit.drop);
  }
  if (id === dais.zone) {
    const r = hypot(X - dais.x, Z - dais.z);
    if (r < dais.rings[0] + 0.12) return paving + stair(r, dais.rings, dais.rise);
  }
  return null;
}
const within = ({ x, z, w, d, r }, X, Z, margin = 0) =>
  w ? abs(X - x) < w / 2 + margin && abs(Z - z) < d / 2 + margin : hypot(X - x, Z - z) < r + margin;
// What a town has laid under somebody's feet: 'wood', 'stone', 'dirt' or null.
export function footing(x, z) {
  const at = local(x, z);
  if (!at) return null;
  const { id, X, Z } = at,
    { floor } = towns[id];
  if (deck(x, z) !== null) return (
    id === pit.zone || id === dais.zone
  ) && within(floor, X, Z, 0.2) ? 'stone' : 'wood';
  if (id === lagoon.zone || !within(floor, X, Z)) return null;
  return floor.kind === 'yard' ? 'dirt' : 'stone';
}
// Does a graveyard lie within `margin` metres?
export function hallowed(x, z, margin = 0) {
  const zone = townAt(x, z);
  if (zone < 0) return false;
  const { x: X, z: Z, half } = graveyards[zone];
  return max(abs(x - origins[zone][0] - X), abs(z - origins[zone][1] - Z)) < half + margin;
}
// Ground that a town or a place with a story has covered, where nothing may grow. Whatever asks for a metre
// or more is a tree, and its crown has to clear the roofs as well.
export function built(x, z, margin = 0) {
  const zone = townAt(x, z);
  if (zone >= 0 && storied(zone, x - origins[zone][0], z - origins[zone][1], margin - 1.5)) return true;
  // Grass may grow over the graves, a tree may not.
  if (margin >= 1 && hallowed(x, z, margin + 0.6)) return true;
  const at = local(x, z);
  if (!at) return false;
  if (margin >= 1) margin += 3.5;
  const { id, X, Z } = at,
    { inn, floor, houses, towers, props } = towns[id],
    [a, b] = into(inn, X, Z);
  if (
    abs(a) < inn.w / 2 + 1 + margin && b > -inn.d / 2 - 1 - margin && b < inn.d / 2 + 2 + margin
  ) return true;
  if (within(floor, X, Z, margin) || (id === lagoon.zone && plank(X, Z) < margin)) return true;
  if (houses.some(([u, v]) => hypot(X - u, Z - v) < 3.6 + margin)) return true;
  if (towers.some(([u, v, s]) => hypot(X - u, Z - v) < 2.3 * s + margin)) return true;
  return props.some(([kind, u, v]) => hypot(X - u, Z - v) < bulk[kind][0][2] + 0.4 + margin);
}
