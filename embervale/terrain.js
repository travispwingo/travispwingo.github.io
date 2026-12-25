import * as T from './lib/three.module.min.js';
import { surface } from './workshop.js';
import { zones, random, clamp, roadDistance, sites, waterAt, bridges, railings, trodden, zoneAt } from './realm.js';
import { built, hallowed } from './layout.js';
import { settle } from './towns.js';
import {
  forest,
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
import { cast } from './groundwork.js';
import { waters } from './waters.js';
import { crossings } from './crossings.js';
import { outcrops } from './crags.js';
import { shallows } from './shallows.js';
import { closings } from './closings.js';
import { outside } from './world.js';
import { texture, coat, lookPast, materialWork } from './paint.js';
import { foliageWork } from './foliage.js';
import { atOnce } from './steps.js';
// How far the lens may be from the edge of the six regions before their houses and plants are put away.
const farewell = 340;
// Everything that stands in the six hand-made regions. The sky and the light are not made here, and the ground
// only if the regions stand alone: then `earth(seed, height, atlas)` lays it (alone.js).
// `entities` tells the woods where ore and herbs lie, so that nothing grows on top of them.
// Built in short steps, so that the curtain in front of it can show how far it has come (view.js).
export function* growing(scene, seed, height, entities = [], earth = null) {
  // The shapes of the plants have seeds of their own. This stream only says where they stand.
  const rand = random(seed + 937);
  const clock = { value: 0 };
  yield* materialWork();
  yield* foliageWork();
  const atlas = texture('materials');
  // All of it hangs together, so that it can be put away. The lens asks the group for its walls.
  const home = new T.Group();
  home.name = 'heart';
  home.userData.walls = home.children;
  scene.add(home);
  // How far the lens is from the hero. Leaves in between fold up.
  const sight = { value: 8 };
  const sceneryMaterial = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: false,
    roughness: 0.9,
    alphaToCoverage: true, // for whatever steps aside (aside.js)
  });
  // Walls, towers and rocks stop the lens (cover.js).
  sceneryMaterial.userData.blocks = true;
  sceneryMaterial.onBeforeCompile = (shader) => {
    coat(shader, atlas);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      if(tile==-2.) totalEmissiveRadiance += diffuseColor.rgb * 1.36;
      #if NUM_DIR_LIGHTS > 0
        if(tile==8.) totalEmissiveRadiance+=diffuseColor.rgb*directionalLights[0].color*.117;
      #endif
    `,
    );
    shader.uniforms.sight = sight;
    shader.fragmentShader = shader.fragmentShader.replace(
      'void main() {', 'uniform float sight;\nvoid main() {'
    )
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + lookPast);
    // The dark heart of a crown folds up as soon as the lens looks through it. The leaves fold one by one.
    shader.vertexShader =
      'uniform float sight;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        if(abs(paintUV.z-${surface.leaves}.)<.5){
          vec3 root=(modelMatrix*instanceMatrix[3]).xyz;
          vec3 ahead=-vec3(viewMatrix[0].z,viewMatrix[1].z,viewMatrix[2].z)*sight;
          vec2 from=cameraPosition.xz-root.xz;
          float along=clamp(-dot(from,ahead.xz)/dot(ahead.xz,ahead.xz),0.,1.);
          float nearest=length(from+ahead.xz*along)/length(instanceMatrix[0].xyz);
          float folded=(1.-smoothstep(4.4,5.6,nearest))*smoothstep(1.2,2.6,cameraPosition.y-root.y);
          transformed.xz*=1.-folded;
        }
      #endif
    `,
      );
  };
  yield;
  const settled = settle(home, seed, height, sceneryMaterial);
  // The trunks a walking hero has to step around.
  const trunks = [...railings];
  scene.userData.terrain = { atlas, hearths: settled.hearths, trunks };
  const { place, finish, update, addLand, addSheet, addPiece, batches } = instancer(home, height, sceneryMaterial);
  // The lens asks which of these copies stands in its way.
  scene.userData.terrain.copies = batches;
  const foliage = leafMaterial(clock, sight);
  const groundCover = { material: coverMaterial(clock), shadow: false, max: reach.cover };
  const floor = earth?.(seed, height, atlas);
  yield* waters(home, height, clock, !!floor, addSheet);
  const nodes = entities
    .filter((e) => e.kind === 'ore' || e.kind === 'herb')
    .map(({ x, z, kind }) => ({ x, z, kind, room: kind === 'ore' ? 3.2 : 1.8 }));
  // Trees stand on ground that would hold them.
  const climb = (X, Z) =>
    Math.hypot(height(X + 1.5, Z) - height(X - 1.5, Z), height(X, Z + 1.5) - height(X, Z - 1.5)) / 3;
  const steep = (X, Z) => climb(X, Z) > 0.7;
  // A clump of turf is almost four metres wide, so its rim has to keep off the paths as well.
  const beaten = (X, Z) =>
    [[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].some(([a, b]) => trodden(X + a, Z + b) > -0.2);
  // Nothing takes root in the water, on a bridge or on a rock face.
  const sow = (mesh, X, Z, ...rest) => {
    if (
      !waterAt(X, Z, mesh === rock ? 0 : 1.15) &&
      !built(X, Z, 0.4) &&
      climb(X, Z) < 0.85 &&
      !bridges.some((b) => Math.hypot(X - b.x, Z - b.z) < b.length / 2 + 0.6) &&
      !beaten(X, Z)
    )
      place(mesh, X, Z, ...rest);
  };
  crossings(height, sceneryMaterial, addPiece);
  const woods = [],
    shades = [];
  for (const zone of zones) {
    yield;
    const { x, z } = zone;
    // So many throws have always gone into the ground of a land before its first tree. Without them every
    // wood would move.
    const sheet = floor && (yield* floor.lay(zone, rand));
    if (sheet) addLand(sheet);
    else for (let i = 0; i < 2 * 121 * 121; i++) rand();
    // Decoration has its own RNG. Increasing meadow density never moves a single tree.
    const scatter = random(seed + 221 + zone.id * 991);
    const stones = outcrops(zone, { place, height, seed, nodes });
    trunks.push(...stones, ...shallows(zone, { place, height, seed, material: sceneryMaterial, addPiece }));
    const crowns = [];
    // Nothing grows within r of a road, water, ore, a site, a rock or a steep slope.
    const open = (X, Z, r) =>
      roadDistance(X, Z, zone) > r + 3 &&
      !waterAt(X, Z, r + 1.5) &&
      !steep(X, Z) &&
      !built(X, Z, r) &&
      !nodes.some((n) => Math.hypot(X - n.x, Z - n.z) < n.room + r) &&
      !stones.some((s) => Math.hypot(X - s.x, Z - s.z) < s.r + r + 1) &&
      !sites.some((s) => Math.hypot(X - s.x, Z - s.z) < s.r + 2 + r);
    yield;
    const wood = (woods[zone.id] = forest(zone, { place, height, foliage, clear: open }));
    yield;
    trunks.push(...wood.feet);
    for (const t of wood.elders) {
      trunks.push({ x: t.x, z: t.z, r: t.r, h: 9 });
      crowns.push({ x: t.x, z: t.z, r: t.crown });
    }
    const shadeAt = (X, Z) => {
      let shade = 0;
      for (const { x, z, r } of crowns) {
        const d2 = (X - x) ** 2 + (Z - z) ** 2;
        if (d2 < r * r) shade = Math.max(shade, (1 - d2 / (r * r)) ** 1.5);
      }
      return shade * clamp((90 - Math.max(Math.abs(X - x), Math.abs(Z - z))) / 5, 0, 1);
    };
    shades[zone.id] = shadeAt;
    const dye = (X, Z) => cast(groundDye(zone, X, Z, new T.Color()), shadeAt(X, Z));
    const ferny = (X, Z) => ({ ...groundCover, tint: cast(fernDye[zone.id].clone(), shadeAt(X, Z) * 0.7) });
    const [grass, bloom] = [0, 1].map((kind) => meadow(zone, kind));
    const patch = (X, Z, r = 1) =>
      sow(scatter() < 0.3 ? bloom : grass, X, Z, r, scatter() * 6, height(X, Z), {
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
    for (let j = 0; j < 320; j++) {
      if (j % 80 === 0) yield;
      const a = rand() * 177 - 88,
        b = rand() * 177 - 88;
      const X = x + a,
        Z = z + b;
      if (
        roadDistance(X, Z, zone) < 5.4 ||
        Math.hypot(a, b) < 20.88 ||
        waterAt(X, Z, 2.6) ||
        steep(X, Z) ||
        stones.some((s) => Math.hypot(X - s.x, Z - s.z) < s.r + 1.6) ||
        built(X, Z, 1) ||
        !wood.room(X, Z) ||
        nodes.some((n) => Math.hypot(X - n.x, Z - n.z) < n.room) ||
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
      const tree = wood.plant(X, Z, scale, yaw, h);
      trunks.push({ x: X, z: Z, r: tree.r, h: 5 });
      crowns.push({ x: X, z: Z, r: tree.crown });
      for (let i = 0; i < 3; i++) {
        const angle = scatter() * 6.283,
          range = tree.r * 1.5 + 0.2 + scatter() * 0.7 * scale;
        const tx = X + Math.cos(angle) * range,
          tz = Z + Math.sin(angle) * range;
        if (i === 0) sow(rock, tx, tz, 0.273 + scatter() * 0.547, angle);
        else sow(fern, tx, tz, 0.613 + scatter() * 0.811, angle, undefined, ferny(tx, tz));
      }
    }
    yield;
    if (sheet) floor.shade(sheet, shadeAt);
    yield* carpet(zone, scatter, height, sow, {
      dye,
      cover: groundCover,
      foliage,
      // Bushes and fallen logs.
      clear: (X, Z) => !sites.some((s) => Math.hypot(X - s.x, Z - s.z) < s.r) && !hallowed(X, Z, 3),
    });
  }
  yield;
  if (floor)
    yield* floor.beyond({ addLand, addPiece, place, material: sceneryMaterial,
      plant: (zone, ...where) => woods[zone.id].plant(...where) });
  finish();
  // `shown` is false while the hero is in a hall under the earth.
  function light(camera, player, shown, beam) {
    const { x, z } = camera.position;
    clock.value = performance.now() * 0.001;
    home.visible = shown && outside(x, z) < farewell;
    if (!home.visible) return;
    update(camera, beam);
    settled.update(camera, player, clock.value, beam);
    sight.value = camera.position.distanceTo(player);
  }
  return {
    update: light,
    // How deep the ground lies in the shade of the crowns, 0 to 1 (stage/heart.js).
    shade: (x, z) => shades[zoneAt(x, z).id](x, z),
    // What the hero will see first.
    around: settled.around,
    // What has closed the roads that leave the six regions, save those that lead on. `footing` tells how the
    // ground lies out there.
    // Answers the circles that stop a walker there.
    *close({ footing, leadsOn, until }) {
      const { lights, fires } = settled.hearths,
        made = yield* closings(footing, sceneryMaterial, addPiece, clock, lights, leadsOn, until);
      fires.push(...made.fires);
      return made.solids;
    },
  };
}
// The same in one go.
export const scenery = (...args) => atOnce(growing(...args)).update;
