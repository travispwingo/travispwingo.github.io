// The old dais at the heart of every town and before every dungeon: dark flagstones, mossy joints and a worn
// ring of gold runes that still holds some light. One quarter is painted, then mirrored four times.
import * as T from './lib/three.module.min.js';
import { zones, sites, random } from './realm.js';
import { canvasOf } from './gallery.js';

const size = 1024,
  radius = 9.4,
  right = Math.PI / 2,
  m = size / radius;
const spot = (r, a) => [Math.cos(a) * r * m, Math.sin(a) * r * m];
function board() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  c.lineCap = c.lineJoin = 'round';
  return c;
}

// Irregular flags, grown around scattered seeds that mirror cleanly across both axes. Metres.
function flags(rand, inner, outer, gap) {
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
function courses(rand, rings, width) {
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

function paint() {
  const rand = random(4471);
  const c = board(),
    // Red holds height, green holds moss and blue holds gold.
    relief = board();
  const third = 1 / 3;
  const rock = canvasOf('materials', [2 * third + 0.004, 0.004, third - 0.008, third - 0.008], 420, 420);
  c.fillStyle = '#17140f';
  c.fillRect(0, 0, size, size);
  relief.fillStyle = '#180000';
  relief.fillRect(0, 0, size, size);
  relief.globalCompositeOperation = 'lighter';

  const lay = (cell, dark = 0) => {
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
    c.fillStyle = `hsl(${30 + rand() * 34},${9 + rand() * 13}%,50%)`;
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
    return path;
  };
  const joints = [
    ...flags(rand, 0, 4.72, 0.72).map((cell) => lay(cell)),
    ...courses(rand, [6.2, 6.92, 7.55, 8.3, 8.92, 9.7], 0.86).map((cell) => lay(cell)),
  ];
  // Everything beyond the inner floor is covered by dressed kerbs, which carry the gold.
  c.save();
  c.beginPath();
  c.arc(0, 0, 6.2 * m, 0, 7);
  c.arc(0, 0, 4.7 * m, 7, 0, true);
  c.fillStyle = '#17140f';
  c.fill();
  c.restore();
  relief.save();
  relief.globalCompositeOperation = 'source-over';
  relief.beginPath();
  relief.arc(0, 0, 6.2 * m, 0, 7);
  relief.arc(0, 0, 4.7 * m, 7, 0, true);
  relief.fillStyle = '#180000';
  relief.fill();
  relief.restore();
  joints.push(...courses(rand, [4.72, 6.19], 1.3).map((cell) => lay(cell, 14)));

  // Gold is laid on its own sheet, so that centuries of boots can wear it away.
  const gold = board();
  const metal = gold.createRadialGradient(0, 0, 0, 0, 0, 7 * m);
  for (let i = 0; i <= 24; i++) metal.addColorStop(i / 24, ['#a8742a', '#e2ae52', '#c08a38'][i % 3]);
  gold.strokeStyle = gold.fillStyle = metal;
  const line = (width, draw) => {
    gold.lineWidth = width;
    gold.beginPath();
    draw(gold);
    gold.stroke();
  };
  for (const [r, w] of [
    [2.3, 3],
    [2.42, 1.6],
    [4.86, 7],
    [5.01, 2.4],
    [5.9, 2.4],
    [6.05, 7],
  ])
    line(w, () => gold.arc(0, 0, r * m, 0, right));
  // Vine scrolls run between the rings. Each wave ends in a curl with a pair of leaves.
  const waves = 5;
  for (let k = 0; k < waves; k++) {
    const mid = ((k + 0.5) / waves) * right,
      half = right / waves / 2,
      s = k % 2 ? 1 : -1;
    line(4.5, () => {
      gold.moveTo(...spot(5.455 - s * 0.27, mid - half));
      gold.bezierCurveTo(
        ...spot(5.455 - s * 0.2, mid - half * 0.45),
        ...spot(5.455 + s * 0.36, mid - half * 0.7),
        ...spot(5.455 + s * 0.3, mid),
      );
      gold.bezierCurveTo(
        ...spot(5.455 + s * 0.24, mid + half * 0.6),
        ...spot(5.455 - s * 0.24, mid + half * 0.55),
        ...spot(5.455 - s * 0.2, mid + half * 0.08),
      );
      gold.bezierCurveTo(
        ...spot(5.455 - s * 0.17, mid - half * 0.22),
        ...spot(5.455 + s * 0.13, mid - half * 0.2),
        ...spot(5.455 + s * 0.08, mid + half * 0.12),
      );
    });
    line(3.4, () => {
      gold.moveTo(...spot(5.455 + s * 0.3, mid));
      gold.quadraticCurveTo(
        ...spot(5.455 + s * 0.32, mid + half * 0.75),
        ...spot(5.455 + s * 0.27, mid + half),
      );
    });
    for (const [at, r, turn] of [
      [mid - half * 0.62, 5.455 + s * 0.12, 0.7],
      [mid + half * 0.72, 5.455 + s * 0.02, -0.6],
      [mid + half * 0.4, 5.455 + s * 0.27, 0.3],
    ]) {
      gold.save();
      gold.translate(...spot(r, at));
      gold.rotate(at + right + s * turn);
      gold.beginPath();
      gold.moveTo(-0.15 * m, 0);
      gold.quadraticCurveTo(0, -0.085 * m, 0.16 * m, 0);
      gold.quadraticCurveTo(0, 0.085 * m, -0.15 * m, 0);
      gold.fill();
      gold.restore();
    }
  }
  // Slender star points at the compass. The mirror completes whatever lies on an axis.
  const star = (r0, r1, a, width, at = 0.4) => {
    const mid = r0 + (r1 - r0) * at;
    for (const [side, alpha] of [
      [1, 1],
      [-1, 0.55],
    ]) {
      gold.globalAlpha = alpha;
      gold.beginPath();
      gold.moveTo(...spot(r1, a));
      gold.lineTo(...spot(mid, a + (side * width) / mid));
      gold.lineTo(...spot(r0, a));
      gold.closePath();
      gold.fill();
    }
    gold.globalAlpha = 1;
  };
  star(4.45, 6.75, 0, 0.17, 0.44);
  star(4.45, 6.75, right, 0.17, 0.44);
  star(0.12, 2.24, 0, 0.17, 0.2);
  star(0.12, 2.24, right, 0.17, 0.2);
  star(0.3, 1.5, right / 2, 0.12, 0.25);
  // Small runes stand around the inner ring.
  const runes = [
    'M-6 10V-10L6 -3L-6 3',
    'M-6 -10L6 10M6 -10L-6 10M0 -12V12',
    'M0 12V-10M-8 -2L0 -11L8 -2',
    'M-5 -11V11M-5 -1L7 -10M-5 -1L7 10',
    'M-7 -9L0 0L7 -9M0 0V12',
  ];
  gold.lineWidth = 2.6;
  for (let k = 0; k < 9; k++) {
    gold.save();
    const a = ((k + 0.5) / 9) * right;
    gold.translate(...spot(2.72, a));
    gold.rotate(a + right);
    gold.stroke(new Path2D(runes[(k * 3) % 5]));
    gold.restore();
  }
  gold.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < 900; k++) {
    const [x, y] = spot(rand() * 7, rand() * right);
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

  // Moss creeps out of the joints in soft tufts, thickest around the rim.
  relief.save();
  for (const path of joints) {
    if (rand() < 0.35) continue;
    relief.lineWidth = 5 + rand() * 12;
    relief.strokeStyle = `rgb(0,${22 + Math.floor(rand() * 34)},0)`;
    relief.stroke(path);
  }
  for (let k = 0; k < 9000; k++) {
    const r = 9.4 * Math.sqrt(rand()),
      a = rand() * right;
    const [x, y] = spot(r, a);
    const drift = 0.5 + 0.5 * Math.sin(x * 0.017 + 2 * Math.sin(y * 0.011)) * Math.cos(y * 0.015);
    if (rand() > drift * (0.35 + 0.65 * (r / 9.4) ** 2)) continue;
    relief.fillStyle = `rgb(0,${18 + Math.floor(rand() * 42)},0)`;
    relief.beginPath();
    relief.ellipse(x, y, 2 + rand() * 6, 1.5 + rand() * 4, rand() * 3, 0, 7);
    relief.fill();
  }
  relief.restore();

  // The rim breaks up into the surrounding earth, stone by stone.
  c.globalCompositeOperation = 'destination-out';
  for (let k = 0; k < 130; k++) {
    const [x, y] = spot(9.42 - rand() * rand() * 0.75, rand() * right);
    const s = 7 + rand() * 24;
    c.globalAlpha = 0.3 + 0.6 * rand();
    c.beginPath();
    c.ellipse(x, y, s * 1.4, s, rand() * 3, 0, 7);
    c.fill();
  }
  c.globalAlpha = 1;
  const fade = c.createRadialGradient(0, 0, 8.7 * m, 0, 0, 9.38 * m);
  fade.addColorStop(0, '#0000');
  fade.addColorStop(1, '#000');
  c.fillStyle = fade;
  c.fillRect(0, 0, size, size);
  return [c.canvas, relief.canvas];
}

// What settles in the joints, the light left in the gold, and a wash over the stone, zone by zone.
const moods = [
  { growth: 0x5c7d1e, light: 0xffa63a, stone: 0xfff4e2 },
  { growth: 0x9a7a1c, light: 0xff8f2e, stone: 0xffe6c8 },
  { growth: 0x3a6238, light: 0xc6e86a, stone: 0xd0ded2 },
  { growth: 0x2c1f22, light: 0xff5a18, stone: 0xcdb0aa },
  { growth: 0x55486f, light: 0xe79bff, stone: 0xded2f2 },
  { growth: 0xb9c9dd, light: 0x8fd4ff, stone: 0xdce6f4 },
];
export function plaza(scene, height) {
  const [map, bumpMap] = paint().map((canvas, i) => {
    const t = new T.CanvasTexture(canvas);
    if (!i) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
    t.flipY = false;
    return t;
  });
  map.addEventListener('dispose', () => bumpMap.dispose());
  const materials = moods.map(({ growth, light, stone }) => {
    const material = new T.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: 5,
      color: stone,
      transparent: true,
      depthWrite: false,
      roughness: 0.8,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    material.onBeforeCompile = (shader) => {
      shader.uniforms.growth = { value: new T.Color(growth) };
      shader.uniforms.light = { value: new T.Color(light) };
      shader.vertexShader =
        'varying vec2 floorAt;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nfloorAt=(modelMatrix*vec4(position,1.)).xz;',
        );
      shader.fragmentShader =
        'varying vec2 floorAt; uniform vec3 growth,light;\n' +
        shader.fragmentShader
          .replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        vec3 relief=texture2D(bumpMap,vBumpMapUv).rgb;
        // Moss ignores the mirror, so no two quarters of the ring match.
        float drift=.5+.3*sin(floorAt.x*.83+1.9*sin(floorAt.y*.51))+.2*sin(floorAt.y*1.27-floorAt.x*.6);
        drift*=.72+.42*sin(floorAt.x*4.3+2.*sin(floorAt.y*3.1))*sin(floorAt.y*3.7+floorAt.x);
        float tufts=relief.g*3.4*smoothstep(.08,.8,drift);
        float cover=smoothstep(.13,.34,tufts)*(1.-.75*relief.b);
        diffuseColor.rgb=mix(diffuseColor.rgb,growth*(.35+3.*relief.g),cover*.92);
      `,
          )
          .replace(
            '#include <emissivemap_fragment>',
            `
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=light*relief.b*(1.-cover)*.42;
      `,
          );
    };
    return material;
  });
  const disc = (id, x, z, r) => {
    const g = new T.RingGeometry(0, r, 48, 8);
    g.rotateX(-Math.PI / 2);
    const { position: p, uv } = g.attributes;
    for (let i = 0; i < p.count; i++) {
      uv.setXY(i, p.getX(i) / r, p.getZ(i) / r);
      p.setY(i, height(x + p.getX(i), z + p.getZ(i)));
    }
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, materials[id]);
    mesh.position.set(x, 0.02, z);
    mesh.receiveShadow = true;
    mesh.renderOrder = -1;
    scene.add(mesh);
    return mesh;
  };
  return [
    ...zones.map((zone) => disc(zone.id, zone.x, zone.z, radius)),
    ...sites.filter((s) => s.kind === 'portal').map((s) => disc(s.zone, s.x, s.z + 5.4, 5)),
  ];
}
