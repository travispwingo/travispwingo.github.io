// The builder's yard. Walls, roofs, beams, rocks and cloth are poured straight into one merged mesh,
// so a whole street costs a single draw. Every painted cell is laid whole, because the atlas cannot repeat.
import * as T from './lib/three.module.min.js';
import { random } from './realm.js';
import { surface, swatch } from './paint.js';
import { pieceFor } from './woodcraft.js';
import { Canopy, sprayFor } from './canopy.js';
import { thingsOf } from './aside.js';

const tau = Math.PI * 2;
// Negative paint indices have no texture. Glow also carries its own light. Those from 40 on are no paintings
// either: paint.js mixes cut crystal, ice and the snow of the ground from the others.
export const plain = -1,
  glow = -2,
  crystalline = 40,
  frozen = 41,
  snowy = 42,
  inlaid = 43;
export const ink = {
  oak: 0x553527,
  pale: 0xb38557,
  iron: 0x2f2a38,
  brass: 0xd29a45,
  stone: 0x9b9590,
  moss: 0x5f7d34,
  snow: 0xe6f2ff,
  bone: 0xe4d6b4,
  hide: 0x8d5f3c,
};
// Interior cells avoid the worn rims and damp feet that the shader paints at the edge of a swatch.
const crops = {
  [surface.wall]: [0.13, 0.36, 0.87, 0.9],
  [surface.plaster]: [0.13, 0.36, 0.87, 0.9],
  [surface.rock]: [0.04, 0.04, 0.96, 0.96],
  [surface.wood]: [0.12, 0.13, 0.88, 0.87],
  [surface.bark]: [0.12, 0.13, 0.88, 0.87],
};
const whole = [0, 0, 1, 1];
const a3 = new T.Vector3(),
  b3 = new T.Vector3(),
  c3 = new T.Vector3(),
  n3 = new T.Vector3();
const quat = new T.Quaternion(),
  euler = new T.Euler(),
  local = new T.Matrix4(),
  full = new T.Matrix4(),
  normals = new T.Matrix3(),
  dye = new T.Color();
const up = new T.Vector3(0, 1, 0);

// Boulders chiselled by random planes. Normals are shared between touching faces, so each cut meets the next
// in a worn bevel, and the paint is projected along the widest axis of every face.
function boulder(seed, detail, cuts) {
  const g = new T.IcosahedronGeometry(0.5, detail),
    v = g.attributes.position,
    uv = g.attributes.uv,
    rand = random(seed),
    tone = [];
  const planes = Array.from({ length: cuts }, (_, i) => {
    const h = 1 - (2 * (i + 0.5)) / cuts,
      a = i * 2.39996 + rand(),
      f = Math.sqrt(1 - h * h);
    return [Math.cos(a) * f, h + (rand() - 0.5) * 0.3, Math.sin(a) * f, 0.35 + rand() * 0.14];
  });
  const shared = new Map(),
    slot = [];
  for (let i = 0; i < v.count; i++) {
    a3.fromBufferAttribute(v, i).normalize();
    const { x, y, z } = a3;
    const id = [x, y, z].map((n) => Math.round(n * 1e3)).join();
    let r = 0.55 + 0.02 * Math.sin(9 * x + 7 * z + seed);
    for (const [px, py, pz, h] of planes) {
      const facing = x * px + y * py + z * pz;
      if (facing > 0.1) r = Math.min(r, h / facing);
    }
    v.setXYZ(i, x * r, y * r, z * r);
    if (!shared.has(id)) shared.set(id, new T.Vector3());
    slot.push(shared.get(id));
  }
  g.computeVertexNormals();
  const n = g.attributes.normal;
  for (let i = 0; i < v.count; i++) slot[i].add(b3.fromBufferAttribute(n, i));
  for (let i = 0; i < v.count; i++) {
    const [x, y, z] = [v.getX(i), v.getY(i), v.getZ(i)],
      [a, b, c] = [n.getX(i), n.getY(i), n.getZ(i)].map(Math.abs);
    if (b > a && b > c) uv.setXY(i, x + 0.5, z + 0.5);
    else if (a > c) uv.setXY(i, z + 0.5, y + 0.5);
    else uv.setXY(i, x + 0.5, y + 0.5);
    const soft = a3.copy(slot[i]).normalize();
    n.setXYZ(i, soft.x, soft.y, soft.z);
    tone.push(0.74 + 0.36 * (y + 0.5) + 0.16 * soft.y);
  }
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  return g;
}
const boulders = [11, 23, 37, 59].map((seed) => boulder(seed, 3, 15));
const pebbles = [5, 17, 29].map((seed) => boulder(seed, 1, 9));
const ball = new T.IcosahedronGeometry(0.5, 1);
ball.setAttribute('normal', ball.attributes.position.clone());
ball.normalizeNormals();
// A heap of blown snow: low, lumpy and combed by the wind.
function heap(detail) {
  const g = new T.IcosahedronGeometry(0.5, detail),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)],
      k = 1 + 0.09 * Math.sin(x * 9 + 2 * z) + 0.07 * Math.sin(z * 11 - x * 4 + 1);
    p.setXYZ(i, x * k, y * (0.86 + 0.24 * k), z * k);
  }
  // The corners of the triangles are listed one by one, so those in the same place share a normal.
  g.computeVertexNormals();
  const n = g.attributes.normal,
    shared = new Map(),
    key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 1e3)).join();
  for (let i = 0; i < p.count; i++) {
    if (!shared.has(key(i))) shared.set(key(i), new T.Vector3());
    shared.get(key(i)).add(a3.fromBufferAttribute(n, i));
  }
  for (let i = 0; i < p.count; i++) n.setXYZ(i, ...shared.get(key(i)).clone().normalize());
  return g;
}
const simple = { gem: new T.OctahedronGeometry(0.5), ball, drift: heap(2) };
// On a rail or a stalk of straw nobody can see worn edges, and on the cap of a post no lumps.
const stick = new T.BoxGeometry(1, 1, 1),
  flurry = heap(1);

// Boards that have lain in the damp for years: silver, moss and old honey.
const weathered = [0xa19a84, 0x8f8a72, 0xb0a07c, 0x7e7d68, 0x98896a];

export class Yard {
  constructor(seed = 1) {
    this.rand = random(seed);
    this.size = 4096;
    this.count = 0;
    for (const key of ['points', 'bends', 'dyes', 'coords']) this[key] = new Float32Array(this.size * 3);
    this.indices = [];
    // Stems, studs and shingles are listed apart, because they are too small to be worth a shadow or to be
    // seen from afar. Slim timbers and ironwork stay visible, but cast nothing either.
    this.trimmings = [];
    this.fittings = [];
    // Posts, stalls and other furniture throw shadows, but the lens looks past them: where they come between
    // it and the hero they dissolve (paint.js). Only `indices`, walls and roofs and rocks, make it come
    // closer (cover.js).
    this.loose = [];
    // Painted slopes that stand in for all those shingles when a building is far away.
    this.distant = [];
    this.under = [];
    this.frame = new T.Matrix4();
    this.stack = [];
    // The things that lightly() has drawn: from which corner to which, and the number of the thing.
    this.spans = [];
    this.lights = [];
    this.fires = [];
    this.smokes = [];
    this.movers = [];
    this.liquids = [];
    this.sparks = [];
    // From which corner to which nothing settles.
    this.dry = [];
    this.roofed = false;
    // The colours of a house in a made land, in place of those of its style (palettes in joinery.js).
    this.look = null;
    this.still = false;
    // On a phone creepers have half as many leaves, each of them larger.
    this.lean = 1;
  }
  // Everything drawn inside `fn` is measured from this spot.
  at(x, y, z, yaw, fn, scale = 1, pitch = 0, roll = 0) {
    this.stack.push(this.frame);
    this.frame = this.frame
      .clone()
      .multiply(
        new T.Matrix4().compose(
          new T.Vector3(x, y, z),
          new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ')),
          new T.Vector3().setScalar(scale),
        ),
      );
    fn(this);
    this.frame = this.stack.pop();
  }
  // Whatever `fn` draws is furniture that the lens looks past.
  lightly(fn) {
    if (this.indices === this.loose) return fn(this);
    const solid = this.indices,
      from = this.count,
      hung = this.cloth?.count ?? 0,
      id = this.spans.length;
    this.indices = this.loose;
    fn(this);
    this.indices = solid;
    this.spans.push([from, this.count, id]);
    // Its cloth hangs in a yard of its own, and goes with it.
    this.cloth?.spans.push([hung, this.cloth.count, id]);
  }
  // Neither snow nor ash nor moss settles on what `fn` draws: a room under its roof, or a hearth.
  sheltered(fn) {
    // Marked twice it would be out in the rain again.
    if (this.roofed) return fn(this);
    const from = this.count;
    this.roofed = true;
    fn(this);
    this.roofed = false;
    this.dry.push([from, this.count]);
  }
  // Which paint a colour asks for, where nobody says.
  tileOf(color) {
    return this.look?.tiles.get(color) ?? swatch(color);
  }
  // Snow and ice lie where it is cold. The towns of the heart wear no colours of their own and always say so.
  get wintry() {
    return this.cold || !this.look;
  }
  where(x, y, z) {
    return new T.Vector3(x, y, z).applyMatrix4(this.frame);
  }
  light(x, y, z, tint = 0xff9231) {
    const p = this.where(x, y, z);
    this.lights.push([p.x, p.y, p.z, tint]);
  }
  fire(x, y, z, size = 1, tint) {
    const p = this.where(x, y, z);
    this.fires.push({ x: p.x, y: p.y, z: p.z, size, tint });
  }
  // A forge whose bellows throw sparks.
  bellows(x, y, z) {
    this.sparks.push(this.where(x, y, z));
  }
  smoke(x, y, z) {
    this.smokes.push(this.where(x, y, z));
  }
  // A part that moves by itself. `fn` draws it round its own middle and `act(object, time)` turns it.
  // A yard that is told to keep `still` builds it in where it hangs.
  moving(x, y, z, yaw, fn, act, scale = 1) {
    if (this.still) return this.at(x, y, z, yaw, fn, scale);
    const own = new Yard(1 + Math.floor(this.rand() * 1e6));
    own.look = this.look;
    own.land = this.land;
    fn(own);
    this.at(x, y, z, yaw, () => this.movers.push({ yard: own, frame: this.frame.clone(), act }), scale);
  }
  // Cloth for the wind (linen.js). `draw` gets a yard of its own; slack(x, h, z) tells how freely each point
  // hangs.
  linen(slack, draw) {
    const own = (this.cloth ??= Object.assign(new Yard(1 + Math.floor(this.rand() * 1e6)), { slack: [] }));
    Object.assign(own, { frame: this.frame, look: this.look, land: this.land, still: this.still });
    draw(own);
    const back = this.frame.clone().invert(),
      p = new T.Vector3();
    for (let i = own.slack.length; i < own.count; i++) {
      p.fromArray(own.points, i * 3).applyMatrix4(back);
      own.slack.push(Math.max(0, slack(p.x, p.y, p.z)));
    }
  }
  // Running water or fire over a surface function, `long` metres from top to bottom. See liquids.js.
  liquid(fn, kind, o = {}) {
    this.liquids.push({ fn, kind, frame: this.frame.clone(), ...o });
  }
  vertex(p, n, c, tone, u, v, tile) {
    if (this.count === this.size) {
      this.size *= 2;
      for (const key of ['points', 'bends', 'dyes', 'coords']) {
        const grown = new Float32Array(this.size * 3);
        grown.set(this[key]);
        this[key] = grown;
      }
    }
    const i = this.count * 3;
    this.points[i] = p.x;
    this.points[i + 1] = p.y;
    this.points[i + 2] = p.z;
    this.bends[i] = n.x;
    this.bends[i + 1] = n.y;
    this.bends[i + 2] = n.z;
    this.dyes[i] = c.r * tone;
    this.dyes[i + 1] = c.g * tone;
    this.dyes[i + 2] = c.b * tone;
    this.coords[i] = u;
    this.coords[i + 1] = v;
    this.coords[i + 2] = tile;
    return this.count++;
  }
  // Pour a ready-made geometry through a local matrix.
  pour(g, color, matrix, tile, list = this.indices, repeat = 1) {
    full.multiplyMatrices(this.frame, matrix);
    normals.getNormalMatrix(full);
    if (!g.attributes.normal) g.computeVertexNormals();
    dye.set(color);
    const { position, normal, uv, tone } = g.attributes,
      start = this.count;
    for (let i = 0; i < position.count; i++)
      this.vertex(
        a3.fromBufferAttribute(position, i).applyMatrix4(full),
        n3.fromBufferAttribute(normal, i).applyNormalMatrix(normals),
        dye,
        tone ? tone.getX(i) : 1,
        uv.getX(i) * repeat,
        uv.getY(i) * repeat,
        tile,
      );
    const n = g.index ? g.index.count : position.count;
    for (let i = 0; i < n; i++) list.push(start + (g.index ? g.index.getX(i) : i));
  }
  // The same signature as a painted prop: a named shape, dye, centre, size, rotation and swatch.
  part(type, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, tile = this.tileOf(color)) {
    if (tile === snowy && !this.wintry) return;
    local.compose(a3.set(x, y, z), quat.setFromEuler(euler.set(rx, ry, rz)), b3.set(w, h, d));
    const m = local.clone();
    const bulk = w * h * d;
    // In a whole village of drifts none is worth a shadow of its own.
    const blown = type === 'drift' && this.still;
    const list = bulk < 0.03 ? this.trimmings : bulk < 0.15 ? this.fittings
      : blown ? this.loose : this.indices;
    const shape = blown || (type === 'drift' && Math.max(w, d) < 0.9) ? flurry : simple[type];
    this.pour(shape || pieceFor(type, w, h, d, tile, this.count), color, m, tile, list);
  }
  // A squared timber between two points.
  strut(p, q, w, d, color = ink.oak, tile = this.tileOf(color)) {
    a3.set(...p);
    b3.set(...q);
    c3.subVectors(b3, a3);
    const length = c3.length();
    quat.setFromUnitVectors(up, c3.normalize());
    const m = new T.Matrix4().compose(a3.add(b3).multiplyScalar(0.5), quat, b3.set(w, length, d));
    const thick = Math.max(w, d),
      list = thick < 0.24 ? this.fittings : thick < 0.7 ? this.loose : this.indices;
    const shape = thick < (this.still ? 0.12 : 0.07) ? stick : pieceFor('beam', w, length, d, tile,
      this.count);
    this.pour(shape, color, m, tile, list);
  }
  rock(x, y, z, w, h, d, yaw = 0, color = 0x88847b, small = false, tile = surface.rock) {
    local.compose(a3.set(x, y, z), quat.setFromEuler(euler.set(0, yaw, 0)), b3.set(w, h, d));
    const shapes = small ? pebbles : boulders;
    const g = shapes[Math.floor(this.rand() * shapes.length)];
    // The small ones along the foot of a village house are left out from afar.
    const list = small && this.still ? this.fittings : this.indices;
    this.pour(g, color, local.clone(), tile, list, Math.max(0.6, Math.max(w, h, d) / 2.4));
  }
  // A curved surface. fn(u, v) returns a point; across × up whole swatches cover it, each split into sub
  // cells. `tone` darkens a point: it is told u, v and how high the point lies in its own swatch.
  sheet(fn, color, tile, o = {}) {
    if (tile === snowy && !this.wintry) return;
    const {
      across = 1,
      rise = 1,
      sub = [1, 1],
      tone,
      both = false,
      flat = false,
      crop = crops[tile] || whole,
      list = this.indices,
    } = o;
    const flip = o.flip ? -1 : 1;
    const [u0, v0, u1, v1] = crop;
    const e = 0.004;
    dye.set(color);
    const base = dye.clone();
    const point = (u, v, out) => out.set(...fn(u, v)).applyMatrix4(this.frame);
    for (let side = 0; side < (both ? 2 : 1); side++) {
      const face = side ? -flip : flip;
      for (let i = 0; i < across; i++)
        for (let j = 0; j < rise; j++) {
          const start = this.count;
          for (let b = 0; b <= sub[1]; b++)
            for (let a = 0; a <= sub[0]; a++) {
              const s = a / sub[0],
                t = b / sub[1];
              const u = (i + s) / across,
                v = (j + t) / rise;
              const su = flat ? (i + 0.5) / across : u,
                sv = flat ? (j + 0.5) / rise : v;
              point(Math.min(1, su + e), sv, b3).sub(point(Math.max(0, su - e), sv, a3));
              point(su, Math.min(1, sv + e), c3).sub(point(su, Math.max(0, sv - e), a3));
              n3.crossVectors(b3, c3);
              if (n3.lengthSq() < 1e-16) n3.copy(up);
              n3.normalize().multiplyScalar(face);
              const q = i % 2 ? 1 - s : s;
              this.vertex(
                point(u, v, a3),
                n3,
                base,
                tone ? tone(u, v, t) : 1,
                u0 + (u1 - u0) * q,
                v0 + (v1 - v0) * t,
                tile,
              );
            }
          const w = sub[0] + 1;
          for (let b = 0; b < sub[1]; b++)
            for (let a = 0; a < sub[0]; a++) {
              const k = start + b * w + a;
              if (face > 0) list.push(k, k + 1, k + w, k + w, k + 1, k + w + 1);
              else list.push(k, k + w, k + 1, k + w, k + w + 1, k + 1);
            }
        }
    }
  }
  // Four leaning walls, built from cells about `cell` metres wide. `top` shrinks or jetties the upper edge,
  // and `slant` tips it: how far it rises for every metre to the right and to the front.
  box(color, x, y, z, w, h, d, o = {}) {
    const { tile = this.tileOf(color), cell = 1.7, top = [w, d], lid = true, bulge = 0, slant = [0, 0] } = o;
    const [tw, td] = top;
    const tip = (a, b) => a * slant[0] + b * slant[1];
    const rise = Math.max(1, Math.round(h / (cell * 0.75)));
    for (let k = 0; k < 4; k++) {
      const odd = k % 2;
      const [run, upper, reach, reachTop] = odd ? [d, td, w, tw] : [w, tw, d, td];
      const [c, s] = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ][k];
      const across = Math.max(1, Math.round(run / cell));
      this.sheet(
        (u, v) => {
          // A wall that swells grows wider too, so that it still meets its neighbours at the corners.
          const swell = bulge * Math.sin(v * Math.PI);
          const a = (u - 0.5) * (run + (upper - run) * v + 2 * swell),
            r = (reach + (reachTop - reach) * v) / 2 + swell,
            p = a * c + r * s,
            q = r * c - a * s;
          return [x + p, y + (h + tip(p, q)) * v, z + q];
        },
        color,
        tile,
        { across, rise, sub: bulge ? [1, 2] : [1, 1], tone: o.tone, crop: o.crop },
      );
    }
    if (lid)
      this.sheet((u, v) => [
        x + (u - 0.5) * tw, y + h + tip((u - 0.5) * tw, (0.5 - v) * td), z - (v - 0.5) * td,
      ], color, tile, {
        across: Math.max(1, Math.round(tw / 2)),
        rise: Math.max(1, Math.round(td / 2)),
      });
  }
  // One board along x with a grain of its own: a quarter of the painted planks. `h` is its upper face.
  board(x, h, z, long, wide, thick = 0.13, dyes = weathered) {
    const color = dyes[Math.floor(this.rand() * dyes.length)],
      q = Math.floor(this.rand() * 4) / 4,
      tone = 0.82 + 0.3 * this.rand(),
      rise = Math.max(1, Math.round(long / (wide * 5))),
      grain = { rise, crop: [q + 0.008, 0.006, q + 0.242, 0.994] },
      end = { crop: [q + 0.01, 0.45, q + 0.24, 0.55], tone: () => 0.7 };
    const at = (v) => x + (0.5 - v) * long;
    this.sheet(
      (u, v) => [at(v), h, z + (0.5 - u) * wide], color, surface.wood, { ...grain, tone: () => tone }
    );
    for (const s of [-1, 1]) {
      const edge = z + (s * wide) / 2;
      this.sheet(
        (u, v) => [at(v), h - thick * u, edge], color, surface.wood,
        { ...grain, tone: () => 0.62, flip: s < 0 }
      );
      this.sheet(
        (u, v) => [x + (s * long) / 2, h - thick * (1 - v), z + (0.5 - u) * wide * s], color, surface.wood,
        end
      );
    }
  }
  // Turned stone, thatch or metal. The profile runs upwards as [height, radius].
  drum(color, x, z, profile, o = {}) {
    const { tile = this.tileOf(color), sides = 12, across = Math.max(2, Math.round(sides / 3)),
      flat = false } = o;
    const each = Math.max(1, Math.round(sides / across)),
      list = o.list ?? (Math.max(...profile.map((p) => p[1])) < 0.5 ? this.loose : this.indices);
    for (let k = 0; k + 1 < profile.length; k++) {
      const [y0, r0] = profile[k],
        [y1, r1] = profile[k + 1];
      this.sheet(
        (u, v) => {
          const a = u * tau,
            r = r0 + (r1 - r0) * v;
          return [x + r * Math.sin(a), y0 + (y1 - y0) * v, z + r * Math.cos(a)];
        },
        color,
        tile,
        { across, sub: [each, 1], flat, tone: o.tone, crop: o.crop, list },
      );
    }
  }
  // Drag a bevelled section along a path of [x, y, z, radius]. Four sides read as timber, more as a branch or
  // horn.
  sweep(path, color, o = {}) {
    const { tile = this.tileOf(color), sides = 4, squash = 1, both = false } = o;
    const thick = Math.max(...path.map((p) => p[3]));
    const list =
      thick < 0.06 ? this.trimmings : thick < 0.14 ? this.fittings : thick < 0.35 ? this.loose : this.indices;
    dye.set(color);
    const base = dye.clone();
    const spots = path.map((p) => new T.Vector3(p[0], p[1], p[2]));
    const tangent = new T.Vector3(),
      side = new T.Vector3(),
      depth = new T.Vector3();
    const rings = [];
    let hint = new T.Vector3(...(o.hint || [0, 0, 1]));
    spots.forEach((p, i) => {
      tangent.subVectors(spots[Math.min(i + 1, spots.length - 1)], spots[Math.max(0, i - 1)]).normalize();
      side.crossVectors(tangent, hint).normalize();
      if (side.lengthSq() < 0.5) side.set(1, 0, 0);
      depth.crossVectors(side, tangent).normalize();
      hint = depth.clone();
      const ring = [];
      for (let k = 0; k <= sides; k++) {
        const a = ((k + 0.5) / sides) * tau;
        const r = path[i][3] * (sides === 4 ? 1.414 : 1);
        const dir = side
          .clone()
          .multiplyScalar(Math.cos(a))
          .addScaledVector(depth, Math.sin(a) * squash);
        ring.push([
          p.clone().addScaledVector(dir, r).applyMatrix4(this.frame),
          dir.transformDirection(this.frame),
        ]);
      }
      rings.push(ring);
    });
    const [u0, v0, u1, v1] = crops[tile] || whole;
    const steps = rings.length - 1;
    // Bark is measured along the wood and repeats. Laid once on every step, it would be squeezed into rings.
    const grain = tile === surface.bark && sides > 4,
      wraps = 2 * Math.max(1, Math.round((thick * tau) / 3.4)),
      long = Math.min(2.1, Math.max(0.5, (2.4 * thick * tau) / wraps)),
      run = [0];
    for (let i = 0; i < steps; i++) run.push(run[i] + spots[i].distanceTo(spots[i + 1]) / long);
    for (let i = 0; i < steps; i++)
      for (let k = 0; k < sides; k++) {
        const quad = [rings[i][k], rings[i][k + 1], rings[i + 1][k], rings[i + 1][k + 1]];
        const start = this.count;
        const facet = n3.crossVectors(
          b3.subVectors(quad[2][0], quad[0][0]),
          c3.subVectors(quad[1][0], quad[0][0]),
        );
        if (facet.lengthSq() < 1e-14) facet.copy(quad[0][1]);
        facet.normalize();
        const flatFace = facet.clone();
        quad.forEach(([p, n], j) => {
          const t = i % 2 ? 1 - (j >> 1) : j >> 1;
          const s = sides === 4 ? j % 2 : ((k + (j % 2)) / sides) * 2;
          const u = sides === 4 ? s : s > 1 ? 2 - s : s;
          this.vertex(
            p,
            sides === 4 ? flatFace : n,
            base,
            tile === glow ? 0.5 : 0.82 + 0.3 * (k % 2) * (sides === 4 ? 1 : 0.3),
            grain ? ((k + (j % 2)) / sides) * wraps : u0 + (u1 - u0) * u,
            grain ? run[i + (j >> 1)] : v0 + (v1 - v0) * t,
            tile,
          );
        });
        list.push(start, start + 2, start + 1, start + 1, start + 2, start + 3);
        if (both) list.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
      }
    for (const end of [0, steps]) {
      // A point needs no cap.
      if (path[end][3] < 0.03) continue;
      const start = this.count,
        away = b3
          .subVectors(rings[end][0][0], rings[end ? steps - 1 : 1][0][0])
          .normalize()
          .clone();
      for (let k = 0; k < sides; k++)
        this.vertex(
          rings[end][k][0],
          away,
          base,
          0.95,
          0.5 + 0.4 * Math.cos((k / sides) * tau),
          0.5 + 0.4 * Math.sin((k / sides) * tau),
          tile,
        );
      for (let k = 1; k + 1 < sides; k++)
        if (end) list.push(start, start + k + 1, start + k);
        else list.push(start, start + k, start + k + 1);
    }
  }
  // Lay separate chunky shingles over a slope. v climbs from the eave to the ridge.
  shingles(fn, color, o = {}) {
    const {
      cols = 12,
      rows = 7,
      thick = 0.13,
      tile = this.tileOf(color),
      wrap = false,
      ragged = 0.35,
      mossy = 0.16,
    } = o;
    const rand = this.rand;
    const base = new T.Color(color),
      moss = new T.Color(o.moss ?? 0x55702f),
      shade = new T.Color();
    const normal = (u, v, out) => {
      const e = 0.01;
      const p = new T.Vector3(...fn(u, Math.min(1, v + e))).sub(new T.Vector3(...fn(u, Math.max(0, v - e))));
      const q = new T.Vector3(...fn(u + e, v)).sub(new T.Vector3(...fn(u - e, v)));
      out.crossVectors(q, p).normalize();
      return o.flip ? out.negate() : out;
    };
    const raised = (lift) => (u, v) => {
      const n = normal(u, v, new T.Vector3());
      return new T.Vector3(...fn(u, v)).addScaledVector(n, lift).toArray();
    };
    // Dark boards underneath fill the gaps, and cast the roof's shadow in place of every single shingle. Most
    // roofs swing up towards their gables. Laid in long pieces, the boards would cut through the shingles
    // there. `open` is their colour where one stands under the roof and looks up at them.
    const seen = o.open !== undefined,
      boards = seen ? new T.Color(o.open)
        : this.still ? new T.Color(ink.oak).multiplyScalar(0.62) : base.clone().multiplyScalar(0.3);
    this.sheet(raised(-0.03), boards.getHex(), seen ? surface.wood : plain, {
      sub: this.still ? [6, 4] : [10, Math.max(4, rows - 3)],
      flip: o.flip,
      both: true,
      list: this.indices === this.loose ? this.loose : this.under,
    });
    // From afar one sheet stands for them all. Roofs without a painted tile keep their rows as bands of
    // shade.
    const banded = tile < 0 || tile === surface.hair;
    // In a village it comes down at the ridge, where it meets the other slope.
    const laid = this.still ? (u, v) => raised(thick * (1 - v ** 6))(u, v) : raised(thick);
    this.sheet(laid, base.clone().multiplyScalar(banded ? 0.8 : 1).getHex(), tile, {
      across: Math.max(2, Math.round(cols / (banded && !this.still ? 2 : 4))),
      rise: banded ? (this.still ? 2 : rows) : Math.max(1, Math.round(rows / 5)),
      sub: banded && !this.still ? [1, 1] : [2, 2],
      tone: banded && !this.still ? (u, v, t) => 1 - 0.42 * t : undefined,
      flip: o.flip,
      // Of a village roof one sees the other slope from below, through the open gable.
      both: this.still,
      list: this.distant,
    });
    const corner = (u, v, lift) => {
      const n = normal(u, v, new T.Vector3());
      return new T.Vector3(...fn(u, v)).addScaledVector(n, lift);
    };
    for (let k = 0; k < rows; k++) {
      const taper = o.taper ? 1 - (k / rows) * o.taper : 1;
      const n = Math.max(3, Math.round(cols * taper));
      const shift = wrap ? (k % 2) * 0.5 : 0;
      const edges = [];
      for (let i = 0; i <= n; i++) {
        const jitter = i === 0 || i === n ? 0 : (rand() - 0.5) * 0.36;
        edges.push((i + shift + jitter + (!wrap && k % 2 && i && i < n ? 0.4 : 0)) / n);
      }
      if (wrap) edges[n] = edges[0] + 1;
      for (let i = 0; i < n; i++) {
        const v0 = Math.max(0, (k - 0.16 - rand() * ragged * 0.55) / rows),
          v1 = Math.min(1, (k + 1.12) / rows);
        const gap = 0.02 / n;
        const u0 = edges[i] + gap,
          u1 = edges[i + 1] - gap;
        const lift = thick * (0.92 + rand() * 0.45);
        const mid = (u0 + u1) / 2;
        const quad = [
          corner(u0, v0, lift),
          corner(mid, Math.max(0, v0 - 0.05 / rows), lift * 1.16),
          corner(u1, v0, lift),
          corner(u0, v1, 0.02),
          corner(u1, v1, 0.02),
        ];
        const under = [corner(u0, v0, 0), corner(mid, Math.max(0, v0 - 0.05 / rows), 0), corner(u1, v0, 0)];
        const face = normal(mid, (v0 + v1) / 2, new T.Vector3()).transformDirection(this.frame);
        // The butt end faces down the slope. It takes half of its light from above, or it would look like a
        // slot.
        const down = new T.Vector3().subVectors(quad[1], corner(mid, v1, 0)).transformDirection(this.frame);
        down.addScaledVector(face, 0.75).normalize();
        shade.copy(base).lerp(moss, rand() < mossy ? 0.35 + rand() * 0.35 : 0);
        shade.multiplyScalar(0.72 + rand() * 0.5);
        const cu = rand() * 0.62,
          cv = 0.05 + rand() * 0.55;
        const start = this.count;
        const put = (p, m, tone, u, v) =>
          this.vertex(p.clone().applyMatrix4(this.frame), m, shade, tone, cu + u * 0.36, cv + v * 0.36, tile);
        put(quad[0], face, 1.12, 0, 0);
        put(quad[1], face, 1.22, 0.5, 0);
        put(quad[2], face, 1.12, 1, 0);
        put(quad[3], face, 0.62, 0, 1);
        put(quad[4], face, 0.62, 1, 1);
        put(quad[0], down, 0.88, 0, 0.2);
        put(quad[1], down, 0.94, 0.5, 0.2);
        put(quad[2], down, 0.88, 1, 0.2);
        put(under[0], down, 0.42, 0, 0);
        put(under[1], down, 0.42, 0.5, 0);
        put(under[2], down, 0.42, 1, 0);
        const list = [0, 1, 3, 1, 4, 3, 1, 2, 4, 8, 6, 5, 8, 9, 6, 9, 7, 6, 9, 10, 7];
        if (o.flip) list.reverse();
        for (const j of list) this.trimmings.push(start + j);
      }
    }
  }
  // Leaves strewn over any surface function, densest near its middle. Creepers use painted sprays. Petals in
  // a window box and the giant foliage of the skyline are single folded blades.
  leaves(fn, count, o = {}) {
    const { size = 0.2, tints = [0x4f7a2c, 0x6d9a38, 0x35602c, 0x87a944], spread = 1 } = o;
    const rand = this.rand;
    const painted = size >= 0.18 && size < 1;
    const p = new T.Vector3(),
      n = new T.Vector3(),
      side = new T.Vector3(),
      tip = new T.Vector3();
    if (painted) this.canopy ??= new Canopy();
    for (let i = 0; i < (painted ? count * 0.62 : count) * this.lean; i++) {
      const u = T.MathUtils.clamp(0.5 + (rand() + rand() - 1) * 0.5 * spread, 0, 1),
        v = rand();
      p.set(...fn(u, v));
      n.set(...fn(Math.min(1, u + 0.01), v))
        .sub(p)
        .cross(c3.set(...fn(u, Math.min(1, v + 0.01))).sub(p))
        .normalize();
      if (!Number.isFinite(n.x) || n.lengthSq() < 0.5) n.set(0, 1, 0);
      // Creepers lie on top of whatever they cover, never beneath it.
      if (n.y < -0.2) n.negate();
      const s = (size * (0.6 + rand() * 0.8)) / Math.sqrt(this.lean),
        a = rand() * tau;
      const tint = tints[Math.floor(rand() * tints.length)];
      if (painted) {
        // Tip each spray away from the wall, so that no two lie in one plane.
        n.x += (rand() - 0.5) * 0.9;
        n.y += (rand() - 0.5) * 0.9;
        n.z += (rand() - 0.5) * 0.9;
        n.normalize();
      }
      side.crossVectors(n, up);
      if (side.lengthSq() < 0.01) side.set(1, 0, 0);
      side.normalize();
      tip.crossVectors(side, n).normalize();
      const x = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(tip, Math.sin(a));
      const y = tip
        .clone()
        .multiplyScalar(Math.cos(a))
        .addScaledVector(side, -Math.sin(a))
        .multiplyScalar(-1);
      const root = p.clone().addScaledVector(n, 0.03 + rand() * 0.09);
      const facing = n.clone().addScaledVector(x, 0.3).normalize().transformDirection(this.frame);
      if (painted) {
        const { cut, tint: wash } = sprayFor(tint);
        const wide = s * 3.1 * this.frame.getMaxScaleOnAxis();
        x.transformDirection(this.frame).multiplyScalar(wide);
        y.transformDirection(this.frame).multiplyScalar(wide);
        root.applyMatrix4(this.frame).addScaledVector(y, -0.5);
        dye.copy(wash).multiplyScalar(0.55 + rand() * 0.45);
        this.canopy.card(root, x, y, cut, facing, [dye.clone().multiplyScalar(0.72), dye], [0.15, 0.3], 0);
        continue;
      }
      const lift = 0.35 * s;
      dye.set(tint).multiplyScalar(0.72 + rand() * 0.6);
      const c = dye.clone();
      const start = this.count;
      const put = (dx, dy, dz, tone) =>
        this.vertex(
          root
            .clone()
            .addScaledVector(x, dx * s)
            .addScaledVector(y, dy * s)
            .addScaledVector(n, dz * lift)
            .applyMatrix4(this.frame),
          facing,
          c,
          tone,
          0,
          0,
          plain,
        );
      put(0, -0.5, 0, 0.6);
      put(0.42, 0.02, 1, 1.05);
      put(-0.42, 0.02, 1, 0.9);
      put(0, 0.62, 0.3, 1.35);
      this.trimmings.push(start, start + 1, start + 3, start, start + 3, start + 2);
    }
  }
  // With `light` nothing in it is a wall.
  mesh(material, light = false) {
    const g = new T.BufferGeometry();
    const n = this.count * 3,
      airy = [this.trimmings, this.fittings, this.loose, ...(light ? [this.under, this.indices] : [])],
      things = this.told ? [] : thingsOf(this, airy, (this.told = new Uint8Array(this.count)));
    if (this.cloth && !this.cloth.told) {
      const { cloth } = this;
      cloth.told = new Uint8Array(cloth.count);
      thingsOf(cloth, [cloth.trimmings, cloth.fittings, cloth.loose, cloth.under, cloth.indices], cloth.told, things);
    }
    // A quarter more on the number of the paint marks what may step aside for the lens, and a little more says
    // which thing it belongs to (aside.js).
    for (const list of airy)
      for (const v of list)
        this.coords[v * 3 + 2] = Math.floor(this.coords[v * 3 + 2] + 0.5) + 0.25 + this.told[v] / 1024;
    g.setAttribute('position', new T.BufferAttribute(this.points.slice(0, n), 3));
    g.setAttribute('normal', new T.BufferAttribute(this.bends.slice(0, n), 3));
    g.setAttribute('color', new T.BufferAttribute(this.dyes.slice(0, n), 3));
    const coords = this.coords.slice(0, n);
    // A sixteenth less marks whatever is sheltered.
    for (const [from, to] of this.dry) for (let i = from; i < to; i++) coords[i * 3 + 2] -= 1 / 16;
    g.setAttribute('paintUV', new T.BufferAttribute(coords, 3));
    // One index buffer serves five views: everything up close, what throws a shadow, walls alone for the
    // lens, all but the trimmings, with painted roofs, from some way off, and from far away no slender parts
    // either.
    const parts = [this.trimmings, this.fittings, this.loose, this.under, this.indices, this.distant];
    const [fine, slim, loose, under, walls, last] = parts.map((p) => p.length),
      solid = under + walls;
    const list = new Uint32Array(fine + slim + loose + solid + last);
    let end = 0;
    for (const p of parts) {
      list.set(p, end);
      end += p.length;
    }
    g.setIndex(new T.BufferAttribute(list, 1));
    g.computeBoundingSphere();
    const mesh = new T.Mesh(g, material);
    mesh.userData.things = things;
    // 0 is near, 1 some way off, 2 far away. A village has many houses, and only the nearest throw the
    // shadows of their posts.
    let far = 0;
    const thrifty = this.still;
    const range = () => {
      if (far) g.setDrawRange(far > 1 ? fine + slim : fine, Infinity);
      else g.setDrawRange(0, end - last);
    };
    range();
    // Everything here is drawn where it stands, so the sphere needs no matrix.
    mesh.userData.simplify = (eye, near = 24, wide = 55) => {
      const gap = eye.distanceTo(g.boundingSphere.center) - g.boundingSphere.radius;
      far = gap > wide ? 2 : gap > near ? 1 : 0;
      range();
    };
    // Where the boards beneath the shingles lie among the faces: from above nobody sees them.
    mesh.userData.parts = { fine, slim, loose, under, walls, last };
    mesh.castShadow = mesh.receiveShadow = true;
    // cover.js asks for the walls in the same way, but without a renderer.
    mesh.onBeforeShadow = (renderer) =>
      renderer && far < (thrifty ? 1 : 2)
        ? g.setDrawRange(fine + slim, loose + solid)
        : g.setDrawRange(fine + slim + loose, solid);
    mesh.onAfterShadow = range;
    return mesh;
  }
}
