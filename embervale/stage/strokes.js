// The brushwork of the ground. The same few paintings as everywhere in the game, dyed in the colours of each
// land: turf, moss, earth, flagstones and rock. Four things make it a painting at any distance. The brush
// grows with the distance, so that a far hill is laid on in broad strokes and not in grey dust. Borders break
// along the strokes of both sides and never fade. Rock is painted from the side, in beds. And the dyes drift
// in long sweeps.
import * as T from '../lib/three.module.min.js';
import { surface } from '../workshop.js';
import { homePaint, homeTools } from './homepaint.js';
import { coast } from './coast.js';
import { wallTools } from './walls.js';

const sheet = Object.fromEntries(Object.entries(surface).map(([name, n]) => [name, n + '.']));

export const groundTools = `
  uniform sampler2DArray pigment,reliefMap;
  uniform sampler2D cloudMap;
  uniform vec2 anchor;
  // 1 in the hand-made heart, and less and less beyond its border.
  float heartland(vec2 at){
    return smoothstep(110.,0.,length(max(abs(at-vec2(180.,-90.))-vec2(270.,180.),0.)));
  }
  // How much a place belongs to one of its lands, whose towns stand 180 m apart (see paint.js).
  float homeland(vec2 at,vec2 town){
    vec2 d=abs(clamp(at,vec2(0.,-180.),vec2(360.,0.))-town),w=1.-smoothstep(vec2(74.),vec2(106.),d);
    return w.x*w.y;
  }
  uniform float wet,clock;
  uniform vec3 sunWay,sunGlow,skyGlow;
  // Metres to a sheet are multiplied by \`big\`. Between two sizes the finer strokes give way one by one.
  float big,fade_;
  vec2 stepX,stepY;
  const vec4 flat_=vec4(128./255.,128./255.,.86,1.);
  mat2 turned(float a){float s=sin(a),c=cos(a);return mat2(c,s,-s,c);}
  vec3 dab(float tile,vec2 p,float metres,mat2 turn,vec2 off,out vec4 carve){
    float k=1./metres;
    vec3 q=vec3(turn*p*k+off,tile);
    vec2 dx=turn*stepX*k,dy=turn*stepY*k;
    vec3 c=textureGrad(pigment,q,dx,dy).rgb;
    carve=textureGrad(reliefMap,q,dx,dy);
    carve.rg=(carve.rg-128./255.)*turn+128./255.;
    return c*c;
  }
  // One painting on the ground, seen from above. North is its top.
  vec3 brush(float tile,vec2 p,float metres,out vec4 carve){
    float n=log2(big);
    vec3 a=dab(tile,p,metres*big,turned(n*.6),vec2(n*.31),carve);
    if(fade_<.02)return a;
    vec4 other;
    vec3 b=dab(tile,p,metres*big*2.,turned((n+1.)*.6),vec2((n+1.)*.31),other);
    float pick=clamp((fade_-.5)*1.7+.5+(b.g-a.g)*3.*fade_*(1.-fade_)*4.*.5,0.,1.);
    carve=mix(carve,other,pick);
    return mix(a,b,pick);
  }
  // The painting of rock on a wall, drawn out by a shape, always the same way up.
  vec3 strata(vec2 p,mat2 shape,vec2 off,out vec4 carve){
    vec3 a=dab(${sheet.rock},p,8.7*big,shape,off+floor(log2(big)+.5)*.31,carve);
    if(fade_<.02)return a;
    vec4 other;
    vec3 b=dab(${sheet.rock},p,17.4*big,shape,off+floor(log2(big)+1.5)*.31,other);
    carve=mix(carve,other,fade_);
    return mix(a,b,fade_);
  }
  vec4 clouds(vec2 p,float metres){
    float k=1./(metres*big);
    vec4 a=textureGrad(cloudMap,p*k,stepX*k,stepY*k);
    return mix(a,textureGrad(cloudMap,p*k*.5,stepX*k*.5,stepY*k*.5),fade_);
  }
${wallTools}
  float bow(float t){t=fract(t);return t<.5?16.*t*(.5-t):-16.*(t-.5)*(1.-t);}
  vec3 snowfall(float grain,float broad){return vec3(.6,.73,.92)*(.78+.5*grain+.24*broad);}
  ${homeTools}
`;

const colours = `
  #include <color_fragment>
  float reach=length(vViewPosition);
  // How the land lies here.
  vec4 skin=mix(texture(skinMap,vec3(vPlace.xy,vLayer.x)),texture(skinMap,vec3(vPlace.zw,vLayer.y)),vLit.z);
  vec4 cover=mix(texture(coverMap,vec3(broadly(vPlace.xy),vLayer.x)),
    texture(coverMap,vec3(broadly(vPlace.zw),vLayer.y)),vLit.z);
  float road=skin.b*8.,shore=skin.a*2.-1.;
  shore*=abs(shore)*40.;
  // vAt counts from a point near by, so that the finest strokes hold still far out in the world as well.
  vec2 coord=vAt.xz+anchor,p=vec2(coord.x,-coord.y);
  vec3 goX=dFdx(vAt),goY=dFdy(vAt);
  float heart=heartland(coord);
  float woods=cover.r,frost=cover.g,bare=cover.b,scree=cover.a;
  float scorch=vTurf.a;
  // The floor of a town: up to one half trodden soil, from there on flagstones.
  float town=min(1.,vStone.a*2.),paving=max(0.,vStone.a*2.-1.);
  vec3 base=vTurf.rgb*vTurf.rgb,bedrock=vStone.rgb*vStone.rgb;

  vec2 bend=vec2(.16*sin(coord.y*1.1),.16*sin(coord.x*1.31))*smoothstep(60.,20.,reach);
  stepX=goX.xz*vec2(1.,-1.);stepY=goY.xz*vec2(1.,-1.);
  float size=max(0.,.74*log2(reach/16.));
  big=exp2(floor(size));fade_=fract(size);
  vec4 near_=clouds(p,31.),far_=texture2D(cloudMap,p/530.+.4),wide_=texture2D(cloudMap,p/3100.);
  // Fine tatters for the edges of paths and bare places. Far off nobody sees them.
  vec4 ragged=reach<120.?textureGrad(cloudMap,p/7.3,stepX/7.3,stepY/7.3):vec4(.5);
  float patchiness=near_.r*.72+near_.g*.28,broad=far_.r*.6+far_.g*.25+wide_.b*.15;
  broad=clamp((broad-.5)*1.7+.5,0.,1.);
  patchiness=clamp((patchiness-.5)*1.5+.5,0.,1.);
  // Within the walls every stroke lies where it lay in the published game (homepaint.js), and past them the two
  // hands change places in tongues.
  float hearth=smoothstep(.45,.7,heart+.5*(near_.g-.5)+.3*(ragged.g-.5));
  vec2 waves=homeWaves(coord);
  patchiness=mix(patchiness,waves.x,hearth);broad=mix(broad,waves.y,hearth);
  // The fall of the land is known every step or two. Read as it is, the brink of a cliff would show these steps
  // as a row of teeth, so the brush trembles there.
  vec2 lean=skin.rg;
  if(reach<420.){
    vec2 off=(vec2(near_.r+ragged.r,near_.b+ragged.b)-1.)*vec2(4.,-4.)*vLayer.z;
    lean=mix(texture(skinMap,vec3(vPlace.xy+off,vLayer.x)).rg,
      texture(skinMap,vec3(vPlace.zw+off*.5,vLayer.y)).rg,vLit.z);
  }
  lean=lean*2.-254./255.;
  lean*=abs(lean);
  vec3 up=normalize(vec3(lean.x,sqrt(max(.02,1.-dot(lean,lean))),lean.y));

  vec4 blades,gravel,lichen,carve;
  vec2 painted=p+bend;
  vec3 grass=brush(${sheet.grass},painted,2.7,blades);
  // Close by, a second copy at another size and angle breaks up the repeat without blurring a single blade.
  if(size<1.5){
    vec4 other;
    vec3 b=dab(${sheet.grass},painted,3.8,mat2(.94,.34,-.34,.94),vec2(.37),other);
    float pick=smoothstep(.36,.64,mix(near_.b,waves.x,hearth)+(b.g-grass.g)*.9)*smoothstep(1.5,.6,size);
    grass=mix(grass,b,pick);
    blades=mix(blades,other,pick);
  }
  vec3 dirt=brush(${sheet.dirt},painted,5.2,gravel);
  vec3 moss=brush(${sheet.moss},painted.yx,4.9,lichen);
  // What both hands leave behind for the light.
  vec3 painting=vec3(0.);
  vec4 carving=vec4(0.);
  // How much of it is bare rock, how much of that is painted from the side, and which side; and how it glows.
  float rocky=0.,upright=0.,glowing=0.,snowy=0.;
  vec2 wallWay=vec2(1.,0.);
  if(hearth<1.){
  // Every land dyes the same painting. Highlights keep some of its yellow and the roots stay cool.
  float blade=dot(grass,vec3(.3,.6,.1));
  vec3 warmth=mix(vec3(.72,.9,1.32),vec3(1.16,1.08,.74),smoothstep(.04,.42,blade));
  warmth=mix(warmth,vec3(.84,.98,1.16),max(frost,scorch*.5));
  vec3 field=base*(.1+blade*2.)*mix(vec3(1.),normalize(base+.001)*1.6,.6)*warmth;
  float mossCover=smoothstep(.5,.74,patchiness+.5*(moss.g-.2));
  field=mix(field,base*vec3(.5,.76,.68)*(.12+moss.g*2.9),mossCover*.55);
  // Long drifts of sun-bleached and deep, shaded meadow give the hills a painted sweep.
  float afar=smoothstep(260.,900.,reach);
  field*=mix(vec3(1.),mix(vec3(.72,.88,1.02),vec3(1.24,1.12,.84),broad),1.-.45*afar);

  // Under trees lies brown litter with cushions of moss. Far off the crowns themselves are painted into the
  // land.
  float grove=smoothstep(.3,.62,woods+(near_.g-.5)*.5+(blade-.16)*.35);
  float crowns=smoothstep(520.,820.,reach);
  // Past the heart it is made of the leaves of the land itself, gold in an amber wood and green under pines.
  vec3 fallen=dot(dirt,vec3(.4,.5,.1))*base/max(.06,dot(base,vec3(.3,.55,.15)))*vec3(1.6,1.1,.86);
  vec3 litter=mix(mix(dirt*vec3(.46,.66,.72),fallen,.8*(1.-hearth)),
    base*mix(vec3(1.08,1.,.74),vec3(.7,.86,.74),hearth)*(.14+moss.g*2.3),
    smoothstep(.3,.56,near_.a+.5*(moss.g-.2)));
  // Here and there the sun has found a way through the leaves.
  float fleck=smoothstep(.53,.62,texture2D(cloudMap,coord/vec2(17.,14.)).g+.3*(near_.r-.5)+.1*(ragged.g-.5))*(1.-hearth);
  litter*=mix(vec3(1.),vec3(2.3,2.,1.24),fleck);
  field=mix(field,litter*vec3(.86,.9,.94),grove*.8*(1.-crowns));
  if(crowns*woods>.01){
    vec4 other;
    vec3 leaf=brush(${sheet.leaves},p,13.,other);
    float lump=dot(leaf,vec3(.4,.5,.1));
    float stand=smoothstep(.24,.44,woods+(lump-.16)*.7+(near_.g-.5)*.25)*crowns;
    // Round crowns: a lit crest, a cool deep between them, and a dark hem where the wood ends.
    vec3 crown=base*(.2+lump*2.3)*mix(vec3(.5,.74,1.05),vec3(1.12,1.06,.84),
      smoothstep(.04,.36,lump+(near_.b-.5)*.2));
    crown*=mix(.5,1.,smoothstep(.3,.75,woods+(near_.g-.5)*.2));
    field=mix(field,crown,stand);
    blades=mix(blades,other,stand);
    grove=max(grove*(1.-crowns),stand);
  }else grove*=1.-crowns;

  // Bare earth, sand and scorched ground. Dust has the colour of the rock it came from.
  vec3 dust=mix(bedrock,vec3(.39,.29,.15),.45);
  vec3 powder=snowfall(dirt.g*.4+.1,broad)+vec3(.1,.09,.05)*mossCover;
  float torn=near_.b-.5+(ragged.r-.5)*1.3;
  float open=smoothstep(.42,.66,bare+torn*.5-(blade-.16)*1.1*smoothstep(260.,40.,reach));
  // The painted earth is a rusty one, so its red is held back and the dust of the land laid over it.
  vec3 soil=mix(dirt*vec3(.52,.88,1.3),dust*(.3+2.7*dirt.g),.68)*(.8+.45*broad);
  soil=mix(soil,soil*normalize(base+.02)*1.7,.35);
  // In the heart it stays as red as it was painted there, on its roads as well.
  // The fen treads black peat, the violet land a dusky mauve clay.
  float violet=heart*homeland(coord,vec2(180.,-180.)),fen=heart*homeland(coord,vec2(360.,0.));
  vec3 loam=dirt*vec3(.56,.78,1.04)*(.8+.4*broad);
  loam*=mix(vec3(1.),clamp(base*vec3(2.1,3.32,6.5),vec3(.42),vec3(2.1)),.46);
  float loamTone=dot(loam,vec3(.3,.55,.15));
  loam=mix(loam,loamTone*vec3(.72,.7,.46),.78*fen);
  loam=mix(loam,loamTone*vec3(1.16,.88,1.22),.66*violet);
  soil=mix(soil,loam,heart);
  field=mix(field,soil,open*(1.-grove*.5));
  blades=mix(blades,gravel,open);
  // Where game crosses the open country its track is trodden into the turf. The sums are those of trackAt() in
  // land/plants.js, so that the grass keeps low beside it.
  if(reach<140.&&woods<.35&&heart<.01){
    float u=(coord.x*.83+coord.y*.56)/53.;
    float v=coord.y*.83-coord.x*.56-7.*bow(u)-2.6*bow(u*2.7+.3);
    float lane=floor(v/46.),luck=fract(lane*.618034);
    float worn=abs(v-(lane+.2+.6*luck)*46.)+.55*(ragged.r-.5)+(blade-.16)*.9;
    worn=step(.3,luck)*smoothstep(.6,.14,worn)*smoothstep(140.,60.,reach)*smoothstep(.35,.18,woods);
    field=mix(field,soil*.88,worn*.82);
    blades=mix(blades,gravel,worn);
  }

  // Loose stone, and rock wherever the hill is too steep for turf.
  float steep=1.-up.y;
  // The fall that is stored knows nothing of a wall narrower than a step. The face itself does, and without it
  // turf would be drawn down the wall in long streaks.
  vec2 outward=up.xz;
  if(reach<700.){
    vec3 face_=cross(dFdx(vAt),dFdy(vAt));
    face_/=max(length(face_),1.e-6);
    steep=max(steep,.55*smoothstep(.42,.68,1.-abs(face_.y)+.16*(near_.g-.5)));
    outward+=.4*face_.xz*sign(face_.y);
  }
  vec4 granite,face=flat_;
  vec3 rock=brush(${sheet.rock},p,6.7,granite);
  vec3 clay=mix(rock*vec3(.36,.41,.5),dirt*vec3(.27,.34,.46),smoothstep(.3,.7,patchiness));
  // In the heart the drifts of pale ash lie where they were painted there.
  float drift=mix(broad,.5+.5*sin(coord.x*.071+1.3*sin(coord.y*.043))*cos(coord.y*.063),heart);
  clay=mix(clay,vec3(.3,.31,.32)*(.55+dirt.g*1.6),smoothstep(.6,.95,drift+.5*(patchiness-.5))*.75);
  // Outside the heart it is dark and like old wine, or the embers in it would not be seen, and rusty turf has
  // grown over half of it.
  clay=mix(dot(clay,vec3(.3,.55,.15))*vec3(1.42,.44,.4),clay,heart);
  field=mix(field,dot(field,vec3(.3,.55,.15))*vec3(2.1,.62,.36),.8*open*scorch*(1.-heart));
  float burnt=patchiness+.4*(.2-blade);
  float char_=scorch*mix(smoothstep(.4,.62,burnt+.35*(near_.g-.5)),smoothstep(.2,.55,burnt),heart);
  field=mix(field,clay,char_);
  blades=mix(mix(blades,lichen,mossCover*(1.-grove)),granite,char_*.7);
  // On slopes that are steep but no walls turf has climbed up between the ribs of the rock.
  float climbs=(1.-hearth)*smoothstep(.46,.56,.5*near_.g+.5*far_.r+.3*(near_.r-.5)+.16*(ragged.g-.5))*smoothstep(.47,.33,steep);
  float crags=smoothstep(.17,.27,steep-.2*climbs+.12*(rock.g-.18)+.07*(patchiness-.5)-.05*(blade-.16)
    +scree*.12*smoothstep(.4,.7,near_.b));
  // Steep snow does not hold as one white sheet: ribs of the mountain stand out of it.
  float ribbed=(1.-hearth)*smoothstep(.47,.53,.55*near_.r+.45*far_.g+.3*(near_.b-.5)+.16*(ragged.g-.5)-.55*max(0.,.27-(1.-up.y)));
  crags=max(crags,smoothstep(0.,.3,ribbed)*smoothstep(.3,.6,frost)*smoothstep(.1,.16,1.-up.y));
  float sheer=0.,shelf=0.;
  if(crags>.004){
    // From about thirty-five degrees on its paint is laid on from the side, in steps of nine metres: a tall
    // band that has split upright, on it a few thin beds, and a lip that sees the sky. The painting is drawn
    // out to that end, once upright and once level, and a third time three times as large, for whole faces of
    // rock. The change from the eastern to the northern side follows the strokes.
    float warp=2.6*sin(coord.x*.023+1.3)*sin(coord.y*.019)+9.*(far_.g-.5)+1.4*(near_.g-.5);
    float climb=(vAt.y+warp)/9.,nth=floor(climb),t=climb-nth;
    float own=fract(sin(nth*12.9898+4.1)*43758.5453);
    // Of four ways to look at a wall the nearest is taken, so that no stroke is drawn out by more than a tenth.
    float quarter=floor(atan(outward.y,outward.x)*1.2732395+.5+.5*(near_.b-.5)+.4*(rock.g-.18)*step(330.,reach))*.78539816;
    wallWay=vec2(-sin(quarter),cos(quarter));
    float along=dot(coord,wallWay);
    vec2 e=vec2(along+warp*.6,vAt.y+warp);
    vec2 keepX=stepX,keepY=stepY;
    stepX=vec2(dot(dFdx(vAt.xz),wallWay),dFdx(vAt.y));stepY=vec2(dot(dFdy(vAt.xz),wallWay),dFdy(vAt.y));
    float beds=smoothstep(.66,.7,t+.12*(ragged.g-.5)+.06*(near_.r-.5));
    vec4 grand;
    vec3 wall=beds<.5?strata(e,mat2(1.5,.12,-.06,.4),own*vec2(3.7,1.9),face)
      :strata(e,mat2(.36,-.05,.02,1.9),own*vec2(2.3,4.1),face);
    vec3 whole=strata(e,mat2(.5,-.05,.05,.17),vec2(.21,.63),grand);
    // Close by these strokes are drawn out beyond what the picture holds. There the wall is hewn, bed by bed.
    vec4 cut=flat_;
    vec3 block=vec3(.18);
    float close=smoothstep(330.,130.,reach),joint=0.,rim=0.,bed=.5,luck=.5;
    if(close>.01)block=hewn(${sheet.rock},vec2(along,vAt.y),cut,joint,rim,bed,luck);
    stepX=keepX;stepY=keepY;
    shelf=close*rim*step(.42,bed)*(1.-joint);
    sheer=smoothstep(.17,.25,steep+.1*(wall.g-rock.g));
    float clear_=smoothstep(1900.,700.,reach);
    float lip=smoothstep(.87,.96,t)*clear_*(1.-close),foot=smoothstep(.13,.0,t)*clear_*(1.-.6*close);
    face.rg=clamp(128./255.+(face.rg-128./255.)+.6*(grand.rg-128./255.)+vec2(0.,.3*lip-.24*foot-.12*beds),0.,1.);
    face=mix(face,cut,close);
    wall=mix(rock,mix(wall,block,close),sheer);
    face=mix(granite,face,sheer);
    // Every step has its own stone: hard ones stand out light and warm, soft ones lie back in cool shade. Where
    // the earth burns, iron has rusted in it.
    vec3 vein=mix(vec3(.7,.68,.88),mix(vec3(1.34,1.12,.84),vec3(1.9,1.06,.66),scorch),own)*mix(1.,.8,beds*(1.-close))*(1.+.42*lip)*(1.-.4*foot);
    // Of the hewn beds one is pale, the next dark, and no two blocks quite alike.
    vein*=mix(vec3(1.),mix(vec3(.56,.55,.7),vec3(1.46,1.3,1.04),bed)*(.76+.48*luck)*(1.+.35*rim)
      *mix(vec3(1.),vec3(.3,.28,.36),joint),close);
    vec3 cliff=bedrock*(.3+wall.g*2.9)*mix(vec3(1.),vein*(.62+2.1*mix(whole.g,.18,.5*close)),sheer);
    cliff=mix(cliff,wall*vec3(1.5,1.44,1.3)*mix(1.,.3,joint*close),.24);
    // Turf holds on wherever a lip is broad enough, and on gentle rock.
    float ledge=max(smoothstep(.42,.16,steep)*smoothstep(.35,.75,patchiness+moss.g),
      max(lip*smoothstep(.72,.4,steep),shelf)
        *smoothstep(.25,.5,patchiness+.5*(moss.g-.2)));
    cliff=mix(cliff,base*vec3(.62,.6,.7)*(.2+moss.g*2.3),.85*ledge*(1.-frost)*(1.-scorch));
    field=mix(field,cliff,crags);
  }
  // Below the snow line the cold has bleached the turf, so that no summer green looks out of the snow.
  float chilled=smoothstep(.04,.42,frost+.2*(near_.b-.5))*(1.-crags)*(1.-heart);
  field=mix(field,dot(field,vec3(.3,.55,.15))*vec3(.86,1.02,.98),.8*chilled);
  // Snow buries turf and ledges and leaves blue hollows between the last few blades. At its rim it holds out
  // longest in hollows and on the side away from the sun.
  float sunward=clamp(.49-(-up.z)-.18*up.x,0.,1.);
  // On a steep slope no blade looks out of it.
  float turfy=smoothstep(.2,.1,steep*(1.-hearth));
  float lies=smoothstep(.3,.62,frost+.35*(patchiness-.5)+.3*(.49-sunward)+.25*(1.-vLit.y)-2.1*max(0.,max(1.-up.y,.45*steep)-.16)*(1.-.7*shelf)-.25*turfy*(blade-.16)
    -.3*crags*(rock.g-.1));
  // At its rim it breaks up into patches. A thin veil over green blades would look like water.
  lies=mix(lies,smoothstep(.34,.66,lies+.6*(near_.g-.5)+.4*(ragged.g-.5)),smoothstep(260.,120.,reach));
  lies*=1.-ribbed*smoothstep(.1,.16,1.-up.y)*(1.-.9*shelf);
  // Wind has laid it in long soft drifts and combed them: broad ones that hold from afar, fine ribs close by.
  // The side towards the light is warm, the other one deep blue.
  vec2 wind=vec2(p.x*.86+p.y*.51,p.y*.86-p.x*.51)+vec2(2.3*near_.r,1.7*near_.g);
  float broadly_=texture2D(cloudMap,wind/vec2(71.,23.)).r*.6+texture2D(cloudMap,wind/vec2(210.,64.)).g*.4;
  float ribs=reach<90.?textureGrad(cloudMap,wind/vec2(9.7,2.3),stepX/2.3,stepY/2.3).r-.5:0.;
  float drifted=broadly_+.1*(near_.r-.5)+ribs*.75*smoothstep(90.,30.,reach)+.1*(dirt.g-.2);
  // Before the gates of Frostcrown the snow lies as calm and white as behind them, and the wind sets in later.
  vec2 rim=max(vec2(-90.,-270.)-coord,coord-vec2(450.,90.));
  float windy=smoothstep(50.,330.,max(rim.x,rim.y)+60.*(near_.r-.5));
  vec3 calm=snowfall(dirt.g,broad);
  powder=mix(powder*vec3(.62,.76,1.),powder*vec3(1.06,1.,.94),smoothstep(.33,.63,drifted));
  vec2 pressed=vec2(0.);
  if(lies>.3&&reach<70.){
    // Under one's feet the wind has set it in low waves with a sharp crest, in some places and not in others.
    float w=wind.y*1.05+.75*near_.g+.8*ragged.r,t=fract(w);
    float swell=smoothstep(0.,.66,t)-smoothstep(.62,1.,t);
    float held=smoothstep(.34,.56,near_.b+.35*(ragged.g-.5))*smoothstep(70.,22.,reach);
    powder*=mix(vec3(1.),mix(vec3(.74,.85,1.03),vec3(1.1,1.05,1.),swell),held*.4*smoothstep(.12,.03,steep));
    powder*=mix(vec3(.78,.9,1.14),vec3(1.),smoothstep(2.,24.,reach));
    pressed=vec2(-.51,.86)*(t<.64?-.1:.24)*held*windy;
    // And an animal has crossed: a line of prints, left and right in turn, that wanders over the slope.
    vec2 q=vec2(coord.x*.83+coord.y*.56,coord.y*.83-coord.x*.56);
    float walk=q.y-5.*sin(q.x*.071)-2.2*sin(q.x*.19),lane=floor(walk/41.);
    float luck=fract(sin(lane*12.9898+2.7)*43758.5453);
    walk-=(lane+.3+.4*luck)*41.;
    float pace=floor(q.x/.66);
    vec2 print=vec2((q.x-(pace+.5)*.66)/.19,(walk-.15*(mod(pace,2.)*2.-1.))/.115);
    float dent=smoothstep(1.,.55,length(print))*step(.42,luck)*smoothstep(44.,14.,reach)*smoothstep(.22,.1,steep);
    powder*=mix(vec3(1.),vec3(.34,.5,.84),dent);
    calm*=mix(vec3(1.),vec3(.34,.5,.84),dent);
  }
  powder=mix(calm,powder,windy);
  field=mix(field,powder,lies*smoothstep(.02,.24,max(.96-(blade*1.2*(1.-frost)+.2*mossCover)*turfy,frost*1.2-.75)));
  blades=mix(blades,vec4(mix(gravel.rg,vec2(128./255.),.6)+pressed*.5,.8,1.),lies*.94);
  crags*=1.-lies;sheer*=1.-lies;
  snowy=lies;

  // Around water the turf gives way to pebbles and sand, dark where the ripples have just been.
  float shoreline=shore+(patchiness-.5)*1.4+(blade-.16)*1.6;
  float strand=1.+3.5*bare;
  float beach=smoothstep(1.55*strand,.35,shoreline)*(1.-frost)*(1.-crags*.85);
  vec3 sand=mix(dirt*vec3(.72,.86,.96),rock*vec3(1.02,1.,.92),smoothstep(.1,.3,rock.g))*(.62+.5*patchiness);
  sand=mix(sand,sand*normalize(base+.02)*1.9,.35);
  // The paint of the earth is rusty. A bank is grey and golden gravel, and moss comes down to it.
  sand=mix(sand,dot(sand,vec3(.3,.55,.15))*mix(vec3(1.16,1.02,.78),normalize(bedrock+.02)*1.75,.35),.72);
  sand=mix(sand,base*(.2+moss.g*2.8),.7*smoothstep(.5,1.3,shoreline)*smoothstep(.12,.3,moss.g+.2*patchiness)
    *(1.-bare)*(1.-scorch));
  // Beside violet turf warm sand would glow orange: there it is pale lilac gravel.
  sand=mix(sand,dot(sand,vec3(.3,.55,.15))*vec3(1.12,.98,1.5),.85*violet);
  sand=mix(sand,rock*vec3(.4,.42,.5),scorch*.85);
  float damp=smoothstep(.55,-.05,shore+(patchiness-.5)*.35);
  field=mix(field,sand*mix(1.,.5,damp),beach);
  blades=mix(blades,mix(granite,vec4(granite.rg,.3,granite.a),damp),beach);

  // Height-blend the path with the turf: blades hang over the edge and stones stand clear of it.
  float way=3.1-road+.34+(patchiness-.5)*.7+torn*(1.3-town)+town*4.;
  way=clamp(way,0.,1.);
  float trail=0.;
  vec4 paveCarve=gravel;
  if(way>.02&&frost<2.){
    vec4 paveOwn;
    vec3 cobble=brush(${sheet.road},painted+vec2(1.95,1.53),4.8,paveOwn);
    float stones=smoothstep(.15,.38,cobble.g);
    float country=(1.-town)*smoothstep(80.,40.,reach);
    float rut=country*exp(-pow((road-.82+.14*(near_.a-.5))/.27,2.));
    float crown_=country*exp(-road*road*9.)*smoothstep(.45,.7,patchiness+.4*(blade-.16));
    trail=smoothstep(.36,.62,way+(stones-.5)*.16*town-(blade-.16)*.95+(patchiness-.5)*.12-crown_*.75);
    // The open road is wheel-worn soil with the old flagstones showing through in places.
    float paved=max(paving,smoothstep(.3,.46,patchiness*.8+stones*.2)*(1.-.85*rut)*(1.-town));
    vec3 flags=cobble*mix(vec3(.46,.52,.6),vec3(1.18,1.15,1.08),stones);
    // They were cut from the rock of the land and have its colour.
    flags*=mix(vec3(1.),normalize(bedrock+.02)*1.73,.6);
    flags=mix(flags,vec3(dot(flags,vec3(.3,.55,.15))),.25);
    vec3 path=mix(mix(dirt*vec3(.56,.8,1.12),dust*(.25+2.4*dirt.g),.3*(1.-heart))*(.8+.4*broad),flags,paved);
    path*=mix(vec3(1.),clamp(mix(dust,base,heart)*vec3(2.1,3.32,6.5),vec3(.42),vec3(2.1)),.46);
    path=mix(path,dot(path,vec3(.3,.55,.15))*vec3(.84,.98,1.2),max(frost*.75,scorch*.6));
    // Flagstones take less of the colour of the soil.
    float soilTone=dot(path,vec3(.3,.55,.15)),stain=1.-.55*paved;
    path=mix(path,soilTone*vec3(.72,.7,.46),.78*stain*fen);
    path=mix(path,soilTone*vec3(1.16,.88,1.22),.66*stain*violet);
    path=mix(path,powder,frost*.72*smoothstep(.12,.5,.62-cobble.g+.4*mossCover)*(1.-.2*rut));
    path*=mix(vec3(1.),mix(vec3(.7-.25*dirt.g),vec3(.7,.79,.92),frost),rut);
    path*=mix(.62,1.,smoothstep(.45,.95,way));
    float joints=(1.-stones)*paved*smoothstep(.36,.66,patchiness+moss.g*.6);
    float verge=(1.-smoothstep(.5,.92,way+(stones-.5)*.2))*smoothstep(.1,.3,moss.g+.12*patchiness);
    vec3 cushion=mix(vec3(.13,.2,.045),base,.35)*(.24+moss.g*3.);
    path=mix(path,cushion,max(joints*.7,verge*.72)*(1.-frost)*(1.-scorch));
    trail*=smoothstep(.0,.9,shore)*(1.-crags);
    field=mix(field,path,trail);
    paveCarve=mix(gravel,paveOwn,paved);
  }
  vec4 detailMap=mix(mix(blades,face,crags),paveCarve,trail);
  // Rain darkens the soil and leaves a sheen on it. Snow stays snow.
  float soaked=wet*(1.-frost);
  field*=1.-.34*soaked;
  detailMap.b=mix(detailMap.b,.34,soaked*(.35+.5*trail));
  // Slopes that look to the south are warmer than the others, and hollows cooler, as a painter sees them.
  field*=mix(vec3(.76,.84,.97),vec3(1.2,1.12,1.),sunward);
  // Far off a hill is two planes of colour and no more: one to the light and one away from it.
  float facing=dot(up,normalize(vec3(sunWay.x,.55*length(sunWay.xz)+.05,sunWay.z)));
  field*=mix(vec3(1.),mix(vec3(.52,.66,.92),vec3(1.3,1.2,.98),smoothstep(.2,.74,facing)),.8*afar);
  // The air makes it cooler, but every land keeps a colour of its own up to the skyline.
  field=mix(field,dot(field,vec3(.3,.55,.15))*vec3(.62,1.04,1.1),.22*smoothstep(500.,2400.,reach)*(1.-frost));
  field*=mix(vec3(.6,.68,.86),vec3(1.),vLit.y);
  painting=field;
  carving=detailMap;
  rocky=crags;
  upright=sheer;
  glowing=1.6*char_*(1.-trail)*(1.-crags)*(1.-beach)*(1.-smoothstep(.014,.06,rock.g))*smoothstep(.44,.72,patchiness);
  }
  if(hearth>0.){
    ${homePaint}
    painting=mix(painting,field,hearth);
    carving=mix(carving,detailMap,hearth);
    if(hearth>.5)wallWay=turned_>.5?vec2(1.,0.):vec2(0.,1.);
    rocky=mix(rocky,crags,hearth);
    upright=mix(upright,sheer,hearth);
    glowing=mix(glowing,embers,hearth);
  }
  diffuseColor.rgb=painting;
  // Clouds draw their shade over the wide land. Close by it would fall on the ground and not on what stands
  // there.
  float overcast_=texture2D(cloudMap,p/2300.+clock*vec2(.0009,.0004)).g*.7
    +texture2D(cloudMap,p/910.+clock*.0011).r*.3;
  float sunny=mix(1.,smoothstep(.4,.54,overcast_)*.68+.46,smoothstep(140.,620.,reach)*(1.-.6*wet));

  // Water far away: where it lies the land has been raised to its level (see ground.js).
  float drowned=smoothstep(280.,400.,reach);
  float flood=drowned*smoothstep(.6,-.6,shore/max(1.,reach*.0022));
  // Where the two meet, a line that is never thinner than a point of the picture.
  float strand=clamp(fwidth(shore)*1.1,1.4,24.),surf=drowned*(1.-hearth)*smoothstep(strand,strand*.3,abs(shore+strand*.2));
`;

const normals = `
  // The carving of the strokes leans the light, from above and on a face from the side.
  vec2 carved=(carving.rg-vec2(128./255.))*1.22;
  vec3 tilt=vec3(carved.x,0.,-carved.y);
  if(upright*rocky>.5)tilt=vec3(carved.x*wallWay.x,carved.y,carved.x*wallWay.y);
  vec3 landNormal=normalize(up+tilt*(1.-flood));
  vec3 normal=normalize((viewMatrix*vec4(landNormal,0.)).xyz);
  vec3 nonPerturbedNormal=normal;
`;
const mirror = `
  // Snow gives back the blue of the sky, but it stays snow: in the shade and at dusk half of that colour is held back.
  outgoingLight=mix(outgoingLight,dot(outgoingLight,vec3(.24,.5,.26))*vec3(.84,.96,1.24),.62*snowy*(1.-hearth));
  if(flood>.003){
    // A flat mirror for the sky, the light of the sun on it in strokes, darker where it is deep.
    vec3 toEye=(vec4(normalize(vViewPosition),0.)*viewMatrix).xyz;
    vec2 lap=(texture2D(cloudMap,p/(26.*big)+clock*.004).rg
      +texture2D(cloudMap,p.yx/(41.*big)-clock*.003).ba-1.);
    vec3 skin_=normalize(vec3(lap.x*.16,1.,lap.y*.16));
    vec3 back=reflect(-toEye,skin_);
    float grazing=pow(1.-clamp(dot(skin_,toEye),0.,1.),3.);
    vec3 deep=mix(vec3(.03,.16,.2),vec3(.012,.05,.1),smoothstep(0.,14.,-shore));
    vec3 upper=mix(skyAlong(back,0.),skyGlow,smoothstep(.05,.5,back.y))*vec3(.74,.95,1.);
    vec3 sea=mix(deep*(.6+skyGlow*1.4),upper*(.86+.5*lap.x),clamp(.12+.62*grazing,0.,.76));
    float glint=pow(max(0.,dot(back,sunWay)),42.);
    sea+=sunGlow*(glint*1.3+.05*smoothstep(.2,.5,lap.y))*vLit.x;
    // Under snow it is frozen near the land.
    float ice=smoothstep(.45,.6,frost*1.25+.5*(near_.r-.5)-.9*smoothstep(12.,45.,-shore));
    sea=mix(sea,vec3(.5,.64,.84)*(.35+.65*vLit.x)*(.75+.5*near_.g)*(.35+skyGlow*1.3),.85*ice);
    outgoingLight=mix(outgoingLight,sea,flood);
  }
`;

// Lay the paint into a lit material of three.js.
export function groundPaint(shader) {
  // The land casts shadows on itself: hills in front of a low sun darken the valley behind them.
  const lights = T.ShaderChunk.lights_fragment_begin.replace(
    'getShadow( directionalShadowMap[ i ]',
    'vLit.x*sunny*getShadow( directionalShadowMap[ i ]',
  );
  return shader
    .replace('#include <color_fragment>', colours)
    .replace(
      '#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\nroughnessFactor=clamp(carving.b,.3,1.);',
    )
    .replace('#include <normal_fragment_begin>', normals)
    .replace('#include <normal_fragment_maps>', '')
    .replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.6,.34,.05)*glowing;',
    )
    .replace('#include <lights_fragment_begin>', lights)
    .replace(
      '#include <aomap_fragment>',
      // Bare rock in its shade is dusty violet and not as blue as the sky, and the earth before its foot throws
      // some warmth back at it.
      `#include <aomap_fragment>
      reflectedLight.indirectDiffuse*=carving.a*mix(.7,1.,max(vLit.y,hearth));
      reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,
        dot(reflectedLight.indirectDiffuse,vec3(.3,.5,.2))*vec3(1.27,.96,1.15),.62*rocky*(1.-.5*frost)*(1.-hearth));`,
    )
    .replace('#include <opaque_fragment>', mirror + '#include <opaque_fragment>')
    .replace('#include <fog_fragment>', coast('flood*(1.-hearth)', 'surf',
      '(1.-hearth)*(1.-flood)*(.75*smoothstep(75.,4.,vAt.y)+.25*smoothstep(40.,8.,shore))'));
}
