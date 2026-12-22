import * as T from './lib/three.module.min.js';
import { zones, random, clamp, roadDistance, sites } from './realm.js';
import { structure } from './woodcraft.js';
import { settle } from './towns.js';
import { skyline } from './skyline.js';
import { atmosphere, regionWeight } from './atmosphere.js';
import {
  grove,
  meadow,
  carpet,
  fern,
  fernDye,
  groundDye,
  rock,
  reach,
  leafMaterial,
  coverMaterial,
} from './woodland.js';
import { instancer } from './landmarks.js';
import { texture, soilPaint, coat, surface } from './paint.js';
const lilyPad = new T.CircleGeometry(0.5, 13, 0.29, 5.71);
function groundMaterial(atlas) {
  const soil = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.96 });
  soil.onBeforeCompile = (shader) => soilPaint(shader, atlas);
  return soil;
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
  const atlas = texture('materials');
  const { sky, sun, lighting } = atmosphere(scene);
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
   if (nearHero*center > fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard;
  `,
      );
  };
  const settled = settle(scene, seed, height, sceneryMaterial);
  const horizon = skyline(scene, { sky, sun });
  // The trunks a walking hero has to step around.
  const trunks = [];
  scene.userData.terrain = { sky, atlas, hearths: settled.hearths, trunks };
  const { place, finish, update, addLand } = instancer(scene, height, sceneryMaterial);
  const foliage = leafMaterial(clock, sight);
  const groundCover = { material: coverMaterial(clock), shadow: false, max: reach.cover };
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
  const roads = [0xa8926c, 0xa08a66, 0x6c8478, 0x8c7a70, 0x868aa8, 0xb8ccdc].map((c) => new T.Color(c));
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
            groundDye(region, X, Z, tint)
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
    // Decoration has its own RNG. Increasing meadow density never moves a single tree.
    const scatter = random(seed + 221 + zone.id * 991);
    // Crowns pool cool shade on the ground beneath them. Every plant in the pool is dyed to match.
    const crowns = [];
    const shadeAt = (X, Z) => {
      let shade = 0;
      for (const { x, z, r } of crowns) {
        const d2 = (X - x) ** 2 + (Z - z) ** 2;
        if (d2 < r * r) shade = Math.max(shade, (1 - d2 / (r * r)) ** 1.5);
      }
      return shade * clamp((90 - Math.max(Math.abs(X - x), Math.abs(Z - z))) / 5, 0, 1);
    };
    const cast = (color, shade) =>
      color.setRGB(color.r * (1 - 0.34 * shade), color.g * (1 - 0.24 * shade), color.b * (1 - 0.12 * shade));
    const dye = (X, Z) => cast(groundDye(zone, X, Z, new T.Color()), shadeAt(X, Z));
    const ferny = (X, Z) => ({ ...groundCover, tint: cast(fernDye[zone.id].clone(), shadeAt(X, Z) * 0.7) });
    const [grass, bloom] = [0, 1].map((kind) => meadow(zone, kind));
    const patch = (X, Z, r = 1) =>
      place(scatter() < 0.3 ? bloom : grass, X, Z, r, scatter() * 6, height(X, Z), {
        ...groundCover,
        tint: dye(X, Z),
      });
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
        if (i % 5 === 0) place(fern, X, Z, 0.61, scatter() * 6, undefined, ferny(X, Z));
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
        Math.hypot(a + 37, b + 24) < 5 ||
        sites.some((s) => Math.hypot(X - s.x, Z - s.z) < s.r + 2)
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
      const { near, far } = reach;
      place(tree.near, X, Z, scale, yaw, h, { max: near });
      place(tree.far, X, Z, scale, yaw, h, { min: near, max: far, shadow: false });
      place(tree.cards, X, Z, scale, yaw, h, { max: near, material: foliage });
      place(tree.fringe, X, Z, scale, yaw, h, { min: near, max: far, material: foliage, shadow: false });
      trunks.push({ x: X, z: Z, r: 0.55 * scale });
      crowns.push({ x: X, z: Z, r: 4.6 * scale });
      for (let i = 0; i < 3; i++) {
        const angle = scatter() * 6.283,
          range = (0.771 + scatter() * 0.625) * scale;
        const tx = X + Math.cos(angle) * range,
          tz = Z + Math.sin(angle) * range;
        if (i === 0) place(rock, tx, tz, 0.273 + scatter() * 0.547, angle);
        else place(fern, tx, tz, 0.613 + scatter() * 0.811, angle, undefined, ferny(tx, tz));
      }
    }
    const soils = land.attributes.color;
    for (let j = 0; j < points.count; j++) {
      const shade = shadeAt(points.getX(j) + x, points.getZ(j) + z);
      if (shade) {
        cast(c.fromBufferAttribute(soils, j), shade);
        soils.setXYZ(j, c.r, c.g, c.b);
      }
    }
    carpet(zone, scatter, height, place, {
      dye,
      cover: groundCover,
      foliage,
      clear: (X, Z) => !sites.some((s) => Math.hypot(X - s.x, Z - s.z) < s.r),
    });
  }
  finish();
  return (camera, player, yaw, game) => {
    clock.value = performance.now() * 0.001;
    update(camera);
    settled.update(camera, player, clock.value);
    sky.position.copy(camera.position);
    sight.value = camera.position.distanceTo(player);
    lighting(player, yaw, game);
    horizon(camera, player);
  };
}
