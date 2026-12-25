// The village of a land, laid out on its ground: which house stands where, who lives there, what is in the
// way.
//
//   settlement(world, 'g:12')   the plan, the same one every time, for a land near or far
//
// `world` is a world (world.js) or the continent itself, and a land goes by its id or its number. ALL PLACES
// ARE METRES OF THE WORLD, x east and z south; a yaw of 0 looks south, a quarter turn east. What a plan
// holds:
//
//   id, land, name, kind, style      'g:12:0', 12, its name, a key of KINDS, 0 to 5: the way to build
//   x, z, y, yaw, r                  where somebody stands who has come to its square, before what is in the
//   middle;
//                                    how high the floor lies there, the way the inn looks at the square, and
//                                    how
//                                    far the village reaches
//   people, realm                    a key of PEOPLES, and { id, name, seat } of its kingdom (seat: it lives
//   here)
//   square                           { x, z, r, floor, deck, y, apron, falls, slope }: its paved floor is
//   level at y
//                                    and reaches `deck` metres from the middle, its steps end at r, and so
//                                    far round
//                                    them it is paved as well; `falls` is how deep the ground lies under its
//                                    edge,
//                                    and `slope` how steeply the steps go down to it
//   ways                             [{ x, z, yaw, s, c, what }]: from where one looks at things, the open
//   ground
//                                    before it (plot.js, fan): `road` where one comes onto the square, the
//                                    one from
//                                    Bellwick first, and the doorstep of the `inn`, the `board` and the
//                                    `smithy`
//   houses                           [x, z, yaw, kind, y, foot]: kind is home, supplies, stable or smith; y
//                                    is the level of its floor and foot the lowest ground under it
//   towers                           [x, z, scale, y]
//   inn                              { x, z, yaw, w, d, turret, y, foot }: a room, as in plots.js
//   folk                             [{ id, role, name, woman, x, z, yaw, rest: { x, z, yaw, sit }, house,
//                                    race }]
//   board, post, shrine, cellar      { x, z, yaw, y }: the work board, the flight post, where fallen heroes
//                                    come back, and a door into the earth. All look at whoever comes up to
//                                    them
//   things                           [kind, x, z, yaw, detail, y]: everything else that stands about
//   gardens                          [{ x, z, yaw, w, d, sows, y, rim }]: rim is the ground at its four
//                                    corners, left and right at the back, then at the front
//   trees                            [kind, x, z, scale, yaw, y]: kind is a name in PLANT or the number of
//                                    a coat (tables/coats.js)
//   lamps                            [x, z, yaw, y]
//   paths                            pieces of [x, z, y, half width, x, z, y, half width], as in stops.js
//   solids                           Float32Array, rows of x, z, radius, foot and top, as cell() gives them
//
// Floors of rooms answer to deckOf(plan, x, z).
import { bulk, ceiling } from '../tables/rooms.js';
import { ROOM, VILLAGES } from '../tables/villages.js';
import { adorn } from './fallowmere.js';
import { KINDS } from './kinds.js';
import { PEOPLES } from './names.js';
import { APRON, findSquare, freed, lanes, strung, terrace, troughs, waysInto } from './plaza.js';
import { REACH, Site, TURNS, fan, hands, out, inFan, solidsOf, span, ways, yawOf } from './plot.js';
import { petsOf, populate } from './villagers.js';
import { floor, abs, min, max } from './numbers.js';

/* The plan */

const LAYOUTS = {
  // How far from the square the houses of a people like to stand, how much they love the road, and whether
  // they look at the square.
  ring: { far: 19, road: 0.1, ring: 1 }, street: { far: 22, road: 1, ring: 0.1 },
  stilts: { far: 24, road: 0.7, ring: 0.5 }, palisade: { far: 18, road: 0.4, ring: 0.8 },
  terraces: { far: 23, road: 0.3, ring: 0.9 }, harbour: { far: 21, road: 0.8, ring: 0.3 },
};
const STAND = 6.4, // metres from the middle of the square, before the steps to it
  HALL = { w: 10.4, d: 16 },
  INN = { w: 11, d: 9 },
  // Stargazers build a tower on to it.
  TURRET = { ...INN, turret: [6.7, 5.7, 1.55] };
// The outside of an inn as circles, so that nothing comes too near to its walls.
const shellOf = ({ w, d, turret }) => {
  const list = turret ? [[turret[0], turret[1], turret[2] + 0.4]] : [],
    r = min(w, d) / 2 + 0.9,
    n = w > d ? 2 : 3;
  for (let k = 0; k < n; k++) {
    const t = (k / (n - 1) - 0.5) * 2;
    list.push(w > d ? [t * (w / 2 + 0.9 - r + 0.6), 0, r] : [0, t * (d / 2 + 0.9 - r + 0.6), r]);
  }
  return list;
};

function layOut(c, l) {
  const site = new Site(c, l),
    { dice, pad } = site,
    kind = KINDS[l.kind].key,
    // Cherries in blossom stand round the first village.
    look = l.id ? VILLAGES[kind] : { ...VILLAGES[kind], trees: [[107, 3], ['hedgeOak', 1]] },
    realm = c.realms[l.realm],
    people = PEOPLES[realm ? realm.people : 0],
    likes = LAYOUTS[people.plan];

  const square = findSquare(site);
  if (!square) return null;
  const R = square.r,
    floorItem = site.take(square, [[0, 0, R]], 'square');
  site.deck = (x, z) => terrace(square, x, z);
  // Where one comes onto the square, and the open ground behind and before him.
  const doors = waysInto(site, square);
  for (const w of doors) site.fans.push({ ...fan(w, -1), back: true }, fan(w));
  const middle = square;
  // How much a place at the far side of the square is worth, seen from the road: 1 right opposite, -1 at it.
  const behind = (s, n) => -(s * middle.s + n * middle.c);

  const plan = {
    id: `g:${l.id}:0`, land: l.id, name: l.hub, kind, style: look.style, people: people.key,
    realm: realm ? { id: realm.id, name: realm.name, seat: realm.seat === l.id } : null,
    x: middle.x - doors[0].s * STAND, z: middle.z - doors[0].c * STAND, y: middle.y, yaw: yawOf(-middle.s,
      -middle.c),
    r: REACH,
    square: { x: middle.x, z: middle.z, r: R, floor: 'stone', deck: middle.deck, y: middle.y, apron: APRON,
      falls: middle.falls, slope: middle.slope, lanes: lanes(site, middle, doors) },
    ways: null,
    houses: [], towers: [], inn: null, folk: [], board: null, post: null, shrine: null, cellar: null,
      things: [],
    gardens: [], trees: [], lamps: [], paths: site.paths, solids: null,
  };
  const { goal, around, beside, thing, set, house, by, homes: standing, gardens, lamp, trees,
    backdrop } =
    hands(site, plan, middle, look);

  // A place told by the part of a turn from the way back to the road, and by its metres from the middle.
  const within = (turn, far, face = 1) => {
    const [s, n] = ways[(((floor(turn * TURNS + 0.5) % TURNS) + TURNS) % TURNS)],
      x = -middle.s * n - middle.c * s,
      z = -middle.c * n + middle.s * s;
    return { x: middle.x + x * far, z: middle.z + z * far, s: x * face, c: z * face };
  };
  // The pride of the village stands on the dais and looks at whoever comes from Bellwick.
  const front = { x: middle.x, z: middle.z, s: -doors[0].s, c: -doors[0].c };
  site.take(front, ROOM[look.heart] ?? ROOM.heart, 'heart');
  thing('heart', front, look.heart);
  if (look.grown) {
    const [kind, size, lift] = look.grown;
    plan.trees.push([kind, middle.x, middle.z, size, plan.yaw, middle.y + 0.6 + lift]);
  }

  // The inn looks over the square to the road.
  const room = look.style === 5 ? HALL : look.style === 4 ? TURRET : INN;
  const entrance = { door: room.d / 2 + 1.7, view: room.d / 2 + 0.3, goal, tag: 'inn', eaves: 1.2 },
    inn = site.put(around(room.d / 2 + 3.6, behind, 10).filter((p) => p.score > -0.2), shellOf(room),
    { ...entrance, steep: 1.1, gap: 0.8 })
    ?? site.put([...around(room.d / 2 + 6, behind, 11), ...beside(room.d / 2 + 2.4, (far) => -far * 0.05,
      12)], shellOf(room), { ...entrance, steep: 1.6, gap: 0.5 });
  if (inn) {
    plan.inn = { x: inn.x, z: inn.z, yaw: inn.yaw, ...room, y: inn.y, foot: inn.low, s: inn.s, c: inn.c };
    plan.yaw = inn.yaw;
  }

  // Whoever comes needs the smith and the board, so before them it stays open as well.
  const rim = (inside) => inside - R,
    on = { on: floorItem, verge: 0.6 },
    // Nothing of size stands right beside a way in, where it would fill the edge of the picture.
    arrives = (s, c) => max(0, 11 - min(...doors.map((w) => span(w.x, w.z, middle.x - s * R,
      middle.z - c * R)))) * 0.25;
  const forge = set('smithy', [...around(3.2, (s, n) => 0.5 - abs(behind(s, n) - 0.35), 25),
    ...beside(4.2, (far) => -0.4 - far * 0.03, 27, 6)], { gap: 0.8, view: 1.6, eaves: 0.9 });
  plan.board = set('board', [...around(rim(middle.deck - 0.5), (s, n) => 0.4 - abs(behind(s, n)) - arrives(s,
    n), 24),
    ...around(0.8, (s, n) => -abs(behind(s, n)), 23), ...beside(1.6, (far) => -3 - far * 0.05, 22)],
    { ...on, gap: 0.6, view: 0.3 });
  const store = house('supplies', [...around(7.2, (s, n) => 0.4 - abs(behind(s, n) - 0.6), 20),
    ...beside(6.2, (far) => -0.6 - far * 0.03, 21)]);
  // The stalls stand along the edge of the square with their backs to the houses, never two side by side.
  const stalls = [],
    // Beside each of them somebody has to find a place where he is in nobody's way, and room for whoever
    // buys.
    kept = (q) => [1.1, -1.1].some((a) => {
      const [x, z] = out(q, a, 1.75);
      return !site.fans.some((f) => inFan(f, x, z, 0.45)) && site.stand(...out(q, a, 2.95), 0.6);
    });
  for (const [n, sells] of ['herbs', 'supplies', 'bread', 'wares'].entries()) {
    const p = set('stall', [...around(rim(middle.deck - 1.5), (s, c) => (behind(s, c) > -0.55 ? 0.4 : 0)
      - abs(behind(s, c) - 0.35) * 0.4 + 0.25 * dice(26, n) - arrives(s, c), 27 + n),
      ...(n < 2 ? around(1.6, () => -1, 28) : []), ...(n < 2 ? beside(2.2, (far) => -3 - far * 0.03, 29)
        : [])]
      // Two of them there have to be, the others only where they do not stand right beside a way in.
      .filter((q) => (n < 2 || arrives(q.s, q.c) < 0.3) && kept(q)),
      { ...on, gap: 1.3 }, sells);
    if (p) stalls.push(p);
  }
  const [herbs, goods] = stalls;
  if (forge) house('smith', [...around(7.2, () => 0, 30), ...around(10, () => -0.2, 31), ...beside(6.2,
    () => 0, 32)]
    .map((p) => ({ ...p, score: -span(p.x, p.z, forge.x, forge.z) * 0.1 + p.score })));
  // Lamps stand left and right of every way in, like the frame of a picture.
  for (let k = 0; k < 6; k++) {
    const p = site.put(around(rim(middle.deck - 0.35), (s, n) => {
      const x = middle.x - s * R,
        z = middle.z - n * R,
        door = min(...doors.map((w) => span(w.x, w.z, x, z)));
      return -abs(door - 5.8) * 0.12 - (plan.lamps.some(([a, b]) => span(a, b, x, z) < 7) ? 9 : 0);
    }, 33).filter((q) => q.score > -4), bulk.post, { ...on, gap: 0.35, steep: 9, tag: 'lamp' });
    if (p) plan.lamps.push([p.x, p.z, p.yaw, p.low]);
  }
  // A ring of houses closes the square, their faces to it, each as near to the next as it goes.
  const packed = (x, z) => {
    let near = 99;
    for (const i of site.items) if (['house', 'inn'].includes(i.tag)) near = min(near, span(i.x, i.z, x, z));
    return -abs(near - 10.5) * 0.06;
  };
  const ring = 3 + floor(dice(49) * 3);
  for (let k = 0; k < ring; k++) house('home', around(7 + 0.8 * dice(48, k), (s, n) => packed(
    middle.x - s * (R + 7), middle.z - n * (R + 7)), 44 + k), { gap: 0.9 });
  // At one end of the village one flies and stables horses, at the other the dead come back.
  plan.post = set('roost', beside(4.4, (far) => -abs(far - 27) * 0.08, 35), { gap: 1.6, verge: 1.4 });
  const post = plan.post ?? middle;
  const stable = house('stable', beside(6.4, (far, x, z) => -span(x, z, post.x, post.z) * 0.06, 38));
  plan.shrine = set('shrine', beside(7.2, (far, x, z) => -abs(far - 36) * 0.06 + span(x, z, post.x,
    post.z) * 0.035,
    40), { gap: 2.2, verge: 3 });
  if (plan.shrine) for (const k of [-1, 1]) {
    const [x, z] = out(plan.shrine, k * 2.7, 0.4);
    if (site.free({ x, z, s: 0, c: 1 }, [[0, 0, 0.5]], 0.2)) {
      site.take({ x, z, s: 0, c: 1 }, [[0, 0, 0.5]], 'grave');
      thing('grave', { x, z, s: plan.shrine.s, c: plan.shrine.c }, k > 0 ? 1 : 0);
    }
  }
  const pride = set('pride', [...around(3.6, (s, n) => 0.4 - abs(behind(s, n) - 0.4) * 0.5, 42),
    ...beside(5, (far) => 0.3 - far * 0.02, 43, 7), ...around(8, () => -4, 45), ...around(15, () => -5, 46)],
    { gap: 1, eaves: 1.6 }, look.pride);

  // The homes.
  const many = 6 + floor(dice(50) * 4),
    homely = () => plan.houses.filter(([, , , trade]) => trade === 'home').length;
  for (let k = 0, failed = 0; homely() < many && failed < 3; k++) {
    const turnTo = (x, z) => -abs(span(x, z, middle.x, middle.z) - likes.far) * 0.05;
    const list = beside(6.3 + 1.4 * dice(51, k), (far, x, z) => likes.road + turnTo(x, z), 60 + k * 4);
    for (const far of [7.4, 12, 17, 22])
      list.push(...around(far, () => likes.ring - abs(R + far - likes.far) * 0.05, 62 + k * 4));
    if (!house('home', list, { gap: failed ? 0.7 : 1.2 + 1.6 * dice(52, k) })) failed++;
  }
  // The seat of a kingdom has towers, others now and then one.
  const keeps = plan.realm?.seat ? 2 : dice(55) < 0.45 ? 1 : 0;
  for (let k = 0; k < keeps; k++) {
    const p = site.put(beside(5.2, (far) => far * 0.03, 110 + k * 2), ROOM.tower, { gap: 1.4, tag: 'tower' });
    if (p) plan.towers.push([p.x, p.z, 0.85 + 0.15 * dice(56, k), min(p.high, p.low + 0.3)]);
  }

  /* What belongs to a house */

  const homes = standing();
  gardens(homes);
  for (const h of homes) {
    if (h.n % 2) set('woodpile', by(h, [[4.9, -0.8, 1], [-4.9, -0.8, 3], [1.6, -4.6, 2]]), { gap: -0.05,
      verge: 0.3 });
    if (h.trade === 'stable') {
      set('trough', by(h, [[-3, 5.4], [3, 5.4], [5.2, 2, 1]]), { gap: 0.1 });
      set('hay', by(h, [[4.9, 1.8], [-4.9, 1.8], [4.9, 3.4]]), { gap: 0 });
    }
    if (h.trade === 'supplies') set('crates', by(h, [[3.4, 5.3], [-3.4, 5.3], [5.4, 1]]), { gap: 0.05 });
    if (h.trade === 'home' && dice(130, h.n) < 0.4)
      set('washing', by(h, [[0, -6], [6.4, 1, 1], [-6.4, 1, 1]]), { gap: 0.2, room: [[0, 0, 2.2]] });
  }
  if (homes.length > 3) {
    const h = homes.filter((q) => q.trade === 'home' || q.trade === 'supplies')[1] ?? homes[0];
    plan.cellar = set('cellar', by(h, [[6, -1], [-6, -1], [6, 2], [-6, 2], [0, -6.5, 2], [3, -6.5, 2]]),
      { gap: 0.3, door: 2.2, goal })
      ?? set('cellar', [...around(4, () => 0, 132), ...beside(4, () => 0, 133)], { gap: 0.3, door: 2.2,
        goal })
      ?? set('cellar', beside(3.2, () => 0, 134, 6), { gap: 0.1, door: 2.2, goal, steep: 1.6 });
  }

  // Something grows to the left and to the right of every door near the square.
  if (l.id) for (const h of homes.filter((q) => span(q.x, q.z, middle.x, middle.z) < R + 15).slice(0,
    8)) for (const k of [-1, 1])
    set('bed', by(h, [[k * 2.75, 4.35], [k * 2.9, 4.6]]), { gap: -0.1, verge: 0.15, steep: 0.8 },
      h.n * 2 + max(k, 0));

  /* Lamps, carts and trees */

  for (const far of [15, 24, 33, 42]) for (let k = 0; k < 2; k++) lamp(
    beside(0.9, (d, x, z) => (plan.lamps.every(([a, b]) => span(a, b, x, z) > 11) ? 0 : -9) - abs(d
      - far) * 0.3,
      140 + far + k).filter((p) => p.score > -2));
  // No wagon stands before the flight post.
  const clear = (x, z) => (plan.post && span(x, z, plan.post.x, plan.post.z) < 5.5 ? -9 : 0);
  set('wagon', beside(2.6, (far, x, z) => clear(x, z) - abs(far - 17) * 0.05, 200),
    { gap: 0.3, verge: 0.4, eaves: 1.7 }, 'goods');
  set('wagon', beside(3, (far, x, z) => clear(x, z) - abs(far - 30) * 0.05, 202),
    { gap: 0.4, verge: 0.4, eaves: 1.7 }, 'hay');
  if (!['wellHouse', 'kiosk'].includes(look.heart))
    set('well', [...around(2.4, () => 0, 205), ...beside(3.6, (far) => -far * 0.04, 206, 7)], { gap: 0.8 });
  for (let k = 0; k < 2; k++) set('bench', around(rim(middle.deck - 1), (s, n) => behind(s, n) * 0.2,
    207 + k),
    { ...on, gap: 0.7 });

  strung(site, plan, square, { on: floorItem, within, thing });

  if (l.id === 0) adorn({ site, plan, set, by, homes, middle });

  plan.folk = populate({ c, l, plan, site, within, by, homes, herbs, goods, forge, pride, stable, doors });
  troughs(site, square, doors, plan.square.lanes.flat(), { on: floorItem, within, set });

  // Where hardly anything grows there are fewer.
  const bare = ['gullmark', 'larkmoor', 'painted', 'tawnyreach'].includes(kind);
  backdrop(doors[0], bare ? 6 : 9);
  if (doors[1]) backdrop(doors[1], bare ? 2 : 4, 10);
  trees(bare ? 2 : 4);
  plan.solids = solidsOf(plan, site);
  plan.square.lanes = freed(plan.square, plan.solids);
  plan.pets = petsOf({ c, l, plan, site, doors });
  plan.ways = [...doors, ...site.fans.filter((f) => f.what)].map(({ x, z, s, c: n, what }) =>
    ({ x, z, yaw: yawOf(s, n), s, c: n, what }));
  return plan;
}

/* What the plan answers */

// How high the floor of a room or a step lies at a place, or null on open ground. The square of a plan is asked
// in the same way, `deckOf(plan.square, x, z)`.
export function deckOf({ inn, ...plan }, x, z) {
  if (plan.deck) return terrace(plan, x, z);
  if (!inn) return null;
  const a = (x - inn.x) * inn.c - (z - inn.z) * inn.s,
    b = (x - inn.x) * inn.s + (z - inn.z) * inn.c,
    front = b - inn.d / 2,
    level = inn.y + 0.3;
  if (abs(a) < inn.w / 2 + 0.3 && b > -inn.d / 2 - 0.3 && front < 0.3) return level;
  // Broad steps lead down to the ground, however far that is.
  const long = 1.2 + max(0, inn.y - inn.foot) * 1.6;
  if (abs(a) < 1.9 && front >= 0.3 && front < 0.3 + long) return level - (level - inn.foot) * ((front
    - 0.3) / long);
  return null;
}
// Is a place in the room of the inn?
export function indoors({ inn }, x, z, margin = 0) {
  if (!inn) return false;
  const a = (x - inn.x) * inn.c - (z - inn.z) * inn.s,
    b = (x - inn.x) * inn.s + (z - inn.z) * inn.c;
  return abs(a) < inn.w / 2 + margin && abs(b) < inn.d / 2 + margin && b < ceiling * 99;
}

const kept = new WeakMap();
export function settlement(world, landId) {
  const c = world.lands?.[0]?.town ? world : world.continent ?? world.made,
    n = typeof landId === 'number' ? landId : /^g:\d+/.test(landId) ? floor(+landId.slice(2).split(':')[0])
      : -1,
    l = c?.lands[n];
  if (!l) return null;
  if (!kept.has(c)) kept.set(c, new Map());
  const known = kept.get(c);
  if (!known.has(n)) known.set(n, layOut(c, l));
  return known.get(n);
}
