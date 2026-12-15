import * as T from './lib/three.module.min.js';

// Build the hull as a single vertex-coloured mesh, with local Z pointing aft.
export function buildShip() {
  const ship = new T.Group();
  const vertices = [],
    colors = [],
    lights = [];
  const steel = 0x556479,
    white = 0xc0c9ce,
    charcoal = 0x1c2432,
    dark = 0x0a1019;
  const orange = 0xff6421,
    blue = 0x43cfff;
  const color = new T.Color();
  function face(c, ...points) {
    color.setHex(c);
    for (let i = 2; i < points.length; i++) {
      vertices.push(...points[0], ...points[i - 1], ...points[i]);
      for (let j = 0; j < 3; j++) colors.push(color.r, color.g, color.b);
    }
  }
  function panel(c, points, depth) {
    const bottom = points.map(([x, y, z]) => [x, y - depth, z]);
    face(c, ...points);
    face(charcoal, ...bottom);
    points.forEach((v, i) => {
      const j = (i + 1) % points.length;
      face(steel, v, points[j], bottom[j], bottom[i]);
    });
  }
  // Loft octagonal sections at successive stations along the fuselage.
  function body(x, y, sections, c) {
    let prev;
    for (const [z, w, h, lift = 0] of sections) {
      const ring = Array.from({ length: 8 }, (_, i) => {
        const a = ((i + 0.5) * Math.PI) / 4;
        return [x + w * Math.cos(a), y + lift + h * Math.sin(a), z];
      });
      if (prev)
        ring.forEach((v, i) => {
          const j = (i + 1) % 8;
          face(i === 1 ? c : i === 0 || i === 2 ? steel : charcoal, prev[i], prev[j], ring[j], v);
        });
      else face(charcoal, ...ring);
      prev = ring;
    }
    face(dark, ...prev);
  }
  function pipe(x, y, z, inner, outer, c, sides = 16) {
    const pt = (r, i) => [
      x + r * Math.cos((i * 2 * Math.PI) / sides),
      y + r * Math.sin((i * 2 * Math.PI) / sides),
      z,
    ];
    for (let i = 0; i < sides; i++) face(c, pt(inner, i), pt(outer, i), pt(outer, i + 1), pt(inner, i + 1));
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [p, a] of [
    [0, 1],
    [0.11, 0.9],
    [0.21, 0.46],
    [0.35, 0.17],
    [0.67, 0.045],
    [1, 0],
  ]) {
    gradient.addColorStop(p, 'rgba(255,255,255,' + a + ')');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const glow = new T.CanvasTexture(canvas);
  function lamp(x, y, z, w, h, c, engine = false) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: c,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.set(w, h, 1);
    ship.add(sprite);
    if (engine) lights.push({ sprite, w, h });
  }
  body(
    0,
    0,
    [
      [-4, 0.05, 0.05],
      [-2.1, 0.49, 0.31],
      [-0.1, 0.83, 0.49],
      [1.42, 0.76, 0.44],
      [1.95, 0.52, 0.3],
    ],
    white,
  );
  body(
    0,
    0.35,
    [
      [-2.5, 0.08, 0.05],
      [-1.35, 0.38, 0.27],
      [-0.67, 0.41, 0.32],
      [-0.13, 0.31, 0.16],
    ],
    0x24364a,
  );
  body(
    0,
    0.39,
    [
      [-0.72, 0.45, 0.3],
      [0.22, 0.43, 0.24],
      [1.26, 0.33, 0.13],
    ],
    white,
  );
  body(
    0,
    0.51,
    [
      [-0.63, 0.09, 0.21],
      [0.3, 0.1, 0.14],
      [1.12, 0.08, 0.04],
    ],
    orange,
  );
  for (let i = 0; i < 7; i++) {
    const z = 0.36 + i * 0.143,
      y = 0.66 - i * 0.014;
    panel(
      charcoal,
      [
        [-0.28, y, z],
        [0.28, y, z],
        [0.26, y, z + 0.081],
        [-0.26, y, z + 0.081],
      ],
      0.05,
    );
  }
  for (const side of [-1, 1]) {
    const mirror = (pts) => pts.map(([x, y, z]) => [side * x, y, z]);
    const plate = (c, pts, depth = 0.04) => panel(c, mirror(pts), depth);
    plate(
      charcoal,
      [
        [0.31, 0.02, -2.73],
        [3.98, -0.23, 1.65],
        [3.77, -0.21, 2.1],
        [1, -0.02, 1.43],
        [0.36, 0.02, 0.97],
      ],
      0.18,
    );
    plate(
      white,
      [
        [0.46, 0.1, -2.36],
        [2.89, -0.08, 0.16],
        [2.03, 0.04, 1.34],
        [0.65, 0.18, 0.72],
      ],
      0.11,
    );
    plate(steel, [
      [2.96, -0.09, 0.24],
      [3.95, -0.16, 1.56],
      [3.44, -0.1, 1.78],
      [2.15, 0.05, 1.39],
    ]);
    plate(orange, [
      [2.9, -0.03, 0.17],
      [3.14, -0.05, 0.43],
      [2.47, 0.04, 1.52],
      [2.16, 0.07, 1.44],
    ]);
    plate(white, [
      [3.19, -0.035, 0.51],
      [3.86, -0.12, 1.41],
      [3.43, -0.08, 1.74],
      [2.57, 0.04, 1.52],
    ]);
    plate(dark, [
      [1.2, 0.12, -0.91],
      [1.44, 0.11, -0.71],
      [2.55, 0.01, 0.45],
      [2.4, 0.03, 0.69],
    ]);
    for (let i = 0; i < 5; i++) {
      const m = i * 0.122;
      plate(charcoal, [
        [1.85 + m, 0.098, 0.56 + m],
        [1.94 + m, 0.098, 0.65 + m],
        [1.79 + m, 0.105, 0.94 + m],
        [1.68 + m, 0.105, 0.91 + m],
      ]);
    }
    body(
      3.81 * side,
      -0.17,
      [
        [0.95, 0.018, 0.018],
        [1.52, 0.105, 0.12],
        [2.21, 0.078, 0.084],
      ],
      white,
    );
    lamp(3.81 * side, -0.17, 2.23, 0.58, 0.38, side < 0 ? 0xff3112 : 0x43fcff);
    body(
      1.19 * side,
      0,
      [
        [-1.72, 0.09, 0.1],
        [-0.83, 0.5, 0.42],
        [0.25, 0.6, 0.52],
        [1.62, 0.59, 0.51],
        [2.16, 0.49, 0.46],
      ],
      steel,
    );
    body(
      1.19 * side,
      0.26,
      [
        [-1.06, 0.23, 0.13],
        [0.09, 0.49, 0.34],
        [1.1, 0.46, 0.28],
        [1.56, 0.4, 0.2],
      ],
      white,
    );
    body(
      1.19 * side,
      0.04,
      [
        [1.65, 0.54, 0.49],
        [1.91, 0.52, 0.52],
        [2.25, 0.44, 0.44],
      ],
      charcoal,
    );
    // Canted vertical stabilizers and their orange identification flashes.
    const fin = [
      [1.38, 0.36, -0.29],
      [2.06, 1.33, 1.18],
      [2.08, 1.36, 1.78],
      [1.42, 0.31, 1.31],
    ];
    plate(charcoal, fin, 0.12);
    plate(white, [
      [1.49, 0.5, 0.06],
      [1.92, 1.14, 0.96],
      [1.95, 1.16, 1.62],
      [1.52, 0.49, 1.32],
    ]);
    plate(orange, [
      [1.94, 1.18, 0.98],
      [2.045, 1.34, 1.2],
      [2.06, 1.35, 1.75],
      [1.96, 1.19, 1.65],
    ]);
    lamp(2.07 * side, 1.32, 1.82, 0.28, 0.28, 0xff4d16);
    for (const [x, y, z, r] of [
      [1.19, 0.04, 2.26, 0.42],
      [0.28, 0.02, 1.96, 0.16],
      [1.93, -0.11, 1.73, 0.115],
    ]) {
      pipe(side * x, y, z, r * 0.8, r, steel);
      pipe(side * x, y, z + 0.01, 0, r * 0.84, dark);
      pipe(side * x, y, z + 0.02, r * 0.56, r * 0.72, blue);
      pipe(side * x, y, z + 0.03, 0, r * 0.48, 0xffffff);
      lamp(side * x, y, z + 0.055, r * 4.1, r * 4.1, 0x138bff, true);
      lamp(side * x, y, z + 0.06, r * 2.5, r * 2.5, 0xb4faff, true);
      lamp(side * x, y, z + 0.07, r * 12, r * 0.45, 0x30baff, true);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  ship.add(
    new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({
        side: T.DoubleSide,
        vertexColors: true,
        roughness: 0.59,
        metalness: 0.21,
      }),
    ),
  );
  ship.engines = (power) => {
    for (const { sprite, w, h } of lights)
      sprite.scale.set(w * (1 + power * 0.45), h * (1 + power * 0.75), 1);
  };
  return ship;
}
