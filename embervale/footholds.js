// What is built in the open land, for feet instead of eyes: the floors and walls of villages, the stairs of
// the giants, the small scenes beside the way. The page and node work it out alike, so whoever walks there on
// the page walks as the checks do.
import { giants, footingOf, solidsOf as wallsOf } from './works/giants.js';
import { aimed, solidsOf } from './works/scenes.js';
import { wallsOf as fences } from './life/camps.js';
import { deal } from './works/deal.js';
import { aimsIn, cellCorner, cellKey, cellOf, floorOf, KINDS, landId, SQUARE, stopsTold } from './world.js';

// A row of x, z, radius, foot and top as the circle that the rules know.
export const circle = ([x, z, r, low, high, wall]) => ({ x, z, r, y: low, h: high - low, wall: !!wall });
// Trunks, stones and hedges of a square, from its long row of numbers.
export function trunks(rows) {
  const out = [];
  for (let i = 0; i < rows.length; i += 5) out.push(circle(rows.subarray(i, i + 5)));
  return out;
}

// The circles of a village or a farm. Those of a house also say how high its `roof` is: whoever walks is held by the
// wall alone, but a lens that looks over the wall would hang under the rafters (lens.js). Trees hold the lens as well,
// and so does what is as broad as a tower. All the rest is `light`: a stall or a cart opens up before the lens, so the
// lens need not come closer for it.
const BROAD = 2; // metres from the middle to the rim
function housed({ houses = [], inn, trees = [], solids }) {
  const roofs = houses.map(([x, z]) => [x, z, 4.4]);
  if (inn) roofs.push([inn.x, inn.z, Math.hypot(inn.w, inn.d) / 2 + 0.4]);
  return trunks(solids).map((s) => (s.h > 2.2 && roofs.some(([x, z, r]) => Math.hypot(s.x - x, s.z - z) < r)
    ? { ...s, roof: s.h + 2.6 }
    : { ...s, light: s.r < BROAD && !trees.some(([, x, z]) => Math.hypot(s.x - x, s.z - z) < 0.1) }));
}

// Tells `world` what stands in it. Each square is asked once, before anybody comes near it.
export function footholds(world) {
  const { made } = world,
    walls = new Map(); // key of a square -> circles
  // Into the square each lies in, or all into that of the thing they belong to.
  const put = (list, whole) => {
    for (const s of list) {
      const key = whole ?? cellKey(...cellOf(s.x, s.z));
      if (!walls.has(key)) walls.set(key, []);
      walls.get(key).push(s);
    }
  };
  // A giant has several storeys above each other. Which one counts depends on how high the asking foot is:
  // that of the hero, as long as he is there, and else one that comes over the grass.
  for (const g of world.giants) {
    const place = { plan: g.plan, x: g.x, z: g.z, yaw: Math.atan2(g.dx, g.dz) },
      { r } = giants[g.plan];
    put(wallsOf(place, g.y).map(circle));
    if (!giants[g.plan].footing) continue;
    world.lay({
      ground: 'wood', storeys: true,
      deck(x, z) {
        const { foot } = world,
          here = foot && Math.hypot(foot.x - g.x, foot.z - g.z) < r + 6;
        return footingOf(place, g.y, [x, here ? Math.max(foot.y, g.y) : g.y, z]);
      },
    }, g.x, g.z, r);
  }
  // Every village is laid out when somebody comes into its squares.
  const towns = new Map();
  for (const { id, town: [x, z] } of made.lands) {
    const [i0, j0] = cellOf(x - 75, z - 75),
      [i1, j1] = cellOf(x + 75, z + 75);
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) towns.set(cellKey(i, j), [...(towns.get(cellKey(i, j)) ?? []), id]);
  }
  const built = new Set();
  function village(n) {
    if (built.has(n)) return;
    built.add(n);
    const plan = world.village(landId(n));
    if (!plan) return;
    if (plan.inn) world.lay({ ground: 'wood', deck: (x, z) => floorOf(plan, x, z) }, plan.inn.x, plan.inn.z, 14);
    // The square is a terrace with steps down to the grass.
    const { square: q } = plan;
    world.lay({ ground: 'stone', deck: (x, z) => floorOf(q, x, z) }, q.x, q.z, q.r + 2);
    put(housed(plan));
  }
  // The scenes are dealt for the whole land at once, as on the stage.
  let dealt = null;
  const scenes = new Map();
  function scene(i, j) {
    if (!dealt) {
      const { list } = world.stops;
      stopsTold(made, world.stops);
      dealt = deal(list, (n) => KINDS[made.lands[n].kind].key);
      for (const s of list) {
        const key = cellKey(...cellOf(s.x, s.z));
        if (dealt.has(s.id)) scenes.set(key, [...(scenes.get(key) ?? []), s]);
      }
    }
    const [x0, z0] = cellCorner(i, j),
      afield = aimsIn(made, x0, z0, x0 + SQUARE, z0 + SQUARE)
        .map((s) => [s, aimed(s, KINDS[made.lands[s.land].kind].key)]);
    for (const [s, card] of [...(scenes.get(cellKey(i, j)) ?? []).map((s) => [s, dealt.get(s.id)]), ...afield])
      // Each thing of a scene stands on the ground of its own spot.
      if (card) put(solidsOf({ plan: card.plan, x: s.x, z: s.z, yaw: Math.atan2(s.dx, s.dz) }, 0)
        .map(([x, z, r, low, high]) => {
          const y = world.land(x, z);
          return { ...circle([x, z, r, y + low, y + high]), light: true };
        }), cellKey(i, j));
  }
  // The palisades, tents and logs of camps, and the stones where a rare beast lies.
  let dens = null;
  function lair(i, j) {
    if (!dens) {
      dens = new Map();
      for (const l of world.lairs) {
        const [i0, j0] = cellOf(l.x - l.r - 6, l.z - l.r - 6),
          [i1, j1] = cellOf(l.x + l.r + 6, l.z + l.r + 6);
        for (let a = i0; a <= i1; a++)
          for (let b = j0; b <= j1; b++) dens.set(cellKey(a, b), [...(dens.get(cellKey(a, b)) ?? []), l]);
      }
    }
    for (const l of dens.get(cellKey(i, j)) ?? []) {
      if (built.has(l.id)) continue;
      built.add(l.id);
      put(fences(world, l).map(([x, z, r, h]) => ({ x, z, r, y: world.land(x, z), h, light: true })));
    }
  }
  // Farms and mills stand there as soon as one of their squares is asked for.
  const farms = new Set();
  function farm(i, j) {
    const [x, z] = cellCorner(i, j);
    for (const p of world.farms(x + SQUARE / 2, z + SQUARE / 2, SQUARE * 0.71)) {
      if (farms.has(p.id)) continue;
      farms.add(p.id);
      put(housed(p));
    }
  }
  // The posts at the forks: those of every land that a square and its rim belong to.
  const posted = new Set(),
    POST = { r: 0.28, h: 3 };
  function posts(i, j) {
    const [x, z] = cellCorner(i, j);
    for (const [a, b] of [[0.5, 0.5], [-0.1, -0.1], [1.1, -0.1], [-0.1, 1.1], [1.1, 1.1]]) {
      const land = world.landAt(x + a * SQUARE, z + b * SQUARE);
      if (posted.has(land)) continue;
      posted.add(land);
      put((world.signs?.(land) ?? []).map((s) => ({ ...POST, x: s.x, z: s.z, y: world.land(s.x, s.z), light: true })));
    }
  }
  world.builder((i, j) => {
    for (const n of towns.get(cellKey(i, j)) ?? []) village(n);
    farm(i, j);
    posts(i, j);
    lair(i, j);
    scene(i, j);
    return walls.get(cellKey(i, j));
  });
}
