import * as T from './lib/three.module.min.js';
import { surface } from './paint.js';

const flesh = [0xeaaa7a, 0xffc199, 0x749344, 0xe59665];
const mane = [0x502d20, 0xe3ac55, 0x241c24, 0xb04b19];
const golden = 0xefad40;
const widths = [0.135, 0.122, 0.181, 0.168];
const lengths = [0.326, 0.318, 0.341, 0.343];
const crown = 2.24;

// Paint the front of each head in the same coordinates used by the sculpt.
// The projecting nose, brow, cheekbone and jaw all share one continuous skin.
function paintFace(c, race) {
  const elf = race === 1,
    orc = race === 2;
  c.save();
  c.translate(256 + 512 * (race % 2), 512 * Math.floor(race / 2));
  c.scale(2.5, 2.5);
  const skin = '#' + flesh[race].toString(16);
  const hair = ['#482319', '#995d2a', '#241c18', '#973e13'][race];
  const shade = orc ? '#423529' : '#873b2d';
  c.fillStyle = skin;
  c.fillRect(-105, 0, 210, 205);
  const paint = (color, path, opacity = 1) => {
    c.globalAlpha = opacity;
    c.fillStyle = color;
    c.fill(new Path2D(path));
    c.globalAlpha = 1;
  };
  const wash = (x, y, w, h, color, opacity) => {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, color + '00');
    c.globalAlpha = opacity;
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  };
  wash(0, 38, 109, 68, hair, 0.74);
  wash(0, 72, 72, 32, '#ffe29f', 0.72);
  wash(0, 161, 106, 55, shade, 0.51);
  if (race === 0 || race === 3) {
    paint(hair, 'M-95 94 Q-70 145 -39 145 Q0 134 39 145 Q70 145 95 94 L95 203H-95Z', 0.77);
    wash(0, 196, 63, 35, hair, 0.85);
  }
  wash(0, 146, 23, 14, shade, 0.72);
  wash(0, 132, 12, 27, '#fff1ae', 0.77);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    wash(38, 104, 42, 26, shade, 0.98);
    wash(59, 127, 39, 17, orc ? '#cda052' : '#ee6244', 0.54);
    wash(43, 116, 26, 11, '#fff1ad', 0.61);
    wash(15, 123, 9, 22, shade, 0.61);
    wash(57, 146, 33, 21, shade, 0.44);
    paint(shade, 'M11 124 Q25 133 17 140 L4 139 L13 135Z', 0.75);
    paint('#472016', 'M4 138 Q9 132 16 137L13 139Z', 0.82);
    paint(shade, 'M20 138Q37 150 36 165 Q29 151 20 138', 0.51);
    const y = elf ? 0 : 1;
    c.translate(0, y);
    paint('#3a1b1c', 'M12 106 Q24 93 43 96 L68 91 L56 106 Q34 117 13 106');
    paint(orc ? '#ffc758' : '#ffefd2', 'M15 105 Q34 95 56 100 Q38 114 15 105');
    c.save();
    c.clip(new Path2D('M15 105 Q34 95 56 100 Q38 114 15 105'));
    for (const [r, color] of [
      [10, '#25151a'],
      [8, elf ? '#058a51' : orc ? '#ff941a' : '#497582'],
      [4, '#131225'],
    ]) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(33, 102, r, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
    wash(30, 101, 2.9, 2.9, '#ffffff', 1);
    paint(shade, 'M19 113 Q42 116 57 106 Q43 119 19 113', 0.58);
    paint(
      hair,
      elf ? 'M9 95 Q37 78 62 83L81 88 Q50 85 33 92L15 97Z' : 'M6 89 Q39 85 55 80 L77 89 Q56 87 19 99 L10 98Z',
    );
    paint(shade, 'M5 97 L13 82 L11 96Z', 0.73);
    if (!elf) paint('#ffda9c', 'M25 79L61 73L37 78Z', 0.64);
    c.restore();
  }
  const lips = orc ? '#57462b' : elf ? '#bf493e' : '#904439';
  paint(lips, 'M-30 156 L-9 150 L0 152 L9 150 L30 156 Q0 177 -30 156');
  paint('#471c19', 'M-33 155 Q0 158 33 155 Q0 163 -33 155');
  wash(0, 162, 15, 3, '#ffb89e', 0.84);
  wash(0, 178, 26, 8, '#ffe495', 0.45);
  if (elf)
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(sign, 1);
      paint('#106956', 'M42 116 Q62 110 75 99 L55 121 L62 120 L41 144 L50 124 Z', 0.68);
      wash(35, 103, 17, 7, '#73ffce', 0.59);
      c.restore();
    }
  if (orc) paint('#532a16', 'M-50 70L-39 105L-49 127L-31 107Z', 0.51);
  c.restore();
}

let portraits;
export function portraitMap() {
  if (!portraits) {
    portraits = document.createElement('canvas');
    portraits.width = portraits.height = 1024;
    const c = portraits.getContext('2d');
    for (let i = 0; i < 4; i++) paintFace(c, i);
  }
  const map = new T.CanvasTexture(portraits);
  map.name = 'Embervale portraits';
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function portraitShader(shader, map) {
  shader.uniforms.faces = { value: map };
  shader.fragmentShader =
    'uniform sampler2D faces;\n' +
    shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      `
    if(tile==30.){
      diffuseColor.rgb=texture2D(faces,brush.xy).rgb*vColor.rgb;
    }
    #include <roughnessmap_fragment>
  `,
    );
}

const faces = new Map();
function face(race) {
  if (faces.has(race)) return faces.get(race);
  const orc = race === 2,
    elf = race === 1;
  const g = new T.PlaneGeometry(1, 1, 40, 26);
  const { position, uv } = g.attributes;
  const bell = (x, y) => Math.exp(-x * x - y * y);
  for (let i = 0; i < position.count; i++) {
    const a = (uv.getX(i) - 0.5) * Math.PI * 2,
      t = 1 - uv.getY(i);
    const u = Math.sin(a),
      f = Math.cos(a),
      s = Math.abs(u);
    const lid = bell((s - 0.36) / 0.27, (t - 0.515) / 0.061);
    const ridge = bell((s - 0.36) / 0.32, (t - 0.45) / 0.073);
    const cheek = bell((s - 0.53) / 0.25, (t - 0.608) / 0.09);
    const nose = bell(u / (orc ? 0.195 : 0.138), (t - 0.608) / 0.141);
    const tip = bell(u / 0.185, (t - 0.661) / 0.047);
    const jaw = bell(u / 0.73, (t - 0.826) / 0.181);
    const mouth = bell(u / 0.35, (t - 0.76) / 0.055);
    const chiseling =
      0.031 * ridge -
      0.018 * lid +
      0.013 * cheek +
      0.041 * nose +
      0.022 * tip +
      0.014 * mouth +
      (orc ? 0.082 : 0.021) * jaw;
    const cross = Math.max(0.013, Math.sin(Math.PI * t)) ** (t < 0.52 ? 0.39 : elf ? 0.52 : 0.349);
    const x = u * widths[race] * cross * (1 - 0.055 * bell(0, (t - 0.52) / 0.088));
    const z = 0.012 + cross * (f * 0.155 - 0.015) + Math.max(f, 0) * chiseling + 0.083 * t ** 4;
    position.setXYZ(i, x, crown - t * lengths[race], z);
    const front = f >= 0 ? u : Math.sign(u);
    uv.setXY(i, ((race % 2) + 0.5 + 0.486 * front) / 2, 1 - (Math.floor(race / 2) + 0.012 + 0.976 * t) / 2);
  }
  g.computeVertexNormals();
  faces.set(race, g);
  return g;
}

// Sweep a tapered oval along a cubic guide. The long axis follows the curl,
// so both the painted highlights and the silhouette follow its real bend.
function strand(points, width, depth, segments = 7, sides = 6) {
  const curve = new T.CubicBezierCurve3(...points.map((v) => new T.Vector3(...v)));
  const geo = new T.PlaneGeometry(1, 1, sides, segments);
  const { position, uv } = geo.attributes,
    tone = [];
  const across = new T.Vector3(),
    normal = new T.Vector3(),
    previous = new T.Vector3(0, 0, 1),
    v = new T.Vector3();
  for (let k = 0; k <= segments; k++) {
    const t = k / segments,
      mid = curve.getPoint(t),
      dir = curve.getTangent(t);
    across.crossVectors(previous, dir).normalize();
    normal.crossVectors(dir, across).normalize();
    previous.copy(normal);
    const r = (0.53 + 0.77 * Math.sin(Math.PI * t ** 0.67)) * (1 - t ** 2.7) + 0.013;
    for (let j = 0; j <= sides; j++) {
      const i = k * (sides + 1) + j,
        a = 2 * Math.PI * (j / sides - 0.5);
      v.copy(mid)
        .addScaledVector(across, width * r * Math.sin(a))
        .addScaledVector(normal, depth * r * Math.cos(a));
      position.setXYZ(i, v.x, v.y, v.z);
      uv.setXY(i, j / sides, 1 - t);
      tone.push((0.74 + 0.28 * Math.sin(5.3 * t) + 0.43 * t) * (0.87 + 0.13 * Math.cos(2 * a)));
    }
  }
  geo.computeVertexNormals();
  geo.setAttribute('tone', new T.Float32BufferAttribute(tone, 1));
  return geo;
}
export function sweep(p, points, width, depth, color, tile = surface.hair, segments = 7, sides = 6) {
  p(strand(points, width, depth, segments, sides), color, 0, 0, 0, 1, 1, 1, 0, 0, 0, tile);
}
export function portrait(p, race, diadem, jewel) {
  const elf = race === 1,
    orc = race === 2,
    dwarf = race === 3;
  const skin = flesh[race],
    w = widths[race],
    hair = mane[race];
  const tint = (v) => new T.Color(hair).multiplyScalar(v);
  p('bracer', skin, 0, 1.899, -0.006, orc ? 0.262 : 0.201, 0.33, 0.21, 0, 0, Math.PI, surface.skin);
  p(face(race), 0xffffff, 0, 0, 0, 1, 1, 1, 0, 0, 0, 30);
  p('hairline', hair, 0, 2.151, -0.035, w * 2.14, 0.249, 0.325, 0, 0, 0, surface.hair);
  p('hairline', tint(0.75), 0, 2.062, -0.11, w * 2.03, 0.307, 0.182, 0, 0, 0, surface.hair);
  const part = elf ? 0.009 : orc ? 0 : 0.055;
  for (const side of [-1, 1]) {
    const curl = (path, wide, deep, color, tile = surface.hair, steps = 7) =>
      sweep(
        p,
        path.map(([x, y, z]) => [x * side, y, z]),
        wide,
        deep,
        color,
        tile,
        steps,
      );
    if (elf || orc) {
      const length = elf ? 0.332 : 0.187,
        tilt = -side * (elf ? 1.086 : 1.07);
      p('ear', skin, side * (w + 0.058), 2.089, -0.02, 0.114, length, 0.081, -0.39, 0, tilt, surface.skin);
      p(
        'ear',
        orc ? 0x5c602b : 0xd87853,
        side * (w + 0.061),
        2.091,
        0.008,
        0.069,
        length * 0.753,
        0.043,
        -0.391,
        0,
        tilt,
        surface.skin,
      );
      p('detail', golden, side * (w + 0.014), 2.018, 0.031, 0.027, 0.066, 0.029);
    } else p('detail', skin, side * w, 2.044, 0.004, 0.046, 0.093, 0.072, 0, 0, 0, surface.skin);
    for (let i = 0; i < 5; i++) {
      const a = i / 4;
      const length = (elf ? 0.671 : orc ? 0.279 : dwarf ? 0.382 : 0.319) + Math.sin(i * 6.997) * 0.037;
      const lateral = w * a * (1.03 + 0.19 * Math.cos(i * 4));
      curl(
        [
          [0.019, 2.236, -0.062],
          [w * 1.71 * a, 2.244, -0.245 + 0.131 * a * a],
          [lateral * 0.73, 2.127 - length * 0.392, -0.251 + 0.167 * a * a],
          [
            lateral * 1.516 + 0.039 * Math.sin(i),
            2.211 - length + 0.052 * Math.sin(i * 5),
            -0.204 + 0.096 * a * a - (elf ? 0.17 : 0),
          ],
        ],
        0.052,
        0.043,
        tint(0.78 + 0.32 * Math.cos(i * 3)),
      );
      if (!orc)
        curl(
          [
            [0.026 * a, 2.261, -0.038],
            [w * a * 1.341, 2.318, -0.225 + 0.061 * a],
            [w * a * 1.147, 2.087, -0.282 + 0.101 * a],
            [w * a * 1.47 + 0.036, 2.044 - 0.107 * a + 0.031 * Math.sin(i * 4), -0.211 + 0.116 * a],
          ],
          0.033,
          0.026,
          tint(1.185 + 0.437 * Math.cos(i * 4)),
        );
      if (!orc)
        curl(
          [
            [side * part, 2.211 - a * 0.021, 0.146 - a * 0.18],
            [w * 0.69, 2.302 - a * 0.054, 0.17 - a * 0.165],
            [w * 1.02, 2.174, 0.056 - a * 0.14],
            [w * (1.31 + 0.29 * Math.sin(i * 3)), 2.088 - a * 0.132, 0.031 - a * 0.17],
          ],
          0.027 + 0.019 * a,
          0.043,
          tint(1.42 - 0.45 * a),
        );
    }
    if (elf) {
      curl(
        [
          [0.09, 2.173, 0.1],
          [0.189, 2.042, 0.084],
          [0.113, 2.029, 0.116],
          [0.176, 1.885, 0.087],
        ],
        0.016,
        0.014,
        tint(1.4),
      );
      if (side === -1) {
        for (let j = 0; j < 6; j++) {
          const y = 1.954 - j * 0.071,
            x = 0.161 + 0.051 * Math.sin(j * 0.79),
            z = 0.093 + 0.131 * Math.sin(j * 0.42);
          const s = j % 2 ? 1 : -1;
          curl(
            [
              [x + s * 0.051, y + 0.069, z],
              [x - s * 0.071, y + 0.023, z + 0.05],
              [x - s * 0.045, y - 0.05, z + 0.042],
              [x, y - 0.117, z + 0.039],
            ],
            0.038,
            0.039,
            tint(1.16 + 0.28 * s),
          );
        }
      }
    }
    if (orc) {
      curl(
        [
          [0.08, 1.948, 0.163],
          [0.139, 1.959, 0.255],
          [0.119, 2.025, 0.249],
          [0.077, 2.066, 0.198],
        ],
        0.034,
        0.031,
        0xffedc6,
        -1,
      );
      curl(
        [
          [0.121, 2.127, 0.056],
          [0.191, 2.02, 0.012],
          [0.157, 1.967, 0.144],
          [0.172, 1.766, 0.166],
        ],
        0.034,
        0.031,
        hair,
      );
    }
    if (dwarf || race === 0) {
      const l = dwarf ? 0.479 : 0.063;
      for (let j = 0; j < 4; j++) {
        const u = (j + 0.22) / 4;
        curl(
          [
            [w * u, 1.977 + 0.068 * u, 0.114 - 0.055 * u * u],
            [w * u, 1.907, 0.199 - 0.079 * u * u],
            [0.109 * u, 1.926 - l * 0.56, 0.122 + l * 0.314 - 0.059 * u * u],
            [0.12 * u, 1.942 - l * (1 - 0.4 * u), 0.142 + 0.315 * l],
          ],
          0.033,
          0.034,
          tint(0.79 + 0.31 * Math.cos(j * 3)),
          surface.hair,
          dwarf ? 8 : 5,
        );
      }
      curl(
        [
          [0.001, 2.002, 0.177],
          [0.032, 1.996, 0.205],
          [0.06, 1.991, 0.149],
          [dwarf ? 0.148 : 0.082, dwarf ? 2.012 : 1.962, 0.145],
        ],
        dwarf ? 0.026 : 0.012,
        0.018,
        tint(1.23),
      );
      if (dwarf)
        for (let j = 0; j < 3; j++) {
          const y = 1.946 - j * 0.077;
          curl(
            [
              [0.105, y + 0.064, 0.089],
              [0.176, y, 0.141],
              [0.101, y - 0.046, 0.215],
              [0.136, y - 0.109, 0.209],
            ],
            0.041,
            0.044,
            tint(1.25 - j * 0.156),
          );
          if (j === 2) p('drum', golden, side * 0.136, y - 0.059, 0.193, 0.102, 0.055, 0.101, -0.31);
        }
    }
  }
  if (orc) {
    for (let i = -2; i < 3; i++)
      sweep(
        p,
        [
          [i * 0.014, 2.237, -0.06],
          [i * 0.062, 2.645, -0.182],
          [i * 0.031, 2.133, -0.411],
          [i * 0.064, 1.721, -0.351],
        ],
        0.043,
        0.059,
        tint(0.91 + 0.36 * Math.cos(i * 3)),
      );
    p('drum', golden, 0, 2.277, -0.083, 0.163, 0.049, 0.155, -0.37);
  }
  if (dwarf) p('drum', golden, 0, 1.567, 0.274, 0.157, 0.07, 0.155, -0.41);
  if (dwarf || diadem) {
    p('drum', golden, 0, 2.161, -0.003, 2 * w + 0.038, 0.041, 0.351);
    p('gem', golden, 0, 2.165, 0.174, 0.111, 0.123, 0.044);
    p('gem', diadem ? jewel : 0xff8727, 0, 2.166, 0.196, 0.067, 0.077, 0.026);
  }
}
