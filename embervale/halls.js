// Dungeon interiors. Rooms come from dungeons.js. A hall's walls stand back from its walkable floor, leaving
// a ledge or a lava channel for furniture, and passages join them through carved arches.
// Every surface faces inward only, so a camera outside the walls still sees the hero.
import * as T from './lib/three.module.min.js';
import { dungeons } from './dungeons.js';
import { surfaces, paint, daub, dye, mood } from './stonework.js';
import { Mason, build, kindle } from './vaults.js';
import { themes, chandelier, icicles, fire } from './furnishings.js';

const brass = daub(0xc98f35, 0.6);
const looks = {
  crypt: {
    wall: paint.castle,
    floor: paint.slab,
    trim: paint.carved,
    metal: brass,
    inlay: dye(paint.gilt, 0xffcf7a),
    star: daub(0xc98f35),
    ledge: paint.carved,
    // Light with no visible source: from above, from below, and how high it reaches.
    above: [0.27, 0.29, 0.66],
    below: [0.15, 0.12, 0.34],
    reach: 13,
    sheen: 0x8fa2ff,
    void: 0x0b0c1d,
    mote: 0x57f0da,
  },
  forge: {
    wall: paint.basalt,
    floor: paint.basaltSlab,
    trim: daub(0x584850),
    metal: brass,
    inlay: dye(paint.gilt, 0xffc9a0),
    star: { ...paint.lava, gloss: 0.03 },
    ledge: daub(0x4c4552, 0.3),
    above: [0.24, 0.21, 0.42],
    below: [0.32, 0.1, 0.09],
    reach: 15,
    sheen: 0xffa06a,
    void: 0x180b10,
    mote: 0xff8a2e,
  },
  ice: {
    wall: paint.ice,
    floor: paint.iceSlab,
    trim: { ...paint.ice, tint: 0xc3dcff, metres: 2.8 },
    metal: dye(paint.steel, 0xaedaff),
    inlay: dye(paint.gilt, 0xbfe6ff),
    star: daub(0x8fd6ff),
    ledge: daub(0xb9dcf6, 0.1),
    above: [0.13, 0.19, 0.5],
    below: [0.14, 0.09, 0.38],
    reach: 17,
    sheen: 0x86d4ff,
    void: 0x0b1b3c,
    mote: 0xe4fbff,
  },
};
// A pointed arch from the crown (0) out to its spring line (1).
const bend = 1.25,
  arc = (1 + bend * bend) / 2;
const pointed = (t) => Math.sqrt(Math.max(0, arc * arc - (Math.min(1, Math.abs(t)) - 1 + arc) ** 2)) / bend;
const farthest = Math.acos((arc - 1) / arc);
// Evenly spaced steps along the curve, from the left spring (0) over the crown to the right (1).
function vault(u, half, spring, rise) {
  const side = u < 0.5 ? -1 : 1,
    a = Math.min(1, Math.abs(u < 0.5 ? u : 1 - u) * 2) * farthest;
  return [side * half * (1 - arc + arc * Math.cos(a)), spring + (rise * arc * Math.sin(a)) / bend];
}
// The vault's surface at a step, as a point and its inward normal.
function crown(u, half, spring, rise) {
  const [x0, y0] = vault(u - 0.01, half, spring, rise),
    [x1, y1] = vault(u + 0.01, half, spring, rise);
  return [
    [...vault(u, half, spring, rise), 0],
    [y1 - y0, x0 - x1, 0],
  ];
}
const passageSpring = 2.75;
const passageRise = (half) => half * 0.4 + 1.25;

// Split a dungeon into halls and the passages between them, and find where they meet.
function survey(d) {
  const rects = d.rooms.map(([x, z, w, h]) => ({
    x,
    z,
    w,
    h,
    x0: x - w / 2,
    x1: x + w / 2,
    z0: z - h / 2,
    z1: z + h / 2,
  }));
  const halls = rects.filter((r) => Math.min(r.w, r.h) > 8),
    passages = rects.filter((r) => Math.min(r.w, r.h) <= 8);
  halls.forEach((hall, i) => {
    hall.doors = { n: [], s: [], e: [], w: [] };
    hall.grand = i === halls.length - 1;
    for (const p of passages) {
      if (p.x0 > hall.x1 || p.x1 < hall.x0 || p.z0 > hall.z1 || p.z1 < hall.z0) continue;
      const upright = p.h > p.w,
        side = upright ? (p.z < hall.z ? 'n' : 's') : p.x < hall.x ? 'w' : 'e';
      hall.doors[side].push({ at: upright ? p.x - hall.x : p.z - hall.z, half: Math.min(p.w, p.h) / 2 });
      // Named after the wall of the hall that the passage pierces.
      (p.ends ??= {})[side] = hall;
    }
    const used = Object.keys(hall.doors).filter((s) => hall.doors[s].length);
    const opposite = { n: 's', s: 'n', e: 'w', w: 'e' };
    // A hall with one way in is composed around whatever faces that door.
    hall.focus = used.length === 1 ? opposite[used[0]] : null;
    hall.along = hall.focus
      ? hall.focus === 'n' || hall.focus === 's'
        ? 'z'
        : 'x'
      : hall.w > hall.h
        ? 'x'
        : 'z';
    hall.deep = { n: 2.3, s: 2.3, e: 2.3, w: 2.3 };
    if (hall.grand) {
      hall.deep = { n: 3.2, s: 3.2, e: 3.2, w: 3.2 };
      hall.deep[hall.focus] = 8.5;
    }
    const m = hall.deep;
    Object.assign(hall, {
      wx0: hall.x0 - m.w,
      wx1: hall.x1 + m.e,
      wz0: hall.z0 - m.n,
      wz1: hall.z1 + m.s,
    });
    hall.spring = hall.grand ? 9 : Math.max(hall.w, hall.h) > 19 ? 7.2 : 6.2;
    hall.half = (hall.along === 'z' ? hall.wx1 - hall.wx0 : hall.wz1 - hall.wz0) / 2;
    hall.rise = Math.min(hall.grand ? 10.5 : 7, hall.half * 0.62);
  });
  return { halls, passages };
}
// The four walls of a hall. Each has its own frame: x along the wall, +Z into the room.
function walls(hall) {
  const cx = (hall.wx0 + hall.wx1) / 2,
    cz = (hall.wz0 + hall.wz1) / 2;
  const list = {
    n: { x: cx, z: hall.wz0, turn: 0, length: hall.wx1 - hall.wx0, flip: 1, shift: hall.x - cx },
    s: { x: cx, z: hall.wz1, turn: Math.PI, length: hall.wx1 - hall.wx0, flip: -1, shift: hall.x - cx },
    w: { x: hall.wx0, z: cz, turn: Math.PI / 2, length: hall.wz1 - hall.wz0, flip: -1, shift: hall.z - cz },
    e: { x: hall.wx1, z: cz, turn: -Math.PI / 2, length: hall.wz1 - hall.wz0, flip: 1, shift: hall.z - cz },
  };
  return Object.entries(list).map(([side, w]) => ({
    ...w,
    side,
    deep: hall.deep[side],
    gable: (side === 'n' || side === 's') === (hall.along === 'z'),
    doors: hall.doors[side].map((o) => ({ at: (o.at + w.shift) * w.flip, half: o.half })),
  }));
}
const outside = ([x0, x1, z0, z1], x, z) =>
  Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
const spans = (from, to, step) => {
  const n = Math.max(1, Math.ceil((to - from) / step - 0.01));
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
};
function floor(m, x0, x1, z0, z1, material, step = 0.5) {
  m.sheet(
    Math.ceil((x1 - x0) / step),
    Math.ceil((z1 - z0) / step),
    material,
    (u, v) => [x0 + (x1 - x0) * u, 0, z1 + (z0 - z1) * v],
    {
      uv: (u, v, p) => [p[0] / material.metres, p[2] / material.metres],
      // Broad stains and worn paths break up the repeating stones.
      tone: (u, v, [x, , z]) =>
        0.9 +
        0.17 * Math.sin(x * 0.61 + 1.7 * Math.sin(z * 0.37)) +
        0.15 * Math.sin(z * 0.83 + x * 0.29) * Math.sin(x * 0.47),
    },
  );
}
function medallion(m, look, x, z, r, theme) {
  const inlay = { ...look.inlay, gloss: 0 };
  const ring = (inner, outer, height, wraps) =>
    m.sheet(
      48,
      1,
      inlay,
      (u, v) => {
        const a = u * Math.PI * 2,
          d = outer + (inner - outer) * v;
        return [x + Math.sin(a) * d, height, z + Math.cos(a) * d];
      },
      { uv: (u, v) => [u * wraps, v], shine: theme === 'forge' ? 1.5 : 0.85 },
    );
  ring(r - 0.62, r, 0.02, Math.round(r * 1.4));
  ring(r * 0.6, r * 0.6 + 0.3, 0.02, Math.round(r * 1.7));
  // A compass star, each point split into a lit and a shaded facet.
  for (let i = 0; i < 16; i++) {
    const a = (Math.floor(i / 2) * Math.PI) / 4,
      b = a + (i % 2 ? -1 : 1) * 0.393,
      reach = r * (Math.floor(i / 2) % 2 ? 0.34 : 0.54),
      waist = r * 0.13;
    const tip = [x + Math.sin(a) * reach, 0.024, z + Math.cos(a) * reach],
      side = [x + Math.sin(b) * waist, 0.024, z + Math.cos(b) * waist],
      middle = [x, 0.024, z];
    m.facet(i % 2 ? [middle, side, tip] : [middle, tip, side], look.star, i % 2 ? 1.1 : 0.55, {
      shine: i % 2 ? 1 : 0.7,
    });
  }
}
function doorway(m, look, door, wallZ = 0) {
  const { at, half } = door,
    rise = passageRise(half);
  m.at(at, 0, wallZ, 0, 1, () => {
    const n = 14;
    let last = vault(0, half + 0.34, passageSpring, rise + 0.34);
    let edge = vault(0, half + 0.78, passageSpring, rise + 0.8);
    for (let i = 1; i <= n; i++) {
      const next = vault(i / n, half + 0.34, passageSpring, rise + 0.34),
        rim = vault(i / n, half + 0.78, passageSpring, rise + 0.8);
      m.bar([...last, 0.12], [...next, 0.12], 0.85, look.trim, {
        deep: 0.62,
        bevel: 0.09,
        tone: i % 2 ? 0.95 : 1.15,
      });
      m.bar([...edge, 0.1], [...rim, 0.1], 0.72, look.metal, { deep: 0.17, bevel: 0.03 });
      last = next;
      edge = rim;
    }
    m.block(0, passageSpring + rise - 0.1, 0.18, 0.95, 1.35, 0.9, look.trim, { bevel: 0.13 });
    m.block(0, passageSpring + rise + 0.12, 0.62, 0.62, 0.86, 0.12, dye(paint.relief, look.metal.tint), {
      fit: true,
      tone: 1.2,
    });
    for (const s of [-1, 1]) {
      m.block(s * (half + 0.42), 0, 0.2, 1.15, 0.62, 1.15, look.trim, { bevel: 0.1 });
      m.block(s * (half + 0.42), 0.62, 0.14, 0.82, passageSpring - 1, 0.8, look.trim, { bevel: 0.08 });
      m.block(s * (half + 0.42), passageSpring - 0.42, 0.18, 1.08, 0.2, 1.05, look.metal, { bevel: 0.04 });
      m.block(s * (half + 0.42), passageSpring - 0.22, 0.18, 1.16, 0.34, 1.12, look.trim, { bevel: 0.08 });
    }
  });
}
// A pier engaged with the wall, from the ledge up to the spring of the vault.
function pier(m, look, x, tall, foot, size) {
  m.at(x, 0, 0, 0, 1, () => {
    m.block(0, foot - 0.6, 0.42, 1.55 * size, 1.05, 1.3 * size, look.trim, { bevel: 0.1 });
    m.block(0, foot + 0.45, 0.4, 1.3 * size, 0.26, 1.1 * size, look.trim, { bevel: 0.09 });
    m.at(0, 0, 0.34, 0, 1, () => {
      m.lathe(
        [
          [0.52 * size, foot + 0.7],
          [0.46 * size, foot + 0.95],
          [0.44 * size, tall - 1.1],
          [0.5 * size, tall - 0.95],
        ],
        8,
        look.trim,
        { from: -Math.PI / 2, sweep: Math.PI },
      );
      for (const y of [foot + 0.92, tall - 1.1])
        m.lathe(
          [
            [0.48 * size, y - 0.08],
            [0.55 * size, y],
            [0.48 * size, y + 0.1],
          ],
          8,
          look.metal,
          { from: -Math.PI / 2, sweep: Math.PI },
        );
    });
    m.block(0, tall - 0.95, 0.4, 1.15 * size, 0.34, 1 * size, look.trim, { bevel: 0.1 });
    m.block(0, tall - 0.63, 0.44, 1.45 * size, 0.36, 1.25 * size, look.trim, { bevel: 0.1, tone: 1.1 });
    m.block(0, tall - 0.3, 0.44, 1.6 * size, 0.16, 1.4 * size, look.metal, { bevel: 0.04 });
  });
}
// The strip between a wall and the fighting floor, broken wherever a passage crosses it.
function ledge(m, hall, { length, doors, deep, side, shift, flip }, look, moat) {
  const inner = side === 'n' || side === 's' ? hall.w : hall.h,
    off = shift * flip;
  const edges = [
    off - inner / 2,
    ...doors.flatMap((o) => [o.at - o.half, o.at + o.half]),
    off + inner / 2,
  ].sort((a, b) => a - b);
  for (let k = 1; k < edges.length; k++) {
    const a = edges[k - 1],
      b = edges[k];
    if (doors.some((o) => Math.abs(a + b - o.at * 2) < 0.1)) {
      m.sheet(
        Math.ceil((b - a) / 0.6),
        Math.ceil(deep / 0.6),
        look.floor,
        (u, v) => [a + (b - a) * u, 0, deep * (1 - v)],
        {
          uv: (u, v, p) => [p[0] / look.floor.metres, p[2] / look.floor.metres],
        },
      );
      m.block((a + b) / 2, -0.38, deep - 0.05, b - a, 0.4, 0.66, look.trim, { bevel: 0.02 });
      for (const [x, s] of [
        [a, -1],
        [b, 1],
      ])
        m.block(x + s * 0.2, moat ? -0.7 : -0.1, deep / 2, 0.42, moat ? 0.9 : 0.54, deep, look.ledge, {
          bevel: 0.05,
        });
      continue;
    }
    for (const [i, x] of spans(a, b, 1.7).entries())
      if (i) {
        const wide = (b - a) / (spans(a, b, 1.7).length - 1);
        m.block(
          x - wide / 2,
          moat ? -0.7 : -0.1,
          deep - 0.24,
          wide - 0.02,
          moat ? 0.88 : 0.52,
          0.5,
          look.ledge,
          { bevel: 0.07, tone: 0.94 + (i % 3) * 0.07 },
        );
      }
  }
  // North and south strips own the corners.
  const reach = side === 'n' || side === 's' ? length / 2 : inner / 2,
    middle = side === 'n' || side === 's' ? 0 : off;
  const strips = [
    middle - reach,
    ...doors.flatMap((o) => [o.at - o.half, o.at + o.half]),
    middle + reach,
  ].sort((a, b) => a - b);
  for (let k = 1; k < strips.length; k++) {
    const a = strips[k - 1],
      b = strips[k];
    if (doors.some((o) => Math.abs(a + b - o.at * 2) < 0.1)) continue;
    const material = moat ? { ...paint.lava, gloss: 0.018 } : { ...look.floor };
    m.sheet(
      Math.ceil((b - a) / 0.8),
      Math.ceil(deep / 0.7),
      material,
      (u, v) => [a + (b - a) * u, moat ? -0.03 : 0.35, deep * (1 - v)],
      {
        uv: (u, v, p) => [p[0] / material.metres, p[2] / material.metres],
        shine: moat ? 1 : 0,
      },
    );
    if (moat)
      for (const x of spans(a, b, 5).slice(1))
        m.lamp(x - (b - a) / (spans(a, b, 5).length - 1) / 2, 0.45, deep * 0.6, fire, {
          power: 7,
          range: 10,
          bloom: 1.9,
          energy: 0.2,
          haze: 0.05,
          sparks: 1,
        });
  }
}
function wall(m, hall, w, theme, look, moat, count) {
  const { length, doors, deep, gable, side } = w,
    size = hall.grand ? 1.35 : 1;
  const top = (x) => hall.spring + (gable ? hall.rise * pointed(x / hall.half) : 0);
  const from = -length / 2,
    marks = [from, ...doors.flatMap((o) => [o.at - o.half, o.at + o.half]), length / 2].sort((a, b) => a - b);
  for (let k = 1; k < marks.length; k++) {
    const door = doors.find((o) => Math.abs(marks[k] + marks[k - 1] - o.at * 2) < 0.1);
    const xs = spans(marks[k - 1], marks[k], door ? 0.5 : 1);
    for (let i = 1; i < xs.length; i++) {
      const a = xs[i - 1],
        b = xs[i];
      const low = (x) =>
        door ? passageSpring + passageRise(door.half) * pointed((x - door.at) / door.half) : -0.7;
      const steps = Math.ceil((Math.max(top(a), top(b)) - Math.min(low(a), low(b))) / 1.1);
      m.sheet(
        1,
        steps,
        look.wall,
        (u, v) => {
          const x = a + (b - a) * u;
          return [x, low(x) + (top(x) - low(x)) * v, 0];
        },
        { uv: (u, v, p) => [(p[0] + side.charCodeAt(0)) / look.wall.metres, -p[1] / look.wall.metres] },
      );
    }
  }
  for (const door of doors) doorway(m, look, door);
  m.against(null, null, () => ledge(m, hall, w, look, moat));
  // Piers flank each door and share the remaining wall evenly.
  const flank = doors.flatMap((o) => [o.at - o.half - 1.65, o.at + o.half + 1.65]);
  const regular = spans(from + 0.5, length / 2 - 0.5, hall.grand ? 6.6 : 5.4);
  const piers = [...regular.filter((x) => doors.every((o) => Math.abs(x - o.at) > o.half + 3.6)), ...flank]
    .filter((x) => Math.abs(x) < length / 2)
    .sort((a, b) => a - b);
  const throne = hall.grand && side === hall.focus;
  const foot = moat ? 0.15 : 0.35;
  for (const x of piers)
    if (!throne || Math.abs(x) > length / 2 - 1) pier(m, look, x, hall.spring, foot, size);
  // Mouldings tie the piers together.
  const course = (y, tall, out, material, tone = 1) => {
    for (let k = 1; k < marks.length; k++) {
      const door = doors.find((o) => Math.abs(marks[k] + marks[k - 1] - o.at * 2) < 0.1);
      if (door && y < passageSpring + passageRise(door.half) + 1.2) continue;
      const xs = spans(marks[k - 1], marks[k], 2.6);
      for (let i = 1; i < xs.length; i++)
        m.block((xs[i] + xs[i - 1]) / 2, y, out / 2, xs[i] - xs[i - 1] - 0.015, tall, out, material, {
          bevel: 0.05,
          tone,
        });
    }
  };
  course(foot, 0.5, 0.3, look.trim);
  course(hall.spring - 0.42, 0.3, 0.42, look.trim, 1.1);
  course(hall.spring - 0.56, 0.13, 0.36, look.metal);
  if (throne) return themes[theme].throne(m, { deep, wide: length, tall: hall.spring });
  for (let i = 1; i < piers.length; i++) {
    const a = piers[i - 1],
      b = piers[i],
      x = (a + b) / 2,
      width = b - a;
    if (width < 2.6 || doors.some((o) => Math.abs(x - o.at) < o.half)) continue;
    m.at(x, 0, 0, 0, 1, () =>
      themes[theme].bay(m, {
        width: width - 0.9 * size,
        tall: hall.spring - 0.5,
        n: count.n++,
        deep,
        grand: hall.grand,
        moat,
      }),
    );
  }
}
function ceiling(m, hall, theme, look) {
  const cx = (hall.wx0 + hall.wx1) / 2,
    cz = (hall.wz0 + hall.wz1) / 2,
    upright = hall.along === 'z';
  const long = (upright ? hall.wz1 - hall.wz0 : hall.wx1 - hall.wx0) / 2;
  const { half, spring, rise } = hall,
    size = hall.grand ? 1.35 : 1;
  m.at(cx, 0, cz, upright ? 0 : Math.PI / 2, 1, () => {
    m.sheet(16, Math.ceil(long), look.wall, (u, v) => [...vault(u, half, spring, rise), (v * 2 - 1) * long], {
      uv: (u, v, p) => [p[2] / look.wall.metres, (-u * (half * 1.5 + rise)) / look.wall.metres],
    });
    const stations = spans(-long + 0.5, long - 0.5, hall.grand ? 6.6 : 5.4);
    for (const z of stations) {
      let last = vault(0, half - 0.3, spring, rise - 0.3);
      for (let i = 1; i <= 14; i++) {
        const next = vault(i / 14, half - 0.3, spring, rise - 0.3);
        m.against(...crown((i - 0.5) / 14, half, spring, rise), () =>
          m.bar([...last, z], [...next, z], 0.62 * size, look.trim, {
            deep: 0.85 * size,
            bevel: 0.1,
            tone: i % 2 ? 0.95 : 1.12,
          }),
        );
        last = next;
      }
      m.against([0, spring + rise, 0], [0, -1, 0], () =>
        m.at(0, spring + rise - 0.75, z, 0, size, () =>
          m.lathe(
            [
              [0.02, -0.55],
              [0.3, -0.2],
              [0.55, 0],
              [0.62, 0.35],
              [0.4, 0.6],
            ],
            8,
            look.metal,
          ),
        ),
      );
    }
    for (const u of [0.25, 0.5, 0.75]) {
      const [x, y] = vault(u, half - 0.2, spring, rise - 0.2);
      m.against(...crown(u, half, spring, rise), () => {
        for (let i = 1; i < stations.length; i++)
          m.bar([x, y, stations[i - 1]], [x, y, stations[i]], 0.4 * size, look.trim, { deep: 0.4 * size });
      });
    }
    m.against([0, spring + rise * 0.7, 0], [0, -1, 0], () => {
      // A boss hall hangs its lights off the centre line, clear of the view to the throne.
      if (hall.grand)
        for (const s of [-1, 1])
          for (const k of [-0.42, 0.3])
            chandelier(m, theme, s * half * 0.56, spring - 0.6, k * long, spring + rise * 0.72, 1.5);
      else chandelier(m, theme, 0, spring - 0.9, 0, spring + rise - 1, 1.1);
    });
    if (theme === 'ice') {
      for (const s of [-1, 1]) {
        const from = -long * 0.86,
          to = long * 0.86;
        m.veil(
          [
            [s * half * 0.42, spring - 0.8, from],
            [s * half * 0.5, spring - 0.8, to],
            [s * half * 0.22, spring + rise * 0.9, to],
            [s * half * 0.16, spring + rise * 0.9, from],
          ],
          s > 0 ? 0x35f0c4 : 0x6f8dff,
          hall.grand ? 0.75 : 0.5,
          3,
        );
      }
      m.lamp(half * 0.4, spring + rise * 0.4, 0, 0x7f7cff, {
        power: 14,
        range: 17,
        bloom: 3,
        energy: 0,
        haze: 0,
      });
    }
    if (theme === 'crypt')
      for (const z of stations.slice(1, -1))
        m.veil(
          [
            [-2.6, 0.2, z + 1.5],
            [0.4, 0.2, z + 1.5],
            [half * 0.44, spring + rise * 0.6, z],
            [half * 0.36, spring + rise * 0.6, z],
          ],
          0x6f8cff,
          0.13,
        );
  });
}
function passage(m, p, theme, look, count) {
  const upright = p.h > p.w,
    half = Math.min(p.w, p.h) / 2,
    rise = passageRise(half);
  const start = upright ? p.ends.n.wz0 : p.ends.w.wx0,
    end = upright ? p.ends.s.wz1 : p.ends.e.wx1;
  const long = (start - end) / 2;
  const x = upright ? p.x : (start + end) / 2,
    z = upright ? (start + end) / 2 : p.z;
  floor(
    m,
    x - (upright ? half : long),
    x + (upright ? half : long),
    z - (upright ? long : half),
    z + (upright ? long : half),
    look.floor,
  );
  m.at(x, 0, z, upright ? 0 : Math.PI / 2, 1, () => {
    m.sheet(
      18,
      Math.ceil(long * 2),
      look.wall,
      (u, v) => {
        const at = (v * 2 - 1) * long,
          side = passageSpring / (passageSpring * 2 + half * 1.5 + rise);
        if (u < side) return [-half, (u / side) * passageSpring, at];
        if (u > 1 - side) return [half, ((1 - u) / side) * passageSpring, at];
        return [...vault((u - side) / (1 - side * 2), half, passageSpring, rise), at];
      },
      {
        uv: (u, v, q) => [
          q[2] / look.wall.metres,
          (-u * (passageSpring * 2 + half * 1.5 + rise)) / look.wall.metres,
        ],
      },
    );
    const stations = spans(-long + 0.5, long - 0.5, 3.7);
    stations.forEach((s, i) => {
      if (i && i < stations.length - 1) {
        let last = vault(0, half - 0.12, passageSpring, rise - 0.12);
        for (let k = 1; k <= 10; k++) {
          const next = vault(k / 10, half - 0.12, passageSpring, rise - 0.12);
          m.against(...crown((k - 0.5) / 10, half, passageSpring, rise), () =>
            m.bar([...last, s], [...next, s], 0.42, look.trim, {
              deep: 0.6,
              bevel: 0.08,
              tone: k % 2 ? 0.95 : 1.12,
            }),
          );
          last = next;
        }
      }
      for (const side of [-1, 1]) {
        m.against([side * half, 0, 0], [-side, 0, 0], () => {
          if (i && i < stations.length - 1) {
            m.block(side * (half - 0.12), 0, s, 0.62, 0.5, 0.95, look.trim);
            m.block(side * (half - 0.1), 0.5, s, 0.42, passageSpring - 0.8, 0.66, look.trim);
            m.block(side * (half - 0.14), passageSpring - 0.32, s, 0.62, 0.32, 0.9, look.trim);
            m.block(side * (half - 0.14), passageSpring - 0.42, s, 0.56, 0.11, 0.84, look.metal, {
              bevel: 0.03,
            });
          }
          if (!i) return;
          const width = s - stations[i - 1];
          m.at(side * half, 0, (s + stations[i - 1]) / 2, (-side * Math.PI) / 2, 1, () =>
            themes[theme].nook(m, { width: width - 0.6, n: count.n++ }),
          );
        });
      }
      if (i % 2 && i < stations.length - 1)
        m.against([0, passageSpring + rise * 0.8, 0], [0, -1, 0], () =>
          chandelier(m, theme, 0, passageSpring + 0.95, s, passageSpring + rise, 0.45),
        );
    });
    if (theme === 'ice')
      for (const s of stations.slice(1, -1))
        m.against([0, passageSpring + rise, 0], [0, -1, 0], () =>
          icicles(m, -half * 0.6, half * 0.6, passageSpring + rise * 0.72, s + 0.34, 2),
        );
  });
}
function raise(d, materials) {
  const { halls, passages } = survey(d),
    look = looks[d.theme],
    masons = [],
    count = { n: 0 };
  const open = [];
  halls.forEach((hall, i) => {
    const m = new Mason(d.id * 97 + i);
    masons.push(m);
    if (d.theme === 'ice') m.into = m.glass;
    floor(m, hall.x0, hall.x1, hall.z0, hall.z1, look.floor);
    m.into = m.solid;
    medallion(m, look, hall.x, hall.z, Math.min(hall.w, hall.h) * (hall.grand ? 0.33 : 0.3), d.theme);
    for (const w of walls(hall)) {
      const throne = hall.grand && w.side === hall.focus;
      const moat = d.theme === 'forge' && i > 0 && (throne || hall.grand || !w.gable);
      m.at(w.x, 0, w.z, w.turn, 1, () =>
        m.against([0, 0, 0], [0, 0, 1], () => wall(m, hall, w, d.theme, look, moat, count)),
      );
    }
    ceiling(m, hall, d.theme, look);
    open.push([hall.wx0, hall.wx1, hall.wz0, hall.wz1]);
    hall.steps = new Map([[hall, 0]]);
  });
  passages.forEach((p, i) => {
    const m = new Mason(d.id * 131 + i);
    masons.push(m);
    passage(m, p, d.theme, look, count);
    open.push(
      [p.x0 - 2, p.x1 + 2, p.z0, p.z1].map((n, k) => (p.h > p.w ? [p.x0, p.x1, p.z0 - 2, p.z1 + 2][k] : n)),
    );
  });
  // Count the doorways between every two rooms, so only those within sight are drawn.
  const rooms = [...halls, ...passages];
  for (const p of passages) p.steps = new Map([[p, 0], ...Object.values(p.ends).map((hall) => [hall, 1])]);
  for (const p of passages) for (const hall of Object.values(p.ends)) hall.steps.set(p, 1);
  for (const via of rooms)
    for (const a of rooms)
      for (const b of rooms) {
        const total = (a.steps.get(via) ?? 99) + (via.steps.get(b) ?? 99);
        if (total < (a.steps.get(b) ?? 99)) a.steps.set(b, total);
      }
  // Firelight travels through doorways but not through walls.
  const clear = (lamp, x, z) => {
    const steps = Math.ceil(Math.hypot(lamp.x - x, lamp.z - z));
    for (let i = 1; i < steps; i++) {
      const u = i / steps,
        px = lamp.x + (x - lamp.x) * u,
        pz = lamp.z + (z - lamp.z) * u;
      if (!open.some(([x0, x1, z0, z1]) => px > x0 - 0.2 && px < x1 + 0.2 && pz > z0 - 0.2 && pz < z1 + 0.2))
        return false;
    }
    return true;
  };
  // Neighbouring stones see the same fires, so the answer is shared across each four metre patch.
  const patches = new Map();
  const reaching = (x, z) => {
    const cx = Math.floor(x / 4),
      cz = Math.floor(z / 4),
      key = cx * 4096 + cz;
    let list = patches.get(key);
    if (!list) {
      // Judge from the middle of the patch, moved inside the nearest room.
      const px = cx * 4 + 2,
        pz = cz * 4 + 2;
      const [x0, x1, z0, z1] = open.reduce((best, r) =>
        outside(r, px, pz) < outside(best, px, pz) ? r : best,
      );
      const sx = T.MathUtils.clamp(px, x0 + 0.3, x1 - 0.3),
        sz = T.MathUtils.clamp(pz, z0 + 0.3, z1 - 0.3);
      list = lamps.filter((l) => Math.hypot(l.x - px, l.z - pz) < l.range + 3 && clear(l, sx, sz));
      patches.set(key, list);
    }
    return list;
  };
  const ambient = (y, ny) => {
    const up = ny * 0.5 + 0.5,
      fade = 1 - 0.8 * T.MathUtils.smoothstep(y, look.reach * 0.2, look.reach);
    return look.above.map((c, i) => (look.below[i] + (c - look.below[i]) * up) * fade * 0.8);
  };
  const lamps = masons.flatMap((m) => m.lamps),
    dark = masons.flatMap((m) => m.dark),
    hue = new T.Color();
  for (const lamp of lamps) {
    hue.setHex(lamp.colour);
    // A little white keeps firelight from flattening the painted colours beneath it.
    for (const k of ['r', 'g', 'b']) lamp[k] = hue[k] * 0.9 + 0.1;
  }
  const group = new T.Group();
  group.position.set(d.x, 0, d.z);
  group.userData.walls = [];
  masons.forEach((m, i) => {
    const place = rooms[i];
    place.view = new T.Group();
    group.add(place.view);
    const lit = (buffer, material) => {
      const mesh = build(buffer, material, kindle(buffer, reaching, dark, ambient));
      if (mesh) place.view.add(mesh);
      return mesh;
    };
    const room = lit(m.solid, materials.solid);
    if (room) group.userData.walls.push(room);
    // Drawn before every other translucent thing, so shadows and light rest on top of the ice.
    const lake = lit(m.glass, materials.glass);
    if (lake) lake.renderOrder = -1;
    lit(m.cloth, materials.cloth);
    const glow = build(m.light, materials.light);
    if (glow) {
      glow.renderOrder = 4;
      place.view.add(glow);
    }
    if (!lake) return;
    // The lake ice shows the room again, upside down, beneath a translucent floor.
    place.echo = new T.Mesh(room.geometry, materials.solid);
    place.echo.scale.y = -1;
    place.view.add(place.echo);
  });
  for (const lamp of lamps) {
    lamp.x += d.x;
    lamp.z += d.z;
  }
  return { group, lamps, look, rooms, theme: d.theme };
}
const near = 24,
  pool = 4;
export function halls(scene, game, emit) {
  // Four lamps exist everywhere, so no material recompiles at a dungeon door.
  const torches = Array.from({ length: pool }, () => {
    const lamp = new T.PointLight(0xffffff, 0, 15, 1.5);
    scene.add(lamp);
    return { lamp, source: null, level: 0 };
  });
  const built = new Map();
  let materials,
    current = null,
    last = 0;
  // Darkness beyond the walls. It also carries the camera into the shared shader values each frame.
  const night = new T.Mesh(
    new T.SphereGeometry(200, 16, 8),
    new T.MeshBasicMaterial({ side: T.BackSide, fog: false, depthWrite: false }),
  );
  night.visible = night.matrixAutoUpdate = night.frustumCulled = false;
  night.renderOrder = 101;
  scene.add(night);
  night.onBeforeRender = (renderer, _, camera) => {
    night.matrixWorld.makeTranslation(camera.position);
    eye.copy(camera.position);
  };
  const hero = new T.Vector3(),
    eye = new T.Vector3();
  function enter(d) {
    if (current) current.group.visible = false;
    current = null;
    night.visible = !!d;
    if (!d) return;
    if (!materials) {
      materials = surfaces();
      // Walls, pillars and vaults stop the lens. Flames and cloth do not.
      materials.solid.userData.blocks = true;
    }
    if (!built.has(d)) {
      const place = raise(d, materials);
      built.set(d, place);
      scene.add(place.group);
    }
    current = built.get(d);
    current.group.visible = true;
    mood.sheen.value.setHex(current.look.sheen);
    night.material.color.setHex(current.look.void);
    for (const torch of torches) torch.source = null;
  }
  let where = null,
    room = null;
  return (t, particle) => {
    const d = game.dungeon,
      dt = Math.min(0.1, Math.max(0, t - last));
    last = t;
    if (d !== where) enter((where = d));
    if (!current) {
      for (const torch of torches) torch.lamp.intensity = torch.level = 0;
      return;
    }
    const { lamps, look, theme } = current,
      { x, z } = game.p;
    hero.set(x, 0, z);
    const here = current.rooms.find(
      (r) => Math.abs(x - d.x - r.x) <= r.w / 2 && Math.abs(z - d.z - r.z) <= r.h / 2,
    );
    if (here && here !== room) {
      room = here;
      for (const r of current.rooms) {
        const steps = room.steps.get(r);
        r.view.visible = steps < 4;
      }
    }
    // Seen from outside the walls, the mirrored room would hang below the edge of the floor.
    const within = current.rooms.some(
      (r) => Math.abs(eye.x - d.x - r.x) < r.w / 2 + 2 && Math.abs(eye.z - d.z - r.z) < r.h / 2 + 2,
    );
    for (const r of current.rooms) if (r.echo) r.echo.visible = within && !!room && room.steps.get(r) < 3;
    mood.clock.value = t;
    mood.haze.value = scene.fog.density;
    for (const s of lamps) s.distance = (s.x - x) ** 2 + (s.z - z) ** 2;
    lamps.sort((a, b) => a.distance - b.distance);
    const pulse = (s) => 0.94 + 0.05 * Math.sin(t * 7.3 + s.x * 3) + 0.05 * Math.sin(t * 12.1 + s.z * 5);
    let seeds = 0;
    for (const s of lamps) {
      if (seeds >= near || s.distance > 45 * 45) break;
      if (!s.energy) continue;
      // Bloom fades beside the lens, where it would only wash the picture out.
      const close = T.MathUtils.smoothstep(Math.hypot(s.x - eye.x, s.y - eye.y, s.z - eye.z), 2, 12);
      emit(s.x, s.y, s.z, s.bloom, s.colour, s.energy * pulse(s) * close);
      seeds++;
    }
    // A torch fades out before it moves to another flame.
    const wanted = lamps.slice(0, pool);
    for (const torch of torches) {
      const keep = wanted.includes(torch.source);
      torch.level = Math.min(1, Math.max(0, torch.level + (keep ? dt : -dt) * 3.5));
      if (!keep && torch.level === 0)
        torch.source = wanted.find((s) => torches.every((o) => o.source !== s)) || null;
      const s = torch.source;
      if (s) {
        torch.lamp.position.set(s.x, s.y, s.z);
        torch.lamp.color.setHex(s.colour);
      }
      torch.lamp.intensity = s ? torch.level * s.power * 3 * pulse(s) : 0;
    }
    let burning = 0;
    for (const s of lamps) {
      if (!s.sparks || s.distance > 26 * 26) continue;
      if (++burning > 7) break;
      for (let i = 0; i < 12; i++) {
        const u = (i * 0.397 + t * (0.24 + 0.05 * (i % 3))) % 1,
          a = i * 2.4 + s.x;
        particle(
          s.x + (0.35 + u * 0.7) * Math.sin(a + u * 3),
          s.y - 0.4 + u * (theme === 'forge' ? 4.4 : 2.6),
          s.z + (0.35 + u * 0.7) * Math.cos(a + u * 2.2),
          Math.sin(u * Math.PI) * (theme === 'forge' ? 0.042 : 0.034),
          s.colour,
        );
      }
    }
    // Spirit motes, embers or snow fill the air around the hero.
    for (let i = 0; i < 110; i++) {
      const wrap = (n) => (((n % 26) + 26) % 26) - 13,
        fall = theme === 'ice' ? -0.5 : theme === 'forge' ? 0.7 : 0.16;
      const px = x + wrap(Math.sin(i * 7.7) * 60 - x + 0.6 * Math.sin(t * 0.4 + i)),
        pz = z + wrap(Math.cos(i * 5.3) * 60 - z + 0.6 * Math.cos(t * 0.33 + i));
      const py = (((i * 0.73 + t * fall) % 8) + 8) % 8;
      particle(px, py, pz, Math.sin((py / 8) * Math.PI) * (0.016 + 0.016 * (i % 3)), look.mote);
    }
  };
}
