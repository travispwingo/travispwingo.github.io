import { Easel, run } from './brushwork.js';
import { canvasOf } from './gallery.js';
import { faces } from './faces.js';
import { shelve } from './pages.js';

// Light cells that everybody shares: bare arms, hands, hair, hide and the surfaces that tile. Sizes are in
// pixels. An arm unrolls with its front at a quarter, the outer side at the middle and the inner seam at both
// ends, and y runs from the shoulder (0) over the elbow (0.5) to the wrist (1).
const make = (name, w, h, paint) => shelve('common', name, [w, h], () => new Easel(w, h).show(paint));
export const lit = (top, middle, bottom, y0, y1) => ({
  stops: [
    [0, top],
    [0.45, middle],
    [1, bottom],
  ],
  y0,
  y1,
});

// ——— Arms ———
const arm = (name, paint) => make('arm-' + name, 144, 304, paint);
const armMuscle = (e, k = 1) => {
  e.soft('M34 92m-13 0a13 34 0 1 0 26 0a13 34 0 1 0 -26 0', 1, { blur: 18, alpha: 0.45 * k });
  e.soft('M72 34m-26 0a26 26 0 1 0 52 0a26 26 0 1 0 -52 0', 1, { blur: 24, alpha: 0.5 * k });
  e.soft(
    run([
      [22, 56],
      [50, 70],
      [72, 78],
      [100, 66],
      [124, 54],
    ]),
    0,
    { width: 5, blur: 12, alpha: 0.75 * k },
  );
  e.soft(
    run([
      [58, 74],
      [60, 110],
      [52, 146],
    ]),
    0,
    { width: 5, blur: 10, alpha: 0.6 * k },
  );
  e.soft('M100 96m-14 0a14 32 0 1 0 28 0a14 32 0 1 0 -28 0', 1, { blur: 18, alpha: 0.34 * k });
  e.soft(
    run([
      [10, 146],
      [40, 156],
      [72, 150],
      [110, 158],
      [136, 148],
    ]),
    0,
    { width: 4, blur: 10, alpha: 0.5 * k },
  );
  e.soft('M56 196m-14 0a14 34 0 1 0 28 0a14 34 0 1 0 -28 0', 1, { blur: 18, alpha: 0.4 * k });
  e.soft(
    run([
      [78, 166],
      [84, 210],
      [76, 276],
    ]),
    0,
    { width: 4, blur: 10, alpha: 0.5 * k },
  );
};
arm('bare', (e) => {
  e.wash('base', 0.62, 0.52, 0.46, 0.42);
  armMuscle(e, 1.6);
});
// ——— Hands and gloves ———
// A hand unrolls with its back in the middle and the palm at both ends, from the wrist down to the knuckles.
// Below it lie four fingers and the thumb, each from the back of the finger at the left to its pad at the
// right.
const palmOf = (name, paint) =>
  make(name, 240, 176, (e) => {
    e.wash('base', 0.66, 0.6, 0.54);
    const knuckles = [70, 103, 137, 169];
    // Both edges of the cell are the palm, in shadow.
    for (const x of [0, 240]) e.soft(`M${x} -6V104`, 0, { width: 60, blur: 26, alpha: 0.6 });
    // Tendons fan out from the wrist with hollows between them.
    knuckles.forEach((x, i) => {
      const from = 108 + i * 8;
      e.soft(`M${from} 2Q${(from + x) / 2} 44 ${x} 80`, 1, { width: 7, blur: 9, alpha: 0.6 });
      if (i < 3) {
        const gap = (x + knuckles[i + 1]) / 2;
        e.soft(`M${from + 4} 14Q${(from + 4 + gap) / 2} 50 ${gap} 104`, 0, { width: 6, blur: 8, alpha: 0.8 });
        e.soft(`M${gap} 78V108`, 0, { width: 7, blur: 5, alpha: 0.95 });
      }
    });
    e.soft('M46 104Q120 92 194 104', 0, { width: 6, blur: 7, alpha: 0.6 });
    for (const x of knuckles)
      e.soft(`M${x} 84m-9 0a9 8 0 1 0 18 0a9 8 0 1 0 -18 0`, 1, { blur: 9, alpha: 0.85 });
    paint(e, knuckles);
    for (let i = 0; i < 5; i++)
      e.within([i * 48, 108], () => {
        e.fill('M0 0H48V72H0Z', lit(0.7, 0.62, 0.56, 0, 68));
        // Lit along the back, dark where it meets its neighbour, then the soft pad.
        e.soft('M5 -6V78', 1, { width: 9, blur: 8, alpha: 0.55 });
        e.soft('M27 -6V78', 0, { width: 14, blur: 9, alpha: 0.95 });
        for (const [y, r] of [
          [4, 9],
          [32, 7],
          [53, 5],
        ]) {
          e.soft(`M0 ${y}m-${r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 -${2 * r} 0`, 1, {
            blur: 7,
            alpha: 0.75,
          });
          e.soft(`M-4 ${y + r + 3}H20`, 0, { width: 3, blur: 5, alpha: 0.7 });
        }
      });
  });
palmOf('hand', (e) => {
  e.soft('M70 20Q120 8 170 20', 0, { width: 5, blur: 9, alpha: 0.5 });
});
palmOf('glove', (e, knuckles) => {
  // A strap around the wrist and a studded guard across the knuckles.
  e.soft('M-6 18H246', 0, { width: 17, blur: 8, alpha: 0.8 });
  e.line('M-6 14H246', 0.5, 13, 1, 'accent');
  e.line('M-6 9H246', 0.9, 2, 0.8);
  e.stitches('M88 30V74M152 30V74', 0.8);
  for (const x of knuckles) e.rivet(x, 85, 6);
});

// ——— Hammered plate ———
// Four lengths of forged border side by side, each held by a rivet. y runs from the outer edge to the seam.
make('brim', 512, 48, (e) => {
  e.wash('trim', 0.3, 0.86, 0.6, 0.52, 0.44, 0.34, 0.1);
  for (let i = 0; i < 4; i++)
    e.within([i * 128, 0], () => {
      const lean = [5, -7, 9, -4][i];
      // Broad hammer marks, a crack at each joint and a nick or two along the lit edge.
      e.soft(`M${34 + lean} 8L${26 - lean} 44`, 1, { width: 15, blur: 9, alpha: 0.3 });
      e.soft(`M${98 - lean} 10L${104 + lean} 44`, 0, { width: 14, blur: 9, alpha: 0.38 });
      e.soft('M-2 4V46', 0, { width: 3, blur: 4, alpha: 0.75 });
      e.line(`M${20 + lean * 2} 9l7 5l5 -5`, 0.1, 2.4, 0.7);
      e.line(`M${86 + lean} 40l-6 -6l-7 5`, 0.12, 2, 0.55);
      e.line(`M${84 + lean} 42l-6 -6`, 0.95, 1.2, 0.6);
      e.rivet(64, 26, 6.5);
    });
  e.line('M-6 10H118M134 9H262M286 10H420M432 9H520', 0.98, 1.8, 0.75);
  e.line('M-6 45H520', 0.02, 4, 0.8);
});
make('leaf', 96, 192, (e) => {
  e.wash('base', 0.44, 0.7, 0.86);
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const y = 26 + i * 27;
      e.soft(`M48 ${y}Q${48 + s * 26} ${y + 8} ${48 + s * 48} ${y + 34}`, 0, {
        width: 3,
        blur: 6,
        alpha: 0.6,
      });
      e.soft(`M48 ${y - 7}Q${48 + s * 26} ${y + 1} ${48 + s * 48} ${y + 27}`, 1, {
        width: 4,
        blur: 7,
        alpha: 0.45,
      });
    }
  e.soft('M52 0V192', 0, { width: 6, blur: 7, alpha: 0.8 });
  e.band('M48 -6V190', 5, { drop: 0 });
});

// ——— Belts, tabards, skirts and cloaks ———
make('leather', 128, 128, (e) => {
  e.wash('base', 0.72, 0.56, 0.4);
  e.scumble(101, 18, 40, 0.14);
});
// The hollow of an ear, dark inside its bright rim. Both edges are the rim.
make('ear', 96, 96, (e) => {
  e.wash('base', 0.5, 0.56, 0.62);
  e.soft('M48 -6V80', 0, { width: 34, blur: 22, alpha: 0.6 });
  for (const x of [6, 90]) e.soft(`M${x} -6V102`, 1, { width: 12, blur: 12, alpha: 0.6 });
});
make('horn', 64, 192, (e) => {
  e.wash('base', 0.3, 0.62, 0.86, 0.8, 0.5, 0.16);
  // Growth rings near the root, long grain above them and a charred tip.
  for (let y = 10; y < 96; y += 14) {
    e.soft(`M-6 ${y}Q32 ${y + 9} 70 ${y - 2}`, 0, { width: 3.4, blur: 4, alpha: 0.75 * (1 - y / 120) });
    e.soft(`M-6 ${y + 6}Q32 ${y + 15} 70 ${y + 4}`, 1, { width: 3, blur: 4, alpha: 0.5 * (1 - y / 120) });
  }
  for (const [x, a] of [
    [10, 0.5],
    [30, 0.35],
    [48, 0.5],
  ])
    e.soft(`M${x} 30Q${x + 5} 100 ${x - 2} 176`, 0, { width: 2.4, blur: 4, alpha: a });
  e.soft('M20 0V150', 1, { width: 9, blur: 12, alpha: 0.45 });
});
const tufts = (name, w, h, size, seed) =>
  make(name, w, h, (e) => {
    e.wash('base', 0.4, 0.4);
    const wave = (n) => {
      const s = Math.sin(n * 91.7 + seed) * 43758.5;
      return s - Math.floor(s);
    };
    const list = Array.from({ length: Math.round((w * h * 2.6) / (size * size)) }, (_, i) => i).map((i) => [
      w * wave(i),
      (h + size) * wave(i * 3.3) - size * 0.6,
      wave(i * 5.9),
    ]);
    list.sort((a, b) => b[1] - a[1]);
    for (const [x, y, r] of list) {
      const s = size * (0.8 + 0.5 * r),
        lean = (r - 0.5) * s * 0.5;
      const mid = y + s * 0.6,
        tip = `${x + lean} ${y + s * 1.25}`;
      const d =
        `M${x - s * 0.26} ${y}Q${x - s * 0.34} ${mid} ${tip}` +
        `Q${x + s * 0.36} ${mid} ${x + s * 0.26} ${y}Z`;
      e.soft(d, 0, { blur: 7, alpha: 0.55, dy: 3 });
      e.fill(d, {
        stops: [
          [0, 0.4],
          [0.5, 0.56 + 0.12 * r],
          [1, 0.94],
        ],
        y0: y,
        y1: y + s * 1.2,
      });
      e.line(`M${x} ${y + s * 0.3}Q${x} ${y + s * 0.8} ${x + lean} ${y + s * 1.15}`, 0.98, 1.4, 0.45);
    }
  });
tufts('fur', 224, 224, 38, 3);
// Four combed locks side by side, each gathered to a point: dark at the root and bleached at the tip.
make('tuft', 256, 96, (e) => {
  e.wash('base', 0.2, 0.42, 0.62, 0.82, 0.96);
  for (let i = 0; i < 4; i++)
    e.within([32 + i * 64, 0], () => {
      const lean = [5, -6, 3, -4][i];
      for (const x of [-32, 32]) e.soft(`M${x} -6V66`, 0, { width: 9, blur: 9, alpha: 0.85 });
      // Strands draw together toward the tip, and one side of the lock catches the sun.
      for (const x of [-24, -15, -6, 4, 13, 23]) {
        const to = x * 0.16 + lean * 0.4;
        e.line(`M${x} -6Q${x + lean * 0.5} 46 ${to} 100`, 0.08, 1.8, 0.42);
        const lip = `M${x + 3} 4Q${x + 3 + lean * 0.5} 48 ${to + 1.5} 100`;
        e.soft(lip, 1, { width: 2.6, blur: 3, alpha: 0.5 });
      }
      e.soft(`M-9 14Q-10 48 ${lean * 0.4 - 1} 92`, 1, { width: 6, blur: 9, alpha: 0.45 });
      e.soft(`M19 20Q17 54 ${lean * 0.4 + 3} 92`, 0, { width: 6, blur: 8, alpha: 0.5 });
    });
});

// Thick painted locks that run from root to tip, each with one shadowed and one shining side.
make('hair', 256, 256, (e) => {
  e.wash('base', 0.44, 0.54, 0.6);
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * 256,
      sway = 9 * Math.sin(i * 2.7);
    const at = (o) => `M${x + o} -6C${x + o + sway} 80 ${x + o - sway} 170 ${x + o + sway * 0.6} 262`;
    e.soft(at(0), 0, { width: 6, blur: 9, alpha: 0.9 });
    e.soft(at(11), 1, { width: 7, blur: 9, alpha: 0.6 });
    e.line(at(0), 0.04, 2, 0.5);
    e.line(at(13), 1, 1.6, 0.45);
    e.line(at(19), 0.16, 1.4, 0.4);
    e.line(at(8), 0.9, 1.2, 0.3);
  }
  // Two soft bands of shine cross every lock.
  e.soft('M-20 62Q128 40 276 62', 1, { width: 14, blur: 26, alpha: 0.42 });
  e.soft('M-20 172Q128 150 276 172', 1, { width: 8, blur: 22, alpha: 0.24 });
});

// ——— Metals and stone that tile over any shape ———
// Age, laid over everything: soft clouds of dirt and polish with a few chips. Middle grey changes nothing.
make('wear', 192, 192, (e) => {
  e.wash('base', 0.5, 0.5);
  e.scumble(17, 34, 90, 0.34);
  e.scumble(29, 40, 40, 0.26);
  for (const [x, y, r] of [
    [38, 52, 1],
    [122, 30, 0.7],
    [84, 118, 1.2],
    [158, 146, 0.8],
    [26, 162, 0.7],
  ]) {
    e.line(`M${x} ${y}l${9 * r} ${5 * r}l${3 * r} ${11 * r}`, 0.08, 3.2 * r, 0.8);
    e.line(`M${x + 2} ${y + 3}l${7 * r} ${4 * r}l${3 * r} ${9 * r}`, 0.95, 1.6 * r, 0.7);
  }
});
const burnish = (name, seed) =>
  make(name, 128, 192, (e) => {
    e.wash('base', 0.82, 0.58, 0.4, 0.56, 0.34);
    e.scumble(seed, 16, 60, 0.09);
    e.soft('M40 -6L30 200', 1, { width: 14, blur: 20, alpha: 0.45 });
    e.soft('M100 -6L92 200', 0, { width: 14, blur: 24, alpha: 0.35 });
  });
burnish('gilt', 121);
burnish('forge', 131);
// The face of a single castle block, so every carved stone reads as one piece.
make('stone', 240, 104, (e) => {
  e.wash('base', 0.6, 0.5);
  const c = e.light;
  c.filter = 'grayscale(1) contrast(1.15) brightness(1.5)';
  c.drawImage(canvasOf('materials', [0.79, 0.067, 0.117, 0.043], 246, 110), -3, -3);
});
for (const [name, { size, draw }] of Object.entries(faces)) shelve('common', name, size, draw);
