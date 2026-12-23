// The plans of the wilderness: camps, dens, lairs, and one quiet place in each land that nobody sends you to.
// Pure numbers, read by the walls that stop a walker and by the files that draw them. +Z is the way in,
// metres from the middle. Every thing is [kind, x, z, yaw, detail].
const { sin, cos, hypot, PI } = Math;
// The same told by bearing: `r` metres out at angle `a` from the way in, turned towards the middle.
const at = (kind, r, a, yaw = 0, detail) => [kind, r * sin(a), r * cos(a), a + PI + yaw, detail];
const both = (kind, r, a, yaw = 0, detail) => [-1, 1].map((s) => at(kind, r, s * a, s * yaw, detail));
const pair = (kind, x, z, yaw = 0, detail) => [-1, 1].map((s) => [kind, s * x, z, s * yaw, detail]);

// How wide and how high each thing is, or nothing for what a walker may step over or through.
const bulk = {
  chief: [2.6, 4.5], tent: [1.9, 3], totem: [0.7, 4.5], brazier: [0.55, 1.3], bonfire: [1.1, 1],
  lookout: [1.5, 6],
  loot: [0.8, 1], rack: [0.5, 1], cage: [1, 1.6], cauldron: [0.9, 1.6], cart: [1.2, 1.6], standard: null,
  seat: null,
  timber: [1.6, 1.6], sawbuck: [1.1, 1.2], stump: [0.5, 0.6], altar: [1.5, 1.4], shard: [0.8, 3.5],
  ledge: [2.3, 4],
  hut: [2.1, 3.6], ram: [1.7, 2.4], spikes: [0.7, 1.2], gallows: [0.4, 4], tooth: [0.9, 4], ice: [1, 3],
  piled: null,
  cave: [3, 5], boulder: [1.4, 1.6], slab: [1.7, 4], bones: null, ribs: null, skull: [0.7, 1.4],
  deadtree: [0.6, 7],
  web: null, cocoon: [0.4, 1.2], eggs: null, log: null, leaves: null, nest: [0.7, 0.8], boat: null,
  rushes: null,
  basalt: [0.9, 3], vent: [0.8, 1], shards: [0.7, 2.6], wallow: null, trunk: [2, 7], geode: [2.2, 3],
  golem: [1.3, 2],
  overhang: [2.4, 4], frozen: [0.8, 2.2],
  throne: [2.1, 4], column: [0.9, 3.5], arch: null, jaw: null, tusks: null, roots: null, floater: null,
  coins: [1.2, 1],
  tier: [1.9, 2.4], cagegate: [2, 4.4], chain: null, arms: [0.8, 1.6], tower: [2.8, 7], drum: [1.5, 2.6],
  rubble: null,
  windowed: [1.2, 5],
};

// ——— Camps ———
const ring = [
  at('chief', 11.8, PI), ...both('tent', 12, 2.05, 0.1), at('tent', 12.2, 1.15),
  ...both('totem', 15.2, 0.3, PI), at('standard', 8.7, PI - 0.36), at('standard', 8.7, PI + 0.36),
  ...both('brazier', 6.4, 1.9, PI),
  ['bonfire', 3.4, 2.6, 0], ['seat', 3.4, 4.9, 0.1], ['seat', 5.7, 2.3, 1.5], ['seat', 1.9, 0.6, 2.6],
  at('loot', 8.6, PI - 0.85, 0.3), at('rack', 13, -0.72, 0.2),
];
// Two rows of tents along a street that ends before the leader's own.
const street = [
  ['chief', 0, -12, 0], ...pair('standard', 3.4, -9.6), ...pair('brazier', 3, -6.4),
  ['tent', -8.6, 8.4, PI / 2 - 0.1], ['tent', 8.8, 7.4, -PI / 2 + 0.12], ['tent', -9, 2.4, PI / 2 + 0.1],
  ['tent', 9.2, 1.6, -PI / 2 - 0.05],
  ['tent', -8.8, -4, PI / 2 + 0.06], ['tent', 9, -4.6, -PI / 2 + 0.05], ...pair('totem', 4.6, 14.2),
];
// A half circle under a wall of rock, with stakes across the front.
const bastion = [
  ...[2.3, 2.72, 3.56, 3.98].map((a) => at('ledge', 14.6, a)), at('ledge', 15, PI),
  at('chief', 10.4, PI + 0.42), ...pair('spikes', 6, 13, 0.1), ...pair('spikes', 8.6, 12, 0.35),
  ...pair('spikes', 11.1, 10.4, 0.6),
  at('lookout', 12.4, -1.85),
];
const camps = [
  [...ring, at('lookout', 12.4, -1.2), at('cage', 13, 0.72, 0.4), at('cart', 12.6, -2.75, 1)],
  [
    ...street, ['timber', -5.6, -9.4, 0.5], ['timber', 6.4, -9.8, -0.5], ['timber', 13.2, -1.6, PI / 2],
    ['sawbuck', -3.6, 5.4, 0.3],
    ['stump', -13.4, 5.6, 0], ['stump', -13, -1, 1], ['stump', 12.6, 10.6, 2], ['stump', -6.4, 12.6, 3],
    ['cage', 5.4, 11, -0.5],
    ['bonfire', 3.6, -2.4, 0], ['seat', 3.6, -0.2, 0.1], ['seat', 1.2, -3, 1.4], ['loot', -4, -6.2, 0.6],
  ],
  [
    ...bastion, ['hut', 6.2, -8.6, -0.5], ['hut', 10.8, -1.4, -PI / 2], ['hut', -10.6, 4.6, PI / 2 - 0.3],
    ['cauldron', 0, -5.4, 0, 1.6],
    ['gallows', 4.4, 8.6, 0.6], ['rack', -3.8, 9.4, -0.3], ['loot', -4.6, -4.4, 0.8], ['bonfire', 9, 5.2, 0],
    ['seat', 7.2, 6.8, 0.7],
  ],
  [
    ...bastion, ['tent', 7.4, -8.2, -0.7], ['tent', 11.6, -1.6, -PI / 2 + 0.1], ['ram', -9.6, 3.6, 0.5],
    ['bonfire', 4.8, 2.6, 0],
    ['seat', 4.8, 4.9, 0.1], ['seat', 7.1, 2.3, 1.5], ['loot', 3.4, -9.8, -0.2], ['rack', -5, -2.6, 0.9],
    ['standard', 0, -11.4, 0], ['standard', 5.6, -5, 0],
    ...[0.62, 1.95, 4.3, 5.66].map((a) => at('tooth', 16.2, a, PI)),
  ],
  [
    ...street, ['altar', 0, -7.6, 0], ...[10.6, 4.9, -0.8].flatMap((z) => pair('brazier', 3.4, z)),
    ...pair('shard', 6.8, -11, 0.4), ...pair('shard', 13.4, 5, 1), ['loot', 5.2, -8, -0.6],
    ['bonfire', 11.6, -9.4, 0], ['seat', 13.4, -8.4, 1.4],
    ...pair('standard', 5.6, 11.4),
  ],
  [
    ...ring, at('rack', 12.4, -1.2),
    ...[0.8, 1.65, 2.5, 3.8, 4.65, 5.5].map((a, k) => at('ice', 16.4, a, 0, 2.2 + (k % 3))),
  ],
];
// The stakes around a camp, from one bearing to another. The gaps keep a way through on every side.
const stakes = {
  ring: [[0.36, 1.25], [1.6, 2.5], [2.78, 3.5], [3.78, 4.68], [5.03, 2 * PI - 0.36]],
  street: [[0.4, 0.8], [2.1, 2.66], [3.62, 4.18], [5.48, 5.88]],
};
export const fences = [stakes.ring, stakes.street, [], [], stakes.street, stakes.ring];

// ——— Dens ———
// A hollow before the mouth of a cave.
const hollow = [
  at('cave', 11.2, PI), ...[0.75, 1.2, 1.7, 2.2, 2.62].flatMap((a) => both('boulder', 13.8, a)),
  ['bones', 2.6, 2.4], ['bones', -3.4, -1.8], ['skull', 3.4, 3, -0.6], at('ribs', 8.6, 2.3),
];
// A narrow place between two broken walls of rock.
const cleft = [
  ...[[7.4, 9.6], [8.4, 4.4], [7.6, -0.9], [6.6, -6]].flatMap(([x, z], k) => pair('slab', x, z, -PI / 2, k)),
  at('overhang', 12.6, PI), ['bones', 1.8, -3], ['bones', -2.6, 5], ['skull', -3.8, -6.8, 0.5],
];
const dens = [
  [
    ...cleft, ['deadtree', 11.4, 7.6, 0, 6.8], ['deadtree', -11.8, 1.8, 1, 7.4], ['web', 0, -10, 0, 3],
    ['web', -8, 6.9, 1.5, 2.2], ['web', 8.1, 1.7, -1.6, 2.4], ['web', 7.2, -3.6, -1.5, 2.2],
    ['cocoon', -4.6, 1.6, 0, 1], ['cocoon', 4.9, -4.4, 1, 1.25], ['cocoon', 5.2, 6.4, 2, 0.8],
    ['cocoon', -4.2, -4.2, 3, 0.9], ['eggs', 3, -7.6], ['eggs', -3, -8.6], ['eggs', -5, 8.6],
    ['eggs', 4.6, 2],
  ],
  [
    ...hollow, at('log', 9.5, -1.4, 0.5), at('deadtree', 12.4, 1.45, 0, 5.5),
    at('deadtree', 12.4, -1.95, 0, 6), ...[1.9, 2.9, 3.9, 4.9].map((a, k) => at('leaves', 6 + k, a)),
  ],
  [
    ['wallow', 0, 0], ['trunk', -7.4, -8.6, 0.7],
    ...[1.15, 1.95, 2.75, 4.5, 5.2].map((a, k) => at('nest', 8.4 + (k % 2), a)), ['boat', 9.6, -5.4, 0.9],
    ...[0.6, 1.5, 2.4, 3.3, 4.2, 5, 5.7].map((a, k) => at('rushes', 11.6 + (k % 2), a)), ['bones', 3, -5.6],
    ['bones', -5, 4], ['skull', 4.6, 4.8, -0.4], ['ribs', 1.6, -8.8, 0.4],
  ],
  [
    ...cleft, ...pair('basalt', 4.4, -9), ...pair('basalt', 10.8, 8), ...pair('basalt', 11.4, -2),
    ['vent', -4.4, 1.8, 0], ['vent', 4.6, -3.2, 1],
  ],
  [
    ['geode', 6.4, -7.4, -0.7], ['golem', -6.6, -6.6, 0.8, 0], ['golem', -9.6, 2.2, 1.6, 1],
    ['golem', 8.8, 3, -1.4, 2], ...[0.8, 1.9, 2.75, 3.55, 5.1].map((a, k) => at('shards', 12, a, 0, k)),
    ...[1.5, 4.4, 5.6].map((a) => at('boulder', 13.4, a)), ['bones', 1.6, 5.6],
  ],
  [
    ...hollow, ...[0.95, 1.5, 2.05].flatMap((a, k) => both('ice', 10.8 + k, a + 0.2, 0, 2 + 0.7 * k)),
    ['frozen', -5.4, 3.4, 0.9], ['frozen', 6.4, -4, -1.1],
  ],
];

// ——— Lairs ———
const temple = [
  at('throne', 11.6, PI),
  ...[0.62, 1.34, 2.06, 2.78, 3.5, 4.22, 4.94, 5.66].map((a, k) => at('column', 11, a, 0, k)),
  at('arch', 13.2, 0, 0, 1), at('arch', 14.6, 1.6, 0, 0.6), at('arch', 14.6, -1.75, 0, 0.72),
  ...both('brazier', 8, PI - 0.5, 0, 1.25), ['rubble', 0, 0],
];
// Benches of stone round a floor of blood and sand, and a gate for the beast.
const arena = [
  at('cagegate', 12.2, PI), ...[1.05, 1.55, 2.05, 2.55].flatMap((a) => both('tier', 13, a)),
  at('arch', 13.6, 0, 0, 1),
  ...both('chain', 6.6, 2.35), ...both('arms', 8.8, 0.75), ...both('brazier', 9.8, 0.42, 0, 1.25),
  ...both('brazier', 8.6, PI - 0.3, 0, 1.25), ['bones', 3, -3], ['bones', -4, 2.6],
  ['skull', -5.6, -5.6, 0.6, 2.3],
];
// The stump of a tower that fell across its own yard.
const fallen = [
  at('tower', 11, PI - 0.25),
  ...[[-5.8, -5.6], [-8.2, -1.4], [-10.2, 3], [-11.4, 7.2]].map(([x, z], k) => ['drum', x, z, 0.5, k]),
  ['windowed', 9.8, -5.4, -1], ['windowed', 11, 3.4, -1.7],
  ...[1, 2, 3.7, 5.1].map((a) => at('roots', 9.4, a)),
  ...[0.55, 1.75, 5.5].map((a, k) => at('column', 11.8, a, 0, k + 1)), at('brazier', 8, 2.4, 0, 1.25),
  at('brazier', 9, 0.4, 0, 1.25), at('brazier', 9, -0.4, 0, 1.25), ['rubble', 0, 0],
];
const lairs = [temple, arena, fallen, arena, temple, null];
const plans = { camp: camps, den: dens, lair: lairs };
// How far around each thing the ground is worn by those who use it.
const tread = {
  chief: 3.6, tent: 2.7, hut: 2.8, bonfire: 3.3, cauldron: 3.2, seat: 1.5, loot: 1.7, rack: 1.7, cage: 2,
  cart: 1.9,
  lookout: 2.2, gallows: 2.2, altar: 3, sawbuck: 2, timber: 2.2, ram: 2.4, cave: 4, overhang: 3.4, nest: 1.7,
  wallow: 5.4, vent: 2, geode: 3.4, golem: 1.9, frozen: 1.8, throne: 3.4, cagegate: 3.4, tower: 3.6,
  tier: 2.4,
  arms: 1.8, brazier: 1.6,
};
const homes = [
  'chief', 'tent', 'hut', 'cage', 'lookout', 'loot', 'cave', 'overhang', 'geode', 'throne', 'cagegate',
  'tower',
];
// The floor in the middle of each kind of place, and how wide the way in is.
const floors = { camp: [4.4, 2.2], den: [5.4, 2.3], lair: [9, 2.8] };
// A path beaten from one spot to another, slightly winding.
export const trail = ([x, z], [u, v], r) => {
  const steps = Math.max(1, Math.round(hypot(u - x, v - z) / (r * 0.8)));
  return Array.from({ length: steps + 1 }, (_, k) => {
    const t = k / steps,
      swing = 0.7 * sin(t * PI) * sin(x * 3 + z);
    return [x + (u - x) * t + swing, z + (v - z) * t - swing, r * (0.88 + 0.12 * sin(k * 2.3 + x))];
  });
};
// Where feet, paws or hooves have worn the grass away, as circles [x, z, radius]: the way in, around whatever
// is used, and between the tents and the fire.
export const bare = ({ kind, zone }) => {
  if (!floors[kind]) return [];
  const plan = planOf({ kind, zone }) ?? [],
    [floor, wide] = floors[kind],
    hub = plan.find(([what]) => what === 'bonfire') ?? [0, 0, 0];
  return [
    [0, 0, floor], ...trail([0, 16.5], [0, 0], wide),
    ...(kind === 'camp' ? trail([0, 0], [0, -8], wide) : []),
    ...plan.filter(([what]) => tread[what]).map(([what, x, z]) => [x, z, tread[what]]),
    ...plan.filter(([what]) => homes.includes(what)).flatMap(([, x, z]) => {
      // Down to the way in or over to the fire, whichever is closer.
      const way = [0, Math.max(-8, Math.min(12, z * 0.8))],
        fire = [hub[1], hub[2]],
        near = hypot(x - way[0], z - way[1]) < hypot(x - fire[0], z - fire[1]) ? way : fire;
      return trail([x, z], near, 1.45);
    }),
  ];
};
// What stands in a site, or nothing where a site draws itself.
export const planOf = ({ kind, zone }) => plans[kind]?.[zone] ?? null;

// The gate piers and colossi, the braziers, then the standing stones and trees of the avenue. The mound has
// no circle of its own: travellers walk in straight lines and would catch on it when they come from the
// north.
const avenue = [-1, 1].flatMap((s) => [
  [s * 3.9, -2.6, 1.6, 8], [s * 7, -2.4, 1.8, 7], [s * 5.2, 3.6, 0.6, 1.6], [s * 6.3, 7.4, 0.6, 1.6],
  [s * 9, 10.4, 0.8, 4],
]);
// The circles that stop a walker in a site, as [x, z, radius, height].
export function hurdles(site) {
  if (site.kind === 'portal') return avenue;
  return (planOf(site) ?? []).filter(([kind]) => bulk[kind]).map(([kind, x, z]) => [x, z, ...bulk[kind]]);
}

// ——— Places with a story ———
// `name` and `tale` are for whoever finds the place. `solids` are circles as above, `r` is how much ground it
// takes.
export const stories = [
  {
    zone: 0, kind: 'hermit', x: -21, z: -42, yaw: 0.9, r: 7.5, name: 'The hermit’s wagon',
    tale: 'Two cups stand on the table. One is still warm.',
    bare: [[-3.6, 1.9, 1.7], [0, 2, 1.7], [-1.9, 2.2, 1.2]],
    solids: [
      [0, -1.6, 2, 3.6], [-3.6, 2, 0.9, 1], [4.6, -2.6, 0.6, 1.2], [4.9, -0.6, 0.6, 1.2],
      [3.4, 3.4, 0.7, 0.8],
    ],
  },
  {
    zone: 1, kind: 'duel', x: -18, z: 54, yaw: 2.7, r: 8, name: 'The duelling ring',
    tale: 'Two blades, one grave. Somebody brings fresh flowers every week.',
    bare: [[0, 0, 5]],
    solids: [[0, -7.4, 1.4, 2], [-7, -2, 0.6, 3], [7, -2, 0.6, 3], [5.6, 5, 1, 1]],
  },
  {
    zone: 2, kind: 'chapel', x: 16, z: -62, yaw: 0.25, r: 7, name: 'The drowned chapel',
    tale: 'The candles were lit an hour ago. There is no boat.',
    solids: [
      [-3.1, -4.4, 1, 5], [3.1, -4.4, 1.7, 8], [-3.1, -1.4, 0.8, 4], [3.1, -1, 0.8, 4], [-3.1, 1.8, 0.8, 3],
      [3.1, 2, 0.8, 3],
    ],
  },
  {
    zone: 3, kind: 'grave', x: -27, z: -45, yaw: 0.54, r: 9.5, name: 'The giant’s grave',
    tale: 'He fell with one hand towards the village he was told to burn. The children leave him pebbles.',
    solids: [[0, 5.2, 1.7, 2.6], [0, 1.4, 1.4, 2.4], [0, -1.6, 1.3, 2.2], [-4.6, -6.4, 0.8, 7]],
  },
  {
    zone: 4, kind: 'door', x: 27, z: -30, yaw: -0.7, r: 7, name: 'The door to nowhere',
    tale: 'Breakfast for two. The other chair is on the far side of the door.',
    bare: [[1.8, 0.8, 2.6]],
    solids: [[-1.7, -3, 0.6, 4], [1.7, -3, 0.6, 4], [3.6, 1.6, 0.9, 1]],
  },
  {
    zone: 5, kind: 'ship', x: 54, z: 12, yaw: -1.1, r: 10, name: 'The Winter Heron',
    tale: 'Forty miles from the sea, with every sail set. The last page of the log says: land.',
    solids: [[0, -6.4, 1.5, 6], [0, -3.4, 2.1, 4], [0, 0, 2.3, 4], [0, 3.4, 2, 4], [0, 6.2, 1.2, 5]],
  },
];
// Turn a point of a plan that looks along `yaw` into the frame of the land.
export const turned = (yaw, x, z) => [x * cos(yaw) + z * sin(yaw), z * cos(yaw) - x * sin(yaw)];
// Does a place with a story lie here?
export const storied = (zone, x, z, margin = 0) => {
  const s = stories[zone];
  return hypot(x - s.x, z - s.z) < s.r + margin;
};
