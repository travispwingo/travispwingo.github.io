import { clip, play } from './moves.js';

// In deep water. A swimmer lies along the surface and draws, kicks and glides. Whoever stays in place stands
// upright in the water and paddles. Poses are written as moves.js explains, for a body whose shoulders are just
// above the surface when it stands.
const long = { hips: [1.34, 0, 0], chest: [1.3, 0, 0], look: [0.42, 0, 0], root: [0, 0.03, 0] },
  straight = { rightFoot: [0.03, 0.72, -1.16, 0, 1.4], leftFoot: [0.03, 0.68, -1.18, 0, 1.4] },
  reach = { rightHand: [0.03, 0.06, 0.98], leftHand: [0.03, 0.06, 0.98] },
  elbows = { rightElbow: [0.8, 0.2, -0.3], leftElbow: [0.8, 0.2, -0.3] },
  palms = { rightBack: [0.5, 0.8, 0], leftBack: [0.5, 0.8, 0] };
const both = (name, value) => ({ ['right' + name]: value, ['left' + name]: value });
const breast = clip(1, [
  [0, { ...long, ...straight, ...reach, ...elbows, ...palms, shrug: 0.16, cling: 0 }],
  [0.17, { ...both('Hand', [0.78, -0.08, 0.6]), ...both('Back', [0.9, 0.3, -0.2]), chest: [1.18, 0, 0] }],
  // The pull lifts the head out of the water for a breath.
  [0.33, { ...both('Hand', [0.5, -0.4, 0.3]), ...both('Elbow', [0.9, 0.1, -0.4]), chest: [0.92, 0, 0], look: [-0.08, 0, 0], root: [0, 0.09, 0], ...straight }], // prettier-ignore
  [0.46, { ...both('Hand', [0.12, -0.34, 0.42]), ...both('Elbow', [0.7, -0.6, -0.2]), hips: [1.16, 0, 0] }],
  [0.54, { rightFoot: [0.3, 0.8, -0.62, 0.5, 1.5], leftFoot: [0.3, 0.8, -0.62, 0.5, 1.5] }],
  [0.67, { ...reach, ...elbows, ...palms, rightFoot: [0.52, 0.74, -0.86, 0.9, 1.1], leftFoot: [0.52, 0.74, -0.86, 0.9, 1.1], chest: [1.26, 0, 0], look: [0.36, 0, 0] }], // prettier-ignore
  [0.82, { ...straight, hips: [1.34, 0, 0], root: [0, 0.02, 0] }],
  [1, { ...long, ...straight, ...reach, ...elbows, ...palms, shrug: 0.16, cling: 0 }],
]);
const upright = { root: [0, -0.3, 0], hips: [0.16, 0, 0], chest: [0.12, 0, 0], look: [-0.06, 0, 0] };
const [near, far] = [
  [0.4, -0.3, 0.5],
  [0.82, -0.24, 0.22],
];
const tread = clip(1, [
  [0, { ...upright, ...both('Hand', near), ...both('Elbow', [0.8, -0.4, -0.4]), ...both('Back', [0.3, 0.9, 0.2]), rightFoot: [0.14, -0.02, 0.2, 0.2, 0.6], leftFoot: [0.14, -0.22, -0.2, 0.2, 1.1], cling: 0 }], // prettier-ignore
  [0.25, { rightFoot: [0.26, -0.2, 0.06, 0.3, 0.5], leftFoot: [0.1, 0.0, -0.16, 0.2, 1.3], root: [0, -0.26, 0] }],
  [0.5, { ...both('Hand', far), rightFoot: [0.14, -0.22, -0.2, 0.2, 1.1], leftFoot: [0.14, -0.02, 0.2, 0.2, 0.6], root: [0, -0.3, 0] }], // prettier-ignore
  [0.75, { rightFoot: [0.1, 0.0, -0.16, 0.2, 1.3], leftFoot: [0.26, -0.2, 0.06, 0.3, 0.5], root: [0, -0.26, 0] }],
  [1, { ...upright, ...both('Hand', near), ...both('Elbow', [0.8, -0.4, -0.4]), ...both('Back', [0.3, 0.9, 0.2]), rightFoot: [0.14, -0.02, 0.2, 0.2, 0.6], leftFoot: [0.14, -0.22, -0.2, 0.2, 1.1], cling: 0 }], // prettier-ignore
]);
// Lay the strokes over `pose`: `w` is how much the body swims at all, `along` how much it is under way.
export function swim(pose, state, dt, w, along) {
  state.stroke = ((state.stroke ?? 0) + dt / (1.9 - 0.4 * along)) % 1;
  if (along < 0.996) play(tread, state.stroke, pose, w, 1);
  if (along > 0.004) play(breast, state.stroke, pose, w * along, 1);
}
