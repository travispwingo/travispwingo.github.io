// Four kingdoms. Each is a piece of the road net in one part, has a people, a seat, and one trouble that
// lasts the whole game; every land has a smaller trouble of its own, and the trouble of a crown makes some of
// those likelier. What is dealt here decides which houses stand, who fights whom and which stories are told.
import { SALT } from './salts.js';
import { KINDS } from './kinds.js';
import { PEOPLES, FIRST_NAMES, dealer, namer } from './names.js';
import { sqrt, floor, chance, saltOf } from './numbers.js';

export const REALMS = 4;
// What is wrong in a kingdom, what it looks like from outside, and which troubles of the lands grow from it.
export const CROWN_TROUBLES = [
  { key: 'succession', what: 'two heirs, one crown, and a will nobody has seen',
    breeds: ['raiders', 'feud'] },
  { key: 'drought', what: 'the rivers ran lower every year, and somebody upstream knows why',
    breeds: ['hunger', 'fire'] },
  { key: 'border', what: 'the boundary stones have moved in the night', breeds: ['feud', 'raiders'] },
  { key: 'mine', what: 'a mine went too deep and was closed from the inside', breeds: ['shadow', 'unquiet'] },
  { key: 'toll', what: 'a tax is taken on every road, and no clerk admits to it',
    breeds: ['hunger', 'missing'] },
  { key: 'saint', what: 'the saint who always answered has stopped answering',
    breeds: ['sickness', 'unquiet'] },
  { key: 'marriage', what: 'a wedding was to end the war, and the bride has gone',
    breeds: ['feud', 'missing'] },
  { key: 'beacons', what: 'the watch fires were let go out, one by one', breeds: ['shadow', 'beasts'] },
];
// The trouble of one land, and the kinds of country it likes best.
export const LAND_TROUBLES = [
  { key: 'hunger', what: 'the fields failed', likes: ['hearthvale', 'tawnyreach', 'blossom', 'amberwood'] },
  { key: 'raiders', what: 'the road is not safe', likes: ['wolfpine', 'larkmoor', 'painted', 'gullmark'] },
  { key: 'shadow', what: 'the nights grow longer here than elsewhere',
    likes: ['violet', 'oldwood', 'cloudsteps'] },
  { key: 'sickness', what: 'the water makes people ill', likes: ['mistfen', 'blossom', 'gullmark'] },
  { key: 'unquiet', what: 'the dead do not lie still', likes: ['larkmoor', 'frost', 'mistfen'] },
  { key: 'fire', what: 'the ground burns under the grass',
    likes: ['ash', 'tawnyreach', 'painted', 'amberwood'] },
  { key: 'beasts', what: 'the herds have turned', likes: ['oldwood', 'wolfpine', 'tawnyreach', 'frost'] },
  { key: 'feud', what: 'two villages no longer speak',
    likes: ['hearthvale', 'amberwood', 'cloudsteps', 'blossom'] },
  { key: 'missing', what: 'people walk out and do not come back',
    likes: ['violet', 'cloudsteps', 'gullmark', 'ash'] },
  { key: 'cold', what: 'winter did not end', likes: ['frost', 'wolfpine', 'cloudsteps'] },
];
export const TIES = ['allied', 'uneasy', 'closed border', 'old war', 'one common enemy',
  'a marriage gone wrong'];
const FIRST_TROUBLES = ['hunger', 'raiders', 'shadow', 'sickness'];

// Road metres from one land to every other.
function farFrom(count, links, start) {
  const far = new Array(count).fill(1e18);
  far[start] = 0;
  for (let again = true; again; ) {
    again = false;
    for (const [a, b, long] of links)
      for (const [p, q] of [[a, b], [b, a]])
        if (far[p] + long < far[q]) {
          far[q] = far[p] + long;
          again = true;
        }
  }
  return far;
}

export function kingdoms(list, ways, root) {
  const salt = saltOf(root, SALT.kingdom),
    links = ways.filter((w) => w.a >= 0).map((w) => [w.a, w.b, w.long]),
    count = list.length;
  // The seats lie as far from one another as can be, the first one far from the heart.
  const gate = farFrom(count, links, 0),
    reached = (f) => f.map((v) => (v < 1e17 ? v : -1)),
    farthest = (f) => f.reduce((best, v, i) => (v > f[best] ? i : best), 0),
    seats = [farthest(reached(gate))],
    roads = [farFrom(count, links, seats[0])];
  while (seats.length < REALMS) {
    const near = list.map((_, i) => roads.reduce((m, r) => (r[i] < m ? r[i] : m), 1e17));
    const id = farthest(reached(near));
    seats.push(id);
    roads.push(farFrom(count, links, id));
  }
  // The smallest kingdom that still touches a free land takes the nearest one, until none is free.
  const own = new Array(count).fill(-1),
    size = seats.map(() => 1);
  seats.forEach((id, k) => (own[id] = k));
  for (let took = true; took; ) {
    took = false;
    for (const k of [0, 1, 2, 3].sort((p, q) => size[p] - size[q] || p - q)) {
      let best = -1;
      for (const [a, b] of links)
        for (const [p, q] of [[a, b], [b, a]])
          if (own[p] === k && own[q] < 0 && (best < 0 || roads[k][q] < roads[k][best]
            || (roads[k][q] === roads[k][best] && q < best))) best = q;
      if (best < 0) continue;
      own[best] = k;
      size[k]++;
      took = true;
      break;
    }
  }
  // People that suit the country, no people twice, no trouble twice.
  const names = namer(root),
    crowns = dealer(CROWN_TROUBLES, salt + 1),
    ties = dealer(TIES, salt + 2),
    taken = new Set();
  const realms = seats.map((seat, id) => {
    const lands = list.filter((l) => own[l.id] === id).map((l) => l.id),
      share = PEOPLES.map(() => 0);
    for (const l of lands) share[KINDS[list[l].dealt ?? list[l].kind].like] += list[l].km2;
    let people = -1;
    PEOPLES.forEach((_, p) => {
      if (!taken.has(p) && (people < 0 || share[p] + chance(id, p, salt) > share[people]
        + chance(id, people, salt))) people = p;
    });
    taken.add(people);
    const { key, what } = crowns();
    return { id, name: names.realm(people), people, seat, lands, trouble: key, what, ties: [] };
  });
  for (const a of realms)
    for (const b of realms)
      if (b.id > a.id && links.some(([p, q]) => (own[p] === a.id && own[q] === b.id)
        || (own[p] === b.id && own[q] === a.id))) {
        const tie = ties();
        a.ties.push([b.id, tie]);
        b.ties.push([a.id, tie]);
      }
  // Every land: its lord, its name, its town and what is wrong there.
  const used = new Map();
  for (const l of list) {
    const realm = realms[own[l.id]],
      key = KINDS[l.dealt ?? l.kind].key,
      bred = realm ? CROWN_TROUBLES.find((t) => t.key === realm.trouble).breeds : [],
      near = new Set(l.touch.map(([t]) => list[t].trouble));
    l.realm = own[l.id];
    l.name = FIRST_NAMES[l.id] ?? names.land(key);
    l.hub = names.town(realm ? realm.people : 0);
    let best = -1e9;
    if (l.id < FIRST_TROUBLES.length) l.trouble = FIRST_TROUBLES[l.id];
    else
      LAND_TROUBLES.forEach((t, k) => {
        const s =
          (t.likes.includes(key) ? 1.2 : 0) + (bred.includes(t.key) ? 1.1 : 0) - (near.has(t.key) ? 9 : 0) -
          0.45 * (used.get(t.key) ?? 0) + 0.8 * chance(l.id, k, salt + 3);
        if (s > best) {
          best = s;
          l.trouble = t.key;
        }
      });
    used.set(l.trouble, (used.get(l.trouble) ?? 0) + 1);
  }
  // Whoever lies behind a gate and has become another kind of land (regions.js) is called after what it is now.
  for (const l of list) if (l.kind !== (l.dealt ?? l.kind)) l.name = names.land(KINDS[l.kind].key);
  return { realms, names };
}
export const wayLength = (cells, n) => {
  let sum = 0;
  for (let k = 1; k < cells.length; k++) {
    const x = (cells[k] % n) - (cells[k - 1] % n),
      y = floor(cells[k] / n) - floor(cells[k - 1] / n);
    sum += sqrt(x * x + y * y);
  }
  return sum * 32;
};
