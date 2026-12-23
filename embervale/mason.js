// The mason's tools: stones laid on a canvas, with a second canvas for their relief, moss and metal. One
// quarter of a floor is painted, then mirrored four times.
import { random } from './realm.js';
import { canvasOf } from './gallery.js';

export const size = 1024,
  right = Math.PI / 2;
function board() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  c.lineCap = c.lineJoin = 'round';
  return c;
}

// Irregular flags, grown around scattered seeds that mirror cleanly across both axes. Metres.
export function flags(rand, inner, outer, gap) {
  const seeds = [];
  for (let tries = 0; tries < 9000; tries++) {
    let x = rand() * outer,
      z = rand() * outer;
    if (x < gap * 0.5) x = 0;
    if (z < gap * 0.5) z = 0;
    const r = Math.hypot(x, z);
    if (r > outer || r < inner) continue;
    const room = gap * (0.8 + 0.55 * rand());
    if (seeds.every((s) => Math.hypot(s[0] - x, s[1] - z) > room)) seeds.push([x, z]);
  }
  const all = seeds.flatMap(([x, z]) => [
    [x, z],
    [-x, z],
    [x, -z],
    [-x, -z],
  ]);
  return seeds.map(([x, z]) => {
    const w = gap * 2;
    let cell = [
      [x - w, z - w],
      [x + w, z - w],
      [x + w, z + w],
      [x - w, z + w],
    ];
    for (const [p, q] of all) {
      const dx = p - x,
        dz = q - z,
        far = dx * dx + dz * dz;
      if (far < 1e-6 || far > 16 * gap * gap) continue;
      // Keep the side of the bisector nearer this seed, less half a joint.
      const limit = far / 2 - 0.016 * Math.sqrt(far);
      const side = ([u, v]) => (u - x) * dx + (v - z) * dz - limit;
      const next = [];
      cell.forEach((a, i) => {
        const b = cell[(i + 1) % cell.length],
          sa = side(a),
          sb = side(b);
        if (sa <= 0) next.push(a);
        if (sa * sb < 0)
          next.push([a[0] + ((b[0] - a[0]) * sa) / (sa - sb), a[1] + ((b[1] - a[1]) * sa) / (sa - sb)]);
      });
      cell = next;
    }
    return cell;
  });
}
// Courses of setts laid around the ring. Each stone is a slightly crooked wedge.
export function courses(rand, rings, width) {
  const cells = [];
  for (let k = 0; k + 1 < rings.length; k++) {
    const r0 = rings[k] + 0.016,
      r1 = rings[k + 1] - 0.016;
    const n = Math.max(3, Math.round((r0 * right) / width));
    const edges = [0];
    for (let i = 1; i < n; i++) edges.push(((i + (rand() - 0.5) * 0.5) / n) * right);
    edges.push(right);
    for (let i = 0; i < n; i++) {
      const slack = 0.016 / r0,
        a = edges[i] + (i ? slack : 0),
        b = edges[i + 1] - (i < n - 1 ? slack : 0);
      const cut = () => (rand() - 0.5) * 0.09;
      const at = (r, t) => [Math.cos(t) * r, Math.sin(t) * r];
      cells.push([
        at(r0, a),
        at(r0, (a + b) / 2),
        at(r0, b),
        at(r1 + cut(), b),
        at(r1, (a + b) / 2),
        at(r1 + cut(), a),
      ]);
    }
  }
  return cells;
}

// `reach` is how many metres the canvas covers.
export function mason(seed, reach) {
  const rand = random(seed),
    m = size / reach;
  const spot = (r, a) => [Math.cos(a) * r * m, Math.sin(a) * r * m];
  const c = board(),
    // Red holds height, green holds moss and blue holds gold.
    relief = board();
  const third = 1 / 3;
  const rock = canvasOf('materials', [2 * third + 0.004, 0.004, third - 0.008, third - 0.008], 420, 420);
  const joints = [];
  // The dark bed under all stones.
  const bed = (draw) => {
    for (const [sheet, color] of [[c, '#17140f'], [relief, '#180000']]) {
      sheet.save();
      sheet.globalCompositeOperation = 'source-over';
      sheet.fillStyle = color;
      sheet.beginPath();
      draw(sheet);
      sheet.fill();
      sheet.restore();
    }
    relief.globalCompositeOperation = 'lighter';
  };
  // Set one stone. `dark` takes some light away, `hue` and `grey` choose its colour.
  const lay = (cell, dark = 0, hue = [30, 64], grey = [9, 22]) => {
    const path = new Path2D();
    let x = 0,
      y = 0,
      reach = 0;
    cell.forEach((a, i) => {
      const b = cell[(i + 1) % cell.length],
        before = cell[(i + cell.length - 1) % cell.length];
      const mix = (p, q, t) => [(p[0] + (q[0] - p[0]) * t) * m, (p[1] + (q[1] - p[1]) * t) * m];
      path.lineTo(...mix(a, before, 0.16));
      path.quadraticCurveTo(a[0] * m, a[1] * m, ...mix(a, b, 0.16));
      x += (a[0] * m) / cell.length;
      y += (a[1] * m) / cell.length;
    });
    path.closePath();
    for (const a of cell) reach = Math.max(reach, Math.hypot(a[0] * m - x, a[1] * m - y));
    const w = reach * 2.1;
    c.save();
    c.clip(path);
    c.save();
    c.translate(x, y);
    c.rotate(rand() * 6);
    c.drawImage(rock, 95 + rand() * 60, [80, 224][Math.floor(rand() * 2)], 125, 66, -w / 2, -w / 2, w, w);
    // Keep the painted brushwork, but trade the violet for weathered umber and olive.
    c.globalCompositeOperation = 'color';
    c.fillStyle = `hsl(${hue[0] + rand() * (hue[1] - hue[0])},${grey[0] + rand() * (grey[1] - grey[0])}%,50%)`;
    c.fillRect(-w, -w, w * 2, w * 2);
    c.globalCompositeOperation = 'multiply';
    c.fillStyle = `hsl(40,12%,${62 + rand() * 30 - dark}%)`;
    c.fillRect(-w, -w, w * 2, w * 2);
    c.restore();
    // Worn pale crowns fall away into dirty rims.
    const crown = c.createRadialGradient(x, y, 0, x, y, reach);
    crown.addColorStop(0, '#ffeec81c');
    crown.addColorStop(0.55, '#ffeec808');
    crown.addColorStop(1, '#0d0c1470');
    c.fillStyle = crown;
    c.fill(path);
    // A few stones have split.
    if (rand() < 0.3) {
      const a = rand() * 6;
      const crack = new Path2D();
      let px = x - Math.cos(a) * reach,
        py = y - Math.sin(a) * reach;
      crack.moveTo(px, py);
      for (let k = 0; k < 7; k++) {
        px += (Math.cos(a) * reach) / 3.4 + (rand() - 0.5) * 13;
        py += (Math.sin(a) * reach) / 3.4 + (rand() - 0.5) * 13;
        crack.lineTo(px, py);
      }
      c.lineWidth = 2.2;
      c.strokeStyle = '#0d0b10b0';
      c.stroke(crack);
      c.translate(1.6, 1.6);
      c.lineWidth = 1;
      c.strokeStyle = '#ffe9bd50';
      c.stroke(crack);
    }
    c.restore();
    relief.save();
    relief.clip(path);
    const lift = 96 + Math.floor(rand() * 46);
    relief.fillStyle = `rgb(${lift},0,0)`;
    relief.fill(path);
    relief.globalCompositeOperation = 'source-over';
    for (const [width, level] of [
      [15, 0.84],
      [9, 0.62],
      [4, 0.36],
    ]) {
      relief.lineWidth = width;
      relief.strokeStyle = `rgb(${Math.round(lift * level)},0,0)`;
      relief.stroke(path);
    }
    relief.restore();
    joints.push(path);
    return path;
  };

  // Metal is laid on its own sheet, so that centuries of boots can wear it away.
  const gold = board();
  const metal = (tones, far = 7) => {
    const shine = gold.createRadialGradient(0, 0, 0, 0, 0, far * m);
    for (let i = 0; i <= 24; i++) shine.addColorStop(i / 24, tones[i % 3]);
    gold.strokeStyle = gold.fillStyle = shine;
  };
  const line = (width, draw) => {
    gold.lineWidth = width;
    gold.beginPath();
    draw(gold);
    gold.stroke();
  };
  function inlay(far = 7, wear = 900) {
    gold.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < wear; k++) {
      const [x, y] = spot(rand() * far, rand() * right);
      gold.globalAlpha = 0.12 + rand() * 0.5;
      gold.beginPath();
      gold.ellipse(x, y, 2 + rand() * 13, 1 + rand() * 5, rand() * 3, 0, 7);
      gold.fill();
    }
    gold.globalAlpha = 1;
    // Joints cut through the inlay.
    gold.lineWidth = 2;
    for (const path of joints) gold.stroke(path);
    const stain = (color) => {
      const c2 = board();
      c2.drawImage(gold.canvas, 0, 0);
      c2.globalCompositeOperation = 'source-in';
      c2.fillStyle = color;
      c2.fillRect(0, 0, size, size);
      return c2.canvas;
    };
    const groove = stain('#0c0808');
    c.globalAlpha = 0.55;
    for (const [x, y] of [
      [-3, -3],
      [3, 3],
      [-3, 2],
      [2, -3],
    ])
      c.drawImage(groove, x, y);
    c.globalAlpha = 1;
    c.drawImage(gold.canvas, 0, 0);
    relief.globalCompositeOperation = 'lighter';
    relief.drawImage(stain('#1000ff'), 0, 0);
  }
  // Moss creeps out of the joints in soft tufts, thickest around the rim.
  function moss(far = 9.4, count = 9000) {
    relief.save();
    relief.lineCap = 'round';
    for (const path of joints) {
      if (rand() < 0.35) continue;
      // Cushions of all sizes along the joint, each a little paler on top. An even line would look drawn with
      // a pen.
      const wide = 6 + rand() * 13;
      for (const [k, shade] of [[1, 20], [0.68, 34], [0.36, 50]]) {
        relief.setLineDash(
          Array.from(
            { length: 6 }, (_, i) => (i % 2 ? wide * (0.9 + rand() * 1.5) : 0.5 + rand() * wide * 1.2)
          )
        );
        relief.lineDashOffset = rand() * 60;
        relief.lineWidth = wide * k * (0.8 + rand() * 0.4);
        relief.strokeStyle = `rgb(0,${shade + Math.floor(rand() * 12)},0)`;
        relief.stroke(path);
      }
    }
    relief.setLineDash([]);
    for (let k = 0; k < count; k++) {
      const r = far * Math.sqrt(rand()),
        a = rand() * right;
      const [x, y] = spot(r, a);
      const drift = 0.5 + 0.5 * Math.sin(x * 0.017 + 2 * Math.sin(y * 0.011)) * Math.cos(y * 0.015);
      if (rand() > drift * (0.35 + 0.65 * (r / far) ** 2)) continue;
      relief.fillStyle = `rgb(0,${18 + Math.floor(rand() * 42)},0)`;
      relief.beginPath();
      relief.ellipse(x, y, 2 + rand() * 6, 1.5 + rand() * 4, rand() * 3, 0, 7);
      relief.fill();
    }
    relief.restore();
  }
  return { rand, m, spot, c, relief, joints, bed, lay, gold, metal, line, inlay, moss };
}
