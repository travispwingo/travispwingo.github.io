// A piece of ground on which something is laid out: what stands there already, where the roads run, and where
// a thing still finds room. Villages (settlement.js) and the farms and mills around them (hamlets.js) are
// both laid out with it. A place looks along (s, c), the sine and cosine of its yaw.
import { bulk, walls } from '../tables/rooms.js';
import { PLANT, TRUNK } from '../tables/plants.js';
import { ROOM, VILLAGES } from '../tables/villages.js';
import { survey, waterAt } from './tile.js';
import { SALT } from './salts.js';
import { borrowed, keyAt } from './runout.js';
import { floor, sqrt, abs, min, max, clamp, cosTurn, chance, hash, saltOf } from './numbers.js';

const { PI } = Math;
export const TURNS = 64;
// The sixty-four ways in which a thing may look, as [sine, cosine] of its yaw.
export const ways = Array.from({ length: TURNS }, (_, k) => [cosTurn(k / TURNS - 0.25), cosTurn(k / TURNS)]);
// The yaw that looks along (x, z), right to a thousandth. There is no arctangent in this folder.
export function yawOf(x, z) {
  const a = abs(x),
    b = abs(z),
    t = a <= b ? a / (b + 1e-12) : b / a,
    q = t * (0.99997726 + t * t * (-0.33262347 + t * t * (0.19354346 + t * t * (-0.11643287
      + t * t * (0.05265332
      - 0.01172120 * t * t))))),
    e = a <= b ? q : PI / 2 - q,
    r = z < 0 ? PI - e : e;
  return x < 0 ? -r : r;
}
// A place told from a thing that looks along (s, c): `a` metres to its left, `b` in front of it.
export const out = (p, a, b) => [p.x + a * p.c + b * p.s, p.z - a * p.s + b * p.c];
export const span = (x, z, a, b) => sqrt((x - a) * (x - a) + (z - b) * (z - b));
// Squared distance from (x, z) to the line from a to b.
export function off(x, z, ax, az, bx, bz) {
  const ex = bx - ax,
    ez = bz - az,
    t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez + 1e-9), 0, 1),
    dx = x - ax - ex * t,
    dz = z - az - ez * t;
  return dx * dx + dz * dz;
}

export const REACH = 47; // metres from the middle of the level ground within which a village stays
const STREET = 0.85, // half the width of a path to a door
  FRONT = 4.7; // from the middle of a house to the step in front of its door

// `pad` is the middle of the ground, `reach` how far from it things may stand, and `lot` tells the dice of
// several places in one land apart.
export class Site {
  constructor(c, l, pad = c.pads[l.id], reach = REACH, lot = 0) {
    const p = c.roads.parts,
      salt = saltOf(c.root, SALT.village) + lot * 101;
    // `deck` answers how high the floor of its square lies at a place, or null, and `fans` are the places
    // that
    // have to stay open to the eye (plaza.js).
    Object.assign(this, { c, l, pad, reach, x: pad.x, z: pad.z, height: survey(c).height, items: [],
      paths: [], fans: [], deck: () => null });
    this.dice = (n, k = 0) => chance(l.id * 512 + n, k, salt);
    this.salt = hash(l.id, 7, salt);
    this.roads = [];
    for (let o = 0; o < p.length; o += 8) {
      const far = off(pad.x, pad.z, p[o], p[o + 1], p[o + 4], p[o + 5]);
      if (far < (reach + 19) * (reach + 19))
        this.roads.push([p[o], p[o + 1], p[o + 4], p[o + 5], max(p[o + 3], p[o + 7]), p[o + 2], p[o + 6]]);
    }
  }
  // Metres to the edge of the nearest road.
  road(x, z) {
    let best = 1e9;
    for (const [ax, az, bx, bz, wide] of this.roads) best = min(best, sqrt(off(x, z, ax, az, bx, bz)) - wide);
    return best;
  }
  // The nearest point in the middle of a road, with the way it runs.
  onRoad(x, z) {
    let best = 1e18,
      to = null;
    for (const [ax, az, bx, bz, wide] of this.roads) {
      const d = off(x, z, ax, az, bx, bz);
      if (d >= best) continue;
      const ex = bx - ax,
        ez = bz - az,
        long = sqrt(ex * ex + ez * ez) + 1e-9,
        t = clamp(((x - ax) * ex + (z - az) * ez) / (long * long), 0, 1);
      best = d;
      to = { x: ax + ex * t, z: az + ez * t, wide, dx: ex / long, dz: ez / long };
    }
    return to;
  }
  dry(x, z, r) {
    return !waterAt(this.c, x, z, r + 0.8);
  }
  // Where a foot comes down: on the ground, or on the floor over it.
  foot(x, z) {
    return max(this.height(x, z), this.deck(x, z) ?? -1e9);
  }
  // Is there room for circles [a, b, r] of a thing at p? `gap` keeps it from its neighbours, `verge` from
  // the road,
  // and `eaves` what hangs over its circles from the open ground of those who arrive; for a thing lower than
  // a knee
  // it is null, and that may stand there.
  free(p, circles, gap = 0.4, verge = 0.5, spared = null, eaves = 0.5) {
    let reach = 0;
    for (const [a, b, r] of circles) reach = max(reach, sqrt(a * a + b * b) + r);
    if (span(p.x, p.z, this.x, this.z) + reach * 0.5 > this.reach) return false;
    const near = this.items.filter((i) => i !== spared && span(p.x, p.z, i.x, i.z) < reach + i.r + gap),
      lanes = this.paths.filter(([ax, az, , , bx, bz]) => {
        const d = reach + STREET + gap;
        return off(p.x, p.z, ax, az, bx, bz) < d * d;
      });
    for (const [a, b, r] of circles) {
      const [x, z] = out(p, a, b);
      if (this.road(x, z) < r + verge) return false;
      if (eaves !== null && this.fans.some((f) => inFan(f, x, z, r + eaves))) return false;
      for (const i of near)
        for (const [X, Z, R] of i.round) if (span(x, z, X, Z) < r + R + gap) return false;
      for (const [ax, az, , , bx, bz] of lanes) {
        const d = r + STREET + 0.1;
        if (off(x, z, ax, az, bx, bz) < d * d) return false;
      }
    }
    return true;
  }
  // Can somebody stand at (x, z), be it on a road or on the way to a door?
  stand(x, z, r) {
    for (const i of this.items) {
      if (i.tag === 'square' || span(x, z, i.x, i.z) >= r + i.r) continue;
      for (const [X, Z, R] of i.round) if (span(x, z, X, Z) < r + R) return false;
    }
    return true;
  }
  take(p, circles, tag = '') {
    let r = 0;
    const round = circles.map(([a, b, q, tall = 0]) => {
      r = max(r, sqrt(a * a + b * b) + q);
      return [...out(p, a, b), q, tall];
    });
    const item = { x: p.x, z: p.z, r, round, tag };
    this.items.push(item);
    return item;
  }
  // The highest and the lowest ground under a thing.
  level(p, circles) {
    let low = 1e9,
      high = -1e9;
    for (const [a, b, r] of circles)
      for (const [m, n] of [[a, b], [a + r * 0.7 * (a < 0 ? -1 : 1), b + r * 0.7 * (b < 0 ? -1 : 1)]]) {
        const h = this.foot(...out(p, m, n));
        low = min(low, h);
        high = max(high, h);
      }
    return { low, high };
  }
  // The first of these places, best first, where a thing finds room, dry and level ground, and a straight way
  // from its door. `goal(x, z)` answers where that way leads.
  // With `view` nothing may stand in the open ground before it either, counted from so many metres before its
  // middle, and nothing will. What stands on something else, like a stall on a square, names that with `on`.
  put(places, circles, { gap = 0.4, verge = 0.5, steep = 0.9, door = 0, goal = null, tag = '', view = 0,
    on = null, eaves = 0.5 } = {}) {
    places.sort((p, q) => q.score - p.score || p.x - q.x || p.z - q.z);
    for (const even of door ? [steep, steep * 2, steep * 3.4] : [steep, steep * 2]) {
      for (const p of places) {
        if (!this.free(p, circles, gap, verge, on, eaves) || (view && !this.seen(p, view))) continue;
        let lane = null;
        if (door) {
          const [x, z] = out(p, 0, door),
            to = goal(x, z);
          lane = to && this.lane(x, z, to.x, to.z, circles, p);
          if (!lane) continue;
        }
        const { low, high } = this.level(p, circles),
          // The floor lies no lower than the way to its door, and the hill behind may not look in at the
          // window.
          y = max(min(high, low + 0.55), door ? this.foot(...out(p, 0, door)) : -1e9);
        if (high - low > even || high - y > max(0.8, even * 0.45) || y - low > even + 0.5 || !this.dry(p.x,
          p.z, circles.length > 1 ? 5 : circles[0][2])
          || circles.some(([a, b, r]) => !this.dry(...out(p, a, b), r - 0.8))) continue;
        this.take(p, circles, tag);
        if (view) this.fans.push(this.before(p, view, tag));
        if (lane) this.paths.push(lane);
        return { ...p, low, high, y, yaw: yawOf(p.s, p.c) };
      }
    }
    return null;
  }
  before(p, view, what) {
    const [x, z] = out(p, 0, view);
    return { ...fan({ x, z, s: p.s, c: p.c }), what };
  }
  // Is the ground before it open?
  seen(p, view) {
    const f = this.before(p, view);
    return this.items.every((i) => i.tag === 'square' || i.tag === 'heart'
      || i.round.every(([x, z, r]) => !inFan(f, x, z, r)));
  }
  // A straight path, if nothing stands in its way.
  lane(ax, az, bx, bz) {
    const long = span(ax, az, bx, bz);
    if (long > 22) return null;
    for (const i of this.items) {
      const d = i.r + STREET + 0.3;
      if (i.tag === 'square' || off(i.x, i.z, ax, az, bx, bz) >= d * d) continue;
      for (const [x, z, r] of i.round) {
        const e = r + STREET + 0.15;
        if (off(x, z, ax, az, bx, bz) < e * e) return null;
      }
    }
    const [y, z] = [this.foot(ax, az), this.foot(bx, bz)];
    return [ax, az, y, STREET, bx, bz, z, STREET];
  }
}

// The open ground before whoever stands at (x, z) and looks along (s, c).
const FAN = 12; // metres before and behind a place that stay free, sixty degrees wide
export const fan = ({ x, z, s, c }, face = 1, long = FAN) => ({ x, z, s: s * face, c: c * face, long });
// Does a circle reach into such a fan?
export function inFan(f, x, z, r) {
  const a = abs((x - f.x) * f.c - (z - f.z) * f.s),
    b = (x - f.x) * f.s + (z - f.z) * f.c;
  if (b <= -r || a * 0.8660254 - b * 0.5 >= r) return false;
  // Behind its point only what touches the point.
  return b < 0 ? a * a + b * b < r * r : a * a + b * b < (f.long + r) * (f.long + r);
}

// What a plan is laid out with. Every word of it finds a place on the site, puts something down there and
// writes it into the plan. `middle` is the square, { x, z, r }, and `look` the row of its land in
// tables/villages.js.
export function hands(site, plan, middle, look) {
  const { dice, pad } = site,
    R = middle.r;
  // Where a door leads to: the road or the edge of the square, whichever is nearer.
  const goal = (x, z) => {
    const road = site.onRoad(x, z),
      a = road ? span(x, z, road.x, road.z) - road.wide : 1e9,
      m = span(x, z, middle.x, middle.z),
      b = m - R;
    if (b < a) {
      const t = (R - 0.6) / m;
      return { x: middle.x + (x - middle.x) * t, z: middle.z + (z - middle.z) * t };
    }
    const t = (road.wide - 0.3) / (a + road.wide);
    return { x: road.x + (x - road.x) * t, z: road.z + (z - road.z) * t };
  };
  // Places round the square at `far` metres from its edge, that look at it.
  const around = (far, value, from = 0) => {
    const list = [];
    for (let k = 0; k < TURNS; k++) {
      const [s, n] = ways[k],
        d = R + far;
      list.push({ x: middle.x - s * d, z: middle.z - n * d, s, c: n, score: value(s, n, k)
        + 0.3 * dice(from, k) });
    }
    return list;
  };
  // Both sides of all roads, looking at them.
  const beside = (set, value, from = 0, near = 9) => {
    const list = [];
    let k = 0;
    for (const [ax, az, bx, bz, wide] of site.roads) {
      const long = span(ax, az, bx, bz),
        dx = (bx - ax) / (long + 1e-9),
        dz = (bz - az) / (long + 1e-9);
      for (let t = 1; t < long; t += 2.4)
        for (const side of [-1, 1]) {
          const d = wide + set + 0.8 * dice(from, ++k),
            x = ax + dx * t - dz * side * d,
            z = az + dz * t + dx * side * d,
            far = span(x, z, pad.x, pad.z);
          if (far < near || far > site.reach) continue;
          list.push({ x, z, s: dz * side, c: -dx * side, score: value(far, x, z) + 0.3 * dice(from + 1, k) });
        }
    }
    return list;
  };

  const thing = (name, p, detail = null, y = site.foot(p.x, p.z)) => {
    const yaw = p.yaw ?? yawOf(p.s, p.c);
    plan.things.push([name, p.x, p.z, yaw, detail, y]);
    return { x: p.x, z: p.z, yaw, y, s: p.s, c: p.c };
  };
  // Puts a thing down at the best of these places, or leaves it out.
  const set = (name, places, how = {}, detail = null) => {
    const p = site.put(places, how.room ?? bulk[name] ?? ROOM[name], { steep: 0.6, tag: name, ...how });
    return p && thing(name, p, detail);
  };

  const house = (trade, places, how = {}) => {
    const p = site.put(places, ROOM.house, { door: FRONT, goal, gap: 1.1, tag: 'house', eaves: 1.2, ...how });
    if (!p) return null;
    plan.houses.push([p.x, p.z, p.yaw, trade, p.y, p.low]);
    return Object.assign(p, { trade });
  };
  const by = (h, list) => list.map(([a, b, turn = 0, score = 0], k) => {
    const [x, z] = out(h, a, b),
      [s, n] = turn === 0 ? [h.s, h.c] : turn === 2 ? [-h.s, -h.c] : turn === 1 ? [h.c, -h.s] : [-h.c, h.s];
    return { x, z, s, c: n, score: score - 0.02 * k };
  });
  // The houses that stand by now, each with the way it looks.
  const homes = () => plan.houses.map(([x, z, yaw, trade, y], n) => {
    const near = site.items.find((i) => i.tag === 'house' && i.x === x && i.z === z),
      [a, b] = near.round, // two corners at its back tell how it is turned
      far = span(a[0], a[1], b[0], b[1]);
    return { x, z, yaw, trade, y, n, c: (b[0] - a[0]) / far, s: (a[1] - b[1]) / far };
  });
  // A bed beside or behind every home, while there are no more than `most`.
  const gardens = (homes, most = 6, steep = 0.8) => {
    for (const h of homes) {
      if (h.trade !== 'home' || plan.gardens.length > most || (steep < 1 && dice(120, h.n) < 0.12)) continue;
      const w = 4 + floor(dice(121, h.n) * 3) * 0.7,
        d = 4.2 + floor(dice(122, h.n) * 3) * 0.7,
        side = dice(123, h.n) < 0.5 ? 1 : -1,
        bed = [];
      for (const a of [-1, 1]) for (const b of [-1, 0, 1]) bed.push([a * (w / 2 - 1.2), b * (d / 2 - 1.2),
        1.25]);
      const p = site.put([...by(h, [[side * (4.4 + w / 2), 0.6], [-side * (4.4 + w / 2), 0.6], [0,
        -4.6 - d / 2, 2]]),
        ...(steep < 1 ? [] : [7, 13, 20].flatMap((far) => around(far, () => -far, 128)))], bed,
        { gap: 0.25, verge: 0.9, steep, tag: 'garden' });
      if (p) plan.gardens.push({ x: p.x, z: p.z, yaw: p.yaw, w, d, y: p.low, high: p.high, s: p.s, c: p.c,
        rim: [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => site.height(...out(p, (a * w) / 2,
          (b * d) / 2))),
        sows: look.sows[floor(dice(124, h.n) * look.sows.length)] });
    }
    // On steep land they are laid out on the slope.
    if (!plan.gardens.length && steep < 1) gardens(homes, 1, 1.8);
  };
  const lamp = (places, gap = 0.3) => {
    const p = site.put(places, bulk.post, { gap, verge: 0.35, steep: 9, tag: 'lamp', eaves: 1 });
    if (p) plan.lamps.push([p.x, p.z, p.yaw, p.low]);
  };
  // Beside the heart they planted what grows there: nothing violet or pink stands behind the burnt land.
  const region = borrowed(site.c, middle.x, middle.z, 0.5),
    grown = region < 0 ? look.trees : VILLAGES[keyAt(site.c, region)].trees;
  // Plants the k-th tree at the best of these places.
  const plant = (list, k, size) => {
    if (!grown.length) return;
    let t = dice(270, k) * grown.reduce((sum, [, n]) => sum + n, 0);
    const [name] = grown.find(([, n]) => (t -= n) < 0) ?? grown[0],
      // A crown may hang over a fence or a path, but not into a roof.
      crown = (TRUNK[PLANT[name] ?? name]?.crown ?? 1.6) * size * 0.66,
      p = site.put(list, [[0, 0, crown]], { gap: 0.4, verge: 0.4, steep: 1.6, tag: 'tree' });
    if (p) plan.trees.push([name, p.x, p.z, size, p.yaw, site.height(p.x, p.z)]);
  };
  // `many` of them between `near` and `far` metres from the middle.
  const trees = (many, near = 13, reach = 45) => {
    for (let k = 0; k < many; k++) {
      const list = [];
      for (let q = 0; q < 26; q++) {
        const [s, n] = ways[floor(dice(210 + k, q) * TURNS)],
          far = near + (reach - near) * sqrt(dice(230 + k, q));
        list.push({ x: middle.x + s * far, z: middle.z + n * far, s, c: n, score: dice(250 + k, q) });
      }
      plant(list, k, 0.72 + 0.26 * dice(271, k));
    }
  };
  // Whoever comes in by `door` sees no empty land behind the square: trees stand in the gaps of the houses
  // that close it. A place in his picture is told by its metres to the side for each metre ahead.
  const backdrop = (door, many, from = 0) => {
    const seen = ({ x, z }) => {
      const ahead = (x - door.x) * door.s + (z - door.z) * door.c;
      return [((x - door.x) * door.c - (z - door.z) * door.s) / max(ahead, 1), ahead];
    };
    for (let k = 0; k < many; k++) {
      const list = [],
        tall = site.items.filter((i) => ['house', 'inn', 'tower',
          'tree'].includes(i.tag)).map((i) => [...seen(i), i.r])
          .filter(([, ahead]) => ahead > 4);
      for (let q = 0; q < 60; q++) {
        const aside = (dice(290 + k + from, q) - 0.5) * 2.2,
          ahead = R + 8 + (R + 22) * dice(310 + k + from, q),
          x = door.x + door.s * ahead + door.c * aside * ahead,
          z = door.z + door.c * ahead - door.s * aside * ahead,
          open = tall.reduce((least, [a, far, r]) => min(least, abs(a - aside) - (r * 0.8) / far), 0.4);
        if (open > 0.03 && span(x, z, middle.x, middle.z) > R + 5)
          list.push({ x, z, s: door.s, c: door.c, score: open - ahead * 0.006 });
      }
      plant(list, 20 + k + from, 0.86 + 0.24 * dice(271, 20 + k + from));
    }
  };
  return { goal, around, beside, thing, set, house, by, homes, gardens, lamp, trees, backdrop };
}

// All that stops a walker.
export function solidsOf(plan, site, inside = []) {
  const rows = [],
    put = (x, z, r, foot, tall) => rows.push(x, z, r, foot - 0.4, foot + tall);
  for (const { round, tag, x, z } of site.items) {
    if (['square', 'inn', 'garden', 'folk', 'tree', 'washing'].includes(tag)) continue;
    const foot = site.foot(x, z);
    for (const [a, b, r, tall] of round) if (r) put(a, b, r, foot, max(tall, 0.6));
  }
  for (const [p, circles] of inside)
    for (const [a, b, r, tall] of circles) put(...out(p, a, b), r, plan.y, max(tall, 0.6));
  for (const [, x, z, scale, , y] of plan.trees) put(x, z, 0.42 * scale, y, 5);
  // The bed is fenced on three sides and open in the middle of its front. There is a post every 0.9 metres at
  // most: between two that stand wider the footpaths see a gap, and a hero who is led through it is held
  // there.
  for (const g of plan.gardens) {
    const [w, d] = [g.w / 2, g.d / 2],
      fence = [[-w / 2, d], [-w, d], [-w, -d], [w, -d], [w, d], [w / 2, d]];
    put(...out(g, ...fence[0]), 0.3, g.y, 1);
    for (let k = 1; k < fence.length; k++) {
      const [[a, b], [e, f]] = [fence[k - 1], fence[k]],
        n = 1 + floor(max(abs(e - a), abs(f - b)) / 0.9);
      for (let t = 1; t <= n; t++) put(...out(g, a + ((e - a) * t) / n, b + ((f - b) * t) / n), 0.3, g.y, 1);
    }
  }
  if (plan.inn) for (const [a, b, r, tall] of walls(plan.inn)) put(...out(plan.inn, a, b), r, plan.inn.y,
    tall);
  // Between two things that stand closer than a metre no footpath leads through (footpaths.js), but a hero
  // who
  // slides along them slips in, and does not find his way out again. Such a gap is no way: it is closed.
  // Where three
  // stand like that round a hole, the hole is filled as well.
  const all = rows.length,
    close = new Map();
  for (let i = 0; i < all; i += 5) {
    const near = new Map();
    for (let k = i + 5; k < all; k += 5) {
      const [dx, dz] = [rows[k] - rows[i], rows[k + 1] - rows[i + 1]],
        far = sqrt(dx * dx + dz * dz),
        gap = far - rows[i + 2] - rows[k + 2];
      if (gap >= 1) continue;
      const t = far ? (rows[i + 2] + gap / 2) / far : 0;
      near.set(k, [rows[i] + dx * t, rows[i + 1] + dz * t]);
      if (gap > 0.1) between(near.get(k), gap / 2 + 0.05, i, k);
    }
    close.set(i, near);
  }
  function between([x, z], r, i, k) {
    rows.push(x, z, r, min(rows[i + 3], rows[k + 3]), min(rows[i + 4], rows[k + 4]));
  }
  for (const [i, near] of close) for (const [k, p] of near) for (const [m, q] of close.get(k)) {
    const o = near.get(m);
    if (!o) continue;
    const [x, z] = [(p[0] + q[0] + o[0]) / 3, (p[1] + q[1] + o[1]) / 3],
      r = min(...[i, k, m].map((n) => span(x, z, rows[n], rows[n + 1]) - rows[n + 2]));
    if (r > 0.1) between([x, z], r, i, k);
  }
  return new Float32Array(rows);
}
