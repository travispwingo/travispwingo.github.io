import * as T from './lib/three.module.min.js';
import { paintWorkshop, surface } from './workshop.js';
export { surface };

// Three keys uploads by Source + sampler settings. Share the immutable pixel
// sources across terrain and actors, while giving each its own disposal handles.
let templates;
const channels = new WeakMap();
function prepare() {
  const { canvas, packed } = paintWorkshop();
  const diffuse = new T.CanvasTexture(canvas);
  const relief = new T.DataTexture(packed, canvas.width, canvas.height);
  diffuse.anisotropy = 2;
  relief.flipY = true;
  relief.generateMipmaps = true;
  relief.minFilter = T.LinearMipmapLinearFilter;
  relief.magFilter = T.LinearFilter;
  return { diffuse, relief };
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

const atlasGLSL = `
  uniform sampler2D pigment;
  uniform sampler2D reliefMap;
  vec2 swatchUV(float index, vec2 uv) {
    vec2 cell=vec2(mod(index,4.),5.-floor(index*.25));
    return (cell+mix(vec2(.021),vec2(.979),clamp(uv,0.,1.)))*vec2(.25,1./6.);
  }
  vec3 paint(vec2 uv) {
    vec3 rgb=texture2D(pigment,uv).rgb;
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

export function coat(shader, atlas, actor = false) {
  shader.vertexShader =
    'attribute vec3 paintUV; varying vec3 brush;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    brush=paintUV;
    #ifdef USE_COLOR
      // Blend cool occlusion into undercuts and warm the upward-facing planes.
      float exposure=clamp(.49+.35*normal.y+.21*(paintUV.y-.5),0.,1.);
      float contact=smoothstep(-.08,.93,position.y);
      vColor.rgb*=mix(vec3(.66,.71,.85),vec3(1.28,1.19,1.08),exposure)
        * mix(${actor ? '.96' : '.78'},1.,contact);
    #endif
  `,
    );
  shader.fragmentShader = 'varying vec3 brush;\n' + shader.fragmentShader;
  finish(
    shader,
    atlas,
    `
    vec2 grainUV=brush.xy;
    float tile=floor(brush.z+.5);
    vec4 detailMap=vec4(vec2(128./255.),.79,1.);
    float goldLeaf=0.;
    if(tile>=0.){
      vec2 cell=swatchUV(tile==30.?19.:tile,grainUV);
      vec3 albedo=paint(cell);
      detailMap=texture2D(reliefMap,cell);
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
      else if(tile==3. || tile==9. || tile==14.)
        diffuseColor.rgb=mix(dye*(.33+value*6.5),albedo*1.16,.52);
      else diffuseColor.rgb=mix(dye*(.32+value*2.56),albedo*.99,.61);
      if(tile==5. || tile==2. || tile==3. || tile==9.) {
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
    }
  `,
    actor,
  );
}

const groundGLSL = `
  // Each layer samples one mirrored repeat. Flip its normal slopes back to
  // match the world axes before blending the material channels.
  vec3 fieldPaint(float tile,vec2 coord,out vec4 detail){
    vec2 mirrored=fract(coord)*2.-1.;
    vec2 repeatUV=abs(mirrored);
    vec2 cell=swatchUV(tile,repeatUV);
    detail=texture2D(reliefMap,cell);
    detail.rg=vec2(128./255.)+(detail.rg-vec2(128./255.))*sign(mirrored);
    return paint(cell);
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
      vColor.rgb*=mix(vec3(.78,.84,.92),vec3(1.21,1.14,1.02),sunward);
    #endif
  `,
    );
  shader.fragmentShader = 'varying vec4 pathUV;\n' + groundGLSL + shader.fragmentShader;
  finish(
    shader,
    atlas,
    `
    vec2 coord=pathUV.xy;
    vec2 grainUV=coord+vec2(.13*sin(coord.y*1.6),.15*sin(coord.x*1.51));
    grainUV+=.065*vec2(sin(dot(coord,vec2(2.32,4.97))),cos(dot(coord,vec2(-4.12,1.64))));
    vec4 blades, gravel, paving, lichen, granite;
    vec3 grass=fieldPaint(1.,grainUV/7.2,blades);
    vec3 dirt=fieldPaint(11.,grainUV/10.8,gravel);
    vec3 cobble=fieldPaint(0.,(grainUV+vec2(1.95,1.53))/9.7,paving);
    vec3 moss=fieldPaint(12.,grainUV/5.3,lichen);
    vec3 rock=fieldPaint(13.,grainUV/11.4,granite);
    float patchiness=.49+.27*sin(.71*coord.x+.38*coord.y)+.24*cos(.57*coord.y-.16*coord.x);
    float trail=smoothstep(.12,.92,pathUV.z+(grass.g-.19)*.47+(patchiness-.5)*.19);
    float town=1.-smoothstep(7.,12.,length(mod(coord+90.,180.)-90.)+patchiness*1.5);
    float mossCover=smoothstep(.54,.96,patchiness+.35*moss.g);
    float crags=smoothstep(.53,.94,2.8*(1.-pathUV.w)+.51*(1.-patchiness)+.73*rock.r);
    vec3 base=diffuseColor.rgb;
    vec3 field=base*(.39+grass.g*2.68);
    field=mix(field,base*vec3(.72,.86,.66)*(.48+moss.g*2.9),mossCover);
    field=mix(field,mix(rock,base,.17),crags);
    // Let grit from the open road creep into sunken joints and form small
    // islands of unpaved soil, so the stones do not read as a repeating grid.
    float wear=smoothstep(.51,.92,patchiness+.42*grass.g-.3*cobble.r);
    float wornTown=town*(1.-wear*.83);
    vec3 path=mix(dirt*vec3(.97,.86,.71)+base*.09,cobble*(.74+.62*dirt.r)+base*.054,wornTown);
    // Preserve the local mineral tint along the road and in town paving.
    path*=mix(vec3(1.),clamp(base*vec3(2.1,3.32,6.5),vec3(.48),vec3(1.9)),.42*trail);
    float cracks=(1.-smoothstep(.043,.19,cobble.g))*smoothstep(.15,.74,patchiness+.3*grass.g)*town;
    cracks*=.45+.39*mossCover;
    diffuseColor.rgb=mix(field,mix(path,moss*.84,cracks),trail);
    vec4 wildDetail=mix(mix(blades,lichen,mossCover),granite,crags);
    vec4 pathDetail=mix(mix(gravel,paving,wornTown),lichen,cracks);
    vec4 detailMap=mix(wildDetail,pathDetail,trail);
  `,
  );
}
