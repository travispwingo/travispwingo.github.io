// A picture for every ability, in the order in which the four classes learn them.
import { painting } from '../gallery.js';
import { pigments } from '../tables/pigments.js';
import {
  cell, ground, forge, line, orb, turned, burst, ring, arrow, shield, heart, boot, flame, drop, paw, rock,
  sword, hare, stars, lionHead,
} from './brush.js';

export const arts = {
  // Warrior
  strike: (c) => cell(c, 0),
  charge(c) {
    ground(c, 'fire', 0);
    for (const [y, w] of [
      [22, 5],
      [46, 8],
      [70, 6],
      [86, 3],
    ])
      line(c, `M${56 + w} ${y}L99 ${y - 5}`, pigments.charge[0], w, pigments.charge[1]);
    lionHead(c, 4, 4, 0.6);
  },
  rend(c) {
    ground(c, 'blood', 3);
    for (const [x, s] of [
      [2, 0.86],
      [24, 1],
      [46, 0.86],
    ])
      turned(c, 27 + x, 50, 0.42, s, () =>
        forge(c, 'M50 0C62 30 60 68 46 100C44 66 42 32 50 0Z', 'blood', { glow: pigments.rend[0], strokes: 20 }),
      );
    stars(c, [[70, 18, 12]], pigments.rend[1]);
  },
  wind(c) {
    ground(c, 'life', 1);
    forge(c, heart, 'blood', { glow: pigments.wind[0] });
    line(c, 'M4 66C24 40 36 84 52 56C64 36 76 62 97 34', pigments.wind[1], 5, pigments.wind[2]);
    stars(
      c,
      [
        [80, 20, 13],
        [18, 24, 9],
      ],
      pigments.wind[3],
    );
  },
  thunder(c) {
    cell(c, 7, [0.1, 0.1, 0.8], { tint: pigments.thunder[0] });
    for (const [r, w] of [
      [40, 3],
      [27, 5],
    ])
      line(
        c,
        `M${50 - r} 78a${r} ${r * 0.32} 0 1 0 ${r * 2} 0a${r} ${r * 0.32} 0 1 0 ${-r * 2} 0Z`,
        pigments.thunder[1],
        w,
        pigments.thunder[2],
      );
    forge(c, 'M58 2L30 46L48 46L36 82L74 34L54 36L72 2Z', 'light', { glow: pigments.thunder[3] });
  },
  bash(c) {
    cell(c, 4, [0.12, 0.1, 0.8]);
    forge(c, burst(68, 30, 32, 12, 8, 0.2), 'light', { glow: pigments.bash[0] });
  },
  wall(c) {
    ground(c, 'ward', 2);
    shield(c, 'blue', 'steel');
    c.save();
    c.clip(new Path2D('M50 17C60 23 70 26 80 25C80 54 68 74 50 85C32 74 20 54 20 25C30 26 40 23 50 17Z'));
    const m = painting('materials'),
      u = m.naturalWidth / 3;
    c.drawImage(m, u * 1.14, u * 2.06, u * 0.72, u * 0.82, 17, 14, 66, 74);
    c.restore();
    stars(c, [[24, 20, 13]], pigments.wall[0]);
  },
  execute(c) {
    ground(c, 'blood', 0);
    turned(c, 50, 52, 0.7, 1.02, () => {
      forge(c, 'M46 6L54 6L55 98L45 98Z', 'wood');
      forge(c, 'M54 14C74 4 90 12 94 30C92 50 76 58 54 48Z', 'steel');
      forge(c, 'M46 14C26 4 10 12 6 30C8 50 24 58 46 48Z', 'steel');
      forge(c, 'M42 22L58 22L58 40L42 40Z', 'gold');
    });
    line(c, 'M22 60C18 70 20 78 18 88M34 74L33 84', pigments.execute[0], 5, pigments.execute[1]);
  },
  sunder(c) {
    ground(c, 'steel', 2);
    turned(c, 46, 54, -0.12, 0.94, () => {
      forge(c, 'M50 6C62 14 76 17 90 16C92 54 76 82 50 96L56 70L40 58L58 44L44 28Z', 'gold');
      forge(c, 'M40 8C30 14 22 17 10 16C8 54 24 82 42 92L46 72L30 58L48 44L34 28Z', 'iron');
    });
    line(c, 'M48 2L36 30L54 45L34 60L52 74L42 98', pigments.sunder[0], 4, pigments.sunder[1]);
    turned(c, 72, 30, 0.9, 0.62, () => sword(c, 'steel', pigments.sunder[2]));
    stars(c, [[52, 44, 15], [34, 62, 9]], pigments.sunder[2]);
  },
  round(c) {
    ground(c, 'blood', 0);
    for (const [r, w, tone] of [[42, 13, pigments.round[0]], [42, 8, pigments.round[1]], [40, 3, pigments.round[2]]])
      line(c, `M${50 - r * 0.94} 62a${r} ${r * 0.8} 0 1 1 ${r * 1.5} 22`, tone, w, pigments.round[3]);
    turned(c, 74, 74, 2.25, 0.72, () => sword(c));
    forge(c, 'M42 40C54 34 60 44 56 54C52 64 40 62 40 52Z', 'light', { glow: pigments.round[4], strokes: 10 });
  },
  colours(c) {
    ground(c, 'fire', 0);
    orb(c, 56, 40, 58, pigments.colours[0], pigments.colours[1]);
    forge(c, 'M22 2L29 2L31 98L21 98Z', 'wood');
    forge(c, 'M29 10C48 2 62 22 94 10C88 28 90 40 96 58C72 70 54 52 29 64Z', 'blood', { glow: pigments.colours[2] });
    line(c, 'M31 58C54 48 72 64 92 54', pigments.colours[3], 4);
    c.save();
    c.beginPath();
    c.rect(30, 6, 66, 58);
    c.clip();
    lionHead(c, 42, 14, 0.27);
    c.restore();
    forge(c, burst(25, 6, 9, 4, 4), 'gold');
  },
  skysteel(c) {
    cell(c, 7, [0.1, 0.1, 0.8], { tint: pigments.skysteel[0] });
    line(c, 'M2 14L26 30L20 40L46 54', pigments.skysteel[1], 6, pigments.skysteel[2]);
    line(c, 'M4 40L22 48L18 58L38 66', pigments.skysteel[3], 3.5, pigments.skysteel[2]);
    turned(c, 62, 60, 2.2, 0.94, () => {
      forge(c, 'M50 0L62 26L56 30L56 92L44 92L44 30L38 26Z', 'steel', { glow: pigments.skysteel[4] });
      forge(c, 'M40 40L60 40L60 48L40 48Z', 'gold', { strokes: 8 });
    });
    stars(c, [[84, 84, 18]], pigments.skysteel[3]);
  },
  oath(c) {
    ground(c, 'ward', 2);
    orb(c, 50, 52, 54, pigments.oath[0], pigments.oath[1]);
    shield(c, 'blue', 'gold');
    turned(c, 50, 54, 0, 0.5, () => forge(c, flame, 'ember', { glow: pigments.oath[2], line: 3 }));
    line(c, 'M14 90C30 98 70 98 86 90', pigments.oath[3], 5, pigments.oath[4]);
  },
  // Hunter
  aimed: (c) => cell(c, 1),
  sting(c) {
    ground(c, 'venom', 1);
    turned(c, 50, 48, 0.72, 0.98, () => arrow(c, 'venom', pigments.sting[0]));
    for (const [x, y, s] of [
      [22, 70, 0.2],
      [38, 86, 0.15],
      [14, 46, 0.13],
    ])
      turned(c, x, y, 0, s, () => forge(c, drop, 'venom', { glow: pigments.sting[0], line: 6 }));
  },
  mend(c) {
    ground(c, 'life', 1);
    turned(c, 50, 50, -0.6, 1, () => {
      forge(c, 'M6 32L94 32L94 68L6 68Z', 'cream');
      line(c, 'M20 32L34 68M66 32L80 68', pigments.mend[0], 3);
      forge(c, 'M43 36L57 36L57 43L64 43L64 57L57 57L57 64L43 64L43 57L36 57L36 43L43 43Z', 'blood', {
        strokes: 16,
      });
    });
    turned(c, 24, 24, -0.6, 0.42, () =>
      forge(c, 'M50 2C84 22 80 78 50 98C20 78 16 22 50 2Z', 'leaf', { line: 4 }),
    );
  },
  daze(c) {
    ground(c, 'arrow', 0);
    forge(c, boot, 'leather');
    turned(c, 48, 46, 2.3, 0.94, () => arrow(c));
  },
  multi(c) {
    ground(c, 'arrow', 1);
    for (const [x, a] of [
      [24, -0.36],
      [76, 0.36],
      [50, 0],
    ])
      turned(c, x, 52, a, 0.94, () => arrow(c, 'gold', pigments.multi[0]));
  },
  trap(c) {
    ground(c, 'frost', 2);
    line(c, 'M8 62a42 22 0 1 0 84 0a42 22 0 1 0 -84 0', pigments.trap[0], 5, pigments.trap[1]);
    forge(
      c,
      'M8 60C8 34 28 20 50 20C72 20 92 34 92 60L82 60L74 42L68 58L58 36L50 56L42 36L32 58L26 42L18 60Z',
      'ice',
      { glow: pigments.trap[2] },
    );
    forge(
      c,
      'M8 64L18 64L26 80L34 66L44 86L50 68L56 86L66 66L74 80L82 64L92 64C92 84 72 94 50 94C28 94 8 84 8 64Z',
      'steel',
    );
  },
  leap(c) {
    ground(c, 'wind', 2);
    for (const [x, y] of [
      [6, 84],
      [12, 68],
      [2, 52],
    ])
      line(c, `M${x} ${y}C24 ${y + 6} 34 ${y - 2} 52 ${y - 8}`, pigments.leap[0], 4, pigments.leap[1]);
    turned(c, 60, 44, -0.35, 0.86, () => forge(c, boot, 'leather'));
    forge(c, 'M24 44C10 30 10 16 14 6C22 16 34 16 44 26C46 34 40 44 24 44Z', 'cream');
  },
  rapid(c) {
    cell(c, 1, [0, 0, 1], { tint: pigments.rapid[0] });
    for (const y of [26, 42, 74]) line(c, `M2 ${y + 14}L58 ${y}`, pigments.rapid[1], 3, pigments.rapid[2]);
  },
  flight(c) {
    ground(c, 'arrow', 0);
    for (const [y, w] of [[36, 3], [50, 6], [64, 3]]) line(c, `M2 ${y + 26}L46 ${y}`, pigments.flight[0], w, pigments.flight[1]);
    turned(c, 56, 44, 1.05, 1.04, () => arrow(c, 'gold', pigments.flight[2]));
    line(c, ring(78, 30, 13), pigments.flight[3], 3, pigments.flight[4]);
  },
  whistle(c) {
    ground(c, 'nature', 1);
    turned(c, 34, 66, -0.12, 0.76, () => paw(c, 'leather'));
    turned(c, 72, 34, 0.24, 0.6, () => paw(c, 'gold'));
    for (const r of [15, 24, 33]) line(c, `M${64 - r} 84a${r} ${r} 0 0 1 ${r} ${-r}`, pigments.whistle[0], 3, pigments.whistle[1]);
  },
  rain(c) {
    ground(c, 'storm', 0);
    orb(c, 50, 8, 60, pigments.rain[0], pigments.rain[1]);
    for (const [x, y, s] of [[20, 26, 0.6], [80, 22, 0.56], [36, 62, 0.66], [66, 58, 0.72], [90, 74, 0.5], [10, 78, 0.46]])
      turned(c, x, y, 3.34, s, () => arrow(c, 'iron', pigments.rain[2]));
  },
  quarry(c) {
    ground(c, 'blood', 1);
    turned(c, 52, 54, 0, 0.72, () => forge(c, hare, 'leather', { glow: pigments.quarry[0] }));
    for (const [r, w, tone] of [[41, 10, pigments.quarry[1]], [41, 5, pigments.quarry[2]], [26, 2.5, pigments.quarry[3]]])
      line(c, ring(50, 50, r), tone, w, pigments.quarry[4]);
    for (const a of [0, 1, 2, 3])
      turned(c, 50, 50, a * Math.PI / 2, 1, () => line(c, 'M50 0L50 20', pigments.quarry[5], 5, pigments.quarry[6]));
  },
  thunderstring(c) {
    cell(c, 1, undefined, { tint: pigments.thunderstring[0] });
    line(c, 'M96 4L70 26L80 32L52 50L62 56L36 70', pigments.thunderstring[1], 11);
    line(c, 'M96 4L70 26L80 32L52 50L62 56L36 70', pigments.thunderstring[2], 6, pigments.thunderstring[3]);
    stars(c, [[36, 70, 22], [80, 32, 9]], pigments.thunderstring[4]);
  },
  // Mage
  firebolt: (c) => cell(c, 5),
  blast(c) {
    cell(c, 5, [0.05, 0.35, 0.55], { flip: true });
    forge(c, burst(50, 52, 46, 20, 9, 0.2), 'ember', { glow: pigments.blast[0] });
    orb(c, 50, 52, 30, pigments.blast[1]);
  },
  nova(c) {
    ground(c, 'frost', 2);
    line(c, ring(50, 50, 42), pigments.nova[0], 5, pigments.nova[1]);
    for (let i = 0; i < 3; i++)
      turned(c, 50, 50, (i * Math.PI) / 3, 1, () =>
        forge(
          c,
          'M50 4L56 20L66 16L58 30L55 50L58 70L66 84L56 80L50 96L44 80L34 84L42 70L45 50L42 30L34 16L44 20Z',
          'ice',
          { glow: pigments.nova[2], strokes: 20 },
        ),
      );
    orb(c, 50, 50, 18, pigments.nova[3]);
  },
  barrier(c) {
    ground(c, 'arcane', 2);
    orb(c, 50, 50, 50, pigments.barrier[0], pigments.barrier[1]);
    line(c, ring(50, 50, 39), pigments.barrier[2], 3.5, pigments.barrier[3]);
    line(c, 'M20 38C26 22 40 15 54 15', pigments.barrier[4], 5, pigments.barrier[5]);
    forge(c, burst(50, 52, 24, 9, 5), 'light', { glow: pigments.barrier[6] });
  },
  blink(c) {
    cell(c, 7, [0.05, 0.05, 0.9], { tint: pigments.blink[0], angle: 0.6 });
    for (const [x, a] of [
      [22, 0.25],
      [40, 0.5],
      [62, 1],
    ]) {
      c.globalAlpha = a;
      turned(c, x, 52, 0.12, 0.84, () =>
        forge(
          c,
          'M50 4C60 4 64 14 60 24L74 40L68 58L62 54L66 96L52 96L50 70L44 96L32 96L36 54L30 58L26 40L40 24C36 14 40 4 50 4Z',
          a === 1 ? 'violet' : 'shadow',
          { glow: pigments.blink[1] },
        ),
      );
    }
    c.globalAlpha = 1;
  },
  counter(c) {
    cell(c, 7, [0.1, 0.1, 0.8], { tint: pigments.counter[0] });
    line(c, ring(50, 50, 34), pigments.counter[1], 13);
    line(c, ring(50, 50, 34), pigments.counter[2], 7, pigments.counter[3]);
    line(c, 'M25 25L75 75', pigments.counter[1], 15);
    line(c, 'M25 25L75 75', pigments.counter[4], 8, pigments.counter[5]);
  },
  starfall(c) {
    ground(c, 'arcane', 2);
    for (const [x, y, r] of [
      [26, 34, 15],
      [70, 26, 11],
      [58, 66, 24],
      [18, 78, 9],
    ]) {
      line(c, `M${x} ${y}L${x + r * 1.7} ${y - r * 2.2}`, pigments.starfall[0], r * 0.7, pigments.starfall[1]);
      forge(c, burst(x, y, r, r * 0.42, 5, 0.3), 'light', { glow: pigments.starfall[2], line: 1.6, strokes: 16 });
    }
  },
  hex(c) {
    ground(c, 'arcane', 0);
    orb(c, 52, 56, 48, pigments.hex[0], pigments.hex[1]);
    forge(c, hare, 'cream', { glow: pigments.hex[2] });
    c.fillStyle = pigments.hex[3];
    c.fill(new Path2D(ring(74, 56, 2.6)));
    stars(
      c,
      [
        [20, 24, 12],
        [86, 82, 9],
      ],
      pigments.hex[4],
    );
  },
  lance(c) {
    ground(c, 'frost', 2);
    for (const y of [22, 40, 72]) line(c, `M4 ${y + 20}L54 ${y - 8}`, pigments.lance[0], 3, pigments.lance[1]);
    turned(c, 54, 48, 0.98, 1.12, () => {
      forge(c, 'M50 -6L62 34L56 62L60 98L50 90L40 98L44 62L38 34Z', 'ice', { glow: pigments.lance[2] });
      line(c, 'M50 6L50 86', pigments.lance[3], 2.4);
    });
    stars(c, [[88, 20, 16]], pigments.lance[4]);
  },
  surge(c) {
    ground(c, 'arcane', 0);
    orb(c, 50, 50, 56, pigments.surge[0], pigments.surge[1]);
    for (const a of [0, 2.09, 4.19])
      turned(c, 50, 50, a, 1, () => line(c, 'M50 50C70 44 78 26 62 6', pigments.surge[2], 6, pigments.surge[3]));
    forge(c, burst(50, 50, 26, 10, 5, 0.2), 'light', { glow: pigments.surge[4] });
  },
  creep(c) {
    ground(c, 'fire', 0);
    for (const [x, y, s] of [[18, 58, 0.5], [82, 56, 0.52], [36, 50, 0.72], [64, 48, 0.8]])
      turned(c, x, y, 0, s, () => forge(c, flame, 'ember', { glow: pigments.creep[0], line: 3 }));
    line(c, 'M-2 88C18 76 34 96 52 84C70 74 84 94 102 82', pigments.creep[1], 7, pigments.creep[2]);
  },
  moonlight(c) {
    ground(c, 'arcane', 2);
    orb(c, 50, 30, 46, pigments.moonlight[0], pigments.moonlight[1]);
    forge(c, 'M58 4C40 10 34 32 48 46C56 54 70 54 78 46C60 48 48 28 58 4Z', 'light', { glow: pigments.moonlight[2] });
    forge(c, 'M18 54L82 54C80 74 68 82 56 84L56 90L70 96L30 96L44 90L44 84C32 82 20 74 18 54Z', 'steel');
    line(c, 'M22 56L78 56', pigments.moonlight[3], 6, pigments.moonlight[4]);
    stars(c, [[22, 22, 10], [84, 26, 8]], pigments.moonlight[5]);
  },
  comet(c) {
    cell(c, 7, [0.05, 0.05, 0.9], { tint: pigments.comet[0], angle: 0.5 });
    for (const [w, tone] of [[26, pigments.comet[1]], [17, pigments.comet[2]], [8, pigments.comet[3]]])
      line(c, 'M98 0C82 24 66 40 42 60', tone, w, pigments.comet[4]);
    turned(c, 34, 66, 0.4, 0.62, () => rock(c, 'ember', pigments.comet[5]));
    orb(c, 34, 66, 40, pigments.comet[6], pigments.comet[7]);
  },
  // Cleric
  sunray: (c) => cell(c, 3),
  restore: (c) => cell(c, 6, undefined, { tint: pigments.restore[0] }),
  word(c) {
    ground(c, 'light', 0);
    forge(c, 'M16 14L78 8L88 84L24 94Z', 'cream');
    line(c, 'M52 22L52 80M52 24L32 44M52 24L72 42M34 62L52 50L70 60', pigments.word[0], 10);
    line(c, 'M52 22L52 80M52 24L32 44M52 24L72 42M34 62L52 50L70 60', pigments.word[1], 5, pigments.word[2]);
  },
  ward(c) {
    ground(c, 'light', 2);
    shield(c, 'cream', 'gold');
    forge(c, burst(50, 50, 26, 13, 8), 'light', { glow: pigments.ward[0] });
  },
  renew(c) {
    ground(c, 'life', 1);
    line(c, 'M12 88C6 40 40 8 84 14C96 50 60 88 22 78', pigments.renew[0], 5, pigments.renew[1]);
    turned(c, 54, 50, 0.7, 0.86, () => {
      forge(c, 'M50 2C84 22 84 74 50 98C16 74 16 22 50 2Z', 'leaf', { glow: pigments.renew[2] });
      line(c, 'M50 12L50 94M50 40L66 28M50 40L34 28M50 62L68 48M50 62L32 48', pigments.renew[3], 2.5);
    });
  },
  hammer(c) {
    ground(c, 'light', 0);
    orb(c, 58, 34, 50, pigments.hammer[0], pigments.hammer[1]);
    turned(c, 50, 54, 0.62, 1, () => {
      forge(c, 'M46 36L54 36L55 98L45 98Z', 'wood');
      forge(c, 'M16 8L84 8L90 24L84 42L16 42L10 24Z', 'gold');
      forge(c, 'M34 4L66 4L66 46L34 46Z', 'steel');
      forge(c, burst(50, 25, 13, 6, 6), 'light', { glow: pigments.hammer[2] });
    });
  },
  bless(c) {
    ground(c, 'light', 3);
    orb(c, 50, 58, 60, pigments.bless[0], pigments.bless[1]);
    forge(c, burst(50, 62, 56, 25, 12), 'light', { glow: pigments.bless[2] });
    forge(c, ring(50, 62, 23), 'gold');
    forge(c, 'M-4 68C24 56 40 74 58 66C76 58 88 70 104 64L104 104L-4 104Z', 'leaf');
  },
  hallow(c) {
    ground(c, 'light', 2);
    for (const [x, w, h] of [
      [24, 12, 70],
      [50, 20, 90],
      [76, 12, 70],
    ]) {
      const g = c.createLinearGradient(0, 84 - h, 0, 84);
      g.addColorStop(0, pigments.hallow[0]);
      g.addColorStop(1, pigments.hallow[1]);
      c.fillStyle = g;
      c.fillRect(x - w / 2, 84 - h, w, h);
    }
    for (const r of [44, 28])
      line(
        c,
        `M${50 - r} 78a${r} ${r * 0.36} 0 1 0 ${r * 2} 0a${r} ${r * 0.36} 0 1 0 ${-r * 2} 0Z`,
        pigments.hallow[2],
        4,
        pigments.hallow[3],
      );
    stars(
      c,
      [
        [50, 30, 18],
        [24, 48, 9],
        [78, 44, 9],
      ],
      pigments.hallow[4],
    );
  },
  answer(c) {
    ground(c, 'light', 0);
    line(c, 'M50 -4L50 62', pigments.answer[0], 24);
    line(c, 'M50 -4L50 62', pigments.answer[1], 17, pigments.answer[2]);
    line(c, 'M50 -4L50 62', pigments.answer[3], 7, pigments.answer[4]);
    forge(c, burst(50, 68, 34, 13, 8), 'light', { glow: pigments.answer[5] });
    turned(c, 50, 68, 0, 0.24, () => forge(c, heart, 'blood', { line: 5, strokes: 10 }));
  },
  choir(c) {
    ground(c, 'light', 2);
    orb(c, 50, 90, 70, pigments.choir[0], pigments.choir[1]);
    for (const [x, y, s] of [[24, 62, 0.62], [76, 62, 0.62], [50, 52, 0.84]])
      turned(c, x, y, 0, s, () => {
        forge(c, 'M50 34C66 36 78 60 80 98L20 98C22 60 34 36 50 34Z', 'cream', { line: 3 });
        forge(c, ring(50, 24, 14), 'gold', { glow: pigments.choir[2], line: 3 });
      });
    for (const r of [44, 34]) line(c, `M${50 - r} 34a${r} ${r * 0.7} 0 0 1 ${r * 2} 0`, pigments.choir[3], 3, pigments.choir[4]);
  },
  wings(c) {
    ground(c, 'light', 3);
    orb(c, 50, 46, 56, pigments.wings[0], pigments.wings[1]);
    for (const side of [1, -1]) {
      c.save();
      c.translate(50, 0);
      c.scale(side, 1);
      forge(c, 'M2 34C14 10 34 4 50 8C48 18 46 22 40 26C46 28 46 32 38 40C44 44 40 50 32 54C34 60 28 66 20 68C20 78 10 82 2 88Z', 'cream', { glow: pigments.wings[2] });
      line(c, 'M4 40C16 28 28 18 44 12M4 52C16 44 24 38 34 34M4 64C12 58 20 54 27 50', pigments.wings[3], 2.4);
      c.restore();
    }
    forge(c, burst(50, 46, 15, 6, 4), 'gold', { glow: pigments.wings[4] });
  },
  noon(c) {
    ground(c, 'light', 1);
    forge(c, burst(50, 24, 40, 20, 12), 'light', { glow: pigments.noon[0] });
    forge(c, ring(50, 24, 15), 'gold');
    for (const [x, w] of [[26, 7], [50, 13], [74, 7]]) line(c, `M${50 + (x - 50) * 0.7} 40L${x} 88`, pigments.noon[1], w, pigments.noon[2]);
    line(c, 'M8 88a42 9 0 1 0 84 0a42 9 0 1 0 -84 0', pigments.noon[3], 4, pigments.noon[4]);
  },
  seconddawn(c) {
    ground(c, 'fire', 3);
    orb(c, 50, 70, 74, pigments.seconddawn[0], pigments.seconddawn[1]);
    forge(c, burst(50, 72, 60, 28, 14), 'light', { glow: pigments.seconddawn[2] });
    forge(c, ring(50, 72, 24), 'gold');
    forge(c, 'M-4 74C20 68 36 78 54 74C74 68 90 76 104 72L104 104L-4 104Z', 'blue');
    turned(c, 50, 34, 0, 0.46, () => forge(c, heart, 'blood', { glow: pigments.seconddawn[3], line: 4 }));
  },
};
