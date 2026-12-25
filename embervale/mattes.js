// The colossal landmark of each region, painted once onto a card. Every one is made out of brushwork from the
// artwork itself: cut out, bent around a new shape and mixed with a new palette.
import * as T from './lib/three.module.min.js';
import { canvasOf } from './gallery.js';
import { random } from './realm.js';

const wide = 768,
  high = 512;
const { lerp, clamp, smoothstep: ease } = T.MathUtils;
const luma = (c) => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15;

function easel(width = wide, height = high) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: true });
}
// Read a rectangle of a painting with smooth, repeating coordinates. Colours run from 0 to 1.
const swatch = (name, rect) => reader(canvasOf(name, rect));
function reader(canvas) {
  const { width: w, height: h } = canvas,
    { data } = canvas.getContext('2d').getImageData(0, 0, w, h);
  return (u, v, out) => {
    const x = (u - Math.floor(u)) * w,
      y = (v - Math.floor(v)) * h,
      a = Math.floor(x),
      b = Math.floor(y),
      fx = x - a,
      fy = y - b;
    const at = (i, j) => ((j % h) * w + (i % w)) * 4;
    const p = at(a, b),
      q = at(a + 1, b),
      r = at(a, b + 1),
      s = at(a + 1, b + 1);
    for (let k = 0; k < 4; k++)
      out[k] = lerp(lerp(data[p + k], data[q + k], fx), lerp(data[r + k], data[s + k], fx), fy) / 255;
    return out;
  };
}
// Fill a card pixel by pixel, a few rows at a time. The painter gets a place on the card from the top left
// and mixes into `out`.
function* paint(painter) {
  const c = easel(),
    image = c.createImageData(wide, high),
    out = [0, 0, 0, 0];
  for (let y = 0; y < high; y++) {
    if (y % 12 === 0) yield;
    for (let x = 0; x < wide; x++) {
      out[3] = 0;
      painter(x / wide, y / high, out);
      const i = (y * wide + x) * 4;
      for (let k = 0; k < 4; k++) image.data[i + k] = out[k] * 255;
    }
  }
  c.putImageData(image, 0, 0);
  return c;
}
// Look up how far inside an outline a place lies. Drawing it small gives the edge a brush's softness.
function stencil(points, soft = 4) {
  const c = easel(wide / soft, high / soft);
  c.beginPath();
  for (const [x, y] of points) c.lineTo((x * wide) / soft, (y * high) / soft);
  c.fill();
  const { width: w, height: h } = c.canvas,
    { data } = c.getImageData(0, 0, w, h);
  const alpha = (x, y) => data[(clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)) * 4 + 3] / 255;
  return (u, v) => {
    const x = u * w - 0.5,
      y = v * h - 0.5,
      a = Math.floor(x),
      b = Math.floor(y);
    return lerp(
      lerp(alpha(a, b), alpha(a + 1, b), x - a),
      lerp(alpha(a, b + 1), alpha(a + 1, b + 1), x - a),
      y - b,
    );
  };
}
// Mix a palette of evenly spaced colours by value.
function palette(...hexes) {
  const steps = hexes.map((hex) => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]);
  return (value, out) => {
    const t = clamp(value, 0, 1) * (steps.length - 1),
      i = Math.min(steps.length - 2, Math.floor(t));
    for (let k = 0; k < 3; k++) out[k] = lerp(steps[i][k], steps[i + 1][k], t - i);
    return out;
  };
}
const blendTo = (out, c, amount) => {
  for (let k = 0; k < 3; k++) out[k] = lerp(out[k], c[k], amount);
};
// Coordinates traced on an enlarged crop, brought into the 0 to 1 space of a card.
const traced = (points, x, y, w, h) => points.map(([a, b]) => [(a - x) / w, (b - y) / h]);
// Pixels of a painting as fractions.
const crop = (x, y, w, h, across, down) => [x / across, y / down, w / across, h / down];

// Hearthvale: the citadel from the panorama, brought closer.
function* citadel() {
  const art = swatch('horizon', crop(0, 170, 700, 420, 2172, 724));
  const inside = stencil(
    traced(
      [
        [0, 335],
        [30, 300],
        [60, 272],
        [90, 296],
        [138, 262],
        [148, 228],
        [158, 246],
        [168, 218],
        [180, 240],
        [195, 172],
        [207, 232],
        [230, 226],
        [236, 180],
        [246, 200],
        [262, 160],
        [274, 112],
        [286, 134],
        [298, 90],
        [308, 34],
        [319, 90],
        [327, 140],
        [337, 160],
        [346, 142],
        [356, 186],
        [370, 196],
        [378, 166],
        [388, 206],
        [405, 226],
        [415, 200],
        [425, 242],
        [468, 262],
        [480, 238],
        [492, 270],
        [530, 304],
        [578, 304],
        [588, 282],
        [602, 312],
        [660, 344],
        [700, 362],
        [700, 440],
        [0, 440],
      ],
      0,
      20,
      700,
      420,
    ),
  );
  return yield* paint((u, v, out) => {
    art(u, v, out);
    out[3] = inside(u, v);
  });
}

// Amberwood: the great lantern tree of the night painting, in its autumn leaves.
function* worldTree() {
  const art = swatch('moonrise', crop(330, 90, 640, 427, 2172, 724));
  const place = (points) => stencil(traced(points, 80, 10, 640, 427), 6);
  const crown = place([
    [146, 182],
    [190, 128],
    [236, 88],
    [300, 48],
    [352, 30],
    [420, 34],
    [500, 62],
    [560, 112],
    [622, 154],
    [604, 192],
    [560, 206],
    [510, 236],
    [420, 236],
    [404, 262],
    [420, 300],
    [470, 340],
    [540, 362],
    [640, 402],
    [720, 440],
    [80, 440],
    [150, 372],
    [240, 326],
    [320, 296],
    [342, 250],
    [310, 238],
    [214, 232],
    [160, 206],
  ]);
  const heart = place([
    [270, 150],
    [320, 104],
    [400, 80],
    [470, 110],
    [500, 150],
    [440, 180],
    [404, 210],
    [404, 262],
    [420, 300],
    [470, 340],
    [640, 412],
    [720, 440],
    [80, 440],
    [240, 340],
    [326, 306],
    [350, 250],
    [330, 204],
  ]);
  const leaves = palette(0x2c1530, 0x5e2030, 0xa63a1c, 0xd8681f, 0xf5a03a, 0xffd98a),
    bark = palette(0x21172e, 0x57362f, 0x9a6740, 0xe2b173, 0xfff0c8),
    hills = palette(0x1b2146, 0x3a4378, 0x6f6fa4, 0xb79db4, 0xf2cfae);
  const c = [0, 0, 0];
  return yield* paint((u, v, out) => {
    art(u, v, out);
    const light = luma(out),
      lamp = ease(out[0], 0.62, 0.9) * (1 - ease(v, 0.5, 0.56));
    // The leaves are far brighter than the night between them, except where the moon lights the air.
    const air = 0.22 * (1 - ease(u, 0.12, 0.42));
    const key = ease(out[2] + out[0] * 0.6, 0.56 + air, 0.8 + air);
    leaves(light * 1.5 + 0.02, c);
    const trunk = ease(out[0] / (out[2] + 0.05), 0.42, 0.72) * ease(v, 0.36, 0.42);
    const mixed = [...c];
    blendTo(mixed, bark(light * 1.25 + 0.05, c), trunk);
    blendTo(mixed, hills(light * 1.9, c), ease(v, 0.68, 0.76) * (1 - trunk * 0.6));
    blendTo(mixed, [1, 0.9, 0.62], lamp);
    for (let k = 0; k < 3; k++) out[k] = mixed[k];
    out[3] = crown(u, v) * Math.max(heart(u, v), key);
  });
}

// Mistfen: a king of the first dwarves in weathered stone, waist deep in the marsh.
function* drownedKing() {
  const art = swatch('heroes', crop(1330, 165, 444, 540, 1774, 887)),
    wall = swatch('materials', [0.67, 0.003, 0.326, 0.328]),
    moss = swatch('materials', [0.67, 0.67, 0.326, 0.326]),
    cliff = swatch('moonrise', crop(560, 440, 260, 120, 2172, 724));
  const stone = palette(0x122a34, 0x2f5560, 0x5f8a8c, 0xa9beaa, 0xf4e2bb),
    green = palette(0x12342c, 0x2f6a48, 0x8fae58);
  const c = [0, 0, 0, 0],
    grain = [0, 0, 0, 0];
  const span = 0.548;
  return yield* paint((u, v, out) => {
    // He stands behind a crag that has grown up to his knees, so nothing of him ends in the air.
    const chip = luma(wall(v * 1.9, u * 2.3, grain)) - 0.4,
      brow = 0.7 + 1.5 * Math.max(0, Math.abs(u - 0.49) - 0.09) ** 1.35 + 0.02 * Math.sin(u * 39)
        + 0.013 * Math.sin(u * 91) + chip * 0.05,
      crag = ease(v, brow, brow + 0.014);
    const x = (u - 0.5) / span + 0.5;
    let solid = 0;
    if (x > 0.005 && x < 0.995) {
      art(x, v * 0.985, out);
      solid = ease(out[3], 0.72, 0.95);
    }
    if (!solid && !crag) return void (out[3] = 0);
    // One colour of rock keeps the carving and loses the cloth. Courses of masonry show through.
    const carved = Math.max(luma(out), out[0] * 0.62);
    const course = luma(wall(u * 3.4, v * 2.6, grain));
    const lit = ease(x, 0.1, 0.95) * 0.16;
    stone(carved * 0.86 + (course - 0.4) * 0.26 + lit, c);
    out[0] = c[0];
    out[1] = c[1];
    out[2] = c[2];
    const leaf = luma(moss(u * 7, v * 5, grain));
    const damp = ease(v + leaf * 0.5 + 0.2 * Math.sin(u * 31 + v * 9), 0.86, 1.12);
    blendTo(out, green(leaf * 1.5, c), damp * 0.8);
    if (crag) {
      const face = luma(cliff(u * 1.7, v * 1.9, grain)),
        turf = ease(0.05 - (v - brow) + chip * 0.12, 0, 0.05);
      blendTo(out, stone(face * 1.25 + chip * 0.4 + (u - 0.5) * 0.25 - 0.08, c), crag);
      blendTo(out, green(leaf * 1.7, c), crag * Math.max(turf, 0.5 * ease(leaf + chip, 0.4, 0.6)));
    }
    out[3] = Math.max(solid, crag);
  });
}

// The Ash March: a mountain wrapped in old lava, with a plume built out of sunset clouds.
function* volcano() {
  const rock = swatch('materials', [0.003, 0.337, 0.326, 0.326]),
    chalk = swatch('materials', [0.67, 0.337, 0.326, 0.326]);
  const slate = palette(0x10131f, 0x272d42, 0x4b5268, 0x837d8c, 0xd9a88e),
    fire = palette(0x5a1410, 0xc8300c, 0xff7a1c, 0xffd268);
  const summit = 0.4,
    c = [0, 0, 0, 0],
    grain = [0, 0, 0, 0];
  const streams = [
    [-0.02, 0.05, 0.02, 0.62],
    [0.035, 0.16, 0.013, 0.42],
    [-0.05, -0.2, 0.011, 0.5],
    [0.05, 0.36, 0.008, 0.3],
  ];
  const cone = yield* paint((u, v, out) => {
    const down = (v - summit) / (1 - summit),
      x = u - 0.5;
    if (down < -0.04) return;
    const t = Math.max(0, down);
    const half = 0.062 + 0.12 * t + 0.32 * t ** 1.6;
    const around = Math.asin(clamp(x / (half * 1.06), -1, 1));
    // Bark, fanned out from the crater, has the ribs and gullies of a cooled flow.
    const ridge = luma(rock(around * 0.62 + 0.3, t ** 0.7 * 1.15, grain));
    const chip = luma(chalk(around * 1.3, t * 2.2, grain)) - 0.7;
    const rough = 0.012 * Math.sin(t * 19 + Math.sign(x)) + 0.006 * Math.sin(t * 47) + chip * 0.03;
    const lip = 0.018 * Math.sin(u * 95) + 0.014 * Math.sin(u * 41) - 0.03 * (Math.abs(x) / 0.06) ** 2;
    out[3] = ease(half + rough - Math.abs(x), 0, 0.008) * ease(down - lip, 0, 0.012);
    if (!out[3]) return;
    slate(0.08 + ridge * 1.1 + chip * 0.9 + 0.2 * Math.sin(around) * (0.4 + ridge), out);
    let heat = 0,
      halo = 0;
    for (const [from, drift, width, length] of streams) {
      const path = from + drift * t + 0.012 * Math.sin(t * 26 + from * 90) + (ridge - 0.25) * 0.03;
      const off = Math.abs(x - path) / (width * Math.max(0.2, 1.1 - t / length / 1.4) + 0.002),
        fade = 1 - ease(t, length * 0.7, length);
      heat = Math.max(heat, (1 - ease(off, 0.35, 1)) * fade);
      halo = Math.max(halo, Math.exp(-off * 0.55) * fade);
    }
    // Embers still show in the deepest cracks near the top.
    heat = Math.max(heat, (1 - ease(ridge, 0.08, 0.17)) * (1 - ease(t, 0.05, 0.36)));
    blendTo(out, fire(0.3, c), halo * 0.42);
    blendTo(out, fire(heat * 0.95, c), heat);
  });
  // Stamp billows from the panorama along the wind, small and burning first, then broad and grey.
  const card = easel(),
    r = random(77);
  const ash = palette(0x1c1e30, 0x3c3d54, 0x71697c, 0xb08f8f, 0xf0bb90),
    glow = palette(0x4a1d20, 0xb0421f, 0xff9a48, 0xffe0a0);
  const puffs = [ash, glow].map((tones) => {
    const c = easel(200, 160);
    c.drawImage(canvasOf('horizon', crop(1672, 145, 200, 160, 2172, 724)), 0, 0);
    const image = c.getImageData(0, 0, 200, 160),
      p = [0, 0, 0];
    for (let i = 0; i < 32000; i++) {
      const j = i * 4,
        x = (i % 200) / 100 - 1,
        y = Math.floor(i / 200) / 80 - 1;
      for (let k = 0; k < 3; k++) p[k] = image.data[j + k] / 255;
      const light = luma(p);
      tones((light - 0.42) * 1.75, p);
      for (let k = 0; k < 3; k++) image.data[j + k] = p[k] * 255;
      image.data[j + 3] = 255 * (1 - ease(Math.hypot(x, y) + (0.6 - light) * 0.7, 0.55, 0.92));
    }
    c.putImageData(image, 0, 0);
    return c.canvas;
  });
  for (let k = 26; k >= 0; k--) {
    const t = k / 26,
      size = 74 + 150 * t;
    card.save();
    card.translate(384 + 250 * t ** 1.5 + (r() - 0.5) * 34, 200 - 165 * t ** 0.8 + (r() - 0.5) * 22);
    card.scale(r() > 0.5 ? 1 : -1, 1);
    card.rotate((r() - 0.5) * 0.9);
    card.globalAlpha = 0.95 - 0.6 * t;
    card.drawImage(puffs[Number(t < 0.13)], -size / 2, -size * 0.42, size, size * 0.84);
    card.restore();
  }
  card.drawImage(cone.canvas, 0, 0);
  // The plume thins out before it meets the edge of the card.
  const thin = card.createLinearGradient(0, 0, 0, 110);
  thin.addColorStop(0, '#0000');
  thin.addColorStop(1, '#000');
  card.globalCompositeOperation = 'destination-in';
  card.fillStyle = thin;
  card.fillRect(0, 0, wide, high);
  return card;
}

// Violet Reach: a crown of crystal on a drowned crag, ringed with gold.
function* crystalSpire() {
  const card = easel(),
    r = random(31);
  const shard = (x, base, h, w, lean, tones) => {
    const c = card;
    c.save();
    c.translate(x, base);
    c.rotate(lean);
    const top = -h,
      neck = -h * 0.8,
      waist = -h * 0.28;
    const faces = [
      [-1, -0.42, tones[0]],
      [-0.42, 0.3, tones[1]],
      [0.3, 0.74, tones[2]],
      [0.74, 1, tones[3]],
    ];
    for (const [a, b, tone] of faces) {
      const fill = c.createLinearGradient(0, top, 0, 0);
      fill.addColorStop(0, tone[0]);
      fill.addColorStop(0.45, tone[1]);
      fill.addColorStop(1, tone[2]);
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(w * 0.12, top);
      c.lineTo(b * w * 0.82, neck + 14 * b * b);
      c.lineTo(b * w, waist);
      c.lineTo(b * w * 0.7, 0);
      c.lineTo(a * w * 0.7, 0);
      c.lineTo(a * w, waist);
      c.lineTo(a * w * 0.82, neck + 14 * a * a);
      c.fill();
    }
    // Inner fractures and a bright leading edge.
    c.lineCap = 'round';
    for (let k = 0; k < h / 9; k++) {
      const y = -r() * h * 0.86,
        q = (r() - 0.5) * 1.5 * w,
        l = (0.05 + 0.16 * r()) * h;
      c.strokeStyle = r() > 0.4 ? 'rgba(255,226,255,.28)' : 'rgba(40,24,110,.3)';
      c.lineWidth = 0.6 + 2.2 * r();
      c.beginPath();
      c.moveTo(q, y);
      c.lineTo(q * 0.8 + (r() - 0.5) * w * 0.4, y - l);
      c.stroke();
    }
    for (const [q, alpha] of [
      [-0.42, 0.5],
      [0.3, 0.95],
    ]) {
      c.strokeStyle = 'rgba(255,240,226,' + alpha + ')';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(w * 0.12, top);
      c.lineTo(q * w * 0.82, neck + 14 * q * q);
      c.lineTo(q * w, waist);
      c.lineTo(q * w * 0.8, waist * 0.3);
      c.stroke();
    }
    c.restore();
  };
  const amethyst = [
      ['#b9a2ff', '#5a49c4', '#2b3a86'],
      ['#e2b8ff', '#9a5fe0', '#4b46a0'],
      ['#fff0d0', '#f0a8dc', '#8a68c8'],
      ['#ffd9a8', '#c878c8', '#5a4ca8'],
    ],
    sapphire = [
      ['#8fd0f4', '#3c62bc', '#23407c'],
      ['#b8e4ff', '#5c8ae0', '#35559c'],
      ['#fff4dc', '#b8b8f4', '#6a80c8'],
      ['#ffdcb4', '#9a90dc', '#4c58a4'],
    ];
  const cluster = [
    [250, 470, 150, 17, -0.42, sapphire],
    [520, 470, 162, 18, 0.4, amethyst],
    [292, 478, 224, 25, -0.27, amethyst],
    [478, 478, 236, 26, 0.25, sapphire],
    [330, 482, 300, 30, -0.13, sapphire],
    [438, 482, 326, 31, 0.11, amethyst],
    [384, 490, 462, 47, 0.01, amethyst],
    [352, 494, 206, 25, -0.08, amethyst],
    [420, 494, 178, 23, 0.1, sapphire],
    [300, 498, 118, 17, -0.3, sapphire],
    [474, 498, 126, 17, 0.32, amethyst],
  ];
  // Two broken orbits of gold pass behind the tallest crystal and in front of it.
  const orbit = (y, rx, ry, tilt, from, to) => {
    for (const [colour, width] of [
      ['#5c3828', 6],
      ['#d99a4a', 4],
      ['#ffe9ac', 1.4],
    ]) {
      card.strokeStyle = colour;
      card.lineWidth = width;
      card.beginPath();
      card.ellipse(386, y, rx, ry, tilt, from, to);
      card.stroke();
    }
  };
  orbit(166, 118, 25, -0.14, Math.PI, Math.PI * 1.94);
  orbit(238, 158, 33, 0.12, Math.PI * 1.05, Math.PI * 2);
  cluster.forEach((s) => shard(...s));
  orbit(166, 118, 25, -0.14, 0, Math.PI);
  orbit(238, 158, 33, 0.12, 0, Math.PI * 0.9);
  for (let k = 0; k < 13; k++) {
    const a = k * 2.4;
    const h = 16 + 5 * (k % 4);
    shard(384 + 190 * Math.cos(a) * (0.7 + 0.3 * r()), 170 + 120 * Math.sin(a), h, 5, r() - 0.5, amethyst);
  }
  // The brush of the plaster and the chips of cut stone take the ruler out of the facets.
  const brush = swatch('materials', [0.67, 0.337, 0.326, 0.326]),
    cliff = swatch('moonrise', crop(560, 440, 260, 120, 2172, 724));
  const drawn = reader(card.canvas),
    rock = palette(0x1b1c48, 0x3a4078, 0x6d72ac, 0xc79fc4, 0xffdcb4);
  const p = [0, 0, 0, 0],
    q = [0, 0, 0];
  return yield* paint((u, v, out) => {
    const wash = luma(brush(u * 1.7, v * 1.2, p)) - 0.72,
      chip = luma(brush(v * 2.3, u * 2.9, p)) - 0.72;
    drawn(clamp(u + wash * 0.02, 0, 0.998), clamp(v + chip * 0.02, 0, 0.997), out);
    const stroke = 0.94 + wash * 1.3 + chip * 0.9;
    for (let k = 0; k < 3; k++) out[k] = clamp((out[k] * stroke) / Math.max(0.1, out[3]), 0, 1);
    // The crag they grew from.
    const slope = 0.8 + 0.42 * Math.abs(u - 0.5) + 0.02 * Math.sin(u * 37) + 0.012 * Math.sin(u * 83);
    const ground = ease(v + chip * 0.08, slope, slope + 0.012);
    if (ground) {
      const face = luma(cliff(u * 1.4, v * 2.4, p));
      blendTo(out, rock(face * 1.5 + chip * 0.8 + (u - 0.5) * 0.2, q), ground);
      out[3] = Math.max(out[3], ground);
    }
  });
}

// Frostcrown: the snowy range of the panorama, drawn up into one tremendous summit.
function* icePeak() {
  const art = swatch('horizon', crop(1722, 345, 450, 160, 2172, 724)),
    chalk = swatch('materials', [0.67, 0.337, 0.326, 0.326]);
  const ridge = [
    [0, 334],
    [70, 322],
    [140, 296],
    [205, 284],
    [262, 260],
    [292, 266],
    [330, 238],
    [368, 224],
    [402, 208],
    [430, 224],
    [458, 239],
    [498, 238],
    [540, 262],
    [590, 254],
    [645, 227],
    [690, 246],
  ];
  const inside = stencil(
    traced(
      [
        ...ridge.map(([x, y]) => [x + 60, y - 1]),
        [750, 262],
        [750, 360],
        [300, 360],
      ],
      300,
      195,
      450,
      160,
    ),
    3,
  );
  const cold = palette(0x1d3566, 0x3f69a4, 0x7fa9d8, 0xd2e6f8, 0xfffaf0);
  const c = [0, 0, 0, 0];
  return yield* paint((u, v, out) => {
    // Pull the middle upward, and let the shoulders fall away.
    const chip = luma(chalk(u * 2.6 + v, v * 1.9, c)) - 0.72;
    const x = u + chip * 0.03,
      y = v + chip * 0.05;
    art(clamp(x, 0, 0.998), clamp(y, 0, 0.99), out);
    const light = luma(out),
      rosy = ease(out[0] - out[2], -0.12, 0.2);
    cold((light - 0.36) * 1.75 + chip * 0.9, c);
    blendTo(out, c, 0.86 - rosy * 0.4);
    // Both shoulders run down to the foot in broken ridges before the card ends.
    const brim = Math.min(u, 1 - u),
      ragged = 0.028 * Math.sin(u * 43) + 0.017 * Math.sin(u * 101 + 1) + 0.009 * Math.sin(u * 223)
        + chip * 0.14,
      flank = 0.99 - 3.2 * brim + ragged;
    out[3] = inside(x, y) * ease(v, flank, flank + 0.014);
  });
}

// Works on a painting for so many milliseconds and answers its canvas once it is finished. It is kept:
// whoever returns to the menu and enters again finds it ready.
export const mattes = [citadel, worldTree, drownedKing, volcano, crystalSpire, icePeak].map((draw) => {
  let work, done;
  return (time = Infinity) => {
    if (!done) work ??= draw();
    const until = performance.now() + time;
    while (!done) {
      const step = work.next();
      // Its sketches are heavy: whoever holds on to the finished work holds on to them.
      if (step.done) [done, work] = [step.value.canvas, null];
      else if (performance.now() > until) return null;
    }
    return done;
  };
});
