import * as T from './lib/three.module.min.js';
import { zones, random, clamp } from './realm.js';
import { prop } from './models.js';
import { texture, soilPaint, coat, surface } from './paint.js';
// Negative paint indices have no texture. This one also carries its own light.
const firelight = -2;
const brass = 0xcf9341;
function groundMaterial(atlas) {
  const soil = new T.MeshLambertMaterial({ vertexColors: true });
  soil.onBeforeCompile = (shader) => soilPaint(shader, atlas);
  return soil;
}
function cottage(roof, tower = false) {
  return prop('house' + roof + tower, (p) => {
    const oak = 0x553527,
      ivory = 0xeac187,
      stone = 0x897e77;
    if (tower) {
      p('drum', stone, 0, 4, 0, 4, 8, 4);
      p('drum', oak, 0, 8, 0, 4.6, 0.59, 4.6);
      p('drum', ivory, 0, 9, 0, 4.5, 2, 4.5);
      for (let i = 0; i < 9; i++) {
        const a = ((i + 0.5) * Math.PI * 2) / 9;
        const wall = (shape, color, r, y, w, h, d, material) => {
          p(shape, color, r * Math.sin(a), y, r * Math.cos(a), w, h, d, 0, a, 0, material);
        };
        wall('cube', oak, 2.15, 8.9, 0.91, 1.46, 0.22);
        wall('cube', 0xffad49, 2.27, 8.9, 0.63, 1.21, 0.08, firelight);
        wall('ball', 0xffad49, 2.27, 9.48, 0.63, 0.55, 0.1, firelight);
        wall('cube', oak, 2.345, 8.99, 0.084, 1.59, 0.08);
        wall('cube', oak, 2.345, 9.28, 0.68, 0.084, 0.074);
        wall('cube', oak, 2.19, 7.37, 0.37, 0.86, 0.53);
        wall('cube', brass, 2.48, 7.55, 0.43, 0.12, 0.09);
        if (i % 3 === 1) {
          wall('cube', oak, 1.93, 5.69, 0.57, 1.35, 0.23);
          wall('cube', 0xffbd66, 2.056, 5.68, 0.32, 1.09, 0.1, firelight);
          wall('cube', stone, 2.09, 4.96, 0.73, 0.24, 0.48);
        }
      }
      for (let k = 0; k < 4; k++) {
        const w = 6.64 - k * 1.33;
        const h = 10.07 + k * 1.07;
        p('cone', roof, 0, h + 1.72, 0, w, 3.52, w);
        p('drum', oak, 0, h - 0.07, 0, w + 0.05, 0.18, w + 0.05);
        p('drum', brass, 0, h + 0.041, 0, w, 0.06, w);
      }
      p('gem', brass, 0, 16.35, 0, 0.54, 0.89, 0.54);
      p('drum', oak, 0, 16, 0, 0.13, 3.6, 0.13);
      p('cube', 0x183992, 1.25, 17, 0, 2.51, 1.32, 0.06, 0, 0, 0, surface.crest);
      for (const y of [1, 4, 7.6, 9.89]) p('taper', stone, 0, y, 0, 4.56, 0.44, 4.56);
      return;
    }
    p('cube', stone, 0, 0.5, 0, 6.44, 1, 5.4);
    p('cube', ivory, 0, 2.41, 0, 6.2, 4.2, 5);
    p('cube', oak, 0, 2.95, 0, 6.5, 0.25, 5.35);
    p('cube', oak, 0, 4.45, 0, 6.6, 0.24, 5.58);
    for (const s of [-1, 1]) {
      p('cube', oak, s * 0.85, 1.61, 2.82, 0.13, 3.14, 0.17);
      p('cube', oak, s * 1.02, 5.21, 2.57, 0.19, 2.39, 0.23, 0, 0, -s * 0.76);
      p('cube', oak, s * 1.94, 1.29, 2.73, 1.54, 0.17, 0.43);
      p('cube', oak, s * 3.14, 2.09, 0, 0.25, 3.97, 0.33);
      for (const z of [-1.3, 1.3]) p('cube', oak, s * 3.14, 2, z, 0.24, 3.18, 0.19, -Math.sign(z) * 0.79);
      for (const z of [-2.47, 2.47]) p('cube', oak, 3 * s, 2.43, z, 0.38, 4.55, 0.41);
      p('cube', oak, s * 1.9, 2, 2.55, 1.26, 1.64, 0.25);
      p('cube', 0xffb446, s * 1.9, 2, 2.7, 0.91, 1.33, 0.095, 0, 0, 0, firelight);
      p('cube', oak, s * 1.9, 1.24, 2.992, 1.58, 0.275, 0.16);
      for (let j = -3; j <= 3; j++) {
        const x = s * 1.9 + j * 0.182;
        p('stone', 0x4d7434, x, 1.429, 2.896, 0.332, 0.22, 0.266);
        p('gem', j % 2 ? 0xffc850 : 0xe64b64, x, 1.503 + 0.047 * Math.cos(j * 2), 2.98, 0.16, 0.178, 0.16);
      }
      p('cube', oak, s * 1.4, 4.1, 2.925, 0.17, 1.18, 0.25, 0, 0, -s * 0.91);
      p('cube', brass, s * 1.34, 4.1, 3.066, 0.08, 1.23, 0.09, 0, 0, -s * 0.91);
      for (const h of [0.48, 2.31]) p('cube', 0x2e2525, s * 0.607, h, 2.811, 0.527, 0.086, 0.048);
      p('ball', brass, s * 0.376, 2.314, 2.831, 0.158, 0.158, 0.084);
      p('cube', oak, s * 0.875, 3.42, 3.11, 2.28, 0.145, 1.283, 0, 0, -s * 0.409);
      p('cube', roof, s * 0.875, 3.558, 3.11, 2.373, 0.17, 1.325, 0, 0, -s * 0.409);
      p('cube', oak, s * 1.9, 2, 2.77, 0.088, 1.36, 0.1);
      p('cube', oak, s * 1.9, 2.26, 2.77, 0.95, 0.1, 0.1);
      p('cube', oak, s * 2.18, 3.68, 2.56, 0.17, 2.43, 0.24, 0, 0, -s * 0.94);
      p('cube', oak, s * 1.72, 5.84, 0, 5.09, 0.31, 6.53, 0, 0, -s * 0.747);
      for (let k = 0; k < 6; k++)
        p('cube', roof, s * (0.25 + k * 0.59), 7.39 - k * 0.542, 0, 1.12, 0.27, 6.32, 0, 0, -s * 0.66);
    }
    p('cube', stone, 1.95, 6.35, -1, 1.1, 4, 0.99);
    p('cube', oak, 1.95, 8.3, -1, 1.3, 0.4, 1.24);
    p('cube', ivory, 0, 4.46, 0, 4.03, 4.03, 5, 0, 0, 0.785);
    p('cube', oak, 0, 5.68, 2.56, 0.2, 3, 0.22);
    p('cube', oak, 0, 1.48, 2.63, 1.82, 2.94, 0.27);
    p('drum', oak, 0, 5.492, 2.769, 1.16, 0.231, 1.16, Math.PI / 2);
    p('drum', brass, 0, 5.492, 2.89, 1.01, 0.056, 1.01, Math.PI / 2);
    p('drum', 0xffac46, 0, 5.492, 2.938, 0.865, 0.064, 0.865, Math.PI / 2, 0, 0, firelight);
    for (const tilt of [-0.785, 0.785]) p('cube', oak, 0, 5.492, 2.992, 0.106, 1.032, 0.064, 0, 0, tilt);
    p('ball', 0xe6bc62, 0.52, 1.5, 2.8, 0.22, 0.22, 0.22);
    p('cube', stone, 0, 0.23, 2.93, 2.14, 0.46, 1);
  });
}
// Scatter repeatable groves, flowers, waystones and roofs in small batches per cell.
function woodland(zone, n) {
  return prop('tree' + zone.id + n, (p) => {
    const rand = random(100 + zone.id * 3 + n);
    const foliage = new T.Color(zone.leaf);
    const bark = 0x553a29;
    p('taper', bark, 0, 2, 0, 0.652, 4.76, 0.652);
    for (let j = 0; j < 4; j++) {
      p(
        'spire',
        bark,
        Math.sin(j * 1.57) * 0.45,
        0.245,
        Math.cos(j * 1.57) * 0.45,
        0.53,
        1.81,
        0.49,
        0,
        1.571 + j * 1.57,
        -1.047,
      );
    }
    if (n === 0 || zone.id === 5) {
      // Spiral tiers of drooping, overlapping boughs break up the silhouette.
      const fir = foliage.clone().lerp(new T.Color(0x1b4f56), 0.42);
      p('taper', bark, 0, 4.98, 0, 0.371, 3.19, 0.371);
      for (let tier = 0; tier < 6; tier++) {
        const r = 2.38 - tier * 0.32,
          y = 3.534 + tier * 0.71;
        const count = 8 - Math.floor(tier * 0.53);
        for (let j = 0; j < count; j++) {
          const a = (j / count) * Math.PI * 2 + tier * 2.39;
          const len = r * (0.99 + rand() * 0.223);
          const tint =
            zone.id === 5 && (j + tier) % 3 === 0
              ? new T.Color(0xc8dce8)
              : fir.clone().multiplyScalar(0.56 + 0.113 * tier + rand() * 0.237);
          p(
            'spire',
            tint,
            Math.sin(a) * len * 0.354,
            y - 0.263 * len + rand() * 0.213,
            Math.cos(a) * len * 0.354,
            len * 0.814,
            len * 1.582,
            len * 0.725,
            0,
            a - Math.PI / 2,
            -2.232 - rand() * 0.231,
            surface.leaves,
          );
        }
      }
      p('ball', fir, 0, 7.45, 0, 0.93, 1.762, 0.924, 0.113, 0, 0.18, surface.leaves);
    } else {
      for (let j = 0; j < 8; j++) {
        const a = j * 2.4,
          r = j === 0 ? 0 : 1.31 + rand() * 0.682;
        const y = 4.146 + (j === 0 ? 2.319 : rand() * 1.645);
        const x = Math.cos(a) * r,
          z = Math.sin(a) * r;
        p(
          'taper',
          bark,
          x * 0.514,
          (y + 2.387) * 0.5,
          z * 0.514,
          0.281,
          Math.hypot(r, y - 2.387),
          0.254,
          0,
          -a,
          -Math.atan2(r, y - 2.387),
        );
        const shade = foliage.clone().multiplyScalar(0.51 + 0.326 * (y - 4) + rand() * 0.13);
        p('ball', shade, x, y, z, 3.692, 2.56, 3.611, 0.162, a, rand() * 0.5, surface.leaves);
        p(
          'stone',
          shade.clone().multiplyScalar(1.27),
          x * 1.435,
          y + 0.14,
          z * 1.435,
          2.461,
          1.865,
          2.47,
          0.2,
          a,
          0.086,
          surface.leaves,
        );
      }
    }
  });
}
// Radial halos use one camera-facing quad per lantern, batched in a single draw.
// Depth testing hides them behind the timber frames without extra point lights.
function lanterns(points, clock) {
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { clock },
    vertexShader: `
      uniform float clock;
      varying vec2 lens;
      varying float strength;
      void main(){
        vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        float flicker=sin(clock*3.3+center.z)*.05+sin(clock*6.4)*.036;
        strength=(1.+flicker)*smoothstep(1.,4.,-center.z)*(1.-smoothstep(38.,75.,-center.z));
        center.xy+=position.xy*3.95;
        center.z+=.49;
        lens=position.xy*2.;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader: `
      varying vec2 lens;
      varying float strength;
      void main(){
        float r=length(lens);
        float halo=pow(max(0.,1.-r),3.);
        gl_FragColor=vec4(1.,.396,.086,strength*halo*.78);
      }`,
  });
  const batch = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, points.length);
  const matrix = new T.Matrix4();
  points.forEach(([x, y, z], i) => batch.setMatrixAt(i, matrix.makeTranslation(x, y, z)));
  return batch;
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
  const instances = new Map();
  const dummy = new T.Object3D();
  function place(mesh, x, z, scale = 1, a = 0, y = height(x, z), sy = scale) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(scale, sy, scale);
    dummy.updateMatrix();
    const key = mesh.geometry.uuid + '_' + Math.floor(x / 90) + '_' + Math.floor(z / 90);
    if (!instances.has(key)) instances.set(key, { mesh, matrices: [] });
    instances.get(key).matrices.push(dummy.matrix.clone());
  }
  const atlas = texture('materials');
  scene.background = new T.Color(0x9ad6f7);
  scene.fog = new T.FogExp2(0xffd6ac, 0.0089);
  const sky = new T.Mesh(
    new T.SphereGeometry(245, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
    varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      uniforms: { horizon: { value: texture('horizon') }, night: { value: 0 } },
      fragmentShader: `
      uniform sampler2D horizon;
      uniform float night;
      varying vec3 v;
      void main(){
        vec3 d=normalize(v);
        float az=atan(d.x,-d.z)/6.283185;
        float u=abs(fract(mix(.30,.35,night)+az+.07958*night*sin(6.283185*az))*2.-1.);
        float y=clamp(.225+asin(clamp(d.y,-1.,1.))*mix(.92,1.82,night),0.,1.);
        gl_FragColor=vec4(texture2D(horizon,vec2(u,y)).rgb,1.);
      }`,
    }),
  );
  const hemi = new T.HemisphereLight(0xfff1ed, 0x9791d1, 1.62);
  scene.add(sky, hemi);
  const sun = new T.DirectionalLight(0xffdfa8, 2.89);
  scene.userData.terrain = { sun, sky, hemi, atlas };
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth < 760 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 2, far: 180 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.06;
  sun.shadow.bias = -0.00025;
  scene.add(sun, sun.target);
  const soil = groundMaterial(atlas);
  // Fade the part of a tree or roof that would block the chase camera.
  const sight = { value: 8 };
  const sceneryMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.9,
  });
  sceneryMaterial.onBeforeCompile = (shader) => {
    coat(shader, atlas);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      if(brush.z < -1.5) totalEmissiveRadiance += diffuseColor.rgb * 1.36;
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
  const villageStone = prop('paving', (p) => {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4;
      p(
        'drum',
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
  const bramble = prop('meadow', (p) => {
    const rand = random(201);
    for (let i = 0; i < 14; i++) {
      const x = rand() * 1.8 - 1,
        y = rand() * 0.31 + 0.14,
        z = rand() * 1.8 - 1;
      p('cone', i % 2 ? 0x728f33 : 0x467539, x, y * 0.5, z, 0.14, y, 0.14, 0, 0, x * 0.5);
      if (i % 3 === 0) {
        const bloom = i === 0 ? 0xff6247 : i % 2 ? 0x9771ff : 0xffead4;
        for (let j = 0; j < 4; j++) {
          const a = (j * Math.PI) / 2;
          p(
            'gem',
            bloom,
            x + 0.085 * Math.cos(a),
            y + 0.054,
            z + 0.085 * Math.sin(a),
            0.136,
            0.21,
            0.075,
            0,
            -a,
            -1.04,
          );
        }
        p('gem', 0xffc138, x, y + 0.069, z, 0.14, 0.15, 0.139);
      }
    }
  });
  const landmark = prop('arch', (p) => {
    for (const side of [-1, 1]) {
      for (let k = 0; k < 5; k++)
        p('cube', k % 2 ? 0x858084 : 0x9b9590, side * 4.1, k * 1.2 + 0.56, 0, 1.64, 1.17, 2.31);
      p('cube', 0x544965, side * 4.1, 6.2, 0, 2.06, 0.49, 2.87);
      p('spire', 0x294a72, side * 4.1, 7.65, 0, 3.44, 2.65, 3.44, 0, 0.785);
      p('cube', 0x193f93, side * 4.1, 4.5, 1.22, 1.34, 2.86, 0.075, 0, 0, 0, surface.crest);
      for (const h of [0.38, 2.8, 5.96]) {
        p('cube', 0x53444b, side * 4.1, h, 0, 1.91, 0.21, 2.49);
        p('cube', 0xd09c55, side * 4.1, h + 0.12, 0, 1.97, 0.065, 2.54);
      }
      p('drum', 0xeabf6e, side * 4.1, 8.9, 0, 0.11, 1.6, 0.11);
      p('gem', 0xf9cd6f, side * 4.1, 9.8, 0, 0.35, 0.66, 0.35);
      p('cube', 0x183992, side * 4.1 + 0.81, 9.38, 0, 1.58, 0.62, 0.035, 0, 0, 0, surface.crest);
      p('cube', 0x8b8588, side * 2.02, 5.86, 0, 4.42, 0.84, 1.87, 0, 0, -side * 0.33);
      p('cube', 0x294a72, side * 1.81, 6.418, 0, 4.22, 0.26, 2.23, 0, 0, -side * 0.33);
      p('cube', brass, side * 1.81, 6.272, 0, 4.22, 0.091, 2.18, 0, 0, -side * 0.33);
      for (const z of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const a = 0.183 + i * 0.36;
          p(
            'cube',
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
            'cube',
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
        p('cube', 0x543826, side * 3.04, 4.893, z * 1.161, 1.122, 0.124, 0.145);
        p('taper', 0xffbc53, side * 2.79, 4.423, z * 1.181, 0.41, 0.632, 0.411, 0, 0, 0, firelight);
        p('spire', 0x36232d, side * 2.79, 4.773, z * 1.181, 0.743, 0.284, 0.743, 0, 0.785);
        p('gem', brass, side * 2.79, 4.066, z * 1.181, 0.469, 0.311, 0.469);
      }
      p('cube', 0x858084, side * 4.1, 0.868, 0, 2.324, 1.741, 2.774);
      p('cube', brass, side * 4.1, 1.724, 0, 2.41, 0.141, 2.832);
      p('cube', 0x193f93, side * 4.1, 4.5, -1.22, 1.34, 2.86, 0.075, 0, 0, 0, surface.crest);
    }
    for (const z of [-1, 1]) {
      p('drum', brass, 0, 6.446, z * 1.126, 1.675, 0.295, 1.675, Math.PI / 2);
      p('drum', 0x224285, 0, 6.446, z * 1.296, 1.438, 0.159, 1.438, Math.PI / 2);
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
  const reeds = prop('reeds', (p) => {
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
          'spire',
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
      p('drum', 0x724426, x, 0.48, z, 0.072, 0.4, 0.072);
      p('drum', 0x4e7935, x, 0.15, z, 0.024, 0.89, 0.024);
      p('disk', 0x579445, x * 0.877, -0.178, z * 0.877, 0.487, 0.433, 1, -Math.PI / 2);
    }
  });
  const rocks = prop('rock', (p) => p('stone', 0x88847b, 0, 0.34, 0, 1.45, 1.12, 1.16));
  const flowers = prop('flowers', (p) => {
    const rand = random(203);
    for (let i = 0; i < 4; i++)
      p('cone', 0x457034, i * 0.19 - 0.35, 0.2, rand() * 0.3, 0.18, 0.54, 0.17, 0, 0, (rand() - 0.5) * 1.2);
    p('stone', 0xffe287, 0, 0.46, 0, 0.17, 0.14, 0.17);
  });
  const fence = prop('fence', (p) => {
    for (const s of [-1, 1]) p('cube', 0x795336, s * 1.5, 0.68, 0, 0.2, 1.36, 0.2);
    for (const y of [0.45, 1.04]) p('cube', 0xb38557, 0, y, 0, 3.32, 0.16, 0.16);
  });
  const lamp = prop('lamp', (p) => {
    p('drum', 0x543826, 0, 1.86, 0, 0.21, 3.8, 0.21);
    p('cube', 0x563722, 0.45, 3.75, 0, 1.27, 0.17, 0.21);
    p('cube', 0xffb83b, 0.9, 3.14, 0, 0.52, 0.67, 0.52, 0, 0, 0, firelight);
    p('spire', 0x48352e, 0.9, 3.65, 0, 1, 0.46, 1);
    p('cube', 0x1f4483, -0.11, 2.65, 0, 0.85, 1.45, 0.07, 0, 0, 0, surface.crest);
    for (const dx of [-0.265, 0.265])
      for (const dz of [-0.265, 0.265]) p('drum', 0x382632, 0.9 + dx, 3.14, dz, 0.05, 0.74, 0.05);
    for (const h of [2.78, 3.49]) p('cube', 0x643a22, 0.9, h, 0, 0.62, 0.09, 0.62);
    p('gem', 0xd19644, 0.9, 2.63, 0, 0.2, 0.32, 0.2);
  });
  for (const zone of zones) {
    const { x, z, roof } = zone;
    const land = new T.PlaneGeometry(180, 180, 120, 120);
    land.rotateX(-Math.PI / 2);
    const points = land.attributes.position,
      colors = [],
      weights = [];
    const base = new T.Color(zone.grass),
      path = new T.Color(0xb89460);
    for (let j = 0; j < points.count; j++) {
      const X = points.getX(j) + x,
        Z = points.getZ(j) + z;
      const road = Math.min(
        Math.abs(X - x - 2.1 * Math.sin(Z * 0.07)),
        Math.abs(Z - z - 2.25 * Math.sin(X * 0.1)),
      );
      const d = Math.hypot(X - x, Z - z),
        water = Math.hypot(X - x - 25, Z - z - 3);
      const c = base.clone().multiplyScalar(0.77 + 0.12 * Math.sin(X * 0.38 + Z * 0.1) + rand() * 0.24);
      const weight = clamp(Math.max(12 - d, 3.15 - road, 9 - water) + rand() * 0.7, 0, 1);
      weights.push(weight);
      c.lerp(path, weight);
      points.setY(j, height(X, Z));
      colors.push(c.r, c.g, c.b);
    }
    land.setAttribute('pathWeight', new T.Float32BufferAttribute(weights, 1));
    land.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    land.computeVertexNormals();
    const ground = new T.Mesh(land, soil);
    ground.receiveShadow = true;
    ground.position.set(x, 0, z);
    scene.add(ground);
    place(lake, x + 25, z + 3, 1, 0, -0.2);
    place(reeds, x + 25, z + 3, 1, 0, 0);
    for (const [a, b, r] of [
      [-11, -11, 0.5],
      [12, -12, -0.5],
      [-17, 8, 1.55],
      [12, 16, -2.5],
      [-13, 19, 2.96],
    ]) {
      place(cottage(roof), x + a, z + b, 1, r);
    }
    place(cottage(roof, true), x - 19, z - 14, 1.18);
    place(cottage(roof, true), x + 8, z - 19, 0.85);
    for (const a of [-1, 1]) {
      place(lamp, x + a * 5, z - 8, 1, a === 1 ? Math.PI : 0);
      lights.push([x + a * 4.1, 3.14, z - 8]);
      for (const side of [-1, 1]) lights.push([x + a * 2.79, 4.323, z - 22 + side * 1.181]);
      for (let i = 0; i < 4; i++) place(fence, x + 5 * a, z - 12 - i * 3, 1, Math.PI / 2);
    }
    place(lamp, x - 38, z - 24);
    lights.push([x - 37.1, height(x - 38, z - 24) + 3.14, z - 24]);
    place(landmark, x, z - 22, 1, 0, -0.1);
    for (let j = 0; j < 58; j++) {
      const a = rand() * 18 - 9,
        b = rand() * 18 - 9;
      if (Math.hypot(a, b) > 8.5) place(villageStone, x + a, z + b, rand() * 0.46 + 0.22, rand() * 6);
    }
    for (let j = 0; j < 90; j++) {
      const a = rand() * 34 - 17,
        b = rand() * 34 - 17;
      if (Math.hypot(a, b) > 11 && Math.abs(a) > 4 && Math.abs(b) > 3)
        place(bramble, x + a, z + b, rand() + 0.77, rand() * 6);
    }
    const trees = [0, 1, 2].map((n) => woodland(zone, n));
    for (let j = 0; j < 320; j++) {
      const a = rand() * 177 - 88,
        b = rand() * 177 - 88;
      if (
        Math.abs(a) < 5 ||
        Math.abs(b) < 6 ||
        Math.hypot(a, b) < 19 ||
        Math.hypot(a - 25, b - 3) < 12 ||
        Math.hypot(a + 37, b + 24) < 5
      )
        continue;
      const scale = 0.67 + rand() * 1.21;
      place(j % 5 === 0 ? rocks : trees[j % 3], x + a, z + b, scale, rand() * 6);
    }
    for (let j = 0; j < 1000; j++) {
      const a = rand() * 180 - 90,
        b = rand() * 180 - 90;
      if (Math.hypot(a, b) > 11 && Math.abs(a) > 4 && Math.abs(b) > 4)
        place(flowers, x + a, z + b, rand() + 0.65, rand() * 6);
    }
  }
  for (const { mesh, matrices } of instances.values()) {
    const large = ![flowers, bramble, lake, reeds, villageStone].includes(mesh);
    const batch = new T.InstancedMesh(
      mesh.geometry,
      large ? sceneryMaterial : mesh.material,
      matrices.length,
    );
    batch.castShadow = large;
    batch.receiveShadow = true;
    matrices.forEach((m, i) => batch.setMatrixAt(i, m));
    scene.add(batch);
  }
  scene.add(lanterns(lights, clock));
  return (camera, player) => {
    clock.value = performance.now() * 0.001;
    sky.position.copy(camera.position);
    sight.value = camera.position.distanceTo(player);
    const x = Math.floor(player.x / 8) * 8,
      z = Math.floor(player.z / 8) * 8;
    sun.position.set(x - 48, 75, z + 32);
    sun.target.position.set(x, 0, z);
  };
}
