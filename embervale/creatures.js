import * as T from './lib/three.module.min.js';
import { prop } from './models.js';
import { surface } from './paint.js';
import { mounts } from './realm.js';

const sides = [-1, 1],
  night = 0x21172a,
  bone = 0xffe9c1,
  gold = 0xf6b342,
  ice = 0x98fbff;
// Rim light marks rare spirits while preserving the volume of the underlying coat.
const spectral = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.47, metalness: 0.12 });
spectral.onBeforeCompile = (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `
  #include <emissivemap_fragment>
  float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
  totalEmissiveRadiance+=vec3(.12,.86,1.)*(edge+.07)+diffuseColor.rgb*.17;
 `,
  );
};
function boar(p) {
  p('orb', 0x763a23, 0, 0.8, 0, 1.17, 1.16, 1.95);
  p('orb', 0x522639, 0, 0.843, 0.4, 1.25, 1.26, 1.22);
  p('orb', 0x934833, 0, 0.712, 0.831, 1.05, 0.93, 1.09, 0.37);
  p('orb', 0x4d2023, 0, 0.523, 1.232, 0.558, 0.48, 0.45);
  p('drum', 0xda8662, 0, 0.56, 1.436, 0.495, 0.112, 0.397, 1.34);
  for (let j = 0; j < 10; j++) {
    const z = 0.67 - j * 0.15;
    p('cone', j % 2 ? 0xc35220 : 0x902c1d, 0, 1.47 - 0.45 * (z - 0.25) ** 2, z, 0.295, 0.71, 0.32, -0.89);
  }
  for (const s of sides) {
    p('orb', night, s * 0.111, 0.563, 1.497, 0.074, 0.133, 0.045);
    p('cone', 0x702729, s * 0.419, 1.055, 0.706, 0.325, 0.511, 0.25, -0.5, 0, -s * 0.67);
    p('orb', gold, s * 0.346, 0.822, 1.205, 0.118, 0.092, 0.106);
    p('orb', night, s * 0.353, 0.898, 1.172, 0.325, 0.153, 0.157, 0, s * 0.53, s * 0.43);
    p('orb', bone, s * 0.397, 0.513, 1.215, 0.415, 0.172, 0.174, 0, -s * 0.23, s * 0.25);
    p('cone', bone, s * 0.584, 0.728, 1.267, 0.195, 0.547, 0.193, -0.22, 0, -s * 0.152);
    p('cone', 0x512333, s * 0.482, 0.679, 0.808, 0.287, 0.524, 0.33, 2.53, 0, s * 0.426);
  }
  for (let i = 0; i < 11; i++)
    p(
      'orb',
      0xc07349,
      0,
      0.97 + 0.134 * Math.sin(i * 0.62),
      -1 - 0.134 * Math.cos(i * 0.62),
      0.062,
      0.083,
      0.083,
    );
}
function mireling(p) {
  // A wide pond toad with a speckled back and a swelling throat.
  p('orb', 0x35674b, 0, 0.51, -0.21, 1.62, 0.96, 1.76);
  p('orb', 0xa2c741, 0, 0.735, 0.415, 1.789, 0.862, 1.275);
  p('orb', 0xffcf64, 0, 0.422, 0.661, 1.319, 0.723, 0.823);
  p('orb', 0x461d37, 0, 0.651, 0.942, 1.267, 0.146, 0.278);
  for (const s of sides) {
    p('orb', 0x597b3e, s * 0.52, 1.053, 0.597, 0.56, 0.61, 0.512);
    p('orb', 0xff9618, s * 0.542, 1.082, 0.764, 0.461, 0.444, 0.329);
    p('orb', night, s * 0.547, 1.094, 0.91, 0.311, 0.127, 0.114);
    p('orb', bone, s * 0.497, 1.145, 0.949, 0.084, 0.092, 0.032);
    p('orb', 0x85ac32, s * 0.773, 0.463, -0.409, 0.621, 0.722, 1.024, 0.514);
    for (let j = 0; j < 5; j++)
      p(
        'orb',
        0xe1de39,
        s * (0.225 + 0.136 * (j % 2)),
        0.949 - 0.029 * j * j,
        0.226 - 0.26 * j,
        0.182,
        0.167,
        0.195,
      );
  }
}
function scorpid(p) {
  p('orb', night, 0, 0.52, 0, 0.92, 0.6, 1.65);
  for (let i = 0; i < 6; i++)
    p('orb', i % 2 ? 0xae3525 : 0x7b2022, 0, 0.606, 0.55 - i * 0.237, 1 - i * 0.057, 0.587, 0.474);
  for (const s of sides) {
    p('orb', 0xf6bf3b, 0.182 * s, 0.626, 0.83, 0.085, 0.082, 0.092);
    p('orb', 0x90212b, s * 0.674, 0.608, 0.597, 0.265, 0.257, 1.026, -0.267, s * 0.85);
    p('orb', 0xbd3e20, s * 0.966, 0.772, 1.05, 0.656, 0.472, 0.762);
    for (const dir of sides)
      p('cone', 0x661832, s * 0.966 + 0.172 * dir, 0.815, 1.506, 0.23, 0.625, 0.243, 1.49, -0.211 * dir);
  }
}
function shade(p) {
  p('orb', 0x332047, 0, 1.35, 0, 0.753, 0.957, 0.499);
  p('orb', 0x5a2981, 0, 1.916, 0, 0.736, 0.831, 0.697);
  p('orb', 0x130e29, 0, 1.854, 0.207, 0.59, 0.59, 0.391);
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4;
    p(
      'cone',
      i % 2 ? 0x462267 : 0x241437,
      0.313 * Math.cos(a),
      0.745 + 0.123 * Math.sin(a),
      0.263 * Math.sin(a),
      0.302,
      1.421,
      0.34,
      Math.PI + 0.313 * Math.sin(a),
      0,
      0.361 * Math.cos(a),
    );
  }
  for (const s of sides) {
    p('orb', 0xeb7aff, s * 0.112, 1.916, 0.391, 0.145, 0.048, 0.033, 0, 0, s * 0.271);
    p('gem', 0x8668ac, s * 0.442, 1.586, 0, 0.617, 0.524, 0.592, 0, 0, 0.62 * s);
    p('orb', 0x3c2469, s * 0.628, 1.273, 0.229, 0.28, 0.837, 0.298, -0.62, 0, s * 0.42);
    for (let i = 0; i < 3; i++)
      p('cone', 0xcda4fa, s * (0.652 + 0.079 * i), 0.898, 0.542, 0.071, 0.416, 0.073, 2.39);
  }
  p('gem', 0xe27aff, 0, 1.386, 0.274, 0.189, 0.434, 0.134);
}
function giant(p) {
  p('taper', 0x4c70a4, 0, 1.57, 0, 1.52, 1.279, 0.914, Math.PI);
  p('drum', 0x362840, 0, 1.16, 0, 1.231, 0.291, 0.876);
  p('stone', 0x8fbbe2, 0, 2.423, 0.065, 0.846, 0.916, 0.736);
  p('gem', ice, 0, 1.84, 0.499, 0.423, 0.673, 0.17);
  for (const s of sides) {
    p('orb', ice, s * 0.159, 2.461, 0.376, 0.183, 0.057, 0.057, 0, 0, s * 0.19);
    p('stone', 0x4e689d, s * 0.964, 2.045, 0, 0.97, 0.89, 1);
    p('stone', 0x74a4ce, s * 1.21, 1.475, 0, 0.832, 1.174, 0.893);
    p('stone', 0x405b8c, s * 1.276, 1.063, 0.16, 0.923, 0.871, 0.944);
    for (let i = 0; i < 4; i++) {
      p(
        'gem',
        i % 2 ? 0x79c9ff : ice,
        s * (0.635 + i * 0.171),
        2.389,
        0.006,
        0.413,
        1.42 - i * 0.163,
        0.433,
        0,
        0,
        -s * (0.26 + i * 0.22),
      );
      p('cone', ice, s * 0.084 * i, 2.035 + i * 0.026, 0.34, 0.158, 0.608 - i * 0.09, 0.164, Math.PI);
    }
  }
}
function equine(p, c, stag, flying) {
  const mane = c === 0xe7e4dd ? 0xb9cadc : 0x251823;
  p('orb', c, 0, 1.019, -0.108, 0.81, 0.803, 1.894);
  p('orb', c, 0, 1.457, 0.585, 0.555, 1.366, 0.641, 0.398);
  p('orb', c, 0, 1.967, 0.9, 0.536, 0.614, 0.7, 0.241);
  p('orb', c, 0, 1.794, 1.157, 0.396, 0.423, 0.783, 0.614);
  p('orb', flying ? gold : mane, 0, 1.627, 1.437, 0.358, 0.317, 0.267);
  if (flying) p('cone', gold, 0, 1.563, 1.602, 0.316, 0.382, 0.362, 2.27);
  for (const s of sides) {
    p('cone', c, s * 0.157, 2.271, 0.798, 0.145, 0.358, 0.188, -0.25, 0, -s * 0.237);
    p('orb', stag ? 0xffffff : night, s * 0.226, 2.002, 1.048, 0.074, 0.082, 0.084);
    if (stag) {
      p('taper', ice, s * 0.471, 2.568, 0.721, 0.096, 1.016, 0.11, -0.179, 0, -s * 0.677);
      for (let i = 0; i < 4; i++)
        p(
          'cone',
          0xf5ffff,
          s * (0.31 + i * 0.161),
          2.67 + i * 0.151,
          0.655,
          0.094,
          0.568,
          0.105,
          0.19,
          0,
          s * (0.343 - i * 0.15),
        );
    } else {
      p('orb', c, s * 0.21, 1.026, -0.757, 0.508, 0.779, 0.843);
      p('orb', gold, s * 0.298, 1.896, 0.801, 0.086, 0.16, 0.173);
      p('cube', 0x243885, s * 0.431, 1.083, -0.116, 0.062, 0.619, 0.844, 0, 0, 0, surface.crest);
    }
  }
  if (stag) return;
  for (let j = 0; j < 8; j++)
    p('orb', mane, 0, 2.159 - j * 0.119, 0.615 - j * 0.051, 0.222, 0.533, 0.278, 0.531);
  p('orb', 0x502623, 0, 1.406, -0.11, 0.791, 0.221, 0.817);
  p('drum', 0x482533, 0, 1.743, 1.25, 0.467, 0.078, 0.463, -0.931);
  p('taper', 0xb47f40, 0, 1.485, 0.61, 0.648, 0.087, 0.756, 0.314);
}
function canine(p, c, fox, spirit) {
  const light = spirit ? 0xceffff : fox ? 0xffefcc : 0xb4afa4;
  p('orb', c, 0, 0.789, 0, 0.671, 0.726, 1.569);
  p('orb', c, 0, 0.945, 0.521, 0.781, 0.957, 0.842, 0.365);
  p('orb', light, 0, 0.864, 0.752, 0.551, 0.689, 0.571);
  p('orb', c, 0, 1.242, 0.801, 0.661, 0.631, 0.732);
  p('orb', light, 0, 1.132, 1.157, 0.387, 0.288, 0.532);
  p('orb', c, 0, 1.23, 1.142, 0.371, 0.235, 0.451);
  p('orb', night, 0, 1.215, 1.396, 0.175, 0.139, 0.12);
  for (const s of sides) {
    p('cone', c, s * 0.213, 1.513, 0.721, 0.26, fox ? 0.61 : 0.458, 0.254, -0.32, 0, -0.271 * s);
    p(
      'cone',
      fox ? night : light,
      s * 0.218,
      1.548,
      0.774,
      0.141,
      fox ? 0.336 : 0.259,
      0.183,
      -0.32,
      0,
      -0.271 * s,
    );
    p('orb', night, s * 0.194, 1.296, 1.071, 0.126, 0.082, 0.063, 0, 0, 0.34 * s);
    p('orb', spirit ? 0xffffff : gold, s * 0.188, 1.294, 1.105, 0.068, 0.053, 0.031);
    for (let j = 0; j < 4; j++)
      p(
        'cone',
        j % 2 ? c : light,
        0.271 * s,
        1.142 - j * 0.091,
        0.852 - j * 0.138,
        0.263,
        0.577,
        0.283,
        Math.PI + 0.931,
        0,
        s * 0.349,
      );
  }
  if (!fox)
    for (let i = 0; i < 8; i++)
      p('cone', spirit ? ice : 0x323141, 0, 1.349 - 0.076 * i, 0.433 - 0.108 * i, 0.269, 0.456, 0.281, -1.21);
}
const coats = {
  'Bay courser': 0x9b4b2b,
  Snowmane: 0xe7e4dd,
  'Night runner': 0x30234e,
  Skywing: 0xb78742,
  'Red fox': 0xe3531b,
  Boar: 0x6b3924,
  Mireling: 0x78ae3c,
  Scorpid: 0x813027,
  'Ice giant': 0x759bc6,
  Wolf: 0x493941,
  'Timber wolf': 0x686979,
};
const fixed = { Boar: boar, Mireling: mireling, Shade: shade, Scorpid: scorpid, 'Ice giant': giant };
export function animal(name) {
  const group = new T.Group(),
    spirit = name.startsWith('Spirit'),
    mount = mounts.includes(name) || name === 'Skywing',
    stag = name === 'Spirit stag',
    fox = name.toLowerCase().includes('fox'),
    flying = name === 'Skywing',
    horse = mount || stag,
    c = spirit ? (stag ? 0x4485cc : fox ? 0x8c55bb : 0x217b91) : coats[name];
  const build = (key, draw) => {
    const mesh = prop(name + '-' + key, draw, spirit);
    if (spirit) mesh.material = spectral;
    group.add(mesh);
    return mesh;
  };
  const body = build('body', (p) => {
    if (fixed[name]) fixed[name](p);
    else if (horse) equine(p, c, stag, flying);
    else canine(p, c, fox, spirit);
    if (spirit) {
      for (const side of sides)
        for (let i = 0; i < 4; i++) {
          const z = 0.238 - i * 0.18,
            y = (stag ? 1.175 : 0.896) + 0.058 * Math.sin(i * 2);
          p('gem', ice, side * (stag ? 0.393 : 0.332), y, z, 0.04, 0.126, 0.082, 0, 0, side * 0.21);
        }
    }
    if (name === 'Night runner') {
      p('cone', 0xc6a5ff, 0, 2.346, 1.134, 0.128, 0.777, 0.114, 0.431);
      for (const side of sides) p('gem', 0xea94ff, side * 0.232, 2.012, 1.063, 0.094, 0.092, 0.142);
    }
    if (name === 'Snowmane') {
      for (const side of sides)
        for (let i = 0; i < 5; i++)
          p(
            'lock',
            bone,
            side * 0.203,
            2.01 - 0.134 * i,
            0.682 - 0.091 * i,
            0.152,
            0.538,
            0.163,
            0.512,
            0,
            side * 0.351,
          );
    }
    if (name === 'Timber wolf') {
      p('drum', 0x663124, 0, 1.063, 0.622, 0.791, 0.123, 0.722, 0.446);
      for (const side of sides) p('gem', gold, side * 0.38, 1.068, 0.609, 0.087, 0.133, 0.118);
    }
  });
  if (name === 'Shade') group.userData.hover = body;
  if (name === 'Mireling') group.userData.hop = body;
  const feet = (group.userData.feet = []);
  const count = name === 'Shade' ? 0 : name === 'Scorpid' ? 8 : name === 'Ice giant' ? 2 : 4;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? -1 : 1;
    const leg = build('leg' + (count === 8 ? side : i < 2 ? 'front' : 'rear'), (p) => {
      if (count === 8) {
        p('orb', c, side * 0.195, 0.138, 0, 0.738, 0.145, 0.156, 0, 0, side * 0.463);
        p('cone', night, side * 0.671, -0.095, 0, 0.2, 0.91, 0.164, Math.PI, 0, side * 0.43);
      } else if (count === 2) {
        p('stone', c, 0, -0.393, 0, 0.654, 1.057, 0.672);
        p('stone', 0x325584, 0, -0.866, 0.071, 0.794, 0.63, 0.963);
      } else if (name === 'Mireling') {
        p('orb', c, 0, -0.195, 0, 0.217, 0.579, 0.281, -0.391);
        for (let j = -1; j <= 1; j++)
          p('orb', 0xf5bc44, j * 0.082, -0.398, 0.221, 0.07, 0.092, 0.331, 0, 0.331 * j);
      } else {
        const rear = i >= 2,
          hoof = horse || name === 'Boar',
          depth = rear ? -0.068 : 0.039;
        p('orb', c, 0, -0.121, 0, horse ? 0.311 : 0.266, 0.624, horse ? 0.489 : 0.393, rear ? 0.356 : -0.224);
        p(
          'taper',
          horse ? c : night,
          0,
          -0.467,
          depth,
          0.176,
          0.469,
          0.182,
          Math.PI + (rear ? 0.171 : -0.081),
        );
        p(hoof ? 'taper' : 'orb', spirit ? ice : night, 0, -0.699, 0.04, 0.221, 0.19, hoof ? 0.246 : 0.322);
        if (horse && !stag) p('drum', gold, 0, -0.573, 0, 0.196, 0.039, 0.203);
      }
    });
    const y =
      count === 2
        ? 1.11
        : count === 8
          ? 0.475
          : name === 'Mireling'
            ? 0.441
            : horse
              ? 1.013
              : name === 'Boar'
                ? 0.62
                : 0.752;
    leg.position.set(
      side *
        (count === 8 || count === 2 ? 0.411 : name === 'Mireling' ? 0.59 : name === 'Boar' ? 0.284 : 0.196),
      y,
      count === 8
        ? 0.51 - Math.floor(i / 2) * 0.329
        : count === 2
          ? 0
          : (i < 2 ? 1 : -1) * (horse ? 0.651 : 0.427),
    );
    if (count === 4) leg.scale.y = y / 0.79;
    feet.push(leg);
  }
  if (name === 'Scorpid' || !fixed[name]) {
    const tail = build('tail', (p) => {
      if (name === 'Scorpid') {
        for (let i = 0; i < 9; i++)
          p(
            'orb',
            i % 2 ? 0xb1341a : 0x701f29,
            0,
            0.518 - 0.716 * Math.cos(i * 0.449),
            -0.12 - 0.65 * Math.sin(i * 0.449),
            0.342,
            0.385,
            0.356,
          );
        p('cone', 0xf4a84f, 0, 0.977, 0.294, 0.247, 0.535, 0.224, 2.563);
      } else if (horse) {
        for (let i = -1; i <= 1; i++)
          p('orb', stag ? ice : night, i * 0.072, -0.404, -0.131, 0.149, 0.943, 0.193, 0.28, 0, i * 0.128);
      } else {
        p('orb', c, 0, -0.138, -0.335, fox ? 0.534 : 0.319, 1.013, fox ? 0.555 : 0.346, 1.112);
        p(
          'cone',
          spirit ? ice : fox ? bone : 0x342f40,
          0,
          -0.368,
          -0.784,
          fox ? 0.412 : 0.248,
          0.578,
          fox ? 0.407 : 0.253,
          -1.948,
        );
      }
    });
    tail.position.set(0, horse ? 1.21 : 0.882, horse ? -0.981 : -0.623);
    group.userData.tail = tail;
  }
  if (flying) {
    group.userData.wings = sides.map((side) => {
      const wing = build('wing' + side, (p) => {
        for (let i = 0; i < 10; i++) {
          p(
            'orb',
            i % 2 ? 0xf2c477 : 0xffebbd,
            side * (0.49 + i * 0.283),
            0.089 * i,
            -0.52 + 0.11 * i,
            0.851,
            0.198,
            2.496 - 0.139 * i,
            0.24,
            -side * 0.26,
          );
          p(
            'orb',
            0x9f542b,
            side * (0.49 + i * 0.266),
            0.145 + 0.087 * i,
            0.35 + i * 0.059,
            0.729,
            0.271,
            0.928,
            0.129,
            -side * 0.313,
          );
        }
      });
      wing.position.y = 1.194;
      return wing;
    });
  }
  group.scale.setScalar(
    mount
      ? 1.102
      : fox
        ? 0.694
        : horse
          ? 0.991
          : name === 'Ice giant'
            ? 1.136
            : name === 'Timber wolf'
              ? 0.834
              : 1,
  );
  return group;
}
