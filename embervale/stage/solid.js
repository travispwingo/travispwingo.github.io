// Wood and stone of the wild lands: the painted material of the present scenery, with the same light inside
// crowns.
import * as T from '../lib/three.module.min.js';
import { coat, lookPast } from '../paint.js';
import { carvingOf } from './lesser.js';

// What settles on wood and stone is chosen by the towns of the heart. Out here it is moss everywhere, or snow
// where it is `cold`. `sight` is how far the lens stands from the hero: posts, signs and strings of flags open up
// between the two.
export function solidMaterial(atlas, sight, cold = false) {
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, alphaToCoverage: true }),
    at = `vec2 at=vec2(0.,${cold ? '-180.' : '0.'});\nvSnowy=at.y<-179.&&at.x<1.?1.:0.;`;
  material.onBeforeCompile = (shader) => {
    coat(shader, atlas);
    shader.uniforms.reliefMap.value = carvingOf(atlas);
    shader.uniforms.sight = sight;
    for (const old of ['vec2 at=instanceMatrix[3].xz;', 'vec2 at=(modelMatrix*vec4(position,1.)).xz;'])
      shader.vertexShader = shader.vertexShader.replace(old, at);
    shader.vertexShader = 'varying float vSnowy;\n' + shader.vertexShader;
    shader.fragmentShader = 'uniform float sight;\nvarying float vSnowy;\n' + shader.fragmentShader.replace(
      '#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + lookPast).replace(
      '#include <emissivemap_fragment>',
      `
      #include <emissivemap_fragment>
      // The snow of the ground lies on whatever lies as flat as the ground, and thins out where that turns down.
      // The floor of a square is swept: a breath of it stays on the coloured stones (43, 'inlaid' in masonry.js).
      if(vSnowy>.01&&brush.z>-1.){
        float flat_=(vec4(normalize(vNormal),0.)*viewMatrix).y;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.8,.97),
          (abs(brush.z-43.)<.5?.16:.94)*vSnowy*smoothstep(.42,.86,flat_+.5*(dot(diffuseColor.rgb,vec3(.3,.5,.2))-.3)));
      }
      // Panes, lamps and crystals have a light of their own, as in the heart.
      if(brush.z<-1.5) totalEmissiveRadiance+=diffuseColor.rgb*1.36;
      #if NUM_DIR_LIGHTS > 0
        if(abs(brush.z-8.)<.3) totalEmissiveRadiance+=diffuseColor.rgb*directionalLights[0].color*.117;
      #endif
    `,
    );
  };
  material.customProgramCacheKey = () => 'solid' + cold;
  return material;
}
