// Profiles are carved in local units before they are merged into a village or tree.
import * as T from './lib/three.module.min.js';
import { surface } from './paint.js';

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
// Choose the carved profile that suits a named shape.
export function pieceFor(type, w, h, d, tile, code) {
  if (type === 'beam') {
    if (tile === surface.wall) return stone[code % 3];
    if (tile === surface.plaster) return plaster;
    if (tile === surface.wood || tile === surface.roof || tile === surface.thatch || tile === surface.bark)
      return longBeam[h >= w && h >= d ? 1 : w > d ? 0 : 2][code % 2];
    return panel;
  }
  if (type === 'column') return h > w ? pillar : trim;
  if (type === 'eaves') return eaves;
  if (type === 'finial') return slate;
  return type;
}
