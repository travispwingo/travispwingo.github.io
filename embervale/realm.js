// All coordinates are in metres. The same seed rebuilds the terrain and encounter sites.
import { gear, slots } from './items.js';
import { talentList } from './abilities.js';
import { species, residents, health } from './bestiary.js';
import { dungeons, dungeonAt, onFloor } from './dungeons.js';
import { questbook } from './questbook.js';
export { gear, slots, dungeons };

export const races = [
  ['Human', '+10 health'],
  ['Wood Elf', '+15 mana'],
  ['Orc', '+3 power'],
  ['Dwarf', '+3 armor'],
];
export const classes = [
  // The last field is the reach of an automatic attack.
  ['Warrior', 'Melee · Defense', 'Cleave', 'Shield wall', 0, 4, 4],
  ['Hunter', 'Ranged · Pets', 'Hawk shot', 'Twin shot', 1, 0, 24],
  ['Mage', 'Ranged · Magic', 'Firebolt', 'Starfall', 2, 5, 24],
  ['Cleric', 'Magic · Healing', 'Sunray', 'Restoration', 3, 6, 22],
];
export const zones = [
  // name, settlement, position, base level, ground, foliage, roof, creature, flower, spirit
  ['Hearthvale', 'Bellwick', 0, 0, 1, 0x85b354, 0x51863a, 0x326190, 'Boar', 'Honeybell', 'Stag'],
  ['Amberwood', 'Ochre Mill', 180, 0, 4, 0xb99b48, 0xd26a27, 0x814630, 'Wolf', 'Flameleaf', 'Fox'],
  ['Mistfen', 'Reedwatch', 360, 0, 7, 0x518e77, 0x2b7767, 0x285464, 'Mireling', 'Star lily', 'Wolf'],
  ['The Ash March', 'Kilnkeep', 360, -180, 10, 0xa06147, 0x773733, 0x53262d, 'Scorpid', 'Ember thorn', 'Fox'],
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
  high: id === 5 ? 20 : level + 2,
}));
export const bounds = { left: -88, right: 448, top: -268, bottom: 88 };
export const clamp = (n, l, h) => Math.min(h, Math.max(l, n));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const inside = ({ x, z }) =>
  Number.isFinite(x) &&
  Number.isFinite(z) &&
  ((x >= bounds.left && x <= bounds.right && z >= bounds.top && z <= bounds.bottom) || onFloor(x, z));
// Dungeons answer with their own record. It shares name, town, level, high, x, z and id (6 and up) with zones.
export const zoneAt = (x, z) =>
  dungeonAt(x) ||
  zones[z < -90 ? 5 - clamp(Math.round(x / 180), 0, 2) : clamp(Math.round(x / 180), 0, 2)];
// Buildings, landmarks and wilderness sites. Terrain, collision and the map all read these lists.
// houses are [x, z, rotation] and towers [x, z, scale], relative to the middle of town.
export const settlements = [
  { houses: [[-11, -11, 0.5], [12, -12, -0.5], [-17, 8, 1.55], [12, 16, -2.5], [-13, 19, 2.96]], towers: [[-19, -14, 1.18], [8, -19, 0.85]] },
  { houses: [[-13, -9.5, 0.9], [11.5, -13.5, -0.4], [-19, 12, 1.3], [-9, 21, 2.9], [14, 19, -2.7]], towers: [[-9.5, -20, 1], [19.5, -15, 0.9]] },
  { houses: [[-10.5, -13, 0.4], [14, -12, -0.8], [-19, 7.5, 1.5], [10, 20, -2.9], [-14, 20.5, 2.6], [-21, -9, 1.2]], towers: [[21, -15.5, 0.8]] },
  { houses: [[-14, -10, 1], [12, -11, -0.6], [-17, 10, 1.7], [13, 17, -2.4]], towers: [[-8.5, -20, 1], [9, -20, 1], [-20, 19, 0.9], [21, 16.5, 0.9]] },
  { houses: [[-12, -12, 0.6], [15, -11, -0.9], [-18, 9, 1.5], [11, 17, -2.6], [-12, 21, 2.9]], towers: [[-21, -8, 1.25], [8, -20, 0.95], [-22, 20, 1]] },
  { houses: [[-11, -12, 0.4], [12, -13, -0.5], [-18, 8, 1.6], [12, 17, -2.5], [-11, 20.5, 3]], towers: [[-20, -13, 1.2], [20.5, -13, 0.85]] },
];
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
// Props that stop a walker inside each kind of site, as [bearing from the way in, distance, radius].
const obstacles = {
  camp: [
    [Math.PI, 11.8, 2.6],
    [2.05, 12, 1.9],
    [-2.05, 12, 1.9],
    [1.15, 12.2, 1.8],
    [0.92, 4.3, 0.9],
  ],
  den: [[Math.PI, 11.2, 3]],
  lair: [[Math.PI, 11.6, 2.1], ...[0.62, 1.34, 2.06, 2.78, 3.5, 4.22, 4.94, 5.66].map((a) => [a, 11, 0.9])],
  // The gate piers and colossi, the braziers, then the standing stones and trees of the avenue. The mound has no
  // circle of its own: travellers walk in straight lines and would catch on it when they come from the north.
  portal: [-1, 1]
    .flatMap((s) => [
      [s * 3.9, -2.6, 1.6],
      [s * 7, -2.4, 1.8],
      [s * 5.2, 3.6, 0.6],
      [s * 6.3, 7.4, 0.6],
      [s * 9, 10.4, 0.8],
    ])
    .map(([x, z, r]) => [Math.atan2(x, z), Math.hypot(x, z), r]),
};
// Circles that stop a walking hero. The renderer adds the trunks of the trees it plants.
export const solids = zones
  .flatMap((zone) => {
    const { houses, towers } = settlements[zone.id];
    return [
      ...houses.map(([x, z]) => [x, z, 3.5]),
      ...towers.map(([x, z, scale]) => [x, z, 2.15 * scale]),
      // The gate, the fire, the ruined pier and old tree that frame the square, then the well, stalls and carts.
      [-4.1, -22, 1.15],
      [4.1, -22, 1.15],
      [3.61, -3, 0.9],
      [-8, 4.6, 1],
      [7.8, 4.3, 0.8],
      [7.6, -9.5, 1.1],
      [10.6, 10.7, 1.4],
      [12.2, -6.2, 1.2],
      [11.9, 1.3, 1.5],
      [-12.3, 11.9, 1],
      [-6.9, -9.2, 0.6],
      [29.4, -4.9, 1.2],
      [29.4, 10.9, 1.2],
    ].map(([x, z, r]) => ({ x: x + zone.x, z: z + zone.z, r }));
  })
  .concat(
    sites.flatMap((s) => {
      // Vyrnath's roost stays open: the wyrm needs the room.
      if (s.kind === 'lair' && s.zone === 5) return [];
      const toward =
        s.kind === 'portal' ? 0 : Math.atan2(zones[s.zone].x - s.x, zones[s.zone].z - s.z);
      return obstacles[s.kind].map(([a, d, r]) => ({
        x: s.x + d * Math.sin(a + toward),
        z: s.z + d * Math.cos(a + toward),
        r,
      }));
    }),
  );
export function random(seed) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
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
export function landscape(seed) {
  const p = (seed % 1024) * 0.014;
  return (x, z) => {
    if (x > 700) return 0;
    const zone = zoneAt(x, z),
      d = dist(zone, { x, z });
    // Camps, dens, lairs and dungeon mouths sit on level clearings, and an avenue climbs evenly to its gate.
    const approach = clamp(avenueDistance(x, z, zone) / 9, 0, 1);
    let clearing = approach * approach * (3 - 2 * approach);
    for (const s of sites)
      if (s.zone === zone.id) {
        const u = clamp((Math.hypot(x - s.x, z - s.z) - s.r * 0.72) / 11, 0, 1);
        clearing *= u * u * (3 - 2 * u);
      }
    const hills =
      Math.sin(x * 0.055 + p) * Math.cos(z * 0.052) * 4.2 +
      Math.sin((x + z) * 0.112 + p) * 1.4 +
      Math.sin(z * 0.175 - x * 0.06) * 0.52;
    const river = Math.hypot(x - zone.x - 25, z - zone.z - 3);
    const ramp = clamp((d - 20) / 45, 0, 1);
    // Flatten the town square, then ease into wheel-worn lanes. The same
    // height field drives the mesh, foot placement and ray-marched clicks.
    const verge = clamp((roadDistance(x, z, zone) - 0.48) / 3.56, 0, 1);
    const road = 1 - verge * verge * (3 - 2 * verge);
    const track = road * clamp((d - 9) / 10, 0, 1) * clamp((river - 9) / 5, 0, 1);
    const knolls = 0.51 * Math.sin(x * 0.234 + p) * Math.sin(z * 0.208 - p) + 0.21 * Math.sin((x + z) * 0.33);
    return (
      (hills * 1.21 + knolls * verge) * clearing * ramp * ramp * (3 - 2 * ramp) * clamp((river - 10) / 8, 0, 1) -
      Math.max(0, 1 - river / 9) * 2.1 -
      track * (0.26 + 0.052 * Math.cos((x + z) * 0.61))
    );
  };
}
export function stats(p) {
  const s = {
    health: 85 + p.level * 20 + (p.race === 0 ? 10 : 0) + (p.job === 0 ? 25 : 0),
    mana: 85 + p.level * 3 + (p.race === 1 ? 15 : 0) + (p.job === 2 ? 30 : 0),
    power: 15 + p.level * 5 + (p.race === 2 ? 3 : 0),
    armor: 2 + p.level * 2 + (p.race === 3 ? 4 : 0) + (p.job === 0 ? 6 + p.level : 0),
    crit: 5,
    haste: 0,
    speed: 0,
  };
  for (const item of p.worn)
    if (item) for (const [stat, n] of Object.entries(gear(item).stats)) s[stat] += n;
  // Warriors and hunters have no use for mana, so theirs hones their power instead.
  if (p.job < 2) {
    s.power += Math.round((s.mana - 85 - p.level * 3 - (p.race === 1 ? 15 : 0)) * 0.12);
    s.mana = 100;
  }
  for (const t of talentList[p.job]) {
    const rank = p.talents?.[t.id];
    if (!rank || !t.stat) continue;
    s[t.stat] = t.mul ? Math.round(s[t.stat] * (1 + t.mul * rank)) : s[t.stat] + t.add * rank;
  }
  s.crit = Math.min(60, s.crit);
  s.haste = Math.min(60, s.haste);
  return s;
}
export const xpFor = (level) => Math.round(110 + level * 62 + level * level * 6);
export const petKinds = ['Timber wolf', 'Red fox', 'Spirit stag', 'Spirit fox', 'Spirit wolf'];
export const mounts = ['Bay courser', 'Snowmane', 'Night runner'];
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
export function createWorld(seed) {
  const rand = random(seed),
    entities = [];
  const jobs = questbook(zones);
  function add(zone, kind, name, x, z, extra = {}) {
    const e = { kind, name, zone: zone.id, id: entities.length, x: x + zone.x, z: z + zone.z, ...extra };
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
      folk = residents[i];
    const local = (kind) => {
      const s = siteOf(i, kind);
      return { x: s.x - zone.x, z: s.z - zone.z, r: s.r };
    };
    const camp = local('camp'),
      den = local('den'),
      lair = local('lair');
    add(zone, 'lake', 'Fishing pond', 25, 3);
    const npc = (name, role, x, z) =>
      add(zone, 'npc', name, x, z, {
        role,
        race: Math.floor(rand() * 4),
        job: Math.floor(rand() * 4),
        woman: women.has(name),
      });
    npc(npcNames[n], 'Warden', -1, -3);
    npc(npcNames[n + 1], 'Herbalist', 10, -5);
    npc(npcNames[n + 2], 'Pathfinder', -37, -24);
    npc(['Brin', 'Osric', 'Hali', 'Asha', 'Iris', 'Snow'][i], 'Flight trainer', -11, 1);
    npc('Reed', 'Fishing trainer', 17, 3);
    npc('Kit', 'Stable master', -10, 9);
    npc('Luna', 'Quartermaster', 8, 9);
    npc(keepers[i], 'Innkeeper', -7, 14.5);
    npc(smiths[i], 'Blacksmith', 9, 2.5);
    npc(captains[i], 'Captain', 3.4, -14.5);
    add(zone, 'shrine', 'Spirit shrine', 1, 13);
    add(zone, 'beacon', 'Ancient beacon', -52 - rand() * 14, -44 - rand() * 18);
    // Keep wandering beasts clear of town, the pond and the organised sites.
    const open = (x, z) =>
      Math.hypot(x, z) > 28 &&
      Math.hypot(x - 25, z - 3) > 15 &&
      Math.hypot(x + 37, z + 24) > 10 &&
      [camp, den, lair].every((s) => Math.hypot(x - s.x, z - s.z) > s.r + 3) &&
      (!(i % 2) || Math.hypot(x + 70, z + 15) > 13);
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
      const far = Math.hypot(x, z) > 58 ? 1 : 0;
      const level = Math.min(20, zone.level + (j < 4 ? 0 : far + Math.floor(rand() * 2)));
      foe(zone, j < 4 ? folk.wild[0] : folk.wild[j % folk.wild.length], x, z, level);
    }
    const ring = (site, count, fn) => {
      for (let j = 0; j < count; j++) {
        const a = (j / count) * Math.PI * 2 + rand() * 0.5,
          r = site.r * (0.5 + 0.42 * rand());
        fn(site.x + Math.cos(a) * r, site.z + Math.sin(a) * r, j);
      }
    };
    const top = Math.min(20, zone.level + 2);
    // Camp sentries pair up, so a careless pull brings two.
    ring(camp, 9, (x, z, j) =>
      foe(zone, folk.camp[j % 3 === 2 ? 1 : 0], x, z, Math.min(20, zone.level + 1 + (j % 2)), {
        pack: 'camp' + i + Math.floor(j / 2),
      }),
    );
    foe(zone, folk.leader, camp.x, camp.z, top + (i < 5 ? 1 : 0));
    ring(den, 6, (x, z, j) => foe(zone, folk.den, x, z, Math.min(20, zone.level + 1 + (j % 2))));
    if (i === 5) {
      foe(zone, folk.rare, den.x, den.z, 20);
      foe(zone, 'vyrnath', lair.x, lair.z, 20);
    } else foe(zone, folk.rare, lair.x, lair.z, top + 1);
    for (let j = 0; j < 22; j++)
      add(
        zone,
        'herb',
        zone.herb,
        j < 5 ? 4 + j * 3 : rand() * 136 - 68,
        j < 5 ? -26 - j * 2 : rand() * 136 - 68,
      );
    for (let j = 0; j < 12; j++) {
      let x, z;
      do {
        x = rand() * 164 - 82;
        z = rand() * 164 - 82;
      } while (!open(x, z));
      add(zone, 'ore', ['Copper', 'Amber iron', 'Bog silver', 'Cinder', 'Violet steel', 'Glacial'][i] + ' vein', x, z);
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
        level: Math.min(20, zone.level + Math.floor(rand() * 3)),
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
    add(d, 'portal', 'Way out', 0, 5, { to: d.zone });
    d.packs.forEach((pack, k) =>
      pack.forEach(([key, x, z]) =>
        foe(d, key, x, z, d.level + (k > 2 ? 1 : 0), { rank: 'guard', pack: 'd' + d.id + k }),
      ),
    );
    d.bosses.forEach(([key, x, z], k) => foe(d, key, x, z, Math.min(20, d.level + k), { yaw: 0 }));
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
  return { entities, jobs, height: landscape(seed) };
}
const goodsNames = { fish: 'silverfin', meat: 'cuts of fresh meat', cloth: 'bolts of woven cloth', hide: 'rugged hides', essence: 'motes of restless essence', ore5: 'pieces of glacial ore' };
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
