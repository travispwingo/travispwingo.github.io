// Every picture in the interface: equipment, goods, talents and auras, with the abilities from works/arts.js.
// Each is painted once on a small canvas. Backdrops and many subjects are cropped from the game's own
// paintings; the rest are silhouettes built up with brush strokes, a light from the top left and a dark outline.
import { painting } from './gallery.js';
import { abilities, schools } from './abilities.js';
import { gear, stepOf } from './items.js';
import { washes } from './tables/pigments.js';
import { gems, late } from './tables/wares.js';
import { arts } from './works/arts.js';
import {
  begin, brushed, SIZE, cell, ground, forge, line, orb, turned, burst, ring, detail, arrow, shield,
  heart, boot, flame, drop, paw, book, flower, rock, cloak, sword, stars,
} from './works/brush.js';

const hex = (n) => '#' + n.toString(16).padStart(6, '0');
export const schoolColor = (school) => hex(schools[school] ?? 0xffd36b);

// ——— The catalogue ———
const flask = (tint) => (c) => cell(c, 10, undefined, { tint });
const chart = {
  ...arts,
  // Consumables and materials
  attack: (c) => {
    ground(c, 'steel', 0);
    turned(c, 50, 50, 0.78, 1, () => sword(c));
    turned(c, 50, 50, -0.78, 1, () => sword(c));
  },
  potion: flask(),
  mana: flask('#2a6cff'),
  fury: flask('#ff7a10'),
  stone: (c) => cell(c, 10, undefined, { tint: '#9a7a58', blend: 'color' }),
  swift: flask('#39d43a'),
  bread(c) {
    ground(c, 'hearth', 0);
    forge(c, 'M10 60C8 36 34 22 58 24C82 26 96 42 92 62C90 76 74 82 50 82C26 82 12 78 10 60Z', 'crust');
    for (const x of [28, 46, 64]) line(c, `M${x} 36C${x + 8} 42 ${x + 8} 52 ${x + 2} 60`, '#fff0c4', 5);
  },
  feast(c) {
    ground(c, 'hearth', 3);
    forge(c, 'M4 74C4 64 96 64 96 74C96 90 70 94 50 94C30 94 4 90 4 74Z', 'steel');
    turned(c, 52, 44, 0.5, 0.92, () => {
      forge(c, 'M44 62L56 62L58 92C66 94 62 104 54 100C48 106 38 102 42 92Z', 'bone');
      forge(c, 'M50 0C78 2 88 30 74 54C66 68 58 70 50 70C42 70 34 68 26 54C12 30 22 2 50 0Z', 'crust');
    });
    turned(c, 22, 66, -0.5, 0.36, () =>
      forge(c, 'M50 2C84 22 80 78 50 98C20 78 16 22 50 2Z', 'leaf', { line: 4 }),
    );
  },
  fish: (c) => cell(c, 9),
  coin: (c) => cell(c, 15),
  hide(c) {
    ground(c, 'hearth', 0);
    forge(
      c,
      'M38 6L62 6L66 22L92 16L88 34L76 42L78 62L94 78L78 88L62 78L50 96L38 78L22 88L6 78L22 62L24 42L12 34L8 16L34 22Z',
      'leather',
      { strokes: 90, tilt: 1.4 },
    );
  },
  cloth(c) {
    ground(c, 'gear', 2);
    forge(c, 'M10 30L72 12L92 30L92 70L34 92L10 74Z', 'blue');
    line(c, 'M10 46L34 62L92 42M10 60L34 77L92 57M34 92L34 46', '#081240aa', 3);
    forge(c, 'M10 30L72 12L92 30L34 48Z', 'blue');
    line(c, 'M44 20L64 38L64 81', '#f6c354', 5);
  },
  meat(c) {
    ground(c, 'hearth', 3);
    forge(c, 'M14 34C24 8 72 6 88 30C98 50 80 62 70 76C60 94 28 96 16 76C8 62 8 48 14 34Z', 'cream');
    forge(c, 'M22 38C30 18 68 16 80 34C86 48 72 56 62 70C54 84 34 86 25 72C18 60 18 48 22 38Z', 'meat');
    forge(c, ring(42, 46, 10), 'bone');
  },
  essence(c) {
    ground(c, 'shadow', 2);
    orb(c, 50, 52, 50, '#4a8aff', '#c8f0ff');
    forge(
      c,
      'M50 6C62 24 86 38 78 64C72 84 58 94 46 92C28 90 16 74 24 54C30 42 44 42 42 26C46 28 50 18 50 6Z',
      'ice',
      { glow: '#8ad0ff' },
    );
    orb(c, 50, 62, 20, '#ffffff');
    stars(
      c,
      [
        [20, 26, 10],
        [82, 24, 8],
      ],
      '#a0d8ff',
    );
  },
  // States and character stats
  stun(c) {
    ground(c, 'light', 0);
    for (const [x, y, r] of [
      [28, 38, 22],
      [70, 28, 17],
      [62, 70, 24],
    ])
      forge(c, burst(x, y, r, r * 0.42, 5, 0.2), 'light', { glow: '#ffd050', line: 1.8 });
  },
  root(c) {
    ground(c, 'nature', 1);
    for (const d of [
      'M8 98C20 60 60 76 40 44C28 24 56 20 60 4',
      'M92 98C84 64 48 84 66 50C76 34 90 34 88 12',
      'M44 98C52 80 30 70 22 48C18 34 28 26 20 8',
    ]) {
      line(c, d, '#170d08', 15);
      line(c, d, '#7a4c26', 10);
      line(c, d, '#c08a4a', 3);
    }
  },
  slow(c) {
    ground(c, 'frost', 2);
    forge(c, boot, 'ice', { glow: '#58c8ff' });
    line(c, 'M4 94L96 94', '#eafcff', 6, '#4fc8ff');
  },
  rage(c) {
    ground(c, 'blood', 0);
    forge(c, flame, 'ember', { glow: '#ff5a20' });
    forge(
      c,
      'M28 58L46 66L44 74L30 70ZM72 58L54 66L56 74L70 70ZM34 82L42 78L50 82L58 78L66 82L58 90L42 90Z',
      'shadow',
      { line: 1, strokes: 12 },
    );
  },
  food: (c) => chart.bread(c),
  fed: (c) => chart.feast(c),
  crit(c) {
    ground(c, 'blood', 0);
    line(c, ring(50, 50, 38), '#1a0508', 11);
    line(c, ring(50, 50, 38), '#f6c354', 6);
    line(c, ring(50, 50, 21), '#f6c354', 4);
    turned(c, 56, 44, 0.78, 0.94, () => arrow(c, 'steel', '#ffb060'));
  },
  haste(c) {
    ground(c, 'wind', 2);
    forge(
      c,
      'M24 8L76 8L76 18C74 36 58 42 56 50C58 58 74 64 76 82L76 92L24 92L24 82C26 64 42 58 44 50C42 42 26 36 24 18Z',
      'ice',
    );
    forge(c, 'M32 84C36 70 50 74 50 58C50 74 64 70 68 84Z', 'gold', { glow: '#ffd050' });
    for (const y of [5, 87]) forge(c, `M18 ${y}L82 ${y}L82 ${y + 8}L18 ${y + 8}Z`, 'gold');
  },
  power(c) {
    ground(c, 'fire', 0);
    orb(c, 50, 30, 46, '#ff7a20', '#ffe0a0');
    sword(c, 'steel', '#ffb050');
  },
  armor: (c) => cell(c, 4),
  health(c) {
    ground(c, 'blood', 3);
    forge(c, heart, 'blood', { glow: '#ff5a4a' });
    line(c, 'M24 34C26 26 34 24 38 26', '#fff', 5);
  },
  mind(c) {
    ground(c, 'frost', 2);
    forge(c, drop, 'blue', { glow: '#5aa0ff' });
    line(c, 'M34 66C34 76 40 84 48 86', '#e8f4ff', 5);
  },
  speed: (c) => chart.leap(c),
  paw(c) {
    ground(c, 'nature', 1);
    paw(c, 'leather');
  },
  spirit(c) {
    ground(c, 'arcane', 2);
    orb(c, 50, 54, 50, '#4a9aff', '#c8f0ff');
    paw(c, 'ice');
  },
  // Trades and windows
  pick(c) {
    ground(c, 'gear', 0);
    turned(c, 50, 52, 0.7, 1, () => {
      forge(c, 'M46 14L54 14L56 98L44 98Z', 'wood');
      forge(c, 'M4 38C20 8 80 8 96 38C78 26 62 24 50 24C38 24 22 26 4 38Z', 'steel');
      forge(c, 'M42 10L58 10L58 28L42 28Z', 'gold');
    });
  },
  anvil(c) {
    ground(c, 'fire', 0);
    orb(c, 54, 40, 42, '#ff7a20', '#ffd080');
    forge(
      c,
      'M4 40L30 36L30 34L92 34L92 48C78 50 68 56 66 66L74 80L80 90L26 90L32 80L40 66C38 56 20 56 4 40Z',
      'iron',
    );
    turned(c, 62, 22, 1.15, 0.54, () => {
      forge(c, 'M45 36L55 36L55 98L45 98Z', 'wood', { line: 4 });
      forge(c, 'M20 6L80 6L80 40L20 40Z', 'steel', { line: 4 });
    });
    stars(
      c,
      [
        [36, 24, 11],
        [22, 14, 6],
      ],
      '#ffb040',
    );
  },
  mortar(c) {
    ground(c, 'nature', 1);
    turned(c, 68, 30, 0.6, 0.72, () => forge(c, 'M42 0L58 0L62 84C62 100 38 100 38 84Z', 'wood'));
    turned(c, 34, 32, -0.5, 0.46, () =>
      forge(c, 'M50 2C84 22 80 78 50 98C20 78 16 22 50 2Z', 'leaf', { line: 4 }),
    );
    forge(c, 'M8 46L92 46C90 74 76 82 66 84L70 95L30 95L34 84C24 82 10 74 8 46Z', 'stone');
    forge(c, 'M6 42L94 42L94 52L6 52Z', 'gold');
  },
  book(c) {
    ground(c, 'gear', 2);
    book(c, 'violet', '#d9a0ff');
  },
  tree(c) {
    ground(c, 'ward', 2);
    line(c, 'M50 88L50 58M50 58L24 40M50 58L76 40M50 58L50 22', '#1b0d05', 9);
    line(c, 'M50 88L50 58M50 58L24 40M50 58L76 40M50 58L50 22', '#f6c354', 4.5, '#ffb030');
    for (const [x, y, r, k] of [
      [50, 86, 11, 'ember'],
      [50, 56, 10, 'gold'],
      [22, 36, 13, 'leaf'],
      [78, 36, 13, 'violet'],
      [50, 18, 14, 'ice'],
    ])
      forge(c, `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`, k, { glow: '#ffe0a0' });
  },
  scroll: (c) => cell(c, 13),
  bag: (c) => cell(c, 12),
  plate: (c) => cell(c, 14),
  banner(c) {
    ground(c, 'ward', 2);
    for (const [x, y, k, s] of [
      [26, 46, 'leaf', 0.8],
      [76, 46, 'blood', 0.8],
      [50, 54, 'blue', 1],
    ])
      turned(c, x, y, 0, s, () => {
        forge(c, 'M24 8L76 8L76 78L50 94L24 78Z', k);
        forge(c, 'M18 4L82 4L82 13L18 13Z', 'gold', { strokes: 12 });
        forge(c, burst(50, 44, 17, 7, 4), 'gold');
      });
  },
  map(c) {
    ground(c, 'hearth', 0);
    forge(c, 'M6 22L34 12L64 22L94 12L94 80L64 90L34 80L6 90Z', 'cream');
    line(c, 'M34 12L34 80M64 22L64 90', '#8a6a4a88', 2.5);
    line(c, 'M16 72C28 50 40 66 48 48C56 34 70 46 78 30', '#b03018', 4);
    line(c, 'M72 24L84 36M84 24L72 36', '#b01818', 5);
    forge(c, 'M18 44L26 28L36 44Z', 'leaf', { strokes: 10 });
  },
  cog(c) {
    ground(c, 'gear', 2);
    forge(c, burst(50, 50, 46, 34, 8), 'gold');
    forge(c, ring(50, 50, 27), 'iron');
    forge(c, 'M50 30L66 50L50 70L34 50Z', 'blood', { glow: '#ff6a4a' });
  },
  eye(c) {
    ground(c, 'ward', 2);
    forge(c, 'M4 52C22 22 38 16 50 16C62 16 78 22 96 52C78 80 62 86 50 86C38 86 22 80 4 52Z', 'gold');
    forge(c, 'M14 52C28 32 40 27 50 27C60 27 72 32 86 52C72 71 60 76 50 76C40 76 28 71 14 52Z', 'cream', {
      strokes: 20,
    });
    orb(c, 50, 51, 23, '#2f7ad4', '#c8f0ff');
    forge(c, 'M50 40C57 40 60 45 60 51C60 58 56 62 50 62C44 62 40 58 40 51C40 45 43 40 50 40Z', 'shadow');
  },
  feat(c) {
    ground(c, 'arcane', 3);
    forge(c, 'M30 52L20 98L38 88L50 98L62 88L80 98L70 52Z', 'blood');
    forge(c, burst(50, 42, 38, 31, 14), 'gold', { glow: '#ffc040' });
    forge(c, ring(50, 42, 24), 'gold');
    forge(c, burst(50, 42, 20, 8, 5), 'light');
  },
  mount: (c) => cell(c, 8),
  hearth: (c) => cell(c, 11),
  wing(c) {
    ground(c, 'ward', 2);
    const m = painting('materials'),
      u = m.naturalWidth / 3;
    c.drawImage(m, u * 1.14, u * 2.06, u * 0.72, u * 0.72, 0, 0, 100, 100);
  },
  camp(c) {
    ground(c, 'shadow', 0);
    orb(c, 50, 60, 50, '#ff7a20', '#ffd080');
    forge(c, flame, 'ember', { glow: '#ff8a2a' });
    turned(c, 50, 88, 1.35, 0.8, () => forge(c, 'M42 0L58 0L58 100L42 100Z', 'wood'));
    turned(c, 50, 88, -1.35, 0.8, () => forge(c, 'M42 0L58 0L58 100L42 100Z', 'wood'));
  },
  skull(c) {
    ground(c, 'shadow', 3);
    forge(
      c,
      'M50 8C78 8 90 28 88 50C86 60 80 64 76 68L74 86L62 90L58 82L54 92L46 92L42 82L38 90L26 86L24 68C20 64 14 60 12 50C10 28 22 8 50 8Z',
      'bone',
    );
    forge(
      c,
      'M24 46C28 36 42 38 44 50C42 62 28 62 24 46ZM76 46C72 36 58 38 56 50C58 62 72 62 76 46ZM50 58L56 70L44 70Z',
      'shadow',
      { glow: '#7a4aff', line: 1.2, strokes: 14 },
    );
  },
};
['gold', 'ember', 'cream', 'rose', 'violet', 'ice'].forEach((petal, i) => {
  chart['herb' + i] = (c) => {
    ground(c, ['nature', 'fire', 'frost', 'hearth', 'arcane', 'frost'][i], 1 + i);
    flower(c, petal, [6, 7, 5, 6, 5, 8][i]);
  };
});
[['#4a1c08', '#c06a2c', '#f6b078', '#ffeedd'], 'gold', 'steel', 'ember', 'violet', 'ice'].forEach(
  (vein, i) => {
    chart['ore' + i] = (c) => {
      ground(c, ['hearth', 'light', 'storm', 'fire', 'arcane', 'frost'][i], i);
      rock(c, vein, i > 2 && ['#ff7a20', '#c070ff', '#70d0ff'][i - 3]);
    };
  },
);
// A school seal stands in for enemy spells that have no portrait of their own.
const seals = {
  fire: 'ember',
  frost: 'ice',
  shadow: 'shadow',
  arcane: 'violet',
  venom: 'venom',
  nature: 'leaf',
  blood: 'blood',
  light: 'light',
  storm: 'blue',
  wind: 'wind',
  life: 'leaf',
  steel: 'steel',
  arrow: 'wood',
  ward: 'blue',
};
for (const [school, pigment] of Object.entries(seals))
  chart['seal-' + school] = (c) => {
    ground(c, school, 0);
    if (school === 'blood') return chart.rend(c);
    forge(c, school === 'venom' || school === 'frost' ? drop : flame, pigment, { glow: schoolColor(school) });
    orb(c, 50, 68, 18, schoolColor(school));
  };
['#8a5a30', '', '#5a4ab0'].forEach((tint, i) => {
  chart['mount' + i] = (c) => cell(c, 8, undefined, { tint, blend: 'color' });
});
[
  ['nature', 'iron'],
  ['fire', 'ember'],
  ['frost', 'ice'],
  ['light', 'light'],
  ['arcane', 'violet'],
].forEach(([school, pigment], i) => {
  chart['pet' + i] = (c) => {
    ground(c, school, i);
    if (i > 1) orb(c, 50, 56, 50, schoolColor(school));
    paw(c, pigment);
  };
});

// ——— Equipment ———
// Squares of the hero painting for each class: warrior, hunter, mage, cleric.
const parts = {
  0: [
    [142, 92, 160],
    [572, 270, 176],
    [572, 270, 176],
    [1452, 208, 170],
  ],
  1: [
    [36, 706, 172],
    [506, 714, 160],
    [506, 714, 160],
    [1386, 706, 176],
  ],
  5: [
    [34, 88, 172],
    [520, 116, 126],
    [520, 116, 126],
    [1354, 160, 170],
  ],
  6: [
    [14, 320, 176],
    [512, 300, 156],
    [512, 300, 156],
    [1344, 380, 170],
  ],
  7: [
    [86, 470, 214],
    [556, 436, 214],
    [556, 436, 214],
    [1408, 436, 220],
  ],
};
const mageBlue = '#5a4ad8';
function equipment(c, it, make) {
  const tier = stepOf(it.tier),
    [glow, paint] = gems[tier],
    rare = it.quality >= 3;
  const wash = it.quality === 4 ? '#6a2cb0' : rare ? '#1f4fb0' : it.quality === 2 ? '#1f6a34' : washes.gear;
  if (it.slot === 4) {
    if (make < 3) return cell(c, make, undefined, { tint: tier % 3 ? glow : undefined });
    ground(c, wash, tier);
    return turned(c, 50, 52, 0.66, 1.04, () => {
      forge(c, 'M46 34L54 34L55 98L45 98Z', 'wood');
      forge(c, burst(50, 24, 28, 17, 8), 'gold', { glow });
      forge(c, ring(50, 24, 13), paint, { glow });
      forge(c, 'M38 46L62 46L58 56L42 56Z', 'gold');
    });
  }
  ground(c, wash, tier);
  if (parts[it.slot]) return detail(c, parts[it.slot][make], late[tier] ? hex(late[tier].dye) : make === 2 ? mageBlue : null);
  if (it.slot === 9) return cloak(c, late[tier] ? hex(late[tier].dye) : ['', '#2f9a3a', '#8a3ae0', '#c88a20'][make]);
  if (it.slot === 8) {
    c.save();
    c.lineWidth = 15;
    line(c, 'M50 38a27 27 0 1 0 .1 0Z', '#1a0a04', 17);
    line(c, 'M50 38a27 27 0 1 0 .1 0Z', '#c9822a', 12);
    line(c, 'M28 52C32 42 40 38 48 38', '#fff3b8', 4);
    c.restore();
    forge(c, 'M50 6L70 18L66 40L50 48L34 40L30 18Z', paint, { glow });
  } else if (it.slot === 2) {
    line(c, 'M12 4C18 40 36 46 50 46C64 46 82 40 88 4', '#2a1406', 7);
    line(c, 'M12 4C18 40 36 46 50 46C64 46 82 40 88 4', '#f0b84a', 3.5);
    forge(c, burst(50, 64, 33, 26, 8), 'gold');
    forge(c, 'M50 42L68 64L50 86L32 64Z', paint, { glow });
  } else if (make === 0) {
    forge(
      c,
      'M50 4C78 6 88 28 86 58L80 88L62 94L60 62L50 56L40 62L38 94L20 88L14 58C12 28 22 6 50 4Z',
      'steel',
    );
    forge(c, 'M46 2L54 2L56 58L50 64L44 58Z', 'gold');
    forge(c, 'M18 44L44 50L44 60L22 56ZM82 44L56 50L56 60L78 56Z', 'shadow', { line: 1.4, strokes: 12 });
  } else if (make === 1) {
    forge(
      c,
      'M50 4C80 10 92 46 90 94L68 88C76 56 66 36 50 34C34 36 24 56 32 88L10 94C8 46 20 10 50 4Z',
      'leaf',
    );
    forge(c, 'M50 34C66 36 76 56 68 88L50 96L32 88C24 56 34 36 50 34Z', 'shadow', { strokes: 20 });
    line(c, 'M50 34C66 36 76 56 68 88M50 34C34 36 24 56 32 88', '#f0b84a', 3);
  } else {
    const spikes =
      make === 2
        ? 'M10 76L14 40L30 58L50 14L70 58L86 40L90 76Z'
        : 'M8 78L6 32L26 54L34 20L50 48L66 20L74 54L94 32L92 78Z';
    forge(c, spikes, 'gold', { glow: make === 2 ? '#8a5aff' : '#ffcf5a' });
    forge(c, 'M8 74L92 74L90 90L10 90Z', 'gold');
    forge(c, 'M50 40L60 56L50 72L40 56Z', paint, { glow });
  }
}
// ——— Finish and cache ———
const cache = new Map();
function make(key, draw) {
  let url = cache.get(key);
  if (url) return url;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const c = canvas.getContext('2d');
  c.scale(SIZE / 100, SIZE / 100);
  begin(key);
  draw(c);
  c.setTransform(SIZE / 100, 0, 0, SIZE / 100, 0, 0);
  c.globalAlpha = 1;
  if (brushed()) {
    // Deepen our own brushwork to sit beside the richer contrast of the paintings.
    c.globalCompositeOperation = 'overlay';
    c.globalAlpha = 0.42;
    c.drawImage(canvas, 0, 0, 100, 100);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }
  const edge = c.createRadialGradient(50, 46, 40, 50, 50, 74);
  edge.addColorStop(0, '#04020a00');
  edge.addColorStop(1, '#04020ad8');
  c.fillStyle = edge;
  c.fillRect(0, 0, 100, 100);
  line(c, 'M2 98L2 2L98 2', '#ffffff55', 2.4);
  line(c, 'M98 2L98 98L2 98', '#00000099', 3);
  url = canvas.toDataURL('image/jpeg', 0.92); // no icon has a hole, and this is ten times as quick as WebP
  cache.set(key, url);
  return url;
}
export const art = (key) => make(key, chart[key] || chart['seal-steel']);
export function itemArt(item) {
  const it = gear(item),
    job = item.w ?? item.j ?? it.job ?? 0;
  const key = ['item', it.slot, job, stepOf(it.tier), it.quality].join();
  return make(key, (c) => equipment(c, it, job));
}
const statArt = {
  crit: 'crit',
  haste: 'haste',
  power: 'power',
  armor: 'armor',
  health: 'health',
  mana: 'mind',
  speed: 'speed',
};
export const talentArt = (t) => art(t.stat ? statArt[t.stat] : t.on === 'pet' ? 'paw' : t.on);
export function auraArt(a) {
  if (a.id === 'shield') return art(a.school === 'arcane' ? 'barrier' : 'ward');
  if (a.id.startsWith('elixir')) return art(a.id.slice(6));
  if (abilities[a.id] || (chart[a.id] && a.id !== 'root')) return art(a.id);
  if (a.id === 'root') return art(a.school === 'frost' ? 'nova' : 'root');
  return art('seal-' + (a.school || 'shadow'));
}
// An icon as markup. Extra classes add a frame or a quality colour.
export const tile = (url, style = '') =>
  '<i class="art ' + style + '" style="background-image:url(' + url + ')"></i>';
export const iconKeys = Object.keys(chart);
// Icons are painted when they are first needed, which would hold up the first look into a full bag. This paints
// one of those that are still missing with every call, what the hero owns first.
export function brushUp(items) {
  const jobs = [...items.map((item) => () => itemArt(item)), ...iconKeys.map((key) => () => art(key))];
  return () => {
    const done = cache.size;
    while (jobs.length && cache.size === done) jobs.shift()();
  };
}
