// The ground under the small map out in the wide land: squares of 96 m, painted when somebody comes near and
// forgotten when he is far away again. They look like the painted chart of the six regions, which lies over
// them where it begins.
import { KINDS, SEA, HEART, cellAt, clamp, smooth, chance } from './world.js';
import { swatch, roofs } from './atlas.js';
import { wonder } from './wonders.js';
import { hex } from './parchment.js';
import { blend, rgba } from './glyphs.js';
import { ground as tints } from './tables/closeup.js';

const { min, max, floor, round, hypot, abs } = Math;
const SIDE = 96, // metres
  K = 3, // points to a metre
  WIDE = SIDE * K,
  STEP = 4, // metres between two looks at the ground
  KEPT = 30,
  SLICE = [2.5, 7]; // milliseconds in one drawing of the small map: before a square is needed, and when it is

export function closeup(g) {
  const tiles = new Map();
  let made = null,
    painting = null; // { tile, run }
  const sheet = (w, h = w) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    return [canvas, canvas.getContext('2d')];
  };

  const swatches = new Map();
  const cloth = (col, row, size, tint, strength) => {
    const key = [col, row, size, tint].join();
    if (!swatches.has(key)) swatches.set(key, swatch(col, row, size, tint, strength));
    return swatches.get(key);
  };

  const tintOf = (id) => {
    const card = g.world.card(id);
    return tints[card.kind] ?? tints[card.like];
  };
  // The colours of two lands run into each other, as their meadows do.
  const meeting = (mixed, k) => {
    let all = 0,
      colour = 0;
    for (const [key, share] of mixed) colour = blend(colour, tints[key][k], share / (all += share));
    return colour;
  };
  function* paint(tile) {
    const { world } = g,
      { x: x0, z: z0 } = tile,
      [canvas, c] = sheet(WIDE),
      X = (x) => (x - x0) * K,
      Y = (z) => (z - z0) * K,
      near = (x, z, r) => x > x0 - r && z > z0 - r && x < x0 + SIDE + r && z < z0 + SIDE + r;
    // Colour, light, shore and sea of the ground, looked at every four metres and drawn out softly.
    const n = SIDE / STEP + 3,
      [[low, l], [shade, s], [depth, d]] = [0, 0, 0].map(() => sheet(n)),
      [hues, lights, deeps] = [l, s, d].map((e) => e.createImageData(n, n)),
      woods = new Float32Array(n * n),
      high = new Float32Array(n * n);
    let lowest = 1e9;
    for (let j = 0, o = 0; j < n; j++) {
      for (let i = 0; i < n; i++, o += 4) {
        const x = x0 + (i - 1) * STEP,
          z = z0 + (j - 1) * STEP,
          h = world.land(x, z),
          mixed = world.mixture(x, z),
          { wood = 0, rock = 0, wet = 0 } = world.nature(x, z) ?? {},
          light = clamp((h - world.land(x - 3, z - 3)) * 0.2, -0.5, 0.45),
          deep = SEA - h,
          put = (dots, colour, alpha) =>
            dots.data.set([colour >> 16, (colour >> 8) & 255, colour & 255, alpha * 255], o);
        let colour = blend(meeting(mixed, 0), meeting(mixed, 1), wood * 0.75);
        colour = blend(colour, tints.rock, rock * 0.7);
        put(hues, blend(colour, tints.marsh, wet * 0.35), 1);
        put(lights, light > 0 ? tints.sun : tints.dusk, abs(light));
        put(deeps, tints.sea, smooth(0, 9, deep));
        lowest = min(lowest, h);
        high[j * n + i] = h;
        woods[j * n + i] = deep > -1 ? 0 : wood;
      }
      if (j % 3 === 2) yield;
    }
    l.putImageData(hues, 0, 0);
    s.putImageData(lights, 0, 0);
    d.putImageData(deeps, 0, 0);
    // The painted grass keeps its strokes and takes on the colour of the land.
    c.imageSmoothingQuality = 'high';
    c.fillStyle = c.createPattern(cloth(1, 0, 150), 'repeat');
    c.fillRect(0, 0, WIDE, WIDE);
    const spread = [-1.5 * STEP * K, -1.5 * STEP * K, n * STEP * K, n * STEP * K];
    for (const [layer, how, alpha] of [[low, 'color', 1], [low, 'soft-light', 0.75],
      [shade, 'source-over', 1]]) {
      c.globalCompositeOperation = how;
      c.globalAlpha = alpha;
      c.drawImage(layer, ...spread);
    }
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    if (lowest < SEA + 1) {
      yield;
      const sea = below(high, n, SEA);
      c.save();
      c.lineJoin = 'round';
      c.fillStyle = rgba(tints.sand, 0.42);
      for (const rise of [1, 0.7, 0.4]) c.fill(below(high, n, SEA + rise));
      c.lineWidth = 3;
      c.strokeStyle = rgba(tints.gleam);
      c.stroke(sea);
      c.fillStyle = rgba(tints.shallow);
      c.fill(sea);
      c.clip(sea);
      c.drawImage(depth, ...spread);
      c.restore();
    }
    yield;
    water(c, X, Y, near);
    yield;
    ways(c, X, Y, near);
    const plan = [...new Set([[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]].map(([a, b]) =>
      world.landAt(x0 + a * SIDE, z0 + b * SIDE)))].map((id) => (typeof id === 'string'
        ? world.village(id) : null))
      .find((v) => v && near(v.x, v.z, 60));
    yield;
    if (plan) lanes(c, plan, X, Y);
    yield;
    // Trees grow over the edges, so every square also paints those that stand just outside.
    const wood = (x, z) => woods[clamp(round((z - z0) / STEP) + 1, 0,
      n - 1) * n + clamp(round((x - x0) / STEP) + 1, 0, n - 1)];
    yield* trees(c, X, Y, x0, z0, wood, plan);
    if (plan) yield* village(c, plan, X, Y, roofs[KINDS[made.lands[plan.land].kind].like]);
    tile.canvas = canvas;
  }
  // Everything that lies lower than `level`, as a shape: each square of the grid adds the part of it that
  // does.
  function below(high, n, level) {
    const shape = new Path2D(),
      at = (i) => (i - 1) * STEP * K;
    for (let j = 0; j < n - 1; j++)
      for (let i = 0; i < n - 1; i++) {
        const corners = [[i, j], [i + 1, j], [i + 1, j + 1],
          [i, j + 1]].map(([a, b]) => [a, b, high[b * n + a] - level]);
        if (corners.every((q) => q[2] >= 0)) continue;
        const line = [];
        corners.forEach(([a, b, h], q) => {
          const [e, f, k] = corners[(q + 1) % 4];
          if (h < 0) line.push([a, b]);
          if (h < 0 !== k < 0) line.push([a + ((e - a) * h) / (h - k), b + ((f - b) * h) / (h - k)]);
        });
        line.forEach(([a, b], q) => (q ? shape.lineTo(at(a), at(b)) : shape.moveTo(at(a), at(b))));
        shape.closePath();
      }
    return shape;
  }
  // Rivers run into lakes and into the sea, so those are filled in after them.
  function water(c, X, Y, near) {
    const { parts } = made.rivers;
    c.save();
    c.lineCap = c.lineJoin = 'round';
    const mine = [],
      sunk = (o) => made.sea[cellAt(parts[o], parts[o + 1])];
    for (let o = 0; o < parts.length; o += 8)
      if (near((parts[o] + parts[o + 4]) / 2, (parts[o + 1] + parts[o + 5]) / 2,
        hypot(parts[o] - parts[o + 4], parts[o + 1] - parts[o + 5]) / 2 + 14) && !(sunk(o) && sunk(o + 4)))
        mine.push(o);
    const lakes = made.lakes.filter((l) => near(l.x, l.z, l.a + 4)),
      flow = (grow, tint) => {
        c.strokeStyle = rgba(tint);
        for (const o of mine) {
          c.beginPath();
          c.moveTo(X(parts[o]), Y(parts[o + 1]));
          c.lineTo(X(parts[o + 4]), Y(parts[o + 5]));
          c.lineWidth = max(1, (parts[o + 3] + parts[o + 7] + grow) * K);
          c.stroke();
        }
      },
      basin = (grow, tint) => {
        c.fillStyle = tint;
        for (const l of lakes) {
          c.beginPath();
          c.ellipse(X(l.x), Y(l.z), max(0, l.a + grow) * K, max(0, l.b + grow) * K,
            Math.atan2(l.s, l.c), 0, 7);
          c.fill();
        }
      };
    basin(1.3, rgba(tints.sand));
    flow(1.3, tints.sand);
    flow(0, tints.river);
    flow(-1.6, blend(tints.river, tints.gleam, 0.62));
    basin(0, rgba(tints.river));
    basin(-4, rgba(tints.sea, 0.35));
    basin(-9, rgba(tints.sea, 0.35));
    c.restore();
  }
  function ways(c, X, Y, near) {
    const { parts, bridges } = made.roads,
      stone = c.createPattern(cloth(0, 0, 90), 'repeat'),
      paths = [new Path2D(), new Path2D()];
    c.save();
    c.lineCap = 'round';
    for (let o = 0; o < parts.length; o += 8) {
      const [ax, az, , wide, bx, bz] = parts.subarray(o, o + 6);
      if (!near((ax + bx) / 2, (az + bz) / 2, hypot(ax - bx, az - bz) / 2 + 6)) continue;
      const path = paths[wide > 2 ? 1 : 0];
      path.moveTo(X(ax), Y(az));
      path.lineTo(X(bx), Y(bz));
    }
    // Main roads are paved, paths are trodden earth.
    for (const [path, [broad, ...coats]] of [
      [paths[0], [7, rgba(tints.rut, 0.5), rgba(tints.earth), rgba(tints.sun, 0.16)]],
      [paths[1], [11, rgba(tints.rut, 0.5), stone, rgba(tints.earth, 0.28)]],
    ])
      coats.forEach((tint, i) => {
        c.lineWidth = broad + (i ? 0 : 4);
        c.strokeStyle = tint;
        c.stroke(path);
      });
    for (const b of bridges) {
      if (!near(b.x, b.z, b.long)) continue;
      const [long, wide] = [b.long * K, (b.wide * 2 + 1) * K];
      c.save();
      c.translate(X(b.x), Y(b.z));
      c.rotate(Math.atan2(b.s, b.c));
      c.fillStyle = rgba(tints.line);
      c.fillRect(-long / 2 - 1.5, -wide / 2 - 1.5, long + 3, wide + 3);
      c.fillStyle = rgba(tints.plank);
      c.fillRect(-long / 2, -wide / 2, long, wide);
      c.fillStyle = rgba(tints.dusk, 0.3);
      for (let t = -long / 2 + 3; t < long / 2; t += 5) c.fillRect(t, -wide / 2, 1.4, wide);
      c.restore();
    }
    c.restore();
  }
  function lanes(c, plan, X, Y) {
    const stone = c.createPattern(cloth(0, 0, 90), 'repeat'),
      lane = new Path2D();
    for (const [ax, az, , , bx, bz] of plan.paths) {
      lane.moveTo(X(ax), Y(az));
      lane.lineTo(X(bx), Y(bz));
    }
    c.save();
    c.lineCap = 'round';
    for (const [w, tint] of [[8.5, rgba(tints.rut, 0.4)], [5.5, rgba(tints.earth)]]) {
      c.lineWidth = w;
      c.strokeStyle = tint;
      c.stroke(lane);
    }
    const { x, z, r } = plan.square;
    for (const [grow, tint] of [[1, rgba(tints.rut, 0.45)], [0, stone]]) {
      c.beginPath();
      c.arc(X(x), Y(z), (r + grow) * K, 0, 7);
      c.fillStyle = tint;
      c.fill();
    }
    c.restore();
  }
  function* trees(c, X, Y, x0, z0, wood, plan) {
    const EVERY = 5.5,
      out = 4,
      list = [],
      { world } = g;
    for (let j = floor((z0 - out) / EVERY); j <= (z0 + SIDE + out) / EVERY; j++)
      for (let i = floor((x0 - out) / EVERY); i <= (x0 + SIDE + out) / EVERY; i++) {
        const x = (i + chance(71, i, j)) * EVERY,
          z = (j + chance(72, i, j)) * EVERY;
        if (chance(73, i, j) > wood(x, z) * 1.15) continue;
        if (plan && hypot(x - plan.x, z - plan.z) < plan.r) continue;
        if (world.road(x, z)?.gap < 2.4 || world.water(x, z, 1.5)) continue;
        list.push([x, z, 1.9 + chance(74, i, j) * 1.5, tintOf(world.landAt(x, z))[2]]);
      }
    yield;
    list.sort((a, b) => a[1] - b[1]);
    for (const [n, tree] of list.entries()) {
      crown(c, X(tree[0]), Y(tree[1]), tree[2] * K, tree[3]);
      if (n % 40 === 39) yield;
    }
  }
  // One drawing of a tree in four turns for each colour of leaves.
  const crowns = new Map();
  function crown(c, x, y, r, tint) {
    if (!crowns.has(tint)) {
      const [canvas, t] = sheet(56),
        leaves = cloth(2, 2, 120, hex(tint), 0.85),
        m = 28,
        q = 17;
      t.fillStyle = rgba(tints.line, 0.4);
      t.beginPath();
      t.ellipse(m + 6, m + 8, q, q * 0.65, 0.3, 0, 7);
      t.fill();
      t.beginPath();
      for (let i = 0; i < 7; i++) {
        const [a, b] = [m + Math.cos(i * 0.9) * q * 0.5, m + Math.sin(i * 0.9) * q * 0.45];
        t.moveTo(a + q * 0.58, b);
        t.arc(a, b, q * 0.58, 0, 7);
      }
      t.save();
      t.clip();
      t.drawImage(leaves, 20, 20, 56, 56, m - q * 1.1, m - q * 1.1, q * 2.2, q * 2.2);
      const sun = t.createRadialGradient(m - q * 0.4, m - q * 0.5, 0, m, m, q * 1.25);
      sun.addColorStop(0, rgba(tints.sun, 0.5));
      sun.addColorStop(0.45, rgba(tints.sun, 0));
      sun.addColorStop(1, rgba(tints.dusk, 0.7));
      t.fillStyle = sun;
      t.fillRect(0, 0, 56, 56);
      t.restore();
      crowns.set(tint, canvas);
    }
    const side = (r / 17) * 56;
    c.drawImage(crowns.get(tint), x - side / 2, y - side / 2, side, side);
  }
  function* village(c, plan, X, Y, roof) {
    const slates = cloth(1, 1, 60, roof, 0.8),
      house = (x, z, yaw, w, d) => {
        c.save();
        c.translate(X(x), Y(z));
        c.rotate(-yaw);
        c.shadowColor = rgba(tints.line, 0.75);
        c.shadowBlur = 6;
        c.shadowOffsetX = c.shadowOffsetY = 3;
        c.fillStyle = rgba(tints.line);
        c.fillRect(-w / 2 - 1, -d / 2 - 1, w + 2, d + 2);
        c.shadowColor = 'transparent';
        c.drawImage(slates, 0, 0, 60, 30, -w / 2, -d / 2, w, d / 2);
        c.drawImage(slates, 0, 0, 60, 30, -w / 2, 0, w, d / 2);
        c.fillStyle = rgba(tints.dusk, 0.38);
        c.fillRect(-w / 2, 0, w, d / 2);
        c.fillStyle = rgba(tints.ridge);
        c.fillRect(-w / 2 - 1, -0.8, w + 2, 1.6);
        c.restore();
      };
    for (const e of plan.gardens) {
      c.save();
      c.translate(X(e.x), Y(e.z));
      c.rotate(-e.yaw);
      c.fillStyle = rgba(tints.rut, 0.8);
      c.fillRect((-e.w / 2) * K, (-e.d / 2) * K, e.w * K, e.d * K);
      c.fillStyle = rgba(tints.crop);
      for (let t = -e.d / 2 + 0.7; t < e.d / 2; t += 1.3) c.fillRect((-e.w / 2 + 0.5) * K, t * K,
        (e.w - 1) * K, 1.8);
      c.restore();
    }
    for (const [x, z, yaw] of plan.houses) house(x, z, yaw, 20, 16);
    if (plan.inn) house(plan.inn.x, plan.inn.z, plan.inn.yaw, plan.inn.w * K, plan.inn.d * K);
    yield;
    for (const [x, z, scale] of plan.towers) {
      const r = 7.5 * scale * 1.2;
      c.save();
      c.shadowColor = rgba(tints.line, 0.75);
      c.shadowBlur = 6;
      c.shadowOffsetX = c.shadowOffsetY = 3;
      c.fillStyle = rgba(tints.wall);
      c.beginPath();
      c.arc(X(x), Y(z), r, 0, 7);
      c.fill();
      c.restore();
      c.fillStyle = roof;
      c.beginPath();
      c.arc(X(x), Y(z), r * 0.76, 0, 7);
      c.fill();
      c.fillStyle = rgba(tints.ridge);
      c.beginPath();
      c.arc(X(x), Y(z), 1.7, 0, 7);
      c.fill();
    }
    for (const [name, x, z, scale] of plan.trees)
      crown(c, X(x), Y(z), 2.7 * scale * K, tints[name] ?? tints.orchard);
  }

  return {
    // Draws the ground around the hero, and paints a little of what is missing, the nearest first. Says
    // whether any of it can be seen.
    under(ctx, canvas, p, scale) {
      const { world } = g;
      if (!world?.open) return false;
      if (made !== world.made) {
        ({ made } = world);
        tiles.clear();
        painting = null;
      }
      const rx = canvas.width / 2 / scale,
        rz = canvas.height / 2 / scale;
      if (p.x - rx > HEART.left && p.x + rx < HEART.right && p.z - rz > HEART.top && p.z + rz < HEART.bottom)
        return false;
      ctx.imageSmoothingQuality = 'high';
      // One square more than can be seen, so that nobody ever watches the painter.
      const need = [];
      let seen = false; // that a square is missing
      for (let j = floor((p.z - rz) / SIDE - 0.4); j <= floor((p.z + rz) / SIDE + 0.4); j++)
        for (let i = floor((p.x - rx) / SIDE - 0.4); i <= floor((p.x + rx) / SIDE + 0.4); i++) {
          const key = i + ',' + j;
          let tile = tiles.get(key);
          if (tile) tiles.delete(key);
          else tile = { key, x: i * SIDE, z: j * SIDE, canvas: null };
          tiles.set(key, tile);
          const [x, y] = [canvas.width / 2 + (tile.x - p.x) * scale,
            canvas.height / 2 + (tile.z - p.z) * scale];
          if (tile.canvas) ctx.drawImage(tile.canvas, x, y, SIDE * scale + 0.6, SIDE * scale + 0.6);
          else {
            ctx.fillStyle = rgba(tintOf(world.landAt(tile.x + SIDE / 2, tile.z + SIDE / 2))[0]);
            ctx.fillRect(x, y, SIDE * scale + 0.6, SIDE * scale + 0.6);
            seen ||= x < canvas.width && y < canvas.height && x + SIDE * scale > 0 && y + SIDE * scale > 0;
            need.push([hypot(tile.x + SIDE / 2 - p.x, tile.z + SIDE / 2 - p.z), tile]);
          }
        }
      for (const f of made.feet) {
        const [x, y] = [canvas.width / 2 + (f.x - p.x) * scale, canvas.height / 2 + (f.z - p.z) * scale];
        if (abs(f.x - p.x) < rx + 60 && abs(f.z - p.z) < rz + 90)
          wonder(ctx, f.plan, x, y + f.r * 0.5 * scale, max(f.r * 1.3 * scale, 46),
            (tints[f.land] ?? tints[0])[2]);
      }
      while (tiles.size > KEPT) tiles.delete(tiles.keys().next().value);
      if (painting && !tiles.has(painting.tile.key)) painting = null;
      if (!painting && need.length) {
        const [, tile] = need.reduce((a, b) => (b[0] < a[0] ? b : a));
        painting = { tile, run: paint(tile) };
      }
      const until = performance.now() + SLICE[+seen];
      while (painting && performance.now() < until) if (painting.run.next().done) painting = null;
      return true;
    },
    get busy() {
      return !!painting;
    },
  };
}
