import { zones, clamp, dist, random, zoneAt } from './realm.js';

// Draw the land once for each save. The relief samples actual world elevations.
// Low-resolution washes blur together at the edges of each biome like tinted paper.
function parchment(g, c, rand) {
  const { width: w, height: h } = c.canvas;
  const colors = [
    [164, 172, 100],
    [222, 161, 81],
    [116, 165, 144],
    [196, 107, 73],
    [157, 126, 162],
    [196, 211, 203],
  ];
  c.fillStyle = '#d9bc85';
  c.fillRect(0, 0, w, h);
  for (const z of zones) {
    const cx = (z.x + 90) * 2,
      cy = (z.z + 270) * 2;
    const tint = colors[z.id].join(',');
    const wash = c.createRadialGradient(cx, cy, 24, cx, cy, 258);
    wash.addColorStop(0, 'rgb(' + tint + ')');
    wash.addColorStop(0.5, 'rgba(' + tint + ',.91)');
    wash.addColorStop(1, 'rgba(' + tint + ',0)');
    c.fillStyle = wash;
    c.fillRect(cx - 258, cy - 258, 516, 516);
  }
  const step = 4;
  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const a = x / 2 - 90,
        b = y / 2 - 270;
      const height = g.height(a, b);
      const light = height * 0.53 + (height - g.height(a + 6, b + 6)) * 1.4;
      c.fillStyle = light > 0 ? '#ffefd0' : '#422b22';
      c.globalAlpha = clamp(Math.abs(light) * 0.044, 0, 0.43);
      c.fillRect(x, y, step, step);
    }
  }
  c.globalAlpha = 1;
  // Stippling and darkened margins sit beneath the pen lines.
  const paper = c.getImageData(0, 0, w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const edge = Math.min(x, y, w - x, h - y);
      const mark = (rand() - 0.48) * 25 - 76 * Math.max(0, 1 - edge / 23) ** 2;
      const offset = 4 * (y * w + x);
      for (let j = 0; j < 3; j++) paper.data[offset + j] += mark;
    }
  }
  c.putImageData(paper, 0, 0);
}

function symbol(c, x, y, scale, peak, zone) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  const shape = peak
    ? 'M-15 5 L-4 -9 L0 -15 L8 -4 L15 5 L6 3 L3 6 L-4 4 Z'
    : 'M-2 5 L-2 1 L-8 2 L-4 -4 L-6 -4 L0 -15 L6 -4 L4 -4 L8 2 L2 1 L2 5 Z';
  const mark = new Path2D(shape);
  c.fillStyle = peak ? '#ae8b62' : ['#445f38', '#9f5b25', '#325f50', '#792e24', '#593e6e', '#426266'][zone];
  c.strokeStyle = '#462a1ac9';
  c.fill(mark);
  c.stroke(mark);
  c.fillStyle = peak ? '#fff4cece' : '#ffe4a480';
  c.fill(
    new Path2D(
      peak ? 'M-12 2 L0 -14 L5 -6 L0 -8 L-1 -3 L-4 -5 Z' : 'M0 -13 L0 -6 L-4 -4 Z M0 -5 L0 -3 L-6 0 Z',
    ),
  );
  c.fillStyle = '#23192266';
  c.fill(new Path2D(peak ? 'M0 -7 L4 -5 L12 3 L5 1 L2 4 Z' : 'M0 -9 L6 1 L0 0 Z'));
  c.restore();
}

function wilderness(g, c, rand) {
  const marks = [];
  for (let i = 0; i < 240; i++) {
    const x = rand() * 510 - 75,
      z = rand() * 330 - 255;
    const zone = zoneAt(x, z);
    const peak = g.height(x, z) > 2;
    const n = peak ? 3 : 7;
    for (let k = 0; k < n; k++) {
      const u = x + rand() * 24 - 12,
        v = z + rand() * 20 - 10;
      if (
        Math.min(Math.abs(u - zone.x), Math.abs(v - zone.z)) < 10 ||
        Math.hypot(u - zone.x, v - zone.z) < 27
      )
        continue;
      marks.push({
        x: (u + 90) * 2,
        y: (v + 270) * 2,
        scale: 0.46 + rand() * (peak ? 0.9 : 0.43),
        peak,
        zone: zone.id,
      });
    }
  }
  c.globalAlpha = 0.76;
  marks.sort((a, b) => a.y - b.y);
  for (const m of marks) symbol(c, m.x, m.y, m.scale, m.peak, m.zone);
  c.globalAlpha = 1;
}
function township(c, z) {
  c.save();
  c.translate((z.x + 90) * 2, (z.z + 270) * 2);
  for (let j = 0; j < 2; j++) {
    c.beginPath();
    for (let t = -180; t <= 180; t += 4)
      c.lineTo(j ? t : 4.2 * Math.sin((z.z + t / 2) * 0.07), j ? 4.5 * Math.sin((z.x + t / 2) * 0.1) : t);
    for (const [width, tint] of [
      [8, '#51331b6b'],
      [5, '#ffdd9e'],
      [1, '#fef0c6'],
    ]) {
      c.lineWidth = width;
      c.strokeStyle = tint;
      c.stroke();
    }
  }
  const shore = new Path2D('M36 7 Q35 -10 50 -9 Q65 -9 65 5 Q66 23 50 21 Q38 21 36 7 Z');
  c.strokeStyle = '#45332599';
  c.lineWidth = 4;
  c.stroke(shore);
  c.strokeStyle = '#ffe1aa';
  c.lineWidth = 2;
  c.stroke(shore);
  const lake = c.createRadialGradient(51, 4, 2, 50, 6, 15);
  lake.addColorStop(0, '#216585');
  lake.addColorStop(1, '#72c5c5');
  c.fillStyle = lake;
  c.fill(shore);
  c.strokeStyle = '#f9f4c9ce';
  c.lineWidth = 1;
  c.stroke(new Path2D('M40 9 l9 0 M45 13 l5 0 M51 3 l10 0'));
  for (const [a, b] of [
    [-11, -11],
    [12, -12],
    [-17, 8],
    [12, 16],
    [-13, 19],
  ]) {
    c.save();
    c.translate(a * 2, b * 2);
    c.strokeStyle = '#352116';
    c.lineWidth = 1.5;
    c.fillStyle = '#f6d397';
    c.fillRect(-5, -4, 10, 8);
    c.strokeRect(-5, -4, 10, 8);
    c.fillStyle = '#553124';
    c.fillRect(-1, 0, 3, 4);
    const roof = new Path2D('M-7 -2 L-1 -9 L3 -9 L7 -2 Z');
    c.fillStyle = '#98452b';
    c.fill(roof);
    c.stroke(roof);
    c.restore();
  }
  c.restore();
}
function compass(c) {
  c.save();
  c.translate(58, 659);
  c.strokeStyle = '#50321f';
  c.lineWidth = 1.5;
  c.beginPath();
  c.arc(0, 0, 22, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.arc(0, 0, 26, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 8; i++) {
    const length = i % 2 ? 20 : 35;
    const ray = new Path2D('M-6 0 L0 -' + length + ' L6 0 Z');
    c.fillStyle = '#f8deb0';
    c.fill(ray);
    c.stroke(ray);
    c.fillStyle = '#50321f';
    c.fill(new Path2D('M0 0 L0 -' + length + ' L6 0 Z'));
    c.rotate(Math.PI / 4);
  }
  c.beginPath();
  c.arc(0, 0, 5, 0, Math.PI * 2);
  c.fillStyle = '#882918';
  c.fill();
  c.stroke();
  c.font = 'bold 17px Georgia';
  c.textAlign = 'center';
  c.fillStyle = '#442719';
  c.fillText('N', 0, -39);
  c.restore();
}
// Paint the same world coordinates at two scales. North stays up in both views.
export function cartography(g) {
  const atlas = document.createElement('canvas');
  atlas.width = 1080;
  atlas.height = 720;
  const c = atlas.getContext('2d');
  const rand = random(g.p.seed + 1818);
  parchment(g, c, rand);
  wilderness(g, c, rand);
  for (const z of zones) township(c, z);
  return function draw(canvas, full = false) {
    const p = g.p,
      w = canvas.width,
      h = canvas.height;
    const ctx = canvas.getContext('2d'),
      scale = full ? w / 540 : w / 92;
    const x0 = full ? 90 * scale : w * 0.5 - p.x * scale,
      y0 = full ? 270 * scale : h * 0.5 - p.z * scale;
    ctx.fillStyle = '#263749';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(atlas, x0 - 90 * scale, y0 - 270 * scale, 540 * scale, 360 * scale);
    if (full) {
      compass(ctx);
      ctx.strokeStyle = '#f7dc9c98';
      ctx.lineWidth = 2;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.strokeStyle = '#3a251e98';
      ctx.lineWidth = 1;
      ctx.strokeRect(9, 9, w - 18, h - 18);
    } else {
      const shade = ctx.createRadialGradient(w / 2, h / 2, w * 0.31, w / 2, h / 2, w * 0.5);
      shade.addColorStop(0, '#25141b00');
      shade.addColorStop(1, '#25141b77');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, h);
    }
    function dot(x, z, r, color) {
      ctx.fillStyle = color;
      ctx.strokeStyle = '#201912';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x0 + x * scale, y0 + z * scale, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    function text(str, x, z, color, size, family = 'Georgia') {
      ctx.font = 'bold ' + size + 'px ' + family;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.strokeStyle = '#17151dd9';
      ctx.lineWidth = 4;
      ctx.strokeText(str, x0 + x * scale, y0 + z * scale);
      ctx.fillText(str, x0 + x * scale, y0 + z * scale);
    }
    // Keep the glyph above its actual location as the player closes in.
    // Its leader and anchor still indicate the correct spot on both maps.
    const pins = [];
    for (const e of g.entities) {
      if (!full && (Math.abs(e.x - p.x) > 49 || Math.abs(e.z - p.z) > 49)) continue;
      if (!g.live(e)) continue;
      if (e.kind === 'npc') {
        const mark = g.questMark(e);
        if (mark) pins.push([e, mark, '#ffed68']);
        else if (e.role === 'Flight trainer') pins.push([e, '✦', '#67e6ff']);
        else if (!full) dot(e.x, e.z, 4, '#82ff67');
      } else if (e.kind === 'beacon' || e.kind === 'herb') dot(e.x, e.z, full ? 3 : 5, '#fff068');
      else if (e.kind === 'wild' && (!full || e.pet < 2)) dot(e.x, e.z, 5, '#91f6ff');
      else if (!full && ['enemy', 'player', 'chest'].includes(e.kind))
        dot(e.x, e.z, 4, e.kind === 'enemy' ? '#f24c35' : e.kind === 'chest' ? '#ffcc45' : 'white');
    }
    if (full)
      for (const z of zones) {
        text(z.name, z.x, z.z - 63, '#fff1bf', 31, 'Cinzel, Georgia');
        text('Lv ' + z.level + '–' + z.high, z.x, z.z - 47, '#fff3d8', 21);
        text(z.town, z.x, z.z + 31, '#fff6da', 23);
      }
    const goal = p.corpse || g.routeTarget;
    if (goal) {
      const x = x0 + goal.x * scale,
        y = y0 + goal.z * scale;
      ctx.strokeStyle = '#3a1820ad';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x0 + p.x * scale, y0 + p.z * scale);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.strokeStyle = '#ffeba7';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (full || dist(p, goal) < 39) text(p.corpse ? '☠' : '◆', goal.x, goal.z, '#fff', 34);
      else {
        const d = dist(p, goal);
        text('◆', p.x + ((goal.x - p.x) * 39) / d, p.z + ((goal.z - p.z) * 39) / d, '#fff', 22);
      }
    }
    for (const [e, mark, tint] of pins) {
      const x = x0 + e.x * scale,
        y = y0 + e.z * scale;
      const rise = !full && y < h * 0.2 ? -18 : 22;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - rise * 0.55);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#322114';
      ctx.stroke();
      dot(e.x, e.z, 3, tint);
      text(mark, e.x, e.z - rise / scale, tint, full ? 28 : 26);
    }
    ctx.save();
    ctx.translate(x0 + p.x * scale, y0 + p.z * scale);
    ctx.rotate(g.yaw);
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(11, 12);
    ctx.lineTo(0, 8);
    ctx.lineTo(-11, 12);
    ctx.closePath();
    ctx.strokeStyle = '#21202b';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#fffbe7';
    ctx.fill();
    ctx.fillStyle = '#e49e42';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(10, 11);
    ctx.lineTo(0, 7);
    ctx.fill();
    ctx.restore();
  };
}
