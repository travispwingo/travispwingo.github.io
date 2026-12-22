import { zones, settlements, sites, dungeons, clamp, dist, random, zoneAt } from './realm.js';
import { painting } from './gallery.js';
import { dungeonAt } from './dungeons.js';

// Three pixels to the metre keeps both the atlas and the closer minimap crisp.
const K = 3,
  LEFT = -90,
  TOP = -270,
  WIDE = 540 * K,
  TALL = 360 * K;
const px = (x) => (x - LEFT) * K,
  py = (z) => (z - TOP) * K;
const lands = [
  ['#4f9a3a', 0.18],
  ['#d08a2a', 0.62],
  ['#2f8a78', 0.55],
  ['#a2452c', 0.86],
  ['#7a52b0', 0.72],
  ['#cfe4f6', 0.86],
];
const canopies = ['#4a8a34', '#d9691e', '#2a7a68', '#8a3226', '#8a44b8', '#3f7f8c'];
const roofs = ['#2c5ac0', '#a8482a', '#2a6c84', '#8a2e2e', '#6a48b8', '#3a72b8'];

const sheet = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')];
};
// One material painting as a small repeating swatch.
function swatch(col, row, size, tint, strength = 1) {
  const [canvas, c] = sheet(size, size),
    m = painting('materials'),
    u = m.naturalWidth / 3;
  c.drawImage(m, col * u, row * u, u, u, 0, 0, size, size);
  if (tint) {
    c.globalCompositeOperation = 'color';
    c.globalAlpha = strength;
    c.fillStyle = tint;
    c.fillRect(0, 0, size, size);
  }
  return canvas;
}
// Meadow, marsh, ash and snow run into each other like wet paint.
function ground(g, c) {
  zones.forEach((z, i) => {
    const [layer, l] = sheet(280 * K, 280 * K),
      mid = 140 * K;
    const [tint, strength] = lands[i];
    l.fillStyle = l.createPattern(swatch(1, 0, 150, tint, strength), 'repeat');
    l.fillRect(0, 0, layer.width, layer.height);
    if (i === 5 || i === 3) {
      l.globalCompositeOperation = i === 5 ? 'screen' : 'multiply';
      l.fillStyle = i === 5 ? '#aac4dcd0' : '#b87a68';
      l.fillRect(0, 0, layer.width, layer.height);
    }
    l.globalCompositeOperation = 'destination-in';
    const fade = l.createRadialGradient(mid, mid, 76 * K, mid, mid, 134 * K);
    fade.addColorStop(0, '#000');
    fade.addColorStop(1, '#0000');
    l.fillStyle = fade;
    l.fillRect(0, 0, layer.width, layer.height);
    if (i === 0) {
      c.fillStyle = c.createPattern(swatch(1, 0, 150, '#6f8a48', 0.7), 'repeat');
      c.fillRect(0, 0, WIDE, TALL);
    }
    c.drawImage(layer, px(z.x) - mid, py(z.z) - mid);
  });
  // Real elevations, sampled coarsely and smoothed on the way up. Light comes from the north-west.
  const step = 2.5,
    [relief, r] = sheet(540 / step, 360 / step);
  for (let y = 0; y < relief.height; y++)
    for (let x = 0; x < relief.width; x++) {
      const a = LEFT + x * step,
        b = TOP + y * step,
        h = g.height(a, b);
      const light = h * 0.5 + (h - g.height(a - 4, b - 4)) * 1.5;
      r.globalAlpha = clamp(Math.abs(light) * 0.055, 0, 0.5);
      r.fillStyle = light > 0 ? '#fff0c8' : '#1a1238';
      r.fillRect(x, y, 1, 1);
    }
  c.imageSmoothingQuality = 'high';
  c.drawImage(relief, 0, 0, WIDE, TALL);
}
function roads(c, z) {
  const stone = c.createPattern(swatch(0, 0, 90), 'repeat');
  c.save();
  c.lineCap = 'round';
  for (let j = 0; j < 2; j++) {
    c.beginPath();
    for (let t = -92; t <= 92; t += 2)
      c.lineTo(
        px(z.x + (j ? t : 2.1 * Math.sin((z.z + t) * 0.07))),
        py(z.z + (j ? 2.25 * Math.sin((z.x + t) * 0.1) : t)),
      );
    for (const [width, tint] of [
      [15, '#2a180f70'],
      [11, stone],
      [11, '#e8b87a38'],
    ]) {
      c.lineWidth = width;
      c.strokeStyle = tint;
      c.stroke();
    }
  }
  c.beginPath();
  c.arc(px(z.x), py(z.z), 17 * K, 0, 7);
  c.fillStyle = '#2a180f70';
  c.fill();
  c.beginPath();
  c.arc(px(z.x), py(z.z), 16 * K, 0, 7);
  c.fillStyle = stone;
  c.fill();
  c.restore();
}
function pond(c, z) {
  const x = px(z.x + 25),
    y = py(z.z + 3);
  const water = c.createRadialGradient(x - 4, y - 5, 3, x, y, 27);
  water.addColorStop(0, '#8fe6f4');
  water.addColorStop(0.5, '#2f98c4');
  water.addColorStop(1, '#15447c');
  c.beginPath();
  c.ellipse(x, y, 27, 25, 0.2, 0, 7);
  c.fillStyle = water;
  c.fill();
  c.lineWidth = 3;
  c.strokeStyle = '#e8cf9a';
  c.stroke();
  c.lineWidth = 1.5;
  c.strokeStyle = '#e6fbffb0';
  c.stroke(new Path2D(`M${x - 14} ${y + 4}h11M${x - 4} ${y + 11}h9M${x + 1} ${y - 9}h12`));
}
function woods(g, c, rand) {
  const leaves = canopies.map((tint) => swatch(2, 2, 120, tint, 0.85)),
    marks = [];
  for (let i = 0; i < 420; i++) {
    const x = rand() * 530 - 85,
      z = rand() * 350 - 265,
      zone = zoneAt(x, z);
    for (let k = 0; k < 5; k++) {
      const u = x + rand() * 18 - 9,
        v = z + rand() * 16 - 8;
      if (Math.min(Math.abs(u - zone.x), Math.abs(v - zone.z)) < 8 || Math.hypot(u - zone.x, v - zone.z) < 27)
        continue;
      if (Math.hypot(u - zone.x - 25, v - zone.z - 3) < 13) continue;
      if (sites.some((s) => s.zone === zone.id && Math.hypot(u - s.x, v - s.z) < s.r)) continue;
      const peak = g.height(u, v) > 3.4;
      if (peak && k > 1) continue;
      marks.push({ x: px(u), y: py(v), r: (peak ? 11 : 6.5) + rand() * 5, peak, zone: zone.id });
    }
  }
  marks.sort((a, b) => a.y - b.y);
  for (const { x, y, r, peak, zone } of marks) {
    c.save();
    c.translate(x, y);
    c.fillStyle = '#140c2466';
    c.beginPath();
    c.ellipse(r * 0.35, r * 0.5, r, r * 0.6, 0.3, 0, 7);
    c.fill();
    if (peak) {
      c.scale(r / 14, r / 14);
      const crag = new Path2D('M-18 9L-9 -5L-5 -4L2 -18L9 -7L12 -8L20 9L8 7L2 10L-7 7Z');
      c.fillStyle = zone === 5 ? '#7f9cc4' : '#7a6e88';
      c.fill(crag);
      c.fillStyle = '#1f163a80';
      c.fill(new Path2D('M2 -18L9 -7L12 -8L20 9L8 7L2 10L5 -2Z'));
      c.fillStyle = zone === 5 ? '#ffffffe0' : '#f4e2c4a0';
      c.fill(new Path2D('M2 -18L-5 -4L-2 -6L0 -2L3 -8L5 -10Z'));
      c.strokeStyle = '#1c122ca0';
      c.stroke(crag);
    } else {
      c.beginPath();
      for (let i = 0; i < 7; i++)
        c.arc(Math.cos(i * 0.9) * r * 0.5, Math.sin(i * 0.9) * r * 0.45, r * 0.58, 0, 7);
      c.save();
      c.clip();
      c.drawImage(leaves[zone], (x * 7) % 60, (y * 5) % 60, 56, 56, -r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
      const sun = c.createRadialGradient(-r * 0.4, -r * 0.5, 0, 0, 0, r * 1.25);
      sun.addColorStop(0, '#fff2b480');
      sun.addColorStop(0.45, '#fff2b400');
      sun.addColorStop(1, '#0a0826b0');
      c.fillStyle = sun;
      c.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
      c.restore();
    }
    c.restore();
  }
}
function village(c, z) {
  const tiles = swatch(1, 1, 60, roofs[z.id], 0.8);
  const { houses, towers } = settlements[z.id];
  for (const [a, b, turn] of houses) {
    c.save();
    c.translate(px(z.x + a), py(z.z + b));
    c.rotate(-turn);
    c.shadowColor = '#0a0620c0';
    c.shadowBlur = 6;
    c.shadowOffsetX = c.shadowOffsetY = 3;
    c.fillStyle = '#2a1a1c';
    c.fillRect(-11, -9, 22, 18);
    c.shadowColor = 'transparent';
    c.drawImage(tiles, 0, 0, 60, 30, -10, -8, 20, 8);
    c.drawImage(tiles, 0, 0, 60, 30, -10, 0, 20, 8);
    c.fillStyle = '#0a062060';
    c.fillRect(-10, 0, 20, 8);
    c.fillStyle = '#f4cf86';
    c.fillRect(-11, -0.8, 22, 1.6);
    c.restore();
  }
  for (const [a, b, scale] of towers) {
    const x = px(z.x + a),
      y = py(z.z + b),
      r = 7.5 * scale;
    c.save();
    c.shadowColor = '#0a0620c0';
    c.shadowBlur = 6;
    c.shadowOffsetX = c.shadowOffsetY = 3;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = '#8a86a0';
    c.fill();
    c.restore();
    c.beginPath();
    c.arc(x, y, r * 0.8, 0, 7);
    c.save();
    c.clip();
    c.drawImage(tiles, x - r, y - r, r * 2, r * 2);
    c.fillStyle = '#0a062058';
    c.fill(new Path2D(`M${x} ${y}L${x + r} ${y - r}V${y + r}H${x - r}Z`));
    c.restore();
    c.beginPath();
    c.arc(x, y, 1.6, 0, 7);
    c.fillStyle = '#ffe08a';
    c.fill();
  }
}
// Camps, dens, lairs and dungeon mouths, drawn as worn earth with a landmark in the middle.
function landmark(c, s) {
  const x = px(s.x),
    y = py(s.z),
    r = s.r * K * 0.8;
  const earth = c.createRadialGradient(x, y, r * 0.3, x, y, r);
  earth.addColorStop(0, s.kind === 'portal' ? '#2a1a4ae0' : '#6a4428d0');
  earth.addColorStop(1, '#6a442800');
  c.fillStyle = earth;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.save();
  c.translate(x, y);
  c.lineWidth = 1.4;
  c.strokeStyle = '#1c0f14';
  if (s.kind === 'camp')
    for (const [a, b] of [
      [-13, 4],
      [9, -8],
      [8, 11],
    ]) {
      const tent = new Path2D(`M${a - 9} ${b + 6}L${a} ${b - 9}L${a + 9} ${b + 6}Z`);
      c.fillStyle = '#b84a30';
      c.fill(tent);
      c.stroke(tent);
      c.fillStyle = '#2a1018';
      c.fill(new Path2D(`M${a - 3} ${b + 6}L${a} ${b - 3}L${a + 3} ${b + 6}Z`));
    }
  c.restore();
}
function compass(c) {
  c.save();
  c.translate(528, TALL - 96);
  c.scale(1.4, 1.4);
  c.strokeStyle = '#1d0f0c';
  c.lineWidth = 1.5;
  for (const [r, tint] of [
    [29, '#1b1436c0'],
    [22, '#0000'],
  ]) {
    c.beginPath();
    c.arc(0, 0, r, 0, 7);
    c.fillStyle = tint;
    c.fill();
    c.strokeStyle = '#e9b659';
    c.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const length = i % 2 ? 20 : 37;
    c.fillStyle = '#ffe9ac';
    c.fill(new Path2D('M-6 0 L0 -' + length + ' L6 0 Z'));
    c.fillStyle = '#9a5f22';
    c.fill(new Path2D('M0 0 L0 -' + length + ' L6 0 Z'));
    c.rotate(Math.PI / 4);
  }
  c.beginPath();
  c.arc(0, 0, 5, 0, 7);
  c.fillStyle = '#3f8ff0';
  c.fill();
  c.font = '700 17px Cinzel, Georgia';
  c.textAlign = 'center';
  c.fillStyle = '#ffe6a0';
  c.fillText('N', 0, -41);
  c.restore();
}
// The floor plan of a dungeon, cut from the same rooms the walls are built from.
function plan(d) {
  const k = 7,
    pad = 12;
  const x0 = d.x + Math.min(...d.rooms.map(([x, , w]) => x - w / 2)) - pad,
    x1 = d.x + Math.max(...d.rooms.map(([x, , w]) => x + w / 2)) + pad,
    z0 = d.z + Math.min(...d.rooms.map(([, z, , h]) => z - h / 2)) - pad,
    z1 = d.z + Math.max(...d.rooms.map(([, z, , h]) => z + h / 2)) + pad;
  const [canvas, c] = sheet((x1 - x0) * k, (z1 - z0) * k);
  const tint = { crypt: '#5a5684', forge: '#8a4a30', ice: '#4a86b8' }[d.theme];
  c.fillStyle = c.createPattern(swatch(2, 0, 200, '#1c1a38'), 'repeat');
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.fillStyle = '#06041ad0';
  c.fillRect(0, 0, canvas.width, canvas.height);
  const rooms = (grow, style) => {
    c.fillStyle = style;
    c.beginPath();
    for (const [x, z, w, h] of d.rooms)
      c.rect(
        (d.x + x - w / 2 - x0 - grow) * k,
        (d.z + z - h / 2 - z0 - grow) * k,
        (w + 2 * grow) * k,
        (h + 2 * grow) * k,
      );
    c.fill();
  };
  c.shadowColor = tint;
  c.shadowBlur = 40;
  rooms(1.7, '#0a0614');
  c.shadowBlur = 0;
  rooms(1.3, '#d9a550');
  rooms(1, '#4a2a18');
  rooms(0.7, tint);
  rooms(0, c.createPattern(swatch(2, 0, 110, tint, 0.8), 'repeat'));
  rooms(0, '#fff0d01c');
  return { canvas, x0, z0, k };
}
// Paint the same world coordinates at two scales. North stays up in both views.
export function cartography(g) {
  const [atlas, c] = sheet(WIDE, TALL),
    rand = random(g.p.seed + 1818);
  ground(g, c);
  for (const z of zones) roads(c, z);
  for (const s of sites) landmark(c, s);
  woods(g, c, rand);
  for (const z of zones) {
    pond(c, z);
    village(c, z);
  }
  const world = { canvas: atlas, x0: LEFT, z0: TOP, k: K },
    plans = new Map();
  function layer() {
    const d = dungeonAt(g.p.x);
    if (!d) return world;
    if (!plans.has(d.id)) plans.set(d.id, plan(d));
    return plans.get(d.id);
  }
  // Where the world sits on a canvas: metres to pixels, and the pixel of the layer's corner.
  function view(canvas, full) {
    const l = layer(),
      { width: w, height: h } = canvas,
      { p } = g;
    if (!full) {
      const scale = w / (l === world ? 92 : 62);
      return { l, scale, x: w / 2 - (p.x - l.x0) * scale, y: h / 2 - (p.z - l.z0) * scale };
    }
    const wide = l.canvas.width / l.k,
      tall = l.canvas.height / l.k,
      scale = Math.min(w / wide, h / tall);
    return { l, scale, x: (w - wide * scale) / 2, y: (h - tall * scale) / 2 };
  }
  // The plain version has no labels or marks, for charts that add their own.
  function draw(canvas, full = false, plain = false) {
    const { p } = g,
      { width: w, height: h } = canvas,
      ctx = canvas.getContext('2d');
    const { l, scale, x: ox, y: oy } = view(canvas, full);
    const at = (e) => [ox + (e.x - l.x0) * scale, oy + (e.z - l.z0) * scale];
    // On a phone the chart is small, so the main names grow and the minor ones step aside.
    const small = full && canvas.clientWidth < 520;
    const size = full ? (w / 1080) * (small ? 1.4 : 1) : w / 260;
    // Past the edge of the drawn world lies unbroken forest.
    ctx.fillStyle = l === world ? '#24351f' : '#0b0a20';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(l.canvas, ox, oy, (l.canvas.width / l.k) * scale, (l.canvas.height / l.k) * scale);
    const shade = ctx.createRadialGradient(
      w / 2,
      h / 2,
      w * (full ? 0.36 : 0.3),
      w / 2,
      h / 2,
      w * (full ? 0.62 : 0.5),
    );
    shade.addColorStop(0, '#0c062200');
    shade.addColorStop(1, full ? '#0c0622b0' : '#0c062278');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
    if (plain) return;
    ctx.lineJoin = 'round';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    function dot([x, y], r, color) {
      ctx.fillStyle = color;
      ctx.strokeStyle = '#140a18';
      ctx.lineWidth = 1.8 * size;
      ctx.beginPath();
      ctx.arc(x, y, r * size, 0, 7);
      ctx.fill();
      ctx.stroke();
    }
    function text(str, [x, y], color, height, family = 'Georgia') {
      ctx.font = 'bold ' + Math.round(height * size) + 'px ' + family;
      ctx.fillStyle = color;
      ctx.strokeStyle = '#120a1ee0';
      ctx.lineWidth = height * 0.2 * size;
      if (full) {
        const half = ctx.measureText(str).width / 2 + 10 * size;
        x = clamp(x, half, w - half);
      }
      ctx.strokeText(str, x, y);
      ctx.fillText(str, x, y);
    }
    const lift = ([x, y], d) => [x, y - d * size];
    if (full && l === world) {
      // The country each unfinished quest speaks of glows softly.
      for (const q of g.active) {
        const goal = g.objective(q);
        if (!goal || dungeonAt(goal.x)) continue;
        const [x, y] = at(goal),
          r = 21 * scale,
          glow = ctx.createRadialGradient(x, y, r * 0.2, x, y, r);
        const ready = g.progress(q) >= q.need;
        glow.addColorStop(0, ready ? '#7dff7a66' : '#5fb4ff70');
        glow.addColorStop(0.85, ready ? '#7dff7a40' : '#5fb4ff48');
        glow.addColorStop(1, '#5fb4ff00');
        ctx.fillStyle = glow;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.save();
      ctx.scale(w / WIDE, w / WIDE);
      compass(ctx);
      ctx.restore();
      for (const z of zones) {
        const gap = z.level - p.level;
        text(z.name, at({ x: z.x, z: z.z - 66 }), '#ffe7a4', small ? 25 : 34, 'Cinzel, Georgia');
        text(
          'Level ' + z.level + '–' + z.high,
          at({ x: z.x, z: z.z - (small ? 49 : 53) }),
          gap > 4 ? '#ff7a5c' : gap > 1 ? '#ffb45a' : '#c8f090',
          19,
        );
        text(z.town, at({ x: z.x, z: z.z + 29 }), '#ffffff', 21);
      }
      for (const s of sites) {
        const spot = at(s);
        if (s.kind === 'portal') {
          const d = dungeons.find((x) => x.zone === s.zone);
          dot(spot, 11, '#3a1c70');
          text('◈', spot, '#d8a8ff', 20);
          if (!small) text(d.name, lift(spot, -25), '#e4c4ff', 17);
        } else if (!small && (s.zone < 5 || s.kind !== 'lair'))
          text(
            s.kind === 'camp' ? 'Camp' : s.kind === 'den' ? 'Den' : 'Lair',
            lift(spot, s.kind === 'camp' ? -30 : 0),
            s.kind === 'lair' ? '#ff9a86' : '#ffd9b0',
            15,
          );
      }
    }
    // Keep the glyph above its actual location as the player closes in.
    // Its leader and anchor still indicate the correct spot on both maps.
    const pins = [],
      inside = dungeonAt(p.x),
      reach = full ? 1e4 : l === world ? 49 : 33;
    for (const e of g.entities) {
      if (Math.abs(e.x - p.x) > reach || Math.abs(e.z - p.z) > reach || !g.live(e)) continue;
      if (dungeonAt(e.x) !== inside) continue;
      const spot = at(e);
      if (full && l !== world && !['portal', 'enemy'].includes(e.kind)) continue;
      if (e.companion) continue;
      if (e.kind === 'npc') {
        const mark = g.questMark(e);
        if (mark) pins.push([spot, mark, '#ffe03a']);
        else if (e.role === 'Flight trainer') pins.push([spot, '✦', '#67e6ff']);
        else if (!full) dot(spot, 4, '#82ff67');
      } else if (e.kind === 'enemy') {
        if (e.rank === 'boss' || e.rank === 'world') {
          if (full) {
            dot(spot, 13, '#7a1420');
            text('☠', spot, '#ffe3b0', 19);
            if (!small) text(e.name, lift(spot, -25), '#ffb09a', 16);
          } else dot(spot, 7, '#ff5a2a');
        } else if (!full)
          dot(
            spot,
            e.rank === 'normal' || e.rank === 'guard' ? 3.6 : 5.5,
            g.wants(e) ? '#ffd23a' : e.rank === 'rare' ? '#cfe4ff' : '#f24c35',
          );
      } else if (e.kind === 'beacon') dot(spot, 5, '#fff068');
      else if (e.kind === 'portal') {
        if (!full || l !== world) pins.push([spot, '◈', '#d8a8ff']);
      } else if (e.kind === 'wild') {
        if (!full || e.pet < 2) dot(spot, 5, '#91f6ff');
      } else if (!full && ['herb', 'ore', 'player', 'chest', 'shrine'].includes(e.kind))
        dot(
          spot,
          e.kind === 'herb' || e.kind === 'ore' ? 3.4 : 4,
          { herb: '#ffe25c', ore: '#ffa95c', chest: '#ffcc45', shrine: '#8df0ff', player: '#ffffff' }[e.kind],
        );
    }
    const goal = p.corpse || g.routeTarget;
    if (goal) {
      const a = at(p),
        b = at(goal);
      ctx.beginPath();
      ctx.moveTo(...a);
      ctx.lineTo(...b);
      ctx.strokeStyle = '#1a0c24b0';
      ctx.lineWidth = 5 * size;
      ctx.stroke();
      ctx.strokeStyle = '#ffeba7';
      ctx.lineWidth = 2.6 * size;
      ctx.setLineDash([7 * size, 6 * size]);
      ctx.stroke();
      ctx.setLineDash([]);
      const d = dist(p, goal),
        edge = reach * 0.8;
      const seen = full || d < edge;
      text(
        p.corpse && seen ? '☠' : '◆',
        seen ? b : at({ x: p.x + ((goal.x - p.x) * edge) / d, z: p.z + ((goal.z - p.z) * edge) / d }),
        '#fff6d0',
        seen ? 24 : 20,
      );
    }
    for (const [spot, mark, tint] of pins) {
      const rise = !full && spot[1] < h * 0.2 ? -18 : 20;
      ctx.beginPath();
      ctx.moveTo(...spot);
      ctx.lineTo(...lift(spot, rise * 0.55));
      ctx.lineWidth = 2 * size;
      ctx.strokeStyle = '#1c0f14';
      ctx.stroke();
      dot(spot, 3, tint);
      text(mark, lift(spot, rise), tint, 26);
    }
    for (const m of [...g.party, ...(p.pet >= 0 && !p.corpse ? [g.pet] : [])])
      dot(at(m), 4.4, m === g.pet ? '#ffb45a' : '#58b0ff');
    ctx.save();
    ctx.translate(...at(p));
    ctx.rotate(g.yaw);
    ctx.scale(size, size);
    const pointer = new Path2D('M0 -16L11 12L0 7L-11 12Z');
    ctx.strokeStyle = '#1a0c14';
    ctx.lineWidth = 4;
    ctx.stroke(pointer);
    ctx.fillStyle = '#fff6cf';
    ctx.fill(pointer);
    ctx.fillStyle = '#e8962e';
    ctx.fill(new Path2D('M0 -14L10 11L0 6Z'));
    ctx.restore();
  }
  // The world position under a point on the page, for clicks on the large map.
  draw.place = (canvas, clientX, clientY) => {
    const r = canvas.getBoundingClientRect(),
      { l, scale, x, y } = view(canvas, true);
    return {
      x: l.x0 + (((clientX - r.left) / r.width) * canvas.width - x) / scale,
      z: l.z0 + (((clientY - r.top) / r.height) * canvas.height - y) / scale,
    };
  };
  return draw;
}
