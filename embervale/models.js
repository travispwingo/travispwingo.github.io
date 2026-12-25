import { bones, jewels, joints, parents, tailoring } from './attire.js';
import { complexionOf } from './portraits.js';
import { buildOf, usually } from './builds.js';
import { drape } from './drapery.js';
import { paces, perform } from './motion.js';
import { relics, rift } from './relics.js';
import { metals, paint, wardrobeMap, wardrobeNow, wardrobeShader } from './wardrobe.js';
import { strength } from './forge.js';
import { sculpt } from './tailor.js';
import { gear, stepOf } from './items.js';
import { late } from './tables/wares.js';
import { COSTUMES } from './tables/costumes.js';
import { TRADES } from './tables/trades.js';
import * as T from './lib/three.module.min.js';
import { coat, texture, swatch } from './paint.js';
import { recede } from './distance.js';
import { jointed } from './pelt.js';
import { spent } from './leafcraft.js';
import { atOnce } from './steps.js';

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
  // A broad pointed leaf, cupped along its spine.
  leaf: sculpt(6, [
    [0.51, 0.1, 0.078],
    [0.397, 0.525, 0.33],
    [0.22, 0.872, 0.55],
    [0.027, 1, 0.95],
    [-0.13, 0.845, 0.802],
    [-0.292, 0.525, 0.749],
    [-0.5, 0.01, 0.1],
  ]),
  // Low-cost fittings for skinned people: an open collar ring, and a closed fingertip.
  band: sculpt(8, [
    [0.5, 0.94, 0.94, 0, 0, 1.2],
    [0, 1.04, 1.04],
    [-0.5, 0.94, 0.94, 0, 0, 0.7],
  ]),
  finger: sculpt(5, [
    [0.5, 0, 0],
    [0.1, 1, 0.9],
    [-0.3, 0.92, 1],
    [-0.5, 0, 0],
  ]),
  // The raised vein along a leaf.
  rib: sculpt(4, [
    [0.5, 0, 0],
    [0.2, 0.9, 0.6],
    [0, 1, 1],
    [-0.5, 0, 0.1],
  ]),
  // Double-edged blade with a diamond section and a waisted heel.
  sword: sculpt(4, [
    [0.5, 0, 0],
    [0.4, 0.62, 0.62, 0, 0, 1.4],
    [0.2, 0.94, 0.86, 0, 0, 1.15],
    [-0.2, 1, 0.78, 0, 0, 0.95],
    [-0.4, 1, 0.8, 0, 0, 1.1],
    [-0.46, 1, 1, 0, 0, 0.8],
    [-0.5, 0.4, 0.5, 0, 0, 0.6],
  ]),
  // Bearded axe head reaching toward +Z from the haft.
  axe: sculpt(12, [
    [0.5, 0.06, 0.05, 0, 0.98, 1.3],
    [0.4, 0.5, 0.42, 0, 0.77, 1.15],
    [0.2, 0.9, 0.8, 0, 0.5],
    [0, 1, 0.96, 0, 0.42, 0.85],
    [-0.2, 0.9, 0.82, 0, 0.49],
    [-0.42, 0.5, 0.44, 0, 0.74, 1.1],
    [-0.5, 0.06, 0.05, 0, 0.93, 1.3],
  ]),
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
// Cached props outlive their viewport. Their shader's atlas belongs to the renderer and is invisible to the
// usual material.map disposal pass.
const pigments = new WeakMap();
// `joints` is how many bones each body has that wears it, for those that throng.js draws together.
function painted(joints) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.08,
    roughness: 0.62,
    side: T.DoubleSide,
  });
  // Nobody is drawn without paint.
  material.onBeforeRender = wardrobeNow;
  material.onBeforeCompile = (shader, renderer) => {
    if (!pigments.has(renderer))
      pigments.set(renderer, { atlas: texture('materials'), wardrobe: wardrobeMap() });
    const maps = pigments.get(renderer);
    coat(shader, maps.atlas, true);
    wardrobeShader(shader, maps.wardrobe);
    jointed(shader, joints);
  };
  material.userData.joints = joints;
  return material;
}
const flat = painted(0),
  clothes = new Map();
function clothing(joints) {
  if (!clothes.has(joints)) clothes.set(joints, painted(joints));
  return clothes.get(joints);
}
export function disposeModelTexture(renderer) {
  const maps = pigments.get(renderer);
  pigments.delete(renderer);
  maps?.atlas.dispose();
  maps?.wardrobe.dispose();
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
// Gear from beyond level 20 is made like every other, only of other stuffs (tables/wares.js): metal takes the
// colour of the new metal and cloth that of the new dye, each as light or dark as it was. Leather, fur, hair,
// gold and skin stay.
const kindsOf = (...names) => names.map((name) => paint(name) % 16),
  [metallic, woven] = [kindsOf('plate', 'forge', 'armour'), kindsOf('cloth', 'dress')],
  other = new T.Color(),
  tone = {};
function refine(c, tile, { metal, dye, skin }) {
  const hard = tile >= 32 && metallic.includes(tile % 16);
  if ((!hard && !(tile >= 32 && woven.includes(tile % 16))) || c.getHex() === skin) return;
  const { h, s, l } = c.getHSL(tone),
    brown = h > 0.005 && h < 0.15,
    grey = s < 0.28 && l > 0.12;
  if (!hard && brown && !grey && !(s > 0.7 && l < 0.16)) return;
  other.set(grey || (hard && (s < 0.45 || brown)) ? metal : dye);
  const light = strength(c.r, c.g, c.b) / strength(other.r, other.g, other.b);
  c.lerp(other.multiplyScalar(Math.max(0.35, Math.min(3, light))), !hard && grey ? 0.5 : 0.8);
}
// Merge all the little painted shapes in a prop into a single draw.
export class Model {
  constructor() {
    this.points = [];
    this.uv = [];
    this.colors = [];
    this.normals = [];
    this.indices = [];
    this.joints = [];
    this.weights = [];
    this.dyes = [];
    this.second = [0, 0, 0];
  }
  // Bones for everything placed next: a flat list of [bone, weight, ...], or a function of position.
  pin(binding) {
    this.binding = binding;
  }
  // The second dye of every garment placed next.
  accent(dye) {
    this.second = color.set(dye).toArray();
  }
  part(type, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, tile = swatch(c)) {
    const g = type?.isBufferGeometry ? type : shapes[type],
      v = g.attributes.position;
    const offset = this.points.length / 3;
    matrix.compose(pt.set(x, y, z), q.setFromEuler(angles.set(rx, ry, rz)), size.set(w, h, d));
    if (!g.attributes.normal) g.computeVertexNormals();
    normalMatrix.getNormalMatrix(matrix);
    color.set(c);
    if (this.fine) refine(color, tile, this.fine);
    // A town is dressed from hundreds of thousands of points, so this loop makes nothing new for any of them.
    const { points, uv, joints, weights, colors, dyes, normals, indices, binding, second } = this,
      { uv: art, normal, color: pigment, tone: light } = g.attributes,
      pinned = typeof binding === 'function';
    for (let i = 0; i < v.count; i++) {
      pt.fromBufferAttribute(v, i).applyMatrix4(matrix);
      uv.push(art.getX(i), art.getY(i), tile);
      points.push(pt.x, pt.y, pt.z);
      const tone = light ? light.getX(i) : 1;
      if (binding) {
        const pins = pinned ? binding(pt.x, pt.y, pt.z) : binding;
        for (let k = 0; k < 8; k += 2) {
          joints.push(k < pins.length ? pins[k] : 0);
          weights.push(k < pins.length ? pins[k + 1] : 0);
        }
        dyes.push(second[0], second[1], second[2], tone);
      }
      const dull = binding ? 1 : tone;
      if (pigment)
        colors.push(
          color.r * dull * pigment.getX(i),
          color.g * dull * pigment.getY(i),
          color.b * dull * pigment.getZ(i),
        );
      else colors.push(color.r * dull, color.g * dull, color.b * dull);
      pt.fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix);
      normals.push(pt.x, pt.y, pt.z);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) indices.push(offset + g.index.array[i]);
    else for (let i = 0; i < v.count; i++) indices.push(offset + i);
  }
  // Paints soft contact shadows wherever parts crowd together, as under a shoulder guard or behind a belt.
  settle() {
    const { floor, min, max, sqrt, hypot, ceil } = Math,
      cell = 0.055,
      [w, h, d] = [48, 54, 34],
      { points, normals, indices, dyes } = this;
    const within = (n, most) => max(0, min(most - 1, floor(n)));
    const at = (x, y, z) =>
      within(x / cell + w / 2, w) + w * (within(y / cell + 1, h) + h * within(z / cell + d / 2, d));
    let field = new Float32Array(w * h * d);
    // Spread the area of every triangle over the cells it crosses.
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [indices[i] * 3, indices[i + 1] * 3, indices[i + 2] * 3],
        [x, y, z] = [points[a], points[a + 1], points[a + 2]],
        [ux, uy, uz] = [points[b] - x, points[b + 1] - y, points[b + 2] - z],
        [vx, vy, vz] = [points[c] - x, points[c + 1] - y, points[c + 2] - z];
      const area = hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
      const n = min(4, ceil(sqrt(area) / 0.04)),
        share = area / (n * n);
      for (let p = 0; p < n; p++)
        for (let q = 0; q < n; q++) {
          let s = (p + 0.5) / n,
            t = (q + 0.5) / n;
          if (s + t > 1) [s, t] = [1 - s, 1 - t];
          field[at(x + ux * s + vx * t, y + uy * s + vy * t, z + uz * s + vz * t)] += share;
        }
    }
    for (const step of [1, w, w * h]) {
      const next = new Float32Array(field.length);
      for (let i = step; i < field.length - step; i++)
        next[i] = field[i] * 0.5 + (field[i - step] + field[i + step]) * 0.25;
      field = next;
    }
    // Blend between the nearest cells, or neighbouring points would take different shades.
    const crowdAt = (x, y, z) => {
      const [u, v, s] = [x / cell - 0.5, y / cell - 0.5, z / cell - 0.5],
        [i0, j0, k0] = [floor(u), floor(v), floor(s)],
        [a, b, c] = [u - i0, v - j0, s - k0];
      let sum = 0;
      for (let n = 0; n < 8; n++) {
        const [i, j, k] = [n & 1, (n >> 1) & 1, n >> 2];
        const near = at((i0 + i + 0.5) * cell, (j0 + j + 0.5) * cell, (k0 + k + 0.5) * cell);
        sum += (i ? a : 1 - a) * (j ? b : 1 - b) * (k ? c : 1 - c) * field[near];
      }
      return sum / (cell * cell);
    };
    for (let i = 0; i < points.length; i += 3) {
      const [x, y, z] = [points[i], points[i + 1], points[i + 2]],
        [nx, ny, nz] = [normals[i], normals[i + 1], normals[i + 2]];
      let crowd = 0;
      for (const reach of [0.075, 0.14]) crowd += crowdAt(x + nx * reach, y + ny * reach, z + nz * reach);
      dyes[(i / 3) * 4 + 3] *= 1 - 0.56 * T.MathUtils.smoothstep(crowd, 0.35, 2.1);
    }
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    g.setAttribute('paintUV', new T.Float32BufferAttribute(this.uv, 3));
    g.setIndex(this.indices);
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    if (this.joints.length) {
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.joints, 4));
      g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weights, 4));
      g.setAttribute('second', new T.Float32BufferAttribute(this.dyes, 4));
    }
    return g;
  }
  mesh(material = flat) {
    return new T.Mesh(this.geometry(), material);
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
  if (!cache.has(key) || spent(cache.get(key))) {
    const model = new Model();
    draw(model.part.bind(model));
    cache.set(key, model.mesh(glow ? radiant : flat));
  }
  const mesh = cache.get(key).clone();
  mesh.castShadow = true;
  return mesh;
}
// How enemies dress. rabble.js explains the words, and `worn` tells how grand it is.
// What `kin` lists belongs to one race: robbers of the woods and fens dye their rags with what grows there.
const looks = {
  bandit: {
    cloth: 0x7c342a, second: 0x54483c, hide: 0x6c4a34, iron: 0x9a8c86, rim: 'iron', sleeve: 0x9c8a6e,
    legs: 0x4e4238, hood: 'mask', hatDye: 0x702c26, maskDye: 0x3c302e, worn: 1, hat: 'hood',
    kin: {
      1: { cloth: 0x4c5a34, hatDye: 0x445030, maskDye: 0x6a5238, sleeve: 0x7a7050, legs: 0x4a4434 },
      2: { cloth: 0x3e5a52, hatDye: 0x3a5048, hide: 0x5e5038, legs: 0x44463a },
      3: { cloth: 0x8a5a2c, hatDye: 0x6a5238, maskDye: 0x4a3a30, sleeve: 0x8a5644, legs: 0x4a4a4c },
    },
    // The women among them serve the Redhand.
    her: { cloth: 0x7c342a, hatDye: 0x702c26, maskDye: 0x3c302e, sleeve: 0x9c8a6e },
  },
  warlord: {
    cloth: 0x7a2620, second: 0x3a2a26, hide: 0x5e4030, iron: 0x66595a, rim: 'brass', pelt: 0x5e4a3e,
    crest: 0.17, horns: 0xc4ab84, cape: 0x6c2620, worn: 3,
  },
  cultist: {
    cloth: 0x54307e, second: 0x33204e, hide: 0x4a3440, iron: 0x6e6478, rim: 'brass', crownOf: 'cowl',
    hatDye: 0x54307e, worn: 2, hat: 'hood',
    // Among orcs it is the Fen that is prayed to.
    kin: { 2: { cloth: 0x2f5248, second: 0x2c2a44, hatDye: 0x2f5248 } },
  },
  raider: {
    cloth: 0x84402a, second: 0x3e2c26, hide: 0x64442f, iron: 0x6c5c55, rim: 'rust', crest: 0.1, worn: 1,
  },
  frost: {
    cloth: 0x38648a, second: 0x6d8ba0, hide: 0x53545a, iron: 0x74899c, rim: 'silver', pelt: 0x9fa9b4,
    ice: 0x58b8f0, horns: 0xaab4ba, cape: 0x38648a, hair: 0xc9d6e2, worn: 2,
  },
};
// Townsfolk are dressed for their trade, chosen by the role on their nameplate. workwear.js explains the
// words. What `her` lists is different on women.
const linen = 0xc9b896;
const trades = {
  ...COSTUMES,
  Herbalist: {
    body: 'waistcoat', cloth: 0x5d6b3a, lining: linen, shirt: linen, legs: 0x5a4a38, hem: 0xb08a48,
    hat: 'felt', hatDye: 0x5a5a34, hatBand: 0x8a5a34, feather: 0x9ab05a, things: ['satchel', 'herbs'],
    boots: 0x6a4a34, cuffs: 0x7a5236,
    her: { body: 'kirtle', skirt: 'long', skirtDye: 0x6e5a3c, hat: 'kerchief', hatDye: 0x9aa05c },
    woman: true,
  },
  Pathfinder: {
    body: 'greatcoat', cloth: 0x5c4a34, lining: 0x3e5a48, skirt: 'coat', hem: 0x9a7a48, legs: 0x4a4436,
    sleeves: 'long', shirt: 0x5c4a34, hat: 'hood', hatDye: 0x3e5a48, cape: 0x3e5a48,
    things: ['maps', 'pouches'], boots: 0x6a4630,
  },
  'Flight trainer': {
    body: 'greatcoat', cloth: 0x7a4a2e, lining: 0x3a5a7c, skirt: 'coat', hem: 0x3a5a7c, legs: 0x54483c,
    sleeves: 'long', shirt: 0x7a4a2e, gloves: 0x5a3a28, hat: 'goggles', hatDye: 0x6a4028, ruff: 0xb99a78,
    boots: 0x54382a, things: ['pouches'],
  },
  'Fishing trainer': {
    body: 'shirt', cloth: 0x6a8a90, lining: 0x3a3026, shirt: 0x6a8a90, legs: 0x5c5444, cuffs: 0x7a5236,
    hat: 'straw', hatBand: 0x8a3c30, scarf: 0x9a4434, things: ['fish', 'tackle', 'pouches'], boots: 0x4e4034,
    her: {
      body: 'kirtle', cloth: 0x4a6a74, lining: linen, shirt: linen, skirt: 'long', skirtDye: 0x5c5444,
      hem: 0x6a8a90,
    },
  },
  'Stable master': {
    body: 'waistcoat', cloth: 0x7a5232, lining: linen, shirt: linen, legs: 0x4e4a40, cuffs: 0x5e3f2e,
    hat: 'flat', hatDye: 0x6a5c48, scarf: 0x4a6a74, apron: 'smithy', apronDye: 0x6a4630, half: true,
    things: ['rope', 'pouches'], boots: 0x5a3a28,
    her: {
      body: 'kirtle', skirt: 'long', skirtDye: 0x5a5040, hem: 0x9a7a48, hat: 'kerchief', hatDye: 0x4a6a74,
    },
  },
  Innkeeper: {
    body: 'waistcoat', cloth: 0x7c3038, lining: linen, shirt: linen, legs: 0x4a3a34, hem: 0x9a3440,
    apron: 'pinafore', apronDye: 0xd2c6ac, half: true, things: ['keys', 'towel'], boots: 0x4e3428,
    her: {
      body: 'kirtle', skirt: 'long', skirtDye: 0x7c3038, hem: 0xb08a48, half: false, hat: 'kerchief',
      hatDye: 0xd2c6ac, things: ['keys'],
    },
    woman: true,
  },
  Blacksmith: {
    body: 'shirt', cloth: 0x7a6a58, lining: 0x3a2a22, sleeves: 'bare', shirt: 0x7a6a58, legs: 0x423a36,
    apron: 'smithy', apronDye: 0x7a4c32, gloves: 0x5a3a28, hat: 'band', hatDye: 0x8a3a2c,
    things: ['hammer', 'tongs'], boots: 0x46322a, belt: 0x4a3226,
  },
  Quartermaster: {
    body: 'waistcoat', cloth: 0x5a3c70, lining: linen, shirt: linen, legs: 0x3e3a46, hat: 'felt',
    hatDye: 0x4a3a5c, hatBand: 0xa57a3c, feather: 0xc8b48a, things: ['satchel', 'ledger', 'keys'],
    boots: 0x5a3a2c,
    her: { skirt: 'long', skirtDye: 0x4a4050, hem: 0xa57a3c },
  },
  // Nobody has these trades yet, but any town could use them.
  Miller: {
    body: 'shirt', cloth: 0x7c8a94, lining: 0x4a4440, shirt: 0x7c8a94, legs: 0x5c5246, hat: 'flat',
    hatDye: 0x8a7a64, apron: 'pinafore', apronDye: 0xc8bca4, hem: 0x8a5a34, things: ['pouches'],
    boots: 0x6a5a48,
    her: {
      body: 'kirtle', cloth: 0x7a8a94, lining: 0xcfc4ae, skirt: 'long', skirtDye: 0x7a8a94, hat: 'kerchief',
    },
  },
  Farmer: {
    body: 'shirt', cloth: 0xa88a5c, lining: 0x5a4030, shirt: 0xa88a5c, legs: 0x4c5a6c, hat: 'straw',
    hatBand: 0x5c6a34, scarf: 0x9a3a2c, things: ['pouches'], boots: 0x5a4030, cuffs: 0x7a5236,
    her: {
      body: 'kirtle', cloth: 0x6a7a3c, lining: linen, shirt: linen, skirt: 'long', skirtDye: 0x7a5a3c,
      hem: 0xc0a060,
    },
  },
  Hunter: {
    body: 'jerkin', cloth: 0x6a4a34, lining: 0x4a5a34, sleeves: 'long', shirt: 0x5a6440, legs: 0x4a4030,
    hat: 'hood', hatDye: 0x4a5a34, cape: 0x4a5a34, hem: 0x7a6a44, cuffs: 0x5a3a28, ruff: 0x8a745c,
    things: ['pouches', 'rope'], boots: 0x5a3e2c,
  },
  Priest: {
    body: 'shirt', cloth: 0xc4b592, lining: 0x8a5a24, sleeves: 'long', shirt: 0xc4b592, skirt: 'long',
    skirtDye: 0xc4b592, hem: 0xa8782c, things: ['ledger'], boots: 0x5a4030, belt: 0x8a5a34, cape: 0x7c2c26,
    stole: 0x7c2c26,
  },
  // Soldiers wear the armour of their own people's hero, a plain suit on watch and a grand one in command.
  Warden: { rank: 1, job: 0 },
  Captain: { rank: 4, job: 0 },
};
trades.Guard = trades.Warden;
// The same people with their work in their hands (handiwork.js).
for (const [name, [tool]] of Object.entries(TRADES)) trades[name + ' at work'] = { ...trades[name], tool, job: 0 };
const dyes = [0x25397e, 0x2f5c2c, 0x7d1f1f, 0x7b3f1a];
const linings = [0x1a2650, 0x26422a, 0x3c2420, 0x2f2b2c];
// Mages and clerics wear the colours of their calling, and hunters those of their home woods.
const classDyes = [0, 0, 0x3a2c7c, 0xcfc0a0];
// The second colour of a mage, worn on the stole, the hems and the lower shoulder.
const sashes = [0x74204a, 0x1c6650, 0x7d2420, 0x8a4c1c];
const trail = [0x234a63, 0x30592c, 0x741f1c, 0x7a4417];
const people = new Map();
const spirit = new T.MeshStandardMaterial({
  color: 0x9fd0ff,
  emissive: 0x2c62a8,
  roughness: 0.6,
  transparent: true,
  opacity: 0.55,
});
// Item recipes become one digit each: 0 bare, otherwise quality + 1. Placeholders count as common gear.
const grades = (worn) =>
  Array.from({ length: 10 }, (_, i) => {
    const item = worn ? worn[i] : i === 3 ? null : 1;
    return item == null || item === 0 ? 0 : typeof item === 'number' ? 2 : gear(item).quality + 1;
  });
const stones = [0x56a8ff, 0x7df0a0, 0xff5638, 0xffb43c];
const quality = ['gold', 'brass', 'gold', 'verdant', 'sapphire', 'amethyst'];
// Each race forges its own metal until late armour brings stranger ones.
const forged = [metals.steel, metals.verdant, metals.iron, metals.bronze];
const strange = [null, null, null, metals.ember, metals.dusk, metals.ice, metals.ivory];
const tans = [0x54361f, 0x40482a, 0x453027, 0x50382a];
function wardrobeOf(race, job, woman, digits, tier, name) {
  const theme = looks[name],
    trade = trades[name],
    source = { ...theme, ...theme?.kin?.[race], ...trade, ...(woman && (theme ?? trade)?.her) },
    // Players and soldiers, as opposed to their enemies and to townsfolk with a trade.
    hero = !theme && (!trade || !!trade.rank);
  if (trade?.rank) digits = digits.map(() => trade.rank);
  const style =
    !hero && !theme
      ? 'plain'
      : name === 'bandit'
        ? 'leather'
        : ['plate', 'leather', 'robe', 'robe'][job];
  const cloth =
    source.cloth ??
    (job === 0
      ? dyes[race]
      : job === 1
        ? trail[race]
        : new T.Color(classDyes[job]).lerp(new T.Color(dyes[race]), 0.22 * (job === 2)).getHex());
  // Rank 0 is bare, 1 plain, 2 fine and 3 magnificent.
  const grade = digits.map((d) => (theme ? theme.worn : d > 4 ? 3 : d > 2 ? 2 : d ? 1 : 0));
  const hat =
    source.hat ?? (grade[3] && style !== 'plain' ? ['helm', 'hood', 'crown', 'crown'][job] : '');
  return {
    race,
    job,
    woman,
    style,
    cloth,
    grade,
    hat,
    lining: source.lining ?? source.second ?? (
      job === 3 ? dyes[race] : job === 2 ? sashes[race] : linings[race]
    ),
    look: theme ? name : '',
    hero,
    metal: theme?.iron ??
    (style === 'leather' ? tans[race] : job === 3 ? metals.ivory : (strange[tier] ?? forged[race])),
    exotic: !!strange[tier],
    // Orcs leave their borders as raw iron, brown with age, until something finer comes along.
    trim: (slot) => {
      const raw = race === 2 && style !== 'robe' && digits[slot] < 3;
      return theme?.rim ?? (raw ? 'rust' : quality[digits[slot]]);
    },
    under: style === 'plate' ? 0x2c2422 : source.lining ?? source.second ?? linings[race],
    garb: hero ? null : { name, ...source },
    // Clerics wear their people's colour down the back.
    cape: hero && !trade ? (job === 3 ? dyes[race] : cloth) : source.cape ?? (source.rank > 1 && cloth),
    jewel: theme
      ? { bandit: 0x8d3a2c, warlord: 0xff5a2c, cultist: 0xd26bff, raider: 0xff8a3a, frost: 0x8fe4ff }[name]
      : digits[2] > 3
        ? 0xff8f4a
        : job
          ? jewels[job]
          : stones[race],
    skin: complexionOf(race, woman),
    armed: name !== 'unarmed' && (!trade || hero),
    hair: source.hair,
  };
}
// Women and men differ in build as well as in looks. Without a word from whoever draws them, a trade decides
// and then the custom of their race.
const womanly = (race, look, woman) => !!(woman ?? trades[look]?.woman ?? usually(race));
// Who somebody is by his looks, and the shape that all share who look the same. It is made in steps.
function* looksOf(race, job, worn, look, woman) {
  const digits = grades(worn);
  const item = worn?.[0];
  const step = item && typeof item === 'object' ? stepOf(gear(item).tier) : 0,
    // Early steps show in a warrior's plate alone.
    tier = job === 0 || late[step] ? step : 0;
  const known = looks[look] || trades[look] || look === 'unarmed' ? look : '';
  const key = [race, job, woman, known, looks[look] || trades[look] ? '' : digits.join('') + tier].join();
  let geometry = people.get(key);
  if (geometry) people.delete(key);
  else {
    const model = new Model(),
      place = model.part.bind(model);
    place.pin = model.pin.bind(model);
    place.accent = model.accent.bind(model);
    place.settle = model.settle.bind(model);
    const kit = wardrobeOf(race, job, woman, digits, tier, known);
    model.fine = !known && late[tier] ? { ...late[tier], skin: complexionOf(race, woman) } : null;
    yield* tailoring(place, kit);
    geometry = model.geometry();
    geometry.userData.cloth = kit.hung;
    geometry.boundingSphere = new T.Sphere(new T.Vector3(0, 1.3, 0), 2.6);
  }
  // Keep the most recent outfits. An evicted one still on screen simply uploads again.
  people.set(key, geometry);
  if (people.size > 72) {
    const [oldest, stale] = people.entries().next().value;
    people.delete(oldest);
    stale.dispose();
  }
  return geometry;
}
// Sews what somebody will wear before he is there, for whoever has little time (the arguments of `person`).
export function* fitting(race, job, worn, ghost = false, look = '', she) {
  yield* looksOf(race, trades[look]?.job ?? job, worn, look, womanly(race, look, she));
}
// The actor faces +Z with its feet at the origin. One skinned mesh carries the body, cloak and weapons,
// so a crowded town costs a single draw call for each person.
export function person(race, job, worn, ghost = false, look = '', she) {
  const woman = womanly(race, look, she);
  job = trades[look]?.job ?? job;
  const geometry = atOnce(looksOf(race, job, worn, look, woman));
  // Robes and tabards bring more bones along.
  const rest = joints(race, woman);
  for (const [bone, at] of geometry.userData.cloth?.rest ?? []) rest[bone] = at;
  for (let i = 0; i < rest.length; i++) rest[i] ??= rest[bones.hips];
  const rig = rest.map(() => new T.Bone());
  rig.forEach((bone, i) => {
    const parent = parents[i],
      from = parent < 0 ? [0, 0, 0] : rest[parent];
    bone.position.set(...rest[i].map((v, k) => v - from[k]));
    bone.userData.rest = bone.position.clone();
    if (parent >= 0) rig[parent].add(bone);
  });
  const skeleton = new T.Skeleton(
    rig,
    rest.map(([x, y, z]) => new T.Matrix4().makeTranslation(-x, -y, -z)),
  );
  const body = new T.SkinnedMesh(geometry, ghost ? spirit : clothing(rig.length));
  recede(body);
  body.castShadow = !ghost;
  body.boundingSphere = geometry.boundingSphere;
  const group = new T.Group();
  group.add(rig[bones.hips], body);
  body.bind(skeleton, new T.Matrix4());
  // Bone matrices live in a small texture. Release it whenever the actor leaves the scene.
  group.addEventListener('removed', () => skeleton.dispose());
  const pick = (list) => list.map((i) => rig[i]);
  Object.assign(group.userData, {
    race,
    woman,
    job,
    rig,
    body,
    // Several people in the same clothes are drawn as one (throng.js).
    single: ghost ? undefined : body,
    share: 'creatures',
    state: {},
    pace: gaitSpeed({ arms: true, race }),
    hipHeight: rest[bones.hips][1],
    // Where a nameplate clears the hat, and an orc's neck plate.
    height: buildOf(race, woman).crown + (race === 2 && !woman ? 0.5 : 0.27),
    torso: rig[bones.spine],
    arms: pick(bones.arm),
    feet: pick(bones.leg),
  });
  animate(group, 0, false, false, 9);
  // With the first step a cloak has hung itself on, which brings bones of its own (mantle.js). They count as
  // well, or throng.js draws one man's cloak with the bones of the next.
  if (!ghost) body.material = clothing(skeleton.bones.length);
  return group;
}
export function gaitSpeed({ arms, race, mountKind }) {
  return arms ? paces[race] : ([10.6, 9.1, 11.76][mountKind] ?? 11);
}
export function animate(model, t, moving, riding = false, sinceCast = 1, casting = false) {
  // Newer sculptures bring their own choreography.
  if (model.userData.pose) return model.userData.pose(t, moving, sinceCast, casting);
  if (model.userData.rig) {
    perform(model, t, moving, riding, sinceCast, casting);
    drape(model, t, riding);
    return;
  }
  const { feet, tail, hover, hop, mountKind } = model.userData;
  if (tail) tail.rotation.y = Math.sin(t * 4.1) * (moving ? 0.32 : 0.135);
  if (hover) hover.position.y = 0.21 + 0.15 * Math.sin(t * 3.7);
  if (hop) hop.position.y = moving ? 0.368 * Math.abs(Math.sin(t * 6)) : 0.037 * Math.sin(t * 2.7);
  const swing = moving ? Math.sin(t * gaitSpeed(model.userData)) : 0;
  feet?.forEach((leg, i) => {
    const side = i % 4 === 0 || i % 4 === 3 ? 1 : -1;
    leg.rotation.x = riding ? -0.53 : swing * (mountKind === 1 ? 0.458 : 0.625) * side;
    if (model.userData.wings) leg.rotation.x = (i < 2 ? 0.8 : 0.988) + 0.085 * Math.sin(t * 4.7);
  });
  model.userData.wings?.forEach(
    (wing, i) => (wing.rotation.z = Math.sin(t * 4.7) * 0.53 * (i === 0 ? -1 : 1)),
  );
}
// Things to gather, open or step through. Fixed parts merge into one cached mesh, and anything
// that turns or swirls is a second one.
export function pickup(e) {
  const base = prop(e.kind + e.zone, relics[e.kind](e));
  if (e.kind === 'herb') {
    base.userData.pose = (t) => (base.rotation.z = 0.045 * Math.sin(t * 1.7) + 0.02 * Math.sin(t * 4.1));
    return base;
  }
  if (e.kind === 'chest' || e.kind === 'ore') return base;
  const group = new T.Group();
  group.add(base);
  if (e.kind === 'portal') {
    const veil = rift(e);
    group.add(veil);
    group.userData.pose = (t) => (veil.material.uniforms.time.value = t);
  } else {
    const heart = prop('heart' + e.kind, relics[e.kind + 'Heart']);
    group.add(heart);
    group.userData.pose = (t) => {
      heart.position.y = 0.07 * Math.sin(t * 1.6);
      heart.rotation.y = t * 0.7;
    };
  }
  return group;
}
