// Every swatch is painted once at startup. Stone, timber, cloth, steel and greenery come from the painted
// material sheet. Fibres and metals it lacks are drawn in the artist's 256-unit square to match.
import { random } from './realm.js';
import { canvasOf } from './gallery.js';

export const surface = {
  road: 0,
  grass: 1,
  wall: 2,
  wood: 3,
  roof: 4,
  plaster: 5,
  armor: 6,
  crest: 7,
  leaves: 8,
  bark: 9,
  fabric: 10,
  dirt: 11,
  moss: 12,
  rock: 13,
  leather: 14,
  thatch: 15,
  fur: 16,
  hair: 17,
  gold: 18,
  skin: 19,
  vanguard: 20,
  wayfinder: 21,
  starlight: 22,
  dawn: 23,
};
export const size = 384;
export const count = Object.keys(surface).length;
const tau = Math.PI * 2;

function brushes(c, rand) {
  function wash(x, y, u, v, ...tones) {
    const g = c.createLinearGradient(x, y, u, v);
    tones.forEach((color, i) => g.addColorStop(i / (tones.length - 1), color));
    return g;
  }
  function field(...tones) {
    c.fillStyle = wash(0, 0, 61, 256, ...tones);
    c.fillRect(0, 0, 256, 256);
  }
  function mark(path, fill, edge, width = 1) {
    const shape = typeof path === 'string' ? new Path2D(path) : path;
    if (fill) {
      c.fillStyle = fill;
      c.fill(shape);
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.stroke(shape);
    }
  }
  function spot(x, y, w, h, tone, angle = 0) {
    c.fillStyle = tone;
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, tau);
    c.fill();
  }
  const pick = (colors) => colors[Math.floor(rand() * colors.length)];
  // Layer broken, dry-looking paint strokes over the main masses.
  function scumble(count, scale = 1) {
    for (let i = 0; i < count; i++) {
      const x = rand() * 256,
        y = rand() * 256,
        w = (2 + rand() * 11) * scale,
        h = (1 + rand() * 4) * scale;
      const tone = rand() < 0.45 ? '#ffe5aa17' : '#1f17401c';
      spot(x, y, w, h, tone, -0.45);
      spot(x + w * 0.26, y + h * 0.81, w * 0.82, h * 0.41, tone, -0.53);
    }
  }
  return { field, wash, mark, spot, scumble, pick };
}

function reeds(b, rand) {
  const { field, wash, mark, pick, scumble } = b;
  field('#372738', '#4d3531');
  for (let row = -1; row < 6; row++) {
    const y = row * 46;
    for (let i = 0; i < 129; i++) {
      const x = i * 2,
        h = 60 + rand() * 20;
      const reed = new Path2D();
      reed.moveTo(x, y);
      reed.quadraticCurveTo(x + 6, y + 45, x + rand() * 9 - 4, y + h);
      mark(
        reed,
        null,
        wash(x, y, x, y + h, '#362434', '#7b3f2a', pick(['#e7aa4e', '#ffde89', '#bd762b']), '#733b29'),
        3,
      );
    }
  }
  scumble(230, 0.67);
}

// The sheet holds three rows of three tiles.
const tiles = { road: 0, grass: 1, wall: 2, bark: 3, roof: 4, plaster: 5, armor: 6, crest: 7, leaves: 8 };
const grid = 418;
const sheet = (name, x = 0, y = 0, w = 1, h = 1, width = size, height = size) =>
  canvasOf(
    'materials',
    [((tiles[name] % 3) + x) / 3, (Math.floor(tiles[name] / 3) + y) / 3, w / 3, h / 3],
    width,
    height,
  );
// Fold the last few pixels of a tile over its first ones, so it repeats without a seam in both directions.
function seamless(name) {
  const inset = 2,
    from = grid - 2 * inset,
    lap = from - size;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = from;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  c.drawImage(sheet(name, inset / grid, inset / grid, from / grid, from / grid, from, from), 0, 0);
  for (const across of [true, false]) {
    const image = c.getImageData(0, 0, from, from),
      d = image.data;
    for (let i = 0; i < lap; i++)
      for (let j = 0; j < from; j++) {
        const [to, over] = across
          ? [j * from + i, j * from + i + size]
          : [i * from + j, (i + size) * from + j];
        const t = i / lap,
          blend = t * t * (3 - 2 * t);
        for (let k = 0; k < 3; k++) d[to * 4 + k] = d[to * 4 + k] * blend + d[over * 4 + k] * (1 - blend);
      }
    c.putImageData(image, 0, 0);
  }
  return canvas;
}

// Lay an even glaze over a painted tile to shift its colour and value.
function glaze(c, mode, tone, alpha = 1) {
  c.save();
  c.globalCompositeOperation = mode;
  c.globalAlpha = alpha;
  c.fillStyle = tone;
  c.fillRect(0, 0, 256, 256);
  c.restore();
}

// Rough-sawn boards cut from the painted oak, with a dark joint and a worn golden arris.
function planks(c, b, rand) {
  for (let i = 0; i < 4; i++) {
    const x = i * 64,
      cut = 0.02 + ((i * 0.37) % 0.7);
    c.save();
    if (i % 2) {
      c.translate(0, 256);
      c.scale(1, -1);
    }
    c.drawImage(sheet('bark', cut, 0, 0.24, 1, 96, size), x, 0, 64, 256);
    c.restore();
    c.fillStyle = b.wash(x, 0, x + 64, 0, '#1d1020c0', '#1d102000', '#ffc98a26', '#1d102000', '#1d1020c8');
    c.fillRect(x, 0, 64, 256);
    b.mark('M' + (x + 1) + ' 0V256', null, '#170c18', 3.4);
    b.mark('M' + (x + 4.4) + ' 0V256', null, '#f0ad66a0', 1.5);
    for (const y of [13, 243]) {
      b.spot(x + 33, y + 1.5, 4.4, 4.4, '#1b1019');
      b.spot(x + 32, y, 3.4, 3.4, '#8d7f86');
      b.spot(x + 31, y - 1.2, 1.4, 1.2, '#ffeecb');
    }
    for (let k = 0; k < 6; k++) {
      const u = x + 8 + rand() * 48,
        v = rand() * 220;
      b.mark('M' + u + ' ' + v + 'q3 14 0 ' + (22 + rand() * 30), null, '#ffce8a66', 1.1);
    }
  }
  glaze(c, 'soft-light', '#ffcf95', 0.55);
}

// Break the bricks out of the painted wall and pile their faces at every angle into a cleft rock face.
function cleft(c, b, rand) {
  c.drawImage(seamless('wall'), 0, 0, 294, 294);
  const faces = [
    [0.03, 0.02, 0.15, 0.13],
    [0.22, 0.02, 0.28, 0.13],
    [0.56, 0.02, 0.35, 0.14],
    [0.38, 0.19, 0.36, 0.13],
    [0.22, 0.37, 0.27, 0.12],
    [0.52, 0.37, 0.32, 0.12],
    [0.36, 0.55, 0.34, 0.13],
    [0.58, 0.71, 0.28, 0.13],
    [0.04, 0.71, 0.36, 0.13],
  ].map((r) => sheet('wall', ...r, 160, 100));
  for (let i = 0; i < 74; i++) {
    const cx = rand() * 256,
      cy = rand() * 256,
      w = 34 + rand() * 40,
      h = 22 + rand() * 30,
      turn = (rand() - 0.5) * 1.5;
    const corners = [];
    for (let k = 0; k < 7; k++) {
      const a = (k + rand() * 0.7) * (tau / 7);
      corners.push([Math.cos(a) * w * 0.62, Math.sin(a) * h * 0.72]);
    }
    const shape = new Path2D('M' + corners.map((p) => p.join(' ')).join('L') + 'Z');
    const lit = new Path2D(
      'M' +
        corners
          .slice(3, 6)
          .map((p) => p.join(' '))
          .join('L'),
    );
    // Repeat each slab across the edges it overlaps to keep the tile seamless.
    for (const dx of [-256, 0, 256])
      for (const dy of [-256, 0, 256]) {
        const x = cx + dx,
          y = cy + dy;
        if (x < -60 || x > 316 || y < -60 || y > 316) continue;
        c.save();
        c.translate(x, y);
        c.rotate(turn);
        c.save();
        c.clip(shape);
        c.drawImage(faces[i % faces.length], -w * 0.7, -h * 0.8, w * 1.4, h * 1.6);
        c.fillStyle = b.wash(-w * 0.4, -h * 0.6, w * 0.4, h * 0.7, '#ffe9c93d', '#ffe9c900', '#1c14328c');
        c.fillRect(-w, -h, w * 2, h * 2);
        c.restore();
        b.mark(shape, null, '#1c14307a', 1.8);
        b.mark(lit, null, '#f3e3cb96', 1.7);
        c.restore();
      }
  }
}

// Trodden soil: the brushwork of the plaster under umber washes, strewn with pebbles.
function soil(c, b, rand) {
  c.drawImage(seamless('plaster'), 0, 0, 256, 256);
  glaze(c, 'multiply', '#c79a74');
  glaze(c, 'soft-light', '#6b4a36', 0.6);
  for (let i = 0; i < 150; i++) {
    const r = rand() * rand() * 7 + 1.2,
      x = 9 + rand() * 238,
      y = 9 + rand() * 238,
      turn = rand() * 2;
    b.spot(x + 1, y + r * 0.5, r * 1.2, r * 0.85, '#4a262a9c', turn);
    b.spot(x, y, r, r * 0.72, b.pick(['#a5805f', '#b8946c', '#927063', '#ac8258']), turn);
    b.spot(x - r * 0.2, y - r * 0.24, r * 0.6, r * 0.28, '#f4d9ab80', turn);
  }
}

// Unfolded cloth between the embroidered hems of the painted cloak.
function dyed(c, b) {
  c.drawImage(sheet('crest', 0.15, 0.72, 0.26, 0.26, 128, 128), 0, 0, 256, 256);
  // Uneven, feathered folds that widen towards the hem.
  for (const [x, width] of [
    [14, 30],
    [58, 20],
    [97, 34],
    [148, 22],
    [190, 32],
    [236, 24],
  ]) {
    const u = 128 + (x - 128) * 1.22;
    const fold = 'M' + x + ' -4C' + (x + 6) + ' 90 ' + (u - 7) + ' 160 ' + u + ' 260';
    for (let k = 1; k <= 5; k++) b.mark(fold, null, '#06093a1f', (width * k) / 5);
    c.save();
    c.translate(-width * 0.7, 0);
    for (let k = 1; k <= 4; k++) b.mark(fold, null, '#8ea6ff14', (width * k) / 7);
    c.restore();
  }
}
function mantle(c, b, job) {
  dyed(c, b);
  // The painted hem runs down both edges. The warrior wears the whole painting, winged sun and all.
  c.drawImage(sheet('crest', 0, 0, 0.135, 1, 52, size), 0, 0, 34.6, 256);
  c.drawImage(sheet('crest', 0.865, 0, 0.135, 1, 52, size), 221.4, 0, 34.6, 256);
  insignia(c, b, job);
}

// Raised seams have a deep umber recess and a narrow stroke on the lit lip.
function chasing(c, b, path, tint, width) {
  b.mark(path, null, '#211423e8', width + 4.5);
  b.mark(path, null, '#804525', width + 1.6);
  b.mark(path, null, tint, width);
  c.save();
  c.translate(-0.76, -Math.max(1, width * 0.31));
  b.mark(path, null, '#ffe8a8d9', Math.max(0.8, width * 0.22));
  c.restore();
}

function reflection(b) {
  return b.wash(0, 0, 42, 256, '#aa5926', '#f9be5a', '#fff1b6', '#a96220', '#edb74a', '#ffe792', '#b56524');
}

// Broad embroidered silhouettes stay distinct at the size of a player's back.
// Each half is mirrored around the spine.
function insignia(c, b, job) {
  const ink = '#100e21',
    thread = reflection(b);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(128, 0);
    c.scale(side, 1);
    const pattern = [
      // Antlered forest spirit.
      'M0 126L28 104L64 112L41 133L25 136L0 183L6 148L26 120Z M18 107Q83 102 88 48Q98 118 37 113Z M42 103Q28 75 36 59Q38 86 66 88L57 96Z M64 87L57 46L74 78Z',
      // A waxing crescent surrounding a four-point star.
      'M0 55L10 112L54 124L10 134L0 191Z M11 179Q71 151 56 81Q112 161 11 179Z M27 63L34 44L41 63L34 82Z',
      // Solar fan.
      'M0 74L20 108L0 140L8 109Z M22 101L43 62L38 109L90 74L52 121L93 116L43 145L20 134L31 121Z M0 159L14 138L32 149L0 198Z',
    ][job - 1];
    b.mark(pattern, thread, ink, 3);
    b.mark('M14 211L63 200L25 219Z', thread);
    c.restore();
  }
}

function hide(c, b) {
  const { field, spot, scumble } = b;
  field('#b66a37', '#794031', '#522a31');
  c.save();
  c.globalCompositeOperation = 'soft-light';
  c.drawImage(sheet('plaster'), 0, 0, 256, 256);
  c.restore();
  for (const y of [11, 245]) {
    c.fillStyle = '#321726';
    c.fillRect(0, y - 5, 256, 10);
    for (let j = 0; j < 256; j += 12) spot(j, y, 4, 1.7, '#eaa563', -0.29);
  }
  for (const x of [15, 77, 179, 241]) {
    spot(x, 128, 6.9, 7.1, '#241624');
    spot(x, 127, 5.1, 5.4, '#c18658');
    spot(x - 1, 125, 2, 1, '#ffe8b6');
  }
  scumble(172, 0.58);
}

// Curved tufts with broken highlights. Marks run down either flank from
// the dorsal seam at U=.5, following the creatures' swept anatomy.
function coatFibers(b, rand) {
  const { field, mark, wash, spot } = b;
  field('#79685f', '#948677', '#706067');
  // Overlapping, slightly divergent tufts grow away from the spine. The
  // darker roots are covered by the tips of the previous row.
  for (let row = 20; row >= -2; row--) {
    for (let x = -8; x < 269; x += 8 + rand() * 9) {
      const y = row * 13 + rand() * 13;
      const drift = (x - 128) * 0.082 + Math.sin(0.19 * y) * 3 + rand() * 5 - 2.5;
      const h = 13 + rand() * 12;
      const shade = rand();
      spot(x + 5, y + 9, 5, 11, '#31233748', -drift * 0.04);
      const tuft = wash(
        x,
        y,
        x + drift,
        y + h,
        '#2b25322c',
        shade > 0.54 ? '#846658bc' : '#625566ae',
        '#caa788ab',
        '#f9d4a9a3',
      );
      for (let j = 0; j < 5; j++) {
        const u = x + j * 2.4,
          len = h * (0.65 + rand() * 0.55),
          dx = drift + (2 - j) * 0.73;
        const line = new Path2D();
        line.moveTo(u, y);
        line.quadraticCurveTo(u + dx * 0.49, y + len * 0.7, u + dx, y + len);
        line.quadraticCurveTo(u + dx * 0.54 + 4.6, y + len * 0.54, u + 3.1, y);
        mark(line, j === 1 ? '#4035447a' : tuft);
      }
      spot(x + 5, y + 12, 0.71, 6, '#ffe8b67a', -drift * 0.04);
    }
  }
}

function locks(b, rand) {
  const { field, wash, mark } = b;
  field('#493338', '#ab7749', '#52404b', '#906448', '#392533');
  // Full-height curling ribbons preserve a dark root even on short beard braids.
  for (let x = -32; x < 290; x += 12 + rand() * 13) {
    const dx = 17 * Math.sin(x * 0.073) + 3;
    const shine = rand() > 0.4 ? '#ffddb0' : '#bd9379';
    for (let i = 0; i < 10; i++) {
      const u = x + i * 2.2;
      const strand = new Path2D();
      strand.moveTo(u, -4);
      strand.bezierCurveTo(u + dx + 24, 61, u - 24 - dx, 163, u + 8, 262);
      strand.bezierCurveTo(u - 17 - dx, 159, u + dx + 32, 64, u + 3, -4);
      const tint = wash(
        u,
        rand() * 24,
        u + 21,
        256,
        '#17152c',
        '#6d534b',
        i % 3 ? '#c89878' : shine,
        '#57404a',
        '#85615b',
        '#231e29',
      );
      mark(strand, tint, i % 4 === 0 ? '#37233077' : '#fdb87452', 0.73);
    }
  }
}

function skin(b, rand) {
  const { field, spot } = b;
  field('#a47c61', '#d4a681', '#b57561', '#a97b6f');
  for (let j = 0; j < 340; j++) {
    const x = rand() * 256,
      y = rand() * 256;
    spot(x, y, rand() * 10 + 1, rand() * 5 + 1, j % 3 ? '#ffdc9c14' : '#82312f1c', -0.61);
  }
}

function patina(b, rand) {
  const { spot, mark, scumble } = b;
  scumble(291, 0.69);
  for (let i = 0; i < 77; i++) {
    const x = rand() * 256,
      y = rand() * 256,
      w = rand() * 9 + 1;
    spot(x, y, w * 0.27, w * 0.15, '#34243999');
    spot(x - 0.3, y - 0.9, w * 0.23, w * 0.079, '#fff6ddd9');
    if (i % 3 === 0) {
      const nick = new Path2D();
      nick.moveTo(x, y);
      nick.lineTo(x + w + 7, y + 2 - w);
      mark(nick, null, '#32192a96', 1.4);
      mark(nick, null, '#ffe7bda6', 0.51);
    }
  }
}

function burnish(c, b, rand) {
  const { field, wash, mark, spot } = b;
  field('#6d3820', '#efd284', '#a25517', '#ffc459', '#77381d');
  c.fillStyle = wash(0, 0, 256, 17, '#310c236f', '#fff0ba68', '#160d206e', '#ffde905c', '#69392061');
  c.fillRect(0, 0, 256, 256);
  for (const y of [14, 227]) {
    mark('M0 ' + y + ' h256', null, '#48202b', 12);
    mark('M0 ' + (y + 4) + ' h256', null, '#fff0a9', 5);
  }
  const gild = reflection(b);
  for (let i = -1; i <= 3; i++) {
    c.save();
    c.translate(i * 77, 111);
    chasing(
      c,
      b,
      'M-38 0 C-5 -65 55 -24 16 12 C-12 31 -20 -8 5 -6 M-39 0 Q-19 51 12 47 Q32 46 39 0',
      gild,
      4.8,
    );
    spot(0, 6, 5, 5, '#ffe59a');
    c.restore();
  }
  patina(b, rand);
}

const grit = [
  186, 219, 200, 184, 148, 211, 105, 189, 201, 219, 217, 224, 226, 195, 169, 231, 228, 165, 111, 209, 202,
  202, 202, 202,
];
const depth = [
  0.8, 0.5, 0.7, 0.62, 0.62, 0.42, 0.39, 0.31, 0.46, 0.66, 0.3, 0.6, 0.42, 0.74, 0.43, 0.7, 0.39, 0.32, 0.37,
  0.12, 0.31, 0.31, 0.31, 0.31,
];
// R/G hold slopes from the paired height field. B carries microsurface roughness,
// A stores the amount of light reaching the crevices. No run-time height taps.
// Rows are stored bottom first, because array textures cannot be flipped on upload.
function relief(data, pigment, packed, tile, rand) {
  const field = new Uint8Array(size * size),
    base = tile * size * size * 4;
  for (let i = 0; i < field.length; i++) {
    const u = i * 4;
    field[i] = (data[u] * 2 + data[u + 1] * 5 + data[u + 2]) >> 3;
  }
  const near = (n) => (n + size) % size;
  for (let y = 0; y < size; y++) {
    const north = near(y - 2) * size,
      south = near(y + 2) * size;
    for (let x = 0; x < size; x++) {
      const i = y * size + x,
        p = base + ((size - 1 - y) * size + x) * 4,
        h = field[i];
      const w = field[y * size + near(x - 2)],
        e = field[y * size + near(x + 2)];
      const n = field[north + x],
        s = field[south + x];
      const shade = Math.max(0, (w + e + n + s) * 0.25 - h);
      packed[p] = 128 + (w - e) * depth[tile];
      packed[p + 1] = 128 + (s - n) * depth[tile];
      packed[p + 2] = grit[tile] + (129 - h) * 0.32;
      packed[p + 3] = 255 - shade * 0.67;
      const grain = (rand() - 0.5) * 7;
      const occlusion = 1 - Math.min(0.19, shade * 0.003);
      for (let k = 0; k < 3; k++) pigment[p + k] = data[i * 4 + k] * occlusion + grain;
      pigment[p + 3] = 255;
    }
  }
}

// Returns one square layer per surface, ready for a texture array.
export function* paintWorkshop() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d', { willReadFrequently: true, alpha: false });
  const rand = random(78194),
    b = brushes(c, rand);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const lay = (image) => c.drawImage(image, 0, 0, 256, 256);
  const tiled = (name) => () => c.drawImage(seamless(name), 0, 0, size, size, 0, 0, 256, 256);
  const painters = {
    road: tiled('road'),
    grass: tiled('grass'),
    wall: tiled('wall'),
    wood: () => planks(c, b, rand),
    roof: tiled('roof'),
    plaster: tiled('plaster'),
    armor: () => lay(sheet('armor')),
    crest: () => lay(sheet('crest')),
    leaves: tiled('leaves'),
    bark: tiled('bark'),
    fabric: () => dyed(c, b),
    dirt: () => soil(c, b, rand),
    moss: () => {
      const lawn = seamless('grass');
      for (const x of [0, 128]) for (const y of [0, 128]) c.drawImage(lawn, 0, 0, size, size, x, y, 128, 128);
      glaze(c, 'soft-light', '#4a5a3a', 0.6);
    },
    fur: () => coatFibers(b, rand),
    hair: () => locks(b, rand),
    gold: () => burnish(c, b, rand),
    skin: () => skin(b, rand),
    vanguard: () => lay(sheet('crest')),
    wayfinder: () => mantle(c, b, 1),
    starlight: () => mantle(c, b, 2),
    dawn: () => mantle(c, b, 3),
    rock: () => cleft(c, b, rand),
    leather: () => hide(c, b),
    thatch: () => reeds(b, rand),
  };
  const pigment = new Uint8ClampedArray(size * size * 4 * count),
    packed = new Uint8ClampedArray(pigment.length);
  for (const [key, tile] of Object.entries(surface)) {
    c.setTransform(size / 256, 0, 0, size / 256, 0, 0);
    c.save();
    painters[key]();
    c.restore();
    relief(c.getImageData(0, 0, size, size).data, pigment, packed, tile, rand);
    yield;
  }
  return { pigment: new Uint8Array(pigment.buffer), packed: new Uint8Array(packed.buffer) };
}
// The same layers with 256 points to a side: of three points become two, and each of the new ones covers one
// and a half of the old.
export function* shrunk(data, was = size, depth = count) {
  const wide = (was * 2) / 3,
    out = new Uint8Array(wide * wide * depth * 4),
    across = new Float32Array(wide * was * 4);
  for (let layer = 0; layer < depth; layer++) {
    const from = layer * was * was * 4,
      to = layer * wide * wide * 4;
    for (let y = 0; y < was; y++)
      for (let x = 0; x < wide; x++) {
        // The whole point and the half one beside it.
        const whole = (x >> 1) * 3 + (x & 1 ? 2 : 0),
          half = (x >> 1) * 3 + 1;
        for (let e = 0; e < 4; e++)
          across[(y * wide + x) * 4 + e] =
            (data[from + (y * was + whole) * 4 + e] * 2 + data[from + (y * was + half) * 4 + e]) / 3;
      }
    for (let y = 0; y < wide; y++) {
      const whole = ((y >> 1) * 3 + (y & 1 ? 2 : 0)) * wide * 4,
        half = ((y >> 1) * 3 + 1) * wide * 4;
      for (let k = 0; k < wide * 4; k++)
        out[to + y * wide * 4 + k] = (across[whole + k] * 2 + across[half + k]) / 3 + 0.5;
    }
    yield;
  }
  return out;
}
