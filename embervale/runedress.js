// What else the dwarves wear: boots, hair and beard, shield and axe, and the clothes of the other callings.
import { folio, stuff } from './forge.js';
import { lit } from './garments.js';
import {
  lerp, swatches, grained, scatter, worn, pleats, wrinkles, drawnAt, gilded, lozenge, hoar, settle, tanned,
  inlay, forged, deepen, borders, plait, tint, brushed, coat, among,
} from './runemail.js';
import { armour } from './tables/armour.js';

const { sin, cos, PI, min, floor } = Math;
const { rich } = folio('dwarf');
// Across the cell a boot runs from heel to toe, and down it from one side over the top to the other. All of
// it is unwrapped from the painted boots: the leather around the heel, two lames and the round cap.
const boot = { shoe: [0.37, 0.485], band: [0.51, 0.645], cap: [0.66, 1] };
rich('rune-boot', 272, 160, (e) => {
  grained(e, 'leather', 'gold', 'bronze');
  e.wash('base', 0.4);
  const [shoe, band, cap] = [boot.shoe, boot.band, boot.cap].map(
    ([a, b]) => [272 * a, 0, 272 * (b - a), 160],
  );
  // The painted heel is seen from one side, so both sides wear it.
  const sides = ([low, half, top]) => [low, half, top, half, low];
  forged(e, sides([
    [[1609, 838], [1615, 838], [1622, 838]],
    [[1609, 824], [1614, 826], [1620, 828]],
    [[1612, 816], [1616, 818], [1620, 820]],
  ]), { to: [0, 0, 56, 160], even: 0.3 });
  forged(e, sides([
    [[1628, 838], [1638, 838], [1648, 836]],
    [[1626, 824], [1636, 818], [1648, 812]],
    [[1632, 808], [1644, 797], [1660, 784]],
  ]), { to: [54, 0, 47, 160], even: 0.3 });
  forged(e, [
    [[1420, 801], [1424, 805]], [[1432, 790], [1436, 795]], [[1447, 782], [1450, 789]],
    [[1463, 780], [1463, 789]], [[1480, 787], [1476, 794]], [[1493, 800], [1488, 805]],
    [[1501, 815], [1496, 819]],
  ], { to: shoe, gain: 0.92 });
  forged(e, [
    [[1396, 836], [1399, 842], [1404, 846]], [[1403, 817], [1404, 826], [1409, 832]],
    [[1420, 802], [1420, 812], [1422, 817]], [[1440, 795], [1440, 805], [1441, 810]],
    [[1460, 793], [1460, 804], [1460, 809]], [[1480, 796], [1480, 808], [1477, 814]],
    [[1498, 808], [1493, 820], [1489, 825]], [[1508, 827], [1502, 840], [1497, 842]],
  ], { to: band, us: [0, 0.62, 1] });
  forged(e, [
    [[1405, 844], [1409, 846], [1414, 847], [1420, 847]],
    [[1411, 830], [1416, 836], [1421, 842], [1427, 847]],
    [[1426, 816], [1430, 826], [1433, 837], [1437, 846]],
    [[1449, 812], [1449, 823], [1449, 835], [1449, 845]],
    [[1470, 816], [1467, 826], [1464, 837], [1462, 846]],
    [[1486, 829], [1482, 836], [1477, 842], [1472, 847]],
    [[1494, 845], [1489, 846], [1484, 847], [1479, 847]],
  ], { to: cap, even: 0.1 });
  deepen(e, 0.4, 1.15);
  // The crown of the cap catches the light above a ridge, and falls into shade in front of it.
  const front = 'M281 -9H262Q232 26 224 80Q232 134 262 169H281Z',
    ridge = 'M262 -9Q232 26 224 80Q232 134 262 169';
  e.soft(front, 0, { blur: 16, alpha: 0.2 });
  e.soft('M240 34Q224 58 224 80Q224 102 240 126', 1, { width: 8, blur: 12, alpha: 0.4 });
  e.line(ridge, 0.94, 1.6, 0.3);
  // What each lame stands over lies in its shade, and a seam closes the leather around the heel.
  for (const x of [shoe[0] - 2, band[0] - 2, cap[0]])
    e.soft(`M${x} -9V169`, 0, { width: 7, blur: 8, alpha: 0.85 });
  e.line('M50 -6V166', 0.05, 2.4, 0.8);
  e.stitches('M45 -6V166', 0.8);
  e.stitches('M56 -6V166', 0.8);
  e.line('M4 -6V166', 0.94, 2, 0.4);
  settle(e, { polish: 0.12 });
});
// A heavy sole of iron-bound leather, with a lit edge above.
rich('rune-sole', 224, 32, (e) => {
  forged(
    e,
    [[[1648, 851], [1690, 850], [1755, 847]], [[1650, 866], [1690, 868], [1755, 863]]],
    { even: 0.5 },
  );
  borders(e, [[[[-6, 5], [230, 5]], 10]], { drop: 0 });
  e.soft('M-6 13H230', 0, { width: 5, blur: 8, alpha: 0.8 });
  // Dark leather beneath, worn at the edge.
  e.fill('M-9 21H233V41H-9Z', { stops: [[0, 0.4], [0.5, 0.75], [1, 0.8]], y0: 21, y1: 32 });
  // Seams between the block of the toes, the waist and the heel.
  for (const x of [102, 128, 171]) {
    e.line(`M${x} -6V38`, 0.04, 3, 0.9);
    e.line(`M${x + 2.6} 2V38`, 0.95, 1.4, 0.6);
  }
  settle(e, { polish: 0 });
});
// What a boot shows when its wearer runs or falls: iron on the heel, bars and hobnails beneath the toes.
rich('rune-tread', 96, 160, (e) => {
  grained(e, 'leather', 'bronze');
  e.wash('base', 0.4);
  worn(e, 23);
  e.creases([[48, 66, 70, 6, 14], [48, 78, 60, -5, 12]]);
  borders(e, [
    [[[22, -8], [22, 26], [36, 42], [60, 42], [74, 26], [74, -8]].reverse(), 13, 'bronze'],
    ...[94, 114, 134].map((y) => [[[-8, y], [104, y]], 9, 'bronze']),
  ]);
  for (const x of [22, 48, 74]) for (const y of [104, 124]) e.rivet(x, y, 3);
  for (const [x, y] of [[22, 12], [74, 12], [48, 42], [48, 145]]) e.rivet(x, y, 3);
  settle(e, { polish: 0.2 });
});
rich('rune-hose', 112, 160, (e) => {
  grained(e, 'hide');
  e.wash('base', 0.62, 0.56, 0.52, 0.48);
  wrinkles(e, 112, 160, 9, 12);
  e.stitches('M56 -6V166', 0.7);
});
rich('rune-hand', 224, 144, (e) => {
  grained(e, 'skin', 'lining');
  e.wash('base', 0.6);
  // Drawn 240 by 160.
  drawnAt(e, 240, 160, () => {
    // Sinews run from the wrist to each finger.
    for (const x of [30, 58, 86, 114]) e.soft(`M${x} 64V101`, 1, { width: 5, blur: 9, alpha: 0.45 });
    for (const x of [16, 44, 72, 100, 128]) e.soft(`M${x} 78V101`, 0, { width: 4, blur: 7, alpha: 0.6 });
    // Dark bindings around the palm leave the knuckles bare.
    e.fill('M-9 -9H249V66H-9Z', { stops: [[0, 0.42], [1, 0.56]], y0: 0, y1: 66 }, 'accent');
    for (const y of [12, 30, 48, 64]) {
      e.line(`M-6 ${y}Q120 ${y + 6} 246 ${y}`, 0.04, 3, 0.8);
      e.line(`M-6 ${y + 3}Q120 ${y + 9} 246 ${y + 3}`, 0.9, 1.4, 0.5);
    }
    for (let i = 0; i < 5; i++) {
      const x = 48 * i;
      e.fill(
        `M${x} 101H${x + 48}V166H${x}Z`,
        { stops: [[0, 0.56], [0.4, 0.68], [1, 0.5]], y0: 101, y1: 160 },
      );
      // Creases over both joints, light upon the bones, and shade between one finger and the next.
      for (const y of [104, 126, 143]) {
        e.soft(`M${x + 8} ${y}H${x + 40}`, 0.05, { width: 2.6, blur: 4, alpha: 0.9 });
        e.line(`M${x + 12} ${y + 2.6}H${x + 36}`, 0.9, 1.2, 0.35);
      }
      for (const y of [115, 135]) e.soft(`M${x + 16} ${y}H${x + 32}`, 1, { width: 6, blur: 8, alpha: 0.6 });
      e.soft(`M${x} 100V166`, 0, { width: 5, blur: 7, alpha: 0.7 });
      // A broad nail.
      e.within([x + 24, 153], () => {
        e.line('M-7 -5Q0 -8 7 -5V7H-7Z', 0.12, 2.4, 0.8);
        e.fill('M-7 -5Q0 -8 7 -5V7H-7Z', 0.74);
      });
    }
  });
});
// Hair the colour of copper, and the parts of a beard that takes an hour to braid.
const coppers = ['64,22,8', '112,42,14', '160,72,30', '204,108,52', '236,156,88', '255,204,140'];
// Long hair, combed down the cell: furrows between the tresses, and on each of them single hairs in the
// light.
rich('rune-hair', 160, 224, (e) => {
  e.lay([[[1562, 262], [1586, 260], [1612, 264]], [[1566, 298], [1592, 300], [1616, 298]]], {
    dye: 'rust', trim: 0, even: 0.6,
  });
  brushed(e, stuff.rust, (c) => {
    const at = scatter(1),
      hair = (x, wide, color, alpha, seed) => {
        const sway = 10 * (at(seed) - 0.5),
          y0 = 250 * at(seed + 200) - 70,
          long = 90 + 130 * at(seed + 400);
        c.beginPath();
        c.moveTo(x, y0);
        c.bezierCurveTo(
          x + sway, y0 + long * 0.3, x + sway * 0.4 + wide, y0 + long * 0.7, x + sway * 0.6, y0 + long,
        );
        c.bezierCurveTo(
          x + sway * 0.4 - wide, y0 + long * 0.7, x + sway - wide * 1.5, y0 + long * 0.3, x, y0,
        );
        c.fillStyle = `rgba(${color},${alpha})`;
        c.fill();
      };
    for (let i = 0; i < 26; i++) hair(172 * at(i) - 6, 3 + 5 * at(i + 60), coppers[i % 2], 0.42, i + 90);
    for (let i = 0; i < 110; i++) {
      const color = coppers[2 + floor(3.99 * at(i + 300))];
      hair(172 * at(i + 130) - 6, 0.8 + 1.5 * at(i + 260), color, 0.5, i + 500);
    }
    for (let i = 0; i < 40; i++) hair(172 * at(i + 700) - 6, 1.1, coppers[0], 0.55, i + 900);
  });
});
const strands = { dye: 'rust', trim: 0, even: 0.2 };
rich('rune-beard', 128, 184, (e) =>
  e.lay(
    [
      [[1566, 266], [1585, 258], [1606, 264]],
      [[1558, 278], [1588, 278], [1616, 276]],
      [[1560, 294], [1591, 296], [1615, 291]],
      [[1566, 304], [1595, 309], [1617, 302]],
      [[1564, 322], [1600, 324], [1624, 319]],
      [[1576, 343], [1602, 345], [1621, 338]],
    ],
    { ...strands, vs: [0, 0.16, 0.38, 0.52, 0.74, 1] },
  ),
);
rich('rune-link', 96, 64, (e) =>
  e.lay(
    [
      [[1518, 311], [1527, 307], [1536, 314], [1545, 306], [1554, 304]],
      [[1515, 320], [1525, 319], [1536, 323], [1547, 318], [1556, 315]],
      [[1520, 333], [1528, 334], [1537, 334], [1547, 333], [1554, 330]],
    ],
    strands,
  ),
);
rich('rune-tassel', 96, 112, (e) =>
  e.lay(
    [
      [[1590, 381], [1605, 379], [1618, 382]],
      [[1580, 398], [1605, 398], [1629, 398]],
      [[1586, 414], [1606, 416], [1625, 414]],
      [[1600, 434], [1606, 438], [1611, 432]],
    ],
    strands,
  ),
);
// Half a moustache, root to tip, with its hairs drawn once more.
rich('rune-tache', 64, 176, (e) => {
  e.lay(
    [
      [[1584, 234], [1583, 241], [1582, 248]],
      [[1598, 234], [1596, 244], [1592, 254]],
      [[1612, 241], [1608, 252], [1604, 261]],
      [[1625, 250], [1622, 259], [1619, 267]],
      [[1637, 254], [1634, 259], [1631, 264]],
    ],
    strands,
  );
  brushed(e, stuff.rust, (c) => {
    const at = scatter(6);
    c.fillStyle = `rgba(${coppers[3]},0.36)`;
    c.fillRect(-9, -9, 90, 200);
    for (let i = 0; i < 34; i++) {
      const [x, y] = [66 * at(i) - 1, 150 * at(i + 50) - 30],
        bend = 14 * (at(i + 80) - 0.4);
      c.strokeStyle = `rgba(${coppers[i % 3 ? 3 + floor(2.9 * at(i + 20)) : 0]},0.5)`;
      c.lineWidth = i % 3 ? 1.2 : 1.8;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + bend, y + 30, x + bend * 0.7, y + 60 + 40 * at(i + 110));
      c.stroke();
    }
  });
});
const golden = { trim: () => 1, dye: 'gold', even: 0.1 };
rich('rune-ring', 112, 72, (e) =>
  e.lay(
    [
      [[1579, 354], [1590, 348], [1601, 346], [1612, 348], [1622, 355]],
      [[1582, 368], [1592, 363], [1603, 361], [1613, 363], [1622, 368]],
      [[1583, 382], [1593, 377], [1604, 376], [1614, 377], [1622, 382]],
    ],
    golden,
  ),
);
// A broad band with a raised rim, and runes cut into it on both sides of the stone.
rich('rune-circlet', 240, 36, (e) => {
  e.lay([[[1527, 207], [1546, 192], [1565, 186]], [[1532, 217], [1549, 204], [1567, 199]]], {
    ...golden, to: [0, 0, 120, 36], mirror: 120,
  });
  e.line('M-6 8.5H246M-6 27.5H246', 0.06, 2, 0.75);
  e.line('M-6 4H246M-6 31H246', 0.94, 3, 0.7);
  const cuts = [
    'M0 12V24M0 12L7 17L0 20',
    'M0 12L7 24M7 12L0 24',
    'M0 24V12L7 18V24',
    'M3 12V24M-2 15L3 12L8 15',
  ];
  e.halves(120, () => {
    for (let i = 0; i < 8; i++)
      e.within([22 + 13 * i, 0], () => {
        e.within([0.8, 1.2], () => e.line(cuts[i % 4], 0.96, 1.6, 0.6));
        e.line(cuts[i % 4], 0.03, 1.9, 0.85);
      });
  });
});
rich('rune-crest', 72, 88, (e) =>
  e.lay([[[1564, 175], [1596, 175]], [[1564, 206], [1596, 206]]], { ...golden, even: 0 }),
);
// The cloak: a broad hide that keeps its fur along both sides and the hem, with a band of knots.
rich('rune-cloak', 384, 288, (e) => {
  grained(e, 'leather', 'gold');
  e.wash('base', 0.72, 0.64, 0.58, 0.5);
  pleats(e, 384, 9, [-6, 170], 23);
  pleats(e, 384, 9, [224, 294], 23, 0.8);
  const band = [176, 226];
  e.soft(`M-6 ${band[0] - 6}H390`, 0, { width: 6, blur: 10, alpha: 0.8 });
  e.fill(`M-9 ${band[0]}H393V${band[1]}H-9Z`, { stops: [[0, 0.44], [1, 0.3]], y0: band[0], y1: band[1] });
  plait(e, [0, band[0] + 4, 384, 42]);
  borders(e, [[[[390, band[0]], [-6, band[0]]], 11], [[[-6, band[1]], [390, band[1]]], 11]]);
  // Fur hides its edges, and shades them.
  e.soft('M50 -6V240M334 -6V240M40 246H344', 0, { width: 14, blur: 18, alpha: 0.6 });
  e.fill('M-9 246H393V297H-9Z', 0.46);
  settle(e, { cloth: true });
  inlay(e, `M60 ${band[0] - 12}H324`, 2.6);
});
// The round shield: planks, two rings, four bands of knots and an amber in the middle.
rich('rune-shield', 200, 200, (e) => {
  grained(e, 'bronze', 'gold', 'lining');
  e.wash('base', 0.5, 0.44, 0.36);
  worn(e, 11);
  // Drawn 256 by 256.
  drawnAt(e, 256, 256, () => {
    const c = 128;
    const round = (r) => `M${c - r} ${c}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 -${2 * r} 0Z`;
    e.fill(round(58), { stops: [[0, 0.42], [1, 0.26]], y0: 70, y1: 186 }, 'accent');
    for (let i = 0; i < 8; i++)
      e.within([c, c, 1, 1, (i * PI) / 4 + PI / 8], () => {
        e.line('M0 -64V-116', 0.04, 3, 0.8);
        e.line('M2 -64V-116', 0.92, 1.6, 0.6);
      });
    for (let i = 0; i < 4; i++) {
      e.within([c, c, 1, 1, (i * PI) / 2 + PI / 4], () => {
        for (const y of [-104, -86, -68]) gilded(e, `M-12 ${y - 6}L0 ${y + 6}L12 ${y - 6}`, 6);
        gilded(e, 'M-19 -58V-116', 6);
        gilded(e, 'M19 -58V-116', 6);
      });
      e.within([c, c, 1, 1, (i * PI) / 2], () => lozenge(e, 0, -88, 15));
    }
    gilded(e, round(119), 14);
    gilded(e, round(58), 12);
    for (let i = 0; i < 16; i++) e.rivet(c + 119 * cos((i * PI) / 8), c + 119 * sin((i * PI) / 8), 3.4);
    settle(e);
    inlay(e, round(107), 3);
  });
});
// The blade of the axe, from the haft at the left to the edge at the right.
rich('rune-axe', 136, 192, (e) => {
  grained(e, 'bronze', 'gold');
  e.wash('base', 0.46, 0.42, 0.36);
  worn(e, 13);
  // Drawn 160 by 224.
  drawnAt(e, 160, 224, () => {
    e.within([88, 44, 1, 1, PI / 2], () => plait(e, [0, -34, 120, 68]));
    gilded(e, 'M-6 66L56 52L122 12Q146 60 150 112T120 208L62 172L-6 158', 13);
    settle(e);
    inlay(e, 'M-6 80L60 65L114 32Q133 70 137 112T113 187L66 159L-6 145', 3);
  });
});
// Its edge: ground steel, bright where it cuts, with runes along the bronze.
const crescent = [
  [0.26, 0.29], [0.31, 0.34], [0.4, 0.2], [0.435, 0], [0.41, -0.22], [0.3, -0.44], [0.25, -0.38],
  [0.32, -0.2],
  [0.34, 0], [0.32, 0.2],
];
rich('rune-edge', 64, 192, (e) => {
  const spot = ([x, y]) => [((x - 0.25) / 0.185) * 64, ((0.34 - y) / 0.78) * 192],
    way = (list) => 'M' + list.map((p) => spot(p).map((n) => n.toFixed(1)).join(' ')).join('L'),
    [cutting, back] = [crescent.slice(1, 6), [...crescent.slice(6), crescent[0]]];
  forged(
    e,
    [[[1536, 432], [1556, 424], [1577, 416]], [[1541, 442], [1560, 434], [1580, 425]]],
    { even: 0.9 },
  );
  e.stain('M-9 -9H73V201H-9Z', 'steel', { blur: 0, alpha: 0.7 });
  e.soft(way(back), 0, { width: 20, blur: 14, alpha: 0.7 });
  for (let i = 1; i < 14; i++) {
    const t = (i / 14) * 4,
      k = min(3, floor(t)),
      [a, b] = [back[k], back[k + 1]].map((p) => spot(p)),
      [x, y] = [0, 1].map((n) => lerp(a[n], b[n], t - k));
    gilded(
      e,
      i % 2 ? `M${x + 4} ${y - 4}L${x + 13} ${y}L${x + 4} ${y + 4}` : `M${x + 4} ${y}H${x + 14}`,
      2.4,
      { drop: 0 },
    );
  }
  gilded(e, way(back), 7, { drop: 0 });
  e.soft(way(cutting), 1, { width: 14, blur: 9, alpha: 0.75 });
  e.line(way(cutting), 1, 4, 0.95);
  settle(e);
});
// ——— Leather, robes and vestments of the same people ———
swatches.weave = ['base', 'hide', [1476, 335, 9, 38], { force: 0.08 }];
swatches.tan = ['base', 'leather', [1555, 705, 26, 40], { force: 0.25 }];
// Everything these people wear is hemmed with the same gold.
const sewn = { rest: armour.sewn, cloth: true };
// A gem in a stepped setting of gold, painted flat.
const setStone = (e, x, y, r) => {
  const kite = (k) => {
    const [w, h] = [r * k, r * 1.25 * k];
    return `M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`;
  };
  e.soft(kite(1), 0, { blur: 10, alpha: 0.8, dy: 3 });
  e.fill(kite(1), lit(0.96, 0.6, 0.3, y - r, y + r), 'trim');
  e.fill(kite(0.74), 0.06, 'trim');
  e.fill(kite(0.62), lit(0.5, 0.75, 1, y - r, y + r), 'trim');
  e.line(`M${x - r * 0.3} ${y - r * 0.2}L${x} ${y - r * 0.55}`, 1, 2, 0.9);
};
// A star of so many points, or a sun when they are many. `deep` is how far in the notches go.
const starry = (points, r, deep, turn = 0) =>
  Array.from({ length: points * 2 }, (_, i) => {
    const way = turn + (i * PI) / points - PI / 2,
      k = i % 2 ? r * deep : r;
    return `${i ? 'L' : 'M'}${k * cos(way)} ${k * sin(way)}`;
  }).join('') + 'Z';
const disk = (r) => `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
// Every point has a lit side and a dark one, as if it were folded out of gold.
const folded = (e, points, r, deep) => {
  e.soft(starry(points, r, deep), 0, { blur: 12, alpha: 0.8, dy: 3 });
  e.fill(starry(points, r, deep), 0.62, 'trim');
  for (let i = 0; i < points; i++) {
    const way = (2 * PI * i) / points - PI / 2,
      [tip, side] = [way, way + PI / points].map(
        (t, k) => [cos(t), sin(t)].map((n) => n * (k ? r * deep : r)),
      );
    e.fill(`M0 0L${tip.join(' ')}L${side.join(' ')}Z`, 0.34, 'trim');
  }
  e.line(starry(points, r, deep), 0.98, 1.6, 0.8, 'trim');
};
const emblems = {
  star(e, x, y, r) {
    e.within([x, y], () => {
      gilded(e, disk(r * 0.72), r * 0.09);
      e.within([0, 0, 1, 1, PI / 4], () => folded(e, 4, r * 0.66, 0.36));
      folded(e, 4, r, 0.3);
    });
    setStone(e, x, y, r * 0.24);
  },
  sun(e, x, y, r) {
    e.within([x, y], () => {
      e.within([0, 0, 1, 1, PI / 12], () => folded(e, 12, r * 0.86, 0.62));
      folded(e, 12, r, 0.56);
      e.fill(disk(r * 0.5), lit(0.86, 0.62, 0.36, -r * 0.5, r * 0.5), 'trim');
      gilded(e, disk(r * 0.5), r * 0.1);
    });
    setStone(e, x, y, r * 0.3);
  },
};
const tooled = (e) => {
  grained(e, 'tan', 'gold', 'lining');
  e.wash('base', 0.62, 0.56, 0.48, 0.42);
};
// The hunter's coat: panels of tooled leather, laced before the chest and buckled at the ribs.
rich('rune-coat', 512, 200, (e) => {
  tooled(e);
  // Drawn 512 by 224.
  drawnAt(e, 512, 224, () => {
    e.creases([[150, 60, 40, 10, 10], [146, 110, 46, -8, 10], [330, 80, 40, 9, 10], [324, 130, 46, -8, 10]]);
    e.halves(256, () => {
      e.slab('M34 -9H112Q124 60 104 128T96 233H34Z', lit(0.62, 0.5, 0.4, 0, 224));
      e.stitches('M104 -6Q114 60 95 126T86 230', 0.8);
      gilded(e, 'M112 -6Q124 60 104 128T96 230', 9);
      for (const y of [34, 78, 122, 166]) {
        e.line(`M-4 ${y}L30 ${y - 16}`, 0.04, 6, 0.9);
        e.line(`M-4 ${y - 1}L30 ${y - 17}`, 0.86, 3, 0.8, 'trim');
        e.rivet(34, y - 17, 5);
      }
      e.fill('M118 146H262V176H118Z', lit(0.5, 0.4, 0.3, 146, 176));
      for (const y of [146, 176]) e.line(`M118 ${y}H262`, 0.9, 2, 0.6);
      gilded(e, 'M138 140V182M168 140V182', 7);
    });
    e.halves(256, () => {
      e.within([73, -6, 1, 1, PI / 2], () => plait(e, [0, -19, 238, 38]));
      gilded(e, 'M50 -6V230M96 -6V230', 6);
    });
    e.back(() => {
      e.slab('M-9 14H86L108 60L96 176L-9 200Z', lit(0.6, 0.48, 0.38, 14, 200));
      gilded(e, 'M-6 16H86L107 60L95 174L-6 197', 9);
      e.stitches('M-6 30H78L94 64L84 160L-6 182', 0.8);
    });
    for (const x of [0, 512]) e.within([x, 32, 1, 1, PI / 2], () => plait(e, [0, -40, 146, 80]));
    e.back(() => gilded(e, 'M46 24V186', 6));
    settle(e, tanned);
    e.halves(256, () => inlay(e, 'M42 -6V230', 2.4));
  });
});
rich('rune-flap', 192, 144, (e) => {
  tooled(e);
  e.wash('base', 0.36, 0.6, 0.54, 0.46);
  e.creases([[60, 30, 90, 8, 12], [90, 84, 80, -8, 12]]);
  e.stitches('M42 -6V98H198', 0.8);
  plait(e, [56, 24, 136, 56]);
  borders(e, [[[[15, -14], [15, 126], [206, 126]], 28]]);
  for (const [x, y] of [[15, 127], [72, 127], [132, 127], [15, 66]]) e.rivet(x, y, 3.8);
  settle(e, tanned);
  inlay(e, 'M32 -6V109H198', 2.8);
});
rich('rune-apron', 128, 288, (e) => {
  tooled(e);
  // Drawn 144 by 320.
  drawnAt(e, 144, 320, () => {
    e.folds([[24, 0, 320, 6, 20, 0.6], [112, 0, 320, -6, 20, 0.6]]);
    e.stitches('M22 -6V262L72 300L122 262V-6', 0.8);
    gilded(e, 'M8 -6V270L72 314L136 270V-6', 12);
    e.within([72, 0, 1, 1, PI / 2], () => plait(e, [0, -30, 232, 60]));
    gilded(e, 'M36 240H108', 8);
    lozenge(e, 72, 266, 15);
    settle(e, tanned);
    inlay(e, 'M29 -6V257L72 291L115 257V-6', 2.4);
  });
});
rich('rune-wrap', 288, 144, (e) => {
  tooled(e);
  // Drawn 320 by 176.
  drawnAt(e, 320, 176, () => {
    for (const y of [36, 72, 108, 140]) {
      e.soft(`M-6 ${y + 6}H326`, 0, { width: 6, blur: 8, alpha: 0.8 });
      e.line(`M-6 ${y - 8}H326`, 0.86, 2, 0.6);
    }
    e.slab('M104 22H216V154H104Z', lit(0.66, 0.54, 0.42, 22, 154));
    e.within([160, 26, 1, 1, PI / 2], () => plait(e, [0, -30, 124, 60]));
    gilded(e, 'M112 24V152M208 24V152', 9);
    gilded(e, 'M-6 10H326M-6 166H326', 13);
    for (const x of [60, 260]) for (const y of [54, 90, 124]) e.rivet(x, y, 4.5);
    settle(e, tanned);
    inlay(e, 'M-6 22H326M-6 154H326', 2.4);
  });
});
// A whole pelt, worn as a cloak: dark along the spine and pale around its edge.
rich('rune-hide', 256, 224, (e) =>
  brushed(e, hoar, (c) => {
    c.fillStyle = tint('shade', 1);
    c.fillRect(-9, -9, 280, 250);
    coat(c, 256, 224, 640, 46, 5.5, (x) => (x - 128) * 0.12, (t, dice) =>
      among(t > 0.86 ? ['cream', 'warm', 'gold'] : ['shade', 'grey', 'grey', 'cream', 'warm'])(t, dice));
    const g = c.createRadialGradient(128, 60, 10, 128, 60, 130);
    g.addColorStop(0, tint('deep', 0.5));
    g.addColorStop(1, tint('deep', 0));
    c.fillStyle = g;
    c.fillRect(-9, -9, 280, 250);
  }),
);
// Robes: the cloth and its lining take their colours from the calling, the gold and the knots are the same.
const broidered = (e) => {
  grained(e, 'weave', 'gold');
  e.wash('base', 0.7, 0.6, 0.52, 0.46);
};
rich('rune-robe', 448, 200, (e) => {
  broidered(e);
  // Drawn 448 by 224.
  drawnAt(e, 448, 224, () => {
    pleats(e, 448, 14, [40, 230], 5, 0.8);
    e.halves(224, () => {
      // A broad stole over both shoulders, crossed before the chest.
      e.slab('M150 -9L30 224H-9V112L62 -9Z', lit(0.72, 0.56, 0.42, 0, 224), 'accent');
      gilded(e, 'M150 -6L36 224', 10);
      gilded(e, 'M66 -6L-6 114', 9);
      e.within([107, -8, 1, 1, PI - 1.105], () => plait(e, [0, -18, 172, 36]));
      gilded(e, 'M10 139L47 158', 8);
      lozenge(e, 0, 160, 12);
    });
    e.back(() => {
      e.slab('M-9 -9H92L70 70L-9 150Z', lit(0.72, 0.56, 0.42, 0, 150), 'accent');
      gilded(e, 'M96 -6L72 72L-6 152', 10);
    });
    for (const x of [0, 448]) emblems.star(e, x, 56, 44);
    gilded(e, 'M-6 214H454', 10);
    settle(e, sewn);
    e.halves(224, () => inlay(e, 'M163 -6L48 224', 2.4));
  });
});
rich('rune-gown', 512, 288, (e) => {
  broidered(e);
  // Drawn 512 by 320.
  drawnAt(e, 512, 320, () => {
    const at = scatter(4);
    pleats(e, 512, 15, [-6, 236], 7);
    e.soft('M-6 -2H518', 0, { width: 20, blur: 24, alpha: 0.6 });
    // Small stitched stars thicken toward the hem.
    for (let i = 0; i < 16; i++) {
      const [x, y] = [32 * (i + 0.2 + 0.6 * at(i + 30)), 60 + 150 * at(i + 60) ** 0.6],
        star = starry(4, 8 + 6 * at(i + 80), 0.32);
      e.within([x, y], () => {
        e.line(star, 0.16, 3, 0.7);
        e.fill(star, 0.7, 'trim');
        e.line('M0 -6V6M-6 0H6', 0.98, 1.2, 0.8);
      });
    }
    e.fill('M-9 236H521V329H-9Z', { stops: [[0, 0.6], [1, 0.36]], y0: 236, y1: 320 }, 'accent');
    plait(e, [0, 246, 512, 50]);
    borders(e, [[[[518, 238], [-6, 238]], 11], [[[-6, 309], [518, 309]], 20]]);
    settle(e, sewn);
    inlay(e, 'M-6 226H518', 2.8);
  });
});
rich('rune-bell', 240, 112, (e) => {
  broidered(e);
  // Drawn 256 by 160.
  drawnAt(e, 256, 160, () => {
    pleats(e, 256, 8, [-6, 100], 21);
    e.fill('M-9 98H265V169H-9Z', { stops: [[0, 0.6], [1, 0.4]], y0: 98, y1: 160 }, 'accent');
    plait(e, [0, 106, 256, 38]);
    borders(e, [[[[262, 98], [-6, 98]], 11], [[[-6, 151], [262, 151]], 13]]);
    settle(e, sewn);
    inlay(e, 'M-6 86H262', 2.8);
  });
});
// The long panel before a robe, and the plate over its shoulders, with the star of the mages or the sun of
// the clerics.
for (const [name, motif] of Object.entries(emblems)) {
  rich('rune-stole-' + name, 128, 320, (e) => {
    broidered(e);
    // Drawn 144 by 384.
    drawnAt(e, 144, 384, () => {
      e.folds([[30, 0, 384, 6, 18, 0.6], [114, 0, 384, -6, 18, 0.6]]);
      motif(e, 72, 74, 46);
      e.within([72, 132, 1, 1, PI / 2], () => plait(e, [0, -29, 140, 58]));
      gilded(e, 'M10 132H134M10 272H134', 8);
      e.within([72, 312], () => folded(e, name === 'sun' ? 12 : 4, 28, name === 'sun' ? 0.6 : 0.3));
      for (const x of [30, 114]) lozenge(e, x, 100, 7);
      borders(e, [[[[8, -14], [8, 336], [72, 376], [136, 336], [136, -14]], 14]]);
      settle(e, sewn);
      inlay(e, 'M20 -6V329L72 361L124 329V-6', 2.6);
    });
  });
  // Half a guard, from its edge to its middle, where the emblem stands.
  rich('rune-guard-' + name, 176, 144, (e) => {
    const metal = name === 'sun';
    grained(e, metal ? 'bronze' : 'weave', 'gold');
    e.wash('base', ...(metal ? [0.5, 0.46, 0.36] : [0.66, 0.54, 0.42]));
    if (metal) worn(e, 41);
    // Drawn 192 by 160.
    drawnAt(e, 192, 160, () => {
      plait(e, [36, 66, 80, 46]);
      gilded(e, 'M36 63H119V115H36', 5);
      motif(e, 192, 70, 62);
      borders(e, [[[[14, -14], [14, 143], [206, 143]], 28]]);
      for (const [x, y] of [[14, 144], [74, 144], [14, 84]]) e.rivet(x, y, 4);
      settle(e, metal ? {} : sewn);
      inlay(e, 'M31 -6V125H198', 2.8);
    });
  });
}

export { boot, crescent };
