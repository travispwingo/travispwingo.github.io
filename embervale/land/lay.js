// The land as those see it who dress it: one short answer about a place, and the few things near by that
// plants have to make room for. Everything here is asked of tile.js; nothing is made up.
import { KINDS } from './kinds.js';
import { HEART, SEA, outside } from './stamp.js';
import { SALT } from './salts.js';
import { climbTo, climbsOf } from './climbs.js';
import { hamlets } from './hamlets.js';
import { settlement } from './settlement.js';
import { stops } from './stops.js';
import { aimsIn } from './aims.js';
import { survey, natureAt, roadAt } from './tile.js';
import { near, nearest, squareAt, lakeGap } from './rivers.js';
import { floor, sqrt, abs, min, max, cosTurn, hash, saltOf, dirs } from './numbers.js';
import { SOILS } from '../tables/soils.js';

const FAR = 99,
  VILLAGE = 48; // metres round the middle of a village where only its own trees stand
const lays = new WeakMap();
// Answers S:
//   S.land, S.root       the land itself, and the number of this world
//   S.at(x, z, o) -> o   y: the ground, gap: metres to water, road: metres to the edge of a road;
//                        both are below 0 within, and 99 far off
//   S.edge(x, z, y, o)   the same when the height is known already, which is most of the work
//   S.views              [x, z, the way one looks as dx, dz, metres, half the width]: overlooks, where a giant
//                        comes into sight, and from the road to a scene. Nothing tall stands in the way
//   S.kept               a store for what others have worked out about this land and may be asked again
//   S.nature(x, z, slope, y) -> { wood, rock, wet }, each 0 to 1
//   S.kind(x, z, dice)   the key of the kind of land; where two meet, `dice` from 0 to 1 gives both a share
//   S.whose(x, z, dice)  the number of that land in land.lands
//   S.below(number, share)  the height that this share of that land does not reach
//   S.stops              the places of small scenes, see stops.js. Its `spots` know those of aims.js as well
//   S.sites              settlements, camps and the feet of giants, [{ id, x, z, r, dx, dz, fields, near }]:
//                        nothing tall within r, nothing low within `near`, fields as far as `fields`, and dx,
//                        dz is the way they lie, of length 1
export function layOf(land) {
  if (!lays.has(land)) lays.set(land, make(land));
  return lays.get(land);
}
function make(land) {
  const { height, open } = survey(land),
    nature = {},
    salt = saltOf(land.root, SALT.slot);
  const sites = land.pads.map((p, id) => {
    // A village lies along its road, and its fields lie as it does.
    let way = null;
    for (let k = 0; k < 16 && !way; k++)
      way = roadAt(land, p.x + dirs[k * 2] * p.r * 0.7, p.z + dirs[k * 2 + 1] * p.r * 0.7);
    const turn = (hash(id, 1, salt) & 15) * 2;
    return { id, x: p.x, z: p.z, r: VILLAGE, near: 0, dx: way ? way.dx : dirs[turn], dz: way ? way.dz : dirs[turn + 1],
      fields: p.r + 165, out: (VILLAGE + FAR) * (VILLAGE + FAR) };
  });
  // A giant wants room as well, but nobody ploughs round it.
  for (const f of land.feet)
    sites.push({ id: sites.length, x: f.x, z: f.z, r: f.r, near: f.r - 23, dx: f.dx, dz: f.dz, fields: 0,
      out: (f.r + FAR) * (f.r + FAR) });
  const places = stops(land),
    { paths } = places,
    sights = [];
  // Nor does anybody plant where outlaws and beasts live.
  for (const f of places.camps) {
    const r = f.kind === 'haunt' ? f.r * 0.6 : f.r;
    sites.push({ id: sites.length, x: f.x, z: f.z, r, near: r * 0.6, dx: f.dx, dz: f.dz, fields: 0,
      out: (r + FAR) * (r + FAR) });
  }
  // Farms, mills and hamlets keep their yards free, and most of them plough the land around.
  const farms = land.lands.flatMap((l) => hamlets(land, l.id));
  for (const { x, z, r, yaw, fields } of farms)
    sites.push({ id: sites.length, x, z, r: r - 4, near: 0, dx: cosTurn(yaw / 6.283185307179586 - 0.25),
      dz: cosTurn(yaw / 6.283185307179586), fields, out: (r + FAR) * (r + FAR) });
  // From the path to a giant one sees him on the last three hundred metres, every thirty steps and up to his door.
  // The way may wind round his hill, so the steps count and not how much nearer they bring one.
  for (const f of land.feet) {
    const { first, count } = climbTo(land, f.id),
      p = climbsOf(land).parts;
    let gone = 30;
    for (let k = first; k < first + count; k++) {
      const [x, z] = [p[k * 8], p[k * 8 + 1]],
        d = sqrt((f.x - x) * (f.x - x) + (f.z - z) * (f.z - z));
      if (d < f.r + 300 && d > f.r + 6 && gone >= 30) {
        sights.push([x, z, (f.x - x) / d, (f.z - z) / d, d - f.r * 0.6, 11]);
        gone = 0;
      }
      gone += sqrt((p[k * 8 + 4] - x) * (p[k * 8 + 4] - x) + (p[k * 8 + 5] - z) * (p[k * 8 + 5] - z));
    }
  }
  for (const { x, z, from, sights: more = [] } of places.list)
    for (const [a, b] of from ? [from, ...more] : more) {
      const d = sqrt((x - a) * (x - a) + (z - b) * (z - b));
      if (d < 75) sights.push([a, b, (x - a) / d, (z - b) / d, d + 4, 9]);
    }
  // Metres to whatever the people of a village keep clean of grass: its ways, its square, its walls and beds.
  const plans = new Map();
  function inVillage(pad, x, z) {
    let plan = pad.square ? pad : plans.get(pad);
    if (!plan) plans.set(pad, (plan = settlement(land, land.pads.indexOf(pad))));
    const { square, paths: ways, solids, gardens = [], inn } = plan;
    let gap = sqrt((x - square.x) * (x - square.x) + (z - square.z) * (z - square.z)) - square.r;
    for (const q of ways) {
      const [ax, az, , half, bx, bz] = q,
        ex = bx - ax,
        ez = bz - az,
        t = min(1, max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez + 1e-9))),
        dx = x - ax - ex * t,
        dz = z - az - ez * t;
      gap = min(gap, sqrt(dx * dx + dz * dz) - half);
    }
    for (let k = 0; k < solids.length; k += 5) {
      const dx = x - solids[k],
        dz = z - solids[k + 1];
      if (abs(dx) < 8 && abs(dz) < 8) gap = min(gap, sqrt(dx * dx + dz * dz) - solids[k + 2]);
    }
    for (const { x: gx, z: gz, yaw, w, d } of gardens) {
      const c = cosTurn(yaw / 6.283185307179586),
        s = cosTurn(yaw / 6.283185307179586 - 0.25),
        dx = x - gx,
        dz = z - gz;
      gap = min(gap, max(abs(dx * c - dz * s) - w / 2, abs(dx * s + dz * c) - d / 2));
    }
    // Nor does anything grow through the floor of the inn.
    if (inn) {
      const dx = x - inn.x,
        dz = z - inn.z;
      gap = min(gap, max(abs(dx * inn.c - dz * inn.s) - inn.w / 2, abs(dx * inn.s + dz * inn.c) - inn.d / 2));
    }
    return gap;
  }
  const edge = (x, z, y, o) => {
    o.y = y;
    o.road = nearest(land.roads, x, z) ? near.gap : FAR;
    // A trodden path keeps the plants off as well.
    if (o.road > 0 && nearest(paths, x, z)) o.road = min(o.road, near.gap + 0.5);
    for (const p of land.pads) {
      const d = (p.x - x) * (p.x - x) + (p.z - z) * (p.z - z);
      if (d < 54 * 54) o.road = min(o.road, inVillage(p, x, z));
    }
    for (const p of farms)
      if (abs(p.x - x) < 30 && abs(p.z - z) < 30) o.road = min(o.road, inVillage(p, x, z));
    o.gap = nearest(land.rivers, x, z) ? near.gap : FAR;
    const k = squareAt(x, z),
      { first, list } = land.lakeBins;
    for (let q = first[k]; q < first[k + 1]; q++) o.gap = min(o.gap, lakeGap(land.lakes[list[q]], x, z));
    // How far the sea is one reads off the height: a beach rises about one metre in three. The low hollows
    // right beside the heart are dry.
    if (y < SEA + 4 && (z > HEART.bottom || outside(x, z) > 20)) o.gap = min(o.gap, (y - SEA - 0.4) * 3);
    return o;
  };
  return {
    land,
    root: land.root,
    sites,
    blank: () => ({ y: 0, gap: FAR, road: FAR }),
    kept: new Map(),
    stops: { ...places, spots: { get(key) {
      const i = floor((key + 2048) / 4096),
        j = key - i * 4096;
      return [...(places.spots.get(key) ?? []), ...aimsIn(land, i * 60, j * 60, i * 60 + 60, j * 60 + 60)];
    } } },
    views: [...land.lands.flatMap((l) => [...(l.views ?? []).map((v) => [...v, 78]), ...(l.looks ?? [])]),
      ...sights],
    at: (x, z, o) => edge(x, z, height(x, z), o),
    edge,
    nature: (x, z, slope, y) => natureAt(land, x, z, slope, y, nature),
    kind: (x, z, dice) => KINDS[land.lands[whose(x, z, dice)].kind].key,
    whose,
    below: (id, share) => below(land, id, share),
  };
  // The number of the land; where two meet, the dice decide.
  function whose(x, z, dice = 0.5) {
    const { count, land: own, share } = open(x, z);
    let most = 0,
      all = 0;
    for (let k = 0; k < count; k++) {
      all += share[k];
      if (share[k] > share[most]) most = k;
    }
    // Far from every border there is nothing to choose.
    if (share[most] < all * 0.97) {
      // Beside a burnt land only what is burnt itself grows, and no orchard blossoms on its slag.
      for (let k = 0; k < count; k++)
        if (SOILS[KINDS[land.lands[own[k]].kind].key].char && share[k] > all * 0.13) return own[k];
      dice *= all;
      for (let k = 0; k < count; k++) if ((dice -= share[k]) < 0) return own[k];
    }
    return own[most];
  }
}
// The height below which this share of a land lies.
function below(land, id, share) {
  const count = new Uint32Array(400),
    { high, own } = land;
  let all = 0;
  for (let i = 0; i < own.length; i++) {
    if (own[i] !== id || high[i] <= 0) continue;
    count[min(399, floor(high[i] / 100))]++;
    all++;
  }
  let k = 0;
  for (let sum = count[0]; k < 399 && sum < share * all; ) sum += count[++k];
  return k * 2 + SEA;
}
// Metres to the rim of the nearest settlement, for what grows tall or, with `low`, for grass and flowers.
export const roomAt = (S, x, z, low = false) => {
  let room = FAR;
  for (const s of S.sites) {
    const a = x - s.x,
      b = z - s.z,
      d = a * a + b * b;
    if (d < s.out) room = min(room, max(-s.r, sqrt(d) - (low ? s.near : s.r)));
  }
  return room;
};
