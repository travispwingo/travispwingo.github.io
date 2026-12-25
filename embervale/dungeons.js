// Dungeons are spaces of their own on flat ground. They count their metres from 1,000, 1,300 and 1,600 east of the
// first town, where one looks no different from the land that may lie there as well: `space` tells them apart. Rooms are [centre x, centre z, width, depth] in local metres,
// deliberately overlapping by a metre so the union is one continuous floor. The entrance faces the first room.
const barrow = [
  [0, 0, 16, 14], [0, -17, 7, 22], [0, -38, 24, 22], [20, -38, 18, 6], [36, -38, 16, 26],
  [36, -60, 6, 20], [36, -78, 26, 20], [14, -80, 20, 6], [-10, -82, 30, 30],
];
const throne = [
  [0, 0, 18, 16], [0, -20, 8, 26], [0, -44, 30, 24], [-22, -44, 18, 6], [-40, -44, 20, 20],
  [22, -44, 18, 6], [40, -44, 20, 20], [0, -66, 8, 22], [0, -94, 40, 36],
];
const mirror = (rooms) => rooms.map(([x, z, w, d]) => [-x, z, w, d]);
export const dungeons = [
  {
    id: 6, name: 'The Hollow Barrow', town: 'the Hollow Barrow', theme: 'crypt', space: 'h:barrow', zone: 1, like: 1, level: 6, high: 8,
    x: 1000, z: 0, rooms: barrow,
    lore: 'A king was buried here with his whole court. They were not all dead at the time.',
    // [species, x, z]; packs share the same group number and fight together.
    packs: [
      [['skeleton', -2, -17], ['skeleton', 2, -18]],
      [['skeleton', -6, -33], ['boneseer', -7, -37], ['ghoul', 6, -34]],
      [['ghoul', 20, -38], ['ghoul', 23, -37]],
      [['skeleton', 36, -57], ['boneseer', 36, -62]],
      [['skeleton', 28, -74], ['ghoul', 30, -78], ['boneseer', 27, -79]],
      [['skeleton', 14, -80], ['skeleton', 17, -79]],
    ],
    bosses: [['gravewarden', 0, -43], ['mourner', 36, -42], ['hollowking', -14, -86]],
  },
  {
    id: 7, name: 'The Ember Forge', town: 'the Ember Forge', theme: 'forge', space: 'h:forge', zone: 3, like: 3, level: 12, high: 14,
    x: 1300, z: 0, rooms: mirror(barrow),
    lore: 'The first smiths struck a bargain with the fire under the mountain. The fire kept its half.',
    packs: [
      [['smith', -2, -17], ['slagling', 2, -19]],
      [['forgeguard', 6, -34], ['smith', 7, -38], ['slagling', -6, -33]],
      [['slagling', -20, -38], ['slagling', -23, -37], ['slagling', -22, -39]],
      [['forgeguard', -36, -58], ['smith', -36, -63]],
      [['smith', -28, -74], ['smith', -30, -78], ['forgeguard', -27, -80]],
      [['slagling', -14, -80], ['forgeguard', -17, -80]],
    ],
    bosses: [['bellowsmaster', 0, -43], ['slagheart', -36, -42], ['forgelord', 14, -86]],
  },
  {
    id: 8, name: 'The Unlit Hall', town: 'the Unlit Hall', theme: 'ice', space: 'h:throne', zone: 5, like: 5, level: 18, high: 20,
    x: 1600, z: 0, rooms: throne,
    lore: 'Under Frostcrown a king stands at a cold hearth and waits for the last fire of the world to go out.',
    packs: [
      [['frozen', -2, -18], ['frozen', 2, -20], ['icecaller', 0, -24]],
      [['frozen', -7, -38], ['icecaller', -8, -46]],
      [['frozen', 7, -38], ['frozen', 8, -46]],
      [['frozen', -22, -44], ['icecaller', -26, -44]],
      [['frozen', 22, -44], ['icecaller', 26, -44]],
      [['frozen', -1, -62], ['frozen', 1, -66], ['icecaller', 0, -70]],
    ],
    bosses: [['gatekeeper', -42, -44], ['aurora', 42, -44], ['paleking', 0, -100]],
  },
];
// The hall a place lies in, or null. As long as there is no land around the six regions, everything far in the east is
// one. Afterwards it depends on where the hero is, and openland.js says so: one page has one hero.
let hall;
export const enterHall = (d) => void (hall = d);
export const dungeonAt = (x) => {
  if (!(x > 700)) return null;
  return hall === undefined ? dungeons[x < 1150 ? 0 : x < 1450 ? 1 : 2] : hall;
};
export const hallOf = (space) => dungeons.find((d) => d.space === space) ?? null;
const covered = (d, x, z) =>
  d.rooms.some(([cx, cz, w, h]) => Math.abs(x - d.x - cx) <= w / 2 && Math.abs(z - d.z - cz) <= h / 2);
// A body half a metre wide fits when all four corners rest on some room's floor.
export function onFloor(x, z, r = 0.55) {
  const d = dungeonAt(x);
  return (
    !!d &&
    covered(d, x - r, z - r) &&
    covered(d, x + r, z - r) &&
    covered(d, x - r, z + r) &&
    covered(d, x + r, z + r)
  );
}
// The straight line between two places in a dungeon runs over its floor all the way.
// The open country has its own rules in sight.js.
export function sightline(a, b) {
  const steps = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z));
  for (let i = 1; i < steps; i++) {
    const u = i / steps;
    if (!onFloor(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u, 0.05)) return false;
  }
  return true;
}
// The next place on the way from one room to another: the middle of the door out of his own, or `b` itself as soon
// as nothing lies between. Two rooms share a door where their floors overlap.
export function doorway(a, b) {
  const d = dungeonAt(a.x);
  if (!d || sightline(a, b)) return b;
  const holding = (at) =>
      d.rooms.filter(([x, z, w, h]) => Math.abs(at.x - d.x - x) <= w / 2 && Math.abs(at.z - d.z - z) <= h / 2),
    // From the goal back to him, so that the first room of his to be reached knows its door.
    after = new Map(holding(b).map((room) => [room, null])),
    mine = holding(a);
  for (const room of after.keys()) {
    if (mine.includes(room)) return after.get(room) ?? b;
    const [x, z, w, h] = room;
    for (const next of d.rooms) {
      const [u, v, m, n] = next,
        [left, right] = [Math.max(x - w / 2, u - m / 2), Math.min(x + w / 2, u + m / 2)],
        [top, foot] = [Math.max(z - h / 2, v - n / 2), Math.min(z + h / 2, v + n / 2)];
      if (after.has(next) || right - left < 0.5 || foot - top < 0.5) continue;
      after.set(next, { x: d.x + (left + right) / 2, z: d.z + (top + foot) / 2 });
    }
  }
  return b;
}
