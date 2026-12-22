import * as T from './lib/three.module.min.js';
import { pelt } from './pelt.js';
import { hue } from './sculpt.js';

// Plain riding gear: one bordered blanket, a deep leather saddle, girth, breast strap, bridle and reins.
const { lerp } = T.MathUtils;

// Cloth or leather laid over the back from `front` to `rear` and hanging `reach` radians down each side. The border
// is a band of its own colour, and the edges are tucked back towards the body so the piece looks thick.
function drape(
  s,
  {
    front,
    rear,
    reach,
    middle,
    lift,
    field,
    border,
    band = 0.05,
    wide = 5,
    tall = 6,
    layer,
    ripple = 0,
    shape,
    over = s.volumes,
    bone,
  },
) {
  const long = front - rear,
    b = band / long,
    v = band / 0.75;
  const lines = (n, from, to, both) => {
    const list = Array.from({ length: n + 1 }, (_, i) => [lerp(from, to, i / n), 1, false]);
    const edge = [
      [to, 1, true],
      [1, 1, true],
      [1, 0, true],
    ];
    return both ? [[0, 0, true], [0, 1, true], [from, 1, true], ...list, ...edge] : [...list, ...edge];
  };
  const across = lines(wide, b, 1 - b, true),
    down = lines(tall, 0, 1 - v, false);
  const points = [],
    colors = [],
    uv = [],
    faces = [],
    inner = hue(field),
    outer = hue(border);
  down.forEach(([q, fat, hem], j) =>
    across.forEach(([p, thick, side], i) => {
      const [dz, turn] = shape ? shape(p, q) : [0, 0];
      const z = lerp(front, rear, p) + dz,
        a = (q + turn) * reach,
        x = Math.sin(a),
        y = Math.cos(a);
      const off = lift * Math.min(fat, thick) + ripple * q * q * Math.cos(p * 21);
      let r = 1.2;
      for (let k = 0; k < 24; k++) {
        const d = s.depth(x * r, middle + y * r, z, over) - off;
        if (d < 0.002) break;
        r -= d * 0.85;
      }
      points.push(new T.Vector3(x * r, middle + y * r, z));
      const c = hem || side ? outer : inner,
        lit = Math.min(fat, thick) ? 1 : 0.55;
      colors.push(c.r * lit, c.g * lit, c.b * lit);
      uv.push(p * long * 2, q * 1.6);
      if (i && j) {
        const n = across.length,
          k = j * n + i;
        faces.push(k - n - 1, k - n, k - 1, k - 1, k - n, k);
      }
    }),
  );
  s.patch(points, faces, colors, uv, { layer, bone, pair: true });
}

const leather = { layer: pelt.leather, sides: 6 };
// `drop` and `back` move the whole saddle down and backwards from where a draught horse wears it. `over` lists the
// flesh it lies on when wings are in the way, and `cling` the one bone that then carries it.
export function saddle(
  s,
  { cloth, trim, strap },
  { drop = 0, back = 0, bone = 'loin', hang = 1.62, over, cling } = {},
) {
  const dark = hue(strap).multiplyScalar(0.62).getHex();
  drape(s, {
    front: 0.4 - back,
    rear: -0.6 - back,
    reach: hang,
    middle: 1.42 - drop,
    lift: 0.03,
    field: cloth,
    border: trim,
    layer: pelt.cloth,
    ripple: 0.012,
    over,
    bone: cling,
  });
  // Flaps, skirt and the padded seat between a rolled pommel and cantle.
  drape(s, {
    front: 0.2 - back,
    rear: -0.28 - back,
    reach: hang * 0.66,
    middle: 1.42 - drop,
    lift: 0.062,
    field: strap,
    border: dark,
    band: 0.03,
    wide: 4,
    tall: 5,
    layer: pelt.leather,
    shape: (p, q) => [0.1 * q * q * (1 - p), 0],
    over,
    bone: cling,
  });
  s.tube(
    [
      [0, 1.92, 0.27, 0.12, 0.06, 0.8],
      [0, 1.91, 0.2, 0.34, 0.12],
      [0, 1.875, 0.05, 0.44, 0.14, 1.05],
      [0, 1.87, -0.16, 0.54, 0.15, 1.1],
      [0, 1.905, -0.36, 0.56, 0.14],
      [0, 1.97, -0.47, 0.42, 0.08, 0.8],
    ].map(([x, y, z, ...r]) => [x, y - drop, z - back, ...r]),
    strap,
    { ...leather, sides: 12, smooth: 2, tile: [4, 3], bone },
  );
  const roll = (z, y, wide, thick, lean) =>
    s.tube(
      Array.from({ length: 7 }, (_, i) => {
        const a = (i / 6 - 0.5) * 2.5;
        return [
          Math.sin(a) * wide,
          y - drop + (Math.cos(a) - 1) * wide * 0.62,
          z - back + (Math.cos(a) - 1) * lean,
          thick * (0.7 + 0.3 * Math.cos(a)),
          thick * (0.7 + 0.3 * Math.cos(a)),
          1.05,
        ];
      }),
      dark,
      { ...leather, smooth: 1, axis: [0, 0, 1], tile: [1, 2], bone },
    );
  roll(0.25, 2.03, 0.17, 0.09, -0.06);
  roll(-0.47, 2.06, 0.28, 0.1, 0.1);
}
// A strap lies flat on the skin. `side` is the way its width runs.
export const buckle = (s, strap, points, width, side, rest = {}) =>
  s.tube(
    points.map((p) => {
      const { p: q, n } = s.on(p);
      return [q.x + n.x * 0.012, q.y + n.y * 0.012, q.z + n.z * 0.012, width, 0.036];
    }),
    strap,
    { ...leather, axis: side, pair: true, smooth: 1, tile: [0.4, 2], ...rest },
  );
export function harness(s, at, kit) {
  const { strap, metal } = kit;
  s.spare(() => saddle(s, kit, { drop: -0.13 }));
  buckle(
    s,
    strap,
    [
      [0.48, 1.45, 0.06],
      [0.46, 1.34, 0.06],
      [0.38, 1.25, 0.06],
      [0.26, 1.2, 0.06],
      [0.12, 1.17, 0.06],
      [0, 1.15, 0.06],
    ],
    0.09,
    [0, 0, 1],
  );
  buckle(
    s,
    strap,
    [
      [0.42, 1.76, 0.3],
      [0.44, 1.66, 0.52],
      [0.34, 1.57, 0.8],
      [0.14, 1.54, 1.0],
      [0, 1.54, 1.04],
    ],
    0.07,
    [0, 1, 0],
  );
  const along = at.way([0, 0, 1]);
  const head = { bone: 'head' };
  // Noseband, cheek strap, crown and brow.
  buckle(
    s,
    strap,
    [
      [0, 0.12, 0.46],
      [0.08, 0.08, 0.46],
      [0.12, -0.02, 0.45],
      [0.09, -0.12, 0.44],
      [0, -0.18, 0.43],
    ].map((p) => at(p)),
    0.05,
    along,
    head,
  );
  buckle(
    s,
    strap,
    [
      [0.11, -0.05, 0.45],
      [0.15, -0.03, 0.27],
      [0.17, -0.02, 0.08],
      [0.15, 0.03, -0.08],
      [0.07, 0.12, -0.17],
    ].map((p) => at(p)),
    0.042,
    at.way([0, 1, 0]),
    head,
  );
  buckle(
    s,
    strap,
    [
      [0.16, 0.04, 0.02],
      [0.12, 0.13, 0.03],
      [0, 0.17, 0.04],
    ].map((p) => at(p)),
    0.042,
    along,
    head,
  );
  const ring = s.on(at([0.12, -0.06, 0.45])).p;
  s.tube(
    Array.from({ length: 9 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return [ring.x + 0.018, ring.y + 0.036 * Math.cos(a), ring.z + 0.036 * Math.sin(a), 0.018, 0.018];
    }),
    metal,
    { layer: pelt.gilt, sides: 5, pair: true, bone: 'head' },
  );
  // Reins sag from the bit to the rider's hands.
  s.tube(
    [
      [ring.x + 0.02, ring.y, ring.z, 0.03, 0.018],
      [0.28, 1.6, 1.36, 0.034, 0.018],
      [0.43, 1.55, 0.98, 0.034, 0.018],
      [0.46, 1.76, 0.64, 0.034, 0.018],
      [0.34, 2.04, 0.44, 0.034, 0.018],
      [0.08, 2.2, 0.31, 0.03, 0.018],
    ],
    strap,
    {
      ...leather,
      sides: 4,
      smooth: 3,
      axis: [0, 1, 0],
      pair: true,
      blend: (i) => [
        ['head', Math.max(0, 1 - i / 30)],
        ['chest', Math.min(1, i / 30)],
      ],
    },
  );
}
