import * as T from './lib/three.module.min.js';
import { count, paintWorkshop, shrunk, surface } from './workshop.js';
import { asideHead, asideSeen, asideWood, letGo, thinning, wearAside } from './aside.js';
import { compact } from './foliage.js';
import { canvasOf } from './gallery.js';
import { air } from './climate.js';
import { once } from './steps.js';
export { surface };

// Three keys uploads by Source + sampler settings. Share the immutable pixel
// sources across terrain and actors, while giving each its own disposal handles.
const channels = new WeakMap();
function layers(pixels, anisotropy) {
  const size = Math.sqrt(pixels.length / 4 / count),
    map = new T.DataArrayTexture(pixels, size, size, count);
  map.format = T.RGBAFormat;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = anisotropy;
  map.needsUpdate = true;
  return map;
}
const templates = once(function* () {
  let { pigment, packed } = yield* paintWorkshop();
  // A small screen shows no more than 256 points of a painting. That is less than half the weight, here and on
  // the card, and the open land takes the same sheets instead of smaller ones of its own.
  if (compact) {
    pigment = yield* shrunk(pigment);
    packed = yield* shrunk(packed);
  }
  return { diffuse: layers(pigment, 8), relief: layers(packed, 2) };
});
export const materialWork = templates.steps;
export function texture(id) {
  if (id !== 'materials') throw new Error('Unknown texture atlas ' + id);
  const { diffuse: colours, relief: slopes } = templates.now(),
    diffuse = colours.clone(),
    relief = slopes.clone();
  relief.name = 'Embervale relief';
  channels.set(diffuse, relief);
  diffuse.addEventListener('dispose', () => relief.dispose());
  return diffuse;
}

// One colour texture cut from a painting (canvasOf in gallery.js says how).
export function painted(name, rect, { width, height, repeat = false } = {}) {
  const map = new T.CanvasTexture(canvasOf(name, rect, width, height));
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  if (repeat) map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

const swatches = new Map([
  [0xefad40, surface.gold],
  [0xf6b342, surface.gold],
  [0xf3b588, surface.skin],
  [0xffc396, surface.skin],
  [0x82b35a, surface.skin],
  [0xda8e62, surface.skin],
  [0x573329, surface.hair],
  [0xe8b45f, surface.hair],
  [0x211830, surface.hair],
  [0xd05a20, surface.hair],
  [0x553527, surface.wood],
  [0x553a29, surface.bark],
  [0x543826, surface.wood],
  [0x795336, surface.wood],
  [0xb38557, surface.wood],
  [0x59332a, surface.leather],
  [0x897e77, surface.wall],
  [0x858084, surface.wall],
  [0x9b9590, surface.wall],
  [0x8b8588, surface.wall],
  [0x88847b, surface.rock],
  [0x737689, surface.wall],
  [0xeac187, surface.plaster],
  [0x294a72, surface.roof],
  [0x326190, surface.roof],
  [0x814630, surface.thatch],
  [0x285464, surface.roof],
  [0x53262d, surface.roof],
  [0x584787, surface.roof],
  [0x35638c, surface.roof],
]);
export const swatch = (c) => swatches.get(c) ?? -1;

// Each surface is one layer of a repeating texture array. Faces that run past a single tile mirror it, and
// the small inset keeps the filter from pulling in the opposite hem of a banner or a breastplate.
const atlasGLSL = `
  precision highp sampler2DArray;
  uniform sampler2DArray pigment;
  uniform sampler2DArray reliefMap;
  vec2 swatchUV(vec2 uv) {
    return mix(vec2(.006),vec2(.994),abs(mod(uv+1.,2.)-1.));
  }
  vec3 paint(float tile,vec2 uv) {
    vec3 rgb=texture(pigment,vec3(uv,tile)).rgb;
    return rgb*rgb;
  }
`;

// The meshes are batched and may have mirrored UVs. Reconstruct the tangent
// directions from screen derivatives so a carved ridge follows the surface.
const slopes = `
  #include <normal_fragment_maps>
  vec3 eyeDx=dFdx(-vViewPosition),eyeDy=dFdy(-vViewPosition);
  vec2 texDx=dFdx(grainUV),texDy=dFdy(grainUV);
  vec3 across=cross(eyeDy,normal),along=cross(normal,eyeDx);
  vec3 fibersU=across*texDx.x+along*texDy.x;
  vec3 fibersV=across*texDx.y+along*texDy.y;
  float norm2=max(dot(fibersU,fibersU),dot(fibersV,fibersV));
  vec2 slope=(detailMap.rg-vec2(128./255.))*1.22;
  normal=normalize(normal+(fibersU*slope.x+fibersV*slope.y)*inversesqrt(max(norm2,1.e-12)));
`;

const edgeLight = `
  #include <emissivemap_fragment>
  float fresnelTerm=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);
  vec3 rimTint=vec3(.048,.074,.131);
  #if NUM_DIR_LIGHTS > 0
    vec3 keyTint=directionalLights[0].color;
    float facingKey=smoothstep(-.36,.8,dot(normal,directionalLights[0].direction));
    rimTint+=keyTint*vec3(.09,.081,.07)*facingKey;
  #endif
  totalEmissiveRadiance+=rimTint*fresnelTerm*(1.-smoothstep(16.,36.,length(vViewPosition)));
`;

// Stylised bounce from below and a soft wrapped key keep faces readable in
// shade. Metal catches separate warm and sky-colored bands as the camera moves.
const actorFinish = `
  vec3 towardEye=normalize(vViewPosition);
  float distanceFade=1.-smoothstep(19.,39.,length(vViewPosition));
  // A soft reflected skylight preserves local dyes on backlit silhouettes.
  #if NUM_DIR_LIGHTS > 0
    float wrap=1.-smoothstep(-.55,.52,dot(normal,directionalLights[0].direction));
    float bounceStrength=.11+.067*min(directionalLights[0].color.r,3.5);
    outgoingLight+=distanceFade*wrap*bounceStrength*diffuseColor.rgb*vec3(1.,.91,.73);
  #endif
  bool complexion=tile==19.||tile==30.;
  bool fibers=tile==16.||tile==17.;
  if(complexion||fibers){
    vec3 baseDye=diffuseColor.rgb;
    vec3 bounce=baseDye*vec3(.158,.104,.08);
    float acrossLight=.45;
    #if NUM_DIR_LIGHTS > 0
      acrossLight=.5+.5*dot(normal,directionalLights[0].direction);
    #endif
    float warmth=1.-smoothstep(.13,.83,acrossLight);
    if(complexion){
      // A small red-gold scattering lobe at the light terminator, tinted by
      // the skin itself so that non-human complexions retain their hue.
      vec3 scattering=sqrt(max(baseDye,vec3(0.)))*vec3(.112,.042,.018);
      bounce+=scattering*(.36+.72*warmth+.65*fresnelTerm);
    }else{
      bounce+=sqrt(max(baseDye,vec3(0.)))*vec3(.148,.112,.081)*(.25+fresnelTerm);
    }
    outgoingLight+=bounce*distanceFade;
  }
  if(tile==6. || goldLeaf>.02) {
    vec3 reflectionDir=reflect(-towardEye,normal);
    float strip=dot(reflectionDir,vec3(-.338,.881,.327));
    float arc=1.-smoothstep(.018,.32,abs(strip-.341));
    float thin=1.-smoothstep(.008,.103,abs(strip+.223));
    float polish=1.-detailMap.b;
    vec3 shine=mix(vec3(.31,.367,.504),vec3(.69,.432,.12),goldLeaf);
    float spec=polish*(.05+arc*.31+thin*.19+fresnelTerm*.61);
    outgoingLight+=shine*spec*distanceFade*(tile==6.?1.:goldLeaf);
  }
`;

function finish(shader, atlas, colors, actor = false) {
  shader.uniforms.pigment = { value: atlas };
  shader.uniforms.reliefMap = { value: channels.get(atlas) };
  shader.fragmentShader =
    atlasGLSL +
    shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + colors)
      .replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(detailMap.b,.23,1.);
    `,
      )
      .replace('#include <normal_fragment_maps>', slopes)
      .replace(
        '#include <aomap_fragment>',
        `
      #include <aomap_fragment>
      reflectedLight.indirectDiffuse *= detailMap.a;
    `,
      );
  if (actor)
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <metalnessmap_fragment>',
        `
        #include <metalnessmap_fragment>
        metalnessFactor = tile==6. ? .19 : .018;
        metalnessFactor=mix(metalnessFactor,.31,goldLeaf);
      `,
      )
      .replace('#include <emissivemap_fragment>', edgeLight)
      .replace(
        '#include <opaque_fragment>',
        `
        ${actorFinish}
        #include <opaque_fragment>
      `,
      );
}

// The towns sit on a 180 m grid. This matches regionWeight in atmosphere.js, so moss, snow and scorched
// earth change across a border together with the colour of the soil.
const regionGLSL = `
  float region(vec2 at,vec2 town){
    vec2 d=abs(clamp(at,vec2(0.,-180.),vec2(360.,0.))-town);
    vec2 w=1.-smoothstep(vec2(74.),vec2(106.),d);
    return w.x*w.y;
  }
`;
// Whatever settles on stone, bark and shingles in each zone: moss, golden lichen, fen slime, ash or snow.
const settling = `
  growth=vec4(0.);
  scorch=0.;
  // Loose props are judged by where they stand, whole buildings by each of their stones.
  #ifdef USE_INSTANCING
    vec2 at=instanceMatrix[3].xz;
  #else
    vec2 at=(modelMatrix*vec4(position,1.)).xz;
  #endif
  growth+=region(at,vec2(0.,0.))*vec4(.115,.215,.022,.8);
  growth+=region(at,vec2(180.,0.))*vec4(.27,.19,.02,.66);
  growth+=region(at,vec2(360.,0.))*vec4(.035,.2,.09,1.);
  scorch=region(at,vec2(360.,-180.));
  growth+=scorch*vec4(.05,.034,.038,.6);
  growth+=region(at,vec2(180.,-180.))*vec4(.15,.06,.34,.62);
  growth+=region(at,vec2(0.,-180.))*vec4(.63,.765,.965,1.4);
  // Dungeons lie far to the east and stay dry.
  growth*=step(at.x,700.);
  scorch*=step(at.x,700.);
`;

// One snow lies on the ground, on roofs and on every drift.
export const snowGLSL = `
  vec3 snowfall(float grain,float broad){return vec3(.6,.73,.92)*(.78+.5*grain+.24*broad);}
`;
// Cut crystal (40), ice (41) and drifted snow (42), numbered in masonry.js. The whole part of grainUV.x
// numbers the facet, the rest runs across it, and grainUV.y climbs from root to tip.
const cutStone = `
else if(tile==40. || tile==41.) {
  float facet=floor(grainUV.x),over=fract(grainUV.x),climb=clamp(grainUV.y,0.,1.);
  float cut=fract(sin(facet*12.9898+4.1)*43758.5453);
  float icy=tile-40.;
  // Dark and cool at the root, its own colour in the middle, nearly white at the tip. No two facets are
  // alike.
  vec3 pale=mix(dye,vec3(max(dye.r,max(dye.g,dye.b)))*vec3(.96,.98,1.04),.62);
  vec3 deep=mix(dye*dye*vec3(.5,.42,.7),dye*vec3(.12,.3,.46),icy);
  vec3 body=mix(deep,dye*.82,smoothstep(.02,.6,climb+.2*(cut-.5)));
  body=mix(body,pale,smoothstep(.5,1.05,climb+.16*(cut-.5))*.8);
  body*=mix(.42,1.3,cut)*(.62+2.3*value);
  // Old fractures inside the stone show as pale, slanting veils.
  float veil=fract(climb*1.6+(over-.5)*(cut-.5)*1.8+cut*5.);
  float crack=smoothstep(.07,0.,abs(veil-.5)+.16*(value-.14))+.35*smoothstep(.5,.1,veil)*step(veil,.5);
  body=mix(body,pale*1.1,crack*.42*smoothstep(.08,.3,climb));
  // Broken edges catch every light.
  float arris=smoothstep(.075,.012,min(over,1.-over)-.05*(value-.17));
  body=mix(body,pale*1.45,arris*.86*smoothstep(-.05,.22,climb));
  diffuseColor.rgb=body;
  detailMap=vec4(vec2(128./255.),mix(.34,.42,icy),1.);
  // The light sits in the heart of the stone, and comes out where one looks straight into it.
  float heart=pow(clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.),2.);
  inner=body*mix(.42,.16,icy)+dye*heart*mix(.34,.07,icy)*smoothstep(1.,.25,climb)*(.4+cut);
}
else if(tile==42.) {
  diffuseColor.rgb=snowfall(albedo.g,.5);
  float lit=clamp(dot(dye,vec3(.3,.6,.1)),0.,1.3);
  diffuseColor.rgb*=mix(vec3(.34,.46,.72),vec3(1.05,1.03,1.),smoothstep(.1,.95,lit));
  detailMap.b=.92;
}
`;
// Growth collects on upward faces first and creeps down along the painted cracks. Nothing settles on what is
// marked as sheltered in masonry.js.
const growthOn = `
      bool stony=tile==13.||tile==9.;
      if(stony||tile==2.||tile==4.||tile==15.){
        vec3 cushion=paint(12.,grainUV*1.7);
        float reach=skyward+(cushion.g-.2)*1.1+(.2-value)*.5;
        float cover=smoothstep(stony?.3:.62,stony?.68:1.02,reach)*growth.a;
        // Only snow lies thickly enough to hide masonry. On shingles it stays in the cracks: joinery.js
        // lays the quilts of a roof.
        cover=clamp(cover*(stony?1.:max(0.,growth.a-.9)*(tile==4.?.7:2.)),0.,.96);
        float snow=smoothstep(.9,1.3,growth.a);
        vec3 tuft=growth.rgb*mix(.3+cushion.g*4.1,.86+cushion.g*.5,snow);
        diffuseColor.rgb=mix(diffuseColor.rgb,tuft,cover);
        detailMap=mix(detailMap,vec4(vec2(128./255.),.93,1.),cover*.8);
      }
`;

// Posts, awnings and other furniture (marked in masonry.js) step aside where they come between the lens and the
// hero, each as a whole.
export const lookPast = letGo;

export function coat(shader, atlas, actor = false) {
  shader.vertexShader =
    'attribute vec3 paintUV; varying vec3 brush;\n' +
    (actor ? '' : 'varying vec4 growth; varying float skyward,scorch;\n' + asideHead + regionGLSL) +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    brush=paintUV;
    ${actor ? '' : 'skyward=fract(paintUV.z*8.)>.25?-2.:normal.y;' + settling + asideWood}
    #ifdef USE_COLOR
      // Blend cool occlusion into undercuts and warm the upward-facing planes.
      float exposure=clamp(.49+.35*normal.y+.21*(paintUV.y-.5),0.,1.);
      float contact=smoothstep(-.08,.93,position.y);
      vColor.rgb*=mix(vec3(.66,.71,.85),vec3(1.28,1.19,1.08),exposure)
        * mix(${actor ? '.96' : '.78'},1.,contact);
    #endif
  `,
    );
  shader.fragmentShader =
    'varying vec3 brush;\n' +
    snowGLSL +
    (actor ? '' : 'varying vec4 growth; varying float skyward,scorch;\n' + asideSeen) +
    shader.fragmentShader;
  if (!actor) wearAside(shader);
  finish(
    shader,
    atlas,
    `
    vec2 grainUV=brush.xy;
    float tile=floor(brush.z+.5);
    vec4 detailMap=vec4(vec2(128./255.),.79,1.);
    float goldLeaf=0.;
    vec3 inner=vec3(0.);
    if(tile>=0.){
      vec2 cell=swatchUV(grainUV);
      float sheet=tile==30.?19.:tile==42.?11.:tile>=40.?13.:tile;
      if(tile==40.||tile==41.)cell=vec2(fract(grainUV.x)*.3+floor(grainUV.x)*.37,grainUV.y*.8+floor(grainUV.x)*.23);
      vec3 albedo=paint(sheet,cell);
      detailMap=texture(reliefMap,vec3(cell,sheet));
      float value=dot(albedo,vec3(.26,.61,.13));
      vec3 dye=diffuseColor.rgb;
      float gilt=smoothstep(.06,.39,albedo.r-albedo.b);
      if(tile==16.) {
        // Short guard hairs pick up the light more softly than long locks.
        float tips=smoothstep(.31,.64,value);
        diffuseColor.rgb=dye*(.67+1.29*value)+tips*vec3(.028,.015,.009);
        detailMap.rg=mix(vec2(128./255.),detailMap.rg,.54);
      }
      else if(tile==17.) {
        float shine=smoothstep(.17,.54,value);
        diffuseColor.rgb=dye*(.20+2.93*value)+shine*vec3(.115,.079,.044);
      }
      else if(tile==18.) {
        goldLeaf=1.;
        diffuseColor.rgb=albedo*.47+dye*(.81*value+.044);
      }
      else if(tile==19. || tile==30.){
        diffuseColor.rgb=dye*(.796+.63*value)*vec3(1.04,.985,.946);
      }
      ${actor ? '' : cutStone}
      // The coloured stones of a floor have the grain of the rock and nothing of its colour.
      else if(tile==43.) diffuseColor.rgb=dye*(.34+value*2.1);
      else if(tile==8.) diffuseColor.rgb=dye*(.22+value*4.19);
      else if(tile==7. || tile==10. || tile>=20.) {
        vec3 thread=dye*(.19+value*7.85);
        if(tile==7.||tile>=20.)goldLeaf=gilt;
        diffuseColor.rgb=mix(thread,albedo*(tile>=20.?.93:1.29),goldLeaf);
        detailMap.b=mix(detailMap.b,.512,goldLeaf);
      }
      else if(tile==6.) {
        goldLeaf=gilt*.43;
        vec3 steel=dye*clamp(.13+value*1.81,.18,.98);
        vec3 metal=mix(steel,albedo*vec3(.77,.73,.80),.15);
        float bevel=smoothstep(.0,.14,min(grainUV.y,1.-grainUV.y));
        diffuseColor.rgb=mix(metal,albedo*.88,goldLeaf)*mix(.59,1.,bevel);
      }
      else if(tile==4.) diffuseColor.rgb=dye*(.12+value*6.84);
      else if(tile==15.) diffuseColor.rgb=albedo;
      else if(tile==9.) diffuseColor.rgb=mix(dye*(.1+value*9.6),albedo*1.7,.4);
      else if(tile==3. || tile==14.)
        diffuseColor.rgb=mix(dye*(.33+value*6.5),albedo*1.16,.52);
      else diffuseColor.rgb=mix(dye*(.32+value*2.56),albedo*.99,.61);
      if(tile==5. || tile==2. || tile==3.) {
        // Timber seams and damp stone feet. Shade the edges but leave
        // splintered warm highlights where the rough boards catch light.
        float edge=min(grainUV.x,1.-grainUV.x);
        float nearEnd=min(grainUV.y,1.-grainUV.y);
        float patina=smoothstep(.01,.16,min(edge,nearEnd)+.055*(value-.18));
        diffuseColor.rgb*=mix(vec3(.46,.49,.65),vec3(1.1,1.07,1.),patina);
        if(tile==2. || tile==5.){
          float stain=smoothstep(.82,1.17,1.-grainUV.y+detailMap.r*.21+detailMap.g*.13);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.08,.089,.051),stain*.55);
        }
      }
      ${actor ? '' : growthOn}
    }
    ${actor ? '' : thinning}
  `,
    actor,
  );
  if (actor) return;
  // Charred timber smoulders along the deepest cracks near its roots.
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `
    #include <emissivemap_fragment>
    totalEmissiveRadiance+=inner;
    if(tile==9.&&scorch>.01){
      float crack=1.-smoothstep(.012,.05,dot(paint(9.,swatchUV(grainUV)),vec3(.26,.61,.13)));
      float breath=smoothstep(.2,.8,.5+.5*sin(grainUV.x*2.3+grainUV.y*3.1));
      totalEmissiveRadiance+=vec3(1.5,.24,.02)*crack*breath*scorch*(1.-smoothstep(1.2,2.6,grainUV.y));
    }
  `,
  );
}

const groundGLSL = `
  vec3 fieldPaint(float tile,vec2 coord,out vec4 detail){
    detail=texture(reliefMap,vec3(coord,tile));
    return paint(tile,coord);
  }
  // Two turned copies of the same painting at different scales. A slow mask picks one or the other, which
  // breaks up the repeat without blurring a single blade.
  vec3 wildPaint(float tile,vec2 coord,float mask,out vec4 detail){
    vec4 other;
    vec3 a=fieldPaint(tile,coord,detail);
    vec3 b=fieldPaint(tile,mat2(.94,.34,-.34,.94)*coord*.71+.37,other);
    float pick=smoothstep(.36,.64,mask+(b.g-a.g)*.9);
    detail=mix(detail,other,pick);
    return mix(a,b,pick);
  }
  // The middle of the town whose land this is.
  vec2 townOf(vec2 at){
    return vec2(clamp(floor(at.x/180.+.5),0.,2.)*180.,at.y<-90.?-180.:0.);
  }
  // Metres across the nearest road, signed, and how far away the avenues to the dungeon gates are.
  vec2 roadOf(vec2 at,vec2 town){
    // Outside the map the roads turn away behind the hills.
    vec2 turn=26.*smoothstep(24.,66.,vec2(-270.-at.y,abs(at.x-180.)-270.));
    float a=at.x-town.x-2.1*sin(at.y*.07)-(town.x==180.?-turn.x:turn.x);
    float b=at.y-town.y-2.25*sin(at.x*.1)-(town.y<0.?turn.y:-turn.y),far_=99.;
    for(int i=0;i<AVENUES;i++)
      far_=min(far_,length(at-vec2(avenue[i].x,clamp(at.y,avenue[i].y+1.,avenue[i].y+15.)))-2.6);
    return vec2(abs(a)<abs(b)?a:b,max(0.,far_));
  }
`;
// `avenues` lists where the dungeon gates stand. relief.js lays the same roads level.
export function soilPaint(shader, atlas, avenues) {
  shader.uniforms.avenue = { value: avenues };
  shader.uniforms.wet = air.wet;
  // lay: metres to the nearest water, and how far inside a patch of trodden ground.
  shader.vertexShader =
    'attribute vec2 lay; attribute vec3 stone; varying vec4 pathUV,site; varying vec3 bedrock;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    pathUV=vec4(position.xz+modelMatrix[3].xz,lay.y,normal.y);
    site=vec4(position.y,normal.x,normal.z,lay.x);
    bedrock=stone;
    #ifdef USE_COLOR
      float sunward=clamp(.49-normal.z-.18*normal.x+position.y*.03,0.,1.);
      vColor.rgb*=mix(vec3(.74,.82,.96),vec3(1.24,1.15,1.),sunward);
    #endif
  `,
    );
  shader.fragmentShader =
    `#define AVENUES ${avenues.length}
    // Tiles to a metre of rock face. The great hills outside are painted with a broader brush.
    #ifdef DISTANT
      #define STRATA .072
    #else
      #define STRATA .115
    #endif
    uniform vec2 avenue[AVENUES]; uniform float wet; varying vec4 pathUV,site; varying vec3 bedrock;\n` +
    snowGLSL +
    groundGLSL +
    regionGLSL +
    shader.fragmentShader;
  finish(
    shader,
    atlas,
    `
    vec2 coord=pathUV.xy;
    // The painting grows upwards. North is its top, so blades point away from the usual camera.
    vec2 grainUV=vec2(coord.x,-coord.y)+vec2(.16*sin(coord.y*1.1),.16*sin(coord.x*1.31));
    float frost=region(coord,vec2(0.,-180.)),scorch=region(coord,vec2(360.,-180.));
    float patchiness=.5+.2*sin(.31*coord.x+.18*coord.y)+.17*cos(.27*coord.y-.36*coord.x)
      +.13*sin(.83*coord.x-.61*coord.y);
    float broad=.5+.5*sin(coord.x*.071+1.3*sin(coord.y*.043))*cos(coord.y*.063);
    vec4 blades, gravel, paving, lichen, granite, face;
    vec3 grass=wildPaint(1.,grainUV/2.7,patchiness,blades);
    vec3 dirt=fieldPaint(11.,grainUV/5.2,gravel);
    vec3 cobble=fieldPaint(0.,(grainUV+vec2(1.95,1.53))/4.8,paving);
    vec3 moss=fieldPaint(12.,grainUV.yx/4.9,lichen);
    vec3 rock=fieldPaint(13.,grainUV/6.7,granite);
    vec2 middle=townOf(coord);
    float home=length(coord-middle);
    float town=1.-smoothstep(13.,21.,home+patchiness*3.);
    vec3 base=diffuseColor.rgb;

    // Every zone dyes the same painting. Highlights keep some of its yellow and the roots stay cool.
    float blade=dot(grass,vec3(.3,.6,.1));
    vec3 warmth=mix(vec3(.72,.9,1.32),vec3(1.16,1.08,.74),smoothstep(.04,.42,blade));
    warmth=mix(warmth,vec3(.84,.98,1.16),max(frost,scorch*.5));
    vec3 field=base*(.1+blade*2.)*mix(vec3(1.),normalize(base)*1.6,.6)*warmth;
    float mossCover=smoothstep(.56,.8,patchiness+.5*(moss.g-.2));
    field=mix(field,base*vec3(.6,.82,.72)*(.24+moss.g*2.7),mossCover*.75);
    // Long drifts of sun-bleached and deep, shaded meadow give the hills a painted sweep.
    field*=mix(vec3(.76,.9,1.),vec3(1.2,1.1,.86),broad);

    // Drifted snow buries the turf and leaves blue hollows between the last few blades.
    vec3 powder=snowfall(dirt.g,broad)+vec3(.1,.09,.05)*mossCover;
    field=mix(field,powder,frost*smoothstep(.06,.3,.86-blade*1.5-.3*mossCover));
    // The march is charcoal and drifts of bone-pale ash, with embers breathing in its cracks.
    vec3 clay=mix(rock*vec3(.36,.41,.5),dirt*vec3(.27,.34,.46),smoothstep(.3,.7,patchiness));
    clay=mix(clay,vec3(.3,.31,.32)*(.55+dirt.g*1.6),smoothstep(.6,.95,broad+.5*(patchiness-.5))*.75);
    float char=scorch*smoothstep(.2,.55,patchiness+.4*(.2-blade));
    field=mix(field,clay,char);
    blades=mix(mix(blades,lichen,mossCover),granite,char*.7);
    blades=mix(blades,vec4(vec2(128./255.),.86,1.),frost*.7);

    // Around water the turf gives way to pebbles and sand, dark where the ripples have just been.
    float shoreline=site.w+(patchiness-.5)*1.1+(blade-.16)*1.6;
    float beach=smoothstep(1.55,.35,shoreline)*(1.-frost);
    vec3 sand=mix(dirt*vec3(.72,.86,.96),rock*vec3(1.02,1.,.92),smoothstep(.1,.3,rock.g))*(.62+.5*patchiness);
    sand=mix(sand,sand*normalize(base+.02)*1.9,.35);
    // Beside the violet turf warm sand would glow orange: there it is pale lilac gravel.
    sand=mix(sand,dot(sand,vec3(.3,.55,.15))*vec3(1.12,.98,1.5),.85*region(coord,vec2(180.,-180.)));
    sand=mix(sand,rock*vec3(.4,.42,.5),scorch*.85);
    float damp=smoothstep(.55,-.05,site.w+(patchiness-.5)*.35);
    field=mix(field,sand*mix(1.,.5,damp),beach);
    blades=mix(blades,mix(granite,vec4(granite.rg,.3,granite.a),damp),beach);

    // Bare stone breaks through wherever the hill is too steep for turf. From about forty degrees on its
    // paint is laid on from the side, so that stones keep their shape on every face. Where a wide face meets
    // a sharp rim the smooth normals lie, and the lie of the face itself keeps them in check.
    vec3 lie=normalize(cross(dFdx(vec3(coord.x,site.x,coord.y)),dFdy(vec3(coord.x,site.x,coord.y)))+1.e-6);
    float steep=clamp(1.-pathUV.w,.92-abs(lie.y),1.08-abs(lie.y));
    float crags=smoothstep(.16,.25,steep+.12*(rock.g-.18)+.05*(patchiness-.5)-.05*(blade-.16));
    // Seen from east or north, whichever the face looks to. The change-over is short and follows the strokes,
    // so the two paintings never blur into each other.
    float toEast=abs(site.y)+abs(lie.x),toNorth=abs(site.z)+abs(lie.z);
    vec4 other;
    vec2 strata=vec2(0.,.045*sin(coord.x*.31+coord.y*.23));
    vec3 east=fieldPaint(13.,vec2(coord.y,site.x)*STRATA+strata,face);
    vec3 north=fieldPaint(13.,vec2(coord.x,site.x)*STRATA+strata+.31,other);
    float turned=smoothstep(.42,.58,toNorth/(toEast+toNorth+1.e-3)+.35*(north.g-east.g));
    vec3 wall=mix(east,north,turned);
    face=mix(face,other,turned);
    // Slopes that a walker can climb are still painted from above.
    float sheer=smoothstep(.17,.25,steep+.1*(wall.g-rock.g));
    wall=mix(rock,wall,sheer);
    face=mix(granite,face,sheer);
    // The carving of the stones has to follow the same side.
    if(sheer*crags>.5)grainUV=vec2(turned>.5?coord.x:coord.y,site.x);
    float bed=site.x*1.35+.9*sin(coord.x*.11+coord.y*.05)+.7*sin(coord.y*.13)+wall.g*2.6;
    float beds=.5+.5*sin(bed)+.3*sin(bed*2.7+1.);
    vec3 cliff=bedrock*(.26+wall.g*3.1)*mix(vec3(.66,.7,.84),vec3(1.2,1.12,1.),clamp(beds,0.,1.));
    cliff=mix(cliff,wall*vec3(1.5,1.44,1.3),.3);
    // Ledges hold moss, snow or ash.
    float ledge=smoothstep(.42,.16,steep)*smoothstep(.35,.75,patchiness+moss.g);
    cliff=mix(cliff,base*(.2+moss.g*3.),.7*ledge*(1.-frost)*(1.-scorch));
    cliff=mix(cliff,powder,frost*smoothstep(.62,.3,steep-.25*(patchiness+wall.g-.6)));
    field=mix(field,cliff,crags);

    // Height-blend the path with the turf: blades hang over the edge and stones stand clear of it.
    vec2 roads=roadOf(coord,middle);
    float lateral=abs(roads.x),over=length(max(abs(coord-vec2(180.,-90.))-vec2(270.,180.),0.));
    // Every town lays its own floor. Around it the soil is trodden bare in an uneven patch.
    float way=max((16.-home)*.4+(patchiness-.5)*3.4,3.1-min(lateral,roads.y)+.34+(patchiness-.5)*.7);
    // Feet, paws and hooves have worn the turf off round fires, tents and fighting floors.
    float worn=smoothstep(-.95,.2,pathUV.z+(patchiness-.5)*1.1);
    way=max(way,worn);
    way=clamp(way,0.,1.)*smoothstep(78.,44.,over)*smoothstep(97.,91.,coord.y);
    float stones=smoothstep(.15,.38,cobble.g);
    // Out in the country carts have worn two ruts, and grass comes up between them.
    float country=(1.-town)*step(lateral,roads.y)*smoothstep(15.,22.,home)*(1.-worn);
    float weave=roads.x+.14*sin(coord.x*.41+coord.y*.37);
    float rut=country*exp(-pow((abs(weave)-.82)/.27,2.));
    float crown=country*exp(-weave*weave*9.)*smoothstep(.45,.7,patchiness+.4*(blade-.16));
    float trail=smoothstep(.36,.62,way+(stones-.5)*.16*town-(blade-.16)*.95+(patchiness-.5)*.12-crown*.75);
    // The open road is wheel-worn soil with the old flagstones showing through in places.
    float paved=smoothstep(.3,.46,patchiness*.8+stones*.2)*(1.-.85*rut)*(1.-town)*(1.-worn);
    // Deep joints and worn, brighter faces let every flagstone read on its own.
    vec3 flags=cobble*mix(vec3(.46,.52,.6),vec3(1.18,1.15,1.08),stones);
    vec3 path=mix(dirt*vec3(.56,.78,1.04)*(.8+.4*broad),flags,paved);
    path*=mix(vec3(1.),clamp(base*vec3(2.1,3.32,6.5),vec3(.42),vec3(2.1)),.46);
    path=mix(path,dot(path,vec3(.3,.55,.15))*vec3(.84,.98,1.2),max(frost*.75,scorch*.6));
    // The fen treads black peat, and the clay of the Violet Reach is a dusky mauve. The flagstones take less of it.
    float soilTone=dot(path,vec3(.3,.55,.15)),bare=1.-.55*paved;
    path=mix(path,soilTone*vec3(.72,.7,.46),.78*bare*region(coord,vec2(360.,0.)));
    path=mix(path,soilTone*vec3(1.16,.88,1.22),.66*bare*region(coord,vec2(180.,-180.)));
    path=mix(path,powder,frost*.72*smoothstep(.12,.5,.62-cobble.g+.4*mossCover)*(1.-.2*rut));
    // In the snow a rut is only a blue hollow.
    path*=mix(vec3(1.),mix(vec3(.7-.25*dirt.g),vec3(.7,.79,.92),frost),rut);
    // Worn edges are darker beside the grass, which seats the road in the land.
    path*=mix(.62,1.,smoothstep(.45,.95,way));
    float joints=(1.-stones)*paved*smoothstep(.36,.66,patchiness+moss.g*.6);
    // Moss fills the joints and creeps in over the outermost stones.
    float verge=(1.-smoothstep(.5,.92,way+(stones-.5)*.2))*smoothstep(.1,.3,moss.g+.12*patchiness);
    vec3 cushion=mix(vec3(.13,.2,.045),base,.35)*(.24+moss.g*3.);
    path=mix(path,cushion,max(joints*.7,verge*.72)*(1.-frost)*(1.-scorch));
    // The middle of such a patch is stamped hard and pale, with darker scuffs.
    path*=mix(1.,.82+.5*smoothstep(.1,.34,dirt.g),worn);
    // Under a bridge the bed of the stream takes the place of the road.
    trail*=smoothstep(.0,.9,site.w)*(1.-crags);
    diffuseColor.rgb=mix(field,path,trail);
    vec4 wildDetail=mix(blades,face,crags);
    vec4 pathDetail=mix(gravel,paving,paved);
    vec4 detailMap=mix(wildDetail,pathDetail,trail);
    // Rain darkens the soil and leaves a sheen on it. Snow stays snow.
    float soaked=wet*(1.-frost);
    diffuseColor.rgb*=1.-.34*soaked*(1.-.4*trail*stones);
    detailMap.b=mix(detailMap.b,.34,soaked*(.35+.5*trail));
    float embers=char*(1.-trail)*(1.-crags)*(1.-beach);
    embers*=(1.-smoothstep(.012,.05,rock.g))*smoothstep(.55,.8,patchiness);
  `,
  );
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `
    #include <emissivemap_fragment>
    totalEmissiveRadiance+=vec3(1.6,.34,.05)*embers;
  `,
  ).replace(
    '#include <fog_fragment>',
    `
    #include <fog_fragment>
    #ifdef DISTANT
      gl_FragColor.a*=1.-smoothstep(135.,205.,vFogDepth);
      // The finishing pass takes whatever writes depth for something solid.
      if(gl_FragColor.a<.01)discard;
    #endif
  `,
  );
}
