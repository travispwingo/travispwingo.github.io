// The villages of the made lands, seen as things to draw: a plan (land/settlement.js) goes in, and a list of
// lots comes out, each a house with all that belongs to it. stage/villages.js raises them one by one.
// A house has the shape of its kind of land (works/abodes.js, works/cabins.js or one of the six towns) and
// colours of its own from the palette, and the crown of its kingdom flies over the rest.
import { shade } from './palette.js';
import { surface } from './paint.js';
import { houses, towers } from './buildings.js';
import { inn } from './inns.js';
import { room } from './taproom.js';
import { sign } from './fittings.js';
import { props } from './squares.js';
import * as abodes from './works/abodes.js';
import * as cabins from './works/cabins.js';
import { CROWNS, VILLAGES } from './tables/villages.js';
import { hearts } from './works/hearts.js';
import { paving } from './works/pavings.js';
import { prides } from './works/prides.js';
import { signpost } from './works/signs.js';
import { market } from './works/market.js';
import { trimmings } from './works/trimmings.js';
import { garden, lamppost } from './works/yards.js';

// Ivy, creepers and what grows in the gardens wear the same leaves as the woods around.
export { treeLeaf } from './works/herbal.js';

export const shapes = {
  hearth: houses[0], amber: houses[1], fen: houses[2], ash: houses[3], violet: houses[4], frost: houses[5],
  ...abodes, ...cabins,
};
// Where a trade hangs out its sign: beside the door, and how high, on houses that do not see to it
// themselves.
const SIGNS = { cot: [1.5, 2.6, 2.4], teahouse: [2.5, 2.95, 2.6], turfhouse: [1.55, 2.5, 2.35],
  hullhouse: [1.7, 2.75, 2.4], rondel: [1.35, 2.5, 3.1], clayhouse: [1.4, 2.75, 2.3], sharplodge: [1.6, 2.9,
    2.5],
  stairhouse: [1.6, 3.6, 2.1], hollow: [1.5, 2.9, 2.2] };

// The colours of a village, in the words of `palettes` in joinery.js, and which paint a colour wants. `n` is
// the number of a house: neighbours do not dress alike.
const kept = new Map();
export function lookOf(plan, n = 0) {
  const key = `${plan.kind} ${plan.people} ${n % 4}`;
  if (kept.has(key)) return kept.get(key);
  const row = VILLAGES[plan.kind],
    crown = CROWNS[plan.people],
    dye = (family, step, seed = 0) => shade(plan.kind, family, step, seed),
    look = {
      roof: dye('roof', [1.6, 2.1, 1.8, 2.4][n % 4], n % 4), stone: dye('rock', row.stone ?? 1.9),
      plaster: dye('wall', (row.wall ?? 2.2) + [0, 0.25, -0.2, 0.1][n % 4]), wood: dye('wood', 1.4),
      light: dye('lamp', 1.4), glass: dye('lamp', 1.8), cloth: crown.cloth, stripes: [crown.cloth,
        crown.second],
    };
  look.tiles = new Map([[look.roof, surface[row.cover ?? 'roof']], [look.stone, surface.wall],
    [look.plaster, surface.plaster], [look.wood, surface.wood]]);
  kept.set(key, look);
  return look;
}

// How a house looks, which of its shapes it is, and the wall under it where the ground falls away.
export function house(y, plan, n, trade, deep = 0) {
  const { homes } = VILLAGES[plan.kind],
    name = homes[n % homes.length],
    look = (y.look = lookOf(plan, n)),
    hook = SIGNS[name];
  if (deep > 0.25) y.box(look.stone, 0, -deep - 0.4, 0, 6.6, deep + 0.15, 5.6, { tile: surface.wall,
    top: [6.1, 5.1],
    cell: 1.3 });
  shapes[name](y, n, { kind: trade });
  if (hook && trade !== 'home') sign(y, (n % 2 ? -1 : 1) * hook[0], hook[1], hook[2], trade, look.cloth);
}
// One of the things of a plan, on its own spot.
function thing(y, plan, kind, detail) {
  if (kind === 'heart') y.at(0, 0, 0, 0, () => hearts[detail]?.(y, plan), VILLAGES[plan.kind].size ?? 1);
  else if (kind === 'pride') prides[detail]?.(y, plan);
  // The mill of a hamlet is that of the villages, with creepers in the colours of the land.
  else if (kind === 'mill') y.at(0, 0, 0, 0, () => prides.mill(y), 1.25);
  else if (trimmings[kind]) trimmings[kind](y, detail);
  else props[kind]?.(y, plan.style, y.look, detail);
  if (kind === 'stall') market(y, detail);
}

// The lots of a village: { x, y, z, draw: [yard => ...] } in metres of the world, everything in `draw` told
// from (x, y, z). `near` is how near one has to be for it to be seen at all, and `fine` for its small parts.
// `few` makes one lot of three houses, for those who cannot draw many things.
export function lotsOf(plan) {
  // A signpost at a fork (land/forks.js) comes and goes like the smallest of villages.
  if (plan.arms) return [{ ...plan, draw: [(b) => b.lightly(() => signpost(b, plan))] }];
  const lots = [],
    { square } = plan;
  const lot = (x, y, z, more = {}) => {
    const one = { x, y, z, draw: [], ...more };
    lots.push(one);
    return one;
  };
  const place = (one, x, y, z, yaw, fn, scale = 1) =>
    one.draw.push((b) => {
      b.look = lookOf(plan);
      const draw = () => b.at(x - one.x, y - one.y, z - one.z, yaw, () => fn(b), scale);
      if (VILLAGES[plan.kind].dry) b.sheltered(draw);
      else draw();
    });
  const middle = lot(square.x, plan.y, square.z);
  if (square.deck && !square.bare) middle.draw.push((b) => paving(b, plan));
  plan.houses.forEach(([x, z, yaw, trade, y, foot], n) =>
    place(lot(x, y, z), x, y, z, yaw, (b) => house(b, plan, n, trade, y - foot)));
  if (plan.inn) {
    const { x, y, z, yaw, foot } = plan.inn;
    place(lot(x, y, z), x, y, z, yaw, (b) => {
      const { w, d } = plan.inn;
      if (y - foot > 0.25) b.box(b.look.stone, 0, foot - y - 0.4, 0, w + 1.5, y - foot + 0.15, d + 1.5,
        { tile: surface.wall, top: [w + 1, d + 1], cell: 1.3 });
      inn(b, plan.style, plan.inn);
    });
    place(lot(x, y, z, { near: 27, inside: true }), x, y, z, yaw, (b) => room(b, plan.style,
      plan.inn));
  }
  // Everything else goes to the lot that stands next to it.
  const next = (x, z) => {
    let best = middle,
      far = Math.hypot(x - square.x, z - square.z) - square.r;
    for (const one of lots) {
      const d = Math.hypot(x - one.x, z - one.z) - 3;
      if (!one.inside && d < far) [best, far] = [one, d];
    }
    return best;
  };
  // Out here only the houses stop the lens, by the circles of the rules. Whatever else comes between it and the
  // hero, like the roof of a well, opens up.
  const aside = (x, y, z, yaw, fn, scale) => place(next(x, z), x, y, z, yaw, (b) => b.lightly(fn), scale);
  plan.towers.forEach(([x, z, scale, y, sort], n) =>
    aside(x, y, z, 0, (b) => towers[plan.style](b, sort ?? n), scale));
  for (const [kind, x, z, yaw, detail, y] of plan.things)
    aside(x, y, z, yaw, (b) => thing(b, plan, kind, detail));
  plan.gardens.forEach((g, n) => aside(g.x, g.y, g.z, g.yaw, (b) => garden(b, plan, g, n)));
  plan.lamps.forEach(([x, z, yaw, y], n) => aside(x, y, z, yaw, (b) => lamppost(b, plan, n)));
  return lots;
}
