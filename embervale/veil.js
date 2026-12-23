import * as T from './lib/three.module.min.js';

// Bodies that get between the lens and the hero turn into glass instead of filling the picture. They keep their
// paint: a copy of each material lets the world shine through, and a twin of each mesh fills in the depth just
// before, so that nobody sees the far side of a body through the near one.
function copyOf(material, changes) {
  const copy = material.clone();
  copy.onBeforeCompile = material.onBeforeCompile;
  copy.customProgramCacheKey = material.customProgramCacheKey;
  copy.defines = { ...material.defines };
  return Object.assign(copy, { transparent: true }, changes);
}
const twin = (mesh, material) => {
  const copy = mesh.isSkinnedMesh
    ? new T.SkinnedMesh(mesh.geometry, material)
    : new T.Mesh(mesh.geometry, material);
  if (mesh.isSkinnedMesh) copy.bind(mesh.skeleton, mesh.bindMatrix);
  copy.frustumCulled = mesh.frustumCulled;
  copy.boundingSphere = mesh.boundingSphere;
  copy.userData.twin = true;
  return copy;
};
// Lights, glows and shadows are thin enough as they are. The swirl in a portal is not: it has a shader of its own
// that knows nothing of opacity, so there the graphics card itself does the mixing.
const mixed = {
  blending: T.CustomBlending,
  blendSrc: T.ConstantAlphaFactor,
  blendDst: T.OneMinusConstantAlphaFactor,
};
function layers(body) {
  const list = [];
  body.traverse((mesh) => {
    const { material, userData } = mesh;
    if (material?.isShaderMaterial && !userData.twin)
      list.push({ mesh, material, order: mesh.renderOrder, glass: copyOf(material, mixed) });
    if (!mesh.isMesh || userData.twin || material.transparent || !material.isMeshStandardMaterial) return;
    const glass = copyOf(material),
      // Its surface lies a hair deeper, or the two would fight over every triangle.
      under = twin(
        mesh,
        copyOf(material, { colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }),
      );
    under.renderOrder = 5;
    list.push({ mesh, material, order: mesh.renderOrder, glass, under });
  });
  return list;
}
// The same meshes in both of their new dresses, for the shaders that prewarm.js makes ahead of time.
export function dressed(body) {
  const stand = new T.Group();
  for (const { mesh, glass, under } of layers(body)) if (under) stand.add(twin(mesh, glass), under);
  return stand;
}
// Move a body one step towards `goal`: 1 is solid, 0 gone.
export function veil(body, goal, dt) {
  const u = body.userData,
    now = u.solid ?? 1;
  if (now === goal) return;
  u.solid = goal < now ? Math.max(goal, now - dt * 5) : Math.min(goal, now + dt * 4);
  if (!u.veil) {
    u.veil = layers(body);
    for (const { mesh, glass, under } of u.veil) {
      mesh.material = glass;
      mesh.renderOrder = 6;
      if (under) mesh.add(under);
    }
  }
  if (u.solid === 1) return unveil(body);
  for (const { glass } of u.veil) glass.opacity = glass.blendAlpha = u.solid;
}
export function unveil(body) {
  for (const { mesh, material, order, glass, under } of body.userData.veil ?? []) {
    Object.assign(mesh, { material, renderOrder: order });
    glass.dispose();
    under?.removeFromParent();
    under?.material.dispose();
  }
  body.userData.veil = null;
  body.userData.solid = 1;
}
