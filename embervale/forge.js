import { Easel, bleed } from './brushwork.js';
import { canvasOf, painting } from './gallery.js';
import { shelve } from './pages.js';

// THE FORGE
//
// Rich cells of the wardrobe sheet hold colours, not just light. They are unwrapped from the painted heroes
// of the menu, completed by hand where the painting shows nothing, and can still be dyed.
//
// Each point is stored as a brightness plus whatever its colour adds to the plain dye. Brightness `even` is
// the dye itself. So the shader can put any dye back underneath, and every stain, scratch and warm reflection
// of the painting stays. What takes the transparency's place says which dye that is: the second (0), the
// first (0.5) or the trim (1).
const { abs, max, min, floor, round, sqrt } = Math;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (lo, hi, v) => {
  const t = min(1, max(0, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};
export const even = 0.4;
// Colours are mixed in a space where the painting keeps its own numbers. The shader raises them to this
// power.
export const depth = 1.75;
export const strength = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
// A dye as the painter sees it, from a hex colour.
export const pigment = (hex) =>
  [16, 8, 0].map((shift) => {
    const c = ((hex >> shift) & 255) / 255;
    return (c > 0.04045 ? ((c + 0.055) / 1.055) ** 2.4 : c / 12.92) ** (1 / depth);
  });
// What the painted heroes are made of. A cell unwrapped with one of these looks like the painting on whoever
// wears that dye.
export const stuff = {
  steel: 0xa39390,
  iron: 0x7d6a60,
  gold: 0xc38f5a,
  leather: 0x6c4a3b,
  hide: 0x4a3a34,
  blue: 0x465494,
  green: 0x5d6a34,
  crimson: 0x8a3a2c,
  sapphire: 0x2a52c8,
  fur: 0xb99a78,
  skin: 0xb98058,
  umber: 0x5e4536,
  rust: 0x9c5b33,
  sky: 0x9298b4,
  // Bare iron along the edge of a plate. Unfinished gear shows this wherever better gear is gilded.
  raw: 0x8a6a50,
};

// The painter of one page of the sheet. `light` cells take every colour from the wearer, as garments.js
// describes. `rich` ones are painted at an Anvil.
export const folio = (page) => ({
  light: (name, w, h, paint) => shelve(page, name, [w, h], () => new Easel(w, h).show(paint)),
  rich: (name, w, h, paint) => shelve(page, name, [w, h], () => new Anvil(w, h).show(paint)),
});

// ——— The painting ———
// Twice as large as it was painted, with every edge drawn out into the empty space around it, so that nothing
// transparent is ever unwrapped. One hero is kept at a time.
const zoom = 2,
  column = 443.5;
let model = { hero: -1 };
function study(hero) {
  if (model.hero === hero) return model;
  const { naturalWidth: W, naturalHeight: H } = painting('heroes'),
    w = floor(column),
    x0 = round(hero * column);
  const canvas = canvasOf('heroes', [x0 / W, 0, w / W, 1], w, H),
    c = canvas.getContext('2d', { willReadFrequently: true }),
    image = c.getImageData(0, 0, w, H),
    { data } = image;
  const solid = new Uint8Array(w * H),
    sides = [-1, 1, -w, w];
  for (let i = 0; i < solid.length; i++) solid[i] = data[i * 4 + 3] > 150 ? 1 : 0;
  const outline = () => {
    const found = [];
    for (let i = 0; i < solid.length; i++)
      if (solid[i] && !(solid[i - 1] && solid[i + 1] && solid[i - w] && solid[i + w])) found.push(i);
    return found;
  };
  // The outermost pixels already carry the glow of the menu, so they are filled in as well.
  for (const i of outline()) solid[i] = 0;
  // Walk outward from the outline, one ring at a time.
  let ring = outline();
  for (let step = 0; step < 40 && ring.length; step++) {
    const next = [];
    for (const i of ring)
      for (const d of sides) {
        const k = i + d;
        if (k < 0 || k >= solid.length || solid[k]) continue;
        solid[k] = 1;
        data.copyWithin(k * 4, i * 4, i * 4 + 3);
        next.push(k);
      }
    ring = next;
  }
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  c.putImageData(image, 0, 0);
  const large = document.createElement('canvas');
  large.width = w * zoom;
  large.height = H * zoom;
  const l = large.getContext('2d', { willReadFrequently: true });
  l.imageSmoothingQuality = 'high';
  l.drawImage(canvas, 0, 0, large.width, large.height);
  model = {
    hero,
    x0,
    w: large.width,
    h: large.height,
    data: l.getImageData(0, 0, large.width, large.height).data,
  };
  return model;
}
// The painted colour at a point of the picture, from 0 to 1, a little sharper than it was enlarged.
function look({ data, w, h, x0 }, x, y, out) {
  x = min(w - 4, max(2, (x - x0) * zoom - 0.5));
  y = min(h - 4, max(2, y * zoom - 0.5));
  const i = floor(x),
    k = floor(y),
    fx = x - i,
    fy = y - k,
    at = (k * w + i) * 4,
    row = w * 4;
  for (let c = 0; c < 3; c++) {
    const a = at + c,
      near =
        (data[a] * (1 - fx) + data[a + 4] * fx) * (1 - fy) +
        (data[a + row] * (1 - fx) + data[a + row + 4] * fx) * fy,
      wide = (data[a - 8] + data[a + 12] + data[a - 2 * row] + data[a + 3 * row]) / 4;
    out[c] = min(1, max(0, (near + 0.3 * (near - wide)) / 255));
  }
}

// How much a painted colour looks like gold: warm, pure and not too dark.
const golden = (r, g, b) => {
  const top = max(r, g, b, 0.01);
  return ease(0.44, 0.6, (r - b) / top) * ease(0.3, 0.46, r) * ease(0.5, 0.6, g / top);
};
const kinds = { accent: 0, base: 0.5, trim: 1 };
// From the brightness of a brush, where 0.5 is the plain dye, to the one that is stored.
const lift = (v) => (v < 0.5 ? lerp(0.05, even, (v * 2) ** 1.15) : lerp(even, 0.98, (v * 2 - 1) ** 1.25)),
  lifted = Float64Array.from({ length: 256 }, (_, i) => lift(i / 255)),
  // How much of the colour of a grain shows at that brightness.
  stains = lifted.map((v) => min(1.2, 0.35 + v / even));

const swatches = new Map();

// An easel for rich cells. Everything the plain one can do also works here and takes on the grain of whatever
// `grain` it was given. `lay` unwraps a piece of the painting onto the cell. Strokes made after it lie on
// top.
// Fur is brushed in full colour. `draw` paints on a plain canvas, and whatever it leaves there covers the
// cell, stored so that `dye` gives it back as it was mixed.
export const brushed = (e, dye, draw) => {
  const c = new Anvil(e.w, e.h).light;
  draw(c);
  const { width, height } = c.canvas,
    from = c.getImageData(0, 0, width, height).data,
    art = e.flush(),
    own = pigment(dye),
    share = strength(...own);
  for (let i = 0; i < art.length; i += 4) {
    const cover = from[i + 3] / 255;
    if (!cover) continue;
    const rgb = [0, 1, 2].map((k) => from[i + k] / 255),
      light = strength(...rgb);
    for (let k = 0; k < 3; k++)
      art[i + k] = lerp(art[i + k], (even * light) / share + rgb[k] - (own[k] * light) / share, cover);
    art[i + 3] = lerp(art[i + 3], 0.5, cover);
  }
};
// The brushes for it. `colours` names every paint as [red, green, blue], among them `deep` for the shade
// between the tufts and `pale` for the light along them.
export const furrier = (colours) => {
  const tint = (name, alpha) => `rgba(${colours[name].join()},${alpha})`;
  // One tuft, from its root down to its point: `wide` across and bent to the side by `bow`.
  const tuft = (c, [x, y], [tx, ty], wide, bow, name, force, coats = [1]) => {
    const g = c.createLinearGradient(x, y, tx, ty);
    for (const [t, k] of [[0, 0], [0.3, 0.45], [0.7, 1], [1, 0.85]]) g.addColorStop(t, tint(name, force * k));
    c.fillStyle = g;
    const [mx, my] = [lerp(x, tx, 0.5) + bow, lerp(y, ty, 0.5)];
    for (const k of coats) {
      const w = wide * k;
      c.beginPath();
      c.moveTo(x - w * 0.6, y);
      c.quadraticCurveTo(mx - w, my, tx, ty);
      c.quadraticCurveTo(mx + w, my, x + w * 0.6, y);
      c.fill();
    }
  };
  // `count` tufts over w by h pixels, `long` and `wide` on average. `flow(x, y)` says how far aside each of
  // them runs and `hues(t, dice)` picks its paint. The upper ones lie over the roots of the lower.
  const coat = (c, [w, h], count, [long, wide], flow, hues, seed = 1) => {
    const at = (i) => abs(Math.sin(i * 12.9898 + seed * 78.233) * 43758.5) % 1;
    Array.from({ length: count }, (_, i) => [w * (1.1 * at(i) - 0.05), (h + long) * at(i + 500) - long, i])
      .sort((p, q) => q[1] - p[1])
      .forEach(([x, y, i]) => {
        const l = long * (0.6 + 0.8 * at(i + 90)),
          r = wide * (0.5 + 0.9 * at(i + 170)),
          end = [x + flow(x, y) + l * 0.3 * (at(i + 40) - 0.5), y + l],
          bow = wide * 1.4 * (at(i + 230) - 0.5);
        tuft(c, [x + 1.5, y + 4], [end[0] + 1.5, end[1] + 5], r * 1.25, bow, 'deep', 0.42);
        tuft(c, [x, y], end, r, bow, hues((y + l) / h, at(i + 310)), 0.66, [1, 0.55]);
        tuft(c, [x - r * 0.2, y + l * 0.3], [end[0], end[1] - 1], r * 0.3, bow, 'pale', 0.36);
      });
  };
  return { tint, coat };
};

export class Anvil extends Easel {
  constructor(w, h) {
    super(w, h);
    this.art = null;
    this.grains = {};
  }
  // Every stroke reaches for the board of light, so this knows when there is something new to turn into
  // colour.
  get light() {
    this.wet = true;
    return this.board;
  }
  set light(board) {
    this.board = board;
  }
  // Take the surface of painted metal or cloth from a rectangle [x, y, w, h] of the painting that shows
  // nothing else, for all the strokes of one kind. `dye` names the stuff it is made of.
  grain(kind, dye, [x, y, w, h], { scale = 2.4, force = 0.8 } = {}) {
    const W = round(w * scale),
      H = round(h * scale),
      key = [dye, x, y, W, H, force].join();
    // Many cells are made of the same few pieces.
    if (!swatches.has(key)) {
      const patch = unwrap([[[x, y], [x + w, y]], [[x, y + h], [x + w, y + h]]], W, H, { dye, trim: 0 });
      flatten(patch, W, H, 0.9);
      // What a stroke needs from it: how far it brightens the brush, and the colour it leaves behind.
      const weft = new Float32Array(patch.length);
      for (let i = 0; i < patch.length; i += 4) {
        const own = strength(patch[i], patch[i + 1], patch[i + 2]);
        weft[i] = 1 + force * (own / even - 1);
        for (let c = 0; c < 3; c++) weft[i + 1 + c] = (patch[i + c] - own) * force;
      }
      swatches.set(key, weft);
    }
    this.grains[kinds[kind]] = { weft: swatches.get(key), W, H, dye };
  }
  // Tint whatever lies along a path towards another stuff, and leave its light and shade alone: rust that ran
  // down a plate, the warm reflection along its lower edge, the sunlit ends of hair.
  stain(d, stuffed, { width = 0, blur = 12, alpha = 0.6 } = {}) {
    const art = this.flush();
    this.soft(d, 1, { width, blur, alpha });
    const { width: w, height: h } = this.light.canvas,
      cover = this.light.getImageData(0, 0, w, h).data,
      to = pigment(stuff[stuffed]),
      share = strength(...to);
    const dyes = [0, 0.5, 1].map((kind) => {
      const p = pigment(stuff[this.grains[kind]?.dye ?? (kind === 1 ? 'gold' : stuffed)]);
      return { p, own: strength(...p) };
    });
    for (let i = 0; i < art.length; i += 4) {
      const k = cover[i + 3] / 255;
      if (!k) continue;
      const { p, own } = dyes[round(art[i + 3] * 2)],
        value = strength(art[i], art[i + 1], art[i + 2]),
        light = (value * own) / even;
      for (let c = 0; c < 3; c++) {
        const tinted = value + light * (to[c] / share - p[c] / own);
        art[i + c] = lerp(art[i + c], tinted, k);
      }
    }
    this.wipe();
  }
  // Turn the strokes made so far into colour.
  flush() {
    const { width, height } = this.board.canvas;
    if (this.art && !this.wet) return this.art;
    const light = this.board.getImageData(0, 0, width, height).data,
      mask = this.mask.getImageData(0, 0, width, height).data;
    const art = (this.art ??= new Float32Array(width * height * 4)),
      grains = [0, 0.5, 1].map((kind) => this.grains[kind]);
    // Mirrored tiles never show a seam.
    const folded = (at, size) => min(size - 1, abs(((at + size) % (2 * size)) - size));
    const columns = grains.map(
      (one) => one && Int32Array.from({ length: width }, (_, x) => folded(x, one.W) * 4),
    );
    const rows = [0, 0, 0];
    for (let y = 0, i = 0; y < height; y++) {
      for (let n = 0; n < 3; n++) if (grains[n]) rows[n] = folded(y, grains[n].H) * grains[n].W * 4;
      for (let x = 0; x < width; x++, i += 4) {
        if (!light[i + 3]) continue;
        const cover = light[i + 3] / 255,
          marked = mask[i + 3],
          kind = marked < 8 ? art[i + 3] : mask[i + 1] > 127 ? 1 : mask[i + 2] > 127 ? 0 : 0.5,
          v = lifted[light[i]],
          n = kind * 2,
          grain = n === 0 || n === 1 || n === 2 ? grains[n] : null;
        let r = v,
          g = v,
          b = v;
        if (grain) {
          const k = rows[n] + columns[n][x],
            { weft } = grain,
            body = v * weft[k],
            stain = stains[light[i]];
          r = body + weft[k + 1] * stain;
          g = body + weft[k + 2] * stain;
          b = body + weft[k + 3] * stain;
        }
        art[i] += (r - art[i]) * cover;
        art[i + 1] += (g - art[i + 1]) * cover;
        art[i + 2] += (b - art[i + 2]) * cover;
        if (marked >= 8) art[i + 3] += ((kind - art[i + 3]) * marked) / 255;
      }
    }
    this.wipe();
    return art;
  }
  wipe() {
    this.both((c) => {
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, c.canvas.width, c.canvas.height);
      c.restore();
    });
    this.wet = false;
  }
  // Unwrap a piece of the painting. `from` is a grid of points in the picture, in its own pixels: rows run
  // down the piece and columns to the right. `to` is where it goes, [x, y, w, h] in this cell, the whole of
  // it unless told otherwise. `us` and `vs` say how far across and down each column and row belongs, evenly
  // if left out.
  //   dye      what the piece is mostly made of, from `stuff`
  //   second   what everything else is made of, where `other(r, g, b, u, v)` says so
  //   trim     how readily warm bright colours count as gold: 0 never, 1 as they come, or a function like
  //            `other`
  //   gilt     what the painted trim is made of, gold unless told otherwise
  //   pure     how much of its own tint to give up for the plain dye, 0 to 1
  //   gain     how much brighter than it was painted
  //   even     how much of the painted side light to take out, 0 to 1
  //   feather  how far it fades into the strokes beneath, on the left, top, right and bottom
  //   mirror   lay its reflection about this x as well
  //   turned   lay it left to right reversed
  lay(from, options = {}) {
    const { to = [0, 0, this.w, this.h], mirror, turned, feather = [0, 0, 0, 0], even: flat = 0.5 } = options;
    const art = this.flush(),
      { width, height } = this.board.canvas,
      [x0, y0, w, h] = to.map(round);
    // Whatever touches the edge of the cell also fills the bleed around it.
    const [l, t, r, b] = [x0 <= 0, y0 <= 0, x0 + w >= this.w, y0 + h >= this.h].map((edge) =>
      edge ? bleed : 0,
    );
    const patch = unwrap(from, w, h, options);
    if (flat) flatten(patch, w, h, flat);
    const fade = (soft, near) => (soft ? ease(0, soft, near) : 1);
    const place = (reflected, seat) => {
      const [left, top, right, low] = reflected ? [2, 1, 0, 3].map((k) => feather[k]) : feather;
      for (let y = -t; y < h + b; y++) {
        const py = min(h - 1, max(0, y)),
          [above, below] = [fade(top, py + 1), fade(low, h - py)],
          Y = y0 + y + bleed;
        if (Y < 0 || Y >= height) continue;
        for (let x = -l; x < w + r; x++) {
          const px = min(w - 1, max(0, x)),
            k = (py * w + (reflected ? w - 1 - px : px)) * 4,
            cover = fade(left, px + 1) * above * fade(right, w - px) * below,
            X = seat + x + bleed;
          if (!cover || X < 0 || X >= width) continue;
          const i = (Y * width + X) * 4;
          for (let c = 0; c < 4; c++) art[i + c] = lerp(art[i + c], patch[k + c], cover);
        }
      }
    };
    place(turned, x0);
    if (mirror !== undefined) place(!turned, round(2 * mirror) - x0 - w);
  }
  finish() {
    const art = this.flush(),
      { width, height } = this.board.canvas,
      image = new ImageData(width, height),
      { data } = image;
    for (let i = 0; i < art.length; i++) data[i] = art[i] * 255 + 0.5;
    return image;
  }
}

// Read a grid of points from the painting into brightness and colour.
function unwrap(
  from,
  w,
  h,
  { dye = 'steel', second, other, trim = 1, gilt = 'gold', pure = 0, gain = 1, us, vs } = {},
) {
  const rows = from.length - 1,
    cols = from[0].length - 1,
    model = study(floor(from[0][0][0] / column)),
    out = new Float32Array(w * h * 4),
    rgb = [0, 0, 0];
  const [base, gold, accent] = [dye, gilt, second ?? dye].map((name) => {
    const p = pigment(stuff[name]);
    return [...p, strength(...p)];
  });
  const spans = (n, marks, size) =>
    Array.from({ length: size }, (_, i) => {
      const t = (i + 0.5) / size;
      if (!marks) return [min(n - 1, floor(t * n)), t * n - min(n - 1, floor(t * n))];
      let k = 0;
      while (k < n - 1 && t > marks[k + 1]) k++;
      return [k, (t - marks[k]) / (marks[k + 1] - marks[k])];
    });
  const across = spans(cols, us, w),
    down = spans(rows, vs, h);
  const judge = typeof trim === 'function' ? trim : (r, g, b) => trim * golden(r, g, b);
  for (let y = 0, i = 0; y < h; y++) {
    const [r, fy] = down[y],
      [upper, lower] = [from[r], from[r + 1]],
      v = (y + 0.5) / h;
    for (let x = 0; x < w; x++, i += 4) {
      const c = across[x][0],
        fx = across[x][1],
        a = upper[c],
        b = upper[c + 1],
        d = lower[c],
        e = lower[c + 1];
      look(
        model,
        lerp(lerp(a[0], b[0], fx), lerp(d[0], e[0], fx), fy),
        lerp(lerp(a[1], b[1], fx), lerp(d[1], e[1], fx), fy),
        rgb,
      );
      const R = rgb[0],
        G = rgb[1],
        B = rgb[2],
        u = (x + 0.5) / w;
      const leaf = judge(R, G, B, u, v),
        odd = other ? (1 - leaf) * other(R, G, B, u, v) : 0,
        plain = 1 - leaf - odd,
        light = strength(R, G, B);
      // Brightness against the dye it is made of, and the colour that this dye does not explain.
      const own = gold[3] * leaf + accent[3] * odd + base[3] * plain,
        value = (even * light) / own;
      for (let k = 0; k < 3; k++) {
        const dyed = gold[k] * leaf + accent[k] * odd + base[k] * plain;
        out[i + k] = gain * (value + (1 - pure) * (rgb[k] - (dyed * light) / own));
      }
      out[i + 3] = leaf + 0.5 * plain;
    }
  }
  return out;
}
// Even out the light that falls across a piece from one side. The game brings its own.
function flatten(patch, w, h, force) {
  const n = 6,
    sums = new Float32Array(n * n),
    counts = new Float32Array(n * n);
  let all = 0;
  const own = (i) => max(0.03, strength(patch[i], patch[i + 1], patch[i + 2]));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = sqrt(own((y * w + x) * 4)),
        k = floor((y * n) / h) * n + floor((x * n) / w);
      sums[k] += v;
      counts[k]++;
      all += v;
    }
  const mean = all / (w * h),
    map = sums.map((s, i) => (counts[i] ? s / counts[i] : mean));
  const at = (x, y) => map[min(n - 1, max(0, y)) * n + min(n - 1, max(0, x))];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const gx = ((x + 0.5) * n) / w - 0.5,
        gy = ((y + 0.5) * n) / h - 0.5,
        [ix, iy] = [floor(gx), floor(gy)],
        [fx, fy] = [gx - ix, gy - iy];
      const here = lerp(
        lerp(at(ix, iy), at(ix + 1, iy), fx),
        lerp(at(ix, iy + 1), at(ix + 1, iy + 1), fx),
        fy,
      ),
        gain = min(2.2, (mean / here) ** (2 * force)) - 1,
        i = (y * w + x) * 4,
        v = own(i);
      // Only the brightness moves. Dark lines stay dark.
      for (let c = 0; c < 3; c++) patch[i + c] += v * gain;
    }
}
