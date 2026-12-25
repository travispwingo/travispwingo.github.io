// Sprites for everything that grows. Each cell is painted once from single leaves, blades and petals whose
// brushwork comes from the painted canopy and plaster tiles, so the woods share the look of the artwork.
import * as T from './lib/three.module.min.js';
import { random } from './realm.js';
import { canvasOf } from './gallery.js';
import { fade, greens, leafStamp, palettes, stampAt, surfaceOf, tau, wash } from './leafstamp.js';
import { needles } from './needles.js';
import { once } from './steps.js';
import {
  blades,
  broadleaf,
  bush,
  fern,
  foxglove,
  litter,
  posy,
  toadstools,
  twigs,
  undergrowth,
} from './plantpaint.js';

// Small screens get a lighter sheet, and no multisampling. Painters always work in a 512-unit cell.
export const compact = globalThis.innerWidth < 760;
const cell = compact ? 512 : 640;
const columns = 4,
  rows = 5.5;
export const sheetSize = [cell * columns, cell * rows];
const [wide, tall] = sheetSize;
// [x, y, w, h] in cells of the sheet, measured from the top left.
export const sprite = {
  oak: [0, 0, 1, 1],
  rust: [1, 0, 1, 1],
  maple: [2, 0, 1, 1],
  birch: [3, 0, 1, 1],
  // Half a bough each, twice as fine as the rest.
  spruce: [0, 1, 1, 2],
  snowbough: [1, 1, 1, 2],
  willow: [2, 1, 0.5, 1],
  wisteria: [2.5, 1, 0.5, 1],
  violet: [3, 1, 1, 1],
  tuft: [0, 5, 1, 0.5],
  tuftB: [1, 5, 1, 0.5],
  sedge: [1, 4, 1, 1],
  fern: [2, 2, 1, 1],
  daisy: [3, 2, 0.5, 0.5],
  bell: [3.5, 2, 0.5, 0.5],
  poppy: [3, 2.5, 0.5, 0.5],
  lily: [3.5, 2.5, 0.5, 0.5],
  litter: [0, 3, 1, 1],
  twigs: [1, 3, 1, 1],
  moss: [2, 3, 0.5, 1],
  ivy: [2.5, 3, 0.5, 1],
  clover: [3, 3, 0.5, 0.5],
  berries: [3.5, 3, 0.5, 0.5],
  thorn: [3, 3.5, 0.5, 0.5],
  crystal: [3.5, 3.5, 0.5, 0.5],
  bush: [0, 4, 1, 1],
  turf: [2, 5, 1, 0.5],
  plume: [3, 5, 1, 0.5],
  thicket: [2, 4, 1, 1],
  bark: [3, 4, 0.25, 1],
  foxglove: [3.25, 4, 0.25, 1],
  toadstool: [3.5, 4, 0.5, 0.5],
  dock: [3.5, 4.5, 0.5, 0.5],
};
// A few pixels of clear gutter stop neighbouring sprites from bleeding into each other.
export function spriteUV([x, y, w, h], u, v) {
  const inset = 5 * (1 - 2 * u),
    up = 5 * (1 - 2 * v);
  return [(x + w * u) / columns + inset / wide, 1 - (y + h * (1 - v)) / rows + up / tall];
}

// Lay a whole bough back to front. Leaves gather into a few sprays, each with its own shadow and its own
// sunlit shoulder, so the clump keeps big readable shapes under all the small leaves.
function cluster(c, rand, grit, kind, tones, { length = 54 } = {}) {
  const layers = tones.map((tone) => [0, 1, 2].map(() => leafStamp(kind, tone, grit, rand)));
  c.strokeStyle = '#2b1a26';
  for (let i = 0; i < 11; i++) {
    const a = i * 2.39996,
      r = 150 + rand() * 70;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(256, 270);
    c.quadraticCurveTo(
      256 + Math.cos(a) * r * 0.3,
      256 + Math.sin(a) * r * 0.7,
      256 + Math.cos(a) * r,
      256 + Math.sin(a) * r,
    );
    c.stroke();
  }
  const leaf = (level, x, y, angle, size) =>
    stampAt(
      c,
      layers[Math.max(0, Math.min(layers.length - 1, level))][Math.floor(rand() * 3)],
      x,
      y,
      size,
      angle,
      0.7 + rand() * 0.4,
    );
  // A ragged mat of shadow leaves holds the clump together.
  for (let i = 0; i < 120; i++) {
    const a = i * 2.39996,
      reach = 176 + 34 * Math.sin(a * 5) + 20 * Math.sin(a * 3 + 1);
    const r = Math.sqrt((i + 0.5) / 120) * reach - 20;
    leaf(0, 256 + Math.cos(a) * r, 256 + Math.sin(a) * r, a + Math.PI / 2 + (rand() - 0.5) * 1.6, length);
  }
  const sprays = Array.from({ length: 15 }, (_, i) => {
    const a = i * 2.39996 + 0.6,
      r = Math.sqrt((i + 0.3) / 15) * 168;
    return [256 + Math.cos(a) * r, 262 + Math.sin(a) * r, 52 + rand() * 24];
  }).sort((a, b) => b[1] - a[1]);
  for (const [x, y, size] of sprays) {
    const shade = c.createRadialGradient(x + 7, y + 14, size * 0.2, x + 7, y + 14, size * 1.15);
    shade.addColorStop(0, '#06141ecc');
    shade.addColorStop(1, '#06141e00');
    wash(c, 512, 512, 'source-atop', 0.72, shade);
    const lift = y < 200 ? 1 : 0;
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 13 - k * 3; i++) {
        const a = -Math.PI / 2 + (rand() - 0.5) * (5.6 - k * 1.5),
          d = size * (0.9 - k * 0.28) * (0.4 + rand() * 0.6);
        leaf(
          k + (rand() < 0.5 ? lift : 0),
          x + Math.cos(a) * d - k * 4,
          y + Math.sin(a) * d * 0.85 - k * 7,
          a + Math.PI / 2 + (rand() - 0.5) * 1.3,
          length * (0.78 + rand() * 0.42) * (1 - k * 0.07),
        );
      }
  }
  wash(c, 512, 512, 'source-atop', 1, fade(c, 512, ['#ffe9a01c', '#ffe9a000', '#07142c70']));
}
// Long strands hang from the top edge of a half cell. Blossom swells where the strand is thickest.
function strands(c, rand, grit, tones, kind, { size = 34, blossom } = {}) {
  const stamps = tones.map((tone) => leafStamp(kind, tone, grit, rand));
  for (let i = 0; i < 17; i++) {
    const x = 22 + ((i * 5) % 17) * 13.2 + rand() * 7,
      length = 250 + rand() * 240 - Math.abs(x - 128) * 0.5,
      bend = (rand() - 0.5) * 34;
    const depth = Math.min(tones.length - 1, Math.floor((i / 17) * tones.length));
    const start = 4 + (i % 4) * 14 + rand() * 12;
    c.globalAlpha = 1;
    c.strokeStyle = tones[0][0];
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(x, start);
    c.quadraticCurveTo(x + bend, length * 0.5, x + bend * 0.7, length);
    c.stroke();
    for (let y = start; y < length; y += blossom ? 8 : 10) {
      const t = y / length,
        px = x + bend * (2 * t * (1 - t) + 0.7 * t * t);
      if (blossom && t > 0.2) {
        const r = 12 * Math.sin(Math.PI * Math.min(1, 0.32 + t * 0.68)) + 2.5;
        for (const [o, tone] of blossom.slice(depth, depth + 3).entries()) {
          c.fillStyle = tone;
          c.beginPath();
          c.ellipse(
            px + (rand() - 0.5) * r * 1.5 - o * 1.6,
            y + (rand() - 0.5) * 8 - o * 2,
            r * (0.62 - o * 0.15),
            r * (0.5 - o * 0.12),
            rand() * 3,
            0,
            tau,
          );
          c.fill();
        }
        continue;
      }
      for (const s of [-1, 1])
        stampAt(
          c,
          stamps[depth],
          px,
          y,
          size * (1.15 - t * 0.55),
          Math.PI + s * (0.4 + rand() * 0.45),
          blossom ? 0.8 : 0.5,
        );
    }
  }
  wash(c, 256, 512, 'source-atop', 1, fade(c, 512, ['#06182a90', '#06182a10', '#fff0b024']));
}

// Ivy climbs from the foot of a trunk in branching runners, green in the shade and rusty where it is old.
function ivy(c, rand, grit) {
  const stamps = [greens[0], greens[1], greens[2], palettes.maple[1], palettes.rust[2]].map((tone) =>
    leafStamp('maple', tone, grit, rand),
  );
  for (let i = 0; i < 7; i++) {
    let x = 74 + i * 18,
      y = 512,
      a = -Math.PI / 2 + (rand() - 0.5) * 0.7;
    const steps = 12 + rand() * 22;
    for (let k = 0; k < steps; k++) {
      const u = Math.max(42, Math.min(214, x + Math.cos(a) * 14)),
        v = y + Math.sin(a) * 14;
      c.strokeStyle = '#3a2526';
      c.lineWidth = 3.4 * (1 - k / steps) + 1;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(u, v);
      c.stroke();
      [x, y] = [u, v];
      a += (rand() - 0.5) * 0.75 + (-Math.PI / 2 - a) * 0.2;
      const old = rand() < 0.2 ? 3 + Math.floor(rand() * 2) : Math.floor(rand() * 3);
      for (const s of [-1, 1])
        stampAt(c, stamps[old], x, y, 34 - k * 0.4 + rand() * 12, s * (1.1 + rand() * 1.1), 1);
    }
  }
  wash(c, 256, 512, 'source-atop', 1, fade(c, 512, ['#fff0a020', '#fff0a000', '#061826a0']));
}

const willow = [
  ['#08262e', '#123f40', '#275e4c', '#4c7f5c'],
  ['#103c3c', '#2a664a', '#5c8e52', '#98b66c'],
  ['#1f5442', '#4e8248', '#9cb45c', '#e6dc94'],
];
// Pale enough to take the colour of any zone's meadow, but still cool in the root and warm at the tip.
const straw = [
  ['#4a5f5a', '#7c9680', '#b8c8a0', '#fbf4d0'],
  ['#435650', '#6c8876', '#a2b894', '#efeabc'],
  ['#4c5c52', '#879678', '#c8c698', '#fbeec4'],
];

// Bark for the trunks of far trees: the painting itself, folded once so that it closes around the wood.
function bark(c) {
  const wood = canvasOf('materials', [0.004, 0.337, 0.16, 0.326], 128, 512);
  c.drawImage(wood, 0, 0, 65, 512);
  c.translate(128, 0);
  c.scale(-1, 1);
  c.drawImage(wood, 0, 0, 65, 512);
}

function* paintSheet() {
  const c = surfaceOf(wide, tall),
    grit = canvasOf('materials', [2 / 3, 1 / 3, 1 / 3, 1 / 3], 418, 418);
  const painters = {
    twigs,
    spruce: (b, r) => needles(b, r, false),
    snowbough: (b, r) => needles(b, r, true),
    bark,
    bush: (b, r) => bush(b, r, grit),
    thicket: (b, r) => bush(b, r, grit, true),
    foxglove,
    toadstool: toadstools,
    dock: (b, r) => broadleaf(b, r, grit),
    willow: (b, r) => strands(b, r, grit, willow, 'birch'),
    wisteria: (b, r) =>
      strands(b, r, grit, willow, 'birch', {
        size: 24,
        blossom: ['#2c2a72', '#5a55ac', '#9488d6', '#cfc0f4', '#fbf0fa'],
      }),
    moss: (b, r) => strands(b, r, grit, willow.slice(0, 2), 'star', { size: 22 }),
    ivy: (b, r) => ivy(b, r, grit),
    tuft: (b, r) => blades(b, r, 120, straw, { ground: 256, height: 238, lean: 150, width: 11 }),
    tuftB: (b, r) =>
      blades(b, r, 92, straw, {
        ground: 256,
        height: 246,
        lean: 120,
        width: 9,
        seeds: ['#e6c98a', '#a98a5a'],
      }),
    sedge: (b, r) =>
      blades(b, r, 40, straw, {
        ground: 512,
        height: 500,
        lean: 110,
        width: 12,
        seeds: ['#ecd292', '#a07a48', '#c9a264'],
      }),
    fern,
    // Short, soft grass for the lawn under everything, and long grass that bows at the tips.
    turf: (b, r) => blades(b, r, 150, straw, { ground: 256, height: 190, lean: 190, width: 15, soft: true }),
    plume: (b, r) => blades(b, r, 84, straw, { ground: 256, height: 250, lean: 230, width: 13, soft: true }),
    litter: (b, r) => litter(b, r, grit),
  };
  for (const kind of ['daisy', 'bell', 'poppy', 'lily']) painters[kind] = (b, r) => posy(b, r, kind);
  for (const kind of ['clover', 'berries', 'thorn', 'crystal'])
    painters[kind] = (b, r) => undergrowth(b, r, grit, kind);
  const shapes = { oak: 'oak', rust: 'oak', maple: 'maple', birch: 'birch', violet: 'star' };
  for (const [kind, shape] of Object.entries(shapes))
    painters[kind] = (b, r) =>
      cluster(b, r, grit, shape, palettes[kind], { length: { birch: 44, maple: 60 }[kind] || 54 });
  for (const [i, [key, [x, y, w, h]]] of Object.entries(sprite).entries()) {
    c.save();
    c.translate(x * cell, y * cell);
    c.beginPath();
    c.rect(2, 2, w * cell - 4, h * cell - 4);
    c.clip();
    c.scale(cell / 512, cell / 512);
    painters[key](c, random(811 + i * 97));
    c.restore();
    yield;
  }
  return c;
}

// Carry the pigment of each sprite into its transparent surroundings. Without it, the smaller mip levels
// average in black and every distant tree grows a dark outline.
function* spreadPigment(c) {
  const under = surfaceOf(wide, tall);
  under.imageSmoothingQuality = 'high';
  for (const n of [8, 32, 128, 256]) {
    const small = surfaceOf(n * columns, n * rows),
      thick = surfaceOf(n * columns, n * rows);
    small.drawImage(c.canvas, 0, 0, n * columns, n * rows);
    // Six coats cover. They are laid on while the picture is small.
    for (let i = 0; i < 6; i++) thick.drawImage(small.canvas, 0, 0);
    under.drawImage(thick.canvas, 0, 0, wide, tall);
    yield;
  }
  under.drawImage(c.canvas, 0, 0);
  yield;
  const alpha = c.getImageData(0, 0, wide, tall).data;
  yield;
  const pixels = under.getImageData(0, 0, wide, tall).data;
  yield;
  for (let i = 3; i < pixels.length; i += 4) pixels[i] = alpha[i];
  return new Uint8Array(pixels.buffer);
}

// Thin leaves vanish when a sprite shrinks, because averaged alpha falls below the cut. Build the mip levels
// by hand and lift the alpha of every sprite until it covers as much of its cell as the full-size painting.
function* mipChain(base) {
  const levels = [{ data: base, width: wide, height: tall }];
  const covered = (data, width, [x, y, w, h], tally) => {
    tally.fill(0);
    const unit = width / columns;
    for (let v = Math.ceil(y * unit); v < Math.floor((y + h) * unit); v++)
      for (let u = Math.ceil(x * unit); u < (x + w) * unit; u++) tally[data[(v * width + u) * 4 + 3]]++;
    return tally.reduce((sum, n) => sum + n, 0);
  };
  const cells = Object.values(sprite),
    tally = new Uint32Array(256);
  const share = [];
  for (const cut of cells) {
    const total = covered(base, wide, cut, tally);
    share.push(tally.subarray(128).reduce((sum, n) => sum + n, 0) / total);
    if (share.length % 8 === 0) yield;
  }
  while (levels.at(-1).width > 1 || levels.at(-1).height > 1) {
    const { data: from, width: across, height: down } = levels.at(-1),
      width = Math.max(1, across >> 1),
      height = Math.max(1, down >> 1),
      right = across > 1 ? 4 : 0,
      below = down > 1 ? across * 4 : 0,
      data = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y++) {
      if (y % 256 === 255) yield;
      for (let x = 0; x < width; x++) {
        const a = (y * 2 * across + x * 2) * 4,
          b = a + below,
          to = (y * width + x) * 4;
        for (let k = 0; k < 4; k++)
          data[to + k] = (from[a + k] + from[a + right + k] + from[b + k] + from[b + right + k] + 2) >> 2;
      }
    }
    yield;
    if (width >= 64)
      cells.forEach((cut, i) => {
        let left = covered(data, width, cut, tally) * share[i],
          level = 255;
        while (level > 32 && (left -= tally[level]) > 0) level--;
        if (level >= 128) return;
        const unit = width / columns,
          [x, y, w, h] = cut;
        for (let v = Math.ceil(y * unit); v < Math.floor((y + h) * unit); v++)
          for (let u = Math.ceil(x * unit); u < (x + w) * unit; u++) {
            const p = (v * width + u) * 4 + 3;
            data[p] = Math.min(255, (data[p] * 128) / level);
          }
      });
    levels.push({ data, width, height });
    yield;
  }
  return levels;
}

function* paint(sheet) {
  const pixels = yield* spreadPigment(yield* paintSheet());
  sheet.image = { data: pixels, width: wide, height: tall };
  sheet.mipmaps = yield* mipChain(pixels);
  sheet.colorSpace = T.SRGBColorSpace;
  sheet.flipY = true;
  sheet.generateMipmaps = false;
  sheet.minFilter = T.LinearMipmapLinearFilter;
  sheet.magFilter = T.LinearFilter;
  sheet.anisotropy = 4;
  // Nobody reads it any more once it lies on the card, and it is heavier than all the land in sight. The smaller
  // sizes stay on a small screen, where the open land makes a sheet of its own out of them.
  sheet.onUpdate = () => {
    for (const part of [sheet.image, ...(compact ? sheet.mipmaps.slice(0, 1) : sheet.mipmaps)]) part.data = null;
  };
  sheet.needsUpdate = true;
  return sheet;
}
let painted = once(() => paint(new T.DataTexture()));
export const foliageSheet = () => painted.now();
// Another journey in the same page has a card of its own. For that one it is painted again, into the same sheet.
export function* foliageWork() {
  const sheet = yield* painted.steps();
  if (!sheet.image.data) painted = once(() => paint(sheet));
  return yield* painted.steps();
}
