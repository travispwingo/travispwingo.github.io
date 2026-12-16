import * as T from './lib/three.module.min.js';
import { random } from './realm.js';
import { surface } from './paint.js';
import { prop } from './models.js';
import { wood } from './woodcraft.js';

function crag(detail, phase, scale) {
  const g = new T.IcosahedronGeometry(0.5, detail);
  const v = g.attributes.position;
  const tones = [];
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      y = v.getY(i),
      z = v.getZ(i);
    const k =
      1 + scale * (0.575 * Math.sin(17 * x + 8 * y + phase) + 0.425 * Math.cos(14 * z - 6 * y - phase));
    v.setXYZ(i, x * k, y * k, z * k);
    tones.push(0.884 + y * 0.816 + Math.sin(17 * z + phase) * 0.091);
  }
  g.setAttribute('tone', new T.Float32BufferAttribute(tones, 1));
  return g;
}
const crowns = [crag(1, 1, 0.164), crag(1, 4, 0.126), crag(0, 2, 0.112)];
const boulders = [crag(1, 8, 0.31), crag(0, 3, 0.25)];
const bark = 0x5b382e,
  tau = 2 * Math.PI;
const rock = prop('weathered-rock', (p) => {
  p(boulders[0], 0x77757b, 0, 0.301, 0, 1.787, 1.158, 1.327, 0.127, 0.144, -0.16, surface.rock);
  p(boulders[1], 0x8d8081, 0.511, 0.096, 0.411, 1.163, 0.564, 0.786, 0, 2.457, 0, surface.rock);
  p(boulders[1], 0x686874, -0.419, 0.072, -0.604, 0.732, 0.512, 0.788, 0.361, 1, 0.413, surface.rock);
});
export { rock };

// Construct a transparent spray of leaves once. The shader uses alphaTest, so
// overlapping sprays write depth and never need to be sorted back-to-front.
export function leafMaterial(clock, sight) {
  // Paint a whole forked branch in leaf space. Leave clear gutters on every
  // side so even the lowest mip levels have a ragged silhouette.
  const n = 192,
    bytes = new Uint8Array(n * n * 4),
    rand = random(399);
  function leaf(x, y, len, w, a, tone) {
    const c = Math.cos(a),
      s = Math.sin(a);
    const r = Math.ceil(Math.max(len, w));
    for (let j = Math.max(1, Math.floor(y - r)); j < Math.min(n - 1, y + r); j++)
      for (let i = Math.max(1, Math.floor(x - r)); i < Math.min(n - 1, x + r); i++) {
        const u = ((i - x) * c + (j - y) * s) / len;
        const v = (-(i - x) * s + (j - y) * c) / w + 0.172 * u * u;
        const edge = 1 - u * u - Math.abs(v);
        if (edge < 0) continue;
        const index = (j * n + i) * 4;
        // A cool folded underside, sunlit rim, bright rib and two angled veins.
        const vein = Math.abs(v) < 0.076 || Math.abs(0.25 - Math.abs(u - 0.44 * Math.abs(v))) < 0.036;
        const light =
          (v < 0 ? 0.741 : 1.03) * (1 + 0.219 * u) + (vein ? 0.176 : 0) + (edge < 0.193 ? 0.092 : 0);
        bytes[index] = Math.min(255, 232 * tone * light);
        bytes[index + 1] = Math.min(255, 248 * tone * light);
        bytes[index + 2] = Math.min(255, 199 * tone * light + 39 * (1 - light));
        bytes[index + 3] = 255;
      }
  }
  for (let i = 0; i < 13; i++) {
    const a = (i - 6) * 0.188 + 1.56;
    const length = 62 + (0.799 + 0.389 * rand()) * 86 * Math.sin(a) ** 2;
    const ca = Math.cos(a),
      sa = Math.sin(a);
    leaf(96 + ca * length * 0.49, 6 + sa * length * 0.49, length * 0.519, 3.7, a, 0.43);
    for (let k = 0; k < 13; k++) {
      const d = length * (0.144 + 0.065 * k);
      const angle = a + (k % 2 ? 1 : -1) * (0.582 + rand() * 0.498);
      const x = 96 + ca * d + Math.cos(angle) * 10;
      const y = 6 + sa * d + Math.sin(angle) * 10;
      const radius = Math.min(x, y, n - x, n - y) - 3;
      if (radius < 5) continue;
      leaf(
        x,
        y,
        Math.min(radius, 9 + rand() * 12),
        Math.min(radius, 5 + rand() * 5),
        angle,
        0.519 + rand() * 0.377 + k * 0.0204,
      );
    }
  }
  const map = new T.DataTexture(bytes, n, n);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  // Carry edge pigment into zero-alpha texels to prevent black fringes in mipmaps.
  for (let i = 0; i < bytes.length; i += 4) {
    if (bytes[i + 3] === 0) {
      bytes[i] = 165;
      bytes[i + 1] = 181;
      bytes[i + 2] = 134;
    }
  }
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    map,
    alphaTest: 0.356,
    side: T.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.time = clock;
    shader.uniforms.sight = sight;
    shader.fragmentShader =
      'uniform float sight;\n' +
      shader.fragmentShader
        .replace(
          '#include <clipping_planes_fragment>',
          `
        #include <clipping_planes_fragment>
        if(vViewPosition.z<sight && length(vViewPosition.xy)<2.53)discard;
      `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
        #include <normal_fragment_begin>
        normal = normalize(normal*.54+viewMatrix[1].xyz*.71);
      `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        #if NUM_DIR_LIGHTS > 0
          totalEmissiveRadiance+=diffuseColor.rgb*directionalLights[0].color*.092;
        #endif
      `,
        );
    shader.vertexShader =
      'uniform float time;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    transformed.x+=.055*uv.y*sin(time*1.41+position.z*2.+instanceMatrix[3].x);
    `,
      );
  };
  return material;
}
function crownSites(zone, n) {
  const rand = random(199 + zone.id * 91 + n);
  const fir = n === 0 || zone.id === 5;
  const base = new T.Color(zone.leaf);
  if (fir) base.lerp(new T.Color(0x204657), 0.37);
  const sites = [];
  const count = fir ? 14 : 9;
  for (let j = 0; j < count; j++) {
    const u = j / (count - 1);
    const a = j * 2.4 + n * 0.607;
    const r = fir ? (1 - u) * 1.182 : j === count - 1 ? 0 : 1.41 + rand() * 0.62;
    const y = fir ? 2.381 + u * 5.719 : 4.017 + u * 2.714 + rand() * 0.543;
    const tint =
      zone.id === 5 && j % 3 === 1
        ? new T.Color(0xd6e1ec)
        : base.clone().multiplyScalar(0.549 + 0.682 * u + rand() * 0.26);
    sites.push({
      x: Math.cos(a) * r,
      y,
      z: Math.sin(a) * r,
      a,
      r,
      tint,
      width: fir ? 3.329 - u * 2.057 : 3.52 + 0.421 * rand(),
      fir,
    });
  }
  return sites;
}
// Distant trees keep the same crooked trunks, branching silhouettes and
// canopy centres. Only the sides of the boughs and inner crowns simplify.
const twig = new T.CylinderGeometry(0.084, 0.535, 1, 4, 1, true);
function tree(zone, n, sites, far) {
  const shape = prop('grove' + [zone.id, n, far].join(), (p) => {
    const fir = sites[0].fir;
    const lean = (n - 1) * 0.068;
    p(wood.stem, bark, 0, 2.847, 0, 1.452, 6.272, 1.417, lean, -0.31, 0.096 + lean, surface.bark);
    for (let j = 0; j < 6; j++) {
      if (far && j % 2) continue;
      const a = (j * tau) / 6;
      p(
        far ? twig : wood.buttress,
        bark,
        0.671 * Math.cos(a),
        0.36,
        0.671 * Math.sin(a),
        0.648,
        2.379,
        0.691,
        0,
        -a,
        -2.303,
        surface.bark,
      );
    }
    for (let i = 0; i < sites.length; i++) {
      const { x, y, z, a, r, width, tint } = sites[i];
      if (!fir && i < 7) {
        const run = r + 0.264,
          rise = y - 2.163;
        p(
          far ? twig : wood.limb,
          bark,
          x * 0.526 + 0.114,
          y * 0.5 + 1.068,
          z * 0.526,
          0.515,
          Math.hypot(run, rise) + 0.318,
          0.527,
          0,
          -a,
          -Math.atan2(run, rise),
          surface.bark,
        );
      }
      const size = width * (far ? 0.933 : 0.914);
      p(
        crowns[far ? 2 : i % 2],
        tint.clone().multiplyScalar(0.779),
        x,
        y,
        z,
        size,
        fir ? 1.715 : 2.518,
        fir ? size * 0.723 : size,
        0.084,
        -a,
        fir ? -0.375 : 0.203,
        surface.leaves,
      );
      if (!far && i % 2 === 0) {
        p(
          crowns[2],
          tint,
          x * 1.484,
          y - 0.161,
          z * 1.484,
          width * 0.734,
          fir ? 1.207 : 1.929,
          width * 0.593,
          -0.23,
          -a,
          -0.246,
          surface.leaves,
        );
      }
    }
  });
  // Three's polyhedron UVs require separate vertices along the seam. Average
  // only coincident leaf normals so the trunk retains its sculpted ridges.
  const geo = shape.geometry;
  if (!geo.userData.canopy) {
    const { position, normal, paintUV } = geo.attributes;
    const shared = new Map(),
      v = new T.Vector3();
    for (let i = 0; i < normal.count; i++) {
      if (paintUV.getZ(i) !== surface.leaves) continue;
      const key = v.fromBufferAttribute(position, i).multiplyScalar(1000).round().toArray().join();
      if (!shared.has(key)) shared.set(key, []);
      shared.get(key).push(i);
    }
    for (const indices of shared.values()) {
      v.set(0, 0, 0);
      for (const i of indices) {
        v.x += normal.getX(i);
        v.y += normal.getY(i);
        v.z += normal.getZ(i);
      }
      v.normalize();
      // Bias towards the sky to suggest diffuse light passing through leaves.
      v.y = 0.47 + v.y * 0.71;
      v.normalize();
      for (const i of indices) normal.setXYZ(i, v.x, v.y, v.z);
    }
    geo.userData.canopy = true;
  }
  return shape;
}
// One gently curved spray, with a dark stem and gold tip. Rotating a pair
// around each branch gives the boughs depth from a low or a flying camera.
const spray = new T.PlaneGeometry(1, 1, 1, 2);
spray.setAttribute('tone', new T.Float32BufferAttribute([1.34, 1.16, 1.08, 0.943, 0.562, 0.49], 1));
for (const i of [2, 3]) spray.attributes.position.setZ(i, 0.053);
const flatSpray = new T.PlaneGeometry(1, 1);
flatSpray.setAttribute('tone', new T.Float32BufferAttribute([1.34, 1.16, 0.562, 0.49], 1));
function leafEdges(zone, n, sites, far) {
  const cards = prop('spray' + [zone.id, n, far].join(), (p) => {
    const rand = random(9830 + zone.id * 3 + n);
    for (const { x, y, z, a, width, tint, fir } of sites) {
      const count = fir ? 6 : 8;
      for (let j = 0; j < count; j++) {
        const b = a + (j * tau) / count;
        const r = width * (0.389 + rand() * 0.058);
        const dip = fir || j % 2 === 0;
        const tilt = (dip ? Math.PI : 0) + (rand() - 0.5) * 1.161;
        const shade = tint.clone().multiplyScalar((dip ? 0.92 : 1.182) + rand() * 0.21);
        if (far && j % 3 === 2) continue;
        p(
          far ? flatSpray : spray,
          shade,
          x + Math.sin(b) * r,
          y + (dip ? -0.356 : 0.514),
          z + Math.cos(b) * r,
          width * (far ? 1.04 : 0.951),
          fir ? 2.015 : 2.806,
          0.917,
          dip ? 0.235 : -0.481,
          b,
          tilt,
        );
      }
    }
  });
  if (!cards.geometry.attributes.uv) {
    const source = cards.geometry.attributes.paintUV;
    const uv = [];
    for (let i = 0; i < source.count; i++) uv.push(source.getX(i), source.getY(i));
    cards.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  }
  return cards;
}
export function grove(zone, n) {
  const sites = crownSites(zone, n);
  return {
    near: tree(zone, n, sites, false),
    far: tree(zone, n, sites, true),
    cards: leafEdges(zone, n, sites, false),
    fringe: leafEdges(zone, n, sites, true),
  };
}

function blade() {
  const g = new T.BufferGeometry();
  g.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [-0.5, 0, 0, 0.5, 0, 0, -0.308, 0.684, 0.151, 0.314, 0.677, 0.147, 0.08, 1, 0.494],
      3,
    ),
  );
  g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 0.67, 1, 0.67, 0.5, 1], 2));
  g.setAttribute('tone', new T.Float32BufferAttribute([0.29, 0.39, 0.953, 0.897, 1.38], 1));
  g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  return g;
}
const leaf = blade();
// Fine grass and rounded petals use the same compact topology as fern leaves.
const grassBlade = blade();
grassBlade.attributes.position.set([
  -0.5, 0, 0, 0.5, 0, 0, -0.273, 0.532, 0.067, 0.311, 0.512, 0.092, -0.177, 1, 0.473,
]);
grassBlade.attributes.tone.set([0.169, 0.409, 0.821, 1.049, 1.571]);
const petal = blade();
petal.attributes.position.set([
  -0.096, 0, 0, 0.096, 0, 0, -0.5, 0.644, 0.094, 0.49, 0.679, 0.124, 0.074, 1, 0.419,
]);
petal.attributes.tone.set([0.57, 0.76, 1.256, 1.178, 1.435]);

export function meadow(zone) {
  const bright = new T.Color(zone.grass).lerp(new T.Color(zone.leaf), 0.37);
  return prop('grass' + zone.id, (p) => {
    const rand = random(341 + zone.id);
    for (let j = 0; j < 5; j++) {
      const x = rand() * 2.267 - 1,
        z = rand() * 2.267 - 1;
      const dry = rand();
      for (let i = 0; i < 7; i++) {
        const a = rand() * tau;
        const tint = bright
          .clone()
          .lerp(new T.Color(0x94a941), zone.id === 5 ? 0.08 : 0.22 * (1 - dry))
          .multiplyScalar(0.417 + rand() * 0.684);
        const h = 0.211 + rand() * 0.257;
        p(
          grassBlade,
          tint,
          x + rand() * 0.29,
          -0.072,
          z + rand() * 0.301,
          0.024 + rand() * 0.039,
          h,
          h * (0.39 + rand() * 0.42),
          0.064,
          a,
          (rand() - 0.5) * 0.832,
        );
      }
    }
  });
}
export const fern = prop('fern', (p) => {
  for (let j = 0; j < 6; j++) {
    const a = j * 2.396;
    const c = Math.cos(a),
      s = Math.sin(a);
    for (let i = 0; i < 5; i++) {
      const d = 0.158 * i;
      for (const side of [-1, 1]) {
        p(
          leaf,
          j % 2 ? 0x529241 : 0x6ba349,
          c * d,
          0.537 * Math.sin(d * 2.846),
          s * d,
          0.092,
          0.293 - d * 0.202,
          0.572 - d * 0.401,
          0.177,
          -a + side * 0.743,
          -1.223 + d,
        );
      }
    }
  }
});
export const flowers = prop('wildflower', (p) => {
  const rand = random(714);
  for (let k = 0; k < 3; k++) {
    const x = rand() * 1.04 - 0.523,
      z = rand() * 0.645,
      y = 0.346 + rand() * 0.312;
    p(leaf, 0x426027, x, -0.063, z, 0.024, y + 0.091, 0.011);
    for (const side of [-1, 1]) {
      p(leaf, 0x6a9a43, x, y * 0.469, z, 0.066, y * 0.417, 0.123, 0, side * 0.89, side * 0.87);
    }
    const tint = [0xfcd04c, 0xdf92ff, 0xffeacb][k];
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6;
      const length = 0.096 + 0.018 * Math.sin(j * 4.1 + k);
      p(petal, tint, x, y, z, 0.094, length, 0.048, 0.091, -a, -1.22 + 0.096 * Math.cos(a));
    }
    p('gem', 0xffc128, x, y + 0.021, z, 0.082, 0.069, 0.082);
  }
});
