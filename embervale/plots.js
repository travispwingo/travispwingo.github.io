// Where everything in a town stands. Plain numbers in metres, measured from the middle of each town: x runs
// east and z runs south. Drawing, collision, click travel, the map and the people all read these tables.
export const origins = [[0, 0], [180, 0], [360, 0], [360, -180], [180, -180], [0, -180]];
const { PI, sin, cos, hypot, abs } = Math;

// How much room each thing takes: circles of [x, z, radius, height], measured from its own spot. The height
// is what blocks the camera. Whatever is thinner than a hand's width blocks feet only.
export const bulk = {
  fountain: [[0, 0, 2.55, 2.6]],
  harvestpole: [[0, 0, 0.75, 0.6]],
  mill: [[0, 0, 2.85, 12]],
  rick: [[0, 0, 1.45, 2.8]],
  wagon: [[0, -0.6, 0.95, 2], [0, 0.6, 0.95, 2]],
  wakelight: [[0, 0, 1.75, 1.2]],
  furnace: [[0, 0, 1.75, 4.4]],
  anvil: [[0, 0, 0.6, 0.9]],
  ballista: [[0, 0, 1.3, 1.8]],
  rack: [[0, 0, 0.7, 1.6]],
  orrery: [[0, 0, 1.5, 3.4]],
  starpool: [[0, 0, 1.75, 0.8]],
  statue: [[0, 0, 1.75, 6.5]],
  snowman: [[0, 0, 0.6, 1.5]],
  sledge: [[0, 0, 0.9, 1.2]],
  woodpile: [[-0.7, 0, 0.6, 1.2], [0.7, 0, 0.6, 1.2]],
  tree: [[0, 0, 0.8, 5]],
  arch: [[0, 0, 1, 6]],
  well: [[0, 0, 1.1, 2]],
  stall: [[-0.7, 0, 1.05, 2.4], [0.7, 0, 1.05, 2.4]],
  smithy: [[0, 0, 1.5, 3]],
  roost: [[0, 0, 1.05, 3.4]],
  trough: [[-0.5, 0, 0.45, 0.6], [0.5, 0, 0.45, 0.6]],
  hay: [[0, 0, 0.65, 0.7]],
  board: [[-0.5, 0, 0.35, 2.2], [0.5, 0, 0.35, 2.2]],
  bench: [[-0.6, 0, 0.4, 0.5], [0.6, 0, 0.4, 0.5]],
  post: [[0, 0, 0.25, 0]],
  washing: [[-1.95, 0, 0.2, 0], [1.95, 0, 0.2, 0]],
  fire: [[0, 0, 0.9, 0.6]],
  crates: [[0, 0, 0.85, 1.2]],
  boat: [[0, -0.9, 0.7, 0.7], [0, 0.9, 0.7, 0.7]],
};

// houses are [x, z, rotation, trade] and towers [x, z, scale]. An inn is a room of w by d metres that heroes
// can enter. Its door is in the middle of the front, which looks along `yaw` (0 is south, a quarter turn is
// east). Props are [kind, x, z, rotation, detail]. Pets: `hens` and `ducks` have a pen [x, z, radius, how
// many], cats sit at [x, z, height, rotation, coat], and one more waits on the doorstep of every inn.
export const towns = [
  {
    // Bellwick: a market around a fountain, where the four roads of the vale meet.
    floor: { kind: 'dais', x: 0, z: 0, r: 9.4 },
    gate: { kind: 'stone', x: 0, z: -22, yaw: 0 },
    inn: { x: -16, z: 12.5, yaw: PI / 2, w: 11, d: 9 },
    houses: [
      [-12, -12.5, 0.55, 'home'], [12.6, -12.4, -0.55, 'supplies'], [12.4, 17.6, -2.5, 'stable'],
      [-5.6, 21.6, 2.95, 'home'],
    ],
    towers: [[-19.6, -13.6, 1.18], [8.3, -19.4, 0.85]],
    props: [
      ['fountain', 0, -5.5, 0], ['tree', 7.9, 4.4, PI + 0.2], ['arch', -7.6, 5.4, 0.12],
      ['stall', 10.9, -4.9, -1.1, 'herbs'], ['stall', 9.4, 11.4, -2.4, 'supplies'],
      ['smithy', 13.4, 6.7, -1.35],
      ['roost', -15.4, 2.6, 0.4], ['trough', 7.6, 20.4, 0.3], ['hay', 16.6, 14.9, 0.4],
      ['board', -7.4, -9.6, 0.55],
      ['bench', -8.6, -3.6, 1.3], ['bench', -3.4, 17.4, 2.7], ['bench', -7, 13.6, 1.2],
      ['fire', -4.8, 15.2, 0],
      ['post', -5, -13.4, 0, 'flag'], ['post', 5, -13.4, PI, 'flag'], ['post', -3.4, 10.4, 0],
      ['post', 5.4, 11.8, PI], ['post', -10.4, -0.9, 0],
      ['washing', -12.5, -6.5, 0],
    ],
    pets: { hens: [7.4, 17, 3.2, 5], ducks: [[25, 12, 5, 3]], cats: [[-8.5, -3.9, 0.5, 1.5, 0xe0863a]] },
    folk: {
      Warden: [-3.6, -1.5], Herbalist: [8.7, -3.8], 'Flight trainer': [-12, 1.4], 'Stable master': [8.4, 16],
      Quartermaster: [6.9, 9.8], Blacksmith: [10.9, 7.4], Captain: [3.4, -14.5],
    },
  },
  {
    // Ochre Mill: a farmyard of trodden earth. The mill turns above the hay ricks and the harvest pole.
    floor: { kind: 'yard', x: 0, z: -5, r: 9.4 },
    gate: { kind: 'timber', x: -23.5, z: 0.1, yaw: PI / 2 },
    inn: { x: 11, z: 17.6, yaw: PI, w: 11, d: 9 },
    houses: [
      [-14.5, -9.5, 0.9, 'home'], [18.4, -12.6, -0.8, 'supplies'], [-15.8, 18, 2.3, 'stable'],
      [-5.4, 22, 2.95, 'home'],
    ],
    towers: [[-8.6, -19.6, 1]],
    props: [
      ['mill', 9.6, -10, -0.55], ['harvestpole', 0, -5, 0], ['rick', -13, 7.4, 0], ['rick', -17.6, 7.8, 1],
      ['rick', -15.4, 11.2, 2],
      ['wagon', -3.6, -14.6, 0.5, 'hay'], ['wagon', 12, 9.4, 1.25, 'goods'], ['smithy', 14.2, -3.6, -1.9],
      ['stall', -8.2, -7.6, 0.95, 'herbs'], ['stall', -6.8, 8.9, 1.95, 'supplies'], ['well', 5.4, 5.2, 0.3],
      ['roost', -14.8, 2.9, 0.5], ['trough', -10.4, 16.8, 1.2], ['hay', -9.8, 11.7, 0.6],
      ['hay', 6.4, -4.2, 1.1],
      ['board', 5.4, -13.8, -0.4], ['bench', 3.6, 9.6, 2.7], ['fire', 4.4, -1.4, 0],
      ['crates', 13.6, -6.6, 0.3],
      ['post', -5, -13.4, 0], ['post', 5, 11.4, PI], ['post', -10, -2.9, 0], ['post', -4.6, 13.4, 0],
      ['washing', -14.5, -5, 0],
    ],
    pets: { hens: [-11.4, 8.8, 4.6, 7], ducks: [[25, 12, 5, 3]], cats: [[3.9, 9.5, 0.5, 2.9, 0x5a4a44]] },
    folk: {
      Warden: [-3.4, -1.8], Herbalist: [-6.1, -6.2], 'Flight trainer': [-11.6, 1.4],
      'Stable master': [-11, 14.4],
      Quartermaster: [-4.4, 8], Blacksmith: [11.8, -2.6], Captain: [3, -16],
    },
  },
  {
    // Reedwatch: boardwalks over a lagoon. The Wakelight hangs above the water to bring the punts home.
    floor: { kind: 'planks', x: 0, z: 0, r: 7.4 },
    gate: { kind: 'reed', x: -1.8, z: -22, yaw: 0 },
    inn: { x: -14, z: 13.4, yaw: PI / 2, w: 11, d: 9 },
    houses: [
      [-11.6, -11.6, 0.8, 'home'], [11.8, -12.2, -0.8, 'supplies'], [11.6, 13, -2.35, 'home'],
      [-23.4, 5.2, 1.5, 'stable'],
    ],
    towers: [[17.4, -18.6, 0.85], [-9.4, -22.4, 0.8]],
    props: [
      ['wakelight', 0, -3.7, 0], ['stall', 5.2, -3.6, -0.9, 'herbs'], ['stall', -5.2, 3.9, 2.25, 'supplies'],
      ['smithy', 13.7, -1.9, -0.35], ['roost', -14.6, -2.3, 0.6], ['fire', 4.6, 3.6, 0],
      ['bench', 4.9, 5.8, 3.6],
      ['trough', -19.2, 6.8, 1.5], ['hay', -19.4, 2.8, 0.4], ['board', 1.9, -18.6, -0.2],
      ['crates', 10, 3.6, 0.6], ['boat', 8.4, 8.2, 0.7],
      ['post', -3.7, -18, 0], ['post', 3.8, 18, PI], ['post', -5.9, -3.6, 0.6], ['post', 15.4, 2.9, PI],
      ['post', -8.6, 10.9, 0],
      ['washing', 8, 17.5, -0.8],
    ],
    pets: { ducks: [[9.4, -7.4, 4, 3], [-8.4, 6, 3.6, 3]], cats: [[9.7, 3.6, 1.4, -0.6, 0xe8dccb]] },
    folk: {
      Warden: [-3.3, -1.7], Herbalist: [3.6, -2.4], 'Flight trainer': [-12, 0.9],
      'Stable master': [-18.4, 4.6],
      Quartermaster: [-3.3, 2.9], Blacksmith: [12.2, 0.2], Captain: [1, -17],
    },
  },
  {
    // Kilnkeep: an iron fort built around the pit where the great furnace burns.
    floor: { kind: 'pit', x: 0, z: -6.9, r: 9.2 },
    gate: { kind: 'iron', x: 0, z: -22, yaw: 0 },
    inn: { x: -11, z: 15.8, yaw: PI, w: 11, d: 9 },
    houses: [[-15.4, -6.6, 1.25, 'home'], [15.2, -8.8, -1.15, 'supplies'], [13, 16.4, -2.4, 'stable']],
    towers: [[-19.4, -19.4, 1], [18.6, -19.4, 1], [-21.4, 9.4, 0.9], [16.6, 23.6, 0.9]],
    walls: [
      [-5.6, -22, -17.2, -20], [5.6, -22, 16.4, -20], [-20, -17, -21.4, -8], [-21.6, 3.4, -21.6, 7],
      [19, -17, 19.4, -6],
    ],
    props: [
      ['furnace', 0, -6.9, 0], ['anvil', 2.9, -5.4, 0.5], ['anvil', -2.6, -8.9, 2.4],
      ['ballista', -8.6, -17, 0.25], ['rack', 8.8, -16.6, -0.5],
      ['stall', 11.4, 3.4, -1.6, 'herbs'], ['stall', 8.4, 10.6, -2.4, 'supplies'], ['well', -5.6, 5.4, 0.3],
      ['roost', -15.4, 2.9, 0.4],
      ['trough', 8.4, 18.6, 0.2], ['hay', 17.6, 13, 0.5], ['board', 6.6, 1.9, -0.5],
      ['crates', -17.6, 5.8, 0.4], ['bench', -4, 9.7, PI], ['rack', -15.4, 8.8, 0.4],
      ['post', -5, 1.7, 0], ['post', 5.2, 13, PI], ['post', -5.4, -16.6, 0], ['post', 5.4, -16.6, PI],
      ['washing', -10, -8.5, -1.2],
    ],
    pets: { cats: [[-17.9, 5.8, 1.4, 0.7, 0x8a8a94]] },
    folk: {
      Warden: [-3.5, 0.6], Herbalist: [9, 3.9], 'Flight trainer': [-12, 1.2], 'Stable master': [8.8, 15.2],
      Quartermaster: [6.2, 9], Blacksmith: [3.1, -3.9], Captain: [3.4, -16.2],
    },
  },
  {
    // Moonspire: scholars who study the ring of crystals that has hung over this dais since before the town.
    floor: { kind: 'star', x: 0, z: -5.2, r: 6.6 },
    gate: { kind: 'moon', x: 0, z: -22, yaw: 0 },
    inn: { x: -10.4, z: 17, yaw: 2.6, w: 11, d: 9, turret: [6.7, 5.7, 1.55] },
    houses: [
      [-14, -11, 0.8, 'home'], [14.4, -12, -0.9, 'supplies'], [11.6, 18, -2.6, 'home'],
      [-21.6, 7, 1.5, 'stable'],
    ],
    towers: [[-22, -8.6, 1.25], [8.6, -20.6, 0.95], [-23.6, 21.4, 1]],
    props: [
      ['orrery', 8.4, 5, 0.4], ['starpool', -6.8, 6.6, 0], ['stall', 10.4, -4.2, -1.2, 'herbs'],
      ['stall', 8.8, 12, -2.4, 'supplies'],
      ['smithy', 14.4, 6.4, -1.7], ['roost', -15.2, 3.2, 0.5], ['trough', -16.6, 9.6, 1.2],
      ['hay', -18.4, 2.4, 0.3], ['board', -8.2, -8.8, 0.7],
      ['bench', -8.7, -3, 1.4], ['bench', 7.9, -7.8, -1], ['post', -5, -14.6, 0], ['post', 5, -14.6, PI],
      ['post', 4.8, 10.6, PI], ['post', -9.8, 1.9, 0],
      ['washing', -13.5, -5.5, 0],
    ],
    pets: {
      ducks: [[25, 12, 5, 2]], cats: [[-5.4, 7.4, 0.74, 1.1, 0xf2ecff], [-8.5, -3.2, 0.5, 1.5, 0x4a4458]],
    },
    folk: {
      Warden: [-3.1, -1.8], Herbalist: [8.2, -3.3], 'Flight trainer': [-12, 0.9],
      'Stable master': [-15.8, 6.8],
      Quartermaster: [6.4, 10.4], Blacksmith: [11.9, 6.8], Captain: [3.4, -15.6],
    },
  },
  {
    // Highrest: a stone court before the great hall, whose fire trench has never gone cold.
    floor: { kind: 'court', x: 0, z: -4, w: 19, d: 15 },
    gate: { kind: 'stone', x: 0, z: -22, yaw: 0 },
    inn: { x: -14.6, z: 12.6, yaw: PI / 2, w: 10.4, d: 16 },
    houses: [
      [-13, -12.4, 0.5, 'home'], [13.4, -13, -0.5, 'supplies'], [13, 17.8, -2.5, 'stable'],
      [-20.4, -6.6, 1.5, 'home'],
    ],
    towers: [[-21.4, -15.4, 1.2], [9, -20.8, 0.85]],
    props: [
      ['statue', 0, -6.4, 0], ['stall', 11.4, -5, -1.2, 'herbs'], ['stall', 9.2, 10.6, -2.4, 'supplies'],
      ['smithy', 13.8, 5.6, -1.6],
      ['well', 6.6, 5.2, 0.3], ['roost', -15.8, 1.2, 0.5], ['trough', 8, 19.6, 0.2], ['hay', 17.6, 14.4, 0.5],
      ['board', -7.6, -9.4, 0.6],
      ['snowman', 5.6, 14.6, -2.2], ['sledge', 6.2, 17, 0.7], ['woodpile', -7, 4, 0.1], ['fire', 4.8, 1.2, 0],
      ['bench', 6.9, 2, -1.9], ['bench', -8.7, -4.4, 1.3],
      ['post', -5.2, -14.4, 0, 'flag'], ['post', 5.2, -14.4, PI, 'flag'], ['post', -3, 9.4, 0],
      ['post', 4.8, 12, PI],
      ['washing', -14.5, -8, -0.4],
    ],
    pets: { hens: [9, 15.4, 3.2, 4], cats: [[-7.2, 4, 1.3, 0.3, 0xe0863a]] },
    folk: {
      Warden: [-3.6, -1.6], Herbalist: [9.2, -4], 'Flight trainer': [-12, 0.7], 'Stable master': [8.8, 16.2],
      Quartermaster: [6.7, 9], Blacksmith: [11.3, 6.2], Captain: [3.4, -15],
    },
  },
];
// ——— Graveyards ——— Outside each town its dead lie around the shrine where the fallen wake. The yard is a
// square around (x, z) with its gate to the south and a gap in the back wall; `way` leads from either of them
// to the next road.
export const graveyards = [
  { x: 14, z: 39, way: [[-2.6, -6.4], [-13, -11]] },
  { x: -31, z: 18, way: [[-2.6, -6.4], [2, -16.5]] },
  { x: 31, z: -13, way: [[0, 6.4], [-1, 11.5]] },
  { x: 36, z: -13, way: [[0, 6.4], [-1, 11.5]] },
  { x: -21, z: -25, way: [[0, 6.4], [8, 13]] },
  { x: -14, z: 32, way: [[-2.6, -6.4], [4, -12]] },
].map((yard) => ({ ...yard, half: 6.2, gap: 1.5, shrine: -3 }));
// Every length of the fence as [x, z, x, z, state], once around from the right side of the gate to its left
// side.
export function railings(half, gap) {
  const corners = [[gap, half], [half, half], [half, -half], [-half, -half], [-half, half], [-gap, half]],
    // Two lengths to the corner, five along the side, and the fourth of the back wall is the one that fell.
    state = [
      'whole', 'rusty', 'whole', 'whole', 'rusty', 'whole', 'whole', 'whole', 'whole', 'whole', 'gone',
      'rusty',
    ];
  let count = 0;
  return corners.slice(1).flatMap(([u, v], k) => {
    const [x, z] = corners[k],
      n = Math.round(hypot(u - x, v - z) / 2.45),
      at = (i) => [x + ((u - x) * i) / n, z + ((v - z) * i) / n];
    return Array.from({ length: n }, (_, i) => [...at(i), ...at(i + 1), state[count++] ?? 'whole']);
  });
}
// The shape of each headstone, where it stands, how it is turned, how wide and tall it is, and whether the
// earth before it is fresh.
export const headstones = [
  ['round', -4.9, -4.9, 0.1, 0.85, 1.15], ['pointed', 2.4, -5.3, -0.08, 0.75, 1.35],
  ['shouldered', -2.7, -1.9, 0.06, 0.9, 1.1], ['round', -4.8, -1.4, -0.12, 0.75, 0.95],
  ['needle', 2.6, -1.7, 0.2, 0.55, 2], ['round', 4.7, -0.9, 0.05, 0.8, 1.05],
  ['pointed', -2.5, 1.7, -0.05, 0.8, 1.2], ['shouldered', -4.7, 2, 0.1, 0.8, 1, 'fresh'],
  ['round', 2.5, 1.9, -0.1, 0.85, 1.1],
];
const churchyard = ({ x, z, half, gap, shrine }) =>
  [
    [0, shrine, 1, 1.3], [-gap, half, 0.4, 2.3], [gap, half, 0.4, 2.3],
    ...[-0.7, 0.7].map((b) => [half - 1.5, 2 - half + b, 0.8, 1]),
    ...headstones.map(([, a, b, , w, h]) => [a, b, w / 2, h]),
    ...railings(half, gap).flatMap(([x0, z0, x1, z1, state]) =>
      state === 'gone' ? [] : [0.2, 0.6, 1].map((t) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, 0.45, 0.9])
    ),
  ].map(([a, b, r, h]) => [x + a, z + b, r, h]);

// Where a hero appears: a new one, a hearthstone, a flight, and the spirit of the fallen.
export const arrivals = graveyards.map(
  ({ x, z, shrine }) => ({ start: [0, 1], hearth: [0, 2], landing: [-9, 2], spirit: [x, z + shrine] })
);

// ——— Rooms ———
// A spot in the frame of a building (x to its left hand, z out of its front door), told in the frame of its
// town.
export const outOf = ({ x, z, yaw }, a, b) => [
  x + a * cos(yaw) + b * sin(yaw), z - a * sin(yaw) + b * cos(yaw),
];
export const into = ({ x, z, yaw }, X, Z) => [
  (X - x) * cos(yaw) - (Z - z) * sin(yaw), (X - x) * sin(yaw) + (Z - z) * cos(yaw),
];
export const doorway = 1.7, // half of it, from post to post
  ceiling = 3.7;
// What stands in every inn: the counter on the left as you come in, the hearth, tables, chairs and beds.
export const fittings = ({ w, d }) => {
  const x = w / 2,
    z = d / 2;
  if (d > 12)
    // The great hall: long tables on both sides of the trench, and a high seat at the far end.
    return {
      keeper: [-x + 1.2, z - 3.9],
      counter: { x: -x + 2.75, from: z - 5.6, to: z - 2.2 },
      trench: { x: 0, from: -3.4, to: 2.6 },
      tables: [[-3, -2.6, 0, 'long'], [3, -2.6, 0, 'long'], [3, 2.8, 0, 'long']],
      seat: [0, -z + 1.5],
      beds: [[x - 0.9, z - 1.5, 0], [-x + 0.9, -z + 1.6, 0]],
    };
  return {
    keeper: [-x + 1.2, -1.2],
    counter: { x: -x + 2.75, from: -z + 0.4, to: 0.5 },
    hearth: [0.9, -z + 0.55],
    tables: [[3.1, 1.5, 0.3, 'round'], [-3.2, 2.8, 0, 'round']],
    chairs: [[-0.5, -2, 0.9], [2.4, -2, -0.9]],
    beds: [[x - 0.85, -z + 1.5, 0]],
  };
};
function walls(inn) {
  const { w, d } = inn,
    list = [];
  const row = (x0, z0, x1, z1) => {
    const n = Math.ceil(hypot(x1 - x0, z1 - z0) / 0.7);
    for (let i = 0; i <= n; i++) list.push(
      [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, 0.45, ceiling, true]
    );
  };
  const x = w / 2 + 0.15,
    z = d / 2 + 0.15;
  row(-x, -z, x, -z);
  row(-x, -z, -x, z);
  row(x, -z, x, z);
  row(-x, z, -doorway, z);
  row(doorway, z, x, z);
  const { counter: c, hearth, tables, chairs = [], beds, trench, seat } = fittings(inn);
  for (let b = c.from; b <= c.to + 0.01; b += 0.6) list.push([c.x, b, 0.42, 1]);
  if (hearth) for (const s of [-0.7, 0, 0.7]) list.push([hearth[0] + s, hearth[1], 0.7, 1]);
  if (trench) for (let b = trench.from; b <= trench.to + 0.01; b += 0.75) list.push([trench.x, b, 0.72, 0.4]);
  if (seat) list.push([...seat, 1.1, 1]);
  for (const [a, b, , kind] of tables)
    if (kind === 'long') for (const s of [-1.5, -0.75, 0, 0.75, 1.5]) list.push([a, b + s, 0.75, 0.9]);
    else list.push([a, b, 0.95, 0.9]);
  for (const [a, b] of chairs) list.push([a, b, 0.45, 0.8]);
  if (inn.turret) list.push([inn.turret[0], inn.turret[1], inn.turret[2] + 0.1, 11]);
  for (const [a, b] of beds) list.push([a, b - 0.5, 0.65, 0.8], [a, b + 0.5, 0.65, 0.8]);
  return list.map(([a, b, ...rest]) => [...outOf(inn, a, b), ...rest]);
}
// Curtain walls of a fort: [x0, z0, x1, z1].
const ramparts = (list = []) =>
  list.flatMap(([x0, z0, x1, z1]) => {
    const n = Math.ceil(hypot(x1 - x0, z1 - z0) / 1.1);
    return Array.from(
      { length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, 0.7, 4, true]
    );
  });
// Everything in one town that stops a walker, as [x, z, radius, height], and true for a piece of a wall.
export function barriers(id) {
  const { houses, towers, inn, gate, props, walls: curtain } = towns[id];
  return [
    ...houses.map(([x, z]) => [x, z, 3.5, 7]),
    ...towers.map(([x, z, scale]) => [x, z, 2.15 * scale, 11 * scale]),
    ...[-4.1, 4.1].map(
      (s) => [...outOf(gate, s, 0), gate.kind === 'reed' || gate.kind === 'timber' ? 0.6 : 1.15, 6]
    ),
    ...props.flatMap(
      ([kind, x, z, yaw = 0]) => bulk[kind].map(([a, b, r, h]) => [...outOf({ x, z, yaw }, a, b), r, h])
    ),
    ...walls(inn),
    ...ramparts(curtain),
    ...churchyard(graveyards[id]),
  ];
}
// The people of a town by trade. The innkeeper waits behind the counter.
export const folk = towns.map(({ folk: list, inn }) => ({
  ...list,
  Innkeeper: outOf(inn, ...fittings(inn).keeper),
  'Fishing trainer': [18, 8],
  Pathfinder: [-37, -24],
}));

// The town whose land holds a point, or -1 in the dungeons.
export const townAt = (x, z) => origins.findIndex(([X, Z]) => abs(x - X) < 90 && abs(z - Z) < 90);
// The room that holds a point, or null.
export function roomAt(x, z) {
  const id = townAt(x, z);
  if (id < 0) return null;
  const { inn } = towns[id];
  const [a, b] = into(inn, x - origins[id][0], z - origins[id][1]);
  return abs(a) < inn.w / 2 && abs(b) < inn.d / 2 ? inn : null;
}
