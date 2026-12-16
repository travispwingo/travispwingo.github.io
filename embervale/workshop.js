// Every swatch is painted once at startup. Coordinates are in the artist's
// 256-unit square, with a common upper-left key light and cool recessed tones.
import { random } from './realm.js';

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
const size = 256;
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

function blocks(b, rand, kind) {
  const { field, wash, mark, spot, pick, scumble } = b;
  const road = kind === 'road',
    slab = kind === 'rock';
  const palette = road
    ? ['#ce995f', '#977169', '#996742', '#b7895c', '#d3ae72', '#b77552', '#99785a']
    : slab
      ? ['#857681', '#96898b', '#95837e', '#837e88']
      : ['#98889e', '#72718b', '#a99d91', '#746275', '#b29887'];
  field(road ? '#745738' : '#383042', '#38293b');
  const pitch = slab ? 72 : road ? 43 : 42;
  for (let row = -1; row < Math.ceil(256 / pitch); row++) {
    let x = -22 - rand() * 54;
    const top = row * pitch;
    while (x < 256) {
      const y = top + rand() * 3;
      const w = road ? 29 + rand() * 47 : slab ? 61 + rand() * 72 : 54 + rand() * 52;
      const h = pitch - 1 - rand() * (road ? 5 : 3);
      const dx = 4 + rand() * 10,
        dy = 3 + rand() * 7;
      const shape = new Path2D();
      shape.moveTo(x + dx, y + 1);
      shape.lineTo(x + w * 0.41, y + rand() * 4 - 1);
      shape.lineTo(x + w - 5 - rand() * 8, y + rand() * 5);
      shape.lineTo(x + w - 1, y + dy);
      shape.lineTo(x + w - 2, y + h - 5 - rand() * 6);
      shape.lineTo(x + w - 9, y + h);
      shape.lineTo(x + w * 0.49, y + h - rand() * 3);
      shape.lineTo(x + 6 + rand() * 6, y + h - 1);
      shape.lineTo(x + 1, y + h - 6);
      shape.lineTo(x + 2, y + 7);
      shape.closePath();
      const face = pick(palette);
      mark(
        shape,
        wash(x, y, x + 6, y + h, road ? '#e4c498' : '#beb6a8', face, face, road ? '#8c5d44' : '#57516e'),
        '#382a346e',
        1.4,
      );
      const lip = new Path2D();
      lip.moveTo(x + 3, y + h * 0.6);
      lip.lineTo(x + 4, y + 9);
      lip.lineTo(x + dx + 1, y + 3);
      lip.lineTo(x + w * 0.73, y + 3);
      mark(lip, null, '#ffe7b78a', 2.2);
      const seam = new Path2D();
      seam.moveTo(x + 5, y + h - 6);
      seam.lineTo(x + w - 9, y + h - 4);
      seam.lineTo(x + w - 5, y + h - 9);
      mark(seam, null, '#34254569', 2.7);
      // Scattered chips, embedded pebbles and fine spalls along the joints.
      for (let k = 0; k < 7; k++) {
        const a = x + w * rand(),
          b = y + h + rand() * 5 - 4,
          r = 0.3 + rand() * 2.4;
        spot(a, b, r * 1.32, r, '#43283585', -0.37);
        spot(a, b - 1, r, r * 0.53, k % 3 ? '#e6aa746e' : '#fff2bf9b', -0.31);
      }
      for (let k = 0; k < 14; k++) {
        const a = x + w * rand(),
          b = y + h * rand();
        spot(a, b, rand() * 3 + 0.3, rand() + 0.21, k % 2 ? '#432e3863' : '#fff3bf6e', -0.4);
      }
      if (rand() < 0.42) {
        const crack = new Path2D();
        const px = x + w * (0.33 + 0.38 * rand()),
          notch = rand() > 0.5 ? 1 : -1;
        crack.moveTo(px, y + h);
        crack.lineTo(px - (3 + rand() * 6) * notch, y + h * 0.78);
        crack.lineTo(px - 3 * notch, y + h * 0.59);
        crack.lineTo(px - 10 * notch, y + h * (0.26 + 0.29 * rand()));
        mark(crack, null, '#392a3c85', 1.6);
      }
      x += w;
    }
  }
  scumble(740, 0.81);
}

function grain(b, rand, bark) {
  const { field, wash, mark, spot, scumble } = b;
  field('#9c663a', '#72442b', '#4b2d30');
  for (let x = -20; x < 274; x += bark ? 16 : 52) {
    const w = bark ? 17 : 53;
    const sway = bark ? 11 : 2;
    const path = new Path2D();
    path.moveTo(x, -4);
    path.bezierCurveTo(x + sway, 78, x - sway, 164, x, 260);
    path.lineTo(x + w, 260);
    path.bezierCurveTo(x + w - sway, 164, x + w + sway, 78, x + w, -4);
    mark(
      path,
      wash(x, 0, x + w, 0, '#322032', '#a77445', rand() > 0.5 ? '#825032' : '#754139', '#502f31'),
      '#322236',
      1.5,
    );
    for (let i = 0; i < (bark ? 9 : 26); i++) {
      const u = x + w * rand(),
        y = rand() * 310 - 62,
        h = 16 + rand() * 135;
      const line = new Path2D();
      line.moveTo(u, y);
      line.bezierCurveTo(u + sway + 4, y + h * 0.31, u - sway - 4, y + h * 0.67, u, y + h);
      mark(line, null, i % 3 ? '#30183363' : '#ffbd667d', 0.5 + rand() * (bark ? 3.1 : 1.55));
    }
    if (!bark) {
      for (const y of [14, 242]) {
        spot(x + w / 2, y, 3, 3, '#332533');
        spot(x + w / 2 - 1, y - 1, 1.4, 1.4, '#e8b977');
      }
    }
  }
  for (let i = 0; i < (bark ? 7 : 4); i++) {
    const x = 16 + rand() * 217,
      y = 29 + rand() * 194;
    for (let j = 4; j > 0; j--) {
      spot(x, y, j * 2.3, j * 5.1, '#d8934761', 0.158);
      spot(x + 1, y + 1, j * 2, j * 4.8, '#351d2cad', 0.158);
    }
  }
  // Gold splinters along the edges of the timber.
  for (let j = 0; j < 132; j++) {
    const x = rand() * 256,
      y = rand() * 240,
      len = 3 + rand() * 27;
    const groove = new Path2D();
    groove.moveTo(x, y);
    groove.lineTo(x + 1.4, y + len * 0.36);
    groove.lineTo(x - 0.3, y + len);
    mark(groove, null, j % 3 ? '#32182886' : '#ffbc69bb', 0.64 + rand() * 1.19);
  }
  scumble(312, 0.72);
}

function roofs(b, rand, straw) {
  const { field, wash, mark, spot, pick, scumble } = b;
  field('#372738', '#4d3531');
  for (let row = -1; row < 6; row++) {
    const y = row * 46;
    if (straw) {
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
      continue;
    }
    for (let x = -26 * ((row % 2) + 1); x < 256; x += 51) {
      const y2 = y + 46 + rand() * 6;
      const shingle = new Path2D();
      shingle.moveTo(x, y + 3);
      shingle.lineTo(x + 51, y);
      shingle.lineTo(x + 49, y2);
      shingle.quadraticCurveTo(x + 28, y2 + 19, x + 2, y2);
      shingle.closePath();
      mark(
        shingle,
        wash(x, y, x - 4, y2 + 5, '#151830', '#2d3459', pick(['#38557a', '#4b5d86', '#466995']), '#688eb5'),
        '#17152f',
        2.1,
      );
      const edge = new Path2D();
      edge.moveTo(x + 5, y2 - 2);
      edge.quadraticCurveTo(x + 25, y2 + 13, x + 44, y2);
      mark(edge, null, '#bee4f7a6', 2.4);
      spot(x + 24, y + 25, 2, 2, '#152039');
    }
  }
  scumble(230, 0.67);
}

function meadow(b, rand, leaf, moss) {
  const { field, spot, pick, scumble } = b;
  field('#81954b', '#567638', '#315746');
  const palette = ['#213d38', '#38633a', '#829f3e', '#537f33', '#b1bd49', '#6f923d'];
  for (let i = 0; i < (leaf ? 77 : 208); i++) {
    const x = rand() * 256,
      y = rand() * 256;
    const extent = (0.63 + rand() * 0.68) * (leaf ? 1.28 : moss ? 0.51 : 1);
    spot(x, y, 20 * extent, 12 * extent, '#162d387d', -0.48);
    for (let j = 0; j < 8; j++) {
      const u = x + rand() * 29 * extent - 14 * extent,
        v = y + rand() * 18 * extent - 9 * extent;
      const w = (6 + rand() * 8) * extent,
        h = (leaf ? 5 : moss ? 3 : 1.8) * extent;
      const angle = rand() * 1.8 - 2.11;
      const paint = pick(palette);
      spot(u, v + 1.6, w, h, '#172b326b', angle);
      spot(u, v, w, h, paint, angle);
      spot(u - 0.6, v - 1, w * 0.69, h * 0.25, '#f6e67477', angle);
    }
    if (i % 8 === 0 && !leaf) spot(x, y, 1.5, 1.8, '#ffcf65');
  }
  scumble(240, 0.68);
}

function mineral(b, rand, dirt) {
  const { field, spot, scumble, pick, mark } = b;
  if (dirt) field('#bf9567', '#c9975b', '#a97854');
  else field('#ffdea0', '#e5b675', '#bc8462');
  scumble(680, 1.45);
  if (dirt) {
    for (let i = 0; i < 100; i++) {
      const x = rand() * 256,
        y = rand() * 256,
        w = rand() * 4 + 0.72;
      spot(x, y + 1, w, w * 0.7, '#533437a6');
      spot(x, y, w, w * 0.66, pick(['#ba8452', '#dbac7a', '#d79654', '#a5754a']));
      spot(x - 1, y - 0.5, w * 0.68, w * 0.18, '#ffdb99aa');
    }
  } else {
    for (let k = 0; k < 83; k++) {
      const x = rand() * 256,
        y = rand() ** 2 * 94;
      spot(x, y, rand() * 4.5 + 0.2, rand() * 12 + 0.3, '#54324429', -0.12);
      spot(x, 256 - y, rand() * 8 + 0.45, rand() * 6 + 0.4, '#612f272e', -0.4);
    }
    mark(
      'M53 0 l8 24 -12 31 13 26 -20 18 -3 29 M49 55 l-20 -4 -16 -8 M196 256 l-6 -45 18 -22 -6 -28 10 -17 M208 189 l14 2 34 -18',
      null,
      '#512d387d',
      1.8,
    );
  }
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

// Feathered ember with curling branches and a woven laurel hem.
function heraldry(c, b) {
  const { mark, spot } = b,
    gold = reflection(b);
  for (const s of [-1, 1]) {
    c.save();
    c.translate(128, 0);
    c.scale(s, 1);
    const plume = 'M12 117 C22 60 78 110 106 37 C103 104 66 94 22 124 Q18 129 12 117 Z';
    mark(plume, gold, '#3b1e20', 3);
    mark('M17 112 C36 73 80 107 102 55 M34 105 Q69 90 91 80', null, '#fff1aa', 2);
    mark('M22 111 Q65 90 100 78 Q68 116 25 123 Z', '#b66a23');
    for (let j = 0; j < 4; j++) {
      c.save();
      c.translate(19, 115 + j * 14);
      c.scale(1 - j * 0.15, 1);
      c.rotate(j * -0.116);
      mark('M1 9 C28 -16 64 2 81 -24 C80 5 31 9 18 14 L2 21 Z', gold, '#4a2724', 2.4);
      mark('M10 10 C27 -7 60 7 74 -11', null, '#fff2b0', 2.3);
      mark('M5 19 C23 7 49 7 68 -1', null, '#9d5319', 2);
      c.restore();
    }
    chasing(c, b, 'M116 0 L116 218 Q67 246 14 240', gold, 5);
    mark('M109 0 L109 213 Q65 237 18 235', null, gold, 2);
    for (let i = 9; i < 219; i += 13) spot(111.8, i, 1.41, 2.4, '#ffda79');
    mark('M28 223 C60 219 85 197 96 170 C88 205 59 222 28 223', gold);
    for (let j = 0; j < 5; j++) {
      c.save();
      c.translate(44 + j * 11, 217 - j * j * 2.17);
      c.rotate(-j * 0.213);
      mark('M0 0 Q-9 -4 -10 -14 Q0 -13 0 0 M5 1 Q11 8 19 4 Q11 0 5 1', gold);
      c.restore();
    }
    c.restore();
  }
  mark('M128 65 C128 87 160 104 149 139 L128 201 L107 139 C94 113 124 93 128 65 Z', gold, '#381622', 3);
  mark('M128 97 L142 129 L128 173 L114 129 Z', '#a83218', '#fff4ad', 3);
  mark('M128 113 L136 129 L128 152 L120 129 Z', '#fff3b7');
  mark('M128 207 L140 232 L128 250 L116 232 Z', gold, '#322029', 1.5);
}

// Broad embroidered silhouettes stay distinct at the size of a player's back.
// Each half is mirrored around the spine. Shared borders follow the hem.
function insignia(c, b, job) {
  const ink = '#100e21',
    thread = reflection(b);
  for (const side of [-1, 1]) {
    c.save();
    c.translate(128, 0);
    c.scale(side, 1);
    const edge = [
      'M116 16V191L90 224H70L53 239H-1',
      'M115 16V184Q99 224 0 239',
      'M115 15V221L60 235L35 219L0 241',
      'M114 16V214Q53 241 0 234',
    ][job];
    chasing(c, b, edge, thread, 4);
    const pattern = [
      // Split rampart enclosing a rising ember.
      'M0 85L24 112L17 143L0 167L8 123Z M10 92L45 68L47 92L89 72L75 117L53 120L39 148L82 127L65 165L0 196L29 143L37 106Z',
      // Antlered forest spirit.
      'M0 126L28 104L64 112L41 133L25 136L0 183L6 148L26 120Z M18 107Q83 102 88 48Q98 118 37 113Z M42 103Q28 75 36 59Q38 86 66 88L57 96Z M64 87L57 46L74 78Z',
      // A waxing crescent surrounding a four-point star.
      'M0 55L10 112L54 124L10 134L0 191Z M11 179Q71 151 56 81Q112 161 11 179Z M27 63L34 44L41 63L34 82Z',
      // Solar fan.
      'M0 74L20 108L0 140L8 109Z M22 101L43 62L38 109L90 74L52 121L93 116L43 145L20 134L31 121Z M0 159L14 138L32 149L0 198Z',
    ][job];
    b.mark(pattern, thread, ink, 3);
    b.mark('M14 211L63 200L25 219Z', thread);
    c.restore();
  }
}

// Bias the folds inward at the clasp and fan the cloth out at the hem.
function weave(c, b, crest, leather) {
  const { field, spot, wash, mark, scumble } = b;
  field(...(leather ? ['#b66a37', '#794031', '#522a31'] : ['#273251', '#4d68a1', '#344a7c', '#182d52']));
  for (let i = 0; i < 256; i += 3) {
    c.fillStyle = '#ffc16a17';
    c.fillRect(i, 0, 1, 256);
    c.fillStyle = '#0710252a';
    c.fillRect(0, i, 256, 1);
  }
  if (leather) {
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
  } else {
    if (crest === true) heraldry(c, b);
    else if (Number.isInteger(crest)) insignia(c, b, crest);
    for (let i = -4; i <= 4; i++) {
      if (i === 0) continue;
      const x = i * 19 + 128,
        u = 128 + i * 46;
      const bend = (i % 2) * 15;
      const shade = new Path2D();
      shade.moveTo(x - 14, 0);
      shade.bezierCurveTo(x + bend, 72, u - 35, 176, u - 24, 260);
      shade.lineTo(u + 8, 260);
      shade.bezierCurveTo(u - 8, 180, x + bend + 9, 83, x + 6, 0);
      shade.closePath();
      mark(shade, wash(x, 0, u, 256, '#0f1026ab', '#210e2856', '#140c306b'));
      const line = new Path2D();
      line.moveTo(x + 8, -2);
      line.bezierCurveTo(x + bend + 8, 66, u - 13, 162, u + 10, 262);
      mark(line, null, wash(x, 0, u, 256, '#f9dab614', '#ffe6bb49', '#b7d5ff26'), 6.9);
      c.save();
      c.translate(-6, 0);
      mark(line, null, '#0e0c2548', 3);
      c.restore();
    }
    c.fillStyle = wash(0, 0, 0, 256, '#0d0f2679', '#fff5de06', '#ffe6af03', '#17112d3b');
    c.fillRect(0, 0, 256, 256);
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

// A single breastplate medallion, swept brass ribs and hammered cool steel.
function engraving(c, b, rand) {
  const { field, mark, wash, spot } = b;
  field('#373349', '#a3a4b3', '#64627b', '#858ea4', '#3e3549');
  const gleam = wash(0, 0, 238, 70, '#24203183', '#ffe9ae57', '#13162e51', '#ffedc561', '#352137a1');
  c.fillStyle = gleam;
  c.fillRect(0, 0, 256, 256);
  const gild = reflection(b);
  for (const s of [-1, 1]) {
    c.save();
    c.translate(128, 0);
    c.scale(s, 1);
    const curve = 'M0 191 C13 104 92 189 110 50 Q93 63 104 82 M0 107 C17 64 84 82 97 0';
    mark('M0 193 C13 106 94 186 112 40 L124 100 Q81 178 18 174 L0 236 Z', '#16172b59');
    chasing(c, b, curve, gild, 8.6);
    chasing(
      c,
      b,
      'M26 136 C32 84 79 85 73 112 Q69 126 56 121 Q45 109 59 106 M30 202 C47 139 94 216 115 89',
      gild,
      3.1,
    );
    mark(
      'M27 131 Q15 90 36 87 Q29 101 27 131 M36 120 Q54 78 76 81 Q48 98 36 120 M36 183 Q104 164 112 113 Q111 166 36 183',
      gild,
    );
    chasing(c, b, 'M0 226 L40 207 Q88 209 128 184', gild, 9.7);
    for (let i = 0; i < 3; i++) {
      const x = 56 + i * 24,
        y = 213 - i * 5;
      spot(x, y, 5.1, 5.1, '#452432');
      spot(x, y - 1, 4, 4, gild);
      spot(x - 1, y - 2, 2.2, 2.2, '#ffed9c');
    }
    c.restore();
  }
  const medallion = 'M128 66 Q137 96 166 106 Q135 117 128 162 Q122 117 90 106 Q119 96 128 66 Z';
  mark(medallion, gild, '#482032', 5);
  mark('M128 79 L133 98 L157 106 L134 111 L128 138 L120 111 L99 106 L120 98 Z', '#fff2b3');
  mark('M128 84 L142 106 L128 127 L114 106 Z', '#90411f');
  mark('M128 92 L135 106 L128 117 L121 106 Z', '#ffcb64');
  patina(b, rand);
}

// R/G hold slopes from the paired height field. B carries microsurface roughness,
// A stores the amount of light reaching the crevices. No run-time height taps.
function relief(c, rand) {
  const { width, height } = c.canvas;
  const image = c.getImageData(0, 0, width, height),
    data = image.data;
  const field = new Uint8Array(width * height);
  for (let i = 0; i < field.length; i++) {
    const u = i * 4;
    field[i] = (data[u] * 2 + data[u + 1] * 5 + data[u + 2]) >> 3;
  }
  const packed = new Uint8ClampedArray(data.length);
  const grit = [
    186, 219, 200, 184, 148, 211, 105, 189, 201, 219, 217, 224, 226, 195, 169, 231, 228, 165, 111, 209, 202,
    202, 202, 202,
  ];
  const depth = [
    0.99, 0.57, 0.77, 0.71, 0.89, 0.47, 0.39, 0.33, 0.46, 0.74, 0.36, 0.75, 0.45, 0.89, 0.43, 0.7, 0.39, 0.32,
    0.37, 0.12, 0.31, 0.31, 0.31, 0.31,
  ];
  for (let y = 0; y < height; y++) {
    // All four edges are inset by a gutter during sampling. Clamp neighbors anyway
    // so deep mip levels never blend in a groove from the next swatch.
    const v = y % size,
      row = Math.floor(y / size) * 4;
    const north = Math.min(2, v) * width,
      south = Math.min(2, size - v - 1) * width;
    for (let x = 0; x < width; x++) {
      const t = row + Math.floor(x / size),
        u = x % size,
        i = y * width + x,
        p = i * 4,
        h = field[i];
      const w = field[i - Math.min(2, u)],
        e = field[i + Math.min(2, size - u - 1)];
      const n = field[i - north],
        s = field[i + south];
      const shade = Math.max(0, (w + e + n + s) * 0.25 - h);
      packed[p] = 128 + (w - e) * depth[t];
      packed[p + 1] = 128 + (s - n) * depth[t];
      packed[p + 2] = grit[t] + (129 - h) * 0.32;
      packed[p + 3] = 255 - shade * 0.67;
      const grain = (rand() - 0.5) * 13;
      const occlusion = 1 - Math.min(0.19, shade * 0.003);
      data[p] = data[p] * occlusion + grain;
      data[p + 1] = data[p + 1] * occlusion + grain;
      data[p + 2] = data[p + 2] * occlusion + grain;
    }
  }
  c.putImageData(image, 0, 0);
  return new Uint8Array(packed.buffer);
}

export function paintWorkshop() {
  const canvas = document.createElement('canvas');
  canvas.id = 'materials';
  canvas.width = 4 * size;
  canvas.height = 6 * size;
  const c = canvas.getContext('2d', { willReadFrequently: true, alpha: false });
  const rand = random(78194),
    b = brushes(c, rand);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const painters = {
    road: () => blocks(b, rand, 'road'),
    grass: () => meadow(b, rand, false, false),
    wall: () => blocks(b, rand, 'wall'),
    wood: () => grain(b, rand, false),
    roof: () => roofs(b, rand, false),
    plaster: () => mineral(b, rand, false),
    armor: () => engraving(c, b, rand),
    crest: () => weave(c, b, true, false),
    leaves: () => meadow(b, rand, true, false),
    bark: () => grain(b, rand, true),
    fabric: () => weave(c, b, false, false),
    dirt: () => mineral(b, rand, true),
    moss: () => meadow(b, rand, false, true),
    fur: () => coatFibers(b, rand),
    hair: () => locks(b, rand),
    gold: () => burnish(c, b, rand),
    skin: () => skin(b, rand),
    vanguard: () => weave(c, b, 0, false),
    wayfinder: () => weave(c, b, 1, false),
    starlight: () => weave(c, b, 2, false),
    dawn: () => weave(c, b, 3, false),
    rock: () => blocks(b, rand, 'rock'),
    leather: () => weave(c, b, false, true),
    thatch: () => roofs(b, rand, true),
  };
  for (const [key, tile] of Object.entries(surface)) {
    c.save();
    c.translate((tile % 4) * size, Math.floor(tile / 4) * size);
    c.beginPath();
    c.rect(0, 0, size, size);
    c.clip();
    painters[key]();
    c.fillStyle = b.wash(0, 0, 90, 256, '#ffcd731c', '#ffc46804', '#26355a25');
    c.fillRect(0, 0, size, size);
    c.restore();
  }
  return { canvas, packed: relief(c, rand) };
}
