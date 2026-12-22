// Everything a village leaves lying about: lanterns, signs, barrels, carts, stalls, wells and bones.
import { surface } from './paint.js';
import { ink, plain, glow } from './masonry.js';

const tau = Math.PI * 2;
const { oak, pale, iron, brass } = ink;
export const ember = 0xffa53c;

// A ribbed iron lantern with an onion cap, after the ones by the old vale arch. (x, y, z) is its hanging hook.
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
    if (cloth) banner(y, -0.02, tall - 0.3, 0.13, 0.72, 1.5, cloth);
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
      sub: [4, 4],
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
const emblems = {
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
export function barrel(y, x, h, z, size = 1, lying = false) {
  y.at(
    x,
    h + (lying ? 0.38 * size : 0),
    z,
    y.rand() * 6,
    () => {
      const at = lying ? -0.45 : 0;
      y.drum(
        0x8a552f,
        0,
        0,
        [
          [at, 0.3],
          [at + 0.45, 0.385],
          [at + 0.9, 0.3],
        ],
        { sides: 10, across: 5, tile: surface.wood },
      );
      for (const k of [0.1, 0.36, 0.56, 0.8]) {
        const r = 0.3 + 0.092 * Math.sin((k / 0.9) * Math.PI);
        y.drum(
          iron,
          0,
          0,
          [
            [at + k - 0.035, r + 0.012],
            [at + k + 0.035, r + 0.012],
          ],
          { sides: 10, tile: plain, tone: () => 1.5 },
        );
      }
      y.drum(
        0xa9713f,
        0,
        0,
        [
          [at + 0.86, 0.28],
          [at + 0.861, 0],
        ],
        { sides: 10, across: 1, tile: surface.wood },
      );
    },
    size,
    lying ? Math.PI / 2 : 0,
  );
}
export function crate(y, x, h, z, size = 0.8, yaw = 0) {
  y.at(x, h, z, yaw, () => {
    const s = size;
    y.box(0xa57443, 0, 0, 0, s, s, s, { tile: surface.wood, cell: 9 });
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        y.strut(
          [a * s * 0.5, -0.02, b * s * 0.5],
          [a * s * 0.5, s + 0.02, b * s * 0.5],
          0.11 * s,
          0.11 * s,
          0x6b4327,
          surface.wood,
        );
        y.strut(
          [a * s * 0.5, s, -s * 0.52],
          [a * s * 0.5, s, s * 0.52],
          0.1 * s,
          0.1 * s,
          0x6b4327,
          surface.wood,
        );
        y.strut(
          [-s * 0.52, b > 0 ? s : 0.05, a * s * 0.5],
          [s * 0.52, b > 0 ? s : 0.05, a * s * 0.5],
          0.1 * s,
          0.1 * s,
          0x6b4327,
          surface.wood,
        );
      }
    y.strut(
      [-s * 0.46, 0.08, s * 0.52],
      [s * 0.46, s * 0.92, s * 0.52],
      0.1 * s,
      0.05,
      0x6b4327,
      surface.wood,
    );
  });
}
export function sack(y, x, h, z, size = 0.6, color = 0xc7a877) {
  y.at(
    x,
    h,
    z,
    y.rand() * 6,
    () => {
      y.drum(
        color,
        0,
        0,
        [
          [0, 0.3],
          [0.16, 0.44],
          [0.42, 0.4],
          [0.62, 0.16],
          [0.7, 0.1],
          [0.84, 0.19],
        ],
        { sides: 9, tile: surface.leather },
      );
      y.drum(
        brass,
        0,
        0,
        [
          [0.64, 0.135],
          [0.71, 0.13],
        ],
        { sides: 9, tile: plain },
      );
    },
    size,
    0,
    0.08,
  );
}
export function hay(y, x, h, z, yaw = 0) {
  y.at(x, h, z, yaw, () => {
    y.box(0xe0b04c, 0, 0, 0, 1.15, 0.62, 0.7, {
      tile: surface.thatch,
      cell: 0.8,
      top: [1.1, 0.66],
      bulge: 0.04,
    });
    for (const s of [-0.3, 0.3]) y.box(0x6b4327, s, -0.01, 0, 0.06, 0.65, 0.74, { tile: plain, lid: true });
    y.leaves((u, v) => [(u - 0.5) * 1.3, 0.62 * v, 0.35 + 0.03 * Math.sin(u * 20)], 26, {
      size: 0.24,
      tints: [0xe8c05c, 0xc7973c, 0xf5d987],
      spread: 1.7,
    });
  });
}
function wheel(y, x, h, z, r, yaw = 0) {
  y.at(x, h, z, yaw, () => {
    const rim = [];
    for (let k = 0; k <= 12; k++)
      rim.push([Math.cos((k * tau) / 12) * r, Math.sin((k * tau) / 12) * r, 0, 0.055]);
    y.sweep(rim, 0x6b4327, { tile: surface.wood });
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI) / 3 + 0.2;
      y.strut(
        [-r * Math.cos(a), -r * Math.sin(a), 0],
        [r * Math.cos(a), r * Math.sin(a), 0],
        0.07,
        0.06,
        0x8a552f,
        surface.wood,
      );
    }
    y.part('gem', iron, 0, 0, 0, 0.26, 0.26, 0.24, 0, 0, 0, plain);
  });
}
export function cart(y, x, h, z, yaw = 0, o = {}) {
  y.at(x, h, z, yaw, () => {
    const tilt = o.broken ? 0.2 : 0;
    y.at(
      0,
      0.62,
      0,
      0,
      () => {
        y.box(0x9b6a3d, 0, 0, 0, 1.25, 0.12, 2.3, { tile: surface.wood });
        for (const s of [-1, 1]) {
          y.box(0x8a552f, s * 0.66, 0.05, 0, 0.09, 0.52, 2.35, { tile: surface.wood, top: [0.09, 2.6] });
          y.strut([s * 0.42, 0.05, 1.1], [s * 0.36, 0.14, 2.7], 0.1, 0.1, 0x6b4327, surface.wood);
        }
        y.box(0x8a552f, 0, 0.05, -1.18, 1.3, 0.5, 0.09, { tile: surface.wood });
        if (o.load === 'hay') {
          y.box(0xe0b04c, 0, 0.1, -0.1, 1.2, 0.95, 2.1, {
            tile: surface.thatch,
            top: [0.8, 1.4],
            bulge: 0.12,
            cell: 0.9,
          });
        } else if (o.load) {
          crate(y, -0.2, 0.12, -0.6, 0.72, 0.2);
          sack(y, 0.25, 0.12, 0.2, 0.75);
          sack(y, -0.3, 0.12, 0.4, 0.7, 0xb38a5c);
          barrel(y, 0.2, 0.12, 0.85, 0.7);
        }
      },
      1,
      0,
      tilt,
    );
    wheel(y, 0.82, 0.55, -0.35, 0.55, Math.PI / 2);
    if (o.broken) y.at(-1.15, 0.1, 0.3, 0.6, () => wheel(y, 0, 0, 0, 0.55), 1, -1.35);
    else wheel(y, -0.82, 0.55, -0.35, 0.55, Math.PI / 2);
    y.strut([-0.9, 0.55, -0.35], [0.9, 0.55, -0.35], 0.1, 0.1, 0x553527, surface.wood);
  });
}
// A slab of split oak on scrolled stone feet, with a plank to lean against.
export function bench(y, x, z, yaw = 0, color = 0x7a4c2e) {
  y.at(x, 0, z, yaw, () => {
    for (const [d, w] of [
      [-0.13, 0.13],
      [0.14, 0.13],
    ])
      y.sweep(
        [
          [-1.02, 0.49, d + 0.02, 0.05],
          [-0.94, 0.5, d, w],
          [0, 0.46, d - 0.01, w],
          [0.94, 0.5, d, w],
          [1.02, 0.49, d - 0.02, 0.05],
        ],
        color,
        { sides: 8, tile: surface.wood, squash: 0.42, hint: [0, 1, 0] },
      );
    y.sweep(
      [
        [-0.98, 0.96, -0.36, 0.05],
        [-0.8, 1.02, -0.38, 0.13],
        [0, 1.1, -0.39, 0.15],
        [0.8, 1.02, -0.38, 0.13],
        [0.98, 0.96, -0.36, 0.05],
      ],
      color,
      { sides: 8, tile: surface.wood, squash: 0.4, hint: [0, 0, 1] },
    );
    for (const s of [-1, 1]) {
      y.box(ink.stone, s * 0.7, -0.1, 0, 0.34, 0.2, 0.7, { tile: surface.rock, cell: 0.7 });
      y.sweep(
        [
          [s * 0.7, 0.05, 0.05, 0.13],
          [s * 0.7, 0.25, -0.05, 0.1],
          [s * 0.7, 0.41, 0.02, 0.15],
        ],
        ink.stone,
        { sides: 8, tile: surface.rock, squash: 1.5, hint: [1, 0, 0] },
      );
      y.sweep(
        [
          [s * 0.7, 0.36, -0.26, 0.05],
          [s * 0.7, 0.7, -0.33, 0.045],
          [s * 0.7, 1.16, -0.37, 0.03],
          [s * 0.7, 1.2, -0.46, 0.02],
        ],
        iron,
        { tile: plain },
      );
      y.part('gem', brass, s * 0.7, 1.04, -0.31, 0.1, 0.13, 0.06, 0, 0, 0, plain);
      y.rock(s * 0.98, 0, 0.2 * s, 0.32, 0.22, 0.3, s, 0x88847b, true);
    }
  });
}
export function fence(y, length = 2.9, color = 0x795336) {
  const n = Math.round(length / 1.45);
  for (let k = 0; k <= n; k++) {
    const x = (k / n - 0.5) * length,
      h = 1.15 + 0.12 * Math.sin(k * 5);
    y.strut([x, -0.1, 0], [x + 0.04, h, 0], 0.19, 0.19, color, surface.wood);
    y.part('finial', color, x + 0.04, h + 0.08, 0, 0.3, 0.2, 0.3, 0, 0.78, 0, surface.wood);
  }
  for (const h of [0.42, 0.88])
    y.strut([-length / 2 - 0.15, h, 0.1], [length / 2 + 0.15, h + 0.05, 0.1], 0.16, 0.09, pale, surface.wood);
}
// An open stone well under a wrought-iron arch.
export function well(y, x, z, o = {}) {
  y.at(x, 0, z, o.yaw || 0.3, () => {
    y.drum(
      ink.stone,
      0,
      0,
      [
        [-0.1, 1.06],
        [0.76, 0.96],
      ],
      { sides: 12, across: 5, tile: surface.wall },
    );
    y.drum(
      0xb7aca4,
      0,
      0,
      [
        [0.74, 1.08],
        [0.92, 1.08],
        [0.921, 0.74],
      ],
      { sides: 12, across: 6, tile: surface.rock },
    );
    y.drum(
      ink.stone,
      0,
      0,
      [
        [0.92, 0.74],
        [0.3, 0.74],
      ],
      { sides: 12, across: 4, tile: surface.wall },
    );
    y.drum(
      o.water ?? 0x2b87a8,
      0,
      0,
      [
        [0.5, 0.75],
        [0.501, 0],
      ],
      { sides: 12, across: 1, tile: plain, tone: (u) => 0.8 + 0.3 * Math.sin(u * 18) },
    );
    // Wrought iron rises from two carved posts and meets in a gilded crown. Nothing hides the view behind it.
    for (const s of [-1, 1]) {
      y.box(ink.stone, s * 0.98, 0, 0, 0.42, 1.22, 0.46, {
        tile: surface.rock,
        cell: 0.8,
        top: [0.34, 0.36],
      });
      y.part('ball', brass, s * 0.98, 1.3, 0, 0.26, 0.26, 0.26, 0, 0, 0, surface.gold);
      y.sweep(
        [
          [s * 0.94, 1.2, 0, 0.05],
          [s * 0.98, 1.8, 0, 0.045],
          [s * 0.72, 2.3, 0, 0.04],
          [s * 0.3, 2.42, 0, 0.035],
          [0, 2.66, 0, 0.03],
        ],
        iron,
        { tile: plain },
      );
      y.sweep(
        [
          [s * 0.97, 1.75, 0, 0.03],
          [s * 0.68, 1.86, 0, 0.026],
          [s * 0.56, 2.06, 0, 0.022],
          [s * 0.68, 2.14, 0, 0.018],
          [s * 0.76, 2.04, 0, 0.012],
        ],
        iron,
        { tile: plain },
      );
    }
    y.part('gem', brass, 0, 2.78, 0, 0.2, 0.42, 0.2, 0, 0, 0, surface.gold);
    y.sweep(
      [
        [0, 2.5, 0, 0.018],
        [0, 1.34, 0, 0.018],
      ],
      0xd9b27a,
      { tile: plain },
    );
    y.drum(
      0x8a552f,
      0,
      0,
      [
        [1.02, 0.14],
        [1.34, 0.19],
      ],
      { sides: 8, tile: surface.wood },
    );
    y.drum(
      iron,
      0,
      0,
      [
        [1.24, 0.185],
        [1.3, 0.195],
      ],
      { sides: 8, tile: plain },
    );
    y.leaves((u, v) => [1.08 * Math.sin(u * 3), v * 0.85, 1.08 * Math.cos(u * 3)], 90, {
      size: 0.2,
      spread: 1.7,
    });
    for (let k = 0; k < 7; k++)
      y.rock(1.25 * Math.sin(k * 0.95), 0.03, 1.25 * Math.cos(k * 0.95), 0.5, 0.3, 0.42, k, 0x88847b, true);
  });
}
// A striped awning over a counter of wares. The counter faces +Z.
export function stall(y, x, z, yaw, stripes, wares = 'supplies') {
  y.at(x, 0, z, yaw, () => {
    y.box(0x9b6a3d, 0, 0, 0.35, 2.3, 0.86, 0.6, { tile: surface.wood, cell: 1.1, top: [2.4, 0.66] });
    y.strut([-1.3, 0.92, 0.35], [1.3, 0.92, 0.35], 0.12, 0.8, pale);
    for (const s of [-1, 1]) {
      y.strut([s * 1.2, 0, 0.72], [s * 1.2, 2.05, 0.72], 0.12, 0.12, oak);
      y.strut([s * 1.2, 0, -0.75], [s * 1.2, 2.6, -0.75], 0.12, 0.12, oak);
    }
    const n = 7;
    for (let k = 0; k < n; k++)
      y.sheet(
        (u, v) => {
          const t = 1 - v;
          const drop = t > 0.82 ? (t - 0.82) * 1.7 * (0.8 + 0.5 * Math.sin(u * Math.PI)) : 0;
          return [
            ((k + u) / n - 0.5) * 2.9,
            2.68 - 0.62 * t - 0.12 * Math.sin(t * Math.PI) - drop,
            -0.85 + Math.min(t, 0.84) * 2.3,
          ];
        },
        stripes[k % 2],
        surface.fabric,
        { sub: [2, 5], both: true },
      );
    y.strut([-1.45, 2.66, -0.82], [1.45, 2.66, -0.82], 0.1, 0.1, oak);
    if (wares === 'supplies') {
      const tint = [0xd8362b, 0x7fae33, 0xf2a52c];
      for (let k = 0; k < 3; k++) {
        y.box(0x8a552f, -0.78 + k * 0.78, 0.98, 0.4, 0.62, 0.16, 0.5, {
          tile: surface.wood,
          top: [0.68, 0.56],
          lid: false,
        });
        for (let i = 0; i < 11; i++)
          y.part(
            'ball',
            tint[k],
            -0.98 + k * 0.78 + (i % 4) * 0.135,
            1.12 + (i > 7 ? 0.09 : 0),
            0.26 + Math.floor((i % 8) / 4) * 0.2 + (i > 7 ? 0.1 : 0),
            0.17,
            0.16,
            0.17,
            0,
            0,
            0,
            plain,
          );
      }
    } else {
      for (let k = 0; k < 6; k++) {
        const px = -0.95 + k * 0.38;
        y.drum(
          [0xb4632c, 0x4d7f9a, 0x9a6b3d][k % 3],
          px,
          0.45,
          [
            [0.98, 0.07],
            [1.1, 0.12],
            [1.22, 0.06],
            [1.3, 0.075],
          ],
          { sides: 7, tile: plain },
        );
        y.leaves((u, v) => [px + (u - 0.5) * 0.3, 1.28 + v * 0.3, 0.45], 12, {
          size: 0.17,
          tints: [0x7fae33, 0xb383ea, 0xffd55e],
          spread: 1.6,
        });
      }
    }
    lantern(y, 0.95, 2.02, 0.72, 0.5);
    barrel(y, 1.75, 0, 0.1, 0.95);
    sack(y, -1.65, 0, 0.45, 0.8);
    sack(y, -1.75, 0, -0.25, 0.9, 0xb38a5c);
  });
}
// Forge hood, coals, bellows, anvil and quenching barrel. The smith works on the +Z side.
export function smithy(y, x, z, yaw) {
  y.at(x, 0, z, yaw, () => {
    y.box(ink.stone, 0, 0, -0.2, 1.7, 0.95, 1.2, { tile: surface.wall, cell: 1.1, top: [1.5, 1.05] });
    y.box(ink.stone, 0, 1.75, -0.35, 1.7, 0.95, 1.05, { tile: surface.wall, cell: 1.1, top: [0.7, 0.6] });
    y.box(ink.stone, 0, 2.7, -0.4, 0.66, 1.5, 0.6, { tile: surface.wall, cell: 0.9, top: [0.56, 0.5] });
    y.box(iron, 0, 1.66, -0.33, 1.8, 0.12, 1.15, { tile: plain, tone: () => 1.4 });
    for (const s of [-1, 1])
      y.box(ink.stone, s * 0.66, 0.92, -0.55, 0.3, 0.85, 0.4, { tile: surface.wall, cell: 0.9 });
    for (let k = 0; k < 10; k++)
      y.part(
        'gem',
        k % 3 ? 0xff7a1e : 0xffc14a,
        -0.42 + (k % 5) * 0.2,
        0.99,
        -0.35 + Math.floor(k / 5) * 0.28,
        0.26,
        0.17,
        0.26,
        0,
        k,
        0,
        glow,
      );
    y.fire(0, 0.92, -0.2, 0.42);
    y.smoke(0, 4.3, -0.4);
    y.drum(
      0x6b4327,
      1,
      1.05,
      [
        [0, 0.3],
        [0.5, 0.25],
      ],
      { sides: 9, tile: surface.bark },
    );
    y.box(0x8992a3, 1, 0.5, 1.05, 0.34, 0.14, 0.24, { tile: surface.armor, top: [0.2, 0.18] });
    y.box(0xa3adbf, 1, 0.64, 1.05, 0.62, 0.17, 0.26, { tile: surface.armor });
    y.sweep(
      [
        [1.3, 0.73, 1.05, 0.07],
        [1.62, 0.77, 1.05, 0.01],
      ],
      0xa3adbf,
      { tile: surface.armor, sides: 6 },
    );
    y.strut([0.75, 0.86, 1.05], [1.25, 0.86, 1.1], 0.06, 0.06, pale);
    y.box(0x59606e, 1.22, 0.8, 1.1, 0.14, 0.14, 0.24, { tile: plain });
    barrel(y, -1.3, 0, 0.3, 0.9);
    y.strut([-1.35, 0.8, 0.35], [-1.2, 1.5, 0.1], 0.05, 0.05, 0xd5dbe6, surface.armor);
    y.sweep(
      [
        [0.95, 0.75, -0.3, 0.22],
        [1.25, 0.75, -0.3, 0.3],
        [1.5, 0.75, -0.3, 0.06],
      ],
      ink.hide,
      { tile: surface.leather, squash: 0.8 },
    );
    // Finished blades lean on a rack.
    y.strut([-1.7, 1, -0.6], [-0.95, 1, -0.75], 0.09, 0.09, oak);
    for (let k = 0; k < 3; k++)
      y.strut(
        [-1.6 + k * 0.25, 0.1, -0.3],
        [-1.6 + k * 0.25, 1.35, -0.68],
        0.09,
        0.03,
        0xd5dbe6,
        surface.armor,
      );
  });
}
export function trough(y, x, z, yaw = 0) {
  y.at(x, 0, z, yaw, () => {
    y.box(0x8a552f, 0, 0.12, 0, 1.6, 0.42, 0.55, { tile: surface.wood, top: [1.75, 0.66], lid: false });
    y.sheet((u, v) => [(u - 0.5) * 1.6, 0.46, (0.5 - v) * 0.56], 0x3c9cba, plain, {
      sub: [5, 1],
      tone: (u) => 0.9 + 0.2 * Math.sin(u * 16),
    });
    for (const s of [-1, 1]) y.box(oak, s * 0.62, 0, 0, 0.16, 0.3, 0.7, { tile: surface.wood });
  });
}
export function noticeboard(y, x, z, yaw, roof) {
  y.at(x, 0, z, yaw, () => {
    for (const s of [-1, 1]) y.strut([s * 0.8, -0.1, 0], [s * 0.78, 2.1, 0], 0.16, 0.16, oak);
    y.box(pale, 0, 0.85, 0, 1.55, 1.05, 0.08, { tile: surface.wood, cell: 0.9 });
    for (let k = 0; k < 6; k++) {
      const px = -0.52 + (k % 3) * 0.5,
        py = 1.08 + Math.floor(k / 3) * 0.46;
      y.sheet(
        (u, v) => [
          px + (u - 0.5) * 0.36 + 0.05 * (v - 0.5) * ((k % 3) - 1),
          py + (v - 0.4) * 0.4,
          0.06 + 0.05 * (1 - v) * (k % 2),
        ],
        [0xfff0c9, 0xf1d8a0, 0xfff7e2][k % 3],
        plain,
        { sub: [1, 2] },
      );
      y.part('gem', 0xd8362b, px, py + 0.19, 0.09, 0.05, 0.05, 0.05, 0, 0, 0, plain);
    }
    for (const s of [-1, 1])
      y.shingles(
        (u, v) => [(u - 0.5) * 2.2, 1.98 + 0.42 * v + 0.05 * (2 * u - 1) ** 2, s * 0.48 * (1 - v)],
        roof,
        { cols: 7, rows: 2, thick: 0.06, flip: s < 0 },
      );
  });
}
export function signpost(y, tints = [pale, 0x9b6a3d]) {
  y.strut([0, -0.2, 0], [0.06, 2.5, 0], 0.19, 0.19, oak);
  y.part('finial', oak, 0.06, 2.62, 0, 0.36, 0.3, 0.36, 0, 0.78, 0, surface.wood);
  [
    [2.12, 0.35],
    [1.68, -2.7],
    [1.25, 1.9],
  ].forEach(([h, a], k) =>
    y.at(
      0.04,
      h,
      0,
      a,
      () => {
        y.box(tints[k % 2], 0.5, -0.16, 0.12, 0.95, 0.31, 0.07, { tile: surface.wood, cell: 1.2 });
        y.sheet((u, v) => [0.97 + u * 0.24, (v - 0.5) * 0.31 * (1 - u), 0.155], tints[k % 2], surface.wood, {
          both: true,
        });
        y.box(0x553527, 0.45, -0.03, 0.158, 0.6, 0.045, 0.01, { tile: plain });
      },
      1,
      0,
      0.05 * (k - 1),
    ),
  );
  for (let k = 0; k < 5; k++)
    y.rock(0.36 * Math.cos(k * 1.3), 0.02, 0.36 * Math.sin(k * 1.3), 0.42, 0.34, 0.36, k, 0x88847b, true);
}
export function brazier(y, x, h, z, size = 1, tint) {
  y.at(
    x,
    h,
    z,
    0.3,
    () => {
      for (let k = 0; k < 3; k++) {
        const a = (k * tau) / 3;
        y.sweep(
          [
            [0.42 * Math.cos(a), 0, 0.42 * Math.sin(a), 0.04],
            [0.16 * Math.cos(a), 0.5, 0.16 * Math.sin(a), 0.035],
            [0.4 * Math.cos(a), 1.02, 0.4 * Math.sin(a), 0.03],
            [0.52 * Math.cos(a), 1.24, 0.52 * Math.sin(a), 0.012],
          ],
          iron,
          { tile: plain },
        );
      }
      y.drum(
        iron,
        0,
        0,
        [
          [0.66, 0.12],
          [0.76, 0.32],
          [1, 0.42],
          [1.05, 0.45],
          [1.04, 0.36],
          [0.9, 0],
        ],
        { sides: 9, across: 3, tile: plain, tone: () => 1.35 },
      );
      y.drum(
        brass,
        0,
        0,
        [
          [0.93, 0.43],
          [1.0, 0.45],
        ],
        { sides: 9, tile: plain },
      );
      for (let k = 0; k < 7; k++)
        y.part(
          'gem',
          tint ?? (k % 2 ? 0xff7a1e : 0xffc14a),
          0.22 * Math.cos(k * 0.9),
          1.0,
          0.22 * Math.sin(k * 0.9),
          0.24,
          0.2,
          0.24,
          0,
          k,
          0,
          glow,
        );
      y.fire(0, 0.92, 0, 0.5 * size, tint);
    },
    size,
  );
}
// A cut crystal whose facets catch different strengths of its own light.
export function crystal(y, x, h, z, tall, color, tilt = 0, yaw = 0, girth = 0.2) {
  y.at(
    x,
    h,
    z,
    yaw,
    () => {
      const facets = [0.42, 0.8, 1.1, 0.66, 0.5, 0.92];
      y.drum(
        color,
        0,
        0,
        [
          [0, girth * tall * 0.55],
          [tall * 0.32, girth * tall],
          [tall * 0.74, girth * tall * 0.82],
          [tall, 0.005],
        ],
        {
          sides: 6,
          across: 6,
          flat: true,
          tile: glow,
          tone: (u, v) => facets[Math.min(5, Math.floor(u * 5.999))] * (0.7 + 0.4 * v),
        },
      );
    },
    1,
    0,
    tilt,
  );
}
// A shard that hangs in the air, pointed at both ends.
export function floater(y, x, h, z, tall, color) {
  y.at(x, h, z, y.rand() * 6, () => {
    const facets = [0.42, 0.8, 1.1, 0.66, 0.5, 0.92];
    y.drum(
      color,
      0,
      0,
      [
        [-tall * 0.5, 0.005],
        [-tall * 0.05, tall * 0.22],
        [tall * 0.12, tall * 0.22],
        [tall * 0.5, 0.005],
      ],
      {
        sides: 6,
        across: 6,
        flat: true,
        tile: glow,
        tone: (u) => facets[Math.min(5, Math.floor(u * 5.999))],
      },
    );
  });
}
// Skulls grin towards +Z.
export function skull(y, x, h, z, size = 1, yaw = 0, horns = false) {
  y.at(
    x,
    h,
    z,
    yaw,
    () => {
      const bone = ink.bone;
      // One carved mass runs from a domed crown to a long muzzle, pinched beneath the cheekbones.
      const swell = [0.03, 0.17, 0.225, 0.235, 0.2, 0.13, 0.115, 0.105, 0.03];
      y.sheet(
        (u, v) => {
          const a = -u * tau,
            k = Math.min(7, Math.floor(v * 8)),
            f = v * 8 - k;
          const r = swell[k] + (swell[k + 1] - swell[k]) * f;
          return [r * Math.sin(a), 0.49 - 0.52 * v, r * 0.92 * Math.cos(a) + 0.12 * v * v - 0.03];
        },
        bone,
        surface.plaster,
        { across: 2, sub: [6, 8], flip: true, tone: (u, v) => 1.05 - 0.35 * v },
      );
      for (const s of [-1, 1]) {
        y.part('ball', 0x1c1016, s * 0.095, 0.27, 0.17, 0.12, 0.12, 0.1, 0, 0, s * 0.4, plain);
        y.sweep(
          [
            [s * 0.02, 0.29, 0.22, 0.022],
            [s * 0.1, 0.35, 0.2, 0.034],
            [s * 0.2, 0.36, 0.08, 0.02],
          ],
          bone,
          { sides: 6, tile: surface.plaster },
        );
        y.sweep(
          [
            [s * 0.21, 0.24, 0.06, 0.03],
            [s * 0.16, 0.18, 0.17, 0.03],
            [s * 0.08, 0.12, 0.2, 0.015],
          ],
          bone,
          { sides: 6, tile: surface.plaster },
        );
        y.part('gem', 0x1c1016, s * 0.035, 0.08, 0.19, 0.035, 0.1, 0.04, 0, 0, s * 0.3, plain);
        if (horns)
          y.sweep(
            [
              [s * 0.17, 0.4, 0, 0.075],
              [s * 0.42, 0.5, 0.02, 0.06],
              [s * 0.6, 0.72, 0.1, 0.035],
              [s * 0.56, 0.95, 0.2, 0.006],
            ],
            0xc9b48a,
            { sides: 7, tile: surface.bark },
          );
      }
      for (let k = 0; k < 6; k++)
        y.sweep(
          [
            [-0.075 + k * 0.03, 0.01, 0.17, 0.015],
            [-0.075 + k * 0.03, -0.07 - 0.03 * (k % 5 ? 0 : 1), 0.18, 0.004],
          ],
          0xfff4d8,
          { tile: plain },
        );
    },
    size,
  );
}
// A leaning rib or tusk, tapering to a point.
export function rib(y, x, z, yaw, tall, curl, color = ink.bone, thick = 0.16) {
  y.at(x, 0, z, yaw, () => {
    const path = [];
    for (let k = 0; k <= 7; k++) {
      const t = k / 7;
      path.push([
        0,
        tall * Math.sin(t * 1.75) - 0.2,
        curl * (1 - Math.cos(t * 1.9)) * 0.8,
        thick * (1.05 - t) + 0.012,
      ]);
    }
    y.sweep(path, color, { sides: 7, tile: plain, hint: [1, 0, 0] });
  });
}
export function bones(y, x, z, count = 6) {
  for (let k = 0; k < count; k++) {
    const a = y.rand() * tau,
      r = y.rand() * 0.9,
      l = 0.25 + y.rand() * 0.35,
      b = y.rand() * tau;
    const px = x + r * Math.cos(a),
      pz = z + r * Math.sin(a);
    y.sweep(
      [
        [px, 0.07, pz, 0.075],
        [px + l * 0.2 * Math.cos(b), 0.09, pz + l * 0.2 * Math.sin(b), 0.035],
        [px + l * 0.8 * Math.cos(b), 0.09, pz + l * 0.8 * Math.sin(b), 0.035],
        [px + l * Math.cos(b), 0.07, pz + l * Math.sin(b), 0.075],
      ],
      ink.bone,
      { sides: 5, tile: plain },
    );
  }
}
// Standing stone with a carved, glowing rune. Faces +Z.
export function menhir(y, x, z, tall, yaw = 0, rune, color = 0x8d8a92, tints) {
  y.at(x, 0, z, yaw, () => {
    y.box(color, 0, -0.3, 0, tall * 0.46, tall + 0.3, tall * 0.28, {
      tile: surface.rock,
      cell: 8,
      top: [tall * 0.28, tall * 0.18],
      bulge: 0.09,
    });
    y.leaves((u, v) => [(u - 0.5) * tall * 0.5, v * tall * 0.3, tall * 0.135], 14, {
      size: 0.18,
      tints,
      spread: 1.6,
    });
    if (rune) {
      const s = tall * 0.075,
        q = tall * 0.108;
      const line = (a, b, c, d) =>
        y.sweep(
          [
            [a * s, tall * 0.62 + b * s, q, 0.022],
            [c * s, tall * 0.62 + d * s, q, 0.022],
          ],
          rune,
          { tile: glow },
        );
      line(0, -2, 0, 2);
      line(0, 2, 1, 1);
      line(1, 1, 0, 0);
      line(0, 0, -1, 1);
      line(-1, -1, 0, -2);
    }
  });
}
