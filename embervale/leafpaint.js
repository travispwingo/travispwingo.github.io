// How painted leaves meet the light: the materials of the crowns and of everything that grows on the ground.
import * as T from './lib/three.module.min.js';
import { air } from './climate.js';
import { compact, foliageSheet, sheetSize } from './foliage.js';

// How far each layer of the woods is drawn, in metres. Between `soft` and `near` the trees beside the hero
// dissolve into the light version of themselves, which goes on to `far`.
export const reach = { soft: 36, near: 45, far: 168, cover: 50 };

const softNormal = `
  vec3 normal=normalize(vNormal);
  vec3 nonPerturbedNormal=normal;
`;
// Coverage for the multisampled edge. Close up, the soft rim of a leaf spans many pixels and is tightened
// to about one. Far away the mip already holds the share of the pixel that is leaf, so it passes almost
// unchanged.
const keepLeaves = (clearing) => `
  vec4 leafPaint=texture2D(map,vMapUv);
  diffuseColor*=leafPaint;
  vec2 texels=vec2(${sheetSize.join('.,')}.);
  vec2 leafX=dFdx(vMapUv)*texels,leafY=dFdy(vMapUv)*texels;
  float footprint=sqrt(max(dot(leafX,leafX),dot(leafY,leafY)));
  // Cards seen along their own plane smear into streaks. Let them go.
  vec3 cardFace=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
  float facing=abs(dot(cardFace,normalize(vViewPosition)));
  float kept=smoothstep(.05,.24,facing);
  diffuseColor.a=clamp((leafPaint.a*kept-.5)/clamp(footprint*.9,.12,.8)+.5,0.,1.);
  ${clearing}
  if(present<.999){
    float grain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    diffuseColor.a*=smoothstep(grain-.18,grain+.18,present*1.36-.18);
  }
  if(diffuseColor.a<${compact ? '.5' : '.06'}) discard;
`;
// Whatever hangs between the lens and the hero, or right before the lens, thins out leaf by leaf, snow and
// shaded leaves first, until he and whoever faces him stand in a clear gap.
const clearing = `
  vec3 at=-vViewPosition;
  float deep=-at.z,part=clamp(deep/sight,.05,1.);
  float open=1.-smoothstep(2.4,5.2,length(at));
  if(deep<sight+2.){
    vec2 off=(at.xy/deep*sight+vec2(0.,.55))/(vec2(2.3,1.9)*(1.9-.9*part));
    open=max(open,(1.-smoothstep(.62,1.25,length(off)))*(1.-smoothstep(sight+.6,sight+2.,deep)));
  }
  if(open>.001){
    float pale=textureLod(map,vMapUv,3.).g;
    float hold=1.-min(1.,1.15*sqrt(pale))+.9*smoothstep(.34,.56,pale);
    diffuseColor.a*=smoothstep(hold-.1,hold+.1,1.12-1.4*open);
  }
`;
function sprayMaterial(clock, vertex, sight, underglow) {
  const material = new T.MeshLambertMaterial({
    vertexColors: true,
    map: foliageSheet(),
    // The cut is only for the shadow map. In the picture, coverage does the work.
    alphaTest: 0.42,
    alphaToCoverage: true,
    side: T.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { time: clock, wet: air.wet }, sight && { sight });
    shader.vertexShader =
      'uniform float time; attribute vec4 flex; attribute vec3 pivot; varying float ember,present;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      ember=flex.y;
      present=1.;
      vec3 root=vec3(0.);
      #ifdef USE_INSTANCING
        root=instanceMatrix[3].xyz;
      #endif
      #ifdef USE_INSTANCING_COLOR
        // Turf drinks the colour of its soil. Petals only darken with it.
        float lit=min(1.,.35+1.9*dot(instanceColor,vec3(.33)));
        vColor.rgb=color*mix(vec3(lit),instanceColor,flex.z);
      #endif
      // A slow gust crosses the land while each leaf shivers on its own.
      float gust=sin(time*.9+root.x*.13+root.z*.09)+.5*sin(time*1.7+root.z*.21);
      float shiver=sin(time*2.6+dot(position,vec3(1.9,2.3,2.7))+root.x);
      ${vertex}
    `,
      );
    shader.fragmentShader =
      'varying float ember,present; uniform float wet,sight;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          keepLeaves(sight ? clearing : '') + 'diffuseColor.rgb*=1.-.2*wet;',
        )
        .replace('#include <alphatest_fragment>', '')
        .replace('#include <normal_fragment_begin>', softNormal)
        .replace(
          '#include <emissivemap_fragment>',
          `
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*ember*2.2;
        #if NUM_DIR_LIGHTS > 0
          vec3 key=directionalLights[0].direction,backlight=directionalLights[0].color*vec3(1.1,.95,.6);
          // Sun shining through the leaves towards the camera.
          float through=pow(max(0.,dot(normalize(vViewPosition),-key)),2.);
          // A crown lit from above glows on its lower side too, because leaves are thin.
          float under=.5-.5*dot(normal,key);
          totalEmissiveRadiance+=diffuseColor.rgb*backlight*(.03+.34*through+${underglow}*under);
        #endif
      `,
        );
  };
  return material;
}
// Tree crowns. Sprays that press against the lens fold up one by one.
export function leafMaterial(clock, sight) {
  return sprayMaterial(
    clock,
    `
      float away=distance(cameraPosition,root);
      if(flex.w>2.5) present=smoothstep(${reach.soft}.,${reach.soft + 5}.,away);
      else if(flex.w>1.5) present=1.-smoothstep(${reach.near - 6}.,${reach.near}.,away);
      vec4 middle=vec4(pivot,1.);
      #ifdef USE_INSTANCING
        middle=instanceMatrix*middle;
      #endif
      middle=modelViewMatrix*middle;
      transformed=mix(transformed,pivot,1.-smoothstep(2.6,3.6,length(middle.xyz)));
      transformed+=flex.x*vec3(.06*gust+.022*shiver,.016*shiver,.035*gust);
    `,
    sight,
    '.13',
  );
}
// Turf, ferns and flowers. Plants sink into the ground at the limit of their range instead of popping, and
// bow out of the way of a camera that skims the meadow.
export function coverMaterial(clock) {
  return sprayMaterial(
    clock,
    `
      vec4 middle=vec4(pivot,1.);
      #ifdef USE_INSTANCING
        middle=instanceMatrix*middle;
      #endif
      float lens=1.-smoothstep(1.4,3.2,length((modelViewMatrix*middle).xyz));
      transformed=mix(transformed,vec3(pivot.x,0.,pivot.z),lens);
      float away=distance(cameraPosition,root);
      transformed*=1.-smoothstep(${(reach.cover * 0.66).toFixed(1)},${reach.cover.toFixed(1)},away);
      transformed.xz+=flex.x*vec2(.085*gust+.03*shiver,.05*gust);
    `,
    null,
    '.02',
  );
}
