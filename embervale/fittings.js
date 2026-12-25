// What is fixed to the walls and posts of a village: lanterns, banners, windows, doors, ivy and shop signs.
// Everything faces +Z.
import { surface } from './paint.js';
import { ink, plain, glow } from './masonry.js';

const tau = Math.PI * 2;
const { oak, pale, iron, brass } = ink;

const ember = 0xffa53c;
// A ribbed iron lantern with an onion cap, after the ones by the old vale arch. (x, y, z) is its hanging
// hook.
export function lantern(y, x, h, z, size = 1, tint = ember, light = 0xff9231) {
  y.at(
    x,
    h,
    z,
    0.4,
    () => {
      const six = { sides: 6, across: 6 };
      y.sweep(
        [
          [0, 0, 0, 0.018],
          [0.07, -0.05, 0, 0.018],
          [0, -0.13, 0, 0.018],
          [-0.07, -0.05, 0, 0.018],
          [0, 0, 0, 0.018],
        ],
        iron,
        { tile: plain },
      );
      y.drum(
        iron,
        0,
        0,
        [
          [-0.36, 0.26],
          [-0.31, 0.27],
          [-0.24, 0.13],
          [-0.16, 0.07],
          [-0.12, 0],
        ],
        { ...six, tile: plain },
      );
      y.drum(
        brass,
        0,
        0,
        [
          [-0.4, 0.25],
          [-0.36, 0.285],
          [-0.33, 0.27],
        ],
        { ...six, tile: plain },
      );
      y.drum(
        tint,
        0,
        0,
        [
          [-0.82, 0.12],
          [-0.4, 0.2],
        ],
        {
          ...six,
          sub: [1, 2],
          flat: true,
          tile: glow,
          tone: (u, v) => 0.5 + 0.6 * Math.sin(v * Math.PI),
        },
      );
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6,
          s = Math.sin(a),
          c = Math.cos(a);
        y.sweep(
          [
            [0.24 * s, -0.36, 0.24 * c, 0.016],
            [0.225 * s, -0.5, 0.225 * c, 0.016],
            [0.15 * s, -0.84, 0.15 * c, 0.02],
          ],
          iron,
          { tile: plain },
        );
        y.part('gem', brass, 0.29 * s, -0.33, 0.29 * c, 0.07, 0.13, 0.07, 0, 0, 0, plain);
      }
      y.drum(
        iron,
        0,
        0,
        [
          [-1.02, 0],
          [-0.93, 0.05],
          [-0.86, 0.17],
          [-0.8, 0.18],
        ],
        { ...six, tile: plain },
      );
      y.part('gem', brass, 0, -1.05, 0, 0.08, 0.17, 0.08, 0, 0, 0, plain);
      y.light(0, -0.6, 0, light);
    },
    size,
  );
}
// A curled iron arm that carries a lantern or a sign out from a wall facing +Z.
export function bracket(y, x, h, z, reach) {
  y.sweep(
    [
      [x, h, z, 0.035],
      [x, h + 0.02, z + reach * 0.7, 0.035],
      [x, h + 0.1, z + reach, 0.03],
      [x, h + 0.22, z + reach * 0.92, 0.024],
      [x, h + 0.16, z + reach * 0.8, 0.016],
    ],
    iron,
    { tile: plain, hint: [1, 0, 0] },
  );
  y.sweep(
    [
      [x, h - 0.6, z, 0.03],
      [x, h - 0.32, z + reach * 0.16, 0.026],
      [x, h - 0.08, z + reach * 0.52, 0.022],
      [x, h, z + reach * 0.62, 0.02],
    ],
    iron,
    { tile: plain, hint: [1, 0, 0] },
  );
  y.part('gem', brass, x, h, z + 0.03, 0.14, 0.2, 0.1, 0, 0, 0, plain);
}
export function post(y, x, z, options = {}) {
  const { wood = oak, tint, light, cloth, tall = 3.5 } = options;
  y.at(x, 0, z, options.yaw || 0, () => {
    y.drum(
      ink.stone,
      0,
      0,
      [
        [-0.1, 0.42],
        [0.22, 0.38],
        [0.36, 0.24],
      ],
      { sides: 8, tile: surface.rock },
    );
    y.sweep(
      [
        [0, 0.2, 0, 0.13],
        [0.02, tall * 0.5, 0, 0.1],
        [-0.02, tall, 0, 0.09],
      ],
      wood,
      { tile: surface.wood },
    );
    y.drum(
      brass,
      0,
      0,
      [
        [tall - 0.05, 0.15],
        [tall + 0.06, 0.16],
        [tall + 0.16, 0.05],
        [tall + 0.42, 0],
      ],
      { sides: 6, tile: plain },
    );
    y.sweep(
      [
        [0, tall - 0.16, 0, 0.05],
        [0.5, tall + 0.04, 0, 0.045],
        [0.86, tall - 0.02, 0, 0.035],
        [0.98, tall - 0.16, 0, 0.022],
        [0.9, tall - 0.24, 0, 0.016],
      ],
      iron,
      { tile: plain },
    );
    y.sweep(
      [
        [0, tall - 0.8, 0, 0.035],
        [0.26, tall - 0.54, 0, 0.03],
        [0.5, tall - 0.02, 0, 0.025],
      ],
      iron,
      { tile: plain },
    );
    y.sweep(
      [
        [0.82, tall, 0, 0.012],
        [0.82, tall - 0.22, 0, 0.012],
      ],
      iron,
      { tile: plain },
    );
    lantern(y, 0.82, tall - 0.2, 0, 0.92, tint, light);
    if (cloth) y.linen(
      (a, h) => tall - 0.35 - h, (b) => banner(b, -0.02, tall - 0.3, 0.13, 0.72, 1.5, cloth)
    );
  });
}
// Heavy cloth with a swallow tail, hung from a gilded rail. Faces +Z.
export function banner(y, x, h, z, w, drop, color, tile = surface.crest) {
  y.sheet(
    (u, v) => {
      const t = 1 - v,
        l = 2 * u - 1;
      const tail = 0.16 * drop * (1 - Math.abs(l));
      const wave = 0.05 * Math.sin(u * 9 + t * 3) * t + 0.12 * t * (1 - t);
      return [
        x + l * w * 0.5 * (1 - 0.06 * t),
        h - t * drop + (t > 0.72 ? tail * ((t - 0.72) / 0.28) : 0),
        z + wave,
      ];
    },
    color,
    tile,
    { sub: [6, 7], both: true, tone: (u, v) => 0.8 + 0.3 * Math.cos(u * 9 + 3 - v * 3) + 0.2 * v },
  );
  y.sweep(
    [
      [x - w * 0.62, h + 0.02, z, 0.035],
      [x + w * 0.62, h + 0.02, z, 0.035],
    ],
    brass,
    { tile: plain },
  );
  for (const s of [-1, 1])
    y.part('gem', brass, x + s * w * 0.64, h + 0.02, z, 0.14, 0.14, 0.14, 0, 0, 0, plain);
}
// A pennant that streams along +X from the top of a mast.
export function pennant(y, x, h, z, length, color) {
  y.sheet(
    (u, v) => [
      x + u * length,
      h - (1 - v) * 0.62 * (1 - u * 0.72) - 0.1 * u - 0.22 * u * u,
      z + 0.16 * u * Math.sin(u * 7 + h),
    ],
    color,
    surface.fabric,
    { sub: [7, 1], both: true, tone: (u) => 0.85 + 0.3 * Math.cos(u * 7) },
  );
}
// Diamond-leaded glass that glows from within, set in a deep oak frame. Faces +Z.
export function casement(y, x, h, z, w, tall, o = {}) {
  const { arch = 0, frame = oak, tint = 0xff9a35, box, shutters, tile = surface.wood } = o;
  const top = (u) => tall + arch * (1 - (2 * u - 1) ** 2);
  y.at(x, h, z, o.yaw || 0, () => {
    y.sheet((u, v) => [(u - 0.5) * w, v * top(u), 0.03], tint, glow, {
      sub: y.still ? [w > 0.7 ? 4 : 2, 3] : [4, 4],
      tone: (u, v) => 0.34 + 0.6 * Math.sin(Math.PI * (0.2 + v * 0.62)) * Math.sin(Math.PI * (0.1 + u * 0.8)),
    });
    const n = Math.max(2, Math.round(w / 0.3));
    for (let i = -n; i <= n; i++) {
      // Clip each lead line to the pane so the lattice never pokes through the frame.
      for (const s of [-1, 1]) {
        const pts = [];
        for (let k = 0; k <= 12; k++) {
          const q = k / 12,
            u = (i + 0.5) / n + s * q * (tall / w) * 0.62 + (s < 0 ? 0.6 : 0);
          if (u >= 0 && u <= 1 && q * (tall + arch) <= top(u))
            pts.push([(u - 0.5) * w, q * (tall + arch), 0.05, 0.011]);
        }
        if (pts.length > 1) y.sweep([pts[0], pts[pts.length - 1]], 0x3b2a2a, { tile: plain });
      }
    }
    const rim = [];
    for (let k = 0; k <= (arch ? 6 : 1); k++) {
      const u = k / (arch ? 6 : 1);
      rim.push([(u - 0.5) * (w + 0.12), top(u) + 0.05, 0.05, 0.085]);
    }
    y.sweep(rim, frame, { tile, hint: [0, 0, 1] });
    for (const s of [-1, 1])
      y.strut(
        [s * (w / 2 + 0.05), -0.05, 0.05],
        [s * (w / 2 + 0.05), tall + 0.06, 0.05],
        0.15,
        0.2,
        frame,
        tile,
      );
    y.strut([-w / 2 - 0.2, -0.08, 0.1], [w / 2 + 0.2, -0.08, 0.1], 0.16, 0.32, frame, tile);
    y.strut([0, 0, 0.07], [0, tall + arch * 0.9, 0.07], 0.07, 0.08, frame, tile);
    if (shutters)
      for (const s of [-1, 1]) {
        y.at(s * (w / 2 + 0.12), 0, 0.06, s * 0.35, () => {
          y.box(shutters, s * w * 0.25, 0, 0, w * 0.46, tall, 0.07, { tile: surface.wood, cell: 0.9 });
          for (const k of [0.2, 0.8])
            y.box(iron, s * w * 0.25, tall * k - 0.03, 0.005, w * 0.47, 0.06, 0.09, {
              tile: plain,
              lid: false,
            });
        });
      }
    if (box) flowerbox(y, 0, -0.34, 0.26, w + 0.2, box);
  });
}
function flowerbox(y, x, h, z, w, tints = [0xe83f4f, 0xffc93f, 0xff8fb0]) {
  y.box(oak, x, h, z, w, 0.22, 0.28, { tile: surface.wood, top: [w + 0.06, 0.34], cell: 1.2 });
  const bed = (u, v) => [
    x + (u - 0.5) * (w + 0.1),
    h + 0.14 + 0.24 * Math.sin(v * Math.PI) - 0.24 * Math.max(0, 0.3 - v),
    z + 0.28 - v * 0.42,
  ];
  y.leaves(bed, Math.round(w * 26), { size: 0.17, spread: 1.6 });
  y.leaves(
    (u, v) => {
      const p = bed(u, v);
      return [p[0], p[1] + 0.05, p[2]];
    },
    Math.round(w * 15),
    { size: 0.12, tints, spread: 1.6 },
  );
}
// Ivy climbs from the ground and thins towards the eaves.
export function ivy(y, x, h, z, w, tall, yaw = 0, tints) {
  y.at(x, h, z, yaw, () => {
    const rand = y.rand;
    for (let k = 0; k < 3; k++) {
      const from = (rand() - 0.5) * w * 0.7,
        lean = (rand() - 0.5) * w * 0.6,
        reach = tall * (0.6 + rand() * 0.4);
      const stem = [0, 0.33, 0.66, 1].map((t) => [
        from + lean * t + 0.12 * Math.sin(t * 7 + k),
        reach * t,
        0.05,
        0.035 * (1.2 - t),
      ]);
      y.sweep(stem, 0x54422e, { tile: plain });
      y.leaves(
        (u, v) => {
          const t = v * v * 0.35 + v * 0.65;
          return [from + lean * t + (u - 0.5) * w * (0.9 - 0.55 * t), reach * t, 0.05];
        },
        Math.round(tall * w * 17),
        { size: 0.19, tints },
      );
    }
  });
}
// Planked door with strap hinges under a rounded head. Faces +Z.
export function door(y, x, h, z, w, tall, o = {}) {
  const { color = 0x6d3b22, frame = oak, tile = surface.wood, trim = iron } = o;
  y.at(x, h, z, o.yaw || 0, () => {
    const n = 5;
    const crown = (u) => tall + w * 0.34 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      y.sheet(
        (a, b) => [((i + a * 0.94 + 0.03) / n - 0.5) * w, b * crown((i + a) / n), 0.05 + 0.012 * (i % 2)],
        color,
        tile,
        {
          sub: [1, 2],
          tone: () => 0.85 + 0.12 * (i % 3),
        },
      );
      if (i % 2 === 0)
        for (const k of [0.22, 0.72])
          y.part('gem', brass, (u - 0.5) * w, tall * k, 0.12, 0.07, 0.07, 0.06, 0, 0, 0, plain);
    }
    for (const k of [0.22, 0.72]) {
      y.box(trim, -w * 0.07, tall * k - 0.05, 0.085, w * 0.86, 0.1, 0.03, { tile: plain, lid: false });
      y.part('gem', trim, w * 0.38, tall * k, 0.09, 0.2, 0.26, 0.05, 0, 0, 0, plain);
    }
    y.drum(
      brass,
      w * 0.32,
      0.11,
      [
        [tall * 0.46, 0],
        [tall * 0.46 + 0.06, 0.07],
        [tall * 0.46 + 0.12, 0],
      ],
      { sides: 6, tile: plain },
    );
    const rim = [[-w / 2 - 0.1, 0, 0.08, 0.13]];
    for (let k = 0; k <= 6; k++) rim.push([(k / 6 - 0.5) * (w + 0.2), crown(k / 6) + 0.08, 0.08, 0.13]);
    rim.push([w / 2 + 0.1, 0, 0.08, 0.13]);
    y.sweep(rim, frame, { tile: o.frameTile ?? tile });
  });
}
export const emblems = {
  inn(y) {
    y.drum(
      0xe0ac5a,
      -0.03,
      0,
      [
        [-0.2, 0.17],
        [0.13, 0.15],
      ],
      { sides: 8, tile: plain },
    );
    y.drum(
      0xfff3d0,
      -0.03,
      0,
      [
        [0.12, 0.17],
        [0.2, 0.19],
        [0.27, 0.1],
        [0.28, 0],
      ],
      { sides: 8, tile: plain },
    );
    y.sweep(
      [
        [0.12, 0.1, 0, 0.026],
        [0.26, 0.06, 0, 0.026],
        [0.24, -0.12, 0, 0.026],
        [0.12, -0.14, 0, 0.026],
      ],
      0xe0ac5a,
      { tile: plain },
    );
  },
  smith(y) {
    y.box(0xc9d2de, 0, 0.05, 0, 0.46, 0.13, 0.16, { tile: plain });
    y.box(0xc9d2de, 0, -0.1, 0, 0.16, 0.16, 0.12, { tile: plain });
    y.box(0xc9d2de, 0, -0.2, 0, 0.34, 0.1, 0.16, { tile: plain });
  },
  stable(y) {
    const shoe = [];
    for (let k = 0; k <= 8; k++) {
      const a = -0.8 + (k / 8) * (Math.PI + 1.6);
      shoe.push([0.18 * Math.cos(a), 0.2 * Math.sin(a) + 0.02, 0, 0.042]);
    }
    y.sweep(shoe, 0xe0b45e, { tile: plain });
  },
  supplies(y) {
    y.drum(
      0xd9b27a,
      0,
      0,
      [
        [-0.22, 0.13],
        [-0.1, 0.2],
        [0.06, 0.13],
        [0.12, 0.06],
        [0.22, 0.12],
      ],
      { sides: 8, tile: plain },
    );
    y.part('gem', 0xffd257, 0, -0.06, 0.19, 0.13, 0.17, 0.05, 0, 0, 0, plain);
  },
};
// A painted shop board that swings from a wall facing +Z.
export function sign(y, x, h, z, kind, field = 0x27479b) {
  bracket(y, x, h, z, 1.15);
  // Hung from its hooks it goes with the wind, heavy as it is.
  y.linen((a, b) => 0.6 * (h - b), (own) => board(own, x, h, z, kind, field));
}
function board(y, x, h, z, kind, field) {
  for (const d of [0.38, 0.86])
    y.sweep(
      [
        [x, h, z + d, 0.012],
        [x, h - 0.2, z + d, 0.012],
      ],
      iron,
      { tile: plain },
    );
  y.at(x, h - 0.62, z + 0.62, Math.PI / 2, () => {
    for (const s of [-1, 1])
      y.sheet(
        (u, v) => [
          (u - 0.5) * 0.82 * s,
          (v - 0.5) * 0.78 + 0.08 * (v > 0.5 ? 1 - (2 * u - 1) ** 2 : (2 * u - 1) ** 2 - 1),
          s * 0.05,
        ],
        field,
        surface.fabric,
        { sub: [6, 2] },
      );
    const rim = [];
    for (let k = 0; k <= 6; k++)
      rim.push([(k / 6 - 0.5) * 0.86, 0.41 + 0.08 * (1 - (k / 3 - 1) ** 2), 0, 0.055]);
    for (let k = 6; k >= 0; k--)
      rim.push([(k / 6 - 0.5) * 0.86, -0.41 - 0.08 * (1 - (k / 3 - 1) ** 2), 0, 0.055]);
    rim.push([-0.43, 0.41, 0, 0.055]);
    y.sweep(rim, pale, { tile: surface.wood });
    for (const s of [0, Math.PI]) y.at(0, 0, 0, s, () => y.at(0, 0, 0.08, 0, emblems[kind]));
  });
}
