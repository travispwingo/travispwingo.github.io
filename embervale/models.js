import * as T from './lib/three.module.min.js';
import { coat, texture, swatch, surface } from './paint.js';

// A fitted mantle with a flared scalloped hem and deep vertical fabric folds.
const mantle = new T.PlaneGeometry(1, 1, 18, 12);
const vertices = mantle.attributes.position;
for (let i = 0; i < vertices.count; i++) {
  const u = vertices.getX(i),
    v = 0.5 - vertices.getY(i);
  vertices.setXYZ(
    i,
    u * (0.61 + 0.38 * v),
    0.5 - v + 0.15 * v * v * Math.abs(u),
    0.26 * u * u - 0.21 * v - 0.11 * v * v + (0.018 + 0.034 * v) * Math.cos(29 * u),
  );
}

// Cross sections run crown to base. The last three fields shift the centre
// and paint a band of local shadow or highlight directly into the vertices.
function sculpt(sides, rings) {
  const geo = new T.PlaneGeometry(1, 1, sides, rings.length - 1);
  const { position, uv } = geo.attributes;
  const light = [];
  for (let i = 0; i < position.count; i++) {
    const [y, w, d, x = 0, z = 0, tone = 1] = rings[Math.floor(i / (sides + 1))];
    const a = (uv.getX(i) - 0.5) * Math.PI * 2;
    position.setXYZ(i, x + w * 0.5 * Math.sin(a), y, z + d * 0.5 * Math.cos(a));
    light.push(tone);
  }
  geo.setAttribute('tone', new T.Float32BufferAttribute(light, 1));
  return geo;
}
const shapes = {
  mantle,
  head: sculpt(12, [
    [0.5, 0.06, 0.05],
    [0.405, 0.75, 0.83],
    [0.19, 0.97, 1],
    [0.052, 0.98, 0.963, 0, 0, 0.83],
    [-0.065, 0.92, 0.93, 0, 0.02, 1.12],
    [-0.256, 0.816, 0.79, 0, 0.055],
    [-0.436, 0.52, 0.486, 0, 0.152, 0.86],
    [-0.5, 0.16, 0.252, 0, 0.232, 0.52],
  ]),
  // Long tapered curves catch the key light along the bend of each lock.
  lock: sculpt(7, [
    [0.5, 0.034, 0.04, -0.17, 0, 0.65],
    [0.385, 0.83, 0.74, -0.11, 0, 0.84],
    [0.207, 1, 1, 0.047, 0.06, 1.35],
    [0.018, 0.917, 0.894, 0.123, 0.024, 1.04],
    [-0.19, 0.716, 0.699, -0.04, -0.088, 0.68],
    [-0.347, 0.506, 0.383, -0.157, 0.026, 0.99],
    [-0.5, 0.021, 0.033, 0.201, 0.18, 1.13],
  ]),
  ear: sculpt(7, [
    [0.5, 0.021, 0.021, 0, -0.41],
    [0.255, 0.292, 0.25, 0, -0.228],
    [-0.022, 0.74, 0.672, 0, -0.035],
    [-0.26, 1, 1, 0, 0, 0.89],
    [-0.5, 0.155, 0.283, 0, 0.074, 0.68],
  ]),
  crest: sculpt(8, [
    [0.5, 0.015, 0.026, 0, 0.36],
    [0.104, 0.74, 0.693, 0, -0.021, 1.31],
    [-0.17, 1, 0.836],
    [-0.441, 0.628, 0.586, 0, 0, 0.67],
    [-0.5, 0.152, 0.23, 0, 0.095, 0.46],
  ]),
  cuirass: sculpt(12, [
    [0.5, 0.48, 0.64],
    [0.391, 0.88, 0.848],
    [0.114, 1, 1, 0, 0.038],
    [-0.134, 0.854, 0.865],
    [-0.391, 0.661, 0.736, 0, 0, 0.67],
    [-0.5, 0.715, 0.891],
  ]),
  spaulder: sculpt(10, [
    [0.5, 0.06, 0.06],
    [0.413, 0.674, 0.653],
    [0.178, 0.934, 0.898],
    [-0.104, 1, 1],
    [-0.405, 1.077, 1.017, 0, 0, 0.84],
    [-0.5, 0.357, 0.387, 0, 0, 0.38],
  ]),
  detail: new T.SphereGeometry(0.5, 7, 5),
  orb: new T.SphereGeometry(0.5, 12, 9),
  cube: new T.BoxGeometry(),
  ball: new T.DodecahedronGeometry(0.5),
  stone: new T.IcosahedronGeometry(0.5),
  cone: new T.ConeGeometry(0.5, 1, 7),
  spire: new T.ConeGeometry(0.5, 1, 4),
  drum: new T.CylinderGeometry(0.5, 0.5, 1, 9),
  taper: new T.CylinderGeometry(0.4, 0.5, 1, 8),
  gem: new T.OctahedronGeometry(0.5),
  tile: new T.PlaneGeometry(1, 1),
  disk: new T.CircleGeometry(0.5, 14),
};
const matrix = new T.Matrix4(),
  color = new T.Color(),
  pt = new T.Vector3(),
  q = new T.Quaternion(),
  angles = new T.Euler(),
  size = new T.Vector3();
const flat = new T.MeshStandardMaterial({
  vertexColors: true,
  metalness: 0.08,
  roughness: 0.62,
  side: T.DoubleSide,
});
// Cached props outlive their viewport. Their shader's atlas belongs to the
// renderer and is invisible to the usual material.map disposal pass.
const pigments = new WeakMap();
flat.onBeforeCompile = (shader, renderer) => {
  if (!pigments.has(renderer)) pigments.set(renderer, texture('materials'));
  coat(shader, pigments.get(renderer));
};
export function disposeModelTexture(renderer) {
  const atlas = pigments.get(renderer);
  pigments.delete(renderer);
  atlas?.dispose();
}
const radiant = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
const shadowMaterial = new T.MeshBasicMaterial({
  color: 0x192240,
  transparent: true,
  opacity: 0.26,
  depthWrite: false,
  side: T.DoubleSide,
});
// Merge all the little painted shapes in a prop into a single draw.
export class Model {
  constructor() {
    this.points = [];
    this.uv = [];
    this.colors = [];
    this.indices = [];
  }
  part(type, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, tile = swatch(c)) {
    const g = shapes[type],
      v = g.attributes.position;
    const offset = this.points.length / 3;
    matrix.compose(pt.set(x, y, z), q.setFromEuler(angles.set(rx, ry, rz)), size.set(w, h, d));
    color.set(c);
    for (let i = 0; i < v.count; i++) {
      pt.fromBufferAttribute(v, i).applyMatrix4(matrix);
      this.uv.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i), tile);
      this.points.push(pt.x, pt.y, pt.z);
      const tone = g.attributes.tone?.getX(i) ?? 1;
      this.colors.push(color.r * tone, color.g * tone, color.b * tone);
    }
    for (let i = 0; i < (g.index?.count ?? v.count); i++)
      this.indices.push(offset + (g.index ? g.index.getX(i) : i));
  }
  mesh(material = flat) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.setAttribute('paintUV', new T.Float32BufferAttribute(this.uv, 3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return new T.Mesh(g, material);
  }
}
export const blob = (r = 1) => {
  const s = new T.Mesh(shapes.disk, shadowMaterial);
  s.rotation.x = -Math.PI / 2;
  s.position.y = 0.045;
  s.scale.set(r, r * 0.82, 1);
  return s;
};
const cache = new Map();
export function prop(key, draw, glow = false) {
  if (!cache.has(key)) {
    const model = new Model();
    draw(model.part.bind(model));
    cache.set(key, model.mesh(glow ? radiant : flat));
  }
  const mesh = cache.get(key).clone();
  mesh.castShadow = true;
  return mesh;
}
const gold = 0xefad40,
  leather = 0x59332a,
  ink = 0x171829;
const skin = [0xf3b588, 0xffc396, 0x82b35a, 0xda8e62],
  hair = [0x573329, 0xe8b45f, 0x211830, 0xd05a20];
const cloth = [0x254ba9, 0x267248, 0x713bb4, 0xe5d2a3];
const trim = [0xb1cce2, 0x814a2f, 0x3982c5, 0xffba50];
// The actor faces +Z. Its limbs pivot at the hip and shoulder, and its mantle at the collar.
export function person(race, job, worn = [], ghost = false) {
  const group = new T.Group(),
    elf = race === 1,
    orc = race === 2,
    dwarf = race === 3;
  const key = [race, job, ...[0, 1, 2, 3].map((slot) => Number(worn[slot] != null)), ghost].join();
  const plate = worn[0] != null ? 0xf1bd5d : trim[job],
    fabric = ghost ? 0x79eaf5 : cloth[job];
  const flesh = skin[race],
    mane = hair[race],
    jewel = [0x56c8ff, 0x65ffcd, 0xdd94ff, 0xffe395][job];
  const actor = (id, draw) => {
    const section = prop(id + key, draw, ghost);
    group.add(section);
    return section;
  };
  group.userData.torso = actor('body', (p) => {
    const etched = worn[2] != null ? 0x9cfbff : jewel;
    const dark = 0x2e2230;
    const tint = (value) => new T.Color(mane).multiplyScalar(value);
    p('taper', fabric, 0, 1.015, 0, 0.634, 0.464, 0.471);
    p('cuirass', plate, 0, 1.441, 0, 0.759, 0.626, 0.472, 0, 0, 0, surface.armor);
    for (let i = 0; i < 3; i++) {
      p(
        'taper',
        plate,
        0,
        1.209 + 0.096 * i,
        0,
        0.589 + 0.044 * i,
        0.128,
        0.404 + 0.024 * i,
        Math.PI,
        0,
        0,
        surface.armor,
      );
      p('drum', gold, 0, 1.165 + 0.096 * i, 0, 0.526 + 0.051 * i, 0.025, 0.371 + 0.031 * i);
    }
    p('mantle', fabric, 0, 0.828, 0.255, 0.498, 0.641, 0.08, 0, 0, 0, surface.crest);
    p('drum', dark, 0, 1.105, 0, 0.631, 0.139, 0.485);
    p('cube', gold, 0, 1.106, 0.247, 0.17, 0.132, 0.056);
    p('gem', etched, 0, 1.106, 0.281, 0.093, 0.11, 0.042);
    p('drum', flesh, 0, 1.806, 0, 0.211, 0.256, 0.208);
    p('taper', fabric, 0, 1.731, 0, 0.523, 0.147, 0.416, Math.PI);
    p('drum', gold, 0, 1.744, 0, 0.516, 0.026, 0.437);
    p('gem', gold, 0, 1.56, 0.258, 0.259, 0.31, 0.089);
    p('gem', etched, 0, 1.56, 0.297, 0.149, 0.206, 0.071);
    // An angular jaw, eye sockets, lower lip and cheek planes under swept hair.
    const width = orc ? 0.432 : dwarf ? 0.402 : elf ? 0.344 : 0.366;
    const cheek = orc ? 0x678c50 : dwarf ? 0xba6447 : 0xdb8a70;
    const brow = elf ? 0x995b2c : tint(0.7);
    p('head', flesh, 0, 2.038, 0.013, width, 0.435, 0.376);
    p('detail', cheek, 0, 1.94, 0.172, 0.098, 0.034, 0.023);
    p('detail', orc ? 0x333621 : 0x873c3b, 0, 1.945, 0.181, 0.105, 0.011, 0.015);
    p('detail', flesh, 0, 2.022, 0.198, 0.043, 0.105, 0.05, 0.253);
    p('detail', flesh, 0, 1.994, 0.207, orc ? 0.098 : 0.062, 0.041, 0.047);
    p('orb', tint(0.67), 0, 2.148, -0.034, width + 0.054, 0.286, 0.398);
    p('orb', tint(0.59), 0, 2.044, -0.117, width + 0.016, 0.402, 0.245);
    if (orc) {
      p('detail', flesh, 0, 1.915, 0.123, 0.34, 0.182, 0.186);
      p('detail', 0x3a482b, 0, 1.949, 0.211, 0.191, 0.018, 0.023);
      p('drum', 0xa23724, 0, 2.278, -0.085, 0.145, 0.113, 0.153);
      p('drum', gold, 0, 2.298, -0.085, 0.152, 0.032, 0.159);
      for (let i = -1; i <= 1; i++)
        p(
          'lock',
          tint(i === 0 ? 1.76 : 1.01),
          i * 0.073,
          2.214,
          -0.266,
          0.132,
          0.519,
          0.166,
          0.759,
          0,
          -i * 0.257,
        );
    }
    const long = elf ? 0.897 : dwarf ? 0.481 : orc ? 0.244 : 0.39;
    for (let i = -3; i <= 3; i++) {
      const k = i / 3,
        length = long * (1 - 0.199 * k * k + 0.073 * Math.sin(i * 4));
      const tone = 0.716 + 0.186 * Math.cos(i * 3);
      p(
        'lock',
        tint(tone),
        0.157 * k,
        2.248 - length * 0.466,
        -0.203 + 0.129 * k * k,
        0.165,
        length,
        0.149,
        elf ? 0.317 : 0.284,
        0,
        k * 0.164,
      );
      // A second swept layer breaks the part and overlaps the long outer curls.
      p(
        'lock',
        tint(1.125 + 0.214 * Math.cos(i * 5)),
        0.121 * k,
        2.128 - 0.033 * k * k,
        -0.198 + 0.062 * k * k,
        0.132,
        0.367 + 0.085 * Math.cos(i),
        0.143,
        0.446,
        0,
        0.614 * k + 0.199,
      );
    }
    if (!elf && !orc) {
      p('detail', tint(0.56), 0, 1.88, 0.125, 0.3, 0.149, 0.171);
      for (let i = -2; i <= 2; i++) {
        const length = (dwarf ? 0.551 : 0.191) - Math.abs(i) * (dwarf ? 0.092 : 0.033);
        p(
          'lock',
          tint(0.978 + 0.223 * Math.cos(i * 5)),
          0.061 * i,
          1.942 - length * 0.47,
          0.176,
          0.12,
          length,
          0.157,
          dwarf ? -0.357 : -0.11,
          0,
          -0.105 * i,
        );
        if (dwarf && i % 2 === 0)
          p('drum', gold, i * 0.05, 2.009 - length, 0.169 + length * 0.306, 0.105, 0.043, 0.109);
      }
    }
    if (worn[3] != null) {
      p('drum', gold, 0, 2.151, -0.006, width + 0.071, 0.046, 0.391);
      p('gem', etched, 0, 2.156, 0.19, 0.093, 0.119, 0.057);
    }
    for (const side of [-1, 1]) {
      const eye = width * 0.199 * side;
      p('detail', cheek, eye * 1.18, 2.019, 0.169, 0.098, 0.039, 0.019, 0, 0.44 * side, 0.223 * side);
      p('detail', ink, eye, 2.051, 0.178, 0.093, 0.039, 0.023, 0, 0.401 * side, 0.169 * side);
      p('detail', 0xfff1cf, eye, 2.047, 0.183, 0.081, 0.028, 0.021, 0, 0.403 * side, 0.141 * side);
      p('detail', elf ? 0x126c56 : orc ? 0xaa4d1b : ink, eye * 0.95, 2.047, 0.194, 0.032, 0.033, 0.017);
      p('detail', 0xffffe8, eye * 0.95 - 0.006, 2.054, 0.201, 0.008, 0.008, 0.005);
      p(
        'detail',
        brow,
        eye * 1.093,
        2.081,
        0.177,
        0.131,
        orc ? 0.047 : 0.026,
        0.035,
        0,
        0.387 * side,
        0.239 * side,
      );
      if (!elf && !orc) {
        p('lock', tint(0.975), 0.076 * side, 1.936, 0.192, 0.069, 0.191, 0.068, 0.182, 0, side * 1.147);
      }
      if (elf || orc) {
        const length = elf ? 0.365 : 0.264;
        const tilt = side * (elf ? -0.957 : -1.195);
        p('ear', flesh, side * 0.258, 2.059, -0.028, 0.144, length, 0.113, -0.27, 0, tilt);
        p('ear', cheek, side * 0.255, 2.063, 0.018, 0.083, length * 0.776, 0.049, -0.239, 0, tilt);
        p('gem', gold, side * 0.201, 1.969, 0.019, 0.051, 0.119, 0.049);
        p('gem', etched, side * 0.201, 1.94, 0.034, 0.031, 0.057, 0.026);
      } else p('detail', flesh, side * width * 0.486, 2.022, 0, 0.069, 0.14, 0.126);
      if (orc) {
        p('crest', 0xfff1cc, 0.121 * side, 1.993, 0.208, 0.068, 0.174, 0.072, -0.21, 0, -side * 0.211);
      } else {
        p(
          'lock',
          tint(1.14),
          side * 0.171,
          2.058,
          0.073,
          0.078,
          elf ? 0.455 : 0.227,
          0.128,
          0.102,
          0,
          side * 0.152,
        );
        for (let j = 0; j < 3; j++) {
          p(
            'lock',
            tint(1.258 - 0.192 * j),
            (0.099 + j * 0.032) * side,
            2.205 - 0.032 * j,
            0.099 - 0.041 * j,
            0.119,
            0.296,
            0.117,
            0.517,
            0,
            side * (1.191 - j * 0.124),
          );
        }
      }
      if (worn[3] != null)
        p('crest', gold, 0.152 * side, 2.18, 0.108, 0.089, 0.236, 0.111, 0, 0, -side * 0.605);
      // Layered pauldrons flare away from the collar. Each class has a signature silhouette.
      const bulk = [1.133, 0.943, 0.977, 1.048][job];
      for (let i = 0; i < 3; i++) {
        const x = side * (0.458 - i * 0.046),
          y = 1.562 + i * 0.084,
          w = (0.426 - i * 0.034) * bulk;
        p('spaulder', dark, x, y - 0.017, 0, w, 0.14, w * 1.134, 0, 0, -side * 0.346);
        p('spaulder', gold, x, y + 0.009, 0, w, 0.136, w * 1.14, 0, 0, -side * 0.346);
        p(
          'spaulder',
          plate,
          x,
          y + 0.046,
          0,
          w * 0.928,
          0.161,
          w * 1.053,
          0,
          0,
          -side * 0.346,
          surface.armor,
        );
      }
      const plume = [0.234, 0.266, 0.398, 0.303][job];
      for (let j = 0; j < 3; j++) {
        const accent =
          job === 2 ? (j === 1 ? 0xab75ed : jewel) : job === 1 ? 0x459660 : job === 3 ? 0xffedbd : 0xfac674;
        const x = (0.399 + 0.054 * j) * side,
          y = 1.768 - 0.039 * j,
          tilt = -side * (0.441 + j * 0.306);
        p('crest', gold, x, y, -0.068, 0.156, plume, 0.239, 0.09, 0, tilt);
        p('crest', accent, x + 0.012 * side, y + 0.006, -0.103, 0.103, plume * 0.97, 0.216, 0.09, 0, tilt);
      }
      for (const z of [-0.231, 0.231]) {
        p('gem', gold, 0.442 * side, 1.663, z, 0.161, 0.236, 0.091, 0, 0, -0.32 * side);
        p('gem', jewel, 0.442 * side, 1.663, z * 1.118, 0.097, 0.147, 0.069, 0, 0, -0.32 * side);
      }
      p('detail', gold, 0.189 * side, 1.585, 0.212, 0.074, 0.376, 0.081, 0, 0.132 * side, -side * 1.12);
      p('spaulder', plate, 0.249 * side, 1.011, 0, 0.238, 0.259, 0.434, 0, 0, side * 0.254, surface.armor);
    }
    if (job === 1) {
      p('taper', leather, -0.333, 1.45, -0.382, 0.221, 0.72, 0.225, 0.14, 0, 0.295);
      p('drum', gold, -0.432, 1.781, -0.334, 0.205, 0.054, 0.207, 0.14, 0, 0.295);
      for (let i = -1; i <= 1; i++) {
        const x = -0.474 + i * 0.064,
          y = 1.926 + 0.04 * Math.cos(i * 3);
        p('drum', gold, x, y, -0.329, 0.021, 0.4, 0.023, 0, 0, 0.29 - i * 0.08);
        p('gem', 0xe19e44, x - 0.049, y + 0.165, -0.321, 0.065, 0.17, 0.051, 0, 0, 0.29 - i * 0.08);
      }
    }
  });
  const cloak = actor('cloak', (p) => {
    const length = [1.324, 1.12, 1.48, 1.46][job];
    p('mantle', fabric, 0, -length * 0.485, 0, job === 1 ? 0.911 : 1.083, length, 1, 0, 0, 0, surface.crest);
    p('gem', gold, 0, -0.127, -0.081, 0.168, 0.261, 0.078);
    p('gem', jewel, 0, -0.129, -0.116, 0.109, 0.171, 0.058);
  });
  cloak.position.set(0, 1.743, -0.241);
  group.userData.cloak = cloak;
  group.userData.torso.add(cloak);
  const feet = (group.userData.feet = []),
    arms = (group.userData.arms = []);
  for (const side of [-1, 1]) {
    const leg = actor('boot', (p) => {
      const boot = worn[1] != null ? gold : plate;
      p('orb', ink, 0, -0.23, 0, 0.264, 0.644, 0.297);
      p('taper', leather, 0, -0.686, -0.023, 0.21, 0.528, 0.207, Math.PI);
      p('spaulder', boot, 0, -0.652, -0.011, 0.23, 0.416, 0.252, Math.PI, 0, 0, surface.armor);
      p('gem', gold, 0, -0.507, 0.116, 0.264, 0.355, 0.146);
      p('gem', boot, 0, -0.503, 0.145, 0.224, 0.286, 0.123, 0, 0, 0, surface.armor);
      p('drum', gold, 0, -0.599, 0, 0.244, 0.046, 0.259);
      p('orb', 0x2e2026, 0, -0.897, 0.065, 0.24, 0.215, 0.392);
      p('detail', boot, 0, -0.893, 0.174, 0.243, 0.169, 0.235, 0, 0, 0, surface.armor);
    });
    leg.position.set(side * 0.151, 1, 0);
    feet.push(leg);
    const arm = actor('arm' + side, (p) => {
      p('orb', fabric, side * 0.043, -0.145, -0.039, 0.226, 0.457, 0.224, 0.28, 0, side * 0.14);
      p(
        'taper',
        plate,
        side * 0.087,
        -0.44,
        0.032,
        0.241,
        0.302,
        0.24,
        -0.48,
        0,
        0.091 * side,
        surface.armor,
      );
      p('drum', gold, side * 0.095, -0.549, 0.094, 0.209, 0.055, 0.219, -0.48);
      p('detail', 0x412a2a, side * 0.103, -0.652, 0.139, 0.186, 0.211, 0.205);
      p('detail', leather, side * 0.056, -0.617, 0.2, 0.087, 0.133, 0.084, -0.166);
      p('gem', gold, side * 0.188, -0.456, 0.036, 0.072, 0.239, 0.176, -0.51);
      p('gem', jewel, side * 0.213, -0.456, 0.036, 0.048, 0.142, 0.105, -0.51);
      if (side === -1) {
        if (job >= 2) {
          p('drum', leather, -0.118, -0.347, 0.153, 0.062, 2.019, 0.062);
          p('taper', gold, -0.118, 0.561, 0.153, 0.132, 0.22, 0.132);
          p('gem', jewel, -0.118, 0.858, 0.153, 0.238, 0.445, 0.238);
          for (const i of [-1, 1])
            p('cone', gold, -0.118 + i * 0.12, 0.742, 0.153, 0.063, 0.39, 0.07, 0, 0, -0.35 * i);
        } else if (job === 1) {
          for (const i of [-1, 1]) {
            p('drum', gold, -0.122, -0.65 + i * 0.286, 0.239, 0.048, 0.63, 0.061, i * 0.37);
            p(
              'cone',
              0x734430,
              -0.122,
              -0.65 + i * 0.71,
              0.22,
              0.071,
              0.401,
              0.086,
              i === 1 ? -0.61 : Math.PI + 0.61,
            );
          }
        } else {
          p('gem', 0xc9e6ff, -0.11, -0.177, 0.491, 0.154, 1.27, 0.107, 0.67);
          p('cube', gold, -0.11, -0.591, 0.201, 0.399, 0.066, 0.097);
        }
      } else if (job === 0) {
        p('drum', gold, 0.177, -0.45, 0.147, 0.805, 0.087, 0.805, 0, 0, Math.PI / 2);
        p('orb', fabric, 0.219, -0.45, 0.147, 0.159, 0.747, 0.747, 0, 0, 0, surface.armor);
        p('gem', gold, 0.286, -0.45, 0.147, 0.112, 0.537, 0.308);
      }
    });
    arm.position.set(side * 0.398, 1.592, 0);
    group.userData.torso.add(arm);
    arms.push(arm);
  }
  const scale = [1, 1.025, 1.096, 0.795][race];
  group.scale.set(scale * (dwarf ? 1.29 : orc ? 1.12 : elf ? 0.898 : 1), scale, scale);
  return group;
}
export function animate(model, t, moving, riding = false, sinceCast = 1) {
  const { torso, arms, feet, cloak, tail, hover, hop } = model.userData;
  if (tail) tail.rotation.y = Math.sin(t * 4.1) * (moving ? 0.32 : 0.135);
  if (hover) hover.position.y = 0.21 + 0.15 * Math.sin(t * 3.7);
  if (hop) hop.position.y = moving ? 0.368 * Math.abs(Math.sin(t * 6)) : 0.037 * Math.sin(t * 2.7);
  const swing = moving ? Math.sin(t * 11) : 0;
  const cast = sinceCast < 0.49 ? Math.sin((sinceCast * Math.PI) / 0.49) : 0;
  const breath = Math.sin(t * 2.73);
  if (torso) {
    torso.scale.y = 1 + 0.005 * breath;
    torso.rotation.y = 0.111 * swing + 0.023 * Math.sin(t * 1.51) + cast * 0.305;
    torso.rotation.x = (riding ? 0.071 : 0) + 0.062 * cast;
    torso.position.z = -torso.rotation.x;
  }
  feet?.forEach((leg, i) => {
    const side = i % 4 === 0 || i % 4 === 3 ? 1 : -1;
    leg.rotation.x = riding ? -0.53 : swing * 0.625 * side;
    leg.rotation.z = arms ? (riding ? -0.61 : -0.073) * side : 0;
  });
  arms?.forEach((arm, i) => {
    arm.rotation.x = (riding ? -0.79 : -0.043) + (i ? 1 : -1) * swing * 0.436 - cast * (i ? 0.63 : 1.51);
    arm.rotation.z = (i ? 1 : -1) * (0.089 + 0.019 * breath + 0.215 * cast);
  });
  if (cloak) {
    cloak.rotation.x =
      Math.sin(t * 3.5) * 0.03 + (moving ? 0.26 + 0.075 * Math.cos(t * 11) : 0) + (riding ? 0.36 : 0);
    cloak.rotation.z = 0.027 * Math.sin(t * 2.81) + 0.049 * swing;
    cloak.rotation.y = -0.052 * swing;
  }
  model.userData.wings?.forEach(
    (wing, i) => (wing.rotation.z = Math.sin(t * 4.7) * 0.53 * (i === 0 ? -1 : 1)),
  );
}
export function pickup(e) {
  return prop(e.kind + e.zone, (p) => {
    if (e.kind === 'herb') {
      for (let i = -1; i <= 1; i++) {
        p('gem', 0x328449, i * 0.18, 0.38, 0, 0.182, 0.78, 0.25, 0, 0, -i * 0.75);
        p('orb', i === 0 ? 0xffdd51 : 0xff8bd5, i * 0.187, 0.72 - Math.abs(i) * 0.16, 0, 0.31, 0.31, 0.31);
      }
    } else if (e.kind === 'chest') {
      p('cube', leather, 0, 0.37, 0, 1.36, 0.74, 0.82);
      for (const i of [-1, 1]) p('cube', gold, i * 0.46, 0.39, 0, 0.15, 0.8, 0.89);
      p('cube', gold, 0, 0.47, 0.42, 1.4, 0.1, 0.05);
    } else {
      p('taper', 0x737689, 0, 0.67, 0, 1.12, 1.32, 1.12);
      p('drum', gold, 0, 1.38, 0, 1.28, 0.13, 1.28);
      p('gem', e.kind === 'beacon' ? 0xffad28 : 0x75faff, 0, 2.36, 0, 0.98, 1.63, 0.98);
    }
  });
}
