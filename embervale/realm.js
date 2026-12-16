// All coordinates are in metres. The same seed rebuilds the terrain and encounter sites.
export const races = [
  ['Human', '+10 health'],
  ['Wood Elf', '+15 mana'],
  ['Orc', '+3 power'],
  ['Dwarf', '+3 armor'],
];
export const classes = [
  ['Warrior', 'Melee · Defense', 'Cleave', 'Shield wall', 0, 4, 4],
  ['Hunter', 'Ranged · Pets', 'Hawk shot', 'Twin shot', 1, 0, 19],
  ['Mage', 'Ranged · Magic', 'Firebolt', 'Starfall', 2, 5, 18],
  ['Cleric', 'Magic · Healing', 'Sunray', 'Restoration', 3, 6, 15],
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
  x >= bounds.left &&
  x <= bounds.right &&
  z >= bounds.top &&
  z <= bounds.bottom;
export const zoneAt = (x, z) =>
  zones[z < -90 ? 5 - clamp(Math.round(x / 180), 0, 2) : clamp(Math.round(x / 180), 0, 2)];
export function random(seed) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
export function roadDistance(x, z, zone = zoneAt(x, z)) {
  return Math.min(
    Math.abs(x - zone.x - 2.1 * Math.sin(z * 0.07)),
    Math.abs(z - zone.z - 2.25 * Math.sin(x * 0.1)),
  );
}
export function landscape(seed) {
  const p = (seed % 1024) * 0.014;
  return (x, z) => {
    const zone = zoneAt(x, z),
      d = dist(zone, { x, z });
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
      (hills * 1.21 + knolls * verge) * ramp * ramp * (3 - 2 * ramp) * clamp((river - 10) / 8, 0, 1) -
      Math.max(0, 1 - river / 9) * 2.1 -
      track * (0.26 + 0.052 * Math.cos((x + z) * 0.61))
    );
  };
}
export const slots = ['Armor', 'Boots', 'Charm', 'Crown'];
export function gear(id) {
  const slot = id % 4,
    tier = 1 + Math.floor(id / 4),
    rank = Math.floor((tier - 1) / 3);
  const name =
    ['Copper', 'Verdant', 'Runed', 'Cinder', 'Astral', 'Glacial', 'Royal'][rank] + ' ' + slots[slot];
  const stat = ['armor', 'health', 'power', 'mana'][slot];
  const bonus = tier * [1, 7, 2, 6][slot];
  return { id, slot, tier, name, stat, bonus, icon: [14, 12, 11, 3][slot] };
}
export function stats(p) {
  const s = {
    health: 85 + p.level * 20 + (p.race === 0 ? 10 : 0) + (p.job === 0 ? 25 : 0),
    mana: 85 + (p.race === 1 ? 15 : 0) + (p.job === 2 ? 30 : 0),
    power: 15 + p.level * 5 + (p.race === 2 ? 3 : 0),
    armor: 2 + p.level + (p.race === 3 ? 3 : 0) + (p.job === 0 ? 3 : 0),
  };
  for (const id of p.worn)
    if (id !== null) {
      const g = gear(id);
      s[g.stat] += g.bonus;
    }
  return s;
}
export const xpFor = (level) => 90 + level * 22;
export const petKinds = ['Timber wolf', 'Red fox', 'Spirit stag', 'Spirit fox', 'Spirit wolf'];
export const mounts = ['Bay courser', 'Snowmane', 'Night runner'];
export const quests = [
  [
    'Teeth in the grass',
    'A howl at dusk',
    'Ripples in the reeds',
    'Danger in the ash',
    'Restless shadows',
    'Giants at the pass',
  ],
  [
    'A brewer’s favor',
    'Autumn gold',
    'The healer’s garden',
    'Roots of fire',
    'Petals at midnight',
    'A final bloom',
  ],
  [
    'The old beacon',
    'Amber in the dark',
    'Marsh light',
    'Keeper of embers',
    'The violet flame',
    'The last watch',
  ],
];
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
export function createWorld(seed) {
  const rand = random(seed),
    entities = [],
    jobs = [];
  function add(zone, kind, name, x, z, extra = {}) {
    const e = { kind, name, zone: zone.id, id: entities.length, x: x + zone.x, z: z + zone.z, ...extra };
    e.home = { x: e.x, z: e.z };
    entities.push(e);
    return e;
  }
  for (const zone of zones) {
    const i = zone.id,
      n = i * 3;
    add(zone, 'lake', 'Fishing pond', 25, 3);
    const npc = (name, role, x, z) =>
      add(zone, 'npc', name, x, z, { role, race: Math.floor(rand() * 4), job: Math.floor(rand() * 4) });
    const leader = npc(npcNames[n], 'Warden', -1, -3);
    const herbalist = npc(npcNames[n + 1], 'Herbalist', 10, -5);
    const scout = npc(npcNames[n + 2], 'Pathfinder', -37, -24);
    npc(['Brin', 'Osric', 'Hali', 'Asha', 'Iris', 'Snow'][i], 'Flight trainer', -11, 1);
    npc('Reed', 'Fishing trainer', 17, 3);
    npc('Kit', 'Stable master', -10, 9);
    npc('Luna', 'Quartermaster', 8, 9);
    add(zone, 'shrine', 'Spirit shrine', 1, 13);
    add(zone, 'beacon', 'Ancient beacon', -52 - rand() * 16, -40 - rand() * 20);
    for (const [k, giver] of [leader, herbalist, scout].entries()) {
      const job = {
        id: n + k,
        name: quests[k][i],
        zone: i,
        giver,
        kind: ['enemy', 'herb', 'beacon'][k],
        need: [3, 4, 1][k],
        xp: [135, 105, 165][k] + zone.level * 22,
        coin: 9 + i * 2,
        gear: 4 * (zone.level - 1) + [2, 0, 3][k],
      };
      job.task = [
        'Defeat 3 ' + zone.beast.toLowerCase() + 's outside ' + zone.town + '.',
        'Gather 4 ' + zone.herb + ' plants in ' + zone.name + '.',
        'Relight the ancient beacon northwest of my camp.',
      ][k];
      giver.quest = job.id;
      jobs.push(job);
    }
    for (let j = 0; j < 34; j++) {
      let x, z;
      do {
        x = rand() * 154 - 77;
        z = rand() * 154 - 77;
      } while (Math.hypot(x, z) < 28 || Math.hypot(x - 25, z - 3) < 15);
      if (j < 3) {
        x = -5 + j * 6;
        z = -26 - i - j * 3;
      }
      const level = zone.level + (j < 4 ? 0 : Math.floor(rand() * (i === 5 ? 5 : 3)));
      const max = 32 + level * 16;
      add(zone, 'enemy', zone.beast, x, z, { max, hp: max, level, cool: 0, phase: rand() * 6 });
    }
    for (let j = 0; j < 22; j++)
      add(
        zone,
        'herb',
        zone.herb,
        j < 5 ? 4 + j * 3 : rand() * 136 - 68,
        j < 5 ? -15 - j * 2 : rand() * 136 - 68,
      );
    for (let j = 0; j < 3; j++) {
      const x = rand() * 140 - 70,
        z = rand() * 120 - 60;
      add(zone, 'chest', 'Lost strongbox', x, Math.hypot(x, z) < 25 ? z + 38 : z, { key: i * 3 + j });
    }
    for (let j = 0; j < 9; j++) {
      const nick =
        ['Juniper', 'Candlewick', 'Nightjar', 'Drifthorn', 'Yarrow', 'Grub', 'Briar', 'Windleaf', 'Goldwing'][
          j
        ] + ['', 'Dawn', 'kin', 'bane', 'star', 'Ice'][i];
      // Leave an open sightline to the warden on arrival.
      const lane = rand() * 22 - 11;
      const offset = Math.abs(lane) < 3 ? (lane < 0 ? -4 : 4) + lane : lane;
      add(zone, 'player', nick, offset, rand() * 15 - 7, {
        race: Math.floor(rand() * 4),
        job: Math.floor(rand() * 4),
        level: zone.level + Math.floor(rand() * 3),
        delay: rand() * 4,
        stage: j % 3,
      });
    }
    add(zone, 'wild', i % 2 ? 'Red fox' : 'Timber wolf', -23, 18, { pet: i % 2, phase: rand() * 6 });
  }
  // Only one living spirit among 200+ wild encounters. Its species and haunt change by world.
  const haunt = zones[Math.floor(rand() * zones.length)];
  const kind = petKinds.indexOf('Spirit ' + haunt.spirit.toLowerCase());
  add(haunt, 'wild', petKinds[kind], (rand() > 0.5 ? 1 : -1) * (40 + rand() * 30), 26 + rand() * 40, {
    pet: kind,
    phase: 0,
  });
  return { entities, jobs, height: landscape(seed) };
}
