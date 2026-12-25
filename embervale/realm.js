// All coordinates are in metres. The same seed rebuilds the terrain and encounter sites.
import { gear, slots } from './items.js';
import { species, residents, health } from './bestiary.js';
import { dungeons, dungeonAt, onFloor } from './dungeons.js';
import { questbook } from './questbook.js';
import { landscape as shape, waterAt, waterDepth, groundAt, levels } from './relief.js';
import { openWorld } from './world.js';
import { deck } from './layout.js';
import { random } from './rulers.js';
import { lesson, minutes } from './tables/climb.js';
import { towns, barriers, graveyards, arrivals, folk as places } from './plots.js';
import { bare, hurdles, stories, trail, turned } from './haunts.js';
export { gear, slots, dungeons, random };
export {
  waterDepth, waterAt, groundAt, tooSteep, levels, bridges, railings, streams, ponds,
} from './relief.js';
export { stats } from './sheet.js';

export const races = [
  ['Human', '+10 health'],
  ['Wood Elf', '+15 mana'],
  ['Orc', '+3 power'],
  ['Dwarf', '+3 armor'],
];
export const classes = [
  // The last field is the reach of an automatic attack.
  ['Warrior', 'Melee · Defense', 'Cleave', 'Closed ranks', 0, 4, 4],
  ['Hunter', 'Ranged · Pets', 'Hawk shot', 'Twin shot', 1, 0, 24],
  ['Mage', 'Ranged · Magic', 'Firebolt', 'Falling Stars', 2, 5, 24],
  ['Cleric', 'Magic · Healing', 'Sunray', 'Mending', 3, 6, 22],
];
// Nobody in the six regions and in the halls below them is stronger than this.
const HARDEST = 20;
// The six regions of the heart, by number. A land of the continent has a card of the same shape (see card() in
// world.js), which stands here under its own id, 'g:12', as long as its world is open. So whoever asks `zones` about
// the zone of a being gets an answer everywhere. Tables with six rows are read by `like`, never by `id`.
export const zones = [
  // name, settlement, position, base level, ground, foliage, roof, creature, flower, spirit
  ['Hearthvale', 'Bellwick', 0, 0, 1, 0x85b354, 0x51863a, 0x326190, 'Boar', 'Honeybell', 'Stag'],
  ['Amberwood', 'Ochre Mill', 180, 0, 4, 0xb99b48, 0xd26a27, 0x814630, 'Wolf', 'Flameleaf', 'Fox'],
  ['Mistfen', 'Reedwatch', 360, 0, 7, 0x518e77, 0x2b7767, 0x285464, 'Mireling', 'Star lily', 'Wolf'],
  ['The Ash March', 'Kilnkeep', 360, -180, 10, 0xa06147, 0x773733, 0x53262d, 'Ashsting', 'Ember thorn', 'Fox'],
  ['Violet Reach', 'Moonspire', 180, -180, 13, 0x8a70a5, 0x8141a4, 0x584787, 'Shade', 'Moon orchid', 'Stag'],
  ['Frostcrown', 'Highrest', 0, -180, 16, 0xcce5f0, 0x356674, 0x35638c, 'Ice giant', 'Frost rose', 'Wolf'],
].map(([name, town, x, z, level, grass, leaf, roof, beast, herb, spirit], id) => ({
  name,
  town,
  x,
  z,
  level,
  grass,
  leaf,
  roof,
  beast,
  herb,
  spirit,
  id,
  like: id,
  high: id === 5 ? HARDEST : level + 2,
}));
export const bounds = { left: -88, right: 448, top: -268, bottom: 88 };
export const clamp = (n, l, h) => Math.min(h, Math.max(l, n));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const inside = ({ x, z }) =>
  Number.isFinite(x) &&
  Number.isFinite(z) &&
  ((x >= bounds.left && x <= bounds.right && z >= bounds.top && z <= bounds.bottom) || onFloor(x, z));
const regionAt = (x, z) =>
  z < -90 ? 5 - clamp(Math.round(x / 180), 0, 2) : clamp(Math.round(x / 180), 0, 2);
// Dungeons answer with their own record. It shares name, town, level, high, x, z, like and id (6 and up) with
// zones. Out in the open this is the nearest of the six regions; whose land it really is, `zone` of the realm says.
export const zoneAt = (x, z) => dungeonAt(x) || zones[regionAt(x, z)];
// Buildings, landmarks and wilderness sites. Terrain, collision and the map all read these lists.
// plots.js holds the towns.
export const settlements = towns;
const corners = [
  [54, -50],
  [-54, 50],
  [52, 52],
];
// Each zone deals the same three sites to different corners. Portals stand west of three towns.
export const sites = zones.flatMap((zone) => {
  const at = (n) => corners[(n + zone.id) % 3];
  const site = (kind, [x, z], r) => ({ kind, zone: zone.id, x: zone.x + x, z: zone.z + z, r });
  const list = [site('camp', at(0), 14), site('den', at(1), 13), site('lair', at(2), 14)];
  if (zone.id % 2) list.push(site('portal', [-70, -15], 13));
  return list;
});
export const siteOf = (zone, kind) => sites.find((s) => s.zone === zone && s.kind === kind);
// What the plans of haunts.js lay out in the land: every site opens towards the middle of its zone, portals
// north.
const laid = (at, yaw, circles) =>
  circles.map(([x, z, r, h]) => {
    const [dx, dz] = turned(yaw, x, z);
    return { x: at.x + dx, z: at.z + dz, r, h };
  });
export const haunts = [
  ...sites.map((s) => {
    const yaw = s.kind === 'portal' ? 0 : Math.atan2(zones[s.zone].x - s.x, zones[s.zone].z - s.z);
    return { x: s.x, z: s.z, walls: laid(s, yaw, hurdles(s)), worn: laid(s, yaw, bare(s)) };
  }),
  ...stories.map((s) => {
    const at = { x: zones[s.zone].x + s.x, z: zones[s.zone].z + s.z };
    return { ...at, walls: laid(at, s.yaw, s.solids), worn: laid(at, s.yaw, s.bare ?? []) };
  }),
  // The graveyards count as part of their towns (plots.js), only the ground around them is worn like this.
  ...graveyards.map(({ x, z, half, shrine, way }, i) => {
    const at = { x: zones[i].x + x, z: zones[i].z + z },
      paths = [
        ...trail([0, half], [0, shrine], 0.95), ...trail(way[0], [0, shrine], 0.75), ...trail(...way, 1),
      ];
    return { ...at, walls: [], worn: laid(at, 0, [[0, shrine, 2], ...paths]) };
  }),
  // From the road of the Violet Reach over the footbridge to the den behind the stream.
  { x: 181, z: -134, walls: [], worn: laid({ x: 181, z: -134 }, 0, [
    ...trail([0, 0], [22.8, 0], 1.15), ...trail(
      [32.6, 0], [42, -2.5], 1.25
    ), ...trail([42, -2.5], [47, 2], 1.4),
  ]) },
];
// Ground that many feet have worn bare: how many metres a point lies inside such a patch, or less than
// nothing.
// The patches are sorted into squares of the map, because every corner of the ground asks.
const acre = 20,
  worn = new Map();
for (const p of haunts.flatMap((place) => place.worn))
  for (let i = Math.floor((p.x - p.r - 2) / acre); i <= (p.x + p.r + 2) / acre; i++)
    for (let j = Math.floor((p.z - p.r - 2) / acre); j <= (p.z + p.r + 2) / acre; j++) {
      const key = i * 1000 + j;
      if (!worn.has(key)) worn.set(key, []);
      worn.get(key).push(p);
    }
export function trodden(x, z) {
  const near = worn.get(Math.floor(x / acre) * 1000 + Math.floor(z / acre));
  if (!near) return -1;
  const ragged = 0.5 * Math.sin(x * 1.7 + z);
  return near.reduce((most, p) => Math.max(most, p.r - Math.hypot(x - p.x, z - p.z) + ragged), -1);
}
// Circles that stop a walking hero, and the camera up to `h` metres above the ground. The pieces of a `wall` stand so
// close that nobody sees through between them. The renderer adds the trunks of the trees it plants.
export const solids = zones
  .flatMap((zone) => barriers(zone.id).map(([x, z, r, h, wall]) => ({ x: x + zone.x, z: z + zone.z, r, h, wall })))
  .concat(haunts.flatMap((place) => place.walls));
// Broad avenues lead north from the road to the dungeon gates.
const avenues = sites.filter((s) => s.kind === 'portal');
function avenueDistance(x, z, zone) {
  const gate = avenues.find((s) => s.zone === zone.id);
  if (!gate) return Infinity;
  return Math.max(0, Math.hypot(x - gate.x, z - clamp(z, gate.z + 1, gate.z + 15)) - 2.6);
}
export function roadDistance(x, z, zone = zoneAt(x, z)) {
  return Math.min(
    avenueDistance(x, z, zone),
    Math.abs(x - zone.x - 2.1 * Math.sin(z * 0.07)),
    Math.abs(z - zone.z - 2.25 * Math.sin(x * 0.1)),
  );
}
// The height field of a seed. relief.js shapes it, and the sites tell it where to lie level.
// Its corners are worked out when somebody first asks, and the menu asks for the same ground as the game.
let ground = null;
export function landscape(seed) {
  if (ground?.seed !== seed) ground = { seed, land: shape(seed, sites) };
  return ground.land;
}
// The same with the floors that the towns have laid over it.
function footholds(land) {
  const height = (x, z) => {
    const floor = dungeonAt(x) ? null : deck(x, z);
    return floor === null ? land(x, z) : floor + levels[zoneAt(x, z).id];
  };
  return Object.assign(height, land);
}
// What the six regions answer when somebody asks the world (world.js) about a place that belongs to them.
const havens = Object.fromEntries(
  zones.flatMap((z) => [
    ['town', arrivals[z.id].start],
    ['inn', arrivals[z.id].hearth],
  ].map(([what, [x, y]]) => {
    const id = 'h:' + z.id + ':' + what;
    return [id, { id, name: z.town, land: z.id, x: z.x + x, z: z.z + y }];
  })),
);
const crossroads = (x, z) => {
  const zone = zones[regionAt(x, z)],
    [a, b] = arrivals[zone.id].start;
  return [zone.x + a, zone.z + b];
};
function heartOf(height) {
  return {
    cards: zones,
    places: havens,
    height,
    land: height.land,
    water: waterAt,
    depth: waterDepth,
    footing: groundAt,
    region: regionAt,
    road(x, z) {
      const zone = zones[regionAt(x, z)],
        gap = roadDistance(x, z, zone) - 2.6;
      return gap > 28 ? null : { d: Math.max(0, gap + 2.6), gap, wide: 2.6, kind: 2 };
    },
    level: (x, z) => {
      const zone = zones[regionAt(x, z)];
      return zone.level + (dist({ x, z }, zone) > 58 ? 1 : 0);
    },
    inside: (x, z) => x >= bounds.left && x <= bounds.right && z >= bounds.top && z <= bounds.bottom,
    nearestRoad: crossroads,
  };
}
export const xpFor = (level) => Math.round((minutes(level) * lesson(level)) / 10) * 10;
export const petKinds = ['Timber wolf', 'Red fox', 'Spirit stag', 'Spirit fox', 'Spirit wolf'];
export const mounts = ['Bay courser', 'Rime grey', 'Night runner'];
const npcNames = [
  'Mara',
  'Tobin',
  'Sable',
  'Orin',
  'Elowen',
  'Fen',
  'Jori',
  'Edda',
  'Bram',
  'Nessa',
  'Tor',
  'Kiri',
  'Alba',
  'Wren',
  'Hal',
  'Ollie',
  'Esme',
  'Perrin',
];
const keepers = ['Marn', 'Hobb', 'Old Pell', 'Greta', 'Isolde', 'Ulf'];
const smiths = ['Dagna', 'Rusk', 'Mirren', 'Vorn', 'Celeste', 'Bjarn'];
const captains = ['Rowan', 'Hestra', 'Quill', 'Varga', 'Lucan', 'Sigrun'];
// Women have their own build and face. Everybody else named in this file is a man.
const women = new Set(
  (
    'Mara Sable Elowen Edda Nessa Kiri Alba Wren Esme Hali Asha Iris Snow Luna Marn Greta Isolde Dagna ' +
    'Mirren Celeste Hestra Varga Sigrun Juniper Nightjar Yarrow Briar Windleaf'
  ).split(' '),
);
// Whatever can be gathered lies where a hero can stand. A find on a cliff, in the water or inside a wall
// moves to the nearest free place. No dice are drawn for it, so everything else stays where it was.
function withinReach(entities, height) {
  const free = (x, z) =>
    Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) < 1.3 &&
    !waterAt(x, z, 0.4) &&
    !solids.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 0.8);
  for (const e of entities) {
    if ((e.kind !== 'ore' && e.kind !== 'herb') || dungeonAt(e.x) || free(e.x, e.z)) continue;
    const { x, z } = e;
    for (let k = 1; k < 260 && !free(e.x, e.z); k++) {
      e.x = x + Math.cos(k * 2.4) * Math.sqrt(k) * 0.8;
      e.z = z + Math.sin(k * 2.4) * Math.sqrt(k) * 0.8;
    }
  }
}
// Everybody of the six regions and of the halls below them, their quests, and the world they lie in.
export function createWorld(seed, gen = 0) {
  const rand = random(seed),
    entities = [];
  const jobs = questbook(zones);
  // Whoever is dealt a place inside a rock or a tent steps out of it.
  const roaming = new Set(['enemy', 'herb', 'ore', 'chest', 'player', 'wild']);
  const aside = (e) => {
    const near = solids.filter((s) => Math.hypot(e.x - s.x, e.z - s.z) < s.r + 5);
    for (let k = 0; k < 6; k++)
      for (const s of near) {
        const [dx, dz] = [e.x - s.x || 0.01, e.z - s.z],
          d = Math.hypot(dx, dz),
          room = s.r + 0.8;
        if (d < room) [e.x, e.z] = [s.x + (dx / d) * room, s.z + (dz / d) * room];
      }
  };
  function add(zone, kind, name, x, z, extra = {}) {
    const e = { kind, name, zone: zone.id, id: entities.length, x: x + zone.x, z: z + zone.z, ...extra };
    if (roaming.has(kind)) aside(e);
    e.home = { x: e.x, z: e.z };
    entities.push(e);
    return e;
  }
  function foe(zone, key, x, z, level, extra = {}) {
    const s = species[key],
      rank = extra.rank || s.rank || 'normal';
    const max = Math.round(health(level, rank) * s.hp);
    return add(zone, 'enemy', s.name, x, z, {
      species: key,
      rank,
      level,
      max,
      hp: max,
      cool: 0,
      yaw: rand() * 6,
      phase: rand() * 6,
      ...extra,
    });
  }
  for (const zone of zones) {
    const i = zone.id,
      n = i * 3,
      folk = residents[i],
      at = places[i];
    const local = (kind) => {
      const s = siteOf(i, kind);
      return { x: s.x - zone.x, z: s.z - zone.z, r: s.r };
    };
    const camp = local('camp'),
      den = local('den'),
      lair = local('lair');
    add(zone, 'lake', 'Fishing pond', 24.5, 11);
    const npc = (name, role, x, z) =>
      add(zone, 'npc', name, x, z, {
        role,
        race: Math.floor(rand() * 4),
        job: Math.floor(rand() * 4),
        woman: women.has(name),
      });
    npc(npcNames[n], 'Warden', ...at.Warden);
    npc(npcNames[n + 1], 'Herbalist', ...at.Herbalist);
    npc(npcNames[n + 2], 'Pathfinder', ...at.Pathfinder);
    npc(['Brin', 'Osric', 'Hali', 'Asha', 'Iris', 'Snow'][i], 'Flight trainer', ...at['Flight trainer']);
    npc('Reed', 'Fishing trainer', ...at['Fishing trainer']);
    npc('Kit', 'Stable master', ...at['Stable master']);
    npc('Luna', 'Quartermaster', ...at.Quartermaster);
    npc(keepers[i], 'Innkeeper', ...at.Innkeeper);
    npc(smiths[i], 'Blacksmith', ...at.Blacksmith);
    npc(captains[i], 'Captain', ...at.Captain);
    add(zone, 'shrine', 'Spirit shrine', ...arrivals[i].spirit);
    // A dry place for whatever must be walked up to.
    const dry = (roll, near) => {
      let at;
      do at = roll();
      while (waterAt(at[0] + zone.x, at[1] + zone.z, near));
      return at;
    };
    add(zone, 'beacon', 'Ancient beacon', ...dry(() => [-52 - rand() * 14, -44 - rand() * 18], 1.5));
    // Keep wandering beasts clear of town, the pond and the organised sites.
    const open = (x, z) =>
      Math.hypot(x, z) > 28 &&
      !waterAt(x + zone.x, z + zone.z, 4) &&
      Math.hypot(x + 37, z + 24) > 10 &&
      [camp, den, lair].every((s) => Math.hypot(x - s.x, z - s.z) > s.r + 3) &&
      (!(i % 2) || Math.hypot(x + 70, z + 15) > 13);
    // Whoever would live among the graves moves on to the nearest free place around them. No dice are thrown
    // for it, so everybody else stays where he was.
    const { x: gx, z: gz } = graveyards[i];
    const beyond = (x, z) => {
      if (Math.hypot(x - gx, z - gz) > 13) return [x, z];
      const way = Math.atan2(x - gx, z - gz);
      for (let k = 0; k < 24; k++) {
        const a = way + Math.ceil(k / 2) * (k % 2 ? 0.26 : -0.26),
          spot = [gx + 14 * Math.sin(a), gz + 14 * Math.cos(a)];
        if (open(...spot)) return spot;
      }
      return [x, z];
    };
    for (let j = 0; j < 26; j++) {
      let x, z;
      do {
        x = rand() * 156 - 78;
        z = rand() * 156 - 78;
      } while (!open(x, z));
      if (j < 3) {
        x = -5 + j * 6;
        z = -28 - i - j * 3;
      }
      [x, z] = beyond(x, z);
      const far = Math.hypot(x, z) > 58 ? 1 : 0;
      const level = Math.min(HARDEST, zone.level + (j < 4 ? 0 : far + Math.floor(rand() * 2)));
      foe(zone, j < 4 ? folk.wild[0] : folk.wild[j % folk.wild.length], x, z, level);
    }
    const ring = (site, count, fn) => {
      for (let j = 0; j < count; j++) {
        const a = (j / count) * Math.PI * 2 + rand() * 0.5,
          r = site.r * (0.5 + 0.42 * rand());
        fn(site.x + Math.cos(a) * r, site.z + Math.sin(a) * r, j);
      }
    };
    const top = Math.min(HARDEST, zone.level + 2);
    // Camp sentries pair up, so a careless pull brings two.
    ring(camp, 9, (x, z, j) =>
      foe(zone, folk.camp[j % 3 === 2 ? 1 : 0], x, z, Math.min(HARDEST, zone.level + 1 + (j % 2)), {
        pack: 'camp' + i + Math.floor(j / 2),
        // The first of every pair gives the orders. One camp dweller in three turns in after dark.
        leads: j % 2 === 0,
        sleeper: j % 3 === 1 ? 'night' : '',
      }),
    );
    foe(zone, folk.leader, camp.x, camp.z, top + (i < 5 ? 1 : 0));
    ring(den, 6, (x, z, j) =>
      foe(
        zone, folk.den, x, z, Math.min(HARDEST, zone.level + 1 + (j % 2)), { sleeper: j % 3 === 2 ? 'always' : '' }
      ),
    );
    if (i === 5) {
      foe(zone, folk.rare, den.x, den.z, HARDEST);
      foe(zone, 'vyrnath', lair.x, lair.z, HARDEST);
    } else foe(zone, folk.rare, lair.x, lair.z, top + 1);
    for (let j = 0; j < 22; j++)
      add(
        zone,
        'herb',
        zone.herb,
        ...(j < 5 ? [4 + j * 3, -26 - j * 2] : dry(() => [rand() * 136 - 68, rand() * 136 - 68], 1)),
      );
    for (let j = 0; j < 12; j++) {
      let x, z;
      do {
        x = rand() * 164 - 82;
        z = rand() * 164 - 82;
      } while (!open(x, z));
      [x, z] = beyond(x, z);
      add(
        zone, 'ore', ['Copper', 'Amber iron', 'Bog silver', 'Cinder', 'Violet steel', 'Glacial'][i] + ' vein',
        x, z
      );
    }
    [camp, den, lair].forEach((s, j) => {
      const a = rand() * 6.28;
      add(zone, 'chest', 'Lost strongbox', s.x + Math.cos(a) * s.r * 0.35, s.z + Math.sin(a) * s.r * 0.35, {
        key: n + j,
      });
    });
    for (let j = 0; j < 9; j++) {
      const name =
        ['Juniper', 'Candlewick', 'Nightjar', 'Drifthorn', 'Yarrow', 'Grub', 'Briar', 'Windleaf', 'Goldwing'][
          j
        ];
      const nick = name + ['', 'dawn', 'kin', 'bane', 'star', 'frost'][i];
      // Leave an open sightline to the warden on arrival.
      const lane = rand() * 22 - 11;
      const offset = Math.abs(lane) < 3 ? (lane < 0 ? -4 : 4) + lane : lane;
      add(zone, 'player', nick, offset, rand() * 15 - 7, {
        race: Math.floor(rand() * 4),
        // Every town has at least one of each class, so a balanced party is always possible.
        job: j < 4 ? j : Math.floor(rand() * 4),
        level: Math.min(HARDEST, zone.level + Math.floor(rand() * 3)),
        woman: women.has(name),
        delay: rand() * 4,
        stage: j % 3,
      });
    }
    add(zone, 'wild', i % 2 ? 'Red fox' : 'Timber wolf', -23, 18, { pet: i % 2, phase: rand() * 6 });
    const depth = dungeons.find((d) => d.zone === i);
    if (depth) {
      const s = siteOf(i, 'portal');
      add(zone, 'portal', depth.name, s.x - zone.x, s.z - zone.z, { to: depth.id, yaw: 0 });
    }
  }
  // Only one living spirit among 200+ wild encounters. Its species and haunt change by world.
  const haunt = zones[Math.floor(rand() * zones.length)];
  const kind = petKinds.indexOf('Spirit ' + haunt.spirit.toLowerCase());
  add(haunt, 'wild', petKinds[kind], (rand() > 0.5 ? 1 : -1) * (40 + rand() * 30), 26 + rand() * 8, {
    pet: kind,
    phase: 0,
  });
  for (const d of dungeons) {
    add(d, 'portal', 'Way out', 0, 6.3, { to: d.zone });
    d.packs.forEach((pack, k) =>
      pack.forEach(([key, x, z]) =>
        foe(d, key, x, z, d.level + (k > 2 ? 1 : 0), { rank: 'guard', pack: 'd' + d.id + k }),
      ),
    );
    d.bosses.forEach(([key, x, z], k) => foe(d, key, x, z, Math.min(HARDEST, d.level + k), { yaw: 0 }));
  }
  // Two or three from the camp walk the road that leads nowhere in particular, there and back again.
  for (const zone of zones) {
    const [away, along] = [[1, 'z'], [1, 'x'], [-1, 'z'], [-1, 'x'], [-1, 'x'], [1, 'z']][zone.id];
    const path = [38, 45, 52, 59].map((d) => {
      const x = zone.x + away * d,
        z = zone.z + away * d;
      return along === 'x'
        ? { x, z: zone.z + 2.25 * Math.sin(x * 0.1) }
        : { x: zone.x + 2.1 * Math.sin(z * 0.07), z };
    });
    const key = residents[zone.id].camp[0],
      pack = 'patrol' + zone.id;
    let lead = null;
    for (let place = 0; place < (zone.id ? 3 : 2); place++) {
      const e = foe(
        zone, key, path[0].x - zone.x + place, path[0].z - zone.z, zone.level + (place ? 0 : 1),
        { pack, leads: !place }
      );
      lead ??= e;
      e.patrol = { path, lead, place };
    }
  }
  // Tie every quest to the person who gives it and the person who hears how it went.
  for (const q of jobs) {
    const person = (zone) => entities.find((e) => e.kind === 'npc' && e.zone === zone && e.role === q.role);
    q.giver = person(q.zone);
    q.receiver = q.kind === 'visit' ? person(q.to) : q.giver;
    (q.giver.gives ??= []).push(q.id);
    (q.receiver.hears ??= []).push(q.id);
    if (!q.task) q.task = describeTask(q);
  }
  const height = footholds(landscape(seed));
  withinReach(entities, height);
  return { entities, jobs, height, world: openWorld(seed, { gen, heart: heartOf(height) }) };
}
const goodsNames = {
  fish: 'silverfin', meat: 'cuts of fresh meat', cloth: 'bolts of woven cloth', hide: 'raw hides',
  essence: 'motes of restless essence', ore5: 'pieces of glacial ore',
};
function describeTask(q) {
  const place = q.dungeon ? dungeons.find((d) => d.id === q.dungeon).name : zones[q.zone].name;
  const s = q.targets?.map((t) => species[t]);
  if (q.kind === 'kill')
    return q.need === 1
      ? 'Defeat ' + s[0].name + ' in ' + place + '.' + (q.elite ? ' Bring allies.' : '')
      : 'Defeat ' + q.need + ' ' + s.map((x) => x.plural).join(' or ') + ' in ' + place + '.';
  if (q.kind === 'drop')
    return 'Collect ' + q.need + ' ' + q.trophy.toLowerCase() + ' from ' + s[0].plural + ' in ' + place + '.';
  if (q.kind === 'goods') return 'Bring ' + q.need + ' ' + goodsNames[q.goods] + ' to ' + q.giver.name + '.';
  return 'Speak with ' + q.receiver.name + ', Warden of ' + zones[q.to].town + '.';
}
