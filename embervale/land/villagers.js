// Who lives in a village, what they are called and where they stand by day, sit at dusk and sleep. Everybody
// has a trade, a face to the way by which people come, and a free metre in front.
import { CALLINGS, HOUSES, NAMES } from '../tables/people.js';
import { fittings } from '../tables/rooms.js';
import { SEATED, TRADES } from '../tables/trades.js';
import { PEOPLES } from './names.js';
import { SALT } from './salts.js';
import { TURNS, fan, inFan, out, span, ways, yawOf } from './plot.js';
import { floor, max, sqrt, chance, hash, saltOf } from './numbers.js';

// Which bodies are common among a people: human, wood elf, orc and dwarf, as in realm.js.
const BODIES = {
  dale: [0, 0, 3, 0, 1], mill: [0, 3, 0, 0, 2], reed: [1, 0, 1, 1, 0], forge: [3, 2, 3, 2, 0], star: [1, 0,
    1, 0, 1],
  hall: [0, 2, 3, 0, 0],
};
const MOST = 18,
  SEAT = 3; // metres from the middle of a square to the benches round it
// Which body somebody has whom the dice throw `t`, 0 to 1.
export const bodyOf = (people, t) => BODIES[people][floor(t * BODIES[people].length)];

// First names for all villages of a continent at once: none comes twice in one village, nor in two that
// touch.
const dealt = new WeakMap();
function namesOf(c) {
  if (dealt.has(c)) return dealt.get(c);
  const salt = saltOf(c.root, SALT.village + 1),
    all = c.lands.map(() => null);
  for (const l of c.lands) {
    const { key } = PEOPLES[c.realms[l.realm]?.people ?? 0],
      near = new Set(l.touch.flatMap(([n]) => (all[n] ? [...all[n].women, ...all[n].men] : []))),
      deal = (list, k) => {
        const mixed = [...new Set(list)].sort((a, b) =>
          hash(l.id, list.indexOf(a), salt + k) - hash(l.id, list.indexOf(b), salt + k));
        return [...mixed.filter((n) => !near.has(n)), ...mixed.filter((n) => near.has(n))].slice(0, MOST);
      };
    const women = deal(NAMES[key].women, 0),
      men = deal(NAMES[key].men.filter((n) => !women.includes(n)), 1);
    all[l.id] = { women, men, houses: deal(HOUSES[key], 2) };
  }
  dealt.set(c, all);
  return all;
}

const AWAKE = ['Innkeeper', 'Flight trainer', 'Warden'];

export function populate({ c, l, plan, site, within, by, homes, herbs, goods, forge, pride, stable, doors }) {
  const salt = saltOf(c.root, SALT.village + 2),
    dice = (n, k = 0) => chance(l.id * 64 + n, k, salt),
    names = namesOf(c)[l.id],
    { square } = plan,
    folk = [],
    seats = [];
  let apart = 1.5; // metres from one to the next
  const clear = (x, z) =>
    folk.every((f) => (f.x - x) * (f.x - x) + (f.z - z) * (f.z - z) > apart * apart);
  // Whoever comes sees the people of the square, and nobody stands in his way or before his lens.
  const near = doors.map((w) => fan(w, 1, 7.4));
  const open = (x, z, verge = 0.6) => site.stand(x, z, 0.5) && clear(x, z) && site.road(x, z) > verge
    && !near.some((f) => inFan(f, x, z, 0.4)) && !before(x, z);
  const before = (x, z) => site.fans.some((f) => (f.what || f.back) && inFan(f, x, z, 0.4));
  const live = (role, p, woman, more = {}) => {
    if (!p || folk.length >= MOST) return null;
    const n = folk.length,
      her = woman ?? dice(1, n) < 0.5,
      first = names[her ? 'women' : 'men'][n],
      one = {
        id: `p:${plan.id}:${n}`, role, name: n % 3 === 2 ? first : first + ' ' + names.houses[n], woman: her,
        x: p.x, z: p.z, yaw: p.yaw ?? yawOf(p.s, p.c), race: bodyOf(plan.people, dice(2, n)), ...more,
      };
    // Everybody has something to do in his hands.
    if (TRADES[role]) Object.assign(one, { garb: role + ' at work', work: TRADES[role][1] });
    folk.push(one);
    return one;
  };
  // The first free of several places told from a thing: beside it and in front of it.
  const spots = (p, list, free = open) => {
    if (!p) return null;
    for (const q of by(p, list))
      if (free(q.x, q.z)
        // Whoever talks to him needs room as well.
        && site.stand(q.x + 1.2 * q.s, q.z + 1.2 * q.c, 0.55)) {
        site.take(q, [[0, 0, 0.45]], 'folk');
        return q;
      }
    return null;
  };
  // Beside the thing he works at a trader may stand at the edge of its open ground.
  const beside = (own) => (x, z) => site.stand(x, z, 0.5) && clear(x, z) && site.road(x, z) > 0.4
    && !near.some((f) => inFan(f, x, z, 0.4))
    && !site.fans.some((f) => (f.back || (f.what && f.what !== own)) && inFan(f, x, z, 0.4));

  const { inn } = plan;
  if (inn) {
    const [a, b] = fittings(inn).keeper,
      [x, z] = out(inn, a, b);
    live('Innkeeper', { x, z, s: inn.c, c: -inn.s }, undefined, { indoors: true });
    const f = fittings(inn);
    for (const [u, v, , kind] of f.tables)
      for (const [m, n] of kind === 'long' ? [[-1.1, -1], [1.1, 0.4]] : [[1.25, 0], [0, -1.25]]) {
        const [p, q] = out(inn, u + m, v + n),
          to = yawOf(-(m * inn.c + n * inn.s), m * inn.s - n * inn.c);
        seats.push({ x: p, z: q, yaw: to, sit: true, indoors: true });
      }
  }
  if (forge) live('Blacksmith', spots(forge, [[1.9, 1.5], [-1.9, 1.5], [2.1, 0.9], [-2.1, 0.9], [0, 2.4]],
    beside('smithy')));
  live('Quartermaster', spots(goods, [[1.1, 1.75], [-1.1, 1.75], [0, 2], [2.4, 0.9], [-2.4, 0.9], [2.4,
    -0.5], [-2.4, -0.5],
    [0, 2.9], [3, 0.2], [-3, 0.2]], beside()));
  live('Herbalist', spots(herbs, [[-1.1, 1.75], [1.1, 1.75], [0, 2], [-2.4, 0.9], [2.4, 0.9], [-2.4, -0.5],
    [2.4, -0.5]],
    beside()));
  live('Flight trainer', spots(plan.post, [[1.8, 1.2], [-1.8, 1.2], [0, 2.4], [2.5, 0], [-2.5, 0], [1.4, 3],
    [-1.4, 3], [2.2, -1.6], [-2.2, -1.6]], beside()));
  if (stable) live('Stable master', spots(stable, [[1.6, 5.2], [-1.6, 5.2], [0, 5.4]], beside()));
  live('Warden', spots(plan.board, [[1.9, 0.2], [-1.9, 0.2], [2, -0.5], [-2, -0.5], [1.9, 1], [2.3, -1.2],
    [-2.3, -1.2], [0, -1.6], [3.2, 0.6], [-3.2, 0.6], [3, 2.2], [-3, 2.2], [4.4, 1], [-4.4, 1], [2.6, 3.6],
    [-2.6, 3.6], [5.4, 2.4], [-5.4, 2.4], [4.6, -1.6], [-4.6, -1.6]], beside('board')));

  /* The people of the square: on the benches in its middle, round them and before the shops */

  // Told by the part of a turn from the way in, and the metres from the middle; `face` is 1 for outwards.
  const [door] = doors,
    from = (t, far, face) => {
      const [s, n] = ways[((floor(t * TURNS + 0.5) % TURNS) + TURNS) % TURNS],
        x = -door.s * n - door.c * s,
        z = -door.c * n + door.s * s;
      return { x: square.x + x * far, z: square.z + z * far, s: x * face, c: z * face };
    },
    side = dice(22) < 0.5 ? 1 : -1,
    // Two sit on each of the six benches.
    benches = [2, -1, 5, 1, -4, 4, -2, -5, 7, -8, 8, -7].map((k) => ({ ...from(k / 18, SEAT, 1),
      sits: true })),
    stand = [[0.16, 6.9, -1], [-0.17, 6.6, -1], [0.27, 8.2, -1], [-0.28, 7.8, 1], [0.38, 7.2, -1], [-0.4,
      8.6, -1],
      [0.5, 7.4, -1], [0.22, 9.6, 1], [-0.22, 9.8, -1], [0.33, 10, -1], [-0.34, 10.2, 1], [0.45, 9.8, -1],
      [0.13, 8.6, -1], [-0.13, 8.8, -1]].map(([t, far, face]) => from(t * side, far, face)),
    met = [[], []];
  // Two who have met stand half turned to each other, half to whoever comes. They are the first he sees: before him
  // on the left and on the right, close to the edge of his free view.
  for (const wide of [0.9, 1.7, 2.6, 3.5]) for (const far of [6, 7.5, 5, 9, 4, 10.5, 12])
    for (const [n, list] of met.entries()) {
      const off = (n ? -side : side) * (far * 0.6 + wide),
        [x, z] = [door.x + door.s * far + door.c * off, door.z + door.c * far - door.s * off];
      list.push([1, -1].map((k) => ({ verge: -1.1, x: x + k * 0.8 * door.c, z: z - k * 0.8 * door.s,
        s: -0.6 * door.s - k * 0.8 * door.c, c: -0.6 * door.c + k * 0.8 * door.s })));
    }
  const free = (q) => (q.sits ? folk.every((f) => span(f.x, f.z, q.x, q.z) > 0.9) && !before(q.x, q.z)
    : open(q.x, q.z, q.verge) && site.stand(q.x + 1.2 * q.s, q.z + 1.2 * q.c, 0.55));
  // Does a post, a mast or a board stand between somebody and the eyes of whoever comes in?
  const covered = (q) => site.items.some(({ x, z, r, tag }) => {
    if (r > 2 || tag === 'folk' || tag === 'tree') return false;
    const [a, b] = [door.x - door.s * 7, door.z - door.c * 7],
      far = span(a, b, q.x, q.z),
      ahead = ((x - a) * (q.x - a) + (z - b) * (q.z - b)) / far,
      off = ((x - a) * (q.z - b) - (z - b) * (q.x - a)) / far;
    return ahead > 0 && ahead < far - 0.3 && off * off < (r + 0.4) * (r + 0.4);
  });
  const first = (list) => {
    const fits = (q) => [q].flat().every(free),
      seen = list.findIndex((q) => fits(q) && [q].flat().every((one) => one.sits || !covered(one))),
      k = seen < 0 ? list.findIndex(fits) : seen;
    if (k < 0) return null;
    const [q] = list.splice(k, 1);
    for (const one of [q].flat()) if (!one.sits) site.take(one, [[0, 0, 0.45]], 'folk');
    return q;
  };
  if (['mistfen', 'gullmark', 'hearthvale'].includes(plan.kind)) live('Fishing trainer', first(stand));
  const callings = CALLINGS.filter(({ lands }) => !lands.length || lands.includes(plan.kind))
    .sort((p, q) => weigh(p) - weigh(q));
  function weigh(p) {
    return dice(10, CALLINGS.indexOf(p)) - (p.lands.length ? 0.55 : 0);
  }
  const own = homes.filter((h) => h.trade === 'home'),
    want = MOST - floor(dice(20) * 3);
  // Nobody stands so near to a trader that one speaks to the wrong one.
  apart = 2.6;
  for (let q = 0; folk.length < want && callings.length && q < 40; q++) {
    const h = own[q % Math.max(1, own.length)],
      place = [
        () => first(met[0]),
        () => first(benches),
        () => first(met[1]),
        () => first(benches),
        () => first(stand),
        () => first(benches),
        () => first(stand),
        () => h && spots(h, [[1.5, 5.4], [-1.5, 5.4], [2.6, 5], [-2.6, 5]]),
        () => pride && spots(pride, [[2, 2.4], [-2, 2.4], [0, 3.1]]),
      ][q % 9]();
    if (!place) continue;
    for (const spot of [place].flat()) {
      // On a bench sits who can do his work there: one sews, one reads, and nobody sweeps.
      const her = dice(1, folk.length) < 0.5,
        role = (p) => (her ? p.woman : p.man),
        fits = callings.findIndex((p) => SEATED.has(TRADES[role(p)]?.[1]) === !!spot.sits),
        [calling] = callings.splice(max(0, fits), 1);
      if (calling) live(role(calling), spot, her, spot.sits ? { sits: true } : {});
    }
  }

  // Where they rest: the benches of the square, a chair in the inn, or else in front of their own door. Some are on
  // duty by night as well: whoever comes late wants a bed, a guard, and a wing to carry him on.
  for (const i of site.items) if (i.tag === 'bench') {
    const [[a, b], [e, f]] = i.round,
      far = sqrt((e - a) * (e - a) + (f - b) * (f - b)),
      p = { x: i.x, z: i.z, c: (e - a) / far, s: (b - f) / far };
    for (const k of [-0.45, 0.45]) {
      const [x, z] = out(p, k, 0);
      seats.unshift({ x, z, yaw: yawOf(p.s, p.c), sit: true });
    }
  }
  for (const k of [1, 2, 4, 5, 7, 8, 10, 11, 13, 14, 16, 17]) {
    const p = from(k / 18, SEAT, 1);
    seats.push({ x: p.x, z: p.z, yaw: yawOf(p.s, p.c), sit: true });
  }
  folk.forEach((f, n) => {
    const h = homes[n % Math.max(1, homes.length)];
    f.house = h ? h.n : -1;
    const seat = AWAKE.includes(f.role) ? null : seats.splice(floor(dice(30, n) * seats.length), 1)[0];
    f.rest = seat ?? { x: f.x, z: f.z, yaw: f.yaw, sit: false };
  });
  return folk;
}

// The animals of the square, for barnyard.js: hens beside the way in, a cat on the steps to the middle and another
// at the door of the inn. They are lower than a knee, and run from everybody's feet.
export function petsOf({ c, l, plan, site, doors: [door] }) {
  const salt = saltOf(c.root, SALT.village + 2),
    dice = (n) => chance(l.id * 64 + 40, n, salt),
    { square, inn, kind } = plan,
    side = dice(0) < 0.5 ? 1 : -1,
    coat = (n) => floor(dice(n) * 6), // a number of its list
    cats = [];
  // Where whoever arrives has them before him, a little to one side.
  let hens = null;
  if (!['ash', 'frost'].includes(kind))
    for (const far of [3, 1.5, 4.5, 0, 6, -1.5]) for (const off of [4.2, -4.2, 5.6, -5.6, 7, -7]) {
      const [x, z] = [door.x + door.s * far + door.c * off * side,
        door.z + door.c * far - door.s * off * side];
      if (!hens && site.stand(x, z, 1.1)) hens = [x, z, 2.6, 4 + floor(dice(1) * 3)];
    }
  const [s, n] = [-door.s * 0.88 + door.c * 0.47 * side, -door.c * 0.88 - door.s * 0.47 * side];
  cats.push([square.x + s * 3.62, square.z + n * 3.62, 0, yawOf(s, n), coat(2)]);
  if (inn) cats.push([...out(inn, 2.1, inn.d / 2 + 1.1), 0, yawOf(inn.s, inn.c), coat(3)]);
  const circles = [];
  for (let i = 0; i < plan.solids.length; i += 5) {
    const [x, z, r] = plan.solids.subarray(i, i + 3);
    if (hens && span(x, z, hens[0], hens[1]) < r + 9) circles.push([x, z, r]);
  }
  return { key: plan.id, x: square.x, z: square.z, seed: l.id + 7, hens, cats, circles };
}
