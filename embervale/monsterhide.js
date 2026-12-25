import * as T from './lib/three.module.min.js';
import { easel } from './beside.js';
import { cell, paint, paintSkin } from './monsterpaint.js';
import { armour } from './tables/armour.js';
import { localColour } from './wardrobe.js';

// One sheet for all skins, made when the first monster is. Its shaders can be made before it is painted. Node checks
// build the same figures without a page, and there it is left out.
const wide = cell * 4;
let skins = null;
function sheet() {
  if (skins || typeof ImageData === 'undefined') return skins;
  skins = new T.Texture(new ImageData(wide, wide));
  skins.colorSpace = T.SRGBColorSpace;
  skins.anisotropy = 4;
  return skins;
}
const tiles = easel(Object.entries(paint).map(([name, i]) => ({
  order: { what: 'skin', name },
  paint: () => paintSkin(name),
  lay({ data }) {
    const from = ((i >> 2) * wide + (i % 4)) * cell * 4;
    for (let y = 0; y < cell; y++)
      sheet().image.data.set(data.subarray(y * cell * 4, (y + 1) * cell * 4), from + y * wide * 4);
  },
})), () => (sheet().needsUpdate = true));
export const { begin: beginSkins, work: skinWork } = tiles;

// One clock keeps every flame and hem moving in step with real time.
export const clock = { value: 0 };
const noise = `
  float dots(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float puffs(vec3 p){
    vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(dots(i),dots(i+vec3(1,0,0)),f.x),mix(dots(i+vec3(0,1,0)),dots(i+vec3(1,1,0)),f.x),f.y),
      mix(
        mix(dots(i+vec3(0,0,1)),dots(i+vec3(1,0,1)),f.x), mix(dots(i+vec3(0,1,1)),dots(i+vec3(1,1,1)),f.x),
        f.y
      ),f.z);
  }
`;

export function body(tint, accent, burn = armour.dying) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.68,
    metalness: 0.04,
    side: T.DoubleSide,
    map: sheet(),
  });
  // Nobody is drawn without paint.
  if (material.map) material.onBeforeRender = tiles.now;
  // A tint dyes the painted surface but leaves some of its own colour in the highlights.
  const dye = new T.Color(tint ?? armour.plain),
    ember = new T.Color(accent ?? armour.plain);
  const peak = Math.max(dye.r, dye.g, dye.b);
  dye.multiplyScalar(peak ** 0.4 / peak).lerp(new T.Color(armour.plain), 0.16);
  const fall = { value: 0 };
  material.userData.fall = fall;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      clock,
      fall,
      dye: { value: dye },
      ember: { value: ember },
      burn: { value: new T.Color(accent ?? burn) },
      recast: { value: accent === undefined ? 0 : 1 },
      tinted: { value: tint === undefined ? 0 : 1 },
    });
    shader.vertexShader =
      'attribute vec3 paintUV; attribute vec2 fire; uniform float clock;\n' +
      'varying vec3 vBrush; varying vec3 vClay; varying vec3 vFacet; varying float vFire;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vBrush=paintUV; vClay=position; vFacet=objectNormal; vFire=fire.x;
        float gust=clock*2.6+modelMatrix[3].x*1.7+modelMatrix[3].z;
        transformed+=fire.y*vec3(
          sin(gust+position.y*3.1+position.z*4.),
          .4*sin(gust*1.7+position.x*5.),
          sin(gust*1.23+position.y*3.7+position.x*6.));
      `,
      );
    shader.fragmentShader =
      'uniform float clock,fall,recast,tinted; uniform vec3 dye,ember,burn;\n' +
      'varying vec3 vBrush; varying vec3 vClay; varying vec3 vFacet; varying float vFire;\n' +
      noise +
      'float heat;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_pars_fragment>',
          `
          #include <map_pars_fragment>
          vec4 dab(float id,vec2 uv){
            vec2 m=1.-abs(mod(uv,2.)-1.);
            vec2 cell=vec2(mod(id,4.),floor(id*.25));
            m=mix(vec2(.014),vec2(.986),m);
            return texture2D(map,vec2(cell.x+m.x,4.-cell.y-1.+m.y)*.25);
          }
        `,
        )
        .replace(
          '#include <map_fragment>',
          `
          float id=floor(vBrush.z+.5);
          vec4 texel;
          if(id>=99.5){
            id-=100.;
            // A golem recast in another colour is poured from slag instead of hewn from slate.
            if(id==8.&&recast>.5)id=9.;
            vec3 w=pow(abs(vFacet),vec3(5.)); w/=w.x+w.y+w.z;
            vec3 q=vClay*vBrush.x+vec3(.31,.17,.43);
            texel=dab(id,q.zy)*w.x+dab(id,q.xz)*w.y+dab(id,q.xy)*w.z;
          }else texel=dab(id,vBrush.xy);
          if(id==11.&&texel.a<.45)discard;
          bool metal=id<2.5||id==13.||id==14.;
          // Gilding and molten seams keep their own colour whatever the body is dyed.
          diffuseColor.rgb*=texel.rgb*mix(dye,vec3(1.),id==9.?1.:metal?.7:0.);
          heat=0.;
          float glare=max(texel.r,max(texel.g,texel.b));
          if(id==9.)heat=smoothstep(.2,.75,glare)*1.5;
          if(id==14.)heat=smoothstep(.5,.85,glare)*1.7;
          float ash=puffs(vClay*9.)*.7+puffs(vClay*23.)*.3;
          float gone=.1+fall*.21-ash;
          if(gone>.0&&fall>.001)discard;
        `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
          #include <roughnessmap_fragment>
          if(metal)roughnessFactor=.46;
          if(id==10.)roughnessFactor=.24;
        `,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `
          vec3 toEye=normalize(vViewPosition);
          float rim=pow(1.-clamp(dot(toEye,normal),0.,1.),3.);
          float near=1.-smoothstep(18.,38.,length(vViewPosition));
          // Cool skylight wraps the silhouette, with a warm edge on the sunward side.
          vec3 halo=mix(vec3(.07,.09,.2),dye*.55,tinted)*(id==11.?0.:1.);
          #if NUM_DIR_LIGHTS > 0
            halo+=directionalLights[0].color*vec3(.11,.09,.07)*smoothstep(
              -.3, .8, dot(normal,directionalLights[0].direction)
            );
          #endif
          totalEmissiveRadiance+=halo*rim*near+diffuseColor.rgb*vec3(.10,.09,.12);
          if(metal){
            vec3 bounce=reflect(-toEye,normal);
            float band=smoothstep(.25,0.,abs(dot(bounce,vec3(-.32,.88,.33))-.42));
            totalEmissiveRadiance+=(diffuseColor.rgb*1.1+.04)*band*near;
          }
          vec3 raw=vColor.rgb;
          float pulse=.88+.12*sin(clock*3.1+vClay.y*5.);
          vec3 lit=mix(raw,ember*max(raw.r,max(raw.g,raw.b)),recast);
          totalEmissiveRadiance+=lit*vFire*pulse*(.35+mix(vec3(glare),texel.rgb,.8));
          if(id==9.)totalEmissiveRadiance+=mix(texel.rgb,ember*glare,recast*.6)*heat*pulse;
          if(id==14.)totalEmissiveRadiance+=mix(vec3(.16,.72,1.),ember,recast)*heat*pulse;
          diffuseColor.rgb*=1.-min(.85,vFire*.6);
          if(fall>.001)totalEmissiveRadiance+=burn*2.*(1.-.7*fall)*smoothstep(-.05,0.,gone);
        `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
          outgoingLight-=totalEmissiveRadiance;
          ${localColour('.34')}
          outgoingLight+=totalEmissiveRadiance;
          #include <opaque_fragment>
        `,
        );
  };
  return material;
}

// Premultiplied sprites: flames and halos add light, mist and veils also cover what is behind them.
export function spirit(accent) {
  const fade = { value: 1 };
  const material = new T.ShaderMaterial({
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    fog: true,
    side: T.DoubleSide,
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      ember: { value: new T.Color(accent ?? armour.plain) },
      recast: { value: accent === undefined ? 0 : 1 },
    },
    vertexShader: `
      attribute vec3 color; attribute vec4 corner; attribute vec3 spark;
      uniform float clock;
      varying vec3 vTone; varying vec2 vSpot; varying vec3 vKind;
      #include <fog_pars_vertex>
      #include <skinning_pars_vertex>
      void main(){
        vec3 transformed=position;
        #include <skinbase_vertex>
        #include <skinning_vertex>
        float kind=spark.x,seed=spark.y,size=spark.z;
        float life=fract(clock*corner.w*(.8+.4*seed)+seed*7.);
        float scale=length(modelMatrix[0].xyz);
        // A joint shrunk to nothing puts out the fire it carries.
        #ifdef USE_SKINNING
          size*=length(boneMatX[0].xyz);
        #endif
        vec4 world=modelMatrix*vec4(transformed,1.);
        vSpot=corner.xy; vTone=color;
        if(kind>2.5&&kind<3.5){
          float sweep=corner.y*corner.y*corner.z*scale;
          world.x+=sweep*sin(clock*2.3+seed*20.+corner.y*4.);
          world.z+=sweep*cos(clock*1.9+seed*31.+corner.y*3.4);
          vKind=vec3(kind,seed,corner.y);
          vec4 mvPosition=viewMatrix*world;
          gl_Position=projectionMatrix*mvPosition;
          #include <fog_vertex>
          return;
        }
        float moving=step(.5,kind);
        world.y+=corner.z*life*scale;
        float drift=(kind>3.5?.34:.1)*life*scale*moving;
        world.x+=drift*sin(clock*3.+seed*40.);
        world.z+=drift*cos(clock*2.6+seed*50.);
        vec4 mvPosition=viewMatrix*world;
        float grow=kind<.5?1.+.07*sin(clock*4.+seed*30.):kind<1.5?sin(3.1416*pow(life,.55))*(1.15-.55*life)
          :kind<2.5?.55+.9*life:(1.-life);
        vec2 arm=corner.xy*size*grow*scale;
        if(kind>.5&&kind<1.5)arm.y*=1.55;
        if(kind>1.5&&kind<2.5){float a=seed*6.+clock*.3;arm=mat2(cos(a),-sin(a),sin(a),cos(a))*arm;}
        mvPosition.xy+=arm;
        // Lift eye-glows clear of the brow that would otherwise cut them off.
        mvPosition.z+=(1.-moving)*size*.45*scale;
        gl_Position=projectionMatrix*mvPosition;
        vKind=vec3(kind,seed,life);
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      uniform float clock,fade,recast; uniform vec3 ember;
      varying vec3 vTone; varying vec2 vSpot; varying vec3 vKind;
      #include <fog_pars_fragment>
      ${noise}
      void main(){
        vec3 tone=mix(vTone,ember*max(vTone.r,max(vTone.g,vTone.b)),recast);
        float kind=vKind.x,seed=vKind.y,life=vKind.z,d=length(vSpot);
        vec3 light=vec3(0.); float cover=0.;
        if(kind<.5){
          light=tone*(.38*exp(-d*d*5.)+.62*exp(-d*d*26.))*(1.-smoothstep(.7,1.,d));
        }else if(kind<1.5){
          // A painted tongue: hot core, coloured body and a dark ragged lip.
          vec2 p=vSpot; p.x*=1.+.55*max(0.,p.y); p.x+=.16*sin(p.y*4.-clock*7.+seed*30.);
          float n=puffs(vec3(p*vec2(2.6,1.7)-vec2(0.,clock*2.4),seed*30.));
          float shape=1.-length(vec2(p.x*1.5,p.y<0.?p.y*1.25:p.y*.95))-(n-.4)*.62*(1.+p.y*.5);
          float edge=smoothstep(.02,.14,shape),core=smoothstep(.24,.62,shape);
          vec3 fire=mix(tone*vec3(.72,.5,.5),tone*1.35,smoothstep(.04,.3,shape));
          // Hotter fire slides along its own hue: red to gold, blue to pale cyan.
          fire=mix(fire,pow(tone,vec3(.42))*1.45,core);
          float show=edge*(1.-smoothstep(.62,1.,life));
          light=fire*show*.9; cover=show*.82;
        }else if(kind<2.5){
          float n=puffs(vec3(vSpot*2.1+seed*9.,clock*.35+seed*17.));
          float show=smoothstep(1.,.15,d+.5*(n-.35))*smoothstep(1.,.7,d)*sin(3.1416*life);
          light=tone*show*(.3+.35*n); cover=show*.24;
        }else if(kind<3.5){
          float streak=puffs(vec3(vSpot.x*4.+seed*20.,life*3.-clock*.9,seed*9.));
          float side=1.-smoothstep(.45,1.,abs(vSpot.x)+(streak-.5)*.6);
          float show=side*pow(clamp(1.-life,0.,1.),.8)*smoothstep(0.,.06,life);
          light=tone*show*(.32+1.05*smoothstep(.45,.85,streak)); cover=show*.42;
        }else{
          float show=smoothstep(1.,.2,abs(vSpot.x)+abs(vSpot.y));
          light=tone*show*2.2;
        }
        gl_FragColor=vec4(light,cover)*fade;
        #ifdef USE_FOG
          float veil=exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
          gl_FragColor*=veil;
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  Object.assign(material.uniforms, { clock, fade });
  material.userData.fade = fade;
  return material;
}
