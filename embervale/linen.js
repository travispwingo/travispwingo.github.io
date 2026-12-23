// Cloth that the wind moves: washing on the line, flags, nets, and the signs that creak over the shops. All
// of a plan's cloth is one mesh. `slack` says how freely each corner hangs, 0 where it is tied and 1 a metre
// below.
import * as T from './lib/three.module.min.js';

export function linenMaterial(scenery, clock) {
  const linen = scenery.clone();
  // The lens looks past washing, and both sides of a shirt are painted.
  linen.userData = {};
  linen.onBeforeCompile = (shader) => {
    scenery.onBeforeCompile(shader);
    shader.uniforms.breeze = clock;
    shader.vertexShader =
      'attribute float slack; uniform float breeze;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        float gust=breeze*1.7+position.x*.7+position.z*.9-slack*1.4,lull=.65+.35*sin(
          breeze*.37+position.x*.05
        );
        transformed+=vec3(.62,.1,.78)*slack*lull*(.07+.17*sin(gust)+.06*sin(gust*2.7+position.y*2.));
        #include <project_vertex>`,
      );
  };
  linen.customProgramCacheKey = () => 'linen';
  return linen;
}
export function hang(yard, material) {
  const mesh = yard.mesh(material, true);
  mesh.geometry.setAttribute('slack', new T.Float32BufferAttribute(yard.slack, 1));
  mesh.castShadow = false;
  return mesh;
}
