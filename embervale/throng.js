// Bodies of one kind are drawn together, beasts as well as people in the same clothes. Each has bones of
// its own, but where several of a kind are about, one mesh draws them all: the graphics card gets the bones
// of the whole herd in one sheet and picks those of the first, the second and the third in turn. A herd
// costs as many draws as a single animal does.
import * as T from './lib/three.module.min.js';
import { COARSE, cutNext, stretchOf } from './distance.js';
import { jointed } from './pelt.js';

const MOST = 16, // bodies in one mesh
  PLAIN = 3.6, // metres from which a coarse shadow will do
  IDLE = 600; // pictures after which a mesh that nobody needs is let go
const place = new T.Vector3(),
  eye = new T.Vector3(),
  ball = new T.Sphere(),
  matrix = new T.Matrix4();

// Shadows are drawn with a plain material, which has to know about the sheet as well.
const shades = new Map();
function shadeFor(count) {
  if (!shades.has(count)) {
    const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
    m.onBeforeCompile = (shader) => jointed(shader, count);
    m.customProgramCacheKey = () => 'throng';
    shades.set(count, m);
  }
  return shades.get(count);
}
function makeBand(scene, single) {
  const { geometry, material, skeleton } = single,
    bones = skeleton.bones.length,
    wide = Math.ceil(Math.sqrt(bones * MOST * 4) / 4) * 4,
    list = new Float32Array(wide * wide * 4),
    sheet = new T.DataTexture(list, wide, wide, T.RGBAFormat, T.FloatType),
    joint = new T.InstancedBufferGeometry();
  sheet.needsUpdate = true;
  for (const [name, values] of Object.entries(geometry.attributes)) joint.setAttribute(name, values);
  const mesh = new T.SkinnedMesh(joint, material);
  mesh.bindMode = T.DetachedBindMode;
  mesh.customDepthMaterial = shadeFor(bones);
  mesh.boundingSphere = new T.Sphere();
  mesh.castShadow = true;
  mesh.matrixAutoUpdate = false;
  mesh.userData.share = 'creatures';
  const members = [];
  // It takes the part of a skeleton: three.js asks it for its sheet once in every picture.
  mesh.skeleton = {
    boneTexture: sheet,
    frame: -1,
    update() {
      members.forEach((one, n) => {
        const { bones: own, boneInverses } = one.skeleton;
        for (let i = 0; i < bones; i++)
          matrix.multiplyMatrices(own[i].matrixWorld, boneInverses[i]).toArray(list, (n * bones + i) * 16);
      });
      sheet.needsUpdate = true;
    },
    dispose() {},
  };
  // The nearest come first in the list, so a shadow for the near ones is a shorter list.
  let near = 0,
    seen,
    dark;
  mesh.onBeforeShadow = () => {
    joint.instanceCount = near;
    joint.setDrawRange(dark.start, dark.count);
  };
  mesh.onAfterShadow = () => {
    joint.instanceCount = members.length;
    joint.setDrawRange(seen.start, seen.count);
  };
  scene.add(mesh);
  return {
    mesh, members, idle: 0,
    show(coarse) {
      mesh.visible = members.length > 1;
      if (!mesh.visible) return;
      dark = stretchOf(geometry, coarse || members[0].userData.far > PLAIN);
      seen = stretchOf(geometry, coarse);
      // A coarse copy comes with a new list of faces.
      if (joint.index !== geometry.index) joint.setIndex(geometry.index);
      joint.setDrawRange(seen.start, seen.count);
      joint.instanceCount = members.length;
      near = members.filter((one) => one.castShadow).length;
      mesh.castShadow = near > 0;
      mesh.boundingSphere.makeEmpty();
      for (const one of members)
        mesh.boundingSphere.union(ball.copy(one.boundingSphere).applyMatrix4(one.matrixWorld));
    },
    dispose() {
      sheet.dispose();
      // The corners go with it. They cannot be left to the shape: it may have been let go while they were
      // drawn here, and then nobody would give them back. Somebody who wears it later brings them along
      // again.
      joint.dispose();
      mesh.removeFromParent();
    },
  };
}
export function throng(scene) {
  const bands = new Map(),
    found = new Map();
  scene.onBeforeRender = (renderer, _, camera) => {
    if (!camera.isPerspectiveCamera) return;
    cutNext();
    eye.setFromMatrixPosition(camera.matrixWorld);
    for (const list of found.values()) list.length = 0;
    for (const body of scene.children) {
      const one = body.userData.single;
      if (!one) continue;
      one.visible = true;
      if (!body.visible || body.userData.veil || body.userData.solid === 0) continue;
      const { elements: e } = one.matrixWorld,
        far = place.setFromMatrixPosition(one.matrixWorld).distanceTo(eye) / Math.hypot(e[0], e[1], e[2]);
      one.userData.far = far;
      const key = one.geometry.id * 8192 + (one.material.id % 4096) * 2 + Number(far > COARSE);
      if (!found.has(key)) found.set(key, []);
      found.get(key).push(one);
    }
    for (const [key, list] of found) {
      const old = bands.get(key);
      if (list.length < 2) {
        if (!old) continue;
        old.mesh.visible = false;
        // While one of them is still about, he draws the corners himself.
        if (list.length || old.idle++ < IDLE) continue;
        old.dispose();
        bands.delete(key);
        found.delete(key);
        continue;
      }
      if (!old) bands.set(key, makeBand(scene, list[0]));
      const band = bands.get(key),
        { members, show } = band;
      band.idle = 0;
      list.sort((a, b) => a.userData.far - b.userData.far);
      members.length = 0;
      for (const one of list.slice(0, MOST)) {
        members.push(one);
        one.visible = false;
      }
      show(key % 2 === 1);
    }
  };
  return function dispose() {
    for (const band of bands.values()) band.dispose();
    // The paint of their shadows outlasts this world. Told to let go, it forgets the renderer, which would
    // stay behind else with all that it holds.
    for (const m of shades.values()) m.dispose();
    bands.clear();
    scene.onBeforeRender = () => {};
  };
}
