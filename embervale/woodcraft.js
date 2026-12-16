// Profiles are carved in local units before they are merged into a village or tree.
import * as T from './lib/three.module.min.js';
import { surface, swatch } from './paint.js';
import { prop } from './models.js';

const tau = Math.PI * 2;
const geometry = (points, uv, tone, indices) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  g.setIndex(indices);
  return g;
};

// Bevel the four corners of each section before sweeping it along the grain.
// Separate UVs for each face leave the full painted tile on the wide sides.
const outline = [
  [-0.4, 0.5],
  [0.4, 0.5],
  [0.5, 0.4],
  [0.5, -0.4],
  [0.4, -0.5],
  [-0.4, -0.5],
  [-0.5, -0.4],
  [-0.5, 0.4],
];
function loft(profile, sides = 0, axis = 1, phase = 0) {
  const pts = [],
    uv = [],
    tone = [],
    indices = [];
  const steps = sides || 8;
  const stride = steps * 2;
  for (const [k, [y, r, x = 0, z = 0, twist = 0, tint = 1]] of profile.entries()) {
    for (let i = 0; i < steps; i++) {
      const edge = pts.length / 3;
      for (let j = 0; j < 2; j++) {
        const n = (i + j) % steps,
          a = (n * tau) / steps;
        const [u, v] = sides ? [Math.sin(a) / 2, Math.cos(a) / 2] : outline[n];
        const spread = r * (1 + 0.036 * Math.sin(3 * a + phase + y));
        const X = x + spread * (u * Math.cos(twist) - v * Math.sin(twist));
        const Z = z + spread * (u * Math.sin(twist) + v * Math.cos(twist));
        const Y = y + 0.009 * Math.cos(phase + a * 2 + y);
        if (axis === 0) pts.push(Y, -X, Z);
        else if (axis === 2) pts.push(X, -Z, Y);
        else pts.push(X, Y, Z);
        uv.push(sides ? (i + j) / steps : j, 0.5 + y);
        tone.push(tint * (1 + 0.088 * Math.sin(phase + a * 3)));
      }
      if (k) indices.push(edge - stride, edge + 1 - stride, edge, edge, edge + 1 - stride, edge + 1);
    }
  }
  const end = (profile.length - 1) * stride;
  for (let i = 1; i < steps - 1; i++) {
    indices.push(0, 2 * i + 2, 2 * i, end, end + 2 * i, end + 2 * i + 2);
  }
  return geometry(pts, uv, tone, indices);
}

const masonry = [
  [-0.5, 0.862, 0.005, 0, 0, 0.52],
  [-0.393, 1.023, -0.009, 0, 0, 0.79],
  [0.385, 0.98, 0.014, -0.009, 0.018, 1.058],
  [0.5, 0.872, 0.025, 0, 0.015, 1.18],
];
const halfTimber = [
  [-0.5, 1.027, 0.015, 0, 0, 0.66],
  [-0.13, 0.928, -0.062, 0.027, 0.05, 0.972],
  [0.179, 0.923, -0.041, -0.016, -0.044, 1.01],
  [0.5, 1.033, 0.069, 0, 0, 1.12],
];
const longBeam = [0, 1, 2].map((axis) => [0, 1].map((n) => loft(halfTimber, 0, axis, n * 3.1)));
const stone = [0, 1, 2].map((n) => loft(masonry, 0, 1, n * 2.3));
const panel = loft([
  [-0.5, 1.014, 0, 0, 0, 0.8],
  [0.5, 0.977, 0.003, 0.002, -0.003, 1.07],
]);
const plaster = loft([
  [-0.5, 0.985, 0, 0, 0, 0.72],
  [0.085, 0.999, 0.001, 0.001, 0, 0.94],
  [0.5, 1.022, -0.001, 0, 0, 1.08],
]);
const eaves = loft(
  [
    [-0.5, 1, 0, 0, 0, 0.54],
    [-0.39, 0.773, 0, 0, 0.02, 0.89],
    [0.001, 0.432, 0.025, 0, 0.052, 1.04],
    [0.5, 0.023, 0.056, 0.028, 0.12, 1.16],
  ],
  9,
);
const pillar = loft(masonry, 9);
const trim = loft(
  [
    [-0.5, 1.04, 0, 0, 0, 0.64],
    [0.5, 0.972, 0.012, 0, 0.02, 1.12],
  ],
  9,
);
const slate = loft(
  [
    [-0.5, 1, 0, 0, 0, 0.62],
    [-0.371, 0.71, 0, 0, 0.025, 0.86],
    [0.5, 0.055, 0.041, 0.008, 0.156, 1.116],
  ],
  4,
);
const stem = loft(
  [
    [-0.5, 1.143, 0, 0, 0, 0.47],
    [-0.42, 0.824, 0.14, 0.09, 0.036, 0.678],
    [-0.113, 0.553, 0.275, 0.033, 0.176, 0.854],
    [0.204, 0.427, 0.048, -0.031, 0.31],
    [0.5, 0.301, -0.083, 0.066, 0.597, 0.63],
  ],
  8,
);
const limb = loft(
  [
    [-0.5, 1, 0, 0, 0, 0.567],
    [0.034, 0.642, 0.128, 0.07, 0.188],
    [0.5, 0.218, 0.062, 0.21, 0.451, 0.782],
  ],
  5,
);
const buttress = loft(
  [
    [-0.5, 1.224, 0, 0, 0, 0.684],
    [0.036, 0.498, 0.27, 0.126, 0.211, 0.978],
    [0.5, 0.094, 0.064, -0.032, 0.32, 0.426],
  ],
  5,
);
export const wood = { stem, limb, buttress };

function cloth(horizontal) {
  const g = new T.PlaneGeometry(1, 1, 8, 4);
  const { position: v, uv } = g.attributes;
  const tone = [];
  for (let i = 0; i < v.count; i++) {
    const u = uv.getX(i),
      t = 1 - uv.getY(i),
      wave = Math.sin(10 * u + 1.76 * t);
    v.setXYZ(
      i,
      u - 0.5,
      0.5 - t + (horizontal ? u * (0.08 * wave - 0.103) : 0.139 * t * t * Math.abs(2 * u - 1)),
      (horizontal ? 1.84 * u : 0.42 * t + 0.127) * wave,
    );
    tone.push(0.917 + 0.215 * Math.cos(10 * u + 1.76 * t));
  }
  g.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  return g;
}
const flag = cloth(true),
  hanging = cloth(false);
function reverse(item) {
  const g = item.clone();
  g.index.array.reverse();
  return g;
}
const flagBack = reverse(flag),
  hangingBack = reverse(hanging);

// Warp the shingle courses up at both ends. Staggered lips and a golden fascia
// make a continuous, curved eave across both gable faces.
function course(sign, k, fascia) {
  const pts = [],
    uv = [],
    tone = [],
    indices = [];
  const cols = 10;
  for (let i = 0; i <= cols; i++) {
    const u = i / cols,
      z = (u - 0.5) * 6.99;
    for (let j = 0; j < 4; j++) {
      const t = (k + (j === 1 || j === 2 ? 1.19 : -0.1)) / 6;
      const dx = 3.825 * t;
      const sweep = 0.28 * (2 * u - 1) ** 4 - 0.18;
      const y = 7.898 - 3.38 * t - 0.479 * Math.sin(t * Math.PI) + sweep;
      const edge = j < 2 ? 0 : -0.237;
      pts.push(
        sign * dx,
        y + edge + (fascia ? -0.095 : 0.021 * Math.sin(i * 3.162 + k)),
        z * (fascia ? 1.019 : 1),
      );
      uv.push(u, j === 1 || j === 2 ? 0 : 1);
      tone.push(j === 0 ? 0.77 : j === 1 ? 1.196 : 0.44);
    }
    if (i) {
      const start = (i - 1) * 4;
      for (let j = 0; j < 4; j++) {
        const a = start + j,
          b = start + ((j + 1) % 4);
        indices.push(a, a + 4, b, b, a + 4, b + 4);
      }
    }
  }
  const b = cols * 4;
  indices.push(0, 1, 2, 2, 3, 0, b, b + 2, b + 1, b + 2, b, b + 3);
  if (sign < 0) indices.reverse();
  return geometry(pts, uv, tone, indices);
}
const courses = [];
for (const s of [-1, 1]) for (let i = 0; i < 6; i++) courses.push([course(s, i, false), course(s, i, true)]);
export function thatch(p, roof) {
  for (const [slate, edge] of courses) {
    p(slate, roof, 0, 0, 0, 1, 1, 1, 0, 0, 0, swatch(roof));
    p(edge, 0x563423, 0, 0, 0, 1, 1, 1, 0, 0, 0, surface.wood);
  }
  for (const end of [-1, 1]) {
    p('gem', 0xc78735, 0, 8.147, end * 3.441, 0.29, 0.81, 0.277);
    p('beam', 0x553527, 0, 7.995, end * 3.481, 0.192, 0.65, 0.305, end * 0.55);
  }
}

// The geometry is cached per building. Identical structures share one batch.
export function structure(key, draw) {
  return prop(key, (part) => {
    let code = 0;
    draw((type, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, tile = swatch(color)) => {
      const axis = h >= w && h >= d ? 1 : w > d ? 0 : 2;
      code++;
      let piece = type;
      if (type === 'beam') {
        if (tile === surface.crest || tile === surface.fabric) {
          piece = w > h ? flag : hanging;
          // Sew a reverse face on the cloth alone, keeping the stonework single-sided.
          part(w > h ? flagBack : hangingBack, color, x, y, z, w, h, d, rx, ry, rz, tile);
        } else if (tile === surface.wall) piece = stone[code % 3];
        else if (tile === surface.plaster) piece = plaster;
        else if (tile === surface.wood || tile === surface.roof || tile === surface.thatch)
          piece = longBeam[axis][code % 2];
        else piece = panel;
      } else if (type === 'column') piece = h > w ? pillar : trim;
      else if (type === 'eaves') piece = eaves;
      else if (type === 'finial') piece = slate;
      part(piece, color, x, y, z, w, h, d, rx, ry, rz, tile);
    });
  });
}
