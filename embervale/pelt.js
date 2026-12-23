import * as T from './lib/three.module.min.js';
import { painters, size } from './hidepaint.js';
import { random } from './realm.js';
import { clock } from './monsterpaint.js';
import { localColour } from './wardrobe.js';

// Hand painted surfaces for living things. Every tile is one layer of a texture array, so a whole animal
// draws with a single material and still mixes fur, horn, scales, leather and gilded steel.
export const pelt = {
  fur: 0,
  scales: 1,
  hide: 2,
  chitin: 3,
  hair: 4,
  feather: 5,
  membrane: 6,
  horn: 7,
  leather: 8,
  gilt: 9,
  armour: 10,
  cloth: 11,
  ice: 12,
  plume: 13,
  sleek: 14,
  coat: 15,
  groomed: 16,
  rosette: 17,
  mane: 18,
  shell: 19,
  stone: 20,
  crust: 21,
  frost: 29,
  glow: 30,
  plain: 31,
};
const layers = 22;
// Roughness of each layer.
const gloss = [
  0.92, 0.5, 0.78, 0.34, 0.72, 0.8, 0.7, 0.46, 0.66, 0.3, 0.34, 0.84, 0.22, 0.85, 0.6, 0.94, 0.8, 0.94, 0.88, 0.5,
  0.86, 0.9,
];

const coloured = new Set([pelt.gilt, pelt.armour, pelt.rosette]);

// Paint each tile and keep its brightness in alpha, where it polishes the raised parts. Grey tiles are
// balanced around one mid value so that a dye keeps its own lightness whichever tile carries it.
let sheet, pending;
// Hand back one job for each tile, so that a loading screen or a quiet moment can take them a few at a time.
export function peltWork() {
  if (sheet) return [];
  if (pending) return pending;
  const names = Object.keys(painters),
    data = new Uint8Array(size * size * 4 * names.length);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  const paintTile = (name, layer) => {
    c.clearRect(0, 0, size, size);
    const relief = painters[name](c, random(layer * 97 + 11));
    const { data: rgb } = c.getImageData(0, 0, size, size);
    relief?.();
    const cut = relief && c.getImageData(0, 0, size, size).data;
    let sum = 0;
    for (let i = 0; i < rgb.length; i += 4) sum += (rgb[i] / 255) ** 2.2;
    const level = coloured.has(layer) ? 1 : (0.4 / (sum / (size * size))) ** (1 / 2.2);
    for (let i = 0; i < rgb.length; i += 4) {
      const value = rgb[i] * 0.3 + rgb[i + 1] * 0.59 + rgb[i + 2] * 0.11;
      for (let k = 0; k < 3; k++) rgb[i + k] = Math.min(255, rgb[i + k] * level);
      rgb[i + 3] = cut ? cut[i] : value;
    }
    data.set(rgb, layer * size * size * 4);
  };
  let left = names.length;
  pending = names.map((name, layer) => {
    let done = false;
    return () => {
      if (done) return;
      done = true;
      paintTile(name, layer);
      if (--left === 0) sheet = bind(data, names.length);
    };
  });
  return pending;
}
function bind(data, count) {
  const map = new T.DataArrayTexture(data, size, size, count);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

const list = (values) => 'float[' + layers + '](' + values.map((v) => v.toFixed(3)).join() + ')';
const vertexHead = `
  attribute vec3 paintUV;
  varying vec3 dab;
  varying vec3 restAt;
  varying vec3 restNormal;
  #ifdef GROOMED
  attribute float tone;
  attribute vec4 spots;
  varying float dyeAt;
  varying vec4 spotAt;
  #endif
`;
const fragmentHead = `
  precision highp sampler2DArray;
  uniform sampler2DArray hides;
  uniform vec3 coatTint;
  uniform float haunt,clock;
  varying vec3 dab;
  varying vec3 restAt;
  varying vec3 restNormal;
  const float glossOf[${layers}]=${list(gloss)};
  // Sample along the lie of the coat. Flow runs backwards and down the flanks, and straight down the chest.
  vec4 flowing(float layer,vec2 lie){
    vec3 w=pow(abs(normalize(restNormal)),vec3(5.));
    w/=w.x+w.y+w.z;
    vec3 p=restAt*lie.x;
    float a=sin(lie.y),b=cos(lie.y);
    vec2 flank=vec2(-p.z*b+p.y*a,-p.z*a-p.y*b);
    return texture(hides,vec3(flank,layer))*w.x
      +texture(hides,vec3(p.x+.37,-p.z,layer))*w.y
      +texture(hides,vec3(p.x+.37,-p.y,layer))*w.z;
  }
  #ifdef GROOMED
  // Beasts carry four dyes, pale to dark, and each point of the skin asks for a place between them. One step past
  // the dark lies the pale again, for a white leg under a dark knee.
  uniform vec3 pigment[4];
  varying float dyeAt;
  varying vec4 spotAt;
  #ifdef CREASES
  uniform vec4 creases[2*CREASES];
  #endif
  vec3 dyed4(float t,float edge){
    t=clamp(t,0.,dyeAt>3.01?3.999:2.999);
    float i=floor(t);
    int next=i>2.5?0:int(i)+1;
    edge=max(edge,min(.5,fwidth(t)*.7));
    return mix(pigment[int(i)],pigment[next],smoothstep(.5-edge,.5+edge,t-i));
  }
  // Hair lies back along the body and straight down the legs. way.y says which, and the clumps settle the border.
  vec4 combed(float layer,vec2 way){
    vec3 w=pow(abs(normalize(restNormal)),vec3(4.));
    w/=w.x+w.y+w.z;
    vec3 p=restAt*way.x;
    vec4 a=texture(
      hides, vec3(p.y*.9-p.z*.44,-p.z*.9-p.y*.44,layer)
    ),b=texture(hides,vec3(p.z+.41,-p.y,layer));
    vec4 flank=mix(a,b,smoothstep(.36,.64,way.y+(b.a-a.a)*.35));
    return flank*w.x+texture(hides,vec3(p.x+.37,-p.z,layer))*w.y+texture(hides,vec3(p.x+.37,-p.y,layer))*w.z;
  }
  // Markings lie over the dyes. spotAt says how strong the rosettes are here, how strong the solid spots are
  // (below nothing they are pale ones), and where to look on the sheet. The fur frays their edges.
  vec3 marked(float t,float edge,float fray){
    vec4 sheet=texture(hides,vec3(spotAt.zw,${pelt.rosette}.));
    float ring=smoothstep(.3,.55,sheet.r*spotAt.x+fray*spotAt.x),solid=abs(spotAt.y);
    solid=smoothstep(.3,.55,sheet.b*solid+fray*solid)*min(1.,solid);
    vec3 coat=dyed4(t+.75*sheet.g*spotAt.x,edge);
    return mix(coat,spotAt.y<0.?pigment[0]:mix(pigment[3],coat,.12),max(ring,solid));
  }
  #endif
`;
const colouring = `
  #include <color_fragment>
  float code=floor(dab.z+.5);
  float dyed=step(64.,code);
  code-=64.*dyed;
  float flows=step(32.,code);
  code-=32.*flows;
  int layer=int(code);
  float polish=0.,ember=0.;
  vec4 daub=vec4(0.);
  if(layer<${layers}){
    #ifdef GROOMED
    daub=flows>.5?combed(code,dab.xy):texture(hides,vec3(dab.xy,code));
    polish=dyed>.5?.5:daub.a;
    // Long fur parts in points; a groomed coat melts from one dye into the next.
    float melt=layer==${pelt.groomed}?1.:0.;
    if(layer==${pelt.crust}) diffuseColor.rgb*=mix(pigment[3],pigment[2],smoothstep(.1,.62,daub.r));
    else if(dyed>.5) diffuseColor.rgb*=marked(dyeAt+(.5-daub.a)*mix(.95,.55,melt),mix(.13,.5,melt),(.5-daub.a)*.5);
    #else
    daub=flows>.5?flowing(code,dab.xy):texture(hides,vec3(dab.xy,code));
    polish=daub.a;
    #endif
    diffuseColor.rgb*=layer==${pelt.crust}?.55+daub.rgb*.9:daub.rgb*2.05;
  }
  if(layer==30) ember=1.;
  #ifdef GROOMED
  if(layer==${pelt.crust}){
    // Cooled lava. The tile keeps in alpha how near a seam is, and the dye says how hot it is here: the hotter,
    // the wider the seams stand open, from a red thread to a white-hot gap.
    float heat=1.-clamp(dyeAt/3.,0.,1.),wide=.03+.75*heat,near=daub.a;
    float open=clamp((near-1.+wide)/wide,0.,1.)*smoothstep(.02,.2,heat);
    float pulse=.86+.14*sin(clock*2.3+restAt.z*5.+restAt.y*3.);
    vec3 fire=mix(pigment[1]*pigment[1],pigment[1],smoothstep(.05,.5,open));
    fire=mix(fire,pigment[0],smoothstep(.45,.95,open));
    float glow=smoothstep(.0,.3,open);
    vec3 warmth=pigment[1]*pigment[1]*heat*.5*smoothstep(1.-wide*2.4,1.,near);
    diffuseColor.rgb=mix(diffuseColor.rgb+warmth*.7,fire*pulse,glow);
    ember=glow;
  }
  if(layer==${pelt.frost}){
    // Bare skin with rime in it. The painter's lines run round the muscles: dark in the fold, shaded under it and
    // light above. Scars are pale, and stand on one side only.
    float fold=0.,under=0.,over=0.,scar=0.,lips=0.;
    #ifdef CREASES
    for(int i=0;i<CREASES;i++){
      vec4 a=creases[2*i],b=creases[2*i+1];
      vec3 along=b.xyz-a.xyz,off=vec3(a.w>0.?abs(restAt.x):restAt.x,restAt.yz)-a.xyz;
      float t=clamp(dot(off,along)/dot(along,along),0.,1.),wide=mix(abs(a.w),abs(b.w),t)+.002;
      off-=along*t;
      float far=length(off),core=smoothstep(wide,wide*.3,far),soft=smoothstep(wide*4.+.05,0.,far);
      if(a.w<0.){scar=max(scar,core);lips=max(lips,smoothstep(wide*2.4,wide,far));continue;}
      fold=max(fold,core);
      float side=.5+.5*off.y/max(far,.001);
      under=max(under,soft*(1.-side));
      over=max(over,soft*side);
    }
    #endif
    vec4 grain=combed(${pelt.stone}.,dab.xy*1.3),split=combed(${pelt.crust}.,dab.xy*2.2);
    float cold=spotAt.x,way=dyeAt+(.5-grain.a)*.45+.55*fold+.85*under-.7*over*(1.-fold)+.8*lips*(1.-scar);
    diffuseColor.rgb*=dyed4(min(way,2.95),.42)*mix(vec3(1.),grain.rgb*2.05,.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,pigment[0]*vec3(1.,.8,.86),scar*.8);
    // Frost cracks: a pale thread with a blue lip on either side.
    float open=.05+.3*cold,has=smoothstep(.05,.4,cold);
    float ice=smoothstep(1.-open,1.-open*.45,split.a)*has;
    float lip=smoothstep(1.-open*2.4,1.-open,split.a)*has*(1.-ice);
    diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.4*lip),vec3(.66,.92,1.),ice*.9);
    polish=ice;
  }
  #endif
  diffuseColor.rgb*=mix(vec3(1.),coatTint,dyed);
  // Painted-in light: cool undersides, warm backs, and a little ground shadow in the legs.
  float lift=normalize(restNormal).y;
  #ifdef GROOMED
  vec3 baked=mix(vec3(.62,.64,.74),vec3(1.2,1.15,1.05),smoothstep(-.95,.8,lift));
  baked*=mix(.86,1.,smoothstep(-.1,.7,restAt.y));
  #else
  vec3 baked=mix(vec3(.6,.6,.8),vec3(1.26,1.16,1.),smoothstep(-.95,.7,lift));
  baked*=mix(.72,1.,smoothstep(-.1,.75,restAt.y));
  #endif
  diffuseColor.rgb*=mix(baked,vec3(1.),ember);
`;
// A saturated bounce in the shadows and a two-tone rim, warm towards the sun and blue away from it.
const finishing = `
  vec3 toEye=normalize(vViewPosition);
  float grazing=pow(1.-clamp(dot(toEye,normal),0.,1.),2.6);
  float close=1.-smoothstep(24.,48.,length(vViewPosition));
  vec3 rim=vec3(.1,.17,.42);
  #if NUM_DIR_LIGHTS > 0
    float facing=dot(normal,directionalLights[0].direction);
    float shaded=1.-smoothstep(-.5,.5,facing);
    outgoingLight+=diffuseColor.rgb*vec3(.36,.31,.36)*shaded*(1.-ember);
    rim=mix(rim,directionalLights[0].color*vec3(.15,.11,.07),smoothstep(-.3,.6,facing));
  #endif
  ${localColour('.34')}
  // The sky catches every upper edge, so a dark back still parts from dark ground.
  vec3 upward=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  float crown=smoothstep(.05,.85,dot(normal,upward));
  rim=mix(rim,vec3(.72,.48,.24),crown*.85);
  #ifdef GROOMED
  // Fur is matt. Keep only a breath of the rim, or every beast looks cast in wax.
  outgoingLight+=(vec3(.018,.016,.014)+rim*.03+diffuseColor.rgb*.34)*grazing*close*(1.-ember);
  #else
  outgoingLight+=(rim+diffuseColor.rgb*.45)*grazing*close*(1.-ember);
  #endif
  outgoingLight=mix(outgoingLight,diffuseColor.rgb*1.35,ember);
  float veil=haunt*(1.-ember);
  #ifdef GROOMED
  outgoingLight+=veil*(diffuseColor.rgb*.3+vec3(.08,.5,.8)*(.02+.6*grazing));
  #else
  outgoingLight+=veil*(diffuseColor.rgb*.42+vec3(.1,.62,.9)*(.06+1.1*grazing));
  #endif
  #include <opaque_fragment>
`;
const materials = new Map();
// `dyes` lists four colours from pale to dark for a beast whose skin was carved by anatomy.js. `creases` are the
// lines a painter would draw on bare skin, two vectors for each: where it starts and how wide, and where it ends.
export function peltMaterial(tint = 0xffffff, spirit = false, dyes = null, creases = null) {
  const key = [tint, spirit, dyes, creases?.name].join();
  if (materials.has(key)) return materials.get(key);
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.8,
    metalness: 0,
  });
  // A dye changes the hue of the coat. Keep most of its lightness, or dark dyes would bury the painted detail.
  const dye = new T.Color(tint);
  if (tint !== 0xffffff)
    dye.multiplyScalar(1.2 / Math.max(0.35, dye.r, dye.g, dye.b)).lerp(new T.Color(0xffffff), 0.25);
  if (dyes) material.defines.GROOMED = '';
  if (creases) material.defines.CREASES = creases.list.length / 2;
  material.onBeforeCompile = (shader) => {
    for (const job of peltWork()) job();
    if (dyes) shader.uniforms.pigment = { value: dyes.map((c) => new T.Color(c)) };
    if (creases) shader.uniforms.creases = { value: creases.list };
    shader.uniforms.hides = { value: sheet };
    shader.uniforms.clock = clock;
    shader.uniforms.coatTint = { value: dye };
    shader.uniforms.haunt = { value: Number(spirit) };
    shader.vertexShader =
      vertexHead +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ndab=paintUV;restAt=position;restNormal=normal;\n' +
          '#ifdef GROOMED\ndyeAt=tone;spotAt=spots;\n#endif',
      );
    shader.fragmentShader =
      fragmentHead +
      shader.fragmentShader
        .replace('#include <color_fragment>', colouring)
        // Both faces of a card of fur are lit like the skin it grows from.
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\n#ifdef GROOMED\nnormal=normalize(vNormal);\n#endif',
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>\nif(layer<${layers}) roughnessFactor=clamp(glossOf[layer]+.5*(.55-polish),.16,1.);`,
        )
        .replace(
          '#include <metalnessmap_fragment>',
          `#include <metalnessmap_fragment>\nif(layer==${pelt.gilt}||layer==${pelt.armour}) metalnessFactor=.14;`,
        )
        .replace('#include <opaque_fragment>', finishing);
  };
  // The viewport disposes of its materials when it closes. The sheet's copy on the graphics card goes with them.
  material.addEventListener('dispose', () => sheet?.dispose());
  materials.set(key, material);
  return material;
}
