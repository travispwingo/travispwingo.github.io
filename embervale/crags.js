// Rocks that belong to the ground they stand in: tors, fins, ledges and basalt, chiselled by cuts with worn
// edges and sunk to a quarter of their height. They crown the landforms and break up every cliff.
import * as T from './lib/three.module.min.js';
import { random, zones, waterAt, roadDistance, sites } from './realm.js';
import { built } from './layout.js';
import { prop } from './models.js';
import { surface } from './paint.js';
import { bedrock } from './groundwork.js';
import { spent } from './leafcraft.js';

const { smoothstep: ease, clamp } = T.MathUtils;
// Metres from which a rock is drawn from fewer faces, and how many times fewer its stones are divided then.
export const AFAR = 48;
let fewer = 0;

// A stone of the given size, cut by random planes. Where two cuts meet the edge is rounded and catches the
// light. `beds` lays it down in level courses, `lean` tips it, `taper` draws the top in.
function chisel(seed, [w, h, d], { cuts = 16, detail = 5, beds = 0, lean = 0, taper = 0 } = {}) {
  const g = new T.IcosahedronGeometry(1, fewer ? Math.max(2, detail - fewer) : detail),
    v = g.attributes.position,
    rand = random(seed),
    dir = new T.Vector3();
  const planes = Array.from({ length: cuts }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / cuts,
      a = i * 2.39996 + rand() * 0.9,
      f = Math.sqrt(1 - y * y);
    return [Math.cos(a) * f, y + (rand() - 0.5) * 0.36, Math.sin(a) * f, 0.86 + rand() * 0.22];
  });
  // Six blunt faces first: broken stone is more of a block than a ball.
  for (const [x, z] of [[1, 0.12], [-1, 0.08], [0.1, 1], [-0.12, -1]])
    planes.push([x, 0.1 * (rand() - 0.5), z, 0.74 + rand() * 0.1]);
  planes.push([0.06, 1, 0.08, 0.76 + rand() * 0.08], [0, -1, 0, 0.8]);
  const at = new Map(),
    keys = [];
  for (let i = 0; i < v.count; i++) {
    dir.fromBufferAttribute(v, i).normalize();
    const key = [dir.x, dir.y, dir.z].map((n) => Math.round(n * 500)).join();
    keys.push(key);
    if (at.has(key)) continue;
    // The nearest cut wins, softly, and how close the runner-up comes tells where an edge is.
    let first = 1.2,
      second = 1.6;
    for (const [x, y, z, r] of planes) {
      const facing = dir.x * x + dir.y * y + dir.z * z;
      if (facing < 0.12) continue;
      const t = r / facing;
      if (t < first) [first, second] = [t, first];
      else if (t < second) second = t;
    }
    const near = second - first,
      r = first - 0.05 * Math.exp(-near * 14);
    let x = dir.x * r,
      y = dir.y * r,
      z = dir.z * r;
    if (beds) {
      const course = y * beds + 0.25 * Math.sin(x * 2 + z * 1.7 + seed),
        step = 1 + 0.085 * Math.sin(course * 6.283) + 0.05 * Math.sin(course * 2.4 + seed);
      x *= step;
      z *= step;
    }
    const thin = 1 - taper * clamp((y + 1) / 2, 0, 1);
    x = x * thin + lean * (y + 1) * 0.5;
    z *= thin;
    const chip = 0.03 * Math.sin(x * 7 + seed) * Math.sin(y * 9 + z * 6);
    at.set(key, {
      p: new T.Vector3((x + chip) * w * 0.5, y * h * 0.5, (z + chip) * d * 0.5),
      n: new T.Vector3(),
      edge: Math.exp(-near * 11),
    });
  }
  const [a, b, c, n, m] = Array.from({ length: 5 }, () => new T.Vector3());
  const faces = [];
  for (let i = 0; i < v.count; i += 3) {
    const three = [0, 1, 2].map((k) => at.get(keys[i + k]));
    n.crossVectors(b.subVectors(three[1].p, three[0].p), c.subVectors(three[2].p, three[0].p));
    for (const q of three) q.n.add(n);
    faces.push([three, n.clone().normalize()]);
  }
  for (const q of at.values()) q.n.normalize();
  const points = [],
    normals = [],
    uv = [],
    tone = [];
  for (const [three, flat] of faces) {
    const [fx, fy, fz] = [flat.x, flat.y, flat.z].map(Math.abs);
    for (const q of three) {
      a.copy(q.p);
      m.copy(q.n).lerp(flat, 0.3).normalize();
      points.push(a.x, a.y, a.z);
      normals.push(m.x, m.y, m.z);
      // The paint is laid on along the widest side of each face, two and a half metres to a tile.
      const [s, t] = fy > fx && fy > fz ? [a.x, a.z] : fx > fz ? [a.z, a.y] : [a.x, a.y];
      uv.push(s * 0.3 + 0.5, t * 0.3 + 0.5);
      const up = clamp(a.y / h + 0.5, 0, 1);
      tone.push(0.5 + 0.44 * ease(up, 0.1, 0.8) + 0.14 * m.y + 0.42 * q.edge * (0.3 + 0.7 * up));
    }
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  out.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  out.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  out.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  return out;
}
// Six-sided pillars of cooled lava.
function pillar(sides = 6) {
  const g = new T.CylinderGeometry(0.5, 0.53, 1, sides, 3).toNonIndexed(),
    { position: p, normal: n } = g.attributes,
    tone = [];
  g.computeVertexNormals();
  for (let i = 0; i < p.count; i++)
    tone.push(
      0.5 + 0.45 * (p.getY(i) + 0.5) + (
        n.getY(i) > 0.5 ? 0.3 : 0.1 * Math.sin(3 * Math.atan2(n.getZ(i), n.getX(i)))
      )
    );
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  return g;
}

const grey = 0x9c9690;
const put = (p, g, x, y, z, yaw = 0, tint = grey, rx = 0, rz = 0, s = 1) => p(
  g, tint, x, y, z, s, s, s, rx, yaw, rz, surface.rock,
);
// The kinds of outcrop. `r` is how wide a circle stops a walker, `sink` how much of it lies in the ground.
const kinds = {
  // Slabs piled up by the weather.
  tor: () => ({
    r: 2.1,
    h: 5,
    mesh: prop('tor', (p) => {
      put(p, chisel(3, [5.4, 2.7, 4.6], { beds: 1.1, cuts: 14 }), 0, 0.5, 0);
      put(p, chisel(8, [4.3, 2.3, 3.8], { beds: 0.9, cuts: 13 }), 0.3, 2.05, 0.1, 0.7, 0xa59d92);
      put(p, chisel(15, [3.1, 1.9, 2.6], { cuts: 13 }), -0.15, 3.45, -0.1, 1.9, 0x9f9890, 0.05, -0.08);
      // A core in shadow, so that nobody looks through between the slabs.
      put(p, chisel(5, [3.6, 5.4, 3.2], { cuts: 14, detail: 3, taper: 0.35 }), 0, 1.3, 0, 0.3, 0x847e7a);
      put(p, chisel(21, [1.7, 1.2, 1.5], { cuts: 11, detail: 3 }), 2.9, 0.25, 1.4, 0.4, 0x94908e);
    }),
  }),
  // A tall leaning blade with a smaller one at its side.
  fin: () => ({
    r: 1.6,
    h: 6,
    mesh: prop('fin', (p) => {
      put(p, chisel(31, [3.4, 8.6, 2.3], { cuts: 18, taper: 0.55, lean: 0.34 }), 0, 2.6, 0);
      put(p, chisel(37, [2.3, 5, 1.7], { cuts: 15, taper: 0.5, lean: 0.4 }), 1.9, 1.2, 0.7, 0.5, 0x928d8b);
      put(p, chisel(44, [2.3, 1.5, 1.9], { cuts: 11, detail: 3 }), -1.7, 0.25, 0.8, 1.2);
    }),
  }),
  // A low ledge that the turf runs up onto.
  ledge: () => ({
    r: 1.7,
    h: 1.6,
    mesh: prop('ledge', (p) => {
      put(p, chisel(52, [6.2, 2.5, 3.7], { beds: 1.2, cuts: 15 }), 0, 0.15, 0, 0, grey, 0.1);
      put(
        p, chisel(57, [2.9, 1.8, 2.4], { beds: 0.8, cuts: 13, detail: 4 }), 2.7, 0.05, 1, 1, 0x938f8c, 0, 0.1,
      );
    }),
  }),
  boulder: () => ({
    r: 1.35,
    h: 2.4,
    mesh: prop('boulder', (p) => {
      put(p, chisel(63, [3.5, 3, 3.1], { cuts: 15 }), 0, 0.75, 0);
      put(p, chisel(68, [1.5, 1.1, 1.3], { cuts: 11, detail: 3 }), 1.7, 0.2, 0.8, 0.6, 0x918c88);
    }),
  }),
  pebbles: () => ({
    r: 0,
    h: 0.5,
    mesh: prop('pebbles', (p) => {
      put(p, chisel(71, [1.05, 0.8, 0.9], { cuts: 11, detail: 3 }), 0, 0.14, 0);
      put(p, chisel(75, [0.62, 0.5, 0.55], { cuts: 10, detail: 2 }), 0.66, 0.08, 0.3, 1, 0x928d8a);
      put(p, chisel(79, [0.44, 0.36, 0.4], { cuts: 9, detail: 2 }), -0.42, 0.06, 0.55, 2, 0xa39c94);
    }),
  }),
  // The organ pipes of the Ash March.
  basalt: () => ({
    r: 2,
    h: 4.5,
    mesh: prop('basalt', (p) => {
      const rand = random(90),
        post = pillar();
      for (let i = 0; i < 17; i++) {
        const ring = i < 1 ? 0 : i < 7 ? 1 : 2,
          a = ring === 1 ? (i / 6) * 6.283 : ((i - 7) / 10) * 6.283,
          far = ring * 0.93,
          tall = 6.6 - ring * (1.5 + rand() * 1.1) - rand() * 0.8;
        p(
          post, 0x5b545f, Math.cos(a) * far, tall / 2 - 1.2, Math.sin(a) * far, 1.02, tall, 1.02,
          Math.sin(a) * 0.045 * ring, 0.52, -Math.cos(a) * 0.045 * ring, surface.rock,
        );
      }
      put(p, chisel(95, [2, 1.3, 1.7], { cuts: 11, detail: 3 }), 2.5, 0.2, 0.9, 1, 0x4e4852);
    }),
  }),
};
const cache = {};
// With `plain` the same rock as one sees it from afar.
export function crag(kind, plain = false) {
  const key = kind + (plain ? ' afar' : '');
  if (!cache[key] || spent(cache[key].mesh)) {
    fewer = plain ? 2 : 0;
    cache[key] = kinds[kind]();
    fewer = 0;
  }
  return cache[key];
}
// How a rock comes to rest at a place: it sinks until its whole rim is in the ground, so that no slope shows
// its underside. Broad stones lie down along the hillside, tall ones stay all but upright. Answers [height,
// the slope it lies on].
export function seat(kind, x, z, scale, land) {
  const far = spread[kind] * scale,
    here = land(x, z),
    ring = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => {
      const [a, b] = [Math.cos(k * 0.7854) * far, Math.sin(k * 0.7854) * far];
      return [a, b, land(x + a, z + b) - here];
    });
  let [gx, gz] = [0, 1].map((k) => ring.reduce((sum, p) => sum + p[k] * p[2], 0) / (4 * far * far));
  const lean = (kind === 'boulder' || kind === 'ledge' ? 0.8 : 0.16) * Math.min(
    1, 0.9 / Math.hypot(gx, gz, 0.01)
  );
  gx *= lean;
  gz *= lean;
  const drop = Math.max(0, ...ring.map(([a, b, y]) => a * gx + b * gz - y));
  return [here - drop - 0.14 * scale, [-gx, -gz]];
}
// Metres from the middle of each kind to its rim.
const spread = { tor: 2.4, fin: 1.7, ledge: 2.7, boulder: 1.6, basalt: 2.3 };
// Every stone takes the colour of the rock beneath it.
export const dyeOf = (zone) => (dyed[zone.id] ??= bedrock[zone.id].clone().multiplyScalar(3.4));
const dyed = [];
// Which rocks each land is made of.
export const makings = [
  ['tor', 'ledge', 'boulder'],
  ['ledge', 'tor', 'boulder'],
  ['boulder', 'ledge', 'boulder'],
  ['basalt', 'fin', 'boulder'],
  ['fin', 'ledge', 'boulder'],
  ['tor', 'ledge', 'fin'],
];

// Scatter outcrops where the land breaks: along cliffs, around crowns and rims, and here and there on a
// slope. Answers the circles that stop a walker.
export function outcrops(zone, { place, height, seed, nodes }) {
  const rand = random(seed + 5077 + zone.id * 313),
    taken = [],
    stops = [];
  const slope = (x, z, r = 2) =>
    Math.hypot(
      height.land(x + r, z) - height.land(x - r, z),
      height.land(x, z + r) - height.land(x, z - r),
    ) / (2 * r);
  const free = (x, z, room) =>
    roadDistance(x, z, zone) > 5 + room &&
    !waterAt(x, z, room * 0.7) &&
    !built(x, z, room + 1) &&
    Math.hypot(x - zone.x, z - zone.z) > 27 + room &&
    Math.hypot(x - zone.x + 37, z - zone.z + 24) > 6 + room &&
    !sites.some((s) => Math.hypot(x - s.x, z - s.z) < s.r + 1.5 + room) &&
    !nodes.some((n) => Math.hypot(x - n.x, z - n.z) < room + 1.3) &&
    !taken.some((t) => Math.hypot(x - t.x, z - t.z) < t.room + room);
  const stand = (kind, x, z, scale, yaw) => {
    const { mesh, r, h } = crag(kind),
      room = (r + 0.6) * scale;
    const [y, lie] = seat(kind, x, z, scale, height.land);
    place(mesh, x, z, scale, yaw, y, { max: AFAR, tint: dyeOf(zone), lie });
    place(crag(kind, true).mesh, x, z, scale, yaw, y, { min: AFAR, max: r ? 150 : 60, tint: dyeOf(zone), lie });
    taken.push({ x, z, room });
    if (r) stops.push({ x, z, r: r * scale, h: h * scale });
  };
  const list = makings[zone.id];
  for (let j = 0; j < 900 && taken.length < 46; j++) {
    const x = zone.x + rand() * 172 - 86,
      z = zone.z + rand() * 172 - 86,
      roll = rand(),
      size = 0.55 + rand() * rand() * 0.75,
      yaw = rand() * 6.283,
      s = slope(x, z);
    // Steep ground gathers rocks, sheer faces stay bare, and gentle meadows only get one now and then.
    if (s > 1.05 || roll > ease(s, 0.32, 0.8) * 0.75 + 0.012) continue;
    // Flat ledges lie on gentle ground. On a face they would stick out like shelves.
    const pick = list[Math.floor(rand() * rand() * 3)],
      kind = pick === 'ledge' && s > 0.75 ? 'boulder' : pick,
      scale = size * (s > 0.7 ? 1.25 : 1);
    if (free(x, z, (crag(kind).r + 0.6) * scale)) stand(kind, x, z, scale, yaw);
  }
  // A vein breaks out of the ground between stones of its own.
  for (const n of nodes)
    if (n.kind === 'ore' && Math.abs(n.x - zone.x) < 90 && Math.abs(n.z - zone.z) < 90)
      for (let i = 0; i < 2; i++) {
        const a = rand() * 6.283 + i * 2.6;
        place(
          crag('pebbles').mesh, n.x + Math.cos(a) * 1.25, n.z + Math.sin(a) * 1.25, 0.8 + rand() * 0.5, a,
          undefined, { max: 60, tint: dyeOf(zone) },
        );
      }
  return stops;
}
