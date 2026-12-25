// The clouds lay broad shade on the open land, and it wanders with them. Far off the ground and the woods paint that
// themselves (strokes.js, cards.js). Here it is close by, over everything alike that stands in the air of the land:
// grass, trees, houses, beasts and people. It goes over into the other where that begins. The heart has none.
import * as T from '../lib/three.module.min.js';
import { bounds } from '../realm.js';

// How far the clouds have come, east and south, and how dark their shade is. One list for all materials: three.js gives
// each a copy of a vector, but not of a list.
const drift = { cloudDrift: { value: new Float32Array(3) } },
  middle = [(bounds.left + bounds.right) / 2, (bounds.top + bounds.bottom) / 2],
  half = [(bounds.right - bounds.left) / 2, (bounds.bottom - bounds.top) / 2],
  vec2 = ([x, z]) => `vec2(${x.toFixed(1)},${z.toFixed(1)})`;
let laid = false;
// Has to be called before the first material of the land is made.
function lay() {
  if (laid) return;
  laid = true;
  T.ShaderChunk.fog_pars_fragment += `
    #ifdef USE_FOG
      uniform vec3 cloudDrift;
    #endif
  `;
  T.ShaderChunk.fog_fragment = `
    #if defined(USE_FOG) && (defined(STANDARD) || defined(LAMBERT) || defined(PHONG))
      if(cloudDrift.z>.01&&hazeSet.x>.5){
        float cloudFar=length(vViewPosition);
        if(cloudFar<620.){
          vec2 under=cameraPosition.xz-(vec4(vViewPosition,0.)*viewMatrix).xz;
          vec2 out_=max(abs(under-${vec2(middle)})-${vec2(half)},vec2(0.));
          vec2 q=(under+cloudDrift.xy)*.0215;
          q+=vec2(sin(q.y*1.7+1.)+.35*sin(q.y*4.3),sin(q.x*1.3+4.)+.35*sin(q.x*3.7+1.))*.55;
          float cover=sin(q.x+.4*q.y)+sin(q.y*1.21-.5*q.x+2.)+.3*sin(q.x*2.9)*sin(q.y*2.6);
          gl_FragColor.rgb*=mix(vec3(1.),vec3(.46,.56,.76),cloudDrift.z*smoothstep(.45,.95,cover)
            *(1.-smoothstep(140.,620.,cloudFar))*smoothstep(20.,150.,length(out_)));
        }
      }
    #endif
    ${T.ShaderChunk.fog_fragment}
  `;
  Object.assign(T.UniformsLib.fog, drift);
  for (const { uniforms } of Object.values(T.ShaderLib)) if (uniforms?.fogColor) Object.assign(uniforms, drift);
}

// Answers what moves it on: the seconds that have gone by, and how strong the sun is that they hide, 0 to 1.
export function cloudShade() {
  lay();
  return (time, sun) => drift.cloudDrift.value.set([time * -3.1, time * -1.3, sun]);
}
