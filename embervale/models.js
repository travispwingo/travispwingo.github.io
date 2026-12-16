import { costume } from './attire.js';
import { portraitShader, portraitMap } from './portraits.js';
import * as T from './lib/three.module.min.js';
import { coat, texture, swatch, surface } from './paint.js';

// A fitted mantle with a flared scalloped hem and deep vertical fabric folds.
function mantleCut(job) {
  const mantle = new T.PlaneGeometry(1, 1, 22, 12);
  const vertices = mantle.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const u = vertices.getX(i),
      v = 0.5 - vertices.getY(i);
    vertices.setXYZ(
      i,
      u * (0.782 + [0.166, 0.054, 0.429, 0.327][job] * v),
      0.5 -
        v +
        v *
          v *
          ((job === 1 ? 0.64 : 0.269) * Math.abs(u) +
            0.03 * Math.cos(12 * u) +
            (job === 0 ? 0.217 * (1 - Math.min(1, Math.abs(u) * 7)) : 0)),
      0.26 * u * u - 0.21 * v - 0.11 * v * v + (0.018 + 0.034 * v) * Math.cos(29 * u),
    );
  }

  mantle.computeVertexNormals();
  return mantle;
}
const cloaks = [0, 1, 2, 3].map(mantleCut);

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
  geo.computeVertexNormals();
  // The first and last vertices of a ring share a tangent, but not a UV.
  const n = geo.attributes.normal,
    seam = new T.Vector3(),
    last = new T.Vector3();
  for (let i = 0; i < position.count; i += sides + 1) {
    seam
      .fromBufferAttribute(n, i)
      .add(last.fromBufferAttribute(n, i + sides))
      .normalize();
    for (const k of [i, i + sides]) n.setXYZ(k, seam.x, seam.y, seam.z);
  }
  return geo;
}
// A recurved leaf outline with gilded ridges, visible in the chase view.
const bowProfile = [
  [0.845, 0.007, 0.005, -0.249, 0.017],
  [0.784, 0.042, 0.043, -0.314, 0.012],
  [0.717, 0.065, 0.06, -0.332, 0.004],
  [0.626, 0.057, 0.048, -0.289, 0],
  [0.498, 0.077, 0.061, -0.167, -0.013],
  [0.358, 0.106, 0.084, -0.047, -0.023],
  [0.255, 0.088, 0.062, -0.003, -0.011],
  [0.149, 0.05, 0.05, 0.012, 0],
  [0, 0.041, 0.046, 0, 0],
];
const shapes = {
  longbow: sculpt(8, [
    ...bowProfile,
    ...bowProfile
      .slice(0, -1)
      .reverse()
      .map(([y, ...ring]) => [-y, ...ring]),
  ]),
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
  lock: sculpt(8, [
    [0.5, 0.034, 0.04, -0.17, 0, 0.65],
    [0.385, 0.83, 0.74, -0.11, 0, 0.84],
    [0.207, 1, 1, 0.047, 0.06, 1.35],
    [0.018, 0.917, 0.894, 0.123, 0.024, 1.04],
    [-0.19, 0.716, 0.699, -0.04, -0.088, 0.68],
    [-0.347, 0.506, 0.383, -0.157, 0.026, 0.99],
    [-0.5, 0.021, 0.033, 0.201, 0.18, 1.13],
  ]),
  ear: sculpt(10, [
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
  cuirass: sculpt(16, [
    [0.5, 0.48, 0.64],
    [0.391, 0.88, 0.848],
    [0.114, 1, 1, 0, 0.038],
    [-0.134, 0.854, 0.865],
    [-0.391, 0.661, 0.736, 0, 0, 0.67],
    [-0.5, 0.715, 0.891],
  ]),
  spaulder: sculpt(14, [
    [0.5, 0.06, 0.06],
    [0.413, 0.674, 0.653],
    [0.178, 0.934, 0.898],
    [-0.104, 1, 1],
    [-0.405, 1.077, 1.017, 0, 0, 0.84],
    [-0.5, 0.357, 0.387, 0, 0, 0.38],
  ]),
  detail: sculpt(8, [
    [0.5, 0, 0],
    [0.22, 0.92, 0.9],
    [-0.163, 1, 1],
    [-0.45, 0.52, 0.53],
    [-0.5, 0, 0],
  ]),
  bead: sculpt(4, [
    [0.5, 0, 0],
    [0.04, 1, 1],
    [-0.5, 0, 0],
  ]),
  hairline: sculpt(14, [
    [0.5, 0, 0],
    [0.349, 0.688, 0.808],
    [0.128, 1, 1],
    [-0.224, 0.93, 0.951, 0, -0.074, 0.76],
    [-0.5, 0.724, 0.4, 0, -0.258, 0.55],
  ]),
  upperArm: sculpt(10, [
    [0.5, 0.47, 0.37],
    [0.312, 0.982, 0.84],
    [-0.012, 1, 1],
    [-0.365, 0.648, 0.682, 0, -0.061, 0.76],
    [-0.5, 0.506, 0.562, 0, -0.057, 0.45],
  ]),
  bracer: sculpt(10, [
    [0.5, 0.639, 0.616],
    [0.316, 1, 1],
    [-0.248, 0.767, 0.754, 0, 0.048, 0.89],
    [-0.5, 0.71, 0.713, 0, 0.083, 0.53],
  ]),
  fist: sculpt(8, [
    [0.5, 0.47, 0.59],
    [0.248, 1, 0.806],
    [-0.262, 0.942, 1, 0, 0.037],
    [-0.497, 0.391, 0.521, 0, 0.095, 0.46],
  ]),
  thigh: sculpt(10, [
    [0.5, 0.43, 0.47],
    [0.248, 0.964, 1],
    [0.013, 1, 0.92, 0, 0.065, 0.8],
    [-0.32, 0.696, 0.758, 0, 0.122],
    [-0.5, 0.694, 0.627, 0, 0.113, 0.63],
  ]),
  greave: sculpt(10, [
    [0.5, 0.72, 0.614],
    [0.289, 0.952, 1, 0, -0.067],
    [-0.292, 0.667, 0.742],
    [-0.5, 0.774, 0.812, 0, 0.08, 0.65],
  ]),
  sabaton: sculpt(10, [
    [0.5, 0.57, 0.385, 0, -0.21],
    [0.067, 0.972, 0.78, 0, -0.083],
    [-0.211, 0.978, 0.976],
    [-0.419, 1, 1, 0, 0, 0.55],
    [-0.5, 0.778, 0.783, 0, 0, 0.32],
  ]),
  scallop: sculpt(12, [
    [0.5, 0.664, 0.77],
    [0.322, 0.913, 0.918],
    [0.024, 0.972, 0.986],
    [-0.291, 1, 1, 0, 0, 0.86],
    [-0.5, 0.731, 0.742, 0, 0, 0.53],
  ]),
  coatTail: sculpt(12, [
    [0.5, 0.689, 0.91],
    [0.37, 0.923, 0.943],
    [0.07, 0.939, 0.922],
    [-0.25, 0.973, 0.95],
    [-0.453, 1, 1],
    [-0.5, 0.96, 0.92, 0, 0, 0.61],
  ]),
  blade: sculpt(6, [
    [0.5, 0, 0],
    [0.342, 0.982, 0.86, 0, 0, 1.53],
    [0.231, 0.84, 0.96],
    [-0.274, 0.856, 0.954, 0, 0, 0.756],
    [-0.379, 1.223, 1.097],
    [-0.498, 0.692, 0.87],
  ]),
  shield: sculpt(12, [
    [0.5, 0, 0],
    [0.383, 0.925, 0.738],
    [0.199, 1, 0.872],
    [-0.169, 0.788, 1, 0, 0, 0.872],
    [-0.5, 0, 0],
  ]),
  tabard: new T.PlaneGeometry(1, 1, 4, 3),
  ball: sculpt(10, [
    [0.5, 0.04, 0.04],
    [0.38, 0.72, 0.63, 0.03],
    [0.13, 0.99, 0.95],
    [-0.12, 1, 1],
    [-0.39, 0.72, 0.64, -0.024],
    [-0.5, 0.04, 0.04],
  ]),
  drum: sculpt(10, [
    [0.5, 0.02, 0.02],
    [0.5, 0.89, 0.89],
    [0.39, 1, 1],
    [-0.4, 1, 1],
    [-0.5, 0.89, 0.89],
    [-0.5, 0.02, 0.02],
  ]),
  taper: sculpt(10, [
    [0.5, 0.02, 0.02],
    [0.5, 0.74, 0.74],
    [0.403, 0.83, 0.83],
    [-0.38, 1, 1],
    [-0.5, 0.91, 0.91],
    [-0.5, 0.02, 0.02],
  ]),
  gem: new T.OctahedronGeometry(0.5),
  tile: new T.PlaneGeometry(1, 1),
};
const skirt = shapes.tabard.attributes.position;
for (let i = 0; i < skirt.count; i++) {
  const u = skirt.getX(i),
    v = 0.5 - skirt.getY(i);
  skirt.setXYZ(
    i,
    u * (0.721 + 0.224 * v),
    0.5 - v + 0.35 * v * v * Math.abs(u),
    0.267 * v - 0.487 * u * u + 0.045 * Math.cos(15 * u),
  );
}
shapes.tabard.computeVertexNormals();
const normalMatrix = new T.Matrix3();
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
  if (!pigments.has(renderer)) pigments.set(renderer, { atlas: texture('materials'), faces: portraitMap() });
  const maps = pigments.get(renderer);
  coat(shader, maps.atlas, true);
  portraitShader(shader, maps.faces);
};
export function disposeModelTexture(renderer) {
  const maps = pigments.get(renderer);
  pigments.delete(renderer);
  maps?.atlas.dispose();
  maps?.faces.dispose();
}
const radiant = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
const shadowMaterial = new T.MeshBasicMaterial({
  color: 0x192240,
  transparent: true,
  opacity: 0.61,
  depthWrite: false,
  side: T.DoubleSide,
});
// Alpha falls off from a tight contact core into a broad penumbra.
shadowMaterial.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec2 footUV;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nfootUV = 2. * position.xy;',
    );
  shader.fragmentShader =
    'varying vec2 footUV;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    float d2=dot(footUV,footUV);
    diffuseColor.a *= .47*exp(-8.*d2)+.53*(1.-smoothstep(.035,.98,d2));
  `,
    );
};
// Merge all the little painted shapes in a prop into a single draw.
export class Model {
  constructor() {
    this.points = [];
    this.uv = [];
    this.colors = [];
    this.normals = [];
    this.indices = [];
  }
  part(type, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, tile = swatch(c)) {
    const g = type?.isBufferGeometry ? type : shapes[type],
      v = g.attributes.position;
    const offset = this.points.length / 3;
    matrix.compose(pt.set(x, y, z), q.setFromEuler(angles.set(rx, ry, rz)), size.set(w, h, d));
    if (!g.attributes.normal) g.computeVertexNormals();
    normalMatrix.getNormalMatrix(matrix);
    const pigment = g.attributes.color;
    color.set(c);
    for (let i = 0; i < v.count; i++) {
      pt.fromBufferAttribute(v, i).applyMatrix4(matrix);
      this.uv.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i), tile);
      this.points.push(pt.x, pt.y, pt.z);
      const tone = g.attributes.tone?.getX(i) ?? 1;
      this.colors.push(
        color.r * tone * (pigment?.getX(i) ?? 1),
        color.g * tone * (pigment?.getY(i) ?? 1),
        color.b * tone * (pigment?.getZ(i) ?? 1),
      );
      pt.fromBufferAttribute(g.attributes.normal, i).applyNormalMatrix(normalMatrix);
      this.normals.push(pt.x, pt.y, pt.z);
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
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    return new T.Mesh(g, material);
  }
}
export const blob = (r = 1) => {
  const s = new T.Mesh(shapes.tile, shadowMaterial);
  s.rotation.x = -Math.PI / 2;
  s.position.y = 0.045;
  s.scale.set(r * 1.135, r * 0.986, 1);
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
const skin = [0xeaaa7a, 0xffc199, 0x749344, 0xe59665];
const cloth = [0x214ca3, 0x166841, 0x971f27, 0x76431e];
const trim = [0x5c729a, 0x337048, 0x463339, 0x86552e];
// Two quadrature shapes make the ripple travel from collar to hem. All
// actors can share the same vertex buffers while their weights vary with gait.
function drape(mesh) {
  const g = mesh.geometry;
  if (!g.morphAttributes.position) {
    const { position } = g.attributes;
    g.morphTargetsRelative = true;
    g.morphAttributes.position = [0, Math.PI * 0.5].map((phase) => {
      const delta = new T.BufferAttribute(new Float32Array(position.count * 3), 3);
      for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
          v = Math.max(0, -position.getY(i) - 0.249);
        const a = phase + v * 6.3 + x * 3.62;
        delta.setXYZ(i, 0.042 * v * Math.cos(a), 0.021 * v * Math.sin(a), 0.103 * v * Math.sin(a));
      }
      return delta;
    });
  }
  mesh.updateMorphTargets();
}
// Bend the lower leg during the recovery phase without adding a knee draw call.
function stride(mesh) {
  const g = mesh.geometry;
  if (!g.morphAttributes.position) {
    const p = g.attributes.position;
    const bend = new T.BufferAttribute(new Float32Array(3 * p.count), 3);
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) + 0.467,
        z = p.getZ(i);
      const a = 0.918 * T.MathUtils.smoothstep(-y, -0.089, 0.105);
      bend.setXYZ(i, 0, y * (Math.cos(a) - 1) - z * Math.sin(a), y * Math.sin(a) + z * (Math.cos(a) - 1));
    }
    g.morphTargetsRelative = true;
    g.morphAttributes.position = [bend];
  }
  mesh.updateMorphTargets();
}
// The actor faces +Z. Its limbs pivot at the hip and shoulder, and its mantle at the collar.
export function person(race, job, worn = [], ghost = false) {
  const group = new T.Group(),
    elf = race === 1,
    orc = race === 2,
    dwarf = race === 3;
  const key = [race, job, ...[0, 1, 2, 3].map((slot) => Number(worn[slot] != null)), ghost].join();
  // Race sets the base cloth. A class dye and a single bright jewel unify
  // the accessories, with burnished plate reserved for equipped armour.
  const fitted = worn[0] != null;
  const base = job === 1 ? 0x543125 : job === 2 ? 0x4e3a74 : job === 3 ? 0xaba58d : trim[race];
  const plate = fitted ? new T.Color(base).lerp(new T.Color(0xc8a268), 0.38) : base;
  const fabric = ghost
    ? 0x79eaf5
    : new T.Color(cloth[race]).lerp(
        new T.Color([0x203c77, 0x115542, 0x52399b, 0xaf8040][job]),
        [0, 0.29, 0.74, 0.45][job],
      );
  group.userData.race = race;
  group.userData.job = job;
  const flesh = skin[race],
    jewel = [0x56c8ff, 0x65ffcd, 0xdd94ff, 0xffe395][job];
  const actor = (id, draw) => {
    const section = prop(id + key, draw, ghost);
    group.add(section);
    return section;
  };
  group.userData.torso = actor('body', (p) => {
    const etched = worn[2] != null ? 0x9cfbff : jewel;
    costume(p, race, plate, fabric, etched, worn[3] != null, job, fitted);
    if (job === 1) {
      p('taper', leather, -0.333, 1.45, -0.382, 0.221, 0.72, 0.225, 0.14, 0, 0.295, surface.leather);
      for (const u of [-0.265, 0.186, 0.263])
        p(
          'drum',
          gold,
          -0.333 - 0.29 * u,
          1.45 + u,
          -0.382 + 0.14 * u,
          0.209 - u * 0.055,
          0.026,
          0.213 - u * 0.055,
          0.14,
          0,
          0.295,
        );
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
    const length = [1.008, 0.829, 1.341, 1.247][job];
    p(
      cloaks[job],
      fabric,
      0,
      -length * 0.485,
      0,
      elf ? 0.878 : orc ? 1.134 : 1.012,
      length,
      0.89,
      0,
      0,
      0,
      surface.vanguard + job,
    );
    // The gilded yoke and back clasp sit above the folds.
    for (const side of [-1, 1]) {
      for (let i = 0; i < (fitted ? 3 : 1); i++) {
        p(
          'crest',
          i === 1 ? plate : gold,
          side * (0.158 + i * 0.047),
          -0.18 + i * 0.047,
          -0.108,
          0.094,
          0.337 - i * 0.037,
          0.075,
          0.137,
          0,
          -side * 1.125,
        );
      }
    }
    p('gem', gold, 0, -0.127, -0.081, 0.168, 0.261, 0.078);
    p('gem', jewel, 0, -0.129, -0.116, 0.109, 0.171, 0.058);
  });
  drape(cloak);
  cloak.position.set(0, 1.768, -0.253);
  group.userData.cloak = cloak;
  group.userData.torso.add(cloak);
  const feet = (group.userData.feet = []),
    arms = (group.userData.arms = []);
  for (const side of [-1, 1]) {
    const leg = actor('boot', (p) => {
      const boot = worn[1] != null ? gold : plate;
      p('thigh', ink, 0, -0.219, 0, 0.298, 0.619, 0.326, 0, 0, 0, surface.fabric);

      p('greave', boot, 0, -0.682, -0.011, 0.264, 0.479, 0.289, 0, 0, 0, surface.armor);
      if (job >= 2) {
        p('coatTail', fabric, 0, -0.243, 0.009, 0.341, 0.688, 0.431, 0, 0, 0, surface.fabric);
        p('scallop', gold, 0, -0.554, 0.013, 0.352, 0.051, 0.446);
      } else {
        p('gem', gold, 0, -0.507, 0.116, 0.264, 0.355, 0.146);
        p('gem', boot, 0, -0.503, 0.145, 0.224, 0.286, 0.123, 0, 0, 0, surface.armor);
      }
      p('drum', gold, 0, -0.599, 0, 0.244, 0.046, 0.259);
      p('sabaton', 0x2e2026, 0, -0.89, 0.069, 0.252, 0.22, 0.419);
      p('sabaton', boot, 0, -0.893, 0.174, 0.243, 0.169, 0.235, 0, 0, 0, surface.armor);
    });
    stride(leg);
    const legLength = [1.088, 1.144, 1.059, 0.977][race];
    group.userData.hipHeight = legLength;
    leg.position.set(side * [0.157, 0.117, 0.182, 0.17][race], legLength, side * 0.063);
    leg.scale.set([1, 0.835, 1.196, 1.143][race], legLength, orc || dwarf ? 1.14 : 1.05);
    leg.rotation.y = side * 0.121;
    feet.push(leg);
    const arm = actor('arm' + side, (p) => {
      p(
        'upperArm',
        orc || elf ? flesh : fabric,
        side * 0.043,
        -0.145,
        -0.039,
        0.263,
        0.539,
        0.281,
        0.28,
        0,
        side * 0.14,
        orc || elf ? surface.skin : surface.fabric,
      );
      p('drum', gold, side * 0.073, -0.286, -0.065, 0.244, 0.055, 0.245, 0.242);
      p(
        'bracer',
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
      p(
        'fist',
        orc ? flesh : leather,
        side * 0.103,
        -0.661,
        0.139,
        0.171,
        0.19,
        0.192,
        0,
        0,
        0,
        orc ? surface.skin : surface.leather,
      );
      for (let j = 0; j < 4; j++)
        p(
          'detail',
          flesh,
          side * 0.081,
          -0.623 - j * 0.038,
          0.211 - j * 0.004,
          0.125 - j * 0.01,
          0.056,
          0.083,
          -0.067,
          0,
          -side * 0.21,
          surface.skin,
        );
      p('bead', leather, side * 0.056, -0.617, 0.2, 0.087, 0.133, 0.084, -0.166);
      p('gem', gold, side * 0.188, -0.456, 0.036, 0.072, 0.239, 0.176, -0.51);
      p('gem', jewel, side * 0.213, -0.456, 0.036, 0.048, 0.142, 0.105, -0.51);
      if (side === -1) {
        if (job >= 2) {
          p('drum', leather, -0.118, -0.347, 0.153, 0.062, 2.019, 0.062);
          p('taper', gold, -0.118, 0.561, 0.153, 0.132, 0.22, 0.132);
          p('gem', jewel, -0.118, 0.858, 0.153, 0.238, 0.445, 0.238);
          for (const i of [-1, 1])
            p('crest', gold, -0.118 + i * 0.12, 0.742, 0.153, 0.063, 0.39, 0.07, 0, 0, -0.35 * i);
        } else if (job === 1) {
          p('longbow', 0x633021, -0.103, -0.65, 0.148, 1, 1, 1, 0, 0, 0, surface.wood);
          p('longbow', gold, -0.105, -0.65, 0.148, 0.994, 0.999, 1.106);
          p('drum', 0xf1d594, -0.408, -0.65, 0.16, 0.009, 1.59, 0.009);
          for (const i of [-1, 1]) {
            p('gem', gold, -0.164, -0.65 + i * 0.371, 0.125, 0.125, 0.291, 0.103, 0, 0, i * 0.596);
            p('gem', jewel, -0.164, -0.65 + i * 0.371, 0.125, 0.079, 0.204, 0.119, 0, 0, i * 0.596);
            p(
              'crest',
              gold,
              -0.434,
              -0.65 + i * 0.756,
              0.153,
              0.081,
              0.23,
              0.067,
              i === 1 ? 0 : Math.PI,
              0,
              -0.332 * i,
            );
          }
        } else {
          p('blade', 0xadc7ed, -0.11, -0.171, 0.49, 0.184, 1.139, 0.085, 0.67, 0, 0, surface.armor);
          p('shield', gold, -0.11, -0.527, 0.256, 0.16, 0.213, 0.113, 0.67);
          p('gem', jewel, -0.11, -0.54, 0.313, 0.077, 0.123, 0.085, 0.67);
          p('detail', gold, -0.11, -0.591, 0.201, 0.399, 0.066, 0.097);
        }
      } else if (job === 0) {
        p('shield', gold, 0.174, -0.448, 0.136, 0.753, 0.981, 0.149, 0, Math.PI / 2);
        p('shield', fabric, 0.218, -0.448, 0.135, 0.677, 0.876, 0.149, 0, Math.PI / 2, 0, surface.armor);
        p('gem', gold, 0.286, -0.45, 0.147, 0.112, 0.537, 0.308);
      }
    });
    arm.position.set(side * (elf ? 0.311 : orc ? 0.469 : dwarf ? 0.412 : 0.381), 1.653, 0);
    arm.scale.set(
      [1, 0.768, 1.346, 1.143][race],
      [1.174, 1.154, 1.216, 1.118][race],
      [1, 0.84, 1.234, 1.097][race],
    );
    group.userData.torso.add(arm);
    arms.push(arm);
  }
  const scale = [1, 1.025, 1.096, 0.795][race];
  group.scale.set(scale * (dwarf ? 1.284 : orc ? 1.141 : elf ? 0.927 : 0.957), scale, scale);
  return group;
}
export function gaitSpeed({ arms, race, mountKind }) {
  return arms ? [10.56, 11.27, 9.23, 12.35][race] : ([10.6, 9.1, 11.76][mountKind] ?? 11);
}
export function animate(model, t, moving, riding = false, sinceCast = 1) {
  const { torso, arms, feet, cloak, tail, hover, hop } = model.userData;
  if (tail) tail.rotation.y = Math.sin(t * 4.1) * (moving ? 0.32 : 0.135);
  if (hover) hover.position.y = 0.21 + 0.15 * Math.sin(t * 3.7);
  if (hop) hop.position.y = moving ? 0.368 * Math.abs(Math.sin(t * 6)) : 0.037 * Math.sin(t * 2.7);
  const { race, job, mountKind } = model.userData;
  const pace = gaitSpeed(model.userData);
  const swing = moving ? Math.sin(t * pace) : 0;
  const cast = sinceCast < 0.49 ? Math.sin((sinceCast * Math.PI) / 0.49) : 0;
  const breath = Math.sin(t * 2.73);
  if (torso) {
    const lean = [0.021, 0.012, 0.168, 0.065][race] + (moving ? 0.11 : 0);
    torso.scale.y = [1, 1.005, 1.027, 1.034][race] + 0.006 * breath;
    const hip = model.userData.hipHeight;
    torso.position.y = hip - 1.088 * torso.scale.y + 0.017 * breath;
    torso.rotation.z = moving ? 0.033 * swing : race === 1 ? -0.044 : 0.015 * breath;
    torso.rotation.y =
      0.111 * swing +
      0.024 * Math.sin(t * 1.51) +
      (moving ? 0 : [0.091, -0.164, 0.135, -0.112][race]) +
      cast * (job === 0 ? 0.617 : -0.24);
    torso.rotation.x = (riding ? 0.071 : lean) + 0.085 * cast;
    torso.position.z = -torso.rotation.x;
  }
  feet?.forEach((leg, i) => {
    const side = i % 4 === 0 || i % 4 === 3 ? 1 : -1;
    leg.rotation.x = riding ? -0.53 : swing * (arms ? 0.517 : mountKind === 1 ? 0.458 : 0.625) * side;
    if (!arms && model.userData.wings) leg.rotation.x = (i < 2 ? 0.8 : 0.988) + 0.085 * Math.sin(t * 4.7);
    if (arms && !moving && !riding) leg.rotation.x = -side * 0.066;
    leg.rotation.z = arms ? (riding ? -0.61 : [-0.112, -0.087, -0.174, -0.153][race]) * side : 0;
    if (arms)
      leg.morphTargetInfluences[0] = riding
        ? 0.43
        : moving
          ? Math.max(0, -Math.cos(t * pace) * side) * 0.84
          : 0;
  });
  arms?.forEach((arm, i) => {
    const lift = job === 0 ? (i ? 0.432 : 1.611) : job === 1 ? (i ? 1.276 : 1.344) : i ? 1.313 : 0.631;
    arm.rotation.x = (riding ? -0.79 : i ? -0.215 : -0.086) + (i ? 1 : -1) * swing * 0.436 - cast * lift;
    arm.rotation.z = (i ? 1 : -1) * ([0.102, 0.119, 0.242, 0.156][race] + 0.018 * breath + 0.141 * cast);
    arm.rotation.y = (i ? 1 : -1) * (0.296 + 0.057 * breath + cast * (job === 1 ? 0.799 : 0.31));
  });
  if (cloak) {
    const wave = t * (moving ? 6.65 : 3.28),
      strength = moving || riding ? 1 : 0.42;
    cloak.morphTargetInfluences[0] = Math.cos(wave) * strength;
    cloak.morphTargetInfluences[1] = -Math.sin(wave) * strength;
    cloak.rotation.x =
      Math.sin(t * 3.5) * 0.03 + (moving ? 0.26 + 0.075 * Math.cos(t * pace) : 0) + (riding ? 0.36 : 0);
    cloak.rotation.z = 0.027 * Math.sin(t * 2.81) + 0.049 * swing;
    cloak.rotation.y = -0.052 * swing;
  }
  model.userData.wings?.forEach(
    (wing, i) => (wing.rotation.z = Math.sin(t * 4.7) * 0.53 * (i === 0 ? -1 : 1)),
  );
}
// A vaulted lid on a chamfered wooden box. The ribs follow the same
// footprint as the chest so the gilt edge stays flush with the timber.
function vault(lid) {
  const g = sculpt(
    16,
    lid
      ? [
          [0.5, 0.898, 0.02],
          [0.418, 0.96, 0.491],
          [0.21, 0.978, 0.838],
          [-0.106, 1, 1],
          [-0.46, 1, 1],
          [-0.5, 0, 0],
        ]
      : [
          [0.5, 0, 0],
          [0.458, 1, 1],
          [-0.425, 0.968, 0.975],
          [-0.5, 0.927, 0.901, 0, 0, 0.667],
          [-0.5, 0, 0],
        ],
  );
  const v = g.attributes.position;
  const square = (x) => Math.sign(x) * 0.5 * Math.abs(2 * x) ** 0.29;
  for (let i = 0; i < v.count; i++) {
    const row = Math.floor(i / 17);
    const x = v.getX(i),
      z = v.getZ(i);
    v.setX(i, square(x));
    if (!lid || row >= 3) v.setZ(i, square(z));
  }
  g.computeVertexNormals();
  return g;
}
const coffer = vault(false),
  lid = vault(true);
const plinth = sculpt(8, [
  [0.5, 0, 0],
  [0.473, 0.859, 0.836],
  [0.349, 0.841, 0.853],
  [0.294, 0.726, 0.72],
  [-0.226, 0.788, 0.789],
  [-0.334, 0.966, 0.955],
  [-0.49, 1, 1],
  [-0.5, 0, 0],
]);
export function pickup(e) {
  return prop(e.kind + e.zone, (p) => {
    if (e.kind === 'herb') {
      const petal = [0xffc64b, 0xff7436, 0xe1ffff, 0xff475c, 0xd887ff, 0x94dcff][e.zone] ?? 0xf7bc57;
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4;
        p(
          'lock',
          i % 2 ? 0x489434 : 0x197653,
          0.131 * Math.cos(a),
          0.306,
          0.131 * Math.sin(a),
          0.196,
          0.687,
          0.152,
          Math.PI - 0.631,
          a,
          0.593,
        );
      }
      for (let i = -1; i <= 1; i++) {
        const x = i * 0.218,
          y = i ? 0.599 : 0.867;
        p('crest', 0x459543, x * 0.516, y * 0.501, 0, 0.071, y, 0.087, 0, 0, -i * 0.319);
        for (let j = 0; j < 6; j++) {
          const a = (j * Math.PI) / 3;
          p('ear', petal, x + 0.085 * Math.sin(a), y, 0.085 * Math.cos(a), 0.138, 0.236, 0.087, 0, a, -1.067);
        }
        p('detail', 0xffe678, x, y + 0.042, 0, 0.138, 0.128, 0.138);
      }
    } else if (e.kind === 'chest') {
      p(coffer, 0x7a4026, 0, 0.277, 0, 1.361, 0.531, 0.839, 0, 0, 0, surface.wood);
      p(lid, 0x964622, 0, 0.719, 0, 1.369, 0.374, 0.844, 0, 0, 0, surface.wood);
      for (const y of [0.059, 0.513]) p(coffer, gold, 0, y, 0, 1.414, 0.064, 0.882);
      for (const side of [-1, 1]) {
        p(coffer, 0xaa6527, 0.5 * side, 0.274, 0, 0.127, 0.534, 0.873);
        p(lid, gold, 0.5 * side, 0.729, 0, 0.128, 0.386, 0.884);
        for (const y of [0.149, 0.387, 0.657]) p('bead', 0xffde84, 0.5 * side, y, 0.441, 0.065, 0.063, 0.059);
      }
      p('shield', gold, 0, 0.491, 0.447, 0.238, 0.316, 0.082);
      p('gem', 0x61ddff, 0, 0.51, 0.497, 0.098, 0.167, 0.05);
    } else {
      const crystal = e.kind === 'beacon' ? 0xffad28 : 0x75faff;
      p(plinth, 0x737689, 0, 0.691, 0, 1.366, 1.391, 1.366, 0, 0, 0, surface.wall);
      for (const y of [0.182, 1.304])
        p('scallop', gold, 0, y, 0, y < 1 ? 1.446 : 1.213, 0.112, y < 1 ? 1.446 : 1.213);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const x = 0.531 * Math.sin(a),
          z = 0.531 * Math.cos(a);
        p('crest', 0xd9aa62, x, 1.514, z, 0.262, 0.938, 0.276, -0.215, a);
        p('gem', crystal, x, 0.862, z, 0.094, 0.614, 0.105);
      }
      p('gem', crystal, 0, 2.358, 0, 0.965, 1.641, 0.966);
    }
  });
}
