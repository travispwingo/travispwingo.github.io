import * as T from './lib/three.module.min.js';
import { prop } from './models.js';
import { surface } from './paint.js';
import { mounts } from './realm.js';

const sides = [-1, 1],
  night = 0x21172a,
  bone = 0xffe9c1,
  gold = 0xf6b342,
  ice = 0x98fbff;
// Rim light marks rare spirits while preserving the volume of the underlying coat.
const spectral = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.47, metalness: 0.12 });
spectral.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `
  #include <emissivemap_fragment>
  float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
  totalEmissiveRadiance+=vec3(.12,.86,1.)*(edge+.07)+diffuseColor.rgb*.17;
 `,
  );
};
// Each cross section supplies a point on the spine, width, depth and
// optional paint value. Sweeping the section along its local tangent lets
// one seamless mesh describe a cheekbone, a hooked beak or a bent hock.
function sweep(p, color, rings, sides = 8, transverse = false, tile = -1) {
  const g = new T.PlaneGeometry(1, 1, sides, rings.length - 1);
  const { position } = g.attributes;
  const hide = tile === surface.fur;
  const tone = new T.BufferAttribute(new Float32Array(position.count), 1);
  const centres = rings.map((r) => new T.Vector3().fromArray(r));
  const axis = transverse ? new T.Vector3(0, 0, 1) : new T.Vector3(1, 0, 0);
  const dir = new T.Vector3(),
    u = new T.Vector3(),
    v = new T.Vector3(),
    pt = new T.Vector3();
  for (let i = 0; i < rings.length; i++) {
    const [, , , w, d = w, light = 1] = rings[i];
    dir.subVectors(centres[Math.min(i + 1, rings.length - 1)], centres[Math.max(0, i - 1)]).normalize();
    v.crossVectors(dir, axis).normalize();
    u.crossVectors(v, dir);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j,
        a = (j / sides - 0.5) * Math.PI * 2;
      pt.copy(centres[i])
        .addScaledVector(u, 0.5 * w * Math.sin(a))
        .addScaledVector(v, 0.5 * d * Math.cos(a));
      position.setXYZ(k, pt.x, pt.y, pt.z);
      // Curved strokes follow the animal's grain. A warmer flank separates
      // the saddle of dark fur from the shadow under the belly.
      const grain = hide ? 0.86 + 0.16 * Math.cos(4 * a) + 0.147 * Math.sin(i * 2.16 + Math.abs(a) * 3.1) : 1;
      tone.setX(k, grain * light * (0.89 + 0.204 * Math.cos(a) + 0.084 * Math.cos(a * 3)));
    }
  }
  g.setAttribute('tone', tone);
  g.computeVertexNormals();
  p(g, color, 0, 0, 0, 1, 1, 1, 0, 0, 0, tile);
}
function fur(p, color, rings, sides = 10) {
  sweep(p, color, rings, sides, false, surface.fur);
}
// Surface nets over a smooth union of anatomical volumes. This runs once for
// each cached species. Adjacent shoulders, rib cage, cheek and neck share
// vertices, so their painted markings and highlights flow around one form.
const ramp = (a, b, n) => T.MathUtils.smoothstep(n, a, b);
const pigment = (hex) => new T.Color(hex);
function anatomy(p, step, volumes, paint, tile = surface.fur) {
  // [side offset, height, forward, three radii, pitch, blend radius].
  // The positive half of the field is reflected for bilateral anatomy.
  let width = 0,
    low = Infinity,
    high = -Infinity,
    back = Infinity,
    front = -Infinity;
  const fields = volumes.map(([x, y, z, w, h, d, angle = 0, k = 0.102]) => {
    const radius = Math.max(h, d);
    width = Math.max(width, x + w + k);
    low = Math.min(low, y - radius - k);
    high = Math.max(high, y + radius + k);
    back = Math.min(back, z - radius - k);
    front = Math.max(front, z + radius + k);
    return {
      x,
      y,
      z,
      iw: 1 / w,
      ih: 1 / h,
      id: 1 / d,
      k,
      cs: Math.cos(angle),
      sn: Math.sin(angle),
      min: Math.min(w, h, d),
    };
  });
  const nx = 2 * Math.ceil(width / step) + 5,
    ny = Math.ceil((high - low) / step) + 5,
    nz = Math.ceil((front - back) / step) + 5;
  const ox = -(nx - 1) * 0.5 * step,
    oy = low - step * 2,
    oz = back - step * 2;
  const stride = nx * ny,
    field = new Float32Array(stride * nz);
  field.fill(10);
  for (const { x, y, z, iw, ih, id, k, cs, sn, min } of fields) {
    const rx = (1 + k / min) / iw,
      ry = (1 + k / min) * (Math.abs(cs) / ih + Math.abs(sn) / id),
      rz = (1 + k / min) * (Math.abs(sn) / ih + Math.abs(cs) / id);
    const y0 = Math.max(0, Math.floor((y - ry - oy) / step)),
      y1 = Math.min(ny, Math.ceil((y + ry - oy) / step) + 1);
    const z0 = Math.max(0, Math.floor((z - rz - oz) / step)),
      z1 = Math.min(nz, Math.ceil((z + rz - oz) / step) + 1);
    for (let iz = z0; iz < z1; iz++)
      for (let iy = y0; iy < y1; iy++) {
        const dy = oy + iy * step - y,
          dz = oz + iz * step - z,
          r2 = ((dy * cs + dz * sn) * ih) ** 2 + ((dz * cs - dy * sn) * id) ** 2;
        const row = iz * stride + iy * nx;
        for (let ix = 0; ix < nx; ix++) {
          const dx = Math.abs(ox + ix * step) - x;
          if (Math.abs(dx) > rx) continue;
          const sample = (Math.sqrt(r2 + (dx * iw) ** 2) - 1) * min;
          const i = row + ix,
            old = field[i],
            mix = Math.max(0, k - Math.abs(sample - old)) / k;
          field[i] = Math.min(sample, old) - mix * mix * k * 0.25;
        }
      }
  }
  const vertices = [],
    faces = [],
    colors = [],
    uv = [],
    lookup = new Int32Array(field.length);
  const axis = [1, nx, stride],
    corner = [0, 1, nx, nx + 1, stride, stride + 1, stride + nx, stride + nx + 1];
  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const i = x + y * nx + z * stride;
        let mask = 0;
        for (let j = 0; j < 8; j++) if (field[i + corner[j]] < 0) mask |= 1 << j;
        if (mask === 0 || mask === 255) continue;
        let dx = 0,
          dy = 0,
          dz = 0,
          count = 0;
        for (let dir = 0; dir < 3; dir++) {
          const bit = 1 << dir;
          for (let j = 0; j < 8; j++) {
            if (j & bit) continue;
            const a = field[i + corner[j]],
              b = field[i + corner[j + bit]];
            if (a < 0 === b < 0) continue;
            const t = a / (a - b);
            dx += dir === 0 ? t : j & 1;
            dy += dir === 1 ? t : (j >> 1) & 1;
            dz += dir === 2 ? t : (j >> 2) & 1;
            count++;
          }
        }
        const px = ox + step * (x + dx / count),
          py = oy + step * (y + dy / count),
          pz = oz + step * (z + dz / count);
        const v = (lookup[i] = vertices.length / 3);
        vertices.push(px, py, pz);
        const c = paint(Math.abs(px), py, pz);
        colors.push(c.r, c.g, c.b);
        uv.push(
          0.18 + (0.65 * (py - oy)) / (ny * step) + 0.06 * Math.sin(3 * pz) + 0.18 * Math.abs(px),
          0.99 - (pz - oz) / (nz * step),
        );
        for (let j = 0; j < 3; j++) {
          if (field[i] < 0 === field[i + axis[j]] < 0) continue;
          const a = axis[(j + 1) % 3],
            b = axis[(j + 2) % 3];
          const l = lookup[i - a],
            r = lookup[i - b],
            q = lookup[i - a - b];
          if (mask & 1) faces.push(v, l, q, q, r, v);
          else faces.push(v, r, q, q, l, v);
        }
      }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.setIndex(faces);
  g.computeVertexNormals();
  p(g, 0xffffff, 0, 0, 0, 1, 1, 1, 0, 0, 0, tile);
  // Anchor each lid to this exact smoothed skull. A constant world-space
  // offset would leave the iris buried inside a broader cheek.
  const skull = new T.Mesh(g, spectral),
    ray = new T.Raycaster();
  return (x, y, z, yaw, ...style) => {
    const normal = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
    const from = new T.Vector3(x, y, z).addScaledVector(normal, 0.38);
    ray.set(from, normal.negate());
    const hit = ray.intersectObject(skull, false)[0];
    const contact = hit?.point ?? new T.Vector3(x, y, z);
    eye(p, contact.x, y, contact.z, yaw, ...style);
  };
}
// Strands taper along a cubic curve, broad at the root and twisted at the
// tip. A shallow ridge and painted groove break up a solid strip of hair.
function brush(p, c, path, width, axis = [1, 0, 0], depth = 0.22, material = surface.fur) {
  const curve = new T.CubicBezierCurve3(...path.map((v) => new T.Vector3(...v)));
  const g = new T.PlaneGeometry(1, 1, 6, 6);
  const { position } = g.attributes,
    tone = new T.BufferAttribute(new Float32Array(position.count), 1);
  const ref = new T.Vector3(...axis),
    u = new T.Vector3(),
    v = new T.Vector3(),
    pt = new T.Vector3();
  for (let row = 0; row <= 6; row++) {
    const t = row / 6,
      centre = curve.getPoint(t),
      tangent = curve.getTangent(t);
    v.crossVectors(tangent, ref).normalize();
    u.crossVectors(v, tangent);
    const size = width * (0.51 + 0.57 * Math.sin(Math.PI * (t + 0.11))) * (1 - t ** 2) * 0.5 + 0.001;
    for (let j = 0; j <= 6; j++) {
      const a = (j / 6 - 0.5) * Math.PI * 2 + t * 0.625,
        k = row * 7 + j;
      pt.copy(centre)
        .addScaledVector(u, size * Math.sin(a))
        .addScaledVector(v, size * depth * Math.cos(a));
      position.setXYZ(k, pt.x, pt.y, pt.z);
      tone.setX(k, (0.55 + 0.64 * Math.sin(t * 2.39) + 0.17 * t) * (0.94 + 0.175 * Math.cos(a * 3)));
    }
  }
  g.setAttribute('tone', tone);
  g.computeVertexNormals();
  p(g, c, 0, 0, 0, 1, 1, 1, 0, 0, 0, material);
}
// A single convex eye surface with a painted upper lid, warm iris, dark
// pupil and pinpoint of light. No disconnected beads on the eyelids.
function eye(p, x, y, z, yaw, w, h, iris, amphibian = false, tilt = 0) {
  const g = new T.PlaneGeometry(1, 1, 16, 7),
    { position } = g.attributes;
  const rgb = [],
    base = pigment(iris),
    pupil = pigment(0x140d19),
    shimmer = pigment(0xffe7ac);
  for (let j = 0; j <= 7; j++) {
    const r = [0, 0.23, 0.36, 0.421, 0.59, 0.731, 0.802, 1][j];
    for (let i = 0; i <= 16; i++) {
      const a = (-2 * Math.PI * i) / 16,
        u = r * Math.sin(a),
        v = r * Math.cos(a);
      const height = v * (1 - Math.abs(u) * (amphibian ? 0.011 : 0.317));
      position.setXYZ(j * 17 + i, u * 0.5, height * 0.5, (amphibian ? 0.481 : 0.376) * (1 - r * r) - 0.086);
      const inside = amphibian ? Math.hypot(u * 0.706, v * 1.331) : Math.hypot(u * 1.38, v);
      const col = base.clone().multiplyScalar(1.94 - 1.44 * v);
      col.lerp(pupil, 1 - ramp(0.31, 0.49, inside));
      col.lerp(pupil, ramp(0.64, 0.861, r));
      if (Math.hypot(u + 0.183, v - 0.251) < 0.175) col.copy(shimmer).multiplyScalar(3);
      rgb.push(col.r, col.g, col.b);
    }
  }
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  g.computeVertexNormals();
  p(g, 0xffffff, x, y, z, w, h, w * 0.674, 0, yaw, tilt);
}
function pinna(p, s, c, inner, x, y, z, w, h, spread, sweepBack) {
  const geo = new T.PlaneGeometry(1, 1, 12, 8),
    { position } = geo.attributes,
    colors = [];
  const base = pigment(c),
    rose = pigment(inner),
    ridge = pigment(0xecaf7f);
  for (let row = 0; row <= 8; row++) {
    const t = 1 - row / 8;
    const span = 0.5 * (0.73 + 0.531 * Math.sin((t + 0.103) * Math.PI)) * (1 - t ** 3.75);
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12 - 0.5) * Math.PI * 2,
        u = Math.sin(a),
        v = Math.cos(a);
      const fold = v > 0 ? 0.687 * (1 - u * u) ** 2 : 0;
      position.setXYZ(
        row * 13 + i,
        s * spread * (t + 0.07 * Math.sin(t * Math.PI)) + span * w * u,
        t * h,
        -sweepBack * t * t + w * span * (0.53 * v - fold * 0.56),
      );
      const col = base.clone().multiplyScalar(0.57 + 0.86 * t);
      if (v > 0.01) col.lerp(rose, Math.min(1, fold * 1.48)).lerp(ridge, ramp(0.59, 1, Math.abs(u)) * 0.433);
      colors.push(col.r, col.g, col.b);
    }
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  p(geo, 0xffffff, s * x, y, z, 1, 1, 1, 0, s * 0.702, 0, -1);
}
function boar(p) {
  const copper = pigment(0xb35d38),
    umber = pigment(0x42202b),
    snout = pigment(0xb96953);
  const gaze = anatomy(
    p,
    0.061,
    [
      [0, 0.806, -0.41, 0.527, 0.496, 0.672],
      [0, 0.879, 0.186, 0.613, 0.626, 0.786],
      [0.364, 0.786, 0.341, 0.251, 0.458, 0.367, 0.183],
      [0.31, 0.74, -0.562, 0.241, 0.352, 0.338],
      [0, 1.235, 0.312, 0.455, 0.5, 0.63, 0.214],
      [0, 0.929, 0.808, 0.482, 0.503, 0.562, 0.59],
      [0.292, 0.712, 0.964, 0.196, 0.277, 0.284, 0.617],
      [0, 0.683, 1.184, 0.293, 0.242, 0.493, 0.507],
      [0, 0.512, 1.173, 0.258, 0.152, 0.408, 0.351],
      [0, 0.557, 1.525, 0.247, 0.187, 0.121, -0.24, 0.047],
      [0.251, 1.004, 1.131, 0.154, 0.092, 0.211, 0.481, 0.036],
    ],
    (x, y, z) => {
      const col = copper.clone().lerp(umber, ramp(0.36, 0.863, z) * 0.57);
      col.lerp(umber, ramp(0.919, 1.536, y) * 0.797);
      const d = Math.sin(z * 14.13 + y * 4.47 + 0.76 * Math.sin(8 * y));
      col.lerp(umber, ramp(0.528, 1, d) * ramp(0.412, 0.942, y) * (1 - ramp(-0.431, 0.101, z)) * 0.783);
      col.lerp(snout, ramp(1.315, 1.474, z));
      return col.multiplyScalar(0.54 + 0.832 * ramp(0.257, 0.981, y));
    },
  );
  for (const s of sides) {
    // Flared nostril and an upswept ivory tusk recessed into the jaw.
    gaze(0.094 * s, 0.587, 1.631, s * 0.175, 0.092, 0.129, 0x491521, false, s * 0.256);
    gaze(0.326 * s, 0.921, 1.165, s * 0.966, 0.201, 0.141, 0xffbf2b, false, 0.261 * s);
    pinna(p, s, 0x6a3432, 0x9f4d43, 0.295, 1.18, 0.87, 0.321, 0.356, 0.227, 0.156);
    sweep(
      p,
      bone,
      [
        [0.156 * s, 0.446, 1.318, 0.155, 0.19, 0.362],
        [0.31 * s, 0.41, 1.43, 0.245, 0.24, 0.55],
        [0.428 * s, 0.445, 1.545, 0.205, 0.21, 0.8],
        [0.52 * s, 0.56, 1.625, 0.147],
        [0.535 * s, 0.71, 1.65, 0.108],
        [0.49 * s, 0.833, 1.624, 0.062],
        [0.405 * s, 0.94, 1.555, 0],
      ],
      11,
      true,
    );
    // Iron-dark jaw ring sets the ivory apart from the muzzle.
    sweep(
      p,
      0x2c1820,
      [
        [0.2 * s, 0.433, 1.345, 0.213, 0.245],
        [0.257 * s, 0.418, 1.388, 0.247, 0.268],
      ],
      9,
      true,
    );
    // Stiff guard bristles stand highest over the shoulders; pale tips catch the light.
    for (let j = 0; j < 9; j++) {
      const z = 0.86 - 0.17 * j,
        y = 1.504 - 0.56 * (z - 0.25) ** 2,
        rise = 0.23 + 0.2 * Math.exp(-((z - 0.3) ** 2) / 0.2);
      for (const [c, x, lift, w] of [
        [0x351826, 0.055, 1, 0.252],
        [0xbb784f, 0.074, 1.079, 0.043],
      ])
        brush(
          p,
          c,
          [
            [s * x, y - 0.16, z],
            [s * (x + 0.035), y + rise * 0.55 * lift, z - 0.045],
            [s * (x + 0.065), y + rise * 0.87 * lift, z - 0.13],
            [s * (x + 0.085 + 0.02 * Math.sin(j * 2)), y + rise * lift, z - 0.27],
          ],
          w,
          [1, 0, 0],
          0.6,
          surface.hair,
        );
    }
    for (let j = 0; j < 7; j++) {
      const z = 0.994 - 0.116 * j,
        y = 0.922 + 0.091 * Math.sin(0.682 * j),
        x = 0.371 + 0.029 * j;
      brush(
        p,
        j % 2 ? 0x8b4426 : 0x863421,
        [
          [s * x, y + 0.125, z],
          [s * (x + 0.123), y - 0.072, z - 0.079],
          [s * (x + 0.123), y - 0.172, z - 0.135],
          [s * (x + 0.092), y - 0.279 - 0.1 * Math.cos(j), z - 0.214],
        ],
        0.236,
        [0, 0, 1],
        0.416,
      );
    }
    for (let j = 0; j < 8; j++) {
      const z = 0.964 - 0.173 * j,
        y = 1.454 - 0.479 * (z - 0.19) ** 2;
      brush(
        p,
        j % 3 === 0 ? 0x963d1e : 0x4f2122,
        [
          [s * 0.042, y - 0.151, z],
          [s * 0.153, y + 0.167, z - 0.092],
          [s * 0.217, y + 0.256, z - 0.228],
          [s * 0.198, y + 0.17 + 0.069 * Math.sin(j * 3), z - 0.555],
        ],
        0.337,
        [1, 0, 0],
        0.52,
      );
    }
    brush(
      p,
      0x411c20,
      [
        [s * 0.163, 0.963, 1.211],
        [s * 0.264, 0.988, 1.217],
        [s * 0.391, 1.053, 1.122],
        [s * 0.469, 1.127, 0.949],
      ],
      0.119,
      [0, 1, 0],
      0.693,
    );
  }
  sweep(
    p,
    0x894331,
    Array.from({ length: 20 }, (_, i) => [
      0,
      0.948 + 0.162 * Math.sin(i * 0.338),
      -1.121 + 0.16 * Math.cos(i * 0.338),
      0.092 - 0.004 * i,
    ]),
    7,
  );
}
function mireling(p) {
  const moss = pigment(0x388064),
    belly = pigment(0xf1bd5d),
    lime = pigment(0x99c246),
    dark = pigment(0x173e42);
  const gaze = anatomy(
    p,
    0.062,
    [
      [0, 0.516, -0.184, 0.842, 0.514, 1.029],
      [0, 0.574, 0.363, 0.869, 0.417, 0.681],
      [0.493, 0.934, 0.479, 0.289, 0.377, 0.321, -0.226],
      [0.506, 0.912, 0.652, 0.269, 0.282, 0.187],
      [0, 0.399, 0.684, 0.702, 0.349, 0.427, 0.148],
      [0, 0.662, 0.799, 0.633, 0.16, 0.346],
      [0.752, 0.35, -0.499, 0.321, 0.37, 0.573, 0.458],
      [0.794, 0.241, -0.193, 0.206, 0.166, 0.534, -0.016, 0.081],
      [0.563, 0.459, 0.29, 0.17, 0.285, 0.231],
    ],
    (x, y, z) => {
      const col = moss.clone().lerp(lime, ramp(-0.391, 0.814, z));
      const spots = Math.sin(25 * z + 4 * y) + Math.cos(x * 22 - 0.659 * z) + Math.sin(y * 28);
      col.lerp(dark, 0.614 * ramp(1.539, 2.175, spots));
      col.lerp(lime, 0.68 * ramp(1.549, 2.119, -spots));
      col.lerp(belly, (1 - ramp(0.473, 0.603, y + 0.078 * x)) * ramp(-0.913, 0.813, z));
      return col.multiplyScalar(0.557 + 0.644 * ramp(0.191, 0.76, y));
    },
    -1,
  );
  const mouth = Array.from({ length: 17 }, (_, i) => {
    const t = (i - 8) / 8;
    return [
      0.723 * t,
      0.536 + 0.063 * t * t,
      1.134 - 0.241 * t * t - 0.147 * t ** 4,
      0.011 + 0.025 * (1 - t * t),
    ];
  });
  sweep(p, 0x5f352a, mouth, 7, true);
  for (const s of sides) {
    gaze(s * 0.504, 0.964, 0.789, s * 0.468, 0.449, 0.447, 0xf8a93c, true);
    sweep(
      p,
      0x47672f,
      Array.from({ length: 14 }, (_, j) => {
        const a = (j * Math.PI) / 13;
        return [
          s * (0.504 + 0.206 * Math.cos(a)),
          0.963 + 0.219 * Math.sin(a),
          0.806 - 0.084 * Math.cos(a),
          0.009 + 0.038 * Math.sin(a),
        ];
      }),
      7,
      true,
    );
    gaze(s * 0.197, 0.759, 1.027, 0.185 * s, 0.051, 0.038, 0x30392d);
    for (let j = 0; j < 6; j++) {
      const z = 0.341 - j * 0.21,
        y = 1.012 - 0.024 * (j - 2) ** 2;
      brush(
        p,
        j % 2 ? 0x7cb342 : 0x4c994a,
        [
          [s * 0.169, y - 0.118, z],
          [s * 0.161, y + 0.085, z - 0.125],
          [s * 0.298, y + 0.213, z - 0.195],
          [s * 0.287, y + 0.118, z - 0.394],
        ],
        0.216,
        [1, 0, 0],
        0.347,
        -1,
      );
    }
  }
}
function scorpid(p) {
  sweep(p, night, [
    [0, 0.68, -0.876, 0],
    [0, 0.574, -0.571, 0.664, 0.462],
    [0, 0.534, 0.11, 1.104, 0.687],
    [0, 0.57, 0.668, 0.98, 0.657],
    [0, 0.501, 0.959, 0],
  ]);
  for (let i = 0; i < 6; i++) {
    p(
      'spaulder',
      i % 2 ? 0x993821 : 0xb54726,
      0,
      0.67,
      0.582 - i * 0.237,
      1.114 - i * 0.086,
      0.618,
      0.531,
      -0.308,
    );
    brush(
      p,
      0xe79735,
      [
        [0, 0.979 - i * 0.021, 0.641 - i * 0.236],
        [0, 1.082 - i * 0.021, 0.552 - i * 0.238],
        [0, 1.08 - i * 0.021, 0.484 - i * 0.234],
        [0, 1.039 - i * 0.025, 0.309 - i * 0.238],
      ],
      0.204,
      [1, 0, 0],
      0.297,
      surface.gold,
    );
  }
  for (const s of sides) {
    for (let i = 0; i < 3; i++)
      p('detail', gold, (0.113 + i * 0.117) * s, 0.704 + 0.017 * i, 0.893 - 0.026 * i, 0.095, 0.114, 0.079);
    sweep(
      p,
      0x962428,
      [
        [0.287 * s, 0.519, 0.449, 0.135],
        [0.691 * s, 0.488, 0.392, 0.277],
        [0.988 * s, 0.677, 0.831, 0.279],
        [1.011 * s, 0.706, 1.14, 0.115],
      ],
      7,
      true,
    );
    sweep(
      p,
      0xb43b23,
      [
        [s * 0.858, 0.647, 0.764, 0.169],
        [s * 0.975, 0.731, 0.921, 0.554, 0.388],
        [s * 1.003, 0.732, 1.082, 0.704, 0.482],
        [s * 1.021, 0.754, 1.263, 0.614, 0.375],
        [s * 0.997, 0.764, 1.415, 0.433, 0.312],
        [s * 0.979, 0.774, 1.459, 0],
      ],
      12,
    );
    for (const d of sides)
      sweep(
        p,
        d === s ? 0xd15628 : 0x7d2522,
        [
          [s * 0.997 + d * 0.127, 0.751, 1.165, 0.286, 0.261, 0.651],
          [s * 0.997 + d * 0.19, 0.774, 1.314, 0.258, 0.251, 0.926],
          [s * 0.997 + d * 0.244, 0.801, 1.524, 0.179, 0.192, 1.231],
          [s * 0.997 + d * 0.201, 0.826, 1.703, 0.111, 0.138, 0.512],
          [s * 0.997 + d * 0.108, 0.881, 1.819, 0.071, 0.078, 0.361],
          [s * 0.997 + d * 0.029, 0.937, 1.872, 0],
        ],
        7,
      );
  }
}
function shade(p) {
  const silk = pigment(0x6a2f99),
    nightfall = pigment(0x180f28);
  anatomy(
    p,
    0.058,
    [
      [0, 1.307, 0, 0.396, 0.623, 0.25],
      [0.374, 1.557, 0.042, 0.292, 0.316, 0.289],
      [0, 1.924, 0.076, 0.404, 0.433, 0.348],
      [0, 2.168, -0.035, 0.361, 0.333, 0.305],
      [0, 2.327, -0.231, 0.237, 0.197, 0.247],
      [0.573, 1.356, 0.134, 0.201, 0.336, 0.214, -0.436],
      [0.702, 1.146, 0.386, 0.205, 0.219, 0.243],
    ],
    (x, y, z) =>
      silk
        .clone()
        .lerp(
          nightfall,
          Math.max(
            ramp(0.19, 0.308, z) * (1 - ramp(0.192, 0.347, x)) * (1 - ramp(2.044, 2.238, y)),
            0.6 * (1 - ramp(0.824, 1.47, y)),
          ),
        ),
    -1,
  );
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4,
      x = 0.311 * Math.cos(a),
      z = 0.256 * Math.sin(a);
    brush(
      p,
      [0x3e2361, 0x59257e, 0x301935][i % 3],
      [
        [x, 1.517, z],
        [1.362 * x, 1.116, 1.512 * z],
        [1.716 * x, 0.5, 1.719 * z - 0.293],
        [0.597 * x, 0.172 + 0.149 * Math.sin(a), z - 0.603],
      ],
      0.429,
      [Math.sin(a), 0, -Math.cos(a)],
      0.275,
      surface.fabric,
    );
  }
  for (const s of sides) {
    brush(
      p,
      0x8155ad,
      [
        [0, 2.235, 0.286],
        [s * 0.363, 2.211, 0.304],
        [s * 0.434, 1.881, 0.262],
        [s * 0.064, 1.404, 0.382],
      ],
      0.241,
      [1, 0, 0],
      0.748,
      surface.fabric,
    );
    p('detail', 0xfbb6ff, s * 0.132, 1.937, 0.424, 0.168, 0.051, 0.047, 0, 0, s * 0.327);
    for (let i = 0; i < 5; i++) {
      const x = 0.416 + i * 0.047;
      brush(
        p,
        i % 2 ? 0x584482 : 0x7953a7,
        [
          [x * s, 1.558, 0.11],
          [s * (x + 0.14), 1.921, 0.031],
          [s * (x + 0.266), 1.844, -0.241],
          [s * (x + 0.556), 2.217 - i * 0.132, -0.503],
        ],
        0.268,
        [0, 0, 1],
        0.597,
        surface.armor,
      );
    }
    sweep(
      p,
      0xe6c8ff,
      [
        [s * 0.695, 1.215, 0.33, 0.232, 0.252],
        [s * 0.705, 1.17, 0.378, 0.238, 0.258],
      ],
      10,
    );
    for (let j = 0; j < 4; j++) {
      const x = 0.583 + j * 0.075;
      sweep(
        p,
        0xb89cda,
        [
          [s * x, 1.139, 0.449, 0.096],
          [s * x, 1.092, 0.549, 0.08],
          [s * x, 0.983, 0.676, 0.052],
          [s * x, 0.837, 0.669, 0],
        ],
        7,
      );
    }
    brush(
      p,
      gold,
      [
        [s * 0.367, 1.697, 0.273],
        [s * 0.231, 1.491, 0.261],
        [s * 0.164, 1.519, 0.333],
        [0, 1.39, 0.324],
      ],
      0.061,
      [0, 0, 1],
      0.478,
      surface.gold,
    );
  }
  p('gem', 0xe27aff, 0, 1.418, 0.329, 0.168, 0.314, 0.136);
}
function giant(p) {
  const base = pigment(0x4375a1),
    light = pigment(0x96c9dc),
    ink = pigment(0x192944);
  const gaze = anatomy(
    p,
    0.102,
    [
      [0, 1.572, 0, 0.624, 0.721, 0.469],
      [0, 1.93, 0.029, 0.957, 0.471, 0.536],
      [0.369, 1.887, 0.279, 0.467, 0.378, 0.304],
      [0.807, 2.016, 0.014, 0.48, 0.437, 0.471],
      [0.888, 1.692, 0, 0.341, 0.529, 0.356],
      [1.041, 1.321, 0.198, 0.427, 0.485, 0.473, 0.216],
      [1.132, 0.926, 0.299, 0.427, 0.366, 0.353],
      [0.992, 0.929, 0.561, 0.195, 0.217, 0.165, 0.11, 0.046],
      [0, 2.428, 0.086, 0.391, 0.494, 0.424],
      [0, 2.279, 0.322, 0.337, 0.279, 0.255],
      [0.167, 2.57, 0.443, 0.207, 0.092, 0.129, 0, 0.039],
      [0, 2.398, 0.531, 0.128, 0.107, 0.121],
    ],
    (x, y, z) => {
      const col = base.clone().lerp(light, ramp(1.873, 2.706, y));
      col.lerp(ink, (1 - ramp(0.042, 0.137, Math.hypot(y - 2.46, z - 0.511))) * ramp(0.064, 0.155, x));
      return col.multiplyScalar(
        0.919 + 0.237 * Math.sin(x * 9.63 + y * 3) + 0.126 * Math.cos(x * 23 - z * 7),
      );
    },
    -1,
  );
  p('scallop', 0x362840, 0, 1.107, 0, 1.364, 0.421, 0.997, 0, 0, 0, surface.leather);
  p('gem', ice, 0, 1.791, 0.571, 0.39, 0.578, 0.161);
  for (const s of sides) {
    gaze(0.191 * s, 2.476, 0.521, 0.491 * s, 0.196, 0.105, ice, false, 0.336 * s);
    sweep(
      p,
      ice,
      [
        [0.256 * s, 2.636, 0.128, 0.209],
        [0.454 * s, 2.739, 0.075, 0.182],
        [0.554 * s, 2.867, 0.064, 0.139],
        [0.571 * s, 3.071, 0.043, 0.061],
        [0.512 * s, 3.214, 0.12, 0],
      ],
      9,
      true,
    );
    for (let i = 0; i < 5; i++) {
      const x = 0.072 * i;
      brush(
        p,
        i % 2 ? 0xbedbf1 : 0x6899cd,
        [
          [x * s, 2.298, 0.443],
          [s * (x + 0.082), 2.217, 0.721],
          [s * (x + 0.064), 2.093, 0.491],
          [s * (x - 0.034), 1.716 + 0.121 * i, 0.594],
        ],
        0.203,
        [1, 0, 0],
        0.581,
        surface.hair,
      );
    }
    for (let i = 0; i < 3; i++)
      p(
        'gem',
        i === 1 ? ice : 0xc6ecff,
        s * (0.78 + 0.21 * i),
        2.48 - 0.09 * i,
        -0.04,
        0.19,
        0.55 - 0.1 * i,
        0.19,
        0,
        0,
        -s * (0.2 + 0.24 * i),
      );
    p('spaulder', 0x527592, s * 0.886, 2.051, 0, 1.033, 0.821, 1.003, 0, 0, -s * 0.233, surface.armor);
    p('drum', 0x4f6b89, s * 1.109, 1.155, 0.228, 0.899, 0.172, 0.898, -0.201, 0, s * 0.236, surface.armor);
    for (let i = 0; i < 5; i++) {
      const x = 0.689 + i * 0.116;
      brush(
        p,
        i % 2 ? 0x67acd8 : ice,
        [
          [s * x, 2.234, 0.012],
          [s * (x + 0.044), 2.543, 0.117],
          [s * (x + 0.256), 2.607, 0.033],
          [s * (x + 0.381), 2.847 - i * 0.115, -0.121],
        ],
        0.302,
        [0, 0, 1],
        0.679,
        -1,
      );
      brush(
        p,
        0x639dbf,
        [
          [s * x, 2.18, 0.277],
          [s * (x + 0.087), 2.106, 0.571],
          [s * (x + 0.099), 1.923, 0.506],
          [s * (x + 0.209), 1.683 + 0.118 * Math.sin(i), 0.519],
        ],
        0.234,
        [1, 0, 0],
        0.646,
        surface.hair,
      );
    }
    for (let i = 0; i < 4; i++) {
      const x = 0.974 + i * 0.128;
      sweep(
        p,
        0x567da6,
        [
          [s * x, 1.008, 0.504, 0.133],
          [s * x, 0.831, 0.587, 0.154],
          [s * x, 0.716, 0.566, 0.145],
          [s * x, 0.638, 0.462, 0.124],
          [s * x, 0.648, 0.371, 0],
        ],
        7,
      );
    }
  }
}
// Courser's travelling pack: a stitched bag with a fold-over flap and brass catch.
function pack(p, s) {
  const bag = (y, w, d, x = 0.46) => [s * x, y, -0.64, w, d];
  sweep(
    p,
    0x7a4a2b,
    [
      bag(1.43, 0, 0),
      bag(1.39, 0.36, 0.17),
      bag(1.16, 0.45, 0.25, 0.49),
      bag(0.97, 0.37, 0.2),
      bag(0.93, 0, 0),
    ],
    10,
    true,
    surface.leather,
  );
  sweep(
    p,
    0x4b2a22,
    [
      bag(1.44, 0.3, 0.14, 0.47),
      bag(1.36, 0.45, 0.25, 0.49),
      bag(1.21, 0.42, 0.3, 0.5),
      bag(1.14, 0, 0, 0.5),
    ],
    10,
    true,
    surface.leather,
  );
  p('gem', gold, s * 0.655, 1.18, -0.64, 0.085, 0.12, 0.09);
}
// Long flank cloth: quilted teal for Snowmane, a pointed midnight caparison
// with a horned moon for Night runner.
function drape(p, s, girth, moon) {
  const flank = [
    [0.33, 1.49, 0.66],
    [0.455, 1.32, 0.76],
    [0.51, 1.06, 0.82],
    [0.49, 0.83, 0.86],
  ];
  const ring = ([x, y, w], d = 0.055, out = 0) => [s * (x * girth + out), y, -0.14, w, d];
  const cloth = moon ? 0x18122f : 0x1d7f98;
  sweep(
    p,
    cloth,
    flank.map((r) => ring(r)),
    10,
    true,
    surface.fabric,
  );
  sweep(
    p,
    moon ? 0xbfc4f2 : 0xf4e4cc,
    [ring([0.49, 0.85, 0.87], 0.075), ring([0.485, 0.79, 0.87], 0.075)],
    10,
    true,
  );
  const face = (y, z, lift = 0.047) => {
    const k = y > 1.32 ? 0 : y > 1.06 ? 1 : 2;
    const [x0, y0] = flank[k],
      [x1, y1] = flank[k + 1];
    return [s * (T.MathUtils.mapLinear(y, y0, y1, x0, x1) * girth + lift), y, z];
  };
  if (moon) {
    // Pointed hem.
    for (let i = 0; i < 4; i++) {
      const z = -0.44 + i * 0.2;
      sweep(
        p,
        cloth,
        [
          [...face(0.85, z, 0), 0.18, 0.05],
          [...face(0.83, z, 0), 0.12, 0.04],
          [s * 0.485 * girth, 0.64, z, 0],
        ],
        6,
        true,
      );
      p('gem', 0xbfc4f2, s * 0.49 * girth, 0.66, z, 0.045, 0.09, 0.045);
    }
    // Upturned horns of a crescent around a violet star.
    const horn = [
      [1.36, -0.37, 0],
      [1.2, -0.34, 0.07],
      [1.04, -0.23, 0.105],
      [0.985, -0.1, 0.11],
      [1.04, 0.03, 0.105],
      [1.2, 0.13, 0.07],
      [1.36, 0.16, 0],
    ];
    sweep(
      p,
      0xdfe2ff,
      horn.map(([y, z, w]) => [...face(y, z), w, 0.035]),
      7,
    );
    p('gem', 0xe27aff, ...face(1.19, -0.1, 0.055), 0.08, 0.16, 0.08);
  } else {
    // Diamond quilting with a brass stud at each crossing.
    for (const lean of sides)
      for (let i = -1; i <= 1; i++) {
        const z = -0.14 + i * 0.22;
        sweep(
          p,
          0x9fe0df,
          [1.4, 1.19, 0.97, 0.86].map((y) => [...face(y, z + lean * (y - 1.13) * 0.36), 0.022, 0.022]),
          4,
        );
      }
    for (const [y, z] of [
      [1.13, -0.36],
      [1.13, -0.14],
      [1.13, 0.08],
      [0.95, -0.25],
      [0.95, -0.03],
      [1.31, -0.25],
      [1.31, -0.03],
    ])
      p('detail', gold, ...face(y, z, 0.06), 0.035, 0.055, 0.055);
  }
}
// Plaited crest: alternating lobes down the neck, tied off with teal ribbon.
function braid(p, s) {
  for (let i = s > 0 ? 0 : 1; i < 8; i += 2) {
    const y = 2.25 - 0.105 * i,
      z = 0.73 - 0.072 * i;
    sweep(
      p,
      i % 4 < 2 ? 0xc3d6ea : 0xf4e4cc,
      [
        [s * 0.13, y + 0.04, z + 0.02, 0],
        [s * 0.09, y - 0.01, z - 0.035, 0.14],
        [0, y - 0.085, z - 0.07, 0.125],
        [-s * 0.07, y - 0.15, z - 0.08, 0],
      ],
      8,
      false,
      surface.hair,
    );
  }
  p('gem', 0x35b7c9, s * 0.05, 1.43, 0.15, 0.09, 0.14, 0.09);
}
function equine(p, c, stag, flying) {
  const snow = c === 0xe7e4dd,
    unicorn = c === 0x30234e;
  // Courser is lean and leggy-looking, Snowmane a broad draught build, Night runner slender.
  const bay = c === 0x9b4b2b,
    girth = snow ? 1.13 : unicorn ? 0.92 : bay ? 0.95 : 1,
    neck = snow ? 1.2 : unicorn ? 0.86 : bay ? 0.93 : 1;
  const mane = stag ? ice : snow ? 0xb6cbe1 : unicorn ? 0x6f47a7 : flying ? bone : 0x2f1926;
  const base = pigment(c),
    pale = pigment(stag ? ice : bone),
    dark = pigment(mane);
  const bridge = flying
    ? [
        [0, 1.988, 0.954, 0.363, 0.382, 0.426],
        [0.199, 2.122, 1.126, 0.118, 0.099, 0.225, 0.195, 0.033],
      ]
    : [
        [0, 2.069, 0.935, 0.233, 0.248, 0.347, 0.224],
        [0.127, 1.963, 0.932, 0.131, 0.176, 0.213, 0.326],
        [0, 1.913, 1.205, 0.173, 0.186, 0.362, 0.714, 0.058],
        [0, 1.685, 1.428, 0.187, 0.147, 0.192, 0.416, 0.061],
        [0, 1.669, 1.288, 0.159, 0.099, 0.291, 0.549, 0.031],
      ];
  // Arched nuchal line, long nasal bridge, round jaw and sloping croup.
  const gaze = anatomy(
    p,
    flying ? 0.072 : 0.063,
    [
      [0, 1.118, -0.682, 0.437 * girth, 0.401, bay ? 0.6 : 0.547],
      [0, 0.991, -0.191, 0.403 * girth, snow ? 0.43 : unicorn ? 0.365 : 0.398, 0.688],
      [0, 1.018, 0.292, 0.423 * girth, 0.462, 0.617],
      [0.234 * girth, 0.892, -0.698, 0.219, 0.428, 0.295, -0.329],
      [0.249 * girth, 0.932, 0.521, 0.212, 0.429, 0.244, 0.204],
      [0, 1.126, 0.597, 0.419 * girth, 0.54, snow ? 0.5 : 0.459],
      [0, 1.541, 0.671, stag ? 0.211 : 0.306 * neck, 0.567, 0.349 * neck, 0.248],
      [0, 1.882, 0.753, stag ? 0.172 : 0.217 * neck, 0.382, 0.267 * neck, 0.426],
      ...bridge,
    ],
    (x, y, z) => {
      const col = base.clone();
      if (flying) col.lerp(pale, ramp(1.536, 1.848, y));
      else {
        col.lerp(dark, ramp(1.302, 1.467, z) * 0.84);
        const blaze = 1 - ramp(0.01, 0.052 + 0.041 * Math.exp(-((y - 2.102) ** 2) / 0.009), x);
        col.lerp(pale, ramp(0.868, 1.153, z) * blaze);
        col.lerp(dark, 0.65 * (1 - ramp(0.078, 0.16, Math.hypot(y - 2.074, z - 1.069))));
      }
      const dapples = Math.sin(29 * z - 7 * x) + Math.sin(27 * y - 11 * z) + Math.cos(x * 47 + z * 18);
      col.lerp(pale, 0.34 * ramp(1.318, 2.491, dapples) * (1 - ramp(-0.76, -0.341, z)));
      return col.multiplyScalar(0.52 + 0.72 * ramp(0.619, 1.256, y));
    },
  );
  if (flying) {
    sweep(
      p,
      gold,
      [
        [0, 2.026, 1.189, 0.313, 0.279],
        [0, 1.982, 1.354, 0.396, 0.299],
        [0, 1.934, 1.516, 0.281, 0.261],
        [0, 1.828, 1.617, 0.176, 0.17],
        [0, 1.721, 1.637, 0.096],
        [0, 1.659, 1.606, 0],
      ],
      12,
    );
    sweep(
      p,
      0xd38731,
      [
        [0, 1.909, 1.136, 0.191, 0.238],
        [0, 1.812, 1.352, 0.217, 0.123],
        [0, 1.811, 1.563, 0],
      ],
      8,
    );
  }
  if (flying)
    for (const s of sides) {
      brush(
        p,
        0x4a2a24,
        [
          [0.14 * s, 2.185, 1.28],
          [0.3 * s, 2.215, 1.17],
          [0.34 * s, 2.19, 1.01],
          [0.33 * s, 2.23, 0.8],
        ],
        0.15,
        [0, 1, 0],
        0.6,
      );
      for (let i = 0; i < 3; i++)
        brush(
          p,
          i === 1 ? gold : bone,
          [
            [s * (0.05 + 0.06 * i), 2.23 - 0.03 * i, 0.96],
            [s * (0.1 + 0.09 * i), 2.43 - 0.06 * i, 0.82],
            [s * (0.13 + 0.11 * i), 2.46 - 0.09 * i, 0.6],
            [s * (0.16 + 0.13 * i), 2.55 - 0.15 * i, 0.34],
          ],
          0.19,
          [0, 0, 1],
          0.45,
        );
      // Two tiers of hackles: ivory over tawny, overlapping the shoulders.
      for (let tier = 0; tier < 2; tier++)
        for (let i = 0; i < 5; i++) {
          const a = 0.25 + i * 0.6,
            x = s * Math.sin(a),
            z = 0.7 + Math.cos(a) * 0.19,
            y = 1.72 - 0.25 * tier;
          brush(
            p,
            tier ? (i % 2 ? 0xbe793b : 0x805134) : i % 2 ? 0xf5cf94 : bone,
            [
              [x * 0.22, y + 0.12, z],
              [x * (0.37 + 0.08 * tier), y - 0.02, z + (z - 0.7) * 0.4],
              [x * (0.43 + 0.08 * tier), y - 0.17, z + (z - 0.7) * 0.45 - 0.08],
              [x * (0.42 + 0.09 * tier), y - 0.34, z + (z - 0.7) * 0.3 - 0.19],
            ],
            0.24,
            [Math.cos(a), 0, -s * Math.sin(a)],
            0.34,
          );
        }
    }
  for (const s of sides) {
    const iris = unicorn ? 0xf788fa : stag ? ice : flying ? 0xffbb21 : 0x9a5025;
    if (!flying) {
      pinna(
        p,
        s,
        mane,
        snow ? 0xbd776a : 0x8b4741,
        0.128,
        2.177,
        0.841,
        0.169,
        stag ? 0.216 : 0.303,
        stag ? 0.307 : 0.101,
        0.118,
      );
      gaze(s * 0.133, 1.714, 1.535, s * 1.01, 0.111, 0.071, 0x261a1e, false, 0.643 * s);
      gaze(0.211 * s, 2.077, 1.077, s * 1.127, 0.162, 0.109, iris, false, s * 0.151);
      sweep(
        p,
        night,
        [
          [0.085 * s, 1.577, 1.488, 0],
          [0.145 * s, 1.606, 1.422, 0.017],
          [0.147 * s, 1.68, 1.263, 0.017],
          [0.13 * s, 1.736, 1.176, 0],
        ],
        5,
      );
      brush(
        p,
        mane,
        [
          [0.16 * s, 2.125, 1.164],
          [0.216 * s, 2.156, 1.087],
          [0.26 * s, 2.131, 0.996],
          [0.212 * s, 2.12, 0.897],
        ],
        0.048,
        [0, 1, 0],
        0.643,
      );
    } else {
      gaze(0.306 * s, 2.07, 1.13, s * 1.165, 0.228, 0.151, iris, false, s * 0.272);
      for (let i = 0; i < 4; i++) {
        const z = 1.024 - 0.108 * i;
        brush(
          p,
          bone,
          [
            [0.223 * s, 1.947, z],
            [0.416 * s, 1.855, z - 0.087],
            [0.314 * s, 1.727, z - 0.219],
            [0.33 * s, 1.566, z - 0.427],
          ],
          0.26,
          [0, 0, 1],
          0.736,
        );
      }
    }
    for (let i = 0; i < 7; i++) {
      const y = 2.182 - 0.11 * i,
        z = 0.821 - 0.076 * i,
        x = 0.198 + i * 0.022;
      const shade = flying && i < 4 ? bone : snow && i % 2 ? 0xf4e4cc : mane;
      brush(
        p,
        shade,
        [
          [0.06 * s, y, z],
          [x * s, y + 0.233, z - 0.185],
          [(x + 0.079) * s, y - 0.213, z - 0.287],
          [(x + 0.065 * Math.sin(i * 1.2)) * s, y - 0.233 - 0.141 * Math.cos(i * 2.41), z - 0.594],
        ],
        0.256,
        [0, 1, 0],
        0.532,
        surface.hair,
      );
    }
    if (stag) {
      sweep(
        p,
        ice,
        [
          [s * 0.145, 2.178, 0.781, 0.141],
          [s * 0.287, 2.393, 0.829, 0.114],
          [s * 0.497, 2.504, 0.801, 0.106],
          [s * 0.643, 2.572, 0.718, 0.086],
          [s * 0.786, 2.682, 0.61, 0.079],
          [s * 0.878, 2.838, 0.548, 0.067],
          [s * 0.903, 2.994, 0.453, 0.039],
          [s * 0.88, 3.158, 0.394, 0],
        ],
        9,
        true,
      );
      for (let j = 0; j < 3; j++) {
        const x = 0.287 + j * 0.181,
          y = 2.378 + j * 0.093,
          z = 0.834 - j * 0.057;
        sweep(
          p,
          0xe4ffff,
          [
            [s * x, y, z, 0.101],
            [s * (x - 0.044), y + 0.145, z + 0.067, 0.08],
            [s * (x - 0.084), y + 0.352, z + 0.113, 0.049],
            [s * (x - 0.157), y + 0.579, z + 0.085, 0],
          ],
          7,
          true,
        );
      }
      for (let i = 0; i < 4; i++)
        brush(
          p,
          ice,
          [
            [s * 0.091, 1.767 - i * 0.091, 0.885],
            [s * 0.103, 1.688 - i * 0.091, 1.188],
            [s * 0.179, 1.291 - i * 0.091, 1.031],
            [s * 0.117, 1.091 - i * 0.091, 1.212],
          ],
          0.174,
        );
    } else {
      const saddle = snow ? 0x197a96 : unicorn ? 0x692a86 : 0x28449c;
      // Sweeping chest strap covered by a leaf-shaped breastplate.
      sweep(
        p,
        0x492332,
        [
          [s * 0.251 * girth, 1.519, 0.451, 0.094],
          [s * 0.362 * girth, 1.429, 0.637, 0.144],
          [s * 0.409 * girth, 1.345, 0.806, 0.145],
          [s * 0.269, 1.226, 1.007, 0.123],
          [0, 1.211, 1.086, 0.121],
        ],
        7,
      );
      brush(
        p,
        gold,
        [
          [s * 0.353, 1.398, 0.741],
          [s * 0.416, 1.388, 0.997],
          [s * 0.139, 1.207, 1.118],
          [0, 1.075, 1.146],
        ],
        0.237,
        [0, 1, 0],
        0.485,
        surface.gold,
      );
      if (snow || unicorn) drape(p, s, girth, unicorn);
      else {
        p(
          'tabard',
          saddle,
          s * 0.422 * girth,
          1.054,
          -0.137,
          1.101,
          0.692,
          0.183,
          0,
          (s * Math.PI) / 2,
          0,
          surface.crest,
        );
        p('gem', gold, s * 0.457 * girth, 1.22, 0.257, 0.129, 0.232, 0.161);
        p('gem', 0x5cd8ee, s * 0.501 * girth, 1.221, 0.261, 0.067, 0.136, 0.096);
      }
      if (bay) pack(p, s);
      if (snow) braid(p, s);
      if (!flying) {
        sweep(
          p,
          0x482334,
          [
            [s * 0.098, 2.211, 0.759, 0.045],
            [s * 0.211, 2.103, 0.841, 0.061],
            [s * 0.264, 1.958, 0.931, 0.084],
            [s * 0.224, 1.878, 1.116, 0.064],
            [s * 0.191, 1.804, 1.331, 0.056],
          ],
          7,
        );
        p('gem', gold, s * 0.26, 1.96, 0.925, 0.079, 0.156, 0.116);
      }
    }
  }
  if (stag) return;
  if (bay) {
    // Rolled blanket lashed across the croup.
    const roll = (x, w) => [x, 1.585, -0.7, w];
    sweep(
      p,
      0x2f6a5a,
      [roll(-0.42, 0), roll(-0.4, 0.22), roll(0, 0.24), roll(0.4, 0.22), roll(0.42, 0)],
      10,
      true,
      surface.fabric,
    );
    for (const x of [-0.24, 0.24])
      sweep(p, 0xd9a85b, [roll(x - 0.035, 0.256), roll(x + 0.035, 0.256)], 10, true, surface.leather);
  }
  sweep(
    p,
    0x492638,
    [
      [0, 1.549, -0.584, 0],
      [0, 1.493, -0.457, 0.862 * girth, 0.237],
      [0, 1.429, -0.147, 0.829 * girth, 0.159],
      [0, 1.53, 0.141, 0.73 * girth, 0.189],
      [0, 1.56, 0.237, 0],
    ],
    12,
    false,
    surface.leather,
  );
  p('gem', gold, 0, 1.236, 1.105, 0.216, 0.265, 0.099);
  if (!flying) p('drum', 0x492334, 0, 1.812, 1.339, 0.379, 0.079, 0.391, -0.831);
  if (unicorn)
    sweep(
      p,
      0xe1a9fa,
      [
        [0, 2.162, 1.123, 0.164],
        [0, 2.406, 1.212, 0.115],
        [0, 2.642, 1.215, 0.056],
        [0, 2.797, 1.163, 0],
      ],
      9,
    );
}
// Three overlapping tiers of guard hair frame a wolf's face and chest.
function ruff(p, c, spirit) {
  const tiers = [
    [1.3, 0.79, 0.23, spirit ? 0x9de7eb : 0xe2cda2],
    [1.19, 0.66, 0.26, c],
    [1.12, 0.52, 0.27, spirit ? 0x403575 : 0x282334],
  ];
  for (const s of sides)
    tiers.forEach(([y, z, r, hue], tier) => {
      for (let i = 0; i < 6; i++) {
        const a = 0.3 + i * 0.48,
          x = s * Math.sin(a),
          v = Math.cos(a),
          long = (i % 2 ? 0.8 : 1) * (1 + 0.12 * tier);
        brush(
          p,
          hue,
          [
            [x * r * 0.62, y + v * r * 0.62, z + 0.06],
            [x * (r + 0.08), y + v * (r + 0.07), z - 0.04],
            [x * (r + 0.13 * long), y + v * (r + 0.09 * long) - 0.05, z - 0.17 * long],
            [x * (r + 0.13 * long), y + v * (r + 0.13 * long) - 0.1, z - 0.33 * long],
          ],
          0.24,
          [v, -x, 0],
          0.38,
        );
      }
    });
}
function canine(p, c, fox, spirit) {
  const base = pigment(c),
    dark = pigment(spirit ? 0x403575 : fox ? 0x772319 : 0x222135);
  const bib = spirit ? 0x9de7eb : fox ? 0xffe8c0 : 0xd0b076;
  const pale = pigment(bib);
  const gaze = anatomy(
    p,
    0.049,
    [
      [0, 0.861, -0.553, 0.321, 0.331, 0.393],
      [0, 0.914, -0.144, 0.274, 0.279, 0.581, 0.041],
      [0, 0.876, 0.259, 0.345, 0.408, 0.531],
      [0.182, 0.736, 0.422, 0.179, 0.379, 0.224, -0.146],
      [0.157, 0.757, -0.541, 0.188, 0.311, 0.27, 0.148],
      [0, 1.13, 0.526, fox ? 0.307 : 0.376, fox ? 0.388 : 0.478, 0.32, 0.529],
      [0, 1.347, 0.871, 0.294, 0.302, 0.362],
      [0.146, 1.271, 0.946, 0.145, 0.196, 0.222],
      [0, 1.245, 1.211, fox ? 0.129 : 0.16, 0.119, 0.327, 0.021, 0.054],
      [0, 1.142, 1.183, 0.129, 0.084, 0.299, 0.028, 0.036],
      [0.146, 1.426, 1.072, 0.099, 0.081, 0.138, 0.534, 0.034],
    ],
    (x, y, z) => {
      const col = base.clone();
      // Dark dorsal stripe. Vary the neck blaze down to both cheeks.
      col.lerp(dark, 0.832 * ramp(0.843, 1.226, y) * (1 - ramp(0.443, 0.922, z)));
      col.lerp(pale, (1 - ramp(0.603, 0.794, y)) * ramp(0.131, 0.767, z));
      col.lerp(pale, (1 - ramp(1.171, 1.277, y + 0.062 * Math.cos(x * 12))) * ramp(0.653, 1.099, z));
      col.lerp(pale, 0.891 * ramp(0.74, 1.067, z) * (1 - ramp(0.019, 0.088, x)) * ramp(1.324, 1.433, y));
      col.lerp(
        dark,
        0.819 * (1 - ramp(0.066, 0.136, Math.hypot(y - 1.357, z - 1.114))) * ramp(0.09, 0.19, x),
      );
      if (!fox) {
        // Pale cheek and brow flashes read against the dark bridge of the nose.
        col.lerp(dark, 0.75 * (1 - ramp(0.035, 0.1, x)) * ramp(1.02, 1.2, z) * ramp(1.29, 1.35, y));
        col.lerp(pale, 0.9 * (1 - ramp(0.04, 0.09, Math.hypot(x - 0.14, y - 1.465, z - 1.1))));
      }
      return col.multiplyScalar(0.663 + 0.541 * ramp(0.496, 1.201, y));
    },
  );
  // Nose pad, painted waterline, lower jaw.
  sweep(
    p,
    night,
    [
      [0, 1.253, 1.468, 0.08],
      [0, 1.257, 1.497, 0.182, 0.132],
      [0, 1.247, 1.54, 0.184, 0.112],
      [0, 1.229, 1.564, 0.074, 0.057],
      [0, 1.228, 1.578, 0],
    ],
    12,
  );
  for (const s of sides) {
    pinna(
      p,
      s,
      fox ? 0x753324 : c,
      fox ? 0xef9971 : 0xb27567,
      0.143,
      1.467,
      0.911,
      0.301,
      fox ? 0.451 : 0.361,
      0.156,
      0.144,
    );
    gaze(
      0.193 * s,
      1.366,
      1.127,
      s * 0.926,
      0.195,
      0.121,
      spirit ? 0xd1ffff : fox ? gold : 0xffa916,
      false,
      0.3 * s,
    );
    sweep(
      p,
      night,
      [
        [0.241 * s, 1.181, 1.045, 0],
        [0.185 * s, 1.156, 1.137, 0.022],
        [0.125 * s, 1.155, 1.237, 0.019],
        [0.104 * s, 1.16, 1.414, 0.014],
        [0.048 * s, 1.182, 1.478, 0],
      ],
      7,
    );
    brush(
      p,
      fox ? 0xa43623 : 0x302337,
      [
        [0.095 * s, 1.391, 1.148],
        [0.125 * s, 1.405, 1.153],
        [0.245 * s, 1.441, 1.077],
        [0.274 * s, 1.434, 0.924],
      ],
      0.063,
      [0, 1, 0],
      0.73,
    );
    // Swept cheek and collar fur. Each tuft starts in the skin.
    for (let i = 0; i < 5; i++) {
      const y = 1.262 - i * 0.019,
        z = 1.024 - 0.062 * i;
      brush(
        p,
        i <= 2 ? bib : c,
        [
          [0.21 * s, y, z],
          [0.284 * s, y - 0.059, z - 0.056],
          [0.327 * s, y - 0.183, z - 0.119],
          [s * (0.319 + 0.031 * Math.sin(i * 4)), y - 0.122 - 0.026 * i, z - 0.176],
        ],
        0.194,
        [0, 1, 0],
        0.61,
      );
    }
    for (let i = 0; i < 6; i++) {
      const y = 1.208 - 0.039 * i,
        z = 0.752 - 0.067 * i,
        x = 0.248 + 0.007 * i;
      brush(
        p,
        i === 0 ? bib : c,
        [
          [x * s, y, z],
          [s * (x + 0.051), y - 0.089, z - 0.062],
          [s * (x + 0.083), y - 0.323, z - 0.285],
          [s * (x + 0.004), y - 0.209 + 0.05 * Math.cos(i * 2), z - 0.239],
        ],
        0.231,
        [0, 0, 1],
        0.571,
      );
    }
    if (!fox)
      for (let i = 0; i < 6; i++) {
        const z = 0.783 - i * 0.096,
          y = 1.491 - 0.517 * (z - 0.876) ** 2;
        brush(
          p,
          i % 2 ? c : 0x31293a,
          [
            [s * 0.072, y - 0.074, z],
            [s * 0.162, y + 0.052, z - 0.103],
            [s * 0.178, y - 0.04, z - 0.304],
            [s * 0.208, y - 0.157 + 0.044 * Math.sin(i * 2), z - 0.431],
          ],
          0.218,
          [1, 0, 0],
          0.546,
        );
      }
  }
  if (!fox) ruff(p, c, spirit);
}
const coats = {
  'Bay courser': 0x9b4b2b,
  Snowmane: 0xe7e4dd,
  'Night runner': 0x30234e,
  Skywing: 0xb78742,
  'Red fox': 0xe3531b,
  Boar: 0x6b3924,
  Mireling: 0x78ae3c,
  Scorpid: 0x813027,
  'Ice giant': 0x759bc6,
  Wolf: 0x493941,
  'Timber wolf': 0x686979,
};
const fixed = { Boar: boar, Mireling: mireling, Shade: shade, Scorpid: scorpid, 'Ice giant': giant };
export function animal(name) {
  const group = new T.Group(),
    spirit = name.startsWith('Spirit'),
    mount = mounts.includes(name) || name === 'Skywing',
    stag = name === 'Spirit stag',
    fox = name.toLowerCase().includes('fox'),
    flying = name === 'Skywing',
    horse = mount || stag,
    c = spirit ? (stag ? 0x4485cc : fox ? 0x8c55bb : 0x217b91) : coats[name];
  const build = (key, draw) => {
    const mesh = prop(name + '-' + key, draw, spirit);
    if (spirit) mesh.material = spectral;
    group.add(mesh);
    return mesh;
  };
  const body = build('body', (p) => {
    if (fixed[name]) fixed[name](p);
    else if (horse) equine(p, c, stag, flying);
    else canine(p, c, fox, spirit);
    if (spirit) {
      for (const side of sides)
        for (let i = 0; i < 4; i++) {
          const z = 0.238 - i * 0.18,
            y = (stag ? 1.175 : 0.896) + 0.058 * Math.sin(i * 2);
          p('gem', ice, side * (stag ? 0.393 : 0.332), y, z, 0.04, 0.126, 0.082, 0, 0, side * 0.21);
        }
    }
    if (name === 'Timber wolf') {
      p('scallop', 0x962f25, 0, 1.059, 0.585, 0.862, 0.213, 0.849, 0.484, 0, 0, surface.leather);
      p('gem', gold, 0, 0.934, 0.996, 0.136, 0.186, 0.068);
      for (const side of sides)
        for (let i = 0; i < 3; i++)
          p(
            'gem',
            gold,
            side * (0.428 - 0.067 * i),
            1.097 - i * 0.107,
            0.595 + i * 0.137,
            0.104,
            0.157,
            0.138,
          );
    }
  });
  if (name === 'Shade') group.userData.hover = body;
  if (name === 'Mireling') group.userData.hop = body;
  const feet = (group.userData.feet = []);
  const count = name === 'Shade' ? 0 : name === 'Scorpid' ? 8 : name === 'Ice giant' ? 2 : 4;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? -1 : 1;
    const leg = build('leg' + (count === 8 ? side : i < 2 ? 'front' : 'rear'), (p) => {
      if (count === 8) {
        // Leg bends outward at the first knuckle then narrows into a hooked claw.
        sweep(
          p,
          c,
          [
            [0, 0, 0, 0.166],
            [0.19 * side, 0.128, 0, 0.157],
            [0.375 * side, 0.361, 0, 0.226],
            [0.449 * side, 0.301, 0, 0.177],
            [0.711 * side, -0.126, 0, 0.103],
            [0.818 * side, -0.482, 0.036, 0],
          ],
          6,
          true,
        );
        p('detail', gold, side * 0.377, 0.376, 0, 0.164, 0.109, 0.138);
      } else if (count === 2) {
        p('thigh', c, 0, -0.286, 0, 0.721, 0.952, 0.681);
        p('greave', 0x41599d, 0, -0.683, -0.026, 0.794, 0.659, 0.818, 0, 0, 0, surface.armor);
        p('sabaton', 0x32466a, 0, -0.899, 0.162, 0.702, 0.47, 1.053);
      } else if (name === 'Mireling') {
        sweep(p, c, [
          [0, 0.031, 0, 0.275],
          [0, -0.161, -0.117, 0.193],
          [0, -0.326, 0.155, 0.137],
          [0, -0.352, 0.263, 0.256],
          [0, -0.349, 0.353, 0],
        ]);
        for (let j = -1; j <= 1; j++)
          p('detail', 0xe9c948, j * 0.107, -0.357, 0.377, 0.087, 0.085, 0.291, 0, j * 0.331);
      } else {
        const rear = i >= 2,
          hoof = horse || name === 'Boar',
          size = horse ? 1.138 : 0.916;
        const ankle = rear ? -0.112 : 0.039;
        fur(
          p,
          c,
          [
            [0, 0.277, 0.013, 0],
            [0, 0.214, 0, 0.25 * size, 0.301 * size],
            [0, 0.091, 0, 0.331 * size, 0.402 * size],
            [0, -0.013, rear ? 0.02 : -0.018, 0.342 * size, 0.43 * size],
            [0, -0.123, rear ? 0.061 : -0.033, 0.282 * size, 0.347 * size],
            [0, -0.214, rear ? 0.092 : -0.05, 0.206 * size, 0.254 * size],
            [0, -0.302, rear ? 0.035 : -0.047, 0.159, 0.211, 0.86],
            [0, -0.411, ankle, 0.148, 0.167, 0.642],
            [0, -0.467, ankle, 0.138, 0.156, 0.568],
            [0, -0.542, ankle * 0.73, 0.115, 0.129, 0.48],
            [0, -0.617, 0, 0.117, 0.136, 0.474],
            [0, -0.673, 0.034, 0.163, 0.17, 0.42],
            [0, -0.709, 0.059, 0.109, 0.149, 0.38],
            [0, -0.723, 0.083, 0],
          ],
          9,
        );
        if (flying) {
          // Feathered trousers over scaled shanks, ending in gripping talons.
          for (let tier = 0; tier < 2; tier++)
            for (let k = 0; k < 6; k++) {
              const a = (k * Math.PI) / 3 + tier * 0.5,
                x = Math.sin(a),
                z = Math.cos(a),
                y = 0.08 - tier * 0.2,
                r = 0.19 - tier * 0.045;
              brush(
                p,
                tier ? (k % 2 ? 0xf5cf94 : 0xbe793b) : k % 2 ? 0x805134 : 0x955028,
                [
                  [x * r * 0.6, y + 0.1, z * r * 0.6],
                  [x * r * 1.12, y - 0.03, z * r * 1.2],
                  [x * r * 1.08, y - 0.14, z * r * 1.15 - 0.03],
                  [x * r * 0.9, y - 0.27, z * r * 0.9 - 0.08],
                ],
                0.19,
                [z, 0, -x],
                0.34,
              );
            }
          sweep(
            p,
            gold,
            [
              [0, -0.43, ankle, 0.17],
              [0, -0.58, ankle * 0.5, 0.14],
              [0, -0.69, 0.035, 0.16],
            ],
            9,
            false,
            surface.gold,
          );
          for (const [x, reach] of [
            [-0.14, 0.24],
            [0, 0.29],
            [0.14, 0.24],
            [0, -0.17],
          ]) {
            sweep(
              p,
              gold,
              [
                [0, -0.66, 0.035, 0.11],
                [x * 0.7, -0.73, 0.035 + reach * 0.6, 0.095],
                [x, -0.745, 0.035 + reach, 0.07],
              ],
              6,
            );
            sweep(
              p,
              night,
              [
                [x, -0.742, 0.035 + reach, 0.065],
                [x * 1.1, -0.755, 0.035 + reach * 1.22, 0.043],
                [x * 1.13, -0.79, 0.035 + reach * 1.32, 0],
              ],
              5,
            );
          }
        } else if (hoof) {
          sweep(
            p,
            spirit ? ice : night,
            [
              [0, -0.625, 0.019, 0.129, 0.14],
              [0, -0.682, 0.033, 0.169, 0.187],
              [0, -0.742, 0.071, 0.206, 0.236],
              [0, -0.781, 0.083, 0.229, 0.285],
              [0, -0.789, 0.079, 0],
            ],
            9,
          );
          if (horse && !stag) {
            sweep(
              p,
              0x562d31,
              [
                [0, -0.435, ankle, 0.173],
                [0, -0.521, ankle * 0.822, 0.156],
                [0, -0.582, ankle * 0.32, 0.162],
              ],
              9,
              false,
              surface.leather,
            );
            sweep(
              p,
              gold,
              [
                [0, -0.566, ankle * 0.445, 0.181],
                [0, -0.598, ankle * 0.319, 0.174],
              ],
              8,
              false,
              surface.gold,
            );
          }
        } else {
          const paw = spirit ? ice : fox ? 0x532a22 : 0x56474b;
          sweep(
            p,
            paw,
            [
              [0, -0.716, -0.073, 0],
              [0, -0.706, -0.017, 0.193, 0.144],
              [0, -0.704, 0.072, 0.243, 0.163],
              [0, -0.741, 0.153, 0.185, 0.086],
              [0, -0.746, 0.181, 0],
            ],
            8,
          );
          for (let k = -1; k <= 1; k++) {
            const length = 0.279 - 0.027 * Math.abs(k);
            sweep(
              p,
              paw,
              [
                [0.058 * k, -0.724, 0.092, 0.059, 0.08],
                [0.071 * k, -0.734, 0.147, 0.082, 0.105],
                [0.078 * k, -0.742, length - 0.028, 0.063, 0.079],
                [0.08 * k, -0.753, length, 0],
              ],
              6,
            );
          }
        }
      }
    });
    const y =
      count === 2
        ? 1.11
        : count === 8
          ? 0.475
          : name === 'Mireling'
            ? 0.441
            : horse
              ? 1.013
              : name === 'Boar'
                ? 0.62
                : 0.752;
    const spacing =
      count === 8 || count === 2
        ? 0.411
        : name === 'Mireling'
          ? 0.59
          : name === 'Boar'
            ? 0.318
            : horse
              ? 0.268
              : 0.205;
    leg.position.set(
      side * spacing,
      y,
      count === 8
        ? 0.54 - Math.floor(i / 2) * 0.335
        : count === 2
          ? 0
          : (i < 2 ? 1 : -1) * (horse ? 0.671 : name === 'Boar' ? 0.513 : 0.491),
    );
    if (count === 4) leg.scale.y = y / (name === 'Mireling' ? 0.397 : 0.79);
    if (count === 8) leg.rotation.y = side * (Math.floor(i / 2) - 1.5) * 0.179;
    if (count === 4 && name !== 'Mireling') {
      const stout =
        name === 'Snowmane' ? 1.27 : name === 'Night runner' ? 0.94 : name === 'Bay courser' ? 1.01 : 1.07;
      leg.scale.x = leg.scale.z = horse ? stout : 1.147;
      if (name === 'Snowmane') leg.position.x *= 1.1;
    }
    feet.push(leg);
  }
  if (name === 'Scorpid' || !fixed[name]) {
    const tail = build('tail', (p) => {
      if (name === 'Scorpid') {
        // Articulated armored segments along a tight arc.
        const ring = (i, w) => [
          0,
          0.522 - 0.762 * Math.cos(i * 0.462),
          -0.127 - 0.689 * Math.sin(i * 0.462),
          w,
        ];
        sweep(
          p,
          night,
          Array.from({ length: 10 }, (_, i) => ring(i, 0.227)),
          7,
        );
        for (let i = 0; i < 9; i++)
          sweep(
            p,
            i % 2 ? 0x993021 : 0x75212b,
            [
              ring(i - 0.397, 0.214),
              ring(i - 0.179, 0.298),
              ring(i + 0.056, 0.403 - i * 0.011),
              ring(i + 0.341, 0.413 - i * 0.009),
              ring(i + 0.566, 0.314),
              ring(i + 0.652, 0.199),
            ],
            7,
          );
        sweep(p, gold, [ring(8.58, 0.256), ring(9.011, 0.212), ring(9.531, 0.144), [0, 0.506, 0.477, 0]]);
        p('gem', 0xb6ff5c, 0, 0.51, 0.485, 0.09, 0.15, 0.09, 0.6);
      } else if (horse) {
        if (stag)
          brush(
            p,
            ice,
            [
              [0, 0.089, 0],
              [0, 0.203, -0.12],
              [0, 0.016, -0.292],
              [0, -0.314, -0.236],
            ],
            0.328,
            [1, 0, 0],
            0.738,
          );
        else
          for (let i = -4; i <= 4; i++) {
            const shade =
              name === 'Snowmane' ? 0xbab8c8 : name === 'Night runner' ? 0x7839a8 : i % 2 ? night : 0x3e222c;
            const x = i * 0.041;
            const path = flying
              ? [
                  [x, 0, 0],
                  [x * 2, 0.027, -0.669],
                  [x * 4, -0.15, -1.04],
                  [x * 4.8, -0.422, -1.842 + 0.12 * Math.abs(i)],
                ]
              : [
                  [x * 0.25, 0.096, 0],
                  [x * 0.66, 0.147, -0.621],
                  [x * 1.44, -0.622, -0.104],
                  [x, -0.993 + 0.128 * Math.sin(i * 4), -0.677 - 0.193 * Math.cos(i * 2)],
                ];
            brush(
              p,
              flying ? (i % 2 ? bone : gold) : shade,
              path,
              flying ? 0.391 : 0.177,
              [1, 0, 0],
              0.71,
              surface.hair,
            );
          }
      } else {
        const tip = spirit ? ice : fox ? bone : 0x3a3143;
        // A soft fan of mixed-length guard hairs follows the tail's bend.
        fur(
          p,
          c,
          [
            [0, 0.013, 0.135, 0.158],
            [0, 0.055, -0.146, 0.319],
            [0, 0.012, -0.307, fox ? 0.412 : 0.291],
            [0, -0.129, -0.558, fox ? 0.443 : 0.256],
            [0, -0.187, -0.786, fox ? 0.33 : 0.228],
            [0, -0.159, -0.971, 0],
          ],
          10,
        );
        for (let i = 0; i < 11; i++) {
          const a = i * 2.4,
            x = Math.sin(a) * (fox ? 0.179 : 0.119),
            y = Math.cos(a) * (fox ? 0.184 : 0.117);
          brush(
            p,
            c,
            [
              [0.4 * x, 0.029, 0.021],
              [x * 1.161, y + 0.072, -0.299],
              [1.353 * x, y * 1.248 - 0.129, -0.614],
              [x, -0.219 + y * 1.075, -0.842 + 0.108 * Math.cos(2 * a)],
            ],
            fox ? 0.229 : 0.147,
            [1, 0, 0],
            0.825,
          );
          if (i < 7)
            brush(
              p,
              tip,
              [
                [x * 0.405, -0.146, -0.509],
                [x * 1.39, y - 0.234, -0.743],
                [x * 0.862, y * 0.767 - 0.229, -0.971],
                [x * 0.58, y * 0.237 - 0.092, -1.106 + 0.043 * Math.cos(i)],
              ],
              fox ? 0.243 : 0.179,
              [1, 0, 0],
              0.711,
            );
        }
      }
    });
    tail.position.set(0, horse ? 1.21 : 0.864, horse ? -1.034 : -0.752);
    group.userData.tail = tail;
  }
  if (flying) {
    group.userData.wings = sides.map((side) => {
      const wing = build('wing' + side, (p) => {
        // The leading edge carries the broad coverts and long swept primaries.
        sweep(
          p,
          0x955028,
          [
            [0.221 * side, 0.12, 0.343, 0.297],
            [1.171 * side, 0.429, 0.396, 0.437],
            [1.649 * side, 0.396, 0.598, 0.408],
            [2.157 * side, 0.754, 0.728, 0.281],
            [2.88 * side, 0.938, 0.867, 0],
          ],
          8,
          true,
        );
        // Each vane has a curved quill and a painted dark root. Stagger the
        // shorter rows so the tips of the long feathers show through.
        for (let layer = 0; layer < 3; layer++) {
          const count = 15 + layer * 3;
          for (let i = 0; i < count; i++) {
            const u = (i + 0.32 * layer) / count;
            const x = 0.279 + 2.409 * u,
              y = 0.125 + 0.852 * u + 0.084 * Math.sin(u * 6.28) + layer * 0.087;
            const z = 0.381 + 0.511 * u + layer * 0.072;
            const reach = (0.354 + 1.386 * u * u) * (1 - layer * 0.29);
            const span = (2.41 + 0.17 * Math.sin(i * 2.18) - 0.446 * u * u) * (1 - layer * 0.34);
            const width = 0.575 - layer * 0.082;
            const vane = Array.from({ length: 10 }, (_, j) => {
              const v = j / 9;
              const bend = 0.264 * Math.sin(v * Math.PI) - 0.32 * v ** 3;
              return [
                side * (x + reach * v ** 1.47),
                y + bend * (1 - layer * 0.24),
                z - span * v,
                width * (0.13 + 0.88 * Math.sin(Math.PI * v ** 1.12) ** 0.61) * (1 - v ** 8),
                0.18 * (1 - v ** 2),
                (0.39 + 0.67 * v + 0.19 * Math.sin(7 * v)) * (0.88 + 0.12 * Math.cos(i * 2)),
              ];
            });
            const hue = [u > 0.76 ? 0x986348 : 0xf5cf94, 0xbe793b, 0x805134][layer];
            sweep(p, hue, vane, 8, false, surface.hair);
            const shaft = vane
              .slice(1, -1)
              .map(([x, y, z, , depth], k) => [x, y + depth * 0.455, z, 0.029 * (1 - k / 8), 0.014]);
            sweep(p, layer ? 0xffcd83 : 0xffedc7, shaft, 4);
          }
        }
      });
      wing.position.set(0, 1.223, -0.245);
      return wing;
    });
  }
  group.scale.setScalar(
    mount
      ? 1.102
      : fox
        ? 0.694
        : horse
          ? 0.991
          : name === 'Ice giant'
            ? 1.136
            : name === 'Timber wolf'
              ? 0.834
              : 1,
  );
  return group;
}
