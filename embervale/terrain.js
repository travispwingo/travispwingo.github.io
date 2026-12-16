import * as T from './lib/three.module.min.js';
import { zones, random, clamp, roadDistance } from './realm.js';
import { structure, thatch } from './woodcraft.js';
import { atmosphere, regionWeight } from './atmosphere.js';
import { grove, meadow, fern, flowers, rock, leafMaterial } from './woodland.js';
import { instancer } from './landmarks.js';
import { texture, soilPaint, coat, surface } from './paint.js';
// Negative paint indices have no texture. This one also carries its own light.
const firelight = -2;
const brass = 0xcf9341;
// Garden geometry belongs to the landscape and is independent of actor shapes.
const leafCluster = new T.IcosahedronGeometry(0.5);
const lilyPad = new T.CircleGeometry(0.5, 13, 0.29, 5.71);
function groundMaterial(atlas) {
  const soil = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });
  soil.onBeforeCompile = (shader) => soilPaint(shader, atlas);
  return soil;
}
// Settlement accents follow the local craft. All details bake into the
// same geometry as the house, including both sides of the cloth pennants.
function gable(p, id) {
  if (id === 1) {
    // Mill sails above the doorway at Ochre Mill.
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + 0.56;
      const x = Math.sin(a),
        y = Math.cos(a);
      p('beam', 0x553527, 1.22 * x, 5.51 + 1.22 * y, 3.59, 0.126, 2.57, 0.132, 0, 0, -a);
      p(
        'beam',
        0xf2bd70,
        1.63 * x + 0.315 * y,
        5.51 + 1.63 * y - 0.315 * x,
        3.545,
        0.631,
        1.74,
        0.096,
        0,
        0,
        -a,
        surface.fabric,
      );
      for (const r of [0.79, 1.58, 2.47])
        p('beam', 0x795336, r * x + 0.311 * y, 5.51 + r * y - 0.311 * x, 3.6, 0.815, 0.052, 0.088, 0, 0, -a);
    }
    p('column', brass, 0, 5.51, 3.32, 0.513, 0.9, 0.513, Math.PI / 2);
  }
  for (const side of [-1, 1]) {
    if (id === 2) {
      // Reed canopies and suspended glass floats.
      p('beam', 0x814630, side * 2.17, 3.19, 3.026, 2.17, 0.22, 1.32, 0.4, 0, 0, surface.thatch);
      for (let i = 0; i < 5; i++) {
        const x = side * (1.47 + 0.365 * i),
          h = 0.53 + 0.212 * Math.cos(i * 1.72);
        p('column', 0x543826, x, 2.878 - h * 0.5, 3.58, 0.029, h, 0.031);
        p('gem', 0x52ffc8, x, 2.854 - h, 3.58, 0.181, 0.364, 0.183, 0, 0, 0, firelight);
      }
    } else if (id === 3) {
      const x = side * 3;
      p('column', 0x585260, x, 2.55, 2.846, 0.838, 5.21, 0.849, 0, 0, 0, surface.wall);
      p('finial', 0x524457, x, 5.78, 2.862, 1.16, 1.88, 1.16, 0, 0.738, -side * 0.216, surface.armor);
      for (const y of [0.53, 1.06, 4.2, 4.87]) p('column', brass, x, y, 2.846, 0.971, 0.214, 0.966);
      p('beam', 0xb4241c, x, 3.63, 3.38, 0.88, 2.252, 0.109, 0, 0, 0, surface.crest);
    } else if (id === 4) {
      // Two arcs of hammered gold cradle an amethyst above the lintel.
      for (let i = 0; i < 10; i++) {
        const a = (i + 0.5) * 0.238;
        p(
          'beam',
          brass,
          side * 1.265 * Math.sin(a),
          6.11 - 1.265 * Math.cos(a),
          3.34,
          0.083 + 0.216 * (1 - i / 10),
          0.37,
          0.201,
          0,
          0,
          side * (a - Math.PI / 2),
        );
      }
      p('gem', 0xbd5cff, side * 0.828, 5.62, 3.47, 0.22, 0.61, 0.22, 0, 0, 0, firelight);
      if (side > 0) p('gem', 0xdc87ff, 0, 6.146, 3.36, 0.61, 1.39, 0.61, 0, 0, 0, firelight);
    } else if (id === 5) {
      for (let i = 0; i < 11; i++) {
        const u = i / 10,
          x = side * (0.21 + 3.48 * u),
          y = 7.82 - 3.15 * u - 0.477 * Math.sin(Math.PI * u);
        const h = 0.39 + 0.62 * (0.5 + 0.5 * Math.sin(13 * i + side));
        p('ball', 0xe1f4ff, x, y + 0.23, 3.42, 0.8, 0.395, 0.46, 0, 0, -0.668 * side);
        p('finial', 0xaadcfb, x, y - 0.5 * h, 3.51, 0.217, h, 0.216, Math.PI, 0, 0.072 * Math.cos(i));
      }
    }
  }
}
function cottage({ roof, id }, tower = false) {
  return structure('house' + roof + tower, (p) => {
    const oak = 0x553527,
      ivory = 0xeac187,
      stone = 0x897e77;
    if (tower) {
      p('column', stone, 0, 4, 0, 4, 8, 4);
      p('column', oak, 0, 8, 0, 4.6, 0.59, 4.6);
      p('column', ivory, 0, 9, 0, 4.5, 2, 4.5);
      for (let i = 0; i < 9; i++) {
        const a = ((i + 0.5) * Math.PI * 2) / 9;
        const wall = (shape, color, r, y, w, h, d, material) => {
          p(shape, color, r * Math.sin(a), y, r * Math.cos(a), w, h, d, 0, a, 0, material);
        };
        wall('beam', oak, 2.15, 8.9, 0.91, 1.46, 0.22);
        wall('beam', 0xffad49, 2.27, 8.9, 0.63, 1.21, 0.08, firelight);
        wall('ball', 0xffad49, 2.27, 9.48, 0.63, 0.55, 0.1, firelight);
        wall('beam', oak, 2.345, 8.99, 0.084, 1.59, 0.08);
        wall('beam', oak, 2.345, 9.28, 0.68, 0.084, 0.074);
        wall('beam', oak, 2.19, 7.37, 0.37, 0.86, 0.53);
        wall('beam', brass, 2.48, 7.55, 0.43, 0.12, 0.09);
        if (i % 3 === 1) {
          wall('beam', oak, 1.93, 5.69, 0.57, 1.35, 0.23);
          wall('beam', 0xffbd66, 2.056, 5.68, 0.32, 1.09, 0.1, firelight);
          wall('beam', stone, 2.09, 4.96, 0.73, 0.24, 0.48);
        }
      }
      for (let k = 0; k < 4; k++) {
        const w = 6.64 - k * 1.33;
        const h = 10.07 + k * 1.07;
        p('eaves', roof, 0, h + 1.72, 0, w, 3.52, w);
        p('column', oak, 0, h - 0.07, 0, w + 0.05, 0.18, w + 0.05);
        p('column', brass, 0, h + 0.041, 0, w, 0.06, w);
      }
      p('gem', brass, 0, 16.35, 0, 0.54, 0.89, 0.54);
      p('column', oak, 0, 16, 0, 0.13, 3.6, 0.13);
      p('beam', roof, 1.25, 17, 0, 2.51, 1.32, 0.06, 0, 0, 0, surface.fabric);
      for (const y of [1, 4, 7.6, 9.89]) p('column', stone, 0, y, 0, 4.56, 0.44, 4.56);
      return;
    }
    p('beam', stone, 0, 0.5, 0, 6.44, 1, 5.4);
    p('beam', ivory, 0, 2.41, 0, 6.2, 4.2, 5);
    p('beam', oak, 0, 2.95, 0, 6.5, 0.25, 5.35);
    p('beam', oak, 0, 4.45, 0, 6.6, 0.24, 5.58);
    for (const s of [-1, 1]) {
      p('beam', oak, s * 0.85, 1.61, 2.82, 0.13, 3.14, 0.17);
      p('beam', oak, s * 1.02, 5.21, 2.57, 0.19, 2.39, 0.23, 0, 0, -s * 0.76);
      p('beam', oak, s * 1.94, 1.29, 2.73, 1.54, 0.17, 0.43);
      p('beam', oak, s * 3.14, 2.09, 0, 0.25, 3.97, 0.33);
      for (const z of [-1.3, 1.3]) p('beam', oak, s * 3.14, 2, z, 0.24, 3.18, 0.19, -Math.sign(z) * 0.79);
      for (const z of [-2.47, 2.47]) p('beam', oak, 3 * s, 2.43, z, 0.38, 4.55, 0.41);
      p('beam', oak, s * 1.9, 2, 2.55, 1.26, 1.64, 0.25);
      p('beam', 0xffb446, s * 1.9, 2, 2.7, 0.91, 1.33, 0.095, 0, 0, 0, firelight);
      p('beam', oak, s * 1.9, 1.24, 2.992, 1.58, 0.275, 0.16);
      for (let j = -3; j <= 3; j++) {
        const x = s * 1.9 + j * 0.182;
        p(leafCluster, 0x4d7434, x, 1.429, 2.896, 0.332, 0.22, 0.266);
        p('gem', j % 2 ? 0xffc850 : 0xe64b64, x, 1.503 + 0.047 * Math.cos(j * 2), 2.98, 0.16, 0.178, 0.16);
      }
      p('beam', oak, s * 1.4, 4.1, 2.925, 0.17, 1.18, 0.25, 0, 0, -s * 0.91);
      p('beam', brass, s * 1.34, 4.1, 3.066, 0.08, 1.23, 0.09, 0, 0, -s * 0.91);
      for (const h of [0.48, 2.31]) p('beam', 0x2e2525, s * 0.607, h, 2.811, 0.527, 0.086, 0.048);
      p('ball', brass, s * 0.376, 2.314, 2.831, 0.158, 0.158, 0.084);
      p('beam', oak, s * 0.875, 3.42, 3.11, 2.28, 0.145, 1.283, 0, 0, -s * 0.409);
      p('beam', roof, s * 0.875, 3.558, 3.11, 2.373, 0.17, 1.325, 0, 0, -s * 0.409);
      p('beam', oak, s * 1.9, 2, 2.77, 0.088, 1.36, 0.1);
      p('beam', oak, s * 1.9, 2.26, 2.77, 0.95, 0.1, 0.1);
      // An engraved lintel, cast-iron straps and an oak brace below the canopy.
      p('beam', oak, s * 1.9, 2.839, 2.819, 1.466, 0.138, 0.38, 0, 0, s * 0.068);
      p('beam', brass, s * 1.9, 2.911, 2.994, 1.48, 0.054, 0.084, 0, 0, s * 0.068);
      p('beam', oak, s * 1.011, 2.845, 3.015, 0.109, 0.957, 0.146, 0.781, 0, s * 0.164);
      p('beam', brass, s * 0.826, 1.071, 2.939, 0.198, 0.131, 0.106);
      p('beam', brass, s * 0.841, 2.369, 2.939, 0.196, 0.103, 0.097);
      p('beam', oak, s * 1.056, 3.447, 3.796, 2.424, 0.194, 0.198, 0, 0, -s * 0.403);
      p('beam', brass, s * 1.064, 3.513, 3.896, 2.431, 0.043, 0.056, 0, 0, -s * 0.403);
      p('beam', oak, s * 2.18, 3.68, 2.56, 0.17, 2.43, 0.24, 0, 0, -s * 0.94);
      p('beam', oak, s * 1.765, 5.928, 0, 4.998, 0.247, 6.754, 0, 0, -s * 0.721);
    }
    thatch(p, roof);
    gable(p, id);
    p('beam', stone, 1.95, 6.35, -1, 1.1, 4, 0.99);
    p('beam', oak, 1.95, 8.3, -1, 1.3, 0.4, 1.24);
    p('beam', ivory, 0, 4.463, 0, 4.386, 4.386, 5, 0, 0, 0.785);
    p('beam', oak, 0, 5.68, 2.56, 0.2, 3, 0.22);
    p('beam', 0x332026, 0, 1.48, 2.63, 1.82, 2.94, 0.27);
    for (let j = -3; j <= 3; j++) {
      const h = 2.946 - 0.031 * j * j;
      p('beam', oak, j * 0.227, h * 0.5, 2.738, 0.223, h, 0.105, 0, 0, j * 0.003);
    }
    p('beam', brass, 0, 2.712, 2.808, 0.241, 0.245, 0.068, 0, 0, 0.785);
    p('beam', oak, 0, 4.467, 2.784, 2.472, 0.284, 0.237);
    for (const s of [-1, 1]) p('beam', brass, s * 1.16, 4.47, 2.941, 0.084, 0.241, 0.061);
    p('column', oak, 0, 5.492, 2.769, 1.16, 0.231, 1.16, Math.PI / 2);
    p('column', brass, 0, 5.492, 2.89, 1.01, 0.056, 1.01, Math.PI / 2);
    p('column', 0xffac46, 0, 5.492, 2.938, 0.865, 0.064, 0.865, Math.PI / 2, 0, 0, firelight);
    for (const tilt of [-0.785, 0.785]) p('beam', oak, 0, 5.492, 2.992, 0.106, 1.032, 0.064, 0, 0, tilt);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI * 0.25;
      p('gem', brass, 0.687 * Math.sin(a), 5.492 + 0.687 * Math.cos(a), 2.816, 0.162, 0.369, 0.124, 0, 0, -a);
    }
    p('gem', brass, 0, 5.492, 3.075, 0.271, 0.421, 0.112);
    p('gem', brass, 0, 3.866, 3.877, 0.345, 0.622, 0.143);
    p('ball', 0xe6bc62, 0.52, 1.5, 2.89, 0.22, 0.22, 0.22);
    p('beam', stone, 0, 0.23, 2.93, 2.14, 0.46, 1);
  });
}
function pondSurface(clock) {
  const water = new T.MeshLambertMaterial({ color: 0x429eb9 });
  water.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock;
    shader.vertexShader =
      'varying vec2 pond;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      pond=position.xz;
    `,
      );
    shader.fragmentShader =
      'uniform float clock; varying vec2 pond;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float radius=length(pond);
      float ripples=sin(pond.y*9.+sin(pond.x*2.+clock)+clock*1.6);
      float glints=ripples*sin(pond.x*1.65+clock*1.1+pond.y*.74);
      diffuseColor.rgb=mix(vec3(.013,.154,.272),vec3(.132,.662,.572),smoothstep(1.,8.,radius+.22*ripples));
      diffuseColor.rgb+=vec3(.41,.46,.54)*(smoothstep(.81,.98,glints)+.08*ripples+.08);
      diffuseColor.rgb+=vec3(.22,.342,.372)*smoothstep(7.31,8.06,radius+.24*ripples);
    `,
      );
  };
  return water;
}
export function scenery(scene, seed, height) {
  // Cached geometry uses fixed per-prop seeds. Only world placement consumes this stream.
  const rand = random(seed + 937);
  const clock = { value: 0 };
  const lights = [];
  const atlas = texture('materials');
  const { sky, sun, lighting } = atmosphere(scene);
  scene.userData.terrain = { sky, atlas, lights };
  const soil = groundMaterial(atlas);
  // Fade the part of a tree or roof that would block the chase camera.
  const sight = { value: 8 };
  const sceneryMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: false,
    roughness: 0.9,
  });
  sceneryMaterial.onBeforeCompile = (shader) => {
    coat(shader, atlas);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      if(brush.z < -1.5) totalEmissiveRadiance += diffuseColor.rgb * 1.36;
      #if NUM_DIR_LIGHTS > 0
        if(brush.z==8.) totalEmissiveRadiance+=diffuseColor.rgb*directionalLights[0].color*.117;
      #endif
    `,
    );
    shader.uniforms.sight = sight;
    shader.fragmentShader =
      'uniform float sight;\n' +
      shader.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `
   #include <clipping_planes_fragment>
   float nearHero=1.-smoothstep(sight-.2,sight+1.2,vViewPosition.z);
   float center=1.-smoothstep(1.6,3.5,length(vViewPosition.xy));
   if (nearHero*center > fract(dot(floor(gl_FragCoord.xy),vec2(.5,.25)))) discard;
  `,
      );
  };
  const { place, finish, update, addLand } = instancer(scene, height, sceneryMaterial);
  const foliage = leafMaterial(clock, sight);
  const greens = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  greens.onBeforeCompile = (shader) => {
    shader.uniforms.time = clock;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
      #include <normal_fragment_begin>
      normal=normalize(normal*.531+viewMatrix[1].xyz*.774);
    `,
    );
    shader.vertexShader =
      'uniform float time;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float seed=instanceMatrix[3].x*.24+instanceMatrix[3].z*.14;
      transformed.x+=.169*max(0.,position.y)*sin(time*1.7+seed+position.x*.96);
    `,
      );
  };
  const groundCover = { material: greens, shadow: false, max: 37 };
  const villageStone = structure('paving', (p) => {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4;
      p(
        'column',
        i % 2 ? 0xbaa17f : 0xb49776,
        Math.cos(a) * 0.46,
        0.005,
        Math.sin(a) * 0.46,
        0.47,
        0.045,
        0.37,
      );
    }
  });
  const landmark = structure('arch', (p) => {
    for (const side of [-1, 1]) {
      for (let k = 0; k < 5; k++)
        p('beam', k % 2 ? 0x858084 : 0x9b9590, side * 4.1, k * 1.2 + 0.56, 0, 1.64, 1.17, 2.31);
      p('beam', 0x544965, side * 4.1, 6.2, 0, 2.06, 0.49, 2.87);
      p('finial', 0x294a72, side * 4.1, 7.65, 0, 3.44, 2.65, 3.44, 0, 0.785);
      p('beam', 0x193f93, side * 4.1, 4.5, 1.22, 1.34, 2.86, 0.075, 0, 0, 0, surface.crest);
      for (const h of [0.38, 2.8, 5.96]) {
        p('beam', 0x53444b, side * 4.1, h, 0, 1.91, 0.21, 2.49);
        p('beam', 0xd09c55, side * 4.1, h + 0.12, 0, 1.97, 0.065, 2.54);
      }
      p('column', 0xeabf6e, side * 4.1, 8.9, 0, 0.11, 1.6, 0.11);
      p('gem', 0xf9cd6f, side * 4.1, 9.8, 0, 0.35, 0.66, 0.35);
      p('beam', 0x183992, side * 4.1 + 0.81, 9.38, 0, 1.58, 0.62, 0.035, 0, 0, 0, surface.fabric);
      p('beam', 0x8b8588, side * 2.02, 5.86, 0, 4.42, 0.84, 1.87, 0, 0, -side * 0.33);
      p('beam', 0x294a72, side * 1.81, 6.418, 0, 4.22, 0.26, 2.23, 0, 0, -side * 0.33);
      p('beam', brass, side * 1.81, 6.272, 0, 4.22, 0.091, 2.18, 0, 0, -side * 0.33);
      for (const z of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const a = 0.183 + i * 0.36;
          p(
            'beam',
            i % 2 ? 0x897e77 : 0x9b9590,
            side * 3.27 * Math.sin(a),
            3.1 + 2.99 * Math.cos(a),
            z * 0.853,
            1.074,
            0.93,
            0.428,
            0,
            0,
            -side * a,
          );
          p(
            'beam',
            brass,
            side * 2.79 * Math.sin(a),
            3.1 + 2.522 * Math.cos(a),
            z * 1.04,
            0.94,
            0.107,
            0.095,
            0,
            0,
            -side * a,
          );
        }
        p('beam', 0x543826, side * 3.04, 4.893, z * 1.161, 1.122, 0.124, 0.145);
        p('column', 0xffbc53, side * 2.79, 4.423, z * 1.181, 0.41, 0.632, 0.411, 0, 0, 0, firelight);
        p('finial', 0x36232d, side * 2.79, 4.773, z * 1.181, 0.743, 0.284, 0.743, 0, 0.785);
        p('gem', brass, side * 2.79, 4.066, z * 1.181, 0.469, 0.311, 0.469);
      }
      p('beam', 0x858084, side * 4.1, 0.868, 0, 2.324, 1.741, 2.774);
      p('beam', brass, side * 4.1, 1.724, 0, 2.41, 0.141, 2.832);
      p('beam', 0x193f93, side * 4.1, 4.5, -1.22, 1.34, 2.86, 0.075, 0, 0, 0, surface.crest);
    }
    for (const z of [-1, 1]) {
      p('column', brass, 0, 6.446, z * 1.126, 1.675, 0.295, 1.675, Math.PI / 2);
      p('column', 0x224285, 0, 6.446, z * 1.296, 1.438, 0.159, 1.438, Math.PI / 2);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        p(
          'gem',
          0xffcc5a,
          0.503 * Math.sin(a),
          6.446 + 0.503 * Math.cos(a),
          z * 1.396,
          0.156,
          0.599,
          0.152,
          0,
          0,
          -a,
        );
      }
      p('gem', 0xffaf36, 0, 6.446, z * 1.468, 0.62, 0.743, 0.37, 0, 0, 0, firelight);
    }
  });
  const basin = new T.CircleGeometry(8.54, 48);
  basin.rotateX(-Math.PI / 2);
  const lake = new T.Mesh(basin, pondSurface(clock));
  const reeds = structure('reeds', (p) => {
    const rand = random(202);
    for (let j = 0; j < 31; j++) {
      const a = rand() * Math.PI * 2;
      const radius = 7.83 + rand() * 0.39;
      if (Math.cos(a) < -0.72) continue;
      const x = Math.cos(a) * radius,
        z = Math.sin(a) * radius;
      for (let k = 0; k < 4; k++) {
        const y = 0.68 + rand() * 0.64;
        p(
          'finial',
          k % 2 ? 0x8aaf43 : 0x577f34,
          x + k * 0.075,
          y * 0.5 - 0.39,
          z,
          0.185,
          y,
          0.12,
          0,
          a,
          0.34 - k * 0.22,
        );
      }
      p('column', 0x724426, x, 0.48, z, 0.072, 0.4, 0.072);
      p('column', 0x4e7935, x, 0.15, z, 0.024, 0.89, 0.024);
      p(lilyPad, 0x579445, x * 0.877, -0.178, z * 0.877, 0.487, 0.433, 1, -Math.PI / 2);
    }
  });
  const fence = structure('fence', (p) => {
    for (const s of [-1, 1]) {
      p('beam', 0x795336, s * 1.421, 0.612, 0, 0.237, 1.531, 0.252, 0, 0, s * 0.056);
      p('finial', 0x795336, s * 1.372, 1.471, 0, 0.345, 0.239, 0.36, 0, 0.785);
      for (const y of [0.427, 1.026]) p('gem', brass, s * 1.414, y, 0.209, 0.079, 0.088, 0.1);
    }
    for (const y of [0.427, 1.026])
      p('beam', 0xb38557, 0, y, 0.119, 3.331, 0.205, 0.139, 0, 0.026, y * 0.065);
  });
  const lamp = structure('lamp', (p) => {
    p('column', 0x543826, 0, 1.86, 0, 0.21, 3.8, 0.21);
    p('beam', 0x543826, 0.45, 3.75, 0, 1.27, 0.17, 0.21);
    p('beam', 0xffb83b, 0.9, 3.14, 0, 0.52, 0.67, 0.52, 0, 0, 0, firelight);
    p('finial', 0x48352e, 0.9, 3.65, 0, 1, 0.46, 1);
    p('beam', 0x1f4483, -0.11, 2.65, 0, 0.85, 1.45, 0.07, 0, 0, 0, surface.crest);
    for (const dx of [-0.265, 0.265])
      for (const dz of [-0.265, 0.265]) p('column', 0x382632, 0.9 + dx, 3.14, dz, 0.05, 0.74, 0.05);
    for (const h of [2.78, 3.49]) p('beam', 0x643a22, 0.9, h, 0, 0.62, 0.09, 0.62);
    p('gem', 0xd19644, 0.9, 2.63, 0, 0.2, 0.32, 0.2);
  });
  const turf = zones.map((z) => new T.Color(z.grass));
  const roads = [0xb89460, 0xae8150, 0x698576, 0xad6040, 0x9381ac, 0xbfd0dd].map((c) => new T.Color(c));
  for (const zone of zones) {
    const { x, z } = zone;
    const land = new T.PlaneGeometry(180, 180, 120, 120);
    land.rotateX(-Math.PI / 2);
    const points = land.attributes.position,
      colors = [],
      weights = [];
    const c = new T.Color(),
      tint = new T.Color();
    for (let j = 0; j < points.count; j++) {
      const X = points.getX(j) + x,
        Z = points.getZ(j) + z;
      const road = roadDistance(X, Z, zone);
      const d = Math.hypot(X - x, Z - z),
        water = Math.hypot(X - x - 25, Z - z - 3);
      // Keep the same placement stream. Use a shared value on seam vertices.
      const edge = Math.max(Math.abs(X - x), Math.abs(Z - z));
      const variation = rand(),
        wear = rand();
      const weight = clamp(Math.max(12 - d, 3.15 - road, 9 - water) + (edge === 90 ? 0.5 : wear) * 0.7, 0, 1);
      weights.push(weight);
      const brightness = 0.77 + 0.12 * Math.sin(X * 0.38 + Z * 0.1) + (edge === 90 ? 0.5 : variation) * 0.24;
      c.setRGB(0, 0, 0);
      for (const region of zones) {
        const influence = regionWeight(region, X, Z, 16);
        if (influence > 0)
          c.add(
            tint
              .copy(turf[region.id])
              .multiplyScalar(brightness)
              .lerp(roads[region.id], weight)
              .multiplyScalar(influence),
          );
      }
      points.setY(j, height(X, Z));
      colors.push(c.r, c.g, c.b);
    }
    land.setAttribute('pathWeight', new T.Float32BufferAttribute(weights, 1));
    land.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    land.computeVertexNormals();
    const ground = new T.Mesh(land, soil);
    ground.receiveShadow = true;
    ground.position.set(x, 0, z);
    addLand(ground);
    place(lake, x + 25, z + 3, 1, 0, -0.2, { material: lake.material, shadow: false, max: 131 });
    place(reeds, x + 25, z + 3, 1, 0, 0, { shadow: false, max: 59 });
    for (const [a, b, r] of [
      [-11, -11, 0.5],
      [12, -12, -0.5],
      [-17, 8, 1.55],
      [12, 16, -2.5],
      [-13, 19, 2.96],
    ]) {
      place(cottage(zone), x + a, z + b, 1, r);
    }
    place(cottage(zone, true), x - 19, z - 14, 1.18);
    place(cottage(zone, true), x + 8, z - 19, 0.85);
    for (const a of [-1, 1]) {
      place(lamp, x + a * 5, z - 8, 1, a === 1 ? Math.PI : 0);
      lights.push([x + a * 4.1, 3.14, z - 8]);
      for (const side of [-1, 1]) lights.push([x + a * 2.79, 4.323, z - 22 + side * 1.181]);
      for (let i = 0; i < 4; i++) place(fence, x + 5 * a, z - 12 - i * 3, 1, Math.PI / 2);
    }
    place(lamp, x - 38, z - 24);
    lights.push([x - 37.1, height(x - 38, z - 24) + 3.14, z - 24]);
    place(landmark, x, z - 22, 1, 0, height(x, z - 22) - 0.1);
    // Decoration has its own RNG. Increasing meadow density never moves a single tree.
    const scatter = random(seed + 221 + zone.id * 991);
    const grass = meadow(zone);
    const patch = (X, Z, r = 1) => {
      const h = height(X, Z);
      place(grass, X, Z, r, scatter() * 6, h, groundCover);
      if (scatter() < 0.33) place(flowers, X, Z, r, scatter() * 6, h, groundCover);
    };
    for (let j = 0; j < 48; j++) {
      const a = scatter() * 20 - 10,
        b = scatter() * 20 - 10;
      if (Math.hypot(a, b) > 8.5)
        place(villageStone, x + a, z + b, scatter() * 0.46 + 0.22, scatter() * 6, undefined, {
          shadow: false,
          max: 29,
        });
    }
    for (let j = 0; j < 71; j++) {
      const a = scatter() * 34 - 17,
        b = scatter() * 34 - 17;
      if (Math.hypot(a, b) > 10.4 && Math.abs(a) > 4 && Math.abs(b) > 3)
        patch(x + a, z + b, 0.71 + scatter() * 0.811);
    }
    for (const side of [-1, 1]) {
      for (let i = 0; i < 23; i++) {
        const X = x + side * (4.689 + scatter() * 0.747),
          Z = z - 8.086 - i * 0.54;
        patch(X, Z, 0.71 + scatter() * 0.46);
        if (i % 5 === 0) place(fern, X, Z, 0.61, scatter() * 6, undefined, groundCover);
      }
    }
    const trees = [0, 1, 2].map((n) => grove(zone, n));
    for (let j = 0; j < 320; j++) {
      const a = rand() * 177 - 88,
        b = rand() * 177 - 88;
      const X = x + a,
        Z = z + b;
      if (
        roadDistance(X, Z, zone) < 5.4 ||
        Math.hypot(a, b) < 20.88 ||
        Math.hypot(a - 25, b - 3) < 12 ||
        Math.hypot(a + 37, b + 24) < 5
      )
        continue;
      const scale = 0.69 + rand() * 1.154,
        yaw = rand() * 6,
        h = height(X, Z);
      if (j % 5 === 0) {
        place(rock, X, Z, scale, yaw, h, { max: 64 });
        continue;
      }
      const tree = trees[j % 3];
      place(tree.near, X, Z, scale, yaw, h, { max: 42 });
      place(tree.far, X, Z, scale, yaw, h, { min: 42, max: 127, shadow: false });
      place(tree.cards, X, Z, scale, yaw, h, { max: 42, material: foliage, shadow: false });
      place(tree.fringe, X, Z, scale, yaw, h, { min: 42, max: 112, material: foliage, shadow: false });
      for (let i = 0; i < 3; i++) {
        const angle = scatter() * 6.283,
          range = (0.771 + scatter() * 0.625) * scale;
        const tx = X + Math.cos(angle) * range,
          tz = Z + Math.sin(angle) * range;
        if (i === 0) place(rock, tx, tz, 0.273 + scatter() * 0.547, angle);
        else place(fern, tx, tz, 0.613 + scatter() * 0.811, angle, undefined, groundCover);
      }
    }
    for (let j = 0; j < 3900; j++) {
      const a = scatter() * 179 - 89.5,
        b = scatter() * 179 - 89.5;
      const X = x + a,
        Z = z + b;
      const verge = roadDistance(X, Z, zone);
      if (Math.hypot(a, b) < 12 || Math.hypot(a - 25, b - 3) < 8.42 || verge < 3.213) continue;
      patch(X, Z, 0.689 + scatter() * 0.812);
      if (verge < 4.6 && scatter() < 0.48) place(rock, X, Z, 0.124 + scatter() * 0.429, scatter() * 6);
    }
  }
  finish();
  return (camera, player, yaw, game) => {
    clock.value = performance.now() * 0.001;
    update(camera);
    sky.position.copy(camera.position);
    sight.value = camera.position.distanceTo(player);
    const x = Math.floor(player.x / 8) * 8,
      z = Math.floor(player.z / 8) * 8;
    // Follow the painted sun’s azimuth, lifting the key above the rooftops.
    sun.position.set(x - 11.52, 58, z - 64);
    sun.target.position.set(x, 0, z);
    lighting(player, yaw, game);
  };
}
