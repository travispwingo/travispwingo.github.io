// Rivers, lakes and the sea near the eye: one sheet over every square that holds water, drawn at once like
// the ground and out of the same pictures. It fades away some three hundred metres out, where the ground
// itself has risen to the level of the water and is painted as water (see ground.js and strokes.js).
import { coast } from './coast.js';
import * as T from '../lib/three.module.min.js';
import { ripples } from '../waters.js';
import { air } from '../climate.js';
import { patches, cornerGLSL } from './ground.js';
import { FACTS } from './patches.js';

const FAR = 420;

export function makeWater(scene, { ground, squares, light, most = 900 }) {
  const shapes = [patches(squares, most, 1), patches(squares, most, 2)],
    material = new T.MeshLambertMaterial({ transparent: true, depthWrite: false });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, ground.uniforms, light, { ripples: { value: ripples() }, rain: air.rain });
    shader.vertexShader =
      cornerGLSL(squares) +
      `
      varying vec3 vAt,vDye; varying vec4 vStream;
      uniform sampler2D shadeMap; uniform vec4 shadeBox; varying float vSunny,vCold;
      ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        ivec2 c=cornerAt();
        vec2 spot=tile.xy+vec2(c)*tile.z;
        float free=glideAt(spot),g=tied(free,c);
        vec2 own=riseAt(c);
        float bed=own.r;
        #define TOP(v) ((v).g>-5000.?(v).g:(v).r-1.)
        float top=TOP(own);
        ivec2 odd=c&1;
        if(g>0.&&odd!=ivec2(0)){
          ivec2 a=odd.x==1?(odd.y==1?ivec2(1,-1):ivec2(1,0)):ivec2(0,1);
          vec2 p=riseAt(c+a),q=riseAt(c-a);
          top=mix(top,.5*(TOP(p)+TOP(q)),g);
          bed=mix(bed,.5*(p.r+q.r),g);
        }
        // Water runs to where its surface falls.
        ivec2 e=ivec2(c.x<SIDE?1:-1,c.y<SIDE?1:-1);
        vec2 east=riseAt(c+ivec2(e.x,0)),south=riseAt(c+ivec2(0,e.y));
        vec2 fall=vec2(0.);
        if(own.g>-5000.&&east.g>-5000.&&south.g>-5000.)fall=(own.g-vec2(east.g,south.g))*vec2(e)/tile.z;
        float steep=length(fall);
        // Between a pool and running water there is no line, so its pace grows from nothing.
        vStream=vec4(fall/max(steep,1.e-6)*min(1.1,.35*smoothstep(.0002,.006,steep)+steep*9.),top-bed,smoothstep(.05,.3,steep));
        vDye=texelFetch(turfMap,ivec3(c,int(slots.x)),0).rgb;
        vDye*=vDye;
        vCold=texelFetch(coverMap,ivec3(c,int(slots.x)),0).g;
        vAt=vec3(spot.x,top,spot.y);
        vSunny=textureLod(shadeMap,(spot+anchor-shadeBox.xy)*shadeBox.z,0.).r;
        vec3 objectNormal=vec3(0.,1.,0.);
      `,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=vAt;');
    shader.fragmentShader =
      `uniform float clock,rain; uniform sampler2D ripples,cloudMap; uniform vec2 anchor;
      uniform vec3 sunWay,sunGlow,skyGlow; uniform vec4 shadeBox;
      ${light.landMap ? 'uniform sampler2D landMap;' : ''}
      varying vec3 vAt,vDye; varying vec4 vStream; varying float vSunny,vCold;
      float heave(vec2 q){
        return textureLod(cloudMap,q*vec2(.047,.083)+clock*vec2(.006,.009),3.).r
          +.5*textureLod(cloudMap,q.yx*vec2(.13,.19)-clock*vec2(.014,.011),3.).g;
      }
      // Lines where a soft field passes from one step to the next, as wide as a share of a step. Where they
      // would be finer than a pixel they melt into their mean.
      float lines(float field,float much){
        float at=abs(fract(field)-.5)*2.,soft=fwidth(field)*2.;
        return mix(smoothstep(1.-much-soft-.02,1.-much+soft+.02,at),much,smoothstep(.35,1.1,soft));
      }
      // Ice breaks into plates: how near a place is to the seam between two of them.
      float seam(vec2 at){
        vec2 cell=floor(at),f=fract(at);
        float first=9.,second=9.;
        for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
          vec2 to=vec2(float(i),float(j)),c=cell+to;
          to+=fract(sin(vec2(dot(c,vec2(127.1,311.7)),dot(c,vec2(269.5,183.3))))*43758.5453)-f;
          float d=dot(to,to);
          if(d<first){second=first;first=d;}else second=min(second,d);
        }
        return second-first;
      }
      // Rings of rain: every square metre holds one drop at a time.
      float drops(vec2 at,float t){
        vec2 cell=floor(at);
        vec3 h=vec3(dot(cell,vec2(127.1,311.7)),dot(cell,vec2(269.5,183.3)),dot(cell,vec2(419.2,371.9)));
        h=fract(sin(h)*43758.5453);
        float age=fract(t+h.z),d=length(fract(at)-.25-.5*h.xy);
        return smoothstep(.05,.0,abs(d-age*.42))*(1.-age)*(1.-age);
      }\n` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      float reach=length(vViewPosition),depth=vStream.z;
      vec2 at=vAt.xz+anchor;
      // The hand-made heart has waters of its own. At its southern shore one goes over into the other.
      float ours=max(smoothstep(85.,93.,at.y),step(.01,max(abs(at.x-180.)-270.,-270.-at.y)));
      if(ours<=0.)discard;
      // Two copies of the ripples take turns to run with the current, so it never stretches them.
      float turn=clock*.21,a=fract(turn),b=fract(turn+.5),share=abs(2.*a-1.);
      vec2 run=vStream.xy*1.35;
      vec4 drift=mix(texture2D(ripples,at*.17-run*a*.17),texture2D(ripples,at*.17+.43-run*b*.17),share);
      vec4 swell=texture2D(ripples,mat2(.8,.6,-.6,.8)*at*.071+clock*vec2(.006,.0043));
      vec4 wide=texture2D(ripples,mat2(.6,-.8,.8,.6)*at*.017+clock*vec2(.0021,-.0013));
      // Broad soft waves carry the light. The sharp creases of the ripples are only the last touch on them.
      vec2 lean=vec2(heave(at+vec2(.45,0.))-heave(at-vec2(.45,0.)),
        heave(at+vec2(0.,.45))-heave(at-vec2(0.,.45)))*1.5*smoothstep(260.,30.,reach);
      lean+=(drift.rg-.5)*.1*smoothstep(120.,20.,reach)+(swell.rg-.5)*.2;
      // A lake lies calmer than a brook, in some places like glass.
      float still=smoothstep(.2,.05,length(vStream.xy)*(.5+texture2D(cloudMap,at/19.).b)),glassy=still*smoothstep(.42,.62,wide.r);
      lean*=1.-.45*still-.35*glassy;
      float rings=rain*(drops(at*1.3,clock*1.1)+drops(at*1.9+7.,clock*1.4+.4))*smoothstep(40.,10.,reach);
      vec3 surfaceUp=normalize(vec3(lean.x*.3+rings*.3,1.,lean.y*.3));
      vec3 toEye=(vec4(normalize(vViewPosition),0.)*viewMatrix).xyz;
      float flat_=pow(1.-clamp(dot(surfaceUp,toEye),0.,1.),3.);
      float strokes=drift.a*.4+swell.a*.35+wide.a*.25;
      float net=max(drift.b,.7*swell.b)*smoothstep(.4,.62,swell.a*.6+drift.a*.4);
      // From the colour of the bank to the colour of the deep, in broad strokes of the brush.
      float down=smoothstep(.04,1.7,depth+(strokes-.5)*.6),sound=smoothstep(1.5,16.,depth);
      vec3 shallow=mix(vec3(.028,.25,.235),vDye*.42,.38),deep=mix(vec3(.004,.05,.095),vDye*.07,.35);
      deep=mix(deep,vec3(.003,.028,.075),sound);
      // Paint lies on it in flat marks with clean edges, long ones and between them short ones.
      // At one's feet these would be a net of blots, so there they give way to finer ones, a hand wide.
      float wave=heave(at-run*2.),marks=lines(wave*3.4+.35*drift.a,.34)*(.5+.5*smoothstep(.35,.65,wide.a));
      float close=smoothstep(42.,11.,reach);
      if(close>.01){
        float small=lines(heave(at*3.1-run*5.+9.)*2.6+.8*drift.a,.2)*smoothstep(.4,.62,swell.a*.5+wide.a*.5);
        marks=mix(marks,small*.55+marks*.12,close);
      }
      diffuseColor.rgb=mix(shallow,deep,down)*(.82+.2*strokes+.42*marks);
      diffuseColor.a=mix(.16,.95,smoothstep(.0,1.,depth+(strokes-.5)*.25));
      // A soft line of foam breathes along the shore. Where the water falls fast it breaks into white.
      // It wanders in and out by a hand or two, or it would run as straight as the faces of the bank under it.
      vec4 fray=texture2D(cloudMap,at/5.3+clock*.003),lace=texture2D(cloudMap,at/1.7-clock*.007);
      float lap=depth-.11-.05*sin(clock*1.1+wide.a*9.)-.08*(swell.a-.5)-.38*(fray.r-.5)-.2*(lace.g-.5);
      float shore=smoothstep(.065,.01,abs(lap))*smoothstep(.36,.6,fray.b*.5+net*.4+strokes*.3+.3*(lace.r-.5));
      shore=max(shore,.6*smoothstep(.055,.01,abs(lap-.2))*smoothstep(.44,.6,strokes+.4*(lace.b-.5)));
      // Where the bed is almost level this line would swell into a pale blot.
      shore*=smoothstep(.02,.09,fwidth(depth)/(fwidth(at.x)+fwidth(at.y)+1.e-4));
      float churn=vStream.w*smoothstep(.45,.8,net*.7+strokes*.5+vStream.w*.35);
      float white=clamp(max(shore*.7,churn),0.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.93,.96),white);
      // Where snow lies the still water is frozen, as far out as it is not too deep, and this ice carries: by
      // the same sums frozen() in land/marks.js tells the rules of it, so its edge may not be moved here. Beyond
      // it a few floes drift, and what flows has no more than a rim. Snow has blown over it, and it is full of
      // cracks.
      vec4 floe=texture2D(cloudMap,at/61.),pan=texture2D(cloudMap,at/17.+.3);
      float held=vCold*1.25-.9*smoothstep(2.5,9.,depth);
      float ice=smoothstep(.57,.59,held+.03*(pan.g-.5))*still;
      if(ice<1.&&held>.1){
        vec2 way_=at+vec2(clock*.05,clock*.02);
        float apart=seam(way_*.12+.4*(floe.rg-.5));
        ice=max(ice,still*smoothstep(.1,.13,apart)*step(.62,pan.r*.5+floe.b*.5+.5*(held-.3)));
        ice=max(ice,(1.-still)*smoothstep(.5,.54,held+.3*(pan.g-.5)-2.4*smoothstep(.15,.7,depth)-.9*vStream.w));
      }
      vec2 split=at+3.*(floe.rg-.5)+.9*(pan.rb-.5);
      float thin=fwidth(at.x)+fwidth(at.y);
      float crack=ice>.01?smoothstep(.035+thin*.3,.01,seam(split*.19))
        +.6*smoothstep(.05+thin,.015,seam(split*.47+5.))*smoothstep(.5,.62,pan.a+.2*(floe.g-.5)):0.;
      float drifted=smoothstep(.5,.6,floe.b+.3*(pan.a-.5)+.3*(1.-smoothstep(.1,.8,depth)));
      vec3 sheet=mix(vec3(.09,.3,.42),vec3(.22,.46,.58),pan.g)+.3*crack;
      sheet=mix(sheet,vec3(.62,.75,.93)*(.8+.3*pan.r),drifted);
      diffuseColor.rgb=mix(diffuseColor.rgb,sheet,ice);
      diffuseColor.a=mix(diffuseColor.a,.97,ice*smoothstep(-.02,.03,depth));
      surfaceUp=normalize(mix(surfaceUp,vec3(.02*(pan.r-.5),1.,.02*(pan.g-.5)),ice));
      white=max(white,ice*(.45+.5*drifted));
      diffuseColor.a=max(diffuseColor.a,white*.95)*smoothstep(-.02,.05,depth)*smoothstep(410.,300.,reach);
      diffuseColor.a*=ours;
    `,
        )
        .replace(
          '#include <normal_fragment_begin>',
          `
      vec3 normal=normalize((viewMatrix*vec4(surfaceUp,0.)).xyz);
      vec3 nonPerturbedNormal=normal;
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      // At a flat angle the sheet turns into the sky above it, and the sun lies on it in broken strokes.
      vec3 back=reflect(-toEye,normalize(mix(surfaceUp,vec3(0.,1.,0.),.5*still)));
      vec3 upper=mix(skyAlong(back,0.),skyGlow,smoothstep(.05,.5,back.y))*vec3(.74,.95,1.);
      float mirror=clamp(.05+.72*flat_,0.,.76)*(1.-white);
      ${light.landMap ? `// What stands on the shore stands in the water too, upside down: the ray that the water throws back is
      // followed over the land, whose heights are known every 32 metres, with trees on them as high as a wood.
      if(mirror>.04){
        float level_=length(back.xz),climb=max(back.y,.004)/max(level_,.05),hidden=0.,met=600.,s=9.;
        vec2 to=back.xz/max(level_,.05);
        for(int i=0;i<10;i++){
          float land=textureLod(landMap,(at+to*s-shadeBox.xy)*shadeBox.z,0.).r-vAt.y;
          float over=smoothstep(-1.,3.+.04*s,land+9.*smoothstep(.6,3.,land)-climb*s);
          if(over>.5&&met>599.)met=s;
          hidden=max(hidden,over);
          s*=1.55;
        }
        vec3 shade_=vDye*vec3(.62,.8,.6)*(skyGlow*.7+sunGlow*.24*vSunny);
        upper=mix(upper,mix(shade_,upper,.75*smoothstep(60.,700.,met)),hidden*(.45+.55*still));
      }` : ''}
      outgoingLight=mix(outgoingLight,upper*(.62+.3*strokes+.5*marks),mirror*(.7+.45*marks));
      // The crests catch it one by one, so that it never becomes a blot.
      float glint=max(0.,dot(reflect(-toEye,normalize(vec3(lean.x,1.,lean.y))),sunWay));
      outgoingLight+=sunGlow*vSunny*(1.-white)
        *(smoothstep(.94,.997,glint)*net*.8+pow(glint,18.)*.03);
      diffuseColor.a=max(diffuseColor.a,mirror*step(.02,depth)*smoothstep(.02,.4,depth)
        *smoothstep(410.,300.,reach)*ours);
      #include <opaque_fragment>
    `,
        )
        .replace('#include <fog_fragment>', coast('1.'));
  };
  const meshes = shapes.map((shape) => new T.Mesh(shape, material));
  for (const mesh of meshes) {
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    mesh.name = 'water';
    scene.add(mesh);
  }
  return {
    update(camera, anchor) {
      const { x, z } = camera.position,
        { sides } = ground,
        near = ({ t, q }) => {
          if (!t.tile.bounds[q * FACTS + 2]) return false;
          const wide = t.size / sides,
            left = t.x + (q % sides) * wide,
            top = t.z + Math.floor(q / sides) * wide;
          return Math.hypot(Math.max(left - x, x - left - wide, 0), Math.max(top - z, z - top - wide,
              0)) < FAR;
        };
      for (const [k, mesh] of meshes.entries()) {
        const list = ground.seen[k].filter(near);
        mesh.visible = list.length > 0;
        mesh.position.set(anchor.x, 0, anchor.z);
        ground.write(shapes[k], list, anchor);
      }
    },
    dispose() {
      for (const shape of shapes) shape.dispose();
      material.dispose();
    },
  };
}
