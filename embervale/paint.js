import * as T from './lib/three.module.min.js';
import { paintWorkshop, surface, size, count } from './workshop.js';
export { surface };

// Three keys uploads by Source + sampler settings. Share the immutable pixel
// sources across terrain and actors, while giving each its own disposal handles.
let templates;
const channels = new WeakMap();
function layers(pixels, anisotropy) {
  const map = new T.DataArrayTexture(pixels, size, size, count);
  map.format = T.RGBAFormat;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = anisotropy;
  map.needsUpdate = true;
  return map;
}
function prepare() {
  const { pigment, packed } = paintWorkshop();
  return { diffuse: layers(pigment, 8), relief: layers(packed, 2) };
}
export function texture(id) {
  if (id !== 'materials') throw new Error('Unknown texture atlas ' + id);
  templates ??= prepare();
  const diffuse = templates.diffuse.clone(),
    relief = templates.relief.clone();
  relief.name = 'Embervale relief';
  channels.set(diffuse, relief);
  diffuse.addEventListener('dispose', () => relief.dispose());
  return diffuse;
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
  growth+=region(at,vec2(0.,-180.))*vec4(.74,.86,1.,1.4);
  // Dungeons lie far to the east and stay dry.
  growth*=step(at.x,700.);
  scorch*=step(at.x,700.);
`;

// Growth collects on upward faces first and creeps down along the painted cracks.
const growthOn = `
      bool stony=tile==13.||tile==9.;
      if(stony||tile==2.||tile==4.||tile==15.){
        vec3 cushion=paint(12.,grainUV*1.7);
        float reach=skyward+(cushion.g-.2)*1.1+(.2-value)*.5;
        float cover=smoothstep(stony?.3:.62,stony?.68:1.02,reach)*growth.a;
        // Only snow lies thickly enough to hide roofs and masonry.
        cover=clamp(cover*(stony?1.:max(0.,growth.a-.9)*2.),0.,.96);
        float snow=smoothstep(.9,1.3,growth.a);
        vec3 tuft=growth.rgb*mix(.3+cushion.g*4.1,.86+cushion.g*.5,snow);
        diffuseColor.rgb=mix(diffuseColor.rgb,tuft,cover);
        detailMap=mix(detailMap,vec4(vec2(128./255.),.93,1.),cover*.8);
      }
`;

export function coat(shader, atlas, actor = false) {
  shader.vertexShader =
    'attribute vec3 paintUV; varying vec3 brush;\n' +
    (actor ? '' : 'varying vec4 growth; varying float skyward,scorch;\n' + regionGLSL) +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    brush=paintUV;
    ${actor ? '' : 'skyward=normal.y;' + settling}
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
    (actor ? '' : 'varying vec4 growth; varying float skyward,scorch;\n') +
    shader.fragmentShader;
  finish(
    shader,
    atlas,
    `
    vec2 grainUV=brush.xy;
    float tile=floor(brush.z+.5);
    vec4 detailMap=vec4(vec2(128./255.),.79,1.);
    float goldLeaf=0.;
    if(tile>=0.){
      vec2 cell=swatchUV(grainUV);
      float sheet=tile==30.?19.:tile;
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
  `,
    actor,
  );
  if (actor) return;
  // Charred timber smoulders along the deepest cracks near its roots.
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `
    #include <emissivemap_fragment>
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
`;
export function soilPaint(shader, atlas) {
  shader.vertexShader =
    'attribute float pathWeight; varying vec4 pathUV;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    pathUV=vec4(position.xz+modelMatrix[3].xz,pathWeight,normal.y);
    #ifdef USE_COLOR
      float sunward=clamp(.49-normal.z-.18*normal.x+position.y*.058,0.,1.);
      vColor.rgb*=mix(vec3(.74,.82,.96),vec3(1.24,1.15,1.),sunward);
    #endif
  `,
    );
  shader.fragmentShader = 'varying vec4 pathUV;\n' + groundGLSL + regionGLSL + shader.fragmentShader;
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
    vec4 blades, gravel, paving, lichen, granite;
    vec3 grass=wildPaint(1.,grainUV/2.7,patchiness,blades);
    vec3 dirt=fieldPaint(11.,grainUV/5.2,gravel);
    vec3 cobble=fieldPaint(0.,(grainUV+vec2(1.95,1.53))/4.8,paving);
    vec3 moss=fieldPaint(12.,grainUV.yx/4.9,lichen);
    vec3 rock=wildPaint(13.,grainUV/6.7,patchiness,granite);
    float town=1.-smoothstep(9.,13.,length(mod(coord+90.,180.)-90.)+patchiness*1.5);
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
    vec3 powder=vec3(.6,.73,.92)*(.78+.5*dirt.g+.24*broad)+vec3(.1,.09,.05)*mossCover;
    field=mix(field,powder,frost*smoothstep(.06,.3,.86-blade*1.5-.3*mossCover));
    // The march is charcoal and drifts of bone-pale ash, with embers breathing in its cracks.
    vec3 clay=mix(rock*vec3(.36,.41,.5),dirt*vec3(.27,.34,.46),smoothstep(.3,.7,patchiness));
    clay=mix(clay,vec3(.3,.31,.32)*(.55+dirt.g*1.6),smoothstep(.6,.95,broad+.5*(patchiness-.5))*.75);
    float char=scorch*smoothstep(.2,.55,patchiness+.4*(.2-blade));
    field=mix(field,clay,char);
    blades=mix(mix(blades,lichen,mossCover),granite,char*.7);
    blades=mix(blades,vec4(vec2(128./255.),.86,1.),frost*.7);

    // Bare stone breaks through wherever the hill is too steep for turf.
    float steep=1.-pathUV.w;
    float crags=smoothstep(.16,.25,steep+.12*(rock.g-.18)+.05*(patchiness-.5));
    vec3 cliff=rock*vec3(1.04,1.,.86)*mix(.42,1.9,smoothstep(.05,.32,rock.g));
    cliff=mix(cliff,base*(.2+rock.g*3.),.34);
    cliff=mix(cliff,base*(.2+moss.g*3.),.55*smoothstep(.5,.85,patchiness+moss.g));
    cliff=mix(cliff,powder,frost*smoothstep(.35,.75,patchiness+rock.g));
    field=mix(field,cliff,crags);

    // Height-blend the path with the turf: blades hang over the edge and stones stand clear of it.
    float stones=smoothstep(.15,.38,cobble.g);
    float trail=smoothstep(.36,.62,pathUV.z+(stones-.5)*.16*town-(blade-.16)*.95+(patchiness-.5)*.12);
    // The open road is wheel-worn soil with the old flagstones showing through in places.
    float paved=max(town,smoothstep(.3,.46,patchiness*.8+stones*.2));
    // Deep joints and worn, brighter faces let every flagstone read on its own.
    vec3 flags=cobble*mix(vec3(.46,.52,.6),vec3(1.18,1.15,1.08),stones);
    vec3 path=mix(dirt*vec3(.56,.78,1.04)*(.8+.4*broad),flags,paved);
    path*=mix(vec3(1.),clamp(base*vec3(2.1,3.32,6.5),vec3(.42),vec3(2.1)),.46);
    path=mix(path,dot(path,vec3(.3,.55,.15))*vec3(.84,.98,1.2),max(frost*.75,scorch*.6));
    path=mix(path,powder,frost*.72*smoothstep(.12,.5,.62-cobble.g+.4*mossCover));
    // Worn ruts are darker beside the grass, which seats the road in the land.
    path*=mix(.62,1.,smoothstep(.45,.95,pathUV.z));
    float joints=(1.-stones)*paved*smoothstep(.36,.66,patchiness+moss.g*.6);
    // Moss fills the joints and creeps in over the outermost stones.
    float verge=(1.-smoothstep(.5,.92,pathUV.z+(stones-.5)*.2))*smoothstep(.1,.3,moss.g+.12*patchiness);
    vec3 cushion=mix(vec3(.13,.2,.045),base,.35)*(.24+moss.g*3.);
    path=mix(path,cushion,max(joints*.7,verge*.72)*(1.-frost)*(1.-scorch));
    diffuseColor.rgb=mix(field,path,trail);
    vec4 wildDetail=mix(blades,granite,crags);
    vec4 pathDetail=mix(gravel,paving,paved);
    vec4 detailMap=mix(wildDetail,pathDetail,trail);
    float embers=char*(1.-trail)*(1.-crags)*(1.-smoothstep(.012,.05,rock.g))*smoothstep(.55,.8,patchiness);
  `,
  );
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `
    #include <emissivemap_fragment>
    totalEmissiveRadiance+=vec3(1.6,.34,.05)*embers;
  `,
  );
}
