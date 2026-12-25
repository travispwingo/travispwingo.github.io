// Who holds the outposts, camps and strongholds of made land, what they and their places are called, and
// where the rare beasts lie. The spots are chosen in land/lairs.js, the plans stand in tables/camps.js.
// Everything follows from the world alone.
import { chance, hash, saltOf, SALT } from '../world.js';
import { habitats } from '../tables/habitats.js';
import { CHIEFS, ELDERS, PLACES, STYLE, clear, hurdles, planOf } from '../tables/camps.js';

const known = new WeakMap();
const yawOf = ({ dx, dz }) => Math.atan2(dx, dz);
// A place of the plan in the land. The way in, +z of the plan, looks along dx, dz.
const out = ({ x, z, dx, dz }, a, b) => [x + a * dz + b * dx, z - a * dx + b * dz];

// Every such place of a world: Map id -> { lair, style, plan, hard, folk, name, chief, level }. `hard` are
// the circles nobody stands in, measured like the plan. Names are dealt out in turn, so that none comes
// twice before all have been used.
function lore(world) {
  if (known.has(world)) return known.get(world);
  const all = new Map(),
    salt = saltOf(world.made.root, SALT.spawn) + 30,
    turns = {},
    next = (what, list, step = 1) => {
      turns[what] ??= Math.floor(chance(list.length, turns.length ?? 0, salt) * list.length);
      return list[(turns[what] += step) % list.length];
    };
  for (const lair of world.lairs) {
    const { kind } = world.card('g:' + lair.land),
      { folk, elders } = habitats[kind],
      style = STYLE[folk[0]],
      plan = planOf(lair, style),
      level = world.level(lair.x, lair.z),
      one = { lair, style, plan, hard: hurdles(plan), folk, level };
    if (lair.kind === 'haunt') {
      one.elder = elders[lair.slot % 2 && elders.length > 1 ? 0 : elders.length - 1];
      one.chief = one.name = next(one.elder, ELDERS[one.elder]);
    } else {
      const { first, by } = CHIEFS[style];
      one.chief = next('first' + style, first) + ' ' + next('by' + style, by);
      one.name = next(lair.kind + style, PLACES[style][lair.kind]);
    }
    all.set(lair.id, one);
  }
  known.set(world, all);
  return all;
}

// The circles that stop a walker there, in metres of the world: [x, z, radius, height], ...
export const wallsOf = (world, lair) =>
  lore(world).get(lair.id).hard.map(([a, b, r, h]) => [...out(lair, a, b), r, h]);

// The camps of a land, whether anybody is awake there or not: { id, kind, name, x, z, r, yaw, level,
// species, leader, chief, count, chest }. `leader` is the species of the one who commands, `chief` his
// name, and `chest` where he keeps what he has.
export function campsOf(world, land) {
  if (!world.made) return [];
  return [...lore(world).values()].filter(({ lair }) => 'g:' + lair.land === land && lair.kind !== 'haunt')
    .map(({ lair, name, chief, folk, plan, level }) => ({
      id: lair.id, kind: lair.kind, name, chief, level, x: lair.x, z: lair.z, r: lair.r, yaw: yawOf(lair),
      species: folk.slice(0, 2), leader: folk[2], count: plan.posts.length, chest: out(lair, ...plan.chest),
    }));
}
// And its rare beasts: { id, species, name, x, z, r, level }.
export function raresOf(world, land) {
  if (!world.made) return [];
  return [...lore(world).values()].filter(({ lair }) => 'g:' + lair.land === land && lair.kind === 'haunt')
    .map(({ lair, name, elder, level }) =>
      ({ id: lair.id, species: elder, name, x: lair.x, z: lair.z, r: lair.r, level: level + 1 }));
}

// Of the health and of the strength of his rank, the chief of a camp has so much.
const SOFT = 0.7,
  MILD = 0.7;
// Those of them whose post lies in one square. `foe` and `chest` put a being on the list of the square,
// `mine` tells whether a place belongs to it.
export function garrison(world, { left, top, wide, mine, foe, chest, solids }) {
  for (const { lair, plan, hard, folk, elder, chief, level } of lore(world).values()) {
    const { x, z, r } = lair;
    if (x + r < left - 60 || x - r > left + wide + 60 || z + r < top - 60 ||
      z - r > top + wide + 60) continue;
    // The numbers of the people begin behind those of all beasts (cells.js); a strongbox keeps the one it had.
    const first = 1200 + (lair.slot % 30) * 20,
      box = 419 + (lair.slot % 30) * 20,
      tough = { outpost: 0, camp: 1, stronghold: 1, haunt: 1 }[lair.kind],
      sleepy = hash(lair.number, 3, 7);
    plan.posts.forEach(([a, b, who, band], k) => {
      const at = stand(lair, hard, solids, a, b);
      if (!at || !mine(at.x, at.z)) return;
      if (elder) return foe(first + k, elder, at, level + 1, { name: chief, lair: lair.id });
      if (who === 2) {
        const e = foe(first + k, folk[2], at, level,
          { name: chief, lair: lair.id, leads: true, pack: lair.id + ':' + band,
            rank: lair.kind === 'outpost' ? 'normal' : 'elite', yaw: yawOf(lair) });
        // He relies on his people and is softer than somebody of his rank who walks alone.
        if (lair.kind !== 'outpost') {
          e.max = e.hp = Math.round(e.max * SOFT);
          e.mild = MILD;
        }
        return;
      }
      // The watch at the way in never sleeps, one in three of the others does at night.
      foe(first + k, folk[who], at, level - ((k + tough) & 1), {
        pack: lair.id + ':' + band, leads: plan.posts.findIndex((p) => p[3] === band) === k, lair: lair.id,
        ...(band > 1 && !((sleepy >>> k) & 3) && { sleeper: 'night' }),
        ...(band === 1 && { yaw: yawOf(lair) }),
      });
    });
    const at = stand(lair, hard, solids, ...plan.chest);
    if (at && mine(at.x, at.z))
      chest(box, at, level + 1, elder ? 'Gnawed strongbox' : 'Strongbox of ' + chief);
    if (plan.walk) patrol(lair, folk, level, first + 14);
  }
  // Two walk between the gate and the road, but not on it, there and back again.
  function patrol(lair, folk, level, first) {
    const path = lair.path.filter((_, k) => k % 2 === 0).map(([a, b]) => ({ x: a, z: b })).reverse()
      .filter((p) => Math.hypot(p.x - lair.from[0], p.z - lair.from[1]) > 17);
    if (path.length < 2 || !mine(path[0].x, path[0].z)) return;
    let lead = null;
    for (let place = 0; place < 2; place++) {
      const at = { x: path[0].x + place * 0.9, z: path[0].z + place * 0.6 };
      if (!mine(at.x, at.z)) break;
      const e = foe(first + place, folk[0], at,
        level - place, { pack: lair.id + ':walk', leads: !place, lair: lair.id });
      lead ??= e;
      e.patrol = { path, lead, place };
    }
  }
}
// The nearest place to a post where the furniture leaves room, in the land.
function stand(lair, hard, solids, a, b) {
  const grown = (x, z) => {
    for (let k = 0; k < solids.length; k += 5)
      if (Math.hypot(solids[k] - x, solids[k + 1] - z) < solids[k + 2] + 0.6) return true;
    return false;
  };
  for (let k = 0; k < 24; k++) {
    const r = 0.8 * Math.sqrt(k),
      [u, v] = [a + r * Math.sin(k * 2.4), b + r * Math.cos(k * 2.4)];
    if (!clear(hard, u, v, 0.7)) continue;
    const [x, z] = out(lair, u, v);
    if (!grown(x, z)) return { x, z };
  }
  return null;
}
