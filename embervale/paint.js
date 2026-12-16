import * as T from './lib/three.module.min.js';

// The nine swatches share one sampler and one material across every instanced prop.
export function texture(id) {
  const t = new T.Texture(document.getElementById(id));
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
export const surface = {
  road: 0,
  grass: 1,
  wall: 2,
  wood: 3,
  roof: 4,
  plaster: 5,
  armor: 6,
  crest: 7,
  leaves: 8,
};
const swatches = new Map([
  [0x553527, 3],
  [0x553a29, 3],
  [0x543826, 3],
  [0x795336, 3],
  [0xb38557, 3],
  [0x59332a, 3],
  [0x897e77, 2],
  [0x858084, 2],
  [0x9b9590, 2],
  [0x8b8588, 2],
  [0x88847b, 2],
  [0x737689, 2],
  [0xeac187, 5],
  [0x294a72, 4],
  [0x326190, 4],
  [0x814630, 4],
  [0x285464, 4],
  [0x53262d, 4],
  [0x584787, 4],
  [0x35638c, 4],
]);
export const swatch = (c) => swatches.get(c) ?? -1;
const atlasGLSL = `
 uniform sampler2D pigment;
 vec3 paint(float index,vec2 uv) {
   vec2 cell=vec2(mod(index,3.),2.-floor(index/3.));
   vec3 rgb=texture2D(pigment,(cell+mix(vec2(.016),vec2(.984),uv))/3.).rgb;
   return rgb*rgb;
 }
`;
export function coat(shader, atlas) {
  shader.uniforms.pigment = { value: atlas };
  shader.vertexShader =
    'attribute vec3 paintUV; varying vec3 brush;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
   #include <begin_vertex>
   brush=paintUV;
 `,
    );
  shader.fragmentShader =
    atlasGLSL +
    'varying vec3 brush;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
   #include <color_fragment>
   float tile=floor(brush.z+.5);
   if(tile>=0.){
    vec3 albedo=paint(tile,clamp(brush.xy,0.,1.));
    float value=dot(albedo,vec3(.3,.55,.15));
    vec3 dye=diffuseColor.rgb;
    if(tile==8.) diffuseColor.rgb=dye*(.22+value*3.8);
    else if(tile==7.) diffuseColor.rgb=mix(dye*(.42+value*3.),albedo*1.45,smoothstep(.02,.18,albedo.r-albedo.b));
    else if(tile==6.) diffuseColor.rgb=mix(dye*(.28+value*3.),albedo*1.32,.52);
    else if(tile==4.) diffuseColor.rgb=dye*(.4+value*6.);
    else diffuseColor.rgb=mix(dye*(.45+value*1.85),albedo*.93,.56);
   }
 `,
    );
}
export function soilPaint(shader, atlas) {
  shader.uniforms.pigment = { value: atlas };
  shader.vertexShader =
    'attribute float pathWeight; varying vec3 pathUV;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
  #include <begin_vertex>
  pathUV=vec3(position.xz,pathWeight);
 `,
    );
  shader.fragmentShader =
    atlasGLSL +
    'varying vec3 pathUV;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
  #include <color_fragment>
  vec2 coord=pathUV.xy;
  vec2 st=coord+vec2(.18*sin(coord.y*1.6),.16*sin(coord.x*1.51));
  vec3 road=paint(0.,abs(fract(st/10.)*2.-1.));
  vec3 grass=paint(1.,abs(fract(st/8.)*2.-1.));
  float trail=smoothstep(.14,.94,pathUV.z+(grass.g-.2)*.42);
  vec3 grassColor=diffuseColor.rgb*(.44+grass.g*2.82);
  diffuseColor.rgb=mix(grassColor,road*.86+diffuseColor.rgb*.25,trail);
 `,
    );
}
