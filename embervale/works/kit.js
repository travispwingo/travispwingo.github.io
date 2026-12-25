// Shapes that all large works share. A giant is no enlarged house: its stones are two metres long, its tower
// bends like something grown, and every wall gets its broad shadows from the brush, because no lamp of ours
// reaches so far. Everything is poured into a Yard of masonry.js and becomes one mesh.
import { plain, glow, frozen, snowy, crystalline, inlaid } from '../masonry.js';
import { surface } from '../paint.js';

export const { sin, cos, PI, max, min, abs, hypot, round, floor, sqrt, atan2 } = Math;
export const tau = PI * 2;
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (x, a, b) => {
  const t = min(1, max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
// How high the land lies at a spot, where the builder knows it.
export const ground = (b, x, z) => b.ground?.(x, z) ?? 0;
// A profile is a list of [height, radius]. This reads the radius at any height, with soft corners.
export function radiusAt(profile, y) {
  let k = 0;
  while (k + 2 < profile.length && y > profile[k + 1][0]) k++;
  const [[y0, r0], [y1, r1]] = [profile[k], profile[k + 1]];
  return mix(r0, r1, min(1, max(0, (y - y0) / (y1 - y0 || 1))));
}
// A tower that leans: `axis(y)` answers [x, z]. The result finds the spot at height y, angle a, distance r.
export const tower = (axis) => (y, a, r) => {
  const [x, z] = axis(y);
  return [x + r * sin(a), y, z + r * cos(a)];
};
// Masonry round a leaning axis. `cell` is the size of one painted swatch in metres, `from` and `to` leave a
// gap for a door, `sides` corners go once round. Rows of the profile are split so that paint is never pulled.
export function turned(b, spot, color, profile, o = {}) {
  const { tile = surface.wall, sides = 24, cell = 6, from = 0, to = tau, tone, flip, crop, flat } = o,
    share = (to - from) / tau;
  for (let k = 0; k + 1 < profile.length; k++) {
    const [y0, r0] = profile[k],
      [y1, r1] = profile[k + 1],
      across = max(1, round(((r0 + r1) / 2 * (to - from)) / cell)),
      rise = max(1, round(hypot(y1 - y0, r1 - r0) / (cell * 0.9))),
      sub = max(1, round((sides * share) / across));
    b.sheet((u, v) => spot(mix(y0, y1, v), mix(from, to, u), mix(r0, r1, v)), color, tile, {
      across, rise, sub: [sub, 1], flip, crop, flat,
      tone: tone && ((u, v) => tone(mix(y0, y1, v), mix(from, to, u))),
    });
  }
}
// A flat ring or a disc, lying or facing down.
export function ring(b, spot, color, y, inner, outer, o = {}) {
  const { tile = surface.wall, sides = 24, cell = 5, from = 0, to = tau, down = false, tone } = o,
    across = max(1, round((outer * (to - from)) / cell));
  b.sheet((u, v) => spot(y, mix(from, to, u), mix(outer, inner, v)), color, tile, {
    across, rise: max(1, round((outer - inner) / cell)),
      sub: [max(1, round((sides * (to - from)) / tau / across)), 1],
    flip: down, tone: tone && ((u, v) => tone(v)),
  });
}
// A squared stone or timber that follows the ring: from angle a0 to a1, r0 to r1, y0 to y1.
export function curbed(b, spot, color, [a0, a1], [r0, r1], [y0, y1], o = {}) {
  const { tile = surface.wall, parts = 1, tone = 1, cell = 1, under = true } = o,
    paint = { across: max(1, round(parts * cell)), sub: [max(1, round(1 / cell)), 1] };
  b.sheet((u, v) => spot(y1, mix(a0, a1, u), mix(r1, r0, v)), color, tile,
    { ...paint, tone: () => tone * 1.1 });
  b.sheet((u, v) => spot(mix(y0, y1, v), mix(a0, a1, u), r1), color, tile, { ...paint, tone: () => tone });
  if (under) b.sheet((u, v) => spot(y0, mix(a0, a1, u), mix(r0, r1, v)), color, tile,
    { ...paint, tone: () => tone * 0.55 });
}
// Wedge stones round an opening, standing on the plane z = 0: half width w, springing at height h.
export function arch(b, color, w, h, { thick = 0.9, deep = 1, count = 9, tile = surface.wall, legs = true,
    key } = {}) {
  const legCount = legs ? max(1, round(h / (thick * 1.7))) : 0;
  for (const s of [-1, 1])
    for (let i = 0; i < legCount; i++) {
      const y = (h * i) / legCount,
        out = i % 2 ? thick : thick * 1.3;
      b.box(color, s * (w + out / 2), y, 0, out, h / legCount - 0.05, deep,
        { tile, cell: 9, lid: false, tone: () => 0.94 + 0.1 * (i % 2) });
    }
  for (let i = 0; i < count; i++) {
    const [p, q] = [0.02, 0.98].map((t) => PI * ((i + t) / count)),
      top = count % 2 && i === floor(count / 2),
      r = w + thick * (top ? 1.45 : 1.08),
      at = (a, m, z) => [-m * cos(a), h + m * sin(a), z],
      dye = top && key !== undefined ? key : color,
      z = (deep / 2) * (top ? 1.25 : 1);
    b.sheet((u, v) => at(mix(p, q, u), mix(w, r, v), z), dye, tile, { tone: () => 0.92 + 0.12 * (i % 2) });
    b.sheet((u, v) => at(mix(p, q, u), w, mix(-z, z, v)), dye, tile, { tone: () => 0.6 });
    b.sheet((u, v) => at(mix(p, q, u), r, mix(z, -z, v)), dye, tile, { tone: () => 1.05 });
    for (const [a, side] of [[p, false], [q, true]])
      b.sheet((u, v) => at(a, mix(w, r, v), mix(-z, z, u)), dye, tile, { flip: side, tone: () => 0.7 });
  }
}
// A pane that shines at night, framed. It faces +z at the height of its sill.
export function pane(b, w, h, { light, frame, tile = surface.wood, bars = 2, thick = 0.35,
    round: top = true }) {
  const edge = (u) => (top ? h - w / 2 + (w / 2) * sin(PI * u) : h);
  b.sheet((u, v) => [(u - 0.5) * w, mix(0, edge(u), v), 0.06], light, glow, {
    sub: [top ? 6 : 1, 1], tone: (u, v) => 0.34 + 0.34 * v + 0.2 * sin(PI * u),
  });
  if (!frame) return;
  const path = top
    ? Array.from({ length: 7 }, (_, i) => [(-w / 2) * cos((PI * i) / 6),
      h - w / 2 + (w / 2) * sin((PI * i) / 6), 0.1, thick / 2])
    : [[-w / 2, h, 0.1, thick / 2], [w / 2, h, 0.1, thick / 2]];
  b.sweep([[-w / 2, -thick / 2, 0.1, thick / 2], ...path, [w / 2, -thick / 2, 0.1, thick / 2]], frame,
    { tile });
  bar(b, [-w / 2 - thick, 0, 0.2], [w / 2 + thick, 0, 0.2], thick * 1.4, frame, tile);
  for (let i = 1; i < bars; i++) {
    const x = -w / 2 + (w * i) / bars;
    bar(b, [x, 0, 0.1], [x, edge(i / bars), 0.1], thick * 0.4, frame, tile);
  }
  bar(b, [-w / 2, h * 0.5, 0.1], [w / 2, h * 0.5, 0.1], thick * 0.4, frame, tile);
}
// Earth that has crept up a foot of stone: nothing of ours ever meets the ground in a clean line.
export function skirt(b, spot, color, radius,
    { high = 1.6, wide = 5, sides = 28, seed = 1, tile = surface.dirt, from = 0, to = tau } = {}) {
  const lump = (a) => 0.75 + 0.25 * sin(a * 3 + seed) + 0.2 * sin(a * 7 + seed * 2);
  b.sheet((u, v) => {
    const a = mix(from, to, u),
      l = lump(a),
      p = spot(high * l * v ** 1.7 - 0.35 * (1 - v), a, radius + wide * l * (1 - v));
    p[1] += ground(b, p[0], p[2]) * (1 - v * 0.6);
    return p;
  }, color, tile, { across: round((sides * (to - from)) / tau / 2), rise: 1, sub: [2, 3],
    tone: (u, v) => 0.95 - 0.35 * v });
}
// A plain bar between two points: eight triangles, where a carved timber of the towns costs forty-four.
export function bar(b, p, q, thick, color, tile = surface.wood) {
  const d = [0, 1, 2].map((k) => q[k] - p[k]),
    upright = abs(d[1]) > hypot(d[0], d[2]),
    // Two directions square to the bar and to each other.
    e = upright ? [1, 0, 0] : [0, 1, 0],
    cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]],
    unit = (a) => a.map((v) => (v / (hypot(...a) || 1)) * (thick / 2)),
    i = unit(cross(d, e)),
    j = unit(cross(i, d)),
    // Only a thick beam shows whether its grain is stretched.
    long = thick < 0.45 ? 1 : max(1, round(hypot(...d) / (thick * 9))),
    list = thick < 0.07 ? b.trimmings : thick < 0.24 ? b.fittings : b.indices;
  for (const [m, n, tone] of [[i, j, 0.98], [j, i, 0.8], [i.map((v) => -v), j, 0.88],
      [j.map((v) => -v), i, 1.08]]) {
    const side = cross(n, d).reduce((t, v, k) => t + v * m[k], 0) > 0 ? 1 : -1;
    b.sheet((u, v) => [0, 1, 2].map((k) => p[k] + d[k] * v + m[k] + n[k] * (2 * u - 1) * side), color, tile,
      { rise: min(3, long), list, tone: () => tone });
  }
}
export const knob = (b, color, x, y, z, size, tile = surface.gold) =>
  b.drum(color, x, z, [[y - size * 0.5, size * 0.24], [y, size * 0.5], [y + size * 0.62, 0.02]],
    { tile, sides: 6, across: 2, tone: () => 1.25 });
// A soft lump of few faces: foam, a drop of wax, a sack, the head of a crow. `squash` flattens it.
export function lump(b, color, x, y, z, w, h, d, { tile = plain, sides = 8, rows = 4, tone, yaw = 0 } = {}) {
  b.at(x, y, z, yaw, () =>
    b.sheet((u, v) => {
      const a = u * tau,
        e = (v - 0.5) * PI,
        k = 1 + 0.08 * sin(3 * a + x) * cos(e);
      return [(w / 2) * k * cos(e) * sin(a), (h / 2) * sin(e), (d / 2) * k * cos(e) * cos(a)];
    }, color, tile, { sub: [sides, rows], across: 1, crop: [0.1, 0.1, 0.9, 0.9],
      tone: tone ?? ((u, v) => 0.62 + 0.5 * v) }));
}
// One splinter of ice or crystal from p to its tip q, `r` thick at the root. The paint counts its facets.
export function splinter(b, p, q, r, color,
    { tile = frozen, sides = 5, waist = 0.35, facet = 0, climb = [0.1, 1] } = {}) {
  const d = [0, 1, 2].map((k) => q[k] - p[k]),
    long = hypot(...d),
    n = d.map((v) => v / long),
    e = abs(n[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0],
    s = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]],
    size = hypot(...s),
    i = s.map((v) => v / size),
    j = [n[1] * i[2] - n[2] * i[1], n[2] * i[0] - n[0] * i[2], n[0] * i[1] - n[1] * i[0]];
  const at = (t, a) => {
    const w = r * (t < waist ? mix(0.78, 1, t / waist) : max(0.01, 1 - (t - waist) / (1 - waist)));
    return [0, 1, 2].map((k) => p[k] + d[k] * t + w * (i[k] * cos(a) + j[k] * sin(a)));
  };
  for (let k = 0; k < sides; k++) {
    const [a0, a1] = [(k / sides) * tau, ((k + 1) / sides) * tau];
    for (const [t0, t1] of [[0, waist], [waist, 1]])
      b.sheet((u, v) => at(mix(t0, t1, v), mix(a0, a1, u)), color, tile, {
        crop: [facet + k + 0.02, mix(...climb, t0), facet + k + 0.98, mix(...climb, t1)],
      });
  }
}
// A stair that winds round a tower: s = { spot, wall(y), axis, from: [angle, height], to, wide,
// plan(t) }. It may go round more than once. `band` is how far its outer wall reaches up, down, and
// down where it meets the tower.
export function stairway(b, s, o) {
  const { stone, step, tile = surface.wall, band = [1.05, 3.1, 7.4], fine = true, parts = 26, rise = 0.34,
    rail, crop } = o,
    at = (t, out, lift) => {
      const { y, a, r } = tread(s, t);
      return s.spot(max(y + lift, -0.8), a, r + out);
    },
    edge = 0.35,
    solid = band[0] > 0.6;
  b.sheet((u, v) => at(u, s.wide + edge, mix(-band[1], band[0], v)), stone, tile,
    { across: parts, crop, tone: (u, v) => 0.8 + 0.3 * v });
  b.sheet((u, v) => at(1 - u, mix(-0.2, s.wide + edge, v), mix(-band[2], -band[1], v)), stone, tile,
    { across: parts, crop, tone: (u, v) => 0.34 + 0.32 * v });
  if (solid) {
    b.sheet((u, v) => at(u, s.wide + mix(edge, -0.12, v), band[0]), stone, tile,
      { across: parts, tone: () => 1.2 });
    b.sheet((u, v) => at(1 - u, s.wide - 0.12, mix(0, band[0], v)), stone, tile,
      { across: parts, tone: () => 0.7 });
  }
  if (!fine) return b.sheet((u, v) => at(u, mix(s.wide, 0, v), 0), step, tile, { across: parts });
  const count = floor((s.to[1] - s.from[1]) / rise),
    each = (s.to[1] - s.from[1]) / count;
  for (let i = 0; i < count; i++) {
    const [t, q] = [i / count, (i + 1) / count],
      flat = (t, out, h) => {
        const p = at(t, out, 0);
        return [p[0], s.from[1] + each * h, p[2]];
      };
    b.sheet((u, v) => flat(mix(t, q, u), mix(s.wide - 0.1, -0.1, v), i + 1), step, tile,
      { tone: () => 1.02 + 0.1 * (i % 2) });
    b.sheet((u, v) => flat(t, mix(-0.1, s.wide - 0.1, u), i + v), step, tile,
      { flip: true, tone: () => 0.62 });
  }
  rail?.(at, (t) => tread(s, t).a);
}
export const tread = (s, t) => {
  const y = mix(s.from[1], s.to[1], t);
  return { y, a: s.plan ? s.plan(t) : mix(s.from[0], s.to[0], t), r: s.wall(y) };
};
// The walls of a tower that leans, as circles one above the other: [x, z, r, from height, to height].
export const storeys = (axis, wall, from, to, count) =>
  Array.from({ length: count }, (_, i) => {
    const [low, high] = [mix(from, to, i / count), mix(from, to, (i + 1) / count)];
    return [...axis((low + high) / 2), min(wall(low), wall(high)) - 0.35, low, high];
  });
// The height of the step under a foot at (x, y, z) in the frame of the tower, or null beside the stairs.
export function stepUnder(stairs, x, y, z) {
  let best = null;
  for (const s of stairs) {
    // The way up is steady, so the height already tells where on the stair a foot can be.
    const near = (y - s.from[1]) / (s.to[1] - s.from[1]);
    for (let k = -14; k <= 14; k++) {
      const t = near + (k * 1.3) / (s.to[1] - s.from[1]) / 14;
      if (t < 0 || t > 1) continue;
      const { y: h, a, r } = tread(s, t),
        [cx, cz] = s.axis(h),
        out = hypot(x - cx, z - cz) - r,
        turn = abs(((atan2(x - cx, z - cz) - a + 3 * PI + 40 * tau) % tau) - PI);
      if (out > -0.5 && out < s.wide + 0.3 && turn * (r + out) < 0.6 &&
        (best === null || abs(h - y) < abs(best - y))) best = h;
    }
  }
  return best;
}
// Rungs of broad paint for a wall: darker at its foot and right under whatever juts out above it.
export const shaded = (foot, eaves, { deep = 0.5, foot: low = 0.62, reach = 9 } = {}) => (y) =>
  mix(low, 1.06, smooth(y, foot, foot + reach * 1.6)) * mix(deep, 1, smooth(eaves - y, 0, reach));
export { plain, glow, frozen, snowy, crystalline, inlaid, surface };
// A block broken from a cliff: flat faces that meet in edges, cut from a ball by planes. It has a sixth of the
// triangles of a boulder, so a giant can have a whole field of them at its foot.
export function crag(b, color, x, y, z, w, h, d, { yaw = 0, seed = x + z, fine = true,
    tile = surface.rock } = {}) {
  const cuts = Array.from({ length: 9 }, (_, i) => {
    const e = i === 0 ? 1.35 : 0.9 * sin(seed * 3.7 + i * 2.1),
      a = i * 2.4 + seed;
    return [cos(e) * sin(a), sin(e), cos(e) * cos(a), 0.72 + 0.24 * abs(sin(seed * 1.9 + i * 4.7))];
  });
  b.at(x, y, z, yaw, () => b.sheet((u, v) => {
    const a = u * tau,
      e = (v * 0.86 - 0.36) * PI,
      n = [cos(e) * sin(a), sin(e), cos(e) * cos(a)];
    let r = 1;
    for (const [i, j, k, far] of cuts) {
      const facing = n[0] * i + n[1] * j + n[2] * k;
      if (facing > 0) r = min(r, far / facing);
    }
    return [(w / 2) * r * n[0], (h / 2) * r * n[1], (d / 2) * r * n[2]];
  }, color, tile, { across: fine ? 3 : 2, rise: fine ? 2 : 1, sub: fine ? [3, 2] : [3, 3],
    tone: (u, v) => mix(0.52, 1.1, v) }));
}
